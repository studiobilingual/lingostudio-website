// Contact form endpoint (Cloudflare Pages Function): POST /api/contact
// 1. Blocks obvious bots (hidden honeypot field, Cloudflare Turnstile if configured).
// 2. Flags suspicious messages so the email shows a clear warning.
// 3. Forwards the message to the same Google Apps Script as before.
//
// Optional setting in Cloudflare Pages > Settings > Variables and Secrets:
//   TURNSTILE_SECRET  = Turnstile secret key. When set, every submission must pass Turnstile.
//   CONTACT_SCRIPT_URL = address of the Apps Script that receives messages (secret). Overrides SCRIPT_URL below,
//                        which is visible in the public repo and must be archived once this is set.

const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzNWzMM8f-zPbqpGEPbMSJeSK6twDswz4Fqta3KLmDwx_dKSBa6UgPw_ZfeCGiDp9moxw/exec';

const SUBJECTS = ['Gruppenkurs', 'Privatunterricht', 'Semi-Privat', 'Probelektion', 'Allgemeine Frage'];

const SPAM_WORDS = [
  'directory', 'listing', 'seo', 'backlink', 'ranking', 'rank higher', 'first page of google',
  'google maps', 'website traffic', 'web traffic', 'more traffic', 'more customers', 'leads',
  'marketing', 'advertis', 'promotion', 'promote your', 'web design', 'redesign', 'your website',
  'your business', 'our service', 'our team', 'free trial', 'reply yes', 'reply "yes"', 'reply with yes',
  'unsubscribe', 'opt out', 'opt-out', 'crypto', 'bitcoin', 'investment', 'loan', 'casino',
  'verzeichnis', 'branchenbuch', 'eintrag', 'firmeneintrag', 'suchmaschine', 'ihre webseite', 'ihre website'
];

function json(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: { 'Content-Type': 'application/json' }
  });
}

function clean(v, max) {
  return String(v == null ? '' : v).trim().slice(0, max);
}

export function suspicionReasons(d) {
  const reasons = [];
  const text = (d.name + ' ' + d.message).toLowerCase();

  if (/https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|io|biz|info|co|xyz|ru|online|site)\b/i.test(d.message + ' ' + d.name)) {
    reasons.push('יש קישור או כתובת אתר בהודעה');
  }
  const hits = SPAM_WORDS.filter(function (w) { return text.indexOf(w) !== -1; });
  if (hits.length) {
    reasons.push('מילים של הצעת מכירה/פרסום: ' + hits.slice(0, 5).join(', '));
  }
  const digits = d.phone.replace(/\D/g, '');
  if (/55501\d\d$/.test(digits) || /^(\+?1)?555/.test(d.phone.replace(/[\s().-]/g, ''))) {
    reasons.push('מספר טלפון מזויף (555)');
  }
  if (d.phone !== 'Nicht angegeben' && d.phone && /^\+?1[\s(-]/.test(d.phone)) {
    reasons.push('מספר טלפון אמריקאי');
  }
  if (/[Ѐ-ӿ一-鿿]/.test(text)) {
    reasons.push('כתב רוסי/סיני בהודעה');
  }
  if (typeof d.elapsed === 'number' && d.elapsed < 4000) {
    reasons.push('הטופס מולא מהר מדי (' + Math.round(d.elapsed / 1000) + ' שניות)');
  }
  if (d.message.length > 1500) {
    reasons.push('הודעה ארוכה מאוד');
  }
  return reasons;
}

async function turnstileOk(token, secret, ip) {
  if (!token) return false;
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
    const out = await r.json();
    return out.success === true;
  } catch (e) {
    return false;
  }
}

export async function onRequestPost(context) {
  const request = context.request;
  const env = context.env || {};
  let raw;
  try {
    raw = await request.json();
  } catch (e) {
    return json({ ok: false, error: 'bad_request' }, 400);
  }

  // Honeypot: real people never see this field. Pretend success, send nothing.
  if (clean(raw.website, 200)) return json({ ok: true });

  const d = {
    name: clean(raw.name, 120),
    email: clean(raw.email, 200),
    phone: clean(raw.phone, 40) || 'Nicht angegeben',
    subject: clean(raw.subject, 60),
    message: clean(raw.message, 5000) || 'Keine Nachricht',
    timestamp: clean(raw.timestamp, 40),
    elapsed: typeof raw.elapsed === 'number' ? raw.elapsed : null
  };
  const lang = raw.lang === 'en' ? 'en' : null;

  if (!d.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email) || SUBJECTS.indexOf(d.subject) === -1) {
    return json({ ok: false, error: 'invalid' }, 400);
  }

  if (env.TURNSTILE_SECRET) {
    const ip = request.headers.get('CF-Connecting-IP');
    if (!(await turnstileOk(clean(raw.turnstile, 4096), env.TURNSTILE_SECRET, ip))) {
      return json({ ok: false, error: 'captcha' }, 403);
    }
  }

  const reasons = suspicionReasons(d);
  const payload = {
    name: d.name,
    email: d.email,
    phone: d.phone,
    subject: d.subject,
    message: d.message,
    timestamp: d.timestamp
  };
  if (lang) payload.lang = lang;
  if (reasons.length) {
    // Name and Interesse go into an LTR email subject/table, so keep them Latin.
    // Hebrew lines are wrapped in RTL embedding marks so they read right-to-left in Gmail.
    const rtl = function (t) { return '\u202B' + t + '\u202C'; };
    payload.name = '⚠️ SPAM? ' + d.name;
    payload.subject = '⚠️ SPAM? ' + d.subject;
    payload.message = rtl('⚠️ חשד לספאם או עוקץ. לא לענות ולא ללחוץ על קישורים לפני בדיקה.') + '\n'
      + rtl('סיבות: ' + reasons.join(' | ')) + '\n'
      + '────────────\n' + d.message;
  }

  try {
    const r = await fetch(env.CONTACT_SCRIPT_URL || SCRIPT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      redirect: 'follow'
    });
    if (!r.ok) return json({ ok: false, error: 'forward' }, 502);
  } catch (e) {
    return json({ ok: false, error: 'forward' }, 502);
  }
  return json({ ok: true });
}

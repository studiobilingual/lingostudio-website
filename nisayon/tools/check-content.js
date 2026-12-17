#!/usr/bin/env node
// Content check for nisayon/data.js (DESIGN-final.md §3, §4, §5, §7).
// Run: node nisayon/tools/check-content.js   → prints a report, exits 1 on any error.
//
// What it checks:
//  1. Signs: every Hebrew text (words, card examples, notes, cloze, dialogue lines, grammar notes, reading words)
//     uses only letters and vowel signs taught by its position: lesson 0 parts, then the §4 table (cumulative),
//     including the order of cards inside a step (a card shows right before the word named in its "at").
//     Second jobs (ו = v, י = y, silent final ה, ֵי = ei, ָיו = av) need their mini card. ש needs its dot.
//  2. Words: every sentence (card examples, cloze + options, dialogue lines + options, grammar examples) uses only
//     words taught by that point (lesson-0 reading words do NOT count), names, and the taught prefixes.
//  3. Structure: 30 items, 5 per step, unique ids, pair second forms "<id>b", fullSpelling/group/rank fields,
//     ≥2 cloze per step, gender cloze in L1S2 and L2S1, 3-line dialogue with 2-3 options, 1 grammar note per step,
//     no Dolya spelling of דַּלְיָה, removed words (T6) are out, "ei" transliteration where ֵי is written.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const FILE = process.argv[2] ? path.resolve(process.argv[2]) : path.join(__dirname, '..', 'data.js'); // optional: another file to check
const src = fs.readFileSync(FILE, 'utf8');
const ctx = {}; vm.createContext(ctx);
const D = vm.runInContext(src + '\n;({LETTERS,VOWELS,MINI,PREFIXES,READ,NAMES,WORDS,REMOVED,SENTENCES,DIALOGUES,DIALOGS,GRAMMAR,LOOKALIKE,GROUP})', ctx, {filename: 'data.js'});

const errors = [], notes = [];
const err = (where, msg) => errors.push(where + ': ' + msg);
const nfc = s => String(s).normalize('NFC');

// ---------------- positions ----------------
const STAGES = ['L0P1', 'L0P2', 'L0P3', 'L1S1', 'L1S2', 'L1S3', 'L2S1', 'L2S2', 'L2S3'];
const stepKey = (l, s) => 'L' + l + 'S' + s;
const stepWords = {};
for (const k of STAGES.slice(3)) stepWords[k] = D.WORDS.filter(w => stepKey(w.l, w.s) === k);
const END = 5;
function posOf(step, at, order, where) {
  const st = STAGES.indexOf(step);
  if (st < 0) { err(where, 'unknown step ' + step); return null; }
  let pos = END;
  if (at !== 'end') {
    pos = stepWords[step].findIndex(w => w.id === at);
    if (pos < 0) { err(where, 'at "' + at + '" is not a word of ' + step); return null; }
  }
  return {st, pos, ord: order || 0};
}
const partPos = (p, pos) => ({st: p - 1, pos: pos || 0, ord: 0});
const le = (a, b) => a.st !== b.st ? a.st < b.st : a.pos !== b.pos ? a.pos < b.pos : a.ord <= b.ord;
const posName = p => STAGES[p.st] + (p.st < 3 ? '' : p.pos === END ? ' (end)' : ' at ' + (stepWords[STAGES[p.st]][p.pos] || {}).id);

// ---------------- signs ----------------
const SIGN = {};   // sign id -> position where it is taught
const LET = {};    // letter char (incl. final forms) -> letter id
for (const L of D.LETTERS) {
  LET[L.ch] = L.id; if (L.final) LET[L.final] = L.id;
  if (L.part) SIGN[L.id] = partPos(L.part);
  else if (L.step) { const p = posOf(L.step, L.at, L.order, 'letter ' + L.id); if (p) SIGN[L.id] = p; }
}
for (const V of D.VOWELS) {
  if (V.part) SIGN[V.id] = partPos(V.part);
  else if (V.step) { const p = posOf(V.step, V.at, V.order, 'vowel ' + V.id); if (p) SIGN[V.id] = p; }
}
for (const M of D.MINI) {
  if (M.kind === 'prefix') continue;
  if (M.part) SIGN[M.id] = partPos(M.part);
  else if (M.step) { const p = posOf(M.step, M.at, M.order, 'mini ' + M.id); if (p) SIGN[M.id] = p; }
}
const VOWEL_OF = {};
for (const V of D.VOWELS) for (const m of V.marks) VOWEL_OF[m] = V.id;
const MARK_NAME = {'\u05B1': 'hataf segol ֱ', '\u05B3': 'hataf kamatz ֳ', '\u05B6': 'segol ֶ', '\u05BB': 'qubuts ֻ', '\u05C7': 'kamatz katan ׇ', '\u05BD': 'meteg', '\u05BF': 'rafe'};
const DAGESH = '\u05BC', SHIN = '\u05C1', SIN = '\u05C2';
const isLetter = c => c >= '\u05D0' && c <= '\u05EA';
const isMark = c => c >= '\u0591' && c <= '\u05C7' && !'\u05BE\u05C0\u05C3\u05C6'.includes(c);
const VOWELISH = /[\u05B0-\u05BB\u05C7]/; // vowel points + shva (not dagesh, not dots)
const FINALS = 'ךםןףץ', HAS_FINAL = 'כמנפצ';

// Which signs a Hebrew text needs. Returns {need:Set, bad:[messages]}
function analyze(text) {
  const need = new Set(), bad = [];
  const words = []; let cur = null, lone = [];
  for (const ch of nfc(text)) {
    if (isLetter(ch)) { if (!cur) { cur = []; words.push(cur); } cur.push({c: ch, m: ''}); }
    else if (isMark(ch)) { if (cur && cur.length) cur[cur.length - 1].m += ch; else lone.push(ch); }
    else cur = null;
  }
  for (const m of lone) { // a mark shown alone, e.g. "(ְ)" in a note
    if (VOWEL_OF[m]) need.add(VOWEL_OF[m]); else if (m !== DAGESH) bad.push('untaught mark ' + (MARK_NAME[m] || 'U+' + m.charCodeAt(0).toString(16)));
  }
  for (const w of words) {
    const word = w.map(x => x.c + x.m).join(''), n = w.length;
    if (n > 1 && !w.some(x => x.m)) bad.push('no nikud: ' + word);
    w.forEach((x, i) => {
      const {c, m} = x, last = i === n - 1, prev = w[i - 1], prev2 = w[i - 2], next = w[i + 1];
      const id = LET[c];
      if (!id) { bad.push('unknown letter ' + c); return; }
      need.add(id);
      if (n > 1) {
        if (FINALS.includes(c) && !last) bad.push('final form ' + c + ' inside a word: ' + word);
        if (HAS_FINAL.includes(c) && last) bad.push('regular ' + c + ' at word end (needs final form): ' + word);
      }
      const vowel = VOWELISH.test(m);
      for (const k of m) {
        if (k === DAGESH) { if (!(c === 'ו' && !vowel)) need.add('m-dagesh'); }
        else if (k === SHIN || k === SIN) { if (c !== 'ש') bad.push('shin/sin dot on ' + c); }
        else if (VOWEL_OF[k]) need.add(VOWEL_OF[k]);
        else bad.push('untaught mark ' + (MARK_NAME[k] || 'U+' + k.charCodeAt(0).toString(16)) + ' in ' + word);
      }
      if (n > 1 && c === 'ש' && !m.includes(SHIN) && !m.includes(SIN)) bad.push('ש without shin/sin dot: ' + word);
      if (n === 1) { if (c === 'ו' && m.includes(DAGESH) && !vowel) need.add('v-u'); return; } // a letter shown alone
      if (c === 'ו') {
        if (/[\u05B9\u05BA]/.test(m)) {}                                 // וֹ = o (lesson 0, v-o card)
        else if (m.includes(DAGESH) && !vowel) need.add('v-u');          // וּ = u
        else if (vowel) need.add('m-v');                                 // ו with its own vowel = v
        else if (last && prev && prev.c === 'י' && !prev.m && prev2 && prev2.m.includes('\u05B8')) need.add('m-av'); // ָיו
        else bad.push('ו without a sign (o / u / v?): ' + word);
      }
      if (c === 'י') {
        if (vowel) need.add('m-y');                                      // י with its own vowel = y
        else if (prev && prev.m.includes('\u05B4')) {}                   // ִי = i
        else if (prev && prev.m.includes('\u05B5')) need.add('m-ei');    // ֵי = ei
        else if (prev && prev.m.includes('\u05B8') && next && next.c === 'ו' && !next.m && i + 1 === n - 1) need.add('m-av');
        else bad.push('י without a sign: ' + word);
      }
      if (c === 'ה' && last && !m) need.add('m-h-silent');
      // a consonant inside a word with no vowel and no shva (Academy: silent shva is written)
      const vowelVav = next && next.c === 'ו' && (/[\u05B9\u05BA]/.test(next.m) || (next.m.includes(DAGESH) && !VOWELISH.test(next.m))); // before וֹ / וּ
      if (!last && !m && !vowelVav && !'אעהוי'.includes(c)) bad.push('letter ' + c + ' without nikud in ' + word);
    });
  }
  return {need, bad};
}
const hebRuns = s => (String(s || '').match(/[\u0590-\u05FF]+(?:[\s\u05BE'"־.,!?·/=–—-]*[\u0590-\u05FF]+)*/g) || []);
const checked = {signs: 0, words: 0};
function checkSigns(where, text, at) {
  if (text == null) return;
  for (const run of hebRuns(text)) {
    checked.signs++;
    const {need, bad} = analyze(run);
    bad.forEach(b => err(where, b + '  [' + run + ']'));
    for (const id of need) {
      if (!SIGN[id]) err(where, 'needs ' + id + ', which is not taught in lessons 0-2  [' + run + ']');
      else if (!le(SIGN[id], at)) err(where, 'needs ' + id + ' (taught ' + posName(SIGN[id]) + ') before it is taught; here = ' + posName(at) + '  [' + run + ']');
    }
  }
}

// ---------------- words ----------------
const norm = s => nfc(s).replace(/\u05BC/g, '');
const wordPos = w => posOf(stepKey(w.l, w.s), w.id, 99, 'word ' + w.id);
function formsOf(w) {
  const f = w.he.split(' / ');
  (w.forms || []).forEach(x => f.push(x.he));
  (w.alsoShows || []).forEach(x => f.push(x.he));
  (w.sentenceForms || []).forEach(x => f.push(x));
  return f;
}
function knownAt(at) {
  const k = new Set();
  for (const w of D.WORDS) { const p = wordPos(w); if (p && le({st: p.st, pos: p.pos, ord: 0}, at)) formsOf(w).forEach(f => k.add(norm(f))); }
  for (const n of D.NAMES) k.add(norm(n.he));
  const pre = D.PREFIXES.filter(p => { const q = posOf(p.from, p.at, 0, 'prefix ' + p.he); return q && le(q, at); }).map(p => norm(p.he));
  return {k, pre};
}
function matchTok(t, K, depth) {
  if (K.k.has(t)) return true;
  if (depth < 2) for (const p of K.pre) if (t.startsWith(p) && t.length > p.length && matchTok(t.slice(p.length), K, depth + 1)) return true;
  return false;
}
function checkWords(where, text, at) {
  if (text == null) return;
  checked.words++;
  const K = knownAt(at);
  const toks = norm(text).replace(/[^\u0590-\u05FF\s]/g, ' ').split(/\s+/).filter(Boolean);
  for (let i = 0; i < toks.length;) {
    if (i + 1 < toks.length && matchTok(toks[i] + ' ' + toks[i + 1], K, 0)) { i += 2; continue; }
    if (matchTok(toks[i], K, 0)) { i++; continue; }
    err(where, 'word "' + toks[i] + '" is not taught by ' + posName(at) + '  [' + text + ']');
    i++;
  }
}
const both = (where, text, at) => { checkSigns(where, text, at); checkWords(where, text, at); };

// ---------------- 1+2: walk all content ----------------
// sign cards
for (const S of [...D.LETTERS, ...D.VOWELS, ...D.MINI]) {
  const kind = S.ch ? 'letter ' : S.marks !== undefined ? 'vowel ' : 'mini ';
  const where = kind + S.id;
  let at = SIGN[S.id];
  if (!at && S.kind === 'prefix') at = S.part ? partPos(S.part) : posOf(S.step, S.at, S.order, where);
  if (!at) { if (S.step || S.part) err(where, 'no position'); continue; } // letters after the pilot
  if (S.part && !S.step && S.ex) err(where, 'lesson-0 cards have no example word (ex must be null)');
  for (const f of ['ch', 'final', 'show', 'note', 'shape', 'twin', 'exL0']) checkSigns(where + '.' + f, S[f], at);
  if (S.he) checkSigns(where + '.he', S.he, at);
  if (S.check) { checkSigns(where + '.check', S.check.opts.join(' ') + ' ' + S.check.q, at); if (!S.check.opts.includes(S.check.ok)) err(where, 'check.ok not in opts'); }
  if (S.ex) {
    const exAt = S.kind === 'prefix' && S.step ? posOf(S.step, S.at, S.order, where) : at;
    checkSigns(where + '.ex', S.ex, exAt);
    if (S.step && !S.part) { // in lessons 1-2 the example is a step word
      const w = stepWords[S.step].find(x => formsOf(x).some(f => norm(f) === norm(S.ex) || norm(f).split(' ').includes(norm(S.ex))));
      if (!w && S.kind !== 'prefix') err(where, 'example "' + S.ex + '" is not a word of ' + S.step);
    }
  }
}
// lesson-0 reading words
for (const p of [1, 2, 3]) for (const r of D.READ[p].items) checkSigns('read ' + r.id, r.he, partPos(p, END));
// names
for (const n of D.NAMES) { checkSigns('name ' + n.id, n.he, {st: 8, pos: END, ord: 0}); if (!/^(name ♂|name ♀|city)$/.test(n.label)) err('name ' + n.id, 'label must be "name ♂", "name ♀" or "city"'); }
// words + card examples
for (const w of D.WORDS) {
  const at = wordPos(w); if (!at) continue;
  const where = 'word ' + w.id;
  formsOf(w).forEach(f => checkSigns(where + '.he', f, at));
  checkSigns(where + '.tip', w.tip, at);
  (w.table || []).forEach(r => checkSigns(where + '.table', r[0], at));
  if (w.ex != null) both(where + '.ex', w.ex, at);
  else notes.push(where + ' (' + w.he + '): example hidden (null)');
}
// cloze
for (const c of D.SENTENCES) {
  const at = posOf(stepKey(c.l, c.s), 'end', 0, 'cloze ' + c.id); if (!at) continue;
  const where = 'cloze ' + c.id;
  const full = (c.pre + ' ' + c.ok + ' ' + c.post).trim();
  both(where, full, at);
  c.opts.forEach(o => both(where + ' option', o, at));
  if (!c.opts.includes(c.ok)) err(where, 'ok "' + c.ok + '" is not one of the options');
}
// dialogues
for (const d of D.DIALOGUES) {
  const at = posOf(stepKey(d.l, d.s), 'end', 0, 'dialogue ' + d.id); if (!at) continue;
  d.lines.forEach((L, i) => {
    const where = 'dialogue ' + d.id + ' line ' + (i + 1);
    checkSigns(where + ' speaker', L.who, at);
    if (!D.NAMES.some(n => n.he === L.who)) err(where, 'speaker is not a name: ' + L.who);
    if (L.pick) L.pick.forEach(o => both(where + ' option', o.he, at)); else both(where, L.he, at);
  });
}
// grammar notes
for (const [k, G] of Object.entries(D.GRAMMAR)) {
  const at = posOf(k, 'end', 0, 'grammar ' + k); if (!at) continue;
  checkSigns('grammar ' + k + '.t', G.t, at); checkSigns('grammar ' + k + '.b', G.b, at);
  G.ex.forEach(e => both('grammar ' + k + '.ex', e[0], at));
}

// ---------------- 3: structure ----------------
function checkEi(where, f) { if (/\u05B5\u05D9/.test(nfc(f.he).replace(/[\u05BC\u05C1\u05C2]/g, '')) && !/ei/i.test(f.tr)) err(where, 'ֵי is said "ei": transliteration ' + f.tr); }
if (D.WORDS.length !== 30) err('words', 'expected 30 items, found ' + D.WORDS.length);
for (const k of STAGES.slice(3)) {
  if (stepWords[k].length !== 5) err(k, 'expected 5 words, found ' + stepWords[k].length);
  const pool = D.SENTENCES.filter(c => stepKey(c.l, c.s) === k);
  if (pool.length < 2) err(k, 'cloze pool needs at least 2 sentences, found ' + pool.length);
  if (!D.GRAMMAR[k]) err(k, 'no grammar note');
}
const genderOk = (k, post, a, b) => D.SENTENCES.some(c => stepKey(c.l, c.s) === k && c.gender && c.opts.includes(a) && c.opts.includes(b) && norm(c.post).includes(norm(post)));
if (!genderOk('L1S2', 'דַּלְיָה', 'הוּא', 'הִיא')) err('L1S2', 'gender cloze "___ דַּלְיָה." (הוּא / הִיא) missing');
if (!genderOk('L2S1', 'בְּתֵל אָבִיב', 'גָּר', 'גָּרָה')) err('L2S1', 'gender cloze "דָּן ___ בְּתֵל אָבִיב." (גָּר / גָּרָה) missing');
for (const k of ['L1S3', 'L2S3']) {
  const ds = D.DIALOGUES.filter(d => stepKey(d.l, d.s) === k);
  if (ds.length !== 1) { err(k, 'expected 1 end-of-lesson dialogue, found ' + ds.length); continue; }
  const d = ds[0], picks = d.lines.filter(L => L.pick);
  if (d.lines.length !== 3) err('dialogue ' + d.id, 'must have 3 lines');
  if (picks.length !== 1) err('dialogue ' + d.id, 'needs exactly 1 line to pick');
  else { const p = picks[0].pick; if (p.length < 2 || p.length > 3) err('dialogue ' + d.id, '2-3 options'); if (p.filter(o => o.ok).length !== 1) err('dialogue ' + d.id, 'exactly 1 right option'); }
}
D.DIALOGS.forEach((d, i) => d.lines.forEach(L => { if (L.ok && !L.opts.includes(L.ok)) err('DIALOGS adapter ' + i, 'ok not in opts'); }));
D.NAMES.forEach(n => checkEi('name ' + n.id, n));
// ids
const ids = new Map();
const addId = (id, where) => { if (ids.has(id)) err(where, 'duplicate id ' + id + ' (also ' + ids.get(id) + ')'); else ids.set(id, where); };
D.WORDS.forEach(w => {
  addId(w.id, 'word');
  if (w.pair) {
    if (!w.forms || w.forms.length !== 2) err('word ' + w.id, 'pair needs 2 forms');
    else { if (w.forms[0].id !== w.id) err('word ' + w.id, 'first form keeps the item id'); if (w.forms[1].id !== w.id + 'b') err('word ' + w.id, 'second form id must be ' + w.id + 'b'); else addId(w.forms[1].id, 'pair form'); }
  }
  if (!('rank' in w)) err('word ' + w.id, 'rank field missing');
  if (!('group' in w) || ![null, 'pr', 'q', 'pl', 'n'].includes(w.group)) err('word ' + w.id, 'group must be pr / q / pl / n / null');
  const fs_ = [w.fullSpelling, ...(w.forms || []).map(f => f.fullSpelling)];
  fs_.forEach(f => { if (!f || /[^\u05D0-\u05EA \/]/.test(f)) err('word ' + w.id, 'fullSpelling must be Hebrew without nikud: ' + f); });
  [{he: w.he, tr: w.tr}, ...(w.forms || [])].forEach(f => checkEi('word ' + w.id, f));
});
D.NAMES.forEach(n => addId(n.id, 'name'));
D.SENTENCES.forEach(c => addId(c.id, 'cloze'));
D.DIALOGUES.forEach(d => addId(d.id, 'dialogue'));
D.MINI.forEach(m => addId(m.id, 'mini'));
D.LETTERS.forEach(L => addId(L.id, 'letter'));
D.VOWELS.forEach(V => addId(V.id, 'vowel'));
for (const p of [1, 2, 3]) D.READ[p].items.forEach(r => { const w = D.WORDS.find(x => x.id === r.id); if (w && w.he === r.he) return; addId(r.id, 'read'); }); // מִי shares its clip id with w108
D.REMOVED.forEach(r => { if (D.WORDS.some(w => w.id === r.id)) err('removed', r.id + ' is still in WORDS'); });
for (const gone of ['שְׁכוּנָה', 'עוֹלֶה חָדָשׁ']) if (D.WORDS.some(w => norm(w.he) === norm(gone))) err('words', gone + ' must be removed (T6)');
// Dolya spelling (kamatz under ד) anywhere in the file
if (/ד[\u05B8\u05BC]*\u05B8[\u05BC]*ל\u05B0?י/.test(nfc(src))) err('names', 'the Dolya spelling of דַּלְיָה (kamatz) is still in data.js');

// ---------------- report ----------------
const nikudQ = src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => l.includes('NIKUD?'));
const per = STAGES.slice(3).map(k => k + ': ' + stepWords[k].map(w => w.he).join(' · ')).join('\n  ');
console.log('check-content: ' + path.relative(process.cwd(), FILE));
console.log('  items: ' + D.WORDS.length + ' (pair second forms: ' + D.WORDS.filter(w => w.pair).length + ')');
console.log('  ' + per);
console.log('  cloze: ' + D.SENTENCES.length + ' · dialogues: ' + D.DIALOGUES.length + ' · grammar notes: ' + Object.keys(D.GRAMMAR).length + ' · names: ' + D.NAMES.length);
console.log('  checked: ' + checked.signs + ' Hebrew texts for letters/signs, ' + checked.words + ' sentences for taught words');
if (notes.length) { console.log('\nNotes (' + notes.length + '):'); notes.forEach(n => console.log('  - ' + n)); }
console.log('\nNIKUD? marks for the teacher pass (' + nikudQ.length + '):');
nikudQ.forEach(([n, l]) => console.log('  data.js:' + n + '  ' + l.trim().slice(0, 140)));
if (errors.length) {
  console.log('\n✗ FAILED: ' + errors.length + ' problem(s)');
  errors.forEach(e => console.log('  ✗ ' + e));
  process.exit(1);
}
console.log('\n✓ PASSED: all checks OK');

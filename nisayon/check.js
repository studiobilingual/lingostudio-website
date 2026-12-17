// Answer checking for typed and tile recall (DESIGN-final.md §6). Pure functions, no DOM.
// Used by index.html (window.Check) and by tools/test-check.js (node).
//
// checkAnswer(answer, target, ctx) -> {res:'right'|'almost'|'wrong', rule:1-8, why:'...', fullCard?, other?, kinds?}
//   answer = what the learner typed / built (nikud is ignored, never required)
//   target = {he:'שְׁתַּיִם', full:'שתיים', tr:'SHTA-yim'}  (he with full nikud; full = stored standard full spelling)
//   ctx    = {audio:bool (task is audio-prompted), real:Map (other real words, see realWords), lookalike:[[...]]}
// Checking order (first rule that matches):
//  1 A = T -> right
//  2 only final/regular letter forms differ -> almost
//  3 A = stored full spelling -> right (2-line card the first time)
//  4 A is another real word: same-sound swaps only (or audio task and A sounds the same) -> almost, else -> wrong
//  5 only same-sound swaps -> almost
//  6 one vowel letter ו/י dropped -> almost
//  7 typo (4+ letters, one letter wrong / missing / extra / swapped) -> almost, unless the wrong letter is a look-alike -> wrong
//  8 anything else -> wrong
// Rules 2, 5, 6, 7 are checked against T and the full spelling; 2, 5 and 6 may combine in one answer.
(function (root) {
  'use strict';
  const FIN = {'ך': 'כ', 'ם': 'מ', 'ן': 'נ', 'ף': 'פ', 'ץ': 'צ'};
  const DAGESH = '\u05BC', SIN = '\u05C2', HOLAM = /[\u05B9\u05BA]/, VOWEL = /[\u05B0-\u05BB]/;
  // Sound pairs Haseri's German-speaking learners confuse that are NOT the same sound (T11): a swap in a long word is wrong, not a typo.
  const SOUND_PAIRS = [['א','ה'],['ז','ס'],['צ','ז'],['ץ','ז']];
  const soundPair = (a, b) => SOUND_PAIRS.some(p => (p[0] === a && p[1] === b) || (p[0] === b && p[1] === a));
  const LOOKALIKE_DEFAULT = [['ב','כ','פ'],['ד','ר','ך'],['ה','ח','ת'],['ו','ז','ן'],['ס','ם'],['ע','צ'],['ג','נ'],['ט','מ'],['ש','ע']];

  const strip = s => String(s || '').normalize('NFC').replace(/[\u0591-\u05C7]/g, '');
  const plain = s => strip(s).replace(/[^\u05D0-\u05EA]/g, '');           // letters only, finals kept
  const base = c => FIN[c] || c;
  const fin = s => [...s].map(base).join('');                              // finals -> regular
  const sayKey = s => String(s || '').toLowerCase().replace(/[^a-z]/g, '');

  // Letters of a nikud text with their marks: [{c, m}]
  function lettersOf(he) {
    const out = [];
    for (const ch of String(he || '').normalize('NFC')) {
      if (ch >= '\u05D0' && ch <= '\u05EA') out.push({c: ch, m: ''});
      else if (ch >= '\u0591' && ch <= '\u05C7' && out.length) out[out.length - 1].m += ch;
    }
    return out;
  }
  // The full spelling (no nikud) aligned to the nikud target, so we know the dots of each letter.
  // Letters added in the full spelling (ו / י) get no marks: they are vowel letters.
  function alignFull(full, T) {
    const F = [...plain(full)], out = [];
    let j = 0;
    for (const c of F) {
      if (j < T.length && base(T[j].c) === base(c)) { out.push({c, m: T[j].m}); j++; }
      else out.push({c, m: ''});
    }
    return out;
  }
  // ו / י used as a vowel letter (droppable): וֹ, וּ, bare ו; י without a vowel of its own
  const isVowelLetter = x => (x.c === 'ו' && (HOLAM.test(x.m) || !VOWEL.test(x.m))) || (x.c === 'י' && !VOWEL.test(x.m));
  const consonantVav = x => x.c === 'ו' && !HOLAM.test(x.m) && VOWEL.test(x.m);

  // Is writing letter a in place of target letter x a same-sound swap? (§6 list)
  function sameSound(a, x, last) {
    const b = base(x.c), d = x.m.includes(DAGESH);
    a = base(a);
    if (a === b) return false;
    const pair = [a, b].sort().join('');
    if (pair === 'טת' || pair === 'אע') return true;               // ט/ת, א/ע
    if (last && pair === 'אה') return true;                          // final ה/א
    if (b === 'כ' && a === 'ח') return !d;                           // כ without dagesh = kh
    if (b === 'ח' && a === 'כ') return true;
    if (b === 'כ' && a === 'ק') return d;                            // כּ = k
    if (b === 'ק' && a === 'כ') return true;
    if (b === 'ב' && a === 'ו') return !d;                           // ב without dagesh = v
    if (b === 'ו' && a === 'ב') return consonantVav(x);
    if (b === 'ש' && a === 'ס') return x.m.includes(SIN);            // only sin (שׂ)
    if (b === 'ס' && a === 'ש') return true;
    return false;
  }
  // Compare A with target letters X position by position, allowing final-form differences and same-sound swaps.
  function loose(A, X) {
    const a = [...A];
    if (a.length !== X.length) return null;
    const kinds = new Set(), swaps = [];
    for (let i = 0; i < a.length; i++) {
      const x = X[i];
      if (a[i] === x.c) continue;
      if (base(a[i]) === base(x.c)) { kinds.add('final'); continue; }
      if (sameSound(a[i], x, i === a.length - 1)) { kinds.add('swap'); swaps.push({wrote: a[i], right: x.c}); continue; }
      return null;
    }
    return {kinds, swaps};
  }
  // X with one vowel letter ו / י dropped (every possibility)
  function drops(X) {
    const out = [];
    X.forEach((x, i) => { if (isVowelLetter(x)) out.push(X.slice(0, i).concat(X.slice(i + 1))); });
    return out;
  }
  // One edit (finals ignored): sub / del / ins / swap. Returns {kind, wrote, right} or null.
  function oneEdit(A, B) {
    const a = fin(A), b = fin(B);
    if (a === b) return null;
    if (a.length === b.length) {
      const diff = [];
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
      if (diff.length === 1) return {kind: 'sub', wrote: [...A][diff[0]], right: [...B][diff[0]]};
      if (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]) return {kind: 'swap'};
      return null;
    }
    const [s, l] = a.length < b.length ? [a, b] : [b, a];
    if (l.length - s.length !== 1) return null;
    for (let i = 0; i < l.length; i++) if (l.slice(0, i) + l.slice(i + 1) === s) return {kind: a.length < b.length ? 'missing' : 'extra'};
    return null;
  }
  function lookAlike(a, b, groups) {
    if (!a || !b) return false;
    return groups.some(g => (g.includes(a) || g.includes(base(a))) && (g.includes(b) || g.includes(base(b))) && base(a) !== base(b));
  }

  // Other real words: Map plain-without-finals -> {w, say, en}. Built from the app's own items + a small common list.
  // The design names "the 500 list + a 5,000-word frequency list"; that list is not in the repo yet, so COMMON is a stand-in
  // with the frequent short words that matter for lessons 0-2 (incl. every example of §6).
  const COMMON = [
    ['עני', 'a-NI', 'poor'], ['קן', 'ken', 'nest'], ['לו', 'lo', 'to him'], ['שלם', 'sha-LEM', 'whole'], ['חן', 'khen', 'charm'],
    ['אם', 'im', 'if'], ['עם', 'im', 'with'], ['על', 'al', 'on'], ['אל', 'el', 'to'], ['כל', 'kol', 'all'], ['זה', 'ze', 'this'],
    ['יש', 'yesh', 'there is'], ['אין', 'ein', 'there is not'], ['הם', 'hem', 'they'], ['הן', 'hen', 'they (f)'], ['רק', 'rak', 'only'],
    ['עוד', 'od', 'more'], ['אז', 'az', 'then'], ['בן', 'ben', 'son'], ['אח', 'akh', 'brother'], ['ספר', 'SE-fer', 'book'],
    ['שיר', 'shir', 'song'], ['שר', 'shar', 'sings'], ['דר', 'dar', 'dwells'], ['גד', 'gad', 'Gad'], ['חם', 'kham', 'hot'],
    ['שמים', 'sha-MA-yim', 'sky'], ['מים', 'MA-yim', 'water'], ['שנה', 'sha-NA', 'year'], ['טוב', 'tov', 'good'], ['תוך', 'tokh', 'inside'],
    ['אבא', 'A-ba', 'dad'], ['אמא', 'I-ma', 'mom'], ['בת', 'bat', 'daughter'], ['בא', 'ba', 'comes'], ['דג', 'dag', 'fish'],
    ['גג', 'gag', 'roof'], ['דוד', 'dod', 'uncle'], ['ים', 'yam', 'sea'], ['לי', 'li', 'to me'], ['מה', 'ma', 'what'], ['מי', 'mi', 'who'],
    ['אתם', 'a-TEM', 'you (pl)'], ['היום', 'ha-YOM', 'today'], ['יום', 'yom', 'day'], ['לילה', 'LAI-la', 'night'], ['ערב', 'E-rev', 'evening']
  ];
  function realWords(items) {
    const m = new Map();
    const add = (w, say, en, x) => { const k = fin(plain(w)); if (k && !m.has(k)) m.set(k, Object.assign({w: plain(w), say, en}, x && x.word ? {word: x.word, g: x.g} : {})); };
    (items || []).forEach(x => { add(x.he, x.tr, x.en, x); if (x.full) add(x.full, x.tr, x.en, x); });
    COMMON.forEach(c => add(c[0], c[1], c[2]));
    return m;
  }

  function checkAnswer(answer, target, ctx) {
    ctx = ctx || {};
    const groups = ctx.lookalike || LOOKALIKE_DEFAULT;
    const A = plain(answer);
    const Tl = lettersOf(target.he), T = Tl.map(x => x.c).join('');
    const full = target.full ? plain(target.full) : '';
    const Fl = full && full !== T ? alignFull(full, Tl) : null, F = Fl ? full : '';
    if (!A) return {res: 'wrong', rule: 8, why: 'No answer.'};
    // 1
    if (A === T) return {res: 'right', rule: 1};
    // 2 (finals only), against T and F
    if ((fin(A) === fin(T)) || (F && A !== F && fin(A) === fin(F))) return {res: 'almost', rule: 2, kinds: ['final'], why: 'Use the end-of-word form of the last letter (ך ם ן ף ץ). Inside a word, the normal form.'};
    // 3
    if (F && A === F) return {res: 'right', rule: 3, fullCard: true, why: 'Also right: this is the usual full spelling. With vowel dots it is written ' + target.he + '.'};
    // candidates for the loose rules: T, F, and each with one vowel letter dropped
    const cands = [{X: Tl, drop: false}];
    if (Fl) cands.push({X: Fl, drop: false});
    drops(Tl).forEach(X => cands.push({X, drop: true}));
    if (Fl) drops(Fl).forEach(X => cands.push({X, drop: true}));
    // 4 another real word
    const real = ctx.real || new Map();
    const other = real.get(fin(A));
    if (other && fin(A) !== fin(T) && (!F || fin(A) !== fin(F))) {
      const swapOnly = cands.filter(c => !c.drop).map(c => loose(A, c.X)).find(r => r && r.kinds.has('swap'));
      if (swapOnly) return {res: 'almost', rule: 4, kinds: [...swapOnly.kinds], swaps: swapOnly.swaps, other,
        why: other.w + ' is another word (' + other.en + '). It sounds the same; here it is written ' + target.he + '.'};
      if (ctx.audio && other.say && sayKey(other.say) === sayKey(target.tr)) return {res: 'almost', rule: 4, other,
        why: other.w + ' (' + other.en + ') sounds the same. Here it is written ' + target.he + '.'};
      return {res: 'wrong', rule: 4, other, why: other.w + ' is another word (' + other.en + ').'};
    }
    // 5 + 6 (+2 combined)
    let best = null;
    for (const c of cands) {
      const r = loose(A, c.X);
      if (!r) continue;
      if (c.drop) r.kinds.add('drop');
      if (!best || r.kinds.size < best.kinds.size) best = r;
    }
    if (best) {
      const k = best.kinds, rule = k.has('drop') ? 6 : 5;
      const why = [];
      if (k.has('swap')) why.push(best.swaps.map(s => 'This word is written with ' + s.right + ', not ' + s.wrote + '. They sound the same.').join(' '));
      if (k.has('drop')) why.push('A vowel letter (ו or י) is missing.');
      if (k.has('final')) why.push('Use the end-of-word form of the last letter.');
      return {res: 'almost', rule, kinds: [...k], swaps: best.swaps, why: why.join(' ')};
    }
    // 7 typo, against T and F (words of 4+ letters)
    for (const X of [T, F].filter(Boolean)) {
      if ([...X].length < 4) continue;
      const e = oneEdit(A, X);
      if (!e) continue;
      if (e.kind === 'sub' && soundPair(e.wrote, e.right)) // teacher decision 17 Dec: his students' sound pairs are never a typo
        return {res: 'wrong', rule: 7, pair: true, why: e.wrote + ' and ' + e.right + ' are different sounds. Here it is ' + e.right + '.'};
      if (e.kind === 'sub' && lookAlike(e.wrote, e.right, groups))
        return {res: 'wrong', rule: 7, why: e.wrote + ' and ' + e.right + ' look alike, but they are different letters.'};
      return {res: 'almost', rule: 7, kinds: ['typo'], why: 'Almost: one letter is off.'};
    }
    return {res: 'wrong', rule: 8};
  }

  // Cloze / dialogue choice (§6 gender in cloze).
  // c = {ok, opts, why, learner:bool (subject is the learner: every grammatical form is accepted), forms:{m,f}}
  function checkChoice(opt, c, gender) {
    if (c.learner && c.forms) {
      const own = c.forms[gender === 'f' ? 'f' : 'm'], alt = c.forms[gender === 'f' ? 'm' : 'f'];
      if (opt === own) return {res: 'right', model: own, also: alt};
      if (opt === alt) return {res: 'right', model: own, also: alt, why: 'Also correct. For you: ' + own + '.'};
      return {res: 'wrong', model: own};
    }
    if (opt === c.ok) return {res: 'right', model: c.ok};
    return {res: 'wrong', model: c.ok, why: c.why || ''};
  }

  const api = {checkAnswer, checkChoice, realWords, plain, strip, lettersOf, sameSound, COMMON};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Check = api;
})(this);

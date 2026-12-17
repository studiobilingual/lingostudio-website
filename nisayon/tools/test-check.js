#!/usr/bin/env node
// Unit tests for the answer checking order (DESIGN-final.md §6). Run: node nisayon/tools/test-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const C = require('../check.js');
const ctx = {}; vm.createContext(ctx);
const D = vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'data.js'), 'utf8') + ';({WORDS,READ,LOOKALIKE})', ctx);

// targets: every form of every word (pair forms separately), with its stored full spelling
const T = {};
for (const w of D.WORDS) {
  if (w.forms) w.forms.forEach(f => { T[f.he] = {he: f.he, full: f.fullSpelling, tr: f.tr, en: f.en}; });
  else T[w.he] = {he: w.he, full: w.fullSpelling, tr: w.tr, en: w.en};
}
const items = Object.values(T).concat([1, 2, 3].flatMap(p => D.READ[p].items.map(r => ({he: r.he, tr: r.say, en: r.en}))));
const real = C.realWords(items);
const base = {real, lookalike: D.LOOKALIKE};

const cases = [
  // [answer, target, expected result, expected rule, audio?, note]
  ['שלום', 'שָׁלוֹם', 'right', 1, false, 'exact'],
  ['שָׁלוֹם', 'שָׁלוֹם', 'right', 1, false, 'nikud typed: ignored'],
  ['אני', 'אֲנִי', 'right', 1, false, 'exact'],
  ['שלומ', 'שָׁלוֹם', 'almost', 2, false, '§6 rule 2 example: final form'],
  ['מספד', 'מִסְפָּר', 'wrong', 7, false, 'look-alike ד for ר'],
  ['שתיים', 'שְׁתַּיִם', 'right', 3, false, '§6 rule 3 example: stored full spelling'],
  ['שתים', 'שְׁתַּיִם', 'right', 1, false, 'spelling as with nikud'],
  ['עני', 'אֲנִי', 'almost', 4, false, '§6 rule 4 example: real word, same-sound swap'],
  ['קן', 'כֵּן', 'almost', 4, false, '§6 rule 4 example: real word, כּ/ק'],
  ['לו', 'לֹא', 'almost', 4, true, '§6 rule 4 example: audio task, sounds the same'],
  ['לו', 'לֹא', 'wrong', 4, false, 'same word, not audio-prompted: another real word'],
  ['בת', 'בַּיִת', 'wrong', 4, false, '§6 rule 4 example: another real word'],
  ['היא', 'הוּא', 'wrong', 4, false, '§6 rule 4 example: another real word'],
  ['שלם', 'שָׁלוֹם', 'wrong', 4, false, '§6 rule 4 example: another real word'],
  ['תוב', 'טוֹב', 'almost', 5, false, 'same-sound ט/ת'],
  ['אכשיו', 'עַכְשָׁיו', 'almost', 5, false, 'same-sound א/ע'],
  ['כמש', 'חָמֵשׁ', 'almost', 5, false, 'same-sound ח/כ'],
  ['רכוב', 'רְחוֹב', 'almost', 5, false, 'same-sound ח/כ'],
  ['רחוו', 'רְחוֹב', 'almost', 5, false, 'ב without dagesh = ו'],
  ['גרא', 'גָּרָה', 'almost', 5, false, 'final ה/א'],
  ['טודא', 'תּוֹדָה', 'almost', 5, false, 'two same-sound swaps'],
  ['סלום', 'שָׁלוֹם', 'almost', 7, false, 'ס is not a same-sound swap for shin (שׁ), but one wrong letter in 4 = typo'],
  ['סם', 'שָׁם', 'wrong', 8, false, 'ס for shin in a 2-letter word: not same-sound, too short for a typo'],
  ['מיספר', 'מִסְפָּר', 'almost', 7, false, 'typo: extra letter'],
  ['אנ', 'אֲנִי', 'almost', 6, false, '§6 rule 6 example: dropped י'],
  ['טב', 'טוֹב', 'almost', 6, false, '§6 rule 6 example: dropped ו'],
  ['אן', 'אֲנִי', 'almost', 6, false, '§6 combination example: dropped י + final form'],
  ['שטיים', 'שְׁתַּיִם', 'almost', 5, false, '§6 combination example: full spelling + same-sound swap'],
  ['אנחנ', 'אֲנַחְנוּ', 'almost', 6, false, 'dropped ו'],
  ['משפהח', 'מִשְׁפָּחָה', 'almost', 7, false, 'typo: two letters swapped'],
  ['משחה', 'מִשְׁפָּחָה', 'almost', 7, false, 'typo: missing letter'],
  ['משפחח', 'מִשְׁפָּחָה', 'wrong', 7, false, 'typo with a look-alike (ח for ה) = wrong'],
  ['דחוב', 'רְחוֹב', 'wrong', 7, false, 'look-alike ד for ר (as in tiles)'],
  ['אנחמו', 'אֲנַחְנוּ', 'almost', 7, false, 'typo: one letter wrong, not a look-alike'],
  ['מזפר', 'מִסְפָּר', 'wrong', 7, false, 'teacher pair ז/ס in a long word = wrong, not a typo'],
  ['היפה', 'אֵיפֹה', 'wrong', 7, false, 'teacher pair א/ה in a long word = wrong'],
  ['מצפר', 'מִסְפָּר', 'almost', 7, false, 'צ/ס is not on the teacher list: still a typo'],
  ['חן', 'כֵּן', 'wrong', 4, false, 'כּ is k: חן is another word'],
  ['גם', 'גַּם', 'right', 1, false, 'exact'],
  ['גמ', 'גַּם', 'almost', 2, false, 'final form'],
  ['שמ', 'שָׁם', 'almost', 2, false, 'final form'],
  ['ביית', 'בַּיִת', 'almost', 7, false, 'extra letter in a 4-letter full spelling? no: בית has 3 letters; ביית vs full spelling בית'],
  ['אתטה', 'אַתָּה', 'wrong', 8, false, 'two errors (extra letter + swap) = wrong'],
  ['', 'שָׁלוֹם', 'wrong', 8, false, 'empty'],
  ['מאיפה', 'מֵאֵיפֹה', 'right', 1, false, 'exact'],
  ['מאיפא', 'מֵאֵיפֹה', 'almost', 5, false, 'final ה/א'],
  ['מעיפה', 'מֵאֵיפֹה', 'almost', 5, false, 'same-sound א/ע'],
  ['עיר', 'עִיר', 'right', 1, false, 'exact'],
  ['איר', 'עִיר', 'almost', 5, false, 'same-sound א/ע (3 letters)'],
  ['ער', 'עִיר', 'almost', 6, false, 'dropped י'],
];
// ביית: target בַּיִת has 3 letters (T = בית, no separate full spelling), so the typo rule does not apply -> wrong.
cases.find(c => c[0] === 'ביית').splice(2, 2, 'wrong', 8);

let fail = 0, n = 0;
for (const [a, t, res, rule, audio, note] of cases) {
  n++;
  const target = T[t]; if (!target) { console.log('✗ no target ' + t); fail++; continue; }
  const r = C.checkAnswer(a, target, Object.assign({audio}, base));
  const ok = r.res === res && r.rule === rule;
  if (!ok) fail++;
  console.log((ok ? '✓ ' : '✗ ') + JSON.stringify(a).padEnd(10) + ' for ' + t.padEnd(10) + ' → ' + r.res + ' (rule ' + r.rule + ')' +
    (ok ? '' : '   expected ' + res + ' (rule ' + rule + ')') + '  · ' + note + (r.why ? '  [' + r.why + ']' : ''));
}
// rule 3 card flag
const r3 = C.checkAnswer('שתיים', T['שְׁתַּיִם'], base);
n++; if (!r3.fullCard) { fail++; console.log('✗ rule 3 must ask for the 2-line card'); } else console.log('✓ rule 3 sets fullCard');

// gender in cloze (§6)
const SENT = vm.runInContext('SENTENCES', ctx);
const dalya = SENT.find(s => s.id === 'c-L1S2-1');
const g = [
  [C.checkChoice('הִיא', dalya, 'm').res, 'right', 'sentence fixes the form: הִיא'],
  [C.checkChoice('הוּא', dalya, 'f').res, 'wrong', 'sentence fixes the form: הוּא is wrong'],
  [/woman/.test(C.checkChoice('הוּא', dalya, 'm').why), true, 'feedback says why'],
];
const learner = {ok: 'גָּר', opts: ['גָּר', 'גָּרָה'], learner: true, forms: {m: 'גָּר', f: 'גָּרָה'}};
g.push([C.checkChoice('גָּר', learner, 'f').res, 'right', 'learner subject: every form accepted']);
g.push([C.checkChoice('גָּר', learner, 'f').model, 'גָּרָה', 'learner subject: own form is the model answer']);
g.push([C.checkChoice('גָּרָה', learner, 'f').also, 'גָּר', 'learner subject: the other is "also correct"']);
for (const [got, exp, note] of g) { n++; const ok = got === exp; if (!ok) fail++; console.log((ok ? '✓ ' : '✗ ') + note + (ok ? '' : ' (got ' + got + ')')); }

// step composer budget (§5): every step ≤ 22 counted tasks, for a learner who did lesson 0
const {makeEngine} = require('../engine.js');
const D2 = vm.runInContext('({LETTERS,VOWELS,MINI,PREFIXES,READ,NAMES,WORDS,SENTENCES,DIALOGUES,GRAMMAR,LOOKALIKE})', ctx);
const E = makeEngine(D2), St = E.fresh(); St.read = 'no';
[1, 2, 3].forEach(p => { E.partSigns(p).forEach(id => E.addSign(St, id, 0)); St.readParts.push(p); St.done.push('L0S' + p); });
const expect = {L1S1: 22, L1S2: 21, L1S3: 21, L2S1: 20, L2S2: 19, L2S3: 20};
for (const k of E.STEPS) {
  const n_ = E.countTasks(E.composeStep(k, St, {day: 5})); n++;
  const good = n_ === expect[k] && n_ <= 22; if (!good) fail++;
  console.log((good ? '✓ ' : '✗ ') + k + ': ' + n_ + ' counted tasks (design: ' + expect[k] + ')');
  E.stepSigns(k).forEach(id => E.addSign(St, id, 5)); E.stepDone(St, k, 5);
}
// build review 1 fixes
const chk = (ok, note) => { n++; if (!ok) fail++; console.log((ok ? '✓ ' : '✗ ') + note); };
{ const R = E.fresh(); R.read = 'yes'; [1, 2, 3].forEach(p => E.partSigns(p).filter(id => E.signObj(id).kind !== 'prefix').forEach(id => E.addSign(R, id, 0)));
  chk(E.composeStep('L2S1', R, {day: 3}).some(t => t.sid === 'm-ha'), 'reader who skipped lesson 0 gets the הַ = the card in L2S1'); }
{ const T = E.fresh(); const ids = Object.keys(E.FORM).slice(0, 6); ids.forEach(id => T.words[id] = {b: 1, d: 2, l: 1}); const modes = new Set(ids.map(id => E.reviewTask(T, id, 2).mode));
  chk(modes.size === 2 && !modes.has('en2he'), 'box-1 review: Hebrew → meaning and listen, mixed per word (got ' + [...modes] + ')'); }
{ const r = {}; chk(E.silentMark(r, 8) === 7 && E.silentMark(r, 9) === 0 && E.silentMark(r, 31) === 30 && E.silentMark(r, 33) === 0, 'silent checks: first answer on/after day 7 and day 30, once each'); }
{ const A = E.fresh(); A.cap = 2; A.translit = false; const id = Object.keys(E.FORM)[0]; A.words[id] = {b: 2, d: 9, l: 1, miss: 5, mc: 2}; A.done.push('L1S1');
  const B = E.fresh(); E.decodeInto(B, E.encode(A));
  chk(B.cap === 2 && B.translit === false && B.words[id].miss === 5 && B.words[id].mc === 2, 'sync code restores missed words, steps-a-day and Latin-letters settings on a new device'); }
console.log('\n' + (fail ? '✗ ' + fail + ' of ' + n + ' failed' : '✓ all ' + n + ' checks passed'));
process.exit(fail ? 1 : 0);

// Learning engine for the trial app (DESIGN-final.md §2-§5, §9). Pure logic: no DOM, no storage.
// index.html calls makeEngine(data) once; tools/e2e.js and node checks can do the same.
// State S (saved as proto500_state, version 2):
//   v:2, words:{formId:{b,d,l,last,pr,rd:[],miss,mc,src,intro}}, lt:{letterId:{b,d}}, lk:[sign ids seen], done:[step ids],
//   read:'no'|'little'|'yes', know:'new'|'some', g:'m'|'f'|null, onboarded, cap:1|2|3, sd:{d,n} (steps today),
//   rev:{d,n} (reviews today), days:[], fmt:[formats demoed], half:{stepId:1}, hard:bool, readParts:[parts read],
//   ptest:{part:true} (part test-out done), tested:{formId:1} (passed in a failed test-out: skip intro), seenSent:[ids]
//   phase 3: skip0 (setting), l2day (day lesson 2 was finished), lcheck:{d,score}, reports:[{d,item,type,c,ans,text}]
(function (root) {
  'use strict';
  const INTERVAL = [0, 1, 2, 4, 8, 16];
  const DAILY_REVIEW = 20, WARMUP_MAX = 5, STEP_MAX = 22;
  const STEPS = ['L1S1', 'L1S2', 'L1S3', 'L2S1', 'L2S2', 'L2S3'];
  const PARTS = ['L0S1', 'L0S2', 'L0S3'];

  function makeEngine(D, opt) {
    opt = opt || {};
    const rnd = opt.random || Math.random;
    const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    const key = (l, s) => 'L' + l + 'S' + s;
    const strip = s => String(s || '').replace(/[\u0591-\u05C7]/g, '');
    const nfc = s => String(s || '').normalize('NFC');

    // ---------- items ----------
    const WORD = {}, FORM = {}, FORMS_OF = {};
    for (const w of D.WORDS) {
      WORD[w.id] = w;
      const fs = w.forms ? w.forms.map((f, i) => Object.assign({}, f, {word: w.id, second: i > 0, g: f.g || null}))
        : [{id: w.id, he: w.he, tr: w.tr, en: w.en, g: w.g || null, fullSpelling: w.fullSpelling, word: w.id, second: false}];
      fs.forEach(f => { f.chunk = !!w.chunk; f.group = w.group; f.l = w.l; f.s = w.s; f.full = f.fullSpelling; FORM[f.id] = f; });
      FORMS_OF[w.id] = fs.map(f => f.id);
    }
    const stepWords = k => D.WORDS.filter(w => key(w.l, w.s) === k);
    const LET = Object.fromEntries(D.LETTERS.map(L => [L.id, L]));
    const VOW = Object.fromEntries(D.VOWELS.map(V => [V.id, V]));
    const MIN = Object.fromEntries(D.MINI.map(M => [M.id, M]));
    const READ_ITEMS = [1, 2, 3].flatMap(p => D.READ[p].items.map(r => Object.assign({part: p}, r)));
    const READ_BY = Object.fromEntries(READ_ITEMS.map(r => [r.id, r]));
    const signKind = id => LET[id] ? 'letter' : VOW[id] ? 'vowel' : MIN[id] ? 'mini' : null;
    const signObj = id => LET[id] || VOW[id] || MIN[id];
    const sounding = L => L.sound !== 'silent';

    // ---------- small helpers on the state ----------
    const isDone = (S, id) => (S.done || []).includes(id);
    const knows = (S, sid) => (S.lk || []).includes(sid);
    function fresh() {
      return {v: 2, words: {}, lt: {}, lk: [], done: [], days: [], rev: {d: 0, n: 0}, sd: {d: 0, n: 0}, cap: 1, translit: true,
        fmt: [], half: {}, readParts: [], ptest: {}, tested: {}, seenSent: [], g: null};
    }

    // ---------- migration (old proto500_state from the phase-1 engine, or anything older) ----------
    const RENAME = {w208: 'w208b', w209: 'w209b'};
    function migrate(raw) {
      const S = fresh();
      if (!raw || typeof raw !== 'object') return S;
      if (raw.v === 2) return Object.assign(S, raw);
      // version 1 (no "v"): words {id:{b,d}}, done, lk, read, mins, why, skip0, onboarded, name, anon, syncId, translit, big, slow, days, rev
      for (const k of ['name', 'anon', 'syncId', 'big', 'slow', 'days', 'rev']) if (raw[k] !== undefined) S[k] = raw[k];
      if (raw.translit !== undefined) S.translit = raw.translit;
      for (const id in (raw.words || {})) {
        const nid = RENAME[id] || id, r = raw.words[id];
        if (!FORM[nid] || !r) continue;
        S.words[nid] = {b: Math.min(5, Math.max(1, +r.b || 1)), d: +r.d || 0, l: (+r.d || 0) - INTERVAL[Math.min(5, Math.max(1, +r.b || 1))], src: 'step', intro: 1};
        // old pairs were one item: give the second form the same box
        const w = WORD[nid];
        if (w && w.forms && !raw.words[w.forms[1].id]) S.words[w.forms[1].id] = Object.assign({}, S.words[nid]);
      }
      S.done = (raw.done || []).filter(id => PARTS.includes(id) || STEPS.includes(id));
      S.lk = (raw.lk || []).filter(id => signObj(id));
      if (raw.read) S.read = raw.read;
      if (raw.skip0 && !S.read) S.read = 'yes';
      if (raw.onboarded) S.onboarded = true;
      S.know = 'new';
      // lesson-0 parts done = their reading was done, their letters join the warm-up
      PARTS.forEach((p, i) => { if (S.done.includes(p)) { S.readParts.push(i + 1); partSigns(i + 1).forEach(id => addSign(S, id, 0)); } });
      S.migratedFrom = 1;
      return S;
    }

    // ---------- signs ----------
    function partSigns(p) {
      return D.LETTERS.filter(L => L.part === p).map(L => L.id)
        .concat(D.VOWELS.filter(V => V.part === p).map(V => V.id))
        .concat(D.MINI.filter(M => M.part === p).map(M => M.id));
    }
    function stepSigns(k) { // in card order: by the word they come before, then "order"
      const ws = stepWords(k).map(w => w.id);
      const pos = x => x.at === 'end' ? 99 : ws.indexOf(x.at);
      return [...D.LETTERS, ...D.VOWELS, ...D.MINI].filter(x => x.step === k && (!x.part || x.kind === 'prefix'))
        .sort((a, b) => pos(a) - pos(b) || (a.order || 0) - (b.order || 0)).map(x => x.id);
    }
    function addSign(S, id, day) {
      if (!S.lk.includes(id)) S.lk.push(id);
      if (LET[id] && !S.lt[id]) S.lt[id] = {b: 1, d: day + 1};   // letters join the daily letter warm-up
    }

    // ---------- taught words for sentences (per learner; lesson-0 reading words never count) ----------
    const normTok = s => nfc(s).replace(/\u05BC/g, '');
    function formsText(w) {
      const f = w.he.split(' / ');
      (w.forms || []).forEach(x => f.push(x.he)); (w.alsoShows || []).forEach(x => f.push(x.he)); (w.sentenceForms || []).forEach(x => f.push(x));
      return f;
    }
    const PRE_MINI = {'וְ': 'm-ve', 'הַ': 'm-ha', 'בְּ': 'm-be'};
    function knownSet(S, extraWordIds, curStep) {
      const k = new Set();
      const ids = new Set(Object.keys(S.words || {}).map(id => FORM[id] && FORM[id].word).filter(Boolean));
      (extraWordIds || []).forEach(id => ids.add(id));
      ids.forEach(id => formsText(WORD[id]).forEach(f => k.add(normTok(f))));
      D.NAMES.forEach(n => k.add(normTok(n.he)));
      const pre = D.PREFIXES.filter(p => isDone(S, p.from) || p.from === curStep || (PRE_MINI[p.he] && knows(S, PRE_MINI[p.he]))).map(p => normTok(p.he));
      return {k, pre};
    }
    function textKnown(text, K) {
      const m = (t, d) => K.k.has(t) || (d < 2 && K.pre.some(p => t.startsWith(p) && t.length > p.length && m(t.slice(p.length), d + 1)));
      const toks = normTok(text).replace(/[^\u0590-\u05FF\s]/g, ' ').split(/\s+/).filter(Boolean);
      for (let i = 0; i < toks.length;) {
        if (i + 1 < toks.length && m(toks[i] + ' ' + toks[i + 1], 0)) { i += 2; continue; }
        if (m(toks[i], 0)) { i++; continue; }
        return false;
      }
      return true;
    }
    const clozeText = c => (c.pre + ' ' + c.ok + ' ' + c.post).trim();

    // ---------- lesson 0: parts (§3) ----------
    const SYL = {b: 'בּ', t: 'תּ', g: 'גּ', d: 'דּ', h: 'ה', m: 'מ', l: 'ל', y: 'י'};
    const VSIGN = {a: '\u05B7', o: '\u05B9', i: '\u05B4'};
    function syl(c, v) { // c = latin consonant ('' = א), v = a/o/i -> {he, say}
      const L = c ? SYL[c] : 'א';
      if (v === 'o') return {he: L + 'וֹ', say: c + 'o'};
      if (v === 'i') return {he: L + VSIGN.i + 'י', say: c + 'i'};
      return {he: L + VSIGN.a, say: c + 'a'};
    }
    function sylOpts(right, vowels, cons) { // right = 'ba'; other options share the consonant or the vowel
      const c = right.slice(0, -1), v = right.slice(-1), out = new Set([right]);
      shuffle(vowels.filter(x => x !== v)).forEach(x => out.size < 3 && out.add(c + x));
      shuffle(cons.filter(x => x !== c)).forEach(x => out.size < 4 && out.add(x + v));
      return shuffle([...out]);
    }
    const VOWELS_UPTO = p => ['a', 'o', 'i'].slice(0, p);
    const CONS_UPTO = p => ['b', 'g', 'd', 'h', 't', 'm', 'l'].slice(0, [0, 3, 4, 7][p]);
    function letterQuiz(lid, part) { return [{type: 'pickLetter', lid, part, n: 1}, {type: 'pickSound', lid, part, n: 1}]; }
    function composePart(p) {
      const t = [], card = id => t.push({type: 'sign', sid: id, n: signKind(id) !== 'mini' ? 1 : 0});
      const read = id => t.push({type: 'read', rid: id, part: p, n: 1});
      const warm = list => list.forEach(([c, v]) => { const s = syl(c, v); t.push({type: 'readSyl', he: s.he, say: s.say, opts: sylOpts(s.say, VOWELS_UPTO(p), CONS_UPTO(p).concat([''])), n: 1}); });
      if (p === 1) { // alphabet order (Haseri 18 Dec): א ב, first word, then ג ד
        card('alef'); card('bet'); card('v-a');
        t.push({type: 'readSyl', he: 'אַ', say: 'a', opts: shuffle(['a', 'ba', 'da']), sign: 'alef', n: 1});   // א: read a syllable, not a sound quiz
        read('r-aba');
        card('gimel'); card('dalet'); card('m-dagesh');
        t.push(...letterQuiz('bet', 1), ...letterQuiz('gimel', 1), ...letterQuiz('dalet', 1));        // from 2 sounding letters on
        warm([['b', 'a'], ['g', 'a'], ['d', 'a']]);
        read('r-ba'); read('r-dag'); read('r-gag');
      } else {
        const Ls = D.LETTERS.filter(L => L.part === p && !L.onCard);
        Ls.forEach(L => card(L.id));
        D.VOWELS.filter(V => V.part === p).forEach(V => card(V.id));
        Ls.filter(sounding).forEach(L => t.push(...letterQuiz(L.id, p)));
        warm(p === 2 ? [['g', 'a'], ['b', 'o'], ['h', 'o']] : [['t', 'a'], ['d', 'o'], ['b', 'i']]);
        D.READ[p].items.forEach(r => {
          D.MINI.filter(M => M.atRead === r.id).forEach(M => card(M.id));   // second-job mini card right before its word
          read(r.id);
        });
      }
      return t;
    }
    // "A little": 4-item test-out before the part's first card (one item per sign)
    function partTest(p) {
      const t = [];
      const Ls = D.LETTERS.filter(L => L.part === p && !L.onCard);
      Ls.forEach(L => {
        if (L.id === 'alef') t.push({type: 'readSyl', he: 'אַ', say: 'a', opts: shuffle(['a', 'ba', 'da']), test: 1});
        else t.push({type: 'pickLetter', lid: L.id, part: p, test: 1});
      });
      const vs = {1: ['b', 'a'], 2: ['d', 'o'], 3: ['l', 'i']}[p], s = syl(vs[0], vs[1]);
      t.push({type: 'readSyl', he: s.he, say: s.say, opts: sylOpts(s.say, ['a', 'o', 'i'], CONS_UPTO(p)), test: 1});
      return t;
    }
    // letters taught so far that make a sound (for sound -> letter options)
    function soundPool(S, extraPart) {
      return D.LETTERS.filter(L => sounding(L) && !L.onCard && (knows(S, L.id) || (extraPart && L.part && L.part <= extraPart)));
    }

    // ---------- lessons 1-2: step composer (§5) ----------
    // half: 0 = whole step, 1 / 2 = the two short steps of "too hard" (3 + 2 words)
    function composeStep(k, S, o) {
      o = o || {};
      const half = o.half || 0, day = o.day || 0;
      const ws = stepWords(k), l = +k[1], s = +k[3];
      const lastOfLesson = s === 3;
      const range = half === 1 ? [0, 3] : half === 2 ? [3, 5] : [0, 5];
      const signs = stepSigns(k).filter(id => !knows(S, id));
      const t = [];
      const cardsAt = at => signs.filter(id => signObj(id).at === at).forEach(id => t.push({type: 'sign', sid: id, n: signKind(id) === 'mini' ? 0 : 1}));
      // (1)+(2) per word: its sign cards, intro card, recognition task; (3) older word after the third word
      ws.forEach((w, i) => {
        if (i < range[0] || i >= range[1]) return;
        cardsAt(w.id);
        const skipIntro = S.tested && S.tested[w.id];
        if (!skipIntro) t.push({type: 'intro', wid: w.id, n: 1});
        t.push({type: 'recog', fid: w.id, mode: i % 2 === 0 ? 'he2en' : 'listen', n: 1});
        if (i === 2) { const ot = olderTask(k, S, day); if (ot) t.push(ot); }
      });
      // (4) recall for all words of this (half) step, plus pair second forms, mixed
      const rec = [];
      ws.forEach((w, i) => {
        if (i < range[0] || i >= range[1]) return;
        if (w.chunk) rec.push({type: 'recall', fid: w.id, mode: 'chunk', n: 1});
        else if (S.write) rec.push({type: 'recall', fid: w.id, mode: i % 2 === 0 ? 'listenTiles' : 'enTiles', n: 1});
        else rec.push({type: i % 2 === 0 ? 'say' : 'readAloud', fid: w.id, n: 1}); // default track (Haseri 17 Dec): reading and speaking; spelling only with S.write
        if (w.forms) rec.push(S.write ? {type: 'recall', fid: w.forms[1].id, mode: 'enTiles', n: 1, extra: 1} : {type: 'say', fid: w.forms[1].id, n: 1, extra: 1});
      });
      t.push(...shuffle(rec));
      if (half === 1) return t;
      // end cards, grammar note, (5) cloze, (6) dialogue
      cardsAt('end');
      if (D.GRAMMAR[k]) t.push({type: 'grammar', key: k, n: 0});
      const practised = ws.map(w => w.id);
      const K = knownSet(S, practised, k);
      const pool = D.SENTENCES.filter(c => (c.l < l || (c.l === l && c.s <= s)) && textKnown(clozeText(c), K) && c.opts.every(x => textKnown(x, K)));
      const okFor = c => !(S.g === 'f' && c.addr === 'm') && !(S.g === 'm' && c.addr === 'f');
      const own = pool.filter(c => key(c.l, c.s) === k && okFor(c)), older = pool.filter(c => key(c.l, c.s) !== k && okFor(c));
      const seen = new Set(S.seenSent || []);
      const rank = a => [...shuffle(a.filter(c => !seen.has(c.id))), ...shuffle(a.filter(c => seen.has(c.id)))];
      const want = lastOfLesson ? 1 : 2, picked = [];
      const gender = own.filter(c => c.gender);
      if (gender.length) picked.push(rank(gender)[0]);
      for (const c of [...rank(own), ...rank(older)]) { if (picked.length >= want) break; if (!picked.includes(c)) picked.push(c); }
      picked.slice(0, want).forEach(c => {
        if (c.addr && !S.g) t.push({type: 'askGender', n: 0});
        t.push({type: 'cloze', cid: c.id, n: 1});
      });
      if (lastOfLesson) {
        const d = D.DIALOGUES.find(x => key(x.l, x.s) === k && x.lines.every(L => L.pick ? L.pick.filter(o => o.ok).every(o => textKnown(o.he, K)) : textKnown(L.he, K)));
        if (d) t.push({type: 'dialogue', did: d.id, n: 1});
      }
      // end on an easy win (phase A, 17 Dec): the step's first word, Hebrew → meaning, not counted
      if (ws.length) t.push({type: 'recog', fid: FORMS_OF[ws[0].id][0], mode: 'he2en', n: 0, easy: 1});
      return t;
    }
    // (3) one older word: in L1S1 a lesson-0 reading word (read-it task); later a word from an earlier step (recognition)
    function olderTask(k, S, day) {
      if (k === 'L1S1') {
        const parts = S.readParts || [];
        if (!parts.length) return null;   // skipped lesson 0: none (21 tasks)
        const cands = READ_ITEMS.filter(r => parts.includes(r.part) && r.id.startsWith('r-'));
        const r = cands.find(x => x.id === 'r-aba') || cands[0];
        return r ? {type: 'read', rid: r.id, part: r.part, older: 1, n: 1} : null;
      }
      const ws = new Set(stepWords(k).map(w => w.id));
      const cands = Object.keys(S.words || {}).filter(id => FORM[id] && !FORM[id].second && !ws.has(FORM[id].word));
      if (!cands.length) return null;
      const notToday = cands.filter(id => S.words[id].last !== day);
      const id = shuffle(notToday.length ? notToday : cands)[0];
      return {type: 'recog', fid: id, mode: 'he2en', older: 1, n: 1};
    }
    const countTasks = t => t.filter(x => x.n).length;

    // ---------- letter step (skipped letters, jump ahead, tested-out lesson) ----------
    function letterStep(signIds) { return signIds.map(id => ({type: 'sign', sid: id, n: 0, flip: 1})); }
    function skippedSigns(S, targetStep) { // signs of every step before targetStep the learner does not know
      const order = [...PARTS, ...STEPS], idx = order.indexOf(targetStep), out = [];
      for (const st of order.slice(0, idx)) {
        if (isDone(S, st)) continue;
        if (st.startsWith('L0') && S.read === 'yes') continue;
        const ids = st.startsWith('L0') ? partSigns(+st[3]) : stepSigns(st);
        ids.forEach(id => { if (!knows(S, id) && !out.includes(id)) out.push(id); });
      }
      return out;
    }

    // ---------- lesson test-out (§2): 15 words, Hebrew -> meaning, look-alike options + "I don't know" ----------
    function lessonTest(l) { return D.WORDS.filter(w => w.l === l).map(w => ({type: 'test', test: 1, fid: w.forms ? w.forms[0].id : w.id, wid: w.id})); }
    function applyLessonTest(S, l, right, day) { // right = Set of word ids answered right
      const ws = D.WORDS.filter(w => w.l === l), score = ws.filter(w => right.has(w.id)).length, passed = score >= 14;
      ws.forEach(w => FORMS_OF[w.id].forEach((fid, fi) => {
        if (right.has(w.id)) { if (!S.words[fid] || S.words[fid].b < 3) S.words[fid] = {b: 3, d: day + INTERVAL[3], l: day, pr: 1, rd: [], src: 'test', intro: fi ? 0 : 1}; /* 2nd form was not asked: its card shows at its first review */ S.tested[w.id] = 1; }
        else if (passed && !S.words[fid]) S.words[fid] = {b: 1, d: day + 1, l: day, src: 'test', intro: 0};  // missed: box 1, intro card at its first review
      }));
      const letters = [];
      if (passed) [1, 2, 3].forEach(s => { const k = key(l, s); stepSigns(k).forEach(id => { if (!knows(S, id) && !letters.includes(id)) letters.push(id); }); if (!S.done.includes(k)) S.done.push(k); });
      return {score, passed, letters};
    }

    // ---------- Leitner (§9) ----------
    function enterNew(S, fid, day) { if (!S.words[fid]) S.words[fid] = {b: 1, d: day + 1, l: day, src: 'step', intro: 1}; }
    function iKnow(S, fid, day) {
      const prev = S.words[fid] ? Object.assign({}, S.words[fid]) : null;
      FORMS_OF[FORM[fid].word].forEach((id, fi) => { S.words[id] = {b: 3, d: day + INTERVAL[3], l: day, pr: 1, rd: [], src: 'know', intro: fi ? 0 : 1, prev}; });
    }
    function undoKnow(S, wid) { FORMS_OF[wid].forEach(id => { const r = S.words[id]; if (r && r.src === 'know') { if (r.prev) S.words[id] = r.prev; else delete S.words[id]; } }); }
    function applyReview(S, fid, res, day) { // res: right | almost | hint | wrong
      const r = S.words[fid]; if (!r) return null;
      if (!S.rev || S.rev.d !== day) S.rev = {d: day, n: 0};
      S.rev.n++;
      const since = day - (r.l || day);
      if (res === 'right') {
        r.b = Math.min(5, r.b + 1); r.d = day + INTERVAL[r.b];
        if (r.pr) { r.rd = r.rd || []; if (!r.rd.includes(day)) r.rd.push(day); if (r.rd.length >= 2) r.pr = 0; }
      } else if (res === 'wrong') { r.b = Math.max(1, r.b - 1); r.d = day + INTERVAL[r.b]; r.miss = day; r.mc = (r.mc || 0) + 1; }
      else r.d = day + 1; // almost / hint used: same box, due tomorrow
      r.last = day;
      const mark = silentMark(r, since);
      return {since, silent: !!mark, mark};
    }
    // silent 7/30-day memory checks: the first answer on or after day 7 (and day 30) counts, once each (build review 1)
    function silentMark(r, since) {
      if (since >= 30 && !r.s30) { r.s30 = 1; r.s7 = 1; return 30; }
      if (since >= 7 && since < 30 && !r.s7) { r.s7 = 1; return 7; }
      return 0;
    }
    function dueList(S, day) {
      return Object.keys(S.words || {}).filter(id => FORM[id] && S.words[id].d <= day)
        .sort((a, b) => S.words[a].d - S.words[b].d || S.words[a].b - S.words[b].b || (S.words[b].miss || -1) - (S.words[a].miss || -1));
    }
    const reviewsLeft = (S, day) => S.rev && S.rev.d === day ? Math.max(0, DAILY_REVIEW - S.rev.n) : DAILY_REVIEW;
    const todayReviews = (S, day) => dueList(S, day).slice(0, reviewsLeft(S, day));
    function pileLine(S, day) {
      const n = dueList(S, day).length;
      return n > DAILY_REVIEW ? n + ' to review; ' + DAILY_REVIEW + ' a day; back on track in ' + Math.ceil(n / DAILY_REVIEW) + ' days.' : '';
    }
    function gate(S, day) { const n = todayReviews(S, day).length; return n > 10 ? 'must' : n > 0 ? 'offer' : 'none'; }
    const canSpell = (S, fid) => [...strip(FORM[fid].he).replace(/[^\u05D0-\u05EA]/g, '')].every(c => { const L = D.LETTERS.find(x => x.ch === c || x.final === c); return L && knows(S, L.id); });
    function reviewTask(S, fid, day) {
      const f = FORM[fid], r = S.words[fid], b = r.b;
      const t = {fid, review: 1, n: 1};
      if (b <= 1) { const h = [...fid].reduce((a, c) => a + c.charCodeAt(0), 0); return Object.assign(t, {type: 'recog', mode: (day + h) % 2 ? 'listen' : 'he2en', fallback: 'he2en'}); } // box 1: Hebrew → meaning or listen, varied per word (build review 1)
      if (b === 2 || f.chunk) return Object.assign(t, {type: 'recog', mode: f.chunk && b >= 3 && (day % 2) ? 'listen' : 'en2he', near: 1});
      if (!S.write) return Object.assign(t, {type: (b === 3 ? day : day + 1) % 2 ? 'say' : 'readAloud'}); // default track: say it / read it aloud
      if (!canSpell(S, fid)) return Object.assign(t, {type: 'recog', mode: 'en2he', near: 1});
      if (b === 3) return Object.assign(t, {type: 'recall', mode: (day % 2) ? 'listenTiles' : 'enTiles'});
      return Object.assign(t, {type: 'type'});
    }
    function reviewSet(S, day) {
      const out = [];
      todayReviews(S, day).forEach(fid => {
        const r = S.words[fid];
        if (r.intro === 0) out.push({type: 'intro', wid: FORM[fid].word, n: 0, forReview: fid});
        out.push(reviewTask(S, fid, day));
      });
      return out;
    }
    // letter warm-up: its own Leitner (at most 5 letters, most overdue first) + sound pairs on lesson-2 days + 1 shape task
    function warmupDue(S, day) { return Object.keys(S.lt || {}).filter(id => LET[id] && S.lt[id].d <= day).sort((a, b) => S.lt[a].d - S.lt[b].d).slice(0, WARMUP_MAX); }
    function warmupSet(S, day) {
      const ids = warmupDue(S, day), t = [];
      ids.forEach(id => {
        if (id === 'alef') t.push({type: 'readSyl', he: 'אַ', say: 'a', opts: shuffle(['a', 'ha', 'ba']), lt: id});
        else if (id === 'ayin') t.push({type: 'readSyl', he: 'עִ', say: 'i', opts: shuffle(['i', 'a', 'o']), lt: id});
        else t.push({type: 'pickLetter', lid: id, lt: id});
      });
      if (!t.length) return t;
      const lesson2 = STEPS.slice(3).some(k => isDone(S, k)) || isDone(S, 'L1S3');
      if (lesson2) [['אַ', 'הַ'], ['אוֹ', 'הוֹ']].forEach(p => { const i = Math.floor(rnd() * 2); t.push({type: 'soundPair', a: p[0], b: p[1], ans: p[i]}); });
      const groups = D.LOOKALIKE.map(g => g.filter(c => D.LETTERS.some(L => (L.ch === c || L.final === c) && knows(S, L.id)))).filter(g => g.length >= 2);
      if (groups.length) { const g = shuffle(groups)[0], target = g[0]; t.push({type: 'shape', target, among: g}); }
      return t;
    }
    function applyLetter(S, id, ok, day) { const r = S.lt[id]; if (!r) return; r.b = ok ? Math.min(5, r.b + 1) : Math.max(1, r.b - 1); r.d = day + INTERVAL[r.b]; }

    // ---------- lesson check, 2 days after lesson 2 (§9): 10 items, 4 EN->HE, 3 cloze, 3 listen; no hints; only moves down ----------
    function l2Day(S) {
      if (!STEPS.slice(3).every(k => isDone(S, k))) return null;
      if (typeof S.l2day === 'number') return S.l2day;
      return (S.days || []).length ? Math.max(...S.days) : null;
    }
    function lessonCheckState(S, day) {
      if (S.lcheck) return 'done';
      const d = l2Day(S);
      if (d === null) return 'locked';
      return day >= d + 2 ? 'due' : 'soon';
    }
    function lessonCheck(S, day) {
      const learned = shuffle(D.WORDS.filter(w => w.l >= 1 && w.l <= 2 && S.words[FORMS_OF[w.id][0]]).map(w => FORMS_OF[w.id][0]));
      const K = knownSet(S, [], null);
      const okFor = c => !(S.g === 'f' && c.addr === 'm') && !(S.g === 'm' && c.addr === 'f');
      const cl = shuffle(D.SENTENCES.filter(c => okFor(c) && textKnown(clozeText(c), K) && c.opts.every(x => textKnown(x, K)))).slice(0, 3);
      const out = [];
      const nEn = 4 + (3 - cl.length);
      learned.slice(0, nEn).forEach(fid => out.push({type: 'recog', fid, wid: fid, mode: 'en2he', near: 1, test: 1, check: 1, n: 1}));
      cl.forEach(c => out.push({type: 'cloze', cid: c.id, wid: c.id, test: 1, check: 1, n: 1}));
      learned.slice(nEn, nEn + 3).forEach(fid => out.push({type: 'recog', fid, wid: fid, mode: 'listen', test: 1, check: 1, n: 1}));
      return out;
    }
    function checkMiss(S, fid, day) { const r = S.words[fid]; if (!r) return; r.b = Math.max(1, r.b - 1); r.d = day + INTERVAL[r.b]; r.miss = day; r.mc = (r.mc || 0) + 1; }
    // the word behind a cloze answer (to move it down when missed)
    function clozeForm(c) { const t = normTok(c.ok); return Object.values(FORM).find(f => normTok(f.he) === t || formsText(WORD[f.word]).some(x => normTok(x) === t && FORMS_OF[f.word][0] === f.id)) || null; }

    // ---------- progress ----------
    function counts(S) { // Know well · Practising · of 500 (30 items: pair second forms and reading words do not count)
      let well = 0, prac = 0;
      for (const w of D.WORDS) {
        const rs = FORMS_OF[w.id].map(id => S.words[id]).filter(Boolean);
        if (!rs.length) continue;
        if (rs.length === FORMS_OF[w.id].length && rs.every(r => r.b >= 4 && !r.pr)) well++; else prac++;
      }
      // lesson-0 reading words the learner has read count as "Practising" toward 500 (phase A, 17 Dec); not review items
      const read = READ_ITEMS.filter(r => r.id.startsWith('r-') && (S.readParts || []).includes(r.part)).length;
      return {well, prac: prac + read, total: well + prac + read, notYet: D.WORDS.length - well - prac, read};
    }
    function nextStep(S) {
      if (S.read !== 'yes' && !S.skip0) for (const p of PARTS) if (!isDone(S, p)) return p;
      for (const k of STEPS) if (!isDone(S, k)) return k;
      return null;
    }
    const stepsToday = (S, day) => S.sd && S.sd.d === day ? S.sd.n : 0;
    const capReached = (S, day) => stepsToday(S, day) >= (S.cap || 1);
    function stepDone(S, k, day, words) {
      (words || stepWords(k).map(w => w.id)).forEach(wid => FORMS_OF[wid].forEach(fid => enterNew(S, fid, day)));
      if (!S.done.includes(k)) S.done.push(k);
      if (!S.sd || S.sd.d !== day) S.sd = {d: day, n: 0};
      S.sd.n++;
      if (!S.days.includes(day)) S.days = S.days.concat(day).slice(-60);
    }

    // ---------- sync: P|… lines (same Apps Script as before, extended) ----------
    const OPT_KEYS = ['read', 'know', 'g', 'cap', 'onboarded', 'hard', 'translit', 'skip0', 'l2day', 'write'];
    // "Report a problem" (§6): P|r|day|item|task type|choice|learner's answer|free text  (readParts stay P|r|<part>, 3 fields)
    const clean = x => String(x == null ? '' : x).replace(/[|\r\n]+/g, ' ').replace(/  +/g, ' ').slice(0, 300);
    const repLine = r => ['P', 'r', r.d, r.item, r.type, r.c, r.ans, r.text].map(clean).join('|');
    function encode(S) {
      const out = ['P|v|2'];
      S.done.forEach(id => out.push('P|s|' + id));
      OPT_KEYS.forEach(k => { if (S[k] !== undefined && S[k] !== null) out.push('P|o|' + k + '|' + S[k]); });
      (S.days || []).forEach(d => out.push('P|d|' + d));
      S.lk.forEach(id => out.push('P|l|' + id));
      for (const id in S.words) { const r = S.words[id]; out.push(['P', 'w', id, r.b, r.d, r.l || 0, r.last || 0, r.pr ? 1 : 0, (r.rd || []).join(':'), r.src || '', r.intro === 0 ? 0 : 1, r.miss || '', r.mc || 0, r.s7 ? 1 : 0, r.s30 ? 1 : 0].join('|')); }
      for (const id in S.lt) out.push('P|L|' + id + '|' + S.lt[id].b + '|' + S.lt[id].d);
      (S.readParts || []).forEach(p => out.push('P|r|' + p));
      Object.keys(S.tested || {}).forEach(id => out.push('P|t|' + id));
      (S.fmt || []).forEach(f => out.push('P|f|' + f));
      (S.reports || []).forEach(r => out.push(repLine(r)));
      if (S.lcheck) out.push('P|c|' + S.lcheck.d + '|' + S.lcheck.score);
      return out;
    }
    function decodeInto(S, lines) { // merge: keeps the higher box, never deletes
      let v1 = true; const freshDev = !S.done.length && !Object.keys(S.words || {}).length; // new device: the code's settings win
      (lines || []).forEach(e => {
        const p = String(e).split('|'); if (p[0] !== 'P') return;
        if (p[1] === 'v') v1 = false;
      });
      (lines || []).forEach(e => {
        const p = String(e).split('|'); if (p[0] !== 'P') return;
        const val = x => x === 'true' ? true : x === 'false' ? false : /^\d+$/.test(x) ? +x : x;
        if (p[1] === 's') { const id = p[2]; if ((PARTS.includes(id) || STEPS.includes(id)) && !S.done.includes(id)) S.done.push(id); }
        if (p[1] === 'o') { const k = p[2]; if (v1 && k === 'skip0') { if (p[3] === 'true' && !S.read) S.read = 'yes'; } else if ((OPT_KEYS.includes(k) || (v1 && k === 'read')) && (S[k] === undefined || S[k] === null || (freshDev && (k === 'cap' || k === 'translit')))) S[k] = val(p[3]); }
        if (p[1] === 'd' && !S.days.includes(+p[2])) S.days.push(+p[2]);
        if (p[1] === 'l' && signObj(p[2]) && !S.lk.includes(p[2])) S.lk.push(p[2]);
        if (p[1] === 'w') {
          const id = RENAME[p[2]] && v1 ? RENAME[p[2]] : p[2]; if (!FORM[id]) return;
          const r = {b: +p[3], d: +p[4], l: +(p[5] || 0) || (+p[4] - INTERVAL[+p[3]] || 0), last: +(p[6] || 0), pr: +(p[7] || 0), rd: p[8] ? p[8].split(':').map(Number) : [], src: p[9] || 'step', intro: p[10] === '0' ? 0 : 1};
          if (p[11]) r.miss = +p[11]; if (+p[12]) r.mc = +p[12]; if (p[13] === '1') r.s7 = 1; if (p[14] === '1') r.s30 = 1;
          const cur = S.words[id]; if (!cur || r.b > cur.b) S.words[id] = r;
          const w = WORD[id]; if (v1 && w && w.forms && !S.words[w.forms[1].id]) S.words[w.forms[1].id] = Object.assign({}, r);
        }
        if (p[1] === 'L' && LET[p[2]]) { const cur = S.lt[p[2]]; if (!cur || +p[3] > cur.b) S.lt[p[2]] = {b: +p[3], d: +p[4]}; }
        if (p[1] === 'r' && p.length > 3) { S.reports = S.reports || []; const r = {d: +p[2], item: p[3], type: p[4], c: p[5], ans: p[6] || '', text: p[7] || ''}; if (!S.reports.some(x => repLine(x) === repLine(r))) S.reports.push(r); return; }
        if (p[1] === 'r' && /^[123]$/.test(p[2]) && !S.readParts.includes(+p[2])) S.readParts.push(+p[2]);
        if (p[1] === 'c' && !S.lcheck) S.lcheck = {d: +p[2], score: +p[3]};
        if (p[1] === 't') S.tested[p[2]] = 1;
        if (p[1] === 'f' && !S.fmt.includes(p[2])) S.fmt.push(p[2]);
      });
      if (v1) { if (S.done.some(x => PARTS.includes(x))) PARTS.forEach((x, i) => { if (S.done.includes(x)) { if (!S.readParts.includes(i + 1)) S.readParts.push(i + 1); partSigns(i + 1).forEach(id => addSign(S, id, 0)); } }); }
      return S;
    }

    // ---------- distractors ----------
    function distract(fid, n, near, pool) { // near = same group first (§9); far = other groups
      const f = FORM[fid], base = strip(f.he);
      const all = Object.values(FORM).filter(x => x.id !== fid && x.en !== f.en && x.word !== f.word && (!pool || pool.has(x.word)));
      const score = x => (near ? (x.group && x.group === f.group ? 6 : 0) + [...new Set(strip(x.he))].filter(c => base.includes(c) && c !== ' ').length : (x.group && x.group === f.group ? -3 : 0)) + rnd() * 2;
      const chosen = all.sort((a, b) => score(b) - score(a)).slice(0, n);
      if (chosen.length < n) Object.values(FORM).filter(x => x.id !== fid && x.word !== f.word && !chosen.includes(x) && x.en !== f.en).slice(0, n - chosen.length).forEach(x => chosen.push(x));
      return chosen;
    }
    function tilesFor(S, fid, extraMax) { // the word's letters + at most 2 extra taught letters, not look-alikes (lessons 1-2)
      const target = [...strip(FORM[fid].he).replace(/[^\u05D0-\u05EA]/g, '')];
      const look = c => D.LOOKALIKE.some(g => g.includes(c) && target.some(x => g.includes(x)));
      const taught = D.LETTERS.filter(L => knows(S, L.id)).map(L => L.ch).filter(c => !target.includes(c) && !look(c));
      const extra = shuffle(taught).slice(0, extraMax === undefined ? 2 : extraMax);
      return {target: target.join(''), tiles: shuffle([...target, ...extra])};
    }

    return {INTERVAL, DAILY_REVIEW, STEP_MAX, STEPS, PARTS, WORD, FORM, FORMS_OF, LET, VOW, MIN, READ_BY, READ_ITEMS,
      fresh, migrate, silentMark, partSigns, stepSigns, addSign, signKind, signObj, knownSet, textKnown, composePart, partTest, soundPool,
      composeStep, countTasks, letterStep, skippedSigns, lessonTest, applyLessonTest, enterNew, iKnow, undoKnow, applyReview,
      dueList, todayReviews, reviewsLeft, pileLine, gate, reviewTask, reviewSet, warmupDue, warmupSet, applyLetter, counts,
      nextStep, stepsToday, capReached, stepDone, encode, decodeInto, distract, tilesFor, stepWords, shuffle, isDone, knows, canSpell,
      lessonCheck, lessonCheckState, l2Day, clozeForm, checkMiss};
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = {makeEngine};
  else root.makeEngine = makeEngine;
})(this);

#!/usr/bin/env node
// End-to-end walk of the trial app (phase 2 engine). Run: node nisayon/tools/e2e.js
// Serves nisayon/ with python3 -m http.server and drives Chromium with Playwright.
// Walks: (1) a non-reader: onboarding → lesson 0 part 1 → jump to L1S1 (letter step first) → L1S1 with one wrong answer
// and one same-sound "almost", then the home counts; (2) a reader who passes the lesson-1 test-out, then My words (search, notes);
// (3) a step that is stopped and resumed, with "Report a problem"; (4) settings: dark mode; (5) the lesson check 2 days after
// lesson 2 (fake clock); (6) offline reload through the service worker, and the installed app's first screen.
// Phone screenshots: set SHOTS=/some/dir (home, a task with feedback, My words, settings in dark mode).
// Asserts: no console errors (blocked Google Fonts and missing audio clips — "Recording soon" — are expected), L1S1 ≤ 22 tasks.
'use strict';
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const path = require('path'), http = require('http'), fs = require('fs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, {recursive: true});
const shot = async (page, name) => { if (!SHOTS) return; await page.waitForTimeout(400); await page.screenshot({path: path.join(SHOTS, name + '.png')}); };

const ROOT = path.join(__dirname, '..');
const PORT = 8000 + Math.floor(Math.random() * 900);
const URL = 'http://127.0.0.1:' + PORT + '/index.html';
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) failures++; };

function waitServer(tries) {
  return new Promise((res, rej) => {
    const go = n => http.get(URL, r => { r.resume(); res(); }).on('error', () => n > 0 ? setTimeout(() => go(n - 1), 200) : rej(new Error('server did not start')));
    go(tries);
  });
}
const ignorable = m => {
  const u = (m.location && m.location().url) || '';
  return /fonts\.(googleapis|gstatic)\.com/.test(u) || /fonts\.(googleapis|gstatic)/.test(m.text()) || /\/audio\/[^/]+\.mp3/.test(u);
};

async function newPage(browser, errors) {
  const ctx = await browser.newContext({viewport: {width: +(process.env.VW || 390), height: +(process.env.VH || 844)}, deviceScaleFactor: 2});
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); // no outside network in tests
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !ignorable(m)) errors.push(m.text() + ' @ ' + ((m.location() || {}).url || '')); });
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('dialog', d => d.accept());
  return page;
}

// Current state of the session runner, read through the test hook.
const peek = page => page.evaluate(() => {
  const A = window.__app, Q = A.Q, sheet = document.getElementById('sheet').classList.contains('show');
  if (!Q) return {q: false, h2: (document.querySelector('h2') || {}).textContent || ''};
  const t = Q.tasks[Q.i] || {};
  const f = t.fid && A.E.FORM[t.fid];
  return {q: true, mk: Q.meta.kind + '|' + (Q.meta.id || Q.meta.l || Q.meta.p || '') + '|' + (Q.meta.half || ''), i: Q.i, type: t.type, mode: t.mode, fid: t.fid, again: !!t.again, kind: Q.meta.kind, sheet,
    target: f ? f.he.replace(/[\u0591-\u05C7]/g, '').replace(/[^\u05D0-\u05EA]/g, '') : '',
    res: sheet ? document.getElementById('res').dataset.res : null, demo: !!document.getElementById('demoOk'),
    counted: Q.tasks.filter(x => x.n).length};
});
const ready = page => page.waitForSelector('#app [data-ok], #app #cont, #app #chk, #app #show, #app .choice, #demoOk, #sheet.show #cont', {timeout: 8000});

async function buildTiles(page, word) {
  for (const c of word) await page.locator('#tiles .tile:not(.used)[data-c="' + c + '"]').first().click();
}
async function typeKeys(page, word) { for (const c of word) await page.locator('.kb button[data-k="' + c + '"]').click(); }

// Solve the current session to its end. plan(st) may return 'wrong' or {almost:'typed text'} for a task.
async function solve(page, plan, stopAfter, onSheet) {
  const seen = [];
  let mk = null;
  for (let guard = 0; guard < 400; guard++) {
    await page.waitForTimeout(30);
    let st = await peek(page);
    if (!st.q) return seen;
    await ready(page); st = await peek(page);
    if (!st.q) return seen;
    if (mk === null) mk = st.mk; else if (st.mk !== mk) return seen; // the next session started
    if (st.sheet) { seen.push({type: st.type, res: st.res, fid: st.fid}); if (onSheet) await onSheet(st, seen.length); await page.click('#sheet #cont'); if (stopAfter && seen.length >= stopAfter) return seen; continue; }
    if (st.demo) { await page.click('#demoOk'); continue; }
    const p = plan ? plan(st) : null;
    const t = st.type;
    if (t === 'sign') {
      if (await page.locator('#app .opt').count()) { await page.click('#app .opt[data-ok="true"]'); }
      await page.click('#app #cont'); seen.push({type: t}); continue;
    }
    if (t === 'intro' || t === 'grammar') { await page.click('#app #cont'); seen.push({type: t}); continue; }
    if (t === 'askGender') { await page.locator('.choice').first().click(); continue; }
    if (t === 'shape') { /* not in these walks */ }
    if (await page.locator('#app #show').count()) {                    // say it / read it aloud: reveal, wait for the self-mark, mark
      await page.click('#app #show');
      await page.waitForSelector('#saidit:not([disabled])', {timeout: 8000});
      seen.push({type: t, said: 1});
      await page.click(p === 'wrong' ? '#notyet' : '#saidit');
      continue;
    }
    if (await page.locator('#tiles, #typed').count()) {
      if (p && p.almost) { await page.click('#typeinstead'); await typeKeys(page, p.almost); }
      else if (p === 'wrong') await buildTiles(page, [...st.target].reverse().join(''));
      else await buildTiles(page, st.target);
      await page.click('#chk');
      continue;
    }
    // multiple choice
    await page.click('#app .opt[data-ok="' + (p === 'wrong' ? 'false' : 'true') + '"]');
  }
  throw new Error('session did not end');
}

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], {cwd: ROOT, stdio: 'ignore'});
  let browser;
  try {
    await waitServer(50);
    browser = await chromium.launch();

    // ---------- 1. non-reader ----------
    console.log('1. Non-reader: onboarding → lesson 0 part 1 → L1S1');
    let errors = [];
    let page = await newPage(browser, errors);
    await page.goto(URL);
    await page.evaluate(() => { __app.S.write = true; });                 // this walk covers the writing track (tiles, keyboard)
    const t0 = Date.now();
    await page.click('#start');
    await page.click('.choice[data-v="no"]');
    await page.click('.choice[data-v="m"]');
    let st = await peek(page);
    ok(st.q && st.kind === 'part' && st.type === 'sign', 'lesson 0 part 1 starts at once after 2 questions');
    const firstTypes = await page.evaluate(() => __app.Q.tasks.slice(0, 5).map(t => t.sid || t.rid || t.he));
    ok(JSON.stringify(firstTypes) === JSON.stringify(['alef', 'bet', 'v-a', 'אַ', 'r-aba']), 'order: א card → ב card → "a" card → read אַ → read אַבָּא (' + firstTypes.join(', ') + ')');
    let firstWordAt = null;
    const seen0 = await solve(page, s => { if (s.type === 'read' && firstWordAt === null) firstWordAt = Date.now() - t0; return null; });
    ok(/real Hebrew words/.test((await peek(page)).h2), 'part 1 finish screen');
    ok(seen0.filter(x => x.type === 'read').length === 4, 'part 1 has the 4 reading words (alphabet order: א ב ג ד)');
    ok(await page.locator('#capline').count() === 1, 'first finish screen shows the inline "steps a day" choice');
    ok(await page.locator('#codecard').count() === 1, 'first finish screen: one extra card, "Save your code"');
    let S = await page.evaluate(() => __app.S);
    ok(S.done.includes('L0S1') && S.lk.includes('bet') && S.lt.bet && S.lt.bet.b === 1, 'part done, letters taught and in the letter warm-up');
    ok(await page.locator('#anyway').count() === 1, 'daily cap 1 reached: "One more step anyway" link');
    await page.click('#app #cont'); // Done for today → home
    await page.click('[data-step="L1S1"]');                                  // jump ahead
    ok(await page.locator('.warn').count() === 1, 'jump past lesson 0: one-line warning for a non-reader');
    await page.click('#letters');
    await solve(page);                                                       // letter step: cards of parts 2-3
    st = await peek(page);
    ok(st.q && st.kind === 'step' && st.counted <= 22, 'L1S1 starts after the letter step; counted tasks = ' + st.counted + ' (≤ 22)');
    S = await page.evaluate(() => __app.S);
    ok(['gimel', 'dalet', 'he', 'mem', 'lamed', 'yod', 'v-o', 'v-i'].every(id => S.lk.includes(id)), 'skipped letters learned in the letter step');
    let wrongDone = false, almostDone = false, shotDone = false;
    const seen1 = await solve(page, s => {
      if (!wrongDone && s.type === 'recog' && !s.again) { wrongDone = true; return 'wrong'; }
      if (!almostDone && s.type === 'recall' && s.fid === 'w103' && !s.again) { almostDone = true; return {almost: 'אטה'}; }
      return null;
    }, 0, async s => {
      if (!shotDone && s.res === 'wrong') {
        shotDone = true;
        ok(await page.locator('#sheet #repbtn').count() === 1, 'feedback screen has "Report a problem"');
        ok(await page.locator('.opt.right').count() === 1 && await page.locator('.opt.wrong').count() === 1, 'right / wrong option marked (✓ / ✗, not colour only)');
        await shot(page, '2-task-feedback');
      }
    });
    ok(seen1.some(x => x.res === 'wrong'), 'one wrong answer shown as wrong');
    ok(seen1.some(x => x.res === 'almost' && x.fid === 'w103'), 'אטה for אַתָּה = "almost" (same-sound ט/ת)');
    ok(seen1.some(x => x.type === 'copy'), 'almost / spelling mistake → copy task');
    const reask = seen1.filter(x => x.type === 'recog').length;
    ok(reask >= 6, 'wrong answer re-asked (recognition answers: ' + reask + ')');
    ok(seen1.some(x => x.type === 'read'), 'older lesson-0 word (read-it task) inside L1S1');
    ok(seen1.some(x => x.type === 'cloze'), 'cloze in L1S1');
    S = await page.evaluate(() => __app.S);
    ok(/Step done/.test((await peek(page)).h2) && S.done.includes('L1S1'), 'L1S1 finish screen');
    ok(['w101', 'w102', 'w103', 'w108', 'w109'].every(id => S.words[id] && S.words[id].b === 1 && S.words[id].d === S.words[id].l + 1), 'new words enter box 1, first review tomorrow');
    ok(await page.locator('#codecard, #a2hs, #remcard').count() === 0, 'at most one extra card per visit (none on the 2nd finish screen)');
    await page.click('#app #cont');                                          // Done for today → home
    const homeTxt = id => page.locator(id + ' b').textContent();
    const readN = await page.evaluate(() => __app.E.counts(__app.S).read);
    ok(await homeTxt('#st-prac') === String(5 + readN) && await homeTxt('#st-well') === '0', 'home counts after the step: Practising 5 + ' + readN + ' lesson-0 words · Know well 0 · of 500');
    ok(/1 step ✓ \+ today's reviews ✓/.test(await page.locator('#daygoal').textContent()), 'day goal "1 step + today\'s reviews ✓"');
    ok(await page.locator('#week i.on').count() === 1, 'week dots: today counted');
    ok(await page.locator('#tabs:not(.hidden) button').count() === 3 && await page.locator('#gear').count() === 1, '3 tabs + gear on home');
    await shot(page, '1-home');
    // next day: reviews before the next step (1-10 due: offered first, with "Later today")
    await page.evaluate(() => localStorage.setItem('proto500_dayoffset', '1'));
    await page.reload();
    ok(/review 5 words/.test(await page.locator('.go .what').textContent()), 'next day: home Continue includes "review 5 words"');
    await page.click('#go');
    ok(await page.locator('#later').count() === 1, '1-10 due: review offered first with "Later today"');
    await page.click('#app .btn:not(#later)');
    st = await peek(page);
    ok(st.kind === 'review' && (await page.evaluate(() => __app.Q.tasks.length)) === 5, 'review set: the 5 due words');
    let rw = false;
    await solve(page, s => (!rw && !s.again ? (rw = true, 'wrong') : null));
    S = await page.evaluate(() => __app.S);
    const boxes = ['w101', 'w102', 'w103', 'w108', 'w109'].map(id => S.words[id].b).sort().join('');
    ok(boxes === '12222', 'Leitner: 4 right → box 2, 1 wrong stays in box 1 (' + boxes + ')');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    console.log('  (first reading word after ' + (firstWordAt / 1000).toFixed(1) + ' s of automated clicks)');
    await page.context().close();

    // ---------- 2. reader passes the lesson-1 test-out ----------
    console.log('2. Reader who knows some words: lesson-1 test-out');
    errors = [];
    page = await newPage(browser, errors);
    await page.goto(URL);
    await page.click('#start');
    await page.click('.choice[data-v="yes"]');
    await page.click('.choice[data-v="some"]');
    await page.click('.choice[data-v="f"]');
    st = await peek(page);
    ok(st.kind === 'ltest' && (await page.evaluate(() => __app.Q.tasks.length)) === 15, 'test-out: 15 items');
    ok(await page.locator('.tr').count() === 0 && await page.locator('#hint').count() === 0, 'no transliteration, no hints');
    let n = 0;
    await solve(page, () => (n++ === 3 ? 'wrong' : null));                  // 14 of 15
    ok(await page.locator('#testres[data-passed="true"]').count() === 1, '14/15 passes');
    S = await page.evaluate(() => __app.S);
    ok(['L1S1', 'L1S2', 'L1S3'].every(k => S.done.includes(k)), 'lesson 1 skipped');
    const inBox3 = Object.entries(S.words).filter(([, r]) => r.b === 3 && r.pr === 1).length;
    const box1 = Object.entries(S.words).filter(([, r]) => r.b === 1).length;
    ok(inBox3 >= 14 && box1 >= 1, 'passed words → box 3 "Practising" (' + inBox3 + '), missed → box 1 (' + box1 + ')');
    await page.click('#app #cont');                                               // the lesson's letters as a letter step
    await solve(page);
    ok(await page.locator('#startl2').count() === 1 && await page.locator('#app #cont').textContent() === 'Test out of lesson 2', 'lesson-2 test-out offered at once');
    S = await page.evaluate(() => __app.S);
    ok(['shin', 'nun', 'kaf', 'het', 'pe', 'ayin', 'v-u', 'v-e', 'v-shva'].every(id => S.lk.includes(id)), 'skipped lesson-1 letters ran as a letter step');
    const counts = await page.evaluate(() => __app.E.counts(__app.S));
    ok(counts.well === 0 && counts.prac === 15, 'home counts: Know well 0 · Practising 15');
    // My words tab
    await page.click('#app .btn.ghost');                                         // Home
    await page.click('#tabs [data-tab="words"]');
    ok(/Know well 0 · Practising 15 · Not yet 15 · Due\s+today\s+0 · Understood by ear 0/.test(await page.locator('#wstats').textContent()), 'My words stats line');
    ok(await page.locator('#mynotes .newtag').count() === 3, 'My notes: the 3 notes of the tested-out lesson, marked new');
    await shot(page, '3-my-words');
    await page.fill('#wsearch', 'shalom');
    let vis = await page.locator('#wlist .wl:not(.hidden)').evaluateAll(r => r.map(x => x.dataset.wid));
    ok(vis.length === 1 && vis[0] === 'w101', 'search "shalom" finds שָׁלוֹם only (' + vis.join(',') + ')');
    await page.fill('#wsearch', 'ani');
    vis = await page.locator('#wlist .wl:not(.hidden)').evaluateAll(r => r.map(x => x.dataset.wid));
    ok(vis.includes('w102'), 'search "ani" finds אֲנִי (' + vis.join(',') + ')');
    await page.fill('#wsearch', 'qqq');
    ok(await page.locator('#nohit:not(.hidden)').count() === 1, 'no match: "No word matches."');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.context().close();

    // ---------- 3. resumed step ----------
    console.log('3. Stop in the middle of a step and resume');
    errors = [];
    page = await newPage(browser, errors);
    await page.goto(URL);
    await page.click('#start');
    await page.click('.choice[data-v="yes"]');
    await page.click('.choice[data-v="new"]');
    await page.locator('.choice').first().click();
    st = await peek(page);
    ok(st.kind === 'step' && st.counted === 21, 'reader starts L1S1 at once; no lesson-0 word → 21 tasks (' + st.counted + ')');
    let reported = false;
    await solve(page, null, 4, async () => {
      if (reported) return; reported = true;
      await page.click('#repbtn');
      await page.click('#repbox .choice[data-c="accept"]');
      await page.fill('#reptext', 'my | test note');
      await page.click('#repsend');
      ok(await page.locator('#repdone').count() === 1, 'report a problem: 3 choices + text, confirmation shown');
    });
    const rep = await page.evaluate(() => { const S = __app.S, lines = __app.E.encode(S).filter(l => l.startsWith('P|r|') && l.split('|').length > 3); const back = __app.E.decodeInto(__app.E.fresh(), __app.E.encode(S)); return {n: (S.reports || []).length, lines, back: (back.reports || []).length, parts: back.readParts}; });
    ok(rep.n === 1 && rep.lines.length === 1 && /\|accept\|/.test(rep.lines[0]) && /my test note$/.test(rep.lines[0]), 'report saved and in the sync payload: ' + rep.lines[0]);
    ok(rep.back === 1 && rep.parts.length === 0, 'report survives decode; does not touch read parts');
    const before = await page.evaluate(() => __app.Q.i);
    await page.reload();
    ok(await page.locator('#go').textContent() === '▶ Continue where you stopped', 'home offers "Continue where you stopped"');
    await page.click('#go');
    const after = await page.evaluate(() => __app.Q.i);
    ok(after === before, 'resumed at the same task (' + after + ')');
    await solve(page);
    S = await page.evaluate(() => __app.S);
    ok(S.done.includes('L1S1'), 'resumed step finished');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.context().close();

    // ---------- 4. settings: dark mode ----------
    console.log('4. Settings: dark mode');
    errors = [];
    page = await newPage(browser, errors);
    await page.goto(URL);
    await page.click('#start');
    await page.click('.choice[data-v="yes"]');
    await page.click('.choice[data-v="new"]');
    await page.locator('.choice').first().click();
    await page.click('.sess-top .icon-btn');                                       // X → "Stop here? Your answers are saved." (accepted)
    await page.click('#gear');
    const setIds = ['set-tr', 'set-big', 'set-slow', 'set-mute', 'set-sfx', 'set-anim', 'set-dark', 'set-kb', 'set-cap', 'set-hard', 'set-week', 'set-g', 'set-skip0', 'set-rem'];
    ok((await Promise.all(setIds.map(id => page.locator('#' + id).count()))).every(n => n === 1), 'all §10 settings in one place');
    await page.selectOption('#set-dark', 'on');
    const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    ok(await page.evaluate(() => document.body.classList.contains('dark')) && /rgb\(15, 18, 32\)/.test(await bg()), 'dark mode on (' + await bg() + ')');
    await shot(page, '4-settings-dark');
    await page.reload();
    ok(await page.evaluate(() => document.body.classList.contains('dark')), 'dark mode kept after reload');
    await page.click('#gear');
    await page.selectOption('#set-dark', 'off');
    ok(!(await page.evaluate(() => document.body.classList.contains('dark'))), 'dark mode off');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.context().close();

    // ---------- 5. lesson check, 2 days after lesson 2 ----------
    console.log('5. Lesson check (fake clock)');
    errors = [];
    page = await newPage(browser, errors);
    await page.goto(URL);
    await page.evaluate(() => {
      const E = __app.E, d = today(), S = E.fresh();
      Object.assign(S, {onboarded: true, read: 'yes', know: 'new', g: 'm', codeOffered: d, a2hsOffered: d, remOffered: d, done: [...E.STEPS], days: [d], l2day: d});
      [1, 2, 3].forEach(p => E.partSigns(p).forEach(id => E.addSign(S, id, d + 30)));
      E.STEPS.forEach(k => E.stepSigns(k).forEach(id => E.addSign(S, id, d + 30)));
      Object.keys(E.FORM).forEach(id => { S.words[id] = {b: 3, d: d + 10, l: d - 6, last: d - 2, src: 'step', intro: 1}; });
      localStorage.setItem('proto500_state', JSON.stringify(S));
    });
    await page.reload();
    ok(await page.locator('#pilotdone').count() === 1, 'after lesson 2: "Pilot complete" home');
    ok(await page.locator('#lcheck').count() === 0, 'lesson check locked on the day lesson 2 ends');
    await page.evaluate(() => localStorage.setItem('proto500_dayoffset', '2'));
    await page.reload();
    ok(await page.locator('#lcheck').count() === 1, '2 days later: lesson check on home');
    await page.click('#lcstart');
    const lc = await page.evaluate(() => __app.Q.tasks.map(t => t.type + '/' + (t.mode || '')));
    ok(lc.length === 10 && lc.filter(x => x === 'recog/en2he').length === 4 && lc.filter(x => x === 'cloze/').length === 3 && lc.filter(x => x === 'recog/listen').length === 3, 'lesson check: 10 items, 4 EN→HE, 3 cloze, 3 listen');
    ok(await page.locator('#reveal, #hint').count() === 0, 'no hints');
    let lcWrong = 0;
    await solve(page, () => (lcWrong++ < 2 ? 'wrong' : null));
    ok((await page.locator('#lcres').textContent()) === '8/10 remembered without help', 'result: "8/10 remembered without help"');
    S = await page.evaluate(() => __app.S);
    const down = Object.values(S.words).filter(r => r.b === 2).length, up = Object.values(S.words).filter(r => r.b > 3).length;
    ok(down === 2 && up === 0, 'missed words only move down (2 down, none up)');
    ok(S.lcheck && S.lcheck.score === 8, 'lesson check stored');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.context().close();

    // ---------- 7. default track: reading and speaking, no spelling ----------
    console.log('7. Default track: say it / read it aloud, no tiles or keyboard');
    errors = [];
    page = await newPage(browser, errors);
    await page.goto(URL);
    await page.click('#start');
    await page.click('.choice[data-v="yes"]');
    await page.click('.choice[data-v="new"]');
    await page.click('.choice[data-v="m"]');
    let sawTiles = false;
    const seen7 = await solve(page, s => (s.type === 'say' && !s.again && !sawTiles ? (sawTiles = 'w', 'wrong') : null), 0, async s => { if (await page.locator('#tiles, #typed').count()) sawTiles = true; });
    ok(seen7.some(x => x.type === 'say') && seen7.some(x => x.type === 'readAloud'), 'L1S1 default: "Say it" and "Read it aloud" tasks');
    ok(seen7.some(x => x.type === 'say' && x.res === 'wrong'), '"Not yet" counts as a miss (re-asked)');
    ok(!seen7.some(x => x.type === 'recall' || x.type === 'type' || x.type === 'copy'), 'no tile, typing or copy task when writing is off');
    ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.context().close();

    // ---------- 6. offline ----------
    console.log('6. Offline (service worker) and the installed app');
    errors = [];
    page = await newPage(browser, errors);
    await page.goto(URL);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, {timeout: 8000});
    ok(await page.evaluate(() => caches.keys().then(k => k.some(x => x.startsWith('nisayon-app-')))), 'service worker active, app files cached');
    await page.context().setOffline(true);
    await page.reload();
    ok(await page.locator('#start').count() === 1, 'offline reload: the app loads from the cache');
    ok(await page.locator('#offline:not(.hidden)').count() === 1, '"Offline" sign shown');
    await page.click('#start');
    await page.click('.choice[data-v="no"]');
    await page.click('.choice[data-v="m"]');
    ok((await peek(page)).kind === 'part', 'offline: lesson 0 starts');
    const p2 = await page.context().newPage();
    p2.on('pageerror', e => errors.push('pageerror: ' + e.message));
    await page.evaluate(() => { localStorage.clear(); });
    await p2.goto(URL.replace('index.html', '?app=1'));
    ok(/Continue with your code\?/.test(await p2.locator('#installed').textContent()), 'installed app with empty storage: "Continue with your code?" (offline, from cache)');
    await page.context().setOffline(false);
    ok(errors.filter(e => !/sw\.js/.test(e)).length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
    await page.context().close();
  } catch (e) {
    console.log('✗ ' + (e.stack || e)); failures++;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
  console.log(failures ? '\n✗ e2e FAILED: ' + failures : '\n✓ e2e passed');
  process.exit(failures ? 1 : 0);
})();

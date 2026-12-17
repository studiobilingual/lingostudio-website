#!/usr/bin/env node
// End-to-end walk of the trial app (phase 2 engine). Run: node nisayon/tools/e2e.js
// Serves nisayon/ with python3 -m http.server and drives Chromium with Playwright.
// Walks: (1) a non-reader: onboarding → lesson 0 part 1 → jump to L1S1 (letter step first) → L1S1 with one wrong answer
// and one same-sound "almost"; (2) a reader who passes the lesson-1 test-out; (3) a step that is stopped and resumed.
// Asserts: no console errors (blocked Google Fonts and missing audio clips — "Recording soon" — are expected), L1S1 ≤ 22 tasks.
'use strict';
const {chromium} = require('playwright');
const {spawn} = require('child_process');
const path = require('path'), http = require('http');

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
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}});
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
const ready = page => page.waitForSelector('#app [data-ok], #app #cont, #app #chk, #app .choice, #demoOk, #sheet.show #cont', {timeout: 8000});

async function buildTiles(page, word) {
  for (const c of word) await page.locator('#tiles .tile:not(.used)[data-c="' + c + '"]').first().click();
}
async function typeKeys(page, word) { for (const c of word) await page.locator('.kb button[data-k="' + c + '"]').click(); }

// Solve the current session to its end. plan(st) may return 'wrong' or {almost:'typed text'} for a task.
async function solve(page, plan, stopAfter) {
  const seen = [];
  let mk = null;
  for (let guard = 0; guard < 400; guard++) {
    await page.waitForTimeout(30);
    let st = await peek(page);
    if (!st.q) return seen;
    await ready(page); st = await peek(page);
    if (!st.q) return seen;
    if (mk === null) mk = st.mk; else if (st.mk !== mk) return seen; // the next session started
    if (st.sheet) { seen.push({type: st.type, res: st.res, fid: st.fid}); await page.click('#sheet #cont'); if (stopAfter && seen.length >= stopAfter) return seen; continue; }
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
    ok(seen0.filter(x => x.type === 'read').length === 3, 'part 1 has the 3 reading words');
    ok(await page.locator('#capline').count() === 1, 'first finish screen shows the inline "steps a day" choice');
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
    let wrongDone = false, almostDone = false;
    const seen1 = await solve(page, s => {
      if (!wrongDone && s.type === 'recog' && !s.again) { wrongDone = true; return 'wrong'; }
      if (!almostDone && s.type === 'recall' && s.fid === 'w103' && !s.again) { almostDone = true; return {almost: 'אטה'}; }
      return null;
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
    await solve(page, null, 4);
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
  } catch (e) {
    console.log('✗ ' + (e.stack || e)); failures++;
  } finally {
    if (browser) await browser.close();
    srv.kill();
  }
  console.log(failures ? '\n✗ e2e FAILED: ' + failures : '\n✓ e2e passed');
  process.exit(failures ? 1 : 0);
})();

#!/usr/bin/env node
// HOME の入口を押した時の動き(69-home-refresh.jsx の openHomeSign・r1226-828)を、本物の画面で確かめる。通信は全部止める
//   node tools/ui/home-entry-move-check.js
// 見ること: ①5つの入口とも、押すと中のキャラが動き、その入口の画面が開く ②続けて押しても・ほかの入口を押しても、開くのは最初の1つだけ
//   ③何もしない時は、札の中は動かない ④「動きを減らす」の人は動かさず、すぐ開く ⑤手を振る絵が読めない時も、今の絵のまま開く ⑥戻ると札は元の形
//   ⑦動き出しでも途中でも、キャラが消えるコマが無い(押した時を録画して数える。数えるのは home-entry-move-frames.js --live)・欠けない作りが残っている
'use strict';
const ROOT = require('path').resolve(__dirname, '../..');
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${pass || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!pass) ng++; };
const { serve, boot, DOORS } = require('./home-entry-move-lib');
//   ⑧動きの後半から、絵の中へ入り込む(69-home-sign-dive.jsx)。動かすのは transform と opacity だけ・押してから0.6秒以内に次の画面・終わると写しも HOME の倍率も残らない
//   ⑩入口を押した直後に下のメニューを押したら、あとから押した方に居る(入口は開かない・写しも残らない)
//   ⑨奥の絵が読めていない時は、入り込まずに開く
// 札の中で、いま動いている物の数
const MOVING = (sel) => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(sel) && a.effect.target.closest('.mh-hr-sign-pair,.mh-hr-sign-land')).length;
const press = (page, sel, also = null) => page.evaluate(([s, other, fn]) => {
  const moving = eval(`(${fn})`), sign = document.querySelector(s), idle = moving(s); sign.click(); sign.click(); if (other) document.querySelector(other).click();
  const mine = document.getAnimations().filter((a) => a.effect && a.effect.target && sign.contains(a.effect.target) && a.effect.target.closest('.mh-hr-sign-pair,.mh-hr-sign-land'));
  return { light: mine.length > 0 && mine.every((a) => a.effect.getKeyframes().every((k) => !('transformOrigin' in k))), ready: [...sign.querySelectorAll('.mh-hr-sign-pair img')].every((i) => i.decoding === 'sync'), idle, moving: moving(s), here: sign.isConnected && !document.querySelector('.msx'), wave: !!sign.querySelector('img[data-home-sign-fx]') };
}, [sel, also, MOVING.toString()]);
// 押してから次の画面が出るまで、入り込む写しと HOME の倍率を見続ける
const watchDive = (page, sel) => page.evaluate((s) => new Promise((done) => { const sign = document.querySelector(s), home = document.querySelector('.mh-home-refresh'), out = { box: false, light: true, grew: 1, ms: 0 }, at = performance.now(); let end = 0;
  const look = () => { const box = document.querySelector('[data-home-dive]'), gone = !sign.isConnected || document.querySelector('.msx');
    if (box) { out.box = true; if (!out.seen) { out.seen = true; out.light = box.getAnimations({ subtree: true }).concat(home.getAnimations()).every((a) => a.effect.getKeyframes().every((k) => Object.keys(k).every((x) => ['transform', 'opacity', 'offset', 'easing', 'composite', 'computedOffset'].includes(x)))); } }
    if (!gone) home.getAnimations().forEach((a) => a.effect.getKeyframes().forEach((k) => { out.grew = Math.max(out.grew, Number((/scale\(([\d.]+)/.exec(k.transform) || [])[1]) || 1); })); else if (!end) { end = performance.now(); out.ms = Math.round(end - at); }
    if (end || performance.now() - at > 8000) done(out); else requestAnimationFrame(look); }; look(); }), sel);
const opened = (page, word) => page.waitForFunction((w) => (!document.querySelector('.mh-hr-signs') || document.querySelector('.msx')) && document.body.innerText.includes(w), word, { timeout: 15000 }).then(() => true, () => false);
(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  const { server, port } = await serve(ROOT), browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const one = async ([kind, [sel, word]]) => { const page = await boot(browser, port);
    await page.evaluate((s) => readyHomeSign(document.querySelector(s)), sel); await page.waitForFunction((k) => homeDiveReady(k), kind, { timeout: 5000 }).catch(() => {});
    const diving = watchDive(page, sel), r = await press(page, sel, kind === 'rhythm' ? DOORS.battle[0] : DOORS.rhythm[0]);
    ok(`${kind}: 何もしない時は動かず、押すと動く(${r.moving}つ)・画面はまだ替わらない`, r.idle === 0 && r.moving >= 2 && r.here, r);
    ok(`${kind}: その入口の画面が開く(続けて・ほかの入口を押しても1つだけ)`, await opened(page, word), await page.evaluate(() => document.body.innerText.slice(0, 80)));
    ok(`${kind}: 絵が欠けない作り(読みほぐしを待って描く・描画係に任せられる動き)`, r.ready && r.light, r);
    let dive = await diving;
    // 機械が一瞬混むと、遅く出る・用意が間に合わず入り込まずに開く(わざとそうしてある)事がある。混み具合は遅くするだけなので、3回のうち1回でも0.6秒以内ならよい。本当に遅くなった時は3回とも超える
    for (let n = 0; n < 2 && !(dive.box && dive.ms < 600); n++) { const again = await boot(browser, port); await again.evaluate((s) => readyHomeSign(document.querySelector(s)), sel); await again.waitForFunction((k) => homeDiveReady(k), kind, { timeout: 5000 }).catch(() => {}); const look = watchDive(again, sel); await again.evaluate((s) => document.querySelector(s).click(), sel); dive = await look; await again.context().close(); }
    ok(`${kind}: 絵の中へ入り込む(transform と opacity だけ・${dive.ms}ミリ秒で次の画面)`, dive.box && dive.light && dive.grew > 2 && dive.ms < 600, dive);
    await page.waitForTimeout(900); ok(`${kind}: 終わると、次を押せる状態に戻る`, await page.evaluate(() => homeSignBusy === false && document.querySelectorAll('[data-home-sign-fx],[data-home-dive]').length === 0 && [...document.querySelectorAll('.mh-home-refresh')].every((e) => getComputedStyle(e).transform === 'none' && !e.style.willChange)));
    ok(`${kind}: 実行時エラーが出ない`, page.errors.length === 0, page.errors.slice(0, 2)); await page.context().close(); };
  const calm = async () => { const page = await boot(browser, port, { calm: true }); const r = await page.evaluate((fn) => { const s = '.mh-hr-sign--battle'; document.querySelector(s).click(); return { moving: eval(`(${fn})`)(s), busy: homeSignBusy }; }, MOVING.toString());
    ok('「動きを減らす」の人は、動かさずにすぐ開く', r.moving === 0 && !r.busy && await opened(page, 'モンヒロバトル'), r); await page.context().close(); };
  const noWave = async () => { const page = await boot(browser, port, { noWave: true }); const r = await press(page, DOORS.success[0]);
    ok('手を振る絵が読めていない時は、今の絵のまま動いて開く', !r.wave && r.moving >= 2 && await opened(page, 'サクセス'), r); await page.context().close(); };
  const noArt = async () => { const page = await boot(browser, port, { block: /home\/arena\.webp/ }); await page.evaluate(() => { const e = document.querySelector('.mh-hr-sign--battle'); window.__seen = false; new MutationObserver(() => { if (document.querySelector('[data-home-dive]')) window.__seen = true; }).observe(document.body, { childList: true }); e.click(); });
    ok('奥の絵が読めていない時は、入り込まずに開く', await opened(page, 'モンヒロバトル') && !(await page.evaluate(() => window.__seen))); await page.context().close(); };
  // 下のメニューを、入口と同時・60ミリ秒後・150ミリ秒後に押す(写しが出る前と後)
  const leave = async () => { const page = await boot(browser, port);
    for (const [kind, after] of [['battle', 0], ['success', 0], ['rhythm', 60], ['battle', 150]]) {
      const nav = (word) => page.evaluate((w) => [...document.querySelectorAll('.mh-home-refresh-nav button')].find((b) => b.innerText.includes(w)).click(), word);
      const r = await page.evaluate(async ([s, ms]) => { const e = document.querySelector(s); readyHomeSign(e); await new Promise((x) => setTimeout(x, 300)); e.click(); if (ms) await new Promise((x) => setTimeout(x, ms)); [...document.querySelectorAll('.mh-home-refresh-nav button')].find((b) => b.innerText.includes('マーケット')).click();
        await new Promise((x) => setTimeout(x, 120)); const soon = !!document.querySelector('[data-home-dive]'); await new Promise((x) => setTimeout(x, 1000));
        const now = document.querySelector('.mh-home-refresh-nav button[aria-current=page]'); return { soon, tab: now ? now.innerText.trim() : '', msx: !!document.querySelector('.msx'), box: !!document.querySelector('[data-home-dive]'), busy: homeSignBusy }; }, [DOORS[kind][0], after]);
      ok(`${kind}: 押した${after}ミリ秒後に下のメニューを押すと、マーケットに居る(写しもすぐ消える)`, !r.soon && r.tab.includes('マーケット') && !r.msx && !r.box && !r.busy, r);
      if (!(await page.$('.mh-hr-signs'))) await nav('ホーム'); await page.waitForSelector('.mh-hr-signs', { timeout: 10000 }); await page.waitForTimeout(500); }
    await page.context().close(); };
  try { const list = Object.entries(DOORS); await Promise.all([one(list[0]), one(list[1]), one(list[2]), calm(), noArt()]); await Promise.all([one(list[3]), one(list[4]), noWave(), leave()]); }
  catch (e) { ok('通しで動く', false, e.message); } finally { await browser.close(); server.close(); }
  const film = require('child_process').spawnSync(process.execPath, [require('path').join(__dirname, 'home-entry-move-frames.js'), '--live', '--times', '1'], { encoding: 'utf8', timeout: 240000 });
  ok('押した時の録画で、キャラが消えるコマが無い(5つの入口・縦と横)', film.status === 0, (film.stdout || film.stderr || '').split('\n').filter((l) => /^NG|Error/.test(l)).slice(0, 4));
  console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exitCode = ng ? 1 : 0;
})();

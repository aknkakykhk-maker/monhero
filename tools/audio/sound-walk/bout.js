#!/usr/bin/env node
// モンサクの試合の新しい画面(印 monsucBoutNew)を、開く・閉じるのくり返しで見る(本物の時計)。約1分。1つだけで回す(ほかのブラウザと同時だと、メモリの数え方がずれる)
//   node tools/success/monsuc-bout-life.js [--n 10] [--only many,close,back,lost] [--old|--idle]
//     many = N試合続ける(×4・途中で飛ばして結果まで)。試合ごとに、残った物(要素・受け口・canvas・WebGL の面・JS のメモリ・仕事全体のメモリ)を数え、増え続けたら NG
//       --old = 今までの画面で同じ事をする(比べる用)/ --idle = 試合を出さず、同じ時間だけ待つ(ページそのものの増えかた)
//     close = 途中の色々な時刻に閉じる(読み込み中・技の途中・大技の帯・結果)/ back = 裏に回して(画面を凍らせて)戻る / lost = 描く面を失う(今までの画面へ戻るか)
'use strict';
const fs = require('fs'); const path = require('path'); const ROOT = '/home/user/monhero'; const lib = require('/home/user/monhero/tools/battle/lib/tactics-battle-page');
const args = process.argv.slice(2); const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; }; const N = Number(opt('--n', 10)); const OLD = args.includes('--old'); const IDLE = args.includes('--idle'); const ONLY = opt('--only', 'many,close,back,lost').split(',');
/* global React, ReactDOM, MonsucArena, ASSISTANT_MASMON_TECHS, MSC_CSS */
const mount = () => {
  const mem = (species, name, v) => ({ members: [{ species, name, lv: 30, stats: Object.fromEntries(window.ASSISTANT_MASMON_BATTLE.STAT_KEYS.map((k) => [k, v])) }] });
  window.__root = ReactDOM.createRoot(window.__h); window.__end = 0;
  window.__root.render(React.createElement('div', { className: 'msx msc', 'data-msc-root': '', style: { position: 'absolute', inset: 0, overflow: 'hidden auto', color: '#fff', fontWeight: 700 } }, React.createElement('style', null, MSC_CSS),
    React.createElement(MonsucArena, { s: { id: 'x' }, info: { title: 'さざんか杯', star: 2, venue: 'cup', opp: {} }, input: { catalog: ASSISTANT_MASMON_TECHS }, watch: { r: { log: window.__boutLog, winner: 'A' }, teamA: mem('Mocchi', 'もちまる', 520), teamB: mem('Golem', 'ゴウリキ', 430) }, onEnd() { window.__end = 1; } })));
};
const click = (t) => { const b = [...document.querySelectorAll('[data-msa-tools] button,.msa-tools button,[data-msc-match] button')].find((q) => q.textContent.replace('⏭', '').trim().startsWith(t)); if (b) b.click(); return !!b; };
(async () => {
  const P = 9200 + process.pid % 700; await lib.serve(ROOT, P); let ng = 0; const say = (ok, s) => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${s}`); };
  const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
  const top = await br.newBrowserCDPSession(); const rss = async (type) => { const { processInfo } = await top.send('SystemInfo.getProcessInfo'); return Math.round(processInfo.filter((p) => type.test(p.type)).reduce((a, p) => { try { return a + Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync(`/proc/${p.id}/smaps_rollup`, 'utf8'))[1]) / 1024; } catch (_) { return a; } }, 0)); };
  const open = async () => {
    const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage(); await pg.addInitScript((o) => { window.__old = o; }, OLD); pg.bad = []; pg.on('pageerror', (e) => pg.bad.push(String(e.stack || e).slice(0, 300))); pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_|fetch/i.test(m.text()) || /unmounted|Too many active WebGL/.test(m.text())) pg.bad.push(m.text().slice(0, 200)); });
    await pg.route(/supabase\.co|cdnjs|googleapis|gstatic/, (r) => r.abort()); await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await pg.waitForFunction(() => typeof MonsucArena === 'function' && typeof ALL_PLAYER_MONSTERS === 'object' && typeof MsxBoutStage === 'function', null, { timeout: 60000 });
    for (const f of ['assistant-masmon-techs.js', 'assistant-masmon-battle.js']) if (!await pg.evaluate((q) => (/techs/.test(q) ? typeof ASSISTANT_MASMON_TECHS !== 'undefined' : !!window.ASSISTANT_MASMON_BATTLE), f)) await pg.addScriptTag({ url: `data/${f}` });
    await pg.addScriptTag({ path: '/home/user/monhero/tools/success/bout-fx/bout-log.js' });
    await pg.evaluate(() => { window.__MSX_BOUT = !window.__old; document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#1a1530;overflow:hidden'; document.body.append(h); window.__h = h; Audio_.setEnabled(true); Audio_.unlock(false); Audio_.setSeVolume(+(localStorage.getItem('mh_se_volume')||100)); window.__gl = []; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...q) { const c = g.call(this, k, ...q); if (c && /webgl/.test(k) && !window.__gl.some((r) => r.deref() === c)) window.__gl.push(new WeakRef(c)); return c; }; });
    await pg.waitForTimeout(1500); return pg;
  };
  const live = (pg, ms = 15000) => OLD ? pg.waitForTimeout(1200).then(() => true) : pg.waitForFunction(() => { const s = document.querySelector('.msa-stage'); return s && s.classList.contains('mbx-on'); }, null, { timeout: ms }).then(() => true, () => false);
  const shut = async (pg) => { await pg.evaluate(() => window.__root.unmount()); await pg.waitForTimeout(250); };
  const J = {
    async full() { const pg = await open(); await pg.waitForTimeout(800); const mark = (m) => pg.evaluate((x) => __mark(x), m);
      const sp = process.env.SP || ''; await mark('試合 ' + (sp || '×1')); await pg.evaluate(mount); console.log('描き始め', await live(pg)); await mark('描き始め'); if (sp) await pg.evaluate(click, sp);
      await pg.evaluate(() => { let p = ''; const f = () => { const e = document.querySelector('[data-msa-pos]'); const v = (e ? e.getAttribute('data-msa-pos') : '') + (window.__end ? '終' : ''); if (v !== p) { p = v; __mark('行 ' + v); } requestAnimationFrame(f); }; f(); });
      if (process.env.CUT) { await pg.waitForTimeout(+process.env.CUT); await mark('とばす'); await pg.evaluate(click, '飛ばす'); await pg.waitForTimeout(3500); } else await pg.waitForFunction(() => window.__end === 1, null, { timeout: 60000 }).catch(() => console.log('終わらない'));
      await pg.waitForTimeout(1500); await mark('閉じる'); await shut(pg); await pg.waitForTimeout(1500);
      await mark('試合2'); await pg.evaluate(mount); await live(pg); await pg.waitForTimeout(3500); await mark('途中で閉じる'); await shut(pg); await pg.waitForTimeout(1500); console.log(pg.bad.slice(0, 3)); },
  }; const _K = {
    async many() {
      const pg = await open(); const cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable'); const R = []; let miss = 0;
      for (let i = 0; i < N; i++) {
        if (IDLE) { await pg.waitForTimeout(6200); } else { await pg.evaluate(mount); if (!await live(pg)) miss++; await pg.evaluate(click, '×4'); await pg.waitForTimeout(2600); await pg.evaluate(click, '飛ばす'); await pg.waitForFunction(() => window.__end === 1, null, { timeout: 12000 }).catch(() => { miss++; }); await shut(pg); }
        await pg.evaluate(() => { gc(); gc(); }); await pg.waitForTimeout(250); const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
        R.push({ 要素: m.Nodes, 受け口: m.JSEventListeners, JS: Math.round(m.JSHeapUsedSize / 1048576 * 10) / 10, 面: await pg.evaluate(() => window.__gl.filter((r) => r.deref() && !r.deref().isContextLost()).length), canvas: await pg.evaluate(() => document.querySelectorAll('canvas').length), 画面の仕事: await rss(/renderer/i), 描画の仕事: await rss(/GPU/i) }); R[i].合計 = R[i].画面の仕事 + R[i].描画の仕事;
      }
      for (const k of Object.keys(R[0])) console.log(`    ${k}: ${R.map((r) => r[k]).join(' ')}`);
      const a = R[2] || R[0]; const z = { ...R[R.length - 1] }; ['要素', '受け口'].forEach((k) => { z[k] = Math.min(...R.slice(-3).map((r) => r[k])); }); say(!miss, `${N}試合とも、描き始めて結果まで進む${miss ? `(進まない ${miss}回)` : ''}`); say(z.要素 <= a.要素 * 1.05 + 50 && z.受け口 <= a.受け口 + 5, '要素と受け口が増え続けない(3試合目と最後)'); say(z.面 <= 1, `閉じた後に WebGL の面が残らない(${z.面})`); say(z.JS <= a.JS + 6, `JS のメモリが増え続けない(${a.JS} → ${z.JS}MB)`); await cdp.send('Memory.simulatePressureNotification', { level: 'critical' }); await pg.waitForTimeout(1500); const back = await rss(/renderer|GPU/i); console.log(`    メモリが足りない合図のあと: ${back}MB`); say(back <= R[0].合計 + 20, `仕事全体のメモリは、合図で返ってくる(1試合目 ${R[0].合計}・最後 ${R[R.length - 1].合計} → ${back}MB。返ってこなければ漏れ)`); say(!pg.bad.length, `エラーなし ${pg.bad.slice(0, 3).join(' / ')}`);
    },
    async close() {
      const pg = await open(); for (const ms of [0, 60, 200, 500, 900, 1600, 3200, 5200]) { await pg.evaluate(mount); await pg.waitForTimeout(ms); await shut(pg); } // 大技の途中・結果の途中
      for (const wait of [300, 1000]) { await pg.evaluate(mount); await live(pg); await pg.evaluate(click, '飛ばす'); await pg.waitForTimeout(700 + wait); await shut(pg); }
      await pg.waitForTimeout(1500); await pg.evaluate(() => { gc(); gc(); }); await pg.waitForTimeout(200); const left = await pg.evaluate(() => [document.querySelectorAll('.mbx,.mbv').length, window.__gl.filter((r) => r.deref() && !r.deref().isContextLost()).length]); say(!left[0] && left[1] <= 1 && !pg.bad.length, `途中で閉じる10通り: 残り 要素${left[0]}・面${left[1]} ${pg.bad.slice(0, 3).join(' / ')}`);
      await pg.evaluate(mount); say(await live(pg), '閉じたあと、もう一度開いて描き始める');
    },
    async back() {
      const pg = await open(); await pg.evaluate(mount); await live(pg); await pg.waitForTimeout(4000); const at = () => pg.evaluate(() => Number(document.querySelector('[data-msa-pos]').getAttribute('data-msa-pos'))); const a = await at();
      const hide = (h) => pg.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') }); if (v) { window.__raf = window.requestAnimationFrame; window.__q = []; window.requestAnimationFrame = (f) => { window.__q.push(f); return 0; }; } else { window.requestAnimationFrame = window.__raf; window.__q.forEach((f) => window.requestAnimationFrame(f)); } document.dispatchEvent(new Event('visibilitychange')); }, h); await hide(true); await new Promise((r) => setTimeout(r, 6000)); await hide(false); await pg.waitForTimeout(400); const b = await at(); await pg.waitForTimeout(5000); const c = await at();
      const st = await pg.evaluate(() => document.querySelector('.msa-stage').classList.contains('mbx-on')); const d = []; for (let i = 0; i < 2; i++) { d.push(await pg.evaluate(() => { const q = document.createElement('canvas'); q.width = q.height = 32; return new Promise((ok) => requestAnimationFrame(() => { const v = window.__msxFx ? window.__msxFx.quads() : -1; ok(v); })); })); await pg.waitForTimeout(400); } say(c > b && d.every((x) => x !== 0) && st && !pg.bad.length, `裏に6秒回して戻る: 行 ${a} → 戻った直後 ${b} → 5秒後 ${c}・新しい演出のまま ${st} ${pg.bad.slice(0, 3).join(' / ')}`);
    },
    async lost() {
      const pg = await open(); await pg.evaluate(mount); await live(pg); await pg.waitForTimeout(4000); await pg.evaluate(() => { const c = document.querySelector('.mbx canvas'); const g = c.getContext('webgl2') || c.getContext('webgl'); g.getExtension('WEBGL_lose_context').loseContext(); }); await pg.waitForTimeout(1500);
      const s = await pg.evaluate(() => { const q = document.querySelector('.msa-stage'); return [q.classList.contains('mbx-on'), q.querySelectorAll('.msa-f').length, !!q.querySelector('.mbv-scene')]; }); await pg.evaluate(click, '飛ばす'); await pg.waitForFunction(() => window.__end === 1, null, { timeout: 12000 }).catch(() => pg.bad.push('結果まで進まない')); say(!s[0] && s[1] === 2 && s[2] && !pg.bad.length, `描く面を失う: 新しい演出 ${s[0]}・控えの2体 ${s[1]}・控えの会場 ${s[2]}・結果まで進む ${pg.bad.slice(0, 3).join(' / ')}`);
    },
  };
  for (const k of ONLY) await J[k](); await br.close(); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 900)); process.exit(1); });

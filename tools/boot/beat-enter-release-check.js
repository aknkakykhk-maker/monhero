#!/usr/bin/env node
// モンヒロビートへ入った時に、ほかの画面で使った物を手放すかを、本物の画面の部品で確かめる(2026-12-24 社長の iPhone で、ビートがすぐ落ちた)。
//   ・iPhone: 前に出した絵(握る絵)を、いま画面に出ている物だけ残して手放す。ビートの中で画面を替えただけでは手放さない。演奏へ移る時はもう1度手放す
//   ・iPhone 以外: 手放さない(Chromium では、手放した絵を出し直すと広げた絵の置き場がかえって増える。台帳 r1210-002 追記11)
//   ・技の演出の面: ビートへ移ったら、12秒待たずに手放す
//   node tools/boot/beat-enter-release-check.js
'use strict';
const path = require('path');
const { serve, loadPlaywright } = require('../battle/lib/tactics-battle-page');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.7 Mobile/15E148 Safari/604.1';
(async () => {
  const port = 9950 + (process.pid % 40), server = await serve(path.resolve(__dirname, '../..'), port), br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let bad = 0; const ok = (name, pass, note) => { console.log(`${pass ? 'OK' : 'NG'} ${name}${pass ? '' : ` … ${note}`}`); if (!pass) bad++; };
  try {
    for (const [label, userAgent] of [['iPhone', IPHONE], ['ほかの端末', undefined]]) {
      const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, ...(userAgent ? { userAgent } : {}) }), p = await ctx.newPage();
      await p.addInitScript(() => { window.__mhBattleFxBoostSoft = true; window.__mhBattleFxBoostPreview = true; });
      await p.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await p.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await p.waitForFunction(() => { try { return !!MEM_HELD && !!BATTLE_FX_BOOST && !!imageKeepAlive; } catch (e) { return false; } }, null, { timeout: 60000 });
      const v = await p.evaluate(async () => {
        const mb = (n) => (MEM_HELD.list().find((x) => x.name === n) || { mb: -1 }).mb, wait = (ms) => new Promise((r) => setTimeout(r, ms)), box = document.createElement('div'); document.body.append(box);
        const show = async (src) => { const im = new Image(); im.src = src; box.append(im); await im.decode().catch(() => {}); await wait(120); return im; };
        const A = Object.values(ALL_PLAYER_MONSTERS).map((m) => m.imgUrl).slice(0, 6), o = {};
        for (const s of A.slice(0, 5)) (await show(s)).remove();
        const stay = await show(A[5]); await wait(300); o.before = mb('握る絵');
        MEM_HELD.enter('HOME'); o.home = mb('握る絵');
        MEM_HELD.enter('RHYTHM_MODE_SELECT'); await wait(300); o.beat = mb('握る絵'); o.stay = stay.naturalWidth * stay.naturalHeight * 4 / 1048576;
        (await show(A[0])).remove(); o.more = mb('握る絵'); MEM_HELD.enter('RHYTHM_DEMO_HOME'); o.inside = mb('握る絵'); MEM_HELD.enter('RHYTHM_PLAY'); await wait(200); o.play = mb('握る絵');
        const host = document.createElement('div'), mark = document.createElement('i'); host.append(mark); document.body.append(host); BATTLE_FX_BOOST.enter(host, mark); BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.renderer.resize(200, 200, 1); let dropped = 0;
        BATTLE_FX_BOOST.leave(() => { dropped++; }); MEM_HELD.enter('WAVE_RESULT'); o.wave = !!BATTLE_FX_BOOST.renderer; MEM_HELD.enter('RHYTHM_MODE_SELECT'); o.gl = !!BATTLE_FX_BOOST.renderer; o.dropped = dropped;
        BATTLE_FX_BOOST.enter(host, mark); MEM_HELD.enter('RHYTHM_MODE_SELECT'); o.live = !!BATTLE_FX_BOOST.renderer; BATTLE_FX_BOOST.close();
        return o;
      });
      const n = JSON.stringify(v);
      if (userAgent) {
        ok(`${label}: HOME では手放さない`, v.before > 5 && v.home === v.before, n);
        ok(`${label}: ビートへ入ったら、出ていない絵を手放す`, v.beat < v.before - 3, n);
        ok(`${label}: いま出ている絵は握ったまま`, v.beat >= Math.floor(v.stay * 10) / 10 - 0.1, n);
        ok(`${label}: ビートの中で画面を替えただけでは手放さず、演奏へ移ると手放す`, v.inside === v.more && v.play < v.more, n);
      } else ok(`${label}: ビートへ入っても絵を手放さない`, v.before > 5 && v.beat >= v.before && v.play >= v.more, n);
      ok(`${label}: 技の演出の面は、WAVE の替わり目では預かり、ビートへ移ったらすぐ手放す(1回だけ)`, v.wave && !v.gl && v.dropped === 1, n);
      ok(`${label}: 戦いの画面に出ている間は手放さない`, v.live, n);
      await ctx.close();
    }
  } finally { await br.close(); server.close(); }
  if (bad) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });

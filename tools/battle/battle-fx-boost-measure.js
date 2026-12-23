#!/usr/bin/env node
// 技の演出の重さを、いまの演出と強化した演出で交互に測る(社長 2026-12-22「今より軽くね」)。本物の戦いの画面・同じページ・同じ技
//   node tools/battle/battle-fx-boost-measure.js [場面 …] [--n 3] [--cpu 4] [--dpr 2] [--now] [--json 出す先]
//   場面: foe-<敵の id>-<技>(敵の攻撃。例 foe-Kawazumo-rush。技 = normal sweep rush pierce special allout roar regen charge pierceCharge)
//         fire bolt floriel floriel-u multi / 後ろに -x4 で速さ×4 / idle(技が出ていない間)。--now = いまの演出だけ
//   出す数: fps 毎秒のコマ / 最長 いちばん遅いコマ / 遅れ 34ms を超えたコマの割合 / 計算 主スレッドの1コマの最大(長い仕事) /
//     主 主スレッドの合計(計算・見た目の計算・配置・描く準備) / CPU 描く側も入れた全部の CPU 時間(技の1秒あたり) / 層 画面に重ねている面の画素(1コマ・画面の何枚分) / 絵 canvas の中で塗った画素(同)
//   ★GPU の無い機械なので、塗る面積もそのまま CPU の時間に出る。実機の数字ではない(前後を比べるための物)
'use strict';
const { openBoostBattle, waitReady } = require('./battle-fx-boost-stage');
const argv = process.argv.slice(2), opt = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv.splice(i, 2)[1] : d; }, flag = (k) => { const i = argv.indexOf(k); if (i >= 0) argv.splice(i, 1); return i >= 0; };
const N = Number(opt('--n', 3)), CPU = Number(opt('--cpu', 4)), DPR = Number(opt('--dpr', 2)), JSON_OUT = opt('--json', null), NOW = flag('--now'), DENS = Number(opt('--density', 0));
// T = 1ターンの技の長さ(×1 の ms)。いまの演出と強化した演出で同じ。どちらも、技が始まってからこの長さだけを測る
const M = { slot: 0, mon: 'Mitarashi' }, T = { slot: 0, mon: 'Tiger' }, F = { slot: 0, mon: 'Floriel' };
const SCENES = {
  fire: { T: 1366, team: [M], list: [{ ...M, name: '火の粉吹雪' }] }, bolt: { T: 2322, team: [T], list: [{ ...T, name: '雷撃', unique: true, crit: true }] },
  floriel: { T: 1170, team: [F], list: [{ ...F, name: '風花よ宵を斬り裂け' }] }, 'floriel-u': { T: 2395, team: [F], list: [{ ...F, name: '幽幻なる氷華の大輪', unique: true }] },
  multi: { T: 1366 + 2322 + 1250, team: [M, { ...T, slot: 1 }, { ...F, slot: 2 }], list: [{ ...M, name: '火の粉吹雪' }, { ...T, slot: 1, name: '雷撃', unique: true }, { ...F, slot: 2, name: '霜華よ我が刃となれ' }] },
  act: { T: 1130, team: [{ slot: 0, mon: 'Golem' }], list: [{ slot: 0, mon: 'Golem', name: '大パンチ' }] },
  'act-u': { T: 2300, team: [{ slot: 0, mon: 'Golem' }], list: [{ slot: 0, mon: 'Golem', name: '竜巻アタック', unique: true }] },
  idle: { team: [M], list: [{ ...M, name: '火の粉吹雪' }], idle: true },
};
// 敵の攻撃: 味方がふつうの技を1つ打った後の、敵の番だけを測る(敵の番が始まってから、いまの待ち時間 + 余韻まで)
const foeScene = (name) => { const m = /^foe-(\w+)-(\w+)$/.exec(name); return m && { foe: { id: m[1], act: m[2] }, team: [0, 1, 2, 3].map((slot) => ({ slot, mon: ['Golem', 'Tiger', 'Mocchi', 'Pixie'][slot] })), list: [{ slot: 0, mon: 'Golem', name: 'パンチ' }] }; };
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
(async () => {
  const names = argv.length ? argv : ['fire', 'bolt', 'floriel', 'floriel-u', 'multi', 'multi-x4', 'idle'], all = {};
  for (const name of names) { // 場面ごとに新しい戦いで始める(1つの戦いで20ターンを超えると、ターンの上限で終わってしまう)
  const b = await openBoostBattle({ port: 9500 + process.pid % 400, dpr: DPR }), p = b.page, cdp = await b.ctx.newCDPSession(p), bc = await b.browser.newBrowserCDPSession();
  if (DENS) await p.evaluate((d) => { window.__mhBattleFxBoostDensity = d; }, DENS);
  await cdp.send('Performance.enable'); await cdp.send('LayerTree.enable');
  let layers = 0; cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = Math.max(layers, e.layers.filter((l) => l.drawsContent).reduce((s, l) => s + Math.min(l.width, 390) * Math.min(l.height, 844), 0) / (390 * 844)); });
  const metric = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
  const cpu = async () => (await bc.send('SystemInfo.getProcessInfo')).processInfo.filter((x) => /renderer|GPU/i.test(x.type)).reduce((o, x) => { o[x.type] = (o[x.type] || 0) + x.cpuTime; return o; }, {});
  const ready = () => p.waitForFunction(() => { const P = window.__bt.props(); return P && !P.isBusy && P.hand.length; }, null, { timeout: 60000 });
  {
    const x4 = name.endsWith('-x4'), sc = SCENES[name.replace(/-x4$/, '')] || foeScene(name.replace(/-x4$/, '')), R = { now: [], boost: [] };
    for (let i = 0; i < N * 2; i++) {
      const v = NOW || i % 2 === 0 ? 'now' : 'boost'; if (NOW && i >= N) break;
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await ready();
      await p.evaluate((on) => { window.__mhBattleFxBoostPreview = on; }, v === 'boost');
      // 「いま」は、この直しの前の本番と同じにする(見えない手のひらの絵のコマ送りを戻す)
      await p.evaluate((on) => { let e = document.getElementById('__old'); if (!e) { e = document.createElement('style'); e.id = '__old'; document.head.appendChild(e); } e.textContent = on ? '' : '[data-kz-palm] [data-btfx-glyph]{animation:btfxGlyph 640ms steps(var(--btfx-n)) infinite!important}'; }, v === 'boost');
      await p.evaluate(({ team }) => { const P = window.__bt.props(); P.slots.forEach((s, k) => { if (k && !team.some((x) => x.slot === k)) P.slots[k] = null; }); window.__bt.setup({ team, hp: 90000 }); }, sc);
      for (let k = 0; k < 6 && x4 !== (await p.evaluate(() => window.__bt.props().battleSpeed === 4)); k++) { await p.evaluate(() => window.__bt.props().cycleBattleSpeed()); await p.waitForTimeout(80); }
      await p.evaluate((l) => window.__bt.cards(l), sc.list);
      if (v === 'boost') { if (!(await waitReady(p, sc.list))) throw new Error(`${name}: 強化した演出の用意ができない`); } else await p.waitForTimeout(400);
      if (sc.foe) { await p.evaluate((f) => window.__bt.foe(f), sc.foe); if (v === 'boost') await p.waitForFunction((id) => battleFxBoostFoeOn(id), sc.foe.id, { timeout: 8000 }); }
      await p.waitForTimeout(300); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); layers = 0;
      if (sc.foe) { await p.evaluate((l) => { window.__bt.fire(l); }, sc.list); await p.waitForFunction(() => { const P = window.__bt.props(), f = P && P.enemyAttackFx; if (f) window.__foeFx = { boost: !!f.boost, ms: f.ms }; return !!f; }, null, { timeout: 15000, polling: 'raf' }); }
      const m0 = await metric(), c0 = await cpu();
      const o = await p.evaluate(async ({ list, idle, span, foe }) => {
        const d = [], long = [], po = new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(e.duration))); po.observe({ entryTypes: ['longtask'] });
        const r = BATTLE_FX_BOOST.renderer; if (r) r.painted = 0;
        let last = 0, first = 0, seen = false, boost = false; if (!idle && !foe) window.__bt.fire(list); if (foe) { seen = true; boost = window.__foeFx.boost; span = window.__foeFx.ms + 350; }
        await new Promise((done) => { const f = (now) => { if (!first) first = now; if (last) d.push(now - last); last = now; const s = window.__bt.state(); if (s && s.anim) { if (!seen) d.length = 0; seen = true; if (s.boost) boost = true; } if (!boost) { const c = document.querySelector('[data-battle-fx-boost] canvas'); boost = !!c && c.style.visibility === 'visible'; } if (idle ? now - first > 1800 : (seen && d.reduce((a, x) => a + x, 0) >= span) || now - first > 14000) return done(); requestAnimationFrame(f); }; requestAnimationFrame(f); });
        po.disconnect(); const s = [...d].sort((a, b) => a - b), sum = d.reduce((a, x) => a + x, 0);
        return { boost, ms: sum, fps: 1000 * d.length / sum, worst: s.at(-1), late: d.filter((x) => x > 34).length / d.length * 100, js: long.length ? Math.max(...long) : 0, ink: r && r.painted ? r.painted / d.length : 0 };
      }, { ...sc, span: (sc.T || 0) / (x4 ? 4 : 1) });
      const c1 = await cpu(), m1 = await metric(); if (!sc.idle && (v === 'boost') !== o.boost) { console.log(await p.evaluate((l) => { const P = window.__bt.props(), c = l[0], q = battleFxBoostKindOf(P.slots[0].id, c.name, !!c.unique); return JSON.stringify([P.slots[0].id, q, battleFxBoostSetsOf(q).map((s) => [s.name, BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.renderer.hasSet(s.name)]), BATTLE_FX_BOOST.usable(), P.hand.map((h) => h.name)]); }, sc.list)); throw new Error(`${name}: ${v} なのに演出が違う`); };
      const dt = (k) => (m1[k] - m0[k]) * 1000, sec = o.ms / 1000;
      R[v].push({ ...o, main: dt('TaskDuration') / sec, script: dt('ScriptDuration') / sec, style: dt('RecalcStyleDuration') / sec, layout: dt('LayoutDuration') / sec, cpuR: ((c1.renderer || 0) - (c0.renderer || 0)) * 1000 / sec, cpuG: ((c1.GPU || 0) - (c0.GPU || 0)) * 1000 / sec, layers });
    }
    const line = (L) => { const o = {}; for (const k of ['fps', 'worst', 'late', 'js', 'main', 'script', 'style', 'layout', 'cpuR', 'cpuG', 'layers', 'ink', 'ms']) o[k] = Math.round(med(L.map((x) => x[k])) * 10) / 10; return o; };
    all[name] = {}; for (const v of ['now', 'boost']) if (R[v].length) { const o = all[name][v] = line(R[v]); console.log(`${name.padEnd(10)} ${v === 'now' ? 'いま  ' : '強化  '} ${o.fps}fps 最長${o.worst}ms 遅れ${o.late}% 計算最大${o.js}ms | 1秒あたり 主${o.main}(計算${o.script} 見た目${o.style} 配置${o.layout}) CPU 描く元${o.cpuR}+GPU役${o.cpuG} = ${Math.round(o.cpuR + o.cpuG)}ms | 層${o.layers}枚分 絵${o.ink}枚分 (${o.ms}ms)`); }
  }
  if (b.errors.length) console.log('ページのエラー', b.errors.slice(0, 3));
  await b.close();
  }
  if (JSON_OUT) require('fs').writeFileSync(JSON_OUT, JSON.stringify(all));
})().catch((e) => { console.error(e); process.exit(1); });

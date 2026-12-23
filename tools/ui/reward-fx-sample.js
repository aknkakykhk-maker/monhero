#!/usr/bin/env node
// 「もらう・達成した」演出の見本の動画を作る(いま / 新しい を並べる)。2026-12-22 オイワイくん
//   node tools/ui/reward-fx-sample.js shoot <now|new> <場面> <出すフォルダ> [幅x高さ]   1場面をコマに撮る(3本までは同時に走らせてよい)
//   node tools/ui/reward-fx-sample.js still <場面> <幅x高さ> <出す png>                 新しい側を1枚(STILL_MS ミリ秒後)
//   node tools/ui/reward-fx-sample.js cost <now|new> <場面> <捨てるフォルダ>            押してから5秒の CPU(4分の1に絞る)と JS のメモリ
// 場面: gift 一括受け取り / buy 買った / disc 円盤石を買った / level ブリーダーLv / bond 仲良し度 / first はじめてのクリア(対戦を最後まで進めるので数分) / phase-train・phase-ally・phase-skill・phase-teach(TEACH_CARD=<アシストカードの id>)バトルの合間の結果(部品だけ・例の値) / first-view その形だけ
// いま = origin/main / 新しい = いまの作業ツリー + 公開前の印(mh_home_refresh_preview_proto)
// 時計を SLOW 倍ゆっくりにして1コマずつ撮るので、撮る重さで動きが飛ばない(値はコマの名前 = 本当の時間のミリ秒)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const serveRev = require('../browser/serve-rev');
const { SCENES } = require('../browser/visual-scenes');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const [mode, a, b, c, d] = process.argv.slice(2);
const still = mode === 'still', cost = mode === 'cost';
const side = still ? (process.env.STILL_SIDE || 'new') : a, scene = still ? a : b;
const [W, H] = ((still ? b : d) || '390x844').split('x').map(Number);
const outPath = path.resolve(c);
const SLOW = 14, LONG = { gift: 5200, buy: 3200, level: 3500, bond: 3200, disc: 5000, first: 5200, 'phase-train': 3300, 'phase-ally': 3100, 'phase-skill': 2700 };
const REV = side === 'new' ? (process.env.REV_NEW || '') : (process.env.REV_NOW || 'origin/main');
process.env.SHOT_DSF = process.env.SHOT_DSF || (still ? '1' : '1.5');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };

// COST_WHY=1 … 測る前の5秒に何が動いているか(CSS の動き・仕事の名前ごとのミリ秒)を並べる。記録そのものが重いので、数字は測りと分けて読む
const why = async (s, cdp) => {
  const anims = await s.page.evaluate(() => { const n = {}; document.getAnimations().filter((x) => x.playState === 'running').forEach((x) => { const t = x.effect && x.effect.target, k = `${x.animationName || x.transitionProperty || '?'} ${t ? `${t.tagName}.${String(t.className.baseVal || t.className).slice(0, 50)}${x.effect.pseudoElement || ''}` : ''}${t && t.closest('[data-disc-rebirth]') ? ' [演出の中]' : ''}`; n[k] = (n[k] || 0) + 1; }); return n; });
  const events = []; cdp.on('Tracing.dataCollected', (e) => events.push(...e.value));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8.execute' });
  await s.wait(5000); const end = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await end;
  const sum = {}; events.filter((e) => e.ph === 'X').forEach((e) => { const d = e.args && e.args.data, u = d && (d.functionName || d.url) ? ` ${d.functionName || ''}@${String(d.url || '').split('/').pop().slice(0, 40)}:${d.lineNumber || ''}` : ''; const k = e.name + u; const v = sum[k] = sum[k] || [0, 0]; v[0] += (e.tdur || e.dur || 0) / 1000; v[1] += 1; });
  console.log('動いている物', JSON.stringify(anims, null, 1)); console.log(Object.entries(sum).sort((x, y) => y[1][0] - x[1][0]).slice(0, 22).map(([k, [ms, n]]) => `${ms.toFixed(1)}ms ×${n} ${k}`).join('\n'));
};

(async () => {
  const rev = REV ? serveRev.make(ROOT, REV) : null; // 新しい側は、いまの作業ツリー(先に node tools/build.js)
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep)) { r.writeHead(404); r.end(); return; }
    if (serveRev.serve(rev, ROOT, f, r, MIME[path.extname(f)])) return;
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port;
  const tmp = still ? path.join(path.dirname(outPath), '_bot') : outPath;
  fs.mkdirSync(tmp, { recursive: true });
  let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: require('playwright'), pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: tmp, rand, persona: 'reward-fx', report, viewport: { width: W, height: H } });
  s.page.on('pageerror', (e) => console.log('エラー', String(e).slice(0, 200)));
  await s.page.addInitScript((isNew) => {
    try { if (isNew) localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (e) { /* 入れられなければ今の見た目 */ }
    // ゆっくりの時計: __slow(k) を呼んだ後は、時間が 1/k の速さで進む(CSS の動きは __slowCss が合わせる)
    const now = performance.now.bind(performance), st = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window), dn = Date.now.bind(Date);
    let k = 1, r0 = 0, v0 = 0; const v = () => v0 + (now() - r0) / k; const d0 = dn() - now();
    window.__slow = (n) => { v0 = v(); r0 = now(); k = n; window.__t0 = v0; };
    window.__at = () => v() - window.__t0;
    performance.now = v; Date.now = () => Math.floor(d0 + v());
    window.setTimeout = (f, ms = 0, ...r) => st(f, ms * k, ...r);
    window.requestAnimationFrame = (f) => raf(() => f(v()));
    window.__slowCss = () => { if (k > 1) document.getAnimations().forEach((x) => { if (x.__k !== k) { x.__k = k; x.playbackRate /= k; } }); };
    const loop = () => { if (k > 1) window.__slowCss(); if (k > 1 || !window.__noLoop) raf(loop); }; raf(loop);
  }, side === 'new');
  if (cost) await s.page.addInitScript(() => { window.__noLoop = true; }); // 測る時は、撮るための見張りを止める
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const go = (id) => SCENES.find((x) => x.id === id).go(s);
    const slow = still || cost ? 1 : SLOW;
    let cdp = null; const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
    const costStart = async (settle = 1500) => { if (!cost) return; cdp = cdp || await s.context.newCDPSession(s.page); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await s.wait(settle); s.m0 = await metrics(); };
    // どれも本物のボタンを押して起こす(まっさらなブラウザ・にせの Supabase)。押してからの時間が見えるように、時計を遅くしてから0.25秒後に押す
    const press = (sel) => s.page.evaluate(([k, q]) => { window.__slow(k); setTimeout(() => { const el = [...document.querySelectorAll(q)].filter((x) => !x.disabled && x.getClientRects().length).pop(); if (el) el.click(); else console.error('押す物が無い', q); }, 250); }, [slow, sel]);
    const getDiamonds = async () => { await go('gift'); await s.wait(800); await s.page.evaluate(() => document.querySelector('[data-gift-claim-all]').click()); await s.wait(1500);
      await s.page.evaluate(() => { const w = document.querySelector('[data-reward-receipt]'); if (w) [...w.parentElement.querySelectorAll('button')].pop().click(); const c = document.querySelector('[data-reward-fx="small"] .rwf-slab'); if (c) c.click(); }); await s.wait(500); await s.backHome(); await s.dismissOverlays(10); };
    const openBuy = (tabScene) => go(tabScene).then(() => s.wait(1200)).then(() => s.page.evaluate(() => { const b = [...document.querySelectorAll('.mh-market-buybtn')].find((x) => !x.disabled && x.getClientRects().length); b.click(); })).then(() => s.wait(900));
    if (scene === 'gift') { await go('gift'); await s.wait(1200); await costStart(); await press('[data-gift-claim-all]'); }
    else if (scene === 'buy' || scene === 'disc') { await getDiamonds(); await openBuy(scene === 'buy' ? 'market-diamond-item' : 'market-diamond'); await costStart(); await press('[role="dialog"] .mh-button-primary'); }
    else if (scene === 'level' || scene === 'bond') {
      await s.wait(800); await costStart();
      await s.page.evaluate(([k, bond]) => { window.__slow(k); setTimeout(() => (bond ? growthFxAssistantBond('mua', 1, 400) : growthFxBreederLevel(17, 18, 'モンヒロくん')), 250); }, [slow, scene === 'bond']);
    } else if (/^phase-/.test(scene)) { // バトルの合間の結果の部品だけを、例の値で出す(本物の対戦だと AUTO の3倍速で一瞬のため)。長さは本物と同じ計算
      await costStart();
      await s.page.evaluate(([k, id, card, team, speed]) => { const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:95000'; document.body.appendChild(el); const root = ReactDOM.createRoot(el);
        const cnt = team; const ms = (n) => (typeof rewardFxPhaseMs === 'function' ? rewardFxPhaseMs(n) : n), m = ALL_PLAYER_MONSTERS.Mocchi, a = ALL_PLAYER_MONSTERS.Suezo;
        const rows = [['hp', 'ライフ', 720, 864], ['atk', 'ちから', 140, 168], ['def', '丈夫さ', 90, 90], ['guts', 'ガッツ', 140, 140]].map(([key, label, before, after]) => ({ key, label, before, after }));
        const t = TEACHING_CARDS.find((x) => x.id === card) || TEACHING_CARDS[0], tid = t.id;
        const [C, effect] = { 'phase-train': [TrainingResultFx, { wave: 3, ms: ms(2800 + (team - 1) * 300), entries: ['Mocchi', 'Suezo', 'Pandora', 'Golem'].filter((x) => ALL_PLAYER_MONSTERS[x]).slice(0, team).map((x) => ({ key: x, name: ALL_PLAYER_MONSTERS[x].name, imgUrl: ALL_PLAYER_MONSTERS[x].imgUrl, baseId: x, rows })) }],
          'phase-ally': [AllyJoinFx, { wave: 3, ms: ms(2600), name: a.name, imgUrl: a.imgUrl, baseId: 'Suezo', rows, apt: '零A 近B 中C 遠A' }],
          'phase-teach': [TeachingResultFx, { id: tid, ms: ms(1900), name: BREEDER_EVO_NAMES[tid][1], icon: t.icon, fromLevel: 0, toLevel: 1, maxLevel: 2, desc: 'バトル中、味方全員のちからが20%上がり、WAVEが進むたびにさらに2%ずつ上がる' }],
          'phase-skill': [SkillResultFx, { ms: typeof rewardFxPhaseMs === 'function' ? rewardFxPhaseMs(1800 + cnt * 400, 0.85) : 1800 + cnt * 400, changes: ['Mocchi', 'Suezo', 'Pandora', 'Golem'].filter((x) => ALL_PLAYER_MONSTERS[x]).slice(0, cnt).map((x) => ({ key: x, hero: { imgUrl: ALL_PLAYER_MONSTERS[x].imgUrl, baseId: x }, monName: ALL_PLAYER_MONSTERS[x].name, skillName: ALL_PLAYER_MONSTERS[x].unique.names[4], iconUrl: ALL_PLAYER_MONSTERS[x].iconUrl, from: 2, to: 4, powerBefore: 120, powerAfter: 156, gutsBefore: 44, gutsAfter: 44 })) }] }[id];
        effect.full = effect.ms; effect.ms = Math.round(effect.ms / speed); // SPEED=<倍速>
        window.__slow(k); setTimeout(() => { root.render(React.createElement(C, { effect })); setTimeout(() => root.unmount(), effect.ms); }, 250); }, [slow, scene, process.env.TEACH_CARD || '', Number(process.env.TEAM) || 1, Number(process.env.SPEED) || 1]);
    } else if (scene === 'first-view') { // 部品だけをその場に出す(形を見るため。動画には使わない)
      await s.page.evaluate(([k, art]) => { window.__slow(k); const el = document.createElement('div'); document.body.appendChild(el);
        ReactDOM.createRoot(el).render(React.createElement(RewardFxFirstClear, { hero: ALL_PLAYER_MONSTERS[art || 'Mocchi'], info: { mode: 'チャレンジモード', title: 'Grand Master', opens: rewardFxChallengeOpens({}, 'GrandMaster') } })); }, [slow, process.env.ART || '']); // ART=<モンスターの id>
    } else { // first: 対戦を AUTO で最後まで進めて、はじめてのクリアの画面が出た所から
      const mark = '[data-champion-screen]';
      await s.page.evaluate(([k, q]) => { const m = new MutationObserver(() => { if (document.querySelector(q)) { m.disconnect(); window.__slow(k); window.__go = 1; } }); m.observe(document.body, { childList: true, subtree: true }); }, [slow, mark]);
      go('battle-champion').then((ok) => { if (!ok) console.log('対戦を最後まで進められなかった'); }, (e) => console.log('対戦のエラー', String(e).slice(0, 200)));
      if (process.env.PEEK) for (const ms of [15, 15, 15]) { await s.wait(ms * 1000); await s.page.screenshot({ path: path.join(tmp, `peek-${Date.now()}.png`) }); }
      if (cost) cdp = await s.context.newCDPSession(s.page);
      await s.page.waitForFunction(() => window.__go, null, { timeout: 600000, polling: 30 });
      if (process.env.CHAMP_SHOTS) { // CHAMP_SHOTS=1 … 出そろった結果画面を3つの大きさで撮って終わる
        await s.wait(3500); await s.page.evaluate(() => { const c = document.querySelector('[data-reward-fx-close]'); if (c) c.click(); }); await s.wait(5000);
        for (const [w, h] of [[390, 844], [320, 640], [844, 390]]) { await s.page.setViewportSize({ width: w, height: h }); await s.wait(1200); await s.page.screenshot({ path: outPath.replace(/\.png$/, `-${w}x${h}.png`) }); }
        fs.writeFileSync(outPath.replace(/\.png$/, '.txt'), await s.page.evaluate(() => (document.querySelector('[data-champion-screen]') || {}).outerHTML || ''));
        return;
      }
      await costStart(0);
    }
    // COST_CLOSE=1 … 測る前に演出を閉じる / COST_FROM=<ミリ秒> … 押してからその時間がたった後の5秒を測る(札が消えたあと、元の重さへ戻るか)。JS のメモリは、片づけてから読む
    if (cost && process.env.COST_FROM) { await s.wait(Number(process.env.COST_FROM)); if (process.env.COST_CLOSE) { // 閉じるボタンが押せるようになるまで待って、人と同じに押す。閉じられなければ、測らずに終わる
      const btn = s.page.locator('[data-disc-rebirth] button:enabled,[data-reward-fx-close]:enabled').last(); if (side === 'new' || scene !== 'first') await btn.click({ timeout: 30000 }); /* 本番の側の最後の画面には、閉じる演出が無い */
      await s.page.waitForFunction(() => !document.querySelector('[data-disc-rebirth],[data-mh-rite]'), null, { timeout: 15000 }); await s.wait(1500); s.closed = await s.page.evaluate(() => !document.querySelector('[data-disc-rebirth],[data-mh-rite]')); } await cdp.send('HeapProfiler.collectGarbage'); s.m0 = await metrics(); s.left = await s.page.evaluate(() => document.querySelectorAll('.rwf').length + document.getAnimations().filter((x) => x.effect && x.effect.target && x.effect.target.closest('.rwf')).length); }
    if (cost && process.env.COST_WHY) await why(s, cdp);
    if (cost) { await s.wait(5000); const m = await metrics(); console.log(JSON.stringify({ side, scene, from: Number(process.env.COST_FROM) || 0, left: s.left, closed: s.closed, cpuMs: Math.round((m.TaskDuration - s.m0.TaskDuration) * 1000), layout: Math.round((m.LayoutDuration + m.RecalcStyleDuration - s.m0.LayoutDuration - s.m0.RecalcStyleDuration) * 1000), heapMB: +(m.JSHeapUsedSize / 1048576).toFixed(1) })); }
    else if (still) { await s.wait(Number(process.env.STILL_MS) || 3600); await s.page.screenshot({ path: outPath }); } else {
      let t = 0, n = 0;
      while (t < LONG[scene]) { t = await s.page.evaluate(() => { window.__slowCss(); return window.__at(); }); await s.page.screenshot({ path: path.join(outPath, `${String(Math.round(t)).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 }); n += 1; }
      console.log(`${side} ${scene}: ${n}コマ / ${Math.round(t)}ミリ秒`);
    }
  } finally { await s.close(); server.close(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });

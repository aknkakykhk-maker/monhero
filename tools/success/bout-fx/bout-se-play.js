#!/usr/bin/env node
// 試合の新しい画面を本当の速さで流して、技の音が絵の時刻に鳴るかを確かめる(音の部品 56-monsuc-bout-se.jsx と本物の Audio_ を使う)
//   node tools/success/bout-fx/bout-se-play.js [--sp Ham:Tiger] [--from 0] [--sec 40] [--mute] [--out 記録.json]
//     --sp 味方:相手 = 2体の技を --from 番目から14ずつ、順に出す試合にする(無ければ見本の試合 bout-log.js)
//     --draft = 作り込みの途中の子(MSX_FX_DRAFT_FAMS)も、新しい演出と音で出す
//   出す物: 鳴った数・絵の時刻とのずれ(中央・95%・最大)・遅れて鳴らさなかった数・同時に鳴った数・解いた音の量・使った計算の時間
'use strict'; const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../..'), lib = require('../../battle/lib/tactics-battle-page'), opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const P = 9950 + process.pid % 40; await lib.serve(ROOT, P); const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage(); let bad = 0; pg.on('pageerror', (e) => { bad++; console.log('ERR', String(e.stack || e).slice(0, 400)); });
  await pg.route(/supabase\.co|googleapis/, (r) => r.abort()); await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof MonsucArena === 'function' && typeof MonsucBoutSe === 'object' && typeof MsxBoutStage === 'function', null, { timeout: 60000 });
  for (const f of ['assistant-masmon-techs.js', 'assistant-masmon-battle.js']) if (!await pg.evaluate((f) => (/techs/.test(f) ? typeof ASSISTANT_MASMON_TECHS !== 'undefined' : !!window.ASSISTANT_MASMON_BATTLE), f)) await pg.addScriptTag({ url: `data/${f}` });
  await pg.addScriptTag({ path: path.join(__dirname, 'bout-log.js') });
  const info = await pg.evaluate(async ([sp, from, mute, draft]) => {
    window.__MSX_BOUT = true; if (draft) window.__MSX_BOUT_KEEP = true; document.querySelector('#root').style.display = 'none'; const h = document.createElement('div'); h.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#1a1530;overflow:hidden'; document.body.append(h);
    window.__old = 0; { const f = SuccessSound.sfx; SuccessSound.sfx = (...x) => { window.__old++; return f(...x); }; const g = SuccessSound.seFile; SuccessSound.seFile = (...x) => { window.__old++; return g(...x); }; }
    await Audio_.setEnabled(!mute); const S = window.__S = { ask: [], ok: [], late: 0, peak: 0, q: [] }, org = SuccessSound.seFileHandle;
    // 部品は SuccessSound を名前で引くので、口を包んで数える
    SuccessSound.seFileHandle = (src, o) => { const a = performance.now(), w = o.wanted; let yes = null; S.ask.push([src, a]); return org(src, { ...o, wanted: () => { yes = w(); return yes; } }).then((p) => { if (p) { S.ok.push([src, a, performance.now(), o.rate || 1]); S.peak = Math.max(S.peak, MonsucBoutSe.voices()); } else if (yes === false) S.late++; else S.none = (S.none || 0) + 1; return p; }); };
    const mv = MonsucBoutSe.row; MonsucBoutSe.row = (r) => { S.q.push({ ev: r.e.ev, name: r.e.name, at: performance.now() - r.late, late: Math.round(r.late), hit: r.q && r.q.hit }); return mv(r); };
    const T = ASSISTANT_MASMON_TECHS.species, TT = (k) => (T[k].techs || T[k]).map((t) => ({ ...t, dist: [].concat(t.dist) })), [A, B] = (sp || 'Mocchi:Golem').split(':');
    let log = window.__boutLog; if (sp) { const a = TT(A), b = TT(B), g = { r: 1, ga: 50, gb: 50 }; log = [{ ...g, d: 1, ev: 'start', aHp: [9000], bHp: [9000], aMoves: [a], bMoves: [b] }, { ...g, d: 1, ev: 'enter', side: 'A', i: 0 }, { ...g, d: 1, ev: 'enter', side: 'B', i: 0 }]; for (let i = from; i < from + 14; i++) for (const [side, l] of [['A', a], ['B', b]]) { const t = l[i]; if (t) log.push({ ...g, d: t.dist[0], ev: 'tech', side, i: 0, ti: 0, move: t.id, name: t.name, kind: t.kind, p: 70, hit: true, guarded: false, crit: i % 5 === 4, dmg: 60, foeHp: 8000, why: 'pick' }); } log.push({ ...g, d: 1, ev: 'end', winner: 'A', reason: 'judge' }); }
    const mem = (k, name, v) => ({ members: [{ species: k, name, lv: 30, stats: Object.fromEntries(window.ASSISTANT_MASMON_BATTLE.STAT_KEYS.map((x) => [x, v])) }] });
    ReactDOM.createRoot(h).render(React.createElement('div', { className: 'msx msc', 'data-msc-root': '', style: { position: 'absolute', inset: 0, overflow: 'hidden auto', color: '#fff', fontWeight: 700 } }, React.createElement('style', null, typeof MSC_CSS === 'string' ? MSC_CSS : ''), React.createElement(MonsucArena, { s: { id: 'x' }, info: { title: 'さざんか杯', star: 2, venue: 'cup', opp: {} }, input: { catalog: ASSISTANT_MASMON_TECHS }, watch: { r: { log, winner: 'A' }, teamA: mem(A, A, 520), teamB: mem(B, B, 430) }, onEnd() {} })));
    const need = MonsucBoutSe.on(); return { on: need, rows: log.length };
  }, [opt('--sp'), +(opt('--from') || 0), process.argv.includes('--mute'), process.argv.includes('--draft')]); console.log(JSON.stringify(info));
  const cdp = await pg.context().newCDPSession(pg); await cdp.send('Performance.enable'); const met = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value])), m0 = await met();
  await pg.waitForTimeout(1000 * +(opt('--sec') || 40));
  const r = await pg.evaluate(() => { const S = window.__S; return { ...S, now: performance.now(), live: MonsucBoutSe.live(), old: window.__old, ctx: typeof Tone !== 'undefined' && Tone.getContext ? Tone.getContext().state : '無い' }; }), med = (a, q) => a.length ? a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] : null;
  r.q = r.q.filter((q) => q.hit == null || q.at + q.hit < r.now - 300);   // 終わりぎわで、まだ当たっていない技は数えない
  // 当たりの瞬間に頼んだ音が、絵の時刻(行の始まり + hit)からどれだけずれたか
  const hits = r.q.filter((q) => q.hit != null).map((q) => { const t = q.at + q.hit, near = r.ok.filter((o) => Math.abs(o[1] - t) < 150).map((o) => o[2] - t); return near.length ? near.reduce((a, b) => (Math.abs(a) < Math.abs(b) ? a : b)) : null; }), got = hits.filter((v) => v != null);
  const lag = r.ok.map((o) => o[2] - o[1]);
  console.log(`技 ${hits.length} 行 ${r.q.length}(描き始めの遅れ 中央 ${med(r.q.map((q) => q.late), 0.5)}ms 最大 ${med(r.q.map((q) => q.late), 1)}ms)・音の世界 ${r.ctx}`);
  console.log(`鳴った ${r.ok.length} / 頼んだ ${r.ask.length}・遅れて鳴らさない ${r.late}・鳴らせない ${r.none || 0}・同時に鳴った数 最大 ${r.peak}`);
  console.log(`頼んでから鳴るまで 中央 ${med(lag, 0.5)?.toFixed(1)}ms 95% ${med(lag, 0.95)?.toFixed(1)}ms 最大 ${med(lag, 1)?.toFixed(1)}ms / 当たりの絵とのずれ 中央 ${med(got, 0.5)?.toFixed(1)}ms 幅 ${med(got, 0)?.toFixed(0)}〜${med(got, 1)?.toFixed(0)}ms・当たりに音の無い技 ${r.q.filter((q) => q.hit != null).filter((_, i) => hits[i] == null).map((q) => q.name).join('・') || '無し'}`);
  console.log(`前からの音を鳴らした回数 ${r.old}(作り込みの終わっていない子が出る試合だけ、こちらが鳴る)`);
  const m1 = await met(); console.log(`計算の時間 ${Math.round((m1.ScriptDuration - m0.ScriptDuration) * 1000 / +(opt('--sec') || 40))}ms/秒(--mute と比べると、音の分が分かる)`);
  if (opt('--out')) fs.writeFileSync(opt('--out'), JSON.stringify(r));
  await br.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 900)); process.exit(1); });

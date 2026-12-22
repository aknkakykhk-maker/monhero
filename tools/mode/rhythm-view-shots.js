#!/usr/bin/env node
// モンヒロビートの演奏画面を、時計を止めて1コマずつ進めながら撮る。見た目の案を「同じ曲・同じ瞬間・同じ叩き方」で並べるための道具(2026-12-22)。
//
//   node tools/mode/rhythm-view-shots.js --song deinos_phainein --at 34000 --sec 20 --fps 30 --view 縦 --out <フォルダ> --look still
//   node tools/mode/rhythm-view-shots.js --song almagest --stills 41200,43350 --view 縦 --out <フォルダ> --look now,still,a
//
//   --look … 並べる見た目(カンマ区切り)。now=月蝕 / still=月蝕（固定）/ classic=クラシック / ほかは LOOKS に足した案の名前
//   --stills … 止め絵を撮る曲の時刻(ms)。--at/--sec なら動画用のコマ(連番の jpg)
//   --listen 1 … ゲームの鑑賞で流す(ミスが出ない・操作の帯は隠す)/ --part 600-1200 … 同じ始まりから数えて、その番号のコマだけ撮る(分けて撮ってもつながる)
//   --team 0 でマスモンなし / --hud 0 で点数などの表示を隠す / --dpr(既定2) / --root <別の作業場所のゲーム> / --overlay <作りかけの部品だけを置いたフォルダ>
//
// 開き方・ボット・時計の止め方は tools/mode/lib/rhythm-play-session.js(軽量化の道具と共用)。本物の Supabase へは送らない。
// 時計は進めた分だけ動くので、この作業環境がどれだけ遅くても「本来の速さで遊んだときの画面」が撮れる。CSS の動きも同じ時計で進める
'use strict';
const fs = require('fs'), path = require('path');
const S = require('./lib/rhythm-play-session');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };

// 案の印(試作のキー)。社長が選ぶまでは、ふつうの設定には出さない
const LOOKS = {
  now: { set: { laneStyle: 'ECLIPSE' } },
  view: { set: { laneStyle: 'ECLIPSE', eclipseView: true } },
  still: { set: { laneStyle: 'ECLIPSE_STILL' } },
  classic: { set: { laneStyle: 'CLASSIC' } },
  mid: { set: { laneStyle: 'ECLIPSE' }, ls: { mh_rhythm_singularity_proto_v1: 'mid' } },
  strong: { set: { laneStyle: 'ECLIPSE' }, ls: { mh_rhythm_singularity_proto_v1: 'strong' } },
};
// 実際の画面に近づけるため、マスモンを4体連れて行く(--team 0 でなし)
const TEAM = ['Mocchi', 'Suezo', 'Pixie', 'Tiger'];
const teamStorage = { mh_masu_migrated: 'true', mh_masu_mons: JSON.stringify(TEAM.map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `見本${i + 1}`, bondXp: 5000, createdAt: i + 1 }))), mh_rhythm_monsters_v1: JSON.stringify(TEAM.map((b, i) => `m${i + 1}`)) };
const lookOf = id => LOOKS[id] || { set: { laneStyle: 'ECLIPSE_STILL' }, ls: { mh_rhythm_clear_view_proto_v1: id } };

// CSS の動き(拍で光る縁など)も止めた時計で進める。新しく始まったものは止めて頭から、すでに止めたものは1コマぶん進める
const CSS_STEP = `dt => { for (const a of document.getAnimations()) { if (!a.__mhStep) { a.__mhStep = true; try { a.pause(); } catch (e) {} } else { try { a.currentTime = (Number(a.currentTime) || 0) + dt; const end = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(end) && a.currentTime >= end) a.finish(); } catch (e) {} } } }`;

async function shoot(o) {
  const look = lookOf(o.look), t0 = Date.now();
  const from = o.from, lead = 700;
  const p = await S.openPlay({ song: o.song, diff: o.diff, view: o.view, from, lead, raster: true, step: true, dpr: o.dpr, root: o.root, draw: o.draw, listen: o.listen, overlay: o.overlay ? { dir: path.resolve(o.overlay), missing: new Set(), previous: { has: () => true } } : null,
    settings: { autoEffectDown: false, ...look.set, ...o.set }, storage: { ...(o.team ? teamStorage : {}), ...look.ls, ...o.ls }, css: o.css || '' });
  try {
    const { page, cdp } = p, dt = o.dt, box = { stills: [], state: null };
    await page.evaluate(ms => window.__mhStep.start(ms), from);
    if (!o.hud) await page.addStyleTag({ content: '[data-rhythm-hud],[data-rhythm-life],[data-rhythm-combo],[data-rhythm-judgment-text]{visibility:hidden!important}' });
    fs.mkdirSync(o.out, { recursive: true });
    const snap = (file, type = 'jpeg') => page.screenshot({ path: file, type, scale: 'device', animations: 'allow', caret: 'initial', ...(type === 'jpeg' ? { quality: 93 } : {}) });
    // 動画のコマは等倍で撮る(2倍の4倍速い)。3つ並べた動画の幅が iPhone の画面の幅とほぼ同じなので、これで足りる。大きく見せるときは --fine 1
    const full = async file => { const v = page.viewportSize(), r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 93, optimizeForSpeed: true, captureBeyondViewport: false, clip: { x: 0, y: 0, width: v.width, height: v.height, scale: o.dpr } }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); };
    const quick = async file => { const r = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 94, optimizeForSpeed: true, captureBeyondViewport: false }); fs.writeFileSync(file, Buffer.from(r.data, 'base64')); };
    const step = () => page.evaluate(`(async()=>{await window.__mhStep.frame(${dt});(${CSS_STEP})(${dt});return window.__mhStep.song;})()`);
    if (o.stills.length) {
      let now = from; for (const at of o.stills) { while (now < at - dt / 2) now = await step(); const f = path.join(o.out, `${o.song}-${at}-${o.viewKey}-${o.look}.png`); await snap(f, 'png'); box.stills.push(f); }
    } else {
      const warm = Math.round(600 / dt); for (let i = 0; i < warm; i++) await step();   // 飛んだ直後の、ノーツの少ない所は撮らない
      const n = Math.round(o.sec * 1000 / dt); box.start = from + warm * dt; box.frames = n; const [pa, pb] = o.part || [0, n]; box.breaks = 0; let was = -1;
      const combo = () => page.evaluate(() => window.__mhTestHooks.__mhPerfRun().combo);
      for (let i = 0; i < pa; i++) { await step(); }
      for (let i = pa; i < Math.min(n, pb); i++) { await step(); await (o.fine ? (o.fine === 2 ? full : snap) : quick)(path.join(o.out, `f${String(i).padStart(5, '0')}.jpg`)); if (o.listen) { const c = await combo(); if (c < was) box.breaks++; was = c; box.combo = c; } }
    }
    box.state = await page.evaluate(() => { const run = window.__mhTestHooks.__mhPerfRun(), d = run.notes.filter(x => x._rhythmFinalJudgment); return { judged: d.length, miss: d.filter(x => x._rhythmFinalJudgment === 'MISS').length, score: run.score }; });
    box.errors = p.errors.slice(0, 3); box.ms = Date.now() - t0; return box;
  } finally { await p.browser.close(); }
}
module.exports = { shoot, LOOKS, lookOf };

if (require.main === module) (async () => {
  const viewKeyOf = { 縦: 'tate', 横: 'yoko', 回: 'mawashi' }, looks = String(arg('look', 'now')).split(','), views = String(arg('view', '縦')).split(',');
  const stills = arg('stills') ? arg('stills').split(',').map(Number).sort((a, b) => a - b) : [], fps = Number(arg('fps', 30));
  const jobs = []; for (const view of views) for (const look of looks) jobs.push({ view, look });
  const width = Number(arg('parallel', 3)), run = async () => { for (let j; (j = jobs.shift());) {
    const o = { song: arg('song', 'almagest'), diff: arg('diff', 'HELL'), view: j.view, viewKey: viewKeyOf[j.view], look: j.look, stills, from: stills.length ? stills[0] - 700 : Number(arg('at', 30000)) - 600, sec: Number(arg('sec', 20)), dt: stills.length ? 1000 / 60 : 1000 / fps,
      dpr: Number(arg('dpr', 2)), hud: arg('hud', '1') !== '0', fine: Number(arg('fine', 0)), root: arg('root'), overlay: arg('overlay'), css: arg('css', ''), draw: arg('draw'), team: arg('team', '1') !== '0', listen: arg('listen') === '1', part: arg('part') ? arg('part').split('-').map(Number) : null, set: JSON.parse(arg('set', '{}')), ls: JSON.parse(arg('ls', '{}')),
      out: stills.length ? path.resolve(arg('out', '.')) : path.join(path.resolve(arg('out', '.')), `${viewKeyOf[j.view]}-${j.look}`) };
    try { const r = await shoot(o); console.log(`${o.song} ${o.view} ${o.look}: ${r.frames ? `${r.frames}コマ(曲の ${(r.start / 1000).toFixed(2)}秒〜)` : `${r.stills.length}枚`} 判定 ${r.state.judged} ミス ${r.state.miss} 点 ${r.state.score}${r.combo === undefined ? '' : ` コンボ ${r.combo} 途切れ ${r.breaks}`} ${(r.ms / 1000).toFixed(0)}秒 ${r.errors.join('|')}`); }
    catch (e) { console.log(`NG ${o.song} ${o.view} ${o.look}: ${String(e && e.stack || e).slice(0, 500)}`); process.exitCode = 1; }
  } };
  await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, run));
})();

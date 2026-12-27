#!/usr/bin/env node
// ビートクエスト: 戦いの1手の演出を、30コマ/秒で1コマずつ撮って、音つきの動画にする(時計を止めて1コマずつ進めるので、検査機の描く速さに左右されない)。
//   node tools/mode/beat-quest-battle-film.js --out <フォルダ> [--size 390x844] [--scenes foe1,foeall] [--rotate] [--ep 5] [--tag now] [--reduce] [--len short|none]
//   場面: foe1 1体が受ける / foeall 全員が受ける / idle 何もしない(敵の番)/ rest ガッツをためる / heal 回復のわざ / hit 味方の攻撃 / win 手下をたおす / boss ボスをたおす
//   出す物: <tag>-<場面>-<大きさ>.mp4 とコマの並び(<同じ名前>/f0000.jpg・音と体力の記録 log.json)。保存は撮るブラウザの中だけ
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '../..'), G = path.join(ROOT, 'monster-hero');
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, has, coach, fresh, until, argOf, W, H }) => {
  // --live-css … 札の見た目(39-beat-quest-life-plate.jsx の CSS)だけを、組み立て直さずに今の編集元の物へ差し替えて撮る
  const flag = (k) => process.argv.includes(k), OUT = path.resolve(argOf('--out', 'battle-film')), SC = argOf('--scenes', 'foe1').split(','), TAG = argOf('--tag', 'now'), EP = Number(argOf('--ep', 5)), FPS = 30, ROT = flag('--rotate'), LEN = argOf('--len', ''); fs.mkdirSync(OUT, { recursive: true });
  if (flag('--live-css')) await ev((css) => { const put = () => document.querySelectorAll('style').forEach((x) => { if (x.textContent.includes(BEAT_QUEST_LIFE_CSS)) x.textContent = x.textContent.replace(BEAT_QUEST_LIFE_CSS, () => css); }); new MutationObserver(put).observe(document.body, { childList: true, subtree: true }); put(); }, fs.readFileSync(path.join(G, 'src/parts/39-beat-quest-life-plate.jsx'), 'utf8').split('const BEAT_QUEST_LIFE_CSS = `')[1].split('`;')[0]);
  if (flag('--reduce')) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (LEN) await ev((v) => { BEAT_QUEST_FX_LEN.pick = () => v; }, LEN);
  await ev(() => {
    const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), F = window.__film = { on: false, t: 0, q: [], se: [], bgm: [], seen: new Map(), timers: [] };
    performance.now = () => (F.on ? F.t : real()); window.requestAnimationFrame = (f) => (F.on ? F.q.push(f) : raf(f)); const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window); F.real = (ms) => new Promise((r) => st(r, ms));
    window.setTimeout = (f, ms = 0, ...a) => { if (!F.on || ms < 30 || typeof f !== 'function') return st(f, ms, ...a); const id = st(() => {}, 1e8); F.timers.push({ at: F.t + ms, f, a, id }); return id; };
    window.clearTimeout = (id) => { F.timers = F.timers.filter((x) => x.id !== id); ct(id); };
    const play = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (src, o = {}) => { if (!F.on) return play(src, o); const row = [Math.round(F.t - F.t0), String(src).split('?')[0], o.db || 0, o.rate || 1, 0]; F.se.push(row); return Promise.resolve({ stop: () => { row[4] = Math.round(F.t - F.t0); } }); };
    F.begin = () => { F.t = real(); F.t0 = F.t; F.se = []; F.seen.clear(); F.on = true; F.hold(); };
    F.hold = () => { for (const a of document.getAnimations()) if (!F.seen.has(a)) { let c = 0; try { c = Number(a.currentTime) || 0; a.pause(); } catch (e) { continue; } F.seen.set(a, { t: F.t, c }); } };
    // 速さ(playbackRate)を途中で変える動きがあるので、1コマごとに足していく
    F.step = async (ms) => { F.t += ms; F.hold(); for (const [a, s] of F.seen) { try { s.c += (F.t - s.t) * (a.playbackRate || 1); s.t = F.t; const e = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(e) && s.c >= e) { F.seen.delete(a); a.finish(); } else a.currentTime = s.c; } catch (e) { F.seen.delete(a); } }
      const due = F.timers.filter((x) => x.at <= F.t); F.timers = F.timers.filter((x) => x.at > F.t); due.sort((x, y) => x.at - y.at).forEach((x) => { try { x.f(...x.a); } catch (e) { console.error(e); } }); const q = F.q; F.q = []; q.forEach((f) => f(F.t)); await F.real(0); await F.real(0); F.hold(); };
    F.end = () => { F.on = false; for (const a of F.seen.keys()) { try { a.play(); } catch (e) { /* 終わった動き */ } } const q = F.q; F.q = []; q.forEach((f) => raf(f)); F.timers.forEach((x) => st(x.f, Math.max(0, x.at - F.t), ...x.a)); F.timers = []; };
  });
  const SCN = '[data-beat-quest-scene],[data-bq-plain],[data-beat-quest-quick],[data-beat-quest-charge]';
  const film = async (name, act, max = 6, lead = 0.4, tail = 0.8) => {
    const id = `${TAG}-${name}-${W}x${H}${ROT ? '-kaiten' : ''}`, d = path.join(OUT, id); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true });
    const hp0 = await ev(() => BEAT_QUEST_STORE.get().battle.members.map((m) => m.hp)); await ev(() => window.__film.begin());
    const go = Math.round(lead * FPS), rows = []; let seen = 0, stop = Math.round(max * FPS), i = 0;
    for (; i < stop; i++) {
      if (i === go) { await act(); await page.waitForTimeout(80); for (let k = 0; k < 150; k++) { const s = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return b && BEAT_QUEST_BOUT.of(b) && !document.querySelector('[data-bq-plain],[data-beat-quest-quick]') ? BEAT_QUEST_BOUT.state(b) : 'ready'; }); if (s === 'ready' || s === 'bad') break; await page.waitForTimeout(60); } } // 絵の用意は本当の時間で待つ
      await ev((ms) => window.__film.step(ms), 1000 / FPS);
      const r = await ev((q) => { const e = document.querySelector(q); return e ? 1 : 0; }, SCN); rows.push(r); if (r) seen = i; if (seen && !r && stop > i + tail * FPS) stop = Math.min(stop, Math.round(i + tail * FPS));
      await page.screenshot({ path: path.join(d, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 88 });
    }
    const se = await ev(() => window.__film.se), b = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; window.__film.end(); return b ? { log: b.log[b.log.length - 1], hp: b.members.map((m) => m.hp), over: b.over } : null; });
    fs.writeFileSync(path.join(d, 'log.json'), JSON.stringify({ hp0, ...b, se, rows }, null, 1));
    const ok = se.filter((x) => fs.existsSync(path.join(G, x[1]))), a = ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(d, 'f%04d.jpg')]; ok.forEach((x) => a.push('-i', path.join(G, x[1])));
    const fl = ok.map((x, k) => `[${k + 1}:a]aresample=44100,aformat=channel_layouts=stereo,${x[3] !== 1 ? `asetrate=${Math.round(44100 * x[3])},aresample=44100,` : ''}${x[4] ? `atrim=0:${Math.max(0.03, (x[4] - x[0]) / 1000)},` : ''}volume=${x[2]}dB,adelay=${x[0]}:all=1[a${k}]`); fl.push(ok.length ? ok.map((_, k) => `[a${k}]`).join('') + `amix=inputs=${ok.length}:normalize=0:dropout_transition=0,alimiter=limit=0.9,apad[a]` : 'anullsrc=r=44100:cl=stereo[a]');
    const mp4 = path.join(OUT, `${id}.mp4`); execFileSync('ffmpeg', [...a, '-filter_complex', fl.join(';'), '-map', '0:v', '-map', '[a]', '-t', String(i / FPS), '-vf', `${ROT ? 'transpose=2,' : ''}scale='trunc(iw/2)*2':'trunc(ih/2)*2'`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-preset', 'fast', '-c:a', 'aac', '-movflags', '+faststart', mp4]);
    must(rows.some(Boolean), `${id}: 場面が ${(rows.filter(Boolean).length / FPS).toFixed(2)}秒 出た・音 ${ok.length}個・体力 ${hp0} → ${b ? b.hp : '-'}`);
  };
  const quiet = async () => { for (let i = 0; i < 100 && await has(SCN); i++) { await ev((q) => document.querySelector(q)?.click(), SCN); await page.waitForTimeout(100); } await coach(); await page.waitForTimeout(500); };
  const start = async () => { await fresh(EP); if (ROT) await ev(() => RHYTHM_VIEW_ROTATION.set(RHYTHM_VIEW_ROTATION.preferredAngle())); await quiet(); };
  const done = (rate, x = {}) => ev(async ([r, y]) => { const n = 40, g = Math.round(n * r); await beatQuestTurnDone({ judgments: { MARVELOUS: g, MISS: n - g }, fullCombo: g === n, cleared: true, precise: g, maxCombo: g }, { turn: true, techId: null, ...y }); }, [rate, x]);
  const foeTurn = async (all) => { for (let i = 0; i < 24; i++) { await until('foe'); await quiet(); const t = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return beatQuestTechTarget(beatQuestFoeTechNow(b)) === 'all'; }); if (t === all) return true; await done(1); await page.waitForTimeout(200); await quiet(); } return false; };
  const full = (k) => ev((v) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, hp: Math.round(m.hpMax * v), guts: 40 })) } })), k);
  await start();
  for (const s of SC) {
    if (s === 'foe1' || s === 'foeall') { must(await foeTurn(s === 'foeall'), `${s} の番が来た`); await full(0.85); await quiet(); await film(s, () => done(0.55)); }
    else if (s === 'cover' || s === 'long') { // かばう(2体が受ける)/ 長い名前と4けたのライフ。記録の1行だけ作って場面を出す(計算は通さない)
      await until('foe'); await full(0.9); if (s === 'long') await ev(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, members: x.battle.members.map((m, i) => ({ ...m, name: ['ミケランジェロ', 'さくらもち丸', 'ポチ'][i], hp: 2345, hpMax: 2880 })) } }))); await quiet();
      await film(s, () => ev((all) => BEAT_QUEST_STORE.update((x) => { const b = x.battle, h0 = b.members.map((m) => m.hp), vs = all ? [1105, 96, 1210] : [40, 130, 0], h1 = h0.map((v, i) => Math.max(0, v - vs[i])), t = beatQuestFoeTechNow(b); return { battle: { ...b, members: b.members.map((m, i) => ({ ...m, hp: h1[i] })), log: [...b.log, { k: 'foe', tech: t.name, target: all ? 'all' : 'one', aim: all ? -1 : 0, rate: 40, q: 40, v: vs.reduce((n, v) => n + v, 0), h0, h1, vs }] } }; }), s === 'long'));
    }
    else if (s === 'heal') {
      await until('ally'); await full(0.5); await quiet();
      await film(s, () => ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, h0 = b.members.map((m) => m.hp), h1 = b.members.map((m, i) => (i < 2 ? Math.min(m.hpMax, m.hp + 120) : m.hp)), i = beatQuestTurnNow(b).i; return { battle: { ...b, members: b.members.map((m, k) => ({ ...m, hp: h1[k] })), log: [...b.log, { k: 'heal', sup: 'heal', i, tech: '癒しの歌', id: '', rate: 90, v: 240, h0, h1 }] } }; })));
    }
    else if (s === 'idle') { await foeTurn(false); await full(0.5); await quiet(); await film(s, () => ev(() => { void beatQuestTurnIdle(); }), 7); }
    else if (s === 'rest') { await until('ally'); await full(0.8); await quiet(); await film(s, () => ev(() => { void beatQuestTurnRest(); }), 3); }
    else if (s === 'hit' || s === 'win' || s === 'boss') {
      if (s === 'boss') await ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, F = b.run.foes; return { battle: { ...b, foe: { ...b.foe, ...F[F.length - 1], hp: 40, hpMax: 900, techs: b.foe.techs }, run: { ...b.run, step: F.length - 1 } } }; }));
      await until('ally'); if (s !== 'hit') await ev(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 5, hpMax: 900 } } }))); await full(0.8); await quiet();
      const id = await ev(() => { const b = BEAT_QUEST_STORE.get().battle, m = b.members[beatQuestTurnNow(b).i]; return m.techs[0]; }); await film(s, () => done(0.8, { techId: id }), 9, 0.4, 2.5); if (s !== 'hit') await start();
    }
    await quiet();
  }
});

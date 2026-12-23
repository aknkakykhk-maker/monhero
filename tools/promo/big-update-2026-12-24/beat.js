// モンヒロビートの演奏を1コマずつ撮る。叩くのは、オプションの「見てみる」と同じ自動の手。描き方はゲームのおまかせのまま。
//   node beat.js <版> <出す先> <曲> <難易度> scan <始まりms> <終わりms> <間ms>   見せ場を探す(間ごとに小さい1枚)
//   node beat.js <版> <出す先> <曲> <難易度> film <始まりms> <終わりms> [fps]     撮る(コマごとの曲の時刻は songms.json・叩く音は se.json)
//   node beat.js <版> <出す先> <曲> SINGULARITY pick                              曲えらびで SINGULARITY を選んで決定するまで
const fs = require('fs'), path = require('path'); const { open } = require('./cap'), seed = require('./seed');
const [root, out, song, diff, mode, a, b, c] = process.argv.slice(2); const SETTINGS = { noteSpeed: Number(process.env.SPEED || 10), autoEffectDown: false, ...JSON.parse(process.env.SET || '{}') };
(async () => {
  const [VW, VH] = (process.env.VIEW || '432x768').split('x').map(Number);
  const s = await open({ root, out, w: VW, h: VH, heroes: seed.heroes, storage: seed.storage({ mh_rhythm_settings_v1: SETTINGS, mh_rhythm_owned_songs_v1: [song], mh_rhythm_best_v1: { [song]: Object.fromEntries(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL'].map((d) => [d, { bestScore: 930000, maxCombo: 10, played: true, clear: true }])) } }) });
  await s.page.addInitScript(() => localStorage.setItem('mh_rhythm_singularity_notice_v1', '1'));
  // HIDE_RANK=1 … 途中の評価の文字(D・C など)だけを隠す(窓口 12/23)。点数・コンボ・判定はそのまま
  if (process.env.HIDE_RANK) await s.page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const e = document.createElement('style'); e.textContent = '[data-rhythm-rank-badge],[data-hl-rankup]{visibility:hidden!important}'; document.head.append(e); }));
  await s.boot(); await s.dismissOverlays(8); await s.click('[data-home-fac="rhythm"]'); await s.wait(1500); await s.dismissOverlays(6); await s.clickText(/^ソロライブ/); await s.wait(1800); await s.dismissOverlays(6);
  await s.click(`[data-rhythm-song-row="${song}"]`); await s.wait(1200);
  if (mode === 'pick') { await s.click('[data-rhythm-difficulty="HELL"]'); await s.wait(1200); await s.film('pick', 7, { at: { 1.2: () => s.click(`[data-rhythm-difficulty="${diff}"]`), 3.2: () => s.clickText(/^(▶\s*)?決定$/) } }); await s.close(); process.exit(0); }
  await s.click(`[data-rhythm-difficulty="${diff}"]`); await s.wait(700); await s.shot('0-pick');
  await s.freeze(); if (!(await s.clickText(/^(▶\s*)?決定$/))) throw new Error('始められない');
  let ready = false; for (let i = 0; i < 900 && !ready; i++) { await s.step(33); if (i % 5 === 0) await new Promise((r) => setTimeout(r, 30)); ready = await s.js(() => !!document.querySelector('[data-rhythm-play-area]') && !!window.__mhTestHooks?.rhythmNotes?.()); }
  if (!ready) { await s.shot('0-stop'); throw new Error('演奏の画面が出ない'); }
  await s.js(([id, d]) => { const area = document.querySelector('[data-rhythm-play-area]'), sg = RHYTHM_SONGS.find((x) => x.songId === id), ch = sg.difficulties[d], notes = ch && ch.notes && ch.notes.length ? ch.notes : window.__mhTestHooks.rhythmNotes(); window.__promoStop = rhythmPreviewHandsStart(area, { notes });
    const R = RHYTHM_NOTE_SE_RUNTIME, log = window.__promoSe = [], ms = () => { const v = window.__mhTestHooks?.rhythmSongMs?.(); return Number.isFinite(v) ? Math.round(v * 10) / 10 : null; }; let last = '';
    for (const name of ['play', 'playClear', 'playAccent', 'playFlick', 'playMonster', 'playSky', 'playTick', 'playEmpty', 'beginInputGroup', 'markInputGroupHandled', 'endInputGroup', 'holdSync', 'holdStopAll']) { const o = R[name]; if (typeof o !== 'function') continue; R[name] = function (...x) { if (name === 'holdSync') { const h = (Array.isArray(x[0]) ? x[0] : []).filter(Boolean).map((n) => ({ index: n.index, type: n.type, _rhythmOriginalType: n._rhythmOriginalType })), k = h.map((n) => n.index).join(','); if (k !== last) { last = k; log.push([ms(), name, [h]]); } } else log.push([ms(), name, JSON.parse(JSON.stringify(x.map((y) => (y === undefined ? null : y))))]); return o.apply(this, x); }; } }, [song, diff]);
  const at = () => s.js(() => window.__mhTestHooks?.rhythmSongMs?.() ?? null);
  // 絵を撮らない間は、1/60秒ずつまとめて進める
  const run = async (to) => { const t0 = Date.now(); let ms = await at(), same = 0; while (ms == null || ms < to) { const p = ms; await s.js(async (n) => { for (let i = 0; i < n; i++) { await window.__cap.step(1000 / 60); if ((window.__mhTestHooks?.rhythmSongMs?.() ?? -1e9) >= window.__to) break; } }, ms == null ? 10 : 30); ms = await at(); same = ms === p ? same + 1 : 0; if (same > 80) { await s.shot('0-stall'); throw new Error(`曲が進まない ${ms}`); } } return Date.now() - t0; };
  const go = async (to) => { await s.js((x) => { window.__to = x; }, to); return run(to); };
  if (mode === 'scan') { fs.mkdirSync(path.join(out, 'scan'), { recursive: true }); for (let t = +a; t <= +b; t += +c) { await go(t); await s.shot(`scan/${String(t).padStart(6, '0')}`); } }
  else { const w = await go(+a); console.log('送り', w, 'ms'); const list = []; const fps = Number(c) || 30; await s.film('film', (b - a) / 1000, { fps, keepFrozen: true, q: 95, each: async () => list.push(await at()) }); fs.writeFileSync(path.join(out, 'songms.json'), JSON.stringify(list)); }
  const res = await s.js(() => { const r = window.__mhTestHooks?.rhythmNoteResults?.() || []; return { 済み: r.filter((x) => x.judgment).length, ミス: r.filter((x) => x.judgment === 'MISS').length }; });
  fs.writeFileSync(path.join(out, 'se.json'), JSON.stringify({ song, settings: SETTINGS, calls: await s.js(() => window.__promoSe) })); console.log(song, diff, res, 'エラー', s.pageErrors.slice(0, 3)); await s.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });

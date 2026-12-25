// 演奏と、続けて出る技を撮る: node play.js <名前> <話> <だれが 0-2> <技の名前|防御> [演奏の頭から飛ばす秒]
//   演奏は「見てみる」と同じ自動の手(30-rhythm-preview-hands.jsx)で叩く。演奏の後、技の場面が終わる所まで続けて撮る
const { start, film, battle } = require('./bq'); // 叩く時刻のずれが出ないよう、演奏の間は1コマを4回に分けて進める(cap.js の SUB)
 const fs = require('fs'), path = require('path');
const [name, ep, who, tech, skip = '0'] = process.argv.slice(2), guard = tech === '防御';
(async () => {
  const s = await start({ done: Math.max(3, ep - 1) }); await battle(s, { ep: +ep, ally: !guard, hp: Number(process.env.HP || 9000), song: process.env.SONG || '', x: Number(process.env.X || 0) });
  if (process.env.XS) await s.js((x) => { window.__xs = x; }, process.env.XS.split(',').map(Number)); // XS=88,100,100 … 3体の EX ゲージ
  await s.js((w) => BEAT_QUEST_STORE.update((st) => ({ battle: { ...st.battle, ...(window.__xs ? { members: st.battle.members.map((m, i) => ({ ...m, x: window.__xs[i] })) } : {}), queue: [...st.battle.queue].sort((p, q) => (q.who === 'ally' && q.i === w) - (p.who === 'ally' && p.i === w)) } })), guard ? -1 : +who); await s.wait(1200);
  await s.shot(name + '-0'); console.log(await s.js(() => [...document.querySelectorAll('.bqv-tech')].map((b) => b.innerText.replace(/\s+/g, ' '))));
  await s.freeze(); const pick = () => (guard ? s.click('[data-beat-quest-guard-pick]') : s.js((t) => { const b = [...document.querySelectorAll('.bqv-tech')].find((x) => x.innerText.includes(t)); if (b) b.click(); return !!b; }, tech));
  if (process.env.PICK) await film(s, name + '-pick', 2.6, { at: { 0.9: pick, 1.9: () => s.click('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]') } }); else { if (!(await pick())) throw new Error('技が無い'); await s.step(400); if (!(await s.click('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]'))) throw new Error('始められない'); }
  let ok = false; for (let i = 0; i < 900 && !ok; i++) { await s.step(33); if (i % 5 === 0) await new Promise((r) => setTimeout(r, 40)); ok = await s.js(() => !!document.querySelector('[data-rhythm-play-area]') && !!window.__mhTestHooks?.rhythmNotes?.()?.length); } if (!ok) { await s.shot(name + '-stop'); throw new Error('演奏が出ない'); }
  await s.js(() => { window.__promoStop = rhythmPreviewHandsStart(document.querySelector('[data-rhythm-play-area]'), { notes: window.__mhTestHooks.rhythmNotes() }); });
  const at = () => s.js(() => window.__mhTestHooks?.rhythmSongMs?.() ?? null); const n0 = await s.js(() => window.__mhTestHooks.rhythmNotes().map((n) => Math.round(n.timeMs))); console.log('ノーツ', n0.length, n0[0], n0[n0.length - 1]);
  for (let i = 0; i < 2000 && ((await at()) == null || (await at()) < n0[0] - 1500 + skip * 1000); i++) await s.js(async () => { for (let k = 0; k < 4; k++) await window.__cap.step(1000 / 60); });
  s.sub = 4; const song = [], seenJ = {}; await s.js(() => { window.__j = []; const f = () => { const r = window.__mhTestHooks?.rhythmNoteResults?.() || []; if (r.length) window.__jr = r.map((x) => x.judgment); requestAnimationFrame(f); }; f(); }); let gone = 0, seen = false;
  await film(s, name, Number(process.env.SEC || 40), { stop: async (_, t) => { const [p, sc, ms] = await s.js(() => [!!document.querySelector('[data-rhythm-play-area]'), !!document.querySelector('[data-beat-quest-scene],.bqbout'), window.__mhTestHooks?.rhythmSongMs?.() ?? null]); song.push([+t.toFixed(3), p ? ms : null, sc]); if (sc) seen = true; if (!p) gone++; return !p && ((seen && !sc && song.slice(-Number(process.env.TAIL || 30)).every((x) => !x[2])) || gone > 450); } });
  const res = await s.js(() => (window.__jr || []).reduce((a, x) => ({ ...a, [x]: (a[x] || 0) + 1 }), {}));
  fs.writeFileSync(path.join(process.env.OUT, name + '.song.json'), JSON.stringify(song)); console.log('演奏が消えた所', (song.find((x) => x[1] == null) || [])[0], '技', (song.find((x) => x[2]) || [])[0], '終わり', song.length / 30, res, s.pageErrors); await s.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 700)); process.exit(1); });

// 演奏と、続けて出る技を撮る: node play.js <名前> <話> <だれが 0-2> <技の名前|防御> [演奏の頭から飛ばす秒]
//   演奏は「見てみる」と同じ自動の手(30-rhythm-preview-hands.jsx)で叩く。演奏の後、技の場面が終わる所まで続けて撮る
const { start, film, battle } = require('./bq'); const HIDE = '';  // 叩く時刻のずれが出ないよう、演奏の間は1コマを2回に分けて進める(cap.js の SUB)
 const fs = require('fs'), path = require('path');
const FPS = Number(process.env.FPS || 60); // 60より大きくすると、その分ゆっくり見える絵になる(出だしで、叩く間を曲の拍に合わせるため)
const [name, ep, who, tech, skip = '0'] = process.argv.slice(2), guard = tech === '防御';
(async () => {
  const s = await start({ done: Math.max(3, ep - 1) }); await battle(s, { ep: +ep, ally: !guard, hp: Number(process.env.HP || 9000), song: process.env.SONG || '', x: Number(process.env.X || 0) });
  if (process.env.XS) await s.js((x) => { window.__xs = x; }, process.env.XS.split(',').map(Number)); // XS=88,100,100 … 3体の EX ゲージ
  await s.js((w) => BEAT_QUEST_STORE.update((st) => ({ battle: { ...st.battle, ...(window.__xs ? { members: st.battle.members.map((m, i) => ({ ...m, x: window.__xs[i] })) } : {}), queue: [...st.battle.queue].sort((p, q) => (q.who === 'ally' && q.i === w) - (p.who === 'ally' && p.i === w)) } })), guard ? -1 : +who); await s.wait(1200);
  // TAKE=曲:所:並び … 演奏で流れる曲・流れる所・譜面の並びを決めて撮る(39-beat-quest-song-pick.jsx のくじの結果を、撮るブラウザの中だけで決める)
  if (process.env.TAKE) { const [id, k, seed] = process.env.TAKE.split(':'); await s.js(([id, k, seed]) => { const b = BEAT_QUEST_STORE.get().battle; BEAT_QUEST_DRAW.next = { key: beatQuestDrawKey(b), songId: id, k, seed, tries: 0, state: 'wait', clip: beatQuestClipOf(id, k) }; beatQuestSongWarm(b); }, [id, +k, +seed || 7]); await s.page.waitForFunction(() => BEAT_QUEST_DRAW.next && BEAT_QUEST_DRAW.next.state === 'ok', null, { timeout: 15000 }); }
  // 読み取り口の控え(rhythmNotes)には、はじく向きとスライドの空の高さが入っていない。ゲームが組んだ譜面そのものも控えて、手に渡す(向きが無いと、横へはじく音符を上へ払って取り逃す)
  await s.js(() => { const f = Object.freeze; Object.freeze = (o) => { if (o && Array.isArray(o.notes) && o.section && o.notes.length && Number.isFinite(o.notes[0].timeMs)) (window.__charts = window.__charts || []).push(o); return f(o); }; });
  if (HIDE) await s.hide(HIDE); // 案2の上側: 敵の体力の札を出さない(下の技の場面と食い違うため)
  await s.shot(name + '-0'); console.log(await s.js(() => [...document.querySelectorAll('.bqv-tech')].map((b) => b.innerText.replace(/\s+/g, ' '))));
  await s.freeze(); const pick = () => (guard ? s.click('[data-beat-quest-guard-pick]') : s.js((t) => { const b = [...document.querySelectorAll('.bqv-tech')].find((x) => x.innerText.includes(t)); if (b) b.click(); return !!b; }, tech));
  if (process.env.PICK) {
    await film(s, name, 3.6, { at: {
      1.65: async () => { if (!(await pick())) throw new Error('技が無い'); },
      3.25: () => s.click('[data-beat-quest-attack]:not([disabled])')
    } });
    await s.close(); process.exit(0);
  } else { if (!(await pick())) throw new Error('技が無い'); await s.step(400); if (!(await s.click('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]'))) throw new Error('始められない'); }
  let ok = false; for (let i = 0; i < 900 && !ok; i++) { await s.step(33); if (i % 5 === 0) await new Promise((r) => setTimeout(r, 40)); ok = await s.js(() => !!document.querySelector('[data-rhythm-play-area]') && !!window.__mhTestHooks?.rhythmNotes?.()?.length); } if (!ok) { await s.shot(name + '-stop'); throw new Error('演奏が出ない'); }
  // 空の段は、受ける横の広さが地上と違う。もとの手は地上の広さで押すので、端のレーンで指が内側にずれて取り逃す(115 の申し送り 12/26)。ゲームの読み方から、そのレーンの真ん中を逆に探して押す
  await s.js((n) => { window.__slip = n; }, process.env.SLIP || 0);
  await s.js(() => { const src = rhythmPreviewHandsStart.toString(), re = /rhythmProjectBoundary\(c, ?lr\)/; if (!re.test(src)) throw new Error('手の作りが変わった');
    window.__skyX = (c, y, r) => { let lo = r.left, hi = r.left + r.width; for (let j = 0; j < 20; j++) { const m = (lo + hi) / 2; if (rhythmSubLaneCoordinateAtPoint(m, y, r) < c * 2) lo = m; else hi = m; } return ((lo + hi) / 2 - r.left) / r.width; };
    const hands = (0, eval)('(' + src.replace(re, '(sky > 0 ? window.__skyX(c, r.top + r.height * (lr - lift), r) : rhythmProjectBoundary(c, lr))') + ')');
    window.__fingers = []; document.querySelector('[data-rhythm-play-area]').addEventListener('pointerdown', () => window.__fingers.push(performance.now()), true); // 指が触れた時刻(oto-check.py が、叩く音の時刻と比べる)
    const raw = window.__mhTestHooks.rhythmNotes(), key = (n) => `${Math.round(n.timeMs)}|${n.lane}|${n.subLane ?? ''}`, near = (window.__charts || []).map((c) => [c, new Map(c.notes.map((n) => [key(n), n]))]).map(([c, m]) => [m, raw.filter((n) => m.has(key(n))).length]).sort((p, q) => q[1] - p[1])[0] || [new Map(), 0]; const notes = raw.map((n) => ({ ...n, ...(near[0] ? near[0].get(key(n)) : {}) }));
    const skip = Number(window.__slip || 0); /* SLIP=n … n個に1個だけ叩く(叩きそこねた時の成績を、本当の演奏で作る) */ window.__promoStop = hands(document.querySelector('[data-rhythm-play-area]'), { notes: skip ? notes.filter((_, i) => i % skip === 0) : notes }); return `${near[1]}/${raw.length}`; }).then((n) => console.log('譜面そのものと合った音符', n));
  const take = await s.js(() => { const x = BEAT_QUEST_DRAW.spare; return x && { songId: x.songId, k: x.k, seed: x.seed, url: x.clip && x.clip.url, from: x.clip && x.clip.from, to: x.clip && x.clip.to }; }).catch(() => null); console.log('曲', JSON.stringify(take)); const at = () => s.js(() => window.__mhTestHooks?.rhythmSongMs?.() ?? null); await s.js(() => { window.__jn = window.__mhTestHooks.rhythmNotes(); }); const n0 = await s.js(() => window.__mhTestHooks.rhythmNotes().map((n) => Math.round(n.timeMs))); console.log('ノーツ', n0.length, n0[0], n0[n0.length - 1]);
  for (let i = 0; i < 2000 && ((await at()) == null || (await at()) < n0[0] - 1500 + skip * 1000); i++) await s.js(async () => { for (let k = 0; k < 4; k++) await window.__cap.step(1000 / 60); });
  // 技の場面で、数字が画面に出た時刻と、その字(oto-check.py が、当たりの音と比べる)
  await s.js(() => { window.__num = []; let last = ''; const f = () => { const e = document.querySelector('[data-beat-quest-scene] .hit-readout .num,[data-beat-quest-scene] .party .num'), x = e && getComputedStyle(e).visibility !== 'hidden' && Number(getComputedStyle(e).opacity) > 0.05 && !/^[+−-]?0?$/.test(e.textContent) ? e.textContent : ''; if (x !== last) { last = x; if (x) window.__num.push([performance.now(), x]); } requestAnimationFrame(f); }; f(); });
  s.sub = 2; const song = [], seenJ = {}; await s.js(() => { window.__j = []; const f = () => { const r = window.__mhTestHooks?.rhythmNoteResults?.() || []; if (r.length) window.__jr = r.map((x) => x.judgment); if (r.length) window.__jm = r.map((x, i) => [x, i]).filter(([x]) => x.judgment === 'MISS').map(([x, i]) => { const n = (window.__jn || [])[i] || {}; return [x.timeMs || n.timeMs, n.type || '', n.lane, n.subLane, n.skyHeight || 0, n.endTimeMs || 0, n.flickDir || n.dir || '', n.endFlick || ''].join('/'); }); requestAnimationFrame(f); }; f(); }); let gone = 0, seen = false;
  // LATE=1 … 演奏は撮らずに進め、演奏の画面が消えた所から撮る(下に置く技の場面・ゲージの画面。速い)
  if (process.env.LATE) { for (let i = 0; i < 900 && await s.js(async () => { for (let k = 0; k < 4; k++) await window.__cap.step(1000 / 120); return !!document.querySelector('[data-rhythm-play-area]'); }); i++); }
  await film(s, name, Number(process.env.SEC || 40), { fps: FPS, stop: async (_, t) => { const [p, sc, ms] = await s.js(() => [!!document.querySelector('[data-rhythm-play-area]'), !!document.querySelector('[data-beat-quest-scene],.bqbout'), window.__mhTestHooks?.rhythmSongMs?.() ?? null]); song.push([+t.toFixed(3), p ? ms : null, sc]); if (sc) seen = true; if (!p) gone++; return !p && ((seen && !sc && song.slice(-Number(process.env.TAIL || 30)).every((x) => !x[2])) || gone > 600); } });
  const res = await s.js(() => (window.__jr || []).reduce((a, x) => ({ ...a, [x]: (a[x] || 0) + 1 }), {}));
  fs.writeFileSync(path.join(process.env.OUT, name + '.song.json'), JSON.stringify(song)); fs.writeFileSync(path.join(process.env.OUT, name + '.take.json'), JSON.stringify({ ...take, fps: FPS, notes: [n0[0], n0[n0.length - 1]], all: await s.js(() => (window.__jn || []).map((n) => [Math.round(n.timeMs * 10) / 10, n.type, n.endTimeMs || 0])) })); console.log('取り逃し', await s.js(() => window.__jm || [])); console.log('演奏が消えた所', (song.find((x) => x[1] == null) || [])[0], '技', (song.find((x) => x[2]) || [])[0], '終わり', song.length / 60, res, s.pageErrors); await s.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 700)); process.exit(1); });

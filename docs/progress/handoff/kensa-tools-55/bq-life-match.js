// bq-life-match.js: 味方のライフの札の、最初と最後の数字・帯を、番の記録と実際のライフに突き合わせる。飛ばした時の後片付けも見る。写しの tools/mode/ に置いて回す
//   --n 回数 --cover 1(かばう子を入れる) --low 1(倒れる場面を多く) --skip ms(その時刻に押して飛ばす)
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, until, coach, argOf }) => {
  const N = Number(argOf('--n', '10')), COVER = argOf('--cover', '') === '1', LOW = argOf('--low', '') === '1', SKIP = Number(argOf('--skip', '0')), EP = Number(argOf('--ep', '5')), LEN = argOf('--len', '');
  if (LEN) await ev((v) => { BEAT_QUEST_FX_LEN.pick = () => v; }, LEN);
  await fresh(EP); const seen = { foe: 0, all: 0, cover: 0, heal: 0, pre: 0, ko: 0, multi: 0 }, bad = [];
  await ev(() => { window.__err = 0; const st = window.setTimeout; window.__late = []; });
  for (let i = 0; i < N; i++) {
    await until('foe'); for (let k = 0; k < 60 && await page.$('[data-beat-quest-scene],[data-bq-scene-wait]'); k++) { await ev(() => document.querySelector('[data-beat-quest-scene]')?.click()); await page.waitForTimeout(120); } await coach();
    await ev(([c, l, k]) => BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, over: null, foe: { ...b.foe, hp: 999999, hpMax: 999999 }, members: b.members.map((m, j) => ({ ...m, hp: Math.max(1, Math.round(m.hpMax * (l ? [0.02, 0.5, 0.9][(j + k) % 3] : [0.5, 0.75, 0.9][(j + k) % 3]))), ...(c && j === 1 ? { fx: { ...(m.fx || {}), cover: 50 } } : {}) })) } }; }), [COVER, LOW, i]);
    await page.waitForTimeout(150);
    const r = await ev(async ([rate, skip, mode]) => {
      const nap = (ms) => new Promise((z) => setTimeout(z, ms)), snap = () => [...document.querySelectorAll('[data-beat-quest-scene] [data-beat-quest-life]')].map((e) => ({ i: +e.dataset.beatQuestLife, on: e.classList.contains('on'), now: +e.querySelector('.now').textContent, cur: parseFloat(getComputedStyle(e.querySelector('.cur')).width) / Math.max(1, e.querySelector('.hp').clientWidth), ghost: parseFloat(getComputedStyle(e.querySelector('.ghost')).width) / Math.max(1, e.querySelector('.hp').clientWidth), dead: e.classList.contains('dead'), done: e.classList.contains('done') }));
      const n = 40, g = Math.round(n * rate); if (mode === 'idle') await beatQuestTurnIdle(); else if (mode === 'cover') await BEAT_QUEST_STORE.update((x) => { const b = x.battle, h0 = b.members.map((m) => m.hp), t = beatQuestFoeTechNow(b), k = b.log.length % 3, vs = [0, 0, 0]; vs[k] = Math.min(h0[k], 40); vs[(k + 1) % 3] = h0[(k + 1) % 3]; const h1 = h0.map((v, i) => Math.max(0, v - vs[i])); return { battle: { ...b, members: b.members.map((m, i) => ({ ...m, hp: h1[i] })), log: [...b.log, { k: 'foe', tech: t.name, target: 'one', aim: k, rate: 40, v: vs[0] + vs[1] + vs[2], vs, h0, h1, cover: vs[(k + 1) % 3] }] } }; }); else await beatQuestTurnDone({ judgments: { MARVELOUS: g, MISS: n - g }, fullCombo: g === n, cleared: true, precise: g, maxCombo: g }, { turn: true, techId: null });
      for (let k = 0; k < 80 && !document.querySelector('[data-beat-quest-scene] [data-beat-quest-life]'); k++) await nap(50);
      const first = snap(); let last = first; const t = performance.now(); let gone = 0;
      while (performance.now() - t < 9000) { const s = document.querySelector('[data-beat-quest-scene]'); if (!s) { gone = 1; break; } const p = snap(); if (p.length) last = p; if (skip && performance.now() - t > skip) s.click(); await nap(30); }
      const b = BEAT_QUEST_STORE.get().battle, L = b.log.filter((x) => x.k === 'foe' || x.k === 'heal').pop(); await nap(400);
      return { first, last, gone, log: { k: L.k, target: L.target, aim: L.aim, vs: L.vs, h0: L.h0, h1: L.h1, p0: L.p0, cover: L.cover }, max: b.members.map((m) => m.hpMax), left: document.querySelectorAll('[data-beat-quest-life]').length, anims: document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.bqh')).length };
    }, [[0.2, 0.55, 0.9][i % 3], SKIP, argOf('--mode', '')]);
    const L = r.log; seen[L.k]++; if (L.target === 'all') seen.all++; if (L.cover) seen.cover++; if (L.p0) seen.pre++; if ((L.h1 || []).some((h, j) => h <= 0 && L.h0[j] > 0)) seen.ko++;
    if (!r.first.length) { bad.push(`${i}: 札が出ない ${JSON.stringify(L)}`); continue; } if (!r.gone) bad.push(`${i}: 場面が閉じない`); if (r.left || r.anims) bad.push(`${i}: 閉じた後に残る 札${r.left} 動き${r.anims}`);
    if (L.steps) seen.multi++; if (!SKIP) for (const p of r.last) { const want = L.h1[p.i], w = want / r.max[p.i]; if (p.now !== want) bad.push(`${i}: 席${p.i} 最後の数字 ${p.now}≠${want} ${JSON.stringify(L)}`); if (Math.abs(p.cur - w) > 0.02 || Math.abs(p.ghost - w) > 0.03) bad.push(`${i}: 席${p.i} 帯 ${p.cur.toFixed(2)}/${p.ghost.toFixed(2)}≠${w.toFixed(2)}`); if (p.on && want <= 0 && !p.dead) bad.push(`${i}: 席${p.i} 倒れた形にならない`); if (!p.on && L.h0[p.i] !== want) bad.push(`${i}: 席${p.i} 減ったのに小さい札`); }
    for (const p of r.first) { const s = p.on ? (L.p0 || L.h0)[p.i] : L.h1[p.i]; if (!p.done && p.now !== s && p.now !== L.h0[p.i]) bad.push(`${i}: 席${p.i} 最初の数字 ${p.now}≠${s}`); }
  }
  console.log(JSON.stringify({ COVER, LOW, SKIP, LEN, EP, seen })); bad.slice(0, 12).forEach((x) => console.log('  ' + x.slice(0, 330))); must(!bad.length, `札と記録が合う(合わない ${bad.length})`);
});

#!/usr/bin/env node
// ビートクエストを出たら、技のために焼いた絵を手放すか。手放した後に入り直しても、同じ絵で動くか(2027-01-03)。先に node tools/build.js
//   前は、装備を着けた3体で戦うと、HOME へ戻っても約60MB(画素3倍)が残っていた(21-kept-sure-art.jsx の BEAT_QUEST_BAKED)
//   1. 戦いと演奏の行き来では手放さない(毎回焼き直すと、技の始まりが遅れる)
//   2. HOME へ戻ると、画面から外れて残る絵の面が LEFT MB まで減る
//   3. 消すのは焼いた物だけ。技の表(MSX_FX_TEX)のほかの絵はそのままで、モンヒロサクセスの技の舞台も組める
//   4. もう1度入ると、3体とも動く演出になり、焼いた絵は前と1画素も変わらない
'use strict';
const wear = require('./beat-quest-wear-inject'), LEFT = 3, HAD = 15;
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, fresh, until, coach, begin, ATK }) => {
  const cdp = await page.context().newCDPSession(page), T = (ms) => page.waitForTimeout(ms);
  // 画面から外れて残っている canvas の合計(MB)
  const planes = async () => { for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await T(150); } await cdp.send('DOM.enable'); const { detachedNodes } = await cdp.send('DOM.getDetachedDomNodes'); await cdp.send('DOM.disable'); let n = 0; const at = (a, k, d) => { const i = a.indexOf(k); return i >= 0 ? Number(a[i + 1]) : d; }; for (const { treeNode: t } of detachedNodes) if (t.nodeName === 'CANVAS') n += at(t.attributes || [], 'width', 300) * at(t.attributes || [], 'height', 150) * 4; return +(n / 1e6).toFixed(1); };
  await ev((bag) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); for (const [k, v] of Object.entries(bag)) put(k, v); put('mh_beat_quest_open_party_v2', { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }); }, wear.bag('Mocchi=heal_flower:U;Tiger=traveler_scarf:U;Suezo=heal_flower:U'));
  const before = await ev(() => Object.keys(MSX_FX_TEX));
  // 3体が1回ずつ技を出す。舞台の支度が間に合わない(wait)時は、次の番で見直す(混んだ台のため。組めなかった時は赤)
  const round = async (what) => {
    const done = new Set(); let late = 0;
    for (let i = 0; i < 24 && done.size < 3; i++) {
      await until('ally'); for (let k = 0; k < 6; k++) { await coach(); await T(100); }
      const r = await ev(async () => { const b = BEAT_QUEST_STORE.get().battle, m = b.members[beatQuestTurnNow(b).i], seen = new Promise((ok) => { const t0 = performance.now(); let on = 0, bout = 0, st = '', lack = null; const f = () => { const e = document.querySelector('.mhqs:not(.bqbout-still)'), n = performance.now(); if (e && e.querySelector('.shake')) { on = n; if (!st) { st = BEAT_QUEST_BOUT.state(BEAT_QUEST_STORE.get().battle); lack = (BEAT_QUEST_BOUT.lack || []).filter((k) => !/^bqmw[lr]$/.test(k)); /* 羽の2枚は、羽のある子(ミタラシなど)だけが持つ */ } if (e.classList.contains('bqbout')) bout++; } if (n - t0 > 25000 || (on && !document.querySelector('.mhqs') && n - on > 500)) ok({ bout, st, lack }); else requestAnimationFrame(f); }; f(); });
        await beatQuestTurnDone({ judgments: { MARVELOUS: 36, MISS: 4 }, fullCombo: false, cleared: true, precise: 36, maxCombo: 36 }, { turn: true, techId: m.techs[0] }); return { sp: m.sp, ...(await seen) }; });
      if (r.bout > 3 && !(r.lack || []).length) done.add(r.sp); else if (r.st === 'wait' && late++ < 8) continue; else { must(false, `${what}: 技が動く演出にならない ${JSON.stringify(r)}`); return; }
    }
    must(done.size === 3, `${what}: 3体とも、技が動く演出になる(${[...done].join('・')}${late ? `・支度が間に合わず見直した ${late}回` : ''})`);
  };
  // 焼いた絵の指紋。同じ色・同じ装備なら、いつ焼いても同じになるはず
  const prints = () => ev((before) => { const out = {}, sum = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = 0, n = 0; for (let i = 0; i < d.length; i += 4) { a = (a * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7 + d[i + 3] * 11) >>> 0; if (d[i + 3] > 24) n++; } return `${c.width}x${c.height}:${n}:${a}`; };
    for (const k of Object.keys(MSX_FX_TEX)) if (/^bqm(body|side|ll|lr|al|ar)$|^bqs(F_|T|body|tail)/i.test(k) && !before.includes(k)) { try { const c = msxFxTex(k); if (c) out[k] = sum(c); } catch (_) { out[k] = '描けない'; } } for (const k of ['pwStar', 'pwShock', 'turn']) { const p = beatQuestPowerPic(k); if (p) { const c = document.createElement('canvas'); c.width = Math.round(p.r[2]); c.height = Math.round(p.r[3]); c.getContext('2d').drawImage(p.im, ...p.r, 0, 0, c.width, c.height); out[k] = sum(c); } } return out; }, before);
  await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await fresh(5); await round('はじめて入った時');
  const had = await planes(), one = await prints(); must(had > HAD && Object.keys(one).length > 6, `戦いの間は、焼いた絵を持っている(${had}MB・指紋 ${Object.keys(one).length}枚)`);
  // 演奏へ行っても持ったまま
  const held = () => ev(() => [BEAT_QUEST_RUN_JOBS.size, BEAT_QUEST_POWER_PICS.size]); await until('ally'); for (let k = 0; k < 8; k++) { await coach(); await T(100); } const h0 = await held(); await begin(ATK, '技の演奏'); const h1 = await held(); must(h0[0] > 0 && h0[1] > 0 && h1[0] >= h0[0] && h1[1] >= h0[1], `演奏の間は手放さない(${h0} → ${h1})`);
  const keys = await ev(() => Object.keys(MSX_FX_TEX));
  // HOME へ戻る
  const home = async () => {
    for (const end = Date.now() + 60000; Date.now() < end && !(await ev(() => !!document.querySelector('main.mh-home-scene')));) {
      await ev(() => { const q = (x) => document.querySelector(x), name = (x) => (x.innerText || '').replace(/\s+/g, ' ').trim(), back = /^(← ?)?(戻る|もどる|クエストへ|ビートクエストへ|地図へ)$/;
        const b = q('[data-rhythm-pause-exit]') || (q('[data-rhythm-play-area]') ? q('[data-rhythm-pause]') : null) || q('[data-beat-quest-back],[data-rhythm-hub-back],[data-rhythm-mode-select] [data-rhythm-back]') || [...document.querySelectorAll('button')].find((x) => x.offsetParent && (back.test(name(x)) || back.test(x.getAttribute('aria-label') || ''))); if (b) b.click(); });
      await T(700);
    }
    const ok = await ev(() => !!document.querySelector('main.mh-home-scene')); if (!ok) console.log('   いま押せる物:', await ev(() => [...document.querySelectorAll('button')].filter((x) => x.offsetParent).slice(0, 12).map((x) => (x.getAttribute('aria-label') || x.innerText || '').slice(0, 14)).join('|'))); return ok;
  };
  must(await home(), 'HOME へ戻れる'); let left = 99; for (let i = 0; i < 12 && left > LEFT; i++) { await T(500); left = await planes(); }
  must(left <= LEFT, `HOME へ戻ると、焼いた絵を手放す(${had}MB → ${left}MB。${LEFT}MB まで)`);
  const now = await ev(() => Object.keys(MSX_FX_TEX)), gone = keys.filter((k) => !now.includes(k)), lost = before.filter((k) => !now.includes(k)); must(!lost.length && gone.every((k) => /^bq[ms]/.test(k)) && now.includes('bqmStar'), `消えたのは焼いた絵だけ(${gone.length}枚。はじめからあった絵は ${lost.length}枚も消えていない)`);
  // モンヒロサクセスの技の舞台(同じ表を使う)
  const msx = await ev(async () => { for (const s of ['Mocchi', 'Suezo']) await msxFxLoadMoves(s); const box = document.createElement('div'); box.innerHTML = '<canvas></canvas><div></div>'; document.body.append(box); const fr = { d: 1, act: { A: 0, B: 0 }, hp: { A: [1000], B: [1000] }, g: { A: 50, B: 50 } }, mem = (s) => ({ members: [{ species: s, name: s }] }); const g = msxFxEngine(box.querySelector('canvas'), box.lastChild, box, { venue: 'debut', teams: { A: mem('Mocchi'), B: mem('Suezo') }, log: [{ ev: 'start', aMoves: [[]], bMoves: [[]] }], frames: [fr], w: 390, h: 400, shake: 0 }), ok = await g.load(), on = ok && !!g.ok(); g.free(); box.remove(); return { ok, on }; }); must(msx.ok && msx.on, `モンヒロサクセスの技の舞台が組める ${JSON.stringify(msx)}`);
  // 入り直す
  await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await T(600); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await click('[data-rhythm-hub-story]'); await wait('[data-beat-quest-map]'); await fresh(5); await round('手放した後に入り直した時');
  const two = await prints(), diff = Object.keys(one).filter((k) => one[k] !== two[k]); must(!diff.length, `焼き直した絵は、前と1画素も変わらない${diff.length ? `(違う物 ${diff.slice(0, 6).map((k) => `${k} ${one[k]} → ${two[k]}`).join(' / ')})` : `(${Object.keys(two).length}枚)`}`);
});

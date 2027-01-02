#!/usr/bin/env node
// 体の絵が「届いたのに、描くと空」(iPhone でメモリが足りない時など)・届かない・遅い時に、体の無い絵を、ある事にして進まないか(2027-01-02・r1226-895 の続き)。先に node tools/build.js
//   --part wear 武器を持った体・装備を着けた体: 武器や装備だけが浮いた絵を控えに残さない。次に描けたら、正しい絵ができる
//   --part bout 技の演出: 見えない子を動かさず、今までの1枚絵の演出で出す。次の技からは、また動く演出になる
//   --part msx  モンサクの大会(同じ部品): 途中から出る子の体が空なら、見えない子のまま続けず、今までの画面へ戻す。ふつうの時は止めない
//   --part boss ボスの登場: 体が届くまで、目の光だけを出さない
//   --part kids 正しい絵を「空」と間違えない(全種族・全部の持ち方・ボスの切り抜き)
//   付けなければ全部。--webkit で iPhone と同じ種類のブラウザ(入れてある機械だけ)
'use strict';
const wear = require('./beat-quest-wear-inject'), at = process.argv.indexOf('--part'), PART = at > 0 ? process.argv[at + 1] : '', on = (p) => !PART || PART === p;
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, until, coach }) => {
  // H.re に当たる絵(住所)を、2D へ写しても何も描かれない形にする。H.fail … 届かない / H.hold … 放すまで届かない
  await ev(() => {
    const H = window.__hole = { re: '', n: 0, fail: '', hold: '', wait: [] }, hit = (re, s) => !!re && new RegExp(re).test(s), d = CanvasRenderingContext2D.prototype.drawImage, L = SURE_ART.load;
    CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { if (i instanceof HTMLImageElement && hit(H.re, i.__src || i.src)) { H.n++; return undefined; } return d.call(this, i, ...a); };
    const B = window.createImageBitmap; if (B) window.createImageBitmap = async (i, ...a) => { if (!(i instanceof HTMLImageElement) || !hit(H.re, i.__src || i.src)) return B.call(window, i, ...a); H.n++; const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext('2d'); return B.call(window, c); }; // 全身を焼く時は、ここを通る
    SURE_ART.load = async (src, o) => { if (hit(H.fail, src)) { H.n++; return null; } if (hit(H.hold, src)) { H.n++; await new Promise((ok) => H.wait.push(ok)); } const im = await L(src, o); if (im) im.__src = src; return im; };
  });
  const hole = (o) => ev((o) => { const H = window.__hole; Object.assign(H, { re: '', fail: '', hold: '', n: 0 }, o); if (!H.hold) H.wait.splice(0).forEach((f) => f()); }, o), holes = () => ev(() => window.__hole.n);
  const calm = async () => { for (let i = 0; i < 6; i++) { await coach(); await page.waitForTimeout(120); } };
  const BODY = 'images/monsters?/';

  if (on('wear') || on('bout')) {
    await ev((bag) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); for (const [k, v] of Object.entries(bag)) put(k, v); put('mh_beat_quest_open_wield_v3', { Mocchi: ['a5', null, null, null], Tiger: ['a6', null, null, null], Suezo: ['a1', null, null, null] }); put('mh_beat_quest_open_party_v2', { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }); }, wear.bag('Mocchi=cursed_mask:L+heal_flower:U+kiki_ribbon_r:R;Tiger=traveler_scarf:U+ribbon:N+star_brooch:R;Suezo=wood_shield:N+heal_flower:U+mu_horn:L'));
    await fresh(5); await until('ally'); await calm();
  }
  if (on('wear')) {
    let sp9 = 'Mocchi'; // いま見ている子
    // kind … arm 武器だけの1枚 / wear 武器と装備を着けた1枚 / full 選ぶ画面の全身
    const one = (kind, ms) => ev(async ([kind, ms, sp]) => {
      const m = BEAT_QUEST_STORE.get().battle.members.find((x) => x.sp === sp), C = [0, 0, 1, 1], arm = BEAT_QUEST_WIELD.look(m, (m.techs || [])[0]), src = msaStandSrc(sp); if (!arm || !arm.art) return { none: true };
      if (kind === 'full') { const p = beatQuestBakeArt('body', sp, [], 300, false, arm), u = await Promise.race([p, new Promise((ok) => setTimeout(() => ok(''), ms))]); await new Promise((ok) => setTimeout(ok, 30)); return { url: !!u, kept: [...beatQuestArtCache.values()].includes(p) }; }
      const ask = () => (kind === 'arm' ? BEAT_QUEST_WIELD.still(arm, C, () => {}, src) : BEAT_QUEST_WEAR_IN.prep(m, arm, C, () => {}, src)), v = ask(); if (!v) return { none: true };
      for (let t = 0; t < ms && !v.url; t += 50) await new Promise((ok) => setTimeout(ok, 50)); return { url: !!v.url, kept: (kind === 'arm' ? [...BEAT_QUEST_WIELD.stills.values()] : [...BEAT_QUEST_WEAR_PREPS.values()]).includes(v) };
    }, [kind, ms, sp9]);
    const wipe = () => ev(() => { BEAT_QUEST_WIELD.stills.clear(); BEAT_QUEST_WEAR_PREPS.clear(); beatQuestArtCache.clear(); beatQuestArtDone.clear(); });
    // 武器の持ち方がちがう3体: モッチー(手。腕を抜いた体を別に描く)・スエゾー(しっぽ。体ごと1枚)・ライガー(口。体に武器を重ねるだけ)。後ろの2体は、元の絵を見る所だけが守っている
    for (const [sp, kind, name] of [['Mocchi', 'モッチー'], ['Suezo', 'スエゾー'], ['Tiger', 'ライガー']].flatMap(([a, b]) => [['arm', '武器を持った体'], ['wear', '装備を着けた体'], ['full', '選ぶ画面の全身']].map(([k, w]) => [a, k, `${b}・${w}`]))) {
      sp9 = sp; const what = name;
      for (const [how, o] of [['空', { re: kind === 'full' ? `${BODY}|^blob:|^data:` : BODY }], ['届かない', { fail: BODY }]]) {
        if (kind === 'full' && how === '届かない') continue; // 全身の読み込みは別の入口(beat-quest-foe-art-check.js・sure-art-check.js が見る)
        await wipe(); await hole(o); const a = await one(kind, 2500), n = await holes(); if (a.none) { must(false, `${what}: 控えを作る入口が見つからない`); break; }
        must(n > 0 && !a.url && !a.kept, `${what}: 体の絵が${how}時、体の無い絵を控えに残さない ${JSON.stringify(a)}(${n}回)`);
        await hole({}); const b = await one(kind, 8000); must(b.url && b.kept, `${what}: 次に描けたら、正しい絵ができて控えに入る ${JSON.stringify(b)}`);
      }
      if (kind === 'full' || sp !== 'Mocchi') continue; await wipe(); await hole({ hold: BODY }); const s = await one(kind, 700); must(!s.url, `${what}: 体の絵が遅い間は、武器や装備だけを先に出さない`); await hole({}); const e = await one(kind, 8000); must(e.url && e.kept, `${what}: 遅れて届いたら出る ${JSON.stringify(e)}`);
    }
    await wipe();
  }
  if (on('bout')) {
    const play = async () => {
      await until('ally'); await calm();
      // 時間を決めず、演出が始まって消えるまでを見る。state … 出す形が決まった時の、舞台の支度('ready' できた・'wait' まだ・'bad' 組めなかった)
      const seen = ev(() => new Promise((ok) => { const r = { bout: 0, old: 0, art: 0, state: '' }, t0 = performance.now(); let gone = 0; const f = () => { const e = document.querySelector('.mhqs:not(.bqbout-still)'), now = performance.now(); if (e && e.querySelector('.shake')) { gone = now; const bt = e.classList.contains('bqbout'), old = !bt && e.hasAttribute('data-beat-quest-scene'); if ((bt || old) && !r.state) r.state = BEAT_QUEST_BOUT.state(BEAT_QUEST_STORE.get().battle); if (bt) r.bout++; else if (old) { r.old++; if ([...e.querySelectorAll('img')].some((i) => i.complete && i.naturalWidth && !/bg|arm/.test(i.className) && getComputedStyle(i).visibility === 'visible')) r.art++; } } if (now - t0 > 30000 || (gone && !document.querySelector('.mhqs') && now - gone > 600)) ok(r); else requestAnimationFrame(f); }; f(); }));
      await ev(async () => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); await beatQuestTurnDone({ judgments: { MARVELOUS: 36, MISS: 4 }, fullCombo: false, cleared: true, precise: 36, maxCombo: 36 }, { turn: true, techId: b.members[now.i].techs[0] }); }); return seen;
    };
    // 混んだ台では、舞台の支度が待つ上限(2.6秒)に間に合わず、決まりどおり1枚絵の演出で出る。その時だけ次の技で見直す(5回まで)。組めなかった時('bad')は、見直さず赤にする
    const moving = async () => { let r; for (let i = 0; i < 5; i++) { r = await play(); if (r.bout || r.state !== 'wait') break; console.log(`   舞台の支度が間に合わなかったので、次の技で見直す ${JSON.stringify(r)}`); } return r; };
    const r0 = await moving(); if (!r0.bout) console.log(`SKIP: この機械では、動く演出が出ない ${JSON.stringify(r0)}`);
    else {
      await hole({ re: BODY }); const r1 = await play(), n1 = await holes(); await hole({});
      must(n1 > 0 && !r1.bout && r1.old > 5 && r1.art > 5, `技の演出: 体が描くと空の時は、1枚絵の演出で出す ${JSON.stringify(r1)}(空にした回数 ${n1})`);
      const r2 = await moving(); must(r2.bout > 5, `技の演出: 次の技からは、また動く演出になる ${JSON.stringify(r2)}`);
    }
  }
  if (on('msx')) {
    // 2体ずつの組の戦い。途中で2体目(スエゾー)が出る
    const run = (blank) => ev(async (blank) => {
      const H = window.__hole; Object.assign(H, { re: blank, fail: '', hold: '', n: 0 }); const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:0;top:0;width:390px;height:400px'; box.innerHTML = '<canvas></canvas><div></div>'; document.body.append(box);
      const fr = (b) => ({ d: 1, act: { A: 0, B: b }, hp: { A: [1000, 1000], B: [1000, 1000] }, g: { A: 50, B: 50 } }), mem = (...l) => ({ members: l.map((species) => ({ species, name: species })) }), teams = { A: mem('Mocchi', 'Tiger'), B: mem('Golem', 'Suezo') }, log = [{ ev: 'start', aMoves: [[], []], bMoves: [[], []] }, { ev: 'move', side: 'B' }], frames = [fr(0), fr(1)], row = (pos) => ({ log, frames, pos, e: log[pos], fx: {}, hitMs: 0, total: 900, tier: 1, at: performance.now() });
      const g = msxFxEngine(box.querySelector('canvas'), box.lastChild, box, { venue: 'debut', teams, log, frames, w: 390, h: 400, shake: 0 }), r = { load: await g.load() }; if (r.load) { g.row(row(0)); g.draw(performance.now()); r.first = !!g.ok(); await new Promise((ok) => setTimeout(ok, 4500)); g.row(row(1)); g.draw(performance.now()); r.second = !!g.ok(); } r.n = H.n; H.re = ''; g.free(); box.remove(); return r;
    }, blank);
    const a = await run(''); if (!a.load) console.log('SKIP: この機械では、モンサクの大会の舞台が動かない');
    else {
      must(a.first && a.second, `モンサクの大会: ふつうの時は、途中の子に替わっても続く ${JSON.stringify(a)}`);
      const b = await run('[Ss]uezo'); must(b.load && b.first && b.n > 0 && !b.second, `モンサクの大会: 途中から出る子の体が空なら、今までの画面へ戻す ${JSON.stringify(b)}`);
      // わざと切り抜きを持たない型(「なめる」など)も、ふつうの型も、ボスの舞台が組める。空と間違えると、その技だけ動く演出が出なくなる
      const f = await ev(async () => {
        for (const sp of Object.keys(ALL_PLAYER_MONSTERS)) await msxFxLoadMoves(sp).catch(() => {}); await beatQuestFoesLoad(); const M = MSX_FX_MOVES.bqfoe, seen = new Map(), bad = []; let none = 0;
        for (const k of Object.getOwnPropertyNames(M)) { let L = null; try { L = M[k] && M[k].limbs; } catch (_) { /* 行でない物 */ } if (L && !seen.has(L)) seen.set(L, k); }
        for (const [limbs, name] of seen) {
          if (limbs.cut) { const t = msxFxTrim(await msxFxLoadImg(BEAT_QUEST_STORY_BOSS_ART[5].body)); if (limbs.cut(t.im, limbs, t.box).body.width <= 2) none++; }
          const box = document.createElement('div'); box.innerHTML = '<canvas></canvas><div></div>'; document.body.append(box); const fr = { d: 1, act: { A: 0, B: 0 }, hp: { A: [1000], B: [1000] }, g: { A: 50, B: 50 } };
          const g = msxFxEngine(box.querySelector('canvas'), box.lastChild, box, { venue: 'debut', teams: { A: { members: [{ species: 'Mocchi', name: '' }] }, B: { members: [{ species: 'Suezo', name: '', src: BEAT_QUEST_STORY_BOSS_ART[5].body, limbs }] } }, log: [{ ev: 'start', aMoves: [[]], bMoves: [[]] }], frames: [fr], w: 390, h: 400, shake: 0 }); if (!(await g.load())) bad.push(name); g.free(); box.remove();
        }
        return { bad, n: seen.size, none };
      });
      must(!f.bad.length && f.n > 3 && f.none > 0, `ボスの技: どの型でも舞台が組める ${JSON.stringify(f)}`);
      const c = await run('[Gg]olem'); must(!c.load && c.n > 0, `モンサクの大会: はじめの子の体が空なら、舞台を使わない ${JSON.stringify(c)}`);
    }
  }
  if (on('boss')) {
    // 体は、検査が放すまで届かない。光は先に届く
    const r = await ev(async () => {
      const foe = beatQuestStoryBossOf(3), b = { foe: { ...foe, kind: 'boss' } }, stage = beatQuestFoeStageOf(b.foe), box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:99999'; document.body.append(box); const P = HTMLImageElement.prototype, set = P.setAttribute, D = Object.getOwnPropertyDescriptor(P, 'src'), held = []; let hold = true; const keep = (el, v) => hold && String(v).split('/').pop() === stage.art.body.split('/').pop() && (held.push([el, v]), true);
      P.setAttribute = function (k, v) { if (k === 'src' && keep(this, v)) return undefined; return set.call(this, k, v); }; Object.defineProperty(P, 'src', { ...D, set(v) { if (!keep(this, v)) D.set.call(this, v); } });
      const root = ReactDOM.createRoot(box), eyes = () => { const e = box.querySelector('img.eyes'); return e ? getComputedStyle(e).visibility : ''; }; root.render(React.createElement(BeatQuestFoeEntrance, { b, stage, onDone: () => {} })); const nap = (ms) => new Promise((ok) => setTimeout(ok, ms)); for (let i = 0; i < 40 && !(box.querySelector('img.eyes') || {}).naturalWidth; i++) await nap(50); await nap(200);
      const out = { held: held.length, before: eyes() }; hold = false; for (const [el, v] of held) set.call(el, 'src', v); for (let i = 0; i < 60 && eyes() !== 'visible'; i++) await nap(50); out.after = eyes(); P.setAttribute = set; Object.defineProperty(P, 'src', D); root.unmount(); box.remove(); return out;
    });
    must(r.held > 0 && r.before === 'hidden', `ボスの登場: 体が届くまで、目の光を出さない ${JSON.stringify(r)}`); must(r.after === 'visible', 'ボスの登場: 体が届いたら、目の光も出る');
  }
  if (on('kids')) {
    const r = await ev(async () => {
      const bad = [], n = { 立ち絵: 0, 変身後: 0, 腕の切り抜き: 0, 持ち方: 0, ボス: 0 }, see = (what, im, k) => { n[k]++; if (!im || !SURE_ART.inked(im)) bad.push(what); if (im && im.getContext) im.width = 1; };
      for (const sp of Object.keys(ALL_PLAYER_MONSTERS)) {
        const stand = await msxFxLoadImg(msaStandSrc(sp)), t = msxFxTrim(stand); if (!t || t.blank) { bad.push(`${sp} 立ち絵`); continue; } n['立ち絵']++; if (!SURE_ART.inked(stand)) bad.push(`${sp} 元の絵`);
        if (MSX_FX_LIMBS[sp]) see(`${sp} 腕を抜いた体`, msxFxCutLimb(t.im, MSX_FX_LIMBS[sp]).body, '腕の切り抜き'); const own = beatQuestBoutLimb(sp); if (own) see(`${sp} 腕を抜いた体(ビートクエスト)`, (own.cut ? own.cut(t.im, own, t.box) : msxFxCutLimb(t.im, own)).body, '腕の切り抜き');
        if (BEAT_QUEST_GRIP.has(sp)) for (const form of Object.keys(BEAT_QUEST_WIELD_FORMS)) { if (!BEAT_QUEST_GRIP.can(sp, form)) continue; const K = beatQuestGripKid(sp, form); if (!beatQuestGripCuts(K)) continue; see(`${sp} ${form} 舞台`, beatQuestGripBody(stand, sp, 420 / K.box[3], form), '持ち方'); for (const z of [0.15, 420 / K.box[3], 1.2, 2]) { const q = beatQuestGripUnder(stand, sp, z, form); n['持ち方']++; if (beatQuestGripBare(q, sp, form)) bad.push(`${sp} ${form} 控え(${K.how}・${z.toFixed(2)}倍)`); q.width = 1; } /* 大きさで、空になり方が変わる */ }
        see(`${sp} 立ち絵の面`, t.im, '立ち絵'); if (monsterHasBeforeForm(sp)) { const a = msxFxTrim(await msxFxLoadImg(monsterAfterArtUrl(sp, mscMonImg(sp)))); if (!a || a.blank) bad.push(`${sp} 変身後`); else see(`${sp} 変身後`, a.im, '変身後'); }
      }
      for (const [no, a] of Object.entries(BEAT_QUEST_STORY_BOSS_ART)) { const t = a && a.body && msxFxTrim(await msxFxLoadImg(a.body)); if (!t || t.blank) bad.push(`ボス ${no}`); else see(`ボス ${no}`, t.im, 'ボス'); }
      // ボスの腕の切り抜き(技の行が持つ型)。どのボスの絵に使っても、体は残る
      for (const sp of Object.keys(ALL_PLAYER_MONSTERS)) await msxFxLoadMoves(sp).catch(() => {}); /* 敵の技の行は、元の技を読んだ後に出来る */ await beatQuestFoesLoad(); const M = MSX_FX_MOVES.bqfoe || {}, L = new Set(Object.getOwnPropertyNames(M).map((k) => { try { return M[k] && M[k].limbs; } catch (_) { return null; } }).filter(Boolean)); n['ボスの腕の型'] = L.size;
      for (const [no, a] of Object.entries(BEAT_QUEST_STORY_BOSS_ART)) { const t = msxFxTrim(await msxFxLoadImg(a.body)); let i = 0; for (const l of L) { i++; const q = (l.cut ? l.cut(t.im, l, t.box) : msxFxCutLimb(t.im, l)).body; if (q.width > 2 /* 2画素 = わざと切り抜きを持たない型 */ && !SURE_ART.inked(q)) bad.push(`ボス ${no} の腕の型${i}`); } }
      return { bad, n };
    });
    must(!r.bad.length && r.n['立ち絵'] > 40 && r.n['ボス'] > 2 && r.n['ボスの腕の型'] > 2, `正しい絵を「空」と間違えない ${JSON.stringify(r.n)}${r.bad.length ? ` 間違えた物: ${r.bad.slice(0, 20).join('、')}` : ''}`);
  }
});

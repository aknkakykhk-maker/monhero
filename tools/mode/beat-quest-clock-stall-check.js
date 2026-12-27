#!/usr/bin/env node
// ビートクエスト: 番の演奏を始める時に、音の出口の時計だけが止まっていても、0:00 のまま止まらないか(2026-12-27)。
//   node tools/mode/beat-quest-clock-stall-check.js [--size 390x844] [--only click,touch,guard,dead,live] [--shots <フォルダ>]
//   出口は running と言うのに時計が進まない事がある(ほかのアプリと音を取り合った後など)。画面は出したままなので、裏から戻った時の確かめは通らない。
//   ①時計が止まっていたら、出口を作り直して自動で始まる ②作り直しても動かなければ「この番をやり直す」の窓が出て、時計が戻れば始められる ③動いている時は作り直さない
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, begin, fresh, until, shot, HANDS, ATK, DEF, argOf }) => {
  const ONLY = argOf('--only', 'click,touch,guard,dead,live').split(',');
  // 時計を止める口。freeze … 今ある出口だけ(新しく作った出口は動く)・dead … 後から作った出口も止まる
  await ev(() => {
    const P = BaseAudioContext.prototype, clock = Object.getOwnPropertyDescriptor(P, 'currentTime'), T = window.__clk = { held: new Map(), dead: false };
    const all = new Set(); Object.defineProperty(P, 'currentTime', { configurable: true, get() { const t = clock.get.call(this); if (this instanceof OfflineAudioContext) return t; if (!all.has(this)) { all.add(this); if (T.dead) T.held.set(this, t); } return T.held.has(this) ? T.held.get(this) : t; } });
    // 鳴らした音の、いまの大きさ(閉じた出口に残った音は 0 のまま)
    const start = AudioBufferSourceNode.prototype.start, src = []; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 3 && !(this.context instanceof OfflineAudioContext)) { const an = this.context.createAnalyser(); this.connect(an); src.push(an); } return start.apply(this, a); };
    T.peak = () => { const an = src[src.length - 1]; if (!an || an.context.state !== 'running') return 0; const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); };
    T.freeze = (dead) => { T.dead = !!dead; for (const c of all) T.held.set(c, clock.get.call(c)); }; T.thaw = () => { T.dead = false; T.held.clear(); };
  });
  const ready = async (who) => { await fresh(); await until(who); await ev(async () => { for (let i = 0; i < 100 && !(BEAT_QUEST_DRAW.next && BEAT_QUEST_DRAW.next.state === 'ok'); i++) await new Promise((r) => setTimeout(r, 100)); }); await page.waitForTimeout(400); };
  const songMs = () => ev(() => (window.__mhTestHooks.rhythmSongMs ? window.__mhTestHooks.rhythmSongMs() : null));
  // 曲の時計が本当に進んだか、窓が出たか、止まったままか
  const watch = async (ms) => { let a = null; for (let t = 0; t < ms; t += 200) { if (await ev(() => !!document.querySelector('[data-bq-audio-error]'))) return '窓'; const z = await songMs(); if (z !== null) { if (a === null) a = z; else if (z > a + 600) return '始まる'; } await page.waitForTimeout(200); } return `止まったまま(${Math.round(a)}ms)`; };
  const loud = async () => { let p = 0; for (let i = 0; i < 30 && p < 0.02; i++) { p = Math.max(p, await ev(() => window.__clk.peak())); await page.waitForTimeout(100); } return p; };
  const finish = async () => { await ev(HANDS, [0, await ev(() => JSON.parse(JSON.stringify(window.__mhTestHooks.rhythmNotes())))]); await wait('[data-beat-quest-battle]', 60000); };
  const press = async (sel, touch) => { if (!touch) return begin(sel, '始める'); const b = await page.$(sel), r = await b.boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2); await wait('[data-rhythm-play-area]', 60000); };
  for (const [key, who, touch, what] of [['click', 'ally', false, '攻撃'], ['touch', 'ally', true, '指で触って攻撃'], ['guard', 'foe', false, '防ぐ番']]) if (ONLY.includes(key)) {
    await ready(who); await ev(() => window.__clk.freeze(false)); await press(who === 'ally' ? ATK : DEF, touch); const r = await watch(12000); await shot(key);
    must(r === '始まる', `${what}: 時計が止まっていても、作り直して自動で始まる(${r})`); if (r === '始まる') { const p = await loud(); must(p > 0.02, `${what}: 新しい出口で音が出ている(音の大きさの山 ${p.toFixed(3)})`); } await ev(() => window.__clk.thaw()); if (r === '始まる') await finish(); else return;
  }
  if (ONLY.includes('dead')) {
    await ready('ally'); await ev(() => window.__clk.freeze(true)); await begin(ATK, '始める'); const r = await watch(15000); await shot('dead'); must(r === '窓', `作り直しても時計が動かない時は、やり直しの窓が出る(${r})`);
    await ev(() => window.__clk.thaw()); if (r === '窓') { await click('[data-bq-audio-retry]'); const z = await watch(12000); must(z === '始まる', `時計が戻った後は「この番をやり直す」で始まる(${z})`); if (z === '始まる') await finish(); }
  }
  if (ONLY.includes('live')) { await ready('ally'); const n = await ev(() => Audio_.outletMade()); await begin(ATK, '始める'); const r = await watch(12000), m = await ev(() => Audio_.outletMade()); must(r === '始まる' && m === n, `時計が動いている時は、出口を作り直さずに始まる(${r}・新しい出口 ${m - n})`); await finish(); }
});

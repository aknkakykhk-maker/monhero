#!/usr/bin/env node
// 体の絵が「届いたのに、描くと空」の時(iPhone でメモリが足りない時など)に、体の無い絵を、ある事にして進まないか(2027-01-02・r1226-895 の続き)。先に node tools/build.js
//   1. 武器を持った体・装備を着けた体: 空の絵を控えに残さない。次に描けたら、正しい絵ができる
//   2. 技の演出: 見えない子を動かさず、今までの1枚絵の演出で出す。次の技からは、また動く演出になる
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh, until, coach }) => {
  // H.re に当たる絵(住所)を、2D へ写しても何も描かれない形にする
  await ev(() => { const H = window.__hole = { re: '', n: 0 }, d = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { if (H.re && i instanceof HTMLImageElement && new RegExp(H.re).test(i.src)) { H.n++; return undefined; } return d.call(this, i, ...a); }; });
  const hole = (re) => ev((re) => { window.__hole.re = re; window.__hole.n = 0; }, re), holes = () => ev(() => window.__hole.n);
  const calm = async () => { for (let i = 0; i < 6; i++) { await coach(); await page.waitForTimeout(120); } };
  await ev(() => { localStorage.setItem('mh_beat_quest_open_party_v2', JSON.stringify({ members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) })); });
  await fresh(5); await until('ally'); await calm();
  // 1. 控え(技の舞台を用意している間に出す、武器と装備の1枚)
  const one = (kind) => ev(async (kind) => {
    const m = BEAT_QUEST_STORE.get().battle.members.find((x) => x.sp === 'Mocchi'), C = [0, 0, 1, 1];
    const arm = BEAT_QUEST_WIELD.of({ ...m, wield: 'a5' }, (m.techs || [])[0]) || BEAT_QUEST_WIELD.of(m, (m.techs || [])[0]); if (kind === 'arm' && !arm) return { none: true };
    const ask = () => (kind === 'arm' ? BEAT_QUEST_WIELD.still(arm, C, () => {}, '') : BEAT_QUEST_WEAR_IN.prep(m, null, C, () => {}, '')), v = ask(); if (!v) return { none: true };
    for (let i = 0; i < 60 && !v.url; i++) await new Promise((ok) => setTimeout(ok, 50)); return { url: !!v.url, kept: ask() === v };
  }, kind);
  for (const [kind, what] of [['arm', '武器を持った体'], ['wear', '装備を着けた体']]) {
    await hole('mocchi|Mocchi'); const a = await one(kind); if (a.none) { must(false, `${what}: 控えを作る入口が見つからない`); continue; }
    must(!a.url && !a.kept, `${what}: 体が空の時、その絵を控えに残さない ${JSON.stringify(a)}`); await hole(''); const b = await one(kind); must(b.url && b.kept, `${what}: 次に描けたら、正しい絵ができて控えに入る ${JSON.stringify(b)}`);
  }
  // 2. 技の演出
  const play = async () => { await until('ally'); await calm(); const seen = ev(() => new Promise((ok) => { const r = { bout: 0, old: 0, art: 0 }, t0 = performance.now(), f = () => { const e = document.querySelector('.mhqs:not(.bqbout-still)'); if (e && e.querySelector('.shake')) { if (e.classList.contains('bqbout')) r.bout++; else if (e.hasAttribute('data-beat-quest-scene')) { r.old++; if ([...e.querySelectorAll('.hero img,img.hero,.foe img')].some((i) => i.complete && i.naturalWidth && getComputedStyle(i).visibility === 'visible')) r.art++; } } if (performance.now() - t0 < 6500) requestAnimationFrame(f); else ok(r); }; f(); }));
    await ev(async () => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); await beatQuestTurnDone({ judgments: { MARVELOUS: 36, MISS: 4 }, fullCombo: false, cleared: true, precise: 36, maxCombo: 36 }, { turn: true, techId: b.members[now.i].techs[0] }); }); return seen; };
  const r0 = await play(); if (!r0.bout) { console.log(`SKIP: この機械では、動く演出が出ない ${JSON.stringify(r0)}`); return; }
  await hole('images/monsters?/'); const r1 = await play(), n1 = await holes(); await hole('');
  must(n1 > 0 && !r1.bout && r1.old > 5 && r1.art > 5, `技の演出: 体が描くと空の時は、1枚絵の演出で出す ${JSON.stringify(r1)}(空にした回数 ${n1})`);
  const r2 = await play(); must(r2.bout > 5, `技の演出: 次の技からは、また動く演出になる ${JSON.stringify(r2)}`);
});

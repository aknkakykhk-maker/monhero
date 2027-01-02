#!/usr/bin/env node
// 山場の敵: 絵が1回届かない・遅い・届いたのに空、のどれでも、敵の体が消えないか(社長「敵の画像出てこないときもある」・2027-01-02)。先に node tools/build.js
//   動く人形(WebGL)は、体と光の2枚を重ねて描き、出ている間は元の1枚絵を隠す。前は、体だけが空でも「準備できた」として1枚絵を隠し、光だけの敵になった。
//   1枚絵の読み直しの間に人形だけ片づいて、「人形が出ている」印が残り、敵が丸ごと消える事もあった。
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, fresh }) => {
  const box = { wait: 0 }, BODY = /boss\/3\.webp/;
  await page.route(BODY, async (r) => { if (box.wait) await new Promise((ok) => setTimeout(ok, box.wait)); return r.continue(); });
  // 届いたのに空の形(iPhone でメモリが足りない時)。flat … 2D へ写すと空 / tex … WebGL へ送ると空。残りの回数だけ空にする
  await ev(() => { const H = window.__hole = { flat: 0, tex: 0 }, body = (i) => i instanceof HTMLImageElement && i.naturalWidth === 1000 && !i.isConnected;
    const d = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { if (H.flat > 0 && body(i) && this.canvas.width === 160) { H.flat--; return undefined; } return d.call(this, i, ...a); };
    const t = WebGLRenderingContext.prototype.texImage2D; WebGLRenderingContext.prototype.texImage2D = function (...a) { if (H.tex > 0 && body(a[5])) { H.tex--; return t.call(this, a[0], 0, a[2], 1, 1, 0, a[3], a[4], new Uint8Array(4)); } return t.apply(this, a); }; });
  // 1枚絵か人形の、どちらかが見えているか。live … 人形が出ている
  const look = () => ev(() => { const f = document.querySelector('.bqfl'); if (!f) return null; const b = f.querySelector('.body img.art'), p = f.querySelector('.puppet'), live = f.classList.contains('live'), g = f.querySelector('img.glow');
    return { live, still: !!b && b.complete && b.naturalWidth > 0 && getComputedStyle(b).visibility === 'visible', puppet: !!p && live, glow: !!g && getComputedStyle(g).visibility === 'visible', arrived: !!b && b.complete && b.naturalWidth > 0 }; });
  const meet = async () => { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(300); await fresh(5); await ev(() => BEAT_QUEST_STORE.update((x) => { const b = x.battle, n = beatQuestTurnStart({ party: x.party, boss: beatQuestStoryBossOf(3), tier: 2, equip: beatQuestEquipOf(x, true), progression: true, ch: 1 }); return { battle: { ...n, armed: true, run: { ...b.run, step: b.run.foes.length - 1, story: 3 } } }; })); await page.waitForSelector('.bqfl', { timeout: 20000 }); };
  const watch = async (ms) => { const out = [], t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await look(); if (v) out.push({ t: Date.now() - t0, ...v }); await page.waitForTimeout(60); } return out; };
  const hole = (o) => ev((o) => Object.assign(window.__hole, o), o);
  // 体の絵が遅い(控えに入る前の、いちばん初めに見る)
  box.wait = 2500; await meet(); const slow = await watch(4000); box.wait = 0; const before = slow.filter((v) => !v.arrived);
  must(before.length > 5 && before.every((v) => !v.glow && !v.live), `体の絵が遅い時、光だけが先に浮かない(届く前に ${before.length}回見た)`);
  // ふつうに届く時は、人形に替わる。替わらない機械(WebGL なし)では、見る物が無い
  await meet(); const ok = await page.waitForSelector('.bqfl.live', { timeout: 15000 }).then(() => true, () => false);
  if (!ok) { console.log('SKIP: この機械では、山場の敵の人形が出ない(WebGL なし)'); return; }
  for (const [k, what] of [['flat', '体の絵が空(2D へ写した時)'], ['tex', '体の絵が空(WebGL へ送った時)']]) {
    await hole({ flat: 0, tex: 0, [k]: 99 }); await meet(); const l = await watch(4500); must(l.length > 10 && l.every((v) => !v.live) && l[l.length - 1].still, `${what}: 人形にせず、元の1枚絵のまま戦う`);
    await hole({ flat: 0, tex: 0 }); must(await page.waitForSelector('.bqfl.live', { timeout: 15000 }).then(() => true, () => false), `${what}: 次に正しく描けたら、人形に替わる`);
  }
  // 人形が出た後に、1枚絵の方だけ読めなくなる(読み直しの間、人形は片づく)
  await meet(); await page.waitForSelector('.bqfl.live', { timeout: 15000 }); await ev(() => document.querySelector('.bqfl .body img.art').dispatchEvent(new Event('error'))); const lost = await watch(2500);
  must(lost.some((v) => !v.live) && lost.every((v) => v.live ? v.puppet : v.still || !v.arrived), '人形が出た後に1枚絵を読み直しても、敵が消えない');
});

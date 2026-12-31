// 撮影するページの中だけで、装備の見た目(39-beat-quest-wear.jsx)を入れる。撮る道具(beat-quest-wear-shots.js・beat-quest-wield-shots.js --wear)が使う。
//   await wear.load(page) … 部品を流し込む / await wear.dress(page, [['chest-mask', 'U'], …]) … 全員に同じ装備を着せる([] で外す)
'use strict';
const fs = require('node:fs'), path = require('node:path');
const FILE = path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-wear.jsx');
const parse = (s) => (!s || s === 'none' ? [] : s.split('+').map((v) => v.split(':')));
const load = async (page) => {
  await page.addScriptTag({ content: fs.readFileSync(FILE, 'utf8').replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true') });
  await page.evaluate(() => {
    window.__wearMs = [];
    // 選ぶ画面: 武器を持たせた体(回りに余白のある1枚)ができた所へ、後ろの布と前の装備をはさむ
    const plain = BEAT_QUEST_GRIP.onBody.bind(BEAT_QUEST_GRIP);
    BEAT_QUEST_GRIP.onBody = async (cv, arm, wim, iw, ih, z, x0, y0) => {
      const out = await plain(cv, arm, wim, iw, ih, z, x0, y0), W = window.__wear, t0 = performance.now();
      if (!W || !Object.hasOwn(BEAT_QUEST_WEAR_KIDS, arm.sp)) return out;
      const p = (out.width - cv.width) / 2, X = p + x0, Y = p * 2 + y0, base = await msxFxLoadImg(msaStandSrc(arm.sp));
      const L = beatQuestWearLayers(arm.sp, base, W.gear, W.ranks, { posed: beatQuestWieldCv(iw, ih, (g) => g.drawImage(out, -X / z, -Y / z, out.width / z, out.height / z)), k: Math.min(1, z), arms: beatQuestGripKid(arm.sp, arm.form).how === 'hand' ? [Math.PI - beatQuestGripPose(arm.sp, arm.form).a * Math.PI / 180, null] : null });
      if (!L) return out;
      const put = (g, im) => g.drawImage(im, X - L.m * z, Y - L.m * z, im.width / L.k * z, im.height / L.k * z);
      const v = beatQuestWieldCv(out.width, out.height, (g) => { g.imageSmoothingQuality = 'high'; put(g, L.back); g.drawImage(out, 0, 0); put(g, L.front); });
      window.__wearMs.push(['選ぶ画面', Math.round(performance.now() - t0)]); return v;
    };
    BEAT_QUEST_WEAR.of = () => window.__wear || null;
    const st0 = beatQuestWearStage; beatQuestWearStage = (...a) => { try { const t0 = performance.now(); st0(...a); window.__wearMs.push(['舞台', Math.round(performance.now() - t0)]); } catch (e) { console.log('装備の舞台のエラー ' + e.stack); } };
  });
};
const dress = (page, gear) => page.evaluate(async (gear) => {
  const pic = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; }, W = { gear: {}, ranks: {} };
  for (const [n, r] of gear) { W.gear[n] = await pic(`images/beat-quest-armor/${n}-${r}.webp`); W.ranks[n] = r; }
  window.__wear = gear.length ? W : null;
  beatQuestArtCache.clear(); beatQuestArtDone.clear(); BEAT_QUEST_BOUT_GEO.clear(); BEAT_QUEST_WIELD.stills.clear();
}, gear);
module.exports = { parse, load, dress };

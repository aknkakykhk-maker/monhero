// 育成の画面のモンスターが、いちばん上がった時の上の端を測る(monsuc-aid2-browser-check.js と monsuc-home-mon-fit-check.js が同じ物を使う)。ページの中で動かす
'use strict';
/* global document, getComputedStyle */
// メインの場面: 歩く(28秒で1周)× 跳ねる × しぐさ の、いちばん上がる時刻を全部当てて、絵の箱の上の端を測る(背の高い絵は箱いっぱいに出るので、箱で見れば全種類ぶん)
const homeTop = () => {
  const sc = document.querySelector('.v-scene.home'); const live = sc && sc.querySelector('.msx-roam .msxfx-live'); const act = live && live.querySelector('.msxfx-act'); if (!act) return null;
  const land = !!document.querySelector('.msx.land'); const cls0 = live.className; const act0 = act.className;
  const line = land ? sc.getBoundingClientRect().top + (parseFloat(getComputedStyle(sc).borderTopWidth) || 0)
    : Math.max(...[...document.querySelectorAll('.v-band .v-ga,.v-band .v-b3')].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 0).map((r) => r.bottom));
  let gap = 1e9; let by = '';
  for (const [name, py, a, at] of [['大きく跳ねる', 'msxfx-py-fast', '', 0], ['跳ねながら小さく跳ぶ', 'msxfx-py-fast', 'msxfx-a-hop', 0.5], ['喜んで跳ぶ', 'msxfx-py-hold', 'msxfx-a-jump', 0.4], ['驚く', 'msxfx-py-hold', 'msxfx-a-jolt', 0.4]]) {
    live.className = `${cls0.replace(/msxfx-py-\w+/g, '')} msxfx-pyoko ${py}`; act.className = `msxfx-act ${a}`; void act.offsetWidth;
    const an = document.getAnimations().filter((x) => x.effect && sc.contains(x.effect.target)); an.forEach((x) => x.pause());
    const T = (x) => x.effect.getComputedTiming().duration; const set = (re, k) => an.filter((x) => re.test(x.animationName || '')).forEach((x) => { x.currentTime = T(x) * k; });
    set(/^msxfx-bob/, 0.5); set(/^(msxfx|msxKh)(-hop|-jump|-jolt|Hop|Jump|Jolt)/, at);
    for (const p of [0.1, 0.89]) { set(/pyoko$/i, p); for (let i = 0; i < 112; i++) { set(/^msx-?(roam|KitRoam)/, i / 112); const v = act.getBoundingClientRect().top - line; if (v < gap) { gap = v; by = name; } } }
    an.forEach((x) => { try { x.play(); } catch (e) {} });
  }
  live.className = cls0; act.className = act0;
  return { gap: Math.round(gap), by, h: Math.round(live.offsetHeight) };
};
module.exports = { homeTop };

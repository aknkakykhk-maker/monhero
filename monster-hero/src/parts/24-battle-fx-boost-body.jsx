// ==================== 技の演出の強化: 体の技の型(試作・台帳 r1222-007) ====================
// 社長 2026-12-22「モンバトの技が全部属性チックになってるのが気になった」→ その子の動きを主役に。体の技には属性の絵を使わない。
//   踏み込み → 当たる瞬間の止め → 敵の凹みとのけぞり → ほこり → 元の場所へ。
//   ★canvas を使わない。画面にいる子と敵の絵そのものを transform で動かすだけなので、毎コマの計算も描き直しも要らない(染めた色・待機の動きの絵もそのまま)
//   ★動きは Web Animations。終われば元に戻り、途中で消しても跡が残らない
const battleFxBoostBody = (plan, { layer, ally, enemy, shadow, from, to }) => {
  const k = 1 / plan.rate, made = [], els = [], I = plan.hit, STOP = 90, T = plan.T;
  const run = (el, frames, o) => { if (!el || !el.animate) return; try { made.push(el.animate(frames, { fill: 'none', easing: 'linear', ...o, duration: o.duration * k, delay: (o.delay || 0) * k })); } catch (e) {} };
  const piece = (cell, x, y, w, frames, o) => {
    const d = document.createElement('i');
    d.style.cssText = `position:absolute;left:${x - w / 2}px;top:${y - w / 2}px;width:${w}px;height:${w}px;opacity:0;background:url("images/fx/battle/boost-body.webp") ${cell * 50}% 0/300% 100% no-repeat;will-change:transform,opacity`;
    layer.appendChild(d); els.push(d); run(d, frames, o);
  };
  const D = Math.hypot(to.x - from.x, to.y - from.y) || 1, ux = (to.x - from.x) / D, uy = (to.y - from.y) / D, reach = D - to.w * 0.3, dir = ux < -0.05 ? -1 : 1;
  const at = (d, s, r = 0, sy = s) => `translate(${ux * d}px,${uy * d}px) rotate(${r * dir}deg) scale(${s},${sy})`;
  // 使う子: 沈んで溜める → 一気に踏み込む → 当たりで止まる → はね返って戻る。total = 数字のあとの長さまで
  const len = Math.min(T - 60, I + STOP + 430), f = (t) => Math.min(1, t / len);
  run(ally, [
    { offset: 0, transform: at(0, 1), easing: 'cubic-bezier(.3,0,.3,1)' },
    { offset: f(I * 0.45), transform: at(-16, 1.12, -9, 0.92), easing: 'cubic-bezier(.7,0,.9,.4)' },
    { offset: f(I), transform: at(reach, 1.45, 12, 1.3), easing: 'linear' },
    { offset: f(I + STOP), transform: at(reach + 3, 1.5, 13, 1.26), easing: 'cubic-bezier(.2,.7,.4,1)' },
    { offset: f(I + STOP + 190), transform: at(reach * 0.45, 1.22, -8), easing: 'cubic-bezier(.4,0,.3,1)' },
    { offset: 1, transform: at(0, 1) }], { duration: len });
  // 敵: 当たった側から凹み、止めのあとで飛ばされて戻る
  const kx = ux * 1, ky = uy * 0.6, hit = [
    { offset: 0, transform: 'none' }, { offset: 0.03, transform: `translate(${kx * 6}px,${ky * 6}px) scale(1.2,.8)` },
    { offset: 0.16, transform: `translate(${kx * 9}px,${ky * 9}px) scale(1.24,.76)`, easing: 'cubic-bezier(.1,.8,.3,1)' },
    { offset: 0.36, transform: `translate(${kx * 34 + 8 * dir}px,${ky * 40}px) rotate(${11 * dir}deg) scale(.92,1.08)`, easing: 'cubic-bezier(.4,0,.4,1)' },
    { offset: 0.66, transform: `translate(${kx * -5}px,0) rotate(${-3 * dir}deg) scale(1.03,.97)` }, { offset: 1, transform: 'none' }];
  run(enemy, hit, { duration: Math.min(560, T - I - 40), delay: I });
  run(shadow, [{ opacity: 1 }, { opacity: 0.45, offset: 0.36 }, { opacity: 1 }], { duration: Math.min(560, T - I - 40), delay: I });
  // 足もとの蹴り出しのほこり・当たりの白い衝撃・敵の足もとのほこり
  piece(1, from.x - ux * 14, from.y + 20, 64, [{ opacity: 0.75, transform: 'scale(.4)' }, { opacity: 0, transform: `translate(${-ux * 26}px,-8px) scale(1.4)` }], { duration: 360, delay: I * 0.5, easing: 'ease-out' });
  const hx = to.x - ux * to.w * 0.16, hy = to.y - uy * to.w * 0.1;
  piece(0, hx, hy, to.w * 1.05, [{ opacity: 1, transform: 'rotate(8deg) scale(.45)' }, { opacity: 1, transform: 'rotate(12deg) scale(1.12)', offset: 0.35 }, { opacity: 0, transform: 'rotate(16deg) scale(1.28)' }], { duration: 230, delay: I - 8, easing: 'ease-out' });
  [-1, 1].forEach((s) => piece(s < 0 ? 1 : 2, to.x + s * 26, to.y + to.w * 0.36, 84, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 0.7, transform: `translate(${s * 14}px,-2px) scale(.9)`, offset: 0.2 }, { opacity: 0, transform: `translate(${s * 46}px,-16px) scale(1.35)` }], { duration: 520, delay: I + STOP * 0.7, easing: 'ease-out' }));
  return { stop() { made.forEach((a) => { try { a.cancel(); } catch (e) {} }); els.forEach((e) => e.remove()); } };
};

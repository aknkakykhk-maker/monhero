// 「横画面」ボタンで画面だけを回した時(端末は縦のまま)に、本当に横に持った時と同じ形にする共通の部品(社長 r1226-245)。
//
// 【何が起きていたか】回すのは CSS の transform なので、ブラウザから見た端末は縦のまま。そのため
//   ・@media の向き・高さ・幅(orientation / max-height / max-width)が、横用の決まりを選ばない
//   ・vh / vw が、見えている画面の縦横と入れ替わる
//   ・window.innerWidth / innerHeight と getBoundingClientRect が、見えている向きと違う座標を返す
// 【使い方】画面の <style> は ViewCss で囲む / 大きさは viewSize() / 場所は viewRectOf(el)。回していない時は、どれも今までと同じ
const viewTurned = () => typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
// 見えている向きの画面の大きさ
const viewSize = () => { const w = typeof window === 'undefined' ? 390 : window.innerWidth || 0, h = typeof window === 'undefined' ? 844 : window.innerHeight || 0; return viewTurned() ? { w: h, h: w } : { w, h }; };
// 見えている向きの場所(position:fixed や absolute で置く時の数字)
const viewRectOf = (el) => (viewTurned() && typeof RHYTHM_VIEW_ROTATION.rectOf === 'function' ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect());
// CSS の字を、回した画面用に読み替える(同じ字は1回だけ)
const VIEW_TURN_SWAP = Object.freeze({ landscape: 'portrait', portrait: 'landscape', width: 'height', height: 'width' });
const viewTurnedCss = (() => {
  const made = new Map();
  return (css) => {
    const have = made.get(css); if (have) return have;
    const out = css
      .replace(/@media([^{]*)\{/g, (_, q) => `@media${q.replace(/(orientation\s*:\s*)(landscape|portrait)/g, (__, a, b) => a + VIEW_TURN_SWAP[b]).replace(/\b((?:min-|max-)?)(width|height)(\s*:)/g, (__, a, b, c) => a + VIEW_TURN_SWAP[b] + c)}{`)
      .replace(/(^|[^\w.#-])(-?)(\d*\.?\d+)[dsl]?v([hw])\b/g, (_, a, minus, n, hw) => `${a}calc(${minus}${n} * var(--mh-v${hw}) / 100)`);
    if (made.size > 80) made.clear(); // 組み合わせは限られる。念のための上限
    made.set(css, out); return out;
  };
})();
const useViewTurned = () => {
  const [on, setOn] = React.useState(viewTurned);
  React.useEffect(() => {
    if (typeof RHYTHM_VIEW_ROTATION === 'undefined' || typeof RHYTHM_VIEW_ROTATION.subscribe !== 'function') return undefined;
    const off = RHYTHM_VIEW_ROTATION.subscribe(() => setOn(viewTurned())); setOn(viewTurned());
    return () => { if (typeof off === 'function') off(); };
  }, []);
  return on;
};
// 画面の中の <style>。回している間だけ、読み替えた CSS を入れる
const ViewCss = ({ children }) => { const turned = useViewTurned(), css = (Array.isArray(children) ? children : [children]).filter((x) => typeof x === 'string').join(''); return <style>{turned ? viewTurnedCss(css) : css}</style>; };

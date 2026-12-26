// ── ゲームらしいボタンの形(2026-12-05 台帳 r1205-038・社長「タップボタンとかの仕組みがいかにもAIって感じ」) ──
// 決まりは .claude/skills/ui-rules/SKILL.md §3、書き方は PARTS.md §10。見た目は index.html の .mhg-*。
// 角丸の四角 + グラデーション + 絵文字のボタン、「ON/OFF」の字の切り替え、「タップで詳しく ›」、記号だけの小ボタンを
// 置き換えるための部品。系統(共通・モンサク・助手ライフ)で替えるのは色(tone)だけで、形は同じ。
// ★ まだどの画面にも使っていない(本体の画面を置き換えるのは社長が手本を見てから)。

// 絵のアイコン。ゲームに絵がある物は src(images/success/items・monster-icons・助手の顔・施設の絵)を渡す。
// 絵が無い物だけ mark(どの画面でも同じ意味の「決まった記号」1つ)。大きさは 16 / 20 / 28 / 44 の4段
const GameIcon = ({ src, mark, size = 20, round = false }) => (
  <span aria-hidden="true" className={`mhg-ico${round ? ' round' : ''}`} style={{ '--ico': `${size}px` }}>
    {src ? <img src={src} alt="" draggable={false} /> : mark}
  </span>
);

// 板のボタン。tone: 'gold'(共通の主)/ 'orange'(モンサクの主)/ 'pink'(助手ライフの主)/ 'danger'(消す・戻せない)。
// thin を付けると副(薄い板)。gain は「上がる物」(字の後ろに注の大きさで添える。例「仲良し度+」)
const PlateButton = ({ tone = 'gold', thin = false, wide = false, icon = null, gain = '', className = '', children, ...rest }) => (
  <button type="button" {...rest} className={`mhg-plate${thin ? ' thin' : tone !== 'gold' ? ` ${tone}` : ''}${wide ? ' wide' : ''}${className ? ` ${className}` : ''}`}>
    {icon}
    <span>{children}</span>
    {gain ? <small className="mhg-gain">{gain}</small> : null}
  </button>
);

// 横に並べる板の段(2026-12-26 社長「ボタンふたつの位置とかサイズ違うのはわざと？」)。主と控えの幅・高さ・上下の端・字・角・厚みがそろい、色だけで見分ける。
//   控え(thin)が左・主が右。cols … 幅の割合(例 'minmax(0,1fr) minmax(0,1.3fr)'。渡さなければ同じ幅)
const PlateRow = ({ cols = '', className = '', style = null, children, ...rest }) => (
  <div {...rest} className={`mhg-row${className ? ` ${className}` : ''}`} style={{ ...(cols ? { gridTemplateColumns: cols } : null), ...style }}>{children}</div>
);

// ==================== 金具の板(2026-12-22 社長「ボタンがしょぼいままだね」) ====================
// モンヒロビートの一時停止・ビートダンジョンの画面・その確かめる窓のボタン。絵のファイルは足さず、枠を SVG で描いて伸び縮みさせる(border-image)。
//   主 … 金・角を大きく落とす・二重の線 / ふつう … 紫の鋼・四隅の鋲 / 危ない … 赤・角がえぐれた形 / 押せない … 平らな暗い板(厚み・鋲・線なし)
//   押すと面が影のぶん下がる(枠の絵を差し替えるだけ。大きさは変わらない)
// 使い方: 包む要素に className="mhgx"(ダンジョンの画面は .mhdg のまま)を付け、描く前に ensureGearPlateCss() を呼ぶ
const gearPlateSvg = ({ edge, a, b, under, line, stud, kind = 'normal', down = false, flat = false }) => {
  const W = 60, H = 60, T = flat ? 0 : 5, y = down ? T - 1 : 0, h = H - T, c = kind === 'main' ? 11 : 8;
  // 外形。danger は角が段になってえぐれる
  const shape = (i, top, ht) => { const l = i, r = W - i, t = top + i, m = top + ht - i, k = c - i * 0.6;
    return kind === 'danger' ? `M${l + k} ${t}H${r - k}V${t + k * 0.55}H${r}V${m - k * 0.55}H${r - k}V${m}H${l + k}V${m - k * 0.55}H${l}V${t + k * 0.55}H${l + k}Z`
      : `M${l + k} ${t}H${r - k}L${r} ${t + k}V${m - k}L${r - k} ${m}H${l + k}L${l} ${m - k}V${t + k}Z`; };
  const mid = y + h * 0.52, dots = [[13, 13], [W - 13, 13], [13, h - 13], [W - 13, h - 13]];
  const marks = kind === 'main' || kind === 'small' ? '' : flat ? '' : dots.map(([x, d]) => `<circle cx='${x}' cy='${d + y}' r='1.7' fill='${stud}'/><circle cx='${x}' cy='${d + y + 0.8}' r='1.7' fill='none' stroke='${under}' stroke-opacity='.55' stroke-width='.7'/>`).join('');
  const inner = kind === 'small' ? `<path d='${shape(4.5, y, h)}' fill='none' stroke='${line}' stroke-opacity='.45' stroke-width='1'/>` : kind === 'main' ? `<path d='${shape(6, y, h)}' fill='none' stroke='${line}' stroke-width='1'/>` : '';
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}'><defs><clipPath id='f'><path d='${shape(2, y, h)}'/></clipPath></defs>${flat ? '' : `<path d='${shape(0, T, h)}' fill='${under}'/>`}<path d='${shape(0, y, h)}' fill='${edge}'/><g clip-path='url(#f)'><rect width='${W}' height='${H}' fill='${b}'/><rect width='${W}' height='${mid}' fill='${a}'/>${flat || down ? '' : `<rect y='${y + 2}' width='${W}' height='2' fill='#fff' fill-opacity='.45'/>`}<rect y='${y + h - 4}' width='${W}' height='2' fill='${under}' fill-opacity='.35'/></g>${inner}${marks}</svg>`)}")`;
};
const GEAR_PLATE_TONES = Object.freeze({
  main: { kind: 'main', edge: '#fff3c2', a: '#ffd970', b: '#eeae3c', under: '#6a3d07', line: '#8a5510', stud: '#8a5510' },
  normal: { kind: 'normal', edge: '#b3a8f5', a: '#54479f', b: '#41358a', under: '#130c33', line: '#cfc7ff', stud: '#e4deff' },
  danger: { kind: 'danger', edge: '#ffc0b5', a: '#cf3b43', b: '#a32431', under: '#3c060c', line: '#ffd2ca', stud: '#ffd8d0' },
  off: { kind: 'normal', edge: '#36334f', a: '#211e36', b: '#211e36', under: '#0c0a18', line: '#5b5878', stud: '#5b5878', flat: true },
  on: { kind: 'small', edge: '#fde047', a: '#2a0f52', b: '#3b1670', under: '#130c33', line: '#fde047', stud: '#fde047', down: true },
});
// 刻んだ印(1色。字の色で塗る)
const GEAR_PLATE_MARKS = Object.freeze({
  play: "<path d='M6 3.5v17l14-8.500z'/>",
  again: "<path d='M12 4a8 8 0 1 0 8 8h-3a5 5 0 1 1-5-5v3l6-4.500L12 1z'/>",
  leave: "<path d='M4 3h9v4h-3V6H7v12h3v-1h3v4H4zM14 7l6 5-6 5v-3.500H9v-3h5z'/>",
  hammer: "<path d='M3 5h11l4 3v3h-5v10H9V11H3z'/>",
  split: "<path d='M11 2L4 8v8l5 5 1.500-6L8 11zM13.500 2L12 11l2.500 3-1.500 8 7-6V8z'/>",
  shield: "<path d='M12 2l8 3v6c0 5-3.500 9-8 11-4.500-2-8-6-8-11V5z'/>",
  turn: "<path d='M2 8.500L8 3v3.500h13v4H8V14zM22 15.500L16 21v-3.500H3v-4h13V10z'/>",
});
const gearPlateMark = (id) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>${GEAR_PLATE_MARKS[id]}</svg>`)}")`;
const gearPlateCss = () => {
  const T = GEAR_PLATE_TONES, S = ':is(.mhgx,.mhdg)', img = (o) => gearPlateSvg(o);
  const all = ['.mhg-plate', '[data-rhythm-pause-actions]>button', '.mhdg-back', '.mhdg-seg>button', '[data-rhythm-orientation-toggle]'];
  const sel = (list, tail = '') => list.map((x) => `${S} ${x}${tail}`).join(',');
  const main = ['.mhg-plate:not(.thin)', '[data-rhythm-pause-actions]>[data-rhythm-pause-resume]'], danger = ['[data-rhythm-pause-actions]>[data-rhythm-pause-exit]', '.mhg-plate.danger'], on = ['.mhdg-seg>button.on'], small = ['.mhdg-seg>button', '.mhdg-back', '[data-rhythm-orientation-toggle]'];
  const mark = (q, id) => `${S} ${q}::before{-webkit-mask-image:${gearPlateMark(id)};mask-image:${gearPlateMark(id)}}`;
  const marked = ['[data-rhythm-pause-actions]>button', '[data-rhythm-dungeon-salvage]', '[data-rhythm-dungeon-forge]', '[data-rhythm-dungeon-wear]', '[data-rhythm-orientation-toggle]'];
  return `
${sel(all)}{position:relative;box-sizing:border-box;border:0 solid transparent!important;border-radius:0!important;border-image:${img(T.normal)} 20 20 23 20 fill/20px 20px 23px 20px stretch!important;background:none!important;box-shadow:none!important;transform:none!important;color:#fff!important;margin:0;min-height:48px;font-weight:900;text-shadow:0 1px 0 rgba(19,12,51,.9);opacity:1}
${sel(all)}{border-width:0 0 5px!important;transition:none}
${sel(all, ':enabled:active')}{border-width:4px 0 1px!important;border-image-source:${img({ ...T.normal, down: true })}!important}
${sel(small)}{border-image-source:${img({ ...T.normal, kind: 'small' })}!important}
${sel(small, ':enabled:active')}{border-image-source:${img({ ...T.normal, kind: 'small', down: true })}!important}
${sel(main)}{border-image-source:${img(T.main)}!important;color:#2b1704!important;text-shadow:0 1px 0 rgba(255,243,194,.7);min-height:54px}
${sel(main, ':enabled:active')}{border-image-source:${img({ ...T.main, down: true })}!important}
${sel(danger)}{border-image-source:${img(T.danger)}!important;color:#fff!important;text-shadow:0 1px 0 rgba(60,6,12,.9)}
${sel(danger, ':enabled:active')}{border-image-source:${img({ ...T.danger, down: true })}!important}
${sel(on)},${sel(on, ':enabled:active')}{border-width:4px 0 1px!important;border-image-source:${img(T.on)}!important;color:#fde047!important}
${sel(all, ':disabled')}{border-width:0!important;border-image-source:${img(T.off)}!important;color:#8f8bab!important;text-shadow:none}
${S} .mhg-plate::before{content:none}
${sel(marked, '::before')}{content:"";position:static;display:block;flex:0 0 auto;width:18px;height:18px;border-radius:0;background:currentColor;opacity:1;-webkit-mask:center/contain no-repeat;mask:center/contain no-repeat}
${mark('[data-rhythm-pause-actions]>[data-rhythm-pause-resume]', 'play')}
${mark('[data-rhythm-pause-actions]>[data-rhythm-pause-restart]', 'again')}
${mark('[data-rhythm-pause-actions]>[data-rhythm-pause-hell]', 'again')}
${mark('[data-rhythm-pause-actions]>[data-rhythm-pause-exit]', 'leave')}
${mark('[data-rhythm-dungeon-salvage]', 'split')}
${mark('[data-rhythm-dungeon-forge]', 'hammer')}
${mark('[data-rhythm-dungeon-wear]', 'shield')}
${mark('[data-rhythm-orientation-toggle]', 'turn')}
${S} [data-rhythm-orientation-toggle]{display:flex;flex-direction:column;gap:3px;min-width:48px;min-height:48px;padding:2px 6px 0}
${S} [data-rhythm-orientation-toggle]::before{width:15px;height:15px}
${S} .mhdg-back{padding:0 12px;min-height:46px}
${S} .mhdg-seg>button b{color:inherit}
${S} [data-rhythm-pause-actions]>button{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:0 16px;font-size:16px;white-space:nowrap}
${S} .mhg-plate:not(.thin){padding-left:16px;padding-right:16px}
${S} [data-rhythm-pause-actions]>[data-rhythm-pause-resume]{font-size:20px;min-height:60px!important}
${S} [data-rhythm-pause-actions]>[data-rhythm-pause-resume]::before{width:20px;height:20px}
@media(forced-colors:active){${sel(all)}{outline:1px solid ButtonText;outline-offset:-2px}}
`;
};
const ensureGearPlateCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-gear-plate-css')) return;
    const el = document.createElement('style'); el.id = 'mh-gear-plate-css'; el.textContent = gearPlateCss(); document.head.appendChild(el);
  } catch (_) { /* 入れられなくても、ふつうの板のまま押せる */ }
};

// 判子の切り替え。切 = 押す場所の丸い跡だけ / 入 = 赤い判子(mark。2字まで)が押される。「ON」の字は書かない。
// sub は札の2行目(条件・残り回数など。注の大きさ・1行)
const StampToggle = ({ on, onChange, label, sub = '', mark = '済', icon = null, disabled = false, ...rest }) => (
  <button type="button" {...rest} className="mhg-tag stamp" aria-pressed={!!on} disabled={disabled} onClick={() => onChange && onChange(!on)}>
    {icon}
    <span className="mhg-tag-text"><b>{label}</b>{sub ? <small>{sub}</small> : null}</span>
    <span className="mhg-stamp-slot" aria-hidden="true"><span className="mhg-stamp-ink">{mark}</span></span>
  </button>
);

// ランプの切り替え。切 = 暗い玉 / 入 = 玉が灯り、札が押し込まれたままになる。設定のような「入れっぱなし」の物に
const LampToggle = ({ on, onChange, label, sub = '', icon = null, disabled = false, ...rest }) => (
  <button type="button" {...rest} className="mhg-tag lamp" aria-pressed={!!on} disabled={disabled} onClick={() => onChange && onChange(!on)}>
    <span className="mhg-lamp-dot" aria-hidden="true" />
    {icon}
    <span className="mhg-tag-text"><b>{label}</b>{sub ? <small>{sub}</small> : null}</span>
  </button>
);

// 表返る札。切 = 裏(暗い面)/ 入 = 表(色の面)。back・front はそれぞれの面の中身(字は短く1行)
const FlipTag = ({ on, onChange, back, front, tone = 'orange', disabled = false, style, ...rest }) => (
  <button type="button" {...rest} className={`mhg-flip ${tone}`} style={style} aria-pressed={!!on} disabled={disabled} onClick={() => onChange && onChange(!on)}>
    <span className="mhg-flip-in">
      <span className="mhg-flip-face back" aria-hidden={!!on}>{back}</span>
      <span className="mhg-flip-face front" aria-hidden={!on}>{front}</span>
    </span>
  </button>
);

// 押せる札・吹き出し。札そのものがボタン。「タップで詳しく」「押すと詳細」の字を書かず、右下の角の印と下の影で分からせる。
// className に札の見た目(系統の札のクラス)を渡す。markColor は角の印の色(助手の吹き出しは差し色)
const TapCard = ({ className = '', markColor = '', style, children, ...rest }) => (
  <button type="button" {...rest} className={`mhg-tap${className ? ` ${className}` : ''}`} style={{ ...(markColor ? { '--tap-mark': markColor } : {}), ...(style || {}) }}>
    {children}
  </button>
);

// 小ボタン。記号だけにしない: 絵(か決まった記号)+ 何のボタンか分かる最小の字(2〜4字)
const ChipButton = ({ icon = null, className = '', children, ...rest }) => (
  <button type="button" {...rest} className={`mhg-chip${className ? ` ${className}` : ''}`}>
    {icon}
    <span>{children}</span>
  </button>
);

// 2〜3択の切り替え。選んだ側が押し込まれた形。items: [{ id, label, attrs? }](attrs はそのボタンに付ける data-* など)
const SegSwitch = ({ items, value, onChange, style, ...rest }) => (
  <div {...rest} className="mhg-seg" style={style} role="group">
    {(Array.isArray(items) ? items : []).map(it => (
      <button key={it.id} type="button" {...(it.attrs || {})} aria-pressed={it.id === value} onClick={() => onChange && onChange(it.id)}>{it.label}</button>
    ))}
  </div>
);

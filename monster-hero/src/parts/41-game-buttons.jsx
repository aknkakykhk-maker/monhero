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

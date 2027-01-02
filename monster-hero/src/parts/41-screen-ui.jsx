// ==================== 画面の共通ガワ(管理系の画面はすべてこれを使う) ====================
//
// 管理系の画面(設定・ミッション・ギフト・アイテム・マーケット・プロフィール・図鑑・
// マスモン一覧・神殿・強化・合体・M/B管理)は「必要になったら1つずつ足す」で増えてきたため、
// **同じ役目のものが画面ごとに違う値で書かれていた**(2026-09-18・ユーザー依頼
// 「レイアウト、UIを見直して もっと見た目が良くて使いやすくしたい」)。
//
// 実際に数えたときの散らかり方:
//   ・画面の名前(h2)が 30通り以上(text-sm / text-base / text-lg / text-xl / text-2xl、
//     italic の有無、uppercase tracking-widest の有無、色)
//   ・戻る矢印が 3系統(p-3 active:scale-90 / active:scale-90 なし / min-h-[44px] px-2)、
//     アイコンの大きさも 18 と 20 が混在、aria-label はあったり無かったり
//   ・角丸がプロフィール1画面の中だけで 5種類(lg / xl / 2xl / 3xl / full)
//   ・0件のときの表示が「無い」「素の1行」「絵文字つき」の3通り。しかも .empty-state と
//     .big はCSSがどこにも無く(index.html・tailwind.css とも0件)、効いていたのは
//     インラインstyleだけだった
//   ・7px・8px の字が合体の確認画面だけで 20か所。実機では読めない
//
// デバッグ画面は同じ指摘(2026-09-17「その場しのぎの作りになってる」)を受けて
// 31-debug-ui.jsx で頭をそろえてある。本編の画面にも同じものを用意する。
//
// 【置き場所】
// 40(画面ライフサイクル)と 50(エラー境界)のあいだ。51 以降のすべての画面部品と
// 60-app.jsx の両方から見える。
//
// 【safe-area を画面側で足さないこと】
// index.html:134 の body が padding-top/bottom: env(safe-area-inset-*) を持っている。
// 画面の根でさらに calc(1rem + env(safe-area-inset-top)) を足すと切り欠きぶんを二重に取り、
// ノッチ端末だけ上下の余白が大きくなる(しかも足している画面と足していない画面があり、
// 画面を移るたびに中身の始まる位置が動いていた)。根は SCREEN_SHELL_CLASS だけを使う。
//
// 【横画面(2カラム)を壊さないこと】
// index.html:158 の横画面レイアウトは [data-mh-screen]:has(> .mh-scroll) を見て
// 「根の直下の子」を左右へ振り分ける。だから ScreenHead は **根の直下に置かれる1つの要素**
// を返す(ここをラッパーで包むと、見出しも一覧も左カラムへ入って一覧が潰れる)。

// 画面の根。管理系の画面はすべてこれを使う。
//   <div data-mh-screen className={SCREEN_SHELL_CLASS}>
// data-mh-screen は横画面の組み替えの目印なので、一覧を持つ画面では必ず付ける。
// HOME の上に、透けない全画面(モンヒロサクセス・助手ライフ)を重ねている間、裏に隠れた HOME の動きを止めておく(2027-01-03)。
//   見えない小さい印が1つ動くだけで、上の画面が止まっていても、画面全体を毎秒60回描き直していた。閉じると続きから動く(止める決まりは 70-bootstrap.jsx の data-mh-home-covered)
const homeCover = { n: 0 };
const useHomeCovered = (on = true) => React.useLayoutEffect(() => {
  if (!on) return undefined;
  const root = document.documentElement; homeCover.n += 1; root.setAttribute('data-mh-home-covered', '');
  return () => { homeCover.n -= 1; if (homeCover.n <= 0) { homeCover.n = 0; root.removeAttribute('data-mh-home-covered'); } };
}, [!!on]);
const SCREEN_SHELL_CLASS = 'mh-screen-shell flex-1 flex flex-col h-full min-h-0 p-4';

// 画面の中に置くパネル(囲み)の型。角丸・枠線・背景はここだけで決める。
//   SCREEN_PANEL_CLASS      … ふつうの囲み
//   SCREEN_PANEL_FLAT_CLASS … 中に並べるもの用(背景を一段落とす)
const SCREEN_PANEL_CLASS = 'mh-panel rounded-2xl border border-white/10 bg-slate-900/70 p-3';
const SCREEN_PANEL_FLAT_CLASS = 'mh-panel-flat rounded-xl border border-white/10 bg-black/30 px-3 py-2';

// 一覧(スクロールする場所)の型。flex-1 min-h-0 が無いと、flex の子は中身なりに伸びて
// スクロールが起きず、下が切れる(神殿の4つの一覧で実際に起きていた)。
const SCREEN_LIST_CLASS = 'flex-1 min-h-0 overflow-y-auto mh-scroll';

// 画面のいちばん下に置く決定ボタンの帯。一覧の内側へ sticky で入れると、
// その下にある中身をスクロール中ずっと覆ってしまう(強化画面で起きていた)。
const SCREEN_FOOTER_CLASS = 'mh-screen-footer shrink-0 mt-2 border-t border-white/10 pt-2';

// 一覧と決定の帯をひとまとめにする箱(2026-11-21 r1119-066①)。根の直下に置き、中に一覧(SCREEN_LIST_CLASS)と
// 決定の帯(SCREEN_FOOTER_CLASS)を入れる。この箱も .mh-scroll なので、横の低い画面では右の列(全高)に入り、
// 「決定」は右の列の一覧の下にいつも見える。左の列(見出し・助手・タブ)が高い画面で、根の直下に置いた決定の帯が
// 画面の外へ出ていた(モンスター編成)。縦では今までどおり一覧が伸びて、帯が下に来る
const SCREEN_LIST_PANE_CLASS = 'mh-scroll mh-scroll-pane flex-1 min-h-0 flex flex-col';

// 画面の頭。「← / 画面の名前 / (補足) / 右の付け足し」の順で、どの画面も同じ形にする。
//   title    … 画面の名前(日本語)
//   icon     … 名前の前に置く絵(省略可)
//   accent   … 名前の色のクラス(画面ごとの識別色。既定は白)
//   note     … 名前の下の小さな補足(省略可)
//   onBack   … 戻るときにすること(画面は自分の戻り先を知らない)
//   backLabel… 戻るボタンの言葉。そのまま画面に出る(「○○へ戻る」の形で、どこへ戻るのかを書く)
//   right    … 右端へ置くもの(件数・所持数など。省略可)
//   accentStyle … 名前の色を style で渡すとき(モードごとの色など、クラスで書けない色)
//   compact  … 中身が詰まっている画面(バトルの入口など)用。下の余白を詰める
//   wrapTitle… 名前が長い画面用。1行に収まらないときは切らずに折り返す(横画面の左の列は幅が狭い)
// ★戻るは高さ44px(p-3 + 20px)を確保し、押した手応え(active:scale-90)を必ず付ける。
//   「反応する戻る」と「反応しない戻る」が混ざっていると、押せていないように見える。
// ★出口は「← ＋言葉」で画面に出す(戻る系ボタン統一・2026-11-18 社長決定)。矢印だけだと
//   行き先が押すまで分からないので、backLabel をそのまま文字でも出す。
const ScreenHead = ({ title, icon = null, accent = 'text-white', accentStyle = null, note = '', onBack = null, backLabel = '戻る', right = null, disabled = false, compact = false, wrapTitle = false }) => (
  <header className={`mh-screen-head ${compact ? 'mb-1 pb-1' : 'mb-3 pb-2'} flex shrink-0 items-center gap-1.5 border-b border-white/10`}>
    {onBack && (
      <button type="button" aria-label={backLabel} onClick={onBack} disabled={disabled}
        className="mh-button mh-button-secondary -ml-1 flex shrink-0 items-center gap-0.5 p-3 text-slate-400 active:scale-90 disabled:opacity-30">
        <ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black">{backLabel}</span>
      </button>
    )}
    <div className="min-w-0 flex-1">
      {/* 折り返す見出しは言葉の切れ目で折る(「マスモン一覧(モンヒロ／ビート)」と名前の途中で折れていた・2026-10-26) */}
      <h2 className={`flex items-center gap-1.5 ${wrapTitle ? 'break-words' : 'truncate'} text-xl font-black italic leading-tight ${accent}`} style={accentStyle || undefined}>{icon}{typeof title === 'string' ? <span data-screen-title className={`min-w-0 ${wrapTitle ? '' : 'truncate'}`} style={wrapTitle ? JA_WRAP_STYLE : undefined}>{jaWrap(title)}</span> : title}</h2>
      {/* 注記は文字のときだけ言葉の切れ目で折る(2026-10-24。M/B管理「アシストカードは／ここ」と2字だけ落ちていた) */}
      {note && <p className="mh-screen-note mt-0.5 text-[10px] font-bold leading-snug text-slate-400" style={typeof note === 'string' ? JA_LABEL_STYLE : undefined}>{typeof note === 'string' ? jaWrap(note) : note}</p>}
    </div>
    {right && <div className="shrink-0">{right}</div>}
  </header>
);

// 画面の説明文(見出しの下に1〜2行)。各画面が同じ指定を手で書き写していたのでまとめる。
// 補足は 10px より小さくしない(8px は実機では模様にしか見えない)。
// 文字だけのときは言葉の切れ目で折る(M/B管理「編成画面で選／ぶと」と言葉の途中で折れていた・API 総点検③ r1119-118)
const ScreenLead = ({ children }) => (
  <p className="mh-screen-note mb-2 shrink-0 px-0.5 text-[10px] font-bold leading-relaxed text-slate-400" style={typeof children === 'string' ? JA_LABEL_STYLE : undefined}>{typeof children === 'string' ? jaWrap(children) : children}</p>
);

// 0件のときの表示。「無い」「素の1行」「絵文字つき」の3通りあったのを1つにする。
//   emoji … 40px で出す絵文字
//   lines … 1行目は濃く(なぜ空なのか)、2行目以降は薄く(どうすれば埋まるのか)
//   action… 下に置くボタン(省略可)
// ★「まだ無い」で終わらせず、**次にどうすればよいか**を必ず2行目に書く。
const ScreenEmpty = ({ emoji = '📭', lines = [], action = null }) => (
  <div className="mx-auto flex w-full max-w-xs flex-col items-center justify-center gap-1.5 px-4 py-12 text-center">
    <span aria-hidden="true" className="leading-none" style={{fontSize:'40px'}}>{emoji}</span>
    {/* 1行に収まる文は真ん中、2行以上に折れる文は左そろえ(中央そろえのまま折れて2行目の頭がずれていた・API 総点検③ r1119-118)。
        中身を inline-block にすると、1行のときは文の幅に縮んで真ん中に置かれ、折れたときだけ左そろえに見える */}
    {(Array.isArray(lines) ? lines : [lines]).filter(Boolean).map((line, index) => (
      <p key={index} className={index === 0
        ? 'text-[12px] font-black leading-relaxed text-slate-300'
        : 'text-[10px] font-bold leading-relaxed text-slate-500'}><span className="inline-block max-w-full text-left align-top">{line}</span></p>
    ))}
    {action && <div className="mt-2 w-full">{action}</div>}
  </div>
);

// タブの並び。数・文字の大きさ・すき間・押した手応えが画面ごとに違っていたのでまとめる。
//   items  … [{ id, label, color, badge }]。color は識別色。省略時は共通の金色と濃い文字。
//   value  … いま選ばれている id
//   onChange … 押されたら呼ぶ
// ★列の数は style で渡す。`grid-cols-${n}` のような組み立てたクラス名は
//   静的CSS(tailwind.css)に入らないので効かない(UIルール「動的クラスだけに依存しない」)。
// ★選ばれている側の背景も style で直に持たせる。同じ理由。
const SCREEN_TAB_ACTIVE_FALLBACK = 'var(--mh-gold, #e8bc62)';
// 6つ以上は2段に並べる(2026-10-04・ユーザー指摘「文字列が悪い」。7つを1段に並べると「アシス／ト」「アイコ／ン」と
// タブの文字が途中で割れていた)。4つまでは今までどおり1段、5つも1段のまま。
const tabColumnCount = (count) => (count > 5 ? Math.ceil(count / 2) : Math.max(1, count));
const ScreenTabs = ({ items = [], value, onChange, className = '' }) => (
  <div role="tablist" className={`mb-2 grid shrink-0 gap-2 ${className}`}
    style={{gridTemplateColumns:`repeat(${tabColumnCount(items.length)},minmax(0,1fr))`}}>
    {items.map(tab => {
      const on = tab.id === value;
      return (
        <button key={tab.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(tab.id)}
          className={`mh-tab relative min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`}
          style={on ? {background: tab.color || SCREEN_TAB_ACTIVE_FALLBACK, color: tab.color ? undefined : 'var(--mh-on-gold, #211a0c)'} : undefined}>
          {tab.label}
          {tab.badge > 0 && typeof tabCountBadge === 'function' ? tabCountBadge(tab.badge) : null}
        </button>
      );
    })}
  </div>
);

// 強化・超越強化・オート強化の切り替え(2026-10-05)。3つの画面がそれぞれ同じタブの行を手書きしていて、
// 選ばれている側の表し方(aria-current)・文字の色・枠がそろっていなかったので1つにする。
//   current … 'normal' / 'transcend' / 'auto'。いまの画面のタブは押しても何もしない
//   autoOn  … オート強化がONの個体なら、タブに小さな緑の点を付ける
// ★data-transcend-enhance-tabs は検査(masu/transcendence-check.js)が目印にしているので残す。
//   タブの文字は「通常強化」「超越強化」「オート強化」だけにする(検査が文字で押す)
const ENHANCE_MODE_TABS = Object.freeze([
  { id:'normal', label:'通常強化', color:'#f59e0b', idle:'text-amber-200' },
  { id:'transcend', label:'超越強化', color:'#0ea5e9', idle:'text-sky-200' },
  { id:'auto', label:'オート強化', color:'#84cc16', idle:'text-lime-200' },
]);
const EnhanceModeTabs = ({ current, onNormal, onTranscend, onAuto, autoOn = false }) => {
  const handlers = { normal:onNormal, transcend:onTranscend, auto:onAuto };
  return (
    <div data-transcend-enhance-tabs role="tablist" className="shrink-0 w-full max-w-md mx-auto mb-2 grid grid-cols-3 gap-2">
      {ENHANCE_MODE_TABS.map(tab => {
        const on = tab.id === current;
        return (
          <button key={tab.id} type="button" role="tab" aria-selected={on} onClick={on ? undefined : handlers[tab.id]}
            className={`mh-tab min-h-[44px] rounded-xl px-1 text-[11px] font-black leading-tight flex items-center justify-center gap-1 ${on ? '' : `border border-white/10 bg-slate-900 active:scale-95 ${tab.idle}`}`}
            style={on ? { background:tab.color, color:'#0f172a' } : undefined}>
            {tab.label}{tab.id === 'auto' && autoOn && <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-lime-400"/>}
          </button>
        );
      })}
    </div>
  );
};

// 「必要な量 / 持っている量 / 足りないときの一文」の3行(2026-10-05)。神殿の転生・超越で同じ3行が
// 手書きされ、「所持ダイヤ」「所持数」のように呼び名もそろっていなかったのでまとめる。
//   needLabel / haveLabel / shortLabel … 画面に出す言葉(「必要ダイヤ」「所持ダイヤ」「ダイヤが足りません」)
//   icon … 必要量の前に付ける絵。okClass … 足りているときの必要量の色
//   note … 必要量の下へ添える計算式など(省略可)
const CostRow = ({ needLabel, haveLabel, shortLabel, need, have, icon = null, okClass = 'text-amber-300', note = null }) => {
  const needCount = Math.max(0, Number(need) || 0), haveCount = Math.max(0, Number(have) || 0);
  return (<>
    <div className="flex justify-between text-[10px] font-bold"><span className="text-slate-400">{needLabel}</span><span className={`font-black flex items-center gap-1 ${haveCount >= needCount ? okClass : 'text-red-400'}`}>{icon}{needCount.toLocaleString()}</span></div>
    {note}
    <div className="flex justify-between text-[10px] font-bold"><span className="text-slate-400">{haveLabel}</span><span className="text-slate-300 font-black">{haveCount.toLocaleString()}</span></div>
    {haveCount < needCount && <div className="text-[10px] text-red-400 font-black">{shortLabel}（あと {(needCount - haveCount).toLocaleString()}）</div>}
  </>);
};

// 画面の中の小見出し(節の名前)。60-app.jsx の renderDetailSectionLabel と同じ形を、
// 画面部品からも使えるようにしたもの。
const ScreenSectionLabel = ({ children, note = '' }) => (
  <div className="flex items-baseline gap-2 px-0.5 pt-1">
    <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{children}</span>
    {note && <span className="truncate text-[9px] font-bold text-slate-500">{note}</span>}
  </div>
);

// ==================== 窓(モーダル)の共通部品 ====================
// 2026-10-01 ユーザー指示「各画面で同じような作りだけどそうじゃないとか統一性とか管理上の問題とかないか調べて改良して」。
// 窓は画面ごとに手書きされていて、閉じるボタンが「閉じる/とじる/やめる/戻る」、数の選び方が6通り、
// 確認はブラウザ標準の確認ダイアログ(window.confirm)と専用の窓が混ざっていた。
// マーケットで作った形(2026-09-28)をここへ移し、どの画面からも同じ部品で出す。
//   ModalFrame       … 窓の枠。safe-area を取り、外側を押すと閉じる(保存中など閉じてよくないときは onClose を渡さない)
//   ModalCloseButton … 閉じる/キャンセルのボタン。文言は「閉じる」「キャンセル」の2つだけにそろえる
//   QuantityStepper  … 数を選ぶ -10/-1/数(直接打ち込める)/+1/+10 と MAX
//   ConfirmSheet     … 「本当に〜しますか」の確認。本体の askConfirm から出す
// ★窓の重なり順(z-index)は MODAL_Z の段から選ぶ。値をその場で書かない
const MODAL_Z = Object.freeze({ dialog:42000, confirm:43000 });
// body へ直に出す窓の出し先。ふだんは body。モンヒロビートの「🔄 横」で絵を回しているときは、回した器の中へ出す
//   (body のままだと、その窓だけ回らず字が横倒しになる。--mh-vh も器の中でしか効かない)。2026-11-07 レフェリーくん
//   検査: tools/ui/rotation-height-check.js
const rotationAwarePortalTarget = () => {
  if (typeof document === 'undefined') return null;
  const rotated = typeof RHYTHM_VIEW_ROTATION === 'object' && !!RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.active === 'function' && RHYTHM_VIEW_ROTATION.active();
  return (rotated && document.querySelector('[data-mh-view-rotation="true"]')) || document.body;
};
// 新しい見た目(印が入のとき)を当てる窓の印。モンサクは木のまま(2026-12-22 社長)なので、モンサクを開いている間の窓には付けない
const refreshWindowClass = () => (homeRefreshOn() && typeof document !== 'undefined' && !document.querySelector('[data-monhero-success]') ? ' rf' : '');
// 画面より高い窓でも上が切れないよう、真ん中寄せは箱の my-auto でする(items-center だと、はみ出した上の分へ送れない・2026-12-26)
const ModalFrame = ({ label, border='border-amber-400/70', onClose, children, narrow=false, zIndex=MODAL_Z.dialog }) => (
  <div onClick={onClose||undefined} className={`mh-mframe${refreshWindowClass()} fixed inset-0 flex items-start justify-center overflow-y-auto px-4`} style={{position:'fixed',inset:0,paddingTop:'max(16px, env(safe-area-inset-top))',paddingBottom:'max(16px, env(safe-area-inset-bottom))',backgroundColor:'rgba(2,6,23,0.94)',zIndex}} role="dialog" aria-modal="true" aria-label={label}>
    <div onClick={e=>e.stopPropagation()} className={`my-auto w-full ${narrow?'max-w-[280px]':'max-w-sm'} rounded-3xl border-2 ${border} bg-slate-950 p-4 shadow-2xl`}>{children}</div>
  </div>
);
// 2026-12-06 束1(r1206-004): 全部の窓の「閉じる・キャンセル」を副の薄い板(PlateButton thin)にそろえた
const ModalCloseButton = ({ onClick, label='閉じる', disabled=false }) => (
  <PlateButton thin wide disabled={disabled} onClick={onClick} data-mh-back style={{ minHeight: 48 }}>{label}</PlateButton>
);

// ==================== 窓の3段の型(ModalSheet)・2026-11-19 r1119-013 ⑥窓と戻るの土台 ====================
// 点検(UI/UX C-1・A-0・B-1・B-2・U-12)で、窓が画面ごとに違う作りのため次が起きていた:
//   ・中身ごと送る作り(ModalFrame・.mh-title-dialog)なので、横・小さい横で「閉じる/決める」が画面の外(U-12・B-2)
//   ・本文の箱の中に fixed で出した窓は、その箱の重なり順に閉じこめられ、上の帯や下のタブが窓の上に出て押せる(A-0)
//   ・閉じるがメニューの1行の形(.mh-dialog-choice)で、項目の1つに見える(B-1)
// 参考(LINE MF の「大会参加確認」「アイテム詳細」docs/reference/line-mf/taikai-entry-2026-11-13/)の窓の形にそろえる:
//   見出しの帯(真ん中に題)/ 中身(ここだけ送る)/ 足(下の中央に丸いボタン。「とじる」1つ、または「キャンセル/はい」)
//   ・足はいつも見える(中身が長くても窓の外へ出ない)。窓は画面の高さを超えない
//   ・body(回転中のモンヒロビートは回した器)へ出すので、どの箱の中から開いても裏の物の上に出る
//   ・低い画面(横・小さい横)は、窓を画面の高さいっぱいまで使う。いちばん低い所(〜340px)は全画面のシート
//   ・幕(窓の外)を押すと閉じる。保存中など閉じてはいけない間は onClose を渡さない
//   title    … 見出しの帯の題(省略すると帯を出さない)
//   onClose  … 閉じる。footer を渡さないと、足に「閉じる」(closeLabel)を1つ出す
//   footer   … 足に並べるボタン(ModalSheetButton)。取り消しのボタンには back を付ける(ブラウザの戻るがそれを押す)
//   size     … '' / 'wide'(横に広い中身)/ 'narrow'(確かめるだけの小さい窓)/ 'fit'(短い確かめ。低い画面でも中身の高さのまま)
//   stone    … 'violet' = 紫の石(モンヒロビートの窓)。渡さなければ、いまの画面の石
//   place    … 'bottom' = 画面の下に寄せる(助手の案内の窓)
//   rim      … 枠の色(CSS の色)。その画面の識別色を使うとき
//   dataProps… 窓の根に付ける data-* (検査の目印)/ boxProps … 窓の箱に付ける data-*
// ★閉じる手段は1つにする(M-7「✕ と ← 戻る の2つ」)。見出しの右上の ✕ は出さない
// 下の max-width の2段は「🔄横」で絵を回したとき用(回した画面の高さ = 端末の幅)。max-height の2段と同じ中身(2026-12-22)
const MODAL_SHEET_CSS = `
.mh-msheet{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:max(14px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));background:rgba(2,6,23,.84);overscroll-behavior:contain}
.mh-msheet-box{display:flex;flex-direction:column;width:100%;max-width:400px;max-height:100%;min-height:0;border:2px solid var(--mh-msheet-rim,#8b7cf6aa);border-radius:22px;background:#0f172a;color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.6);overflow:hidden}
.mh-msheet-box.wide{max-width:600px}
.mh-msheet-box.narrow{max-width:320px}
.mh-msheet-hd{flex:none;display:flex;align-items:center;justify-content:center;min-height:42px;padding:8px 16px;background:linear-gradient(180deg,#2b3150,#1b2036);border-bottom:1px solid rgba(255,255,255,.12)}
.mh-msheet-hd h3{margin:0;font-size:14px;font-weight:900;line-height:1.35;text-align:center;letter-spacing:.02em}
.mh-msheet-bd{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:12px 14px}
.mh-msheet-ft{flex:none;display:flex;justify-content:center;gap:10px;padding:10px 14px 12px;border-top:1px solid rgba(255,255,255,.1);background:#0b1222}
.mh-msheet-btn{flex:0 1 168px;min-width:0;min-height:44px;padding:0 16px;border:1px solid rgba(255,255,255,.22);border-radius:999px;background:#334155;color:#f1f5f9;font-size:13px;font-weight:900;line-height:1.2;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.mh-msheet-btn.go{border-color:#fde68a;background:linear-gradient(180deg,#fcd34d,#f59e0b);color:#3b1d02}
.mh-msheet-btn.danger{border-color:#fca5a5;background:linear-gradient(180deg,#ef4444,#b91c1c);color:#fff}
.mh-msheet-btn:active{transform:translateY(1px) scale(.98);box-shadow:0 1px 0 rgba(0,0,0,.35)}
.mh-msheet-btn:disabled{opacity:.4}
@media (max-height:460px){.mh-msheet{padding-top:max(6px,env(safe-area-inset-top));padding-bottom:max(6px,env(safe-area-inset-bottom))}.mh-msheet-box{max-width:min(640px,100%)}.mh-msheet-box.narrow{max-width:360px}.mh-msheet-hd{min-height:36px;padding:5px 16px}.mh-msheet-bd{padding:8px 14px}.mh-msheet-ft{padding:6px 14px 8px}}
@media (max-height:340px){.mh-msheet{padding:0}.mh-msheet-box,.mh-msheet-box.wide,.mh-msheet-box.narrow{max-width:none;height:100%;border-width:0;border-radius:0;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}.mh-msheet-ft{padding-bottom:max(6px,env(safe-area-inset-bottom))}}
@media (max-width:460px){[data-mh-view-rotation="true"] .mh-msheet{padding-top:max(6px,env(safe-area-inset-top));padding-bottom:max(6px,env(safe-area-inset-bottom))}[data-mh-view-rotation="true"] .mh-msheet-box{max-width:min(640px,100%)}[data-mh-view-rotation="true"] .mh-msheet-box.narrow{max-width:360px}[data-mh-view-rotation="true"] .mh-msheet-hd{min-height:36px;padding:5px 16px}[data-mh-view-rotation="true"] .mh-msheet-bd{padding:8px 14px}[data-mh-view-rotation="true"] .mh-msheet-ft{padding:6px 14px 8px}}
@media (max-width:340px){[data-mh-view-rotation="true"] .mh-msheet{padding:0}[data-mh-view-rotation="true"] .mh-msheet-box,[data-mh-view-rotation="true"] .mh-msheet-box.wide,[data-mh-view-rotation="true"] .mh-msheet-box.narrow{max-width:none;height:100%;border-width:0;border-radius:0;padding:0 env(safe-area-inset-right) 0 env(safe-area-inset-left)}[data-mh-view-rotation="true"] .mh-msheet-ft{padding-bottom:max(6px,env(safe-area-inset-bottom))}}
.mh-msheet .mh-msheet-box.fit.fit{height:auto;max-height:calc(100% - 12px);max-width:min(400px,calc(100% - 24px));border-width:2px;border-radius:22px;padding:0}
`;
const ensureModalSheetCss = () => {
  try {
    if (typeof document === 'undefined' || document.getElementById('mh-modal-sheet-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-modal-sheet-css';
    el.textContent = MODAL_SHEET_CSS;
    document.head.appendChild(el);
  } catch (_) { /* 入れられなくても中身は読める */ }
};
// 足のボタン。kind: ''(閉じる・キャンセル)/ 'go'(決める)/ 'danger'(消すなど)。back … ブラウザの戻るで押す取り消しのボタン
const ModalSheetButton = ({ kind = '', back = false, className = '', children, ...rest }) => (
  <button type="button" className={`mh-msheet-btn ${kind} ${className}`} {...(back ? { 'data-mh-back': '' } : {})} {...rest}>{children}</button>
);
// 画面の中に手書きした窓を、下のタブ・上の帯より上へ出す(2026-12-24 r1223-290)。
//   画面の箱の中の fixed は、z-index をいくつにしても箱の重なり順に閉じこめられ、あとから描かれる下のタブ(HomeRefreshNav)が上に乗る。
//   窓の根をこれで包み、z-index は MODAL_Z の段から選ぶ。
//   .mh-screen-shell の外へ出るので、共通の画面から開く窓は根に `mh-ontop${refreshWindowClass()}` を付ける(新しい見た目の色が同じに当たる)。検査: tools/ui/tabbed-window-tap-check.js
//   出し先は body でなく、画面全体の根(.mh-app)の直下。body へ出すと画面テーマ(data-mh-theme)の色が外れ、「🔄横」でも窓だけ回らない
const windowOnTop = (node) => {
  const target = typeof document === 'undefined' ? null : document.querySelector('.mh-app[data-mh-view-rotation]') || document.body;
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
};
// すでに手書きしてある窓を、中身を変えずに箱の外へ出す(包みは場所を取らない)。画面の箱の中にいた時と同じ色が当たる
const shellWindow = (node) => windowOnTop(<div className={`mh-ontop${refreshWindowClass()}`} style={{ display: 'contents' }}>{node}</div>);
const ModalSheet = ({ title = null, label = '', onClose = null, footer = null, closeLabel = '閉じる', size = '', place = '', stone = '', rim = null, zIndex = MODAL_Z.dialog, dataProps = null, boxProps = null, bodyClassName = '', bodyStyle = null, children }) => {
  ensureModalSheetCss();
  const node = (
    <div className={`mh-msheet${refreshWindowClass()}${place === 'bottom' ? ' at-bottom' : ''}`} role="dialog" aria-modal="true" aria-label={label || (typeof title === 'string' ? title : '')}
      style={{ zIndex }} data-stone={stone || undefined} onClick={onClose || undefined} {...(dataProps || {})}>
      <div className={`mh-msheet-box ${size}`} onClick={(event) => event.stopPropagation()} style={rim ? { '--mh-msheet-rim': rim } : undefined} {...(boxProps || {})}>
        {title != null && <div className="mh-msheet-hd"><h3>{title}</h3></div>}
        <div className={`mh-msheet-bd ${bodyClassName}`} style={bodyStyle || undefined}>{children}</div>
        {(footer || onClose) && <div className="mh-msheet-ft">{footer || <ModalSheetButton back onClick={onClose}>{closeLabel}</ModalSheetButton>}</div>}
      </div>
    </div>
  );
  const target = rotationAwarePortalTarget();
  return target && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, target) : node;
};

// ==================== ブラウザの「戻る」が押すボタンを選ぶ(C-1・U-15) ====================
// ブラウザ(スマホ)の戻るは、画面でいちばん上に見えている「戻る・閉じる」を押したのと同じ動きにする(本体は 60-app.jsx)。
// 前は「画面の頭(header.mh-screen-head)の戻る」だけを探していたので、HOME の上に重ねて開く画面(モンサク・助手ライフ)と、
// 自前の戻るを持つ画面(モンヒロビート)では効かず、ゲームの外へ出たり何も起きなかったりした。
// 選び方:
//   ① 押せる物だけ: 画面の中にあり、その真ん中を指したとき本当にそのボタンに当たる(上に窓や幕が重なっていない)
//   ② 窓(aria-modal)の中の物を先に
//   ③ 印の強い順: data-mh-back(この決まりの印)> 画面の頭の戻る > 言葉が「← / ✕ / 閉じる / キャンセル / 戻る」で始まる物
//   ④ 同じなら、文書の後ろの物(あとから開いた物)
//   ⑤ ①で何も残らなければ、前と同じく画面の頭の戻る(演出の札が一時的に重なっているときなど)
// data-mh-back="off" を付けたボタンは選ばない(戻るの形だが、ブラウザの戻るで押されると困る物)
//   ★途中の物を捨てて戻る「〜へ戻る」のボタンには、必ず data-mh-back="off" を付ける(端末の戻るを1回押しただけで、確かめずに捨ててしまうため)
const MH_BACK_WORDS = /^\s*(?:[←✕×✖]|閉じる|とじる|キャンセル|戻る|やめる)/;
const mhBackRankOf = (el) => {
  const mark = el.getAttribute('data-mh-back');
  if (mark === 'off') return 0;
  if (mark != null) return 3;
  if (el.matches('header.mh-screen-head > button[aria-label]')) return 2;
  // 読み上げの名前が「〜へ戻る」で終わる絵だけのボタン(曲選びの左上など・2026-12-22)。
  // 見える文字だけの「中断して曲選びへ戻る」は入れない(戻るを1回押しただけで演奏が終わるのを避ける)
  const label = el.getAttribute('aria-label') || '';
  if (/へ戻る\s*$/.test(label) && !/中断/.test(label)) return 1;
  const words = (label || el.textContent || '').slice(0, 24);
  return MH_BACK_WORDS.test(words) ? 1 : 0;
};
const mhBackHittable = (el) => {
  if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
  const r = el.getBoundingClientRect();
  const vw = window.innerWidth || 0, vh = window.innerHeight || 0;
  if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.right <= 0 || r.top >= vh || r.left >= vw) return false;
  const x = Math.min(vw - 1, Math.max(0, r.left + r.width / 2)), y = Math.min(vh - 1, Math.max(0, r.top + r.height / 2));
  const hit = document.elementFromPoint(x, y);
  return !!hit && (hit === el || el.contains(hit));
};
// 上に重ねて開く画面(モンヒロ事件簿)が、自分の戻り先を登録する所。あとから登録した物(中の窓)を先に使う。
//   画面の中に「戻る」のボタンが見えていない時(読んでいる途中・下へ送らないと閉じるが出ない窓)でも、後ろに隠れた画面の見出しを押さない
const mhBackLayers = [];
const useMhBackLayer = (fn, on = true, within = '') => {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    if (!on) return undefined;
    const layer = { within, click: () => { if (typeof ref.current === 'function') ref.current(); } };
    mhBackLayers.push(layer);
    return () => { const i = mhBackLayers.indexOf(layer); if (i >= 0) mhBackLayers.splice(i, 1); };
  }, [on, within]);
};
// いちばん上の登録。登録した画面の上に別の窓が重なっている時は、その窓の閉じるを先にする
const mhBackTopLayer = () => {
  const layer = mhBackLayers[mhBackLayers.length - 1];
  if (!layer) return null;
  if (!layer.within) return layer;
  const hit = document.elementFromPoint((window.innerWidth || 0) / 2, (window.innerHeight || 0) / 2);
  return !hit || hit.closest(layer.within) ? layer : null;
};
const mhBrowserBackTarget = () => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return null;
  const layer = mhBackTopLayer();
  if (layer) return layer;
  let best = null, bestRank = 0, bestModal = false;
  for (const el of document.querySelectorAll('button,[role="button"]')) {
    const rank = mhBackRankOf(el);
    if (!rank) continue;
    const inModal = !!el.closest('[aria-modal="true"]');
    if (best && (bestModal && !inModal || (bestModal === inModal && rank < bestRank))) continue;
    if (!mhBackHittable(el)) continue;
    best = el; bestRank = rank; bestModal = inModal;
  }
  if (best || mhBackLayers.length) return best;
  // 押せる物が無いとき(演出の札などが一時的に重なっている)は、前と同じく画面の頭の戻るを押す
  return Array.from(document.querySelectorAll('header.mh-screen-head > button[aria-label]')).find(el => !el.disabled && mhBackRankOf(el)) || null;
};
// 言葉の切れ目で折る(2026-10-20 改善部の見直し M3「継/承」「攻/撃」「ガッツ上/限」「スライ/ド」)。
// 日本語は既定だとどの文字の間でも折れるので、幅ぴったりのときに言葉の途中で行が変わる。
// Intl.Segmenter で言葉の切れ目に印(U+200B)を入れ、JA_WRAP_STYLE(keep-all)で印の所だけで折る。
// 1行に入らない長い言葉だけは overflow-wrap:anywhere で折る(はみ出さない)。Segmenter の無い古い端末では今までどおり
let _jaSegmenter;
// jaWrapPoints: 折ってよい所に印(U+200B)を入れた文字。jaWrap はその印を <wbr> に変えて描く
// 吹き出しのいちばん狭い1行に入る字数。ジャックの吹き出しは字11pxで本文120px(吹き出し144px)、狭い画面は字10pxで112px(136px)。
// どちらも太字で10字入る(2026-10-24。69-screen-home.jsx の HOME_RAID_SAY_WIDTHS と、検査 tools/boot/ja-wrap-lines-check.js)
const JA_WRAP_LINE = 10;
// 文節の終わりになる言葉(このあとでは折ってよい)。助詞・句読点・閉じかっこ
// (「な」「か」「って」は「強くな|ければ」「いって|らっしゃい」のように言葉の途中にも来るので入れない)
const JA_PARTICLE_END = /(?:は|が|を|に|で|と|も|へ|や|から|まで|より|けど|ので|のに|ても|でも|には|では|とは|ね|よ|ぞ|の)$|[、。！？!?」』…‥〜～・)）》〉】〕%％\s]$/; // 記号は、ブラウザがそのあとを印が無くても折るので入れる
// 道具(Intl.Segmenter)が読み違えて途中で切る、よく使う言葉(この中では折らない。2026-10-26 社長「ストーリーやバトルカードとかでも変なとこで切れる」
//   「や/さしく」「ひと/とおり」「はね/返す」「しと/け」。検査 tools/boot/ja-wrap-word-check.js)
const JA_WORDS_KEEP = ['ひととおり', 'やさし', 'はね返', 'しとけ', 'しとく', 'ちょっと', 'いっしょ', 'やっぱ', 'おねがい', 'ありがと', 'ひとつ', 'ふたつ', 'みんな', 'ぜったい', 'いっぱい', 'もっと', 'ずっと', 'きっと', 'たくさん'];
// jaWrapPoints の③(最後に通す)。迷ったら折らない(2026-11-06 社長「改行で言葉が割れる。言っても言っても直らない、仕組みにして」)。
//   道具(Intl.Segmenter)は「すっかりはまって」を「すっかり|は|まっ|て」と読み、助詞「は」のあとで折ってよいことになっていた
//   (「すっかりは／まってる」)。語の一覧(JA_WORDS_KEEP)に足すもぐら叩きをやめ、決まりで防ぐ。
//   ・ひらがなの続き(ひらがな・小さい字・長音)の中では、その続きが1行(JA_WRAP_LINE)に入るあいだは折らない
//   ・折ってよいのは「、。！？」などのあと・漢字/カタカナとの境目・空白(①②で決めた所のうち、続きの外にあるもの)
//   ・1行に入らない長さの続きだけ、中のよい所(「て・で」のあと、「から・けど」などのあと、「お・ご」の手前、1字の助詞の手前)で分ける。1字の助詞のあとはなるべく選ばない
//   ・続きを丸ごと残したかたまりが1行を超えるときは、続きの手前(漢字・カタカナとの境目)で分ける。続きの中は分けない
//   検査: tools/boot/ja-wrap-lines-check.js(助手・お話・カードバトルの台詞を全部描いて、続きの途中で折れた行を数える)
// 続きはひらがなで始まる(カタカナのあとの長音「ブリーダー」の「ー」は続きに入れない)
const JA_KANA_RUN = /[ぁ-ゖゝゞ][ぁ-ゖゝゞー]*/g;
const jaKeepKanaRuns = (s, chunks, segs, { visible, letters, inKeepWord, keepWordEnds = new Set() }) => {
  const breaks = new Set();
  let at = 0;
  for (let k = 0; k < chunks.length - 1; k++) { at += chunks[k].length; breaks.add(at); }
  const runs = [];
  for (const m of s.matchAll(JA_KANA_RUN)) runs.push([m.index, m.index + m[0].length]);
  const runOf = (p) => runs.find(([a, b]) => p > a && p < b);
  // 続きの中の折り目をいったん全部外す
  //   ただし、英字・数字・カタカナのすぐあとの1字の助詞のあと(「SLIDEは|なぞる」「キュートスの|あいだ」)は、助詞だと言い切れるので残す
  //   (漢字のあとは「昨日は|まって」のように言葉の頭のこともあるので残さない)
  //   閉じかっこのあと(「「HELL」に|まとめて」)も同じ
  const sureParticle = (p) => /^[はがをにもへとでの]$/.test(s[p - 1]) && /[A-Za-z0-9０-９ァ-ヶー」』）)]/.test(s[p - 2] || '');
  for (const p of [...breaks]) if (runOf(p) && !sureParticle(p)) breaks.delete(p);
  // 道具の区切り(終わる所 → その区切り、始まる所 → その区切り)
  const segEndAt = new Map(), segStartAt = new Map();
  at = 0;
  for (const seg of segs) { segStartAt.set(at, seg); at += seg.length; segEndAt.set(at, seg); }
  // 「て・で」のあと(「控えめにして|くれる」「叩かなくて|いい」)。
  //   「てる・てた」(はまって|る)・「ても・では」・「です・でき」の途中は除く
  //   「て|もらう」は分けてよいが、「ても|いい」「ても、」の「ても」は1つの助詞なので分けない
  const afterTeDe = (p) => (/て$/.test(s.slice(0, p)) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(s[p]) && !/^も(?:[いうよ、。！？!?…]|$)/.test(s.slice(p, p + 2)))
    || (/で$/.test(s.slice(0, p)) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(s[p]));
  // 続きの中で分けてよい所(道具の区切りで、小さい字・長音の手前でなく、「っ」のすぐあとでもない。道具の1語の中では分けない: ja-wrap-word-check.js)
  const okInside = (p) => segEndAt.has(p) && !/^[ぁぃぅぇぉっゃゅょゎゕゖー]/.test(s[p]) && !/っ$/.test(s[p - 1]) && !inKeepWord(p);
  // よい所の点数。「て・で」のあと > 「から・けど」などのあと > ふつうの区切り > 1字の助詞の手前(すっかり|はまって) > 1字の助詞のあと(すっかりは|まって) > 1字の区切りの前後
  const isHira = (c) => /[ぁ-ゖゝゞ]/.test(c || '');
  const score = (p, a, b) => {
    const prev = segEndAt.get(p) || '', next = segStartAt.get(p) || '';
    let sc;
    // 続きの手前(漢字・カタカナ|ひらがな)。助詞で始まる続きの手前(「今日|もみんな」)は、助詞が行の頭に来るので低く
    if (!isHira(s[p - 1]) && isHira(s[p])) sc = /^[はがをにもへとでのや][ぁ-ゖ]/.test(s.slice(p)) ? 30 : 180;
    // 続きのあと(ひらがな|漢字・カタカナ)。「お・ご」のすぐあと(お|話)は言葉の途中
    else if (isHira(s[p - 1]) && !isHira(s[p])) sc = /(?:^|[^ぁ-ゖ])[おご]$/.test(s.slice(0, p)) ? -100 : 180;
    else if (afterTeDe(p)) sc = 300;
    // 「お・ご」の手前(ちゃんと|お話し・よろしく|お願い)
    else if (/^[おご]/.test(s[p]) && /[ぁ-ゖ一-龯]/.test(s[p + 1] || '') && segStartAt.has(p)) sc = 280;
    // 漢字のすぐあとの送り仮名1字のあと(お話し|する・押し|切る)は言葉の途中
    //   (1字の助詞「今日も|みんな」「理由は|それだけ」は送り仮名ではないので除く)
    //   ほかの送り仮名1字のあと(お願い|して・高い|ところ)は、次が活用の続き(い・く・け・か・さ…)でなければ文節の切れ目
    else if (/[一-龯々]/.test(s[p - 2] || '') && /^[ぁ-ゖ]$/.test(s[p - 1]) && !/[はがをにもへとでのや]/.test(s[p - 1])) sc = /[きしちひみりっ]/.test(s[p - 1]) || /^[いくけかさきっ]/.test(s[p]) ? -100 : 100;
    //   (「そろって|る」「知って|た」の「てる・てた」は1語なので除く)
    else if (/(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|って|たら|だら|れば|ながら|けれど)$/.test(prev) && !(/[てで]$/.test(prev) && /^[るた]/.test(s[p]))) sc = 260;
    // 1字の助詞の手前(すっかり|はまって)。助詞でも言葉の頭でも、言葉は割れない
    //   道具が助詞と次の漢字を1語に読んだ所(みんな|に当たる)も、助詞の手前(2026-12-08)
    else if (/^[はがをにもとへやの]$/.test(next) || /^[はがをにもとへやの][一-龯]/.test(next)) sc = 120;
    // 1字の助詞のあと。漢字のあと(今日も|みんな)は助詞だと分かるのでよいが、ひらがなのあと(すっかりは|まって)は言葉の頭のことがある
    //   (漢字のあとでも「は」は「昨日は|まって」のように言葉の頭のことがあるので低いまま)
    //   語の一覧(JA_WORDS_KEEP)の言葉のすぐあと(いっしょに|いられる)も、言葉が終わっているので助詞だと言い切れる(2026-12-08 モンサク第2話「いっしょ／にいられる」)
    else if (/^[はがをにでとものへや]$/.test(prev)) sc = (/[一-龯々ァ-ヶA-Za-z0-9]/.test(s[p - 2] || '') || keepWordEnds.has(p - 1)) && prev !== 'は' ? 150 : 40;
    // ひらがなどうしのほかの区切り(道具は「わか|らん」「そろって|る」と言葉の中でも区切る)
    //   言い切りの形(た・い・る・う・だ など)のあとに「ん・の・よ・ね・わ・か・さ・ぞ・で・じ」が来る所(さびしかった|んでつね)は文の切れ目なので高く
    else if (/[たいるうだくすつむぶぐぬ]$/.test(s.slice(0, p)) && /^[んのよねわかさぞでじ]/.test(s[p])) sc = 110;
    else sc = (prev.length === 1 || next.length === 1) ? 20 : 60;
    return sc - Math.abs(visible(s.slice(a, p)) - visible(s.slice(p, b)));
  };
  // [a,b) の中の候補 cand から、どちらの側にも字を3字(だめなら2字)残す、いちばんよい所を選ぶ
  //   (2字しか残らない側があるときは点を引く。「「これ|やりたい」を「「これや|りたい」より先に選ぶため、はねずに点で比べる)
  const pick = (a, b, cand) => {
    let best = -1, bestScore = -Infinity;
    for (const p of cand) {
      const l = letters(s.slice(a, p)), r = letters(s.slice(p, b));
      if (p <= a || p >= b || l < 2 || r < 2) continue;
      // 文の終わりに1〜2字だけ残る分け方(「敵強度|×35。」)はしない(①-2 でつないだ語尾を割らない)
      if (letters(s.slice(p)) <= 2) continue;
      const sc = score(p, a, b) - (l < 3 ? 30 : 0) - (r < 3 ? 30 : 0);
      if (sc > bestScore) { bestScore = sc; best = p; }
    }
    return best;
  };
  // 1行に入らない続きは、中で分ける
  for (const [a, b] of runs) {
    if (visible(s.slice(a, b)) <= JA_WRAP_LINE) continue;
    const cut = (x, y) => {
      if (visible(s.slice(x, y)) <= JA_WRAP_LINE) return;
      const cand = []; for (let p = x + 1; p < y; p++) if (okInside(p)) cand.push(p);
      const p = pick(x, y, cand);
      if (p < 0) return;
      breaks.add(p); cut(x, p); cut(p, y);
    };
    cut(a, b);
  }
  // 続きを残したかたまりが1行を超えるなら、続きの手前・あと(漢字・カタカナとの境目)で分ける
  const sorted = () => [0, ...[...breaks].sort((x, y) => x - y), s.length];
  for (let guard = 0; guard < 50; guard++) {
    const bs = sorted();
    let added = false;
    for (let i = 0; i + 1 < bs.length && !added; i++) {
      const x = bs[i], y = bs[i + 1];
      if (Math.max(...s.slice(x, y).split(/\s+/).map(visible)) <= JA_WRAP_LINE) continue;
      // 続きの手前・あとと、続きの中のよい所を、点で比べて選ぶ
      const cand = [];
      for (const [a, b] of runs) for (const p of [a, b]) {
        if (p <= x || p >= y || inKeepWord(p) || !segEndAt.has(p)) continue;
        // 送り仮名(「来|て」「強|く」)の手前・小さい字の手前・閉じる記号の手前では分けない
        if (p === a && /^[ぁ-ゖ](?:[^ぁ-ゖ]|$)/.test(s.slice(a, a + 2)) && b - a <= 2) continue;
        if (/^[ぁぃぅぇぉっゃゅょゎー、。！？!?」』）)…‥〜～・]/.test(s[p] || '')) continue;
        if (p === a && /^[てでくいしきっ]/.test(s[p]) && /[一-龯]$/.test(s[p - 1] || '')) continue;
        // くっついた言葉(「振り|直す」「受け取り|忘れ」「押し|切る」)の、送り仮名と次の漢字のあいだでは分けない
        if (p === b && b - a <= 2 && /[一-龯々]/.test(s[a - 1] || '') && /^[一-龯]/.test(s[p] || '')) continue;
        // 「ふくらませてたもんね／笑」のように、語尾につないだ笑いを次の行に戻さない。笑顔や笑うは語の頭。
        if (/^(?:笑+|[ｗwW]+)(?:$|[\s！？!?。、♪✨ｗwW〜～…)）])/.test(s.slice(p))) continue;
        // 開きかっこのあと・空白の前後では分けない(印は禁則より強い)
        if (/[「『（(【〔〈《\s]/.test(s[p - 1] || '') || /\s/.test(s[p] || '')) continue;
        cand.push(p);
      }
      // 続きの中で分けるのは、続きが1行に入らないときか、ほかに分けられる所が無いときだけ
      //   (1行に入る続きの中で分けると「イベントにし|ちゃお」と言葉が割れる。手前の「イベント|にしちゃお」を選ぶ。2026-12-08)
      const inner = [];
      for (let q = x + 1; q < y; q++) if (runOf(q) && okInside(q)) inner.push(q);
      //   文の組み立てで切れ目になる所(「て・で」のあと・助詞の手前・「から・けど」などのあと・「お・ご」の手前)は、1行に入る続きの中でも使う
      //   (明日にして|もいい・未受取が|あるよ・殴って|きてる)。外すのは道具の区切りだけの所(にし|ちゃお)
      const gramOk = (q) => {
        const b = s.slice(0, q), n = s[q];
        return (/て$/.test(b) && /^[^るたはぁぃぅぇぉっゃゅょー]/.test(n) && !/^も(?:[いうよ、。！？!?…]|$)/.test(s.slice(q, q + 2)))
          || /[A-Za-z0-9０-９ァ-ヶー」』）)][はがをにもへとでの]$/.test(b) || /[一-龯々][がをにもへとでの]$/.test(b)
          || (/^[はがをにもへのとや]/.test(n) && /[ぁ-ゖー]{2}$/.test(b) && !/[はがをにもへ]$/.test(b)) || (/で$/.test(b) && /^[^すしきもはるぁぃぅぇぉっゃゅょー]/.test(n))
          || /(?:から|まで|けど|ので|のに|ても|でも|には|では|とは|って|たら|れば|ながら|けれど|より|だけ|ほど|など)$/.test(b)
          || (/^[おご]/.test(n) && /[ぁ-ゖ一-龯]/.test(s[q + 1] || ''));
      };
      //   続きがカタカナ・英字のすぐあとから始まるときだけ(道具が「にし|ちゃお」のように助詞を次の字とくっつけて読む所)。
      //   漢字のあとの続き(魔王がい|なく・距離はひとつ|だけ)は前のまま
      const fits = (q) => { const r = runOf(q); return visible(s.slice(r[0], r[1])) <= JA_WRAP_LINE && !gramOk(q) && /[ァ-ヶーA-Za-z0-9０-９]/.test(s[r[0] - 1] || ''); };
      const p0 = pick(x, y, [...cand, ...inner.filter((q) => !fits(q))]);
      const p = p0 >= 0 ? p0 : pick(x, y, [...cand, ...inner]);
      if (p >= 0) { breaks.add(p); added = true; }
    }
    if (!added) break;
  }
  const bs = sorted();
  const out = [];
  for (let i = 0; i + 1 < bs.length; i++) out.push(s.slice(bs[i], bs[i + 1]));
  //   句読点で終わる1〜2字の文節(「来よ。」「物も、」「ねぇ。」)は、手前と合わせると1行に入らないとき、手前のかたまりの中のよい所まで折り目を前へずらす
  //   (「全部そろえてから|来よ。」→「全部|そろえてから来よ。」・2026-12-08)。ずらした先の両側に字が2字以上残り、あとの側が1行に入るときだけ(手前に残った2字は、次の決まりで手前のかたまりとつなぐ)。
  //   1行に入るひらがなの続きの中(「みんな|そろってる」)へはずらさない
  for (let k = 1; k < out.length; k++) {
    const c = out[k], v = out[k - 1];
    if (letters(c) > 2 || !/^[ぁ-ゖァ-ヶ一-龯]/.test(c) || !/[、。！？!?…‥]$/.test(c) || !/[ぁ-ゖァ-ヶ一-龯]$/.test(v) || /\s/.test(v + c)) continue;
    const x = out.slice(0, k - 1).join('').length, y = x + v.length + c.length;
    if (visible(v + c) <= JA_WRAP_LINE) continue;
    const strong = (q) => score(q, q, q) >= 150;
    const shortRun = (q) => { const r = runOf(q); return !!r && visible(s.slice(r[0], r[1])) <= JA_WRAP_LINE; };
    const edge = (q) => isHira(s[q - 1]) !== isHira(s[q]) && segEndAt.has(q) && /[ぁ-ゖ一-龯ァ-ヶ]/.test(s[q - 1]) && !/^[ぁぃぅぇぉっゃゅょゎー]/.test(s[q]) && !inKeepWord(q)
      && !(/[一-龯々][きしちひみりっ]$/.test(s.slice(0, q)) && /^[一-龯]/.test(s[q]));
    const cand = [];
    for (let q = x + 1; q < x + v.length; q++) if (((runOf(q) && okInside(q) && !shortRun(q)) || edge(q)) && strong(q) && letters(s.slice(x, q)) >= 2 && letters(s.slice(q, x + v.length)) >= 2 && visible(s.slice(q, y)) <= JA_WRAP_LINE) cand.push(q);
    const q = pick(x, y, cand);
    if (q >= 0) out.splice(k - 1, 2, s.slice(x, q), s.slice(q, y));
  }
  // 字が1〜2字だけで句読点で終わらないかたまり(「結局」「膝が」「別の」)は、狭い吹き出しでそれだけの行になりやすいので、
  //   あとのかたまりと合わせて1行に入るならつなぐ(句読点・かっこ・記号をまたぐと、ブラウザがそこで折るのでつながない)
  for (let k = 0; k + 1 < out.length; k++) {
    const c = out[k], n = out[k + 1];
    if (letters(c) > 2 || !/[ぁ-ゖァ-ヶ一-龯]$/.test(c) || !/^[ぁ-ゖァ-ヶ一-龯]/.test(n) || /\s/.test(c)) continue;
    if (Math.max(...(c + n).split(/\s+/).map(visible)) > JA_WRAP_LINE || !/^[^\s]*[ぁ-ゖァ-ヶ一-龯]$/.test(c + n.split(/[\s、。，．！？!?「」『』（）()…‥〜～・♪♡✨]/)[0])) continue;
    out.splice(k, 2, c + n); k -= 1;
  }
  //   あとと合わせられなかったものは、手前と合わせて1行に入るなら手前とつなぐ(「もったいない|のは」)
  for (let k = 1; k < out.length; k++) {
    const c = out[k], v = out[k - 1];
    if (letters(c) > 2 || !/^[ぁ-ゖァ-ヶ一-龯]/.test(c) || !/[ぁ-ゖァ-ヶ一-龯]$/.test(v) || /\s/.test(c)) continue;
    const head = c.split(/[\s、。，．！？!?「」『』（）()…‥〜～・♪♡✨]/)[0];
    if (head !== c.replace(/[、。，．！？!?…‥〜～]+$/, '') || visible(v.split(/\s+/).pop() + c) > JA_WRAP_LINE) continue;
    out.splice(k - 1, 2, v + c); k -= 1;
  }
  //   どちらとも合わせられなかったものは、あとのかたまりの中のよい所まで折り目をずらす(「まだ|会ってないやつね。」→「まだ会って|ないやつね。」)。
  //   ずらした先の両側に字が3字以上残り、あとの側が1行に入るときだけ
  for (let k = 0; k + 1 < out.length; k++) {
    const c = out[k], n = out[k + 1];
    if (letters(c) > 2 || !/[ぁ-ゖァ-ヶ一-龯]$/.test(c) || !/^[ぁ-ゖァ-ヶ一-龯]/.test(n) || /\s/.test(c + n)) continue;
    const x = out.slice(0, k).join('').length, y = x + c.length + n.length;
    const cand = [];
    // 点の高い所(「て・で」のあと・「から」などのあと・漢字やカタカナとの境目。150点以上)だけ。道具が言葉の中に入れた区切り(これや|りたい)へはずらさない
    const strong = (q) => score(q, q, q) >= 150;
    const edge = (q) => isHira(s[q - 1]) !== isHira(s[q]) && segEndAt.has(q) && /[ぁ-ゖ一-龯ァ-ヶ]/.test(s[q - 1]) && /^[一-龯ァ-ヶ]|^[ぁ-ゖ]/.test(s[q]) && !/^[ぁぃぅぇぉっゃゅょゎー]/.test(s[q]) && !inKeepWord(q)
      // くっついた言葉(受け取り|忘れ・吹き出し|押す)の、送り仮名と次の漢字のあいだへはずらさない
      && !(/[一-龯々][きしちひみりっ]$/.test(s.slice(0, q)) && /^[一-龯]/.test(s[q]));
    for (let q = x + c.length + 1; q < y; q++) if (((runOf(q) && okInside(q)) || edge(q)) && strong(q) && letters(s.slice(x, q)) >= 3 && letters(s.slice(q, y)) >= 3 && visible(s.slice(x, q)) <= JA_WRAP_LINE && visible(s.slice(q, y)) <= JA_WRAP_LINE) cand.push(q);
    const q = pick(x, y, cand);
    if (q >= 0) out.splice(k, 2, s.slice(x, q), s.slice(q, y));
  }
  return out.join('​');
};
// jaWrapPoints の最後に通す。日付・時刻と、割ると読めなくなる名前の中の折り目(U+200B)を外す(2026-11-27 ミハリの開幕前点検 r1126-061)。
//   道具(Intl.Segmenter)は「12/31」を「12|/|31」、「3:59」を「3:|59」と読み、お知らせで「12/31(木) 3:」「59」と割れていた。
//   名前は「エンド|ヒストリー」「名探|偵」(長い名前は入れない。後ろの字とひとかたまりになり、句読点の手前で折れる)。外すだけ(折り目を足さない)なので、ほかの文の折れ方は変わらない
const JA_WRAP_NO_BREAK = [
  // 最初の助手選び。字を大きくしても「ノリの／いい」「攻略／班」と割らない
  /ノリのいい|攻略班/g,
  // 「もん／ね笑」まで割らず、「もんね笑」の前で折る
  /もんね(?:笑+|[ｗwW]+)(?=\s|$)/g,
  /\d{1,4}\/\d{1,2}(?:\/\d{1,2})?(?:[(（][月火水木金土日](?:・祝)?[)）])?/g,
  /\d{1,2}:\d{2}/g,
  /聖夜の名探偵|名探偵|エンドヒストリー|綴じた結末|ほかの探偵たち|しおりから|手がかり帳|鐘が鳴る夜/g,
  // 事件簿とクリスマスのお話の名前(2026-11-27 r1126-071「黒いサン／タ」)。お話の画面(レイド・イベントのお話)も jaWrap の折り目を使うので、ここで外す
  /黒いサンタ|聖夜のロンド|十三番目の鐘|十二の鐘|招待状|ワトソンくん|ペンション・シュプール|クリスマス会|呪いのセーブデータ|モンヒロ事件簿|名前、どこにも/g,
  // 「鳴ら／せなかった」(ビートクエスト第6話・2026-12-27)
  /鳴ら[せさなず]/g,
  // 「——」「……」の並びの中(「—／—シュプール」2026-11-27 r1126-078 の点検)
  /—{2,}|―{2,}|…{2,}/g,
];
// 「名前、どこにも」(ビートクエスト体験版の告知のお話・えるびん 2026-12-15)も同じ扱い。「名前、」だけの行を作らない(ja-wrap-lines-check.js)
const JA_WRAP_NAME_KEEP = /ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵|名前、どこにも/;
const JA_WRAP_NAME_SPLIT = /(ペンション・シュプール|呪いのセーブデータ|聖夜の名探偵|名前、どこにも)/;
const jaWrapUnbreak = (marked) => {
  if (typeof marked !== 'string' || !marked.includes('​')) return marked;
  const plain = marked.replace(/​/g, '');
  const spans = [];
  for (const re of JA_WRAP_NO_BREAK) for (const m of plain.matchAll(re)) spans.push([m.index, m.index + m[0].length]);
  if (!spans.length) return marked;
  let pos = 0, out = '';
  for (const ch of marked) {
    if (ch === '​') { if (!spans.some(([a, b]) => pos > a && pos < b)) out += ch; continue; }
    out += ch; pos += ch.length;
  }
  return out;
};
const jaWrapPoints = (text) => {
  const s = String(text ?? '');
  if (!s) return s;
  try {
    if (_jaSegmenter === undefined) _jaSegmenter = (typeof Intl !== 'undefined' && Intl.Segmenter) ? new Intl.Segmenter('ja', { granularity: 'word' }) : null;
    if (!_jaSegmenter) return s;
    // 印(U+200B)は「ここで折ってよい」の意味。道具(Intl.Segmenter)の言葉の切れ目に入れ、次の所には入れない。
    // ・行の頭に来てはいけない字(「！」「、」「…」小さい字など)の前と、行の終わりに来てはいけない字(「「」「（」)の後ろ、空白の前後
    //   (印は禁則より強いので、入れると「きたわい／！」と折れる。2026-10-21)
    // ・「ご」「お」で始まる言葉の頭の1字のあと(「〜のご／ほうび」2026-10-21)
    // ・文節の途中(ひらがなで始まる区切りの手前が助詞・句読点でない所。「いけ|ませ|ん」)。1字の助詞は前の言葉につなぐ(「仲間|に」「これ|は」)
    //   ただし8字を超える文節は、中のよい所(「て・で」のあと、漢字・カタカナの前)で分ける
    // ・閉じかっこ・「？」「！」のすぐあとのひらがな(「』|って言った」「？|ってとき」。ブラウザはそこを印が無くても折るので、jaKeepWhole で包む)
    // ・顔文字(かっこの中に、かな・漢字・英数字・句読点以外の記号があるもの。(｡･ω･)ﾉﾞ・(っ`･ω･´)っﾌ など)の中。顔文字の手前では折ってよい
    // そのうえで、最後のかたまり(終わりの顔文字の手前)が1〜2字(✨・♡も)なら手前とつなぐ(「いってらっしゃ／い〜」「であるぞ／！」)。
    // 2026-10-24: 1字のひらがなを広くつなげた形(#3487)は、かたまりが長くなり狭い吹き出しでかえって崩れたのでやめた。
    //   助手とジャックの台詞を全部、幅90〜300pxで描いて数える検査は tools/boot/ja-wrap-lines-check.js(最後の行が1〜2字・言葉の途中で折れた: 0件)
    // 長さは句読点・記号も含めた見た目の字数で数える(「伝えてほしいでつ。」は字が8でも、句点を入れると9字ぶんの幅)
    const visible = (t) => [...t.replace(/\s/g, '')].length;
    const letters = (t) => (t.match(/[ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９Ａ-Ｚａ-ｖｘ-ｚ]/g) || []).length; // 笑いの「ｗ」は字に数えない
    const kao = [];
    for (const m of s.matchAll(/(?:ε-|[٩«ヾ＼ｦ-ﾟ])*[(（][^()（）\n]{1,14}[)）][っو۶»ﾉﾞ✧･‼❗!！\uFE0F]*/g)) {
      if (/[^ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９\s、。・！？!?()（）]/.test(m[0])) kao.push([m.index, m.index + m[0].length]);
    }
    const inKao = (pos) => kao.some(([a, b]) => pos > a && pos < b);
    const keepWords = [];
    for (const w of JA_WORDS_KEEP) for (let i = s.indexOf(w); i >= 0; i = s.indexOf(w, i + 1)) keepWords.push([i, i + w.length]);
    // 最後に折り目を外す日付・名前(JA_WRAP_NO_BREAK)の中も、はじめから折らない所として扱う。
    //   外すだけだと、長いかたまりを分ける所に名前の中(「クリスマス|会をいたしませんか」)を選んだあと外され、
    //   かたまりが1行に入らないまま残ってブラウザが「いたし／ませんか」と折っていた(2026-12-08 ja-wrap-lines-check)
    for (const re of JA_WRAP_NO_BREAK) for (const m of s.matchAll(re)) keepWords.push([m.index, m.index + m[0].length]);
    const inKeepWord = (pos) => keepWords.some(([a, b]) => pos > a && pos < b);
    // 道具が空白と「(」を1つの区切りにすることがあるので、空白のすぐあとから顔文字が始まる所も「始まり」とみなす
    const kaoStart = (pos) => kao.some(([a]) => pos === a || (a > pos && /^\s+$/.test(s.slice(pos, a))));
    const segs = [];
    for (const { segment } of _jaSegmenter.segment(s)) {
      // 道具は「これは|いけません」を「これ|はい|けませ」と、返事の「はい」に読むことがある。指す言葉のあとの「は〜」は「は」で分け直す
      if (/^は[ぁ-ゖ]/.test(segment) && /^(?:これ|それ|あれ|どれ|ここ|そこ|あそこ|わたし|あたし|ワシ|吾輩|余)$/.test(segs[segs.length - 1] || '')) segs.push('は', segment.slice(1));
      // 道具が1語にする長いあいさつ(8字)は、あとに「。……」が付くと1行に入らず途中で折れる(「……どうい／たしまし」2026-11-02)。言葉の切れ目で分けておく
      else if (segment === 'どういたしまして') segs.push('どう', 'いたしまして');
      else segs.push(segment);
    }
    // ① 文節ごとにまとめる。かたまりは区切りの並び(parts)と、区切りごとの「固い(hard)・柔らかい(soft)」を持つ。
    //   固い: 禁則・顔文字の中・空白の前後(ここでは切らない)。柔らかい: 文節や助詞の規則でつないだ所(長すぎるときだけ切る)
    const groups = [];
    let pos = 0;
    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      if (i === 0) { groups.push({ parts: [seg], hard: [] }); pos += seg.length; continue; }
      const prev = segs[i - 1], g = groups[groups.length - 1], cur = g.parts.join('');
      const hard = inKao(pos) || inKeepWord(pos) || (!kaoStart(pos) && (
        /^[\s、。，．,.！？!?」』）)】〕〉》…‥ー〜～・：:；;ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ]/.test(seg) || /[\s「『（(【〔〈《]$/.test(prev)
        // 「お」「ご」のあとは、ひらがなでも漢字でも離さない(「〜のご／ほうび」「お／相手」2026-10-26)
        || (/^[ごお]$/.test(prev) && /^[ぁ-ゖ一-龯]/.test(seg))
        // 笑いの「笑」「w」だけを次の行の頭に落とさない(「楽しもうぜ／笑」「〜だって！／w」)
        //   (「笑っちゃう」の「笑」は言葉なので、あとが文の終わり・空白・記号・w のときだけ)
        || (/^(?:笑+|[ｗwW]+)$/.test(seg) && /^(?:$|[\s！？!?。、♪✨ｗwW〜～…)）])/.test(s.slice(pos + seg.length)))
        // くっついた言葉(「読み|合い」「組み|直した」「起き|上がる」「吹っ|飛ばす」)。漢字+送り仮名のすぐあとの漢字は離さない(「少し」は1語なので除く)。
        //   長い文節を分ける②でもここでは分けない(柔らかくつなぐと「噛み／合わない」と分けられた)
        //   道具は「噛|み|合わ」と細かく分けるので、すぐ前の区切りではなく、それまでにまとめた文節(cur)の終わりで見る
        || (/[一-龯][きしちひみりっ]$/.test(cur) && !/少し$/.test(cur) && /^[一-龯]/.test(seg))
        || (/[」』？！?!]$/.test(prev) && /^[ぁ-ゖ笑ｗwW]/.test(seg))
        // 数とそのあとの助数詞・単位は離さない(「1／曲ずつ」「5／倍」「30／%」「3回／目」。2026-10-26 クラフト)。
        //   2026-11-14 社長「トレーニングごとに1／列ずつ」(r1114-080)で、列・行・戦・話・期 などの助数詞も足した(モンサクの「あと10／ターン」で、ターン・円・G も)
        //   手前の「Lv.」「×」「約」「第」と数も離さない(「Lv.／12」「約／20秒」)
        || (/[0-9０-９]$/.test(prev) && /^(?:[曲回枚人体つ個周倍秒分日週件位番本段字連万千百年月時%％列行戦着歩杯匹頭色種点部話期歳才冊台組品円]|時間|ターン|ms|px|P|G|Lv|コンボ|ノーツ|ビートP)/.test(seg))
        || (/[0-9０-９][回人体個枚曲周倍つ番件位本段連]$/.test(cur) && /^目/.test(seg))
        || (/(?:Lv\.?|LV\.?|×|x|約|第|全|各|計|最大|最高)$/.test(cur) && /^[0-9０-９]/.test(seg))
        // カタカナどうしの間は離さない。道具は造語を「マス|モン」「モン|ヒロ|ビート」と分ける(2026-10-26 ダメダシ「(モンヒロ／ビート)」)。
        //   合わせて7字まで(「ファームバトルカード」のように長いものまでつなぐと1行に入らず、字の途中で折れる)。
        //   かぎかっこの中は名前ごと包む決まり(jaWrapPieces)に任せる(つなぐと「「フリーマッチ」／と……」と最後の行に字が残った)
        || (/[ァ-ヶー]$/.test(prev) && /^[ァ-ヶ]/.test(seg) && !/[「『][^」』]*$/.test(cur) && (cur.match(/[ァ-ヶー]+$/) || [''])[0].length + (seg.match(/^[ァ-ヶー]+/) || [''])[0].length <= 7)));
      const soft = !hard && !kaoStart(pos) && (
        // 数の並び「2・4・6」は「・」のあとでも折らない(「WAVE2・／4・6で」と折れた。2026-10-26 見回り ヘルプ記事 320)。長い並び(「3・5・7・9・10」)は②で中を分ける
        (/[0-9０-９]・$/.test(cur) && /^[0-9０-９]/.test(seg))
        ||         (/^[ぁ-ゖ]$/.test(seg) && /[一-龯ァ-ヶー]$/.test(prev) && letters(cur) + 1 <= 6)
        || (/^[はがをにでとものへ]$/.test(seg) && /[ぁ-ゖ]$/.test(prev))
        // ひらがなで始まる区切りは、手前が助詞・句読点のときだけ折る(文節で折る)。活用の途中(「いけ|ませ|ん」「強|く|な|け|れ|ば」「聞い|てい」)では折らない
        || (/^[ぁ-ゖ]/.test(seg) && !JA_PARTICLE_END.test(prev))
        // カタカナどうしで片方が1字の区切りは、道具が1語を割ったもの(「レ|ア」)。「モンスター|ファーム|バトル」のような長い言葉の区切りは残す
        || (/^[ァ-ヶー]+$/.test(seg) && /^[ァ-ヶー]+$/.test(prev) && (seg.length === 1 || prev.length === 1))
        // お金の名前「カードポイント」「ビートポイント」「ブリーダーポイント」は1語(2026-10-24 改善部の点検 V4「カード/ポイント」と折れた)
        || (/(?:カード|ビート|ブリーダー)$/.test(prev) && /^ポイント/.test(seg))
        // 「ビートP」「ブリーダーP」も1語(2026-10-26 見回り「ビート/P」と折れた。カードの売り場の吹き出し)
        || (/(?:ビート|ブリーダー)$/.test(prev) && /^P/.test(seg))
        // カタカナのすぐあとの英字も1語(「ビート|Lv」2026-10-26)
        || (/[ァ-ヶー]$/.test(prev) && /^[A-Za-zＡ-Ｚ]/.test(seg))
        // 1字の漢字のすぐあとの1字のひらがなは、助詞ではなく送り仮名(「強|が|らなくても」「強|く|なければ」)
        || (/^[ぁ-ゖ]/.test(seg) && /^[ぁ-ゖ]$/.test(prev) && /^[一-龯]$/.test(segs[i - 2] || ''))
        // 「です・でつ・でしょ」の「で」は助詞ではない(「なんで|すか」「しないで|つよ」と折れた)
        || (/で$/.test(prev) && /^(?:す|つ|しょ)/.test(seg)));
      if (hard || soft) { g.parts.push(seg); g.hard.push(hard); } else groups.push({ parts: [seg], hard: [] });
      pos += seg.length;
    }
    // ①-2 終わりの顔文字(とそのうしろの「ﾌﾚｰｯ!」「ﾌﾞﾌｫｗ」のような、かな・漢字の無い飾り)は飛ばして、その手前の本文の最後の文節が
    //   1〜2字(✨・♡も)なら手前とつなぐ(「いってらっしゃ／い〜」「であるぞ／！」)。長くなりすぎたら②で、語尾が短く残らない所で分け直す
    {
      const gText = (g) => g.parts.join('');
      // 終わりから、顔文字と、かな・漢字の無い飾りを全部飛ばす(顔文字が2つ続く「(｡ ˘-˘)(｡ ˘_˘)ｳﾝｳﾝ」もある)
      let at = s.length, k = groups.length - 1, sawKao = false;
      while (k > 0) {
        const t = gText(groups[k]), from = at - t.length;
        if (kaoStart(from)) sawKao = true; else if (/[ぁ-ゖァ-ヶ一-龯]/.test(t)) break;
        at = from; k--;
      }
      let end = sawKao ? k : groups.length - 1;
      // 漢字で始まる最後の文節(「押す。」)は語尾ではなく言葉なので、つなぐと1行(10字)を超えるならつながない(1行に入らなくなる)
      while (end > 0 && letters(gText(groups[end])) <= 2
        && !(/^[一-龯]/.test(gText(groups[end])) && visible(gText(groups[end - 1]) + gText(groups[end])) > JA_WRAP_LINE)) {
        const t = groups[end], h = groups[end - 1];
        h.hard.push(false, ...t.hard); h.parts.push(...t.parts); groups.splice(end, 1); end--;
      }
    }
    // ② 長すぎる文節を中で分ける。吹き出しの本文はいちばん狭くて約104〜112px(10字ほど)なので、10字を超えると1行からはみ出して
    //   ブラウザに好きな所で折られる(「冷めてしまいます／ぞ」)。柔らかい区切りのうち、「て・で」のあと(冷めて|しまいますぞ)、
    //   漢字・カタカナの前、の順に選ぶ。どちらの側も3字以上残し、なるべく真ん中で。空白は元から折れるので、空白で分けた部分ごとに数える
    const runLetters = (parts) => Math.max(...parts.join('').split(/\s+/).map(visible));
    // 小さい「っ」のあとにひらがなが続く所(「終わっちゃっ|たら」「なっ|た」)は言葉の途中なので、ここでは分けない(2026-10-26 カゲあつくんの点検)
    const midSokuon = (parts, k) => /っ$/.test(parts[k - 1]) && /^[ぁ-ゖ]/.test(parts[k]);
    const chunks = [];
    const split = (g) => {
      if (runLetters(g.parts) <= JA_WRAP_LINE || g.parts.length < 2) { chunks.push(g.parts.join('')); return; }
      const total = visible(g.parts.join(''));
      let best = -1, bestScore = -1;
      for (let k = 1; k < g.parts.length; k++) {
        if (g.hard[k - 1] || midSokuon(g.parts, k)) continue;
        const left = visible(g.parts.slice(0, k).join('')), right = total - left;
        // どちらの側にも字(かな・漢字)を3字以上残す。決まった言い方(「いって|らっしゃい」)の中では分けない
        if (letters(g.parts.slice(0, k).join('')) < 3 || letters(g.parts.slice(k).join('')) < 3 || /^らっしゃ/.test(g.parts.slice(k).join(''))) continue;
        const score = (/[てで]$/.test(g.parts[k - 1]) ? 300 : /^[一-龯ァ-ヶ]/.test(g.parts[k]) ? 200 : 100) - Math.abs(left - right);
        if (score > bestScore) { bestScore = score; best = k; }
      }
      // 3字ずつ残せる所が無ければ、前だけ2字まで許す(「二度|おいしいってやつ。」)。後ろ(語尾)は3字を守る
      if (best < 0) for (let k = 1; k < g.parts.length; k++) {
        if (g.hard[k - 1] || midSokuon(g.parts, k)) continue;
        const left = visible(g.parts.slice(0, k).join('')), right = total - left;
        // 後ろは字が3字以上か、句読点も入れて4字以上(「せいいっぱい|でつ……。」)
        if (letters(g.parts.slice(0, k).join('')) < 2 || (letters(g.parts.slice(k).join('')) < 3 && right < 4) || /^らっしゃ/.test(g.parts.slice(k).join(''))) continue;
        if (100 - Math.abs(left - right) > bestScore) { bestScore = 100 - Math.abs(left - right); best = k; }
      }
      if (best < 0) { chunks.push(g.parts.join('')); return; }
      split({ parts: g.parts.slice(0, best), hard: g.hard.slice(0, best - 1) });
      split({ parts: g.parts.slice(best), hard: g.hard.slice(best) });
    };
    groups.forEach(split);
    // 道具が1語にした長いもの(「スパルタっていう」「チュートリアルって」)は、カタカナからひらがなへ変わる所で分ける
    for (let k = 0; k < chunks.length; k++) {
      const m = chunks[k].match(/^(.*[ァ-ヶー])([ぁ-ゖ].*)$/s);
      // 境目を含む部分(空白で区切った中)が7字を超えるときだけ分ける
      if (m && visible(m[1].split(/\s/).pop() + m[2].split(/\s/)[0]) > 7 && letters(m[1]) >= 2 && letters(m[2]) >= 2) chunks.splice(k, 1, m[1], m[2]);
    }
    return jaWrapUnbreak(jaKeepKanaRuns(s, chunks, segs, { visible, letters, inKeepWord, keepWordEnds: new Set(keepWords.map(([, b]) => b)) }));
  } catch { return s; }
};
// 丸ごと包むのは、吹き出しのいちばん狭い1行(本文104〜112pxで約10字)に入るものだけ(長いと字が吹き出しの外へ出る)。字の無い顔文字だけは14字まで
const jaKeepWhole = (seg) => ([...seg].length <= JA_WRAP_LINE || (!/[ぁ-ゖァ-ヶ一-龯A-Za-z0-9]/.test(seg) && seg.length <= 14))
  && (/[…‥～〜♡]/u.test(seg) || /[0-9０-９]・[0-9０-９]/.test(seg) /* 数の並び「2・4・6」。ブラウザは「・」のあとで折る */
    || /[A-Za-z0-9][.,:][ぁ-ゖァ-ヶ一-龯]/.test(seg) /* 英字の「.」のすぐあとのかな(「ver.があって」)。ブラウザは「.」のあとで折る(2026-12-08) */
    || /[—―]{2}[ぁ-ゖァ-ヶ一-龯]/.test(seg) /* 「——もしも、」。ブラウザは「——」のあとで折る(2026-12-08) */ || /\p{Extended_Pictographic}/u.test(seg) || /[」』？！?!][ぁ-ゖ笑ｗwW]/.test(seg) || /[。、][ぁぃぅぇぉっゃゅょ]/.test(seg)
  || !/[ぁ-ゖァ-ヶ一-龯A-Za-z0-9]/.test(seg) || /[(（][^()（）]*[^ぁ-ゖァ-ヶ一-龯ーA-Za-z0-9０-９\s、。・！？!?()（）][^()（）]*[)）]/.test(seg));
// かたまり1つを、折らない枠で包む所([字, true])とそのままの所([字, false])に分ける(jaWrap と検査 ja-wrap-lines-check.js が使う)。
// 空白で分けてから部分ごとに決める(空白をまたいで包むと、「大丈夫！ いってらっしゃい〜」が1行のまま吹き出しからはみ出した。2026-10-24)。
// 長い部分(「『MONSTERS』で」)は、かぎかっこの名前や、閉じかっこ・？・！とその前後の字だけを包む。「。って」「、っぽい」も(ブラウザは句点のあとを折る)。
// 「でつ……。」の三点リーダー、「……？💦」の終わりの絵文字も、手前の数字といっしょに包む(ブラウザはその手前を折る)
const JA_WRAP_TIGHT = /([「『][^「」『』\s]{1,8}[」』][ぁ-ゖ]{0,6}[！？!?、。…‥]*|(?:[ァ-ヶー]+|.)[」』？！?!][ぁ-ゖ笑ｗwW]{1,6}[！？!?、。…‥]*|.[。、][ぁぃぅぇぉっゃゅょ][ぁ-ゖ]{0,5}[！？!?、。…‥]*|[^\s…‥]{1,6}[…‥]+[。、！？!?]*(?:\p{Extended_Pictographic}|[♪♡✨])*\uFE0F?|[^\s]{1,3}[！？!?…]*(?:\p{Extended_Pictographic}|[♪♡✨])+\uFE0F?)/u;
const jaWrapPieces = (seg) => {
  const out = [];
  // 顔文字のかっこの中の空白((｡ ˘ω˘))では分けない
  for (const part of String(seg).split(/(\s+)(?![^(（]*[)）])/)) {
    if (!part) continue;
    if (/^\s+$/.test(part)) out.push([part, false]);
    else if (jaKeepWhole(part)) out.push([part, true]);
    // かぎかっこの名前は「「」からまとめて包む(「「ドラシ／ル」だって」と名前の中で折れた)。1行(10字)に入らないものは包まず、閉じかっこのあとで折れるのに任せる
    else if (/[」』？！?!][ぁ-ゖ笑ｗwW]|[。、][ぁぃぅぇぉっゃゅょ]|[…‥]|\p{Extended_Pictographic}|[♪♡✨]/u.test(part)) part.split(JA_WRAP_TIGHT).forEach((t, k) => {
      if (!t) return;
      if (k % 2 === 0 || [...t].length <= JA_WRAP_LINE) { out.push([t, k % 2 === 1]); return; }
      // 10字を超える「かぎかっこの名前+あとの字」は、名前だけを包む(「「チュートリア／ル」から」と名前の中で折れた)
      const m = t.match(/^([「『][^「」『』]+[」』])(.*)$/s);
      if (m && [...m[1]].length <= JA_WRAP_LINE) out.push([m[1], true], [m[2], false]); else out.push([t, false]);
    });
    else out.push([part, false]);
  }
  return out;
};
// 事件簿とクリスマスのお話の名前(JA_WRAP_NAME_KEEP)を、そのあとの助詞1字・句読点ごと切り出す([字, 名前か] の並び。jaWrap と検査 ja-wrap-lines-check.js が使う)。
//   名前だけを包むと、すぐあとで折れて「シュプール／で、」と助詞が行の頭に来た(2026-12-08)
const jaWrapNamePieces = (t) => {
  if (!JA_WRAP_NAME_KEEP.test(t)) return [[t, false]];
  const xs = t.split(JA_WRAP_NAME_SPLIT), out = [];
  for (let j = 0; j < xs.length; j++) {
    if (j % 2 === 0) { if (xs[j]) out.push([xs[j], false]); continue; }
    const tail = ((xs[j + 1] || '').match(/^(?:[はがをにでとものへや](?![ぁ-ゖ]))?[、。！？!?」』）)]*/) || [''])[0];
    if (tail) xs[j + 1] = xs[j + 1].slice(tail.length);
    out.push([xs[j] + tail, true]);
  }
  return out;
};
const jaWrap = (text) => {
  // 文字でない物が来たときの守り(2026-10-27 MFバトルカードのトップの吹き出しに「[object Object]」が出た)。
  //   画面の部品(React の要素)はそのまま出す。{ text } の形なら text を使う。ほかは出さない
  if (text && typeof text === 'object') {
    if (React.isValidElement(text) || Array.isArray(text)) return text;
    text = typeof text.text === 'string' ? text.text : '';
  }
  const s = jaWrapPoints(text);
  if (typeof s !== 'string' || !s.includes('\u200B')) return jaGlueOpen(s);
  // ブラウザは「…」「～」「♡」・絵文字・顔文字の手前や中を、印が無くても折り目として扱う。「入れんのじゃ／……」「(っ`･／ω･´)」と
  // 崩れないよう、それを含む14字までのかたまりは折らずに置く(2026-10-24。見えない字は足さない)
  const keep = (t, k) => <span key={k} data-ja-keep style={{ whiteSpace: 'nowrap' }}>{t}</span>;
  // 空白で始まるかたまりの手前には印(<wbr>)を置かない。空白はもともと折れるうえ、「折らない枠」+<wbr>+「空白で始まる字」の並びで
  // Chromium が落ちた(行の長さをそろえる text-wrap: balance・pretty のとき。2026-10-24 台詞「本当に極限…！ (>人<;)」で見つけた)
  // 事件簿とクリスマスのお話の名前(JA_WRAP_NAME_KEEP)は、ひとかたまりの箱で包む(「ペンション・／シュプール」ブラウザは「・」のあとで折る。2026-11-27 r1126-078)。
  //   箱は行の幅より広くならず(inline-block・max-width。目に見えない1px未満のはみ出しで名前を割らないよう1pxだけゆとり)、名前が1行に入らない狭い吹き出しのときだけ箱の中の「・」のあとで折れる
  //   (ずっと折らない枠だと、狭い吹き出しで名前が枠の外へはみ出した。2026-12-08)
  const names = (t, k) => (JA_WRAP_NAME_KEEP.test(t) ? jaWrapNamePieces(t).map(([x, isName], j) => (isName
    ? <span key={`${k}n${j}`} data-ja-keep style={{ display: 'inline-block', width: 'max-content', maxWidth: 'calc(100% + 1px)' }}>{x.split(/(?<=・)/).map((y, q) => <React.Fragment key={q}>{q > 0 && <wbr/>}<span style={{ whiteSpace: 'nowrap' }}>{y}</span></React.Fragment>)}</span>
    : jaGlueOpen(x))) : jaGlueOpen(t));
  return s.split('\u200B').map((seg, i) => <React.Fragment key={i}>{i > 0 && !/^\s/.test(seg) && <wbr/>}{jaWrapPieces(seg).map(([t, kp], k) => (kp ? keep(t, k) : names(t, k)))}</React.Fragment>);
};
// iPhone(WebKit)は、word-break:keep-all のとき開きかっこのすぐあとで折る(「代わりに「／超越ポイント」」。Chromium は折らない。2026-12-24 計測)。
//   見えない字(U+2060)では止まらないので、かっこと次の1字を折らない枠で包む。auto-phrase を知らないブラウザだけ(Chromium の出方は変えない)。検査が jaWrap の手前を切り出して動かすので、ここ(後ろ)に置く
const JA_OPEN_GLUE = (() => { try { return typeof window !== 'undefined' && !!(window.CSS && window.CSS.supports) && !window.CSS.supports('word-break', 'auto-phrase'); } catch { return false; } })();
const jaGlueOpen = (t) => (JA_OPEN_GLUE && typeof t === 'string' && /[「『（(【]\S/.test(t)
  ? t.split(/([「『（(【]+[^\s「『（(【])/u).map((x, k) => (k % 2 ? <span key={k} style={{ whiteSpace: 'nowrap' }}>{x}</span> : x)) : t);
// 太字(<b>)などが混ざった文用。文字の部分だけを jaWrap に通す(2026-10-26 マスモン設定「金色のノー／ツに」)。JA_WRAP_STYLE と一緒に使う
const jaWrapParts = (...parts) => parts.map((p, i) => <React.Fragment key={i}>{typeof p === 'string' ? jaWrap(p) : p}</React.Fragment>);
// textWrap:'wrap' … 画面全体の text-wrap:pretty(index.html)と anywhere が組み合わさると、語の中へ1字だけ動かすことがある(「スキッ／プ」)ので外す
const JA_WRAP_STYLE = Object.freeze({ wordBreak: 'keep-all', overflowWrap: 'anywhere', textWrap: 'wrap' });
// 短い説明・札向け(2026-10-21 社長決定・改善部の見直しの洗い出し)。言葉の切れ目で折り、行の長さもそろえる
// (「音が出ないと／き」「得意な曲を／見る」のように、最後の行に1〜2字だけ残らない)。jaWrap と一緒に使う
const JA_LABEL_STYLE = Object.freeze({ ...JA_WRAP_STYLE, textWrap: 'balance' });
// 大きな所持数を縮めて出す(2026-10-21 改善部の見直し N5「ダイヤが10桁になると HOME(320)の数が約6px まで縮む」)。
// 8桁まではそのまま(1,234,567 のように)。9桁(1億)からは「1.23億」「67.3億」「6,736億」、13桁からは「兆」で、上から3桁ぶん。
// 切り上げると持っていない数に見えるので、端は切り捨てる。保存値は変えない(出し方だけ)
// 1億未満の書式は、呼ぶたびに作らず1つを使い回す(toLocaleString() と同じ既定の書式。裏クイック中の HOME で毎秒十数回呼ばれる・2026-11-28 台帳 r1126-104 追記4)
let compactCountFmt = null;
// 点は WAVE ごとに掛け算で伸びて1e30 ほどにもなるので、垓より上の単位も持つ(「e+30」と出さない)。1万極からは出ない大きさなので、頭打ちの字にする(2026-12-26 r1226-089)
// 京(1万兆)・垓(1万京)まで同じ書き方(2026-12-26 r1223-951)。端は「上から3桁ぶんの単位」で先に割って切り捨てる(1.15兆 が 1.14兆 にならない)
const compactCount = (value) => {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n)) return '0';
  const a = Math.abs(n);
  const group = (x) => { try { if (!compactCountFmt) compactCountFmt = new Intl.NumberFormat(); return compactCountFmt.format(x); } catch (_) { return x.toLocaleString(); } };
  if (a < 1e8) return group(n);
  if (a >= 1e52) return `${n < 0 ? '-' : ''}9,999極以上`;
  const [unit, div] = [['極', 1e48], ['載', 1e44], ['正', 1e40], ['澗', 1e36], ['溝', 1e32], ['穣', 1e28], ['秭', 1e24], ['垓', 1e20], ['京', 1e16], ['兆', 1e12], ['億', 1e8]].find(u => a >= u[1]);
  const f = a >= div * 100 ? 1 : a >= div * 10 ? 10 : 100, k = Math.floor(a / (div / f) * (div > 1e22 ? 1 + 1e-15 : 1)); // 1e22 より大きい単位は小数の数でぴったり表せず、割ると 2.5 が 2.4999… になる
  return `${n < 0 ? '-' : ''}${f === 1 ? group(k) : k / f}${unit}`;
};
// 設定「ダメージの表示」(2026-12-26 r1223-998 社長「ダメージ表記は設定で変えられるように」)。設定 → バトル設定と、戦いの中の歯車の両方から変えられる。
//   保存は新しいキー mh_battle_num_style_v1('short' / 'full')だけ。無い・壊れているときは 'short'(短く)。見せる字だけに効く
const BATTLE_NUM_STYLES = Object.freeze([
  { id: 'short', label: '短く', note: '2.17億 のように出す' },
  { id: 'full', label: '細かく', note: '217,812,183 のように出す' },
]);
const normalizeBattleNumStyle = (v) => (v === 'full' ? 'full' : 'short');
const BATTLE_NUM_STYLE = (() => {
  const KEY = 'mh_battle_num_style_v1';
  let style = 'short';
  try { style = normalizeBattleNumStyle(localStorage.getItem(KEY)); } catch (e) { style = 'short'; }
  return {
    get value() { return style; },
    set(next) { style = normalizeBattleNumStyle(next); try { localStorage.setItem(KEY, style); } catch (e) {} return style; },
  };
})();
const BATTLE_NUM_STYLE_DESC = '戦いの画面とWAVEリザルトで、1億からのダメージ・回復・ライフなどの出し方を選びます。「細かく」でも、狭くて字が読めない大きさになる所は短く出ます。ログは、いつも細かい数字です。スコアは設定にかかわらず細かい数字で、枠に入らない所だけ短く出ます。ダメージの計算は変わりません。';
// 戦いの数字の出し方(2026-12-26 r1223-951 社長「表記は億から変えて、ログでは細かく出るように」)。
//   見せる字だけ。計算・保存・ランキングへ送る値には使わない。
//   battleNumText … 文の中の4桁以上の数を、画面用(1億から短く)か full(ログ用・区切りつきの全部の桁)に直す。
//     keep … 直してはいけない言葉(数字の入ったマスモンの名前)
const battleNumText = (text, full = false, keep = null) => {
  const t = String(text ?? '');
  const name = Array.isArray(keep) ? keep.find(k => k && /\d{4}/.test(k) && t.includes(k)) : null;
  if (name) return t.split(name).map(part => battleNumText(part, full, keep.filter(k => k !== name))).join(name);
  return t.replace(/\d[\d,]*(?:\.\d+)?(?:e\+\d+)?/g, (m) => {
    const tail = m.endsWith(',') ? ',' : '', n = Number(m.replace(/,/g, ''));
    if (!(n >= 1000) || (n < 1e8 && m.includes('.'))) return m;
    return `${full ? battleFullNum(n) : compactCount(n)}${tail}`;
  });
};
// ログ用の細かい数。書式は compactCount と同じ1つを使い回す
const battleFullNum = (value) => { const n = Math.floor(Number(value)) || 0; if (Math.abs(n) >= 1e8) { if (!compactCountFmt) compactCount(0); if (compactCountFmt) return compactCountFmt.format(n); } return Math.abs(n) >= 1e8 ? n.toLocaleString() : compactCount(n); };
// 補正の割合(0.5 → 50)。1,000%までは小数1桁、そこから区切りつきの整数、1万%からは「192万」、1億%からは「2.17億」。
//   枠の隅の札は幅90pxほど(320幅)で、ダメージと同じ「1億から」だと画面の外へ出るので、割合だけ万から縮める
const battlePctNum = (rate, room = 0, base = 11) => {
  const p = Math.abs((Number(rate) || 0) * 100);
  if (p < 1000) return p.toFixed(1);
  if (BATTLE_NUM_STYLE.value === 'full' && battleNumEm(`+${battleFullNum(p)}%`) * Math.min(base, 10) <= room) return battleFullNum(p); // 「細かく」は、枠に入る桁まで
  if (p < 1e4 || p >= 1e8) return compactCount(p);
  const f = p >= 1e6 ? 1 : p >= 1e5 ? 10 : 100, k = Math.floor(p / (1e4 / f));
  return `${f === 1 ? compactCount(k) : k / f}万`;
};
// 「細かく」のとき、置ける幅(room・px)に1行で入る大きさまで字を縮める。min より小さくなる所は短い書き方にする。
//   build … 数の書き方(fmt)を受け取って文を返す関数。1億未満だけの文は、どちらの設定でも同じ字・同じ大きさのまま
const battleFit = (build, room, base, min = 10) => {
  const short = build(compactCount);
  if (BATTLE_NUM_STYLE.value !== 'full') return { t: short };
  const full = build(battleFullNum);
  if (full === short) return { t: short };
  const size = Math.min(base, Math.floor(room / battleNumEm(full) * 10) / 10);
  return size >= min ? { t: full, s: size < base ? size : undefined } : { t: short };
};
const BattleNum = ({ of, room, base, min = 10 }) => {
  const { t, s } = battleFit(typeof of === 'function' ? of : (fmt) => fmt(of), room, base, min);
  return s ? <span data-battle-num-fit style={{ fontSize: `${s}px` }}>{t}</span> : t;
};
// 戦いの列の幅・味方の枠1つの幅(px・見込み)。横の低い画面は左の6割弱が戦いの列
const battleColPx = () => { const w = typeof window === 'undefined' ? 390 : window.innerWidth, h = typeof window === 'undefined' ? 844 : window.innerHeight; return w > h && h <= 520 ? w * .58 : Math.min(w, 600); };
const battleSlotPx = () => (battleColPx() - 48) / 4;
const battleResultPx = () => { const w = typeof window === 'undefined' ? 390 : window.innerWidth, h = typeof window === 'undefined' ? 844 : window.innerHeight; return (w > h && h <= 520 ? w * .5 : Math.min(w, 448)) - 72; }; // WAVE の結果の札の中の幅(見込み)
// 「細かく」で敵の上限まで並べると名前が折れる桁(13桁から・狭い画面)では、上限を出さない(残りの割合は棒で分かる)
const battleHpMaxHidden = (max) => BATTLE_NUM_STYLE.value === 'full' && Number(max) >= 1e10 && battleColPx() < 600;
// 数字の札の字の幅(em)。枠の横幅から字の大きさの上限を決めるのに使う
const battleNumEm = (text) => { let w = 0; for (const c of String(text ?? '')) w += /\d/.test(c) ? .66 : /[,.!\s]/.test(c) ? .36 : c === '+' || c === '-' ? .66 : 1.02; return Math.max(1, w); };
// 縮めた数。押すと細かい数が小さな札で出る(2.5秒で消える)。縮めていないときはふつうの字のまま
const CompactCount = ({ value, className = '', style }) => {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => { if (!open) return undefined; const t = setTimeout(() => setOpen(false), 2500); return () => clearTimeout(t); }, [open]);
  const exact = (Math.floor(Number(value)) || 0).toLocaleString();
  const text = compactCount(value);
  if (text === exact) return <b className={className} style={style}>{text}</b>;
  return <b role="button" tabIndex={0} data-compact-count={exact} aria-label={exact} title={exact} className={`${className} relative cursor-pointer`} style={style}
    onClick={(e) => { e.stopPropagation(); setOpen(o => !o); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOpen(o => !o); } }}>
    {text}{open && <span data-compact-count-exact className="absolute right-0 top-full z-50 mt-1 whitespace-nowrap rounded-lg border border-amber-300/60 bg-slate-950 px-2 py-1 text-[12px] font-black text-amber-200 shadow-lg">{exact}</span>}
  </b>;
};
// ノーツの見本の絵(2026-10-21 社長「見た目とかちゃんとわかるようにしてほしい」)。ヘルプの表と助手のおしゃべりで使う。
// 絵は演奏画面と同じ描き方(data/rhythm-mode.js の rhythmDrawNoteSwatch)で描く。手描きの絵や写真は使わない。kind は RHYTHM_NOTE_SWATCH_KINDS の id
// look を渡すと、その見た目(ノーツの色の組など)で描く(オプションの見本・2026-11-07)。渡さなければいまの見た目
const RhythmNoteSwatch = ({ kind, width = 54, height = 42, className = '', look = null }) => {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const c = ref.current;
    if (!c || typeof rhythmDrawNoteSwatch !== 'function') return;
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    c.width = Math.round(width * dpr); c.height = Math.round(height * dpr);
    const g = c.getContext('2d');
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, width, height);
    if (look && typeof rhythmDrawNoteSwatchWith === 'function') rhythmDrawNoteSwatchWith(look, g, kind, width, height);
    else rhythmDrawNoteSwatch(g, kind, width, height);
  }, [kind, width, height, look ? JSON.stringify(look) : '']);
  const label = ((typeof RHYTHM_NOTE_SWATCH_KINDS !== 'undefined' ? RHYTHM_NOTE_SWATCH_KINDS : []).find(k => k.id === kind) || {}).label || kind;
  return <canvas ref={ref} data-rhythm-note-swatch={kind} role="img" aria-label={`${label}の見た目`} className={className} style={{ display: 'block', width, height }} />;
};
// 数を直接打ち込む欄(2026-10-19 社長「マーケットのアイテムは直接数値入力で買えるようにしよう！」、
// 2026-10-20「個数系のやつは基本的に直接入力があったほうがいいね」)。★個数・回数・枚数を選ぶ所は、この欄を使う
//   (−/＋/MAX のボタンは呼ぶ側に並べたまま。tools/boot/count-input-check.js が見張る)
// ・数字のキーボード(inputMode=numeric)。字は20px(16px未満だと iPhone で欄を押したときに画面が拡大される)
// ・打っている途中でも、数として読めたら min〜max にそろえてすぐ onChange へ渡す(合計などの表示が追いつく)
// ・空・min未満のあいだは min として数え、max を超えたら max にそろえる。小数は点より前だけ。全角数字も読む
// ・onShort(true/false) … 欄が空か min 未満の字のあいだ true。決めるボタンを止める所(下の useCountGuard)が使う
// ・欄に出すのは、打った字がいまの数と合うときだけ打った字、合わなければいまの数(−/＋ を押したら数が出し直される)
const countInputClamp = (n, min, max) => Math.min(Math.max(min, n), Math.max(min, max));
const CountInput = ({ value, max, min=1, onChange, onShort=null, unit='', label='数', className='', disabled=false, dataAttrs={} }) => {
  const safeMin=Math.max(0, Math.floor(Number(min)||0));
  const safeMax=Math.max(0, Math.floor(Number(max)||0));
  const current=countInputClamp(Math.floor(Number(value)||safeMin), safeMin, safeMax);
  const [draft,setDraft]=React.useState(null);
  const readDraft=(raw)=>{
    const digits=String(raw||'').split(/[.,．。]/)[0].replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/[^0-9]/g,'');
    const n=parseInt(digits,10);
    return { digits, n:Number.isFinite(n)?n:null };
  };
  const type=(raw)=>{
    const { digits, n }=readDraft(raw);
    if(onShort) onShort(n===null||n<safeMin);
    if(n!==null&&n>Math.max(safeMin,safeMax)) { const top=Math.max(safeMin,safeMax); setDraft(String(top)); onChange&&onChange(top); return; }
    setDraft(digits);
    onChange&&onChange(countInputClamp(n===null?safeMin:n, safeMin, safeMax));
  };
  const draftMatches=draft!==null&&countInputClamp(readDraft(draft).n??safeMin, safeMin, safeMax)===current;
  const shown=draftMatches?draft:String(current);
  // 空・0 のまま「+」などで数が決まったら、欄を離れるのを待たずに「足りない」を解く(ボタンを押しても欄が選ばれたままの端末がある)
  React.useEffect(()=>{ if(draft!==null&&!draftMatches){ setDraft(null); if(onShort) onShort(false); } },[draft,draftMatches]);
  return <input type="text" inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="off" data-quantity-input {...dataAttrs}
    aria-label={`${label}（${safeMin.toLocaleString()}〜${Math.max(safeMin,safeMax).toLocaleString()}${unit}）`}
    disabled={disabled||safeMax<safeMin||safeMax<=0} value={shown} onChange={(e)=>type(e.target.value)}
    onFocus={(e)=>e.target.select()} onBlur={()=>{ setDraft(null); if(onShort) onShort(false); }} onKeyDown={(e)=>{ if(e.key==='Enter') e.currentTarget.blur(); }}
    style={{fontSize:20,...(shown.length>9?{fontSize:16}:{})}} className={`min-h-[44px] min-w-0 rounded-xl border border-white/20 bg-black/40 px-1 text-center font-black font-mono text-white outline-none focus:border-amber-300 disabled:opacity-40 ${className}`}/>;
};
// 数の欄が空・0 のあいだは決めさせない(2026-12-26)。欄は離れると最小の数へそろうので、そのまま「購入する」を押した指で1個の注文が通っていた。
//   onShort … CountInput / QuantityStepper へ渡す  /  press … 決めるボタンへ広げて渡す(押し始めに欄が空・0 だったかを覚える)
//   guard(fn) … 押したときの処理。押し始めか今が空・0 なら fn を呼ばない(次の1回は、そろえた数で決められる)。「1個以上」の知らせ(note)は、欄が空・0 のあいだだけ
//               止めた直後の0.5秒は、続けて押された2回目も受けない(止まったと気づく前の連打で1個の注文が通らないように)
//   ★ボタンを disabled にしない。disabled だと押し始めが届かず、欄を離れて押せるように戻ったところへ同じ指の click が落ちる端末がある
const COUNT_GUARD_HOLD_MS = 500;
const useCountGuard = () => {
  const [short,setShort]=React.useState(false);
  const shortRef=React.useRef(false), pressRef=React.useRef(false), holdRef=React.useRef(0);
  return {
    short, note:short, // 「1個以上」の赤い字。欄が1以上へ戻ったら、すぐ消す(r1226-063)
    onShort:(v)=>{ shortRef.current=!!v; setShort(!!v); },
    press:{ onPointerDown:()=>{ pressRef.current=shortRef.current; }, 'aria-disabled':short||undefined, style:short?{opacity:.45}:undefined },
    guard:(fn)=>()=>{
      const stop=shortRef.current||pressRef.current; pressRef.current=false;
      if(stop){ holdRef.current=Date.now()+COUNT_GUARD_HOLD_MS; return; }
      if(Date.now()<holdRef.current) return;
      fn();
    },
  };
};
// value は 1〜max に収めてから onChange へ渡す。max が 0 のときは何も増やせない(MAX も押せない)
// 数の欄は真ん中に広く取る(2026-12-26。5つに等分していて、縦320で「12345」が「123」に見えた)。欄が空・0 のまま −/＋/MAX を押したら、欄を出し直して数とそろえる
const QuantityStepper = ({ value, max, onChange, onShort=null, unit='個', maxClass='' }) => {
  const [inputKey,setInputKey]=React.useState(0);
  const shortRef=React.useRef(false);
  const noteShort=(v)=>{ shortRef.current=v; if(onShort) onShort(v); };
  const safeMax=Math.max(0, Math.floor(Number(max)||0));
  const count=Math.min(Math.max(1, Math.floor(Number(value)||1)), Math.max(1, safeMax));
  const setCount=(next)=>onChange&&onChange(Math.min(Math.max(1, next), Math.max(1, safeMax)));
  const settle=(e)=>{ if(shortRef.current&&e.target.closest('button')){ noteShort(false); setInputKey(k=>k+1); } };
  const longMax=`${safeMax.toLocaleString()}${unit}`.length>7;
  const stepClass='mh-button mh-button-secondary min-h-[44px] rounded-xl bg-slate-800 font-black active:scale-95 disabled:opacity-30';
  return <>
    <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,2.8fr)_minmax(0,1fr)] items-center gap-2" onClick={settle}>
      <button type="button" disabled={count<=1} onClick={()=>setCount(count-1)} className={stepClass}>-1</button>
      <CountInput value={count} max={safeMax} onChange={setCount} unit={unit} className="w-full" key={inputKey} onShort={noteShort}/>
      <button type="button" disabled={count>=safeMax} onClick={()=>setCount(count+1)} className={stepClass}>+1</button>
      <button type="button" disabled={count<=1} onClick={()=>setCount(count-10)} className={stepClass}>-10</button>
      <button type="button" disabled={safeMax<=0} onClick={()=>setCount(safeMax)} className={`mh-button mh-button-secondary min-h-[44px] whitespace-nowrap rounded-xl px-1 font-black active:scale-95 disabled:opacity-30 ${longMax?'text-[11px]':''} ${maxClass}`}>MAX（{safeMax.toLocaleString()}{unit}）</button>
      <button type="button" disabled={count>=safeMax} onClick={()=>setCount(count+10)} className={stepClass}>+10</button>
    </div>
  </>;
};
// 名前を入れる窓(2026-10-05)。ブリーダー名とマスモンの名前の窓が、ほぼ同じ作りで別々に手書きされ、
// ボタンが44pxに届かず、取りやめが「戻る」になっていた。外側を押すと取りやめる。
//   zIndex … 呼ぶ側の重なり順をそのまま渡す(値は変えない。窓どうしの前後が変わるため)
const NameEditModal = ({ title, value, onChange, maxLength, onCancel, onSave, border = 'border-indigo-400/70', zIndex = MODAL_Z.dialog }) => (
  <ModalFrame label={title} border={border} onClose={onCancel} narrow zIndex={zIndex}>
    <h3 className="mh-win-hd text-center text-base font-black text-white">{title}</h3>
    <input type="text" value={value} onChange={e => onChange(e.target.value)} maxLength={maxLength} aria-label={title}
      onKeyDown={e => { if (e.key === 'Enter') onSave(); }}
      className="mt-3 w-full min-h-[48px] rounded-xl border border-slate-600 bg-black/50 p-3 text-center font-bold text-white outline-none focus:border-amber-300"/>
    <p className="mt-1 text-right text-[10px] font-bold text-slate-500">{String(value || '').length} / {maxLength}文字</p>
    <PlateRow className="mt-3">
      <ModalCloseButton onClick={onCancel} label="キャンセル"/>
      <PlateButton wide onClick={onSave}>保存</PlateButton>
    </PlateRow>
  </ModalFrame>
);
// 確認の窓。title は問いかけ、message は何が起きるか(取り消せるかどうかも書く)。
// danger のときは決定ボタンを危険な操作の型(mh-button-danger)にする(削除など、元に戻せない操作)
// label … 題に部品を渡す時の、読み上げの字
// cancelLabel … 控えのボタンの字(「いいえ」「戦いを続ける」など)/ children … 文の下に足す物
// outside=false … 窓の外を押しても閉じない / busy … 処理中(両方のボタンを押せなくする)。busyLabel はその間の字
const ConfirmSheet = ({ title, message='', confirmLabel='OK', danger=false, onConfirm, onCancel, zIndex=MODAL_Z.confirm, outside=true, busy=false, busyLabel='', cancelLabel='キャンセル', children=null, label='' }) => (
  <ModalFrame label={label||title} border={danger?'border-red-400/70':'border-amber-400/70'} onClose={outside?onCancel:null} zIndex={zIndex}>
    <h3 data-confirm-sheet className={`mh-win-hd${danger?' danger':''} text-center text-base font-black leading-snug ${danger?'text-red-200':'text-amber-200'}`} style={JA_LABEL_STYLE}>{typeof title==='string'?jaWrap(title):title}</h3>
    {/* 1行の文は真ん中・折れる文は左そろえ(w-fit で箱ごと真ん中へ) */}
    {message&&<p className="mx-auto mt-3 w-fit whitespace-pre-line text-[13px] font-bold leading-relaxed text-slate-200" style={JA_WRAP_STYLE}>{typeof message==='string'?jaWrap(message):message}</p>}
    {children}
    {/* 足は「キャンセル(左・副)/ 決める(右・主)」の順(ui-rules §14)。消す操作は赤の板(2026-12-06 束1) */}
    {/* 決める字が長い(7字以上)ときは 320 幅で収まらないので、縦に2段(上が決める) */}
    {String(confirmLabel).length > 6
      ? <div className="mt-4 grid grid-cols-1 gap-2"><PlateButton wide tone={danger ? 'danger' : 'gold'} disabled={busy} onClick={onConfirm}>{busy && busyLabel ? busyLabel : confirmLabel}</PlateButton><ModalCloseButton onClick={onCancel} disabled={busy} label={cancelLabel}/></div>
      : <PlateRow className="mt-4"><ModalCloseButton onClick={onCancel} disabled={busy} label={cancelLabel}/><PlateButton wide tone={danger ? 'danger' : 'gold'} disabled={busy} onClick={onConfirm}>{busy && busyLabel ? busyLabel : confirmLabel}</PlateButton></PlateRow>}
  </ModalFrame>
);

// 出たばかりのボタンを、続けて押した指で押させない(2026-12-26)。
//   案内のページが替わると、前の「次へ」のあった所に「今は見ない」が来て、続けて押すと読む前に断っていた。
//   key … ページが替わると変わる値  /  返す hold(fn) … 押したときの処理。出てから0.5秒と、速い連打(0.3秒より短い間)のあいだは fn を呼ばない
//   ★延ばすのは速い連打だけ。0.5秒ずつ延ばすと、ふつうの速さで押し続けた人がいつまでも進めない
const FRESH_PRESS_HOLD_MS = 500, FRESH_PRESS_REPEAT_MS = 300;
const useFreshPressHold = (key) => {
  const last=React.useRef(null), until=React.useRef(0);
  if(last.current!==key){ last.current=key; until.current=Date.now()+FRESH_PRESS_HOLD_MS; }
  return (fn)=>(...args)=>{ const now=Date.now(); if(now<until.current){ until.current=Math.max(until.current,now+FRESH_PRESS_REPEAT_MS); return undefined; } return fn(...args); };
};

// ==================== 強化フェーズ(WAVEクリア後の画面)の共通部品 ====================
// WAVEをクリアしてから次のバトルが始まるまでに、トレーニング・供モン・配置・固有技・
// アシストカードの画面が WAVE によって 1〜5 枚続く。どこまで進んで、あと何枚あるのかが
// 分からなかったので、各画面の上に同じ形の並びを出す(並びは postWavePhasePlan が組む)。
// 画面ごとの識別色もここで決める(背景の光・並びの「いまここ」の色)。
const PHASE_STEP_LABELS = Object.freeze({
  training:'トレーニング', growth:'自動成長', ally:'供モン', slot:'配置', skill:'固有技', teaching:'アシストカード', hero:'勇者モン',
});
const PHASE_ACCENT_RGB = Object.freeze({
  training:'251,191,36', growth:'45,212,191', ally:'129,140,248', slot:'129,140,248', skill:'245,158,11', teaching:'192,132,252', hero:'129,140,248',
});
const phaseAccentRgb = (id) => PHASE_ACCENT_RGB[id] || '148,163,184';
// 手順の並び。plan に current が無いとき(ラン開始時の配置・アシストカードなど)は何も出さない。
//   plan     … ['training','ally',…](postWavePhasePlan の戻り値)
//   current  … いまの画面の id
//   nextWave … 並びの最後に「⚔ WAVE n」と出す(省略可。段が4つ以上のときは幅が足りないので出さない)
// ★iPhone SE の幅(375px)でも1行に収める。済んだ段は名前を出さず ✓ の丸だけにする
//   (名前は読み上げ用の aria-label と title に残す)。5段+WAVE を全部名前で並べると2行に折れていた
// ==== トレーニング完了の演出(強化フェーズ) ====
// 決定を押したあとに出る。1体ずつ「いくつから いくつになったか」を、数字が駆け上がる動きで見せる。
//   entries … [{ key, name, imgUrl, baseId, colors, emoji, rows:[{ key, label, before, after }] }]
//   ms      … この画面を出している時間(バトル速度で縮む)。数字の駆け上がる時間もこれに合わせる
// 動きはすべて1回きり(動き続けるものは置かない)。prefers-reduced-motion のときは最後の値をそのまま出す。
const TRAINING_FX_STATS = {
  hp:   { tint:'text-pink-300',    bar:'bg-pink-400',    glow:'244,114,182', Icon:'Heart' },
  atk:  { tint:'text-red-300',     bar:'bg-red-400',     glow:'248,113,113', Icon:'Sword' },
  def:  { tint:'text-emerald-300', bar:'bg-emerald-400', glow:'52,211,153',  Icon:'ShieldCheck' },
  guts: { tint:'text-amber-300',   bar:'bg-amber-400',   glow:'251,191,36',  Icon:'Sparkles' },
};
const TrainingCountUp = ({ from, to, delay = 0, duration = 900, format = null }) => {
  const [value, setValue] = React.useState(from);
  const holderRef = React.useRef(null);
  React.useEffect(() => {
    let reduce = false;
    try { reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
    // バトル設定の「数字が増える動き」がオフのときは、最初から最後の値を出す
    try { if (holderRef.current && holderRef.current.closest('[data-mh-count-up="OFF"]')) reduce = true; } catch (e) {}
    if (reduce || from === to) { setValue(to); return undefined; }
    setValue(from);
    let raf = 0;
    let startAt = 0;
    // 毎コマは数字の文字だけを直接書き換え、終わったときに1回だけ React の値をそろえる(2026-11-28 r1126-098)。
    //   毎コマ setState で描き直すと、レイドのダメージの演出のように重い飾り(文字の塗り・影・揺れ)と重なる所でコマが落ちた
    const fmt = (v) => String(format ? format(v) : v);
    const timer = setTimeout(() => {
      const tick = (now) => {
        if (!startAt) startAt = now;
        const t = Math.min(1, (now - startAt) / Math.max(1, duration));
        const eased = 1 - Math.pow(1 - t, 3);
        const v = Math.round(from + (to - from) * eased);
        // React が作った文字の部品(firstChild)の中身だけを替える(部品を入れ替えると、あとで React が値を書いても画面に出なくなる)
        const node = holderRef.current && holderRef.current.firstChild;
        // 文字の部品が無い(format が文字以外を返した等)ときは、前と同じく React で描き直す
        if (!node || node.nodeType !== 3) { setValue(v); if (t < 1) raf = requestAnimationFrame(tick); return; }
        if (t >= 1) { node.nodeValue = fmt(to); setValue(to); return; }
        const text = fmt(v);
        if (node.nodeValue !== text) node.nodeValue = text;
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, Math.max(0, delay));
    return () => { clearTimeout(timer); if (raf) cancelAnimationFrame(raf); };
  }, [from, to, delay, duration]);
  return <span ref={holderRef}>{format ? format(value) : value}</span>;
};
// 大きな数字を、枠の幅に収まるように字の大きさを自動で縮める入れ物(はみ出し防止)。
//   finalText … 最後に出る文字。これの幅で縮み方を決める(数え上げの途中は短いので、縮み方は途中で変わらない)
//   子 … 実際に出す数字(TrainingCountUp など)。親の字の大きさ(em)を基準に、倍率だけ掛ける。無ければ finalText を出す
//   hug … 中身に合わせて幅が決まる箱(難易度の札)に入れる時。数字の長さで箱が広がらないよう、幅の計算に入らない形(width:0・min-width:100%)で置く
//   line … 行の高さ。ただの字をこれに置き換えた所は 'inherit'(元の行の高さのまま。1.1 にすると、短い点でも下の物が数ピクセルずれる)
//   short・min … 縮めた字が min(px)より小さくなる時は、子の代わりに short(「43.1垓」など)を出す(2026-12-26 r1226-089)
const FitNumber = ({ finalText, children, className = '', style = null, short = null, min = 10, hug = false, line = 1.1 }) => {
  const shortRef = React.useRef(null);
  const [useShort, setUseShort] = React.useState(false);
  const outerRef = React.useRef(null);
  const sizerRef = React.useRef(null);
  const [scale, setScale] = React.useState(1);
  const text = String(finalText == null ? '' : finalText);
  React.useLayoutEffect(() => {
    const fit = () => {
      const o = outerRef.current, z = sizerRef.current;
      if (!o || !z) return;
      const avail = o.clientWidth;
      let need = z.scrollWidth, cut = false;
      if (!(avail > 0) || !(need > 0)) return;
      if (shortRef.current && need > avail && (parseFloat(getComputedStyle(o).fontSize) || 0) * avail / need < min) { cut = true; need = shortRef.current.scrollWidth; }
      setUseShort(cut);
      const next = need > avail ? Math.max(0.05, Math.floor((avail / need) * 1000) / 1000) : 1;
      setScale(prev => (Math.abs(prev - next) < 0.002 ? prev : next));
    };
    fit();
    let ro = null;
    try { if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(fit); ro.observe(outerRef.current); } } catch (e) {}
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); if (ro) ro.disconnect(); };
  }, [text, short, min]);
  const hidden = { position: 'absolute', left: 0, top: 0, width: 0, height: 0, overflow: 'hidden', visibility: 'hidden', whiteSpace: 'nowrap', pointerEvents: 'none' };
  return (
    <div ref={outerRef} data-fit-number data-fit-number-short={useShort ? text : undefined} className={`relative ${hug ? '' : 'w-full min-w-0'} ${className}`} style={hug ? { ...style, width: 0, minWidth: '100%' } : style || undefined}>
      <span ref={sizerRef} aria-hidden="true" style={hidden}>{text}</span>
      {short !== null && <span ref={shortRef} aria-hidden="true" style={hidden}>{short}</span>}
      <div data-fit-number-inner style={{ fontSize: `${scale}em`, whiteSpace: 'nowrap', lineHeight: line }}>{useShort ? short : children == null ? text : children}</div>
    </div>
  );
};
// 点の数(2026-12-26 r1226-089)。点は細かい数のまま出す決め(r1223-994)なので、入る所では全部の桁を出し、入らない所だけ短くする。
//   ScoreFit … 箱の幅を測る(縮めて min より小さくなる時だけ短く)。scoreText … 1行に名前などと並ぶ所。点に使ってよい幅(room・px)と字の大きさから決める
const ScoreFit = ({ value, unit = '', min = 10, children = null, ...rest }) => {
  const v = Number(value) || 0;
  return <FitNumber finalText={`${v.toLocaleString()}${unit}`} short={`${compactCount(v)}${unit}`} min={min} line={children == null ? 'inherit' : 1.1} {...rest}>{children}</FitNumber>;
};
const scoreText = (value, room, px = 10) => { const full = (Number(value) || 0).toLocaleString(); return battleNumEm(full) * px <= room ? full : compactCount(value); };
// 一覧の1行で、点に使ってよい幅(px)。名前が読める幅を残す
const scoreRowRoom = () => (Math.min(typeof window === 'undefined' ? 390 : window.innerWidth, 620) - 32) * .36;
// 「いくつから いくつへ」の1項目。元の値を小さく、新しい値を大きく(増えたぶんは駆け上がる)、増えた量を「+○○」で出す。
const PhaseGrowthCell = ({ row, d = 0, countMs = 900, compact = false, single = false, pace = 1 }) => { // pace … 倍速で全体を縮める時の速さ(44-reward-fx.jsx の useRewardFxPhase)
  const st = TRAINING_FX_STATS[row.key] || TRAINING_FX_STATS.hp;
  const Icon = { Heart, Sword, ShieldCheck, Sparkles }[st.Icon];
  const diff = row.after - row.before;
  // 1体ぶんの値だけを見せる形(タクティクスの合流など「元の値から増える」ものが無いとき)。0から値までを数える
  if (single) return (
    <div className="mh-ph-cell rounded-lg px-1 py-1.5 text-center font-mono">
      <span className="flex items-center justify-center gap-0.5 text-[8px] font-black text-slate-400 leading-none"><span className={st.tint}><Icon size={9}/></span>{row.label}</span>
      <span className={`mh-train-num block mt-1 font-black leading-tight ${compact ? 'text-[15px]' : 'text-[22px]'} ${st.tint}`} style={{'--d': `${d + countMs}ms`, '--glow': st.glow}}>
        <TrainingCountUp from={0} to={row.after} delay={d / pace} duration={countMs / pace}/>
      </span>
    </div>
  );
  return (
    <div className="mh-ph-cell rounded-lg px-1 py-1 text-center font-mono">
      <span className="flex items-center justify-center gap-0.5 text-[8px] font-black text-slate-400 leading-none"><span className={st.tint}><Icon size={9}/></span>{row.label}</span>
      <span className="block text-[9px] font-black text-slate-500 leading-tight mt-0.5">{row.before}<span className="text-slate-600"> →</span></span>
      <span className={`${diff > 0 ? 'mh-train-num ' : ''}block font-black leading-tight ${compact ? 'text-[15px]' : 'text-[22px]'} ${diff > 0 ? st.tint : 'text-slate-300'}`} style={diff > 0 ? {'--d': `${d + countMs}ms`, '--glow': st.glow} : undefined}>
        {diff > 0 ? <TrainingCountUp from={row.before} to={row.after} delay={d / pace} duration={countMs / pace}/> : row.after}
      </span>
      {diff > 0
        ? <span className={`mh-train-gain mt-0.5 mx-auto block w-fit rounded-full border border-white/20 bg-black/50 px-2 py-px text-[11px] font-black leading-tight ${st.tint}`} style={{'--d': `${d}ms`}}>+{diff}</span>
        : <span className="block text-[9px] font-black text-slate-600 leading-none mt-0.5">±0</span>}
    </div>
  );
};
// 新しい見た目(44-reward-fx.jsx)では、数字の駆け上がりと札の出るずれを短くして、全体を縮めても「そろってから読める時間」を前と同じに保つ
const rewardFxCountRate = (rate) => (homeRefreshOn() ? 0.25 : rate);
const rewardFxGapMs = (ms) => (homeRefreshOn() ? 140 : ms);
const TrainingResultFx = ({ effect }) => {
  const entries = Array.isArray(effect?.entries) ? effect.entries : [];
  const total = Math.max(600, Number(effect?.ms) || 2600);
  const countMs = Math.max(250, Math.min(1100, Math.round(total * rewardFxCountRate(0.4))));
  const compact = entries.length >= 3;
  const gap = rewardFxGapMs(260);
  const big = homeRefreshOn(); // 新しい見た目: モンスターを大きく出し、数字が上がり切る時に山を付ける
  const { ref, pace } = useRewardFxPhase(effect, 'train', entries.map((entry, i) => (entry.rows.some((x) => x.after > x.before) ? 350 + i * gap + 800 : 0)).filter(Boolean));
  const gained = entries.reduce((sum, entry) => sum + entry.rows.filter(row => row.after > row.before).length, 0);
  return (
    <div ref={ref} data-rf-still={big && rewardFxStill() ? '' : undefined} data-training-result-fx data-n={entries.length} className="mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 overflow-hidden" style={{'--ph':'251,191,36'}}>
      <div className="shrink-0 flex flex-col items-center gap-1">
        {effect.wave > 0 && <span className="mh-ph-plate">WAVE {effect.wave} CLEAR</span>}
        <div className="mh-ph-heading">
          <h2 className="mh-ph-title mh-train-title text-2xl font-black italic uppercase tracking-tighter leading-none">TRAINING COMPLETE</h2>
        </div>
        <div className="mh-train-sub text-[10px] font-black text-[#f3d27a]">{gained > 0 ? 'ステータスが成長しました！' : 'トレーニング完了'}</div>
      </div>
      <div className={`w-full max-w-sm min-h-0 flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`}>
        {entries.map((entry, ei) => {
          const base = 350 + ei * gap, peak = base + 800;
          return (
            <React.Fragment key={entry.key}>
            {big && entries.length === 1 && <RewardFxPeak mon={entry} at={peak} up={gained > 0}/>}
            <div className="mh-train-card mh-ph-panel relative overflow-hidden rounded-2xl px-2.5 py-2" style={{'--d': `${ei * gap}ms`, '--pk': `${peak}ms`}}>
              <span aria-hidden="true" className="mh-train-sweep" style={{'--d': `${base + 150}ms`}}/>
              <div className="relative flex items-center gap-2 mb-1.5">
                <span className={`${compact ? 'h-8 w-8' : 'h-14 w-14'} shrink-0 overflow-hidden rounded-full border border-white/15 bg-black/40 flex items-center justify-center`}>
                  {big && entries.length > 1 && <RewardFxPeak mon={entry} at={peak} up={entry.rows.some((x) => x.after > x.before)} small/>}{entry.imgUrl ? <DyedMonsterImage artRoom={big ? undefined : 1} baseId={entry.baseId} src={entry.imgUrl} alt="" masuColors={entry.colors} className="h-full w-full object-contain"/> : <span className="text-xl">{entry.emoji}</span>}
                </span>
                <b className={`min-w-0 truncate font-black text-white ${compact ? 'text-[12px]' : 'text-[16px]'}`}>{entry.name}</b>
              </div>
              <div className="relative grid grid-cols-4 gap-1.5">
                {entry.rows.map((row, ri) => (
                  <PhaseGrowthCell key={row.key} row={row} d={base + ri * 110} countMs={big ? peak - base - ri * 110 : countMs} compact={compact} pace={pace}/>
                ))}
              </div>
            </div>
            </React.Fragment>
          );
        })}
      </div>
      {effect.guard && <div className="mh-train-guard shrink-0 w-full max-w-sm rounded-2xl border border-sky-300/50 bg-sky-950/70 px-3 py-1.5 text-center" style={{'--d': `${350 + entries.length * gap + 300}ms`}}>
        <div className="text-[13px] font-black text-sky-200">🛡️ {effect.guard.title}</div>
        <div className="text-[9px] font-bold text-sky-100/80 leading-snug whitespace-pre-line">{helpWrap(effect.guard.text)}</div>
      </div>}
    </div>
  );
};

// ==== 供モン合流の演出 ====
//   effect … { name, imgUrl, baseId, colors, emoji, rows:[{key,label,before,after}], apt, wave, ms }
const AllyJoinFx = ({ effect }) => {
  const { ref, pace } = useRewardFxPhase(effect);
  const total = Math.max(600, (Number(effect?.ms) || 2600) * pace);
  const countMs = Math.max(250, Math.min(1100, Math.round(total * rewardFxCountRate(0.4))));
  const rows = Array.isArray(effect?.rows) ? effect.rows : [];
  return (
    <div ref={ref} data-ally-join-fx className="mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 overflow-hidden" style={{'--ph':'129,140,248'}}>
      <div className="shrink-0 flex flex-col items-center gap-1">
        <span className="mh-ph-plate">{effect.wave > 0 ? `WAVE ${effect.wave} CLEAR ・ ` : ''}新しい仲間が合流</span>
        <div className="mh-ph-heading"><h2 className="mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none">JOIN!</h2></div>
      </div>
      <div className="relative shrink-0 flex items-center justify-center" style={{'--ph':'243,210,122'}}>
        <span aria-hidden="true" className="mh-ph-rune"/>
        <span aria-hidden="true" className="mh-ph-floor"/>
        <div className="mh-phase-pop relative z-10 h-32 w-32 flex items-center justify-center" style={{animationDelay:'.15s'}}>
          {effect.imgUrl ? <DyedMonsterImage baseId={effect.baseId} src={effect.imgUrl} alt="" masuColors={effect.colors} className="h-full w-full object-contain drop-shadow-[0_0_24px_rgba(129,140,248,0.75)]"/> : <span className="text-7xl">{effect.emoji}</span>}
        </div>
      </div>
      <div className="mh-train-sub shrink-0 text-xl font-black text-white">{effect.name}<span className="text-slate-300 text-sm">が仲間になった！</span></div>
      <div className="mh-train-card mh-ph-panel relative w-full max-w-sm overflow-hidden rounded-2xl px-2.5 py-2" style={{'--d': '350ms'}}>
        <span aria-hidden="true" className="mh-train-sweep" style={{'--d': '500ms'}}/>
        <div className="relative mb-1 text-left text-[9px] font-black text-[#f3d27a]">{effect.single ? `${effect.name}のステータス` : 'パーティのステータス'}</div>
        <div className="relative grid grid-cols-4 gap-1.5">
          {rows.map((row, ri) => <PhaseGrowthCell key={row.key} row={row} d={450 + ri * 110} countMs={countMs} single={!!effect.single} pace={pace}/>)}
        </div>
        {effect.apt && <div className="mh-train-gain relative mt-1.5 text-center text-[10px] font-black text-cyan-300" style={{'--d': '1000ms'}}>{effect.single ? 'このモンスターの間合い適性' : '間合い適性'} {effect.apt}</div>}
      </div>
    </div>
  );
};

// ==== アシストカードを覚えた・強化したときの演出 ====
//   effect … { name, icon, id, fromLevel(-1=新規), toLevel, maxLevel, desc, ms }
const TeachingResultFx = ({ effect }) => {
  const { ref } = useRewardFxPhase(effect);
  const isUpgrade = effect.fromLevel >= 0;
  return (
    <div ref={ref} data-teaching-result-fx className="mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 overflow-hidden" style={{'--ph':'192,132,252'}}>
      <span className="mh-ph-plate">ASSIST CARD</span>
      <div className="mh-ph-heading"><h2 className="mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none">{isUpgrade ? 'POWER UP!' : 'NEW CARD!'}</h2></div>
      <div className="relative shrink-0 flex items-center justify-center" style={{'--ph':'243,210,122'}}>
        <span aria-hidden="true" className="mh-ph-rune"/>
        <span className="mh-phase-pop mh-ph-medal relative z-10 rounded-3xl p-2 leading-none" style={{animationDelay:'.15s'}}>{cardIconNode(effect.icon, 84, effect.id)}</span>
      </div>
      <div className="mh-train-sub text-lg font-black text-white">{effect.name}</div>
      <div className="flex items-center gap-2" aria-hidden="true" style={{'--mh-rc': '192,132,252', '--mh-rc2': '233,213,255'}}>
        {Array.from({ length: (effect.maxLevel || 2) + 1 }).map((_, i) => (
          <i key={i} className={`mh-ph-pip${i === effect.toLevel ? ' mh-train-gain' : ''}`} data-on={i <= effect.toLevel ? '' : undefined} style={i === effect.toLevel ? {'--d': '450ms'} : undefined}/>
        ))}
      </div>
      <div className="mh-train-gain text-[12px] font-black text-purple-200" style={{'--d': '450ms'}}>{isUpgrade ? `Lv.${effect.fromLevel} → Lv.${effect.toLevel} に強化！` : '新しく習得しました！'}</div>
      {effect.desc && <div className="mh-train-card mh-ph-panel w-full max-w-sm rounded-2xl px-3 py-2 text-[11px] font-bold leading-snug text-slate-100" style={{'--d': '300ms'}}>{helpWrap(effect.desc)}</div>}
    </div>
  );
};

// ==== 固有技を強化したあとの演出 ====
// 強化の画面から「アシストカードへ」進むときに、レベルが上がった技ごとに「Lv.いくつからいくつへ」と
// 技威力・消費ガッツの変化を見せる。段の目盛りは、上がった段が1つずつ光る。
//   effect … { changes:[{ key, monName, skillName, iconUrl, emoji, from, to, powerBefore, powerAfter, gutsBefore, gutsAfter }], ms }
const SkillResultFx = ({ effect }) => {
  const changes = Array.isArray(effect?.changes) ? effect.changes : [];
  const total = Math.max(600, Number(effect?.ms) || 2200);
  const countMs = Math.max(250, Math.min(900, Math.round(total * rewardFxCountRate(0.35))));
  const compact = changes.length >= 3;
  const gap = rewardFxGapMs(260), big = homeRefreshOn();
  const { ref, pace } = useRewardFxPhase(effect, 'skill', changes.map((_, i) => 1000 + i * gap));
  return (
    <div ref={ref} data-rf-still={big && rewardFxStill() ? '' : undefined} data-skill-result-fx data-n={changes.length} className="mh-phase mh-ph-bg absolute inset-0 flex flex-col items-center justify-center gap-3 p-3 overflow-hidden" style={{'--ph':'245,158,11'}}>
      <div className="shrink-0 flex flex-col items-center gap-1">
        <span className="mh-ph-plate">UNIQUE SKILL</span>
        <div className="mh-ph-heading"><h2 className="mh-ph-title mh-train-title text-3xl font-black italic uppercase tracking-tighter leading-none">SKILL UP!</h2></div>
      </div>
      <div className={`w-full max-w-sm min-h-0 flex flex-col ${compact ? 'gap-1.5' : 'gap-2.5'}`} style={big && changes.length > 4 ? { zoom: 4 / changes.length } : undefined}>{/* 引き継いだ技まで5つ以上上がった時は、縮めて1画面に入れる */}
        {changes.map((c, ci) => {
          const base = 300 + ci * gap, peak = base + 700;
          return (
            <React.Fragment key={c.key}>
            {big && changes.length === 1 && <RewardFxPeak mon={c.hero || {}} at={peak} up/>}
            <div className="mh-train-card mh-ph-panel relative overflow-hidden rounded-2xl px-3 py-2" style={{'--d': `${ci * gap}ms`, '--pk': `${peak}ms`}}>
              <span aria-hidden="true" className="mh-train-sweep" style={{'--d': `${base + 150}ms`}}/>
              <div className="relative flex items-center gap-2.5">
                <span className={`${compact ? 'h-9 w-9' : 'h-12 w-12'} shrink-0 overflow-hidden rounded-full border border-white/15 bg-black/40 flex items-center justify-center`}>
                  {big && changes.length > 1 && <RewardFxPeak mon={c.hero || {}} at={peak} small/>}{big && c.hero && c.hero.imgUrl ? <DyedMonsterImage artRoom={big ? undefined : 1} baseId={c.hero.baseId} src={c.hero.imgUrl} alt="" masuColors={c.hero.colors} className="h-full w-full object-contain"/> : c.iconUrl ? <img src={c.iconUrl} style={monsterArtStyle(c.iconUrl, undefined, "h-full w-full object-cover")} alt="" className="h-full w-full object-cover"/> : <span className="text-xl">{c.emoji || '⚡'}</span>}
                </span>
                <div className="min-w-0 flex-1 text-left">
                  <div className="truncate text-[9px] font-black text-amber-300 leading-tight">{c.monName}</div>
                  <div className={`truncate font-black text-white leading-tight ${compact ? 'text-[12px]' : 'text-[14px]'}`}>{c.skillName}</div>
                </div>
                <div className="shrink-0 text-right font-mono">
                  <div className="text-[9px] font-black text-slate-500 leading-tight">Lv.{c.from} →</div>
                  <div className="mh-train-num text-[20px] font-black text-amber-300 leading-tight" style={{'--d': `${big ? peak : base + 500}ms`, '--glow': '251,191,36'}}>Lv.{c.to}</div>
                </div>
              </div>
              <div className="relative mt-1.5 flex items-center gap-[6px] pl-0.5" aria-hidden="true" style={{'--mh-rc': '245,158,11', '--mh-rc2': '255,240,160'}}>
                {Array.from({ length: 8 }).map((_, i) => (
                  <i key={i} className={`mh-ph-pip${i >= c.from && i < c.to ? ' mh-train-gain' : ''}`} data-on={i < c.to ? '' : undefined} style={i >= c.from && i < c.to ? {'--d': `${base + 200 + (i - c.from) * 150}ms`} : undefined}/>
                ))}
              </div>
              <div className="relative mt-1.5 grid grid-cols-2 gap-1.5 font-mono">
                <div className="mh-ph-cell rounded-lg px-1.5 py-1 text-center">
                  <span className="block text-[8px] font-black text-slate-400 leading-none">技威力</span>
                  <span className="block text-[9px] font-black text-slate-500 leading-tight mt-0.5">{c.powerBefore} →</span>
                  <span className="mh-train-num block text-[17px] font-black text-red-300 leading-tight" style={{'--d': `${big ? peak : base + 300 + countMs}ms`, '--glow': '248,113,113'}}><TrainingCountUp from={c.powerBefore} to={c.powerAfter} delay={(base + (big ? 150 : 300)) / pace} duration={(big ? 550 : countMs) / pace}/></span>
                </div>
                <div className="mh-ph-cell rounded-lg px-1.5 py-1 text-center">
                  <span className="block text-[8px] font-black text-slate-400 leading-none">消費ガッツ</span>
                  <span className="block text-[9px] font-black text-slate-500 leading-tight mt-0.5">{c.gutsBefore} →</span>
                  <span className="block text-[17px] font-black text-amber-300 leading-tight">{c.gutsAfter}</span>
                </div>
              </div>
            </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

// ==== 強化フェーズの切り替わりの帯 ====
// 次の画面へ移るたびに、画面の真ん中を金の帯が横切って「いまから何の画面か」を一瞬だけ見せる。
// 操作は止めない(pointer-events: none)。見せるのは約0.9秒で、動き続けるものは無い。
const PHASE_BANNER_TITLES = Object.freeze({
  training:'TRAINING', growth:'AUTO GROWTH', ally:'NEW ALLY', slot:'FORMATION', skill:'UNIQUE SKILL', teaching:'ASSIST CARD', hero:'SELECT HERO',
});
const PhaseBanner = ({ phase, enabled }) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    // 出している途中で設定が切れたとき(超省エネに入ったときなど)は、表示を消すタイマーも一緒に止まるので、ここで消す
    if (!phase || !enabled) { lastRef.current = phase || null; setShown(null); return undefined; }
    if (lastRef.current === phase) return undefined;
    lastRef.current = phase;
    setShown({ phase, key: Date.now() });
    const timer = setTimeout(() => setShown(null), 950);
    return () => clearTimeout(timer);
  }, [phase, enabled]);
  if (!shown) return null;
  return (
    <div key={shown.key} data-phase-banner={shown.phase} aria-hidden="true" className="mh-banner" style={{'--ph': phaseAccentRgb(shown.phase)}}>
      <div className="mh-banner-band">
        <span className="mh-banner-sub">{PHASE_STEP_LABELS[shown.phase] || ''}</span>
        <b className="mh-banner-title">{PHASE_BANNER_TITLES[shown.phase] || ''}</b>
      </div>
    </div>
  );
};

// ==== WAVEのはじまりの演出 ====
// 敵が出てバトルが始まるたびに、画面の真ん中へ「WAVE ○」を一瞬だけ出す。最後のWAVE(10)はボス戦として赤く出す。
// 操作は止めない(pointer-events: none)。約1.5秒で、動き続けるものは無い。
const WaveIntro = ({ enabled, wave, enemyName, title = '' }) => {
  const [shown, setShown] = React.useState(null);
  const lastRef = React.useRef(null);
  React.useEffect(() => {
    // 出している途中で設定が切れたとき(超省エネに入ったときなど)は、表示を消すタイマーも一緒に止まるので、ここで消す
    if (!enabled || !(wave > 0)) { lastRef.current = null; setShown(null); return undefined; }
    const key = `${wave}:${enemyName || ''}:${title}`;
    if (lastRef.current === key) return undefined;
    lastRef.current = key;
    setShown({ wave, name: enemyName || '', title, key: Date.now() });
    const timer = setTimeout(() => setShown(null), 1500);
    return () => clearTimeout(timer);
  }, [enabled, wave, enemyName, title]);
  if (!shown) return null;
  const boss = !shown.title && shown.wave >= 10;
  return (
    <div key={shown.key} data-wave-intro={shown.wave} aria-hidden="true" className={`mh-waveintro${boss ? ' mh-waveintro-boss' : ''}`}>
      <div className="mh-waveintro-line"/>
      <div className="mh-waveintro-body">
        <span className="mh-waveintro-sub">{boss ? 'FINAL BOSS' : 'BATTLE START'}</span>
        <b className="mh-waveintro-title">{shown.title || `WAVE ${shown.wave}`}</b>
        {shown.name && <span className="mh-waveintro-name">VS {shown.name}</span>}
      </div>
      <div className="mh-waveintro-line"/>
    </div>
  );
};

// ==== ラン終了(CHAMPION)の紙ふぶき ====
// 位置・色・遅れは番号から決める(描くたびに変わらないように)。1回だけ降って、あとは何も動かない。
const EndConfetti = ({ count = 22 }) => (
  <div aria-hidden="true" className="mh-confetti">
    {Array.from({ length: count }).map((_, i) => (
      <i key={i} style={{'--x': `${(i * 37) % 100}%`, '--d': `${(i % 7) * 140}ms`, '--r': `${(i % 5) * 140 - 280}deg`, '--c': ['#fde68a', '#f9a8d4', '#a5f3fc', '#fff', '#fdba74'][i % 5]}}/>
    ))}
  </div>
);

// ==== クイックの成長・合流の1行(元の値 → 新しい値が駆け上がり、増えた量を出す) ====
const QuickGrowthRow = ({ st, index }) => {
  const diff = st.after - st.before;
  const d = 250 + index * 130;
  return (
    <div className={`flex items-center gap-2 px-4 py-2 ${index > 0 ? 'border-t border-white/5' : ''}`}>
      <span className="w-14 shrink-0 text-left text-[11px] font-black text-slate-400">{st.label}</span>
      <span className="flex-1 text-right font-mono text-[13px] text-slate-300">{st.before.toLocaleString()}</span>
      <span className="shrink-0 text-[11px]" style={{color:'#2dd4bf'}}>→</span>
      <span className={`${diff > 0 ? 'mh-train-num ' : ''}flex-1 text-left font-mono text-[15px] font-black text-white`} style={diff > 0 ? {'--d': `${d + 800}ms`, '--glow': '45,212,191'} : undefined}>
        {diff > 0 ? <TrainingCountUp from={st.before} to={st.after} delay={d} duration={800} format={v => v.toLocaleString()}/> : st.after.toLocaleString()}
      </span>
      <span className={`${diff > 0 ? 'mh-train-gain ' : ''}w-16 shrink-0 text-right font-mono text-[11px] font-black`} style={{color: diff > 0 ? '#5eead4' : '#64748b', ...(diff > 0 ? {'--d': `${d}ms`} : {})}}>{diff > 0 ? `+${diff.toLocaleString()}` : '±0'}</span>
    </div>
  );
};

// ==== 敵を倒した瞬間の演出 ====
// 敵のライフが尽きたら、白い閃光と「VICTORY!」を出してから WAVE リザルトへ進む。最後のWAVEは金色の「BOSS DOWN!」。
// 操作は止めない(pointer-events: none)。約1.1秒で、動き続けるものは無い。
const EnemyDefeatFx = ({ fx }) => {
  if (!fx) return null;
  return (
    <div key={fx.key} data-enemy-defeat-fx aria-hidden="true">
      {/* 一新の演出(24-battle-fx-renew.jsx)が入っているときは、画面全体の白い光のかわりに敵の上ではじける */}
      {typeof battleFxRenewOn === 'function' && battleFxRenewOn() ? <BattleFxRenewKoBurst/> : <div className="mh-defeat-flash"/>}
      <div className={`mh-waveintro mh-defeat${fx.boss ? ' mh-defeat-boss' : ''}`}>
        <div className="mh-waveintro-line"/>
        <div className="mh-waveintro-body">
          <span className="mh-waveintro-sub">{fx.name}を倒した！</span>
          <b className="mh-waveintro-title">{fx.boss ? 'BOSS DOWN!' : 'VICTORY!'}</b>
        </div>
        <div className="mh-waveintro-line"/>
      </div>
    </div>
  );
};

const PhaseSteps = ({ plan, current, nextWave = null, className = '' }) => {
  if (!Array.isArray(plan) || !plan.includes(current)) return null;
  const at = plan.indexOf(current);
  const showNext = Number(nextWave) > 0 && plan.length <= 3;
  // 見た目は 70-bootstrap.jsx の mh-ph-step-*(いま=識別色の光る札 / 済み=緑の菱形の宝石 / まだ=夜色の札)
  const line = (on, key) => <span key={key} aria-hidden="true" className={`block h-px w-1.5 shrink-0${on ? ' mh-ph-step-line' : ''}`} style={on ? undefined : {background:'rgba(243,210,122,.16)'}}/>;
  return (
    <nav aria-label={`強化フェーズ ${at + 1}/${plan.length}：${PHASE_STEP_LABELS[current] || current}`}
      data-phase-steps={`${current}:${at + 1}/${plan.length}`}
      className={`flex flex-wrap items-center justify-center gap-x-1 gap-y-1 ${className}`}
      style={{'--ph': phaseAccentRgb(current)}}>
      {plan.map((id, i) => {
        const state = i < at ? 'done' : i === at ? 'now' : 'todo';
        return (
          <React.Fragment key={id}>
            {i > 0 && line(i <= at, `line-${id}`)}
            {state === 'done'
              ? <span title={PHASE_STEP_LABELS[id] || id} aria-label={`${PHASE_STEP_LABELS[id] || id}（済み）`}
                  className="mh-ph-step-done mx-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center text-[8px] font-black">
                  <span><TickMark size={8}/></span>
                </span>
              : <span aria-current={state === 'now' ? 'step' : undefined}
                  className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[9px] font-black leading-tight ${state === 'now' ? 'mh-ph-step-now' : 'mh-ph-step-todo'}`}>
                  {PHASE_STEP_LABELS[id] || id}
                </span>}
          </React.Fragment>
        );
      })}
      {showNext && <>
        {line(false, 'line-next')}
        <span className="shrink-0 whitespace-nowrap text-[9px] font-black text-[#c9ae6a]">⚔ WAVE {nextWave}</span>
      </>}
    </nav>
  );
};
// ==== 強化フェーズの共通部品ここまで ====

// お話や大事な窓が出ているあいだは、画面の上に重なる知らせ(新しいバージョンの帯など)を出すのを待つ。
// 閉じたら出す(2026-10-27 社長室カゲあつくんの指摘「お話の吹き出しの頭を隠す」)。
// 見るのは、お話の舞台(data-story-stage)と、窓(aria-modal・role="dialog")。待っているあいだだけ1秒ごとに見直す
// モンサクの根(data-monhero-success)そのものは待つ対象から外す(2026-11-16 社長: モンサクを開いている間も
// 「更新あり」を出す)。根は全画面の入れ物で role="dialog" が付いているが、お話や確認の窓ではないため。
// 中で開く窓(子要素の aria-modal・role="dialog")は今までどおり待つ対象
const OVERLAY_WAIT_SELECTOR = '[data-story-stage],[aria-modal="true"]:not([data-monhero-success]),[role="dialog"]:not([data-monhero-success])';
const overlayOpenNow = () => typeof document !== 'undefined' && !!document.querySelector(OVERLAY_WAIT_SELECTOR);
function WaitForOverlayClose({ children }) {
  const [blocked, setBlocked] = useState(overlayOpenNow);
  useEffect(() => {
    const tick = () => setBlocked(overlayOpenNow());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return blocked ? null : children;
}

// 中身が入りきらず窓の中を送れるときだけ、下に「続きがあります」を出す一覧(2026-10-27 ダメダシくんの指摘 f02
// 「横持ちで5件目が窓の外に隠れ、送れることも分からない」)。件数ではなく実際にあふれているかで決め、いちばん下まで送ったら消す
function ScrollMoreList({ className = '', moreText, children, ...rest }) {
  const ref = useRef(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const measure = () => setMore(el.scrollHeight - el.clientHeight - el.scrollTop > 4);
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => { el.removeEventListener('scroll', measure); window.removeEventListener('resize', measure); };
  }, []);
  return (
    <>
      <div ref={ref} className={className} {...rest}>{children}</div>
      {more && <div data-scroll-more className="mt-1.5 text-center text-[10px] font-black text-amber-200">{moreText}</div>}
    </>
  );
}

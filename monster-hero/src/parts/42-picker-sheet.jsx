// ==== 共通部品: 一覧から選ぶ窓(PickerSheet) ====
//
// アイコン・プロフィールフレーム・好きなモンスターのように、**数が増えていく一覧から1つ選ぶ**窓の共通の形。
// 増えても分かりにくくならないよう、次をそろえる(2026-10-03・ユーザー指摘
// 「アイコンとフレーム設定が見にくい。今の状態だと数が増えれば増えるほど分かりにくくなる」)。
//   ・上に「いまの選択」(preview)を固定して、選んだ結果がいつも見える
//   ・名前で探す検索欄(search)と、絞り込みのチップ(chips。件数つき)
//   ・一覧(children)だけがスクロールする。見出し・チップ・閉じるは動かない
//   ・下に「閉じる」(footerExtra で、その場の補足も置ける)
// 選んだ項目の目印は文字を足さず、枠・色・チェックの絵だけで示す(ボタンの文字は名前だけに保つ)。
//
//   title / note … 見出しと補足(1行)
//   preview      … 固定で出す「いまの選択」(省略可)
//   onSearch     … 渡すと検索欄を出す(search が入力中の文字)
//   chips        … [{ id, label, count }]。chip が選ばれている id、onChip で切り替え
//   footerExtra  … 一覧の下・閉じるの上に置くもの(鍵の説明など。省略可)
//   onClose      … 閉じる(背景を押しても閉じる)
//   stone        … 石の色(ModalSheet と同じ。助手の着替えは 'pink')
// 箱・題の帯・閉じるは共通の窓 ModalSheet。中の並びは 42-refresh-windows.jsx の .mh-pick(低い横の画面は、左に検索など・右に一覧)
const PickerSheet = ({ title, note = '', preview = null, search = '', onSearch = null, searchPlaceholder = '名前で探す',
  chips = null, chip = null, onChip = null, footerExtra = null, onClose, stone = '', dataPicker = '', children }) => (
  <ModalSheet title={title} size="full" stone={stone} zIndex={90000} onClose={onClose} dataProps={dataPicker ? { 'data-picker-sheet': dataPicker } : null} bodyClassName="mh-pick">
    <div data-picker-head>
      {note ? <p className="mh-pick-note" style={JA_WRAP_STYLE}>{jaWrap(note)}</p> : null}
      {preview ? <div data-picker-preview>{preview}</div> : null}
      {onSearch ? (
        <input type="search" value={search} onChange={(event) => onSearch(event.target.value.slice(0, 20))} data-picker-search
          placeholder={searchPlaceholder} aria-label={searchPlaceholder} autoComplete="off" spellCheck={false}/>
      ) : null}
      {Array.isArray(chips) && chips.length > 0 ? (
        <div role="tablist" className="mh-pick-chips mh-scroll">
          {chips.map((c) => (
            <button key={c.id} type="button" role="tab" aria-selected={c.id === chip} data-picker-chip={c.id} onClick={() => onChip && onChip(c.id)}>
              {c.label}{typeof c.count === 'number' ? <span>{c.count}</span> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
    <div className="mh-scroll" data-picker-body>{children}</div>
    {footerExtra ? <div data-picker-extra>{footerExtra}</div> : null}
  </ModalSheet>
);
// 一覧の中の見出し(グリッドの全幅を使う)。件数も出す
const PickerGroupLabel = ({ children, count = null }) => (
  <div className="mh-win-h col-span-full !mb-0 pt-2 first:pt-0">
    <h4>{children}</h4>
    {typeof count === 'number' ? <b>{count}</b> : null}
  </div>
);
// 選ばれている印(チェックの丸)。文字を足さず、絵だけで示す
const PickerCheckMark = () => (
  <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 shadow"><Check size={12}/></span>
);

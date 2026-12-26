# 見た目の決まり — 部品の見本(コードの書き方)

[`SKILL.md`](SKILL.md) の決まりを、いまある部品でどう書くか。**ここに無い形を新しく手書きしない。**
部品の本体を読むとき: `node tools/ctx.js read <名前>`(`41-screen-ui.jsx`・`56-assistant-life-ui.jsx`・`56-monsuc-moncard.jsx`)。

## 1. 共通の画面の骨組み(§2)

```jsx
<div data-mh-screen className={SCREEN_SHELL_CLASS}>
  <ScreenHead title="マーケット" icon={<ShoppingBag size={20}/>} onBack={onBack} backLabel="ホームへ戻る"
    right={<span className="text-[11px] font-black text-slate-300">所持 {count}</span>} />
  <ScreenLead>アイコンや円盤石を交換できます</ScreenLead>
  <ScreenTabs items={[{ id:'a', label:'アイコン' }, { id:'b', label:'円盤石' }]} value={tab} onChange={setTab} />
  {/* 決めるボタンがある画面: 一覧と帯を1つの箱に(横の低い画面で帯が外へ出ない) */}
  <div className={SCREEN_LIST_PANE_CLASS}>
    <div className={SCREEN_LIST_CLASS}>
      {items.length === 0
        ? <ScreenEmpty emoji="📭" lines={['まだ何もありません', 'バトルに勝つと手に入ります']} />
        : <div className="grid gap-2">{items.map(renderCard)}</div>}
    </div>
    <div className={SCREEN_FOOTER_CLASS}>
      <button type="button" className="mh-button mh-button-primary w-full min-h-[48px] text-[16px] font-black active:scale-[.98]">決定</button>
    </div>
  </div>
</div>
```

- 根と一覧のあいだに包みの `div` を足さない(横画面の2列の組み替えが壊れる)
- safe-area は body が持っている。根で足さない

## 2. ボタン3種類(§3)

```jsx
{/* 主: 1画面に1つ */}
<button type="button" className="mh-button mh-button-primary min-h-[48px] w-full px-4 text-[16px] font-black whitespace-nowrap active:scale-[.98]">受け取る</button>

{/* 副 */}
<button type="button" className="mh-button mh-button-secondary min-h-[44px] px-3 text-[13px] font-black whitespace-nowrap active:scale-95">並べ替え</button>

{/* 小: 見た目は小さく、押せる範囲だけ広げる。mh-hit-expand(上下左右 8px)/ -y(上下だけ)/ -down(下だけ)。
    使う側に relative を付ける。隣のボタンへ食い込まない版を選ぶ(index.html の .mh-hit-expand) */}
<button type="button" className="mh-button mh-button-secondary mh-hit-expand-y relative h-8 rounded-full px-3 text-[11px] font-black whitespace-nowrap active:scale-95">詳細</button>

{/* 注意(消す・戻せない) */}
<button type="button" className="mh-button mh-button-danger min-h-[44px] px-3 text-[13px] font-black">お別れする</button>
```

2つ並べる下の列(字が必ず収まる・同じ高さ):

```jsx
<div className={`${SCREEN_FOOTER_CLASS} grid grid-cols-2 gap-2`}>
  <button type="button" className="mh-button mh-button-secondary min-h-[48px] min-w-0 px-2 text-[13px] font-black whitespace-nowrap">マスモンボックス</button>
  <button type="button" className="mh-button mh-button-primary min-h-[48px] min-w-0 px-2 text-[13px] font-black whitespace-nowrap">ルームへ ▶</button>
</div>
```

- 言葉は 320 幅の半分(約 140px・13px の字で全角10字)に入る長さにする。入らない言葉は短く言い換える
- モンサクは `.v-ft` の中に `<button>`(副)と `<button className="go">`(主)。助手ライフは `AluGo`(主)と `AluBtn`(副)

## 3. 札(§4・§5)

```jsx
<section className={SCREEN_PANEL_CLASS}>
  <h3 className="text-[16px] font-black leading-snug">今日の目標</h3>
  <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-300" style={JA_LABEL_STYLE}>{jaWrap('4つのうち3つで達成')}</p>
  <div className="mt-2 grid grid-cols-2 gap-2">
    <div className={SCREEN_PANEL_FLAT_CLASS}>…</div>
    <div className={SCREEN_PANEL_FLAT_CLASS}>…</div>
  </div>
</section>
```

- 選択中の札: ふちを 2px の黄 `#fde047` に(地は替えない)。見せ場の札: 金のふち(1画面に1つ)
- モンサク `.v-card`(選択中 `.sel`)/ 助手ライフ `.alu-card`(見せ場 `.gold`)

## 4. アイコンと字の行(§7)

```jsx
{/* アイコンは幅を決めた箱。字と縦の中心がそろい、行を並べても字の頭がそろう */}
<div className="flex min-h-[44px] items-center gap-1.5">
  <span aria-hidden="true" className="w-5 shrink-0 text-center text-[16px] leading-none">🏋️</span>
  <span className="min-w-0 flex-1 truncate text-[13px] font-black">ちから</span>
  <span className="shrink-0 text-[13px] font-black tabular-nums text-amber-300">+12</span>
</div>

{/* 何列も並べるとき(組み合わせの表など)は升にして列の左端をそろえる */}
<div className="grid items-center gap-x-2 gap-y-1" style={{ gridTemplateColumns:'minmax(0,1fr) 16px minmax(0,1fr) minmax(0,1fr)' }}>…</div>
```

## 5. 一覧の札(項目をそろえる・§8)

```jsx
{/* どの子も: 絵(同じ比の箱)→ 名前 1行 → 種族 1行 → 総合力 1行。無い値は「—」で場所を埋める */}
<div className="grid grid-cols-4 gap-2">
  {list.map(m => (
    <button key={m.id} type="button" className="min-w-0 text-center active:scale-95">
      <div className="relative aspect-square overflow-hidden rounded-xl border border-white/10 bg-black/30">
        <img src={m.img} alt="" className="h-full w-full object-contain" />
        <span className="absolute right-1 top-1 rounded-md px-1 text-[10px] font-black">{m.grade || '未育成'}</span>
        <span className="absolute bottom-1 left-1 rounded-md bg-black/60 px-1 text-[10px] font-black">Lv.{m.lv}</span>
      </div>
      <div className="mt-1 h-4 truncate text-[11px] font-black leading-4">{m.name || m.species}</div>
      <div className="h-4 truncate text-[10px] font-bold leading-4 text-slate-400">{m.species}</div>
      <div className="h-4 text-[11px] font-black leading-4 tabular-nums text-amber-300">{m.power ? m.power.toLocaleString() : '—'}</div>
    </button>
  ))}
</div>
```

- `{m.nick && <div>…</div>}` のような「あるときだけ出す行」を一覧の札に書かない
- モンサクでは手書きせず `<MonsucCardGrid size="s">` + `<MonsucMonCard … />`

## 6. 字を収める(§9)

```jsx
{/* 決まった言葉のボタン・印: 1行 */}
<span className="whitespace-nowrap">受け取る</span>

{/* 自由な名前: 1行で省略。親に min-w-0 が無いと truncate が効かず、はみ出す */}
<div className="flex min-w-0 items-center gap-2"><span className="min-w-0 flex-1 truncate">{name}</span><span className="shrink-0">Lv.{lv}</span></div>

{/* 説明・台詞: 言葉の切れ目で折る */}
<p style={JA_LABEL_STYLE}>{jaWrap(text)}</p>

{/* 行数を決める(2行まで) */}
<p className="line-clamp-2" style={JA_LABEL_STYLE}>{jaWrap(text)}</p>
```

- flex の子で字が切れる・はみ出すときは、まず `min-w-0`(字の側)と `shrink-0`(アイコン・値の側)を見る
- 幅を組み立てたクラス名(`grid-cols-${n}`・`w-[${x}px]`)は効かない。数で変わる所は `style` で渡す

## 7. 窓(§14)

```jsx
<ModalSheet title="お別れの確認" onClose={close}
  footer={<>
    <ModalSheetButton back onClick={close}>キャンセル</ModalSheetButton>
    <ModalSheetButton kind="danger" onClick={doIt}>お別れする</ModalSheetButton>
  </>}>
  <p className="text-[13px] font-bold leading-relaxed" style={JA_LABEL_STYLE}>{jaWrap('お別れすると元に戻せません')}</p>
</ModalSheet>
```

- 閉じるだけの窓は `footer` を渡さない(足に「閉じる」が1つ出る)。決める窓は `kind="go"`
- 「はい・いいえ」だけの確認は `<ConfirmSheet title message confirmLabel danger onConfirm onCancel />`(消す・あきらめるは `danger`。赤い石)
- 助手のお知らせ・紹介・ひとことは `<AssistantGuideSheet who title count say={assistantGuideText(文)} actions={[{label:'あとで',onClick},{label:'見に行く',kind:'go',onClick}]} />`。窓ごとに手で書かない
- 窓の中で主と控えを横に並べる時は `<PlateRow><PlateButton thin wide>キャンセル</PlateButton><PlateButton wide>決める</PlateButton></PlateRow>`。`flex`・`grid` にじかに並べると、高さと上下の位置がずれる
- 紺の箱(`bg-slate-900`)・べた塗りのボタン(`bg-red-600` など)・`window.confirm` で新しい窓を書くと `tools/ui/old-window-check.js` が止める
- 助手ライフ: `<AluSheet title gain help onClose>`(右上 ✕)、結果は `<AluResult … next={{ label, onClick }} />`

## 8. 見せ場の札(お祝い・§11)

```jsx
{/* 題は濃い帯の上 */}
<div className="rounded-xl border border-amber-300/60 bg-slate-950/85 px-3 py-2 text-center text-[20px] font-black text-amber-200">育成完了!</div>

{/* 見せ場の札は1つ。升は同じ大きさ・真ん中そろえ */}
<section className="rounded-2xl border-2 p-3 text-center" style={{ borderColor:'#fde047', background:'linear-gradient(180deg,#3b2f12,#1e1a36)' }}>
  <div className="h-5 truncate text-[16px] font-black leading-5">{name}</div>
  <div className="h-4 truncate text-[11px] font-bold leading-4 text-slate-300">{species}</div>
  <div className="mt-2 grid gap-2" style={{ gridTemplateColumns:`repeat(${cells.length},minmax(0,1fr))` }}>
    {cells.map(c => (
      <div key={c.label} className="rounded-xl bg-black/30 px-1 py-2">
        <div className="text-[11px] font-black text-slate-200">{c.label}</div>
        <div className="text-[24px] font-black leading-tight tabular-nums">{c.value}</div>
        <div className="h-4 text-[11px] font-black leading-4 text-amber-300">{c.diff || ' '}</div>
      </div>
    ))}
  </div>
</section>
```

- モンサクでは `.v-num`(小さな見出し → 大きな数字 → 差)と見せ場の札を使う(`MONSUC_UI.md` §2・§4)。実物は育成完了の画面(`docs/progress/monsuc-finish-polish-2026-12-05/after/r3-E10.png`)

## 9. 助手の顔・差し色(§12・§13)

```jsx
{/* 顔は 32 / 44 / 64 / 88 の4段。差し色は assistants.js の accent */}
<AssistantFace who={who} size={44} accent={who.accent} />

{/* 助手ごとに替えるのは色だけ。箱の位置・高さは全員同じ */}
<div className="h-[120px] rounded-2xl border-2 p-3" style={{ borderColor: who.accent }}>
  <div className="h-5 truncate text-[16px] font-black leading-5" style={{ color: who.accent }}>{who.name}</div>
  <div className="mt-1 h-4 truncate text-[11px] font-bold leading-4">特別な力: {power ? power.name : 'なし'}</div>
</div>
```

- 欄の高さを決めておく(中身の長さで下の欄の位置が動かない)。長い説明は「くわしく」の窓へ
- 助手を切り替えたら一覧の送り位置を先頭へ(`ref.current.scrollTop = 0`)

## 10. ゲームらしいボタンの形(§3)

部品は `monster-hero/src/parts/41-game-buttons.jsx`、見た目は `index.html` の `.mhg-*`。**どの系統(共通・`.msx`・`.alu`)でも同じ部品**を使い、色だけ `tone` で替える。
Tailwind のクラスで形を上書きしない(幅と並びだけ `style` / `className` で渡す)。試作の頁: `docs/progress/ui-rules-buttons-2026-12-05/proto/index.html`(押して確かめられる)。

| 部品 | CSS | 役 |
| --- | --- | --- |
| `PlateButton` | `.mhg-plate`(`.orange` `.pink` `.danger` `.thin` `.wide` `.fit` `.is-down`) | 主(厚い板)・副(薄い板) |
| `StampToggle` | `.mhg-tag.stamp` + `.mhg-stamp-slot` `.mhg-stamp-ink` | 判子の切り替え |
| `LampToggle` | `.mhg-tag.lamp` + `.mhg-lamp-dot` | ランプの切り替え |
| `FlipTag` | `.mhg-flip`(`.orange` `.pink` `.gold`) | 表返る札 |
| `SegSwitch` | `.mhg-seg` | 2〜3択(選んだ側がへこむ) |
| `TapCard` | `.mhg-tap`(角の印の色 `--tap-mark`) | 押せる札・吹き出し |
| `ChipButton` | `.mhg-chip` | 小ボタン(絵 + 最小の字) |
| `GameIcon` | `.mhg-ico`(`.round`) | 絵のアイコンの箱(16 / 20 / 28 / 44) |

```jsx
{/* 主: 厚い板。共通は金(tone なし)・モンサク orange・助手ライフ pink。wide = 全幅 */}
<PlateButton wide onClick={take}>受け取る</PlateButton>
<PlateButton tone="orange" wide onClick={next}>つぎへ ▶</PlateButton>
<PlateButton tone="pink" wide gain="仲良し度+" onClick={talk}>話す</PlateButton>

{/* 副: 薄い板。下の列に主と並べるときは高さを主に合わせる(minHeight 48) */}
<div style={{ display:'grid', gridTemplateColumns:'minmax(0,1fr) minmax(0,1fr)', gap:8 }}>
  <PlateButton thin style={{ minHeight:48 }} onClick={openBox}>マスモンボックス</PlateButton>
  <PlateButton tone="orange" className="fit" onClick={toRoom}>ルームへ ▶</PlateButton>
</div>

{/* 絵のアイコンつき。絵は字の前に1つ。gain は「上がる物・残り」を1つまで */}
<PlateButton tone="orange" wide icon={<GameIcon src="images/success/items/training-ticket.png" size={28} />} gain={`残り ${left}`}>おまかせ育成</PlateButton>

{/* 切り替え: on と onChange を渡す。「ON」の字は書かない */}
<StampToggle on={cheer} onChange={setCheer} label="キラキラ声援" sub={`エール ${need}`} mark="声援" disabled={!ok}
  icon={<GameIcon src={faceSrc} size={28} round />} />
<LampToggle on={se} onChange={setSe} label="効果音" />
<FlipTag on={auto} onChange={setAuto} back="おまかせ" front="おまかせ中" />
<SegSwitch items={[{ id:'list', label:'一覧' }, { id:'rm', label:'お別れ' }]} value={tab} onChange={setTab} />

{/* 押せる札・吹き出し: 札の見た目のクラスをそのまま渡す。「タップで詳しく」は書かない */}
<TapCard className={SCREEN_PANEL_CLASS} onClick={() => open(item)}>…札の中身…</TapCard>
<TapCard className="alu-card" markColor={who.accent} onClick={openTalk}>…吹き出しの中身…</TapCard>

{/* 小ボタン: 絵(か決まった記号)+ 最小の字 */}
<ChipButton icon={<GameIcon src={faceSrc} size={20} round />} onClick={fold}>たたむ</ChipButton>
<ChipButton icon={<GameIcon mark="?" size={20} />} onClick={help}>遊び方</ChipButton>
```

- **320 幅**: `.mhg-plate` は左右の詰めが自動で狭くなる。切り替えの札の横に置く板は `className="fit"`(字が 16→13px)。札の絵は 320 幅で自動で外れる(名前と判子が残る)
- 板・札は下に影のぶんの余白(主 4px・副 2px・札 3px)を自分で持つ。並べるときに `mb-*` を足さない
- 押している見た目を止め絵に出すときだけ `className="is-down"`
- `TapCard` の右下 18px は角の印が乗る。右端の値は `paddingRight: 10px` 取る
- いまの `mh-button`・`.go`・`AluGo`・`AluBtn` は、その画面を置き換えるときに上の部品へ替える(置き換える順: `docs/progress/ui-rules-buttons-2026-12-05/README.md`)。新しい画面は最初から上の部品で作る
- 撮り直す: `node tools/ui/game-buttons-shoot.js`(はみ出し・44px より低いボタンも測る)

## 11. 場所の絵を主役にする入口(§0b の 1・2・9)

部品は `monster-hero/src/parts/41-place-ui.jsx`、見た目は `index.html` の `.mhp-*`。手本は神殿(`60-app.jsx` の `gameState==='TEMPLE'`)。
前と後の止め絵と真似る手順: `docs/progress/ui-rules-model-screens-2026-12-05/README.md`。

| 部品 | CSS | 役 |
| --- | --- | --- |
| `PlaceHero` | `.mhp-hero` | その場所の絵(見出しのすぐ下・一覧の外に置く) |
| `PlaceTile` | `.mhp-tile`(素材 `.stone` `.wood` `.navy` / 形 `.big` `.step` `.small`) | 入口の板(面・ふち・下のべた影。押すと沈む。「›」なし) |
| `PlaceRow` | `.mhp-row` | 板を横に並べる行(`cols` = 2〜4) |
| `PlaceSteps` | `.mhp-steps` | 強さの順の段(中の `shape="step"` の板を同じ高さ・上端そろえで並べる。2〜4個。高さを段々にしない=2026-12-06 社長「サイズなんでばらばらなの？」) |
| `PlacePair` | `.mhp-pair` | 板の絵: 2つの顔を重ねる |

```jsx
<div data-mh-screen className={SCREEN_SHELL_CLASS}>
  <ScreenHead title="神殿" onBack={returnToHome} backLabel="HOMEへ戻る"/>
  <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="temple" compact/></div>
  {/* 場所の絵は一覧の外(横の低い画面では左の列の残りを埋める) */}
  <PlaceHero src="images/home/temple-scene.webp" pos="50% 55%" className="w-full max-w-md mx-auto"/>
  <div className={`w-full max-w-md mx-auto ${SCREEN_LIST_CLASS}`}>
    {/* いちばん使う1〜2つ: 大きい板・絵つき */}
    <PlaceRow cols={2}>
      <PlaceTile tone="stone" shape="big" pic={<img src="images/disc-icons/disc-stone-base.PNG" alt=""/>} label="再生" sub="命を生み出す" onClick={toRegen}/>
      <PlaceTile tone="stone" shape="big" pic={<PlacePair a="images/monster-icons/face/mocchi.png" b="images/monster-icons/face/tiger.png"/>} label="合体" sub="2体をひとつに" onClick={toFusion}/>
    </PlaceRow>
    {/* 順番に意味がある物: 階段(Lv上限が高くなる順) */}
    <PlaceSteps>
      <PlaceTile tone="stone" shape="step" label="限界突破" sub={`Lv${MAX_MASU_LEVEL_CAP}まで`} onClick={toRebirth}/>
      <PlaceTile tone="stone" shape="step" label="超越" sub={`Lv${TRANSCEND_LEVEL_CAP}まで`} onClick={toTranscend}/>
      <PlaceTile tone="stone" shape="step" label="魂格進化" sub={`Lv${SOUL_RANK_LEVEL_CAP}まで`} onClick={toSoulRank}/>
    </PlaceSteps>
    {/* 残り: 小さい板(320 幅で3つまで) */}
    <PlaceRow cols={3}>
      <PlaceTile tone="stone" label="お布施" sub="ダイヤで経験値" onClick={toOffering}/>
      …
    </PlaceRow>
  </div>
</div>
```

- **素材の色**は `tone`(石 `stone`・木 `wood`・紺 `navy`)。新しい素材は `.mhp-tile.<名前>` に `--pt-face` `--pt-edge` `--pt-under` `--pt-ink` `--pt-sub` `--pt-pic` の6つを足す(形は足さない)
- `label` は 16px(大きい板)/ 13px、`sub` は 11px / 10px の1行。**320 幅で大きい板の `sub` は全角7字まで**(それより長い言葉は短く言い換える)
- `pic` は絵がある物だけ。無い物は渡さない(字だけの板になる)。`shape="step"` と `"small"` は絵を持たない
- 板は下に影のぶんの余白(4px)を自分で持つ。行のあいだは `PlaceRow` が 8px 取る。`mb-*` を足さない
- 低い縦の画面(高さ 640px まで)は絵が自動で低くなり、板が最初から見える。横の低い画面は絵が左の列に入る
- 検査の目印(`data-*`・目印のクラス)は `PlaceTile` にそのまま渡せる(残りの属性は `<button>` に渡る)
- モンサク(`.msx`)の中で `PlateButton` を使うときは、`index.html` の `.msx .mhg-plate` の決まりが形を守る(`.msx button{padding:0}` に負けない)


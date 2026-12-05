# AIっぽさをなくす手本の画面と、真似るための手順書(2026-12-05・r1205-045)

社長「AIらしい表示の改善もっとガッツリやってほしい」「ファブルでまず作りこんで手本を作って」「手本が出来たらそれをもとにopusでつくることはできるよね？」。

流れ: ① 系統ごとに代表の画面を作り込んで本番に入れる(ここ)→ ② 社長が本番で見る → ③ 良ければ、一覧の残りを部ごとに配る。
**③ で配られた人は、この頁の「真似る手順」を上から順にやる。** 決まりの本文は [`ui-rules` スキル](../../../.claude/skills/ui-rules/SKILL.md)(§0b・§3)。

| 系統 | 手本の画面 | 置き場所 | 止め絵 |
| --- | --- | --- | --- |
| 共通(HOME から開く画面) | **神殿の入口** | `60-app.jsx` の `gameState==='TEMPLE'` | [`temple/`](temple/) |
| モンサク(`.msx`) | **ストーリー選択**(新しく育成を始める最初の画面)・**ベースモン** | `56-monsuc-scenario.jsx`・`56-monsuc-basemon.jsx` | [`monsuc.md`](monsuc.md)(別の PR で入る) |
| モンサク(`.msx`) | **総合力ランキングの頭** | `56-monsuc-rank.jsx` | [`monsuc-rank.md`](monsuc-rank.md)(別の PR で入る) |
| 助手ライフ(`.alu`) | 部屋(助手部ナカヨシの手本・枝 `claude/life-room-ui-rules`) | — | その PR |

共通に使える部品(まだ使っていない画面には影響しない):

| 部品 | ファイル | 見た目 |
| --- | --- | --- |
| 場所の絵 `PlaceHero`・入口の板 `PlaceTile`・行 `PlaceRow`・階段 `PlaceSteps`・2つの顔 `PlacePair` | `monster-hero/src/parts/41-place-ui.jsx` | `index.html` の `.mhp-*` |
| 板のボタン `PlateButton` ほか(#8853) | `41-game-buttons.jsx` | `index.html` の `.mhg-*` |

---

## 1. 神殿の入口(共通の系統)

| | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 直す前 | ![](temple/before-390x844.png) | ![](temple/before-320x568.png) | ![](temple/before-844x390.png) |
| 直した後 | ![](temple/after-390x844.png) | ![](temple/after-320x568.png) | ![](temple/after-844x390.png) |

### どこをどう変えたか

| 前(AIっぽい所) | 後 | §0b |
| --- | --- | --- |
| 線のアイコン + 題 + 説明 + 「›」の同じ行が8つ | 形を3つに分けた: **大きい板2枚**(再生・合体。絵つき)→ **階段3段**(限界突破・超越・魂格進化。Lv上限が高くなる順に板が高くなる)→ **小さい板3枚**(お布施・転生・寄付) | 1・9 |
| 神殿らしい物が1つも無い(紫のグラデーションの札) | **神殿の絵**(`images/home/temple-scene.webp`。HOME の看板の絵の原本)を見出しのすぐ下に大きく置いた(縦は高さの 40%・横は左の列の残り全部)。入口は絵の中の石と同じ色の**石の板** | 2・10 |
| 線のアイコン(lucide)8つ | 絵がある物だけ絵(再生 = 円盤石 `disc-icons/disc-stone-base.PNG`・合体 = モンスターの顔2つ)。絵が無い物にはアイコンを付けない(字だけの板) | 5 |
| 説明が題の言い直し(「合体 / 2体のマスモンを合体して新しい個体へつなぐ」) | 1行・6〜7字まで。題で分からない事だけ(「Lv400まで」「ダイヤで経験値」「強化Pを得る」)。数字は本体の定数から出す | 6 |
| 札のグラデーション・光る影・「›」 | 石の板は単色の面 + ふち + 下のべた影(`.mhg-plate` と同じ作り)。押すと沈む。「›」なし | 3・4・8 |

- 使った部品: `PlaceHero`・`PlaceRow`・`PlaceSteps`・`PlaceTile tone="stone"`(`shape="big" / "step" / "small"`)・`PlacePair`
- やめた物: `.mh-temple-menu-card` の紫のグラデーションと影・`.mh-temple-menu-icon`(`70-bootstrap.jsx` から消した)・lucide のアイコン8つ・`ChevronRight`
- 残した物: `ScreenHead`(← HOMEへ戻る + 神殿)・助手の吹き出し・一覧の骨組み(`SCREEN_LIST_CLASS`)・検査の目印(`mh-temple-menu-card`・`mh-transcend-link`・`data-soul-rank-link`)。押した先は1つも変えていない
- 検査を合わせた所: `tools/layout-consistency-check.js`(一覧の中に板の行が入る形も通す)・`tools/masu/rebirth-check.js`(`templeLink` の引数の形)

### 真似る手順(M/B管理・マーケットの入口など、「›」の行が並ぶ入口に当てはめる)

1. **前を撮る**: `node tools/browser/visual-shoot.js --only <場面> --sizes tate,tate-s,yoko --out tools/out/visual/<名前>-before`
2. **その場所の絵を決める**: `monster-hero/images/home/facility-*.webp` の原本が `tools/art-sources/pre-resize-2026-11-17/images/home/` にある(1600×1600)。原本をそのまま `images/home/<場所>-scene.webp` へ置く(縮めない。⑥-2)。絵が無い場所は窓口へ(絵を作らずに進めない)
3. **入口を数えて、形を3つまでに分ける**(同じ形を4つ以上並べない):
   - いちばん使う1〜2つ → `shape="big"`(絵つき・`PlaceRow cols={2}`)
   - 順番に意味がある物(強くなる順・進む順)→ `PlaceSteps` の中に `shape="step"`(2〜4段)。順番に意味が無ければ使わない
   - 残り → `shape="small"`(`PlaceRow cols={3}`。320 幅で3つまで)
4. **素材の色を選ぶ**: 絵の中の物から取る。石 `tone="stone"`(神殿)・木 `tone="wood"`(店・小屋)・紺 `tone="navy"`(絵に合う素材が無いとき)。新しい色が要るなら `.mhp-tile.<名前>` に `--pt-*` の6つを足す
5. **絵**: ゲームに絵がある物だけ `pic` に渡す(`images/disc-icons`・`images/monster-icons/face`・`images/success/items`)。無い物は `pic={null}`(線のアイコン・絵文字で埋めない)
6. **言葉**: 題はそのまま。`sub` は1行・全角7字まで・題の言い直しをしない。数字は定数から(`Lv${MAX_MASU_LEVEL_CAP}まで`)。それ以上の説明は押した先の画面にある
7. **骨組みは変えない**: `data-mh-screen` の直下に「見出し → 助手 → `PlaceHero` → 一覧(`SCREEN_LIST_CLASS`)」。`PlaceHero` は一覧の外(横の低い画面で左の列に入る)
8. **前の見た目の CSS を消す**(その画面だけの札・アイコンのクラス)。検査が見ている目印のクラス・`data-*` は板へそのまま渡す
9. **後を撮って、下の確かめ表を見る**。その画面の検査(`node tools/ctx.js checks <語>`)を回す

### 確かめ表(神殿)

| §0b | 見ること | 神殿 |
| --- | --- | --- |
| 1 | 同じ形の行が並ぶだけになっていない | ✓ 3つの形(2・3・3) |
| 2 | その場所だけの物がある | ✓ 神殿の絵と石の板 |
| 3 | グラデーションは主ボタンと見せ場だけ | ✓ 無し |
| 4 | 光る影は選択中と見せ場だけ | ✓ 無し(べた影だけ) |
| 5 | 飾りの絵文字・線のアイコンが無い | ✓(吹き出しの右の「💬▲」は助手部の部品。別の仕事) |
| 6 | 説明は1行・題の言い直しが無い | ✓ |
| 7 | 英字の飾り・情報の無い帯が無い | ✓ |
| 8 | 操作の説明を字で書いていない | ✓「›」も無し |
| 9 | 主役が1つ・高さの 1/3 以上 | ✓ 絵が 40%(320×568 は 29%。板を最初から全部見せるため) |
| 10 | 絵が大きい | ✓ |
| §14 | 窓 | この画面に窓は無い |
| §15 | 1 はみ出し・2 ボタンの字1行・4 44px 以上・5 字の段(16/13/11/10)・10 下の空き 15% まで | ✓(390×844 の下の空き 14%) |

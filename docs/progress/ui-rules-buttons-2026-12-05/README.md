# ボタンのゲームらしい形 — 部品・試作・置き換える画面の一覧(2026-12-05・r1205-038)

社長「見た目のスキルでタップボタンとかの仕組みがいかにもAIって感じなのわかる？」「そういうのを変えていきたい」→ 選択「ファブルで足す」。

**今回入れた物は、決まり・部品・試作まで。本体の画面は1つも置き換えていない**(置き換えは社長が手本を見てから)。

| 物 | 場所 |
| --- | --- |
| 決まり | [`.claude/skills/ui-rules/SKILL.md`](../../../.claude/skills/ui-rules/SKILL.md) §3(3-1〜3-6)・§0b の 3/5/8・確かめ表 19/20 |
| 部品の書き方 | [`PARTS.md`](../../../.claude/skills/ui-rules/PARTS.md) §10 |
| 良い例・悪い例 | [`EXAMPLES.md`](../../../.claude/skills/ui-rules/EXAMPLES.md)「ボタンの形」 |
| 部品の本体 | `monster-hero/src/parts/41-game-buttons.jsx`(React)・`monster-hero/index.html` の `.mhg-*`(CSS) |
| 試作の頁(押して確かめられる) | [`proto/index.html`](proto/index.html)(`?scene=main` `plates` `toggle` `tap` `icon`) |
| 止め絵(390 幅と 320 幅) | [`shots/`](shots/) |
| 撮り直す道具 | `node tools/ui/game-buttons-shoot.js` |

## 止め絵(上が「いま」・下が「これから」)

| 場面 | 390 幅 | 320 幅 |
| --- | --- | --- |
| モンサクの下の列(判子の札 + 橙の板) | ![](shots/main-390.png) | ![](shots/main-320.png) |
| 板のボタン(系統の色・副・押せない・消す) | ![](shots/plates-390.png) | ![](shots/plates-320.png) |
| 切り替え(ランプ・判子・表返る札・へこむ) | ![](shots/toggle-390.png) | ![](shots/toggle-320.png) |
| 札・吹き出しそのものを押す | ![](shots/tap-390.png) | ![](shots/tap-320.png) |
| 絵のアイコン・小ボタン | ![](shots/icon-390.png) | ![](shots/icon-320.png) |

## 部品(8つ)

| 部品 | 置き換える物 |
| --- | --- |
| `PlateButton`(厚い板 / `thin` 薄い板) | 角丸 + グラデーション + 光のボタン(`mh-button-primary`・`.go`・`AluGo`・色つきの帯のボタン) |
| `StampToggle`(判子) | 「ON」と書く切り札のボタン(キラキラ声援・一撃入魂) |
| `LampToggle`(ランプ) | 設定の ON/OFF |
| `FlipTag`(表返る札) | 状態で名前が変わるボタン |
| `SegSwitch`(へこむ切り替え) | 色だけ違う2〜3択 |
| `TapCard`(押せる札・吹き出し) | 「タップで詳しく ›」「押すと詳細が開く」 |
| `ChipButton`(小ボタン) | 記号だけの小ボタン(💬▲・👀) |
| `GameIcon`(絵のアイコンの箱) | ボタン・行の飾りの絵文字 |

## 助手ライフの部屋の手本(r1205-028・助手部ナカヨシ)とのそろえ方

その会話の枝 `claude/life-room-ui-rules` は、この資料を書いた時点でまだ送られていない(PR なし)。会話の記録から読めた範囲で合わせた。

| その手本で決めたこと | こちらの部品 |
| --- | --- |
| ボタンの「💗+」をやめ、字の後ろに注の大きさで「仲良し度+」(`.gain`) | **取り込んだ**: `PlateButton` の `gain`(`.mhg-gain`・11px)。同じ役・同じ大きさ |
| グラデーションは主なボタンだけ(タブは単色 + 上の線・字だけ) | 同じ考え。板の面は「ぼかさない2色」なので、主ボタンでもグラデーションに見えない |
| いちばん押してほしくない副は暗く静かに(`.alu-btn.quiet`) | `PlateButton thin`(暗い薄い板)が同じ役 |
| 絵が無い行の丸い枠 + 絵文字を外す | §3-5「絵が無い物だけ決まった記号」と同じ |

**ずれる所(置き換えるときに合わせる)**

- 部屋の主ボタン `AluGo` は桃→橙の丸い帯のまま。こちらの決まりでは桃の板(`PlateButton tone="pink"`)。部屋を板へ替えるかは、社長が両方を見てから
- `AluBtn` は影の無い平らなボタン。薄い板(影 2px・押すと沈む)へ替えると、高さが 2px 増える(行の高さの決めを見直す)
- 部品は新しいファイル `41-game-buttons.jsx` と `index.html` の `.mhg-*` に置いた。`56-assistant-life-ui.jsx`・`ASSISTANT_LIFE_UI.md` には触れていない(その会話とぶつからない)。スキルの `SKILL.md` は、その会話が §1 の前に節を足すので、こちらは §0b の表・§3・§1 の表・§15 だけを直した

## 置き換える画面の一覧(ひどい順・部ごと)

数は 2026-12-05 の `src/parts/*.jsx` を語で数えた物(注釈の行を除く)。画面を1つずつ目で確かめた数ではないので、置き換えるときにその画面を撮って確かめる。

### 開発部

| 順 | 画面 | いま | 置き換える部品 |
| --- | --- | --- | --- |
| 1 | モンサク: トレーニングを選ぶ画面の下の列(`56-monsuc-aidx.jsx` `.msx-axtg`・`.go`) | 光る「✨ キラキラ声援 ON」「一撃入魂 ON」+ 橙の丸い「🧱 積み木パズルをする」 | `StampToggle`(判子「声援」「入魂」)+ `PlateButton tone="orange"`(「積み木パズル ▶」) |
| 2 | モンサク全体の主ボタン `.go`・丸い橙のボタン(`56-monhero-success-css.jsx` に桃→橙・橙のグラデーション 22 か所) | 丸い帯 + グラデーション + 光 | `PlateButton tone="orange"`。CSS の `.go` を板の形に替えれば全画面に効く |
| 3 | モンサク: ランキング・メモモン・大会の獲得物(`56-monhero-success-mm.jsx`・`-r3-cup.jsx`・`-cup.jsx`) | 黄の全幅の帯「押すと詳細が開く」・「押すと詳細の小窓」・一覧/お別れが色だけ違う | `TapCard` + `SegSwitch` |
| 4 | 設定(`10-core.jsx` に「ON」の字 22 か所・`60-app.jsx` 8 か所) | 「ON / OFF」の字の切り替え・選択中の色が4色 | `LampToggle`・`SegSwitch` |
| 5 | HOME・各画面の助手の吹き出し(`21-assistant.jsx` の「タップで詳しく ›」「タップで○○」)と右上の「💬▲/▼」 | 吹き出しの右下の字・記号だけの小ボタン | `TapCard markColor={差し色}` + `ChipButton`(助手の顔 +「たたむ」) |
| 6 | `60-app.jsx` の「タップで…」「押すと…」の字(16 か所)・ミッション(`52-screen-missions.jsx` 桃→橙 2 か所)・ランク(`43-player-rank-ui.jsx`) | 操作の説明の字・丸いグラデーションの「受け取る」 | `TapCard`・`PlateButton`(金) |
| 7 | マーケット・M/B管理・神殿の入口の行(「›」だけの行) | §0b-1 | 入口の絵の札 + `TapCard` |
| 8 | おまかせ育成券・道具の行(🎫 🧪 の絵文字) | 絵文字のアイコン | `GameIcon src`(`images/success/items`) |

### 助手部(ナカヨシ・キズナ・オトズレ・ココロ)

| 順 | 画面 | いま | 置き換える部品 |
| --- | --- | --- | --- |
| 1 | 助手ライフの窓の中のボタン(`bad-life-sheet-buttons.jpg`) | 青・緑・橙・緑のグラデーションの帯が並ぶ | 主1つ `PlateButton tone="pink"` + 残り `thin` |
| 2 | マスモン(`56-assistant-life-masmon.jsx` 桃→橙 7 か所) | 丸いグラデーションのボタン | `PlateButton tone="pink"` / `thin` |
| 3 | 部屋・友情(`AluGo`・`AluBtn`・`56-assistant-life-friend-bond.jsx`) | 手本(r1205-028)で絵文字と 💗+ は直る。形は丸い帯のまま | 上の「ずれる所」を決めてから `PlateButton` |

### ビート部

| 順 | 画面 | いま | 置き換える部品 |
| --- | --- | --- | --- |
| 1 | マルチ(`77-screen-rhythm-multi.jsx` 丸いグラデーション 6+2 か所・「押すと一緒に遊べる」) | 丸いグラデーションのボタン・操作の説明の字 | `PlateButton`(金)・`TapCard` |
| 2 | 曲えらび・設定(`29-rhythm-screens.jsx`・`58-screen-rhythm.jsx`・`13-bgm-and-rhythm-settings.jsx` の「ON」の字) | 字の切り替え・「💬▲」 | `LampToggle`・`SegSwitch`・`ChipButton` |
| 3 | 演奏の結果(`30-rhythm-play.jsx`) | 丸いグラデーションのボタン 3 か所 | `PlateButton`(演奏中の専用の見た目はそのまま) |

### カード部

| 順 | 画面 | いま | 置き換える部品 |
| --- | --- | --- | --- |
| 1 | 対戦の画面(`84-screen-card-battle.jsx`「タップで…」「押すと…」6 か所・「ON」10 か所、`82-card-battle-core.jsx` 13 か所) | 操作の説明の字・字の切り替え | `TapCard`・`LampToggle`・送りの ▼ の印 |
| 2 | カップ・大会(`99-card-cup.jsx` 6 か所・`99-card-tournament.jsx` 3 か所) | 橙・桃のグラデーションのボタン | `PlateButton`(金) |
| 3 | デッキ編成・共有(`87-card-deck-edit.jsx`・`95-card-deck-share.jsx`) | 「押すと…」の字 | `TapCard` |

### バトル部

| 順 | 画面 | いま | 置き換える部品 |
| --- | --- | --- | --- |
| 1 | 事件簿・聖夜の名探偵(`79-screen-xmas-novel.jsx`「タップで進む」など 4 か所・グラデーション 2 か所) | 送りを字で書く | 右下の ▼ の印・小ボタン「スキップ」(§3-4)。読み物の専用の見た目はそのまま |
| 2 | モンヒロバトル(`71-screen-battle.jsx`「タップで守る」「ON」4 か所) | 操作の説明・字の切り替え | `LampToggle`。バトル中の専用の見た目はそのまま(§1) |
| 3 | 難易度・ルールを選ぶ(`19-difficulties-and-rules.jsx` 斜めのグラデーション 12 か所) | 色とりどりの斜めのグラデーションの札 | 意味のある色(難易度)は残し、面を単色 + `TapCard` |

## 置き換えるときの手順

1. その画面を 390×844 と 320×568 で撮る(前)
2. `PARTS.md` §10 の部品へ替える。言葉も短くする(「〜をする」「ON」「タップで」を消す)
3. その画面の検査の目印(`data-*`)は部品へそのまま渡す(部品は残りの属性を `<button>` に渡す)
4. 撮り直して `SKILL.md` §15 の 19・20 を見る

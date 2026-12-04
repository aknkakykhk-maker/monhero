# run-checks を速くする(r1204-047・2026-12-04〜05)

社長「ちょっと待たせ時間長い？」→「点検して速くする」。部の会話が `node tools/run-checks.js --changed` を回すと、
1回30分〜1時間かかり、1時間の上限で止まることもあった。

## 1. 測った(前)

同じ箱・4組で同時に、ほかの run-checks が動いていない状態で測った。

| 変更 | 選ばれた本数 | うち「いつも回す」短い検査 | かかった時間 |
| --- | --- | --- | --- |
| docs だけ | 395 | 394 | 約1分50秒(「いつも回す」394本の実測 107秒) |
| HOME の parts 1行(`69-screen-home.jsx`・build 込み) | 459 | 394 | **93分34秒**(実測・NG 20本) |

- 「いつも回す」394本は、4組で約107秒。待ち時間の元ではない
- 時間を食っていたのはブラウザを開く検査。HOME の1行で選ばれた上位:
  撮り比べ 11〜16分 / 助手の暮らしの画面の検査20本あまり(1本2〜8分) / 起動まわりの文字の折り返し(ja-wrap 系・1本4〜10分)/ 更新履歴の並び 10分
- 選ばれた理由は3つ
  1. **ファイル単位の名前の当たり**: そのファイルで定義された名前を1つでも見ている検査を全部選んでいた(HOME の1行で助手の暮らしの検査が20本以上)
  2. **build の版の印**: build.js が毎回書き換える `index.html`・`asset-manifest.json` が「変更」に数えられ、`boot` の語で起動まわりの重い検査が十数本入っていた
  3. **同時に回して落ちた物の回し直し**: メモリの取り合いで落ちたブラウザの検査を、最後に1本ずつ回し直す(撮り比べは11分を2回)。main で元から落ちている物も毎回回し直していた

## 2. 入れた工夫

| 工夫 | 何をするか | 守る物は減らない理由 |
| --- | --- | --- |
| 変えた行で選ぶ | 差分の行を含む定義と、同じファイルの中でそれを呼ぶ定義の名前を見ている検査だけを選ぶ。`data-…` の目印は変えた行の前後15行 | 名指しで読む検査(上限の外で必ず選ぶ段)は今までどおり。この段はもともと上限60本の内の「たぶん要る」段。差分が取れないときはファイル全体(`--whole-file` でも) |
| 版の印は数えない | `index.html`・`asset-manifest.json` の変わった行が、ハッシュ・日時・`?v=`・本体の大きさだけなら生成物扱い | 印のほかの行が1行でも変わっていれば今までどおり。build.js --check など必須検査は parts の変更で入る |
| 続きから回す | 通った検査を、作業ツリー全体の版 + main との分かれ目と一緒に `tools/out/run-checks-passed.jsonl` へ1本ずつ残す。同じ中身で回し直すと飛ばす | 1文字でも変えたら全部回し直す。`--fresh` で使わない |
| ブラウザの席 | ブラウザを開く検査は、箱の中で共有する席を取ってから始める(空きメモリ 1.2GB/本・最大4・誰も座っていなければ1本は必ず始める) | 回す検査は同じ。待つだけ |
| 元から落ちる印 | `tools/run-checks-known-fail.json` に載り、落ちた行が控えと同じなら `【元から: main でも落ちる】`。終わりのコードに数えず、1本での回し直しもしない | 控えに無い行で落ちたら今までどおり NG。直ると「今回は通った」と出る |
| 長い検査は回し直さない | 同時に回して落ちた5分超の検査は、最後の1本ずつの回し直しをしない(名前は出す) | 結果は NG のまま出る。確かめるなら `--script` |

出力の形は前のまま(`OK`/`NG` で始まる行・`合計 …` の行)。印は行の後ろに、まとめは `合計` の下の行に足しただけ。
組で同時に回したときも、最後に gate(ミハリ確認の要否)が出るようにした(前は1本ずつのときだけ出ていた)。

## 3. 後

| 変更 | 選ばれた本数 | かかった時間 |
| --- | --- | --- |
| HOME の parts 1行(同じ変更・同じ箱) | 421(選ばなかった名前の当たり 75本・版の印の2ファイル) | **35分5秒**(実測。長い検査の回し直しをやめる前。撮り比べの回し直し11分を除くと約24分) |
| 同じ中身で打ち直し | 通った物は飛ばす | 落ちた物の分だけ |
| この PR 自身(tools 13ファイル) | 460 | 21分24秒(NG 8・TIMEOUT 1。NG は全部 main でも落ちる物) |

見込み(前回の記録から): parts 1ファイル(ミッション)2分 / data 1ファイル 2分 / docs だけ 1〜2分(どれも「いつも回す」が大半)。

残る大きい物は撮り比べ(1回11分)。計測用の作業場所では更新履歴の画面(ビルド日時の表示)で違いが出た。

## 4. main で元から落ちている検査

直した(検査が本体の意図した変更に追いついていなかった物・本体は変えていない):

- `audio/bgm-all-tracks-check.js` … 曲の欄が `bgmListedTracks()`(公開日前の曲だけ隠す)になったのに合わせ、公開日のほかに絞っていないことを確かめる形に
- `assistant/event-line-bgm-check.js` … 音の部品の外へ出す名前に `fadeOutBGM` が足されたのに合わせた
- `battle/battle-mode-check.js` … WAVE の内訳にクリスマスの倍率を掛けるようになったのに合わせた(`runMode` を渡すことは見続ける)
- `ui/rotation-height-check.js` … モンサクの手動の試合の技の一覧の窓(78vh まで・中は送れる・モンサクの中だけ)を確かめた一覧に足した
- `novel/xmas-novel-bell-count-check.js` … 鐘の数の一覧(生成物)を `--write` で作り直した

すぐ直せない物は `tools/run-checks-known-fail.json` に載せた(35本)。担当の部で直したら項目を消す。

- モンサク: `battle/monsuc-arena-check.js`(技の札の字がはみ出す)・`boot/monsuc-story-wrap-check.js`(台詞の折れ1件)
- 事件簿: `novel/xmas-novel-wrap-check.js`・`novel/xmas-novel-se-check.js`(glass-shatter の音が無い)・`battle/xmas-story-tab-browser-check.js`・`battle/xmas-flow-browser-check.js`
- 助手の暮らし(16本): `assistant/assistant-life-*`・`assistant/life-peer-label-check.js` など。部屋の作りが変わったあと検査が追いついていない見込み
- HOME まわり(5本): `assistant/assistant-life-home-layout-check.js`・`boot/home-screen-guide-check.js`・`mode/raid-jack-home-say-tap-check.js`・`assistant/assistant-life-home-faces-small-check.js`・`card/card-tour-home-browser-check.js`
- 音・モンヒロビートほか(8本・この PR の検査で選ばれ、main の写しでも落ちた): `assistant/bubble-fold-all-check.js`・`mode/rhythm-flower3-event-check.js`・`ui/screen-effects-check.js`・`audio/auto-bgm-picker-browser-check.js`・`audio/title-bgm-check.js`・`audio/bgm-check.js`・`mode/rhythm-audio-meter-autofix-check.js`・`ui/rhythm-multi-assist-result-check.js`
- `audio/rhythm-loudness-check.js` は 4組で同時に回すと10分の上限で TIMEOUT(元から落ちるかは未確認・印なし)
- 印の付かない物(落ち方が「止まった場所」で控えの行が作れない): `assistant/assistant-life-ux3-check.js`(main でも落ちる)

## 5. 使い方

```
node tools/run-checks.js --changed            前と同じ。続きから・変えた行で選ぶ・席・印が自動で効く
node tools/run-checks.js --changed --fresh    通った物も全部回し直す
node tools/run-checks.js --changed --whole-file   変えたファイル全体で選ぶ(前の選び方)
```

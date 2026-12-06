# ブラウザ検査の見直し(2026-12-06 開発部)

社長(2026-12-06 21時25分ごろ)「ブラウザ検査って何？あまりにも多くない？」→ 見直しを開発部に任された。

**ブラウザ検査**は、検査の道具が本物のブラウザ(Chromium)でゲームを開き、画面を押して回って「真っ白にならない・字が切れない・
ボタンが画面の外へ出ない・保存が壊れない」などを確かめる検査。文字や関数だけでは分からない崩れを拾うためにあり、
1本ごとに「いつ・誰のどの指摘で作ったか」が頭に書いてある(ほとんどが社長・テスターさんの指摘の再発防止)。

行き先の表(どの部が直すか・2026-12-07): [`KNOWN_FAIL_45.md`](KNOWN_FAIL_45.md)

全部の一覧(名前・かかる秒数・何を見張るか・最後の変更・同じ画面を見る仲間・いま main で通るか・扱い): [`TABLE.md`](TABLE.md)

## 数字(前 → 後)

| | 前 | 後(第1弾 #9162 + 第2弾) |
| --- | --- | --- |
| ブラウザを開く検査の本数 | 316 本 | 316 本(外した物なし) |
| 合計の時間(1本ずつ回した足し算) | 約 372 分 | 約 316 分(**−56 分**) |
| うち「大きさ・場面ごとに順番に開いていた」55 本 | 約 133 分 | 約 77 分 |

- 前は `tools/run-checks-times.json`(2026-12-05 に4組で同時に回した実測)。後は書き換えた 55 本を1本ずつ回した実測(ほかは変えていない)。
  前の表が古くて短く出ていた検査が3本あり(`card-qa-board` 145 → 実際は1つずつで 308・同時で 233 など)、本当の差はこの数字より大きい
- 本数の数え方: 検査のソースが playwright か検査用の配信(:8899 など)を使う物。全検査は 972 本・約 454 分

## 何をしたか

### 1. 大きさ・場面ごとに順番に開いていた検査を、同時に進める形にした(第1弾 43 本・第2弾 12 本)

同じ画面を「縦 390・横 844・小さい 375 …」と新しいページで順番に開き、同じ手順を通す検査が 70 本あまりあった。
1回ごとに起動(約4秒)と演出の待ちがあり、**かかる時間のほとんどが待ち**だった(地図の検査は 6 つの大きさで 290 秒)。

- 部品 `tools/browser/each-page.js` の `eachPage` で、回を最大 3 つまで同時に進める。回は別のページ(別の保存)なので、
  **確かめる項目・判定・出力の順は前と同じ**。箱が混んでいる時は自分で 2 → 1 つずつ(元の動き)へ減らす
- 書き換える前に、輪の中から外の変数を書き換えていないか・輪の外の関数が共有の物を書き換えていないかを構文で洗い、
  貯めた結果を輪のあとで出す 3 本(`boot/ja-wrap-beat-*`)は、回ごとに貯めて元の順で足す形にした
- 確かめ: 55 本を書き換えの前(main)と後で回し、通る・落ちるが同じ、落ちた行も同じ(元から落ちている物は同じ行で落ちる)。
  1 つずつの設定(`MH_CHECK_PAGES=1`)と同時の出力が同じことも見た(`home-layout`・`growth-fx-chip-place`)
- わざと壊して落ちるかも見た: お話のモンスターの目印を消す → `boot/story-monsters-browser` が3つの大きさ全部で NG /
  バトルの入口の札を画面の外へ出す → `battle/battle-system-fit` が5つの大きさ全部で NG(どちらも戻した)。
  ほかに、いま main で落ちている物(地図・HOME の顔・仲良し度の札・カードの見回り など)は、書き換えたあとも前と同じ行で落ちる
- 重さ・1コマの時間を測る検査(`rhythm-visual-sync`・`rhythm-calibration`・`dye-recolor-worker` など)には使っていない

- 第2弾はカードの対戦の画面(助手のデッキ 445→236・カード部屋の回数 150→74・ごほうび 127→43・上の帯 94→36・オートの札 80→21)と
  モンヒロビートのオプション 128→50・小さい画面 79→42 など。`card-ai-deck` は今日の計測では10分の上限で時間切れだったが、上限の中で終わるようになった

主な前後(秒): 地図 290→54 / 部屋を見る 134→55 / マスモンの部屋 171→68 / けんか・仲直り 173→82 / 字の折れ(演奏中) 368→166 /
字の折れ(主な画面) 324→162 / 画面の端の帯 272→102 / マルチの演奏中の守り 271→133 / クイックの案内 201→105 / 家具 447→245

### 2. 一覧を作った

316 本を「同じ画面を見る組」に分け、いまの main(2ce14e27)で全部回した結果も付けた([`TABLE.md`](TABLE.md))。

### CI の「広い検査」での結果(2026-12-07 02時台に確かめた)

- #9162 の CI(501 本)・#9163 の CI(469 本)で、書き換えた検査のうち落ちた物は、1本を除いて main の計測と同じ顔ぶれ
  (元から落ちる一覧の物・一覧に無いが main でも落ちる物)。`boot/ja-wrap-beat-play` は手元では通るが CI では落ちる。
  これは書き換えの前の CI(12/06 13:23・15:20 の PR)でも同じく落ちていた(新曲の曲名が CI の字では「…」になる)
- `ui/time-of-day-clock-browser` だけは、CI で1本で回し直しても落ち、前の CI では回っていなかったので、元からかどうか確かめられなかった。
  手元では同時・1つずつのどちらでも通る。念のためこの1本は元の順番に回す形へ戻した(書き換えたのは 54 本になる)
- `card/card-ai-deck-browser` は CI では今も10分の上限で時間切れ(手元は 236 秒)。CI の箱は混むと同時に進める数を自分で減らすため、
  **CI の上での短縮は手元より小さい**(`ja-wrap-beat-play` は CI で 320〜350 秒 → 390 秒と縮んでいない)。数字の表の「後」は手元で1本ずつ回した値

## 外さなかった理由・まとめなかった理由

- **外した物は 0 本**。役目を終えたと言い切れる物が無かった。消えた機能を見ていると確かめられた検査は無かった
  (公開前の予告・デバッグの画面を見る検査は、いまも本体にあって通っている。ハロウィンの売り場の2本は下の「落ちる 45 本」の中で、
  機能が終わったのか検査が古いのかは担当の部の判断)。頭の説明が同じ検査(種族チャレンジとジャックの4本)は、
  行を比べると同じなのは3分の1(起動の決まり文句)で、確かめている物は別だった。迷う物は外さない決まりに従った
- **ファイルを1本にまとめた物も 0 本**。同じ画面を見る検査でも、起動の前に入れる保存(持ち物・自己ベスト・公開の印・時刻)が
  1本ずつ違い、1回開いた中でまとめると「その保存のときにだけ出る崩れ」を見逃す恐れがある。得は起動1回ぶん(約10秒)で、
  待ちを重ねる形のほうが大きく縮む(上の 55 本で −56 分)

## 見つかったこと(窓口の判断が要る)

### いまの main で、元から落ちる一覧に無いのに落ちるブラウザ検査が 45 本ある

2026-12-06 の main で 316 本を回すと、通る 249・落ちる 63(うち一覧 `tools/run-checks-known-fail.json` にある物 18)・時間切れ 4。
一覧に無い 45 本(合計 約68分ぶん)は、回すたびに赤くなり、落ちると1本ずつ回し直すのでさらに時間を食う。
多くは今日までの見た目の作り直し(プロフィール・マーケット・ミッション・曲えらび・お話の窓)に検査が追いついていない見込み。

- 手当ての案: main で `node tools/run-checks.js --refresh-known-fail --script <下の名前>` を回して一覧に載せ、担当の部で直す
- 落ち方の控えは下。全部の結果は [`TABLE.md`](TABLE.md) の「いまの main」の列

- `card/card-pvp-browser`: NG: ⑥ ビートPが、2台それぞれに増えている(勝ち+800とその日はじめての+50・負けは自分の番の数で90〜300。マルチは2倍) — A 300 → 950(lose・ランク分 200)・B 300 → 3950
- `boot/ja-wrap`: NG: 幅320 M/B管理: 札が言葉の途中で折れず、文の最後の1〜2字だけが次の行へ落ちていない — [札]「と伸ばしてやりた/いな」(11.5px) / [札]「ットを使う(あと/人)」(12.5px)
- `card/card-foe-style-browser`: NG: ①〜④ 844×390: 助手8人の型・好きなモンスター・よく使うカード・強さの組み方が切れずに出る — mua: 数字を出している( 剣士モッチーの1番乗り) / mua: 数字を出している( 剣士モッチーの1
- `assistant/quick-guide`: NG: [縦] 🔄横: 案内の窓が回した画面の中に出て、画面と同じ向きに回る — {"g":false,"p":false,"frame":true}
- `mode/rhythm-song-detail-landscape-fit`: NG: 小さい横568×320・字が広い: stay_with_me_short の右の欄があふれない — {"metaErr":"","over":[],"out":false,"overflow":5,"title"
- `boot/story-stage-landscape-browser`: NG: 844×390 ハロウィン・ナイト第2部: 回想から開いて最後までめくれる — 0枚
- `card/card-qa-board-browser`: NG: ⑩ 助手全員の結果の台詞(49本)で、記号だけが行頭に来ない(幅112〜170px) — dra/win/112px:「いい勝負だったよ。また相手してくれよな」の「。」 / dra/lose/112px:「負けた
- `boot/new-player-stories-browser`: NG: 流さなかったお話は、プロフィールのイベント回想に並ぶ — 回想に無い: きゅうこ登場・ことのはの鈴・4人のタイプ・物置の古い箱
- `card/card-shop-two-tabs-browser`: NG: ① 1パック分のとき、パックが出るのは片方だけ(3回目) — [true,true]
- `mode/rhythm-multi-layout`: NG: 検査を最後まで実行できる — locator.click: Timeout 30000ms exceeded.
- `mode/rhythm-song-row-fit`: NG: 小さい横568・字が広い: 曲の一覧の73行で、Lv.・スコア・版の札などが重ならず行に収まる — 18件 six_eternel_beat: 「799,166」が行の外へ出る / freedom_dive: 「
- `assistant/growth-fx-chip-place`: NG: 🔄横 助手ライフ(house): 仲良し度の知らせが押せるもの・字に重ならない — 1枚 mini-236 5回🎁贈る道具 3個
- `mode/extreme-browser`: locator.click: Error: strict mode violation: getByRole('button', { name: '閉じる' }) resolved to 2 elements:
- `battle/battle`: NG マスモンを近距離に配置できる
- `friends/friends-screen`: 
- `boot/ja-wrap-beat-result`: NG: リザルトで、言葉の途中で折れた所が上限(RESULT_WRAP_LIMIT)以下 — 1件(上限 0) — リザルト 844×390: 18 の区間でし／た（BAD・MI
- `monster/mermaid-browser`: 
- `market/assistant-costume-browser`: 
- `landscape-screens`: NG: M/B管理: HOMEへ戻れる
- `market/halloween-icon-browser`: 
- `boot/story-sheet-buttons-browser`: NG: 844×390: 回想から「物置の古い箱」を開いて最後までめくれる — 0枚
- `market/frame-shop-browser`: 
- `masu/unique-boost-screens`: NG: [縦] ① 固有技強化の枠: 横にはみ出さず、文字が切れていない — {"found":true,"bad":["閉じる(66>58)"],"overX":0}
- `boot/mission-claim-all`: NG: ギフトでも「手に入れたもの」の窓が出る
- `ranking/profile-frame-browser`: NG フレームのボタンがあり、はじめは「フレームなし」
- `card/card-tap-instant-browser`: NG: 守りの番になる(相手が攻めてくる) — attack
- `mode/pro-pick-room`: NG: ① 390×667: 一覧が 2段以上見える — 1.89段(見える高さ 157px・1段 83px)
- `masu/masu-enhance-layer`: NG: ブラウザで確認できた — page.evaluate: TypeError: Cannot read properties of null (reading 'click')
- `ranking/breeder-profile-browser`: NG 送る中身は1人1行ぶんだけ(ID・名前・アイコン・フレーム) — breeder_id,user_name,icon,profile_frame
- `assistant-bond-reward-browser`: NG: ④ 一覧は選んでいる助手(きき)の Lv2〜30 — 2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,
- `card/card-profile-stats-browser`: 
- `boot/page-zoom-guard`: NG: ① 直す前の形では2本指で拡大され、scrollY は0のままずれる(再現できる条件) — 倍率 1.43 / 見えている範囲のずれ 0,0 / scrollY 0
- `masu/masu-growth-breakdown`: NG: 確認できませんでした — locator.waitFor: Timeout 20000ms exceeded.
- `mode/raid-jack-screen-browser`: NG: 検査の実行 — page.waitForFunction: Timeout 30000ms exceeded.
- `battle/battle-tutorial-tactics`: NG: 確認できませんでした — locator.dispatchEvent: Timeout 30000ms exceeded.
- `mode/rhythm-song-select`: NG: 難易度ボタンごとに自己ベストが出る — 4件 / EASY,NORMAL,EXPERT,MASTER
- `ranking/power-ranking-browser`: NG 種族タブが「すべて」から並ぶ — モッチー種 / スエゾー種 / ゴーレム種 / ライガー種 / ハム種 / ピクシー種
- `battle/battle-tutorial-v2`: NG: 確認できませんでした — locator.dispatchEvent: Timeout 30000ms exceeded.
- `battle/battle-menu-browser`: 
- `mode/rhythm-forced-rotation`: NG: 回していないとき、押した場所のサブレーンが光る — 光ったサブレーン [] / 狙い 4
- `profile/profile-pickers`: 
- `mode/raid-jack-revoke-browser`: NG: 受け取っていない初討伐ギフト(中級・上級)が取り下げられ、受け取った初級と、ほかのギフトは残る — monhiro_beat_grand_open_all_v1,gift_compensation_2026073
- `browser/feature`: NG ミュートの切り替えが保存される — 切→null / 入→null
- `audio/title-bgm`: NG 起動タップがトップ画面まで届かない(誤ってボタンを押さない) — TAP TO START
- `mode/species-challenge-reward-claimed`: NG: 種族の行にクリア数が反映されている — ピクシー種 限定ピクシー・ミーア・パンドラクリア 1/22自己ベスト 1 pt使える 3体

### 時間が大きいまま残っている物(次の候補)

| 検査 | 秒 | なぜ長いか・次の手(見込み。中の手順は未調査の物を含む) |
| --- | ---: | --- |
| `card/card-pvp-browser` | 944 | 2台で最後まで戦う(本当の時間を待つ)。いま main で落ちている。カード部で直してから縮める |
| `browser/visual-compare` | 721 | 撮り比べ(主な画面を main と枝の両方で撮る)。本体を触ると必ず手元に入る。ここでは触っていない |
| `mode/rhythm-gpu-band` | 432 | 全曲・全難易度を3通りの描き方で画素比べ。新しい描き方が全員の既定になった(r1205-070 追記2)ので、ビート部で要る範囲を決める |
| `mode/rhythm-multi-spectate-start` | 374 | マルチの観戦を場合ごとに順に通す(3台ぶんのページ)。場合ごとに同時に進められる見込み |
| 曲えらびの収まり3本(`rhythm-song-title-fit`・`-row-fit`・`-detail-landscape-fit`) | 477 | 1ページで大きさを切り替えながら全曲を測る。大きさごとにページを分ければ同時に進められる(うち2本はいま main で落ちている) |
| `boot/ja-wrap` の中の24画面 | 162 | 幅ごとには同時にした。画面ごとの読み込み直し(24回)が残る |

## 守ったこと

- 保存データ・ランキング・値段・課金・公開の印・起動して真っ白にならないか(必須の4本)を見張る検査は、判定も回し方も変えていない
- ワークフロー(yml)は作っていない・`on:` も変えていない。CI の「広い検査」が選ぶ範囲は前と同じ
- 道具だけの変更なので、更新履歴・ヘルプには載せていない

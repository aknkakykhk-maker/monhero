# アワセくん 引き継ぎメモ(2026-12-22 16:25 時点)

役: 大型アプデの枝を手元で重ねて、ぶつかりと崩れを先に見つける。窓口 session_0113GBaCCe57vnmvsZ6f3TFr。
重ねた枝は手元の awase/all だけ(送らない・PR を作らない)。このメモの枝にも中身は入っていない。

## 重ね方(やり直せる)
最新 main の上に `node tools/merge-main.js --base origin/claude/<枝>` を順に。要る枝だけ名指しで fetch する(全部の fetch は15GBで終わらない)。
順: home-refresh-landscape → all-screens → refresh-b-profile → beat-screens → card-pack → reward-fx → temple-refresh-d(各 -20261222)
 → success-wood-rooms-20261222 → monsuc-new-aids-plan → monsuc-season-wear → battle-fx-boost-5-foe → dye-v2-20261222

## ぶつかり(担当へ知らせ済み)
| 2つの枝 | ファイル |
| --- | --- |
| all-screens × B組(refresh-b) | 42-refresh-stone.jsx・parts.json・tools/image/home-refresh-small-art.js |
| 石の一新 × 神殿D | 42-refresh-stone.jsx・parts.json |
| 石の一新 × success-wood | 10-core.jsx・tools/image/small-art.json |
| 石の一新 × dye-v2 | 17-release-changelog-login-missions.jsx |
| success-wood × 新助手 | data/monhero-success.js・56-monhero-success-main.jsx・56-monsuc-aidlook.jsx |
| 新助手 × season-wear / main | data/monhero-success.js |
| 石の一新 × season-wear | 56-monhero-success-main.jsx |
| 石の一新(古い main) × main | data/changelog.js・data/help.js |
どれも両方を残せば build は通る。all-screens は 0ef15304 で main を取り込み済み(次の重ね直しで確かめる)。

## 途中の確かめ
- 重ねた版(印は切): build と必須4本は OK。広い検査(--changed --full --parallel 3)を実行中。NG が出た物(main だけでの比べは未):
  changelog/monster-ko-check(56-monsuc-actfx.jsx:190・trainfx.jsx:103) / ui/ui-kanji-check(44-reward-fx.jsx:314「つぎへ」) /
  viewport-height-check(44-reward-fx.jsx の 100vh 6件) / image-asset-check(home-refresh の profile.webp・profile-plate.webp が未使用) /
  market/disc-rebirth-check / masu/monster-detail-actions-check / mode/rhythm-presentation-check
- 印を全部「入」(HOME_REFRESH・DYE_V2_OPEN・BATTLE_FX_BOOST・monsucBeta4)の写しで撮影中(tools/browser/visual-shoot.js --with-monsuc)。縦390 の途中まで目で確認:
  - M/B管理→マスモン一覧(モンヒロビート)の上の数の札の字が見えない(main との比べは未)
  - モンサクのトップ(モンサクルーム)だけ白っぽい板で、木でも石でもない
  - 縦320・横844、印「切」と本番の見た目の比べは未

## 追記(2026-12-22 19:50 ごろ): 2回目の重ね直し(手元の awase/all2)
- 重ねる前に各枝の先端を取り直す(古い先端で比べると、直った物を崩れと報告してしまう)
- 順: main → all-screens(B・C組入り) → home-refresh-landscape → temple → settings-refresh → beat-screens → card-pack → card-refresh-takujo → reward-fx → refresh-life
  → success-wood-rooms → monsuc-new-aids-plan → monsuc-season-wear → battle-fx-boost-6-apoc(5 を含む) → dye-v2-parts3(dye-v2 を含む) → sumizumi-battle-moves(土台4本を含む)
- 毎回の衝突: 42-refresh-stone.jsx の CSS を足す行・parts.json(両方残す)。10-core.jsx・small-art.json・undefined-reference-check.js(両方残す)
  モンサク3ファイル(磨き×新助手)・台詞6本(磨き×季節の服)・14-audio(技の演出の playSeFileAt)・17-release(印の並び)・60-app の onOpenMarket(スミズミ×ホーム: openHomeMarket の中に2行足す)
- 必須4本 OK。前に落ちた検査は、ui-kanji(42-refresh-f-options)と layout-consistency(CARD_PACK_OPEN)の2本だけ残り、担当へ送付済み。窓口へ第2報まで送付済み
- 次: 重ね版の撮り直し(印「入」3サイズ・「切」と本番の比べ)と広い検査。撮影は tools/browser/visual-shoot.js --with-monsuc --sizes tate,tate-s,yoko(印「入」の4つは第1回の本文)
- 台本 monhero-success-script-*.js は生成物。重ねてぶつかったら手で足さず、重ねたあと node tools/success/build-script.js(確かめは --check)。季節の服は #10556 で磨き(木の画面)より先に main へ入る見込み

## 追記(12/23 12時ごろ): 窓口の新しい進め方
- 土台 main+#10583 → #10593・#10580 → #10585+monsuc-new-aids → #10587(main と衝突していた。解いた版は claude/beat-play-polish-off-wip 1546e3f5)・#10601(控え claude/beat-singularity-keep-1223 f4cf01a9) → ④#10597・続きの枝・claude/tactics-clear-20261222
- 軽い写し(scratchpad/re)で重ねる。道具: scratchpad の stack3.sh と r3/*.py。足すごとに run-checks --changed --base 直前の枝。全部の検査は大きい節目だけ
- ③(#10601 まで)の印全部入りの通し済み: 撮影213枚・検査513本中501。結果は窓口へ送付済み

## 追記(12/23 昼): ④の重ね(scratchpad/re の awase/k4)
- origin/main から: refresh-rest4-20261223 → dye-v2-parts3 → battle-fx-boost-6-apoc → success-wood(取り込み済み) → monsuc-new-aids → beat-singularity-keep-1223 → tactics-clear → card-pack → card-refresh-takujo → news-screen-refresh → boot-loading-refresh
- 外した: beat-play-polish-off-wip(#10587。30-rhythm-play で #10601 と衝突・リッタイくん2が解く)、beat-check-fixes(役目終わり)
- 結果: 527本中525本OK。残り success-sound-check(se-su-levelup-s-* を reward-fx が使う)と big-update-release-check(ビートの枝待ち)
- まとめ役: イッシンくん3 session_0113GBaCgqUDXThEnVuTQvgh

## 追記(12/23 午後): 重さ
- カードバトル縦と モンサク育成が本番超え(BATTLE_FX_BOOST / monsucBeta4 の分)。ビートはマトメくんが測る。数字と測り方は scratchpad の r3/perf と窓口への知らせ

## 引き継ぎ(2026-12-23 20:30 JST ごろ)
- 役の仕事: 大型アップデートの重ね検査(済)→ 重さの測り(公開を止める条件ではなくなった・r1223-120。公開後に軽くする順番の材料)
- まとめ役: イッシンくん6 session_0113GBaCcehD9b18mrszKdoP / 窓口 session_0113GBaCCe57vnmvsZ6f3TFr
- 最後の数字(0186789a 対 9e7ce886・monsucBoutNew 切): カードバトルは止まりと山が本番超え(HOME_REFRESH と BATTLE_FX_BOOST の両方が効く)。モンサク・HOME は差なし。ビートはマトメくん
- 測り方: 1つずつ順番・本番と交互・6回以上・PSS 合計(scratchpad の r3/peak2.py はソダテくん3の道具)。合否の版ではトップ画面の「トップ画面へ進む」が無いので、perf-msx の押す所を「有れば押す」に直す
- 続きがあれば: ビート1曲の自分の測りは未実施(マトメくんの数字を使った)。束5より後の版の測り直しは依頼が来たら

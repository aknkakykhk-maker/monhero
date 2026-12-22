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

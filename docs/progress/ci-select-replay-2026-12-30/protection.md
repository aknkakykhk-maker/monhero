# 守りに追加する検査の確認結果

[元の仕分け表](https://github.com/aknkakykhk-maker/monhero/blob/80d0566f4d406f00e4daeec0f1134d1f097f4cd6/docs/progress/ci-wait-duet-2026-12-29/checks-class.csv) の「守り」180本を、開始時の main（`09ca55075bea`）の判定と突き合わせた。94本は既に対象。残り86本の検査の中身を確認し、**85本を追加**した。表のリンクは判定の根拠にした行。

## レビューで追加した保存の2本

元の86本を調べた後、#11292 で増えた次の2本も確認した。今回の追加は下の表の85本と合わせて **87本**。どちらも単独の命令名で呼ばれるので、まとめ書きの検査名だけでは守れない。

| 検査 | 確かめていること |
| --- | --- |
| [mode/beat-quest-slots-check.js](../../../tools/mode/beat-quest-slots-check.js) | まとめ書きのうち[データ選び](../../../tools/mode/lib/beat-quest-slots.js)を実行する。保存先の分離、書き込み中断時の復旧、別のデータを上書きしないこと |
| [mode/beat-quest-slots-worn-check.js](../../../tools/mode/beat-quest-slots-worn-check.js) | 別のデータで装備中の品を溶かす・合成する・捨てる操作を拒否し、保存内容が変わらないこと |

## 元の86本の内訳

| 主な検査対象 | 追加本数 | 判断した内容 |
| --- | ---: | --- |
| 保存 | 51 | 移行・復旧・残高や所持品の整合・二重登録の防止。書き込み前に取引の成立条件を確かめる物も含む |
| ランキング | 7 | 確定順位、種別ごとの集計値、本人の記録 |
| 秘密 | 7 | 認証・権限・非公開情報へのアクセス |
| 公開 | 20 | 配信内容・更新経路・公開印・本番との隔離 |
| 追加しない | 1 | 37番。受領済みの表示だけを確認する。通常の検査に残す |

[判定の一覧](../../../tools/run-checks-protect.js) はパスを完全一致で調べる。小分けの引数は無視する。従来の名前の判定はそのまま。対象を無条件で毎回実行する変更はない。選ばれたときに長さだけで夜へ送らず、他の枝で同じ赤が出ても「不安定」を理由に通さない。元からの赤との照合、単独での再試行や合否の基準は従来どおり。

追加前の時間表では、2番のカード同時購入の検査が130.9秒で自動振り分けの60秒を超える。今回の保護により、関係する変更でこの検査が昼に残ることがある。夜の一覧は変えていない。

| 番号 | 検査（tools/ 以下） | 区分 | 確認したこと |
| ---: | --- | --- | --- |
| 1 | [`masu/rite-press-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/rite-press-check.js#L78) | 保存 | 儀式の連打後も保存された個体・通貨・道具が1回分と同じ。 |
| 2 | [`card/card-shop-two-tabs-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-shop-two-tabs-browser-check.js#L155) | 保存 | 同時購入した2タブ間でカードや支払いを上書きしない。 |
| 3 | [`boot/player-gift-marks-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/player-gift-marks-browser-check.js#L97) | 保存 | 保存失敗時も別のギフトが残り、受け取り済みの人に重ねて配らない。 |
| 4 | [`mode/beat-quest-loot-record-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-loot-record-check.js#L68) | 保存 | 同時に受け取っても戦利品と続きの記録にずれが出ない。 |
| 5 | [`mode/beat-quest-commit-chain-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-commit-chain-check.js#L5) | 保存 | まとめ書きの連続操作を指定し、中断時の支払いと取得の整合を検証。 |
| 6 | [`masu/soul-rank-rescue-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/soul-rank-rescue-check.js#L73) | 保存 | 旧個体の救済後に変更前の控えが残り、再実行で重複補填しない。 |
| 7 | [`mode/beat-quest-commit-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-commit-check.js#L216) | 保存 | 書き込み中断から再起動しても取引の片側だけが残らない。 |
| 8 | [`boot/mission-go-run-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/mission-go-run-check.js#L123) | 保存 | 周回から画面を移った後の保存残高で報酬消失や二重加算を検出。 |
| 9 | [`boot/other-tab-cloud-lost-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/other-tab-cloud-lost-check.js#L65) | 保存 | 別タブとの競合後に経験値の進んだ版から再開できる。 |
| 10 | [`masu/item-temple-guard-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/item-temple-guard-check.js#L100) | 保存 | 片側の保存に失敗すると券と個体が両方とも元に戻る。 |
| 11 | [`mode/rhythm-rank-all-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/rhythm-rank-all-check.js#L77) | ランキング | 全曲の順位・難易度別の並びと対象人数をデータから照合。 |
| 12 | [`mode/beat-quest-resume-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-resume-check.js#L63) | 保存 | 再開時に体力や経験値を復元し、敗北時には続きの記録を消す。 |
| 13 | [`boot/mission-claim-all-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/mission-claim-all-check.js#L146) | 保存 | 一括受け取りの二度押しや再起動後も通貨とギフトが重複しない。 |
| 14 | [`mode/beat-quest-release-flip-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-release-flip-check.js#L114) | 公開 | 体験版の公開印を切り替えた配信物でランキングへの通信を禁止。 |
| 15 | [`market/wallet-latest-value-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/market/wallet-latest-value-check.js#L166) | 保存 | 書き込み失敗で個体・道具・残高の取引が片側だけ残らない。 |
| 16 | [`boot/market-item-quantity-purchase-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/market-item-quantity-purchase-check.js#L62) | 保存 | 購入後に保存する残高と所持数を対で検証し、残高不足時には両方を維持。 |
| 17 | [`masu/legacy-dist-apt-boosts-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/legacy-dist-apt-boosts-check.js#L25) | 保存 | 旧適性値を移行できない場合は中止し、入力の育成値を変更しない。 |
| 18 | [`mode/raid-jack-reward-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/raid-jack-reward-check.js#L233) | 保存 | 受領印の重複防止と個体・結晶・再編の書の一括保存を検証。 |
| 19 | [`masu/breakthrough-item-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/breakthrough-item-check.js#L160) | 保存 | クリア報酬や限界突破で、成功時だけ1回消費し失敗時には減らさない。 |
| 20 | [`card/card-auto-ticket-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-auto-ticket-browser-check.js#L158) | 保存 | 券の消費と保存された追加回数を照合。 |
| 21 | [`market/wallet-screens-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/market/wallet-screens-browser-check.js#L68) | 保存 | 本物の画面で複数の受け取り・支払い前後の保存値を照合。 |
| 22 | [`mode/beat-quest-commit-chain-inherit-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-commit-chain-inherit-check.js#L5) | 保存 | まとめ書きの連続操作のうち継承側を指定し、書き込みの途中停止を検証。 |
| 23 | [`assistant-bond-reward-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/assistant-bond-reward-browser-check.js#L135) | 保存 | 仲良し度の報酬の印が残り、開き直しても重ねて届かない。 |
| 24 | [`mode/beat-quest-commit-craft-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-commit-craft-check.js#L5) | 保存 | 防具・アクセ・刻印の取引を指定し、中断時の一括保存を検証。 |
| 25 | [`mode/beat-quest-commit-guard-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-commit-guard-check.js#L5) | 保存 | まとめ書きの保存順と復旧時の記録の読み方を指定して検証。 |
| 26 | [`boot/debug-passphrase-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/debug-passphrase-browser-check.js#L76) | 秘密 | 誤った合言葉で設定を開けず、認証を記憶しない。 |
| 27 | [`run/expedition-claim-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/run/expedition-claim-check.js#L53) | 保存 | 遠征の受取後に保存された消費数と突破回数を実際の結果と照合。 |
| 28 | [`image/unpublished-art-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/image/unpublished-art-browser-check.js#L92) | 公開 | 配信から除外した原本をゲームが要求せず、配信対象の絵が欠けない。 |
| 29 | [`boot/asset-prefetch-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/asset-prefetch-check.js#L345) | 保存 | 事前ダウンロードでほかのセーブキーを変更しない。 |
| 30 | [`boot/game-chunks-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/game-chunks-browser-check.js#L116) | 公開 | 新版公開直後に古い分割ファイルが混ざらず新しい本体が起動する。 |
| 31 | [`mode/beat-quest-fresh-start-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-fresh-start-check.js#L113) | 保存 | 新版の初期化で旧版の隊・共通装備・順位の控えを書き換えない。 |
| 32 | [`battle/score-shrink-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/battle/score-shrink-browser-check.js#L110) | 保存 | 旧スコアの変換を1回に限定し、別のモードの記録は維持。 |
| 33 | [`mode/raid-jack-revoke-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/raid-jack-revoke-browser-check.js#L132) | 保存 | 誤配信を取り下げた後も正しいギフトと配布済みの印が残る。 |
| 34 | [`mode/raid-jack-reward-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/raid-jack-reward-browser-check.js#L170) | ランキング | 種別を替えたときの人数、合計と1曲あたりの最大値を照合。 |
| 35 | [`boot/item-write-guard-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/item-write-guard-check.js#L45) | 保存 | 不正な持ち物の上書きや取り消した取引の減少記録を防ぐ。 |
| 36 | [`boot/gift-write-order-browser-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/gift-write-order-browser-check.js#L66) | 保存 | 通信中に受け取ったギフトを古い一覧で書き戻さない。 |
| 37 | [`mode/species-challenge-reward-claimed-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/species-challenge-reward-claimed-check.js#L156) | 対象外 | 用意した受領済みの記録に応じた色・取り消し線と見出しの表示を検査。受領処理や記録の保持は検証しない。 |
| 38 | [`mode/beat-quest-tried-drop-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-tried-drop-check.js#L44) | 保存 | 試用記録の消去対象を限定し、現役のデータを削除しない。 |
| 39 | [`image/home-refresh-manifest-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/image/home-refresh-manifest-check.js#L26) | 公開 | 公開印に応じて事前配信一覧に載せる絵と音を照合。 |
| 40 | [`repo/no-production-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/repo/no-production-check.js#L69) | 公開 | ブラウザや検査の起動方法が変わっても、本番のデータベースに通信しない。 |
| 41 | [`image/unpublished-art-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/image/unpublished-art-check.js#L49) | 公開 | 配信から除く原画を公開物とダウンロード一覧に残さない。 |
| 42 | [`card/card-tournament-run-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-tournament-run-check.js#L128) | ランキング | 大会を終えた後の順位、報酬の件数と再実行時の重複を照合。 |
| 43 | [`card/card-cup-run-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-cup-run-check.js#L120) | ランキング | 個人杯の勝ち数と同率を含む確定順位を照合。 |
| 44 | [`repo/deployed-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/repo/deployed-check.js#L95) | 公開 | 公開中の版・日時・中身が本流のものと一致するか照合。 |
| 45 | [`site-revision-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/site-revision-check.js#L137) | 公開 | 配信の版が変わった場合の誤った再利用と、照合の欠落を防ぐ。 |
| 46 | [`boot/data-cache-key-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/data-cache-key-check.js#L73) | 公開 | 配信するファイルの中身と読み込み用の版の印を照合。 |
| 47 | [`hooks/no-production-env-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/hooks/no-production-env-check.js#L35) | 公開 | 作業開始時に、本番への接続を止める仕組みを有効にする。 |
| 48 | [`mode/beat-quest-tavern-recovery-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-tavern-recovery-check.js#L142) | 保存 | 酒場で書き直しや復旧をしても仲間を失わず、重複させない。 |
| 49 | [`repo/deploy-gate-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/repo/deploy-gate-check.js#L33) | 公開 | 本番が進んだとき、古い版で上書きしないよう公開の判定を照合。 |
| 50 | [`boot/hiden-keep-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/hiden-keep-check.js#L62) | 保存 | 別の道具の保存内容を消したり、古い記録で上書きしたりしない。 |
| 51 | [`assistant/assistant-update-notice-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/assistant/assistant-update-notice-check.js#L173) | 保存 | 告知を閉じたときの既読の保存、重複と不正な値の除去まで確認。 |
| 52 | [`boot/big-update-release-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/big-update-release-check.js#L65) | 公開 | 大型更新の公開印の入れ忘れ・不一致と手順表への記載を確認。 |
| 53 | [`boot/mission-gift-badge-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/mission-gift-badge-check.js#L106) | 保存 | ギフトと受取履歴の書き込み順を守り、二重の作成を防ぐ。 |
| 54 | [`boot/gift-login-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/gift-login-check.js#L18) | 保存 | ログイン時の重複配布を防ぎ、受け取った後の残高も照合。 |
| 55 | [`boot/mission-renewal-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/mission-renewal-check.js#L259) | 秘密 | ミッション用の表への利用者の直接アクセスを制限し、受取済みの再配布も防ぐ。 |
| 56 | [`boot/new-player-campaign-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/new-player-campaign-check.js#L71) | 保存 | 新規向けギフトを受け取っても、別の持ち物や残高を維持。 |
| 57 | [`masu/masu-register-once-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/masu-register-once-check.js#L16) | 保存 | 登録ボタンの連打で仲間の登録処理を二重に呼ばない。 |
| 58 | [`assistant-bond-reward-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/assistant-bond-reward-check.js#L108) | 保存 | 仲良し度の報酬と配布済みの印が対応し、再配布も防ぐ。 |
| 59 | [`boot/boot-door-flag-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/boot-door-flag-check.js#L19) | 公開 | 組み立て後の起動用の印とホームの公開印が一致するか照合。 |
| 60 | [`boot/debug-passphrase-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/debug-passphrase-check.js#L32) | 秘密 | デバッグの合言葉の保管形式を検査し、誤った入力を拒否。 |
| 61 | [`friends/friend-store-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/friends/friend-store-check.js#L61) | 秘密 | 承認前や第三者から詳細が見えず、別の人の端末の印を流用しない。 |
| 62 | [`game-chunks-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/game-chunks-check.js#L4) | 公開 | 配信する分割ファイルをつないだ結果が元の本体と完全一致するか検査。 |
| 63 | [`masu/legacy-regeneration-baseline-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/legacy-regeneration-baseline-check.js#L36) | 保存 | 旧個体の移行で複数の基礎値が考えられる場合は、安全と判定しない。 |
| 64 | [`masu/masu-baseline-resolution-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/masu-baseline-resolution-check.js#L103) | 保存 | 旧形式の育成値を誤って移行可能と扱わず、復元できる値を照合。 |
| 65 | [`masu/party-set-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/masu/party-set-check.js#L15) | 保存 | 旧セーブの編成を移し、使用中の編成を復元。 |
| 66 | [`update-notice-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/update-notice-check.js#L45) | 公開 | 公開後の新しい版の検知、版の付け方と更新処理を照合。 |
| 67 | [`battle/score-shrink-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/battle/score-shrink-check.js#L130) | 保存 | 旧スコアの縮小を繰り返さず、対象外の記録を維持。 |
| 68 | [`boot/gift-claim-transaction-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/gift-claim-transaction-check.js#L41) | 保存 | ギフトと所持品を一括保存し、失敗時には両方を戻す。 |
| 69 | [`repo/deployed-rule-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/repo/deployed-rule-check.js#L15) | 公開 | 公開待ちと本番の遅れを区別し、古い版を見落とさない。 |
| 70 | [`repo/pages-songs-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/repo/pages-songs-check.js#L74) | 公開 | 曲の置き場を確認できた分だけ除外し、公開手順の順番も照合。 |
| 71 | [`assistant/assistant-partner-unlock-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/assistant/assistant-partner-unlock-check.js#L61) | 保存 | 解放済みの助手が保存し直した後も残り、壊れた保存値も扱える。 |
| 72 | [`assistant/edge-serve-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/assistant/edge-serve-check.js#L73) | 秘密 | 許可されない送信元から中継役への要求を拒否。 |
| 73 | [`assistant/sorashido-gift-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/assistant/sorashido-gift-check.js#L56) | 保存 | おみやげと受領の印を同じ取引で保存。 |
| 74 | [`boot/cloud-auth-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/cloud-auth-check.js#L91) | 秘密 | 壊れた認証情報を拒み、ログインで既存の保存値を変えない。 |
| 75 | [`boot/event-replay-release-flag-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/boot/event-replay-release-flag-check.js#L34) | 公開 | 回想の公開印がすべて出し分けの表に登録されているか照合。 |
| 76 | [`card/card-auto-ticket-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-auto-ticket-check.js#L131) | 保存 | セッション券の消費と保存した追加の報酬回数を照合。 |
| 77 | [`card/card-cup-live-sql-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-cup-live-sql-check.js#L123) | ランキング | 個人杯で本人確認と勝敗からの確定順位を検証。 |
| 78 | [`card/card-cup-prize-wallet-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-cup-prize-wallet-check.js#L145) | 保存 | 参加費・賞品の再送で二重に受け取らない。 |
| 79 | [`card/card-gacha-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-gacha-check.js#L188) | 保存 | 交換を続けて押してもカタログとカードの増減は1回分。 |
| 80 | [`card/card-tour-history-sql-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/card/card-tour-history-sql-check.js#L74) | ランキング | 過去の大会で本人の順位を照合し、不参加者には順位を付けない。 |
| 81 | [`friends/alf-note-gift-already-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/friends/alf-note-gift-already-check.js#L24) | 保存 | 二度目はギフトが増えず、保存失敗時は受け取りにならない。 |
| 82 | [`mode/beat-quest-release-flags-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/beat-quest-release-flags-check.js#L17) | 公開 | 体験版と告知の公開印の片方だけを入れず、遊べる章を限定。 |
| 83 | [`mode/rhythm-best-keep-unknown-difficulty-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/mode/rhythm-best-keep-unknown-difficulty-check.js#L79) | 保存 | この版が知らない難易度の自己ベストを読み直しで消さない。 |
| 84 | [`success/monsuc-beta4-sql-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/success/monsuc-beta4-sql-check.js#L29) | ランキング | 版ごとの順位の登録先・採点と実行権限を照合。 |
| 85 | [`success/monsuc-bout-flag-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/success/monsuc-bout-flag-check.js#L9) | 公開 | 新しい試合の公開印が切なら配信先で有効にならない。 |
| 86 | [`analysis/analysis-gateway-check.js`](https://github.com/aknkakykhk-maker/monhero/blob/09ca55075bea9db661b15e4c48f51ee5b2e3282f/tools/analysis/analysis-gateway-check.js#L102) | 秘密 | 合言葉が違う要求を拒み、返事にも合言葉を含めない。 |

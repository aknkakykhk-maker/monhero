# 全画面の一覧(いまの写真・差・作業の大きさ・組)

2026-12-22。写真は本番(main の 0df2bfbc)を縦390で撮った物。区分ごとに1枚(`now/`)で、写真の上の名前がこの表の「場面」と同じ。
開き方は「画面」の列の「→」のとおり(HOME から押す順)。機械で同じ手順を開くには `node tools/browser/visual-shoot.js --only <場面>`。

- 差: 新しいホームとの見た目の差(目で見て付けた)
- よく開く: 数は測っていない。HOME からの近さと、毎日のミッションに入るかどうかで付けた見込み
- 作業: 見本の共通の決まりが効いたあとに残る量の見込み。小 = 色と並びの確かめだけ / 中 = 札や見出しの組み替えあり / 大 = 画面の主役から組み直す
- 写真「無し」は、試す用の新しいデータでは開けなかった画面(材料やマスモンが足りないなど)。広げる時に、データを足して撮る

合わせて 130 場面(写真 113)。差: 大 24・中 77・小 10、ほかの担当の画面 19。

| 場面 | 画面 | よく開く | 差 | 作業 | 組 | 変えるファイル | 印 | いまの写真 |
|---|---|---|---|---|---|---|---|---|
| `home` | HOME / HOME | ほぼ毎回 | — | — | — | 69-home-refresh | トビラくん | [home](now/home.webp) |
| `home-assistant-menu` | HOME / 助手の吹き出しと「?」(HOME) | ほぼ毎回 | — | — | — | 69-home-refresh | トビラくん | [home](now/home.webp) |
| `home-assistant-help` | HOME / 助手の説明(HOME) | ほぼ毎回 | — | — | — | 69-home-refresh | トビラくん | [home](now/home.webp) |
| `mission` | HOME / ミッション | ほぼ毎回 | 中 | 小 | B | 52-screen-missions・53-screen-gift-box |  | [home](now/home.webp) |
| `gift` | HOME / ギフト | ほぼ毎回 | 中 | 小 | B | 52-screen-missions・53-screen-gift-box |  | [home](now/home.webp) |
| `reward-receipt` | HOME / ギフト → 全て受け取る → 手に入れたもの | ほぼ毎回 | 中 | 小 | B | 52-screen-missions・53-screen-gift-box |  | [home](now/home.webp) |
| `login-bonus-list` | HOME / ギフト → ログインボーナス(7日の一覧の窓) | ほぼ毎回 | 中 | 小 | B | 52-screen-missions・53-screen-gift-box |  | [home](now/home.webp) |
| `market` | マーケット / マーケット | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [market](now/market.webp) |
| `market-diamond` | マーケット / ダイヤショップ | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [market](now/market.webp) |
| `battle-menu` | カードバトル / モンヒロバトル(仕組みを選ぶ) | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [battle](now/battle.webp) |
| `battle-classic` | カードバトル / クラシック(モード選択) | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [battle](now/battle.webp) |
| `battle-quick` | カードバトル / クイックモード(難易度) | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [battle](now/battle.webp) |
| `battle-diff` | カードバトル / チャレンジ(難易度) | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [battle](now/battle.webp) |
| `battle-hero` | カードバトル / 勇者モンを選ぶ | ほぼ毎回 | 大 | 中 | E | 67-screen-pick・60-app・44-growth-fx |  | [battle](now/battle.webp) |
| `battle-play` | カードバトル / クラシックの対戦中 | ほぼ毎回 | 大 | 大 | E | 71-screen-battle(技の演出には触れない) | ジンくん・エンシュツくんと調整 | [battle](now/battle.webp) |
| `battle-wave-result` | カードバトル / WAVE のリザルト | ほぼ毎回 | 大 | 中 | E | 67-screen-pick・60-app・44-growth-fx |  | 無し |
| `battle-reward-pick` | カードバトル / WAVE のあとのトレーニング(強化を選ぶ) | ほぼ毎回 | 大 | 中 | E | 67-screen-pick・60-app・44-growth-fx |  | 無し |
| `battle-champion` | カードバトル / 最終リザルト(CHAMPION) | ほぼ毎回 | 大 | 中 | E | 67-screen-pick・60-app・44-growth-fx |  | [battle](now/battle.webp) |
| `battle-gave-up` | カードバトル / あきらめたとき(ゲームオーバーと同じ部品) | ほぼ毎回 | 大 | 中 | E | 67-screen-pick・60-app・44-growth-fx |  | [battle](now/battle.webp) |
| `battle-play-quick` | カードバトル / クイックの対戦中 | ほぼ毎回 | 大 | 大 | E | 71-screen-battle(技の演出には触れない) | ジンくん・エンシュツくんと調整 | [battle](now/battle.webp) |
| `tactics-play` | タクティクス / タクティクスプロの対戦中 | ほぼ毎回 | 大 | 大 | E | 71-screen-battle(技の演出には触れない) | ジンくん・エンシュツくんと調整 | [battle](now/battle.webp) |
| `beat-top` | モンヒロビート / モンヒロビート | ほぼ毎回 | 中 | 中 | F | 77-screen-rhythm-multi(絵の下のボタン) | 上の絵はトビラくん | [beat](now/beat.webp) |
| `beat-songs` | モンヒロビート / 曲えらび(ソロライブ) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-songs-rot` | モンヒロビート / 曲えらび(ソロライブ・🔄横) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-songs-versions` | モンヒロビート / 曲えらび(版がある曲) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-songs-versions-rot` | モンヒロビート / 曲えらび(版がある曲・🔄横) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-diff` | モンヒロビート / 曲を選んで難易度を選んだ所 | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-play` | モンヒロビート / 演奏中(始まって少し) | ほぼ毎回 | — | — | — | 71〜78 演奏画面 | リッタイくん | [beat](now/beat.webp) |
| `beat-result` | モンヒロビート / 結果(最後まで演奏したあと) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-result-close` | モンヒロビート / 結果(ランクアップを閉じたあと) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `beat-event` | モンヒロビート / 曲えらび(イベント開催中の時計) | ほぼ毎回 | 大 | 大 | F | 77・78-screen-rhythm-*(曲の絵と難易度の色は残す) | リッタイくんと調整 | [beat](now/beat.webp) |
| `life-top` | 助手ライフ / 助手ライフ | ほぼ毎回 | 中 | 中 | H | 56-assistant-life-* | 桃の色はそのまま | [life](now/life.webp) |
| `life-chat` | 助手ライフ / おしゃべり | ほぼ毎回 | 中 | 中 | H | 56-assistant-life-* | 桃の色はそのまま | 無し |
| `mb-master` | 図鑑 / マスモン一覧(バトル) | ほぼ毎回 | 大 | 済 | 見本 | 42-refresh-skin・60-app・55・59 | ★今回の見本 | [mb](now/mb.webp) |
| `life-masmon` | 助手ライフ / 助手ライフ → 下のタブ「マスモン」 | ほぼ毎回 | 中 | 中 | H | 56-assistant-life-* | 桃の色はそのまま | [life](now/life.webp) |
| `life-masmon-row` | 助手ライフ / 助手ライフ → マスモン → 1行目を押した所 | ほぼ毎回 | 中 | 中 | H | 56-assistant-life-* | 桃の色はそのまま | 無し |
| `profile` | HOME / プロフィール | ときどき | 中 | 中 | B | 56-screen-profile・54-screen-item-inventory・75-screen-friends |  | [home](now/home.webp) |
| `profile-records` | HOME / プロフィール → 記録 | ときどき | 中 | 中 | B | 56-screen-profile・54-screen-item-inventory・75-screen-friends |  | [home](now/home.webp) |
| `profile-assistant` | HOME / プロフィール → 助手 | ときどき | 中 | 中 | B | 56-screen-profile・54-screen-item-inventory・75-screen-friends |  | [home](now/home.webp) |
| `profile-looks` | HOME / プロフィール → 見た目 | ときどき | 中 | 中 | B | 56-screen-profile・54-screen-item-inventory・75-screen-friends |  | [home](now/home.webp) |
| `replay-list` | HOME / プロフィール → イベント回想(まとまりを開いた所) | ときどき | 中 | 中 | B | 56-screen-profile・54-screen-item-inventory・75-screen-friends |  | [home](now/home.webp) |
| `replay-end` | HOME / イベント回想 → お話の締め(終わり) | ときどき | 中 | 中 | B | 56-screen-profile・54-screen-item-inventory・75-screen-friends |  | [home](now/home.webp) |
| `temple` | HOME / 神殿 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-regen` | HOME / 神殿 → 再生 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-fusion` | HOME / 神殿 → 合体 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-rebirth` | HOME / 神殿 → 限界突破 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-transcend` | HOME / 神殿 → 超越 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-soul` | HOME / 神殿 → 魂格進化 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-offering` | HOME / 神殿 → お布施 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-reincarnate` | HOME / 神殿 → 転生 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-donation` | HOME / 神殿 → 寄付 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-regen-detail` | HOME / 神殿 → 再生 → 再生詳細 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | [temple](now/temple.webp) |
| `temple-offering-detail` | HOME / 神殿 → お布施 → 量を決める | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `temple-fusion-sub` | HOME / 神殿 → 合体 → 副を選ぶ | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `temple-rebirth-skill` | HOME / 神殿 → 限界突破 → 固有技選択 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `temple-reincarnate-skill` | HOME / 神殿 → 転生 → 固有技選択 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `temple-transcend-ritual` | HOME / 神殿 → 超越 → 超越の儀式 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `temple-soul-ritual` | HOME / 神殿 → 魂格進化 → 魂格進化の儀 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `temple-fusion-confirm` | HOME / 神殿 → 合体 → 合体の確認 | ときどき | 中 | 中 | D | 61・62・66-screen-masu-* |  | 無し |
| `market-diamond-assist` | マーケット / ダイヤショップ → アシスト | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-diamond-item` | マーケット / ダイヤショップ → アイテム | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-diamond-costume` | マーケット / ダイヤショップ → 着替え | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | 無し |
| `market-breeder` | マーケット / ブリーダーP交換所 | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-exchange` | マーケット / アイテム交換所 | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-event` | マーケット / ビートP交換所 | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-event-song` | マーケット / ビートP交換所 → 曲 | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-event-item` | マーケット / ビートP交換所 → アイテム | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-event-folded` | マーケット / ビートP交換所 → ひとことをたたんだ所 | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `market-event-switch` | マーケット / ビートP交換所 → 曲を送ってアイテムへ | ときどき | 小 | 小 | A | 55-screen-breeder-market・20-market-notices-help |  | [market](now/market.webp) |
| `battle-ranking` | カードバトル / ランキング | ときどき | 中 | 小 | E | 60-app(決まりは見本で済み) |  | [battle](now/battle.webp) |
| `tactics-mode` | タクティクス / タクティクス(モード選択) | ときどき | 中 | 小 | E | 60-app(決まりは見本で済み) |  | [battle](now/battle.webp) |
| `tactics-diff` | タクティクス / タクティクスプロ(難易度) | ときどき | 中 | 小 | E | 60-app(決まりは見本で済み) |  | [battle](now/battle.webp) |
| `beat-ranking` | モンヒロビート / この曲の全国ランキング | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `beat-ranking-rot` | モンヒロビート / この曲の全国ランキング(🔄横) | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `beat-ranking-rot-weekly` | モンヒロビート / 全国ランキングの週間(🔄横) | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `beat-rank-hub-national` | モンヒロビート / ランキング(下のタブ: national) | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `beat-rank-hub-buddy` | モンヒロビート / ランキング(下のタブ: buddy) | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `beat-rank-hub-beatRank` | モンヒロビート / ランキング(下のタブ: beatRank) | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `beat-rank-hub-weekly` | モンヒロビート / ランキング(上のタブ: 週間) | ときどき | 中 | 中 | F | 77-screen-rhythm-multi・80-screen-rhythm-buddy |  | [beat](now/beat.webp) |
| `card-top` | カードバトル / MFバトルカード | ときどき | 大 | 大 | G | 84〜99-card-* |  | [battle](now/battle.webp) |
| `mb` | 図鑑 / M/B管理 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `mb-base` | 図鑑 / ベースモン一覧 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `mb-master-beat` | 図鑑 / マスモン一覧(モンヒロビート) | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `mb-dex` | 図鑑 / モンスター図鑑 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `mb-party` | 図鑑 / モンスター編成 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `mb-ranch` | 図鑑 / 放牧設定 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `mb-auto` | 図鑑 / AUTO設定 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | 無し |
| `mb-assist` | 図鑑 / アシストカード編成 | ときどき | 中 | 中 | C | 60-app・57-screen-monster-dex・65・72 など |  | [mb](now/mb.webp) |
| `monsuc-story` | モンサク / モンサクの入口(β版のお話の1ページ目) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-home` | モンサク / モンサクのホーム(入口) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-new` | モンサク / 新しく育成を始める(最初の画面) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-basemon` | モンサク / ベースモン(モンサクのホーム) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-box-empty` | モンサク / マスモンボックス(空のとき) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-dex` | モンサク / イベント図鑑(ホームから) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-rank-b2` | モンサク / ランキング β2(偽の16行) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-rank-b1` | モンサク / ランキング β1(偽の16行) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-rank-lin` | モンサク / ランキングの血統を選ぶ | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-rank-detail` | モンサク / ランキングの1行を押した詳細 | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-help` | モンサク / ヘルプ「モンヒロサクセス」 | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-help-start` | モンサク / ヘルプ「はじめに(遊びの流れ)」 | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-help-beta` | モンサク / ヘルプ「β版について」 | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `monsuc-assistant-help` | モンサク / 助手の説明(HOME の助手を押した窓) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | 無し |
| `monsuc-box` | モンサク / マスモンボックス(M/B管理から) | ときどき | — | — | — | 56-monhero-success-*・56-monsuc-* | ミガキくん | [monsuc](now/monsuc.webp) |
| `xmas-event` | イベント / 聖夜の名探偵(イベントの入口) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | [event](now/event.webp) |
| `xmas-event-bottom` | イベント / 聖夜の名探偵(物語タブを下まで送った所) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | [event](now/event.webp) |
| `xmas-case` | イベント / 事件簿(章の一覧) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | 無し |
| `xmas-cast` | イベント / 登場人物 | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | 無し |
| `raid-top` | レイド / レイド画面(HOME の黒いサンタから) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | [event](now/event.webp) |
| `raid-reward` | レイド / レイドの報酬一覧 | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | 無し |
| `raid-top-bottom` | レイド / レイド画面(下まで送った所) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | [event](now/event.webp) |
| `raid-gs` | レイド / グランドスラム(レイド画面のタブ) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | [event](now/event.webp) |
| `raid-rank` | レイド / レイドのランキング(見るだけ) | ときどき | 中 | 中 | I | 79-* | 期間中の絵は残す | [event](now/event.webp) |
| `home-changelog` | HOME / 更新履歴 | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [home](now/home.webp) |
| `confirm-sheet` | HOME / 確認窓(共通・はい/キャンセル) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [home](now/home.webp) |
| `battle-rule` | カードバトル / クラシックバトルの詳しいルール | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [battle](now/battle.webp) |
| `settings` | 設定 / 設定 | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `settings-battle` | 設定 / バトル設定 | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `settings-sound` | 設定 / 音量設定 | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `settings-bgm` | 設定 / BGMアレンジ | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `settings-title` | 設定 / タイトル画像アレンジ | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `settings-home` | 設定 / ホーム画面アレンジ | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `settings-theme` | 設定 / 画面テーマ | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help` | ヘルプ / ヘルプ(モンヒロバトルから) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-bottom` | ヘルプ / ヘルプ(下まで送った所) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-topic-launch-bottom` | ヘルプ / ヘルプの本文「バトルのれんしゅう」(下まで送った所) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-cat` | ヘルプ / ヘルプの項目一覧「基本ルール」 | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-cat-beat` | ヘルプ / ヘルプの項目一覧「モンヒロビート」(小見出しあり) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-topic` | ヘルプ / ヘルプの本文「3分で分かる」(手順・注) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-topic-table` | ヘルプ / ヘルプの本文「pt とダイヤ」(表) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |
| `help-topic-launch` | ヘルプ / ヘルプの本文「バトルのれんしゅう」(始めるボタン) | たまに | 中 | 小 | A | 51-screen-settings・20-market-notices-help・41-screen-ui |  | [settings](now/settings.webp) |

この表は、撮る道具に登録がある場面の一覧。登録が無く、広げる時に足す物: モンスターの詳細の窓・強化・超越強化・オート強化・素質・供モン/位置/教えを選ぶ・極限/冥界チャレンジ・種族チャレンジ・スキップの結果・モンヒロビートの部屋/ダンジョン/ノーツ図鑑/履歴・カードの対戦/デッキ/開封/大会・フレンド・アイテム・事件簿の中。

# モンヒロ・ホーム刷新15画面｜実装接続と素材の照合メモ

- **引き継ぐもの**：広場と14の入口・補助画面のスマホ縦型デザイン。画像は画面仕様の見本で、配信中のゲームへの実装ではない。
- **引き継ぎ方**：同じボタンの位置と表示だけを移す。画面遷移、選択中の助手、開放条件、受取・保存、データ連携、ランキング等は既存関数を使う。
- **確認範囲**：390×844 / 320×568 のデスクトップChromiumによる試作。実機Safari、正式CI、本体のデータ処理、公開は未確認・未実施。

## 共通5ナビ

| 左から | 素材名 | 表示・既存の入口 |
|---|---|---|
| M/B管理 | `mb.webp` | 育成カードの立体札。広場の `onOpenManagement` と現在の管理画面へ。 |
| マーケット | `market.webp` | 赤白ひさしの市場。広場の `onOpenMarket` と既存の交換メニューへ。 |
| ホーム | `home.webp` | 青屋根の街の札。既存の広場への戻り操作へ。 |
| 神殿 | `temple.webp` | 結晶と台座。広場の `onOpenTemple` と既存の神殿メニューへ。 |
| 助手ライフ | `assistant.webp` | リボンと助手の家。既存の助手ライフ入口へ。 |

5枚とも今回の生成アイコンを、下の台座まで含めた透過WebPとして整理した `shared-nav` 版。旧版の上にさらにCSSの台座を重ねない。画像と白いラベルは別レイヤー、現在地は枠や強調のほか `aria-current="page"` を使う。幅320でもボタンは44 CSS px以上、白文字とアイコンの下端は重ねない。安全域に対応し、入口・一覧以外（対戦・演奏・読書・育成の途中等）には強制表示しない。

## 15画面と移植先

下表のソース名は `monster-hero/src/parts/` 配下。照合の基準は [mainの読み取り時点 9672017](https://github.com/aknkakykhk-maker/monhero/tree/9672017127e8eafc0890f3a10fcf0816b1fb1266/monster-hero/src/parts)。試作で使った素材はファイル名、正本はリポジトリ内の相対パスで記載。写真・見本と、ゲーム内のデータの置き場所を混同しない。

| 画面 | 試作名（末尾は `-nav3`） | 専用絵・出典 | 既存の接続先・そのまま残す条件 |
|---|---|---|---|
| 広場 | `main-home-v3-nav3` | 街は既存 `monster-hero/data/images/home-background-square.jpg`（試作名 `classic.jpg`、Git blob `535552fd54e1e5044201bad33aec6ea696bd1253` と一致）。広場のきき・きゅうこ・普段着ソラシドの案内絵は専用生成。カード裏面は下記正本を参照。 | `69-screen-home.jsx` の `HomeScreen` と現行 `onOpen*`、`openChangelog`／`openMissions`／`openGiftBox`。背景は `13-bgm-and-rhythm-settings.jsx` の `homeArtSrc` と既存のテーマ選択を尊重。放牧・選択中の助手・周回状態・時刻・ダイヤ・ブリーダーPは実データから出す。 |
| モンサク | `monsuc-v2-nav3` | 草原の育成厩舎 `success-hero.webp` と案内絵 `success.webp` は生成。題字は公式 `monster-hero/images/success/logo-monhero-success.png` をそのまま使用。 | `56-monhero-success-main.jsx` の `MsxHomeDeco`／`MsxHome`。未開始「新しく育成を始める」、中断「続きから」、完了「結果を見る」。主ボタンの文言と進行先は既存状態に従う。 |
| モンバト | `battle-nav3` | 専用生成のきき `kiki-arena-new.webp` と闘技場 `battle-entry-arena.webp`。広場の案内絵にもきき。 | `69-screen-home.jsx` の `onOpenBattle` から `60-app.jsx` のモード入口。クラシック・クイック・タクティクス（クラシックの進化版 β）。既存の公開条件・分岐・保存・ランキングの割り振りを保持。 |
| モンビー | `monbee-v2-nav3` | `beat-hero.webp` はライブ舞台。新規全身 `monbee-kyuko.webp` は通常衣装の [きゅうこ正本](https://github.com/aknkakykhk-maker/monhero/blob/9672017127e8eafc0890f3a10fcf0816b1fb1266/monster-hero/images/assistant/kyuko_normal.webp) を参考に、黄の差し色とラジカセを加えた描き下ろし。 | `77-screen-rhythm-multi.jsx` のモード選びと、現行ソロ札の `monster-hero/images/ui/monbee-solo-mode-hero.webp` が目印。ソロ→曲えらび、フリー、プライベート、ダンジョン、ランキングは既存処理。入口のきゅうこは案内絵の指定で、演奏中やユーザーの助手設定を固定しない。 |
| MFバトルカード | `card-entry-v2-nav3` | 新規 `card-entry-v2-host.webp` は普段着ソラシド（参照：`monster-hero/images/assistant/stand-normal/sorashido_normal.webp`、`monster-hero/images/assistant/fullbody/sorashido.webp`）。カード裏面は公式 `monster-hero/images/card-battle/l/back.jpg`（480×672、元の5:7、Git blob `6614bc6b339719705903742ecacea3b673d70d8a`）。 | `84-screen-card-battle.jsx` のトップと既存スターター／デッキ編成／対戦。カード裏面は無加工・別レイヤー、テキストや助手でかぶせない。デッキ条件・ランキングを保持。 |
| 事件簿 | `case-entry-nav3` | 探偵ソラシドの新規 `case-host.webp`。公式書斎 `monster-hero/images/story-bg/xmas_study.jpg` を手本にした見た目。 | 現行 `79-screen-xmas-event.jsx` から `79-screen-xmas-novel.jsx` の読書・記録へ。常設の一覧見出しは「モンヒロ事件簿」、個別作にだけ副題。試作は既存1作と読み始め／続きの導線。本体の期間条件を無断変更しない。 |
| M/B管理 | `management-v2-nav3` | 新規 `atsu-kenshi-workroom.webp`（あつ＋剣士モッチー）、別背景 `management-entry-workroom.webp`。 | `60-app.jsx` の既存9入口。来訪時の `56-assistant-life-masmon-ranch.jsx` の `AssistantMasmonRanchBand`、ビートLv・モンサクボックスの表示条件を保持。 |
| 助手ライフ | `life-v2-nav3` | 生成の家 `life.webp`。部屋名札の顔だけは `monster-hero/data/assistants.js` の正規定義と `monster-hero/images/assistant/face/` を使う。 | `56-assistant-life-house.jsx` の `AssistantLifeHouseArt`／`assistantLifeRoomsOf`、`56-assistant-life-house-typed.jsx`、`56-assistant-life-ux.jsx`。未対面の顔や名前を先出しせず、部屋の名札と実際の居場所を区別。 |
| マーケット | `market-v2-nav3` | 新規 `market-v2.webp`（ドラ＋スエゾーと赤白の屋台）。背景になじませる手本は公式 `monster-hero/images/home/market-scene.webp`。 | `55-screen-breeder-market.jsx` の `BreederMarketScreen` と `60-app.jsx` の既存の売り場分岐。4つの通常入口、条件付き売り場、価格・在庫・購入を従来どおり扱う。 |
| 神殿 | `temple-v2-nav3` | 新規 `erubin-ark-temple.webp`（えるびん＋アーク）、背景 `temple-entry-hero.webp`、円盤絵 `temple-entry-disc.webp`。 | `60-app.jsx` の現行8入口と `11-masu-progression.jsx`。解放・上限・資源消費・お布施を変えない。 |
| 設定 | `settings-v2-nav3` | 描き下ろしの研究室 `settings-v2.webp`。案内役と操作文字は別。 | `51-screen-settings.jsx` の既存設定メニューと `60-app.jsx` の遷移。音量、ホーム背景、データ引継ぎ等は現在の設定値と確認画面につなぐ。 |
| お知らせ | `notices-entry-nav3` | 新規 `notices-host.webp`（小さな掲示板の絵）。掲載文字は絵ではなく既存データから。 | `60-app.jsx` の更新履歴・既読管理と `monster-hero/data/changelog.js`。既読と未読の規則、更新／イベント／不具合の分類を維持。 |
| プロフィール | `profile-nav3` | 生成の入口背景 `profile.webp`（書斎とモッチー）と、別素材の名札枠 `art-profile/profile.webp`。ユーザーのアイコンや助手は既存の選択情報から。 | `56-screen-profile.jsx` の名刺・記録・各入口と `60-app.jsx`。名前、レベル、桁の長い通貨、フレンド公開設定は実データ・既存の編集UIに従う。 |
| ミッション | `missions-nav3` | 生成の巻物 `missions-hero.webp` と、巻物を持つきき `missions-kiki.webp`（公式の通常顔・赤パーカとリボンが手本）。 | `52-screen-missions.jsx` の `MissionsScreen`、`17-release-changelog-login-missions.jsx` と `60-app.jsx`。3期間・個別／一括・通信失敗・既存の重複受取防止を保持。 |
| ギフト | `gift-entry-nav3` | 新規 `gift-host.webp`（小包を持つゴーレム）。飾りであり報酬ではない。 | `53-screen-gift-box.jsx` の `GiftBoxScreen` と `60-app.jsx`。未受取／受取済み、ログインボーナス、0件での無効化、ミッションと排他的な既存受取を保持。 |

## 取り込み時のチェック

1. 画面の見本にある仮の名前、残高、件数、進行状態は実データに置き換える。外部の参考画像、素材の生成原稿、ローカル試作のスクリプトは配布／実装に含めない。
2. 320と390で実データの最大桁、助手・モンスター全身、カード縦横比、メニューの安全域、ラベルの文字間隔を確認。画面の見切れを避けるためにキャラやカードを拡大トリミングせず、建物・色・額縁と文字を独立させる。
3. 読書／育成／演奏／対戦へ進む、固有の「戻る」で入口へ、未解放・通信失敗・未対面から進めない、を本体で確認。公開フラグ、保存キー、ランキング、通貨、ゲーム内効果はデザインの都合で変えない。

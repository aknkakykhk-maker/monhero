# 図鑑の攻撃アクション・ブラウザー比較
基準は `5284521a7e4b7e4c576b0f055e5801741c2a0064`。実物の図鑑から開く独立画面 `MonsterAttackPreviewScreen`、本番画像・動き・タイミング・スタイルを使用。スクリーンショットはモックではない。縦320×568/390×844、横844×390（CSSピクセル、DPR=1、タッチ有効、Chromium）。実機iPhone・Safari・ノッチあり実機は未確認。

- フロリエル 固有Lv.8「幽幻なる氷華の大輪」：共通の溜め398ms／650msの溜めが終わってから700msの2枚。後者は専用WebPの**3コマ目**（切り替わったことをDOMでも確認）。花が本人と重なるのは実際の動き。この2枚で花が咲く前の姿も確認できる。
- 剣士モッチー 通常Lv.4「ガッチャー・クロス」：465ms。斬り抜けの終盤、二刀の光・破片・着弾。終盤の1枚だけで軌跡全体の検査を代用しない。
- ウンディーネ「通常攻撃」：248ms。水弾3発をずらして放つ途中。攻撃者・弾・間隔を比較。
- アーク 通常Lv.7「神光よ汚れを祓え」：535ms。上空から複数の聖光が降る広範囲演出。図鑑はダメージ・攻撃対象人数を判定しない。

## 再現する
1. 上記のコミットを一時作業場所にcheckout。Git LFSではなく通常のリポジトリ画像、`monster-hero/data`・`vendor`・`images`・`audio`・`src`・`tailwind.css`・`index.html`・`game-system.compiled.js`が必要。
2. Node、Playwright、Chromiumと、リポジトリ `tools` のBabelを用意。添付の `capture.cjs` を使用。AとBは混ぜず、それぞれ基準に対応パッチを適用した別の一時コピーを使う。ソース例:
   ```sh
   CHROMIUM_PATH=/path/to/chromium node capture.cjs /path/to/pinned-checkout shots base
   CHROMIUM_PATH=/path/to/chromium BABEL_DIR=/path/to/pinned-checkout/tools/node_modules node capture.cjs /path/to/pinned-checkout shots a /path/to/A/monster-hero/src/parts/57-screen-monster-dex.jsx
   CHROMIUM_PATH=/path/to/chromium BABEL_DIR=/path/to/pinned-checkout/tools/node_modules node capture.cjs /path/to/pinned-checkout shots b /path/to/B/monster-hero/src/parts/57-screen-monster-dex.jsx
   ```
3. 初期画面・アカウントを立ち上げずに、該当モンスターの所有情報だけをメモリ内で用意。ローカルの実データ・ベンダーを読み込んだあと、正規の起動初期化を独立画面へのReactマウントに置き換える。現行は配布JSそのまま。候補は57番をBabelで変換して配布JS内の同ブロックだけを差し替える。デフォルトのクラシックテーマ。比較中に使った画像とそのSHA-256は各 `*-assets.json`。
4. 実際に技ボタンを押し、60番の実際の `playDexAttackPreview` が生成する状態を記録。撮影時だけ setTimeout を手送りにし、実CSSアニメーションをWeb Animations APIで同時刻に停止（速度・キーフレーム・攻撃内容に変更なし）。実際の表示と画像読み込みを待って全画面をPNG記録。固有技では本来の順で溜め→放出に進める。
5. 390×844は手送りを解除して同じ技を再生し、元のタイマーで終了・再選択可能になること、Aは再生中に戻って止められることを検査。自動化のクリック・描画を含む実時間は端末スコアや速度比較ではない。ゲームのSE音源再生の聴感は対象外。
6. 各コマ撮影：エラーなし、読み込み失敗なし、実画像デコード成功、横にはみ出したページなし、該当技の種類と順序/各段階のmsが基準の関数出力に一致。ほかの図鑑ページ・ダメージ・保存・ランキングは触っていない。ネットは localhost のテスト用ルートのみ、本番への書き込みなし。
7. 共有部品の表示：各コマンドに `QA_SHARED_ONLY=1` を付け、図鑑の放出中から描画を切り替えて本当の `BattleAttackMotionPreview` をモンサク相当のcompactとデバッグ相当の通常で画像比較。同じ水弾・248ms、390×844。いずれも現行／A／B間でPNGのSHA-256一致（compact=8d5ab3c54a69e3d2c4d0e25f1a3b79d6ded295e41080fca5de6f5b4d26949d2f、通常=cf3979fd5376d9ecd1f5b74c4f774ad7186ac0d869e3d71865844bb12d21e7bd）。それぞれのゲームモード全編を遊んだという意味ではない。

## 読みどころと測定ログ

- [画面15条件×3の計測・参照素材](browser-results.tgz)。A/Bとも既存プレイの進行と同じ順・同じ時間。390縦の自然な完走・再選択も、同じ実コードで点検した。
- 案Bの横844では、舞台の高さは現行116pxから374px。フロリエルは横で本人を左、大輪を右へ置く。縦は全身と花が上下で見える。案Aでは演出が一時的に本人の前へ重なるが、画面端で切り落とされるのとは別。
- [収まりの個別検査](geometry-qc.json)：剣士・アーク・水弾は8ms刻み、専用素材つきフロリエル18技×3寸法×2案は16ms刻み。主な実体・弾・斬撃・着弾を確認した。輪郭測定はα32以上を対象にし、微弱な発光の尾は保証範囲外。
- 追加補正はエイキの大きな花弁／パンドラの落雷のカメラ余白だけ。提出写真の4体はその分岐を通らず、再測定で対象の配置が一致することを確認した（GPU合成の微差はあり）。
- 全技・全端末の保証ではない。演出の音、セーブへの接続、実機、公式CIは未検査。

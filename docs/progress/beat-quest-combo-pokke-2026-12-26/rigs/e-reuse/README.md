# E束・既にコーデックスが作った5体の再利用

**二重作成なし。** 2026-12-26 JST 19:39〜再検索で、mainおよびぽっけ作業枝にこれらの同名リグが未登録、prep3およびprep4に完成済みコードと既存の検査資料があることを確かめた。prep3は作業中に進み、オリヒメに加えてヤオビクニも追加されていたため、新規体の作業を止めた。以下5本を原文のまま取得し、全て `git hash-object` で元のblobと完全一致。

|体・コード|取得したコミット|blob|
|---|---|---|
|キュービ [rig-kyubi.jsx](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/monster-hero/src/parts/39-beat-quest-combo-rig-kyubi.jsx)|8d489b0dc76e92ff142d7944752eb0e89724a6a5|590dec43985654fc946be13d35b571f55b7f2d2b|
|オリヒメ [rig-orihime.jsx](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/monster-hero/src/parts/39-beat-quest-combo-rig-orihime.jsx)|同上|c4b4ac00ee8ac6a7efe60fc5a2f867e4aa4f4131|
|ヤオビクニ [rig-yaobikuni.jsx](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/monster-hero/src/parts/39-beat-quest-combo-rig-yaobikuni.jsx)|同上|b7b88a683a1e00c95c316a1c99af979c1a6b0658|
|エイキ [rig-eiki.jsx](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/monster-hero/src/parts/39-beat-quest-combo-rig-eiki.jsx)|82fcf0918fa39a516f1f828fd51fc14dc4082381|5351cff19d9982bda7c56f21c86309e456dd1326|
|オボロゲソウ [rig-oboro.jsx](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/monster-hero/src/parts/39-beat-quest-combo-rig-oboro.jsx)|同上|82a17454e2336ca0aa2d15db1f0a400670ace125|

正本はすべて `monster-hero/images/monsters/` の下。main、両prep枝、手元の原本blobが一致。`dye2/*.PNG` は染色マスクであって立ち絵ではない。コード・元資料ともに未加工。Eの場面で必要なミーアとウンディーネの体は既存コード登録済み。

|正本|寸法|blob|
|---|---:|---|
|kyubi.png|789×916|f8aa7cfe2ef0dbfbd360be32f89aa231ad64f834|
|orihime.png|795×916|0b82149739baa9b498c06333a47cd5cd10fe0c22|
|yaobikuni.PNG|1024×1536|1e820362644fa09e0213399dfde0a79b2c534419|
|eiki.png|1024×1218|1d4d6d85d78f21e648fe0165dea89bfc81a9897f|
|oboro.png|1024×1024|85f1170ba290842e9a927a6c0757dd93766b97f2|

## APIと安全な使い方
5リグともCanvas filterの呼び出しを直接含まない。場面ファイルより先に登録し、下のwarmで切り出しを準備。既存ステージの `X.skin(art,'im')` は原絵を元に縮めたCanvas、`art.im` は実物のHTMLImageElement、`art.r` は中身の矩形。顔・服・提灯・鈴・剣をそのまま使用し、手・鈴・剣の位置を演出に利用する。新しい大きな動きは再検査なしに採用しない。

- キュービ: `beatQuestKyubiPieces(art,X.skin(art,'im'))` でwarm。 `beatQuestKyubiKit(K)(art,x,foot,h,{fan,sway,rot,mid,flip})` は提灯中心の場面座標を返す。fan/swayは-1〜1に制限する。主に左右の外尾と提灯・房が動く。腕を新たに伸ばす体ではない。既存d55はrot=.085sin(t/290)+.16*together-.1*launch、mid=.45、flip:true。
- オリヒメ: `beatQuestOrihimeParts(X,art)` でwarm。 `beatQuestOrihimeKit(K)(art,x,foot,h,{rot,chime,tail,open,lift,a})` は鈴中心の場面座標を返す。袖・外の尾・鈴と短冊。顔や髪を切り替えない。既存d62程度の開き・振り幅を使用。`X.turned` 内に文字列キーで切り出しをキャッシュするので、同一Xで別個体/別衣装へ使い回さない。
- ヤオビクニ: `const parts=beatQuestYaobikuniPieces(art,X.skin(art,'im'))` でwarmし保存、`beatQuestYaobikuniKit(K)(parts,x,foot,h,{rot,lift,flick})` は右手指先の場面座標を返す。既存d27のliftは概ね .087〜.827、尾flick ±.126。右腕・尾ひれのみ個別可動、左腕や頭は一体。既存コードでは動かした時に隠れていた肩の肌・髪の下地を段階的な色で補う箇所があるため、露出するほどの大きな動きや染色は再検証。
- エイキ: `beatQuestEikiParts(art.im)` でwarm、`beatQuestEikiPose(g,art,x,y,h,rot,angle)` は剣先座標。片側の剣・柄の手・袖は一枚の切り出しを肩当ての下で回す。剣は伸縮しない。コードでは体全体を左右反転する用途なので絵の向き/左右を場面で確認、無関係な剣を足さない。
- オボロゲソウ: `beatQuestOboroParts(art.im)` でwarm、`beatQuestOboroPose(g,art,x,foot,h,rot,[angleL,angleMiddle,angleR])` は中央の花の先を返す。葉と茎を一緒に回す。Blob入力の座標復元時に既存 `monsterArtScaleOf('Oboro',beatQuestMonImg('Oboro'),'object-contain',null)` が必要。茎に大きな折れ角を作らない。
- これらは共通ステージファイル変更なしで使える。5本とも今回新規作成や既存コード修正をしていない。欠落時の仮の座標から技を出さないこと。

## 既存5倍証拠（自分で開いて検査）
- [prep3 d55 README](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/README.md) ・[joins](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/docs/progress/beat-quest-combo-prep-3-2026-12-26/d55/joins.jpg) blob 3eabbe1e09b3df0ecf8e414b40fe33e68bb65981。キュービの尾のつけ根・提灯の紐/房がつながっている。尾の曲がり部はごく細かな線が見える。
- [prep3 d62 README](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/docs/progress/beat-quest-combo-prep-3-2026-12-26/d62/README.md) ・[joins](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/docs/progress/beat-quest-combo-prep-3-2026-12-26/d62/joins.jpg) blob a8d3e323de043714f38fad68661a350848049453。オリヒメの鈴と短冊、袖の手の接合、左右の尾。袖/尾の重なり目に小さい段差が見える。
- [prep3 d27 README](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/docs/progress/beat-quest-combo-prep-3-2026-12-26/d27/README.md) ・[joins](https://github.com/aknkakykhk-maker/monhero/blob/8d489b0dc76e92ff142d7944752eb0e89724a6a5/docs/progress/beat-quest-combo-prep-3-2026-12-26/d27/joins.jpg) blob c2db447ec7c700898c16bbfaf83de4cb8758ae8f。ヤオビクニの肩/手首、尾の付け根・振り返し。尾の模様の折れ・小さな段があるため拡大検査し直すこと。
- [prep4 d53 README](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d53/README.md) ・[5倍画像](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d53/joints-5x.png) blob 09b053f95a2533424fc368313f44ca02ab5bd688。エイキの肩当て/袖/握り/剣先（1590,2300,2770ms）。剣と握りの大きな空隙なし。房の裏は原画の布の近い箇所を補っている。
- [prep4 d52 README](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d52/README.md) ・[5倍画像](https://github.com/aknkakykhk-maker/monhero/blob/82fcf0918fa39a516f1f828fd51fc14dc4082381/docs/progress/beat-quest-combo-prep-4-2026-12-26/d52/joints-5x.png) blob a5dfcb21b04dfb4d753631663db382a1741756fc。オボロゲソウの中央と両側茎（1600,3200,3510ms）を確認。根元に小さい段はある（出典も明記）、大きな隙間なし。

今回も隔離Chromium・外部通信遮断で公式原本PNGを直接読み、実際の新規登録予定のコードとローカル共通StageArtを使った。キュービ、エイキ、オボロゲソウ 各3姿勢・横844×390・高さ245〜250、計9描画。全部例外なし、返り値が有限、透明でない外接箱は画面内。キュービ x312..530,y100..350、エイキ x319..607,y105..349、オボロ x275..558,y100..351。3体とも正本の顔・持ち物・輪郭が読み取れることを目視した。これは初期の常用角度の静止確認であって、動画、色替え全組合せ、実機を保証しない。

**E束の各場面の5倍、カメラ、全画面寸法、d08比、動画の検証はまだ。** 現在は元体・原文・出典・依存・静止画のみ。動画制作解禁後に新規場面それぞれで動いた付け根と境界を確認する。登録、ゲーム変更、コミット、公開は進行役のみ。

## オリヒメとヤオビクニの独立レンダー追記
別担当が同じリグ原文と原画を隔離Chromiumで表示し、その接合画像もこちらで開いた。ヤオビクニのα>40 bbox (245,3)..(914,1504)、使用するfit矩形[240,0,672,1504]。オリヒメfit[0,0,791.96,916]。h480でヤオビクニの手は通常[399.68,367.58]→lift=.8,rot=.12,flick=.126で[467.92,325.75]。オリヒメの鈴は通常[176.24,293.45]→chime=.85,open=.95,lift=.78,tail=.8,rot=.06で[192.04,233.26]。通常/動作3点/前後の5倍で公式の顔と髪を保つ、肩・尾・袖の明瞭な穴は見えなかった。補筆・重なりの線はわずかに見える。静止画像は同じ位置の正本の原画と完全同一ではないため、動く必要のない場面は正本の静止画を直接描く。全角度・染色・実機は未確認。

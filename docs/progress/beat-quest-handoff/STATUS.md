# モンヒロ｜いま何をしてる？

12:20 JST 更新 · 12月19日  
**あつくんの返事待ちで止めている作業：なし。** モンビーの見た目はすぐ実装してよいと共有済み。

## 🟢 いま動いてる

**サブエージェント0体＋ぽっけ1体** · 12:20確認

- **ぽっけ**：窓口・main・公開サイトを照合。終わった検査から引き継ぎ。

## 🟡 渡した・返事を待っている

**ビークエ｜未受取でページを再読み込みしたときの注意書き（正式取り込み：ハモくん）**  
候補だけ消え、クリアや確定済みの品は保持と実画面で確認。物語・修行で未受取がある間だけ注記。[写真と差分を窓口へ提出](https://github.com/aknkakykhk-maker/monhero/commit/9d149163c845977905f0483fc0e050e373306159)。報酬やセーブの処理は変えない。

**ビークエ｜満杯時の戦利品案内（正式取り込み：ハモくん）**  
受取不可の詳細から『戦利品の一覧へ』、一覧は空きのある種類か明示的な辞退を案内。週ボスの見出しまで変わる初版を差し替え、元の表示を保つ[V2をハモくんへ提出](https://github.com/aknkakykhk-maker/monhero/commit/b8b1de76e70cf579b8736607adb6373b61563ea7)。2件を重ねた[独立点検](https://github.com/aknkakykhk-maker/monhero/commit/f164b702f9bed6c07a0f11b7a005e447372b2681)も合格。報酬・上限・保存は変えない。正式検査・取り込み待ち。

**ビークエ｜演奏途中の復帰（正式取り込み：ハモくん）**  
物語で止まったときに、判定を進めず「この番をやり直す」を出す候補。別担当の検査は合格、週ボス・修行・モンビーは従来どおり。[窓口へ提出](https://github.com/aknkakykhk-maker/monhero/commit/1addff9175150e10709df04a329632fc59839c7a)済み。[ひとりリザルトと共存する最新版も検査して提出](https://github.com/aknkakykhk-maker/monhero/commit/d71f7de6aa0d85dba3965761902b4a5f93dff235)。[最新のフロリエル音対応の上でも共存を確認して再提出](https://github.com/aknkakykhk-maker/monhero/commit/8a967816a91208df177eb94198eeb56f862f1251)。正式検査・main反映・実iPhoneはまだ。

**ビークエ｜第20話までの通し点検**  
第0章から60戦、第20話後「第3章につづく」まで通過。別担当も11〜20話・敗北再戦・再読込を確認。[結果を提出](https://github.com/aknkakykhk-maker/monhero/commit/9c981826ca839682c655496c4879312f2b0704e0)。判定は模擬、実iPhoneの音・実際の難しさは未確認。体験版は第10話までのまま。

**モンビー｜観戦の判定表示**  
小さい縦画面でスタンプを開いても判定6項目が読める。別担当が3サイズで確認し、[窓口へ提出](https://github.com/aknkakykhk-maker/monhero/commit/ece666830fdb72456884bc617d0734c3a887d000)済み。トオシくん・リズムくん側で分担。正式検査と取り込み待ち。

**モンビー｜見た目9候補の統合監査**  
縦横3サイズで入口・選曲・1曲完走を確認。結果と一時停止の重複2行を避ける[取り込み手順](https://github.com/aknkakykhk-maker/monhero/commit/c1a0556963a528e3e3b13a46d6a2d9cb1361c882)を窓口へ提出済み。正式CI・実機・main反映は別。

**モンビー｜マスモン設定と対戦ロビー**  
4枠の入れ替え・再読込復元、募集あり／空／接続失敗を縦横3サイズで比較。[先行9候補と重ねる監査](https://github.com/aknkakykhk-maker/monhero/commit/f90d24f01547cd72df0d3415d859f579eb6c0316)も390pxで通過。[窓口へ提出](https://github.com/aknkakykhk-maker/monhero/commit/59e609074b1b76eaadd7b50fa1827645e996cea6)済み。トオシくん・リズムくん側で分担。正式検査・取り込み待ち。

**モンビー｜曲別の全国ランキング**  
架空6件で順位・点・判定内訳が同じ。再取得・選曲復帰も縦横3サイズで確認。[窓口へ提出](https://github.com/aknkakykhk-maker/monhero/commit/b745e95a8328518c9a29cb9f1f2120e7b992eb9c)済み。正式検査・取り込み待ち。

**モンビー｜追加4件**  
対戦記録はリズムくんの[正式PR #10258](https://github.com/aknkakykhk-maker/monhero/pull/10258)がmain入り。[縦横3サイズで本体を独立確認](https://github.com/aknkakykhk-maker/monhero/commit/d6e9fda26b238959219354813e2eeac1b1cdbbd9)。記録あり・なしの6ケース合格、窓の画像は候補と全画素一致。公開サイト12:11版の配信ファイルもmainと一致。鑑賞室は[main入り（#10266）](https://github.com/aknkakykhk-maker/monhero/pull/10266)、公開サイト12:11版への反映も確認済み。遊びかた／ノーツ図鑑は[正式PR #10268](https://github.com/aknkakykhk-maker/monhero/pull/10268)、ビートLvは候補の点検済み。リズムくんの[分担メモ](https://github.com/aknkakykhk-maker/monhero/pull/10259)では未着手。[追加3件の引き継ぎ](https://github.com/aknkakykhk-maker/monhero/commit/24d06e1f506541f073ebebae25bb19c2cc4d1b8a)・[対戦記録の引き継ぎ](https://github.com/aknkakykhk-maker/monhero/commit/5564eed33c39bd76ec3f7c48597812a60c76e2d0)。**トオシくん・リズムくん側で分担。正式検査・取り込み待ち。**

**ビークエ｜体験版の通し確認**  
新規・旧記録からの開始、相棒設定、第1章止めは確認済み。第0章〜第1章10話は隔離PCで判定を模擬して通過。[確認結果を窓口に提出](https://github.com/aknkakykhk-maker/monhero/commit/ce51887deae61cc3820bd302531a6bb12af6192b)。[非公開の実機検査手順を提出](https://github.com/aknkakykhk-maker/monhero/commit/b2fe2f9376ce3cf1366093b12fb41ea497541c64)済み。実iPhoneでの音・打鍵・復帰は未確認。まだ公開しません。

**モンビー｜一時停止**  
担当：ぽっけが[検査済みの差分を提出](https://github.com/aknkakykhk-maker/monhero/commit/728bcf33020246eb7068dc9fdf4e282afc7633c3)  
縦横で再開・やり直し・曲選びへの復帰を確認。**トオシくん・リズムくん側で分担。正式検査待ち。**

**モンビー｜モード選び**  
V2が[main入り（#10264）](https://github.com/aknkakykhk-maker/monhero/pull/10264)。最新77番は独立点検した候補の元ソースと同一。横でもプレビュー中の入口中央タップで開く候補を確認済み。公開サイト12:11版の77番がmainと一致。配信確認済み、実機は未確認。

**モンビー｜オプション**  
V3が[main入り（#10263）](https://github.com/aknkakykhk-maker/monhero/pull/10263)。設定値・保存は同じ。公開サイト12:11版の29・60番がmainと一致。配信確認済み、実機は未確認。

**モンビー｜リザルト**  
V2が[main入り（#10260）](https://github.com/aknkakykhk-maker/monhero/pull/10260)。公開サイト11:22版で対象ファイルの一致も確認。実機は未確認。

**モンビー｜曲選び**  
右案のV10が[main入り（#10257）](https://github.com/aknkakykhk-maker/monhero/pull/10257)。縦320/390のPCで主要操作を再確認。公開サイト11:22版の該当ファイルはmainのひとり曲選びと一致。公開サイトへ反映済み、実機は未確認。

**フロリエル｜18/18技の素材完了**  
担当：クロード側・スコアくん  
18技の演出と専用音をクロードが[受け取り済み](https://github.com/aknkakykhk-maker/monhero/commit/eea91f48bfb42acd29b989fa5ae89f8a24842a50)。承認済みの固有Lv.5の花束演出・専用音が[main入り（#10251）](https://github.com/aknkakykhk-maker/monhero/pull/10251)。専用音を承認時刻に合わせる[追補 #10262](https://github.com/aknkakykhk-maker/monhero/pull/10262)もmain。ほか17技の新演出・音の本体反映は未確認。公開印はOFFのまま。

**ビークエ｜48曲の試し打ち**  
担当：クロード側・ギアくん  
48曲×5ランクの譜面点検は済み。次は選曲画面をつないで実際に叩くこと。[選曲PR #10255](https://github.com/aknkakykhk-maker/monhero/pull/10255)が出た。デバッグ限定で32曲／購入・解放済みなら最大48曲。32/48曲と2曲×5ランクを別担当が確認。追加点検で48曲のMP3と240譜面の音源範囲が一致。PCで代表4曲を通過。全曲の開始と23曲の区切り、計71点の音を[独立照合し窓口へ提出](https://github.com/aknkakykhk-maker/monhero/commit/66b9daff5e38d4b351b9bf9b545da9b35da61d7c)。旧1曲の説明修正を含め[main入り](https://github.com/aknkakykhk-maker/monhero/pull/10255)。デバッグのみ。配信と実機で音の区切りは未確認。


## 🟠 取り込みを止めている

**モンビー｜軽量化**  
担当：ぽっけ・描画担当（PC点検完了）  
背景処理を止めてもノーツと叩いた時の光は残った。**カクつき改善は証明できず、採用は保留。** [試作差分と測定結果を保全](https://github.com/aknkakykhk-maker/monhero/commit/5b6aea4adcf80887f6d941218ed6c92d3cf6b795)。[別のPC診断](https://github.com/aknkakykhk-maker/monhero/commit/bbb7476a88e2bb5052956e2d9fdf5878e3b7c4bd)では判定文字とコンボの位置を測り直す22回のうち7回が同じ値。[追加の追試](https://github.com/aknkakykhk-maker/monhero/commit/552a92b2720948f16a5b3c7b1740237e29e9bfef)で、すでに消えたコンボを片付けるときにも画面の配置を再計算する例を確認。次はこの処理だけ比較。実機の軽さやカクつきの主因は未確認。


**突然落ちる件**  
担当：ぽっけ・クラッシュ点検  
音の復帰対策はmain済み。**突然終了の原因はまだ未特定。** 軽量化が入れば解決するとは扱わない。

## ✅ 先に終わったもの

- ビークエの敗北案内：序盤はまだ使えない修行へ誘導せず、第10話は拾った防具などを案内。[#10267でmain入り](https://github.com/aknkakykhk-maker/monhero/pull/10267)。戦闘・保存の処理は変更なし。
- ビークエ第2章の戦闘背景：承認された右案を第11〜20話の戦闘・技・結果へ。[#10265でmain入り](https://github.com/aknkakykhk-maker/monhero/pull/10265)。修行・週ボスはそのまま。

- ビークエの技ランク1：素直な動きにするのは物語・修行だけ。[#10256でmain入り](https://github.com/aknkakykhk-maker/monhero/pull/10256)。窓口の比較では今週のボス9,486例が変更前と一致。実機の叩き心地は別。

- ビークエ相棒の名前・染色画面：**main入り**。
- ビークエ第3章：原画14点・背景・地図に加え、山場の敵4体の絵も[main入り](https://github.com/aknkakykhk-maker/monhero/pull/10254)。種族と曲は変更なし。体験版は第1章まで。

- フロリエルの資料・確定技名：**main入り**。新演出・専用音の素材18技は**引き継ぎ済み**。

**体験版とフロリエルの公開はまだOFF。**  
このページは同じURLで更新します。スマホではSafariのお気に入りに置けば、チャットをさかのぼらず開けます。

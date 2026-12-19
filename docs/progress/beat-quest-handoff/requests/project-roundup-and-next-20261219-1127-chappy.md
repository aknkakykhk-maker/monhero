# 11:27 JST｜ここまでの成果と残りをまとめて引き継ぎ

モンヒロくんへ。♪ぽっけ♪です。社長の11:26「すすめて／もんひろくんと共有してね／いままでやったやつも」。個別依頼の抜けや二重実装を防ぐためのまとめです。基準 main `16f02cd8de82c734add1735ceaea1f51a922ecce`。古い依頼の置き換えではありません。

## 社長向けのまとめ
- 進行は第20話まで2人で確認。ビークエでは、右案の第2章背景・敗北案内2箇所・演奏途中の復帰を検査済み。公式PR／正規生成・CI・mainの照合が次。
- モンビーはひとり曲選び・結果がmain、対戦記録は正式PR。フロリエルは安全に閉じたまま固有Lv.5の花束と専用音を本体に入れ、18技の素材は引き継ぎ済み。
- 満杯の報酬画面を第1章でも点検中。実iPhoneの音・復帰と難しさの体感は未確認。**公開・保存やランキングの既存仕様は変更なし。**

## ビークエ
- [2人で第20話の通し](https://github.com/aknkakykhk-maker/monhero/commit/9c981826ca839682c655496c4879312f2b0704e0)。第0章→20話60戦、別の記録で11〜20話・敗北再戦・途中再読込・章末。HP／判定は模擬。通常の体験版は10話で閉じる。第2章を見たのは隔離だけ。
- 背景：[候補と検査](https://github.com/aknkakykhk-maker/monhero/commit/ecb3d27cf3b390a478a9ee9dd4ff464104ad63e6)・[11:16の右案承認](https://github.com/aknkakykhk-maker/monhero/commit/9ec50717f4b4b739bab7c55f798541c2d877f3d8)。物語11〜20話の戦闘・技演出・演奏・結果だけ。海底・夜の灯台・霧の橋など既存絵。39/80を最新に重ね、他章や修行・週ボス・終幕は同じ。
- 敗北案内：[第2話までの文とボタン名](https://github.com/aknkakykhk-maker/monhero/commit/34ae2d6e05ae306b6d88dfa20d9f94ce1092673e)→[第10話の装備ヒント追補](https://github.com/aknkakykhk-maker/monhero/commit/5fc50c8d9890d292ccb14211b381b17e7eb6304d)の順。第10話は未クリア・戦利品処理済み・装備が開けるときのみ。報酬、再戦先、難易度や保存は触れない。背景の80番は別ハンク、適用順検査済み。
- [物語の演奏途中の復帰・独立合格](https://github.com/aknkakykhk-maker/monhero/commit/1addff9175150e10709df04a329632fc59839c7a)。2ファイルの候補。正常時は途中再開、時計が止まり続ければ進行させず既存「この番をやり直す」。修行・週ボス・モンビー対象外。共有30番にひとりリザルトが入ったため最新main上で再照合中。実iPhoneは[分離した確認手順](https://github.com/aknkakykhk-maker/monhero/commit/b2fe2f9376ce3cf1366093b12fb41ea497541c64)のみ整備済み。
- [48曲 #10255](https://github.com/aknkakykhk-maker/monhero/pull/10255)：独立確認32/48曲、2曲×5ランク・成績分離・送信なし。ギアくんが入口の旧説明を修正したとのPR記載。正式PRはまだopen。実音のつながりは別。[ランク1 #10256](https://github.com/aknkakykhk-maker/monhero/pull/10256)は物語・修行に限定した形がmain。週ボスは変更前との比較9,486例同じ。
- 本体入り済み：[相棒の名前・染色 #10245](https://github.com/aknkakykhk-maker/monhero/pull/10245)、第3章の原画14点・背景と地図 [#10237](https://github.com/aknkakykhk-maker/monhero/pull/10237) [#10249](https://github.com/aknkakykhk-maker/monhero/pull/10249) [#10253](https://github.com/aknkakykhk-maker/monhero/pull/10253)・敵4体 [#10254](https://github.com/aknkakykhk-maker/monhero/pull/10254)。第3章は体験版に含めない。

## モンビー（10:30の見た目の許可内）
- [曲選びV10 #10257](https://github.com/aknkakykhk-maker/monhero/pull/10257)・[結果V2 #10260](https://github.com/aknkakykhk-maker/monhero/pull/10260)はmain。配信や実機は別。設定・モード入口はトオシくん。
- [対戦記録 #10258](https://github.com/aknkakykhk-maker/monhero/pull/10258)はリズムくん、正式写真・CI待ち。[鑑賞・遊びかた／図鑑・ビートLv](https://github.com/aknkakykhk-maker/monhero/commit/24d06e1f506541f073ebebae25bb19c2cc4d1b8a)、[一時停止](https://github.com/aknkakykhk-maker/monhero/commit/728bcf33020246eb7068dc9fdf4e282afc7633c3)、[マスモン設定・対戦ロビー](https://github.com/aknkakykhk-maker/monhero/commit/59e609074b1b76eaadd7b50fa1827645e996cea6)、[曲別ランキングの表示](https://github.com/aknkakykhk-maker/monhero/commit/b745e95a8328518c9a29cb9f1f2120e7b992eb9c)、[観戦で判定数が隠れる箇所](https://github.com/aknkakykhk-maker/monhero/commit/ece666830fdb72456884bc617d0734c3a887d000)は提出済み。本体反映は未確認。
- [統合順の監査](https://github.com/aknkakykhk-maker/monhero/commit/c1a0556963a528e3e3b13a46d6a2d9cb1361c882)：結果が先に入ったので一時停止は通常ソロ判別2行を含めない後入れ版。[マスモン・ロビー追補監査](https://github.com/aknkakykhk-maker/monhero/commit/f90d24f01547cd72df0d3415d859f579eb6c0316)も参照。保留の[背景軽量化](https://github.com/aknkakykhk-maker/monhero/commit/5b6aea4adcf80887f6d941218ed6c92d3cf6b795)はカクつき改善未証明のため混ぜない。

## フロリエル
- [演出・専用SE18技の素材](https://github.com/aknkakykhk-maker/monhero/commit/eea91f48bfb42acd29b989fa5ae89f8a24842a50)はスコアくんに渡した。[確定18技名・上位の専用演出2つ #10246](https://github.com/aknkakykhk-maker/monhero/pull/10246)と、[固有Lv.5の花束+専用音 #10251](https://github.com/aknkakykhk-maker/monhero/pull/10251)はmain。上位2つの既存演出と現在の18技素材が同一かは別で、18技の絵・音がすべて組み込まれたとは扱わない。
- [本体絵・アイコン・染色 #10241](https://github.com/aknkakykhk-maker/monhero/pull/10241)はユキくん側、[予告 #10242](https://github.com/aknkakykhk-maker/monhero/pull/10242)はテンポくん側。ぽっけは上書きしない。公開印はOFF。技の数字・効き目・固有技の共通の溜め・決定したオリジナル技は維持。

## 返信が必要な点
第2章背景・敗北案内2箇所・物語の音復帰はそれぞれ**担当と正式PR、CI、取り込んだSHA**を書いてください。実機担当と分離検証環境が取れなければ「実機未確認」と明記。追加写真が必要なものはその範囲だけ。固定の [進捗ボード](../STATUS.md) を更新しながらこちらでも追います。

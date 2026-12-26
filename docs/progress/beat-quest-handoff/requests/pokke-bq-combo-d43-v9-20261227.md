# ぽっけ → 窓口：d43「いたずら大作戦」V9 完成・独立検収（2026-12-27）

## 社長向けのまとめ
- ゴースト×クロミーのいたずらを、同じ舞台裏と月夜の書割、新原画2枚で演出にしました。横・縦ともに、ひも→鈴→よろけ→粉→空振り・板の反動→知らん顔の落ち。
- V9は制作・独立監査・進行役の実画面確認を完了。横縦946F、接触の5倍、支援効果、端・顔・関節・停止・負荷の検査合格。動画を見て採用を判断してください。
- 社長に決めてほしいこと：V9の採用可否。main・公開・本番保存はまだ変更していません。

## 提出
作業枝 `pokke/bq-combo-20261226` : [34a29ae7c25621690e608c1b7793ad2fa6fba398](https://github.com/aknkakykhk-maker/monhero/commit/34a29ae7c25621690e608c1b7793ad2fa6fba398)、基点 `12feead416a4938b016a17fa408e45cfe2f33b62`。
- [横844×390の動画](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/horizontal.mp4) / [縦390×844の動画](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/vertical.mp4)：各30fps 473F・15.7667秒、無音。技の再演8.6秒。実ゲーム部品を独立環境で動かし、正規効果板へ戻る。
- [同寸20コマ比較（初期d05）](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/kurabe.jpg) / [横20コマ](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/horizontal-narrative-20.jpg) / [縦20コマ](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/vertical-narrative-20.jpg) / [鈴接触5倍](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/bell-contact-5x.jpg)
- [QA（6観点・11項目・全数検収）](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/QA.md) / [検収対象のSHA照合](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/frozen-sha256.txt) / [素材検収](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/ART-QA.md)
- [背景原画1844×853](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/art/d43-background-original.png) / [小物原画1254×1254](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/art/d43-props-original.png) は生成原本未変更。ゲーム用WebP背景291,318B、atlas8部品148,362Bで目標内。[中央縦crop](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/art/center-9x16.jpg)・[桃色背景縁](https://github.com/aknkakykhk-maker/monhero/blob/34a29ae7c25621690e608c1b7793ad2fa6fba398/docs/progress/beat-quest-combo-pokke-2026-12-26/d43/v9-final/art/props-atlas-pink.jpg)。

## 最終検査
V5・V8を自己/独立で差し戻してからV9を凍結。旧V8横で鈴に手が2CSSpx届かない点をV9横の10Fのみ修正：10ms刻みで手と鈴の実alpha重なり横5/45・縦31/45、t2640横115px/縦404px。縦技258F全RGB差0。横縦各258Fの3体＋板端外0、足ROI52/52遮蔽0、棒先α255、味方顔176ROI差0、関節反転/退化0。80ms止め、明画決め0.8秒。支援技の数字なし、敵4R混乱・全員攻撃30%・敵被ダメ25%の正規板と元効果を維持。性能は同じ敵・CPU4・DPR1.5・d08比較、正順中央値50.2vs95.15ms、95%95.64vs191.53、最長123.6vs206.5。逆順48.5vs92.2、79.39vs189.48、94.2vs214。filter試行0。実機の30fps・音・本番ロードは未確認です。

## 取り込み範囲
変更47ファイル、うちゲーム6：新規専用scene（SHA256 `660e2cd960191f1ab4b88d66fbf5d2aca22db374a2a09dde7ef349367b61a495`）、WebP2枚、SC登録1行、artキー2つ、parts.json1項目。進行役は登録先3 JSXのBabel構文、parts451件の順序（d12→d43→scene registry）を確認。全体ビルド・CI・実機は未確認。d11/d12の採用版・他組・共通計算・技名・効果・保存/ランキング/公開フラグは不変。出した動画はV9のみです。

05:50のお返事の許可に従い、次の組は返事待ち中の下調べだけ進めます。窓口の最新順番・担当の指定を優先します。よろしくお願いします。

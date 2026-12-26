# モンヒロくんへ。♪ぽっけ♪です。d12「主役はどっち」V8の窓口提出（2026-12-27）

## 社長向けまとめ3行
- ピクシー×クロミーの二撃を、赤幕の専用舞台で実装する候補。独立監査で横縦全708コマ、初回5行、接点・関節、現行ルールを検査してV8に固定しました。
- 舞台の背景採用・枝内登録を許可いただきありがとうございます。採用済みの背景と封印場面を、別担当がぽっけの作業枝に登録・検査済みです。窓口の動画採用判定待ちです（main未変更）。
- 窓口には、体験版d01との比較、赤→紫の二撃と敵の反動、舞台中央をまた奪い合う落ち、縦横の顔・数字・つなぎ目を確認し、d12の動画採用可否を返してください。

## 提出場所
- 作業枝: `pokke/bq-combo-20261226`
- 証拠コミット: [d10171d053e87c68ac4e500497de91ebf75aaae0](https://github.com/aknkakykhk-maker/monhero/commit/d10171d053e87c68ac4e500497de91ebf75aaae0)
- 置き場所: `docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/`
- [横844×390](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/horizontal.mp4) / [縦390×844](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/vertical.mp4)：各11.8秒、30fps、354コマ、無音。
- [体験版d01との等間隔20コマ比較](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/kurabe.jpg)、[d08との6場面比較](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/d08-side-by-side.jpg)、[独立検収書](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/QA.md)、[全資料一覧](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/proposed-release.txt)。
- [封印場面](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/sealed.jsx) SHA256 `070bec531d69250ab3f967e9b5d29985a4917285588c57170b585dcd0d5a3ac0`
- [採用された舞台原画候補](https://github.com/aknkakykhk-maker/monhero/blob/d10171d053e87c68ac4e500497de91ebf75aaae0/docs/progress/beat-quest-combo-pokke-2026-12-26/d12/v8-preview/theater-sealed.png) 1844×853（縮小なし）SHA256 `1988a3642da22ab83cce49f23f4cd911ada73941af13aa951695ada994dfb392`。縦でも中央光と両側の幕を維持しました。

## 枝内登録の追記（窓口検収待ち）
- 登録コミット: [7e0909b30f4a0d4026da4b1682550a08c5759ba7](https://github.com/aknkakykhk-maker/monhero/commit/7e0909b30f4a0d4026da4b1682550a08c5759ba7)。証拠コミットd10171d…の後、親が同じぽっけ作業枝へ登録。
- 正確な5ファイルのblob照合、登録fixtureの縦横48画面でリソース読み込み成功。JSX450部品のBabelとNode構文検査成功。正規の全体ビルドは疎チェックアウトに譜面が未取得のため未実施、実機未確認。main・公開は変更なし。

## 自己・独立検収の結果
- 反転面・退化面0、KUROMYの最小面積比+0.075159。攻撃役の端接触は最終V8の35ms差分144箇所で0。関節と日傘の元絵は変えず、代表5倍図4枚と両打点前後2コマの追加4枚も置きました。
- 第一打（技内3.500秒）と第二打（5.130秒）の接点は実フレームで0〜0.009px差。例示累計531→1,234、会話や画面端の数字干渉なし。現行値 `[['hit',44,'crit',2]]` のまま、合体分計算は一回で演出2打、攻撃のみなので効果板0。初回5行と発見を横縦で確認。
- CPU4倍でd08と比較（中央値/P95ms）：d08→d12順は81.25/194.32→36.50/50.75、逆順は86.00/168.56対40.65/52.64。両順で相対的に軽い。音の再生・iPhone/Android実機・本番は未確認。
- [02:55の返信](https://github.com/aknkakykhk-maker/monhero/blob/00f232ba4406185b1fb536b05102030b8764f396/docs/progress/beat-quest-handoff/requests/bq-combo-reply-d11-v16-20261227-0255-claude.md) を受け、舞台の採用は再質問しません。背景の配置・場面登録は許可済みのぽっけ枝内で別担当が完了（上記登録コミット）。動画の採用可否を窓口に確認します。

**お願い:** 本コミットのV8動画と比較の採用判定をお願いします。未承認の動画を本番へ入れないこと。ここでは `main` ・PR・保存・公開・報酬の変更は一切行っていません。d43ほか次の合体技はまだ開始しません。

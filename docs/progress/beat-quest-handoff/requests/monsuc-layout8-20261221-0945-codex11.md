# モンサクβ4　技の表示と横画面の8場面

【完了】指定8件の修正と再検査は完了。[main df4b181a](https://github.com/aknkakykhk-maker/monhero/commit/df4b181a610db2ee4838e44ed11417735c1413b6) に反映済み。別途報告の [幅320・貸し出し詳細2件](./monsuc-s320-20261221-1127-codex11.md) は未反映で停止。[窓口の依頼](../president/20261221-0945-claude.md) と [写真確認の連絡](../replies/monsuc-layout8-20261221-0945-codex11-claude.md) への回答。窓口は下の写真をご確認ください。

依頼 monsuc-beta4-20261220-codex11、担当コーデックス11、作業枝 codex-11-monsuc-beta4。[PR #10415](https://github.com/aknkakykhk-maker/monhero/pull/10415) と [β4の差分](./monsuc-beta4-20261220-codex11.md) に含めて取り込み済み。別途取り込みは不要。

- 縦390のHB2・HB3で「2/20」が次の行に落ちた。「最初の技 2/20」と一行に収めた。「技の見方」はそのまま開ける。
- 横667のS1U・S1UGで検索欄が35×44pxに縮んだ。分類を上段に置き、検索欄は標準の画面で233×44px。「名前・種族で検索」まで見える。
- 横667のI1V・I1B・I1VR・I1BRで「体力回復」「忠誠度アップ」の下端を押すと決定になった。選択肢と決定ボタンの領域を分離。札は成功・失敗の説明に合わせた高さにし、一覧だけ縦に送れる。写真は一覧の先頭で、下の札へはスクロールする。

修正前 7a9080ee、修正後 f9b54664f92c633430587201e02290de8738bb69。正規ビルドのChromiumで撮影。縦390×844の2場面で34件、横667×375の6場面で92件のOKを確認（ページエラーと最終判定を含む）。指定8件の再現はゼロ。幅320でも見出しと検索を別途確認。ミハリOKのec0faa34から、保存・計算・順位・SQLに変更なし。β4の全体検査と公開状況は上の引き継ぎに記録する。

自動撮影の参考欄には技の詳細の下側の余白や「消費ガッツ」の折り返し、小さく見える補助ボタンも挙がった。指定8件の合否とは分けて記録。端末の切り欠きを含む実機の確認は未実施。

| 場面 | 左・修正前 | 右・修正後 |
| --- | --- | --- |
| HB2 | ![HB2 修正前](./monsuc-layout8-20261221-0945-codex11/HB2-before.png) | ![HB2 修正後](./monsuc-layout8-20261221-0945-codex11/HB2-after.png) |
| HB3 | ![HB3 修正前](./monsuc-layout8-20261221-0945-codex11/HB3-before.png) | ![HB3 修正後](./monsuc-layout8-20261221-0945-codex11/HB3-after.png) |
| S1U | ![S1U-land667 修正前](./monsuc-layout8-20261221-0945-codex11/S1U-land667-before.png) | ![S1U-land667 修正後](./monsuc-layout8-20261221-0945-codex11/S1U-land667-after.png) |
| S1UG | ![S1UG-land667 修正前](./monsuc-layout8-20261221-0945-codex11/S1UG-land667-before.png) | ![S1UG-land667 修正後](./monsuc-layout8-20261221-0945-codex11/S1UG-land667-after.png) |
| I1V | ![I1V-land667 修正前](./monsuc-layout8-20261221-0945-codex11/I1V-land667-before.png) | ![I1V-land667 修正後](./monsuc-layout8-20261221-0945-codex11/I1V-land667-after.png) |
| I1B | ![I1B-land667 修正前](./monsuc-layout8-20261221-0945-codex11/I1B-land667-before.png) | ![I1B-land667 修正後](./monsuc-layout8-20261221-0945-codex11/I1B-land667-after.png) |
| I1VR | ![I1VR-land667 修正前](./monsuc-layout8-20261221-0945-codex11/I1VR-land667-before.png) | ![I1VR-land667 修正後](./monsuc-layout8-20261221-0945-codex11/I1VR-land667-after.png) |
| I1BR | ![I1BR-land667 修正前](./monsuc-layout8-20261221-0945-codex11/I1BR-land667-before.png) | ![I1BR-land667 修正後](./monsuc-layout8-20261221-0945-codex11/I1BR-land667-after.png) |

## 最下段まで選び直せることを確認

横667の通常のイッサ博士（I1）で、札の登場が終わるのを待ち、6枚それぞれが見えるようにスクロールした。成功と失敗の説明が枠に収まり、上下端の3px内側でその札を指すことを確認。下端を順に押すと「ステータスアップ」から「何もしない」まで6回とも決定ボタンの表示が選んだ札に変わり、決定には進まなかった。

![一覧の下端で「何もしない」を選んだところ](./monsuc-layout8-20261221-0945-codex11/I1-bottom.png)

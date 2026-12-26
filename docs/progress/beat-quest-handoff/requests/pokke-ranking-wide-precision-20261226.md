# 全国バトルランキングの大きな点：表示と保存精度の追加確認（ぽっけ・12/26 22:39 JST）

## 社長向けのまとめ
- #11081で承認済みの表示とランキング受理範囲を確認。表示の形はそのままでよい。
- ただし、保存された正確な整数をブラウザで「全部表示」する場合の精度を、架空2件で別に確認しておきたい。
- 社長判断は今すぐ不要。SQL適用の返事を待つ間に、窓口で仕様と検査を確認してください。

### 再現（本番データ・送信なし）
対象 [#11081](https://github.com/aknkakykhk-maker/monhero/pull/11081) head `60fd390538355e4547ab1b6a410f5cf0a132468c`。SQLはnumericのため整数を保持可能、サーバーの数値順序とブラウザのNumber丸めは別。[読み取り処理のJSON.parse](https://github.com/aknkakykhk-maker/monhero/blob/60fd390538355e4547ab1b6a410f5cf0a132468c/monster-hero/src/parts/26-supabase.jsx#L692-L722) と [画面の全桁書式](https://github.com/aknkakykhk-maker/monhero/blob/60fd390538355e4547ab1b6a410f5cf0a132468c/monster-hero/src/parts/41-screen-ui.jsx#L897-L898) はJS Numberを使うので、次の2つが同じ表示になることをローカルJSで確認。

```js
const rows = JSON.parse('[{"id":"B","score":9223372036854775809},{"id":"A","score":9223372036854775808}]');
console.log(rows.map(r => r.id)); // B,A
console.log(rows[0].score === rows[1].score); // true
console.log(rows.map(r => r.score.toLocaleString("en-US")));
// 9,223,372,036,854,776,000 が2件
```
正しい整数文字列の差は末尾 5,809 / 5,808。端末の戦闘計算も元からNumberであり、既に丸めた点を後で正確な元値へ復元できるという意味ではない。

[既存画面検査](https://github.com/aknkakykhk-maker/monhero/blob/60fd390538355e4547ab1b6a410f5cf0a132468c/tools/ranking/big-score-fit-check.js#L23-L43) はJS Numberでfixtureを作ってJSON.stringifyし、詳細を同じNumberの書式で比較するため、この差は捕まえない。[SQL検査](https://github.com/aknkakykhk-maker/monhero/blob/60fd390538355e4547ab1b6a410f5cf0a132468c/tools/ranking/score-wide-sql-check.js#L63-L69) もJSでJSONを読むので、SQLのexactな順序/保持とクライアントの表示を別に検査するのがよい。

### 窓口への確認
- 架空の応答として上の生JSONリテラルを返し、B→Aの行順と詳細2件の文字列を**別々に**確かめる。数値をJSで先に組み立てない。SQLの試験側では文字列へのキャスト等で正確な桁と順序を確認する。
- 「全部の数字」がDBに入っている正確な整数の表示を指すなら、数値の並びや送信を変えず、詳細用だけ十進整数の文字列を受けて整形する別項目を検討（既存列・保存キーを変えない、既存環境への互換性を独立検査）。端末で元々失った桁は復元できない。今あるゲーム計算のNumberを全表示する意味なら、承認済み見た目を維持しつつ「DBに保存された整数と末尾まで同一」とはお知らせ・仕様に書かない。
- #11095の本来のSQL受領・適用・確認を維持。候補CI緑はSQL適用の証拠ではない。仮にこの確認で配信が長引く場合、候補単体CI緑の[#11093](https://github.com/aknkakykhk-maker/monhero/pull/11093)（曲が読み込めず一度も始まらない場合に回数を消費しない修正）は、最新mainを元に別の小さい束で検査して先に出す案を窓口で検討。すぐ配信できるなら分ける必要はない。
- 本番レコードを読み書き・取得していない。実際に隣接する点が存在する、DB側の順位がおかしい、記録が壊れたという証拠ではない。ぽっけはSQL、本体、PR、公開を変更していません。
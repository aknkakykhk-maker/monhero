# 手元で再計算する手順

基点 95475dbfc193cbfd3c9c00803d47f790e8460f3e のリポジトリ直下。Node.js 24、Python 3。ルールと対戦の計算は標準機能のみで外部通信なし。出力は新しい一時ディレクトリにまとめる。画面の手順は別紙。既存のゲームや検査は書き換えない。

```bash
set -eu
D=docs/progress/codex-card-review-2026-12-26
W=$(mktemp -d)
for f in catalog attacks guards specials ai; do
  node "$D/$f.js" > "$W/$f.md"
  cmp "$W/$f.md" "$D/$f.md"
done
node "$D/sample.js" kits 500 > "$W/kits.jsonl"
node "$D/sample.js" easy 100 > "$W/easy.jsonl"
node "$D/sample.js" equal 80 > "$W/equal.jsonl"
node "$D/sample.js" master 80 > "$W/master.jsonl"
node "$D/trial.js" buff > "$W/buff.out"
node "$D/trial.js" combo > "$W/combo.out"
for f in easy swap guard; do
  out=$f
  if [ "$f" = easy ]; then out=extra; fi
  node "$D/extra.js" "$f" > "$W/$out.out"
done
python3 "$D/summary.py" "$W" > "$W/results.md"
node "$D/usage.js" "$W" > "$W/usage.md"
node "$D/chances.js" "$W" > "$W/chances.md"
node "$D/phoenix.js" "$W" >> "$W/chances.md"
for f in results usage chances; do cmp "$W/$f.md" "$D/$f.md"; done
```

## 対戦条件

- [既存の測定器](../../../tools/card/card-ai-balance.js)と同じカード表、対戦本体、戦術、公開助手の判定を利用。プレイヤー役、先攻、山札、乱数を明示した。独自の [記録用ループ](arena.js) で cardSimulate と同じ手順をたどり、各相手組の先頭の乱数は両方の先後で本体とも勝者を突き合わせた。反則手、4,000操作で未決着、構築不正があれば停止する。
- 初期同士は3組×500種×先後。どちらもきゅうこHARD。初期対助手は8人×初期3組×100種×先後。両側EASY、初期側は既存測定器と同じきゅうこ playerRole（山札切れの回避を弱める）。助手は各自の打ち方。最初に選ぶ相手に重みを付けず、全員を同じ回数にした。
- 助手同士は公開8人の異なる28組×80種×先後を2条件。共通HARDはHARDで組み、全員きゅうこHARD。MASTERはMASTERで組み、本人の戦術込み。いずれも相手のデッキを事前には渡さない。組み方と打ち方が両方変わるため、2条件の差を打ち方だけの効果とは読まない。
- 各種につきデッキを一度生成し、両者の位置は固定、先攻だけを反転。対戦乱数は [sample.js](sample.js) の条件番号×100万＋組番号×1万＋反復番号。助手の構築用にも条件・種・位置を渡す。数値案では構築し直さず、カード表の複製だけを1項目変更。EASYでも助手側に同番号があれば同様に変更する。組み直しによる採用率変化、対人、ほかの難易度、全カードの最適な組み合わせは推定しない。
- 変更案と入替は初期同士の該当2組、EASYは対ミラクルの8組の乱数を再利用した。基本16,760戦に加え、数値案3つ×（2,000＋1,600）戦と既存札の比較4つ×2,000戦。比較の母数を水増ししないため同じ条件での再生や既存検査は合算しない。
- 既存の tools/card/card-audit-{attach,guard,hit,hit2,rules,special}-check.js も個別に実行。card-ai-odd-moves.js --levels master --games 8 --clean は56試合で見送り等の警告0件。助手の対象や戦術読み込みが異なるため独自集計とは別枠。

上級の対初期戦3,840戦は基本集計とは別に次の手順で再現する。各条件の40種それぞれで先後を交換。対戦の種はEXPERTで6000001、MASTERで5000001からの連番。

```bash
node "$D/vs.js" expert > "$W/expert.md"
node "$D/vs.js" master > "$W/master.md"
cat "$W/expert.md" "$W/master.md" | sed '${/^[[:space:]]*$/d;}' > "$W/vs.md"
cmp "$D/vs.md" "$W/vs.md"
```

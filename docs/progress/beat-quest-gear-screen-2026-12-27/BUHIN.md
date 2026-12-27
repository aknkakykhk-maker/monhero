# 共通の部品の決まり(土3・2026-12-27 ソウビくん2)

ビートクエストの画面は、下の部品で組む。元は `monster-hero/src/parts/39-beat-quest-kit.jsx` の1か所。画面ごとに同じ物を作り直さない。
部品を置く画面に `<BeatQuestKitStyle />` を1つ置く。紙の上に置く時は、親に `className="bqk-paper"` を付ける(濃い字に替わる)。

| 部品 | 使う所 | 渡す物 |
| --- | --- | --- |
| `BeatQuestDelta` | 今との差(▲緑 / ▼赤 + 数) | `d` 差。`good={-1}` は減ると良い物(ガッツなど)。`good={0}` は良し悪し無し。`unit` に「%」など。`zero` で ±0 を出す |
| `beatQuestKitTech(t)` | 技を、見せる言葉に替える | 技そのもの。返る物は名前・何をする技か・だれに何を・威力・味方だけの技か |
| `BeatQuestPower` | 威力の目安(5段) | `T`(上で返る物)。味方だけの技は「攻撃しない」と出る |
| `BeatQuestTechCard` | 説明の札(1枚) | `T`・`art` 絵・`label` 見出し・`from` どの武器か |
| `BeatQuestEffectLine` | 説明の帯(EX・合体技・続いている効果) | `faces` だれの効果か(隊員の列)・`text` 短い文・`turns` 続くラウンド・`tone` atk / heal / buff / weak |
| `BeatQuestCompare` | 今と候補の見比べ | `now`・`next`(どちらも説明の札に渡す物) |
| `BeatQuestScore` | 数の移り変わり(1,145 → 1,225 ▲80) | `label`・`now`・`next` |
| `BeatQuestLock` | まだ開いていない物(金の錠前と鎖) | 枠の中は `label`(読み上げの字)。帯で出す時は `text`「第6話で開く」・`sub` |
| `BeatQuestGoButton` | 決めるボタン(金) | 普通のボタンと同じ |
| `BeatQuestSubButton` | ほかのボタン | 普通のボタンと同じ |

## 決まり

- 金のボタンは1画面に1つ。字は押した後にする事(「装備する ▶」「受け取る ▶」)
- 差は、良い方が緑・悪い方が赤。色だけにせず、必ず ▲▼ を付ける
- 技の説明は `beatQuestKitTech` から出す。画面の中で文を書き足さない(技の中身が1体ごとに替わっても、ここだけ直せば全部の画面がそろう)
- 威力は数でなく段で見せる。段の区切りは `BQK_POWER_AT` の1か所
- 字は 11px より小さくしない

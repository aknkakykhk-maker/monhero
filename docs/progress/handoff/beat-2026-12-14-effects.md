# 引き継ぎメモ: ビート部 技セットの窓・遊び方の案内・わざの効果の下書きの前(2026-12-14・テンポくん 6本目)

読む順: CLAUDE.md → docs/depts/beat.md → `node tools/ctx.js decisions beat`(12/14 の r1213-001 追記41〜43・「技セットの札に使うガッツ」)→ 前のメモ `beat-2026-12-14-buttons-rank.md` → このメモ。
最初に `(cd tools && npm ci --no-audit --no-fund)`。

## この会話でマージした物(公開の印は切ったまま・更新履歴なし)
| PR | 中身 | 資料・止め絵 |
| --- | --- | --- |
| #9986 | 技セットの窓に持っている武器のわざを渡し、戦いと同じ候補にする。`beatQuestWeaponTechsFor`・`beatQuestMemberWeaponTechs`(turn.jsx)を戦いと窓で共通に。同じ名前の武器のわざは保存のとき自身のわざの id で残す(`beatQuestTechSaveId`・武器を外すと自身のわざに戻る) | `docs/progress/beat-quest-tech-sheet-weapon-2026-12-14/` |
| #9987 | 遊び方の案内に装備の仕組みの6場面(wpn-drop・gear-slots・gear-sub・tech-wpn・wpn-up・forge)。窓の中を指すときは案内を窓より手前に出す(`dlg`)。撮る道具 `tools/mode/beat-quest-guide-shots.js` | `docs/progress/beat-quest-guide-gear-2026-12-14/` |
| #9989 | 同じ名前でまとめた武器のわざは威力を高い方(案A・追記42・`beatQuestWeaponTechsMerged`)。ガッツ・ランク・譜面は武器版のまま | 止め絵なし |

## まだマージしていない物
- **PR #9988**(枝 `claude/beat-tech-sheet-sub-mark`): 札の「武器」「サブ」の印を名前の右へ・札の下の段は「ランク・威力・ガッツ」(型は詳しい欄だけ)・撮る道具 `--sheet-weapons`・追跡表 r1214-043 完了。**印の形は社長OK済み。ガッツを足した版の止め絵を窓口へ送って社長OK待ち**。OK が来たら main を取り込み直して `node tools/ctx.js ship "<題>"`(ミハリ要らない)。r1214-045(札のガッツ)もこの PR で済むので、ship に `--done r1214-045` を付ける
- このメモの PR(台帳 r1213-001 追記43・「札のガッツ」の行・追跡表 r1214-044/045)

## 次にやる事: わざの追加の効果の下書き(r1214-044・台帳 r1213-001 追記43)
窓口の頼み(12/14 08:45)そのまま:
- 自身のわざは追加の効果1つ。武器のわざはレア度で1〜3つ(同じ名前でもレア度で中身が違う)。熟練で効果が強くなる
- 効果の例: 攻撃ダウン・防御ダウン・やけど(毎ターン)・しびれ(行動が遅れる)・与えたダメージの一部で回復・味方の攻撃アップ・ガッツ回復・狙われやすく/にくく・全体攻撃・連撃・防御無視。今の型(精密・会心・重撃・弱体・省エネ)との関係も整理
- 下書きの中身4つ: ①効果の一覧(名前・中身・仮の数字・熟練での伸び)②どのわざにどの効果(名前とモンスターの個性に合わせる。全種の表はファイル、代表20個ほどを報告に)③レア度ごとの数と付け方 ④技セットの窓の札と詳しい欄の見せ方の止め絵
- モンヒロバトル(TACTICS)の状態異常の仕組みが使えるなら使う(`node tools/ctx.js find` で状態異常・やけど等を探す。32-tactics-* のあたり)。聞きたいことは案に推しを付けて窓口へ。実装は社長に見せてから
- 手掛かり: わざの種類の表 `BEAT_QUEST_TECH_KINDS`(名前→種類)・型 `BEAT_QUEST_HABIT_NAME`・武器のわざ `beatQuestWeaponTechOf`(weapon.jsx)・状態の印(battle.jsx 452行あたり「状態の印(残りターン)」)・ヘイト(16-10)。設計 `docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md`
- 止め絵は `beat-quest-turn-shots.js --sheet-weapons --sizes 390x844,320x568`(窓の札は縦320で2段に折り返す形になっている)。見せ方の案は `--mock <js>` で差し込める

## 調べて分かった事
- 同じ名前のわざ(武器版/自身版)は全30種で441組(当たるのは391組)。#9989 の前は武器版の方が弱い組が173(超モッチ砲 42 対 112)。調べの道具は残していない(戦いの同じ状態で武器版と自身版の id を1回ずつ `beatQuestTurnApply`・成績70%・Math.random 固定)
- 使うガッツは詳しい欄・戦いのボタン・実際に減る量とも `beatQuestTechCost`(技表 guts ×1.5・最低8・省エネ半分)でそろっている

## はまった所
- `ship` の取り込みで毎回 `monster-hero/game/10-core.js`・`index.html`(生成物)がぶつかる → `git checkout --theirs` の2つ → `node tools/build.js` → `git add -A` → `node tools/merge-main.js --continue`
- 台帳に行を足したら `node tools/ctx.js todo sync` を忘れると `requests-check` が NG
- 追跡表の id は main に入ってからでないと別の枝で `todo set` できない(先に main を取り込む)
- `gate` が「ミハリ要らない」と出ても、窓口がミハリ要と言った物はミハリ待ちで止める

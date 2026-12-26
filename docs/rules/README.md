# `docs/rules/` — 決まりの本文と手順

どの場面でも守ることは [`CLAUDE.md`](../../CLAUDE.md)、PR と公開・外の AI は [`AGENTS.md`](../../AGENTS.md)。ここは**場面が限られる決まり**の置き場所。
要る節だけを引く: `node tools/ctx.js rules <語>`(語を付けなければ見出しの一覧)。

| いつ | 開くもの |
| --- | --- |
| いま効いている進め方の決めを見る | [`DECISIONS_NOW.md`](DECISIONS_NOW.md)(`ctx.js decisions` が出す) |
| 保存するものを増やす・変える | [`SAVE_DATA_RULES.md`](SAVE_DATA_RULES.md) |
| 検査の中身・撮り比べ・検査を書く | [`BUILD_CHECKS.md`](BUILD_CHECKS.md) |
| 配信物の組み立て・古い枝の取り込み・復旧 | [`SITE_BUILD.md`](SITE_BUILD.md) |
| 公開の前(ミハリの確認が要るか) | [`REVIEW_GATE.md`](REVIEW_GATE.md) |
| `ship`・順番表・見回り | [`PATROL.md`](PATROL.md) |
| 会話が長くなった | [`SESSION_HANDOFF.md`](SESSION_HANDOFF.md) |
| 新しい会話を作る・モデルを選ぶ(窓口) | [`MODEL_ROUTING.md`](MODEL_ROUTING.md) |
| 社長の頼みを追う・止め絵の点検(窓口) | [`REQUEST_TRACKING.md`](REQUEST_TRACKING.md) |
| 進め方の決めを道具で守らせる | [`DECISION_LOCKS.md`](DECISION_LOCKS.md) |
| Edge Function の配り直し(窓口) | [`EDGE_REDEPLOY.md`](EDGE_REDEPLOY.md) |
| 大きいファイルを扱う・`ctx.js` の使い方 | [`CONTEXT_BUDGET.md`](CONTEXT_BUDGET.md) |
| 物の名前を書く(マスモン・保存枠など) | [`TERMS.md`](TERMS.md) |
| 台詞でプレイヤーや助手を呼ぶ | [`CALL_NAMES.md`](CALL_NAMES.md) |
| 新しい助手を足す | [`ASSISTANT_ADD.md`](ASSISTANT_ADD.md) |
| 画像・音源を入れる(手順と済んだ曲の表) | [`ASSETS.md`](ASSETS.md) |
| 譜面の作り方 | [`CHART_ENGINE.md`](CHART_ENGINE.md) |
| 演奏の重さの比べ | [`RHYTHM_PERF_GATE.md`](RHYTHM_PERF_GATE.md) |
| 社長の決めの記録(1MB超・**開かない**) | [`PRESIDENT_DECISIONS.md`](PRESIDENT_DECISIONS.md)(`ctx.js asked <語>`) |

## 節の置き場所

作業の場所の隣にある決まり。サブフォルダの CLAUDE.md は、Claude Code がそのフォルダのファイルを Read したときに読み込む
(Bash で触るだけでは読まれないので、`CLAUDE.md` の表から開く)。コーデックスなどほかの道具は自分で開く。

| 場所 | 中身 |
| --- | --- |
| [`monster-hero/images/CLAUDE.md`](../../monster-hero/images/CLAUDE.md) | 絵を入れるとき |
| [`monster-hero/audio/CLAUDE.md`](../../monster-hero/audio/CLAUDE.md) | 音源を入れるとき |
| [`monster-hero/data/CLAUDE.md`](../../monster-hero/data/CLAUDE.md) | データ・モンヒロビートのイベント |
| [`tools/mode/CLAUDE.md`](../../tools/mode/CLAUDE.md) | 譜面生成ツール |
| [`changelog-help-update` スキル](../../.claude/skills/changelog-help-update/SKILL.md) | 更新履歴・ヘルプ・助手の告知 |
| [`rhythm-song-add` スキル](../../.claude/skills/rhythm-song-add/SKILL.md) | 新曲 |
| [`song-short-cut` スキル](../../.claude/skills/song-short-cut/SKILL.md) | 長い曲を短く切ってつなぐ・写真からジャケット |
| `monster-add`・`ui-rules` スキル | 新しい味方モンスター / 見た目 |
| [`docs/depts/`](../depts/README.md) | 部ごとの手引き(自分の部の1枚だけ) |

## 決まりを足す・変えるとき

1. **置き場所は1つ。** どの場面でも守る → `CLAUDE.md` / 進め方の社長の決め → `DECISIONS_NOW.md` / 場面が限られる → 上の表の所。ほかからはリンクで指す
2. **足す前に、書き換えで済まないか見る。** 前の行と食い違うなら前の行を消す(台帳には残る)
3. 道具やフックが止めてくれる事は、文で繰り返さない。1回の失敗のために決まりを足さず、まず検査で防げないかを考える
4. 理由を1言添える。理由が書けない決まりは足さない
5. `node tools/rules-index-check.js` と `node tools/team/decision-lock-check.js` を通す

やめた・まとめたページの記録: [`docs/history/rules/`](../history/rules/README.md)

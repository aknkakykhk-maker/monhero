# やめた・まとめたルールのページ(記録)

2026-12-22 の開発ルールの一新(台帳 r1222-008)で `docs/rules/` から移した。**ここは記録で、守る決まりではない。** いま守る所は右の列。
いきさつや失敗例を知りたいときだけ開く。書き足さない。

| 移したページ | いま守る所 |
| --- | --- |
| [`FLOW.md`](FLOW.md) | [`CLAUDE.md`](../../../CLAUDE.md) ①〜④・[`AGENTS.md`](../../../AGENTS.md)「PR とマージ」 |
| [`SCOPE.md`](SCOPE.md) | `CLAUDE.md` ⑩ / 譜面生成ツールは [`tools/mode/CLAUDE.md`](../../../tools/mode/CLAUDE.md)・[`CHART_ENGINE.md`](../../rules/CHART_ENGINE.md) |
| [`CONVERSATION.md`](CONVERSATION.md) | `CLAUDE.md`「会話」・[`DECISIONS_NOW.md`](../../rules/DECISIONS_NOW.md)「全員」 |
| [`NEW_DEPT_BRIEF.md`](NEW_DEPT_BRIEF.md) | `node tools/ctx.js newsession` が作る依頼文・`AGENTS.md`「作業の範囲」 |
| [`ORGANIZATION.md`](ORGANIZATION.md)(2026-10-27 の会話の番号。ほとんど閉じている) | 部の受け持ちは [`docs/depts/`](../../depts/README.md)・今の会話は `node tools/ctx.js who` |
| [`CHANGELOG_HELP.md`](CHANGELOG_HELP.md) | [`changelog-help-update` スキル](../../../.claude/skills/changelog-help-update/SKILL.md) |
| [`RHYTHM_SONG.md`](RHYTHM_SONG.md) | [`rhythm-song-add` スキル](../../../.claude/skills/rhythm-song-add/SKILL.md) |
| [`RHYTHM_EVENT.md`](RHYTHM_EVENT.md) | [`monster-hero/data/CLAUDE.md`](../../../monster-hero/data/CLAUDE.md)・[`RHYTHM_EVENT_PLAYBOOK.md`](../../spec/RHYTHM_EVENT_PLAYBOOK.md) |

ゲームのデータや検査のコメントに残っている `docs/rules/CHANGELOG_HELP.md` などの名前は、この表で読み替える。

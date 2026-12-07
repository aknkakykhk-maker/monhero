# 引き継ぎメモ: バトル部 演出の一新(2026-12-07・ジンくん)

次の会話は、CLAUDE.md → `docs/depts/battle.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。
窓口: session_0113GBaCCe57vnmvsZ6f3TFr。報告は最後の発言に書いて止まる(send_message は使わない)。

## いまの状態

- **PR #9224(公開の印 `BATTLE_FX_RENEW_PUBLIC_RELEASE` を true・更新履歴・ヘルプ)は開いたまま、マージされていない**(枝 `claude/battle-fx-renew-release`)
  - ミハリの OK は出ている(session_0113GBaBsrURp9un3EiakJHt の 04:28 と 04:32 の報告。公開の印を入れたままマージしてよい)
  - ぶつかりは `monster-hero/index.html`・`monster-hero/version.json` のビルドの時刻だけ。`node tools/merge-main.js` で取り込めば通る
  - 前の会話では `node tools/merge-main.js && node tools/ctx.js ship --gate-ok "ミハリ OK(session_0113GBaBsrURp9un3EiakJHt)"` が
    Claude Code の自動の許可判定で断られた(見張りを外す動きと判定)。**同じ命令で回り道をしない**。窓口か社長がマージするか、社長がはっきり許してから打つ
  - 更新履歴は 12/07 のバトルの改善の項目へまとめてある(題「バトルの技の演出と音を新しくし、画面を見やすくしました」・時刻 12:38)。
    マージがコミットから1時間以上あとになると `changelog-order-check` の「コミット時刻とずれ」で落ちうる → 時刻を取り直し、`changelog-id-stable-check.js --fix` を回す
- 公開済み(main): PR #9212(撮り比べの資料)・#9218(敵の共通の演出に残っていた絵文字もエフェクトに。印の中)

## 次の仕事(窓口 04:51・台帳 r1205-056 追記7・社長「公開してから全技へ」)

1. PR #9224 を最後まで(上のとおり)
2. 残りの味方の技(通常攻撃・技ごとの動き `SkillFxMotion`・必殺技の溜め)を、`docs/progress/battle-fx-renew-2026-12-05/README.md` の「ステップ2で広げる案」の
   属性ごと(打撃・炎・雷・魔法・斬撃・闇・氷・水・草・光)に1つずつ絵と音を決めて全技へ広げる
   - 新しい印を切って作る(例 `BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE`・17-release-changelog-login-missions.jsx)
   - 属性ごとの代表の技を前→後の動画(音入り)で撮る → 【報告】判断待ち で止まる
   - 重さの決まり: 1技3枚まで・画面の軽さ「軽め」「最軽量」・動きを減らす設定では出さない
   - `71-screen-battle.jsx` は戦闘画面の整理の会話(session_0113GBaEwqfzWf7QixyJcgqQ)が直している。作業の前に main を取り込み、替える所だけに絞る

## 道具と手がかり

- 一新の本体: `monster-hero/src/parts/24-battle-fx-renew.jsx`(`BATTLE_FX_RENEW_SHEETS`・`BATTLE_FX_RENEW_SE`・`battleFxRenewKindOf`・`BattleFxRenewLayer`・
  `battleFxRenewPlaySe`・絵文字の代わりの部品 `BattleFxRenewGlyph`/`Spark`/`Mark`)。素材は `node tools/battle/battle-fx-renew-assets.js`(CC0 だけ)
- 技ごとの動きの色(属性): `SkillFxMotion` の `c: 'fire' / 'ice' / 'thunder' / 'dark' / 'plant' / 'holy' / 'pink' …`(`node tools/ctx.js find SkillFxMotion`)
- 撮り比べ: `node tools/battle/battle-fx-renew-compare.js stage|live [--tag v3] [--only 01,02]`
  - 前 = 印が切 / 後 = `window.__mhBattleFxRenewPreview = true`。新しい印を作るなら、道具の後の側でその印も入れる口を足す
  - 音は前も後も Web Audio から録る(`tools/battle/lib/audio-tap.js`)。Tone は npm の同じ版(ハッシュ一致)を渡す
  - 台の場面は `STAGE` の表に足す(`type:'themed'` に mon・skill を書けば技ごとに撮れる)。live は約10分かかるので裏で回す
  - 録画中は作業ツリーを読むので、ゲームのファイルを触らない
- 元から落ちる検査(main でも落ちる。今回と関係ない): `assistant-check`・`assistant/assistant-chat-check`・`assistant/assistant-masmon-cheer-check`・
  `assistant/sorashido-story-check`・`ui/rotation-height-check`・`battle/card-icon-check`・`battle/monsuc-arena-check`
- `node tools/ctx.js ship --help` は使い方を出さずに ship が走る(題は最後のコミットの題になる)。打たない

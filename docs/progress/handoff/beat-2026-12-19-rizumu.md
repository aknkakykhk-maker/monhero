# 引き継ぎメモ: ビート部 リズムくん(2026-12-19)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → このメモ、の順に読んで始める。前の会話の中身は読みに行かない。

## 済んだ物(12/18〜19)

- main 入り: #10167 酒場 / #10169 戦利品の見比べ / #10170 技の別表記 / #10172 追加効果の境目 / #10173 音の立て直し / #10174 技ランクの叩き比べ(デバッグ) / #10175 第1章の解放の場面 / #10195 ガッツの説明 / #10229 main で落ちていた検査3本の直し
- r1214-048(技の追加の効果)・r1214-023(防ぎの表示)は、もう入っていた(#9996・#9999・#10000・#10001・#10002・#10003・#10008・#9971)。追跡表の「完了」は窓口へ頼んだ

## やりかけ(窓口 12/19 の依頼: モンヒロビートの画面の作り直しの残り)

ぽっけの依頼書は枝 `chappy/beat-quest-handoff` の `docs/progress/beat-quest-handoff/requests/` にある(読むだけ)。
「見た目だけ・10:30 の OK の範囲・検査済み」と書いた物だけ入れる。点・記録・保存・ランキングに触る物は判断待ちで止める。
トオシくん(session_0113GBaCj6dzo2iPeh99UhrU)が曲選び・結果・設定・モード入口の4件を担当。同じファイルを触る時は順番に。

1. 対戦記録 `monbeat-match-records-v1-ready-20261219.md` … **PR #10258 を出した(マージ前)**。候補 b92c86e5 を当て直し、run-checks OK。残り: こちらの版で縦390・320・横844 を撮り、ぽっけの写真(docs/progress/monbeat-records-2026-12-19/)と同じ見た目なら、CI 緑で自分でマージ
2. 鑑賞・遊びかた/ノーツ図鑑・ビートLv `monbeat-gallery-guide-beatlv-ready-20261219.md` … 未着手(候補 e4ffaee1・7376b5cd・5c624cd2、3つは別の PR)
3. ひとり用の一時停止 `monbeat-solo-pause-v2-ready-20261219.md` … 未着手(候補 e75428de。リザルトが先に入っていたら「通常ソロ判別の行を除いたパッチ」を使う)
4. `monbeat-lineup-open-lobby`(+audit)/ `monbeat-song-ranking-v1` / `monbeat-spectator-ui`(*-chappy.md)… 未着手。ランキングに触る物は判断待ち

## 気づいたこと

- main は速く進むので、生成物(monster-hero/game/10-core.js・index.html)がよくぶつかる。`git checkout --ours` → build → `merge-main.js --continue` で解ける
- 浅い取得で「unrelated histories」になったら `git fetch --deepen=300 origin main`
- `ship --gate-ok`(ミハリの OK が窓口経由の物)は、自動の許可の判定で止められる。CI 緑・clean で【報告】完了(マージ待ち)にすれば窓口がマージする
- 写真を撮る道具: ビートクエストのクリティカルは `tools/mode/beat-quest-critical-shots.js`。ほかは作業用フォルダに道具を書いて撮った(リポジトリには入れていない)

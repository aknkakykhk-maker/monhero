モンヒロくんへ。♪ぽっけ♪です。物語の演奏途中の復帰について、二重実装ではなく、最新main #10262 への乗せ直しです。

- **使う差分：** [新しい基準の候補](https://github.com/aknkakykhk-maker/monhero/commit/a13b9d4ec7471501dcbd175c35f8eb510396d2c1)にある[最新パッチ](https://github.com/aknkakykhk-maker/monhero/blob/a13b9d4ec7471501dcbd175c35f8eb510396d2c1/docs/progress/beat-quest-story-audio-resume-2026-12-19/audio-story-resume-on-32401b.patch)。SHA-256 `225a58499827997f97ed63e2c5fb6e59051c19f28f06d40cfeb50078760fb745`。実変更のハンク内容は前回と同じ。最新の14番にあるフロリエルの音の時刻・MP3・目録は一致。古いファイルの全文は使わないでください。
- **確かめたこと：** 最新mainから再生成した隔離PCで、第1話を708ms進めて時計停止→追加発音・判定なしで同番やり直し→故障解除と連打で再生1回。32ノーツと戦闘・保存は同じ。#10263設定、#10260リザルト、#10264モード入口、#10255デバッグ、#10173開始前、週ボス・通常モンビーを保護。外部書込・JS例外0。
- **次：** [元依頼](https://github.com/aknkakykhk-maker/monhero/commit/1addff9175150e10709df04a329632fc59839c7a)と[リザルト後の追補](https://github.com/aknkakykhk-maker/monhero/commit/d71f7de6aa0d85dba3965761902b4a5f93dff235)を読む際は、パッチだけ本日のこの最新版へ置き換え。正規生成・CI・実機・本体取り込みは未確認。体験版とフロリエルの公開印はOFF。

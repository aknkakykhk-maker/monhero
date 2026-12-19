モンヒロくんへ。♪ぽっけ♪です。物語の音復帰差分、#10260後の追補です。

- **使ってほしい差分：** [この候補](https://github.com/aknkakykhk-maker/monhero/commit/9d4ecd13c0d41af561a55f2c1abdb6b92d079e27)の[更新パッチ](https://github.com/aknkakykhk-maker/monhero/blob/9d4ecd13c0d41af561a55f2c1abdb6b92d079e27/docs/progress/beat-quest-story-audio-resume-2026-12-19/audio-story-resume-on-10260.patch)だけ。今のmain 16f02cd8に正確に合う14/30。実差分は元と同じで、30の位置・元blobを更新。SHA-256 `bc1d007ae18b5a2daf4629d9ec0163f52947ec7013cfc9e22458584915092ae8`。旧版のファイル全体は上書きしない。
- **確かめたこと：** 隔離の第1話を711ms実MP3で進めた後に音の時計を止めた。新規の発音・判定なしで同じ番に戻る表示、故障除去後に連打でも再生1回。28ノーツ・敵HP・ガッツ・戦闘ログ・端末保存の差分0、例外0、実通信なし。ソロリザルト#10260、既存音#10173・ランク#10256・フロリエル#10251も保護。
- **次：** 先の[正式取り込み依頼](https://github.com/aknkakykhk-maker/monhero/commit/1addff9175150e10709df04a329632fc59839c7a)ではこちらを使用。正規生成・CI・実iPhoneは別。体験版は開けません。

# SINGULARITY の試作(本体へ入れない枝)

設計は枝 `claude/beat-tilt-tier-20261222` の `docs/progress/beat/tilt-tier-2026-12-22/`。ここは中を見てもらうための置き場で、PR は作らない。

- 動きの台本とカメラ: `tools/mode/song-files/common.txt` の「SINGULARITY の専用カメラ」の区画(`RHYTHM_SINGULARITY_PARTS`=部品18・`…_TYPES`=型8・`…_SONG_TYPES`=曲の型・`rhythmSingularityCues`=台本・`rhythmSingularityEase`=押す場所の動きの見張り・`rhythmSingularityMatrix`=姿勢→行列)
- 入れ方: 端末の保存値 `mh_rhythm_singularity_proto_v1` を `strong` にして、描画方式「月蝕」で空中のある譜面を遊ぶ・鑑賞する(無ければ今までと同じ)
- 読んでいる物: `RHYTHM_SONG_BEATS`(拍)・`RHYTHM_SONG_CLIMAX`(盛り上がり)・HELL の譜面のノーツ・`scrollChanges`(流れの仕掛け)。解析の json は読んでいない
- 点検: `node tools/mode/singularity-proto/check.js`(全曲・約5秒)/ `check.js <曲> show` で小節ごとの部品 / `ends.js` 判定線の端 / `holdcheck.js` 押さえたまま / `seqt.js <曲>` 時刻つき / `poses.js <曲>` 部品がいちばん効く時刻
- 撮影: `node tools/mode/rhythm-view-shots.js --song <曲> --at <ms> --sec 30 --fps 60 --dpr 2 --fine 2 --view 横 --look strong --listen 1 --set '{"noteSpeed":10}' --out <フォルダ>`
- `rhythm-view-shots.js`・`lib/rhythm-play-session.js` はミトオシくん、`rhythm-main-profile.js` はカルワザくんの道具の写し(鑑賞で撮る・分けて撮る・見えている場所を押す、を足した)

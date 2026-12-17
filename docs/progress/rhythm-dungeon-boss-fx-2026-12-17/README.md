# ダンジョンのボスの仕掛け「暗がり」→「重い足音」(2026-12-17)

頼み文: [`../rhythm-dungeon-select-2026-12-17/DUET-DARK-PROMPT.md`](../rhythm-dungeon-select-2026-12-17/DUET-DARK-PROMPT.md)

## 写真

**この作業場所(クロードデュエット)ではブラウザ本体を取り寄せられず、写真を撮れなかった。**
ブラウザの検査(`tools/mode/rhythm-dungeon-v2-browser-check.js`)を回せる所で撮る。
撮る場面は検査の `v2-14-play-stomp`(ボスの階・仕掛け `dark` を入れて演奏を開いた所)。縦と横で、足音で流れが遅くなる前・遅い間・戻った後の3枚。

## 何をしたか

- ボスの仕掛け `dark` の中身を、左右半分を暗くする「暗がり」から、速さの表だけの「重い足音」に替えた。
  - 10秒目から9秒ごとに、流れが 0.5 まで落ち、1.2 秒で 1.2 へ、2 秒で 1 へ戻る(`RHYTHM_DUNGEON_STOMP`・`rhythmDungeonScrollTable('stomp')`)。
  - 上に何も重ねない(`RhythmDungeonPlayFx` から暗い半分を消した)ので、ノーツの色も形も隠れない。判定の時刻は変わらない。
  - id `dark` は途中セーブ(`run.room.fx`)に入っているので変えていない。読み直すと「重い足音」で遊べる。
- 譜面に自前の速さの表(`scrollChanges`)がある曲がボスになると、そちらが優先で重い足音は効かない(揺らぎのテンポと同じ決まり)。

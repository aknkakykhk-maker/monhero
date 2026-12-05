# 事件簿の音を、もっと雰囲気が出る形へ(案と3場面の試し)

台帳 r1205-055(2026-12-05 社長「これ全部集まったら事件簿のSEや環境音や場面によっては音楽ももっと雰囲気出るように変えることはできる？」→ 選択「案→動画→全部」)。
担当: バトル部 ジンくん。

> **2026-12-05 19時半 ステップ2 済み**(社長「A」): 全場面へ広げて公開した(#8918)。環境音は場所ごとの層をすべて録音へ、曲は鳴らす所はそのままで中身だけ(発見 = Forgotten Tombs・推理 = Insistent・推理の -Another- = I swear I saw it・暖かい場面 C1-2/C12-1 = Snowfall)、効果音は足音・吹きこむ風・外の風を録音へ。推理の場面で名指しの行で曲を切る所(試しの案)は入れていない(今までどおり)。
**ステップ1 = この資料(案)と、3場面だけ入れた動画。** 社長が動画を見て OK なら、ステップ2で全場面へ広げて公開する。

- 3場面の変更は枝 `claude/xmas-novel-sound-try-1205` の下書き PR に置いた(まだ公開しない)。動画とこの資料だけ main へ入れる
- 素材は今日集めた保管庫(`tools/art-sources/se-library/opengameart/`・`music-library/opengameart/`)の **CC0 だけ**。CC-BY の物(例: `horror-hit`)は使わない
- 大きさをそろえてから入れる(作り方は道具 `tools/battle/xmas-novel-sound-make.js` に全部書いた。曲は -14 LUFS / -1 dBTP の倍率1つだけ・圧縮なし、効果音は今の事件簿の録音と同じくらい、環境音は -30 LUFS 前後)

## 守ったこと

| 決まり | どうしたか |
| --- | --- |
| ネタバレにしない | 曲は今と同じ所からだけ入れる(発見の曲は遺体が見える行 `3-1-4` から・推理の曲は語り出す行 `7-1-5a` から)。先の場面の曲・犯人やトリックを思わせる音(笑い声・特定の人の足音など)は足さない |
| 音量のつまみ(`mh_xmas_novel_volume_v1`)に従う | 曲は曲の口(bgmGain)、録音の環境音は環境音の口(nvAmbBus)、足した効果音は効果音の口(seBus)、柱時計は時計の口を通る。新しい口は作らない |
| 環境音は小さく・台詞の邪魔をしない | 録音の環境音は -30〜-31 LUFS(効果音の録音より 10 dB 以上小さい)。台詞の高さ(声の帯)を隠さない暖炉・風を選んだ |
| 重ねる音は同時に3つまで | 3場面とも「曲・環境音・1回の効果音」か「環境音・柱時計・効果音」まで。柱時計が鳴る間は暖炉を半分の大きさにした(`hallWarmClock`) |
| CC0 だけ・形をそろえてから | 下の「使った素材」。44.1kHz・128kbps ステレオ mp3、タグを落とした |

## ステップ1で入れた3場面(動画)

動画: `video/`(縦 390・各 50〜60 秒・頭 1.5 秒に場面名)。音量のつまみは初期値(全部 100)。
撮り方: 道具 `tools/battle/xmas-novel-sound-video.js` が本物の事件簿をその場面から開いて読み進め、ページの中で鳴った音をそのまま録って、動画と同じ時刻に ffmpeg で重ねた(黒いサンタの動画と同じ白い四角で時計を合わせる)。各動画の横の `*.log.json` は、行ごとの環境音の種類・曲・口ごとの大きさ(dB)。録音の環境音は -27〜-40 dB で、効果音・曲より小さい(台詞の邪魔をしない)。
撮るときは Tone.js(cdnjs)がこの環境から届かないので、npm の同じ版 `tone@14.8.49` を `TONE_JS=` で渡した(ゲームの作りは変えていない)。

| 動画 | 場面 | 今の音 | 入れた音 |
| --- | --- | --- | --- |
| `video/1-arrive-hall.mp4` | 屋敷に着く(第1章 C1-2 ホールのもみの木・`1-2-4c`〜`1-2-8h`) | 曲 Close To Your Heart -BGM- / 環境音 小さな暖炉(合成の雑音) | 曲 **Snowfall**(雪のワルツのピアノ)/ 環境音 **暖炉の録音**(柱時計の話の間は振り子の録音と重ねる)/ 荷物を2階へ = **木の階段を上がる足音** / 羽目板のすき間風 = **細い笛のような風** |
| `video/2-found.mp4` | 事件の発覚(第3章 C3-1 雪の上の影・`3-1-2`〜`3-1-7b`) | 曲 無音 → 遺体の行から 鋼鉄の亡霊 / 環境音 静かな雪原の風(合成) | 環境音 **静かな風の録音** / 裏口が開く = **扉のきしみ** / 倒れた影の行 = 暗転の間に **ゆっくりの心臓の音**(今の不穏な一音の代わり)/ 遺体の行から曲 **Forgotten Tombs**(暗く静かな響き)/ 雪を踏みしめる = **雪の足音** |
| `video/3-deduce.mp4` | 推理(第7章 C7-1 名探偵の推理・`7-1-2`〜`7-1-9a`・あつ派) | 曲 無音 → 語り出す行から 呪われた騎士の時計仕掛け / 環境音 小さな暖炉(合成)・振り子 | 環境音 **暖炉の録音**(振り子の録音と重ねる)/ 語り出す行から曲 **Insistent**(張りつめた低い反復)/ 名指しの行(`7-1-13a`)で曲を切り、暖炉の音だけ残す(この切る所は動画の60秒より先なので映っていない) |

### 社長に選んでほしいこと

1. この3場面の音の方向(録音の環境音・曲の入れ替え)で全場面へ広げてよいか
2. 曲の入れ替えは「暖かい場面 = Snowfall」「発見 = Forgotten Tombs」「推理 = Insistent」でよいか(今の曲のままにする場面があれば)

## 使った素材(すべて CC0。元のページは各 index.json)

| 作った物(monster-hero/audio/) | 元の素材 | 作者 | 大きさ | 使う所 |
| --- | --- | --- | --- | --- |
| `bgm-nv-snowfall.mp3` | `music-library/opengameart/snowfall/Snowfall_(Looped_ver.)_0.ogg` | kistol | -14.8 LUFS / 49.5 秒 | 暖かい場面の曲 |
| `bgm-nv-forgotten-tombs.mp3` | `music-library/opengameart/forgoten-tomb-ambience/Forgoten_tombs_1.mp3` | halafi | -22.3 LUFS(真のピークで頭打ち)/ 214 秒 | 発見の曲 |
| `bgm-nv-insistent.mp3` | `music-library/opengameart/insistent-background-loop/Insistent.ogg` | yd | -15.4 LUFS / 129 秒 | 推理の曲 |
| `nv-amb-fire.mp3` | `se-library/opengameart/fireplace-sound-loop/fire.ogg` | pagdev | -30.4 LUFS / 26.8 秒の輪 | 暖炉の環境音 |
| `nv-amb-wind-soft.mp3` | `se-library/opengameart/wind1/wind1.ogg` | lukerustltd | -31.5 LUFS / 57 秒の輪 | 静かな雪原の風 |
| `se-xmas-steps-wood-stairs.mp3` | `se-library/opengameart/100-cc0-sfx-2/sfx100v2_footstep_wood_01〜04.ogg` | rubberduck | ピーク -1.5 dBTP / 3.1 秒 | 木の階段を上がる足音 |
| `se-xmas-steps-snow.mp3` | `se-library/opengameart/different-steps-on-wood-stone-leaves-gravel-and-mud/gravel.ogg` | tinyworlds | ピーク -1.2 dBTP / 2.7 秒 | 雪を踏みしめる足音(砂利の高い所を落とした) |
| `se-xmas-wind-whistle.mp3` | `se-library/opengameart/short-wind-sound/short_wind_sound.ogg` | remaxim | -25.4 LUFS / 4.3 秒 | すき間風の細い笛 |
| `se-xmas-heartbeat-slow.mp3` | `se-library/opengameart/heartbeat-sounds/heartbeat_slow_reverb.ogg` | bart | -20.4 LUFS / 3.3 秒 | 倒れた影を見つけた時の心臓 |
| (今のまま)`se-xmas-door-creak.mp3` | 前からある録音 | — | — | 裏口が開く |

## 場所ごとの環境音の案(全場面に広げるときの決め方)

いまの環境音は、背景の名前から場所を決めて合成の雑音を重ねている(`79-screen-xmas-novel.jsx` の `xmasNovelAmbientOf`・`14-audio.jsx` の `nvAmbient`)。
広げるときは、この決め方はそのままにして、**層の中身を録音へ替える**(`rec:` の層。場所 → 層の表 `NV_AMB_LAYERS` を書き替えるだけで、場面ごとに書かなくてよい)。
きしみ・床鳴り・雪崩のように「ときどき1回」鳴る合成の音は、録音に良い物が無いので今のまま残す。

| 今の場所の種類 | 場面の数 | 今の中身(合成) | 案(録音・パスは `tools/art-sources/se-library/opengameart/` から) |
| --- | ---: | --- | --- |
| `snowCalm` | 20 | 静かな雪原の風 | 静かな風 `wind1/wind1.ogg`(済) |
| `wind` | 6 | 外の風・低い風の胴・遠くの雪崩 | 風 `wind1/wind3.ogg` + 雪崩は合成のまま |
| `blizzard` | 25 | 吹雪・低い風の胴・遠くの雪崩 | 強い風 `wind1/wind4.ogg` + 窓を打つ風 `random-sfx/Hollow_Wind.ogg` |
| `hall` | 112 | 小さな暖炉 | 暖炉 `fireplace-sound-loop/fire.ogg`(済) |
| `hallNight` | 84 | 壁越しの吹雪・屋根のきしみ | 壁越しの風(`wind1/wind2.ogg` の高い所を落とす)+ 暖炉の残り火(ごく小さく)+ きしみは合成のまま |
| `hearth` | 3 | 暖炉 | 暖炉の録音を中くらいで(済の素材) |
| `room` | 35 | 部屋のすきま風 | すきま風 `wind1/wind5.ogg` を細い帯に |
| `roomNight` | 22 | すきま風・壁越しの吹雪・きしみ | 壁越しの風の録音 + きしみは合成のまま |
| `attic` | 15 | 屋根の風・梁のきしみ | うつろな風 `random-sfx/Hollow_Wind.ogg` + きしみは合成のまま |
| `passage` | 22 | 壁の中の唸り・水滴 | 狭い所の唸り `loopable-dungeon-ambience/dungeon_ambient_1_0.ogg` + 水滴 `dripping-water-loop/atmosbasement.mp3_.ogg` |
| `kitchen` | 25 | すきま風・水滴 | 鍋が小さく煮える `30-cc0-sfx-loops/water_boiling.ogg` + すきま風 |
| `corridor` | 13 | すきま風・床鳴り | すきま風の録音 + 床鳴りは合成のまま |
| `corridorNight` | 28 | すきま風・壁越しの吹雪・床鳴り | 壁越しの風の録音 + 床鳴りは合成のまま |
| `none` | 67 | なし(外側・助手たちの前・結末の札) | なし(今のまま) |

柱時計(時計の口)は前の作り直し(r1129・r1130)で録音の振り子にしてあるので、そのまま使う。鳴らす所(時計に意味がある行の前後だけ)も変えない。

## 曲の案(鳴らす所は今のまま・中身だけ)

2026-11-29 社長「BGMを多く使いすぎてる」の決めどおり、曲は「ここぞ」の場面だけ(`XMAS_NOVEL_BGM_CUE`)。**鳴らす場面・行は増やさない。** 声の入った曲は使わない(`breves-dies-hominis` は声入りなので外す)。

| 場面の種類 | 今の曲 | 案(`tools/art-sources/music-library/opengameart/` から) | ネタバレの心配 |
| --- | --- | --- | --- |
| ペンションの暖かい場面(着いて人と会う・過去編の頭) | Close To Your Heart -BGM- | `snowfall/Snowfall_(Looped_ver.)_0.ogg`(済) | なし |
| 事件の発見(遺体が見える行から) | 鋼鉄の亡霊 | `forgoten-tomb-ambience/Forgoten_tombs_1.mp3`(済) | 遺体の行より前に鳴らさない |
| 推理(語り出す行から・手が挙がる) | 呪われた騎士の時計仕掛け | `insistent-background-loop/Insistent.ogg`(済) | 偽りの解決と本当の推理で同じ曲(どちらか分からないように) |
| 推理(閉じこもりの朝など -Another-) | 時計仕掛け -Another- | `i-swear-i-saw-it-background-track/IswearIsawit_0.ogg` | 同上 |
| 悲しい真相・遅すぎた真相 | 静かなピアノ | `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)。今のピアノのままでもよい | 真相の場面にだけ |
| ほっとする所・抱きとめる所 | Close To Your Heart -BGM- | 今のまま(物語の主題なので) | — |
| 結末・ゲームオーバー | 今の曲 | 今のまま | — |

## 効果音の案

台本の印(物音・衝撃など)は文から音を選び直す仕組み(`XMAS_NOVEL_SE_SEQ`・`XMAS_NOVEL_SE_ROW`)がある。広げるときは、合成で薄く聞こえる物を録音に替える。

| 文の中身 | 今 | 案(`tools/art-sources/se-library/opengameart/` から) |
| --- | --- | --- |
| 扉が開く・閉まる | 録音(door-close など)と合成 | 今の録音 + `100-cc0-sfx-2/sfx100v2_door_01〜05.ogg` で種類を増やす |
| 木の床・階段の足音 | 合成 `stepWood` | `100-cc0-sfx-2/sfx100v2_footstep_wood_01〜04.ogg`(済: 階段を上がる6歩) |
| 雪を踏む足音 | 合成 `stepSnow` | `different-steps-on-wood-stone-leaves-gravel-and-mud/gravel.ogg` を丸めた物(済) |
| 心臓の音 | 合成 `heartbeat` | `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg`(済: ゆっくり2打) |
| すき間風・窓を打つ風 | 合成 `gust`・`windGlass` | `short-wind-sound/short_wind_sound.ogg`(済: 細い笛)・`wind/Wind3.ogg` |
| ガラス・物が割れる | 録音(glass-break) | 今のまま |
| 鐘・柱時計が打つ・振り子・オルゴール・笑い声 | 録音・物語の音 | **今のまま**(話の手がかりになっている音なので変えない) |

## 場面ごとの一覧(本編 C0〜C12 と分かれ道)

「今」は main の作り(2026-12-05)。★はステップ1で入れた場面。ほかの場面(結末・外側・視点の編など 332 場面)も同じ「場所 → 層」の決め方で替わる(場面ごとの書き足しは要らない)。

| 場面 | 場所(背景) | 今の環境音 | 今の曲 | 今の効果音の印 | 案: 環境音 | 案: 曲 | 案: 効果音 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C0-1 雪の招待状 | monhero_plaza(画面のわくの中) | なし | プロフィールテーマ | — | なし(外側・助手たちの前は今のまま) | (序章・外側は今のまま) | — |
| C0-2 出発の朝 | monhero_town(画面のわくの中) | なし | プロフィールテーマ | tick | なし(外側・助手たちの前は今のまま) | (序章・外側は今のまま) | 振り子は今の録音のまま |
| C1-1 雪の山道 | 雪の山道 | 静かな雪原の風(合成) | 無音 | tap | 静かな風の録音 `wind1/wind1.ogg`(済: nv-amb-wind-soft) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| ★ステップ1で入れた C1-2 ホールのもみの木 | ペンションのホール | 小さな暖炉(合成) | Close To Your Heart -BGM- | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | — |
| C1-3 招かれざる客 | ペンションのホール | 小さな暖炉(合成) | 無音 | impact | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C1-4 言い伝えと柱時計 | ペンションのホール | 小さな暖炉(合成) | 無音 | bell | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C1-5 夕ごはん | 食堂 | 暖炉(合成) | 無音 | — | 暖炉の録音(中くらい) | 無音のまま(環境音と効果音で) | — |
| C1-6 最初の夜 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C1-M 幕間 眠る客 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | tick・tap | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C2-1 消えた楽譜 | 2階の廊下 | すきま風+床鳴り(合成) | 無音 | impact | すきま風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C2-L 赤い字の手紙 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tap・letter・tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`)<br>振り子は今の録音のまま |
| C2-M 幕間 鍵をかけた部屋 | 黒羽の部屋(夜) | 外の風+低い風の胴+遠くの雪崩(合成) | 無音 | tap | 風の録音 `wind1/wind3.ogg` + 合成の雪崩はそのまま | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C2-2 夜の台所 | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C2-3 十二の鐘 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick・bell・impact・tap | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま<br>鐘は今の録音のまま<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C2-4 どこへ | 黒羽の部屋(夜) | すきま風+壁越しの吹雪+きしみ(合成) | 無音 | — | 壁越しの風の録音 + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C2-5 吹雪の向こう | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 | impact・tap・tick | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`)<br>振り子は今の録音のまま |
| ★ステップ1で入れた C3-1 雪の上の影 | 朝の雪原 | 静かな雪原の風(合成) | 無音 → 鋼鉄の亡霊 | — | 静かな風の録音 `wind1/wind1.ogg`(済: nv-amb-wind-soft) | 発見の行から `forgoten-tomb-ambience/Forgoten_tombs_1.mp3`(暗く静かな響き・済: nv_forgotten_tombs) | — |
| C3-2 足あと | 朝の雪原 | 静かな雪原の風(合成) | 無音 | — | 静かな風の録音 `wind1/wind1.ogg`(済: nv-amb-wind-soft) | 無音のまま(環境音と効果音で) | — |
| C3-3 閉ざされた山 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C3-4 緑の毛くず | 裏口 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C3-5 窓辺の白瀬 | 夜の食堂 | すきま風+壁越しの吹雪+きしみ(合成) | 無音 | — | 壁越しの風の録音 + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C3-M 幕間 古い鍵 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | — | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C4-1 開かずの部屋 | 開かずの部屋 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C4-2 オルゴール | 開かずの部屋 | すきま風(合成) | 無音 | music | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | オルゴールは今のまま(物語の音なので変えない) |
| C4-3 12年前の帳面 | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C4-Z1 帳面とオルゴールの夜 | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C4-Z2 帳面と祖父のかんぬき | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C4-4 ねじ巻きの夜 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | music | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | オルゴールは今のまま(物語の音なので変えない) |
| C4-5 眠れない夜 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | — | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | — |
| C4-M 幕間 書きかけの手紙 | 白瀬の部屋(ろうそく) | すきま風+壁越しの吹雪+きしみ(合成) | 無音 | bell | 壁越しの風の録音 + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C5-1 言いかけた言葉 | 書斎 | すきま風(合成) | 無音 | bell | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C5-2 鏡の中の影 | 鏡の廊下 | すきま風+床鳴り(合成) | 無音 | tap | すきま風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C5-3 白瀬が消える | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C5-4 鏡の向こう | 鏡の廊下(ろうそく) | すきま風+吹雪+床鳴り(合成) | 無音 | tick・tap | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C5-5 壁の中 | 鏡の廊下 | すきま風+床鳴り(合成) | 無音 | — | すきま風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C5-M 幕間 手をつけないクッキー | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C6-1 音の軽い板 | ホールの暖炉わき | 暖炉(合成) | 無音 | — | 暖炉の録音(中くらい) | 無音のまま(環境音と効果音で) | — |
| C6-Z こっそり開けたかばん | ドラの部屋 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C6-2 かばんの中 | ドラの部屋 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C6-3 止まった針 | 食堂 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C6-4 うしろの人 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C6-5 はしごの下 | 壁の中の通り道 | 壁の中の唸り+水滴(合成) | 無音 | tap | `loopable-dungeon-ambience/dungeon_ambient_1_0.ogg` + `dripping-water-loop/atmosbasement.mp3_.ogg` | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C6-6 銀の音符 | 壁の中の通り道 | 壁の中の唸り+水滴(合成) | 無音 | — | `loopable-dungeon-ambience/dungeon_ambient_1_0.ogg` + `dripping-water-loop/atmosbasement.mp3_.ogg` | 無音のまま(環境音と効果音で) | — |
| C6-7 吹雪の夜 | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 | tap | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C6-8 崖の上 | 朝の雪原(崖) | 静かな雪原の風(合成) | 無音 | — | 静かな風の録音 `wind1/wind1.ogg`(済: nv-amb-wind-soft) | 無音のまま(環境音と効果音で) | — |
| C6-9 鳴りやまないオルゴール | きゅうこの部屋 | すきま風(合成) | 無音 | music | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | オルゴールは今のまま(物語の音なので変えない) |
| C6-M 幕間 帳面の名前 | ペンションのホール(柱時計) | 小さな暖炉(合成) | 無音 | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| ★ステップ1で入れた C7-1 名探偵の推理 | ペンションのホール | 小さな暖炉(合成) | 無音 → 呪われた騎士の時計仕掛け | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 推理を語り出す行から `insistent-background-loop/Insistent.ogg`(張りつめた低い反復・済: nv_insistent) | 振り子は今の録音のまま |
| C7-2 1回目の推理 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-A 偽りの解決 | ペンションのホール | 小さな暖炉(合成) | 静かなピアノ | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C7-B やっぱり違うかも | ペンションのホール | 小さな暖炉(合成) | 無音 | tap・music | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`)<br>オルゴールは今のまま(物語の音なので変えない) |
| C7-P1 出ていく足音 | ペンションのホール | 小さな暖炉(合成) | 無音 | bell | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C7-P2 火の番 | ペンションのホール | 小さな暖炉(合成) | 無音 | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C7-P3 死者の名前 | ペンションのホール | 小さな暖炉(合成) | 無音 | bell・tap | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C7-4a 探偵の帽子 | ペンションのホール | 小さな暖炉(合成) | 静かなピアノ | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C7-4b 証明の通り道 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-5a 閉じたノートパソコン | ペンションのホール | 小さな暖炉(合成) | 静かなピアノ | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C7-5b 証明の記録 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-W 奥の手 | ペンションのホール | 小さな暖炉(合成) | 無音 | tap | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C7-Q1 疑われた助手 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-R1 編み棒の音 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | tap | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C7-Q2 白紙のページ | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-R2 書かれなかった夜 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | bell | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C7-Q3 襲われた人 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-R3 叩かれる扉 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | F.knock-heavy-1 | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C7-Q4 宿の主 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C7-R4 鍵の束 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C7-K すれちがう推理 | ペンションのホール | 小さな暖炉(合成) | 呪われた騎士の時計仕掛け | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 推理を語り出す行から `insistent-background-loop/Insistent.ogg`(張りつめた低い反復・済: nv_insistent) | — |
| C7-K1 呼ぶ声 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | — | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C8-1 ひとつずつ | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-Z 屋根裏(ドラの声) | 屋根裏 | 屋根の風+梁のきしみ(合成) | 無音 | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C8-2 屋根裏 | 屋根裏 | 屋根の風+梁のきしみ(合成) | 無音 | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C8-R 最後の反論 | 屋根裏 | 屋根の風+梁のきしみ(合成) | 無音 | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C8-3 12年前の聖夜 | 屋根裏 | 屋根の風+梁のきしみ(合成) | 静かなピアノ | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C8-4 鐘までの一時間 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C9-1 0時 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | bell | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C9-2 子守歌 | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 → Close To Your Heart -BGM- | music | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | オルゴールは今のまま(物語の音なので変えない) |
| C9-3 夜明けまで | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C10-1 冷たい部屋 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | L.heartbeat・Q.assault | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg` |
| C10-2 屋根裏の声 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | L.heartbeat・tap | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg`<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C10-3 見回りのランタン | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tap・L.heartbeat・Q.assault | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`)<br>心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg` |
| C10-4 冷めたスープ | ペンションのホール | 小さな暖炉(合成) | 無音 | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C10-Q2 眠らない夜 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | — | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | — |
| C10-Q1 閉じこもりの夜 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | Q.assault | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C11-K 二度目の推理(閉じこもりの朝) | ペンションのホール | 小さな暖炉(合成) | 無音 → 時計仕掛け -Another- | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | `i-swear-i-saw-it-background-track/IswearIsawit_0.ogg`(暗い謎の曲) | — |
| C11-KN 壁の中の2人 | 壁の中の通り道 | 壁の中の唸り+水滴(合成) | 無音 | — | `loopable-dungeon-ambience/dungeon_ambient_1_0.ogg` + `dripping-water-loop/atmosbasement.mp3_.ogg` | 無音のまま(環境音と効果音で) | — |
| C11-KA 消えた人の名前 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C11-KB 鍵をかけた4人 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C11-1 今度こそ | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C11-N 遅すぎた真相 | 屋根裏 | 屋根の風+梁のきしみ(合成) | 静かなピアノ | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C11-A 偽りの解決(2回目) | ペンションのホール | 小さな暖炉(合成) | 静かなピアノ | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C11-B 閉じこめた夜 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C2-X 暗い台所 | 夜の台所(ろうそく) | すきま風+水滴(合成) | 無音 | L.stepWood・L.heartbeat・Q.assault・Q.fadeAway | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | 足音は録音(木 `footstep_wood_0*`・雪は `gravel.ogg` を丸めた物)<br>心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg` |
| C5-X 書斎の写真 | 書斎 | すきま風(合成) | 無音 | tap・L.pageTurn | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C5-5x 書斎へ | 鏡の廊下 | すきま風+床鳴り(合成) | 無音 | — | すきま風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C6-X 吹雪の裏口 | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 | L.stepSnow・Q.assault・S.lock・F.knock-heavy-1・L.heartbeat・impact | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | 無音のまま(環境音と効果音で) | 足音は録音(木 `footstep_wood_0*`・雪は `gravel.ogg` を丸めた物)<br>心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg`<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C2-Y 灯りを消した部屋 | 2階の廊下 | すきま風+床鳴り(合成) | 無音 | tick・Q.assault・F.fall-heavy・Q.fadeAway・bell | すきま風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま<br>鐘は今の録音のまま |
| C2-2x 裏の階段へ | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | — | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | — |
| C10-X はしごの上 | 壁の中の通り道 | 壁の中の唸り+水滴(合成) | 無音 | L.heartbeat・F.fall-heavy・Q.fadeAway | `loopable-dungeon-ambience/dungeon_ambient_1_0.ogg` + `dripping-water-loop/atmosbasement.mp3_.ogg` | 無音のまま(環境音と効果音で) | 心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg` |
| C1-X 廊下の影 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | tick・L.heartbeat・Q.assault | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま<br>心臓は録音 `heartbeat-sounds/heartbeat_slow_reverb.ogg`・速い所は `heartbeat_fast_reverb.ogg` |
| C3-X 切れた線 | 裏口 | すきま風(合成) | 無音 | bell・F.scream-distant | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C3-D 鍵のかかった部屋 | ドラの部屋 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C4-X 子守歌 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | music・L.doorCreak・Q.assault・S.winding | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | オルゴールは今のまま(物語の音なので変えない) |
| C10-L 2つの灯り | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C11-L 誰も選ばない夜 | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | bell | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C9-X 振りほどかれた手 | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 | — | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | 無音のまま(環境音と効果音で) | — |
| C9-Y 吹雪に消えた声 | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 | — | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | 無音のまま(環境音と効果音で) | — |
| C1-O 推理はお休み | ペンションのホール | 小さな暖炉(合成) | 無音 | bell | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま |
| C7-V 助手の勘 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C1-O4 ゲーム機を置いて | ゲーム機をかこむ助手たち | なし | Close To Your Heart -BGM- | — | なし(外側・助手たちの前は今のまま) | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | — |
| C12-1 ホールの子守歌 | 12年前のペンションのホール | 小さな暖炉(合成) | Close To Your Heart -BGM- | music・clap | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | オルゴールは今のまま(物語の音なので変えない) |
| C12-2 熱 | 12年前の客室(ろうそく) | 外の風+低い風の胴+遠くの雪崩(合成) | 無音 | — | 風の録音 `wind1/wind3.ogg` + 合成の雪崩はそのまま | 無音のまま(環境音と効果音で) | — |
| C12-3 ふもとの薬屋 | 12年前の雪の山道(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 | impact | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | 無音のまま(環境音と効果音で) | 帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C12-4 早すぎた鐘 | 12年前の夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | bell・impact | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 鐘は今の録音のまま<br>帯の文に合わせて録音へ(扉 `100-cc0-sfx-2/sfx100v2_door_0*.ogg`・木の足音 `100-cc0-sfx-2/sfx100v2_footstep_wood_0*.ogg`・ガラス `100-cc0-sfx-2/sfx100v2_glass_0*.ogg`) |
| C12-5 窓の外の影 | 12年前の夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | — | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | — |
| C12-6 雪原の朝 | 12年前の朝の雪原 | 静かな雪原の風(合成) | 無音 | — | 静かな風の録音 `wind1/wind1.ogg`(済: nv-amb-wind-soft) | 無音のまま(環境音と効果音で) | — |
| C12-7 開けておく扉 | 12年前の裏口 | すきま風(合成) | 静かなピアノ | music | すきま風の録音(`wind1/wind5.ogg` を細く) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | オルゴールは今のまま(物語の音なので変えない) |
| C7-1e 後ろの席から | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-1e ピントの合う所 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-2e はしごの下から | 壁の中の通り道 | 壁の中の唸り+水滴(合成) | 無音 | — | `loopable-dungeon-ambience/dungeon_ambient_1_0.ogg` + `dripping-water-loop/atmosbasement.mp3_.ogg` | 無音のまま(環境音と効果音で) | — |
| C9-2e 窓に映る雪 | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 → Close To Your Heart -BGM- | music | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | オルゴールは今のまま(物語の音なので変えない) |
| C7-1k 名探偵の推理(きき) | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-1k ひとつずつ(きき) | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-2k 屋根裏(きき) | 屋根裏 | 屋根の風+梁のきしみ(合成) | 無音 | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C9-2k 子守歌(きき) | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 → Close To Your Heart -BGM- | music | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | オルゴールは今のまま(物語の音なので変えない) |
| C11-Nk 遅すぎた真相(きき) | 屋根裏 | 屋根の風+梁のきしみ(合成) | 静かなピアノ | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C7-1m ないしょの数 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-1m ないしょの糸 | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C8-2m 板の向こうの顔 | 屋根裏 | 屋根の風+梁のきしみ(合成) | 無音 | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C9-2m 顔を見せて | 夜の裏口(吹雪) | 吹雪+低い風の胴+遠くの雪崩(合成) | 無音 → Close To Your Heart -BGM- | music | 強い風の録音 `wind1/wind4.ogg` + 窓を打つ `random-sfx/Hollow_Wind.ogg` | ペンションの暖かい場面は `snowfall/Snowfall_(Looped_ver.)_0.ogg`(雪のワルツのピアノ・済: nv_snowfall)/ 結末は今のまま | オルゴールは今のまま(物語の音なので変えない) |
| C11-Nm 遅すぎたないしょ | 屋根裏 | 屋根の風+梁のきしみ(合成) | 静かなピアノ | — | `random-sfx/Hollow_Wind.ogg` + きしみ(合成のまま) | 悲しい真相は `vampires-piano/vampires_piano_1.ogg`(短調のピアノ)か今のまま。ほっとする所は `eye-of-the-storm/Eye_of_the_Storm.mp3` | — |
| C4-K 遅い夜 | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C4-KN まどろみの夜 | 客室(夜) | すきま風+壁越しの吹雪+きしみ(合成) | 無音 | — | 壁越しの風の録音 + きしみ(合成のまま) | 無音のまま(環境音と効果音で) | — |
| C6-K 部屋を出る前に | きゅうこの部屋 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C6-K1 預かったオルゴール | きゅうこの部屋 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C7-H 鐘を早めた手 | ペンションのホール | 小さな暖炉(合成) | melo_dullahan_steel_ghost_alt | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 今のまま | — |
| C7-H2 はしごの上の影 | ペンションのホール | 小さな暖炉(合成) | 無音 | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C7-HX 言い切れない | ペンションのホール | 小さな暖炉(合成) | 無音 | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C1-JM1 聞きこみ | 台所 | すきま風+水滴(合成) | 無音 | — | `30-cc0-sfx-loops/water_boiling.ogg`(鍋が小さく煮える)+ すきま風 | 無音のまま(環境音と効果音で) | — |
| C1-JM2 階段の下で | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C1-JK1 数えるノート | ペンションのホール | 小さな暖炉(合成) | 無音 | — | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | — |
| C1-JK2 柱時計の時刻 | ペンションのホール(柱時計) | 小さな暖炉(合成) | 無音 | tick | 暖炉の録音 `fireplace-sound-loop/fire.ogg`(済: nv-amb-fire) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C1-JE1 いちばんうしろの席 | 食堂 | すきま風(合成) | 無音 | — | すきま風の録音(`wind1/wind5.ogg` を細く) | 無音のまま(環境音と効果音で) | — |
| C1-JE2 窓に映るホール | 夜のホール | 壁越しの吹雪+屋根のきしみ(合成) | 無音 | tick | 壁越しの風(`wind1/wind2.ogg` をこもらせる)+ 暖炉の残り火(小) | 無音のまま(環境音と効果音で) | 振り子は今の録音のまま |
| C2-Mx ポケットの切れ端 | 2階の廊下(夜) | すきま風+吹雪+床鳴り(合成) | 無音 | — | 壁越しの風の録音 + 床鳴り(合成のまま) | 無音のまま(環境音と効果音で) | — |


# モンヒロ事件簿の音 → 音量のつまみの対応表

<!-- tools/novel/xmas-novel-sound-map-check.js --write が作る。手で直さない。見張り: node tools/novel/xmas-novel-sound-map-check.js -->

2026-11-29 社長「どの音がどれに対応してるかちゃんとしっかりやって」。事件簿の「音量」のつまみは 曲・効果音・環境音・時計 の4本。
事件簿で鳴る音は、どれも下のどれか1本だけに属する(ゲーム全体の音量は掛けない別枠。ゲーム側で音を切っている・0 のときは鳴らない)。

## つまみごとの数

| つまみ | 音の数 | 通る口 |
| --- | ---: | --- |
| 曲 | 2 | 曲の口(bgmGain・EDの曲は filmGain)× 曲の倍率 |
| 効果音 | 77 | 効果音の口(seBus・響きの reverb もここへ)× 効果音の倍率 |
| 環境音 | 12 | 環境音の口(nvAmbBus)× 環境音の倍率 |
| 時計 | 7 | 時計の口(nvClockBus)× 時計の倍率 |

分け方: ずっと鳴る場所の音 = 環境音 / 時計が刻む音(柱時計のチクタク・振り子・選ぶのを待つ間)= 時計 / それ以外の1回の音(扉・足音・鐘・柱時計が打つ・判・ページ送り・ボタン)= 効果音。


## 曲

| 種類 | 名前 | 中身 |
| --- | --- | --- |
| 曲 | `playBGM・fadeToBGM・fadeOutBGM・stopBGM` | 場面の曲(曲の口 bgmGain) |
| 曲 | `openFilmSong` | 歌つきのEDの曲(口は filmGain。大きさの決まりは曲の口と同じ・tools/audio/main-sound-map-check.js が見る) |

## 効果音

| 種類 | 名前 | 中身 |
| --- | --- | --- |
| 合成の効果音(fgSe) | `trainingDice` | (事件簿の中のボタンの音) |
| 合成の効果音(fgSe) | `trainingFail` |  |
| 合成の効果音(fgSe) | `nvTick` | 小さく短い金属の「カチッ」(鍵がかかる音などの1回の効果音・効果音の口)。選択肢を待つ間の柱時計は nvClockTick(時計の口) |
| 合成の効果音(fgSe) | `nvCreak` | 扉・床のきしみ「ギィ」(低いのこぎり波が、ゆっくり下がる) |
| 合成の効果音(fgSe) | `nvWind` | 吹雪の風「ゴォォ……」(こもった雑音がふくらんで消える・2.5秒) |
| 合成の効果音(fgSe) | `nvFire` | 暖炉の薪がはぜる「パチ……パチ」(小さな粒がまばらに) |
| 合成の効果音(fgSe) | `nvRustle` | 紙・封・布のこすれる「カサ」 |
| 合成の効果音(fgSe) | `nvGlass` | 窓ガラス・物の割れる「カシャ」(低めの金属の響き) |
| 合成の効果音(fgSe) | `nvDread` | 不穏な一音(低い2音の半音のぶつかりが、ゆっくり消える)。声・悲鳴・倒れた人が見つかった所 |
| 合成の効果音(fgSe) | `nvMusicBox` | オルゴールの子守歌(高い音を、小さく、ゆっくり下がる短調の4音) |
| 合成の効果音(fgSe) | `nvRun` |  |
| 合成の効果音(fgSe) | `nvGasp` |  |
| 素材庫の合成(L.) | `knock` | ノック「ドン、ドン！」(木の扉を拳で) |
| 素材庫の合成(L.) | `knockPound` | 扉を荒々しく叩く「ドン！……ドン！」 |
| 素材庫の合成(L.) | `knockGlass` | 窓ガラスを指で叩く「コン……コン」 |
| 素材庫の合成(L.) | `thudHeavy` | 重い物がぶつかる「ゴッ」 |
| 素材庫の合成(L.) | `slamHeavy` | 重く閉まる扉「バタン……ガチャ」 |
| 素材庫の合成(L.) | `stepWood` | 木の床の足音 |
| 素材庫の合成(L.) | `stepSnow` | 雪を踏む足音 |
| 素材庫の合成(L.) | `heartbeat` | 心臓の音「ドクン」 |
| 素材庫の合成(L.) | `heartbeatRace` | 速く強く打つ心臓「ドクドクドク」 |
| 素材庫の合成(L.) | `heartbeatFade` | 弱まっていく心臓「ドクン……ドクン…………」 |
| 素材庫の合成(L.) | `breath` | 息づかい |
| 素材庫の合成(L.) | `drone` | 低いうなり |
| 素材庫の合成(L.) | `wind` | 風「ヒュウゥ」 |
| 素材庫の合成(L.) | `keys` | 鍵束「チャリ」 |
| 素材庫の合成(L.) | `lockTurn` | 鍵を回す「カチャ……ガチャン」 |
| 素材庫の合成(L.) | `typewriter` | タイプライター「カタカタ……チーン」 |
| 素材庫の合成(L.) | `stamp` | 判子を押す「ポン」 |
| 素材庫の合成(L.) | `pageTurn` | ページをめくる「パラッ」 |
| 素材庫の合成(L.) | `decide` | 決定「ピコン」 |
| 素材庫の合成(L.) | `cancel` | 取り消し「ポゥ」 |
| 素材庫の合成(L.) | `unlock` | 解放「キラララン」 |
| 素材庫の合成(L.) | `loveSoft` | 恋の場面のやわらかな和音 |
| 素材庫の合成(L.) | `bellToll` | 鐘「ゴォーン」(合成版) |
| 素材庫の合成(L.) | `doorCreak` | 扉のきしみ「ギィィ」 |
| 素材庫の合成(L.) | `clockChime` | 柱時計の鐘「ゴォーン……」(低く長く不気味に) |
| 素材庫の合成(L.) | `clockWind` | 柱時計のねじを巻く「ジリ……ジリ……」 |
| 素材庫の合成(L.) | `assault` | 襲う一打「ガッ……ゴッ」 |
| 素材庫の合成(L.) | `struggle` | もみ合い「ザッ、ドン、ハッ……」 |
| 素材庫の合成(L.) | `ringing` | 耳鳴り「キーーン」(小さく) |
| 素材庫の合成(L.) | `fadeAway` | 意識が遠のく「……ゥゥゥ」 |
| 素材庫の合成(L.) | `lastBreath` | 最後の弱い息「……は……ぁ」 |
| 素材庫の合成(L.) | `fallFloor` | 木の床に倒れる「ドサッ……ゴトッ」 |
| 素材庫の合成(L.) | `fallSnow` | 雪に倒れる「ザフッ」 |
| 素材庫の合成(L.) | `fallStairs` | 階段を落ちる「ドッ、ゴッ、ドドッ……ドサッ」 |
| 素材庫の合成(L.) | `musicBox` | オルゴールの子守歌「ポロン……」 |
| 音のファイル(F.) | `se-xmas-bell-toll-omen-x3` |  |
| 音のファイル(F.) | `se-xmas-bell-toll-omen` |  |
| 音のファイル(F.) | `se-xmas-clock-strike` |  |
| 音のファイル(F.) | `se-xmas-door-close-2` |  |
| 音のファイル(F.) | `se-xmas-door-close` |  |
| 音のファイル(F.) | `se-xmas-door-creak` |  |
| 音のファイル(F.) | `se-xmas-door-slam-far` |  |
| 音のファイル(F.) | `se-xmas-fall-heavy` |  |
| 音のファイル(F.) | `se-xmas-glass-break` |  |
| 音のファイル(F.) | `se-xmas-glass-shatter` |  |
| 音のファイル(F.) | `se-xmas-gust` |  |
| 音のファイル(F.) | `se-xmas-heartbeat-slow` |  |
| 音のファイル(F.) | `se-xmas-knock-heavy-1` |  |
| 音のファイル(F.) | `se-xmas-knock-heavy-2` |  |
| 音のファイル(F.) | `se-xmas-knock-wood-1` |  |
| 音のファイル(F.) | `se-xmas-knock-wood-2` |  |
| 音のファイル(F.) | `se-xmas-knock-wood-3` |  |
| 音のファイル(F.) | `se-xmas-love-afterglow` |  |
| 音のファイル(F.) | `se-xmas-love-shimmer` |  |
| 音のファイル(F.) | `se-xmas-memory-in` |  |
| 音のファイル(F.) | `se-xmas-novel-laugh` |  |
| 音のファイル(F.) | `se-xmas-scream-distant` |  |
| 音のファイル(F.) | `se-xmas-steps-snow` |  |
| 音のファイル(F.) | `se-xmas-steps-wood-stairs` |  |
| 音のファイル(F.) | `se-xmas-steps-wood` |  |
| 音のファイル(F.) | `se-xmas-swell-reverse` |  |
| 音のファイル(F.) | `se-xmas-wail-ghost` |  |
| 音のファイル(F.) | `se-xmas-wind-gust-long` |  |
| 音のファイル(F.) | `se-xmas-wind-whistle` |  |
| 音のファイル | `se-xmas-novel-laugh.mp3` | 笑い声 |

## 環境音

| 種類 | 名前 | 中身 |
| --- | --- | --- |
| 環境音の層(nvAmbient) | `wind` | 外の風 |
| 環境音の層(nvAmbient) | `blizzard` | 吹雪 |
| 環境音の層(nvAmbient) | `room` | 部屋のすきま風 |
| 環境音の層(nvAmbient) | `storm` | 窓を打つ嵐 |
| 環境音の層(nvAmbient) | `hollow` | 壁の中の空気の唸り |
| 環境音の層(nvAmbient) | `fire` | 暖炉の薪 |
| 環境音の層(nvAmbient) | `creak` | 古い木のきしみ |
| 環境音の層(nvAmbient) | `drip` | 水滴 |
| 環境音の層(nvAmbient) | `gale` | 低い風の胴 |
| 環境音の層(nvAmbient) | `avalanche` | 遠くの雪崩 |
| 環境音の層(nvAmbient) | `roof` | 屋根のきしみ |
| 環境音の層(nvAmbient) | `floor` | 廊下の床鳴り |

## 時計

| 種類 | 名前 | 中身 |
| --- | --- | --- |
| 合成の効果音(fgSe) | `nvClockTick` | 選択肢を待つ間のチク・タク(nvTick と同じ音で、事件簿の「時計の音」の音量の口を通る・r1126-116) |
| 素材庫の合成(L.) | `pendulum` | 振り子時計「チク・タク」 |
| 素材庫の合成(L.) | `clockHeavy` | 重い振り子の柱時計「コッ……コッ……」 |
| 振り子の録音(xmasNovelClockPlay) | `se-xmas-clock-tick` | 柱時計の「コッ」 |
| 振り子の録音(xmasNovelClockPlay) | `se-xmas-clock-tock` | 柱時計の「タッ」 |
| 振り子の重ね(xmasNovelClockPlay) | `clockHeavy・clockWind` | 録音の下の胴鳴りと、ときどきの歯車のきしみ(素材庫の合成を時計の口で) |
| 環境音の層(nvAmbient) | `clock` | 柱時計のチク・タク(時計に意味がある場面の環境音 …Clock だけ) |

# モンヒロバトルの演出と音の一新 — 案(ステップ1)

- 台帳: r1205-056(社長 2026-12-05 17時55分「モンバトとかモンサクのバトルとかも一新したいね」→ 選択「素材後に案→動画」)
- 担当: バトル部 ジンくん / 作った日: 2026-12-05
- 今回はモンヒロバトルだけ(モンサクのバトルは後)。**よく見る技5つを実際に作って動画にした。ゲームへの公開はまだ**(下書きの PR に置いてある)
- 社長が動画で OK を出したら、ステップ2で「属性ごと」に広げて公開する

## 動画(縦 390 幅・mp4)

| 見るもの | 一新した版(音入り) | いまの版(比べる用・音なし) |
| --- | --- | --- |
| 5つ続けて(技名の字幕 → 同じ技を2回) | [video/all.mp4](video/all.mp4) | [video/before-all.mp4](video/before-all.mp4) |
| ① ハム「ワンツー」(打撃) | [video/1-ham-punch.mp4](video/1-ham-punch.mp4) | [video/before-1-ham-punch.mp4](video/before-1-ham-punch.mp4) |
| ② ミタラシの炎 | [video/2-mitarashi-fire.mp4](video/2-mitarashi-fire.mp4) | [video/before-2-mitarashi-fire.mp4](video/before-2-mitarashi-fire.mp4) |
| ③ ザンの連撃(斬撃) | [video/3-zan-slash.mp4](video/3-zan-slash.mp4) | [video/before-3-zan-slash.mp4](video/before-3-zan-slash.mp4) |
| ④ ピクシー「なげキッス」(魔法) | [video/4-pixie-kiss.mp4](video/4-pixie-kiss.mp4) | [video/before-4-pixie-kiss.mp4](video/before-4-pixie-kiss.mp4) |
| ⑤ ライガーの必殺技「雷撃」(溜め → 放つ) | [video/5-liger-thunder.mp4](video/5-liger-thunder.mp4) | [video/before-5-liger-thunder.mp4](video/before-5-liger-thunder.mp4) |

- 撮り方: 敵の丸枠と味方の枠3つを並べた台の上で、**ゲームの本物の部品**(種族の動き・技ごとの動き・必殺技の帯・新しい絵の層)を本番と同じ順と待ち時間で動かした。数字の吹き出し・画面の揺れは入れていない
- 音: 効果音の音量 100(素材そのままの大きさ)・BGM なし。いまの版の音は Tone の合成音で録れないので、いまの版は音なし
- 撮り直し: `node tools/battle/battle-fx-renew-video.js`(いまの版は `--before`)。道具とゲームの変更は下書きの PR #8921(枝 `claude/battle-fx-renew`)にある

## いまの姿(調べた結果)

| 場面 | いまの絵 | いまの音 | 気になる点 |
| --- | --- | --- | --- |
| 通常攻撃(初期の10種族) | 種族ごとの動き(ハム=ワンツー・ミタラシ=炎のビーム・ピクシー=魔法弾など)。当たると**どの種族も同じ「白→色の光の玉+輪」**(`.thm-atk__core` / `__ring`) | **全員同じ合成音1つ**(`Audio_.se.attack`・ドンという太鼓)。会心は和音の合成音 | 当たる瞬間がどの技も同じに見える・同じに聞こえる |
| 通常攻撃(技ごとの動きがある技) | 技ごとの動き(`SkillFxMotion`)。敵に重ねる絵(雷・爆発・斬撃・拳・柱など)と小片(星・火花・ハート)を**全種族で使い回す** | 同じ合成音1つ | 例: ライガーの雷・ピクシーのサンダー・パンドラの雷が同じ雷の絵 |
| ザン・エイキの連撃 | 水色(桜色)の光の筋を3〜4本 | 合成の「シュッ」1回 | 3回斬っているのに音は1回 |
| 必殺技(固有技) | 共通の溜め(下に沈む・金の輪)→ 技名の帯 → **画面全体に広がる白い閃光**(`.spm__flash`)+ 衝撃の輪2つ + 締めの線(`SpecialFinish`・ザン/剣士/ライガー/ハム…で同じ光の線)+ 地割れ(光の技) | 溜め=合成の上がる音、本番=会心の合成音 | 白い閃光で技の違いが消える(黒いサンタで社長が気にした点と同じ)。締めの光の線を多くの技で使い回し |
| 会心 | 「会心!!」の判と金の輪。豪華・標準では**画面全体が白く光る**(0.42・150ms) | 和音の合成音 | 白い光が多い |
| 敵を倒した | 敵が白く光って消える(`.mh-defeat-flash`)→「VICTORY!」 | 勝利のジングル(録音・`jingle-victory.mp3`) | 撃破の瞬間の音が無い(ジングルだけ) |
| 負けた・リタイア | 結果の画面へ移る | **音なし** | 負けた区切りが音で分からない |
| 画面の操作 | — | タップ=合成の「ピッ」・カードを出す=合成の2音・ガード=合成の金属音 | どれも同じ高さの電子音で、カードを出した手ごたえが弱い |

## 案(今の物 → 案・使う素材)

**決まり**: 技の性質に合う絵だけを使う(打撃=星・炎=炎・魔法=光の粒・斬撃=刃・雷=雷)/ 画面全体の白い光は出さない(敵のまわりだけ・技の色)/
使い回しの光の玉・輪・締めの線は、一新した技では隠して技ごとの絵に替える / 黒いサンタで使った絵(Aura38・Effect95・Effect51・Explosion03・回る三日月 Alternative_1・aura_test・spell_bluetop)は使わない。

### ステップ1で作った5つ(動画にあるもの)

| 技 | いま | 案(絵) | 案(音) |
| --- | --- | --- | --- |
| ① ハム「ワンツー」 | 共通の光の玉+輪 / 合成音 | 1発目に小さな、2発目に大きな**橙の星形のはじけ** `images/fx/battle/toon-star.webp` ← `fx-library/opengameart/lots-of-game-effects/ToonExplosion31.png` | 風切り → 軽い拳 → 重い拳 `se-bt-swing` ← `swishes-sound-pack/swish-3.wav`・`se-bt-jab` ← `thwack-sounds/thwack-03.wav`・`se-bt-punch` ← `thwack-sounds/thwack-06.wav` |
| ② ミタラシの炎 | 共通の光の玉+輪 / 合成音 | 敵の上で**渦を巻く炎** `flame-swirl.webp` ← `explosion-effects-and-more/Explosion21.png` | 吹く → 燃え上がる `se-bt-fire-cast` ← `80-cc0-rpg-sfx/spell_fire_07.ogg`・`se-bt-fire-hit` ← `80-cc0-rpg-sfx/spell_fire_01.ogg` |
| ③ ザンの連撃 | 光の筋3本 / 合成の「シュッ」1回 | **斜めの刃の跡**を3本(角度を変える) `slash-cyan.webp` ← `weapon-slash-effect/Alternative_2_25〜30.png` | 斬るたびに刃の音(3種) `se-bt-blade-1〜3` ← `80-cc0-rpg-sfx/blade_01〜03.ogg` |
| ④ ピクシー「なげキッス」 | 共通の光の玉+輪 / 合成音 | ハートが着いた所で**桃色の光の粒**がはじける `sparkle-pink.webp` ← `lots-of-game-effects/Effect36.png`(色を桃色へ) | 魔法陣が光る → はじける `se-bt-magic-cast` ← `magic-spell-sfx/magical_6.ogg`・`se-bt-magic-hit` ← `80-cc0-rpg-sfx/spell_01.ogg` |
| ⑤ ライガー「雷撃」(必殺技) | 金の輪の溜め → 白い閃光が画面全体 → 共通の雷の絵・衝撃の輪・締めの線 / 合成音 | 溜め: 足元から**金の電気が立ちのぼる** `spark-rise.webp` ← `explosion-effects-and-more/Effect47.png`(金に塗る)。当たり: **金の雷が2度はじける** `thunder-ball.webp` ← `2d-spell-effects/lighteningball_1_20_*.png`。白い閃光は敵のまわりの金の光(0.6)に弱め、使い回しの雷の絵・締めの線・衝撃の輪は隠す | 電気を溜める → 雷が落ちる `se-bt-elec-charge` ← `electricity-game-sound-pack/chargestart.ogg`・`se-bt-thunder` ← `electricity-game-sound-pack/hit.ogg` |

- 素材の置き場は `tools/art-sources/`。絵は1コマ 104〜120px の帯 6枚(計 約370KB)、音 12本(計 約190KB)。作り方: `node tools/battle/battle-fx-renew-assets.js`(CC0 でない素材を書くと止まる)
- 音量は黒いサンタの技の音と同じ決め(-18 LUFS・ピーク -1 dBTP。0.4 秒より短い音はピークだけ合わせる)

### 方針(窓口経由の社長の指示・2026-12-05)

- **物の絵を飛ばさず、エフェクトで技を感じさせる**(光の軌跡・速度線・衝撃波の輪・粒が集まる/弾ける・ヒットストップ・小さな画面の揺れ・属性ごとの色と動き)。
  ステップ1の5つはこの方向で作った: 使った絵は星形のはじけ・渦巻く炎・刃の跡・光の粒・雷の粒といった「エフェクト」だけで、物の絵は飛ばしていない。
  ヒットストップと画面の揺れは今の仕組み(当たりの間・揺れの設定)をそのまま使う
- **絵文字(Unicode の絵文字を大きく出す・飛ばす)は演出に使わない**。ステップ1の5つは絵文字を使っていない。いまの演出で使っている所は下の表のとおりで、ステップ2で替える

### 絵文字 → 替える物(いまの演出で絵文字を使っている所)

| 場所 | いま(絵文字) | 替える物の案 |
| --- | --- | --- |
| タクティクス・レイドの敵の技(`TACTICS_ENEMY_MOTION_SETS`・48か所) | 💥 🔥 ⚡ ❄ 💧 🌊 🌪 🌀 💨 ✨ 💗 💋 👻 💀 🦵 🔔 🛷 🔧 🎲 など、技ごとに絵文字を大きく出す・飛ばす | 属性ごとのエフェクトの絵に替える(爆発=`ToonExplosion31`・炎=`Explosion21`・雷=`thunder-ball`・氷=`light_glow`・水=`raindrops`・風=速度線(CSS)・闇=`smoke_black`・かわいい=`sparkle-pink`)。蹴り・拳は物を出さず、衝撃波の輪(CSS)+星形のはじけ |
| 覚醒ムーの「ドラゴンパンチ」の飛ぶ物(`71-screen-battle.jsx`) | 👊 | 光の軌跡(CSS の帯)+着いた所で衝撃波の輪 |
| カワズモーの掌(`data-kz-palm`) | ✋ ✋ | 掌の形の光(CSS)か、衝撃波の輪だけにする |
| ハムのカウンター(`HamCounterFx`) | 🥊(拳)・🐹(絵が無いときの顔) | 拳は光の軌跡と衝撃波の輪に。顔はハムの絵(今も絵があるときは絵) |
| ミーアの歌・音符の技・締めの飾り(`MIA_SONG_NOTES`・`.skfx-p--note`・`.fin-shape--note/heart/snow`) | ♪ ♬ ♫ ♩ ♥ ❄ | 文字の記号なので小さく残してもよいが、締めの飾りは粒が弾けるエフェクト(`sparkle-pink`・`light_glow`)へ |

### ステップ2で広げる案(OK が出たら)

技ごとの動き(`SkillFxMotion`)は、技の色が属性になっている(`c: 'fire' / 'ice' / 'thunder' / 'dark' / 'plant' / 'holy' / 'pink' …`)。**属性ごとに1つずつ当たりの絵と音を決めれば、全種族の技に一度に効く**(使い回しの雷・爆発の絵を、属性の絵に替える)。

| 属性(色) | 当たりの絵の案 | 当たりの音の案 |
| --- | --- | --- |
| 打撃(星・拳・蹴り) | ①の `toon-star` | ①の拳の音(強さで2種) |
| 炎(fire・red) | ②の `flame-swirl`、大技は `fire-wrath-magic-effect/Fire-Wrath__01〜25.png` の炎の輪 | ②の音、大技は `80-cc0-rpg-sfx/spell_fire_03.ogg` |
| 雷(thunder) | ⑤の `thunder-ball` | ⑤の `se-bt-thunder` |
| 魔法・かわいい(pink・psy・cosmic) | ④の `sparkle-pink`(色を属性で回す) | ④の音、`magic-spell-sfx/magical_1〜7.ogg` |
| 斬撃(wind・slash・claw) | ③の `slash-cyan`、爪は `weapon-slash-effect/Classic_13〜18.png`(金の弧の爪跡) | `80-cc0-rpg-sfx/blade_*`・`swishes-sound-pack/swish-*` |
| 闇(dark) | `2d-spell-effects/smoke_black_1_19_*.png`(黒い煙) | `80-cc0-rpg-sfx/spell_02.ogg` を低く |
| 氷(ice) | `5x-special-effects-2d/light_glow_*.png`(水色の光) | `75-cc0-breaking-falling-hit-sfx/bfh1_glass_hit_*.ogg` |
| 水(blue・sky) | `2d-spell-effects/raindrops_1_30_*.png` | `40-cc0-water-splash-slime-sfx/splash_*.ogg` |
| 草・ガス(plant・gas) | `5x-special-effects-2d/green_effect_*.png` | `40-cc0-water-splash-slime-sfx/slime_*.ogg` |
| 光(holy・gold・white) | `5x-special-effects-2d/light_glow_*.png`(金に塗る)。地割れの使い回しはやめる | `cure-magic/Cure1〜8` |

| 場面 | 案 |
| --- | --- |
| 必殺技の共通の部分 | 溜めの金の輪は残し、属性の色の「溜めの絵」を足下に足す(⑤の `spark-rise` を色違いで)。**白い閃光は全部の必殺技で敵のまわりの色の光に弱める**。締めの線(`SpecialFinish`)は属性の絵に置き換える |
| 会心 | 画面全体の白い光をやめ、敵のまわりの金の光にする。音は合成の和音のかわりに `85-short-music-jingles/jingles_HIT00.ogg`(短い決めの音)を拳の音に重ねる |
| 敵を倒した | 撃破の瞬間に `75-cc0-breaking-falling-hit-sfx/bfh1_breaking_01.ogg`(砕ける音)。白い光は敵の丸枠の中だけに。「VICTORY!」とジングルは今のまま |
| 負けた・リタイア | 結果の画面に入るときに短い音 `85-short-music-jingles/jingles_SAX02.ogg`(下がる音) |
| タップ | `interface-sounds/click_001.ogg` |
| カードを出す | `card-game-sounds/playcard.wav` |
| カードを選ぶ・戻す | `card-game-sounds/draw.wav` / `interface-sounds/back_001.ogg` |
| ガード | `10-impactshield-blocks/impact.2.ogg`(盾で受ける音) |

## ステップ2の進み具合(社長 2026-12-05 19時20分ごろ: 問い1〜4 すべて A)

| 仕事 | PR | 本番 |
| --- | --- | --- |
| 全部の必殺技の白い閃光を、敵のまわりの技の色の光に弱める | #8921 | **出ている**(更新履歴・ヘルプ済み) |
| よく見る技5つの絵と音 | #8921 | 公開の印 `BATTLE_FX_RENEW_PUBLIC_RELEASE`(切)の中 |
| 勝ち負けの演出(撃破のはじけと砕ける音・会心の金の光(会心の音は今のまま。揺れの守りの検査が見ている)・負けとリタイアの音)・操作音(カードを選ぶ・出す・ガード) | #8929 | 同じ印の中 |
| 敵の技の絵文字 → エフェクト(水しぶき `water-splash` ← `animated-particle-effects-2/teleporter_hit.png`・闇の煙 `smoke-dark` ← `2d-spell-effects/smoke_black_1_19_*.png` を足した) | この PR | 同じ印の中 |

- 印を入れる(`monster-hero/src/parts/17-release-changelog-login-missions.jsx` の `BATTLE_FX_RENEW_PUBLIC_RELEASE = true`)前に、ミハリが main で確かめる(gate「印を切って先にマージ可」)。入れる PR で更新履歴とヘルプを書く
- 撮り直し: `node tools/battle/battle-fx-renew-video.js`(印が切でも一新した版を撮る)

## 守っていること

- 数字・技の効き目・待ち時間は変えない(見せるだけ。`battleWait` と技の尺はそのまま)
- 重くしない: 絵の動きは transform(コマ送りの steps)と opacity だけ。同時に出すのは1技あたり最大3枚。起動時の読み込みには入れていない(バトル画面を開いたときに先に読む)
- 画面の軽さ「軽め」「最軽量」では新しい絵を出さない(今までの演出のまま)。「視差効果を減らす」(prefers-reduced-motion)でも出さない。音は効果音の音量設定に従う
- 素材はすべて CC0。保存データ・ランキングには触れない

## 社長に選んでほしいこと

1. この5つの方向でよいか(よければステップ2で属性ごとに広げて公開する)
2. 必殺技の白い閃光を「敵のまわりの色の光」に弱めるのを、全部の必殺技に広げてよいか
3. 勝ち負け・操作音(上の表)も一緒に替えてよいか
4. 敵の技の絵文字(48か所)をエフェクトに替えるのも、ステップ2に入れてよいか

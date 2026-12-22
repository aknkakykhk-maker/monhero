# 効果音の見直し(2026-12-22〜)

社長 12/22「exの音が少ししょぼいね 効果音も全体的に見直そう」「効果音はどこから持ってきたり今ある音の合成でやって」。
順番: バトル → ボタンや画面 → もらう演出 → カード → モンサク → 演奏中のタップ音。**変える前に必ず社長に聞いてもらう。**

## 見つけた事

- 今のゲームの EX は、**32個とも同じ音**(カードの音 `card` と、必殺技の溜めと同じ `special`)。どれもその場で鳴らすプログラムの音
- 動画 45番の EX の音は、今ある録音の重ね。4つのうち3つは**低音(150Hz より下)が 1〜7%**しか無い。元の斬撃3本は低音 0%、聖なる音も 0%
- プログラムの音 `special` `enemySpecial` `friendTag` は、効果音の音量を100にすると割れる(最大 +3.1 / +5.9 / +3.3 dBTP。標準の30では割れない)
- 合成のガードの音は、呼び出しの引数の順がずれている(`14-audio.jsx` の `guard`)。測りでは無音。本物のゲームでの鳴り方は未確認

## EX の見本4つ

作る道具 `python3 -I tools/audio/ex-se-build.py <出す先>`。4層(低い一撃・技の音・余韻・決まりの音)を1本に焼く。鳴らすのは1本だけなので、同時に鳴る数は今より減る。

| EX | 組み立て |
| --- | --- |
| 捨て身 | 踏みしめる → 炎と地鳴りが寄ってくる → 一瞬切れて 0.60秒で大爆発 → 0.90秒でもう一度 → 燃え残り |
| ソード・コンバージョン | 抜く → 左(0.30)右(0.43)の刃 → 刃が鳴る → 一瞬静まり、1.20秒で帯ごと断つ |
| 悠久の刻 | 重い秒針3つ → 0.68秒で止まる(音もほぼ消える)→ 1.03秒で鐘と一緒に流れ出す |
| みんなをかばう | 石がせり上がる → 左(0.42)右(0.64)と受ける → 0.86秒の大きな一撃 → 盾が響く |

数字(大きさ LUFS / 低音の割合 / 350Hz より下を切った時の大きさ = 小さいスピーカーの目安)

| | 前の動画 | 新しい |
| --- | --- | --- |
| 捨て身 | -19.0 / 2% / -19.9 | -16.0 / 29% / -18.7 |
| ソード・コンバージョン | -18.4 / 1% / -18.4 | -15.9 / 24% / -17.9 |
| 悠久の刻 | -15.7 / 60% / -20.8 | -16.0 / 34% / -19.1 |
| みんなをかばう | -18.0 / 7% / -19.0 | -15.9 / 27% / -18.7 |

今のゲームの `special` は -12.6 なので、新しい音のほうが少し小さい(急に大きくはならない)。1本 64〜71KB・広げて約0.9MB。使う子のぶんだけ読む。

### 使った外の素材(94本・全部 CC0。元のファイルは配信しない `tools/art-sources/se-library/opengameart/`)

配布元のページを 2026-12-22 に全部開き直し、License の欄が CC0 だけなのを確かめた。どの技に使ったかは `tools/audio/ex-se-build.py` の関数ごとに分かる。

| 配布元 | 作者 | 利用条件 | 取った日 | 使った音 |
| --- | --- | --- | --- | --- |
| https://opengameart.org/content/10-impactshield-blocks | StarNinjas | CC0 | 2026-11-29〜12-05 | `impact.2.ogg`・`impact.3.ogg`・`impact.4.ogg`・`impact.5.ogg`・`impact.7.ogg` |
| https://opengameart.org/content/100-cc0-metal-and-wood-sfx | rubberduck | CC0 | 2026-11-29〜12-05 | `metal_close_01.ogg`・`metal_open_01.ogg`・`metal_sheet_02.ogg`・`metal_sheet_03.ogg`・`metal_slam_01.ogg`・`wood_hit_01.ogg` |
| https://opengameart.org/content/100-cc0-sfx | rubberduck | CC0 | 2026-11-29〜12-05 | `bell_01.ogg`・`bell_02.ogg`・`glass_01.ogg`・`glass_04.ogg`・`glass_05.ogg` |
| https://opengameart.org/content/100-cc0-sfx-2 | rubberduck | CC0 | 2026-11-29〜12-05 | `sfx100v2_glass_04.ogg`・`sfx100v2_glass_05.ogg`・`sfx100v2_glass_06.ogg` |
| https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes | StarNinjas | CC0 | 2026-11-29〜12-05 | `sword.5.ogg`・`sword.9.ogg`・`sword_clash.2.ogg`・`sword_clash.4.ogg`・`sword_clash.6.ogg`・`sword_clash.7.ogg` |
| https://opengameart.org/content/25-cc0-bang-firework-sfx | rubberduck | CC0 | 2026-11-29〜12-05 | `cannon_01.ogg` |
| https://opengameart.org/content/4-metal-dingsrings | StarNinjas | CC0 | 2026-11-29〜12-05 | `ding.1.ogg`・`ding.2.ogg`・`ding.3.ogg`・`ding.4.ogg` |
| https://opengameart.org/content/40-cc0-water-splash-slime-sfx | rubberduck | CC0 | 2026-12-05 | `bubble_01.ogg`・`bubble_02.ogg`・`loop_bubbles_02.ogg`・`slime_04.ogg`・`slime_05.ogg`・`splash_01.ogg`・`splash_02.ogg`・`splash_04.ogg` |
| https://opengameart.org/content/50-cc0-sci-fi-sfx | rubberduck | CC0 | 2026-11-29〜12-05 | `beep_01.ogg`・`beep_02.ogg`・`rocket_01.ogg`・`teleport_02.ogg` |
| https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips | Kenney | CC0 | 2026-11-29〜12-05 | `cards-pack-open-1`・`cards-pack-take-out-1/2`・`card-fan-1/2`・`card-slide-1〜8`・`card-place-1`・`card-shove-1/2`(パック) |
| https://opengameart.org/content/85-short-music-jingles | Kenney | CC0 | 2026-11-29〜12-05 | `jingles_HIT11/HIT15`(太鼓)・`PIZZA07`(はじいた弦)・`STEEL07`・`SAX07`(管)を1音だけ |
| https://opengameart.org/content/wind | ignasd | CC0 | 2026-11-29〜12-05 | `Wind2.ogg`(ムーのブレス) |
| https://opengameart.org/content/80-cc0-rpg-sfx | rubberduck | CC0 | 2026-11-29〜12-05 | `spell_fire_03.ogg`・`spell_fire_04.ogg`・`spell_fire_05.ogg`・`spell_fire_06.ogg`・`spell_fire_07.ogg` |
| https://opengameart.org/content/break-pumpkin | TinyWorlds | CC0 | 2026-11-29〜12-05 | `pumpkin_break_01.ogg`・`pumpkin_break_02.ogg` |
| https://opengameart.org/content/bubbles-pop | farfadet46 | CC0 | 2026-12-05 | `pop.ogg` |
| https://opengameart.org/content/card-game-sounds | HaelDB | CC0 | 2026-11-29〜12-05 | `shuffle.wav` |
| https://opengameart.org/content/cave-in | StarNinjas | CC0 | 2026-11-29〜12-05 | `cave_in_-_starninjas.ogg` |
| https://opengameart.org/content/chunky-explosion | Joth | CC0 | 2026-11-29〜12-05 | `Chunky_Explosion.mp3` |
| https://opengameart.org/content/cure-magic | Someoneman | CC0 | 2026-11-29〜12-05 | `Cure5.wav`・`Cure6.ogg` |
| https://opengameart.org/content/doomsday-laser-cannon-sound-effect | TAD | CC0 | 2026-11-29〜12-05 | `doomsday_laser_cannon_short.ogg` |
| https://opengameart.org/content/dull-explosion | qubodup | CC0 | 2026-11-29〜12-05 | `explosion_dull.flac` |
| https://opengameart.org/content/earth-element-magic-spell | qubodup | CC0 | 2026-11-29〜12-05 | `Earth_Element_Magic_Spell.ogg` |
| https://opengameart.org/content/electricity-game-sound-pack | faxcorp | CC0 | 2026-11-29〜12-05 | `charge.ogg`・`crackleelectricityloop.wav`・`death.ogg`・`groundhit.wav`・`powerup.ogg` |
| https://opengameart.org/content/explosion-0 | TinyWorlds | CC0 | 2026-11-29〜12-05 | `explosion.wav` |
| https://opengameart.org/content/explosion-8 | Kutejnikov | CC0 | 2026-11-29〜12-05 | `explosion.wav` |
| https://opengameart.org/content/fireball-1 | diligentcircle | CC0 | 2026-12-05 | `105016__julien-matthey__jm-fx-fireball-01.ogg` |
| https://opengameart.org/content/freeze-spell-0 | artisticdude | CC0 | 2026-11-29〜12-05 | `freeze.ogg` |
| https://opengameart.org/content/ghost-breath | qubodup | CC0 | 2026-12-05 | `ghostbreath.ogg` |
| https://opengameart.org/content/glass-break | TinyWorlds | CC0 | 2026-11-29〜12-05 | `glass_breaking.wav` |
| https://opengameart.org/content/interface-sounds | Kenney | CC0 | 2026-11-29〜12-05 | `drop_002.ogg`・`select_002.ogg`・`glass_002.ogg`・`glass_003.ogg`・`tick_004.ogg`・`error_004.ogg`(ボタンの音) |
| https://opengameart.org/content/magic-spell-sfx | JaggedStone | CC0 | 2026-11-29〜12-05 | `magical_1.ogg`・`magical_2.ogg`・`magical_3.ogg`・`magical_4.ogg`・`magical_5.ogg`・`magical_6.ogg`・`magical_7.ogg` |
| https://opengameart.org/content/mechanical-explosion | Spring Spring | CC0 | 2026-11-29〜12-05 | `mechanical_explosion.ogg` |
| https://opengameart.org/content/sci-fi-sounds | Kenney | CC0 | 2026-11-29〜12-05 | `explosionCrunch_002.ogg`・`lowFrequency_explosion_001.ogg` |
| https://opengameart.org/content/space-ship-shield-sounds | bart | CC0 | 2026-12-05 | `space_shield_sounds_-_1.ogg`・`space_shield_sounds_-_2.ogg`・`space_shield_sounds_-_5.ogg`・`space_shield_sounds_-_7.ogg`・`space_shield_sounds_-_8.ogg` |
| https://opengameart.org/content/steam-release-sounds | bart | CC0 | 2026-12-05 | `steam_hisses_-_Marker_#1.ogg` |
| https://opengameart.org/content/swishes-sound-pack | artisticdude | CC0 | 2026-11-29〜12-05 | `swish-7.wav`・`swish-9.wav` |
| https://opengameart.org/content/teleport-spell | Ogrebane | CC0 | 2026-11-29〜12-05 | `teleport.wav` |
| https://opengameart.org/content/thwack-sounds | AntumDeluge | CC0 | 2026-11-29〜12-05 | `thwack-01.wav`・`thwack-02.wav` |
| https://opengameart.org/content/ticking-clock | bart | CC0 | 2026-11-29〜12-05 | `ticking_clock.wav` |
| https://opengameart.org/content/wind-hit-time-morph | qubodup | CC0 | 2026-11-29〜12-05 | `qubodup-megaswosh1.wav`・`qubodup-megaswosh2.wav`・`qubodup-slomo1.wav` |

## EX 32個(2026-12-22 社長「この方向で全部作る」・重さは見本のとおり・同日「この音で入れる」)

- 音: `tools/art-sources/ex-se/se-ex-<見せ場>.mp3`(32本・約2.1MB。まだ配信しない)。作り直し: `python3 -I tools/audio/ex-se-build.py tools/art-sources/ex-se`
- 映像の側の音の表: 同じ所の `fx-sounds.js`(EX だけ1本の音に替えた。ボスは仮のまま)
- 大きさはどれも -15.7 LUFS・最大 -3.2 dBTP 以下。見本4つも、いちばん大きい山の頭だけを約1dB丸めて余裕を広げた
- ゲームの標準の音量(効果音30・曲30)では、曲やほかの音と重なっても割れない。両方を100にして曲の最大と重なると、計算の上では超えることがある(今ある効果音も同じ)
- 広げた音は1本 約0.9MB。使う子のぶんだけ読む(5体で約4.5MB・効果音の持てる上限 16MB の中)

## ほかのボスの必殺技13体(12/22 社長「音はいい」)

- `se-boss-<名前>.mp3`(×1用・3.0秒・約71KB)と `se-boss-<名前>-s.mp3`(×2以上用・山場の一撃だけ・1.46秒・約35KB)。同じ所
- とばした時は、×1用の音を **1450ms から**鳴らす(ゆれの低音 → 1520 で画面が破れる)。味方に当たる音は入っていない
- 斬る音で当たる敵(イナリ・コイノボリ・デルピエロ・スプラッター・覚醒サンタ)は、当たりの音が聞こえるように、その手前で余韻を下げてある
- ムー「ルインクロス」は黒いブレスに作り直した(山場 950ms。煙と風が低くうなる音。1590ms から余韻を下げる)。12/22 社長「この音で入れる」。カワズモー「大回転落とし」は、持ち上げて回りながら跳ぶ新しい映像(470・750・1010・1520)に合わせて作り直した。落ちる音(1840)は戦いの側(12/22 社長「この音で」)
- 短い音は「山場の時刻 ÷ 速さ」で鳴らす

| ボス | 音 | 山場(ms) |
| --- | --- | --- |
| Kawazumo | `se-boss-kawazu` | 1010 |
| Metalner | `se-boss-metal` | 950 |
| Inari | `se-boss-inari` | 1010 |
| Koinobori | `se-boss-koi` | 1030 |
| Delpiero | `se-boss-cross` | 1010 |
| Dokudoku | `se-boss-doku` | 1010 |
| Lamia | `se-boss-lamia` | 950 |
| Nyarlathotep | `se-boss-nyar` | 1010 |
| Splatter | `se-boss-axe` | 910 |
| Jack | `se-boss-jack` | 950 |
| Pumpkin | `se-boss-pump` | 1030 |
| Santa | `se-boss-santa` | 1050 |
| Moo | `se-boss-moo` | 950 |

## 覚醒ムー「アポカリプス」(12/22 社長「この音で入れる」)

- `se-boss-apocalypse.mp3`(8.6秒・203KB・-13.2 LUFS・最大 -2.7 dBTP)。時刻は `battle-fx-boost-20261222/APOCALYPSE.md` の表のとおり
- 咆哮は今のゲームの音 `se-awakened-moo-apocalypse` をそのまま使う。3.56〜3.78秒は無音。押してとばした時は 5000ms から鳴らす
- 当たり(5.27〜)と大爆発(5.90)まで入っている。戦いの側が同じ所で別の当たりの音を鳴らすなら、どちらかを止める

## ふだんの音(ふつうの技・攻撃・ガード・回復。12/22 社長「この音で入れる」・大きさ「ちょうどよい」)

- `se-bt2-*.mp3` 51本・約1.1MB(1本 9〜39KB)。何度も鳴るので EX より短く小さい(ふつう -19 / 必殺技の当たり -17 / 溜め -20)
- 当たりは、どれも頭から 0.02秒の所。溜め `c-` は 0.64秒で切れるので、放つ 0.66秒前から鳴らす
- 属性ごと(炎 fire・雷 bolt・氷 ice・水 water・草 plant・光 holy・闇 dark・魔法 magic・斬撃 slash・打撃 strike): `h-` ふつうの当たり / `b-` 必殺技の当たり / `c-` 溜め
- 体の技 `p-`: jab・punch・kick・claw・bite・stomp・tackle・slash・lick・kiss・throw・shoot・beam・sing
- `crit` 会心・`guard`・`heal`・`buff`・`debuff`・`enemy` 敵の攻撃・`enemy-big` 敵の必殺技
- 同じ音が続いて耳につかないように、鳴らすたびに速さを ±4% ほど変える(載せる時に入れる)

## ボタンと画面の音(12/22 社長「11種類で入れる」。載せた枝: claude/ui-se-release)

- `se-ui-*.mp3` 11本・約80KB: tap ふつう・tab 切り替え・back 戻る/閉じる・on・off・open 窓が開く・close 窓が閉じる・decide 決定・go はじめる・buy 買う・error 押せない
- 今は全部のボタンが同じ `uiTap`(「ピッ」1種類・-35.9 LUFS)。ふつうのボタンは同じ大きさ(-36)。いちばん大きい go でも -28
- 素材: Kenney「Interface Sounds」ほか(CC0・https://opengameart.org/content/interface-sounds)
- 載せ方: ボタンの音は `60-app.jsx` の1か所(画面全体の click)で鳴っている。押したボタンの種類(閉じる・タブ・スイッチ・押せない)をここで見分け、決定・はじめる・買うだけ印を付ける。出口は今と同じ `uiBus`。押してすぐ鳴るよう、起動のあとで先に読んでおく。読めていない時は今の「ピッ」
- 今のまま残す所: モンヒロビートの演奏中(鳴らさない)・事件簿の中(低い「コトッ」)

## もらう演出の音(12/22 社長「全部入れる」。差し替えはオイワイくん)

時刻は枝 `claude/reward-fx-20261222`(オイワイくん)の決まりに合わせた。どれも場面の始まり(0ms)に1本鳴らす。

| 音 | 使う所 | いまの音 | 大きさ(今 → 新) |
| --- | --- | --- | --- |
| `se-rw-gift` | ギフト・ミッションの受け取り | levelUp | -27.8 → -27 |
| `se-rw-buy` | 買った・交換した | trainingReward | -27.7 → -27 |
| `se-rw-regist` | マスモン登録・フレンド・自己ベスト | trainingGoal | -22.5 → -24 |
| `se-rw-small` | カードの報酬・レイドの報酬・ログインボーナス | なし | -28 |
| `se-rw-happy` | ブリーダーLv・仲良し度・友情Lv | levelUp(480ms) | -27.8 → -21 |
| `se-rw-special` | 難易度・種族チャレンジの初クリア | guard・crit・rankFanfareGrand | 約 -15 → -17 |

- `special` は1本に着地・ひび・割れる・主役・題まで入っている。途中で押して最後の形へ飛んだ時は、音も 1360ms へ飛ばす。閉じた時は 0.2秒で小さくして止める

## MFバトルカードのパックの音

**12/22 社長が新A「太鼓と管」= `se-pka-*`(12本)を選んだ。差し替えはパックくん。** 1回目の `se-pk-*` は「音がちゃちい」で作り直し、もう1案の `se-pkb-*`(鐘とハープ)は選ばれなかったので、どちらもファイルを消した(作り方は道具に残っている)。`hold` は良いカードがある袋を持っている間(1.8秒でくり返す。切り始めに 0.1秒で止める)。直した所: 低音は深い所より上の倍音を厚く・全部ニ長調にそろえる・レアキラは無音をはさんで砕く。

時刻は枝 `claude/card-pack-refresh-20261222`(パックくん・「石が砕ける」案)の `CPS_SOUND`・`CPS_TIME` に合わせた。紙の音は本物のカードの録音(Kenney「54 Casino sound effects」・CC0・https://opengameart.org/content/54-casino-sound-effects-cards-dice-chips)。

| 音 | 鳴らす所 |
| --- | --- |
| `se-pka-rustle` | 袋をさわった |
| `se-pka-cut` / `se-pka-open` / `se-pka-shine` | 切り始め / 切れた(330ms に扇が広がる音まで入っている)/ 良いカードがある時、切れたのと同時に重ねる(180ms で光る) |
| `se-pka-deal` / `se-pka-flip` | 8枚を並べる / ふつうの札をめくる(鳴らすたびに速さを ±5% 変える) |
| `se-pka-kira-charge` → `se-pka-kira-open` | キラ。溜めは札を押した時に、めくれた瞬間に open。溜めの音は 0.1秒で小さくして止める(途中で押した時も同じ) |
| `se-pka-alt-charge` → `se-pka-alt-open` | レアキラ。同じ |
| `se-pka-result` | 結果 |

## 神殿の儀式の音(12/22 社長「全部この音で入れる」。差し替えはギシキくん)

時刻は枝 `claude/temple-refresh-d-20261222`(ギシキくん)の up / burst / end に合わせた。どれも演出の始まり 0ms に1本鳴らす。とばした時は 0.12秒で小さくして止める。

`se-rt-disc` 再生 / `disc-rare` とびきりの個体の再生 / `fusion` 合体 / `limit` 限界突破 / `transcend` 超越 / `soul1〜5` 魂格進化(Ⅴは「太い炎が足元から立ちのぼる」形に合わせて作った。弾ける 2100・1度目の頂点 2520・2度目の噴き上がり 3150 → 頂点 3550。時刻はギシキくんが確かめた。12/22 社長「この音で」)/ `reincarnate` 転生 / `offering` お布施 / `donation` 寄付

## モンサク(モンヒロサクセス)の音(12/22 社長「この音で入れる」。差し替えはミガキくん)

差し替える所は `data/success-sounds.js` の `SUCCESS_SFX`(意味 → 音)。時刻は今のまま。

- 新しく作った物 `se-su-*`(25本): go・win・lose・period(期の区切り)・success・great・grand・fail・bad・praise・levelup・use・step・drum・whoosh・throw・place・tag(友情タッグ)・gather・appear・qi・flash・impact・sparkle・fuse(合体)
- 戦いの音をそのまま使う物: hit=`se-bt2-p-punch` / bigTech=`se-bt2-c-strike` / crit・ko=`se-bt2-crit` / hitTaken=`se-bt2-enemy` / guard=`se-bt2-guard` / heal=`se-bt2-heal` / slash=`se-bt2-p-slash` / 試合の `MSB_SE` は属性ごとに `se-bt2-h-*`(弱い技)・`se-bt2-b-*`(強い技)
- ボタンの決定・戻る・選ぶは `se-ui-*`(全部のボタンの共通の口)
- 合体は2本に分けた: `se-su-fuse-spin`(1200ms から。回る → 静まる)と `se-su-fuse-light`(光の柱と同時。ふつうに進めば 3175ms)。途中で押したら spin を 0.12秒で小さくして止め、light を柱と同時に鳴らす。`se-su-fuse` は分ける前の1本(使わない)
- 友情タッグ・大成功(時刻は場面の始まりから。ソダテくんの表):

| 音 | 鳴らす時刻 | 合わせた所 |
| --- | --- | --- |
| `se-su-tag` | 50 | 帯が入る → 字の決め 625 → 帯が消える 1290 |
| `se-su-tagfin` | 1300(タッグだけの時) | 光が集まる → 1560 決め → 1890 |
| `se-su-burst` | 1200(大成功だけの時) | 溜め → 1500 閃光 → 1990 着地 |
| `se-su-bond` | 1200(重なった時) | 溜め → 1550 絆の大爆発 → 2130 着地 |

  結果の画面の音は `great`(大成功)・`success`。場面を押してとばした時は、鳴っている音を 0.12秒で小さくして止める

## MFバトルカードの対戦の音(作った・社長が聞く前。差し替えはタクジョウくん)

時刻は枝 `claude/card-refresh-takujo-20261222`(83-card-battle-vs.jsx・84-screen-card-battle.jsx)。札の音は本物のカードの録音(パックと同じ Kenney の CC0)。

| 音 `se-cb-*` | 鳴らす所 |
| --- | --- |
| `vs` / `vs-s` | VS の始まり 0(モンスターが並ぶ 740〜・「VS」の着地 1216)/ 練習試合(着地 616) |
| `deal` / `draw` / `pick` | 配る / 引く / 手札を選ぶ(共通のタップ音の代わり) |
| `play` / `foe` | 自分・相手が札を出す |
| `hit1` / `hit2` / `hit3` | 当たり。強さは `CARD_MOTION_TIER_OF`(S・M・L)。`hit3` だけ頭に82msの吸い込みがあるので、その分早く鳴らす。属性の技は、戦いの `se-bt2-h-*`(kind の頭で引く)を一緒に重ねる |
| `cutin` | 大技のカットインの始まり |
| `guard` / `dodge` / `reflect` / `zero` | 防ぐ / よける / はね返す / 0ダメージ |
| `heal` / `guts` / `cant` | 回復 / ガッツにする / ガッツが足りないなどで置けない |
| `down` | 倒れた(帯が出る時) |
| `turn` / `foeturn` / `defturn` | 自分の番 / 相手の番 / 守りの番が来た |
| `win` / `lose` | 字「WIN!」の着地 600 に合わせてある / 負け |

守ること: 速い設定では手が重なるので、同じ種類の音は120ms以内に2回鳴らさない・同時に4つまで。画面が替わったら 0.12秒で小さくして止める。観戦・見返しでは番と勝ち負けの音を鳴らさない(今と同じ)。

## 神殿の「強化した瞬間」(作った・社長が聞く前。差し替えはギシキくん)

`se-rt-enh` ふつうの強化・超越強化(光り始め 0 に1本。光の柱がいちばん太い 140 に山)/ `se-rt-enh-line` 固有技・オリジナル強化・魂格特性(行に光が走る 0 に1本)。どちらも新しい画面だけで、今の合成音 `Audio_.se.levelUp()` と置きかえる(ほかの場面の levelUp は変えない)。

## 助手ライフの音(作った・社長が聞く前。差し替えはヘヤくん、贈った瞬間・上がった瞬間はオイワイくんと合わせる)

`se-lf-*`: `door`(その日の最初。0 から)/ `door-s`(2回目から)/ `gift`(渡した。結果が返った所)→ 0.8秒ほどで `love`・`like`・`soso`(好みの反応)/ `bond`(友情・仲良し度が上がった)/ `makeup`(仲直り。吹き出しがいちばん大きい 405 に山)/ `grab`・`put`(家具)/ `poke`(部屋の助手を押した)/ `hush`(寝ている部屋を開いた)/ `dress`(着替え)

## HOME まわりと、すごろくの修行(割り当て案・社長が聞く前)

HOME の画面そのものは、ボタンの音(11種類)ともらう演出で足りる。`60-app.jsx` に合成音が残っている所だけ替える。新しいファイルは2本で、ほかは OK 済みの音を使う。

| 今 | 替える先 |
| --- | --- |
| 仲間が加わった `join` | `se-su-gather` |
| チケット・オート強化・クイック育成・スキップ `levelUp` | `se-su-levelup` |
| 振り直し・魂格特性のリセット `levelUp` | `se-ho-reset`(新) |
| すごろく: 振る / 進む / 道具 / ゴール / 失敗 | `se-ho-dice`(新) / `se-su-step` / `se-su-use` / `se-su-great` / `se-su-fail` |

固有技の強化・オリジナル強化・魂格特性は `se-rt-enh-line`、ギフトの受け取りはもらう演出の音。

## 演奏中のタップ音(まだ作っていない。進め方を社長に聞いてから)

今は6セット(スタンダード・クラップ・ドラム・ウッド・ベル・クラシック)で、`data/rhythm-mode.js` の `RHYTHM_NOTE_SE_DESIGNS` が演奏の前に作り置きする。2026-09-28 に社長が見本に合わせて決めた音で、遊ぶ人の設定(`noteSeType`)にもなっているので、勝手に替えない。

## 2回目の底上げ(2026-12-22 夜)

社長「バトルカードとかまだSEしょぼいね ほかにもまだありそう」。実測すると、12/22 に作った音は、硬い芯(2kHz より上)が 0〜4% しか無く(OK 済みの戦いは14%)、余韻も短かった。旋律と時刻はそのままに、決めの瞬間へ「重さ+硬い芯」を足し、余韻を前へ出した。名前は同じ(上書き)。

| まとまり | 状態 |
| --- | --- |
| カードの対戦 `se-cb-*` 28本(新: `finish` とどめ・`sw1`〜`sw3` 振りかぶり) | 社長OK(12/22 21:50・22時ごろ)。差し替え: タクジョウくん |
| モンサク `se-su-*` 30本(新: `levelup-s` 軽い方) | 社長OK(12/22 22時すぎ)。差し替え: ミガキくん |
| パック `se-pka-*` 8本(ゲームの中の名前は `se-pk-*`)・神殿 `se-rt-*` 15本 | 社長OK(12/22 22時すぎ)。差し替え: パックくん・ギシキくん・イッシンくん |
| 助手ライフ `se-lf-*` 13本・もらう演出 `se-rw-*` 5本・`se-ho-*` 2本 | 社長OK(12/22 22時すぎ・助手ライフの大きさもこのまま)。差し替え: ヘヤくん・オイワイくん2・イッシンくん |

**差し替えは `tools/art-sources/ex-se-drop/` を丸ごと `monster-hero/audio/` へ上書きするだけ**(ゲームの中の名前のまま。長さと山の時刻は前と同じなので、鳴らす側は変えない)。

Lvアップの2つ: `se-su-levelup` = 本当に上がった時・クイック育成 / `se-su-levelup-s` = チケット・オート強化・きたえて成功・スキップ。

カードの攻撃の重ね方(m=動きの始まり・hit=絵が当たる時刻): 大技は `cutin`(m-20・-5dB)→ 属性の溜め `se-bt2-c-*`(hit-460・-1dB)か振りかぶり(hit 330未満 `sw1` hit-165 / 330〜699 `sw2` hit-345 / 700以上 `sw3` hit-735)→ 当たり `hit1`・`hit2`・`hit3`(-1dB)・`finish`(-1dB) → 属性 `se-bt2-h-*`(小・-5dB)/`se-bt2-b-*`(中 -4・大 -7・とどめ -4dB)を hit-15 → `down`(hit+90・-7dB)。重ねた山は1.0以下。

## 今ある効果音の一覧

低音 = 150Hz より下・高音 = 4kHz より上の割合。0.4秒より短い音の LUFS は目安。

### その場で鳴らすプログラムの音(29本・事件簿の音を除く)

| 名前 | 鳴る所 | 秒 | LUFS | 最大 | 低音% | 高音% |
| --- | --- | --- | --- | --- | --- | --- |
| `attack` | ふつうの攻撃(録音が無い技) | 0.17 | -19.3 | -4.0 | 41.8 | 0.0 |
| `card` | カードを持つ・置く・EX を押した | 0.09 | -27.4 | -12.4 | 0.0 | 0.9 |
| `crit` | 会心・合わせ技 | 0.95 | -14.9 | -1.5 | 16.0 | 3.2 |
| `enemyAttack` | 敵の攻撃 | 0.27 | -16.6 | -2.7 | 50.4 | 0.1 |
| `enemyCharge` | 敵の溜め | 1.21 | -23.2 | -14.0 | 60.1 | 0.9 |
| `enemyMove` | 敵が動く | 0.14 | -29.3 | -14.2 | 0.2 | 0.0 |
| `enemySpecial` | 敵の必殺技 | 1.92 | -9.9 | 5.9 | 63.2 | 3.5 |
| `friendTag` | モンサクの友情タッグ | 1.55 | -13.7 | 3.3 | 8.8 | 1.1 |
| `fusion` | 合体 | 1.56 | -15.1 | -5.1 | 0.0 | 0.5 |
| `guard` | ガード(録音が使えない時) | 測れず | - | - | - | - |
| `heal` | 回復 | 0.94 | -20.8 | -12.0 | 0.0 | 0.0 |
| `join` | 仲間が加わる | 1.99 | -15.8 | -1.2 | 0.0 | 0.1 |
| `levelUp` | レベルアップ | 1.38 | -27.8 | -10.9 | 0.0 | 0.1 |
| `rankFanfare` | ランクアップ | 1.4 | -20.3 | -6.1 | 0.0 | 5.3 |
| `rankFanfareGrand` | 大きいランクアップ | 2.51 | -18.1 | -5.2 | 0.0 | 4.1 |
| `special` | 必殺技の溜め・**EX(32個共通)**・見せ場 | 1.27 | -12.7 | 3.1 | 46.1 | 4.0 |
| `tap` | ボタン全部 | 0.03 | -35.9 | -16.2 | 0.0 | 0.0 |
| `trainingBad` | 育成のマス | 0.13 | -32.5 | -15.4 | 53.8 | 1.6 |
| `trainingDecide` | 育成のマス | 0.51 | -28.8 | -14.2 | 0.0 | 0.2 |
| `trainingDice` | 育成のマス | 0.13 | -41.0 | -21.0 | 73.3 | 1.5 |
| `trainingFail` | 育成のマス | 0.81 | -25.0 | -13.4 | 0.0 | 0.0 |
| `trainingGoal` | 育成のマス | 1.6 | -22.5 | -6.2 | 0.0 | 0.1 |
| `trainingGood` | 育成のマス | 0.61 | -28.8 | -14.9 | 0.0 | 0.3 |
| `trainingMove` | 育成のマス | 0.04 | -35.5 | -16.2 | 0.0 | 0.0 |
| `trainingReward` | 育成のマス | 0.57 | -27.7 | -12.6 | 0.0 | 0.2 |
| `trainingTool` | 育成のマス | 0.68 | -23.6 | -13.6 | 0.0 | 0.0 |
| `victory` | 勝利 | 2.8 | -19.7 | -7.9 | 21.1 | 5.1 |
| `xpTick` | 経験値の数え上げ | 0.02 | -40.9 | -20.4 | 0.0 | 1.5 |
| `zanSlash` | 連撃 | 0.6 | -25.6 | -9.5 | 0.1 | 6.5 |

### 録音の音(110本)

| 名前 | 使う部品 | 秒 | LUFS | 最大 | 低音% | 高音% |
| --- | --- | --- | --- | --- | --- | --- |
| `se-awakened-moo-apocalypse` | 71-screen-battle | 6.75 | -14.4 | -3.8 | 71.8 | 0.2 |
| `se-bt-blade-1` | 24-battle-fx-renew | 0.29 | -18.0 | -1.2 | 0.0 | 84.6 |
| `se-bt-blade-2` | 24-battle-fx-renew・39-beat-quest-battle | 0.31 | -17.2 | -1.2 | 0.0 | 95.7 |
| `se-bt-blade-3` | 24-battle-fx-renew | 0.4 | -18.8 | -1.3 | 0.0 | 88.6 |
| `se-bt-card-pick` | 24-battle-fx-renew・39-beat-quest-battle | 0.19 | -30.5 | -9.2 | 0.0 | 4.2 |
| `se-bt-card-play` | 24-battle-fx-renew | 0.19 | -31.3 | -7.3 | 5.8 | 24.0 |
| `se-bt-dark-hit` | 24-battle-fx-renew・39-beat-quest-battle | 0.75 | -18.3 | -3.6 | 0.3 | 27.8 |
| `se-bt-elec-charge` | 24-battle-fx-renew | 0.75 | -18.2 | -10.0 | 15.7 | 68.3 |
| `se-bt-fire-big` | 24-battle-fx-renew | 1.0 | -18.3 | -1.8 | 1.1 | 71.5 |
| `se-bt-fire-cast` | 24-battle-fx-renew | 0.65 | -18.3 | -8.0 | 3.8 | 4.5 |
| `se-bt-fire-hit` | 24-battle-fx-renew | 0.9 | -18.2 | -2.1 | 0.4 | 63.2 |
| `se-bt-floriel-skill-n0` | 24-battle-fx-renew | 1.47 | -18.2 | -6.7 | 0.0 | 2.2 |
| `se-bt-floriel-skill-n1` | 24-battle-fx-renew | 1.72 | -18.2 | -3.3 | 14.6 | 39.8 |
| `se-bt-floriel-skill-n2` | 24-battle-fx-renew | 1.48 | -18.3 | -7.9 | 12.9 | 1.3 |
| `se-bt-floriel-skill-n3` | 24-battle-fx-renew | 1.92 | -18.3 | -4.9 | 0.0 | 30.8 |
| `se-bt-floriel-skill-n4` | 24-battle-fx-renew | 1.87 | -18.3 | -6.9 | 24.3 | 0.6 |
| `se-bt-floriel-skill-n5` | 24-battle-fx-renew | 1.87 | -18.3 | -8.1 | 13.7 | 9.1 |
| `se-bt-floriel-skill-n6` | 24-battle-fx-renew | 1.92 | -18.3 | -5.8 | 75.5 | 0.3 |
| `se-bt-floriel-skill-n7` | 24-battle-fx-renew | 1.96 | -18.3 | -6.5 | 29.8 | 6.2 |
| `se-bt-floriel-skill-n8` | 24-battle-fx-renew | 1.29 | -18.2 | -4.7 | 21.2 | 6.7 |
| `se-bt-floriel-skill-u0` | 24-battle-fx-renew | 1.53 | -18.2 | -6.9 | 40.9 | 3.4 |
| `se-bt-floriel-skill-u1` | 24-battle-fx-renew | 1.82 | -18.2 | -5.3 | 71.0 | 1.8 |
| `se-bt-floriel-skill-u2` | 24-battle-fx-renew | 1.82 | -18.3 | -8.8 | 17.2 | 11.2 |
| `se-bt-floriel-skill-u3` | 24-battle-fx-renew | 1.82 | -18.3 | -2.0 | 52.0 | 6.2 |
| `se-bt-floriel-skill-u4` | 24-battle-fx-renew | 1.82 | -18.3 | -5.5 | 85.0 | 1.5 |
| `se-bt-floriel-skill-u6` | 24-battle-fx-renew | 1.82 | -18.2 | -5.0 | 77.2 | 2.5 |
| `se-bt-floriel-skill-u7` | 24-battle-fx-renew | 1.82 | -18.3 | -5.2 | 66.7 | 6.8 |
| `se-bt-floriel-skill-u8` | 24-battle-fx-renew | 1.96 | -18.2 | -4.5 | 65.2 | 2.9 |
| `se-bt-floriel-u6` | 24-battle-fx-renew | 1.88 | -18.0 | -2.8 | 85.1 | 4.1 |
| `se-bt-guard` | 24-battle-fx-renew・39-beat-quest-battle・56-monsuc-btfx | 0.45 | -18.7 | -1.0 | 8.1 | 18.5 |
| `se-bt-holy-hit` | 24-battle-fx-renew・39-beat-quest-battle | 1.0 | -18.3 | -10.4 | 0.0 | 1.8 |
| `se-bt-ice-hit` | 24-battle-fx-renew | 0.7 | -18.3 | -1.3 | 0.0 | 74.2 |
| `se-bt-jab` | 24-battle-fx-renew・39-beat-quest-battle | 0.16 | -18.5 | -1.3 | 90.4 | 0.2 |
| `se-bt-ko` | 24-battle-fx-renew・39-beat-quest-battle | 1.0 | -22.4 | -1.4 | 0.3 | 61.2 |
| `se-bt-lose` | 24-battle-fx-renew | 0.87 | -20.3 | -14.6 | 0.0 | 0.3 |
| `se-bt-magic-cast` | 24-battle-fx-renew・39-beat-quest-battle | 0.75 | -18.2 | -10.6 | 2.2 | 13.9 |
| `se-bt-magic-hit` | 24-battle-fx-renew | 0.63 | -18.2 | -3.2 | 10.8 | 23.0 |
| `se-bt-plant-hit` | 24-battle-fx-renew・39-beat-quest-battle | 0.57 | -19.4 | -1.3 | 5.0 | 34.8 |
| `se-bt-punch` | 24-battle-fx-renew・39-beat-quest-battle・79-xmas-special | 0.36 | -19.4 | -1.2 | 30.9 | 2.7 |
| `se-bt-swing` | 24-battle-fx-renew・39-beat-quest-battle | 0.15 | -14.6 | -1.3 | 0.6 | 0.0 |
| `se-bt-thunder` | 24-battle-fx-renew | 0.95 | -24.7 | -1.5 | 73.2 | 8.2 |
| `se-bt-water-hit` | 24-battle-fx-renew | 1.38 | -27.2 | -1.3 | 0.7 | 77.3 |
| `se-flower-story-applause` | 79-xmas-special | 2.12 | -18.2 | -2.8 | 0.0 | 3.1 |
| `se-flower-story-cheer-claps` | 79-xmas-special | 2.87 | -18.2 | -6.3 | 0.0 | 1.2 |
| `se-flower-story-lab-blast` | 79-xmas-special | 2.36 | -21.0 | -1.3 | 19.0 | 3.0 |
| `se-flower-story-laugh-claps` | 79-xmas-special | 2.54 | -18.2 | -5.4 | 29.7 | 2.4 |
| `se-flower-story-mic-check` | 79-xmas-special | 0.88 | -19.0 | -1.3 | 56.2 | 0.3 |
| `se-flower-story-shutter` | 79-xmas-special | 0.58 | -19.8 | -1.5 | 0.6 | 45.0 |
| `se-flower-story-toy-santa` | 79-xmas-special | 3.18 | -18.2 | -6.3 | 1.9 | 0.5 |
| `se-ms-big-boom` | 39-beat-quest-battle・56-monsuc-btfx | 2.25 | -16.7 | -2.9 | 52.5 | 2.4 |
| `se-ms-big-rise` | 39-beat-quest-battle・56-monsuc-btfx | 1.32 | -19.3 | -4.7 | 48.0 | 1.1 |
| `se-ms-cheer` | 39-beat-quest-battle・56-monsuc-btfx | 1.65 | -17.8 | -3.2 | 3.0 | 0.2 |
| `se-ms-cut-rise` | 39-beat-quest-battle・56-monsuc-btfx | 1.28 | -18.3 | -2.5 | 2.5 | 7.5 |
| `se-ms-dark` | 56-monsuc-btfx | 0.95 | -18.2 | -1.3 | 33.4 | 30.7 |
| `se-ms-fanfare` | 56-monsuc-btfx | 2.67 | -17.8 | -8.4 | 16.7 | 0.7 |
| `se-ms-fire` | 56-monsuc-btfx | 0.9 | -18.3 | -8.2 | 7.1 | 5.0 |
| `se-ms-kiki-charge` | 39-beat-quest-battle・56-monsuc-btfx | 0.7 | -19.2 | -7.6 | 32.1 | 3.3 |
| `se-ms-kiki-hit` | 56-monsuc-btfx | 1.25 | -16.8 | -4.6 | 44.7 | 2.7 |
| `se-ms-ko` | 56-monsuc-btfx | 1.65 | -16.8 | -1.2 | 72.0 | 2.0 |
| `se-ms-magic-l` | 56-monsuc-btfx | 1.2 | -17.3 | -2.1 | 11.0 | 19.5 |
| `se-ms-magic-s` | 56-monsuc-btfx | 0.63 | -19.3 | -4.7 | 10.9 | 20.7 |
| `se-ms-miss` | 56-monsuc-btfx | 0.57 | -20.3 | -5.6 | 0.8 | 0.1 |
| `se-ms-slash-l` | 39-beat-quest-battle・56-monsuc-btfx | 0.85 | -17.3 | -1.3 | 43.1 | 36.2 |
| `se-ms-slash-s` | 56-monsuc-btfx | 0.53 | -19.3 | -2.3 | 0.9 | 55.0 |
| `se-ms-strike-l` | 39-beat-quest-battle・56-monsuc-btfx | 1.04 | -17.2 | -3.4 | 54.4 | 2.1 |
| `se-ms-strike-s` | 39-beat-quest-battle・56-monsuc-btfx | 0.64 | -19.2 | -3.1 | 61.8 | 1.4 |
| `se-ms-thunder` | 56-monsuc-btfx | 1.26 | -17.7 | -7.9 | 36.2 | 5.3 |
| `se-ms-water` | 56-monsuc-btfx | 1.38 | -18.2 | -4.9 | 32.8 | 14.3 |
| `se-raid-bell` | 71-screen-battle | 0.53 | -18.4 | -1.3 | 0.0 | 89.9 |
| `se-raid-boom-big` | 39-beat-quest-battle・71-screen-battle・79-xmas-special | 2.2 | -18.3 | -5.4 | 49.6 | 0.1 |
| `se-raid-boom` | 71-screen-battle・79-xmas-special | 1.18 | -18.2 | -3.8 | 87.8 | 0.1 |
| `se-raid-charge` | 71-screen-battle | 1.3 | -18.4 | -1.7 | 31.3 | 2.7 |
| `se-raid-dark` | 71-screen-battle | 1.4 | -18.3 | -6.1 | 44.7 | 0.1 |
| `se-raid-gas` | 71-screen-battle | 1.43 | -18.3 | -10.0 | 0.0 | 84.9 |
| `se-raid-gong` | 71-screen-battle | 2.07 | -19.2 | -1.2 | 7.7 | 4.0 |
| `se-raid-ice` | 71-screen-battle | 1.2 | -18.2 | -4.5 | 2.8 | 20.9 |
| `se-raid-punch` | 71-screen-battle | 0.7 | -19.3 | -1.3 | 90.1 | 5.0 |
| `se-raid-slash` | 71-screen-battle | 0.97 | -18.3 | -8.5 | 0.0 | 90.2 |
| `se-raid-whoosh` | 39-beat-quest-battle・71-screen-battle | 0.53 | -18.3 | -4.7 | 2.5 | 0.3 |
| `se-xmas-bell-toll-omen-x3` | (名前では見つからず) | 11.61 | -18.3 | -3.1 | 3.8 | 0.0 |
| `se-xmas-bell-toll-omen` | 60-app | 6.47 | -18.2 | -3.5 | 2.7 | 0.0 |
| `se-xmas-clock-strike` | (名前では見つからず) | 6.96 | -18.2 | -4.4 | 89.5 | 0.0 |
| `se-xmas-clock-tick` | (名前では見つからず) | 1.5 | -23.4 | -1.8 | 4.8 | 3.0 |
| `se-xmas-clock-tock` | (名前では見つからず) | 1.5 | -22.7 | -2.9 | 3.3 | 4.8 |
| `se-xmas-door-close-2` | (名前では見つからず) | 1.86 | -18.2 | -2.4 | 28.8 | 0.4 |
| `se-xmas-door-close` | 79-xmas-special | 1.94 | -18.2 | -5.2 | 37.3 | 1.3 |
| `se-xmas-door-creak` | 60-app・79-xmas-special | 3.3 | -20.2 | -4.1 | 7.3 | 3.8 |
| `se-xmas-door-slam-far` | (名前では見つからず) | 2.72 | -18.3 | -4.5 | 97.1 | 0.0 |
| `se-xmas-fall-heavy` | 56-monsuc-aidx・79-xmas-special | 1.79 | -18.3 | -2.6 | 97.7 | 0.0 |
| `se-xmas-glass-break` | 79-xmas-special | 1.9 | -18.2 | -2.0 | 2.2 | 11.9 |
| `se-xmas-glass-shatter` | (名前では見つからず) | 1.25 | -18.2 | -7.3 | 0.0 | 94.8 |
| `se-xmas-gust` | 79-xmas-special | 1.71 | -22.5 | -12.1 | 0.1 | 0.0 |
| `se-xmas-heartbeat-slow` | 79-xmas-special | 3.3 | -20.4 | -4.6 | 99.8 | 0.0 |
| `se-xmas-knock-heavy-1` | (名前では見つからず) | 2.29 | -19.3 | -3.2 | 74.2 | 0.0 |
| `se-xmas-knock-heavy-2` | (名前では見つからず) | 2.28 | -19.3 | -4.8 | 54.4 | 0.3 |
| `se-xmas-knock-wood-1` | (名前では見つからず) | 1.43 | -20.3 | -2.1 | 59.5 | 0.2 |
| `se-xmas-knock-wood-2` | 60-app・79-xmas-special | 1.35 | -20.3 | -1.6 | 19.3 | 0.0 |
| `se-xmas-knock-wood-3` | (名前では見つからず) | 1.37 | -20.3 | -3.8 | 6.1 | 0.1 |
| `se-xmas-love-afterglow` | (名前では見つからず) | 8.67 | -20.2 | -8.3 | 2.9 | 0.0 |
| `se-xmas-love-shimmer` | 56-monsuc-aidx | 4.4 | -18.3 | -4.9 | 0.0 | 0.0 |
| `se-xmas-memory-in` | (名前では見つからず) | 7.48 | -18.2 | -4.5 | 1.3 | 0.0 |
| `se-xmas-novel-laugh` | 79-screen-xmas-novel | 3.4 | -18.5 | -4.5 | 18.0 | 0.6 |
| `se-xmas-scream-distant` | (名前では見つからず) | 5.96 | -18.3 | -6.5 | 0.0 | 0.0 |
| `se-xmas-steps-snow` | 79-xmas-special | 2.71 | -25.5 | -1.2 | 0.6 | 4.3 |
| `se-xmas-steps-wood-stairs` | (名前では見つからず) | 3.04 | -27.0 | -1.5 | 33.6 | 0.2 |
| `se-xmas-steps-wood` | 60-app・79-xmas-special | 2.24 | -25.4 | -1.4 | 38.2 | 0.3 |
| `se-xmas-swell-reverse` | (名前では見つからず) | 3.35 | -18.2 | -6.6 | 0.0 | 92.8 |
| `se-xmas-wail-ghost` | (名前では見つからず) | 9.67 | -18.3 | -7.1 | 0.0 | 0.0 |
| `se-xmas-wind-gust-long` | (名前では見つからず) | 6.64 | -23.5 | -11.7 | 0.2 | 0.0 |
| `se-xmas-wind-whistle` | 60-app | 4.24 | -25.4 | -13.5 | 0.0 | 0.0 |

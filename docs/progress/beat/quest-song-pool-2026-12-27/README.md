# ビートクエストの曲のくじに、新曲2曲を足す(2026-12-27・r1226-114・シンキョクくん2)

ビートクエストの技の演奏(攻撃・防御)で流れる曲のくじに「さよならの前に」と「Burning Flower」を足した(27曲 → 29曲)。公開の印は切のまま。モンヒロビートの譜面・解析・点は変えていない。

- 見本の動画: `sayonara-no-mae-ni.mp4`・`burning-flower.mp4`(音つき・約23秒・HARD・攻撃と防御が1回ずつ・自動の手)

## 切り出した所(最初のノーツの時刻)

| 曲 | 数え方 | 所 | 音の出だしが拍に合う割合 | ノーツが音に合う割合 |
| --- | --- | --- | --- | --- |
| さよならの前に | 98 BPM を倍の 196 で数える | 1分13.2秒・1分27.9秒・1分42.6秒・1分54.8秒(サビと、その直前の盛り上がり) | 0.83(いちばん低い所 0.80) | 92% |
| Burning Flower | 132 BPM | 44.8秒・52.1秒・1分10.2秒・1分21.2秒・1分28.4秒(2つのサビと、その前) | 0.91(いちばん低い所 0.79) | 76% |

- 攻撃の演奏は、拍の頭から始まり、最後のノーツが小節の頭に来る。始まりと終わりのどちらでも音が鳴っている所だけを選んだ。防御は、技のランクで長さが変わる(今までの決まり)ので、終わりは小節の頭とは限らない
- Burning Flower の76%は、今までの曲でいちばん低い Emerald Rush と同じ。速い段で、音の無い16分にもノーツを足すため
- 切り出した音の置き場所のずれは、2曲とも 0.00ms。**耳では聴いていない**(波形と時刻で確かめた)。iPhone は確かめていない

## 見つけた事: いつもの解析のままだと、鳴っていない所にノーツが乗る

いつもの解析は、低い響き(ベース・太鼓の胴)の立ち上がりを、打った瞬間より40〜80ms 遅い別の出だしとして拾っていた。さよならの前にのサビは、このため拍に合う割合が 0.7 前後と低く出た。
200Hz より下を除いた音で測り直すと、打つ音は16分ちょうどに集まっていた。くじ専用に測り直す道具 `tools/mode/beat-quest-attack-onsets.js` を作り、この2曲に使った。元からくじにある曲の表は1文字も変えていない。

## 足し忘れの検査

`tools/mode/beat-quest-song-beats-check.js`: 公開中の121曲が、くじに有るか(28曲)、外す理由が書いてあるか(21曲)、返事待ちか(72曲)。新曲がどれにも無ければ赤。返事待ちは増やせない。
控え: `tools/mode/beat-quest-song-skip.json`。くじの29曲のうち1曲(プロ戦闘BGM 2)は、モンヒロビートの曲ではない。

## くじに無い、公開中の曲

どれも足していない。割合は、いつもの解析で曲全体から選んだ所の真ん中の値(同じ基準で選べば変わる)。0.75 未満は外す決まり。

### 足せそうな曲(57曲・0.85 以上)

全編と short ver. の両方がある曲は、足すなら片方だけ。

| 曲 | 速さ(BPM) | 拍子 | 拍に合う割合 |
| --- | --- | --- | --- |
| NNRT | 202 | 4/4 | 1.00 |
| だって、すきだもん… | 208 | 4/4 | 1.00 |
| Beyond the Falling Sky | 194 | 4/4 | 1.00 |
| デュラハンテーマ | 150 | 4/4 | 0.99 |
| The City Beneath the Comets | 167 | 4/4 | 0.99 |
| The City Beneath the Comets short ver. | 171 | 4/4 | 0.99 |
| Reason | 184 | 4/4 | 0.98 |
| Reason short ver. | 184 | 4/4 | 0.98 |
| PARANOiA Revolution | 180 | 4/4 | 0.98 |
| HEROES' HORIZON | 193 | 4/4 | 0.98 |
| Beyond the Falling Sky short ver. | 194 | 4/4 | 0.97 |
| Altar of the World Tree, Beneath the White Night | 164 | 4/4 | 0.97 |
| SIX ÉTERNEL ―愛はひとつじゃない― | 276 | 4/4 | 0.97 |
| Toward the Stars, Paradise or Truth short ver. | 143 | 4/4 | 0.96 |
| ビッグブリッヂの死闘 | 178 | 4/4 | 0.96 |
| 月が満ちる前に | 188 | 4/4 | 0.96 |
| もう一つの世界へ | 188 | 4/4 | 0.96 |
| グルメレース 64 ver. | 187 | 4/4 | 0.95 |
| 月が満ちる前に short ver. | 188 | 4/4 | 0.95 |
| LAMIA | 199 | 4/4 | 0.95 |
| メガロバニア サンズ戦 | 240 | 4/4 | 0.95 |
| SIX ÉTERNEL ドパガキリミックス | 163 | 4/4 | 0.94 |
| Desert Crown | 200 | 4/4 | 0.94 |
| Altar of the World Tree, Beneath the White Night short ver. | 164 | 4/4 | 0.94 |
| 僕たちのページは晴れ模様 | 170 | 4/4 | 0.94 |
| 戦場の疾風 | 140 | 4/4 | 0.94 |
| Grievous Lady | 210 | 4/4 | 0.94 |
| Beyond the Same Sky short ver. | 178 | 4/4 | 0.94 |
| 魔窟の旋律 | 144 | 4/4 | 0.93 |
| Against My Own Shadow | 143 | 4/4 | 0.93 |
| 英雄の証 ミラクル☆ミルクティ版 | 192 | 4/4 | 0.93 |
| 「またね」のあとで | 116 | 4/4 | 0.92 |
| FREEDOM DiVE↓ | 222 | 4/4 | 0.92 |
| ANiMA | 184 | 4/4 | 0.92 |
| Dr.WILY STAGE 1 おっくせんまん版 | 180 | 4/4 | 0.92 |
| DEINOS PHAINEIN | 190 | 4/4 | 0.92 |
| the kiosk beat | 197 | 4/4 | 0.91 |
| Sparkling Pink Overture | 212 | 4/4 | 0.91 |
| Journey | 128 | 4/4 | 0.91 |
| MF × ICHIKA MIX | 169 | 4/4 | 0.91 |
| BLACK SHOUT | 185 | 4/4 | 0.91 |
| crossing field | 179 | 4/4 | 0.91 |
| Beyond the Same Sky | 178 | 4/4 | 0.90 |
| BRAND NEW SKY | 146 | 4/4 | 0.90 |
| Stay With Me ～Locked Fate～ remix | 162 | 4/4 | 0.89 |
| 綺季一閃 ～花雪に舞う詠姫～ | 155 | 4/4 | 0.89 |
| Monster Hero -Another- | 171 | 4/4 | 0.88 |
| Dear Santa short ver. | 200 | 4/4 | 0.88 |
| トリコ | 135 | 3/4 | 0.88 |
| ROSE short ver. | 125 | 4/4 | 0.87 |
| Dear Santa | 200 | 4/4 | 0.87 |
| MŪ：偽りの凱歌 | 189 | 4/4 | 0.87 |
| ROSE | 125 | 4/4 | 0.87 |
| 天翔る翼 | 208 | 4/4 | 0.86 |
| ワルキューレ | 216 | 4/4 | 0.86 |
| Kissからはじまるミステリー | 112 | 4/4 | 0.86 |
| ワルキューレ short ver. | 216 | 4/4 | 0.85 |

### 測り直しか、確かめが要る曲(15曲)

0.75〜0.85 の曲と、登録の速さを直している departure! の2曲。

| 曲 | 速さ(BPM) | 拍子 | 拍に合う割合 |
| --- | --- | --- | --- |
| MAKE ROOM | 155 | 3/4 | 0.85 |
| Kissからはじまるミステリー short ver. | 112 | 4/4 | 0.85 |
| 綺季一閃 ～花雪に舞う詠姫～ short ver. | 155 | 4/4 | 0.84 |
| 禁断のレジスタンス | 180 | 4/4 | 0.83 |
| winter fall | 166 | 4/4 | 0.83 |
| Erfolg | 213 | 4/4 | 0.83 |
| Erfolg ピアノ ver. | 164 | 4/4 | 0.81 |
| Crazy Party Night ～ぱんぷきんの逆襲～ full ver. | 128 | 4/4 | 0.81 |
| winter fall short ver. | 166 | 4/4 | 0.79 |
| Stay With Me ～Locked Fate～ | 170 | 4/4 | 0.78 |
| Monster | 135 | 4/4 | 0.77 |
| 風がそよぐ場所 | 119 | 4/4 | 0.76 |
| Crazy Party Night ～ぱんぷきんの逆襲～ | 128 | 4/4 | 0.75 |
| departure! | 156 | 4/4 | 0.72 |
| departure! short ver. | 156 | 4/4 | 0.71 |

### 外す理由がある曲(21曲)

- 同じ曲の別の長さの版が、くじに有る: SAD SONG short ver.・light player short ver.・Rebellion ～Beyond the Lock～ short ver.・RPG short ver.・Midnight Studio short ver.・Hopes and Dreams short ver.・Battle #5・Glass Crown short ver.・Sweet trap or spicy bullet short ver.
- 拍に合う割合が 0.75 未満: Close To Your Heart 0.74・4U ～ひたすら～ 0.73・only my railgun 0.61・Stay With Me ～Locked Fate～ short ver. 0.71・Monster short ver. 0.70・Wrath of the Thorn King 「茨の王の怒り」 0.68・サウダージ 0.70・サウダージ short ver. 0.71・MEGALOVANIA 大乱闘スマッシュブラザーズver 0.69・英雄の証 戦闘版 0.75・グルメレース DX ver. 0.71・きみ待ち♡ループ 0.70

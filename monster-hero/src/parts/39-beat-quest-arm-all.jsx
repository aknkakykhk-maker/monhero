// ── ビートクエストの28体(モッチー・ライガー・スエゾーのほか)の技の表。3体の表は 39-beat-quest-arm.jsx の BEAT_QUEST_ARM_TRIAL ──
// 調整はこのファイルだけで済む:
//   数字の段を直す   … BEAT_QUEST_ARM_GRADES の1行(同じ段を使う技の全部に効く)
//   1つの技を替える … BEAT_QUEST_ARM_ALL の1行。「武器+系統  効果.重さ  技ランク1/2/3/4 の名前」
//   自分の技2つ     … BEAT_QUEST_ARM_ALL_OWN。「番号 名前 威力/ガッツ 効果 効果量 続くラウンド」を「|」で2つ
// 決まり(tools/mode/beat-quest-arm-all-check.js が見る): 1つの技に効果は1つ / 1体の中で名前を2回使わない / 同じ効果の武器どうしで完全に負ける物を作らない /
//   相方が要る効果(強化を延ばす・弱体に強い など)は、その種族が自分で相方をかけられる時だけ付ける / 持てない種類は、お話でもらう武器の分だけ
const BEAT_QUEST_ALL31_ON = typeof window !== 'undefined' && window.__mhBeatQuestAll31 === true; // 公開の印(社長の合図まで切)。切の間は、28体は前の技の表のまま
// 効果.重さ  続くラウンド  技ランク1〜4の 威力/ガッツ/効果量。並びは3体の表と同じ段(点検済み 12/30)。a が軽く、b・c…が重い。z は味方だけを助ける技(威力0)
const BEAT_QUEST_ARM_GRADES = Object.freeze(Object.fromEntries(`
first.a t0 12/16/20 16/20/25 22/26/30 30/34/35
first.b t0 12/16/20 17/21/25 23/27/30 31/35/35
first.c t0 14/19/20 19/24/25 26/30/30 35/38/35
pierce.a t0 12/16/15 17/21/20 23/27/25 31/35/30
pierce.b t0 14/18/15 19/23/20 26/29/25 35/37/30
crit.a t0 9/13/25 14/18/30 19/24/35 26/32/40
crit.b t0 10/14/25 15/19/30 20/25/35 27/33/40
crit.c t0 12/16/25 17/21/30 23/27/35 31/35/40
crit.d t0 13/17/25 18/22/30 24/28/35 32/36/40
crit.e t0 14/19/25 19/24/30 26/30/35 35/38/40
crit.f t0 16/21/25 21/26/30 28/32/35 38/41/40
perWeak.a t0 11/15/10 16/20/15 22/26/20 30/34/25
perWeak.b t0 12/16/10 17/21/15 23/27/20 31/35/25
perWeak.c t0 13/18/10 18/23/15 24/29/20 32/37/25
vsDefDown.a t0 15/20/15 20/25/20 27/31/25 36/39/30
vsDefDown.b t0 13/18/15 18/23/20 24/28/25 32/35/30
spendBuff.a t0 14/19/20 19/24/25 26/30/30 35/38/35
spendWeak.a t0 13/17/20 18/22/25 24/28/30 32/36/35
comboUp.a t0 7/10/15 10/13/15 14/18/15 19/24/15
comboUp.b t0 9/13/15 12/16/15 17/22/15 23/29/15
drain.a t0 11/17/15 16/22/20 22/28/25 30/36/30
drain.b t0 14/21/15 19/26/20 26/33/25 35/42/30
defDown.a t2 10/14/10 15/19/15 20/25/15 27/33/20
defDown.b t2 12/16/10 17/21/15 23/26/15 31/34/20
defDown.c t2 14/18/10 19/23/15 26/29/15 35/37/20
defDown.d t2 15/18/10 19/22/15 24/27/15 33/36/20
defDown.e t2 17/22/10 22/27/15 29/33/15 39/42/20
atkDown.a t2 9/15/15 14/20/20 19/26/25 26/34/30
atkDown.b t2 11/16/15 16/21/20 22/27/25 30/35/30
atkDown.c t2 8/17/20 13/22/25 17/27/30 23/35/35
atkDown.d t2 10/16/15 15/21/20 20/26/25 27/34/30
elWeak.a t2 13/17/15 18/22/20 24/28/25 32/36/30
elWeak.b t2 14/19/15 19/24/20 26/30/25 35/38/30
stagger.a t0 10/15/25 15/20/30 20/26/35 27/34/40
stagger.b t0 11/16/25 16/21/30 22/27/35 30/35/40
stagger.c t0 12/17/25 17/22/30 23/28/35 31/36/40
stagger.d t0 13/18/25 18/23/30 24/29/35 32/37/40
stagger.e t0 14/19/25 19/24/30 26/30/35 35/38/40
stagger.f t0 16/21/25 21/26/30 28/32/35 38/41/40
longWeak.a t0 12/16/1 17/21/1 23/27/2 31/35/2
longBuff.a t0 11/14/1 16/19/1 22/25/2 30/33/2
calm.a t0 13/16/20 18/21/25 24/27/30 32/35/35
calm.b t0 11/14/20 15/18/25 20/23/30 27/30/35
cover.a t2 7/14/30 12/19/40 16/25/50 22/33/60
cover.c t2 10/14/30 15/19/40 20/25/50 27/33/60
teamGuts.a t0 11/15/10 16/20/15 22/26/20 30/34/25
teamGuts.b t0 14/18/10 19/23/15 26/29/20 35/37/25
atkUp.a t2 12/17/10 17/22/15 23/28/20 31/36/25
cover.z t3 0/14/35 0/18/45 0/23/60 0/28/75
atkUp.z t2 0/14/15 0/18/20 0/22/25 0/29/35
defUp.a t3 0/16/15 0/21/20 0/26/25 0/34/35
defUp.b t3 0/19/20 0/23/25 0/30/35 0/38/45
wall.a t0 0/16/25 0/21/35 0/27/45 0/35/60
regen.a t3 0/16/5 0/21/7 0/26/9 0/34/12
regen.b t4 0/16/4 0/21/6 0/27/8 0/35/11
heal.a t0 0/16/12 0/21/16 0/26/20 0/33/26
heal.b t0 0/20/15 0/26/20 0/32/25 0/41/33
heal.c t0 0/14/10 0/18/13 0/23/17 0/29/22
revive.a t0 0/16/20 0/21/30 0/27/40 0/35/55
reload.a t0 17/24/1 23/30/1 31/37/1 41/46/1
reflect.a t0 6/13/25 9/18/30 13/25/35 18/32/40
lastStand.a t0 0/30/1 0/28/1 0/26/1 0/24/1`.trim().split('\n').map((l) => {
  const [key, turns, ...r] = l.split(' ');
  return [key, Object.freeze({ fx: key.split('.')[0], turns: Number(turns.slice(1)), rows: r.map((x) => x.split('/').map(Number)) })];
})));
const BEAT_QUEST_ARM_ALL_OWN = Object.freeze({
  KenshiMocchi: 'kenshimocchi_o01 エッジもんた 15/13|kenshimocchi_o02 もちき・リープ 17/21 crit 30',
  Mitarashi: 'sk-0402 もんた 13/13|sk-0401 もちき 19/24 crit 25',
  Ham: 'sk-0339 ワン・ツー 8/10|sk-0338 飛び蹴り 11/15 crit 20',
  Golem: 'sk-0293 でこぴん 15/19|sk-0292 のびーるパンチ 16/22 stagger 30',
  Pixie: 'sk-0260 はり手 6/8|sk-0258 レイ 9/13 crit 30',
  Mia: 'sk-0260 はり手 7/8|sk-0259 サンダー 8/11 atkDown 20 2',
  Pandora: 'pandora_o01 デュアルスラップ 8/8|pandora_o02 ルミナスレイ 12/17 crit 30',
  Monol: 'sk-0513 体当たり 10/9|sk-0512 たおれこみ 14/15 stagger 20',
  Oboro: 'sk-0447 つっつき 17/12|sk-0448 根っこ 20/17 drain 20',
  Plant: 'sk-0447 つっつき 15/10|sk-0448 根っこ 16/15 drain 25',
  Zan: 'sk-0797 シングルショット 15/15|sk-0591 ミラージュシフト 16/20 pierce 25',
  Eiki: 'eiki_o01 桜牙 15/22|eiki_o02 花裂き 16/27 pierce 20',
  Ark: 'sk-0125 神剣よ断罪を下せ 14/16|sk-0111 我が瞳の真理を見よ 15/21 defDown 15 2',
  Iblis: 'sk-0125 神剣よ断罪を下せ 15/16|sk-0111 我が瞳の真理を見よ 16/21 atkDown 15 2',
  Floriel: 'sk-0125 雪芽よ闇に灯れ 13/16|sk-0111 風花よ宵を斬り裂け 14/21 defDown 10 2',
  Snegurochka: 'sk-0477 アイスブレード 9/11|sk-0476 アクアウィップ 11/16 stagger 35',
  Undine: 'sk-0477 アイスブレード 12/11|sk-0476 アクアウィップ 13/16 stagger 30',
  Yaobikuni: 'sk-0477 アイスブレード 10/11|sk-0476 アクアウィップ 13/16 stagger 30',
  Yggdrasil: 'sk-0576 頭突き 15/12|sk-0573 空中脳天撃 20/18 pierce 25',
  MelWhip: 'sk-0576 頭突き 13/10|sk-0573 空中脳天撃 14/16 pierce 20',
  Melody: 'melody_o01 ぞうさん頭突き 15/10|melody_o02 ピアノパラソル脳天撃 16/17 stagger 25',
  Kuromy: 'kuromy_o01 バク頭突き 15/10|kuromy_o02 バク空中落下プレス 16/17 stagger 25',
  Illumine: 'sk-0040 プラズマ 8/12|sk-0039 ヴェノムエッジ 13/17 atkDown 15 2',
  Dreamy: 'sk-0040 プラズマ 8/12|sk-0039 ヴェノムエッジ 13/17 atkDown 15 2',
  Kyubi: 'sk-0005 ひっかき 7/11|sk-0004 ひのこ 19/15 defDown 10 2',
  Orihime: 'sk-0005 ひっかき 7/11|sk-0004 ひのこ 19/15 defDown 10 2',
  Ghost: 'sk-0065 ソウルビーム 10/14|sk-0066 ピコピコハンマー 13/19 defDown 15 2',
  Spooky: 'sk-0065 ソウルビーム 9/14|sk-0066 ピコピコハンマー 17/20 defDown 20 2',
});
const BEAT_QUEST_ARM_ALL = Object.freeze({
  KenshiMocchi: `
sword1 first.b 一の太刀もち/踏みこみ十字/ホリゾンタル・スクエア/二刀の先駆け
sword2 cover.c 交差受け/背中合わせの剣/黒衣の盾/守り抜く二刀
sword3 crit.b もち肌の見切り/刃先そろえ/ガッチョスラント/黒き閃き
katana1 spendBuff.a 鞘鳴り/抜けば黒刃/居合もちなぎ/ジ・エクリプス
katana2 pierce.a 薄刃通し/継ぎ目斬り/夜を裂く一刀/ヴォーパル・ストライク
greatsword1 vsDefDown.a 重ね両断/のし斬り/崩れ目狙い/スターバースト・ストリーム
greatsword2 stagger.e 柄で小突く/大刀もち返し/押し切り二段/漆黒の大旋風
dagger1 perWeak.a 影縫いの針/逆手もち突き/追い詰める短剣/ナイトメア・レイド
dagger2 calm.a 忍び足もち/気配断ち/残り香だけ/闇に溶ける剣士
spear1 pierce.b 一歩もち突き/跳びこみ一閃/ソニック・リープ/星まで届く剣先
spear2 atkDown.b 小手打ち/手首返し/剣を巻き取る/武器落とし
spear3 longBuff.a 構え直し/息をつなぐ/剣舞の続き/終わらぬ舞台
axe1 defDown.d 兜もち割り/まな板斬り/バーストもっさま/鎧くずし大上段
axe2 crit.e 力こぶの一刀/エアリアルもっちゃん/急降下斬り/断ち切る黒鉄
chakram1 drain.a 鍔鳴り飛ばし/刃の輪舞/デュアル・サーキュラー/双円の嵐
chakram2 longWeak.a 絡む黒帯/ほどけぬ剣筋/ブラック・チェイン/影の輪縛り
chakram3 spendWeak.a つけ入る刃/隙間拾い/弱り目斬り/ブラック・テンペスト
bow1 crit.c 小太刀投げ/矢より早く/枝垂れクロス/黒桜の一矢
gauntlet1 defDown.a つば競り合い/押しこみ十文字/ガッチャー・クロス/鉄壁はがし
gauntlet2 defUp.b 左右の門構え/マントの幕/円陣もち組み/不落の剣陣
flag1 lastStand.a 剣士の旗印/退かぬ誓い/折れない心/夜桜の旗印
bell1 regen.a もち鈴の休息/傷口の手当て/焚き火の見張り/夜明け前の眠り
fan1 defUp.a 剣風よけ/桜色の幕/渦巻く切っ先/剣の結界
flute1 heal.b 草笛ひと息/宿屋の子守歌/桜の下で一休み/剣士たちの凱歌
hammer1 stagger.c みねうち/もっさんスピン/剣の腹で強打/岩をも砕く柄
whip1 atkDown.a 帯さばき/峰で払う/足元すくい/蛇腹の黒剣
scythe1 drain.a もち分けの刃/喰らう切っ先/黒桜吹雪/命を刈る満月
claw1 comboUp.b 爪も剣のうち/黒手袋の連撃/研いだ指先/夜を刻む十本
tome1 perWeak.b 剣術の入門書/弱点の書きこみ/黒表紙の奥義/読み終えた剣筋
stick1 crit.d 菜箸さばき/両手の木刀/刃のない剣/音より早い二打
staff1 first.c 仕込み杖/杖の間合い/抜く手も見せず/旅の剣士の一振り`,
  Mitarashi: `
axe1 vsDefDown.a 薪割りもち/竜の爪とぎ/もっさま/釜の蓋割り
axe2 defDown.d たれ落とし/焦げ目割り/熱々のし掛かり/鎧も溶ける一撃
hammer2 stagger.e 尾でずしん/もっさん/ごろ寝プレス/地響き大暴れ
hammer1 crit.e 勢い任せ/目をつむって一発/力こぶ全開/まぐれの大当たり
greatsword1 spendBuff.a たぎる醤油/湯気立つ大振り/煮詰めた怒り/超炎モッチ砲ゴッド
greatsword2 stagger.d もち圧/超モッチ砲2/逃げ場なし/竜巻もち返し
claw1 crit.c 焼き爪/香ばしい三本線/ガッチャー/身勝手のモッチ砲 兆
claw2 drain.a つまみ食いの爪/串ごとがぶり/おかわり寄こせ/皿まで食らう竜
gauntlet1 defUp.b 腹で受け止める/鱗の構え/重なる鱗/守り竜の仁王立ち
gauntlet2 atkUp.a 気合いの雄叫び/尾打ち鳴らし/火を付ける檄/暴れ竜の号令
spear1 pierce.a 串打ち/四つ玉通し/モッチ砲/竹串つらぬき
spear2 first.b 飛び出しもち/焼き立て直行/開口一番の炎/先走る竜
spear3 defDown.a 熱い鼻息/つや出し/火の粉吹雪/焼きごて一筋
stick1 comboUp.a だんごの拍子/手拍子もち竜/祭りやぐら/三三七の火柱
stick2 teamGuts.a 差し入れだんご/熱い声援/屋台の活気/縁日の大騒ぎ
sword1 perWeak.c ガッチョ/傷に醤油/焦げ跡狙い/竜の追い回し
sword2 cover.c 割って入る尾/翼のひさし/背びれの壁/逆鱗に触れるな
sword3 crit.a かすり焼き/早焼き一閃/炙り斬り/火花散る牙
whip1 atkDown.a 粘つくたれ/とろみ絡め/枝垂れ炎/甘辛地獄
whip2 longWeak.a 糸引く尾/焦げ付き/後引く甘さ/消えない残り火
katana1 crit.d 熱刀もち切り/陽炎の一刀/逆鱗斬り/身勝手のモッチ砲 極
katana2 pierce.b 鋭い湯切り/薄焼き斬り/鋼も切れる尾/超蒼炎モッチ砲
cannon1 reload.a ひと吹き/大モッチ砲/超モッチ砲/火山もち噴火
knuckle1 comboUp.b もち拳/ずんぐり連打/もっちゃん/止まらぬ暴れ腕
bell1 regen.a ほっと番茶/湯のみの温もり/炭火のうたた寝/囲炉裏の夜
fan1 defUp.a 煙幕うちわ/翼であおぐ/熱風の壁/炎の輪の中
flute1 heal.b 甘だれの香り/団子屋の口笛/夕焼け帰り道/満腹の大あくび
scythe1 spendWeak.a 焼き残し狩り/超モッチ砲3/とどめの大口/草原を焼く尾
dagger1 defDown.c 竹串二刀/焦げ皮はがし/もち生地切り/竜鱗も裂く串
chakram1 stagger.b くるくる団子/焼き網投げ/竜巻みたらし/火の輪もち
tome1 heal.a 団子の作り方/秘伝のたれ帳/おばあの献立/焼き上がりの頁
bow1 elWeak.b 火矢もち/赤熱の一射/油したたる矢/竜の息吹矢
staff1 crit.b 火かき棒/かまどの一突き/煙突ぬけ/噴火の杖`,
  Ham: `
gauntlet1 crit.c 正拳/肘打ち/みぞおち狙い/会心の右拳
gauntlet2 stagger.b 掌底/鼻っ柱はじき/顎先ゆらし/紙一重の気迫
claw1 pierce.a 二本指突き/点穴/瞬撃/鉄をも通す指
claw2 perWeak.a 傷口なぞり/痛い所突き/古傷ひらき/見抜いた急所
dagger1 crit.a 裏拳小突き/死角の一打/バックナックル/まばたき百打
dagger2 comboUp.a 先手必勝/踏みこみ正中線/間合い詰め/開始直後の拳
stick1 defUp.a 息吹/丹田の気/稽古の続き/師範代の気合い
stick2 teamGuts.b 押忍の一声/道場の礼/円陣の気合い/マジワンツー
chakram1 stagger.a 足払い/回し蹴り/軸足の旋回/独楽ハムスター
chakram2 spendWeak.a 崩れた所へ膝/畳みかけ/後ろ蹴り/旋風脚の仕上げ
chakram3 calm.a 残心/一歩退く/煙に巻くおなら/無の境地
axe1 pierce.b 手刀割り/瓦十枚/暗けい/内から響く拳
axe2 crit.e かかと落とし/飛び込み鉄槌/ドラゴンキック/天から降る踵
hammer1 stagger.d 頭突き一番/体重を乗せる/ドラゴンパンチ/山を揺らす拳
hammer2 defDown.b 帯を崩す/小手砕き/受け手はがし/構え総崩れ
spear1 first.b 飛びこみ膝/早駆け前蹴り/超飛び蹴り/稲妻より速い足
spear2 defDown.c 足裏の杭/胴突き蹴り/壁抜き回転蹴り/大木を折る脛
spear3 longWeak.a しつこい下段/痺れ残し/追い打ち三段/立たせぬ連脚
whip1 atkDown.a おなら/目にしみる風/大放屁/息もできない霧
whip2 atkDown.b しっぽびんた/足がらみ/後ろ回し払い/力を抜く極意
katana1 spendBuff.a 溜め正拳/一呼吸/気を練る/超暗けい
katana2 drain.a 気を奪う手刀/息を吸う間/巡る気の一打/無心の一撃
knuckle1 comboUp.b 突き三つ/ワンツー/デンプシーロール/限界突破の乱打
bell1 heal.a 湯上がり牛乳/包帯ぐるぐる/ひまわりの種/師匠の丸薬
fan1 stagger.c 風圧拳/砂かけ/空気の壁打ち/竜巻正拳
flute1 atkDown.c フラフラダンス/酔いどれ足/千鳥の拳/読めない足運び
greatsword1 vsDefDown.a 大振り右拳/がら空き胴/渾身の飛び回し/道場破り
scythe1 drain.a 巻き取り投げ/気を吸う掌/超放屁/生気抜き
sword1 perWeak.b 手刀の追撃/斜め打ち下ろし/打ちこみ稽古/見切った太刀筋
tome1 defDown.e 秘伝の巻物/型のおさらい/守り崩しの章/奥義書ごと打つ
bow1 crit.b 遠当て/気を射る拳/弓引きの構え/百歩先の的
staff1 perWeak.c 棒術いろは/足元を払う棒/脇腹へ石突き/乱れ六尺棒`,
  Golem: `
hammer1 stagger.d 拳骨/のしのし踏みつけ/フライングプレス/地割れ踏み
hammer2 crit.e 岩頭突き/石つぶし/丸太の一振り/山頂からの一撃
gauntlet1 crit.b パンチ/大きな拳固め/押し出し/大パンチ
gauntlet2 cover.z 石壁の背中/岩陰に入れ/両腕の屋根/動かざる山
axe1 defDown.d チョップ/岩盤割り/ハエタタキ/大ハエタタキ
axe2 pierce.b 楔打ち/石切り/地層抜き/隕石落とし
greatsword1 vsDefDown.a 岩投げ/両手で石柱/大岩落とし/銀河破壊
greatsword2 spendBuff.a 腕ぶん回し/力溜め/渾身の土砂崩れ/怪力の大開放
stick1 atkUp.a 足踏み応援/地鳴り太鼓/石の行進/大地の鼓動
stick2 teamGuts.a 小石の拍子/のんびり歌/峠の休憩/山びこ太鼓
spear1 stagger.a 突っ張り/肩からどん/ぐるぐるアタック/超ぐるぐるアタック
spear2 pierce.a 指一本/岩の杭/長い腕/城壁抜き
spear3 defDown.b 土ならし/ひび入れ/揺さぶり/地盤沈下
chakram1 perWeak.b キック/転がる石/追いかけ岩/大キック
chakram2 atkDown.a 砂ぼこり/足止めの石/どしん着地/落石注意
chakram3 longWeak.a 重しの輪/抜けない泥/岩の枷/化石になる眠り
scythe1 drain.a 土の恵み/苔むす腕/根を張る巨体/土を飲む根
scythe2 spendWeak.a ひびに一打/崩れ落とし/竜巻アタック/超竜巻アタック
cannon1 reload.a 小岩投げ/げんこつ飛ばし/火山弾/巨岩砲
knuckle1 comboUp.b 大でこぴん/左右ごつごつ/合掌/連続岩盤打ち
bell1 regen.a 日なたぼっこ/湧き水/温石/苔の寝床
fan1 defUp.a 手のひらの傘/石垣/両手の囲い/難攻不落の砦
flute1 heal.b 洞窟の風音/せせらぎ/木漏れ日の岩場/谷間のこだま
katana1 crit.d 手刀落とし/大岩一刀/石火の一振り/静かな居合拳
sword1 longBuff.a 石柱斬り/鉱石の刃/磨いた一枚岩/千年かけた剣
whip1 atkDown.b 腕ぶらん/地面を叩く/鎖の岩球/押さえこむ巨腕
dagger1 vsDefDown.b つまんだ小刀/岩目を読む/すき間へ差しこむ/一点くずし
claw1 atkDown.c そっと握る/五本の溝/わしづかみ/離さない両手
tome1 defUp.b 石板を立てる/刻まれた掟/古い碑文/千年の石の書
bow1 crit.f 弦が切れそう/石の矢/力いっぱい引く/流れ星の大岩
staff1 stagger.e 杖でごつん/折れた石柱/地面にどすん/山を起こす杖`,
  Pixie: `
staff1 pierce.b 小さな灯/光の針/ギガレイ/城も貫く光
staff2 defDown.a いたずら呪文/ほころぶ魔法陣/かくれんぼ破り/丸見えの守り
tome1 drain.a ゆびきりの魔法/ディープキッス/魔法陣のいたずら/まるごといただき
tome2 elWeak.a 弱点の頁/属性あばき/禁書のささやき/真名の呪文
bow1 crit.c 光の矢/メガレイ/流れ星射ち/テラレイ
whip1 stagger.b サンダー/びりびり鞭/ギガサンダー/雷雲のむち打ち
whip2 atkDown.a おどかし魔法/足元の稲妻/くすぐり魔法/こびと変身の呪文
dagger1 first.b バン/先制の火花/瞬きの魔弾/一番乗りの爆発
dagger2 perWeak.a つねり/意地悪な針/泣きどころ/涙目の一押し
spear1 pierce.a 羽ばたき突き/ライトニング/雲間の一条/夜空を縫う雷
spear2 crit.d 飛び立ち蹴り/空からの奇襲/最速の魔弾/翼の先駆け
spear3 stagger.a しびれ針/感電の槍/避雷針/落ちる蒼雷
scythe1 spendWeak.a 弱みにつけこむ/刈り取る光/テラバン/堕ちた三日月
scythe2 perWeak.b 闇夜の爪跡/追い詰める翼/逃げても無駄/小悪魔の収穫
baton1 atkUp.z ご機嫌な合図/応援ウインク/翼の贈り物/真夜中のお茶会
baton2 stagger.d 指先の電気/タクトの火花/ギガライトニング/雷の楽団
fan1 defUp.a 翼のカーテン/光の屈折/まやかしの羽/妖精の隠れ家
fan2 calm.a 知らん顔/煙に消える/後ろにいるよ/透明な微笑み
chakram1 longWeak.a 魔法の輪/解けない呪い/無限ループ/ドラゴ・ノヴァ
chakram2 crit.a 光輪とばし/跳ね回る光/七色の軌道/星屑の環
chakram3 atkDown.b ハイキック/宙返り退避/影武者/夜霧の翼
mirror1 reflect.a お返しの光/合わせ鏡/コズミッグバン/逆さまの世界
axe1 defDown.d 光の斧/割れた結界/魔法障壁割り/天地返しの光
bell1 heal.a なげキッス/すずらんの音/きらきらの粉/満月の祝福
flute1 heal.b 夜風の笛/羽休め/ヒールレイド/妖精たちの夜会
gauntlet1 cover.c 羽で受ける/身代わりの幻/魔弾の相殺/手出しは無用
greatsword1 vsDefDown.a 光の大剣/すきありですよ/焼き切る閃光/ビッグバン
hammer1 stagger.e おもちゃの金づち/おでこに一発/重力の呪文/星を落とす指
katana1 spendBuff.a 魔力の抜刀/光を溜めて/解き放つ一閃/全魔力の刃
sword1 longBuff.a 光刃一つ/重ねがけ/舞う光剣/終わらない魔法
claw1 crit.e ちび悪魔の爪/ひっかき傷/爪に魔力/夜を引き裂く爪
stick1 elWeak.b 星のばち/ぽんぽん魔法/虹色の太鼓/満天のドラム`,
  Mia: `
bow1 crit.c 高音の矢/メロディレイ/音符の速射/テラメロディ
flute1 heal.b ヒールソング/そよ風の旋律/客席への贈り物/涙のバラード
flute2 revive.a 起床ラッパ/アンコールの声/もう一曲お願い/復活ライブ
bell1 atkDown.a なげキッス/聞きほれる鐘/アンコールキッス/会場総立ち
bell2 heal.a 水分補給/楽屋の差し入れ/優しいハミング/虹色の歌声
baton1 atkUp.z 手拍子お願い/サビ前の合図/メガメロディ/熱狂の指揮
baton2 teamGuts.b 合いの手/三三七拍子/客席あおり/ギガメロディ
spear1 pierce.a マイクスタンド/ライトニング/突き抜ける高音/天まで届く歌
spear2 first.b 一曲目の勢い/出囃子ダッシュ/開演の一撃/幕開けの雷
spear3 stagger.a 音割れ/大音量の壁/ハウリング/轟くアンプ
dagger1 perWeak.a ハミング/耳に残る歌/口ずさむ毒/頭から離れない
dagger2 crit.a 早口の歌/息つぎなし/刻む十六分/超絶技巧
claw1 crit.d ハイキック/爪弾き/弦をはじく爪/野性の歌姫
claw2 drain.a アイコンタクト/歓声を力に/喝采を浴びる/客席まるごと
sword1 stagger.c サンダービート/痺れる重低音/ギガサンダー/揺れる床
sword2 longBuff.a 歌いながら斬る/間奏の舞/転調の剣/終わらない公演
sword3 cover.c 前に出る歌い手/照明を背に/ファンは守る/ここは任せて
chakram1 longWeak.a 繰り返す旋律/輪唱/回るレコード/無限リピート
chakram2 elWeak.a 音色合わせ/共鳴さがし/弱点の和音/響き合う波長
chakram3 calm.a 舞台袖へ/暗転の合図/早着替え/幕間の静けさ
whip1 atkDown.b ケーブルさばき/五線譜の縄/しびれる余韻/ビッグバンライブ
whip2 spendWeak.a とどめのサビ/畳みかける歌/会場ごと飲む/ノヴァ・フィナーレ
flag1 lastStand.a 応援旗/千秋楽の意地/声が枯れても/歌は終わらない
axe1 defDown.d ギターで一発/テラボイスバン/ボイスバン/防音壁こわし
fan1 defUp.a 声の防壁/客席の歓声/ペンライトの海/音の要塞
gauntlet1 defUp.b 肩を組もう/円陣の掛け声/手をつなごう/一体になる会場
greatsword1 vsDefDown.a 巨大マイク/盛り上がり所/コズミックライブ/最高潮の一振り
hammer1 stagger.d 太鼓の一打/足踏みリズム/ドラムソロ/ギガライトニング
katana1 spendBuff.a 息を吸いこむ/溜めて歌う/渾身のロングトーン/魂の絶唱
scythe1 drain.b 追加公演の刃/拍手を刈る/声援の収穫/伝説の一夜
tome1 elWeak.b 歌詞カード/楽譜めくり/音色の辞典/幻の名曲集
stick1 first.a カウント出し/速い前奏/走り出す拍/幕が上がる音
staff1 comboUp.b スタンドマイク/こぶし回し/高まる声援/総立ちの杖`,
  Pandora: `
staff1 elWeak.a 光と闇の天秤/片翼の祈り/セイクリッドレイ/表と裏の審判
staff2 pierce.a 白い光条/黒い稲光/デュアルバン/天界を抜く光
bell1 defDown.a デュアルキッス/ないしょ話/甘い嘘/揺れる二つの心
bell2 heal.a 白衣の私/白い羽根/優しい方の私/光の祝福
scythe1 spendWeak.a 告白の刃/罪を数える/ダイスキライライ/裁きの二枚刃
scythe2 drain.a 黒い羽根/光も闇も一口/飲みこむ闇/堕天の晩餐
tome1 wall.a 封じた小箱/開けてはだめ/鎖の封印/最後に残る希望
tome2 crit.d 禁じ手/箱の隙間/カオスコズミック/災いの蓋が開く
sword1 stagger.c ナイトサンダー/黒刃の雷/表裏の連撃/夜を呼ぶ剣
sword2 cover.c 白翼の盾/黒翼の盾/二人で受ける/離れない二人
sword3 longBuff.a 光を継ぐ/交代の合図/二重奏の剣/混ざり合う光
bow1 pierce.b ホーリーライトニング/アビスサンダー/アストラルクロスレイ/カオスメガレイ
whip1 atkDown.b ダークライトニング/茨のリボン/大好きの鎖/黒いリボン
whip2 longWeak.a 赤い糸/ほどけない約束/やきもちの糸/ずっと一緒の輪
greatsword1 vsDefDown.a 羽ばたく大剣/迷わぬ一振り/心の隙間/エクリプスノヴァ
greatsword2 stagger.e 振り下ろす翼/怒った方の私/ツインビッグバン/世界を分ける剣
fan1 atkDown.a エクリプスキッス/扇の陰の笑み/まどろむ瞳/夢と現の境
fan2 defUp.a 白と黒の羽衣/翼を重ねて/光闇の帳/楽園の門
spear1 crit.e 一途な槍/セラフキック/アビスレイド/心臓を射抜く愛
spear2 first.b 先に言わせて/一目ぼれ/光速の返事/待てない二人
spear3 defDown.d 鍵穴突き/心の扉/封印破り/箱の中身拝見
mirror1 reflect.a 鏡の中の私/左右逆の笑み/映らない影/もう一人の自分
axe1 vsDefDown.b 箱こじ開け/泣き顔割り/隠し事は無し/楽園追放
flute1 heal.b 天使のアリア/木漏れ日の羽/祝福の調べ/許しの歌
gauntlet1 cover.z 両手で包む/片方が盾に/手を離さない/大切な人の盾
hammer1 stagger.d 鉄槌の天使/叱る悪魔/目覚めの鐘/審判の槌音
katana1 spendBuff.a 光を収める/闇を抜く/双極の居合/白黒つける一刀
dagger1 drain.b 小さな隠し事/赤いしずく/甘い毒/命を分けて
chakram1 comboUp.b 白い輪投げ/黒い輪投げ/追いかけ合う輪/終わらない輪舞曲
claw1 crit.b 爪を塗る夜/すねた指先/手加減なし/本気の悪魔爪
stick1 perWeak.c 封印を叩く/震える錠前/重なる一打/箱が鳴く夜`,
  Monol: `
tome1 wall.a 黒い面/刻まれた文字/ファームアルファ/絶対不動の碑
tome2 atkDown.b 解読不能/頭痛の碑文/目が回る模様/忘却の石板
hammer1 stagger.f 大たおれこみ/真下にご注意/超たおれこみ/天からの墓標
hammer2 cover.c 立ちふさがる/そびえ立つ/重なる石影/千年の壁
axe1 defDown.d 角でごつん/縦割り/面取り/岩をも割る角
axe2 pierce.b 針ぶっ刺し/一点荷重/超針ぶっ刺し/底なしの重み
greatsword1 vsDefDown.a のしかかる影/平たく伸ばす/トリオビームZ/トリオビーム∞
greatsword2 stagger.e 横倒し/将棋倒し/転がる巨石/世界が傾く
staff1 elWeak.b 光る文様/波長合わせ/トリオビームX/古代の解析
staff2 crit.e 黒い点/三点照射/トリオビームY/収束する光
bell1 atkDown.a サケビ声/低いうなり/超おんぱ/耳鳴りの底
bell2 regen.a 冷たい石肌/静かな共振/眠る遺跡/悠久の時
chakram1 defDown.b 怪光線/浮遊する輪/不可解な軌道/空間のゆがみ
chakram2 perWeak.a 後ろにもいる/増えている/囲まれている/視界の全て
chakram3 calm.a ただの石です/背景になる/最初からいない/無
baton1 atkUp.z 整列/無言の指示/起動の合図/全機能解放
baton2 longWeak.a わらわら/同じ言葉/終わらない列/繰り返す悪夢
sword1 longBuff.a 磨かれた断面/フォームガンマ/変形の維持/完全なる直線
sword2 spendBuff.a 折り畳み/一枚に戻る/圧縮/全質量の一閃
sword3 crit.f 針かみつき/薄い一辺/見えない角度/境界線
spear1 first.c すでに目の前/瞬間直立/予告なし/時を飛ばす石
spear2 perWeak.c 2連アタック/反復する突き/3連アタック/逃げ場の計算
spear3 defDown.a 小さな亀裂/細い侵入/内部崩壊/風化
cannon1 reload.a 欠片とばし/無音の砲撃/垂直落下/巨石、発射
fan1 defUp.a 四方の壁/影の下へ/密閉/時の止まる部屋
flute1 heal.b 石の鼓動/低周波/地の底の歌/目覚めの和音
gauntlet1 cover.z 盾になる石/正面で受ける/全方位防御/傷一つ無し
katana1 pierce.a 面と面の間/切断面/ずれる空間/次元の断層
scythe1 drain.a 熱を奪う/吸いこむ黒/光も逃がさない/終着点
whip1 atkDown.d 重圧/足が進まない/押しつぶす空気/動けぬ理由
dagger1 first.a 影から角/一枚の刃/音のない接近/いつの間にか傷
claw1 vsDefDown.b 尖った破片/三本の直線/表面をえぐる/遺跡の爪痕
stick1 atkDown.c 石を打つ音/一定の間隔/頭に響く拍/止まらない低音
bow1 spendWeak.a 狙点の固定/黒い矢印/必中の計算/宇宙からの一射`,
  Oboro: `
fan1 defUp.a 葉の陰/花びらの幕/夜霧の庭/眠れる森の壁
fan2 stagger.f キンプン/くしゃみ誘い/舞う花の粉/目が覚めぬ粉
whip1 drain.b 根の鞭/絡めて吸う/コンビネーション/底なしの根
whip2 atkDown.a まとわる蔓/足首つかみ/ほどけぬ茎/眠気の蔓草
bell1 atkDown.b 花粉/鼻をくすぐる/重いまぶた/夜咲きの香り
bell2 teamGuts.b 夜露/土のぬくもり/月光浴/夜通しの芽吹き
staff1 elWeak.b おしべの光/花の見立て/フラワービーム/月下の開花
staff2 defDown.e 葉脈なぞり/染み込む露/やわらかい土/腐葉土の誘い
flute1 heal.b 草笛/虫たちの合唱/夜風の子守歌/朧月の調べ
flute2 defDown.a 枯れ葉の音/軋む幹/クリスマスツリー/倒れゆく大木
baton1 atkUp.a 芽吹きの合図/水やり当番/茂れ茂れ/満開の号令
baton2 crit.d 種まき/広がる根/蒼花爆散/一面の花畑
tome1 wall.a 年輪の盾/固いつぼみ/雑草魂/古木の抱擁
tome2 spendBuff.a 月の満ち欠け/夜を溜める/闇に咲く一篇/語り部の満月
bow1 pierce.b とげ飛ばし/種マシンガン/茨の矢/闇夜の一粒
dagger1 perWeak.c 小さなとげ/抜けない棘/フェイスドリル/毒草の一刺し
dagger2 crit.f くちばし突き/夜目が利く/花の芯まで一突き/朧の刃
scythe1 vsDefDown.a 捕食/夜の刈り入れ/超捕食/根こそぎ頂く
scythe2 spendWeak.a 枯れ草刈り/弱った虫/肥やしになれ/冬枯れの大鎌
flag1 lastStand.a 踏まれても/また生える/根は残る/春まで待て
axe1 crit.e 倒木/丸太ころがし/ドリルコンビネーション/森の怒り
gauntlet1 cover.z 茂みに隠す/葉で包む/大樹の幹/森ごと守る
greatsword1 vsDefDown.a 太い枝/柔らかい所/巨木の一振り/千年樹の腕
hammer1 stagger.e ビンタ/どんぐり落とし/根っこ起こし/大地を破る芽
katana1 spendBuff.a 笹の一刀/茎に溜める/乱れ咲き/散り際の一閃
spear1 first.c 種ガン/伸びる新芽/たけのこ突き/一夜で伸びる槍
sword1 longBuff.a 葉っぱブレード/光合成/伸び続ける蔓/常緑の剣
chakram1 regen.b 花の輪飾り/夜露の輪/めぐる花冠/月夜の花輪
claw1 longWeak.a ひっつき草/からみ爪/とれない種/根の爪あと
stick1 heal.c 木の実の太鼓/虫の音拍子/落ち葉ドラム/森の夜祭り`,
  Plant: `
whip1 atkDown.a しなる茎/花粉/絡まる蔓/身動き取れぬ庭
whip2 drain.b 吸い根/捕食/超捕食/一滴残らず
staff1 elWeak.a 花の色占い/日差しの束/フラワービーム/真夏の太陽
staff2 crit.c 朝露の光/花粉の光線/虹のしずく/満開の閃光
bell1 regen.a 水をどうぞ/日なたの鈴/根に届く雨/恵みの季節
bell2 stagger.b 鈴なりの実/実を落とす/はじける房/大豊作
stick1 stagger.d ビンタ/切り株太鼓/葉の平手/畑を起こす一打
stick2 teamGuts.b 土ふみ拍子/野菜の行進/花壇の大合唱/収穫祭
flute1 heal.b 麦わら笛/ミツバチの歌/花園の昼下がり/春を呼ぶ笛
flute2 defDown.a 虫食いの葉/茎を曲げる/クリスマスツリー/実る重み
baton1 atkUp.z 太陽のほうへ/元気な双葉/ぐんぐん伸びろ/大輪の応援
baton2 crit.e 花火の種/ぱっと咲く/蒼花爆散/大地の花束
chakram1 longWeak.a 巻きひげ/増える雑草/抜いても生える/終わらぬ草むしり
chakram2 perWeak.a 花輪とばし/ひっつき虫/種マシンガン/花時計
chakram3 calm.a 草むらの中/ただの鉢植え/花に紛れる/景色に溶ける
fan1 defUp.a 大きな葉っぱ/キンプン/緑の天井/ジャングルの傘
fan2 atkDown.b 葉をゆする/目に入る花粉/つむじ葉/花嵐
spear1 pierce.a フェイスドリル/とがった茎/地中の根/岩を割る芽
spear2 first.b 早咲き/朝一番の芽/春一番/真っ先に咲く
spear3 defDown.c 根を張る/土をゆるめる/地盤ほぐし/畑にされた鎧
dagger1 perWeak.c 種ガン/つぼみ突き/急所に植える/鎧に咲く花
dagger2 spendWeak.a 芽かき/間引き/草の根分け/刈り取り時
flag1 lastStand.a 咲き続ける/枯れない花/雑草魂/希望の一輪
axe1 defDown.d まき割り/ドリルコンビネーション/開墾/荒れ地を割る
gauntlet1 cover.z 葉の盾/茎で受ける/花びらの鎧/緑の守護
greatsword1 vsDefDown.a 大ひまわり/水をためて/乱れ咲き/真上から大輪
hammer1 stagger.e 熟した実/重いかぼちゃ/コンビネーション/落ちてくる西瓜
katana1 spendBuff.a 竹の一太刀/光を溜める葉/満ちる樹液/一夜限りの花
scythe1 drain.a 草刈り/養分いただき/根こそぎ/豊穣の大鎌
sword1 longBuff.a 葉っぱブレード/接ぎ木/伸びゆく枝/世界樹の若枝
claw1 defDown.b 熊手がけ/畑おこし/さやを割る/畑まるごと収穫
tome1 atkDown.c 押し花の頁/花ことば/眠気の図鑑/読み切れぬ植物誌
bow1 comboUp.a 豆でっぽう/さやはじけ/続けて種まき/実りの矢雨`,
  Zan: `
katana1 spendBuff.a 抜き足の構え/刃に影を溜める/影の居合/ブラッディクロス
katana2 pierce.b すれ違いざま/鎧の継ぎ目/無音の一刀/闇を断つ
dagger1 perWeak.a ダブルショット/傷を追う影/逃さぬ短剣/闇夜の仕留め
dagger2 crit.a 影から一刺し/首筋の冷気/二度目はない/背後の刃
chakram1 longWeak.a 回る刃/戻る影/トリプルサマー/永遠の残像
chakram2 drain.a 紅の輪/ダブルサマー/赤い弧/影が喰らう
chakram3 calm.a 気配を消す/アサルトダンス/影に沈む/そこにいた筈
claw1 crit.d サマーソルト/研いだ爪/ソニックナイフ/漆黒の五本線
claw2 comboUp.a 切り返し/連なる爪痕/止まらぬ疾走/影の千撃
scythe1 spendWeak.a 弱みを狩る/刈る影/ダークホウスト/終わりの大鎌
scythe2 perWeak.c 忍び寄る刃/三日月狩り/月のない夜/死角の収穫
sword1 vsDefDown.a 崩れた守り/隙を逃さず/リバースレイド/奈落への剣
sword2 stagger.b 剣を弾く/受け流し/間合いを奪う/後の先
sword3 crit.b 返す刀/影の二の太刀/ソニックレイヴ/刹那の十字
greatsword1 stagger.d 影の大剣/振り抜く闇/アサルトライジング/夜が落ちてくる
greatsword2 crit.e 重い一振り/闇の重圧/両断の影/情けなしの闇
gauntlet1 first.b レッグアーク/踏みこむ影/先に動く者/開幕の奇襲
gauntlet2 defUp.b 影の中へ/身代わり/闇の外套/守るための影
axe1 defDown.d かかとの斧/守りを削る/メテオドライブ/奈落割り
axe2 atkDown.b 腕を狙う/握りを断つ/力を奪う刃/武器砕き
knuckle1 comboUp.b 影拳/低い連打/アサルトレイド/見えない乱舞
bell1 regen.a 夜の静けさ/傷を隠す/闇に休む/新月の眠り
fan1 defUp.a 黒い霧/影のとばり/夜の帳/誰にも見えない
flute1 heal.b 口笛一つ/夜警の合図/焚き火の歌/夜明けの約束
hammer1 stagger.c 峰で落とす/影の踏み抜き/重力落とし/墜ちる黒星
spear1 pierce.a 一直線の影/アクシズバレット/暗がりの槍/夜を貫く
whip1 atkDown.a 影を縛る/足を払う尾/ライジングレイヴ/動けぬ闇
tome1 defDown.a 影の手記/破れた頁/急所の写し/禁じられた一節
stick1 defDown.c 骨打ち/忍ぶ拍子/守りに響く音/夜襲の太鼓
bow1 perWeak.b 暗闇の矢/傷口を射る/星も隠れる夜/獲物は逃がさぬ
staff1 drain.b 影を吸う杖/冷えた杖先/命の灯を消す/闇に溶かす`,
  Eiki: `
katana1 spendBuff.a 花明かりの構え/息を整える/華影緋閃/緋桜六華閃
katana2 crit.d 桜一刀/刃先に花/散華の一太刀/絶景
fan1 atkDown.a 桜風刃/舞扇/桜嵐刃/春の目くらまし
fan2 defUp.a 花がすみ/緋の幕/桜並木/千本桜の守り
greatsword1 vsDefDown.a 花ごと両断/枝を断つ/鎧に桜/絶華緋閃・零桜
greatsword2 stagger.e 大桜の一振り/花吹雪の圧/山桜崩し/春の雪崩
sword1 comboUp.b 二の舞/三の舞/千花連刃/百花の舞
sword2 cover.c 花守の剣/背に桜/舞い降りる盾/散らせはしない
sword3 longBuff.a 舞の続き/重ねる花びら/咲き継ぐ剣/終わらぬ春
spear1 pierce.a 花輪通し/細雪の突き/氷花一閃/天に咲く穂先
spear2 first.b 桜の先触れ/一番咲き/花より早く/開花の一突き
spear3 defDown.a 散り初め/綻びる守り/つぼみ開き/満開の隙
bow1 pierce.b 花の矢/枝垂れの弓/千華氷嵐/桜雨
dagger1 perWeak.a 薄紅の刃/散り際を追う/桜閃爪/落花流水
dagger2 calm.a 花に隠れる/おぼろ桜/香りだけ残す/春の夢
flute1 heal.b 花見の笛/春風の音/桜の下の宴/花咲く調べ
flute2 crit.c 舞の序/舞の急/絶影桜華乱舞/千秋の舞い納め
axe1 defDown.d 桜割り/花氷双牙/桜華絶閃爪/冬を割る春
axe2 crit.e 緋色の斧/燃える桜/桜月斬華/緋の満月
chakram1 longWeak.a 花霞斬/花の輪/桜月輪/巡る季節
chakram2 spendWeak.a 散る花を斬る/花弁の渦/緋雪乱刃/花の終わり
chakram3 atkDown.b 桜の絡み糸/花いかだ/まどう花の香/花冷え
flag1 lastStand.a 花の御旗/散らぬ誓い/最後の一片/また咲くために
bell1 regen.a 花の鈴/木陰の休み/春の陽だまり/桜湯のひととき
gauntlet1 cover.z 袖で隠す/花びらの盾/緋の羽織/桜の古木
hammer1 stagger.d 花見太鼓/幹を打つ/落ちる八重桜/春雷
scythe1 drain.a 枝を払う/花の蜜/緋を喰らう/花喰い鬼
whip1 atkDown.d 垂れ桜の鞭/絡む花房/花の手綱/春の足止め
claw1 crit.f 桜の爪先/花を裂く指/朧月の爪/命散らす一爪
tome1 perWeak.c 花の絵巻/散る頁/一首の刃/千年桜の物語
stick1 atkUp.z 花見ばやし/手拍子に桜/踊れや春/桜まつり
staff1 defDown.c 一枝の杖/霞を払う/根元をほどく/春告げの大杖`,
  Ark: `
sword1 pierce.a 闇を裂く刃となれ/光よ道を拓け/星の剣よ在れ/天穹の剣よ貫け
sword2 cover.c 我が背に集え/光の盾と成れ/罪は我が負う/全てを守る者
sword3 crit.b 光刃よ閃け/運命を断つ/熾天の剣よ降り立て/終の剣よ輝け
tome1 wall.a 星図よ広がれ/加護の一節/白き誓い切なる願い/聖域よ閉ざせ
tome2 heal.c 癒しの一節/涙を拭う頁/許しの書/約束の最終章
greatsword1 vsDefDown.a 神剣の影/断罪の刻/裁きの大剣/永劫の贖いを全うせよ
greatsword2 stagger.e 天よ落ちよ/跪くがいい/世界を揺らせ/神威の重さ
staff1 elWeak.a 理を示せ/星の導き/神光よ汚れを祓え/真理の光芒
staff2 atkDown.b 剣を収めよ/静まれ嵐よ/争いよ眠れ/戦の終わりを告ぐ
baton1 atkUp.z 立ち上がれ友よ/共に歩もう/聖光よ奇跡を灯せ/星々よ集え
baton2 teamGuts.b 心に火を灯せ/祈りを力に/声を合わせよ/銀河の合唱
bell1 pierce.b 鐘の光/清き響き/聖夜の鐘を鳴響け/天上の大鐘楼
bell2 regen.a 静かな祈り/夜を越える歌/朝を待つ鐘/永遠の安息
bow1 perWeak.a 星屑の矢/狙うは心/裁きの光よ下れ/流星の審判
chakram1 longWeak.a 巡る星座/輪廻の輪/祈れ輪廻の環よ/解けぬ星の鎖
chakram2 perWeak.c 惑星の軌道/引き合う星/重なる星影/惑星直列
chakram3 calm.a 光に紛れる/昼の星/雲隠れの月/姿なき導き手
spear1 first.b 暁の一番星/夜明けの槍/星屑の記憶よ甦れ/黎明の一突き
spear2 defDown.c 綻びを示せ/偽りを暴く/蒼き荊よ咎を穿て/天を割る指先
spear3 longBuff.a 光を絶やすな/星は巡る/今こそ真なる目醒め/不滅の輝き
flag1 lastStand.a 我が旗の下に/まだ終われぬ/希望よ潰えるな/星を掲げよ
axe1 defDown.d 天の鉄槌/結界破り/虚飾を砕く/星割り
fan1 defUp.a 光の羽衣/宵闇の帳/翼よ覆え/神域
flute1 heal.b 星の子守歌/天の雫/終わりなき祈りよ響け/天の慈悲を示されよ
gauntlet1 cover.z 光の手/差し伸べる掌/守護の誓い/我が身を盾に
hammer1 stagger.d 星の落とし物/隕星/裁定の槌/天蓋落とし
katana1 spendBuff.a 光を束ねて/静寂の抜刀/願いを刃に/全天の輝き
scythe1 drain.a 月の刃/光を集める/命の巡り/終焉に救いを与えよ
whip1 atkDown.a 光の鎖/天の縄/罪を縛る/星雲の戒め
dagger1 crit.d 小さき聖剣/星影の刃/秘めし切り札/暁よ胸を貫け
claw1 first.a 封じし右手/疼く指先/光の爪よ走れ/天を掻く神の手
stick1 perWeak.b 天の太鼓よ/罪を告げる拍/鼓動よ重なれ/天界の大行進`,
  Iblis: `
scythe1 spendWeak.a 契約の刃/魂の値踏み/闇の取り立て/終焉に救いを与えよ
scythe2 drain.a 影を刈る/魂のつまみ食い/黒き晩餐/死神の収穫祭
tome1 drain.b 契約書の一行/血の署名/今こそ真なる目醒め/魂の全額払い
tome2 elWeak.a 禁忌の頁/弱さを読む/呪文を裏返す/黒の経典
greatsword1 vsDefDown.a 奈落の剣/跪け/魔王の大剣/永劫の贖いを全うせよ
greatsword2 crit.e 気まぐれな闇/嘲笑う刃/黒月の一振り/破滅の気分
staff1 defDown.b 魔眼を開く/守りよ腐れ/神光よ汚れを祓え/光を曇らす闇
staff2 pierce.a 黒い炎/闇の一筋/冥府の光線/光を喰らう闇
whip1 atkDown.a 影の荊/鎖よ絡め/蒼き荊よ咎を穿て/冥界の檻
whip2 longWeak.a 呪いの縄/解けぬ契り/千夜の呪縛/来世まで続く呪い
bell1 pierce.b 不吉な鐘/弔いの音/聖夜の鐘を鳴響け/滅びの晩鐘
bell2 atkDown.b 闇の囁き/悪夢への誘い/眠れ愚か者/深淵の子守歌
baton1 atkUp.z 我に従え/魔を授ける/終わりなき祈りよ響け/魔軍の進撃
baton2 teamGuts.a 闇の手拍子/野心を煽る/野望のままに/大宴会の主
dagger1 crit.c 闇を裂く刃となれ/影の短剣/心臓に触れる/王の気まぐれ
dagger2 perWeak.a 傷口に塩/苦しみの続き/弱者の末路/慈悲なき一刺し
hammer1 stagger.d 地獄の槌/黙れ/世界を揺らせ/大地よ裂けよ
hammer2 defDown.d 魔力の拳/砕けぬ物は無い/城壁崩し/神殿崩落
mirror1 reflect.a 呪い返し/嘲る鏡/裁きの光よ下れ/己の罪を見よ
axe1 defDown.c 闇の斧/希望を断つ/誇りを砕く/世界の亀裂
fan1 defUp.a 白き誓い切なる願い/夜より深い影/闇の天幕/魔城の結界
flute1 heal.b 魔界の笛/仮初めの癒し/天の慈悲を示されよ/悪魔の恩恵
gauntlet1 cover.z 下がっていろ/我が影に入れ/王の外套/誰も触れるな
katana1 spendBuff.a 聖光よ奇跡を灯せ/闇を鞘に/祈れ輪廻の環よ/全てを終わらす刃
spear1 first.b 宣戦布告/闇の先駆け/星屑の記憶よ甦れ/絶望の一番槍
sword1 longBuff.a 魔剣の目覚め/尽きぬ野望/熾天の剣よ降り立て/闇は終わらない
chakram1 atkDown.d 黒き円環/回れ呪いの輪/王冠を投げる/黒き太陽
claw1 perWeak.c 王たる者の爪/傷を広げる/悪意の五指/魂に残る爪痕
stick1 stagger.e 宴の大太鼓/玉座を叩く/鬼も黙る音/世界を揺らす鼓
bow1 crit.d 魔弓の試し射ち/狙われた運命/笑う射手/夜空を落とす矢`,
  Floriel: `
staff1 elWeak.b 花占いの光よ/雪明かりよ照らせ/戴け凍て星の花冠/極光よ花開け
staff2 atkDown.b 吹雪よ抱きしめよ/凍える吐息よ/冬の足枷となれ/白銀よ眠りを誘え
bell1 stagger.b 小さき鐘よ鳴れ/冬の合図よ/聖夜の花鐘よ雪天に鳴れ/鐘よ時を止めよ
bell2 heal.a 花の滴よ癒せ/朝露よ満ちよ/陽だまりよ降れ/春よ皆に届け
sword1 crit.b 霜の刃よ/花びらよ斬り結べ/霜華よ我が刃となれ/花束よ誓いの剣と成れ
sword2 cover.c 根雪よ支えよ/花垣よ守れ/吾が身よ盾となれ/雪の城よ聳えよ
sword3 longBuff.a 咲き続けよ/巡れ花の季節/蔦よ力を繋げ/永久の花園よ
bow1 pierce.b 氷柱よ走れ/花の矢よ翔べ/銀百合よ夜天を貫け/冬星よ射抜け
flute1 regen.a 雪解けの調べよ/若芽よ息吹け/春風よ巡れ/命の花よ咲き誇れ
flute2 vsDefDown.a 氷の割れ目よ/崩れゆく冬よ/目醒めよ氷棺の花/雪崩よ全て攫え
baton1 atkUp.z 花たちよ目覚めよ/光へ手を伸ばせ/雪原の花よ奇跡を灯せ/満開の刻よ来たれ
baton2 teamGuts.b 種よ力を蓄えよ/花の輪よ踊れ/花明かりよ地平を渡れ/花祭りよ始まれ
fan1 defUp.a 粉雪よ包め/白き袖よ/蒼き翼よ吹雪を纏え/氷花の壁よ
fan2 atkDown.a 花粉よ惑わせ/花弁よ蒼穹を舞え/香りよ漂え/花嵐よ道を隠せ
chakram1 longWeak.a 雪の輪よ巡れ/凍土よ解けるな/冬虹よ夜空に架かれ/終わらぬ冬よ万花に還れ
chakram2 perWeak.a 六花の欠片よ/降り積もれ/六花よ星を連れて降れ/雪月花よ重なれ
chakram3 calm.a 雪に紛れよ/花影よ隠せ/白き静寂よ/足跡よ消えよ
spear1 first.b 早春の芽よ/雪を割る花よ/白華よ天を衝け/夜明けの花よ穿て
spear2 pierce.a 茨よ伸びよ/細き枝よ/氷の穂先よ/天の花柱よ
spear3 defDown.c 薄氷よ割れよ/霜よ染み入れ/雪蕾よ静寂を砕け/根よ岩を割れ
flag1 lastStand.a 花よ散るな/冬を越えよ/涙よ花となれ/幽幻なる氷華の大輪
axe1 defDown.d 氷よ砕けよ/大枝よ落ちよ/雪壁よ崩れよ/凍てる大地よ裂けよ
gauntlet1 cover.z 両の手よ包め/花籠よ/雪の衣よ/誰も傷つけさせぬ
greatsword1 stagger.e 氷塊よ/雪山よ揺れよ/氷河よ押し寄せよ/極寒の大剣よ
hammer1 stagger.d つららよ落ちよ/霰よ打て/雪玉よ転がれ/氷山よ来たれ
katana1 spendBuff.a 花の鞘よ/蕾に力を/一輪の刃よ/狂い咲きの刃よ
scythe1 drain.a 冬枯れの刃よ/花の糧となれ/眠る命よ/輪廻の花よ
whip1 atkDown.d 花蔓よ/絡め雪の糸/茨の鎖よ/冬の檻よ
dagger1 elWeak.a 霜の針よ刺され/凍み入れ小さき刃/銀の針よ沈め/氷華よ芯に咲け
claw1 spendWeak.a 爪先よ霜を裂け/雪の爪よ/樹氷よ掻き散れ/凍てし野を裂け
tome1 regen.b 花の頁よ開け/押し花よ目覚めよ/春の章よ巡れ/芽吹きの物語よ
stick1 comboUp.b 小枝よ弾め/霰の音よ/水音よ刻め/花火よ舞い上がれ`,
  Snegurochka: `
bow1 crit.c 氷の矢/雪の狙い撃ち/クリスタルアロー/凍る流星
staff1 elWeak.a 霜の見極め/凍気の波/アクアブラスト/北極光
staff2 stagger.a 冷たい風/氷漬けの足/アイスコフィン/絶対零度
bell1 heal.a ジングルベル/暖炉の火/毛布とココア/聖夜の祈り
bell2 regen.b 雪あかり/まつ毛の雪/静かな銀世界/樹氷のゆりかご
flute1 heal.b 雪だるまの歌/トナカイの鈴/冬の子守唄/春を待つ歌
flute2 longWeak.a 悲しい雪/やまない吹雪/ホワイトエレジー/永久凍土
spear1 pierce.b つらら投げ/超アイスブレード/アイスアロー/氷柱の雨
spear2 first.b そり遊び/滑走の一突き/雪原ひとっ飛び/真冬の先駆け
spear3 atkDown.b 凍える指先/かじかむ手/感覚を奪う/氷の茨
baton1 atkUp.z 雪合戦の号令/贈り物の合図/メリークリスマス/冬の大行進
baton2 teamGuts.a 手袋の拍手/白い息の合唱/そりの鈴音/星降るパレード
fan1 defUp.a 粉雪のヴェール/雪囲い/かまくら/氷の宮殿
fan2 stagger.b アクアウェイブ/雪煙/ホワイトアウト/大寒波
tome1 wall.a 霜の結晶/雪洞/アクアドーム/解けない氷壁
tome2 defDown.b 凍みて割れる/冷えた鉄/亀裂の音/砕け散る氷
chakram1 perWeak.a 雪の結晶/ダブルバレッド/回る六角形/雪輪の舞
chakram2 calm.b 雪に隠れる/白い外套/足跡を消す/吹雪の向こう
chakram3 spendWeak.a 凍った所を割る/スプラッシュ/氷解/冬の終わり
mirror1 reflect.a 湖に張る氷/氷の鏡面/プレゼントキッス/雪の女王の鏡
axe1 defDown.d 氷割り/冷凍の斧/樹氷倒し/氷河の割れ目
gauntlet1 cover.z 手袋で包む/雪の壁/私が前に/溶けるまで守る
greatsword1 vsDefDown.a 氷の大剣/雪山の重み/霜柱踏み/流氷の一撃
hammer1 stagger.d ドルフィンブロー/雪玉の大槌/屋根の雪落とし/大雪崩
katana1 spendBuff.a 氷刀/息を凍らせて/音のない冬/純白の一閃
scythe1 drain.a ブラッドミスト/ぬくもり集め/氷の晩餐/冬将軍の鎌
sword1 longBuff.a 氷の剣/超アクアウィップ/積もる雪/溶けぬ誓い
whip1 atkDown.a 氷の鞭/凍りつく足元/雪女の袖/白魔の吹雪
dagger1 pierce.a 氷の針/薄氷の小刀/心まで凍る刃/芯を刺す寒さ
claw1 atkDown.d かき氷の爪/霜焼けの手/震える獲物/白熊の腕
stick1 vsDefDown.b 雪玉ドラム/こおり琴/割れ目に響く音/冬祭りの太鼓`,
  Undine: `
staff1 elWeak.b 水鏡の占い/湖の光/アクアブラスト/水脈をたどる
staff2 defDown.d 染み入る水/雨だれ/石を削る流れ/深みに沈む鎧
whip1 atkDown.b 絡む水草/湖の手招き/超アクアウィップ/底へ引く手
whip2 longWeak.a 重たい水しずく/水底の鎖/渦の名残/沈む記憶
fan1 defUp.a 霧のヴェール/アクアウェイブ/水のとばり/湖上の城
fan2 atkDown.a 水しぶき/視界を洗う/引き潮/凪の支配
spear1 first.c 水鉄砲/ダブルバレッド/アイスアロー/湖底からの槍
spear2 stagger.d 噴き上がる水/アクアゲイザー/間欠泉/水神の怒り
spear3 vsDefDown.a 水面の揺らぎ/波紋/流れを読む/一滴の真実
flute1 heal.b 水辺の歌/せせらぎの音/湖畔の夕べ/水の精の合唱
flute2 crit.e すすり泣き/哀しい調べ/ホワイトエレジー/涙の湖
bow1 pierce.b 雫の矢/水玉弾き/クリスタルアロー/月映す矢
tome1 wall.a 泡の守り/水の球体/アクアドーム/湖の記憶
tome2 drain.b 渇きの頁/水を奪う/引きこむ深み/水の契約
bell2 regen.b アクアキッス/水琴窟/満ちる水瓶/命の源泉
bell1 teamGuts.b 目覚めの水/朝の水浴び/湧き立つ泉/湖神の激励
mirror1 reflect.a 湖面の月/揺れる水鏡/オーシャンノヴァ/水の向こう側
axe1 defDown.c 氷の斧/水圧/滝の一打/決壊
gauntlet1 cover.z 水の腕/波で受ける/湖に隠す/青い揺りかご
greatsword1 vsDefDown.a 水の大剣/増水/アイスコフィン/湖ごと振るう
hammer1 stagger.d ドルフィンブロー/水柱/鉄砲水/津波
katana1 spendBuff.a 超アイスブレード/水を湛えて/堰を切る/明鏡止水
scythe1 drain.a ブラッドミスト/湖の渇き/命の水/底なしの湖
sword1 longBuff.a スプラッシュ/流れる剣/注ぎ足す水/尽きない泉
dagger1 atkDown.d 水の小刀/冷えた手首/せき止める水/力を奪う深み
chakram1 vsDefDown.b 水紋投げ/渦の円盤/ひび入る水面/大渦の輪
claw1 stagger.a 水かきの手/飛沫の爪/波間から掴む/湖の主の爪
stick1 elWeak.a 雨音の拍子/しずく太鼓/桶を鳴らす/滝つぼの轟き`,
  Yaobikuni: `
bell1 regen.b 潮騒の鈴/アクアキッス/波間のまどろみ/八百年の眠り
bell2 atkDown.b 海鳴り/耳に残る波/人魚の呼び声/深海の静寂
spear1 stagger.e 波の穂先/アクアゲイザー/渦潮の槍/竜宮の衛士
spear2 pierce.a 銛打ち/鱗を通す/海溝突き/千尋の底まで
spear3 longWeak.a 錆びる槍/潮の香り/塩を擦りこむ/海に還る日まで
fan1 defUp.a 波の扇/アクアウェイブ/珊瑚の垣根/竜宮城の門
fan2 calm.a 波に消える/泡になる/海霧/海の幻
flute1 heal.b 浜辺の笛/貝殻の歌/海辺の子守歌/海の母の歌
flute2 longBuff.a 寄せる波/返す波/ホワイトエレジー/満潮の調べ
katana1 spendBuff.a 潮を待つ/超アイスブレード/凪からの一閃/不老の太刀
katana2 crit.d 波切り/水面の月を斬る/海割り/泡沫の一刀
dagger1 perWeak.c 貝の刃/ダブルバレッド/薄い傷跡/恨みの真珠
dagger2 crit.a 小魚の群れ/鱗の輝き/返り鱗/細い爪
staff1 elWeak.b 潮目を読む/真珠の光/アクアブラスト/海神の宝玉
staff2 defDown.b 波の浸食/塩の結晶/崩れる砂の城/海底に沈める
bow1 first.b 朝凪の矢/アイスアロー/クリスタルアロー/月夜の初矢
whip1 atkDown.a 昆布巻き/超アクアウィップ/海蛇/大海の渦
whip2 cover.c 波で押し返す/尾びれの壁/衣の影に/身代わりの人魚
mirror1 reflect.a 海面の光/真珠貝の内側/オーシャンノヴァ/時を映す鏡
axe1 defDown.d 舟板割り/荒波/岩礁砕き/海が割れる
gauntlet1 cover.z 羽衣の下へ/アクアドーム/岩戸/千年の守り
greatsword1 vsDefDown.a 大波/潮の重さ/アイスコフィン/大渦の剣
hammer1 stagger.d ドルフィンブロー/碇落とし/高潮/海底火山
scythe1 drain.a ブラッドミスト/命を延ばす/不死の代償/八百比丘尼の業
sword1 perWeak.b スプラッシュ/波しぶき/追い潮/海流に乗せて
chakram1 pierce.b 貝の円盤/水を切る輪/泡の首飾り/海割りの円月
claw1 drain.b 鱗のある指/サンゴ引っかき/血潮を吸う/老いぬ渇き
tome1 revive.a 古い航海日誌/長寿の秘伝/命をつなぐ頁/終わらぬ物語
stick1 stagger.c 磯の太鼓/船べり叩き/大漁ばやし/荒海の大太鼓`,
  Yggdrasil: `
staff1 elWeak.b 木漏れ日/葉の声を聞く/ワンダーブレイズ/世界樹の知恵
staff2 drain.a 吸い上げる根/枝先の光/大地の対話/千年の呼吸
hammer1 stagger.e 大玉転がし/丸い実/切り株どすん/森が動く日
hammer2 defDown.e 幹で押す/苔ですべる/根上がり/岩を割る根
dagger1 atkDown.b ぴろぴろ舌/くすぐる枝/枝の手招き/森の悪ふざけ
dagger2 perWeak.c 松葉ちくり/樹液まみれ/木くい虫/眠る森の針
bell2 regen.b 小鳥のさえずり/葉ずれの音/コスモフルーツ/森のゆりかご
bell1 atkUp.a 枝の号令/獣たちの足音/森が味方する/大いなる檄
flute1 heal.b 森の口笛/グリーンライト/木霊の合唱/太古の森の歌
flute2 vsDefDown.b 梢のざわめき/つむじ風/ふくろうの声/木枯らし
tome2 wall.a 樹皮の鎧/年輪の知恵/オーロラハック/大樹の結界
tome1 spendBuff.a 物語の山場/溜めこんだ知恵/千年分の一行/最後の年輪
stick1 defDown.d 小枝の太鼓/苺大噴/松ぼっくり/森の大運動会
stick2 teamGuts.b 丸太の舞台/動物たちの輪/森の楽団/千年祭
axe1 vsDefDown.a 薪割り/月面水爆/大木倒し/星を断つ枝
axe2 crit.f 木こりの一打/巨木の拳/メテオストーム/雷の落ちた木
fan2 defUp.a 緑の傘/二人羽織/メニーウィング/大森林の天蓋
fan1 spendWeak.a 枝打ち/飛び交う種/葉の手裏剣/森の一斉射
spear1 first.c 尖った枝/一本杉/シャドウレギオン/天を突く梢
spear2 crit.e 流れ種/スターボム/光る若枝/星降る森
spear3 longWeak.a 蔦からみ/苔むす足元/ヘビーレイン/抜け出せない森
flag1 lastStand.a 根は死なず/若木の誓い/倒れても芽吹く/森は生きている
gauntlet1 cover.z 幹の後ろ/枝を広げて/二人で支える/古木の懐
greatsword1 stagger.e 倒れる大木/一本橋落とし/エターナルアーク/天に届く枝
katana1 spendBuff.a 柳の一刀/朝日を溜めて/若葉の閃き/神木の太刀
scythe1 drain.b キャンディボム/落ち葉集め/森に還れ/命の循環
sword1 perWeak.b 葉の刃/舞う木の葉/パピヨンバースト/蝶の通り道
whip1 atkDown.b 長い蔓/つる草の罠/森の迷路/千本の枝
chakram1 crit.d どんぐり独楽/木の実飛ばし/森を回る風/星巡りの大輪
claw1 defDown.c 枝の熊手/樹皮はがし/根を掘る/大地を耕す爪
bow1 pierce.a 若枝の矢/しなる大枝/幹をも通す矢/森の主の一射`,
  MelWhip: `
whip1 atkDown.a ぴろぴろ舌/飴細工の鞭/絡まる水飴/ケーキの誘惑
whip2 stagger.b クリームびんた/伸びるガム/チョコの鎖/特大ロールケーキ
baton1 atkUp.z 泡立て開始/味見の合図/オーロラハック/魔法の仕上げ
baton2 heal.c つまみ食い係/試食会/焼きたての香り/夢のお菓子工場
bell1 heal.a おやつの鐘/三時ですよ/コスモフルーツ/山盛りパフェ
bell2 regen.a とろける甘さ/キャンディの袋/ほっとミルク/甘い夢
staff1 elWeak.a 砂糖の魔法/隠し味/ワンダーブレイズ/秘密の配合
staff2 atkDown.b 眠くなる甘さ/食べ過ぎ注意/胸やけの呪文/満腹の魔法
fan1 defUp.a 生クリームの壁/綿菓子の雲/ライスシャワー/お菓子の家
fan2 atkUp.a 粉砂糖の風/焼き色つける/オーブン全開/祝福の紙吹雪
stick1 defDown.a 混ぜ混ぜ/生地をこねる/ヘビーレイン/ふるいにかける
stick2 teamGuts.a ボウルの太鼓/おかわり自由/ごちそう行進曲/食べ放題
chakram1 stagger.c 大玉転がし/ドーナツ投げ/バウムクーヘン/回るお皿
chakram2 perWeak.a クッキー飛ばし/追いホイップ/トッピング/とどめのさくらんぼ
chakram3 calm.a 粉まみれ/戸棚に隠れる/こっそり逃げる/食い逃げ
flute1 heal.b グリーンライト/焼き菓子の歌/甘い風/砂糖菓子の歌
flute2 revive.a 気付けのラムネ/起きたらケーキ/目覚めのショコラ/奇跡の一皿
dagger1 perWeak.c フォークちくり/切り分け/パピヨンバースト/苺を奪う
dagger2 crit.a 飾り切り/混ぜ棒の一突き/ケーキ入刀/職人の早業
spear1 crit.d 串フルーツ/スターボム/ポッキン棒/金平糖の槍
spear2 pierce.a 絞り口/シャドウレギオン/中まで火を通す/千層パイ通し
spear3 defDown.b バターナイフ/溶けるチョコ/ふやけたビスケット/崩れるタワー
cannon1 reload.a ホイップ砲/キャンディボム/メテオストーム/特大パイ投げ
axe1 defDown.d 板チョコ割り/月面水爆/堅焼きせんべい/飴の城くずし
gauntlet1 cover.z 鍋つかみ/ふんわり受け止め/スポンジの盾/ふかふかの守り
greatsword1 vsDefDown.a 特大ナイフ/柔らかい所から/エターナルアーク/三段ケーキ斬り
hammer1 stagger.e めん棒/生地たたき/どっさり砂糖/菓子箱の雪崩
katana1 spendBuff.a 仕込みの一刀/煮詰めた蜜/会心の焼き上がり/一世一代の菓子
scythe1 drain.a 一口だけの鎌/ごっそり頂く/全部食べちゃう/底なしの別腹
sword1 longBuff.a 泡が立つまで/重ねる層/冷めない甘さ/終わらないお茶会
claw1 elWeak.b いちご味の爪/ソーダの泡爪/好きな味はどれ/七色の味見
tome1 spendWeak.a 手書きのレシピ/残さず使う/仕上げの一さじ/禁断の甘味帳
bow1 stagger.a マシュマロ矢/飴玉はじき/シロップの雨/特大チョコの矢`,
  Melody: `
baton1 atkUp.z メロディタクト/さあご一緒に/弾む指揮/大団円の指揮
baton2 longBuff.a 繰り返し記号/転調/メロディタクトライト/鳴りやまぬ拍手
flute1 heal.b ピアノワルツ/のどかな笛/野原の演奏会/全員合奏
flute2 regen.b 子守歌/小川のメロディ/お花畑の歌/思い出のオルゴール
bell1 atkDown.a メロメロハート/きゅんとくる音/とろける笑顔/恋するメロディ
bell2 heal.a クッキーどうぞ/絆創膏ぺたり/手作りのお弁当/特製クッキー缶
stick1 teamGuts.a ドリームパワー/スキップの拍子/小太鼓の行進/スウィートパレード
stick2 stagger.a ぽかぽか木琴/いちにのさん/シンバルどーん/大太鼓の合図
staff1 elWeak.b 色とりどりの音/虹の音階/キャンディレイン/希望の和音
staff2 crit.e きらきら星/音符の魔法/音符シャワー/流れ星に願いを
fan1 defUp.a リボンウィング/ふわふわスカート/雲のクッション/マリーランドの空
fan2 calm.a いないいないばあ/そっと抜け出す/お昼寝中/夢の中へ
chakram1 stagger.c マリーランド大玉転がし/くるくる回る/メリーゴーランド/観覧車
chakram2 perWeak.a フラフープ/花かんむり/追いかけっこ/回転木馬の列
chakram3 longWeak.a リボンで結ぶ/ちょう結び/マリーランドアーチ/ほどけない友情
spear1 defDown.d 傘でちょん/ムーンサルトメロディー/日傘の舞/ぞうさんスタンプ
spear2 first.b よーいスタート/かけっこ一番/元気な第一声/開園の合図
spear3 pierce.a ぞうさんぴろぴろ鼻/まっすぐな気持ち/届け想い/空まで伸びる鼻
dagger1 perWeak.c メロディ苺クッキー/甘い一口/苺の種/お菓子の誘惑
dagger2 crit.a ちょんとつつく/ひらめきの音/ピンクバースト/笑顔の一撃
flag1 lastStand.a 友情の旗/泣かないもん/友達だから/明日も遊ぼう
axe1 defDown.c どんぐり割り/積み木くずし/パウンドメテオ/どしんと一歩
gauntlet1 cover.z ぎゅっとする/後ろに隠れて/お姉さんの背中/みんな大好き
greatsword1 vsDefDown.a 大きな鉛筆/えいっと振る/夢の大きさ/遊園地まるごと
hammer1 stagger.d おもちゃの木槌/ころんで尻もち/メロディキャンディボム/特大の尻もち
katana1 spendBuff.a 深呼吸/力をためる歌/心をこめて/とっておきの一曲
scythe1 drain.a お花摘み/もぐもぐ/おやつ独り占め/夢を食べる
sword1 perWeak.b 指揮棒の剣/弾む一振り/音に合わせて/祭りの剣舞
whip1 atkDown.b くるりんリボン/縄とび/どこまでもリボン/五線譜のリボン
claw1 stagger.e がおーのまね/くすぐりっこ/ぎゅうっと握手/大ぞうの行進
tome1 stagger.b とびだす絵本/めくると花火/歌のアルバム/音のびっくり箱
bow1 vsDefDown.b 風船割り/吸盤の矢/的当て遊び/虹まで届く矢`,
  Kuromy: `
scythe1 spendWeak.a 意地悪の仕上げ/弱み帳/夢くいウィング/悪夢フィナーレ
scythe2 drain.a 夢をかじる/いい所取り/悪夢の夜食/夢のフルコース
stick1 stagger.b どくろのばち/ドクロボム/騒音の夜/お行儀悪い行進
stick2 atkUp.a 悪だくみ会議/子分を集めろ/あたしに続け/夜遊びの号令
whip1 atkDown.a バクパタパタ耳/黒リボン/足を引っかける/全部じゃましてやる
whip2 crit.c 尻尾びんた/ご機嫌ななめ/黒音符バースト/怒りの大目玉
hammer2 stagger.e 巨大雪だるま転がし/げんこつ/バクで殴る/恨み帳メテオ
hammer1 vsDefDown.a 泣きっ面に一発/弱い所ばかり/容赦なし/積年の恨み
dagger1 perWeak.c ナイトメアらっきょうボム/落書き/ちくちく文句/恨みの百か条
dagger2 calm.a 舌を出して逃げる/罪をなすりつけ/影にどろん/知らないもん
staff1 defDown.b がいこつ光線/呪いのらっきょう/らっきょう大雨/ダークオーロラ
staff2 elWeak.a 好みの調べ/嫌がらせ研究/苦手を見つけた/黒い虹
tome1 crit.d 恨み帳/ダークパワー/赤ペンの印/名前を書いた頁
tome2 longWeak.a 消えない文字/根に持つ夜/許さない一覧/来年まで忘れない
claw1 perWeak.a 引っかき文字/KUROMI'S5アタック/五人がかり/クロミーズ5突撃
claw2 crit.a ひそかな爪/小悪魔の爪研ぎ/つねって逃げる/黒い三本線
baton1 pierce.a ブラックノートライト/尖った音符/ドクロ音符ショット/耳をつんざく
baton2 teamGuts.b おだてて使う/夜更かし万歳/騒げ騒げ/真夜中のロック
cannon1 reload.a らっきょう砲/特大ドクロ弾/バク発射/夜空の大花火
axe1 defDown.d へそ曲がり割り/いたずら斧/バコ・ベリースプラッシュ/壁ごとぶち抜く
bell1 regen.a ふて寝/夢の毛布/静かな夜/甘えていい日
fan1 defUp.a バクの陰/黒いカーテン/夢の中へ避難/黒い夢の城
flute1 heal.b 夜の口笛/内緒の優しさ/すっぱい歌/秘密の子守歌
gauntlet1 cover.z バク、頼んだ/しょうがないな/子分は守る/親分の意地
greatsword1 stagger.d バクごと振る/両手で大振り/ナイトメアアーク/うなされる一刀
katana1 spendBuff.a 恨みを溜める/深夜の一太刀/堪忍袋の緒/爆発する不満
spear1 first.b 不意打ち/出し抜く/先回りの罠/一番乗りの悪さ
sword1 longBuff.a 調子に乗る/夜はこれから/続く悪だくみ/終わらない夜更かし
chakram1 atkDown.c 黒い指輪/落とし穴の輪/がっかり円盤/ぐるぐる悪夢
bow1 first.a 抜き打ちの矢/寝込みを射る/イタズラ開始/宣戦布告の矢`,
  Illumine: `
sword1 crit.b 護衛の剣/礼儀正しい一太刀/バスターソード/主のための一閃
sword2 cover.c 主の前に立つ/袖のひるがえり/影の護衛/命に代えても
sword3 spendBuff.a 静かな構え/刃を抜く時/本気の護衛/最後の切り札
tome1 wall.a 防護の頁/影の障壁/アルスマグナ/禁呪の守り
tome2 defDown.b 解読/構造を見抜く/錬成分解/万物の解法
staff1 elWeak.a 元素の見極め/プリズム/アルカナフレア/四元の秘術
staff2 drain.a 魔力の吸引/光を集める影/ノクターン/夜想の代償
scythe1 spendWeak.a 影の刈り手/罪状読み上げ/レクイエムエンド/鎮魂の一振り
scythe2 perWeak.c 無言の裁き/追う者の刃/モーニングスター/夜明けを見せない
fan1 defUp.a 扇の陰/影のヴェール/ムーンライトヴェール/月下の結界
fan2 stagger.a 扇で弾く/一礼の間/目くらまし/静止の舞
dagger1 perWeak.a 袖口の刃/毒の跡/アサシンクロウ/影の仕上げ
dagger2 crit.a 隠し刃/音もなく/ブレードダンス/刹那の暗器
whip1 atkDown.a 影の糸/手首を縛る/エーテルアイス/動きを封ず
whip2 stagger.b 引き倒し/シールドバッシュ/糸の結界/操り人形
chakram1 longWeak.a 毒の輪/巡る毒/ミラージュクロウ/抜けない猛毒
chakram2 atkDown.b 輪で受け流す/腕を絡め取る/回る暗器/月の輪舞
chakram3 calm.a 影潜み/人混みに紛れる/最初から影/気配のない護衛
bell1 regen.a 静養の鈴/夜の休息/ルミナスオーロラ/月明かりの中庭
bell2 heal.a お茶の時間/手当ていたします/主の一声/至れり尽くせり
mirror1 reflect.a 影写し/鏡の間/クリムゾンノヴァ/虚像の護衛
axe1 defDown.d 盾割り/重装崩し/封印の破壊/門番の斧
flute1 heal.b 夜会の笛/影の歌/安らぎの旋律/月夜の小夜曲
gauntlet1 cover.z お下がりください/完璧な護衛/鉄壁の袖/忠義の盾
greatsword1 vsDefDown.a 露払い/守りを失った者/断罪の大剣/容赦なき一振り
hammer1 stagger.d ストレート/静粛に/床に沈める/鉄の作法
katana1 pierce.b 袖の下の刀/一礼一閃/鎧の隙間/月を断つ
spear1 pierce.a 影の槍/アサルトアロー/暗がりの一突き/闇夜の標的
claw1 first.b 手袋の下の爪/影より先に/扉の陰から/無礼者への一爪
stick1 crit.c 銀のばち/執事の拍子/正確な一打/晩餐の合図
bow1 calm.b 屋根の上から/消音の矢/狙撃後の一礼/夜に消える射手`,
  Dreamy: `
claw1 perWeak.a キャットクロウ/肉球の跡/夢に出る爪/眠れぬ夜の爪
claw2 crit.a 寝ぼけ爪/じゃれつく/ミラージュクロウ/夢猫の早業
staff1 elWeak.a 夢診断/羊の数え歌/アルカナフレア/夢の色分け
staff2 longWeak.a 寝言の呪文/まだ夢の中/エーテルアイス/覚めない眠り
bell1 atkDown.b 眠りの鈴/まぶたが重い/スウィートドリーム/全員おやすみ
bell2 regen.a ふかふか枕/羽毛の雲/二度寝/夢見る朝
baton1 crit.c 夢の指揮/雲の上の踊り/ドリームダンス/明晰夢
baton2 atkUp.z 眠気を飛ばす/夢を叶える合図/寝起きの体操/夢よ力になれ
fan1 defUp.a パジャマの袖/雲の毛布/アルスマグナ/雲の国の壁
fan2 stagger.b 枕投げ/うつるあくび/寝返りの風/悪夢を払う
flute1 heal.b 夢の笛/昼寝の歌/ふわふわの調べ/星空の合唱
flute2 atkDown.c 子羊の歌/まどろみの音/ララバイノクターン/深い深い眠り
tome1 wall.a 夢日記/絵本の盾/飛び出す絵本/夢の図書館
tome2 heal.c 温かいミルク/読み聞かせ/薬草枕/安眠の処方
stick1 stagger.a ストレート/枕でぽかり/ドールバッシュ/お布団で大暴れ
stick2 teamGuts.a 目覚まし太鼓/夢の遊園地/寝る前の大騒ぎ/夜通しパレード
dagger1 perWeak.c ハートアロー/ぬいぐるみの針/夢の綻び/悪夢の入り口
dagger2 calm.a 布団に隠れる/夢に逃げこむ/寝たふり/夢だったのかも
whip1 atkDown.a 帽子のひも/毛布で包む/手足のしびれ/金縛り
whip2 stagger.c おもちゃの爆弾/びっくり箱/モーニングスター/ドリーミィパレード
knuckle1 comboUp.b ねこの手/ぽかぽか連打/夢中の連打/寝相の悪い夜
axe1 defDown.d パステルソード/ケーキの夢/砂の城/崩れ落ちる夢
gauntlet1 cover.z 抱き枕/ふわもこの盾/そばにいる/夢の番人
greatsword1 vsDefDown.a 大きな鋏/雲を切る/すやすや寝顔/夢の終わり
hammer1 stagger.d 積み木の槌/転がり落ちる/鳴り響く時計/夢から叩き出す
katana1 spendBuff.a あくびを溜めて/半目の居合/クリムゾンノヴァ/一夜の夢
scythe1 drain.a 夢を摘む/眠りを吸う/夢喰い/甘い悪夢
spear1 first.b 早起き/起き抜けの一突き/夢の一番乗り/朝日より早く
sword1 longBuff.a 夢の続き/むにゃむにゃ斬り/何度でも見る夢/永い夢
chakram1 elWeak.b 夢色の輪/しゃぼん玉/羊のお手玉/雲間の虹
bow1 drain.b うたた寝の矢/夢を吸う矢/元気をもらう/朝が来ない夜`,
  Kyubi: `
fan1 atkUp.z 狐の舞/尾を広げる/千の鳥居/九尾の宴
fan2 atkDown.a なめろう/化かし風/ゆうわく/狐に抓まれる
bell1 crit.c 神楽鈴/狐の嫁入り/天河天翔/九つの鈴音
bell2 regen.a 油揚げ一枚/鳥居の木陰/社の昼寝/稲穂の恵み
claw1 stagger.b 下駄蹴り/前足ぱしり/跳ね狐/九重の足音
claw2 perWeak.b 火傷あと狙い/狐の執念/爪火の追跡/千年狐の爪
katana1 elWeak.b 狐火の太刀/火色を変える/神狐蒼火/五行の刃
katana2 crit.d 妖刀/月下の抜き打ち/赤い目の一閃/殺生石
staff1 defDown.b 狐火/ちろちろ燃やす/超狐火/鎧を溶かす炎
staff2 longWeak.a 消えぬ狐火/燃え移り/怪火の列/百年燃える火
flute1 drain.a こんこん笛/元気を拝借/夜のつまみ食い/いなりのごちそう
flute2 heal.b 里の笛/祭り囃子/豊作祈願/稲荷の神楽
scythe1 spendWeak.a 火種を刈る/刃と化す尾/煉獄九尾陣/焼け野の鎌
scythe2 perWeak.c 闇夜の狐狩り/尾の一薙ぎ/骨まで炙る/地獄の業火
dagger1 perWeak.a 提灯投げ/油を差す/火に油/燃え盛る急所
dagger2 calm.a 葉っぱ変化/化けの皮/狐の幻術/消えた社
chakram1 defDown.a 火炎車/火の輪/回る九尾/炎の車輪
chakram2 atkDown.b 尾で煙に巻く/火の粉の渦/八嵐天衝/狐の円舞
chakram3 comboUp.a 毬つき/跳ねる火玉/火毬の群れ/止まらぬ火車
mirror1 reflect.a 陽炎/影分身/九重神眼/照魔鏡
axe1 vsDefDown.a 提灯落とし/焼き割り/炸裂気泡陣/社を断つ
gauntlet1 cover.z 尾で包む/社を守る/狐の親心/妖狐の守り
greatsword1 vsDefDown.b 尾の太刀/尾をまとめて/鬼火の大剣/天を焦がす剣
hammer1 stagger.d 俵落とし/大鳥居落とし/大狐の足/妖気の圧
spear1 first.b 神光石火/先走る狐火/一の尾/稲妻狐
sword1 longBuff.a 尾を継ぐ/燃え続ける剣/変化の妙/千年の妖力
whip1 atkDown.d 長い尾/尾で縛る/狐の手綱/九尾がらみ
tome1 crit.b 狐の巻物/化け学入門/秘術の頁/千年書の封切り
stick1 stagger.f 祭り太鼓/やぐら太鼓/尾で打つ大太鼓/火祭りの乱れ打ち
bow1 crit.a 破魔の矢/狐火をつがえる/当たり矢/九天を射る`,
  Orihime: `
bow1 first.b 流れ星の矢/宵の一番星/提灯投げ/天の川を渡る矢
flute1 heal.b 星の笛/糸車の歌/織姫のくちづけ/七夕の調べ
flute2 atkDown.c ため息/会えない夜/涙の夜想曲/年に一度の雨
fan1 defUp.a 羽衣/織物の幕/五色の帳/天の羽衣
fan2 longWeak.a 絡む絹糸/ほどけぬ結び目/運命の赤い糸/千年織り
bell1 regen.b 星の瞬き/絹の寝床/夜空の揺りかご/星のまどろみ
bell2 comboUp.a 出会いの鈴/駆け出す心/天河天翔/待ちきれない夜
staff1 elWeak.a 星の色分け/星座占い/超狐火・星/天球儀
staff2 crit.c 星を射る光/瞬く火花/狐火/超新星
tome1 wall.a 織り込む祈り/錦の頁/九重神眼/星の帳
tome2 heal.c 糸で縫う傷/星明かりの頁/繕い物/願いを書く短冊
baton1 atkUp.z 星の指揮/機織りの拍子/皆の願い/天河の号令
baton2 calm.a 陽炎/雲の陰/星の裏側/夜空に溶ける
chakram1 perWeak.a 糸巻き飛ばし/火炎車/八鈴天衝/北斗の柄杓
chakram2 longBuff.a 紡ぐ糸/回る糸車/星の巡り/終わらぬ機織り
chakram3 spendWeak.a 糸を手繰る/弱い星/煉獄九尾陣/堕ちる箒星
whip1 stagger.b 絹糸の鞭/求愛/星屑の帯/星の川の縄
whip2 atkDown.a 糸からめ/操る糸/繭に閉じる/星空に縫いとめる
katana1 spendBuff.a 糸切りの刃/想いを溜めて/神狐星火/一年分の想い
katana2 pierce.a 織り目通し/絹を裂く/雲を断つ/天河を割る
mirror1 reflect.a 水に映る星/双子星/炸裂気泡陣/彦星の返事
axe1 defDown.d 隕鉄の斧/星屑割り/提灯落とし/月の欠片
gauntlet1 cover.z 羽衣で包む/星影に隠す/織り重ねた盾/天の河原の壁
greatsword1 vsDefDown.a 星の大剣/布を裁つ/裁ち鋏の刃/夜空を裂く
hammer1 stagger.d 下駄蹴り/星の砧/重い織機/星が落ちる夜
scythe1 drain.a 三日月の鎌/星を摘む/夜を刈る/神光石火
spear1 pierce.b 針通し/一筋の光/銀の縫い針/天を縫う槍
sword1 perWeak.b 星の刃/糸のほつれ/綻びを追う/星降る剣
dagger1 crit.b 裁ちばさみ/布端そろえ/星を切り抜く/赤糸断ち
claw1 atkDown.b 糸を引く指/袖つかみ/離れたくない/すがる星の手
stick1 defDown.b 機の音/とんからり/ほつれ目叩き/夜なべの拍子`,
  Ghost: `
scythe1 perWeak.c 影のいたずら/一つずつ消す/種は見えない/グランドイリュージョン
scythe2 drain.a 魂を拝借/お代は元気で/消えた生気/亡霊の晩餐会
hammer1 stagger.d ハトのおとしもの/帽子で一発/大パンチ/大きなおとしもの
hammer2 crit.e 当たるも八卦/大当たりの槌/とっておきの種/奇跡の一打
chakram1 comboUp.a カード/切り混ぜ/手札が増える/五十二枚の嵐
chakram2 longWeak.a 解けない手品/輪っか通し/永久機関/終わらない奇術
chakram3 calm.a 消える奇術/入れ替わり/鳩が飛ぶ/最初から空箱
staff1 elWeak.a 相性占い/色当て/ドクロビーム/全てお見通し
staff2 defDown.b すてきステッキ/杖のひと振り/鎧を消します/布をめくれば
baton1 atkUp.z 開演です/助手を呼ぶ/花束の合図/満場の喝采
baton2 pierce.a 杖から光線/壁抜け/RSF/貫通マジック
dagger1 perWeak.a 仕込みナイフ/ナイフ投げ/連続カード/目隠し投げ
dagger2 crit.a 袖の下/いかさま/早業の一刺し/切り札
stick1 stagger.a びっくり/鳴り物入り/スリーセブン/種も仕掛けも
stick2 teamGuts.a お立ち合い/拍手をどうぞ/投げ銭の雨/千両役者
tome1 crit.d Woフォーチュン/占いの頁/運命のコイン/大吉を引く
tome2 wall.a 箱の中へ/鏡の仕掛け/脱出の奇術/絶対に当たらない
gauntlet1 pierce.b 体当たり/通り抜け/びっくりドクロ/幽霊の手
gauntlet2 cover.c 身代わり人形/帽子の中へ/すり替えの盾/煙の標的
cannon1 reload.a 人間大砲/鳩の砲弾/ドクロ大砲/最後の大仕掛け
mirror1 reflect.a 鏡の幽霊/映らない客/合わせ鏡の間/無限の幽霊
axe1 defDown.d 箱割り/箱の胴切り/コンビネーション/真っ二つの奇術
bell1 regen.a 幕間の休憩/楽屋のお茶/墓守の子守歌/墓場の安らぎ
fan1 defUp.a 煙幕/目くらましの扇/暗転/見えない舞台
flute1 heal.b 笛と蛇/夜霧の調べ/花の出る笛/大団円の復活劇
greatsword1 vsDefDown.a 大きな鋸/無防備なお客/仕掛け大剣/舞台ごと両断
katana1 spendBuff.a 手品の溜め/一瞬の芸/息をのむ間/一世一代の奇術
spear1 first.b 幕が開いた/挨拶代わり/最初の驚き/幕開けの大技
sword1 longBuff.a 剣のみ/続きは次の幕/鳴りやまぬ喝采/千秋楽なし
whip1 atkDown.a 万国旗/鎖抜け/操り糸/客席の金縛り
claw1 calm.b 透ける手/白い手袋/爪だけ残して/指先で消す
bow1 stagger.c おもちゃの弓矢/矢が花束に/頭の上の林檎/時間差の一矢`,
  Spooky: `
chakram1 longWeak.a かぼちゃ飛ばし/回るお面/眠れない夜/終わらない祭り
chakram2 defDown.b カード・クラブ/いたずら書き/くり抜き/中身は空っぽ
chakram3 crit.b 三枚引き/ルーレット/連続カード/運命の輪
tome1 crit.d Woフォーチュン/怖い話/運命のコイン/最後の頁
tome2 wall.a お守りの頁/畑の教え/お化け避け/収穫祭の結界
scythe1 perWeak.c 麦刈り/夜の畑/かかしの鎌/グランドイリュージョン
scythe2 spendWeak.a 刈り入れ時/実った恐怖/魂の収穫/ハロウィンの終わり
staff1 elWeak.a 提灯の灯/鬼火の色/ドクロビーム/怨念の光
staff2 drain.a 魂を吸う灯/青い炎/熟れた魂/お菓子か魂か
axe1 vsDefDown.a 薪の一割り/まっぷたつ/大きなおとしもの/夜を割る斧
axe2 stagger.d 体当たり/板戸破り/倒れるかかし/嵐の夜
hammer1 stagger.e 棒で叩く/グリンネーション/大袋の一振り/屋根が落ちる
hammer2 defDown.d 釘打ち/ごろん頭突き/墓石落とし/大釜返し
dagger1 perWeak.a 藁の針/呪いの釘/カラスの群れ/丑三つ時
dagger2 calm.a ただのかかし/黒猫/夜霧の畑/誰もいない畑
bell1 crit.a スリーセブン/夜回りの鈴/真夜中の十二時/大当たりの鐘
bell2 heal.a 飴をちょうだい/ほくほく煮/甘い焼き芋/山盛りの菓子
gauntlet1 stagger.b 大パンチ/びっくり/びっくりドクロ/飛び出す拳
gauntlet2 cover.c 畑の番人/両手を広げて/畑番の意地/一本足の誓い
cannon1 reload.a ランタン砲/RSF/肝試し花火/夜空を焦がす砲
fan1 defUp.a 藁の屋根/マントの中/霧の夜/幽霊屋敷
flute1 heal.b ふくろうの笛/収穫の歌/お祭りの調べ/夜明けの鶏
greatsword1 vsDefDown.b 丸太の剣/隙だらけの畑/畑荒らし/満月の大剣
katana1 spendBuff.a 魂を込める/静かなかかし/月下の一刀/宿った魂の力
spear1 first.b すてきステッキ/藪から棒/跳ねるかかし/片足の大跳躍
sword1 longBuff.a ハトのおとしもの/祭りは続く/燃える提灯/朝まで踊れ
whip1 atkDown.a 縄しばり/藁の縄/怖くて動けない/百鬼夜行
claw1 first.c 暗がりの手/そで引き/飛びつく影/墓場からこんばんは
stick1 crit.f 空き缶ドラム/骨のばち/夜祭りの乱打/百鬼の大太鼓
bow1 atkDown.b 案山子の矢/藁の矢/化かす一射/力の抜ける月`,
});
// 上の表を、3体の表と同じ形にする: { 種族: { 'sword1': [効果, 続くラウンド, [名前, 威力, ガッツ, 効果量] × 4] } }
const beatQuestArmAllRows = () => Object.fromEntries(Object.entries(BEAT_QUEST_ARM_ALL).map(([sp, s]) => [sp, Object.freeze(Object.fromEntries(s.trim().split('\n').map((l) => {
  const [key, grade, ...n] = l.split(' '), G = BEAT_QUEST_ARM_GRADES[grade];
  return [key, [G.fx, G.turns, ...n.join(' ').split('/').map((name, i) => [name, ...G.rows[i]])]];
})))]));
// 自分の技2つを、BEAT_QUEST_ARM_OWN と同じ形にする(say は効果の説明の文を引く関数)
const beatQuestArmAllOwn = (say) => Object.fromEntries(Object.entries(BEAT_QUEST_ARM_ALL_OWN).map(([sp, s]) => [sp, Object.freeze(Object.fromEntries(s.split('|').map((x) => {
  const [id, , pg, fx, v, turns] = x.split(' '), [power, guts] = pg.split('/').map(Number);
  return [id, Object.freeze({ power, guts, ...(fx ? { [fx]: fx === 'crit' ? Number(v) : Number(v) / 100, ...(turns ? { turns: Number(turns) } : {}) } : {}), say: say(fx, Number(v)) })];
})))]));

# ♪ぽっけ♪へ　第10章「夜の城」の絵と修行

[制作前一覧](../bq-ch4-plus-art-queue-20261219-0203.md)と[第10章の台本](https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-astra-2026-12-12/received/ch10-script-draft_v2.md)で場所を照合しました。**地図1枚、場面14枠、修行の小窓4か所**は他の場面の絵で仮置きです。山場では**第92話の夜鳥と第93話の影ネズミ**に新しい絵が必要です。イチーカとデュラハンは既存の顔と全身を使えます。

## 地図　星が動かない夜の城

左下の門から宿を抜けて、右奥の高窓が目印の大広間へ。回廊を左へ戻り、談話室を経て最上階へ進みます。実線と話数は本筋、点線と括弧は修行です。地図に線・文字・人物を描き込まず、城外の暗さと石燈の光で道を見せます。第100話の夜明けは隠します。

|左端|左寄り|中央|右寄り|右端|
|---|---|---|---|---|
| |99 談話室|100 騎士の広間| | |
| |98 歌い手の台|97 譜面棚|96 夜番の荷|95 大広間|
|（石庭の小径）| |（高窓の渡り廊下）|94 古い厩|（夜番の荷置き場）|
|91 見張り門|92 石庭|93 宿の窓|（厩の裏庭）| |

仮の地図は `images/story-bg/bq_castle_hall.jpg`。専用絵に替えるときは `BEAT_QUEST_MAPS[10]` の絵と `BEAT_QUEST_MAP_CH10` の目印14点を合わせます。縦横ともに道と建物のずれがないか確かめたら `BEAT_QUEST_MAP_STANDIN` の10を外します。

## 場面と山場

「gate」は `BEAT_QUEST_STORY_BG_CH10` の `<night_gate・仮>` です。表の「＝」の右は現在の背景IDです。場面ごとに絵が届いたら `BEAT_QUEST_STORY_BG` の本番の表に移します。戦闘背景は道中2戦と山場で共用します。制作欄は山場の絵についてです。

|話|場所と仮の背景|戦闘背景|山場／今の絵|制作|
|---|---|---|---|---|
|91 夜の門|gate 城外の見張り門＝bq_field_gate、star 門から見える宿裏と動かない星＝bq_village_night|gate|月門の見張り影／Ghost|既存|
|92 待ち明かり|garden 石庭と回廊＝bq2_fog_bridge|garden|石庭の夜鳥／Iblis|**要新規**|
|93 小さな宿の歌|inn 城の宿と窓辺＝bq2_inn_room_night、star 門から見える宿裏と動かない星＝bq_village_night|star|宿裏の影ネズミ／Ham|**要新規**|
|94 足音の先|stable 古い厩と裏口＝bq3_storehouse|stable|夜番の足音／KenshiMocchi|既存|
|95 窓へ歌う人|hall 大広間の高窓＝bq_castle_hall|hall|広間の音喰らい／BqNoise|既存|
|96 夜番の荷|load 宿と荷物＝bq2_inn_room_night、back 外通路と荷棚＝bq_castle_cellar|back|荷棚の鎧／Henger|既存|
|97 空の額縁|frame 上階の古い譜面棚＝bq2_library、回想 みゅあの部屋＝bq0_mua_room（既存）|frame|譜面棚を守る鎧／DarkHenger|既存|
|98 団長の印|platform 回廊と歌い手の台＝bq_castle_cellar|platform|黒い楽団の下っぱ隊長／BqBandMember|既存|
|99 夜明け前の席|parlor 宿の談話室＝bq2_inn_room_night、watch 城門の交代場所＝bq2_lighthouse_night|watch|夜番への引き継ぎ／KenshiMocchi|既存|
|100 割れない夜|knight 最上階の広間＝bq_castle_hall、dawn 城から望む夜明け＝bq2_breakwater_dawn|knight|デュラハン／Durahan|既存|

### 場面をつなぐ目印

- **第91〜93話**　見張り門の開き幅は一人分。案内燈を帰り道へ半分だけ向けます。門をくぐったあとと宿裏の戦いで同じ星が見えます。庭の石燈は三つ。宿は窓の一つだけ明るくし、裏戸をかじる敵は灯りの手前に置きます。
- **第94〜96話**　厩の木片は風で鳴らない結び方。大広間は高窓を一つだけ開け、窓辺に水を置きます。イチーカを背景に描き込むと話者の絵と重なるので、立てる空間を残します。夜番の荷は風呂敷の隙間に皿が一枚、持ち手に棒を一本。荷棚の鎧と空いた帰り道が別々に見える構図です。
- **第97〜99話**　額縁の中は二人の足元を示す印だけ。父の鼻歌を思い出す場面は、第0章のみゅあの部屋をそのまま使い、次の台詞で譜面棚に戻ります。背後に細い通路が続きます。歌い手の台は黒い団長印と回る燭台。帰り道を塞ぐ影と、引き継ぐ小さな灯りを区別します。談話室には誰も座っていない椅子を置きます。
- **第100話**　首のない騎士と盾の後ろに空の額、広間に戻る踊り場に灯りを一つ残します。父の体と黒い譜面の関係は勝利後にデュラハンが語ります。[父の設定](https://github.com/aknkakykhk-maker/monhero/blob/main/docs/progress/beat-quest-story-2026-12-11/mu-father-plan.md)どおり、戦いの前にはその姿を見せません。「夜の調べ」を拾って初めて空が白み、帰り道から示す地図の向こうに次章の塔が見えます。章の外は既存の `monhero_plaza` に戻ります。

## 敵と話者の絵

- **新規**　第92話は羽ばたいて石燈を消そうとする夜鳥。第93話は宿裏の戸をかじる小さな影ネズミ。翼と細長い尾で、地図の小さな顔でも見分けられるようにします。[難しさCの敵表](../bq-balance-c-20261219-1832-codex3/enemies.md)の種族・技・曲を保ち、専用の絵は `look` で替えます。
- **既存の話者**　第92・95話のミーアは `npc_mia`、第98話の下っぱ隊長は `npc_minion_boss`。石庭の人と時計番は名札だけです。第91話のゴーストは情景の文で登場します。
- **第95・97話のイチーカ**　台本のいちかは `ichika_bq`。顔は `images/story-guests/ichika-bq/face/ichika_normal.PNG`、全身は同じフォルダの一つ上の `ichika_normal.PNG`。大文字の拡張子を保ちます。
- **第96・97・100話の姿**　全身は `images/monsters/`、顔は `images/monster-icons/face/` です。両方に下表の同名の絵があります。第100話の話者 `npc_durahan` もこの組み合わせです。

|話|種族|表示する姿|全身・顔のファイル名|
|---|---|---|---|
|96|Golem|Henger|henger.png|
|97|Zan|DarkHenger|c038.png|
|100|KenshiMocchi|Durahan|durahan.png|

## 修行の小窓

地図と修行の案内は `BEAT_QUEST_TRAIN_SPOTS[10]` の同じ `pic` を使います。仮絵の場所は `images/story-bg/`。各話のクリア後に開き、戦う相手は主だけです。手下2体は以前の3連戦の設定です。

|修行の場|開く話|選べるLv|手下2体|主|小窓の仮絵|
|---|---:|---|---|---|---|
|石庭の小径|91|92〜100|Ghost・Monol|石庭の主／Spooky|bq2_bg_fog_bridge.jpg|
|厩の裏庭|93|94〜102|Ham・Zan|厩の主／Suezo|bq3_bg_storehouse.jpg|
|夜番の荷置き場|95|96〜104|KenshiMocchi・Golem|荷置き場の主／MelWhip|bq_castle_cellar.jpg|
|高窓の渡り廊下|97|98〜106|Pixie・Spooky|高窓の主／Ghost|bq2_bg_lighthouse_night.jpg|

石燈、木片、風呂敷、高窓を一つずつ中心に置きます。地図の40×40px、案内の44×44pxで暗くても判別できるか、幅320・390・横844と縦横の切り替えで確認します。専用絵が入ったら地図と台詞に隠れる場所、星の見える向き、第100話で夜が明ける時点を再確認します。

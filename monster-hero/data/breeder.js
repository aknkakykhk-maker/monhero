// ==================== 教えカード用アイコン ====================
// TEACHING_CARDSのicon欄(教えカードの表示アイコン)として使用。モンスターとは無関係。
// ニコラオ(旧おりょう)。2026-09-18にキャラクターを差し替えた。
// id は 'oryo' のまま据え置く。持ち込み中のアシストカード(mh_teaching_roster)と、
// 攻撃バフの種別キー(ゴーレムの固有技も同じキーを使う)がこのIDで保存されているため。
const NICOLAO_FACE_ICON = "images/breeder-icons/nicolao.png?v=fc5a1318af2d";
const DRA_FACE_ICON = "images/breeder-icons/dra.png?v=423f4119d101";
const MYARU_FACE_ICON = "images/breeder-icons/myaru.png?v=88a5201c9b51";
const ATSU_FACE_ICON = "images/breeder-icons/atsu.png?v=3df879752dee";
const MUA_FACE_ICON = "images/breeder-icons/mua.png?v=7b9524560573";
const MOCCHI_PET_ICON = "images/breeder-icons/mocchi-pet.png?v=b0e61758fca4";
const GEZUDERO_ICON = "images/breeder-icons/gezudero.png?v=d79a38ee0679";
const MELOPANMAN_ICON = "images/breeder-icons/melopanman.png?v=1eba631f1832";
const CADMIUM_FACE_ICON = "images/breeder-icons/cadmium.png?v=bfaf6e5ecfad";
// ももすけのカード用の顔アイコン。助手の表情画像(小さい)をそのまま使う
const MOMOSUKE_FACE_ICON = "images/assistant/face/momosuke_happy.PNG?v=0bfd697a5d1f";
const KIKI_FACE_ICON = "images/breeder-icons/kiki.PNG?v=35362d7b6e3e";
const POLTZ_FACE_ICON = "images/breeder-icons/poltz.PNG?v=a17ca7fa2869";
// きゅうこ(2026-10-22)。顔アイコン(案B)をそのまま使う
const KYUKO_FACE_ICON = "images/assistant/face/kyuko_happy.PNG?v=38cc7a61a4ea";
// ソラシド(2026-10-27)。顔アイコンをそのまま使う(きゅうこと同じ形。字のアイコンのままだと、マーケットで「?」の箱になった)
const SORASHIDO_FACE_ICON = "images/assistant/face/sorashido_happy.PNG?v=ad0afb356c2c";
// えるびん(2026-11-05)。顔アイコンをそのまま使う(きゅうこ・ソラシドと同じ形)
const ERUBIN_FACE_ICON = "images/assistant/face/erubin_happy.PNG?v=b54a78f745e0";
// お話の背景絵(2026-11-05 社長「背景絵がない」「今後のイベントや今のパンドラのイベントにも使いたい」)。どのお話からも使える共通の背景。台本の行の bg:'<名前>' で切り替える(次に bg を書いた行まで続き、bg:'none' で消す。一覧は docs/progress/story-bg/README.md)。
//   1080×1080 の正方形で、大事なものは真ん中に寄せてある(縦の画面は左右、横の低い画面は上下が切れても見える)。ほかのお話でも使ってよい
const STORY_BG_DESERT_PALACE = "images/story-bg/desert_palace.jpg?v=890ff3607962";     // 石油王の世界: 砂漠の夕方と白い宮殿・ラクダ
const STORY_BG_DESERT_OILFIELD = "images/story-bg/desert_oilfield.jpg?v=59471d02fcb6"; // 石油王の世界: 夕方の油田
const STORY_BG_DESERT_HALL = "images/story-bg/desert_hall.jpg?v=8d88e8cb5328";         // 石油王の世界: 宮殿の中(アーチの回廊と赤い絨毯)
const STORY_BG_MONHERO_PLAZA = "images/story-bg/monhero_plaza.jpg?v=cbac85431b63";     // モンヒロの世界: いつもの場所(横から見た村の広場: 青い屋根の納屋・金の丸屋根の神殿と泉・奥に山と湖と滝。2026-11-05 ほかの背景と同じ平たい絵柄に)
const STORY_BG_MONHERO_TOWN = "images/story-bg/monhero_town.jpg?v=802681764caa";       // モンヒロの世界: 街(服の店とカフェの通り)
const STORY_BG_MONHERO_NIGHT = "images/story-bg/monhero_night.jpg?v=7e853206a9e1";     // モンヒロの世界: 夜(上の絵を夜の色にして、月と星・戸口や泉の明かりを足したもの)
const STORY_BG_MONHERO_PLAZA_EVENING = "images/story-bg/monhero_plaza_evening.jpg?v=e6a0284956a1"; // モンヒロの世界: いつもの場所の夕方(上の絵を夕方の色に)
const STORY_BG_FOREST_DEEP = "images/story-bg/forest_deep.jpg?v=cb761f947e90";         // 森の奥(昼・光の筋と小道の原っぱ)
const STORY_BG_FOREST_EVENING = "images/story-bg/forest_evening.jpg?v=bd1ff698814e";   // 森の奥(夕方)
const STORY_BG_FOREST_NIGHT = "images/story-bg/forest_night.jpg?v=c81c56738292";       // 森の奥(夜・蛍)
const STORY_BG_FOREST_MORNING = "images/story-bg/forest_morning.jpg?v=f4ff723a3e67";   // 森の奥(朝・もや)
const STORY_BG_DARK_VOID = "images/story-bg/dark_void.jpg?v=6c4987dd8307";             // 暗やみ(心の中・箱の中など。うすい鎖の影と光の粒)
// 一枚絵(台本の行の still:'名前'。その行だけ立ち絵を消して絵を見せる・60-app.jsx)。咲かせて！ハナウタ・ノート 第8話の最後のライブ(2026-11-23 社長の絵・r1119-115。原本 docs/progress/beat/event-flower3/assets/finale-live-still.png・2:1)
const STORY_STILL_FLOWER3_FINALE_LIVE = "images/story-bg/flower3_finale_live.jpg?v=c17b3f46ec45";
// 同じ一枚絵の縦の画面用(2026-11-23 社長の縦の絵・台帳 r1119-115 追記2「縦の絵を使う・幅に合わせる」。原本 finale-live-still-tate.png・1184×2096)。表の名前は「一枚絵の名前_tate」
const STORY_STILL_FLOWER3_FINALE_LIVE_TATE = "images/story-bg/flower3_finale_live_tate.jpg?v=56946baa372f";
// モンヒロサクセスの育成場の町の門(2026-11-14 社長の絵・看板「育成場」。原本 tools/art-sources/monhero-success-2026-11-14/town-gate-1024x1536.png)。
//   縦2:3なので、縦長の画面では左右が少し切れる。お話「モンヒロサクセス」第1話の冒頭・第2話の町に着く場面
const STORY_BG_MONSUC_GATE = "images/story-bg/monsuc_gate.jpg?v=73a1779eec12";
// お話「モンヒロサクセス」第2話の町の中の場面(2026-11-15 ココロ4)。絵はモンサクの画面と同じファイルを指す(写しは作らない)
const STORY_BG_MONSUC_HOME = "images/success/scenes/home-autumn-day.png?v=a1663d245c0c";         // 住む場所(秋・昼)
const STORY_BG_MONSUC_WATERFALL = "images/success/scenes/training-waterfall.png?v=a5dd08d94443"; // 修行の大滝
const STORY_BG_MONSUC_DEBUT = "images/success/scenes/venue-debut.png?v=d2380d73411c";            // デビュー戦の会場
const STORY_BG_MONSUC_ARENA = "images/success/arena/arena-hero.png?v=cb3d50e8c8de";              // 闘技場(横長。縦長の画面では左右が切れる)
// ビートクエスト第1章の背景（r1212-002、原本は tools/art-sources/beat-quest/received/）。
const STORY_BG_BQ_ROOM = "images/story-bg/bq_room.jpg?v=b9573ba845d4"; // {name}の部屋(朝)
const STORY_BG_BQ_CASTLE_HALL = "images/story-bg/bq_castle_hall.jpg?v=d60766faa7fd"; // ハーモニア城 王様の間
const STORY_BG_BQ_TOWN_SHOP = "images/story-bg/bq_town_shop.jpg?v=fb4dc34aa2cd"; // 城下町の道具屋
const STORY_BG_BQ_CASTLE_CELLAR = "images/story-bg/bq_castle_cellar.jpg?v=0310dd9dd996"; // 城の地下
const STORY_BG_BQ_FIELD_GATE = "images/story-bg/bq_field_gate.jpg?v=59af4ed334e8"; // 城の門と色の抜けた草原
const STORY_BG_BQ_VILLAGE_DAY = "images/story-bg/bq_village_day.jpg?v=58d9f30f8fe4"; // タンバリン村(昼)
const STORY_BG_BQ_VILLAGE_NIGHT = "images/story-bg/bq_village_night.jpg?v=12ba818603f3"; // タンバリン村(夜・前夜祭)
const STORY_BG_BQ_VILLAGE_FESTIVAL = "images/story-bg/bq_village_festival.jpg?v=a02ab4335a17"; // タンバリン村(収穫祭)
const STORY_BG_BQ_INN_ROOM = "images/story-bg/bq_inn_room.jpg?v=af6b34bae515"; // 村の宿屋
const STORY_BG_BQ_WINDMILL_HILL = "images/story-bg/bq_windmill_hill.jpg?v=c1d39856228f"; // 風車の丘
const STORY_BG_BQ_WHEAT_MAZE = "images/story-bg/bq_wheat_maze.jpg?v=22787612c3a0"; // 麦畑の迷路
const STORY_BG_BQ_WHISPER_CAVE = "images/story-bg/bq_whisper_cave.jpg?v=1cbc24193051"; // ささやきの洞くつ
const STORY_BG_BQ_WATCHTOWER = "images/story-bg/bq_watchtower.jpg?v=cda61e868914"; // 岩の原と見張り塔
const STORY_BG_BQ_GREAT_ROCK = "images/story-bg/bq_great_rock.jpg?v=73b81bcf3fbe"; // 草原の大岩
// ビートクエスト第2章「港町ミナトーン」の背景(2026-12-13 チャッピー作。原本 tools/art-sources/beat-quest-ch2/received/<名前>.png・1080×1080 の JPEG にそろえただけ)
const STORY_BG_BQ2_FOG_BRIDGE = "images/story-bg/bq2_bg_fog_bridge.jpg?v=cf602cc60c76";
const STORY_BG_BQ2_LIGHTHOUSE_DAY = "images/story-bg/bq2_bg_lighthouse_day.jpg?v=de6e48f0bd70";
const STORY_BG_BQ2_LIGHTHOUSE_NIGHT = "images/story-bg/bq2_bg_lighthouse_night.jpg?v=395a8f32ce5f";
const STORY_BG_BQ2_HARBOR_INN = "images/story-bg/bq2_bg_harbor_inn.jpg?v=108866efd6f5";
const STORY_BG_BQ2_HARBOR_CLEAR = "images/story-bg/bq2_bg_harbor_clear.webp?v=5fb81db404e1";
const STORY_BG_BQ2_PIER = "images/story-bg/bq2_bg_pier.jpg?v=9ab4cc055947";
const STORY_BG_BQ2_LIBRARY = "images/story-bg/bq2_bg_library.jpg?v=5219c03958c6";
const STORY_BG_BQ2_INN_ROOM_NIGHT = "images/story-bg/bq2_bg_inn_room_night.jpg?v=04cff4906f58";
const STORY_BG_BQ2_BREAKWATER_DAWN = "images/story-bg/bq2_bg_breakwater_dawn.jpg?v=ea04676ee491";
const STORY_BG_BQ2_UNDERSEA_PASSAGE = "images/story-bg/bq2_bg_undersea_passage.jpg?v=c2ac3dc06bc8";
const STORY_BG_BQ2_UNDERSEA_HALL = "images/story-bg/bq2_bg_undersea_hall.jpg?v=04c5b2adcd9e";
// ビートクエスト第3章「宝箱の島」の背景(2026-12-19 ぽっけ作・社長 OK。原本 tools/art-sources/beat-quest-ch3/received/<名前>.png・原寸 1254×1254 のまま JPEG へ)
const STORY_BG_BQ3_BEACH = "images/story-bg/bq3_bg_beach.jpg?v=48bd35bddd42"; // 島の浜(第1・9話)
const STORY_BG_BQ3_GROVE = "images/story-bg/bq3_bg_grove.jpg?v=1d026c2599a5"; // 浜の林(第2話)
const STORY_BG_BQ3_BELL_TOWN = "images/story-bg/bq3_bg_bell_town.jpg?v=edc237d67cf3"; // 鈴の通り(第3話)
const STORY_BG_BQ3_ISLAND_INN = "images/story-bg/bq3_bg_island_inn.jpg?v=5c2867e4454c"; // 島の宿(第3・6・9話)
const STORY_BG_BQ3_HERB_HILL = "images/story-bg/bq3_bg_herb_hill.jpg?v=60f291b79364"; // 薬草畑(第5話)
const STORY_BG_BQ3_CHEST_CAPE = "images/story-bg/bq3_bg_chest_cape.jpg?v=87e8c00a2bd3"; // 岬(第10話・色が戻る前)
const STORY_BG_BQ3_CHEST_CAPE_COLOR = "images/story-bg/bq3_bg_chest_cape_color.jpg?v=186682d0a7a9"; // 岬(第10話・色が戻った後)
const STORY_BG_BQ3_ISLAND_QUAY = "images/story-bg/bq3_bg_island_quay.jpg?v=0fd6cf3dd93c"; // 荷揚げ場(第6・8話)
const STORY_BG_BQ3_STOREHOUSE = "images/story-bg/bq3_bg_storehouse.jpg?v=307b1dd86a27"; // 倉庫(第7・8話)
// ビートクエスト体験版の告知ポスター(2026-12-15 チャッピー作の絵の下の帯に「12月15日 15時 公開」を入れた物。原本 tools/art-sources/beat-quest-trial/received/)。
//   告知のお話「広場の掲示板」の一枚絵(still:'bq_trial_notice')。一枚絵は横 2:1 なので横長(1000×500)、縦の画面は正方形(880×880・_tate)を幅いっぱいに出す。
//   正方形は更新情報の絵と同じファイルを指す(写しは作らない)
const STORY_STILL_BQ_TRIAL_NOTICE = "images/events/beat-quest-trial-notice-wide.jpg?v=eb2d0a696aa5";
const STORY_STILL_BQ_TRIAL_NOTICE_TATE = "images/events/beat-quest-trial-notice.jpg?v=bb9c3443899e";
// 第0章の背景。台本は既存の章と同じく場所の名前だけを使う。
const STORY_BG_BQ0_TOWN_MORNING = "images/story-bg/bq0_town_morning.jpg?v=81f7a20f0747";
const STORY_BG_BQ0_BELL_TOWER = "images/story-bg/bq0_bell_tower.jpg?v=caa93bad152f";
const STORY_BG_BQ0_MUA_ROOM = "images/story-bg/bq0_mua_room.jpg?v=5796e59cfbaf";
const STORY_BG_BQ0_MOTHER_SONG = "images/story-bg/bq0_mother_song.jpg?v=5588482e6528";
const STORY_BG_BQ0_BIRTHDAY_DOOR = "images/story-bg/bq0_birthday_door.jpg?v=ecc2e44a403a";
const STORY_BG_BQ0_TOWN_SILENT = "images/story-bg/bq0_town_silent.jpg?v=e74301805ac4";
// 第4章(2026-12-22・プログラムで描いた絵。描き方 docs/spec/BEAT_QUEST_SCENE_ART.md)
const STORY_BG_BQ4_GATE = "images/story-bg/bq4_bg_gate.webp?v=a07b99ad1ae2";
const STORY_BG_BQ4_YARD = "images/story-bg/bq4_bg_yard.webp?v=c640ac3d1e0c";
const STORY_BG_BQ4_INN = "images/story-bg/bq4_bg_inn.webp?v=1e08f2ed05f8";
const STORY_BG_BQ4_STAIRS = "images/story-bg/bq4_bg_stairs.webp?v=62a2656c248c";
const STORY_BG_BQ4_SQUARE = "images/story-bg/bq4_bg_square.webp?v=28a463f83a75";
const STORY_BG_BQ4_QUARRY = "images/story-bg/bq4_bg_quarry.webp?v=4779a3513768";
const STORY_BG_BQ4_LEDGE = "images/story-bg/bq4_bg_ledge.webp?v=061a3756eacf";
const STORY_BG_BQ4_FLUE = "images/story-bg/bq4_bg_flue.webp?v=6910b8b0b569";
const STORY_BG_BQ4_HUT = "images/story-bg/bq4_bg_hut.webp?v=30711ccb06c8";
const STORY_BG_BQ4_TOWER = "images/story-bg/bq4_bg_tower.webp?v=714818ec1381";
const STORY_BG_BQ4_CHAINS = "images/story-bg/bq4_bg_chains.webp?v=eac660ece0cb";
const STORY_BG_BQ4_GALLERY = "images/story-bg/bq4_bg_gallery.webp?v=95aaa86ad9b7";
const STORY_BG_BQ4_BELL = "images/story-bg/bq4_bg_bell.webp?v=38ced0af634e";
const STORY_BG_BQ4_OUTLOOK = "images/story-bg/bq4_bg_outlook.webp?v=86fbdbcb969e";
const STORY_BG_BQ5_EDGE = "images/story-bg/bq5_bg_edge.webp?v=90544644b267";
const STORY_BG_BQ5_STUMP = "images/story-bg/bq5_bg_stump.webp?v=eea338f80558";
const STORY_BG_BQ5_SPRING = "images/story-bg/bq5_bg_spring.webp?v=c7b3ed47cd36";
const STORY_BG_BQ5_INN = "images/story-bg/bq5_bg_inn.webp?v=14621f27bbbc";
const STORY_BG_BQ5_SQUARE = "images/story-bg/bq5_bg_square.webp?v=36cdad343ffc";
const STORY_BG_BQ5_RED = "images/story-bg/bq5_bg_red.webp?v=29d13798b401";
const STORY_BG_BQ5_RIDGE = "images/story-bg/bq5_bg_ridge.webp?v=569be223322a";
const STORY_BG_BQ5_BROOK = "images/story-bg/bq5_bg_brook.webp?v=abf242be020e";
const STORY_BG_BQ5_SHELF = "images/story-bg/bq5_bg_shelf.webp?v=7d60b80f2eea";
const STORY_BG_BQ5_HOLLOW = "images/story-bg/bq5_bg_hollow.webp?v=c01170d21912";
const STORY_BG_BQ5_COUNTER = "images/story-bg/bq5_bg_counter.webp?v=ef7398d8735f";
const STORY_BG_BQ5_GARDEN = "images/story-bg/bq5_bg_garden.webp?v=feb996c02c18";
const STORY_BG_BQ5_GATE = "images/story-bg/bq5_bg_gate.webp?v=f1b236d7c630";
const STORY_BG_BQ5_EXIT = "images/story-bg/bq5_bg_exit.webp?v=9fdaf1d70078";
const STORY_BG_BQ6_ENTRANCE = "images/story-bg/bq6_bg_entrance.webp?v=4716b661b66f";
const STORY_BG_BQ6_MARKET = "images/story-bg/bq6_bg_market.webp?v=97f4f0ccbc31";
const STORY_BG_BQ6_INN = "images/story-bg/bq6_bg_inn.webp?v=d61a050e9134";
const STORY_BG_BQ6_WATCH = "images/story-bg/bq6_bg_watch.webp?v=4d9418836abe";
const STORY_BG_BQ6_RIDGE = "images/story-bg/bq6_bg_ridge.webp?v=c29156e447e6";
const STORY_BG_BQ6_WELL = "images/story-bg/bq6_bg_well.webp?v=f2f663207e37";
const STORY_BG_BQ6_CARGOWAY = "images/story-bg/bq6_bg_cargoway.webp?v=c34a0b8edd0b";
const STORY_BG_BQ6_CART = "images/story-bg/bq6_bg_cart.webp?v=00968d4f3d7e";
const STORY_BG_BQ6_SQUARE = "images/story-bg/bq6_bg_square.webp?v=9647f96662dc";
const STORY_BG_BQ6_DEEP = "images/story-bg/bq6_bg_deep.webp?v=73f6840f86d4";
const STORY_BG_BQ6_GATE = "images/story-bg/bq6_bg_gate.webp?v=64441e5511ec";
const STORY_BG_BQ6_SLOPE = "images/story-bg/bq6_bg_slope.webp?v=a7c651679f9e";
const STORY_BG_BQ7_SLOPE = "images/story-bg/bq7_bg_slope.webp?v=7d586371625a";
const STORY_BG_BQ7_TEA = "images/story-bg/bq7_bg_tea.webp?v=a7b6bd4c5191";
const STORY_BG_BQ7_TEACLEAR = "images/story-bg/bq7_bg_teaclear.webp?v=8a5b589fe6fa";
const STORY_BG_BQ7_SHELTER = "images/story-bg/bq7_bg_shelter.webp?v=1e087503c267";
const STORY_BG_BQ7_INN = "images/story-bg/bq7_bg_inn.webp?v=1de5faceafa0";
const STORY_BG_BQ7_PATH = "images/story-bg/bq7_bg_path.webp?v=220c5cb3337c";
const STORY_BG_BQ7_GORGE = "images/story-bg/bq7_bg_gorge.webp?v=a6c605092380";
const STORY_BG_BQ7_BELL = "images/story-bg/bq7_bg_bell.webp?v=b770ed46f0e0";
const STORY_BG_BQ7_CLIFF = "images/story-bg/bq7_bg_cliff.webp?v=58cd38f8fe9b";
const STORY_BG_BQ7_WOOD = "images/story-bg/bq7_bg_wood.webp?v=8017228d430b";
const STORY_BG_BQ7_RIDGE = "images/story-bg/bq7_bg_ridge.webp?v=5b30c3e6f3ea";
const STORY_BG_BQ7_CHUTE = "images/story-bg/bq7_bg_chute.webp?v=ccc426152d43";
const STORY_BG_BQ7_DAIS = "images/story-bg/bq7_bg_dais.webp?v=4ef7458f11fd";
const STORY_BG_BQ7_SUMMIT = "images/story-bg/bq7_bg_summit.webp?v=99286b94427d";
const STORY_BG_BQ7_DOORSTEP = "images/story-bg/bq7_bg_doorstep.webp?v=2099ce17668d";
const STORY_BG_BQ7_CARGO = "images/story-bg/bq7_bg_cargo.webp?v=6b88d8570929";
const STORY_BG_BQ7_NIGHT = "images/story-bg/bq7_bg_night.webp?v=c206f0e10620";
const STORY_BG_BQ7_DAWN = "images/story-bg/bq7_bg_dawn.webp?v=1165e516449a";
const STORY_BG_BQ8_BRIDGE = "images/story-bg/bq8_bg_bridge.webp?v=68a37758c9e7";
const STORY_BG_BQ8_STREET = "images/story-bg/bq8_bg_street.webp?v=381750a2dcd1";
const STORY_BG_BQ8_INN = "images/story-bg/bq8_bg_inn.webp?v=5bf277650ea6";
const STORY_BG_BQ8_WORKSHOP = "images/story-bg/bq8_bg_workshop.webp?v=ce317be54805";
const STORY_BG_BQ8_FACTORY = "images/story-bg/bq8_bg_factory.webp?v=4222e1f414a6";
const STORY_BG_BQ8_WIRE = "images/story-bg/bq8_bg_wire.webp?v=0237904a5bbf";
const STORY_BG_BQ8_TABLE = "images/story-bg/bq8_bg_table.webp?v=0de264d4ef55";
const STORY_BG_BQ8_WINDOW = "images/story-bg/bq8_bg_window.webp?v=4e3f1724fec6";
const STORY_BG_BQ8_BOX = "images/story-bg/bq8_bg_box.webp?v=01a0095464d8";
const STORY_BG_BQ8_SPRING = "images/story-bg/bq8_bg_spring.webp?v=291c5334cc48";
const STORY_BG_BQ8_HALL = "images/story-bg/bq8_bg_hall.webp?v=ac351ae128ee";
const STORY_BG_BQ8_GATE = "images/story-bg/bq8_bg_gate.webp?v=c88fb386f3ce";
const STORY_BG_BQ9_GATE = "images/story-bg/bq9_bg_gate.webp?v=9ff9851b0767";
const STORY_BG_BQ9_BRIDGE = "images/story-bg/bq9_bg_bridge.webp?v=3ff213c275ae";
const STORY_BG_BQ9_REST = "images/story-bg/bq9_bg_rest.webp?v=0502dcd92e8c";
const STORY_BG_BQ9_EDGE = "images/story-bg/bq9_bg_edge.webp?v=94faf46e0bf0";
const STORY_BG_BQ9_POND = "images/story-bg/bq9_bg_pond.webp?v=966cfb1ab794";
const STORY_BG_BQ9_FLOWER = "images/story-bg/bq9_bg_flower.webp?v=e3ad1fd378a1";
const STORY_BG_BQ9_DOOR = "images/story-bg/bq9_bg_door.webp?v=5127a6a38cae";
const STORY_BG_BQ9_STONE = "images/story-bg/bq9_bg_stone.webp?v=8b68d4df5df9";
const STORY_BG_BQ9_STAND = "images/story-bg/bq9_bg_stand.webp?v=90559fcace70";
const STORY_BG_BQ9_GARDEN = "images/story-bg/bq9_bg_garden.webp?v=159bf3c11de0";
const STORY_BG_BQ9_STAGE = "images/story-bg/bq9_bg_stage.webp?v=1bbb1ec337dc";
const STORY_BG_BQ9_DAWN = "images/story-bg/bq9_bg_dawn.webp?v=c8d4af116607";
const STORY_BG_BQ9_CASTLE = "images/story-bg/bq9_bg_castle.webp?v=bbe5467c14d8";
const STORY_BG_BQ10_GATE = "images/story-bg/bq10_bg_gate.webp?v=89134b2d53f6";
const STORY_BG_BQ10_STAR = "images/story-bg/bq10_bg_star.webp?v=3f7c685bfa62";
const STORY_BG_BQ10_GARDEN = "images/story-bg/bq10_bg_garden.webp?v=71fe64506c01";
const STORY_BG_BQ10_INN = "images/story-bg/bq10_bg_inn.webp?v=63438d411494";
const STORY_BG_BQ10_STABLE = "images/story-bg/bq10_bg_stable.webp?v=b29382076542";
const STORY_BG_BQ10_HALL = "images/story-bg/bq10_bg_hall.webp?v=ed0e88724930";
const STORY_BG_BQ10_LOAD = "images/story-bg/bq10_bg_load.webp?v=b58e4c6680b6";
const STORY_BG_BQ10_BACK = "images/story-bg/bq10_bg_back.webp?v=018c39cda4f3";
const STORY_BG_BQ10_FRAME = "images/story-bg/bq10_bg_frame.webp?v=31cdb89e4ed7";
const STORY_BG_BQ10_PLATFORM = "images/story-bg/bq10_bg_platform.webp?v=cf5d3f495a5f";
const STORY_BG_BQ10_PARLOR = "images/story-bg/bq10_bg_parlor.webp?v=93b16d57e112";
const STORY_BG_BQ10_WATCH = "images/story-bg/bq10_bg_watch.webp?v=b7559c27922f";
const STORY_BG_BQ10_KNIGHT = "images/story-bg/bq10_bg_knight.webp?v=9f3566de7198";
const STORY_BG_BQ10_DAWN = "images/story-bg/bq10_bg_dawn.webp?v=15d586771e31";
const STORY_BG_BQ11_LADDER = "images/story-bg/bq11_bg_ladder.webp?v=1d714ffb3e22";
const STORY_BG_BQ11_PRACTICE = "images/story-bg/bq11_bg_practice.webp?v=947abe1d632a";
const STORY_BG_BQ11_INN = "images/story-bg/bq11_bg_inn.webp?v=fdfec3fe984d";
const STORY_BG_BQ11_LIFT = "images/story-bg/bq11_bg_lift.webp?v=f4670f0e0608";
const STORY_BG_BQ11_STORE = "images/story-bg/bq11_bg_store.webp?v=e67a749847ef";
const STORY_BG_BQ11_BENCH = "images/story-bg/bq11_bg_bench.webp?v=aa4036c56edb";
const STORY_BG_BQ11_DESK = "images/story-bg/bq11_bg_desk.webp?v=4403f790a5de";
const STORY_BG_BQ11_CORE = "images/story-bg/bq11_bg_core.webp?v=7cb2e4125df5";
const STORY_BG_BQ11_SQUARE = "images/story-bg/bq11_bg_square.webp?v=3d54e58b1dcd";
const STORY_BG_BQ11_SUMMIT = "images/story-bg/bq11_bg_summit.webp?v=538c6dd3e7f5";
const STORY_BG_BQ12_STAIR = "images/story-bg/bq12_bg_stair.webp?v=e64ab0bbae28";
const STORY_BG_BQ12_SHELF = "images/story-bg/bq12_bg_shelf.webp?v=e32c4d552b27";
const STORY_BG_BQ12_WINDOW = "images/story-bg/bq12_bg_window.webp?v=5ee7dfe4051a";
const STORY_BG_BQ12_BRIDGE = "images/story-bg/bq12_bg_bridge.webp?v=2df2cdcd4e9e";
const STORY_BG_BQ12_WALL = "images/story-bg/bq12_bg_wall.webp?v=9d91d452683e";
const STORY_BG_BQ12_RETURN = "images/story-bg/bq12_bg_return.webp?v=710dcc08894b";
const STORY_BG_BQ12_SEATS = "images/story-bg/bq12_bg_seats.webp?v=5a0144989201";
const STORY_BG_BQ12_LIGHTS = "images/story-bg/bq12_bg_lights.webp?v=5c89cce57678";
const STORY_BG_BQ12_WINGS = "images/story-bg/bq12_bg_wings.webp?v=bd5832767b70";
const STORY_BG_BQ12_STAGE = "images/story-bg/bq12_bg_stage.webp?v=c505608d13f4";
const STORY_BG_BQ12_RELEASE = "images/story-bg/bq12_bg_release.webp?v=8efd6f65c061";
const STORY_SCENE_IMAGES = Object.freeze({
  bq0_town_morning: STORY_BG_BQ0_TOWN_MORNING,
  bq0_bell_tower: STORY_BG_BQ0_BELL_TOWER,
  bq0_mua_room: STORY_BG_BQ0_MUA_ROOM,
  bq0_mother_song: STORY_BG_BQ0_MOTHER_SONG,
  bq0_birthday_door: STORY_BG_BQ0_BIRTHDAY_DOOR,
  bq0_town_silent: STORY_BG_BQ0_TOWN_SILENT,
  bq_trial_notice: STORY_STILL_BQ_TRIAL_NOTICE,
  bq_trial_notice_tate: STORY_STILL_BQ_TRIAL_NOTICE_TATE,
  monsuc_gate: STORY_BG_MONSUC_GATE,
  // ビートクエスト第1章(台本の bg は bq_<名前>)
  bq_room: STORY_BG_BQ_ROOM,
  bq_castle_hall: STORY_BG_BQ_CASTLE_HALL,
  bq_town_shop: STORY_BG_BQ_TOWN_SHOP,
  bq_castle_cellar: STORY_BG_BQ_CASTLE_CELLAR,
  bq_field_gate: STORY_BG_BQ_FIELD_GATE,
  bq_village_day: STORY_BG_BQ_VILLAGE_DAY,
  bq_village_night: STORY_BG_BQ_VILLAGE_NIGHT,
  bq_village_festival: STORY_BG_BQ_VILLAGE_FESTIVAL,
  bq_inn_room: STORY_BG_BQ_INN_ROOM,
  bq_windmill_hill: STORY_BG_BQ_WINDMILL_HILL,
  bq_wheat_maze: STORY_BG_BQ_WHEAT_MAZE,
  bq_whisper_cave: STORY_BG_BQ_WHISPER_CAVE,
  bq_watchtower: STORY_BG_BQ_WATCHTOWER,
  bq_great_rock: STORY_BG_BQ_GREAT_ROCK,
  monsuc_home: STORY_BG_MONSUC_HOME,
  monsuc_waterfall: STORY_BG_MONSUC_WATERFALL,
  monsuc_debut: STORY_BG_MONSUC_DEBUT,
  monsuc_arena: STORY_BG_MONSUC_ARENA,
  desert_palace: STORY_BG_DESERT_PALACE,
  desert_oilfield: STORY_BG_DESERT_OILFIELD,
  desert_hall: STORY_BG_DESERT_HALL,
  monhero_plaza: STORY_BG_MONHERO_PLAZA,
  monhero_town: STORY_BG_MONHERO_TOWN,
  monhero_night: STORY_BG_MONHERO_NIGHT,
  monhero_plaza_evening: STORY_BG_MONHERO_PLAZA_EVENING,
  forest_deep: STORY_BG_FOREST_DEEP,
  forest_evening: STORY_BG_FOREST_EVENING,
  forest_night: STORY_BG_FOREST_NIGHT,
  forest_morning: STORY_BG_FOREST_MORNING,
  dark_void: STORY_BG_DARK_VOID,
  flower3_finale_live: STORY_STILL_FLOWER3_FINALE_LIVE,
  flower3_finale_live_tate: STORY_STILL_FLOWER3_FINALE_LIVE_TATE,
  // ビートクエスト第2章「港町ミナトーン」の場面(2026-12-13 チャッピー作・台本の <…・仮> の名前は data/assistants.js の BEAT_QUEST_STORY_BG がここへ引く)
  bq2_fog_bridge: STORY_BG_BQ2_FOG_BRIDGE,
  bq2_lighthouse_day: STORY_BG_BQ2_LIGHTHOUSE_DAY,
  bq2_lighthouse_night: STORY_BG_BQ2_LIGHTHOUSE_NIGHT,
  bq2_harbor_inn: STORY_BG_BQ2_HARBOR_INN,
  bq2_harbor_clear: STORY_BG_BQ2_HARBOR_CLEAR,
  bq2_pier: STORY_BG_BQ2_PIER,
  bq2_library: STORY_BG_BQ2_LIBRARY,
  bq2_inn_room_night: STORY_BG_BQ2_INN_ROOM_NIGHT,
  bq2_breakwater_dawn: STORY_BG_BQ2_BREAKWATER_DAWN,
  bq2_undersea_passage: STORY_BG_BQ2_UNDERSEA_PASSAGE,
  bq2_undersea_hall: STORY_BG_BQ2_UNDERSEA_HALL,
  // ビートクエスト第3章「宝箱の島」の場面(2026-12-19 ぽっけ作)
  bq4_gate: STORY_BG_BQ4_GATE,
  bq4_yard: STORY_BG_BQ4_YARD,
  bq4_inn: STORY_BG_BQ4_INN,
  bq4_stairs: STORY_BG_BQ4_STAIRS,
  bq4_square: STORY_BG_BQ4_SQUARE,
  bq4_quarry: STORY_BG_BQ4_QUARRY,
  bq4_ledge: STORY_BG_BQ4_LEDGE,
  bq4_flue: STORY_BG_BQ4_FLUE,
  bq4_hut: STORY_BG_BQ4_HUT,
  bq4_tower: STORY_BG_BQ4_TOWER,
  bq4_chains: STORY_BG_BQ4_CHAINS,
  bq4_gallery: STORY_BG_BQ4_GALLERY,
  bq4_bell: STORY_BG_BQ4_BELL,
  bq4_outlook: STORY_BG_BQ4_OUTLOOK,
  bq5_edge: STORY_BG_BQ5_EDGE,
  bq5_stump: STORY_BG_BQ5_STUMP,
  bq5_spring: STORY_BG_BQ5_SPRING,
  bq5_inn: STORY_BG_BQ5_INN,
  bq5_square: STORY_BG_BQ5_SQUARE,
  bq5_red: STORY_BG_BQ5_RED,
  bq5_ridge: STORY_BG_BQ5_RIDGE,
  bq5_brook: STORY_BG_BQ5_BROOK,
  bq5_shelf: STORY_BG_BQ5_SHELF,
  bq5_hollow: STORY_BG_BQ5_HOLLOW,
  bq5_counter: STORY_BG_BQ5_COUNTER,
  bq5_garden: STORY_BG_BQ5_GARDEN,
  bq5_gate: STORY_BG_BQ5_GATE,
  bq5_exit: STORY_BG_BQ5_EXIT,
  bq6_entrance: STORY_BG_BQ6_ENTRANCE,
  bq6_market: STORY_BG_BQ6_MARKET,
  bq6_inn: STORY_BG_BQ6_INN,
  bq6_watch: STORY_BG_BQ6_WATCH,
  bq6_ridge: STORY_BG_BQ6_RIDGE,
  bq6_well: STORY_BG_BQ6_WELL,
  bq6_cargoway: STORY_BG_BQ6_CARGOWAY,
  bq6_cart: STORY_BG_BQ6_CART,
  bq6_square: STORY_BG_BQ6_SQUARE,
  bq6_deep: STORY_BG_BQ6_DEEP,
  bq6_gate: STORY_BG_BQ6_GATE,
  bq6_slope: STORY_BG_BQ6_SLOPE,
  bq7_slope: STORY_BG_BQ7_SLOPE,
  bq7_tea: STORY_BG_BQ7_TEA,
  bq7_teaclear: STORY_BG_BQ7_TEACLEAR,
  bq7_shelter: STORY_BG_BQ7_SHELTER,
  bq7_inn: STORY_BG_BQ7_INN,
  bq7_path: STORY_BG_BQ7_PATH,
  bq7_gorge: STORY_BG_BQ7_GORGE,
  bq7_bell: STORY_BG_BQ7_BELL,
  bq7_cliff: STORY_BG_BQ7_CLIFF,
  bq7_wood: STORY_BG_BQ7_WOOD,
  bq7_ridge: STORY_BG_BQ7_RIDGE,
  bq7_chute: STORY_BG_BQ7_CHUTE,
  bq7_dais: STORY_BG_BQ7_DAIS,
  bq7_summit: STORY_BG_BQ7_SUMMIT,
  bq7_doorstep: STORY_BG_BQ7_DOORSTEP,
  bq7_cargo: STORY_BG_BQ7_CARGO,
  bq7_night: STORY_BG_BQ7_NIGHT,
  bq7_dawn: STORY_BG_BQ7_DAWN,
  bq8_bridge: STORY_BG_BQ8_BRIDGE,
  bq8_street: STORY_BG_BQ8_STREET,
  bq8_inn: STORY_BG_BQ8_INN,
  bq8_workshop: STORY_BG_BQ8_WORKSHOP,
  bq8_factory: STORY_BG_BQ8_FACTORY,
  bq8_wire: STORY_BG_BQ8_WIRE,
  bq8_table: STORY_BG_BQ8_TABLE,
  bq8_window: STORY_BG_BQ8_WINDOW,
  bq8_box: STORY_BG_BQ8_BOX,
  bq8_spring: STORY_BG_BQ8_SPRING,
  bq8_hall: STORY_BG_BQ8_HALL,
  bq8_gate: STORY_BG_BQ8_GATE,
  bq9_gate: STORY_BG_BQ9_GATE,
  bq9_bridge: STORY_BG_BQ9_BRIDGE,
  bq9_rest: STORY_BG_BQ9_REST,
  bq9_edge: STORY_BG_BQ9_EDGE,
  bq9_pond: STORY_BG_BQ9_POND,
  bq9_flower: STORY_BG_BQ9_FLOWER,
  bq9_door: STORY_BG_BQ9_DOOR,
  bq9_stone: STORY_BG_BQ9_STONE,
  bq9_stand: STORY_BG_BQ9_STAND,
  bq9_garden: STORY_BG_BQ9_GARDEN,
  bq9_stage: STORY_BG_BQ9_STAGE,
  bq9_dawn: STORY_BG_BQ9_DAWN,
  bq9_castle: STORY_BG_BQ9_CASTLE,
  bq10_gate: STORY_BG_BQ10_GATE,
  bq10_star: STORY_BG_BQ10_STAR,
  bq10_garden: STORY_BG_BQ10_GARDEN,
  bq10_inn: STORY_BG_BQ10_INN,
  bq10_stable: STORY_BG_BQ10_STABLE,
  bq10_hall: STORY_BG_BQ10_HALL,
  bq10_load: STORY_BG_BQ10_LOAD,
  bq10_back: STORY_BG_BQ10_BACK,
  bq10_frame: STORY_BG_BQ10_FRAME,
  bq10_platform: STORY_BG_BQ10_PLATFORM,
  bq10_parlor: STORY_BG_BQ10_PARLOR,
  bq10_watch: STORY_BG_BQ10_WATCH,
  bq10_knight: STORY_BG_BQ10_KNIGHT,
  bq10_dawn: STORY_BG_BQ10_DAWN,
  bq11_ladder: STORY_BG_BQ11_LADDER,
  bq11_practice: STORY_BG_BQ11_PRACTICE,
  bq11_inn: STORY_BG_BQ11_INN,
  bq11_lift: STORY_BG_BQ11_LIFT,
  bq11_store: STORY_BG_BQ11_STORE,
  bq11_bench: STORY_BG_BQ11_BENCH,
  bq11_desk: STORY_BG_BQ11_DESK,
  bq11_core: STORY_BG_BQ11_CORE,
  bq11_square: STORY_BG_BQ11_SQUARE,
  bq11_summit: STORY_BG_BQ11_SUMMIT,
  bq12_stair: STORY_BG_BQ12_STAIR,
  bq12_shelf: STORY_BG_BQ12_SHELF,
  bq12_window: STORY_BG_BQ12_WINDOW,
  bq12_bridge: STORY_BG_BQ12_BRIDGE,
  bq12_wall: STORY_BG_BQ12_WALL,
  bq12_return: STORY_BG_BQ12_RETURN,
  bq12_seats: STORY_BG_BQ12_SEATS,
  bq12_lights: STORY_BG_BQ12_LIGHTS,
  bq12_wings: STORY_BG_BQ12_WINGS,
  bq12_stage: STORY_BG_BQ12_STAGE,
  bq12_release: STORY_BG_BQ12_RELEASE,
  bq3_beach: STORY_BG_BQ3_BEACH,
  bq3_grove: STORY_BG_BQ3_GROVE,
  bq3_bell_town: STORY_BG_BQ3_BELL_TOWN,
  bq3_island_inn: STORY_BG_BQ3_ISLAND_INN,
  bq3_herb_hill: STORY_BG_BQ3_HERB_HILL,
  bq3_chest_cape: STORY_BG_BQ3_CHEST_CAPE,
  bq3_chest_cape_color: STORY_BG_BQ3_CHEST_CAPE_COLOR,
  bq3_island_quay: STORY_BG_BQ3_ISLAND_QUAY,
  bq3_storehouse: STORY_BG_BQ3_STOREHOUSE,
});
// スネグーラチカの高解像度の立ち絵。顔アイコン(make-face-icons.js)の元絵で、覚醒のほうはマーケットのアイコン商品で使う。
// 本体の絵(images-ally.js の SNEGUROCHKA_IMG)とは別ファイルなので、ここで持つ
const SNEGUROCHKA_MARKET_ICON = "images/monsters/SNEGUROCHKA.PNG?v=54c9540841fe";
const SNEGUROCHKA_AWAKENED_MARKET_ICON = "images/monsters/SNEGUROCHKA_AWAKENED.PNG?v=52c8eda68793";

// ==================== モンスター円盤石アイコン ====================
// DISC_STONE_BASE: 円盤石の土台画像(全モンスター共通)。作り方の詳細はBREEDER_MARKET_ITEMS手前のコメント参照。
const DISC_STONE_BASE = "images/disc-icons/disc-stone-base.PNG?v=7efd2d044cd3";
const ZAN_DISC_ICON = "images/disc-icons/zan.png?v=0f5cf76eb420";
const MITARASHI_DISC_ICON = "images/disc-icons/mitarashi.png?v=39933ff87253";
const ARK_DISC_ICON = "images/disc-icons/ark.png?v=55e7c1c5d1e9";
const IBLIS_DISC_ICON = "images/disc-icons/iblis.png?v=4d6d7f7f7234";
const SNEGUROCHKA_DISC_ICON = "images/disc-icons/snegurochka-disc.PNG?v=4a9061a24f42";
const UNDINE_DISC_ICON = "images/disc-icons/undine-disc.PNG?v=05e9349ea6ca";
const YAOBIKUNI_DISC_ICON = "images/disc-icons/yaobikuni-disc.PNG?v=c7fadb184f48";
const PLANT_DISC_ICON = "images/disc-icons/plant-disc.PNG?v=ba2a4d4da01e";
const MIA_DISC_ICON = "images/disc-icons/mia-disc.PNG?v=513bb59f0f75";
const FLORIEL_DISC_ICON = "images/disc-icons/floriel-disc.PNG?v=5540088534dc";
// フロリエルの変身前(小動物)の円盤石アイコン(2026-12-19。変身後は上の FLORIEL_DISC_ICON)
const FLORIEL_BASE_DISC_ICON = "images/disc-icons/floriel-base-disc.PNG?v=472cee79a127";
const PANDORA_DISC_ICON = "images/disc-icons/pandora-disc.PNG?v=09fccf4169ad";
const EIKI_DISC_ICON = "images/disc-icons/eiki-disc.PNG?v=6b109f4c0bbb";
// 剣士モッチーの円盤石。絵は node tools/image/make-disc-icon.js が共通の土台へ重ねて作ったもの
const KENSHI_MOCCHI_DISC_ICON = "images/disc-icons/kenshi-mocchi-disc.PNG?v=a81e0c3e5e4c";
// 近日公開予定のユグドラシル・メルホイップの円盤石(2026-09-28)。作り方は剣士モッチーと同じ
const YGGDRASIL_DISC_ICON = "images/disc-icons/yggdrasil-disc.PNG?v=d43fa9c9d026";
// ゴースト・スプーキー(2026-10-05・案の段階)。マーケットにはまだ並べていない
const GHOST_DISC_ICON = "images/disc-icons/ghost-disc.PNG?v=cec6b83b86a8";
const SPOOKY_DISC_ICON = "images/disc-icons/spooky-disc.PNG?v=ef5064c9770d";
const MEL_WHIP_DISC_ICON = "images/disc-icons/mel-whip-disc.PNG?v=0285cafa5a44";
// メロディー・クロミー(2026-10-07・実装予告)。作り方はほかの円盤石と同じ(make-disc-icon.js)。?v= は build.js が打ち直す
const MELODY_DISC_ICON = "images/disc-icons/melody-disc.PNG?v=9a689e32a7ce";
const KUROMY_DISC_ICON = "images/disc-icons/kuromy-disc.PNG?v=1c6f39d46901";
// イルミネ・ドリーミィ(2026-10-22・案の段階)。円盤石アイコン。商品はこのファイルの下の BREEDER_MARKET_ITEMS(近日追加)
const ILLUMINE_DISC_ICON = "images/disc-icons/illumine-disc.PNG?v=8bdb3953ac8f";
const DREAMY_DISC_ICON = "images/disc-icons/dreamy-disc.PNG?v=d5a2b288a2c3";
// キュービ・オリヒメ(2026-10-27・案の段階)。マーケットの「近日追加」の商品は開発部が作る
const KYUBI_DISC_ICON = "images/disc-icons/kyubi-disc.PNG?v=78d4d3ae821c";
const ORIHIME_DISC_ICON = "images/disc-icons/orihime-disc.PNG?v=427ab5657531";

const BREEDER_EVO_NAMES = {
  oryo: ["ニコラオの力", "ニコラオの気合", "ニコラオの憤怒"],
  dra: ["ドラの緑膝", "ドラの黒膝臭", "ドラの毒膝地獄"],
  cadmium: ["かどみうむの計算", "かどみうむの理論", "かどみうむの叡智"],
  mua: ["みゅあの愛", "みゅあの深愛", "みゅあの慈愛"],
  atsu: ["あつの挑発", "あつの暴言", "あつの怒号"],
  myaru: ["みゃるの薬", "みゃるの怪薬", "みゃるの禁薬"],
  kiki: ["ききの応援", "ききの本気", "ききの全力全開"],
  meloso: ["メロソの解析", "メロソの予測", "メロソの最適解"],
  poltz: ["ポルツの弁当", "ポルツの挫折", "ポルツの目覚め"],
  momosuke: ["ももすけのおねだり", "ももすけのだだこね", "ももすけの独り占め"],
  kyuko: ["きゅうこの譜面", "きゅうこの編曲", "きゅうこの交響曲"],
  sorashido: ["ソラシドの自動化", "ソラシドの全自動", "ソラシドの無人運転"],
  erubin: ["えるびんの見守り", "えるびんの静観", "えるびんの一閃"]
};

// かどみうむ(guts_buff)の進化段階ごとの効果量。
// 効果が「自動回復」と「上限アップ」の2系統×ライフ/ガッツの4項目あり、
// 実装側に条件分岐で散らばっていると表示との食い違いが起きやすいため、
// ここに1か所でまとめて持たせ、効果の適用も説明文の生成もこの値を参照する。
//   計算: 自動ガッツ回復0.5%・ガッツ上限3%
//   理論: 自動ライフ/ガッツ回復0.5%・ライフ/ガッツ上限5%
//   叡智: 自動ライフ/ガッツ回復1%・ライフ/ガッツ上限7%
const CADMIUM_TIERS = [
  { autoHp:0,     autoGuts:0.005, hpLimit:0,    gutsLimit:0.03 },
  { autoHp:0.005, autoGuts:0.005, hpLimit:0.05, gutsLimit:0.05 },
  { autoHp:0.01,  autoGuts:0.01,  hpLimit:0.07, gutsLimit:0.07 },
];

// ポルツ(buff_poltz)の進化段階ごとの効果量。かどみうむと同じく、効果の適用も説明文の生成も
// この表だけを見るようにして、実装と表示の食い違いを防ぐ。
//   charges     : カードを使ったあと、待機して発動できる敵攻撃の回数(Lvが上がるほど増える)
//   healGuts    : 1回発動するごとに回復する、実効最大ガッツに対する割合
//   gutsRecover : 1回発動するごとに加算する自動ガッツ回復(バトル中永続)
//   atk         : 1回発動するごとに加算する攻撃アップ(バトル中永続)。Lv3だけ
// 累計は charges 倍になる: 弁当=回復1%、挫折=回復5%、目覚め=回復10.5%・攻撃30%
const POLTZ_TIERS = [
  { charges:1, healGuts:0.2, gutsRecover:0.01,  atk:0 },
  { charges:2, healGuts:0.2, gutsRecover:0.025, atk:0 },
  { charges:3, healGuts:0.2, gutsRecover:0.035, atk:0.10 },
];

// きゅうこの譜面(cover_kyuko・2026-10-22 社長の決定)。効果の適用も説明文もこの表だけを見る。
//   使ったターンだけ、敵の単体攻撃が「使った子」に向く(タクティクス。全体攻撃は変えない・🔥は上げない)。
//   cut   : 使った子の受けるダメージを減らす割合(タクティクス以外はパーティのライフ全体)
//   turns : 減らすのが続くターン数(使ったターンを含む)。続くのはダメージダウンだけ
const KYUKO_TIERS = [
  { cut:0.30, turns:2 },
  { cut:0.45, turns:3 },
  { cut:0.60, turns:4 },
];

// ソラシドの自動化(copy_sorashido・2026-10-27 社長の決定)。効果の計算も説明文もこの表だけを見る(計算の部品は 32-sorashido-copy.jsx)。
//   使った子の「AIコピー」が、使った次のターンの始まりに5人目の味方として現れ、turns ターンのあいだ戦う。
//   rates     : 元の子に対する強さ(ライフ・ちから・丈夫さ・ガッツ)。ライフはタクティクスだけ(5つの遊びはパーティのライフを使う)
//   turns     : コピーが戦うターン数。出ているあいだにもう一度使うと、ここへ戻る
//   pick      : コピーが「いちばん点の高いカード」を選ぶ見込み。外れたら2番目以降から選ぶ
//   maxCards  : 1ターンに使う枚数の上限。2枚は、コピーのガッツの上限が gutsFor2 以上で、今のガッツが2枚ぶん足りるときだけ
//   hateStart : タクティクスで、出たときの🔥(元の子の🔥に対する割合)。hateGain : 🔥のたまり方の倍率
// えるびんの見守り(watch_erubin・2026-11-05 社長の決定)。効果の適用も説明文もこの表だけを見る。
//   atk      : 攻撃アップ(味方全員・タクティクス/クラシック1回の最後まで・重ねがけ・上限なし)。permaBuffs.atkPct へ足す(ニコラオの力と同じ入れ物)。効くのは次のターンから
//   cut      : 使ったターンだけ、味方全員の受けるダメージを減らす割合
//   exCharge : タクティクスだけ。使った子の EX の使える回数を、1回使うごとにこのぶん戻す(3回で EX 1回。段で変えない)
//   critDmg  : クラシックだけ。次のターン、固有技が必ず会心になり、会心のダメージにこのぶん足す(段1は会心だけ)
const ERUBIN_TIERS = [
  { atk:0.06, cut:0.15, exCharge:1/3, critDmg:0 },
  { atk:0.09, cut:0.20, exCharge:1/3, critDmg:0.10 },
  { atk:0.12, cut:0.30, exCharge:1/3, critDmg:0.20 },
];

const SORASHIDO_TIERS = [
  { rates:{ hp:0.5, atk:0.6, def:0.5, guts:0.6 }, turns:2, pick:0.5,  maxCards:1, hateStart:0.5,  hateGain:1.0 },
  { rates:{ hp:0.7, atk:0.8, def:0.7, guts:0.8 }, turns:3, pick:0.65, maxCards:1, hateStart:0.75, hateGain:1.25 },
  { rates:{ hp:0.8, atk:0.9, def:0.8, guts:0.9 }, turns:4, pick:0.8,  maxCards:2, hateStart:1.0,  hateGain:1.5, gutsFor2:120 },
];

// 行動カードの絵(2026-10-15 社長「バトルカードの変更も進めて」。原本は tools/art-sources/card-frames・skill-icons)。
// 枠は5色(攻撃=赤・距離撃=青・守り=緑・支援=紫・固有技=金)、技のマークは攻撃9段階・守り9段階・距離撃は間合い4つ。
// 公開の印 battleCardArt(またはデバッグ設定の切り替え)が立っているときだけ使う。?v= は build が付ける
const BATTLE_CARD_ART = Object.freeze({
  frames: Object.freeze({
    red: 'images/ui/battle-cards/frame-red.webp?v=9237b55a1de5',
    blue: 'images/ui/battle-cards/frame-blue.webp?v=61fc12322033',
    green: 'images/ui/battle-cards/frame-green.webp?v=439f70b776c8',
    purple: 'images/ui/battle-cards/frame-purple.webp?v=7df652da8493',
    // 固有技の金の枠(2026-10-15 社長の決定)。上の大きい丸がほかの4色より大きく、少し下にある(位置は index.html の [data-card-art="gold"])
    gold: 'images/ui/battle-cards/frame-gold.webp?v=37472823143d',
  }),
  atk: Object.freeze(['images/ui/battle-cards/atk-1.webp?v=665df968b172', 'images/ui/battle-cards/atk-2.webp?v=96d0c562a41e', 'images/ui/battle-cards/atk-3.webp?v=78ec160b4a65', 'images/ui/battle-cards/atk-4.webp?v=5b30e9c9cf34', 'images/ui/battle-cards/atk-5.webp?v=1fc8366499a1', 'images/ui/battle-cards/atk-6.webp?v=772a9c75e527', 'images/ui/battle-cards/atk-7.webp?v=067fcf5d7f3d', 'images/ui/battle-cards/atk-8.webp?v=a1ce8f960223', 'images/ui/battle-cards/atk-9.webp?v=20c7c2779a48']),
  guard: Object.freeze(['images/ui/battle-cards/guard-1.webp?v=513b7a5b5476', 'images/ui/battle-cards/guard-2.webp?v=dc4bb98fc08b', 'images/ui/battle-cards/guard-3.webp?v=bfb5bfc72f93', 'images/ui/battle-cards/guard-4.webp?v=aae3cd5ec24b', 'images/ui/battle-cards/guard-5.webp?v=64ad02db25eb', 'images/ui/battle-cards/guard-6.webp?v=6babd9f2c1f1', 'images/ui/battle-cards/guard-7.webp?v=eaae25598a9b', 'images/ui/battle-cards/guard-8.webp?v=e19abed694ec', 'images/ui/battle-cards/guard-9.webp?v=77107591ce9a']),
  range: Object.freeze(['images/ui/battle-cards/range-0.webp?v=960161f8f3a9', 'images/ui/battle-cards/range-1.webp?v=75d975b66cc5', 'images/ui/battle-cards/range-2.webp?v=217c186d914d', 'images/ui/battle-cards/range-3.webp?v=9ab6877fd82d']),
  // 名札(2026-10-15 社長。名前と下の札を載せる台。枠と同じ5色)。真ん中だけを縦に伸ばして使う(index.html の .mh-card-art-plate)
  plates: Object.freeze({
    red: 'images/ui/battle-cards/plate-red.webp?v=223ba9d247d0',
    blue: 'images/ui/battle-cards/plate-blue.webp?v=206a41f4f990',
    green: 'images/ui/battle-cards/plate-green.webp?v=993ea66f8428',
    purple: 'images/ui/battle-cards/plate-purple.webp?v=84fefdb268fe',
    gold: 'images/ui/battle-cards/plate-gold.webp?v=f92a595ad789',
  }),
  // 名前の飾り線(2026-10-15 社長。真ん中の宝石が枠の色)。名前の下に、文字の置き場の幅いっぱいで置く(index.html の [data-card-name]::after)。
  //   原本は tools/art-sources/name-dividers/(約2085×105)。真ん中の宝石と唐草を中心に 8:1(840×105)で切り出し、192×24 にした(手札で高さ約6px。切った両端は透明へぼかす)
  rules: Object.freeze({
    red: 'images/ui/battle-cards/rule-red.webp?v=cb3784b5d724',
    blue: 'images/ui/battle-cards/rule-blue.webp?v=6ea611645122',
    green: 'images/ui/battle-cards/rule-green.webp?v=40a70b55e319',
    purple: 'images/ui/battle-cards/rule-purple.webp?v=39f80f5dd9d5',
    gold: 'images/ui/battle-cards/rule-gold.webp?v=92745a007b55',
  }),
});

const TEACHING_CARDS = [
  { id:'oryo',    baseName:"ニコラオの力",    icon:NICOLAO_FACE_ICON,    type:'buff',   subType:'atk_buff',    baseValue:0.1, step:0.1,  desc:"攻撃アップ",   evoLevel:0, guts:20 },
  { id:'dra',     baseName:"ドラの緑膝",      icon:DRA_FACE_ICON,     type:'buff',   subType:'dmg_cut_buff', baseValue:0.03,step:0.03, desc:"被ダメージダウン",     evoLevel:0, guts:20 },
  { id:'cadmium', baseName:"かどみうむの計算", icon:CADMIUM_FACE_ICON, type:'buff',   subType:'guts_buff',   baseValue:1.3, step:0.2,  desc:"自動回復・上限アップ",   evoLevel:0, guts:20 },
  { id:'mua',     baseName:"みゅあの愛",      icon:MUA_FACE_ICON,     type:'heal',   subType:'heal_mua',    baseValue:0.5, step:0.2,  desc:"回復・能力永続アップ",   evoLevel:0, guts:20 },
  { id:'atsu',    baseName:"あつの挑発",      icon:ATSU_FACE_ICON,     type:'debuff', subType:'stun_atsu',   baseValue:1.5, step:1.5,  desc:"敵の行動を無効・攻撃", evoLevel:0, guts:20 },
  { id:'myaru',   baseName:"みゃるの薬",      icon:MYARU_FACE_ICON,   type:'buff',   subType:'buff_myaru',  baseValue:2.0, step:0.5, selfDmg:0.5, dmgStep:0.1, desc:"次ターン攻撃2倍・自傷", evoLevel:0, guts:20 },
  { id:'kiki',    baseName:"ききの応援",      icon:KIKI_FACE_ICON,    type:'buff',   subType:'buff_kiki',   baseValue:0.03, step:0.02, desc:"次ターンからカード上限アップ・全体連撃", evoLevel:0, guts:20 },
  // メロソの回復量はレベルで変わらない(強化で増えるのは次ターンの予約効果)。
  // step が無いと強化時の baseValue+step が NaN になるため、増えない意味で 0 を明示する
  { id:'meloso',  baseName:"メロソの解析",      icon:MELOPANMAN_ICON,   type:'heal',   subType:'heal_guard_meloso', baseValue:0.3, step:0,  desc:"緊急回復相当・現在ガード・次ターン予約", evoLevel:0, guts:20 },
  // ポルツの効果量はレベルで変わる部分をすべて POLTZ_TIERS に置いてあるので、
  // baseValue は1回あたりの回復割合(表示・検査用)だけを持ち、step は増えない意味の 0 を明示する
  { id:'poltz',   baseName:"ポルツの弁当",      icon:POLTZ_FACE_ICON,   type:'buff',   subType:'buff_poltz', baseValue:0.2, step:0,  desc:"敵の攻撃を受けるたびガッツ回復・自動ガッツ回復アップ", evoLevel:0, guts:20 },
  // ももすけは「みゅあのガッツ回復版」。回復と上限アップの量は60-app.jsxのmomosuke分岐と
  // getDynamicDescの2か所に同じ表がある。攻撃アップの代わりに丈夫さ(defPct)を上げる
  { id:'momosuke', baseName:"ももすけのおねだり", icon:MOMOSUKE_FACE_ICON, type:'heal', subType:'heal_momosuke', baseValue:0.5, step:0.2, desc:"ガッツ回復・能力永続アップ", evoLevel:0, guts:20 },
  // きゅうこ(2026-10-22)。加入のお話を見たあとマーケットで買える(BREEDER_MARKET_ITEMS の shop)。効果量は KYUKO_TIERS
  { id:'kyuko', baseName:"きゅうこの譜面", icon:KYUKO_FACE_ICON, type:'buff', subType:'cover_kyuko', baseValue:0.3, step:0.15, desc:"このターン敵の単体攻撃を引き受け・受けるダメージダウン", evoLevel:0, guts:20 },
  // ソラシド(2026-10-27)。公開の印 assistantSorashido が立つまでは、マーケット・ヘルプに出ない(releaseFlag)。効果量は SORASHIDO_TIERS。
  //   baseValue は Lv0 のライフの割合(表示・検査用)。増え方は表が持つので step は 0
  { id:'sorashido', baseName:"ソラシドの自動化", icon:SORASHIDO_FACE_ICON, type:'buff', subType:'copy_sorashido', baseValue:0.5, step:0, desc:"使ったモンスターのAIコピーが、次のターンから5人目の味方として戦う", evoLevel:0, guts:20, releaseFlag:'assistantSorashido' },
  // えるびん(2026-11-05 社長の決定)。公開の印 assistantErubin が立つまでは、マーケット・ヘルプに出ない(releaseFlag)。効果量は ERUBIN_TIERS。
  //   baseValue は Lv0 の攻撃アップ(表示・検査用)。増え方は表が持つので step は 0
  { id:'erubin', baseName:"えるびんの見守り", icon:ERUBIN_FACE_ICON, type:'buff', subType:'watch_erubin', baseValue:0.06, step:0, desc:"味方全員の攻撃が永続アップ・このターン受けるダメージダウン・【タクティクス】使ったモンスターのEXの回数を回復・【クラシック】次のターン固有技が必ず会心", evoLevel:0, guts:20, releaseFlag:'assistantErubin' }
];

// 初期から無料で使えるアシストカード(教えカード)のid一覧(固定)。
// 今後TEACHING_CARDSに新規カードを追加しても、ここに含めない限り
// 自動では解放されず、ブリーダーマーケットで購入して解放する対象になる。
const STARTER_TEACHING_IDS = ['oryo','dra','cadmium','mua','atsu','myaru'];

// バトルへ持ち込めるアシストカードの枚数。**ちょうどこの枚数**を選ぶ。
// これまでは STARTER_TEACHING_IDS.length を上限として使い回していたが、
// 「最初から持っているカードの枚数」と「持ち込める枚数」は別物なので独立させた。
// (2026-09-05・ユーザー指摘「6枚しか編成出来ないのに9枚編成になってる」)
const TEACHING_ROSTER_SIZE = 6;

// 編成の保存値を読むときは必ずここを通す。
// 保存が無い人の既定値を「解放済みカード全部」にしていたため、マーケットでカードを
// 買って解放が7枚以上になると編成もその枚数になり、バトルの手札が溢れていた。
// 解放していないカード・重複・余りを落として、常にちょうど TEACHING_ROSTER_SIZE 枚にする。
const normalizeTeachingRoster = (saved, unlocked) => {
  const available = Array.isArray(unlocked) && unlocked.length ? unlocked : STARTER_TEACHING_IDS;
  const source = Array.isArray(saved) ? saved : [];
  const picked = [];
  const take = (id) => {
    if (picked.length >= TEACHING_ROSTER_SIZE) return;
    if (typeof id !== 'string' || !id) return;
    if (!available.includes(id)) return;   // 解放していないカードは持ち込めない
    if (picked.includes(id)) return;       // 同じカードを二重に持たない
    picked.push(id);
  };
  // 保存されている並びを優先する。プレイヤーが選んだ順は変えない
  for (const id of source) take(id);
  // 足りないぶんは解放済みから前から補う(保存が空・壊れている場合の保険)
  for (const id of available) take(id);
  return picked;
};

// ブリーダーマーケット: ブリーダーレベルアップで得たポイントで購入できるアイテム
// type:'icon' はプロフィールアイコン、type:'disc' はモンスターの円盤石(購入でそのモンスターが解放される)、
// type:'assist' はアシストカードの解放アイテム。idはicon以外の場合、解放対象(モンスター/カード)のidと一致させる。
// type:'item' はマスモンに使う消耗アイテム(ダイヤで購入・何度でも買える。所持数はownedItemsで管理し、
// マスモン詳細画面から使用する)。iconの代わりにemojiを指定してよい。
// 円盤石のiconは必ずDISC_STONE_BASE(円盤石の土台画像、模様入り)を土台にして、その上に
// 新モンスターの全身を重ねて作る(土台の模様を消したり塗りつぶしたりしない)。他モンスターとキャラの
// 縦位置(センタリング)が揃うように配置する。
// 新モンスター実装時は、プロフィールアイコン選択用の顔アイコン(type:'icon')と円盤石(type:'disc')を
// 必ず同時に追加し、両方とも available:false にする(正式実装まで同じ近日公開予定タイミングで揃える)。
// 【実装フロー】(1)全身アイコンと顔アイコンをまず作ってユーザーに提示、OKが出るまで確定しない→
// (2)OKが出たら円盤石(DISC_STONE_BASEに全身を重ねたもの)を作ってユーザーに提示、OKが出るまで確定しない→
// (3)OKが出たらBREEDER_MARKET_ITEMSに追加。
// 本体(ALL_PLAYER_MONSTERS)の実装は別途行う。

// 助手みゅあの顔アイコンを、プロフィール画像としても選べるようにする。
// 画像は data/assistants.js が吹き出しに使っているものと同じ(images/assistant/face/)。
// ただし index.html では breeder.js のほうが先に読み込まれるため、assistants.js の
// 関数は使えない。ファイル名を変えるときは両方を直すこと。
//
// 既存の「みゅあのアイコン」(id:'mua') は別の絵で、購入済みの人がいるのでそのまま残す。
// こちらは id を myua_* に分けているので、既存の保存データには影響しない。
const MYUA_ICON_EXPRESSIONS = [
  ['normal',   'ふつう'],
  ['happy',    '笑顔'],
  ['wink',     'ウィンク'],
  ['excited',  'ご機嫌'],
  ['surprise', 'びっくり'],
  ['troubled', '困り顔'],
  ['angry',    'おこ'],
  ['crying',   'なみだ'],
];
const MYUA_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `myua_${key}`,
  name: `みゅあ（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/myua_${key}.PNG`,
  cost: 1,
}));

// 助手ききの顔アイコンも、みゅあと同じ仕様(8表情・各1pt)でプロフィール画像として選べるようにする。
// 表情の並び・ラベルはみゅあと共通(MYUA_ICON_EXPRESSIONS)のものをそのまま使う。
// 既存の「ききのアイコン」(id:'kiki_icon', images/breeder-icons/kiki.PNG)は別の絵で、
// 購入済みの人がいるのでそのまま残す。こちらは id を kiki_* に分けているので影響しない。
const KIKI_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `kiki_${key}`,
  name: `きき（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/kiki_${key}.PNG`,
  cost: 1,
}));

// 助手ももすけの顔アイコンも、みゅあ・ききと同じ仕様(8表情・各1pt)で並べる。
// 画像は吹き出しに使っているもの(images/assistant/face/)をそのまま使い、
// マーケット用に別のファイルを作らない(同じ絵を二重に配信しないため)。
const MOMOSUKE_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `momosuke_${key}`,
  name: `ももすけ（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/momosuke_${key}.PNG`,
  cost: 1,
}));

// 助手ドラの顔アイコンも、みゅあ・きき・ももすけと同じ仕様(8表情・各1pt)で並べる(2026-09-27)。
// ドラを助手に足したとき、表情アイコンの商品だけ作り忘れていた(tools/monster/market-icon-check.js が見つけた)。
// 画像は吹き出しに使っているもの(images/assistant/face/dra_*.PNG)をそのまま使う。
// 既存の「ドラのアイコン」(id:'dra', images/breeder-icons/dra.png)は別の絵で、購入済みの人がいるのでそのまま残す。
// こちらは id を dra_* に分けているので、既存の保存データには影響しない。
const DRA_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `dra_${key}`,
  name: `ドラ（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/dra_${key}.PNG`,
  cost: 1,
}));

// 助手きゅうこの顔アイコンも同じ仕様(8表情・各1pt)。画像は吹き出しの face/kyuko_*.PNG をそのまま使う(2026-10-22)。
// 公開の印 assistantKyuko が立つまでは交換所に並べない(見るたびに読む)
const KYUKO_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `kyuko_${key}`,
  name: `きゅうこ（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/kyuko_${key}.PNG`,
  cost: 1,
  get shop() { try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantKyuko === true ? undefined : false; } catch { return false; } },
}));

// 助手ソラシドの顔アイコンも同じ仕様(8表情・各1pt)。画像は吹き出しの face/sorashido_*.PNG をそのまま使う(2026-10-27)。
// きゅうこと同じく、公開の印 assistantSorashido が立つまでは交換所に並べない(見るたびに読む)
const SORASHIDO_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `sorashido_${key}`,
  name: `ソラシド（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/sorashido_${key}.PNG`,
  cost: 1,
  get shop() { try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantSorashido === true ? undefined : false; } catch { return false; } },
}));

// 助手えるびんの顔アイコンも同じ仕様(8表情・各1pt)。画像は吹き出しの face/erubin_*.PNG をそのまま使う(2026-11-05)。
// 公開の印 assistantErubin が立つまでは交換所に並べない(見るたびに読む。台帳 2026-10-27「公開前の助手の名前や絵は、ふつうの画面のどこにも出さない」)
const ERUBIN_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `erubin_${key}`,
  name: `えるびん（${label}）のアイコン`,
  type: 'icon',
  icon: `images/assistant/face/erubin_${key}.PNG`,
  cost: 1,
  get shop() { try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantErubin === true ? undefined : false; } catch { return false; } },
}));

// あつの顔アイコンも、助手と同じ仕様(8表情・各1pt)で並べる(2026-10-03)。
// 顔アイコン(256px)は images/breeder-icons/atsu_<表情>.png に直接置いている。
// 2026-10-22 あつが助手になり、絵を助手あつの大きい絵から作った顔(images/assistant/face/atsu_*.PNG と同じ絵)へ差し替えた
// (社長「アイコンも今回の絵に差し替える」。id・パスはそのままなので、買った人のアイコンも新しい絵になる)。
// 既存の「あつのアイコン」(id:'atsu', images/breeder-icons/atsu.png)は別の絵で、購入済みの人がいるのでそのまま残す。
// こちらは id を atsu_* に分けているので、既存の保存データには影響しない。
// (使われていない画像の検査が見つけられるよう、パスは1枚ずつ文字で書いておく)
const ATSU_EXPRESSION_ICONS = {
  normal:   "images/breeder-icons/atsu_normal.png?v=3e216cf20fc9",
  happy:    "images/breeder-icons/atsu_happy.png?v=bfab878ba678",
  wink:     "images/breeder-icons/atsu_wink.png?v=e190268eada5",
  excited:  "images/breeder-icons/atsu_excited.png?v=f4e05d5a329c",
  surprise: "images/breeder-icons/atsu_surprise.png?v=ef003c313974",
  troubled: "images/breeder-icons/atsu_troubled.png?v=0bb7c57de091",
  angry:    "images/breeder-icons/atsu_angry.png?v=42fba8a363c7",
  crying:   "images/breeder-icons/atsu_crying.png?v=87e88c0168bd",
};
const ATSU_MARKET_ICONS = MYUA_ICON_EXPRESSIONS.map(([key, label]) => ({
  id: `atsu_${key}`,
  name: `あつ（${label}）のアイコン`,
  type: 'icon',
  icon: ATSU_EXPRESSION_ICONS[key],
  cost: 1,
}));

// ハロウィン・ナイトの衣装のアイコン(2026-10-04・ユーザー指示「みゅあ、きき、もものアイコンの販売。ハロウィンみたいな名称。
// 同じキャラだけど通常のみゅあとかとは混ぜずに販売。ただし表情とかはまとめる。ブリーダーポイント1(イベント後販売)、ビートポイント1000」)。
//   ・通常のアイコン(myua_* / kiki_* / momosuke_*)とは別のまとめ(mua_halloween など)。id が違うので、持っているかも別々に数える
//   ・イベント中(10/4 8:00〜11/1 3:59)はビートP交換所で1000P、終わったあとはブリーダーP交換所で1pt(下の halloweenIconSale が決める)
//   ・どちらで買っても8表情ぜんぶ手に入る(まとめの中身が mh_market_icons に全部入る。新しい保存キーは作らない)
//   ・絵は衣装の顔アイコンをそのまま使う(images/assistant/halloween/face/)。別のファイルを作らない
// 助手(みゅあ・きき・ももすけ)は表情8種、スネグーラチカは通常と覚醒の2種(それぞれ1つのまとまり)。
// ★1つずつの名前は16文字まで(monster/market-icon-check.js)。売り場のカードの名前は、まとまりの名前(BREEDER_ICON_GROUP_NAMES)から作る
// ★名前を _ICON で終わらせない(ヘルプの描画検査が「_ICON の定数」を空にして読むため)
const SNEGUROCHKA_HALLOWEEN_ART = "images/breeder-icons/snegurochka_halloween.png?v=390c7fe41639";
const SNEGUROCHKA_HALLOWEEN_AWAKENED_ART = "images/breeder-icons/snegurochka_halloween_awakened.png?v=7dca63b3fe4c";
const HALLOWEEN_ICON_SETS = Object.freeze([
  ...[
    ['mua', 'myua', 'みゅあ'],
    ['kiki', 'kiki', 'きき'],
    ['momosuke', 'momosuke', 'ももすけ'],
  ].map(([assistantId, prefix, who]) => Object.freeze({
    groupId: `${assistantId}_halloween`,
    assistantId,
    name: `${who}（ハロウィン）`,
    items: Object.freeze(MYUA_ICON_EXPRESSIONS.map(([key, label]) => Object.freeze({
      id: `${prefix}_halloween_${key}`, name: `ハロウィン${who}（${label}）`, icon: `images/assistant/halloween/face/${prefix}_${key}.PNG`,
    }))),
  })),
  // スネグーラチカ(2026-10-04・ユーザー指示「スネグーラチカのアイコン、ハロウィン版の販売。みゅあ、ききとかと同じ仕様で」)。
  // 通常(青緑の髪)と覚醒(黒髪)の2種が1つのまとまり。通常のスネグーラチカのアイコンとは混ぜない
  Object.freeze({
    groupId: 'snegurochka_halloween',
    assistantId: null,
    name: 'スネグーラチカ（ハロウィン）',
    items: Object.freeze([
      Object.freeze({ id: 'snegurochka_halloween_icon', name: 'ハロウィンスネグーラチカ（通常）', icon: SNEGUROCHKA_HALLOWEEN_ART }),
      Object.freeze({ id: 'snegurochka_halloween_awakened_icon', name: 'ハロウィンスネグーラチカ（覚醒）', icon: SNEGUROCHKA_HALLOWEEN_AWAKENED_ART }),
    ]),
  }),
].map(set => Object.freeze({ ...set, memberIds: Object.freeze(set.items.map(item => item.id)) })));
// いまの売り場。'beatPoint'(ビートP交換所)・'breederPoint'(ブリーダーP交換所)・null(まだ売らない)。見るたびに数え直す
const halloweenIconSale = (nowMs = Date.now()) => {
  if (nowMs < Date.parse(ASSISTANT_COSTUME_HALLOWEEN_START_AT)) return null;
  return nowMs < Date.parse(ASSISTANT_COSTUME_HALLOWEEN_END_AT) ? 'beatPoint' : 'breederPoint';
};
const HALLOWEEN_MARKET_ICONS = HALLOWEEN_ICON_SETS.flatMap(set => set.items.map(item => ({
  id: item.id,
  name: item.name,
  type: 'icon',
  icon: item.icon,
  cost: 1,
  // ブリーダーP交換所に並ぶのはイベントが終わってから(それまでは false で出ない)
  get shop() { return halloweenIconSale() === 'breederPoint' ? undefined : false; },
})));

// クリスマスのサンタ服の助手の顔アイコン(2026-11-28 社長「顔アイコンの販売ないから出しといて」・台帳 r1126-096)。ハロウィンと同じ仕様。
//   ・ふだんのアイコン・ハロウィンとは別のまとまり(mua_santa など)・別の id(myua_santa_happy など)。持っているかも別々に数える
//   ・イベント中(ASSISTANT_COSTUME_XMAS_START_AT〜ASSISTANT_COSTUME_XMAS_END_AT。12/31 3:59 まで)はビートP交換所で1000P、
//     終わったあとはブリーダーP交換所で1pt(下の xmasIconSale が決める。時刻はクリスマスの服と同じ定数を読む)
//   ・どちらで買っても8表情ぜんぶ手に入る(まとめの中身が mh_market_icons に全部入る。新しい保存キーは作らない)
//   ・絵はサンタ服の顔アイコンをそのまま使う(images/assistant/santa/face/)。別のファイルを作らない(絵が作り直されても同じパスで替わる)
// ★1つずつの名前は16文字まで。名前を _ICON で終わらせない(ハロウィンと同じ)
const XMAS_ICON_SETS = Object.freeze([
  ['mua', 'myua', 'みゅあ'],
  ['kiki', 'kiki', 'きき'],
  ['momosuke', 'momosuke', 'ももすけ'],
  ['dra', 'dra', 'ドラ'],
  ['atsu', 'atsu', 'あつ'],
  ['kyuko', 'kyuko', 'きゅうこ'],
  ['sorashido', 'sorashido', 'ソラシド'],
  ['erubin', 'erubin', 'えるびん'],
].map(([assistantId, prefix, who]) => {
  const items = Object.freeze(MYUA_ICON_EXPRESSIONS.map(([key, label]) => Object.freeze({
    id: `${prefix}_santa_${key}`, name: `クリスマス${who}（${label}）`, icon: `images/assistant/santa/face/${prefix}_${key}.PNG`,
  })));
  return Object.freeze({ groupId: `${assistantId}_santa`, assistantId, name: `${who}（クリスマス）`, items, memberIds: Object.freeze(items.map(item => item.id)) });
}));
// いまの売り場。'beatPoint'(ビートP交換所)・'breederPoint'(ブリーダーP交換所)・null(まだ売らない)。見るたびに数え直す
const xmasIconSale = (nowMs = Date.now()) => {
  if (nowMs < Date.parse(ASSISTANT_COSTUME_XMAS_START_AT)) return null;
  return nowMs < Date.parse(ASSISTANT_COSTUME_XMAS_END_AT) ? 'beatPoint' : 'breederPoint';
};
const XMAS_MARKET_ICONS = XMAS_ICON_SETS.flatMap(set => set.items.map(item => ({
  id: item.id,
  name: item.name,
  type: 'icon',
  icon: item.icon,
  cost: 1,
  // ブリーダーP交換所に並ぶのはイベントが終わってから(それまでは false で出ない)
  get shop() { return xmasIconSale() === 'breederPoint' ? undefined : false; },
})));

// きゅうこのカードが交換所に並ぶか。公開の印と「加入のお話を見たか」を見るたびに読む。
// 見たかどうかは、ゲーム側が「見終えたお話の id」(mh_rhythm_event_story_v1。新しいキーは作らない)を読んだときに
// setKyukoJoinSeenForShop で知らせる(保存の読み書きは Claude アプリの保存場所も通るので、ここでは直接読まない)
let kyukoJoinSeenForShop = false;
const setKyukoJoinSeenForShop = (seen) => { kyukoJoinSeenForShop = seen === true; };
const kyukoCardOnSale = () => {
  try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantKyuko === true && kyukoJoinSeenForShop; } catch { return false; }
};
// ソラシドのカードが交換所に並ぶか(きゅうこと同じ形)。加入のお話(sorashido_join_2026_10_27)を見たかは、ゲーム側が setSorashidoJoinSeenForShop で知らせる
let sorashidoJoinSeenForShop = false;
const setSorashidoJoinSeenForShop = (seen) => { sorashidoJoinSeenForShop = seen === true; };
const sorashidoCardOnSale = () => {
  try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantSorashido === true && sorashidoJoinSeenForShop; } catch { return false; }
};
// えるびんのカードが交換所に並ぶか(きゅうこ・ソラシドと同じ形)。加入のお話(erubin_join_2026_11)を見たかは、ゲーム側が setErubinJoinSeenForShop で知らせる
let erubinJoinSeenForShop = false;
const setErubinJoinSeenForShop = (seen) => { erubinJoinSeenForShop = seen === true; };
const erubinCardOnSale = () => {
  try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantErubin === true && erubinJoinSeenForShop; } catch { return false; }
};
// 公開の印(releaseFlag)が付いたアシカは、印が立つまでヘルプの表などに出さない
const teachingCardReleased = (card) => {
  if (!card || !card.releaseFlag) return true;
  try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS[card.releaseFlag] === true; } catch { return false; }
};
const BREEDER_MARKET_ITEMS = [
  // プロフィール用の追加画像は助手画像と分け、images/breeder-icons/ に置く。
  { id:'kiki_icon', name:"ききのアイコン", type:'icon', icon:KIKI_FACE_ICON, cost:1 },
  { id:'kiki', name:"アシストカード「きき」", type:'assist', icon:KIKI_FACE_ICON, cost:150000, desc:"次ターンから使えるカード+1枚・バトル中永続で全体連撃を強化" },
  { id:'meloso', name:"アシストカード「メロソ」", type:'assist', icon:MELOPANMAN_ICON, cost:150000, desc:"緊急回復相当＋現在ガード。複数枚使用で次ターンを強化" },
  { id:'momosuke', name:"アシストカード「ももすけ」", type:'assist', icon:MOMOSUKE_FACE_ICON, cost:150000, desc:"ガッツ回復・ライフ/ガッツ上限と丈夫さが永続アップ" },
  { id:'poltz', name:"アシストカード「ポルツ」", type:'assist', icon:POLTZ_FACE_ICON, cost:150000, desc:"敵の攻撃を受けるたびガッツ回復・自動ガッツ回復アップ（Lv3は攻撃アップも）" },
  // きゅうこ(2026-10-22 社長の決定)。公開の印 assistantKyuko が立ち、加入のお話(kyuko_join_2026_10_22)を見たら並ぶ(kyukoCardOnSale)。150000(ももすけ・ポルツと同じ)
  { id:'kyuko', name:"アシストカード「きゅうこ」", type:'assist', icon:KYUKO_FACE_ICON, cost:150000, desc:"このターン敵の単体攻撃を引き受け、数ターン受けるダメージダウン",
    get shop() { return kyukoCardOnSale() ? undefined : false; } },
  // ソラシド(2026-10-27)。きゅうこと同じく、公開の印が立ち、加入のお話を見たら並ぶ。150000
  { id:'sorashido', name:"アシストカード「ソラシド」", type:'assist', icon:SORASHIDO_FACE_ICON, cost:150000, desc:"使ったモンスターのAIコピーが、次のターンから5人目の味方として数ターン戦う",
    get shop() { return sorashidoCardOnSale() ? undefined : false; } },
  // えるびん(2026-11-05 社長の決定)。きゅうこ・ソラシドと同じく、公開の印が立ち、加入のお話を見たら並ぶ。150000
  { id:'erubin', name:"アシストカード「えるびん」", type:'assist', icon:ERUBIN_FACE_ICON, cost:150000, desc:"味方全員の攻撃が永続アップ・このターン受けるダメージダウン・【タクティクス】使ったモンスターのEXの回数を回復・【クラシック】次のターン固有技が必ず会心",
    get shop() { return erubinCardOnSale() ? undefined : false; } },

  { id:'oryo',    name:"ニコラオのアイコン",     type:'icon', icon:NICOLAO_FACE_ICON, cost:1 },
  { id:'dra',     name:"ドラのアイコン",        type:'icon', icon:DRA_FACE_ICON,     cost:1 },
  { id:'cadmium', name:"かどみうむのアイコン",   type:'icon', icon:CADMIUM_FACE_ICON, cost:1 },
  { id:'mua',     name:"みゅあのアイコン",      type:'icon', icon:MUA_FACE_ICON,     cost:1 },
  { id:'atsu',    name:"あつのアイコン",        type:'icon', icon:ATSU_FACE_ICON,    cost:1 },
  { id:'myaru',   name:"みゃるのアイコン",      type:'icon', icon:MYARU_FACE_ICON,   cost:1 },
  { id:'mocchi_pet', name:"ごきげんモッチーのアイコン",  type:'icon', icon:MOCCHI_PET_ICON,   cost:1 },
  { id:'gezudero', name:"ゲズデロのアイコン",    type:'icon', icon:GEZUDERO_ICON,     cost:1 },
  { id:'melopanman', name:"メロぱんまんのアイコン", type:'icon', icon:MELOPANMAN_ICON,   cost:1 },
  // ポルツのアイコン。カードと同じ絵を使うので、id を分けて両方を並べられるようにしている
  // (きき/kiki_icon と同じ作り)。顔が中央にある正方形の絵なので寄せ調整は不要
  { id:'poltz_icon', name:"ポルツのアイコン",      type:'icon', icon:POLTZ_FACE_ICON,   cost:1 },
  { id:'zan_icon', name:"ザンのアイコン", type:'icon', icon:ZAN_FACE_ICON, cost:1 },
  { id:'Zan', name:"ザンの円盤石", type:'disc', icon:ZAN_DISC_ICON, cost:150000 },
  { id:'mitarashi_icon', name:"ミタラシのアイコン", type:'icon', icon:MITARASHI_FACE_ICON, cost:1 },
  { id:'Mitarashi', name:"ミタラシの円盤石", type:'disc', icon:MITARASHI_DISC_ICON, cost:150000 },
  { id:'ark_icon', name:"アークのアイコン", type:'icon', icon:ARK_FACE_ICON, cost:1 },
  { id:'Ark', name:"アークの円盤石", type:'disc', icon:ARK_DISC_ICON, cost:150000 },
  { id:'iblis_icon', name:"イブリースのアイコン", type:'icon', icon:IBLIS_FACE_ICON, cost:1 },
  { id:'Iblis', name:"イブリースの円盤石", type:'disc', icon:IBLIS_DISC_ICON, cost:150000 },
  // フロリエル。公開の印(FLORIEL_OPEN)が false の間は市場に並べない(解放は既存の円盤石の仕組みに乗るだけ)
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? [
    { id:'floriel_icon', name:"フロリエルのアイコン", type:'icon', icon:FLORIEL_FACE_ICON, cost:1 },
    { id:'floriel_disc_icon', name:"フロリエルの円盤石アイコン", type:'icon', icon:FLORIEL_DISC_ICON, cost:1 },
    // 変身前(小動物)のアイコン2つ(2026-12-19・仮。どの画面でどちらを出すかは社長の判断待ち)
    { id:'floriel_base_icon', name:"変身前フロリエルのアイコン", type:'icon', icon:FLORIEL_BASE_FACE_ICON, cost:1 },
    { id:'floriel_base_disc_icon', name:"変身前フロリエルの円盤石アイコン", type:'icon', icon:FLORIEL_BASE_DISC_ICON, cost:1 },
    { id:'Floriel', name:"フロリエルの円盤石", type:'disc', icon:FLORIEL_BASE_DISC_ICON, cost:150000, available:false },  // 2026-12-20 社長: まずビートP交換所で先行販売、ダイヤはあと(近日追加)
  ] : []),
  { id:'snegurochka_icon', name:"スネグーラチカのアイコン", type:'icon', icon:SNEGUROCHKA_FACE_ICON, cost:1 },
  { id:'snegurochka_awakened_icon', name:"スネグーラチカ（覚醒）のアイコン", type:'icon', icon:SNEGUROCHKA_AWAKENED_MARKET_ICON, cost:1 },
  { id:'Snegurochka', name:"スネグーラチカの円盤石", type:'disc', icon:SNEGUROCHKA_DISC_ICON, cost:150000 },
  // ウンディーネ。本人アイコン・円盤石アイコン・解放用の円盤石の3商品。
  // アイコンは立ち絵/円盤石の絵をそのまま使い、丸い枠での見え方は
  // MARKET_PROFILE_ICON_STYLES の scale/x/y で寄せる(画像は複製しない)
  // 本人アイコンは立ち絵ではなく顔クロップ(UNDINE_FACE_ICON)を使う。立ち絵は尾ひれまで
  // 入っていて頭が小さく写っており、丸枠でどう寄せても「顔が小さい」か「耳が切れる」の
  // どちらかにしかならなかった(2026-09-19)。エイキ・剣士モッチーと同じ扱い。
  { id:'undine_icon', name:"ウンディーネのアイコン", type:'icon', icon:UNDINE_FACE_ICON, cost:1 },
  { id:'undine_disc_icon', name:"ウンディーネの円盤石アイコン", type:'icon', icon:UNDINE_DISC_ICON, cost:1 },
  { id:'Undine', name:"ウンディーネの円盤石", type:'disc', icon:UNDINE_DISC_ICON, cost:150000 },
  // ヤオビクニ
  // ウンディーネと同じ理由で顔クロップを使う
  { id:'yaobikuni_icon', name:"ヤオビクニのアイコン", type:'icon', icon:YAOBIKUNI_FACE_ICON, cost:1 },
  { id:'yaobikuni_disc_icon', name:"ヤオビクニの円盤石アイコン", type:'icon', icon:YAOBIKUNI_DISC_ICON, cost:1 },
  { id:'Yaobikuni', name:"ヤオビクニの円盤石", type:'disc', icon:YAOBIKUNI_DISC_ICON, cost:150000 },
  // プラント。既存の本体画像と専用円盤石画像を、加工・複製せず各商品で共用する。
  { id:'plant_icon', name:"プラントのアイコン", type:'icon', icon:PLANT_FACE_ICON, cost:1 },
  { id:'plant_disc_icon', name:"プラントの円盤石アイコン", type:'icon', icon:PLANT_DISC_ICON, cost:1 },
  { id:'Plant', name:"プラントの円盤石", type:'disc', icon:PLANT_DISC_ICON, cost:150000 },
  // ミーア。正式な本体画像と専用円盤石画像を、加工・複製せず各商品で共用する。
  { id:'mia_icon', name:"ミーアのアイコン", type:'icon', icon:MIA_FACE_ICON, cost:1 },
  { id:'mia_disc_icon', name:"ミーアの円盤石アイコン", type:'icon', icon:MIA_DISC_ICON, cost:1 },
  { id:'Mia', name:"ミーアの円盤石", type:'disc', icon:MIA_DISC_ICON, cost:150000 },
  // パンドラ。保存済みの本体・円盤石画像を各商品で共用する。
  { id:'pandora_icon', name:"パンドラのアイコン", type:'icon', icon:PANDORA_FACE_ICON, cost:1 },
  { id:'pandora_disc_icon', name:"パンドラの円盤石アイコン", type:'icon', icon:PANDORA_DISC_ICON, cost:1 },
  { id:'Pandora', name:"パンドラの円盤石", type:'disc', icon:PANDORA_DISC_ICON, cost:300000 },
  // エイキ。ザン・ミタラシ・アーク・イブリースと同じく専用の顔クロップ(EIKI_FACE_ICON)を
  // 商品アイコンにも使うため、パンドラ・ミーアのような MARKET_PROFILE_ICON_STYLES の
  // 拡大・位置調整は不要(元から丸枠向けに切り出し済み)。
  { id:'eiki_icon', name:"エイキのアイコン", type:'icon', icon:EIKI_FACE_ICON, cost:1 },
  { id:'eiki_disc_icon', name:"エイキの円盤石アイコン", type:'icon', icon:EIKI_DISC_ICON, cost:1 },
  { id:'Eiki', name:"エイキの円盤石", type:'disc', icon:EIKI_DISC_ICON, cost:300000 },
  // 剣士モッチー。エイキと同じく専用の顔クロップ(KENSHI_MOCCHI_FACE_ICON)を商品アイコンにも使うため、
  // 本人アイコン側の MARKET_PROFILE_ICON_STYLES は不要(元から丸枠向けに切り出し済み)。
  { id:'kenshi_mocchi_icon', name:"剣士モッチーのアイコン", type:'icon', icon:KENSHI_MOCCHI_FACE_ICON, cost:1 },
  { id:'kenshi_mocchi_disc_icon', name:"剣士モッチーの円盤石アイコン", type:'icon', icon:KENSHI_MOCCHI_DISC_ICON, cost:1 },
  { id:'KenshiMocchi', name:"剣士モッチーの円盤石", type:'disc', icon:KENSHI_MOCCHI_DISC_ICON, cost:300000 },
  // ユグドラシル(新しい血統・ユグドラシル×ユグドラシル)とメルホイップ(ユグドラシル×？？？のレア)。
  // 2026-09-28 ユーザー指示「近日公開予定でマーケットにおいて」で、3件とも available:false(「近日追加」)で並べた。
  // 2026-09-29 に本体を入れ、円盤石はビートP交換所で先に交換できるようにした(data/rhythm-event.js・各1,500P)。
  // 同じ日のユーザー指示「アイコンはもう販売開始してok」で、アイコン2種(本人・円盤石)の available:false を外した。
  // 2026-10-05 ユーザー指示「ゴースト、スプーキーの実装タイミングでユグとメルホイップはダイヤにも販売開始」で、
  // ダイヤショップの円盤石(150,000ダイヤ)の available:false も外した。
  { id:'yggdrasil_icon', name:"ユグドラシルのアイコン", type:'icon', icon:YGGDRASIL_FACE_ICON, cost:1 },
  { id:'yggdrasil_disc_icon', name:"ユグドラシルの円盤石アイコン", type:'icon', icon:YGGDRASIL_DISC_ICON, cost:1 },
  { id:'Yggdrasil', name:"ユグドラシルの円盤石", type:'disc', icon:YGGDRASIL_DISC_ICON, cost:150000 },
  { id:'mel_whip_icon', name:"メルホイップのアイコン", type:'icon', icon:MEL_WHIP_FACE_ICON, cost:1 },
  { id:'mel_whip_disc_icon', name:"メルホイップの円盤石アイコン", type:'icon', icon:MEL_WHIP_DISC_ICON, cost:1 },
  { id:'MelWhip', name:"メルホイップの円盤石", type:'disc', icon:MEL_WHIP_DISC_ICON, cost:150000 },
  // ゴースト(新しい血統・ゴースト×ゴースト)とスプーキー(ゴースト×？？？のレア)。
  // 2026-10-05 ユーザー指示「マーケットに近日追加で並べる」で、6件とも available:false(「近日追加」)で並べた。
  // 値段はユグドラシル種と同じ(円盤石150,000ダイヤ・アイコンは各1)。
  // 2026-10-05 の正式実装で、ユグドラシル種と同じく円盤石はビートP交換所で先行公開(data/rhythm-event.js・各1,500P)し、
  // アイコン2種(本人・円盤石)の available:false を外した。ダイヤショップの円盤石は「近日追加」のまま
  // 2026-10-23 イルミネ・ドリーミィの公開と同時に、ダイヤショップの円盤石も買えるようにした(社長)
  { id:'ghost_icon', name:"ゴーストのアイコン", type:'icon', icon:GHOST_FACE_ICON, cost:1 },
  { id:'ghost_disc_icon', name:"ゴーストの円盤石アイコン", type:'icon', icon:GHOST_DISC_ICON, cost:1 },
  { id:'Ghost', name:"ゴーストの円盤石", type:'disc', icon:GHOST_DISC_ICON, cost:150000 },
  { id:'spooky_icon', name:"スプーキーのアイコン", type:'icon', icon:SPOOKY_FACE_ICON, cost:1 },
  { id:'spooky_disc_icon', name:"スプーキーの円盤石アイコン", type:'icon', icon:SPOOKY_DISC_ICON, cost:1 },
  { id:'Spooky', name:"スプーキーの円盤石", type:'disc', icon:SPOOKY_DISC_ICON, cost:150000 },
  // メロディーとクロミー(ユグドラシル×？？？のレア2体)。
  // 2026-10-07 ユーザー指示「ゴーストのときと同じを一式」で、6件とも available:false(「近日追加」)で並べた。
  // 本体はまだ案の段階(UPCOMING_MONSTER_DRAFTS)。値段はゴースト・スプーキーと同じ(円盤石150,000ダイヤ・アイコンは各1)。
  // 正式実装のときに available:false を外す。
  // 2026-10-08 にいったん正式実装して販売したが、同じ日のユーザー指示「新モンスター実装は早く取り下げて」で、6件とも
  // available:false(近日追加)へ戻した。本体(ALL_PLAYER_MONSTERS)は残すので、交換済みの人はそのまま使える。
  // 同じ日のユーザー指示「公開して」で再公開し、アイコン2種の available:false をまた外した(ダイヤの円盤石は近日追加のまま)
  { id:'melody_icon', name:"メロディーのアイコン", type:'icon', icon:MELODY_FACE_ICON, cost:1 },
  { id:'melody_disc_icon', name:"メロディーの円盤石アイコン", type:'icon', icon:MELODY_DISC_ICON, cost:1 },
  { id:'Melody', name:"メロディーの円盤石", type:'disc', icon:MELODY_DISC_ICON, cost:150000 }, // キュービ・オリヒメの公開と同時にダイヤショップへ(2026-10-27 社長「一緒に出す」。150,000ダイヤ)
  { id:'kuromy_icon', name:"クロミーのアイコン", type:'icon', icon:KUROMY_FACE_ICON, cost:1 },
  { id:'kuromy_disc_icon', name:"クロミーの円盤石アイコン", type:'icon', icon:KUROMY_DISC_ICON, cost:1 },
  { id:'Kuromy', name:"クロミーの円盤石", type:'disc', icon:KUROMY_DISC_ICON, cost:150000 }, // キュービ・オリヒメの公開と同時にダイヤショップへ(2026-10-27 社長「一緒に出す」。150,000ダイヤ)
  // イルミネ(イルミネ×イルミネ)とドリーミィ(イルミネ×ニャー)。
  // 2026-10-22 社長「先にモンスター実装予告をいつもの出したい」で、メロディー・クロミーと同じく6件とも available:false(「近日追加」)で並べた。
  // 値段はほかの新モンスターと同じ(円盤石150,000ダイヤ・アイコンは各1)。
  // 2026-10-23 正式実装(新しい助手きゅうこのお話と同時)。ゴースト・スプーキーと同じく、円盤石はビートP交換所で先行公開(data/rhythm-event.js・各1,500P)し、
  // アイコン2種(本人・円盤石)の available:false を外した。ダイヤショップの円盤石は「近日追加」のまま(社長「ダイヤでは近日で、まずはビートポイントでしか買えない」)
  { id:'illumine_icon', name:"イルミネのアイコン", type:'icon', icon:ILLUMINE_FACE_ICON, cost:1 },
  { id:'illumine_disc_icon', name:"イルミネの円盤石アイコン", type:'icon', icon:ILLUMINE_DISC_ICON, cost:1 },
  { id:'Illumine', name:"イルミネの円盤石", type:'disc', icon:ILLUMINE_DISC_ICON, cost:150000, available:false },
  { id:'dreamy_icon', name:"ドリーミィのアイコン", type:'icon', icon:DREAMY_FACE_ICON, cost:1 },
  { id:'dreamy_disc_icon', name:"ドリーミィの円盤石アイコン", type:'icon', icon:DREAMY_DISC_ICON, cost:1 },
  { id:'Dreamy', name:"ドリーミィの円盤石", type:'disc', icon:DREAMY_DISC_ICON, cost:150000, available:false },
  // キュービ・オリヒメ(2026-10-27 社長「キュービの円盤石を近日追加で並べる」)。予告中なので6件とも available:false(「近日追加」)。
  // 値段はほかの新モンスターと同じ(円盤石150,000ダイヤ・アイコンは各1)。ビートP交換所・MFバトルカードのショップにも近日追加で並ぶ(data/rhythm-event.js)
  // キュービ・オリヒメはソラシドのお話「推しに会える夜」と同時に公開する(2026-10-27 社長)。お話を見たら顔アイコン・円盤石アイコンが並ぶ。
  //   円盤石(ダイヤ)はイルミネ・ドリーミィと同じく、お話を見たあとも近日追加のまま(先にビートP交換所で 1,500P。rhythm-event.js)
  { id:'kyubi_icon', name:"キュービのアイコン", type:'icon', icon:KYUBI_FACE_ICON, cost:1, get available() { return sorashidoCardOnSale() ? undefined : false; } },
  { id:'kyubi_disc_icon', name:"キュービの円盤石アイコン", type:'icon', icon:KYUBI_DISC_ICON, cost:1, get available() { return sorashidoCardOnSale() ? undefined : false; } },
  { id:'Kyubi', name:"キュービの円盤石", type:'disc', icon:KYUBI_DISC_ICON, cost:150000, available:false },
  { id:'orihime_icon', name:"オリヒメのアイコン", type:'icon', icon:ORIHIME_FACE_ICON, cost:1, get available() { return sorashidoCardOnSale() ? undefined : false; } },
  { id:'orihime_disc_icon', name:"オリヒメの円盤石アイコン", type:'icon', icon:ORIHIME_DISC_ICON, cost:1, get available() { return sorashidoCardOnSale() ? undefined : false; } },
  { id:'Orihime', name:"オリヒメの円盤石", type:'disc', icon:ORIHIME_DISC_ICON, cost:150000, available:false },
  { id:'bond_reset_scroll', name:"絆ポイントリセットの書", type:'item', emoji:"📜", cost:500, desc:"マスモンに使うと、そのマスモンが使用した強化ポイント(間合い適性・ステータス強化)が全て未使用に戻る。絆レベル・絆経験値はそのまま。" },
  { id:'transcend_reset_scroll', name:"超越ポイントリセットの書", type:'item', emoji:"🌠", cost:10000, usage:'transcendReset', desc:"マスモンに使うと、超越強化へ使った超越ポイントが全て未使用の超越Pへ戻る。絆レベル・絆経験値・通常の強化・超越済みかどうかは変わらない。虹のプシュケーは戻らない。" },
  { id:'soul_rank_respec_scroll', name:"魂格再編の書", type:'item', emoji:"🌀", cost:1000000, usage:'soulRankRespec', desc:"マスモンの魂格特性に使った魂格Pを全て未使用へ戻す。魂格の結晶で増やしたぶんは、結晶として持ち物に戻る。魂格段階・Lv・最高初到達Lvは変わらない。マーケットでは100万ダイヤ、または勇者の証1個と交換できる。" },
  { id:'unique_skill_reset_ticket', name:"スキルポイントリセット券", type:'item', emoji:"🎟️", cost:1000, usage:'uniqueSkillReset', desc:"マスモン詳細の「固有技強化」で使うと、その個体の固有技に配分したポイントを全て未使用の固有技Pへ戻せる。固有技以外の育成状態は変わらない。" },
  // 説明は実際の機能に合わせて更新すること。導入時は6色から全身を1色に変えるだけだったが、
  // その後アイコンごとの部位分け・プリセット27色・カスタムカラーに対応している
  { id:'dye_mock', name:"染色もどき", type:'item', emoji:"🎨", cost:500, desc:"マスモンに使うと、見た目の色を変えられる。モンスターによっては体・目・口などの部位ごとに別々の色を選べる。プリセット27色に加えて、色相・鮮やかさ・明るさを自分で決めるカスタムカラーも使える。" },
  // bondXp を持つアイテムは「マスモンに絆経験値を与える」もの。まとめて使えるので、
  // 使う個数を決める画面(何個でレベルがいくつ上がるか)が出る
  { id:'training_ticket', name:"トレーニングチケット", type:'item', emoji:"🎫", cost:100, bondXp:15, desc:"マスモンに使うと絆経験値を15もらえる。まとめて使えるので、使う個数に応じて絆レベルがどこまで上がるかを確かめながら使える。" },
  { id:'training_ticket_l', name:"重トレーニングチケット", type:'item', emoji:"🎟️", cost:1000, bondXp:150, desc:"マスモンに使うと絆経験値を150もらえる。トレーニングチケット10枚ぶん。まとめて使えるので、使う個数に応じて絆レベルがどこまで上がるかを確かめながら使える。" },
  // usage:'battleSkip' はマスモンに使うアイテムではなく、バトルの難易度選択から使う消耗アイテム。
  // skipDifficulty はそのチケットで飛ばせる難易度(DIFFICULTY_SETTINGSのキー)。
  // 1枚消費してボス撃破まで到達したのと同じ絆経験値・ブリーダー経験値・ダイヤを受け取る。
  // スコア・ランキング・クリア回数・マスモン登録は対象外(通常のクリアとは別扱い)。
  //
  // 販売価格は序=3000 / 破=5000 / 急=7000 / 極=15000 / 覇=30000。報酬計算とは独立した固定価格。
  { id:'skip_ticket_jo',  name:"スキップチケット・序", type:'item', emoji:"⏩", cost:3000, usage:'battleSkip', skipDifficulty:'Normal', desc:"バトルのNormalで使う。1枚消費して、ボスまで倒したときと同じ絆経験値・ブリーダー経験値・ダイヤを受け取れる。まとめて使うこともでき、その場合は枚数ぶん受け取れる。スコアとランキングには記録されない。" },
  { id:'skip_ticket_ha',  name:"スキップチケット・破", type:'item', emoji:"⏭️", cost:5000, usage:'battleSkip', skipDifficulty:'Hard',   desc:"バトルのHardで使う。1枚消費して、ボスまで倒したときと同じ絆経験値・ブリーダー経験値・ダイヤを受け取れる。まとめて使うこともでき、その場合は枚数ぶん受け取れる。スコアとランキングには記録されない。" },
  { id:'skip_ticket_kyu', name:"スキップチケット・急", type:'item', emoji:"⚡", cost:7000, usage:'battleSkip', skipDifficulty:'Expert', desc:"バトルのExpertで使う。1枚消費して、ボスまで倒したときと同じ絆経験値・ブリーダー経験値・ダイヤを受け取れる。まとめて使うこともでき、その場合は枚数ぶん受け取れる。スコアとランキングには記録されない。" },
  { id:'skip_ticket_kiwami', name:"スキップチケット・極", type:'item', emoji:"🔥", cost:15000, usage:'battleSkip', skipDifficulty:'Master', desc:"バトルのMasterで使う。1枚消費して、ボスまで倒したときと同じ絆経験値・ブリーダー経験値・ダイヤを受け取れる。まとめて使うこともでき、その場合は枚数ぶん受け取れる。スコアとランキングには記録されない。" },
  { id:'skip_ticket_haou', name:"スキップチケット・覇", type:'item', emoji:"👑", cost:30000, usage:'battleSkip', skipDifficulty:'GrandMaster', desc:"バトルのGrand Masterで使う。1枚消費して、ボスまで倒したときと同じ絆経験値・ブリーダー経験値・ダイヤを受け取れる。まとめて使うこともでき、その場合は枚数ぶん受け取れる。スコアとランキングには記録されない。" },
  // 限界突破専用のアイテム。マーケットでは売らない(shop:false)ので、
  // 入手はチャレンジモード・クイックモードのクリア報酬だけ。
  // 必要数は限界突破1回ごとに増える(1回目5個・以降+1個)。計算は game-system.jsx の
  // breakthroughItemCost が正本で、ここには説明だけを書く。
  { id:'rainbow_psyche', name:"虹のプシュケー", type:'item', emoji:"🌈", cost:0, shop:false, usage:'breakthrough',
    desc:"マスモンの限界突破に使う。必要数は1回目が5個で、限界突破1回ごとに1個ずつ増える(2回目6個、3回目7個…)。チャレンジモード・クイックモードをクリアすると、選んだ難易度に応じてもらえる。" },
  // セッション券(docs/spec/RHYTHM_BUDDY.md・2026-10-07)。モンヒロビートのマルチで、マスモンをCPUとして呼ぶ。
  // 1日3回の無料ぶんを使い切ったあとに1枚使う。マーケットでは売らない(ビートP交換所・ログインボーナス・ミッションで手に入る)
  { id:'session_ticket', name:"セッション券", type:'item', emoji:"🎶", cost:0, shop:false, usage:'rhythmBuddy',
    desc:"モンヒロビートのマルチで、マスモンを部屋に呼ぶときに使う。1日3回までは無料で、そのあとは1枚で1回呼べる。呼んだ部屋にいるあいだは何曲でも一緒に遊ぶ。" },
  // 性格のたね(2026-11-06 社長の決定 C)。モンヒロビートのマスモン一覧の詳しい画面で、性格を全部の中から選び直す。
  // 手に入る所: ビートP交換所(1,000P・何個でも)と、ビートランクの5ランクごとのおまけ(1個)。マーケットでは売らない
  // 助手どうしの差し入れ・友情のしるし(2026-11-07 社長)。ビートP交換所(200P・500P)で手に入り、プロフィールの「助手どうしの関係図」から2人に渡す。
  //   どちらも全体で1日1回まで(56-assistant-peer.jsx)。マーケットでは売らない。公開の印 assistantPeer
  { id:'peer_gift', name:"おやつバスケット", type:'item', emoji:"🧺", cost:0, shop:false, usage:'assistantPeer',
    desc:"助手2人に贈るおやつのかご(前の名前は「差し入れ」)。プロフィールの「助手どうしの関係図」でペアを選んで渡すと、2人の仲良し度と、2人それぞれとあなたの仲良し度が上がる。1日1回まで。" },
  { id:'peer_token', name:"おそろいのミサンガ", type:'item', emoji:"🤝", cost:0, shop:false, usage:'assistantPeer',
    desc:"助手2人に贈るおそろいのミサンガ(前の名前は「友情のしるし」)。プロフィールの「助手どうしの関係図」でペアを選んで使うと、2人の仲良し度が大きく上がり、2人それぞれとあなたの仲良し度も上がる。1日1回まで。" },
  // 助手ライフで2人に贈る道具(2026-11-08 社長・GIFT-PLAN.md)。ビートP交換所で手に入る。マーケットでは売らない。好み・上がる量は assistants.js の ASSISTANT_LIFE_GIFTS
  { id:'peer_cake', name:"半分こケーキ", type:'item', emoji:"🍰", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈るふたり分のショートケーキ。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'peer_onigiri', name:"ほかほかおにぎり", type:'item', emoji:"🍙", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る具だくさんのおにぎり。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'peer_tea', name:"午後のティーセット", type:'item', emoji:"🫖", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る紅茶とお菓子のセット。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'peer_earphone', name:"片耳イヤホン", type:'item', emoji:"🎧", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る、片耳ずつで同じ曲を聴くイヤホン。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'peer_puzzle', name:"二人で解くパズル", type:'item', emoji:"🧩", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る絵のパズル。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'peer_sleeve', name:"おそろいスリーブ", type:'item', emoji:"🃏", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る、カードを入れるおそろいのスリーブ。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'peer_cheki', name:"思い出チェキ", type:'item', emoji:"📸", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る、その場で写真が出るカメラ。2人の思い出アルバムに1枚増える。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  { id:'solo_letter', name:"手書きの手紙", type:'item', emoji:"✉️", cost:0, shop:false, usage:'assistantPeer', desc:"助手1人に贈る手紙。「🏡 助手ライフ」の部屋で、その助手だけに贈る。" },
  { id:'solo_candy', name:"ひとつぶキャンディ", type:'item', emoji:"🍬", cost:0, shop:false, usage:'assistantPeer', desc:"助手1人に贈るキャンディ。「🏡 助手ライフ」の部屋で、その助手だけに贈る。" },
  { id:'solo_keyholder', name:"キーホルダー", type:'item', emoji:"🔑", cost:0, shop:false, usage:'assistantPeer', desc:"助手1人に贈るキーホルダー。「🏡 助手ライフ」の部屋で、その助手だけに贈る。" },
  { id:'solo_omamori', name:"小さなお守り", type:'item', emoji:"🧿", cost:0, shop:false, usage:'assistantPeer', desc:"助手1人に贈るおまもり。「🏡 助手ライフ」の部屋で、その助手だけに贈る。" },
  { id:'solo_monplush', name:"モンスターのぬいぐるみ", type:'item', emoji:"🧸", cost:0, shop:false, usage:'assistantPeer', desc:"助手1人に贈るぬいぐるみ。「🏡 助手ライフ」の部屋で、モンスターとリボンの色を選んで贈る。" },
  { id:'peer_flower', name:"小さな花束", type:'item', emoji:"🌷", cost:0, shop:false, usage:'assistantPeer', desc:"助手2人に贈る小さな花束。「🏡 助手ライフ」で一緒にいる2人に贈る。" },
  // 🏥 特別な治療(2026-11-12 社長)。ビートP交換所(300P)で手に入る。マーケットでは売らない。使うのは助手ライフの予定表(56-assistant-life-body.jsx)
  { id:'life_cure', name:"特別な治療", type:'item', emoji:"🏥", cost:0, shop:false, usage:'assistantLife', desc:"助手の病院で受けられる特別な治療。「🏡 助手ライフ」の予定表で、病院にいる回の助手に1枚使うと、重いけが・病気でもその場で治る。その助手のマスモンのけが・病気も一緒に治る。" },
  // 助手ライフで1人に贈る家具(2026-11-08 社長・段階B)。ビートP交換所の「家具」で手に入る。マーケットでは売らない。好み・置き場所は assistants.js の ASSISTANT_LIFE_FURNITURE
  { id:'furn_sofa', name:"ふかふかソファ", type:'item', emoji:"🛋️", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_bear', name:"くまのぬいぐるみ", type:'item', emoji:"🧸", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_plant', name:"観葉植物", type:'item', emoji:"🪴", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_record', name:"レコードプレーヤー", type:'item', emoji:"📻", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_nyacushion', name:"ニャーのクッション", type:'item', emoji:"🐈", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_starpic', name:"星空の絵", type:'item', emoji:"🖼️", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_trophy', name:"トロフィー棚", type:'item', emoji:"🏆", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_bookshelf', name:"小さな本棚", type:'item', emoji:"📚", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_heartmirror', name:"ハートの鏡", type:'item', emoji:"🪞", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_lantern', name:"星のランタン", type:'item', emoji:"🏮", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_mirrorball', name:"ミラーボール", type:'item', emoji:"🪩", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_windbell', name:"風鈴", type:'item', emoji:"🎐", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_clock', name:"振り子時計", type:'item', emoji:"🕰️", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_map', name:"冒険の地図", type:'item', emoji:"🗺️", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_guitar', name:"ギター", type:'item', emoji:"🎸", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_tv', name:"レトロテレビ", type:'item', emoji:"📺", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_windowflower', name:"窓辺の花", type:'item', emoji:"🌷", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_fishbowl', name:"金魚鉢", type:'item', emoji:"🐠", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_pendant', name:"ペンダントライト", type:'item', emoji:"💡", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'furn_garland', name:"ガーランド", type:'item', emoji:"🎏", cost:0, shop:false, usage:'assistantLife', desc:"助手の部屋に置く家具。「🏡 助手ライフ」で部屋を押して、その助手に贈る。" },
  { id:'buddy_trait_seed', name:"性格のたね", type:'item', emoji:"🌱", cost:0, shop:false, usage:'rhythmBuddy',
    desc:"モンヒロビートのマスモンの性格を、全部の中から好きなものに選び直す。選んだ性格は遊び方では変わらない(もう一度使えば変えられる)。HOMEの「M/B管理」の「マスモン一覧(モンヒロビート)」で、マスモンの詳しい画面から使う。ビートP交換所とビートランクのおまけで手に入る。" },
  // 助手みゅあの表情アイコン(8種)。アイコンタブの最後に並ぶ
  ...MYUA_MARKET_ICONS,
  // 助手ききの表情アイコン(8種)。みゅあと同じ並びで続ける
  ...KIKI_MARKET_ICONS,
  ...MOMOSUKE_MARKET_ICONS,
  // 助手ドラの表情アイコン(8種)
  ...DRA_MARKET_ICONS,
  ...ATSU_MARKET_ICONS,
  ...KYUKO_MARKET_ICONS,
  ...SORASHIDO_MARKET_ICONS,
  ...ERUBIN_MARKET_ICONS,
  ...HALLOWEEN_MARKET_ICONS,
  ...XMAS_MARKET_ICONS
];
// ==================== アイコンのまとめ売り(2026-10-03・ユーザー指示) ====================
// 同じキャラのアイコンが何種類もある(助手の8表情・モンスターの顔と円盤石など)。
// ショップではキャラごとに1つにまとめて売り、「詳細」で中身を見られる。プロフィールで設定するときは、中身を1つずつ選べる。
//
// ★「どれか1つでも持っている人は、全部持っていることになる」(ユーザー指示)。
//   これは**読むときに広げる**だけで、保存してある mh_market_icons は書き換えない(CLAUDE.md ⑦)。
//   買ったときは、まとめの中身を全部 mh_market_icons へ足す(1つ買うと全部入る)。
// ★値段はまとめ全体で、代表(いちばん先のもの)の値段。いまは全部1pt。
// ★商品そのもの(BREEDER_MARKET_ITEMS)は変えない。id・名前・絵・値段は今までどおりで、
//   「どれとどれが同じキャラか」だけをここで決める。
const breederIconGroupKeyOf = (id) => {
  const key = String(id || '');
  // ハロウィンのアイコンは通常のアイコンと混ぜない(下の通常の判定より先に見る)
  const halloween = /^(myua|kiki|momosuke)_halloween_/.exec(key);
  if (halloween) return `${halloween[1] === 'myua' ? 'mua' : halloween[1]}_halloween`;
  if (/^snegurochka_halloween_/.test(key)) return 'snegurochka_halloween';
  // クリスマスのアイコンも通常・ハロウィンと混ぜない
  const xmas = /^(myua|kiki|momosuke|dra|atsu|kyuko|sorashido|erubin)_santa_/.exec(key);
  if (xmas) return `${xmas[1] === 'myua' ? 'mua' : xmas[1]}_santa`;
  if (key === 'mua' || /^myua_/.test(key)) return 'mua';
  if (key === 'dra' || /^dra_/.test(key)) return 'dra';
  if (key === 'kiki_icon' || /^kiki_/.test(key)) return 'kiki';
  if (/^momosuke_/.test(key)) return 'momosuke';
  if (key === 'atsu' || /^atsu_/.test(key)) return 'atsu';
  if (/^kyuko_/.test(key)) return 'kyuko';
  // ソラシド(2026-10-27)。表情8種を、ほかの助手と同じく「ソラシドのアイコン」1件にまとめる(社長の指摘)
  if (/^sorashido_/.test(key)) return 'sorashido';
  if (/^erubin_/.test(key)) return 'erubin';
  return key.replace(/_disc_icon$/, '').replace(/_awakened_icon$/, '').replace(/_icon$/, '');
};
const BREEDER_ICON_GROUP_NAMES = Object.freeze({ mua:'みゅあ', dra:'ドラ', kiki:'きき', momosuke:'ももすけ', atsu:'あつ', kyuko:'きゅうこ', sorashido:'ソラシド', erubin:'えるびん',
  mua_halloween:'みゅあ（ハロウィン）', kiki_halloween:'きき（ハロウィン）', momosuke_halloween:'ももすけ（ハロウィン）', snegurochka_halloween:'スネグーラチカ（ハロウィン）',
  ...Object.fromEntries(XMAS_ICON_SETS.map(set => [set.groupId, set.name])) });
// 中身が2つ以上あるキャラだけがまとまる(1つしかないアイコンは今までどおり1枚で売る)。並びは商品の並びのまま
const BREEDER_ICON_GROUPS = (() => {
  const order = [];
  const byKey = {};
  BREEDER_MARKET_ITEMS.filter(item => item.type === 'icon').forEach(item => {
    const key = breederIconGroupKeyOf(item.id);
    if (!byKey[key]) { byKey[key] = []; order.push(key); }
    byKey[key].push(item);
  });
  return order.filter(key => byKey[key].length >= 2).map(key => {
    const members = byKey[key];
    const name = BREEDER_ICON_GROUP_NAMES[key] || String(members[0].name || '').replace(/（覚醒）のアイコン$|の円盤石アイコン$|のアイコン$/, '');
    return Object.freeze({ id:key, name, memberIds:Object.freeze(members.map(m => m.id)) });
  });
})();
const BREEDER_ICON_GROUP_BY_MEMBER = Object.freeze(Object.fromEntries(
  BREEDER_ICON_GROUPS.flatMap(group => group.memberIds.map(id => [id, group]))));
// そのアイコンが入っているまとめ。まとまらないアイコンは null
const breederIconGroupOf = (id) => BREEDER_ICON_GROUP_BY_MEMBER[id] || null;
// 持っているアイコンのid一覧を「まとめの中身を全部持っている」形へ広げる。保存値は変えない。
// 壊れた値(配列でない・文字列でない)は捨てる
const expandOwnedMarketIcons = (owned) => {
  const list = Array.isArray(owned) ? owned.filter(id => typeof id === 'string') : [];
  const out = new Set(list);
  list.forEach(id => { const group = BREEDER_ICON_GROUP_BY_MEMBER[id]; if (group) group.memberIds.forEach(m => out.add(m)); });
  return [...out];
};
// 難易度キー → その難易度で使えるスキップチケットのid
const SKIP_TICKET_BY_DIFFICULTY = Object.freeze(Object.fromEntries(
  BREEDER_MARKET_ITEMS.filter(item => item.usage === 'battleSkip').map(item => [item.skipDifficulty, item.id])
));
// ==================== プロフィールフレーム(2026-09-15) ====================
//
// ブリーダーアイコンの「外側」へ重ねる飾り枠。アイコン画像そのものには一切手を触れない
// (下層=これまでのアイコン / 上層=フレーム、の2枚重ね)。顔の位置調整
// (MARKET_PROFILE_ICON_STYLES)も、フレームの有無に関係なくそのまま効く。
//
// 【最初から全員が選べるもの】
//   画像を1枚も増やさずに済むよう、シルバー・ゴールド・ブルー・ピンクは CSS だけで描く
//   (kind:'css')。太さは「アイコンの大きさに対する割合」で決まるので、
//   ランキングの32pxでも、プロフィールの80pxでも同じ見え方になる。
//
// 【まだ公開しないもの】
//   豪華フレームは kind:'image' + released:false で登録する。released:false のものは
//   normalizeProfileFrameId が 'none' へ倒すので、
//     ・選択画面に出ない
//     ・保存値に入っても「フレームなし」になる
//     ・ランキングで他人の記録に入っていても描画されない
//   の3つがまとめて成り立つ。公開するときは released:true へ変えるだけでよい。
//   (画像は monster-hero/images/profile-frames/ へ置く。base64にはしない)
const PROFILE_FRAME_NONE_ID = 'none';
// 選んでいるフレームの保存キー。既存の mh_breeder_icon とは別に持つ(アイコンとフレームは独立した設定)
const PROFILE_FRAME_KEY = 'mh_profile_frame_v1';
// ★助手ごとの飾り枠は unlock:{assistantId, bondLevel} で結び付ける。
//   ドラ(2026-09-17に加入)のぶんは**まだ無い**。後日対応と決めてある(ユーザー指示)。
//   無くても画面は壊れない(nextProfileFrameForAssistant が null を返し、
//   プロフィールの「次にもらえる枠」ボタンが出ないだけ)。足すときはここへ3枠。
// モンスターの3枚の値段(2026-10-03・ユーザー指示「ブリーダーポイント 1、ビートポイント 100」)。どちらの交換所でも買える
const PROFILE_FRAME_MONSTER_SHOPS = Object.freeze([
  Object.freeze({ shop:'breederPoint', cost:1 }),
  Object.freeze({ shop:'beatPoint', cost:100 }),
]);
// ラグナロクの枠はビートPだけ高い(2026-10-03 ユーザー指示で1000P、のち10000Pへ変更)。ブリーダーPは1P
const PROFILE_FRAME_RAGNAROK_SHOPS = Object.freeze([
  Object.freeze({ shop:'breederPoint', cost:1 }),
  Object.freeze({ shop:'beatPoint', cost:10000 }),
]);
// モンヒロビートの通算クリア回数(「これからの回数」を数える専用キー・2026-10-03)。
// ★既存の mh_rhythm_best_v1 は「曲×難易度ごとにクリアしたか」しか持たないので、回数は別に数える。
//   公開より前の記録は入れない(0から数える・ユーザー選択)。
const RHYTHM_CLEAR_TOTAL_KEY = 'mh_rhythm_clear_total_v1';
const PROFILE_FRAMES = [
  { id:'none',   name:'フレームなし', kind:'none', released:true,
    desc:'飾り枠を付けません。これまでと同じ見た目です。' },
  // ★既存のidは消さない・変えない(選んでいる人がいるし、ランキングの記録にも入っている)。
  //   色を増やすときは、この並びへ足すだけにする。
  { id:'silver', name:'シルバー', kind:'css', released:true, className:'mh-profile-frame-silver',
    desc:'落ち着いた銀色の細い輪。どのアイコンにも合わせやすい枠です。' },
  { id:'gold',   name:'ゴールド', kind:'css', released:true, className:'mh-profile-frame-gold',
    desc:'金色の輪。少しだけ華やかに見せたいときに。' },
  { id:'white',  name:'ホワイト', kind:'css', released:true, className:'mh-profile-frame-white',
    desc:'白い輪。色の濃いアイコンをすっきり見せます。' },
  { id:'black',  name:'ブラック', kind:'css', released:true, className:'mh-profile-frame-black',
    desc:'黒い輪。明るいアイコンを引き締めます。' },
  { id:'red',    name:'レッド',   kind:'css', released:true, className:'mh-profile-frame-red',
    desc:'赤い輪。一番目を引く色です。' },
  { id:'orange', name:'オレンジ', kind:'css', released:true, className:'mh-profile-frame-orange',
    desc:'橙色の輪。あたたかい印象になります。' },
  { id:'green',  name:'グリーン', kind:'css', released:true, className:'mh-profile-frame-green',
    desc:'緑の輪。落ち着いた自然な色合いです。' },
  { id:'aqua',   name:'アクア',   kind:'css', released:true, className:'mh-profile-frame-aqua',
    desc:'水色の輪。涼しげで明るい色です。' },
  { id:'blue',   name:'ブルー',   kind:'css', released:true, className:'mh-profile-frame-blue',
    desc:'澄んだ青の輪。暗い背景でもはっきり見えます。' },
  { id:'purple', name:'パープル', kind:'css', released:true, className:'mh-profile-frame-purple',
    desc:'紫の輪。落ち着いた華やかさがあります。' },
  { id:'pink',   name:'ピンク',   kind:'css', released:true, className:'mh-profile-frame-pink',
    desc:'やわらかい桃色の輪。明るい印象になります。' },
  { id:'rainbow',name:'レインボー', kind:'css', released:true, className:'mh-profile-frame-rainbow',
    desc:'七色がぐるりと回る輪。一番目立つ色です。' },
  // ==================== 豪華フレーム(2026-09-15) ====================
  // ユーザーから受け取った透過PNG。
  // ★hole は「穴の直径 ÷ 画像の幅」の実測値(360方向の中央値)。位置合わせに使う。
  //   tools/ranking/profile-frame-check.js が実際のPNGを測って突き合わせる。
  // ★元絵は 1254px / 0.9〜2.2MB だったものを 384px へ落として入れてある。
  //   表示は最大80pxなので、これで足りる(CLAUDE.md ⑥-2)。
  // ★srcSmall は小さく出す所(マルチの部屋の上の並び28px・チャット32px)用に、前もって縮めた絵(2026-10-19 社長「小さい所用にフレームを出す」)。
  //   大きい絵をその場で縮めると、細かい飾りが点の散ったように潰れた。細かい点を均してから、28〜32px×画素密度3に合う大きさへ縮めてある。
  //   穴の比(hole)は大きい絵と同じなので、位置合わせは profileFrameImageStyle をそのまま使う。絵を差し替えたら small も作り直す
  //
  // 【released と unlock の役割はまったく別】(2026-09-16)
  //   released … **描いてよいか**。false のものは選択画面にも出ないし、
  //               ランキングで他人の記録に入っていても描かれない
  //   unlock   … **自分が選べるか**。書いてあるものは条件を満たすまで選べない
  //               (描くのは自由。持っている人の枠は、他人の画面でもちゃんと出る)
  //   ★ここを一緒にすると「解放した人の枠が他人の画面で消える」ので、必ず分けること。
  // モンスターの3枚は助手とは無関係。条件を達成すると、ブリーダーP交換所かビートP交換所で買える
  // (2026-10-03・ユーザー指示。値段は ブリーダーP 1 / ビートP 100)。
  //   unlock.shops     … どの交換所で何Pか(両方に並ぶ)。下の「売るフレーム」の節を見る
  //   unlock.condition … 買えるようになる条件。達成するまでは交換所で鍵つき(買えない)
  // ★条件は「買えるか」だけを決める。買ったあとに条件を割っても枠は残る(mh_profile_frame_owned_v1)。
  { id:'frame_mocchi', name:'モッチー', kind:'image', released:true, hole:0.656,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'speciesRebirth', lineage:'mocchi', count:1, text:'モッチー種(モッチー・ミタラシ・剣士モッチー)を1回以上限界突破する' } },
    src:'images/profile-frames/mocchi.png?v=7c842f6ed7bf', srcSmall:'images/profile-frames/small/mocchi.png?v=2d23bd4ec6b9',
    desc:'桜の花びらと桜もちをあしらった、モッチーの和風フレーム。' },
  { id:'frame_moo', name:'ムー', kind:'image', released:true, hole:0.682,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'difficultyCleared', difficulty:'Master', text:'バトルの難易度マスター以上をクリアする' } },
    src:'images/profile-frames/moo.png?v=fc64f9da9806', srcSmall:'images/profile-frames/small/moo.png?v=2c1f217a83e6',
    desc:'紫の宝玉と金の角をいただく、ラスボス「ムー」のフレーム。' },
  { id:'frame_suezo_beat', name:'スエゾービート', kind:'image', released:true, hole:0.724,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'rhythmClears', count:10, text:'モンヒロビートを10回以上クリアする' } },
    src:'images/profile-frames/suezo-beat.png?v=0b43f621dd89', srcSmall:'images/profile-frames/small/suezo-beat.png?v=ed7ff5b7d2b4',
    desc:'スエゾーと音符が跳ねる、モンヒロビートのフレーム。' },
  // ==================== モンスターの枠7枚(2026-10-03) ====================
  // ユーザーから受け取った透過PNG(1254px → 384pxへ軽くした。ASSETS.md)。
  // 7枚。スエゾー・ゴーレム・ライガー・ハム・ピクシー・ミーアはそのモンスターを1回「転生」すると、ブリーダーP交換所で買える(ビートP交換所は条件なし)。
  // ラグナロクはバトルの難易度ラグナロクをクリアすると、ブリーダーP交換所で買える(ビートP交換所は条件なし・10000P)。
  // ★条件に shops:['breederPoint'] と書いたぶん、ビートP交換所では条件なしで買える。
  { id:'frame_suezo', name:'スエゾー', kind:'image', released:true, hole:0.573,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'monsterReincarnate', monsterId:'Suezo', count:1, shops:['breederPoint'], text:'スエゾーを1回転生する' } },
    src:'images/profile-frames/suezo.png?v=6f617e7aa00a', srcSmall:'images/profile-frames/small/suezo.png?v=af78e8da3297',
    desc:'黄金の輪に、スエゾーがぺろりと顔を出す、きらめくフレーム。' },
  { id:'frame_golem', name:'ゴーレム', kind:'image', released:true, hole:0.755,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'monsterReincarnate', monsterId:'Golem', count:1, shops:['breederPoint'], text:'ゴーレムを1回転生する' } },
    src:'images/profile-frames/golem.png?v=84bc05c75f8d', srcSmall:'images/profile-frames/small/golem.png?v=b7677178c19c',
    desc:'ごつごつした白い岩が、ぐるりと連なる、ゴーレムの輪。' },
  { id:'frame_tiger', name:'ライガー', kind:'image', released:true, hole:0.703,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'monsterReincarnate', monsterId:'Tiger', count:1, shops:['breederPoint'], text:'ライガーを1回転生する' } },
    src:'images/profile-frames/tiger.png?v=3ced385df138', srcSmall:'images/profile-frames/small/tiger.png?v=2a743d53deb4',
    desc:'蒼い結晶と金の飾りをまとった、ライガーの輪。' },
  { id:'frame_ham', name:'ハム', kind:'image', released:true, hole:0.792,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'monsterReincarnate', monsterId:'Ham', count:1, shops:['breederPoint'], text:'ハムを1回転生する' } },
    src:'images/profile-frames/ham.png?v=0d4103bbbab8', srcSmall:'images/profile-frames/small/ham.png?v=88da9ab250ff',
    desc:'ふわふわの毛並みと肉球、桃色の耳をあしらった、ハムの輪。' },
  { id:'frame_pixie', name:'ピクシー', kind:'image', released:true, hole:0.750,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'monsterReincarnate', monsterId:'Pixie', count:1, shops:['breederPoint'], text:'ピクシーを1回転生する' } },
    src:'images/profile-frames/pixie.png?v=a9a36e085925', srcSmall:'images/profile-frames/small/pixie.png?v=fb6479bd1636',
    desc:'ハートの宝石とこうもりの羽が並ぶ、ピクシーの輪。' },
  { id:'frame_mia', name:'ミーア', kind:'image', released:true, hole:0.734,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'monsterReincarnate', monsterId:'Mia', count:1, shops:['breederPoint'], text:'ミーアを1回転生する' } },
    src:'images/profile-frames/mia.png?v=fc46dfb38806', srcSmall:'images/profile-frames/small/mia.png?v=25df0abdb3a3',
    desc:'白い羽と色とりどりのリボンで飾った、ミーアの輪。' },
  { id:'frame_ragnarok', name:'ラグナロク', kind:'image', released:true, hole:0.672,
    unlock:{ shops:PROFILE_FRAME_RAGNAROK_SHOPS, condition:{ kind:'difficultyCleared', difficulty:'RAGNAROK', shops:['breederPoint'], text:'バトルの難易度ラグナロクをクリアする' } },
    src:'images/profile-frames/ragnarok.png?v=b6e9fe525ece', srcSmall:'images/profile-frames/small/ragnarok.png?v=145848170f50',
    desc:'燃えさかる炎をまとう黒い竜が、ぐるりと取り巻く輪。' },
  // ==================== ハロウィンとモンヒロビート用の4枚(2026-10-05 取り込み・2026-10-20 公開) ====================
  // ユーザーから受け取ったJPEG(透過なし・黒背景)を、枠の外と穴の中の黒を透明にして取り込んだ(384px)。
  // 2026-10-20 社長の決定で公開。名前も社長が決めた(id は取り込んだときのまま。変えると選んだ人・ランキングの記録が外れる)。
  //   ハロウィン・恐 … マーケットで売る(値段はモンスターの枠と同じ)。レイドの大王ジャックがみんなで倒されるか、イベントが終わると、全員が買えるようになる(condition.kind:'raidJackBossDown')
  //   ハロウィン・妖 … レイド「カボチャの大王ジャック」の大王まで倒せたときの終章を見た参加者へ、ギフトで1回だけ届ける(unlock.gift)
  //   ウンディーネ3姉妹・ザン・エイキ … 対象のマスモンのビートLvを、それぞれ50以上にするとマーケットで買える(condition.kind:'buddyBeatLevel')
  { id:'frame_halloween_night', name:'ハロウィン・恐', kind:'image', released:true, hole:0.521,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'raidJackBossDown', text:'カボチャの大王ジャックが倒されるか、ハロウィン・ナイトが終わると買えるようになります' } },
    src:'images/profile-frames/halloween-night.png?v=647f32308d31', srcSmall:'images/profile-frames/small/halloween-night.png?v=5c47af1a0742',
    desc:'青い炎と骨、音符の輪に、ハロウィンの夜のモンスターたちが集まる、ちょっとこわいフレーム。' },
  { id:'frame_halloween_pumpkin', name:'ハロウィン・妖', kind:'image', released:true, hole:0.583,
    unlock:{ gift:'raidJackEnding' },
    src:'images/profile-frames/halloween-pumpkin.png?v=f68b833002c2', srcSmall:'images/profile-frames/small/halloween-pumpkin.png?v=f4aac89375ec',
    desc:'大きなパンプキンと魔女の女の子、包帯のうさぎ、ゴーストが並ぶ、にぎやかなハロウィンのフレーム。' },
  { id:'frame_eiki_zan', name:'ザン・エイキ', kind:'image', released:true, hole:0.656,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'buddyBeatLevel', monsterIds:['Zan', 'Eiki'], level:50, text:'ザンとエイキのマスモンを、それぞれビートLv50以上にする' } },
    src:'images/profile-frames/eiki-zan.png?v=535efca30954', srcSmall:'images/profile-frames/small/eiki-zan.png?v=3ca4fedaece2',
    desc:'桜と夜空のステージで、エイキとザンがギターを奏でる、モンヒロビートのフレーム。' },
  { id:'frame_undine_beat', name:'ウンディーネ3姉妹', kind:'image', released:true, hole:0.604,
    unlock:{ shops:PROFILE_FRAME_MONSTER_SHOPS, condition:{ kind:'buddyBeatLevel', monsterIds:['Undine', 'Yaobikuni', 'Snegurochka'], level:50, text:'ウンディーネ・ヤオビクニ・スネグーラチカのマスモンを、それぞれビートLv50以上にする' } },
    src:'images/profile-frames/undine-beat.png?v=71fc5b699b36', srcSmall:'images/profile-frames/small/undine-beat.png?v=9d34ec0bd2fd',
    desc:'水と泡のステージで、ウンディーネの3姉妹が歌う、モンヒロビートのフレーム。' },
  // ==================== 助手の仲良し度でもらえる枠(2026-09-16) ====================
  // 助手1人につき3枚。その助手との仲良し度が Lv2 / Lv5 / Lv7 になると自動でもらえる。
  // ★unlock を書いた枠は「もらうまで選べない」だけで、描くのは自由(released:true)。
  // ★並びは助手の登場順(みゅあ → きき → ももすけ)。Lvの小さい順に3枚ずつ。
  //
  // みゅあの3枚。呼び分けはアシストカードの3段階
  // (BREEDER_EVO_NAMES.mua の 愛 → 深愛 → 慈愛)にそろえてある。
  { id:'frame_mua_1', name:'みゅあ・愛', kind:'image', released:true, hole:0.669,
    unlock:{ assistantId:'mua', bondLevel:2 },
    src:'images/profile-frames/mua-1.png?v=cf21c351ff0a', srcSmall:'images/profile-frames/small/mua-1.png?v=cff43ee9669e',
    desc:'桜色のリボンと星をあしらった、みゅあの細いリース。' },
  { id:'frame_mua_2', name:'みゅあ・深愛', kind:'image', released:true, hole:0.745,
    unlock:{ assistantId:'mua', bondLevel:5 },
    src:'images/profile-frames/mua-2.png?v=ec2adae9b6f6', srcSmall:'images/profile-frames/small/mua-2.png?v=0d8f01b1ce71',
    desc:'金の飾りと真珠、虹のリボンで華やかにした、みゅあのリース。' },
  { id:'frame_mua_3', name:'みゅあ・慈愛', kind:'image', released:true, hole:0.719,
    unlock:{ assistantId:'mua', bondLevel:7 },
    src:'images/profile-frames/mua-3.png?v=d18cf1740410', srcSmall:'images/profile-frames/small/mua-3.png?v=3c302cc16d8e',
    desc:'みゅあ本人が寄り添って眠る、一番特別なリース。' },
  // ききの3枚。同じ意匠を段階的に豪華にしたもので、呼び分けは教えカードの3段階
  // (BREEDER_EVO_NAMES.kiki の 応援 → 本気 → 全力全開)にそろえてある。
  { id:'frame_kiki_ouen', name:'きき・応援', kind:'image', released:true, hole:0.755,
    unlock:{ assistantId:'kiki', bondLevel:2 },
    src:'images/profile-frames/kiki-ouen.png?v=09b871ec464c', srcSmall:'images/profile-frames/small/kiki-ouen.png?v=765c2b84055f',
    desc:'紅いリボンと白いくつ下をあしらった、ききのフレーム。' },
  { id:'frame_kiki_honki', name:'きき・本気', kind:'image', released:true, hole:0.698,
    unlock:{ assistantId:'kiki', bondLevel:5 },
    src:'images/profile-frames/kiki-honki.png?v=fb89e34bd92b', srcSmall:'images/profile-frames/small/kiki-honki.png?v=9383373c0f24',
    desc:'金の縁飾りと桜、幾重ものリボンで華やかにした、ききのフレーム。' },
  { id:'frame_kiki_zenryoku', name:'きき・全力全開', kind:'image', released:true, hole:0.677,
    unlock:{ assistantId:'kiki', bondLevel:7 },
    src:'images/profile-frames/kiki-zenryoku.png?v=88238cde0306', srcSmall:'images/profile-frames/small/kiki-zenryoku.png?v=393ad230d39d',
    desc:'髪とリボンが渦を巻き、星とハートが輝く、ききの一番豪華なフレーム。' },
  // ももすけの3枚。ももすけにはまだアシストカードが無いので、呼び分けを先に決めてある
  // (2026-09-16・ユーザーが選択)。おねだり → だだこね → 独り占め。
  // カードを実装するときも、この3段階をそのまま使う
  // (BREEDER_EVO_NAMES へ momosuke:['ももすけのおねだり','ももすけのだだこね','ももすけの独り占め'])。
  { id:'frame_momosuke_1', name:'ももすけ・おねだり', kind:'image', released:true, hole:0.737,
    unlock:{ assistantId:'momosuke', bondLevel:2 },
    src:'images/profile-frames/momosuke-1.png?v=85af4bc2f2e2', srcSmall:'images/profile-frames/small/momosuke-1.png?v=618769cbac66',
    desc:'黒とピンクのリボンに、うさぎと三日月をあしらった細い輪。' },
  { id:'frame_momosuke_2', name:'ももすけ・だだこね', kind:'image', released:true, hole:0.714,
    unlock:{ assistantId:'momosuke', bondLevel:5 },
    src:'images/profile-frames/momosuke-2.png?v=9c1adfb2e8b6', srcSmall:'images/profile-frames/small/momosuke-2.png?v=4503f619c3a6',
    desc:'大きな三日月と魔法陣、こうもりの羽で飾った、ももすけの輪。' },
  { id:'frame_momosuke_3', name:'ももすけ・独り占め', kind:'image', released:true, hole:0.714,
    unlock:{ assistantId:'momosuke', bondLevel:7 },
    src:'images/profile-frames/momosuke-3.png?v=15ed59e8cf51', srcSmall:'images/profile-frames/small/momosuke-3.png?v=5ca7a59b24ff',
    desc:'ももすけ本人がうさぎのぬいぐるみを抱えて陣取る、一番特別な輪。' },
];
const PROFILE_FRAME_MAP = Object.freeze(Object.fromEntries(PROFILE_FRAMES.map(frame => [frame.id, frame])));
// 画像フレームの「穴」を、アイコンの円のどこに合わせるか。
// 1.00 でちょうど重なり、小さくするほど枠がアイコンへかぶさる。
// 0.98 は「アイコンをほとんど隠さず、境目だけ少し重ねる」値
// (公開のしかたを決めるときに、ここだけ変えれば6枚まとめて寄り引きできる)。
const PROFILE_FRAME_HOLE_FIT = 0.98;
// 画像フレームを重ねる大きさと位置。絵ごとに穴の大きさ(hole)が違うので、1つのCSSではそろわない。
// hole は「穴の直径 ÷ 画像の幅」で、tools/ranking/profile-frame-check.js が
// 実際のPNGを測って書いてある値と合っているかを確かめる(絵を差し替えたらそこで気づく)。
//
// ★width / height を必ず書く。<img> は位置指定(inset)だけでは広がらず、
//   さらに Tailwind の img{max-width:100%} でアイコンと同じ大きさに抑えられてしまう
//   (2026-09-15・実際にそうなって枠が拡大されなかった)。maxWidth:'none' もここで外す。
const PROFILE_FRAME_IMAGE_FALLBACK_BOX = 1.32; // hole が読めないときの大きさ(アイコン比)
const profileFrameImageStyle = (frame) => {
  const hole = Number(frame && frame.hole);
  const box = (Number.isFinite(hole) && hole > 0.2 && hole < 1)
    ? (PROFILE_FRAME_HOLE_FIT / hole) : PROFILE_FRAME_IMAGE_FALLBACK_BOX;
  const size = `${(box * 100).toFixed(2)}%`;
  const offset = `${(-((box - 1) / 2) * 100).toFixed(2)}%`;
  return { width: size, height: size, left: offset, top: offset, right: 'auto', bottom: 'auto', maxWidth: 'none' };
};
// idからフレームの定義を引く。未公開のものもそのまま返す(デバッグの見た目確認はこちらを使う)
const profileFrameById = (id) => (typeof id === 'string' && PROFILE_FRAME_MAP[id]) || null;
// 保存値・ランキングから受け取った値を「いま画面に出してよいid」へそろえる。
// 知らないid・未公開のid・壊れた値はすべて 'none'(フレームなし)へ倒す。
// ★この関数だけが「出してよいか」を決める。画面ごとに判定を書かない
const normalizeProfileFrameId = (value) => {
  const frame = profileFrameById(value);
  return (frame && frame.released === true) ? frame.id : PROFILE_FRAME_NONE_ID;
};
// 全国ランキングへ送る値。フレームなしのときは null を返し、呼ぶ側は列ごと付けない
// (既存の記録と同じくNULLのままにしておく。NULL = フレームなし)
const rankingProfileFrameValue = (value) => {
  const id = normalizeProfileFrameId(value);
  return id === PROFILE_FRAME_NONE_ID ? null : id;
};
// 選択画面に並べるもの(公開済みのみ。並びは PROFILE_FRAMES のとおり)。
// ★もらっていない枠もここに入る。「選べるか」は profileFrameOwned が別に決める
//   (絵は見せて鍵を付ける、という見せ方。2026-09-16にユーザーが選択)
const releasedProfileFrames = () => PROFILE_FRAMES.filter(frame => frame.released === true);

// ==================== もらえる枠(2026-09-16) ====================
//
// 助手との仲良し度が Lv2 / Lv5 / Lv7 になると、その助手の枠が1枚ずつもらえる。
//
// ★もらったidは**新しいキー**へ積む。既存の mh_* は読みも書きも変えない(CLAUDE.md ⑦)。
// ★一度もらったら絶対に外さない。助手を切り替えても、あとで条件を変えても残す
//   (取り上げになるため)。だから「いまのLv」ではなく「もらった記録」を持つ。
const PROFILE_FRAME_OWNED_KEY = 'mh_profile_frame_owned_v1';
// 壊れた値・古い形が入っていても必ず文字列の配列へ落とす
const normalizeOwnedProfileFrames = (value) => {
  const list = Array.isArray(value) ? value : [];
  return [...new Set(list.filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))];
};
// その枠にもらう条件が付いているか(付いていなければ最初から誰でも選べる)
const profileFrameUnlock = (frame) => {
  const unlock = frame && frame.unlock;
  const level = Number(unlock && unlock.bondLevel);
  return (unlock && typeof unlock.assistantId === 'string' && Number.isFinite(level))
    ? { assistantId: unlock.assistantId, bondLevel: level } : null;
};
// 贈り物で届く枠(2026-10-20)。売らない・仲良し度でもない。決まった出来事で、ギフトボックスへ1回だけ届く。
//   gift:'raidJackEnding' … レイド「カボチャの大王ジャック」で大王まで倒せたときの終章(raid_jack_ending_cleared)を見た参加者へ
// ★届くまでは選択画面にも出さない(手に入れ方を先に見せない)。届いたら mh_profile_frame_owned_v1 に入る(ほかの枠と同じ入れ物)
const PROFILE_FRAME_GIFT_KINDS = Object.freeze(['raidJackEnding']);
// プレゼントで届く枠の、マーケットの札に出す手に入れ方(買えない枠を条件だけ並べる)
const PROFILE_FRAME_GIFT_LABELS = Object.freeze({ raidJackEnding: 'ジャック大王を倒すと届く' });
const profileFrameGift = (frame) => {
  const gift = frame && frame.unlock && frame.unlock.gift;
  return (typeof gift === 'string' && PROFILE_FRAME_GIFT_KINDS.includes(gift)) ? gift : null;
};
// いま選べるか。条件の無い枠は常に true、条件つきは「もらった記録」にあるときだけ true
const profileFrameOwned = (id, owned) => {
  const frame = profileFrameById(id);
  if (!frame || frame.released !== true) return false;
  // もらう条件(仲良し度)か売り値が付いている枠は、手に入れた記録がなければ選べない。どちらも無い枠は最初から選べる
  if (!profileFrameUnlock(frame) && !profileFrameSale(frame) && !profileFrameGift(frame)) return true;
  return normalizeOwnedProfileFrames(owned).includes(frame.id);
};
// ==== 売るフレーム(2026-10-03 ユーザー指示「フレームも販売実装を予定してるから、ブリーダーポイントとビートポイントのとこに実装できる準備をしといて」) ====
// ★まだ売り物は無い。ここは「枠に売り値を書けば、交換所に並んで買える」ための土台だけ。
// 売る枠は `unlock:{ shop:'breederPoint'|'beatPoint', cost:1500 }` を書く。
//   shop … どの交換所で売るか(PROFILE_FRAME_SHOPS)。breederPoint=ブリーダーP交換所 / beatPoint=ビートP交換所
//   cost … 値段(その交換所の通貨で)。1以上の整数
// ★助手の仲良し度でもらう枠(unlock:{assistantId,bondLevel})とは別の種類。同じ枠に両方は書かない。
// ★「unlock が無い枠は最初から全員が選べる」という決まりは変えない。だから売る枠を unlock なしにして
//   released:true にすると全員に無料で出てしまう。売る枠は必ず shop と cost を書く(検査が見張る)。
// ★買うと mh_profile_frame_owned_v1 にidが入る(助手の仲良し度でもらったときと同じ入れ物。新しい保存キーは作らない)。
const PROFILE_FRAME_SHOPS = Object.freeze({
  breederPoint: Object.freeze({ label:'ブリーダーP交換所', currency:'breederPoint' }),
  beatPoint:    Object.freeze({ label:'ビートP交換所',     currency:'beatPoint' }),
});
// その枠の売り値の一覧。`unlock:{shop,cost}`(1か所だけ) と `unlock:{shops:[{shop,cost},…]}`(複数の交換所) のどちらも読める。
// 値段が正しくないものは入れない
const profileFrameSales = (frame) => {
  const unlock = frame && frame.unlock;
  if (!unlock || typeof unlock !== 'object') return [];
  const list = Array.isArray(unlock.shops) ? unlock.shops : (unlock.shop !== undefined ? [unlock] : []);
  const seen = new Set();
  return list.map(entry => {
    const shop = entry && PROFILE_FRAME_SHOPS[entry.shop] ? entry.shop : '';
    const cost = Math.floor(Number(entry && entry.cost));
    return (shop && Number.isFinite(cost) && cost >= 1) ? { shop, cost, currency: PROFILE_FRAME_SHOPS[shop].currency } : null;
  }).filter(sale => sale && !seen.has(sale.shop) && seen.add(sale.shop));
};
// その枠の売り値(最初の1つ)。売り物でなければ null
const profileFrameSale = (frame) => profileFrameSales(frame)[0] || null;
// 指定の交換所での売り値。そこで売っていなければ null
const profileFrameSaleIn = (frame, shop) => profileFrameSales(frame).find(sale => sale.shop === shop) || null;
// 指定の交換所で売っている枠(公開済みだけ。並びは PROFILE_FRAMES のとおり)
const profileFramesForSale = (shop) => releasedProfileFrames().filter(frame => !!profileFrameSaleIn(frame, shop));
// 買える条件(2026-10-03)。条件が無ければ null(いつでも買える)。形は { kind, text, … }
//   kind:'speciesRebirth'  … lineage の種(主血統)のモンスターを count 回以上限界突破
//   kind:'monsterReincarnate' … monsterId のモンスター(マスモン)を count 回以上「転生」(reincarnateCount。限界突破とは別の仕組み)
//   kind:'difficultyCleared' … difficulty 以上の難易度をクリア
//   kind:'rhythmClears'    … モンヒロビートを count 回以上クリア(通算。RHYTHM_CLEAR_TOTAL_KEY)
//   kind:'buddyBeatLevel'  … monsterIds の種ごとに、自分のマスモンのビートLv(RHYTHM_BUDDY_KEY の経験値)が level 以上(2026-10-20)。
//                            同じ種のマスモンが何体かいるときは、いちばん高い子で見る。全部の種がそろって達成
//   kind:'raidJackBossDown' … レイド「カボチャの大王ジャック」の大王が、みんなで倒されたあと(共有の合計・raidJackBossDown。2026-10-20)か、
//                            倒されなくてもレイドの期間が終わったあと(raidJackWindowAt が 'after'・社長「終わったら解放」)。
//                            自分が参加したかは問わない。text はそのまま鍵の文になる(ネタバレにならない書き方で)
const PROFILE_FRAME_CONDITION_KINDS = Object.freeze(['speciesRebirth', 'monsterReincarnate', 'difficultyCleared', 'rhythmClears', 'buddyBeatLevel', 'raidJackBossDown']);
const profileFrameCondition = (frame) => {
  const condition = frame && frame.unlock && frame.unlock.condition;
  return (condition && PROFILE_FRAME_CONDITION_KINDS.includes(condition.kind)) ? condition : null;
};
// その交換所で買うときに必要な条件。条件に `shops:['breederPoint']` と書いてあれば、その交換所だけ条件つき
// (書いていなければどの交換所でも条件つき)。条件が無い・その交換所には条件が無いときは null(いつでも買える)
const profileFrameConditionFor = (frame, shop) => {
  const condition = profileFrameCondition(frame);
  if (!condition) return null;
  return (Array.isArray(condition.shops) && !condition.shops.includes(shop)) ? null : condition;
};
// 鍵つきの札に出す、条件の短い文(2026-10-20 社長の決定・改善部の指摘 L3)。2行に収めるので、折ってよい区切りごとの配列で返す。
// ★文は unlock.condition の中身(種類・モンスター・難易度・回数・Lv.)から作る。condition.text を書き写さない。
//   読めない条件は null(呼ぶ側が「条件を達成すると買えます」に戻す)。shop を渡すと、その交換所にかかる条件だけを見る
const profileFrameConditionShort = (frame, shop = null) => {
  const c = shop ? profileFrameConditionFor(frame, shop) : profileFrameCondition(frame);
  if (!c) return null;
  const monName = (id) => (typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[id] && ALL_PLAYER_MONSTERS[id].name) || id;
  const count = Math.max(1, Math.floor(Number(c.count) || 1));
  if (c.kind === 'monsterReincarnate') return [`${monName(c.monsterId)}を`, count > 1 ? `${count}回転生` : '転生'];
  if (c.kind === 'speciesRebirth') {
    const lineage = typeof MONSTER_LINEAGES !== 'undefined' ? MONSTER_LINEAGES[c.lineage] : null;
    return [`${(lineage && lineage.name) || c.lineage}種を`, count > 1 ? `${count}回限界突破` : '限界突破'];
  }
  if (c.kind === 'difficultyCleared') {
    const d = c.difficulty === 'RAGNAROK' && typeof RAGNAROK_SETTING !== 'undefined' ? RAGNAROK_SETTING
      : (typeof DIFFICULTY_SETTINGS !== 'undefined' ? DIFFICULTY_SETTINGS[c.difficulty] : null);
    return [`${(d && (d.japanese || d.label)) || c.difficulty}を`, 'クリア'];
  }
  if (c.kind === 'rhythmClears') return ['モンヒロビートを', `${count}回クリア`];
  if (c.kind === 'buddyBeatLevel') {
    const ids = Array.isArray(c.monsterIds) ? c.monsterIds : [];
    const level = Math.max(1, Math.floor(Number(c.level) || 1));
    // 2体までは名前を並べる(ザン・エイキ)。3体以上は枠の名前(ウンディーネ3姉妹)
    return [ids.length <= 2 ? ids.map(monName).join('・') : (frame && frame.name) || '', `ビートLv${level}`];
  }
  if (c.kind === 'raidJackBossDown') return ['ジャックを倒すか', 'イベント終了で'];
  return null;
};
// 売る枠として書かれているのに、売り値が正しくない(shop だけ・cost が0など)枠のid。検査用
const profileFramesWithBrokenSale = () => PROFILE_FRAMES
  .filter(frame => frame.unlock && (frame.unlock.shop !== undefined || frame.unlock.shops !== undefined)
    && (profileFrameSales(frame).length === 0
      || (Array.isArray(frame.unlock.shops) && profileFrameSales(frame).length !== frame.unlock.shops.length)
      || (frame.unlock.condition !== undefined && !profileFrameCondition(frame))))
  .map(frame => frame.id);
// ブリーダーP交換所で売る枠は、PROFILE_FRAMES の売り値(unlock.shop / unlock.shops の breederPoint)から商品を**自動で**作る
// (2026-10-03・手で書き写さない。枠に売り値を書けば並ぶ)。type:'frame' はプロフィールのフレーム。
// 買う処理(buyMarketItem)・所持の判定(isMarketItemOwned)・見た目(MarketProductCard)がこの type を扱う。
// ★ビートP交換所で売る枠(beatPoint)は data/rhythm-event.js が RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS を作る。
// ★profileFrameSales を使うので、その定義より後ろに置く(const は宣言より前に呼べない)。
PROFILE_FRAMES
  .filter(frame => frame.released === true && profileFrameSaleIn(frame, 'breederPoint'))
  .forEach(frame => {
    const sale = profileFrameSaleIn(frame, 'breederPoint');
    BREEDER_MARKET_ITEMS.push({ id:frame.id, name:`${frame.name}のフレーム`, type:'frame', cost:sale.cost, desc:frame.desc || '' });
  });
// その助手の枠を、もらえるLvの小さい順に返す(助手の画面・ヘルプの表で使う)
const profileFramesForAssistant = (assistantId) => releasedProfileFrames()
  .filter(frame => (profileFrameUnlock(frame) || {}).assistantId === assistantId)
  .sort((a, b) => profileFrameUnlock(a).bondLevel - profileFrameUnlock(b).bondLevel);
// 仲良し度がLvまで上がったときに、新しくもらえる枠のidを返す(既に持っているものは除く)。
// ★条件は「いまのLv以下」で見る。間のLvを飛ばして上がっても取りこぼさない
const profileFramesEarnedAt = (assistantId, bondLevel, owned) => {
  const level = Number(bondLevel);
  if (!Number.isFinite(level)) return [];
  const have = new Set(normalizeOwnedProfileFrames(owned));
  return profileFramesForAssistant(assistantId)
    .filter(frame => profileFrameUnlock(frame).bondLevel <= level && !have.has(frame.id))
    .map(frame => frame.id);
};
// その助手で「次にもらえる枠」。全部もらっていれば null(助手の画面の1行に使う)
const nextProfileFrameForAssistant = (assistantId, bondLevel, owned) => {
  const level = Number(bondLevel);
  const have = new Set(normalizeOwnedProfileFrames(owned));
  return profileFramesForAssistant(assistantId)
    .find(frame => !have.has(frame.id) && !(Number.isFinite(level) && profileFrameUnlock(frame).bondLevel <= level)) || null;
};

// ==================== 助手の着替え(2026-10-03 ユーザー指示「助手の着替え機能を作りたい。着替え自体はマーケットに販売する予定」) ====================
//
// 助手ごとに「着替え」を持てる。プロフィールの「着替え」から、持っている服へ着替える。
// 着替えると、その助手の吹き出しの顔・立ち絵が服の絵に変わる(絵の出し口は data/assistants.js の
// assistantFaceImage / assistantFullImage の1か所だけ)。
//
// ★まだ売り物は無い(絵が用意できていない)。ここは「ASSISTANT_COSTUMES に1件足せば、マーケットに並んで
//   買えて、プロフィールで着替えられる」ための土台だけ。画面側のコードは1行も触らなくてよい。
// ★足し方(1件):
//     { id:'mua_summer_v1', assistantId:'mua', name:'夏のワンピース', desc:'…', released:true,
//       icon:'<服のフォルダ>/face/<imagePrefix>_happy.PNG',   // 商品カードの小さな絵(顔アイコン)
//       imageDir:'<服の絵を置くフォルダ>',   // 立ち絵 <imagePrefix>_<表情>.PNG と face/<imagePrefix>_<表情>.PNG を置く(置き場は images/assistant/ の下に作る)
//       price:{ diamond:3000, beatPoint:1500 } }             // 売る交換所と値段。書いた交換所にだけ並ぶ(どちらか片方でもよい)
//   絵は assistants.js の表情8種(normal/happy/wink/surprise/troubled/angry/crying/excited)をそろえる。
//   足りない表情は、その服の normal ではなく**元の服の絵**へ落ちる(絵切れを起こさない)。
// ★released:true にして price を書かないと、全員が無料で着られてしまう。price は必ず書く(検査が見張る)。
// ★保存は新しいキー2つだけ。既存の mh_* は読みも書きも変えない(CLAUDE.md ⑦)。
//     mh_assistant_costume_owned_v1 … 買った服のid(配列)。一度買ったら外さない
//     mh_assistant_costume_worn_v1  … 助手ごとに今着ている服 { 助手id: 服id }。無い助手は元の服
const ASSISTANT_COSTUME_OWNED_KEY = 'mh_assistant_costume_owned_v1';
const ASSISTANT_COSTUME_WORN_KEY = 'mh_assistant_costume_worn_v1';
// 公開フラグ。false のあいだは、売る服が1着も無ければ プロフィールの「着替え」もマーケットの「着替え」タブも出さない
// (空の画面を見せない)。服を1着でも released:true にすると、フラグに関係なく出る。
const ASSISTANT_COSTUME_PUBLIC_RELEASE = false;
// ★期間で売り方が変わる服は price の代わりに saleWindows を書く:
//     saleWindows:[{ shop:'beatPoint', cost:1000, from:開始, until:終了 }, { shop:'diamond', cost:100000, from:開始 }]
//   from(その時刻から)・until(その時刻の前まで)はどちらも省いてよい。いま有効な窓だけが売り物になる
//   (見るたびに数え直す。CLAUDE.md ⑥-4)。このとき released は getter にして、公開前は false を返す
// ハロウィン・ナイトの衣装(2026-10-03・ユーザー指示「みゅあ、きき、ももはハロウィンコスプレ衣装で登場」「助手の着替え機能実装。
// マーケットに販売。1000ビートポイント。ハロウィンイベント後解放、100000ダイヤ」)。
//   イベント中(10/4 8:00〜11/1 3:59)はビートP交換所で1000P、終わったあとはダイヤショップで100000ダイヤ。
//   絵は images/assistant/halloween/(立ち絵 <接頭辞>_<表情>.PNG と face/ の顔アイコン)
// ★期間は data/rhythm-event.js の HALLOWEEN_NIGHT_START_AT / END_AT と同じ(あちらは breeder.js より後に読み込まれるので、ここに写して持つ。
//   食い違わないことは tools/mode/halloween-night-check.js が見張る)
const ASSISTANT_COSTUME_HALLOWEEN_START_AT = '2026-10-04T08:00:00+09:00';
const ASSISTANT_COSTUME_HALLOWEEN_END_AT = '2026-11-01T04:00:00+09:00';
const halloweenCostume = (assistantId, imagePrefix, name, desc) => ({
  id: `${assistantId}_halloween_2026`, assistantId, name, desc,
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_HALLOWEEN_START_AT); },
  icon: `images/assistant/halloween/face/${imagePrefix}_happy.PNG`,
  imageDir: 'images/assistant/halloween',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_HALLOWEEN_START_AT, until:ASSISTANT_COSTUME_HALLOWEEN_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_HALLOWEEN_END_AT }),
  ]),
});
// みゅあの新しい衣装(2026-10-27 社長「みゅあの新衣装解放。バトルカードでみゅあのマスターに勝つと解放。他の衣装の同じように売られる。新衣装は準備中」)。
//   名前「デュエルマスター」・売り場はダイヤショップ 100,000 だけ(社長)。絵を入れて公開(10/27 社長「公開まで進めてかまわない」)。
// ★解放の条件は unlock に書く: MFバトルカードの助手と対戦で、相手 cardFoe の難易度 cardLevel に1回でも勝つ。
//   勝つ前もダイヤショップの「着替え」に鍵つきで並べ、札に入手条件を書く(買えない)。解放の覚え方は下の ASSISTANT_COSTUME_UNLOCKED_KEY
//   (2026-10-27 社長「解放されるまでマーケットに出ない？ 出てないなら出して入手条件かくようにして」。前は勝つまで並べなかった)
const ASSISTANT_COSTUME_MUA_MASTER_RELEASE = true;
// 商品の絵(顔アイコン)。画像のパスはデータの中に直接書かず、定数にして指す(image/data-image-source-check.js)
const MUA_CARD_MASTER_COSTUME_ART = "images/assistant/card-master/face/myua_happy.PNG?v=6572cd5ff0a7";
const muaCardMasterCostume = Object.freeze({
  id: 'mua_card_master_v1', assistantId: 'mua',
  name: 'デュエルマスター', desc: 'MFバトルカードの決闘者ふうの衣装。黒い服に白と青のマント、赤い指なし手袋と金の三角のペンダントです。',
  get released() { return ASSISTANT_COSTUME_MUA_MASTER_RELEASE === true; },
  // 絵は社長が用意(10/27)。元の絵は tools/art-sources/assistants/mua-card-master/。立ち絵は 768×1024、顔は make-assistant-faces.js で作った
  // (当て方: 1ほほえむ=normal/2手を差し出して笑う=happy/3ウインク=wink/4驚く=surprise/5照れ=troubled/6怒る=angry/7もじもじ=crying/8指さして笑う=excited)
  icon: MUA_CARD_MASTER_COSTUME_ART,
  imageDir: 'images/assistant/card-master',
  price: Object.freeze({ diamond: 100000 }),
  unlock: Object.freeze({ cardFoe: 'mua', cardLevel: 'master' }),
  // 解放する前の案内(遊ぶ人向けの文)。unlockHow … プロフィールの着替えで押したとき / lockLabel … マーケットの鍵つきの札(行ごと)
  unlockHow: 'MFバトルカードの「フリー対戦」で、みゅあの MASTER に勝つと買えます',
  lockLabel: Object.freeze(['MFバトルカードの', '「フリー対戦」で', 'みゅあの MASTER に', '勝つと買えます']),
});
// えるびんの石油王の服(2026-11-05 社長「えるびんはデフォルト通常・初期から石油王衣装に着替えられる」)。
//   売り場は無い(price も saleWindows も持たない)。starter:true の服は、はじめから持っている扱いにする
//   (normalizeOwnedAssistantCostumes が足す。保存キーは増やさず、読み込みで書き戻さない)。
//   絵は登場のお話と同じ images/assistant/sekiyuou/。えるびんの公開の印(assistantErubin)と一緒に出る
const ERUBIN_SEKIYUOU_COSTUME_ART = "images/assistant/sekiyuou/face/erubin_happy.PNG?v=6a05720f4d4a";
const erubinSekiyuouCostume = Object.freeze({
  id: 'erubin_sekiyuou_v1', assistantId: 'erubin',
  name: '石油王', desc: 'えるびんが砂漠から着てきた服。白い頭布と、金の刺しゅうの入った民族衣装です。',
  get released() { try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantErubin === true; } catch { return false; } },
  starter: true,
  icon: ERUBIN_SEKIYUOU_COSTUME_ART,
  imageDir: 'images/assistant/sekiyuou',
});
// ソラシドの服『補正』(2026-11-15 社長「新しい絵をデフォルト=馬骨、今の物を補正」)。いままでのソラシドの絵。はじめから全員が持っている(starter)。
//   保存は増やさない: 持っている服(owned)には書かない(starter は読み込みのたびに足される)・着ている服(worn)は選んだ人だけ { sorashido: 'sorashido_hosei_v1' }。
//   既定の服(worn に何も無い)は新しい絵『馬骨』。移行の処理は無い(いままでソラシドの服を持っていた人はいない)
const SORASHIDO_HOSEI_COSTUME_ART = "images/assistant/hosei/face/sorashido_happy.PNG?v=ff99ef65869f";
const sorashidoHoseiCostume = Object.freeze({
  id: 'sorashido_hosei_v1', assistantId: 'sorashido',
  name: '補正', desc: 'いままでのソラシドの服。着物の姿です。',
  get released() { try { return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantSorashido === true; } catch { return false; } },
  starter: true,
  icon: SORASHIDO_HOSEI_COSTUME_ART,
  imageDir: 'images/assistant/hosei',
});
// 助手ごとの「元の服」の呼び名(着替えの窓・プロフィールに出る)。無い助手は「元の服」
const ASSISTANT_DEFAULT_OUTFIT_NAMES = Object.freeze({ sorashido: '馬骨' });
const assistantDefaultOutfitName = (assistantId) => ASSISTANT_DEFAULT_OUTFIT_NAMES[assistantId] || '元の服';
// きゅうこの冬服(2026-11-16 社長「これを実装して販売してほしい」)。売り場はダイヤショップ 100,000(ほかの衣装と同じ)。
//   絵は images/assistant/winter/(立ち絵は stand-winter、全身画は fullbody/kyuko_winter)。お話「冬支度」でも着る(STORY_OUTFIT_DIRS の winter)
const KYUKO_WINTER_COSTUME_ART = "images/assistant/winter/face/kyuko_happy.PNG?v=dfbdc00e64c9";
const kyukoWinterCostume = Object.freeze({
  id: 'kyuko_winter_v1', assistantId: 'kyuko',
  name: '冬の装い', desc: 'きゅうこの冬服。淡いピンクのケーブル編みカーディガンとおそろいのマフラー、ファー付きの冬ブーツです。',
  released: true,
  icon: KYUKO_WINTER_COSTUME_ART,
  imageDir: 'images/assistant/winter',
  price: Object.freeze({ diamond: 100000 }),
});
// ききのツインテール(2026-11-20 社長)。売り場はダイヤショップ 100,000(ほかの衣装と同じ。買い物の出し分けは無い)。
//   絵は images/assistant/twintail/(立ち絵は stand-twintail、全身画は fullbody/kiki_twintail)。お話「イメチェン」でも着る(STORY_OUTFIT_DIRS の twintail)
const KIKI_TWINTAIL_COSTUME_ART = "images/assistant/twintail/face/kiki_happy.PNG?v=60275453d6b6";
const kikiTwintailCostume = Object.freeze({
  id: 'kiki_twintail_v1', assistantId: 'kiki',
  name: 'ツインテール', desc: 'ききの新しい髪型の着せ替え。曲「僕たちのページは晴れ模様」のジャケット絵で結んでもらった、大きなうさ耳リボンのツインテールです。',
  released: true,
  icon: KIKI_TWINTAIL_COSTUME_ART,
  imageDir: 'images/assistant/twintail',
  price: Object.freeze({ diamond: 100000 }),
});
// みゅあのサンタ(2026-11-25 社長・クリスマスイベント r1119-172「ハロウィンと同じ売り方」「イベントとストーリーはみんなこれを着ている」)。
//   イベント中(11/28 10:00〜12/31 3:59)はビートP交換所で1000P、終わったあとはダイヤショップで100000ダイヤ。開始の前は released が偽で、着替えにもマーケットにも出ない。
//   絵は images/assistant/santa/(全身の絵をバスト絵の置き場に置く・face/ の顔アイコン・寝顔 myua_sleep.PNG)。立ち絵は stand-santa、全身画は fullbody/mua_santa。
//   原本は tools/art-sources/assistants/mua/santa/received/(加工せずに保管)。作り方は life-fullbody-art.py → life-stand-from-fullbody.py
// ★期間はクリスマスイベントの期間(docs/progress/event-xmas-2026/PLAN.md)。イベントの定義を足したら、そちらと食い違わないように検査で見張る
const ASSISTANT_COSTUME_XMAS_START_AT = '2026-11-28T10:00:00+09:00';
const ASSISTANT_COSTUME_XMAS_END_AT = '2026-12-31T04:00:00+09:00';
const MUA_SANTA_COSTUME_ART = "images/assistant/santa/face/myua_happy.PNG?v=255c087ac0a1";
const muaSantaCostume = Object.freeze({
  id: 'mua_santa_2026', assistantId: 'mua',
  name: 'クリスマス', desc: 'クリスマスの衣装。白いファーのピンクのサンタ服と、ぽんぽんのついたサンタ帽です。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: MUA_SANTA_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// ききのサンタ(2026-11-25 クリスマスイベント r1119-172)。みゅあのサンタと同じ売り方・同じ期間。絵は images/assistant/santa/kiki_*(立ち絵は stand-santa、全身画は fullbody/kiki_santa)。
//   原本は tools/art-sources/assistants/kiki/santa/received/(加工せずに保管)。スカートは指示の緑と違って赤だが、社長はこのままでよい
const KIKI_SANTA_COSTUME_ART = "images/assistant/santa/face/kiki_happy.PNG?v=1821fa482d58";
const kikiSantaCostume = Object.freeze({
  id: 'kiki_santa_2026', assistantId: 'kiki',
  name: 'クリスマス', desc: 'クリスマスの衣装。白いファーの真っ赤なサンタケープとスカートに、柊の飾りのサンタ帽です。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: KIKI_SANTA_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// ももすけのサンタ(2026-11-25 クリスマスイベント r1119-172)。みゅあ・ききのサンタと同じ売り方・同じ期間。絵は images/assistant/santa/momosuke_*(立ち絵は stand-santa、全身画は fullbody/momosuke_santa)。
//   原本は tools/art-sources/assistants/momosuke/santa/received/(加工せずに保管)。服は指示の真っ赤ではなく濃いピンク(社長「このまま」)。寝顔は座った姿の絵
const MOMOSUKE_SANTA_COSTUME_ART = "images/assistant/santa/face/momosuke_happy.PNG?v=cc09b5c7b764";
const momosukeSantaCostume = Object.freeze({
  id: 'momosuke_santa_2026', assistantId: 'momosuke',
  name: 'クリスマス', desc: 'クリスマスの衣装。白いファーの濃いピンクのサンタ服に、雪の結晶と柊の飾りのサンタ帽です。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: MOMOSUKE_SANTA_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// ソラシドのクリスマス(探偵の衣装・2026-11-25 クリスマスイベント r1119-172。お話では名探偵役)。みゅあ・きき・ももすけのサンタと同じ売り方・同じ期間。
//   絵は images/assistant/santa/sorashido_*(立ち絵は stand-santa、全身画は fullbody/sorashido_santa)。原本は tools/art-sources/assistants/sorashido/santa/received/(加工せずに保管)。
//   紺のブレザー・赤い蝶ネクタイ・丸い眼鏡・紺の半ズボン・サンタ帽の猫2匹。虫めがねは無く手の小物はノートPCだけ(社長「このまま」)
const SORASHIDO_XMAS_COSTUME_ART = "images/assistant/santa/face/sorashido_happy.PNG?v=ac25b141d8f2";
const sorashidoXmasCostume = Object.freeze({
  id: 'sorashido_santa_2026', assistantId: 'sorashido',
  name: '探偵', desc: 'クリスマスの衣装。紺のブレザーに赤い蝶ネクタイ、丸い眼鏡の探偵の姿です。腰の猫のキーホルダーもサンタ帽をかぶっています。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: SORASHIDO_XMAS_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// あつのクリスマス(探偵の衣装・2026-11-25 クリスマスイベント r1119-172。お話ではソラシドのライバルの探偵役)。ほかの助手のクリスマスの衣装と同じ売り方・同じ期間。
//   絵は images/assistant/santa/atsu_*(立ち絵は stand-santa、全身画は fullbody/atsu_santa)。原本は tools/art-sources/assistants/atsu/santa/received/(加工せずに保管)。
//   王冠は指示の銀ではなく金・マフラーはグレーのチェック(社長「このまま」)。顔アイコンの切り方は tools/assistant/life-stand-cut.json の atsu:santa
const ATSU_XMAS_COSTUME_ART = "images/assistant/santa/face/atsu_happy.PNG?v=5674170813a4";
const atsuXmasCostume = Object.freeze({
  id: 'atsu_santa_2026', assistantId: 'atsu',
  name: '探偵', desc: 'クリスマスの衣装。黒いコートにグレーのチェックのマフラー、柊の飾りをつけた探偵の姿です。頭には金の王冠。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: ATSU_XMAS_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// えるびんのサンタ(2026-11-25 クリスマスイベント r1119-172)。ほかの助手のクリスマスの衣装と同じ売り方・同じ期間。絵は images/assistant/santa/erubin_*(立ち絵は stand-santa、全身画は fullbody/erubin_santa)。
//   原本は tools/art-sources/assistants/erubin/santa/received/(加工せずに保管・大きさがばらばら・寝顔はプレゼント箱に座った横長)。顔アイコンの切り方は life-stand-cut.json の erubin:santa
const ERUBIN_SANTA_COSTUME_ART = "images/assistant/santa/face/erubin_happy.PNG?v=608d258c975c";
const erubinSantaCostume = Object.freeze({
  id: 'erubin_santa_2026', assistantId: 'erubin',
  name: 'クリスマス', desc: 'クリスマスの衣装。白いファーの赤いサンタのマントと頭巾に、金の刺しゅうの白い衣です。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: ERUBIN_SANTA_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// きゅうこのサンタ(2026-11-25 クリスマスイベント r1119-172)。ほかの助手のクリスマスの衣装と同じ売り方・同じ期間。絵は images/assistant/santa/kyuko_*(立ち絵は stand-santa、全身画は fullbody/kyuko_santa)。
//   原本は tools/art-sources/assistants/kyuko/santa/received/(加工せずに保管)。服は指示のローズピンクではなく黄色(社長「このまま」)。顔アイコンの切り方は life-stand-cut.json の kyuko:santa
// ★冬の装い(kyuko_winter_v1)とは別の服。imageDir が違う(winter / santa)
const KYUKO_SANTA_COSTUME_ART = "images/assistant/santa/face/kyuko_happy.PNG?v=d9b436878578";
const kyukoSantaCostume = Object.freeze({
  id: 'kyuko_santa_2026', assistantId: 'kyuko',
  name: 'クリスマス', desc: 'クリスマスの衣装。白いファーの黄色いサンタケープと、音符と柊の飾りのサンタ帽です。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: KYUKO_SANTA_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
// ドラのサンタ(2026-11-25 クリスマスイベント r1119-172)。ほかの助手のクリスマスの衣装と同じ売り方・同じ期間。
//   ドラは全身の絵が無く、ふだんも顔だけ。社長の選択で、クリスマスも顔だけのまま(全身の決まりの例外)。絵は images/assistant/santa/dra_*(384×384・ふだんと同じ大きさ)と face/(256×256)。
//   立ち絵・全身画は無いので、ふだんと同じく顔の絵が立ち絵の代わりに出る。原本は tools/art-sources/assistants/dra/santa/received/(加工せずに保管)
const DRA_SANTA_COSTUME_ART = "images/assistant/santa/face/dra_happy.PNG?v=c8bb49e5ae4e";
const draSantaCostume = Object.freeze({
  id: 'dra_santa_2026', assistantId: 'dra',
  name: 'クリスマス', desc: 'クリスマスの衣装。緑のサンタ帽に、星の形のめがねと赤い鼻、もこもこのつけひげです。',
  get released() { return Date.now() >= Date.parse(ASSISTANT_COSTUME_XMAS_START_AT); },
  icon: DRA_SANTA_COSTUME_ART,
  imageDir: 'images/assistant/santa',
  saleWindows: Object.freeze([
    Object.freeze({ shop:'beatPoint', cost:1000, from:ASSISTANT_COSTUME_XMAS_START_AT, until:ASSISTANT_COSTUME_XMAS_END_AT }),
    Object.freeze({ shop:'diamond', cost:100000, from:ASSISTANT_COSTUME_XMAS_END_AT }),
  ]),
});
const ASSISTANT_COSTUMES = Object.freeze([
  halloweenCostume('mua', 'myua', 'ハロウィンの魔女', 'ハロウィン・ナイトの衣装。大きな魔女帽子とカボチャのステッキのコスプレです。'),
  halloweenCostume('kiki', 'kiki', 'ハロウィンのうさ耳フード', 'ハロウィン・ナイトの衣装。オレンジと黒のうさ耳リボンとパーカーのコスプレです。'),
  halloweenCostume('momosuke', 'momosuke', 'ハロウィンの小悪魔', 'ハロウィン・ナイトの衣装。ふわふわの耳と小さな翼の小悪魔コスプレです。'),
  muaCardMasterCostume,
  erubinSekiyuouCostume,
  sorashidoHoseiCostume,
  kyukoWinterCostume,
  kikiTwintailCostume,
  muaSantaCostume,
  kikiSantaCostume,
  momosukeSantaCostume,
  sorashidoXmasCostume,
  atsuXmasCostume,
  erubinSantaCostume,
  kyukoSantaCostume,
  draSantaCostume,
]);
// ---- 解放が要る服(unlock を持つ服)の覚え方(2026-10-27) ----
// 新しいキー mh_assistant_costume_unlocked_v1 … 解放された服のidの配列。足すだけで消さない(CLAUDE.md ⑦)。
// 解放しているとみなすのは、次のどちらか:
//   ① 新しいキーに id が入っている
//   ② MFバトルカードの記録 mh_card_record_detail_v1 の foes[相手].levels[難易度] が1以上(前から勝っている人のため。このキーは読むだけ)
//   ③ もとの記録 mh_card_record_v1 の最近の30戦(recent)に { who:相手, level:難易度, outcome:'win' } がある
//      (②は 10/27 の #4034 からのキーで、それより前の勝ちは最近の30戦から起こした分しか無い。カード部リプレイくんの指摘。読むだけ)
// 勝った瞬間に覚えるのはカード部の精算(84 の助手と対戦の記録を足す所)。そこで assistantCostumeUnlockEntry を呼んで
// 保存の1件({ key, before, next })を足し、保存できたら setAssistantCostumeUnlockedNow で今の画面へも伝える。
const ASSISTANT_COSTUME_UNLOCKED_KEY = 'mh_assistant_costume_unlocked_v1';
// 壊れた値でも必ず文字列の配列へ落とす(持っている服と同じ直し方)
const normalizeUnlockedAssistantCostumes = (value) => normalizeOwnedAssistantCostumes(value);
// その服をカードの記録(mh_card_record_detail_v1 の生の値)だけで解放しているか
const assistantCostumeUnlockedByCardRecord = (costume, cardRecordDetail) => {
  const rule = costume && costume.unlock;
  if (!rule || typeof rule.cardFoe !== 'string' || typeof rule.cardLevel !== 'string') return false;
  const detail = (cardRecordDetail && typeof cardRecordDetail === 'object' && !Array.isArray(cardRecordDetail)) ? cardRecordDetail : {};
  const foes = (detail.foes && typeof detail.foes === 'object' && !Array.isArray(detail.foes)) ? detail.foes : {};
  const foe = foes[rule.cardFoe];
  const levels = (foe && typeof foe === 'object' && foe.levels && typeof foe.levels === 'object') ? foe.levels : {};
  const wins = Number(levels[rule.cardLevel]);
  return Number.isFinite(wins) && wins >= 1;
};
// その服を、もとの記録(mh_card_record_v1 の生の値)の最近の30戦だけで解放しているか
const assistantCostumeUnlockedByCardRecent = (costume, cardRecord) => {
  const rule = costume && costume.unlock;
  if (!rule || typeof rule.cardFoe !== 'string' || typeof rule.cardLevel !== 'string') return false;
  const recent = (cardRecord && typeof cardRecord === 'object' && Array.isArray(cardRecord.recent)) ? cardRecord.recent : [];
  return recent.some(x => x && typeof x === 'object' && x.who === rule.cardFoe && x.level === rule.cardLevel && x.outcome === 'win');
};
// 解放されている服のidの一覧(新しいキーの値と、カードの記録2つから起こしたものを合わせる)
const resolveUnlockedAssistantCostumes = (storedUnlocked, cardRecordDetail, cardRecord) => {
  const list = normalizeUnlockedAssistantCostumes(storedUnlocked);
  ASSISTANT_COSTUMES.forEach(costume => {
    if (costume && costume.unlock && !list.includes(costume.id)
      && (assistantCostumeUnlockedByCardRecord(costume, cardRecordDetail) || assistantCostumeUnlockedByCardRecent(costume, cardRecord))) list.push(costume.id);
  });
  return list;
};
// 助手と対戦で1試合が終わったとき、新しく解放される服のid(勝ち以外・当てはまらない相手や難易度は空)
const assistantCostumesUnlockedByCardWin = ({ who, level, outcome } = {}) => (outcome === 'win'
  ? ASSISTANT_COSTUMES.filter(costume => costume && costume.unlock && costume.unlock.cardFoe === who && costume.unlock.cardLevel === level).map(costume => costume.id)
  : []);
// カード部が呼ぶ口: 保存の1件 { key, before, next }。足すものが無ければ null(保存しない)。
//   storedRaw … 新しいキーの今の値(storeGet で読んだまま)。next は足すだけ(前の id は消さない)
const assistantCostumeUnlockEntry = (storedRaw, { who, level, outcome } = {}) => {
  const add = assistantCostumesUnlockedByCardWin({ who, level, outcome });
  const before = normalizeUnlockedAssistantCostumes(storedRaw);
  const next = normalizeUnlockedAssistantCostumes([...before, ...add]);
  return next.length === before.length ? null : { key: ASSISTANT_COSTUME_UNLOCKED_KEY, before: storedRaw, next };
};
// 画面が描く瞬間に見る「解放した服」。アプリが読み込みで入れ、カードの精算が勝ったあとに入れ直す
let ASSISTANT_COSTUME_UNLOCKED_NOW = [];
const setAssistantCostumeUnlockedNow = (list) => { ASSISTANT_COSTUME_UNLOCKED_NOW = normalizeUnlockedAssistantCostumes(list); };
const addAssistantCostumeUnlockedNow = (ids) => setAssistantCostumeUnlockedNow([...ASSISTANT_COSTUME_UNLOCKED_NOW, ...(Array.isArray(ids) ? ids : [])]);
// その服を売ってよいか(解放の条件が無い服はいつでも。条件がある服は解放してから)
const assistantCostumeUnlockedNow = (costume) => !!costume && (!costume.unlock || ASSISTANT_COSTUME_UNLOCKED_NOW.includes(costume.id));
const ASSISTANT_COSTUME_SHOPS = Object.freeze({
  diamond:   Object.freeze({ label:'ダイヤショップ', currency:'diamond' }),
  beatPoint: Object.freeze({ label:'ビートP交換所', currency:'beatPoint' }),
});
// 壊れた値・古い形が入っていても必ず文字列の配列へ落とす
const normalizeOwnedAssistantCostumes = (value) => {
  const list = Array.isArray(value) ? value : [];
  // はじめから持っている服(starter:true・公開済み)は、保存値に無くても持っている扱いにする
  const starters = ASSISTANT_COSTUMES.filter(costume => costume && costume.starter === true && costume.released === true).map(costume => costume.id);
  return [...new Set([...list.filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()), ...starters])];
};
// 保存するときの形: はじめから持っている服(starter)は書かない(読み込みのたびに足されるので、保存に残さなくてよい。
//   服を買ったときに、買っていない starter の服まで mh_assistant_costume_owned_v1 へ書き足さないため・2026-11-05)
const assistantCostumesToStore = (value) => {
  const starters = ASSISTANT_COSTUMES.filter(costume => costume && costume.starter === true).map(costume => costume.id);
  return normalizeOwnedAssistantCostumes(value).filter(id => !starters.includes(id));
};
const releasedAssistantCostumes = () => ASSISTANT_COSTUMES.filter(costume => costume && costume.released === true);
const assistantCostumeById = (id) => releasedAssistantCostumes().find(costume => costume.id === id) || null;
// その助手の服(並びは ASSISTANT_COSTUMES のとおり)
const assistantCostumesFor = (assistantId) => releasedAssistantCostumes().filter(costume => costume.assistantId === assistantId);
// 着替えの入口を出すか(上のコメントのとおり)
const assistantCostumeFeatureOn = () => ASSISTANT_COSTUME_PUBLIC_RELEASE === true || releasedAssistantCostumes().length > 0;
// その服の売り値の一覧 [{ shop, cost, currency }]。値段が正しくないものは入れない
const assistantCostumeSales = (costume, nowMs = Date.now()) => {
  // 期間で売り方が変わる服(saleWindows)は、いま有効な窓だけを売り物にする
  if (costume && Array.isArray(costume.saleWindows)) {
    return costume.saleWindows.map(window => {
      const shop = window && window.shop;
      const cost = Math.floor(Number(window && window.cost));
      const fromMs = window && window.from ? Date.parse(window.from) : -Infinity;
      const untilMs = window && window.until ? Date.parse(window.until) : Infinity;
      const live = nowMs >= fromMs && nowMs < untilMs;
      return (ASSISTANT_COSTUME_SHOPS[shop] && Number.isFinite(cost) && cost >= 1 && live) ? { shop, cost, currency: ASSISTANT_COSTUME_SHOPS[shop].currency } : null;
    }).filter(Boolean);
  }
  const price = costume && costume.price;
  if (!price || typeof price !== 'object') return [];
  return Object.keys(ASSISTANT_COSTUME_SHOPS).map(shop => {
    const cost = Math.floor(Number(price[shop]));
    return (Number.isFinite(cost) && cost >= 1) ? { shop, cost, currency: ASSISTANT_COSTUME_SHOPS[shop].currency } : null;
  }).filter(Boolean);
};
const assistantCostumeSaleIn = (costume, shop) => assistantCostumeSales(costume).find(sale => sale.shop === shop) || null;
// 期間に関係なく、その交換所で売ることがある服か。読み込み時に商品の枠を作るために使う
// (枠を残しておき、売れるかどうかは見るたびに assistantCostumeSaleIn で数え直す)
const assistantCostumeEverSellsIn = (costume, shop) => {
  if (costume && Array.isArray(costume.saleWindows)) return costume.saleWindows.some(window => window && window.shop === shop);
  return !!costume && !!assistantCostumeSaleIn(costume, shop);
};
const assistantCostumeSaleEverCost = (costume, shop) => {
  const list = costume && Array.isArray(costume.saleWindows) ? costume.saleWindows : [];
  const window = list.find(w => w && w.shop === shop);
  return window ? Math.floor(Number(window.cost)) : (assistantCostumeSaleIn(costume, shop) || {}).cost;
};
// 売る服として書かれているのに値段が1つも読めない服のid。検査用
const assistantCostumesWithBrokenSale = () => releasedAssistantCostumes()
  .filter(costume => (Array.isArray(costume.saleWindows) ? costume.saleWindows.length === 0 : assistantCostumeSales(costume).length === 0)
    || Object.keys(costume.price || {}).some(shop => !ASSISTANT_COSTUME_SHOPS[shop])
    || (Array.isArray(costume.saleWindows) && costume.saleWindows.some(window => !window || !ASSISTANT_COSTUME_SHOPS[window.shop] || !(Math.floor(Number(window.cost)) >= 1))))
  .map(costume => costume.id);
// 持っているか(持っている服のidの配列に入っているか)
const assistantCostumeOwned = (id, owned) => normalizeOwnedAssistantCostumes(owned).includes(id) && !!assistantCostumeById(id);
// 保存してある「今着ている服」を { 助手id: 服id } に直す。
// 持っていない服・その助手の服ではないもの・消えた服は捨てて、元の服へ戻す(壊れた値でも落ちない)
const normalizeWornAssistantCostumes = (value, owned) => {
  const source = (value && typeof value === 'object' && !Array.isArray(value)) ? value : {};
  const have = new Set(normalizeOwnedAssistantCostumes(owned));
  const result = {};
  Object.keys(source).forEach(assistantId => {
    const costume = assistantCostumeById(source[assistantId]);
    if (costume && costume.assistantId === assistantId && have.has(costume.id)) result[assistantId] = costume.id;
  });
  return result;
};
// 画面が描く瞬間に見る「いま着ている服」。アプリが読み込み・着替え・購入のたびに入れ直す
// (assistants.js の画像の出し口が参照する。読み込み前は空 = どの助手も元の服)
let ASSISTANT_COSTUME_WORN_NOW = {};
const setAssistantCostumeWornNow = (worn) => { ASSISTANT_COSTUME_WORN_NOW = (worn && typeof worn === 'object') ? worn : {}; };
// イベントの会話(EVENT_REPLAYS の costumes)が、会話のあいだだけ着せる服 { 助手id: 服id }。持っていなくても着る(会話の絵はその回の演出なので)。
// 会話を閉じたら空へ戻る。アプリが描くたびに入れ直す(2026-10-04・ユーザー指摘「コスプレ版になってない」)
let ASSISTANT_COSTUME_STORY_NOW = {};
const setAssistantCostumeStoryNow = (map) => { ASSISTANT_COSTUME_STORY_NOW = (map && typeof map === 'object') ? map : {}; };
// 会話のあいだだけ着る服は、売り出しの前でも着る(2026-11-26 クリスマスの序章は 11/28 から読めて、サンタの服の売り出しは 11/28 10:00・台帳 r1126-013/063)。
//   その助手の服であることは確かめる。着替え・ショップの判定(assistantCostumeById)は今までどおり売り出しのあとだけ
const assistantCostumeStoryFor = (assistantId) => {
  const id = ASSISTANT_COSTUME_STORY_NOW[assistantId];
  const costume = id ? ASSISTANT_COSTUMES.find(c => c && c.id === id) : null;
  return costume && costume.assistantId === assistantId ? costume : null;
};
const assistantCostumeWornFor = (assistantId) => assistantCostumeStoryFor(assistantId) || assistantCostumeById(ASSISTANT_COSTUME_WORN_NOW[assistantId]);
// 服の絵のパス。kind は 'face'(吹き出しの丸い顔)か 'full'(立ち絵)。服の絵が決まらないときは null(呼ぶ側が元の服へ落とす)
const assistantCostumeImage = (who, expression, kind) => {
  const costume = who && assistantCostumeWornFor(who.id);
  if (!costume || !costume.imageDir || !who.imagePrefix) return null;
  const list = Array.isArray(who.expressions) ? who.expressions : [];
  if (!list.includes(expression)) return null;
  const file = `${costume.imageDir}/${kind === 'face' ? 'face/' : ''}${who.imagePrefix}_${expression}.PNG`;
  return typeof assistantArtFile === 'function' ? assistantArtFile(file) : file; // 重い絵を WebP にした服(data/assistants.js)
};
// ダイヤショップに並べる服は、ASSISTANT_COSTUMES の売り値(price.diamond)から**自動で**作る(手で書き写さない)。
// type:'costume' が着替えの商品。買う処理(buyMarketItem)・所持の判定(isMarketItemOwned)・見た目はこの type を扱う。
// ★ビートP交換所の分は data/rhythm-event.js が RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS を作る。
ASSISTANT_COSTUMES
  .filter(costume => assistantCostumeEverSellsIn(costume, 'diamond'))
  .forEach(costume => {
    // 2026-10-04 ユーザー指示「ダイヤの方にも着替えタブ作って、販売予定のものを入れといてほしい」。
    // shop・available は見るたびに数え直す。服が公開されていれば、ダイヤで売る前でも「着替え」タブに並べる。
    // ダイヤで売るのはまだ先(いまの窓に無い)あいだは available:false で「近日追加」の札になり、買えない
    // (買う処理は available:false を断る)。窓が開いた(ハロウィン・ナイト終了)瞬間から、そのまま買える
    BREEDER_MARKET_ITEMS.push({ id:costume.id, name:costume.name, type:'costume', currency:'diamond', cost:assistantCostumeSaleEverCost(costume, 'diamond'), desc:costume.desc || '', assistantId:costume.assistantId, emoji:'👗', icon:costume.icon,
      // 解放が要る服(unlock)も解放の前から並べ、買えない(available:false)札に入手条件を出す(2026-10-27 社長。札の文は lockLabel)
      get shop() { return costume.released === true ? undefined : false; },
      get available() { return assistantCostumeSaleIn(costume, 'diamond') && assistantCostumeUnlockedNow(costume) ? undefined : false; } });
  });

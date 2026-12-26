var FLORIEL_OPEN = true;
// 染色の大型アップデート(新しいマスク・部位を増やす・濃さと黒の見直し・お詫びのギフト)。大型アップデートの日に true にする(2026-12-22 社長「染色も大型アプデ」)
//   false のあいだは、絵も保存も前のまま。中身は src/parts/15-dye-v2.jsx
var DYE_V2_OPEN = true;
const HERO_ATK_NAMES = {
  Mocchi: ["もんた","もちき","ガッチョ","もっちゃん","ガッチャー","桜吹雪","もっさん","枝垂れ桜","もっさま"],
  Golem:  ["でこぴん","パンチ","キック","チョップ","ハエタタキ","大でこぴん","大パンチ","大キック","大ハエタタキ"],
  Ham:    ["ワンツー","飛び蹴り","バックナックル","正拳","後ろ蹴り","回し蹴り","ドラゴンパンチ","超飛び蹴り","ドラゴンキック"],
  Pixie:  ["はり手","レイ","サンダー","ハイキック","ヒールレイド","ライトニング","メガレイ","なげキッス","ディープキッス"],
  // ミーア(2026-09-29 ユーザー指示「技アクションにあわせて少し変更したい」→ 案B「ピクシーらしさを残す」)。
  // 歌って音符を飛ばす動きに合わせ、ピクシーの系統が分かる言葉(レイ・サンダー・ライトニング)を残して歌の言葉を足した
  Mia:    ["ハミング","メロディレイ","サンダービート","ハイキック","ヒールソング","ライトニング","メガメロディ","なげキッス","アンコールキッス"],
  Pandora: ["デュアルスラップ","ルミナスレイ","ナイトサンダー","セラフキック","アビスレイド","ホーリーライトニング","カオスメガレイ","エクリプスキッス","デュアルキッス"],
  Suezo:  ["しっぽアタック","ツバはき","テレポート","なめる","キッス","かみつき","なめキッス","タンはき","ベロビンタ"],
  Tiger:  ["たいあたり","ひっかき","突進","つながるワンツー","影撃","空中回転アタック","無制限バースト","炎撃","コンビネーション"],
  Monol:  ["たおれこみ","針ぶっ刺し","大たおれこみ","わらわら","針かみつき","2連アタック","超たおれこみ","超針ぶっ刺し","3連アタック"],
  Oboro:  ["ビンタ","つっつき","根っこ","コンビネーション","捕食","雑草魂","フェイスドリル","超捕食","ドリルコンビネーション"],
  Plant:  ["ビンタ","つっつき","根っこ","コンビネーション","捕食","雑草魂","フェイスドリル","超捕食","ドリルコンビネーション"],
  Zan:    ["シングルショット","ミラージュシフト","サマーソルト","レッグアーク","ソニックナイフ","ダブルサマー","ダブルショット","トリプルサマー","アサルトダンス"],
  Eiki:   ["桜牙","花裂き","桜風刃","花霞斬","桜月輪","桜嵐刃","千花連刃","桜閃爪","桜華絶閃爪"],
  // ミタラシ(2026-09-29 ユーザー指示「ミタラシも同じイメージで少し変えて」→「ほぼモッチーでちょっと火炎要素いれるぐらいでいい」)。
  // 口から炎のビームを吐く動きに合わせ、モッチーの技名のうち桜の2つだけを炎に置き換えた
  Mitarashi: ["もんた","もちき","ガッチョ","もっちゃん","ガッチャー","火の粉吹雪","もっさん","枝垂れ炎","もっさま"],
  KenshiMocchi: ["エッジもんた","もちき・リープ","ガッチョスラント","エアリアルもっちゃん","ガッチャー・クロス","黒桜吹雪","もっさんスピン","枝垂れクロス","バーストもっさま"],
  Ark:    ["我が瞳の真理を見よ","闇を裂く刃となれ","神剣よ断罪を下せ","星屑の記憶よ甦れ","世界を揺らせ","終わりなき祈りよ響け","白き誓い切なる願い","神光よ汚れを祓え","蒼き荊よ咎を穿て"],
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {  Floriel:    ["雪芽よ闇に灯れ","風花よ宵を斬り裂け","霜華よ我が刃となれ","六花よ星を連れて降れ","雪蕾よ静寂を砕け","花明かりよ地平を渡れ","白華よ天を衝け","冬虹よ夜空に架かれ","花弁よ蒼穹を舞え"],} : {}),
  Iblis:  ["我が瞳の真理を見よ","闇を裂く刃となれ","神剣よ断罪を下せ","星屑の記憶よ甦れ","世界を揺らせ","終わりなき祈りよ響け","白き誓い切なる願い","神光よ汚れを祓え","蒼き荊よ咎を穿て"],
  Snegurochka: ["アイスブレード","アクアウィップ","アクアウェイブ","スプラッシュ","超アイスブレード","超アクアウィップ","ドルフィンブロー","ブラッドミスト","ジングルベル"],
  Undine: ["アイスブレード","アクアウィップ","アクアウェイブ","スプラッシュ","超アイスブレード","超アクアウィップ","ドルフィンブロー","ブラッドミスト","アクアゲイザー"],
  Yaobikuni: ["アイスブレード","アクアウィップ","アクアウェイブ","スプラッシュ","超アイスブレード","超アクアウィップ","ドルフィンブロー","ブラッドミスト","アクアゲイザー"],
  // ユグドラシル種(2026-09-29 ユーザーが送った参考の技画像から当てはめた)。通常技は「ちから」の技を
  // 進化段階(技の★1〜5)と消費ガッツの順に並べ、9つ目は★1のかしこさ技「グリーンライト」で埋めた。
  // メルホイップはユグドラシルと同じ並びで、★4の「苺大噴」の代わりにオリジナル技「ケーキ入刀」を持つ。
  // 固有技の9段階名は ALL_PLAYER_MONSTERS の unique.names(2026-09-29 正式実装)。
  // 技ごとの元の値(技種・消費ガッツ・ダメージなど)は docs/spec/YGGDRASIL_SKILLS.md
  Yggdrasil: ["頭突き","空中脳天撃","グリーンライト","ぴろぴろ舌","大玉転がし","月面水爆","キャンディボム","苺大噴","シャドウレギオン"],
  MelWhip:   ["頭突き","空中脳天撃","グリーンライト","ぴろぴろ舌","大玉転がし","月面水爆","キャンディボム","ケーキ入刀","シャドウレギオン"],
  // メロディー・クロミー(2026-10-08 正式実装)。ユグドラシルと同じ並び(段階)で、名前だけユーザーが決めたものへ置き換えた。
  // 技の動きは名前で引く(23-rpg-debug.jsx の SKILL_ATTACK_THEMES)ので、ユグドラシルの同じ段階の動きが出る
  Melody: ["ぞうさん頭突き","ピアノパラソル脳天撃","メロディタクトライト","ぞうさんぴろぴろ鼻","マリーランド大玉転がし","ムーンサルトメロディー","メロディキャンディボム","メロディ苺クッキー","ドリームパワー"],
  Kuromy: ["バク頭突き","バク空中落下プレス","ブラックノートライト","バクパタパタ耳","巨大雪だるま転がし","KUROMI'S5アタック","ナイトメアらっきょうボム","バコ・ベリースプラッシュ","ダークパワー"],
  // イルミネ・ドリーミィ(2026-10-22・案の段階)。イルミネは社長が送った元のゲームの技を強さの順に。
  // ドリーミィはイルミネと同じ名前を混ぜて、人形・ねこ・夢に合う所だけ変えた(社長「無理矢理すぎるからもう少し自然に」)
  Illumine: ["プラズマ","ヴェノムエッジ","シールドバッシュ","ストレート","モーニングスター","アサシンクロウ","アサルトアロー","ブレードダンス","バスターソード"],
  Dreamy: ["プラズマ","ヴェノムエッジ","ドールバッシュ","ストレート","モーニングスター","キャットクロウ","ハートアロー","ドリームダンス","パステルソード"],
  // キュービ・オリヒメ(2026-10-27・案の段階)。元のゲームの技を、名前のまま強さの順に(社長が案1「元の名前のまま」を選んだ。オリヒメも提灯の技のまま)
  Kyubi: ["ひっかき","ひのこ","狐火","下駄蹴り","提灯投げ","提灯落とし","火炎車","神光石火","九重神眼"],
  Orihime: ["ひっかき","ひのこ","狐火","下駄蹴り","提灯投げ","提灯落とし","火炎車","神光石火","九重神眼"],
  // ゴースト(2026-10-05・案の段階)。並びと決めた経緯は docs/spec/GHOST_SKILLS.md
  Ghost:  ["ピコピコハンマー","ソウルビーム","ハトのおとしもの","びっくり","体当たり","カード","すてきステッキ","大パンチ","コンビネーション"],
  // スプーキー: ゴーストと同じ並びで、カード→カード・クラブ、コンビネーション→グリンネーション(オリジナル技)
  Spooky: ["ピコピコハンマー","ソウルビーム","ハトのおとしもの","びっくり","体当たり","カード・クラブ","すてきステッキ","大パンチ","グリンネーション"],
};

// atkMotion: 通常技・固有技のモーション種別。全モンスターに必須(新規追加時も必ず明示すること)。
// 'default'=共通の汎用モーション(attackFly/specialLunge)。それ以外は専用モーション種別
// (game-system.jsxの攻撃アニメーション分岐・CSS @keyframesに対応する識別子を追加すること)。
const ALL_PLAYER_MONSTERS = {
  Mocchi: { id:'Mocchi', name:"モッチー", emoji:"🍡", imgUrl:MOCCHI_IMG, iconUrl:MOCCHI_ICON, faceIconUrl:MOCCHI_FACE_ICON, atkMotion:'default', trait:"もち肌", traitDesc:"勇者モンにすると：被ダメージ20%軽減", baseHp:720, baseGuts:140, baseAtk:140, baseDef:140, plusStats:{hp:250,atk:30,def:30,guts:10}, distAptitude:['C','C','C','C'], unique:{name:"モッチ砲",icon:MOCCHI_ICON,monId:"Mocchi",baseMult:2.2,baseGuts:44,evoLevel:0,names:["モッチ砲","大モッチ砲","超モッチ砲","超モッチ砲2","超モッチ砲3","超モッチ砲ゴッド","超モッチ砲ブルー","身勝手のモッチ砲 兆","身勝手のモッチ砲 極"],effectDesc:"攻防一体：このWAVEのあいだ、敵が受けるダメージが10%ふえる(すぐ効く)。さらに、味方が受けるダメージが3%へる(次のターンから、バトルの終わりまで)"}},
  Suezo:  { id:'Suezo',  name:"スエゾー", emoji:"👁️", imgUrl:SUEZO_IMG, iconUrl:SUEZO_ICON, faceIconUrl:SUEZO_FACE_ICON, atkMotion:'default', trait:"眼力", traitDesc:"勇者モンにすると：40%の確率で敵を行動不能にする", baseHp:500, baseGuts:120, baseAtk:140, baseDef:90, plusStats:{hp:150,atk:50,def:0,guts:25}, distAptitude:['E','D','C','B'], unique:{name:"サイコキネシス",icon:SUEZO_ICON,monId:"Suezo",baseMult:2.5,baseGuts:48,evoLevel:0,names:["サイコキネシス","熱視線","食う","クロノキネシス","歌う","超熱視線","超食う","超歌う","瞬間移動熱視線"],effectDesc:"吸収：ガッツを、上限の50%ぶん回復する"}},
  // ゴーレムは「一撃が重い代わりにガッツが続かず、零距離でしか戦えない」重量級。
  // ライフ600・ちから220・丈夫さ150・ガッツ70・間合い適性A/E/G/Gと、固有技「合掌」の
  // 効果(闘志)7.5%はユーザー指定の値。変えるときは指示を確認すること。
  // 合掌の消費ガッツ68と供モンのちから加算+80も、ユーザーの指示で元の値に戻したもの。
  //
  // 合掌はガッツを貯めるだけの場合、初めて撃てるのが11ターン目になる(最大70・開始35・
  // 自動回復3/ターンで消費68)。他の11種は1ターン目に撃てるので、これはゴーレムだけの
  // 「重い」性格として意図した値。tools/golem-balance-check.js が実測して表示する。
  Golem:  { id:'Golem',  name:"ゴーレム", emoji:"🗿", imgUrl:GOLEM_IMG, iconUrl:GOLEM_ICON, faceIconUrl:GOLEM_FACE_ICON, atkMotion:'default', trait:"怪力", traitDesc:"勇者モンにすると：与ダメージ20%増加", baseHp:600, baseGuts:70, baseAtk:220, baseDef:150, plusStats:{hp:400,atk:80,def:0,guts:0}, distAptitude:['A','E','G','G'], unique:{name:"合掌",icon:GOLEM_ICON,monId:"Golem",baseMult:3.2,baseGuts:68,evoLevel:0,names:["合掌","フライングプレス","竜巻アタック","ぐるぐるアタック","大岩落とし","隕石落とし","超竜巻アタック","超ぐるぐるアタック","銀河破壊"],effectDesc:"闘志：味方の与えるダメージが7.5%ふえる(バトルの終わりまで)"}},
  Tiger:  { id:'Tiger',  name:"ライガー", emoji:"🐺", imgUrl:TIGER_IMG, iconUrl:TIGER_ICON, faceIconUrl:TIGER_FACE_ICON, atkMotion:'default', trait:"俊足", traitDesc:"勇者モンにすると：50%の確率で攻撃を回避", baseHp:400, baseGuts:110, baseAtk:150, baseDef:80, plusStats:{hp:200,atk:50,def:50,guts:0}, distAptitude:['C','B','D','D'], unique:{name:"雷撃",icon:TIGER_ICON,monId:"Tiger",baseMult:2.3,baseGuts:46,evoLevel:0,names:["雷撃","冷気弾","超雷撃","ブリザード","突き刺し","落雷共鳴","かがやきいき","ライジングブースト","氷雷突殺"],effectDesc:"狩撃：次のターンの攻撃は必ず会心になる。さらに、会心の出やすさ+2%・会心のダメージ+2%(次のターンから、バトルの終わりまで。使うたびに重なる)"}},
  Ham:    { id:'Ham',    name:"ハム", emoji:"🐹", imgUrl:HAM_IMG, iconUrl:HAM_ICON, faceIconUrl:HAM_FACE_ICON, atkMotion:'default', trait:"連続攻撃", traitDesc:"勇者モンにすると：使えるカード+1枚", baseHp:350, baseGuts:120, baseAtk:110, baseDef:70, plusStats:{hp:150,atk:60,def:0,guts:20}, distAptitude:['B','B','D','D'], unique:{name:"おなら",icon:HAM_ICON,monId:"Ham",baseMult:2.0,baseGuts:40,evoLevel:0,names:["おなら","瞬撃","大放屁","暗けい","フラフラダンス","超放屁","超暗けい","デンプシーロール","マジワンツー"],effectDesc:"スタン：このターン、敵を動けなくする"}},
  Pixie:  { id:'Pixie',  name:"ピクシー", emoji:"🧚", imgUrl:PIXIE_IMG, iconUrl:PIXIE_ICON, faceIconUrl:PIXIE_FACE_ICON, atkMotion:'default', trait:"魔力開放", traitDesc:"勇者モンにすると：固有技のダメージが2倍", baseHp:250, baseGuts:170, baseAtk:160, baseDef:50, plusStats:{hp:100,atk:20,def:0,guts:60}, distAptitude:['G','F','B','A'], unique:{name:"バン",icon:PIXIE_ICON,monId:"Pixie",baseMult:2.1,baseGuts:42,evoLevel:0,names:["バン","ギガレイ","ギガサンダー","ビッグバン","ギガライトニング","コズミッグバン","テラレイ","テラバン","ドラゴ・ノヴァ"],effectDesc:"魔法空間：次のターン、攻撃・距離撃・固有技をガッツなしで使える"}},
  Mia:    { id:'Mia',    name:"ミーア", emoji:"🧚", imgUrl:MIA_IMG, iconUrl:MIA_ICON, faceIconUrl:MIA_FACE_ICON, atkMotion:'miaSongNotes', trait:"魔力開放", traitDesc:"勇者モンにすると：固有技のダメージが2倍", baseHp:300, baseGuts:180, baseAtk:175, baseDef:60, plusStats:{hp:120,atk:30,def:10,guts:65}, distAptitude:['G','C','A','B'], unique:{name:"ボイスバン",icon:MIA_ICON,monId:"Mia",baseMult:2.1,baseGuts:42,evoLevel:0,names:["ボイスバン","ギガメロディ","ギガサンダー","ビッグバンライブ","ギガライトニング","コズミックライブ","テラメロディ","テラボイスバン","ノヴァ・フィナーレ"],effectDesc:"魔法空間：次のターン、攻撃・距離撃・固有技をガッツなしで使える"}},
  Pandora: { id:'Pandora', name:"パンドラ", emoji:"😈", imgUrl:PANDORA_IMG, iconUrl:PANDORA_ICON, faceIconUrl:PANDORA_FACE_ICON, atkMotion:'pandoraDualThunder', trait:"禁忌解錠", traitDesc:"勇者モンにすると：自身の固有技は連撃100%、引き継いだ固有技は通常ダメージ+50%", baseHp:360, baseGuts:135, baseAtk:180, baseDef:100, plusStats:{hp:130,atk:35,def:25,guts:40}, distAptitude:['B','B','B','B'], unique:{name:"デュアルバン",icon:PANDORA_ICON,monId:"Pandora",baseMult:2.3,baseGuts:52,evoLevel:0,names:["デュアルバン","セイクリッドレイ","アビスサンダー","ツインビッグバン","ダークライトニング","カオスコズミック","アストラルクロスレイ","エクリプスノヴァ","ダイスキライライ"],effectDesc:"双極共振：使ったあとの2ターン、カードに要るガッツが半分になる"}},
  Monol:  { id:'Monol',  name:"モノリス", emoji:"⬛", imgUrl:MONOL_IMG, iconUrl:MONOL_ICON, faceIconUrl:MONOL_FACE_ICON, atkMotion:'default', trait:"反射", traitDesc:"勇者モンにすると：被弾時30%の確率でダメージを反射", baseHp:700, baseGuts:80, baseAtk:100, baseDef:250, plusStats:{hp:400,atk:0,def:100,guts:0}, distAptitude:['B','C','D','C'], unique:{name:"トリオビームX",icon:MONOL_ICON,monId:"Monol",baseMult:2.2,baseGuts:44,evoLevel:0,names:["トリオビームX","サケビ声","トリオビームY","怪光線","超おんぱ","ファームアルファ","トリオビームZ","フォームガンマ","トリオビーム∞"],effectDesc:"障壁：次のターンから、味方の丈夫さが3%ふえる(バトルの終わりまで)。さらに、このWAVEのあいだ敵の攻撃が10%へる。反射は次のターンだけ付く"}},
  Oboro:  { id:'Oboro',  name:"オボロゲソウ", emoji:"🌾", imgUrl:OBORO_IMG, iconUrl:OBORO_ICON, faceIconUrl:OBORO_FACE_ICON, atkMotion:'default', trait:"吸収", traitDesc:"勇者モンにすると：30%の確率で被ダメをライフ(100%)とガッツ(10%)へ変換", baseHp:900, baseGuts:115, baseAtk:90, baseDef:60, plusStats:{hp:600,atk:0,def:0,guts:10}, distAptitude:['D','E','B','C'], unique:{name:"種ガン",icon:OBORO_ICON,monId:"Oboro",baseMult:2.0,baseGuts:40,evoLevel:0,names:["種ガン","葉っぱブレード","花粉","キンプン","種マシンガン","フラワービーム","乱れ咲き","蒼花爆散","クリスマスツリー"],effectDesc:"ドレイン：与えたダメージの50%ぶんライフを、5%ぶんガッツを回復する"}},
  Plant:  { id:'Plant',  name:"プラント", emoji:"🌱", imgUrl:PLANT_IMG, iconUrl:PLANT_ICON, faceIconUrl:PLANT_FACE_ICON, atkMotion:'default', trait:"吸収", traitDesc:"勇者モンにすると：30%の確率で被ダメをライフ(100%)とガッツ(10%)へ変換", baseHp:930, baseGuts:120, baseAtk:100, baseDef:65, plusStats:{hp:620,atk:10,def:0,guts:15}, distAptitude:['C','D','F','A'], unique:{name:"種ガン",icon:PLANT_ICON,monId:"Plant",baseMult:2.0,baseGuts:40,evoLevel:0,names:["種ガン","葉っぱブレード","花粉","キンプン","種マシンガン","フラワービーム","乱れ咲き","蒼花爆散","クリスマスツリー"],effectDesc:"ドレイン：与えたダメージの50%ぶんライフを、5%ぶんガッツを回復する"}},
  Zan:    { id:'Zan',    name:"ザン", emoji:"⚔️", imgUrl:ZAN_IMG, iconUrl:ZAN_ICON, faceIconUrl:ZAN_FACE_ICON, atkMotion:'zanCombo', trait:"連撃", traitDesc:"勇者モンにすると：ザンで攻撃した場合、与ダメの30%で連撃", baseHp:300, baseGuts:115, baseAtk:125, baseDef:30, plusStats:{hp:100,atk:40,def:0,guts:40}, distAptitude:['C','A','B','E'], unique:{name:"リバースレイド",icon:ZAN_ICON,monId:"Zan",baseMult:2.5,baseGuts:50,evoLevel:0,names:["リバースレイド","ソニックレイヴ","メテオドライブ","アサルトレイド","ライジングレイヴ","アクシズバレット","ダークホウスト","アサルトライジング","ブラッディクロス"],effectDesc:"連斬：与えたダメージの20%で、もう一撃。さらに、連撃のダメージ+3%(次のターンから、バトルの終わりまで。使うたびに重なる)"}},
  // エイキ(ザン×？？？のレア)。★正式実装まではデバッグ専用(debugOnly:true)。
  //   ・debugOnly により図鑑(dexMonsterList)・RPG一覧・マスモン登録から外れる
  //   ・通常ロースターは unlockedMonsterIds で絞るので、解放しない限り出てこない
  //   ・マーケット(円盤石300000ダイヤ)は正式実装時に登録する。いまは商品化しない
  // 勇者特性「桜花連舞」と固有効果「緋桜連華」の連撃は、ザンの既存 rollCombo をそのまま使う。
  // 攻撃モーションはザンの zanCombo を土台にした専用種別(桜の花びらを攻撃時だけ重ねる)。
  Eiki:   { id:'Eiki',   name:"エイキ", emoji:"🌸", imgUrl:EIKI_IMG, iconUrl:EIKI_ICON, faceIconUrl:EIKI_FACE_ICON, atkMotion:'eikiSakuraCombo', trait:"桜花連舞", traitDesc:"勇者モンにすると：攻撃後、与ダメ10%の連撃を2回。自身の固有技使用時は、さらに与ダメ30%の連撃を1回追加。", baseHp:400, baseGuts:135, baseAtk:165, baseDef:20, plusStats:{hp:150,atk:50,def:20,guts:45}, distAptitude:['A','A','C','C'], unique:{name:"華影緋閃",icon:EIKI_ICON,monId:"Eiki",baseMult:2.8,baseGuts:56,evoLevel:0,names:["華影緋閃","氷花一閃","桜月斬華","緋雪乱刃","花氷双牙","千華氷嵐","緋桜六華閃","絶影桜華乱舞","絶華緋閃・零桜"],effectDesc:"緋桜連華：与えたダメージの15%で、もう2撃。さらに、連撃のダメージ+3%・攻撃力+3%(次のターンから、バトルの終わりまで。使うたびに重なる)"}},
  // 剣士モッチー(モッチー×？？？のレア)。2026年9月に正式実装。
  // ★2026-09-25 ユーザー指示で ちから185→135 / 丈夫さ25→75 に調整した(ライフ・ガッツはそのまま)。
  //   タクティクスのEX「ソード・コンバージョン」(片手剣・片手盾・二刀流)を入れたのに合わせたもの。
  //   種の基礎値なので、ほかのモードと、すでに持っている剣士モッチー(個体差は差分で持っている)にも効く
  // 「高火力・低耐久・近接向けの攻撃特化型」。基礎総合力はエイキ付近で、エイキより攻撃へ寄せてある。
  // 勇者特性「黒の剣士」(2026-09-25 に「二刀流」から改名。タクティクスのEXのスタイル「二刀流」と別物)と
  // 固有効果「ソードスキル」の実体は次の3か所。
  //   ・カード枚数+1 … 60-app.jsx の heroCardBonus(HERO_CARD_BONUS_MONSTER_IDS)。ハムと同じ共通ルールを通る
  //   ・通常攻撃の50%+50%、自身の固有技での10%連撃×3、ソードスキルの20%連撃×2、
  //     連撃パワーで増える永久10%連撃 … 22-enemy-and-bond-entries.jsx の buildAttackHits(ヒット列の正本)
  //   ・連撃ダメージ+3%・連撃パワー・永久追加連撃の積み上げ … 60-app.jsx の固有技効果ブロック
  // 連撃はどれも「分割前の基準ダメージ」基準で、直前のヒットからは計算しない。
  KenshiMocchi: { id:'KenshiMocchi', name:"剣士モッチー", emoji:"🗡️", imgUrl:KENSHI_MOCCHI_IMG, iconUrl:KENSHI_MOCCHI_ICON, faceIconUrl:KENSHI_MOCCHI_FACE_ICON, atkMotion:'kenshiTwinBlade', trait:"黒の剣士", traitDesc:"勇者モンにすると：使えるカード+1枚。通常攻撃のダメージが50%になる代わりに、与ダメージ50%の連撃を行う。自身の固有技使用時は、与ダメージ10%の連撃を3回追加。", baseHp:350, baseGuts:130, baseAtk:135, baseDef:75, plusStats:{hp:200,atk:55,def:20,guts:25}, distAptitude:['A','A','C','D'], unique:{name:"ソニック・リープ",icon:KENSHI_MOCCHI_ICON,monId:"KenshiMocchi",baseMult:2.4,baseGuts:48,evoLevel:0,names:["ソニック・リープ","ホリゾンタル・スクエア","ヴォーパル・ストライク","デュアル・サーキュラー","ブラック・テンペスト","ブラック・チェイン","ナイトメア・レイド","ジ・エクリプス","スターバースト・ストリーム"],effectDesc:"ソードスキル：与えたダメージの20%で、もう2撃。さらに、連撃のダメージ+3%・連撃パワー+1(次のターンから、バトルの終わりまで。使うたびに重なる)。連撃パワーが3たまるごとに、与えたダメージの10%の連撃が1回ふえる(上限なし)"}},
  Mitarashi: { id:'Mitarashi', name:"ミタラシ", emoji:"🐉", imgUrl:MITARASHI_IMG, iconUrl:MITARASHI_ICON, faceIconUrl:MITARASHI_FACE_ICON, atkMotion:'default', trait:"もち肌", traitDesc:"勇者モンにすると：被ダメージ20%軽減", baseHp:680, baseGuts:120, baseAtk:150, baseDef:115, plusStats:{hp:250,atk:30,def:30,guts:10}, distAptitude:['D','D','B','B'], unique:{name:"モッチ砲",icon:MITARASHI_ICON,monId:"Mitarashi",baseMult:2.2,baseGuts:44,evoLevel:0,names:["モッチ砲","大モッチ砲","超モッチ砲","超モッチ砲2","超モッチ砲3","超炎モッチ砲ゴッド","超蒼炎モッチ砲","身勝手のモッチ砲 兆","身勝手のモッチ砲 極"],effectDesc:"攻防一体：このWAVEのあいだ、敵が受けるダメージが10%ふえる(すぐ効く)。さらに、味方が受けるダメージが3%へる(次のターンから、バトルの終わりまで)"}},
  Ark:    { id:'Ark',    name:"アーク", emoji:"🦊", imgUrl:ARK_IMG, iconUrl:ARK_ICON, faceIconUrl:ARK_FACE_ICON, atkMotion:'arkHolyRain', trait:"中二病", traitDesc:"勇者モンにすると：敵の攻撃を2回まで被ダメージ50%カット(WAVE毎に回数リセット)＆固有技使用時、消費ガッツ10%増・ダメージ倍率+0.1(永続/重複可/次のターンから)", baseHp:440, baseGuts:120, baseAtk:130, baseDef:90, plusStats:{hp:210,atk:50,def:30,guts:30}, distAptitude:['E','B','C','B'], unique:{name:"祈れ輪廻の環よ",icon:ARK_ICON,monId:"Ark",baseMult:2.8,baseGuts:56,evoLevel:0,names:["祈れ輪廻の環よ","裁きの光よ下れ","今こそ真なる目醒め","聖夜の鐘を鳴響け","熾天の剣よ降り立て","聖光よ奇跡を灯せ","終焉に救いを与えよ","天の慈悲を示されよ","永劫の贖いを全うせよ"],effectDesc:"贖罪：与えたダメージの20%で追い打ち。次のターンは、カードに要るガッツが15%ふえるかわりに、受けるダメージが1回だけ半分になる"}},
  ...(typeof FLORIEL_OPEN !== 'undefined' && FLORIEL_OPEN ? {
  Floriel:    { id:'Floriel',    name:"フロリエル", emoji:"❄️", imgUrl:FLORIEL_BASE_IMG, iconUrl:FLORIEL_ICON, faceIconUrl:FLORIEL_BASE_FACE_ICON, formAfterImgUrl:FLORIEL_IMG, formAfterFaceIconUrl:FLORIEL_FACE_ICON, atkMotion:'arkHolyRain', trait:"花開く意志", traitDesc:"勇者モンにすると：毎WAVE、花1輪で開始。フロリエルがガードしたターンの終わりに1輪咲く（最大3輪）。花の数だけ味方全員を支援：ターンの終わりにガッツを最大の5/10/15%回復・会心率×1.1/1.2/1.3。タクティクスのEXで使った花1輪につき、3ターン自身のちからが10%上がる。", baseHp:420, baseGuts:140, baseAtk:130, baseDef:85, plusStats:{hp:210,atk:50,def:30,guts:30}, distAptitude:['D','A','A','B'], unique:{name:"戴け凍て星の花冠",icon:FLORIEL_ICON,monId:"Floriel",baseMult:2.8,baseGuts:56,evoLevel:0,names:["戴け凍て星の花冠","銀百合よ夜天を貫け","目醒めよ氷棺の花","聖夜の花鐘よ雪天に鳴れ","蒼き翼よ吹雪を纏え","雪原の花よ奇跡を灯せ","終わらぬ冬よ万花に還れ","花束よ誓いの剣と成れ","幽幻なる氷華の大輪"],effectDesc:"贖罪：与えたダメージの20%で追い打ち。次のターンは、カードに要るガッツが15%ふえるかわりに、受けるダメージが1回だけ半分になる"}},
  } : {}),
  Iblis:  { id:'Iblis',  name:"イブリース", emoji:"🐏", imgUrl:IBLIS_IMG, iconUrl:IBLIS_ICON, faceIconUrl:IBLIS_FACE_ICON, atkMotion:'arkHolyRain', trait:"中二病", traitDesc:"勇者モンにすると：敵の攻撃を2回まで被ダメージ50%カット(WAVE毎に回数リセット)＆固有技使用時、消費ガッツ10%増・ダメージ倍率+0.1(永続/重複可/次のターンから)", baseHp:360, baseGuts:125, baseAtk:145, baseDef:75, plusStats:{hp:180,atk:60,def:25,guts:35}, distAptitude:['D','B','E','B'], unique:{name:"祈れ輪廻の環よ",icon:IBLIS_ICON,monId:"Iblis",baseMult:2.8,baseGuts:56,evoLevel:0,names:["祈れ輪廻の環よ","裁きの光よ下れ","今こそ真なる目醒め","聖夜の鐘を鳴響け","熾天の剣よ降り立て","聖光よ奇跡を灯せ","終焉に救いを与えよ","天の慈悲を示されよ","永劫の贖いを全うせよ"],effectDesc:"贖罪：与えたダメージの20%で追い打ち。次のターンは、カードに要るガッツが15%ふえるかわりに、受けるダメージが1回だけ半分になる"}},
  Snegurochka: { id:'Snegurochka', name:"スネグーラチカ", emoji:"❄️", imgUrl:SNEGUROCHKA_IMG, iconUrl:SNEGUROCHKA_ICON, faceIconUrl:SNEGUROCHKA_FACE_ICON, atkMotion:'waterBurst', trait:"氷海の支配者", traitDesc:"勇者モンにすると：絶氷の楔発動中かつ敵と同じ距離の場合、自動ガッツ回復率+50%（上限100%）", baseHp:400, baseGuts:150, baseAtk:135, baseDef:80, plusStats:{hp:150,atk:40,def:10,guts:40}, distAptitude:['D','E','B','A'], unique:{name:"アイスアロー",icon:SNEGUROCHKA_ICON,monId:"Snegurochka",baseMult:2.2,baseGuts:44,evoLevel:0,names:["アイスアロー","ダブルバレッド","アイスコフィン","プレゼントキッス","クリスタルアロー","アクアブラスト","ホワイトエレジー","アクアドーム","メリークリスマス"],effectDesc:"絶氷の楔：次のターンから5ターン、敵は距離を動けず、敵の与えるダメージが30%へる(距離撃で動かすことはできる)。使うたびに、要るガッツが3%へる(次のターンから、バトルの終わりまで。重なる)"}},
  // スネグーラチカと同系統の人魚。専用モーション・勇者特性・固有効果はすべて同じ実装を共有する
  Undine: { id:'Undine', name:"ウンディーネ", emoji:"💧", imgUrl:UNDINE_IMG, iconUrl:UNDINE_ICON, faceIconUrl:UNDINE_FACE_ICON, atkMotion:'waterBurst', trait:"氷海の支配者", traitDesc:"勇者モンにすると：絶氷の楔発動中かつ敵と同じ距離の場合、自動ガッツ回復率+50%（上限100%）", baseHp:350, baseGuts:170, baseAtk:160, baseDef:50, plusStats:{hp:100,atk:45,def:0,guts:60}, distAptitude:['G','D','C','C'], unique:{name:"アイスアロー",icon:UNDINE_ICON,monId:"Undine",baseMult:2.2,baseGuts:44,evoLevel:0,names:["アイスアロー","ダブルバレッド","アイスコフィン","アクアキッス","クリスタルアロー","アクアブラスト","ホワイトエレジー","アクアドーム","オーシャンノヴァ"],effectDesc:"絶氷の楔：次のターンから5ターン、敵は距離を動けず、敵の与えるダメージが30%へる(距離撃で動かすことはできる)。使うたびに、要るガッツが3%へる(次のターンから、バトルの終わりまで。重なる)"}},
  Yaobikuni: { id:'Yaobikuni', name:"ヤオビクニ", emoji:"🍃", imgUrl:YAOBIKUNI_IMG, iconUrl:YAOBIKUNI_ICON, faceIconUrl:YAOBIKUNI_FACE_ICON, atkMotion:'waterBurst', trait:"氷海の支配者", traitDesc:"勇者モンにすると：絶氷の楔発動中かつ敵と同じ距離の場合、自動ガッツ回復率+50%（上限100%）", baseHp:450, baseGuts:125, baseAtk:125, baseDef:105, plusStats:{hp:150,atk:30,def:30,guts:30}, distAptitude:['D','B','E','C'], unique:{name:"アイスアロー",icon:YAOBIKUNI_ICON,monId:"Yaobikuni",baseMult:2.2,baseGuts:44,evoLevel:0,names:["アイスアロー","ダブルバレッド","アイスコフィン","アクアキッス","クリスタルアロー","アクアブラスト","ホワイトエレジー","アクアドーム","オーシャンノヴァ"],effectDesc:"絶氷の楔：次のターンから5ターン、敵は距離を動けず、敵の与えるダメージが30%へる(距離撃で動かすことはできる)。使うたびに、要るガッツが3%へる(次のターンから、バトルの終わりまで。重なる)"}},
  // ユグドラシル種(2026-09-29 正式実装)。数値・特性・固有技・EXはユーザーと決めた値(docs/spec/YGGDRASIL_SKILLS.md)。
  // どちらもライフ・丈夫さ型で、ユグドラシルのほうが丈夫さ寄り、メルホイップのほうが少し攻撃寄り。
  // 固有技は消費64(×3.2)の重い一撃。勇者特性「生命の源」と固有技の効果「大樹の加護」は2体で同じ。
  // 技は技の名前ごとに別の動き(23-rpg-debug.jsx の SKILL_ATTACK_THEMES)なので atkMotion は 'default'
  Yggdrasil: { id:'Yggdrasil', name:"ユグドラシル", emoji:"🌳", imgUrl:YGGDRASIL_IMG, iconUrl:YGGDRASIL_ICON, faceIconUrl:YGGDRASIL_FACE_ICON, atkMotion:'default', trait:"生命の源", traitDesc:"勇者モンにすると：1〜5ターン目は被ダメージ30%軽減。6ターン目以降、3ターン毎にガッツ30%回復(ターン数はWAVE毎にリセット)", baseHp:800, baseGuts:115, baseAtk:100, baseDef:180, plusStats:{hp:380,atk:10,def:80,guts:5}, distAptitude:['B','D','E','A'], unique:{name:"スターボム",icon:YGGDRASIL_ICON,monId:"Yggdrasil",baseMult:3.2,baseGuts:64,evoLevel:0,names:["スターボム","ワンダーブレイズ","メニーウィング","メテオストーム","パピヨンバースト","ヘビーレイン","エターナルアーク","オーロラハック","コスモフルーツ"],effectDesc:"大樹の加護：ガッツを上限の20%ぶん回復し、受けるダメージが30%へる(このターンから2ターン)"}},
  MelWhip:   { id:'MelWhip', name:"メルホイップ", emoji:"🍰", imgUrl:MEL_WHIP_IMG, iconUrl:MEL_WHIP_ICON, faceIconUrl:MEL_WHIP_FACE_ICON, atkMotion:'default', trait:"生命の源", traitDesc:"勇者モンにすると：1〜5ターン目は被ダメージ30%軽減。6ターン目以降、3ターン毎にガッツ30%回復(ターン数はWAVE毎にリセット)", baseHp:780, baseGuts:120, baseAtk:130, baseDef:150, plusStats:{hp:350,atk:30,def:50,guts:10}, distAptitude:['E','C','A','B'], unique:{name:"スターボム",icon:MEL_WHIP_ICON,monId:"MelWhip",baseMult:3.2,baseGuts:64,evoLevel:0,names:["スターボム","ワンダーブレイズ","ライスシャワー","メテオストーム","パピヨンバースト","ヘビーレイン","エターナルアーク","オーロラハック","コスモフルーツ"],effectDesc:"大樹の加護：ガッツを上限の20%ぶん回復し、受けるダメージが30%へる(このターンから2ターン)"}},
  // メロディー・クロミー(2026-10-08 正式実装)。どちらもユグドラシル×？？？のレア。数値はユーザーと決めた値(docs/spec/MELODY_KUROMY_SKILLS.md)。
  // メロディーはライフ・丈夫さ型の支援役、クロミーはユグドラシル種でいちばん攻撃寄り。
  // 固有技はユグドラシル種と同じ×3.2・消費64。9段階の名前と効果は2体専用(2026-10-08 ユーザーと決め直した。元ネタの要素を入れた短い名前)。
  // 勇者特性はスタックを貯める形(クッキー / 黒音符)。決めごとは 22-enemy-and-bond-entries.jsx の SWEET_STACK_TRAITS
  // collab:'sanrio' は内部の印(画面には出さない)。判定は 22-enemy-and-bond-entries.jsx の isSanrioCollabSkill
  Melody:    { id:'Melody', collab:'sanrio', name:"メロディー", emoji:"🐘", imgUrl:MELODY_IMG, iconUrl:MELODY_ICON, faceIconUrl:MELODY_FACE_ICON, atkMotion:'default', trait:"メロディの手作りクッキー", traitDesc:"勇者モンにすると：メロディーがカードを使うたびにクッキー+1(最大10・ランのあいだ持ち越す)。2個から味方の毎ターンのライフ回復+5%、4個からガッツ回復+5%、7個から被ダメージ15%軽減、10個で与ダメージ+15%", baseHp:760, baseGuts:135, baseAtk:105, baseDef:160, plusStats:{hp:360,atk:15,def:60,guts:25}, distAptitude:['C','B','A','D'], unique:{name:"メロメロハート",icon:MELODY_ICON,monId:"Melody",baseMult:3.2,baseGuts:64,evoLevel:0,names:["メロメロハート","ピアノワルツ","リボンウィング","パウンドメテオ","ピンクバースト","キャンディレイン","マリーランドアーチ","メロディタクト","スウィートパレード"],effectDesc:"ピンク音符の加護：受けるダメージが25%へる(このターンから2ターン)。さらに、ライフを上限の15%・ガッツを上限の20%ぶん回復する。メロディー本人ならクッキーをさらに+1"}},
  Kuromy:    { id:'Kuromy', collab:'sanrio', name:"クロミー", emoji:"😈", imgUrl:KUROMY_IMG, iconUrl:KUROMY_ICON, faceIconUrl:KUROMY_FACE_ICON, atkMotion:'default', trait:"クロミノート", traitDesc:"勇者モンにすると：クロミーの攻撃が当たるたびに黒音符+1(固有技は+2・最大10・ランのあいだ持ち越す)。1個ごとにクロミーの与ダメージ+3%、5個から会心率+10%、10個でクロミーの攻撃に15%の連撃", baseHp:680, baseGuts:125, baseAtk:175, baseDef:110, plusStats:{hp:320,atk:45,def:30,guts:15}, distAptitude:['C','A','B','D'], unique:{name:"ドクロボム",icon:KUROMY_ICON,monId:"Kuromy",baseMult:3.2,baseGuts:64,evoLevel:0,names:["ドクロボム","クロミーズ5突撃","夢くいウィング","恨み帳メテオ","黒音符バースト","らっきょう大雨","ナイトメアアーク","ダークオーロラ","悪夢フィナーレ"],effectDesc:"メロディ・ボゥの旋律：受けるダメージが15%へる(このターンから2ターン)。さらに、ガッツを上限の20%ぶん回復する。使うたびに、使ったモンスターの与えるダメージ+5%(バトル中ずっと・重なる)"}},
  // ゴースト種(2026-10-05 正式実装)。数値・特性・固有技・EXはユーザーと決めた値(docs/spec/GHOST_SKILLS.md)。
  // 新しい血統ゴースト。ゴーストは純血、スプーキーはゴースト×？？？のレア。2体とも打たれ弱い魔法寄りで、ガッツ多め。
  // 勇者特性「トリックスタート」は2体で同じ。固有技の効果だけ違う(ゴースト=運命のコイン / スプーキー=運命の輪)。
  // 固有技の倍率はコイン・輪の上乗せを入れて決めた(ゴースト2.0倍・スプーキー2.4倍。消費は倍率×20)
  Ghost:     { id:'Ghost', name:"ゴースト", emoji:"👻", imgUrl:GHOST_IMG, iconUrl:GHOST_ICON, faceIconUrl:GHOST_FACE_ICON, atkMotion:'default', trait:"トリックスタート", traitDesc:"勇者モンにすると：WAVEの1ターン目から3ターン毎に、ちから+20%・丈夫さ+20%・毎ターンライフ5%回復をそれぞれ50%で付与(重複あり・そのWAVEのあいだ)。攻撃が当たると、その技の消費ガッツの半分を回復", baseHp:450, baseGuts:150, baseAtk:130, baseDef:50, plusStats:{hp:150,atk:35,def:10,guts:45}, distAptitude:['C','C','A','C'], unique:{name:"連続カード",icon:GHOST_ICON,monId:"Ghost",baseMult:2.0,baseGuts:40,evoLevel:0,names:["連続カード","ドクロビーム","大きなおとしもの","びっくりドクロ","スリーセブン","Woフォーチュン","RSF","運命のコイン","グランドイリュージョン"],effectDesc:"運命のコイン：コインを投げ、表ならダメージ4倍＆このモンスターの連撃+10%、裏ならダメージ0.5倍＆固有技の消費ガッツ+20%(連撃と消費ガッツの増減はバトル中ずっと残り、重なる)"}},
  Spooky:    { id:'Spooky', name:"スプーキー", emoji:"🎃", imgUrl:SPOOKY_IMG, iconUrl:SPOOKY_ICON, faceIconUrl:SPOOKY_FACE_ICON, atkMotion:'default', trait:"トリックスタート", traitDesc:"勇者モンにすると：WAVEの1ターン目から3ターン毎に、ちから+20%・丈夫さ+20%・毎ターンライフ5%回復をそれぞれ50%で付与(重複あり・そのWAVEのあいだ)。攻撃が当たると、その技の消費ガッツの半分を回復", baseHp:510, baseGuts:160, baseAtk:150, baseDef:55, plusStats:{hp:160,atk:40,def:5,guts:50}, distAptitude:['B','D','B','A'], unique:{name:"連続カード",icon:SPOOKY_ICON,monId:"Spooky",baseMult:2.4,baseGuts:48,evoLevel:0,names:["連続カード","ドクロビーム","大きなおとしもの","びっくりドクロ","スリーセブン","Woフォーチュン","RSF","運命のコイン","グランドイリュージョン"],effectDesc:"運命の輪：当てると6つから1つがランダムで出る。敵の与ダメージ−30%(2ターン)／敵の被ダメージ+30%(2ターン)／ダメージ3倍／ダメージ2倍／このモンスターの連撃+10%(バトル中ずっと・重なる)／このモンスターのちから+15%(バトル中ずっと・重なる)"}},
  // イルミネ種(2026-10-23 正式実装・きゅうこの加入のお話と同時)。名前と血統は社長指定(イルミネ×イルミネ / イルミネ×ニャー)。
  // 能力値・供モン加算・間合い・勇者特性・固有技は 2026-10-22 の社長の決定(能力値はザンをもとに)。
  // 勇者特性「影潜」の楔(くさび)と、固有技の楔の数で強くなる効果は 60-app.jsx の ILLUMINE_KUSABI_* が作る
  Illumine: { id:'Illumine', name:"イルミネ", emoji:"🌌", imgUrl:ILLUMINE_IMG, iconUrl:ILLUMINE_ICON,
    faceIconUrl:ILLUMINE_FACE_ICON, atkMotion:'default',
    trait:"影潜", traitDesc:"勇者モンにすると：攻撃するたびに相手に楔を1つ付ける(最大6)。楔1つごとに、与ダメージ15%の連撃が1回出て、回避率+15%(回避・反射・吸収が出る確率は、合わせて75%まで)。自分が回避すると楔は0に戻る",
    baseHp:330, baseGuts:120, baseAtk:130, baseDef:50, plusStats:{hp:110,atk:40,def:10,guts:40}, distAptitude:['B','C','A','E'],
    unique:{ name:"エーテルアイス", icon:ILLUMINE_ICON, monId:"Illumine", baseMult:2.3, baseGuts:46, evoLevel:0,
      names:["エーテルアイス","アルカナフレア","アルスマグナ","ノクターン","ミラージュクロウ","クリムゾンノヴァ","ムーンライトヴェール","ルミナスオーロラ","レクイエムエンド"],
      effectDesc:"セレーネチェイサー：与えたダメージの5%で連撃。さらに、連撃のダメージ+1%(次のターンから、バトルの終わりまで。使うたびに重なる)。どちらも(楔の数+1)倍" } },
  Dreamy: { id:'Dreamy', name:"ドリーミィ", emoji:"🧸", imgUrl:DREAMY_IMG, iconUrl:DREAMY_ICON,
    faceIconUrl:DREAMY_FACE_ICON, atkMotion:'default',
    trait:"影潜", traitDesc:"勇者モンにすると：攻撃するたびに相手に楔を1つ付ける(最大6)。楔1つごとに、与ダメージ15%の連撃が1回出て、回避率+15%(回避・反射・吸収が出る確率は、合わせて75%まで)。自分が回避すると楔は0に戻る",
    baseHp:360, baseGuts:130, baseAtk:115, baseDef:60, plusStats:{hp:120,atk:35,def:15,guts:40}, distAptitude:['B','D','D','A'],
    unique:{ name:"おもちゃの爆弾", icon:DREAMY_ICON, monId:"Dreamy", baseMult:2.6, baseGuts:52, evoLevel:0,
      names:["おもちゃの爆弾","エーテルアイス","アルカナフレア","アルスマグナ","ララバイノクターン","ミラージュクロウ","クリムゾンノヴァ","スウィートドリーム","ドリーミィパレード"],
      effectDesc:"ドリームペイン：次のターンから3ターン、敵が受けるダメージ+40%。楔1つごとにさらに+40%(楔3つで+160%・6つで+280%)" } },
  // キュービ種(2026-10-27 正式実装・助手ソラシドの公開と同じ日)。能力値・技・特性・タイプ・EX・ビートの能力は社長の決定(2026-10-27)。
  // 勇者特性(九尾四相・天河の契り)・EX・固有技の効果「霊魂」は 22-enemy-and-bond-entries.jsx の KYUBI_* / ORIHIME_* / REIKON_* と 60-app.jsx がつなぐ。
  // 固有技の段の順は社長が決めた(「Aで9段目に炸裂、8段目天翔、7に煉獄」)。動きは 24-battle-fx.jsx の SKM_KYUBI が同じ順
  Kyubi: { id:'Kyubi', name:"キュービ", emoji:"🦊", imgUrl:KYUBI_IMG, iconUrl:KYUBI_IMG,
    faceIconUrl:KYUBI_FACE_ICON, atkMotion:'default',
    trait:"九尾四相", traitDesc:"勇者モンにすると：バトルが始まったときの距離で相が決まる。遠=強い連撃／中=攻撃のあと完全回避を1回(3ターンに1回・WAVEが変わると待ちは無くなる)／近=全ての技が連撃・与ダメ+15%・会心率+20%／零=カードを使うたび煉獄がたまり、連撃が強くなる",
    baseHp:420, baseGuts:150, baseAtk:160, baseDef:70, plusStats:{hp:120,atk:40,def:10,guts:45}, distAptitude:['B','D','B','B'],
    unique:{ name:"ゆうわく", icon:KYUBI_IMG, monId:"Kyubi", baseMult:2.4, baseGuts:48, evoLevel:0,
      names:["ゆうわく","なめろう","超狐火","神狐蒼火","八嵐天衝","陽炎","煉獄九尾陣","天河天翔","炸裂気泡陣"],
      effectDesc:"霊魂：次のターンから3ターン、カードの消費ガッツ−30%・味方全員の回避率+10%" } },
  Orihime: { id:'Orihime', name:"オリヒメ", emoji:"🎐", imgUrl:ORIHIME_IMG, iconUrl:ORIHIME_IMG,
    faceIconUrl:ORIHIME_FACE_ICON, atkMotion:'default',
    trait:"天河の契り", traitDesc:"勇者モンにすると：合流したモンスターから相方を1体選ぶ。同じターンに同じ種類の動きをすると逢瀬がたまり、相方との距離の差(1〜3)で与ダメ上昇・被ダメ軽減・ダメージの分け合いが開く",
    baseHp:440, baseGuts:140, baseAtk:145, baseDef:85, plusStats:{hp:140,atk:30,def:15,guts:40}, distAptitude:['B','A','D','A'],
    unique:{ name:"求愛", icon:ORIHIME_IMG, monId:"Orihime", baseMult:2.3, baseGuts:46, evoLevel:0,
      names:["求愛","織姫のくちづけ","超狐火・星","陽炎","神狐星火","八鈴天衝","炸裂気泡陣","煉獄九尾陣","天河天翔"],
      effectDesc:"霊魂：次のターンから3ターン、カードの消費ガッツ−30%・味方全員の回避率+10%" } },
};

// 初期から無料で使えるモンスターのid一覧(固定)。
// 今後ALL_PLAYER_MONSTERSに新規モンスターを追加しても、ここに含めない限り
// 自動では解放されず、ブリーダーマーケットで円盤石を購入して解放する対象になる。
const STARTER_MONSTER_IDS = ['Mocchi','Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro'];

// ===== 案の段階のモンスター(デバッグの「新モンスター確認」にだけ並ぶ) =====
// 2026-09-28・ユーザー指示「新モンスターの案が出た段階でデバッグには追加して、いま入れられるぶんは入れて。
// 確認しやすいように。そこで足りないのも確認して補完できるし、いまの現状も見れるから」。
// **ALL_PLAYER_MONSTERS には入れない**(図鑑・ロースター・マーケット・保存のどこにも出ない)。
// デバッグの確認画面(74-screen-monster-check-debug.jsx)だけが、本体の一覧のうしろへ足して並べる。
// 決まっていない項目(能力値・技・勇者特性・攻撃モーション)は書かない。画面で「未設定」と赤く出るので、
// 何が足りないかがそのまま一覧になる。正式に実装したら ALL_PLAYER_MONSTERS へ移し、ここからは消す。
//   draftLineage … 血統の案。本体の MONSTER_LINEAGE_MAP へ足すのは正式実装のとき(lineage-dex-check.js の決まり)
// ユグドラシルとメルホイップは 2026-09-29、ゴーストとスプーキーは 2026-10-05、メロディーとクロミーは 2026-10-08、イルミネとドリーミィは 2026-10-23、キュービとオリヒメは 2026-10-27 に正式実装したので ALL_PLAYER_MONSTERS へ移した。
//   draftUniqueNames … 固有技の9段階名(正式実装のとき unique.names へ移す)
const UPCOMING_MONSTER_DRAFTS = Object.freeze({
  // 新しい16種(2026-10-24・案の段階)。カードバトルの種族と同じ顔ぶれで、立ち絵はカードの対戦画面と共用(images/monsters/<種族名>.png)。
  // 名前・血統(16種とも純血)・図鑑の文は社長から。顔アイコンは社長が A〜D から選んだ案。能力値・技・勇者特性・タイプはまだ決まっていない
  Dino: Object.freeze({ id:'Dino', name:"ディノ", emoji:"🦖", imgUrl:MF_DINO_IMG, iconUrl:MF_DINO_IMG,
    faceIconUrl:MF_DINO_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dino', sub:'dino' }) }),
  Gali: Object.freeze({ id:'Gali', name:"ガリ", emoji:"☀️", imgUrl:MF_GALI_IMG, iconUrl:MF_GALI_IMG,
    faceIconUrl:MF_GALI_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'gali', sub:'gali' }) }),
  Naga: Object.freeze({ id:'Naga', name:"ナーガ", emoji:"🐍", imgUrl:MF_NAGA_IMG, iconUrl:MF_NAGA_IMG,
    faceIconUrl:MF_NAGA_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'naga', sub:'naga' }) }),
  Dragon: Object.freeze({ id:'Dragon', name:"ドラゴン", emoji:"🐉", imgUrl:MF_DRAGON_IMG, iconUrl:MF_DRAGON_IMG,
    faceIconUrl:MF_DRAGON_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dragon', sub:'dragon' }) }),
  Henger: Object.freeze({ id:'Henger', name:"ヘンガー", emoji:"🤖", imgUrl:MF_HENGER_IMG, iconUrl:MF_HENGER_IMG,
    faceIconUrl:MF_HENGER_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'henger', sub:'henger' }) }),
  Durahan: Object.freeze({ id:'Durahan', name:"デュラハン", emoji:"🛡️", imgUrl:MF_DURAHAN_IMG, iconUrl:MF_DURAHAN_IMG,
    faceIconUrl:MF_DURAHAN_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'durahan', sub:'durahan' }) }),
  Arrowhead: Object.freeze({ id:'Arrowhead', name:"アローヘッド", emoji:"🦞", imgUrl:MF_ARROWHEAD_IMG, iconUrl:MF_ARROWHEAD_IMG,
    faceIconUrl:MF_ARROWHEAD_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'arrowhead', sub:'arrowhead' }) }),
  Zilla: Object.freeze({ id:'Zilla', name:"グジラ", emoji:"🐳", imgUrl:MF_ZILLA_IMG, iconUrl:MF_ZILLA_IMG,
    faceIconUrl:MF_ZILLA_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'zilla', sub:'zilla' }) }),
  Phoenix: Object.freeze({ id:'Phoenix', name:"ヒノトリ", emoji:"🔥", imgUrl:MF_PHOENIX_IMG, iconUrl:MF_PHOENIX_IMG,
    faceIconUrl:MF_PHOENIX_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'phoenix', sub:'phoenix' }) }),
  Joker: Object.freeze({ id:'Joker', name:"ジョーカー", emoji:"🃏", imgUrl:MF_JOKER_IMG, iconUrl:MF_JOKER_IMG,
    faceIconUrl:MF_JOKER_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'joker', sub:'joker' }) }),
  Jell: Object.freeze({ id:'Jell', name:"ゲル", emoji:"💧", imgUrl:MF_JELL_IMG, iconUrl:MF_JELL_IMG,
    faceIconUrl:MF_JELL_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'gel', sub:'gel' }) }),
  Mew: Object.freeze({ id:'Mew', name:"ニャー", emoji:"🐱", imgUrl:MF_MEW_IMG, iconUrl:MF_MEW_IMG,
    faceIconUrl:MF_MEW_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'nya', sub:'nya' }) }),
  Metalner: Object.freeze({ id:'Metalner', name:"メタルナー", emoji:"🛸", imgUrl:MF_METALNER_IMG, iconUrl:MF_METALNER_IMG,
    faceIconUrl:MF_METALNER_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'metalner', sub:'metalner' }) }),
  Worm: Object.freeze({ id:'Worm', name:"ワーム", emoji:"🪱", imgUrl:MF_WORM_IMG, iconUrl:MF_WORM_IMG,
    faceIconUrl:MF_WORM_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'worm', sub:'worm' }) }),
  Centaur: Object.freeze({ id:'Centaur', name:"ケンタウロス", emoji:"🏹", imgUrl:MF_CENTAUR_IMG, iconUrl:MF_CENTAUR_IMG,
    faceIconUrl:MF_CENTAUR_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'centaur', sub:'centaur' }) }),
  Colorpandora: Object.freeze({ id:'Colorpandora', name:"コロペンドラ", emoji:"🟩", imgUrl:MF_COLORPANDORA_IMG, iconUrl:MF_COLORPANDORA_IMG,
    faceIconUrl:MF_COLORPANDORA_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'colorpandora', sub:'colorpandora' }) }),
  // 派生モンスター20体(2026-10-25・案の段階。ムーは敵のムーと分けるため id を MooHybrid にした)。立ち絵・顔アイコンはMFバトルカードの派生カードと共用(HYBRID_C0NN)。名前・血統・図鑑の文は社長から(本編の図鑑の写し)
  HamLiger: Object.freeze({ id:'HamLiger', name:"ハムライガー", emoji:"🦊", imgUrl:HYBRID_C010_IMG, iconUrl:HYBRID_C010_IMG,
    faceIconUrl:HYBRID_C010_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'tiger', sub:'ham' }) }),
  Melonbo: Object.freeze({ id:'Melonbo', name:"メロンボ", emoji:"🍈", imgUrl:HYBRID_C012_IMG, iconUrl:HYBRID_C012_IMG,
    faceIconUrl:HYBRID_C012_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'suezo', sub:'dino' }) }),
  LavenderKeel: Object.freeze({ id:'LavenderKeel', name:"ラベンダーキール", emoji:"🦇", imgUrl:HYBRID_C013_IMG, iconUrl:HYBRID_C013_IMG,
    faceIconUrl:HYBRID_C013_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'pixie', sub:'naga' }) }),
  VirgiaHapi: Object.freeze({ id:'VirgiaHapi', name:"ヴァージアハピ", emoji:"🐰", imgUrl:HYBRID_C015_IMG, iconUrl:HYBRID_C015_IMG,
    faceIconUrl:HYBRID_C015_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'ham', sub:'pixie' }) }),
  Angel: Object.freeze({ id:'Angel', name:"エンジェル", emoji:"👼", imgUrl:HYBRID_C016_IMG, iconUrl:HYBRID_C016_IMG,
    faceIconUrl:HYBRID_C016_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'pixie', sub:'gali' }) }),
  HitotsumeOuji: Object.freeze({ id:'HitotsumeOuji', name:"ヒトツメオウジ", emoji:"🌞", imgUrl:HYBRID_C017_IMG, iconUrl:HYBRID_C017_IMG,
    faceIconUrl:HYBRID_C017_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'gali', sub:'suezo' }) }),
  Tsunomaru: Object.freeze({ id:'Tsunomaru', name:"ツノマル", emoji:"🦄", imgUrl:HYBRID_C018_IMG, iconUrl:HYBRID_C018_IMG,
    faceIconUrl:HYBRID_C018_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'suezo', sub:'tiger' }) }),
  Bazula: Object.freeze({ id:'Bazula', name:"バズラ", emoji:"🐲", imgUrl:HYBRID_C019_IMG, iconUrl:HYBRID_C019_IMG,
    faceIconUrl:HYBRID_C019_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'naga', sub:'gali' }) }),
  NachtFalter: Object.freeze({ id:'NachtFalter', name:"ナハトファルター", emoji:"🦋", imgUrl:HYBRID_C033_IMG, iconUrl:HYBRID_C033_IMG,
    faceIconUrl:HYBRID_C033_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'pixie', sub:'worm' }) }),
  Katchusaur: Object.freeze({ id:'Katchusaur', name:"カッチュウサウル", emoji:"🦕", imgUrl:HYBRID_C034_IMG, iconUrl:HYBRID_C034_IMG,
    faceIconUrl:HYBRID_C034_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dino', sub:'worm' }) }),
  YoroiMocchi: Object.freeze({ id:'YoroiMocchi', name:"ヨロイモッチー", emoji:"🛡️", imgUrl:HYBRID_C035_IMG, iconUrl:HYBRID_C035_IMG,
    faceIconUrl:HYBRID_C035_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'mocchi', sub:'durahan' }) }),
  ParPurin: Object.freeze({ id:'ParPurin', name:"パー・プリン", emoji:"🟣", imgUrl:HYBRID_C036_IMG, iconUrl:HYBRID_C036_IMG,
    faceIconUrl:HYBRID_C036_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'gel', sub:'naga' }) }),
  DarkHenger: Object.freeze({ id:'DarkHenger', name:"ダークヘンガー", emoji:"🖤", imgUrl:HYBRID_C038_IMG, iconUrl:HYBRID_C038_IMG,
    faceIconUrl:HYBRID_C038_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'henger', sub:'monol' }) }),
  MamaNyaa: Object.freeze({ id:'MamaNyaa', name:"ママニャー", emoji:"😺", imgUrl:HYBRID_C039_IMG, iconUrl:HYBRID_C039_IMG,
    faceIconUrl:HYBRID_C039_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'nya', sub:'pixie' }) }),
  Hinekuresou: Object.freeze({ id:'Hinekuresou', name:"ヒネクレソウ", emoji:"🌼", imgUrl:HYBRID_C040_IMG, iconUrl:HYBRID_C040_IMG,
    faceIconUrl:HYBRID_C040_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'plant', sub:'suezo' }) }),
  Corone: Object.freeze({ id:'Corone', name:"コロネ", emoji:"🥐", imgUrl:HYBRID_C041_IMG, iconUrl:HYBRID_C041_IMG,
    faceIconUrl:HYBRID_C041_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'worm', sub:'ham' }) }),
  Jihad: Object.freeze({ id:'Jihad', name:"ジハード", emoji:"🪨", imgUrl:HYBRID_C042_IMG, iconUrl:HYBRID_C042_IMG,
    faceIconUrl:HYBRID_C042_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dragon', sub:'golem' }) }),
  Gentle: Object.freeze({ id:'Gentle', name:"ジェントル", emoji:"🎩", imgUrl:HYBRID_C020_IMG, iconUrl:HYBRID_C020_IMG,
    faceIconUrl:HYBRID_C020_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'mocchi', sub:'unknown' }) }),
  Vesuvios: Object.freeze({ id:'Vesuvios', name:"ベスビオス", emoji:"⚔️", imgUrl:HYBRID_C043_IMG, iconUrl:HYBRID_C043_IMG,
    faceIconUrl:HYBRID_C043_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'durahan', sub:'dragon' }) }),
  MooHybrid: Object.freeze({ id:'MooHybrid', name:"ムー", emoji:"🐉", imgUrl:HYBRID_C045_IMG, iconUrl:HYBRID_C045_IMG,
    faceIconUrl:HYBRID_C045_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dragon', sub:'unknown' }) }),
  // MFバトルカードの混血15体(2026-10-26・案の子)。名前は社長が決めたカードの名前、血統はカードのメイン/サブ。
  // 図鑑の文はまだ無い(図鑑では「？？？」)。立ち絵と顔アイコンはカードの対戦画面と共用
  Baron: Object.freeze({ id:'Baron', name:"バロン", emoji:"🦁", imgUrl:HYBRID_C051_IMG, iconUrl:HYBRID_C051_IMG,
    faceIconUrl:HYBRID_C051_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'tiger', sub:'gali' }) }),
  Aquarius: Object.freeze({ id:'Aquarius', name:"アクアリウス", emoji:"🌊", imgUrl:HYBRID_C052_IMG, iconUrl:HYBRID_C052_IMG,
    faceIconUrl:HYBRID_C052_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'gali', sub:'gel' }) }),
  Plumler: Object.freeze({ id:'Plumler', name:"プラムラー", emoji:"🌸", imgUrl:HYBRID_C053_IMG, iconUrl:HYBRID_C053_IMG,
    faceIconUrl:HYBRID_C053_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'suezo', sub:'plant' }) }),
  StrikeReaper: Object.freeze({ id:'StrikeReaper', name:"ストライクリパー", emoji:"⚔️", imgUrl:HYBRID_C054_IMG, iconUrl:HYBRID_C054_IMG,
    faceIconUrl:HYBRID_C054_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'naga', sub:'tiger' }) }),
  DarkHam: Object.freeze({ id:'DarkHam', name:"ダークハム", emoji:"🐰", imgUrl:HYBRID_C055_IMG, iconUrl:HYBRID_C055_IMG,
    faceIconUrl:HYBRID_C055_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'ham', sub:'monol' }) }),
  HellFat: Object.freeze({ id:'HellFat', name:"ヘルファット", emoji:"😈", imgUrl:HYBRID_C056_IMG, iconUrl:HYBRID_C056_IMG,
    faceIconUrl:HYBRID_C056_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'mocchi', sub:'joker' }) }),
  UrokoGel: Object.freeze({ id:'UrokoGel', name:"ウロコゲル", emoji:"💧", imgUrl:HYBRID_C057_IMG, iconUrl:HYBRID_C057_IMG,
    faceIconUrl:HYBRID_C057_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'gel', sub:'dino' }) }),
  WakakusaKenzai: Object.freeze({ id:'WakakusaKenzai', name:"ワカクサケンザイ", emoji:"🌿", imgUrl:HYBRID_C058_IMG, iconUrl:HYBRID_C058_IMG,
    faceIconUrl:HYBRID_C058_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'monol', sub:'plant' }) }),
  Garant: Object.freeze({ id:'Garant', name:"ガーラント", emoji:"🤖", imgUrl:HYBRID_C059_IMG, iconUrl:HYBRID_C059_IMG,
    faceIconUrl:HYBRID_C059_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'henger', sub:'dragon' }) }),
  MimiNyaa: Object.freeze({ id:'MimiNyaa', name:"ミミニャー", emoji:"🐱", imgUrl:HYBRID_C060_IMG, iconUrl:HYBRID_C060_IMG,
    faceIconUrl:HYBRID_C060_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'nya', sub:'ham' }) }),
  BenihimeSou: Object.freeze({ id:'BenihimeSou', name:"ベニヒメソウ", emoji:"🌺", imgUrl:HYBRID_C061_IMG, iconUrl:HYBRID_C061_IMG,
    faceIconUrl:HYBRID_C061_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'plant', sub:'pixie' }) }),
  MurasakiChu: Object.freeze({ id:'MurasakiChu', name:"ムラサキチュウ", emoji:"🐛", imgUrl:HYBRID_C062_IMG, iconUrl:HYBRID_C062_IMG,
    faceIconUrl:HYBRID_C062_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'worm', sub:'naga' }) }),
  ArmorDragon: Object.freeze({ id:'ArmorDragon', name:"アーマードラゴン", emoji:"🐉", imgUrl:HYBRID_C063_IMG, iconUrl:HYBRID_C063_IMG,
    faceIconUrl:HYBRID_C063_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dragon', sub:'durahan' }) }),
  Kermadix: Object.freeze({ id:'Kermadix', name:"ケルマディクス", emoji:"🛡️", imgUrl:HYBRID_C064_IMG, iconUrl:HYBRID_C064_IMG,
    faceIconUrl:HYBRID_C064_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'durahan', sub:'golem' }) }),
  Gigalon: Object.freeze({ id:'Gigalon', name:"ギガロン", emoji:"🐋", imgUrl:HYBRID_C065_IMG, iconUrl:HYBRID_C065_IMG,
    faceIconUrl:HYBRID_C065_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'zilla', sub:'gel' }) }),
  // 社長から立ち絵が届いた5体(2026-10-26)。顔アイコンは社長が A〜D から選んだもの
  BlueMountainHybrid: Object.freeze({ id:'BlueMountainHybrid', name:"ブルーマウンテン", emoji:"🏔️", imgUrl:HYBRID_C011_IMG, iconUrl:HYBRID_C011_IMG,
    faceIconUrl:HYBRID_C011_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'golem', sub:'tiger' }) }),
  MagnaBeetle: Object.freeze({ id:'MagnaBeetle', name:"マグナビートル", emoji:"🪨", imgUrl:HYBRID_C032_IMG, iconUrl:HYBRID_C032_IMG,
    faceIconUrl:HYBRID_C032_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'golem', sub:'worm' }) }),
  GinGiLiger: Object.freeze({ id:'GinGiLiger', name:"ギンギライガー", emoji:"🐺", imgUrl:HYBRID_C044_IMG, iconUrl:HYBRID_C044_IMG,
    faceIconUrl:HYBRID_C044_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'tiger', sub:'unknown' }) }),
  // 最初は立ち絵が無く「影で並べる」予定だった2体。同じ日に絵が届いた
  Ankylox: Object.freeze({ id:'Ankylox', name:"アンキロックス", emoji:"🦕", imgUrl:HYBRID_C014_IMG, iconUrl:HYBRID_C014_IMG,
    faceIconUrl:HYBRID_C014_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'dino', sub:'golem' }) }),
  Soborobent: Object.freeze({ id:'Soborobent', name:"ソボロベント", emoji:"📦", imgUrl:HYBRID_C037_IMG, iconUrl:HYBRID_C037_IMG,
    faceIconUrl:HYBRID_C037_FACE_ICON, draft:true, draftLineage:Object.freeze({ main:'monol', sub:'worm' }) }),
});

// ── ビートクエストの28体の、武器の技の動き。技の名前と能力は 39-beat-quest-arm-all.jsx・引くのは 39-beat-quest-bout.jsx の beatQuestArmMotion ──
// 直すのはこのファイルの1行だけで済む:
//   KEYS … なかまごとの、動きの記号。動きの中身は data/bout-moves/<なかま>.js(1つずつ作り込んだ振り付け)
//   表    … 「武器+系統 技ランク1〜4の記号」。「-」= 前から持っている技で、その名前の動きのまま
// 決まり(tools/mode/beat-quest-arm-all-check.js が見る): 敵へ当てる技は全部が動きを引ける / 1つの武器の4段に、同じ動きを2回使わない / 味方だけを助ける技(威力0)は書かない(技の場面が別)
//   選び方: 名前から何が起きるかを1つに決め、武器の種類(斬る・叩く・撃つ・からめる)と体つきに合う動きを当てる。段が上がるほど、大きい動きへ
const BEAT_QUEST_ARM_ALL_KEYS = Object.freeze({
  golem: 'p:でこぴん k:キック n:のびーるパンチ b:ビンタ j:地震 B:大ビンタ u:アッパー h:ハエたたき g:合掌 f:フライングプレス P:大でこぴん t:竜巻アタック H:大ハエタタキ K:大キック r:ぐるぐるアタック s:掌打',
  pixie: 'a:はり手 s:サンダー l:レイ k:ハイキック t:ライトニング M:メガレイ c:なげキッス h:ヒールレイド b:バン G:ギガレイ n:投げ飛ばし S:ギガサンダー B:ビッグバン T:ギガライトニング f:ファイトクラウド C:コズミックバン A:アストラルレイ',
  eiki: 'a:桜牙 b:花裂き c:桜風刃 d:花霞斬 e:桜月輪 f:桜嵐刃 g:千花連刃 h:桜閃爪 i:桜華絶閃爪 j:華影緋閃 k:氷花一閃 l:桜月斬華 m:緋雪乱刃 n:花氷双牙 o:千華氷嵐 p:緋桜六華閃 q:絶影桜華乱舞 r:絶華緋閃・零桜',
  monol: 'a:たおれこみ b:体当たり c:おんば d:針ぶっさし e:ひっかき f:わらわら g:トリオビームX h:トリオビームY i:大たおれこみ j:超おんば k:超針ぶっさし l:トリオビームZ m:ドリルアタック n:トリオビーム∞ o:オーロラゲート p:クリムゾンブレイク',
  kenshi: 'e:エッジもんた l:もちき・リープ g:ガッチョスラント a:エアリアルもっちゃん s:ソニック・リープ c:ガッチャー・クロス p:もっさんスピン x:枝垂れクロス b:バーストもっさま h:ホリゾンタル・スクエア v:ヴォーパル・ストライク d:デュアル・サーキュラー n:ブラック・チェイン t:ブラック・テンペスト m:ナイトメア・レイド j:ジ・エクリプス r:スターバースト・ストリーム k:黒桜吹雪',
  mocchi: 'm:もんた k:もちき g:ガッチョ r:ローリンモッチ p:ぺろりん c:ガッチャー h:もっちゃん R:超ローリンモッチ G:超ガッチョ s:もっさま S:もっさまん f:さくら吹雪 w:枝垂ざくら y:宵闇ざくら a:モッチ砲 b:大モッチ砲 d:超モッチ砲 1:素・縦振り 2:素・ぺったん 3:素・横なぎ 4:素・まわし打ち 6:素・突き',
  ham: 'w:ワン・ツー f:飛び蹴り o:おなら b:後ろ蹴り d:ドラゴンパンチ O:大砲屁 F:超飛び蹴り r:回し蹴り s:瞬撃 D:ドラゴンキック a:暗けい p:正拳 k:バックナックル K:超バックナックル',
  pandora: 'a:デュアルスラップ l:ルミナスレイ s:ナイトサンダー k:セラフキック r:アビスレイド h:ホーリーライトニング m:カオスメガレイ c:エクリプスキッス K:デュアルキッス b:デュアルバン y:セイクリッドレイ S:アビスサンダー t:ツインビッグバン d:ダークライトニング C:カオスコズミック x:アストラルクロスレイ n:エクリプスノヴァ D:ダイスキライライ p:ダブルはり手 R:アビスヒールレイド T:セラフ投げ飛ばし f:カオスファイトクラウド H:セラフハイキック B:ルミナスバン G:カオスビッグバン N:ノヴァコズミックバン',
  plant: 't:つっつき m:乱れ咲き d:デスブルーム r:根っこ R:連続根っこ s:種ガン S:種マシンガン h:ミツ l:葉っぱブレード T:連続つっつき f:花吹雪 b:フラワービーム e:蒼花爆散 c:コンビネーション p:捕食',
  zan: 's:シングルショット m:ミラージュシフト l:レッグアーク n:ソニックナイフ b:スタナーブリッツ d:ダブルサマー f:フォルターブリッツ t:メテオドライブ r:ライジングレイヴ a:アサルトレイド h:ダークホウスト x:アクシズバレット',
  ark: 'c:神剣よ断罪を下せ e:我が瞳の真理を見よ w:世界を揺らせ k:翔べ震律の刃よ v:白き誓い切なる願い p:神光よ汚れを祓え d:今こそ真なる目醒め g:導け神光の道標 j:裁きの光よ下れ t:蒼き荊よ咎を穿て r:祈れ輪廻の環よ s:熾天の剣よ降り立て f:灰よ還りて聖火となれ m:天の慈悲よ示されよ b:終焉に救いを与えよ h:聖光よ奇跡を灯せ y:黎明よ終焉を照らせ',
  floriel: 'b:花束よ誓いの剣と成れ w:終わらぬ冬よ万花に還れ y:雪原の花よ奇跡を灯せ a:蒼き翼よ吹雪を纏え k:聖夜の花鐘よ雪天に鳴れ g:銀百合よ夜天を貫け h:戴け凍て星の花冠 c:花弁よ蒼穹を舞え n:冬虹よ夜空に架かれ p:白華よ天を衝け l:花明かりよ地平を渡れ t:雪蕾よ静寂を砕け r:六花よ星を連れて降れ s:霜華よ我が刃となれ f:風花よ宵を斬り裂け m:雪芽よ闇に灯れ z:目醒めよ氷棺の花 o:幽幻なる氷華の大輪',
  undine: 'b:アイスブレード w:アクアウェイブ h:アクアウィップ s:スプラッシュ d:ダブルバレッド p:プレゼントキッス a:アイスアロー k:アクアキッス n:ドルフィンブロー c:アイスコフィン m:ブラッドミスト j:ジングルベル r:クリスタルレイン t:アクアブラスト W:ホワイトストーム A:クリスタルアロー L:アクアウォール C:メリークリスマス D:アクアドーム E:ホワイトエレジー',
  yggdrasil: 'z:頭突き s:空中脳天撃 m:月面水爆 r:大玉転がし p:ぴろぴろ舌 a:パピヨンバースト e:エターナルアーク b:スターボム g:グリーンライト w:ワンダーブレイズ n:メニーウィング i:メニーウィング・翠 h:ライスシャワー t:メテオストーム c:キャンディボム q:苺大噴 v:ヘビーレイン k:ケーキ入刀 o:オーロラハック f:コスモフルーツ l:シャドウレギオン',
  melody: 'z:ぞうさん頭突き m:ムーンサルトメロディー t:メロディタクト p:ピアノパラソル脳天撃 r:ぞうさんぴろぴろ鼻 o:マリーランド大玉転がし s:ぞうさんスタンプ d:パウンドメテオ w:リボンウィング l:メロディタクトライト c:メロディキャンディボム k:メロディ苺クッキー y:ドリームパワー h:メロメロハート v:ピアノワルツ b:ピンクバースト a:キャンディレイン e:マリーランドアーチ f:スウィートパレード n:音符シャワー',
  kuromy: "z:バク頭突き w:夢くいウィング f:悪夢フィナーレ m:恨み帳メテオ p:バク空中落下プレス l:ブラックノートライト e:バクパタパタ耳 y:巨大雪だるま転がし r:ナイトメアらっきょうボム d:ドクロボム s:ドクロ音符ショット k:ダークパワー c:クロミーズ5突撃 n:黒音符バースト o:らっきょう大雨 a:ナイトメアアーク u:ダークオーロラ t:バク突進ずつき g:KUROMI'S5アタック b:バコ・ベリースプラッシュ",
  illumine: 'p:プラズマ v:ヴェノムエッジ g:グレネード s:シールドバッシュ e:エーテルアイス m:モーニングスター t:ストレート a:アサシンクロウ f:アルカナフレア r:アサルトアロー l:アルスマグナ n:ノクターン d:ブレードダンス b:バスターソード c:クリムゾンノヴァ k:ミラージュクロウ q:レクイエムエンド o:おもちゃの爆弾',
  kyubi: 'd:提灯落とし f:神狐蒼火 n:煉獄九尾陣 c:ひっかき k:狐火 m:神域移動 h:ひのこ g:下駄蹴り t:提灯投げ y:ゆうわく s:超狐火 l:なめろう w:火炎車 a:陽炎 j:神光石火 e:九重神眼 v:天河天翔 r:八嵐天衝 b:炸裂気泡陣 q:求愛 x:超狐火・星',
  ghost: 's:ソウルビーム p:ピコピコハンマー h:ハトのおとしもの b:びっくり t:体当たり c:カード k:すてきステッキ r:連続カード d:ドクロビーム H:大きなおとしもの B:びっくりドクロ v:スリーセブン m:コンビネーション w:Woフォーチュン n:運命のコイン l:カード・クラブ g:グリンネーション f:大パンチ R:RSF',
});
// 素朴な動き(data/bout-moves/beat-quest-basic.js。社長 r1226-817・818: でかい物は技ランク4・5だけ)。どのなかまの表でも使える記号。「大技の動き」が低い技に当たっていた所を、これに替えた
//   ミタラシ(mocchi の行)だけは、モッチーと同じ切り分けた体で動くので、同じ記号で beat-quest-mocchi.js の「素・…」を引く
const BEAT_QUEST_ARM_ALL_BASIC = Object.freeze({ 1: '振りおろし', 2: '横なぎ', 3: '二度切り', 4: 'すくい上げ', 5: 'こつん', 6: '突き', 7: '二段突き', 8: '投げて拾う', 9: '投げ返り', 0: '鳴らす', '&': 'あおぐ', '%': '唱える', '#': 'ばち', '~': 'ぴしっ', '^': '射る', '@': 'ぽん' });
// 体つきで、歩き方を替える。書いていない種族は「足」(ぴょこぴょこ跳ねて進む)
const BEAT_QUEST_ARM_ALL_GAIT = Object.freeze({ 重: 'Golem Monol Yggdrasil MelWhip Melody Kuromy', 浮: 'Pandora Ark Iblis Floriel Undine Yaobikuni Snegurochka Ghost Spooky' });
const beatQuestArmAllBasic = (sp) => { const g = Object.keys(BEAT_QUEST_ARM_ALL_GAIT).find((k) => BEAT_QUEST_ARM_ALL_GAIT[k].split(' ').includes(sp)) || '足'; return Object.fromEntries(Object.entries(BEAT_QUEST_ARM_ALL_BASIC).map(([k, n]) => [k, `bq:素・${n}・${g}`])); };
const BEAT_QUEST_ARM_ALL_MOTION = Object.freeze({
  Golem: `hammer1 nk-j|hammer2 5fBH|gauntlet1 -u-B|axe1 j---|axe2 phs-|greatsword1 Phj-|greatsword2 B1ft|stick1 khrj|stick2 pbfH|spear1 6kt-|spear2 pu-s|spear3 67bj
chakram1 -8P-|chakram2 9pfH|chakram3 hkbf|scythe1 bnft|scythe2 pur-|cannon1 pnHP|knuckle1 Pb-j|katana1 hBKs|sword1 hkBH|whip1 nhrH
dagger1 p7nP|claw1 3bhg|bow1 npuf|staff1 hujt`,
  Pixie: `staff1 lMA-|staff2 abfA|tome1 s%A-|tome2 lsbC|bow1 l-AG|whip1 -tT-|whip2 asfB|dagger1 Ms-B|dagger2 alkn|spear1 k-GS|spear2 khMn|spear3 stTS|scythe1 aMBh|scythe2 k2AB
baton2 stTS|fan2 a2kh|chakram1 bcnA|chakram2 lMAC|chakram3 h-fC|mirror1 lMCn|axe1 kbTG|gauntlet1 a6bn|greatsword1 MaG-|hammer1 akBC|katana1 lbGT|sword1 lkAS
claw1 akfB|stick1 bclC`,
  Eiki: `katana1 d-bp|katana2 belr|fan1 d-fo|greatsword1 lbnr|greatsword2 lcio|sword1 j-hq|sword2 ecan|sword3 dfmp|spear1 eg-p|spear2 cajp|spear3 d7fp|bow1 cfm-|dagger1 dj-q|dagger2 decr
flute2 caqr|axe1 b1i-|axe2 aj-p|chakram1 --em|chakram2 bc-r|chakram3 -dfo|hammer1 hbli|scythe1 beai|whip1 hcen
claw1 ahm-|tome1 cden|staff1 bfjp`,
  Monol: `tome2 fcgp|hammer1 ba-p|hammer2 baoi|axe1 beom|axe2 a--p|greatsword1 ain-|greatsword2 a1mi|staff1 e-cl|staff2 dg-n|bell1 0--p|chakram1 9b-o|chakram2 b8kn|chakram3 aeok|baton2 c-oj
sword1 e3lo|sword2 bakp|sword3 b-mo|spear1 bido|spear2 d-k-|spear3 dekj|cannon1 ghim|katana1 aelo|scythe1 cfhn|whip1 afjk
dagger1 eabk|claw1 edmp|stick1 cbjo|bow1 dgkn`,
  KenshiMocchi: `sword1 l-es|sword2 epmd|sword3 l-xv|katana1 lshj|katana2 xg-c|greatsword1 cagr|greatsword2 epct|dagger1 lsn-|dagger2 lskm|spear1 l-av|spear2 exnc
spear3 e7hr|axe1 gc-j|axe2 -gbj|chakram1 xpt-|chakram2 x9m-|chakram3 leh-|bow1 ^-sk|gauntlet1 -geb|hammer1 eg-b|whip1 xlpn|scythe1 4skt
claw1 exht|tome1 escv|stick1 ehdr|staff1 lsgv`,
  Mitarashi: `axe1 hcS-|axe2 hgsd|hammer2 rh-R|hammer1 grGS|greatsword1 mcbd|greatsword2 k1sR|claw1 gh-G|claw2 gpcG|gauntlet2 mrad|spear1 gRad|spear2 hrbR|spear3 m-pd
stick1 mgsw|stick2 kfwR|sword1 p-cR|sword2 rhsG|sword3 mgcG|whip1 pky-|whip2 krpy|katana1 gmGd|katana2 ckRd|cannon1 f-d-|knuckle1 gc-G|scythe1 m3pR
dagger1 pmcw|chakram1 rgRy|bow1 habd|staff1 mhkb`,
  Ham: `gauntlet1 -kad|gauntlet2 pwka|claw1 w6d-|claw2 wksa|dagger1 w-bs|dagger2 wpfs|stick2 p#rw|chakram1 bk-K|chakram2 f-wr|chakram3 bpoa|axe1 kpd-|axe2 rfF-|hammer1 fp-K|hammer2 wkbD
spear1 bf-s|spear2 bfrD|spear3 r7sD|whip1 r--F|whip2 kbra|katana1 pwda|katana2 kpda|knuckle1 -psK|fan1 pbOd|flute1 5rk-|greatsword1 kprF|scythe1 b4OK|sword1 wkps
tome1 pwbD|bow1 ^pad|staff1 kbrK`,
  Mia: `bow1 -lGA|bell1 hs-A|baton2 akf-|spear1 k-MG|spear2 skbS|spear3 blMT|dagger1 -asA|dagger2 laMA|claw1 a-sh|claw2 clAB|sword1 -tT-|sword2 kaMC
sword3 alhn|chakram1 lcnC|chakram2 lsMA|chakram3 abfh|whip1 ats-|whip2 k~nA|axe1 a1-T|greatsword1 bhCS|hammer1 bsfT|katana1 lbGT|scythe1 akMB
tome1 albC|stick1 askt|staff1 2alG`,
  Pandora: `staff1 b-lx|staff2 -slN|bell1 0cp-|scythe1 arDG|scythe2 srSC|tome2 psn-|sword1 -a-d|sword2 krpT|sword3 lamC|bow1 S--x|whip1 ~rK-
whip2 acrC|greatsword1 kHBn|greatsword2 Hr-n|fan1 l--C|spear1 -hrD|spear2 a6lf|spear3 pbRD|mirror1 apsf|axe1 pHBT|hammer1 HRBG|katana1 lsmn
dagger1 alrm|chakram1 bysS|claw1 pkKH|stick1 ahbG`,
  Oboro: `fan2 h-se|whip1 rhd-|whip2 rRcd|bell1 s-fe|bell2 fhbm|staff1 sl-e|staff2 lhrd|flute2 l5df|baton1 shmb|baton2 sRm-|tome2 lhmb
bow1 s-lb|dagger1 tsd-|dagger2 tsTl|scythe1 Rld-|scythe2 lSrp|axe1 rRcd|greatsword1 2TRd|hammer1 -srd|katana1 ltf-|spear1 -tRd|sword1 b-cm
claw1 trsR`,
  Plant: `whip1 ~-rd|whip2 r2R-|staff1 hs-e|staff2 shbe|bell2 shSm|stick1 -rcR|stick2 tRfm|flute2 l0dR|baton2 s5f-|chakram1 9rRd|chakram2 l-sf|chakram3 rhfm
fan2 lhSf|spear1 ltr-|spear2 tsfm|spear3 rRTd|dagger1 -tem|dagger2 tlrp|axe1 l4Rd|greatsword1 bhp-|hammer1 sSp-|katana1 lbhe|scythe1 lhrp|sword1 t-cm
claw1 tlcR|tome1 lfmd|bow1 sTSe`,
  Zan: `katana1 lmnh|katana2 msnx|dagger1 fm-a|dagger2 smnh|chakram1 ln-h|chakram2 n-la|chakram3 m9l-|claw1 --dr|claw2 lfbh|scythe1 slhr|scythe2 msda|sword1 s-dt
sword2 lmbx|sword3 n-da|greatsword1 lnrt|greatsword2 dfnh|gauntlet1 -bra|axe1 dn-r|axe2 slnt|knuckle1 slf-|hammer1 ldrt|spear1 s7mt|whip1 blf-
tome1 snfh|stick1 lbrt|bow1 snlx|staff1 mbht`,
  Ark: `sword1 -gcs|sword2 vgcm|sword3 kcb-|greatsword1 cjsy|greatsword2 -epy|staff1 e-gj|staff2 pvem|baton2 0vgy|bell1 gp-j|bow1 ke-h|chakram1 pkt-
chakram2 pdkr|chakram3 vkrb|spear1 -wkh|spear2 ep-j|spear3 gp-y|axe1 wcjs|hammer1 cwdy|katana1 pcky|scythe1 kdrb|whip1 tpgr
dagger1 ckes|claw1 kgpw|stick1 dvjb`,
  Iblis: `scythe1 kecb|scythe2 kdfb|tome1 et-b|tome2 eprd|greatsword1 cwsy|greatsword2 kcry|staff1 e-td|staff2 %pjd|whip1 pk-r|whip2 tprb|bell1 pe-y
bell2 evdr|baton2 pkfs|dagger1 -ceb|dagger2 ptcb|hammer1 -ecy|hammer2 wcjd|mirror1 pe-h|axe1 cwsd|katana1 4kb-|spear1 -wkb|sword1 ckd-
chakram1 pktr|claw1 ecdb|stick1 cwjy|bow1 kesf`,
  Floriel: `staff1 m-lo|staff2 fsza|bell1 tr-w|sword1 -3fb|sword2 tlgp|sword3 m2gy|bow1 s-fr|flute2 0t-a|baton2 m0-h|fan2 l&m-|chakram1 rsw-
chakram2 s-th|chakram3 flaz|spear1 mgpb|spear2 mspg|spear3 sf-p|axe1 tgap|greatsword1 t1ab|hammer1 srtp|katana1 fmsb|scythe1 slzw|whip1 mfgz
dagger1 stfz|claw1 fmtr|stick1 mklc`,
  Snegurochka: `bow1 s-d-|staff1 bwE-|staff2 wb-W|flute2 r0Ec|spear1 d-ar|spear2 nbWA|spear3 hbmc|baton2 kpjC|fan2 -srW|tome2 bacr|chakram1 a-rW
chakram2 smEW|chakram3 n-LE|mirror1 w-bE|axe1 bnrc|greatsword1 braL|hammer1 rs-W|katana1 baEW|scythe1 ck-W|sword1 b-rE|whip1 hbmW
dagger1 badc|claw1 shcW|stick1 nwrC`,
  Undine: `staff1 wdD-|staff2 sdhD|whip1 w-kD|whip2 shtD|fan2 swhL|spear1 s-aA|spear2 d-n-|spear3 wkhA|flute2 kmED|bow1 s-r-
tome2 mhwD|bell1 kswL|mirror1 kwDE|axe1 bsnL|greatsword1 bw-t|hammer1 5s-L|katana1 h-LE|scythe1 kh-A|sword1 shdt
dagger1 bhcm|chakram1 sdwt|claw1 hsLn|stick1 pjrL`,
  Yaobikuni: `bell2 wkmD|spear1 h6t-|spear2 adnD|spear3 smhD|fan2 wkmE|flute2 whEL|katana1 h-nE|katana2 bwLD|dagger1 b-ar|dagger2 dbsr|staff1 wdD-
staff2 wrsD|bow1 d-r-|whip1 w-mt|whip2 wnmL|mirror1 kdDE|axe1 bwnL|greatsword1 ws-t|hammer1 1s-t|scythe1 hk-E|sword1 d-ht
chakram1 dstA|claw1 hkmc|stick1 jnwW`,
  Yggdrasil: `staff1 g-ne|staff2 pgve|hammer1 hs-t|hammer2 zrmq|dagger1 n-al|dagger2 b3zl|bell1 gzne|flute2 niav|tome1 g%oe|stick1 zbr-|stick2 sraf
axe1 zs-e|axe2 zs-l|fan1 b&nv|spear1 zsle|spear2 -6gt|spear3 prl-|greatsword1 smet|katana1 ngae|scythe1 2nv-|sword1 bni-|whip1 p~ol
chakram1 r8nt|claw1 p3qs|bow1 gibe`,
  MelWhip: `whip1 ~-hf|whip2 zpvr|staff1 g-ao|staff2 5%qf|fan2 nbwh|stick1 psh-|stick2 z#rf|chakram1 bs-k|chakram2 8hat|chakram3 znpr|dagger1 z3q-
dagger2 bzl-|spear1 -zst|spear2 p7wk|spear3 6hcm|cannon1 b@--|axe1 zs-t|greatsword1 zbek|hammer1 szht|katana1 bpwk|scythe1 p4qf|sword1 nswo
claw1 p4qf|tome1 whbk|bow1 i^vn`,
  Melody: `baton2 -0vf|bell1 -lkb|stick1 #zv-|stick2 v5ps|staff1 lvae|staff2 lnhd|fan2 hwvy|chakram1 vw-e|chakram2 wkof|chakram3 w9ey|spear1 zps-
spear2 zore|spear3 z-lm|dagger1 6h-a|dagger2 rly-|axe1 po-s|greatsword1 p1yf|hammer1 pzs-|katana1 r3bn|scythe1 wkay|sword1 2znm|whip1 w2et
claw1 zros|tome1 05vb|bow1 nlae`,
  Kuromy: `scythe1 zlf-|scythe2 e2fa|stick1 -znc|stick2 lctg|whip1 s-zu|whip2 etm-|hammer2 pz-m|hammer1 zd-p|dagger1 l-sm|dagger2 zdca|staff1 sru-|staff2 lesu
tome1 l5dm|tome2 ldna|claw1 z-t-|claw2 ezsg|baton1 -sdn|baton2 erng|cannon1 rdtk|axe1 zp-t|greatsword1 tzaf|katana1 lznk|spear1 lzrt|sword1 elcu
chakram1 sdau|bow1 s^bc`,
  Illumine: `sword1 vtd-|sword2 svdl|sword3 ertq|tome2 pgfl|staff1 pr-l|staff2 evc-|scythe1 vmqb|scythe2 v-an|fan2 svpe|dagger1 pe-k|dagger2 vta-
whip1 v-pn|whip2 t-ln|chakram1 gekd|chakram2 smvd|chakram3 peak|mirror1 psck|axe1 tsmb|greatsword1 stbq|hammer1 ms-b|katana1 vtab|spear1 st-q
claw1 avkn|stick1 spmb|bow1 rpel`,
  Dreamy: `claw1 tv-k|claw2 vakd|staff1 po-l|staff2 p-vn|bell1 pemn|baton1 pec-|fan2 gsmb|flute2 pvl-|stick1 m--c|stick2 podc|dagger1 rvpq
dagger2 svek|whip1 vspn|whip2 --gc|knuckle1 tamk|axe1 1omc|greatsword1 vtbq|hammer1 somb|katana1 pvcq|scythe1 vpnq|spear1 tvrk|sword1 evd-
chakram1 poel|bow1 va-q`,
  Kyubi: `fan2 l&-m|bell1 qyve|claw1 c-wj|claw2 ckwj|katana1 chr-|katana2 cmej|staff1 -h-n|staff2 khbr|flute1 yq-n|scythe1 hwnr|scythe2 cgsn|dagger1 h-sb
dagger2 ylm-|chakram1 kt-r|chakram2 9hrv|chakram3 gkbw|mirror1 %ym-|axe1 c-hj|greatsword1 cwsv|hammer1 dmge|spear1 kwv-|sword1 wkle|whip1 clwn
tome1 ckfe|stick1 gdwr|bow1 hsjv`,
  Orihime: `bow1 k-qv|flute2 y0er|fan2 ylqe|bell2 qwvj|staff1 kq-e|staff2 -%hv|baton2 yxm-|chakram1 t9-x|chakram2 kwxe|chakram3 lhnj|whip1 c2-v
whip2 ylbx|katana1 cqv-|katana2 cgmj|mirror1 %xqe|axe1 t-gv|greatsword1 wcjv|hammer1 t-md|scythe1 ckn-|spear1 chmj|sword1 clgr
dagger1 chjv|claw1 clqn|stick1 gdts`,
  Ghost: `scythe1 bcgw|scythe2 s4tB|hammer1 -p--|hammer2 p1nw|chakram1 l-rv|chakram2 kcng|chakram3 tbhB|staff1 sl-g|staff2 s-bB|baton2 stRd|dagger1 cl-m|dagger2 cblv|stick1 p-B-
stick2 kpnv|tome1 %snv|gauntlet1 s-f-|gauntlet2 thbm|cannon1 thdw|mirror1 btmg|axe1 pcf-|greatsword1 ckfH|katana1 kcgw|spear1 scbH|sword1 ckvw|whip1 rtlg
claw1 ctkv|bow1 chbB`,
  Spooky: `chakram1 crgw|chakram2 s-pB|chakram3 c8-w|tome1 5bng|scythe1 ctlw|scythe2 lbdB|staff1 sk-g|staff2 sktd|axe1 pcf-|axe2 f-pm|hammer1 p1f-|hammer2 ptHf
dagger1 sprg|dagger2 bltg|bell1 0sw-|gauntlet1 t---|gauntlet2 tfmB|cannon1 s@nd|greatsword1 plmH|katana1 stcd|spear1 b-tH|sword1 -3km|whip1 clbg
claw1 tbfm|stick1 pcnH|bow1 shdw`,
});
// 種族 → { 技の名前: 動きの名前 }。はじめて引く時に1度だけ作る
const BEAT_QUEST_ARM_ALL_MOTION_OF = {};
const beatQuestArmAllMotion = (sp, name) => {
  if (!Object.hasOwn(BEAT_QUEST_ARM_ALL_MOTION, sp) || !Object.hasOwn(BEAT_QUEST_ARM_TRIAL, sp)) return '';
  const M = BEAT_QUEST_ARM_ALL_MOTION_OF[sp] || (BEAT_QUEST_ARM_ALL_MOTION_OF[sp] = (() => {
    const K = { ...beatQuestArmAllBasic(sp), ...Object.fromEntries(BEAT_QUEST_ARM_ALL_KEYS[MSX_FX_FAMILY[sp]].split(' ').map((x) => [x[0], x.slice(2)])) }, out = new Map();
    for (const l of BEAT_QUEST_ARM_ALL_MOTION[sp].trim().split(/[|\n]/)) { const [key, c] = l.split(' '), S = BEAT_QUEST_ARM_TRIAL[sp][key]; if (S) [...c].forEach((k, i) => { if (k !== '-' && S[i + 2]) out.set(S[i + 2][0], K[k] || ''); }); }
    return out;
  })());
  return M.get(name) || '';
};

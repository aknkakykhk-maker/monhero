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
  mocchi: 'm:もんた k:もちき g:ガッチョ r:ローリンモッチ p:ぺろりん c:ガッチャー h:もっちゃん R:超ローリンモッチ G:超ガッチョ s:もっさま S:もっさまん f:さくら吹雪 w:枝垂ざくら y:宵闇ざくら a:モッチ砲 b:大モッチ砲 d:超モッチ砲',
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
  ghost: 's:ソウルビーム p:ピコピコハンマー h:ハトのおとしもの b:びっくり t:体当たり c:カード k:すてきステッキ r:連続カード d:ドクロビーム H:大きなおとしもの B:びっくりドクロ v:スリーセブン m:コンビネーション w:Woフォーチュン n:運命のコイン l:カード・クラブ g:グリンネーション f:大パンチ',
});
const BEAT_QUEST_ARM_ALL_MOTION = Object.freeze({
  Golem: `hammer1 nk-j|hammer2 rgBH|gauntlet1 -uB-|axe1 bj--|axe2 phs-|greatsword1 Pg--|greatsword2 Bsft|stick1 kgrj|stick2 pbfg|spear1 sk-t|spear2 punP|spear3 rsbj
chakram1 -rP-|chakram2 tpfH|chakram3 hkgf|scythe1 bnft|scythe2 pu-r|cannon1 pnHP|knuckle1 -b-j|katana1 hBKs|sword1 hkBH|whip1 nhrH
dagger1 psnP|claw1 sbhg|bow1 npuf|staff1 hujt`,
  Pixie: `staff1 lM-A|staff2 abfA|tome1 s-AB|tome2 lsbC|bow1 l-A-|whip1 -t-T|whip2 asfB|dagger1 -sMB|dagger2 alkn|spear1 k-GS|spear2 khMn|spear3 stTS|scythe1 aM-h|scythe2 kfAB
baton2 st-S|fan2 afkh|chakram1 bcn-|chakram2 lMAC|chakram3 -hfC|mirror1 lM-n|axe1 kbTG|gauntlet1 afbn|greatsword1 MaG-|hammer1 akBC|katana1 lbGT|sword1 lkAS
claw1 akfB|stick1 bclC`,
  Eiki: `katana1 db--|katana2 belr|fan1 -d-o|greatsword1 lbn-|greatsword2 lcio|sword1 jh-q|sword2 ecan|sword3 dfmp|spear1 eg-p|spear2 cajp|spear3 dnfp|bow1 cf-m|dagger1 dj-q|dagger2 decr
flute2 ca-r|axe1 b--o|axe2 aj-p|chakram1 -f-m|chakram2 bc-r|chakram3 edfo|hammer1 hbli|scythe1 beai|whip1 hcen
claw1 ahmi|tome1 cden|staff1 bfjp`,
  Monol: `tome2 fcgp|hammer1 -apk|hammer2 baoi|axe1 beom|axe2 -a-p|greatsword1 ai--|greatsword2 aomi|staff1 ec-l|staff2 dg-n|bell1 -m-p|chakram1 -blo|chakram2 bokn|chakram3 aeok|baton2 -coj
sword1 e-lo|sword2 bakp|sword3 -bmo|spear1 bido|spear2 -d-k|spear3 efkj|cannon1 ghim|katana1 aelo|scythe1 cfhn|whip1 afjk
dagger1 eabk|claw1 edmp|stick1 cbjo|bow1 dgkn`,
  KenshiMocchi: `sword1 le-s|sword2 epmd|sword3 lx-v|katana1 lsh-|katana2 xgc-|greatsword1 cag-|greatsword2 epct|dagger1 lsn-|dagger2 lskm|spear1 la-v|spear2 exnc
spear3 edhr|axe1 gc-j|axe2 g-bj|chakram1 xp-t|chakram2 xd-m|chakram3 leh-|bow1 ns-k|gauntlet1 eg-b|hammer1 e-gb|whip1 xlpn|scythe1 ds-t
claw1 exht|tome1 escv|stick1 ehdr|staff1 lsgv`,
  Mitarashi: `axe1 hc-S|axe2 hgsd|hammer2 r-hR|hammer1 grGS|greatsword1 mcb-|greatsword2 k-sR|claw1 gh--|claw2 pkcG|gauntlet2 mrad|spear1 gR-d|spear2 hrbR|spear3 mp-d
stick1 mgsw|stick2 kfwR|sword1 -pcR|sword2 rhsG|sword3 mgcG|whip1 pk-y|whip2 krpy|katana1 gmG-|katana2 ckR-|cannon1 a--S|knuckle1 gc-G|scythe1 m-pR
dagger1 pmcw|chakram1 rgRy|bow1 habd|staff1 mhkb`,
  Ham: `gauntlet1 -kad|gauntlet2 pwka|claw1 wa-d|claw2 wksa|dagger1 wb-s|dagger2 wpfs|stick2 par-|chakram1 b-kK|chakram2 fw-r|chakram3 pboa|axe1 kp-d|axe2 rf-F|hammer1 fp-K|hammer2 wkbD
spear1 bf-s|spear2 bfrD|spear3 rasD|whip1 -r-K|whip2 kbra|katana1 pwd-|katana2 kpda|knuckle1 p-sK|fan1 pbOd|flute1 -rkD|greatsword1 kprF|scythe1 ba-K|sword1 wkps
tome1 pwbD|bow1 spad|staff1 kbrK`,
  Mia: `bow1 l-G-|bell1 -sAS|baton2 akf-|spear1 k-MG|spear2 skbS|spear3 bsMT|dagger1 -asA|dagger2 laMA|claw1 -ash|claw2 clAB|sword1 -t-T|sword2 kaMC
sword3 alhn|chakram1 lcnC|chakram2 lsMA|chakram3 abfh|whip1 ats-|whip2 kfn-|axe1 a--T|greatsword1 bh-S|hammer1 bsf-|katana1 lbGT|scythe1 akMB
tome1 albC|stick1 askt|staff1 nalG`,
  Pandora: `staff1 bl-x|staff2 ls-N|bell1 -cpD|scythe1 ar-G|scythe2 srSC|tome2 ps-n|sword1 -Sfd|sword2 krpT|sword3 lamC|bow1 ----|whip1 -rKf
whip2 acrC|greatsword1 kHB-|greatsword2 Hr-n|fan1 -arC|spear1 h--D|spear2 aKlf|spear3 pbRD|mirror1 apsf|axe1 pHBT|hammer1 HRBG|katana1 lsmn
dagger1 alrm|chakram1 bysS|claw1 pkKH|stick1 ahbG`,
  Oboro: `fan2 -hse|whip1 rh-d|whip2 rRcd|bell1 -sfe|bell2 hrbm|staff1 sl-e|staff2 lhrd|flute2 lc-f|baton1 shmb|baton2 sR-m|tome2 lhmb
bow1 s-lb|dagger1 ts-d|dagger2 tsTl|scythe1 -ldR|scythe2 lSrp|axe1 rR-d|greatsword1 cTRd|hammer1 -srd|katana1 lt-f|spear1 -tRd|sword1 -bcm
claw1 trsR`,
  Plant: `whip1 c-rd|whip2 r-Rd|staff1 hs-e|staff2 shbe|bell2 shSm|stick1 -rcR|stick2 tRfm|flute2 lc-R|baton2 sm-f|chakram1 crRd|chakram2 ls-f|chakram3 rhfm
fan2 lhSf|spear1 -trd|spear2 tsfm|spear3 rtRd|dagger1 -tem|dagger2 tlrp|axe1 l-Rd|greatsword1 bh-p|hammer1 sS-p|katana1 lbhe|scythe1 lhrp|sword1 -tcm
claw1 tlcR|tome1 lfmd|bow1 sTSe`,
  Zan: `katana1 lmn-|katana2 msnx|dagger1 -mfa|dagger2 smnh|chakram1 ln-h|chakram2 n-la|chakram3 m-lh|claw1 -d-r|claw2 lfbh|scythe1 sl-r|scythe2 msda|sword1 sd-t
sword2 lmbx|sword3 nd-a|greatsword1 ln-t|greatsword2 dfnh|gauntlet1 -xba|axe1 dn-r|axe2 slnt|knuckle1 sl-h|hammer1 ldrt|spear1 s-mt|whip1 bl-f
tome1 snfh|stick1 lbrt|bow1 snlx|staff1 mbht`,
  Ark: `sword1 -gcs|sword2 vgcm|sword3 kc-b|greatsword1 cjs-|greatsword2 pe-y|staff1 eg-j|staff2 pvem|baton2 fvgy|bell1 gp-j|bow1 ke-h|chakram1 pk-t
chakram2 pdkr|chakram3 vkrb|spear1 kw-h|spear2 ep-j|spear3 gp-y|axe1 wcjs|hammer1 cwdy|katana1 pcky|scythe1 kdr-|whip1 tpgr
dagger1 ckes|claw1 kgpw|stick1 dvjb`,
  Iblis: `scythe1 kec-|scythe2 kdfb|tome1 et-b|tome2 eprd|greatsword1 cws-|greatsword2 kcry|staff1 et-d|staff2 fpjd|whip1 pk-r|whip2 tprb|bell1 pe-y
bell2 evdr|baton2 pkfs|dagger1 -ceb|dagger2 ptcb|hammer1 ce-y|hammer2 wcjd|mirror1 pe-h|axe1 cwsd|katana1 -k-b|spear1 kw-b|sword1 ck-d
chakram1 pktr|claw1 ecdb|stick1 cwjy|bow1 kesf`,
  Floriel: `staff1 ml-o|staff2 fsza|bell1 tr-w|sword1 fc--|sword2 tlgp|sword3 mcgy|bow1 sf-r|flute2 pt-a|baton2 mc-h|fan2 l-ma|chakram1 rs--
chakram2 st-h|chakram3 flaz|spear1 mg-b|spear2 mspg|spear3 sf-p|axe1 tgap|greatsword1 tpab|hammer1 srtp|katana1 fmsb|scythe1 slzw|whip1 mfgz
dagger1 stfz|claw1 fmtr|stick1 mklc`,
  Snegurochka: `bow1 ad-r|staff1 bw-E|staff2 wb-W|flute2 rW-c|spear1 d--r|spear2 nbWA|spear3 hbmc|baton2 kpjC|fan2 -sWE|tome2 bacr|chakram1 a-rW
chakram2 smEW|chakram3 n-LE|mirror1 wb-E|axe1 bnrc|greatsword1 braL|hammer1 -srW|katana1 baEW|scythe1 -kcW|sword1 b-rE|whip1 hbmW
dagger1 badc|claw1 shcW|stick1 nwrC`,
  Undine: `staff1 wd-D|staff2 sdhD|whip1 wk-D|whip2 shtD|fan2 swhL|spear1 s--A|spear2 s-nt|spear3 wkhA|flute2 km-D|bow1 ad-r
tome2 mhwD|bell1 kswL|mirror1 kw-E|axe1 bsnL|greatsword1 bw-t|hammer1 -stL|katana1 -hLE|scythe1 -hkA|sword1 -hdt
dagger1 bhcm|chakram1 sdwt|claw1 hsLn|stick1 pjkr`,
  Yaobikuni: `bell2 wkmD|spear1 h-tA|spear2 adnD|spear3 smhD|fan2 wkmE|flute2 wh-L|katana1 h-nE|katana2 bwLD|dagger1 b-ar|dagger2 dbsr|staff1 wd-D
staff2 wrsD|bow1 d--r|whip1 w-mt|whip2 wnmL|mirror1 kd-E|axe1 bwnL|greatsword1 ws-t|hammer1 -sLt|scythe1 -khE|sword1 -dht
chakram1 dstA|claw1 hkmc|stick1 jnwW`,
  Yggdrasil: `staff1 gn-e|staff2 pgve|hammer1 -cst|hammer2 zrmq|dagger1 -nal|dagger2 bczl|bell1 gzne|flute2 niav|tome1 gcoe|stick1 z-br|stick2 sraf
axe1 z-se|axe2 zs-l|fan1 bcnv|spear1 zs-e|spear2 c-gt|spear3 pr-l|greatsword1 sm-t|katana1 ngae|scythe1 -nvf|sword1 bn-i|whip1 pcol
chakram1 rcnt|claw1 paqs|bow1 gibe`,
  MelWhip: `whip1 -chf|whip2 zpvr|staff1 ga-o|staff2 acqf|fan2 nbwh|stick1 ps-h|stick2 zcrf|chakram1 -bsk|chakram2 chat|chakram3 napr|dagger1 zk-q
dagger2 bz-l|spear1 z-st|spear2 p-wk|spear3 khcm|cannon1 b--q|axe1 z-st|greatsword1 zb-k|hammer1 szht|katana1 bpwk|scythe1 pcqf|sword1 nswo
claw1 pcqf|tome1 whbk|bow1 icvn`,
  Melody: `baton2 vt-f|bell1 -lkb|stick1 -zv-|stick2 vmps|staff1 lv-e|staff2 lhnd|fan2 hwvy|chakram1 -wve|chakram2 wkof|chakram3 wt-y|spear1 z-ps
spear2 zore|spear3 -zlm|dagger1 -hca|dagger2 rl-y|axe1 po-s|greatsword1 pmyf|hammer1 pz-s|katana1 rtbn|scythe1 wkay|sword1 tznm|whip1 wmet
claw1 zros|tome1 tcvb|bow1 nlae`,
  Kuromy: `scythe1 zl--|scythe2 ewfa|stick1 z-nc|stick2 lctg|whip1 -szu|whip2 et-m|hammer2 -zp-|hammer1 zdpm|dagger1 -lsm|dagger2 zdca|staff1 sr--|staff2 lesu
tome1 l-dm|tome2 ldna|claw1 z-t-|claw2 ezsg|baton1 -dsn|baton2 erng|cannon1 rdtk|axe1 zp-t|greatsword1 tz-f|katana1 lznk|spear1 lzrt|sword1 elcu
chakram1 sdau|bow1 snbc`,
  Illumine: `sword1 vt-d|sword2 svdl|sword3 ertq|tome2 pgfl|staff1 pr-l|staff2 ev-c|scythe1 vm-b|scythe2 va-n|fan2 svpe|dagger1 pe-k|dagger2 vt-a
whip1 vp-n|whip2 t-ln|chakram1 ge-d|chakram2 smvd|chakram3 peak|mirror1 ps-k|axe1 tsmb|greatsword1 stbq|hammer1 -smb|katana1 vtab|spear1 s-tq
claw1 avkn|stick1 spmb|bow1 rpel`,
  Dreamy: `claw1 -vtk|claw2 va-d|staff1 po-l|staff2 pv-n|bell1 pe-n|baton1 pe-c|fan2 gsmb|flute2 pv-l|stick1 -o-c|stick2 podc|dagger1 -vpq
dagger2 svek|whip1 vspn|whip2 -g--|knuckle1 tamk|axe1 -omc|greatsword1 vtbq|hammer1 somb|katana1 pv-q|scythe1 vpnq|spear1 tvrk|sword1 evdl
chakram1 poel|bow1 varq`,
  Kyubi: `fan2 -a-m|bell1 qy-e|claw1 -cwj|claw2 ckwj|katana1 ch-r|katana2 cmej|staff1 -h-n|staff2 khbr|flute1 ylkn|scythe1 hw-r|scythe2 cgsn|dagger1 -hsb
dagger2 ylam|chakram1 -tnr|chakram2 ah-v|chakram3 gkbw|mirror1 -y-m|axe1 -h-j|greatsword1 cwsv|hammer1 dmge|spear1 -kwv|sword1 wkle|whip1 clwn
tome1 ckfe|stick1 gdwr|bow1 hsjv`,
  Orihime: `bow1 kq-v|flute2 yaer|fan2 ylqe|bell2 qw-j|staff1 kq-e|staff2 hj-v|baton2 -ymx|chakram1 t--x|chakram2 kwxe|chakram3 lh-j|whip1 c-bv
whip2 ylbx|katana1 cq-v|katana2 cgmj|mirror1 ax-q|axe1 gt-v|greatsword1 wcjv|hammer1 -tmd|scythe1 ckn-|spear1 chmj|sword1 clgr
dagger1 chjv|claw1 clqn|stick1 gdts`,
  Ghost: `scythe1 bcg-|scythe2 sntB|hammer1 -p--|hammer2 pvnw|chakram1 -lrv|chakram2 kcng|chakram3 tbhB|staff1 sl-g|staff2 -sbB|baton2 st-d|dagger1 cl-m|dagger2 cblv|stick1 -p-B
stick2 kpnv|tome1 -s-v|gauntlet1 -s-f|gauntlet2 thbm|cannon1 thdw|mirror1 btmg|axe1 pc-f|greatsword1 ckfH|katana1 kcgw|spear1 scbH|sword1 ckvw|whip1 rtlg
claw1 ctkv|bow1 chbB`,
  Spooky: `chakram1 crgw|chakram2 -spB|chakram3 cn-w|tome1 -b-g|scythe1 ctl-|scythe2 lbdB|staff1 sk-g|staff2 sktd|axe1 pc-f|axe2 -fpm|hammer1 p-fH|hammer2 ptHf
dagger1 sprg|dagger2 bltg|bell1 -swn|gauntlet1 ---m|gauntlet2 tfmB|cannon1 s-nd|greatsword1 plmH|katana1 stcd|spear1 -btH|sword1 -vkm|whip1 clbg
claw1 tbfm|stick1 pcnH|bow1 shdw`,
});
// 種族 → { 技の名前: 動きの名前 }。はじめて引く時に1度だけ作る
const BEAT_QUEST_ARM_ALL_MOTION_OF = {};
const beatQuestArmAllMotion = (sp, name) => {
  if (!Object.hasOwn(BEAT_QUEST_ARM_ALL_MOTION, sp) || !Object.hasOwn(BEAT_QUEST_ARM_TRIAL, sp)) return '';
  const M = BEAT_QUEST_ARM_ALL_MOTION_OF[sp] || (BEAT_QUEST_ARM_ALL_MOTION_OF[sp] = (() => {
    const K = Object.fromEntries(BEAT_QUEST_ARM_ALL_KEYS[MSX_FX_FAMILY[sp]].split(' ').map((x) => [x[0], x.slice(2)])), out = new Map();
    for (const l of BEAT_QUEST_ARM_ALL_MOTION[sp].trim().split(/[|\n]/)) { const [key, c] = l.split(' '), S = BEAT_QUEST_ARM_TRIAL[sp][key]; if (S) [...c].forEach((k, i) => { if (k !== '-' && S[i + 2]) out.set(S[i + 2][0], K[k] || ''); }); }
    return out;
  })());
  return M.get(name) || '';
};

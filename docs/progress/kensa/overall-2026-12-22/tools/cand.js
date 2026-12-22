const S=__dirname,R='/home/user/monhero',sharp=require(R+'/tools/node_modules/sharp'),fs=require('fs'),A=R+'/tools/out/visual/A/shots/',B=R+'/tools/out/visual/B/shots/',X=S+'/extra/',U=S+'/burst/';
// [id, 題, [[絵, 切り抜き(千分率)|null, [赤い枠…(元の絵の千分率)]]…]]
const C=[
['teach','アシストカードの結果で、円盤が題と名前を隠す',[[U+'wave-tate/011379.png',[0,220,1000,740],[[230,308,770,362],[260,570,740,612]]],[U+'wave-yoko/010224.png',null,[[390,85,610,190],[400,660,600,740]]]]],
['yokorun','横向きの対戦の合間で、点数が切れる・左右がまっ黒・説明が切れる',[[U+'pick-yoko/10.png',null,[[515,945,972,1000]]],[U+'pick-yoko/02.png',null,[[2,5,266,995],[732,5,998,995]]],[U+'pick-yoko/08.png',null,[[425,690,575,900]]]]],
['champ','最後に勝った画面(CHAMPION)に、勝ったモンスターがいない',[[B+'tate-s/battle-champion.png',null,[[70,385,930,515]]],[B+'yoko/battle-champion.png',null,[[60,50,455,560]]]]],
['watch','助手ライフ「様子を見る」で、助手の体が途中で消えて宙に浮く',[[X+'life/tate-07-watch.png',null,[[0,425,1000,560]]],[X+'lifey/yoko-07-watch.png',null,[[180,190,380,480],[700,240,800,480]]]]],
['train','助手ライフ「修行を見る」が前の見た目のまま・下が空',[[X+'life/tate-34-watch-train.png',null,[[10,575,990,990]]]]],
['rankup','ビートランクが上がったお祝いが弱い',[[U+'beat-tate/2.png',null,[[270,285,730,520],[20,525,980,665]]]]],
['offering','お布施の「使い方」の箱が前の紫のまま・横では所持ダイヤに重なる',[[B+'tate/temple-offering.png',null,[[30,200,970,390]]],[B+'yoko/temple-offering.png',null,[[12,375,372,675]]]]],
['templeyoko','神殿の横向きで、部品が隠れる・切れる',[[B+'yoko/temple-reincarnate.png',null,[[12,335,372,500]]],[B+'yoko/temple-fusion.png',null,[[12,455,372,590]]]]],
['transcend','超越・魂格進化で、できるマスモンが灰色の札の下に埋もれる',[[B+'tate/temple-transcend.png',null,[[340,795,665,990]]]]],
['beattop','モンヒロビートの入口: ボタンの字が崩れ、並びがそろわない',[[A+'tate/beat-top.png',null,[[25,595,535,720],[690,505,975,570]]]]],
['empty','中身が無い時の画面が、字だけで空いたまま',[[B+'tate/beat-rank-hub-buddy.png',null,[[10,230,990,915]]],[X+'card/cup-tate.png',null,[[10,370,990,990]]],[B+'tate/market-exchange.png',null,[[20,535,980,925]]]]],
['tabs','ビートP交換所の分け札が11個・3段',[[B+'tate/market-event.png',null,[[30,200,980,380]]]]],
['auto','AUTO設定の距離のボタンだけ、平らな色の四角',[[A+'tate/mb-auto.png',null,[[35,590,980,655],[35,820,980,885]]]]],
['help','ヘルプの本文とルールの窓が、字の壁',[[A+'tate/help-topic-launch.png',null,[[30,275,970,970]]],[A+'tate/battle-rule.png',null,[[40,120,960,890]]]]],
['onoff','入・切が、黄色い丸だけで分からない',[[A+'tate/settings-battle.png',null,[[20,520,980,790]]],[X+'card/options-tate.png',[0,0,1000,470],[[60,120,980,370]]]]],
['rebirth','限界突破のいちばんの場面が、平たい青い星1つ',[[S+'/fx/rite-rebirth.jpg',[250,0,1000,500],[[336,8,408,70],[590,95,660,150]]]]],
['phase','WAVE のあとの成長・固有技アップが地味で、音も無い',[[S+'/fx/rw-phase-train.jpg',[0,500,1000,1000],[[505,680,745,860]]],[S+'/fx/rw-phase-skill.jpg',[0,500,1000,1000],[[505,680,745,860]]]]],
['shugyo','モンサクの修行: 技の名前が小さく折れて絵に重なる',[[X+'msx/msx-Zf85a.png',null,[[20,520,555,845]]]]],
['msempty','モンサクの一覧: 大会・メモリアルの下が大きく空く',[[X+'msx/msx-Z1095.png',null,[[20,680,980,890]]],[X+'r3/r3-A1.png',null,[[30,420,975,955]]]]],
['g1','モンサクで負けて終わる時、ボタンの字がはみ出す',[[X+'r3/r3-G1.png',null,[[20,935,1000,985]]]]],
['gift','ギフトの受け取りが消える時、字と字が重なる',[[S+'/fx/rw-gift.jpg',[750,500,1000,1000],[[755,620,995,870]]]]],
['replay','お話の終わりの窓の下が、まっ黒',[[A+'tate/replay-end.png',null,[[50,690,950,935]]]]],
['room','助手の部屋で、人形が行き先の字を隠す',[[X+'lifey/yoko-21-room-away.png',null,[[20,670,555,805]]],[X+'life/tate-night-night-room-awake.png',[0,0,1000,520],[[40,375,970,450]]]]],
['news','お知らせの窓の中と外に、下のメニューが二重',[[A+'tate/home-changelog.png',null,[[10,870,990,1000]]]]],
['traingem','小さい縦のトレーニング: 印が数字を隠す・札が細長い',[[U+'pick-tate-s/02.png',null,[[500,765,715,825],[40,230,960,870]]]]],
['navy','モンサクの木の画面に、前の紺の札が残っている',[[X+'r3/r3-E2.png',null,[[20,170,980,375]]],[X+'r3/r3-F1.png',null,[[30,395,970,625]]]]],
['skillwin','固有技の一覧の窓が前の紺とオレンジのまま',[[U+'old-pick-tate/14.png',null,[[45,38,955,960]]]]],
['dungeon','ビートダンジョン: 門や札の中が空で、前の見た目のまま',[[S+'/dg/'+fs.readdirSync(S+'/dg').find(f=>f.startsWith('01-entry-390x844')),null,[[30,100,970,518]]],[S+'/dg/'+fs.readdirSync(S+'/dg').find(f=>f.startsWith('02-map-390x844')),null,[[20,450,980,985]]],[S+'/dg/'+fs.readdirSync(S+'/dg').find(f=>f.startsWith('09-reveal-boss-390x844')),null,[[20,60,980,285],[20,700,980,910]]]]],
['multi','マルチ: 吹き出しが名前を隠す・横の結果でランクの棒が隠れる',[[S+'/multi/result-yoko.png',null,[[525,10,985,115]]],[S+'/multi/select-yoko.png',null,[[200,185,795,300]]]]],
['yokorun2','横向きの供モン・配置・固有技の強化も左右がまっ黒',[[U+'pick-yoko/14.png',null,[[2,5,266,995],[732,5,998,995]]],[U+'pick-yoko/15.png',null,[[2,5,266,995],[732,5,998,995]]]]],
];
module.exports=C;if(require.main===module)(async()=>{const O=S+'/cand';fs.mkdirSync(O,{recursive:true});const only=process.argv.slice(2);
for(const [id,t,ps] of C){if(only.length&&!only.includes(id))continue;const im=[];for(const [f,cr,bx] of ps){const m=await sharp(f).metadata();const c=cr||[0,0,1000,1000];const L=Math.round(c[0]*m.width/1000),T=Math.round(c[1]*m.height/1000),W=Math.min(m.width-L,Math.round((c[2]-c[0])*m.width/1000)),H=Math.min(m.height-T,Math.round((c[3]-c[1])*m.height/1000));
const land=W>H*1.2;const w=land?760:Math.round(W*760/H),h=land?Math.round(H*760/W):760;const kx=w/W,ky=h/H;const rs=bx.map(b=>`<rect x="${(b[0]*m.width/1000-L)*kx+2}" y="${(b[1]*m.height/1000-T)*ky+2}" width="${(b[2]-b[0])*m.width/1000*kx-4}" height="${(b[3]-b[1])*m.height/1000*ky-4}" rx="8" fill="none" stroke="#ff2222" stroke-width="5"/>`).join('');
im.push({w,h,b:await sharp(await sharp(f).extract({left:L,top:T,width:W,height:H}).resize(w,h,{fit:'fill'}).toBuffer()).composite([{input:Buffer.from(`<svg width="${w}" height="${h}">${rs}</svg>`)}]).png().toBuffer()})}
// 縦の物は横へ、横長の物は縦に積む
const cols=[];for(const p of im){const last=cols[cols.length-1];if(last&&last.land&&p.w>p.h&&last.h+p.h<=1200){last.it.push([p,last.h+10]);last.h+=p.h+10}else cols.push({land:p.w>p.h,w:p.w,h:p.h,it:[[p,0]]})}
const TW=cols.reduce((a,c)=>a+c.w+10,-10),TH=Math.max(...cols.map(c=>c.h));let x=0;const comp=[];for(const c of cols){for(const [p,y] of c.it)comp.push({input:p.b,left:x,top:y});x+=c.w+10}
const buf=await sharp({create:{width:TW,height:TH,channels:3,background:'#fff'}}).composite(comp).png().toBuffer();await sharp(buf).webp({quality:80}).toFile(`${O}/${id}.webp`);await sharp(buf).jpeg({quality:85}).toFile(`${O}/${id}.jpg`)}
console.log(C.length)})()

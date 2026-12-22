// 撮れた絵から採点の一覧(items-<組>.json)を作る。node items.js A|B
const fs=require('fs'),cp=require('child_process'),R='/home/user/monhero',S=__dirname;const sharp=require(R+'/tools/node_modules/sharp');
(async()=>{const set=process.argv[2],V=`${R}/tools/out/visual/${set}/shots/`;const {SCENES}=require(R+'/tools/browser/visual-scenes');
const NOTE={'battle-ranking':'試す用なので記録は0件(空の時の見え方)','confirm-sheet':'共通の確認窓','monsuc-box-empty':'空の時の見え方','replay-end':'お話の最後に出る窓','beat-rank':'行は偽の記録'};
const out=[];const T={tate:1,'tate-s':1,yoko:1};
for(const s of SCENES){const rot=/-rot(-|$)/.test(s.id),files=[];for(const t of Object.keys(T)){const p=V+t+'/'+s.id+'.png';if(!fs.existsSync(p))continue;if(/^monsuc-/.test(s.id)&&t==='yoko')continue;
if(rot){if(t!=='tate')continue;const q=`${S}/rot-${s.id}.png`;await sharp(p).rotate(-90).toFile(q);files.push({tag:'yoko',path:q})}else files.push({tag:t,path:p})}
if(!files.length)continue;const k=Object.keys(NOTE).find(k=>s.id.startsWith(k));out.push({id:s.id,name:s.name,area:s.area,kind:'screen',note:(rot?'縦に持ったまま縦横ボタンで回した横。黒い「画面の表示を横向きに回しました」の知らせは押すと消える物なので引かない':k?NOTE[k]:undefined),files})}
out.sort((a,b)=>a.area.localeCompare(b.area));
fs.writeFileSync(`${S}/items-${set}.json`,JSON.stringify(out));console.log(out.length+'件',out.reduce((n,x)=>n+x.files.length,0)+'枚')})()

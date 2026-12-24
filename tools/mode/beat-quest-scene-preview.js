#!/usr/bin/env node
// 合体技の作り込んだ場面を、組み立てずに数秒で見る台(src/parts の今の中身をそのまま読む)
//   node tools/mode/beat-quest-scene-preview.js d01 0,500,1000 --out <画像.jpg> [--size 390x844] [--kill]
// 敵はハムの絵に固定。名前と掛け合いは出ない。絵の色替えも無し(本物の画面は beat-quest-ex-shots.js)。足りない子の絵は IMG に足す
const fs=require('fs'),path=require('path'),http=require('http');const R=require('path').resolve(__dirname,'../..'),P=R+'/monster-hero/src/parts/';const {createRequire}=require('module');const rq=createRequire(R+'/tools/x.js');
const a=process.argv.slice(2),opt=(k,d)=>a.includes(k)?a[a.indexOf(k)+1]:d,id=a[0],[W,H]=opt('--size','390x844').split('x').map(Number);
const OUT=path.resolve(opt('--out',id+'.jpg')),TMP=OUT+'.tmp.png';
const strip=(f)=>{let s=fs.readFileSync(P+f,'utf8');return s;};
let show=strip('39-beat-quest-ex-show.jsx');show=show.slice(0,show.indexOf('// 場面。log は'));let combo=strip('39-beat-quest-combo.jsx');combo=combo.slice(0,combo.indexOf('// ── 編み出した合体技と'));
const code='const BATTLE_=0;'+strip('24-battle-fx-boost-sheets.jsx')+'\n'+show+'\n'+combo+'\n'+strip('39-beat-quest-combo-scene.jsx')+'\n'+strip('39-beat-quest-combo-lines.jsx');
const IMG={Mocchi:'mocchi.png',Tiger:'tiger.png',Suezo:'suezo.png',Golem:'golem.png',Mitarashi:'mitarashi.png',KenshiMocchi:'kenshi-mocchi.png'};
const html=`<body style="margin:0;background:#222"><script>const beatQuestElOf=()=>'fire';const BEAT_QUEST_SE={master:0},beatQuestSeFile=x=>x;${code}
window.go=async(id,times,W,H,kill)=>{const c=BEAT_QUEST_COMBOS.find(x=>x.id===id),IMG=${JSON.stringify(IMG)};window.fetch;
const load=beatQuestExArt.load;const fitOf=async(src)=>{window.__src=src;return (await beatQuestExArt.foe({look:src}));};
const art=[];for(const s of c.sps)art.push(await fitOf('images/monsters/'+IMG[s]));const foe=await fitOf('images/monsters/ham.png')||await fitOf('images/monsters/golem.png');
const L0=BEAT_QUEST_COMBO_LOOK[id],L=BEAT_QUEST_EX_LOOKS[L0.el];const A={sheets:{acts:await beatQuestExArt.sheet('acts'),[L.sheet]:await beatQuestExArt.sheet(L.sheet),flame:await beatQuestExArt.sheet('flame')},look:L,bit:L0.bit,scene:BEAT_QUEST_COMBO_SCENES[id],bg:await load('images/ui/beat-quest-battle/battle-bg.png'),team:art.map(x=>({art:x})),mons:art.map(x=>({art:x})),foe,name:c.name,v:1234,kill,note:'',W,H,wide:W>H,talk:[],beats:3};
const ki=c.sps.indexOf('KenshiMocchi');A.kenshi=ki>=0?await beatQuestSceneKenshi(art[ki],load):null;const n=times.length,cols=Math.min(n,W>H?3:6);document.body.innerHTML='<div style="display:grid;grid-template-columns:repeat('+cols+','+W+'px);gap:4px" id="s"></div>';
for(const t of times){const d=document.createElement('div');d.style.position='relative';const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');beatQuestExDraw(g,A,['scene',99999,-1,0,99999],t,t+3000);d.append(cv);const l=document.createElement('b');l.textContent=t;l.style.cssText='position:absolute;left:4px;bottom:4px;color:#fff;background:#000;font:20px sans-serif';d.append(l);document.getElementById('s').append(d);}return [cols*W+cols*4,Math.ceil(n/cols)*(H+4)];}</script>`.replace('beatQuestMonImg(f.look || f.sp)','f.look');
(async()=>{const srv=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/')return r.writeHead(200,{'content-type':'text/html; charset=utf-8'}),r.end(html);const f=path.join(R,'monster-hero',decodeURIComponent(u));if(!fs.existsSync(f)){r.writeHead(404);return r.end();}r.writeHead(200);fs.createReadStream(f).pipe(r);}).listen(0);await new Promise(o=>srv.once('listening',o));
const {chromium}=rq('playwright');const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'}),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log('LOG',m.text()));await p.goto('http://localhost:'+srv.address().port);
const [w,h]=await p.evaluate(([i,t,W,H,k])=>go(i,t,W,H,k),[id,a[1].split(',').map(Number),W,H,a.includes('--kill')]);const z=Math.min(1,1900/w);await p.setViewportSize({width:w,height:h});await p.screenshot({path:TMP});await b.close();srv.close();
require('child_process').execFileSync('python3',['-c',`from PIL import Image;im=Image.open('${TMP}').convert('RGB');z=min(1,1800/im.width);im.resize((int(im.width*z),int(im.height*z))).save('${OUT}',quality=85)`]);fs.unlinkSync(TMP);})();

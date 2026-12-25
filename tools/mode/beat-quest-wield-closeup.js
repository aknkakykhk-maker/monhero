#!/usr/bin/env node
// ビートクエストの武器の持ち方(39-beat-quest-wield-grip.jsx)の、付け根や持つ所を大きく焼いて並べる。組み立ては要らない(1回 数秒)
//   node tools/mode/beat-quest-wield-closeup.js 出力.jpg '[["Suezo","hammer",0,290,880,300],…]' [細かさ] [絵の印]
//   1つ = [子, 武器, 時刻(0 = 立つ時・0.92 = ためた時・1.06 = 当たり), 中心x, 中心y, 写す幅(どれも元の絵の画素), 絵の印(N・U・R・L・t05〜t14)]。鞭の縄だけは仮の線
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');const R=path.resolve(__dirname,'../..');
const JSX=(t)=>require(R+'/tools/node_modules/@babel/core').transformSync(t,{presets:[[R+'/tools/node_modules/@babel/preset-react',{runtime:'classic'}]],babelrc:false,configFile:false,compact:false}).code; // 部品のファイルに画面(JSX)の入った物がある
const SETS=JSON.parse(process.argv[3]),Z=Number(process.argv[4]||2.2),ART=process.argv[5]||'N';
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]));if(q.url==='/'){r.writeHead(200,{'content-type':'text/html'});return r.end('<body>')}if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200);fs.createReadStream(f).pipe(r)}).listen(0);
const b=await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium')?{executablePath:'/opt/pw-browsers/chromium'}:{}),p=await b.newPage({viewport:{width:1800,height:1200}});p.on('pageerror',e=>console.log(String(e)));await p.goto('http://localhost:'+srv.address().port+'/');
for(const f of ['39-beat-quest-wield.jsx','39-beat-quest-wield-grip.jsx'])await p.addScriptTag({content:JSX(fs.readFileSync(R+'/monster-hero/src/parts/'+f,'utf8'))});
const d=await p.evaluate(async([SETS,Z,ART])=>{const load=s=>new Promise((o,n)=>{const i=new Image();i.onload=()=>o(i);i.onerror=n;i.src=s});const A={Mocchi:'mocchi.png',Tiger:'tiger.PNG',Suezo:'suezo.png'};
 const N=SETS.length,out=document.createElement('canvas');out.width=545*N;out.height=540;const o=out.getContext('2d');o.fillStyle='#8fa39a';o.fillRect(0,0,out.width,540);
 for(const [i,[sp,form,u,cx,cy,wide,art]] of SETS.entries()){const im=await load('/monster-hero/images/monsters/'+A[sp]),w=await load(`/monster-hero/images/beat-quest-weapons/${form}-${art||ART}.webp`),K=beatQuestGripKid(sp,form),F=beatQuestGripForm(sp,form);
  const k=Z,sv=BEAT_QUEST_WIELD_FORMS[form],W=beatQuestWieldStraight(w,form,K,K.box[3]*k,F),L=beatQuestGripParts(im,sp,form,W,k,form+'-'+(typeof art==='string'?art:ART)),P=beatQuestGripPose(sp,form,u||undefined);
  const body=beatQuestGripBody(im,sp,k,form);
  const S0=1400,all=beatQuestWieldCv(S0*k,S0*k,x=>{x.scale(k,k);x.translate(300,200);const c={...beatQuestGripPen(x,L),cord:(Q)=>{x.save();x.lineCap='round';x.lineJoin='round';x.strokeStyle='#8a6236';x.lineWidth=12;x.beginPath();Q.forEach((p,i)=>x[i?'lineTo':'moveTo'](p[0],p[1]));x.stroke();x.restore()}};beatQuestGripDraw(c,sp,L,n=>n,P,()=>x.drawImage(body,0,0,K.iw,K.iw))});
  o.drawImage(all,(cx+300-wide/2)*k,(cy+200-wide/2)*k,wide*k,wide*k,i*545,0,540,540);}
 return out.toDataURL('image/jpeg',.9)},[SETS,Z,ART]);fs.writeFileSync(process.argv[2],Buffer.from(d.split(',')[1],'base64'));await b.close();srv.close()})();

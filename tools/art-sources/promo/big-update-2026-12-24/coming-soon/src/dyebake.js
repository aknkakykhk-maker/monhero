const fs=require('fs'),path=require('path'),http=require('http');const ROOT=process.cwd(),OUT=process.env.OUT;fs.mkdirSync(OUT,{recursive:true});const playwright=require('playwright');
const {openSession}=require(ROOT+'/tools/playbot/lib/session');
const M={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
const c=(h,s,v)=>`custom:${h}:${s}:${v}`;
// 部位の並びは 15-dye-v2.jsx の DYE_V2_PARTS と同じ。null は元の色
const SETS={'Pandora-moto':null,'Pandora-aka':[c(355,90,70),c(0,0,13),c(356,88,78),c(356,90,80),c(44,55,98),c(0,0,13),c(356,88,78),c(45,80,100)],
'Undine-moto':null,'Undine-sakura':[c(342,45,100),c(22,16,100),c(0,0,100),c(338,60,98),c(342,30,100)],'Undine-yuyake':[c(30,78,100),c(24,18,100),c(0,0,100),c(8,80,95),c(40,65,100)],
'Zan-moto':null,'Zan-shiro':[c(0,0,100),c(200,90,100),c(45,75,100),c(0,0,100),c(0,0,95),c(355,85,90)],'Zan-aka':[c(355,88,72),c(48,95,100),c(45,80,100),c(355,88,72),c(0,0,16),c(0,0,100)]};
(async()=>{const sv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return;}r.writeHead(200,{'Content-Type':M[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});await new Promise(o=>sv.listen(0,o));const port=sv.address().port;
const report={headed:false,shotNo:0,issues:[],issueKeys:new Set(),steps:[],screens:new Map()};const s=await openSession({playwright,pageUrl:`http://localhost:${port}/monster-hero/index.html`,port,out:OUT+'/_b',rand:()=>.4,persona:'dye',report,viewport:{width:390,height:844}});const p=s.page;
await p.route(/data\/ally-monsters\.js/,r=>r.fulfill({status:200,contentType:'text/javascript',body:fs.readFileSync(ROOT+'/monster-hero/data/ally-monsters.js','utf8').replace('var DYE_V2_OPEN = false','var DYE_V2_OPEN = true')}));
await p.goto(`http://localhost:${port}/monster-hero/index.html`).catch(()=>{});
await p.waitForFunction(()=>{try{return typeof bakeDyedMonsterCanvas==='function'&&!!ALL_PLAYER_MONSTERS.Pandora}catch(_){return false}},null,{timeout:60000});
console.log(await p.evaluate(()=>[DYE_V2_ON,dyeRegionCount('Pandora'),ALL_PLAYER_MONSTERS.Pandora.imgUrl]));
for(const [k,v] of Object.entries(SETS)){const u=await p.evaluate(async([v,b])=>{const c=await _bakeDyedMonsterCanvasRaw({baseId:b,src:ALL_PLAYER_MONSTERS[b].imgUrl,masuColors:v||[]},1000);return c&&c.toDataURL('image/png')},[v,k.split('-')[0]]);if(u)fs.writeFileSync(`${OUT}/${k}.png`,Buffer.from(u.split(',')[1],'base64'));console.log(k,!!u);}
await(s.close?s.close():p.context().browser().close());sv.close();process.exit(0)})().catch(e=>{console.log('ERR',String(e.stack).slice(0,600));process.exit(1)});

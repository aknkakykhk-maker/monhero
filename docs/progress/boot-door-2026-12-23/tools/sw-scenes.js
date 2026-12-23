const path=require('path'),fs=require('fs'),http=require('http'),crypto=require('crypto');const ROOT='/home/user/monhero',GAME=ROOT+'/monster-hero/';const {chromium}=require('playwright');
const S=__dirname;const MIME={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg'};
const h=b=>crypto.createHash('sha256').update(b).digest('hex').slice(0,12);
const before=fs.readFileSync(S+'/index-before.html','utf8'),after=fs.readFileSync(S+'/index-after.html','utf8'),man=JSON.parse(fs.readFileSync(GAME+'asset-manifest.json','utf8'));
// 次の版: 中身の変わったデータ4つ + CSS
const ch=['data/breeder.js','data/skills.js','data/changelog.js','data/assistants.js','tailwind.css'];
const next=()=>{let html=after;const m=JSON.parse(JSON.stringify(man));const over={};for(const f of ch){const b=Buffer.concat([fs.readFileSync(GAME+f),Buffer.from('\n/* 次の版 */\n')]);const v=h(b);over[f]=b;html=html.split(f+'?v='+man.files[f].v).join(f+'?v='+v);m.files[f]={...m.files[f],v,size:b.length};}m.id='nextversion01';return{html,man:m,over};};
const N=next();for(const f of ch)if(!N.html.includes(f+'?v='+N.man.files[f].v))throw new Error('版が替わっていない '+f);
const server=()=>new Promise(r=>{const st={index:before,man,over:{},down:null,log:[]};const s=http.createServer((q,res)=>{const rel=decodeURIComponent(q.url.split('?')[0]).replace(/^\/monster-hero\//,'');st.log.push(q.url);if(st.down&&st.down(rel,q.url)){q.socket.destroy();return;}
const head={'Content-Type':MIME[path.extname(rel)]||'application/octet-stream','Cache-Control':'max-age=600'};if(rel==='index.html'||rel==='asset-manifest.json'||rel==='sw.js')head['Cache-Control']='no-cache';
if(rel==='index.html'){res.writeHead(200,head);res.end(st.index);return;}if(rel==='asset-manifest.json'){res.writeHead(200,head);res.end(JSON.stringify(st.man));return;}if(st.over[rel]){res.writeHead(200,head);res.end(st.over[rel]);return;}
const f=path.join(GAME,rel);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){res.writeHead(404);res.end();return;}res.writeHead(200,head);fs.createReadStream(f).pipe(res);}).listen(0,()=>{st.url=`http://localhost:${s.address().port}/monster-hero/index.html`;st.close=()=>{s.closeAllConnections();s.close();};r(st);});});
(async()=>{const b=await chromium.launch();
const look=async(p)=>{const r=await Promise.race([p.locator('.mhb-start').waitFor({timeout:45000}).then(()=>'TAP TO START'),p.waitForSelector('[data-boot-retry]',{timeout:45000}).then(()=>'失敗の画面')]).catch(()=>'どちらも出ない');const sw=await p.evaluate(()=>!!(navigator.serviceWorker&&navigator.serviceWorker.controller));return r+(sw?'(SWあり)':'(SWなし)')+' 欠け='+await p.evaluate(()=>window.__mhBootFiles?window.__mhBootFiles.missed.length:'-');};
const warm=async(index)=>{const st=await server();st.index=index;const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'allow'});const p=await c.newPage();await p.goto(st.url);await look(p);await p.waitForFunction(()=>navigator.serviceWorker&&navigator.serviceWorker.controller,null,{timeout:20000}).catch(()=>{});await p.reload();await look(p);await p.waitForTimeout(2500);await p.reload();await look(p);await p.waitForTimeout(1500);return{st,p,done:async()=>{await c.close();st.close();}};};
const T=(name,index,set)=>async()=>{const w=await warm(index);await set(w.st,w.p);w.st.log=[];await w.p.goto(w.st.url);const r=await look(w.p);console.log('■'+name+': '+r+' / 取り直し '+w.st.log.filter(u=>/retry=/.test(u)).length+' / 配信へ来たJS・CSS '+w.st.log.filter(u=>/\.(js|css)\?/.test(u)).length);await w.done();};
const isCode=(rel)=>/\.(js|css)$/.test(rel)&&rel!=='sw.js';
const jobs=[
T('控えがある・ふだん',after,async()=>{}),
T('前の版(直す前)の控えから、直した版へ',before,async st=>{st.index=after;}),
T('前の版の控えから、データも変わった次の版へ',before,async st=>{st.index=N.html;st.man=N.man;st.over=N.over;}),
T('次の版だが、一覧だけ古いまま',before,async st=>{st.index=N.html;st.over=N.over;}),
T('一覧だけ新しく、index は前の版の番号のまま',after,async st=>{st.man=N.man;st.over=N.over;}),
T('控えがあり、JS・CSS のネットが切れている',after,async st=>{st.down=isCode;}),
T('次の版で、変わった物の1度目だけ失敗',before,async st=>{st.index=N.html;st.man=N.man;st.over=N.over;st.down=(rel,u)=>ch.includes(rel)&&!/retry=/.test(u);}),
T('控えを端末が消したあと(置き場が空)',after,async(st,p)=>{await p.evaluate(async()=>{for(const k of await caches.keys())await caches.delete(k);});}),
T('入れ直しが効かない端末・ふだん',after,async(st,p)=>{await p.addInitScript(()=>{Document.prototype.write=function(){};});}),
];
const work=async()=>{for(let j;(j=jobs.shift());)await j().catch(e=>console.log('NG 途中で止まった',e.message.slice(0,200)));};await Promise.all([work(),work(),work()]);await b.close();process.exit(0);})();

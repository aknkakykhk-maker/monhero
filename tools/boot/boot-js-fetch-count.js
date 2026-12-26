// 起動時に本体JSを何回受け取るか。本番と同じ返し方(gzip・max-age=600・ETag)の手元の置き場だけで測る。外へは出ない
//   node tools/boot/boot-js-fetch-count.js [--webkit] [--plan1] [--slow]   リポジトリの根で、node tools/build.js のあとに打つ
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),os=require('os'),crypto=require('crypto');const pw=require('playwright');
// 2026-12-26 Chromium 159 の結果: 初めて1回・10分以内の2回目0回・更新の直後1回(案1 --plan1 も同じ。ただし遅い回線でゲージが24%で止まる)。WebKit では一度も動かしていない
//   WebKit は、no-production.js が画面ごとに route で本番宛てを止めるので、控えが切れて2回と出るおそれがある。機械ごと網を切った中で、それを外して測る
const A=process.argv,WK=A.includes('--webkit'),P1=A.includes('--plan1'),SLOW=A.includes('--slow');const G=path.join(process.cwd(),'monster-hero');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg'};
let html=fs.readFileSync(path.join(G,'index.html'),'utf8');const build=/var GAME_BUILD = '([0-9a-f]+)'/.exec(html)[1];
if(P1){const a="    if (!SIZES[name] || typeof fetch !== 'function') { if (then) then(); return; }\n";if(html.split(a).length!==2)throw Error('案1を当てる所が無い');html=html.replace(a,"    if (name === 'game-system.compiled.js') { try { var link = document.createElement('link'); link.rel = 'preload'; link.as = 'script'; link.href = url; document.head.appendChild(link); } catch (e) {} if (then) then(); return; }\n"+a)}
let ver=0;const nv=build.replace(/^./,c=>c==='f'?'0':'f');const gz=new Map();const hits=[];
const js=fs.readFileSync(path.join(G,'game-system.compiled.js'));
const srv=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let p=decodeURIComponent(u.pathname).slice(1)||'index.html';const f=path.join(G,p);
if(!f.startsWith(G)||(p!=='index.html'&&(!fs.existsSync(f)||fs.statSync(f).isDirectory()))){r.writeHead(404);return r.end()}
const game=p==='game-system.compiled.js';let b,k=p+(game||p==='index.html'?ver:'');
if(!gz.has(k)){b=p==='index.html'?Buffer.from(ver?html.split(build).join(nv):html):game?(ver?Buffer.concat([js,Buffer.from('\n;/* 新しい版 */\n')]):js):fs.readFileSync(f);const z=/\.(html|js|css|json)$/.test(p);gz.set(k,{b:z?zlib.gzipSync(b):b,z,e:'"'+crypto.createHash('md5').update(b).digest('hex')+'"'})}
const c=gz.get(k),h={'Content-Type':T[path.extname(p).toLowerCase()]||'application/octet-stream','Cache-Control':'max-age=600','ETag':c.e,'Vary':'Accept-Encoding',...(c.z?{'Content-Encoding':'gzip'}:{})};
const same=q.headers['if-none-match']===c.e;if(game)hits.push({how:q.headers['sec-fetch-dest']||'?',st:same?304:200,mb:same?0:+(c.b.length/1e6).toFixed(1)});
if(same){r.writeHead(304,h);return r.end()}r.writeHead(200,{...h,'Content-Length':c.b.length});
if(!SLOW)return r.end(c.b);let i=0;const s=()=>{if(i>=c.b.length)return r.end();r.write(c.b.subarray(i,i+=62500));setTimeout(s,100)};s()}); // 遅い回線: 1本あたり 5Mbps
(async()=>{await new Promise(k=>srv.listen(0,'127.0.0.1',k));const url=`http://127.0.0.1:${srv.address().port}/index.html`;const kind=WK?pw.webkit:pw.chromium;
// ★context.route を使うとブラウザの控えが切れて、必ず取り直しになる。外を断つのは、Chromium は名前の引き先を消す・WebKit は機械ごと網を切った中で動かす(ここでは止めない)
const la=WK?{}:{args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1','--no-proxy-server']};const opt={serviceWorkers:'block'};const guard=async()=>{};
const visit=async(c,to)=>{hits.length=0;const p=await c.newPage();const t0=Date.now();await p.goto(to,{waitUntil:'commit'});let g=[];
if(SLOW){while(Date.now()-t0<60000){const v=await p.evaluate(()=>{try{return[window.__mhBoot.percent(),typeof Audio_!=='undefined']}catch(e){return[window.__mhBoot?window.__mhBoot.percent():0,false]}}).catch(()=>[0,false]);g.push([((Date.now()-t0)/1000).toFixed(1),v[0]]);if(v[1])break;await new Promise(r=>setTimeout(r,250))}}
else await p.waitForFunction(()=>{try{return typeof Audio_!=='undefined'}catch(e){return false}},null,{timeout:60000});
await p.waitForTimeout(1500);await p.close();const got=hits.filter(h=>h.st===200).length;return{got,hits:hits.map(h=>`${h.how}:${h.st}(${h.mb}MB)`).join(' ')||'取りに来ない(手元の控え)',g}};
const say=(n,r)=>console.log(`${n}: 受け取り ${r.got}回 — ${r.hits}`);
for(const disk of [false,true]){ver=0;const dir=disk?fs.mkdtempSync(path.join(os.tmpdir(),'twice-')):null;let b=null,c;const open=async()=>{c=disk?await kind.launchPersistentContext(dir,{...opt,...la}):await(b=b||await kind.launch(la)).newContext(opt);await guard(c)};
await open();const label=disk?'ふつうの形(ディスク)':'試験用(記憶だけ)';const r1=await visit(c,url);say(`${label} 初めて`,r1);
if(SLOW){let stop=0,at=0,from=0,last=null,since=0;for(const[t,v]of r1.g){if(v!==last){last=v;since=+t}else if(+t-since>stop){stop=+t-since;at=v;from=since}}console.log(`  ゲージ: 終わりまで ${r1.g.at(-1)[0]}秒・いちばん長く止まったのは ${at}% で ${stop.toFixed(1)}秒(${from}秒から)・途中 ${r1.g.filter((_,i)=>i%Math.ceil(r1.g.length/12)===0).map(x=>x[0]+'秒='+x[1]+'%').join(' ')}`);await c.close();if(b)await b.close();break}
if(disk){await c.close();await open()}say(`${label} 2回目(10分以内)`,await visit(c,url));
ver=1;if(disk){await c.close();await open()}say(`${label} 更新の直後`,await visit(c,url+'?mh_refresh=1'));await c.close();if(b)await b.close();if(dir)fs.rmSync(dir,{recursive:true,force:true})}
srv.closeAllConnections();srv.close();process.exit(0)})().catch(e=>{console.error(String(e).slice(0,300));process.exit(1)});

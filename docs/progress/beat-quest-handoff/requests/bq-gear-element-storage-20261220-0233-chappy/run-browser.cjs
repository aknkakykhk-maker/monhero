'use strict';
const fs=require('node:fs'),path=require('node:path'),child=require('node:child_process'),http=require('node:http'),os=require('node:os');
const root=process.argv[2]; if(!root) throw Error('patched checkout path required');
const read=f=>fs.readFileSync(path.join(root,'monster-hero/src/parts',f),'utf8');
const f='39-beat-quest.jsx', q=read(f), gate='const BEAT_QUEST_GEAR_ELEMENT_PORT = null;';
if(!q.includes(gate)) throw Error('fixture only: production must be sealed');
const fixtureSources=[q.replace(gate,'const BEAT_QUEST_GEAR_ELEMENT_PORT = true;'),...['39-beat-quest-weapon.jsx','39-beat-quest-turn.jsx','39-beat-gear-common.jsx'].map(read)];
const fixture='const HERO_ATK_NAMES={Tiger:Array(9).fill("test")};const ALL_PLAYER_MONSTERS={Tiger:{unique:{names:Array(9).fill("test")}}};\n';
const scripts=fixture+'\n'+fixtureSources.join('\n;\n')+'\n;'+['atomic-lab.js','browser-tests.js'].map(n=>fs.readFileSync(path.join(__dirname,n),'utf8')).join('\n;\n');
let timeout,done=false,transfer='',tests=[];
const children=[];
const finish=(ok,msg)=>{
 if(done)return;done=true;console.log(msg);process.exitCode=ok?0:1;
 clearTimeout(timeout);server.close();for(const c of children)c.kill();
};
const browser=route=>{
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'bq-element-test-'));
 const c=child.spawn(process.env.CHROMIUM||'chromium',['--headless','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--no-first-run','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port+route],{stdio:'ignore'});
 children.push(c);
 c.on('error',err=>finish(false,String(err)));
 c.on('exit',()=>{fs.rmSync(profile,{recursive:true,force:true,maxRetries:5}); if(!done)finish(false,'browser quit before test result');});
};
const server=http.createServer((req,res)=>{
 if(req.url==='/fixture-transfer'){res.end(transfer);return;}
 if(['/result','/profile-result'].includes(req.url)&&req.method==='POST'){
  let buf='';req.on('data',d=>{buf+=d});req.on('end',()=>{
   res.end('ok');const r=JSON.parse(buf);
   if(!r.ok){finish(false,JSON.stringify(r,null,2));return;}
   if(req.url==='/result'){tests=r.tests;transfer=r.transfer;browser('/profile-b');return;}
   tests.push('second Chrome profile imports snapshot without sharing browser storage');
   finish(true,JSON.stringify({ok:true,tests},null,2));
  });return;
 }
 if(req.url==='/test.js'){res.setHeader('content-type','application/javascript');res.end(scripts);return;}
 res.setHeader('content-type','text/html');res.end('<!doctype html><meta charset=utf-8><script src=/test.js></script>');
});
server.listen(0,'127.0.0.1',()=>{
 browser('/');
 timeout=setTimeout(()=>finish(false,'browser did not send test result'),30000);
});

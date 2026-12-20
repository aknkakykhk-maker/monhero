'use strict';
// Local disposable Chromium, all game bytes from exactly one pinned git object.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process');
const {chromium}=require('playwright');
const repo=path.resolve(process.argv[2]||'.'),pin='7cd365384c19a5ce04fce1b69aa2861641372e1c';
const read=name=>cp.execFileSync('git',['-C',repo,'show',pin+':monster-hero/'+name],{encoding:'utf8',maxBuffer:60e6});
const body=read('game-system.compiled.js'),cut=body.indexOf("const rootEl = document.getElementById('root')");
if(cut<=0)throw Error('compiled root marker missing');
const scripts=[...read('index.html').matchAll(/<script\b[^>]*\bsrc="([^"#?]+)(?:\?[^"]*)?"[^>]*>/g)].map(m=>m[1]).filter(s=>/^(vendor|data)\//.test(s));
const html='<!doctype html><meta charset="utf-8"><div id="root"></div>'+scripts.map(s=>'<script src="/'+s+'"></script>').join('')+'<script src="/kernel.js"></script><script src="/candidate.js"></script>';
const src=new Map(scripts.map(s=>['/'+s,read(s)]));
src.set('/kernel.js',body.slice(0,cut));
src.set('/candidate.js',['result-acceptance.js','test-browser.js'].map(p=>fs.readFileSync(path.join(__dirname,p),'utf8')).join('\n'));
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://127.0.0.1').pathname;
 if(req.method!=='GET'){res.writeHead(405).end();return;}
 if(u==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'}).end(html);return;}
 if(!src.has(u)){res.writeHead(404).end();return;}
 res.writeHead(200,{'content-type':'text/javascript;charset=utf-8'}).end(src.get(u));
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const context=await browser.newContext({serviceWorkers:'block',timezoneId:'Asia/Tokyo'});
  await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
  const pages=async()=>{const p=await context.newPage();await p.clock.setFixedTime(new Date('2026-12-20T01:00:00Z'));await p.goto(base,{waitUntil:'load'});return p;};
  const first=await pages();
  const prepared=await first.evaluate(()=>window.testDurableAcceptancePre());
  await first.close();
  const a=await pages(),b=await pages(); // competing tabs share one act of acceptance
  const two=await Promise.all([a.evaluate(input=>window.testDurableAcceptanceDuplicate(input),prepared.parallel),
                               b.evaluate(input=>window.testDurableAcceptanceDuplicate(input),prepared.parallel)]);
  two.sort();if(two.join(',')!=='accepted,duplicate')throw Error('cross-tab admission accepted twice');
  await a.close();await b.close();
  const reopened=await pages(); // fresh JS, no references to completing pages
  const recovered=await reopened.evaluate(x=>window.testDurableAcceptanceResume(x),prepared.resume);
  console.log(JSON.stringify({base:pin,...prepared.report,parallelTabs:two,recovered},null,2));
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});

'use strict';
// 現行の家で、けんか中の「きき・きゅうこ」が居間で離れて座る場合を測る。
// 場面は既存の life-rel-browser-check から読み出す。実行はテスト用のコンテキスト内だけ。
const {browser,boot}=require('./common.cjs');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const src=fs.readFileSync('tools/assistant/life-rel-browser-check.js','utf8');
const startAt=src.indexOf('const stage = (page, kind)'),endAt=src.indexOf('}, kind);',startAt);
assert(startAt>0&&endAt>startAt);
const stage=Function(src.slice(startAt,endAt+9)+'\nreturn stage')();
function measure(){
 const get=s=>document.querySelector(s);
 const box=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height]};
 const overlap=(a,b)=>[0,1].map(i=>Math.min(a[i]+a[i+2],b[i]+b[i+2])-Math.max(a[i],b[i]));
 const b=get('[data-assistant-life-board]'), board=box(b), living=box(get('[data-assistant-life-living]'));
 const item=b.querySelector('[data-assistant-life-board-item]'),door=box(get('.mhl-door')),label=box(get('[data-assistant-life-living-name]'));
 const range=document.createRange();range.selectNodeContents(item);
 const text=box(range), cut=text[1]+text[3]>box(item)[1]+box(item)[3]+1||item.scrollWidth>item.clientWidth+1||item.scrollHeight>item.clientHeight+1;
 const seated=[...document.querySelectorAll('[data-assistant-life-rel-sit]')].map(e=>{
   const face=box(e),badge=box(e.querySelector('i'));
   return {person:e.dataset.assistantLifeRelSit,face,badge,board:overlap(face,board),door:overlap(face,door),label:overlap(face,label),badgeLabel:overlap(badge,label),text:overlap(face,text)};
 });
 return {board,living,door,label,text,cut,seated};
}
async function run(b,w,h){
 const s=await boot(b,{w,h,out:path.resolve(process.env.OUT||__dirname,'sit-'+w+'x'+h)});
 const {p,log,wait,start,save,close,snapshot}=s;
 try{
  await start();await wait('[data-assistant-life-board]');
  await p.evaluate(()=>assistantLifeDiaryAdd('ききが ピクシーを 好きになってきたみたい',['kiki'],{kind:'note',now:Date.parse('2026-12-20T19:22:00+09:00')}));
  await wait('[data-assistant-life-board-item]');await stage(p,'living');
  await wait('[data-assistant-life-rel-sit]');await p.locator('[data-assistant-life-board]').scrollIntoViewIfNeeded();
  await snapshot('living');
  log.actual=await p.evaluate(measure);
  console.log('顔と掲示板・扉',w,h,log.actual.seated.map(x=>[x.person,x.board,x.door,x.text]),log.actual.cut);
  assert.equal(log.actual.seated.length,2);
  if(process.env.INSTALLED){
   const {seated,living,cut}=log.actual;
   assert.equal(cut,false);
   for(const player of seated){
    for(const k of ['board','door','label','badgeLabel','text'])assert(player[k].some(x=>x<=0),player.person+' '+k);
    assert(player.face[0]>=living[0]&&player.face[0]+player.face[2]<=living[0]+living[2]);
   }
   assert(seated[1].face[0]-seated[0].face[0]>=living[2]*.25);
  }
  log.complete=true;
 }catch(e){log.failed=e.stack?.slice(0,500);console.log('ERR',w,h,log.failed.slice(0,210));await snapshot('stop').catch(()=>{});}
 finally{save();await close()}
 if(!log.complete||log.errors.length||log.responses.length)process.exitCode=1;
}
(async()=>{const b=await browser();try{for(let v of (process.env.VIEWS||'320x568,390x844,844x390').split(','))await run(b,...v.split('x').map(Number))}finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});

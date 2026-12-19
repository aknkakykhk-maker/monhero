'use strict';
// Run from d8363a4 repo root. No builds, writes or browser launch.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const apply=require('./variants.cjs'),instrument=require('./measure.cjs');
const files={map:'80-screen-rhythm-quest',tavernCall:'80-screen-rhythm-quest',tavernLoad:'15-dye-and-art',gear:'39-beat-quest-gear-ui'};
const src=k=>'monster-hero/src/parts/'+files[k]+'.jsx';
const read=file=>fs.readFileSync(file,'utf8');
const modified={};
for(const k in files)modified[k]=apply(read(src(k)),k,true);

// Validate each unified diff against both the source and browser experiment's JSX substitutions.
for(const [name,keys] of Object.entries({map:['map'],tavern:['tavernLoad','tavernCall'],gear:['gear']})){
 const chunks=read(__dirname+'/'+name+'.patch').trimEnd().split(/^--- a\//m).slice(1);
 assert.equal(chunks.length,keys.length);
 for(const [i,k] of keys.entries()){
  const lines=chunks[i].split('\n'),path=src(k);
  assert.equal(lines.shift(),path);assert.equal(lines.shift(),'+++ b/'+path);
  const old=read(path).split('\n'),out=[];let cursor=0;
  for(let j=0;j<lines.length;){
   const m=/^@@ -(\d+),(\d+) \+(\d+),(\d+) @@/.exec(lines[j++]);
   assert(m);const start=+m[1]-1,end=start+(+m[2]);
   out.push(...old.slice(cursor,start));cursor=start;
   assert.equal(out.length,+m[3]-1);
   while(cursor<end||out.length<+m[3]-1+(+m[4])){
    const line=lines[j++];assert.notEqual(line,undefined);
    const tag=line[0]||' ';assert(' +-'.includes(tag));
    if(tag!=='+')assert.equal(old[cursor++],line.slice(1));
    if(tag!=='-')out.push(line.slice(1));
   }
   if(lines[j]==='')j++;
  }
  out.push(...old.slice(cursor));assert.equal(out.join('\n')===modified[k],true,k);
 }
}
const text=read('monster-hero/game-system.compiled.js');
for(const v of ['base','trial'])new vm.Script(instrument(text,v));

const decl=modified.map.match(/const mapArtReady = .*/)[0];
function mapReady(p,fail,chPick,count){return vm.runInNewContext(decl+' mapArtReady',{p,fail,chPick,chList:Array(count)})}
assert(mapReady(null,false,null,1));assert(!mapReady(null,false,null,5));assert(mapReady({},false,null,5));
assert(mapReady(null,true,null,5));assert(mapReady(null,false,2,5));

const hook=modified.gear.split('  const bagRef = ')[1].split('  const [pick, setPick]')[0];
function observe(fail){
 const urls=[],pending=[],removed=[],imgs=['one','two','three'].map(src=>({
  dataset:{bqBagArt:src},hasAttribute:name=>name==='src'&&urls.includes(src),set src(v){urls.push(v)}
 }));
 let disconnected=0,cb,cleanup;
 const root={querySelectorAll:q=>{assert.equal(q,'img[data-bq-bag-art]:not([src])');return imgs},contains:i=>imgs.includes(i)};
 const React={useRef:()=>({current:root}),useLayoutEffect:f=>{cleanup=f()}};
 class IntersectionObserver{
  constructor(fn,opts){cb=fn;assert.equal(opts.root,root);assert.equal(opts.rootMargin,'144px 0px');if(fail==='create')throw Error()}
  observe(el){if(fail==='observe')throw Error();pending.push(el)}
  unobserve(el){removed.push(el)}
  disconnect(){disconnected++}
 }
 vm.runInNewContext('const bagRef = '+hook,{React,IntersectionObserver});
 if(fail){assert.deepEqual(urls,['one','two','three']);assert.equal(disconnected,fail==='observe'?1:0);return}
 assert.equal(pending.length,3);assert.equal(urls.length,0);
 cb([{isIntersecting:true,target:imgs[2]},{isIntersecting:false,target:imgs[1]},{isIntersecting:true,target:{}}]);
 assert.deepEqual(removed,[imgs[2]]);assert.deepEqual(urls,['three']);
 cb([{isIntersecting:true,target:imgs[2]}]);assert.deepEqual(urls,['three']);
 cleanup();assert.equal(disconnected,1);
}
observe();observe('create');observe('observe');

async function bake(hasBase,bitmap,dyed,fail){
 const loads=[],drawn=[],closed=[];
 const window=bitmap?{createImageBitmap:async img=>({url:img.url,close(){closed.push(img.url)}})}:{};
 const ctx={clearRect(){},drawImage(){}};
 const env={
  window,document:{createElement:()=>({getContext:()=>ctx})},
  MASU_COLOR_REGION_HUES:{m:[0]},MASU_COLOR_FALLBACK_REGION:{},_dyeColorsForArt:()=>dyed?['red']:[],
  _loadDyeArtImage:async url=>{loads.push(url);return {url}},
  _drawContain:(_,im)=>{drawn.push(im.url);if(fail)throw Error('fake draw error')},
  getDyeRegionMasks:()=>['mask'],getRecoloredImage:()=>'dyed',colorAlphaOf:()=>100,
  _dyeBlobRetain(){},_dyeBlobRelease(){}
 };
 const fn=modified.tavernLoad.split('const _bakeDyedMonsterCanvasRaw = ')[1].split('\n};')[0]+'\n}';
 const raw=vm.runInNewContext('('+fn+')',env);
 const result=await raw({baseId:'m',src:'original',loadedBase:hasBase?{url:'original'}:undefined},64);
 const expected=dyed&&!fail?['original','dyed','mask']:['original'];
 assert.deepEqual(drawn,expected);
 assert.deepEqual(loads,expected.slice(hasBase?1:0));
 assert.deepEqual(closed,bitmap?expected:[]);
 if(fail)assert.equal(result,null);else assert.equal(result.width,64);
}
(async()=>{
 for(const hasBase of [true,false])for(const bitmap of [true,false])for(const dyed of [true,false])for(const fail of [true,false])await bake(hasBase,bitmap,dyed,fail);
 console.log('OK: 3 patches, 2 JS responses, 5 map cases, 3 observer cases, 16 face/canvas cases');
})().catch(e=>{console.error(e);process.exitCode=1});

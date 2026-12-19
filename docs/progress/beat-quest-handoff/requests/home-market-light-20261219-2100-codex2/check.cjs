'use strict';
// Apply only these hunks to in-memory copies. No file writes, network, persistence or purchase flow.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(file,'utf8');
const orig=new Map(),changed=new Map();
for(const name of ['home','moo','market','shape']){
  const patch=read(path.join(__dirname,name+'.patch'));
  for(const part of patch.split(/^--- a\//m).slice(1)){
    const file=part.split('\n')[0],src=read(file);
    assert(file.startsWith('monster-hero/src/parts/'));
    orig.set(file,src);
    let text=changed.get(file)||src;
    for(const hunk of part.split(/^@@ [^\n]+? @@\n/m).slice(1)){
      const lines=hunk.slice(0,-1).split('\n');
      const without=mark=>lines.filter(x=>!x.startsWith(mark)).map(x=>x.slice(1)).join('\n');
      const a=without('+'),b=without('-');
      // The two HOME components have identical snippets at first render.
      const position=text.indexOf(a);
      assert(position>=0, a);
      text=text.slice(0,position)+b+text.slice(position+a.length);
    }
    changed.set(file,text);
  }
}
const get=(file,after=true)=>(after?changed:orig).get('monster-hero/src/parts/'+file+'.jsx');
function slice(text,first,last){
  const i=text.indexOf(first),j=text.indexOf(last,i);
  assert(i>=0&&j>i,first+' / '+last);
  return text.slice(i,j);
}
const app=get('60-app');
const qtext=slice(get('20-market-notices-help'),'const imagePreloadQueue =','const IMAGE_KEEP_MAX');
const effect=slice(app,"    if (bootPhase !== 'GAME' || gameState !== 'HOME') return;\n    const rankingEntries", '  }, [bootPhase, gameState, localRankings');
const images=[],loading=[],jobs=[],timers=new Map();
let next=0;
const ctx=vm.createContext({
  window:{requestIdleCallback:f=>jobs.push(f),setInterval:()=>42,clearInterval(){}},document:{images:[]},
  Image:class {set src(url){images.push(url);loading.push(this)}},
  setTimeout(f,ms){timers.set(++next,{f,ms});return next},clearTimeout(k){timers.delete(k)},
  bootPhase:'GAME',gameState:'HOME',localRankings:{},breederRankingPool:{},bondLevelRows:[],bondRankingData:{},
  breederIconOptions:()=>[{src:'face'}],ownedMarketIcons:[],expandOwnedMarketIcons:()=>[],
  monsterRosterIds:['a','masu:42'],masuMons:[{id:42,baseId:'b'}],unlockedMonsterIds:['a','c'],
  ALL_PLAYER_MONSTERS:Object.fromEntries(['e','d','c','b','a'].map(id=>[id,{imgUrl:id,iconUrl:id+'-icon',debugOnly:id==='e'}]))
});
const [q,enter]=vm.runInContext(qtext+';[imagePreloadQueue,()=>{'+effect+'}]',ctx);
const drain=()=>{
  let guard=100;
  while(jobs.length||loading.length){
    assert(--guard>0);
    if(jobs.length)jobs.shift()();else loading.shift().onload();
  }
};
function delay(){
  assert.equal(timers.size,1);
  const [[id,{f,ms}]]=timers;
  assert.equal(ms,15000);timers.delete(id);f();
}
q.add('urgent',{urgent:true});drain();assert.deepEqual(images,['urgent']);
let leave=enter();drain();assert.deepEqual(images,['urgent','face']);
leave();assert.equal(timers.size,0);
leave=enter();delay();leave();drain();assert.deepEqual(images,['urgent','face']);
leave=enter();jobs.shift()();leave();drain();assert.deepEqual(images,['urgent','face','a']);
leave=enter();delay();drain();leave();
assert.deepEqual(images,['urgent','face','a','a-icon','b','b-icon','c','c-icon','d','d-icon']);
assert.equal(timers.size,0);
console.log('HOME OK: urgent at title, 15 s delay, cancellation, paused while idle or in flight, resume, order, duplicate and debug exclusion.');
const homes=get('69-screen-home');
const init=homes.split('const [homeSceneShape,setHomeSceneShape]=').slice(1).map(s=>s.split(';')[0]);
assert.equal(init.length,2);
for(const src of init){
  for(const [innerWidth,innerHeight,wanted] of [[390,844,'portrait'],[844,390,'wide'],[768,1024,'portrait'],[1300,800,'portrait']]){
    const actual=vm.runInNewContext(src,{window:{innerWidth,innerHeight},React:{useState:f=>f()}});
    assert.equal(actual,wanted);
  }
}
const before=get('69-screen-home',false);
assert.equal(homes.split('const measure=()=>{const w=el.clientWidth').length,3);
assert.deepEqual(homes.match(/const measure=\(\)=>\{const w=el.clientWidth[^\n]+/g),before.match(/const measure=\(\)=>\{const w=el.clientWidth[^\n]+/g));
for(const onboarded of [false,true]){
  let count=0;
  const fn=vm.runInNewContext(slice(app,'  const prepareGameEntry =','  const startGame =')+';prepareGameEntry',{onboarded,MOO_FULL:'moo',Image:class {set src(u){assert.equal(u,'moo');count++}}});
  fn();assert.equal(count,onboarded?0:1);
}
console.log('HOME OK: both shape initializers, identical resize logic, Moo retained only on fresh profile flow.');
const market=vm.createContext({RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS:[],RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS:[],RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS:[]});
for(const name of ['images/images-ally','ally-monsters','breeder','assistants'])vm.runInContext(read('monster-hero/data/'+name+'.js'),market);
const members=vm.runInContext('BREEDER_MARKET_ITEMS.length',market);
const queries=[null,'diamond','breeder','exchange','event','card'];
const countIconItem=vm.runInContext('BREEDER_MARKET_ITEMS.filter(item=>item.type==="icon"&&item.shop!==false).length',market);
const fns=[false,true].map(after=>{
  const block=slice(get('55-screen-breeder-market',after),'  const marketItems = ','  // ビートP交換所のアイテムと強化素材');
  const src=block.replace('icons.find(m=>m.id===id)','icons.find(m=>{comparisons++;return m.id===id})');
  return vm.runInContext(`(marketSection,tab,perk)=>{
    let comparisons=0;
    const marketTab=tab,sectionTabs={[marketSection]:tab};
    const perkToday=perk?{itemId:BREEDER_MARKET_ITEMS.find(x=>x.shop!==false&&x.type==='disc').id,discountedCost:123}:null;
    ${src}
    const visible=marketSection==='breeder'?[breederTab,breederTabItems,SECTION_TABS.breeder]
      :marketSection==='diamond'?[activeDiamondTab,diamondItems,diamondTabs]
      :marketSection==='exchange'?[exchangeTab,itemExchangeItems,SECTION_TABS.exchange]
      :marketSection?[SECTION_TABS[marketSection],marketItems]:[];
    return {values:JSON.stringify([visible,marketSection&&marketItems]),comparisons,n:marketItems.length,frames:giftFrameItems.length};
  }`,market);
});
let n=0;
for(const section of queries)for(const tab of ['disc','face','assist','frame','item','costume','proof','psyche','bad'])for(const perk of [false,true]){
  const [a,b]=fns.map(fn=>fn(section,tab,perk));
  assert.equal(a.values,b.values,section+' '+tab+' '+perk);
  if(section!=='breeder')assert.equal(b.comparisons,0);
  if(section===null)assert.equal(b.n,0);
  n++;
}
const [a,b]=fns.map(fn=>fn(null,'face',false));
assert(a.comparisons>0);
const [giftA,giftB]=fns.map(fn=>fn('breeder','frame',false).frames);
assert(giftA>0&&giftA===giftB&&b.frames===0);
console.log('Market gift frames OK:',giftA,'in breeder shop and none at the entrance');
console.log('Market OK:',n,'cases with real item data. Items',members,'/ icons on sale',countIconItem,'/ top eligible rows',a.n,'->',b.n,'/ icon ID comparisons per top render',a.comparisons,'->',b.comparisons);

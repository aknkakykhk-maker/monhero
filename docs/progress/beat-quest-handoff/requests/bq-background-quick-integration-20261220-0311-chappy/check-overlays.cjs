'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const parts=path.join(path.resolve(process.argv[2]||'.'),'monster-hero','src','parts');
const read=f=>fs.readFileSync(path.join(parts,f),'utf8');
const a=read('60-app.jsx'),b=read('80-screen-rhythm-quest.jsx'),g=read('39-beat-quest-gear-ui.jsx');
const grab=(s,p)=>{const m=s.match(p);assert.ok(m,p.toString());return m[0];};
const hook=grab(b,/const useBeatQuestQuickBlock = \(blocked\) => \{[\s\S]*?\n\};/);
const lines={
  map:grab(b,/useBeatQuestQuickBlock\(!p[\s\S]*?\);/),
  coach:grab(b,/useBeatQuestQuickBlock\(!!show\);/),
  intro:grab(b,/useBeatQuestQuickBlock\(step >= 0\);/),
  gear:grab(g,/useBeatQuestQuickBlock\(\(view[\s\S]*?\);/),
};
const fence=grab(a,/  const bqQuickScheduledOk = \(epoch\) => \{[\s\S]*?\n  \};/);
let pending, cleanup, prev=Symbol('unmounted');
const c={
  BEAT_QUEST_BG_QUICK_RELEASE:true,bqQuickV1On:()=>true,bqQuickStoreReady:()=>true,bqQuickEpochRef:{current:1},
  bqQuickBusyRef:{current:0},bqQuickOverlayRef:{current:false},bqQuickAreaRef:{current:'map'},autoRepeatRef:{current:true},debugBattle:false,
  document:{hidden:false}, gameStateNowRef:{current:'RHYTHM_QUEST'},
  React:{useLayoutEffect:(fn,dep)=>{pending=[fn,dep[0]];}}
};
c.BEAT_QUEST_QUICK_BRIDGE={hold:()=>{
  c.bqQuickBusyRef.current++;c.bqQuickEpochRef.current++;
  return ()=>{c.bqQuickBusyRef.current--;c.bqQuickEpochRef.current++;};
}};
vm.createContext(c);
vm.runInContext(hook+fence+'this.f=bqQuickScheduledOk;',c);
function mount(type,state){
  if(cleanup)cleanup();
  cleanup=null;prev=Symbol('unmounted');c.bqQuickAreaRef.current=type==='gear'?'gear':'map';
  render(type,state);
}
function render(type,state){
  Object.assign(c,state);vm.runInContext(lines[type],c);
  const [fn,value]=pending;
  if(value!==prev){if(cleanup)cleanup();cleanup=fn();prev=value;}
}
const gate=()=>c.f(c.bqQuickEpochRef.current);
const map={p:{},fail:false,trainFailed:false,adventureTechOpen:false,last:null};
mount('map',map);assert.equal(gate(),true);
const queued=c.bqQuickEpochRef.current;
render('map',{adventureTechOpen:true});assert.equal(gate(),false);assert.equal(c.f(queued),false);
render('map',{adventureTechOpen:false});assert.equal(gate(),true);assert.equal(c.f(queued),false);
render('map',{p:null});assert.equal(gate(),false);
render('map',{p:{}});assert.equal(gate(),true);
console.log('OK plain map -> technique overlay / load failure -> map');
const gear={view:'loadout',pick:'',detail:'',filterOpen:false,weaponTechOpen:false,salv:null,salvSure:false,commitBusy:false};
mount('gear',gear);assert.equal(gate(),true);
for(const [key,value] of Object.entries({view:'forge',pick:'weapon',detail:'uid',filterOpen:true,weaponTechOpen:true,salv:[],salvSure:true,commitBusy:true})){
  render('gear',{[key]:value});assert.equal(gate(),false,key);
  render('gear',gear);assert.equal(gate(),true,key);
}
render('gear',{view:'inv'});assert.equal(gate(),true);
mount('map',map);assert.equal(gate(),true);
console.log('OK plain gear -> all eight closed reasons -> plain gear -> map');
mount('coach',{show:null});assert.equal(gate(),true);
render('coach',{show:{step:'gear'}});assert.equal(gate(),false);
render('coach',{show:null});assert.equal(gate(),true);
mount('intro',{step:0});assert.equal(gate(),false);
render('intro',{step:1});assert.equal(gate(),false);
render('intro',{step:-1});assert.equal(gate(),true);
console.log('OK shared coach and training intro -> visible/hidden');

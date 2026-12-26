// おまかせ育成: いま(最後に配る)と、4ターンごとに能力ポイントを配る案の勝率。node d1.js <方針> <配り方 none|mid> <回数>
const {parentPort,workerData,Worker,isMainThread}=require('worker_threads');
const R='/home/user/monhero/tools/';
if(isMainThread){(async()=>{const N=+process.argv[2]||50;const jobs=[];for(const pol of ['atk','def','bal'])for(const mode of ['none','mid4','mid1'])for(let a=0;a<N;a+=25)jobs.push({pol,mode,a,b:Math.min(N,a+25)});const out={};
 const one=()=>new Promise(res=>{const j=jobs.shift();if(!j)return res();const w=new Worker(__filename,{workerData:j});w.on('message',m=>{const o=out[j.pol+' '+j.mode]=out[j.pol+' '+j.mode]||{};for(const k in m){if(k==='zz一番高い'){o[k]=o[k]||[0,1];o[k][0]=Math.max(o[k][0],m[k][0]);continue}o[k]=o[k]||[0,0];o[k][0]+=m[k][0];o[k][1]+=m[k][1]}});w.on('error',e=>console.log('ERR',e.message));w.on('exit',()=>res(one()))});
 await Promise.all([1,2].map(one));for(const k of Object.keys(out).sort())console.log(k,Object.keys(out[k]).sort().map(x=>`${x} ${out[k][x][0]}/${out[k][x][1]}`).join('  '))})()}
else{const fs=require('fs'),vm=require('vm');const {SUC}=require(R+'success/load').load();const {engine,catalog}=require(R+'masmon-battle/load.js').load();const GAME=require(R+'success/game-fight.js').makeGameFight(catalog);
 const ctx=vm.createContext({JSON,Math,Object,Array,Number,String,Boolean,Set});vm.runInContext(fs.readFileSync(R+'../monster-hero/src/parts/56-monsuc-omakase-ai.jsx','utf8')+'\nglobalThis.__o={msxOmaPlay,MSX_OMA_PLANS:typeof MSX_OMA_PLANS!=="undefined"?MSX_OMA_PLANS:null};',ctx);
 const {pol,mode,a,b}=workerData;const every=mode==='mid4'?4:mode==='mid1'?1:0;const st={};
 const U=every?{...SUC,endTurn:(s)=>{const r=SUC.endTurn(s);if(r&&r.state&&!r.state.over&&r.state.turn%every===0){const y=SUC.autoPts(r.state);if(y&&y.state)r.state=y.state}return r}}:SUC;
 for(let i=a;i<b;i++){const s0=SUC.newRun({id:`success-review-${i}`,species:'Mocchi',aid:'mua',team:[],aidBondLv:1,assistFit:true,rankBeta3:true,rankBeta4:true,uketsugu3:true,hpAssist3:true,aidSkill3:true,aidSkill2:true,muaHalf:true});
  const r=ctx.__o.msxOmaPlay(U,s0,{policy:pol,fight:(s)=>{const f=GAME.msxR3Fight(engine,SUC,{s,nick:''});const bt=s.battle;const k=`${bt.kind}${bt.kind==='cup'?'':'-'+SUC.periodOf(s.turn).key}${bt.round?'-'+bt.round:''}${bt.retry?'-再':''}`;(st[k]=st[k]||[0,0])[1]++;if(f&&f.won)st[k][0]++;if(!f)(st['計算できず']=st['計算できず']||[0,0])[1]++;return f}});
  const p=SUC.evaluate(r.s).power;(st['zz一番高い']=st['zz一番高い']||[0,1]);st['zz一番高い'][0]=Math.max(st['zz一番高い'][0],p);(st['zz総合力(合計/回)']=st['zz総合力(合計/回)']||[0,0]);st['zz総合力(合計/回)'][0]+=p;st['zz総合力(合計/回)'][1]++}
 parentPort.postMessage(st)}

'use strict';
// node tournament-check.cjs <monhero root> [compare Baseline.json].
// Uses the real game input → engine.simulate / createMatch → settle → save normalization.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto');
const root=path.resolve(process.argv[2]||'.'), at=(n)=>path.join(root,n), {load, depsFor, sliceConst}=require(at('tools/success/load.js'));
const d=load().deps, D=depsFor(d), {engine}=require(at('tools/masmon-battle/load.js')).load();
const read=p=>fs.readFileSync(at(p),'utf8'), src=n=>read('monster-hero/src/parts/'+n);
const gate=read('monster-hero/data/ally-monsters.js').match(/var FLORIEL_OPEN\s*=\s*(true|false);/)[1]==='true'; assert(gate,'test the real published configuration');
const ctx=vm.createContext({FLORIEL_OPEN:gate});
for (const [k,f] of [['MONSTER_TYPE_OF','32-tactics-units.jsx'],['MONSTER_LINEAGE_MAP',null],['AMG_APT','56-assistant-life-masmon-grow.jsx'],['AMG_INIT','56-assistant-life-masmon-grow.jsx']]) {
 vm.runInContext(sliceConst(f?src(f):read('monster-hero/data/lineages.js'),k)+';globalThis["_'+k+'"]='+k,ctx);
}
D.types=ctx._MONSTER_TYPE_OF; D.lineage=ctx._MONSTER_LINEAGE_MAP; D.apt=ctx._AMG_APT;D.init=ctx._AMG_INIT;
Object.assign(ctx,{MASMON_CALC:d.MASMON_CALC, ALL_PLAYER_MONSTERS:D.monsters, ASSISTANT_MASMON_TECHS:D.techs,
 MONSUC_REGULARS:d.MONSUC_REGULARS,MONSUC_REGULAR_CUPS:d.MONSUC_REGULAR_CUPS, MONHERO_SUCCESS:require(at('monster-hero/data/monhero-success.js')),
 MONHERO_SUCCESS_ARC:D.arc,MONHERO_SUCCESS_ASSIST:D.assist,MONHERO_SUCCESS_EVENTS:D.events, MONHERO_SUCCESS_SCRIPT_ENGINE:{},successHomeScene:()=>{}, console});
ctx.window=ctx;ctx.document={};
vm.runInContext(sliceConst(read('monster-hero/data/ally-monsters.js'),'HERO_ATK_NAMES')+';globalThis.__normal=HERO_ATK_NAMES;',ctx);
ctx.RELEASE_FLAGS={monsucMoveAttack:/monsucMoveAttack:\s*true/.test(src('17-release-changelog-login-missions.jsx'))};
let engData={ALL_PLAYER_MONSTERS:D.monsters,ASSISTANT_MASMON_TECHS:D.techs};
const proj=x=>JSON.parse(JSON.stringify(x)),hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
(async()=>{
const store=src('56-monhero-success-store.jsx');let loader=store.slice(0,store.indexOf('// ---- 正規化')); vm.runInContext(loader+'\n;globalThis.loadCore=msxLoad;',ctx);
let result=await ctx.loadCore();assert(result&&result.SUC);const S=result.SUC;
const cup=src('56-monhero-success-cup.jsx'),r3=src('56-monhero-success-r3-store.jsx');
ctx.ambwTechTable=()=>D.techs;ctx.msxMonName=id=>id;ctx.ambwFramesOf=()=>[];
if(cup.includes('const monsucBattleCatalog =')) vm.runInContext(sliceConst(cup,'monsucBattleCatalog'),ctx);
vm.runInContext(['let msxR3CatCache = null;',sliceConst(cup,'MONSUC_MATCH_RULE'),sliceConst(cup,'monsucMoveAtkOn'),sliceConst(cup,'monsucMoveAtkRule'),...['MSX_R3_GEAR','msxR3Catalog','msxR3BoostOn','msxR3TechGear','msxR3Fight'].map(k=>sliceConst(r3,k)),'globalThis.catalogOf=msxR3Catalog;globalThis.realFight=msxR3Fight;'].join('\n'),ctx);
const cat=ctx.catalogOf(engine,S),GAME={msxR3Fight:ctx.realFight};
const neutral=engine.buildCatalog(engData); for(const k of Object.keys(neutral.species).filter(k=>k!=='Floriel'))assert.deepEqual(proj(cat.species[k]),proj(neutral.species[k]));
const toDebut=(spec,seed)=>{let s=S.newRun({id:seed,species:spec,aid:'mua',team:[]});for(let i=0;i<5&&!s.battle;i++){const t=S.act(s,{kind:'train',stat:['wise','hit','life','eva','wise'][i]});assert(t.out.ok);s=S.endTurn(t.state).state;}assert.equal(s.battle?.kind,'debut');return s;};
const reg=d.MONSUC_REGULARS,cups=d.MONSUC_REGULAR_CUPS;for(const k of Object.keys(cups)){assert.equal(reg.filter(r=>r.cup===k).length,4);assert.equal(reg.filter(r=>r.cup===k&&r.champ).length,1);}
const originalRuns={},regularOpp={}, trials=24, sample={};
for(const spec of ['Mocchi','Illumine','Ark','Floriel']){
 let win=0,min=1e9,max=0,sum=0,wSample,lSample,shape,old={};
 for(let i=0;i<trials;i++){
 const seed='floriel-début-'+i, s=toDebut(spec,seed),br=S.bracketOf(s),f=GAME.msxR3Fight(engine,S,{s,nick:s.species});assert.equal(br.entrants.length,8);assert(br.entrants[0].you&&br.entrants[0].species===s.species);
 assert(f.r&&f.input&&f.opp&&f.r.log.length>0);assert.equal(f.teamA.members[0].species,s.species);const mm=engine.createMatch({...f.input,trace:true,control:{A:"human"}});assert(mm.pending());mm.auto('A');mm.auto('B');assert(mm.done());assert.equal(mm.result().winner,f.r.winner);let z=S.settle(s,[f.won],f.use);assert(z.out.ok);assert.equal(z.out.won,f.won);assert.equal(z.state.battle,null);assert.equal(z.state.log.wins,f.won?1:0);assert.equal(z.state.log.losses,f.won?0:1);const re=S.restore(proj(z.state));assert.equal(re.species,s.species);assert.equal(re.log.wins,z.state.log.wins);assert.deepEqual(proj(re.wonNow),proj(z.state.wonNow));
 let before=S.newRun({id:seed,species:spec,aid:'mua'});const total=S.sumOf(s.stats);sum+=total;min=Math.min(min,total);max=Math.max(max,total);
 win+=Number(f.won);old[i]=hash([s.stats,f.opp,f.r.winner,f.r.log,z.out,z.state.wonNow,z.state.stats,z.state.fame,z.state.log]);const obj={seed,foe:f.opp.name,foeSpecies:f.opp.species,foeSum:f.opp.sum,winner:f.r.winner,turn:s.turn,turnAfter:z.state.turn,fame:z.out.prize,tickets:z.state.tickets,logEvents:f.r.log.length,used:f.use};if(!wSample&&f.won)wSample=obj;if(!lSample&&!f.won)lSample=obj;
 if(!i){const match={};for(const sys of ['supporter','attacker','tank','shadow','dist0','dist1','dist2','dist3'])match[sys]=S.canEnter({...s,turn:12},{sys,star:1}).ok;shape={real:s.species,startST:before.stats,startSum:S.sumOf(before.stats),initialTechs:before.techs,catalog:cat.species[s.species].techs.map(t=>t.id),turn5:s.stats,grades:S.aptGradesOf(s),classEligibility:match,growth:before.type};}
 }
 sample[spec]={...shape,trials,wins:win,losses:trials-win,minTurn5Sum:min,maxTurn5Sum:max,meanTurn5Sum:sum/trials,wSample,lSample};originalRuns[spec]=hash(old);
}
for (const c of Object.keys(cups)){const all=[];for(let i=0;i<12;i++){let s=S.newRun({id:'floriel-cup-'+i,species:'Illumine',aid:'mua'});s.turn=14;for(const reroll of [0,1]){s.battle={kind:'cup',id:'junior:7:'+c+':1',sys:c,star:1,round:0,reroll};let opp=S.opponents(s)[0];all.push([opp.name,opp.species,opp.stats,opp.pop,opp.loy,opp.techs,opp.tactics]);}}regularOpp[c]=hash(all);}
let all18, friend;
if (sample.Floriel.real==='Floriel'){
 const valid=[...ctx.__normal.Floriel,...D.monsters.Floriel.unique.names];assert.equal(new Set(valid).size,18);
 assert.deepEqual([...cat.species.Floriel.techs.map(t=>t.name)].sort(),valid.slice().sort());
 const skills=S.techsOf('Floriel');all18=[];
 for(const row of skills){
  let ev;for(let i=0;i<24&&!ev;i++){let s=toDebut('Floriel','isolated-'+i);s.techs=[row.id];s.mastery={[row.id]:0};
   const f=GAME.msxR3Fight(engine,S,{s,nick:'Floriel'});assert.equal(f.input.teamA.members[0].techs[0],row.id);
   ev=f.r.log.find(e=>e.ev==='tech'&&e.side==='A'&&e.name===row.name);
  }assert(ev,'attack did not occur: '+row.id+' '+row.name);all18.push([row.id,row.name,ev.move]);}
 let rv={name:'大会検査用',species:'Floriel',id:'friend:test:0:Floriel',kind:'friend',stats:sample.Floriel.startST,
  techs:skills.slice(0,2).map(t=>t.id),mastery:Object.fromEntries(skills.slice(0,2).map(t=>[t.id,80]))};let s=S.newRun({id:'rv',species:'Mocchi',aid:'mua',rivals:[rv]});s.turn=14;s.battle={kind:'cup',id:'junior:7:normal:2',sys:'normal',star:2,rival:rv,round:0};
 const f=GAME.msxR3Fight(engine,S,{s}); assert.equal(f.opp.species,'Floriel');assert.equal(f.teamB.members[0].species,'Floriel');assert(f.teamB.members[0].techs.includes(rv.techs[0]));let z=S.settle(s,[f.won],f.use);assert(z.out.ok);assert.equal(z.state.rivalMetId,rv.id);
 friend={foe:f.opp.species,techIds:f.teamB.members[0].techs,settled:z.out.ok};
}
const careers=[];
if (sample.Floriel.real==='Floriel') {
 const RB=require(at('monster-hero/data/monhero-success-record.js')), local=new Map();ctx.MONHERO_SUCCESS_RECORD=RB;
 ctx.storeGet=async(k,d)=>local.has(k)?proj(local.get(k)):d;ctx.storeSet=async(k,v)=>{assert.equal(k,RB.KEY);local.set(k,proj(v));return true;};
 vm.runInContext([sliceConst(r3,'msxR3T'),sliceConst(r3,'msxR3AddRecord'),'globalThis.addRecord=msxR3AddRecord;'].join('\n'),ctx);
 for(let i=0;i<5;i++){
 let s=S.newRun({id:'floriel-life-'+i,species:'Floriel',aid:'mua',team:[]});const battles=[];
 for(let step=0;step<100&&!s.over;step++){
 if(s.battle){const kind=s.battle.kind,turn=s.turn,f=GAME.msxR3Fight(engine,S,{s,nick:'フロリエル'});const z=S.settle(s,[f.won],f.use);assert(z.out.ok);battles.push({kind,turn,won:f.won,foe:f.opp.name});s=S.restore(proj(z.state));}
 else{const can=S.peek(s).can;const action=can.includes('retry')?{kind:'retry'}:can.includes('cond')?{kind:'cond'}:s.hp<=35?{kind:'rest'}:{kind:'train',stat:['wise','hit','life','eva'][s.turn%4]};let a=S.act(s,action);if(!a.out.ok)a=S.act(s,{kind:'rest'});assert(a.out.ok,JSON.stringify({can,action}));const z=S.endTurn(a.state);assert(z.out.ok);s=z.state;}}
 assert(s.over);assert.equal(s.species,'Floriel');const ev=S.evaluate(s);assert(Number.isFinite(ev.power));const run={id:s.id,nick:'輪花'};assert.equal(await ctx.addRecord(run,s,ev,s.titles,1),true);assert.equal(await ctx.addRecord(run,s,ev,s.titles,1),false);
 const entry=RB.parse(JSON.stringify(local.get(RB.KEY))).list.find(x=>x.id===s.id);assert.equal(entry.species,'Floriel');assert.equal(entry.power,ev.power);careers.push({seed:i,over:s.over,endTurn:s.turn,log:battles,book:{species:entry.species,rank:entry.rank,power:entry.power}});
 } assert(careers.some(c=>c.log.some(b=>!b.won))&&careers.some(c=>c.log.some(b=>b.won)));assert.equal(local.size,1);
}
const outcome={careers,all18,friend,regularCount:reg.length,cups:Object.keys(cups).length,regularsHash:hash(reg),fixedAndRerollOpponents:Object.keys(cups).length*12*2,opponentHash:hash(regularOpp),sample,originalRuns};
if(process.argv[3]){let prev=JSON.parse(fs.readFileSync(process.argv[3]));assert.equal(prev.regularsHash,outcome.regularsHash);assert.equal(prev.opponentHash,outcome.opponentHash);for(let c of ['Mocchi','Illumine','Ark'])assert.equal(prev.originalRuns[c],outcome.originalRuns[c],c+' changed');assert.equal(outcome.sample.Floriel.real,'Floriel','still falling back');assert.equal(outcome.sample.Floriel.catalog.length,18,'actual match catalog not 18');}
console.log(JSON.stringify(outcome,null,2));
})().catch(e=>{console.error(e.stack);process.exitCode=1});

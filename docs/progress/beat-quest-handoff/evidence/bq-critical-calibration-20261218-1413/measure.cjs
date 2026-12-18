'use strict';
// ゲームには書き込まず、固定したソースを別々のVMで読み込む。試す倍率は手番の同一箇所だけに差し込む。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto'),Module=require('node:module');
const {candidate}=require('./model.cjs');
const file=path.resolve(process.env.BQ_ROOT || path.resolve(__dirname,'v5100'),'tools/mode/beat-quest-measure.js');
const needle="    const critHit = beatQuestCritHit(t, p, num(sf.crit));\n    const habitMul = (t && t.habit === 'heavy' ? 1.2 : 1) * (critHit ? BEAT_QUEST_FORMULA.crit : 1);";
function makeModel(variant,stats){
 const tag='__bqCriticalLab'+(variant?'B':'A');global[tag]={choose:(st,m,t,p,v)=>{
    // 支援の副次攻撃・装備での回復転換、無効な技は対象外。正式な発動と区別するデモ。
    const trait=t.habit==='crit';
    const bonus=(trait?.10:0)+Math.max(0,Math.min(.10,v/200))+(m.fx.simCritRate||0);
    const extra=(trait?.10:0)+(m.fx.simCritDamage||0);
    const result=candidate({j:p.jc,complete:p.labComplete===true,all:p.labAll===true,bonus,extra,p50:process.argv.includes('--gentle')?.20:.10,p80:process.argv.includes('--gentle')?.60:.50,boost:process.argv.includes('--gentle')?1.6:1.8});
    if(result.kind==='never')return 1;
    if(result.kind==='super'||result.kind==='crit')return result.coef;
    // 既存の乱数には触れない。この確率の試算だけの固定種。一意な隊員・敵・手番に固定。窓を開く回数や技の選び直しを種に入れない。
    const sig=JSON.stringify(['bq:critical:v1',st.run.seed,st.run.story||st.run.train,st.run.step,st.round,st.queue[0].i,st.log.length]);const u=crypto.createHash('sha256').update(sig).digest().readUInt32BE()/2**32;
    return u<result.prob?result.coef:1;
 },rng:(seed)=>{if(stats.on){stats.starts.push(seed);}},num:x=>{if(stats.on){stats.draws.push(x);}return x;}};
 let src=fs.readFileSync(file,'utf8');
 const extra=variant?`const labEligible = adventure && t && !beatQuestSupportOf(t) && !fx.healer;
    const labCrit = labEligible ? lab.choose(st,m,t,p,num(sf.crit)) : null;
    const critHit = labEligible ? labCrit > 1 : beatQuestCritHit(t,p,num(sf.crit));
    const habitMul = (t && t.habit === 'heavy' ? 1.2 : 1) * (labEligible ? labCrit : critHit ? BEAT_QUEST_FORMULA.crit : 1);`:needle;
 assert(src.includes("part('39-beat-quest-turn'),"));
 const turnfile=path.resolve(path.dirname(file),'../../monster-hero/src/parts/39-beat-quest-turn.jsx');let turns=fs.readFileSync(turnfile,'utf8');
 assert(turns.includes(needle));turns=turns.replace(needle,extra);
 if(variant&&!process.argv.includes('--early-crit')) {
   // 仕上げの小ダメージ補正後。通常ダメージが決まってから、味方の実攻撃だけ倍率を乗せる。
   const line=' * habitMul * gearMul * cheer * elMul);';
   assert(turns.includes(line));
   turns=turns.replace('const dmg = finishHit(beatQuestAtkValue(a) * power * taken * ((t ? t.power : 10)', 'let dmg = finishHit(beatQuestAtkValue(a) * power * taken * ((t ? t.power : 10)');
   turns=turns.replace(line,' * (labEligible ? (t && t.habit === "heavy" ? 1.2 : 1) : habitMul) * gearMul * cheer * elMul); if(labEligible) dmg=Math.round(dmg*labCrit);');
 }
 const a='const beatQuestRng = (seed) => { let a = seed >>> 0;',b='return ((t ^ (t >>> 14)) >>> 0) / 4294967296;';assert(turns.includes(a)&&turns.includes(b));turns=turns.replace(a,a+' lab.rng(seed);').replace(b,'return lab.num(((t ^ (t >>> 14)) >>> 0) / 4294967296);');
 src=src.replace("part('39-beat-quest-turn'),",()=>JSON.stringify(turns)+',').replace('{ console, ALL_PLAYER_MONSTERS:', '{ console, lab:global.'+tag+', ALL_PLAYER_MONSTERS:');
 src=src.replace('return Q.beatQuestGearPerf(perf,','return Q.beatQuestGearPerf({...perf,labAll:marv===n,labComplete:true},');
 // 比較には全手番・全戦の全報酬を含める。UI・保存・送信は起動しない。
 src=src.replace('const per = [], support = {},','const trace = [], per = [], support = {},').replace('st = Q.beatQuestRunSettle(st);','st = Q.beatQuestRunSettle(st); if (global.'+tag+'.trace) trace.push(st);').replace('return { turns, per, win:', 'return { trace, turns, per, win:');
 const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));m._compile(src,file);m.exports.lab=global[tag];return m.exports;
}
const ASt={on:false},BSt={on:false};
const [A,B]=[makeModel(false,ASt),makeModel(true,BSt)];
const setup=(M,no)=>M.prepare({lv:{5:4,10:7,20:14}[no],tier:no<20?3:5,plus:no<20?3:6,rarity:'U',armor:'standard'});
const q=n=>Number(n.toFixed(2));
if(process.argv.includes('weekly')||process.argv.includes('--weekly')){
 const sha=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');let num=0, draws=0, hands=0;
 for(const naked of [false,true])for(const bossIx of [0,1,2])for(const diff of [1,2,5])for(const mean of [.5,.8,1])for(const seed of [0,2,11,47,149]){
  const opts={difficulty:diff,seed,mean,notes:true,policy:'smart'}, first=mean>=.8;let rr=[];
  for(const [stats,M]of [[ASt,A],[BSt,B]]){
    stats.on=true;stats.draws=[];stats.starts=[];M.lab.trace=true;
    const coreStart=M.Q.beatQuestRunStart;
    M.Q.beatQuestRunStart=(args)=>{const b=coreStart(args);if(seed%2)b.run.weekFirst=true;return b;};
    const x=M.fight(naked?M.prepare({lv:7,noWeapon:true,armor:'none'}):setup(M,10),{...opts,boss:M.Q.BEAT_QUEST_TURN_BOSSES[bossIx],story:0});stats.on=false;M.Q.beatQuestRunStart=coreStart;
    rr.push({sum:sha(x),points:M.Q.beatQuestRankScore(x.dealt,diff),draw:sha(stats.draws),seeds:sha(stats.starts),num:stats.draws.length,turns:x.turns});
  }
  assert.deepEqual(rr[0],rr[1]);num++;draws+=rr[0].num;hands+=rr[0].turns;
 }
 console.log(JSON.stringify({weeklyPaired:num,allTurnCount:hands,existingRngDraws:draws,allEqual:true}));process.exit();
}
if(process.argv.includes('story')||process.argv.includes('--story')){
 const sensitive=process.argv.includes('--sensitive');const modes=sensitive?[{no:10},{no:20}]:[{no:5},{no:10},{no:20},{no:5,train:1}],means=sensitive?[.6]:[.6,.8,1],runs=sensitive?240:40;
 for(const {no,train}of modes)for(const mean of means){
  const res=[];
  for(const M of [A,B]){
   const set=process.argv.includes('--modest')?M.prepare({lv:({5:3,10:4,20:6})[no],tier:({5:1,10:2,20:4})[no],plus:0,rarity:'N',armor:'none'}):setup(M,no),Q=M.Q;const opts=train?{train:Q.BEAT_QUEST_TRAIN_SPOTS[1][0], trainLv:3}:{story:no,boss:Q.beatQuestStoryBossOf(no)};
   const xs=Array.from({length:runs},(_,index)=>M.fight(set,{...opts,seed:index+1,difficulty:2,mean,notes:true,review:true}));const reached=xs.filter(x=>x.reached);
   const atk=reached.flatMap(x=>(x.bossLog||[]).filter(e=>e.k==='ally'));res.push({win:xs.filter(x=>x.win).length,reached:reached.length,bossTurns:q(reached.reduce((s,x)=>s+x.bossTurns,0)/(reached.length||1)),averageAttack:atk.length?q(atk.reduce((s,x)=>s+x.v,0)/atk.length):null,maxAttack:atk.length?Math.max(...atk.map(e=>e.v)):null});
  }console.log(JSON.stringify({mode:train?'草原の修行Lv3':'第'+no+'話',mean,runs,before:res[0],after:res[1]}));
 }process.exit();
}
const shots=[];
for(const no of [10,20]){
 const s=setup(B,no),b=B.Q.beatQuestStoryBossOf(no),st=B.Q.beatQuestTurnStart({party:s.party,boss:b,tier:2,equip:s.equip,progression:true});st.run={step:2,story:no,seed:11,foes:[{}, {}, b]};st.queue=[{who:'ally',i:1}];
 const m=st.members[1],t=B.Q.beatQuestTechById(m.sp,'sk-0386',m);assert(t&&!B.Q.beatQuestSupportOf(t)&&t.habit!=='crit');
 for(const [mN,xN,gN,all] of [[0,20,0,false],[10,10,0,false],[16,4,0,false],[19,1,0,false],[20,0,0,true],[20,0,0,false]]){
  const j={MARVELOUS:mN,EXCELLENT:xN,GREAT:gN},perf={...B.Q.beatQuestPerfOf({judgments:j,precise:0,fullCombo:true,cleared:true},t.habit),labAll:all,labComplete:true};
  const before=A.Q.beatQuestTurnApply(st,perf,t.id).log[0].v;
  const vals=[]; const sample= mN>=10&&mN<19?100:1;
  for(let seed=0;seed<sample;seed++){const b=B.Q.beatQuestTurnApply({...st,run:{...st.run,seed}},perf,t.id);vals.push(b.log[0].v);}
  shots.push({no,t:t.name,m:mN,n:20,AM:all,score:q(perf.rate*100),before,min:Math.min(...vals),max:Math.max(...vals),samples:sample});
 }
}
console.log(JSON.stringify(shots));

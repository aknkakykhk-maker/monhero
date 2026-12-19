#!/usr/bin/env node
'use strict';
// node verify.cjs <repository-with-patch> [baseline-git-ref]
// 実レコード、通信、公開フラグには触れず、製品関数と本物の標準装備を分離したVMに読み込む。
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process'),Module=require('node:module'),A=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'.'),base=process.argv[3]||'852d22d2107422478ecff34a8b4680c9f6c0ce7e';
const part='monster-hero/src/parts/39-beat-quest-turn.jsx', measure=path.join(root,'tools/mode/beat-quest-measure.js');
const baseline=cp.execFileSync('git',['-C',root,'show',base+':'+part],{encoding:'utf8',maxBuffer:4e6});
const candidate=fs.readFileSync(path.join(root,part),'utf8');A.notEqual(candidate,baseline,'専用技の差分を先に適用してください');
const referenceFiles=['monster-hero/data/assistant-masmon-techs.js','monster-hero/data/rhythm-mode.js','monster-hero/src/parts/80-screen-rhythm-quest.jsx'];
// この検査は同一素材を使った1ファイル差分の比較。別版で追試するときも、表や曲が基準と違うまま緑にしない。
for(const f of referenceFiles){const ref=cp.execFileSync('git',['-C',root,'rev-parse',base+':'+f],{encoding:'utf8'}).trim();const working=cp.execFileSync('git',['-C',root,'hash-object',f],{encoding:'utf8'}).trim();A.equal(working,ref,f+' が基準と異なります');}
const R=vm.runInNewContext(fs.readFileSync(path.join(root,'monster-hero/data/rhythm-mode.js'),'utf8')+'\n;({RHYTHM_SONGS,rhythmScrollFxChart})');
function load(turn) {
  let s=fs.readFileSync(measure,'utf8');
  function sub(a,b){A.equal(s.split(a).length,2,'試験の入口が変わった:'+a);s=s.replace(a,()=>b);}
  sub("part('39-beat-quest-turn'),", "fixtureTurn,");
  sub("'({ BEAT_QUEST_DEFAULT_PARTY,", "'({ originals: typeof beatQuestStoryFoeOriginals === \"function\" ? beatQuestStoryFoeOriginals : null, beatQuestFoeTechNow, beatQuestTechsOf, beatQuestTechTarget, BEAT_QUEST_STORY_FOES, BEAT_QUEST_MUSIC_TECHS, BEAT_QUEST_FOE_LOOK_TECHS, BEAT_QUEST_DEFAULT_PARTY,");
  sub("{ console, ALL_PLAYER_MONSTERS:", "{ console, RHYTHM_SONGS: fx.RHYTHM_SONGS, rhythmScrollFxChart: fx.rhythmScrollFxChart, ALL_PLAYER_MONSTERS:");
  let m=new Module(measure);m.filename=measure;m.paths=Module._nodeModulePaths(path.dirname(measure));m.exports.__turn=turn;m.exports.__fx=R;
  m._compile("const fixtureTurn=exports.__turn,fx=exports.__fx;\n"+s,measure);return m.exports;
}
const old=load(baseline), next=load(candidate),B=old.Q,Q=next.Q,canon=(v)=>JSON.stringify(v);
const eq=(a,b,label)=>{if(canon(a)!==canon(b))A.deepEqual(JSON.parse(canon(a)),JSON.parse(canon(b)),label);};
const picks=(l,maxRank)=>[...l].filter(t=>t.rank<=maxRank).sort((a,b)=>a.rank-b.rank||a.power-b.power).slice(-5);
const target=(t)=>B.beatQuestTechTarget(t)==='all'?3:1;
const native=[4,5,10,20,50,70,80,90], expected=[],excluded=[];
for(let no=1;no<=120;no++){
 const f=B.BEAT_QUEST_STORY_FOES[no];A.ok(f);
 (native.includes(no)||!!B.BEAT_QUEST_MUSIC_TECHS[f.sp]&&no!==110||!!B.BEAT_QUEST_FOE_LOOK_TECHS[f.look]?excluded:expected).push(no);
}
A.equal(expected.length,91);A.equal(excluded.length,29);A.ok(expected.includes(110));
const counts={episodes:0,excluded:0,rankPools:0,oldNewSlots:0,chartComparisons:0,equippedDamageComparisons:0,e1BeforeFirstLootComparisons:0,legacyPersistComparisons:0,scopeControls:0,muForms:0};
const names=new Set,ids=new Set,records=[],rankResults=[];
const make=(no)=>{
 let exp=0;for(let i=1;i<no;i++)exp+=B.beatQuestAdventureBaseExp(i);
 const ch=Math.ceil(no/10),local=no-(ch-1)*10;
 const tier=ch===1?old.recommended(no).tier:Math.min(14,B.beatQuestRankDropLo(ch)+Math.min(2,Math.floor((local+2)/4)));
 return old.prepare({field:old.fieldOf(no),lv:B.beatQuestLevelOf(exp).lv,tier,plus:no===1?0:Math.floor(B.beatQuestWeaponPlusMax(tier)/2),rarity:'N',armor:no===1?'none':no<=10?'standard':'r'+tier,noWeapon:no===1});
};
const force=(st,id,round=2)=>({...st,round,queue:[{who:'foe',i:0},{who:'ally',i:0}],foe:{...st.foe,techs:[id]}});
for(let no=1;no<=120;no++){
 const boss=B.beatQuestStoryBossOf(no),set=make(no),{party,equip}=set;
 eq(Q.beatQuestStoryBossOf(no),boss,'敵の種族・曲・丈夫さは不変 '+no);
 for(const r of [1,2,3,4,5]){
  const a=B.beatQuestTurnStart({party,equip,boss,tier:r,progression:true});
  const b=Q.beatQuestTurnStart({party,equip,boss,tier:r,progression:true});
  eq(b,a,'JSON互換を含む山場の開始 '+no+'/'+r);
  const ab=JSON.parse(JSON.stringify(a)),bb=JSON.parse(JSON.stringify(b));
  for(let round=1;round<=7;round++){ab.round=round;bb.round=round;
    const bNew=Q.beatQuestFoeTechNow(ab),aOld=B.beatQuestFoeTechNow(bb);
    A.ok(bNew&&aOld);A.equal(bNew.chartId||bNew.id,aOld.id);if(expected.includes(no))A.notEqual(bNew.name,aOld.name);else eq(bNew,aOld,'対象外');counts.legacyPersistComparisons++;
  }
 }
 if(!expected.includes(no)){counts.excluded++;continue;}
 if(no!==1){A.ok(equip.common.gear.items.length>=4);A.ok(equip.weapons.items.length>0);}
 const originalPool=B.beatQuestTechsOf(boss.sp), st=B.beatQuestTurnStart({boss,party,equip,tier:2,progression:true});
 st.run={story:no,step:2,foes:[{},{},boss],seed:1234}; // 本番の物語側の防御/演出/チュートリアル分岐を通す
 const union=new Map;
 for(let rank=1;rank<=5;rank++){
   const ls=picks(originalPool,rank),ns=picks(Q.originals(boss.id,boss.sp,boss.kind),rank);
   eq(ns.map(t=>t.chartId),ls.map(t=>t.id),'rank上限ごとの実際の新旧候補数・抽選順');
   for(let i=0;i<ls.length;i++)eq(Q.beatQuestFoeTechNow(force(st,ls[i].id)),ns[i],'実際の防御番で同じ枠を解決');
   A.ok(ls.length>0);A.equal(ns.length,ls.length);
   const total=a=>a.reduce((v,t)=>v+t.power*target(t),0);
   A.equal(total(ls),total(ns),'rank上限別の総和 '+no+'/'+rank);counts.rankPools++;
   rankResults.push([no,boss.name,rank,ls.length,total(ls),total(ns)]);
   for(let i=0;i<ls.length;i++)union.set(ls[i].id,[ls[i],ns[i]]);
 }
 for(const [key,[a,b]] of union){
   A.ok(b.id.startsWith('bq-story-'+no+'-'));A.equal(b.chartId,key);A.notEqual(b.name,a.name);A.ok([...b.name].length>=1&&[...b.name].length<=9);A.ok(!ids.has(b.id));A.ok(!names.has(b.name));ids.add(b.id);names.add(b.name);
   for(const k of ['kind','dist','power','rank','habit','hit','guts','crit','gd','moveTo'])eq(b[k]??null,a[k]??null,k+' '+no+'/'+a.id);
   A.equal(Q.beatQuestTechTarget(b),B.beatQuestTechTarget(a));counts.oldNewSlots++;
   for(const tier of [1,2,3,4,5]){for(const short of [false,true]){
     const pa=B.beatQuestTechSong(a,boss,tier,true,'HARD',short,true),pb=Q.beatQuestTechSong(b,boss,tier,true,'HARD',short,true);
     A.ok(pa?.chart?.totalNotes>0&&pb?.chart?.totalNotes>0,'音ゲーの防御譜面を解決できない '+no+'/'+key);
     A.equal(pb.song.displayName,b.name);eq({...pb,song:{...pb.song,displayName:a.name}},pa,'ノーツ・タイミング・曲・演出 '+no+'/'+key+'/'+tier);counts.chartComparisons++;
   }}
   const s=force(st,key);
   for(const rate of [0.6,0.8,1]){
     const x=B.beatQuestTurnApply(s,rate,null),y=Q.beatQuestTurnApply(s,rate,null);
     const li=y.log.findIndex(l=>l.k==='foe');A.ok(li>=0&&y.log[li].tech===b.name);A.equal(x.log[li].tech,a.name);
     const yy={...y,log:y.log.map((v,j)=>j===li?{...v,tech:a.name}:v)};
     eq(yy,x,'実際の防御・個々の残HP・全体への丸めを含む '+no+'/'+key+'/'+rate);
     counts[no===1?'e1BeforeFirstLootComparisons':'equippedDamageComparisons']++;
   }
   records.push([no,key,a.name,b.name,b.id,b.rank,b.power,target(b)]);
 }
 const plan=B.beatQuestRunPlan({party,boss,seed:no*123});
 eq(Q.beatQuestRunPlan({party,boss,seed:no*123}),plan,'実際の遠征・山場のID保持');
 for(const foe of plan.slice(0,2)){
  const sa=B.beatQuestTurnStart({party,equip,boss:foe}),sb=Q.beatQuestTurnStart({party,equip,boss:foe});
  eq(sa,sb,'道中の状態');eq(B.beatQuestFoeTechNow(sa),Q.beatQuestFoeTechNow(sb),'道中の技');counts.scopeControls++;
 }
 if(no===120){for(let phase=0;phase<3;phase++){
  const fb={...plan[2],phase},s0=B.beatQuestTurnStart({party,equip,boss:fb}),s1=Q.beatQuestTurnStart({party,equip,boss:fb});
  eq(s1,s0,'ムー3形態の絵・HP等を保つ');A.equal(s1.foe.name,'ムー');A.ok(Q.beatQuestFoeTechNow(s1).id.startsWith('bq-story-120-'));counts.muForms++;
 }}
 counts.episodes++;
}
const sameFoes=[...Q.BEAT_QUEST_TURN_BOSSES,...Object.values(Q.BEAT_QUEST_TRAIN_SPOTS).flat().map(spot=>Q.beatQuestTrainLord(spot,spot.lo))];
for(const b of sameFoes){const {party,equip}=make(20);const s0=B.beatQuestTurnStart({party,equip,boss:b}),s1=Q.beatQuestTurnStart({party,equip,boss:b});eq(s1,s0);eq(Q.beatQuestFoeTechNow(s1),B.beatQuestFoeTechNow(s0));counts.scopeControls++;}
const table=fs.readFileSync(path.join(__dirname,'skills.tsv'),'utf8').trimEnd().split('\n').slice(1).map(l=>l.split('\t'));
const extract=x=>[+x[0],x[4],x[5],x[7],x[6],+x[9],+x[13],+x[14]];
eq(table.map(extract),records,'提出した表の全行が実行時実測と一致');
A.equal(counts.oldNewSlots,1530);A.equal(counts.episodes,91);A.equal(counts.excluded,29);A.equal(counts.rankPools,455);
if(process.env.WRITE_RANK_TSV==='1')fs.writeFileSync(path.join(__dirname,'rank-totals.tsv'),[['話','敵','rank上限','候補数','旧合計（威力×最大対象数の和）','新合計（同）'],...rankResults].map(r=>r.join('\t')).join('\n')+'\n');
console.log('PASS '+JSON.stringify({base,counts,maxNameLength:Math.max(...Array.from(names,n=>[...n].length))}));

'use strict';
// node verify-roster.cjs <monhero正本のルート（差分適用後）> [比較対象のmainコミット] [差分適用後のルートを別途指定]
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{execFileSync}=require('node:child_process');
const repo=path.resolve(process.argv[2]||'.'),base=process.argv[3]||'809bc13aea0e25fad5014f059ca741c8bcdaad21', patched=path.resolve(process.argv[4]||repo);
const P='monster-hero/data/monhero-success.js',rd=(r,p)=>fs.readFileSync(path.join(r,p),'utf8'), j=o=>JSON.parse(JSON.stringify(o)),eq=(l,r)=>a.deepEqual(j(l),j(r));
const {load,depsFor,sliceConst}=require(path.join(repo,'tools/success/load.js')), d=depsFor(load().deps);
const deck=rd(repo,'monster-hero/data/ally-monsters.js'), parts=n=>'monster-hero/src/parts/'+n+'.jsx',st='56-monhero-success-store';
const ctx=vm.createContext({FLORIEL_OPEN:/var FLORIEL_OPEN\s*=\s*true/.test(deck)}),val=(s,n)=>vm.runInContext(sliceConst(s,n)+';'+n,ctx);
d.atkNames=val(deck,'HERO_ATK_NAMES');d.lineage=val(rd(repo,'monster-hero/data/lineages.js'),'MONSTER_LINEAGE_MAP');d.types=val(rd(repo,parts('32-tactics-units')),'MONSTER_TYPE_OF');
a.equal(d.monsters.Floriel.name,'フロリエル'); a.equal(d.lineage.Floriel.main,'ark');
const fromCode=s=>{const c=vm.createContext({});vm.runInContext(s,c);return c.MONHERO_SUCCESS;};
const old=fromCode(execFileSync('git',['-C',repo,'show',base+':'+P],{encoding:'utf8'})).create(d),mod=fromCode(rd(patched,P)),S=mod.create(d);
eq(S.speciesList,[...old.speciesList,'Floriel']); a.equal(S.speciesType('Floriel'),3);
eq(S.initStats('Floriel'),d.init.Ark.reduce((o,n,i)=>(o[S.KEYS[i]]=n,o),{}));a.equal(S.aptStr('Floriel'),d.apt.Ark);
eq(S.aptGradesOf(S.newRun({id:'f',species:'Floriel'})),d.monsters.Floriel.distAptitude);
for(const p of [null,{...d.monsters.Floriel,draft:true}]){const u=mod.create({...d,monsters:{...d.monsters,Floriel:p}});a.ok(!u.speciesList.includes('Floriel'));}
const oldIds=old.techsOf('Floriel').map(t=>t.id), move=S.techsOf('Floriel'),strip=({id,motionId,name,...rest})=>rest;
eq(move.slice(0,17).map(t=>t.id),oldIds);a.equal(move.length,18);a.equal(d.techs.species.Floriel.length,17);
const slots=new Set;for(const t of move){const m=/^Floriel-([nu])([0-8])$/.exec(t.motionId);a.ok(m);a.ok(!slots.has(t.motionId));slots.add(t.motionId);
 a.equal(t.name,(m[1]==='n'?d.atkNames.Floriel:d.monsters.Floriel.unique.names)[Number(m[2])]);
 eq(strip(t),strip(old.techsOf('Floriel').find(r=>r.id===(t.id==='floriel-ms-n3'?'sk-0112':t.id))));}
const team=['Mocchi','Suezo','Ham','Tiger','Pixie','Golem'].map(species=>({kind:'base',species})), fixture=(species,id='roster-fixed')=>({species,id,team,aid:'kiki'});
for(const sp of old.speciesList){const s0=old.newRun(fixture(sp)), sn=S.newRun(fixture(sp));eq(sn,s0);eq(S.restore(j(s0)),old.restore(j(s0)));
 for(const sub of old.speciesList) eq(S.fuseKinds(sp,sub),old.fuseKinds(sp,sub));}
// 合体画面は育成画面と別のcoreを生成する。公開中の同種の親同士は新IDを継げる。
const fuseCtx=vm.createContext({MONHERO_SUCCESS:mod,MASMON_CALC:d.calc,AMG_APT:d.apt,AMG_INIT:d.init,ASSISTANT_MASMON_TECHS:d.techs,ALL_PLAYER_MONSTERS:d.monsters,MONSTER_LINEAGE_MAP:d.lineage,MONSTER_TYPE_OF:d.types,HERO_ATK_NAMES:d.atkNames});
const FC=vm.runInContext('let monsucFuseCoreCache=null;'+sliceConst(rd(patched,parts('56-monsuc-fuse')),'monsucFuseCore')+';monsucFuseCore()',fuseCtx);
a.equal(FC.techsOf('Floriel').length,18);
const parent={species:'Floriel',id:'a',raised:true,techs:['floriel-ms-n3'],st:S.initStats('Floriel')};
const child=Array.from({length:20},(_,i)=>FC.fusePlan(parent,{...parent,id:'b'+i}).child).find(c=>c.species==='Floriel');
a.equal(child.species,'Floriel');a.ok(child.techs.includes('floriel-ms-n3'));
const work=S.newRun(fixture('Floriel')),fresh=S.restore(j(work));eq(fresh.stats,work.stats);eq(fresh.techs,work.techs);
const maxed={...work,stats:Object.fromEntries(S.KEYS.map(k=>[k,900])),mastery:Object.fromEntries(move.map(t=>[t.id,100]))};
a.ok(S.learnable(maxed,'wise').some(t=>t.id==='floriel-ms-n3'));a.ok(S.techRowsOf({...work,techs:move.map(t=>t.id)}).length===18);
const all={...maxed,techs:move.map(t=>t.id)};eq(S.restore(j(all)).techs,all.techs);eq(S.restore(j(all)).mastery,all.mastery);
const received={...S.newRun({...fixture('Mocchi'),uketsugu3:true}),uk3:1};received.techs.push('floriel-ms-n3');received.techFrom={'floriel-ms-n3':'Floriel'};received.mastery['floriel-ms-n3']=33;
const inher=S.restore(j(received));a.equal(S.techOfRun(inher,'floriel-ms-n3').name,d.atkNames.Floriel[3]);a.equal(inher.mastery['floriel-ms-n3'],33);
const shape=s=>({stats:j(s.stats),sum:s.stats&&Object.values(s.stats).reduce((x,y)=>x+y,0),type:s.type,turn:s.turn});
function play(S,sp){let s=S.newRun(fixture(sp)),counter=0;const start=shape(s), checkpoints={};
 while(!s.over && counter++<180){if(s.battle){s=S.settle(s,[true,true,true]).state;continue;}
 const v=S.peek(s),action=v.can.includes('cond')?{kind:'cond'}:v.can.includes('retry')?{kind:'retry'}:(s.hp<29?{kind:'rest'}:{kind:'train',stat:S.KEYS[(s.turn-1)%6]});
 const r=S.act(s,action);a.ok(r.out.ok,'action '+s.turn+': '+JSON.stringify(r.out));s=r.state;
 if(s.last&&s.last.res)s=S.react(s,'praise').state;s=S.endTurn(s).state;if([5,20,40].includes(s.turn))checkpoints[s.turn]=shape(s);}
 a.ok(s.over,'completed '+sp+' with supplied tournament outcomes');return {species:sp,start,checkpoints,end:shape(s)};}
const balance={};for(const sp of ['Ark','Illumine','Floriel']){const run=play(S,sp);if(sp!=='Floriel')eq(run,play(old,sp));balance[sp]=run;}
const book=require(path.join(repo,'monster-hero/data/monhero-success-record.js'));const rec={id:'floriel-finished',species:'Floriel',aid:'kiki',rank:'B',power:S.powerOf(work),sum:balance.Floriel.end.sum};
const one=book.add(null,rec);a.equal(one.added,true);const round=book.parse(book.stringify(one.book));a.equal(book.view(round,{species:'Floriel'}).length,1);a.equal(book.add(round,rec).added,false);
console.log(JSON.stringify({passed:true,base,speciesBefore:old.speciesList.length,speciesAfter:S.speciesList.length,oldPairsUnchanged:old.speciesList.length**2,legacyRunsUnchanged:old.speciesList.length,initialFallbackBefore:old.newRun(fixture('Floriel')).species,unlockedOnPurchaseHandledBy:'msxReadAll (browser QA)',motionCount:slots.size,saved18:true,inheritedNewId:true,bookRoundTrip:true,balance},null,2));

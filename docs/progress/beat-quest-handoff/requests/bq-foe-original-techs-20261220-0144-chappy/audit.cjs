'use strict';
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const base=path.resolve(process.argv[2]),candidate=path.resolve(process.argv[3]);
const j=JSON.stringify, same=(a,b,label)=>assert.equal(j(a),j(b),label);
function vmAt(dir){
 const fn=path.resolve(base,'tools/mode/beat-quest-measure.js');
 let src=fs.readFileSync(fn,'utf8').replace("const part = (name) => read('src/parts/' + name + '.jsx');","const part=(name)=>{const p=require('path').join("+j(dir)+",'monster-hero/src/parts',name+'.jsx'); return require('fs').existsSync(p)?require('fs').readFileSync(p,'utf8'):read('src/parts/'+name+'.jsx')};").replace("'({ BEAT_QUEST_DEFAULT_PARTY,","'({ beatQuestFoeTechNow, beatQuestTechTarget, beatQuestTechsOf, beatQuestTechSection, beatQuestTechStars, beatQuestFoeLen, beatQuestShortChart, BEAT_QUEST_DEFAULT_PARTY,");
 const m=new Module(fn,module);m.filename=fn;m.paths=Module._nodeModulePaths(path.dirname(fn));m._compile(src,fn);return m.exports;
}
const [a,b]=[vmAt(base),vmAt(candidate)],targets=[],checks={fresh:0,equipped:0,fullRuns:0,turnDamage:0,charts:0,untouched:0,reload:0,phase:0,week:0};
const except=new Set([4,5,10,20,50,70,80,90]);
const slim=t=>({kind:t.kind,dist:t.dist,rank:t.rank,power:t.power,hit:t.hit,guts:t.guts,crit:t.crit,gd:t.gd,habit:t.habit,moveTo:t.moveTo});
let cumulativeExp=0;
for(let no=1;no<=120;no++){
 const old=a.Q.beatQuestStoryBossOf(no), neu=b.Q.beatQuestStoryBossOf(no);same(old,neu,'boss identity '+no);
 const target=!old.sp.startsWith('Bq')&&!['Jack','Pandora'].includes(old.sp)&&old.look!=='BqPhoenix'&&!except.has(no);
 if(target)targets.push(no);
 const ch=Math.ceil(no/10),inCh=no-(ch-1)*10,tier=ch===1?a.recommended(no).tier:Math.min(14,a.Q.beatQuestRankDropLo(ch)+Math.min(2,Math.floor((inCh+2)/4)));
 const o=no===1?{field:a.fieldOf(no),lv:1,noWeapon:true,armor:'none'}:{field:a.fieldOf(no),lv:a.Q.beatQuestLevelOf(cumulativeExp).lv,tier,plus:Math.floor(a.Q.beatQuestWeaponPlusMax(tier)/2),rarity:'N',armor:no<=10?'standard':'r'+tier};
 const [oldEquip,newEquip]=[a.prepare(o),b.prepare(o)];same(oldEquip,newEquip,'gear '+no);
 if(!o.noWeapon){assert(oldEquip.equip.common.gear.items.length>0);assert(oldEquip.equip.weapons.items.length>0);checks.equipped++;} else checks.fresh++;
 cumulativeExp+=a.Q.beatQuestAdventureBaseExp(no);
 for(let tier=1;tier<=5;tier++){
  const [fa,fb]=[a.Q.beatQuestRunPlan({party:oldEquip.party,boss:old,seed:no*93+tier}),b.Q.beatQuestRunPlan({party:newEquip.party,boss:neu,seed:no*93+tier})];same(fa,fb,'plan '+no);
  for(let i=0;i<3;i++){
   let [sa,sb]=[a.Q.beatQuestTurnStart({party:oldEquip.party,boss:fa[i],tier,equip:oldEquip.equip,progression:true}),b.Q.beatQuestTurnStart({party:newEquip.party,boss:fb[i],tier,equip:newEquip.equip,progression:true})];same(sa,sb,'start '+no+':'+i);
   sa.run={story:no,ch,step:i,foes:fa,seed:no}; sb.run={story:no,ch,step:i,foes:fb,seed:no};
   const owned=target&&i===2,seen=new Set();
   for(let round=1;seen.size<sa.foe.techs.length&&round<=400;round++){
    sa.round=sb.round=round;
    const [ta,tb]=[a.Q.beatQuestFoeTechNow(sa),b.Q.beatQuestFoeTechNow(sb)];
    assert(ta&&tb);if(seen.has(ta.id))continue; seen.add(ta.id);
    if(!owned){same(ta,tb,'unchanged '+no+'#'+i);checks.untouched++;continue;}
    assert.notEqual(tb.id,ta.id);assert.notEqual(tb.name,ta.name);assert([...tb.name].length>=1&&[...tb.name].length<=9);same(slim(ta),slim(tb),'technical '+no);same(a.Q.beatQuestTechTarget(ta),b.Q.beatQuestTechTarget(tb),'targets');
    const [ca,cb]=[a.Q.beatQuestTechChart(ta,old.songId,tier,true,true),b.Q.beatQuestTechChart(tb,neu.songId,tier,true,true)];assert(ca&&cb);same(ca,cb,'chart '+no);
    same(a.Q.beatQuestShortChart(ca,.6),b.Q.beatQuestShortChart(cb,.6),'short '+no);checks.charts++;
    const restored=JSON.parse(j(sa));assert.equal(b.Q.beatQuestFoeTechNow(restored).id,tb.id);assert.equal(a.Q.beatQuestFoeTechNow(JSON.parse(j(sb))).id,ta.id);checks.reload++;
    for(const rate of [0,.60,.80,1]){
     const force=st=>({...st,queue:[{who:'foe',i:0},{who:'ally',i:0}]});
     const [ra,rb]=[a.Q.beatQuestTurnApply(force(sa),rate,null),b.Q.beatQuestTurnApply(force(sb),rate,null)];
     const [la,lb]=[ra.log[ra.log.length-1],rb.log[rb.log.length-1]];assert.equal(lb.tech,tb.name);
     same({...la,tech:tb.name},lb,'log '+no);same(ra.members,rb.members,'damage '+no);same(ra.over,rb.over,'outcome '+no);checks.turnDamage++;
    }
   }
   assert.equal(seen.size,sa.foe.techs.length,'coverage');
  }
 }
 if(target){
  for(const pct of [60,80,100]){const conditions={boss:old,difficulty:2,seed:52000+no*1000+pct,mean:pct/100,story:no,notes:true};const ra=a.fight(oldEquip,conditions),rb=b.fight(newEquip,{...conditions,boss:neu});same(ra,rb,'full expedition '+no+' @'+pct);checks.fullRuns++;}
 }
 if(no===120){for(let phase=0;phase<3;phase++){const p=b.Q.beatQuestRunPlan({party:newEquip.party,boss:neu,seed:121})[2];const sa=a.Q.beatQuestTurnStart({party:oldEquip.party,boss:{...p,phase},tier:2,equip:oldEquip.equip,progression:true});const sb=b.Q.beatQuestTurnStart({party:newEquip.party,boss:{...p,phase},tier:2,equip:newEquip.equip,progression:true});same(sa,sb,'Mu phase');assert(b.Q.beatQuestFoeTechNow(sb).id.startsWith('bq-story-120-'));checks.phase++;}}
}
assert.equal(targets.length,91);
for(const old of a.Q.BEAT_QUEST_TURN_BOSSES){for(let tier=1;tier<=5;tier++){const opts={field:a.fieldOf(10),lv:8,tier:2,rarity:'N',armor:'r2'},set=a.prepare(opts);const sa=a.Q.beatQuestTurnStart({party:set.party,boss:old,tier,equip:set.equip}),sb=b.Q.beatQuestTurnStart({party:set.party,boss:old,tier,equip:set.equip});same(sa,sb,'weekly');for(const round of [1,2,3,4]){sa.round=sb.round=round;same(a.Q.beatQuestFoeTechNow(sa),b.Q.beatQuestFoeTechNow(sb),'weekly move');checks.week++;}}}
console.log(JSON.stringify({pass:true,targets,checks}));

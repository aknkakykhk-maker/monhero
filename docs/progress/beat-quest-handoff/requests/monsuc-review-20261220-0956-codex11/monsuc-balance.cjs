// main 80b0cc6e のルートで node <このファイル> [1組の回数]。書き込みなし、集計は標準出力へ。
'use strict';
const assert = require('node:assert/strict');
const fromRoot = require('node:module').createRequire(process.cwd() + '/review.cjs');
const { CORE, loadDeps, depsFor } = fromRoot('./tools/success/load.js');
const { makeGameFight } = fromRoot('./tools/success/game-fight.js');
const { engine, catalog } = fromRoot('./tools/masmon-battle/load.js').load();
const latest = process.argv[3]==='floriel';
// game-fight.js は monsucMoveAtkRule を読み出さない。公開状態で渡る moveAttack を simulate に補う。
const battle = { ...engine, simulate: x => engine.simulate({ ...x, moveAttack:true }) };
const deps = loadDeps();
const names = latest ? fromRoot('node:vm').runInNewContext(
  fromRoot('./tools/success/load.js').sliceConst(fromRoot('node:fs').readFileSync('monster-hero/data/ally-monsters.js','utf8'), 'HERO_ATK_NAMES')+'\nHERO_ATK_NAMES',
  {FLORIEL_OPEN: !!deps.ALL_PLAYER_MONSTERS.Floriel}) : null;
const make = bench => require(CORE).create(depsFor(deps, {linEv: () => true, bench, atkNames:names}));
const A = make({});
// B は 29 ターン目の強制リーグの対戦相手にだけ渡す。任意大会でこの値を使わない。
const B = make({middle: 1690});
assert.equal(A.BENCH.middle,1820);
assert.equal(A.speciesList.length,latest ? 31 : 30);
const msCatalog = latest ? engine.buildCatalog({
  ALL_PLAYER_MONSTERS:deps.ALL_PLAYER_MONSTERS,
  ASSISTANT_MASMON_TECHS:{...deps.ASSISTANT_MASMON_TECHS,species:{...deps.ASSISTANT_MASMON_TECHS.species,Floriel:A.techsOf('Floriel')}}
}) : catalog;
const fight = makeGameFight(msCatalog).msxR3Fight;
const K = A.KEYS;
const sum = s => K.reduce((t,k) => t + s.stats[k], 0);
const first = x => { assert.ok(x.out.ok, JSON.stringify(x.out)); return x.state; };

function run(alt,species,aid,i) {
  const S = A;
  const id = ['monsuc11', latest?'pair':species, aid, i].join('-');
  const used = new Set();
  let s = S.newRun({ id, species, aid, team:[], aidBondLv:1,
    assistFit:true, hpAssist3:true, uketsugu3:true, aidSkill3:true, rankBeta3:true,
    muaHalf:aid==='mua', atsuArrange3:aid==='atsu' });
  assert.deepEqual([s.afit,s.uk3,s.hp3,s.rankBeta],[1,1,1,3]);
  assert.equal(Boolean(s.ax3),aid!=='atsu');
  assert.equal(s.ar3===1,aid==='atsu');
  assert.equal(s.mh05===1,aid==='mua');
  const row = {species,aid,i,init:sum(s),fights:[],train:0,rest:0,shugyo:0,play:0};
  const strong = K.slice().sort((x,y)=>s.stats[y]-s.stats[x]).slice(0,3);
  function event(slot) {
    const o = S.events.open(s,slot); s=o.state;
    const e = o.out.ev; if (!e) return;
    const choice = e.watch ? null : e.choices.find(c=>c.ok)?.c;
    if(choice!==undefined) s=first(S.events.pick(s,choice));
  }
  function action() {
    const v = S.peek(s);
    for(const kind of ['cond','retry','clinic']) if(v.can.includes(kind)) return {kind};
    if(s.hp < s.hpMax*.35) return {kind:'rest'};
    if(s.stress>65 || [15,27].includes(s.turn)) return {kind:'play'};
    const cup = v.cups.find(c=>c.entry.ok);
    if(cup && [11,23,35].includes(s.turn)) return {kind:'cup',id:cup.id};
    const t = v.shugyo.techs[0];
    if([9,19,30,39].includes(s.turn) && v.can.includes('shugyo') && t && !v.shugyo.short)
      return {kind:'shugyo',course:'fire',techs:[t.id]};
    const w = K.map(k => (strong.includes(k)?2:1) * (1+v.cards['train:'+k].members.length));
    let z = S.rngOf(id,s.turn,'review')()*w.reduce((a,b)=>a+b);
    return {kind:'train',stat:K.find((k,j)=>(z-=w[j])<=0)||K[0]};
  }
  for(let g=0;!s.over && g<120;g++) {
    if(s.battle) {
      const b = s.battle;
      const f = fight(battle,alt && b.kind==='middle' ? B : S,{s,nick:''});
      assert.ok(f);
      const stageTurn = {debut:5+(b.retry||0),junior:17,middle:29,pro:41,summit:44+b.round};
      // けがなどがあれば、デビュー再挑戦は手当ての後になる。
      if(b.kind==='debut' && b.retry) assert.ok(s.turn>=stageTurn.debut);
      else if(b.kind!=='cup') assert.equal(s.turn,stageTurn[b.kind]);
      assert.equal(f.opp.species,f.teamB.members[0].species);
      assert.equal(s.species,f.teamA.members[0].species);
      assert.equal(f.input.judgeTie,'B');
      assert.equal(f.input.antiStall,true);
      assert.equal(f.input.cpuFocus,true);
      const stage = b.kind==='summit' ? 'f'+(b.round+1) : b.kind==='debut' && b.retry ? 'retry' : b.kind;
      row.fights.push({stage,won:f.won,sum:sum(s),opp:sum(f.opp)});
      s = first(S.settle(s, f.won, f.use));
      if(s.mealReady && !s.over) s = first(S.meal(s,S.mealOpts(s)[0]));
      continue;
    }
    s = S.awakeOpen(s,'start').state;
    if(S.storyDue(s)!=null) s=first(S.storyStep(s,'a'));
    event('start');
    if([17,29,41,44].includes(s.turn)) s=first(S.autoPts(s));
    const a = action();
    const phase = S.periodOf(s.turn).key;
    if(a.kind==='train' && ['junior','middle','pro'].includes(phase) && !used.has(phase)) {
      if(S.ax3Can(s)?.ok) a.ax=true;
      if(S.arrLeft(s)>0) a.arr=strong;
      if(a.ax||a.arr) used.add(phase);
    }
    s=first(S.act(s,a));
    if(a.kind in row) row[a.kind]++;
    if(a.kind!=='retry') {
      if(['train','shugyo'].includes(a.kind)) s=first(S.react(s,S.reactOf(s)?'praise':null));
      if(['train','play'].includes(a.kind)) event('after');
      if(S.issaComes(s)) s=first(S.issa(s,'none'));
      s=S.awakeOpen(s,'end').state;
    }
    s=first(S.endTurn(s));
  }
  assert.ok(s.over);
  if(s.over!=='gameover') s=first(S.autoPts(s));
  return {...row,over:s.over,skill:used.size,final:sum(s),power:S.evaluate(s).power,beat:s.beatEarned||0,prize:s.fameTotal||0};
}
const n = Number(process.argv[2]||10);
assert.ok(Number.isSafeInteger(n) && n>0);
if(latest) {
  assert.equal(A.techsOf('Floriel').length,18);
  const test={};
  for(const sp of ['Ark','Floriel']) {
    const init=A.newRun({species:sp,id:'sample',aid:'mua'});
    const rows=[];
    for(let i=0;i<n;i++) for(const aid of ['mua','atsu','kiki']) rows.push(run(false,sp,aid,i));
    test[sp]={stats:init.stats,apt:A.aptStr(sp),type:init.type,initial:init.techs,skills:A.techsOf(sp).length,out:stats(rows)};
  }
  console.log(JSON.stringify(test,null,2));
  process.exitCode=0;
  return;
}
const rows = [],other=[];
for(let i=0;i<n;i++) for(const species of A.speciesList) for(const aid of ['mua','atsu','kiki']) {
  const a=run(false,species,aid,i);
  rows.push(a);
  const b=a.over==='gameover' ? a : run(true,species,aid,i);
  other.push(b);
  assert.equal(a.over==='gameover',b.over==='gameover');
  assert.equal(a.fights.find(f=>f.stage==='middle')?.sum,b.fights.find(f=>f.stage==='middle')?.sum);
}
function avg(xs) { return xs.length ? +(xs.reduce((x,y)=>x+y)/xs.length).toFixed(2) : null; }
function stats(rows){
  const out = {n:rows.length};
  const fights=rows.flatMap(x=>x.fights);
  for(const stage of ['debut','retry','junior','middle','pro','cup','f1','f2','f3']){
    const f=fights.filter(x=>x.stage===stage), wins=f.filter(x=>x.won).length;
    out[stage]=[wins,f.length,avg(f.map(x=>x.sum)),avg(f.map(x=>x.opp))];
  }
  for(const key of ['init','skill','train','rest','play','shugyo','final','power','beat','prize']) out[key]=avg(rows.map(x=>x[key]));
  out.clear=rows.filter(x=>x.over==='done').length;
  out.fail=rows.filter(x=>x.over==='gameover').length;
  out.noFailStats=avg(rows.filter(r=>r.over!=='gameover').map(r=>r.final));
  return out;
}
function groups(rs) {
  return Object.fromEntries([['all',stats(rs)], ...['mua','atsu','kiki'].map(a=>[a,stats(rs.filter(r=>r.aid===a))]), ...A.speciesList.map(s=>[deps.ALL_PLAYER_MONSTERS[s].name, stats(rs.filter(r=>r.species===s))])]);
}
const midWin = r => r.fights.find(f=>f.stage==='middle')?.won;
const flip = (before,after) => rows.filter((a,i)=>midWin(a)===before && midWin(other[i])===after).length;
console.log(JSON.stringify({A:groups(rows),B:groups(other),winToLoss:flip(true,false),lossToWin:flip(false,true)},null,2));

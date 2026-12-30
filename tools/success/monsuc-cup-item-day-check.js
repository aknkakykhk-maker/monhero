#!/usr/bin/env node
// 大会の日の持ち物は育成の日と別に1個。同月の連戦、再戦、復元で増えない。
'use strict';
const assert = require('assert/strict');
const { load } = require('./load');
const { SUC: S } = load();
const c = x => JSON.parse(JSON.stringify(x));
const run = (turn=1, extras={}) => ({ ...S.newRun({ id:'cup-item-check',species:'Mocchi',aid:'mua',rankBeta3:true,rankBeta4:true }), turn, debutWon:turn>5, bag:{ oil:5, oilyoil:4, herb:4, elixir0:2,elixir1:2,elixir2:2,elixir3:2,fruit_pow:2,prune:2 }, items:{sand:2,rainbow:2},...extras });
function use(s,k='oil') { const r=S.useItem(s,k); assert(r.out.ok,k+' を使えない'); assert.equal(r.state.bag[k],s.bag[k]-1); assert.equal(r.state.turn,s.turn); assert.equal(r.state.itemTurn,s.turn); return r.state; }
function blocked(s,k='oil',why=null) { const r=S.useItem(s,k); assert.equal(r.out.ok,false,k+' が2回使えた'); if(why) assert.equal(r.out.why,why); assert.deepEqual(r.state,s); }
function act(s,a={kind:'train',stat:'pow'}) { const r=S.act(s,a); assert(r.out.ok,JSON.stringify(r.out)); return r.state; }
function end(s) { const r=S.endTurn(s); assert(r.out.ok); return r.state; }
function settle(s,won=true){ const r=S.settle(s,won); assert(r.out.ok); return r.state; }
const old = run(5,{battle:{kind:'debut',round:0},itemTurn:5});
const saved = S.restore(c(old)); assert.equal(saved.itemTurn,5); blocked(saved);
// 普通の育成の日: 使う、2個目は断る、次の日は1個。
let s=run(2); s=use(s); blocked(s); s=end(act(s)); assert.equal(s.battle,null); assert.equal(s.turn,3); use(s);
// 期末の大会、デビュー戦、ヒーローズファイナル。
for(const turn of [5,17,29,41,44,45,46]){
  let t=use(run(turn)); t=end(act(t)); assert(t.battle); assert.equal(t.itemTurn,0); assert.equal(t.turn,turn);
  // 汁4種とトレーニングの実は大会の日に使えない。赤汁の elixir=0 も漏らさない。
  for(const k of ['elixir0','elixir1','elixir2','elixir3']) { assert.equal(S.itemUsable(t,k),false); blocked(t,k,'elixir-day'); }
  assert.equal(S.itemUsable(t,'fruit_pow'),false); blocked(t,'fruit_pow','fruit-day');
  t=use(t,'oilyoil'); blocked(t,'herb'); const restored=S.restore(c(t)); assert.equal(restored.itemTurn,turn); blocked(restored,'herb');
  for(const k of ['sand','rainbow']){const r=S.rematch(t,k); assert(r.out.ok); assert.equal(r.state.itemTurn,turn); blocked(r.state,'herb'); t=r.state;}
  const n=settle(t); if(!n.over) {assert.equal(n.turn,turn+1);use(n,'herb');}
  console.log('OK: 大会の1個と復元・砂時計2種、次月 '+turn);
}
// デビュー戦で負けた後の再挑戦。
s=settle(use(end(act(use(run(5)))),'oilyoil'),false); assert(!s.debutWon&&s.debutLoss===1);
s=use(s); s=end(act(s,{kind:'retry'})); assert.equal(s.battle.kind,'debut'); assert.equal(s.itemTurn,0); s=use(s,'herb'); blocked(s);
// 月の自主大会を申し込んでも同じ。期末に続く強制大会へは同月1個を保持。
let ordinary=false, sameMonth=false;
for(let turn=6;turn<=41;turn++){let x=run(turn,{debutWon:true,hp:100,pop:100,stats:{life:999,pow:999,wise:999,hit:999,eva:999,tough:999}}); const cup=S.cupsOf(x).find(k=>k.entry.ok);if(!cup)continue;
  x=end(act(use(x),{kind:'cup',id:cup.id})); assert.equal(x.battle.kind,'cup'); assert.equal(x.itemTurn,0); x=use(x,'herb'); const y=settle(x);
  if(y.battle){assert.equal(y.turn,turn); assert.equal(y.itemTurn,turn); blocked(y); sameMonth=true;} else {assert.equal(y.turn,turn+1);use(y); ordinary=true;}
  if(ordinary&&sameMonth)break;
}
assert(ordinary&&sameMonth,'自主大会と期末連戦のケースが必要');
// 元のturnを使う効果（汁・果実・プルーン）の印は変更しない。
// 汁を使って修行 → 大会の生成でitemTurnのみクリア。
s=run(17,{tickets:3}); assert(S.itemUsable(s,'elixir2')); s=use(s,'elixir2'); assert.deepEqual(s.elixir,{d:2,turn:17});
const before=c(s.elixir);s=end(act(s,{kind:'shugyo',course:'fire',picks:[]}));assert(s.battle);assert.deepEqual(s.elixir,before);assert.equal(s.turn,17);assert.equal(s.itemTurn,0);
s=use(run(17),'fruit_pow');s=end(act(s));assert.equal(s.fruit.turn,17);assert.equal(s.itemTurn,0);
s=use(run(17),'prune');s=end(act(s));assert.equal(s.popTurn,17);assert.equal(s.itemTurn,0);
console.log('OK: 普通の日・自主大会・同月連戦・再挑戦・旧保存・汁/実/人気の効き・修行後');

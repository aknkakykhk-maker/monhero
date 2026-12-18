const a=require('node:assert/strict'),{candidate}=require('./model.cjs');
const run=(n,m,o={})=>candidate({j:{MARVELOUS:m,MISS:n-m},complete:true,all:m===n,...o});let variants=0;
for(let n=1;n<=100;n++){let prev=0;for(let m=0;m<=n;m++){let r=run(n,m);a.ok(r.prob>=prev);prev=r.prob;if(2*m<n)a.equal(r.kind,'never');else if(m===n)a.equal(r.kind,'super');else if(100*m>=95*n)a.equal(r.kind,'crit');else a.equal(r.kind,'roll');variants++}}
for(const k of [0,1,49,50,79,80,94,95,99,100]){const x=run(100,k);a.equal(run(100,k,{complete:false}).kind,'never');a.equal(run(100,k,{atk:false}).kind,'never');if(k<50)a.equal(run(100,k,{bonus:.95}).kind,'never');if(k>=50&&k<95)a.ok(run(100,k,{bonus:.95}).prob<1);}
const e=(actual,expected)=>a.ok(Math.abs(actual-expected)<1e-12);
e(run(20,10).prob,.1);e(run(20,16).prob,.5);e(run(20,18).prob,5/6);a.equal(run(20,19).prob,1);a.equal(run(20,20,{all:false}).kind,'crit');
a.equal(run(1000,949).kind,'roll');a.equal(run(1000,950).kind,'crit');a.equal(run(0,0).kind,'never');a.equal(run(19,19,{expectedCount:20}).kind,'never');
e(run(20,16,{bonus:.05,extra:.05}).prob,.55);e(run(20,16,{bonus:.05,extra:.05}).coef,1.35);
e(run(20,20,{bonus:.5,extra:.3}).coef,1.8);
for(const j of [{MARVELOUS:-1},{MARVELOUS:1.1},{MARVELOUS:NaN},{MARVELOUS:1,JUST:5},null])a.equal(candidate({j,complete:true,all:true}).kind,'never');
console.log('整数境界・単調性 '+variants+'組。途中終了・防御/支援、負/小数/不正、無判定、達成称号なし、装備補正の上限を合格。');
for(const x of [.8,.9,.95,.98])console.log('1ノーツM率',x,'仮の独立の場合、全てMになる確率', [26,30,37,44,55].map(n=>(100*x**n).toFixed(3)+'%').join(' / '));

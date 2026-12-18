// node tools/mode/beat-quest-support-result-check.js
// 本体の支援処理が残した数と効果を、そのまま結果の札へ渡す。上限・戦闘不能・回復以外の攻撃も含む。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const ROOT = path.resolve(__dirname, '../..');
const deps = path.join(ROOT, 'tools/node_modules');
const jsx = require(path.join(deps, '@babel/core'));
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const parts = 'monster-hero/src/parts/';
const ctx = vm.createContext({ React: { Fragment: 'fragment', createElement: (t, props, ...children) => ({ t, props, children }), useEffect: () => {} } });
const battle = jsx.transformSync(fs.readFileSync(path.join(ROOT, parts + '39-beat-quest-battle.jsx'), 'utf8'), { presets: [[require.resolve(path.join(deps, '@babel/preset-react')), { runtime: 'classic' }]], babelrc: false, configFile: false }).code;
vm.runInContext(read(parts + '39-beat-quest-turn.jsx') + '\n' + battle + '\nthis.api = { apply:beatQuestSupportApply, total:BeatQuestTotal, log:beatQuestSupportLogText, cards:BEAT_QUEST_SUPPORT_TEXT };', ctx);
const { apply, total, log, cards } = ctx.api;
const txt = node => node == null ? '' : Array.isArray(node) ? node.map(txt).join('') : typeof node === 'object' ? txt(node.children) : String(node);
const cls = (node, name) => !node || typeof node !== 'object' ? null : node.props?.className === name ? node : (node.children || []).map(x=>cls(x,name)).find(Boolean);
let count=0;
const check=(desc,fn)=>{fn();count++;console.log('OK',desc)};
function sample(sup,rate) {
  const b = {members:[{hp:99,guts:95},{hp:70,guts:99},{hp:0,guts:30}].map((m,i)=>({...m,hpMax:100,sp:'Kyubi',name:'味方'+i})), foe:{name:'敵'}, log:[]};
  const t={id:'check',name:'検査のわざ',role:sup,slot:'f',rank:2};
  apply(b,0,t,{rate}); const l=b.log[0], el=total({b,log:l});
  return {b,l,cap:txt(cls(el,'h')),amt:txt(cls(el,'sum')),all:txt(el),record:log(l)};
}
for (const kind of ['heal','mend','guts','wind','cheer','guard']) for(const rate of [0,.6,.9,1]){
  check(kind+' '+rate,()=>{
    const {b,l,cap,amt,all,record}=sample(kind,rate); const plus='+'+l.v+(kind==='cheer'||kind==='guard'?'%':'');
    assert.equal(amt,plus);assert(record.includes(amt));
    const m=b.members;
    assert.equal(m[2].hp,0);assert.equal(m[2].guts,30);assert(!(m[2].buffs||[]).length);
    if(['heal','mend'].includes(kind)){
      assert(cap.includes('ライフ')&&cap.includes('合計'));assert.equal(l.v,(m[0].hp-99)+(m[1].hp-70));
      if(kind==='mend'){assert(all.includes('ガッツ'));assert(record.includes('ガッツ'));assert((m[0].guts-95)<=5&&(m[1].guts-99)<=1)}
    }else{
      assert(!cap.includes('ライフ'));assert.equal(m[0].hp,99);assert.equal(m[1].hp,70);
      if(kind==='guts'){assert(cap.includes('ガッツ')&&cap.includes('最大'));assert.equal(m[0].guts-95,Math.min(l.v,5));assert.equal(m[1].guts-99,Math.min(l.v,1))}
      if(kind==='wind'){assert(cap.includes('素早さ')); assert.equal(m[0].buffs?.[0]?.v||0,l.v)}
      if(kind==='cheer'){assert(cap.includes('次の攻撃'));assert.equal(Math.round(((m[0].cheer||1)-1)*100),l.v)}
      if(kind==='guard'){assert(cap.includes('防御')); assert.equal(Math.round(((b.wall||1)-1)*100),l.v)}
    }
  });
}
check('満タンの回復は合計+0',()=>{const b={members:[{hp:100,hpMax:100,guts:100,sp:'Kyubi',name:'味方'}],log:[]};
  apply(b,0,{id:'x',name:'回復の検査',role:'mend',slot:'f',rank:2},{rate:1});
  assert.equal(txt(cls(total({b,log:b.log[0]}),'sum')),'+0');assert.equal(b.members[0].guts,100)});
check('癒しの花は種類なしでも回復',()=>assert.match(log({k:'heal',v:9}),/ライフ.*合計.*\+9/));
check('未登録の種類をライフとして表示しない',()=>assert(!log({sup:'unknown',v:0}).includes('ライフ')));
check('技の札にも両方の説明がある',()=>{assert(cards.wind.includes('素早さ')); assert(/ライフ.*ガッツ/.test(cards.mend))});
for(const k of ['ally','foe'])check('支援でない結果 '+k,()=>{const b={members:[{name:'味方'}],foe:{name:'敵'}};
  const el=total({b,log:{k,i:0,target:'one',aim:0,tech:'技',v:32,rate:60}});
  assert.equal(txt(cls(el,'sum')),'32');assert.equal(txt(cls(el,'h')),k==='ally'?'合計ダメージ':'受けたダメージ')});
console.log('合格 '+count+'件');

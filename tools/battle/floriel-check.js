// フロリエルの公開条件、手札、満開の追撃、強化の持続時間を検査する。
'use strict';
const fs=require('fs'), vm=require('vm'), assert=require('node:assert/strict');
const code=fs.readFileSync(__dirname+'/../../monster-hero/src/parts/32-tactics-units.jsx','utf8');
for (const open of [false,true]) {
  const ctx={FLORIEL_OPEN:open,assert};
  vm.runInNewContext(code+'\n'+`
  const def=tacticsExDefOf('Floriel');
  assert.equal(!!def,FLORIEL_OPEN);
  if(def){
    assert.equal(def.usesPerWave,true);
    assert.equal(def.maxUses,1);
    const party=[{hp:1},{hp:1},{hp:0},{hp:1}];
    assert.equal(florielEligibleSlots(party,0,[1]).join(','),'3');
    assert.equal(florielEligibleSlots(party,0,[1,3]).length,0);
    assert.equal(florielFollow([{slot:1,dmg:103},{slot:2,dmg:20}],[1,2],true),0);
    const card=ownerSlotIdx=>({type:'unique',ownerSlotIdx});
    const pile={hand:[1,2,3,4,5],deck:[card(1),card(2)],graveyard:[card(3)]};
    const got=florielDraw(pile,[1,2,3],[0,1]);
    assert.equal(got.hand.length,5);
    assert.equal(got.hand[1],2);
    assert.equal(got.hand.filter(c=>c.type==='unique').length,3);
    assert.equal(florielDraw(pile,[1,2,3],[0,1,2]),null);
    assert.equal(florielDraw(pile,[],[]),null);
    assert.equal(florielFollow([{slot:1,dmg:103},{slot:1,dmg:20}],[1,2]),0);
    assert.equal(florielFollow([{slot:1,dmg:103},{slot:2,dmg:20},{slot:0,dmg:60}],[1,2]),61);
    for(const flowers of [1,2,3]){
      const state=applyTacticsExUse(null,{def,slot:0,monId:'Floriel',now:{wave:1,turn:3},snapshot:{flowers}});
      assert.equal(florielActive(state,1,3).flowers,flowers);
      assert.equal(tacticsExCardBonusTotal(state,[{id:"Floriel"}],{wave:1,turn:3}),flowers===3?2:1);
      assert.equal(florielActive(state,1,4),undefined);
      for(const turn of [3,4,5,6]){
        const u=applyTacticsExStats({id:'Floriel',atk:130},state,0,{wave:1,turn});
        assert.equal(u.atk,turn<6?130+flowers*13:130);
      }
      assert.equal(tacticsExUsesOf(resetTacticsExWaveUses(state),0,'Floriel'),0);
    }
  }`,ctx);
}
console.log('OK Floriel');

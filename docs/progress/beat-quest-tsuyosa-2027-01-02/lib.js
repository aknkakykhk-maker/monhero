
const J=require('../../../tools/mode/beat-quest-measure').measurePort({journey:true});
const exp=(l)=>{let e=0;for(let k=1;k<l;k++)e+=J.beatQuestExpToNext(k);return e;};
const mk=(g,i)=>({uid:`bqa-g${i}`,from:'quest',plus:0,star:1,...g,...(g.tier?{armorTier:g.tier}:{})});
const member=(sp,lv,ws=[],gs=[],slots=4,boss=1)=>{const arms=J.beatQuestNormalizeArms({items:ws.map((w,i)=>({uid:'a'+i,rarity:'N',tier:1,plus:0,dup:0,...w}))});const party={members:[{sp,exp:exp(lv)}],bank:{},techs:{}},key=J.beatQuestMemberKey(party.members[0]);
 const items=gs.map(mk),arm=items.find(x=>J.beatQuestStoryEquipKind(x)==='armor'),acc=items.filter(x=>x!==arm).map(x=>x.uid);
 const equip={gear:{items:[]},loadout:{},arms,armWield:{[key]:[0,1,2,3].map(i=>ws[i]?'a'+i:null)},armSlots:slots,common:{gear:{items},loadout:{quest:{}}},storyEquip:{members:{[key]:{armor:arm?arm.uid:null,acc}}}};
 return J.beatQuestTurnStart({party,boss:J.beatQuestStoryBossOf(boss),tier:2,equip,progression:true}).members[0];};
module.exports={J,member,exp,F:J.beatQuestForceOf};

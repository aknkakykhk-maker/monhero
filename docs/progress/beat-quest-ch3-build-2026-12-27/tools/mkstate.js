// 港を目安の半分で回った隊(成績80%)の続き。第n話クリアの保存を作る  node このファイル <書き出すフォルダ>
const R = require('path').resolve(__dirname, '../../../..') + '/', OUT = process.argv[2];
const { plans, run } = require(R+'tools/mode/beat-quest-port-balance');
const fs=require('fs'); let c=null; run(plans['半分'],.8,(x)=>{ c ||= x; });
for (let n=20;n<=30;n++) {
  if(n>20) { c.grow(n,false,['minion','minion','boss']); c.grow(n,true,['minion','minion','minion','boss']); }
  const {party,equip}=c.set(Math.min(30,n+1)), ids=Array.from({length:n},(_,i)=>i+1), gifts=[];
  const items=equip.arms.items.map(w=>({...w}));
  const put=(k,v)=>{o[k]=JSON.stringify(v);}, o={};
  put('mh_beat_quest_story_v2',{v:1,started:ids,cleared:ids});
  put('mh_beat_quest_starter_v2',{v:1,pick:'Mocchi',joined:['Tiger','Suezo']});
  put('mh_beat_quest_party_v2',{members:party.members.map(m=>({sp:m.sp,exp:m.exp})),bank:Object.fromEntries(party.members.map(m=>[m.sp,m.exp])),techs:{}});
  put('mh_beat_quest_weapons_v3',{v:3,items}); put('mh_beat_quest_wield_v3',equip.armWield);
  o.mh_beat_quest_preview_proto='1';
  fs.mkdirSync(OUT,{recursive:true}); fs.writeFileSync(OUT+'/s'+n+'.json',JSON.stringify(o));
}
console.log('exp', c.info());

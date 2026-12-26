// 採用された全デッキの復元。判定は復活対象の種族が完全一致するか。
const E=require('./arena'),{db,kits}=E, fs=require('node:fs')
const counts=new Map()
for(const mode of ['master','easy','equal','kits']){
  const lv=['equal','kits'].includes(mode)?'hard':mode
  const rows=fs.readFileSync(process.argv[2]+'/'+mode+'.jsonl','utf8').trim().split('\n').map(x=>JSON.parse(x))
  for(const {a,b,seed,first,inc} of rows){
    if(first||!inc.some(h=>h.includes('128')))continue
    const key=mode+':'+seed
    const d2=E.build(b,lv,key+'b'),d1=E.build(a,lv,key+'a',mode==='easy'?d2:undefined)
    for(const [i,d] of [d1,d2].entries()){
      if(!d.cards.includes('128'))continue
      const id=mode+' / '+[a,b][i],tot=counts.get(id)||[0,0,0,0]
      const monsters=d.monsters.map(n=>db.monsters[n])
      const full=monsters.some(m=>m.species==='phoenix')
      const sub=monsters.some(m=>m.main==='phoenix'||m.sub==='phoenix')
      tot[0]++;tot[1]+=full;tot[2]+=!full&&sub;tot[3]+=!full&&!sub
      counts.set(id,tot)
    }
  }
}
console.log('\n## 復活先と助手の組み方\n\n128が採用された側を、先後の重複を除き乱数ごとに数えた。cardSpeTargets の復活先は KO かつ species が phoenix。派生の main や sub だけでは対象にならない。\n\n条件／作成者|採用組|純血あり|派生にのみあり|どちらもなし\n---|---|---|---|---')
for(const [id,v] of counts)console.log([id,...v].join('|'))

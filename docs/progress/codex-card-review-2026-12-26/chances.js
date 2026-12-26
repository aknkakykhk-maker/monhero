// 使用0の札に対し、プレイ可能だった対戦数を数え直す。
const E=require('./arena'),{db,kits}=E, fs=require('node:fs')
const ids=['070','128','148','228','254','345','910','275']
const totals=Object.fromEntries(ids.map(n=>[n,[0,0,0,0]]))
let phoenix=0
for(const mode of ['master','easy','equal','kits']){
  const lv=['equal','kits'].includes(mode)?'hard':mode
  const rows=fs.readFileSync(process.argv[2]+'/'+mode+'.jsonl','utf8').trim().split('\n').map(x=>JSON.parse(x))
  for(const {a,b,seed,first,held,w,t,used} of rows){
    if(!held.some(h=>h.some(n=>ids.includes(n))))continue
    const key=mode+':'+seed
    const d2=E.build(b,lv,key+'b'),d1=E.build(a,lv,key+'a',mode==='easy'?d2:undefined),ds=[d1,d2]
    const ps=[a,b].map((u,i)=>E.cardAiPolicy(lv==='hard'||kits.includes(u)?'kyuko':u,lv,{sameBlood:!!ds[i].sameBlood,playerRole:lv!=='hard'&&kits.includes(u)}))
    const can=[new Set(),new Set()],cash=[new Set(),new Set()]
    const end=E.play(db,ds,ps,seed,first,(s,p,act)=>{
      const h=s.players[p].hand
      if(!h.some(n=>ids.includes(n)))return
      if(['guts','setupGuts'].includes(act.type))for(const j of act.hand||[])cash[p].add(h[j])
      for(const o of E.cardLegalActions(db,s)){
        if(!['guard','attack','breeder'].includes(o.type))continue
        for(const j of [o.hand].flat())can[p].add(h[j])
      }
    })
    if(w!==end.winner||t!==end.turn)throw Error('再現失敗')
    for(const i of [0,1])for(const n of ids)if(held[i].includes(n)){
      const v=totals[n]; v[0]++;v[1]+=can[i].has(n);v[2]+=cash[i].has(n);v[3]+=used[i].includes(n)
      if(n==='128'&&ds[i].monsters.some(m=>db.monsters[m].species==='phoenix'))phoenix++
    }
  }
}
console.log('# 使用ゼロの内訳\n\n手札に来た対戦を同じ種・デッキ・手番で再生し、勝者と終了手番の一致を確認。本人が選ぶ各時点で cardLegalActions がその札の出し方を1つでも返した対戦を数えた。手を変えた場合は含まない。ガッツ化は準備段階と通常のガッツ選択のみ。各列は対戦の片側につき最大1回で、別の時点や複数枚なら重複する。比較用に275も掲載。\n\n札|手札|出せた|ガッツ化|使用\n---|---|---|---|---')
for(const n of ids)console.log([n+' '+db.cards[n].name,...totals[n]].join('|'))
console.log('\n128が手札に来た側のうち、開始時に純血ヒノトリがいたのは'+phoenix+'件。')

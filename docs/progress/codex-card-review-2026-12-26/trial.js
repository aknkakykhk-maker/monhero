// 初期3組の総当たりと同じ乱数。1条件ごとにカード表を複製する。
const E=require('./arena'), {db,kits}=E
const cases={'014':['damage',3],'024':['guts',2],'039':['damage',3],'003→006':null}
const mode=process.argv[2]
const mine=db.starters.miracle, policies=[0,1].map(()=>E.cardAiPolicy('kyuko','hard'))
for(const [id,change] of Object.entries(cases)){
  if((mode==='combo')!==!change)continue
  const alt=structuredClone(db)
  if(change)alt.cards[id][change[0]]=change[1]
  const mod=change?mine:{...mine,cards:mine.cards.map(n=>n==='003'?'006':n)}
  if(E.cardDeckProblems(alt,mod).length)throw Error('デッキ不正')
  for(const [j,k] of kits.slice(0,2).entries()){
    for(let i=0;i<500;i++){
      const seed=4020000+10000*j+i
      for(const first of [0,1]){
        const t=E.play(alt,[db.starters[k],mod],policies,seed,first)
        console.log(JSON.stringify({id,k,seed,first,w:t.winner,t:t.turn,r:t.reason}))
      }
    }
  }
}

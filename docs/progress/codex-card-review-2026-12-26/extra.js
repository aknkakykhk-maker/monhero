// EASYでの波及（両方の同番号に適用）、およびHARD同士で既存の別の札に差し替える対照。
const E=require('./arena'),{db,kits,ids}=E
function run(id,alt,k,ds,ps,seed){
  for(const first of [0,1]){
    const t=E.play(alt,ds,ps,seed,first)
    console.log(JSON.stringify({id,k,seed,first,w:t.winner,t:t.turn,r:t.reason}))
  }
}
if(process.argv[2]==='easy'){
  for(const id of ['014','024','039']){
    const alt=structuredClone(db)
    if(id==='024')alt.cards[id].guts--
    else alt.cards[id].damage++
    for(const [j,w] of ids.entries())for(let i=0;i<100;i++){
      const seed=2000000+30000*(j+1)+i
      const b=db.starters.miracle,a=E.build(w,'easy','easy:'+seed+'a',b)
      run(id,alt,w,[a,b],[E.cardAiPolicy(w,'easy',{sameBlood:!!a.sameBlood}),E.cardAiPolicy('kyuko','easy',{playerRole:true})],seed)
    }
  }
}else{
  for(const [slot,x,y] of process.argv[2]==='guard'?[[1,'059','109']]:[[0,'085','089'],[1,'059','054']]){
    const mine=db.starters[kits[slot]]
    const mod={...mine,cards:mine.cards.map(n=>n===x?y:n)}
    if(E.cardDeckProblems(db,mod).length)throw Error('デッキ不正')
    for(const [j,[a,b]] of [[0,1],[0,2],[1,2]].entries()){
      if(slot!==a&&slot!==b)continue
      const ds=[a,b].map(i=>i===slot?mod:db.starters[kits[i]])
      for(let i=0;i<500;i++)run(x+'→'+y,db,kits[slot===a?b:a],ds,ds.map(()=>E.cardAiPolicy('kyuko','hard')),4010000+j*10000+i)
    }
  }
}

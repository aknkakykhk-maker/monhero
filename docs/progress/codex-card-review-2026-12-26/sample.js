// node sample.js master|easy|equal|kits [組ごとの乱数の数] > 作業用.jsonl
const E=require('./arena'), {ids,kits,db}=E
const mode=process.argv[2], n=Number(process.argv[3]||60)
const lv=['equal','kits'].includes(mode)?'hard':mode
const equal=['equal','kits'].includes(mode)
const left=mode==='kits'?kits:ids
const right=mode==='easy'||mode==='kits'?kits:ids
const policy=(w,d)=>E.cardAiPolicy(equal||kits.includes(w)?'kyuko':w,lv,
  {playerRole:!equal&&kits.includes(w),sameBlood:!!d.sameBlood})
let pair=0
for(const a of left) for(const b of right){
  if(left===right && left.indexOf(a)>=left.indexOf(b))continue
  pair++
  for(let i=0;i<n;i++){
    const seed=1e6*(['master','easy','equal','kits'].indexOf(mode)+1)+10000*pair+i
    const key=mode+':'+seed
    const d2=E.build(b,lv,key+'b'), d1=E.build(a,lv,key+'a',mode==='easy'?d2:undefined)
    const decks=[d1,d2], policies=[policy(a,d1),policy(b,d2)]
    for(const d of decks)if(E.cardDeckProblems(db,d).length)throw Error(JSON.stringify(E.cardDeckProblems(db,d)))
    for(const first of [0,1]){
      const held=[new Set(),new Set()], used=[[],[]], odd=[],combo=[[],[]]
      const st=E.play(db,decks,policies,seed,first,(s,p,act,next)=>{
        const hand=s.players[p].hand
        for(const no of hand)held[p].add(no)
        const plays=['breeder','attack','guard','pray'].includes(act.type)
        if(plays&&act.hand!=null){
          const nos=[act.hand].flat().map(j=>hand[j])
          used[p].push(...nos)
          if(nos.length>1)combo[p].push(nos.join('+'))
        }
        // 「見送って即敗北」と「合法な守りで今回の攻撃を生存」の両方が確かめられる箇所
        if(act.type==='pass'&&next.winner===1-p){
          for(const g of E.cardGuardOptions(db,s)){
            let t=E.cardApplyAction(db,s,g)
            while(t?.pending)t=E.cardApplyAction(db,t,{type:'pass'})
            if(t && t.winner!==1-p){odd.push({turn:s.turn,p,attack:s.pending.main,life:s.players[p].mons.map(m=>m.life),guts:s.players[p].guts.length,card:hand[g.hand],after:t.players[p].mons.map(m=>m.life)});break}
          }
        }
        // 攻撃終了を選んだ局面から、守りを挟む余地がない即勝ちを探す
        if(act.type==='endAttacks'&&s.players[1-p].mons.filter(m=>!m.ko).length===1){
          for(const o of E.cardAttackOptions(db,s)){
            let t=E.cardApplyAction(db,s,o)
            while(t?.pending&&!E.cardGuardOptions(db,t).length)t=E.cardApplyAction(db,t,{type:'pass'})
            if(t?.winner===p){odd.push({turn:s.turn,p,win: o.hand.map(j=>hand[j]),guts:s.players[p].guts.length,life:s.players[1-p].mons.map(m=>m.life)});break}
          }
        }
      })
      if(!i && st.winner!==E.cardSimulate(db,{decks,policies,seed,first}).winner)throw Error('勝者不一致')
      console.log(JSON.stringify({a,b,seed,first,w:st.winner,t:st.turn,r:st.reason,inc:decks.map(d=>[...new Set(d.cards)]),held:held.map(h=>[...h]),used,combo,odd}))
    }
  }
}

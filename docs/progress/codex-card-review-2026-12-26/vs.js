// card-ai-balance.js --vs starter に合わせた補足。違いは同じシードで先後を対に取ること。
const E=require('./arena'),{db,ids,kits}=E
const lv=process.argv[2], games=40
const pm=a=>{
  const m=a.reduce((s,n)=>s+n,0)/a.length
  const se=Math.sqrt(a.reduce((s,n)=>s+(n-m)**2,0)/(a.length*(a.length-1)))
  return (m*100).toFixed(1)+' ± '+(196*se).toFixed(1)
}
console.log('## '+lv.toUpperCase()+' 初期3組を相手にした助手の勝率\n\n各助手は初期1組につき40種×先後、全体で240戦。初期側も同難易度のきゅうこ（playerRole）。助手は初期側のデッキを渡して生成。±は同じ種で組にした近似95%幅。各列とも助手側から見た勝率。\n\n助手|勝数|全体%|対スピード%|対パワフル%|対ミラクル%\n---|---|---|---|---|---')
let next=lv==='master'?5e6:6e6
for(const [j,w] of ids.entries()){
  const rates=kits.map(k=>Array.from({length:games},(_,i)=>{
    const b=E.build(k,lv,'kit'),a=E.build(w,lv,[w,lv,k,i].join(':'),b), seed=++next
    const ps=[E.cardAiPolicy(w,lv,{sameBlood:!!a.sameBlood}),E.cardAiPolicy('kyuko',lv,{playerRole:true})]
    return [0,1].filter(first=>E.play(db,[a,b],ps,seed,first).winner===0).length/2
  }))
  console.log([['みゅあ','ももすけ','きき','きゅうこ','ドラ','あつ','ソラシド','えるびん'][j],rates.flat().reduce((s,n)=>s+2*n,0),pm(rates.flat()),...rates.map(pm)].join('|'))
}
console.log()

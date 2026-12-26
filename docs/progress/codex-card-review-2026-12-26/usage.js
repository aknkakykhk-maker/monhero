// 対戦ごと・持ち主ごとに1回まで数える。条件付き勝率の分散は種ごとの残差から算出。
const E=require('./arena'),{db}=E,fs=require('node:fs'),path=require('node:path')
const cards=Object.keys(db.cards).sort(),stats=new Map(),pairs=new Map()
const modes=['master','equal','easy','kits']
function rec(map,k){
  if(!map.has(k))map.set(k,{inc:0,held:0,plays:0,u:[0,0,0,0],win:0,n:0,clusters:new Map()})
  return map.get(k)
}
function use(t,r,i,m) {
  t.u[m]++;t.n++
  const won=+(r.w===i)
  t.win+=won
  const a=t.clusters.get(r.seed)||[0,0]
  a[0]+=won;a[1]++
  t.clusters.set(r.seed,a)
}
for(const [m,file] of modes.entries()){
  const rows=fs.readFileSync(path.join(process.argv[2],file+'.jsonl'),'utf8').trim().split('\n').map(x=>JSON.parse(x))
  if(rows.length!==[4480,4480,4800,3000][m])throw Error('試合数')
  for(const r of rows)for(let i=0;i<2;i++){
    for(const c of r.inc[i])rec(stats,c).inc++
    for(const c of r.held[i])rec(stats,c).held++
    for(const c of r.used[i])rec(stats,c).plays++
    for(const c of new Set(r.used[i]))use(rec(stats,c),r,i,m)
    for(const c of new Set(r.combo[i].map(s=>s.split('+').sort().join('+'))))use(rec(pairs,c),r,i,m)
  }
}
const pct=(a,b)=>b?(100*a/b).toFixed(1):'—'
const rate=t=>{
  const k=t.clusters.size
  if(k<30||Math.min(t.win,t.n-t.win)<5)return '少数'
  const p=t.win/t.n
  const variance=[...t.clusters.values()].reduce((s,[w,n])=>s+(w-p*n)**2,0)*k/(k-1)/t.n**2
  return pct(t.win,t.n)+' ± '+(196*Math.sqrt(variance)).toFixed(1)
}
const name=n=>n+' '+db.cards[n].name
const list=cards.map(c=>[c,rec(stats,c)])
console.log('# 使用の偏り\n\n基本16,760戦の両者、計33,520デッキ。採用は1枚以上入る、手札は本人の判断時に1回以上持つ、使用は1回以上技・付加・守り・全体として出す。ガッツ化や捨てるだけの札を除く。延べ枚数だけは同じ試合の重複も数える。使用内訳は MASTER／共通HARD／EASY／初期同士。\n')
const missing=list.filter(([,t])=>!t.inc),unused=list.filter(([,t])=>t.inc&&!t.n)
console.log('387枚のうち採用なし'+missing.length+'枚、採用あり使用なし'+unused.length+'枚、使用あり'+(387-missing.length-unused.length)+'枚。採用なしはこの組み方で選ばれなかっただけ。使用なしの内訳は '+(unused.map(([c,t])=>name(c)+'（手札'+t.held+'）').join('、')||'該当なし')+'。\n')
console.log('勝率は使用した側に限定。±は同じ種の先後と両陣営をまとめ、種ごとの「勝ち数 − 推定勝率×使用側数」の平方和から求めた近似95%幅。使用した種30組未満または勝敗どちらか5未満では省略。引きやすさ、打ち手、決着間際まで生き残ること、優勢時だけ出せる条件に左右され、札の効果量とは区別する。\n')
console.log('## 同時に出した組（順不同）\n\n組|使用|内訳|勝|使用時勝率%\n---|---|---|---|---')
for(const [k,t] of [...pairs].sort((a,b)=>b[1].n-a[1].n))console.log([k.split('+').map(name).join(' ＋ '),t.n,t.u.join('／'),t.win,rate(t)].join('|'))
console.log('\n## 全札\n\n札|採用|手札|使用|使用／手札%|延べ枚数|使用内訳|勝|使用時勝率%\n---|---|---|---|---|---|---|---|---')
for(const [k,t] of list)console.log([name(k),t.inc,t.held,t.n,pct(t.n,t.held),t.plays,t.u.join('／'),t.win,t.n?rate(t):'—'].join('|'))

// 意図的な雑さを区別するため、作った局面で同じ合法手を最後まで適用する。
const E=require('./arena'),{db}=E
const pass={type:'pass'}
const apply=(s,a)=>{const t=E.cardApplyAction(db,s,a);if(!t)throw Error('適用不能');return t}
console.log('# 守りを重ねれば生存できる局面\n\n初期パワフル対スピードから、15手番目の攻撃直前を設定。受け手は最後のモッチー、ガッツ0、まるまる2枚。攻撃はゴーレムのちから技。手札と残りライフを固定した実験で、自然対戦での出現率の推定には使わない。両デッキに元から入る枚数を守っている。\n\n技|残り|防御0／1／2枚後のライフ|MASTERの初手が見送り（8人中）|雑さと戦術を外した場合\n---|---|---|---|---')
for(const n of ['026','027','029'])for(let hp=1;hp<=7;hp++){
  const s=E.cardCreateGame(db,{decks:[db.starters.powerful,db.starters.speed]})
  Object.assign(s,{phase:'main',active:0,turn:15})
  const [a,b]=s.players
  a.hand=[n];a.guts=['075','075','074','074','074'];b.hand=['106','106']
  b.mons.forEach((m,i)=>{m.ko=i!==2;m.life=i===2?hp:0})
  const t=apply(s,E.cardAttackOptions(db,s)[0])
  const choose=clean=>E.ids.filter(w=>{
    const policy=E.cardAiPolicy(w,'master',{noTactics:clean})
    if(clean)policy.level={...policy.level,sloppy:0,whim:0}
    return E.cardAiChooseAction(db,t,policy,()=>0.6).type==='pass'
  }).length
  const life=[0,1,2].map(count=>{
    let r=t
    for(let i=0;i<count;i++)r=apply(r,E.cardGuardOptions(db,r)[0])
    r=apply(r,pass)
    const m=r.players[1].mons[2]
    if((r.winner===0)!==m.ko)throw Error('決着の確認')
    return m.life
  })
  console.log([n+' '+db.cards[n].name+'（'+db.cards[n].damage+'点）',hp,life.join('／'),choose(false),choose(true)].join('|'))
}
console.log('\n乱数は最初の判断で毎回0.6。例として残り2、026でこぴん5点を受ける時、106まるまる1枚なら残り0、2枚なら残り2。最初の1枚ではKOが避けられないとき、cardAiChooseGuard が候補から外す条件と合う（82-card-battle-core.jsx の target.life <= after の行）。2枚を続けて出す手も比較する案。単独で足りる行、重ねても無理な行を対照にした。')

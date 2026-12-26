// 説明を読んで作った照合表。effects・プレビューの推定値を期待値に使わない。
const E=require('./arena'),{db}=E
const play=(s,a)=>{const t=E.cardApplyAction(db,s,a); if(!t)throw Error(JSON.stringify(a));return t}
const monsters=Object.values(db.monsters)
const deck=user=>({monsters:[monsters.find(m=>m.species===user)?.no||'C-009','C-001','C-003'],cards:Array(50).fill('100')})
function start(c,n,hp=9){
  const s=E.cardCreateGame(db,{decks:[deck(db.cards[n].user),deck(c.user)]})
  Object.assign(s,{phase:'main',turn:3,active:0})
  const [a,b]=s.players
  if(c.no==='163')[b.mons[0],b.mons[1]]=[b.mons[1],b.mons[0]]
  a.hand=[n]; b.hand=[c.no]; b.mons[0].life=hp
  for(const p of [a,b])p.guts=Array(8).fill('100')
  const target=['036','163','270','318'].includes(c.no)?1:0
  return play(s,E.cardAttackOptions(db,s).find(o=>!o.target||o.target.m===target))
}
console.log('# 守りの62枚\n\n実際の攻撃を出し、守りの候補と適用後の値を照合。数列は期待→実測。通常は100（力3）と131（賢3）、回避はさらに201（費用0）、142（同1）を使用。基本は対象のライフ9、ガッツ8に固定。可否・受けた量・反射量・支払い後のガッツを比較し、特記のあるものは追加効果も比較。×は出せない。特殊な行は欄内の順に記載。\n\n番号・名前|文|確認した値|判定\n---|---|---|---')
for(const c of Object.values(db.cards).filter(c=>['blk','dge'].includes(c.kind)).sort((a,b)=>a.no.localeCompare(b.no))){
  const id=c.no, notes=[],diff=[]
  const ck=(label,x,y)=>{notes.push(label+' '+x+'→'+y);if(String(x)!==String(y))diff.push(label)}
  if(id==='280'){
    let s=start(c,'F118')
    s=play(s,E.cardPrayOptions(db,s).find(o=>o.hand))
    ck('場なし・両札が捨て札',true,!s.field&&s.players[0].discard.includes('F118')&&s.players[1].discard.includes(id))
  }else{
    let tests=({'123':['104','100'],'163':['104'],'275':['103','100'],'111':['100','131','100'],'023':['100','131','103']})[id]||['100','131']
    if(c.kind==='dge'&&id!=='123')tests.push('201','142')
    for(const [i,n] of tests.entries()){
      const hp=id==='111'?[3,2,4][i]:9
      let s=start(c,n,hp)
      const q=s.players[1], g=E.cardGuardOptions(db,s).find(o=>o.mon===(id==='163'?1:0)&&(id!=='107'||o.to===1))
      const atk=db.cards[n], pow=atk.kind==='pow'
      const min=Number(c.text.match(/(\d)以上のガッツ/)?.[1]||0)
      const typeOK=pow?!['023','140','152','247'].includes(id):!('012 035 060 071 084 139 151 162 199 211 223 235 236 248 249 271 272 295 319 331 350'.split(' ').includes(id))
      const can=id==='275'?n==='103':id==='123'?n==='104':typeOK&&atk.guts>=min
      if(!can||!g){ck(n,can?'可':'×',g?'可':'×');continue}
      s=play(s,g)
      while(s.pending)s=play(s,{type:'pass'})
      const [a,b]=s.players,m=b.mons[0]
      const loss=b.mons.map((x,j)=>q.mons[j].life-x.life)
      let dmg=atk.damage,ret=0
      if(c.kind==='dge'||['162','176','107'].includes(id))dmg=0
      if(c.text.includes('−'))dmg=Math.max(0,dmg-Number(c.text.match(/−(\d)/)[1]))
      if(['151','211','084'].includes(id))dmg-=Math.floor(dmg/2)
      if(id==='084')ret=1
      if(id==='023'||id==='272'){ret=dmg;dmg=0}
      if(id==='249')dmg*=2
      if(id==='111')dmg=Math.min(dmg,hp-1)
      if(id==='163')dmg=6
      const got=[loss[['163','270','318'].includes(id)?1:0],a.mons[0].max-a.mons[0].life,b.guts.length]
      ck(n+(id==='111'?' 残'+hp:''),[dmg,ret,id==='109'?0:8-c.guts+(id==='911'?1:0)],got)
      if(['036','163','107','123'].includes(id))ck('他2体',id==='107'?[3,0]:[0,0],id==='163'?[loss[0],loss[2]]:loss.slice(1))
      if(['012','060','236','249'].includes(id))ck('次の力/賢/次々の力',[id==='249'?3:2,id==='236'?2:1,1],[E.cardTurnMultOf(m,4,'pow'),E.cardTurnMultOf(m,4,'int'),E.cardTurnMultOf(m,5,'pow')])
      if(['012','060','236'].includes(id))ck('空中期限',4,m.airUntil)
      if(id==='270')ck('空中期限',[-1,4,4],b.mons.map(x=>x.airUntil))
      if(id==='318')ck('水中期限',[3,3,3],b.mons.map(x=>x.waterUntil))
      if(id==='911')ck('ガッツに移動',true,b.guts.includes(id))
    }
  }
  console.log([id+' '+c.name,c.text,notes.join('、'),diff.length?'差 '+diff.join('、'):id==='111'?'補足と一致':'一致'].join('|'))
}

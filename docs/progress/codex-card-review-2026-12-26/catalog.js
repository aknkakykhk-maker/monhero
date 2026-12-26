// 元の転記表と配信用の表、対戦開始直後のモンスターを照合する。
const fs=require('node:fs'),E=require('./arena'),{db}=E
const path='tools/art-sources/card-battle/'
const all=fs.readdirSync(path).map(d=>path+d+'/cards.json').filter(f=>fs.existsSync(f)).map(f=>JSON.parse(fs.readFileSync(f)))
const list=key=>all.flatMap(o=>o[key]||[]).filter(x=>!x.excluded).sort((a,b)=>a.no.localeCompare(b.no))
const cards=list('skills'),mons=list('monster')
const same=(x,y)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(JSON.stringify([x,y]))}
const types={水中:'water',地上:'ground',空中:'air'},kinds={ちから:'pow',かしこさ:'int',特殊:'spe',防御:'blk',回避:'dge',全体:'fld'}
for(const [a,b] of [[cards,db.cards],[mons,db.monsters]])same(a.map(x=>x.no).sort(),Object.keys(b).sort())
for(const x of cards){
  const c=db.cards[x.no]
  same([x.name,kinds[x.kind],x.guts,x.damage??null,x.text||''],[c.name,c.kind,c.guts,c.damage??null,c.text||''])
}
console.log('# 転記表と開始状態\n\n原票 tools/art-sources/card-battle/*/cards.json の採用分と照合。技など'+cards.length+'枚は番号・名前・種類・費用・威力・本文が一致。絵の中の文字や翻訳の正しさは未照合。モンスター'+mons.length+'枚は各1回、初期配置で番号・名前・属性・現在と最大ライフ・メインとサブの種族を照合。原票で除外された C-060C は含めない。\n\n番号|名前|属性|ライフ|メイン／サブ|対戦開始時\n---|---|---|---|---|---')
const species=id=>id==='unknown'?'???':id?Object.values(db.monsters).find(m=>m.species===id).name:null
for(const x of mons){
  const d={...db.starters.speed,monsters:[x.no,'C-001','C-003']}
  const m=E.cardCreateGame(db,{decks:[d,d]}).players[0].mons[0]
  same([x.no,x.name,types[x.type],x.life,x.life,x.main||null,x.sub?.normalize('NFKC')||null],[m.no,m.name,m.type,m.life,m.max,species(m.main),species(m.sub)])
  console.log([x.no,x.name,x.type,x.life,x.main?x.main+'／'+x.sub:'純血','一致'].join('|'))
}

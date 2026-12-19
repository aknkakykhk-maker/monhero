'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const dir=process.cwd(),root=path.resolve(process.env.GAME_BASE),game=path.join(root,'monster-hero')
const read=f=>fs.readFileSync(f,'utf8'),get=f=>read(path.join(game,f)),digest=x=>crypto.createHash('sha256').update(x).digest('hex')
const lib=f=>require(path.join(root,'tools/node_modules',f))
const babel=lib('@babel/core'),plugin=lib('@babel/plugin-transform-react-jsx')
const opt={sourceType:'script',configFile:false,babelrc:false,comments:false,plugins:[[plugin,{runtime:'classic',pure:false}]],generatorOpts:{jsescOption:{minimal:true}}}
const compile=s=>babel.transformSync(s,opt).code
const ast=text=>JSON.stringify(babel.parseSync(text,opt).program.body,(k,v)=>['start','end','extra','loc','leadingComments','trailingComments','innerComments'].includes(k)?undefined:v)
const sections=[
{num:59,k:'masu',from:'function MasuMonsScreen(',to:null,stop:'const ASSISTANT_PARTNER_FX_CSS'},
{num:60,k:'card',from:'const renderMonsterCardBody =',to:'const getDistAptitude ='},
{num:60,k:'entries',from:'const monsterEntryMatchesLineage =',to:'const renderMonsterSortFilterBar ='},
{num:60,k:'roster',from:"gameState==='ROSTER'&&(",to:'\n        )}',first:"gameState === 'ROSTER' && React.createElement",stop:', rosterDetailMon && renderMonsterDetailModal',expr:true},
{num:60,k:'base',from:"gameState==='OWNED_MONSTERS'&&(",to:'\n        )}',first:"gameState === 'OWNED_MONSTERS' && React.createElement",stop:", gameState === 'PASTURE_SETTINGS' &&",expr:true}
]
const files={59:'59-screen-masu-mons',60:'60-app'}
const entry=num=>files[num]+'.jsx'
const originalText=new Map([59,60].map(n=>[n,get('src/parts/'+entry(n))]))
function original(num){return originalText.get(num)}
function proposed(num){return read(path.join(path.resolve(process.env.TRIAL_PARTS),entry(num)))}
function sourcePart(s,b){
 const a=s.indexOf(b.from),e=b.to?s.indexOf(b.to,a):s.length
 assert.ok(a>=0&&e>a,b.k+' source')
 return s.slice(a,e).trim()+(b.expr?')':'')
}
function compPart(s,b){
 const f=b.first||b.from,t=b.stop||b.to
 const a=s.indexOf(f),e=s.indexOf(t,a)
 assert.ok(a>=0&&e>a&&s.indexOf(f,a+f.length)<0,b.k+' compiled')
 return [a,e,s.slice(a,e).trim()]
}
const logs=[]
function project(data,num){
 for(const b of sections.filter(z=>z.num===num)){
   const [a,e,prior]=compPart(data,b)
   const before=compile(sourcePart(original(num),b)),after=compile(sourcePart(proposed(num),b))
   const a1=ast(prior),a2=ast(before)
   if(a1!==a2){
     let i=0;while(a1[i]===a2[i])i++
     throw Error(b.k+' mismatched prior '+a1.slice(i-30,i+80)+' || '+a2.slice(i-30,i+80))
   }
   const fresh=b.expr?after.replace(/;$/,''):after+'\n'
   assert.notEqual(ast(fresh),a1);logs.push({name:b.k,original:digest(prior),proposed:digest(fresh),match:true})
   data=data.slice(0,a)+fresh+data.slice(e)
 }
 return data
}
if(require.main===module){
 const vm=require('node:vm')
 for(const n of [59,60]){
   babel.parseSync(proposed(n),opt)
   const file=get('game/'+files[n]+'.js')
   new vm.Script(project(file,n))
   console.log(n,'AST OK',logs.filter(v=>v.match).length)
 }
}
module.exports={project,read,dir,root,game,get,lib,compile,ast,logs,files,proposed,original,digest}

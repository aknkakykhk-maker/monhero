'use strict'
const {browserStart,begin,engine,labels,bases,meta}=require('./start.cjs')
const {digest}=require('./proj.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const count=!!Number(process.env.COUNT)
const many=!!Number(process.env.MANY)
const n=Number(process.env.N||96)
const rounds=Number(process.env.ROUNDS||12)
const order=(process.env.ORDER||'current,trial').split(',')
async function benchmark(p){
 return p.evaluate(async({n,rounds,labels,many})=>{
   const results=[],raf=()=>new Promise(r=>requestAnimationFrame(r)),settle=async()=>{await raf();await raf()}
   const cards=()=>[...document.querySelectorAll('button.mh-mb-card')]
   const names=()=>cards().map(b=>[b.querySelector('.mh-monster-card-name').textContent,b.ariaPressed,b.innerText])
   const all=()=>[...document.querySelectorAll('button')],aria=s=>all().find(b=>b.getAttribute('aria-label')===s)
   const undo=()=>Object.keys(window.__counts).forEach(k=>window.__counts[k]=0)
   const doIt=async (op,find,check,round,measure=true)=>{
     await settle()
     let node=find()
     if(!node)throw Error('no button '+op+' '+all().map(b=>b.getAttribute('aria-label')||b.innerText).slice(0,10))
     const old=node.getAttribute('aria-pressed'),limits=document.documentElement.offsetHeight
     undo()
     const mark=await new Promise((resolve,reject)=>{
       const t=setTimeout(()=>{ob.disconnect();reject(Error('no change '+op))},5000)
       let start
       const ob=new MutationObserver(()=>{
         if(!check(node,old))return
         const dom=performance.now()-start
         ob.disconnect();clearTimeout(t)
         const h=document.body.offsetHeight
         resolve({dom,total:performance.now()-start,counts:{...window.__counts}})
       })
       ob.observe(document.body,{attributes:true,childList:true,characterData:true,subtree:true})
       start=performance.now();node.click()
     })
     if(measure)results.push({op,round,...mark,cards:cards().length})
   }
   const go=async (k,i)=>doIt('open-'+k,()=>aria(labels[k]),()=>document.querySelector('button.mh-mb-card'),i)
   const back=async i=>doIt('back',()=>aria('M/B管理'),()=>aria(labels.masu),i,false)
   const choose=async i=>doIt('select',()=>cards().find(b=>b.classList.contains('is-masu')),(b,v)=>b.getAttribute('aria-pressed')!==v,i)
   const marks={}
   for(const k of ['masu','base','roster']){
     await go(k,-3);await settle();marks[k]=names()
     await Promise.allSettled([...document.images].map(img=>img.decode()))
     await back(-3)
   }
   for(let i=-2;i<rounds;i++){
     for(const k of (i%2?['roster','masu','base']:['base','masu','roster'])){
       await go(k,i)
       if(k==='roster'){await choose(i);await choose(i)}
       await back(i)
     }
   }
   return {marks,results:results.filter(x=>x.round>=0),vol:window.__volumes()}
 },{n,rounds,labels,many})
}
const median=a=>{const s=a.slice().sort((x,y)=>x-y),i=s.length>>1;return Math.round(500*(s[i]+s[(s.length-1)>>1]))/1000}
if(require.main===module)(async()=>{
 fs.mkdirSync('run',{recursive:true})
 const browser=await browserStart(),arr=[]
 try{
   for(const mode of order){
     const {context,p,stats,scripts}=await begin(browser,mode,390,844,n,{count,many})
     const r=await benchmark(p)
     assert.deepEqual(stats.errors,[]);assert.deepEqual(stats.failed,[]);assert.deepEqual(stats.miss,[])
     const equals=digest(JSON.stringify(r.marks))
     if(arr.length)assert.equal(equals,arr[0].equals)
     const lengths=Object.fromEntries(Object.entries(r.marks).map(([k,v])=>[k,v.length]))
     assert.equal(lengths.masu,n);assert.equal(lengths.roster,lengths.base+n)
     const q={mode,version:browser.version(),revision:meta.revision,engine,equals,lengths,n,rounds,count,many,results:r.results,vol:r.vol,scripts}
     arr.push(q)
     for(const op of [...new Set(r.results.map(v=>v.op))]){
       const s=r.results.filter(x=>x.op===op)
       console.log(mode,op,s[0].cards,...['dom','total'].map(k=>median(s.map(x=>x[k]))),
          count?Object.keys(s[0].counts).map(k=>k+'='+median(s.map(x=>x.counts[k]))).join(' '):'')
     }
     fs.writeFileSync('run/'+(process.env.STEM||'speed')+'.json',JSON.stringify(arr))
     await context.close()
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

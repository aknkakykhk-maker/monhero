const vm=require('vm'),fs=require('fs')
const {charts,songs}=vm.runInNewContext(fs.readFileSync('monster-hero/data/rhythm-mode.js','utf8')+'\n;({charts:RHYTHM_HELL_CHARTS,songs:RHYTHM_SONGS})')
const result=[]
for(const s of songs){
 const id=s.songId,c=charts[id]
 if(!c) continue
 const ts=c.notes.map(n=>n.timeMs).sort((a,b)=>a-b)
 let peak=0,at=0
 for(let i=0,j=0;i<ts.length;i++){
 while(ts[i]-ts[j]>8000)j++
 if(i-j+1>peak){at=ts[j];peak=i-j+1}
 }
 result.push({id,total:ts.length,peak,at})
}
console.log(JSON.stringify(result.sort((a,b)=>b.peak-a.peak),null,2))

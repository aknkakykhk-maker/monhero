const fs=require('node:fs'),vm=require('node:vm'),z=require('node:zlib');
const R=vm.runInNewContext(z.gunzipSync(fs.readFileSync(process.argv[2])).toString()+'\n;({RHYTHM_SONGS,RHYTHM_DEMO_SONG_IDS,RHYTHM_HELL_CHARTS,rhythmScrollSet,rhythmScrollPos});',{});
let n=0, groupCharts=0;
for(const id of R.RHYTHM_DEMO_SONG_IDS)for(const d of ['MASTER','HELL']){
const c=d==='MASTER'?R.RHYTHM_SONGS.find(x=>x.songId===id).difficulties.MASTER:R.RHYTHM_HELL_CHARTS[id];n++;
const groups=[...new Set(c.notes.map(q=>q.scrollGroup??0))];if(groups.length<2)continue;groupCharts++;
const out=[];
for(const [spd,tr] of [[6,2150],[10,800]]){
 R.rhythmScrollSet(c.scrollChanges,tr,c.scrollGroups);
 const list=c.notes.map(q=>({t:q.timeMs,g:q.scrollGroup??0}));const st=(t,g)=>R.rhythmScrollPos(t,g===0?undefined:g);
 for(const q of list)q.dest=st(q.t,q.g);
 const runs=[];let a=null,prev=-1;for(let j=0;j*1000/120<list.at(-1).t;j++){let t=j*1000/120,note1,note2;const vis=new Map();
 for(const g of groups){const now=st(t,g),v=(st(t+4,g)-st(t-4,g))/8;
 const q=list.find(x=>x.g===g&&x.t>=t+16&&x.t<=t+900&&x.dest-now>=0&&x.dest-now<=tr);
 if(q)vis.set(g,{q,v});}
 for(const m of vis.values())if(m.v>=.6&&m.q.t-t<=500)for(const s of vis.values())if(s.q.g!==m.q.g&&Math.abs(s.v)<=.1){note1=m.q;note2=s.q;}
 if(note1){if(a===null)a={j,t,note1,note2};prev=j;}else if(a!==null){runs.push([+a.t.toFixed(1),+(j*1000/120).toFixed(1),j-a.j,a.note1.t,a.note2.t]);a=null;}
 }
 out.push([spd,runs]);
}
console.log(id,d,groups,JSON.stringify(out));
}
console.log(n,groupCharts)

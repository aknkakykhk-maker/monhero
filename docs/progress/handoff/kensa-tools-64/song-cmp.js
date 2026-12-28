const path=require('path'),c=require('crypto'),S=process.argv[2];
const h=o=>c.createHash('sha256').update(JSON.stringify(o)).digest('hex').slice(0,12);
const get=d=>{process.chdir(path.join(S,d));const r=require(path.join(S,d,'tools/mode/rhythm-runtime-notes.js'));const rt=r.loadRuntime();return rt;};
const A=get('kM'),B=get('kN');console.log(Object.keys(B).slice(0,30).join());
const la=A.RHYTHM_SONGS||A.songs||A,lb=B.RHYTHM_SONGS||B.songs||B;
const m=new Map(la.map(s=>[s.songId,h(s)])),n=new Map(lb.map(s=>[s.songId,h(s)]));
console.log('main',m.size,'枝',n.size,'変わった',[...m].filter(([k,v])=>n.get(k)!==v).map(x=>x[0]).join()||'なし','足された',[...n.keys()].filter(k=>!m.has(k)).join(),'並び',[...n.keys()].filter(k=>m.has(k)).join()===[...m.keys()].join());
const s=lb.find(x=>x.songId==='kanon');const {difficulties,...rest}=s;console.log(JSON.stringify(rest).slice(0,900));const t=lb.find(x=>x.songId==='kanon_short');const {difficulties:_,...r2}=t;console.log(JSON.stringify(r2).slice(0,900));

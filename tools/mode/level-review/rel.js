const fs=require('fs'),S='__WORK__';const L=require('__ROOT__/tools/mode/rhythm-chart-level.js');const rt=L.loadRuntimeSongs();
const out=[];for(const l of fs.readFileSync(S+'/meas.csv','utf8').trim().split('\n')){const [s,d,n,p,u,e1,s1,e2,s2]=l.split('|');const song=rt.RHYTHM_SONGS.find(x=>x.songId===s);if(!song)continue;const ch=d==='HELL'?(rt.RHYTHM_HELL_CHARTS[s]||song.difficulties.HELL):song.difficulties[d];if(!ch||ch.notes.length!==+n)continue;
 out.push({s,name:song.displayName+(song.subtitle?' '+song.subtitle:''),d,n:+n,p:+p,u:+u,e1:+e1,s1:+s1,e2:+e2,s2:+s2,lv:ch.level,ov:!!(L.LEVEL_OVERRIDES[s]&&L.LEVEL_OVERRIDES[s][d])});}
fs.writeFileSync(S+'/meas.json',JSON.stringify(out));
const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(v=>(v-m)**2)))};
const rank=v=>{const o=v.map((q,i)=>[q,i]).sort((p,q)=>p[0]-q[0]),z=[];o.forEach(([,i],k)=>z[i]=k);return z};const cor=(x,y)=>{x=rank(x);y=rank(y);const m=mean(x);let a=0,b=0;x.forEach((v,i)=>{a+=(v-m)*(y[i]-m);b+=(v-m)**2});return a/b};
for(const d of ['HARD','EXPERT','MASTER','HELL','全部']){const a=out.filter(o=>(d==='全部'||o.d===d)&&o.u>=2);
 // 人による散らばりは段ごとにまとめて見積もる(1譜面ずつでは人数が少なすぎる)
 const f=(e,s)=>{const pv=a.reduce((p,o)=>p+(o.u-1)*o[s]**2,0)/a.reduce((p,o)=>p+o.u-1,0),err=mean(a.map(o=>pv/o.u)),v=sd(a.map(o=>o[e]))**2;return Math.max(0,1-err/v)};
 const r1=f('e1','s1'),r2=f('e2','s2');console.log(d.padEnd(6),a.length,'見逃し: Lv',cor(a.map(o=>o.lv),a.map(o=>o.e1)).toFixed(2),'信頼度',r1.toFixed(2),'上限',Math.sqrt(r1).toFixed(2),'| ずれ幅: Lv',cor(a.map(o=>o.lv),a.map(o=>o.e2)).toFixed(2),'信頼度',r2.toFixed(2),'上限',Math.sqrt(r2).toFixed(2),'| 2つの物差し同士',cor(a.map(o=>o.e1),a.map(o=>o.e2)).toFixed(2));}

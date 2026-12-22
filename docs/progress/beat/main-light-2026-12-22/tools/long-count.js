// 止まりまでに判定したノーツの数(曲の頭から / 前の止まりから)を、端末ごとに並べる
const ROOT=require('path').resolve(__dirname,'../../../../..')+'/';const fs=require('fs'),vm=require('vm');const L=fs.readFileSync(ROOT+'tools/mode/authoring/touchdiag/rows.jsonl','utf8').split('\n').filter(Boolean).map(x=>{try{return JSON.parse(x)}catch{return null}}).filter(Boolean);
const ctx=vm.createContext({});new vm.Script(fs.readFileSync(ROOT+'monster-hero/data/rhythm-mode.js','utf8')).runInContext(ctx);
const ts=(s,d)=>vm.runInContext(`(()=>{const s=RHYTHM_SONGS.find(x=>x.songId===${JSON.stringify(s)});const c=${JSON.stringify(d)}==='HELL'?RHYTHM_HELL_CHARTS[${JSON.stringify(s)}]:s&&s.difficulties[${JSON.stringify(d)}];return c?c.notes.map(n=>(rhythmNoteHasBody(n)?rhythmReleaseTargetMs(n):n.timeMs)/1000).sort((a,b)=>a-b):null})()`,ctx);
const jst=s=>new Date(new Date(s).getTime()+9*3600e3).toISOString().slice(5,16).replace('T',' ');
const dev=new Map();const id=k=>{if(!dev.has(k))dev.set(k,String.fromCharCode(65+dev.size));return dev.get(k);};
const all=L.filter(r=>r.stats&&r.stats.frame&&'over100' in r.stats.frame&&r.created_at>'2026-12-06T13:00').sort((a,b)=>a.created_at<b.created_at?-1:1);
for(const p of ['android','ios']){console.log('■',p);const first=[],gap=[],none=[];for(const r of all.filter(r=>r.platform===p)){const T=ts(r.song_id,r.difficulty);if(!T)continue;const f=r.stats.frame,d=id(r.device_key);const l=(f.long||'').split(';').filter(Boolean).map(x=>x.split(':').map(Number)).filter(x=>x[0]>=40);if(f.over100>4)continue;
 if(!l.length){none.push([d,T.length,(f.n*f.avg/1000).toFixed(0)]);continue;}
 let prev=0;const out=l.map(([t,ms])=>{const n=T.filter(x=>x<=t).length;const s=`${t}秒まで ${n}個${prev?`(前から ${n-prev})`:''} ${ms}ms`;(prev?gap:first).push(prev?n-prev:n);prev=n;return s;});
 console.log(`  ${d} ${jst(r.created_at)} ${r.song_id} ${r.difficulty} 全${T.length}個 | ${out.join(' / ')}`);}
 const q=a=>{const s=a.slice().sort((x,y)=>x-y);return s.length?`${s[0]}〜${s[s.length-1]} 真ん中 ${s[s.length>>1]}`:'-';};console.log('  1回目までに叩いた数:',q(first),' / 2回目までの間:',q(gap));
 console.log('  止まりの無かった曲のノーツ数:',none.map(x=>x.join('/')).join(' '));}

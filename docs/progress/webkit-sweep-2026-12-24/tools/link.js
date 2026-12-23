// t2 形式(v/<pass>/<engine>/<name>/rec) を all-<engine> に集める。visual-shoot は番号→場面名、ほかは <name>-<絵の名>
const fs=require('fs'),p=require('path');const N=process.argv[2];const W=process.env.WK_DIR+'/v/'+N;const c={};
for(const e of ['webkit','chromium']){const o=p.join(W,'all-'+e);fs.rmSync(o,{recursive:true,force:true});fs.mkdirSync(o,{recursive:true});c[e]=0;for(const s of fs.existsSync(p.join(W,e))?fs.readdirSync(p.join(W,e)):[]){const d=p.join(W,e,s);let l='';try{l=fs.readFileSync(d+'/log','utf8')}catch{}const vs=/^vs/.test(s);const rec=d+'/rec';if(!fs.existsSync(rec))continue;
const names=vs?[...l.matchAll(/^  [\w-]+ ([\w-]+) [\d.]+秒/gm)].map((m,i)=>[String(i+1).padStart(3,'0'),m[1]]):fs.readdirSync(rec).filter(f=>f.endsWith('.json')).map(f=>[f.slice(0,-5),s+'~'+f.slice(0,-5)]);
for(const [a,b] of names){for(const x of['json','png'])try{fs.copyFileSync(p.join(rec,a+'.'+x),p.join(o,b+'.'+x))}catch{}c[e]++}
for(const m of l.matchAll(/^.*(途中で止まった|\] .*開けなかった).*$/gm))console.log('  開けず',e,s,m[0].slice(0,70))}}
console.log(c)

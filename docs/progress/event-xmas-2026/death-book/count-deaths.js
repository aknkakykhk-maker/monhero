// 事件簿の台本から、死の場面(遺体の影の行)を一覧にする。node docs/progress/event-xmas-2026/death-book/count-deaths.js
const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'../../../../monster-hero/src/parts/79-xmas-novel-script.jsx'),'utf8');
const i=src.indexOf('const XMAS_NOVEL_SCRIPT = ')+'const XMAS_NOVEL_SCRIPT = '.length;
// find end: parse by trying JSON on progressively; use first line ending with '};'
let j=src.indexOf('};\n',i); let S;
while(true){ try{ S=JSON.parse(src.slice(i,j+1)); break;}catch(e){ j=src.indexOf('};\n',j+1); if(j<0) throw e;} }
const scenes=S.scenes; const ends=scenes.filter(s=>s.ending);
console.log('scenes',scenes.length,'ending scenes',ends.length);
console.log(Object.keys(ends[0]), JSON.stringify(ends[0].ending).slice(0,200));
const out=[];
for(const s of scenes){ for(const r of s.rows||[]){ if(r.t==='band'&&(r.body||(Array.isArray(r.fx)&&r.fx.includes('fallen')))) out.push({sc:s.id,ch:s.chapter,end:s.ending?(s.ending.id||s.id):'',bg:s.bg,id:r.id,body:r.body||'fallen',x:String(r.x||'').slice(0,70)}); } }
for(const o of out) console.log([o.sc,o.ch,o.end,o.bg,o.id,o.body,o.x].join(' | '));

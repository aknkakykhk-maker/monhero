#!/usr/bin/env node
// ビートクエスト: 28体の武器の技の、名前の付け直し。案の一覧(docs/progress/beat-quest-names28-2027-01-01/names.txt)を見て、決まりの外れを数え、前 → 後の写真を撮る
//   node tools/mode/beat-quest-arm-names.js                          決まりの外れ・同じランクに並ぶ似た言葉・残した数と変えた数
//   node tools/mode/beat-quest-arm-names.js --shoot <dir> [--only Ghost,Ark]   1体1枚の写真
// 一覧の書き方: 「@種族 雰囲気の1行」の下に「武器+系統 技ランク1/2/3/4」。効果・威力・動きは書かない(本体の表のまま)
// 決まり: もともとの技は全部残す(動きの表で「-」の所は、名前で動きを引くので変えられない)/ 1体の中・ほかのモンスター・港のボスの技と同じ名前を作らない / もともとの技の最長か9字まで
'use strict';
process.env.BQ_ALL31='1';const fs=require('fs'),path=require('path'),ROOT=path.resolve(__dirname,'..','..'),R=ROOT+'/',LIST=path.join(ROOT,'docs/progress/beat-quest-names28-2027-01-01/names.txt'),{Q}=require('./beat-quest-measure'),argv=process.argv.slice(2),arg=(k)=>{const i=argv.indexOf(k);return i<0?'':argv[i+1]};
const D=require(R+'tools/masmon-battle/load').load().data,N=D.ALL_PLAYER_MONSTERS;
const src=fs.readFileSync(R+'monster-hero/data/ally-monsters.js','utf8'),at=src.indexOf('const HERO_ATK_NAMES = {');const H=Function('FLORIEL_OPEN',`${src.slice(at,src.indexOf('\n};',at)+3)}; return HERO_ATK_NAMES;`)(true);
const tech=(sp)=>{try{return (Q.beatQuestTechsOf?Q.beatQuestTechsOf(sp):[]).map(x=>x.name)}catch{return[]}};
const orig=sp=>[...new Set([...H[sp].map(x=>x.name||x),...N[sp].unique.names,...tech(sp),...Q.beatQuestOwnTechs(sp).map(t=>t.name)])];

const A=Q.BEAT_QUEST_ARM_ALL;
const now=Object.fromEntries(Object.entries(A).map(([s,t])=>[s,Object.fromEntries(t.trim().split('\n').map(l=>{const a=l.split(' ');return[a[0],{g:a[1],n:a.slice(2).join(' ').split('/')}]}))]));
const ms=fs.readFileSync(R+'monster-hero/src/parts/39-beat-quest-arm-all-motion.jsx','utf8');const mot=s=>Object.fromEntries((new RegExp(`\\n  ${s}: \`([^\`]*)\``).exec(ms.slice(ms.indexOf('const BEAT_QUEST_ARM_ALL_MOTION = ')))||[,''])[1].trim().split(/[|\n]/).filter(Boolean).map(x=>x.split(' ')));
const port=(()=>{const s=fs.readFileSync(R+'monster-hero/src/parts/39-beat-quest-battle.jsx','utf8'),i=s.indexOf('const BEAT_QUEST_PORT_MOVES = ');return Object.keys(Function(s.slice(i,s.indexOf('\n});',i)+4)+' return BEAT_QUEST_PORT_MOVES;')())})();
const neo={},mood={};let sp;for(const l of fs.readFileSync(LIST,'utf8').split('\n')){if(!l.trim())continue;if(l[0]==='@'){const m=/^@(\w+) (.*)/.exec(l);sp=m[1];mood[sp]=m[2];neo[sp]={};continue}const i=l.indexOf(' ');neo[sp][l.slice(0,i)]=l.slice(i+1).split('/')}
const check=()=>{const P=[];let keep=0,chg=0;const all=new Map();for(const s in now)if(!neo[s])for(const k in now[s])now[s][k].n.forEach(x=>all.set(x,s));for(const s of ['Mocchi','Tiger','Suezo'])for(const r of Object.values(Q.BEAT_QUEST_ARM_TRIAL[s]))r.slice(2).forEach(x=>all.set(x[0],s));
for(const s in neo){const O=new Set(orig(s)),M=mot(s),seen=new Map();Q.beatQuestOwnTechs(s).forEach(t=>seen.set(t.name,'自分の技'));const mx=Math.max(...[...O].map(x=>[...x].length));
 for(const k in now[s])if(!neo[s][k])P.push(`${s} ${k} 無い`);
 for(const k in neo[s]){if(!now[s][k]){P.push(`${s} ${k} 余る`);continue}const n=neo[s][k];if(n.length!==4)P.push(`${s} ${k} ${n.length}段`);n.forEach((x,i)=>{const b=now[s][k].n[i];x===b?keep++:chg++;if(M[k]&&M[k][i]==='-'&&x!==b)P.push(`${s} ${k}${i+1} もとの技「${b}」の所を変えた`);if(seen.has(x))P.push(`${s} 「${x}」が2回 ${k} ${seen.get(x)}`);seen.set(x,k);if(all.has(x)&&!O.has(x))P.push(`${s} 「${x}」が ${all.get(x)} と同じ`);if(port.includes(x))P.push(`${s} 「${x}」が港の技と同じ`);if([...x].length>Math.max(mx,9))P.push(`${s} 「${x}」${[...x].length}字(もとの最長 ${mx})`)})}
 for(const o of H[s].map(x=>x.name||x).concat(N[s].unique.names))if(!seen.has(o))P.push(`${s} もとの技「${o}」が消えた`);
 for(const x of seen.keys())if(!O.has(x))all.set(x,s);
 for(let i=0;i<4;i++){const c={};for(const k in neo[s]){const n=neo[s][k][i];if(!n)continue;for(const t of (n.match(/[ァ-ヶー]{3,}|[一-龯]{2}|大|超/g)||[]))(c[t]??=[]).push(n)}for(const t in c)if(c[t].length>=(s==='Floriel'||s==='Ark'?4:4))console.log(`  似た言葉 ${s} ランク${i+1} 「${t}」${c[t].length}: ${c[t].join('、')}`)}
 const big=Object.values(neo[s]).flat().filter(x=>/^(大|超)/.test(x));console.log(s,Object.keys(neo[s]).length+'武器','大・超で始まる',big.length,'最長',Math.max(...Object.values(neo[s]).flat().map(x=>[...x].length)))}
console.log(P.length?P.join('\n'):'決まりの外れ 0');console.log('残した',keep,'変えた',chg);return P.length;}
const ally=fs.readFileSync(R+'monster-hero/data/ally-monsters.js','utf8'),img=fs.readFileSync(R+'monster-hero/data/images/images-ally.js','utf8');
const face=sp=>{const i=ally.search(new RegExp('\\b'+sp+':\\s*\\{\\s*id:')),c=/faceIconUrl:\s*([A-Z0-9_]+)/.exec(ally.slice(i));let k=c[1],u;for(let j=0;j<4&&!u;j++){const m=new RegExp('const '+k+'\\s*=\\s*(?:"([^"?]+)|([A-Z0-9_]+))').exec(img);if(!m)throw new Error('顔が無い '+sp+' '+k);u=m[1];k=m[2]}return 'data:image/'+path.extname(u).slice(1)+';base64,'+fs.readFileSync(R+'monster-hero/'+u).toString('base64')};
const W=Object.fromEntries(Q.BEAT_QUEST_WEAPON_FORMS.map(f=>[f.id,f.name])),cnt={};
const cut=s=>[...s].length>11?esc(s).replace("よ","よ<wbr>"):esc(s);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const page=sp=>{const O=new Set(orig(sp)),lines={};Object.keys(neo[sp]).forEach(k=>{const f=k.slice(0,-1);lines[f]=(lines[f]||0)+1});
return `<!doctype html><meta charset=utf8><style>*{box-sizing:border-box}body{margin:0;width:880px;background:#f4ecdc;color:#2b2118;font-family:IPAPGothic,sans-serif;padding:16px 14px 18px}
.h{display:grid;grid-template-columns:88px 1fr;gap:4px 14px;align-items:center}.h img{width:88px;height:88px;object-fit:contain}h1{font-size:30px;margin:0}.m{font-size:19px;line-height:1.5;margin:0;color:#8a3b12}
.o{font-size:18px;line-height:1.6;background:#fffaf0;border:1px solid #d3bf9c;border-radius:8px;padding:8px 12px;margin:12px 0}.o b{display:block;font-size:15px;color:#6b5843}
table{width:100%;border-collapse:collapse;table-layout:fixed}th{font-size:16px;text-align:left;padding:5px 6px;background:#3c4a40;color:#fff}th:first-child,td:first-child{width:72px}td{border-top:1px solid #d9c9ab;padding:5px 6px;vertical-align:top;background:#fffaf0}td:first-child{font-size:16px;background:#efe3cb}
i{font-style:normal;display:block;font-size:13px;color:#8d7a62;line-height:1.25}b.n{display:block;font-size:17px;line-height:1.35;white-space:nowrap}b.k{color:#1f6b4a}.f{font-size:14px;color:#6b5843;margin:8px 2px 0}</style>
<div class=h><img src="${face(sp)}"><div><h1>${N[sp].name}の技の名前(見本)</h1><p class=m>${esc(mood[sp])}</p></div></div>
<div class=o><b>もともとの技</b>${[...O].map(esc).join('・')}</div>
<table><tr><th>武器<th>技ランク1<th>2<th>3<th>4</tr>${Object.entries(neo[sp]).map(([k,n])=>{const f=k.slice(0,-1);return`<tr><td>${W[f]}${lines[f]>1?k.slice(-1):''}</td>${n.map((x,i)=>{const b=now[sp][k].n[i];return b===x?`<td><i>そのまま</i><b class="n k">${cut(x)}</b></td>`:`<td><i>${esc(b)}</i><b class=n>${cut(x)}</b></td>`}).join('')}</tr>`}).join('')}</table>
<p class=f>上の小さい字が前、下の大きい字が後。緑はもともとの技などで、変えていない名前。効果・威力・ガッツ・動きは変えない。</p>`};
const shoot=async(out)=>{const{chromium}=require('playwright');fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium')?{executablePath:'/opt/pw-browsers/chromium'}:{});let bad=0;const L=(arg('--only')||Object.keys(neo).join(',')).split(',');
await Promise.all(L.map(async(sp,i)=>{const g=await b.newPage({viewport:{width:880,height:800},deviceScaleFactor:2});await g.setContent(page(sp));await g.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())));bad+=await g.evaluate(()=>[...document.querySelectorAll('td b,td i')].filter(e=>e.scrollWidth>e.clientWidth+1).length);await g.screenshot({path:`${out}/${String(i+1).padStart(2,'0')}-${sp}.jpg`,fullPage:true,type:'jpeg',quality:80})}));await b.close();console.log('写真',L.length,'はみ出し',bad)};
if(arg('--shoot'))shoot(path.resolve(arg('--shoot')));else process.exitCode=check()?1:0;

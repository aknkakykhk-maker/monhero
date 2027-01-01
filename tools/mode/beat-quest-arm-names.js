#!/usr/bin/env node
// ビートクエスト: 28体の武器の技の、名前の付け直し。案の一覧(docs/progress/beat-quest-names28-2027-01-01/names.txt)を見て、決まりの外れを数え、前 → 後の写真を撮る
//   node tools/mode/beat-quest-arm-names.js                          決まりの外れ・同じランクに並ぶ似た言葉・残した数と変えた数
//   node tools/mode/beat-quest-arm-names.js --shoot <dir> [--only Ghost,Ark]   1体1枚の写真
// 一覧の書き方: 「@種族 雰囲気の1行」の下に「武器+系統 技ランク1/2/3/4」。効果・威力・動きは書かない(本体の表のまま)
//   node tools/mode/beat-quest-arm-names.js --motion [--only Ghost]   低い技に大技の動きが付いている数と、名前を替えた時に合わせる動きの行
// 決まり: もともとの技の名前は、もともとの技ランクの列にだけ置く(ランクは beat-quest-tech-rank.js)。ランク5の名前は技ランク5用に取っておき、表に入れない / 1体の中・ほかのモンスター・港のボスの技と同じ名前を作らない / もともとの技の最長か9字まで
'use strict';
process.env.BQ_ALL31='1';const fs=require('fs'),path=require('path'),ROOT=path.resolve(__dirname,'..','..'),R=ROOT+'/',LIST=path.join(ROOT,'docs/progress/beat-quest-names28-2027-01-01/names.txt'),{Q}=require('./beat-quest-measure'),{rankOf}=require('./beat-quest-tech-rank'),argv=process.argv.slice(2),arg=(k)=>{const i=argv.indexOf(k);return i<0?'':argv[i+1]};
const D=require(R+'tools/masmon-battle/load').load().data,N=D.ALL_PLAYER_MONSTERS;
const src=fs.readFileSync(R+'monster-hero/data/ally-monsters.js','utf8'),at=src.indexOf('const HERO_ATK_NAMES = {');const H=Function('FLORIEL_OPEN',`${src.slice(at,src.indexOf('\n};',at)+3)}; return HERO_ATK_NAMES;`)(true);
const orig=sp=>[...new Set([...H[sp].map(x=>x.name||x),...N[sp].unique.names,...rankOf(sp).keys(),...Q.beatQuestOwnTechs(sp).map(t=>t.name)])];

const A=Q.BEAT_QUEST_ARM_ALL;
const now=Object.fromEntries(Object.entries(A).map(([s,t])=>[s,Object.fromEntries(t.trim().split('\n').map(l=>{const a=l.split(' ');return[a[0],{g:a[1],n:a.slice(2).join(' ').split('/')}]}))]));
const ms=fs.readFileSync(R+'monster-hero/src/parts/39-beat-quest-arm-all-motion.jsx','utf8');const mot=s=>Object.fromEntries((new RegExp(`\\n  ${s}: \`([^\`]*)\``).exec(ms.slice(ms.indexOf('const BEAT_QUEST_ARM_ALL_MOTION = ')))||[,''])[1].trim().split(/[|\n]/).filter(Boolean).map(x=>x.split(' ')));
const port=(()=>{const s=fs.readFileSync(R+'monster-hero/src/parts/39-beat-quest-battle.jsx','utf8'),i=s.indexOf('const BEAT_QUEST_PORT_MOVES = ');return Object.keys(Function(s.slice(i,s.indexOf('\n});',i)+4)+' return BEAT_QUEST_PORT_MOVES;')())})();
const neo={},mood={};let sp;for(const l of fs.readFileSync(LIST,'utf8').split('\n')){if(!l.trim())continue;if(l[0]==='@'){const m=/^@(\w+) (.*)/.exec(l);sp=m[1];mood[sp]=m[2];neo[sp]={};continue}const i=l.indexOf(' ');neo[sp][l.slice(0,i)]=l.slice(i+1).split('/')}
const check=()=>{const P=[];let keep=0,chg=0,fit=0;const all=new Map();for(const s in now)if(!neo[s])for(const k in now[s])now[s][k].n.forEach(x=>all.set(x,s));for(const s of ['Mocchi','Tiger','Suezo'])for(const r of Object.values(Q.BEAT_QUEST_ARM_TRIAL[s]))r.slice(2).forEach(x=>all.set(x[0],s));
for(const s in neo){const O=new Set(orig(s)),rk=rankOf(s),seen=new Map();Q.beatQuestOwnTechs(s).forEach(t=>seen.set(t.name,'自分の技'));const mx=Math.max(...[...O].map(x=>[...x].length));
 for(const k in now[s])if(!neo[s][k])P.push(`${s} ${k} 無い`);
 for(const k in neo[s]){if(!now[s][k]){P.push(`${s} ${k} 余る`);continue}const n=neo[s][k];if(n.length!==4)P.push(`${s} ${k} ${n.length}段`);n.forEach((x,i)=>{const b=now[s][k].n[i];x===b?keep++:chg++;const q=rk.get(x);if(q&&q!==i+1)P.push(`${s} ${k} 「${x}」はもともとランク${q}。表のランク${i+1}に有る`);if(q)fit++;if(seen.has(x))P.push(`${s} 「${x}」が2回 ${k} ${seen.get(x)}`);seen.set(x,k);if(all.has(x)&&!O.has(x))P.push(`${s} 「${x}」が ${all.get(x)} と同じ`);if(port.includes(x))P.push(`${s} 「${x}」が港の技と同じ`);if([...x].length>Math.max(mx,9))P.push(`${s} 「${x}」${[...x].length}字(もとの最長 ${mx})`)})}
 const lost=[...H[s].map(x=>x.name||x),...N[s].unique.names].filter(o=>!seen.has(o)&&rk.get(o)<5);if(lost.length)console.log(`  表に無い、ランク1〜4のもとの技 ${s}: ${lost.join('・')}`);
 for(const x of seen.keys())if(!O.has(x))all.set(x,s);
 for(let i=0;i<4;i++){const c={};for(const k in neo[s]){const n=neo[s][k][i];if(!n)continue;for(const t of (n.match(/[ァ-ヶー]{3,}|[一-龯]{2}|大|超/g)||[]))(c[t]??=[]).push(n)}for(const t in c)if(c[t].length>=(s==='Floriel'||s==='Ark'?4:4))console.log(`  似た言葉 ${s} ランク${i+1} 「${t}」${c[t].length}: ${c[t].join('、')}`)}
 const big=Object.values(neo[s]).flat().filter(x=>/^(大|超)/.test(x));console.log(s,Object.keys(neo[s]).length+'武器','大・超で始まる',big.length,'最長',Math.max(...Object.values(neo[s]).flat().map(x=>[...x].length)))}
console.log(P.length?P.join('\n'):'決まりの外れ 0');console.log('もとの技がもとのランクの列に有る',fit,'残した',keep,'変えた',chg);return P.length;}
// 動き。名前が同じ武器の中で段を移ったら、動きも一緒に移す。ほかの武器から来たもとの技は、その技の動き('-')。もとの技が出て行った所は、その技の動きを記号で書く(見た目は変わらない)
const KEYS=(()=>{const mv=fs.readFileSync(R+'monster-hero/src/parts/56-monsuc-boutfx-moves.jsx','utf8');return Function(/const MSX_FX_FAMILY = .*\n/.exec(mv)[0]+ms.split('// 種族 → { 技の名前')[0]+';return{F:MSX_FX_FAMILY,K:BEAT_QUEST_ARM_ALL_KEYS}')()})();
const keyOf=s=>KEYS.K[KEYS.F[s]].split(' ').reduce((a,x)=>{if([...x][1]===':')a.push([x[0],x.slice(2)]);else a[a.length-1][1]+=' '+x;return a},[]);
const motion=()=>{const only=arg('--only')&&arg('--only').split(',');let a=0,z=0;for(const s in neo){if(only&&!only.includes(s))continue;const rk=rankOf(s),K=Object.fromEntries(keyOf(s)),M=mot(s),big=[[],[]],fix=[];
 for(const k in neo[s]){if(!M[k])continue;const b=now[s][k].n,o=neo[s][k],old=b.map((x,i)=>M[k][i]==='-'||!M[k][i]?x:K[M[k][i]]);
  const from=o.map((x,i)=>{const j=b.indexOf(x);if(j>=0)return old[j];if(rk.has(x))return x;const g=b[i],t=rk.has(g)?o.indexOf(g):-1;return t>=0&&t!==i?old[t]:old[i]});
  old.forEach((m,i)=>{if(i<2&&rk.get(m)>=4)big[0].push(`${k}-${i+1} ${m}`)});from.forEach((m,i)=>{if(i<2&&rk.get(m)>=4)big[1].push(`${k}-${i+1} ${m}`)});
  if(from.some((m,i)=>m!==old[i]||(M[k][i]==='-'&&o[i]!==b[i])))fix.push(`${k} ${from.map((m,i)=>o[i]===m?'-':(Object.entries(K).find(([,v])=>v===m)||['?'+m])[0]).join('')}`)}
 a+=big[0].length;z+=big[1].length;console.log(`${s} ランク1・2に、もとランク4・5の動き: 今 ${big[0].length} → 名前に合わせた後 ${big[1].length}${big[1].length?`(${big[1].join('、')})`:''}`);if(only)console.log(fix.join('|'))}console.log('計',a,'→',z)};
const ally=fs.readFileSync(R+'monster-hero/data/ally-monsters.js','utf8'),img=fs.readFileSync(R+'monster-hero/data/images/images-ally.js','utf8');
const face=sp=>{const i=ally.search(new RegExp('\\b'+sp+':\\s*\\{\\s*id:')),c=/faceIconUrl:\s*([A-Z0-9_]+)/.exec(ally.slice(i));let k=c[1],u;for(let j=0;j<4&&!u;j++){const m=new RegExp('const '+k+'\\s*=\\s*(?:"([^"?]+)|([A-Z0-9_]+))').exec(img);if(!m)throw new Error('顔が無い '+sp+' '+k);u=m[1];k=m[2]}return 'data:image/'+path.extname(u).slice(1)+';base64,'+fs.readFileSync(R+'monster-hero/'+u).toString('base64')};
const W=Object.fromEntries(Q.BEAT_QUEST_WEAPON_FORMS.map(f=>[f.id,f.name])),cnt={};
const cut=s=>[...s].length>11?esc(s).replace("よ","よ<wbr>"):esc(s);
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const page=sp=>{const rk=rankOf(sp),in4=new Set(Object.values(neo[sp]).flat()),main=new Set([...H[sp].map(x=>x.name||x),...N[sp].unique.names,...Q.beatQuestOwnTechs(sp).map(t=>t.name)]),shown=[...rk].filter(([x,q])=>q>4||main.has(x)||in4.has(x)),lines={};Object.keys(neo[sp]).forEach(k=>{const f=k.slice(0,-1);lines[f]=(lines[f]||0)+1});
return `<!doctype html><meta charset=utf8><style>*{box-sizing:border-box}body{margin:0;width:880px;background:#f4ecdc;color:#2b2118;font-family:IPAPGothic,sans-serif;padding:16px 14px 18px}
.h{display:grid;grid-template-columns:88px 1fr;gap:4px 14px;align-items:center}.h img{width:88px;height:88px;object-fit:contain}h1{font-size:30px;margin:0}.m{font-size:19px;line-height:1.5;margin:0;color:#8a3b12}
.o{font-size:18px;line-height:1.6;background:#fffaf0;border:1px solid #d3bf9c;border-radius:8px;padding:8px 12px;margin:12px 0}.o b{display:block;font-size:15px;color:#6b5843}
table{width:100%;border-collapse:collapse;table-layout:fixed}th{font-size:16px;text-align:left;padding:5px 6px;background:#3c4a40;color:#fff}th:first-child,td:first-child{width:72px}td{border-top:1px solid #d9c9ab;padding:5px 6px;vertical-align:top;background:#fffaf0}td:first-child{font-size:16px;background:#efe3cb}
i{font-style:normal;display:block;font-size:13px;color:#8d7a62;line-height:1.25}b.n{display:block;font-size:17px;line-height:1.35;white-space:nowrap}b.k{color:#1f6b4a}td.g{background:#e6f1df}.r,.r5{margin:2px 0;padding-left:104px;text-indent:-104px}.r span,.r5 span{display:inline-block;width:104px;text-indent:0;color:#6b5843;font-size:15px}.r5{color:#8a3b12}.f{font-size:14px;color:#6b5843;margin:8px 2px 0}</style>
<div class=h><img src="${face(sp)}"><div><h1>${N[sp].name}の技の名前</h1><p class=m>${esc(mood[sp])}</p></div></div>
<div class=o><b>もともとの技(もともとのランク)</b>${[1,2,3,4,5].map(r=>`<p class=${r>4?'r5':'r'}><span>${r>4?'5 取っておく':r}</span>${shown.filter(([,q])=>q===r).map(([x])=>esc(x)).join('・')||'なし'}</p>`).join('')}</div>
<table><tr><th>武器<th>技ランク1<th>2<th>3<th>4</tr>${Object.entries(neo[sp]).map(([k,n])=>{const f=k.slice(0,-1);return`<tr><td>${W[f]}${lines[f]>1?k.slice(-1):''}</td>${n.map((x,i)=>{const b=now[sp][k].n[i];return `<td${rk.has(x)?' class=g':''}><i>${b===x?'そのまま':esc(b)}</i><b class="n${rk.has(x)?' k':''}">${cut(x)}</b></td>`}).join('')}</tr>`}).join('')}</table>
<p class=f>上の小さい字が前、下の大きい字が後。緑はもともとの技で、もともとのランクの列に置いた。ランク5の名前は、技ランク5のために取っておき、この表には入れない。効果・威力・ガッツは変えない。</p>`};
const shoot=async(out)=>{const{chromium}=require('playwright');fs.mkdirSync(out,{recursive:true});const b=await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium')?{executablePath:'/opt/pw-browsers/chromium'}:{});let bad=0;const L=(arg('--only')||Object.keys(neo).join(',')).split(',');
await Promise.all(L.map(async(sp,i)=>{const g=await b.newPage({viewport:{width:880,height:800},deviceScaleFactor:2});await g.setContent(page(sp));await g.evaluate(()=>Promise.all([...document.images].map(x=>x.decode())));bad+=await g.evaluate(()=>[...document.querySelectorAll('td b,td i')].filter(e=>e.scrollWidth>e.clientWidth+1).length);await g.screenshot({path:`${out}/${String(i+1).padStart(2,'0')}-${sp}.jpg`,fullPage:true,type:'jpeg',quality:80})}));await b.close();console.log('写真',L.length,'はみ出し',bad)};
if(argv.includes('--motion'))motion();else if(arg('--shoot'))shoot(path.resolve(arg('--shoot')));else process.exitCode=check()?1:0;

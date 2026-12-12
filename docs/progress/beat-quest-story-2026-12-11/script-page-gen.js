const fs=require('fs');
// 使い方: node script-page-gen.js <出力.html> [ch2](第2章は ch2-script.md から作る・2026-12-12)
const CH=process.argv[3]==='ch2'?2:1;
const md=fs.readFileSync(require('path').join(__dirname,CH===2?'ch2-script.md':'ch1-script.md'),'utf8');
const NAMES={mua:'みゅあ',kiki:'きき',atsu:'あつ',dra:'ドラ',issa:'イッサ博士',takt:'タクト',npc_king:'王様',npc_chief:'村長',npc_minion:'黒い楽団の下っぱ',npc_minion_boss:'下っぱ隊長',mochimaru:'もちまる',shirase:'白瀬',kuroba:'黒羽',momosuke:'もも',sorashido:'ソラシド',watson:'ワトソンくん',npc_inn:'あつの父',npc_net:'漁師',npc_mia:'歌姫ミーア'};
const COL={mua:'#d9467a',kiki:'#3b5bdb',atsu:'#e8590c',dra:'#2f9e44',issa:'#868e96',takt:'#b08900',npc_king:'#7048e8',npc_chief:'#795548',npc_minion:'#495057',npc_minion_boss:'#212529',mochimaru:'#e64980',shirase:'#c92a2a',kuroba:'#343a40',momosuke:'#f06595',sorashido:'#1098ad',watson:'#0c8599',npc_inn:'#a0522d',npc_net:'#5c7cfa',npc_mia:'#be4bdb'};
const EXP={normal:'',happy:'うれしい',wink:'ウインク',surprise:'おどろき',troubled:'こまる',angry:'おこる',crying:'なく',excited:'はしゃぐ'};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const fld=(l,k)=>{const m=l.match(new RegExp('(?<![A-Za-z])'+k+":'((?:[^'\\\\]|\\\\.)*)'"));return m?m[1].replace(/\\n/g,'\n').replace(/\\'/g,"'"):null;};
const nm=s=>s.replace(/\{name\}/g,'〈あなた〉');
let html='',toc=[],cur=null,inCode=false,secTitle='',sid=0;
const lines=md.split('\n');let started=false;
for(const raw of lines){
  if(raw.startsWith('```')){inCode=!inCode;if(inCode&&started)html+=`<div class="lines">`;else if(started)html+=`</div>`;continue;}
  if(inCode){if(!started)continue;let l=raw.replace(/^\s*(\d階|1階|2階|3階|4階):\s*/,m=>{html+=`<div class="tag">${esc(m.replace(':','').trim())}</div>`;return '';});
    if(!l.trim().startsWith('{'))continue;
    const who=(l.match(/who:'([a-z_]+)'/)||[])[1];const e=fld(l,'e');const t=fld(l,'t');const fx=fld(l,'fxText');const band=/band:true/.test(l),big=/bandBig:true/.test(l);const frame=fld(l,'frame');
    if(frame==='none')html+=`<div class="frame out">画面の前(外側)</div>`;if(frame==='game'&&!big)html+=`<div class="frame in">ゲームの中</div>`;
    if(big){if(frame==='game')html+=`<div class="frame in">ゲームの中</div>`;html+=`<div class="card">${esc(nm(fx)).replace(/\n/g,'<br>')}</div>`;continue;}
    if(fx)html+=`<p class="fx">${esc(nm(fx))}</p>`;
    if(t&&who){const c=COL[who]||'#555';html+=`<div class="ln"><div class="who" style="--c:${c}">${esc(NAMES[who]||who)}${EXP[e]?`<small>${EXP[e]}</small>`:''}</div><div class="say">${esc(nm(t))}</div></div>`;}
    continue;}
  let m;
  if((m=raw.match(/^## (OUT-.*|第\d+話.*)$/))){started=true;sid++;const id='s'+sid;const title=m[1];const out=/^OUT/.test(title);toc.push({id,title,out});html+=`${sid>1?'</section>':''}<section id="${id}" class="${out?'outer':''}"><h2>${esc(title)}</h2>`;continue;}
  if(raw.startsWith('## ')&&started){started=false;html+='</section>';continue;}
  if(!started)continue;
  if((m=raw.match(/^### (.*)$/))){html+=`<h3>${esc(m[1])}</h3>`;continue;}
  if(raw.startsWith('- ')||(raw.trim()&&!raw.startsWith('|')&&!raw.startsWith('---'))){html+=`<p class="note">${esc(raw.replace(/^- /,'').replace(/`/g,''))}</p>`;}
}
if(started)html+='</section>';
const tocHtml=toc.map(t=>`<a href="#${t.id}" class="${t.out?'o':''}">${esc(t.title.replace(/\(.*$/,''))}</a>`).join('');
const page=`<title>ビートクエスト第${CH}章 台本</title>
<meta name="claude:search" content="ゲームの中のゲーム『ビートクエスト』第${CH}章の台本を、話ごとに読めるようにまとめた読み物のページ。話し手の名前を色分けし、場面の文と題の札を区別して並べている。芝居の台本のような縦に読む一覧。">
<meta name="claude:viewport-fit-sides" content="cover">
<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&family=Noto+Sans+JP:wght@400;700&display=swap" rel="stylesheet">
<style>
/* VOICE everyday(社長が読む台本)
   IDEA 劇の台本: 左に話し手、右に台詞。外側は紙色を変える
   PICTURE 各話の題の札(古いゲーム画面の帯)
   COLOUR 紙色の地・墨・ゲーム画面の濃紺・話し手ごとの色
   TYPE Zen Maru Gothic + Noto Sans JP
   LAYOUT 上に目次の帯、下に話を順に。スマホは1列 */
:root{color-scheme:light dark;--bg:light-dark(#f6f3ec,#15161a);--ink:light-dark(#1f1f24,#ecebe7);--mute:light-dark(#6b6a66,#a3a29c);--rule:light-dark(#ddd7ca,#2c2d33);--game:#1b2140;--outer:light-dark(#fff8e1,#2a2516)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{background:var(--bg);color:var(--ink);font:16px/1.7 "Noto Sans JP",sans-serif;overflow-x:clip;margin:0}
.wrap{max-width:900px;margin:0 auto;padding-left:max(5vw,16px,env(safe-area-inset-left,0px));padding-right:max(5vw,16px,env(safe-area-inset-right,0px));padding-block:28px 64px}
h1{font:900 clamp(26px,5vw,44px)/1.15 "Zen Maru Gothic",sans-serif;margin:0 0 8px;letter-spacing:-.01em}
.lead{color:var(--mute);margin:0 0 16px}
.legend{display:flex;flex-wrap:wrap;gap:8px 14px;font-size:14px;margin:0 0 18px}
.legend span{display:inline-flex;align-items:center;gap:6px}
.legend i{width:14px;height:14px;border-radius:4px;display:inline-block}
nav{position:sticky;top:env(safe-area-inset-top,0px);z-index:2;background:var(--bg);border-bottom:1px solid var(--rule);padding:10px 0;display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin}
nav a{flex:none;font-size:14px;padding:6px 10px;border-radius:999px;border:1px solid var(--rule);color:var(--ink);text-decoration:none;white-space:nowrap}
nav a.o{background:var(--outer)}
section{padding-top:34px}
section.outer{background:var(--outer);margin-inline:-12px;padding-inline:12px;border-radius:14px;padding-bottom:12px;margin-top:24px}
h2{font:700 clamp(22px,3.4vw,28px)/1.25 "Zen Maru Gothic",sans-serif;margin:0 0 6px}
h3{font-size:15px;color:var(--mute);margin:24px 0 8px;font-weight:700;border-top:1px dashed var(--rule);padding-top:12px}
.card{background:var(--game);color:#fff;text-align:center;font:700 20px/1.5 "Zen Maru Gothic",sans-serif;padding:18px 12px;border-radius:10px;margin:12px 0;box-shadow:inset 0 0 0 3px #3a4580}
.frame{font-size:13px;font-weight:700;margin:12px 0 4px;display:inline-block;padding:2px 8px;border-radius:6px}
.frame.out{background:#f2c94c;color:#3a2c00}.frame.in{background:var(--game);color:#fff}
.lines{margin:4px 0}
.ln{display:grid;grid-template-columns:7.5em minmax(0,1fr);gap:12px;padding:7px 0;border-bottom:1px solid var(--rule)}
.who{font-weight:700;color:var(--c);border-left:4px solid var(--c);padding-left:8px;line-height:1.35}
.who small{display:block;font-weight:400;font-size:13px;color:var(--mute)}
.say{white-space:pre-wrap}
.fx{margin:10px 0 4px;padding:6px 12px;font-size:15px;color:var(--mute);border-left:2px solid var(--rule);font-style:normal}
.fx::before{content:"場面　"}
.tag{font-size:13px;font-weight:700;color:var(--mute);margin-top:8px}
.note{font-size:14px;color:var(--mute);margin:6px 0}
@media(max-width:600px){.ln{grid-template-columns:1fr;gap:2px}.who{border-left-width:3px}}
</style>
<div class="wrap">
<h1>ビートクエスト 第${CH}章 台本</h1>
<p class="lead">${CH===2?'第1稿(12/12)・アストラの下書きを元に社内で書き上げ、全台詞を口調の決まりと突き合わせた稿。':'第3稿・ゲームの中のゲーム(口調直し 12/12: 劇中の子も助手と同じ話し方に)。'}「画面の前(外側)」は助手たち本人、「ゲームの中」はそっくりな別人の劇中です。〈あなた〉はプレイヤーの名前が入る所。</p>
<div class="legend">${Object.entries(NAMES).map(([k,v])=>`<span><i style="background:${COL[k]}"></i>${esc(v)}</span>`).join('')}</div>
<nav>${tocHtml}</nav>
${html}
</div>`;
fs.writeFileSync(''+(process.argv[2]||'/tmp/beat-quest-ch1-script.html')+'',page);
console.log('sections',toc.length,'bytes',page.length);

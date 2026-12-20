// ビートクエストの台本を、ゲームに入っている台詞(data/assistants.js)から1枚のページにする(2026-12-20 社長「ビークエの台本は全部いつでも見えるように置いといて」)
// 使い方: node docs/progress/beat-quest-story-2026-12-11/all-script-page-gen.js <出力.html>
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '../../..');
const src = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
const names = [...src.matchAll(/^const (BEAT_QUEST_STORY_(?:PROLOGUE|CH\d+)) ?=/mg)].map(m => m[1]);
const ctx = { window: {}, console, navigator: {}, localStorage: { getItem() { return null; }, setItem() {} } };
ctx.self = ctx.window; vm.createContext(ctx);
vm.runInContext(src + '\n;globalThis.__bq={' + names.map(n => n + ':' + n).join(',') + '};', ctx);
const S = ctx.__bq;

const NAMES = { mua:'みゅあ', kiki:'きき', atsu:'あつ', dra:'ドラ', issa:'イッサ博士', takt:'タクト', momosuke:'もも', sorashido:'ソラシド', watson:'ワトソンくん', mochimaru:'もちまる', shirase:'白瀬', kuroba:'黒羽', kyuko:'キューコ', erubin:'エルビン', ichika_bq:'イチーカ',
  bq0_mochimaru:'もちまる(幼いころ)', bq0_young_mua:'みゅあ(幼いころ)', bq0_father:'みゅあの父', bq0_mother:'みゅあの母', bq0_neighbor:'近所の人',
  npc_king:'王様', npc_chief:'村長', npc_minion:'黒い楽団の下っぱ', npc_minion_boss:'下っぱ隊長', npc_inn:'あつの父', npc_net:'漁師', npc_mia:'歌姫ミーア', npc_guard:'門番', npc_belcanto_inn:'ベルカントの宿の人', npc_mu:'ムー', npc_mu_revealed:'ムー(正体)', npc_mu_home:'ムーさん',
  npc_forest_inn:'森の宿の人', npc_forest_echo:'森のこだま', npc_sand_vendor:'砂の町の物売り', npc_thunder_inn:'雷の宿の人', npc_liger:'ライガー', npc_clock_guest:'時計の町の客', npc_clockkeeper:'時計守り', npc_mist_spirit:'霧の精', npc_mist_ghost:'霧のゆうれい', npc_night_keeper:'夜の番人', npc_durahan:'デュラハン', npc_tower_inn:'塔の宿の人', npc_gigalon:'ギガロン' };
const COL = { mua:'#d9467a', kiki:'#3b5bdb', atsu:'#d9480f', dra:'#2b8a3e', takt:'#9c7a00', momosuke:'#c2255c', sorashido:'#0b7285', mochimaru:'#e64980', kyuko:'#5f3dc4', erubin:'#1864ab', npc_mia:'#ae3ec9', ichika_bq:'#c92a2a' };
const EXP = { happy:'うれしい', wink:'ウインク', surprise:'おどろき', troubled:'こまる', angry:'おこる', crying:'なく', excited:'はしゃぐ', sleep:'ねむい' };
const PART = { start:'はじまり', side:'寄り道', map:'道中', chest:'宝箱', inn:'宿屋', companion:'仲間の話', boss:'ボスの前', battle:'戦い', end:'おわり', card:'題の札', out0:'画面の前(はじめ)', outEnd:'画面の前(おわり)' };
const ORDER = ['card','start','side','map','chest','inn','companion','boss','battle','end'];
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const nm = s => esc(String(s).replace(/\{name\}/g, '〈あなた〉')).replace(/\n/g, '<br>');
let count = 0;
function lines(arr) {
  if (!Array.isArray(arr)) return '';
  let h = '';
  for (const x of arr) {
    if (!x || typeof x !== 'object') continue;
    if (x.floor) h += `<div class="floor">${esc(x.floor)}</div>`;
    if (x.band && x.fxText) { count++; h += `<div class="${x.bandBig ? 'card' : 'band'}">${nm(x.fxText)}</div>`; if (!x.t) continue; }
    else if (x.fxText) { count++; h += `<p class="fx">${nm(x.fxText)}</p>`; }
    if (x.t) {
      count++;
      const who = x.who || '';
      const c = COL[who] || '#555';
      h += `<div class="ln"><b style="--c:${c}">${esc(NAMES[who] || who || '　')}${EXP[x.e] ? `<small>${EXP[x.e]}</small>` : ''}</b><span>${nm(x.t)}</span></div>`;
    }
    if (Array.isArray(x.choices)) h += `<div class="ch">${x.choices.map(c => `<span>${nm(c.label || c.t || c)}</span>`).join('')}</div>`;
  }
  return h;
}
function part(key, val) {
  if (Array.isArray(val)) { const b = lines(val); return b ? `<h4>${esc(PART[key] || key)}</h4>${b}` : ''; }
  if (val && typeof val === 'object') return Object.entries(val).map(([k, v]) => part(key + '・' + k, v)).join('');
  return '';
}
const chapters = [];
const pro = S.BEAT_QUEST_STORY_PROLOGUE;
chapters.push({ id: 'ch0', label: '第0章', title: '朝の鐘が鳴ったら', body: `<section class="ep"><h3>第0章</h3>${lines(pro)}</section>` });
for (let i = 1; i <= 12; i++) {
  const C = S['BEAT_QUEST_STORY_CH' + i]; if (!C) continue;
  let b = '';
  if (C.out0) b += `<section class="ep out"><h3>${PART.out0}</h3>${lines(C.out0)}</section>`;
  for (const e of C.episodes || []) {
    const keys = [...ORDER.filter(k => k in e), ...Object.keys(e).filter(k => !ORDER.includes(k) && !['no','title'].includes(k))];
    b += `<section class="ep" id="ch${i}-${e.no}"><h3>第${e.no}話　${esc(e.title || '')}</h3>${keys.map(k => part(k, e[k])).join('')}</section>`;
  }
  if (C.outEnd) b += `<section class="ep out"><h3>${PART.outEnd}</h3>${lines(C.outEnd)}</section>`;
  chapters.push({ id: 'ch' + i, label: '第' + i + '章', title: C.title || '', body: b });
}
const stamp = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
const html = `<title>ビートクエスト台本</title>
<meta name="claude:search" content="ゲームの中のゲーム『ビートクエスト』の台本を、第0章から第12章まで全部読めるようにまとめたページ。章を選んで、話ごとに台詞と場面の文を縦に読む。話し手の名前を色分けした、芝居の台本のような読み物。">
<meta name="claude:viewport-fit-sides" content="cover">
<link href="https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700;900&family=Noto+Sans+JP:wght@400;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light dark;--bg:light-dark(#f6f1e7,#151826);--ink:light-dark(#22201c,#ece8df);--sub:light-dark(#6b655c,#a9a49a);--line:light-dark(#e2d9c7,#2b3045);--game:#1f2a5a;--gold:#e0b340;--paper:light-dark(#fffdf8,#1c2033)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.75 "Noto Sans JP",system-ui,sans-serif;overflow-x:clip}
header{background:var(--game);color:#fff;margin-top:calc(-1*env(safe-area-inset-top,0px));padding:calc(env(safe-area-inset-top,0px) + 2.4rem) max(5vw,16px,env(safe-area-inset-right,0px)) 1.6rem max(5vw,16px,env(safe-area-inset-left,0px))}
header h1{font:900 clamp(32px,6vw,52px)/1.05 "Zen Maru Gothic",sans-serif;margin:0 0 .4rem;color:#fff}
header p{margin:0;color:#c9d1f2;font-size:14px}
nav{position:sticky;top:env(safe-area-inset-top,0px);z-index:2;background:var(--game);display:flex;gap:6px;overflow-x:auto;padding:8px max(5vw,16px,env(safe-area-inset-right,0px)) 10px max(5vw,16px,env(safe-area-inset-left,0px));border-bottom:3px solid var(--gold)}
body::before{content:"";position:fixed;inset:0 0 auto 0;height:env(safe-area-inset-top,0px);background:var(--game);z-index:3}
nav button{flex:none;font:700 15px "Zen Maru Gothic",sans-serif;color:#fff;background:#2e3b78;border:0;border-radius:10px;padding:0 14px;min-height:44px;cursor:pointer}
nav button[aria-current=true]{background:var(--gold);color:#1f2a5a}
nav button:focus-visible{outline:3px solid #fff;outline-offset:2px}
main{max-width:860px;margin:0 auto;padding:1.4rem max(5vw,16px,env(safe-area-inset-right,0px)) 4rem max(5vw,16px,env(safe-area-inset-left,0px))}
h2{font:900 clamp(26px,4.5vw,40px)/1.1 "Zen Maru Gothic",sans-serif;margin:.6rem 0 1rem}
h2 small{display:block;font-size:15px;color:var(--sub);font-weight:700;margin-bottom:.3rem}
.toc{display:flex;flex-wrap:wrap;gap:6px 14px;margin:0 0 1.4rem;font-size:14px}.toc a{color:var(--sub)}
.ep{background:var(--paper);border:1px solid var(--line);border-radius:14px;padding:1rem 1.1rem 1.2rem;margin:0 0 1.2rem}
.ep.out{background:transparent;border-style:dashed}
h3{font:900 21px/1.3 "Zen Maru Gothic",sans-serif;margin:0 0 .6rem}
h4{font:700 13px/1 "Noto Sans JP",sans-serif;color:var(--sub);margin:1.2rem 0 .5rem;padding-top:.8rem;border-top:1px dotted var(--line)}
.ln{display:grid;grid-template-columns:7.5em minmax(0,1fr);gap:10px;padding:3px 0}
.ln b{color:var(--c);font-weight:700;font-size:15px;line-height:1.6}
.ln b small{display:block;font-weight:400;font-size:12px;color:var(--sub)}
@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .ln b{filter:brightness(1.6) saturate(.8)}}
:root[data-theme=dark] .ln b{filter:brightness(1.6) saturate(.8)}
.fx{color:var(--sub);font-size:15px;margin:.4rem 0 .4rem 7.5em;padding-left:10px}
.band{color:var(--sub);font-size:15px;margin:.6rem 0;padding:.4rem .8rem;border-left:3px solid var(--gold)}
.card{background:var(--game);color:#fff;font:700 17px/1.6 "Zen Maru Gothic",sans-serif;text-align:center;border-radius:10px;padding:.9rem;margin:.8rem 0}
.floor{display:inline-block;font-size:12px;background:var(--line);border-radius:6px;padding:0 8px;margin:.5rem 0 .2rem}
.ch{display:flex;flex-wrap:wrap;gap:6px;margin:.4rem 0 .4rem 7.5em}.ch span{border:2px solid var(--gold);border-radius:8px;padding:2px 10px;font-size:14px}
@media(max-width:600px){.ln{grid-template-columns:minmax(0,1fr);gap:0;padding:6px 0}.fx,.ch{margin-left:0;padding-left:0}}
</style>
<header><h1>ビートクエスト台本</h1><p>ゲームに入っている台詞から作った全章の台本(第0章〜第12章・${count.toLocaleString()}行)。${stamp} 時点の main。〈あなた〉は主人公の名前</p></header>
<nav id="nav">${chapters.map((c, i) => `<button id="b-${c.id}" data-i="${i}">${c.label}</button>`).join('')}</nav>
<main id="main"></main>
${chapters.map(c => `<template id="t-${c.id}"><h2><small>${c.label}</small>${esc(c.title)}</h2><div class="toc">${(c.body.match(/<h3>[^<]*<\/h3>/g) || []).length > 1 ? '' : ''}</div>${c.body}</template>`).join('\n')}
<script>{
const ids=${JSON.stringify(chapters.map(c => c.id))};
const main=document.getElementById('main');
function show(i,scroll){i=Math.max(0,Math.min(ids.length-1,i));const t=document.getElementById('t-'+ids[i]);main.innerHTML='';main.appendChild(t.content.cloneNode(true));
 const toc=main.querySelector('.toc');const hs=[...main.querySelectorAll('section[id]')];toc.innerHTML=hs.map(s=>'<a href="#'+s.id+'">'+s.querySelector('h3').textContent.replace(/　.*/,'')+'</a>').join('');
 document.querySelectorAll('nav button').forEach((b,j)=>b.setAttribute('aria-current',j===i));document.getElementById('b-'+ids[i]).scrollIntoView({inline:'center',block:'nearest'});
 try{localStorage.setItem('bq-script-ch',i)}catch(e){} if(scroll)window.scrollTo(0,0);}
document.getElementById('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b)show(+b.dataset.i,true)});
let start=0;try{start=+(localStorage.getItem('bq-script-ch')||0)}catch(e){}
const h=location.hash.match(/^#ch(\\d+)/);if(h)start=Math.max(0,ids.indexOf('ch'+h[1]));
show(start,false);if(location.hash){const el=document.getElementById(location.hash.slice(1));if(el)el.scrollIntoView()}
}</script>
`;
fs.writeFileSync(process.argv[2] || 'bq-script.html', html);
console.log('ok', chapters.length, '章', count, '行', Math.round(html.length / 1024) + 'KB');

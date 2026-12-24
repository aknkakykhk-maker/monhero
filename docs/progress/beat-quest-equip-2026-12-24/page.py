# 社長に見せるページを作る: python3 page.py → page.html(絵は埋め込み)
import base64,io,json,subprocess
from PIL import Image
R='../../../monster-hero/images/'
def uri(p,n):
    im=Image.open(p).convert('RGBA'); im.thumbnail((n,n)); b=io.BytesIO(); im.save(b,'WEBP',quality=82); return 'data:image/webp;base64,'+base64.b64encode(b.getvalue()).decode()
D=json.loads(subprocess.check_output(['node','-e','''
const T=require('./equip-can.js'),{Q}=require('../../../tools/mode/beat-quest-measure.js'),M=require('../../../tools/masmon-battle/load.js').load().data.ALL_PLAYER_MONSTERS;
const top=['Mocchi','Tiger','Suezo'],k=[...top,...Object.keys(T).filter(x=>!top.includes(x))];
console.log(JSON.stringify(k.map(s=>({id:s,name:M[s].name,who:T[s].who,can:T[s].can,ex:Q.beatQuestWeaponFormsOf(s)}))))''']))
W=dict(sword='剣',dagger='短剣',stick='ばち',bell='鈴',staff='杖',bow='弓',gauntlet='手甲',spear='槍',flute='笛',axe='斧',fan='扇',whip='鞭',baton='タクト',claw='爪',hammer='大槌',katana='刀',chakram='投げ輪',greatsword='大剣',tome='魔導書',scythe='鎌')
K=[['攻める',['dagger','bow','spear','claw','katana','greatsword','scythe']],['支える',['sword','stick','bell','gauntlet','flute','fan','baton','tome']],['弱らせる',['staff','axe','whip','hammer','chakram']]]
css=''.join(f'.w-{k}{{background-image:url({uri(R+"beat-quest-weapons/"+k+"-N.webp",96)})}}' for k in W)+''.join(f'.f-{d["id"]}{{background-image:url({uri(R+"monster-face-s/"+d["id"]+".webp",128)})}}' for d in D)
html='''<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>だれが、どの武器を使えるか</title>
<meta name="claude:search" content="ゲームのモンスター31体と武器20種の装備できる表の案。1体ごとに使える武器の絵を、攻める・支える・弱らせるに分けて並べる。武器を押すと、使える子だけに絞れる。">
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;800&display=swap" rel="stylesheet">
<style>:root{color-scheme:light dark;--bg:light-dark(#fff,#1d1330);--ink:light-dark(#2b1746,#f6efff);--top:light-dark(#ffcf3f,#4a2a7a);--tile:light-dark(#f1ebfa,#33234f);--ex:light-dark(#ffcf3f,#b77a00);--sub:light-dark(#5d4a78,#c9b9e4);--line:light-dark(#2b1746,#6a4d96)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}body{margin:0;background:var(--bg);color:var(--ink);font:500 16px/1.55 "M PLUS Rounded 1c",sans-serif;overflow-x:clip}
header{background:var(--top)}.in{max-width:1240px;margin:auto;padding:20px 16px}h1{font-size:clamp(28px,6vw,46px);line-height:1.1;margin:0 0 10px;font-weight:800;text-wrap:balance}h2{font-size:22px;margin:0 0 8px}p{margin:0 0 8px;max-width:44em}
.pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:6px;margin-top:14px}button{font:inherit;color:inherit;border:0;background:var(--bg);border-radius:12px;padding:4px 2px;min-height:44px;cursor:pointer;font-size:13px;line-height:1.3}button[aria-pressed=true]{outline:4px solid var(--ink)}button:focus-visible{outline:4px dashed var(--ink)}
.w{display:block;width:44px;height:44px;margin:auto;background:center/contain no-repeat}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,560px),1fr));column-gap:36px}article{border-bottom:3px solid var(--line);padding:16px 0;display:grid;grid-template-columns:84px minmax(0,1fr);gap:4px 14px}article[hidden]{display:none}
.f{width:84px;height:84px;background:center/contain no-repeat;grid-row:1/3}h3{margin:0;font-size:21px;line-height:1.25}h3 small{display:block;font-size:15px;font-weight:500;color:var(--sub)}
.g{display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;margin-bottom:4px;font-size:13px}.g>div{display:flex;flex-wrap:wrap;gap:4px}.t{background:var(--tile);border-radius:10px;width:54px;padding:3px 0;text-align:center;font-size:13px;line-height:1.3}.t.ex{background:var(--ex);font-weight:800}.t.on{outline:3px solid var(--ink)}
footer{background:var(--top)}ul{margin:0;padding-left:1.2em;max-width:48em}li{margin-bottom:6px}.key{display:inline-block;width:1.1em;height:1.1em;border-radius:4px;background:var(--ex);border:2px solid var(--ink);vertical-align:-.15em}
@media(max-width:600px){article{grid-template-columns:64px minmax(0,1fr)}.f{width:64px;height:64px;grid-row:1}.gs{grid-column:1/-1}}
@@CSS@@</style></head><body><header><div class="in"><h1>だれが、どの武器を使えるか</h1><p>31体に8〜12種ずつ分けた案です。どの子も「攻める」「支える」「弱らせる」を2種以上から選べます。濃い黄色の札は、その子のEXの得意武器です。</p><p id="say" aria-live="polite">武器を押すと、使える子だけになります。</p><div class="pick" id="pick"></div></div></header>
<main class="in" id="list"></main>
<footer><div class="in"><h2>決まりと、確かめた事</h2><ul>@@NOTES@@</ul></div></footer>
<script>{const D=@@D@@,W=@@W@@,K=@@K@@,$=(i)=>document.getElementById(i);let on='';
const n=(k)=>D.filter((d)=>d.can.includes(k)).length;
$('pick').innerHTML=Object.keys(W).map((k)=>`<button id="b-${k}" data-k="${k}" aria-pressed="false"><i class="w w-${k}"></i>${W[k]}<br>${n(k)}体</button>`).join('');
$('list').innerHTML=D.map((d)=>`<article data-c="${d.can.join(' ')}"><div class="f f-${d.id}"></div><h3>${d.name}<small>${d.who}・${d.can.length}種</small></h3><div class="gs">${K.map(([g,l])=>`<div class="g"><b>${g}</b><div>${d.can.filter((k)=>l.includes(k)).map((k)=>`<span class="t${d.ex.includes(k)?' ex':''}" data-k="${k}"><i class="w w-${k}"></i>${W[k]}</span>`).join('')}</div></div>`).join('')}</div></article>`).join('');
$('pick').addEventListener('click',(e)=>{const b=e.target.closest('button');if(!b)return;on=on===b.dataset.k?'':b.dataset.k;for(const x of document.querySelectorAll('button'))x.setAttribute('aria-pressed',x.dataset.k===on);for(const a of document.querySelectorAll('article'))a.hidden=!!on&&!a.dataset.c.split(' ').includes(on);for(const t of document.querySelectorAll('.t'))t.classList.toggle('on',t.dataset.k===on);$('say').textContent=on?`${W[on]}を使えるのは${n(on)}体です。もう一度押すと全員に戻ります。`:'武器を押すと、使える子だけになります。'})}</script></body></html>'''
notes=open('notes.txt',encoding='utf8').read().strip().split('\n')
for a,b in (('@@CSS@@',css),('@@NOTES@@',''.join(f'<li>{x}</li>' for x in notes)),('@@D@@',json.dumps(D,ensure_ascii=False)),('@@W@@',json.dumps(W,ensure_ascii=False)),('@@K@@',json.dumps(K,ensure_ascii=False))): html=html.replace(a,b)
open('page.html','w',encoding='utf8').write(html); print(len(html))

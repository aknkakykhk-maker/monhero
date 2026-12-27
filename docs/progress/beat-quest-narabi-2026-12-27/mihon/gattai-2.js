(()=>{
const E=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const book=JSON.parse(localStorage.getItem('mh_beat_quest_combo_v1')),nm=(sp)=>beatQuestMonName(sp),img=(sp,c='')=>`<img class="${c}" src="${beatQuestMonImg(sp)}" alt="">`,face=(sp)=>`<img src="${beatQuestFaceSrc(sp)}" alt="">`;
const FOE={hit:1,stop:1,foeTaken:1,foeAtk:1,confuse:1,wall:1};
// 効果1つ = だれに・何が・いくつ・何ラウンド。文は今の beatQuestComboSay から作る(中身は変えない)
const rowsOf=(c)=>c.parts.map((p)=>{let t=beatQuestComboSay({...c,parts:[p]}),r='';t=t.replace(/\((\d+)ラウンド\)/,(_,n)=>{r=n;return'';});const foe=!!FOE[p[0]],all=p[1]==='all'||(p[1]==='we'&&c.sps.length===3)||p[0]==='stage'||(c.sps.length===3&&!foe);
  t=t.replace(/^(2体|味方全員|敵)(の|が)/,'');let big='';t=t.replace(/(連続の)?(特大の|大きな)?一撃/,(_,a,b)=>{big=b==='特大の'?'特大':b?'大':'';return(a||'')+'ダメージ';}).replace(/\s*([+−]\d+%?|\d+%|満タン)/,(_,v)=>{if(!big)big=v;return'';}).replace(/が$/,'').replace(/^。/,'');
  if(p[0]==='bolt'){t='技に追い打ち';big=`${p[3]||1}回`;}
  return{k:p[0]==='hit'?'atk':foe?'low':'up',who:foe?'<b class="t foe">敵</b>':all?'<b class="t all">全員</b>':c.sps.map(face).join(''),t,big,r};});
const rows=(c)=>`<div class="fx">${rowsOf(c).map((x)=>`<div class="r ${x.k}"><span class="w">${x.who}</span><span class="m">${x.t}</span>${x.big?`<b class="v">${x.big}</b>`:''}${x.r?`<span class="n"><b>${x.r}</b>ラウンド</span>`:''}</div>`).join('')}</div>`;
const kind=(c)=>`<em class="kd ${c.kind}">${BEAT_QUEST_COMBO_KINDS[c.kind]}</em>`,dia=(s)=>`<span class="dia">${'◆'.repeat(Math.min(5,s))}${'◇'.repeat(Math.max(0,5-s))}</span>`;
const mons=(c,s)=>{const L=s>=3?c.sps:s===2?c.sps.slice(0,1):[];return L.length?L.map((sp)=>img(sp,s>=5?'':'dark')).join(''):'<span class="q">?</span>';};
const all=(n)=>BEAT_QUEST_COMBOS.filter((c)=>c.sps.length===n).map((c,i)=>({c,i,s:beatQuestComboStep(book,c)})).sort((a,b)=>b.s-a.s||a.i-b.i);
const box=document.querySelector('.bqc'),wide=box.clientWidth>box.clientHeight;box.classList.add('cx');if(wide)box.classList.add('wd');
const poster=({c,s},big)=>`<div class="po ${c.kind}">${s>=1?mons(c,s):'<span class="q">?</span>'}<span class="ps"></span></div>`;
window.__got=()=>{const c=BEAT_QUEST_COMBOS.find((x)=>x.id==='d01'),g=E('div','gotx cx'+(wide?' wd':''),`<div class="bgx"></div><div class="gp"><div class="tl">${kind(c)}<span class="fs">${c.sps.map((sp)=>`<i>${face(sp)}${nm(sp)}</i>`).join('<u>×</u>')}</span></div>${rows(c)}<div class="ft"><span>合体技の一覧で、いつでも見返せます</span><b>つぎへ ▶</b></div></div>`);document.body.append(g);};

window.__tab=(n)=>{box.querySelectorAll('.tabs button').forEach((b,i)=>b.setAttribute('aria-pressed',i===n-2));const A=all(n),x=A[0],c=x.c;box.querySelector('.list').style.display='none';box.querySelector('.n2x')?.remove();
const ns=E('div','n2x');ns.innerHTML=`<section class="hit">${poster(x)}<div class="nmx" style="--n:${Array.from(c.name).length}">${x.s>=4?c.name:'？？？'}</div>${x.s>=5?kind(c):''}<b class="seex">▶ 見る</b>${rows(c)}</section><div class="gr3">${A.map((y,i)=>`<div class="ti ${i?'':'sel'} s${y.s}">${poster(y)}<b>${y.s>=4?y.c.name:'？？？'}</b>${y.s===6?'':dia(y.s)}</div>`).join('')}</div>`;box.append(ns);};window.__tab(2);})()
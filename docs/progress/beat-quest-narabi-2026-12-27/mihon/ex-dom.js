(()=>{const P=document.querySelector('.bqx-p');if(!P||P.dataset.nv)return;P.dataset.nv=1;
const b=BEAT_QUEST_STORE.get().battle,book=BEAT_QUEST_STORE.get().combo;
const names=[...P.querySelectorAll('.one')].map((o)=>o.querySelector('small').textContent.trim());
const list=names.map((n)=>b.members.findIndex((m)=>n.startsWith(m.name||beatQuestMonName(m.sp))));
const N=list.length,now=beatQuestExNow(b,list),hit=beatQuestComboFind(list.map((i)=>b.members[i].sp)),known=hit&&beatQuestComboFound(book,hit.c.id);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const st=el('div',`xs n${N}${hit?' hot':''}`);
// 光: 1体ずつの色の光が、真ん中の下(敵へ撃つ点)へ集まる
st.append(el('i','rays'),...[0,1,2].map((k)=>el('i',`ring r${k}`)));
const order=N===3?[list[1],list[0],list[2]]:list; // まん中が手前
const at=N===3?['c','l','r']:N===2?['l','r']:['s'];
order.forEach((i,k)=>{const m=b.members[i],src=P.querySelectorAll('.one .pic')[list.indexOf(i)].firstElementChild;const f=el('div','xf '+at[k]);f.style.setProperty('--c',beatQuestExTint(m.sp));f.append(el('i','beam'));const p=el('span','pic');p.append(src);f.append(p);f.append(el('b','ex',beatQuestExOf(m.sp).name));st.append(f);st.style.setProperty('--c-'+at[k],beatQuestExTint(m.sp));});
if(N===2)st.style.setProperty('--c-c','#ffd76a');if(N===1)for(const k of 'lcr')st.style.setProperty('--c-'+k,st.style.getPropertyValue('--c-s'));
const wave=el('i','wave');st.append(wave);
const ti=el('div','xt');
ti.innerHTML=(N>1&&hit?`<small>${known?'合体技':`${N}体の力が、ひびき合っている…`}</small><strong class="${known?'':'q'}" style="--n:${known?Array.from(hit.c.name).length:3}">${known?hit.c.name:'？？？'}</strong>`:N>1?`<small>${N}体同時</small><strong style="--n:4">EX連発</strong>`:`<small>EX</small><strong style="--n:${Array.from(beatQuestExOf(b.members[list[0]].sp).name).length}">${beatQuestExOf(b.members[list[0]].sp).name}</strong>`)+(now&&now.v>0?`<span class="dm"><small>ダメージ${N>1?'合計':''}</small><b>${now.v.toLocaleString()}</b></span>`:'');
st.append(ti);
const fx=el('div','xl');now.rows.forEach((r)=>{const m=b.members[r.i],row=el('p');row.style.setProperty('--c',beatQuestExTint(m.sp));row.innerHTML=`<img src="${beatQuestFaceSrc(m.sp)}" alt=""><span>${(r.say.length?r.say:['敵にダメージ']).map((s)=>`<em>${s.replace(/（(\d+)ラウンド）/,'<i>$1ラウンド</i>')}</em>`).join('')}</span><small>成績${Math.round(r.q*100)}%</small>`;fx.append(row);});
P.querySelector('.wrap').style.display='none';P.querySelectorAll('.say,.now,.aid').forEach((e)=>e.style.display='none');
P.querySelector('.head').after(st,fx);
const go=P.querySelector('.fire');go.innerHTML=`<span>${N>1?`${N}体で撃つ`:'EXを撃つ'}<i>▶</i></span>`;go.className=`fire nf n${N}${hit?' hot':''}`;})()

return await ev(()=>{const mk=window.__mk,out={};const P=r=>({rate:r,base:r,marv:0,just:0,crit:false,full:false});
 const nm=b=>b.members.map(m=>m.sp);
 // 「効果」の画面の文を実際に描く
 const txt=el=>{const d=document.createElement('div');document.body.appendChild(d);const r=ReactDOM.createRoot?ReactDOM.createRoot(d):null;if(r){ReactDOM.flushSync(()=>r.render(el));}else ReactDOM.render(el,d);const t=d.innerText||d.textContent;if(r)r.unmount();d.remove();return t.replace(/\s+/g,' ');};window.__txt=txt;
 const toAlly=(x,i,rt=0)=>{for(let g=0;g<20&&!x.over;g++){const n=beatQuestTurnNow(x);if(n.who==='ally'&&(i==null||n.i===i))return x;x=n.who==='foe'?beatQuestTurnApply(x,P(rt),null):beatQuestTurnApply(x,0,BEAT_QUEST_REST_ID);}return x;};window.__toAlly=toAlly;
 // 3 鈴の「効果」(説明と実際)。全20種も
 out.bell=[2,4,6].map(no=>{let b=mk('Mocchi',no,{hold:[['Tiger','bell']]});const i=b.members.findIndex(m=>m.sp==='Tiger');b=toAlly(b,i);const m=b.members[i],t=m.techs.map(id=>beatQuestTechById(m.sp,id,m)).find(t=>t.form==='bell');const say=txt(React.createElement(BeatQuestBattleEffect,{info:{mode:'ally',t,m,pred:beatQuestPredictAlly(b,i,t)},b}));const a=beatQuestTurnApply(b,beatQuestPerfOf({judgments:{MARVELOUS:20},cleared:true},''),t.id);return[no,t.name,say,JSON.stringify(a.members.map(x=>x.ab)),beatQuestBattleLogText(a.log.at(-1),a)];});
 out.forms=Object.keys(BEAT_QUEST_ARM_ROLES).map(f=>{const t=beatQuestArmTech({uid:'q',form:f,rarity:'N',tier:1,plus:0,dup:0},'Mocchi');const b=mk('Mocchi',4);return[f,beatQuestArmRoleOf(f).say,txt(React.createElement(BeatQuestBattleEffect,{info:{mode:'ally',t,m:b.members[0],pred:null},b})).slice(-30)].join(' | ');});
 // 4 全体攻撃の警告と実際 / 5 合計
 out.danger={n:0,ng:[],sum:[]};
 for(const p of['Mocchi','Tiger','Suezo'])for(let no=2;no<=10;no++){let b=mk(p,no);let first=true;for(let g=0;g<80&&!b.over;g++){const n=beatQuestTurnNow(b);if(n.who==='ally'){b=beatQuestTurnApply(b,0,BEAT_QUEST_REST_ID);continue;}
   const fp=beatQuestPredictFoe(b),r=first?.5:0;const before=b.members.map(m=>m.hp);const a=beatQuestTurnApply(b,P(r),null),z=beatQuestTurnApply(b,P(0),null);first=false;
   if(fp.target==='all'){out.danger.n++;fp.hit.forEach(i=>{const w=fp.v>=before[i],dead=z.members[i].hp<=0;if(w!==dead)out.danger.ng.push([p,no,b.round,fp.t.name,b.members[i].sp,'予告',fp.v,'前',before[i],'0%後',z.members[i].hp,w?'警告が出たが生存':'警告なしで倒れる'].join());});
     const real=before.reduce((s,h,i)=>s+h-a.members[i].hp,0),l=a.log.at(-1);if(real!==l.v&&!a.members.some(m=>m.hp<=0))out.danger.sum.push([p,no,b.round,'記録',l.v,'実際',real,'生存',before.filter(h=>h>0).length].join());}
   b=a;}}
 out.danger.sum=[out.danger.sum.length,...out.danger.sum.slice(0,8)];
 // 6 笛の記録
 out.flute=[7,8,9].map(no=>{let b=mk('Mocchi',no,{hold:[['Tiger','flute']]});const i=b.members.findIndex(m=>m.sp==='Tiger');for(let g=0;g<12&&!b.log.some(l=>l.k==='foe');g++){const n=beatQuestTurnNow(b);b=n.who==='foe'?beatQuestTurnApply(b,P(0),null):beatQuestTurnApply(b,0,BEAT_QUEST_REST_ID);}b=toAlly(b,i);const m=b.members[i],t=m.techs.map(id=>beatQuestTechById(m.sp,id,m)).find(t=>t.form==='flute');const h0=b.members.map(x=>x.hp);const a=beatQuestTurnApply(b,P(.85),t.id);return[no,t.name,h0.join('/'),a.members.map(x=>x.hp).join('/'),beatQuestBattleLogText(a.log.at(-1),a),beatQuestBattleLogText(a.log.at(-1),a,true)];});
 // 7 モッチーのEX
 out.ex=[0,.6,.8,.95].map(q=>{let b=mk('Tiger',6);const i=b.members.findIndex(m=>m.sp==='Mocchi');b=toAlly(b,i);b.members[i].x=100;b.members[i].xq=q;b.members[i].guts=37;const a=beatQuestExFire(b,[i]);return[q,'guts',a.members[i].guts,JSON.stringify(a.members[i].xb),'xt',b.members[i].xt];});
 return out;});

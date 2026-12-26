// ④⑦⑧と「undefined%」の前後: OVER=<版> node q478.js <出力先> <名> <幅> <高>
const kit=require('./kit');const[,,O,N,W,H]=process.argv;const j=JSON.stringify;
const mem=[['Mocchi',2431],['Tiger',2358],['Suezo',2224]];
const ok={mh_beat_quest_starter_v2:j({v:1,pick:'Mocchi',joined:['Tiger','Suezo']}),mh_beat_quest_party_v2:j({members:mem.map(([sp,exp])=>({sp,exp})),bank:Object.fromEntries(mem)}),mh_beat_quest_story_v2:j({v:1,started:[1,2,3,4],cleared:[1,2,3]}),mh_beat_quest_tutorial_v2:j({v:1,seen:['hub-open']})};
(async()=>{const k=await kit.open({W:+W,H:+H,dpr:2,state:ok});const shot=async n=>{await k.page.waitForTimeout(800);await k.page.screenshot({path:`${O}/${N}-${n}-${W}x${H}.png`});};const L=(...a)=>console.log(N,W,...a);
const seen=()=>k.ev(()=>{beatQuestTutorialCache={v:1,seen:new Proxy([],{get:(t,k)=>k==='includes'?()=>true:Reflect.get(t,k)})};});
try{await k.click('[data-rhythm-mode-hub]');await k.wait(()=>!!document.querySelector('[data-rhythm-hub]'),60);await seen();
 await k.page.addStyleTag({content:'[data-beat-quest-coach]{display:none!important}'});
 // 武器を渡して、枠に持たせる
 L('武器',await k.ev(async()=>{const forms=['spear','axe','fan'];await BEAT_QUEST_STORE.update(s=>{const armWield={...s.armWield};s.party.members.forEach((m,i)=>{armWield[beatQuestMemberKey(m)]=['t'+i,null,null,null];});return{arms:beatQuestNormalizeArms({...s.arms,items:forms.map((form,i)=>({uid:'t'+i,form,rarity:'R',tier:1,plus:3,dup:0}))}),armWield};});return BEAT_QUEST_STORE.get().arms.items.length;}));
 await k.page.waitForTimeout(700);
 L('⑦',await k.ev(()=>{const s=BEAT_QUEST_STORE.get(),eq=beatQuestEquipOf(s,true),t=beatQuestForceTeam(beatQuestFieldParty(s.party,s.starter),eq);return JSON.stringify({入口:[...document.querySelectorAll('[data-rhythm-hub-slot] [data-beat-quest-stats]')].map(x=>x.innerText.replace(/\s+/g,' ')),戦い:t.map(x=>[x.atk,x.def,x.hpMax,x.speed].join(' '))});}));await shot('7-iriguchi');
 // ⑧ 地図の修行の札
 await k.ev(()=>{BEAT_QUEST_OPEN_AT.v='map';});await k.clickText('物語');await k.page.waitForTimeout(1200);await k.click('[data-beat-quest-train]')||await k.click('.node.tr');await k.page.waitForTimeout(500);
 L('⑧',await k.ev(()=>{const e=document.querySelector('[data-beat-quest-train-song]');return e?e.innerText+' '+(e.getClientRects().length?'見える':'隠れる'):'なし';}));await shot('8-shugyo');
 // ④ 結果の画面 → 戦利品の詳細
 await k.ev(async()=>{const s=BEAT_QUEST_STORE.get(),party=beatQuestFieldParty(s.party,s.starter);const b=beatQuestTurnStart({party,boss:beatQuestStoryBossOf(3),tier:2,equip:beatQuestEquipOf(s,true),progression:true,ch:1});b.over='win';b.killed=true;b.foe.hp=0;b.log=[{k:'rest',i:0,v:1}];b.run={story:3,ch:1,step:2,settled:2,foes:[1,2,3].map(()=>({id:'x',sp:'Plant',name:'x',kind:'boss'})),exp:60,gained:60,bossDealt:10,ended:true,firstClear:false,seed:5,drop:['wood_bangle','plain_charm'],dropTaken:''};BEAT_QUEST_SCENE_SEEN.key=beatQuestSceneKey(b);await BEAT_QUEST_STORE.update(()=>({battle:b}));});
 for(let i=0;i<25&&!(await k.ev(()=>!!document.querySelector('[data-beat-quest-result-drop]')));i++){await k.click('[data-beat-quest-result-skip]')||await k.click('[data-beat-quest-result-next]')||await k.clickText('^(次へ|戦利品|とばす)');await k.page.waitForTimeout(400);}
 await k.page.waitForTimeout(900);await k.click('[data-beat-quest-result-drop]:not([disabled])');await k.page.waitForTimeout(700);
 L('④',await k.ev(()=>{const r=document.querySelector('[data-beat-quest-drop-detail]');if(!r)return'なし '+document.body.innerText.slice(0,200).replace(/\n/g,' ');return JSON.stringify(['.bqr-detail-facts h4','.bqr-detail-facts p','table th','table td'].map(s=>{const e=r.querySelector(s);if(!e)return null;let p=e,bg='',cl='';while(p){bg=getComputedStyle(p).backgroundColor;cl=p.className;if(bg!=='rgba(0, 0, 0, 0)')break;p=p.parentElement;}return[s,getComputedStyle(e).color,bg,String(cl).slice(0,30)];}));}));await shot('4-shosai');
 L('エラー',k.errors.join('|')||'なし');
}catch(e){L('ERR',String(e).slice(0,300));await k.page.screenshot({path:`${O}/${N}-err-${W}.png`});}await k.close();})();

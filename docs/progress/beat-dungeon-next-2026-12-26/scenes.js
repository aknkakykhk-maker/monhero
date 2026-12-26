// 3本目の写真を撮る場面(shot.js が読む)。pr2 … 曲の3択・B5〜B100 の地図・満杯の宝箱 / fav … 曲えらびの♡と版の札
const KINDS=['life200','heal80','combo'],ONCE=['wide','wide','redraw','bossguard','foresight','cursebreak','perfect','shield','shield','revive','marvheal','marvheal','chainheal','chainheal','drain','drain','backwater','buddy'];
const boonsAt=f=>{const n=Math.round((f-1)*1.1);const out=[];for(let i=0;i<n;i++)out.push(i<ONCE.length*2&&i%2?ONCE[(i-1)/2]:KINDS[i%3]);return out;};
const fl=n=>Array.from({length:Math.min(n,200)},(_,i)=>({floor:i+1,songId:'x',diffId:'MASTER',level:20,score:820000,cleared:true}));
exports.pr2=async({p,url,shot,openDungeon,screenIs,click,setRun,W,H,TAG})=>{
 await p.addInitScript(()=>{try{if(!localStorage.getItem('mh_rhythm_event_x'))localStorage.setItem('mh_rhythm_event_x','1');}catch(_){}});
 await openDungeon(p,url,false);
 await p.evaluate(async()=>{for(const id of rhythmDungeonPickableIds().slice(0,15))for(const v of [1,2]){const r=await loadRhythmBestRecordsOf(v);await saveRhythmBestRecord(r,id,'HARD',{played:true,clear:true,bestScore:800000},v);}});await openDungeon(p,url,false);
 await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/モード選びへ/.test(b.textContent)).click());await p.waitForSelector('[data-rhythm-mode-dungeon]');await p.waitForTimeout(500);
 // 曲を決めたあと
 await click(p,'[data-rhythm-mode-dungeon]');await screenIs(p,'entry');await click(p,'[data-rhythm-dungeon-course="beginner"]');await click(p,'[data-rhythm-dungeon-start]');await screenIs(p,'map');await click(p,'[data-rhythm-dungeon-dive]');
 if(await screenIs(p,'choose')){await click(p,'[data-rhythm-dungeon-song]');await shot('5-choose');await click(p,'[data-rhythm-dungeon-choose]');await screenIs(p,'reveal');await shot('6-reveal');}
 await p.evaluate(async()=>{await RHYTHM_DUNGEON_STORE.update(s=>({run:null}));});await p.waitForTimeout(300);
 await click(p,'[data-rhythm-dungeon-course="endless"]');await screenIs(p,'entry-endless');await click(p,'[data-rhythm-dungeon-start]');await screenIs(p,'map');
 const loot=Array.from({length:30},(_,i)=>({uid:'loot'+String(i).padStart(4,'0'),base:'mochi_band',rarity:'N',affixes:[],plus:0,floor:1,isNew:false}));
 for(const f of [5,11,21,41,81,100]){await setRun(p,{next:null,choices:null,picksLeft:0,offer:[],found:null,room:null,doors:[],swap:false,note:'',floor:f,cleared:f-1,played:f-1,life:1400,maxLife:3000,boons:boonsAt(f),floors:fl(f-1),loot});await p.waitForTimeout(350);
  const m=await p.evaluate(()=>{const r=s=>{const e=document.querySelector(s);return e?e.getBoundingClientRect():null;};const a=r('.rfd-map'),d=r('[data-rhythm-dungeon-dive]'),b=document.querySelectorAll('.mhdg-boons')[1].getBoundingClientRect();return `地図 ${Math.round(a.height)}px 潜る上端 ${Math.round(d.top)} 強化の欄 ${Math.round(b.height)}`;});
  console.log(`${W}x${H} B${f} 強化${boonsAt(f).length}個 ${m}`);if(f===21||f===100)await shot('7-map-b'+f);}
 await setRun(p,{floor:53,cleared:52,boons:boonsAt(53),doors:[{kind:'normal'},{kind:'treasure'},{kind:'curse',curses:['mirror','fast']}]});await p.waitForTimeout(200);await click(p,'[data-rhythm-dungeon-dive]');await screenIs(p,'doors');await click(p,'[data-rhythm-dungeon-door="treasure"]');await shot('8-doors-full');
};
exports.fav=async({p,url,shot,openDungeon,click,W})=>{
 await openDungeon(p,url,false);await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/モード選びへ/.test(b.textContent)).click());await p.waitForSelector('[data-rhythm-mode-dungeon]');await p.waitForTimeout(400);
 await p.evaluate(()=>[...document.querySelectorAll('button')].find(b=>/ソロライブ/.test(b.textContent)).click());await p.waitForSelector('[data-rhythm-song-detail]',{timeout:15000});await p.waitForTimeout(900);
 for(const id of ['battle_5','battle_5_short','stay_with_me']){
  await p.evaluate(i=>{const r=document.querySelector(`[data-rhythm-song-row="${i}"],[data-rhythm-song-id="${i}"],[data-song-id="${i}"]`);if(r)r.click();},id);
  if(!(await p.$(`[data-rhythm-song-version="${id}"]`)))await p.evaluate(i=>{const b=[...document.querySelectorAll('[data-rhythm-song-select] button')].find(x=>/Battle #5/.test(x.textContent));if(b&&i!=='stay_with_me')b.click();},id);
  await p.waitForTimeout(400);await click(p,`[data-rhythm-song-version="${id}"]`);await p.waitForTimeout(500);
  console.log(W,id,await p.evaluate(()=>{const r=e=>{const b=e.getBoundingClientRect();return `${Math.round(b.left)}-${Math.round(b.right)}×${Math.round(b.top)}-${Math.round(b.bottom)}`;};const f=document.querySelector('[data-rhythm-song-favorite]'),v=[...document.querySelectorAll('[data-rhythm-song-version]')],t=document.querySelector('[data-rhythm-song-title]')||document.querySelector('[data-rhythm-song-detail-title]');
   const fb=f.getBoundingClientRect();let hit=0;for(const x of v){const b=x.getBoundingClientRect();for(let i=b.left+.5;i<b.right;i++)for(let j=b.top+.5;j<b.bottom;j++)if(document.elementFromPoint(i,j)?.closest('[data-rhythm-song-favorite]'))hit++;}
   return `♡ ${r(f)} 版 ${v.map(r).join(' ')} 題 ${r(t)} 版の上で♡が手前 ${hit}px²`;}));
  if(id==='battle_5_short')await shot('F-fav');}
};

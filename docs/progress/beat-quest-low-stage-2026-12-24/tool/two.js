const {open}=require('/tmp/claude-0/s/267533222090/scratchpad/low/lib.js');(async()=>{const{c,page}=await open('map');page.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED|Failed to load/.test(m.text()))console.log('ERR',m.text().slice(0,200))});
await page.evaluate(()=>window.__bq.store().update(s=>({farm:{...s.farm,shard:300,mats:{grass:99,note:99,straw:99,vane:99,stone:99,skin:99,rock:99}}})));
const p2=await c.newPage();await p2.route(/supabase\.co/,r=>r.abort());await p2.goto('http://127.0.0.1:8123/monster-hero/index.html',{timeout:90000});await p2.waitForFunction(()=>window.__bq&&window.__bq.store,null,{timeout:60000});await p2.evaluate(()=>window.__bq.store().load());
const v=p=>p.evaluate(()=>{const s=window.__bq.store().get();return[s.arms.items.length,beatQuestShardTotal(s),s.farm.mats.rock]}),disk=()=>page.evaluate(()=>[JSON.parse(localStorage.getItem('mh_beat_quest_weapons_v3')).items.length,JSON.parse(localStorage.getItem('mh_beat_quest_farm_v1')).shard]);
console.log('始め',JSON.stringify([await v(page),await v(p2),await disk()]));
console.log('窓2で作る',await p2.evaluate(()=>window.__bq.store().update(s=>beatQuestCraft(s,'hammer','L','n1'))),JSON.stringify(await disk()));
console.log('窓1(古い)で周回の記録だけ書く',await page.evaluate(()=>window.__bq.store().update(s=>({farm:{...s.farm,exp:s.farm.exp+1}}))),JSON.stringify([await v(page),await disk()]));
console.log('窓1で作る(足りない)',await page.evaluate(()=>window.__bq.store().update(s=>beatQuestCraft(s,'hammer','L','n2'))),JSON.stringify(await disk()));
console.log('更新1回の時間(ms)',await page.evaluate(async()=>{const t=performance.now();for(let i=0;i<30;i++)await window.__bq.store().update(s=>({farm:{...s.farm,exp:s.farm.exp+1}}));return((performance.now()-t)/30).toFixed(2)}));
process.exit()})().catch(e=>{console.log('失敗',String(e).slice(0,400));process.exit(1)})

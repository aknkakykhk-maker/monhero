const ROOT=process.argv[2],http=require('http'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const seeds=require(ROOT+'/tools/boot/quiet-boot-seed');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json','.mp3':'audio/mpeg'};
let ng=0;const t0=Date.now();const ok=(n,c,d='')=>{console.log(`${c?'OK':'NG'} ${((Date.now()-t0)/1000).toFixed(0)}s ${n}${d?' — '+d:''}`);if(!c)ng++};
const N=['party_v2','best_v2','story_v2','tutorial_v2','starter_v2','weapons_v2','wield_v2','wield_sub_v2','weapons_v3','wield_v3','combo_v1','farm_v1','story_equip_v1','bag_v2','bag_loadout_v2','bag_book_v2','bag_armor_v2','ui_v2','weekly_v2','tx_v2','tavern_v2','tavern_tx_v2','train_daily_v1','train_intro_v1'];
const OLD=Object.fromEntries(N.map(n=>['mh_beat_quest_'+n,JSON.stringify(n==='story_v2'?{v:1,started:[1,2,3],cleared:[1,2]}:n==='starter_v2'?{v:1,pick:'Pixie',joined:['Suezo']}:{v:1,mae:n})]));
const KEEP={mh_beat_quest_play_v1:'{"v":1,"fx":"short"}',mh_beat_quest_rank_v1:'{"week":"x","score":12}',mh_beat_quest_gear_v1:'{"items":[]}',lmf_aisho_v1:'{"a":1}',lmf_hiden_v1:'[1]'};
(async()=>{const srv=http.createServer((q,r)=>{const f=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(ROOT)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)});await new Promise(r=>srv.listen(0,r));
const url=`http://localhost:${srv.address().port}/monster-hero/index.html`;const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});
await ctx.route(/supabase\.co/,r=>r.fulfill({status:200,contentType:'application/json',body:'[]'}));const errs=[];
await ctx.addInitScript(([o,k])=>{if(localStorage.getItem('__seeded'))return;localStorage.setItem('__seeded','1');const p=(k,v)=>localStorage.setItem(k,JSON.stringify(v));for(const x of['mh_onboarded','mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_masu_migrated','mh_inherited_unique_level_compensation_v1','mh_first_battle_done_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1'])p(x,true);p('mh_breeder_name','検査');p('mh_breeder_icon','Mocchi');p('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);for(const[a,v]of Object.entries({...o,...k}))localStorage.setItem(a,v)},[OLD,KEEP]);
for(const f of['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await ctx.addInitScript(seeds[f]());
const W=ms=>new Promise(r=>setTimeout(r,ms));
const boot=async(p,go)=>{await go();for(let i=0;i<120;i++){if(await p.locator('.mh-home-player').count())break;await p.getByRole('button',{name:/TAP TO START|トップ画面へ進む|タップ/}).first().click({timeout:500}).catch(()=>{});await W(300)}for(let i=0;i<10;i++){const h=await p.evaluate(()=>{const x=[...document.querySelectorAll('button')].find(b=>b.offsetParent&&/^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((b.innerText||'').trim()));if(x)x.click();return!!x});if(!h)break;await W(300)}return await p.locator('.mh-home-player').count()};
const bq=p=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>/beat_quest|^lmf_/.test(k)).sort().map(k=>[k,localStorage.getItem(k)])));
const olds=o=>N.map(n=>'mh_beat_quest_'+n).filter(k=>k in o),opens=o=>Object.fromEntries(Object.entries(o).filter(([k])=>/_open_/.test(k)));
const keep=o=>Object.entries(KEEP).every(([k,v])=>o[k]===v);const poll=async(f,n=60)=>{for(let i=0;i<n;i++){if(await f())return true;await W(250)}return false};
try{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(String(e).slice(0,200)));
 ok('起動して HOME へ',await boot(p,()=>p.goto(url,{waitUntil:'domcontentloaded'})));
 await poll(async()=>olds(await bq(p)).length<=1);let o=await bq(p);ok('試した人: 物語の控え1つだけ残り、残すキーは同じ',olds(o).join()==='mh_beat_quest_story_v2'&&keep(o),olds(o).join()+' '+keep(o));
 await p.evaluate(()=>document.querySelector('[data-home-fac="rhythm"]')?.click());await poll(()=>p.locator('[data-rhythm-mode-hub]').count());await W(600);await p.evaluate(()=>document.querySelector('[data-rhythm-mode-hub]')?.click());
 await poll(()=>p.evaluate(()=>{if(document.querySelector('[data-beat-quest-starter]'))return true;(document.querySelector('[data-beat-quest-opening-skip]')||document.querySelector('[data-beat-quest-opening-go]')||document.querySelector('[data-rhythm-hub-intro-ok]'))?.click();const s=document.querySelector('[data-event-story]');if(s)([...s.querySelectorAll('button')].find(x=>/^スキップ/.test(x.innerText.trim()))||[...s.querySelectorAll('button')].find(x=>/^次へ$/.test(x.innerText.trim()))||s).click();return false}),200);
 ok('相棒選びに1行の知らせ',/初めから/.test(await p.evaluate(()=>document.querySelector('[data-beat-quest-starter-tried]')?.innerText||'')));
 await p.evaluate(()=>document.querySelector('[data-beat-quest-starter-card="Tiger"]')?.click());await W(400);await p.evaluate(()=>document.querySelector('[data-beat-quest-starter-go]')?.click());
 await poll(async()=>!!(await bq(p)).mh_beat_quest_open_starter_v2);await W(2500);o=await bq(p);ok('相棒を決めた: 前のキー0・新しいキーに入る',!olds(o).length&&/Tiger/.test(o.mh_beat_quest_open_starter_v2||'')&&keep(o),Object.keys(opens(o)).join(' ').replace(/mh_beat_quest_open_/g,''));
 // 窓2つ: もう1つの窓を開いて、前の版の窓のように前のキーを書き戻す
 const q=await ctx.newPage();q.on('pageerror',e=>errs.push(String(e).slice(0,200)));await boot(q,()=>q.goto(url,{waitUntil:'domcontentloaded'}));let s1=opens(await bq(q));
 await p.evaluate(x=>{for(const[k,v]of Object.entries(x))localStorage.setItem(k,v)},OLD);await p.close();
 const back=await q.evaluate(()=>{const all=cloudCollectLocal();return{n:Object.keys(all).filter(k=>/_open_/.test(k)).length,old:'mh_beat_quest_story_v2'in all,save:JSON.stringify(all)}});
 ok('クラウドへ預ける中身に、公開の後のキーが全部入る',back.n===Object.keys(s1).length,`${back.n}個`);
 await boot(q,()=>q.reload({waitUntil:'domcontentloaded'}));await poll(async()=>!olds(await bq(q)).length);o=await bq(q);ok('前の版の窓が書き戻した後: 前のキーだけ捨て、公開の後の記録は1文字も同じ',!olds(o).length&&JSON.stringify(opens(o))===JSON.stringify(s1)&&keep(o));
 // 端末の保存がいっぱい
 const room=await q.evaluate(x=>{for(const[k,v]of Object.entries(x))localStorage.setItem(k,v);let n=0;for(let s=400000;s>=1;s=Math.floor(s/2))for(;;){try{localStorage.setItem('zz_full_'+n,'x'.repeat(s));n++}catch(e){break}}try{localStorage.setItem('zz_t','xxxxxxxxxxxxxxxxxxxx');return'入る'}catch(e){return'いっぱい'}},OLD);
 await boot(q,()=>q.reload({waitUntil:'domcontentloaded'}));await poll(async()=>!olds(await bq(q)).length,40);o=await bq(q);ok('保存がいっぱい('+room+'): 前のキーだけ捨て、公開の後の記録は同じ',!olds(o).length&&JSON.stringify(opens(o))===JSON.stringify(s1)&&keep(o),olds(o).length+'個残る');
 await q.evaluate(()=>{for(const k of Object.keys(localStorage))if(/^zz_/.test(k))localStorage.removeItem(k)});
 // 公開前のセーブを戻す
 await q.evaluate(([s,x])=>{const d=JSON.parse(s);for(const k of Object.keys(d))if(/_open_/.test(k))delete d[k];Object.assign(d,x);window.mhApplyBackupRestore(d,Object.keys(d).filter(k=>k.startsWith('mh_')))},[back.save,OLD]);o=await bq(q);const had=olds(o).length;
 await boot(q,()=>q.reload({waitUntil:'domcontentloaded'}));await poll(async()=>!olds(await bq(q)).length);o=await bq(q);ok('公開前のセーブを戻した後: 前のキーだけ捨て、公開の後の記録は同じ',had===24&&!olds(o).length&&JSON.stringify(opens(o))===JSON.stringify(s1)&&keep(o),'戻した直後 '+had);
 // 公開の後のセーブを、記録の無い端末へ
 await q.evaluate(()=>{for(const k of Object.keys(localStorage))if(/_open_/.test(k))localStorage.removeItem(k)});await q.evaluate(s=>{const d=JSON.parse(s);window.mhApplyBackupRestore(d,Object.keys(d))},back.save);await boot(q,()=>q.reload({waitUntil:'domcontentloaded'}));await poll(async()=>!olds(await bq(q)).length);o=await bq(q);ok('公開の後の中身を別の端末へ戻す: 記録が全部戻る',!olds(o).length&&JSON.stringify(opens(o))===JSON.stringify(s1));
}catch(e){ok('最後まで',false,String(e.message).slice(0,300))}
ok('画面のエラー0',!errs.length,errs.slice(0,3).join(' / '));console.log('NG',ng);await b.close();srv.close();process.exit(ng?1:0)})();

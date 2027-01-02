#!/usr/bin/env node
// ビルド済みの実画面に、使い捨ての3人を作る。外の通信、本物のセーブ、ランキングには接続しない。
// node tools/mode/beat-quest-slot-live-check.js   （必要なら BQ_SLOT_URL=ローカルのゲームURL / CHROME_BIN=...）
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const root = path.resolve(__dirname, '../..');
let pw; try { pw = require('playwright'); } catch (_) { pw = require(path.join(root, 'tools/node_modules/playwright')); }
const P = 'mh_beat_quest_open_', pick = P + 'slot_v1', at = (n, k) => P + (n === 1 ? '' : 'slot' + n + '_') + k;
const charms = [null, 'dino', 'hikari', 'ice']; // 隊の道具の枠はデータごと、持っている数は3つで共通
const chars = [null, 'Mocchi', 'Tiger', 'Suezo'], story = n => ({ v: 1, started: Array.from({length:n},(_,i)=>i+1), cleared: Array.from({length:n},(_,i)=>i+1) });
const perks = n => ({ [chars[n]]: { 5: ['','sub_stage','heartbeat','cloak'][n] } });
const tut = n => ({ v: 1, seen: ['opening-trip-done', 'hub-open', 'hub-map', 'audit-' + n] });
const resume = n => n === 1 ? { v: 1, at: 'run', no: 2, tier: 1, seed: 351, step: 1, seen: 1, exp: 4, foes: ['Mocchi','Tiger','Suezo'], team: [{k: 'Mocchi', hp: 0.6}] }
  : n === 2 ? { v: 1, at: 'done', no: 2, seed: 652, step: 1, tier: 1, exp: 7, dealt: 23, drop: ['plain_charm'] } : { v: 1, at: 'pick' };
function fixture() {
  const rows = { [pick]: { n: 1, rev: 730 },
    [P + 'farm_v1']: { v: 1, shard: 851, exp: 704, mats: {grass: 4}, owed: [], perks: perks(1) },
    [P + 'weapons_v3']: { v: 3, items: [1,2,3].map(n => ({uid: 'audit-weapon' + n, form: 'spear', rarity: 'N', tier: 1, plus: n, dup: 0})) },
    mh_beat_quest_items_v1: { dino: 1, hikari: 1, ice: 1, oily: 2 },
    // 今日の助手どうしの会話は、もう済んだ事にする。検査の途中で始まると、助手の記録が書かれて、切り替えで保存が変わったように見える(日の区切りは朝4時)
    mh_assistant_peer_talk_day_v1: { day: new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10), home: 99, other: 99 },
    mh_playtime_v1:{totalMs:0,since:null,days:0,today:{day:null,ms:0},longest:{day:null,ms:0}},mh_breeder_name:'切替検査', mh_onboarded: true, mh_beat_quest_preview_proto: 1,
    mh_battle_tutorial_seen_v1:true,mh_battle_tutorial_guide_shown_v1:true,mh_masu_migrated:true,mh_inherited_unique_level_compensation_v1:true,mh_inherited_unique_level_compensation_pending_v1:false,mh_tutorial_seen_v1:true,mh_first_battle_done_v1:true,mh_breeder_icon:'Mocchi',mh_update_notice_style_v1:'OFF',mh_rhythm_tutorial_seen_v1:true,mh_quick_rhythm_intro_seen_v1:true,mh_quick_rhythm_bg_seen_v1:true };
  for (const n of [1,2,3]) {
    const sp = chars[n]; Object.assign(rows, {
      [at(n,'starter_v2')]: { v: 1, pick: sp, joined: chars.slice(1).filter(v => v !== sp) },
      [at(n,'party_v2')]: { members: [sp,...chars.slice(1).filter(v=>v!==sp)].map((v,i)=>({sp:v,exp:i?0:n*1100})), bank: { [sp]: n * 1100 } },
      [at(n,'wield_v3')]: { [sp]: ['audit-weapon' + n, null, null, null] },
      [at(n,'story_v2')]: story(n), [at(n,'resume_v1')]: resume(n), [at(n,'tutorial_v2')]: tut(n),
      [at(n,'guide_v1')]: { v: 1, stop: n !== 2 }, [at(n,'replays_v1')]: {reset: true, seen: ['bq_ch1_ep' + n]},
      [at(n,'item_set_v1')]: { v: 1, charm: charms[n], bag: ['oily', '', ''] },
      [at(n,'played_v1')]: 1798500000000 + n });
    if (n !== 1) rows[at(n,'perks_v1')] = perks(n);
  }
  return Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, JSON.stringify(v)]));
}
// 遊んだ時間の記録 → [印, ミリ秒] の並び
const PLAYTIME = { mh_playtime_v1: v=>[['total',v.totalMs]], mhdev_playtime_device_v1: v=>[[v.deviceId,v.ownMs]], mhdev_playtime_content_v1: v=>Object.entries(v.c),
  mh_playtime_content_v1: v=>Object.entries(v.d).flatMap(([d,x])=>Object.entries(x.c).map(([id,ms])=>[d+'/'+id,ms])) };
const snapshot = p => p.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map(k => [k,localStorage.getItem(k)])));
// キーの追加・削除も検出。「共通だから」だけの除外はしない。操作によって本当に変わるキーをその場で明記する。
function same(a, b, changed = [pick]) {
  const differences=[];for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if(k==='__mh_ls_test__'){// 25-storageの同期書込み→削除を別窓から観測した瞬間だけ。一時的な「1」以外は不可。
      assert([undefined,'1'].includes(a[k])&&[undefined,'1'].includes(b[k]));continue;}
    if(k==='mhdev_session_marker_v1'){// 50-error-boundary: 読み込み直しを記録する15秒の観測印。進行値は入らない。
      const v=JSON.parse(b[k]||'null');assert(v&&typeof v.id==='string'&&Number.isFinite(v.lastBeat)&&typeof v.screen==='string','診断の起動印');continue;}
    if(k==='mh_screen_trail_v1'){// 10-core: 画面遷移の診断ログ。フィールドと30件上限を確かめる。
      const v=JSON.parse(b[k]||'[]');assert(Array.isArray(v)&&v.length<=30&&v.every(x=>Number.isFinite(x.t)&&typeof x.k==='string'&&typeof x.d==='string'),'画面診断ログが壊れた');continue;}
    if(k==='mh_crash_watch_v1'){// 24-crash-watch: セーブではなく、全画面共通の生存時刻・画面名。
      const v=JSON.parse(b[k]||'null');assert(v&&v.v===1&&typeof v.open==='boolean'&&Number.isFinite(v.beat)&&typeof v.screen==='string','起動監視の形式が壊れた');continue;}
    if(k==='__mh_turn_mark__beat-quest-save'||k==='__mh_turn_mark__mh_expedition_v1'){assert(Number.isSafeInteger(Number(b[k]))&&Number(b[k])>=Number(a[k]||0),'排他制御の世代が戻った');continue;}
    if(PLAYTIME[k]&&b[k]!==undefined){// 17-playtime-content・17-release: 遊んだ時間。画面を開いている間は、切り替えと関係なく増える。形が正しく、減っていないことを確かめる。
      const was=a[k]===undefined?[]:PLAYTIME[k](JSON.parse(a[k])),now=PLAYTIME[k](JSON.parse(b[k]));assert(now.every(([,ms])=>Number.isFinite(ms)&&ms>=0),'プレイ時間の形が壊れた '+k);
      for(const [id,ms] of was)assert((new Map(now).get(id)??-1)>=ms,'プレイ時間が減った '+k+' '+id);continue;}
    if (!changed.includes(k)&&a[k]!==b[k]) differences.push({k,before:a[k],after:b[k]});
  }assert.deepEqual(differences,[],'保存の文字が変化: '+differences.map(x=>x.k).join(' / '));
}
async function readState(p, n) {
  const z = await p.evaluate(async () => { const s=BEAT_QUEST_STORE.get(), done=await beatQuestTutorialLoad(), guide=await beatQuestGuideLoad(), rec=await BEAT_QUEST_RESUME.read();
    return { ready:s.entryRead,n:beatQuestSlotPick(localStorage.getItem(BEAT_QUEST_SLOT_PICK)).n,starter:s.starter?.pick,
      member:s.party.members[0].sp, exp:s.party.members[0].exp, level:beatQuestLevelOf(s.party.members[0].exp).lv,
      arm:s.armWield[s.party.members[0].sp]?.[0], story:s.story.cleared, tutor:done?.seen||[], stop:guide?.stop,
      perks:beatQuestPerksOf(s.farm), hasSeparate:Object.hasOwn(s.farm, 'slotPerks'), rec, battle:s.battle, last:s.last, forge:s.forge,
      flow:BQ_PRACTICE.flow?.kind||null,hold:BEAT_QUEST_GUIDE_HOLD.id, shared:s.arms.items.map(w=>w.uid).sort(), charm:beatQuestItemSetOf(s).charm, items:s.items }; });
  assert.equal(z.ready,'ready'); assert.equal(z.n,n); assert.equal(z.starter,chars[n]); assert.equal(z.member,chars[n]);
  assert.equal(z.exp,1100*n); assert(z.level>0); assert.equal(z.arm,'audit-weapon'+n); assert.deepEqual(z.story,story(n).cleared);
  assert(z.tutor.includes('audit-'+n)); for(const x of [1,2,3].filter(x=>x!==n)) assert(!z.tutor.includes('audit-'+x));
  assert.equal(z.stop,n!==2); assert.deepEqual(z.perks,perks(n)); assert.equal(z.hasSeparate,n!==1);
  assert.equal(z.rec?.at,resume(n).at); if(n<3)assert.equal(z.rec.seed,resume(n).seed);
  if(n===2)assert.deepEqual(z.rec.drop,resume(n).drop);
  assert.equal(z.battle,null);assert.equal(z.last,null);assert.equal(z.forge,null);assert.notEqual(z.flow,'audit');assert.equal(z.hold,'');
  assert.deepEqual(z.shared,['audit-weapon1','audit-weapon2','audit-weapon3']);
  assert.equal(z.charm,charms[n]);assert.deepEqual(z.items,{dino:1,hikari:1,ice:1,oily:2});
}
async function serve() {
 if(process.env.BQ_SLOT_URL){const url=new URL(process.env.BQ_SLOT_URL);assert(['127.0.0.1','localhost','[::1]'].includes(url.hostname),'localhost 専用');return {url:url.href,close(){}};}
 const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.jpg':'image/jpeg'};
 assert(fs.existsSync(path.join(root,'monster-hero/index.html')),'先に node tools/build.js で配信用の画面を作ってください');
 const srv=http.createServer((req,res)=>{const loc=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
 if(!loc.startsWith(root+path.sep)||!fs.existsSync(loc)||!fs.statSync(loc).isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':types[path.extname(loc)]||'application/octet-stream'});fs.createReadStream(loc).on('error',()=>res.destroy()).pipe(res);});
 await new Promise(r=>srv.listen(0,'127.0.0.1',r));return {url:'http://127.0.0.1:'+srv.address().port+'/monster-hero/index.html',close(){srv.closeAllConnections();srv.close();}};
}
// 無音のテスト素材。実際の audio の再生・停止イベントを通すが、楽曲ファイルは一切取得しない。
function silence(){const b=Buffer.alloc(44+16000);b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(8000,24);b.writeUInt32LE(16000,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(16000,40);return b;}
(async()=>{const host=await serve(),origin=new URL(host.url).origin;
const browser=await pw.chromium.launch({headless:true,...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{}),args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
const seed=fixture(),rank=[],body=silence(), size=process.env.BQ_SLOT_WIDE==='1'?{width:844,height:390}:{width:390,height:664};
async function context(){const c=await browser.newContext({viewport:size,isMobile:true,hasTouch:true,serviceWorkers:'block'});c.setDefaultTimeout(15000);
 const quiet=require('../boot/quiet-boot-seed');for(const k of ['eventStorySeed','updateNoticeSeed','loginBonusDoneSeed','oneTimeNoticeSeed'])await c.addInitScript(quiet[k]());
 await c.route('**/*',r=>{const u=new URL(r.request().url());if(r.request().method()!=='GET'&&/beat_quest_(rank|score)|submit_beat_quest/.test(u.pathname))rank.push([r.request().method(),u.pathname]);
   if(u.origin!==origin||!['GET','HEAD'].includes(r.request().method()))return r.abort();
   if(/\.(?:mp3|ogg|wav|m4a)(?:$|\?)/i.test(u.pathname))return r.fulfill({body,contentType:'audio/wav'});return r.continue();});
 await c.addInitScript(({seed,pick})=>{if(window!==window.top)return;window.__mhBeatQuestFull=true;window.__mhBeatQuestSkipOpening=true;
   if(!localStorage.getItem(pick))for(const [k,v] of Object.entries(seed))localStorage.setItem(k,v);
   if(!sessionStorage.getItem('audit-born')){sessionStorage.setItem('audit-born','1');const s=JSON.parse(localStorage.getItem(pick));history.replaceState({...history.state,beatQuestReturn:{v:1,n:s.n,rev:s.rev,kind:'enter',at:Date.now()}},'');}
   window.slotAudit={events:[],stale:0,doc:crypto.randomUUID(),sounds:new Set(),loops:new Set(),loopStarts:0,writes:[]};
   addEventListener('beat-quest-slot-enter',e=>slotAudit.events.push(e.detail));addEventListener('beat-quest-stale',()=>slotAudit.stale++);
   const put=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&String(k).startsWith('mh_beat_quest'))slotAudit.writes.push([k,String(v)]);return put.call(this,k,v);};
   if(window.AudioBufferSourceNode){const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){
     const ret=start.apply(this,args);if(this.loop){slotAudit.loops.add(this);slotAudit.loopStarts++;this.addEventListener('ended',()=>slotAudit.loops.delete(this),{once:true});}return ret;};}
   const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){slotAudit.sounds.add(this);return play.apply(this,a);};
 },{seed,pick});return c;}
async function open(c, entrance=true){const p=await c.newPage();await p.goto(host.url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof BEAT_QUEST_STORE==='object'&&typeof beatQuestSlotChoose==='function');await p.evaluate(async()=>{await BEAT_QUEST_STORE.load();});await p.waitForFunction(()=>BEAT_QUEST_STORE.get().entryRead==='ready');
 if(!entrance)return p;
 const sel='[data-beat-quest-slot-open="hub"]',home='[data-home-fac="rhythm"]',hub='[data-rhythm-mode-hub]',title='[data-beat-quest-title-continue]';
 const begin=Date.now();while(Date.now()-begin<35000&&!await p.locator(sel).isVisible()){
   const one=p.locator('[data-beat-quest-slot="1"]'),menu=p.locator(title),mode=p.locator(hub),floor=p.locator(home);
   if(await one.isVisible())await one.click({timeout:4000});
   else if(await menu.isVisible())await menu.click({timeout:4000});
   else if(await mode.isVisible())await mode.evaluate(e=>e.click());
   else if(await floor.isVisible())await floor.evaluate(e=>e.click());
   else {const b=p.getByRole('button',{name:/^(TAP TO START|トップ画面へ進む|画面をタップ|確認|受け取る|閉じる|OK|あとで読む|この助手にする|分かった！)$/}).first();
     if(await b.isVisible())await b.click({timeout:500}).catch(()=>{});
     else if(await p.locator('.mh-boot-screen.is-door .bd-tap:not(.is-off)').isVisible())await p.mouse.click(size.width/2,size.height*0.3);}
   await p.waitForTimeout(100);
 }
 if(!await p.locator(sel).isVisible())throw Error('データ管理の入口に着けません: '+(await p.locator('body').innerText()).slice(-550));
 await p.waitForTimeout(300);return p;}
async function go(p,n,erase=false){await p.waitForFunction(()=>typeof beatQuestSlotJob==='undefined'||!beatQuestSlotJob);const doc=await p.evaluate(()=>slotAudit.doc);const start=Date.now();const old=await p.evaluate(()=>slotAudit.events.length);
 const returned=await p.evaluate(async({n,erase})=>await beatQuestSlotChoose(n,erase,erase?await beatQuestSlotSnapshot(n):null),{n,erase});
 await p.waitForFunction(v=>slotAudit.events.length===v+1,old,{timeout:11500});const mark=await p.evaluate(()=>({doc:slotAudit.doc,last:slotAudit.events.at(-1)}));assert.equal(mark.doc,doc,'通常は読み込み直さない');assert.notEqual(returned,false);assert.equal(mark.last.kind,erase?'mode':'enter');if(!erase)assert.equal(mark.last.n,n);return Date.now()-start;}
const checks=[];const ok=s=>{checks.push(s);console.log('OK '+s);};
// 入口で自動で始まった案内は、地図や戦いへ移ると終わり、「後で」の印をその番号の記録へ書く。書き終わる前に控えを取ると、切り替えの前の書き込みを切り替えのせいと取り違える(2027-01-01)
const guideDone=p=>p.waitForFunction(()=>{if(BQ_PRACTICE.flow||!beatQuestTutorialCache)return false;const n=JSON.parse(localStorage.getItem(BEAT_QUEST_SLOT_PICK)).n,v=JSON.parse(localStorage.getItem(beatQuestSlotKey(BEAT_QUEST_TUTORIAL_KEY,n))||'{}');return beatQuestTutorialCache.seen.every(id=>(v.seen||[]).includes(id));},null,{timeout:8000});
async function stages(){const ctx=await context();try{const h=await open(ctx), map=h.locator('[data-rhythm-hub-story]');
 // ボタンやApp同じ入口で、Reactが実際に描いた物を出してから切り替える。残りの時間差の検査は下で行う。
 await h.locator('[data-beat-quest-howto-open]').first().click();await h.waitForSelector('[data-beat-quest-howto]');
 let old=await snapshot(h);await go(h,3);same(old,await snapshot(h));assert.equal(await h.locator('[data-beat-quest-howto]').count(),0);await readState(h,3);ok('案内を開いた途中で切替。古い窓が次の隊に残らない');
 await h.evaluate(()=>window.mhBeatQuestPlayStory('bq_ch1_ep1_prologue'));await h.waitForSelector('[data-event-story="bq_ch1_ep1_prologue"]');
 old=await snapshot(h);await go(h,2);same(old,await snapshot(h));assert.equal(await h.locator('[data-event-story]').count(),0);await readState(h,2);ok('物語を読んでいる間に切替。旧台詞と回想既読を持ち越さない');
 await map.click();await h.waitForFunction(()=>BEAT_QUEST_STORE.get().battle?.over==='win'&&BEAT_QUEST_STORE.get().battle?.run?.drop?.includes('plain_charm'));
 await h.waitForSelector('[data-beat-quest-run-result=win] [data-beat-quest-result-drop]');await guideDone(h);old=await snapshot(h);await go(h,1);same(old,await snapshot(h));await readState(h,1);assert.equal(await h.locator('[data-beat-quest-battle]').count(),0);ok('戦利品を選ぶ直前のデータ2から切替。隊・品物・報酬は増減しない');
 await map.click();await h.locator('[data-beat-quest-items-open]').click();await h.waitForSelector('[data-beat-quest-items]');
 await guideDone(h);old=await snapshot(h);await go(h,3);same(old,await snapshot(h));assert.equal(await h.locator('[data-beat-quest-items]').count(),0);await readState(h,3);await go(h,1);await readState(h,1);ok('隊の道具を選ぶ窓を開いた途中で切替。窓が残らず、お守りは選んだ隊の物に替わる');
 await map.click();assert(await h.evaluate(async()=>{const s=BEAT_QUEST_STORE.get(),party=beatQuestFieldParty(s.party,s.starter);
 const b=beatQuestTurnStart({party,boss:beatQuestStoryBossOf(2),tier:1,equip:beatQuestEquipOf(s,true),progression:true,ch:1});return await BEAT_QUEST_STORE.update(()=>({battle:b}));}));
 await h.waitForSelector('[data-beat-quest-battle]');assert(await h.evaluate(()=>!BEAT_QUEST_STORE.get().battle.over&&BEAT_QUEST_STORE.get().battle.foe.hp>0));
 await guideDone(h);old=await snapshot(h);await go(h,2);same(old,await snapshot(h));assert.equal(await h.locator('[data-beat-quest-battle]').count(),0);await readState(h,2);ok('戦いの途中から切替。古い敵・手番が残らず、他の隊の戦利品再開記録はそのまま');
 // 見せ場・無限回廊・ビートアタックの、画面の外に置いた印と、出ている途中の場面(2027-01-01)
 await h.evaluate(()=>{BEAT_QUEST_CUT.met.add('Tiger');BEAT_QUEST_CEL_RECORD_SEEN.id='652';BEAT_QUEST_MUGEN_AT.v=true;BEAT_QUEST_MUGEN_DOWN.key='old';BEAT_QUEST_ATTACK_AT.v=true;BEAT_QUEST_ATTACK_LAST.v={run:{seed:1}};BEAT_QUEST_ATTACK_DIFF.v='EASY';
  Object.assign(BEAT_QUEST_MUGEN_RANK,{week:'old',at:1,place:9});Object.assign(BEAT_QUEST_ATTACK_RANK,{week:'old',at:1,place:9});void beatQuestCelItem({tier:'L',art:null,name:'前のデータの品'});});
 await h.waitForSelector('[data-beat-quest-cel-item]');await guideDone(h);old=await snapshot(h);await go(h,3);same(old,await snapshot(h));await readState(h,3);
 assert.deepEqual(await h.evaluate(()=>[document.querySelectorAll('.bqcl').length,BEAT_QUEST_CEL_LIVE.size,BEAT_QUEST_CUT.met.size,BEAT_QUEST_CEL_RECORD_SEEN.id,BEAT_QUEST_MUGEN_AT.v,BEAT_QUEST_MUGEN_DOWN.key,BEAT_QUEST_ATTACK_AT.v,BEAT_QUEST_ATTACK_LAST.v,BEAT_QUEST_ATTACK_DIFF.v,BEAT_QUEST_MUGEN_RANK.place,BEAT_QUEST_ATTACK_RANK.place]),[0,0,0,'',false,'',false,null,'',0,0]);ok('伝説の品の見せ場の途中で切替。前のデータの場面・無限回廊・ビートアタックの印が残らない');
 }finally{await ctx.close();}}
try{
 if(process.env.BQ_SLOT_PERF_ONLY==='1'){await performanceCheck();return;}
 if(process.env.BQ_SLOT_FAULTS_ONLY==='1'){await faults();return;}
 if(process.env.BQ_SLOT_STAGES_ONLY==='1'){await stages();return;}
 const c=await context(), p=await open(c);await readState(p,1);
 let saved=await snapshot(p),before=await p.evaluate(()=>slotAudit.doc);
 // 通常のボタンから入る。以降の時間差の試験では同じ保存窓口だけを直接呼ぶ。
 await p.locator('[data-beat-quest-slot-open="hub"]').click();await p.locator('[data-beat-quest-slot="2"]').click();await p.waitForFunction(()=>slotAudit.events.some(e=>e.n===2&&e.kind==='enter'));
 assert.equal(await p.evaluate(()=>slotAudit.doc),await before);await readState(p,2);same(saved,await snapshot(p));
 for(const n of [3,1]){await go(p,n);await readState(p,n);same(saved,await snapshot(p));}ok('実画面の「データを管理」から1→2→3→1。全キー・隊・Lv・専用武器枠・共有品・能力・案内・戦いと戦利品の再開記録');
 // 読む途中のPromiseだけを保留する。古いストレージの返事が、1→2→1後の同番号の印を汚してはならない。
 await p.evaluate(()=>{beatQuestTutorialCache=null;const prev=window.storage;let unlock;const gate=new Promise(r=>{unlock=r;});
   window.storage={get:async k=>{if(k===beatQuestSlotKey(BEAT_QUEST_TUTORIAL_KEY)){slotAudit.waiting=true;await gate;return {value:JSON.stringify({v:1,seen:['late-old-read']})};}return {value:localStorage.getItem(k)};}};
   const started=beatQuestTutorialMark('late-old-mark');if(prev===undefined)delete window.storage;else window.storage=prev;slotAudit.release=async()=>{unlock();await started;};});
 await p.waitForFunction(()=>slotAudit.waiting===true);await go(p,2);await go(p,1);await p.evaluate(()=>slotAudit.release());await readState(p,1);
 for(const k of [at(1,'tutorial_v2'),at(2,'tutorial_v2')])assert(!/late-old/.test((await snapshot(p))[k]));same(saved,await snapshot(p));ok('案内の読込を一時停止、1→2→1の後に古い返事を返しても印は増えない');
 // 実際の保存列を、既存の鍵の前に並べて止める。完了前に番号を書き換えないこと。
 await p.evaluate(async()=>{const entered=new Promise(done=>{void navigator.locks.request('beat-quest-save',async()=>{const wait=new Promise(r=>slotAudit.free=r);done();await wait;});});await entered;
   slotAudit.saving=BEAT_QUEST_STORE.update(s=>({...{party:{...s.party,members:s.party.members.map((m,i)=>i?m:{...m,exp:m.exp+11})}}}));slotAudit.switching=beatQuestSlotChoose(2);
 }); await p.waitForTimeout(200);assert.equal(JSON.parse((await snapshot(p))[pick]).n,1);
 await p.evaluate(async()=>{slotAudit.free();if(!await slotAudit.saving)throw Error('元の隊が保存できない');await slotAudit.switching;});await readState(p,2);
 const afterWrite=await snapshot(p);assert.equal(JSON.parse(afterWrite[at(1,'party_v2')]).members[0].exp,1111);same(saved,afterWrite,[pick,at(1,'party_v2'),at(1,'played_v1'),at(1,'tx_v2')]);
 assert.equal(JSON.parse(afterWrite[at(1,'tx_v2')]||'null'),null);saved=afterWrite;ok('保存中は待ち、元の番号だけに書いた後で切り替わる');
 const e0=await p.evaluate(()=>slotAudit.events.length);await p.evaluate(async()=>{await Promise.all([beatQuestSlotChoose(3),beatQuestSlotChoose(1)]);});assert.equal(await p.evaluate(()=>slotAudit.events.length),e0+1);
 assert.equal(JSON.parse((await snapshot(p))[pick]).n,3);same(saved,await snapshot(p));ok('違う番号の素早い2回押しは最初の1回だけ');
 await go(p,1);const other=await open(c,false);const oDoc=await other.evaluate(()=>slotAudit.doc);const delBefore=await snapshot(p);
 await go(p,3,true);await other.waitForFunction(()=>slotAudit.stale>0);assert.equal(await other.evaluate(()=>slotAudit.doc),oDoc);
 const afterDel=await snapshot(p);const erased=await p.evaluate(()=>Object.fromEntries([...BEAT_QUEST_SLOT_PRIVATE].map(k=>[beatQuestSlotKey(k,3),k===BEAT_QUEST_SLOT_REPLAYS?{reset:true,seen:[]}:k===BEAT_QUEST_STORY_EQUIP_KEY?{v:1,importedFrom:'bag_loadout_v2',members:{}}:null])));same(delBefore,afterDel,[pick,...Object.keys(erased)]);for(const [k,v] of Object.entries(erased))assert.deepEqual(JSON.parse(afterDel[k]),v,'消去後の値 '+k);
 assert.equal(JSON.parse(afterDel[pick]).n,1);assert.equal(JSON.parse(afterDel[at(3,'party_v2')]),null);
 assert.equal(await other.evaluate(()=>beatQuestSlotWrite(BEAT_QUEST_PARTY_KEY,{members:[]})),false);same(afterDel,await snapshot(p),[]);await c.close();ok('双方データ1で、非選択の3を消した後、同じ番号でも別窓は失効。1・2・共有は保存の文字が同じ');
 async function performanceCheck(){const t=await context(),a=await open(t);await a.waitForSelector('[data-beat-quest-slot-open="hub"]');await a.evaluate(()=>{const week=beatQuestWeekKey();localStorage.setItem(BEAT_QUEST_RANK_KEY,JSON.stringify({week,bossId:beatQuestTurnWeeklyBoss(week).id,best:345,sent:0,party:['Mocchi']}));});await a.locator('[data-beat-quest-slot-open="hub"]').click();await a.locator('[data-beat-quest-slot="2"]').click();await a.waitForFunction(()=>slotAudit.events.some(e=>e.n===2));await go(a,1);// 実際に音がONでホーム曲が流れている状態を先に作る（自動再生を止めたままの「重複0」は合格にしない）。
 await a.evaluate(async()=>{await Audio_.setEnabled(true);await Audio_.playBGM(BEAT_QUEST_BGM.home);});await a.waitForFunction(()=>Audio_.soundingBgmKey()===BEAT_QUEST_BGM.home&&slotAudit.loops.size===1);
 const warm=await snapshot(a),times=[],dom=[],playing=[];
 for(let i=0;i<20;i++){const n=i%2===0?2:1;times.push(await go(a,n));await readState(a,n);same(warm,await snapshot(a));const metrics=await a.evaluate(()=>({sounds:[...slotAudit.sounds].filter(x=>x.loop&&!x.paused&&!x.ended).map(x=>x.currentSrc),nodes:document.getElementsByTagName('*').length,loops:slotAudit.loops.size}));playing.push(metrics.sounds.length+metrics.loops);assert(metrics.sounds.length+metrics.loops<=1,'切替後もループ音が二重: '+metrics.sounds.join(','));dom.push(metrics.nodes);}
 const med=arr=>[...arr].sort((x,y)=>x-y)[Math.floor(arr.length/2)];assert(med(times.slice(-5))<Math.max(2400,2.5*med(times.slice(0,5))),'後半の切替が重い');
 const audioStarts=await a.evaluate(()=>slotAudit.loopStarts+[...slotAudit.sounds].filter(x=>x.loop).length);assert(audioStarts>0,'実際のループ音の開始が一度もない');assert(dom.at(-1)<=Math.max(...dom.slice(0,4))+180,'画面要素が増え続けた');assert.deepEqual(rank,[]);assert.equal(await a.evaluate(()=>BEAT_QUEST_STORE.get().rank?.best),345);assert.equal(await a.evaluate(()=>BEAT_QUEST_STORE.get().rank?.sent),0);ok('20回連続：実測 '+Math.min(...times)+'〜'+Math.max(...times)+' ms、実際のループ開始'+audioStarts+'回、同時最大'+Math.max(...playing)+'音・送信なし');
 await t.close();}await performanceCheck();
 async function faults(){for(const mode of ['read','write','timeout']){
   const fx=await context(),f=await open(fx);await f.waitForSelector('[data-beat-quest-slot-open="hub"]');const start=await snapshot(f),doc=await f.evaluate(()=>slotAudit.doc);
   const started=Date.now();await f.evaluate(mode=>{const raw=Storage.prototype.getItem,write=Storage.prototype.setItem;
     if(mode==='write')Storage.prototype.setItem=function(k,v){if(this===localStorage&&k===BEAT_QUEST_SLOT_PICK)throw Error('検査: 保存できない');return write.call(this,k,v);};
     if(mode==='read')Storage.prototype.getItem=function(k){if(this===localStorage&&k===beatQuestSlotKey(BEAT_QUEST_PARTY_KEY,2)&&JSON.parse(raw.call(localStorage,BEAT_QUEST_SLOT_PICK)).n===2)throw Error('検査: 読めない');return raw.call(this,k);};
     if(mode==='timeout'){void BEAT_QUEST_RESUME.join(()=>new Promise(()=>{}));}
     void beatQuestSlotChoose(2);},mode);
   await f.waitForFunction(old=>window.slotAudit&&slotAudit.doc!==old,doc,{timeout:16000});if(mode==='timeout')assert(Date.now()-started>=9700,'10秒前に時間切れ');const post=await snapshot(f);assert.equal(JSON.parse(post[pick]).n,mode==='read'?2:1);same(start,post);await fx.close();ok(mode+'：異常時だけ再読込。選択確定の前後を区別、記録を上書きしない');
 }
 }await faults();await stages();console.log('合格 '+checks.length+'項目');}finally{await browser.close();host.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

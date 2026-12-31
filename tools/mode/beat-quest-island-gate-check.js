#!/usr/bin/env node
// 組み立てた本体のデバッグ「試す」を独立した枠に出し、押してから実際に再読込。
// 登録前は --port-only。外部通信・Service Worker なし。確認用の記録は新しいブラウザだけに入れる。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '../../monster-hero'), seeds = require('../boot/quiet-boot-seed');
const browser = require('playwright')[process.env.BQ_BROWSER || 'chromium'], dir=process.env.SHOT_DIR;
const portOnly=process.argv.includes('--port-only');
const code=fs.readFileSync(path.join(__dirname,'beat-quest-playthrough.js'),'utf8');
const init=code.slice(code.indexOf('const INIT = () => {'),code.indexOf('const AUDIO_HOOK ='));
async function run(){
  const b=await browser.launch({executablePath: process.env.BQ_EXECUTABLE || require('./beat-quest-port-browser').chrome, headless:true});
  try {
    if(dir)fs.mkdirSync(dir,{recursive:true});
    const p=await b.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},serviceWorkers:'block'});
    p.setDefaultTimeout(10000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(/supabase\.co|functions\/v1|rest\/v1/.test(u.href)) return route.fulfill({contentType:'application/json',body:'[]'});
      if(u.hostname!=='127.0.0.1' || !u.pathname.startsWith('/monster-hero/'))return route.abort();
      const file=path.resolve(root,decodeURIComponent(u.pathname.slice('/monster-hero/'.length)));
      return (file.startsWith(root+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()) ?
        route.fulfill({path:file}).catch(()=>{}) : route.fulfill({status:404,body:''});
    });
    for(const seed of [seeds.eventStorySeed(),seeds.updateNoticeSeed(),seeds.loginBonusDoneSeed(),seeds.oneTimeNoticeSeed()]) await p.addInitScript(seed);
    await p.addInitScript({content:'(()=>{ window.__mhPtRelease=true; '+init+' INIT(); })();'});
    const save={
      mh_beat_quest_story_v2:{v:1,started:Array.from({length:30},(_,i)=>i+1),cleared:Array.from({length:30},(_,i)=>i+1)},
      mh_beat_quest_weapons_v3:{v:3,items:[{uid:'trial-spear',uniq:'island_spear',form:'spear',rarity:'L',tier:4,plus:0,dup:0}]},
    };
    const show = async()=>{
      await p.waitForFunction(()=>typeof DebugTrialsPanel==='function' && typeof beatQuestLastChapter==='function',null,{timeout:45000});
      await p.evaluate(()=>{
        const panel=document.createElement('div');
        panel.setAttribute('id','test-panel');
        panel.style.cssText='position:fixed;inset:0;z-index:2147483646;background:#171922;overflow:auto;color:#fff;padding:12px';
        document.body.appendChild(panel);
        ReactDOM.render(React.createElement(DebugTrialsPanel),panel);
      });
      await p.locator('#test-panel [data-debug-trials]').waitFor();
    };
    const button='[data-debug-trial="beat_quest_preview"]';
    const touch=async s=>{
      const el=p.locator('#test-panel '+s);
      await el.scrollIntoViewIfNeeded();
      await el.tap();
    };
    const read=()=>p.evaluate(()=>[BEAT_QUEST_RELEASE,BEAT_QUEST_TRIAL_LAST_CHAPTER,beatQuestOpen(),beatQuestLastChapter(),
      beatQuestStoryChapterList().map(c=>c.chapter),beatQuestTrialForm(),BEAT_QUEST_UQ_ON]);
    const expect=async (preview,last)=>assert.deepEqual(await read(),[false,1,preview,last,Array.from({length:last},(_,i)=>i+1),last===1,false]);
    await p.goto('http://127.0.0.1/monster-hero/index.html',{waitUntil:'domcontentloaded',timeout:60000});
    await show();
    await p.evaluate(values=>{for(const [k,v] of Object.entries(values))localStorage.setItem(k,JSON.stringify(v));},save);
    await expect(false,1);
    const keys=()=>p.evaluate(()=>Object.keys(localStorage).filter(k=>/^mh_beat_quest_/.test(k)).sort());
    const before=await keys();
    const toggle=v=>touch(button+' [data-debug-trial-set="'+v+'"]');
    await toggle('on');await expect(true,1);
    const port='[data-beat-quest-port-try]',island='[data-beat-quest-island-try]';
    await touch(port);await expect(true,2);
    if(!portOnly) {
      await touch(island);await expect(true,3);
      if(dir)await p.locator('#test-panel '+button).screenshot({path:path.join(dir,'try.png')});
      await touch(port);await expect(true,1);await touch(port);await expect(true,2);
      await touch(island);await expect(true,3);
    }
    await toggle('off');await expect(false,1);
    assert.deepEqual(await keys(),before);
    await toggle('on');await expect(true,1);await touch(port);
    if(!portOnly)await touch(island);
    await expect(true,portOnly?2:3);
    await p.reload({waitUntil:'domcontentloaded',timeout:60000});await show();await expect(true,1);
    await touch(port); await expect(true,2);
    if(!portOnly){await touch(island);await expect(true,3);}
    const restored=await p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k))])),Object.keys(save));
    assert.deepEqual(restored,save);
    await toggle('off');await expect(false,1);
    assert.deepEqual(await keys(),before);
    assert.deepEqual(errors,[]);
    console.log('OK 試す・港'+(portOnly?'':'・島')+'の入切、再読込、物語と武器を保持。追加キーなし、公開の印は切');
  } finally { await b.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});

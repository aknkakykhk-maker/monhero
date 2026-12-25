#!/usr/bin/env node
// 図鑑の攻撃アクション(モンヒロサクセス)の止め絵を撮る(2026-12-25 r1223-799)。CI では回さない
//   node tools/monster/dex-tech-shoot.js <出す先> <名札> [場面,…]
//   SCENES='[["390",390,844,"KenshiMocchi",{"foe":"Ark","dist":3,"pick":1,"choose":"Zan","play":0,"at":[500,950]}]]' DPR=1
//     foe … 保存してある相手 / dist … 間合い0〜3 / pick … 選ぶ窓を撮る / choose … 窓で選ぶ子 / venue … 保存してある会場 / venuePick … 窓で選ぶ会場 / play … 何番目の技を出すか / at … 押してから何ミリ秒で撮るか
'use strict';const fs=require('fs'),path=require('path'),ROOT=path.resolve(__dirname,'../..'),lib=require(ROOT+'/tools/battle/lib/tactics-battle-page');
const [out,tag,only='']=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
const S=JSON.parse(process.env.SCENES||'null')||[['390',390,844,'KenshiMocchi'],['440',440,956,'KenshiMocchi'],['320',320,568,'KenshiMocchi'],['横844',844,390,'KenshiMocchi'],['横568',568,320,'KenshiMocchi']];
(async()=>{const P=9100+process.pid%800;await lib.serve(ROOT,P);const br=await lib.loadPlaywright().chromium.launch({executablePath:'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
await Promise.all(S.filter(s=>!only||only.split(',').includes(s[0])).map(async([nm,w,h,sp,o={}])=>{
 const pg=await(await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:Number(process.env.DPR)||2,hasTouch:true,isMobile:true})).newPage();pg.on('pageerror',e=>console.log(nm,'ERR',e.message.slice(0,200)));pg.on('console',m=>{if(/演出を止め/.test(m.text()))console.log(nm,m.text())});
 await pg.route(/supabase\.co|cdnjs|googleapis/,r=>r.abort());
 if(o.venue)await pg.addInitScript(f=>{localStorage.setItem('mh_dex_tech_venue_v1',JSON.stringify(f))},o.venue);
 if(o.foe)await pg.addInitScript(f=>{localStorage.setItem('mh_dex_tech_foe_v1',JSON.stringify(f))},o.foe);
 await pg.goto(`http://localhost:${P}/monster-hero/index.html`,{waitUntil:'domcontentloaded'});
 await pg.waitForFunction(()=>typeof DexMonsucTechs==='function'&&typeof ALL_PLAYER_MONSTERS==='object',null,{timeout:90000});
 await pg.evaluate(([sp,ids])=>{window.__MSX_BOUT_KEEP=true;document.querySelector('#root').style.display='none';const h=document.createElement('div');h.id='walk';h.style.cssText='position:fixed;inset:0;z-index:50;background:#0b1020';document.body.append(h);window.__rt=ReactDOM.createRoot(h);
  const all=ids||dexMonsterList().map(m=>m.id);ReactDOM.flushSync(()=>window.__rt.render(React.createElement(MonsterAttackPreviewScreen,{dexMonsterId:sp,dexAttackPreview:null,unlockedMonsterIds:all,masuMons:[],dexColorKey:null,onMissing(){},onBackToDetail(){},onStopPreview(){},onPlayPreview(){}})));
  [...document.querySelectorAll('#walk .dxm-seg button')].find(b=>b.textContent.includes('サクセス')).click();},[sp,o.ids||null]);
 await pg.waitForSelector('#walk [data-dex-monsuc-tech]');await pg.waitForSelector('[data-dex-monsuc-stage=live]',{timeout:30000}).catch(()=>console.log(nm,'舞台が出ない'));
 await pg.waitForTimeout(700);
 const shot=x=>pg.screenshot({path:path.join(out,`${tag}-${nm}${x}.png`)});
 if(o.dist!=null){await pg.click(`[data-dex-monsuc-dist="${o.dist}"]`);await pg.waitForTimeout(2600);}
 if(!o.noStill)await shot('');
 if(o.pick){await pg.click('[data-dex-foe-open]');await pg.waitForTimeout(500);await shot('-窓');const tb=await pg.$('[data-dex-set-tab=venue]');if(tb){await tb.click();await pg.waitForTimeout(600);await shot('-窓会場');if(o.venuePick){await pg.click(`[data-dex-venue="${o.venuePick}"]`);await pg.waitForTimeout(2500);await shot('-会場を替えた後');}else await pg.click('[data-dex-set-tab=foe]');}if(o.choose){await pg.click(`[data-dex-foe="${o.choose}"]`);await pg.waitForTimeout(2500);await shot('-替えた後');}}
 if(o.play!=null){const b=pg.locator('#walk [data-dex-monsuc-tech]').nth(o.play);await b.click();for(const t of (o.at||[500,900,1300])){const now=Date.now();await pg.waitForTimeout(t-(o._l||0));o._l=t;await shot(`-技${t}`);}}
 await pg.context().close();}));await br.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});

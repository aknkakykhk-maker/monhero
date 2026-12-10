// ビートダンジョンの止め絵を撮る(見本の mock.html を、縦 320×568 と横 844×390 で)。
//   node docs/progress/beat-dungeon-2026-12-10/mock/shoot.js
const path=require('path');const {chromium}=require('playwright');
const dir=path.resolve(__dirname,'..');const url='file://'+path.join(__dirname,'mock.html');
const screens=(process.env.SCREENS||'mode,entry,map,pick,play,result,down').split(',');
const NO=process.env.SCREENS?8:1;
const sizes={s320:{width:320,height:568},yoko:{width:844,height:390}};
(async()=>{const b=await chromium.launch();
  for(const [k,v] of Object.entries(sizes)){const p=await b.newPage({viewport:v,deviceScaleFactor:2});
    for(const s of screens){await p.goto(url+'#'+s);await p.reload();await p.waitForTimeout(250);
      await p.screenshot({path:path.join(dir,`${screens.indexOf(s)+NO}-${s}-${k}.png`)});}
    await p.close();}
  await b.close();})();

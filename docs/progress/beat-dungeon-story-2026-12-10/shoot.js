// 止め絵を撮る: node docs/progress/beat-dungeon-story-2026-12-10/shoot.js
const path=require('path');const {chromium}=require('playwright');
const url='file://'+path.join(__dirname,'mock.html');
const screens=['title','first','boss','endless'];
const sizes={s320:{width:320,height:568},yoko:{width:844,height:390}};
(async()=>{const b=await chromium.launch();
 for(const [k,v] of Object.entries(sizes)){const p=await b.newPage({viewport:v,deviceScaleFactor:1});
  for(const s of screens){await p.goto(url+'#'+s);await p.reload();await p.waitForTimeout(300);
   await p.screenshot({path:path.join(__dirname,`${screens.indexOf(s)+1}-${s}-${k}.png`)});}
  await p.close();}
 await b.close();})();

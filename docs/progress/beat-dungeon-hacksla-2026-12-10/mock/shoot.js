// ダンジョンの新しい遊び(r1210-101)の止め絵を撮る。縦 320×568 と横 844×390
//   node docs/progress/beat-dungeon-hacksla-2026-12-10/mock/shoot.js
const path=require('path');const {chromium}=require(require.resolve('playwright',{paths:[path.resolve(__dirname,'../../../../tools'),process.cwd()]}));
const sharp=require(require.resolve('sharp',{paths:[path.resolve(__dirname,'../../../../tools')]}));
const dir=path.resolve(__dirname,'..');const url='file://'+path.join(__dirname,'mock.html');
const screens=['fork','loot','equip'];
const sizes={s320:{width:320,height:568},yoko:{width:844,height:390}};
(async()=>{const b=await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium')?{executablePath:'/opt/pw-browsers/chromium'}:{});
  for(const [k,v] of Object.entries(sizes)){const p=await b.newPage({viewport:v,deviceScaleFactor:2});
    for(const [i,s] of screens.entries()){await p.goto(url+'#'+s);await p.reload();await p.waitForTimeout(300);
      const png=await p.screenshot();await sharp(png).webp({quality:82}).toFile(path.join(dir,`${i+1}-${s}-${k}.webp`));}
    await p.close();}
  await b.close();})();

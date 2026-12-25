// 3枚を1枚に並べる: node awase.js <出力>
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1220,height:900},deviceScaleFactor:1.6});
const im=(n)=>`data:image/jpeg;base64,${fs.readFileSync(path.join(__dirname,n+'-390.jpg')).toString('base64')}`;
await p.setContent(`<style>body{margin:0;background:#20242c;color:#fff;font:700 17px sans-serif}main{display:flex;gap:15px;padding:10px;width:1200px}figure{margin:0;width:390px}figcaption{height:30px;white-space:nowrap}img{width:390px;display:block}</style><main><figure><figcaption>今</figcaption><img src="${im('ima')}"></figure><figure><figcaption style="color:#ffd96a">案</figcaption><img src="${im('an')}"></figure><figure><figcaption><span style="color:#7cc7ff">青=その人のページ</span>　<span style="color:#ffd96a">黄=その遊びへ</span></figcaption><img src="${im('oseru')}"></figure></main>`);
await p.locator('main').screenshot({path:process.argv[2],type:'jpeg',quality:84});await b.close();})();

// 見本と、その見本が使う画像だけを手元のブラウザに渡す。追加パッケージ不要。
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const root = path.resolve(__dirname, '../../../..');
const sceneDir = path.relative(root, __dirname).split(path.sep).join('/');
const mime = {'.html':'text/html', '.css':'text/css', '.js':'text/javascript',
  '.webp':'image/webp', '.jpg':'image/jpeg', '.png':'image/png'};
const pages = new Set(['29.html','30.html','scene.js','scene.css'].map(f=>'/'+sceneDir+'/'+f));
const assets = '/monster-hero/images/';
const source = file => fs.readFileSync(path.join(__dirname,file),'utf8');
for (const m of source('scene.js').matchAll(/'([\w./-]+\.(?:webp|jpg|png))'/g)) pages.add(assets+m[1]);
for (const m of source('scene.css').matchAll(/monster-hero\/images\/([\w./-]+)\)/g)) pages.add(assets+m[1]);
const serve = require('node:http').createServer((req, res) => {
  const pathname = req.url.split('?')[0];
  if (pathname==='/') {
    res.writeHead(302, {'Location':'/'+sceneDir+'/29.html'});
    return res.end();
  }
  const type = mime[path.extname(pathname).toLowerCase()];
  if (type && pages.has(pathname)) {
    const file = path.join(root,pathname);
    if (fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, {'Content-Type':type});
      return fs.createReadStream(file).pipe(res);
    }
  }
  res.writeHead(404).end();
});
module.exports = {serve,sceneDir};
if (require.main===module) {
  serve.listen(0,'127.0.0.1',()=>{
    const url='http://127.0.0.1:'+serve.address().port+'/'+sceneDir+'/';
    console.log('第29話　'+url+'29.html\n第30話　'+url+'30.html\n終了　Ctrl+C');
  });
}

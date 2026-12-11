// あつ～る：src/ の部品から ../index.html を作り直す（ビルドツールなし・node だけ）
// 使い方: node monster-hero/atsutool/src/build.js
const fs = require('fs'), path = require('path');
const here = __dirname, out = path.join(here, '..', 'index.html');
const read = f => fs.readFileSync(path.join(here, f), 'utf8');
let html = read('template.html')
  .replace('__DATA__', read('data.json').trim())
  .replace('__ICONS__', read('icons.json').trim())
  .replace('__PROTO__', read('proto.json').trim())
  .replace('__SEED__', 'null'); // 個人の手持ちデータは公開版に入れない
// 保存キーはゲーム本体(mh_*)とぶつからない専用名
html = html.split("localStorage.getItem('plan2')").join("localStorage.getItem('lmf_aisho_v1')")
           .split("localStorage.setItem('plan2'").join("localStorage.setItem('lmf_aisho_v1'");
const head = '<!doctype html>\n<html lang="ja">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#0f5c32">\n<style>*,*::before,*::after{box-sizing:border-box}html{-webkit-text-size-adjust:100%}</style>\n</head>\n<body>\n';
fs.writeFileSync(out, head + html + '\n</body>\n</html>\n');
console.log('wrote', path.relative(process.cwd(), out), fs.statSync(out).size, 'bytes');

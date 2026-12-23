'use strict';
// 公開の PR で、release-entries.js の項目を monster-hero/data/changelog.js の先頭へ貼る。日時は「今」に合わせて付け直す(並びと間隔はそのまま)。
// 使い方(公開の枝のルートで): node docs/progress/big-update-release/paste.js [--monsuc] [--root <ルート>] [--at "2026-12-24 12:30"]
//   --monsuc … モンヒロサクセスの試合の技も出す形(「SINGULARITY」のすぐ下に入れる。大きい3件は変わらず、モンヒロサクセスの行の一番上に出る)
// もう1度打つと、前に貼った分を今の文と時刻で置き換える(貼る場所を ▼▲ の行ではさむ)。
const fs=require('fs'),path=require('path');const arg=n=>{const i=process.argv.indexOf(n);return i<0?null:process.argv[i+1];};
const root=path.resolve(arg('--root')||process.cwd()),src=fs.readFileSync(path.join(__dirname,'release-entries.js'),'utf8');
const cut=n=>{const h=`const ${n} = [\n`,a=src.indexOf(h)+h.length,b=src.indexOf('\n];',a);if(a<h.length||b<0)throw Error(n+' が見つからない');return src.slice(a,b)+'\n';};
let body=cut('READY');
if(process.argv.includes('--monsuc')){const at=body.indexOf('\n  },\n',body.indexOf("title:'新しい難易度「SINGULARITY」'"))+6;body=body.slice(0,at)+cut('WAITING')+body.slice(at);}
const jst=s=>Date.parse(s.replace(' ','T')+':00+09:00'),fmt=t=>new Date(t+9*36e5).toISOString().slice(0,16).replace('T',' ');
const base=jst(body.match(/date: "([^"]+)"/)[1]),now=arg('--at')?jst(arg('--at')):Date.now();
body=body.replace(/date: "([^"]+)"/g,(_,d)=>`date: "${fmt(now-(base-jst(d)))}"`);
const f=path.join(root,'monster-hero/data/changelog.js');let c=fs.readFileSync(f,'utf8');const A='  // ▼ 大型アップデート(2026-12-24)\n',Z='  // ▲ 大型アップデート(2026-12-24)\n',H='const CHANGELOG = [\n';
if(c.includes(A))c=c.slice(0,c.indexOf(A))+c.slice(c.indexOf(Z)+Z.length);
if(!c.includes(H))throw Error('CHANGELOG の先頭が見つからない');
// 「ボタンや育成の音が、新しくなりました」(同じ日に出る)は、公開の時刻に直して、貼った項目のすぐ下へ移す(ミハリくん7 12/23)
const oldest=Math.min(...[...body.matchAll(/date: "([^"]+)"/g)].map(m=>jst(m[1])));let sound='なし';
{const t=c.indexOf("title:'ボタンや育成の音が、新しくなりました'");if(t>=0){const a=c.lastIndexOf('\n  {\n',t)+1,b=c.indexOf('\n  },\n',t)+6;const e=c.slice(a,b).replace(/date: "[^"]+"/,`date: "${fmt(oldest-6e4)}"`);c=c.slice(0,a)+c.slice(b);c=c.replace(H,()=>H+e);sound=fmt(oldest-6e4);}}
fs.writeFileSync(f,c.replace(H,()=>H+A+body+Z));console.log(`${(body.match(/date: "/g)||[]).length}件を貼った(先頭 ${fmt(now)}・ボタンの音 ${sound})`);

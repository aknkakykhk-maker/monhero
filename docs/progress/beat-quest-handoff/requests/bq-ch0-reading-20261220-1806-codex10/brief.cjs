'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2]||'report';
fs.mkdirSync(dir,{recursive:true});
const widths=JSON.parse(fs.readFileSync('widths.json','utf8')),extras=widths.summary.map(x=>x.min).filter(w=>w!==320);
const read=(sub,w)=>JSON.parse(fs.readFileSync(sub+'/'+w+'/reader.json','utf8'));
const clean=t=>t.replace(/[\s\u200b\u2060]+/g,'');
const cases=[['start','通常',320],['end-pass','通常',320],['start','通常',390],['end-pass','通常',390],['start','通常',844],['end-pass','通常',844],['direct','直接',320],['end-direct','直接',320],['direct','直接',390],['end-direct','直接',390],...extras.map(w=>['end-direct','直接',w])];
const results=[],shots=[],initial=read('start',320),byLine=pages=>Array.from({length:65},(_,i)=>clean(pages.filter(p=>p.id===i+1).map(p=>p.talk?.text||'').join(''))),gold=byLine(initial.pages);
const md=['# 読んだページの記録','','番号はページ番号が本文の枠より下に出たページ数。「直接」はHOMEから物語の再生用関数を直接呼び、通常の経路で付く旅の紙の装飾がない状態を再現したものです。','',
'| 経路 | 大きさ | 版 | 台本の行数 | ページ | 番号の欠け | 番号が枠を超えた最大幅（縦px） | 本文の欠け・画像の失敗・エラー |',
'|---|---|---|---|---|---|---|---|'];
for(const [sub,route,w]of cases){
 const q=read(sub,w),v=sub.startsWith('end-')?'案':'現在',p=q.pages;
 const n=new Set(p.map(x=>x.id)).size;
 assert.equal(n,65);assert.deepEqual(byLine(p),gold);assert.deepEqual(q.issues,[]);assert.deepEqual(q.errors,[]);
 const max=Math.max(0,...p.map(x=>x.cut||0)),counts=widths.summary.find(t=>t.min<=w&&t.max>=w);
 if(counts)assert.equal(p.length,counts[v==='案'?'after':'before']);
 if(v==='案'){assert.equal(q.warnings.length,0);assert.ok(p.every(x=>x.over===0&&x.lines<=3));}
 const lines=p.map(x=>({row:x.id,page:x.page,number:x.number?.text,inkBottom:x.number?.ink[3],boxBottom:x.body[3],bodyScroll:x.over,lines:x.lines,dialogue:x.talk?.text}));
 results.push({sub,route,W:q.W,H:q.H,display:v,count:p.length,warnings:q.warnings,issues:q.issues,errors:q.errors,lines});
 md.push('| '+[route,q.W+'×'+q.H,v,n,p.length,q.warnings.length,max,0].join(' | ')+' |');
 const wanted=sub.includes('direct')?(w===320?[12,33,34,53]:w===390?[34]:w===349?[12]:[]):w===320?[34]:w===390?[53]:[65];
 for(const id of wanted){
  const photos=fs.readdirSync(sub+'/'+w).filter(name=>name.startsWith(id+'-')&&name.endsWith('.png')).sort();
  assert(photos.length,sub+' '+w+' '+id);
  const links=[];
  for(const name of photos){
    const newName=sub+'-'+w+'-'+name;fs.copyFileSync(sub+'/'+w+'/'+name,path.join(dir,newName));
    links.push('['+name.split('-')[1].split('.')[0]+'ページ](./'+newName+')');
  }
  shots.push('| '+[route,w,v,id,links.join(' ・ ')].join(' | ')+' |');
 }
}
md.push('','## 読み比べ','','| 経路 | 幅 | 版 | 台本の行 | 第0章の先頭から数えた画面 |','|---|---|---|---|---|',...shots,'','## 幅ごとの改ページ','','幅320～480で1pxずつ、実際の台詞と改ページ処理で照合しました。これは画面を開いた検査とは別です。','',
 '| 幅 | 現在のページ | 案のページ | 区切りが変わる行 |','|---|---|---|---|',
 ...widths.summary.map(q=>'| '+[q.min+'～'+q.max,q.before,q.after,q.delta.map(x=>x.line).join('・')||'なし'].join(' | ')+' |'),
 '','[画面ごとの記録](./geometry.json) ／ [改ページの全文](./widths.json) ／ [追試方法](./README.md)','');
fs.writeFileSync(path.join(dir,'geometry.json'),JSON.stringify(results,null,1)+'\n');
fs.writeFileSync(path.join(dir,'pages.md'),md.join('\n'));
for(const name of ['page.patch','read.cjs','widths.cjs','widths.json','brief.cjs'])fs.copyFileSync(name,path.join(dir,name));
console.log('OK',results.length,'runs',results.reduce((a,b)=>a+b.count,0),'pages');

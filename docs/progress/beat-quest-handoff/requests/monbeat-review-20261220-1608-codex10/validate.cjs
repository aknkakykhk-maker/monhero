const fs=require('fs'),path=require('path');
const parser=require('@babel/parser'),fixture=path.join(__dirname,'testsrc'),root=process.cwd(),parts='monster-hero/src/parts/',files=fs.readdirSync(path.join(fixture,parts));
const oldRead=fs.readFileSync.bind(fs);
for(const f of files){
  const s=oldRead(path.join(fixture,parts,f),'utf8');
  parser.parse(s,{sourceType:'script',plugins:['jsx'],allowReturnOutsideFunction:true});
  console.log('parse',f);
}
// 本体と結合ファイルは書き換えない。既存の静的検査に渡すメモリ上の文字列だけ対応する部品の文字に差し替える。
fs.readFileSync=(f,...rest)=>{
 const name=String(f);
 if(name.endsWith('/src/game-system.jsx')){
  let s=oldRead(path.join(root,'monster-hero/src/game-system.jsx'),'utf8');
  for(const f of files){
    const before=oldRead(path.join(root,parts,f),'utf8').trimEnd();
    if(!s.includes(before))throw Error('part absent '+f);
    s=s.replace(before,()=>oldRead(path.join(fixture,parts,f),'utf8').trimEnd());
  }
  return s;
 }
 if(name.startsWith(fixture+'/monster-hero/data/'))return oldRead(name.replace(fixture,root),...rest);
 return oldRead(f,...rest)
};
require(path.join(fixture,'tools/mode/rhythm-player-screen-debug-check.js'));

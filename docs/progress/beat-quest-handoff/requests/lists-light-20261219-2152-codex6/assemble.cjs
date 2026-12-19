// 検査用。引数は変更前と4案適用後のルート。配信用のファイルは書き込まない。
const path=require('node:path'), http=require('node:http');
const data={};
for(const [id,root] of [['base',process.argv[2]],['trial',process.argv[3]]]){
  const req=require('node:module').createRequire(path.resolve(root,'tools/harness.js'));
  const src=req('./harness').assembleParts();
  const output=req('@babel/core').transformSync(src,{
    presets:[[req.resolve('@babel/preset-react'),{runtime:'classic'}]],
    babelrc:false,configFile:false,compact:false,comments:false,
    generatorOpts:{jsescOption:{minimal:true}},sourceType:'script'
  });
  data['/'+id]=Buffer.from(output.code);
}
http.createServer((q,r)=>{
  r.setHeader('Content-Type','application/javascript');
  r.end(data[q.url]);
}).listen(8998,'127.0.0.1',()=>console.log('ready'));

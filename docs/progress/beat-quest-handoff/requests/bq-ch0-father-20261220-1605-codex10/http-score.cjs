// Admin policy allows loopback HTTP. Deliver this check's own two generated HTML samples, CSS and JS over loopback.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),Module=require('node:module');
const root=process.cwd(),f=path.join(root,'tools/ui/result-score-fit-check.js');
const fixtures={};
for(const [name,type] of [['tailwind.css','text/css'],['vendor/react.production.min.js','text/javascript'],['vendor/react-dom.production.min.js','text/javascript']])
 fixtures['/'+name]=[type,fs.readFileSync(path.join(root,'monster-hero',name))];
const srv=http.createServer((req,res)=>{
 const e=fixtures[req.url];
 if(!e){res.writeHead(404);res.end();return}
 res.writeHead(200,{'Content-Type':e[0]+';charset=utf-8','Cache-Control':'no-store'});res.end(e[1])
});
srv.listen(0,'127.0.0.1',()=>{
 const url='http://127.0.0.1:'+srv.address().port;
 let s=fs.readFileSync(f,'utf8').replaceAll('file://${root}/monster-hero/',url+'/');
 for(const [name,src,link] of [['html','html','frame'],['full','fullHtml','whole']]){
  s=s.replace('fs.writeFileSync('+name+'Path, '+src+');','global.__scoreHTTP["/'+link+'"]=["text/html",'+src+'];')
     .replace("'file://' + "+name+'Path',JSON.stringify(url+'/'+link));
 }
 if(s.includes('file://'))throw new Error('unexpected tests');
 global.__scoreHTTP=fixtures;
 const m=new Module(f);m.filename=f;m.paths=Module._nodeModulePaths(path.dirname(f));m._compile(s,f);
});

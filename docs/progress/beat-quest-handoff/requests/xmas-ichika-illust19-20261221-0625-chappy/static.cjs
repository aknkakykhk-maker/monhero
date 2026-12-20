'use strict';
// Read-only static sender for a full checkout of the pinned game. Localhost only.
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const root=path.resolve(process.argv[2]),port=Number(process.argv[4]);
const types={js:'text/javascript',html:'text/html',css:'text/css',webp:'image/webp',png:'image/png',jpg:'image/jpeg',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2'};
http.createServer(async(req,res)=>{try{const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname).replace(/^\/+/,''),dst=path.resolve(root,name);
 if(req.method!=='GET'||!name.startsWith('monster-hero/')||!dst.startsWith(root+path.sep))throw Error();
 const data=await fs.readFile(dst);res.writeHead(200,{'Content-Type':types[path.extname(dst).slice(1)]||'application/octet-stream'});res.end(data);
}catch{res.writeHead(404);res.end()}}).listen(port,'127.0.0.1',()=>console.log('ready'));

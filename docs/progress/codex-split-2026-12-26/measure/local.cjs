'use strict'
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const http = require('node:http')
const {chromium} = require('playwright')
const data = new Map()
const types = {html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',woff2:'font/woff2',mp3:'audio/mpeg',webp:'image/webp',jpg:'image/jpeg',png:'image/png',m4a:'audio/mp4',mp4:'video/mp4',ogg:'audio/ogg',webmanifest:'application/manifest+json'}
async function local(run) {
  const state = {root:process.cwd(),hits:[]}
  const server = http.createServer((req,res)=>{
    const url = new URL(req.url,'http://127.0.0.1')
    const name = decodeURIComponent(url.pathname).replace(/\/$/,'/index.html')
    state.hits.push(req.url)
    if (state.handle?.(name,res)) return
    const file = path.resolve(state.root,'.'+name)
    if(!file.startsWith(path.resolve(state.root,'monster-hero')+'/') || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
      state.missing.push(name)
      res.writeHead(404).end()
      return
    }
    const ext = file.split('.').pop()
    const headers = {'Content-Type':types[ext]||'application/octet-stream','Cache-Control':'public, max-age=600','Vary':'Accept-Encoding'}
    if (/^(html|js|css|json|svg|webmanifest)$/.test(ext) && /gzip/.test(req.headers['accept-encoding']||'')){
      headers['Content-Encoding']='gzip'
      if(!data.has(file)) data.set(file,zlib.gzipSync(fs.readFileSync(file)))
      const body=data.get(file)
      res.writeHead(200,{...headers,'Content-Length':body.length}).end(body)
    } else {
      const size=fs.statSync(file).size
      const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
      const start=match?Number(match[1]):0,end=match&&match[2]?Math.min(size-1,Number(match[2])):size-1
      if(start>end) return res.writeHead(416).end()
      if(match) headers['Content-Range']='bytes '+start+'-'+end+'/'+size
      res.writeHead(match?206:200,{...headers,'Accept-Ranges':'bytes','Content-Length':end-start+1})
      fs.createReadStream(file,{start,end}).pipe(res)
    }
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  state.url='http://127.0.0.1:'+server.address().port+'/monster-hero/'
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
  state.page=async(sw='block')=>{
    state.hits=[]; state.missing=[]
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1,locale:'ja-JP',timezoneId:'Asia/Tokyo',serviceWorkers:sw})
    page.on('pageerror',e=>console.error(e.message.slice(0,250)))
    return page
  }
  try{await run(state)}finally{await browser.close();server.close()}
}
module.exports=local

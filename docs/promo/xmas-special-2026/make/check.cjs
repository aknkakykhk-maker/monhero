// 収録物だけを検査する。ゲームの公開設定やチェック項目は変更しない。
'use strict'
const { execFileSync } = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const dir = path.resolve(__dirname,'..')
const root = path.resolve(dir,'../../..')
const run = (tool,args) => execFileSync(tool,args,{maxBuffer:48*1024*1024})
const probe = name => JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',name]))
const sha = data => crypto.createHash('sha256').update(data).digest('hex')
const ff = args => run('ffmpeg',['-nostdin','-v','error','-xerror','-threads','2',...args])
const dimensions = (v,w,h) => assert.deepEqual([v.width,v.height],[w,h])
const result = {posters:[],movies:[]}
for (const [name,w,h] of [['notice-wide.jpg',1000,500],['notice-square.jpg',880,880],['source/notice-wide.png',1774,887],['source/notice-square.png',1254,1254]]){
  const file=path.join(dir,name)
  dimensions(probe(file).streams[0],w,h)
  ff(['-i',file,'-f','null','-'])
  result.posters.push({name,w,h,sha256:sha(fs.readFileSync(file))})
}
const script=JSON.parse(fs.readFileSync(process.env.XMAS_SCRIPT||path.join(root,'monster-hero/data/xmas-special-2026.json'),'utf8'))
const lines=[[1,1,'雪道に点々と続く、小さな足跡。'],[2,90,'一歩。'],[2,92,'もう一歩。'],[2,95,'ころん。'],[2,305,'「あっ……お花が好きなんだぁ！」'],[5,252,'「プレゼント？」'],[5,356,'「えへへ、お揃いだね♪」'],[5,366,'「ずっとここにいていいんだよ？」']]
const layout=fs.readFileSync(path.join(__dirname,'render.cjs'),'utf8')
const subtitles=Array.from(layout.matchAll(/words\('([^']+)'/g),m=>m[1]).join('')
for(const [ep,row,line] of lines){
  assert.equal(script[ep-1][1][row][0],line,'第'+ep+'話 '+row+' 段落')
  assert.ok(subtitles.includes(line),'字幕にない台本の文 '+line)
}
result.quotes=lines.length
let streamHash
for (const music of [false,true]){
  const name='xmas-special-30s'+(music?'':'-silent')+'.mp4'
  const file=path.join(dir,name), b=fs.readFileSync(file)
  const {streams,format}=probe(file),v=streams[0]
  dimensions(v,1080,1920)
  assert.equal(streams.length,music?2:1)
  assert.equal(v.codec_name,'h264')
  assert.equal(v.pix_fmt,'yuv420p')
  assert.equal(v.r_frame_rate,'30/1')
  assert.equal(v.avg_frame_rate,'30/1')
  assert.equal(+v.nb_frames,900)
  assert.equal(+v.duration,30)
  assert.equal(+format.duration,30)
  assert.ok(b.indexOf('moov')>0 && b.indexOf('moov')<b.indexOf('mdat'))
  const h=sha(ff(['-i',file,'-map','0:v','-c:v','copy','-f','h264','-']))
  const info={name,bytes:b.length,sha256:sha(b),videoSHA256:h,frames:900,seconds:30}
  if(!music){
    streamHash=h
    const raw=ff(['-i',file,'-map','0:v','-vf','scale=72:128:flags=area,format=gray','-fps_mode','passthrough','-f','rawvideo','-'])
    const stride=72*128
    assert.equal(raw.length,900*stride)
    const luma=[],delta=[]
    for(let f=0;f<900;f++){
      let sum=0,d=0
      for(let i=f*stride;i<(f+1)*stride;i++){
        sum+=raw[i]
        if(f>0)d+=Math.abs(raw[i]-raw[i-stride])
      }
      luma.push(sum/stride)
      if(f>0)delta.push(d/stride)
    }
    assert.ok(Math.min(...luma)>20&&Math.max(...luma)<248,'ほぼ黒一色または白一色のコマ')
    assert.ok(delta.every(d=>d>0),'連続する同一画面')
    info.meanLumaRange=[Math.floor(Math.min(...luma)),Math.ceil(Math.max(...luma))]
    info.decoded=raw.length/stride
  }else{
    assert.equal(h,streamHash)
    const a=streams[1]
    assert.equal(a.codec_name,'aac')
    assert.equal(a.channels,2)
    assert.equal(+a.sample_rate,48000)
    assert.ok(Math.abs(+a.duration-30)<.022)
    const pcm=ff(['-i',file,'-map','0:a','-f','f32le','-'])
    assert.ok(pcm.length>=30*48000*2*4)
    let peak=0,energy=0
    for(let i=0;i<pcm.length;i+=4){
      const v=pcm.readFloatLE(i)
      peak=Math.max(peak,Math.abs(v));energy+=v*v
    }
    assert.ok(peak>0 && peak<1 && energy/pcm.length>.00001)
    info.audio={seconds:+a.duration,codec:a.codec_name,sampleRate:+a.sample_rate,channels:a.channels,peakDbFS:+(20*Math.log10(peak)).toFixed(2)}
  }
  result.movies.push(info)
}
console.log(JSON.stringify(result,null,2))

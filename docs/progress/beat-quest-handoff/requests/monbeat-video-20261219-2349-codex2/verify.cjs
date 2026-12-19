'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process');
const filename=(...parts)=>path.join(__dirname,...parts),json=(...parts)=>JSON.parse(fs.readFileSync(filename(...parts)));
function checkShot(name,duration){
 const logs=['base','gold','prism'].map(style=>json('master',style+'-'+name,'meta.json'));
 const [base,gold,prism]=logs;
 let target=0;
 for(const {log,first,end,step,style} of logs){
  assert.equal(log.length,duration*60/step);assert.equal(end.hud,true);assert.equal(end.width,780);
  assert.deepEqual(end.bounds,base.end.bounds);
  for(const [i,r] of log.entries()){
   assert.equal(r[0],first+i*step);assert.equal(r[1],r[3]);assert(Math.abs(r[1]-r[2])<1);
   const file=filename('master',style+'-'+name,String(i).padStart(4,'0')+'.jpg');
   assert(fs.statSync(file).size>20000);
   target++;
  }
 }
 const summary={name,duration,frames:gold.log.length,common:base.log.length,counts:{},bounds:base.end.bounds};
 for(const m of logs){
  let mismatches=0;
  for(const [i,r] of base.log.entries()){
   const c=m.log[2*i/m.step];
   assert.equal(r[1],c[1]);assert.equal(r[5],c[5]);
   if(r[9]!==c[9]||r[10]!==c[10])mismatches++;
  }
  summary.counts[m.style]={hudMismatches:mismatches,firstScore:m.log[0][9],endScore:m.log.at(-1)[9],
    endLife:m.log.at(-1)[10],hitChange:m.log.at(-1)[5]-m.log[0][5]};
 }
 console.log(name,target,summary.counts);
 return summary;
}
const cuts=[['rush',7],['chain',9.5],['sky',5]];
const scenes=cuts.filter(([n])=>!process.argv[2]||process.argv[2]===n).map(a=>checkShot(...a));
if(process.argv[2])process.exit(0);
const videos=[];
for(const [file,rate,h,w] of [['star-ring.mp4',60,1688,780],['compare.mp4',30,1350,1704]]){
 const clip=filename(file);
 const streams=JSON.parse(cp.execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,pix_fmt,width,height,r_frame_rate,duration,nb_frames,channels,sample_rate','-of','json',clip])).streams;
 const [video,audio]=streams;
 assert.equal(video.codec_name,'h264');assert.equal(video.pix_fmt,'yuv420p');
 assert.equal(video.height,h);assert.equal(video.width,w);assert.equal(+video.nb_frames,21.5*rate);
 assert.equal(video.r_frame_rate,rate+'/1');assert.equal(audio.codec_name,'aac');
 assert(+audio.duration>=21.49&&+audio.duration<21.53);
 const bytes=fs.readFileSync(clip);assert(bytes.indexOf('moov')<bytes.indexOf('mdat'));
 cp.execFileSync('ffmpeg',['-v','error','-xerror','-threads','3','-i',clip,'-f','null','-']);
 videos.push({file,streams,bytes:bytes.length});console.log(file,streams,bytes.length);
}
fs.writeFileSync(filename('review.json'),JSON.stringify({scenes,videos},null,2)+'\n');

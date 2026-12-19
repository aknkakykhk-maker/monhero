// Read-only comparison of the face of each dense TAP against the lane nearby.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sharp=require(require.resolve('sharp',{paths:[path.resolve('tools'),process.cwd()]}));
const quant=(values,p=.5)=>values.slice().sort((a,b)=>a-b)[Math.ceil(values.length*p)-1];
const srgb=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4;
(async()=>{
 const summary=[];
 for(const [w,h] of [[390,844],[844,390],[320,568]]){
  const base=path.join(__dirname,'screens','dense-'+w);
  const frames=JSON.parse(fs.readFileSync(base+'.json'));
  const records=[];
  for(const [i,skin] of ['base','ring','prism'].entries()){
   const {data,info}=await sharp(base+'-'+skin+'.png').removeAlpha().raw().toBuffer({resolveWithObject:true});
   assert(info.width===2*w&&info.height===2*h&&info.channels===3);
   const region=(x,y,a,b)=>{
    const samples=[];
    for(let u=Math.round(2*(x-a));u<=Math.round(2*(x+a));u++){
     for(let v=Math.round(2*(y-b));v<=Math.round(2*(y+b));v++){
      const offset=(v*info.width+u)*3;
      samples.push(.2126*srgb(data[offset])+.7152*srgb(data[offset+1])+.0722*srgb(data[offset+2]));
     }
    }
    return samples;
   };
   assert.deepEqual(frames.geo,frames.measure[skin].a.positions);
   const ratios=[];
   for(const {type,x,y,w:width} of frames.trace){
    if(type!=='TAP'||y<h*.10||y>h*.60||width<10)continue;
    const face=quant(region(x,y,width*.32,3),.75);
    const road=quant([...region(x,y-10,width*.32,1),...region(x,y+10,width*.32,1)]);
    ratios.push(+((face+.05)/(road+.05)).toFixed(2));
   }
   records.push({skin,n:ratios.length,median:quant(ratios),min:Math.min(...ratios),ratios});
  }
  summary.push({w,records});console.log(w,records.map(r=>[r.skin,r.n,r.median,r.min]));
 }
 fs.writeFileSync(path.join(__dirname,'contrast.json'),JSON.stringify(summary,null,2)+'\n');
})().catch(e=>{console.error(e);process.exitCode=1});

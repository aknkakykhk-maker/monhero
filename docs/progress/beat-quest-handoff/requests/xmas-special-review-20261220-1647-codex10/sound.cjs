// Compare the app's current music and ambience with the independent scene list handed over by the composer.
const checkScore=async({p,log})=>{
 const reference=require('./score-v2.json'),review=log.audio=[],cueErrors=log.cueErrors=[];
 const dec=(row)=>[row[1]==='silence'?null:row[1],row[2]];
 const sample=async(n,row)=>{
    const [track,room]=dec(row);
    const data=await p.evaluate(async ({track,room,listen})=>{
      const read=()=>{const {ambient}=Audio_.novelOutLevels();return {key:Audio_.currentBgmKey(),ambient:ambient.kind,active:Audio_.isEnabled()&&Audio_.isContextRunning(),peak:Audio_.diagnose().level,amb:Audio_.nvMeter('amb')||0}};
      const wait=ms=>new Promise(r=>setTimeout(r,ms));
      const start=performance.now();
      // Environmental sounds are deliberately deferred by 250ms.
      await wait(room==='none'?220:490);
      let d=read(),peak=0,amb=0,retries=0;
      while((d.key!==track||d.ambient!==room||!d.active)&&performance.now()-start<3400){await wait(100);d=read();retries++}
      for(let j=0;j<6;j++){const a=read();peak=Math.max(peak,a.peak||0);amb=Math.max(amb,a.amb||0);await wait(55)}
      let playing=Audio_.diagnose().playing;
      const outputSeen=()=>track?playing.length===1&&playing[0].kind==='bgm'&&playing[0].key===track&&peak>0:
         !playing.length&&(room==='none'||amb>0);
      if(listen){
        while(!outputSeen()&&performance.now()-start<10200){
          await wait(80);const a=read();
          peak=Math.max(peak,a.peak||0);amb=Math.max(amb,a.amb||0);playing=Audio_.diagnose().playing;
        }
      }
      return {...read(),peak,amb,...(listen?{playing,outputSeen:outputSeen()}:{}),ms:Math.round(performance.now()-start),retries};
    },{track,room,listen:!!process.env.MEASURE_OUTPUT});
    const entry={n,i:row[0],track,room,...data};review.push(entry);
    if(data.outputSeen===false){(log.outputWaits||=[]).push(entry);console.log('OUTPUT not confirmed',entry)}
    if(track!==data.key||room!==data.ambient||!data.active){cueErrors.push(entry);console.log('CUE mismatch',entry)}
 };
 const cover=async n=>sample(-n,[0,reference.cover,'none']);
 const cues=n=>new Map(reference.episodes[n].map(row=>[row[0],row]));
 return {cues,sample,cover};
};
module.exports=checkScore;

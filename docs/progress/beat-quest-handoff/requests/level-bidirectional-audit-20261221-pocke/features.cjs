'use strict';
const fs=require('node:fs'),vm=require('node:vm'),z=require('node:zlib'),a=require('node:assert/strict'),h=require('node:crypto');
const data=fs.readFileSync(process.argv[2]); const buf=process.argv[2].endsWith('.gz')?z.gunzipSync(data):data;
a.equal(h.createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex'),'7b1709de77ff8a2d3422e96d434907ecc1ac67d8');
const rt=vm.runInNewContext(buf.toString()+'\n;({RHYTHM_SONGS,RHYTHM_HELL_CHARTS,RHYTHM_DEMO_SONG_IDS});');
const ds=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
function features(c) {
 const ns=[...c.notes].sort((a,b)=>a.timeMs-b.timeMs), n=ns.length, len=Math.max(1000,c.durationMs), xs=new Map(), ss=[];
 const times=ns.map(v=>v.timeMs), scale=Math.max(1,Number(c.laneCount)||6);
 let chord=0, fast=0, flip=0, mix=0, held=0, tails=0, sky=0, lenSlide=0, slideTravel=0, flick=0, nodes=0, longGap=0;
 const at=o=>{const p=o.slidePoints?.[0];return (p?Number(p.sky):Number(o.skyHeight))>=.5;};
 const lane=o=>Number.isFinite(o.subLane)?o.subLane:2*Number(o.lane);
 for(let i=0;i<n;i++){
  const o=ns[i], t=o.timeMs, prev=ns[i-1], p=o.slidePoints||[];
  const s=at(o); if(s||p.some(k=>k.sky>0))sky++;
  xs.set(t,(xs.get(t)||0)+1);
  if(prev){const gap=t-prev.timeMs;if(gap>0&&gap<180&&Math.abs(lane(o)-lane(prev))<2&&s===at(prev))fast++; if(gap>0&&gap<=250&&s!==at(prev))flip++; if(gap>=650)longGap+=gap;}
  if(ns.slice(Math.max(0,i-10),i).some(v=>t-v.timeMs<=500&&t>v.timeMs&&at(v)!==s&&Math.abs(lane(v)-lane(o))<=3))mix++;
  if(ss.some(r=>r.start<t&&r.end>t))held++;
  if(Number.isFinite(o.endTimeMs)&&o.endTimeMs>t){ss.push({start:t,end:o.endTimeMs});tails++;} if(o.type==='SLIDE'){lenSlide+=(o.endTimeMs-t)/1000; for(let j=1;j<p.length;j++){slideTravel+=Math.hypot((p[j].lane-p[j-1].lane)/scale, (Number(p[j].sky)||0)-(Number(p[j-1].sky)||0));} nodes+=Array.isArray(o.nodeMs)?o.nodeMs.length:0;}
  if(o.type==='FLICK'||o.endFlick)flick++;
 }
 for(const v of xs.values())if(v>1)chord+=v;
 const busy=(width)=>{let k=0,b=0,vals=[];for(let i=0;i<n;i++){if(k<i)k=i;while(k<n&&times[k]-times[i]<width)k++;b=Math.max(b,k-i);vals.push(k-i);}vals.sort((a,b)=>a-b);return [b,(vals[Math.floor(vals.length*.9)]||0)];};
 return [n/(len/1000),busy(4000)[0]/4,busy(1000)[1],busy(500)[0]*2,chord/n,fast/n,held/n,tails/n,slideTravel/(len/1000),flick/n,sky/n,flip/n,mix/n,nodes/n,longGap/len,lenSlide/(len/1000)];
}
const ans=[];
for(const id of rt.RHYTHM_DEMO_SONG_IDS){
 const song=rt.RHYTHM_SONGS.find(x=>x.songId===id);a.ok(song);
 for(const d of ds){const c=d==='HELL'?rt.RHYTHM_HELL_CHARTS[id]:song.difficulties[d];a.ok(c?.notes?.length);ans.push({id,d,notes:c.notes.length,lv:c.level,f:features(c)});}
}
a.equal(ans.length,690);console.log(JSON.stringify(ans));

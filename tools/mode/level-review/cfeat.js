// 譜面ごとの特徴(公開中の全譜面)。計算に使うのは譜面だけ
const fs=require('fs'),S='__WORK__',L=require('__ROOT__/tools/mode/rhythm-chart-level.js'),HR=require('__ROOT__/tools/mode/rhythm-chart-hand-rules.js');const rt=L.loadRuntimeSongs();
const demo=new Set(rt.RHYTHM_DEMO_SONG_IDS),D=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'],out=[];
for(const song of rt.RHYTHM_SONGS){if(!demo.has(song.songId))continue;for(const d of D){const ch=d==='HELL'?(rt.RHYTHM_HELL_CHARTS[song.songId]||song.difficulties.HELL):song.difficulties[d];if(!ch||!ch.notes||ch.notes.length<8)continue;
 const six=(ch.laneCount||5)>=6?0:.5,ns=ch.notes.slice().sort((a,b)=>a.timeMs-b.timeMs);const cen=n=>(n.type==='SLIDE'?n.slidePoints[0].lane+.5:(n.subLane+(n.subLaneWidth||2)/2)/2)+six;
 const hand={L:{t:-9e9,x:1.5,b:-1},R:{t:-9e9,x:4.5,b:-1}};let pt=-9e9;const N=ns.length;const f={thin:0,flick:0,hold:0,held:0,hand100:0,hand150:0,travel:0,sky:0,chord:0,cross:0,skySw:0,irr:0,slideMove:0,offbeat:0};let lastG=null,lastSky={L:0,R:0};
 const per=[];ns.forEach((n,i)=>{const x=cen(n),t=n.timeMs,sky=(n.skyHeight>0||(n.slidePoints||[]).some(p=>(p.sky??p.skyHeight)>0))?1:0;
  const cost=h=>{const o=hand[h];return Math.abs(x-o.x)*.6+(t-o.t<140?3*(1-(t-o.t)/140):0)+(o.b>t?9:0)+((h==='L'&&x>4)||(h==='R'&&x<2)?.8:0)};const h=cost('L')<=cost('R')?'L':'R',o=hand[h],ot=hand[h==='L'?'R':'L'];
  const g=t-pt,hg=t-o.t;const v={thin:Math.max(0,3-(n.subLaneWidth||2))/2,flick:n.type==='FLICK'||n.endFlick?1:0,hold:n.endTimeMs?1:0,held:ot.b>t?1:0,hand100:hg<100?1:0,hand150:hg>=100&&hg<150?1:0,travel:Math.min(3,Math.abs(x-o.x)/Math.max(80,hg)*100),sky,chord:g<5?1:0,cross:(h==='L'&&x>ot.x)||(h==='R'&&x<ot.x)?1:0,skySw:hg<600&&sky!==lastSky[h]?1:0,irr:0};
  if(g>5&&lastG&&g<600&&lastG<600){const r=g/lastG;v.irr=Math.abs(Math.log2(r))>.2?1:0}
  if(n.slidePoints){let m=0;for(let k=1;k<n.slidePoints.length;k++)m+=Math.abs(n.slidePoints[k].lane-n.slidePoints[k-1].lane);v.slideMove=m;}
  for(const k in v)f[k]+=v[k]||0;if(g>5){lastG=g;pt=t}lastSky[h]=sky;o.t=n.endTimeMs||t;o.x=n.slidePoints?n.slidePoints.at(-1).lane+.5+six:x;o.b=n.endTimeMs||-1;});
 for(const k in f)f[k]/=N;const st=L.chartStrain(ch,{formula:'v1'})||{};const span=(Math.max(...ns.map(n=>n.endTimeMs||n.timeMs))-ns[0].timeMs)/1000;let pk=0;for(let i=0,j=0;i<N;i++){while(ns[i].timeMs-ns[j].timeMs>4000)j++;pk=Math.max(pk,i-j+1)}
 const conf=f.sky?HR.skyConfusable(ch.notes).length/N:0;
 out.push({s:song.songId,name:song.displayName+(song.subtitle?' '+song.subtitle:''),d,n:N,lv:ch.level,peak:st.peak,avg:st.average,nps:N/span,pk4:pk/4,len:span,conf,scroll:ch.scrollChanges&&ch.scrollChanges.length?1:0,ov:!!(L.LEVEL_OVERRIDES[song.songId]||{})[d],...f});}}
fs.writeFileSync(S+'/cfeat.json',JSON.stringify(out));console.log(out.length,JSON.stringify(out[4]));

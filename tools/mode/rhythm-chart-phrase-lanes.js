#!/usr/bin/env node
// 句の動きで置き直す(2026-12-22・譜面生成ツールの作り替え)。書き出した譜面の、単発のノーツの**横の位置だけ**を決め直す。
//
//   node tools/mode/rhythm-chart-phrase-lanes.js --track <曲> --dir <書き出し> --analysis <merge.js が作った解析の場所> [--difficulty EXPERT,MASTER] [--write]
//
// 【なぜ要るか】生成器は形のひな形を1つずつ選んでつなぐので、つなぎ目で動きが切れ、音の上下とも関係なく動いていた
//   (公開中の MASTER で、旋律と同じ向きへ動くのは38〜58%。でたらめが5割)。
// 【やり方】曲の頭から順に「どちらの手で・どこを」を同時に決める(有望な並びを BEAM 本だけ残して進む)。並び全体の合計がいちばん小さいものを採る。
//   手   … 同じ手の速い叩き直し・遠い移動・交差・押さえている手を避け、速い続きは左右交互を好む(重みの大小は遊んだ記録15万ノーツのミスの増え方に合わせた)
//   音   … 旋律が上がれば右・下がれば左。同じ太鼓は同じあたり
//   形   … 速い4つが 階段・行き来・左右交互・折り返し のどれかになる並びを好む
//   句   … 同じリズムの小節は、前と同じ動きか左右反転
// 変えないもの: 時刻・種類・幅・ノーツ数・同時押し・モンスター・スライド。乱数は使わない。
'use strict';
const fs=require('fs'),path=require('path');
const {shapeOf}=require('./rhythm-chart-yardstick.js');
const {faceAt}=require('./rhythm-chart-scenes.js');
const BEAM=140,USE_SPAN=24;   // USE_SPAN … 置き場所の片寄りを見る長さ(ノーツ数)
const WEIGHTS=Object.freeze({contour:.75,contourFlat:.45,height:.09,drumPlace:.16,named:.3,stair:-.75,trillLong:.45,repeat:.3,alternate:.4,run:.5,spread:.34,wide:.16,size:.15,center:.2,cross:1.6,keep:.03,zone:.55,jump:.9,stay:.3});
// 左右の動きの大きさ。0=小さい / 1=基準(2026-12-22 社長が動画で選んだ大きさ) / 2=大きい。社長「曲によってかわるじゃだめなの？」→ 曲と場面で自動に決める
//   ・曲と難易度: ノーツの間隔の中央値で決める(詰まった譜面は手が忙しいので小さめ、ゆったりした譜面は大きめ)
//   ・場面: 静かな所は小さめ、盛り上がる所は大きめ。前後4小節でならし、急に切り替わらせない
//   ・EASY・NORMAL は基準より小さめまで、HARD は基準まで。人が決めるときは --move 0〜2(small/now/big でもよい)。場面の強弱はそのまま付く
const MOVE_POINTS=Object.freeze([{wide:0,size:0,spread:.12,center:0,small:.35},{wide:.16,size:.15,spread:.34,center:.2,small:0},{wide:.42,size:.42,spread:.5,center:.4,small:0}]);
const MOVE_NAMES=Object.freeze({small:0,now:1,big:2}),MOVE_CAP=Object.freeze([.6,.65,.75,1.6,2,2]);
const moveWeights=m=>{const i=Math.min(1,Math.floor(m)),r=m-i,p=MOVE_POINTS[i],q=MOVE_POINTS[i+1];return Object.fromEntries(Object.keys(p).map(k=>[k,p[k]+(q[k]-p[k])*r]));};
const planMove=(groups,gridMs,bar,level,fixed,scenes=null)=>{
  const gaps=groups.slice(1).map((g,i)=>(g.grid-groups[i].grid)*gridMs).filter(v=>v<900).sort((a,b)=>a-b),gap=gaps[gaps.length>>1]||200;
  // 上限のある段は、場面の強弱が消えないよう、上限より少し下を基準にする
  const cap=MOVE_CAP[level]??2,base=Math.min(cap-(cap<2?.3:0),fixed!=null?fixed:Math.max(.45,Math.min(1.35,1+(gap-165)/300)));
  const e=new Map(groups.map(g=>[Math.floor(g.grid/bar),g.energy])),bars=[...e.keys()].sort((a,b)=>a-b),smooth=new Map(bars.map(b=>{let s=0,w=0;for(const c of bars){const k=5-Math.abs(c-b);if(k>0){s+=k*e.get(c);w+=k;}}return [b,s/w];}));
  const order=[...smooth.values()].sort((a,b)=>a-b),rank=v=>order.length>1?order.filter(x=>x<v).length/(order.length-1):.5;
  const at=new Map(bars.map(b=>[b,Math.max(.1,Math.min(cap,base+.9*(rank(smooth.get(b))-.5)+(scenes?faceAt(scenes,b).move:0)))]));
  // 1小節で0.25より大きく変わらないようにならす
  for(let i=1;i<bars.length;i++){const p=at.get(bars[i-1]),v=at.get(bars[i]);at.set(bars[i],Math.max(p-.25,Math.min(p+.25,v)));}
  return {base,gapMs:Math.round(gap),at};
};
const FIXED_FLAGS=['chord','heldPair','monsterSlot','mirrorFlick','doubleSlide','chordRun','refShape','chainSpot'];
const isBand=n=>n.type==='HOLD'||n.type==='SLIDE';

const xAt=(n,grid)=>{ // 押さえている帯の、その時刻の真ん中と半分の幅(レーン)
  if(n.type==='SLIDE'){const p=n.slidePoints;let i=0;while(i<p.length-2&&p[i+1].grid<=grid)i++;const a=p[i],b=p[i+1]||a,r=b.grid>a.grid?Math.max(0,Math.min(1,(grid-a.grid)/(b.grid-a.grid))):0;
    return {x:a.lane+.5+(b.lane-a.lane)*r,h:(a.subLaneWidth||2)/4};}
  return {x:(n.subLane+n.subLaneWidth/2)/2,h:n.subLaneWidth/4};};
const centerOf=n=>n.type==='SLIDE'?n.slidePoints[0].lane+.5:(n.subLane+n.subLaneWidth/2)/2;

// 太さの変わる長押しは、押さえている音(歌・旋律)の大きさが本当に同じ形で変わる所だけ残す。飾りになっている物はまっすぐに戻す
//   (2026-12-22 窓口「見た目の飾りだけなら控えめに」。生成器は、押さえている間の打点の強さで形を決めていた)
const HOLD_CHANGE=1.2;
const straightenHolds=(notes,audio)=>{
  if(!audio.loudness)return 0;const {firstGrid,values}=audio.loudness;let count=0;
  for(const n of notes){if(n.type!=='HOLD'||!n.holdPoints)continue;
    const d=n.durationGrids,part=k=>{const a=n.grid+Math.round(d*k/3),b=Math.max(a+1,n.grid+Math.round(d*(k+1)/3));let s=0;for(let g=a;g<b;g++)s+=values[g-firstGrid]||0;return s/(b-a)+.02;};
    const [a,b,c]=[part(0),part(1),part(2)],ok={open:c/a,close:a/c,swell:b/Math.max(a,c),pinch:Math.min(a,c)/b}[n.holdTaper]>=HOLD_CHANGE;if(ok)continue;
    const mid=n.holdPoints.map(p=>p.subLaneWidth).sort((x,y)=>x-y)[n.holdPoints.length>>1],center=n.subLane+n.subLaneWidth/2;
    n.subLaneWidth=mid;n.subLane=Math.max(0,Math.min(12-mid,Math.round(center-mid/2)));n.lane=Math.floor(n.subLane/2);delete n.holdPoints;delete n.holdTaper;count++;}
  return count;};

// 押さえ・スライドを、道のりのあいだ反対側まで伸ばす手で取らせない(直前のノーツをどちらに置くかで、取る手が決まってしまう)
const bandReach=(n,hand)=>{if(!isBand(n))return 0;const xs=n.type==='SLIDE'?n.slidePoints.map(p=>p.lane+.5):[centerOf(n)],over=Math.max(0,...xs.map(x=>hand==='L'?x-3.7:2.3-x));return over*2.2;};

const relane=(chart,audio,layers=null,{move='auto'}={})=>{
  const fixed=move==='auto'?null:move in MOVE_NAMES?MOVE_NAMES[move]:Number(move);if(fixed!=null&&!(fixed>=0&&fixed<=2))throw new Error('--move は auto か 0〜2(small / now / big)');
  let W={...WEIGHTS};audio=require('./rhythm-chart-v3-onsets.js').facesAudio(audio);
  const t=audio.timing,gridMs=t.gridMs||t.beatMs/t.subdivisionsPerBeat,beat=t.beatMs,BAR=t.subdivisionsPerBeat*t.beatsPerBar;
  const level=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'].indexOf(chart.difficulty),half=level>=2;
  const maxStep=Number(chart.policy&&chart.policy.maxLaneStep)||3;
  const notes=chart.notes.slice().sort((a,b)=>a.grid-b.grid||(a.subLane||0)-(b.subLane||0));
  const onset=new Map(audio.onsets.map(o=>[o.grid,o])),pitch=new Map(audio.pitchCurve.map(p=>[p.grid,p]));
  const perc=new Map((layers?layers.onsets:[]).map((l,i)=>[audio.onsets[i].grid,l]));
  const straightened=straightenHolds(notes,audio);
  const groups=[];for(const n of notes){const g=groups[groups.length-1];if(g&&g.grid===n.grid)g.notes.push(n);else groups.push({grid:n.grid,notes:[n]});}
  for(const g of groups){const n=g.notes[0];
    g.free=g.notes.length===1&&(n.type==='TAP'||n.type==='FLICK'||(n.type==='HOLD'&&!n.holdPoints&&!n.glideSlide)||(n.type==='SLIDE'&&!n.sweep&&!n.chainSlide))&&!FIXED_FLAGS.some(f=>n[f]);
    // もう1本の帯と重なるスライドは動かさない(2本で1つの形。片方だけ動かすと、帯の上を帯が通る)
    if(g.free&&n.type==='SLIDE'&&notes.some(b=>b!==n&&isBand(b)&&b.grid<=n.grid+n.durationGrids&&b.grid+b.durationGrids>=n.grid))g.free=false;
    const o=onset.get(g.grid),p=pitch.get(g.grid),l=perc.get(g.grid);
    g.midi=o&&o.pitchHz>0&&!(l&&l.percussiveShare>.72)?12*Math.log2(o.pitchHz/440)+69:null;g.height=p?p.height:null;
    g.drum=g.midi==null&&l?(l.drums.includes('snare')?'snare':l.drums.includes('kick')?'kick':null):null;
    g.held=notes.filter(b=>isBand(b)&&b.grid<g.grid&&b.grid+b.durationGrids>=g.grid);}
  {const e=new Map((audio.structure&&audio.structure.bars||[]).map(b=>[b.bar,b.intensity])),max=Math.max(.01,...e.values());for(const g of groups)g.energy=(e.get(Math.floor(g.grid/BAR))||0)/max;}
  const plan=planMove(groups,gridMs,BAR,level,fixed,audio.scenes);
  // 場面と曲調の好みの形(引くほど選ばれる)。低い段は弱く
  const shapeAt=new Map(),shapeScale=[.4,.45,.6,.9,1,1][level]??1;if(audio.scenes)for(const g of groups){const b=Math.floor(g.grid/BAR);if(!shapeAt.has(b))shapeAt.set(b,faceAt(audio.scenes,b));}
  // 同じリズムの小節(前にある、いちばん似た小節)。位置の7割以上が同じなら、そこの動きを手本にする
  const bars=new Map();groups.forEach((g,i)=>{const b=Math.floor(g.grid/BAR);if(!bars.has(b))bars.set(b,new Map());bars.get(b).set(((g.grid%BAR)+BAR)%BAR,i);});
  // 2回目・最後のサビは、1回目のサビの小節を手本にする(同じフレーズには同じ動き)。まねる力も強くする
  const sceneOf=b=>audio.scenes&&audio.scenes.byBar[b],isChorus=b=>['chorus','final'].includes(sceneOf(b)),sung=(b,c)=>!(audio.scenes&&audio.scenes.twins)&&isChorus(b)&&isChorus(c)&&b-c>=4,strong=new Set();
  const model=new Map();for(const [b,m] of bars){if(m.size<3)continue;let best=null;
    for(const [c,k] of bars){if(c>=b||k.size<3)continue;let same=0;for(const p of m.keys())if(k.has(p))same++;const s=same/Math.max(m.size,k.size);
      let mel=0,cmp=0;for(const [p,i] of m){const j=k.get(p);if(j==null)continue;const a=groups[i].midi,q=groups[j].midi;if(a!=null&&q!=null){cmp++;if(Math.abs(a-q)<=1)mel++;}}
      const v=s+(cmp?mel/cmp*.15:0)-(b-c>8?.02:0)+(sung(b,c)?.3:0);if(s>=(sung(b,c)?.55:.7)&&(!best||v>best.v))best={v,c,same:sung(b,c)};}
    // 旋律まで同じ小節(rhythm-chart-scenes.js の twins)が前にあれば、それをいちばんの手本にする
    {const t=audio.scenes&&audio.scenes.twins&&audio.scenes.twins[b];if(t!=null&&bars.has(t)&&bars.get(t).size>=3)best={v:9,c:t,same:true};}
    if(best){model.set(b,best.c);if(best.same)strong.add(b);}}
  const cand=n=>{const w=n.subLaneWidth,out=[],step=half?1:2,from=half?0:((n.subLane%2)+2)%2;for(let s=from;s+w<=12;s+=step)out.push(s);return out;};
  const start={cost:0,L:{x:1.5,t:-1e6},R:{x:4.5,t:-1e6},xs:[],i:-1,x:null,hand:null,run:0,place:{},use:[0,0,0,0,0,0],rep:null,prev:null};
  let beam=[start];
  const handCost=(s,h,x,g,busyBand)=>{const me=s[h],ot=s[h==='L'?'R':'L'],T=g.grid*gridMs,dt=T-me.t,d=Math.abs(x-me.x);let c=0;
    if(dt<=0)return 40;
    if(dt<90)c+=5;else if(dt<150)c+=.6+1.3*(150-dt)/60;else if(dt<250)c+=.18;
    const v=d/dt*100;if(v>1.2)c+=(v-1.2)*1.4;if(d>2.5&&dt<400)c+=W.jump;
    if(h==='L'&&x>3.4)c+=W.zone*(x-3.4);if(h==='R'&&x<2.6)c+=W.zone*(2.6-x);
    const near=busyBand||T-ot.t<500;if(near){const ox=busyBand?busyBand.x:ot.x,gap=h==='L'?ox-x:x-ox;if(gap<0)c+=W.cross-gap*.8;else if(gap<.75&&(busyBand||T-ot.t<130))c+=.5;}
    return c;};
  groups.forEach((g,gi)=>{const T=g.grid*gridMs,prev=groups[gi-1],dt=prev?T-prev.grid*gridMs:1e6,fast=dt<=beat/2+4,next=[];
    W={...WEIGHTS,...moveWeights(plan.at.get(Math.floor(g.grid/BAR)))};
    const bar=Math.floor(g.grid/BAR),pos=((g.grid%BAR)+BAR)%BAR,src=model.has(bar)?bars.get(model.get(bar)):null;
    const sj=src&&src.has(pos)?src.get(pos):null,sp=src&&prev&&Math.floor(prev.grid/BAR)===bar&&src.has(((prev.grid%BAR)+BAR)%BAR)?src.get(((prev.grid%BAR)+BAR)%BAR):null;
    for(const s of beam){
      const push=(xs,assign,extra,subLane)=>{const x=xs.reduce((a,b)=>a+b,0)/xs.length;let c=extra;
        const n=Object.assign({},s,{prev:s,i:gi,x,subLane});
        if(prev&&s.x!=null){const dx=x-s.x,ax=Math.abs(dx);
          if(dt<beat*1.1&&ax>maxStep)c+=2*(ax-maxStep);
          if(fast&&ax>3.3)c+=1.6*(ax-3.3)+.5;                                                // 速い続きで端から端へは振らない
          if(g.free||prev.free){
            if(g.midi!=null&&prev.midi!=null&&dt<beat*1.1){const dp=g.midi-prev.midi;
              if(Math.abs(dp)<.6)c+=ax>.3?.2:0;else if(ax<.3)c+=W.contourFlat;else if(Math.sign(dp)!==Math.sign(dx))c+=W.contour;
              if(Math.abs(dp)>=.6)c+=W.size*Math.max(0,Math.min(2.4,.45+Math.abs(dp)*.3)-ax);}   // 大きく上がる所は大きく動く
            c+=W.small*Math.max(0,ax-1);
            c+=W.wide*g.energy*Math.max(0,1.3-ax);                                             // 盛り上がる所ほど動きを大きく
            const list=[...s.xs,x];if(fast&&list.length>=4){const sh=shapeOf(...list.slice(-4));if(!sh)c+=W.named;else if(sh==='stair')c+=W.stair;
              if(sh&&shapeAt.size)c+=(shapeAt.get(bar).shape[sh]||0)*shapeScale;
              if(sh==='trill'&&list.length>=6&&shapeOf(...list.slice(-6,-2))==='trill')c+=W.trillLong;}
            if(sj!=null&&sp!=null){const at=k=>{let q=s;while(q&&q.i>k)q=q.prev;return q&&q.i===k?q.x:null;},a=at(sp),b=at(sj);
              if(a!=null&&b!=null){const e=s.rep&&s.rep.bar===bar?s.rep:{bar,p:0,m:0},was=Math.min(e.p,e.m),sdx=b-a;
                const p=e.p+Math.min(2,Math.abs(dx-sdx))+(Math.sign(Math.round(dx*2))!==Math.sign(Math.round(sdx*2))?.6:0),m=e.m+Math.min(2,Math.abs(dx+sdx))+(Math.sign(Math.round(dx*2))!==-Math.sign(Math.round(sdx*2))?.6:0);
                n.rep={bar,p,m};c+=W.repeat*(strong.has(bar)?2.4:1)*(Math.min(p,m)-was);}}
            if(ax<.3&&s.xs.length>=2&&Math.abs(s.xs[s.xs.length-2]-x)<.3)c+=W.stay;}}
        {const lane=Math.min(5,Math.floor(x));n.use=s.use.map((v,k)=>v*(1-1/USE_SPAN)+(k===lane?1:0));}
        n.xs=fast?[...s.xs.slice(-7),x]:[x];
        for(const [h,hx,ht] of assign){n[h]={x:hx,t:ht};}
        n.cost=s.cost+c;next.push(n);};
      const heldBy=g.held.map(b=>{const q=xAt(b,g.grid),v=s.bands&&s.bands[b.grid],x=v&&b.type==='SLIDE'?(v.mirror<0?6-q.x:q.x)+v.shift:v&&b.type==='HOLD'?v.x:q.x;return {x,h2:q.h,h:v?v.h:x<3?'L':'R',b};});
      if(!g.free){
        const xs=g.notes.map(centerOf),order=g.notes.map((n,i)=>[n,xs[i]]).sort((a,b)=>a[1]-b[1]);
        const done=(n)=>isBand(n)?[n.type==='SLIDE'?n.slidePoints[n.slidePoints.length-1].lane+.5:centerOf(n),(n.grid+n.durationGrids)*gridMs]:[centerOf(n),T];
        if(order.length>=2){push(xs,[['L',...done(order[0][0])],['R',...done(order[order.length-1][0])]],0,null);}
        else for(const h of ['L','R']){const ob=heldBy.find(b=>b.h!==h);push(xs,[[h,...done(order[0][0])]],handCost(s,h,xs[0],g,ob)+(s.hand===h&&fast?W.alternate:0)+bandReach(order[0][0],h),null);}
        continue;}
      const n=g.notes[0];
      if(n.type==='SLIDE'){const pts=n.slidePoints;
        for(const mirror of [1,-1])for(const shift of [0,-1,1,-2,2]){const f=x=>(mirror<0?6-x:x)+shift,xs=pts.map(p=>f(p.lane+.5)),hs=pts.map(p=>(p.subLaneWidth||2)/4);
          if(xs.some((x,i)=>x-hs[i]<-.01||x+hs[i]>6.01))continue;const x=xs[0];let base=.12*Math.abs(shift)+(mirror<0?.1:0);
          // 押さえている間に来る、動かさないノーツの上は通らない
          for(const o of groups){if(o.grid<=g.grid||o.grid>n.grid+n.durationGrids||o.free)continue;const q=xAt(n,o.grid),y=f(q.x);for(const m of o.notes)if(Math.abs(centerOf(m)-y)<q.h+(m.subLaneWidth||2)/4+.1)base+=9;}
          for(const b of heldBy)if(xs.some(v=>Math.abs(v-b.x)<b.h2+.6))base+=9;
          for(const h of ['L','R']){const ob=heldBy.find(b=>b.h!==h);if(heldBy.some(b=>b.h===h))continue;const over=Math.max(0,...xs.map(v=>h==='L'?v-3.7:2.3-v)),len=next.length;
            push([x],[[h,xs[xs.length-1],(n.grid+n.durationGrids)*gridMs]],base+handCost(s,h,x,g,ob)+over*2.2+(s.hand===h&&fast?W.alternate:0),null);
            const q=next[len];q.hand=h;q.run=1;q.bands={...s.bands,[n.grid]:{mirror,shift,h}};}}
        continue;}
      for(const sub of cand(n)){const x=(sub+n.subLaneWidth/2)/2;let base=W.keep*Math.abs(x-centerOf(n));
        for(const b of heldBy){if(Math.abs(x-b.x)<n.subLaneWidth/4+b.h2+.1)base+=9;}
        if(g.height!=null&&g.midi!=null)base+=W.height*Math.abs(x-(.9+4.2*g.height));
        if(g.drum&&s.place[g.drum]!=null)base+=W.drumPlace*Math.min(2,Math.abs(x-s.place[g.drum]));
        if(level<=1)base+=.06*Math.abs(x-3);
        else{const lane=Math.min(5,Math.floor(x));base+=W.spread*Math.max(0,s.use[lane]/USE_SPAN*6-1)+(Math.abs(x-3)<.7?W.center:0);}   // 道幅をまんべんなく使う(最近の置き場所の片寄り)
        for(const h of ['L','R']){const ob=heldBy.find(b=>b.h!==h);let c=base+handCost(s,h,x,g,ob);
          if(heldBy.some(b=>b.h===h))c+=6;
          // 片手で隣へ流す(なで)のは、間が110ms以上あれば叩きやすいので軽くする
          const same=s.hand===h,slide=same&&dt>=110&&s.x!=null&&Math.abs(x-s.x)<=1.05&&Math.abs(x-s.x)>.3;if(same&&fast)c+=W.alternate*(slide?.35:1)+(s.run>=3?W.run:0);
          const len=next.length;push([x],[[h,x,isBand(n)?(n.grid+n.durationGrids)*gridMs:T]],c,sub);
          const q=next[len];q.hand=h;q.run=same?s.run+1:1;if(isBand(n))q.bands={...s.bands,[n.grid]:{h,x}};if(g.drum)q.place={...s.place,[g.drum]:x};}}
    }
    // 同じ位置・同じ手で終わる並びは、いちばん安い物だけ残す(似た並びで枠が埋まらないように)
    next.sort((a,b)=>a.cost-b.cost);const seen=new Map(),keep=[];
    for(const n of next){const key=`${n.L.x}|${n.R.x}|${n.hand}`;const k=seen.get(key)||0;if(k>=2)continue;seen.set(key,k+1);keep.push(n);if(keep.length>=BEAM)break;}
    beam=keep;});
  let s=beam[0],moved=0,movedSlides=0;const cost=s.cost;
  for(;s&&s.i>=0;s=s.prev){const g=groups[s.i];if(!g.free)continue;const n=g.notes[0];
    if(n.type==='SLIDE'){const v=s.bands&&s.bands[n.grid];if(v&&(v.mirror<0||v.shift)){movedSlides++;for(const p of n.slidePoints)p.lane=(v.mirror<0?5-p.lane:p.lane)+v.shift;n.lane=n.slidePoints[0].lane;n.endLane=n.slidePoints[n.slidePoints.length-1].lane;}continue;}
    if(s.subLane==null)continue;if(n.subLane!==s.subLane){moved++;n.subLane=s.subLane;n.lane=Math.floor(s.subLane/2);if(n.flickDir&&n.flickDir!=='up')delete n.flickDir;}}
  {const v=[...plan.at.values()],r=x=>Math.round(x*100)/100;chart.moveSize={auto:fixed==null,base:r(plan.base),gapMs:plan.gapMs,min:r(Math.min(...v)),max:r(Math.max(...v)),byBar:Object.fromEntries([...plan.at].map(([k,x])=>[k,r(x)]))};}
  chart.phraseLanes={version:3,movedSlides,straightened,moved,free:groups.filter(g=>g.free).length,models:model.size,cost:Math.round(cost*10)/10};
  return chart;
};
module.exports={relane,WEIGHTS,planMove,moveWeights};

if(require.main===module){
  const arg=(n,f=null)=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:f;};
  const track=arg('--track'),dir=path.resolve(arg('--dir')),dashed=track.replace(/_/g,'-'),from=path.resolve(arg('--analysis',dir));
  if(dir===path.join(__dirname,'authoring')&&!JSON.parse(fs.readFileSync(path.join(dir,'rhythm-song-registry.json'),'utf8')).songs[track]?.stemsV4){console.error('配信中の曲の書き出しは変えない: 曲の一覧に stemsV4:true を書いた新曲だけ');process.exit(1);}
  const read=f=>JSON.parse(fs.readFileSync(f,'utf8')),audio=read(path.join(from,`${dashed}-v3-audio.json`)),lf=path.join(from,`${dashed}-v3-layers.json`),layers=fs.existsSync(lf)?read(lf):null;
  if(!audio.stems)console.log('※ 分けた音を書き足していない解析です(音の上下が当たりにくい)');
  for(const d of arg('--difficulty','EASY,NORMAL,HARD,EXPERT,MASTER').split(',')){const file=path.join(dir,`${dashed}-v3-${arg('--source','fixed')}-${d.toLowerCase()}.json`);if(!fs.existsSync(file))continue;
    const chart=relane(read(file),audio,layers,{move:arg('--move','auto')});console.log(`${d}: 動かせる ${chart.phraseLanes.free}・動かした ${chart.phraseLanes.moved}・手本のある小節 ${chart.phraseLanes.models}・動きの大きさ ${chart.moveSize.min}〜${chart.moveSize.max}(曲の基準 ${chart.moveSize.base}・ノーツの間隔 ${chart.moveSize.gapMs}ms)`);
    if(process.argv.includes('--write'))fs.writeFileSync(file,JSON.stringify(chart,null,1));}
}

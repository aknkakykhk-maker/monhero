// SINGULARITY の台本を作る。曲の拍・盛り上がり・HELL の譜面から、「いつ・どの部品を・どれだけの大きさで」置くかを決め、
// チャンネルごとの「時刻 → 値」の点にする。同じ材料からは、いつも同じ台本ができる(乱数を使わない)。
// 読めるようにする決まり(ノーツの速さ10で、道の時間0.8秒でも読めるように・2026-12-22):
//   ・サビは8小節ごとに 入り1 → 動き5 → 休み2。ふつうの所は、2小節動いて2小節休む(型によって変わる)
//   ・見せ場(1回転など)は、ノーツも押さえている帯も無い時間だけ。次のノーツの UPRIGHT_MS 前に必ず終える
//   ・一瞬で切り替わる所を作らない。画面の上の速さが上限(jump.js)を超える動きは、のばすか小さくする(calm)
//   ・叩く直前 PRESS.ms のあいだに押す場所が動く量を、指1本ぶんまでに抑える(ease)
'use strict';
const {L,PARTS,TYPES,SOFT,ENTERS,BIGS,TOPS,MOVES}=require('./moves'),{PRESS,endOf,skyOf,laneOf}=require('./chart'),{calm,keepIn,unsnap}=require('./calm');
const CHANNELS=['roll','zoom','pitch','pan','slope','slide','thin','tall','lift','dark'];
const TOP_ONLY=['spin','fly','flip','split'];
const UPRIGHT_MS=600;
// 曲の終わりの見せ場は、いちばん離れた所で止める(戻ってこない)
// 1回転には 1.2秒以上かける。空きが足りない時は、回らない見せ場に替える
const SPIN_MS=1200,fitTop=(kind,ms)=>kind==='twist'&&ms<2650?fitTop('spin',ms):(kind==='spin'||kind==='spiral')&&ms<SPIN_MS?(ms>=1000&&kind==='spiral'?'sweep':'charge'):kind;
// 拍の寄りの上限。寄りだけで、画面の上の速さの上限を使い切らないように
const PULSE_MAX=.055;
const ENDING_STAY={heaven:.41,charge:.27,split:.35,book:.33,line:.21};

// 点の間は、点で速さが0になる曲線でつなぐ(配る物の camera と同じ計算)
const valueAt=(q,t,d)=>{
  let lo=0,hi=q.length-1;if(hi<0)return d;if(t<=q[0][0])return q[0][1];if(t>=q[hi][0])return q[hi][1];
  while(hi-lo>1){const m=(lo+hi)>>1;if(q[m][0]<=t)lo=m;else hi=m;}
  const a=q[lo],b=q[hi],f=(t-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*f*f*(3-2*f);
};
// 叩く所の、道の上での位置(0〜1)と、空中か
const spotOf=(game,n)=>({t:n.timeMs,x:game.boundary(laneOf(n),PRESS.ground),sky:Number(n.skyHeight)>0||(n.slidePoints&&Number(n.slidePoints[0]?.sky)>0)?1:0});
// 叩く直前に押す場所が動く量(px)。poseAt = 時刻 → 姿勢
const pressMove=(game,spot,shape,before,after)=>{
  const X=spot.x*shape.w,Y=(PRESS.ground-(spot.sky?shape.lift:0))*shape.h,m=game.sg.matrix(before,shape.w,shape.h,PRESS.ground,0,shape.lift),n=game.sg.matrix(after,shape.w,shape.h,PRESS.ground,0,shape.lift);
  return Math.hypot((m[0]-n[0])*X+(m[2]-n[2])*Y+m[4]-n[4],(m[1]-n[1])*X+(m[3]-n[3])*Y+m[5]-n[5]);
};

// 叩く直前に押す場所が動きすぎるノーツを探し、その時に効いている動きを、まず長くのばし、それでも足りなければ小さくする(台本を直接書き換える)
const ease=(game,list,ch,spins,pulse)=>{
  const HOME=game.sg.HOME,pose=t=>{const p={};for(const c of CHANNELS)p[c]=valueAt(ch[c],t,HOME[c]);p.zoom*=1+pulse(t);return p;},spots=list.map(n=>spotOf(game,n));
  const over=s=>{const a=pose(s.t-PRESS.ms),b=pose(s.t);return Math.max(...PRESS.shapes.map(q=>pressMove(game,s,q,a,b)/q.aim));};
  const inSpin=t=>spins.some(([a,b])=>t>a-60&&t<b+60),small={zoom:.02,roll:.6,slope:.01,slide:.004,thin:.02,tall:.02,lift:.003};
  let fixed=0;
  for(let pass=0;pass<80;pass++){
    let bad=0;
    for(const s of spots){
      if(inSpin(s.t)||over(s)<=1)continue;bad++;fixed++;
      for(const c in small){
        const q=ch[c],i=q.findIndex(k=>k[0]>=s.t-1);if(i<1)continue;
        for(const j of [i-1,i]){
          const a=q[j-1],b=q[j];if(!a||!b||b[0]<s.t-PRESS.ms||inSpin(b[0])||Math.abs(b[1]-a[1])<small[c])continue;
          const next=q[j+1],room=next?next[0]-b[0]:0;
          if(pass<10&&room>(c==='zoom'?260:420))b[0]+=Math.min(110,room-(c==='zoom'?140:300));else b[1]=a[1]+(b[1]-a[1])*.86;
        }
      }
    }
    if(!bad)break;
  }
  return fixed;
};

// game … tools/mode/singularity/game.js が返す、ゲームの計算。types=[主の型,副の型](moves.js の名前)。hand=hand/<曲>.json の中身(無ければ null)
const compose=(game,songId,{types,hand=null}={})=>{
  const HOME=game.sg.HOME,chart=game.hellChart(songId),grid=game.beatGrid(songId)||{beatMs:500,zeroMs:0,bar:4,splices:[],curve:[]};
  const list=chart.notes.slice().sort((a,b)=>a.timeMs-b.timeMs);if(!list.length)return null;
  const beat=grid.beatMs,barMs=beat*grid.bar,last=list.reduce((t,n)=>Math.max(t,endOf(n)),0);
  const at=k=>game.beatLineTime(grid,grid.zeroMs+k*barMs),barOf=t=>Math.floor((t-game.beatZeroAt(grid,t))/barMs+1e-6);
  const first=Math.max(0,barOf(list[0].timeMs)),end=barOf(last)+1,climax=game.climax(songId);
  const [main,sub]=types,T=TYPES[main],U=TYPES[sub]||T;
  // 小節ごとの中身
  const bars=[];
  for(let k=first;k<=end;k++){
    const a=at(k),b=at(k+1),inside=list.filter(n=>n.timeMs>=a-1&&n.timeMs<b-1),held=list.some(n=>n.timeMs<b&&endOf(n)>a);
    bars.push({k,a,b,n:inside.length,sky:inside.filter(skyOf).length,side:inside.reduce((s,n)=>s+Math.sign(laneOf(n)-3),0),chorus:climax.some(([x,y])=>(a+b)/2>=x&&(a+b)/2<y),empty:!inside.length&&!held,part:''});
  }
  const counts=bars.map(b=>b.n).filter(Boolean).sort((x,y)=>x-y),busy=counts[Math.floor(counts.length*.8)]||1;
  const ch={};for(const c of [...CHANNELS,...TOP_ONLY])ch[c]=[];
  // 点を置く。近すぎる点は、あとから置いた方の値にまとめる
  const put=(c,t,v)=>{const q=ch[c];while(q.length&&t<=q[q.length-1][0]+15&&q[q.length-1][0]>t+1)q.pop();if(q.length&&t<=q[q.length-1][0]+15){q[q.length-1][1]=v;return;}q.push([t,v]);};
  const rest=t=>{for(const c of CHANNELS)put(c,t,HOME[c]);};
  let seed=7;for(const c of String(songId))seed=Math.imul(seed^c.charCodeAt(0),16777619)>>>0;
  const hash=n=>(Math.imul(seed^Math.imul(n+1,2654435761),2246822519)>>>9)%99991;
  let dir=seed&1?1:-1;
  rest(at(first)-barMs);

  // 見せ場は、ノーツも押さえている帯も無い時間だけ。サビの近く・長い切れ目から順に、離して2回まで
  const P=TOPS[T.top],spans=list.map(n=>[n.timeMs,endOf(n)]).sort((a,b)=>a[0]-b[0]),gaps=[];
  {let cur=spans[0][1];for(const [a,b] of spans){if(a-cur>=UPRIGHT_MS+800)gaps.push([cur,a]);cur=Math.max(cur,b);}}
  const spins=[],worth=([a,b])=>Math.min(...climax.map(([x])=>Math.abs((a+b)/2-x)),1e9)/barMs-(b-a)/barMs*2;
  for(const [a,b] of gaps.map(g=>[g,worth(g)]).sort((x,y)=>x[1]-y[1]).map(x=>x[0])){
    if(spins.length>1||a<at(first+4)||b>last-barMs||spins.some(q=>Math.abs(a-q[0])<barMs*12))continue;
    const stop=b-Math.ceil(UPRIGHT_MS/beat-.02)*beat,room=stop-a-beat*.1,len=Math.min(room,barMs*P.len[1],P.len[2]);
    if(len<800)continue;spins.push([stop-len,stop,fitTop(len<P.len[0]?'spin':T.top,len)]);
  }
  const spinning=t=>spins.some(([a,b])=>t>=a-beat&&t<=b+beat*.25);
  // 流れの速さが変わる仕掛けの所では、道を動かさない(1度に動くのは1つだけ)
  const flows=(chart.scrollChanges||[]).filter((r,i,q)=>i>0&&!(q[i-1]&&Math.abs(Number(r[r.length-1]))===Math.abs(Number(q[i-1][q[i-1].length-1]))&&r.length===2)).map(r=>Number(r[0]));
  const busyFlow=z=>flows.length<60&&flows.some(t=>t>=z.a-60&&t<z.b-60);
  // 見せ場にできる切れ目が無い曲は、最後のサビの入りで大きく動かす(3小節。ノーツはある)
  const enters=bars.filter((z,i)=>z.chorus&&!(bars[i-1]&&bars[i-1].chorus)).map(z=>z.k),lastEnter=enters.length?enters[enters.length-1]:null,bigBar=!spins.length?lastEnter:null;
  // その曲だけの決め手: 自分の型には無い部品を1つ、サビの後半に置く
  const own=[...new Set([...T.n,...T.c])],others=(T.flow==='long'?SOFT:Object.keys(PARTS)).filter(k=>!own.includes(k)),sign=others[hash(3)%others.length];
  const turn=(l,h)=>l.map((_,i)=>l[(i+h)%l.length]);
  // 部品・入り・大きな動きは同じ手順で置く。使わない姿勢は、半ばまでに元へ戻す(前の形が残って、どれも似て見えるのを防ぐ)
  const lay=(f,e)=>{const used={};f((c,t,v)=>{used[c]=1;put(c,t,v);},e);for(const c of CHANNELS)if(!used[c]&&ch[c].length&&ch[c][ch[c].length-1][1]!==HOME[c])put(c,e.a+(e.b-e.a)*.6,HOME[c]);dir=-dir;};
  const enter=(z,g)=>{z.part='入:'+T.in;lay(ENTERS[T.in].f,{a:z.a,b:z.b,q:beat,dir,L,g});};
  const play=(name,z,z2,k)=>{const a=z.a,b=(z2||z).b;z.part=name;if(z2)z2.part=name+'…';lay(PARTS[name].f,{a,b,at:f=>a+(b-a)*f,beat,bar:grid.bar,dir,L,k:k*T.k,sky:z.sky*3>z.n,n:z.k,h:(seed%628)/100});};
  let sec=0,secKind='',skip=0,nth=-1,blk=0;
  for(let i=0;i<bars.length;i++){
    const z=bars[i],prev=bars[i-1],next=bars[i+1],kind=z.chorus?'c':'n';if(kind!==secKind){secKind=kind;sec=0;nth++;}const u=sec++;
    if(skip>0){skip--;continue;}
    if(spinning((z.a+z.b)/2)){z.part='見せ場';continue;}
    if(busyFlow(z)){rest(z.a+barMs*.35);rest(z.b);z.part='止(仕掛け)';continue;}
    const toChorus=(()=>{for(let c=1;c<=4;c++)if(bars[i+c]&&bars[i+c].chorus&&!z.chorus)return c;return 0;})();
    if(bigBar!==null&&z.k===bigBar&&bars[i+2]){const e=bars[i+2];for(const w of [z,next,e])w.part='大:'+T.big;lay(BIGS[T.big].f,{a:z.a,b:e.b,at:f=>z.a+(e.b-z.a)*f,q:beat,n:grid.bar,dir,L,k:T.k});skip=2;continue;}
    if(z.chorus){
      const step=u%8,block=Math.floor(u/8),final=z.k>=lastEnter&&u>7;if(!step)blk=hash(100+nth*17+block);
      if(!step){enter(z,u?.6:1);continue;}
      if(step>=(final?7:6)){z.part='休み';rest(step===(final?7:6)?z.a+barMs/2:z.a+barMs*.2);rest(z.b);continue;} // 休み(拍の寄りだけが残る)
      const l=turn(T.c,blk+nth),name=step===4?sign:step===3&&blk%3?(T.k>.8?U:T).c[blk%U.c.length]:l[(step-1)%l.length];play(name,z,null,step===4?.95:1);continue;
    }
    if(toChorus&&!z.empty){ // 盛り上がる前: だんだん寄りながら低い位置へ。型ごとに、振れる・細くなる・横へすべる
      z.part='ため';const r=(5-toChorus)/4,w=hash(nth)%3;put('zoom',z.b,1+(L.push-1)*r);put('pitch',z.b,L.low*r);
      if(w===0||T.flow==='phrase'){put('roll',z.a+barMs/2,dir*L.roll*.45*r);put('roll',z.b,-dir*L.roll*.45*r);}
      else if(w===1)put('thin',z.b,1-(1-L.thin)*.7*r);
      else{put('slide',z.a+barMs/2,dir*L.slide*.6*r);put('slide',z.b,-dir*L.slide*.6*r);}
      put('pan',z.b,-dir*L.pan*.5);continue;
    }
    if(z.empty||z.n<busy*.3&&T.flow!=='long'){z.part='休み';rest(z.b);continue;}
    // ふつうの所。phrase=2小節動いて2小節休む / long=2小節で1つをゆっくり / beat=1小節ごとに動いて止まる
    const side=Math.sign(z.side||(prev&&prev.side)||dir),ph=Math.floor(u/(T.flow==='long'?6:4)),hh=hash(1000+nth*31+ph),name=T.n[(hh+ph)%T.n.length],mate=hh%3===0&&T.k>.8?U.n[hh%U.n.length]:T.n[(hh+ph+1)%T.n.length];
    if(T.flow==='long'){const step=u%6;if(step<4&&next&&!next.chorus&&!spinning((next.a+next.b)/2)&&!busyFlow(next)){if(step===0)dir=side;play(step<2?name:mate,z,next,1);skip=1;}else{z.part='休み';rest(z.b);}continue;}
    if(T.flow==='beat'){if(u%2===0){if(u%4===0)dir=side;play(u%4?mate:name,z,null,.9);}else{z.part='休み';rest(z.a+barMs*.6);rest(z.b);}continue;}
    const step=u%4;if(step===0){dir=side;play(name,z,null,.8);continue;}if(step===1){play(hh%2?name:mate,z,null,.7);continue;}
    z.part='休み';rest(step===2?z.a+barMs*.75:z.b);
  }
  rest(at(end+1));

  // 手で組んだ見せ場を重ねる: その小節の点を全部外してから置く(前後の半拍も空ける)
  const spread=l=>l.flatMap(p=>typeof p[0]==='string'?MOVES[p[0]](...p.slice(1)):[p]);
  if(hand){
    let done=-1;const wipe=(a,b,pre)=>{for(const c of CHANNELS)ch[c]=ch[c].filter(q=>q[0]<a-pre||q[0]>b+1);},sortAll=()=>{for(const c of CHANNELS)ch[c].sort((x,y)=>x[0]-y[0]);};
    for(const [k,n,what,arg] of hand.bars){
      const a=at(k),b=at(k+n),[kind,name]=what.split(':');
      if(kind==='top'){
        for(let i=spins.length-1;i>=0;i--)if(spins[i][0]<b+barMs*2&&spins[i][1]>a-barMs*2&&!spins[i][3])spins.splice(i,1);
        spins.push([a,b,name,true]);for(const z of bars)if(z.a<b&&z.b>a)z.part='手:'+TOPS[name].name;done=-1;continue;
      }
      // 前の小節も手で組んだ物なら、その終わりの形を残してつなげる(サビの入りと大きな動きは半拍前から動くので、その分だけ空ける)
      wipe(a,b,kind==='in'||kind==='big'?beat*.6:done===k?-1:beat*.45);done=k+n;for(let i=spins.length-1;i>=0;i--)if(spins[i][0]<b&&spins[i][1]>a)spins.splice(i,1);
      // 途中に差し込むので、置く先は別の箱に取ってから混ぜる
      const mine={};for(const c of CHANNELS)mine[c]=[];
      const p=(c,t,v)=>mine[c].push([t,v]),e={a,b,at:f=>a+(b-a)*f,q:beat,beat,bar:grid.bar,n:grid.bar,dir,L,k:Number(arg)||1,g:1,sky:false,h:1};if(typeof arg==='number'&&arg<0){e.k=-arg;e.dir=-dir;}
      const table=kind==='in'?ENTERS:kind==='big'?BIGS:kind==='part'?PARTS:null;
      if(kind==='pose')for(const [o,pose] of spread(arg))for(const c in pose)p(c,a+o*beat,pose[c]);else if(table)table[name].f(p,e);
      if(kind!=='pose')dir=-dir;for(const z of bars)if(z.k>=k&&z.k<k+n)z.part='手:'+(table?table[name].name:kind);
      for(const c of CHANNELS){if(!mine[c].length&&kind!=='pose')mine[c].push([a+(b-a)*(kind==='rest'?.5:.6),HOME[c]],[b-beat*.5,HOME[c]]);ch[c].push(...mine[c]);}
      sortAll();
    }
    if(hand.end)wipe(last+beat*.1,last+barMs*4,0);
    if(typeof hand.end==='string'){const room=(Number(chart.durationMs)||last+2400)-last-200;if(room>700)spins.push([last+beat*.4,last+beat*.4+Math.min(room-beat*.4,2600),hand.end,true,true]);}
    else if(hand.end){for(const [o,pose] of spread(hand.end))for(const c in pose)ch[c].push([last+o*beat,pose[c]]);sortAll();}
  }
  // 見せ場を置く(5つ目=曲の終わり。戻さずに止める)
  spins.sort((x,y)=>x[0]-y[0]);
  // 手で組んだ見せ場も、次のノーツの UPRIGHT_MS 前に終える
  for(const q of spins){const next=q[4]?null:list.find(n=>n.timeMs>=q[1]-1);if(next&&next.timeMs-q[1]<UPRIGHT_MS)q[1]=next.timeMs-UPRIGHT_MS;q[2]=fitTop(q[2],q[1]-q[0]);}
  for(const [a,b,kind,,ending] of spins){
    const stay=ending&&ENDING_STAY[kind],used={};for(const c in ch)ch[c]=ch[c].filter(q=>q[0]<a-beat*.5||q[0]>b+2);
    TOPS[kind].f((c,t,v)=>{if(stay&&!(t<=b))return;(used[c]=used[c]||[]).push([t,v]);},{t:f=>stay?(f>stay?1e12:a+(b-a)*.75*f/stay):a+(b-a)*f,dir,L,ms:b-a});dir=-dir;
    for(const c in ch){const h=HOME[c],q=used[c]||[];if(TOP_ONLY.includes(c)&&!q.length)continue;if(!q.length||q[0][0]>a+1)ch[c].push([a,h]);ch[c].push(...q);if(!q.length||(!stay&&q[q.length-1][0]<b-1))ch[c].push([b,h]);}
  }
  for(const c in ch)ch[c].sort((x,y)=>x[0]-y[0]);
  const pulse=Math.min(PULSE_MAX,L.pulse*T.pulse),beats=Float64Array.from({length:Math.ceil((last+4000)/4)},(_,i)=>game.sg.pulseAt(songId,grid,pulse,i*4)),pulseOf=t=>{const x=Math.max(0,t)/4,i=Math.floor(x);return i+1<beats.length?beats[i]+(beats[i+1]-beats[i])*(x-i):0;},tops=spins.map(([a,b,,,ending])=>[a,b,ending?1:0]);
  // 配る物のカメラと同じ姿勢(見せ場の外では、見せ場だけのチャンネルを使わない)
  const pose=t=>{const p={},on=tops.some(([a,b,ending])=>t>a&&(t<=b||ending));for(const c in ch)p[c]=valueAt(ch[c],t,HOME[c]);if(!on){p.spin=p.fly=p.split=0;p.flip=1;}p.zoom*=1+pulseOf(t);p.free=(1-Math.cos(p.spin*Math.PI/180))/2;return p;};
  const seen={};let eased=0,fast=0;for(let i=0;i<5;i++){const snaps=unsnap(ch),n=ease(game,list,ch,spins,pulseOf);eased+=n;if(i&&!n&&!snaps&&!fast)break;keepIn(game,{ch,tops,pose,from:at(first),to:last});fast=calm(game,{ch,list,tops,pose,seen});}
  keepIn(game,{ch,tops,pose,from:at(first),to:last});
  // 背景の色: 主の型の色から始めて、手で組んだ表に書いた小節で替える
  const looks=[main],fades=[];for(const [t,l,ms] of (hand&&hand.looks)||[]){if(!looks.includes(l))looks.push(l);fades.push([Math.round(at(t)),looks.indexOf(l),ms]);}
  return {ch,grid,spins,bars,pulse,looks,fades,eased,fast,main,sub,sign,big:bigBar,list,last};
};
module.exports={compose,ease,valueAt,pressMove,spotOf,laneOf,skyOf,endOf,CHANNELS,TOP_ONLY,UPRIGHT_MS,PRESS};

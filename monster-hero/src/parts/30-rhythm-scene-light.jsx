// ===== サビの盛り上がり「月が満ちる」と、曲の終わり「月蝕」(2026-12-22 社長の決め) =====
// 資料: docs/progress/beat/light-polish-2026-12-22/README.md
//
// ・描くのは叩いた時の光と同じ筆(30-rhythm-light-pen.jsx)。絵・板・層は足さない。ノーツより下に描く
// ・サビは、曲ごとの「盛り上がる区間」の表(RHYTHM_SONG_CLIMAX)と拍の表(RHYTHM_SONG_BEATS)から決める。譜面・点・判定には触れない
// ・サビで光らせるのは、道の縁(拍に合わせて脈打つ)と、道の外をのぼる光の粒、入る時に1回だけ縁の外を走る金の光だけ。道の中は光らせない(ノーツを見えにくくしない)
// ・まぶしさの決めごと: 画面全体の明るさを変えるのは、サビの直前・入る時・出る時だけ。拍に合わせて動くのは縁と粒だけで、速い曲では2拍に1回にして、1秒に3回より多く明滅させない
const RHYTHM_SCENE_LIGHT_IN_MS=260,RHYTHM_SCENE_LIGHT_OUT_MS=900;

// 曲の時刻 → いまの場面。返す入れ物は使い回す(毎コマ作らない)
//   has … この曲にサビの区間があるか / phase … ''(ふつう)/ 'pre'(サビの直前の1小節)/ 'high'(サビ)/ level 0〜1 / since … サビに入ってからの ms / pre 0〜1 / beat … 何拍め / at … 拍の中の位置 0〜1 / bar … 小節の拍数
const rhythmSceneLightState=()=>{
  const s={has:false,phase:'',level:0,since:-1,pre:0,beat:0,at:0,bar:4,beatMs:500};
  // 区間と拍の表は、曲が替わった時に1回だけ引く
  let song=null,spans=[],grid=null;
  return (songId,t)=>{
    if(song!==songId){song=songId;spans=(typeof RHYTHM_SONG_CLIMAX!=='undefined'&&RHYTHM_SONG_CLIMAX[songId])||[];grid=typeof rhythmSongBeatGrid==='function'?rhythmSongBeatGrid(songId):null;}
    s.has=spans.length>0;s.phase='';s.level=0;s.since=-1;s.pre=0;s.beatMs=grid&&grid.beatMs>0?grid.beatMs:500;s.bar=grid&&grid.bar>0?grid.bar:4;
    const p=(t-(grid?rhythmBeatZeroAt(grid,t):0))/s.beatMs;s.beat=Math.floor(p);s.at=p-s.beat;
    for(let i=0;i<spans.length;i++){
      const a=Number(spans[i][0]),b=Number(spans[i][1]),k=Math.max(.55,Math.min(1,Number(spans[i][2])||1)),lead=Math.min(1700,s.beatMs*s.bar);
      if(t>=a&&t<b+RHYTHM_SCENE_LIGHT_OUT_MS){s.phase=t<b?'high':'';s.since=t-a;s.level=k*Math.min(1,(t-a)/RHYTHM_SCENE_LIGHT_IN_MS)*(t<b?1:1-(t-b)/RHYTHM_SCENE_LIGHT_OUT_MS);break;}
      if(t>=a-lead&&t<a){s.phase='pre';s.pre=1-(a-t)/lead;break;}
    }
    return s;
  };
};

// 背景の明るさ: ふつうの所をほんの少し落とし、直前でもう1段落として、サビで全開(前と同じ明るさ)にする。今ある背景の絵の濃さだけを、場面が変わる時に動かす
// ★絵が最初から別の層になっている時(data-eclipse-move = 視点が動く設定・ふつうの設定)だけ。ほかの時に濃さを動かすと、層が1枚増える
const RHYTHM_SCENE_LIGHT_CSS=`[data-eclipse-move][data-rhythm-scene-light="low"] [data-eclipse-scene]{opacity:.92;transition:opacity .9s ease-out}
[data-eclipse-move][data-rhythm-scene-light="pre"] [data-eclipse-scene]{opacity:.76;transition:opacity 1.1s ease-in}
[data-eclipse-move][data-rhythm-scene-light="high"] [data-eclipse-scene]{opacity:1;transition:opacity .28s ease-out}`;

const rhythmCreateSceneLight=pen=>{
  const out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v;
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  // 粒ごとに変わらない乱数は、先に計算しておく。道の縁の色(左 = 水色・右 = 桃)と、サビの金・月の白
  const RV=[3,7,11,13].map(k=>Float32Array.from({length:28},(_,i)=>rnd(k,i))),L=rhythmLightInk('#6fe3ff','#1b7bff'),R=rhythmLightInk('#ff9be0','#c33bd8'),GOLD=rhythmLightInk('#ffe08a','#ff9a2e'),MOON=rhythmLightInk('#d7e6ff','#6f8dff'),RUSH=rhythmLightInk('#ffc23d','#ff8a12'),RUSH_MS=1000;
  let W=0,H=0,line=0,k=1,l0=0,l1=0,r0=0,r1=0;
  // 道の左右の縁の x(y の1次式)。係数は1コマに1回だけ計算する
  const xl=y=>l0+l1*y,xr=y=>r0+r1*y;
  // のぼる粒。粒ごとに変わらない数字は先に計算しておき(MOTE = 1周の速さ・はじめの位置・大きさ)、横位置は1周するごとに1回だけ決める(cell … 何周めか / seat … その時の横位置 0〜1)
  const MOTES=24,MOTE=Float32Array.from({length:MOTES*3},(_,n)=>{const i=Math.floor(n/3);return n%3===0?1/(2100+900*RV[0][i]):n%3===1?RV[1][i]:2.8+4*RV[2][i];}),cell=new Float64Array(MOTES).fill(NaN),seat=new Float32Array(MOTES);
  // 縁に沿った短い光。p0〜p1 は奥 0 → 手前 1(遠近に合わせて、手前ほど速い)
  const depth=p=>H*(.1+.9*p*p);
  const along=(index,side,p0,p1,h0,h1,g0,g1)=>{const y0=depth(p0),y1=depth(p1),x=side<0?xl:xr;pen.ink(side<0?L:R);pen.beam(index,x(y0),y0,h0*(.25+.75*p0*p0)*k,x(y1),y1,h1*(.25+.75*p1*p1)*k,g0,g1);};
  // 縁から外側へだけ広がる光(道の中は塗らない)
  const glowOut=(side,p0,p1,w0,w1,g0,g1)=>{const y0=depth(p0),y1=depth(p1),x=side<0?xl:xr;pen.ink(side<0?L:R);pen.side(x(y0),y0,side*w0*k,x(y1),y1,side*w1*k,g0,g1);};
  const goldOut=(side,p0,p1,w0,w1,g0,g1)=>{const y0=depth(p0),y1=depth(p1),x=side<0?xl:xr;pen.ink(RUSH);pen.side(x(y0),y0,side*w0*k,x(y1),y1,side*w1*k,g0,g1);};
  // 道の外側にただよう粒の場所(左右の三角の空き)
  const outside=(side,q,y)=>side<0?Math.max(6*k,xl(y)-(10+q*92)*k):Math.min(W-6*k,xr(y)+(10+q*92)*k);
  // 拍に合わせた明るさ(拍の頭で1・すぐ下がる)。速い曲では2拍に1回
  const pulse=s=>{const n=((s.beat%s.bar)+s.bar)%s.bar,p=s.beatMs<400?(n%2+s.at)/2:s.at;return Math.exp(-p*(s.beatMs<400?5:3.4));};
  return {
    // size.edges … 道の左の縁の奥 x・y、手前 x・y、右の縁の奥 x・y、手前 x・y。still … 動く粒を出さない(端末の「動きを減らす」設定)
    draw(s,t,size,still){
      const E=size.edges;W=size.W;H=size.H;line=size.line;k=size.k;l1=(E[2]-E[0])/((E[3]-E[1])||1);l0=E[0]-l1*E[1];r1=(E[6]-E[4])/((E[7]-E[5])||1);r0=E[4]-r1*E[5];const g=s.level;
      if(s.phase==='pre'){// 直前: 光の粒が、道の外から判定線の両はしへ集まる
        if(still)return;
        for(let i=0;i<20;i++){const side=i%2?1:-1,c=t/(620+260*RV[0][i])+RV[1][i],v=c-Math.floor(c),q=rnd(Math.floor(c)*17+i,i),x1=side<0?xl(line):xr(line),y0=line-(60+430*q)*k,x0=outside(side,q,y0)+side*20*k,e=v*v,z=(6.5-2.6*v)*k;pen.ink(i%3?MOON:GOLD);pen.dot(1,x0+(x1-x0)*e,y0+(line-y0)*e,z,z,s.pre*Math.sin(Math.PI*Math.min(1,v*1.05)));}
        for(let side=-1;side<2;side+=2){const x=side<0?xl(line):xr(line),r=(10+24*s.pre)*k;pen.ink(MOON);pen.dot(0,x,line,r,r*.8,s.pre*s.pre*.9);}
        return;}
      if(!(g>.01))return;
      if(still){for(let side=-1;side<2;side+=2)along(0,side,.1,1,3,8,.12*g,.7*g);return;}
      const b=pulse(s),run=s.since<420?out(clamp(s.since/420)):1;// 入る時は、縁の光が奥から手前へ走る
      for(let side=-1;side<2;side+=2){
        const w1=22+16*b,h1=8+5.5*b,ga=(.6+.4*b)*g,la=(.72+.28*b)*g;glowOut(side,.3,Math.max(.31,run),4,w1,.22*g,ga);along(0,side,.14,Math.max(.15,run),3.2,h1,.16*g,la);
        if(run<.97){glowOut(side,run,Math.min(1,run+.1),w1,w1*.7,ga,0);along(0,side,run,Math.min(1,run+.1),h1,h1*.5,la,0);}// 走る光の先は、薄く消す
        for(let i=0;i<2;i++){const p=((s.beat%2+s.at)/2+i/2)%1;along(0,side,Math.max(0,p-.15),p,3,13,0,Math.sin(Math.PI*Math.min(1,p*1.08))*g);}
      }
      // 道の外を、光の粒がのぼり続ける。3つに1つは金で、またたく
      const zk=k*(.8+.45*b),sway=t/700,blink=t/130;
      for(let i=0;i<MOTES;i++){const o=i*3,c=t*MOTE[o]+MOTE[o+1],n=Math.floor(c),v=c-n;if(cell[i]!==n){cell[i]=n;seat[i]=rnd(n*31+i,i);}
        const left=i%2===0,y=line*(1.02-.86*v),d=(10+seat[i]*92)*k,x=(left?Math.max(6*k,xl(y)-d):Math.min(W-6*k,xr(y)+d))+Math.sin(sway+i)*6*k,z=MOTE[o+2]*zk,a=Math.sin(Math.PI*v)*g;
        if(i%3===0){pen.ink(GOLD);pen.star(x,y,z*2.2,z*2.6,a*(.65+.35*Math.sin(blink+i*2)));}else{pen.ink(left?L:R);pen.dot(1,x,y,z,z*1.25,a*.95);}}
      // 入る時の1回だけ: 金の光が、左右の縁の外側だけを奥から手前へ走り、通ったあとの縁が外へ向けて金にともって消える
      // (前は金の波が道を横切っていた。横長の光が降ってくるので、ノーツと紛らわしい。2026-12-26 r1226-103 社長。道の中には何も出さない)
      if(s.since>=0&&s.since<RUSH_MS){const h=out(clamp(s.since/460)),fade=1-clamp((s.since-380)/(RUSH_MS-380)),tip=1-clamp((s.since-400)/160);
        for(let side=-1;side<2;side+=2){goldOut(side,.02,Math.max(.03,h),12,74,0,.95*fade*g);
          if(tip>0){goldOut(side,Math.max(0,h-.2),h,16,120,0,tip*g);goldOut(side,h,Math.min(1.02,h+.05),120,40,tip*g,0);const y=depth(h),z=(.3+.7*h*h)*k;pen.ink(MOON);pen.star((side<0?xl(y):xr(y))+side*16*z,y,15*z,34*z,tip*g);}}}
      // 入る時: 判定線の両はしから、粒がいっせいに吹き上がる
      if(s.since>=0&&s.since<900)for(let i=0;i<26;i++){const side=i%2?1:-1,w=clamp((s.since-60*RV[3][i])/(560+300*RV[2][i]));if(!(w>0&&w<1))continue;const x=(side<0?xl(line):xr(line))+side*(12+RV[0][i]*46)*k,y=line-(40+390*RV[1][i])*k*out(w),z=(4.4+4.6*RV[3][i])*k*(1-.55*w);pen.ink(i%3?GOLD:MOON);if(i%3===0)pen.star(x,y,z*2.3,z*3,(1-w)*g);else pen.dot(1,x,y,z,z*1.5,Math.pow(1-w,.7)*g);}
    },
  };
};

// ===== 曲の終わり「月蝕」 =====
// 段: am = ALL MARVELOUS / ae = ALL EXCELLENT / fc = FULL COMBO / clear = ふつうのクリア / fail = 失敗。押せばいつでも結果へ進む
// 光の色は、結果の円盤石の縁にそろえる(虹 / 水色 / 金 / 色なしの白 / 灰色)。最後の 0.4 秒で、光が円盤石の止まる場所へ集まる(失敗は集まらずに沈む)
// 長さ(ms)。前のお祝いは 1800、ふつうのクリアと失敗は 0(すぐ結果)だった。結果が出るのを1秒ほどより遅くしない(2026-12-22 社長の OK の条件)
const RHYTHM_FINALE_MS=Object.freeze({am:2600,ae:2200,fc:2000,clear:1000,fail:1100});
// ふつうのクリアと失敗は、同じ動きを早回しで見せる(何倍か)
const RHYTHM_FINALE_PACE=Object.freeze({clear:1.35,fail:1.5});
const RHYTHM_FINALE_TITLES=Object.freeze({fc:'FULL COMBO!',ae:'ALL EXCELLENT!!',am:'ALL MARVELOUS!!',clear:'CLEAR',fail:'FAILED'});
const rhythmFinaleTierOf=result=>!result?'clear':result.cleared===false?'fail':rhythmCelebrateTierOf(result)||'clear';
// 題の字。フルコンボ以上は今の字のまま、ふつうのクリアは白・失敗は灰色で落ちてくる
// 動きを減らす設定の端末でも、お祝いの題は前からの決まりどおり止めない。止めるのは、新しく足した光(drawFinale の still)と、失敗の題が落ちる動きだけ
const RHYTHM_FINALE_CSS=`[data-rhythm-finale][data-tier="clear"] [data-rhythm-celebrate-slam]{font-size:min(52px,13cqw);letter-spacing:.06em;background:linear-gradient(180deg,#fff 0%,#eaf1ff 52%,#b9ccff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 8px rgba(2,6,23,.9)) drop-shadow(0 0 20px rgba(150,180,255,.6))}
[data-rhythm-finale][data-tier="fail"] [data-rhythm-celebrate-slam]{font-size:min(48px,12cqw);letter-spacing:.08em;background:linear-gradient(180deg,#cfd5e6 0%,#8b94b2 55%,#59627f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 8px rgba(2,6,23,.95));animation:mhRhythmFinaleDrop .7s cubic-bezier(.3,1.2,.5,1) .12s both}
@keyframes mhRhythmFinaleDrop{0%{transform:translateY(-34px) rotate(-3deg);opacity:0}45%{opacity:1}70%{transform:translateY(6px) rotate(2deg)}100%{transform:translateY(0) rotate(1deg);opacity:1}}
@media (prefers-reduced-motion:reduce){[data-rhythm-finale][data-tier="fail"] [data-rhythm-celebrate-slam]{animation:none}}`;
// 結果の円盤石が止まる場所(中心と半径・画面の左上から。42-refresh-f.jsx の .rfb-disc を測った値から、間の大きさは比で出す)
// その画面がまだ公開前のとき・toDisc が false(マルチ・レイド・ダンジョン = 結果の形が違う)のときは、集める先が無いので、その場で少し広がって消える
const rhythmFinaleGoal=(W,H,toDisc)=>{if(toDisc===false||typeof document==='undefined'||!document.documentElement.hasAttribute('data-mh-refresh'))return {x:W/2,y:H*(W>H?.46:.42),r:Math.min(W,H)*.43};
  const wide=W>H,mix=(a,b,u)=>a+(b-a)*Math.max(0,Math.min(1.25,u)),u=wide?(W-568)/(844-568):(W-320)/(390-320);
  return wide?{x:mix(120,163,u),y:mix(58,78,u),r:mix(52,70,u)}:{x:mix(129,180,u),y:mix(62,90,u),r:mix(56,80,u)};};

const rhythmCreateFinaleLight=pen=>{
  const TAU=Math.PI*2,out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v,io=u=>u*u*(3-2*u);
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const RB=['#ff8fa6','#ffd86e','#a9f58c','#74e4ff','#c4a2ff','#ffa2e4'].map((c,i,l)=>rhythmLightInk(c,l[(i+1)%6])),GOLD=rhythmLightInk('#ffd65c','#ff8a1e'),AQUA=rhythmLightInk('#a8ecff','#2f9bff'),MOON=rhythmLightInk('#eef3ff','#8ea6e8'),GRAY=rhythmLightInk('#7f88a6','#343b59',.9),DIM=rhythmLightInk('#6d7694','#2a3050'),NIGHT=rhythmLightInk('#04030f','#000000',1),STONE=rhythmLightInk('#0c0a22','#05040f',1);
  // 段ごとの色: i 番目の光の色
  const inkOf=(tier,i)=>tier==='am'?RB[i%6]:tier==='ae'?(i%3===2?GOLD:AQUA):tier==='fc'?(i%4===3?MOON:GOLD):tier==='clear'?MOON:GRAY;
  const RANK={am:4,ae:3,fc:2,clear:1,fail:0};
  // 縁・レーンの x(奥 0 → 手前 1 の高さ y での値)
  let W=0,H=0,line=0,k=1,E=null;const edge=(o,y)=>E[o]+(E[o+2]-E[o])*(y-E[o+1])/((E[o+3]-E[o+1])||1),lane=(q,y)=>edge(0,y)+(edge(4,y)-edge(0,y))*q;
  const midY=()=>H*(W>H?.46:.42);

  // 失敗: 縁の光が手前から消え、判定線がまん中から割れて、かけらが落ちる。暗い月はひび割れて沈む
  const fail=t=>{
    const u=clamp(t/520),cx=W/2,cy=H*(W>H?.42:.4),R=Math.min(W,H)*.25;for(const o of [0,4]){const y0=H*(1-io(u)*.98);pen.ink(DIM);pen.beam(0,edge(o,0),0,1.2*k,edge(o,y0),y0,7*k,.1,.85*(1-u*.5));}
    const s=clamp((t-160)/1250),y=cy+(line-cy+R*.6)*s*s,g=clamp(t/200)*clamp((1-s)*1.9);
    if(g>0){pen.ink(DIM);pen.dot(2,cx,y,R*1.5,R*1.5,g*.55);pen.ink(STONE);pen.dot(3,cx,y,R*1.04,R*1.04,g);pen.ink(GRAY);pen.ring(0,cx,y,R,R,4.4*k,4.4*k,g);
      const e=clamp((t-140)/220),z=[[.18,-1],[-.08,-.42],[.2,-.02],[-.14,.46],[.06,1]];pen.ink(MOON);for(let i=0;i<4;i++){const q=clamp(e*4-i);if(q>0)pen.beam(1,cx+z[i][0]*R,y+z[i][1]*R*.97,2*k,cx+(z[i][0]+(z[i+1][0]-z[i][0])*q)*R,y+(z[i][1]+(z[i+1][1]-z[i][1])*q)*R*.97,1.3*k,g*.8,g*.8);}}
    const v=clamp((t-60)/900),a=lane(0,line),b=lane(1,line),m=(a+b)/2,half=(b-a)/2,g2=clamp((1450-t)/500);pen.ink(GRAY);
    for(const q of [-1,1]){const an=q*(.1+.55*v*v)*clamp(t/120),x1=m+q*(half+10*k*v),y1=line+(20+190*v)*k*v;pen.beam(0,x1-q*Math.cos(an)*half*.94,y1+q*Math.sin(an)*half*.94,6*k,x1,y1,4.2*k,g2,g2*.8);}
    for(let i=0;i<18;i++){const r=rnd(7,i),r2=rnd(17,i),q=(i+.5+(r-.5)*.9)/18,w=(t-70-Math.abs(q-.5)*620-r*90)/(720+460*r2);if(!(w>0&&w<1))continue;const x=a+(b-a)*q+(q-.5)*90*k*w,py=line-(34+74*r2)*k*Math.sin(Math.min(1,w*2)*Math.PI/2)*(1-w)+(130+230*r)*k*w*w,z=(5+15*r2*r2+4*r)*k*(1-.25*w),an=(r-.5)*9*w+r2*6,c=Math.cos(an),sn=Math.sin(an);
      pen.ink(GRAY);pen.beam(3,x-c*z*.8,py-sn*z*.8,z*.5,x+c*z*.8,py+sn*z*.8,z*(.2+.3*r),Math.min(1,(1-w)*1.8)*.95,Math.min(1,(1-w)*1.8)*.95);}
  };

  // 道がともり、暗い月がのぼる。月のまわりに光の冠が燃え、縁に強い光が走る
  const eclipse=(tier,t,ms,D)=>{
    const n=RANK[tier],q=clamp((t-(ms-420))/420),cx=W/2,cy=midY(),lanes=6;
    // 1) 手前から奥へ、レーンが順にともる
    for(let i=0;i<lanes;i++){const d=60+Math.abs(i-2.5)*70,u=clamp((t-d)/300),z=u*clamp(1-(t-d-520)/620);if(!(z>.01))continue;const y=line-line*.93*out(u),c=(i+.5)/lanes,w=(lane((i+1)/lanes,line)-lane(i/lanes,line))*.42,w2=(lane((i+1)/lanes,y)-lane(i/lanes,y))*.42;pen.ink(inkOf(tier,i));pen.beam(n>1?4:2,lane(c,line),line+4*k,w,lane(c,y),y,Math.max(1.5*k,w2),z*(n>1?1:.6),.04);}
    if(t<620){const u=t/620,w=(lane(1,line)-lane(0,line))*(.55+.6*out(u));pen.ink(inkOf(tier,0));pen.dot(2,cx,line,w*.62,(26+8*n)*k*(1-.6*u),1-u);pen.lens(0,cx,line,w*.6,(9+2.5*n)*k*(1-.6*u),1,0,1-u);}
    // 2) 暗い月と、光の冠
    const up=out(clamp((t-150)/520)),R0=Math.min(W,H)*[0,.21,.3,.33,.36][n];
    if(up>0){const x=cx+(D.x-cx)*io(q),y=line+(cy-line)*up+(D.y-cy)*io(q),R=(24*k+(R0-24*k)*up)*(1-q)+D.r*q,g=Math.min(1,up*2)*(q>.9?1-(q-.9)/.1:1),open=out(clamp((t-430)/420)),flare=[0,20,46,56,70][n]*k*open*(1-q*.82),m=[0,20,34,38,44][n];
      if(tier==='am')for(let i=0;i<6;i++){const a=(i+.5)*TAU/6+t/5200;pen.ink(RB[i]);pen.dot(2,x+Math.cos(a)*R*.95,y+Math.sin(a)*R*.95,R*.85,R*.85,g*.8*open);}
      else{pen.ink(inkOf(tier,1));pen.dot(2,x,y,R*(1.5+.35*open),R*(1.5+.35*open),g*[0,.6,1,1][n]);}
      // 暗い月を先に描き、冠は輪の外だけに出す
      pen.ink(STONE);pen.dot(3,x,y,R*1.04,R*1.04,g);
      for(let i=0;i<m;i++){const r=rnd(41,i),a=(i+.6*r)/m*TAU+t/5200,l=(10*k+flare*(.3+1.1*r*r))*(.8+.2*Math.sin(t/150+i*2.4)),c=Math.cos(a),s=Math.sin(a),w=R*TAU/m*(.55+.35*rnd(43,i));pen.ink(tier==='am'?RB[Math.floor((((i+.6*r)/m*6)%6+6)%6)]:inkOf(tier,i));pen.beam(5,x+c*R,y+s*R,w,x+c*(R+l),y+s*(R+l),w*.25,g,0);}
      const h=(n>1?6.4:4.2)*k;if(tier==='am')for(let i=0;i<6;i++){pen.ink(RB[i]);pen.arc(0,x,y,R,R,h,h,i*TAU/6+t/5200,(i+1)*TAU/6+t/5200,9,g);}else{pen.ink(inkOf(tier,0));pen.ring(0,x,y,R,R,h,h,g);}
      // 縁の強い光(ダイヤモンドリング)。ALL MARVELOUS は3つ続けて
      if(n>1)for(let i=0;i<(n>3?3:1);i++){const v=(t-600-i*230)/(760+n*60);if(!(v>0&&v<1))continue;const a=-.85+i*TAU/3,z=v<.12?v/.12:Math.pow(1-(v-.12)/.88,1.3),px=x+Math.cos(a)*R,py=y+Math.sin(a)*R;pen.ink(tier==='am'?RB[i*2]:inkOf(tier,0));pen.dot(0,px,py,40*k*z,40*k*z,1);pen.star(px,py,(150+20*n)*k*(.35+.65*z),(112+14*n)*k*(.35+.65*z),Math.min(1,z*1.5));}}
    // 3) 線から光の粒が吹き上がる → 4) ゆっくりふる
    const burst=[0,9,20,28,38][n];for(let i=0;i<burst;i++){const r=rnd(3,i),r2=rnd(13,i),r3=rnd(23,i),u=(t-90-r*260)/(900+500*r2);if(!(u>0&&u<1))continue;const a=(i+.5)/burst*2-1,px=cx+a*W*.46*(.35+.65*out(u))+(r-.5)*30*k,py=line-line*(.42+.44*r2)*(1-Math.pow(1-u,2))+H*.3*u*u,z=(9+12*r3)*k*(.65+.35*Math.sin(t/60+i));pen.ink(inkOf(tier,i));pen.star(px+(D.x-px)*io(q),py+(D.y-py)*io(q),z,z*1.15,Math.min(1,u*7)*Math.pow(1-u,.6)*(1-q*.4));}
    const fall=[0,0,8,16,30][n];for(let i=0;i<fall;i++){const r=rnd(5,i),r2=rnd(15,i),u=(t-700-r*700)/1500;if(!(u>0&&u<1))continue;const z=(9+13*r2)*k*(.6+.4*Math.sin(t/70+i*2)),px=W*(.04+.92*rnd(25,i))+Math.sin(t/400+i)*8*k,py=H*(-.03+.75*u);pen.ink(inkOf(tier,i));pen.star(px+(D.x-px)*io(q),py+(D.y-py)*io(q),z,z*1.2,Math.sin(Math.PI*u)*(1-q*.4));}
    if(q>.8){const u=(q-.8)/.2;pen.ink(inkOf(tier,0));pen.star(D.x,D.y,D.r*(1.1+1.1*u),D.r*(.8+.8*u),Math.sin(Math.PI*u));}
  };
  return {
    // still(動きを減らす設定・演出「最小」)では、判定線の光と輪を止めた形で出すだけ
    draw(tier,t,size,still,toDisc){
      W=size.W;H=size.H;line=size.line;k=size.k;E=size.edges;const pace=RHYTHM_FINALE_PACE[tier]||1,ms=(RHYTHM_FINALE_MS[tier]||1500)*pace;t*=pace;const g=.5*clamp(t/220);
      pen.ink(NIGHT);pen.fill(0,0,W,H,g*(tier==='fail'?1.35:1),g*(tier==='fail'?1.2:.8));
      if(still){const a=clamp(t/200)*clamp((ms-t)/300);pen.ink(inkOf(tier,0));pen.lens(0,W/2,line,W*.44,16*k,1,0,a);if(tier!=='fail'){const R=Math.min(W,H)*.3;pen.ink(STONE);pen.dot(3,W/2,midY(),R,R,a);pen.ink(inkOf(tier,0));pen.ring(0,W/2,midY(),R,R,5*k,5*k,a);}return;}
      if(tier==='fail')fail(t);else eclipse(tier,t,ms,rhythmFinaleGoal(W,H,toDisc));
    },
  };
};

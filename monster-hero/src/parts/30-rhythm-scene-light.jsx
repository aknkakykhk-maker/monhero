// ===== サビの盛り上がりと、曲の終わりの光(見本・2026-12-22 社長「演奏画面の強化は他にないの？」→ 選択) =====
// 資料: docs/progress/beat/hit-light-2026-12-22/README.md
//
// ・描くのは叩いた時の光と同じ部品(30-rhythm-hit-light.jsx の筆)。絵・板・層は足さない。ノーツより下に描く
// ・サビは、曲ごとの「盛り上がる区間」の表(RHYTHM_SONG_CLIMAX)と拍の表(RHYTHM_SONG_BEATS)から決める。譜面・点・判定には触れない
// ・印 mh_rhythm_scene_light_proto_v1('a' = 月が満ちる / 'b' = 刃が走る)。既定は切。演出量「最小」・軽量モードでは出さない
// ・まぶしさの決めごと: 画面全体の明るさを変えるのは、サビに入る時と出る時だけ。拍に合わせて動くのは、道の縁の細い光だけ
const RHYTHM_SCENE_LIGHT_KEY='mh_rhythm_scene_light_proto_v1';
const RHYTHM_SCENE_LIGHT_CHOICES=Object.freeze([['','いまのまま'],['a','A 月が満ちる'],['b','B 刃が走る']]);
const rhythmSceneLightPreference=()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(RHYTHM_SCENE_LIGHT_KEY):'';return v==='a'||v==='b'?v:'';}catch(e){return '';}};
const rhythmSceneLightSetPreference=value=>{const next=value==='a'||value==='b'?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_SCENE_LIGHT_KEY,next);else localStorage.removeItem(RHYTHM_SCENE_LIGHT_KEY);}}catch(e){}return next;};
// サビへ入る前にためる長さ(小節)・入る時・出る時の長さ(ms)
const RHYTHM_SCENE_LIGHT_IN_MS=260,RHYTHM_SCENE_LIGHT_OUT_MS=900;

// 曲の時刻 → いまの場面。返す入れ物は使い回す(毎コマ作らない)
//   phase … ''(ふつう)/ 'pre'(サビの直前の1小節)/ 'high'(サビ)/ level 0〜1 / since … サビに入ってからの ms / pre 0〜1 / beat … 何拍め / at … 拍の中の位置 0〜1 / bar … 小節の拍数
const rhythmSceneLightState=()=>{
  const s={phase:'',level:0,since:-1,until:0,pre:0,beat:0,at:0,bar:4,beatMs:500,last:false};
  return (songId,t)=>{
    const spans=(typeof RHYTHM_SONG_CLIMAX!=='undefined'&&RHYTHM_SONG_CLIMAX[songId])||[],grid=typeof rhythmSongBeatGrid==='function'?rhythmSongBeatGrid(songId):null;
    s.phase='';s.level=0;s.since=-1;s.pre=0;s.last=false;s.beatMs=grid&&grid.beatMs>0?grid.beatMs:500;s.bar=grid&&grid.bar>0?grid.bar:4;
    const p=(t-(grid?rhythmBeatZeroAt(grid,t):0))/s.beatMs;s.beat=Math.floor(p);s.at=p-s.beat;
    for(let i=0;i<spans.length;i++){
      const a=Number(spans[i][0]),b=Number(spans[i][1]),k=Math.max(.55,Math.min(1,Number(spans[i][2])||1)),lead=Math.min(1700,s.beatMs*s.bar);
      if(t>=a&&t<b+RHYTHM_SCENE_LIGHT_OUT_MS){s.phase=t<b?'high':'';s.since=t-a;s.until=b-t;s.level=k*Math.min(1,(t-a)/RHYTHM_SCENE_LIGHT_IN_MS)*(t<b?1:1-(t-b)/RHYTHM_SCENE_LIGHT_OUT_MS);s.last=i===spans.length-1;break;}
      if(t>=a-lead&&t<a){s.phase='pre';s.pre=1-(a-t)/lead;break;}
    }
    return s;
  };
};

// 背景の明るさ: ふつうの所を少し落とし、サビで全開にする。層は増やさず、今ある背景の絵の濃さだけを、場面が変わる時に動かす
const RHYTHM_SCENE_LIGHT_CSS=`[data-rhythm-scene-light] [data-eclipse-scene]{opacity:.8;transition:opacity .9s ease-out}
[data-rhythm-scene-light="pre"] [data-eclipse-scene]{opacity:.62;transition:opacity 1.1s ease-in}
[data-rhythm-scene-light="high"] [data-eclipse-scene]{opacity:1;transition:opacity .28s ease-out}`;

const rhythmCreateSceneLight=(id,pen)=>{
  const C=RHYTHM_HIT_LIGHT_ATLAS.cells,S=RHYTHM_HIT_LIGHT_ATLAS.strips,TAU=Math.PI*2,out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v;
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  // 道の縁の色(左 = 水色・右 = 桃)と、サビの金・最後のサビの白金
  const L=rhythmHitLightInk('#6fe3ff','#1b7bff'),R=rhythmHitLightInk('#ff9be0','#c33bd8'),GOLD=rhythmHitLightInk('#ffe08a','#ff9a2e'),MOON=rhythmHitLightInk('#d7e6ff','#6f8dff');
  let W=0,H=0,line=0,k=1,E=null;
  const edge=(o,y)=>E[o]+(E[o+2]-E[o])*(y-E[o+1])/((E[o+3]-E[o+1])||1),xl=y=>edge(0,y),xr=y=>edge(4,y);
  // 縁に沿った短い光。p0〜p1 は奥 0 → 手前 1(遠近に合わせて、手前ほど速い)
  const depth=p=>H*(.1+.9*p*p);
  const along=(strip,side,p0,p1,h0,h1,g0,g1)=>{const y0=depth(p0),y1=depth(p1),x=side<0?xl:xr;pen.ink(side<0?L:R);pen.beam(strip,x(y0),y0,h0*(.25+.75*p0*p0)*k,x(y1),y1,h1*(.25+.75*p1*p1)*k,g0,g1);};
  // 道の外側にただよう粒の場所(左右の三角の空き)
  const outside=(i,side,q,y)=>side<0?Math.max(6*k,xl(y)-(10+q*92)*k):Math.min(W-6*k,xr(y)+(10+q*92)*k);

  // ── A 月が満ちる: 奥から光の波が来て、縁に光が流れ続ける。道の外に、光の粒がゆっくり昇る ──
  const A=(s,t)=>{
    const g=s.level;
    if(s.phase==='pre'){for(let i=0;i<10;i++){const v=((t/900+rnd(5,i))%1),p=1-v*v,side=i%2?1:-1,y=depth(p*.92);pen.ink(MOON);pen.sprite(C.dot,(side<0?xl(y):xr(y))-side*(6+26*rnd(9,i))*(1-v)*k,y,9*k*(1-.6*v),15*k*(1-.5*v),0,s.pre*Math.sin(Math.PI*v)*.9);}return;}
    if(!(g>.01))return;
    for(const side of [-1,1]){along(S[0],side,.12,1,4,9,.05*g,.62*g);for(let i=0;i<3;i++){const p=((s.beat%2+s.at)/2+i/3)%1;along(S[0],side,Math.max(0,p-.13),p,3,11,0,Math.sin(Math.PI*Math.min(1,p*1.08))*g);}}
    // 小節の頭: 判定線の両はしに波紋
    const u=((s.beat%s.bar)+s.at)*s.beatMs/520;if(u<1)for(const side of [-1,1]){const x=side<0?xl(line):xr(line),rx=(16+46*out(u))*k;pen.ink(side<0?L:R);pen.ring(S[1],x,line,rx,rx*.28,4.4*k*(1-.5*u),2*k,(1-u)*g*.95,.5);}
    for(let i=0;i<14;i++){const side=i%2?1:-1,c=t/(2300+900*rnd(3,i))+rnd(7,i),v=c-Math.floor(c),q=rnd(Math.floor(c)*31+i,i),y=line*(.98-.72*v),z=(3.6+5.4*rnd(11,i))*k*(.75+.25*Math.sin(t/110+i));pen.ink(i%3===0?GOLD:side<0?L:R);pen.sprite(C.star,outside(i,side,q,y)+Math.sin(t/700+i)*5*k,y,z*2.4,z*2.4,0,Math.sin(Math.PI*v)*g*.95);}
    // サビの頭: 光の波が奥から手前へ走り、判定線で横いっぱいに広がる
    if(s.since>=0&&s.since<760){const e=s.since/380;
      if(e<1){const y=H*(.1+(line/H-.1)*Math.pow(e,1.9)),a=xl(y),b=xr(y),th=(3+11*e)*k;pen.ink(GOLD);pen.beam(S[0],a,y,th,b,y,th,.55+.45*e,.55+.45*e);pen.beam(S[3],a,y-th*1.2,th*3.4,b,y-th*1.2,th*3.4,.6*e,.6*e);}
      else{const v=(s.since-380)/380,cx=(xl(line)+xr(line))/2,rx=(xr(line)-xl(line))*(.3+.5*out(v));pen.ink(GOLD);pen.ring(S[1],cx,line,rx,rx*.2,9*k*(1-.6*v),4*k,(1-v)*g,.45);pen.sprite(C.lens,cx,line,rx*2.1,44*k*(1-.6*v),0,(1-v)*g);}
    }
  };

  // ── B 刃が走る: 縁に固い光の線。拍ごとに刃が奥から手前へ走り、小節の頭で道の外を斬る ──
  const Bl=(s,t)=>{
    const g=s.level;
    if(s.phase==='pre'){for(const side of [-1,1])along(S[2],side,.05,.05+.95*s.pre,1.4,1.9,.0,.55*s.pre);return;}
    if(!(g>.01))return;
    for(const side of [-1,1])along(S[2],side,.06,1,1.6,4.4,.35*g,.95*g);
    for(const side of [-1,1]){const p=(s.at+(side>0?.5:0))%1,y=depth(p),y2=depth(Math.max(0,p-.05)),x=side<0?xl:xr,a=Math.atan2(x(y)-x(y2),-(y-y2))+Math.PI;pen.ink(side<0?L:R);const z=(.3+.7*p*p)*k;along(S[4],side,Math.max(0,p-.24),p,1,9,0,.7*g*Math.sin(Math.PI*p));pen.sprite(C.needle,x(y),y,17*z,104*z,a,g*Math.min(1,Math.sin(Math.PI*p)*1.7));}
    const b=(s.beat%s.bar)+s.at,u=b*s.beatMs/300;
    if(u<1){const z=u<.35?1:Math.pow(1-(u-.35)/.65,1.2),e=out(clamp(u/.3)),n=Math.floor(s.beat/s.bar);for(const side of [-1,1])for(let i=0;i<2;i++){const y=line*(.34+.3*i+.1*rnd(n,i+(side>0?4:0))),x=outside(i,side,.42,y),l=(74+30*i)*k*e;pen.ink(i?(side<0?L:R):GOLD);pen.beam(S[2],x,y,4.6*k*z,x+side*l*.5,y-l*.9,.3,g,g);pen.beam(S[2],x,y,4.6*k*z,x-side*l*.5,y+l*.9,.3,g,g);}}
    if(s.since>=0&&s.since<720){const y=line,cx=(xl(y)+xr(y))/2,w=xr(y)-xl(y);
      if(s.since<240){const p=s.since/240;for(const side of [-1,1]){along(S[2],side,0,Math.pow(p,.8),2,13,.2,1);}}
      else{const v=(s.since-240)/480,z=v<.35?1:Math.pow(1-(v-.35)/.65,1.2),e=out(clamp(v/.22));pen.ink(GOLD);for(const a of [-.2,.2]){const l=w*.72*e,c=Math.cos(a),n=Math.sin(a);pen.beam(S[2],cx,y,11*k*z,cx+c*l,y+n*l,.3,g,g);pen.beam(S[2],cx,y,11*k*z,cx-c*l,y-n*l,.3,g,g);}pen.sprite(C.hard,cx,y,190*k*(.5+.5*z),92*k*z+1,0,Math.min(1,z*1.6)*g);}
    }
  };
  const draw=id==='b'?Bl:A;
  return {
    id,
    // size.edges … 道の左の縁の奥 x・y、手前 x・y、右の縁の奥 x・y、手前 x・y
    draw(state,t,size,still){W=size.W;H=size.H;line=size.line;k=size.k;E=size.edges;
      if(still){if(state.level>.01)for(const side of [-1,1])along(S[id==='b'?2:0],side,.1,1,3,7,.1*state.level,.7*state.level);return;}
      draw(state,t);},
  };
};

// ===== 曲の終わりの見せ場(見本) =====
// 段: am = ALL MARVELOUS / ae = ALL EXCELLENT / fc = FULL COMBO / clear = ふつうのクリア / fail = 失敗。押せばいつでも結果へ進む
// 光の色は、結果の円盤石の縁にそろえる(金 / 水色 / 虹 / 色なしの白 / 灰色)。最後の 0.4 秒で、光が円盤石の止まる場所へ集まる(失敗は集まらずに消える)
const RHYTHM_FINALE_MS=Object.freeze({am:2600,ae:2200,fc:2000,clear:1350,fail:1650});
const RHYTHM_FINALE_TITLES=Object.freeze({fc:'FULL COMBO!',ae:'ALL EXCELLENT!!',am:'ALL MARVELOUS!!',clear:'CLEAR',fail:'FAILED'});
const rhythmFinaleTierOf=result=>!result?'clear':result.cleared===false?'fail':rhythmCelebrateTierOf(result)||'clear';
// 題の字。フルコンボ以上は今の字のまま、ふつうのクリアは白・失敗は灰色で落ちてくる
const RHYTHM_FINALE_CSS=`[data-rhythm-finale][data-tier="clear"] [data-rhythm-celebrate-slam]{font-size:min(52px,13cqw);letter-spacing:.06em;background:linear-gradient(180deg,#fff 0%,#eaf1ff 52%,#b9ccff 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
[data-rhythm-finale][data-tier="fail"] [data-rhythm-celebrate-slam]{font-size:min(48px,12cqw);letter-spacing:.08em;background:linear-gradient(180deg,#cfd5e6 0%,#8b94b2 55%,#59627f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;animation:mhRhythmFinaleDrop .7s cubic-bezier(.3,1.2,.5,1) .12s both}
@keyframes mhRhythmFinaleDrop{0%{transform:translateY(-34px) rotate(-3deg);opacity:0}45%{opacity:1}70%{transform:translateY(6px) rotate(2deg)}100%{transform:translateY(0) rotate(1deg);opacity:1}}
@media (prefers-reduced-motion:reduce){[data-rhythm-finale] *{animation:none!important}}`;
// 結果の円盤石が止まる場所(中心と半径・画面の左上から。42-refresh-f.jsx の .rfb-disc を測った値から、間の大きさは比で出す)
const rhythmFinaleGoal=(W,H)=>{const wide=W>H,mix=(a,b,u)=>a+(b-a)*Math.max(0,Math.min(1.25,u)),u=wide?(W-568)/(844-568):(W-320)/(390-320);
  return wide?{x:mix(120,163,u),y:mix(58,78,u),r:mix(52,70,u)}:{x:mix(129,180,u),y:mix(62,90,u),r:mix(56,80,u)};};

const rhythmCreateFinaleLight=(id,pen)=>{
  const C=RHYTHM_HIT_LIGHT_ATLAS.cells,S=RHYTHM_HIT_LIGHT_ATLAS.strips,RB=RHYTHM_HIT_LIGHT_RAINBOW,TAU=Math.PI*2,out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v,io=u=>u*u*(3-2*u);
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const GOLD=rhythmHitLightInk('#ffd65c','#ff8a1e'),AQUA=rhythmHitLightInk('#a8ecff','#2f9bff'),MOON=rhythmHitLightInk('#eef3ff','#8ea6e8'),GRAY=rhythmHitLightInk('#7f88a6','#343b59',.9),DIM=rhythmHitLightInk('#6d7694','#2a3050'),NIGHT=rhythmHitLightInk('#04030f','#000000',1);
  // 段ごとの色: i 番目の光の色
  const inkOf=(tier,i)=>tier==='am'?RB[i%6]:tier==='ae'?(i%3===2?GOLD:AQUA):tier==='fc'?(i%4===3?MOON:GOLD):tier==='clear'?MOON:GRAY;
  const RANK={am:4,ae:3,fc:2,clear:1,fail:0};
  // 縁・レーンの x(奥 0 → 手前 1 の高さ y での値)
  let W=0,H=0,line=0,k=1,E=null;const edge=(o,y)=>E[o]+(E[o+2]-E[o])*(y-E[o+1])/((E[o+3]-E[o+1])||1),lane=(q,y)=>edge(0,y)+(edge(4,y)-edge(0,y))*q;
  // 最後に光が集まる進み(0〜1)
  const gather=(t,ms)=>clamp((t-(ms-420))/420);

  // 失敗: 縁の光が手前から消え、判定線がまん中で割れ、灰色のかけらが落ちる
  const fail=t=>{
    const u=clamp(t/520);for(const o of [0,4]){const y0=H*(1-io(u)*.98),x0=edge(o,y0);pen.ink(DIM);pen.beam(S[0],edge(o,0),0,1.2*k,x0,y0,7*k,.1,.85*(1-u*.5));}
    const v=clamp(t/460),a=lane(0,line),b=lane(1,line),m=(a+b)/2,gap=(b-a)*.5*io(v)*.62;pen.ink(GRAY);const g=clamp((1500-t)/700);
    for(const s of [-1,1]){const x0=m+s*gap*.35,x1=s<0?a:b,dy=(26+30*(s>0?1:.7))*k*v*v;pen.beam(id==='b'?S[2]:S[0],x0,line+dy,6*k,x1,line,5*k,g,g*.7);}
    for(let i=0;i<22;i++){const r=rnd(7,i),r2=rnd(17,i),w=(t-60-r*420)/(760+420*r2);if(!(w>0&&w<1))continue;const x=a+(b-a)*(i+.5)/22+(r-.5)*26*k*w,y=line-(20+70*r2)*k*Math.sin(Math.min(1,w*2.2)*Math.PI/2)*.5+(150+190*r)*k*w*w,s=(9+13*r2)*k*(1-.3*w);
      pen.ink(GRAY);pen.sprite(id==='b'?C.shard:C.halfL,x,y,s*(id==='b'?.9:1.6),s*(id==='b'?2:1),(r-.5)*7*w+r2*3,Math.min(1,(1-w)*1.8)*.95);}
  };

  // ── A: 道がともり、月がのぼって、星がふる ──
  const A=(tier,t,ms,D)=>{
    const n=RANK[tier],q=gather(t,ms),fade=1-q,cx=W/2,cy=H*(W>H?.46:.44),lanes=6;
    // 1) 手前から奥へ、レーンが順にともる
    for(let i=0;i<lanes;i++){const d=60+Math.abs(i-2.5)*70,u=clamp((t-d)/300),z=u*clamp(1-(t-d-620)/700);if(!(z>.01))continue;const y=line-line*.93*out(u),c=(i+.5)/lanes,w=(lane((i+1)/lanes,line)-lane(i/lanes,line))*.42,w2=(lane((i+1)/lanes,y)-lane(i/lanes,y))*.42;pen.ink(inkOf(tier,i));pen.beam(S[3],lane(c,line),line+6*k,w,lane(c,y),y,Math.max(1.5*k,w2),z*(n>1?.95:.5),.05);if(n>1)pen.beam(S[0],lane(c,line),line+2*k,3*k,lane(c,y),y,.7*k,z*.8,0);}
    if(t<620){const u=t/620,w=(lane(1,line)-lane(0,line))*(.55+.6*out(u));pen.ink(inkOf(tier,0));pen.sprite(C.lens,cx,line,w*1.25,(52+16*n)*k*(1-.6*u),0,1-u);if(n>1)pen.ring(S[1],cx,line,w*.6,w*.13,10*k*(1-.6*u),5*k,1-u,.45);}
    // 2) 月(輪と後光)がのぼる
    const up=out(clamp((t-150)/520)),R0=Math.min(W,H)*[0,.2,.3,.33,.37][n];
    if(up>0){const x=cx+(D.x-cx)*io(q),y=line+(cy-line)*up+(D.y-cy)*io(q),R=(24*k+(R0-24*k)*up)*(1-q)+D.r*q,g=Math.min(1,up*2)*(q>.86?1-(q-.86)/.14:1);
      pen.ink(inkOf(tier,1));pen.sprite(C.glow,x,y,R*3.3,R*3.3,0,g*(n>1?.75:.42));
      const rays=n>1?14+n*2:0;for(let i=0;i<rays;i++){const a=i*TAU/rays+t/2600,r0=R+9*k,r1=r0+((i%2?26:48)+8*n)*k*up;pen.ink(inkOf(tier,i));pen.beam(S[3],x+Math.cos(a)*r0,y+Math.sin(a)*r0,3.4*k,x+Math.cos(a)*r1,y+Math.sin(a)*r1,11*k,g*fade*.9,0);}
      if(tier==='am')for(let i=0;i<6;i++){pen.ink(RB[i]);pen.arc(S[0],x,y,R,R,7*k,7*k,i*TAU/6+t/900,(i+1)*TAU/6+t/900,8,g);}else{pen.ink(inkOf(tier,0));pen.ring(S[0],x,y,R,R,(n>1?6.4:4.4)*k,(n>1?6.4:4.4)*k,g);}
      if(n>1){pen.ink(MOON);pen.ring(S[0],x,y,R-12*k,R-12*k,2*k,2*k,g*.75);}}
    // 3) 線から星が吹き上がる → 4) ゆっくりふる
    const burst=[0,9,20,28,38][n];for(let i=0;i<burst;i++){const r=rnd(3,i),r2=rnd(13,i),r3=rnd(23,i),u=(t-90-r*260)/(900+500*r2);if(!(u>0&&u<1))continue;const a=(i+.5)/burst*2-1,px=cx+a*W*.46*(.35+.65*out(u))+(r-.5)*30*k,py=line-line*(.42+.44*r2)*(1-Math.pow(1-u,2))+H*.3*u*u,z=(13+17*r3)*k*(.65+.35*Math.sin(t/60+i));pen.ink(inkOf(tier,i));pen.sprite(C.star,px+(D.x-px)*io(q),py+(D.y-py)*io(q),z*1.5,z*1.5,0,Math.min(1,u*7)*Math.pow(1-u,.6)*(1-q*.4));}
    const fall=[0,0,0,10,26][n];for(let i=0;i<fall;i++){const r=rnd(5,i),r2=rnd(15,i),u=(t-700-r*700)/1500;if(!(u>0&&u<1))continue;const z=(12+18*r2)*k*(.6+.4*Math.sin(t/70+i*2)),px=W*(.04+.92*rnd(25,i))+Math.sin(t/400+i)*8*k,py=H*(-.03+.75*u);pen.ink(inkOf(tier,i));pen.sprite(C.star,px+(D.x-px)*io(q),py+(D.y-py)*io(q),z*1.6,z*1.6,0,Math.sin(Math.PI*u)*(1-q*.4));}
    if(q>.8){const u=(q-.8)/.2;pen.ink(inkOf(tier,0));pen.sprite(C.star,D.x,D.y,D.r*(1.6+1.6*u),D.r*(1.2+1.2*u),0,Math.sin(Math.PI*u));}
  };

  // ── B: 大きな斬り跡が走り、火花が散って、刃が円盤の場所へ吸い込まれる ──
  const Bl=(tier,t,ms,D)=>{
    const n=RANK[tier],q=gather(t,ms),cx=W/2,cy=H*(W>H?.46:.44),big=Math.hypot(W,H)*.62;
    // 判定線を刃が横切る
    if(t<520){const u=t/520,z=u<.3?1:Math.pow(1-(u-.3)/.7,1.2),e=out(clamp(u/.22)),a=lane(0,line)-30*k,b=lane(1,line)+30*k;pen.ink(inkOf(tier,0));pen.beam(S[2],a,line,.4,a+(b-a)*e*.5,line,(9+3*n)*k*z,1,1);pen.beam(S[2],a+(b-a)*e*.5,line,(9+3*n)*k*z,a+(b-a)*e,line,.4,1,1);}
    // 大きな斬り跡
    const cuts=[null,[[-.16,0]],[[-.62,0],[.62,120]],[[-.62,0],[.62,110],[-1.5,230]],[[-.62,0],[.62,100],[-1.52,200],[-.02,320]]][n]||[];
    cuts.forEach(([a,d],i)=>{const v=(t-120-d)/(n>1?900:620);if(!(v>0&&v<1))return;const e=out(clamp(v/.16)),z=v<.22?1:Math.pow(1-(v-.22)/.78,1.7),c=Math.cos(a),s=Math.sin(a),l=big*(n>1?1:.72),bx=c*s*0-s*26*k,by=c*26*k;
      for(const [strip,h,g] of [[S[4],30,.7],[S[2],15,1]]){pen.ink(inkOf(tier,tier==='am'?i*2+(strip===S[4]?1:0):i));pen.curve(strip,cx-c*l,cy-s*l,cx+bx,cy+by,cx+c*l,cy+s*l,(h+3*n)*k*z+.6,0,e,18,g*(1-q),.8);}});
    // 火花
    const burst=[0,10,24,32,44][n];for(let i=0;i<burst;i++){const r=rnd(3,i),r2=rnd(13,i),u=(t-190-r*150-(i%3)*90*(n>1?1:0))/(520+300*r2);if(!(u>0&&u<1))continue;const a=i/burst*TAU+r*.5,d=(26+big*(.32+.42*r2)*out(u)),px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d*.92;pen.ink(inkOf(tier,i));pen.sprite(C.needle,px,py,(8+3*r2)*k,(64-44*u)*k,a+Math.PI/2,Math.min(1,(1-u)*2));}
    // きらめく破片がふる
    const fall=[0,0,12,18,30][n];for(let i=0;i<fall;i++){const r=rnd(5,i),r2=rnd(15,i),u=(t-360-r*620)/(1100+400*r2);if(!(u>0&&u<1))continue;const px=W*(.03+.94*rnd(25,i)),py=H*(.02+.8*u*u+.12*u),f=Math.cos(t/90+i*1.7);pen.ink(inkOf(tier,i));pen.sprite(C.shard,px+(D.x-px)*io(q),py+(D.y-py)*io(q),(12+8*r2)*k*Math.abs(f)+1,(24+14*r2)*k,(r-.5)*1.4,Math.min(1,Math.sin(Math.PI*u)*1.6)*(1-q));}
    // 最後: 刃が輪になって回りながら、円盤の場所へ
    if(q>0){const x=cx+(D.x-cx)*io(q),y=cy+(D.y-cy)*io(q),m=n>1?12:8,R=(Math.min(W,H)*.42*(1-q)+D.r*q);for(let i=0;i<m;i++){const a=i*TAU/m+q*3.4,g=Math.min(1,q*4)*(q>.88?1-(q-.88)/.12:1);pen.ink(inkOf(tier,i));pen.sprite(C.needle,x+Math.cos(a)*R,y+Math.sin(a)*R,11*k,(62-14*q)*k,a+Math.PI,g);}
      if(q>.8){const u=(q-.8)/.2;pen.ink(inkOf(tier,0));pen.sprite(C.hard,D.x,D.y,D.r*(3.2-1.4*u),D.r*(2.2-1.4*u),0,Math.sin(Math.PI*u));}}
  };
  return {
    id,
    // 動きを減らす設定では、判定線の光と輪を止めた形で出すだけ
    draw(tier,t,size,still){W=size.W;H=size.H;line=size.line;k=size.k;E=size.edges;const ms=RHYTHM_FINALE_MS[tier]||1500,D=rhythmFinaleGoal(W,H);
      {const g=.5*clamp(t/220),v=S[4].v,u=(S[4].u0+S[4].u1)/2;pen.ink(NIGHT);pen.quad(0,0,W,0,0,H,W,H,u,u,v,v,g*(tier==='fail'?1.35:1),g*(tier==='fail'?1.2:.8));}
      if(still){const g=clamp(t/200)*clamp((ms-t)/300);pen.ink(inkOf(tier,0));pen.sprite(C.lens,W/2,line,W*.9,40*k,0,g);if(tier!=='fail')pen.ring(S[0],W/2,H*.44,Math.min(W,H)*.3,Math.min(W,H)*.3,5*k,5*k,g);return;}
      if(tier==='fail')fail(t);else (id==='b'?Bl:A)(tier,t,ms,D);},
  };
};

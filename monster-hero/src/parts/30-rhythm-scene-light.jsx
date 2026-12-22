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
//   has … この曲にサビの区間があるか / phase … ''(ふつう)/ 'pre'(サビの直前の1小節)/ 'high'(サビ)/ level 0〜1 / since … サビに入ってからの ms / pre 0〜1 / beat … 何拍め / at … 拍の中の位置 0〜1 / bar … 小節の拍数
const rhythmSceneLightState=()=>{
  const s={has:false,phase:'',level:0,since:-1,until:0,pre:0,beat:0,at:0,bar:4,beatMs:500,last:false};
  return (songId,t)=>{
    const spans=(typeof RHYTHM_SONG_CLIMAX!=='undefined'&&RHYTHM_SONG_CLIMAX[songId])||[],grid=typeof rhythmSongBeatGrid==='function'?rhythmSongBeatGrid(songId):null;
    s.has=spans.length>0;s.phase='';s.level=0;s.since=-1;s.pre=0;s.last=false;s.beatMs=grid&&grid.beatMs>0?grid.beatMs:500;s.bar=grid&&grid.bar>0?grid.bar:4;
    const p=(t-(grid?rhythmBeatZeroAt(grid,t):0))/s.beatMs;s.beat=Math.floor(p);s.at=p-s.beat;
    for(let i=0;i<spans.length;i++){
      const a=Number(spans[i][0]),b=Number(spans[i][1]),k=Math.max(.55,Math.min(1,Number(spans[i][2])||1)),lead=Math.min(1700,s.beatMs*s.bar);
      if(t>=a&&t<b+RHYTHM_SCENE_LIGHT_OUT_MS){s.phase=t<b?'high':'';s.since=t-a;s.until=b-t;s.level=k*Math.min(1,(t-a)/RHYTHM_SCENE_LIGHT_IN_MS)*(t<b?1:1-(t-b)/RHYTHM_SCENE_LIGHT_OUT_MS);s.last=i===spans.length-1;break;}
      if(t>=a-lead&&t<a){s.phase='pre';s.pre=1-(a-t)/lead;break;}
    }
    return s;
  };
};

// 背景の明るさ: ふつうの所を少し落とし、サビで全開にする。今ある背景の絵の濃さだけを、場面が変わる時に動かす
// ★絵が最初から別の層になっている時(data-eclipse-move = 視点が動く設定・ふつうの設定)だけ。ほかの時に濃さを動かすと、層が1枚増える
const RHYTHM_SCENE_LIGHT_CSS=`[data-eclipse-move][data-rhythm-scene-light="low"] [data-eclipse-scene]{opacity:.8;transition:opacity .9s ease-out}
[data-eclipse-move][data-rhythm-scene-light="pre"] [data-eclipse-scene]{opacity:.62;transition:opacity 1.1s ease-in}
[data-eclipse-move][data-rhythm-scene-light="high"] [data-eclipse-scene]{opacity:1;transition:opacity .28s ease-out}`;

const rhythmCreateSceneLight=(id,pen)=>{
  const C=RHYTHM_HIT_LIGHT_ATLAS.cells,S=RHYTHM_HIT_LIGHT_ATLAS.strips,TAU=Math.PI*2,out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v;
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  // 粒ごとに変わらない乱数は、先に計算しておく
  const RV=[3,7,11].map(k=>Float32Array.from({length:24},(_,i)=>rnd(k,i)));
  // 道の縁の色(左 = 水色・右 = 桃)と、サビの金・最後のサビの白金
  const L=rhythmHitLightInk('#6fe3ff','#1b7bff'),R=rhythmHitLightInk('#ff9be0','#c33bd8'),GOLD=rhythmHitLightInk('#ffe08a','#ff9a2e'),MOON=rhythmHitLightInk('#d7e6ff','#6f8dff');
  let W=0,H=0,line=0,k=1,E=null;
  const edge=(o,y)=>E[o]+(E[o+2]-E[o])*(y-E[o+1])/((E[o+3]-E[o+1])||1),xl=y=>edge(0,y),xr=y=>edge(4,y);
  // 縁に沿った短い光。p0〜p1 は奥 0 → 手前 1(遠近に合わせて、手前ほど速い)
  const depth=p=>H*(.1+.9*p*p);
  const along=(strip,side,p0,p1,h0,h1,g0,g1)=>{const y0=depth(p0),y1=depth(p1),x=side<0?xl:xr;pen.ink(side<0?L:R);pen.beam(strip,x(y0),y0,h0*(.25+.75*p0*p0)*k,x(y1),y1,h1*(.25+.75*p1*p1)*k,g0,g1);};
  // 縁から外側へだけ広がる光(道の中は塗らない。ノーツの後ろを明るくしない・塗る量も半分で済む)
  const glowOut=(side,p0,p1,w0,w1,g0,g1)=>{const y0=depth(p0),y1=depth(p1),x=side<0?xl:xr,a=x(y0),b=x(y1),s=S[3],um=(s.u0+s.u1)/2;pen.ink(side<0?L:R);pen.quad(a,y0,a+side*w0*k,y0,b,y1,b+side*w1*k,y1,um,s.u1,s.v,s.v,g0,g1);};
  // 道の外側にただよう粒の場所(左右の三角の空き)
  const outside=(i,side,q,y)=>side<0?Math.max(6*k,xl(y)-(10+q*92)*k):Math.min(W-6*k,xr(y)+(10+q*92)*k);

  // 拍に合わせた明るさ(拍の頭で1・すぐ下がる)。速い曲では2拍に1回にして、1秒に3回より多く明滅させない
  const pulse=s=>{const n=((s.beat%s.bar)+s.bar)%s.bar,p=s.beatMs<400?(n%2+s.at)/2:s.at;return Math.exp(-p*(s.beatMs<400?5:3.4));};
  // 小節の頭からの ms
  const barMs=s=>((((s.beat%s.bar)+s.bar)%s.bar)+s.at)*s.beatMs;

  // ── A 月が満ちる: 奥から光の波が来て、縁がやわらかく脈打つ。道の外に、光の粒がゆっくり昇る ──
  const A=(s,t)=>{
    const g=s.level;
    if(s.phase==='pre'){// 直前: 光の粒が、道の外から判定線の両はしへ集まる
      for(let i=0;i<22;i++){const side=i%2?1:-1,c=t/(620+260*rnd(3,i))+rnd(5,i),v=c-Math.floor(c),q=rnd(Math.floor(c)*17+i,i),x1=side<0?xl(line):xr(line),y0=line-(60+430*q)*k,x0=outside(i,side,q,y0)+side*20*k,e=v*v;pen.ink(i%3?MOON:GOLD);pen.sprite(C.dot,x0+(x1-x0)*e,y0+(line-y0)*e,(15-6*v)*k,(15-6*v)*k,0,s.pre*Math.sin(Math.PI*Math.min(1,v*1.05)));}
      for(const side of [-1,1]){const x=side<0?xl(line):xr(line);pen.ink(MOON);pen.sprite(C.dot,x,line,70*k*s.pre,70*k*s.pre,0,s.pre*.9);pen.sprite(C.star,x,line,(60+70*s.pre)*k,(50+50*s.pre)*k,0,s.pre*s.pre);}
      return;}
    if(!(g>.01))return;
    const b=pulse(s);
    for(const side of [-1,1]){glowOut(side,.34,1,4,18+12*b,.25*g,(.65+.35*b)*g);along(S[0],side,.18,1,3,6.5+4.5*b,.2*g,(.78+.22*b)*g);
      for(let i=0;i<2;i++){const p=((s.beat%2+s.at)/2+i/2)%1;along(S[0],side,Math.max(0,p-.15),p,3,13,0,Math.sin(Math.PI*Math.min(1,p*1.08))*g);}}
    // 小節に1回、奥から手前へ、うすい光の波が道を通る(ノーツより下・ごくうすく)
    const u0=barMs(s)/(s.beatMs*s.bar);if(s.since>900){const y=depth(u0),th=(3+18*u0*u0)*k;pen.ink(MOON);pen.beam(S[3],xl(y),y,th,xr(y),y,th,.2*g*Math.sin(Math.PI*u0),.2*g*Math.sin(Math.PI*u0));}
    // 小節の頭: 判定線の両はしに波紋
    const u=barMs(s)/620;if(u<1)for(const side of [-1,1]){const x=side<0?xl(line):xr(line),rx=(20+78*out(u))*k;pen.ink(side<0?L:R);pen.ring(S[1],x,line,rx,rx*.3,6*k*(1-.5*u),2.6*k,(1-u)*g,.5);}
    for(let i=0;i<20;i++){const side=i%2?1:-1,c=t/(2100+900*RV[0][i])+RV[1][i],v=c-Math.floor(c),q=rnd(Math.floor(c)*31+i,i),y=line*(1.02-.86*v),z=(5.5+8.5*RV[2][i])*k*(.8+.45*b),x=outside(i,side,q,y)+Math.sin(t/700+i)*6*k,a=Math.sin(Math.PI*v)*g;pen.ink(i%3===0?GOLD:side<0?L:R);if(i%4<2)pen.sprite(C.dot,x,y,z*1.5,z*1.5,0,a*.85);else pen.sprite(C.star,x,y,z*2.6,z*2.6,0,a);}
    // サビの頭: 光の波が奥から手前へ走り、判定線で横いっぱいに広がる
    if(s.since>=0&&s.since<900){const e=s.since/380;
      if(e<1){const y=H*(.1+(line/H-.1)*Math.pow(e,1.9)),a=xl(y),c=xr(y),th=(3+11*e)*k;pen.ink(GOLD);pen.beam(S[0],a,y,th,c,y,th,.55+.45*e,.55+.45*e);pen.beam(S[3],a,y-th*1.1,th*2.8,c,y-th*1.1,th*2.8,.36*e,.36*e);}
      else{const v=(s.since-380)/520,cx=(xl(line)+xr(line))/2;pen.ink(GOLD);for(let i=0;i<2;i++){const w=v-i*.16;if(!(w>0&&w<1))continue;const rx=(xr(line)-xl(line))*(.3+.62*out(w));pen.ring(S[1],cx,line,rx,rx*.2,(11-3*i)*k*(1-.6*w),4.5*k,(1-w)*g,.45);}pen.sprite(C.lens,cx,line,(xr(line)-xl(line))*1.5,60*k*(1-.6*v),0,(1-v)*g);
        for(let i=0;i<16;i++){const side=i%2?1:-1,r=rnd(21,i),w=v*(1.2-.4*r);if(w>=1)continue;const x=(side<0?xl(line):xr(line))+side*(r*30)*k,y=line-(60+330*rnd(23,i))*k*out(w);pen.ink(i%3?GOLD:MOON);pen.sprite(C.star,x,y,(30+22*r)*k*(1-.5*w),(30+22*r)*k*(1-.5*w),0,(1-w)*g);}}
    }
  };

  // ── B 刃が走る: 縁に固い光の線。拍ごとに刃が奥から手前へ走り、小節の頭で道の外を斬る ──
  const Bl=(s,t)=>{
    const g=s.level;
    if(s.phase==='pre'){// 直前: 縁の線が奥から手前へ伸び、判定線の両はしに刃が立ち上がる
      for(const side of [-1,1]){along(S[4],side,.05,.05+.95*s.pre,2,9,.1,.5*s.pre);along(S[2],side,.05,.05+.95*s.pre,1.4,3.6,.1,.9*s.pre);const x=side<0?xl(line):xr(line),h=130*k*s.pre;pen.ink(side<0?L:R);pen.sprite(C.needle,x,line-h*.42,17*k,h,0,Math.min(1,s.pre*1.6));}
      return;}
    if(!(g>.01))return;
    const b=pulse(s);
    for(const side of [-1,1]){along(S[4],side,.06,1,2.4,11+9*b,.25*g,(.45+.3*b)*g);along(S[2],side,.06,1,1.8,4.4+3.4*b,.5*g,g);}
    // 拍ごとに、左右交互に刃が走る
    for(const side of [-1,1]){const p=(s.at+(side>0?.5:0))%1,y=depth(p),y2=depth(Math.max(0,p-.05)),x=side<0?xl:xr,a=Math.atan2(x(y)-x(y2),-(y-y2))+Math.PI;pen.ink(side<0?L:R);const z=(.34+.7*p*p)*k,q=Math.min(1,Math.sin(Math.PI*p)*1.8);along(S[4],side,Math.max(0,p-.3),p,1,14,0,.8*g*q);pen.sprite(C.needle,x(y)+side*5*z,y,25*z,170*z,a,g*q);}
    // 小節の頭(大きく)と、まん中の拍(小さく): 道の外を斬る。両脇のモンスターのいる高さは避ける
    const m=barMs(s),half=s.beatMs*Math.ceil(s.bar/2),n=Math.floor(s.beat/s.bar);
    for(let h=0;h<2;h++){const u=(m-h*half)/360;if(!(u>=0&&u<1))continue;const z=u<.3?1:Math.pow(1-(u-.3)/.7,1.3),e=out(clamp(u/.26));
      for(const side of [-1,1])for(let i=0;i<(h?1:2);i++){const y=line*(h?.74:i?.47:.78)+(rnd(n,i+(side>0?4:0)+h*8)-.5)*24*k,x=outside(i,side,.26,y),l=(h?62:i?52:118)*k*e,d=-side;pen.ink(i?(side<0?L:R):GOLD);for(const [st,hw,ga] of [[S[4],13,.7],[S[2],6.6,1]]){pen.beam(st,x,y,hw*k*z,x+d*l*.5,y-l*.9,.3,g*ga,g*ga);pen.beam(st,x,y,hw*k*z,x-d*l*.5,y+l*.9,.3,g*ga,g*ga);}}}
    // 拍ごとに、判定線の両はしから火花が上がる
    const v=s.at*s.beatMs/300;if(v<1)for(const side of [-1,1])for(let i=0;i<4;i++){const r=rnd(s.beat*3+i,side>0?2:1),a=side*(.12+.62*i/3+.2*r),d=(14+(70+50*r)*out(v))*k,x=side<0?xl(line):xr(line);pen.ink(i%2?GOLD:side<0?L:R);pen.sprite(C.needle,x+Math.sin(a)*d,line-Math.cos(a)*d,7*k,(44-26*v)*k,a,Math.min(1,(1-v)*2)*g);}
    // サビの頭: 縁を刃が駆け抜け、判定線で大きく交わる
    if(s.since>=0&&s.since<700){const y=line,cx=(xl(y)+xr(y))/2,w=xr(y)-xl(y);
      if(s.since<240){const p=s.since/240;for(const side of [-1,1]){along(S[2],side,0,Math.pow(p,.8),2,13,.2,1);}}
      else{const v=(s.since-240)/460,z=v<.2?1:Math.pow(1-(v-.2)/.8,1.6),e=out(clamp(v/.2));for(const a of [-.2,.2]){const l=w*.8*e,c=Math.cos(a),q=Math.sin(a);pen.ink(GOLD);for(const [st,hw,ga] of [[S[4],13,.6],[S[2],6.4,1]]){pen.beam(st,cx,y,hw*k*z,cx+c*l,y+q*l,.3,g*ga,g*ga);pen.beam(st,cx,y,hw*k*z,cx-c*l,y-q*l,.3,g*ga,g*ga);}}pen.ink(GOLD);pen.sprite(C.hard,cx,y,150*k*(.4+.6*z),66*k*z+1,0,Math.min(1,z*1.6)*g);
        for(let i=0;i<14;i++){const r=rnd(27,i),r2=rnd(29,i),q=v*(1.25-.4*r);if(q>=1)continue;const a=(i/13-.5)*2.9,d=(30+(150+130*r2)*out(q))*k;pen.ink(i%3?GOLD:MOON);pen.sprite(C.needle,cx+Math.sin(a)*d*1.15,y-Math.cos(a)*d,9*k,(66-40*q)*k,a,Math.min(1,(1-q)*2)*g);}}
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
const RHYTHM_FINALE_CSS=`[data-rhythm-finale][data-tier="clear"] [data-rhythm-celebrate-slam]{font-size:min(52px,13cqw);letter-spacing:.06em;background:linear-gradient(180deg,#fff 0%,#eaf1ff 52%,#b9ccff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 3px 8px rgba(2,6,23,.9)) drop-shadow(0 0 20px rgba(150,180,255,.6))}
[data-rhythm-finale][data-tier="fail"] [data-rhythm-celebrate-slam]{font-size:min(48px,12cqw);letter-spacing:.08em;background:linear-gradient(180deg,#cfd5e6 0%,#8b94b2 55%,#59627f 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 4px 8px rgba(2,6,23,.95));animation:mhRhythmFinaleDrop .7s cubic-bezier(.3,1.2,.5,1) .12s both}
@keyframes mhRhythmFinaleDrop{0%{transform:translateY(-34px) rotate(-3deg);opacity:0}45%{opacity:1}70%{transform:translateY(6px) rotate(2deg)}100%{transform:translateY(0) rotate(1deg);opacity:1}}
@media (prefers-reduced-motion:reduce){[data-rhythm-finale] *{animation:none!important}}`;
// 結果の円盤石が止まる場所(中心と半径・画面の左上から。42-refresh-f.jsx の .rfb-disc を測った値から、間の大きさは比で出す)
// その画面がまだ公開前のときは、集める先が無いので、その場で少し広がって消える
// toDisc が false(マルチ・レイド・ダンジョン = 結果の形が違う)の時も同じ
const rhythmFinaleGoal=(W,H,toDisc)=>{if(toDisc===false||typeof document==='undefined'||!document.documentElement.hasAttribute('data-mh-refresh'))return {x:W/2,y:H*(W>H?.46:.42),r:Math.min(W,H)*.43};const wide=W>H,mix=(a,b,u)=>a+(b-a)*Math.max(0,Math.min(1.25,u)),u=wide?(W-568)/(844-568):(W-320)/(390-320);
  return wide?{x:mix(120,163,u),y:mix(58,78,u),r:mix(52,70,u)}:{x:mix(129,180,u),y:mix(62,90,u),r:mix(56,80,u)};};

const rhythmCreateFinaleLight=(id,pen)=>{
  const C=RHYTHM_HIT_LIGHT_ATLAS.cells,S=RHYTHM_HIT_LIGHT_ATLAS.strips,RB=RHYTHM_HIT_LIGHT_RAINBOW,TAU=Math.PI*2,out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v,io=u=>u*u*(3-2*u);
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const GOLD=rhythmHitLightInk('#ffd65c','#ff8a1e'),AQUA=rhythmHitLightInk('#a8ecff','#2f9bff'),MOON=rhythmHitLightInk('#eef3ff','#8ea6e8'),GRAY=rhythmHitLightInk('#7f88a6','#343b59',.9),DIM=rhythmHitLightInk('#6d7694','#2a3050'),NIGHT=rhythmHitLightInk('#04030f','#000000',1),STONE=rhythmHitLightInk('#0c0a22','#05040f',1);
  // 段ごとの色: i 番目の光の色
  const inkOf=(tier,i)=>tier==='am'?RB[i%6]:tier==='ae'?(i%3===2?GOLD:AQUA):tier==='fc'?(i%4===3?MOON:GOLD):tier==='clear'?MOON:GRAY;
  const RANK={am:4,ae:3,fc:2,clear:1,fail:0};
  // 縁・レーンの x(奥 0 → 手前 1 の高さ y での値)
  let W=0,H=0,line=0,k=1,E=null;const edge=(o,y)=>E[o]+(E[o+2]-E[o])*(y-E[o+1])/((E[o+3]-E[o+1])||1),lane=(q,y)=>edge(0,y)+(edge(4,y)-edge(0,y))*q;
  // 最後に光が集まる進み(0〜1)
  const gather=(t,ms)=>clamp((t-(ms-420))/420);

  // 失敗: 縁の光が手前から消え、判定線がまん中から割れて、かけらが落ちる(A は暗い月が沈む / B は刃の輪がほどけて落ちる)
  const fail=t=>{
    const u=clamp(t/520),cx=W/2,cy=H*(W>H?.42:.4),min=Math.min(W,H);for(const o of [0,4]){const y0=H*(1-io(u)*.98),x0=edge(o,y0);pen.ink(DIM);pen.beam(S[0],edge(o,0),0,1.2*k,x0,y0,7*k,.1,.85*(1-u*.5));}
    if(id==='b'){for(let i=0;i<9;i++){const r=rnd(31,i),r2=rnd(33,i),w=clamp((t-200-r*360)/900),in_=clamp(t/160),a0=i*TAU/9+.2,a=a0+(r2-.5)*5*w*w,R=min*.27;if(!(w<1))continue;pen.ink(GRAY);pen.sprite(C.needle,cx+Math.sin(a0)*R*(1+.12*w)+(r-.5)*40*k*w,cy-Math.cos(a0)*R+(line-cy+R+60*k)*w*w*(.7+.5*r2),17*k,78*k,a,in_*Math.min(1,(1-w)*2.2)*.95);}}
    else{const v=clamp((t-160)/1250),R=min*.25,y=cy+(line-cy+R*.6)*v*v,g=clamp(t/200)*clamp((1-v)*1.9);if(g>0){pen.ink(DIM);pen.sprite(C.glow,cx,y,R*3,R*3,0,g*.55);pen.ink(STONE);pen.disc(S[4],cx,y,R,R,g*.95);pen.ink(GRAY);pen.ring(S[0],cx,y,R,R,4.6*k,4.6*k,g);
      const e=clamp((t-140)/220),z=[[.18,-1],[-.08,-.42],[.2,-.02],[-.14,.46],[.06,1]];pen.ink(DIM);for(let i=0;i<4;i++){const q=clamp(e*4-i);if(q>0)pen.beam(S[2],cx+z[i][0]*R,y+z[i][1]*R*.97,2.2*k,cx+(z[i][0]+(z[i+1][0]-z[i][0])*q)*R,y+(z[i][1]+(z[i+1][1]-z[i][1])*q)*R*.97,1.4*k,g,g);}}}
    const v=clamp((t-60)/900),a=lane(0,line),b=lane(1,line),m=(a+b)/2,half=(b-a)/2,g=clamp((1450-t)/500);pen.ink(GRAY);
    for(const s of [-1,1]){const an=s*(.1+.55*v*v)*clamp(t/120),x1=m+s*(half+10*k*v),y1=line+(20+190*v)*k*v,x0=x1-s*Math.cos(an)*half*.94,y0=y1-s*Math.sin(an)*half*.94*-1;pen.beam(id==='b'?S[2]:S[0],x0,y0,6.5*k,x1,y1,4.5*k,g,g*.8);}
    for(let i=0;i<18;i++){const r=rnd(7,i),r2=rnd(17,i),q=(i+.5+(r-.5)*.9)/18,w=(t-70-Math.abs(q-.5)*620-r*90)/(720+460*r2);if(!(w>0&&w<1))continue;const x=a+(b-a)*q+(q-.5)*90*k*w,y=line-(34+74*r2)*k*Math.sin(Math.min(1,w*2)*Math.PI/2)*(1-w)+(130+230*r)*k*w*w,z=(6+21*r2*r2+5*r)*k*(1-.25*w);
      pen.ink(GRAY);pen.sprite(id==='b'?C.shard:r>.5?C.halfL:C.halfR,x,y,z*(id==='b'?.9:1.9),z*(id==='b'?2.1:1.05),(r-.5)*9*w+r2*6,Math.min(1,(1-w)*1.8)*.95);}
  };

  // ── A 月蝕: 道がともり、暗い月がのぼる。月のまわりに光の冠が燃え、縁に強い光が1つ走る ──
  const A=(tier,t,ms,D)=>{
    const n=RANK[tier],q=gather(t,ms),cx=W/2,cy=H*(W>H?.46:.42),lanes=6;
    // 1) 手前から奥へ、レーンが順にともる
    for(let i=0;i<lanes;i++){const d=60+Math.abs(i-2.5)*70,u=clamp((t-d)/300),z=u*clamp(1-(t-d-520)/620);if(!(z>.01))continue;const y=line-line*.93*out(u),c=(i+.5)/lanes,w=(lane((i+1)/lanes,line)-lane(i/lanes,line))*.42,w2=(lane((i+1)/lanes,y)-lane(i/lanes,y))*.42;pen.ink(inkOf(tier,i));pen.beam(S[3],lane(c,line),line+6*k,w,lane(c,y),y,Math.max(1.5*k,w2),z*(n>1?.95:.5),.05);if(n>1)pen.beam(S[0],lane(c,line),line+2*k,3*k,lane(c,y),y,.7*k,z*.8,0);}
    if(t<620){const u=t/620,w=(lane(1,line)-lane(0,line))*(.55+.6*out(u));pen.ink(inkOf(tier,0));pen.sprite(C.lens,cx,line,w*1.25,(52+16*n)*k*(1-.6*u),0,1-u);if(n>1)pen.ring(S[1],cx,line,w*.6,w*.13,10*k*(1-.6*u),5*k,1-u,.45);}
    // 2) 暗い月と、光の冠
    const up=out(clamp((t-150)/520)),R0=Math.min(W,H)*[0,.21,.3,.33,.36][n];
    if(up>0){const x=cx+(D.x-cx)*io(q),y=line+(cy-line)*up+(D.y-cy)*io(q),R=(24*k+(R0-24*k)*up)*(1-q)+D.r*q,g=Math.min(1,up*2)*(q>.9?1-(q-.9)/.1:1),open=out(clamp((t-430)/420)),flare=[0,20,46,56,70][n]*k*open*(1-q*.82),m=[0,20,34,38,44][n];
      pen.ink(inkOf(tier,1));pen.sprite(C.glow,x,y,R*(3+.7*open),R*(3+.7*open),0,g*[0,.5,.95,1,.9][n]);
      if(tier==='am')for(let i=0;i<6;i++){const a=(i+.5)*TAU/6+t/5200;pen.ink(RB[i]);pen.sprite(C.glow,x+Math.cos(a)*R*.95,y+Math.sin(a)*R*.95,R*1.7,R*1.7,0,g*.8*open);}
      // 暗い月を先に描き、冠は輪の外だけに出す(根元が輪の内側に透けると、数珠のように見える)
      pen.ink(STONE);pen.disc(S[4],x,y,R*1.1,R*1.1,g);
      for(let i=0;i<m;i++){const r=rnd(41,i),a=(i+.6*r)/m*TAU+t/5200,l=(10*k+flare*(.3+1.1*r*r))*(.8+.2*Math.sin(t/150+i*2.4)),c=Math.cos(a),s=Math.sin(a),w=R*TAU/m*(.55+.35*rnd(43,i));pen.ink(tier==='am'?RB[Math.floor((((i+.6*r)/m*6)%6+6)%6)]:inkOf(tier,i));pen.beam(S[3],x+c*R,y+s*R,w,x+c*(R+l),y+s*(R+l),w*.25,g,0);}
      if(tier==='am')for(let i=0;i<6;i++){pen.ink(RB[i]);pen.arc(S[0],x,y,R,R,7*k,7*k,i*TAU/6+t/5200,(i+1)*TAU/6+t/5200,10,g);}else{pen.ink(inkOf(tier,0));pen.ring(S[0],x,y,R,R,(n>1?6.6:4.2)*k,(n>1?6.6:4.2)*k,g);}
      // 縁の強い光(ダイヤモンドリング)。ALL MARVELOUS は3つ続けて
      if(n>1)for(let i=0;i<(n>3?3:1);i++){const v=(t-600-i*230)/(760+n*60);if(!(v>0&&v<1))continue;const a=-.85+i*TAU/3,z=v<.12?v/.12:Math.pow(1-(v-.12)/.88,1.3),px=x+Math.cos(a)*R,py=y+Math.sin(a)*R;pen.ink(tier==='am'?RB[i*2]:inkOf(tier,0));pen.sprite(C.dot,px,py,86*k*z,86*k*z,0,1);pen.sprite(C.star,px,py,(230+30*n)*k*(.35+.65*z),(170+20*n)*k*(.35+.65*z),0,Math.min(1,z*1.5));}}
    // 3) 線から星が吹き上がる → 4) ゆっくりふる
    const burst=[0,9,20,28,38][n];for(let i=0;i<burst;i++){const r=rnd(3,i),r2=rnd(13,i),r3=rnd(23,i),u=(t-90-r*260)/(900+500*r2);if(!(u>0&&u<1))continue;const a=(i+.5)/burst*2-1,px=cx+a*W*.46*(.35+.65*out(u))+(r-.5)*30*k,py=line-line*(.42+.44*r2)*(1-Math.pow(1-u,2))+H*.3*u*u,z=(13+17*r3)*k*(.65+.35*Math.sin(t/60+i));pen.ink(inkOf(tier,i));pen.sprite(C.star,px+(D.x-px)*io(q),py+(D.y-py)*io(q),z*1.5,z*1.5,0,Math.min(1,u*7)*Math.pow(1-u,.6)*(1-q*.4));}
    const fall=[0,0,8,16,30][n];for(let i=0;i<fall;i++){const r=rnd(5,i),r2=rnd(15,i),u=(t-700-r*700)/1500;if(!(u>0&&u<1))continue;const z=(12+18*r2)*k*(.6+.4*Math.sin(t/70+i*2)),px=W*(.04+.92*rnd(25,i))+Math.sin(t/400+i)*8*k,py=H*(-.03+.75*u);pen.ink(inkOf(tier,i));pen.sprite(C.star,px+(D.x-px)*io(q),py+(D.y-py)*io(q),z*1.6,z*1.6,0,Math.sin(Math.PI*u)*(1-q*.4));}
    if(q>.8){const u=(q-.8)/.2;pen.ink(inkOf(tier,0));pen.sprite(C.star,D.x,D.y,D.r*(1.6+1.6*u),D.r*(1.2+1.2*u),0,Math.sin(Math.PI*u));}
  };

  // ── B 刃の紋章: 大きな斬り跡が走り、刃が外から集まって輪に組み上がる。最後は円盤の場所へ ──
  const Bl=(tier,t,ms,D)=>{
    const n=RANK[tier],q=gather(t,ms),cx=W/2,cy=H*(W>H?.46:.42),big=Math.hypot(W,H)*.62;
    // 判定線を刃が横切る
    if(t<520){const u=t/520,z=u<.3?1:Math.pow(1-(u-.3)/.7,1.2),e=out(clamp(u/.22)),a=lane(0,line)-30*k,b=lane(1,line)+30*k;pen.ink(inkOf(tier,0));pen.beam(S[2],a,line,.4,a+(b-a)*e*.5,line,(9+3*n)*k*z,1,1);pen.beam(S[2],a+(b-a)*e*.5,line,(9+3*n)*k*z,a+(b-a)*e,line,.4,1,1);}
    // 大きな斬り跡
    const cuts=[null,[[-.16,0]],[[-.62,0],[.62,120]],[[-.62,0],[.62,110],[-1.5,230]],[[-.62,0],[.62,100],[-1.52,200],[-.02,300]]][n]||[];
    cuts.forEach(([a,d],i)=>{const v=(t-120-d)/(n>1?640:520);if(!(v>0&&v<1))return;const e=out(clamp(v/.2)),z=v<.24?1:Math.pow(1-(v-.24)/.76,1.8),c=Math.cos(a),s=Math.sin(a),l=big*(n>1?1:.72),bx=-s*26*k,by=c*26*k;
      for(const [strip,h,g] of [[S[4],28,.7],[S[2],14,1]]){pen.ink(inkOf(tier,tier==='am'?i*2+(strip===S[4]?1:0):i));pen.curve(strip,cx-c*l,cy-s*l,cx+bx,cy+by,cx+c*l,cy+s*l,(h+3*n)*k*z+.5,0,e,18,g*(1-q)*Math.min(1,z*4),.8);}});
    // 火花
    const burst=[0,10,24,32,44][n];for(let i=0;i<burst;i++){const r=rnd(3,i),r2=rnd(13,i),u=(t-190-r*150-(i%3)*90*(n>1?1:0))/(520+300*r2);if(!(u>0&&u<1))continue;const a=i/burst*TAU+r*.5,d=(26+big*(.32+.42*r2)*out(u)),px=cx+Math.cos(a)*d,py=cy+Math.sin(a)*d*.92;pen.ink(inkOf(tier,i));pen.sprite(C.needle,px,py,(8+3*r2)*k,(64-44*u)*k,a+Math.PI/2,Math.min(1,(1-u)*2));}
    // きらめく破片がふる
    const fall=[0,0,10,16,26][n];for(let i=0;i<fall;i++){const r=rnd(5,i),r2=rnd(15,i),u=(t-360-r*620)/(1100+400*r2);if(!(u>0&&u<1))continue;const px=W*(.03+.94*rnd(25,i)),py=H*(.02+.8*u*u+.12*u),f=Math.cos(t/90+i*1.7);pen.ink(inkOf(tier,i));pen.sprite(C.shard,px+(D.x-px)*io(q),py+(D.y-py)*io(q),(12+8*r2)*k*Math.abs(f)+1,(24+14*r2)*k,(r-.5)*1.4,Math.min(1,Math.sin(Math.PI*u)*1.6)*(1-q));}
    // 刃の輪(紋章): 1本ずつ外から飛んできて、輪に刺さる
    const m=[0,8,12,14,18][n],at=n>1?430:300,gap=[0,30,26,24,20][n],f=t-at;
    if(f>0){const x=cx+(D.x-cx)*io(q),y=cy+(D.y-cy)*io(q),R=Math.min(W,H)*[0,.24,.33,.35,.37][n]*(1-q)+(D.r+12*k)*q,len=[0,62,96,104,112][n]*k*(1-.6*q),show=q>.9?1-(q-.9)/.1:1,done=clamp((f-m*gap-160)/240),turn=t/3400;
      if(done>0){pen.ink(inkOf(tier,0));pen.ring(S[2],x,y,R-len*.44,R-len*.44,2.4*k*done,2.4*k*done,show*done);if(n>1)for(let j=0;j<3;j++){pen.ink(tier==='am'?RB[[0,3,4][j]]:inkOf(tier,1));pen.arc(S[4],x,y,R+len*.5,R+len*.5,6*k*done,6*k*done,0,TAU*.24,14,show*done*.8*(1-q),{taper:1.1,rot:t/900+j*TAU/3});}}
      for(let i=0;i<m;i++){const u=(f-i*gap)/200;if(!(u>0))continue;const e=out(clamp(u)),a=i*TAU/m+turn+(1-e)*1.1,d=R+(1-e)*Math.max(W,H)*.4,px=x+Math.sin(a)*d,py=y-Math.cos(a)*d,z=i%2&&n>1?.74:1;pen.ink(inkOf(tier,i));pen.sprite(C.needle,px,py,(n>1?21:15)*k*(1-.3*q)*(.8+.2*z),len*z,a,Math.min(1,u*2)*show);
        const h=(u-.9)*200/210;if(h>0&&h<1){pen.sprite(C.hard,x+Math.sin(a)*(R-len*.4),y-Math.cos(a)*(R-len*.4),58*k*(1-.5*h),40*k*(1-h)+1,0,(1-h));}}
    }
    if(q>.8){const u=(q-.8)/.2;pen.ink(inkOf(tier,0));pen.sprite(C.hard,D.x,D.y,D.r*(3.2-1.4*u),D.r*(2.2-1.4*u),0,Math.sin(Math.PI*u));}
  };
  return {
    id,
    // 動きを減らす設定では、判定線の光と輪を止めた形で出すだけ
    draw(tier,t,size,still,toDisc){W=size.W;H=size.H;line=size.line;k=size.k;E=size.edges;const ms=RHYTHM_FINALE_MS[tier]||1500,D=rhythmFinaleGoal(W,H,toDisc);
      {const g=.5*clamp(t/220),v=S[4].v,u=(S[4].u0+S[4].u1)/2;pen.ink(NIGHT);pen.quad(0,0,W,0,0,H,W,H,u,u,v,v,g*(tier==='fail'?1.35:1),g*(tier==='fail'?1.2:.8));}
      if(still){const g=clamp(t/200)*clamp((ms-t)/300);pen.ink(inkOf(tier,0));pen.sprite(C.lens,W/2,line,W*.9,40*k,0,g);if(tier!=='fail')pen.ring(S[0],W/2,H*(W>H?.46:.42),Math.min(W,H)*.3,Math.min(W,H)*.3,5*k,5*k,g);return;}
      if(tier==='fail')fail(t);else (id==='b'?Bl:A)(tier,t,ms,D);},
  };
};

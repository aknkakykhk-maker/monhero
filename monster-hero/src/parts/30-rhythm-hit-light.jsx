// ===== 叩いた時の光(2026-12-22 社長「前のエフェクトをベースにさらに強化して軽くなるのが理想だね」) =====
// 資料: docs/progress/beat/light-polish-2026-12-22/README.md
//
// ・形は前からの光と同じ: 押しているレーンの柱・叩いた柱と虹の棒・線の上の細い輪としぶき・フリックの炎の羽と舌・空中の奥まで伸びる柱・長押しの柱・モンスターの金の光
//   (波紋・星・斬り跡のような別の形には替えない。12/22 の見本 A・B は使わないことになった)
// ・変えたのは質: 柱は道の向きに沿わせて芯とふちを明るく・炎は1本ずつ曲がりながら伸びる・消え際は細くなって消える・種類の色をふちに出す・良い判定ほど光が多い
// ・描くのは 30-rhythm-light-pen.jsx の筆(色のついた三角形だけ)。1コマぶんを1回の命令でまとめて描くので、前より軽い
// ・見た目だけ。判定・点・譜面・受け付ける範囲には触れない

// ノーツ → 光の色の種類
const rhythmHitLightTone=note=>rhythmNoteIsNodeBand(note)?'NODE':rhythmNoteIsSlide(note)?'SLIDE':rhythmNoteHasBody(note)?'HOLD':'TAP';
// 判定 → 光の量(4 = ぴったり … 0 = GOOD・BAD)
const rhythmHitLightLevel=(judgment,precise)=>judgment==='MARVELOUS'?(precise?4:3):judgment==='EXCELLENT'?2:judgment==='GREAT'?1:0;
// 押しているレーンの柱の、道の奥(0)から手前(1)までの濃さ。判定線のまわりの3つは、線からのずれで書く
const RHYTHM_PRESS_LIGHT=Object.freeze({far:[[0,.06],[.42,.13],[.6,.27]],near:[[-.14,.54],[-.035,.86],[0,1]],low:[[.05,.8],[1,.46]]});

// 派手さ(2026-12-23 社長が2段の見本から「もっと派手」に決めた。形は前の光と同じで、ここの数字だけが強さを決める)
//   tall 柱の高さ(前の光の何倍) / up 柱の明るさ / heat 白い勢いが続く長さ(柱が消えるまでの割合) / flash 根元の光の大きさ / flare 叩いた瞬間に線を走る光の長さ(ノーツの幅の何倍)
//   sparks 火花の数 / stars きらめきの数 / far 火花の飛ぶ広さ / life 火花の長さ(ms) / size 火花と輪の太さ / flames 炎の舌の数 / held 押している間に散る火花の数
// soft … 演出量「最小」・端末の「動きを減らす」設定(と、軽量モードで「押したときの光」をいつも出すとき)の控えめな形。「最小」でも光と炎は出す決め(2026-11-02 社長)なので、形は同じまま、強さを前の光くらいに下げる
const RHYTHM_HIT_POWER=Object.freeze({
  full:Object.freeze({tall:1.95,up:1.3,heat:.62,flash:2,flare:2,sparks:18,stars:12,far:2,life:580,size:2,flames:18,held:15}),
  soft:Object.freeze({tall:1.15,up:1,heat:.38,flash:1,flare:.6,sparks:5,stars:0,far:1.05,life:400,size:1.1,flames:9,held:0}),
});

const rhythmCreateHitLight=pen=>{
  let P=RHYTHM_HIT_POWER.full;
  const TAU=Math.PI*2,POOL=16,out=u=>1-(1-u)*(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v,mix=(a,b,u)=>a+(b-a)*u;
  // 種類の色は、選んでいるノーツの色の組(RHYTHM_NOTE_COLORS)にそろえる。判定の色は判定の字の色
  const noteInk=(kind,a,b)=>{const c=typeof RHYTHM_NOTE_COLORS!=='undefined'&&RHYTHM_NOTE_COLORS[kind];return rhythmLightInk(c&&/^#[0-9a-f]{6}$/i.test(c.mid)?c.mid:a,c&&/^#[0-9a-f]{6}$/i.test(c.lo)?c.lo:b);};
  const INK={TAP:noteInk('TAP','#38bdf8','#0284c7'),HOLD:noteInk('HOLD','#34d399','#059669'),SLIDE:noteInk('SLIDE','#a78bfa','#7c3aed'),NODE:noteInk('NODE','#6b80ff','#1a2bb0'),up:noteInk('FLICK','#f472b6','#db2777'),left:noteInk('LEFT','#fb923c','#ea580c'),right:noteInk('RIGHT','#a3e635','#4d7c0f'),
    MONSTER:rhythmLightInk('#ffd34d','#ff8a00'),MON_TOP:rhythmLightInk('#ffe9a3','#ffb020'),SPRAY:rhythmLightInk('#9beeff','#2fa8ff'),AIR:rhythmLightInk('#ecd3ff','#a855f7'),AIR_TOP:rhythmLightInk('#f3e8ff','#8b5cf6'),AIR_SPRAY:rhythmLightInk('#f6cbff','#c04bff'),WHITE:rhythmLightInk('#f4fbff','#9ad8ff'),
    PRESS:rhythmLightInk('#38bdf8','#2563eb'),PRESS_NEAR:rhythmLightInk('#8fdcff','#2f83ff'),PRESS_LINE:rhythmLightInk('#c4ecff','#4aa8ff'),PRESS_LOW:rhythmLightInk('#4aa2ff','#1d4ed8')};
  const BOW=['#f871a8','#a78bfa','#22d3ee','#a3e635','#fbbf24'].map((c,i,l)=>rhythmLightInk(c,l[Math.min(4,i+1)])),BAR=['#f87171','#fbbf24','#a3e635','#22d3ee','#a78bfa','#f472b6'].map(c=>rhythmLightInk(c,c,.86));
  // 線の上の棒は、白い柱の上でも色が見えるように、下を隠す塗り方(solid)にする。根元の明るみと合わせて、判定の字と同じ色(柱の色は前のまま)
  const plate={},barInk=(j,air)=>{const id=air?'空中':j;return plate[id]||(plate[id]=(()=>{const c=air?'#ecd3ff':typeof rhythmJudgmentColor==='function'?String(rhythmJudgmentColor(j)||''):'',v=/^#[0-9a-f]{6}$/i.test(c)?c:'#bfe6ff';return rhythmLightInk(v,v,.86);})());};
  const word={},wordInk=j=>word[j]||(word[j]=(()=>{const c=typeof rhythmJudgmentColor==='function'?String(rhythmJudgmentColor(j)||''):'';return /^#[0-9a-f]{6}$/i.test(c)?rhythmLightInk(c,c):judgeInk(j);})());
  const judge={},judgeInk=j=>judge[j]||(judge[j]=(()=>{const c=String(rhythmHitEffectColor(j)||'');return rhythmLightInk(/^#[0-9a-f]{6}$/i.test(c)?c:'#e0f2fe',/^#[0-9a-f]{6}$/i.test(c)?c:'#7dd3fc');})());
  const TILT={up:0,left:-34,right:34};
  let W=0,H=0,line=0,air=0,k=1,big=1,depth=0,road=null,still=false,full=true,now=0,roll=20261222,crowdNow=0;
  const rnd=()=>{roll=(Math.imul(roll,1664525)+1013904223)|0;return (roll>>>0)/4294967296;};
  // 1回ぶんの光。項目は初めから全部持たせる(あとから足すと、計算の最適化がやり直しになる)。色(ink・bar・word・judge・spray)と向き(tilt)は、叩いた時に1回だけ引いておく
  const hits=Array.from({length:POOL},()=>({on:false,rv:new Float32Array(24),fly:new Float32Array(24*7),shine:new Float32Array(16*7),hue:new Uint32Array(24),glow:new Uint32Array(2),count:-1,R:.5,start:.5,center:.5,width:.5,sky:.5,judgment:'',lvl:0,big:false,fin:false,flick:'',tone:'',lite:false,far:'',crowd:.5,wisps:null,seed:0,ink:INK.TAP,fire:INK.up,spray:INK.SPRAY,bar:INK.TAP,word:INK.TAP,judge:INK.TAP,tilt:.5}));let next=0;

  // ── 道に沿った柱 ── col は road(左, 右, 高さ) が返す形(線の左右 nl・nr・ny と、道の奥の左右 fl・fr・fy)。v … 0 = 線 / 1 = 道の奥 / 負 = 線より手前
  const step=(c,v,g)=>pen.row(c.nl+(c.fl-c.nl)*v,c.ny+(c.fy-c.ny)*v,c.nr+(c.fr-c.nr)*v,c.ny+(c.fy-c.ny)*v,g);
  // 道の奥行き t(0 奥〜1 線)→ v。視点が動いて奥が縮むぶんを合わせる
  const deep=t=>1-clamp(t/(1+depth*(1-t)));

  // 押しているレーン。left・right … 道の幅に対する位置 / high … 0 地上・1 空中
  const press=(left,right,high,g)=>{
    const c=road(left,right,high);if(!c||!(g>.004))return;const L=RHYTHM_PRESS_LIGHT,lr=line/H;
    pen.begin(7);pen.ink(INK.PRESS);for(let i=0;i<3;i++)step(c,deep(L.far[i][0]/lr),L.far[i][1]*g);
    pen.ink(INK.PRESS_NEAR);step(c,deep(1+L.near[0][0]/lr),L.near[0][1]*g);pen.ink(INK.PRESS_LINE);step(c,deep(1+L.near[1][0]/lr),L.near[1][1]*g);step(c,0,L.near[2][1]*g);
    if(!high){pen.ink(INK.PRESS_LOW);const low=(c.ny-H)/(c.ny-c.fy);step(c,low*.22,L.low[0][1]*g);step(c,low,L.low[1][1]*g);}
    // 芯: 線のまわりだけ白く、奥と手前へ細く消える
    const m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2,hw=(c.nr-c.nl)*.3;pen.ink(INK.WHITE);const up=deep(1-.3/lr),y1=c.ny+(c.fy-c.ny)*up;pen.beam(0,m,c.ny,hw,m+(fm-m)*up,y1,hw*.35,.86*g,0);
    if(!high){const v=(c.ny-H)/(c.ny-c.fy)*.55;pen.beam(0,m,c.ny,hw,m+(fm-m)*v,c.ny+(c.fy-c.ny)*v,hw*.7,.86*g,0);}
  };

  // 線の上の棒。まん中が白く、ぴったりは虹
  const BU=[0,.07,.2,.35,.5,.65,.8,.93,1],BP=[0,.07,.5,.93,1];// 虹 / 1色
  // 棒は下を隠す塗り方で、光と混ぜると描く命令が1本ごとに分かれる。ためておいて、最後にまとめて描く
  const bars=Array.from({length:POOL},()=>[0,0,0,0,0,null,false]);let nBars=0;
  const barLater=(x,y,w,h,g,ink,rainbow)=>{if(nBars>=POOL)return;const b=bars[nBars++];b[0]=x;b[1]=y;b[2]=w;b[3]=h;b[4]=g;b[5]=ink;b[6]=rainbow;};
  const drawBars=()=>{for(let i=0;i<nBars;i++){const b=bars[i];bar(b[0],b[1],b[2],b[3],b[4],b[5],b[6]);}nBars=0;};
  const bar=(x,y,w,h,g,ink,rainbow)=>{pen.begin(10);pen.ink(rainbow?BAR[0]:ink);const us=rainbow?BU:BP,z=us.length-1;for(let i=0;i<=z;i++){const u=us[i],e=i===0||i===z,hh=h/2*(e?.4:i===1||i===z-1?.86:1),px=x+(u-.5)*w;if(rainbow)pen.ink(BAR[Math.min(5,Math.floor(u*5.99))]);pen.row(px,y-hh,px,y+hh,e?0:g);}};
  // 火花ときらめき: 叩いた所から一気に開き、広がりながら落ちて消える。tilt … 向き(フリックは払った向き) / R … 飛ぶ広さ / t … 叩いてからの ms
  // 1つずつの飛び方(向き・遠さ・遅れ・長さ・大きさ・色)は、叩いた時に1回だけ決めて持っておき、毎コマはまとめて描くだけにする
  const plan=(h,tilt,R,n,m,ink)=>{
    const L=P.life,rv=h.rv,bow=h.lvl===4,f=h.fly,s=h.shine,fat=k*P.size,st=Math.sin(tilt)*R*.8,ct=Math.cos(tilt);h.count=n*100+m;h.R=R;
    for(let i=0;i<n;i++){const r=rv[(i*7+1)%24],r2=rv[(i*5+3)%24],a=tilt+((i+.5)/n*2-1)*1.22+(r2-.5)*.34,z=R*(.4+.6*r),o=i*7;f[o]=Math.sin(a)*1.22*z;f[o+1]=-Math.cos(a)*z;f[o+3]=38*r2;f[o+4]=1/(L*(.46+.54*r));f[o+5]=(1.88+1.02*r)*fat;pen.ink(bow?BOW[i%5]:i%3?ink:INK.WHITE);h.hue[i]=pen.tone(i%2?11:1);}
    for(let i=0;i<m;i++){const r=rv[(i*3+2)%24],r2=rv[(i*11+5)%24],x=(((i+.5)/m*2-1)*.95+(r-.5)*.3)*R,o=i*7;s[o+2]=x*.35;s[o]=x*.65+st;s[o+1]=-R*(.25+.85*r2)*ct;s[o+3]=20+60*r2;s[o+4]=1/(L*(.55+.45*r));s[o+5]=(8+8*r)*fat;}
    pen.ink(bow?INK.WHITE:ink);h.glow[0]=pen.tone(0);h.glow[1]=pen.tone(0,true);
  };
  const burst=(h,x,y,tilt,R,t,g,ink)=>{
    const q=h.lvl>3?1.25:h.lvl===3?1:h.lvl===2?.8:h.lvl===1?.6:.42,thin=(1-.4*h.crowd)*(crowdNow>5?.65:1),n=Math.round(P.sparks*q*thin),m=full?Math.round(P.stars*q*thin):0,fall=R*.34;
    if(h.count!==n*100+m||Math.abs(h.R-R)>1)plan(h,tilt,R,n,m,ink);
    pen.ink(INK.WHITE);pen.sparks(h.fly,h.hue,n,x,y,t,fall,k*(.4+.6*P.size),g);if(m)pen.glints(h.shine,h.glow,m,x,y,t,fall,g);
  };
  // 線の上に寝かせた細い輪と、左右・まん中の光(前からの形)
  const wave=(h,x,y,w,ht,g,ink,high)=>{
    const thin=h.lvl===2,rx=w*.43,ry=ht*.43;pen.ink(ink);
    if(high){pen.ring(1,x,y,rx,ry,(thin?1.6:2.6)*k,(thin?1.2:1.8)*k,g*.3,3.2);}else pen.ring(1,x,y,rx,ry,(thin?1.7:2.9)*k,(thin?1.2:1.9)*k,g,.5);
    if(h.lvl>=3)pen.ring(1,x,y,rx*.76,ry*.76,1.6*k,1.1*k,g*(high?.24:.75),high?3:.4);
    pen.lens(1,x,y,w*.38,ht*.16+1,1,0,g);pen.ink(INK.WHITE);pen.lens(1,x-rx,y,w*.06,1.8*k,1,0,g);pen.lens(1,x+rx,y,w*.06,1.8*k,1,0,g);
  };

  // 叩いた柱。色は下から上へ変わりながら消える。ふちには種類の色を出す
  const RAIN=[[0,.95],[.24,.72],[.46,.5],[.64,.31],[.82,.13],[1,0]],PLAIN=[[0,1],[.14,.8],[.3,.55],[.46,.33],[.72,.13],[1,0]];
  // 叩いた瞬間の白い勢い: 柱の幅いっぱいに白く、すぐ細くなって色へ替わる。v … 高さ(線 0 → 道の奥 1)
  const EV=[0,.3,.65,1],EW=[1,.94,.8,.6],EG=[.98,.84,.44,0];
  const blaze=(c,m,fm,hw,fw,v,g)=>{if(!(g>.02))return;pen.ink(INK.WHITE);pen.begin(9);for(let i=0;i<4;i++){const q=v*EV[i],cx=m+(fm-m)*q,py=c.ny+(c.fy-c.ny)*q,z=(hw+(fw-hw)*q)*EW[i];pen.row(cx-z,py,cx+z,py,EG[i]*g);}};
  const column=(h,c,tall,sx,g,heat)=>{
    if(!(g>.02))return;
    const m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2,hw=(c.nr-c.nl)/2*sx,fw=(c.fr-c.fl)/2*sx;C2.nl=m-hw;C2.nr=m+hw;C2.ny=c.ny;C2.fl=fm-fw;C2.fr=fm+fw;C2.fy=c.fy;
    const top=tall/Math.max(1,c.ny-c.fy),rows=h.lvl===4?RAIN:PLAIN,ink=h.judge;pen.begin(4);
    for(let i=0;i<6;i++){pen.ink(h.lvl===4?BOW[Math.min(4,i)]:i<1?ink:i<3?ink:INK.WHITE);step(C2,rows[i][0]*top,rows[i][1]*g);}
    // 芯の白い筋。柱より低く、上へ細く
    pen.ink(INK.WHITE);const v=top*(.5+.1*h.lvl),y1=c.ny+(c.fy-c.ny)*v;pen.beam(0,m,c.ny+1,Math.max(3,hw*.2),m+(fm-m)*v,y1,.8,g*(h.lvl===4?.6:.85),0);
    blaze(c,m,fm,hw,fw,top*(.2+.42*heat),heat);
    // 種類の色のふち
    pen.ink(h.ink);for(let s=-1;s<2;s+=2){const x0=m+s*hw*.94,x1=m+(fm-m)*top*.8+s*(hw+(fw-hw)*top*.8)*.94;pen.beam(1,x0,c.ny+1,2.6*k,x1,c.ny+(c.fy-c.ny)*top*.8,.7,g*.9,0);}
  };
  const C2={nl:0,nr:0,ny:0,fl:0,fr:0,fy:0};

  // フリックの炎: 払ったレーンの手前の光・羽(まん中の大きな炎)・舌14本・火の粉
  const FV=[-.05,.02,.14,.3,.48,.68,.86,1],FW=[.2,.56,.74,.64,.47,.3,.15,.03],FG=[0,.85,1,.84,.58,.33,.13,0],CV=[-.05,.01,.1,.22,.36,.52],CW=[.14,.4,.38,.25,.12,.02],CG=[0,1,1,.72,.32,0];
  const flame=(h,x,y,w,t,busy)=>{
    const p=t/460;if(!(p>=0&&p<1))return;const ink=h.fire,tilt=h.tilt,grow=out(clamp(p/.32)),a=p<.42?1:1-(p-.42)/.58;pen.ink(ink);
    {const c=road(h.center-h.width/2,h.center+h.width/2,0);if(c&&H>c.ny+2){const low=(c.ny-H)/(c.ny-c.fy);pen.begin(7);step(c,0,.8*a);step(c,low*.4,.48*a);step(c,low,.16*a);}}
    if(p<.56){// 羽。根元が白く熱く、先はほどけて消える
      const g=(p<.1?p/.1:1-(p-.1)/.46)*.8,len=Math.max(170,line*.98)*(.4+.6*grow),wide=Math.max(90,w*1.75)*(.82+.18*grow)/2,sw=(h.rv[0]-.5)*.1,ca=Math.cos(tilt+sw),sa=Math.sin(tilt+sw);
      for(let s=0;s<2;s++){const vs=s?CV:FV,ws=s?CW:FW,gs=s?CG:FG,m=s?g*1.2:g;pen.begin(s?0:5);for(let i=0;i<vs.length;i++){const v=vs[i],wob=Math.sin(v*5.4+h.rv[1]*6+p*9)*11*k*v,px=x+sa*len*v+ca*wob,py=y+3-ca*len*v+sa*wob,hw=wide*ws[i];pen.row(px-ca*hw,py-sa*hw,px+ca*hw,py+sa*hw,m*gs[i]);}}
      // 根元の白く熱いかたまり
      if(p<.3){const b=1-p/.3;pen.ink(INK.WHITE);pen.dot(0,x,y-4*k,wide*.85,24*k*(.7+.3*b),b);pen.ink(ink);}
      if(full)for(let i=0;i<8;i++){const v0=.05+.09*i,s=i%2?1:-1,l=len*(.2-.012*i),px=x+sa*len*v0,py=y-ca*len*v0,an=tilt+s*(.42-.02*i),q=wide*.3*s;pen.beam(1,px+ca*q*.4,py+sa*q*.4,2.4*k*(1-v0),px+ca*q+Math.sin(an)*l,py+sa*q-Math.cos(an)*l,.4,g*.75,0);}
    }
    const list=h.wisps||(h.wisps=rhythmFlickWisps(h.seed,P.flames)),n=busy>2?Math.min(9,list.length):list.length;
    for(let j=0;j<n;j++){const q=list[j],u=(t-q.delay)/q.life;if(!(u>0&&u<1))continue;
      const e=1-(1-u)*(1-u),ang=tilt+(q.angle+q.curl*u)*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),d=q.dist*line*e,wob=Math.sin(u*TAU*1.1+q.phase)*7*u,px=x+q.x0*w+sa*d+ca*wob,py=y+2-ca*d+sa*wob,len=q.len*(.6+.95*e),wid=q.wid*(1-.5*u)*.42*P.size,g=u<.1?u/.1:(1-u)*(1.04-.1*u),b0=Math.sin(q.phase+u*5),bm=Math.sin(1.3+q.phase+u*5),be=Math.sin(2.6+q.phase+u*5),b2=2*(b0+be)-4*bm,b1=be-b0-b2;
      pen.tongue(px,py,sa,ca,len,wid,b0,b1,b2,q.curl*.012,g,busy<4);}
    for(let i=0;i<(full&&busy<3?12:6);i++){const q=list[i%list.length],u=(t-q.delay*.5)/(q.life*.95);if(!(u>0&&u<1))continue;const ang=tilt+(q.angle*1.6+(i%2?12:-12))*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),d=(q.dist+.27)*line*(1-(1-u)*(1-u)),px=x+q.x0*w*.6+sa*d,py=y-ca*d+u*u*28;
      pen.needle(px,py,sa,-ca,(5+15*(1-u))*k,(1.5+(i%3)*.4)*k*(1-.4*u),Math.min(1,(1-u)*1.3));}
  };

  // 叩いた1回(モンスターノーツのほか)。part … 0=全部 / 1=道に沿って伸びる柱だけ / 2=手元で弾ける光だけ(空中の手元は、空中の面と線を重ねたあとに描くため)
  const tap=(h,t,busy,part=0)=>{
    const high=h.sky,x=h.center*W,y=line-air*high,w=h.width*W;if(h.flick&&!high)flame(h,x,y,w,t,busy);
    const energy=1-.36*h.crowd,room=(1-.24*h.crowd)*big,power=h.lvl>=2?1:h.lvl===1?.82:.6,p=t/(high?380:340),ink=h.word;
    if(p<1&&part!==2){
      // 柱: 叩いたコマから見える強さで立ち、細くなりながら上へ抜ける
      const up=(p<.05?.62+7.6*p:p<.55?1-.2*(p-.05)/.5:.8*Math.pow(1-(p-.55)/.45,1.15))*P.up,sx=p<.05?.9+2*p:1-.3*Math.pow((p-.05)/.95,1.4),sy=(p<.05?.6+6*p:.9+.18*(p-.05)/.95)*P.tall,hot=p<P.heat?(1-p/P.heat)*energy*(h.flick&&!high?.7:1):0;
      if(high>.02){const c=road(h.center-h.width/2,h.center+h.width/2,high);if(c&&(h.far===true||h.far==='far')){const g=Math.min(1,up*energy*.86),m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2;pen.begin(4);pen.ink(INK.AIR);step(c,0,g);step(c,.23,g*.74);step(c,.47,g*.54);pen.ink(INK.AIR_TOP);step(c,.7,g*.36);step(c,1,g*.17);
          pen.ink(INK.WHITE);pen.beam(0,m,c.ny,(c.nr-c.nl)*.12,m+(fm-m)*.7,c.ny+(c.fy-c.ny)*.7,.8,g,0);blaze(c,m,fm,(c.nr-c.nl)/2,(c.fr-c.fl)/2,(.2+.4*hot)*Math.min(1,P.tall*.62),hot*(.55+.11*h.lvl));}
        else if(c&&h.far==='on')column(h,c,Math.max(96,Math.min(200,y*.42))*sy*big,sx*room/big,up*energy*.8,hot*.7);}
      else{const c=road(h.center-h.width*.6,h.center+h.width*.6,0);if(c)column(h,c,(h.fin?Math.max(120,Math.min(260,y*.56)):Math.max(96,Math.min(200,y*.42)))*sy*big,sx*room/big,Math.min(1,up*energy*(.62+.095*h.lvl)*(h.flick?.62:1)),hot*(.55+.11*h.lvl));}
    }
    if(h.lite||part===1)return;
    if(p<1){
      // 線の上: 棒のまわりの明るみ → 線を左右へ走る光 → 棒
      const f=p<.06?.6+6.67*p:1-(p-.06)/.94,bw=w*(p<.06?.8+3.7*p:1.02+.32*out((p-.06)/.94))*big;
      if(p<.5){const b=1-p/.5,ry=(20+16*h.lvl)*k*big*(.6+.4*b)*(high?.5:1)*P.flash;pen.ink(h.lvl===4?INK.WHITE:ink);pen.dot(0,x,y-(high?ry*.5:9*k),(w*(.3+.24*P.flash)+16*k*P.flash)*big*room,ry,b*b*power);pen.lens(1,x,y-ry*.4,ry*1.25,2.6*k*P.size,0,1,b*power);}
      if(p<.42&&h.lvl){const u=p/.42;pen.ink(high?INK.AIR:ink);pen.lens(2,x,y,w*(.5+P.flare*room*out(u)),(13-8*u)*k*P.size,1,0,(1-u)*power*energy);pen.ink(INK.WHITE);pen.lens(1,x,y,w*(.4+P.flare*.8*room*out(u)),(5-3*u)*k*P.size,1,0,(1-u)*power*energy);}
      if(f>.02){if(p<.5){pen.ink(h.lvl===4?INK.WHITE:ink);pen.dot(2,x,y,bw*.74,17*k*big*(1-p),f*.8*power);}barLater(x,y,bw,14*(p<.06?1.2+11.7*p:1.9-1.6*(p-.06)/.94)*k*big+2,f,h.bar,h.lvl===4);}
      const open=1-Math.pow(Math.max(0,1-p/.88),3),reach=Math.max(34,Math.min(w*(h.fin?1.1:.94),W*.18,146))*room*(.55+.45*P.size);
      if(h.lvl===1){if(p<.66){const r=(10+14*open)*room*k*P.size;pen.ink(ink);pen.dot(0,x,y,r*1.5,r,.95*(1-p/.66));}pen.lens(1,x,y,reach*(.3+.62*open),(3.2-1.6*p)*k,1,0,(1-p/.9)*power*energy);}
      else if(p<.88){const rw=reach*(.46+1.49*open),rh=Math.min(62*P.size,rw*Math.max(.18,Math.min(.36,.265-depth*.21)),high?Math.max(10,air*high*.85):H*.16);wave(h,x,y,rw,rh,(1-p/.88)*power*energy,h.lvl===4&&!high?INK.MON_TOP:ink,high>.02);}
    }
    burst(h,x,y-3*k,h.tilt*.8,Math.min(H*.2,(high?88:78)*k+w*.22)*P.far*room*(h.lvl===4?1.12:1),t,power*(1-.2*h.crowd),h.spray);
  };

  // モンスターノーツ: 金の平たい光が大きく開き、金の柱が奥へ伸びて、粒がのぼる
  const gold=(h,t)=>{
    const p=t/900;if(p>=1)return;const high=h.sky,x=h.center*W,y=line-air*high,w=Math.max(h.width*W,64*k);
    const c=road(h.center-h.width*.62,h.center+h.width*.62,high),up=p<.04?.55+11.25*p:p<.48?1-.28*(p-.04)/.44:.72*Math.pow(1-(p-.48)/.52,1.2),sx=p<.04?.86+7.5*p:p<.48?1.16-.16*(p-.04)/.44:1-.4*(p-.48)/.52,sy=p<.1?.7+8*p:p<.48?1.5+.6*(p-.1)/.38:2.1+.8*(p-.48)/.52;
    if(c){const tall=Math.max(96,Math.min(200,y*.42))*sy*big*(.75+.25*P.tall),top=Math.min(1,tall/Math.max(1,c.ny-c.fy)),m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2,hw=(c.nr-c.nl)/2*sx,fw=(c.fr-c.fl)/2*sx;C2.nl=m-hw;C2.nr=m+hw;C2.ny=c.ny;C2.fl=fm-fw;C2.fr=fm+fw;C2.fy=c.fy;
      pen.begin(4);pen.ink(INK.MON_TOP);step(C2,0,up);pen.ink(INK.MONSTER);step(C2,.18*top,up*.82);step(C2,.42*top,up*.56);step(C2,.7*top,up*.26);step(C2,top,0);
      // 柱の中をのぼる光の筋
      if(!h.lite)for(let i=0;i<5;i++){const u=(t/520+h.rv[i])%1,q=(i+.5)/5*2-1,v0=u*top*.8,v1=Math.min(top,v0+.17*top),xa=m+(fm-m)*v0+q*.78*(hw+(fw-hw)*v0),xb=m+(fm-m)*v1+q*.78*(hw+(fw-hw)*v1);pen.ink(INK.MON_TOP);pen.beam(1,xa,c.ny+(c.fy-c.ny)*v0,1*k,xb,c.ny+(c.fy-c.ny)*v1,2.6*k,0,up*Math.sin(Math.PI*u)*.95);}}
    if(h.lite)return;
    // 平たい金の光: はじめ厚く、横へ広がって薄くなる
    const f=p<.04?.6+10*p:p<.42?1-.1*(p-.04)/.38:.9*Math.pow(1-(p-.42)/.58,1.1),fw2=w*(p<.04?.8+12.5*p:p<.42?1.3+.4*(p-.04)/.38:1.7+.4*(p-.42)/.58)*big,fh=14*(p<.04?1.8+35*p:p<.42?3.2-1.6*(p-.04)/.38:1.6-1.3*(p-.42)/.58)*k*big;
    pen.ink(INK.MONSTER);pen.dot(2,x,y,fw2*.86,fh*1.15+6,f*.95);pen.dot(0,x,y,fw2*.62,fh*.6+3,f);pen.ink(INK.MON_TOP);pen.lens(0,x,y,fw2*.8,fh*.2+1.5,1,0,f);
    // はじめの白い十字の光。粒は、柱のまわりをゆっくりのぼる
    if(p<.3){const u=p/.3,q=Math.cos(Math.PI/2*u);pen.ink(INK.WHITE);pen.dot(0,x,y,w*(.5+.3*u)*big,(22-8*u)*k*big,q);pen.lens(0,x,y,w*(.6+.4*u)*big,4*k,1,0,q);pen.lens(0,x,y-6*k,(30+34*u)*k*big,2.8*k,0,1,q*.9);pen.ink(INK.MONSTER);}
    if(full){for(let i=0,n=P.sparks+4;i<n;i++){const r=h.rv[i%24],r2=h.rv[(i*5+2)%24],r3=h.rv[(i*7+4)%24],u=clamp((p-.03-.2*r)/(.72+.2*r2));if(!(u>0&&u<1))continue;const q=r3*2-1,e=out(u),z=(5+7*r2)*k*P.size*(1-.4*u)*(.7+.3*Math.sin(t/42+i*2));pen.ink(i%3?INK.MON_TOP:INK.WHITE);pen.twinkle(x+q*w*(.35+.65*e)*P.far*.8,y-(26+175*r)*k*e*(1-Math.abs(q)*.3)*(.7+.3*P.tall),z,z*1.4,(1-u)*(1.1+.3*u));}burst(h,x,y-3*k,0,Math.min(H*.24,150*k)*P.far*.8,t,1,INK.MONSTER);}
  };

  // 押さえている間の光。帯の上をなぞる光(trace)と、線の上から立つ柱(hold)
  const PV=[0,.1,.26,.5,.76,1],PG=[1,.86,.6,.32,.12,0];
  return {
    // このコマの大きさ。lineY … 判定線の高さ / airPx … 空中の線までの高さ / scale … 弾ける光の大きさの設定 / roadAt … 道の形を返す関数 / tilt … 視点の奥行き
    size(w,h,lineY,airPx,laneW,scale,tilt,roadAt,options){W=w;H=h;line=lineY;air=airPx;k=Math.max(.62,Math.min(1.7,Math.min(laneW/52.8,h/430)));big=scale;depth=tilt;road=roadAt;still=options.still;full=options.full;P=full?RHYTHM_HIT_POWER.full:RHYTHM_HIT_POWER.soft;},
    // hit … rhythmSpawnHitEffect が渡す形 + tone(ノーツの種類)。lite … 演出量「最小」・軽量モード(空中の柱だけ)
    push(hit,start,lite,far){
      const h=hits[next];next=(next+1)%POOL;
      h.on=true;h.start=start;h.center=hit.center;h.width=hit.width;h.sky=hit.sky?hit.skyHeight??1:0;h.judgment=hit.judgment||'';h.lvl=hit.big?4:rhythmHitLightLevel(hit.judgment,hit.precise);h.big=!!hit.big;h.fin=!!hit.finish;h.flick=hit.flick||'';h.tone=hit.flick||hit.tone||'TAP';h.lite=lite;h.far=far;h.crowd=0;h.wisps=null;h.count=-1;h.seed=(rnd()*4294967296)>>>0;
      h.ink=INK[h.tone]||INK.TAP;h.fire=INK[h.flick]||INK.up;h.tilt=(TILT[h.flick]||0)*Math.PI/180;h.judge=judgeInk(h.judgment);h.word=h.sky?INK.AIR:wordInk(h.judgment);h.bar=barInk(h.judgment,h.sky>.02);h.spray=h.sky?INK.AIR_SPRAY:h.fin||h.tone!=='TAP'?INK[h.tone]||INK.SPRAY:INK.SPRAY;
      for(let i=0;i<24;i++)h.rv[i]=rnd();
      // 近い所の連打・同時押しでは、外側の光だけを控えめにする
      if(!h.big){let count=0;for(const o of hits){if(!o.on||o===h||o.big||start-o.start>=190||Math.abs(o.sky-h.sky)>.28)continue;count++;if(Math.abs(o.center-h.center)<(o.width+h.width)*.77){const c=start-o.start<70?.6:1;o.crowd=Math.max(o.crowd,c);h.crowd=Math.max(h.crowd,c);}}if(count>=2)h.crowd=Math.max(h.crowd,Math.min(1,(count-1)*.36));}
    },
    press,
    // たまっている光を全部描く(ノーツより下)。late … 空中の手元の光を、あとの drawSky に回す
    draw(t,late=false){now=t;let c=0,busy=0;crowdNow=0;for(const h of hits)if(h.on&&t-h.start<330){crowdNow++;if(h.flick&&!h.sky)busy++;}for(const h of hits){if(!h.on)continue;const e=Math.max(0,t-h.start);if(e>=(h.big?900:P.life+40)){h.on=false;continue;}if(h.big)gold(h,e);else tap(h,e,busy,late&&h.sky?1:0);c++;}drawBars();return c;},
    // 空中の手元の光だけ(draw の late と組で、空中の面と線を重ねたあとに呼ぶ)
    drawSky(t){let c=0;for(const h of hits){const e=t-h.start;if(!h.on||!h.sky||h.big||e<0||e>=P.life+40)continue;tap(h,e,0,2);c++;}drawBars();return c;},
    // 帯の上をなぞる光: 指の所から奥へ、白い芯と種類の色のふち。pts は [中心x, y, 幅] を手前から並べた配列
    trace(pts,n,tone,g,t){if(n<2)return;pen.ink(INK[tone]||INK.HOLD);pen.begin(4);const y0=pts[1],far=Math.max(1,y0-pts[(n-1)*3+1]),pul=.93+.07*Math.sin(t/90);for(let i=0;i<n;i++){const o=i*3,hw=pts[o+2]*.46,u=clamp((y0-pts[o+1])/far);pen.row(pts[o]-hw,pts[o+1],pts[o]+hw,pts[o+1],g*pul*(1-u)*(1-.35*u));}
      // 前からの3本の白い筋。まん中は太く、左右は細く。手前ほど白く熱く、奥へ細く消える
      pen.ink(INK.WHITE);for(let s=-1;s<2;s++){pen.begin(s?1:9);for(let i=0;i<n;i++){const o=i*3,u=clamp((y0-pts[o+1])/far*(s?1.35:1.15)),w=pts[o+2],cx=pts[o]+s*w*.33,hw=s?w*(.1-.045*u):w*(.25-.13*u);pen.row(cx-hw,pts[o+1],cx+hw,pts[o+1],Math.min(1,g*pul*1.06)*(1-u*u));if(u>=1)break;}}},
    // 線の上から立つ柱。(tx,ty) … 柱の先(道の奥へ向く) / charge … 溜め具合 0〜1 / calm … 控えめな形(軽量モード。玉を小さくして、火花を出さない)
    hold(x,y,w,tx,ty,tone,g,charge,t,calm=false){
      const ink=INK[tone]||INK.HOLD,pul=.5-.5*Math.cos(t/140),a=g*(.66+.22*charge+.12*pul),hw=w*.6;pen.ink(ink);pen.begin(5);
      for(let i=0;i<6;i++){const v=PV[i],px=x+(tx-x)*v,py=y+(ty-y)*v,q=hw*(1-.62*v)*(1+.05*Math.sin(t/70+v*7));pen.row(px-q,py,px+q,py,a*PG[i]);}
      // 足もとの白い玉と、種類の色のにじみ・左右へ伸びる光。大きさは画面で決め、幅の広いノーツでも広がりすぎない。フリックを払う前(soft)は、にじみだけ
      const soft=TILT[tone]!==undefined,z=calm?.62:.8+.2*P.size,rx=(w*.55+(soft?30:62)*k)*(1+.1*pul)*z,ry=(soft?44:80)*k*(1+.08*pul)*z;pen.dot(2,x,y,rx,ry,g*(soft?.6:.82+.18*pul));pen.ink(INK.WHITE);if(!soft){pen.dot(9,x,y+2*k,(w*.5+8*k)*(1+.07*pul),Math.min(46*k,Math.max(23*k,w*.52)),g);pen.dot(2,x,y,rx*.82,ry*.82,g*(.72+.2*pul));}pen.lens(0,x,y,w*(1.02+.1*pul),5.5*k,1,0,g*.9);
      if(!full||still||calm)return;
      // 押している間、指の所から火花が散り続ける(払う前のフリックでは出さない)
      if(!soft)for(let i=0,n=P.held,R=(58*k+w*.3)*P.far;i<n;i++){const c=t/(270+i*17)+i*.37,q=Math.floor(c),u=c-q,w1=1-u,r=Math.sin(q*12.9898+i*78.233)*.5+.5,r2=Math.sin(q*39.425+i*11.135)*.5+.5,b=(r-.5)*2.7,sa=Math.sin(b)*1.2,ca=Math.cos(b),s=R*(.45+.55*r2),d=s*(1-w1*w1*w1)+w*.12,v=s*3*w1*w1,vx=sa*v,vy=2*R*.3*u-ca*v,l=Math.sqrt(vx*vx+vy*vy)||1;
        pen.ink(i%2?ink:INK.WHITE);pen.needle(x+sa*d,y-ca*d+R*.3*u*u,vx/l,vy/l,(11+24*w1*w1)*k*(.4+.6*P.size),(1.6+r2)*k*P.size*(1-.45*u),g*Math.min(1,w1*2.3),i%2?11:1);}
      // 火の粉が、柱の中をのぼり続ける
      pen.ink(ink);const tall=y-ty;for(let i=0;i<7;i++){const c=t/(520+i*46)+i*.37,u=c-Math.floor(c),q=Math.sin(Math.floor(c)*12.9898+i*78.233)*.5,py=y-tall*.72*u,px=x+(tx-x)*.72*u+q*w*(1-.4*u);pen.needle(px,py,(tx-x)/tall*.7,-1,(9+9*(1-u))*k,1.5*k*(1-.4*u),g*Math.sin(Math.PI*u)*.95);}
    },
    clear(){for(const h of hits)h.on=false;},
  };
};

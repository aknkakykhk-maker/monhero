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

const rhythmCreateHitLight=pen=>{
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
  const SPRAY=Float32Array.of(-57,-13,1.3,-36,-29,1.7,-15,-53,1.4,9,-61,1.7,25,-28,1.2,44,-43,1.4,58,-9,1.2),TILT={up:0,left:-34,right:34};
  let W=0,H=0,line=0,air=0,k=1,big=1,depth=0,road=null,still=false,full=true,now=0,roll=20261222;
  const rnd=()=>{roll=(Math.imul(roll,1664525)+1013904223)|0;return (roll>>>0)/4294967296;};
  const hits=Array.from({length:POOL},()=>({on:false,rv:new Float32Array(24)}));let next=0;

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
  const BU=[0,.07,.2,.35,.5,.65,.8,.93,1];
  const bar=(x,y,w,h,g,ink,rainbow)=>{pen.begin(10);pen.ink(rainbow?BAR[0]:ink);for(let i=0;i<9;i++){const u=BU[i],e=i===0||i===8,hh=h/2*(e?.4:i===1||i===7?.86:1),px=x+(u-.5)*w;if(rainbow)pen.ink(BAR[Math.min(5,Math.floor(u*5.99))]);pen.row(px,y-hh,px,y+hh,e?0:g);}};
  // しぶき: 7本が、少しずつ遅れて上へ開く。良い判定は、きらめく粒が残る
  const spray=(h,x,y,reach,high,p,g,ink)=>{
    pen.ink(ink);for(let i=0;i<7;i++){const lag=.1*h.rv[i],u=clamp((p-lag)/(.96-lag));if(!(u>0&&u<1))continue;const r=out(u),px=SPRAY[i*3]/64*reach*(.12+.56*r),py=SPRAY[i*3+1]/72*high*(.17+.86*r),d=Math.sqrt(px*px+py*py)||1;
      pen.needle(x+px,y+py,px/d,py/d,d*(.46-.2*u)+4*k,(1+SPRAY[i*3+2]*.62)*k*(1-.55*u),g*(1-u)*(1+.22*u));}
    if(h.lvl>=3&&full){const n=h.lvl>3?6:3;pen.ink(h.lvl>3?INK.WHITE:ink);for(let i=0;i<n;i++){const u=clamp((p-.12-.14*h.rv[i+8])/(.8+.06*h.rv[i+9]));if(!(u>0&&u<1))continue;const q=h.rv[i+10]-.5,s=(1.5+1.9*h.rv[i+12])*k*(1-.4*u);pen.dot(1,x+q*reach*1.25*(.4+.6*out(u)),y-high*(.35+.95*h.rv[i+14])*out(u)-2,s,s*1.7,g*Math.sin(Math.PI*Math.min(1,u*1.15))*.95);}}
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
  const column=(h,c,tall,sx,g,heat)=>{
    const m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2,hw=(c.nr-c.nl)/2*sx,fw=(c.fr-c.fl)/2*sx;C2.nl=m-hw;C2.nr=m+hw;C2.ny=c.ny;C2.fl=fm-fw;C2.fr=fm+fw;C2.fy=c.fy;
    const top=tall/Math.max(1,c.ny-c.fy),rows=h.lvl===4?RAIN:PLAIN,ink=judgeInk(h.judgment);pen.begin(4);
    for(let i=0;i<6;i++){pen.ink(h.lvl===4?BOW[Math.min(4,i)]:i<1?ink:i<3?ink:INK.WHITE);step(C2,rows[i][0]*top,rows[i][1]*g);}
    // 芯の白い筋。柱より低く、上へ細く
    pen.ink(INK.WHITE);const v=top*(.5+.1*h.lvl),y1=c.ny+(c.fy-c.ny)*v;pen.beam(0,m,c.ny+1,Math.max(3,hw*.2),m+(fm-m)*v,y1,.8,g*(h.lvl===4?.6:.85),0);
    // 叩いた瞬間の白い勢い: 柱の幅いっぱいに白く、すぐ細くなって色へ替わる
    if(heat>.02){pen.begin(9);const v=top*(.2+.42*heat);for(let i=0;i<4;i++){const q=v*EV[i],cx=m+(fm-m)*q,py=c.ny+(c.fy-c.ny)*q,z=(hw+(fw-hw)*q)*EW[i];pen.row(cx-z,py,cx+z,py,EG[i]*heat);}}
    // 種類の色のふち
    pen.ink(INK[h.tone]||INK.TAP);for(const s of [-1,1]){const x0=m+s*hw*.94,x1=m+(fm-m)*top*.8+s*(hw+(fw-hw)*top*.8)*.94;pen.beam(1,x0,c.ny+1,2.6*k,x1,c.ny+(c.fy-c.ny)*top*.8,.7,g*.9,0);}
  };
  const C2={nl:0,nr:0,ny:0,fl:0,fr:0,fy:0},EV=[0,.3,.65,1],EW=[1,.94,.8,.6],EG=[.95,.8,.42,0];

  // フリックの炎: 払ったレーンの手前の光・羽(まん中の大きな炎)・舌14本・火の粉
  const FV=[-.05,.02,.14,.3,.48,.68,.86,1],FW=[.2,.56,.74,.64,.47,.3,.15,.03],FG=[0,.85,1,.84,.58,.33,.13,0],CV=[-.05,.01,.1,.22,.36,.52],CW=[.14,.4,.38,.25,.12,.02],CG=[0,1,1,.72,.32,0],TV=[-.12,.05,.2,.46,.76,1],TW=[.2,.72,1,.76,.4,.04],TG=[0,.62,.95,.74,.34,0],HV=[-.06,.1,.32,.62],HW=[.12,.6,.38,.02],HG=[0,1,.6,0];
  const flame=(h,x,y,w,t,busy)=>{
    const p=t/460;if(!(p>=0&&p<1))return;const ink=INK[h.flick]||INK.up,tilt=(TILT[h.flick]||0)*Math.PI/180,grow=out(clamp(p/.32)),a=p<.42?1:1-(p-.42)/.58;pen.ink(ink);
    {const c=road(h.center-h.width/2,h.center+h.width/2,0);if(c&&H>c.ny+2){const low=(c.ny-H)/(c.ny-c.fy);pen.begin(7);step(c,0,.8*a);step(c,low*.4,.48*a);step(c,low,.16*a);}}
    if(p<.56){// 羽。根元が白く熱く、先はほどけて消える
      const g=(p<.1?p/.1:1-(p-.1)/.46)*.8,len=Math.max(170,line*.98)*(.4+.6*grow),wide=Math.max(90,w*1.75)*(.82+.18*grow)/2,sw=(h.rv[0]-.5)*.1,ca=Math.cos(tilt+sw),sa=Math.sin(tilt+sw);
      for(let s=0;s<2;s++){const vs=s?CV:FV,ws=s?CW:FW,gs=s?CG:FG,m=s?g*1.2:g;pen.begin(s?0:5);for(let i=0;i<vs.length;i++){const v=vs[i],wob=Math.sin(v*5.4+h.rv[1]*6+p*9)*11*k*v,px=x+sa*len*v+ca*wob,py=y+3-ca*len*v+sa*wob,hw=wide*ws[i];pen.row(px-ca*hw,py-sa*hw,px+ca*hw,py+sa*hw,m*gs[i]);}}
      // 根元の白く熱いかたまり
      if(p<.3){const b=1-p/.3;pen.ink(INK.WHITE);pen.dot(0,x,y-4*k,wide*.85,24*k*(.7+.3*b),b);pen.ink(ink);}
      if(full)for(let i=0;i<8;i++){const v0=.05+.09*i,s=i%2?1:-1,l=len*(.2-.012*i),px=x+sa*len*v0,py=y-ca*len*v0,an=tilt+s*(.42-.02*i),q=wide*.3*s;pen.beam(1,px+ca*q*.4,py+sa*q*.4,2.4*k*(1-v0),px+ca*q+Math.sin(an)*l,py+sa*q-Math.cos(an)*l,.4,g*.75,0);}
    }
    const list=h.wisps||(h.wisps=rhythmFlickWisps(h.seed,14)),n=!full?8:busy>2?9:list.length;
    for(let j=0;j<n;j++){const q=list[j],u=(t-q.delay)/q.life;if(!(u>0&&u<1))continue;
      const e=1-(1-u)*(1-u),ang=tilt+(q.angle+q.curl*u)*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),d=q.dist*line*e,wob=Math.sin(u*TAU*1.1+q.phase)*7*u,px=x+q.x0*w+sa*d+ca*wob,py=y+2-ca*d+sa*wob,len=q.len*(.6+.95*e),wid=q.wid*(1-.5*u)*.46,g=u<.1?u/.1:(1-u)*(1.04-.1*u);
      for(let s=0,to=full&&busy<4?2:1;s<to;s++){const vs=s?HV:TV,ws=s?HW:TW,gs=s?HG:TG;pen.begin(s?1:8);for(let i=0;i<vs.length;i++){const v=vs[i],b=Math.sin(v*2.6+q.phase+u*5)*wid*.55*v+q.curl*.012*len*v*v,cx=px+sa*len*v+ca*b,cy=py-ca*len*v+sa*b,hw=wid*ws[i];pen.row(cx-ca*hw,cy-sa*hw,cx+ca*hw,cy+sa*hw,g*gs[i]);}}}
    for(let i=0;i<(full&&busy<3?12:6);i++){const q=list[i%list.length],u=(t-q.delay*.5)/(q.life*.95);if(!(u>0&&u<1))continue;const ang=tilt+(q.angle*1.6+(i%2?12:-12))*Math.PI/180,ca=Math.cos(ang),sa=Math.sin(ang),d=(q.dist+.27)*line*(1-(1-u)*(1-u)),px=x+q.x0*w*.6+sa*d,py=y-ca*d+u*u*28;
      pen.needle(px,py,sa,-ca,(5+15*(1-u))*k,(1.5+(i%3)*.4)*k*(1-.4*u),Math.min(1,(1-u)*1.3));}
  };

  // 叩いた1回(モンスターノーツのほか)
  const tap=(h,t,busy)=>{
    const high=h.sky,x=h.center*W,y=line-air*high,w=h.width*W;if(h.flick&&!high)flame(h,x,y,w,t,busy);
    const p=t/(high?380:340);if(p>=1)return;
    const energy=1-.36*h.crowd,room=(1-.24*h.crowd)*big,power=h.lvl>=2?1:h.lvl===1?.82:.6;
    // 柱: 叩いたコマから見える強さで立ち、細くなりながら上へ抜ける
    const up=p<.05?.62+7.6*p:p<.55?1-.2*(p-.05)/.5:.8*Math.pow(1-(p-.55)/.45,1.15),sx=p<.05?.9+2*p:1-.3*Math.pow((p-.05)/.95,1.4),sy=p<.05?.6+6*p:.9+.18*(p-.05)/.95;
    if(high>.02){const c=road(h.center-h.width/2,h.center+h.width/2,high);if(c&&(h.far===true||h.far==='far')){const g=up*energy*.84;pen.begin(4);pen.ink(INK.AIR);step(c,0,g);step(c,.23,g*.72);step(c,.47,g*.5);pen.ink(INK.AIR_TOP);step(c,.7,g*.33);step(c,1,g*.15);
        const m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2;pen.ink(INK.WHITE);pen.beam(0,m,c.ny,(c.nr-c.nl)*.11,m+(fm-m)*.6,c.ny+(c.fy-c.ny)*.6,.8,g,0);}
      else if(c&&h.far==='on')column(h,c,Math.max(96,Math.min(200,y*.42))*sy*big,sx*room/big,up*energy*.8,0);}
    else{const c=road(h.center-h.width*.6,h.center+h.width*.6,0);if(c)column(h,c,(h.fin?Math.max(120,Math.min(260,y*.56)):Math.max(96,Math.min(200,y*.42)))*sy*big,sx*room/big,up*energy*(.62+.095*h.lvl)*(h.flick?.62:1),p<.3?(1-p/.3)*(.55+.11*h.lvl)*energy*(h.flick?.7:1):0);}
    if(h.lite)return;
    // 線の上: 棒のまわりの明るみ → 棒
    const f=p<.06?.6+6.67*p:1-(p-.06)/.94,ink=high?INK.AIR:wordInk(h.judgment),bw=w*(p<.06?.8+3.7*p:1.02+.32*out((p-.06)/.94))*big;
    if(p<.42){const b=1-p/.42;pen.ink(h.lvl===4?INK.WHITE:ink);const ry=(20+16*h.lvl)*k*big*(.6+.4*b)*(high?.42:1);pen.dot(0,x,y-(high?ry*.55:7*k),w*.5*big,ry,b*power*.95);}
    if(f>.02){if(p<.5){pen.ink(h.lvl===4?INK.WHITE:ink);pen.dot(2,x,y,bw*.74,17*k*big*(1-p),f*.8*power);}bar(x,y,bw,14*(p<.06?1.2+11.7*p:1.9-1.6*(p-.06)/.94)*k*big+2,f,barInk(h.judgment,high>.02),h.lvl===4);}
    const open=1-Math.pow(Math.max(0,1-p/.88),3),reach=Math.max(34,Math.min(w*(h.fin?1.1:.94),W*.18,146))*room;
    if(h.lvl===1){if(p<.66){const r=(10+14*open)*room*k;pen.ink(ink);pen.dot(0,x,y,r*1.5,r,.95*(1-p/.66));}pen.lens(1,x,y,reach*(.3+.62*open),(3.2-1.6*p)*k,1,0,(1-p/.9)*power*energy);}
    else if(p<.88){const rw=reach*(.46+1.49*open),rh=Math.min(62,rw*Math.max(.18,Math.min(.36,.265-depth*.21)),high?Math.max(10,air*high*.85):H*.16);wave(h,x,y,rw,rh,(1-p/.88)*power*energy,h.lvl===4&&!high?INK.MON_TOP:ink,high>.02);}
    if(full)spray(h,x,y,reach*(h.lvl===4?1.12:1),Math.min(H*.21,high?102:86)*room*(h.lvl===4?1.15:1),p,Math.min(1,p*12)*power*energy,high?INK.AIR_SPRAY:h.fin?INK[h.tone]||INK.SPRAY:INK.SPRAY);
  };

  // モンスターノーツ: 金の平たい光が大きく開き、金の柱が奥へ伸びて、粒がのぼる
  const gold=(h,t)=>{
    const p=t/900;if(p>=1)return;const high=h.sky,x=h.center*W,y=line-air*high,w=Math.max(h.width*W,64*k);
    const c=road(h.center-h.width*.62,h.center+h.width*.62,high),up=p<.04?.55+11.25*p:p<.48?1-.28*(p-.04)/.44:.72*Math.pow(1-(p-.48)/.52,1.2),sx=p<.04?.86+7.5*p:p<.48?1.16-.16*(p-.04)/.44:1-.4*(p-.48)/.52,sy=p<.1?.7+8*p:p<.48?1.5+.6*(p-.1)/.38:2.1+.8*(p-.48)/.52;
    if(c){const tall=Math.max(96,Math.min(200,y*.42))*sy*big,top=Math.min(1,tall/Math.max(1,c.ny-c.fy)),m=(c.nl+c.nr)/2,fm=(c.fl+c.fr)/2,hw=(c.nr-c.nl)/2*sx,fw=(c.fr-c.fl)/2*sx;C2.nl=m-hw;C2.nr=m+hw;C2.ny=c.ny;C2.fl=fm-fw;C2.fr=fm+fw;C2.fy=c.fy;
      pen.begin(4);pen.ink(INK.MON_TOP);step(C2,0,up);pen.ink(INK.MONSTER);step(C2,.18*top,up*.82);step(C2,.42*top,up*.56);step(C2,.7*top,up*.26);step(C2,top,0);
      // 柱の中をのぼる光の筋
      if(!h.lite)for(let i=0;i<5;i++){const u=(t/520+h.rv[i])%1,q=(i+.5)/5*2-1,v0=u*top*.8,v1=Math.min(top,v0+.17*top),xa=m+(fm-m)*v0+q*.78*(hw+(fw-hw)*v0),xb=m+(fm-m)*v1+q*.78*(hw+(fw-hw)*v1);pen.ink(INK.MON_TOP);pen.beam(1,xa,c.ny+(c.fy-c.ny)*v0,1*k,xb,c.ny+(c.fy-c.ny)*v1,2.6*k,0,up*Math.sin(Math.PI*u)*.95);}}
    if(h.lite)return;
    // 平たい金の光: はじめ厚く、横へ広がって薄くなる
    const f=p<.04?.6+10*p:p<.42?1-.1*(p-.04)/.38:.9*Math.pow(1-(p-.42)/.58,1.1),fw2=w*(p<.04?.8+12.5*p:p<.42?1.3+.4*(p-.04)/.38:1.7+.4*(p-.42)/.58)*big,fh=14*(p<.04?1.8+35*p:p<.42?3.2-1.6*(p-.04)/.38:1.6-1.3*(p-.42)/.58)*k*big;
    pen.ink(INK.MONSTER);pen.dot(2,x,y,fw2*.86,fh*1.15+6,f*.95);pen.dot(0,x,y,fw2*.62,fh*.6+3,f);pen.ink(INK.MON_TOP);pen.lens(0,x,y,fw2*.8,fh*.2+1.5,1,0,f);
    // はじめの白い十字の光。粒は、柱のまわりをゆっくりのぼる
    if(p<.3){const u=p/.3,q=Math.cos(Math.PI/2*u);pen.ink(INK.WHITE);pen.dot(0,x,y,w*(.5+.3*u)*big,(22-8*u)*k*big,q);pen.lens(0,x,y,w*(.6+.4*u)*big,4*k,1,0,q);pen.lens(0,x,y-6*k,(30+34*u)*k*big,2.8*k,0,1,q*.9);pen.ink(INK.MONSTER);}
    if(full)for(let i=0;i<14;i++){const u=clamp((p-.03-.2*h.rv[i])/(.72+.2*h.rv[i+1]));if(!(u>0&&u<1))continue;const q=h.rv[i+2]*2-1,e=out(u),px=x+q*w*(.35+.65*e)*.9,py=y-(26+170*h.rv[i+4])*k*e*(1-Math.abs(q)*.3),s=(2+2.8*h.rv[i+6])*k*(1-.4*u);
      const f2=(1-u)*(1+.3*u);if(i%3===0)pen.dot(2,px,py,s*3.2,s*4,f2*(.6+.3*Math.sin(t/45+i)));pen.dot(1,px,py,s,s*1.6,f2);}
  };

  // 押さえている間の光。帯の上をなぞる光(trace)と、線の上から立つ柱(hold)
  const PV=[0,.1,.26,.5,.76,1],PG=[1,.86,.6,.32,.12,0];
  return {
    // このコマの大きさ。lineY … 判定線の高さ / airPx … 空中の線までの高さ / scale … 弾ける光の大きさの設定 / roadAt … 道の形を返す関数 / tilt … 視点の奥行き
    size(w,h,lineY,airPx,laneW,scale,tilt,roadAt,options){W=w;H=h;line=lineY;air=airPx;k=Math.max(.62,Math.min(1.7,Math.min(laneW/52.8,h/430)));big=scale;depth=tilt;road=roadAt;still=options.still;full=options.full;},
    // hit … rhythmSpawnHitEffect が渡す形 + tone(ノーツの種類)。lite … 演出量「最小」・軽量モード(空中の柱だけ)
    push(hit,start,lite,far){
      const h=hits[next];next=(next+1)%POOL;
      h.on=true;h.start=start;h.center=hit.center;h.width=hit.width;h.sky=hit.sky?hit.skyHeight??1:0;h.judgment=hit.judgment||'';h.lvl=hit.big?4:rhythmHitLightLevel(hit.judgment,hit.precise);h.big=!!hit.big;h.fin=!!hit.finish;h.flick=hit.flick||'';h.tone=hit.flick||hit.tone||'TAP';h.lite=lite;h.far=far;h.crowd=0;h.wisps=null;h.seed=(rnd()*4294967296)>>>0;
      for(let i=0;i<24;i++)h.rv[i]=rnd();
      // 近い所の連打・同時押しでは、外側の光だけを控えめにする
      if(!h.big){let count=0;for(const o of hits){if(!o.on||o===h||o.big||start-o.start>=190||Math.abs(o.sky-h.sky)>.28)continue;count++;if(Math.abs(o.center-h.center)<(o.width+h.width)*.77){const c=start-o.start<70?.6:1;o.crowd=Math.max(o.crowd,c);h.crowd=Math.max(h.crowd,c);}}if(count>=2)h.crowd=Math.max(h.crowd,Math.min(1,(count-1)*.36));}
    },
    press,
    // たまっている光を全部描く(ノーツより下)
    draw(t){now=t;let c=0,busy=0;for(const h of hits)if(h.on&&h.flick&&!h.sky&&t-h.start<330)busy++;for(const h of hits){if(!h.on)continue;const e=Math.max(0,t-h.start);if(e>=(h.big?900:h.flick&&!h.sky?460:h.sky?380:340)){h.on=false;continue;}if(h.big)gold(h,e);else tap(h,e,busy);c++;}return c;},
    // 帯の上をなぞる光: 指の所から奥へ、白い芯と種類の色のふち。pts は [中心x, y, 幅] を手前から並べた配列
    trace(pts,n,tone,g,t){if(n<2)return;pen.ink(INK[tone]||INK.HOLD);pen.begin(4);const y0=pts[1],far=Math.max(1,y0-pts[(n-1)*3+1]),pul=.93+.07*Math.sin(t/90);for(let i=0;i<n;i++){const o=i*3,hw=pts[o+2]*.46,u=clamp((y0-pts[o+1])/far);pen.row(pts[o]-hw,pts[o+1],pts[o]+hw,pts[o+1],g*pul*(1-u)*(1-.35*u));}
      // 前からの3本の白い筋。まん中は太く、左右は細く。手前ほど白く熱く、奥へ細く消える
      pen.ink(INK.WHITE);for(let s=-1;s<2;s++){pen.begin(s?1:9);for(let i=0;i<n;i++){const o=i*3,u=clamp((y0-pts[o+1])/far*(s?1.35:1.15)),w=pts[o+2],cx=pts[o]+s*w*.33,hw=s?w*(.085-.035*u):w*(.21-.1*u);pen.row(cx-hw,pts[o+1],cx+hw,pts[o+1],g*pul*(1-u)*(1-u*.25)*(s?.95:1));if(u>=1)break;}}},
    // 線の上から立つ柱。(tx,ty) … 柱の先(道の奥へ向く) / charge … 溜め具合 0〜1
    hold(x,y,w,tx,ty,tone,g,charge,t){
      const ink=INK[tone]||INK.HOLD,pul=.5-.5*Math.cos(t/140),a=g*(.66+.22*charge+.12*pul),hw=w*.6;pen.ink(ink);pen.begin(5);
      for(let i=0;i<6;i++){const v=PV[i],px=x+(tx-x)*v,py=y+(ty-y)*v,q=hw*(1-.62*v)*(1+.05*Math.sin(t/70+v*7));pen.row(px-q,py,px+q,py,a*PG[i]);}
      // 足もとの白い玉と、種類の色のにじみ・左右へ伸びる光。大きさは画面で決め、幅の広いノーツでも広がりすぎない。フリックを払う前(soft)は、にじみだけ
      const soft=TILT[tone]!==undefined,rx=(w*.55+(soft?30:62)*k)*(1+.1*pul),ry=(soft?44:80)*k*(1+.08*pul);pen.dot(2,x,y,rx,ry,g*(soft?.6:.82+.18*pul));pen.ink(INK.WHITE);if(!soft){pen.dot(9,x,y+2*k,(w*.5+5*k)*(1+.06*pul),Math.min(42*k,Math.max(20*k,w*.5)),g*.95);pen.dot(2,x,y,rx*.76,ry*.76,g*(.62+.2*pul));}pen.lens(0,x,y,w*(1.02+.1*pul),5.5*k,1,0,g*.9);
      if(!full||still)return;
      // 火の粉が、柱の中をのぼり続ける
      pen.ink(ink);const tall=y-ty;for(let i=0;i<7;i++){const c=t/(520+i*46)+i*.37,u=c-Math.floor(c),q=Math.sin(Math.floor(c)*12.9898+i*78.233)*.5,py=y-tall*.72*u,px=x+(tx-x)*.72*u+q*w*(1-.4*u);pen.needle(px,py,(tx-x)/tall*.7,-1,(9+9*(1-u))*k,1.5*k*(1-.4*u),g*Math.sin(Math.PI*u)*.95);}
    },
    clear(){for(const h of hits)h.on=false;},
  };
};

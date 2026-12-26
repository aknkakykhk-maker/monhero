// t14　ユグドラシルの葉にキュービが明かりを当てる。敵の一撃でほどけた葉の向こうから、本物のハムが踏み込む。
const BEAT_QUEST_SCENE_T14 = Object.freeze({
  flow: [0, 1, 2, 3, 'N', [0, 7100], [7100, 7980, 4]], again: [0, 7100], key: [4110, 6740], hits: [5320],
  num: (t, wide) => t >= 6120 ? [.5,-2] : wide ? [.182,.16] : [.5,.139],
  se: [[80,'k-gust-1',-6],[410,'mb-p-glint',-4],[990,'k-gust-2',-6],[1310,'crit-ring',-4],
    [1800,'mb-p-leap',-3],[2160,'k-gust-1',-6],[2460,'k-foot-1',-3],[2660,'rise',-5],[3080,'k-whip-1',-2],
    [3340,'k-gust-2',0],[3580,'k-foot-2',-4],[4070,'k-foot-1',-5],[4270,'k-foot-2',-4],
    [4480,'k-foot-1',-2],[4680,'mb-p-gather-l',-4],[5070,'k-thrust-1',-1],[5320,'k-palm-1',2],[5324,'low-3',2],
    [5340,'k-quake-1',0],[5510,'k-blast-1',-4],[5970,'k-body-2',-2],[6540,'mb-p-glint',-5]],
  stage: {
    rigs: { Ham: BEAT_QUEST_HAM_RIG, Yggdrasil: BEAT_QUEST_RIG_YGGDRASIL },
    team: [['im'], ['im'], ['im']], foe: ['im'],
    sheets: ['fire', ...beatQuestPowerSheets(['Y'],['hit'])],
    tex: ['grove','blade0','blade1','blade2','decoy','gY','gO','gG','fxRingO','fxRingG','fxSwirlG','fxSwirlO','fxBurstO',
      ...beatQuestPowerTex(['Y'],['hit'])],
    make: Q => {
      const { make, hs, tex, team, skin, lin }=Q;
      const forest = new Image();
      forest.src = 'images/story-bg/bq3_bg_grove.jpg';
      const blade = (rim, bottom, top) => () => make(80, 48, (g) => {
        g.fillStyle = bottom; g.strokeStyle = rim; g.lineWidth = 3;
        g.beginPath(); g.moveTo(2, 25); g.bezierCurveTo(25,-2,47,0,77,24);
        g.bezierCurveTo(54,50,23,52,2,25); g.fill(); g.stroke();
        g.fillStyle = top; g.beginPath(); g.moveTo(6,24); g.bezierCurveTo(27,2,48,3,74,24);
        g.lineTo(40,20); g.fill();
        g.strokeStyle = '#ffffae'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(2,26); g.quadraticCurveTo(33,19,65,24); g.stroke();
      });
      return {
        ...beatQuestComboFxArt(Q,['G','O']), ...beatQuestPowerCut(Q,['Y']),
        grove: () => forest,
        gG: () => Q.glow('#79dc3e'),
        bakeFoe: () => (o) => beatQuestGolemBake({make, skin, team:[{art:o}]}, 0, 'im'),
        blade0: blade('#355423','#419440','#b6e452'), blade1: blade('#635119','#b88415','#ffef62'),
        blade2: blade('#154932','#177742','#65c475'),
        // 耳、足、両手の輪郭は立ち絵から取る。内側まで木の葉を重ねておく。
        decoy: () => make(210, 364, (g,w,h) => {
          const o = team[0].art;
          if (!o) return;
          g.drawImage(o.im, ...o.r, 0, 0, w, h);
          g.globalCompositeOperation = 'source-in';
          g.fillStyle = lin(g,h,[[0,'#ccfc59'],[0.5,'#317b30'],[1,'#11402b']]);
          g.fillRect(0,0,w,h); g.globalCompositeOperation = 'source-atop';
          for (let i=0;i<370;i++) {
            const x=hs(i*9.7)*w, y=hs(i*3.4)*h;
            g.save(); g.translate(x,y); g.rotate(5*hs(i*2.8)); g.globalAlpha=0.72;
            g.drawImage(tex('blade'+(i%7===0?1:y<h*0.52?0:2)),-17,-10,34,20);
            g.restore();
          }
        })
      };
    },
    warm: (X,A) => [() => {
      const o=A.foe;
      if (o && /golem/i.test(o.im.src || '')) A.t14stone=X.tex('bakeFoe')(o);
    }]
  },
  draw: (K0,clock) => {
    const K=beatQuestStageKit(K0), {g,W,H,U,wide,A,X,seg,mix,out,inn,cl,cap,pic,light,shadow,limp,body,rnd}=K;
    // 当たったところで絵を80ms固定し、踏み込み後の戻りで実時間に合流。
    const P=beatQuestPowerKit(K), ms=clock-5320;
    const t=ms<0 ? clock : clock-Math.min(ms,80)*(1-seg(clock,5400,6010));
    const [ha,ky,yg]=cap.map(q=>q.art), {ham,paw,reach}=beatQuestHamKit(K), fox=beatQuestKyubiKit(K);
    const stone=A.t14stone ? beatQuestGolemKit({...K,X:{...X,tex:k=>k==='golem-im'?A.t14stone:X.tex(k)}}).golem : null;
    const p=(s,e)=>seg(t,s,e), ease=u=>u*u*(3-2*u), hop=u=>Math.sin(Math.PI*u), {sin,cos}=Math;
    const floor=H*(wide?0.88:0.8), size=Math.min(U,wide?W/1.95:W);
    const leaf=(i,x,y,w,a=1,r=t/235)=>pic('blade'+(i%3),x,y,w,w*(0.18+0.45*Math.abs(sin(r+i))),{rot:i*2.47+r,a});
    const foe=(x,y,h,o={},turn=0)=>{
      if (o.a<=0) return;
      shadow(x,h*.38,.36*(o.a??1),floor);
      // 敵は足を支点にせず、空中では体の中心の周りに回る。
      g.save(); g.translate(x,y-h*.5); g.rotate(turn); g.translate(-x,-y+h*.5);
      if (stone) stone(x,y,h,{skin:'im',...o});
      else if (A.foe) limp(A.foe,x,y,h,{...o, sy:1-0.15*(o.crouch||0)});
      g.restore();
    };
    const friends=(x1,y1,x2,y2,h,gesture,flip)=>{
      const sway=sin(t/201), lift=sin(t/250);
      shadow(x1,h*0.34,0.29,y1);
      body(yg,'Yggdrasil',x1,y1,h,{rot:0.04*sway+gesture*0.085,
        pose:{girl:[0.05*lift+0.1*gesture],leaf:[0.09*sway-0.35*gesture]}});
      const pos=fox(ky,x2,y2-0.04*h*lift,h*0.91,{rot:-0.08*sway-0.13*gesture,flip,mid:0.48,fan:0.5*lift+gesture,sway});
      if(pos) {
        light('gO',...pos,h*(0.42+0.42*gesture),0.65);
        light('gY',...pos,h*(0.17+0.16*gesture),0.85);
      }
      return pos;
    };
    const go=(s,e)=>ease(p(s,e)), arc=(s,e)=>hop(p(s,e));
    const cast=arc(100,1250), split=go(1160,1770), jump=p(1790,3210), lift=hop(jump);
    const enter=go(2010,2740), wind=go(2600,3120), swing=inn(p(3100,3370));
    const miss=out(p(3370,3660)), lost=go(3650,3910)-go(4120,4370), run=go(3940,4590);
    const brace=go(4470,4990), step=inn(p(5010,5320)), impact=p(5320,5890), throwBack=out(p(5470,6010));
    const recover=go(5530,6000), ending=go(5950,6510), power=brace-step, punch=step-recover;
    const fade=(a,fn)=>{if(a<=0)return;g.save();g.globalAlpha*=Math.min(1,a);fn();g.restore();};
    // 発光の中心を細く残した光条。発射点も着点も、動いている個体に合わせて動かす。
    const ray=(x,y,u,v,w,c,core)=>{
      const d=Math.hypot(u-x,v-y); if(d<1||w<=0)return;
      g.save();g.translate(x,y);g.rotate(Math.atan2(v-y,u-x));
      const grad=g.createLinearGradient(0,0,d,0);grad.addColorStop(0,c+'00');grad.addColorStop(.745,c);grad.addColorStop(1,core);
      g.fillStyle=grad;g.beginPath();g.moveTo(0,0);g.lineTo(d*.82,-w);g.lineTo(d,0);g.lineTo(d*.82,w);g.closePath();g.fill();
      g.fillStyle=core;g.beginPath();g.moveTo(.35*d,0);g.lineTo(.84*d,-.34*w);g.lineTo(d,0);g.lineTo(.84*d,.34*w);g.fill();g.restore();
    };
    const burst=(x,y,r,c,a)=>fade(a,()=>{
      for(let j=0;j<4;j++){
        const dx=cos(j*Math.PI/2+.19)*r,dy=sin(j*Math.PI/2+.19)*r;
        ray(x+dx,y+dy,x,y,r*.096,c,'#fffde6');
      }
    });
    const oval=(x,y,rx,ry,col,width,a,rot=0)=>fade(a,()=>{
      if(rx<=0||ry<=0)return;
      g.beginPath();g.ellipse(x,y,rx,ry,rot,0,Math.PI*2);g.strokeStyle=col;g.lineWidth=width;g.stroke();
    });
    // 葉を送り出す目、提灯に火を入れる目、最後に拳を握る目。
    // 立ち絵の目の高さを基準に寄り、左右の斜めの窓を別々の時刻に開く。
    const faceCut=(i,start,finish)=>{
      if(t<=start||t>=finish)return;
      const o=cap[i].art;if(!o)return;
      const isHam=i===0, side=i===1?-1:1, dir=isHam&&!wide?0:side;
      const u=p(start,finish),slide=out(p(start,start+156))-inn(p(finish-165,finish));
      const w=wide?W*(isHam?.315:.331):W*(isHam?1.046:.51);
      const h=wide?H*(isHam?.77:.712):H*(isHam?.307:.295);
      const x=W*.5-dir*(W*.5-w*.498+w*1.16*(1-slide));
      const y=H*(wide?(isHam?.505:.58):isHam?.296:.316)-(dir?0:h*1.68*(1-slide));
      const color=['#ffa229','#ffc334','#8beb67'][i],deep=['#48151a','#4b164f','#013a2d'][i];
      const cut=new Path2D();
      cut.moveTo(-w*.654,-h*.585);cut.lineTo(w*.564,-h*.458);
      cut.lineTo(w*.426,h*.488);cut.lineTo(-w*.654,h*.585);cut.closePath();
      g.save();g.translate(x,y);g.scale(side,1);
      g.lineJoin='round';g.strokeStyle='#120d1d';g.lineWidth=7;g.stroke(cut);
      g.strokeStyle=color;g.lineWidth=4;g.stroke(cut);g.clip(cut);
      const bg=g.createLinearGradient(-w*.5,-h*.5,w*.5,h*.5);
      bg.addColorStop(0,deep);bg.addColorStop(.55,color);bg.addColorStop(1,deep);
      g.fillStyle=bg;g.fillRect(-w,-h,2*w,2*h);
      pic(i===2?'fxSwirlG':'fxSwirlO',0,0,w*1.52,0,{rot:t/260,a:.81,op:'lighter'});
      for(let j=0;j<17;j++){
        const a=(u*1.31+rnd(j*19+52))%1,yy=h*(rnd(j+16)-.5);
        ray(w*(a*1.54-1.013),yy+h*.06,w*(a*1.54-.608),yy,h*(.006+.012*rnd(j+8)),color,'#fff9d5');
      }
      g.scale(side,1);
      const [left,top,sw,sh]=o.r,ax=[.523,.527,.508][i],ay=[.414,.264,.325][i];
      const fw=Math.min(w,h)*[1.36,2.26,2.19][i]*(.969+.137*u);
      const fh=fw*sh/sw;
      g.translate(w*side*(.023+.063*u),h*(.016-.048*u));
      g.rotate(side*(.093-.138*u));
      g.drawImage(o.im,left,top,sw,sh,-fw*ax,-fh*ay,fw,fh);
      g.restore();
      // 縁に沿って短い光を一度だけ走らせる。
      const r=out(p(start+40,start+427));
      burst(x+side*w*(.564-.138*r),y+h*(-.458+.946*r),size*.16,color,hop(r));
    };
    // 位置が飛ばないよう、跳び越し・空振り・反撃を同じカメラで追う。
    const im=X.tex('grove'),zoom=1.36+.11*run+.17*brace-.19*throwBack;
    g.save();
    if(!A.calm && ms>=P.STOP && ms<550) P.quake(ms,wide?.062:.036);
    if(im && im.complete && im.naturalWidth) {
      const z=Math.max(W/im.naturalWidth,H/im.naturalHeight)*zoom,w=im.naturalWidth*z,h=im.naturalHeight*z;
      g.drawImage(im,(W-w)*(.86+.118*split-.16*step),(H-h)*(.66-.13*lift),w,h);
    } else K.bg();
    K.fill('#09142c',.35+.15*cast+.18*arc(2580,3520)+.57*brace-.67*go(5530,6450));
    if(t>=5320 && t<5480) K.fill('#240411',.71*(1-go(5320,5480)));
    for(let i=0;i<11;i++){
      const u=(rnd(61+i)+t/(4900+200*i))%1;
      leaf(i,W*((rnd(i*3+72)+u*.4)%1),H*u,size*(.018+.022*rnd(i+94)),.5);
    }
    const center=W*.5, base=size*(wide?.609:.605), decoyX=W*mix(.5,wide?.292:.202,split);
    const dh=base*(1-(wide?.017:.175)*split), gone=go(1390,1980);
    const left=W*(wide?.181:.24)-W*.18*gone, right=W-left;
    const fy=(wide?floor-size*.021:H*.443)-size*.275*gone;
    if(gone<1)fade(1-gone,()=>{
      const f=size*(wide?.548:.449)*(1-.51*gone);
      const lamp=friends(left,fy,right,fy,f,cast,false);
      if(lamp && t<1600){
        const u=out(p(305,995)), x=mix(lamp[0],center,u),y=mix(lamp[1],floor-base*.33,u);
        fade(arc(295,1490),()=>{
          for(const d of [-1,0,1])ray(lamp[0],lamp[1],x,y+base*d*.14,size*(d?.011:.027),'#ff9912','#fff9bb');
          light('gY',x,y,size*.28,.66);burst(...lamp,size*.156,'#ffe987',1);
        });
      }
    });
    // おとりは同じ場所に重ねて消し替えず、本物の足元から左に分離する。
    if(t>800 && t<3720){
      const decay=go(3330,3720), a=go(840,1270)*(1-decay);
      shadow(decoyX,.26*dh,.42*a,floor);
      light('gY',decoyX,floor-dh*.51,dh*.74,a*.45);
      pic('fxRingG',decoyX,floor-dh*.019,dh*.904,dh*.195,{a:.84*a,op:'lighter'});
      pic('fxSwirlG',decoyX,floor-dh*.481,dh*1.31,0,{rot:-t/194,a:a*arc(810,2230)*.81,op:'lighter'});
      // 拳が通った中央から葉がほどけ、耳の形が最後まで残る。
      for(let j=0;j<9;j++){
        const dist=Math.abs(j-4), f=go(3320+dist*40,3530+dist*52);
        if(f>=1)continue;
        const dy=dh*(j-4)/9;
        g.save();g.translate(decoyX-dh*f*(.26+.126*rnd(j+8)),floor-dh*.5+dy*(1+.53*f));
        g.rotate(f*(rnd(j+66)-.5)*1.21);g.beginPath();g.rect(-dh*.5,-dh/18-.6,dh,dh/9+1.2);g.clip();
        pic('decoy',0,-dy,dh*.577,dh,{a:go(840,1270)*(1-f)});g.restore();
      }
    }
    if(t<1770){
      for(let j=0;j<46;j++){
        const v=seg(t,85+j*13,960+j*17);if(v<=0||v>=1)continue;
        const q=ease(v),b=hop(q);
        const x=mix(left,decoyX,q)+size*.126*sin(j*.21+q*7)*q;
        const y=mix(fy-size*(wide?.45:.33),floor-dh*(.05+rnd(j+40)*.89),q)-size*.089*b;
        leaf(j,x,y,size*(.039+.053*rnd(j+94)),cl(hop(v)*3),j+t/173);
      }
    }
    const eh=size*mix(wide?.642:.502,wide?.654:.499,run)-size*(wide?.158:.069)*arc(2000,3000);
    const enemyStart=W*(wide?.643:.609),strikeX=decoyX+eh*(stone?.878:.39);
    const enemyEnd=W*(wide?.464:.352), flight=p(5370,6020), away=1-(1-flight)**1.78;
    const ex=mix(mix(mix(mix(W+size*.35,enemyStart,enter),strikeX,swing),enemyEnd,run),
      W*(wide?-.097:-.118),away);
    const scale=1-.814*away, ehNow=eh*scale;
    const eye=hop(flight),ey=floor-size*.012*arc(2080,2770)-H*(wide?.157:.431)*eye-eh*(1-scale)*.45;
    const faceAngle=-.64+.52*lost+1.48*run-1.74*step;
    if(t>2010 && flight<1)foe(ex,ey,ehNow,{
      a:1-go(5850,6010),rot:.038*wind-.15*swing+.065*run-.184*throwBack+.22*ending,
      L:[.13+2.04*wind-.76*swing-.67*miss-.48*run+.65*punch,-.33*wind+.13*swing+.28*miss-.61*run,1,1,true],
      R:[.05+.22*wind-.42*swing-.23*run+.65*throwBack,-.29],
      look:faceAngle,nod:.17*wind-.28*swing+.27*miss-.24*step,crouch:.42*(wind-swing)+.31*(miss-run)+.46*ending,
      face:t>=3610&&t<5140?'oops':t>=5140&&t<5860?'scared':''
    },-5.81*away);
    if(t>=3130 && t<4220){
      const sweep=arc(3160,3530),px=decoyX,py=floor-dh*.48;
      if(sweep>0)fade(sweep*.68,()=>{
        pic('fxSwirlG',px,py,dh*(.74+miss*.62),0,{a:.94,rot:-t/83,op:'lighter'});
        ray(ex,py-eh*.23,px-dh*.06,py,eh*.036,'#bcf9e2','#ffffde');
        ray(ex,py-eh*.28,px,py-eh*.081,eh*.016,'#bcf9e2','#ffffde');
      });
      if(lost)for(let j=-1;j<=1;j++){
        g.save();g.translate(ex-eh*.12,ey-eh*.97);g.rotate(j*.61);g.scale(lost,lost);
        g.fillStyle='#ffdc4a';g.strokeStyle='#803313';g.lineWidth=eh*.011;
        g.beginPath();g.moveTo(0,0);g.lineTo(-eh*.03,-eh*.141);g.lineTo(eh*.03,-eh*.141);g.closePath();g.fill();g.stroke();g.restore();
      }
      for(let j=0;j<71;j++){
        const u=seg(t,3320+j*2,4000+j*3);if(u<=0||u>=1)continue;
        const v=out(u),a=j*2.4,d=dh*v*(.283+.51*rnd(j+63));
        leaf(j,px+d*cos(a)-dh*.148*v,py+d*sin(a)+dh*(u*u*.62-.28*v),dh*(.064+.086*rnd(j+5)),1-u*u,j+u*8);
      }
    }
    // 反撃で舞い上がった葉の間から、三人がそれぞれ違う間でポーズを取る。
    const celebrate=arc(6180,6850), cheers=arc(6460,7130);
    if(ending>0){
      const f=size*(wide?.68:.511),y=(wide?floor:H*.457)-size*.037*celebrate;
      const x1=W*mix(-.159,wide?.202:.247,ending),x2=W-x1;
      fade(ending,()=>{
        for(const [x,c] of [[x1,'G'],[x2,'O']]){
          light(c==='G'?'gG':'gO',x,y-f*.49,f*.661,.64);
          pic('fxRing'+c,x,y,f*1.09,f*.19,{a:.83,op:'lighter'});
          pic('fxSwirl'+c,x,y-f*.5,f*1.34,0,{a:.44,rot:(c==='G'?-1:1)*t/516,op:'lighter'});
        }
        friends(x1,y-f*.113*celebrate,x2,y-f*.155*cheers,f,.31+.64*celebrate,false);
        for(let j=0;j<22;j++){
          const u=(rnd(j+211)+t/1480)%1;
          const side=j%2?x1:x2;
          const x=side+f*(rnd(8*j+11)-.5)*1.1;
          if(Math.abs(x-side)<f*.206)continue;
          burst(x,y-f*(.18+.92*u),size*(.029+.073*rnd(j+66)),j%2?'#b9ff8b':'#ffb248',hop(u));
        }
      });
    }
    // 本物は仲間が作った影から抜け、敵を弧を描いて跳び越す。着地後も位置関係を保つ。
    const rhythm=(t-3980)*Math.PI/187,walk=arc(3890,4620),stride=cos(rhythm)*walk;
    const rest=go(2860,3210), crouch=arc(1520,1900), bound=arc(5000,5320);
    const sizeRun=size*(wide?.787:.622), backH=size*(wide?.515:.435);
    const hh=mix(mix(base,backH,rest),sizeRun,run)-size*(wide?.368:.173)*lift+size*(wide?.065:.03)*ending;
    const backX=W*(wide?.857:.815), beforeX=W*(wide?.764:.742), contactX=enemyEnd+eh*.635;
    const hx=mix(mix(mix(mix(center+size*.065*split,backX,ease(jump)),beforeX,run)+size*.039*power,contactX,step)
      +size*(wide?.134:.105)*recover,center,ending);
    const floorHam=floor+size*.032*run+(wide?0:H*.095)*ending;
    const hy=floorHam-size*((wide?.602:.93)*lift+.066*Math.abs(sin(rhythm))*walk+.069*bound+.072*arc(5750,6120)
      -.024*crouch-.026*power+.082*cheers);
    const tilt=.04*sin(t/171)+.123*crouch+.282*lift-.29*walk+.185*power-.334*punch+.073*cheers;
    const at=(u,v)=>[hx+hh*(u*cos(tilt)-(v+.53)*sin(tilt)),hy+hh*(u*sin(tilt)+(v+.53)*cos(tilt)-.53)];
    const shoulder=at(-56/915,-416/915);
    const warm=go(4100,4510)-go(5830,6120), hold=arc(4310,5330);
    const glove=at(-.245-.053*cast+.096*power,-.335-.165*cast+.143*stride-.09*power);
    // 肩から先の長さが切り替えの瞬間に縮まないよう、元の手首の位置から握り込む。
    const leftArm=.13+.63*cast+.47*lift+.42*stride+.43*ending+.53*cheers,flap=.15*sin(t/120)*lift;
    const wrist=at((-56-207*sin(.981+leftArm))/915,(-416+207*cos(.981+leftArm))/915);
    const palm=[mix(mix(wrist[0],glove[0],warm),enemyEnd+eh*.222,punch),
      mix(mix(wrist[1],glove[1],warm),floor-eh*.506,punch)];
    const fist=hh*(.072+.017*warm+.039*punch);
    if(ending>0){
      const k=hh*(.67+.086*cheers);
      light('gY',hx,hy-hh*.452,k,ending*.54);
      pic('fxRingO',hx,floorHam,hh*(1+.1*celebrate),hh*.147,{a:ending,op:'lighter'});
    }
    shadow(hx,hh*(.309-.108*lift),.39-.19*lift,floorHam);
    if(t>940&&t<1920){
      const flare=arc(940,1920);
      light('gY',center,floor-base*.51,base*.84,flare*.57);
      for(let i=0;i<18;i++){
        const a=i*2.399,v=seg(t,980+i*7,1660+i*13);
        burst(decoyX+base*(.2+.237*v)*cos(a),floor-base*.47+base*(.312+.244*v)*sin(a),
          size*(.029+.042*rnd(i+28)),'#dcff8d',hop(v));
      }
    }
    if(t>=1780&&t<2690){
      for(let j=0;j<13;j++){
        const q=seg(t,1750+18*j,2260+j*30),l=q*(.17+.164*rnd(j+39));
        leaf(j,center+size*(.02+cos(j*2.4)*l),floor-size*hop(q)*(.046+.161*rnd(j+2)),
          size*(.031+.019*rnd(j+3)),hop(q));
      }
    }
    // 提灯と同じ金と葉の黄緑が拳に集まる。光を絞ってから、一歩の踏み込みで押し込む。
    if(power>0){
      for(let j=0;j<16;j++){
        const q=seg(t,4360+j*22,4820+j*23),a=j*2.399+q*.85;
        const x=palm[0],y=palm[1],d=hh*(.39-.31*q);
        if(q<=0||q>=1)continue;
        fade(hop(q),()=>ray(x+(d+hh*.106)*cos(a),y+(d+hh*.106)*sin(a),
          x+d*cos(a),y+d*sin(a),hh*.008,j%2?'#f38e14':'#9cef3a','#fff7d3'));
        if(j%2)leaf(j,x+d*cos(a),y+d*sin(a),hh*.066,hop(q),j+q*6);
      }
      light('gO',...palm,hh*.399,power*.91);
      light('gY',...palm,hh*.218,hold*.86);
    }
    if(t>=5030&&t<5560){
      const trail=arc(5030,5560);
      for(let j=-2;j<=2;j++){
        const dy=j*.039*hh;
        fade(trail*.81,()=>ray(beforeX+hh*.03,palm[1]+dy*1.55+hh*.043,
          palm[0],palm[1]+dy,size*(j===0?.06:.016),j%2?'#ff821d':'#ffdf58','#fff9cd'));
      }
    }
    // 攻撃側の肩と拳を同じ座標で結び、見えている拳の先を発光点にする。
    ham(ha,hx,hy,hh,{
      rot:tilt,mid:.53,armL:{a:leftArm,curl:.05*stride,z:warm>0?0:1},
      armR:{a:.105+.59*cast+.78*lift+.53*walk-.45*stride+.33*power+1.13*punch+1.14*ending+.388*cheers,curl:-.364*punch},
      pose:{hl:[-.064*crouch-.46*lift+.548*stride+.345*punch-.31*power-.24*cheers],
        hr:[.078*crouch+.51*lift-.548*stride-.356*punch+.29*power+.33*cheers],fl:[.267*lift+.383*stride],fr:[-.32*lift-.336*stride],
        el:[-.191*cast-.69*lift+flap+.42*walk+.43*punch+.08*sin(t/142)],
        er:[.192*cast-.51*lift+flap+.52*walk+.43*punch+.08*sin(t/143)]}
    });
    if(warm>0){
      const [vx,vy]=palm;
      reach(ha,...shoulder,hh*.046,vx,vy,fist*.744);
      paw(ha,vx,vy,fist,{rot:-.44*power-.19*step});
      if(power>0){
        pic('fxSwirlO',vx,vy,fist*(6.7-3.8*power),0,{a:power,rot:t/99,op:'lighter'});
        pic('fxRingG',vx,vy,fist*(4.5-.8*power),0,{a:power*.9,rot:-t/139,op:'lighter'});
        const r=fist*(1.11+.62*(1-hold));
        oval(vx,vy,r,r,'#ffe38c',size*.009,power);
        for(let j=0;j<3;j++)burst(vx+r*cos(j*2.094+t/114),vy+r*sin(j*2.094+t/114),size*.044,'#ff921a',power);
      }
    }
    if(t>=5320&&t<6120){
      // 金色の芯から二重の衝撃波へ。本編の星、衝撃、破片、土煙は焼いた画像を使う。
      const x=enemyEnd+eh*.088,y=floor-eh*.536;
      const release=go(5360,5710), age=P.stopped(ms)?36:ms;
      const radius=eh/P.M;
      if(!A.calm)K.fill('#ffebbf',.19*(1-cl((ms-80)/110)));
      P.flare(x,y,age,{s:3,r:radius*.914,rot:-.17});
      P.blow(x,y,floor,age,{r:radius*1.058,n:8,s:16,rot:-.133,flat:.811});
      P.ground(x,floor,age,{r:radius*.965,crack:null});
      if(impact<1){
        const strength=(1-impact)**2;
        pic('fxBurstO',x,y,eh*(1.792+out(impact)*.751),0,{rot:-.17,a:.81*strength,op:'lighter'});
        pic('fxRingG',x,y,eh*(1.2+out(impact)*2.04),0,{a:.64*strength,op:'lighter'});
      }
      if(flight>0&&flight<1){
        const s=ehNow;
        P.sparks(ex,ey-s*.512,ms-86,eh*.59,{n:12,s:74,dur:602,up:.61});
        light('gO',ex,ey-s*.46,s*.59,.31*eye);
      }
      const blow=p(5370,6120);
      for(let j=0;j<29;j++){
        const a=j*2.4,d=(.21+.84*rnd(j+19))*out(blow);
        leaf(j,x+size*(cos(a)*d-.22*release),y+size*(sin(a)*d+.43*blow*blow),
          size*(.036+.049*rnd(j+40)),arc(5360,6120),j+blow*9);
      }
    }
    for(let j=0;j<10;j++){
      const u=(rnd(53+j)+t/9300)%1;
      leaf(j,u*W,H*(.953+.029*sin(j*7+t/418)),size*(.032+.071*rnd(j+662)),.72,t/625);
    }
    faceCut(2,0,925);
    faceCut(1,307,1200);
    faceCut(0,4200,5060);
    g.restore();
  }
});

// t14　ユグドラシルの葉にキュービが明かりを当てる。敵の一撃でほどけた葉の向こうから、本物のハムが踏み込む。
const BEAT_QUEST_SCENE_T14 = Object.freeze({
  flow: [0, 1, 2, 3, 'N', [0, 6400], [6400, 7280, 4]], again: [0, 6400], key: [4310, 6220], hits: [4860],
  num: (t, wide) => wide ? [0.21, 0.18] : [0.5, 0.16],
  se: [[80,'k-gust-1',-6],[510,'mb-p-glint',-4],[1050,'k-gust-2',-6],[1430,'crit-ring',-6],
    [1910,'k-foot-1',-4],[2460,'rise',-6],[2820,'k-whip-1',-2],[2990,'k-gust-1',0],[3290,'k-foot-2',-4],
    [3700,'k-foot-1',-4],[3900,'k-foot-2',-3],[4100,'k-foot-1',-2],[4410,'k-foot-2',-2],[4740,'k-thrust-1',-1],
    [4860,'k-palm-1',2],[4862,'low-3',2],[4870,'k-quake-1',0],[5170,'k-blast-1',-4],[5590,'k-body-2',-2],[6070,'mb-p-glint',-6]],
  stage: {
    rigs: { Ham: BEAT_QUEST_HAM_RIG, Yggdrasil: BEAT_QUEST_RIG_YGGDRASIL },
    team: [['im'], ['im'], ['im']], foe: ['im'],
    tex: ['grove','blade0','blade1','blade2','decoy','gY','gO','gW'],
    make: ({ make, hs, tex, team, skin, lin }) => {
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
        grove: () => forest,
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
  draw: (K0,t) => {
    const K=beatQuestStageKit(K0), {g,W,H,U,wide,A,X,seg,mix,out,inn,cl,cap,pic,light,shadow,limp,body,rnd}=K;
    const [ha,ky,yg]=cap.map(q=>q.art), {ham}=beatQuestHamKit(K), fox=beatQuestKyubiKit(K);
    const stone=A.t14stone ? beatQuestGolemKit({...K,X:{...X,tex:k=>k==='golem-im'?A.t14stone:X.tex(k)}}).golem : null;
    const p=(s,e)=>seg(t,s,e), ease=u=>u*u*(3-2*u), hop=u=>Math.sin(Math.PI*u), {sin,cos}=Math;
    const floor=H*(wide?0.88:0.8), size=Math.min(U,wide?W/1.95:W);
    const leaf=(i,x,y,w,a=1,r=t/235)=>pic('blade'+(i%3),x,y,w,w*(0.18+0.45*Math.abs(sin(r+i))),{rot:i*2.47+r,a});
    const foe=(x,y,h,o={})=>{
      if (o.a<=0) return;
      shadow(x,h*0.38,0.36*(o.a??1),floor);
      if (stone) stone(x,y,h,{skin:'im',...o});
      else if (A.foe) limp(A.foe,x,y,h,{...o, sy:1-0.15*(o.crouch||0)});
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
    const rush=ease(p(3620,4370)), step=inn(p(4630,4860)), shock=p(4860,5440), ending=out(p(5450,6070));
    const zoom=t<1680?1.09+p(0,1680)*0.09:t<3620?1.08+0.14*p(1680,3020):t<4370?1.55:1.26+step*0.12-0.31*ending;
    const im=X.tex('grove');
    g.save();
    if(t>=4860 && t<5440) K.shake(U*0.035*(1-shock)**2);
    if(im && im.complete && im.naturalWidth) {
      const w=im.naturalWidth,h=im.naturalHeight,z=Math.max(W/w,H/h)*zoom;
      const pan=t<3620?0.45+0.08*sin(t/560):t<4370?0.89-rush*0.78:0.46+0.18*step-0.1*ending;
      g.drawImage(im,(W-w*z)*pan,(H-h*z)*0.62,w*z,h*z);
    } else K.bg();
    const dark=t<1680?0.2:0.23+0.23*hop(p(1850,3070))+0.36*hop(p(4740,5390));
    K.fill('#0a2031',dark);
    for(let i=0;i<23;i++){
      const u=(rnd(61+i)+t/(4900+200*i))%1;
      leaf(i,W*((rnd(i*3+72)+u*0.4)%1),H*u,size*(0.016+0.028*rnd(i+94)),0.71);
    }

    if(t<1680){
      // 提灯が点くと木の葉がハムに貼りつき、最後に本物が抜け出る。
      const cast=hop(p(80,1130)),flash=hop(p(350,1490)),x=W*0.5,y=floor,h=size*(wide?0.64:0.7);
      const f=size*(wide?0.56:0.45), l=wide?0.19:0.24,fy=wide?floor-f*0.1:H*0.46;
      const lamp=friends(W*l,fy,W*(1-l),fy,f,cast,false);
      if(lamp) for(let i=0;i<19;i++) {
        const a=seg(t,470+i*22,920+i*22);
        if(a<=0||a>=1)continue;
        light('gY',mix(lamp[0],x,a),mix(lamp[1],y-h*(0.3+0.51*rnd(i+2)),a),h*0.08,hop(a));
      }
      const swap=ease(p(1000,1430)), skip=p(1290,1670);
      shadow(x,h*0.25,0.36,y); light('gY',x,y-h*0.5,h*0.84,flash*0.68);
      pic('decoy',x,y-h*0.5,h*0.577,h,{a:swap});
      ham(ha,x+size*0.38*inn(skip),y-size*0.13*hop(skip),h,{a:1-swap*0.96,mid:0.48,
        rot:0.075*sin(t/240)+0.17*skip,armL:{a:0.6*cast},armR:{a:0.66*cast},pose:{el:[-0.21*cast],er:[0.21*cast],hl:[-0.29*skip],hr:[0.34*skip]}});
      for(let i=0;i<83;i++){
        const a=seg(t,150+i*7,1040+i*7),v=ease(a);
        if(a<=0||a>=1)continue;
        leaf(i,mix(W*l,x+h*(rnd(2*i+1)-0.5)*0.41,v),mix(fy-f*0.8,y-h*(0.04+rnd(5*i+1)*0.92),v)-size*0.14*hop(a),
          h*(0.057+0.068*rnd(i*5+7)),cl(hop(a)*3),t/136+i);
      }
    } else if(t<3620){
      // 引き絞る → 空振り。拳が抜けた位置から上下へ葉をはがす。
      const wind=ease(p(2180,2800)),swing=inn(p(2780,3020)),miss=out(p(3020,3460)),lost=ease(p(3290,3620));
      const h=size*(wide?0.69:0.55),x=W*(wide?0.35:0.215),y=floor,dh=h*0.91;
      const ex=x+size*(wide ? 0.86+0.05*wind-0.5*swing-0.04*miss : 0.433+0.007*wind-0.035*swing-0.012*miss);
      const a=1-p(2960,3280);
      shadow(x,dh*0.29,0.33*a,y);
      light('gY',x,y-dh*0.48,dh*0.79,0.51*a);
      if(a>0)for(const side of [-1,1]){
        const sy=y-dh*(0.48+0.25*side),gap=dh*(1-a)*0.47;
        g.save(); g.beginPath();g.rect(x-dh,sy-dh*0.25+gap*side,2*dh,dh*0.5);g.clip();
        pic('decoy',x+0.01*dh*sin(t/93)-gap*0.38,y-dh*0.5+gap*side,dh*0.577,dh,{a,rot:side*(1-a)*0.51});g.restore();
      }
      foe(ex,y-size*0.035*hop(p(1790,2220)),h,{rot:0.12*wind-0.34*swing+0.06*lost,
        L:[0.2+2.02*wind-1.13*swing-0.42*miss,-0.49*wind+0.6*swing],R:[0.2+(wide?0.28:0.055)*wind-0.47*swing,-0.36],
        crouch:0.55*(wind-swing)+0.23*miss,nod:0.11*wind-0.24*swing+0.27*lost});
      for(let i=0;i<88;i++){
        const u=seg(t,2940+i*2,3640+i*4),d=out(u);
        if(u<=0)continue;
        const ang=rnd(i+39)*6.283,rr=(0.12+0.74*rnd(2*i+127))*d;
        leaf(i,x+dh*(cos(ang)*rr-0.21*d),y-dh*0.47+dh*(sin(ang)*rr+u*u*0.58-0.3*d),
          dh*(0.048+0.096*rnd(i+24)),1-inn(u),u*8);
      }
      if(lost>0)for(let i=-1;i<=1;i++){
        const xx=ex-h*0.1,yy=y-h*1.02;
        g.save();g.translate(xx,yy);g.rotate(i*0.59);g.scale(lost,lost);
        g.fillStyle='#ffdc4a';g.strokeStyle='#803313';g.lineWidth=h*0.009;
        g.beginPath();g.moveTo(0,0);g.lineTo(-h*0.025,-h*0.14);g.lineTo(h*0.025,-h*0.14);g.closePath();g.fill();g.stroke();g.restore();
      }
    } else if(t<4370){
      // 右から本物が駆ける。交互の足運びに腕を振り、少し遅れて耳がついてくる。
      const phase=(t-3700)*Math.PI/200,b=sin(phase),s=cos(phase),z=Math.abs(b);
      const h=size*(wide?0.79:1.02),x=W*mix(wide?0.76:0.63,wide?0.38:0.4,rush);
      shadow(x,h*(0.27-0.08*z),0.37-0.12*z,floor);
      ham(ha,x,floor-h*0.065*z,h,{rot:-0.34+0.04*s,mid:0.53,armL:{a:0.68+0.54*s,curl:0.19*b},armR:{a:0.63-0.56*s,curl:-0.24*b},
        pose:{hl:[0.54*s],hr:[-0.54*s],fl:[0.36*b],fr:[-0.36*b],el:[0.51+0.15*b],er:[0.46+0.12*b]}});
      for(let i=0;i<19;i++){
        const a=(rnd(i+68)+rush*1.17)%1;
        leaf(i,W*a,floor-size*(0.04+0.26*rnd(i+115))*hop(a),size*(0.034+0.09*rnd(i+481)));
      }
    } else {
      const brace=ease(p(4370,4640)), recoil=out(p(5030,5420)),settle=p(5340,5730),relax=ease(p(5340,5950));
      const h=size*(wide?0.71:0.53), hh=h*1.23;
      const ex=W*(wide?0.465:0.354)-size*(wide?0.083:0.004)*recoil;
      const x0=W*(wide?0.465:0.354)+0.59*h, hx=mix(W*(wide?0.795:0.724)+size*0.024*brace,x0,step)+size*0.073*relax;
      const hy=floor+0.04*h-size*0.065*(hop(p(4630,4860))+hop(settle));
      const hitX=ex+h*0.22,hitY=floor-h*0.49-size*0.094*hop(recoil);
      if(ending>0){
        const f=size*(wide?0.33:0.377),y=wide?floor:H*0.44;
        friends(wide?W*0.115:W*0.26,y,wide?W*0.22:W*0.74,wide?y-f*0.63:y,f*ending,0.58*hop(ending),true);
      }
      const fade=A.kill?1-p(5230,5680):1;
      foe(ex,floor-size*0.094*hop(recoil),h,{rot:-0.08-0.107*step-0.09*recoil+0.19*relax,
        L:[wide?0.61+0.58*step-0.94*relax:0.26+0.18*step-0.24*relax,wide?-0.39:-0.57,1,1.1],R:[-0.28-0.24*step+0.75*recoil,-0.34],
        nod:0.08*brace+0.025*step-0.29*recoil,crouch:0.55*relax,a:fade});
      if(t>=4860){
        const split=out(p(4860,5070)),burn=1-p(5230,5560);
        if(burn>0) {
          light('gO',hitX,hitY,h*0.57,burn);
          for(let i=0;i<6;i++){
            const ang=2.04+0.416*i;
            g.save();g.translate(hitX,hitY);g.rotate(ang);g.scale(h*split,h*split);
            g.beginPath();g.moveTo(0,0);g.lineTo(0.096,0.016);g.lineTo(0.14,-0.017);g.lineTo(0.21,0.028);g.lineTo(0.26,-0.016);g.lineTo(i%2?0.31:0.35,0.019);
            g.moveTo(0.14,-0.017);g.lineTo(0.19,-0.072);g.lineTo(0.224,-0.062);
            g.globalAlpha=burn; g.lineJoin='round';
            for(const [c,w] of [['#531c15',0.024],['#ff6a14',0.015],['#fffd96',0.007]]){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
            g.restore();
          }
        }
      }
      shadow(hx,h*0.34,0.34,floor+0.04*h);
      const punch=step-relax,shift=brace-step;
      ham(ha,hx,hy,hh,{rot:-0.1+0.23*shift-0.26*punch,mid:0.56,armR:{a:0.13+0.93*punch+0.29*shift,curl:-0.43*punch},
        armL:{a:0.13+0.7*punch-0.3*shift,curl:0.07*punch+0.5*shift},
        pose:{hl:[0.32*punch-0.27*shift],hr:[-0.32*punch+0.19*shift],el:[0.31*punch+0.09*sin(t/144)],er:[0.31*punch+0.09*sin(t/153)]}});
      if(t>=4860 && shock<1){
        const x=x0-0.275*hh,y=floor-h*0.49;
        light('gY',x,y,h*(0.38-0.29*shock),1-shock);
        light('gW',x,y,h*0.16,1-shock);
        for(let i=0;i<39;i++){
          const a=i*2.399,v=out(shock),d=h*(0.066+v*(0.14+0.77*rnd(9+i)));
          g.save();g.translate(x+d*cos(a),y+d*sin(a)+h*shock*shock*0.34);g.rotate(a);
          g.fillStyle=i%3?'#ffcc3b':'#fffec9';g.globalAlpha=1-shock;
          g.beginPath();g.moveTo(h*0.014,0);g.lineTo(0,-h*0.011);g.lineTo(-h*(0.022+0.13*(1-v)),0);g.lineTo(0,h*0.011);g.fill();g.restore();
        }
        K.fill('#ffe88a',0.49*(1-p(4860,4940)));
      }
    }
    for(let i=0;i<14;i++){
      const u=(rnd(53+i)+t/9300)%1;
      leaf(i,u*W,H*(0.945+0.039*sin(i*7+t/418)),size*(0.035+0.084*rnd(i+662)),0.83,t/625);
    }
    g.restore();
  }
});

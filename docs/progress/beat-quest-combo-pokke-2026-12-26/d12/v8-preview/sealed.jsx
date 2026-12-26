// d12「主役はどっち」－正本の二人と太鼓、古金の劇場。二撃だけ。
const beatQuestD12Kuromy = K => (o,x,foot,h,p={})=>{
  const {g,X}=K,r=beatQuestKuromyWarm(X,o);if(!r||!(h>0))return null;
  const clamp=beatQuestKuromyClamp,C=k=>clamp(p[k],-1,1),q=v=>Math.round(v*34)/34,
    P={lean:q(C('lean')),parasol:q(C('parasol')),reach:q(C('reach')),tail:q(C('tail')),ears:q(C('ears')),step:q(C('step')),bounce:q(Math.max(0,C('bounce')))},
    keyPose=Object.values(P).join(':');
  // 共有頂点の面が逆を向くと、顔・傘・前足の輪郭が一瞬折り返す。
  // 使う姿勢を先に実際の全三角面で検査し、0.075以上の面積比がある角度だけ採用する。
  // 反転のない共通部品へ戻せる。全身の移動/カメラの回転はこの制限に含めない。
  const newPose=(gain,extra)=>{
    const O=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v*gain])),
      base=beatQuestKuromyBones(r.plain?{}:O),ang=.205*O.parasol*extra,cc=Math.cos(ang)-1,ss=Math.sin(ang);
    return (u,v,w,out=[])=>{
      base(u,v,w,out);if(r.plain||!extra)return out;
      const [seat,umb,free,tuft,tips,ear,feet,knee]=w,ax=u-218,ay=v-398;
      out[0]+=((cc*ax-ss*ay)*umb)+extra*(32*O.reach*free+17*O.tail*tuft+7*O.ears*ear+11*O.step*feet);
      out[1]+=((ss*ax+cc*ay)*umb)+extra*(-21*Math.max(0,O.reach)*free-8*O.tail*tuft-13*O.ears*Math.abs(ear)-27*Math.max(0,O.step*feet)-5*Math.abs(O.step*knee));
      return out;
    };
  };
  let limits;
  if(r.plain)limits=[0,0,1];
  else{
    const map=r.d12SafePoses||(r.d12SafePoses=new Map());limits=map.get(keyPose);
    if(!limits){const vertices=r.vertices,tri=r.tri,vv=r.d12SafeXY||(r.d12SafeXY=new Float32Array(vertices.length*2));
      const det0=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
      let orig=r.d12SafeDet;if(!orig){orig=r.d12SafeDet=new Float32Array(tri.length/3);for(let j=0;j<tri.length;j+=3)orig[j/3]=det0(vertices[tri[j]],vertices[tri[j+1]],vertices[tri[j+2]]);}
      const score=fn=>{const tmp=[0,0];for(let j=0;j<vertices.length;j++){const [x,y,w]=vertices[j];fn(x,y,w,tmp);vv[j*2]=tmp[0];vv[j*2+1]=tmp[1];}
        let m=Infinity;for(let j=0;j<tri.length;j+=3){const a=tri[j]*2,b=tri[j+1]*2,c=tri[j+2]*2,D=orig[j/3];if(Math.abs(D)<1e-5)continue;
          const d=(vv[b]-vv[a])*(vv[c+1]-vv[a+1])-(vv[b+1]-vv[a+1])*(vv[c]-vv[a]);m=Math.min(m,d/D);}return m;};
      let gain=1,extra=1,ratio=score(newPose(gain,extra));
      for(let i=0;i<7&&ratio<.075;i++){extra*=.66;ratio=score(newPose(gain,extra));}
      if(ratio<.075){extra=0;ratio=score(newPose(gain,extra));}
      for(let i=0;i<7&&ratio<.075;i++){gain*=.80;ratio=score(newPose(gain,extra));}
      if(ratio<.075){gain=0;extra=0;ratio=1;}
      limits=[gain,extra,ratio];if(map.size>=320)map.delete(map.keys().next().value);map.set(keyPose,limits);
    }
  }
  const pose=newPose(limits[0],limits[1]);
  const G=g.getTransform(),inv=G.inverse(),z=h/r.H,mid=p.mid||0,rt=p.rot||0,sx=clamp(p.sx==null?1:p.sx,.85,1.17),sy=clamp(p.sy==null?1:p.sy,.85,1.16),
    scr=h*Math.max(Math.hypot(G.a,G.b)*sx,Math.hypot(G.c,G.d)*sy),level=Math.min(672,Math.max(144,Math.round(scr/48)*48));
  g.save();g.translate(x,foot-h*mid);g.rotate(rt);g.translate(0,h*mid);g.scale((p.flip?-1:1)*sx*z,sy*z);g.translate(-r.W*.5,-r.H);
  let active=!r.plain&&Object.values(P).some(Boolean);
  if(!p.markOnly&&active){const key='d12:'+level+':'+Object.values(P).join(':');
    if(key!==r.lastKey){r.lastFrame=beatQuestKuromyPaint(r,pose,beatQuestKuromyMip(r,level,''),level);r.lastKey=key;}
    g.drawImage(...r.lastFrame);
  }else if(!p.markOnly)g.drawImage(r.ref,0,0,r.W,r.H);
  const M=inv.multiply(g.getTransform()),point=(u,v)=>{const [a,b]=pose(u,v,beatQuestKuromyWeights(u,v));return [M.a*a+M.c*b+M.e,M.b*a+M.d*b+M.f];};
  const out={face:point(318,397),mount:point(307,681),L:point(218,398),R:point(352,504),tip:point(163,32),leftEar:point(104,540),rightEar:point(510,538),snout:point(308,681),push:point(65,661),feet:point(505,900)};
  g.restore();return out;
};
const BEAT_QUEST_SCENE_D12=Object.freeze({
 flow:[[0,950,0],[950,1760,1],[1760,2440,2],'N',[2440,3000,3],[3000,6680],[6680,7850,4]],again:[0,7850],key:[3110,5640],hits:[3500,5130],
 num:(t,wide)=>wide?(t<5130?[.184,.258]:[.184,.258]):[.50,.848],
 se:[[0,'mb-p-cloth',-4],[510,'mb-p-light-on',-7],[860,'mb-p-step',-7],[1150,'mb-p-push',-6],[1570,'mb-p-squeak',-5],[1830,'mb-p-boing',-7],[2240,'mb-p-tense',-6],[2650,'mb-p-wing',-6],[3130,'mb-p-whirl',-3],[3430,'mb-p-swing-xl',-5],[3500,'mb-crit-boom',-4],[3690,'mb-p-pop',-7],[4210,'mb-p-cloth',-7],[4700,'mb-p-whirl',-7],[5040,'mb-p-swing-xl',-6],[5130,'mb-crit-boom',-4],[5450,'mb-p-thud-l',-6],[5800,'mb-p-boing',-9],[7090,'mb-p-step',-8],[7380,'mb-p-push',-7]],
 stage:{sheets:['sc:d12Theater','light','dark'],
   team:[[],[]],foe:[],
   warm:(X,A)=>[()=>beatQuestKuromyWarm(X,A.team[1].art)],
   tex:['d12Theater','d12Curtain','d12Flare','d12Violet','pixie-im','d12Eyes'],
   make:Q=>({
    d12Theater:()=>Q.sheet('sc:d12Theater'),
    d12Curtain:()=>{const im=Q.sheet('sc:d12Theater');if(!im)return null;const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
      // 原画の赤いビロードの細かい皺を使う。閉幕の布だけを、明暗ごとに伸ばす。
      return Q.make(512,896,(g,W,H)=>{g.drawImage(im,.047*w,.042*h,.106*w,.153*h,0,0,W,H);
        const s=g.createLinearGradient(0,0,W,0);s.addColorStop(0,'rgba(18,3,27,.48)');s.addColorStop(.19,'rgba(68,4,20,.02)');s.addColorStop(.37,'rgba(40,3,19,.24)');s.addColorStop(.62,'rgba(68,6,19,0)');s.addColorStop(.86,'rgba(20,3,15,.36)');s.addColorStop(1,'rgba(10,2,19,.67)');g.fillStyle=s;g.fillRect(0,0,W,H);});
    },
    'pixie-im':()=>{const r=beatQuestD48Pixie(Q);if(r){r.layers=r.d48CloseLayers||r.layers;r.last=null;}return r;},d12Eyes:()=>beatQuestD48Eyes(Q),
    d12Flare:()=>{const a=Q.sheet('light'),s=BATTLE_FX_BOOST_SHEETS.light,r=s.sprites.yh0;if(!a)return null;const k=(a.naturalWidth||a.width)/s.size[0];return Q.make(250,250,(g,w,h)=>g.drawImage(a,r[0]*k,r[1]*k,r[2]*k,r[3]*k,0,0,w,h));},
    d12Violet:()=>{const a=Q.sheet('dark'),s=BATTLE_FX_BOOST_SHEETS.dark,r=s.sprites.dh0;if(!a)return null;const k=(a.naturalWidth||a.width)/s.size[0];return Q.make(280,280,(g,w,h)=>g.drawImage(a,r[0]*k,r[1]*k,r[2]*k,r[3]*k,0,0,w,h));}
   })},
 draw(K0,t){
  const K=beatQuestStageKit(K0),{g,A,X,W,H,wide,pic,limp}=K,pix=beatQuestPixieKit(K),kum=beatQuestD12Kuromy(K),C=v=>Math.max(0,Math.min(1,v)),E=v=>{v=C(v);return v*v*(3-2*v);},p=(a,b)=>E((t-a)/(b-a)),L=(a,b,u)=>a+(b-a)*u,pi=Math.PI,s=Math.sin,co=Math.cos,M=Math.min(W,H);
  // 同じ背景の中央/両幕を保ち、縦では中央絵を望遠で捉える。金の額縁は四辺で切れない。
  const hall=(zoom=1,slide=0,dim=0,pan=0)=>{
    const im=X.tex('d12Theater');if(!im)return;const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
    g.save();
    if(wide){const z=Math.max(W/iw,H/ih)*zoom,sw=iw*z,sh=ih*z,dx=(W-sw)/2+slide*W,dy=(H-sh)*(.54+pan);
      g.drawImage(im,dx,dy,sw,sh);}
    else {
      // 幕の端を残したまま、中央の紫の壁と木床は横から切り出す。絵の縦線は細く潰さず別の面で見せる。
      const zw=W*zoom,zh=H*zoom,dx=(W-zw)/2+slide*W,dy=(H-zh)*(.54+pan),q=iw*.49;
      g.drawImage(im,(iw-q)/2,0,q,ih,dx,dy,zw,zh);
      if(zoom<1.18){for(const side of [0,1]){g.save();const a=W*.155,b=H*.77;
        g.beginPath();if(!side){g.moveTo(0,0);g.lineTo(W*.275,0);g.bezierCurveTo(W*.17,H*.15,W*.08,H*.43,W*.052,b);g.lineTo(0,b);}else{g.moveTo(W,0);g.lineTo(W*.725,0);g.bezierCurveTo(W*.83,H*.15,W*.92,H*.43,W*.948,b);g.lineTo(W,b);}g.closePath();g.clip();
        const sw=iw*.24;g.drawImage(im,side?iw-sw:0,0,sw,ih,side?W-a*1.83:0,0,a*1.83,H);g.restore();}}
    }
    if(dim>.001){g.fillStyle='rgba(15,8,37,'+.58*dim+')';g.fillRect(0,0,W,H);}
    g.restore();
  };
  const floorY=H*(wide?.91:.82),pool=(x,y,r,alpha=1)=>{
    g.save();g.translate(x,y);g.scale(1,.23);g.globalAlpha*=alpha;
    const q=g.createRadialGradient(0,0,r*.04,0,0,r);q.addColorStop(0,'rgba(255,220,148,.17)');q.addColorStop(.72,'rgba(255,232,155,.13)');q.addColorStop(.92,'rgba(255,203,121,.27)');q.addColorStop(1,'rgba(255,210,122,0)');g.fillStyle=q;g.fillRect(-r,-r,2*r,2*r);
    g.strokeStyle='rgba(255,223,151,.65)';g.lineWidth=M*.005;g.beginPath();g.ellipse(0,0,r*.86,r*.86,0,0,7);g.stroke();g.restore();
  };
  const spot=(op,alpha)=>{if(alpha<=0)return;const x=W*.5,y0=H*.035,y1=floorY,g0=M*.02,g1=M*.33;
    g.save();const z=g.createLinearGradient(0,y0,0,y1);z.addColorStop(0,'rgba(255,223,154,'+(.23*alpha)+')');z.addColorStop(1,'rgba(255,208,135,'+(.10*alpha)+')');g.fillStyle=z;g.beginPath();g.moveTo(x-g0,y0);g.lineTo(x+g0,y0);g.lineTo(x+g1,y1);g.lineTo(x-g1,y1);g.closePath();g.fill();g.restore();};
  const shadow=(x,y,h,a=.6)=>{g.save();g.translate(x,y);g.scale(h*.40,h*.055);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(26,6,24,'+a+')');q.addColorStop(.5,'rgba(26,6,24,'+(a*.52)+')');q.addColorStop(1,'rgba(26,6,24,0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();};
  const eyes=(x,y,h,o,e)=>{if(Math.abs(e-1)<.02)return;const f=X.tex('d12Eyes');if(!f)return;const mid=h*(o.mid||0),k=h/956;
    g.save();g.translate(x,y-mid);g.rotate(o.rot||0);g.translate(0,mid);g.scale(k*(o.sx||1)*(o.flip?-1:1),k*(o.sy||1));g.translate(-581.5,-1114);g.translate(582,378+Math.max(-6,Math.min(6,o.nod||0)));g.rotate(Math.max(-.14,Math.min(.14,o.tilt||0)));g.translate(-582,-378);
    for(const a of f){const q=a.frames[Math.max(0,Math.min(a.frames.length-1,Math.round((e-.4)/.05)))];if(q)g.drawImage(q,a.x,a.y);}g.restore();
  };
  const P=(x,y,h,o={},e=1)=>{let m;pix(x,y,h,{...o,mark:v=>m=v});eyes(x,y,h,o,e);return m;};
  const Q=(x,y,h,o={})=>kum(A.team[1].art,x,y,h,o);
  // 正本リグと同じ右手の座標変換。接触時には手の位置から役者の座標を逆算し、
  // 絵を敵の顔に重ねるのではなく、狙った太鼓の左縁に手を付ける。
  const palm=(h,o={})=>{let xx=737,yy=657;const mirror=v=>1165-v,rot=(x,y,a)=>{const vx=xx-x,vy=yy-y;xx=x+vx*co(a)-vy*s(a);yy=y+vx*s(a)+vy*co(a);},r=o.R||[];
    rot(mirror(495),509,-Math.max(-.85,Math.min(.85,r[1]||0)));rot(mirror(539),407,-Math.max(-1,Math.min(1,r[0]||0)));
    const k=h/956,mid=h*(o.mid||0),dx=(xx-581.5)*k*(o.sx||1)*(o.flip?-1:1),dy=(yy-1114)*k*(o.sy||1)+mid,ang=o.rot||0;
    return [dx*co(ang)-dy*s(ang),-mid+dx*s(ang)+dy*co(ang)];
  };

  const F=(x,foot,h,{rot=0,sx=1,sy=1,a=1}={})=>{if(a<=0)return;
    const o=A.foe;if(!o||!o.r)return;const r=o.r,z=h/r[3],cy=foot-h*.5;g.save();g.globalAlpha*=a;g.translate(x,cy);g.rotate(rot);g.scale(sx,sy);
    g.drawImage(o.im,r[0],r[1],r[2],r[3],-r[2]*z*.5,-h*.5,r[2]*z,h);g.restore();
  };
  // 重い身体の後ろを走った軌跡。赤いビームではない。幅が細くなる面の二辺と、白い切れ目だけ。
  const sweep=(a,b,c,col,alpha,width)=>{if(alpha<.004)return;const dx=b[0]-a[0],dy=b[1]-a[1],q=Math.max(1,Math.hypot(dx,dy)),nx=-dy/q,ny=dx/q,
    gx=g.createLinearGradient(c[0],c[1],b[0]+.1,b[1]+.1),hot=col==='r'?['#752548','#f75473','#ffd0c1','#fff2cd']:['#38245d','#a56dff','#ecd9ff','#fff1e2'];
    gx.addColorStop(0,hot[0]+'00');gx.addColorStop(.44,hot[1]);gx.addColorStop(.83,hot[2]);gx.addColorStop(1,hot[3]);
    g.save();g.globalAlpha*=alpha;g.fillStyle=gx;g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(c[0]+nx*width,c[1]+ny*width,b[0],b[1]);g.quadraticCurveTo(c[0]-nx*width*.24,c[1]-ny*width*.24,a[0],a[1]);g.closePath();g.fill();g.strokeStyle=hot[2];g.lineWidth=M*.006;g.beginPath();g.moveTo(a[0]+(b[0]-a[0])*.20,a[1]+(b[1]-a[1])*.20);g.quadraticCurveTo(c[0]+nx*width*.79,c[1]+ny*width*.79,b[0],b[1]);g.stroke();g.restore();
  };
  const impact=(x,y,dt,col,li=1)=>{
    const a=C(dt/395);if(dt<0||a>=1)return;const rr=M*(.105+.30*a),aa=(1-a)**1.45;
    g.save();g.translate(x,y);const rg=g.createRadialGradient(0,0,0,0,0,rr);rg.addColorStop(0,'rgba(255,246,209,'+.88*aa+')');rg.addColorStop(.40,col==='r'?'rgba(255,121,103,'+.49*aa+')':'rgba(199,151,255,'+.49*aa+')');rg.addColorStop(1,'rgba(255,201,148,0)');g.fillStyle=rg;g.fillRect(-rr,-rr,rr*2,rr*2);
    for(let j=0;j<7;j++){const th=j*2.399+(col==='r'?.20:1.10),s0=M*(.07+.16*a),len=M*(.035+.13*(1-a));g.save();g.rotate(th);const v=.6+(j%3)*.20;g.fillStyle=j%3===0?'rgba(255,247,211,'+aa+')':col==='r'?'rgba(253,144,125,'+aa*.78+')':'rgba(231,192,255,'+aa*.78+')';g.beginPath();g.moveTo(s0*v,-M*.009);g.lineTo((s0+len)*v,0);g.lineTo(s0*v,M*.010);g.closePath();g.fill();g.restore();}
    g.restore();pic(col==='r'?'d12Flare':'d12Violet',x,y,M*(.29+.29*a)*li,0,{a:.93*aa,rot:.16+.6*a,op:'screen'});
  };
  const drapes=(shut)=>{if(shut<=0)return;const span=W*.56,height=H*1.07,y=H*.49;
    for(const k of [-1,1]){const x=W*.5+k*(W*.5+span*.5-(W*.5)*1.005*shut);pic('d12Curtain',x,y,span,height,{flip:k>0});}
  };
  const PP={L:[.16,-.14],R:[.22,-.10],ll:[.02,-.10],lr:[-.03,.10],wing:-.06,tail:.06},QQ={lean:0,parasol:.05,reach:0,ears:.13,step:0,tail:.04};
  if(t<950){ // 幕が開く。まず片足が入り、傘が横から明かりを奪う。
    const u=p(140,650),v=p(430,920),w=s(t/150),px=W*(wide?.34:.275)+M*.090*u,ph=M*(wide?.66:.76),qx=W*(wide?.80:.765)-M*.038*v,qh=M*(wide?.70:.79),y=floorY;
    hall(1.01,0,.26*(1-u));pool(W*.5,y,M*.36,.7*u);spot(0,.45*u);
    shadow(px,y,ph);P(px,y-ph*.012,ph,{...PP,L:[.10,-.12],R:[.39*v,-.38*v],ll:[0,0],lr:[.18*u,-.20*u],wing:-.1+.14*u,tail:.12*w,rot:.08*u,mid:.17,tilt:.075*v},.89);
    shadow(qx,y,qh);Q(qx,y-M*.012*v,qh,{...QQ,lean:-.30*v,parasol:-.81*v,reach:-.20*v,step:.80*v,ears:.35*v,rot:-.045*v,mid:.19});
    drapes(1-p(150,690));return;
  }
  if(t<1760){ // 傘を入れる側と押し返す手の近景。顔と手をそれぞれ大きく、同じ一点へ。
    const u=p(950,1250),v=p(1380,1720),b=s((t-980)/128),hP=M*(wide?.83+.10*p(1480,1620):.99),hQ=M*(wide?.70+.23*p(1480,1620):.99),
      xQ=W*(wide?.718:.695)-M*(wide?.062:.027)*u+M*(wide?.057:.029)*v,yQ=H*(wide?.985:.84);
    hall(wide?1.12:1.015,.008,.08);
    const q=Q(xQ,yQ,hQ,{lean:-.37+.65*v,parasol:-.60+.91*u-.71*v,reach:.42*v,ears:.44-.21*v,step:-.45*u,tail:.30,rot:-.10+.16*v,mid:.48});
    const pose={...PP,L:[-.46*u,-.53*u],R:[.77+.23*u,.38+.10*u],ll:[.18,-.20],lr:[-.10,.11],wing:.13+.18*u,tail:.14*b,rot:.08-.13*v,mid:.54,tilt:.10-.22*v};
    const off=palm(hP,pose),push=q?q.L:[xQ-M*.08,yQ-hQ*.59],approach=u*(1-.55*v),
      // 手の進入を傘の握りの外側へ。押し返された傘と手が一瞬だけ同じ位置になる。
      xP=push[0]-off[0]-M*.016-M*.18*(1-approach),yP=push[1]-off[1]+M*.016+M*.055*v;
    const m=P(xP,yP,hP,pose,.88-.35*v);
    return;
  }
  if(t<2440){ // 言い合いのすきに、太鼓が光の中へ入る。二人は相手でなく敵を向く。
    const u=p(1760,2240),v=p(2170,2380),px=W*(wide?.19:.183),qx=W*(wide?.80:.802),ph=M*(wide?.68:.51),qh=M*(wide?.77:.56),
      ey=floorY-M*.02,ex=W*.50+M*.12*(1-u),eh=M*(wide?.60:.55),hop=M*.05*Math.abs(s(u*pi*3))*(1-u);
    hall(1.03,0,.08);pool(W*.5,floorY,M*(wide?.37:.43),.95);spot(0,.67);
    Q(qx,ey,qh,{...QQ,lean:.24*(1-v)-.62*v,parasol:-.30+.91*v,reach:.47*v,ears:-.18+.55*v,step:.2,rot:-.10*v,mid:.50});
    shadow(qx,floorY,qh,.44);P(px,ey,ph,{...PP,L:[-.32-.36*v,-.45],R:[.56-.20*v,.38],wing:.30*v,tail:-.23*v,tilt:.14*v,rot:-.08*v,mid:.40},.74+.26*v);
    shadow(px,floorY,ph,.44);shadow(ex,floorY,eh,.60);F(ex,ey-hop,eh,{rot:.74*(1-u)*s(u*5),sx:1-.055*hop/M,sy:1+.05*hop/M});return;
  }
  if(t<3000){ // 一瞬だけ薄暗くなる。ピクシーの翼を返し、体をためる。
    const u=p(2440,2860),v=p(2810,2990),h=M*(wide?1.40:1.72),x=W*(wide?.37:.48),y=H*(wide?.43:.37)+h*.815;
    hall(1.46,-.035,.24+.55*u);
    P(x,y,h,{...PP,L:[-.54*u,-.73*u],R:[-.42*u,-.72*u],ll:[.19,-.23],lr:[-.17,.21],wing:-.18-.15*u,wingR:.06,tail:-.23,rot:-.11*u+.13*v,mid:.54,tilt:-.11*u,nod:4*u},.85-.38*u);
    return;
  }
  if(t<3980){ // 左から翼を切り返し、手の先が太鼓の左縁に一度だけ当たる。
    const hit=3500,run=p(3000,hit),hold=p(3420,hit)*(1-p(3575,3680)),fly=p(3575,3980),b=p(hit,3730),
      hE=M*(wide?.81:.64),ey=H*(wide?.90:.687),fx0=W*(wide?.733:.674),fx=fx0+M*.16*fly,fy=ey-M*.36*s(fly*pi*.78),
      hP=M*(wide?.755:(.50+.165*run)),ix=fx0-hE*.32*.90,iy=ey-hE*.48,
      j=M*.005*s(t/16)*p(hit,3520)*(1-p(3590,3680));
    g.save();g.translate(j,j*.35);hall(1.29,-.022*fly,.44*(1-run)+.10);
    pool(W*.50,floorY,M*.38,.35);
    shadow(fx,ey,hE,.55*(1-.78*fly));F(fx,fy,hE,{rot:.05+.12*hold+fly*1.31,sx:1-.14*hold,sy:1+.078*hold});
    const pose={...PP,L:[.43*run,.39*run],R:[.65+.35*run,.25+.36*run],ll:[.19,-.23],lr:[-.13,.15],wing:.13+.19*run,wingR:.34,tail:-.23,rot:(wide?.33:.23)+.18*run-.23*b,mid:.45,tilt:.10,nod:-3*run};
    const d=palm(hP,pose),hx=L(W*(wide?.385:.425),ix,run)-M*(wide?.125:.045)*b,hy=L(H*(wide?.56:.53),iy,run)+M*(wide?-.040:.025)*b;
    const xP=hx-d[0],yP=hy-d[1];
    if(run>.18){const end=[hx,hy],root=[xP-M*(wide?.46:.19),yP-hP*.18+M*.04];sweep(root,end,[xP-M*.13,yP-hP*.01],'r',.76*run*(1-.88*fly),M*(.10+.075*run));}
    const m=P(xP,yP,hP,pose,.72);
    impact(ix,iy,t-hit,'r',1);g.restore();return;
  }
  if(t<4570){ // 弾かれた太鼓が飛ぶ方向を見て、日傘を前へ傾ける。クロミーの顔と握りの寄り。
    const u=p(3980,4430),h=M*(wide?1.14:1.38),x=W*(wide?.64:.50),y=H*(wide?.64:.42)+h*.52;
    hall(1.44,.015,.40-.20*u);Q(x,y,h,{lean:-.44*u,parasol:-.82+.98*u,reach:.55*u,ears:.44*u,step:-.45*u,tail:.30*u,rot:-.12-.13*u,mid:.61});
    return;
  }
  if(t<6100){ // 右側の相棒が受け、押す。二打目だけ。この反動で明かりから転がり出る。
    const hit=5130,u=p(4570,hit),hold=p(5030,hit)*(1-p(5205,5340)),b=p(hit,5450),roll=p(5205,6100),
      hE=M*(wide?.71:.66),ey=H*(wide?.95:.686),fx0=W*(wide?.505:.343),fx=fx0-M*.09*(1-u)-W*.82*roll,
      // 当たりの後は横で手前の床へ転がり落ち、左上の数字は通らない。縦では数字より上から左へ。
      fy=ey-M*.25*(1-u)+(wide?H*.38*(1-(1-roll)**3):-M*.17*roll),
      hQ=M*(wide?.815:(.55+.15*u))*(1-.035*b),ix=fx0+hE*.34*.86,iy=ey-hE*.46,
      j=M*.005*s(t/14)*p(hit,5150)*(1-p(5250,5360));
    g.save();g.translate(j,j*.45);hall(1.19+.05*b,.012*roll,.33*(1-u)+.12);
    pool(W*.50,floorY,M*.38,.46);
    // 第一打の紅い残りが薄く床を流れる。攻撃した本人は奥の左に着地済みで、右の相棒に譲る。
    const rp=W*(wide?.29:.18),rh=M*(wide?.47:.36),ry=H*(wide?.87:.785);
    const faded=(1-p(5250,5640))*.47;
    if(faded>.005)sweep([W*(wide?.12:.07),H*(wide?.91:.83)],[W*(wide?.48:.35),H*(wide?.67:.62)],[W*.29,H*(wide?.87:.77)],'r',faded,M*.075);
    shadow(rp,ry,rh,.48);P(rp,ry,rh,{...PP,L:[-.47,-.48],R:[.29,.21],ll:[.15,-.18],lr:[-.03,.08],wing:-.11,tail:.10,rot:.07,mid:.31,tilt:-.10},.80);
    shadow(fx,Math.min(H*.995,fy),hE,.57*(1-.65*roll));F(fx,fy,hE,{rot:-.56*(1-u)-.10*hold-6.1*roll,sx:1-.15*hold,sy:1+.08*hold});
    const pose={lean:-.45-.55*u+.74*b,parasol:.85-.18*u+.20*b,reach:-.42-.46*u+.42*b,ears:.65-.52*b,step:-.77+.52*b,tail:.27,rot:-.12-.19*u+.17*b,mid:.53};
    const mark=Q(0,0,hQ,{...pose,markOnly:true}),d=mark?mark.push:[-hQ*.22,-hQ*.25];
    const contactX=L(W*(wide?.735:.58),ix,u)+M*(wide?.06:.012)*b,contactY=L(H*(wide?.63:.58),iy,u)+M*.035*b,
      qx=L(contactX-d[0],Math.min(contactX-d[0],W-(wide?.42:.39)*hQ-M*.02),p(5210,5450)),qy=contactY-d[1];
    if(u>.12){const end=[contactX,contactY],root=[qx+M*(wide?.52:.24),qy-hQ*.84];sweep(root,end,[qx+M*.35,qy-hQ*.03],'v',u*(1-b*.70)*(1-roll*.35),M*(.12+.075*u));}
    const q=Q(qx,qy,hQ,pose);
    impact(ix,iy,t-hit,'v',1.07);g.restore();return;
  }
  // 結び：空いたスポットへ、つま先と日傘がまた同時に入る。敵はすでに退場した。
  const v=p(6100,6700),l=p(6730,7310),r=p(7530,7820),hP=M*(wide?.84:.75),hQ=M*(wide?.86:.78),
    px=W*(wide?.34:.25)+M*((wide?.13:.035)*l-.017*r),qx=W*(wide?.70:.77)-M*((wide?.085:.045)*l-.018*r),fy=floorY;
  hall(1.045,0,.02);pool(W*.50,fy,M*(wide?.36:.43),.86+.13*l*(1-r));spot(0,.52);
  shadow(px,fy,hP,.60);shadow(qx,fy,hQ,.59);
  Q(qx,fy,hQ,{lean:-.23-.50*l+.24*r,parasol:-.93*l+.16*r,reach:.12-.26*l,step:-.58*l,ears:.45-.16*r,tail:.17,rot:-.085*l+.03*r,mid:.42});
  P(px,fy+hP*.003,hP,{...PP,L:[-.39-.13*r,-.46-.22*r],R:[.49*l,-.24+.20*r],ll:[0,0],lr:[.19*l,-.20*l],wing:-.09-.13*r,tail:.25*s(t/250),rot:.13*l-.09*r,mid:.22,tilt:.11*l-.23*r,nod:2*r},.93-.31*r);
 }});


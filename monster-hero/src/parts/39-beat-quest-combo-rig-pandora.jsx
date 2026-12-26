// パンドラの共有体（d58 / t04）。上の絵を別の顔に描き替えない。
// 二枚重ねで関節を隠すのでなく、一枚の正本を顔・肩・ひじ・翼・腰・脚・尾の骨で連続変形する。
// 画面左の角・紫の翼と右の輪・白い翼は反転しない。L/Rは画面で見た左右。
// 使い方：const P=beatQuestPandoraKit(K); const 手=P(art,x,足もと,高さ,{L,R,head,waist,wing,tail,step});
// L/R: 腕を開く強さ 0〜1、head/waist/wing/tail/step: −1〜1。戻り値 L/R/mouth は K の座標。
const beatQuestPandoraKit = (() => {
  const W=340,H=510, ox=166.5, floor=491.5, sh=489, stash=new WeakMap();
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)), ramp=(v,a,b)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t);};
  // すべて正本の上で採った座標。顔の内部は一つの剛体、あごの外・髪の毛先でだけ重みをつなぐ。
  function weights(x,y){
    const s=x<ox?-1:1, xd=Math.abs(x-ox), left=s<0;
    const head=(1-ramp(xd,84,129))*(1-ramp(y,152,180))*(1-ramp(xd,67,85)*ramp(y,135,155));
    const hair=ramp(y,126,158)*(1-ramp(y,157,173))*ramp(xd,37,63);
    const upper=1-ramp(y,225,315), leg=ramp(y,307,422)*(1-ramp(xd,41,64));
    const armLine=left?132-(y-199)*0.55:203+(y-199)*0.60;
    const distal=ramp(y,199,265), arm=(1-ramp(Math.abs(x-armLine),17,75))*ramp(xd,16,51)*ramp(y,184,218)*(1-ramp(y,285,353));
    const wingLine=left?119:215, outside=left?wingLine-x:x-wingLine;
    const wing=ramp(outside,4,82)*ramp(y,125,157)*(1-ramp(y,left?256:337,left?290:359))*(1-arm*0.2);
    const tail=ramp(y,311,393)*(1-ramp(y,414,434))*ramp(xd,44,74);
    return {s,head,hair,upper,arm,distal,leg,wing,tail};
  }
  function controls(p){
    const v=(k,l=-1,h=1)=>clamp(Number.isFinite(p[k])?p[k]:0,l,h);
    return {L:v('L',-0.32,1),R:v('R',-0.32,1),head:v('head'),waist:v('waist'),wing:v('wing'),tail:v('tail'),step:v('step'),hair:v('hair')};
  }
  // 角と輪は頭の向きに付いていく。動かすのは肩→腕→指、腰→首→頭の順。羽根は根を固定。
  function move(x,y,w,c){
    const s=w.s, left=s<0, d=w.distal, arm=left?c.L:c.R;
    let dx=0,dy=0;
    if(w.wing){dx+=s*5.5*c.wing*w.wing;dy-=11.5*c.wing*w.wing;}
    if(w.arm){const t=w.arm*arm;dx+=s*(2+11*d)*t;dy-=(3+11*d)*t;}
    if(w.tail){dx+=6.5*c.tail*w.tail;dy-=2.2*s*c.tail*w.tail;}
    if(w.leg){dx+=s*2.5*c.step*w.leg;dy-=3.9*Math.max(0,s*c.step)*w.leg;}
    if(w.head){const a=0.060*c.head, cs=Math.cos(a)-1,sn=Math.sin(a),u=x-167,v=y-160;dx+=w.head*(cs*u-sn*v);dy+=w.head*(sn*u+cs*v);}
    if(w.hair){dx+=s*1.65*c.hair*w.hair;dy+=0.5*c.hair*w.hair;}
    // 支点を腰に置いた立ち姿。顔の中で上半身の重みは一定。
    const a=0.042*c.waist*w.upper,cs=Math.cos(a),sn=Math.sin(a),u=x+dx-166,v=y+dy-267;
    return [166+cs*u-sn*v,267+sn*u+cs*v];
  }
  // 網目には１つの頂点しか持たせない。隣り合う三角の辺が同じで、半透明を二重に重ねない。
  const C=34,R=51,N=(C+1)*(R+1),grid=[];
  for(let j=0;j<=R;j++)for(let i=0;i<=C;i++){const x=340*i/C,y=510*j/R;grid.push([x,y,weights(x,y)]);}
  // ゲームが正方形に焼いた絵 (o.r は実画の外接箱) と、縦長の原本を同じ骨の座標へ戻す。
  function drawSource(g,o,dw,dh){
    const iw=o.im.naturalWidth||o.im.width,ih=o.im.naturalHeight||o.im.height;
    if(Math.abs(iw/ih-W/H)<.012){g.drawImage(o.im,0,0,dw,dh);return;}
    const r=o.r;if(!r){g.drawImage(o.im,(iw-ih*W/H)/2,0,ih*W/H,ih,0,0,dw,dh);return;}
    const scale=r[3]/sh;g.drawImage(o.im,r[0]+r[2]*.5-ox*scale,r[1]-(floor-sh)*scale,W*scale,H*scale,0,0,dw,dh);
  }
  function bake(o){
    let b=stash.get(o.im);if(b)return b;
    const e=document.createElement('canvas'); e.width=680;e.height=1020;
    const g=e.getContext('2d',{willReadFrequently:true});drawSource(g,o,e.width,e.height);
    const pixels=g.getImageData(0,0,e.width,e.height).data, prem=new Uint8Array(pixels.length);
    // 透明な画素の色は混ぜない：白い輪や暗い縁を残さず、翼の色先を保つ。
    for(let i=0;i<pixels.length;i+=4){const a=pixels[i+3];prem[i]=(pixels[i]*a+127)/255;prem[i+1]=(pixels[i+1]*a+127)/255;prem[i+2]=(pixels[i+2]*a+127)/255;prem[i+3]=a;}
    const tri=[],vc=C+1,tw=e.width;
    for(let j=0;j<R;j++)for(let i=0;i<C;i++){let on=false;const x0=i*20,y0=j*20;for(let y=Math.max(0,y0-1);!on&&y<Math.min(e.height,y0+21);y++)for(let x=Math.max(0,x0-1);x<Math.min(tw,x0+21);x++){if(prem[4*(y*tw+x)+3]){on=true;break;}}if(!on)continue;
      const a=j*vc+i;tri.push(a,a+1,a+vc,a+1,a+vc+1,a+vc);}
    const cv=document.createElement('canvas'),g2=cv.getContext('2d');
    b={pix:prem,tri,cv,g:g2,xy:new Float32Array(N*2),img:null,last:null};stash.set(o.im,b);return b;
  }
  // 半開区間 [左,右) の走査線。共有辺を抜かず、面を重ねて透過を濁らせない。毎コマGPUを作らない。
  function paint(b,c,k){
    const pad=18,w=Math.ceil((W+2*pad)*k),h=Math.ceil((H+2*pad)*k),cv=b.cv;
    const key=[k,c.L,c.R,c.head,c.waist,c.wing,c.tail,c.step,c.hair].join(':');
    if(b.last===key)return cv;
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;b.img=b.g.createImageData(w,h);}
    const dst=b.img.data;dst.fill(0);const st=b.pix,v=b.xy,tri=b.tri;
    for(let i=0;i<N;i++){const [x,y,f]=grid[i],u=move(x,y,f,c);v[i*2]=(u[0]+pad)*k;v[i*2+1]=(u[1]+pad)*k;}
    for(let t=0;t<tri.length;t+=3){
      const ia=tri[t],ib=tri[t+1],ic=tri[t+2],x0=v[2*ia],y0=v[2*ia+1],x1=v[2*ib],y1=v[2*ib+1],x2=v[2*ic],y2=v[2*ic+1];
      const den=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(den<=0.00001)continue;
      const ax=grid[ia][0]*2-.5,ay=grid[ia][1]*2-.5,bu=grid[ib][0]*2-.5-ax,bv=grid[ib][1]*2-.5-ay,cu=grid[ic][0]*2-.5-ax,cvv=grid[ic][1]*2-.5-ay;
      const du=(bu*(y2-y0)-cu*(y1-y0))/den,dv=(bv*(y2-y0)-cvv*(y1-y0))/den,eu=((x1-x0)*cu-(x2-x0)*bu)/den,ev=((x1-x0)*cvv-(x2-x0)*bv)/den;
      const yStart=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),yEnd=Math.min(h,Math.ceil(Math.max(y0,y1,y2)-.5));
      for(let row=yStart;row<yEnd;row++){const yy=row+.5;let lo=Infinity,hi=-Infinity;
        if((y0<=yy&&yy<y1)||(y1<=yy&&yy<y0)){const xx=x0+(yy-y0)*(x1-x0)/(y1-y0);lo=hi=xx;}
        if((y1<=yy&&yy<y2)||(y2<=yy&&yy<y1)){const xx=x1+(yy-y1)*(x2-x1)/(y2-y1);lo=Math.min(lo,xx);hi=Math.max(hi,xx);}
        if((y2<=yy&&yy<y0)||(y0<=yy&&yy<y2)){const xx=x2+(yy-y2)*(x0-x2)/(y0-y2);lo=Math.min(lo,xx);hi=Math.max(hi,xx);}
        const from=Math.max(0,Math.ceil(lo-.5)),end=Math.min(w,Math.ceil(hi-.5));let u=ax+du*(from+.5-x0)+eu*(yy-y0),v0=ay+dv*(from+.5-x0)+ev*(yy-y0);
        for(let x=from,di=(w*row+from)*4;x<end;x++,di+=4,u+=du,v0+=dv){if(u<0||u>=679||v0<0||v0>=1019)continue;
          const iu=u|0,iv=v0|0,s=(iv*680+iu)*4,s1=s+2720,fu=u-iu,fv=v0-iv,w0=(1-fu)*(1-fv),w1=fu*(1-fv),w2=(1-fu)*fv,w3=fu*fv;
          const a=st[s+3]*w0+st[s+7]*w1+st[s1+3]*w2+st[s1+7]*w3;if(a<.5)continue;
          const un=255/a;dst[di+3]=a;for(let ch=0;ch<3;ch++)dst[di+ch]=un*(st[s+ch]*w0+st[s+4+ch]*w1+st[s1+ch]*w2+st[s1+4+ch]*w3);
        }
      }
    }
    b.g.putImageData(b.img,0,0);b.last=key;return cv;
  }
  const kit=K=>(o,x,foot,h,p={})=>{
    if(!o||!o.im||h<=0||p.a<=0)return null;
    const c=controls(p),g=K.g,z=h/sh,G=g.getTransform();
    // 左右の衣装は固定。全身を板のように細める値や反転を受け付けない。
    g.save();g.translate(x,foot);g.rotate(clamp(p.rot||0,-.40,.40));g.scale(z*clamp(p.sx||1,.91,1.10),z*clamp(p.sy||1,.91,1.10));g.translate(-ox,-floor);
    g.globalAlpha*=clamp(p.a===undefined?1:p.a,0,1);
    const G1=g.getTransform(),M=G.inverse().multiply(G1),pin=(x0,y0)=>{const q=move(x0,y0,weights(x0,y0),c);return [M.a*q[0]+M.c*q[1]+M.e,M.b*q[0]+M.d*q[1]+M.f];};
    try{if(Object.values(c).some(Boolean)){const k=clamp(Math.ceil(Math.max(Math.hypot(G1.a,G1.b),Math.hypot(G1.c,G1.d))*8)/8,.35,1.4),b=bake(o);g.drawImage(paint(b,c,k),-18,-18,b.cv.width/k,b.cv.height/k);}
      else drawSource(g,o,W,H);}
    finally{g.restore();}
    return {L:pin(83,275),R:pin(261,276),mouth:pin(166,144),neck:pin(166,163),waist:pin(166,258),hair:pin(205,149),shoulder:pin(203,199),wing:pin(219,203),tail:pin(218,320),shoulderL:pin(129,198),wingL:pin(118,201),tailL:pin(119,318)};
  };
  // stage.warm から呼ぶと初回だけの読み取りを演出前へ移せる。
  kit.warm=o=>{if(o&&o.im)bake(o);};
  return kit;
})();

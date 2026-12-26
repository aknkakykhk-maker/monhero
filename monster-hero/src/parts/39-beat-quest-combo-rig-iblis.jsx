// イブリース: 原画の面をつなげて、羽・腕・顔・しっぽ・足・道化の玉を動かす。
// 戦いの中で別の姿に変身したり、武器や指を描き足したりしない。
// draw = beatQuestIblisKit(K); draw(cap[i].art, x, 足元, 高さ, { wingL,wingR,L,R,nod,tail,step,orb:[dx,dy,rot] })
// wingL/R=画面の左右の翼を開く(-1..1)。元の黒い翼、元の色と形を保つ。
const beatQuestIblisCache = new WeakMap();
const beatQuestIblisLimit = (v, a, b) => Math.max(a,Math.min(b,Number.isFinite(v)?v:0));
const beatQuestIblisEase = (a,b,x) => { const q=beatQuestIblisLimit((x-a)/(b-a),0,1);return q*q*(3-2*q); };
const beatQuestIblisW = (x,y) => {
  const E=beatQuestIblisEase, near=(cx,cy,rx,ry,a=.22)=>1-E(a,1,Math.hypot((x-cx)/rx,(y-cy)/ry));
  const head=(1-E(257,325,y))*E(87,116,y)*(1-E(111,185,Math.abs(x-272))), tail=near(415,221,79,114,.38)*E(350,385,x);
  const armL=near(143,340,61,68,.32),armR=near(400,339,61,68,.32);
  const wingsY=E(128,408,y);
  const wl=(1-E(89,207,x))*wingsY, wr=E(341,463,x)*wingsY;
  const leg=E(408,449,y), fur=near(271,413,169,60,.25);
  return [head,tail,wl,wr,armL,armR,leg,fur];
};
const beatQuestIblisBones = (p, power = 1) => {
  const C=(k)=>power*beatQuestIblisLimit(p[k],-1,1);
  const wingL=C('wingL'),wingR=C('wingR'),armL=C('L'),armR=C('R'),nod=C('nod'),tail=C('tail'),step=C('step'),fur=C('fur');
  const R=(r)=>[Math.cos(r)-1,Math.sin(r)];
  const al=R(armL*.12),ar=R(-armR*.12),nd=R(nod*.14);
  return (x,y,w,out=[])=>{
    let dx=0,dy=0; const [head,t,sl,sr,ml,mr,l,f]=w;
    const rot=(cx,cy,cs,k)=>{const u=x-cx,v=y-cy;dx+=(u*cs[0]-v*cs[1])*k;dy+=(u*cs[1]+v*cs[0])*k;};

    // 翼を開いた時も肩・腕の毛並みを切らず、外側の黒い羽を大きく持ち上げる。
    dx-=(wingL<0?9:28)*wingL*sl;dx+=(wingR<0?9:28)*wingR*sr;dy-=(wingL<0?32:96)*wingL*sl+(wingR<0?32:96)*wingR*sr;
    rot(189,307,al,ml);rot(357,307,ar,mr);dy-=4*(armL*ml+armR*mr);
    rot(272,273,nd,head);dx+=5*tail*t;dy-=7*tail*t;
    dx+=l*step*7+fur*f*(x-272)/140*8;dy-=l*Math.max(0,(x<272?step:-step))*12-fur*f*4;
    out[0]=x+dx;out[1]=y+dy;return out;
  };
};
const beatQuestIblisWarm = (X,o) => {
  if(!o||!o.im)return null;if(beatQuestIblisCache.has(o))return beatQuestIblisCache.get(o);
  const W=570,H=570,cv=()=>document.createElement('canvas'),im=o.im,r=o.r||[31,30,485,419];if(!r[2]||!r[3])return null;
  const ref=cv();ref.width=W;ref.height=H;ref.getContext('2d').drawImage(im,...r,31,30,485,419);
  const orb=cv();orb.width=64;orb.height=61;orb.getContext('2d').drawImage(ref,241,25,64,61,0,0,64,61);
  const body=cv();body.width=W;body.height=H;const g=body.getContext('2d',{willReadFrequently:true});g.drawImage(ref,0,0);g.clearRect(0,0,W,88);
  let d;try{d=g.getImageData(0,0,W,H).data;}catch(e){if(!e||e.name!=='SecurityError')throw e;const q={ref,plain:true,im,r,W,H};beatQuestIblisCache.set(o,q);return q;}
  const xs=[],ys=[];for(let x=0;x<W;x+=12)xs.push(x);xs.push(W);for(let y=0;y<H;y+=12)ys.push(y);ys.push(H);
  const vertices=[];for(const y of ys)for(const x of xs)vertices.push([x,y,beatQuestIblisW(x,y)]);
  const tri=[],n=xs.length;
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<n-1;i++){let on=false;for(let y=Math.max(0,ys[j]-1);y<=Math.min(H-1,ys[j+1]+1)&&!on;y++)for(let x=Math.max(0,xs[i]-1);x<=Math.min(W-1,xs[i+1]+1);x++)if(d[(y*W+x)*4+3]){on=true;break;}if(on){const a=j*n+i;tri.push(a,a+1,a+n+1,a,a+n+1,a+n);}}
  const q={ref,body,orb,im,r,W,H,cv,vertices,tri,points:vertices.map(()=>[0,0,0,0]),tex:new Map(),surf:cv(),work:cv()};beatQuestIblisCache.set(o,q);return q;
};
const beatQuestIblisMip = (q,level,tone) => {
  const key=level+':'+tone;if(q.tex.has(key))return q.tex.get(key);
  const c=q.cv();c.width=c.height=level;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(q.body,0,0,level,level);
  const mul=(c,src)=>{const ctx=c.getContext('2d');if(/^#[0-9a-f]{6}$/i.test(tone)){ctx.globalCompositeOperation='multiply';ctx.fillStyle=tone;ctx.fillRect(0,0,c.width,c.height);ctx.globalCompositeOperation='destination-in';ctx.drawImage(src,0,0,c.width,c.height);ctx.globalCompositeOperation='source-over';}};mul(c,q.body);
  const orb=q.cv();orb.width=q.orb.width;orb.height=q.orb.height;orb.getContext('2d').drawImage(q.orb,0,0);mul(orb,q.orb);
  const data=g.getImageData(0,0,level,level).data;for(let i=0;i<data.length;i+=4){const a=data[i+3]/255;data[i]*=a;data[i+1]*=a;data[i+2]*=a;}
  const t={c,data,orb};if(q.tex.size>=8)q.tex.delete(q.tex.keys().next().value);q.tex.set(key,t);return t;
};
// つながった面の向きが裏返らないように、極端な組み合わせは必要な時だけ少し抑える。
const beatQuestIblisPose = (rig,p) => {
  const test=(power)=>{const fn=beatQuestIblisBones(p,power),v=rig.vertices,d=rig.points;for(let j=0;j<d.length;j++)fn(v[j][0],v[j][1],v[j][2],d[j]);
    let min=1;for(let j=0;j<rig.tri.length;j+=3){const u=rig.tri[j],a=rig.tri[j+1],b=rig.tri[j+2],A=d[u],B=d[a],C=d[b],a0=v[u],b0=v[a],c0=v[b],det=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]),orig=(b0[0]-a0[0])*(c0[1]-a0[1])-(b0[1]-a0[1])*(c0[0]-a0[0]);min=Math.min(min,det/orig);}return {fn,power,min};};
  const q=test(1);if(q.min>.24)return q;
  // 倍率を0.8ずつ切り替えるのでなく、境界の手前まで滑らかに抑える。
  let lo=0,hi=1;for(let i=0;i<9;i++){const mid=(lo+hi)/2;if(test(mid).min>.24)lo=mid;else hi=mid;}return test(lo);

};
const beatQuestIblisPaint = (rig,p,mip,level) => {
  const {fn,power,min}=beatQuestIblisPose(rig,p), q=level/rig.H,pad=Math.ceil(142*q),W=level+pad*2,H=level+pad*2,c=rig.surf;
  if(c.width!==W||c.height!==H||!rig.buffer){c.width=W;c.height=H;rig.ctx=c.getContext('2d');rig.buffer=rig.ctx.createImageData(W,H);}
  const dst=rig.buffer.data;dst.fill(0);const src=mip.data,S=level,dest=rig.points;
  for(let i=0;i<dest.length;i++){const d=dest[i],v=rig.vertices[i];d[0]=d[0]*q+pad;d[1]=d[1]*q+pad;d[2]=v[0]*q-.5;d[3]=v[1]*q-.5;}
  for(let t=0;t<rig.tri.length;t+=3){let a=dest[rig.tri[t]],b=dest[rig.tri[t+1]],c=dest[rig.tri[t+2]],tmp;
    if(a[1]>b[1]){tmp=a;a=b;b=tmp;}if(b[1]>c[1]){tmp=b;b=c;c=tmp;}if(a[1]>b[1]){tmp=a;a=b;b=tmp;}
    const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-by*cx;if(Math.abs(det)<1e-6)continue;
    const ux=((b[2]-a[2])*cy-(c[2]-a[2])*by)/det,uy=(bx*(c[2]-a[2])-cx*(b[2]-a[2]))/det,vx=((b[3]-a[3])*cy-(c[3]-a[3])*by)/det,vy=(bx*(c[3]-a[3])-cx*(b[3]-a[3]))/det;
    const first=Math.max(0,Math.ceil(a[1]-.5)),stop=Math.min(H,Math.ceil(c[1]-.5));
    for(let y=first;y<stop;y++){const py=y+.5,dy=py-a[1],edge=a[0]+cx*dy/cy,other=py<b[1]?a[0]+bx*dy/by:b[0]+(c[0]-b[0])*(py-b[1])/(c[1]-b[1]),l=Math.max(0,Math.ceil(Math.min(edge,other)-.5)),r=Math.min(W,Math.ceil(Math.max(edge,other)-.5));let u=a[2]+ux*(l+.5-a[0])+uy*dy,v=a[3]+vx*(l+.5-a[0])+vy*dy,k=(y*W+l)*4;
      for(let x=l;x<r;x++,u+=ux,v+=vx,k+=4){const uu=Math.max(0,Math.min(S-1.001,u)),vv=Math.max(0,Math.min(S-1.001,v)),ix=uu|0,iy=vv|0,fu=uu-ix,fv=vv-iy,i=(iy*S+ix)*4,j=i+S*4,wx=(1-fu)*(1-fv),xx=fu*(1-fv),wy=(1-fu)*fv,xy=fu*fv,a=src[i+3]*wx+src[i+7]*xx+src[j+3]*wy+src[j+7]*xy;if(a<.5)continue;
        const z=255/a;dst[k+3]=a;dst[k]=(src[i]*wx+src[i+4]*xx+src[j]*wy+src[j+4]*xy)*z;dst[k+1]=(src[i+1]*wx+src[i+5]*xx+src[j+1]*wy+src[j+5]*xy)*z;dst[k+2]=(src[i+2]*wx+src[i+6]*xx+src[j+2]*wy+src[j+6]*xy)*z;
      }
    }
  }
  rig.ctx.putImageData(rig.buffer,0,0);
  // 道化の玉は元から浮いている独立した物。元絵の表情を保持して移動する。
  const [dx=0,dy=0,r=0]=p.orb||[], orb=[273+beatQuestIblisLimit(dx,-240,240),56+beatQuestIblisLimit(dy,-120,220)], w=rig.surf;
  // 玉を含めて完成した一枚を作ってから、登場・退場の透明度を掛ける。
  const g=rig.ctx;g.save();g.setTransform(q,0,0,q,pad,pad);g.translate(...orb);g.rotate(beatQuestIblisLimit(r,-Math.PI,Math.PI));g.drawImage(mip.orb,-32,-31);g.restore();
  return {img:[w,-pad/q,-pad/q,w.width/q,w.height/q],fn,power,min,orb};
};
const beatQuestIblisKit = (K) => (o,x,foot,h,p={}) => {
  const {g,X}=K,rig=beatQuestIblisWarm(X,o);if(!rig||!(h>0)||p.a===0)return null;
  const G=g.getTransform(),I=G.inverse(),z=h/419,mid=p.mid||0,sx=beatQuestIblisLimit(p.sx===undefined?1:p.sx,.80,1.24),sy=beatQuestIblisLimit(p.sy===undefined?1:p.sy,.80,1.24),
    scr=h*Math.max(Math.hypot(G.a,G.b)*sx,Math.hypot(G.c,G.d)*sy), level=Math.min(570,Math.max(144,Math.ceil(scr*570/419/48)*48)), tone=(!rig.plain&&p.skin&&p.skin!=='im'&&X&&X.lit&&X.lit[p.skin]||[])[0]||'',
    active=!rig.plain&&(['wingL','wingR','L','R','nod','step','tail','fur'].some(k=>p[k])||p.orb?.some(Boolean)||!!tone);
  g.save();g.translate(x,foot-h*mid);g.rotate(p.rot||0);g.translate(0,h*mid);g.scale((p.flip?-1:1)*z*sx,z*sy);g.translate(-273.5,-449);g.globalAlpha*=beatQuestIblisLimit(p.a===undefined?1:p.a,0,1);
  let result={fn:(u,v)=>[u,v],power:1,min:1,orb:[273,56]};
  if(active){const key=[level,tone,...['wingL','wingR','L','R','nod','step','tail','fur'].map(k=>p[k]||0),...(p.orb||[])].join(':');if(rig.key!==key){rig.paint=beatQuestIblisPaint(rig,p,beatQuestIblisMip(rig,level,tone),level);rig.key=key;}result=rig.paint;g.drawImage(...result.img);}else g.drawImage(rig.im,...rig.r,31,30,485,419);
  const M=I.multiply(g.getTransform()),here=(u,v)=>[M.a*u+M.c*v+M.e,M.b*u+M.d*v+M.f],point=(u,v)=>here(...result.fn(u,v,beatQuestIblisW(u,v)));
  const points={ L:point(146,345),R:point(399,345),wingL:point(35,391),wingR:point(511,391),orb:here(...result.orb),face:point(273,245),head:point(273,170),power:result.power,min:result.min };
  g.restore();return points;
};

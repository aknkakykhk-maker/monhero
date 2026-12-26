// ── フロリエルの共有体(変身後、d23/t05/d39/d24/d57) ──
// 公式 floriel.png の一枚を、翼・首・髪・耳・腕と花束・裾・脚へ連続して動かす。
// 花冠、目、頬飾り、服、花束と両手をそのまま使う。花束から手を離す絵や隠れた羽を描き足さない。
// const F=beatQuestFlorielKit(K); F(art,x,足もと,高さ,{wing,head,body,bouquet,hair,ears,step,train,rot});
// wing/head/body/hair/ears/step/train=-1…1、bouquet=0…1。戻り値は場面座標（L,R,bouquet,mouth,wingL,wingR）。
// 変身前の正本を渡された場合はそのままの形を出す。変身後の花束の座標は返さない。
const beatQuestFlorielKit=(()=>{
  const B=[182,9,660,1005], N=40, W=1024, S=768, n=(N+1)*(N+1), pad=92, grid=[], cache=new WeakMap(),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),rise=(v,a,b)=>{const z=cl((v-a)/(b-a),0,1);return z*z*(3-2*z);};
  const Cx=512;
  const bone=(x,y)=>{
    const dx=x-Cx,s=dx<0?-1:1,d=Math.abs(dx);
    // 顔は動く時もひとつ。花輪と耳を髪のまわりから切り離さない。
    const head=(1-rise(y,427,508))*(1-rise(d,156,225));
    const ears=rise(y,108,150)*(1-rise(y,222,276))*(1-rise(d,110,156))*rise(d,13,42);
    const hair=rise(y,423,590)*(1-rise(y,736,800))*rise(d,68,145)*(1-rise(d,193,240));
    const wings=rise(d,162,278)*rise(y,147,229)*(1-rise(y,640,737));
    // 抱えたままの花束＋前腕＋左右の指。中心の絵は変形させず一緒に持ち上げる。
    const gift=(1-rise(d,78,145))*rise(y,470,522)*(1-rise(y,650,721));
    const upper=1-rise(y,612,844);
    const foot=rise(y,775,920)*(1-rise(d,80,142))*rise(d,12,44);
    const train=rise(y,733,943)*rise(d,83,168);
    return {s,head,ears,hair,wings,gift,upper,foot,train};
  };
  function ctrl(p){const value=(k,a=-1,b=1)=>cl(Number.isFinite(p[k])?p[k]:0,a,b);return {wing:value('wing'),head:value('head'),body:value('body'),bouquet:value('bouquet',0),hair:value('hair'),ears:value('ears'),step:value('step'),train:value('train')};}
  function pt(x,y,w,p){
    const s=w.s,dx=x-Cx;let X=x,Y=y;
    // 翼を広げる／おろす。羽根の色と並びを変えず、根元の場所は固定。
    const wa=s*.19*p.wing*w.wings, wx=512+s*130,wy=455,c=Math.cos(wa),sn=Math.sin(wa),u=x-wx,v=y-wy;
    X+=u*(c-1)-v*sn+s*15*p.wing*w.wings;Y+=u*sn+v*(c-1)-24*p.wing*w.wings;
    // 花束は手ごと少し胸に寄せる。握りがずれず、服だけ引っ張られない。
    X+=6*p.bouquet*w.gift;Y-=19*p.bouquet*w.gift;
    const a=.045*p.head*w.head, b=Math.cos(a),d=Math.sin(a),hx=x-512,hy=y-449;
    X+=hx*(b-1)-hy*d;Y+=hx*d+hy*(b-1);
    X+=s*8*p.ears*w.ears+s*10*p.hair*w.hair;Y+=3*p.ears*w.ears-4*p.hair*w.hair;
    X+=s*17*p.step*w.foot+s*18*p.train*w.train;Y-=11*Math.max(0,s*p.step)*w.foot+5*p.train*w.train;
    const h=.070*p.body*w.upper,j=Math.cos(h),k=Math.sin(h),A=X-512,D=Y-742;
    return [512+A*j-D*k,742+A*k+D*j];
  }
  for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=W*i/N,y=W*j/N;grid.push([x,y,bone(x,y)]);}
  function source(g,o,k){
    const im=o.im,iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,r=o.r;
    if(!r){g.drawImage(im,0,0,W*k,W*k);return;}const q=B[2]/r[2],v=B[3]/r[3];
    g.drawImage(im,(B[0]-r[0]*q)*k,(B[1]-r[1]*v)*k,iw*q*k,ih*v*k);
  }
  // 正本の無地の所にあるごく薄いゴミだけ除去（元のpngは変更しない）。透明な羽の自然な輪郭は保持。
  function clean(g,w,h){
    const data=g.getImageData(0,0,w,h),rgba=data.data;
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,a=rgba[i+3];if(!a||a>=24)continue;let close=false;
      for(let j=Math.max(0,y-2);!close&&j<=Math.min(h-1,y+2);j++)for(let k=Math.max(0,x-2);k<=Math.min(w-1,x+2);k++)if(rgba[(j*w+k)*4+3]>=24){close=true;break;}
      if(!close)rgba[i+3]=0;
    }
    g.putImageData(data,0,0);return rgba;
  }
  const beforeCache=new WeakMap();
  function beforePic(o,r){let e=beforeCache.get(o.im);if(e)return e;
    const k=Math.min(1,S/Math.max(r[2],r[3]));e=document.createElement('canvas');e.width=Math.max(1,Math.round(r[2]*k));e.height=Math.max(1,Math.round(r[3]*k));const g=e.getContext('2d',{willReadFrequently:true});
    g.drawImage(o.im,...r,0,0,e.width,e.height);clean(g,e.width,e.height);beforeCache.set(o.im,e);return e;
  }
  function bake(o){
    let b=cache.get(o.im);if(b)return b;
    const cv=document.createElement('canvas');cv.width=cv.height=S;let g=cv.getContext('2d',{willReadFrequently:true});source(g,o,S/W);
    const rgba=clean(g,S,S),pixels=new Uint8Array(rgba.length);
    for(let i=0;i<rgba.length;i+=4){const a=rgba[i+3];pixels[i]=rgba[i]*a/255+.5;pixels[i+1]=rgba[i+1]*a/255+.5;pixels[i+2]=rgba[i+2]*a/255+.5;pixels[i+3]=a;}
    const tri=[],m=N+1;for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      let on=false;for(let y=Math.max(0,Math.floor(j*S/N)-1);!on&&y<Math.min(S,Math.ceil((j+1)*S/N)+1);y++)for(let x=Math.max(0,Math.floor(i*S/N)-1);x<Math.min(S,Math.ceil((i+1)*S/N)+1);x++){if(pixels[(y*S+x)*4+3]){on=true;break;}}
      if(on){const a=j*m+i;tri.push(a,a+1,a+m,a+1,a+m+1,a+m);}
    }
    const out=document.createElement('canvas');b={cv,pixels,tri,out,g:out.getContext('2d'),v:new Float32Array(n*2),img:null,key:null};cache.set(o.im,b);return b;
  }
  // 共通辺は一つの頂点、一度だけ書く。透明の縁に白が混ざらないように色と透明度を一緒に補間する。
  function render(b,p,k){
    const width=Math.ceil((W+pad*2)*k), key=[k,...Object.values(p)].join(':');if(b.key===key)return b.out;
    if(b.out.width!==width||b.out.height!==width){b.out.width=b.out.height=width;b.img=b.g.createImageData(width,width);}
    const dst=b.img.data,src=b.pixels,V=b.v,tri=b.tri;dst.fill(0);
    for(let i=0;i<n;i++){const [x,y,w]=grid[i],v=pt(x,y,w,p);V[i*2]=(v[0]+pad)*k;V[i*2+1]=(v[1]+pad)*k;}
    for(let it=0;it<tri.length;it+=3){
      const a=tri[it],b=tri[it+1],c=tri[it+2],x0=V[a*2],y0=V[a*2+1],x1=V[b*2],y1=V[b*2+1],x2=V[c*2],y2=V[c*2+1],det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(det<=1e-7)continue;
      const ax=grid[a][0]*S/W-.5,ay=grid[a][1]*S/W-.5,bx=grid[b][0]*S/W-.5-ax,by=grid[b][1]*S/W-.5-ay,cx=grid[c][0]*S/W-.5-ax,cy=grid[c][1]*S/W-.5-ay,
      du=(bx*(y2-y0)-cx*(y1-y0))/det,dv=(by*(y2-y0)-cy*(y1-y0))/det,eu=((x1-x0)*cx-(x2-x0)*bx)/det,ev=((x1-x0)*cy-(x2-x0)*by)/det;
      for(let y=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),endY=Math.min(width,Math.ceil(Math.max(y0,y1,y2)-.5));y<endY;y++){
        const yy=y+.5;let lo=Infinity,hi=-Infinity;
        if((y0<=yy&&yy<y1)||(y1<=yy&&yy<y0)){const xx=x0+(yy-y0)*(x1-x0)/(y1-y0);lo=hi=xx;}
        if((y1<=yy&&yy<y2)||(y2<=yy&&yy<y1)){const xx=x1+(yy-y1)*(x2-x1)/(y2-y1);lo=Math.min(lo,xx);hi=Math.max(hi,xx);}
        if((y2<=yy&&yy<y0)||(y0<=yy&&yy<y2)){const xx=x2+(yy-y2)*(x0-x2)/(y0-y2);lo=Math.min(lo,xx);hi=Math.max(hi,xx);}
        const start=Math.max(0,Math.ceil(lo-.5)),end=Math.min(width,Math.ceil(hi-.5));let u=ax+du*(start+.5-x0)+eu*(yy-y0),v=ay+dv*(start+.5-x0)+ev*(yy-y0);
        for(let x=start,j=(y*width+start)*4;x<end;x++,j+=4,u+=du,v+=dv){if(u<0||v<0||u>=S-1||v>=S-1)continue;const iu=u|0,iv=v|0,t=(iv*S+iu)*4,t1=t+S*4,a=u-iu,b=v-iv,l=(1-a)*(1-b),m=a*(1-b),r=(1-a)*b,s=a*b,alpha=src[t+3]*l+src[t+7]*m+src[t1+3]*r+src[t1+7]*s;if(alpha<.5)continue;dst[j+3]=alpha;const z=255/alpha;for(let c=0;c<3;c++)dst[j+c]=z*(src[t+c]*l+src[t+4+c]*m+src[t1+c]*r+src[t1+4+c]*s);}
      }
    }
    b.g.putImageData(b.img,0,0);b.key=key;return b.out;
  }
  const isBefore=o=>o.r&&o.r[2]/o.r[3]>.82;
  const kit=K=>(o,x,foot,h,p={})=>{
    if(!o||!o.im||!(h>0)||p.a===0)return null;
    const {g}=K, before=p.form==='before'||isBefore(o),M=g.getTransform(),c=ctrl(p),a=cl(p.a===undefined?1:p.a,0,1);g.save();g.globalAlpha*=a;g.translate(x,foot);g.rotate(cl(p.rot||0,-.52,.52));g.scale(cl(p.sx||1,.91,1.10),cl(p.sy||1,.91,1.10));
    if(before){const r=o.r||[0,0,o.im.naturalWidth||o.im.width,o.im.naturalHeight||o.im.height],z=h/r[3];g.drawImage(beforePic(o,r),-r[2]*z/2,-h,r[2]*z,h);g.restore();return{form:'before',L:null,R:null,bouquet:null,mouth:null};}
    g.scale(h/B[3],h/B[3]);g.translate(-512,-1014);
    const M1=g.getTransform(),D=M.inverse().multiply(M1),pin=(x,y)=>{const v=pt(x,y,bone(x,y),c);return[D.a*v[0]+D.c*v[1]+D.e,D.b*v[0]+D.d*v[1]+D.f];};
    try{if(Object.values(c).some(Boolean)){const k=cl(Math.ceil(Math.max(Math.hypot(M1.a,M1.b),Math.hypot(M1.c,M1.d))*16)/16,.18,.9),b=bake(o),im=render(b,c,k);g.drawImage(im,-pad,-pad,im.width/k,im.height/k);}else g.drawImage(bake(o).cv,0,0,W,W);}
    finally{g.restore();}
    return {form:'after',L:pin(481,610),R:pin(527,631),bouquet:pin(514,548),mouth:pin(512,425),wingL:pin(340,445),wingR:pin(684,445),neck:pin(512,455),shoulderL:pin(446,503),shoulderR:pin(578,503),sleeveL:pin(441,574),sleeveR:pin(583,574),waist:pin(515,659),hairL:pin(366,593),hairR:pin(658,593),train:pin(621,825)};
  };
  kit.warm=o=>{if(o&&o.im&&!isBefore(o))bake(o);};return kit;
})();

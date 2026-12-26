// 剣士モッチーの補助体。既存 d15 の剣と、立ち絵・手の座標を使う。
// この組では足の付け根を分離せず、顔も元絵のまま。元の剣(背中)との二重描画を防ぐ。
// stage.warm: (X,A)=> [()=>beatQuestKenshiComboKit.warm(A.team.find(q=>q.sp==='KenshiMocchi').art,A.kenshi)]
// P=beatQuestKenshiComboKit(K); P(art,x,foot,h,{L,R,head,step,coat,bladeL,bladeR});
// L,R=腕の開き(0〜1); head/step/coat=-1〜1。blue は右手、紫黒は左手。剣の向きは bladeL/ bladeR (rad)。
const beatQuestKenshiComboKit=(()=>{
 const C=32,D=32,W=1024,N=(C+1)*(D+1),B=[122,49,781,933] /* 既存 d15 の座標。読み込み順には依存しない */,stash=new WeakMap(),cl=(x,a,b)=>Math.max(a,Math.min(b,x)),ease=(x,a,b)=>{const q=cl((x-a)/(b-a),0,1);return q*q*(3-2*q);};
 // 元絵の髪の先をなぞり、髪の外に露出している背負い剣だけを外す。顔・首・飾り・肩の内部は描かない。
 const outline='M285 -20H745L745 166L722 180L678 180Q692 206 703 218Q720 232 730 239Q717 241 701 233Q711 261 726 283L746 304Q732 304 716 296Q720 320 738 340Q725 337 710 329L712 367Q740 372 758 387H1100V1100H-70V389H266Q286 373 313 368L314 346L321 321Q306 324 292 327Q310 315 321 290L324 275Q305 283 285 286Q306 273 317 251L323 231Q303 240 286 238Q310 222 325 203L345 171Q322 170 302 161L285 167Z';
 function bake(o,ken){
   let z=stash.get(o.im);if(z)return z;
   const src=document.createElement('canvas');src.width=src.height=768;const g=src.getContext('2d',{willReadFrequently:true}),r=o.r,q=B[2]/r[2],v=B[3]/r[3],k=768/1024;
   g.scale(k,k);g.clip(new Path2D(outline));g.drawImage(o.im,B[0]-r[0]*q,B[1]-r[1]*v,(o.im.naturalWidth||o.im.width)*q,(o.im.naturalHeight||o.im.height)*v);
   const rgba=g.getImageData(0,0,768,768),pixels=rgba.data,pre=new Uint8Array(pixels.length);
   // 刃の色が残った毛先の画素だけを透明へ。髪の灰茶色や顔の桃色は変えない。
   for(let y=128;y<280;y++)for(let x=0;x<768;x++){if(x>=272&&x<=502)continue;const i=(y*768+x)*4,R=pixels[i],G=pixels[i+1],B=pixels[i+2];let v=x<272?Math.min(B-R,B-G+5):Math.min(G-R,B-R);
     if(v>4) pixels[i+3]*=1-ease(v,4,15);if(y<258&&Math.min(R,G,B)>135&&R-G<14)pixels[i+3]*=1-ease(Math.min(R,G,B),135,165);}
   g.putImageData(rgba,0,0);

   for(let i=0;i<pixels.length;i+=4){const a=pixels[i+3];pre[i]=pixels[i]*a/255+.5;pre[i+1]=pixels[i+1]*a/255+.5;pre[i+2]=pixels[i+2]*a/255+.5;pre[i+3]=a;}
   const tri=[];for(let j=0;j<D;j++)for(let i=0;i<C;i++){let on=false;for(let y=Math.max(0,j*24-1);!on&&y<Math.min(768,j*24+25);y++)for(let x=Math.max(0,i*24-1);x<Math.min(768,i*24+25);x++)if(pre[(y*768+x)*4+3]){on=true;break;}if(on){const a=j*(C+1)+i;tri.push(a,a+1,a+C+1,a+1,a+C+2,a+C+1);}}
   const cv=document.createElement('canvas');z={src,pre,tri,cv,ctx:cv.getContext('2d'),verts:new Float32Array(N*2),image:null,key:null,ken};stash.set(o.im,z);return z;
 }
 const wt=(x,y)=>{const s=x<512?-1:1,dx=Math.abs(x-512),arm=ease(dx,190,315)*ease(y,425,540)*(1-ease(y,640,795))*(1-ease(dx,385,540)),head=1-ease(y,398,482),legs=ease(y,780,895)*(1-ease(dx,190,350)),coat=ease(dx,235,390)*ease(y,650,840)*(1-ease(y,890,960));return{s,arm,head,legs,coat};},grid=[];
 for(let j=0;j<=D;j++)for(let i=0;i<=C;i++){const x=i*32,y=j*32;grid.push([x,y,wt(x,y)]);}
 function ctl(p){const n=k=>Number.isFinite(p[k])?p[k]:0;return {L:cl(n('L'),-.5,1),R:cl(n('R'),-.5,1),head:cl(n('head'),-1,1),step:cl(n('step'),-1,1),coat:cl(n('coat'),-1,1)}}
 function pos(x,y,m,p){const s=m.s,a=(s<0?p.L:p.R),d=m.arm*a,th=-s*.23*d,hx=s<0?276:748,hy=486,cs=Math.cos(th),sn=Math.sin(th),u=x-hx,v=y-hy;let px=hx+u*cs-v*sn,py=hy+u*sn+v*cs;
   const b=.035*p.head*m.head,c=Math.cos(b)-1,si=Math.sin(b);px+=(x-512)*c-(y-430)*si;py+=(x-512)*si+(y-430)*c;
   px+=s*12*m.legs*p.step+s*18*m.coat*p.coat;py-=8*Math.max(0,s*p.step)*m.legs;py-=8*m.coat*p.coat;return[px,py];}
 function paint(z,p,k){
   const pad=58,w=Math.ceil((W+2*pad)*k),h=w,cv=z.cv,key=[k,...Object.values(p)].join(':');if(z.key===key)return cv;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;z.image=z.ctx.createImageData(w,h);}
   const dst=z.image.data;dst.fill(0);const te=z.verts,src=z.pre;
   for(let n=0;n<N;n++){let [x,y,m]=grid[n],r=pos(x,y,m,p);te[n*2]=(r[0]+pad)*k;te[n*2+1]=(r[1]+pad)*k;}
   for(let t=0;t<z.tri.length;t+=3){const a=z.tri[t],b=z.tri[t+1],c=z.tri[t+2],x0=te[a*2],y0=te[a*2+1],x1=te[b*2],y1=te[b*2+1],x2=te[c*2],y2=te[c*2+1],den=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(den<=1e-6)continue;
     const ax=grid[a][0]*.75-.5,ay=grid[a][1]*.75-.5,bx=grid[b][0]*.75-.5-ax,by=grid[b][1]*.75-.5-ay,cx=grid[c][0]*.75-.5-ax,cy=grid[c][1]*.75-.5-ay,du=(bx*(y2-y0)-cx*(y1-y0))/den,dv=(by*(y2-y0)-cy*(y1-y0))/den,eu=((x1-x0)*cx-(x2-x0)*bx)/den,ev=((x1-x0)*cy-(x2-x0)*by)/den;
     for(let yy=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),yEnd=Math.min(h,Math.ceil(Math.max(y0,y1,y2)-.5));yy<yEnd;yy++){let lo=Infinity,hi=-Infinity,Y=yy+.5;
       if((y0<=Y&&Y<y1)||(y1<=Y&&Y<y0)){const x=x0+(Y-y0)*(x1-x0)/(y1-y0);lo=hi=x;}
       if((y1<=Y&&Y<y2)||(y2<=Y&&Y<y1)){const x=x1+(Y-y1)*(x2-x1)/(y2-y1);lo=Math.min(lo,x);hi=Math.max(hi,x);}
       if((y2<=Y&&Y<y0)||(y0<=Y&&Y<y2)){const x=x2+(Y-y2)*(x0-x2)/(y0-y2);lo=Math.min(lo,x);hi=Math.max(hi,x);}
       const i=Math.max(0,Math.ceil(lo-.5)),end=Math.min(w,Math.ceil(hi-.5));let U=ax+du*(i+.5-x0)+eu*(Y-y0),V=ay+dv*(i+.5-x0)+ev*(Y-y0);
       for(let x=i,j=(w*yy+i)*4;x<end;x++,j+=4,U+=du,V+=dv){if(U<0||U>=767||V<0||V>=767)continue;const u=U|0,v=V|0,b=(v*768+u)*4,b2=b+3072,f=U-u,g=V-v,x0=(1-f)*(1-g),x1=f*(1-g),x2=(1-f)*g,x3=f*g,al=src[b+3]*x0+src[b+7]*x1+src[b2+3]*x2+src[b2+7]*x3;if(al<.5)continue;dst[j+3]=al;for(let ch=0;ch<3;ch++)dst[j+ch]=255/al*(src[b+ch]*x0+src[b+ch+4]*x1+src[b2+ch]*x2+src[b2+ch+4]*x3);}
     }
   }
   z.ctx.putImageData(z.image,0,0);z.key=key;return cv;
 }
 const kit=K=>(o,x,foot,h,p={})=>{
   if(!o||!o.im||!K.A.kenshi?.ken)return null;const {g}=K,z=bake(o,K.A.kenshi),q=ctl(p),scale=h/B[3],M=g.getTransform(),l=pos(206,624,wt(206,624),q),r=pos(818,624,wt(818,624),q);
   g.save();g.globalAlpha*=cl(p.a===undefined?1:p.a,0,1);g.translate(x,foot);g.rotate(cl(p.rot||0,-.42,.42));g.scale(scale,scale);g.translate(-512.5,-982);
   const V=M.inverse().multiply(g.getTransform()),at=a=>[V.a*a[0]+V.c*a[1]+V.e,V.b*a[0]+V.d*a[1]+V.f],len=cl(p.len===undefined?.78:p.len,.45,1);
   for(const [i,point,rot] of [[0,l,p.bladeL??-.77],[1,r,p.bladeR??.77]]){g.save();g.translate(...point);g.rotate(rot);g.drawImage(K.A.kenshi.ken[i],-132*len,-895*len,264*len,1050*len);g.restore();}
   if(Object.values(q).some(Boolean)){const S=g.getTransform(),k=cl(Math.ceil(Math.hypot(S.a,S.b)*16)/16,.22,.9);g.drawImage(paint(z,q,k),-58,-58,z.cv.width/k,z.cv.height/k);}else g.drawImage(z.src,0,0,W,W);
   g.restore();return {L:at(l),R:at(r),head:at(pos(512,300,wt(512,300),q))};
 };kit.warm=(o,ken)=>{if(o&&ken?.ken)bake(o,ken)};return kit;
})();

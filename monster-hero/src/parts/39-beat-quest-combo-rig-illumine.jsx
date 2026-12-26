// イルミネの体（正本792×916）。首・肩・袖・腰を共有する一枚の細かい変形格子にする。
// 立ち絵には剣も握った指も見えていない。手はドレスの内側。武器・顔を作り足さない。
// stage.make: Q => ({ ...beatQuestIllumineArt(Q, 組での添字), … }), stage.tex: ['illumine-im']
// draw: beatQuestIllumineKit(K)(x, 足もと, 高さ,{rot,tilt,earL,earR,sleeveL,sleeveR,spread,skirt,ribbonL,ribbonR,stride,lean,mark})
const beatQuestIllumineArt = (Q, at) => ({ 'illumine-im': () => {
  const member=Q.team[at], art=member&&member.art;if(!art||!art.im)return null;
  const W=792,H=916,iw=art.im.naturalWidth||art.im.width,ih=art.im.naturalHeight||art.im.height;
  let reg=[0,0,W,H];
  if(iw!==W||ih!==H){
    const probe=Q.make(iw,ih,g=>g.drawImage(art.im,0,0)),p=probe.getContext('2d').getImageData(0,0,iw,ih).data;
    let l=iw,r=0,t=ih,b=0;
    for(let y=0;y<ih;y++)for(let x=0;x<iw;x++)if(p[(y*iw+x)*4+3]>40){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);}
    if(r<=l||b<=t)return null;
    const kx=W/(r-l),ky=915/(b-t);reg=[-l*kx,1-t*ky,iw*kx,ih*ky];probe.width=probe.height=1;
  }
  const cv=Q.make(W,H,g=>g.drawImage(art.im,...reg)),data=cv.getContext('2d').getImageData(0,0,W,H).data;
  cv.width=cv.height=1;
  // 色はあらかじめアルファを掛けておき、透明の縁を混ぜても知らない色の線が現れないようにする。
  for(let i=0;i<data.length;i+=4){const a=data[i+3]/255;data[i]*=a;data[i+1]*=a;data[i+2]*=a;}
  const mip=[{data,w:W,h:H,inv:1}];
  for(let n=1;n<=3;n++){const p=mip[n-1],w=Math.ceil(p.w/2),h=Math.ceil(p.h/2),v=new Uint8ClampedArray(w*h*4);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let j=0;j<4;j++){
      let sum=0;for(let i=0;i<4;i++){const px=x*2+(i&1),py=y*2+(i>>1);if(px<p.w&&py<p.h)sum+=p.data[(py*p.w+px)*4+j];}
      v[(y*w+x)*4+j]=sum*.25;
    }mip.push({data:v,w,h,inv:1/(1<<n)});
  }
  const nodes=[],cells=[],keys=new Map(),step=20;
  const v=(x,y)=>{const k=y*1000+x;if(keys.has(k))return keys.get(k);const j=nodes.length;keys.set(k,j);nodes.push([x,y]);return j;};
  for(let y=0;y<H;y+=step)for(let x=0;x<W;x+=step){
    const b=Math.min(H,y+step),r=Math.min(W,x+step);let has=false;
    for(let j=Math.max(0,y-2);!has&&j<Math.min(H,b+3);j++)for(let i=Math.max(0,x-2);i<Math.min(W,r+3);i++)if(data[(j*W+i)*4+3]){has=true;break;}
    if(!has)continue;const a=v(x,y),c=v(r,y),d=v(x,b),e=v(r,b);cells.push(a,c,d,c,e,d);
  }
  return {source:art.im,reg,mip,nodes,cells:new Uint16Array(cells),dst:new Float32Array(nodes.length*2)};
}});
const beatQuestIllumineKit = K => {
 const {g,X}=K, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
 const val=(v,max)=>clamp(Number(v)||0,-max,max);
 return (x,foot,height,o={})=>{
   const r=X.tex('illumine-im');if(!r||!(height>0)||o.a===0)return;
   const root=390,base=916,z=height/base,flip=o.flip?-1:1;
   const sx=clamp(o.sx==null?1:o.sx,.82,1.25)*flip,sy=clamp(o.sy==null?1:o.sy,.84,1.25),rot=val(o.rot,.72),mid=height*(o.mid||0);
   // 上半身を反らす・大きく傾ける時にも両目を含む顔の形は変えず、同じ骨を回す。
   const p=[val(o.tilt,.28),val(o.earL,.42),val(o.earR,.42),val(o.sleeveL,.23),val(o.sleeveR,.23),
     val(o.spread,.26),val(o.skirt,.30),val(o.ribbonL,.60),val(o.ribbonR,.60),val(o.stride,.28),val(o.lean,.32),val(o.nod,12)];
   const trans=(xx,yy)=>{
      let x=xx,y=yy;
      const turn=(ax,ay,a,w=1)=>{if(!a||!w)return;const dx=x-ax,dy=y-ay,c=Math.cos(a),s=Math.sin(a);x+=w*(ax+dx*c-dy*s-x);y+=w*(ay+dx*s+dy*c-y);};
      const left=xx<390,s=left?1:-1,side=Math.abs(xx-root);
      // 頭と両耳。その下の首の細いところで変形の量をゆるやかにつなぐ。
      if(yy<145)turn(left?327:447,127,s*p[left?1:2],(1-ss(95,143,yy))*ss(17,65,side));
      if(yy<505){const w=(1-ss(305,505,yy))*(1-.76*ss(160,355,side));turn(390,307,p[0],w);y+=p[11]*w;}
      if(yy<550){const w=(1-ss(328,550,yy))*(1-.8*ss(140,345,side));turn(390,425,p[10],w);}
      // 肩の皮膚と袖を切り離さず、袖口・ドレスの側面へ動きを受け渡す。
      if(yy>315&&yy<680){
        const armW=ss(325,445,yy)*(1-ss(535,680,yy))*ss(20,135,side)*(1-ss(200,360,side));
        turn(left?353:427,342,s*p[left?3:4],armW);
      }
      // ドレスを開く・ひるがえす。腰の中央は安定させ、すそと端に動きの大きさを置く。
      if(yy>405&&yy<875){
        const skirtW=ss(413,569,yy)*(1-ss(710,875,yy)),outer=ss(36,274,side);
        x+=(xx-root)*p[5]*skirtW*outer;
        x+=p[6]*155*skirtW*(.50+.50*outer);
        y+=Math.sin((xx-root)/205)*p[6]*82*skirtW;
      }
      // 二本の光のひも。根元の場所を変えず、外でほどける所だけ揺れが大きくなる。
      if(yy>=360){
        const edge=ss(208,365,side)*ss(418,596,yy)*(1-ss(867,916,yy)*.15);
        const v=p[left?7:8];x+=edge*v*74*Math.sin(yy/85+1.2);y+=edge*v*54*Math.cos(yy/117+(.7*s));
      }
      // すそより下の長い脚。見えている一続きの画素を使う。足先を切って新しい靴を描かない。
      if(yy>595){
        const w=ss(595,704,yy)*(1-ss(864,916,yy)),middle=1-ss(40,172,side);
        x+=-Math.tanh((xx-root)/48)*p[9]*94*w*middle;
        y+=Math.abs(p[9])*18*w*middle;
      }
      return [x,y];
   };
   // 強い動き同士を重ねた場合は格子が裏返る手前で抑える。顔や胴を別の絵へ切り替えない。
   // その補正を手や光を置く位置にも反映させる。
   let gain=1;
   if(p.some(Boolean)){
     const n=r.nodes,d=r.dst,cs=r.cells,requested=p.slice();
     for(let attempt=0;attempt<6;attempt++){
       for(let i=0;i<n.length;i++){const q=trans(...n[i]);d[i*2]=q[0];d[i*2+1]=q[1];}
       let ratio=1;
       for(let i=0;i<cs.length;i+=3){const a=cs[i],b=cs[i+1],c=cs[i+2],det=(d[b*2]-d[a*2])*(d[c*2+1]-d[a*2+1])-(d[b*2+1]-d[a*2+1])*(d[c*2]-d[a*2]),ref=(n[b][0]-n[a][0])*(n[c][1]-n[a][1])-(n[b][1]-n[a][1])*(n[c][0]-n[a][0]);ratio=Math.min(ratio,det/ref);}
       if(ratio>.12)break;gain*=Math.max(.25,Math.min(.85,.80/(1-ratio)));for(let i=0;i<p.length;i++)p[i]=requested[i]*gain;
     }
   }
   if(typeof o.mark==='function'){
     const c=Math.cos(rot),s=Math.sin(rot),pt=(xx,yy)=>{const q=trans(xx,yy),dx=(q[0]-root)*z*sx,dy=(q[1]-base)*z*sy+mid;return [x+dx*c-dy*s,foot-mid+dx*s+dy*c];};
     // 手や剣は元絵に描かれていないため、袖の先の位置のみを返す。
     o.mark({face:pt(390,259),eyeL:pt(345,254),eyeR:pt(431,254),chest:pt(390,369),earL:pt(323,120),earR:pt(449,120),neck:pt(389,317),shoulderL:pt(350,347),shoulderR:pt(430,347),ribbonRootL:pt(171,415),ribbonRootR:pt(620,415),skirtL:pt(278,600),skirtR:pt(508,599),kneeL:pt(348,729),kneeR:pt(425,731),sleeveL:pt(178,539),sleeveR:pt(609,539),waist:pt(390,431),foot:pt(376,907),ribbonL:pt(89,850),ribbonR:pt(674,835)});
   }
   g.save();g.translate(x,foot-mid);g.rotate(rot);g.translate(0,mid);g.scale(z*sx,z*sy);g.translate(-root,-base);
   g.globalAlpha*=clamp(o.a==null?1:o.a,0,1);
   if(!p.some(Boolean)){g.drawImage(r.source,...r.reg);g.restore();return;}
   // 1枚の変形面を合成する。共有頂点でつなぐため、画像を何枚も透かして重ねる時の境目は出ない。
   const m=g.getTransform(),scale=clamp(Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d)),.12,.94);
   const key=[Math.round(scale*1000),...p.map(v=>Math.round(v*2500))].join(',');
   let F=r.last;
   if(!F||F.key!==key){
     const src=r.mip[clamp(Math.floor(Math.log2(1/scale)),0,3)],n=r.nodes,d=r.dst,cs=r.cells;
     let lx=Infinity,ly=Infinity,hx=-Infinity,hy=-Infinity;
     for(let i=0;i<n.length;i++){const q=trans(...n[i]);d[i*2]=q[0];d[i*2+1]=q[1];lx=Math.min(lx,q[0]);ly=Math.min(ly,q[1]);hx=Math.max(hx,q[0]);hy=Math.max(hy,q[1]);}
     const x0=Math.floor(lx)-2,y0=Math.floor(ly)-2,w=Math.ceil((hx-x0+2)*scale),h=Math.ceil((hy-y0+2)*scale);
     const cv=r.out||(r.out=document.createElement('canvas'));if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
     const c=cv.getContext('2d'),im=r.buffer&&r.buffer.width===w&&r.buffer.height===h?r.buffer:(r.buffer=c.createImageData(w,h)),dst=im.data;dst.fill(0);
     const seen=r.flags&&r.flags.length===w*h?r.flags:(r.flags=new Uint8Array(w*h));seen.fill(0);
     let folds=0;
     for(let i=0;i<cs.length;i+=3){
       const i0=cs[i],i1=cs[i+1],i2=cs[i+2],ax=(d[i0*2]-x0)*scale,ay=(d[i0*2+1]-y0)*scale,bx=(d[i1*2]-x0)*scale,by=(d[i1*2+1]-y0)*scale,cx=(d[i2*2]-x0)*scale,cy=(d[i2*2+1]-y0)*scale;
       const ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,det=ex*fy-ey*fx;if(det<.0001){folds++;continue;}
       const u0=n[i0][0],v0=n[i0][1],u1=n[i1][0]-u0,v1=n[i1][1]-v0,u2=n[i2][0]-u0,v2=n[i2][1]-v0;
       const ux=(fy*u1-ey*u2)/det,uy=(-fx*u1+ex*u2)/det,vx=(fy*v1-ey*v2)/det,vy=(-fx*v1+ex*v2)/det;
       const X0=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5001)),X1=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.4999)),Y0=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5001)),Y1=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.4999));
       for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){
         const j=y*w+x;if(seen[j])continue;const dx=x+.5-ax,dy=y+.5-ay,a=dx*fy-dy*fx,b=ex*dy-ey*dx;if(a<-.0001||b<-.0001||a+b>det+.0001)continue;seen[j]=1;
         const u=clamp((u0+ux*dx+uy*dy)*src.inv-.5,0,src.w-1.001),v=clamp((v0+vx*dx+vy*dy)*src.inv-.5,0,src.h-1.001);
         const ix=u|0,iy=v|0,f=u-ix,e=v-iy,k=(iy*src.w+ix)*4,l=k+src.w*4,A=(1-f)*(1-e),B=f*(1-e),C=(1-f)*e,D=f*e,data=src.data;
         const a8=data[k+3]*A+data[k+7]*B+data[l+3]*C+data[l+7]*D;
         if(a8<.5)continue;const off=j*4;for(let m=0;m<3;m++)dst[off+m]=(data[k+m]*A+data[k+4+m]*B+data[l+m]*C+data[l+4+m]*D)*255/a8;dst[off+3]=a8;
       }
     }
     // 万一、不適切な値の組合せで格子が逆向きになる場合は、切れた姿でなく正本の絵を使う。
     c.putImageData(im,0,0);F=r.last={key,cv,x0,y0,w:w/scale,h:h/scale,folds,gain};
   }
   if(F.folds)g.drawImage(r.source,...r.reg);
   else g.drawImage(F.cv,F.x0,F.y0,F.w,F.h);
   g.restore();
 };
};
// d20等の影だけの場面用。影を単色化しても目の元の色を別に採れる。剣や顔は描き足さない。
const beatQuestIllumineShade = o => {
  if(!o||!o.im)return null;const w=396,h=458,make=fn=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));return c;};
  const put=g=>g.drawImage(o.im,...o.r,0,0,w,h);
  const eyes=make(g=>{g.beginPath();g.ellipse(173,127,13.5,13,-.28,0,Math.PI*2);g.ellipse(216,127,13.5,13,.28,0,Math.PI*2);g.clip();put(g);});
  const sil=make(g=>{put(g);g.globalCompositeOperation='source-in';g.fillStyle='#12061c';g.fillRect(0,0,w,h);});
  return {eyes,sil:{im:sil,r:[0,0,w,h]}};
};

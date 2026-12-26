// アークの体（現在の通常姿 ark.png、1024×1024）。顔・胸の紋章・冠・光輪・左右の翼を正本のまま使う。
// stage.make: Q=>({...beatQuestArkArt(Q,参加者の添字), …}), stage.tex: ['ark-im']
// draw: beatQuestArkKit(K)(x, 足元, 高さ,{wingL,wingR,armL,armR,footL,footR,earL,earR,tilt,tail,lean,crown,halo,spread,rot,mark})
// 元絵に無い剣・人の手・変身姿を足さない。左右の丸い手は、光を置くための座標だけも返す。
const beatQuestArkArt = (Q, at) => ({ 'ark-im': () => {
  const member=Q.team[at], art=member&&member.art;if(!art||!art.im)return null;
  const ox=51,oy=208,W=923,H=609,iw=art.im.naturalWidth||art.im.width,ih=art.im.naturalHeight||art.im.height;
  let reg=[-ox,-oy,1024,1024];
  if(iw!==1024||ih!==1024){
    const probe=Q.make(iw,ih,g=>g.drawImage(art.im,0,0)),p=probe.getContext('2d').getImageData(0,0,iw,ih).data;
    let l=iw,r=0,t=ih,b=0;
    for(let y=0;y<ih;y++)for(let x=0;x<iw;x++)if(p[(y*iw+x)*4+3]>40){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);}
    if(r<=l||b<=t)return null;
    const kx=914/(r-l),ky=601/(b-t);reg=[55-ox-l*kx,212-oy-t*ky,iw*kx,ih*ky];probe.width=probe.height=1;
  }
  const cv=Q.make(W,H,g=>g.drawImage(art.im,...reg)),data=cv.getContext('2d').getImageData(0,0,W,H).data;
  // 冠と輪の元のすき間は1画素だけ。動く場合も冠が輪へつながってしまわないよう、冠だけ元の画素を別に保つ。
  const crown=Q.make(124,71,g=>g.drawImage(cv,452-ox,208-oy,124,71,0,0,124,71));
  data.fill(0,0,(279-oy)*W*4);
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
  return {source:art.im,reg,ox,oy,crown,mip,nodes,cells:new Uint16Array(cells),dst:new Float32Array(nodes.length*2)};
}});
const beatQuestArkKit = K => {
 const {g,X}=K, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
 const val=(v,max)=>clamp(Number(v)||0,-max,max);
 return (x,foot,height,o={})=>{
   const r=X.tex('ark-im');if(!r||!(height>0)||o.a===0)return;
   const root=514,base=813,z=height/601,flip=o.flip?-1:1;
   const sx=clamp(o.sx==null?1:o.sx,.82,1.25)*flip,sy=clamp(o.sy==null?1:o.sy,.84,1.25),rot=val(o.rot,.62),mid=height*(o.mid||0);
   const p=[val(o.tilt,.19),val(o.earL,.36),val(o.earR,.36),val(o.armL,.46),val(o.armR,.46),
     val(o.wingL==null?o.wing:o.wingL,.82),val(o.wingR==null?o.wing:o.wingR,.82),val(o.footL,.34),val(o.footR,.34),
     val(o.tail,.35),val(o.lean,.28),clamp(Number(o.crown)||0,-18,0),val(o.halo,7),val(o.spread,.21)];
   const trans=(u,v)=>{
      const xx=u+r.ox,yy=v+r.oy,root=514,left=xx<root,k=left?-1:1,sd=Math.abs(xx-root);
      let x=xx,y=yy;
      const turn=(ax,ay,a,w=1)=>{if(!a||!w)return;const dx=x-ax,dy=y-ay,c=Math.cos(a),s=Math.sin(a);x+=w*(ax+dx*c-dy*s-x);y+=w*(ay+dx*s+dy*c-y);};
      // 顔（両目・鼻・口）は同じ骨のまま。首側でのみ回転量をなだらかに変える。
      if(yy<642){
        const w=(1-ss(510,642,yy))*(1-.48*ss(216,390,sd));
        turn(root,534,p[0],w);
        x+=p[10]*104*(1-ss(505,703,yy))*(1-.34*ss(222,420,sd));
      }
      // 耳は外側の根を残し、先だけを傾ける。顔の形は変えない。
      if(yy<447&&yy>284){const w=(1-ss(367,447,yy))*ss(64,133,sd)*ss(284,306,yy);turn(left?385:643,411,-k*p[left?1:2],w);}
      // 冠・光輪は現行の待機絵と同様に上下する。元の輪郭そのものを使う。
      if(yy<355)y+=p[12]*ss(269,295,yy)*(1-ss(315,355,yy));
      // 翼の根を胴の裏に固定。肩や顔より外で、羽先が上下・内外へ大きく動く。
      if(yy>205&&yy<900){
        const v=p[left?5:6],w=ss(218,350,sd)*ss(205,350,yy)*(1-ss(840,900,yy));
        const ax=root+k*170,ay=531,angle=-k*v*.78,c=Math.cos(angle),ssin=Math.sin(angle),dx=x-ax,dy=y-ay;
        const lift=((ay+dx*ssin+dy*c)-y)*w,slide=(ax+dx*c-dy*ssin-x)*w+k*p[13]*Math.max(0,sd-140)*w;
        // 青い尾の丸みは羽の回転で細長くしない。尾の見えている弧だけ平行移動へつなぐ。
        const edge=472+.9*(xx-720),tailW=left?0:ss(706,758,xx)*(1-ss(873,919,xx))*(1-ss(edge-8,edge+126,yy));
        y+=lift*(1-tailW)-v*82*tailW;
        x+=slide*(1-tailW)+p[13]*70*tailW;
      }
      // 青い腕は元の画素のまま。肩から手までをなめらかにつなぐ。
      if(yy>525&&yy<830){
        const w=ss(525,614,yy)*(1-ss(724,830,yy))*ss(138,194,sd)*(1-ss(241,345,sd));
        x+=k*p[left?3:4]*56*w;y-=p[left?3:4]*79*w;
      }
      // 片方に見えている青い尾の先をしならせる。翼の根や胴はそのまま。
      if(xx>685&&yy<680&&yy>290){
        const w=ss(700,840,xx)*(1-ss(510,680,yy))*ss(290,400,yy);
        x+=p[9]*48*w;y-=p[9]*66*w;
      }
      // 足は短いまま。股に向かう上側は胴と一体にする。
      if(yy>765){const w=ss(765,802,yy)*(1-ss(102,165,sd));
        turn(left?453:576,749,-k*p[left?7:8],w);}
      return [x-r.ox,y-r.oy];
   };
   // 強い動き同士を重ねた場合は格子が裏返る手前で抑える。顔や胴を別の絵へ切り替えない。
   // その補正を手や光を置く位置にも反映させる。
   let gain=1,limiter=null;
   if(p.some(Boolean)){
     const n=r.nodes,d=r.dst,cs=r.cells,requested=p.slice();
     for(let attempt=0;attempt<6;attempt++){
       for(let i=0;i<n.length;i++){const q=trans(...n[i]);d[i*2]=q[0];d[i*2+1]=q[1];}
       let ratio=1;
       for(let i=0;i<cs.length;i+=3){const a=cs[i],b=cs[i+1],c=cs[i+2],det=(d[b*2]-d[a*2])*(d[c*2+1]-d[a*2+1])-(d[b*2+1]-d[a*2+1])*(d[c*2]-d[a*2]),ref=(n[b][0]-n[a][0])*(n[c][1]-n[a][1])-(n[b][1]-n[a][1])*(n[c][0]-n[a][0]);if(det/ref<ratio){ratio=det/ref;if(attempt===0)limiter=[n[a][0]+r.ox,n[a][1]+r.oy,ratio];}}
       if(ratio>.12)break;gain*=Math.max(.25,Math.min(.85,.80/(1-ratio)));for(let i=0;i<p.length;i++)p[i]=requested[i]*gain;
     }
   }
   if(typeof o.mark==='function'){
     const c=Math.cos(rot),s=Math.sin(rot),pt=(xx,yy)=>{const q=trans(xx-r.ox,yy-r.oy),dx=(q[0]+r.ox-root)*z*sx,dy=(q[1]+r.oy-base)*z*sy+mid;return [x+dx*c-dy*s,foot-mid+dx*s+dy*c];};
     o.mark({face:pt(514,465),chest:pt(514,674),mouth:pt(514,488),crown:pt(514,246+(p.some(Boolean)?Math.min(-4,p[11]+Math.min(0,p[12])):0)),halo:pt(514,308),
       earL:pt(389,391),earR:pt(638,391),neck:pt(514,542),shoulderL:pt(403,574),shoulderR:pt(625,574),
       handL:pt(318,684),handR:pt(710,684),wingRootL:pt(351,533),wingRootR:pt(676,533),wingL:pt(95,650),wingR:pt(928,650),
       waist:pt(514,751),footL:pt(450,790),footR:pt(578,790),tail:pt(842,491),tailRoot:pt(734,433)});
   }
   g.save();g.translate(x,foot-mid);g.rotate(rot);g.translate(0,mid);g.scale(z*sx,z*sy);g.translate(-root,-base);g.translate(r.ox,r.oy);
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
     c.putImageData(im,0,0);F=r.last={key,cv,x0,y0,w:w/scale,h:h/scale,folds,gain,limiter};
   }
   if(F.folds)g.drawImage(r.source,...r.reg);
   else {
     g.drawImage(F.cv,F.x0,F.y0,F.w,F.h);
     const q=trans(514-r.ox,246-r.oy);
     g.save();g.translate(q[0],q[1]+Math.min(-4,p[11]+Math.min(0,p[12])));g.rotate(p[0]);g.drawImage(r.crown,-62,-38);g.restore();
   }
   g.restore();
 };
};

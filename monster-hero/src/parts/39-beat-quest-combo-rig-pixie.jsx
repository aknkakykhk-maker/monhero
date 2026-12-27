// ── 合体技の体: ピクシー ── もとは枝 pokke/bq-combo-20261226 の同じ名前のファイル。切り口のふちをならす所を足した
// 正本の左右の腕を別々に分け、髪と顔は同じ骨に載せる。
// 使用例 stage.make: Q => ({ ...beatQuestPixieArt(Q, 0), … }), stage.tex: ['pixie-im']
// draw: beatQuestPixieKit(K)(x,足元,高さ,{L:[肩,肘],R:[肩,肘],ll:[股,膝],lr:[股,膝],wing,tail,tilt})
// L は画面の左。肩は正で外、肘は負で内。腕を上げる目安 .80、ひるみは左右の肩 .48/.65。
// 色差分が必要なら stage.lit に頼らず、この絵の上に場面の光を置く。顔には描き足さない。
const beatQuestPixieArt = (Q, at) => ({ 'pixie-im': () => {
  const o = Q.team[at] && Q.team[at].art;
  if (!o || !o.im || !o.r) return null;
  // 正本の不透明範囲を基準にする。ゲーム用の余白違いも同じ座標へ戻す。
  const box = [315,158,572,956], W = 580, H = 964, ox = 311, oy = 154;
  const iw=o.im.naturalWidth||o.im.width, ih=o.im.naturalHeight||o.im.height;
  let register=[-ox,-oy,1174,1174];
  if(iw!==1174||ih!==1174){
    // 戦闘の縮小絵は外側の余白が違う。ゲームの96pxでの粗い判定ではなく元解像度で再計測する。
    const scan=Q.make(iw,ih,g=>g.drawImage(o.im,0,0)),q=scan.getContext('2d').getImageData(0,0,iw,ih).data;
    let l=iw,t=ih,r=0,b=0;for(let y=0;y<ih;y++)for(let x=0;x<iw;x++)if(q[(y*iw+x)*4+3]>40){l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1);}
    if(r<=l||b<=t)return null;
    const kx=568/(r-l),ky=952/(b-t);register=[317-ox-l*kx,160-oy-t*ky,iw*kx,ih*ky];
    scan.width=scan.height=1;
  }
  const cv = Q.make(W,H,g => g.drawImage(o.im,...register));
  const base = cv.getContext('2d').getImageData(0,0,W,H);
  const original = base.data;
  // 左腕の実輪郭、肩口→指先。右腕は独立した画素を採り、左右で絵を使い回さない。
  const rows = [[386,560,560],[391,550,562],[399,533,557],[410,525,547],[420,521,539],
    [434,516,538],[450,509,535],[467,500,534],[480,497,532],[498,488,528],[513,480,524],
    [521,472,521],[530,465,518],[540,458,514],[550,450,509],[565,440,502],[581,429,496],
    [600,411,487],[612,403,479],[628,396,476],[648,393,470],[668,393,462],[681,399,452],[686,410,447]];
  const parts=[new Uint8ClampedArray(original),...Array.from({length:4},()=>new Uint8ClampedArray(W*H*4))];
  const interp=(a,b,t)=>a+(b-a)*t;
  for (let y=386, ri=0;y<=685;y++) {
    while (ri+1<rows.length-1 && y>=rows[ri+1][0]) ri++;
    const q=rows[ri], n=rows[ri+1], u=(y-q[0])/(n[0]-q[0]);
    for(let side=0;side<2;side++){
      const left=interp(q[1],n[1],u), right=interp(q[2],n[2],u);
      // 背中の翼を横切る範囲だけ元絵の袖と翼の色の違いに沿って縁を探す。
      const s=side? -1:1, axis=1165, real=(x)=>side?axis-x:x;
      const color=(x)=>((y-oy)*W+real(x)-ox)*4;
      let outer=Math.round(left), inner=Math.round(right);
      if(y<461){outer-=4;if(y>=391 && y<=460){
        let best=0, score=0;
        for(let j=inner-3;j<=inner+4;j++){const k=color(j), prev=color(j-1); const a=original[prev+1]-original[k+1];if(a>score){score=a;best=j;}}
        if(score>18)inner=best-1;
      }}
      if(y>=536){outer-=6;inner+=2;}if(y>=583){outer-=8;inner+=4;}
      if(y>=466 && y<=526){
        // 淡い上腕か赤い袖への最初の移行。自然な黒いふち1pxは腕へ含める。
        let best=-1, bestDist=99;
        for(let j=outer-3;j<=outer+4;j++){
          const i=color(j); const r=original[i],g=original[i+1],b=original[i+2];
          if(original[i+3]>110 && ((g>155 && r>205 && b>152) || (y>506 && r>183 && r-g>65 && r-b>35)) && Math.abs(j-outer)<bestDist){best=j;bestDist=Math.abs(j-outer);}
        }
        if(best>=0)outer=best-1;
      }
      for(let j=outer;j<=inner;j++){
        const x=real(j), idx=((y-oy)*W+x-ox)*4;
        parts[side+1].set(original.subarray(idx,idx+4),idx);
        parts[0].fill(0,idx,idx+4);
        // 肩は胴と同じ肌が続く。元絵から細いのりしろを残し、腕が上がった時も襟につなぐ。
        const tuck=y<423?Math.max(0,5*(1-Math.pow((y-404)/20,2))):0;
        if(j>=inner-tuck)parts[0].set(original.subarray(idx,idx+4),idx);

      }
    }
  }
  // 翼は髪や手首とは別の層。隠れた翼根は、同じ翼の膜と骨を画素のまま根元へ続ける。
  for(let y=329;y<628;y++)for(let x=ox;x<ox+W;x++){
    const side=x>581?1:0, j=side?1165-x:x, wing=parts[3+side];
    const idx=((y-oy)*W+x-ox)*4;
    const bodyEdge=y<475?535:y<510?535-(y-475)*.055:y<524?533-(y-510)*.19:530-(y-524)*.59;
    const edge=y<388?470:y<454?468:y<466?494:
      y<533?bodyEdge:y<542?469-(y-531)*1.4:y<579?454-(y-542)*1.05:404;
    if(j<=edge){wing.set(parts[0].subarray(idx,idx+4),idx);parts[0].fill(0,idx,idx+4);}
    // 外側は元絵のまま。袖の裏に入る時だけ、元の膜の上下の曲がりに沿ってなめらかに延ばす。
    if(j>=463 && j<551 && y>430 && y<540){
      const v=j-463, top=476-v*.14-.0053*v*v,bot=531-v*.44;
      if(y>=top-1&&y<=bot+1){
        const donor=458-Math.min(3,v*.04), sy=Math.max(475,Math.min(533,476+(y-top)/(bot-top)*56));
        const k=((Math.round(sy)-oy)*W+(side?1165-Math.round(donor):Math.round(donor))-ox)*4;
        let amount=Math.min(1,Math.max(0,v/22));
        if(!wing[idx+3])amount=1;
        for(let m=0;m<4;m++)wing[idx+m]=Math.round(wing[idx+m]*(1-amount)+original[k+m]*amount);
      }else if(j>478){wing.fill(0,idx,idx+4);}
    }
    // 胴に沿う眼鏡のつるのような残片を残さず、元の輪郭の色を腰へ連続させる。
    if(y>=464&&y<=527&&j>=515&&j<=bodyEdge+1&&parts[0][idx+3]){
      const qr=parts[0][idx],qg=parts[0][idx+1],qb=parts[0][idx+2];
      if(qb>qg+14 && qr<192)parts[0].fill(0,idx,idx+4);
    }
  }
  // 胸衣の本来の赤い輪郭に沿わせる。上腕側にあった白い肌や小さな破片を胴に残さない。
  for(let y=421;y<=477;y++)for(let side=0;side<2;side++){
    const p=parts[0], off=j=>((y-oy)*W+(side?1165-j:j)-ox)*4;
    let boundary=546;
    for(let j=526;j<=556;j++){
      const k=off(j),rr=original[k],gg=original[k+1],bb=original[k+2];
      if(original[k+3]>130 && rr-gg>69 && rr-bb>46){boundary=j;break;}
    }
    // 裾に切り換わる所は、腹の肌のふちを消さない。
    if(y>=471)boundary=Math.min(boundary,Math.round(535-.12*(y-471)));
    for(let j=467;j<boundary;j++){const k=off(j);p.fill(0,k,k+4);}
  }
  // 袖が引かれた時も肩の内側は襟につながる。元の上腕の内側を数画素だけ襟の下へ続ける。
  for(let y=401;y<427;y++)for(let side=0;side<2;side++){
    const off=j=>((y-oy)*W+(side?1165-j:j)-ox)*4;
    let j=528;
    for(;j<561;j++){const k=off(j);if(original[k+3]>130&&original[k]-original[k+1]>69&&original[k]-original[k+2]>46)break;}
    const pad=5.6*Math.sin(Math.PI*(y-401)/26),donor=off(j-5);
    for(let n=Math.ceil(j-pad);n<j;n++){const k=off(n);parts[0].set(original.subarray(donor,donor+4),k);}
  }
  // 切り分けた所のふちをならす: 元の絵が不透明な所(= 切り口)だけ、まわりの多い少ないで、なめらかな線に直し、元の絵と同じ細いふちの線を足す。はなれた小さなかけらも消える
  const ring=[];for(let v=-4;v<=4;v++)for(let u=-4;u<=4;u++)if(u*u+v*v<=17)ring.push(v*W+u);
  for(const n of [0,1,2]){
    const p=parts[n],y0=386-oy,y1=700-oy,mask=new Uint8Array(W*H),next=[];
    for(let i=0;i<W*H;i++)mask[i]=p[i*4+3]>127?1:0;
    for(let y=y0;y<y1;y++)for(let x=5;x<W-5;x++){
      const i=y*W+x;if(original[i*4+3]<250)continue;
      let c=0,edge=0;for(const d of ring){if(mask[i+d])c++;else if(original[(i+d)*4+3]>=250)edge++;}
      if(!edge||!c)continue;
      next.push([i,c/ring.length]);
    }
    for(const [i,c] of next){
      const al=Math.max(0,Math.min(1,(c-.5)*4.5+.5)),line=Math.max(0,Math.min(1,(.8-c)*5))*(n?.55:.5),k=i*4;
      const src=original[k+3]?original:p;
      p[k]=src[k]*(1-line)+150*line;p[k+1]=src[k+1]*(1-line)+78*line;p[k+2]=src[k+2]*(1-line)+96*line;p[k+3]=Math.round(255*al);
    }
  }
  // 本体から離れた、120画素より小さいかけらを消す
  const seen=new Uint8Array(W*H),stack=new Int32Array(W*H);
  for(const p of parts){
    seen.fill(0);
    for(let i=0;i<W*H;i++){
      if(seen[i]||p[i*4+3]<12)continue;
      let n=1,at=0;stack[0]=i;seen[i]=1;
      while(at<n){const k=stack[at++],x=k%W;for(const m of [x?k-1:-1,x<W-1?k+1:-1,k-W,k+W])if(m>=0&&m<W*H&&!seen[m]&&p[m*4+3]>=12){seen[m]=1;stack[n++]=m;}}
      if(n<120)for(let j=0;j<n;j++)p.fill(0,stack[j]*4,stack[j]*4+4);
    }
  }
  // アルファを掛けた色を保持。透明画素と混ぜても白・黒の縁が生じない。
  for(const p of parts)for(let i=0;i<p.length;i+=4){const f=p[i+3]/255;p[i]*=f;p[i+1]*=f;p[i+2]*=f;}
  // 三角格子は同じ頂点を共有し、曲線の曲がりを補間。実際に絵のあるセルだけを保持する。
  const clamps=(v,l,h)=>Math.max(l,Math.min(h,v));
  const mesh=(part,index)=>{
    const nodes=[], cells=[], lookup=new Map(), step=18;
    const node=(x,y)=>{const k=x+','+y;if(lookup.has(k))return lookup.get(k);const id=nodes.length;lookup.set(k,id);nodes.push([x,y]);return id;};
    for(let yy=0;yy<H;yy+=step)for(let xx=0;xx<W;xx+=step){
      const h=Math.min(step,H-yy),w=Math.min(step,W-xx);let on=false;
      for(let y=Math.max(0,yy-1);!on&&y<Math.min(H,yy+h+2);y++)for(let x=Math.max(0,xx-1);x<Math.min(W,xx+w+2);x++)if(part[(y*W+x)*4+3]>0){on=true;break;}
      if(!on)continue;
      const x=ox+xx,y=oy+yy,i=node(x,y),j=node(x+w,y),l=node(x,y+h),k=node(x+w,y+h);
      cells.push(i,j,l, j,k,l);
    }
    // 各部品の透明な余白は保持しない。腕・翼ごとに全身大のバッファを持たずに済む。
    let a=W,b=H,e=0,f=0;for(const v of nodes){a=Math.min(a,v[0]-ox);e=Math.max(e,v[0]-ox);b=Math.min(b,v[1]-oy);f=Math.max(f,v[1]-oy);}
    a=Math.max(0,a-1);b=Math.max(0,b-1);e=Math.min(W,e+1);f=Math.min(H,f+1);
    const w=e-a,h=f-b,cut=new Uint8ClampedArray(w*h*4);
    for(let j=0;j<h;j++)cut.set(part.subarray(((b+j)*W+a)*4,((b+j)*W+e)*4),j*w*4);
    // 小さい顔や細い翼をサブピクセル移動しても、毛先・顔の線がちらつかないよう縮小面を先に作る。
    const mip=[{data:cut,w,h,inv:1}];
    for(let z=1;z<=3;z++){const prev=mip[z-1],ww=Math.ceil(prev.w/2),hh=Math.ceil(prev.h/2),data=new Uint8ClampedArray(ww*hh*4);
      for(let yy=0;yy<hh;yy++)for(let xx=0;xx<ww;xx++){
        const i=(yy*ww+xx)*4;for(let v=0;v<2;v++)for(let u=0;u<2;u++){if(2*yy+v>=prev.h||2*xx+u>=prev.w)continue;
        const k=((2*yy+v)*prev.w+2*xx+u)*4;for(let m=0;m<4;m++)data[i+m]+=prev.data[k+m]*.25;}}
      mip.push({data,w:ww,h:hh,inv:1/(1<<z)});}
    return {part:cut,mip,index,a,b,w,h,nodes,cells:new Uint16Array(cells),dst:new Float32Array(nodes.length*2)};
  };
  return {source:o.im,register,W,H,ox,oy,box,layers:[3,4,0,1,2].map(i=>mesh(parts[i],i)),clamps};
} });

const beatQuestPixieKit = K => {
  const {g,X}=K;
  return (x,foot,height,o={})=>{
    const r=X.tex('pixie-im'); if(!r || !(height>0) || o.a===0)return;
    const clamp=r.clamps, angle=(v,m)=>clamp(Number(v)||0,-m,m), ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
    const L=o.L||[],R=o.R||[],ll=o.ll||[],lr=o.lr||[];
    const p=[angle(L[0],1.0),angle(L[1],.85),angle(R[0],1.0),angle(R[1],.85),angle(ll[0],.19),angle(ll[1],.23),
      angle(lr[0],.19),angle(lr[1],.23),angle(o.wing,.34),angle(o.wingR==null?o.wing:o.wingR,.34),
      angle(o.tail,.29),angle(o.tilt,.14),angle(o.nod,6),angle(o.flap,.65)];
    const root=581.5,bottom=1114,unit=height/956;
    const sx=clamp(o.sx==null?1:o.sx,.78,1.35)*(o.flip?-1:1), sy=clamp(o.sy==null?1:o.sy,.78,1.35);
    g.save();g.translate(x,foot-height*(o.mid||0));g.rotate(o.rot||0);g.translate(0,height*(o.mid||0));g.scale(unit*sx,unit*sy);
    g.translate(-root,-bottom);g.globalAlpha*=clamp(o.a==null?1:o.a,0,1);

    // 顔・輪郭は頭骨の剛体まま。首・翼根・腰・膝はなめらかな重みでつなぐ。
    const trans=(xx,yy,part)=>{
      let x=xx,y=yy;
      const rot=(cx,cy,rad)=>{if(!rad)return;const a=x-cx,b=y-cy,c=Math.cos(rad),s=Math.sin(rad);x=cx+a*c-b*s;y=cy+a*s+b*c;};
      if(part>=3){
        const left=part===3,s=left?1:-1,local=left?xx:1165-xx;
        const w=1-ss(466,535,local);
        rot(left?530:635,480,s*p[left?8:9]*w);
        x+=s*50*p[13]*w*(1-ss(311,465,local));
      }else if(part){
        const left=part===1,s=left?1:-1; const mirror=v=>left?v:1165-v;
        const ar=left?0:2, ew=ss(486,533,yy),aw=ss(393,443,yy);
        rot(mirror(495),509,s*p[ar+1]*ew);rot(mirror(539),407,s*p[ar]*aw);
      }else{
        if(yy<=407){
          const head=1-ss(367,399,yy);
          rot(582,378,p[11]*head);y+=p[12]*head;
        }
        if(yy>566){
          const left=xx<root,s=left?1:-1,ind=left?4:6;
          const tailWeight=yy<926?ss(666,735,xx)*ss(746,795,yy):0;
          rot(671,788,p[10]*tailWeight);
          const hips=ss(598,682,yy),knee=ss(790,848,yy);
          const foot=left?523:639, thigh=left?536:626;
          rot(foot,815,s*p[ind+1]*knee);rot(thigh,610,s*p[ind]*hips);
        }
      }return [x,y];
    };
    // 必要な場面だけ手の先などを舞台座標で受け取る。カメラの拡大・揺れは位置に二重適用しない。
    if(typeof o.mark==='function'){
      const ang=o.rot||0,c=Math.cos(ang),s=Math.sin(ang),mid=height*(o.mid||0);
      const point=(xx,yy,i)=>{const v=trans(xx,yy,i),dx=(v[0]-root)*unit*sx,dy=(v[1]-bottom)*unit*sy+mid;return [x+dx*c-dy*s,foot-mid+dx*s+dy*c];};
      o.mark({face:point(582,326,0),mouth:point(582,349,0),handL:point(430,657,1),handR:point(737,657,2),chest:point(582,430,0),tail:point(880,884,0)});
    }
    if(!p.some(Boolean)){g.drawImage(r.source,r.ox+r.register[0],r.oy+r.register[1],r.register[2],r.register[3]);g.restore();return;}
    const dpr=g.getTransform(), scale=Math.min(.84,Math.max(.12,Math.hypot(dpr.a,dpr.b),Math.hypot(dpr.c,dpr.d)));
    const key=[Math.round(scale*1000),...p.map(v=>Math.round(v*4000))].join(',');
    let frame=r.last;
    if(!frame || frame.key!==key){
      let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
      for(const l of r.layers){for(let i=0;i<l.nodes.length;i++){
        const v=l.nodes[i],u=trans(v[0],v[1],l.index);l.dst[2*i]=u[0];l.dst[2*i+1]=u[1];
        minX=Math.min(minX,u[0]);maxX=Math.max(maxX,u[0]);minY=Math.min(minY,u[1]);maxY=Math.max(maxY,u[1]);
      }}
      const x0=Math.floor(minX)-2,y0=Math.floor(minY)-2;
      const w=Math.ceil((maxX-x0+2)*scale),h=Math.ceil((maxY-y0+2)*scale);
      // 再利用する面に一度だけ合成してからフェード。腕や翼の重なりだけ濃くならない。
      const cv=r.out||(r.out=document.createElement('canvas'));if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
      const c=cv.getContext('2d'), id=(r.buffer && r.buffer.width===w && r.buffer.height===h)?r.buffer:(r.buffer=c.createImageData(w,h));
      const dst=id.data;dst.fill(0);const flags=r.flags&&r.flags.length===w*h?r.flags:(r.flags=new Uint8Array(w*h));flags.fill(0);
      for(const l of r.layers){
        const n=l.nodes,d=l.dst,cs=l.cells,L=l.index+1,level=clamp(Math.floor(Math.log2(1/scale)),0,3),M=l.mip[level],src=M.data;
        for(let i=0;i<cs.length;i+=3){
          const i0=cs[i],i1=cs[i+1],i2=cs[i+2];
          const ax=(d[2*i0]-x0)*scale,ay=(d[2*i0+1]-y0)*scale,bx=(d[2*i1]-x0)*scale,by=(d[2*i1+1]-y0)*scale,cx=(d[2*i2]-x0)*scale,cy=(d[2*i2+1]-y0)*scale;
          const ex=bx-ax,ey=by-ay,fx=cx-ax,fy=cy-ay,det=ex*fy-ey*fx;if(det<.0001)continue;
          const u0=n[i0][0]-r.ox-l.a,v0=n[i0][1]-r.oy-l.b,u1=n[i1][0]-n[i0][0],v1=n[i1][1]-n[i0][1],u2=n[i2][0]-n[i0][0],v2=n[i2][1]-n[i0][1];
          const ux=(fy*u1-ey*u2)/det,uy=(-fx*u1+ex*u2)/det,vx=(fy*v1-ey*v2)/det,vy=(-fx*v1+ex*v2)/det;
          const xMin=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.501)),xMax=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)-.499));
          const yMin=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.501)),yMax=Math.min(h-1,Math.floor(Math.max(ay,by,cy)-.499));
          for(let j=yMin;j<=yMax;j++){const dy=j+.5-ay;
            for(let k=xMin;k<=xMax;k++){const dest=j*w+k;if(flags[dest]===L)continue;const dx=k+.5-ax;
              const aa=dx*fy-dy*fx,bb=ex*dy-ey*dx;if(aa<-.0001||bb<-.0001||aa+bb>det+.0001)continue;
              flags[dest]=L;
              const u=clamp((u0+ux*dx+uy*dy)*M.inv-.5,0,M.w-1.001),v=clamp((v0+vx*dx+vy*dy)*M.inv-.5,0,M.h-1.001),a=u|0,b=v|0;
              const f=u-a,e=v-b,t=(M.w*b+a)*4,q=t+M.w*4,A=(1-f)*(1-e),B=f*(1-e),C=(1-f)*e,D=f*e;
              const srcA=src[t+3]*A+src[t+7]*B+src[q+3]*C+src[q+7]*D;if(srcA<.5)continue;
              const idx=dest*4,behind=(1-srcA/255)*dst[idx+3], tot=srcA+behind;
              for(let m=0;m<3;m++){const s=src[t+m]*A+src[t+4+m]*B+src[q+m]*C+src[q+4+m]*D;dst[idx+m]=(s*255+dst[idx+m]*behind)/tot;}
              dst[idx+3]=tot;
            }
          }
        }
      }
      c.putImageData(id,0,0);frame=r.last={key,cv,x0,y0,w:w/scale,h:h/scale};
    }
    // rim: 体の形の影を、体の後ろへ少しずつずらして置く(明るい所で、白い体が背景にとけない)。体の絵には足さない
    if(o.rim){
      const s=r.rim||(r.rim=document.createElement('canvas')),k=frame.key+o.rim[0];
      if(r.rimKey!==k){r.rimKey=k;s.width=frame.cv.width;s.height=frame.cv.height;const c=s.getContext('2d');c.drawImage(frame.cv,0,0);c.globalCompositeOperation='source-in';c.fillStyle=o.rim[0];c.fillRect(0,0,s.width,s.height);}
      const a0=g.globalAlpha,w=o.rim[1]*956;for(const [d,a] of [[2.2,.1],[1.5,.16],[.8,.5]]){g.globalAlpha=a0*a*(o.rim[2]==null?1:o.rim[2]);for(let i=0;i<12;i++)g.drawImage(s,frame.x0+Math.cos(i*Math.PI/6)*w*d,frame.y0+Math.sin(i*Math.PI/6)*w*d,frame.w,frame.h);}g.globalAlpha=a0;
    }
    g.drawImage(frame.cv,frame.x0,frame.y0,frame.w,frame.h);g.restore();
  };
};

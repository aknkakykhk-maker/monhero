// d12「主役はどっち」－正本の二人と太鼓、古金の劇場。二撃だけ。
const beatQuestD12Kuromy = K => (o,x,foot,h,p={})=>{
  const {g,X}=K,r=beatQuestKuromyWarm(X,o);if(!r||!(h>0))return null;
  const clamp=beatQuestKuromyClamp,C=k=>clamp(p[k],-1,1),q=v=>Math.round(v*34)/34,
    P={lean:q(C('lean')),parasol:q(C('parasol')),reach:q(C('reach')),tail:q(C('tail')),ears:q(C('ears')),step:q(C('step')),bounce:q(Math.max(0,C('bounce'))),paw:q(C('paw')),foldUmb:q(Math.max(0,C('foldUmb')))},
    keyPose=Object.values(P).join(':');
  // 共有頂点の面が逆を向くと、顔・傘・前足の輪郭が一瞬折り返す。
  // 使う姿勢を先に実際の全三角面で検査し、0.075以上の面積比がある角度だけ採用する。
  // 反転のない共通部品へ戻せる。全身の移動/カメラの回転はこの制限に含めない。
  const newPose=(gain,extra)=>{
    const O=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,v*gain])),
      base=beatQuestKuromyBones(r.plain?{}:O),ang=.205*O.parasol*extra,cc=Math.cos(ang)-1,ss=Math.sin(ang);
    return (u,v,w,out=[])=>{
      base(u,v,w,out);if(r.plain)return out;
      const [seat,umb,free,tuft,tips,ear,feet,knee]=w,ax=u-218,ay=v-398;
      out[0]+=((cc*ax-ss*ay)*umb)+extra*(32*O.reach*free+17*O.tail*tuft+7*O.ears*ear+11*O.step*feet);
      out[1]+=((ss*ax+cc*ay)*umb)+extra*(-21*Math.max(0,O.reach)*free-8*O.tail*tuft-13*O.ears*Math.abs(ear)-27*Math.max(0,O.step*feet)-5*Math.abs(O.step*knee));
      // 傘の布を握りの軸へ一瞬寄せる。着地後は原画の幅へ戻す。
      // 傘の飾り/棒/顔は描き換えず、全メッシュの面積検査に含める。
      out[0]-=extra*.22*O.foldUmb*umb*ax;
      out[1]+=extra*.035*O.foldUmb*umb*ay;
      // 相棒の左前足だけ。太い前足が実画素のまま曲がり、前に出る。
      const S=beatQuestKuromySmooth,paw=S(540,865,v)*(1-S(140,275,u)),a=.15*O.paw,
        dx=u-108,dy=v-635;
      out[0]+=paw*((Math.cos(a)-1)*dx-Math.sin(a)*dy-16*O.paw);
      out[1]+=paw*(Math.sin(a)*dx+(Math.cos(a)-1)*dy-152*Math.max(0,O.paw)+22*Math.min(0,O.paw));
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
  const out={face:point(318,397),mount:point(307,681),L:point(218,398),R:point(352,504),tip:point(163,32),leftEar:point(104,540),rightEar:point(510,538),snout:point(308,681),push:point(75,866),feet:point(505,900),rim:point(20,232)};
  g.restore();return out;
};
const beatQuestD12PixieKit = K => {
  const {g,X}=K;
  return (x,foot,height,o={})=>{
    const r=X.tex('pixie-im'); if(!r || !(height>0) || o.a===0)return;
    const clamp=r.clamps, angle=(v,m)=>clamp(Number(v)||0,-m,m), ss=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v);};
    const L=o.L||[],R=o.R||[],ll=o.ll||[],lr=o.lr||[];
    const p=[angle(L[0],o.singArm?1.5:1.0),angle(L[1],o.singArm?2.85:.85),angle(R[0],o.singArm?1.5:1.0),angle(R[1],o.singArm?2.85:.85),angle(ll[0],.19),angle(ll[1],.23),
      angle(lr[0],.19),angle(lr[1],.23),angle(o.wing,.34),angle(o.wingR==null?o.wing:o.wingR,.34),
      angle(o.tail,.15),angle(o.tilt,.14),angle(o.nod,6),angle(o.flap,.65)];
    const root=581.5,bottom=1114,unit=height/956;
    const sx=clamp(o.sx==null?1:o.sx,.78,1.35)*(o.flip?-1:1), sy=clamp(o.sy==null?1:o.sy,.78,1.35);
    g.save();g.translate(x,foot-height*(o.mid||0));g.rotate(o.rot||0);g.translate(0,height*(o.mid||0));g.scale(unit*sx,unit*sy);
    g.translate(-root,-bottom);g.globalAlpha*=clamp(o.a==null?1:o.a,0,1);

    // 顔・輪郭は頭骨の剛体まま。首・翼根・腰・膝はなめらかな重みでつなぐ。
    const trans=(xx,yy,part)=>{
      if(o.singArm&&(part===1||part===2)){
        // 正本の腕の軸方向を曲率一定の弧に運ぶ。肩との接点・皮膚の太さ・指を保ち、
        // ひじだけ強く折る時も内側の面が反転しないよう曲率半径を確保。
        const left=part===1,bx=539,by=407,u=left?xx:1165-xx,vy=.916515138991168;
        const d=-.4*(u-bx)+vy*(yy-by),n=vy*(u-bx)+.4*(yy-by);
        if(d<=0)return [xx,yy];
        const a=p[left?0:2],b=p[left?1:3],B=Math.atan2(vy,-.4);
        let X=bx,Y=by,th=0;
        for(const [lo,hi,start,end] of [[0,55,0,a],[55,215,a,a+b],[215,Math.max(216,d),a+b,a+b]]){
          if(d<=lo)break;
          const h=Math.min(hi,d)-lo,cur=(end-start)/(hi-lo),s0=B+start,s1=s0+h*cur;
          if(Math.abs(cur)<1e-7){X+=h*Math.cos(s0);Y+=h*Math.sin(s0);}
          else{X+=(Math.sin(s1)-Math.sin(s0))/cur;Y+=(Math.cos(s0)-Math.cos(s1))/cur;}
          th=start+h*cur;if(d<=hi)break;
        }
        X+=n*(vy*Math.cos(th)-.4*Math.sin(th));Y+=n*(vy*Math.sin(th)+.4*Math.cos(th));
        return [left?X:1165-X,Y];
      }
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
          const tailWeight=ss(666,755,xx)*ss(724,828,yy);
          rot(671,788,p[10]*tailWeight);
          const legWeight=1-tailWeight,hips=ss(598,682,yy)*legWeight,knee=ss(790,848,yy)*legWeight;
          const foot=left?523:639, thigh=left?536:626;
          rot(foot,815,s*p[ind+1]*knee);rot(thigh,610,s*p[ind]*hips);
        }
      }return [x,y];
    };
    // 必要な場面だけ手の先などを舞台座標で受け取る。カメラの拡大・揺れは位置に二重適用しない。
    if(typeof o.mark==='function'){
      const ang=o.rot||0,c=Math.cos(ang),s=Math.sin(ang),mid=height*(o.mid||0);
      const point=(xx,yy,i)=>{const v=trans(xx,yy,i),dx=(v[0]-root)*unit*sx,dy=(v[1]-bottom)*unit*sy+mid;return [x+dx*c-dy*s,foot-mid+dx*s+dy*c];};
      o.mark({face:point(582,326,0),mouth:point(582,349,0),handL:point(430,657,1),handR:point(737,657,2),chest:point(582,430,0),shoulderR:point(626,407,2),tail:point(880,884,0)});
    }
    if(o.markOnly){g.restore();return;}
    if(!p.some(Boolean)){g.drawImage(r.source,r.ox+r.register[0],r.oy+r.register[1],r.register[2],r.register[3]);g.restore();return;}
    const dpr=g.getTransform(), scale=Math.min(.84,Math.max(.12,Math.hypot(dpr.a,dpr.b),Math.hypot(dpr.c,dpr.d)));
    const key=[o.singArm?1:0,Math.round(scale*1000),...p.map(v=>Math.round(v*4000))].join(',');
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
    g.drawImage(frame.cv,frame.x0,frame.y0,frame.w,frame.h);g.restore();
  };
};


// 受ける側の正本は1枚のまま。太鼓の皮に顔を描き足さず、足・ばちの方向と胴の慣性だけを変える。
// つくも太鼓以外の敵は同じ胴の遅れだけを使い、別の形・別の敵を出さない。
const beatQuestD12FoeWarm=(X,o)=>{
  if(!o||!o.im||!o.r)return null;
  const r=o.r,H=580,W=Math.max(160,Math.round(H*r[2]/r[3])),canvas=()=>document.createElement('canvas'),ref=canvas();
  ref.width=W;ref.height=H;const g=ref.getContext('2d');g.drawImage(o.im,...r,0,0,W,H);
  let rgba;try{rgba=g.getImageData(0,0,W,H).data;}catch(e){return null;}
  const xs=[],ys=[];for(let x=0;x<W;x+=21)xs.push(x);xs.push(W);for(let y=0;y<H;y+=21)ys.push(y);ys.push(H);
  const S=beatQuestKuromySmooth,drum=/bq-tsukumo-drum/i.test(o.im.src||''),vertices=[],tri=[];
  for(const y of ys)for(const x of xs){const u=x/W,v=y/H;
    // ばちと握った手は一本の剛体。柄に沿って重みを1に保ち、太さの変化や尖りを作らない。
    // 胴の接続だけを広い範囲で減衰させる。正本の左右の棒の傾きは別々。
    const sl=(1-S(.051,.094,Math.abs(u-(.180-.356*v))))*(1-S(.445,.53,v)),
      hl=(1-S(.076,.143,Math.abs(u-.068)))*S(.22,.31,v)*(1-S(.46,.60,v)),
      sr=(1-S(.052,.096,Math.abs(u-(.885+.125*v))))*S(.035,.080,v)*(1-S(.57,.65,v)),
      hr=(1-S(.075,.143,Math.abs(u-.913)))*S(.30,.39,v)*(1-S(.55,.68,v));
    vertices.push([x,y,[1-S(.61,.95,v),drum?Math.max(sl,hl):0,drum?Math.max(sr,hr):0,drum?S(.67,.92,v):0]]);
  }
  const n=xs.length;
  for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
    let on=false;for(let y=Math.max(0,ys[j]-1);y<Math.min(H,ys[j+1]+2)&&!on;y++)for(let x=Math.max(0,xs[i]-1);x<Math.min(W,xs[i+1]+2);x++)if(rgba[(y*W+x)*4+3]>0){on=true;break;}
    if(!on)continue;const a=j*n+i,b=a+1,c=a+n,d=c+1;tri.push(a,b,d,a,d,c);
  }
  return {W,H,ref,canvas,vertices,tri,points:vertices.map(()=>[0,0,0,0]),tex:new Map(),surf:canvas(),buffer:null,drum,safe:new Map()};
};
const beatQuestD12FoePose=(r,f,dir,brace=0)=>{
  const rot=(x,y,cx,cy,a)=>{const dx=x-cx,dy=y-cy;return [dx*(Math.cos(a)-1)-dy*Math.sin(a),dx*Math.sin(a)+dy*(Math.cos(a)-1)];};
  const build=(f,brace)=>(x,y,w,out=[])=>{
    const [upper,L,R,feet]=w,W=r.W,H=r.H,pL=rot(x,y,.14*W,.46*H,-dir*.44*f),pR=rot(x,y,.85*W,.54*H,-dir*.54*f),
      s=x<W*.47?-1:1,pt=rot(x,y,(s<0?.19:.57)*W,.76*H,s*.43*f);
    out[0]=x+dir*.105*W*f*upper+L*(pL[0]+.093*W*brace)+R*pR[0]+feet*pt[0];
    out[1]=y-.037*H*f*upper+L*(pL[1]-.080*H*brace)+R*pR[1]+feet*(pt[1]-.040*H*f);
    return out;
  };
  // 各三角面の向きと面積を直接チェックして、太鼓と別の敵の双方で裏返りを防ぐ。
  const key=Math.round(f*40)+':'+dir+':'+Math.round(brace*40),qq=Math.round(f*40)/40,bq=Math.round(brace*40)/40;
  let v=r.safe.get(key);
  if(v===undefined){let gain=1,min;
    do{const pose=build(qq*gain,bq*gain),a=r.vertices.map(q=>pose(q[0],q[1],q[2])),b=r.vertices,tri=r.tri;min=Infinity;
      for(let i=0;i<tri.length;i+=3){const [j,k,l]=tri.slice(i,i+3),det=(m,n,o)=>(n[0]-m[0])*(o[1]-m[1])-(n[1]-m[1])*(o[0]-m[0]);const d=det(b[j],b[k],b[l]);if(Math.abs(d)>1e-8)min=Math.min(min,det(a[j],a[k],a[l])/d);}
      if(min<.10)gain*=.78;
    }while(min<.10&&gain>.03);
    v=min<.10?0:gain;r.safe.set(key,v);
  }
  return build(qq*v,bq*v);
};
const BEAT_QUEST_SCENE_D12=Object.freeze({
 flow:[[0,950,0],[950,1760,1],[1760,2440,2],'N',[2440,3000,3],[3000,6680],[6680,7850,4]],again:[0,7850],key:[3110,5640],hits:[3500,5130],
 num:(t,wide)=>wide?(t<5130?[.184,.258]:[.184,.258]):[.50,.848],
 se:[[0,'mb-p-cloth',-4],[510,'mb-p-light-on',-7],[860,'mb-p-step',-7],[1150,'mb-p-push',-6],[1570,'mb-p-squeak',-5],[1830,'mb-p-boing',-7],[2240,'mb-p-tense',-6],[2650,'mb-p-wing',-6],[3130,'mb-p-whirl',-3],[3430,'mb-p-swing-xl',-5],[3500,'mb-crit-boom',-4],[3690,'mb-p-pop',-7],[4210,'mb-p-cloth',-7],[4700,'mb-p-whirl',-7],[5040,'mb-p-swing-xl',-6],[5130,'mb-crit-boom',-4],[5450,'mb-p-thud-l',-6],[5800,'mb-p-boing',-9],[7090,'mb-p-step',-8],[7380,'mb-p-push',-7]],
 stage:{sheets:['sc:d12Theater','light','dark'],
   team:[[],[]],foe:[],
   warm:(X,A)=>[()=>beatQuestKuromyWarm(X,A.team[1].art),()=>{X.d12FoeRig=beatQuestD12FoeWarm(X,A.foe);}],
   tex:['d12Theater','d12Curtain','d12Flare','d12Violet','d12RedRing','d12RedDust','d12PurpleRing','d12PurpleBloom','d12PurpleDust','pixie-im','d12Eyes'],
   make:Q=>({
    d12Theater:()=>Q.sheet('sc:d12Theater'),
    d12Curtain:()=>{const im=Q.sheet('sc:d12Theater');if(!im)return null;const w=im.naturalWidth||im.width,h=im.naturalHeight||im.height;
      // 原画の赤いビロードの細かい皺を使う。閉幕の布だけを、明暗ごとに伸ばす。
      return Q.make(512,896,(g,W,H)=>{g.drawImage(im,.047*w,.042*h,.106*w,.153*h,0,0,W,H);
        const s=g.createLinearGradient(0,0,W,0);s.addColorStop(0,'rgba(18,3,27,.48)');s.addColorStop(.19,'rgba(68,4,20,.02)');s.addColorStop(.37,'rgba(40,3,19,.24)');s.addColorStop(.62,'rgba(68,6,19,0)');s.addColorStop(.86,'rgba(20,3,15,.36)');s.addColorStop(1,'rgba(10,2,19,.67)');g.fillStyle=s;g.fillRect(0,0,W,H);});
    },
    'pixie-im':()=>{const r=beatQuestD48Pixie(Q);if(r){r.layers=r.d48CloseLayers||r.layers;r.last=null;}return r;},d12Eyes:()=>beatQuestD48Eyes(Q),
    ...Object.fromEntries(Object.entries({
      d12Flare:['light','yh0','red'],d12RedRing:['light','yh1','red'],d12RedDust:['light','yh3','red'],
      d12Violet:['dark','dh0','violet'],d12PurpleBloom:['light','yh0','violet'],d12PurpleRing:['light','yh1','violet'],d12PurpleDust:['dark','dh3','violet']
    }).map(([k,[sh,id,tone]])=>[k,()=>{
      const im=Q.sheet(sh),S=BATTLE_FX_BOOST_SHEETS[sh],r=S.sprites[id];if(!im||!r)return null;
      const z=(im.naturalWidth||im.width)/S.size[0],w=Math.min(420,r[2]),h=Math.round(w*r[3]/r[2]);
      return Q.make(w,h,(g,W,H)=>{g.drawImage(im,r[0]*z,r[1]*z,r[2]*z,r[3]*z,0,0,W,H);
        const a=g.getImageData(0,0,W,H),d=a.data,red=tone==='red',lo=red?[126,23,49]:[74,23,138],hi=red?[255,155,134]:[192,136,255];
        for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;const k=Math.max(d[i],d[i+1],d[i+2])/255,m=k*k;for(let c=0;c<3;c++)d[i+c]=Math.min(255,lo[c]*(1-k)+hi[c]*k+(255-hi[c])*m*.94);}
        g.putImageData(a,0,0);});
    }]))
   })},
 draw(K0,t){
  const K=beatQuestStageKit(K0),{g,A,X,W,H,wide,pic,limp}=K,pix=beatQuestD12PixieKit(K),kum=beatQuestD12Kuromy(K),C=v=>Math.max(0,Math.min(1,v)),E=v=>{v=C(v);return v*v*(3-2*v);},p=(a,b)=>E((t-a)/(b-a)),L=(a,b,u)=>a+(b-a)*u,pi=Math.PI,s=Math.sin,co=Math.cos,M=Math.min(W,H);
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
  const spot=(op,alpha,endY=floorY)=>{if(alpha<=0)return;const x=W*.5,y0=H*.035,y1=endY,g0=M*.02,g1=M*.33;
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
  const palm=(h,o={})=>{if(o.singArm){let mark;pix(0,0,h,{...o,markOnly:true,mark:m=>mark=m});if(mark)return mark.handR;}let xx=737,yy=657;const mirror=v=>1165-v,rot=(x,y,a)=>{const vx=xx-x,vy=yy-y;xx=x+vx*co(a)-vy*s(a);yy=y+vx*s(a)+vy*co(a);},r=o.R||[];
    rot(mirror(495),509,-Math.max(-.85,Math.min(.85,r[1]||0)));rot(mirror(539),407,-Math.max(-1,Math.min(1,r[0]||0)));
    const k=h/956,mid=h*(o.mid||0),dx=(xx-581.5)*k*(o.sx||1)*(o.flip?-1:1),dy=(yy-1114)*k*(o.sy||1)+mid,ang=o.rot||0;
    return [dx*co(ang)-dy*s(ang),-mid+dx*s(ang)+dy*co(ang)];
  };

  const F=(x,foot,h,{rot=0,sx=1,sy=1,a=1,fold=0,dir=1,brace=0}={})=>{if(a<=0)return;
    const o=A.foe;if(!o||!o.r)return;const r=o.r,z=h/r[3],cy=foot-h*.5;g.save();g.globalAlpha*=a;g.translate(x,cy);g.rotate(rot);g.scale(sx,sy);
    const rig=X.d12FoeRig;
    if(rig&&(fold>.001||brace>.001)){const k=h/rig.H,level=Math.max(144,Math.min(576,Math.round(h/36)*36)),key=level+':'+Math.round(fold*40)+':'+dir+':'+Math.round(brace*40);
      if(key!==rig.key){rig.frame=beatQuestKuromyPaint(rig,beatQuestD12FoePose(rig,fold,dir,brace),beatQuestKuromyMip(rig,level,''),level);rig.key=key;}
      g.scale(k,k);g.translate(-rig.W*.5,-rig.H*.5);g.drawImage(...rig.frame);
    }else g.drawImage(o.im,r[0],r[1],r[2],r[3],-r[2]*z*.5,-h*.5,r[2]*z,h);g.restore();
  };
  // 重い身体の後ろを走った軌跡。赤いビームではない。幅が細くなる面の二辺と、白い切れ目だけ。
  const sweep=(a,b,c,col,alpha,width)=>{if(alpha<.004)return;const dx=b[0]-a[0],dy=b[1]-a[1],q=Math.max(1,Math.hypot(dx,dy)),nx=-dy/q,ny=dx/q,
    gx=g.createLinearGradient(c[0],c[1],b[0]+.1,b[1]+.1),hot=col==='r'?['#752548','#f75473','#ffd0c1','#fff2cd']:['#38245d','#a56dff','#ecd9ff','#fff1e2'];
    gx.addColorStop(0,hot[0]+'00');gx.addColorStop(.44,hot[1]);gx.addColorStop(.83,hot[2]);gx.addColorStop(1,hot[3]);
    g.save();g.globalAlpha*=alpha;g.fillStyle=gx;g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo(c[0]+nx*width,c[1]+ny*width,b[0],b[1]);g.quadraticCurveTo(c[0]-nx*width*.24,c[1]-ny*width*.24,a[0],a[1]);g.closePath();g.fill();g.strokeStyle=hot[2];g.lineWidth=M*.006;g.beginPath();g.moveTo(a[0]+(b[0]-a[0])*.20,a[1]+(b[1]-a[1])*.20);g.quadraticCurveTo(c[0]+nx*width*.79,c[1]+ny*width*.79,b[0],b[1]);g.stroke();g.restore();
  };
  const impact=(x,y,dt,col,li=1)=>{
    if(dt<0||dt>615)return;const red=col==='r',post=Math.max(0,dt-80),e=C(post/535),aa=(1-e)**1.58;
    const bloom=red?'d12Flare':'d12PurpleBloom',ring=red?'d12RedRing':'d12PurpleRing',dust=red?'d12RedDust':'d12PurpleDust';
    g.save();
    if(dt<80){pic(bloom,x,y,M*.23*li,M*.19*li,{a:.92,rot:-.25,op:'screen'});}
    else{
      const k=M*(.51+.59*e)*li,kw=wide?Math.min(k,Math.max(M*.36,(x-W*.365)*2/1.38)):k,flash=E(post/33)*(1-E((post-92)/170)),
        z=Math.max(flash,.76*aa);
      // 1回目は赤の縁を持つ白熱。2回目は紫の厚い輪がさらに大きく広がる。
      // 一撃に一つの芯。粒と輪は最初の打点から散る余韻で、追加の命中ではない。
      pic(dust,x,y+k*.095,kw*1.18,k*.89,{rot:.23,a:aa*.72,op:'screen'});
      pic(ring,x,y,kw*1.31,k*1.04,{rot:-.25+e*.39,a:aa*.91});
      pic(bloom,x,y,kw*.97,k*.88,{rot:.18,a:z,op:'screen'});
      if(!red)pic('d12Violet',x,y,kw*1.10,k*.87,{rot:-.16,a:aa*.77,op:'screen'});
      const rg=g.createRadialGradient(x,y,0,x,y,k*.35);rg.addColorStop(0,'rgba(255,255,240,'+(.98*z)+')');
      rg.addColorStop(.31,red?'rgba(255,129,108,'+(.64*z)+')':'rgba(185,109,255,'+(.70*z)+')');rg.addColorStop(1,'rgba(255,235,241,0)');
      g.fillStyle=rg;g.fillRect(x-k*.35,y-k*.35,k*.70,k*.70);
      for(let i=0;i<(red?9:13);i++){const a=i*2.399+.2,rr=M*(.07+.54*e)*li*(.72+(i%3)*.13),len=M*(.035+.085*(1-e))*li;
        const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr+M*.09*e*e;if((wide&&px<W*.37&&py<H*.46)||(!wide&&py>H*.75))continue;g.save();g.translate(px,py);g.rotate(a);
        g.fillStyle=i%3===0?'rgba(255,249,234,'+aa+')':red?'rgba(255,133,123,'+aa*.9+')':'rgba(202,154,255,'+aa*.9+')';
        g.beginPath();g.moveTo(0,-M*.007);g.lineTo(len,0);g.lineTo(0,M*.007);g.closePath();g.fill();g.restore();}
    }g.restore();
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
    const u=p(950,1250),v=p(1380,1720),b=s((t-980)/128),hP=M*(wide?.83+.10*p(1480,1620):.80),hQ=M*(wide?.70+.23*p(1480,1620):.80),
      xQ=W*(wide?.718:.705)-M*(wide?.062:.018)*u+M*(wide?.057:.020)*v,yQ=H*(wide?.985:.80);
    hall(wide?1.12:1.015,.008,.08);
    const q=Q(xQ,yQ,hQ,{lean:-.37+.65*v,parasol:-.60+.91*u-.71*v,reach:.42*v,ears:.44-.21*v,step:-.45*u,tail:.30,rot:-.10+.16*v,mid:.48});
    const pose={...PP,L:[.32*u,-.15*u],R:[.77+.23*u,.38+.10*u],ll:[.18,-.20],lr:[-.10,.11],wing:.13+.18*u,tail:.14*b,rot:.08-.13*v,mid:.54,tilt:.10-.22*v};
    const off=palm(hP,pose),push=q?q.L:[xQ-M*.08,yQ-hQ*.59],approach=u*(1-.55*v),
      // 手の進入を傘の握りの外側へ。押し返された傘と手が一瞬だけ同じ位置になる。
      xP=push[0]-off[0]-M*.016-M*(wide?.18:.075)*(1-approach),yP=push[1]-off[1]+M*.016+M*.055*v;
    const m=P(xP,yP,hP,pose,.88-.35*v);
    return;
  }
  if(t<2440){ // 言い合いのすきに、太鼓が光の中へ入る。二人は相手でなく敵を向く。
    const u=p(1760,2240),v=p(2170,2380),px=W*(wide?.19:.207),qx=W*(wide?.80:.785),ph=M*(wide?.68:.49),qh=M*(wide?.77:.53),
      ey=floorY-M*.02,ex=wide?W*.50+M*.12*(1-u):W*.512+M*.052*(1-u),eh=M*(wide?.60:.425),hop=M*.05*Math.abs(s(u*pi*3))*(1-u);
    hall(1.03,0,.08);pool(W*.5,floorY,M*(wide?.37:.43),.95);spot(0,.67);
    // 狭い縦では太鼓を奥で跳ねて登場させ、手前二人を隠さない三角構図。
    // 高い進入→奥の床へ落ちるため、三者の奥行きが一目でわかる。
    if(!wide){const backY=H*.753,drop=Math.pow(u,1.8),enterY=L(H*.544,backY,drop),hop2=M*.025*Math.abs(s((t-1760)/160))*(1-u);
      shadow(ex,backY,eh,.22+.28*drop);F(ex,enterY-hop2,eh,{rot:.55*(1-u)*s(u*4.3),sx:1-.04*(1-u),sy:1+.05*(1-u)});}
    Q(qx,ey,qh,{...QQ,lean:.24*(1-v)-.62*v,parasol:-.30+.91*v,reach:.47*v,ears:-.18+.55*v,step:.2,rot:-.10*v,mid:.50});
    shadow(qx,floorY,qh,.44);P(px,ey,ph,{...PP,singArm:true,L:[.60,-1.80],R:[.48+.25*v,.52],wing:.30*v,tail:-.23*v,tilt:.14*v,rot:-.08*v,mid:.40},.74+.26*v);
    shadow(px,floorY,ph,.44);if(wide){shadow(ex,floorY,eh,.60);F(ex,ey-hop,eh,{rot:.74*(1-u)*s(u*5),sx:1-.055*hop/M,sy:1+.05*hop/M});}return;
  }
  if(t<3000){ // 一瞬だけ薄暗くなる。ピクシーの翼を返し、体をためる。
    const u=p(2440,2860),v=p(2810,2990),h=M*(wide?1.40:1.72),x=W*(wide?.37:.48),y=H*(wide?.43:.37)+h*.815;
    hall(1.46,-.035,.24+.55*u);
    P(x,y,h,{...PP,singArm:true,L:[.43+.50*u,1.15+1.40*u],R:[.46+.14*u,-1.22-.58*u],ll:[.19,-.23],lr:[-.17,.21],wing:-.18-.15*u,wingR:.06,tail:-.23,rot:-.11*u+.13*v,mid:.54,tilt:-.11*u,nod:4*u},.85-.38*u);
    return;
  }
  if(t<3980){ // 左から翼を切り返し、手の先が太鼓の左縁に一度だけ当たる。
    const hit=3500,clock=Math.min(t,hit)+Math.max(0,t-hit-80),at=(a,b)=>E((clock-a)/(b-a)),
      run=at(3000,hit),hold=at(3420,hit)*(1-at(hit,3600)),fly=at(3500,3900),b=at(hit,3650),
      fold=at(hit,3610)*(1-.42*fly),hE=M*(wide?.81:.64),ey=H*(wide?.90:.687),fx0=W*(wide?.733:.674),
      fx=fx0+M*.16*fly,fy=ey-M*.43*s(fly*pi*.78),
      hP=M*(wide?.665+.035*run:(.50+.145*run)),ix=fx0-hE*.32*.90,iy=ey-hE*.48;
    g.save();hall(1.29,-.022*fly,.44*(1-run)+.10);
    pool(W*.50,floorY,M*.38,.35);
    shadow(fx,ey,hE,.55*(1-.78*fly));F(fx,fy,hE,{rot:.05+.12*hold+fly*1.31,sx:1-.14*hold,sy:1+.078*hold,fold,dir:1,brace:at(3000,3430)*(1-at(hit,3700))});
    const pose={...PP,singArm:true,L:[.42+.19*run,.19+.10*run],R:[.89+.20*run,.12+.05*run],ll:[.19,-.23],lr:[-.13,.15],wing:.13+.19*run,wingR:.34,tail:-.23,rot:(wide?.08:.06)+.09*run-.15*b,mid:.45,tilt:.10,nod:-3*run};
    const d=palm(hP,pose),reach=Math.pow(C((clock-3000)/(hit-3000)),2.8),
      gap=M*(wide?.027:.045)*at(3200,3380)*(1-at(3450,hit)),
      hx=L(W*(wide?.385:.425),ix,reach)-gap-M*(wide?.13:.060)*b,
      hy=L(H*(wide?.56:.53),iy,run)+M*(wide?-.045:.025)*b;
    const xP=hx-d[0],yP=hy-d[1];
    if(run>.18){const end=[hx,hy],root=[xP-M*(wide?.46:.19),yP-hP*.18+M*.04];sweep(root,end,[xP-M*.13,yP-hP*.01],'r',.76*run*(1-.88*fly),M*(.10+.075*run));}
    impact(ix,iy,t-hit,'r',1);const m=P(xP,yP,hP,pose,.72);
    if(t>=hit&&t<hit+115)pic('d12Flare',ix,iy,M*.20,M*.18,{a:.91,rot:-.18,op:'screen'});g.restore();return;
  }
  if(t<4570){ // 弾かれた太鼓が飛ぶ方向を見て、日傘を前へ傾ける。クロミーの顔と握りの寄り。
    const u=p(3980,4430),h=M*(wide?1.14:1.38),x=W*(wide?.64:.50),y=H*(wide?.64:.42)+h*.52;
    hall(1.44,.015,.40-.20*u);Q(x,y,h,{lean:-.44*u,parasol:-.82+.98*u,reach:.55*u,ears:.44*u,step:-.45*u,tail:.30*u,rot:-.12-.13*u,mid:.61});
    return;
  }
  if(t<6100){ // 右側の相棒が受け、押す。二打目だけ。この反動で明かりから転がり出る。
    const hit=5130,clock=Math.min(t,hit)+Math.max(0,t-hit-80),at=(a,b)=>E((clock-a)/(b-a)),
      u=at(4570,hit),hold=at(5030,hit)*(1-at(hit,5240)),b=at(hit,5390),roll=at(5130,6020),
      fold=at(hit,5240)*(1-.34*roll),hE=M*(wide?.71:.66),ey=H*(wide?.95:.686),fx0=W*(wide?.505:.343),
      fx=fx0-M*.09*(1-u)-W*.82*roll,fy=ey-M*.25*(1-u)+(wide?H*.38*(1-(1-roll)**3):-M*.17*roll),
      hQ=M*(wide?.50+.12*u:(.54+.14*u))*(1-.035*b),ix=fx0+hE*.34*.86,iy=ey-hE*.46;
    // 最後のカットと同じ床面へ、落ちて着地する間だけ舞台カメラを引く。
    const landCam=p(5500,5770);
    g.save();hall(L(1.19+.05*b,1.045,landCam),.012*roll*(1-landCam),L(.33*(1-u)+.12,.02,landCam));
    pool(W*.50,wide?floorY:L(floorY,H*.727,landCam),M*.38,.46);
    // 一撃目の赤い跡だけを舞台に残す。本人は太鼓が通る左側カメラの外へ退避させる。
    const faded=(1-p(5250,5640))*.47;
    if(faded>.005)sweep([W*(wide?.12:.07),H*(wide?.91:.83)],[W*(wide?.48:.35),H*(wide?.67:.62)],[W*.29,H*(wide?.87:.77)],'r',faded,M*.075);
    shadow(fx,Math.min(H*.995,fy),hE,.57*(1-.65*roll));
    F(fx,fy,hE,{rot:-.56*(1-u)-.10*hold-6.1*roll,sx:1-.15*hold,sy:1+.08*hold,fold,dir:-1});
    // 前足を先に高く引き上げ、相手を見て一気に振り下ろす。接触の座標は
    // 原画左前足のふちで逆算し、ただ寄るだけの演技にはしない。
    const raise=at(4570,4810)*(1-at(4870,hit)),pose={lean:-.42-.50*u+.73*b,
      parasol:.68-.21*u+.24*b,reach:-.38-.34*u+.38*b,ears:.45-.29*b,
      step:-.58+.33*b,tail:.22,rot:-.03-.15*u+.16*b,mid:.55,paw:.95*raise-.33*u+.55*b};
    const mark=Q(0,0,hQ,{...pose,markOnly:true}),d=mark?mark.push:[-hQ*.22,-hQ*.08];
    const contactX=L(W*(wide?.80:.63),ix,u)+M*(wide?.080:.028)*b,
      contactY=L(H*(wide?.545:.47),iy,u)+M*.065*b,
      qx=L(contactX-d[0],Math.min(contactX-d[0],W-(wide?.40:.39)*hQ-M*.02),at(5130,5390)),
      qy=contactY-d[1];
    if(u>.13){const end=[contactX,contactY],root=[qx-M*.075,qy-hQ*.38];
      sweep(root,end,[qx-M*.14,qy-hQ*.49],'v',.75*u*(1-b*.82)*(1-roll*.42)*(1-p(5480,5560)),M*(.026+.023*u));}
    impact(ix,iy,t-hit,'v',1.34);
    if(t<5540){Q(qx,qy,hQ,pose);}
    else{
      // 二発目の慣性から実際に落ちる。足底座標を床と合わせ、
      // 地上では足を浮かせず全身を一度だけ弾ませる（ダメージなし）。
      const fall=C((t-5540)/230),touch=5770,crush=p(touch,touch+46)*(1-p(touch+46,touch+145)),
        settle=p(touch+70,6090),fold=.88*p(5540,touch+25)*(1-p(touch+40,touch+270)),
        aPose={...pose,lean:L(pose.lean,-.28,settle),parasol:L(pose.parasol,.06,settle)+.12*crush,
          reach:L(pose.reach,.20,settle),ears:L(pose.ears,.41,settle),step:L(pose.step,0,settle),tail:L(pose.tail,.17,settle),
          rot:L(pose.rot,-.03,settle),paw:L(pose.paw,0,settle),mid:.55,foldUmb:fold,sx:1+.075*crush,sy:1-.078*crush};
      const tx=L(qx,W*(wide?.735:.75),settle),h=L(hQ,M*(wide?.685:.65),settle),
        footMarker=Q(0,0,h,{...aPose,markOnly:true}),ground=wide?floorY:H*.727,
        fy=L(qy,ground-(footMarker?.feet[1]||0)-h*.012,fall*fall);
      shadow(tx,ground,h,.20+.40*fall);
      if(t>=touch){const phase=C((t-touch)/305),rad=M*(.11+.30*phase),alpha=(1-phase)**1.45;
        g.save();g.translate(tx,ground);g.scale(1,.18);
        const ring=g.createRadialGradient(0,0,rad*.40,0,0,rad*1.15);
        ring.addColorStop(0,'rgba(232,167,255,0)');ring.addColorStop(.76,'rgba(255,215,168,'+(.32*alpha)+')');ring.addColorStop(.90,'rgba(245,205,255,'+(.86*alpha)+')');ring.addColorStop(1,'rgba(227,168,255,0)');
        g.fillStyle=ring;g.fillRect(-rad*1.15,-rad*1.15,rad*2.30,rad*2.30);
        g.strokeStyle='rgba(255,236,196,'+(.85*alpha)+')';g.lineWidth=M*.007;g.beginPath();g.ellipse(0,0,rad*.92,rad*.92,0,0,7);g.stroke();g.strokeStyle='rgba(235,181,255,'+(.52*alpha)+')';g.lineWidth=M*.004;g.beginPath();g.ellipse(0,0,rad*.68,rad*.68,0,0,7);g.stroke();g.restore();
      }
      Q(tx,fy,h,aPose);
    }
    if(t>=hit&&t<hit+115)pic('d12PurpleBloom',ix,iy,M*.15,M*.135,{a:.87,rot:-.18,op:'screen'});g.restore();return;
  }
  // 結び：同じ明かりに同時に入る。最初は数字と髪を離し、両者が譲らず
  // 肩と傘の縁で押し返す。消灯前に800ms以上、二人とも「私が主役」の決めを止める。
  const clock=Math.min(t,6890),at=(a,b)=>E((clock-a)/(b-a)),l=at(6160,6600),b=at(6600,6870),
    r=at(6760,6890),pulse=at(6600,6730)*(1-at(6760,6860)),hP=M*(wide?.85:.76),hQ=M*(wide?.72:.65),
    px=W*(wide?.43:.25)+M*((wide?.096:.105)*l-.038*pulse),qx=W*(wide?.735:.75)-M*((wide?.14:.092)*l-.022*pulse),fy=wide?floorY:H*(.727+.093*at(6560,6890));
  hall(1.045,0,.02);pool(W*.50,fy,M*(wide?.36:.43),.84+.14*l*(1-r));spot(0,.56,fy);
  const poseP={...PP,singArm:true,L:[.92,2.45],R:[.60,-1.80],
    ll:[.13*l,-.14*l],lr:[-.04*l,.09*l],wing:-.10-.12*r,tail:.11*s(clock/250),
    rot:.12*l-.16*pulse+.045*r,mid:.31,tilt:.11*l-.23*r,nod:2*r},
    poseQ={lean:-.28-.56*l+.28*pulse,parasol:.06-.81*l+.18*pulse,
      reach:.20-.42*l,step:-.58*l+.35*r,ears:.41-.17*r,tail:.17,
      rot:-.03-.06*l+.06*pulse,mid:.43,paw:.33*pulse};
  let pm;pix(px,fy+hP*.003,hP,{...poseP,markOnly:true,mark:m=>pm=m});
  const qm=Q(0,0,1,{...poseQ,markOnly:true});
  // 同じ床の高さは固定。傘の下縁が肩に来る大きさと横位置を、
  // 正本の肩・日傘の実変形後の点から逆算する。顔ではなく肩に触れる。
  const shoulder=pm?.shoulderR||[px+hP*.06,fy-hP*.74],targetH=qm&&qm.rim[1]<-.20?Math.max(hQ*.91,Math.min(hQ*1.09,(fy-shoulder[1])/-qm.rim[1])):hQ,
    qh=L(hQ,targetH,l),wantX=qm?shoulder[0]-qm.rim[0]*qh+M*.012:qx,
    qx0=L(qx,Math.max(W*(wide?.61:.64),Math.min(W*(wide?.74:.79),wantX)),l);
  shadow(px,fy,hP,.60);shadow(qx0,fy,qh,.59);
  const q=Q(qx0,fy,qh,poseQ);
  const m=P(px,fy+hP*.003,hP,poseP,.93-.31*r);
  // 押し返しがわかる短い二点の光。攻撃ではなく、触れた傘と肩の縁の光だけ。
  if(pulse>.003){const x=shoulder[0],y=shoulder[1];pic('d12Flare',x,y,M*.075,M*.075,{a:.55*pulse,rot:.23,op:'screen'});}
 }});

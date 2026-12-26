// d11 今日だけデュエット（窓口で合格済みの3行・既定の威力42/1hit・3R/技ごと全員+14）。
// 天窓／盾はmainの手描き絵。二人は元の顔／染色／動く部品。音楽を作らず声の色を絵で示す。
// ハートを左右2色で割らない。透過面から面取り・鏡面・奥の暗い厚みを一度だけ焼く。
const beatQuestD11Heart=(Q)=>Q.make(424,424,(g,w,h)=>{
  const shape=new Path2D('M215 378 C190 343 65 271 39 202 C13 134 47 65 113 60 C159 54 197 79 217 112 C243 62 289 40 333 56 C405 78 407 153 383 205 C355 267 260 323 215 378Z');
  g.fillStyle='#fff';g.fill(shape);const a=g.getImageData(0,0,w,h),d=a.data,dist=new Float32Array(w*h);
  for(let i=0;i<dist.length;i++)dist[i]=d[i*4+3]>100?999:0;
  const rt=1.41421;for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;if(dist[i])dist[i]=Math.min(dist[i],dist[i-1]+1,dist[i-w]+1,dist[i-w-1]+rt,dist[i-w+1]+rt);}
  for(let y=h-2;y>0;y--)for(let x=w-2;x>0;x--){let i=y*w+x;if(dist[i])dist[i]=Math.min(dist[i],dist[i+1]+1,dist[i+w]+1,dist[i+w+1]+rt,dist[i+w-1]+rt);}
  const sm=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let j=y*w+x,i=4*j;if(!d[i+3])continue;
    const D=dist[j],dx=(dist[j+1]-dist[j-1])*.5,dy=(dist[j+w]-dist[j-w])*.5;
    const nx=-dx*Math.exp(-D/12)-(214-x)*.0008,ny=-dy*Math.exp(-D/12)-(210-y)*.0008,
      v=.80-.40*nx-.58*ny+.16*Math.cos((y+x*.28)*.014),blend=sm((x+22*Math.sin(y*.043)+.45*(y-190)-113)/122),
      thread=sm(.48+.46*Math.sin(x*.043+y*.051+2.6*Math.sin(y*.028)))*(.18+.47*sm(1-Math.abs(x+.38*(y-190)-204)/112)),
      k=Math.min(1,blend*(1-thread)+thread*(1-blend)),rim=Math.exp(-Math.pow((D-4.5)/2.7,2))*.51,
      hot=.57*Math.exp(-((x-120)**2/2700+(y-90)**2/850))+.64*Math.exp(-((x-307)**2/1500+(y-78)**2/420))+.30*Math.exp(-((x+.82*y-348)**2/55+(y-161)**2/7800)),
      hi=Math.min(.90,rim+hot);const p=[246+6*k,83+86*k,172-106*k];
    for(let c=0;c<3;c++)d[i+c]=Math.max(0,Math.min(255,p[c]*v*(1-hi)+[255,232,183][c]*hi+19));
  }g.putImageData(a,0,0);g.save();g.clip(shape);
  // 聴き分けた二声が一つの面に編まれる。丸いままの輪郭に沿って細→太→細。
  for(const [path,from,to] of [
    ['M33 161 C84 84 153 123 232 207 C282 262 339 233 386 171 C347 252 277 281 221 222 C146 144 97 107 33 161Z','#ffebc875','#ffb6dd42'],
    ['M88 275 C140 285 171 268 211 211 C271 124 336 111 389 142 C332 126 279 158 228 224 C176 282 139 300 88 275Z','#ffd79b99','#ffe7a266'],
    ['M63 121 C74 91 105 75 133 74 C109 84 88 89 69 122Z','#ffebd4e0','#fff4d26b'],
    ['M276 92 C303 63 335 65 354 84 C325 73 304 78 281 99Z','#fff3bde8','#fff2cc80']]){
    let z=g.createLinearGradient(60,98,356,273);z.addColorStop(0,from);z.addColorStop(1,to);g.fillStyle=z;g.fill(new Path2D(path));}g.restore();
});
// ハート原画の面そのものを一枚ずつ割る。色・面取り・交差する光は前の絵そのまま。
// 小さな矩形のcanvasに各不規則セルを一度だけ切り出し、再演で描き直さない。
const beatQuestD11HeartPieces=Q=>{
 const im=Q.tex('d11Heart');if(!im)return [];
 const points=[[100,105],[178,132],[299,93],[346,177],[87,206],[205,216],[286,241],[135,281],[223,335],[340,260]],
  clip=(poly,cx,cy,k)=>{const out=[];for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],u=cx*a[0]+cy*a[1]-k,w=cx*b[0]+cy*b[1]-k;
    if(u<=0)out.push(a);if((u<=0)!=(w<=0)){const f=u/(u-w);out.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}
  }return out;};
 return points.map(([x,y],i)=>{
  let poly=[[0,0],[424,0],[424,424],[0,424]];
  for(let j=0;j<points.length;j++)if(j!==i){const [u,w]=points[j];poly=clip(poly,u-x,w-y,(u*u+w*w-x*x-y*y)/2);}
  const x0=Math.max(0,Math.floor(Math.min(...poly.map(v=>v[0])))-1),y0=Math.max(0,Math.floor(Math.min(...poly.map(v=>v[1])))-1),
   x1=Math.min(424,Math.ceil(Math.max(...poly.map(v=>v[0])))+1),y1=Math.min(424,Math.ceil(Math.max(...poly.map(v=>v[1])))+1),w=x1-x0,h=y1-y0;
  if(!(w>1&&h>1))return null;
  const cv=Q.make(w,h,(g,W,H)=>{const path=new Path2D();for(let j=0;j<poly.length;j++){const a=poly[j];j?path.lineTo(a[0]-x0,a[1]-y0):path.moveTo(a[0]-x0,a[1]-y0);}path.closePath();
   g.save();g.clip(path);g.drawImage(im,-x0,-y0);g.restore();
   g.globalCompositeOperation='source-atop';g.lineJoin='round';g.strokeStyle=i%2?'rgba(255,228,174,.62)':'rgba(255,207,236,.58)';g.lineWidth=3;g.stroke(path);
   g.strokeStyle=i%2?'rgba(130,62,29,.32)':'rgba(104,35,76,.34)';g.lineWidth=1;g.stroke(path);
  });
  return {cv,x,y,x0,y0,w,h};
 }).filter(Boolean);
};
const beatQuestD11SoundPin=(Q,sharp)=>Q.make(98,112,(g,w,h)=>{
 const p=new Path2D(sharp?'M48 68 L52 12 L92 25 L81 50 L66 42 L61 79 L34 102 L12 84 L27 65Z':'M54 67L59 12Q73 24 88 26Q94 41 80 52Q82 40 67 39L63 81Q62 95 48 99Q28 105 18 94Q9 77 28 68Q40 62 54 67Z');
 const c=g.createLinearGradient(25,24,75,94);for(const [at,i] of [[0,0],[.18,1],[.48,2],[.65,3],[1,4]])c.addColorStop(at,(sharp?['#ffe3fb','#fff3ff','#cb68c5','#97499c','#5d225e']:['#ffefae','#fff3c7','#f8c36a','#cc873a','#a55228'])[i]);
 g.lineJoin='round';g.lineWidth=5.7;g.strokeStyle=sharp?'#60215c':'#945122';g.fillStyle=c;g.stroke(p);g.fill(p);
 g.save();g.clip(p);g.translate(-2,-2);g.strokeStyle=sharp?'#fff0fb':'#fff4bf';g.lineWidth=5;g.stroke(p);g.restore();
});
const beatQuestD11PixieKit = K => {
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
      o.mark({face:point(582,326,0),mouth:point(582,349,0),handL:point(430,657,1),handR:point(737,657,2),chest:point(582,430,0),tail:point(880,884,0)});
    }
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

const BEAT_QUEST_SCENE_D11=Object.freeze({
  flow:[[0,1000,0],[1000,2140,1],[2140,2500,2],[2500,2950,3],'N',[2950,7690]],
  again:[0,7690],key:[3280,5220],hits:[4430],
  num:(t,wide)=>wide?[.181,.258]:[.5,.85],
  se:[[550,'mb-p-glint',-8],[1585,'mb-p-tense',-10],[2580,'mb-p-tick',-8],[3290,'mb-p-light-on',-5],[3865,'mb-p-whirl',-3],[4250,'mb-p-swing-xl',-5],[4430,'mb-crit-boom',-4],[4660,'mb-p-thud-l',-7],[5560,'mb-p-pop',-6],[6350,'mb-p-tick',-10],[7050,'mb-p-tick',-10]],
  stage:{sheets:['sc:d11Hall','sc:d11Guard','light'],rigs:{Mia:BEAT_QUEST_RIG_MIA},team:[[],['im']],foe:[],
   warm:(X,A)=>[()=>{X.d11HitParts=beatQuestD48HitParts(A.foe);}],
   tex:['d11Hall','d11Guard','d11Heart','d11HeartPieces','d11Round','d11Shard','pixie-im','d11Eyes','d11Spark','d11GoldBloom','d11PinkBloom','d11GoldRing','d11PinkRing','d11GoldDust','d11PinkDust'],
   make:Q=>({d11Hall:()=>Q.sheet('sc:d11Hall'),d11Guard:()=>Q.sheet('sc:d11Guard'),
    d11Heart:()=>beatQuestD11Heart(Q),d11HeartPieces:()=>beatQuestD11HeartPieces(Q),d11Round:()=>beatQuestD11SoundPin(Q,false),d11Shard:()=>beatQuestD11SoundPin(Q,true),
    // V9の二の腕選択済みの部品を使用。D48の場面の色や時間設定は使わない。
    'pixie-im':()=>{const r=beatQuestD48Pixie(Q);if(r){r.layers=r.d48CloseLayers||r.layers;r.last=null;}return r;},d11Eyes:()=>beatQuestD48Eyes(Q),
    ...Object.fromEntries(Object.entries({d11Spark:['yh0',false],d11GoldBloom:['yh0',false],d11PinkBloom:['yh0',true],d11GoldRing:['yh1',false],d11PinkRing:['yh1',true],d11GoldDust:['yh3',false],d11PinkDust:['yh3',true]}).map(([key,[id,pink]])=>[key,()=>{
      const im=Q.sheet('light'),S=BATTLE_FX_BOOST_SHEETS.light;if(!im||!S)return null;
      const r=S.sprites[id],k=im.naturalWidth/S.size[0],w=Math.min(420,r[2]),h=Math.round(w*r[3]/r[2]);
      return Q.make(w,h,(g,W,H)=>{g.drawImage(im,r[0]*k,r[1]*k,r[2]*k,r[3]*k,0,0,W,H);
        // 公式光素材の明暗とαを保った色差し。白芯は白く、影の金と桃は濃く。
        const a=g.getImageData(0,0,W,H),d=a.data;for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;
          const z=Math.min(1,(.24*d[i]+.66*d[i+1]+.10*d[i+2])/255),f=z*z;
          const base=pink?[123,29,104]:[143,72,20],hi=pink?[255,148,230]:[255,202,84];
          for(let c=0;c<3;c++)d[i+c]=Math.min(255,base[c]*(1-z)+hi[c]*z+(255-hi[c])*f*.95);
        }g.putImageData(a,0,0);});
    }]))})},
  draw(K0,t){
    const K=beatQuestStageKit(K0),{g,A,X,W,H,U,wide,seg,pic,limp}=K, pix=beatQuestD11PixieKit(K), mia=beatQuestMiaKit(K),ma=A.team[1].art;
    const C=v=>Math.max(0,Math.min(1,v)),E=v=>{v=C(v);return v*v*(3-2*v);},L=(a,b,v)=>a+(b-a)*v,p=(a,b)=>E((t-a)/(b-a)),win=(a,b,c,d)=>p(a,b)*(1-p(c,d)),s=Math.sin, pi=Math.PI, M=Math.min(W,H),
      at=(a,b,c,d,u)=>{const z=1-u;return [a[0]*z**3+3*b[0]*u*z*z+3*c[0]*u*u*z+d[0]*u**3,a[1]*z**3+3*b[1]*u*z*z+3*c[1]*u*u*z+d[1]*u**3];};
    const hall=(depth=1,slide=0,ay=.48,lit=0,bank=0)=>{
      const im=X.tex('d11Hall');if(!im)return;
      g.save();g.translate(W*.5,H*.5);g.rotate(bank);const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
      const z=Math.max(W/iw,H/ih)*depth*1.055,sw=iw*z,sh=ih*z,dy=(ay-.5)*Math.min(H,sh-H);
      g.drawImage(im,-sw/2+slide*W,-sh/2+dy,sw,sh);
      g.translate(-W*.5,-H*.5);const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'rgba(17,26,57,.32)');grad.addColorStop(.56,'rgba(34,31,64,.12)');grad.addColorStop(1,'rgba(29,22,50,.34)');g.fillStyle=grad;g.fillRect(-W,-H,3*W,3*H);
      // 天窓の陽を奥のガラスから手前の床へ。背景と光/水面の反射は別の速度。
      g.globalCompositeOperation='screen';
      for(let i=0;i<3;i++){const a=W*(.02+.23*i)+W*.035*s(t/1560+i*1.7);g.beginPath();g.moveTo(a,-H*.2);g.lineTo(a+M*(.07+.08*i),-H*.2);g.lineTo(a+M*(.55+.07*i),H*1.05);g.lineTo(a+M*(.19+.04*i),H*1.05);g.closePath();const l=g.createLinearGradient(0,-H*.2,0,H);l.addColorStop(0,'rgba(240,246,198,'+(.12+.26*lit)+')');l.addColorStop(1,'rgba(234,253,231,.01)');g.fillStyle=l;g.fill();}
      for(let i=0;i<8;i++){const v=(t/6500+i*.127)%1,x=W*(.08+((i*.381+.07*v)% .87)),y=H*(.2+.68*v),rr=M*(.0015+.0014*(i%3));g.fillStyle='rgba(255,247,199,'+(.12+.27*s(v*pi)**2)+')';g.beginPath();g.ellipse(x,y,rr,rr*1.25,0,0,7);g.fill();}g.restore();
      // 採光窓の向こうに雲がかかり、二声を溜める時だけ客席が暗くなる。
      // 足場と人物は別。手・顔・音符・ハート自体には暗幕を乗せない。
      const shade=p(2360,3080)*(1-p(4160,4430));
      if(shade>.002){g.save();const dd=g.createRadialGradient(W*.48,H*.42,.05*M,W*.48,H*.42,Math.max(W*.77,H*.80));
        dd.addColorStop(0,'rgba(20,19,48,'+(.43*shade)+')');
        dd.addColorStop(.56,'rgba(24,26,57,'+(.61*shade)+')');dd.addColorStop(1,'rgba(11,18,42,'+(.79*shade)+')');g.fillStyle=dd;g.fillRect(0,0,W,H);g.restore();}
    };
    const shadow=(x,y,h,alpha=.25)=>{g.save();g.translate(x,y);g.scale(h*.33,h*.043);const q=g.createRadialGradient(0,0,0,0,0,1);q.addColorStop(0,'rgba(32,25,46,'+alpha+')');q.addColorStop(1,'rgba(32,25,46,0)');g.fillStyle=q;g.fillRect(-1,-1,2,2);g.restore();};
    const eyes=(x,y,h,o,e)=>{if(Math.abs(e-1)<.03)return;const f=X.tex('d11Eyes');if(!f)return;const mid=h*(o.mid||0),k=h/956;g.save();g.translate(x,y-mid);g.rotate(o.rot||0);g.translate(0,mid);g.scale(k*(o.sx||1)*(o.flip?-1:1),k*(o.sy||1));g.translate(-581.5,-1114);g.translate(582,378+Math.max(-6,Math.min(6,o.nod||0)));g.rotate(Math.max(-.14,Math.min(.14,o.tilt||0)));g.translate(-582,-378);
      for(const a of f){const v=a.frames[Math.max(0,Math.min(a.frames.length-1,Math.round((e-.40)/.05)))];if(v)g.drawImage(v,a.x,a.y);}g.restore();};
    // 歌は口から出る。手前の音符で歌い手・相手の目を隠すことはしない。
    // 正本の目と口の座標を画面へ変換して、顔の上半分を遮蔽物として扱う。
    const faces=[];
    const P=(x,y,h,o={},e=1)=>{let m;pix(x,y,h,{...o,mark:v=>m=v});eyes(x,y,h,o,e);if(m&&m.face)faces.push([m.face[0]-h*.101,m.face[1]-h*.069,.202*h,.107*h]);return m||{mouth:[x,y-h*.8],handL:[x-h*.13,y-h*.47],handR:[x+h*.13,y-h*.47]};};
    const F=(x,y,h,o={})=>{const m=mia(ma,x,y,h,{skin:'im',...o})||{mouth:[x,y-h*.71],L:[x-h*.15,y-h*.44],R:[x+h*.15,y-h*.44]};faces.push([m.mouth[0]-.083*h,m.mouth[1]-.083*h,.166*h,.081*h]);return m;};
    const line=(arr,progress,sharp,opacity=1,width=1,notes=true)=>{
      progress=C(progress);if(progress<.004||opacity<.003)return;const grad=g.createLinearGradient(arr[0][0],arr[0][1],arr[3][0]+.1,arr[3][1]+.1);
      grad.addColorStop(0,sharp?'#b65d9b':'#dd9249');grad.addColorStop(.47,sharp?'#ecd0e9':'#ffdf86');grad.addColorStop(1,sharp?'#f288d1':'#ffdc91');g.save();g.globalAlpha*=opacity;g.lineCap='round';g.lineJoin='round';
      if(faces.length){const cover=new Path2D();cover.rect(0,0,W,H);for(const f of faces)cover.rect(...f);g.clip(cover,'evenodd');}
      // 線で攻撃するのでなく、息に乗る旋律。内外の二本が膨らみながら進み、
      // 先頭の符頭と旗が画面の小さい表示でも同じ形に読める。
      const pts=[];for(let j=0;j<=28;j++){const f=progress*j/28,a=at(...arr,f),b=at(...arr,C(f+.025)),c=at(...arr,C(f-.025)),dx=b[0]-c[0],dy=b[1]-c[1],d=Math.max(1,Math.hypot(dx,dy)),
        n=[-dy/d,dx/d],A=Math.min(1,j/4,(28-j)/4)*M*.013*width*s(f*(sharp?24:16)+t/(sharp?125:170));pts.push([a[0]+n[0]*A,a[1]+n[1]*A]);}
      const draw=(offset=0)=>{g.beginPath();for(let j=0;j<pts.length;j++){const q=pts[j],a=offset*M*.014*Math.sin(Math.PI*j/28);j?g.lineTo(q[0],q[1]+a):g.moveTo(q[0],q[1]+a);}g.stroke();};
      // 縁は透明のまま三色で面を作る。広範囲のぼかし、赤の光線、火花の連打は使わない。
      g.globalAlpha*=.56;g.strokeStyle=sharp?'#7e417f':'#aa6d37';g.lineWidth=M*.027*width;draw();g.globalAlpha/=.56;
      g.strokeStyle=grad;g.lineWidth=M*.014*width;draw();
      if(t>=3320&&t<4180){g.globalAlpha*=.55;g.strokeStyle=sharp?'#ffd6f8':'#ffedb9';g.lineWidth=M*.032*width;draw();g.globalAlpha/=.55;}
      g.strokeStyle=sharp?'rgba(255,227,253,.7)':'rgba(255,240,186,.85)';g.lineWidth=M*.0045*width;draw(-1);draw(1);
      if(notes)for(let i=2;i>=0;i--){const u=progress-.27*i;if(u<.01)continue;const a=at(...arr,u),b=at(...arr,C(u-.026)),travel=Math.hypot(a[0]-arr[0][0],a[1]-arr[0][1]);
        const grow=C((travel/M-.085)/.072);if(grow<.01)continue;const size=M*(i?.094:.148)*width*(.70+.30*grow);
        pic(sharp?'d11Shard':'d11Round',...a,size,0,{rot:Math.atan2(a[1]-b[1],a[0]-b[0])*.21-.16,a:grow*(1-.13*i)});}
      g.restore();
    };
    const heart=(x,y,size,angle,stretch=1)=>{if(size<=.5)return;g.save();g.translate(x,y);g.rotate(angle);g.scale(stretch,1/stretch);for(const [dx,dy,k,a] of [[.018,.032,.96,.55],[.009,.017,.99,.82],[0,0,1,1]])pic('d11Heart',dx*size,dy*size,size*k,size*k,{a});g.restore();};
    const target=(x,y,h,o={})=>{shadow(x,y,h,.28);limp(A.foe,x,y,h,o);};
    const guard=(x,y,size,angle,flat=1)=>{g.save();g.translate(x,y);g.rotate(angle);g.scale(flat,1);pic('d11Guard',0,0,size,size);g.restore();};
    const spark=(x,y,h,k=1,rot=0)=>pic('d11Spark',x,y,h,h,{a:k,rot,op:'screen'});
    const floor=(X0,Y0,k,alpha)=>{g.save();g.translate(X0,Y0);g.scale(1,.25);g.lineWidth=M*.008*(1-k*.52);g.strokeStyle='rgba(255,221,141,'+alpha+')';g.beginPath();g.ellipse(0,0,M*(.03+.33*k),M*(.03+.33*k),0,0,7);g.stroke();g.restore();};
    const beat=s(t/126),breath=s(t/330);
    if(t>=370&&t<1170){ // ミーアの口・手招きの専用バストショット。ほほを通る音の起点が見える。
      const a=p(370,660),h=wide?1.52*H:1.80*W,x=W*(wide?.219:.429)+M*.003*a,y=H*(wide?.680:.515)+h*.709;
      hall(1.64,.032-.018*a,.46,.14);const m=F(x,y,h,{L:.18+.17*a,R:1.73+.135*s((t-370)/145),head:[.075,2,-5],legR:-.1,wing:.16,rot:.025,mid:.5});
      line([m.mouth,[m.mouth[0]+M*.090,m.mouth[1]+.085*M],[m.mouth[0]+M*.32,m.mouth[1]+.115*M],[W*.93,H*(wide?.64:.57)]],p(400,1020),false,.98,1);
      return;
    }
    if(t<1170){ // まずミーアの手招き。奥で相手の目がこちらを向く。上辺は題字に譲る。
      const u=p(100,820),mH=wide?H*.69:W*.92,px=wide?W*.70:W*.76,py=H*(wide?.78:.47),ph=M*(wide?.51:.49),
        mx=W*(wide?.28:.31),my=H*(wide?.947:.79),xx=mx+M*.014*s(t/430),yy=my-M*.015*u;
      hall(1.06,-.012*u,.46);shadow(px,py,ph);P(px,py,ph,{L:[.07,-.24],R:[-.42,-.43],tilt:-.10,wing:-.10,tail:.16*s(t/340),rot:-.045,mid:.5},.87);
      shadow(xx,yy,mH);const m=F(xx,yy,mH,{L:.06+.09*breath,R:.24+1.02*u+.10*beat,head:[.07*u,3*u,4*s(t/300)],wing:.08+.09*breath,legR:-.14*u});
      const end=[px-ph*.25,py-ph*.71];line([m.mouth,[mx+M*.20,my-mH*.96],[end[0]-M*.16,end[1]-.16*M],end],p(290,1090),false,.95,.9);return;
    }
    if(t<2180){ // 切り返し：目だけ細め、前腕を胸にたぐり、片足を小さく引く。
      const u=p(1170,1510),v=p(1720,2110),a=win(1320,1580,1860,2160),ph=wide?H*1.26:Math.min(H*.85,W*1.61);
      const x=wide?W*(.57+.025*u):W*.52,y=wide?H*.47+ph*.805:H*.345+ph*.805;
      hall(1.69,.045+.016*u,.43);const m=P(x,y,ph,{singArm:true,L:[.20+.34*u,.06+.35*v],R:[.03+.04*u,-.75-2.0*u],ll:[.16,-.21],lr:[-.11,.18],rot:-.07*u+.025*v,mid:.61,tilt:-.14*u+.09*v,nod:3*u,tail:.21*s(t/220),wing:.05-.18*u,wingR:.15*u},1-.47*a);
      const e=[m.mouth[0]+M*.26,m.mouth[1]+M*.03];line([m.mouth,[m.mouth[0]+M*.08,m.mouth[1]-.02*M],[e[0]-.10*M,e[1]+.035*M],e],v,true,.7*v,.75,false);return;
    }
    if(t<3320){ // 斜めの二声。ミーアが膝を曲げて招く→ピクシーがしゃがみから踏み返し前へ。
      const u=p(2180,2770),v=p(2570,3290),mh=M*(wide?.72:.76),ph=M*(wide?.84:.90),my=H*(wide?.92:.70),py=H*(wide?.91:.83),
        mx=W*(wide?.235:.24),px=W*(wide?.63:.71)-M*.036*v;
      hall(1.16,.025-.03*u,.49,.18);shadow(mx,my,mh);shadow(px,py,ph);
      const m=F(mx,my,mh,{L:.24+.26*u,R:.68+.47*u,head:[.10,4,6],legL:.11,legR:-.20,wing:.18+.09*beat,rot:.05,mid:.43});
      const q=P(px,py,ph,{singArm:true,L:[.35+.70*v,.30+.35*v],R:[.04+.03*v,-1.6-1.20*v],ll:[.18,-.23],lr:[-.19,.21],sx:1+.04*(1-v),sy:.84+.16*v,rot:.05-.15*v,mid:.13,tilt:-.12+.16*v,wing:.21*v,tail:-.22*v,nod:4*(1-v)},1-.20*(1-v));
      const dst=[W*(wide?.510:.49),H*(wide?.37:.415)];line([m.mouth,[m.mouth[0]+M*.145,m.mouth[1]+M*.12],[dst[0]-M*.13,dst[1]+M*.12],dst],u,false,1);
      line([q.mouth,[q.mouth[0]-M*.145,q.mouth[1]+M*.12],[dst[0]+M*.13,dst[1]+M*.23],dst],v,true,1);
      if(v>.85)spark(...dst,M*.12,(v-.85)/.15);return;
    }
    if(t<4180){ // 二筋を別々に追う。丸い歌と鋭い歌の交点で、ねじれた一つの塊になる。
      const u=p(3320,3740),v=p(3800,4180),mh=M*(wide?.66:.60),ph=M*(wide?.76:.71),my=H*(wide?.94:.74),py=H*(wide?.94:.83);
      const mx=W*(wide?.15:.20),px=W*(wide?.43:.57),x=W*(wide?.608:.53)+M*(wide?.12:.02)*v,y=H*(wide?.44:.345)-M*.09*v;hall(1.19+.07*u,-.025*u,.50,.62*u,-.014*u);
      shadow(mx,my,mh);shadow(px,py,ph);
      const m=F(mx,my-M*.018*u,mh,{L:.35+.35*u,R:1.14+.38*u,head:[.08,4,-7],legL:.14,legR:-.16,wing:-.09-.18*u,rot:.08*u,mid:.41});
      const pose={singArm:true,L:[1.05+.13*u,.55+.23*u],R:[.07,-2.8],ll:[.19,-.18],lr:[-.16,.22],
        tilt:.10,nod:-4,rot:.10*u,mid:.34,wing:.20+.10*u,wingR:.17+.15*u,tail:-.21};
      // 横の歌帯だけは相棒より奥で描く。二人の間を上へ抜けるため、ピクシーの脚の前を横断しない。
      // ピクシー本人の上へ帯を再描画しない。縦の採用済み構図は同じ順番・同じ座標。
      if(wide)line([m.mouth,[m.mouth[0]+M*.21,m.mouth[1]-.08*M],
        [px-M*.08,y-M*.34],[x,y]],1,false,1-.73*v,1.04);
      const q=P(px+M*.035*u,py-M*.052*u,ph,pose,.87);
      if(!wide){const goldRoute=[[m.mouth[0]+M*.205,m.mouth[1]+M*.125],[Math.min(q.mouth[0]-M*.34,x-M*.24),y+M*.12]];
        line([m.mouth,...goldRoute,[x,y]],1,false,1-.73*v,1.04);}
      const pinkRoute=wide?[[q.mouth[0]+M*.13,q.mouth[1]+M*.13],[x-.14*M,y+.24*M]]:[[Math.min(W*.88,q.mouth[0]+M*.26),q.mouth[1]+M*.065],[Math.min(W*.91,x+M*.26),y+M*.105]];
      line([q.mouth,...pinkRoute,[x,y]],1,true,1-.73*v,1.04);
      const e=p(3320,3810),z=M*(.10+.42*e+.18*v);
      // 二人の声が編まれている中心を最も明るくする。円の芯/光条をそれぞれ別相で重ね、
      // 役者の顔や文字が発光の下に消えないよう保護する。
      g.save();const clip=new Path2D();clip.rect(0,0,W,H);for(const f of faces)clip.rect(...f);g.clip(clip,'evenodd');
      const a=e*(.45+.50*v);
      pic('d11GoldBloom',x-z*.10,y+z*.05,z*1.45,z*1.28,{rot:t/670,a:.69*a});
      pic('d11PinkRing',x+z*.07,y-z*.03,z*1.65,z*1.13,{rot:-t/550,a:.84*a});
      pic('d11GoldRing',x,y,z*1.49,z*1.04,{rot:t/460,a:.92*a});
      heart(x,y,z,-.17-.10*v,1+.14*v);
      for(let i=0;i<7;i++){const th=i*2.399+t/520,rr=z*(.57+.12*s(t/350+i));
        pic(i%2?'d11Round':'d11Shard',x+Math.cos(th)*rr,y+s(th)*rr*.76,M*(.043+.039*(1-v)),0,{rot:th,a:.85*a});}
      spark(x-z*.20,y-z*.25,M*.29,.84*e,-.25);
      g.restore();return;
    }
    if(t<5150){ // 一撃だけ。盾で受ける→80ms圧縮静止→腕ごと押し戻す→反動で敵と盾が別軌道。
      // 4430で接触。4430〜4510はカメラ・ハート・盾・敵の姿勢を完全停止。
      // 4510で桃/金の光が一つの着弾から放射し、体の折れ→盾と敵の別軌道へ。
      const tick=Math.min(t,4430)+Math.max(0,t-4510),T=(a,b)=>E((tick-a)/(b-a)),a=T(4180,4430),
        comp=T(4320,4430)*(1-T(4430,4600)),b=T(4430,4680),fly=T(4540,5030),
        track=W*(wide?.43:.47)*E(fly/.72)*(1-.27*E((fly-.73)/.27)),
        sh=(wide?H*.94:Math.min(H*.75,W*1.36))*(1-(wide?.20:.30)*fly),
        ex=W*(wide?.793:.65)+fly*W*(wide?.98:1.25)-track,
        foot=wide?H*.992:H*.735,sy=foot-M*(wide?.42:.64)*fly,
        impact=[W*(wide?.692:.54),wide?H*.573:H*.435];
      g.save();hall(1.45+.04*b-.12*fly,wide?-.15*fly:-.04*fly,.44,.88,-.02);
      const G=A.foe,parts=X.d11HitParts,r=G&&G.r,fold=T(4430,4610)*(1-.36*fly),
        rot=.94*fly,yy=1-.07*comp;
      if(parts&&r&&fold>0){const z=Math.min(sh/r[3],W*(wide?.92:.92)/r[2],sh*1.5/r[2]),lo=-.44*fold,up=.47*fold,hx=533+383*s(lo),hy=935-383*Math.cos(lo);
        shadow(ex,sy,sh,.24);g.save();g.translate(ex,sy);g.rotate(rot);g.scale(z,z*yy);g.translate(-(r[0]+r[2]/2),-(r[1]+r[3]));
        for(let j=0;j<2;j++){const u=j?626:440,v=519,b=621,h=parts.hips[j],ax=hx+(u-533)*Math.cos(up)-(v-552)*s(up),ay=hy+(u-533)*s(up)+(v-552)*Math.cos(up),bx=533+(u-533)*Math.cos(lo)-(b-935)*s(lo),by=935+(u-533)*s(lo)+(b-935)*Math.cos(lo),ang=.5*(lo+up),co=Math.cos(ang),si=s(ang),rx=(bx-ax)/(b-v),ry=(by-ay)/(b-v);
          g.save();g.transform(co,si,rx,ry,ax-co*u-rx*v,ay-si*u-ry*v);g.drawImage(h.cv,h.x,505);g.restore();}
        g.save();g.translate(533,935);g.rotate(lo);g.translate(-533,-935);g.drawImage(parts.low,0,0,1066,1066);g.restore();g.translate(hx,hy);g.rotate(up);g.translate(-533,-552);g.drawImage(parts.high,0,0,1066,1066);g.restore();
      }else target(ex,sy,sh,{bend:-.26*fold+.10*fly,wob:.10*fly,rot,sx:1+.03*comp,sy:yy-.12*b});
      const gx=impact[0]+M*.20+W*(wide?1.19:1.43)*fly-track,gy=impact[1]-M*(wide?.50:.52)*fly,shieldSize=M*(wide?.68:.65)*(1-.18*fly),flat=1-.17*comp;
      guard(gx,gy,shieldSize,-.22+1.71*fly,flat);
      const size=M*(wide?.86:.84)*(1-.63*b),stretch=1+.15*(1-a)-.23*comp,ix=gx-shieldSize*.39*flat,iy=gy+M*.010;
      const x=ix-size*.40*stretch-M*.67*(1-a)+M*.024*comp-M*.34*b,y=iy+M*(.19*(1-a)-.12*b);
      // 丸い歌の塊を盾の縁へ。右側には盾の木目/金具と、敵の顔を残して圧力の向きを見せる。
      if(t<4510)heart(x,y,size,-.17-.09*a+.26*b,stretch);
      if(t>=4430){
        const d=Math.max(0,t-4510),burst=C(d/520),aa=(1-burst)**1.62,
          ix0=impact[0]+M*.20-M*(wide?.68:.65)*.39*(1-.17),iy0=impact[1]+M*.010;
        // 文字の位置を不変のまま、光の広がりだけを読みやすい範囲に限定。
        const fx=ix0-(wide?.07*W:0)*fly,fy=iy0-M*.10*fly;
        g.save();g.beginPath();
        if(wide)g.rect(W*.39,H*.20,W*.61,H*.80);else g.rect(0,H*.12,W,H*.56);
        g.clip();
        if(t<4510){ // 硬い隔たり、白い接触芯のみに留める。
          pic('d11GoldBloom',fx,fy,M*.25,M*.22,{rot:-.12,a:.92,op:'screen'});
          spark(fx,fy,M*.27,1,-.25);
        }else{
          const flash=win(4510,4545,4600,4715),sz=M*(.55+.96*burst),hit=1-p(4670,4995);
          // 朱いビームではなく、桃と金の同心の大きな音圧、硬い石と盾の反射。
          pic('d11PinkDust',fx-M*.05,fy+M*.07,sz*1.26,sz*1.08,{rot:-.34,a:hit*.75,op:'screen'});
          pic('d11GoldRing',fx,fy,sz*1.16,sz*.94,{rot:-.25+burst*.43,a:aa*.94,op:'screen'});
          pic('d11PinkRing',fx-M*.025,fy+M*.06,sz*1.38,sz*1.14,{rot:.36-burst*.35,a:aa*.90,op:'screen'});
          pic('d11GoldBloom',fx,fy,sz*.99,sz*.83,{rot:-.16,a:Math.max(flash,.62*aa),op:'screen'});
          pic('d11PinkBloom',fx-M*.06,fy,sz*.88,sz*.76,{rot:.58,a:Math.max(.73*flash,.50*aa),op:'screen'});
          spark(fx,fy,M*(.49+.26*burst),Math.max(flash,.82*aa),-.25);
          // 盾を覆い尽くさず、音の粒そのものが一度だけ外へ飛ぶ。
          for(let i=0;i<11;i++){const an=(i*2.399-.53),dd=M*(.12+.60*burst*(.77+(i%3)*.11));
            if(aa>.005)pic(i%2?'d11Shard':'d11Round',fx+Math.cos(an)*dd,fy+s(an)*dd+M*.14*burst*burst,M*(.036+.043*(1-burst)),0,{a:.95*aa,rot:an+.4*burst});}
        }
        g.restore();
      }
      if(t>=4510&&t<5100){
        const dt=t-4510,u=C(dt/590),scatter=1-(1-u)**2,
          size0=M*(wide?.86:.84),stretch0=.77,angle0=-.26,
          baseX=impact[0]+M*.20-M*(wide?.68:.65)*.39*.83-size0*.40*stretch0+M*.024,
          baseY=impact[1]+M*.010,unit=size0/424,ca=Math.cos(angle0),sa=Math.sin(angle0),
          bits=X.tex('d11HeartPieces')||[],fade=1-p(4820,5100);
        for(let i=0;i<bits.length;i++){
          const f=bits[i],xx=(f.x-212)*unit*stretch0,yy=(f.y-212)*unit/stretch0,
            dx=xx*ca-yy*sa,dy=xx*sa+yy*ca,ang=Math.atan2(dy,dx)+.18*Math.sin(i*3.81),
            d=M*(.26+.30*(i%4)/3)*scatter,
            w=unit*f.w*.5*stretch0,h=unit*f.h*.5/stretch0;
          let bx=baseX+dx+Math.cos(ang)*d-M*.08*scatter,by=baseY+dy+Math.sin(ang)*d+M*.16*u*u;
          // 紙や数字の領域へ飛ばさない。破片の形を矩形で切らず、軌道で余白を保つ。
          if(wide&&by-h<H*.44&&bx-w<W*.37)bx=W*.37+w;
          if(!wide&&by+h>H*.745)by=H*.745-h;
          g.save();g.globalAlpha*=fade;g.translate(bx,by);g.rotate(angle0+(i%2?1:-1)*(.7+.09*i)*scatter);
          g.scale(unit*stretch0,unit/stretch0);g.drawImage(f.cv,f.x0-f.x,f.y0-f.y);g.restore();
          // この破片から音符がはずれ、金と桃それぞれの音が違う方向へ飛ぶ。
          if(i%2===0&&u>.05){const nx=bx+Math.cos(ang+.52)*M*.13*scatter,ny=by+Math.sin(ang+.52)*M*.13*scatter;
            if((!wide||nx>W*.37||ny>H*.45)&&(wide||ny<H*.745))
              pic(i%4===0?'d11Round':'d11Shard',nx,ny,M*(.045+.023*(1-u)),0,{a:.92*fade,rot:ang+u});}
        }
      }
      // 敵の姿を最後まで追い、舞台だけの水平カットを作らない。
      if(wide&&fly>.12){g.save();g.globalAlpha=.40*(1-p(5030,5150));g.lineCap='round';
        for(let i=0;i<7;i++){const y=H*(.30+i*.08),x=ex-M*(.32+(i%3)*.14);g.strokeStyle=i%2?'#ffe4bd':'#ffcaeb';g.lineWidth=M*.004;g.beginPath();g.moveTo(Math.max(W*.40,x-M*.13),y);g.lineTo(x,y);g.stroke();}g.restore();}
g.restore();return;
    }
    if(t<6210){ // 技の余韻を相棒が受け取り、歌の輪を両者の足元へ返す。攻撃や数字を増やさない。
      const u=p(5150,5650),v=p(5560,6190),mh=M*(wide?.75:.69),ph=M*(wide?.74:.73),
        mx=W*(wide?.46:.32),px=W*(wide?.745:.67),my=H*(wide?.94:.69),py=H*(wide?.94:.79);
      hall(1.07,.01*u,.47,.32);shadow(mx,my,mh);shadow(px,py,ph);
      const m=F(mx,my-M*.032*u,mh,{L:.16+.95*u,R:.16+.85*u,legR:-.17*u,head:[-.08*u,0,-6*u],wing:-.27*u,rot:-.035,mid:.5});
      const q=P(px,py,ph,{singArm:true,L:[.92,.22],R:[.07,-2.75],wing:.08+.08*breath,tilt:-.11,tail:.22*s(t/270),ll:[.12,-.17],lr:[-.08,.15]},.92);
      // さっきの一撃の残響だけが手元に降りる。細い線を空中に残し続けない。
      const incoming=[[W*(wide?.72:.79),H*.08],[W*(wide?.61:.57),H*.04],[m.R[0]+M*.10,m.R[1]-.22*M],m.R],
        q0=at(...incoming,u),q1=at(...incoming,C(u-.135));
      if(u<.999){g.save();g.globalAlpha*=.72*(1-.5*v);g.strokeStyle='#fff0b4';g.lineWidth=M*.009;g.beginPath();g.moveTo(...q1);g.quadraticCurveTo((q0[0]+q1[0])/2+M*.018,(q0[1]+q1[1])/2,...q0);g.stroke();g.restore();pic('d11Round',...q0,M*.138,0,{rot:.27-.36*u,a:.92});}
      const receive=win(5480,5560,5650,5810);
      if(receive>0){spark(m.R[0],m.R[1],M*(.16+.07*receive),.83*receive);pic('d11Round',m.R[0],m.R[1],M*.106,0,{rot:-.06,a:receive});}
      // 相棒が技を撃つ。左手から低い旋律を放つと両者の床へ返り、攻撃や数字は生じない。
      const release=p(5660,6110),decay=1-p(6070,6210),from=[m.L[0],m.L[1]],cast=[from,[mx-M*.22,my-mh*.22],[px-.19*M,py-.03*M],[px,py-M*.010]];
      if(release>0&&decay>0){const a=at(...cast,release),b0=at(...cast,C(release-.15));
        g.save();g.globalAlpha*=decay;g.lineCap='round';g.strokeStyle='#ca915c';g.lineWidth=M*.024;g.beginPath();g.moveTo(...b0);g.quadraticCurveTo((a[0]+b0[0])/2+M*.023,(a[1]+b0[1])/2,...a);g.stroke();g.strokeStyle='#fff0c1';g.lineWidth=M*.012;g.stroke();g.restore();
        pic('d11Round',...a,M*.138,0,{rot:.12+.26*release,a:decay});spark(m.L[0],m.L[1],M*.145,.64*win(5660,5720,5770,5880));
        floor(mx,my,p(5690,6100),.76*(1-p(5900,6210)));floor(px,py,p(5970,6210),.77*(1-p(6140,6210)));}
      return;
    }
    // 結びは全身だけ。照れた顔と足の同期を一緒に見せ、二人が同じ拍から
    // 同じ舞台へ最後のデュエットの形を取る。腰以下の専用カットは使わない。
    const clock=Math.min(t,6680),T=Math.max(0,clock-6210),k=T%350/350,step=Math.sin(Math.PI*k)**2,
      turn=E((clock-6420)/260),ret=E((clock-6210)/280),h0=M*(wide?.82:.79),h1=M*(wide?.86:.83),
      x0=W*(wide?.35:.28),x1=W*(wide?.65:.705),y0=H*(wide?.956:.79),y1=H*(wide?.956:.79);
    hall(1.06-.025*turn,-.01*turn,.50,.18);
    const g0=y0+M*.004,g1=y1+M*.004,st=step*(1-turn);
    // 一方の足裏は床に残す。別の足だけが同時の拍で上がり、同じときに落ちる。
    shadow(x0,g0,h0,.58-.17*st);shadow(x1,g1,h1,.58-.17*st);
    const m=F(x0,g0+h0*.0063,h0,{L:.76+1.07*turn+.08*st,R:1.35+.38*turn,
      head:[.07-.18*turn,3,-4],wing:.08+.10*st,legL:.02+.19*st,legR:0});
    const q=P(x1,g1+h1*.003,h1,{singArm:true,L:[.88+.37*turn,.27+.48*turn],
      R:[.07+1.05*turn,-2.75+3.43*turn],ll:[.02+.16*st,-.18*st],lr:[0,0],rot:0,
      tilt:-.12+.21*turn,nod:1.3*s(clock/330),wing:-.14+.09*turn,tail:.21*s(clock/230)},.68+.20*turn);
    const ring=1-k,foot0=x0-h0*.075,foot1=x1-h1*.080;
    floor(foot0,g0,k,.92*ring*(1-turn));floor(foot1,g1,k,.92*ring*(1-turn));
    // 真下の踏む足にだけ拍の色と短い噴き上がり。光は足裏より上へ広くかぶせない。
    if(ring>.12&&turn<.99){
      const light=(x,y,pink)=>{g.save();g.translate(x,y);g.scale(1,.27);g.lineWidth=M*.011*(.4+.6*ring);g.strokeStyle=pink?'#ffb9f4':'#ffe1a0';g.globalAlpha=.92*ring*(1-turn);g.beginPath();g.ellipse(0,0,M*(.05+.15*k),M*(.05+.15*k),0,0,7);g.stroke();g.restore();
        pic(pink?'d11PinkBloom':'d11GoldBloom',x,y-M*.021,M*.118,M*.057,{a:.70*ring*(1-turn),op:'screen'});};
      light(foot0,g0,false);light(foot1,g1,true);
    }
    if(turn>.17){
      // 最後の同じ拍から、二人とも片腕を高く掲げる。手首の光は一度だけ、顔を覆わない。
      const a=E((clock-6490)/190),u=[(m.R[0]+q.handL[0])*.5,(m.R[1]+q.handL[1])*.5];
      if(a>0){g.save();g.lineWidth=M*.007;g.globalAlpha=.76*a;g.strokeStyle='#ffebbc';g.beginPath();g.moveTo(...m.R);g.quadraticCurveTo(u[0],u[1]-M*.038,...q.handL);g.stroke();g.restore();
        pic('d11Round',u[0]-M*.027,u[1]-.022*M,M*.069,0,{rot:-.22,a:.85*a});
        pic('d11Shard',u[0]+M*.035,u[1]-.031*M,M*.065,0,{rot:.14,a:.85*a});}
    }
  }
});

// d43の指揮者。元の絵を1枚の共有頂点メッシュとして動かす。
// 指揮棒・手の先・白い面・靴の革は元画素そのまま。偽の武器や顔は描かない。
const beatQuestD43ConductorWarm=(X,o)=>{
  if(!o?.im||!o.r)return null;
  const R=o.r,iw=o.im.naturalWidth||o.im.width,ih=o.im.naturalHeight||o.im.height,H=620,W=Math.max(150,Math.round(H*R[2]/R[3]));
  const canonical=/bq-blackband-conductor/i.test(o.im.src||'')&&Math.abs(iw/ih-1)<.05;
  const canvas=()=>document.createElement('canvas'),ref=canvas();ref.width=W;ref.height=H;
  const ctx=ref.getContext('2d',{willReadFrequently:true});ctx.drawImage(o.im,...R,0,0,W,H);
  let rgba;try{rgba=ctx.getImageData(0,0,W,H).data;}catch(_){return {W,H,ref,plain:true,canonical:false};}
  const C=v=>Math.max(0,Math.min(1,v)),S=(a,b,x)=>{const v=C((x-a)/(b-a));return v*v*(3-2*v);};
  const toAbs=(x,y)=>[R[0]+x*R[2]/W,R[1]+y*R[3]/H],
    fromAbs=(x,y)=>[(x-R[0])*W/R[2],(y-R[1])*H/R[3]],
    ds=(x,y,ax,ay,bx,by)=>{const dx=bx-ax,dy=by-ay,r=C(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy));return Math.hypot(x-ax-r*dx,y-ay-r*dy);},
    near=(x,y,ax,ay,bx,by,lo,hi)=>1-S(lo,hi,ds(x,y,ax,ay,bx,by));
  const weights=(u,v)=>{
    if(!canonical){const nx=u/W,ny=v/H;return [1-S(.47,.76,ny),1-S(.48,.55,nx),S(.45,.52,nx),1-S(.29,.48,ny),S(.64,.93,ny)*(1-S(.40,.55,nx)),S(.64,.93,ny)*S(.45,.60,nx),0];}
    const [x,y]=toAbs(u,v),L=Math.max(
      near(x,y,529,423,438,360,66,120),
      near(x,y,438,360,464,242,70,118),
      near(x,y,464,242,529,180,62,106),
      near(x,y,475,218,704,91,21,58)
    )*S(32,112,Math.hypot(x-529,y-423)),
      RR=Math.max(near(x,y,821,491,985,493,63,120),near(x,y,985,493,1094,440,62,115))*S(36,120,Math.hypot(x-821,y-491)),
      face=(1-S(142,205,Math.abs(x-686)))*(1-S(431,500,y))*(1-L),
      l=S(850,1165,y)*(1-S(600,690,x)),r=S(850,1165,y)*S(650,720,x),
      cape=S(605,960,y)*Math.max(1-S(370,492,x),S(880,1040,x));
    return [1-S(630,899,y),L,RR,face,l,r,cape];
  };
  const xs=[],ys=[];for(let x=0;x<W;x+=16)xs.push(x);xs.push(W);for(let y=0;y<H;y+=16)ys.push(y);ys.push(H);
  const vertices=[];for(const y of ys)for(const x of xs)vertices.push([x,y,weights(x,y)]);
  const tri=[],n=xs.length;for(let j=0;j<ys.length-1;j++)for(let i=0;i<xs.length-1;i++){
    let on=false;for(let y=Math.max(0,ys[j]-1);y<=Math.min(H-1,ys[j+1]+1)&&!on;y++)for(let x=Math.max(0,xs[i]-1);x<=Math.min(W-1,xs[i+1]+1);x++)if(rgba[(y*W+x)*4+3]){on=true;break;}
    if(!on)continue;const a=j*n+i,b=a+1,c=a+n,d=c+1;tri.push(a,b,d,a,d,c);
  }
  const mark=canonical?{face:fromAbs(683,340),batonTip:fromAbs(704,92),handL:fromAbs(478,214),handR:fromAbs(1091,441),ankleL:fromAbs(495,1211),ankleR:fromAbs(755,1216),footL:fromAbs(477,1301),footR:fromAbs(807,1289),waist:fromAbs(695,690)}:
    {face:[W*.5,H*.27],batonTip:[W*.78,H*.33],handL:[W*.28,H*.43],handR:[W*.76,H*.49],ankleL:[W*.40,H*.89],ankleR:[W*.61,H*.89],footL:[W*.37,H*.98],footR:[W*.63,H*.98],waist:[W*.5,H*.57]};
  return {W,H,ref,canvas,vertices,tri,points:vertices.map(()=>[0,0,0,0]),tex:new Map(),surf:canvas(),buffer:null,canonical,weights,toAbs,fromAbs,mark,safe:new Map()};
};
const beatQuestD43ConductorPose=(rig,o={})=>{
  if(rig.plain)return (u,v,w,out=[])=>{out[0]=u;out[1]=v;return out;};
  const q=(v,m)=>Math.round(Math.max(-m,Math.min(m,Number(v)||0))*34)/34,
    p={bend:q(o.bend,.58),arm:q(o.arm,.92),free:q(o.free,.50),nod:q(o.nod,.21),tie:q(o.tie,1),kick:q(o.kick,1),cape:q(o.cape,1)},
    key=Object.values(p).join(':');
  const rot=(x,y,cx,cy,a)=>{const u=x-cx,v=y-cy;return [u*(Math.cos(a)-1)-v*Math.sin(a),u*Math.sin(a)+v*(Math.cos(a)-1)];};
  const build=(gain,armGain)=>(u,v,w,out=[])=>{
    const [upper,L,R,head,l,r,cape]=w,{W,H,canonical}=rig;
    let x=u,y=v;const at=rig.fromAbs;
    if(canonical){
      const left=at(529,423),right=at(821,491),neck=at(685,417),waist=at(695,690),
        a=rot(x,y,...left,p.arm*armGain),b=rot(x,y,...right,p.free*gain),d=rot(x,y,...neck,p.nod*gain);
      x+=a[0]*L+b[0]*R+d[0]*head+gain*W*(.036*p.tie*(l-r)+.022*p.kick*r);
      y+=a[1]*L+b[1]*R+d[1]*head-gain*H*.048*Math.max(0,p.kick)*r;
      const c=rot(x,y,...waist,p.bend*gain);
      x+=c[0]*upper+gain*W*.032*p.cape*cape;
      y+=c[1]*upper-gain*H*.024*Math.abs(p.cape)*cape;
    }else{
      const a=rot(x,y,W*.31,H*.45,p.arm*armGain*.45),b=rot(x,y,W*.73,H*.46,p.free*gain*.45),
        d=rot(x,y,W*.5,H*.55,p.bend*gain);
      x+=a[0]*L+b[0]*R+d[0]*upper+gain*W*.035*p.tie*(l-r);
      y+=a[1]*L+b[1]*R+d[1]*upper-gain*H*.035*Math.max(0,p.kick)*r;
    }
    out[0]=x;out[1]=y;return out;
  };
  let ok=rig.safe.get(key);
  if(!ok){const vv=rig.d43XY||(rig.d43XY=new Float32Array(rig.vertices.length*2)),ds=rig.d43Det||(rig.d43Det=rig.tri.flatMap((_,i)=>{if(i%3!==0)return [];const [a,b,c]=rig.tri.slice(i,i+3).map(j=>rig.vertices[j]);return [(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])];}));
    const score=(fun)=>{const tmp=[0,0];for(let i=0;i<rig.vertices.length;i++){const [x,y,w]=rig.vertices[i];fun(x,y,w,tmp);vv[2*i]=tmp[0];vv[2*i+1]=tmp[1];}
      let min=Infinity;for(let i=0;i<rig.tri.length;i+=3){const a=2*rig.tri[i],b=2*rig.tri[i+1],c=2*rig.tri[i+2],D=ds[i/3];if(Math.abs(D)<1e-8)continue;
        const d=(vv[b]-vv[a])*(vv[c+1]-vv[a+1])-(vv[b+1]-vv[a+1])*(vv[c]-vv[a]);min=Math.min(min,d/D);}
      return min;};
    let gain=1,armGain=1,val=score(build(gain,armGain));
    for(let i=0;i<8&&val<.09;i++){armGain*=.74;gain*=.92;val=score(build(gain,armGain));}
    for(let i=0;i<7&&val<.09;i++){gain*=.70;armGain*=.70;val=score(build(gain,armGain));}
    if(val<.09){gain=0;armGain=0;val=1;}
    ok=[gain,armGain,val];if(rig.safe.size>360)rig.safe.delete(rig.safe.keys().next().value);rig.safe.set(key,ok);
  }
  return build(ok[0],ok[1]);
};
const beatQuestD43ConductorKit=K=>(x,y,h,o={})=>{
  const {g,X,A}=K;if(!(h>0)||!A.foe?.im)return null;
  const rig=X.d43Enemy||(X.d43Enemy=beatQuestD43ConductorWarm(X,A.foe));if(!rig)return null;
  const z=h/rig.H,rot=o.rot||0,mid=h*(o.mid||0),G=g.getTransform(),inv=G.inverse(),sx=o.sx||1,sy=o.sy||1,
    level=Math.max(144,Math.min(672,Math.round(h*Math.max(Math.hypot(G.a,G.b)*Math.abs(sx),Math.hypot(G.c,G.d)*sy)/48)*48));
  const pose=beatQuestD43ConductorPose(rig,o);
  g.save();g.globalAlpha*=o.a==null?1:Math.max(0,Math.min(1,o.a));g.translate(x,y-mid);g.rotate(rot);g.translate(0,mid);g.scale((o.flip?-1:1)*sx*z,sy*z);g.translate(-rig.W/2,-rig.H);
  if(!o.markOnly){
    if(rig.plain)g.drawImage(rig.ref,0,0,rig.W,rig.H);
    else{const key=level+':'+Object.values({bend:o.bend,arm:o.arm,free:o.free,nod:o.nod,tie:o.tie,kick:o.kick,cape:o.cape}).map(v=>Math.round((Number(v)||0)*34)).join(':');
      if(rig.frameKey!==key){rig.frame=beatQuestKuromyPaint(rig,pose,beatQuestKuromyMip(rig,level,''),level);rig.frameKey=key;}
      g.drawImage(...rig.frame);}
  }
  const T=inv.multiply(g.getTransform()),point=(u,v)=>{const [a,b]=pose(u,v,rig.weights?rig.weights(u,v):[]);return [T.a*a+T.c*b+T.e,T.b*a+T.d*b+T.f];},m=Object.fromEntries(Object.entries(rig.mark||{face:[rig.W*.5,rig.H*.3],batonTip:[rig.W*.75,rig.H*.35],handL:[rig.W*.25,rig.H*.45],handR:[rig.W*.75,rig.H*.45],ankleL:[rig.W*.4,rig.H*.92],ankleR:[rig.W*.6,rig.H*.92],footL:[rig.W*.37,rig.H*.99],footR:[rig.W*.63,rig.H*.99]}).map(([k,v])=>[k,point(...v)]));
  g.restore();return m;
};
// d43 いたずら大作戦（ゴースト × クロミー）
// 支援専用。敵が空振りするだけで直接ダメージ/追撃/追加の効果はない。
// 紐→鈴→足元→粉→月夜の書割→空振り→板と支え→お互いを指す。顔を描き直さない。
// 後で正式な透過シートの実矩形を登録する。原画を含む共通シートは変更しない。
const BEAT_QUEST_D43_PROP_RECTS=Object.fromEntries(Object.entries({board:[8,8,480,760],bag:[500,8,212,268],bell:[724,8,118,260],knot:[854,8,156,152],bagOpen:[500,294,315,202],rope:[826,294,212,137],untied:[500,510,146,160],flour:[665,510,108,75]}).map(([k,r])=>[k,r.map((v,i)=>v/(i%2?776:1046))]));
const beatQuestD43PropArt=Q=>{
 const pick=(name)=>{const im=Q.sheet('sc:d43Props'),r=BEAT_QUEST_D43_PROP_RECTS[name];if(!im||!r)return null;
   const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;
   const [x,y,w,h]=r.map((v,i)=>i%2?v*ih:v*iw),ww=Math.max(2,Math.round(w)),hh=Math.max(2,Math.round(h));
   return Q.make(ww,hh,g=>g.drawImage(im,x,y,w,h,0,0,ww,hh));
 };
 return { ...beatQuestFloatArt(Q,0,'Ghost',['im']),
  d43Backstage:()=>Q.sheet('sc:d43Backstage'),
  d43Board:()=>pick('board'),d43Bell:()=>pick('bell'),d43Bag:()=>pick('bag'),d43BagOpen:()=>pick('bagOpen'),
  d43Rope:()=>pick('rope'),d43Untied:()=>pick('untied'),d43Knot:()=>pick('knot'),d43Flour:()=>pick('flour') };
};
const BEAT_QUEST_SCENE_D43=Object.freeze({
 flow:[[0,650,0],[650,1150,1],[1150,1500,2],'N',[1500,6500],[6500,8600,3]],
 again:[0,8600],key:[4450,6300],hits:[],
 num:()=>[.5,-2],
 se:[[350,'mb-p-hover',-8],[1020,'mb-p-step',-8],[1750,'mb-p-cloth',-8],[2110,'mb-p-snapf',-6],[2640,'mb-p-bell',-4],[2990,'mb-p-squeak',-6],[3270,'mb-p-step',-5],[3500,'mb-p-thud-l',-5],[3610,'mb-p-gust-l',-6],[4300,'mb-p-tense',-8],[5050,'mb-p-swing-xl',-3],[5430,'mb-p-thud-l',-6],[5540,'mb-p-cloth',-7],[5830,'mb-p-pop',-7],[6810,'mb-p-step',-8],[7140,'mb-p-giggle',-7],[7450,'mb-p-piko',-7]],
 stage:{sheets:['sc:d43Backstage','sc:d43Props','light'],
   tex:['Ghost-im','d43Backstage','d43Board','d43Bell','d43Bag','d43BagOpen','d43Rope','d43Untied','d43Knot','d43Flour'],
   team:[[],[]],foe:[],make:beatQuestD43PropArt,
   warm:(X,A)=>[()=>beatQuestKuromyWarm(X,A.team[1].art),()=>{X.d43Enemy=beatQuestD43ConductorWarm(X,A.foe);}]},
 draw(K0,t){
  const K=beatQuestStageKit(K0),{g,A,X,W,H,wide,pic}=K,{float}=beatQuestFloatKit(K),Q=beatQuestD12Kuromy(K),F=beatQuestD43ConductorKit(K),
    M=Math.min(W,H),C=v=>Math.max(0,Math.min(1,v)),E=v=>{v=C(v);return v*v*(3-2*v);},p=(a,b)=>E((t-a)/(b-a)),L=(a,b,u)=>a+(b-a)*u,pi=Math.PI,
    qq=(x,y,h,o={})=>Q(A.team[1].art,x,y,h,o),rnd=i=>{const v=Math.sin(i*127.137+83.01)*43758.5453;return v-Math.floor(v);},
    shadow=(x,y,h,a=.45)=>{g.save();g.translate(x,y);g.scale(h*.37,h*.065);const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,'rgba(20,8,9,'+a+')');r.addColorStop(.52,'rgba(20,8,9,'+a*.48+')');r.addColorStop(1,'rgba(20,8,9,0)');g.fillStyle=r;g.fillRect(-1,-1,2,2);g.restore();};
  const hall=(zoom=1,pan=.5,dim=0)=>{
    const im=X.tex('d43Backstage');if(!im)return;
    const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height,z=Math.max(W/iw,H/ih)*zoom,
      sw=iw*z,sh=ih*z,dx=Math.max(W-sw,Math.min(0,W*.5-iw*pan*z)),dy=Math.max(H-sh,Math.min(0,(H-sh)*.62));
    g.drawImage(im,dx,dy,sw,sh);
    if(dim>.001){g.fillStyle='rgba(20,9,22,'+dim+')';g.fillRect(0,0,W,H);}
  };
  const sprite=(key,x,y,h,o={})=>{const im=X.tex(key);if(!im||!(h>0))return null;
    const w=h*im.width/im.height*(o.sx||1),HH=h*(o.sy||1),px=o.px==null?.5:o.px,py=o.py==null?1:o.py;
    g.save();g.globalAlpha*=o.a==null?1:o.a;g.translate(x,y);g.rotate(o.rot||0);g.scale(o.flip?-1:1,1);g.drawImage(im,-w*px,-HH*py,w,HH);g.restore();
    const rot=o.rot||0,pt=(u,v)=>{const a=(u-px)*w,b=(v-py)*HH;return [x+a*Math.cos(rot)-b*Math.sin(rot),y+a*Math.sin(rot)+b*Math.cos(rot)];};
    return {w,h:HH,pt};
  };
  const board=(x,y,h,rot=0,dim=0)=>{shadow(x+h*.075,y,h,.58);const r=sprite('d43Board',x,y,h,{rot,px:.5,py:1});if(dim&&r){/* 光の反射は元の絵に焼かず、色は保つ */}return r;};
  const ghost=(x,y,h,o={})=>{shadow(x,y+h*.075,h,.32);float('Ghost',x,y,h,{skin:'im',hat:true,rot:o.rot||0,tail:o.tail||0,nod:o.nod||0,hatQ:o.hatQ||0,hatY:0,L:o.L||[281,727],R:o.R||[746,722],wink:o.wink||[0,0],open:o.open||0});
    const Fm=beatQuestFloatForms.Ghost,k=h/1024,ax=Fm.w/1024,rot=o.rot||0,point=([u,v])=>{const a=(u-Fm.mid)*ax*k,b=(v-1024)*k;return [x+a*Math.cos(rot)-b*Math.sin(rot),y+a*Math.sin(rot)+b*Math.cos(rot)];};
    return {L:point(o.L||[281,727]),R:point(o.R||[746,722]),face:point([505,437])};};
  const ghostHand=(x,y,h,tx,ty,rot=0)=>{const Fm=beatQuestFloatForms.Ghost,k=h/1024,ax=Fm.w/1024,dx=tx-x,dy=ty-y;
    return [Math.max(80,Math.min(910,(dx*Math.cos(rot)+dy*Math.sin(rot))/(ax*k)+Fm.mid)),Math.max(245,Math.min(845,(-dx*Math.sin(rot)+dy*Math.cos(rot))/k+1024)),.15];};
  const QB=(x,y,h,pose={})=>{shadow(x,y,h,.49);return qq(x,y,h,{mid:.23,...pose});};
  const enemyMark=(x,y,h,pose={})=>{const m=F(x,y,h,{mid:.14,...pose,markOnly:true});if(!m)return {m,y};
    const dy=y-Math.max(m.footL[1],m.footR[1])-h*.006;return {m:F(x,y+dy,h,{mid:.14,...pose,markOnly:true}),y:y+dy};};
  const EF=(x,y,h,pose={})=>{const {m,y:fy}=enemyMark(x,y,h,pose);shadow(x,pose.floor||y,h,.56);return F(x,fy,h,{mid:.14,...pose});};
  const baseQ={lean:0,parasol:.06,reach:0,ears:.35,step:0,tail:.08,rot:0,mid:.23,paw:0};
  const baseE={bend:0,arm:0,free:0,nod:0,tie:0,kick:0,cape:0,rot:0,mid:.14};
  const drawRope=(en,amount=1)=>{
    if(!en||amount<.005)return;const a=en.ankleL,b=en.ankleR,dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy),ang=Math.atan2(dy,dx),x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;
    const im=X.tex('d43Knot'),curve=X.tex('d43Rope');if(!im||!curve)return;
    // 実の紐の曲線を左右の靴の幅に合わせ、革の靴を結び目と一続きに見せる。
    const span=d*1.24+M*.022,h=Math.max(M*.035,d*.39),actualW=h*curve.width/curve.height;
    sprite('d43Rope',x,y-M*.005,h,{rot:ang,px:.5,py:.48,sx:span/actualW,a:amount});
    if(amount>.80){sprite('d43Rope',a[0],a[1]-M*.003,M*.047,{rot:ang+.05,px:.48,py:.53,sx:.63,a:amount});
      sprite('d43Rope',b[0],b[1]-M*.003,M*.047,{rot:ang-.05,px:.48,py:.53,sx:.63,a:amount,flip:true});}
    sprite('d43Knot',x,y-M*.008,Math.max(M*.083,d*.65),{rot:ang,px:.5,py:.38,a:Math.min(1,amount*3)});
  };
  const bell=(x,y,h,move=0)=>{
    const r=sprite('d43Bell',x,y,h,{rot:move,px:.50,py:.05});return r?.pt(.50,.86)||[x,y+h*.81];};
  const bellWaves=(x,y,u)=>{if(u<=0||u>=1)return;g.save();g.translate(x,y);g.globalAlpha=(1-u)*.78;g.strokeStyle='#f8d49c';g.lineWidth=M*.0035;
    for(const k of [-1,1])for(let i=0;i<2;i++){const r=M*(.034+.030*i+.050*u);g.beginPath();g.ellipse(k*M*.033,0,r,r*.87,0,k<0?2.56:-.58,k<0?3.72:.58);g.stroke();}g.restore();};
  const loose=(x,y,h,rot=0,a=1)=>sprite('d43Untied',x,y,h,{rot,px:.5,py:.4,a});
  const laceLine=(a,b,alpha)=>{
    const im=X.tex('d43Rope');if(!im||alpha<=.001)return;const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
    if(d<M*.008)return;
    // atlasの曲線は右端が上、左端が下にある。原画の両端を握り/靴へ正確に変換する。
    const x0=im.width*.045,y0=im.height*.865,x1=im.width*.957,y1=im.height*.122,ux=x1-x0,uy=y1-y0,k=d/Math.hypot(ux,uy);
    g.save();g.globalAlpha*=alpha;g.translate(a[0],a[1]);g.rotate(Math.atan2(dy,dx));g.scale(k,Math.max(.25,Math.min(k*.72,.60)));g.rotate(-Math.atan2(uy,ux));g.drawImage(im,-x0,-y0);g.restore();
  };
  const bag=(x,y,h,roll=0,open=false)=>{
    shadow(x,y,h,.44);return sprite(open&&X.tex('d43BagOpen')?'d43BagOpen':'d43Bag',x,y,open?h*.68:h,{rot:open?roll*.08:roll,px:.5,py:1});};
  const flour=(x,y,h,power,age=0)=>{
    if(power<=0)return;const im=X.tex('d43Flour');if(im){sprite('d43Flour',x,y,h*(.31+.10*power),{a:.92,px:.5,py:.83,sx:1.25});}
    if(age>0&&age<1){g.save();g.globalAlpha=(1-age)*.82;for(let i=0;i<12;i++){
      const angle=-.25-2.65*rnd(i+1),k=M*(.08+.28*age)*(.45+.55*rnd(i+50)),px=x+Math.cos(angle)*k,py=y+Math.sin(angle)*k*.72+M*.08*age*age,
        ss=M*(.008+.017*rnd(i+77))*(1-age*.50);
      if(im){
        g.save();g.translate(px,py);g.rotate(i*1.7+age*2.1);g.drawImage(im,-ss,-ss*.63,ss*2,ss*1.26);g.restore();}
      else{const c=g.createRadialGradient(px,py,0,px,py,ss);c.addColorStop(0,'rgba(242,216,159,.68)');c.addColorStop(1,'rgba(232,192,130,0)');g.fillStyle=c;g.fillRect(px-ss,py-ss,2*ss,2*ss);}
    }g.restore();}
  };
  const support=(x,y,h,v)=>{
    if(v<.001)return;g.save();g.translate(x,y);g.scale(1,.23);const r=h*.57,q=g.createRadialGradient(0,0,r*.18,0,0,r);
    q.addColorStop(0,'rgba(255,226,120,0)');q.addColorStop(.72,'rgba(245,216,122,'+v*.12+')');q.addColorStop(.88,'rgba(255,227,134,'+v*.53+')');q.addColorStop(1,'rgba(255,227,134,0)');g.fillStyle=q;g.fillRect(-r,-r,r*2,r*2);g.restore();};
  const defaultLayout=()=>wide?{gx:W*.157,gy:H*.88,gh:M*.52,qx:W*.389,qy:H*.92,qh:M*.58,ex:W*.663,ey:H*.89,eh:M*.67,bx:W*.853,by:H*.888,bh:M*.76,lx:W*.079,ly:H*.25,lh:M*.143,sx:W*.795,sy:H*.939,sh:M*.13}:
    {gx:W*.23,gy:H*.846,gh:M*.53,qx:W*.729,qy:H*.866,qh:M*.61,ex:W*.286,ey:H*.56,eh:M*.54,bx:W*.746,by:H*.595,bh:M*.71,lx:W*.095,ly:H*.245,lh:M*.141,sx:W*.66,sy:H*.635,sh:M*.115};
  const Z=defaultLayout();
  if(t<1500){ // 舞台裏の全景。鈴と月夜の板、こそこそ入る二人。
    const u=p(100,920),v=p(820,1500),clock=t,ascend=wide?0:p(990,1500);
    hall(1,.50,.025);
    board(Z.bx,Z.by,Z.bh);bell(Z.lx,Z.ly,Z.lh);
    EF(Z.ex+M*.115*ascend,Z.ey,Z.eh,{...baseE,nod:.03*Math.sin(clock/350)});
    bag(Z.sx,Z.sy,Z.sh);
    const gx=wide?Z.gx-M*.04*(1-u):L(Z.gx-M*.04*(1-u),W*.17,ascend),
      gy=wide?Z.gy-M*.045*u:L(Z.gy-M*.045*u,H*.47,ascend),gh=L(Z.gh,M*.41,ascend);
    ghost(gx,gy,gh,{rot:.035*u,tail:.14*Math.sin(clock/210),nod:.035*Math.sin(clock/270),L:[275,690],R:[L(746,875,v),L(721,596,v),.12],wink:[0,.4*p(570,680)*(1-p(730,880))]});
    QB(Z.qx+M*(wide?.047:-.031)*v,Z.qy-M*.02*v,Z.qh,{...baseQ,lean:wide?.42*v:-.40*v,parasol:-.4*v,reach:.14*v,step:.6*v,ears:.38*v,rot:(wide?.055:-.045)*v});
    return;
  }
  if(t<2500){ // 実手と二つの靴。最初の輪→二つ目→結び目が締まる。
    const u=p(1500,1830),v=p(1830,2150),back=p(2140,2490),tie=p(1930,2140),
      close=t>=1780&&t<2220,
      ex=W*(wide?(close?.704:.675):(close?.465:.46)),ey=H*(wide?(close?.863:.81):(close?.638:.60)),
      eh=M*(wide?(close?.78:.69):(close?.66:.64)),gx=W*(wide?.135:.17),gy=wide?H*.88:L(H*.47,H*.366,p(1500,2470)),gh=M*(wide?(close?.45:.51):.41),
      bx=W*(wide?.878:.792),by=H*(wide?.895:.624),bh=M*(wide?(close?.79:.77):(close?.68:.67)),qh=M*(wide?(close?.77:.65):(close?.61:.61));
    hall(wide?(close?1.18:1.09):(close?1.12:1.045),wide?.55:.55,.075);
    board(bx,by,bh);bell(Z.lx,Z.ly,Z.lh);
    const en=EF(ex,ey,eh,{...baseE,tie:.40*tie,arm:-.14,nod:.07,free:-.16});
    bag(Z.sx,Z.sy,Z.sh);
    const a=en.ankleL,b=en.ankleR,mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],
      tip=[L(a[0]-M*.045,a[0]+M*.010,v),L(a[1]-M*.008,a[1]+M*.008,v)],
      pose={...baseQ,lean:.59+.20*u,parasol:-.68+.20*v,reach:.95,ears:.4,step:.10,rot:.13-.08*back,mid:.16,paw:.05};
    const qm=qq(0,0,qh,{...pose,markOnly:true}),r=qm?.R||[qh*.09,-qh*.48],
      // ひもを持つ手は靴の左側で引く。靴自体を傘や相棒の胴で覆わない。
      gx0=W*(wide?(close?.438:.45):(close?.262:.281))+M*.016*u-M*(wide?.055:.017)*back,
      gy0=wide?H*(close?.935:.924):H*(.934+.008*back);
    ghost(gx,gy-M*(wide?.10:0),gh,{rot:.03,nod:-.055,tail:.12*Math.sin(t/135),L:[245,730],R:[880,591,.20],open:.18*(1-u)});
    const got=QB(gx0,gy0,qh,pose);
    if(tie<.99&&got){
      // まず手から左靴へ、次に右靴へ。紐は手と靴の間の空間にしか置かない。
      if(u>.12){
        const end=[L(a[0],b[0],v),L(a[1],b[1],v)],alpha=(1-tie)*u;
        if(wide)laceLine(got.R,end,alpha);
        else{
          const elbow=[Math.max(got.R[0]+M*.19,(got.face?.[0]||gx0)+M*.20),got.R[1]-M*.01];
          laceLine(got.R,elbow,alpha);laceLine(elbow,end,alpha);
        }
      }
      if(t<1790)loose(got.R[0]-M*.011,got.R[1]+M*.015,M*(.115+.035*u),.27-.50*v,1-tie);
    }
    if(tie>0)drawRope(en,tie);
    return;
  }
  if(t<2950){ // 鈴だけに視線を寄せる。ゴーストが実の丸い手で一度鳴らす。
    const val=p(2500,2640)*(1-p(2640,2840)),q=C((t-2640)/390),
      gx=W*(wide?.202:.17)-(wide?M*.0165*val:0),gy=wide?H*.926-M*.035*val:L(H*.366,H*.455,p(2770,2950))-M*.015*val,gh=M*(wide?.71:.41),
      lx=wide?W*.202-M*.294:Z.lx,ly=wide?H*.31:Z.ly,lh=wide?M*.185:Z.lh,
      ex=W*(wide?.668:.423),ey=H*(wide?.88:.587),eh=M*(wide?.66:.56),qx=W*(wide?.43:.745),qy=H*(wide?.934:.914),qh=M*(wide?.57:.66);
    hall(wide?1.115:1.10,wide?.43:.42,.035);board(W*(wide?.865:.765),H*(wide?.88:.565),M*(wide?.77:.68));
    const en=EF(ex,ey,eh,{...baseE,tie:1,nod:.18*p(2640,2880),free:-.13*val});drawRope(en,1);
    bag(W*(wide?.80:.65),H*(wide?.931:.606),M*.12);
    QB(qx,qy,qh,{...baseQ,lean:-.24,parasol:.16,ears:.27});
    const tilt=t>=2640?.47*Math.sin(q*pi*1.85)*(1-q):0,bpt=[lx-lh*.73*Math.sin(tilt),ly+lh*.81*Math.cos(tilt)],
      aimed=ghostHand(gx,gy,gh,bpt[0]+M*.024,bpt[1]-lh*.09,-.015),hand=[L(281,aimed[0],val),L(727,aimed[1],val),.06];
    ghost(gx,gy,gh,{rot:-.015,nod:.04*val,tail:.12*Math.sin(t/190),L:hand,R:[783,613,.16],wink:[0,.46*val],open:.03});
    bell(lx,ly,lh,tilt);if(t>=2640)bellWaves(bpt[0],bpt[1]-lh*.42,q);
    return;
  }
  if(t<4080){ // 鈴が鳴った後、結んだ足に気づく→よろける→袋を蹴って粉が出る。
    const ring=0,wave=1,
      notice=p(2660,3000),stumble=p(3030,3440),recover=p(3490,4030),kick=p(3220,3480)*(1-p(3490,3760)),
      roll=p(3470,3790),fl=C((t-3500)/480);
    const ex=W*(wide?.628:.427)+M*(wide?.045:.04)*stumble-M*.075*recover,
      ey=H*(wide?.920:.644)-M*.025*kick,eh=M*(wide?.80:.79),bx=W*(wide?.864:.78),by=H*(wide?.89:.602),bh=M*(wide?.78:.69);
    hall(wide?1.12:1.065,wide?.56:.56,.025+.09*stumble*(1-recover));board(bx,by,bh);
    const descend=p(2950,3540),gx=wide?W*.145:L(W*.17,W*.195,descend),gy=wide?H*.88:L(H*.455,H*.919,descend),
      gh=wide?M*.49:L(M*.41,M*.47,descend),bh0=wide?M*.145:Z.lh,
      lx=wide?W*.075:Z.lx,ly=wide?H*.25:Z.ly;
    const bellTip=bell(lx,ly,bh0,.44*Math.sin(C((t-2640)/430)*pi*2.15)*(1-wave));
    if(t>=2640)bellWaves(bellTip[0],bellTip[1]-bh0*.42,wave);
    const gl=ghostHand(gx,gy,gh,...bellTip,.025),hands=[L(249,gl[0],ring),L(710,gl[1],ring),.1],
      ghostPose={rot:.025,tail:.13*Math.sin(t/160),nod:.045*notice,L:hands,R:[L(833,746,notice),L(535,720,notice),.1],wink:[0,.66*ring],open:.08};
    if(wide)ghost(gx,gy,gh,ghostPose);
    const pose={...baseE,nod:.19*notice-.19*recover,bend:.25*notice+.24*stumble-.24*recover,arm:-.12*notice+.40*stumble-.20*recover,free:.26*notice-.25*stumble,
      tie:1,kick,cape:.88*stumble-.60*recover,rot:-.09*notice+.31*stumble-.19*recover,mid:.14};
    const en=EF(ex,ey,eh,pose);drawRope(en,1);
    // 粉袋の接触は蹴る足先の実座標で置く。飛ぶのは粉と袋だけ。
    const hitEX=W*(wide?.628:.427)+M*(wide?.045:.04),hitEY=H*(wide?.920:.644)-M*.025,
      hp={...baseE,nod:.19,bend:.49,arm:.28,free:.01,tie:1,kick:1,cape:.88,rot:.22,mid:.14},
      ek=enemyMark(hitEX,hitEY,eh,hp).m,target=ek?.footR||[Z.sx,Z.sy],
      sx=target[0]+M*.031+M*.11*roll,
      sy=H*(wide?.935:.674),sh=M*(wide?.17:.145);
    if(t>=3500)flour(sx-M*.044,sy,M*.21,Math.max(.05,roll),fl);
    bag(sx,sy,sh,-1.22*roll,t>=3520);
    if(kick>.08){g.save();g.globalAlpha=kick*.40;g.strokeStyle='#e6ca9a';g.lineWidth=M*.006;for(let i=0;i<2;i++){g.beginPath();g.ellipse(target[0]-M*.024*i,target[1]-M*.055*i,M*.082,M*.032,-.35,0,1.8);g.stroke();}g.restore();}
    const qx=W*(wide?.354:.753)+M*(wide?-.035:.004)*stumble,qy=H*(wide?.93:.932);
    if(!wide)ghost(gx,gy,gh,ghostPose);
    QB(qx,qy,M*(wide?.51:.51),{...baseQ,lean:-.4*notice,parasol:.36*stumble,reach:-.15,ears:.48*notice,step:-.44*recover,rot:-.04*notice,paw:.08*stumble});
    return;
  }
  if(t<6500){ // 誘われて空振り。板と支えははっきり見せ、味方には一切命中しない。
    const strike=5430,clock=Math.min(t,strike)+Math.max(0,t-strike-80),at=(a,b)=>E((clock-a)/(b-a)),
      look=at(4080,4730),rush=at(4810,strike),flinch=at(strike,5690),back=at(5680,6410),
      swing=at(4950,strike),recoil=at(strike,5730),hitshake=at(strike,5530)*(1-at(5530,5960));
    const bx=W*(wide?.855:.757),by=H*(wide?.948:.686),bh=M*(wide?.885:.76),ey=H*(wide?.941:.648),eh=M*(wide?.77:.74),
      boardImage=X.tex('d43Board'),bw=bh*(boardImage?boardImage.width/boardImage.height:.70),
      hitX=bx-bw*.14,
      makePose=(q,br=0)=>({...baseE,bend:.06+.35*q-.18*br,arm:-.34+1.10*q-.54*br,free:.18-.45*q+.17*br,nod:.03+.15*q-.17*br,tie:1,kick:.50*q*(1-br),cape:.92*q-.70*br,rot:.01+.49*q-.50*br,mid:.14}),
      hitPose=makePose(1,0),ht=F(0,0,eh,{...hitPose,markOnly:true}),
      hitRoot=hitX-(ht?.batonTip[0]||eh*.40),baseX=W*(wide?.578:.405),
      rawX=L(baseX,hitRoot,rush)-M*(wide?.23:.135)*recoil+M*.045*back,
      x=wide?rawX:L(rawX,Math.max(rawX,W*.354),recoil),y=ey-M*.112*Math.sin(rush*pi)+M*.013*flinch*(1-back),
      pose=makePose(swing,Math.max(recoil,back)),tilt=-.24*hitshake*Math.sin((clock-strike)*.020),dim=.12*(1-look)+.035;
    hall(wide?1.115+.05*rush:1.065+.035*rush,wide?.57:.59,dim);const boardSlide=M*(wide?.12:.28)*Math.max(0,Math.sin(tilt));const B=board(bx-boardSlide,by,bh,tilt);
    // 足元の粉と袋は同じ部屋に残る。画面外へ瞬間移動させない。
    flour(W*(wide?.66:.42),H*(wide?.938:.67),M*.19,.65);bag(W*(wide?.74:.54),H*(wide?.944:.68),M*.13,-1.12,true);
    bell(Z.lx,Z.ly,Z.lh);
    const gx=W*(wide?.137:.211),gy=H*(wide?.865:.929),gh=M*(wide?.53:.48),qx=W*(wide?.346:.745),qy=H*(wide?.937:.936),qh=M*(wide?.56:.54);
    const en=EF(x,y,eh,{...pose,floor:ey});drawRope(en,1);
    // 割った/当てたではなく、棒が夜空絵へ空を切る。敵の両脇・味方の顔の間へ線を通さない。
    // 実の棒先と接点はmarkから求め、画面の右側だけに短い残光を置く。
    if(en&&swing>.005&&clock<5770&&en.batonTip[0]>en.face[0]+M*.035){
      const a=en.batonTip,span=M*(.105+.12*swing),alpha=(.70*(1-recoil))*(.5+.5*swing);
      if(alpha>.015){g.save();g.globalAlpha=alpha;const grad=g.createLinearGradient(a[0]-span,a[1]-span*.53,a[0],a[1]);grad.addColorStop(0,'rgba(180,224,231,0)');grad.addColorStop(.55,'rgba(192,236,240,.78)');grad.addColorStop(1,'#fff7df');g.strokeStyle=grad;g.lineWidth=M*.018;g.lineCap='round';g.beginPath();g.moveTo(Math.max(en.face[0]+M*.052,a[0]-span),a[1]-span*.53);g.quadraticCurveTo(a[0]+span*.17,a[1]-span*.39,a[0],a[1]);g.stroke();g.lineWidth=M*.005;g.strokeStyle='#fff4cd';g.stroke();g.restore();}
    }
    if(t>=strike&&t<strike+230&&en){const k=C((t-strike)/230),a=en.batonTip;g.save();g.globalAlpha=(1-k)*.74;g.strokeStyle='#fff1cb';g.lineWidth=M*.0035;
       for(let i=0;i<4;i++){const th=-1.25+i*.64;g.beginPath();g.moveTo(a[0]+Math.cos(th)*M*.015,a[1]+Math.sin(th)*M*.015);g.lineTo(a[0]+Math.cos(th)*M*(.045+.04*k),a[1]+Math.sin(th)*M*(.045+.04*k));g.stroke();}g.restore();}
    const reveal=p(5830,6370);support(gx,gy+M*.08,gh,.7*reveal);support(qx,qy,qh,.7*reveal);
    ghost(gx,gy-M*.028*Math.sin(clock/210),gh,{rot:-.045*rush+.08*back,tail:.12*Math.sin(clock/135),nod:-.04*look,L:[260,700],R:[L(840,746,back),L(542,720,back),.15],wink:[0,.42*back],open:.10*(1-back)});
    QB(qx,qy,qh,{...baseQ,lean:-.44*rush+.33*back,parasol:-.44*rush+.33*back,reach:.25,step:.30*back,ears:.43*look,rot:-.055*rush});
    return;
  }
  // 6500〜7600で二人とも相手を指す。最後の決めは明画0.8秒以上、総尺8600。
  // 3体と書割と結んだ足が画面に残る。床の輪は援護の余韻、攻撃の爆発ではない。
  const clock=Math.min(t,7520),at=(a,b)=>E((clock-a)/(b-a)),u=at(6500,6930),v=at(6930,7440),hold=at(7440,7520),
    gx=W*(wide?.183:.226)+M*(wide?.050:.010)*u,gy=H*(wide?.89:.925)-M*.024*v,gh=M*(wide?.73:.62),
    qx=W*(wide?.449:.734)-M*(wide?.032:.025)*u,qy=H*(wide?.938:.938),qh=M*(wide?.78:.72),
    ex=W*(wide?.729:.28),ey=H*(wide?.87:.58),eh=M*(wide?.61:.53),
    bx=W*(wide?.871:.754),by=H*(wide?.88:.60),bh=M*(wide?.75:.71);
  hall(1,.53,.015);board(bx,by,bh,.012);bell(Z.lx,Z.ly,Z.lh);
  flour(W*(wide?.68:.42),H*(wide?.932:.67),M*.175,.65);bag(W*(wide?.77:.54),H*(wide?.946:.67),M*.11,-1.12,true);
  const en=EF(ex,ey,eh,{...baseE,tie:1,bend:-.10,nod:-.17,arm:-.25,free:.25,cape:-.21,rot:-.075});drawRope(en,1);
  support(gx,gy+M*.06,gh,.72*u);support(qx,qy,qh,.72*u);
  // ゴーストの丸い手は相棒を指す。クロミーは握った日傘を相手の方へかたむける。
  const qpose={...baseQ,lean:-.57*v,parasol:-.94*v,reach:.12,ears:.42-.16*v,step:.15*u,tail:.14,rot:-.22*v,mid:.14},
    qm=qq(qx,qy,qh,{...qpose,markOnly:true}),target=qm?.face||[qx,qy-qh*.59],
    gpRot=L(.025,-.035,v),rr=ghostHand(gx,gy,gh,target[0]-M*.06,target[1]+M*.035,gpRot),
    gp={rot:gpRot,tail:.12-.15*v,nod:.025+.055*v,L:[L(281,235,u),L(727,650,u),-.10],R:[L(746,rr[0],v),L(722,rr[1],v),.12],wink:[0,.35*at(7080,7200)*(1-at(7260,7440))],open:.12*(1-v)};
  ghost(gx,gy,gh,gp);QB(qx,qy,qh,qpose);
 }});

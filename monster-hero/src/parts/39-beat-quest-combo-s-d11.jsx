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
const beatQuestD11SoundPin=(Q,sharp)=>Q.make(98,112,(g,w,h)=>{
 const p=new Path2D(sharp?'M48 68 L52 12 L92 25 L81 50 L66 42 L61 79 L34 102 L12 84 L27 65Z':'M54 67L59 12Q73 24 88 26Q94 41 80 52Q82 40 67 39L63 81Q62 95 48 99Q28 105 18 94Q9 77 28 68Q40 62 54 67Z');
 const c=g.createLinearGradient(25,24,75,94);for(const [at,i] of [[0,0],[.18,1],[.48,2],[.65,3],[1,4]])c.addColorStop(at,(sharp?['#ffe3fb','#fff3ff','#cb68c5','#97499c','#5d225e']:['#ffefae','#fff3c7','#f8c36a','#cc873a','#a55228'])[i]);
 g.lineJoin='round';g.lineWidth=5.7;g.strokeStyle=sharp?'#60215c':'#945122';g.fillStyle=c;g.stroke(p);g.fill(p);
 g.save();g.clip(p);g.translate(-2,-2);g.strokeStyle=sharp?'#fff0fb':'#fff4bf';g.lineWidth=5;g.stroke(p);g.restore();
});
// 低いカメラで見せる靴は、顔のついた全身を毎コマ焼き直さない。
// 色違いも同じゲームの正本画像から膝下を切り出す。上端は画面の外へ続く。
const beatQuestD11Boot=(Q,sp,side)=>{
  // 靴ごとに実画素の足裏（不透明度120以上）を記録。切り出し枠の底は地面ではない。
  const sole=cv=>{const d=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data,pts=[];
    for(let x=0;x<cv.width;x++){for(let y=cv.height-1;y>=cv.height*.65;y--){if(d[(y*cv.width+x)*4+3]>=120){pts.push([x+.5,y+.5]);break;}}}cv.d11Sole=pts;return cv;};
  if(sp==='Pixie'){
    const r=Q.tex('pixie-im');if(!r||!r.source)return null;
    const x=side?591:463, y=833,w=111,h=284;
    return sole(Q.make(w,h,g=>g.drawImage(r.source,r.ox+r.register[0]-x,r.oy+r.register[1]-y,r.register[2],r.register[3])));
  }
  const o=Q.team[1]&&Q.team[1].art;if(!o||!o.r||!o.im)return null;
  const B=BEAT_QUEST_RIG_MIA.box,r=o.r,iw=o.im.naturalWidth||o.im.width,ih=o.im.naturalHeight||o.im.height,
    zx=B[2]/r[2],zy=B[3]/r[3],x=side?521:388,y=774,w=119,h=206;
  return sole(Q.make(w,h,g=>g.drawImage(o.im,B[0]-r[0]*zx-x,B[1]-r[1]*zy-y,iw*zx,ih*zy)));
};
const BEAT_QUEST_SCENE_D11=Object.freeze({
  flow:[[0,1000,0],[1000,2140,1],[2140,2500,2],[2500,2950,3],'N',[2950,7690]],
  again:[0,7690],key:[3280,5220],hits:[4430],
  num:(t,wide)=>wide?[.181,.258]:[.5,.85],
  se:[[550,'mb-p-glint',-8],[1585,'mb-p-tense',-10],[2580,'mb-p-tick',-8],[3290,'mb-p-light-on',-5],[3865,'mb-p-whirl',-3],[4250,'mb-p-swing-xl',-5],[4430,'mb-crit-boom',-4],[4660,'mb-p-thud-l',-7],[5560,'mb-p-pop',-6],[6350,'mb-p-tick',-10],[7050,'mb-p-tick',-10]],
  stage:{sheets:['sc:d11Hall','sc:d11Guard','light'],rigs:{Mia:BEAT_QUEST_RIG_MIA},team:[[],['im']],foe:[],
   warm:(X,A)=>[()=>{X.d11HitParts=beatQuestD48HitParts(A.foe);}],
   tex:['d11Hall','d11Guard','d11Heart','d11Round','d11Shard','pixie-im','d11Eyes','d11Spark','d11BootPL','d11BootPR','d11BootML','d11BootMR'],
   make:Q=>({d11Hall:()=>Q.sheet('sc:d11Hall'),d11Guard:()=>Q.sheet('sc:d11Guard'),
    d11Heart:()=>beatQuestD11Heart(Q),d11Round:()=>beatQuestD11SoundPin(Q,false),d11Shard:()=>beatQuestD11SoundPin(Q,true),
    // V9の二の腕選択済みの部品を使用。D48の場面の色や時間設定は使わない。
    'pixie-im':()=>{const r=beatQuestD48Pixie(Q);if(r){r.layers=r.d48CloseLayers||r.layers;r.last=null;}return r;},d11Eyes:()=>beatQuestD48Eyes(Q),
    d11BootPL:()=>beatQuestD11Boot(Q,'Pixie',0),d11BootPR:()=>beatQuestD11Boot(Q,'Pixie',1),d11BootML:()=>beatQuestD11Boot(Q,'Mia',0),d11BootMR:()=>beatQuestD11Boot(Q,'Mia',1),
    d11Spark:()=>{const s=Q.sheet('light'),S=BATTLE_FX_BOOST_SHEETS.light;if(!s||!S)return null;const r=S.sprites.yh0,k=s.naturalWidth/S.size[0];return Q.make(220,220,(g,w,h)=>g.drawImage(s,r[0]*k,r[1]*k,r[2]*k,r[3]*k,0,0,w,h));}})},
  draw(K0,t){
    const K=beatQuestStageKit(K0),{g,A,X,W,H,U,wide,seg,pic,limp}=K, pix=beatQuestPixieKit(K), mia=beatQuestMiaKit(K),ma=A.team[1].art;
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
      const shade=p(2360,3080)*(1-p(3700,4160));
      if(shade>.002){g.save();const dd=g.createRadialGradient(W*.48,H*.42,.05*M,W*.48,H*.42,Math.max(W*.77,H*.80));
        dd.addColorStop(0,'rgba(20,19,48,'+(.244*shade)+')');
        dd.addColorStop(.56,'rgba(24,26,57,'+(.41*shade)+')');dd.addColorStop(1,'rgba(11,18,42,'+(.60*shade)+')');g.fillStyle=dd;g.fillRect(0,0,W,H);g.restore();}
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
      hall(1.69,.045+.016*u,.43);const m=P(x,y,ph,{L:[-.83*u,-.79*u],R:[-.55*u,-.69*u],ll:[.16,-.21],lr:[-.11,.18],rot:-.07*u+.025*v,mid:.61,tilt:-.14*u+.09*v,nod:3*u,tail:.21*s(t/220),wing:.05-.18*u,wingR:.15*u},1-.47*a);
      const e=[m.mouth[0]+M*.26,m.mouth[1]+M*.03];line([m.mouth,[m.mouth[0]+M*.08,m.mouth[1]-.02*M],[e[0]-.10*M,e[1]+.035*M],e],v,true,.7*v,.75,false);return;
    }
    if(t<3320){ // 斜めの二声。ミーアが膝を曲げて招く→ピクシーがしゃがみから踏み返し前へ。
      const u=p(2180,2770),v=p(2570,3290),mh=M*(wide?.72:.76),ph=M*(wide?.84:.90),my=H*(wide?.92:.70),py=H*(wide?.91:.83),
        mx=W*(wide?.235:.24),px=W*(wide?.63:.71)-M*.036*v;
      hall(1.16,.025-.03*u,.49,.18);shadow(mx,my,mh);shadow(px,py,ph);
      const m=F(mx,my,mh,{L:.24+.26*u,R:.68+.47*u,head:[.10,4,6],legL:.11,legR:-.20,wing:.18+.09*beat,rot:.05,mid:.43});
      const q=P(px,py,ph,{L:[.08+.83*v,.28+.36*v],R:[-.55+.73*v,-.35+.78*v],ll:[.18,-.23],lr:[-.19,.21],sx:1+.04*(1-v),sy:.84+.16*v,rot:.05-.15*v,mid:.13,tilt:-.12+.16*v,wing:.21*v,tail:-.22*v,nod:4*(1-v)},1-.20*(1-v));
      const dst=[W*(wide?.510:.49),H*(wide?.37:.415)];line([m.mouth,[m.mouth[0]+M*.145,m.mouth[1]+M*.12],[dst[0]-M*.13,dst[1]+M*.12],dst],u,false,1);
      line([q.mouth,[q.mouth[0]-M*.145,q.mouth[1]+M*.12],[dst[0]+M*.13,dst[1]+M*.23],dst],v,true,1);
      if(v>.85)spark(...dst,M*.12,(v-.85)/.15);return;
    }
    if(t<4180){ // 二筋を別々に追う。丸い歌と鋭い歌の交点で、ねじれた一つの塊になる。
      const u=p(3320,3740),v=p(3800,4180),mh=M*(wide?.66:.60),ph=M*(wide?.76:.71),my=H*(wide?.94:.74),py=H*(wide?.94:.83);
      const mx=W*(wide?.15:.20),px=W*(wide?.43:.57),x=W*(wide?.608:.62)+M*.12*v,y=H*(wide?.44:.345)-M*.09*v;hall(1.19+.07*u,-.025*u,.50,.62*u,-.014*u);
      shadow(mx,my,mh);shadow(px,py,ph);
      const m=F(mx,my-M*.018*u,mh,{L:.35+.35*u,R:1.14+.38*u,head:[.08,4,-7],legL:.14,legR:-.16,wing:-.09-.18*u,rot:.08*u,mid:.41});
      const q=P(px+M*.035*u,py-M*.052*u,ph,{L:[.62+.35*u,.50],R:[.73+.22*u,.50+.29*u],ll:[.19,-.18],lr:[-.16,.22],tilt:.10,nod:-4,rot:.10*u,mid:.34,wing:.20+.10*u,wingR:.17+.15*u,tail:-.21},.87);
      const goldRoute=wide?[[m.mouth[0]+M*.21,m.mouth[1]+M*.205],[x-M*.18,Math.max(y+.19*M,q.mouth[1]+.25*M)]]:[[m.mouth[0]+M*.205,m.mouth[1]+M*.125],[Math.min(q.mouth[0]-M*.34,x-M*.24),y+M*.12]];
      line([m.mouth,...goldRoute,[x,y]],1,false,1-.73*v,1.04);
      const pinkRoute=wide?[[q.mouth[0]+M*.13,q.mouth[1]+M*.13],[x-.14*M,y+.24*M]]:[[Math.min(W*.88,q.mouth[0]+M*.26),q.mouth[1]+M*.065],[Math.min(W*.91,x+M*.26),y+M*.105]];
      line([q.mouth,...pinkRoute,[x,y]],1,true,1-.73*v,1.04);
      const e=p(3320,3810);heart(x,y,M*(.10+.42*e+.18*v),-.17-.10*v,1+.14*v);if(!wide||u<.64)spark(x-M*.08,y-M*.13,M*.19,.55*e);return;
    }
    if(t<5150){ // 一撃だけ。盾で受ける→80ms圧縮静止→腕ごと押し戻す→反動で敵と盾が別軌道。
      const a=p(4180,4430),comp=p(4320,4430)*(1-p(4510,4640)),b=p(4510,4790),fly=p(4660,5150),
        sh=wide?H*.94:Math.min(H*.75,W*1.36),ex=W*(wide?.793:.65)+fly*W*.68,
        foot=wide?H*.992:H*.735,sy=foot-M*.35*fly,impact=[W*(wide?.692:.54),wide?H*.573:H*.435],
        dx=M*.006*s(t/18)*win(4430,4450,4510,4590),dy=M*.006*s(t/20)*win(4430,4450,4510,4590);
      g.save();g.translate(dx,dy);hall(1.45+.15*b,-.04*fly,.44,.88,-.02);const G=A.foe,parts=X.d11HitParts,r=G&&G.r,fold=p(4430,4610)*(1-.36*fly),rot=.38*fly,yy=1-.07*comp;
      if(parts&&r&&fold>0){const z=Math.min(sh/r[3],W*(wide?.92:.92)/r[2],sh*1.5/r[2]),lo=-.44*fold,up=.47*fold,hx=533+383*s(lo),hy=935-383*Math.cos(lo);
        shadow(ex,sy,sh,.24);g.save();g.translate(ex,sy);g.rotate(rot);g.scale(z,z*yy);g.translate(-(r[0]+r[2]/2),-(r[1]+r[3]));
        for(let j=0;j<2;j++){const u=j?626:440,v=519,b=621,h=parts.hips[j],ax=hx+(u-533)*Math.cos(up)-(v-552)*s(up),ay=hy+(u-533)*s(up)+(v-552)*Math.cos(up),bx=533+(u-533)*Math.cos(lo)-(b-935)*s(lo),by=935+(u-533)*s(lo)+(b-935)*Math.cos(lo),ang=.5*(lo+up),co=Math.cos(ang),si=s(ang),rx=(bx-ax)/(b-v),ry=(by-ay)/(b-v);
          g.save();g.transform(co,si,rx,ry,ax-co*u-rx*v,ay-si*u-ry*v);g.drawImage(h.cv,h.x,505);g.restore();}
        g.save();g.translate(533,935);g.rotate(lo);g.translate(-533,-935);g.drawImage(parts.low,0,0,1066,1066);g.restore();g.translate(hx,hy);g.rotate(up);g.translate(-533,-552);g.drawImage(parts.high,0,0,1066,1066);g.restore();
      }else target(ex,sy,sh,{bend:-.26*fold+.10*fly,wob:.10*fly,rot,sx:1+.03*comp,sy:yy-.12*b});
      const gx=impact[0]+M*.20+M*.70*fly,gy=impact[1]-M*.40*fly,shieldSize=M*(wide?.68:.65),flat=1-.17*comp;
      guard(gx,gy,shieldSize,-.22+.87*fly,flat);
      const size=M*(wide?.86:.84)*(1-.63*b),stretch=1+.15*(1-a)-.23*comp,ix=gx-shieldSize*.39*flat,iy=gy+M*.010;
      const x=ix-size*.40*stretch-M*.67*(1-a)+M*.024*comp-M*.34*b,y=iy+M*(.19*(1-a)-.12*b);
      // 丸い歌の塊を盾の縁へ。右側には盾の木目/金具と、敵の顔を残して圧力の向きを見せる。
      if(b<.99)heart(x,y,size,-.17-.09*a+.26*b,stretch);
      if(t>=4430){const d=(t-4430)/1000,e=C(d/.53),r=M*(.11+.34*e),aa=(1-e)**1.7;
        // 堅い盾の縁に、幅のある象牙色の反射が上・下へ走る。同じ一撃の波紋を中心一点から広げる。
        g.save();g.translate(ix,iy);
        if(aa>.01){const R=g.createRadialGradient(0,0,0,0,0,r*.99);R.addColorStop(0,'rgba(255,249,207,'+(.70*aa)+')');R.addColorStop(.36,'rgba(255,191,89,'+(.44*aa)+')');R.addColorStop(1,'rgba(255,179,100,0)');g.fillStyle=R;g.fillRect(-r,-r,2*r,2*r);
          for(const [rr,ang,col] of [[r,-.98,'#fff0bc'],[r*.72,.30,'#ffc8a6']]){g.save();g.globalAlpha*=aa;g.strokeStyle=col;g.lineWidth=M*.014*(1-.67*e);g.beginPath();g.ellipse(0,0,rr*.66,rr*.92,-.28,ang,ang+1.4);g.stroke();g.restore();}}
        g.restore();spark(ix,iy,M*(.36+.41*e),.97*aa,-.25*e);
        for(let i=0;i<7;i++){const an=(i*.79-.41),dd=M*(.08+.47*e*(.77+(i%3)*.11));if(e<.97)pic(i%2?'d11Shard':'d11Round',ix+Math.cos(an)*dd,iy+s(an)*dd+M*.18*e*e,M*(.029+.024*(1-e)),0,{a:.92*aa,rot:an+.4*e});}}
g.restore();return;
    }
    if(t<6210){ // 技の余韻を相棒が受け取り、歌の輪を両者の足元へ返す。攻撃や数字を増やさない。
      const u=p(5150,5650),v=p(5560,6190),mh=M*(wide?.75:.69),ph=M*(wide?.74:.73),
        mx=W*(wide?.46:.32),px=W*(wide?.745:.67),my=H*(wide?.94:.69),py=H*(wide?.94:.79);
      hall(1.07,.01*u,.47,.32);shadow(mx,my,mh);shadow(px,py,ph);
      const m=F(mx,my-M*.032*u,mh,{L:.16+.95*u,R:.16+.85*u,legR:-.17*u,head:[-.08*u,0,-6*u],wing:-.27*u,rot:-.035,mid:.5});
      const q=P(px,py,ph,{L:[.4,-.4],R:[-.35,-.67],wing:.08+.08*breath,tilt:-.11,tail:.22*s(t/270),ll:[.12,-.17],lr:[-.08,.15]},.92);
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
    // 結び。顔の呼応→同じ石を踏む足だけの別カメラ→全身の落ち。縦は同じ床で全身を見せる。
    const T=t-6510,tau=Math.max(0,T),beatPhase=tau%350/350,step=Math.sin(Math.PI*beatPhase)**2,k=beatPhase;
    const poseM={L:.31,R:.88+.14*step,head:[.07+.05*step,3,-4],wing:.08+.10*step,legL:.02+.18*step,legR:-.10-.05*step};
    const poseP={L:[-.56,-.63],R:[-.27,-.38],ll:[.16+.03*step,-.18*step],lr:[-.10,.20],rot:-.045,mid:.49,tilt:-.12+.055*step,nod:1.3*breath,wing:-.12+.03*step,tail:.17*s(t/260)};
    if(t<6510){
      // 目の細め方だけでピクシーの照れを示す。ここは二人の顔だけのカメラ。
      const a=p(6210,6490),mh=M*(wide?1.28:1.32),ph=M*(wide?1.47:1.40);
      hall(1.36,.025,.45,.15);const mx=W*(wide?.33:.27),px=W*(wide?.70:.73);
      F(mx,H*(wide?.40:.42)+mh*.709,mh,{...poseM,R:.76-.30*a,head:[.12,4,-3]});
      P(px,H*(wide?.39:.40)+ph*.796,ph,{...poseP,tilt:-.08-.064*a},.85-.30*a);return;
    }
    if(t<7060&&wide){ // 膝より下だけを、上の顔と繋がない一枚で。脚の原画の上端は画面外。
      const im=X.tex('d11Hall');
      if(im){const iw=im.naturalWidth||im.width,ih=im.naturalHeight||im.height;g.drawImage(im,.10*iw,.75*ih,.80*iw,.245*ih,0,0,W,H);}
      const grad=g.createLinearGradient(0,0,0,H);grad.addColorStop(0,'rgba(42,40,67,.23)');grad.addColorStop(1,'rgba(130,100,99,.06)');g.fillStyle=grad;g.fillRect(0,0,W,H);
      const z=H*.94,x0=W*.26,x1=W*.74,ground=H*.884;
      const touch=(x,w,alpha)=>{g.save();g.translate(x,ground);g.scale(1,.15);const rr=g.createRadialGradient(0,0,0,0,0,w);rr.addColorStop(0,'rgba(47,28,53,'+alpha+')');rr.addColorStop(1,'rgba(47,28,53,0)');g.fillStyle=rr;g.fillRect(-w,-w,2*w,2*w);g.restore();};
      const boot=(key,x,y,h,rot)=>{const c=X.tex(key);if(!c)return;const z=h/c.height,w=z*c.width,cs=Math.cos(rot),sn=Math.sin(rot),d=c.d11Sole||[];
        let low=-h;for(const p of d)low=Math.max(low,((p[0]-c.width/2)*sn+(p[1]-c.height/2)*cs)*z);
        pic(key,x,y-(d.length?low:h/2),w,h,{rot});};
      const toe0=x0-M*.258-M*.026*step,toe1=x1-M*.19-M*.025*step,hop=M*.042*step;
      // 相棒の踵は動かさず、二人の手前の足だけを同じ拍で上げて下ろす。
      for(const [x,a] of [[toe0,.69-.18*step],[x0+M*.25,.57],[toe1,.69-.18*step],[x1+M*.205,.57]])touch(x,M*.17,a);
      boot('d11BootMR',x0+M*.25,ground,H*1.095,-.012);boot('d11BootPR',x1+M*.205,ground,H*1.14,.018);
      boot('d11BootML',toe0,ground-hop,H*1.095,.026*step-.008);boot('d11BootPL',toe1,ground-hop,H*1.14,-.026*step+.008);
      const ring=(x)=>{const aa=.89*(1-k);if(aa<.01)return;g.save();g.translate(x,ground+3);g.scale(1,.24);g.lineWidth=M*.013*(1-k*.65);g.strokeStyle='rgba(255,227,159,'+aa+')';g.beginPath();g.arc(0,0,M*(.045+.29*k),.1,3.07);g.stroke();g.strokeStyle='rgba(234,176,221,'+aa*.77+')';g.beginPath();g.arc(0,0,M*(.038+.23*k),3.21,6.17);g.stroke();g.restore();};
      ring(toe0);ring(toe1);return;
    }
    const turn=p(7060,7520),zoom=wide?1:1+.10*(1-turn),h0=M*(wide?.90:.84)*zoom,h1=M*(wide?.96:.90)*zoom,
      x0=W*(wide?.36:.28),x1=W*(wide?.65:.72),y0=H*(wide?.945:.788),y1=H*(wide?.945:.788);
    hall(1.03-.018*turn,-.012*turn,.50,.14);
    const g0=y0+M*.004,g1=y1+M*.004;
    shadow(x0,g0,h0,.58-.17*step);shadow(x1,g1,h1,.58-.17*step);
    F(x0,g0+h0*.0063,h0,{...poseM,legR:0,head:[-.11*turn,3,-4],R:.88-.44*turn});
    P(x1,g1+h1*.003,h1,{...poseP,rot:0,lr:[0,0],tilt:-.12+.21*turn,wing:-.14+.09*turn,tail:.21*s(t/230)},.68+.20*turn);
    floor(x0-h0*.075,g0,k,.75*(1-k));floor(x1-h1*.080,g1,k,.76*(1-k));
  }
});


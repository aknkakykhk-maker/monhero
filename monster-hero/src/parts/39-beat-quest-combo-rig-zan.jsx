// ザンの共通の体。立ち絵の刃、外腕、肩の装甲、頭・首、組んだ腕、脚をそのまま使う。
// draw = beatQuestZanKit(K); draw(cap[i].art, x, 足元, 高さ, {L,R,leg,lean,rot,skin,flip,a});
// L/R は画面上の左右の大型刃を外へ開く角度(radian)。刃を持ち足したり、組んだ腕を別の手に替えたりしない。
const beatQuestZanCache = new WeakMap();
const beatQuestZanLimit = (x, a, b) => Math.max(a, Math.min(b, Number.isFinite(x) ? x : 0));
const beatQuestZanWarm = (X, o) => {
  if (!o || !o.im) return null;
  if (beatQuestZanCache.has(o)) return beatQuestZanCache.get(o);
  const cv = (w = 1024, h = 1024) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return e; };
  const im = o.im, r = o.r || [0,0,im.naturalWidth||im.width,im.naturalHeight||im.height];
  if (!r[2] || !r[3]) return null;
  // 公式絵はアルファの実寸 76..947 × 49..975。染色済みの絵はトリム後の位置を同じにする。
  const ref = cv(); ref.getContext('2d').drawImage(im, ...r, 76,49,871,926);
  const n = cv(); n.getContext('2d').drawImage(ref,0,0);
  const make = (fn) => { const c = cv(); fn(c.getContext('2d')); return c; };
  const armPath = new Path2D('M0 270H263L269 268L300 295L305 308L305 394L309 420L309 479L319 510L320 965H0Z');
  // 左右を個別に原画から取る。鏡で塗り替えず左右の色・元の傷を保つ。
  const armRaw = [0,1].map((side)=> make(g=> { if(side){g.translate(1024,0);g.scale(-1,1);} g.clip(armPath); g.setTransform(1,0,0,1,0,0);g.drawImage(n,0,0); }));
  const torso = make(g=>{g.drawImage(n,0,0);g.globalCompositeOperation='destination-out';g.fill(armPath);g.save();g.translate(1024,0);g.scale(-1,1);g.fill(armPath);g.restore();});
  // 肩の奥へ続く柄は、原画の同じ柄から取った断面をつなぐ。
  // 刃・関節の原画は輪郭もそのまま。つなぎはあらかじめ画素ごと1回混ぜる。
  const arms = [0,1].map((side)=>{
    const S=[330,221], E=[230,344], D=Math.atan2(E[1]-S[1],E[0]-S[0])-Math.PI/2, ux=(E[0]-S[0])/Math.hypot(E[0]-S[0],E[1]-S[1]), uy=(E[1]-S[1])/Math.hypot(E[0]-S[0],E[1]-S[1]);
    const strip=cv(80,28), c=strip.getContext('2d'); c.translate(40,-93);c.rotate(-D);c.translate(-S[0],-S[1]); if(side){c.translate(1024,0);c.scale(-1,1);} c.drawImage(n,0,0);
    const ext=make(g=>{if(side){g.translate(1024,0);g.scale(-1,1);}g.translate(...S);g.rotate(D);g.drawImage(strip,0,0,80,28,-40,-10,80,139);g.globalCompositeOperation='destination-in';g.beginPath();g.moveTo(-26,120);g.lineTo(-26,13);g.quadraticCurveTo(-26,-10,0,-10);g.quadraticCurveTo(26,-10,26,13);g.lineTo(26,120);g.closePath();g.fill();});
    const g=armRaw[side].getContext('2d'), A=g.getImageData(0,0,1024,1024), B=ext.getContext('2d').getImageData(0,0,1024,1024).data;
    for(let y=172;y<374;y++)for(let x=side?694:176;x<(side?848:330);x++){
      const u=side?1024-x:x, d=(u-S[0])*ux+(y-S[1])*uy, i=(y*1024+x)*4, e=beatQuestZanLimit((d-84)/34,0,1), w=e*e*(3-2*e), a=A.data[i+3]*w, b=B[i+3]*(1-w), sum=a+b;
      // 元の刃の表面には一切影響を与えない。柄の切り継ぎだけをならす。
      if(d>=118 || (B[i+3]===0 && d<75))continue;
      if(sum>0){for(let v=0;v<3;v++)A.data[i+v]=(A.data[i+v]*a+B[i+v]*b)/sum;A.data[i+3]=sum;}else A.data[i+3]=0;
    }
    g.putImageData(A,0,0);return armRaw[side];
  });
  // 縁取りを色の掛け合わせで付け足さない。舞台色は元絵の透明度を1回だけ戻す。
  const color=(c,t)=>{if(!t)return c;const out=cv(c.width,c.height), g=out.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='multiply';g.fillStyle=t;g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-in';g.drawImage(c,0,0);return out;};
  const crop = (c, b) => { const e = cv(b[2],b[3]); e.getContext('2d').drawImage(c,...b,0,0,b[2],b[3]); return {cv:e,b}; };
  const base={im,r,ref:n,torso:crop(torso,[244,0,536,1024]),arms:arms.map((c,i)=>crop(c,i?[704-36,164,302,738]:[54,164,302,738])),color,tones:new Map(),work:cv(1840,1840),small:cv(1,1),bend:cv(1,1),scaled:new Map()};

  beatQuestZanCache.set(o,base); return base;
};
const beatQuestZanSet = (rig,tone) => {
  if(!tone)return rig; if(rig.tones.has(tone))return rig.tones.get(tone);
  const tint = (c)=>rig.color(c,tone);
  const piece=(p)=>({...p,cv:tint(p.cv)});
  const a = {ref:tint(rig.ref),torso:piece(rig.torso),arms:rig.arms.map(piece)};
  if(rig.tones.size>=3)rig.tones.delete(rig.tones.keys().next().value);rig.tones.set(tone,a);return a;
};
const beatQuestZanKit = (K) => (o,x,foot,h,p={}) => {
  const {g,X}=K, rig=beatQuestZanWarm(X,o);if(!rig || !(h>0) || p.a===0)return null;
  const tone=(p.skin&&p.skin!=='im'&&X&&X.lit&&X.lit[p.skin]||[])[0]||'';
  const S=beatQuestZanSet(rig,tone), L=beatQuestZanLimit(p.L,-0.20,1.15), R=beatQuestZanLimit(p.R,-0.20,1.15),
    leg=beatQuestZanLimit(p.leg,-0.22,0.22), lean=beatQuestZanLimit(p.lean,-0.25,0.25);
  const old=g.getTransform(), inv=old.inverse(), z=h/926, mid=p.mid||0;
  const sx=beatQuestZanLimit(p.sx===undefined?1:p.sx,0.80,1.24), sy=beatQuestZanLimit(p.sy===undefined?1:p.sy,0.80,1.24);
  g.save();g.translate(x,foot-h*mid);g.rotate(p.rot||0);g.translate(0,h*mid);g.scale((p.flip?-1:1)*sx*z,sy*z);g.translate(-511.5,-975);g.globalAlpha*=beatQuestZanLimit(p.a===undefined?1:p.a,0,1);
  const G=inv.multiply(g.getTransform()), here=(a,b)=>[G.a*a+G.c*b+G.e,G.b*a+G.d*b+G.f];
  const rotAt=(x,y,cx,cy,a)=>[cx+(x-cx)*Math.cos(a)-(y-cy)*Math.sin(a),cy+(x-cx)*Math.sin(a)+(y-cy)*Math.cos(a)];
  const part=(x,y,s,a)=>{const f=rotAt(x,y,s?694:330,221,a);return here(...rotAt(...f,512,508,lean));};
  if(!(L||R||leg||lean)) {if(tone)g.drawImage(S.ref,0,0);else g.drawImage(rig.im,...rig.r,76,49,871,926);}
  else{
    // 透けるときも面を直接2回描かず、1枚の体へ組み、最後に不透明度を掛ける。
    const viewScale=Math.max(Math.hypot(old.a,old.b),Math.hypot(old.c,old.d)), k=Math.min(1,Math.max(0.15,h*viewScale/926)), size=Math.ceil(1840*k), c=rig.work;
    if(c.width!==size||c.height!==size){c.width=c.height=size;}
    const b=c.getContext('2d');b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,size,size);b.setTransform(k,0,0,k,408*k,408*k);
    b.translate(512,508);b.rotate(lean);b.translate(-512,-508);
    for(const [side,angle] of [[0,L],[1,-R]]) {
      const cx=side?694:330,cy=221, u=S.arms[side];
      b.save();b.translate(cx,cy);b.rotate(angle);b.translate(-cx,-cy);b.drawImage(u.cv,...u.b);b.restore();
    }
    if(!leg)b.drawImage(S.torso.cv,...S.torso.b);
    else{
      // 腰を切らず、脚のある行だけを横にずらす。足を振っても腹の装甲は1枚のまま。
      const T=S.torso, ww=Math.ceil(T.b[2]*k),hh=Math.ceil(T.b[3]*k), pad=Math.ceil(150*k), sid=ww+':'+hh+':'+tone;
      let flat=rig.scaled.get(sid);
      if(!flat){flat=rig.small.cloneNode();flat.width=ww;flat.height=hh;flat.getContext('2d').drawImage(T.cv,0,0,ww,hh);if(rig.scaled.size>=8)rig.scaled.delete(rig.scaled.keys().next().value);rig.scaled.set(sid,flat);}
      const t=rig.bend;if(t.width!==ww+pad*2||t.height!==hh){t.width=ww+pad*2;t.height=hh;}const f=t.getContext('2d');f.clearRect(0,0,t.width,t.height);
      const start=Math.floor(hh*508/1024);f.drawImage(flat,0,0,ww,start,pad,0,ww,start);
      for(let py=start;py<hh;py++){const e=(py-start)/(hh-start),dx=leg*e*e*(3-2*e)*440*k;f.drawImage(flat,0,py,ww,1,pad+dx,py,ww,1);}
      b.drawImage(t,T.b[0]-pad/k,0,t.width/k,1024);
    }
    g.drawImage(c,-408,-408,size/k,size/k);
  }
  const center=(a,b)=>here(...rotAt(a,b,512,508,lean)), pts = [[0,0],[1024,0],[0,1024],[1024,1024]].map(q=>center(...q));
  for(const [side,angle] of [[0,L],[1,-R]]){const [u,v,w,h]=S.arms[side].b;for(const [a,b] of [[u,v],[u+w,v],[u,v+h],[u+w,v+h]])pts.push(part(a,b,side,angle));}
  const ret={ L:part(310,859,0,L),R:part(714,859,1,-R), elbowL:part(230,344,0,L),elbowR:part(794,344,1,-R),
    shoulderL:center(330,221),shoulderR:center(694,221),jointL:part(276,284,0,L),jointR:part(748,284,1,-R),face:center(512,252),neck:center(512,319),grip:center(669,433),waist:center(512,508), knee:center(533+leg*440*0.39,730),
    // 足元の座標、画面切れを避けるための保守的な矩形
    foot:center(512+leg*440,963), bounds:[Math.min(...pts.map(q=>q[0])),Math.min(...pts.map(q=>q[1])),Math.max(...pts.map(q=>q[0])),Math.max(...pts.map(q=>q[1]))] };
  g.restore();return ret;
};

// d48 こわくないもん砲：窓口承認済みの絵コンテ（ピクシー + ゴースト）
// 0 顔を出す → 1050 のけぞる → 2130 両手を出す → 3250 光が手から走る →
// 3580 胴を通る → 3820 敵に当たる → 4650 敵が見当違いへ拳を振るう → 5540 二人でよける → 6880 結び。
// 技の数値・実際の状態異常・名前・掛け合いは共通表から受け取る。
// v5: 初期組 d01/d02/d05/t01 と窓口の作画基準に合わせ、主役1人ずつの寄り、
// 反応→手元の溜め→通過の一枚→胸の反動→外れた拳の床寄り→二人の結びを切り分けた。
// ピクシーのレイ系は白い魔法光（24-battle-fx.jsx の white）。既存の焼き絵を
// この場面の面だけ一度読み、白芯を保った銀白・淡紫へ寄せる。キャラ・他の技に手を入れない。
// 光線外側の濃い紫だけ薄くし、炎の舌や色のついた稲妻でなく澄んだ光として見せる。
const beatQuestD48Light = Q => {
  const base=beatQuestPowerCut(Q,['V']), own={...base};
  const silver=(src,beam)=>{if(!src)return null;const w=src.width,h=src.height;
    return Q.make(w,h,g=>{
      if(src.r)g.drawImage(src.im,...src.r,0,0,w,h);else g.drawImage(src,0,0,w,h);
      const p=g.getImageData(0,0,w,h),d=p.data;
      const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
      const edges=beam?Array.from({length:w},(_,x)=>ease((Math.abs(x+.5-w*.5)/(w*.5)-.19)/.53)):null;
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        const hi=Math.max(d[i],d[i+1],d[i+2]),lo=Math.min(d[i],d[i+1],d[i+2]);
        const sat=Math.min(1,(hi-lo)/222),lum=hi/255;
        // 中央の光は白に近く、周囲の細い流れは透明な銀。元絵の炎形の外側と
        // ぎざぎざの雷だけが目立たないよう、中心からの距離でゆるく消す。
        const edge=beam?edges[i/4%w]:1,tone=sat*(beam?.36+.64*edge:1);
        d[i]=Math.round((255-106*tone)*lum);d[i+1]=Math.round((255-96*tone)*lum);d[i+2]=Math.round((255-65*tone)*lum);
        if(beam)d[i+3]=Math.round(d[i+3]*(1-.86*edge)*(1-.16*Math.max(0,(sat-.25)/.75)));
      }
      g.putImageData(p,0,0);
    });
  };
  for(const k of [...Array.from({length:4},(_,i)=>'pwBeamV'+i),'pwStarV','pwShockV','pwSparkV']){
    own[k]=()=>silver(base[k](),k.startsWith('pwBeam'));
  }
  return own;
};
const beatQuestD48Art = Q => ({
  ...beatQuestPixieArt(Q, 0),
  ...beatQuestFloatArt(Q, 1, 'Ghost', ['im']),
  ...beatQuestD48Light(Q),
  // 床の4つの音符は元の地下室の絵に焼き込まれている。ここの表示に限り、同じ床の
  // 横にある石畳を画素で重ね、うすくつなぐ。原画・他の場面は変更しない。
  d48Cellar: () => {
    const im = Q.sheet('sc:cellar48'); if (!im) return Q.bg;
    const w = 1100, h = Math.round(w * im.naturalHeight / im.naturalWidth), scale = w / 1254;
    const patch = Q.make(320, 226, (p, W, H) => {
      p.drawImage(im, 735 / 1254 * im.naturalWidth, 724 / 1254 * im.naturalHeight, W / 1254 * im.naturalWidth, H / 1254 * im.naturalHeight, 0, 0, W, H);
      p.globalCompositeOperation = 'destination-in';
      const edge = p.createLinearGradient(0, 0, 0, H); edge.addColorStop(0, '#0000'); edge.addColorStop(.16, '#000'); edge.addColorStop(.84, '#000'); edge.addColorStop(1, '#0000'); p.fillStyle = edge; p.fillRect(0, 0, W, H);
      const side = p.createLinearGradient(0, 0, W, 0); side.addColorStop(0, '#0000'); side.addColorStop(.13, '#000'); side.addColorStop(.87, '#000'); side.addColorStop(1, '#0000'); p.fillStyle = side; p.fillRect(0, 0, W, H);
    });
    return Q.make(w,h,g=>{g.drawImage(im,0,0,w,h);g.drawImage(patch,405*scale,724*scale,320*scale,226*scale);});
  },
  // 同じ地下室の正本を3層へ。新しい部屋や物は描かない。
  // 奥の階段は元の面、床と左右の石柱は元画素から別に焼く。
  // 合わせ目は細い透明の帯でつなぎ、各層の視差は小さく保つ。
  d48Floor:()=>{
    const f=Q.tex('d48Cellar');if(!f||!f.width)return null;
    const w=f.width,h=f.height,top=Math.round(h*.565);
    return Q.make(w,h-top,(g,W,H)=>{
      g.drawImage(f,0,top,w,h-top,0,0,W,H);
      g.globalCompositeOperation='destination-in';const a=g.createLinearGradient(0,0,0,H);
      a.addColorStop(0,'#0000');a.addColorStop(.13,'#000');a.addColorStop(1,'#000');g.fillStyle=a;g.fillRect(0,0,W,H);
    });
  },
  ...Object.fromEntries([['d48NearL',0],['d48NearR',1]].map(([key,right])=>[key,()=>{
    const f=Q.tex('d48Cellar');if(!f||!f.width)return null;
    const w=Math.ceil(f.width*.34),h=f.height;
    return Q.make(w,h,(g,W,H)=>{
      g.drawImage(f,right?f.width-w:0,0,w,h,0,0,W,H);
      g.globalCompositeOperation='destination-in';const a=g.createLinearGradient(0,0,W,0);
      if(right){a.addColorStop(0,'#0000');a.addColorStop(.20,'#000');a.addColorStop(1,'#000');}
      else{a.addColorStop(0,'#000');a.addColorStop(.80,'#000');a.addColorStop(1,'#0000');}
      g.fillStyle=a;g.fillRect(0,0,W,H);
    });
  }])),
});
// 敵がゴーレムの時の空振り：公式絵の石の腕をそのまま回す。頭・手・石の表を描き足さない。
// ほかの敵にも同じ技を使えるため、その場合は元の絵で突進する。
const beatQuestD48EnemyArm = (foe) => {
  if (!foe || !foe.im || !/golem\.png(?:$|\?)/i.test(foe.im.src||'')) return null;
  const im=foe.im, q=new Path2D('M185 447Q265 470 346 449L351 509L349 552L330 699L333 766L321 780L310 810L295 844L155 857L115 805L105 777L151 698L128 666L182 489Z'),erase=new Path2D('M100 488Q270 514 347 487L356 558L335 683L330 699L333 766L321 780L310 810L295 855L89 863Z');
  const make=fn=>{const c=document.createElement('canvas');c.width=c.height=640;const g=c.getContext('2d');g.scale(640/1066,640/1066);fn(g);return c;};
  const base=make(g=>{g.drawImage(im,0,0,1066,1066);g.globalCompositeOperation='destination-out';g.fill(erase);});
  const arm=make(g=>{g.clip(q);g.drawImage(im,0,0,1066,1066);});
  const joint=make(g=>{g.clip(new Path2D('M207 449L255 473L342 451L334 500L335 514L286 537L234 539L208 508L199 489L209 471Z'));g.drawImage(im,0,0,1066,1066);});
  return {base,arm,joint};
};
const BEAT_QUEST_SCENE_D48 = Object.freeze({
  flow: [[0,1050,0],[1050,2280,1],'N',[2280,4240,2],[4240,5350,3],[5350,6880,4]],
  again:[0,6880],key:[3000,4690],hits:[3820],
  stage:{
    sheets:['sc:cellar48', ...beatQuestPowerSheets(['V'],['beam','star','hit'])],
    tex:['d48Cellar','d48Floor','d48NearL','d48NearR','pixie-im','Ghost-im',...beatQuestPowerTex(['V'],['beam','star','hit']), 'gW','streak'],
    team:[[],[]],foe:[],make:beatQuestD48Art,
    warm:(X,A)=>[()=>{X.d48EnemyArm=beatQuestD48EnemyArm(A.foe);} ]
  },
  num:(t,wide)=>wide?(t<4560?[.19,.18]:[.50,.18]):[.50,.125],
  se:[[730,'mb-p-hover',-8],[980,'mb-p-pop',-4],[1120,'mb-p-squeak',-4],[1310,'mb-p-tense',-8],[2600,'rise',-6],[3250,'mb-p-light-on',-3],[3470,'mb-p-swing-xl',-5],[3580,'mb-p-glint',-5],[3820,'mb-crit-boom',-3],[4050,'mb-p-thud-l',-5],[4730,'mb-p-whirl',-5],[5340,'mb-p-swing-xl',-3],[5610,'mb-p-thud-l',-2],[6030,'mb-p-boing',-6]],
  draw(K0,t){
    const K=beatQuestStageKit(K0),{g,A,X,W,H,U,wide,seg,mix,cl,out,pic,light}=K,pixie=beatQuestPixieKit(K),{float}=beatQuestFloatKit(K),P=beatQuestPowerKit(K);
    const ease=p=>p*p*(3-2*p),during=(a,b)=>ease(seg(t,a,b)),swing=(a,b,c,d)=>during(a,b)*(1-during(c,d));
    // 舞台座標：縦の時は対角に並べて、全員が切れず、光が二人の手→ゴーストの胴→敵へ続く。
    const ph=U*(wide?.685:.60), gh=U*(wide?.53:.41), eh=U*(wide?.70:.49);
    const stand=wide?H*.87:H*.79, ex=wide?W*.78:W*.67, ef=wide?stand-8:H*.465;
    const x0=wide?W*.24:W*.34, yf=stand-8, ghost0=wide?W*.245:W*.36, ghostf0=wide?stand-48:H*.68;
    const ghost1=wide?W*.47:W*.52, ghostf1=wide?stand-14:H*.58;
    const peek=during(200,1000),startle=swing(1020,1270,1760,2250),brace=swing(1970,2820,4440,5010),fire=swing(3000,3250,4210,4610);
    const punch=swing(4810,5450,5650,6060), ready=swing(4450,4800,5320,5400), evade=swing(4870,5260,5850,6220), shudder=Math.sin(t/38)*startle*.008;
    const gone=A.kill?1-during(4140,4610):1, dodge=evade*U*.105;
    const eFall=swing(3820,4010,4340,4600), px=x0-startle*(wide?.072:.035)*U+brace*(wide?.07:-.12)*U-evade*(wide?.081:.04)*U;
    const py=yf-startle*.04*U-dodge*.46, sway=-.15*evade-startle*(wide?.43:.37)+.12*brace+.08*fire+shudder;
    // 顔を出すまでゴーストはピクシーの後ろへ置く。別のゴーストや透ける切替は作らない。
    let gx=mix(ghost0,ghost1,peek)+evade*U*(wide?-.18:.10),gy=mix(ghostf0,ghostf1,peek)-Math.sin(t/250)*U*.008+evade*(wide?-.30:.23)*U;
    const foeX=ex+eFall*U*(wide?.04:.012)+(A.kill?0:punch*U*(wide?-.095:-.04)),foeY=ef-eFall*.085*U+(A.kill?0:punch*U*.035);
    const impact=[ex,ef-eh*.63];
    const field=X.tex('d48Cellar');
    // 独立したカット。手本の「開き→ため→当たり→結び」と同じメリハリを、d48 の喜劇に合わせる。
    // カメラは全員を拡大したまま切るのではなく、そのカットの役者を画面内に置き直す。
    const backDrop=(tone,zoom=1,ox=0,oy=0,depth=.0,tilt=0)=>{
      if(field){
        const w=field.width||field.naturalWidth,h=field.height||field.naturalHeight,k=Math.max(W/w,H/h)*zoom,
          xx=(W-w*k)*.5+ox,yy=(H-h*k)*.53+oy;
        g.save();g.translate(W*.5,H*.5);g.rotate(tilt);g.translate(-W*.5,-H*.5);
        g.drawImage(field,xx,yy,w*k,h*k);
        if(depth){
          const floor=X.tex('d48Floor'),left=X.tex('d48NearL'),right=X.tex('d48NearR'),wave=Math.sin(t/310);
          // 奥→中床→手前の石柱。別々の移動量で距離の違いが見える。石柱の数を増やさない。
          const pf=depth*(.16*ox+U*.015*wave),nf=depth*(.29*ox+U*.035*wave),nfy=depth*U*.015*Math.sin(t/245);
          if(floor){const fw=w*k*(1+.035*depth);g.drawImage(floor,xx+(w*k-fw)*.5+pf,yy+h*k*.565+depth*oy*.07,fw,floor.height*k*(1+.04*depth));}
          if(left)g.drawImage(left,xx+nf,yy+nfy,left.width*k,left.height*k);
          if(right)g.drawImage(right,xx+(w-right.width)*k+nf,yy+nfy,right.width*k,right.height*k);
        }
        g.restore();
      }else K.fill('#170d25');
      const q=g.createLinearGradient(0,0,W,H);q.addColorStop(0,tone[0]);q.addColorStop(.43,tone[1]);q.addColorStop(1,tone[2]);g.fillStyle=q;g.fillRect(0,0,W,H);
      const v=g.createRadialGradient(W*.5,H*.53,U*.13,W*.5,H*.53,Math.max(W,H)*.64);v.addColorStop(0,'#08031800');v.addColorStop(1,'#070313cf');g.fillStyle=v;g.fillRect(0,0,W,H);
    };
    const streaks=(x,y,intensity,spell=true)=>{
      if(intensity<=.01)return;
      const q=g.createRadialGradient(x,y,U*.06,x,y,Math.max(W,H)*.8);q.addColorStop(0,spell?'#e0e7ff00':'#d3c4ff00');q.addColorStop(.4,spell?'#a7b4df1a':'#b0a1f310');q.addColorStop(1,spell?'#7f83bd5e':'#7866d543');
      g.save();g.globalAlpha*=intensity;g.fillStyle=q;g.fillRect(0,0,W,H);
      for(let i=0;i<(A.lite?14:26);i++){const a=i*2.399963+(i%5)*.024,rr=U*(.40+((i*71)%100)/120),l=U*(.32+((i*31)%100)/90),f=(t/95+i*.127)%1;
        const a0=rr+l*f*.47,a1=a0+l*(.6+.35*(1-f));g.strokeStyle=spell?(i%3?'#d7dfffa0':'#fafbffd9'):(i%3?'#b6a3ffc0':'#e8e5ffce');g.lineWidth=(i%4===0?2.4:.85)*(wide?1:1.05);g.beginPath();g.moveTo(x+Math.cos(a)*a0,y+Math.sin(a)*a0);g.lineTo(x+Math.cos(a)*a1,y+Math.sin(a)*a1);g.stroke();}
      g.restore();
    };
    // ゴーストの出現。まず二人の関係を一瞬で示し、ひょいと顔を出すゴーストだけに切る。
    if(t>=430&&t<1050){
      const p=out(seg(t,430,990)),wave=Math.sin(p*Math.PI),h=wide?H*.68:H*.57,
        x=W*(wide?mix(.72,.59,p):mix(.79,.50,p)),y=H*(wide?mix(.99,.96,p):mix(.82,.79,p))-h*.037*wave;
      backDrop(['#1c1038b8','#4a2c6760','#0a0615c5'],1.58+ p*.18,-W*.08*p,wide?-H*.04:H*.01,1.0,-.026);
      // 体が見える前に帽子と顔を覗かせ、手を振る。顔は正本のまま。
      K.shadow(x,h*.20,.25,y+h*.06);
      float('Ghost',x,y,h,{skin:'im',rot:mix(.14,-.055,p)+.025*Math.sin(t/110),
        tail:mix(.10,-.13,p)+.07*Math.sin(t/115),nod:-.05*wave,hatQ:.05*wave,
        L:[mix(290,225,p),mix(720,560,p),-.20*wave],
        R:[mix(746,830,p),mix(722,430,p),.18*wave]});
      if(t>=860){const a=Math.sin(Math.PI*seg(t,860,1050));for(let i=0;i<3;i++){const ang=-1.9+i*.56,x0=x+h*.35*Math.cos(ang),y0=y-h*.63+h*.30*Math.sin(ang);
        g.save();g.globalAlpha=a;g.strokeStyle='#ffe1ae';g.lineCap='round';g.lineWidth=2.5;g.beginPath();g.moveTo(x0,y0);g.lineTo(x0+Math.cos(ang)*h*.09,y0+Math.sin(ang)*h*.09);g.stroke();g.restore();}}
      return;
    }
    // ピクシーの全身が後ろへ倒れるほどの反応。一度だけ寄り、髪・顔は描き換えない。
    if(t>=1050&&t<1720){
      const p=seg(t,1050,1720),snap=swing(1050,1170,1380,1700),k=.28+.72*snap,
        clear=ease(seg(t,1380,1580)),h=wide?H*mix(.72,.87,clear):H*.54,
        x=wide?W*.50:W*(.585+.05*snap),y=wide?H*.95:H*.84;
      backDrop(['#261041d0','#52318a60','#100720b0'],1.55+p*.15,W*.05*p,0,1,-.055*k);
      streaks(W*.49,H*.4,.42*snap,false);
      K.shadow(x,h*.17,.37,y);
      pixie(x-h*.10*k,y-h*.04*k,h,{L:[.29+.36*k,-.25-.43*k],R:[.45+.25*k,-.50-.31*k],ll:[.11,-.19*k],lr:[.12,-.14*k],wing:-.22*k,wingR:.07+.14*k,tail:.18*k,tilt:-.07*k,rot:-.33*k,mid:.13});
      return;
    }
    // 目のアップを一拍。元絵の顔と輪郭は大きさ以外を変えない。初めの技名が消えてから切る。
    if(t>=1720&&t<2180){
      const p=ease(seg(t,1720,2180)),snap=1-out(seg(t,1720,1830)),
        h=(wide?H*2.27:W*3.32)*(1-.10*snap+.035*p),x=W*.51+U*.035*(1-p),
        y=H*(wide?.54:.42)+h*.824,rot=-.055*snap+.022*p;
      backDrop(['#140827eb','#432363a6','#150c2ac4'],2.6,-W*.04*p,H*.02*p,1,-.025*(1-p));
      streaks(W*.50,H*.40,.28*(1-p),false);
      // 体は画面外に意図的に抜く。このカットは顔だけであり、全身の切れとは区別。
      g.save();g.translate(x,y);g.rotate(rot);g.translate(-x,-y);
      pixie(x,y,h,{tilt:-.01*(1-p),nod:1.2*Math.sin(p*Math.PI),wing:-.10,wingR:.08,tail:.05*Math.sin(t/90)});
      g.restore();
      return;
    }
    // 手を前へ突き出す→手の大写し。近景では2本の手から一つの白い光が生まれる。
    if(t>=2180&&t<3250){
      const p=ease(seg(t,2180,3160)),tight=t>=2630,handOnly=t>=2990,last=ease(seg(t,2630,3250)),
        h=handOnly?(wide?H*2.48:W*3.05):tight?(wide?H*1.90:W*1.27):(wide?H*.89:H*.55),
        x=handOnly?(wide?W*.36:-W*.53):wide?W*(tight?.40:.45):W*(tight?.30:.40),
        y=handOnly?H*.46+h*.612:tight?H*(wide?.51:.56)+h*.48:(wide?H*.94:H*.82),
        rot=tight?.07:.12*p;
      backDrop(['#212237cb','#6b739bbc','#14192fce'],handOnly?2.7:tight?2.25:1.58,wide?W*.12*p:-W*.02,0,1,tight?.03:0);
      streaks(W*.58,H*.55,.30+.56*p,true);
      const ccx=W*(wide?.56:.64),ccy=H*(tight?.56:.51),chargeLight=g.createRadialGradient(ccx,ccy,0,ccx,ccy,U*.81);
      chargeLight.addColorStop(0,'#e2e7ff60');chargeLight.addColorStop(.34,'#aab8e544');chargeLight.addColorStop(1,'#8997cd00');g.save();g.globalCompositeOperation='screen';g.globalAlpha=p;g.fillStyle=chargeLight;g.fillRect(0,0,W,H);g.restore();
      if(!tight)K.shadow(x,h*.17,.36,y);
      let m;
      const b=tight?mix(.73,1,last):p;
      pixie(x+h*.026*p,y,h,{L:[mix(.04,-.98,b),mix(-.05,-.82,b)],R:[mix(.04,.58,b),mix(-.05,.53,b)],
        ll:[.07,-.05],lr:[.13,-.1*p],wing:-.12+.19*p,wingR:.11+.17*p,tail:.14*p,tilt:-.02,rot,mid:.10,mark:v=>{m=v;}});
      if(m&&p>.12){const l=m.handL,r=m.handR,v=[(l[0]+r[0])*.5,(l[1]+r[1])*.5],u=[Math.max(l[0],r[0])+h*(wide?.043:.028),v[1]];
        const z=Math.min(U*(wide?.75:.58),h*.59),q=tight?1.0:p;
        for(const [i,hand] of[l,r].entries()){
          const dx=u[0]-hand[0],dy=u[1]-hand[1],len=Math.hypot(dx,dy);
          // 手の姿が分かるよう白い中心は開いた手の先へ。手首自体を輪郭発光させない。
          if(len>2)pic('pwBeamV'+((Math.floor(t/50)+i)%4),(hand[0]+u[0])*.5,(hand[1]+u[1])*.5,z*.17*p,len,{rot:Math.atan2(dy,dx)-Math.PI*.5,a:.56*p});
          light('gW',...hand,z*.08*p,.80);
          pic('pwStarV',...hand,z*.18*p,0,{a:p*.83,rot:t/290+i});
        }
        pic('pwShockV',...u,z*(.28+.61*p),0,{rot:t/210,a:.7*p,op:'lighter'});
        pic('pwStarV',...u,z*(.19+.47*p),0,{rot:t/180,a:.92*p});
        for(let j=0;j<(A.lite?8:14);j++){
          const a=j*2.399963+t/337,rr=z*(.26+.35*((j*3+t/20)%11)/11)*(1-.35*p);
          pic('pwStarV',u[0]+Math.cos(a)*rr,u[1]+Math.sin(a)*rr,z*.052,0,{a:.64*p*q,rot:j});
        }
      }
      if(t>3160){const v=seg(t,3160,3250);g.save();g.globalAlpha*=v*.30;const flare=g.createRadialGradient(W*.60,H*.56,0,W*.60,H*.56,U*.67);flare.addColorStop(0,'#ffffff');flare.addColorStop(.25,'#d8e2ff44');flare.addColorStop(1,'#949fce00');g.fillStyle=flare;g.fillRect(0,0,W,H);g.restore();}
      return;
    }
    // 敵の胸だけを狙った光。命中直後ののけぞり、浮く/傾く体、着地の順に反応させる。
    if(t>=3820&&t<4560){
      const ms=t-3820,p=cl(ms/740),shock=1-seg(ms,0,170),air=Math.sin(Math.PI*seg(ms,10,500)),land=Math.sin(Math.PI*seg(ms,505,700)),
        h=wide?H*.80:W*.95,x=wide?W*.66:W*.46,y=wide?H*.98:H*.77,
        ix=x-h*.02,iy=y-h*.55;
      backDrop(['#202543da','#6d7bafaf','#11192dd9'],1.65+.1*p,wide?-W*.11:-W*.05,H*.035*p,1, .045*shock);
      streaks(ix,iy,.94*(1-p),true);
      K.shadow(x-h*.045*air,h*.34,.46*(1-.4*air),y);
      if(A.foe&&gone>0){
        K.mon(A.foe,x-h*(.035*shock+.065*air),y-h*(.040*shock+.10*air-.024*land),h,
          {rot:.20*shock+.14*air-.07*land,sy:1-.045*shock-.028*land,a:gone,flip:false});
      }
      if(ms<320){const xx=wide?-W*.12:W*.03,yy=wide?iy+h*.20:H*.94,L=Math.hypot(ix-xx,iy-yy),ang=Math.atan2(iy-yy,ix-xx)-Math.PI*.5;
        pic('pwBeamV'+(Math.floor(t/50)%4),(xx+ix)/2,(yy+iy)/2,h*(.25+.18*shock),L,{rot:ang,a:1-seg(ms,70,320)});}
      // 白い決めの光は胸の一点、短い衝撃から散る殻へ。顔の明暗を残す。
      P.flare(ix,iy,ms,{r:wide?.85:.59,s:2,c:'V',glow:'gW'});
      pic('pwShockV',ix,iy,h*(.43+1.02*out(p)),0,{a:(1-p)*.86,op:'lighter',rot:.4});
      if(ms<95)pic('pwStarV',ix,iy,h*.45,0,{a:1-seg(ms,45,95),rot:.6});
      P.sparks(ix,iy,ms,h*.70,{c:'V',s:21,n:A.lite?11:24,dur:690});
      if(ms>=510&&!A.kill)P.ground(x,y,ms-510,{r:.43,crack:null});
      if(ms<195)K.shake((1-ms/195)*U*.048);
      return;
    }
    // 空振りの拳を床の高さで独立に見せる。直前の引きの絵で二人は退避済み。
    if(t>=5500&&t<6060&&!A.kill){
      const ms=t-5500,drop=ease(seg(t,5500,5610)),rest=swing(5610,5670,5740,6010),
        h=wide?H*1.18:W*1.18,x=wide?W*.67:W*.89,fy=H*(wide?.80:.79),
        z=h/911,q=mix(.88,.04,drop)+.09*rest,bodyRot=mix(-.05,-.58,drop)+.055*rest,
        pivot=[270,493],finger=[211,827];
      const tip=(a,b)=>{const dx=pivot[0]+(finger[0]-pivot[0])*Math.cos(a)-(finger[1]-pivot[1])*Math.sin(a)-533,
        dy=pivot[1]+(finger[0]-pivot[0])*Math.sin(a)+(finger[1]-pivot[1])*Math.cos(a)-962;
        return [z*(dx*Math.cos(b)-dy*Math.sin(b)),z*(dx*Math.sin(b)+dy*Math.cos(b))];};
      const hit=tip(.04,-.58),pos=tip(q,bodyRot),foot=fy-hit[1],fx=x+pos[0],py=foot+pos[1],hx=x+hit[0];
      backDrop(['#38281f91','#8d5a3296','#150c0bd8'],1.72,-W*.06,H*-.24,1,.035*(1-drop));
      const E=X.d48EnemyArm;
      // この寄りでは顔をカメラ外に出してもよいが、拳と肩から床への道を一枚に収める。
      if(E&&A.foe){
        g.save();g.translate(x,foot);g.rotate(bodyRot);g.scale(z,z);g.translate(-533,-962);
        g.save();g.translate(...pivot);g.rotate(q);g.translate(-pivot[0],-pivot[1]);g.drawImage(E.arm,0,0,1066,1066);g.restore();
        g.drawImage(E.base,0,0,1066,1066);
        g.save();g.translate(...pivot);g.rotate(q*.43);g.translate(-pivot[0],-pivot[1]);g.drawImage(E.joint,0,0,1066,1066);g.restore();g.restore();
      }else if(A.foe){K.mon(A.foe,x-H*.045*drop,fy+h*.10,h,{rot:mix(-.21,.18,drop),sy:1-.04*rest});}
      if(t>=5610){
        P.ground(hx,fy,ms-110,{r:wide?.86:.76,crack:null});
        const ep=out(seg(t,5610,5960));for(let i=0;i<(A.lite?5:10);i++){
          const a=(i*2.3)%Math.PI+Math.PI,rr=U*(.20+.35*((i*53)%11)/11),v=ep;
          pic('pwRock'+i%4,hx+Math.cos(a)*rr*v,fy+Math.sin(a)*rr*v+rr*v*v*.68,U*(.026+.025*(i%3)/2),0,{a:1-v,rot:i+v*3});
        }
        if(t<5780)K.shake(U*.03*(1-seg(t,5610,5780)));
      }else{
        const yy=py-h*.12;g.save();g.globalAlpha=.40*(1-drop);g.strokeStyle='#e7c69b';g.lineWidth=3.4;g.lineCap='round';
        for(let i=0;i<3;i++){g.beginPath();g.moveTo(fx+U*(.14+i*.018),yy-U*(.18+i*.035));g.quadraticCurveTo(fx+U*.07,yy-U*.07,fx-U*.015,yy+U*.035);g.stroke();}g.restore();
      }
      return;
    }
    // 末尾1秒近くまで性格を見せる。ピクシーは小さく前に踏み出し両手を腰へ、
    // ゴーストは肩をすくめ、帽子に片手を添えながら浮いている。
    if(t>=6060){
      const p=ease(seg(t,6060,6880)),step=Math.sin(Math.PI*seg(t,6060,6540)),
        h=wide?H*.84:H*.49,hh=h*(wide?.75:.68),y=wide?H*.93:H*.87,x=wide?W*.40:W*.36;
      backDrop(['#281f376e','#6e513a27','#120b2373'],1.30, W*.03*(1-p),0,1,0);
      const gx=wide?W*.64:W*.70,gy=y-h*(wide?.18:.60)-hh*.034*Math.sin(t/140);
      float('Ghost',gx,gy,hh,{skin:'im',rot:-.10+.085*Math.sin(t/145),tail:.15*Math.sin(t/150),
         hatQ:.045*Math.sin(t/180),L:[mix(281,237,p),mix(727,523,p),-.15],R:[mix(746,795,p),mix(722,438,p),.17]});
      K.shadow(x,h*.17,.39,y);
      pixie(x+h*.036*p,y-h*.035*step,h,{L:[.32+.13*p,-.35-.38*p],R:[.27+.12*p,-.24-.44*p],
        ll:[.09,-.03-.16*step],lr:[.11+.06*step,-.08],wing:-.08+.07*Math.sin(t/160),wingR:.12+.035*Math.sin(t/180),
        tail:.15*Math.sin(t/130),rot:.075*Math.sin(t/170)*(1-.62*p),tilt:-.045+.035*p,mid:.10});
      return;
    }

    // 引きの場面だけ全員を同じ画面に置き、腹を抜ける直線と回避の空きが読み取れる。
    const sweep=swing(3250,3390,3770,3820),pan=(wide?W*.045:W*.035)*sweep;
    backDrop(['#160d294f','#38233924','#150b2075'],1.10+.08*sweep,wide?W*.024*Math.sin(t/420)-pan:W*.015*Math.sin(t/320)-pan,0,.60+.6*sweep,-.012*sweep);
    if(fire>0){
      // 発射の瞬間、照明の暖色を引き、白い光を石畳と柱へ走らせる。顔はまだ重ねない。
      const c=g.createRadialGradient((px+ex)*.5,(py+impact[1])*.5,0,(px+ex)*.5,(py+impact[1])*.5,U*1.14);
      c.addColorStop(0,'#e2e8ff83');c.addColorStop(.4,'#bac7ec46');c.addColorStop(1,'#a5b6e000');
      g.save();g.globalAlpha*=.25+.75*sweep;g.globalCompositeOperation='screen';g.fillStyle=c;g.fillRect(0,0,W,H);g.restore();
      streaks(impact[0],impact[1],.35+.42*sweep,true);
    }
    K.shadow(px,ph*.17,.48, yf); K.shadow(foeX,eh*.37,.42*gone,ef);
    // 飛んでいく先は手先から敵の胸。ゴーストは直線の途中に来る。
    const arms={
      L:[mix(.04,-.98,brace)+startle*.39, mix(-.05,-.82,brace)-startle*.48],
      R:[mix(.04,.58,brace)+startle*.49, mix(-.05,.53,brace)-startle*.61]
    };
    // ゴーレムの拳は石の実画素。実際は誰に当たっても、敵が狙いを外した動きで終わる。
    const enemy=()=>{if(!A.foe||gone<=0)return;const E=X.d48EnemyArm;
      if(E&&punch>.002){
        const z=eh/911;g.save();g.globalAlpha*=gone;g.translate(foeX,foeY);g.rotate(-.10*punch+.10*eFall);g.scale(z,z);g.translate(-533,-962);
        g.save();g.translate(270,493);g.rotate(punch*1.42);g.translate(-270,-493);g.drawImage(E.arm,0,0,1066,1066);g.restore();g.drawImage(E.base,0,0,1066,1066);
        // 肘の実際の多角形の石を回転の半分だけ追わせる。関節の切り口はこの石の裏に隠す。
        g.save();g.translate(270,493);g.rotate(punch*.62);g.translate(-270,-493);g.drawImage(E.joint,0,0,1066,1066);g.restore();g.restore();
      }else K.mon(A.foe,foeX,foeY,eh,{rot:eFall*.23-ready*.075-punch*.13,a:gone,sy:1-.055*ready,flip:false});
    };enemy();
    const ghost=()=>float('Ghost',gx,gy,gh,{skin:'im',rot:.10*(1-peek)+.10*startle-.17*evade-(wide?0:.88*swing(1750,2950,4300,4700)),tail:.11*Math.sin(t/270)+.12*evade,
      L:[mix(281,245,peek)+100*evade,mix(727,580,peek)+45*fire,-.08],R:[mix(746,810,peek)-125*evade,mix(722,455,peek)+205*fire,.08]});
    const ghostShadow=()=>K.shadow(gx,gh*.20,.35,wide?stand-8:Math.max(gy+22,ghostf1+5));
    if(peek<.48){ghostShadow();ghost();}
    let marks;
    pixie(px,py,ph,{...arms,ll:[.03+.15*startle,-.13*startle],lr:[.02+.13*evade,-.12*startle],wing:.03-.23*startle+.19*fire,wingR:.06+.18*fire,tail:.10*Math.sin(t/300)+.18*startle,tilt:-.05-.05*startle,rot:sway,mid:.08,mark:v=>{marks=v;}});
    if(!marks){if(peek>=.48){ghostShadow();ghost();}return;}
    const l=marks.handL,r=marks.handR,mid=[(l[0]+r[0])*.5,(l[1]+r[1])*.5],origin=[Math.max(l[0],r[0])+U*.035,mid[1]-U*.01];
    // 腹の真ん中を通すため浮く高さを変える。縦では光が上へ向かうので、顔は線から左へ逃す。
    const through=[mix(origin[0],impact[0],.48),mix(origin[1],impact[1],.48)];
    const align=swing(1750,2950,4300,4700);
    gx=mix(gx,through[0]+(wide?0:gh*.215),align);gy=mix(gy,through[1]+gh*(wide?.25:.21),align);
    if(peek>=.48){ghostShadow();ghost();}
    // びっくりしたことを絵の姿勢と短い光で見せる。顔の表情は描き換えない。
    if(startle>.02){const [xf,y]=marks.face,x=Math.max(ph*.38,xf);for(let i=0;i<3;i++){const an=-2.1+i*.5,l=U*.042*startle;g.save();g.strokeStyle='#ffe9b6';g.lineCap='round';g.lineWidth=2.5;g.globalAlpha*=startle;g.beginPath();g.moveTo(x-ph*.29+Math.cos(an)*l,y-ph*.26+Math.sin(an)*l);g.lineTo(x-ph*.29+Math.cos(an)*2*l,y-ph*.26+Math.sin(an)*2*l);g.stroke();g.restore();}}
    const laser=(a,b,p,q,width,al)=>{
      if(p<=q || al<=0)return;
      const dx=b[0]-a[0],dy=b[1]-a[1],x=a[0]+dx*(p+q)*.5,y=a[1]+dy*(p+q)*.5,n=Math.hypot(dx,dy)*(p-q),ang=Math.atan2(dy,dx);
      // 白い芯を一本の直線で描き、外縁の銀白の強弱は元絵の光線を重ねる。
      // 発光部の断面以外は新規のキャラ絵や輪郭を一切作らない。filter は使用しない。
      g.save();g.translate(x,y);g.rotate(ang);g.globalAlpha*=al;const r=width*.50,
        grad=g.createLinearGradient(0,-r,0,r);
      [[0,'#c7d5ff00'],[.13,'#c2cfea20'],[.30,'#e8eeff70'],[.42,'#f4f8fff8'],[.47,'#ffffff'],[.53,'#ffffff'],[.58,'#f4f8fff8'],[.70,'#e8eeff70'],[.87,'#c2cfea20'],[1,'#c7d5ff00']].forEach(([v,c])=>grad.addColorStop(v,c));
      g.fillStyle=grad;
      // 直角の切れ端に見せず、細い根元から太く走って先端へなめらかにしぼる。
      g.beginPath();g.moveTo(-n*.50,0);g.quadraticCurveTo(-n*.45,-r*.72,-n*.27,-r*.95);
      g.quadraticCurveTo(n*.15,-r,n*.43,-r*.58);g.quadraticCurveTo(n*.5,-r*.16,n*.5,0);
      g.quadraticCurveTo(n*.5,r*.16,n*.43,r*.58);g.quadraticCurveTo(n*.15,r,-n*.27,r*.95);
      g.quadraticCurveTo(-n*.45,r*.72,-n*.5,0);g.closePath();g.fill();
      // 細い筋も先が明るく、後ろが消える。芯に沿ってだけ動く。
      for(let i=0;i<3;i++){const u=((i*.283+t/180)%1),f=(i%2?1:-1)*r*.27,d=n*(.09+.05*(i%3)),from=-n*.5+u*n,to=Math.min(n*.5,from+d);
        if(to-from<.5)continue;const l=g.createLinearGradient(from,f,to,f);l.addColorStop(0,'#ffffff00');l.addColorStop(.75,'#ffffffc0');l.addColorStop(1,'#ffffff00');
        g.strokeStyle=l;g.lineWidth=Math.max(.7,width*.018);g.lineCap='round';g.beginPath();g.moveTo(from,f);g.lineTo(to,f);g.stroke();}
      g.restore();
      pic('pwBeamV'+(Math.floor(t/50)%4),x,y,width,n,{rot:ang-Math.PI*.5,a:al*.60,op:'source-over'});
    };
    // 2つの手に先に光が集まり、2本の細い光が合わさって大きい一撃になる。
    const charge=swing(2640,3160,3350,3500),flight=seg(t,3250,3820),trail=seg(t,3980,4420);
    if(charge>0){for(const hand of [l,r]){light('gW',...hand,U*.052*charge,.88);pic('pwStarV',...hand,U*.085*charge,0,{a:.95,rot:t/380});}}
    if(t>=3250&&t<4440){const v=out(seg(t,3250,3440)),a=1-ease(trail);for(const hand of[l,r])laser(hand,origin,v,trail,U*.105,a);
      const end=flight,start=trail*.98;
      const width=U*(wide?.36:.20)*(1+.07*Math.sin(t/50));
      const gx0=through[0],gy0=through[1],rx=gh*.21,ry=gh*.21;
      // すり抜けた腹の中は光を弱くし、体を残す。同じ光を二重に重ねないよう排他的に切る。
      g.save();const outside=new Path2D();outside.rect(-100,-100,W+200,H+200);outside.ellipse(gx0,gy0,rx,ry,0,0,Math.PI*2);g.clip(outside,'evenodd');laser(origin,impact,end,start,width,a);g.restore();
      g.save();g.beginPath();g.ellipse(gx0,gy0,rx,ry,0,0,Math.PI*2);g.clip();laser(origin,impact,end,start,width*.67,a*.54);g.restore();

      // 光が通った腹だけに短い小さな分散輪。入り口・出口が見え、顔を覆わない。
      const midArc=swing(3470,3590,3710,3900),hx=mix(origin[0],impact[0],.43),hy=mix(origin[1],impact[1],.43);
      if(midArc>0)pic('pwShockV',hx,hy,gh*.29,0,{a:midArc*.74,op:'lighter',rot:.7});
      if(end<.99){const bx=mix(origin[0],impact[0],end),by=mix(origin[1],impact[1],end);pic('pwStarV',bx,by,U*.15,0,{a:a*.9,rot:.3});}
    }
    // 一撃の数字は共通の表示。胸の当たりから短い光と細かな光の粒が散る。
    if(t>=3820&&t<4560){const ms=t-3820,p=cl(ms/740),sz=U*(wide?.59:.37),al=1-p;
      pic('pwStarV',...impact,sz*(.55+.55*out(p)),0,{a:(1-seg(t,3820,4100))*.94,rot:.65});
      pic('pwShockV',...impact,sz*(.36+1.5*out(p)),0,{a:al*.9,op:'lighter',rot:.2});
      P.sparks(...impact,ms,sz*.65,{c:'V',s:21,n:A.lite?7:13});
      if(ms<165)K.shake((1-ms/165)*U*.016);
    }
    // 敵の見当違いの拳は味方より下に。二人が距離を取り、何にも当たらず石床をたたく。
    if(!A.kill&&t>=5290&&t<6070){const qp=seg(t,5290,5670),k=1-seg(t,5670,6070),sx=foeX-eh*.56,sy=foeY-eh*.2;
      if(qp<.95){g.save();g.globalAlpha*=k*.7;g.strokeStyle='#e7c69b';g.lineWidth=3.2;g.lineCap='round';g.beginPath();g.ellipse(sx+eh*.20,sy-eh*.22,eh*.35,eh*.30,-.68,Math.PI*.68,Math.PI*(.68+.75*out(qp)));g.stroke();g.restore();}
      if(t>=5600){P.ground(sx,sy+eh*.25,t-5600,{r:.52,crack:null});if(t<5780)K.shake(U*.018*(1-seg(t,5600,5780)));}
    }
    if(t>=5960&&!A.kill){const p=seg(t,5960,6180);for(let i=0;i<3;i++){const a=i*Math.PI*2/3+t/190;pic('pwStarV', foeX+Math.cos(a)*eh*.16,foeY-eh*1.07+Math.sin(a)*eh*.065,U*.033,0,{a:.58*(1-.3*p)});}}
  }
});

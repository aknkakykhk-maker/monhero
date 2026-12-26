// 原画の毛先と雲のスカートを準備。接点に使う部分だけを切り出す。
const beatQuestD55Tufts=(()=>{
  const memo=new WeakMap();
  return (K,ky,dr)=>{
    const im=K.X.skin(ky,'im'),dress=K.X.skin(dr,'im');
    if(memo.has(im))return memo.get(im);
    const canvas=(w,h,fn)=>{
      const c=document.createElement('canvas');
      c.width=w;c.height=h;fn(c.getContext('2d'));return c;
    };
    const {core,parts}=beatQuestKyubiPieces(ky,im);
    // 染めた子も、毛の根元と毛先をそれぞれ本人の色でつなぐ。
    const sample=(x,y,c)=>beatQuestRigPick(K.X,ky,[0,0,789,916],'im',x,y,c);
    const root=sample(590,579,[249,179,111]),tip=sample(691,707,[246,236,213]);
    const shade=(rgb,v)=>'rgb('+rgb.map(c=>Math.round(v>0?c+(255-c)*v:c*(1+v))).join(',')+')';
    const tail=canvas(308,176,q=>{
      q.translate(12,90);
      const outline=new Path2D('M0 0 Q28 -42 78 -50 L65 -57 Q103 -64 128 -60 Q207 -74 274 -11 L285 -5 Q223 59 148 64 L156 72 Q107 75 68 55 L78 53 Q32 47 0 0Z');
      q.save();q.clip(outline);
      const fur=q.createLinearGradient(0,-65,0,66);
      for(const [t,c] of [[0,shade(tip,-.08)],[.47,shade(tip,.19)],[1,shade(tip,-.13)]])fur.addColorStop(t,c);
      q.fillStyle=fur;q.fillRect(-4,-88,300,175);
      const p=parts.right;
      q.save();q.scale(1.055,1.32);q.rotate(-.88);q.drawImage(p.cv,p.u-566,p.v-537);q.restore();
      // 尾の奥を補い、付け根の毛束を毛先の中へ流す。
      const golden=q.createLinearGradient(0,-47,0,54);
      for(const [t,c] of [[0,shade(root,.49)],[.43,shade(root,.078)],[1,shade(root,-.21)]])golden.addColorStop(t,c);
      q.fillStyle=golden;
      q.fill(new Path2D('M-6 -68 L112 -68 L77 -49 Q110 -42 167 -47 Q137 -30 125 -14 L144 -17 Q133 -2 103 10 L124 14 Q115 22 93 27 L107 31 Q72 40 69 50 L95 67 H-6Z'));
      q.fillStyle='#fff9e34a';q.fill(new Path2D('M22 -12 Q75 -49 128 -41 Q96 -33 71 -15 L81 -19 Q64 -9 22 -12Z'));
      q.restore();q.strokeStyle=shade(root,-.41);q.globalAlpha=.53;q.lineWidth=1.35;q.stroke(outline);
    });
    const puff=canvas(432,232,q=>{
      const [x,y,w,h]=dr.r,k=dress.width/(dr.im.naturalWidth||dr.im.width);
      q.scale(2,2);q.translate(-47,-204);
      q.clip(new Path2D('M50 270 Q47 247 81 247 Q84 219 115 223 Q127 201 162 209 Q180 213 182 221 Q212 205 241 236 Q261 261 252 280 Q270 319 230 318 Q204 315 190 304 L162 293 Q150 293 133 279 L118 276 Q67 311 50 270Z'));
      q.drawImage(dress,x*k,y*k,w*k,h*k,0,0,357.5,512);
    });
    const data={tail,puff,core};
    memo.set(im,data);return data;
  };
})();

// d55 専用。組んだ手をほどき、肘を先に開き、手首を返して肉球に触れる。
// 原画の右手は指先まで見えている。隠れた左の指も右手を反転して使う。
const beatQuestD55Arms=(()=>{
  const cache=new WeakMap();
  const cut=(core)=>{
    const crop=(x,y,w,h,paint)=>{
      const cv=document.createElement('canvas');cv.width=w;cv.height=h;
      const c=cv.getContext('2d');c.translate(-x,-y);
      const copy=(path,sx=0,sy=0,sw=789,sh=916,dx=0,dy=0,dw=789,dh=916)=>{
        c.save();c.clip(new Path2D(path));c.drawImage(core,sx,sy,sw,sh,dx,dy,dw,dh);c.restore();
      };
      paint(c,copy);return cv;
    };
    // 肘の内側は髪の青、腰の左右は帯、手の下は裾の同じ色でつなぐ。
    const back=crop(293,306,244,233,(c,copy)=>{
      for(const side of [1,-1]){
        c.save();c.translate(415,0);c.scale(side,1);c.translate(-415,0);
        // 髪の陰が肘の下に続く。手前の房を重ね、下端は毛の方向に尖らせる。
        copy('M336 318L366 320L374 342L370 403L350 454L300 441L310 396Z',332,269,20,42,299,310,79,146);
        copy('M331 305Q356 382 319 449L320 435Q311 453 289 476Q304 436 300 422Q320 363 331 305Z',314,247,18,67,277,305,76,176);
        copy('M342 326Q361 383 341 459L338 440L323 463L330 413Q334 385 342 326Z',345,271,15,38,312,323,52,147);
        copy('M315 418Q312 442 290 466Q305 466 318 445L313 466Q332 442 330 386Z',310,283,15,45,281,382,51,96);
        copy('M374 367L375 402L358 429L351 448L382 426L384 385Z',383,383,17,33,349,360,39,94);
        c.restore();
      }
      copy('M349 449L365 427L374 422L376 428L391 422L396 430L403 424L411 434L424 426L429 432L439 425L446 430L455 422L466 426L483 451L502 485L450 535L383 535L336 485Z',380,533,106,36,332,420,175,121);
      copy('M346 469L329 489L333 483L343 467L357 438L366 432L356 461L354 485Z',346,488,16,37,327,431,40,61);
      copy('M483 437L496 464L502 482L490 474L477 443Z',489,482,12,31,475,435,29,52);
    });
    const arm=crop(307,316,73,130,(c,copy)=>{
      copy('M344 341Q351 326 365 323L376 330L368 349L372 370L339 433L318 427L323 406Z');
      c.globalCompositeOperation='destination-over';
      copy('M348 342A15 15 0 1 1 378 342L365 371L341 356Z',354,353,10,20,339,325,40,50);
      copy('M328 392L352 404L343 428Q331 445 312 431Z',335,389,13,13,310,390,51,59);
    });
    const cuff=crop(381,401,153,128,(c,copy)=>{
      copy('M388 484L399 470L413 460Q456 439 475 417Q487 404 505 406L520 409L518 416L528 421L523 433L518 432L521 438L514 445L447 490L449 498L444 496L448 504L443 506L445 514L435 515L437 523L424 519L415 520L404 518L411 510L398 514L396 508L404 497L391 502L388 498L397 482L391 484Z');
    });
    return {back,arm,cuff};
  };
  return (g,core,reach=0,off=0)=>{
    if(reach<=0&&off<=0)return [435,521];
    if(!cache.has(core))cache.set(core,cut(core));
    const {back,arm,cuff}=cache.get(core);
    g.drawImage(back,293,306);
    const open=(v,s)=>{
      const q=Math.min(1,Math.max(0,v)),a=.923*q+.11*Math.sin(Math.PI*q);
      const b=2.21*q-.073*Math.sin(Math.PI*q),w=-.115*Math.sin(Math.PI*q);
      // 肩 (363,343) → 肘 (329,425) → 手首 (397,468)。
      const ex=363-34*Math.cos(a)-82*Math.sin(a),ey=343-34*Math.sin(a)+82*Math.cos(a);
      g.save();g.translate(415,0);g.scale(s,1);g.translate(-415,0);
      g.save();g.translate(363,343);g.rotate(a);g.drawImage(arm,307-363,316-343);g.restore();
      g.translate(ex,ey);g.rotate(b);
      // 指と袖は手首で重ね、曲げても肌がのぞかないようにする。
      g.translate(68,43);g.rotate(w);g.translate(-68,-43);
      g.scale(-1,1);g.drawImage(cuff,381-501,401-425);g.restore();
      const x=68*Math.cos(b)-43*Math.sin(b)+42*Math.cos(b+w)-31*Math.sin(b+w);
      const y=68*Math.sin(b)+43*Math.cos(b)+42*Math.sin(b+w)+31*Math.cos(b+w);
      return [ex+x,ey+y];
    };
    const tip=open(reach,1);open(off,-1);return tip;
  };
})();

// もふもふ頂上決戦。尾の束とスカートの雲が出会い、指が順番にふくらんでから一度だけ当たる。
const beatQuestD55Pad = (make, toe) => make(420, 420, (g) => {
  g.translate(210, 210);
  const oval = (x, y, w, h, color, r=0) => {
    g.beginPath(); g.ellipse(x,y,w,h,r,0,Math.PI*2); g.fillStyle=color; g.fill();
  };
  const radial = (x,y,r,colors) => {
    const q=g.createRadialGradient(x,y,0,x,y,r);
    colors.forEach((c,i) => q.addColorStop(i/(colors.length-1),c));
    return q;
  };
  const wool = ['#fffdec','#fff4d5','#ffcbab','#e999bf'];
  oval(0,0,172,170,radial(-86,-96,311,wool));
  for(let i=0;i<23;i++){
    const a=Math.PI*2*i/23, x=147*Math.cos(a), y=147*Math.sin(a), h=42+10*Math.sin(i*4);
    oval(x,y,h*1.1,h,radial(x-h*.28,y-h*.48,h*1.7,wool));
  }
  oval(0,0,188,188,radial(0,0,191,['#fffde8','#fffdec','#fffce98f','#fff1f000']));
  if(toe) {
    oval(0,7,109,146,'#ad445f86'); oval(0,0,107,142,radial(-46,-88,263,['#fff1de','#ff8e9c','#ec487a','#c12f69']));
    oval(-46,-81,39,15,'#fff4d8',-.54);
  } else {
    const p = new Path2D('M-94 78 C-172 63 -122 7 -83 -21 C-64 -43 -60 -110 0 -110 C61 -110 59 -45 87 -20 C159 30 143 112 67 84 Q0 58 -60 83 Q-80 88 -94 78Z');
    g.fillStyle = radial(-50,-72,201,['#ffdfcf','#ff8d98','#ee5074','#af386e']);
    g.fill(p); g.strokeStyle = '#eb647f'; g.lineWidth = 4; g.stroke(p);
    oval(-27,-83,22,8,'#fffddf',-.5); oval(-92,9,12,5,'#ffe4da',-.6);
  }
});
const BEAT_QUEST_SCENE_D55 = Object.freeze({
  flow: [0,1,2,3,4,'N',[0,7870],[7870,9160,5]], again: [0,9160], key: [3510,5790], hits: [5400],
  stage: {
    sheets: ['sc:skyDay','sc:skyCloud','pw:starM'], rigs:{ Dreamy:BEAT_QUEST_RIG_DREAMY },
    team:[['im'],['im']],foe:['im'],tex:['d55Palm','d55Toe','pwStarM','pwSparkM','pwShockM','gP','gC','gY','gW'],
    make: Q=>({...beatQuestPowerCut(Q,['M']),d55Palm:()=>beatQuestD55Pad(Q.make,false),d55Toe:()=>beatQuestD55Pad(Q.make,true)}),
    warm: (X,A)=>[()=>{const o=A.team[0].art;if(o) beatQuestKyubiPieces(o,X.skin(o,'im'));}]
  },
  num: (t,wide)=>wide?[.147,.144,.81]:[.5,.914],
  se: [[30,'k-gust-1',-7],[480,'k-whip-1',-5],[920,'mb-p-boing',-4],[1330,'mb-p-bubble',-6],
    [1640,'mb-p-glint',-5],[1990,'k-gust-2',-4],[2550,'mb-p-heart-pop',-3],[2840,'mb-p-bell',-5],[3170,'mb-p-boing',-5],
    [3460,'mb-p-boing',-6],[3700,'mb-p-glint',-2],[4180,'k-foot-1',-6],[4420,'mb-p-tense',-5],
    [4890,'k-whip-1',-2],[5220,'k-gust-1',-3],[5400,'k-body-2',0],[5420,'low-3',-2],
    [5650,'mb-p-boing',0],[5750,'k-blast-1',-3],[6050,'mb-p-soar',-3],[6420,'mb-p-glint',-1],[6850,'mb-p-pop-s',-5],
    [7180,'mb-p-boing',-6],[7450,'mb-p-bubble-pop',-4],[7820,'mb-p-cloth',-4],[8180,'mb-p-kiss',-6],[8820,'mb-p-heart-pop',-6]],
  draw:(K0,t)=>{
    const K=beatQuestStageKit(K0),{g,A,cap,W,H,wide,cx,pic,seg,mix,rnd,limp,light}=K;
    const [ky,dr]=cap.map(v=>v.art),fox=beatQuestKyubiKit(K),dream=beatQuestDreamyKit(K);
    // 手とそでに視線が追いつくまで、受け渡しの前後を半速にする。
    if(t>2110)t=t<2810?2110+(t-2110)*.5:t-350;
    const P=beatQuestPowerKit(K),ms=t-5050;
    // 肉球の押し込みを80ms見せてから、弾みの途中で元の時刻に戻す。
    if(ms>=0&&ms<290)t=5100+240*seg(ms,80,290);
    const p=(a,b)=>seg(t,a,b),e=(a,b)=>{const q=p(a,b);return q*q*(3-2*q);};
    const {sin,cos,PI}=Math,N=Math.min(W,H),S=N/390,arc=(a,b)=>sin(PI*p(a,b));
    const sky=A.sheets['sc:skyDay'],cloud=A.sheets['sc:skyCloud'];
    const merge=e(1720,2470), release=e(2520,3150), aim=e(3170,4030), wind=e(4010,4560);
    const rush=p(4550,5050)**2, crash=e(5050,5180), recoil=e(5190,5490);
    const kick=1-(1-p(5290,6090))**2, finish=e(5970,6580),stage=aim-finish;
    const brace=wind-rush, squeeze=crash-recoil,hit=arc(5040,5490);
    const dark=.15*(e(1400,2210)-e(5380,6100))+.43*(wind-e(5180,5750));
    const night=e(3110,4400)-e(5280,6490),pink=e(490,2130)-e(3160,3850)+e(5840,6970);
    // 雲海の高さも変える。押し込むときは手前の雲を流し、戻るときは桃色に染める。
    K.fill('#308edf');
    if(sky)pic(sky,cx,H*.46,Math.max(W,H)*1.05);
    const skyTint=g.createLinearGradient(0,0,0,H);
    skyTint.addColorStop(0,'#36258d'); skyTint.addColorStop(.5,'#fb89b5'); skyTint.addColorStop(1,'#ffca92');
    g.save();g.globalAlpha=.42*pink;g.fillStyle=skyTint;g.fillRect(0,0,W,H);g.restore();
    for(let i=0;i<3;i++){
      const q=.66+rnd(i+3)*.68;
      const x=((rnd(7*i+1)+2-t/40000-.5*rush*q)%1.5-.25)*W;
      pic(cloud,x,H*(.13+.61*rnd(i*7+32))+N*.14*night,N*q,0,{a:.31+q*.15});
    }
    for(let i=0;i<3;i++){
      const u=(i-.5)+.06*sin(t/1120+i);
      pic(cloud,W*(.35+u*.52),H*(.93-.104*pink)+S*11*sin(i+t/371),Math.max(W*.81,N*.99),0,{flip:i===1});
    }
    if(!wide)pic(cloud,cx,H*1.025,W*2.88);
    if(dark>0)K.fill('#250f47',dark);
    const flare=(x,y,r,a=1,c='#fff5cc')=>{
      if(r<.6||a<=0)return;
      g.save();g.translate(x,y);g.scale(r,r);g.globalAlpha*=a;g.beginPath();
      for(let j=0;j<8;j++){const d=j%2?.16:1;g.lineTo(d*cos(j*PI/4)*.74,d*sin(j*PI/4));}
      g.fillStyle=c;g.fill();g.restore();
    };
    const ring=(x,y,r,aspect,w,c,a)=>{
      if(a<=0||r<1)return;
      g.save();g.globalAlpha*=a;g.beginPath();g.ellipse(x,y,r,r*aspect,wide?0:PI*.5,0,PI*2);
      g.strokeStyle=c;g.lineWidth=w*S;g.stroke();g.restore();
    };
    const paw=(x,y,size,tilt,stamp=false)=>{
      if(size<.002)return;
      g.save();g.translate(x,y);g.rotate(tilt);
      g.scale(size*(1+.23*squeeze),size*(1-.37*squeeze));
      pic('d55Palm',0,15,196);
      for(let i=0;i<4;i++){
        const b=seg(t,2600+i*146,2900+i*146),d=PI*(i-1.5)*.217;
        const w=b*(1+.27*sin(PI*b)+.045*sin(t/88+i));
        if(w>0)pic('d55Toe',94*sin(d)*w,18-105*cos(d)*w,68*w,0,{rot:d*.63});
      }
      if(!stamp&&t>3160&&t<3830){
        const v=p(3160,3830);
        flare(-88+172*v,14-53*sin(v*PI),37*sin(v*PI),1,'#fff');
      }
      g.restore();
    };
    // 二人が踏み込み、尾と袖を合わせる。肉球が膨らむ反動で離れる。
    const bob=sin(t/212),fall=1-e(0,660),bounce=arc(710,1320)+.68*arc(1320,1800);
    const jump=arc(4510,5220),throwing=arc(4350,5520);
    const meet=e(1680,2310)-e(2490,3290),clap=arc(2150,2780),fly=arc(1690,2490);
    const nest=e(5910,6780),catchIt=arc(6330,6770),bat=arc(6600,7100);
    const nap=e(7180,7870),pat=arc(7650,8260),startle=arc(7780,8340);
    const two=arc(700,3200);
    const kyH=N*((wide?.624:.532)*(1-.215*stage)+(wide?.213:.056)*meet+(wide?.234:.105)*nest);
    const drH=N*((wide?.612:.545)*(1-.225*stage)+(wide?.18:.065)*meet+(wide?.217:.094)*nest);
    const standK=mix(W*(wide?.226:.264),W*(wide?.115:.245),stage);
    const standD=mix(W*(wide?.781:.742),W*(wide?.29:.749),stage);
    const kx=mix(mix(standK,cx-kyH*(wide?.282:.305),meet),cx-kyH*(wide?.39:.34),nest)+S*(-33*fall-10*brace+10*jump-7*startle);
    const dx=mix(mix(standD,cx+drH*(wide?.44:.382),meet),cx+drH*(wide?.368:.345),nest)+S*(26*fall-9*brace+12*jump-12*nap);
    const kyY=mix(H*(wide?.918:.805),H*(wide?.947:.692),meet+nest)
      +S*(7*bob-48*fall-34*fly+10*clap+(wide?0:16)*meet+17*brace-43*jump+9*hit-12*catchIt-15*startle+56*arc(5930,6550));
    const drY=mix(H*(wide?.91:.82),H*(wide?.947:.694),meet+nest)
      +S*(-9*bob-49*fall-23*bounce-22*fly+6*clap+(wide?-4:4)*meet+21*brace-42*jump+13*hit-12*bat+23*nap);
    const ax=cx,ay=mix(H*(wide?.51:.386+.088*stage),H*(wide?.496:.57),meet);
    const destX=W*(wide?.835:.5), destY=H*(wide?.886:.311);
    const tx=destX-(wide?.203*N:0),ty=destY-N*(wide?.31:.108);
    // 尾の持ち主から雲の持ち主へ。技名の下に顔を置き、糸が出会う前に全景へ戻す。
    g.save();
    if(!A.calm&&t<2210){
      const left=t<1060;
      const u=left?e(120,440):1-e(1670,2210);
      const scale=1+u*(left?1.38+.2*e(420,1060):1.46+.21*e(1060,1730));
      const x=left?kx:dx,y=left?kyY-kyH*.758:drY-drH*.751;
      const gx=W*(wide?(left?.289:.70):(left?.405:.595)),gy=H*(wide?.611:.445);
      g.translate(mix(x,gx,u),mix(y,gy,u));g.scale(scale,scale);g.translate(-x,-y);
      const x0=left?kx:dx;
      pic('pwStarM',x0,y,N*.81,0,{a:.57*u,rot:t*.00094});
      light(left?'gY':'gC',x0,y,N*.573,u*.75);
    }
    if(!A.calm&&t>=2020&&t<2960){
      const u=e(2020,2260)-e(2470,2960),z=1+u*(wide?.024:.037);
      g.translate(cx,ay);g.scale(z,z);g.translate(-cx,-ay);
    }
    if(!A.calm&&ms>=0&&ms<540)P.quake(ms,.045);
    // 影の向こうで開いた9本の尾。毛先はキュービ本人の原画から取り、根元から順にしならせる。
    const {tail,puff,core}=beatQuestD55Tufts(K,ky,dr);
    const fur=(x,y,xx,yy,width,alpha=1)=>{
      const L=Math.hypot(xx-x,yy-y);
      if(L<1||alpha<=0)return;
      g.save();g.translate(x,y);g.rotate(Math.atan2(yy-y,xx-x));g.scale(L/282,width/139);
      g.globalAlpha*=alpha;
      g.drawImage(tail,-12,-90);g.restore();
    };
    if(t<3400){
      const f=e(140,740)-e(2770,3350),angle=arc(260,1850);
      for(let i=0;i<9;i++){
        const r=i/8,an=PI*(1.1-1.04*r)+.071*sin(i+t/228);
        const L=kyH*(.27+.288*f+.064*angle+.041*cos(8*r+t/174));
        const x=kx+kyH*(r-.5)*.36,y=kyY-kyH*.35;
        fur(x,y,x+L*cos(an),y-L*sin(an),kyH*(.154+.097*f),f);
      }
    }
    const charge=e(1040,1560)-e(1760,2040);
    const invite=e(330,930)-e(2760,3180);
    const reach=Math.min(1,.04+.56*invite+.69*meet+.96*throwing+.8*catchIt+.54*nest);
    const off=Math.min(1,.07+.33*invite+.32*meet+.6*jump+.37*startle);
    const kr=.035*sin(t/290)+.096*meet-.18*brace+.279*throwing-.115*catchIt+.083*nest-.254*startle;
    const lantern=fox(ky,kx,kyY,kyH,{fan:.57*bob+.83*two-.4*brace+.7*startle,sway:sin(t/150),rot:kr,mid:.45,flip:true});
    g.save();g.translate(kx,kyY-kyH*.45);g.rotate(kr);g.translate(0,kyH*.45);
    const k=kyH/916;
    g.scale(-k,k);g.translate(-394.5,-916);
    const [ux,uy]=beatQuestD55Arms(g,core,reach,off);
    g.restore();
    const rx=(394.5-ux)*k,ry=(uy-916)*k+kyH*.45;
    const hx=kx+rx*cos(kr)-ry*sin(kr),hy=kyY-kyH*.45+rx*sin(kr)+ry*cos(kr);
    const blink=Math.max(arc(1210,1430),arc(2340,2530),arc(4460,4690),arc(6820,7020),nap);
    const hands=dream(dr,dx,drY,drH,{
      L:.14+.75*meet+.11*bob-.42*charge+1.02*throwing+.96*bat+.42*nest-.49*nap,
      R:.16+.94*fly-.27*charge+1.121*throwing-.092*bob+.82*bat+.21*nest-.16*nap,
      rot:-.048-.16*bounce-.071*meet-.19*brace+.282*jump-.118*bat-.398*nap+.046*pat,
      mid:.5,beads:.19*sin(t/121)+.35*nap,hair:.11*cos(t/141)+.12*jump,
      head:[.092*sin(t/205)-.104*meet+.241*catchIt-.29*nap,-11*meet-28*nap,12*bounce+18*nap],
      shut:blink
    });
    // ドリーミィがつかんだ雲を袖の先へ。二人の手に合わせた接点でだけ光る。
    if(t>1110&&t<3450){
      const [sx,sy]=hands.L;
      const pass=e(1480,2320),spread=e(2310,2690),vanish=1-e(2660,3420);
      const x=mix(hx,cx,spread),y=mix(hy,ay,spread);
      const xx=mix(mix(dx-drH*.13,sx,pass),cx,spread),yy=mix(mix(drY-drH*.33,sy,pass),ay,spread);
      const cloudSize=drH*(.117+.125*pass+.161*spread);
      for(let i=0;i<3;i++){
        const a=i*2.05+t/394,q=e(1110+i*60,1580+i*72)*vanish;
        pic(puff,xx+cloudSize*(.435+.14*cos(a)),yy+cloudSize*(.25+.146*sin(a)),cloudSize,0,{rot:-.33+.51*sin(a),a:q});
      }
      if(t>1580){
        const grow=e(1590,2300);
        const u=kx+kyH*.095,v=kyY-kyH*.328;
        fur(u,v,mix(u,x+kyH*.056,grow),mix(v,y+kyH*.093,grow),kyH*.211,grow*vanish);
        if(lantern)flare(...lantern,S*(6+16*grow));
      }
      if(t>2370){
        const c=arc(2370,2780);
        pic('pwStarM',(x+xx)/2,(y+yy)/2,N*(.06+.715*c),0,{a:c*.59,rot:t/417});
        light('gY',(x+xx)/2,(y+yy)/2,N*.28,c*.55);
        for(let i=0;i<13;i++){
          const a=i*2.4,v=N*(.16+.352*rnd(i))*p(2240,2930);
          flare(cx+v*cos(a),ay+v*sin(a),S*(5+10*rnd(i+9))*c);
        }
      }
    }
    if(t>3120&&t<6200){
      const enter=e(3120,3990),v=enter*(1-e(5760,6200));
      const fx=destX+N*((wide?.38:.084)*(1-enter)+.022*crash+(wide?.157:-.18)*kick);
      const fy=destY-N*((wide?.38:.243)*sin(PI*kick)+.428*kick)+N*.082*squeeze;
      const h=N*(wide?.554:.416)*(1-.897*kick);
      pic(cloud,fx,destY+S*7,N*.73,0,{a:v*(1-kick)});
      limp(A.foe,fx,fy,h,{a:v,rot:(wide?.084:-.038)*sin(t/276)+.14*squeeze+kick*5.75,bend:-.22*squeeze,sy:1-.12*squeeze});
      if(t>5090) paw(fx,fy-.57*h,.00125*h*e(5090,5300)*(1-e(5750,6040)),.19+kick*5.75,true);
    }
    const px=mix(ax,tx-(wide?N*.151:0),rush)-N*(wide?.071:.01)*brace+(wide?1:0)*N*(.058*crash-.192*recoil);
    const py=mix(ay,ty+(wide?0:N*.146),rush)+N*(wide?.06:.125)*brace+N*(wide?-.12*recoil:-.048*crash+.123*recoil);
    const z=S*(wide?1.016:.879)*e(2360,3130)*(1+.116*arc(2840,3550)-.19*brace+.12*rush)*(1-e(5440,6060));
    // 合流点からふくらんだ肉球を、深く引いて一気に押し込む。
    const glow=.56*arc(2490,3510)+brace*.49;
    if(glow>0) {
      light('gP',px,py,N*.666,glow*.44);
      light('gW',px,py,N*.26,glow*.66);
      if(t>2460)ring(px,py,N*(.07+.41*e(2460,3400)),1,3,'#ffedc9',arc(2460,3400));
    }
    // 同時に押した力が発射方向に走る。金は手から、青は袖から肉球へ。
    if(t>4350&&t<5120){
      const a=e(4350,4610)-e(4910,5120);
      for(const side of [1,-1]){
        const [x,y]=side>0?[hx,hy]:hands.R, c=side>0?'gY':'gC';
        const tx=px-(wide?N*.148:side*N*.082),ty=py+(wide?side*N*.079:N*.14);
        const q=e(4450,4770);
        light(c,x,y,N*.14,.79*a);
        for(let i=0;i<7;i++){
          const u=q*(1-i*.147),bend=sin(u*PI)*N*.137*side;
          const xx=mix(x,tx,u)+(wide?0:-bend),yy=mix(y,ty,u)+(wide?bend:0);
          light(c,xx,yy,N*(.028+.061*u),a*(.93-.087*i));
          flare(xx,yy,S*(3+9*u),a,side>0?'#fff1b5':'#c7ffff');
        }
      }
    }
    if(t>4350&&t<5340){
      const v=arc(4350,5340);
      for(let i=0;i<26;i++){
        const a=i*2.4,b=rnd(i+14),hue=['#ffd579','#ffffff','#ff95cc'][i%3];
        const q=(t/406+b*3)%1,d=N*(.34+.55*(1-q)),r=N*(.19+.251*b);
        g.save();g.translate(px,py);if(!wide)g.rotate(-PI/2);
        g.translate(-d,r*sin(a));g.rotate(-sin(a)*.156);
        const tip=S*(72+125*rush)*(.4+q);
        const stroke=g.createLinearGradient(0,0,tip,0);
        stroke.addColorStop(0,hue+'00');stroke.addColorStop(1,hue);
        g.fillStyle=stroke;g.globalAlpha*=v*.67*sin(q*PI);
        g.beginPath();g.moveTo(0,-S*3);g.lineTo(tip,0);g.lineTo(0,S*3);g.fill();g.restore();
      }
      for(let i=1;i<3;i++){
        const a=i*.142,k=seg(t,4750+i*46,4900+i*46);
        ring(px-(wide?N*a:0),py+(wide?0:N*a),(.017+.074*k)*N,3.1,3,'#fff6a2',v*k*.67);
      }
    }
    if(ms>=0&&ms<470){
      P.flare(tx,ty,Math.max(ms,80),{c:'M',r:.76,s:4});
      if(ms>80)pic('pwShockM',tx,ty,N*(.53+1.1*e(80,470)),0,{a:1-e(80,470)});
    }
    if(z>.001){
      const angle=(wide?1.36:-.07)*rush+sin(t/245)*.106+(1-release)*1.027;
      if(t>4680&&t<5140)for(let i=4;i>0;i--){
        g.save();g.globalAlpha*=.16*arc(4680,5140);
        paw(px-(wide?N*.066*i:0),py+(wide?0:N*.068*i),z*(1-.086*i),angle,true);
        g.restore();
      }
      paw(px,py,z,angle);
      for(let i=0;i<15;i++){
        const a=t/770+i*2.4;
        flare(px+cos(a)*z*137,py+sin(a)*z*133,z*(6+5*sin(i+t/70)));
      }
    }
    if(t>=5050&&t<6200){
      const v=p(5050,5880),u=1-(1-v)**3;
      light('gY',tx,ty,N*.54,1-v);light('gW',tx,ty,N*.29,1-e(5130,5400));
      for(let i=0;i<3;i++){
        const q=p(5050+i*74,5730+i*115);
        ring(tx,ty,S*(15+215*(1-(1-q)**3)),1,7*(1-q),['#fffcd7','#ffc356','#ff92cb'][i],.88*(1-q));
      }
      for(let i=0;i<27;i++){
        const a=i*2.4,d=rnd(i+7),l=N*(.24+.42*d),c=['#ffbc54','#fffacd','#ff699f','#fff'][i%4];
        g.save();g.translate(tx,ty);g.rotate(a);g.globalAlpha*=1-v;
        g.beginPath();g.moveTo(l*u*.38,0);g.lineTo(l*u,-S*9*(1-v));g.lineTo(l*u*1.27,0);g.lineTo(l*u,S*7*(1-v));
        g.fillStyle=c;g.fill();g.restore();
      }
      // 被弾後に毛玉とはじけた光が残って、敵の飛んだ方向が追える。
      const w=p(5190,6200);
      for(let i=0;i<21;i++){
        const a=i*2.4,r=N*(.24+.218*rnd(13+i))*(1-(1-w)**3);
        const x=tx+r*cos(a),y=ty+r*sin(a)+N*.119*w*w;
        if(i%3===0)pic(cloud,x,y,N*.194,0,{rot:a+w,a:.93*sin(w*PI)});
        else flare(x,y,S*(8+13*rnd(i))*sin(w*PI),1,i%2?'#ffd65e':'#ffb9d7');
      }
      if(!A.calm)K.fill('#fff3ca',.31*(1-p(5050,5140)));
    }
    const twinkle=arc(5810,6380);
    flare(W*(wide?.97:.32),H*(wide?.23:.14),N*.118*twinkle);
    // 戻ってきた肉球を提灯脇の手で受け、袖でぽんと返す。最後は尾が枕になる。
    if(t>6050){
      const [sx,sy]=hands.L;
      const catchX=hx+S*12,catchY=hy-S*30,batX=sx-S*6,batY=sy-S*24;
      const back=e(6050,6500),toss=e(6500,6830),hop=e(6830,7120);
      const a=e(6050,6280)-e(7040,7220);
      const x=mix(mix(mix(W*(wide?.89:.57),catchX,back),batX,toss),cx,hop);
      const y=mix(mix(mix(H*(wide?.283:.291),catchY,back),batY,toss),H*(wide?.48:.48),hop)
        -S*((wide?104:66)*arc(6050,6500)+53*arc(6500,6830)+53*arc(6830,7120));
      if(a>0){
        light('gP',x,y,N*.195,a*.49);paw(x,y,S*.353*a,-.21+.38*sin(t/109),true);
      }
      const pop=arc(7040,7510);
      if(pop>0)for(let i=0;i<11;i++){
        const a=i*2.4,r=N*(.13+.15*rnd(i))*e(7040,7510);
        flare(cx+r*cos(a),H*.48+r*sin(a),S*13*pop);
      }
      const duvet=e(6910,7640);
      if(duvet>0){
        const x0=kx+kyH*.138,y0=kyY-kyH*.385;
        const [mx,my]=hands.mouth;
        const endX=mx+drH*.184,endY=my+drH*.115+S*2.7*sin(t/117);
        const tipX=mix(x0+kyH*.287,endX,duvet),tipY=mix(y0+kyH*.164,endY,duvet)-S*22*arc(7150,7750);
        fur(x0,y0,tipX,tipY,kyH*(.18+.069*duvet),duvet);
        const rest=e(7830,8100);
        if(rest){
          g.save();g.fillStyle='#fff';g.strokeStyle='#473363';g.lineWidth=3*S;
          g.lineJoin='round';g.textAlign='center';
          for(let i=0;i<2;i++){
            const a=e(7810+295*i,8110+295*i);
            g.globalAlpha=a;g.font='bold '+(S*(22+i*7))+'px sans-serif';
            const x=mx+drH*(.258+i*.097),y=my-drH*(.133+i*.115)-S*8*a;
            g.strokeText('Z',x,y);g.fillText('Z',x,y);
          }
          g.restore();
        }
      }
    }
    g.restore();
  }
});

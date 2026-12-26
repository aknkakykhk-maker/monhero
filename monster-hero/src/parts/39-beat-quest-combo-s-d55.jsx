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
    g.restore();
  }
});
const BEAT_QUEST_SCENE_D55 = Object.freeze({
  flow: [0,1,2,3,4,'N',[0,6160],[6160,7500,5]], again: [0,7500], key: [3330,5910], hits: [5050],
  stage: {
    sheets: ['sc:skyDay','sc:skyCloud','pw:starM'], rigs:{ Dreamy:BEAT_QUEST_RIG_DREAMY },
    team:[['im'],['im']],foe:['im'],tex:['d55Palm','d55Toe','pwStarM','pwSparkM','pwShockM','gP','gC','gY','gW'],
    make: Q=>({...beatQuestPowerCut(Q,['M']),d55Palm:()=>beatQuestD55Pad(Q.make,false),d55Toe:()=>beatQuestD55Pad(Q.make,true)}),
    warm: (X,A)=>[()=>{const o=A.team[0].art;if(o) beatQuestKyubiPieces(o,X.skin(o,'im'));}]
  },
  num: (t,wide)=>wide?[.338,.174]:[.5,.914],
  se: [[30,'k-gust-1',-7],[480,'k-whip-1',-5],[920,'mb-p-boing',-4],[1330,'mb-p-bubble',-6],
    [1640,'mb-p-glint',-5],[1990,'k-gust-2',-4],[2490,'mb-p-bell',-5],[2820,'mb-p-boing',-5],
    [3110,'mb-p-boing',-6],[3350,'mb-p-glint',-2],[3830,'k-foot-1',-6],[4070,'mb-p-tense',-5],
    [4540,'k-whip-1',-2],[4870,'k-gust-1',-3],[5050,'k-body-2',0],[5070,'low-3',-2],
    [5300,'mb-p-boing',0],[5400,'k-blast-1',-3],[5700,'mb-p-soar',-3],[6070,'mb-p-glint',-1],[6720,'mb-p-bubble-pop',-5]],
  draw:(K0,t)=>{
    const K=beatQuestStageKit(K0),{g,A,cap,W,H,wide,cx,pic,seg,mix,rnd,limp,light}=K;
    const [ky,dr]=cap.map(v=>v.art),fox=beatQuestKyubiKit(K),dream=beatQuestDreamyKit(K);
    const P=beatQuestPowerKit(K),ms=t-5050;
    // 肉球の押し込みを80ms見せてから、弾みの途中で元の時刻に戻す。
    if(ms>=0&&ms<290)t=5100+240*seg(ms,80,290);
    const p=(a,b)=>seg(t,a,b),e=(a,b)=>{const q=p(a,b);return q*q*(3-2*q);};
    const {sin,cos,PI}=Math,N=Math.min(W,H),S=N/390,arc=(a,b)=>sin(PI*p(a,b));
    const sky=A.sheets['sc:skyDay'],cloud=A.sheets['sc:skyCloud'];
    const merge=e(1690,2590), release=e(2650,3370), aim=e(3170,4030), wind=e(4010,4560);
    const rush=p(4550,5050)**2, crash=e(5050,5180), recoil=e(5190,5490);
    const kick=1-(1-p(5290,6090))**2, finish=e(5970,6580),stage=aim-finish;
    const brace=wind-rush, squeeze=crash-recoil,hit=arc(5040,5490);
    const dark=e(1180,2140)*.25+.34*(wind-e(5100,5750))-.19*finish;
    K.fill('#2c8fda');
    if(sky)pic(sky,cx,H*.4,Math.max(W,H)*1.21);
    for(let i=0;i<5;i++){
      const q=.59+rnd(i+3)*.65;
      const x=((rnd(7*i+1)+2-t/40000-.4*rush*q)%1.5-.25)*W;
      pic(cloud,x,H*(.09+.84*rnd(i*7+32)),N*q,0,{a:.33+q*.17});
    }
    for(let i=0;i<2;i++)pic(cloud,W*(.21+i*.58),H*.986+S*6*sin(i+t/440),Math.max(W*.91,N*.96));
    K.fill('#25114d',.06+dark);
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
    const bob=sin(t/212),fall=1-e(0,660),bounce=arc(710,1320)+.68*arc(1320,1800);
    const jump=arc(4510,5220),throwing=arc(4350,5520);
    const kyH=N*(wide?.618:.557)*(1-.215*stage),drH=N*(wide?.612:.58)*(1-.225*stage);
    const kx=mix(W*(wide?.226:.264),W*(wide?.113:.245),stage)+S*(-35*fall+16*arc(970,2690)-12*brace+8*jump);
    const dx=mix(W*(wide?.781:.742),W*(wide?.287:.749),stage)+S*(27*fall-21*arc(1400,2710)-10*brace+9*jump);
    const kyY=H*(wide?.921:.81)+S*(7*bob-48*fall-38*arc(910,2550)+18*brace-42*jump+9*hit);
    const drY=H*(wide?.911:.82)+S*(-9*bob-49*fall-24*bounce-22*arc(1620,2910)+21*brace-42*jump+13*hit);
    const ax=cx,ay=H*(wide?.51:.386+.088*stage),two=arc(900,3090);
    const destX=W*(wide?.835:.5), destY=H*(wide?.886:.311);
    const tx=destX-(wide?.203*N:0),ty=destY-N*(wide?.31:.108);
    // 尾の持ち主から雲の持ち主へ。技名の下に顔を置き、糸が出会う前に全景へ戻す。
    g.save();
    if(!A.calm&&t<2210){
      const left=t<1060;
      const u=left?e(120,440):1-e(1670,2210);
      const scale=1+u*(left?1.52+.22*e(420,1060):1.64+.21*e(1060,1730));
      const x=left?kx:dx,y=left?kyY-kyH*.758:drY-drH*.751;
      const gx=W*(wide?(left?.32:.68):(left?.405:.595)),gy=H*(wide?.505:.445);
      g.translate(mix(x,gx,u),mix(y,gy,u));g.scale(scale,scale);g.translate(-x,-y);
      const x0=left?kx:dx;
      pic('pwStarM',x0,y,N*.81,0,{a:.57*u,rot:t*.00094});
      light(left?'gY':'gC',x0,y,N*.573,u*.75);
    }
    if(!A.calm&&ms>=0&&ms<540)P.quake(ms,.045);
    // 顔を横切らないよう、金の尾と水色の雲は両側から別々の弧を描く。
    const ribbon=(origin,end,side,progress,tint)=>{
      const [x,y]=origin,[xx,yy]=end;
      const at=q=>{
        const a=sin(q*PI),reach=mix(x,xx,q);
        return [reach+side*a*N*(wide?-.015:.12),mix(y,yy,q)+a*N*(wide?side*.23:side*.093)];
      };
      const head=at(progress);
      const thick=N*.053*arc(1180,2820);
      if(thick<1)return;
      for(let band=0;band<3;band++){
        g.save();g.beginPath();g.lineJoin='round';g.lineCap='round';
        for(let j=0;j<=24;j++){
          const q=j/24*progress,[u,v]=at(q);
          g.lineTo(u,v+S*6*sin(q*9+t/144+band));
        }
        g.lineWidth=thick*[1.36,.62,.15][band];g.globalAlpha=[.38,.77,.92][band];g.strokeStyle=band===2?'white':tint;g.stroke();g.restore();
      }
      light(side===1?'gY':'gC',...head,N*.123,.82);
      for(let i=0;i<11;i++){
        const q=((i/11+t/693)%1)*progress,[u,v]=at(q);
        flare(u+S*13*sin(i),v+S*22*cos(i*37+t/163),S*(3+7*q));
      }
    };
    if(t>800&&t<3400){
      for(let i=0;i<9;i++){
        const f=(i-4)/4,u=e(813+i*52,1670+i*52)-e(2690,3350);
        if(u<.01)continue;
        const x=kx+kyH*(wide?.086:.2),y=kyY-kyH*.32;
        const xx=mix(x,mix(kx+.53*kyH,ax+N*(wide?.126:.063)*cos(i*1.4),merge),u);
        const yy=mix(y,mix(kyY-kyH*(.58-.43*f),ay+N*.144*sin(i*1.4),merge),u);
        const len=Math.hypot(xx-x,yy-y),b=(14+14*merge)*S*u;
        const w=b*(f*.67+.35*sin(i+t/143))+(wide?0:-15*S);
        g.save();g.translate(x,y);g.rotate(Math.atan2(yy-y,xx-x));
        g.beginPath();g.moveTo(-4,1);
        g.bezierCurveTo(len*.36,w-b*.86,len*.72,w-1.71*b,len,0);
        g.bezierCurveTo(len*.74,w+b*1.46,len*.45,w+b,-4,1);
        const fill=g.createLinearGradient(0,0,len,0);
        for(const [v,c] of [[0,'#cc7040'],[.48,'#ff9e3e'],[.7,'#ffe58c'],[1,'#fffef6']])fill.addColorStop(v,c);
        g.fillStyle=fill;g.fill();g.strokeStyle='#ffdd89';g.lineWidth=S;g.stroke();g.restore();
        flare(xx,yy,10*S*u);
      }
    }
    const lantern=fox(ky,kx,kyY,kyH,{fan:.34*bob+.65*two,sway:sin(t/151),rot:.055*sin(t/290)+.147*two-.184*brace+.23*throwing,mid:.45,flip:true});
    dream(dr,dx,drY,drH,{L:.17+.86*two+.93*throwing+.11*bob,R:.13+two+.83*throwing-.093*bob,
      rot:-.06-.19*bounce-.17*brace+.235*jump,mid:.5,beads:.136*sin(t/121),hair:.09*cos(t/141),head:[.1*sin(t/205),0,7*bounce]});
    if(t>910&&t<3250){
      const f=e(1100,2430),u=e(1270,2490);
      for(let i=0;i<10;i++){
        const r=i*2.4+sin(t/290),q=e(970+i*53,2150+i*54);
        const x=mix(dx-drH*.14,ax+N*(.085*(1-merge)+cos(r)*(wide?.135:.05)),q);
        const y=mix(drY-drH*.23,ay+sin(r)*N*.134,q)-sin(q*PI)*N*(.122+.058*cos(r));
        pic(cloud,x-(wide?0:drH*.195),y,N*(.096+.143*q),0,{rot:q*.3*sin(r),a:e(949+i*53,1150+i*53)-e(2740,3250)});
      }
      ribbon([kx+kyH*.27,kyY-kyH*.286],[ax,ay],1,f,'#ffbe35');
      ribbon([dx-drH*(wide?.19:.31),drY-drH*.3],[ax,ay],-1,u,'#6feaff');
      if(lantern)flare(...lantern,S*(6+18*two));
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
    const glow=arc(2040,3590)+brace*.5;
    if(glow>0) {
      light('gP',px,py,N*.666,glow*.44);
      light('gW',px,py,N*.26,glow*.66);
      if(t>2460)ring(px,py,N*(.07+.41*e(2460,3400)),1,3,'#ffedc9',arc(2460,3400));
    }
    if(t>4130&&t<5490){
      const v=arc(4130,5340);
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
    // 一度はね返って、ふたりの間に小さな肉球が残る。
    if(t>6110){
      const q=p(6110,7240),a=sin(PI*q);
      const x=mix(W*(wide?.86:.44),cx,e(6110,6780)),y=H*(wide?.53:.539)-S*73*arc(6110,6780);
      light('gP',x,y,N*.29,a*.6);paw(x,y,S*.416*a,-.211+.27*bob,true);
      for(let i=0;i<9;i++)flare(x+cos(i*2.4)*S*81,y+sin(i*2.4)*S*78,S*10*a);
    }
    g.restore();
  }
});

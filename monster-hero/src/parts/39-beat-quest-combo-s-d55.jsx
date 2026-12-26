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
  flow: [0,1,2,3,4,'N',[0,5530],[5530,6850,5]], again: [0,6850], key: [3520,5430], hits: [4600],
  stage: {
    sheets: ['sc:skyDay','sc:skyCloud'], rigs:{ Dreamy:BEAT_QUEST_RIG_DREAMY },
    team:[['im'],['im']],foe:['im'],tex:['d55Palm','d55Toe'],
    make: ({make})=>({d55Palm:()=>beatQuestD55Pad(make,false),d55Toe:()=>beatQuestD55Pad(make,true)}),
    warm: (X,A)=>[()=>{const o=A.team[0].art;if(o) beatQuestKyubiPieces(o,X.skin(o,'im'));}]
  },
  num: (t,wide)=>wide?[.405,.195]:[.5,.145],
  se: [[30,'k-gust-1',-5],[430,'k-whip-1',-6],[880,'mb-p-boing',-4],[1280,'mb-p-boing',-4],[1570,'mb-p-glint',-4],[2010,'k-gust-2',-3],[2710,'mb-p-glint',-4],[3110,'mb-p-boing',-4],[3380,'mb-p-glint',-4],[3840,'mb-p-tense',-7],[4160,'k-whip-1',-2],[4410,'k-gust-1',-1],[4600,'k-body-2',0],[4630,'k-blast-1',-2],[4920,'mb-p-leap',-1],[5590,'mb-p-glint',-2],[6210,'mb-p-boing',-6]],
  draw: (K0,t)=>{
    const K=beatQuestStageKit(K0), {g,A,cap,W,H,wide,cx,pic,seg,mix,rnd,limp}=K;
    const [ky,dr]=cap.map(v=>v.art),fox=beatQuestKyubiKit(K),dream=beatQuestDreamyKit(K);
    const p=(a,b)=>seg(t,a,b), e=(a,b)=>{const q=p(a,b);return q*q*(3-2*q);};
    const {sin,cos,PI}=Math, N=Math.min(W,H), S=N/390;
    const sky=A.sheets['sc:skyDay'], cloud=A.sheets['sc:skyCloud'];
    const meet=e(1250,2550), curl=e(1610,2950), join=e(2410,3270), wind=e(3460,4160), rush=e(4150,4600), kick=p(4600,5330), finish=e(5250,5810);
    const launch=wind-rush, squash=sin(PI*p(4600,4780)), bob=sin(t/214);
    K.fill('#307acd');
    if(sky)pic(sky,cx,H*.4,Math.max(W,H)*1.21);
    for(let i=0;i<8;i++) {
      const z=.62+rnd(i+3)*.65, x=((rnd(7*i+1)+2-t/40000-.35*rush*z)%1.5-.25)*W;
      pic(cloud,x,H*(.09+.84*rnd(i*7+32)),N*z,0,{a:.34+z*.21});
    }
    K.fill('#37255f',.08+.32*(wind-finish));
    for(let i=0;i<2;i++)pic(cloud,W*(.21+i*.58),H*.98+S*6*sin(i+t/440),Math.max(W*.91,N*.96));
    const flare=(x,y,r,a=1)=>{
      g.save();g.translate(x,y);g.scale(r,r);g.globalAlpha*=a;g.beginPath();
      for(let j=0;j<8;j++){const d=j%2?.16:1;g.lineTo(d*cos(j*PI/4)*.74,d*sin(j*PI/4));}
      g.fillStyle='#fff6cd';g.fill();g.restore();
    };
    for(let i=0;i<24;i++)flare(rnd(i+27)*W,H*((rnd(6*i+11)+1-t/9800)%1),S*(4+4*sin(i+t/336)),.8);
    // ふたりが左右から寄ってくる。縦画面では敵は雲より上で待つ。
    const setup=e(2790,3890)-finish, fall=1-e(0,650), bounce=sin(PI*p(770,1190))+.76*sin(PI*p(1190,1560));
    const kyH=N*(wide?.65:.56)*(1-.23*setup),drH=N*(wide?.66:.6)*(1-.2*setup);
    const kx=W*(wide?.245:.265)+N*(.085*meet-.34*setup-.11*fall-.05*finish)-N*.048*launch;
    const dx=mix(W*(wide?.749:.724)-N*.07*meet,W*(wide?.342:.748),setup)+N*(.1*fall+.045*finish);
    const kyY=H*(wide?.925:.815)+S*(8*bob-115*fall-55*meet+55*setup+17*launch-35*sin(PI*p(4180,4700)));
    const drY=H*(wide?.9:.79)+S*(-12*bob-166*fall-35*bounce-36*meet+30*setup-35*sin(PI*p(4180,4700)));
    const assembleX=cx, assembleY=H*(wide?.48:.43);
    const fan=sin(t/245)*.46+.54*sin(t/530), together=sin(PI*e(1090,3530));
    // 九本の毛の束を根元から振り上げる。提灯の合図で、そでからこぼれた雲と編む。
    if(t>820 && t<3450){
      g.save();
      for(let i=0;i<9;i++){
        const f=(i-4)/4, u=e(870+i*44,1860+i*52)-e(2950,3430);
        if(u<.01)continue;
        const endX=mix(kx+kyH*(.43+.08*cos(i)),cx+N*.13*cos(i*1.4),curl);
        const endY=mix(kyY-kyH*(.5-.41*f),assembleY+N*.17*sin(i*1.4),curl);
        const x=kx+.12*kyH,y=kyY-.37*kyH,xx=mix(x,endX,u),yy=mix(y,endY,u);
        const a=Math.atan2(yy-y,xx-x),len=Math.hypot(xx-x,yy-y);
        g.save();g.translate(x,y);g.rotate(a);
        const b=(18+18*curl)*S*u, w=b*(f*.52+.32*sin(i+t/87));
        g.beginPath();g.moveTo(-4,1);
        g.bezierCurveTo(len*.4,w-b*.8,len*.72,w-1.6*b,len,0);
        g.bezierCurveTo(len*.74,w+b*1.4,len*.45,w+b,-4,1);
        const fill=g.createLinearGradient(0,0,len,0);
        for(const [v,c] of [[0,'#d58847'],[.58,'#ffb85e'],[.72,'#fff0c5'],[1,'#fffef6']])fill.addColorStop(v,c);
        g.fillStyle=fill;g.fill();g.strokeStyle='#a66b4655';g.lineWidth=S;g.stroke();g.restore();
      }
      g.restore();
    }
    const lantern=fox(ky,kx,kyY,kyH,{fan,sway:sin(t/173),rot:.085*sin(t/290)+.16*together-.1*launch,mid:.45,flip:true});
    dream(dr,dx,drY,drH,{L:.2+.84*meet+.16*bob,R:.2+.94*meet-.14*bob,rot:-.06-.18*bounce+.19*launch,mid:.5,beads:.095*sin(t/121),hair:.07*cos(t/141),head:[.1*sin(t/205),0,6*bounce]});
    if(lantern && t<3000)flare(lantern[0],lantern[1],S*(6+18*together));
    if(t>900 && t<3480){
      for(let i=0;i<11;i++){
        const r=i*2.4+sin(t/290), q=e(950+i*65,2230+i*61);
        const u=mix(dx-drH*.14,assembleX+N*(.083*(1-join)+cos(r)*.113),q), v=mix(drY-drH*.26,assembleY+sin(r)*N*.144,q)-sin(q*PI)*N*(.21+.08*cos(r));
        pic(cloud,u,v,N*(.087+.145*q),0,{rot:q*.19*sin(r),a:e(910+i*65,1170+i*65)-e(3040,3480)});
      }
    }
    const foeX=W*(wide?.82:.52)+N*(.2*(1-e(3240,3830))+.04*squash)+(wide?.32:-.28)*W*kick;
    const foeY=H*(wide?.88:.38)-N*(wide?.37:.7)*sin(kick*1.85)-N*.23*kick;
    if(t>3200&&t<5530){
      const v=e(3200,3850)*(1-e(5100,5530));
      limp(A.foe,foeX,foeY,N*(wide?.57:.49)*(1-.84*kick),{rot:-.065*bob+.23*squash+kick*5, a:v});
    }
    const tx=wide?W*.717:cx,ty=wide?H*.57:H*.303;
    const px=mix(assembleX,tx-(wide?N*.24:0),rush)-N*.095*launch+(wide?1:0)*N*kick*.21;
    const py=mix(assembleY,ty+(wide?0:N*.22),rush)+N*(wide?.08:.34)*launch-N*kick*.23;
    if(t>=2320 && t<5640){
      const z=S*(wide?1.02:.94)*e(2320,3230)*(1-.16*launch+.08*rush)*(1-e(4990,5640));
      if(z>.002){
        if(t>4150&&t<5100)for(let i=1;i<7;i++)pic(cloud,px-(wide?1:0)*N*.087*i,py+(wide?.02:.079)*N*i,N*(.38-i*.034),0,{rot:wide?-.13:-1.45,a:rush*(1-kick)});
        g.save();g.translate(px,py);g.rotate((wide?1.28:-.2)*rush+sin(t/192)*.1+(1-join)*2);
        g.scale(z*(1+.09*squash),z*(1-.2*squash));
        pic('d55Palm',0,15,196);
        for(let i=0;i<4;i++){
          const b=seg(t,2590+i*123,2940+i*123),d=PI*(i-1.5)*.217;
          const w=b*(1+.21*sin(PI*b)+.058*sin(t/88+i));
          if(w>0)pic('d55Toe',94*sin(d)*w,18-105*cos(d)*w,68*w,0,{rot:d*.63});
        }
        g.restore();
        for(let i=0;i<13;i++){
          const a=t/660+i*2.4;flare(px+cos(a)*z*134,py+sin(a)*z*128,z*(6+5*sin(i+t/70)));
        }
      }
    }
    if(t>=4600&&t<5330){
      const s=1-(1-kick)**3;
      g.save();g.translate(tx,ty);g.globalAlpha*=1-kick;
      for(let i=0;i<32;i++){
        const a=i*2.4, l=(43+130*rnd(i+8))*S;
        g.save();g.rotate(a);g.translate(l*s,0);g.beginPath();g.moveTo(-l*.75*(1-kick),0);
        g.lineTo(0,-6*S);g.lineTo(l*.39,0);g.lineTo(0,6*S);g.closePath();
        g.fillStyle=['#feae24','#fff3ac','#ff6c46','#fff'][i%4];g.fill();g.restore();
      }
      g.beginPath();g.arc(0,0,S*(18+172*s),0,PI*2);g.strokeStyle='#fff4ac';g.lineWidth=(1-kick)*8*S;g.stroke();
      g.restore();K.fill('#fff8ca',(.58*(1-p(4600,4700)))*(A.calm?.1:1));
    }
    if(t>5320) {
      flare(W*(wide?.96:.24),H*.113,N*.088*sin(PI*p(5320,5920)));
      const q=p(5630,6730);
      for(let i=0;i<11;i++){
        const a=i*2.4+t/540;flare(cx+N*.21*q*cos(a),H*.53+N*(q*.22*sin(a)-.27*q),N*.027*sin(PI*q));
      }
    }
  }
});

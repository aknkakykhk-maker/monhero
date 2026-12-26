// d62 星を待つ石。鈴と星をつなぐ光の糸 → モノリスの面で星座がそろう → 一撃 → ふたりの星。
// 星の縁・五枚の面・星砂の筋・中心の石を別々に描き、回転中は上を通る光だけを動かす。
const beatQuestD62Gem = ({make,hs}) => make(420,420,(q)=>{
  q.translate(210,210); q.lineJoin='round';
  const point=(i,r=1)=>{const a=i*Math.PI/5-Math.PI/2,d=(i%2?88:190)*r;return [Math.cos(a)*d,Math.sin(a)*d];};
  const shape=(r)=>{const p=new Path2D();for(let i=0;i<10;i++)p.lineTo(...point(i,r));p.closePath();return p;};
  const shade=(g,c)=>{c.forEach((v,i)=>g.addColorStop(i/(c.length-1),v));return g;};
  const rim=shape(1), gold=['#fffcd7','#f09614','#fffca9','#bd5411','#ffde53','#ffffe8'];
  for(let j=11;j>=0;j-=2){
    q.save();q.translate(0,j);q.fillStyle=shade(q.createLinearGradient(-148,-100,154,122),gold);q.fill(rim);
    q.strokeStyle=j>2?'#944016':'#fff8cb';q.lineWidth=2;q.stroke(rim);q.restore();
  }
  q.save();q.clip(shape(.92));
  for(let j=0;j<10;j++){
    const [u,v]=point(j),[x,y]=point(j+1);
    q.beginPath();q.moveTo(0,0);q.lineTo(u,v);q.lineTo(x,y);q.closePath();
    q.fillStyle=shade(q.createLinearGradient(0,0,j%2?x:u,j%2?y:v),j%2?['#fff4a1','#e05b14','#ffb321','#ffe554','#fff78f']:['#fffbd1','#fff486','#ffbf22','#ffed76','#fffbd5']);q.fill();
    q.strokeStyle='#ffea78';q.lineWidth=1.4;q.stroke();
  }
  for(let i=0;i<220;i++){
    const u=hs(300+i)*340-170,v=hs(620+i)*348-180;
    q.fillStyle=i%3?'#fffbdc98':'#bc440e67';q.beginPath();q.arc(u,v,.4+hs(i)*1.85,0,Math.PI*2);q.fill();
  }
  for(let i=0;i<5;i++){
    q.rotate(2*Math.PI/5);
    for(const side of [-1,1]){
      q.save();q.scale(side,1);q.beginPath();q.moveTo(0,-142);q.bezierCurveTo(14,-95,48,-73,21,-59);q.bezierCurveTo(5,-52,4,-77,17,-75);
      q.strokeStyle='#dd6f21';q.lineWidth=4;q.stroke();q.strokeStyle='#fffbe1';q.lineWidth=2;q.stroke();q.restore();
    }
    q.fillStyle='#fef9dc';q.beginPath();q.ellipse(0,-109,4,12,0,0,Math.PI*2);q.fill();
  }
  q.restore();q.strokeStyle='#fff9e1';q.lineWidth=3;q.stroke(rim);
  const disc=(r,c)=>{q.beginPath();q.arc(0,0,r,0,Math.PI*2);q.fillStyle=c;q.fill();};
  disc(51,shade(q.createLinearGradient(-41,-41,26,48),gold));
  disc(42,shade(q.createRadialGradient(-11,-23,0,0,0,46),['#fffefc','#ffdfff','#fb60a8','#951858','#fc7183']));
  q.fillStyle='#fffbf8';q.beginPath();q.ellipse(-12,-23,11,5,-.4,0,Math.PI*2);q.fill();
});
const BEAT_QUEST_SCENE_D62 = Object.freeze({
  flow:[0,1,2,3,4,5,'N',[0,6840]], again:[0,6840], key:[3570,5540], hits:[4650],
  stage:{
    sheets:['sc:railNight'], tex:['d62Night','d62Gem','gV','gY','gC','gW','gP'],
    team:[['im'],['im']],foe:['im','zap'],
    warm:(X,A)=>[()=>A.team[0].art&&beatQuestOrihimeParts(X,A.team[0].art)],
    make:Q=>({d62Night:()=>Q.sheet('sc:railNight'),d62Gem:()=>beatQuestD62Gem(Q)})
  },
  num:(t,wide)=>wide?[.247+.27*Math.min(1,Math.max(0,(t-5280)/420)),.164]:[.5,.145],
  se:[[0,'mb-p-cloth',-6],[410,'mb-p-bell',-2],[820,'mb-p-bell',-3],[1230,'mb-p-bell',0],
    [1640,'mb-p-bell',-2],[2090,'mb-p-glint',-1],[2440,'mb-p-gust',-3],[2770,'mb-p-charge-e',-4],
    [3220,'bt2-c-magic',-4],[3690,'mb-p-bell',-1],[4030,'mb-p-ray-thin',-1],[4170,'k-gust-2',-4],
    [4650,'bt2-h-holy',0],[4660,'k-blast-1',-2],[4810,'mb-p-soar',-4],[5430,'mb-p-glint',-2],
    [5900,'mb-p-bell',-4],[6190,'mb-p-bell',-5]],
  draw:(K0,t)=>{
    const K=beatQuestStageKit(K0),{W,H,g,X,A,cap,wide,pic,light,seg,mix,cl,rnd,limp}=K;
    const [ori,stone]=cap.map(q=>q.art), maiden=beatQuestOrihimeKit(K), slab=beatQuestMonolKit(K);
    const tau=Math.PI*2,{sin,cos}=Math, u=Math.min(W,H);
    const smooth=p=>p*p*(3-2*p), go=(a,b)=>smooth(seg(t,a,b)), blink=(a,d)=>sin(Math.PI*seg(t,a,a+d));
    const open=go(2070,2980), release=go(3960,4230), charge=go(2610,3780)*(1-release);
    const hit=seg(t,4650,5380), back=go(5310,6160), fight=open*(1-back);
    const chimes=[410,820,1230,1640,2090,3690,5900,6190];
    const pulse=chimes.reduce((v,b)=>v+blink(b-120,305),0);
    const shake=chimes.reduce((v,b,i)=>v+(i%2?-1:1)*blink(b-136,286),0);
    const opt=(a,fn,op)=>{if(a<=.001)return;g.save();g.globalAlpha*=Math.min(1,a);if(op)g.globalCompositeOperation=op;fn();g.restore();};
    const star=(x,y,r,c='gY',a=1,angle=0)=>{
      if(r<.0001||a<=0)return;
      light(c,x,y,r*2.4,.6*a);
      opt(a,()=>{g.translate(x,y);g.rotate(angle);g.scale(r,r);g.fillStyle='#fffdf2';g.beginPath();
        g.moveTo(0,-1);g.quadraticCurveTo(.12,-.12,1,0);g.quadraticCurveTo(.12,.12,0,1);
        g.quadraticCurveTo(-.12,.12,-1,0);g.quadraticCurveTo(-.12,-.12,0,-1);g.fill();});
    };
    const ring=(x,y,w,h,c,r,a,ang=0)=>{
      if(w<=0||h<=0)return;
      opt(a,()=>{g.beginPath();g.ellipse(x,y,w,h,ang,0,tau);g.lineWidth=r;g.strokeStyle=c;g.stroke();},'lighter');
    };
    const thread=(x,y,b,d,r,col,a=1)=>{
      opt(a,()=>{g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(b,d);g.strokeStyle=col;g.lineWidth=r;g.stroke();},'lighter');
    };
    // 高い空から見下ろす海面。カメラが引くと水平線が上がる。
    const horizon=H*mix(.58,wide?.55:.47,fight), sw=Math.max(W*1.03,horizon/.404,(H-horizon)/.596);
    K.fill('#101639');
    pic('d62Night',W*.5,horizon+sw*.096,sw);
    for(let i=0;i<96;i++){
      const x=W*rnd(140+i),y=horizon*rnd(501+i),z=rnd(i*13+8),f=.55+.4*sin(t*.003+i);
      if(i%9===0)star(x,y,u*(.005+.009*z),'gV',f);
      else{g.fillStyle='rgba(226,237,255,'+f+')';g.fillRect(x,y,1+z,1+z);}
    }
    const floor=H*(wide?.88:.785);
    const hs=u*(wide?mix(.685,.52,fight):.505);
    const mx=W*(wide?mix(.644,.377,fight):.734), my=floor-u*(.014+.013*sin(t/210))+(wide?0:u*.057*fight);
    const yaw=.061*sin(t/275)+.39*blink(2590,1810)-.3*blink(4010,755);
    const tilt=-.04*blink(360,1970)-(wide?1:-1)*.20*blink(2900,1890)+.105*blink(4020,640);
    const z=hs/932, sx=-170*sin(yaw)*z, sy=-(932-486)*z;
    const focus=[mx+sx*cos(tilt)-sy*sin(tilt),my+sx*sin(tilt)+sy*cos(tilt)];
    const [fx,fy]=focus, ox=W*(wide?mix(.317-.092*(1-go(1500,2040)),.155,fight):.285), oy=floor-u*(.031+.024*sin(t/300)-.016*pulse+.016*charge);
    const oh=u*(wide?mix(.727,.505,fight):.531);
    for(let i=0;i<82;i++){
      let phase=(rnd(i+239)+t/13900)%1;
      g.fillStyle=i%3?'#8b9ff646':'#fff5e657';
      g.fillRect(W*rnd(i+14)+sin(i+t/235)*5,horizon+(H-horizon)*phase**1.4,u*(.017+.07*rnd(i)),.4+phase*.5);
    }
    for(const [x,h] of [[ox,oh],[mx,hs]]){
      light('gV',x,floor,h*.68,.55,.151);
      for(let j=0;j<2;j++){const p=(t/1260+j*.5)%1;ring(x,floor,h*(.13+.55*p),h*(.035+.066*p),'#9fa7fa',1,.47*(1-p));}
    }
    // 石の内側に、星座が一音ずつ刻まれる。打ち出したあとは金と桃の二つだけ戻す。
    const points=[[-.325,-.517],[-.138,-.204],[.095,-.36],[.307,-.12],[.12,.23],[-.13,.341],[-.295,.194]];
    const clocks=[460,868,1278,1689,2138,2318,2498];
    const fold=1-go(3120,3750);
    const constellation=()=>{
      for(let i=0;i<points.length;i++){
        const p=go(clocks[i]-86,clocks[i]+114),[x,y]=points[i].map(v=>v*fold);
        if(!p||fold<=0)continue;
        if(i){
          const a=points[i-1][0]*fold,b=points[i-1][1]*fold;
          thread(a,b,mix(a,x,p),mix(b,y,p),.009,'#c6bfff',.85);
        }
        star(x,y,p*(.058+.054*blink(clocks[i],430)),'gY',.96,t*.0004);
      }
      for(const i of [-1,1]){
        const q=go(i<0?5820:6120,i<0?6060:6360);
        star(.18*i,-.084*i,q*(.115+.03*sin(t/206+i)),i<0?'gP':'gY',1,-.33*i);
      }
    };
    light('gP',ox,oy-oh*.49,oh*.85,.31);light('gV',fx,fy,hs,.24+.38*charge);
    slab(stone,mx,my,hs,{rot:tilt,yaw,shine:Math.min(1,.47*pulse+.92*charge+.45*back),reflect:constellation});
    const bell=maiden(ori,ox,oy,oh,{open:.08+.47*pulse+.42*charge+.90*blink(3920,1150),
      lift:.056+.244*pulse+.49*charge+.45*blink(3990,1140),rot:.038*sin(t/224)-.084*shake+.084*blink(3900,774),
      tail:.45*sin(t/255)+.32*pulse+.28*charge,chime:shake*.95});
    if(bell){
      for(const b of chimes){
        const p=seg(t,b,590+b);
        if(p>0&&p<1)ring(...bell,oh*(.088+.19*p),oh*(.09+.185*p),'#ffce80',2,1-p);
      }
      star(bell[0],bell[1]-oh*.083,oh*.089*pulse);
    }


    // 敵は鈴に気付いて振り向く。受けた一撃で海の向こうへ。
    const enemy=K.A.foe, eh=u*(wide?.627:.61);
    const ex=W*(wide?.812:.661),ey=wide?floor:H*.438;
    const tx=ex-(wide?.146:.061)*eh,ty=ey-eh*(wide?.463:.332);
    const fly=go(4780,5500),brace=go(3150,4290)*(1-hit), jump=sin(Math.PI*fly);
    const ax=mix(ex+u*.09*(1-open),W*(wide?.901:.853),fly),ay=mix(ey,horizon,fly)-u*.25*jump;
    if(enemy&&open>0&&fly<1){
      const hh=eh*(.76+.24*open)*(1-fly*.94), size=hh*enemy.r[2]/enemy.r[3];
      const vis=open*(1-go(5310,5500)), cx=Math.min(ax,W-size*.52);
      opt(vis*(1-fly),()=>{g.beginPath();g.ellipse(cx,ey,hh*.32,hh*.041,0,0,tau);g.fillStyle='#11072eb3';g.fill();});
      g.save();g.translate(cx,ay-hh*.5);g.rotate(-.11*brace+.28*go(4650,4850)+fly*5.4);
      limp(enemy,0,hh*.5,hh,{skin:t>=4650&&t<4770&&!A.calm?'zap':'im',a:vis});
      g.restore();
    }
    star(W*(wide?.901:.853),horizon-u*.053,u*.093*blink(5300,560),'gC');
    // 星を一筋ずつ集める。最後に大きな流星が面に触れる。
    for(let i=0;i<9;i++){
      const at=2400+83*i+(i===8?180:0), p=seg(t,at,at+486);
      if(!p||p===1)continue;
      const x=W*(wide?.37+.48*rnd(900+i):.056+.311*rnd(900+i));
      const f=p**1.56, xx=mix(x,fx,f),yy=mix(-12,fy,f), a=1-f*.18;
      const l=Math.max(0,f-.31);
      thread(mix(x,fx,l),mix(-12,fy,l),xx,yy,u*(i===8?.035:.012),'#7951d4',.58*a);
      thread(mix(x,fx,l),mix(-12,fy,l),xx,yy,u*(i===8?.01:.004),'#fff9d6',.92*a);
      star(xx,yy,u*(i===8?.097:.038),i%2?'gY':'gV');
    }
    const orbit=go(2790,3670)*(1-go(4100,4400));
    if(orbit>0)for(let i=0;i<3;i++){
      const r=hs*(.26+.067*i)*orbit,ang=t/620+i*tau/3,q=t/121+i*3;
      ring(fx,fy,r,r*.39,i%2?'#ffae42':'#6db6ff',1.6,orbit*.85,ang);
      star(fx+r*(cos(ang)*cos(q)-.39*sin(ang)*sin(q)),fy+r*(sin(ang)*cos(q)+.39*cos(ang)*sin(q)),u*.028,'gY',orbit);
    }
    const surge=go(2880,3790)*(1-go(4280,4760));
    light('gV',fx,fy,hs*.65,surge);
    star(fx,fy,u*.18*surge,'gC',.92);
    const p=go(4000,4650),r=u*(wide?.204:.173)*go(3420,4170)*(1-.21*blink(3790,313))*(1-go(4690,4910));
    const diff=Math.atan2(ty-fy,tx-fx);
    const travel=Math.max(0,Math.hypot(tx-fx,ty-fy)-r*.794);
    const x=fx+Math.cos(diff)*travel*p,y=fy+Math.sin(diff)*travel*p;
    // 光の尾は一端を必ず石の面に結ぶ。芯・より糸・散る金砂の順。
    if(p>0&&t<5000){
      const alive=1-go(4660,5000);
      thread(fx,fy,x,y,u*.089,'#793bff',.31*alive);
      thread(fx,fy,x,y,u*.034,'#ffab42',.65*alive);
      thread(fx,fy,x,y,u*.013,'#fffce9',alive);
      for(let j=0;j<2;j++)opt(alive,()=>{
        g.translate(fx,fy);g.rotate(diff);g.beginPath();
        for(let i=0;i<=30;i++){
          const k=i/30;
          g.lineTo(travel*p*k,u*.055*sin(k*Math.PI)*sin(t/70+k*10+j*Math.PI));
        }
        g.strokeStyle=j?'#ffcd55':'#82daff';g.lineWidth=2;g.stroke();
      },'lighter');
      for(let i=0;i<27;i++){
        const a=(rnd(i*2+11)+t/520)%1,b=u*.26*(rnd(i+414)-.5)*a*alive;
        star(mix(fx,x,a)-sin(diff)*b,mix(fy,y,a)+cos(diff)*b,u*.022*rnd(58+i)*p,'gY',alive,i);
      }
    }
    if(r>0){
      const angle=(1-p)*-2.44+.3+hit*1.2;
      light('gY',x,y,r*1.62,.59);pic('d62Gem',x,y,r*2.2,0,{rot:angle});
      for(let i=0;i<5;i++){
        const ang=i*tau/5-.5*Math.PI+angle;
        star(x+cos(ang)*r*.94,y+sin(ang)*r*.94,r*(.054+.24*(.5+.5*sin(t/84+i*2.9))),'gY',1,ang);
      }
    }
    if(t>=4650&&hit<1){
      const f=1-(1-hit)**3;
      if(!A.calm)K.flash(.64*(1-seg(t,4650,4760)));
      ring(tx,ty,u*.6*f,u*.6*f,'#ffeeac',u*.035*(1-f)+1,1-hit);
      light('gP',tx,ty,u*.52,1-hit);light('gY',tx,ty,u*.289,(1-hit)**2);
      for(let i=0;i<32;i++){
        const angle=tau*(i+rnd(i)) /32, rad=u*(.18+.53*rnd(i*7+5));
        const reach=.06+f, a=cos(angle)*rad,b=sin(angle)*rad;
        const xx=tx+a*reach,yy=ty+b*reach;
        thread(tx+a*f*f,ty+b*f*f,xx,yy,(i%4+1)*1.5,i%2?'#ffd153':'#f6dcff',1-hit);
        if(i%2)star(xx,yy,u*(.022+.027*rnd(i)),'gY',1-hit,t/148);
      }
      star(tx,ty,u*.31*(1-f),'gY',1-hit,.22);
    }
  }
});

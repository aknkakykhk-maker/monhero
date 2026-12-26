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
  flow:[0,1,2,3,4,5,'N',[0,7440]], again:[0,7440], key:[3570,5880], hits:[4940],
  stage:{
    sheets:['sc:railNight','pw:starM','pw:starV'],
    tex:['d62Night','d62Gem','gV','gY','gC','gW','gP','pwStarM','pwStarV','pwShockM','pwShockV'],
    team:[['im'],['im']],foe:['im','zap'],
    warm:(X,A)=>[()=>A.team[0].art&&beatQuestOrihimeParts(X,A.team[0].art)],
    make:Q=>({...beatQuestPowerCut(Q,['M','V']),d62Night:()=>Q.sheet('sc:railNight'),d62Gem:()=>beatQuestD62Gem(Q)})
  },
  num:(t,wide)=>wide?[.251+.26*Math.min(1,Math.max(0,(t-5600)/420)),.161]:[.5,.126],
  se:[[0,'mb-p-cloth',-6],[350,'mb-p-bell',-2],[810,'mb-p-bell',-3],[1270,'mb-p-bell',-2],
    [1730,'mb-p-bell',-2],[2190,'mb-p-bell',0],[2550,'mb-p-glint',-2],[2750,'mb-p-gust',-5],
    [3050,'mb-p-charge-e',-4],[3590,'bt2-c-magic',-4],[3980,'mb-p-bell',-1],[4240,'mb-p-windup',-6],
    [4460,'mb-p-ray-thin',-1],[4560,'k-gust-2',-3],[4940,'bt2-h-holy',0],[4950,'k-blast-1',-2],
    [5110,'mb-p-soar',-3],[5720,'mb-p-glint',-3],[6360,'mb-p-bell',-3],[6670,'mb-p-bell',-5]],
  draw:(K0,time)=>{
    // 命中から83msだけ動きを止める。飛び上がる間に遅れを取り戻し、最後の二音の時刻は保つ。
    const t=time<4940||time>=5650?time:4940+Math.max(0,time-5023)*710/627;
    const K=beatQuestStageKit(K0),{W,H,g,A,cap,wide,pic,light,seg,mix,rnd,limp}=K;
    const [ori,stone]=cap.map(q=>q.art), maiden=beatQuestOrihimeKit(K), slab=beatQuestMonolKit(K);
    const tau=Math.PI*2,{sin,cos}=Math, u=Math.min(W,H);
    const smooth=p=>p*p*(3-2*p), go=(a,b)=>smooth(seg(t,a,b)), blink=(a,d)=>sin(Math.PI*seg(t,a,a+d));
    const notes=[350,810,1270,1730,2190], chimes=[...notes,3980,6360,6670];
    const open=go(2440,3210), back=go(5680,6500), fight=open*(1-back);
    const release=go(4360,4570), drawBack=go(3850,4370)*(1-release), charge=go(2920,3960)*(1-release);
    const hit=seg(t,4940,5650), kick=blink(4460,512), shakeHit=blink(4940,356);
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
    // 尾の先に向けて細くなる流星。胴とにじみ、先端の星を別々に重ねる。
    const comet=(from,to,r,shade,a=1)=>{
      if(a<=0||r<=0)return;
      const [x,y]=to, dx=from[0]-x,dy=from[1]-y,len=Math.hypot(dx,dy);
      opt(a,()=>{
        g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.lineJoin='round';
        for(const [w,c] of [[1.7,shade+'68'],[.63,shade+'c7'],[.21,'#fffeec']]){
          const gr=g.createLinearGradient(0,0,len||1,0);
          gr.addColorStop(0,c);gr.addColorStop(1,shade+'00');
          g.beginPath();g.moveTo(0,-r*w);g.quadraticCurveTo(len*.31,-r*w*.51,len,0);
          g.quadraticCurveTo(len*.31,r*w*.51,0,r*w);g.fillStyle=gr;g.fill();
        }
      },'lighter');
      star(x,y,1.28*r,shade==='#ffae35'?'gY':'gV',a,t/333);
    };
    const sound=notes.reduce((v,b)=>v+blink(b+295,320),0);
    // 鈴で目を覚まし、五音目で身を引く。発射直後だけ石の方が大きく反動を受ける。
    const floor=H*(wide?.897:.753), rise=go(0,500)*(1-fight), bow=blink(6100,801),pair=go(6170,6900),hop=blink(6490,667);
    const hs=u*(wide?mix(.67,.52,fight):.49+.048*fight+.037*pair);
    const mx=W*(wide?mix(.7-.069*rise,.412,fight):.742-.031*drawBack)-u*(wide?.029*drawBack+.025*kick:.047*charge)-u*(wide?.058:.013)*pair;
    const my=floor-u*(.024+.017*sin(t/248)+.028*sound+.049*charge+.032*pair-.064*bow+.031*hop)+(wide?0:u*(.096*fight+.046*kick));
    const yaw=-.16*rise+.09*sin(t/273)+.18*sound+.395*blink(2720,1700)-.386*blink(4400,606)+.401*blink(6170,1180);
    const tilt=(wide?-1:1)*(.055*sound+.197*drawBack-.124*kick)-.098*bow-.056*pair;
    const z=hs/932, sx=-170*sin(yaw)*z, sy=-(932-486)*z;
    const fx=mx+sx*cos(tilt)-sy*sin(tilt), fy=my+sx*sin(tilt)+sy*cos(tilt);
    const ox=W*(wide?mix(.202+.053*rise+.039*go(1530,2160),.17,fight):.299)+u*(.021*shake-.029*kick+(wide?.104:.014)*pair);
    const oy=floor-u*(.008+.015*sin(t/320)+.046*pulse+.067*charge+.047*kick-.056*bow+.079*hop);
    const oh=u*(wide?mix(.673+.059*go(1520,2200),.481,fight):.529+.039*pair);
    // 最初は鈴と顔を一緒に大きく。五音目が着くときだけ、星が刻まれる面に寄る。
    // 顔の高さを技名の下に取り、光の粒が石へ届く前に最初の寄りを終える。
    const face=A.calm?0:1-go(317,674), front=A.calm?0:go(2290,2580)*(1-go(2810,3240));
    const jolt=A.calm?0:shakeHit, press=A.calm?0:go(4870,4940)*(1-go(4940,5290));
    const home=pair*(wide?.116:.042);
    const lens=wide?2.412:2.327;
    const zoom=1+face*(wide?1.47:1.29)+front*(lens-1)+.033*drawBack+.096*press+.039*jolt+home;
    const aimX=wide?W*.765:W*.591, aimY=wide?H*.55:H*.365;
    const anchor=(p,size)=>Math.max(size*(1-zoom),Math.min(0,p));
    const camera=(size,aim,head,headAt,mark)=>{
      if(front>0)return anchor(front*(size*.5-mark*lens),size);
      const normal=(1-zoom)*(home>0?.5*size:aim);
      return anchor(mix(normal,headAt-head*zoom,face),size);
    };
    // 鈴は左端に余白を残す。寄りから戻る途中でも耳が技名の下を通るようにする。
    const frameX=camera(W,aimX,ox+.043*oh,W*(wide?.611:.641),fx);
    const safeX=Math.max(frameX,Math.min(0,u*(.03-.016*press)-zoom*(ox-.467*oh)));
    const left=front>0?frameX:safeX;
    const top=camera(H,aimY,oy-.742*oh,H*(wide?.684:.412),fy)+(wide&&!A.calm?u*.067*blink(331,219):0);
    g.save();
    g.translate(left+u*.021*jolt*sin(t/13),top+u*.023*jolt*sin(t/18));
    g.scale(zoom,zoom);
    const horizon=H*mix(wide?.56:.53,wide?.534:.472,fight), sw=Math.max(W*1.04,horizon/.404,(H-horizon)/.596);
    K.fill('#101639');
    pic('d62Night',W*.5,horizon+sw*.096,sw);
    K.fill('#060421',.08+.395*charge+.379*drawBack+.19*press);
    for(let i=0;i<70;i++){
      const x=W*rnd(140+i),y=horizon*rnd(501+i),z=rnd(i*13+8),f=.55+.4*sin(t*.003+i);
      if(i%11===0)star(x,y,u*(.005+.009*z),'gV',f);
      else{g.fillStyle='rgba(226,237,255,'+f+')';g.fillRect(x,y,1+z,1+z);}
    }
    for(let i=0;i<52;i++){
      const q=(rnd(i+239)+t/13900)%1;
      g.fillStyle=i%3?'#8b9ff646':'#fff5e657';
      g.fillRect(W*rnd(i+14)+sin(i+t/235)*5,horizon+(H-horizon)*q**1.4,u*(.017+.07*rnd(i)),.4+q*.5);
    }
    for(const [x,h] of [[ox,oh],[mx,hs]]){
      light('gV',x,floor,h*.68,.49,.151);
      for(let j=0;j<2;j++){const p=(t/1260+j*.5)%1;ring(x,floor,h*(.13+.48*p),h*(.035+.066*p),'#9fa7fa',1,.42*(1-p));}
    }
    // 音が石に届いた順に五つの星を結ぶ。石の傾きに合わせ、光の着地点も面と一緒に動かす。
    const fold=1-go(3390,4050),seal=go(2490,2760);
    const points=notes.map((b,i)=>{
      const a=-Math.PI/2+i*tau*2/5;
      return [.397*cos(a)*fold,.397*sin(a)*fold];
    });
    const surface=([x,y])=>{
      const dx=x*582*z*cos(yaw),dy=(y-.05*x*sin(yaw))*582*z;
      return [fx+dx*cos(tilt)-dy*sin(tilt),fy+dy*cos(tilt)+dx*sin(tilt)];
    };
    const constellation=()=>{
      for(let i=0;i<5&&fold>0;i++){
        const at=notes[i]+341,q=go(at-36,at+81),[x,y]=points[i];
        if(q<=0)continue;
        const stitch=(to)=>{
          const [a,b]=points[to],k=to===0&&i===4?seal:go(at-41,at+161);
          if(i===4&&to===0){
            thread(x,y,mix(x,a,k),mix(y,b,k),.017,'#ffcb68',k);
          }else{
            thread(a,b,mix(a,x,k),mix(b,y,k),.046,'#d76712',.34);
            thread(a,b,mix(a,x,k),mix(b,y,k),.013,'#ffde82',.96);
          }
        };
        if(i)stitch(i-1);
        if(i===4)stitch(0);
        star(x,y,q*(.077+.069*blink(at-24,324)),'gY',.98,t*.00049);
      }
      for(const i of [-1,1]){
        const q=go(i<0?6330:6640,i<0?6550:6860);
        star(.183*i,-.102*i,q*(.136+.028*sin(t/230+i)),i<0?'gP':'gY',1,-.31*i);
      }
    };
    light('gP',ox,oy-oh*.49,oh*.8,.28+.26*pulse);light('gV',fx,fy,hs,.18+.28*charge);
    slab(stone,mx,my,hs,{rot:tilt,yaw,shine:.31*sound+.41*charge+.57*bow,reflect:constellation});
    const bell=maiden(ori,ox,oy,oh,{open:.11+.68*pulse+.35*charge+.94*blink(4270,1070)+.55*pair,
      lift:.094+.476*pulse+.47*charge+.2*kick+.45*pair+.19*hop,
      rot:.043*sin(t/235)-.121*shake+.137*drawBack-.104*kick+.138*bow+.091*pair,
      tail:.55*sin(t/191)+.42*pulse+.28*charge+.3*pair,chime:shake*1.12+.43*hop});
    if(bell){
      const [bx,by]=bell;
      for(const b of chimes){
        const p=seg(t,b,b+432);
        if(p>0&&p<1)ring(bx,by,oh*(.084+.157*p),oh*(.092+.146*p),'#ffbd4e',3.4-2.7*p,.91*(1-p));
      }
      light('gY',bx,by,oh*.229,pulse*.46);
      if(pulse>0)pic('pwShockM',bx,by,oh*(.259+.194*pulse),0,{a:pulse*.57,rot:t/366,op:'lighter'});
      star(bx,by-oh*.105,oh*.076*pulse);
      // 鈴から出た光は袖の下をくぐり、石に触れた瞬間だけ明るくなる。
      notes.forEach((b,i)=>{
        if(t<b||t>b+564)return;
        const p=seg(t,b,b+348),q=seg(t,b+348,b+564),[ex,ey]=surface(points[i]);
        const path=k=>{
          const n=k*k*(3-2*k),s=sin(Math.PI*k),bend=(by+ey)*.5;
          return [mix(bx,ex,n)+s*u*.048,mix(by,ey,k)+s*(floor-bend-u*.01)];
        };
        const head=path(p);
        opt(1-q,()=>{
          g.beginPath();
          for(let l=0;l<=21;l++)g.lineTo(...path(p*l/21));
          g.lineCap='round';
          for(const [w,col] of [[9,'#ce6c1936'],[3.2,'#ffb046b8'],[1.35,'#ffffed']]){
            g.strokeStyle=col;g.lineWidth=w;g.stroke();
          }
        },'lighter');
        comet(path(Math.max(0,p-.176)),head,u*(.027+.024*blink(b+307,142)),'#ffae35',1-q);
        if(q>0){
          pic('pwStarM',ex,ey,u*(.059+.115*q),0,{rot:t/192,a:.83*(1-q),op:'lighter'});
          ring(ex,ey,u*.104*q,u*.104*q,'#ffc45d',1.8,1-q);
        }
      });
    }
    // 星の光に気付いて振り向いた敵を、待っていた一撃で海の向こうへ飛ばす。
    const enemy=A.foe, eh=u*(wide?.614:.589);
    const ex=W*(wide?.812:.607),ey=wide?floor:H*.476;
    const tx=ex-(wide?.156:.037)*eh,ty=ey-eh*(wide?.46:.374);
    const fly=go(5030,5790),brace=go(3200,4520)*(1-hit);
    const endX=W*(wide?.884:.811),endY=H*(wide?.32:.308);
    const ax=mix(ex+u*.091*(1-open),endX,fly)+u*(wide?.014:.036)*sin(Math.PI*fly);
    const ay=mix(ey,endY,fly)-u*(wide?.156:.098)*sin(Math.PI*fly);
    if(enemy&&open>0&&fly<1){
      const hh=eh*(.76+.24*open)*(1-fly*.94),size=hh*enemy.r[2]/enemy.r[3];
      const vis=open*(1-go(5660,5790)),cx=Math.min(ax,W-size*.52);
      opt(vis*(1-fly),()=>{g.beginPath();g.ellipse(cx,ey,hh*.32,hh*.041,0,0,tau);g.fillStyle='#11072eb3';g.fill();});
      if(fly>0){
        const a=sin(fly*Math.PI);
        comet([ex,ey-eh*.43],[cx,ay-hh*.5],u*.082,'#9b73ff',a*.77);
        for(let i=0;i<9;i++){
          const f=fly*rnd(i+211),x=mix(ex,cx,f)+u*(rnd(i+79)-.5)*.352,y=mix(ey-eh*.43,ay-hh*.5,f);
          star(x,y,u*(.011+.015*rnd(i+219)),'gY',a*.8,t/144+i);
        }
      }
      g.save();g.translate(cx,ay-hh*.5);g.rotate(-.146*brace+.416*go(4940,5130)+fly*7.45);
      limp(enemy,0,hh*.5,hh,{skin:t>=4940&&t<5040&&!A.calm?'zap':'im',a:vis});
      g.restore();
    }
    star(endX,endY-u*.034,u*.129*blink(5620,649),'gC');
    // 星を撃ち出す瞬間だけ夜の海を暗くし、石に刻んだ形を金色に縁取る。
    K.fill('#050318',.41*drawBack+.2*press);
    if(charge>0){
      pic('pwShockV',fx,fy,hs*(1.439-.604*drawBack),0,{a:charge*.61,rot:-t/525,op:'lighter'});
      pic('pwStarV',fx,fy,hs*(.47+.67*drawBack),0,{a:drawBack*.72,rot:t/1104,op:'lighter'});
    }
    // 流星が光る五つの頂点に降り、最後の一つで金の星が生まれる。
    for(let i=0;i<8;i++){
      const at=2590+102*i+(i===7?137:0),q=seg(t,at,at+537);
      if(q<=0||q>=1)continue;
      const origin=W*(wide?.276+.368*rnd(195+i):.014+.291*rnd(195+i));
      const [a,b]=i===7?[fx,fy]:surface(points[(i*3)%5]);
      const path=v=>{
        const p=v*v;
        return [mix(origin,a,p)+(wide?1:-1)*u*.119*sin(Math.PI*v),mix(-u*.106,b,p)];
      };
      const mid=path(q),r=u*(i===7?.063:.027);
      comet(path(Math.max(0,q-.206)),mid,r,i%3?'#ac88ff':'#ffae35',1-.22*q);
      for(const d of [1,-1]){
        const [x,y]=path(Math.max(0,q-.07));
        star(x+d*r*.98,y,r*.34,'gY',q*.96);
      }
    }
    const orbit=go(2980,3700)*(1-go(4130,4520));
    if(orbit>0){
      // 石の上に集まった星だけを見せるため、光輪は発射の寸前に中心へ吸い込む。
      const d=hs*(.411+.061*sin(t/128))*(1-.56*drawBack);
      for(let i=0;i<2;i++){
        const r=d*(1+.129*i),ang=t/940+i*tau*.25,q=t/96+i*3;
        ring(fx,fy,r,r*.49,i?'#ffb23b':'#9391ff',1.9,orbit*.89,ang);
        star(fx+r*(cos(ang)*cos(q)-.49*sin(ang)*sin(q)),fy+r*(sin(ang)*cos(q)+.49*cos(ang)*sin(q)),u*.032,'gY',orbit);
      }
      for(let i=0;i<21;i++){
        const p=(t/640+rnd(141+i))%1,a=i*2.4+t/505;
        const depth=u*(.48+.129*rnd(i+52))*(1-p)**1.44;
        const x=fx+cos(a)*depth,y=fy+sin(a)*depth;
        const alpha=orbit*sin(Math.PI*p);
        thread(x,y,x+cos(a)*u*.064,y+sin(a)*u*.064,1.4,i%2?'#eda435':'#c2cbff',alpha);
      }
    }
    // ためて小さくなった星が飛び出す。直前の静止、解放、命中の三つを区切る。
    const surge=go(3350,3930)*(1-go(4590,4950));
    light('gV',fx,fy,hs*.702,.63*surge);
    star(fx,fy,u*(.092+.068*release)*surge,'gC',.87);
    const q=seg(t,4420,4940),p=q*(.472+.528*q),rev=blink(4450,547);
    const radius=u*(wide?.222:.182),r=radius*go(3610,4140)*(1-.32*drawBack+.138*rev)*(1-go(4990,5210));
    const diff=Math.atan2(ty-fy,tx-fx), dx=cos(diff),dy=sin(diff);
    const travel=Math.max(0,Math.hypot(tx-fx,ty-fy)-radius*.739);
    const x=fx+dx*travel*p,y=fy+dy*travel*p;
    if(rev>0){
      const ringSize=u*(.121+.295*q);
      ring(fx,fy,ringSize*.34,ringSize,'#ffd057',3.6,rev,diff);
      ring(fx,fy,ringSize*.29,ringSize*.849,'#ffd7fe',1.3,rev,diff);
    }
    // 光の尾の根元を石に固定。細い金線とすれ違う紫の糸を束ねて、外側だけ火花を散らす。
    if(p>0&&t<5260){
      const alive=1-go(4940,5260);
      opt(alive,()=>{
        g.translate(fx,fy);g.rotate(diff);
        const len=travel*p, core=r*(.24+.64*p);
        for(const [w,c] of [[1.07,'#7836e263'],[.67,'#db598387'],[.31,'#ffbd62da'],[.114,'#fffbe5']]){
          g.beginPath();g.moveTo(0,0);
          g.quadraticCurveTo(len*.56,-core*w*.23,len,-core*w);
          g.lineTo(len,core*w);g.quadraticCurveTo(len*.56,core*w*.23,0,0);
          g.fillStyle=c;g.fill();
        }
        for(let j=0;j<3;j++){
          g.beginPath();
          for(let i=0;i<=26;i++){
            const k=i/26;
            g.lineTo(len*k,u*.079*sin(k*Math.PI)*sin(t/69+k*8+j*tau/3));
          }
          g.strokeStyle=['#ffbc35','#ffdcf7','#886eff'][j];g.lineWidth=2.3;g.stroke();
        }
        for(let i=0;i<15;i++){
          const a=(rnd(i*2+11)+t/523)%1,b=u*.39*(rnd(i+414)-.5)*a;
          star(len*a,b,u*(.01+.016*rnd(58+i))*p,'gY',.89,i);
        }
      },'lighter');
    }
    if(r>0){
      const angle=(1-go(3580,4130))*-1.48+.065+p*1.27+hit*.73;
      light('gY',x,y,r*1.82,.49);pic('d62Gem',x,y,r*2.2,0,{rot:angle});
      for(let i=0;i<5;i++){
        const ang=i*tau/5-.5*Math.PI+angle;
        star(x+cos(ang)*r*.94,y+sin(ang)*r*.94,r*(.057+.19*(.5+.5*sin(t/84+i*2.9))),'gY',1,ang);
      }
      const gleam=blink(3920,477);
      light('gP',x,y,r*.53,.85*gleam);
      if(gleam)star(x,y,r*.33*gleam,'gP',.84,t/231);
    }
    if(t>=4940&&hit<1){
      const f=1-(1-hit)**3;
      // 光の芯で敵を覆う。先に大きな星、止めのあとに紫と桃の二重の衝撃波を走らせる。
      const cx=mix(tx,ex,.688),cy=mix(ty,ey-eh*.503,.688),core=1-go(4970,5160);
      if(core>0){
        pic('pwStarV',cx,cy,u*(1.537+.229*f),0,{a:core,rot:.183+f*.433});
        pic('pwStarM',cx,cy,u*(1.184+.323*f),0,{a:core*.944,rot:1.257-f*.41,op:'lighter'});
      }
      if(hit<.631){
        pic('pwShockV',cx,cy,u*(.697+1.012*f),0,{a:(1-hit/.631)*.787,rot:-f*.34,op:'lighter'});
        pic('pwShockM',cx,cy,u*(.467+1.049*f),0,{a:(1-hit/.631)*.753,rot:f*.37,op:'lighter'});
      }
      if(!A.calm)K.flash(.131*(1-seg(t,4940,5030)));
      light('gP',tx,ty,u*.465,.377*(1-hit));light('gY',tx,ty,u*.316,.672*(1-hit)**2);
      ring(tx,ty,u*.583*f,u*.583*f,'#ffdf85',u*.029*(1-f)+1,1-hit);
      ring(tx,ty,u*.305*f,u*.576*f,'#ffa8fe',u*.016*(1-f)+1,1-hit,diff);
      // 大きな五条の閃光を残し、短い金の破片が外へ飛ぶ。
      for(let i=0;i<5;i++){
        const a=tau*i/5-1.42+.174*f,span=u*(.224+.368*f);
        const xx=tx+cos(a)*span,yy=ty+sin(a)*span;
        comet([xx,yy],[tx+cos(a)*f*span,ty+sin(a)*f*span],u*.045*(1-f),'#ffae35',1-hit);
      }
      for(let i=0;i<(A.lite?11:22);i++){
        const angle=tau*(i+rnd(i))/22,rad=u*(.179+.437*rnd(i*7+5));
        const reach=.06+f,a=cos(angle)*rad,b=sin(angle)*rad;
        const xx=tx+a*reach,yy=ty+b*reach;
        thread(tx+a*f*f,ty+b*f*f,xx,yy,(i%4+1)*1.27,i%2?'#ffd153':'#f6dcff',1-hit);
        if(i%2)star(xx,yy,u*(.018+.026*rnd(i)),'gY',1-hit,t/148);
      }
      star(tx,ty,u*.257*(1-f),'gY',1-hit,.22);
    }
    // 鈴と同じ桃色の星、石の金色の星。海面に向かって落ちる二筋が石に映って残る。
    for(const i of [-1,1]){
      const at=i<0?6360:6670,q=seg(t,at-470,at+33);
      if(q<=0||q>=1)continue;
      const [a,b]=surface([.183*i,-.102*i]);
      const path=k=>[a+u*i*(.112*sin(Math.PI*k)+.119*(1-k)),mix(H*.105,b,k*k)];
      comet(path(Math.max(0,q-.153)),path(q),u*.029,i<0?'#fa80dd':'#ffae35',.93);
    }
    // ふたりが並んで構えたまま、鈴の余韻と石のふたつの星を海に映す。
    if(pair>0){
      const glint=blink(6770,649);
      for(const i of [-1,1]){
        const [x,y]=surface([.183*i,-.102*i]);
        const tone=i<0?'pwStarM':'pwStarV';
        pic(tone,x,y,u*(.104+.069*glint),0,{a:glint*.824,rot:i*t/466,op:'lighter'});
        pic(tone,x,floor+u*.039,u*.146,u*.083,{a:pair*.516,rot:.054*sin(t/142),op:'lighter'});
      }
    }
    g.restore();
  }
});

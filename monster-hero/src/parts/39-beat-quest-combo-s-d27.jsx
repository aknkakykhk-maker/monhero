// 千年ばなし。日の高い港を映した泡が浮き、次の一歩を踏み出す前に時間が止まる。
// 針と敵だけが止まる。語り手の手、ひれ、海のさざ波は最後まで動き続ける。
const beatQuestD27Face = make => make(640,640,q=>{
  q.translate(320,320);
  const gold=q.createLinearGradient(0,-300,0,300);
  for(const [t,c] of [[0,'#fffde0'],[.35,'#ffcb66'],[.63,'#fff6c8'],[1,'#c0fbff']])gold.addColorStop(t,c);
  for(const r of [299,290,247,238]) {
    q.strokeStyle=gold;q.lineWidth=r===290?5:2;q.beginPath();q.arc(0,0,r,0,Math.PI*2);q.stroke();
  }
  for(let i=0;i<60;i++){
    q.rotate(Math.PI/30);q.fillStyle=gold;
    if(i%5)q.fillRect(-1.5,-284,3,12);
    else{
      const p=new Path2D('M0 -296 L10 -277 L0 -238 L-10 -277Z');
      q.fill(p);q.fillStyle='#bc7125';q.fill(new Path2D('M0 -290 L7 -277 L0 -250Z'));
      q.fillStyle='#fff';q.beginPath();q.arc(0,-277,3,0,Math.PI*2);q.fill();
    }
  }
});
const BEAT_QUEST_SCENE_D27 = Object.freeze({
  flow:[0,1,2,'N',[0,7340]],again:[0,7340],key:[2780,6740],hits:[3680],
  num:()=>[.5,-2],
  se:[[80,'mb-p-water-in',-4],[450,'mb-p-bubble',-4],[930,'mb-p-bubble-pop',-5],
    [1350,'mb-p-bell-low',-2],[1720,'mb-p-clock',-5],[2140,'mb-p-tick',-2],[2540,'mb-p-tick',-2],
    [2820,'k-foot-1',-4],[3110,'k-gust-2',-3],[3360,'mb-p-ice-in',-5],[3680,'h-ice-l',0],
    [3690,'mb-p-bell',-3],[4480,'mb-p-water-l',-5],[4850,'bt2-c-water',-6],
    [5080,'mb-p-glint',-5],[5550,'mb-p-bell',-4],[6020,'mb-p-glint',-2],[6630,'mb-p-bubble',-6]],
  stage:{
    team:[['im'],['im']],foe:['im'],tex:['memo27','face27','gC','gY','gW'],
    make:Q=>{
      const memo={};
      return {memo27:()=>memo,face27:()=>beatQuestD27Face(Q.make),
        'golem-im':()=>memo.rock&&beatQuestGolemBake({...Q,team:[{art:memo.rock}]},0,'im')};
    },
    warm:(X,A)=>[()=>{
      const memo=X.tex('memo27'),o=A.team[0].art;
      memo.yao=beatQuestYaobikuniPieces(o,X.skin(o,'im'));
      if(/\/golem\.png/i.test(A.foe?.im?.src||'')){memo.rock=A.foe;X.tex('golem-im');}
      for(const [key,file] of [['night','story-bg/bq2_spot_night_reef.jpg'],['day','story-bg/bq2_bg_lighthouse_day.jpg'],
        ['glass','card-tactics/l/hourglass.webp'],['ice','fx/battle/boost-ice.webp']]){
        beatQuestExArt.load('images/'+file).then(im=>{memo[key]=im;});
      }
      // 三人目はその戦闘で二人のほかにいる仲間。合体に参加した二人だけのときは二人に届ける。
      const other=A.mons.find(m=>!A.team.some(q=>q.i===m.i));
      if(other) memo.third=other.art;
      else if(!A.demo&&typeof BEAT_QUEST_STORE!=='undefined'){
        const battle=BEAT_QUEST_STORE.get().battle;
        const member=battle?.members?.find((m,i)=>m&&!A.team.some(q=>q.i===i));
        if(member)beatQuestExArt.mon(member).then(art=>{memo.third=art;});
      }
    }]
  },
  draw:(K0,t)=>{
    const K=beatQuestStageKit(K0),{W,H,g,X,A,cap,wide,pic,light,seg,mix,rnd,limp}=K;
    const yao=beatQuestYaobikuniKit(K), stone=beatQuestMonolKit(K), memo=X.tex('memo27');
    const {sin,cos,PI}=Math, tau=PI*2, u=Math.min(W,H),z=u/390;
    const p=(a,b)=>seg(t,a,b),e=(a,b)=>{const k=p(a,b);return k*k*(3-2*k);};
    const blink=(a,b)=>sin(PI*p(a,b)), fade=(a,fn)=>{
      if(a<=0)return;g.save();g.globalAlpha*=Math.min(1,a);fn();g.restore();
    };
    const ring=(x,y,w,h,c,b=1)=>{
      g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.strokeStyle=c;g.lineWidth=b*z;g.stroke();
    };
    const bubble=(x,y,r,a=1,inside=null)=>fade(a,()=>{
      g.translate(x,y);
      g.beginPath();g.arc(0,0,r,0,tau);
      if(inside){g.save();g.clip();pic(inside,0,0,r*2.6,r*2.35);g.restore();}
      const gr=g.createRadialGradient(-r*.09,-r*.09,r*.21,0,0,r);
      for(const [q,c] of [[0,'#26549c06'],[.73,'#668afb26'],[.94,'#8ef4ff60'],[1,'#cfffffcc']])gr.addColorStop(q,c);
      g.fillStyle=gr;g.fill();ring(0,0,r,r,'#a9f8ff',Math.max(.7,r*.009));
      g.lineCap='round';g.beginPath();g.arc(0,0,r*.884,3.87,4.31);g.strokeStyle='#ffffffde';g.lineWidth=.042*r;g.stroke();
      g.beginPath();g.arc(0,0,r*.925,.76,1.2);g.strokeStyle='#adfff9c9';g.lineWidth=.02*r;g.stroke();
    });
    const open=e(1500,2660), summon=e(2580,3630), stop=e(3540,3680), save=e(4190,5070), third=!!memo.third;
    const active=third?save:0, count=third?3:2;
    K.fill('#102047');
    if(memo.night){
      const size=Math.max(W,H)*1.15;
      pic(memo.night,W*(.43+.064*open),H*.46,size,size);
    }
    K.fill('#061039',.32+summon*.25);
    for(let i=0;i<85;i++){
      const d=rnd(i+11),x=(rnd(i*11+38)+t/53000) % 1;
      g.fillStyle=i%3?'#95fff35c':'#d4bfff7a';g.fillRect(W*x,H*(.811+.19*d)+z*2*sin(t/311+i),z*(5+30*d),z*(.7+d));
    }
    for(let i=0;i<23;i++){
      const n=(rnd(i+76)+1-t/10000)%1;
      bubble(rnd(i*13+15)*W+z*8*sin(i+t/390),H*n,z*(2+8*rnd(i+11)),.22+.37*blink(3100,3710));
    }
    const foot=H*(wide?.871:.815), x1=W*(wide?.245-.105*open:.272-.089*active);
    const x2=W*(wide?.659-.291*open-.048*active:.714-.214*active);
    const x3=W*(wide?.501:.827);
    const h1=u*(wide?.726-.085*open-.087*active:.655-.16*active), h2=h1*.908;
    const h3=u*(wide?.356:.31), waveFrom=x1-z*68, waveTo=x3+u*.22;
    const arrive=[5080,5550,6020];
    const bob=i=>z*8*sin(t/316+i)-z*23*blink(arrive[i],arrive[i]+600);
    const feet=[foot+bob(0),foot+bob(1),foot+bob(2)], Xs=[x1,x2,x3];
    const radius=u*(wide?.412:.413), targetX=W*(wide?.784:.518),targetY=H*(wide?.46:.27);
    const rush=e(2750,3680), reach=blink(2490,3220);
    const foeX=targetX+(1-rush)*u*(wide?.21:.143),foeH=radius*1.284,foeY=targetY+foeH*(.498+.15*reach-.04*rush);
    if(t>2000){
      const seen=e(2000,2820);
      light('gC',targetX,targetY,radius*1.7,.21*seen);
      if(summon>0)pic('face27',targetX,targetY,radius*(.46+summon*1.56),0,{rot:2*(1-summon),a:summon});
      if(memo.rock&&X.tex('golem-im')){
        const rock=beatQuestGolemKit(K);
        rock.golem(foeX,foeY,foeH,{a:seen,skin:'im',rot:-.065*rush,look:-.96,twist:-.035*rush,
          L:[1.19*rush-.33*reach,.18*rush-.58*reach],R:[.62*rush,-.3*rush],crouch:reach*.86});
      } else limp(A.foe,foeX,foeY,foeH,{a:seen,rot:-.195*rush,bend:.1*reach});
      if(summon>.003){
        const r=radius*summon, elapsed=Math.min(t,3680)-3680;
        bubble(targetX,targetY,r,summon);
        fade(summon,()=>{
          g.translate(targetX,targetY);
          for(const [base,len,speed] of [[.921,.682,.006],[-1.34,.488,.0023]]){
            g.save();g.rotate(base+elapsed*speed);
            const l=len*r,blade=new Path2D('M-3 13 L-4 '+(20-l)+' L-9 '+(22-l)+' L0 '+(-l)+' L9 '+(22-l)+' L4 '+(20-l)+' L3 13 Z');
            const shade=g.createLinearGradient(-6,0,6,0);
            shade.addColorStop(0,'#f5a437');shade.addColorStop(.49,'#fffee5');shade.addColorStop(1,'#ffc139');
            g.fillStyle=shade;g.fill(blade);g.strokeStyle='#883c19';g.lineWidth=1.5*z;g.stroke(blade);g.restore();
          }
          ring(0,0,r*.059,r*.059,'#ffde7c',4);
          g.fillStyle='#fffdeb';g.fill();
        });
      }
      if(stop){
        for(const a of [-.28,.78,1.94,2.52]){
          const x=targetX+cos(a)*radius*.88,y=targetY+sin(a)*radius*.88;
          light('gC',x,y,radius*.53,stop*.37);
          if(memo.ice)pic(memo.ice,x,y,radius*.38*stop,0,{rot:a-.32});
        }
        const ringOut=e(3660,4160);
        if(!A.calm&&ringOut<1)ring(targetX,targetY,radius*(.83+ringOut*.46),radius*(.83+ringOut*.46),'#bdffff',5*(1-ringOut));
      }
    }
    // 砂時計は石と同じ向きに回る。思い出の泡が石に着いた瞬間、砂時計を裏返す。
    const turn=e(1450,2460), reveal=e(980,1640);
    const glass=q=>{
      if(memo.glass&&reveal>0){
        q.rotate(PI*(turn-1)+.12*sin(Math.min(3680,t)/240));
        q.globalAlpha*=reveal;q.drawImage(memo.glass,-.496,-.496,.992,.992);
      }
    };
    const spread=e(4530,6540);
    if(t>4530){
      const x=mix(waveFrom,waveTo,spread);
      for(let i=0;i<3;i++) fade(.79*(1-e(6350,6970)),()=>{
        ring(waveFrom,foot+z*6,(x-waveFrom)*(1-.165*i),z*(27+14*i)*spread,'#92ffdf',3-i*.76);
      });
    }
    for(let i=0;i<count;i++){
      const x=Xs[i],start=arrive[i],a=e(start-185,start+170);
      const w=u*(wide?.18:.139);
      if(i<2||active)fade(i<2?1:active,()=>{
        ring(x,foot,w,z*10,'#b3dfff80',1.6);
        if(!a)return;
        const scale=.84+.19*a+.05*sin(t/179+i);
        const v=g.createLinearGradient(x,foot,x,foot-u*.51);
        v.addColorStop(0,'#58ffd9a9');v.addColorStop(1,'#50ffd400');
        fade(a,()=>{
          g.fillStyle=v;g.fillRect(x-w,foot-u*.51,2*w,u*.51);
          for(let j=0;j<3;j++)ring(x,foot,(1.23-j*.196)*w*scale,z*(15-j*2),j===1?'#fffacc':'#7effdc',j===1?3:1.4);
          for(let j=0;j<14;j++){
            const b=(t/890+rnd(j*3+i))%1;
            g.fillStyle='#aaffdf96';g.fillRect(x+cos(j*2.4)*w,foot-b*u*.48,z*1.45,z*(8+28*(1-b)));
          }
        });
      });
    }
    const yaw=-.37*sin(t/581)+.09*turn;
    stone(cap[1].art,x2,feet[1],h2,{yaw,rot:.053*sin(t/401),mid:.47,
      shine:.33+.54*blink(1180,2450),reflect:glass});
    const [handX,handY]=yao(memo.yao,x1,feet[0],h1,{rot:.056*sin(t/360)+.071*blink(2100,3710),
      lift:.087+.74*blink(32,2300)+.59*blink(2660,4320)+.64*blink(4450,6630),flick:.126*sin(t/276)});
    if(active)limp(memo.third,x3,feet[2]+(1-active)*u*.24,h3,{rot:.088*sin(t/279),a:active});
    for(let i=0;i<3;i++){
      const q=p(350+i*207,1580+i*201);
      if(q<=0||q>=1)continue;
      bubble(mix(handX,x2,q),mix(handY,feet[1]-h2*.54,q)-sin(q*PI)*u*((wide?.116:.251)+.023*i),
        u*(i===0?.139:.063)*sin(q*PI),1,i===0?memo.day:null);
    }
    // 砂時計の中心から時計の文字盤へ、水の粒が弧を描く。
    if(t>2180&&t<3900)for(let i=0;i<26;i+=2){
      const q=p(2180+13*i,3490+13*i);
      if(q<=0||q>=1)continue;
      const x=mix(x2,targetX,q)+(wide?0:sin(q*PI)*u*.29);
      const y=mix(feet[1]-h2*.5,targetY,q)-sin(q*PI)*u*(wide?.323:.134);
      light('gC',x,y,u*.077,.21);bubble(x,y,z*(3+(25-i)*.36),.94);
    }
    for(let i=0;i<count;i++){
      const w=u*(wide?.174:.132);
      for(let j=0;j<2;j++){
        const k=p(arrive[i]+114*j,arrive[i]+1130+114*j);
        fade(sin(PI*k),()=>{
          g.translate(Xs[i]-w,feet[i]-u*(.085+.39*k));g.scale(z,z);
          const v=g.createLinearGradient(0,-12,0,11);v.addColorStop(0,'#ffffac');v.addColorStop(1,'#62ffbf');
          const arrow=new Path2D('M-12 2L0 -11L12 2L12 11L0 -1L-12 11Z');
          g.fillStyle=v;g.fill(arrow);g.strokeStyle='#fffbd2';g.lineWidth=1.27;g.stroke(arrow);
        });
      }
    }
  }
});

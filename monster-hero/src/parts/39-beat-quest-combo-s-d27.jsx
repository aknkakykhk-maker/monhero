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
    g.restore();
  }
});
const BEAT_QUEST_SCENE_D27 = Object.freeze({
  flow:[0,1,2,'N',[0,7920]],again:[0,7920],key:[2650,7310],hits:[3680],
  num:()=>[.5,-2],
  se:[[80,'mb-p-water-in',-4],[450,'mb-p-bubble',-4],[930,'mb-p-bubble-pop',-5],
    [1350,'mb-p-bell-low',-2],[1720,'mb-p-clock',-5],[2140,'mb-p-tick',-2],[2540,'mb-p-tick',-2],
    [2820,'k-foot-1',-4],[3110,'k-gust-2',-3],[3360,'mb-p-ice-in',-5],[3680,'h-ice-l',0],
    [3690,'mb-p-bell',-3],[4330,'mb-p-bell-low',-5],[4770,'mb-p-water-l',-4],[5110,'bt2-c-water',-5],
    [5360,'mb-p-glint',-3],[5930,'mb-p-bell',-3],[6500,'mb-p-glint',-1],[7120,'mb-p-bubble',-6]],
  stage:{
    sheets:['pw:starB'],
    team:[['im'],['im']],foe:['im','tideIce'],lit:{tideIce:['#5898c6','#a8ffff',8,-7]},tex:['pwStarB','pwShockB','memo27','face27','gC','gY','gW'],
    make:Q=>{
      const memo={};
      return {...beatQuestPowerCut(Q,['B']),memo27:()=>memo,face27:()=>beatQuestD27Face(Q.make),
        'golem-im':()=>memo.rock&&beatQuestGolemBake({...Q,team:[{art:memo.rock}]},0,'im'),
        'golem-tideIce':()=>memo.rock&&beatQuestGolemBake({...Q,team:[{art:memo.rock}]},0,'tideIce')};
    },
    warm:(X,A)=>[()=>{
      const memo=X.tex('memo27'),o=A.team[0].art;
      memo.yao=beatQuestYaobikuniPieces(o,X.skin(o,'im'));
      if(/\/golem\.png/i.test(A.foe?.im?.src||'')){memo.rock=A.foe;X.tex('golem-im');X.tex('golem-tideIce');}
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
    const P=beatQuestPowerKit(K),ms=t-3680;
    if(ms>=0&&ms<330)t=3720+290*seg(ms,80,330);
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
    const open=e(1500,2660), summon=e(2740,3590), stop=e(3660,3740), save=e(4130,5010), third=!!memo.third;
    const active=third?save:0, count=third?3:2;
    K.fill('#102047');
    if(memo.night){
      const size=Math.max(W,H)*1.15;
      pic(memo.night,W*(.43+.064*open),H*.46,size,size);
    }
    K.fill('#061039',.29+.22*summon+.29*blink(3120,4410));
    const glint=(x,y,r,c='#ffefb2')=>{
      if(r<.4)return;
      g.save();g.translate(x,y);g.scale(r,r);
      g.fillStyle=c;g.beginPath();g.moveTo(0,-1);
      g.quadraticCurveTo(.08,-.1,.72,0);g.quadraticCurveTo(.08,.1,0,1);
      g.quadraticCurveTo(-.08,.1,-.72,0);g.quadraticCurveTo(-.08,-.1,0,-1);
      g.fill();g.restore();
    };
    // 光の先頭だけを明るくし、尾は細く消して行き先を示す。
    const current=(path,q,len,color,w)=>{
      if(q<=0||q>=1+len)return;
      const head=path(Math.min(1,q)),a=Math.min(q*5,(1+len-q)*5,1);
      fade(a,()=>{
        g.lineCap='round';
        for(let pass=0;pass<2;pass++){
          g.strokeStyle=pass?'#fffef3':color;
          g.globalAlpha=a*(pass?.93:.48);
          for(let j=0;j<16;j++){
            const b=q-len*j/16,f=q-len*(j+1)/16;
            if(b<=0||f>=1)continue;
            g.lineWidth=(1-j/16)*w*(pass?.32:1)*z;
            g.beginPath();g.moveTo(...path(Math.max(0,f)));g.lineTo(...path(Math.min(1,b)));g.stroke();
          }
        }
        light('gC',...head,52*z,.61);
        glint(...head,18*z,'white');
      });
    };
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
    const h3=u*(wide?.356:.31);
    const arrive=[5360,5930,6500];
    const bob=i=>z*8*sin(t/316+i)-z*23*blink(arrive[i],arrive[i]+600);
    const feet=[foot+bob(0),foot+bob(1),foot+bob(2)], Xs=[x1,x2,x3];
    const radius=u*(wide?.412:.413), targetX=W*(wide?.784:.518),targetY=H*(wide?.46:.27);
    const rush=p(3160,3680)**2, reach=blink(2310,3550);
    const foeX=targetX+(1-rush)*u*(wide?.13:.121),foeH=radius*1.284,foeY=targetY+foeH*(.553+.146*reach-.095*rush);
    // 語り手に寄り、泡と一緒に砂時計まで移動。敵が飛びかかる前に引く。
    g.save();
    if(t<2620&&!A.calm){
      const follow=e(652,1510), zoom=e(0,352)-e(1950,2620);
      const x=mix(x1,x2,follow),y=mix(feet[0]-.806*h1,feet[1]-.51*h2,follow)-sin(PI*follow)*u*.052;
      const scale=1+zoom*mix(1.61,wide?.59:1.02,follow);
      const dx=W*mix(wide?.335:.39,wide?.61:.5,follow),dy=H*mix(wide?.459:.401,.51,follow);
      g.translate(mix(x,dx,zoom),mix(y,dy,zoom));g.scale(scale,scale);g.translate(-x,-y);
      light('gC',x,y,u*.596,zoom*.45);
    }
    if(ms>=0&&ms<460&&!A.calm)P.quake(ms,.034);
    if(t>2000){
      const seen=e(2000,2670),skin=t>=3680?'tideIce':'im';
      light('gC',targetX,targetY,radius*1.7,.21*seen);
      if(summon>0)pic('face27',targetX,targetY,radius*(.46+summon*1.56),0,{rot:2*(1-summon),a:summon});
      if(memo.rock&&X.tex('golem-im')){
        const rock=beatQuestGolemKit(K);
        rock.golem(foeX,foeY,foeH,{a:seen,skin,rot:-.088*rush,look:-.96,twist:-.046*rush,
          L:[1.19*rush-.62*reach,.18*rush-.96*reach],R:[.62*rush+.6*reach,-.3*rush],crouch:reach*.86});
      } else limp(A.foe,foeX,foeY,foeH,{a:seen,skin,rot:-.195*rush,bend:.1*reach});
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
        // 時計が止まる瞬間、飛び散った氷も空中で制止する。
        const snap=1-(1-p(3670,4040))**3;
        const bursts=blink(3620,4150);
        light('gC',targetX,targetY,radius*1.72,bursts*.48);
        if(ms>=0&&ms<445){
          const q=seg(ms,80,445);
          pic('pwStarB',targetX,targetY,u*(1.53+.48*q),0,{a:1-seg(ms,80,251),rot:.31});
          pic('pwShockB',targetX,targetY,u*(.55+.66*(1-(1-q)**2)),0,{a:1-q});
        }
        if(!A.calm) K.fill('#beedff',.32*blink(3660,3860));
        for(let i=0;i<32;i++){
          const a=i*2.4,w=(.032+.045*rnd(i+5))*radius;
          const r=radius*(.55+(.26+.26*rnd(i+33))*snap);
          const x=targetX+r*cos(a),y=targetY+r*sin(a);
          fade(.89*stop,()=>{
            g.translate(x,y);g.rotate(a+snap*2);
            g.beginPath();g.moveTo(-w*.24,0);g.lineTo(0,-w);g.lineTo(w*.37,0);g.lineTo(-w*.18,w*.48);
            g.fillStyle=i%3?'#c1f8ff':'#69cfff';g.fill();
          });
        }
        for(const a of [-.28,.78,1.94,2.52]){
          const x=targetX+cos(a)*radius*.88,y=targetY+sin(a)*radius*.88;
          light('gC',x,y,radius*.53,stop*.37);
          if(memo.ice)pic(memo.ice,x,y,radius*.48*stop,0,{rot:a-.32});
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
        if(t>2230){
          q.fillStyle='#ffefa2';
          for(let i=0;i<14;i++){
            const age=(Math.min(3680,t)/344+rnd(i*8+6))%1;
            q.fillRect((rnd(i+5)-.5)*.064*age,-.061+age*.222,.011,.021);
          }
        }
      }
    };
    // 波頭を一人ずつの足元に合わせ、輪を広げてから体へ立ち上げる。
    if(t>4900){
      for(let j=0;j<3;j++){
        const time=t-j*94;
        const scale=1-p(6790+j*130,7580);
        const dx=x2-x1;
        const wave=dx*(time-arrive[0])/570;
        if(wave<0||scale<=0)continue;
        fade(.71*scale,()=>{
          const r=wave+z*13;
          ring(x1,foot,r,r*.147,'#70f6da',3.1-j*.8);
          if(j===0)light('gC',x1+r,foot,r*.34,.63,.35);
        });
      }
    }
    for(let i=0;i<count;i++){
      const x=Xs[i],start=arrive[i],a=e(start-185,start+170);
      const w=u*(wide?.18:.139);
      if(i<2||active)fade(i<2?1:active,()=>{
        ring(x,foot,w,z*10,'#b3dfff80',1.6);
        if(!a)return;
        const scale=.84+.19*a+.05*sin(t/179+i);
        const v=g.createRadialGradient(x,foot,0,x,foot,w*1.23);
        v.addColorStop(0,'#58ffd9a9');v.addColorStop(1,'#50ffd400');
        fade(a,()=>{
          g.save();g.translate(x,foot);g.scale(1,3);g.translate(-x,-foot);
          g.fillStyle=v;g.fillRect(x-w*1.23,foot-w*1.23,2.46*w,w*1.23);g.restore();
          const b=blink(start-120,start+680);
          light('gC',x,foot,w*1.77,.61*b,.61);
          for(let j=0;j<3;j++)ring(x,foot,(1.23-j*.196)*w*scale,z*(15-j*2),j===1?'#fffacc':'#7effdc',j===1?3:1.4);
          for(let j=0;j<14;j++){
            const b=(t/890+rnd(j*3+i))%1;
            g.fillStyle='#aaffdf96';g.fillRect(x+cos(j*2.4)*w,foot-b*u*.48,z*1.45,z*(8+28*(1-b)));
          }
        });
      });
    }
    const yaw=-.37*sin(t/581)+.09*turn-.14*blink(2160,2690);
    stone(cap[1].art,x2,feet[1],h2,{yaw,rot:.053*sin(t/401),mid:.47,
      shine:.28+.69*blink(1180,2650)+.57*blink(4200,5060),reflect:glass});
    const [handX,handY]=yao(memo.yao,x1,feet[0],h1,{rot:.056*sin(t/360)+.071*blink(2100,3710),
      lift:.087+.74*blink(32,2300)+.59*blink(2660,4320)+.71*blink(4180,5820),flick:.126*sin(t/276)});
    if(active)limp(memo.third,x3,feet[2]+(1-active)*u*.24,h3,{rot:.088*sin(t/279),a:active});
    for(let i=0;i<3;i++){
      const q=p(350+i*207,1580+i*201);
      if(q<=0||q>=1)continue;
      bubble(mix(handX,x2,q),mix(handY,feet[1]-h2*.54,q)-sin(q*PI)*u*((wide?.116:.251)+.023*i),
        u*(i===0?.139:.063)*sin(q*PI),1,i===0?memo.day:null);
    }
    const orbY=feet[1]-h2*.498, spiral=blink(1400,2810);
    if(spiral>0){
      const size=h2*(.383+.077*spiral);
      light('gY',x2,orbY,size*1.46,spiral*.48);
      for(let j=0;j<2;j++)fade(spiral,()=>{
        g.beginPath();const a=t/232+j*PI;
        g.arc(x2,orbY,size,a-2.22,a);g.strokeStyle='#ffe296';g.lineWidth=z*2.32;g.stroke();
        glint(x2+cos(a)*size,orbY+sin(a)*size,z*15);
      });
    }
    // 泡の流れが敵をぐるりと回り、針が止まった瞬間に青く凍る。
    if(t>2200&&t<3980){
      const send=q=>[mix(x2,targetX,q)+(wide?0:sin(q*PI)*u*.294),
        mix(orbY,targetY,q)-sin(q*PI)*u*(wide?.294:.123)];
      const fling=(t-2200)/1160;
      current(send,fling,.47,'#40e6ff',16);
      for(let i=0;i<15;i++){
        const q=fling-i*.031;
        if(q<=0||q>=1)continue;
        const [x,y]=send(q);
        bubble(x+z*12*sin(i*5+q*6),y+z*12*cos(i*7+q*6),z*(4+7*rnd(i+17)),.77);
      }
      if(t>2870)for(let j=0;j<2;j++){
        const a=q=>q*PI*1.83+j*PI;
        current(q=>[targetX+radius*.88*cos(a(q)),targetY+radius*.88*sin(a(q))],
          (t-2870)/790,.29,'#8ddfff',8);
      }
    }
    // 海の色をした光を石から指先へ渡し、そこから波を起こす。
    if(t>4160&&t<5790){
      const path=q=>q<.61?
        [mix(x2,handX,q/.61),mix(orbY,handY,q/.61)-u*.17*sin(PI*q/.61)]:
        [mix(handX,x1,(q-.61)/.39)+z*17*sin((q-.61)*PI/.39),mix(handY,foot,(q-.61)/.39)];
      current(path,(t-4160)/1200,.31,'#8cffbe',16);
    }
    for(let i=0;i<count;i++){
      const q=p(arrive[i]-72,arrive[i]+1150);
      if(!q||q===1)continue;
      const h=[h1,h2,h3][i],x=Xs[i],r=u*(wide?.146:.127);
      const pulse=sin(PI*q);
      light('gY',x,foot-h*.14,r*1.69,pulse*.48);
      for(let j=0;j<12;j++){
        const phase=(q+rnd(i*11+j))%1;
        const xx=x+cos(phase*7+j*2.4)*r,yy=foot-(.15+.97*phase)*h;
        if(Math.abs(xx-x)<r*.58&&phase>.48)continue;
        glint(xx,yy,z*(7+9*rnd(j*17))*pulse,j%2?'#fcffb1':'#84fff4');
      }
      const wave=q=>[x+r*cos(q*7.3+2),foot-h*(.02+.56*q)+z*7*sin(q*7.3+2)];
      current(wave,q*1.37,.36,'#97ffbf',8);
    }
    for(let i=0;i<count;i++){
      const w=u*(wide?.174:.132);
      for(let j=0;j<2;j++){
        const k=p(arrive[i]+130*j,arrive[i]+1210+130*j);
        fade(sin(PI*k),()=>{
          g.translate(Xs[i]-w,feet[i]-u*(.085+.39*k));g.scale(z*1.15,z*1.15);
          const v=g.createLinearGradient(0,-12,0,11);v.addColorStop(0,'#ffffac');v.addColorStop(1,'#62ffbf');
          const arrow=new Path2D('M-12 2L0 -11L12 2L12 11L0 -1L-12 11Z');
          g.fillStyle=v;g.fill(arrow);g.strokeStyle='#fffbd2';g.lineWidth=1.27;g.stroke(arrow);
        });
      }
    }
    g.restore();
  }
});

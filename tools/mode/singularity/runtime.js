// 姿勢の「何もしていない時」の値。チャンネルの意味は moves.js の頭
const HOME={roll:0,zoom:1,pitch:0,pan:0,slope:0,slide:0,thin:1,tall:1,lift:0,dark:0,spin:0,fly:0,flip:1,split:0};
// 台本の1点は4文字(前の点からの時間2文字・値2文字)。時間は5ミリ秒、値は下の目盛りで数える
const CHARS='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_',TICK_MS=5;
const UNIT={roll:.02,zoom:.001,pitch:.002,pan:.001,slope:.0005,slide:.0005,thin:.001,tall:.001,lift:.001,dark:.001,spin:.5,fly:.001,flip:.001,split:.001};
const unpack=(text,unit)=>{const out=[],at=i=>CHARS.indexOf(text[i])*64+CHARS.indexOf(text[i+1]);let t=0;for(let i=0;i+3<text.length;i+=4){t+=at(i)*TICK_MS;out.push([t,(at(i+2)-2048)*unit]);}return out;};

// ---- 姿勢 → 画面の行列 [a,b,c,d,e,f] ----
// 判定線の両端が画面の下へ、端のレーン(地上・空中)の押す場所が画面の横へ出ないように、傾きと横すべりをなめらかに抑える
// (縦は空中の端・横は判定線の端で効く)。ground=判定線の高さ(画面の割合) free=回している時に中心を画面の真ん中へ寄せる割合 lift=空中の線の高さ
const soft=(v,cap,n=8)=>cap<=0?0:v/Math.pow(1+Math.pow(Math.abs(v)/cap,n),1/n);
const matrix=(p,W,H,ground,free=0,lift=RHYTHM_SKY_LIFT.ratio)=>{
  const wide=W>H,px=W/2,py=H*(ground+(.5-ground)*free),edge=W*(.5-rhythmProjectBoundary(0,ground)),z=soft(p.zoom,(W/2-5)/(edge*p.thin),24),sx=z*p.thin,half=edge*sx,k=p.slope*(wide?.8:1);
  const lane=half*5/6,move=soft(p.slide*W,Math.max(0,W/2-5-half)),room=Math.max(16,H*(1-ground)-10-Math.abs(k)*half-Math.max(0,p.lift||0)*H);
  const up=lift*H*z*(p.tall||1),far=Math.hypot(lane,up),side=W/2-12-Math.abs(move),cap=Math.min(Math.asin(Math.min(.98,room/half)),side<far?Math.max(.05,Math.atan2(up,lane)-Math.acos(side/far)):9)*180/Math.PI;
  const r=(soft(p.roll*(wide?.8:1),cap)+(p.spin||0))*Math.PI/180,ca=Math.cos(r),sa=Math.sin(r);
  // 幅・裏返り(thin・flip)・高さ(tall)→ 坂(縦へずらす)→ 回す・寄る → 動かす の順
  const a0=sx*(p.flip===undefined?1:p.flip),b0=k*sx,d0=z*(p.tall||1),a=ca*a0-sa*b0,b=sa*a0+ca*b0,c=-sa*d0,d=ca*d0;
  return [a,b,c,d,px-a*px-c*py+move+(p.fly||0)*W,py-b*px-d*py+(p.lift||0)*H];
};
// 拍に合わせた小さな寄り(サビで大きい)。拍の少し前からふくらみ始め、拍ちょうどでいちばん寄って、すぐ戻る。
// (拍の頭で1コマで寄せると、道の奥が毎拍飛んで見えた・r1223-169)
const pulseAt=(songId,grid,size,t)=>{
  const phase=(t-rhythmBeatZeroAt(grid,t))/grid.beatMs,since=(phase-Math.floor(phase))*grid.beatMs,left=grid.beatMs-since,rise=Math.min(130,grid.beatMs*.4);
  const v=rhythmSongClimaxAt(songId,t-since+20)*Math.exp(-since/130);if(left>=rise)return size*v;
  const u=1-left/rise,s=u*u*(3-2*u);return size*(v*(1-s)+rhythmSongClimaxAt(songId,t+left+20)*s);
};

// ---- 背景の色 ----
// 月蝕の1枚の「明るさ」を、この帯の色に置きかえる(絵は増やさない)。s=[明るさ(0〜1),色]… k=もとの色を残す割合
// sun=黒い月の円を太陽にする[芯の色,まわりの色,強さ] / edge=上下を暗くする幕[色,上の濃さ,下の濃さ](書かなければ紺)
const LOOKS={
  rage:{k:.16,s:[[0,'#070108'],[.18,'#3d0714'],[.45,'#c4242c'],[.75,'#ff9440'],[1,'#fff0c8']]},
  sprint:{k:.16,s:[[0,'#02040f'],[.2,'#0a2468'],[.48,'#1f7dff'],[.78,'#8fe4ff'],[1,'#f4fdff']]},
  heavy:{k:.1,s:[[0,'#030203'],[.25,'#1c0f11'],[.55,'#553034'],[.85,'#a06a58'],[1,'#e2bd9c']]},
  calm:{k:.16,s:[[0,'#02100f'],[.2,'#0c3b3e'],[.5,'#3f9e97'],[.8,'#aeeadb'],[1,'#f4fff9']]},
  sorrow:{k:.1,s:[[0,'#04060c'],[.2,'#1a2436'],[.5,'#495d7e'],[.82,'#8fa3c2'],[1,'#dbe5f3']]},
  eerie:{k:.1,s:[[0,'#020603'],[.2,'#10280b'],[.48,'#3d781b'],[.78,'#9fd84a'],[1,'#f2ffc0']]},
  divine:{k:.08,s:[[0,'#1f0f03'],[.1,'#5b3508'],[.25,'#c98f2c'],[.43,'#f6cd68'],[.66,'#fdebb4'],[1,'#fff8e6']],sun:['#fffdf0','#ffe08a',.72],edge:['#2c1503',.74,.6]},
  playful:{k:.22,s:[[0,'#0b0216'],[.2,'#43108c'],[.48,'#a838e4'],[.78,'#ff8bea'],[1,'#fff0ff']]},
  kawaii:{k:.12,s:[[0,'#4a1238'],[.2,'#c04a86'],[.45,'#ff93c2'],[.75,'#ffd6e4'],[1,'#fffaf2']],edge:['#4a1238',.5,.6]},
  digital:{k:0,s:[[0,'#000203'],[.3,'#00161b'],[.5,'#015a66'],[.68,'#12e2e6'],[.86,'#b8ffff'],[1,'#ffffff']]},
  city:{k:.06,s:[[0,'#03040f'],[.22,'#131a4a'],[.45,'#3d2f78'],[.62,'#d2603c'],[.8,'#ffb347'],[1,'#fff0b8']]},
  march:{k:.04,s:[[0,'#14040a'],[.2,'#561424'],[.42,'#b39a9e'],[.7,'#f6f3f0'],[1,'#ffe7a0']],edge:['#14040a',.62,.7]},
  fairy:{k:.08,s:[[0,'#0c2a30'],[.2,'#2f8580'],[.44,'#ffe6ac'],[.72,'#ffcbb6'],[1,'#ffb0cf']],edge:['#0c2a30',.5,.6]},
  mad:{k:0,s:[[0,'#240006'],[.1,'#93081a'],[.2,'#200006'],[.45,'#060003'],[.6,'#8a0fa0'],[.7,'#120016'],[1,'#f2e6ff']]},
};
const rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)),tint=(c,a)=>'rgba('+rgb(c).join(',')+','+a+')';
// 曲が始まる前に1回だけ塗る。幕も光も絵に焼くので、演奏中は1枚の画像を動かすだけになる
const paint=(canvas,img,look)=>{
  const K=LOOKS[look],W=img.naturalWidth,H=img.naturalHeight;if(!K||!W)return false;
  const g=canvas.getContext('2d',{willReadFrequently:true});canvas.width=W;canvas.height=H;g.drawImage(img,0,0);
  try{
    const d=g.getImageData(0,0,W,H),q=d.data,stops=K.s.map(([p,c])=>[p*255,rgb(c)]),table=[0,1,2].map(()=>new Uint8Array(256)),k=K.k;
    for(let v=0;v<256;v++){let i=0;while(i<stops.length-2&&v>stops[i+1][0])i++;const [p,a]=stops[i],[r,b]=stops[i+1],f=Math.max(0,Math.min(1,(v-p)/(r-p||1)));for(let n=0;n<3;n++)table[n][v]=(a[n]+(b[n]-a[n])*f)*(1-k);}
    const [R,G,B]=table;for(let i=0;i<q.length;i+=4){const r=q[i],n=q[i+1],b=q[i+2],v=(r*77+n*150+b*29)>>8;q[i]=R[v]+r*k;q[i+1]=G[v]+n*k;q[i+2]=B[v]+b*k;}
    g.putImageData(d,0,0);
  }catch{/* 画素を読めない端末では、もとの紫のまま出す */}
  if(K.sun){ // 月の円(画面の真ん中・上から17%)を太陽にして、窓から光が差すように、下へ扇形の光を重ねる
    const [core,halo,k]=K.sun,x=W*.5,y=H*.168;g.save();g.globalCompositeOperation='lighter';
    for(const [r,c,a] of [[H*.5,halo,.34],[H*.27,halo,.7],[H*.145,core,1]]){const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,tint(c,a*k));q.addColorStop(.55,tint(c,a*k*.42));q.addColorStop(1,tint(c,0));g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
    for(let i=0;i<11;i++){
      const w=(-.5+i/10)*Math.PI*.98+Math.PI/2+(i%2?.05:-.04),far=H*1.25,half=i%3?.026:.05,q=g.createLinearGradient(x,y,x+Math.cos(w)*far,y+Math.sin(w)*far);
      q.addColorStop(0,tint(halo,.3*k));q.addColorStop(.5,tint(halo,.17*k));q.addColorStop(1,tint(halo,0));g.fillStyle=q;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(w-half)*far,y+Math.sin(w-half)*far);g.lineTo(x+Math.cos(w+half)*far,y+Math.sin(w+half)*far);g.fill();
    }
    g.restore();
  }
  const [c,top,low]=K.edge||['#05051d',.86,.86],q=g.createLinearGradient(0,H*.045,0,H*.955);
  for(const [p,a] of [[0,top],[.17,top*.3],[.34,0],[.62,0],[.78,low*.3],[1,low]])q.addColorStop(p,tint(c,a));
  g.fillStyle=q;g.fillRect(0,0,W,H);return true;
};

// ---- カメラ ----
// 演奏の画面は、道と一緒に動く物を2つの箱([data-eclipse-rig="back"]=道・判定の帯・空中・押した光 / "front"=叩いた光・ノーツ・判定線)に入れて渡す。
// 全体の動きは箱だけに掛け、奥行きの見え方(低い位置・上から・奥の左右)は、変わった時だけ道と空中に掛ける(1つずつ動かすと、1コマ1.5ミリ秒重かった)
const FLAT=[1,0,0,1,0,0],round=(v,k)=>Math.round(v*k)/k;
const css=a=>'matrix('+a.map(v=>round(v,1e5)).join(',')+')';
// 全体の行列 M と、奥行きの投影(rhythmEclipseProjection の cells)を掛け合わせた形
const css3=(q,[a,b,c,d,e,f]=FLAT)=>'matrix3d('+[a,b,0,0,a*q[0]+c*q[1]+e*q[2],b*q[0]+d*q[1]+f*q[2],0,q[2],0,0,1,0,a*q[3]+c*q[4]+e*q[5],b*q[3]+d*q[4]+f*q[5],0,q[5]].map(v=>round(v,1e6)).join(',')+')';
// 左右に割れた時の、片側(s=-1 左 / 1 右)の動き
const halfOf=(s,W,H,ground)=>{const r=s*8*Math.PI/180,c=Math.cos(r),n=Math.sin(r),x=W*.5,y=H*ground;return [c,n,-n,c,x-c*x+n*y+s*W*.17,y-n*x-c*y+Math.abs(s)*H*.03];};
// mirror … 譜面を左右反転して遊ぶ時は、動きも左右反転する(押す場所の動き方が同じになる)
const MIRRORED=['roll','pan','slope','slide','spin','fly'];
const camera=(songId,{mirror=false}={})=>{
  const S=SONGS[songId];if(!S)return null;
  const grid=rhythmSongBeatGrid(songId)||{beatMs:500,zeroMs:0,bar:4,splices:[],curve:[]},projection=rhythmEclipseProjection(),ch={},idx={},pose={...HOME,free:0},view={pitch:0,pan:0};
  for(const c in HOME){ch[c]=S.ch[c]?unpack(S.ch[c],UNIT[c]):[];idx[c]=0;if(mirror&&MIRRORED.includes(c))for(const q of ch[c])q[1]=-q[1];}
  const val=(c,t)=>{const q=ch[c];if(!q.length)return HOME[c];let i=idx[c];if(i>=q.length||q[i][0]>t)i=0;while(i+1<q.length&&q[i+1][0]<=t)i++;idx[c]=i;const a=q[i],b=q[i+1];if(t<=a[0]||!b)return a[1];const f=(t-a[0])/(b[0]-a[0]);return a[1]+(b[1]-a[1])*f*f*(3-2*f);};
  const topAt=t=>{for(const [a,b,ending] of S.tops)if(t>a&&(t<=b||ending))return true;return false;};
  // 背景の色: いま出す絵・前の絵・変わり具合
  const sky=[0,0,1],skyAt=t=>{sky[0]=sky[1]=0;sky[2]=1;for(const [ms,i,len] of S.fades)if(t>=ms){sky[1]=sky[0];sky[0]=i;sky[2]=Math.min(1,(t-ms)/len);}return sky;};
  const cracks=ch.split.length>0;
  let root=null,rigs=[],floor=[],air=null,line=null,scenes=[],halves=null,m=FLAT,inv=[1,0,0,1],left=0,top=0,tilt=0,shown=null,shownView=[9,9,9],shownSky='',kids=-1,wasCracked=false;

  const at=t=>{
    const onTop=topAt(t);for(const c in HOME)pose[c]=val(c,t);
    if(!onTop){pose.spin=pose.fly=pose.split=0;pose.flip=1;}
    pose.zoom*=1+pulseAt(songId,grid,S.pulse,t);pose.free=(1-Math.cos(pose.spin*Math.PI/180))/2;return pose;
  };
  // 割れる見せ場: 道・空中・判定線の写しを1組だけ作り、元は左半分・写しは右半分だけを見せて離す
  const dropHalves=()=>{if(halves)for(const [el,,box] of halves.list){box.remove();el.style.removeProperty('clip-path');}halves=null;};
  const makeHalves=from=>{dropHalves();halves={on:false,list:from.map(el=>{const box=document.createElement('div'),copy=el.cloneNode(true);box.setAttribute('data-eclipse-halves','');box.style.cssText='display:contents';copy.setAttribute('aria-hidden','true');copy.style.visibility='hidden';box.append(copy);el.after(box);return [el,copy,box];})};};
  const clear=()=>{
    dropHalves();RHYTHM_CANVAS_RENDERER.setEdgeFade?.(false);for(const el of scenes)for(const k of ['opacity','visibility','transform'])el.style.removeProperty(k);
    for(const el of [...rigs,...floor,air])el?.style.removeProperty('transform');line?.style.removeProperty('--mh-eclipse-bank');
    root=air=line=null;rigs=[];floor=[];scenes=[];m=FLAT;inv=[1,0,0,1];shown=null;shownView=[9,9,9];shownSky='';kids=-1;wasCracked=false;
  };
  // 判定線の高さなどを測るあいだだけ、箱を元の場所へ戻す(測った値が、傾きや寄りで変わらないように)
  const still=read=>{const keep=rigs.map(b=>b.style.transform);for(const b of rigs)b.style.transform='none';try{return read();}finally{rigs.forEach((b,i)=>{b.style.transform=keep[i];});}};
  const collect=area=>{
    if(root&&root!==area)clear();root=area;rigs=['back','front'].map(k=>area.querySelector('[data-eclipse-rig="'+k+'"]')).filter(Boolean);if(rigs.length<2){rigs=[];return;}for(const b of rigs)b._still=still;
    floor=Array.from(rigs[0].querySelectorAll('[data-rhythm-lane-svg],[data-clear-floor],[data-rhythm-lane-cover],[data-rhythm-lane-press-layer]')).filter(el=>!el.closest('[data-eclipse-halves]'));
    air=rigs[0].querySelector('[data-eclipse-air]');line=rigs[1].querySelector('[data-rhythm-judgment-line]');scenes=Array.from(area.querySelectorAll('[data-eclipse-scene]'));
    shown=null;shownView=[9,9,9];shownSky='';RHYTHM_CANVAS_RENDERER.setEdgeFade?.(true);
    if(cracks){const from=[floor.find(el=>el.hasAttribute('data-rhythm-lane-svg')),air,line].filter(Boolean);if(!halves||halves.list.length!==from.length||halves.list.some(([el,copy],i)=>el!==from[i]||!copy.isConnected))makeHalves(from);}
    kids=rigs[0].childElementCount+rigs[1].childElementCount;
  };
  const moveScenes=(p,t,wide)=>{
    const b=(p.roll*(wide?.72:1)*.45+p.slope*20+Math.sin(p.spin*Math.PI/360)*22*Math.sign(p.spin||1))*Math.PI/180,[cur,prev,f]=skyAt(t),lit=1-p.dark*.8;
    const place='translate3d('+round(-p.pan*26+p.slide*30-p.fly*9,20)+'%,'+round(p.pitch*2.2,20)+'%,0) rotate('+round(b,1100)+'rad) scale('+round(1.09+Math.abs(Math.sin(b))*2.1+(1-Math.min(1,p.zoom))*.25,700)+')';
    const key=place+cur+prev+f.toFixed(3)+lit.toFixed(3);if(key===shownSky)return;shownSky=key;
    for(let n=0;n<scenes.length;n++){
      const el=scenes[n],on=n===cur?(f<1&&cur>prev?f:1):n===prev&&f<1?(cur>prev?1:1-f):0;
      if(!on){if(el.style.visibility!=='hidden')el.style.visibility='hidden';continue;}
      if(el.style.visibility)el.style.visibility='';const o=on*lit>.996?'':String(round(on*lit,1000));if(el.style.opacity!==o)el.style.opacity=o;el.style.transform=place;
    }
  };
  const draw=(area,t,rect)=>{
    if(!area||!(rect?.width>0&&rect.height>0))return;
    const W=rect.width,H=rect.height,ground=RHYTHM_JUDGMENT_LINE_Y.ratio,p=at(t),v=projection;
    left=rect.left;top=rect.top;view.pitch=Math.abs(p.pitch)<.012?0:p.pitch;view.pan=Math.abs(p.pan)<.002?0:p.pan;v.update(view,rect,ground);
    m=matrix(p,W,H,ground,p.free);const det=m[0]*m[3]-m[1]*m[2]||1;inv=[m[3]/det,-m[1]/det,-m[2]/det,m[0]/det];tilt=Math.atan2(m[1],m[0])*.4*(p.spin?0:1);
    if(root!==area||!rigs.length||rigs.some(b=>!b.isConnected)||floor.some(el=>!el.isConnected)||(air&&!air.isConnected)||kids!==rigs[0].childElementCount+rigs[1].childElementCount)collect(area);
    if(!rigs.length)return;
    // 目に見えない小さな動き(画面の四隅で0.3px未満)では書き換えない
    let far=9;if(shown){far=0;for(const x of [0,W])for(const y of [0,H])far=Math.max(far,Math.abs((m[0]-shown[0])*x+(m[2]-shown[2])*y+m[4]-shown[4]),Math.abs((m[1]-shown[1])*x+(m[3]-shown[3])*y+m[5]-shown[5]));}
    if(far>=.3){const key=css(m);for(const b of rigs)b.style.transform=key;shown=m;}
    const cracked=!!halves&&p.split>.002;
    if(!cracked&&(wasCracked||Math.abs(v.depth-shownView[0])>.0006||Math.abs(v.shiftX-shownView[1])>.25||Math.abs(v.shiftY-shownView[2])>.25)){
      shownView=[v.depth,v.shiftX,v.shiftY];const ground3=css3(v.cells(false));for(const el of floor)el.style.transform=ground3;if(air)air.style.transform=css3(v.cells(true));
    }
    if(halves&&(cracked||wasCracked)){
      if(cracked!==halves.on){halves.on=cracked;for(const [el,copy] of halves.list){const out=el===line?'-900px':'-60%';el.style.clipPath=cracked?`inset(${out} 50% ${out} ${out})`:'';copy.style.clipPath=cracked?`inset(${out} ${out} ${out} 50%)`:'';copy.style.visibility=cracked?'':'hidden';}if(!cracked)line?.style.removeProperty('--mh-eclipse-bank');}
      if(cracked)for(const [el,copy] of halves.list)for(const [e,s] of [[el,-1],[copy,1]]){
        const M=halfOf(s*p.split,W,H,ground),x=W/2,y=H*ground;if(el===line)e.style.setProperty('--mh-eclipse-bank',css([M[0],M[1],M[2],M[3],M[0]*x+M[2]*y+M[4]-x,M[1]*x+M[3]*y+M[5]-y]));else e.style.transform=css3(v.cells(el===air),M);
      }
    }
    wasCracked=cracked;if(scenes.length)moveScenes(p,t,W>H);
  };
  // 画面の表示の場所(boxes: 名前→[左,上,右,下])に、道(地上・空中の面)がかぶる時間を、曲の始めに1回だけ出す。表示を薄くするのに使う(毎コマは測らない)。
  // 名前→[[始まり,終わり],…]。すぐ離れてまたかぶる所は1つにつなぎ(1.2秒以内)、一瞬だけの所(0.25秒未満)は数えない
  const covers=(boxes,W,H,until)=>{
    const v=rhythmEclipseProjection(),look={pitch:0,pan:0},ground=RHYTHM_JUDGMENT_LINE_Y.ratio,rect={width:W,height:H},names=Object.keys(boxes),out={};for(const n of names)out[n]=[];
    const road=[0,1].map(sky=>{const l=[],r=[];for(let i=0;i<=6;i++){const y=ground*i/6,Y=(y-(sky?rhythmSkyLiftRatio(y):0))*H;l.push([rhythmProjectBoundary(0,y)*W,Y,1-i/6]);r.unshift([rhythmProjectBoundary(6,y)*W,Y,1-i/6]);}return l.concat(r);});
    const within=(q,x,y)=>{let c=false;for(let i=0,j=q.length-1;i<q.length;j=i++)if((q[i][1]>y)!==(q[j][1]>y)&&x<(q[j][0]-q[i][0])*(y-q[i][1])/(q[j][1]-q[i][1])+q[i][0])c=!c;return c;};
    for(let t=0;t<until;t+=100){
      const p=at(t),a=matrix(p,W,H,ground,p.free);look.pitch=p.pitch;look.pan=p.pan;v.update(look,rect,ground);
      const shape=road.map(q=>q.map(([x,y,z])=>{const k=1/(1+v.depth*z),X=(x+v.shiftX*z)*k,Y=(y+v.shiftY*z)*k;return [a[0]*X+a[2]*Y+a[4],a[1]*X+a[3]*Y+a[5]];}));
      for(const n of names){const [l,u,r,b]=boxes[n];let hit=0;for(let i=0;i<12&&hit<2;i++){const x=l+(r-l)*((i%4)+.5)/4,y=u+(b-u)*((i>>2)+.5)/3;if(shape.some(q=>within(q,x,y)))hit++;}
        if(hit>1){const z=out[n],e=z[z.length-1];if(e&&t-e[1]<=1200)e[1]=t+100;else z.push([t,t+100]);}}
    }
    for(const n of names)out[n]=out[n].filter(([a,b])=>b-a>=250);return out;
  };
  return {at,draw,clear,covers,hasView:true,singular:true,looks:S.looks,
    get projection(){return projection.active?projection:null;},get tilt(){return tilt;},offsetY(){return 0;},
    // 指の座標 ⇔ 道の上の座標(絵に掛けた行列の逆)
    toStage(p){const x=p.x-left-m[4],y=p.y-top-m[5];return {x:inv[0]*x+inv[2]*y+left,y:inv[1]*x+inv[3]*y+top};},
    toScreen(x,y){const a=x-left,b=y-top;return {x:m[0]*a+m[2]*b+m[4]+left,y:m[1]*a+m[3]*b+m[5]+top};},
  };
};

// DEBUG ONLY: 音ゲーの見えるレーンを1枚のSVGへ統一する表示レイヤー。
// 入力判定・ノーツ座標は既存 rhythm-mode.js の共通projection helperをそのまま正本にする。
(() => {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  if (document.documentElement.dataset.rhythmLaneSvgOverlay === 'ready') return;
  document.documentElement.dataset.rhythmLaneSvgOverlay = 'ready';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  // 横向きの道の幅の倍率(data/rhythm-mode.js の RHYTHM_ROAD_WIDTH)。このファイルだけを読んだときは1(これまでの幅)
  const roadFactor = () => (typeof RHYTHM_ROAD_WIDTH !== 'undefined' && Number.isFinite(RHYTHM_ROAD_WIDTH.factor) ? RHYTHM_ROAD_WIDTH.factor : 1);
  const observedAreas = new WeakSet();
  let currentArea = null;
  let currentSvg = null;
  const svgEl = (tag, attrs = {}) => {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, String(value)));
    return el;
  };
  const point = (x, y) => `${(Number(x) * 1000).toFixed(3)},${(Number(y) * 1000).toFixed(3)}`;
  // 上端・下端の2点だけで結ぶとprojectionの曲線から外れ、中間の高さでレーン枠だけが
  // ノーツより外側へ膨らむ。rhythm-mode.js と同じ刻みでサンプルして曲線へ沿わせる。
  const edgePoints = (boundary, end=1) => {
    const pts = rhythmProjectionEdgeRatios().map(y => point(rhythmProjectBoundary(boundary, y), y));
    if(end>1)pts.push(point(rhythmProjectBoundary(boundary,1)*end-rhythmProjectBoundary(boundary,0)*(end-1),end));
    return pts;
  };
  const spanPoints = (leftBoundary, rightBoundary, end) => [...edgePoints(rightBoundary,end), ...edgePoints(leftBoundary,end).reverse()].join(' ');
  const lanePoints = (lane,end) => spanPoints(lane, lane + 1,end);
  // 演奏面の大きさに合わせて描く、星渡りの夜の背景。
  function starNightSky(w,h) {
    const landscape=w>h
    const u=landscape?h/390:Math.min(w/390,h/735)
    const x0=w-(landscape?95:61)*u, y0=(landscape?.459:.289)*h
    const horizon=h*(landscape?.645:.532)
    let seed=53817
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    const f=v=>Math.round(v*100)/100
    let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>`
    const gradient=(name,colors,radial=false,dir='x1="0" x2="0" y1="0" y2="1"')=>{
      const type=radial?'radialGradient':'linearGradient'
      svg+=`<${type} id="bkA${name}" ${radial?'':dir}>`
      for(const [pos,col,op=1] of colors) svg+=`<stop offset="${pos}%" stop-color="${col}" stop-opacity="${op}"/>`
      svg+=`</${type}>`
    }
    const ref=id=>`url(#bkA${id})`
    const path=(d,color,line='none',sw=1,op=1,attrs='')=>{
      svg+=`<path d="${d}" fill="${color}" stroke="${line}" stroke-width="${sw}" opacity="${op}" ${attrs}/>`
    }
    const line=(d,c,t=1,a=1,attrs='')=>path(d,'none',c,t,a,attrs)
    const orb=(x,y,r,c,op=1)=>{svg+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${op}"/>`}
    const group=(x=0,y=0,s=1,angle=0,op=1)=>{svg+=`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${f(s)})" opacity="${op}">`}
    const end=()=>{svg+='</g>'}
    gradient('sky',
      [[0,'#030617'],[18,'#0a143d'],[27,'#103668'],[39,'#127497'],[46,'#6ad0d1'],[53,'#f2cfbb'],[63,'#304473'],[100,'#050b23']])
    gradient('shade',[[0,'#08051a',.95],[56,'#08051a',.52],[100,'#0d0921',0]])
    gradient('ground',[[0,'#070822',0],[100,'#030416',.92]])
    gradient('mist',[[0,'#fff9db',.62],[100,'#fff9db',0]],true)
    gradient('bloom',[[0,'#fff9d8'],[14,'#4bfeff',.75],[50,'#25dae8',.19],[100,'#23ceee',0]],true)
    gradient('metal',[[0,'#ffeb97'],[28,'#bd8738'],[47,'#fff2a9'],[65,'#f5a94d'],[100,'#fff8d7']],false,'x1="0" y1="0" x2=".6" y2="1"')
    gradient('sun',[[0,'#fffde4'],[52,'#ffec9a'],[100,'#ffab55']])
    gradient('orb',[[0,'#293682'],[45,'#0c355e'],[80,'#109097'],[100,'#98fce7']])
    gradient('flame',[[0,'#fff'],[20,'#cafffc',.85],[100,'#3ebaff',0]],false,'x1="0" y1="0" x2="1" y2="0"')
    gradient('silk',[[0,'#88edff',0],[54,'#50f7cc',.09],[100,'#62f6df',.5]])
    svg+='</defs>'
    const rect=(y,ht,c)=>{svg+=`<rect width="${w}" y="${y}" height="${ht}" fill="${c}"/>`}
    rect(0,h,ref('sky'))
    if(landscape) rect(h*.11,h,'#10092b33')
    const sparkle=(x,y,r,c,op=1)=>{
      group(x,y,r,0,op)
      path('M0-1.6 Q.08-.12 .96 0 Q.08.12 0 1.6 Q-.08.12-.96 0 Q-.08-.12 0-1.6Z',c)
      end()
    }
    {
      // Very faint celestial orbits around the upper edge of the sky.
      for(let n=0;n<3;n++){
        group(w*.15,h*.138,1,0,.42)
        svg+='<ellipse rx="'+(w*(.346+n*.04))+'" ry="'+(h*(.095+n*.012))+'" fill="none" transform="rotate(-24)" stroke="#8fbddf" stroke-width=".7" stroke-dasharray="'+(n===1?'2 5':'none')+'"/>'
        end()
      }
      // A pair of distant, translucent curtains of aurora.
      group(0,0)
      svg+=`<g transform="scale(${w/390} ${h/844})">`
      for(let i=0;i<3;i++){
        group(0,-i*9,1,0,.8-i*.23)
        path('M-40 8 H422 V345 Q301 396 250 301 T60 224 Q9 214-40 152Z',ref('silk'))
        end()
      }
      end();end()
      for(let i=0;i<320*(landscape?1.4:1);i++){
        const x=rand()*w,y=rand()*h*.47,r=(rand()**4*1.25+.25)*u
        if(y>h*.39&&rand()>.3) continue
        let c=rand()<.28?'#ffe7a4':'#ddfffb'
        if(i%13===0){orb(x,y,10*u,ref('bloom'),.72);sparkle(x,y,2.9*u,c)}
        else orb(x,y,r,c,f(.4+rand()*.6))
      }
      for(const [x,y,s] of [[.065,.338,1],[.155,.262,.6],[.872,.44,.73],[.038,.386,.38],[.708,.152,.75]]){
        group(w*x,h*y,u*s,-36)
        path('M0 -1.65L165 0L0 1.65Z',ref('flame'))
        path('M0 -5L118 0L0 5Z',ref('flame'),'none',0,.15)
        orb(0,0,15,ref('bloom'));sparkle(0,0,4,'#ffffea')
        end()
      }
      // The brass instrument, tilted equator and luminous crescent.
      group(x0,y0,u*(landscape?.78:.93),-17)
      orb(0,0,106,ref('bloom'),.95)
      const gold=ref('metal'), ivory='#fff4be'
      for(const [r,t,d,op] of [[78,.55,'7 5 1 5',.51],[61,.55,'',.8],[55,1.4,'',1],[52,.7,'',.9],[44,.5,'1 4',.9]]){
        svg+=`<circle r="${r}" stroke="${gold}" fill="none" stroke-width="${t}" stroke-dasharray="${d||'none'}" opacity="${op}"/>`
      }
      for(let k=0;k<60;k++){
        if(k%15===0)continue
        line(`M0 -55v-${k%5===0?5:2}`,ivory,k%5===0?1.2:.7,.9,`transform="rotate(${6*k})"`)
      }
      for(let k=0;k<4;k++){
        group(0,0,1,k*90)
        path('M0-77 L5-57 L0-48 L-5-57Z',gold)
        path('M0-64 L2-57 L0-54 L-2-57Z','#075485')
        line('M0-48V-28',ivory,.8,.85);end()
      }
      svg+=`<ellipse rx="71" ry="18" fill="none" stroke="${gold}" stroke-width="1.45"/><ellipse rx="13" ry="48" fill="none" stroke="${gold}" stroke-width="1" transform="rotate(42)"/>`
      orb(-64,-8,5,gold);orb(-64,-8,3,'#35baa9')
      orb(0,0,29,gold);orb(0,0,27,ref('orb'))
      path('M-5-27 A27.5 27.5 0 1 0 27 2 A24 24 0 1 1-5-27',ref('sun'))
      orb(4,-5,20,ref('bloom'))
      sparkle(4,-5,11,ivory)
      sparkle(13,-13,2.9,ivory)
      line('M-71 0 C-71 23 71 23 71 0',gold,1.9)
      for(const [x,y] of [[41,15],[-37,-40],[-5,53]]){
        orb(x,y,10,ref('bloom'));sparkle(x,y,5.2,ivory)
      }
      end()
    }
    // Cloud streaks in front of the sun, below the astrolabe.
    for(let i=0;i<27;i++){
      const x=rand()*w,y=h*(rand()*.18+.372)
      group(x,y,u*(.25+rand()*.85),-6,(landscape?.035:.2)+rand()*(landscape?.085:.38))
      path('M-90 5Q-76 3-51 1 Q-34-3-31-1Q-28-6-23-4 Q-15-11-4-10 Q4-16 15-12 Q27-12 32-5 L75-4 L40-2 Q26 1-32 3Z','#d3ffff')
      end()
    }
    const mountains=['#557aa4','#364e85','#203664','#0e2242','#07142d']
    function ridge(y,s,shade,detail,phase) {
      const peaks=[]
      let x=-65*u
      for(let n=0;x<w+70*u;n++){
        const width=u*(62+rand()*75)
        const start=y+rand()*s*.18
        const tip=y-s*(.37+rand()*.49)
        peaks.push([x,start],[x+width*.21,(start+tip)*.5],[x+width*.3,(start+tip)*.57],[x+width*.55,tip],[x+width*.65,tip+s*.19],[x+width*.73,tip+s*.15],[x+width*.8,tip+s*.39])
        x+=width
      }
      let d=''
      for(let i=0;i<peaks.length;i++){
        const [x,y]=peaks[i]
        if(!i)d+=`M${f(x)} ${f(y)}`
        else {
          const [a,b]=peaks[i-1]
          const step=Math.max(4,Math.floor((x-a)/2.2))
          for(let j=1;j<=step;j++){
            let t=j/step
            d+=`L${f(a+(x-a)*t)} ${f(b+(y-b)*t+(j===step?0:(rand()-.5)*detail*u))}`
          }
        }
      }
      path(`${d} V${h} H-100Z`,shade)
      if(phase<2){
        line(d,'#d7e7ff',.85*u,.44)
        for(let i=3;i<peaks.length-2;i+=7){
          let [x,y]=peaks[i]
          group(x,y,s/72,0,.64)
          path('M0 0l-3 17 6-5 -2 20 5-7 11 22 -2-19 15 10-9-15L9 11 6 15Z','#93c7e0','none',0,.58)
          path('M0 0l-14 13 6-3-5 13L2 7l5 3Z','#d4f1ff','none',0,.85)
          end()
        }
      }
    }
    ridge(horizon+u*7,64*u,mountains[0],4,0)
    for(const x of [0,w]){
      svg+=`<ellipse cx="${x}" cy="${horizon+5*u}" rx="${183*u}" ry="${37*u}" fill="${ref('mist')}"/>`
    }
    ridge(horizon+42*u,63*u,mountains[1],4,1)
    // Pale layers of cloud threaded between the peaks.
    function haze(y) {
      for(let i=0;i<36;i++){
        const x=(i%2?w:0)+(rand()-.5)*250*u, a=y+(rand()-.5)*u*34
        group(x,a,u*(.3+.8*rand()),-1,.14+rand()*.24)
        svg+=`<ellipse rx="78" ry="9" fill="${ref('mist')}"/>`
        path('M-56 0L-15-1Q-10-4-3-3Q10-8 17-4 Q32-3 37-1L75-2L-7 2Z','#9ef7ff')
        end()
      }
    }
    haze(horizon+28*u)
    ridge(horizon+77*u,73*u,mountains[2],7,2)
    function evergreen(x,y,s,ink) {
      group(x,y,s)
      path('M0-69L3-53 2-54 7-45 4-45 9-37 6-38 12-28 7-30 16-16 8-20 18-9 2-14 1 0-1 0-2-13-16-9-9-18-14-16-7-27-11-25-5-36-9-34-4-46-6-45-2-55-3-53Z',ink)
      end()
    }
    {
      // Little floating pieces of the sky-realm, with crystal-tipped towers.
      function isle(x,y,s){
        group(x,y,s)
        path('M-44-3 Q-30-8 4-7L40-4 30 8 26 6 17 26 11 20 3 45-4 22-8 31-23 10-30 19Z','#17275a')
        path('M-40-2L-26 7-29 16Z M-23 3L-4 4-10 25Z M1 4L10 1 4 37Z M15 0L31-2 17 23Z','#385d90')
        path('M-46-1L-25-8-8-6 3-11 29-8 43-3 12 2-23 2Z','#239998')
        path('M-32-4V-16H-29V-13H-26V-16H-22V-13H29V-16H33V-4Z','#275684')
        path('M-37-2L-32-11-26-1Z M16-5L20-21 22-8Z','#31c4c0')
        for(const [a,b] of [[-17,26],[-3,50],[9,35],[22,19]]){
          group(a,-4)
          path(`M-5 0V-${b}H5V0Z`,'#29366e')
          path(`M-4-${b}h3v${b}h-3z`,'#59a9c8')
          path(`M-8-${b}l8-27 8 27Z`,'#18204e')
          path(`M-8-${b}l8-27-3 27Z`,'#76d2e4')
          path('M1-'+(b-5)+'h2v6H1Z M1-'+(b-14)+'h2v4H1Z','#ffe29b')
          line('M-7-'+b+'h14','#ffdd9c',1.25)
          if(b===50){
            path('M0-77V-89Q7-95 14-89Q7-89 0-83Z','#fff1a5')
            orb(0,-89,6,ref('bloom'))
            sparkle(0,-89,3.4,'#fffbc8')
            path('M-11 0V-14H11V0Z','#10396b')
            path('M-4 0V-7L0-12 4-7V0Z',ref('metal'))
            path('M-2 0V-6L0-9 2-6V0Z','#2e508d')
            line('M-12-14H12','#80d9df',1.6)
          }
          end()
        }
        line('M-16 3L-15 51 M-12 4V35 M21 3L22 54','#acfdff',1.6,.68)
        orb(0,0,12,ref('bloom'),.65)
        end()
      }
      isle(u*(landscape?101:41),h*.448,u*.89)
      isle(w-u*(landscape?32:29),h*(landscape?.549:.477),u*.47)
    }
    haze(horizon+68*u)
    ridge(horizon+133*u,97*u,mountains[3],8,3)
    for(const dir of [1,-1]){
      for(let i=0;i<28;i++){
        const x=rand()*148*u,y=h*(landscape?.87:.72)+f(rand()*22)*u+x*.63
        evergreen((dir===1?0:w)+dir*x,y,(.35+rand())*u,mountains[3])
      }
    }
    ridge(horizon+188*u,122*u,mountains[4],13,4)
    for(const dir of [1,-1])for(let i=0;i<18;i++){
      const x=rand()*104*u,y=h*.84+f(rand()*20)*u+x*1.2
      evergreen((dir===1?0:w)+dir*x,y,(.55+rand()*1.4)*u,'#060c21')
    }
    for(let i=0;i<68;i++){
      const x=(i%2?w:0)+(i%2?-1:1)*u*rand()*119,y=h*(.51+rand()*.41)
      orb(x,y,u*(rand()*2+2),ref('bloom'),.8);orb(x,y,u*.83,'#fcfabb')
    }
    rect(0,landscape?120:154,ref('shade'))
    rect(h*.68,h*.32,ref('ground'))
    // Strip redundant attributes to keep the embedded SVG short.
    return svg.replaceAll(' stroke="none" stroke-width="0"','')
      .replaceAll(' stroke="none" stroke-width="1"','')
      .replaceAll(' opacity="1"','').replaceAll(' rotate(0)','').replaceAll(' scale(1)','')+'</svg>'
  }

  function drawNightLanes(ground,air,frame,hit){
   const W=frame.width,H=frame.height;
   const gx=hit.left-frame.left,gw=hit.width,gy=hit.top-frame.top+hit.height/2;
   function elem(parent,tag,attrs){
     const el=svgEl(tag,attrs);
     parent.appendChild(el);return el;
   }
   function wash(parent,id,stops,across=false){
     const g=elem(parent.querySelector('defs'),'linearGradient',{'data-night-gradient':'',id,x1:0,x2:across?1:0,y1:0,y2:across?0:1});
     for(const [at,c,a] of stops)elem(g,'stop',{offset:at,'stop-color':c,'stop-opacity':a});
   }
   function overlay(svg,n,label){
     return elem(svg,'g',{[label]:'','pointer-events':'none',transform:'scale('+n/W+' '+n/H+')'});
   }
   function draw(parent,d,stroke,width,opacity=1,fill='none'){
     return elem(parent,'path',{d,stroke,fill,opacity,'stroke-width':width,'stroke-linejoin':'round'});
   }
   function rim(parent,x,y,width,upper){
     const color=upper?'#c5a8ff':'#51e9ff',shadow=upper?'#2a144f':'#031a37';
     const scale=H<500?.74:1;
     const p=elem(parent,'g',{transform:'translate('+x+' '+y+') scale(1 '+scale+')'});
     const bar=(offset,weight,c,a)=>draw(p,'M0 '+offset+'h'+width,c,weight,a);
     // Light along the plane, a narrow solid face and the shadow cast below its lip.
     bar(6,8,shadow,.62);bar(5,4,shadow,.93);bar(4.6,1,color,.95);
     bar(2.4,1.7,color,.8);bar(-3.2,.75,color,.82);
     let seams='',reflections='';
     for(let k=0;k<6;k++){
       const lx=width*k/6,w=width/6;
       if(k)seams+='M'+lx+' -4.8v10M'+(lx-2.1)+' 3l2.1 2.5 2.1 -2.5';
       reflections+='M'+(lx+w*.18)+' 3.7h'+w*.64;
     }
     draw(p,reflections,'white',.85,.85);
     draw(p,seams,'white',1.15,.94);
     for(const s of [1,-1]){
       const port=elem(p,'g',{transform:'translate('+(s>0?0:width)+' 0) scale('+s+' 1)'});
       if(upper){
         draw(port,'M-10 -8L-1 -5 8 1 16 4 3 6 -5 3Z',shadow,2,1,color);
         draw(port,'M-9 -7L0 -3 6 2 -5 0Z','#fdf9ff',1,1,'white');
         draw(port,'M-6 2L3 4 14 4','#fff',1.25);
       }else{
         draw(port,'M-6 0L-2 -6 6 -5 14 0 6 5 -2 6Z','#093245',1.8,1,color);
         draw(port,'M-4 0L1 -4 10 0 1 4Z','#fff',1,1,'#074472');
       }
     }
   }
   wash(ground,'mhNightGroundFloor',[[0,'#090e28',1],[.47,'#131c43',1],[.72,'#0a2248',1],[.795,'#0e4163',1],[.82,'#072047',1],[1,'#030c25',1]]);
   wash(ground,'mhNightGroundGlaze',[[0,'#185188',.12],[.10,'#82efff',.11],[.46,'#204ea3',.03],[.89,'#408cc9',.07],[1,'#07142c',.25]],true);
   const floor=overlay(ground,1000,'data-ground-trim');
   const lines=Array.from(ground.querySelectorAll(':scope > polyline'));
   for(const edge of [lines[0],lines.at(-1)]){
     if(!edge)continue;
     const pts=Array.from(edge.points,q=>[q.x*W/1000,q.y*H/1000]);
     if(pts.length<2)continue;
     const sign=pts[0][0]<W/2?1:-1;
     const track=dist=>pts.map(([x,y],i)=>(i?'L':'M')+(x+dist*sign*(.09+.91*y/H))+' '+y).join('');
     draw(floor,track(3),'#063b69',4,.95);draw(floor,track(5),'#5bddff',1,.78);
     draw(floor,track(0),'#c8fdff',1.45,.93);
   }
   rim(floor,gx,gy,gw,false);

   const face=air?.querySelector('[data-rhythm-sky-lane-look="em"]');
   const core=air?.querySelector(':scope > line:last-of-type');
   if(!face||!core||!air.querySelector('defs'))return;
   const x1=+core.getAttribute('x1')*W/100,x2=+core.getAttribute('x2')*W/100,y=+core.getAttribute('y1')*H/100;
   if(!(y>0&&x2>x1))return;
   wash(air,'mhNightAirDeck',[[0,'#292053',0],[.2,'#514599',.35],[.64,'#655ac3',.35],[.90,'#7857d2',.44],[.977,'#996df7',.53],[1,'#dacbff',.7]]);
   wash(air,'mhNightAirBelow',[[0,'#110f36',.76],[.3,'#241655',.42],[.78,'#53379d',.09],[1,'#5763c7',0]]);
   wash(air,'mhNightAirRib',[[0,'#b69bff',.08],[.34,'#9580ff',.35],[.8,'#c6afff',.62],[1,'#ece3ff',1]]);
   const upper=overlay(air,100,'data-sky-bevel');
   const divs=Array.from(face.querySelectorAll('polyline'));
   for(const edge of divs.slice(-2)){
     const pts=Array.from(edge.points,q=>[q.x*W/100,q.y*H/100]);
     if(pts.length<2)continue;
     const sign=pts[0][0]<W/2?1:-1;
     const track=dist=>pts.map(([x,v],i)=>(i?'L':'M')+(x+dist*sign*(.09+.91*v/y))+' '+v).join('');
     draw(upper,track(1.8),'#462989',5.6,.52);
     draw(upper,track(4.4),'url(#mhNightAirRib)',1,.84);
     draw(upper,track(0),'url(#mhNightAirRib)',2);
     const [x,v]=pts.at(-1);
     // A short return on the outside edge shows thickness without a vertical line in a playable lane.
     draw(upper,'M'+x+' '+v+' l'+sign*6+' 6.5 h'+sign*20+' l'+(-sign*7)+' -6.5Z','#ae98f9',1,.84,'#3a236e');
   }
   rim(upper,x1,y,x2-x1,true);
   air.setAttribute('data-night-glass','');
  }

  // 手前の縁は飾り。判定線そのもの、指の座標、投影には触れない。
  let unmountNight=null;
  const clearNight=()=>{
    if(unmountNight)unmountNight();
    unmountNight=null;
  };
  // 判定の座標を動かさず、既存のSVGの端と同じ点を通るガラスの縁を追加。
  function mountEclipseLanes(ground){
    const end=ground.closest('[data-eclipse-extended]')?RHYTHM_ECLIPSE_ROAD_END:1;
    const defs=ground.querySelector('defs');
    const glass=svgEl('linearGradient',{id:'mhEclipseRoad',x1:0,x2:0,y1:0,y2:1});
    for(const [offset,color,opacity] of [[0,'#493471',.36],[.28,'#292052',.79],[.78,'#130f30',.96],[1,'#0c0a22',1]]){
      glass.appendChild(svgEl('stop',{offset,'stop-color':color,'stop-opacity':opacity}));
    }
    defs.appendChild(glass);
    if(end>1){
      // 延長するのは手前だけ。奥の色と透明度が変わらないように元の下端を基準にする。
      for(const g of [glass,defs.querySelector('#rhythmLaneSvgFill'),defs.querySelector('#rhythmLaneSvgPressed')]){
        g.setAttribute('gradientUnits','userSpaceOnUse');g.setAttribute('y2','1000');
      }
    }
    // 路肩は同じ消失点を通す。内側に細い面取り、外側に光を受ける斜面と暗い縁を置く。
    // 視点が動いても静止したこの1枚を動かすだけ。床にノーツの写しは置かない。
    const trim=svgEl('g',{'data-eclipse-rim':'','pointer-events':'none'});
    for(const [lane,color] of [[0,'#54eaff'],[RHYTHM_LANE_COUNT,'#ff74cd']]){
      const side=lane?1:-1,at=offset=>lane+side*offset;
      const face=(lo,hi,fill,opacity)=>trim.appendChild(svgEl('polygon',{
        points:spanPoints(at(lo),at(hi),end),fill,'fill-opacity':opacity
      }));
      face(.015,.155,'#070b25',.91);
      face(.018,.066,color,.34);
      face(.066,.088,'#dcf5ff',.36);
      face(-.125,0,color,.062);
      // 一定幅の光の芯と、手前に向かって太くなる斜面は別。細いスマホ画面でも芯を残す。
      const rail=edgePoints(lane,end).join(' ');
      for(const [points,width,tint,opacity] of [[edgePoints(at(.155),end).join(' '),1,'#ffdc94',.9],[rail,5,color,.28],[rail,1.8,color,1]]){
        trim.appendChild(svgEl('polyline',{points,fill:'none',stroke:tint,'stroke-opacity':opacity,'stroke-width':width,'vector-effect':'non-scaling-stroke'}));
      }
      // 金具は斜面をまたぐ細い斜線。線の間隔と幅が手前で広がる。
      const joints=[];
      for(const y of [.23,.33,.47,.65,.87]){
        const a=point(rhythmProjectBoundary(at(.035),y),y),b=point(rhythmProjectBoundary(at(.185),y+.012*y),y+.012*y);
        joints.push('M'+a+'L'+b);
      }
      trim.appendChild(svgEl('path',{d:joints.join(''),fill:'none',stroke:'#ffedbb','stroke-opacity':.83,'stroke-width':1.35,'vector-effect':'non-scaling-stroke'}));
    }
    ground.appendChild(trim);
    return ()=>{trim.remove();glass.remove();};
  }
  function mountNight(area,ground,box=ground){
    const eclipse=area.hasAttribute('data-rhythm-eclipse');
    const moon=!!area.querySelector('[data-eclipse-scene]');
    const main=area.closest('main[data-rhythm-tap-test]')||(area.hasAttribute('data-rhythm-watch-lane-road')?area:null);
    if(!main||main===area&&!eclipse&&!moon&&!area.hasAttribute('data-rhythm-watch-stars'))return;
    const removeGlass=eclipse?mountEclipseLanes(ground):null;
    if(eclipse&&moon){unmountNight=removeGlass;return;}
    let last='',lastSky=null,lastSize='',pending=0;
    // レーンが光るたびに背景の複雑な SVG まで塗り直さないよう、静止画を一番奥の別の層にする。
    const art=document.createElement('div');
    art.setAttribute('data-rhythm-night-sky','');
    art.setAttribute('aria-hidden','true');
    // 星渡りの夜の SVG は、data URL のままだと退出後も画像内の文書が残るブラウザがある。
    // 画面サイズを変えたときと背景を外したときに、古い絵だけを解放する。
    let nightUrl='';
    const releaseSky=()=>{
      art.style.removeProperty('background-image');
      if(nightUrl)URL.revokeObjectURL(nightUrl);
      nightUrl='';
    };
    const drawStars=frame=>{
      if(moon||!(frame?.width>0&&frame.height>0))return;
      const w=Math.round(frame.width),h=Math.round(frame.height),size=w+'x'+h;
      if(size!==lastSize){
        const sky=starNightSky(w,h);
        releaseSky();
        try{nightUrl=URL.createObjectURL(new Blob([sky],{type:'image/svg+xml'}));}catch{}
        art.style.backgroundImage='url("'+(nightUrl||'data:image/svg+xml;base64,'+btoa(sky))+'")';
        if(!art.isConnected)area.insertBefore(art,box);
        lastSize=size;
      }
    };
    const clearTrim=()=>{
      for(const layer of [ground,lastSky]){
        if(!layer)continue;
        layer.querySelectorAll('[data-night-gradient],[data-ground-trim],[data-sky-bevel]').forEach(n=>n.remove());
        layer.removeAttribute('data-night-glass');
      }
      lastSky=null;last='';
    };
    const restore=()=>{
      clearTrim();
      releaseSky();
      art.remove();
      lastSize='';
      main.removeAttribute('data-rhythm-star-road');
    };
    const rect=el=>typeof RHYTHM_VIEW_ROTATION!=='undefined'?RHYTHM_VIEW_ROTATION.rectOf(el):el.getBoundingClientRect();
    const draw=()=>{
      pending=0;
      if(!box.isConnected||box.parentNode!==area)return;
      if(main.hasAttribute('data-rhythm-listen-mv-on')||main.hasAttribute('data-rhythm-quest-back')||area.querySelector('[data-rhythm-grand-stage]')){
        restore();return;
      }
      // 月蝕の傾きは測らない。絵は傾く前の画面の大きさで一度だけ用意する。
      if(eclipse){drawStars(rect(area));return;}
      const line=area.querySelector('[data-rhythm-judgment-line]');
      if(!line)return;
      const frame=rect(ground),hit=rect(line);
      if(!frame||!hit||!(frame.width>0&&frame.height>0&&hit.width>0))return;
      const air=area.querySelector('[data-rhythm-sky-stage]');
      const key=[frame.width,frame.height,hit.left-frame.left,hit.top-frame.top,hit.width,hit.height,
        air?.querySelector(':scope > line:last-of-type')?.getAttribute('y1')].join('|');
      if(key===last&&air===lastSky)return;
      clearTrim();
      last=key;lastSky=air;
      drawStars(frame);
      main.setAttribute('data-rhythm-star-road','');
      drawNightLanes(ground,air,frame,hit);
    };
    // ResizeObserver は画面の回転と譜面の幅に追従。ノーツの増減は監視しない。
    const schedule=()=>{if(!pending)pending=requestAnimationFrame(draw);};
    const sizes=typeof ResizeObserver!=='undefined'?new ResizeObserver(schedule):null;
    sizes?.observe(area);
    const attributes=new MutationObserver(schedule);
    attributes.observe(main,{attributes:true,attributeFilter:['data-rhythm-listen-mv-on','data-rhythm-quest-back']});
    const line=area.querySelector('[data-rhythm-judgment-line]');
    if(!eclipse&&line)attributes.observe(line,{attributes:true,attributeFilter:['style']});
    window.addEventListener('resize',schedule);
    unmountNight=()=>{
      if(pending)cancelAnimationFrame(pending);
      sizes?.disconnect();attributes.disconnect();window.removeEventListener('resize',schedule);
      removeGlass?.();
      restore();
    };
    draw();
  }
  const installStyle = () => {
    if (document.head.querySelector('[data-rhythm-lane-svg-style]')) return;
    const style = document.createElement('style');
    style.dataset.rhythmLaneSvgStyle = '';
    style.textContent = `
      [data-rhythm-play-area]::before,[data-rhythm-play-area]::after{content:none!important;display:none!important}
      [data-rhythm-lane]{background:transparent!important;border:0!important;box-shadow:none!important;filter:none!important}
      [data-rhythm-lane]::before,[data-rhythm-lane]::after{content:none!important;display:none!important}
      [data-rhythm-lane]>span{opacity:0!important}
      [data-rhythm-lane-svg]{position:absolute;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;overflow:visible}
      [data-rhythm-lane-svg]>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
      /* レーンの区切り線の濃さ(設定 fx・2026-11-01)。おまかせ・標準は付けない(これまでの線のまま) */
      [data-rhythm-play-area][data-fx-lane-line="DARK"] [data-lane-divider]{stroke-width:2.4}
      [data-rhythm-play-area][data-fx-lane-line="LIGHT"] [data-lane-divider]{stroke-opacity:.4}
      [data-rhythm-sublane-feedback]{z-index:2!important}
      [data-rhythm-note]{z-index:4}
      [data-rhythm-note]{filter:none!important}
      /* 開始演出(2026-09-26・参考動画「始まる直前、レーンの線が光のレーザーのように奥へ走って道が組み上がる」)。
         境目と同じ形の光る線を、手前から奥へ描き出してから消す。1回だけ・約1秒。終わったら要素ごと外す。
         描き出し(stroke-dashoffset)は塗り直しを伴うが、演奏が始まる前の一度きりなので発熱には効かない */
      [data-rhythm-lane-intro] polyline{fill:none;stroke:#e0f2fe;stroke-width:3.2;stroke-linecap:round;
        stroke-dasharray:1;stroke-dashoffset:1;stroke-opacity:0}
      /* 走らせるのはカウントダウン(READY→3→2→1)が始まってから。読み込み中に流れて見えないのを防ぐ。
         印(data-rhythm-counting)はプレイ画面がカウントダウン中だけ付ける */
      [data-rhythm-play-area][data-rhythm-counting="1"] [data-rhythm-lane-intro] polyline{animation:mhRhythmLaneIntro 1000ms cubic-bezier(.3,.7,.3,1) 1 forwards}
      @keyframes mhRhythmLaneIntro{0%{stroke-dashoffset:1;stroke-opacity:1}60%{stroke-dashoffset:0;stroke-opacity:1}100%{stroke-dashoffset:0;stroke-opacity:0}}
      [data-rhythm-play-area][data-rhythm-lightweight="true"] [data-rhythm-lane-intro],
      [data-rhythm-play-area][data-rhythm-effect="MINIMAL"] [data-rhythm-lane-intro]{display:none}
      /* 月蝕。奥の空と手前の道は別々に動かす。 */
      [data-rhythm-play-area][data-rhythm-eclipse]{isolation:isolate;background:#0a0920!important}
      [data-eclipse-backdrop]{position:absolute;inset:-5% -6%;pointer-events:none;isolation:isolate;z-index:-2}
      /* 星と上下の幕は1つの箱にまとめる。別々だと、iPhone では動く絵の上に画面いっぱいの面が3枚(星・星のマスク・幕)できる */
      [data-eclipse-veil]{position:absolute;inset:0;isolation:isolate}
      [data-eclipse-scene]{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 0;
        z-index:-1;transform-origin:50% 23%;contain:strict}
      [data-eclipse-veil]::after{content:"";position:absolute;inset:0;
        background:linear-gradient(#05051df2 1%,#08081c48 18%,transparent 35%,#09061e42 76%,#0a0821ea)}
      [data-eclipse-move] [data-eclipse-veil]::before{
        content:"";position:absolute;inset:0;opacity:.77;
        background:radial-gradient(ellipse 1.25px 2px at 17% 32%,#ffe7b5 40%,transparent),
          radial-gradient(ellipse 1px 1.6px at 77% 65%,#a1eaff 40%,transparent),
          radial-gradient(ellipse 1px 1px at 52% 14%,#fff1c3 40%,transparent);
        background-size:167px 143px,139px 189px,109px 119px;
        mask-image:linear-gradient(to right,transparent,#000 14%,transparent 45%,transparent 55%,#000 86%,transparent)}
      /* 月蝕の背景は演奏範囲までで合成する。絵が傾く余白と星の位置は元のまま。
         上下の陰影も以前と同じ高さのグラデーションから、中央の見える分だけ描く。 */
      [data-rhythm-eclipse] [data-eclipse-backdrop]{inset:0;overflow:hidden;contain:paint}
      /* 背景を負の重なり順に置くと、動く絵の上に演奏の箱の面(地の色・中身)が2枚、画面いっぱいにできる(iPhone)。
         この上にある物はどれも z-index 1 以上なので、0 でも並びは同じ。SINGULARITY で道の後ろへ回すマスモンと吊りジャケット(-1)だけは、背景の次(0)へ置く。
         演奏の箱の中へ、背景より小さい z-index の物を足すと背景に隠れる(rhythm-play-layers-check.js が見張る) */
      [data-rhythm-eclipse] [data-eclipse-backdrop]{z-index:0}
      main[data-rhythm-hud-look][data-rhythm-view-wild="1"] [data-rhythm-play-area][data-rhythm-eclipse] :is([data-rhythm-side-monsters],[data-hl-screen]){z-index:0}
      /* レーンの箱は道の SVG が代わりに描くので、何も見えない。塗らない事をはっきりさせ、空の面を作らせない(大きさは押した所の計算で測るので残す) */
      [data-rhythm-eclipse] [data-rhythm-lane]{visibility:hidden}
      /* 仕切りの間の線は、道の SVG が描く([data-lane-half])。箱を残すと画面いっぱいの面が1枚増える */
      [data-rhythm-eclipse] [data-rhythm-sublane-lines]{display:none}
      /* max-width:none は外さない。全体の img{max-width:100%}(見た目の土台)が効くと幅が 100% で止まり、右端に約6%の暗い帯が出る */
      [data-rhythm-eclipse] [data-eclipse-scene]{inset:-5% auto auto -6%;width:112%;height:110%;max-width:none}
      [data-rhythm-eclipse] [data-eclipse-veil]::before{inset:-5% -6%}
      [data-rhythm-eclipse] [data-eclipse-veil]::after{background-size:100% 110%;background-position:center;background-repeat:no-repeat}
      /* 奥のぼかしは、動かす箱でなく中の絵に付ける(箱に付けると、iPhone で画面いっぱいの面がマスクの分もう1枚増える)。空中の面の分は RhythmSkyStage が付ける */
      [data-rhythm-eclipse] [data-rhythm-lane-svg]>svg{
        -webkit-mask-image:linear-gradient(transparent,#0007 13%,#000 28%);mask-image:linear-gradient(transparent,#0007 13%,#000 28%)}
      [data-eclipse-move] :is([data-rhythm-lane-svg],[data-clear-floor],[data-eclipse-air],[data-rhythm-note-canvas],[data-rhythm-hit-layer],[data-rhythm-lane-cover],[data-rhythm-judgment-band]){
        transform-origin:50% 50%}
      [data-eclipse-view] :is([data-clear-floor],[data-eclipse-air],[data-rhythm-lane-press-layer],[data-rhythm-lane-cover]){transform-origin:0 0}
      [data-eclipse-view] :is([data-rhythm-lane-svg],[data-eclipse-air]){will-change:transform}
      [data-eclipse-move] [data-eclipse-scene],[data-eclipse-move] :is([data-rhythm-lane-svg],[data-eclipse-air],[data-rhythm-note-canvas]){will-change:transform}
      /* 動く月蝕だけ、判定線の光と目盛りを描き直さずに傾けられるようにする。
         位置を測る親の箱や、下にある判定の帯はそのまま。 */
      [data-eclipse-move] [data-rhythm-judgment-line]::before,
      [data-eclipse-move] [data-rhythm-judgment-line]::after{will-change:transform}
      /* 左右のマスモンの背後に空中の縁を通す。コンボ・ライフは水平のまま。 */
      [data-rhythm-eclipse] [data-rhythm-side-monsters]{z-index:3}
      [data-rhythm-eclipse] [data-rhythm-cutin]{z-index:4}
      [data-rhythm-eclipse] [data-rhythm-cutin-slot]{top:12%;height:28%}
      [data-rhythm-eclipse] [data-rhythm-cutin-band]{height:56%;top:23%;
        background:linear-gradient(90deg,#120f38fa,#35245af5 46%,#8c598c9a 70%,transparent);
        border-block:1px solid #ffdf97a6;mask-image:linear-gradient(to right,#000 50%,transparent)}
      [data-rhythm-eclipse] [data-rhythm-cutin-slot][data-side="right"] [data-rhythm-cutin-band]{
        background:linear-gradient(270deg,#120f38fa,#35245af5 46%,#8c598c9a 70%,transparent);
        mask-image:linear-gradient(to left,#000 50%,transparent)}
      [data-rhythm-eclipse] [data-rhythm-cutin-slot]>img{bottom:4%;height:101%}
      [data-rhythm-eclipse] [data-rhythm-combo-box]{text-shadow:0 2px 5px #040515,0 0 10px #0b0735}
      header[data-eclipse-hud] [data-rhythm-hud-songline][data-hud-song-dim="1"]{opacity:.8}
      header[data-rhythm-hud][data-eclipse-hud]{text-shadow:0 1px 3px #030213,0 0 6px #060421}
      [data-rhythm-eclipse] [data-rhythm-hit-layer]{opacity:.84}
      /* SINGULARITY: 道と一緒に動く物は2つの箱(30-rhythm-play.jsx の rigs)に入れ、箱だけを動かす。back=道・判定の帯・空中・押した光 / front=叩いた光・ノーツ・判定線 */
      [data-eclipse-rig]{position:absolute;inset:0;pointer-events:none;transform-origin:0 0;will-change:transform}
      [data-eclipse-rig="back"]{z-index:2}[data-eclipse-rig="front"]{z-index:5}
      [data-eclipse-singular] :is([data-rhythm-judgment-band],[data-rhythm-lane-press-layer]){will-change:transform}
      /* 引いた時に、判定線のまわりの光が左右で縦に切れて見えないように */
      [data-eclipse-singular] [data-rhythm-judgment-band]{-webkit-mask-image:linear-gradient(90deg,transparent 1%,#000 13%,#000 87%,transparent 99%);mask-image:linear-gradient(90deg,transparent 1%,#000 13%,#000 87%,transparent 99%)}
      /* 上下の幕と星は、色を塗り替えた絵に焼いてある。ここでは、空の明るい曲でも上の表示(曲名・残り時間)が読めるように、上の3割へ暗い帯だけを敷く(2026-12-24 r1223-214 社長の選択)。
         絵に焼かずに画面へ止めておくのは、空が回っても上の表示の後ろから外れないため。箱は帯の高さだけにする(画面いっぱいにすると、iPhone で面が約10MB 増える。帯だけなら約3MB) */
      [data-eclipse-singular] [data-eclipse-veil]{inset:0 0 71%}
      [data-eclipse-singular] [data-eclipse-veil]::before{display:none}
      [data-eclipse-singular] [data-eclipse-veil]::after{background:linear-gradient(#0b0726d9,#0b0726a6 31%,#0b072659 59%,#0b072600)}
      [data-rhythm-eclipse] [data-rhythm-judgment-line]{background:transparent!important;box-shadow:none!important;animation:none!important}
      [data-rhythm-eclipse] [data-rhythm-judgment-line]::before{
        position:absolute;inset:0;content:"";height:100%;filter:none;transform:var(--mh-eclipse-bank,none);
        transform-origin:50% 50%;background:linear-gradient(#ffe394,#fffdf4 42%,#ffd574);
        box-shadow:0 0 3px 1px #ffbc55,0 0 14px 2px #ffb94d99}
      [data-rhythm-eclipse] [data-rhythm-judgment-line]::after{
        position:absolute;content:"";inset:-3px 0;pointer-events:none;transform:var(--mh-eclipse-bank,none);
        background:repeating-linear-gradient(to right,#ffe79a 0 1.5px,transparent 1.5px 16.66667%);border-right:1.5px solid #ffe79a}

      [data-rhythm-eclipse] [data-rhythm-lane-svg]>svg>polygon:first-of-type{fill:url(#mhEclipseRoad);fill-opacity:1}
      [data-rhythm-eclipse] [data-rhythm-lane-svg]>svg>polygon[fill="url(#rhythmLaneSvgFill)"]{fill:#aaaaff;fill-opacity:.025}
      [data-rhythm-eclipse] [data-rhythm-lane-svg]>svg>polygon[fill="url(#rhythmLaneSvgFill)"]:nth-of-type(4n+2){fill-opacity:.055}
      [data-rhythm-eclipse]:not([data-fx-lane-line]) [data-lane-divider]{stroke:#d0cbff;stroke-opacity:.37}
      [data-rhythm-eclipse][data-rhythm-lightweight="true"] [data-rhythm-judgment-line]::before,
      [data-rhythm-eclipse][data-rhythm-effect="MINIMAL"] [data-rhythm-judgment-line]::before{box-shadow:none!important}
      /* 星渡りの夜。演奏面だけを対象にする。 */
      main[data-rhythm-star-road] [data-rhythm-play-area],[data-rhythm-watch-lane-road][data-rhythm-star-road]{background:#03142b!important;isolation:isolate}
      [data-rhythm-night-sky]{position:absolute;inset:0;pointer-events:none;z-index:-2;background-size:100% 100%;transform:translateZ(0)}
      main[data-rhythm-star-road] [data-rhythm-lane-svg]>polygon:first-of-type{fill:url(#mhNightGroundFloor);fill-opacity:1}
      main[data-rhythm-star-road] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill:url(#mhNightGroundGlaze);fill-opacity:1}
      main[data-rhythm-star-road] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]:nth-of-type(4n+2){fill-opacity:.6}
      main[data-rhythm-star-road] [data-rhythm-lane-svg]>polyline[stroke="#ffffff"]{stroke:#ffde91;stroke-width:3}
      main[data-rhythm-star-road] [data-rhythm-lane-svg]>polyline[stroke="#a5f3fc"]{stroke:#84f9fd}
      main[data-rhythm-star-road] [data-rhythm-play-area]:not([data-fx-lane-line]) [data-lane-divider]{stroke:#7adfff;stroke-opacity:.31;stroke-width:1.55}
      main[data-rhythm-star-road] [data-rhythm-play-area]:not([data-fx-lane-line]) [data-lane-divider]:nth-of-type(5){stroke:#a1ecff;stroke-opacity:.47;stroke-width:1.9}
      [data-night-glass]>polygon{fill:url(#mhNightAirBelow);fill-opacity:1}
      [data-night-glass]>g[data-rhythm-sky-lane-look="em"] polygon{fill:url(#mhNightAirDeck);fill-opacity:1}
      [data-night-glass]>g[data-rhythm-sky-lane-look="em"] polyline{stroke:#d2c9ff;stroke-opacity:.36}
      [data-night-glass]>g[data-rhythm-sky-lane-look="em"] polyline[stroke-width="1.2"]{stroke:#f6ecff;stroke-opacity:.88;stroke-width:1.45}
      [data-night-glass]>line:not(:last-of-type){stroke:#9463ff;stroke-width:6;stroke-opacity:.91}
      [data-night-glass]>line:last-of-type{stroke:#fff2ff;stroke-width:2;stroke-opacity:1}
      main[data-rhythm-star-road] [data-rhythm-judgment-line]{background:linear-gradient(#95ffff,white 36%,#fff 59%,#4cdfff)!important;box-shadow:0 -1px 6px #32d9ff,0 1px 13px #1bc1ff!important}
      main[data-rhythm-star-road] [data-rhythm-judgment-line]::before,main[data-rhythm-star-road] [data-rhythm-judgment-line]::after{content:"";position:absolute;top:50%;width:11px;height:11px;transform:translate(-50%,-50%) rotate(45deg);border:2px solid #fff4b1;pointer-events:none;border-radius:50%;background:#03142b;box-shadow:0 0 0 1px #03112b,0 0 0 3px #74fbff}
      main[data-rhythm-star-road] [data-rhythm-judgment-line]::before{left:0;right:auto!important;filter:none!important}
      main[data-rhythm-star-road] [data-rhythm-judgment-line]::after{left:100%}
      main[data-rhythm-star-road] [data-rhythm-rank-badge]{border-radius:50%!important;color:#ffde91!important;background:linear-gradient(145deg,#092346,#03142b)!important;border:2px solid #ffde91!important;box-shadow:inset 0 0 0 2px #092346,inset 0 0 0 3px #ffdf945c!important}
      main[data-rhythm-star-road] [data-rhythm-score]{font-style:italic;letter-spacing:-.025em!important;font-weight:950;text-shadow:0 2px 0 #092346!important}
      main[data-rhythm-star-road] [data-rhythm-mode-label]{color:#ffde91!important}
      main[data-rhythm-star-road] [data-rhythm-hud-row2]{flex-wrap:wrap;gap:4px;row-gap:4px}
      main[data-rhythm-star-road] [data-rhythm-hud-songline]{opacity:1!important;flex-basis:100%;color:white!important}
      main[data-rhythm-star-road] [data-rhythm-song-clock]{top:87px!important;align-items:start!important;max-width:34vw}
      main[data-rhythm-star-road] [data-rhythm-life-track]{border-radius:3px!important;transform:skewX(-12deg);border-color:#ffde91!important}
      main[data-rhythm-star-road] [data-rhythm-life-bar]{border-radius:2px!important;background:linear-gradient(90deg,#15b6c8,#76ffe3)!important}
      main[data-rhythm-star-road] [data-rhythm-life-value]{color:#76ffe3!important}
      main[data-rhythm-star-road] [data-rhythm-pause]{color:#ffde91!important;border-color:#ffde91!important;background:#092346!important;border-radius:50%!important;box-shadow:inset 0 0 0 3px #03142b!important}
      main[data-rhythm-star-road] [data-rhythm-song-clock]{left:12px!important;right:auto!important;transform:none!important}
      main[data-rhythm-star-road] [data-rhythm-song-clock]>div{justify-content:flex-start!important}
      @media (orientation:landscape){
        main[data-rhythm-star-road] [data-rhythm-hud-songline]{flex-basis:auto}
        main[data-rhythm-star-road] [data-rhythm-song-clock]{top:66px!important;max-width:25vw}
      }
    `;
    document.head.appendChild(style);
  };
  // 押しっぱなし中の接触幅揺れ・意図的な拡張の判定は rhythm-mode.js 側で一元管理する。
  // サブレーンの光も data-pressed を使う。そちらの変化だけで道の SVG を塗り直さない。
  // 画面回転などで SVG が変わったときは新しい要素を初回から同期する。
  const eclipsePressed=new WeakMap();
  const syncPressed = area => {
    if(area===currentArea&&currentSvg&&area.hasAttribute('data-rhythm-eclipse')){
      let mask=0;
      for(const el of area.querySelectorAll('[data-rhythm-lane][data-pressed="true"]'))mask|=1<<Number(el.dataset.rhythmLane);
      if(eclipsePressed.get(currentSvg)===mask)return;
      for(const el of currentSvg.querySelectorAll('[data-rhythm-svg-press]')){
        const opacity=(mask&(1<<Number(el.dataset.rhythmSvgPress)))?'1':'0';
        if(el.getAttribute('opacity')!==opacity)el.setAttribute('opacity',opacity);
      }
      eclipsePressed.set(currentSvg,mask);
      return;
    }
    const active = new Set(Array.from(area.querySelectorAll('[data-rhythm-lane][data-pressed="true"]')).map(el => Number(el.dataset.rhythmLane)));
    area.querySelectorAll('[data-rhythm-svg-press]').forEach(el => el.setAttribute('opacity', active.has(Number(el.dataset.rhythmSvgPress)) ? '1' : '0'));
  };
  const sameRoad = (area,svg) => svg.dataset.roadFactor===String(roadFactor())&&
    svg.hasAttribute('data-eclipse-extended')===area.hasAttribute('data-eclipse-view')&&
    (svg.localName!=='svg')===area.hasAttribute('data-rhythm-eclipse');
  // SINGULARITY は、道を箱ごと動かす(30-rhythm-play.jsx の rigs)。箱があれば、箱の中に作る
  const laneHost = area => area.querySelector(':scope > [data-eclipse-rig="back"]') || area;
  const laneSvgIn = area => laneHost(area).querySelector(':scope > [data-rhythm-lane-svg]');
  const mount = area => {
    if (!area) return;
    const host = laneHost(area), existing = laneSvgIn(area);
    // 道の幅の倍率(横向きの道の幅)が作ったときと違えば、作り直す(古い幅のレーンが残らないように)
    if (existing && !sameRoad(area,existing)) existing.remove();
    else if (existing) {
      currentArea = area;
      currentSvg = existing;
      return;
    }
    const svg = svgEl('svg', { viewBox:'0 0 1000 1000', preserveAspectRatio:'none', 'aria-hidden':'true' });
    // 月蝕の道は、動かす箱(box)と、奥をぼかす絵(svg)を分ける。箱に直にマスクを付けると、iPhone では画面いっぱいの面がマスクの分もう1枚増え、
    // 毎コマ重ね直す。中の絵に付ければ、箱の面へ1度塗るだけで済む(2026-12-24 r1223-166。rhythm-play-layers-check.js が見張る)。
    // 箱は span。div にすると、先頭の div に置き場所を強く決める古い決まり(index.html の [data-rhythm-play-area]>div:first-child)に当たり、視点演出で道が右へずれる
    const box = area.hasAttribute('data-rhythm-eclipse') ? document.createElement('span') : svg;
    if (box !== svg) { box.setAttribute('aria-hidden','true'); box.appendChild(svg); }
    box.dataset.rhythmLaneSvg = '';
    box.dataset.roadFactor = String(roadFactor());
    const end=area.hasAttribute('data-eclipse-view')?RHYTHM_ECLIPSE_ROAD_END:1;
    if(end>1){
      // 1枚のまま手前側の余白を広げる。通常の画面の左上を行列の原点にする。
      const pad=(end-1)/2+.06,width=1+pad*2;
      box.dataset.eclipseExtended='';
      svg.setAttribute('viewBox',[-pad*1000,0,width*1000,end*1000].join(' '));
      // SINGULARITY は引いた時・回った時に手前の端が見えるので、道の手前も闇へ消していく
      const singular=area.hasAttribute('data-eclipse-singular'),near=singular?',#000 70%,#0008 84%,transparent 97%':'';
      // 奥は、SINGULARITY だけ消し切らずに暗いまま残す。空の明るい曲で、出てきたノーツと道のふちが空に溶けて見えなかった(2026-12-24 r1223-214 社長の選択)
      const far=singular?'#000c,#000e 5%,#000 10%':'transparent,#0007 '+(13/end)+'%,#000 '+(28/end)+'%';
      const fade='linear-gradient('+far+near+')';
      Object.assign(box.style,{left:(-100*pad)+'%',width:(100*width)+'%',height:(100*end)+'%',
        transformOrigin:(100*pad/width)+'% 0'});
      Object.assign(svg.style,{maskImage:fade,webkitMaskImage:fade});
    }

    const defs = svgEl('defs');
    // 道はほぼ黒の半透明(2026-09-27・ユーザー指示「背景よりレーンやノーツ演出を重視」「全部やって」)。
    // 参考動画(アワーノーツ)と同じく、後ろの舞台がうっすら透け、手前だけ少し青い。以前の「不透明に近い濃い青」(2026-09-26 の A)から変えた
    const laneFill = svgEl('linearGradient', { id:'rhythmLaneSvgFill', x1:'0', y1:'0', x2:'0', y2:'1' });
    laneFill.append(
      svgEl('stop', { offset:'0%', 'stop-color':'#000000', 'stop-opacity':'.55' }),
      svgEl('stop', { offset:'72%', 'stop-color':'#060b1c', 'stop-opacity':'.55' }),
      svgEl('stop', { offset:'100%', 'stop-color':'#1d4ed8', 'stop-opacity':'.42' })
    );
    const pressedFill = svgEl('linearGradient', { id:'rhythmLaneSvgPressed', x1:'0', y1:'0', x2:'0', y2:'1' });
    pressedFill.append(
      svgEl('stop', { offset:'0%', 'stop-color':'#22d3ee', 'stop-opacity':'.08' }),
      svgEl('stop', { offset:'62%', 'stop-color':'#22d3ee', 'stop-opacity':'.28' }),
      svgEl('stop', { offset:'100%', 'stop-color':'#d946ef', 'stop-opacity':'.46' })
    );
    // 境目の線は、奥は薄く・判定ラインに近いほどはっきり(2026-09-27・ユーザー「前より少し押しにくく感じる」)。
    // 道を暗くしたときに境目も薄くしすぎて、どこがレーンの切れ目か手元で見分けにくくなっていた
    const dividerStroke = svgEl('linearGradient', { id:'rhythmLaneSvgDivider', gradientUnits:'userSpaceOnUse', x1:'0', y1:'0', x2:'0', y2:'1000' });
    dividerStroke.append(
      svgEl('stop', { offset:'0%', 'stop-color':'#e2e8f0', 'stop-opacity':'.06' }),
      svgEl('stop', { offset:'55%', 'stop-color':'#e2e8f0', 'stop-opacity':'.18' }),
      svgEl('stop', { offset:'80%', 'stop-color':'#f1f5f9', 'stop-opacity':'.42' }),
      svgEl('stop', { offset:'100%', 'stop-color':'#e2e8f0', 'stop-opacity':'.3' })
    );
    defs.append(laneFill, pressedFill, dividerStroke);
    svg.appendChild(defs);

    svg.appendChild(svgEl('polygon', {
      points:spanPoints(0, RHYTHM_LANE_COUNT,end),
      fill:'#000000', 'fill-opacity':'.5'
    }));

    for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) {
      svg.appendChild(svgEl('polygon', { points:lanePoints(lane,end), fill:'url(#rhythmLaneSvgFill)', 'fill-opacity':'.8' }));
      const press = svgEl('polygon', { points:lanePoints(lane,end), fill:'url(#rhythmLaneSvgPressed)', opacity:'0' });
      press.dataset.rhythmSvgPress = String(lane);
      press.style.transition = 'opacity 55ms linear';
      svg.appendChild(press);
    }

    // 横の格子線(高さ25/50/75%)は2026-09-26に外した。道を奥が暗く手前ほど明るい濃い青にし、
    // 内側のレーン境界も控えめにして、ノーツが道から浮き上がって見えるようにした
    // (ユーザー指示「見た目も含めてこんぐらいに仕上げたい」。外周の2本だけは強めに残す)。
    for (let boundary = 0; boundary <= RHYTHM_LANE_COUNT; boundary++) {
      const outer = boundary === 0 || boundary === RHYTHM_LANE_COUNT;
      // 外のふちは、白い線の下に水色の太い線を薄く敷いてにじませる(ぼかしは使わない。SVG は一度描けば動かない)
      if (outer) svg.appendChild(svgEl('polyline', { points:edgePoints(boundary,end).join(' '), fill:'none', stroke:'#a5f3fc', 'stroke-opacity':'.28', 'stroke-width':'9' }));
      svg.appendChild(svgEl('polyline', {
        points:edgePoints(boundary,end).join(' '), fill:'none',
        stroke:outer ? '#ffffff' : 'url(#rhythmLaneSvgDivider)',
        'stroke-opacity':'1',
        'stroke-width':outer ? '3.2' : '1.4',
        // 内側の区切り線の印(設定 fx「レーンの区切り線の濃さ」で太さ・濃さを変える・2026-11-01)
        ...(outer ? {} : { 'data-lane-divider':'' })
      }));
    }

    // 仕切りの間の線(濃さ 1〜5%・前は [data-rhythm-sublane-lines] の6本)も、月蝕ではこの絵へ一緒に描く。
    // 別の箱のままだと、動く道の上に画面いっぱいの面がもう1枚要る(iPhone で約10MB)。道と一緒に動くので、道からずれることも無い(2026-12-24 r1223-166)
    if (box !== svg) {
      const half = svgEl('linearGradient', { id:'rhythmLaneSvgHalf', gradientUnits:'userSpaceOnUse', x1:'0', y1:'0', x2:'0', y2:'1000' });
      half.append(
        svgEl('stop', { offset:'0%', 'stop-color':'#d8b4fe', 'stop-opacity':'.0144' }),
        svgEl('stop', { offset:'70%', 'stop-color':'#67e8f9', 'stop-opacity':'.024' }),
        svgEl('stop', { offset:'100%', 'stop-color':'#ecfeff', 'stop-opacity':'.0456' })
      );
      defs.append(half);
      for (let lane = 0; lane < RHYTHM_LANE_COUNT; lane++) svg.appendChild(svgEl('polyline', { points:edgePoints(lane + .5,end).join(' '), fill:'none',
        stroke:'url(#rhythmLaneSvgHalf)', 'stroke-width':'1', 'vector-effect':'non-scaling-stroke', 'data-lane-half':'' }));
    }

    // 開始演出の光る線。手前(下)から奥(上)へ走らせるので、点の並びを下からにする。
    // pathLength=1 にしておくと、線の長さに関係なく dasharray/dashoffset を 0〜1 で書ける
    const intro = svgEl('g', { 'aria-hidden':'true' });
    intro.dataset.rhythmLaneIntro = '';
    for (let boundary = 0; boundary <= RHYTHM_LANE_COUNT; boundary++) {
      const line = svgEl('polyline', { points:edgePoints(boundary).reverse().join(' '), pathLength:'1' });
      line.style.animationDelay = `${Math.abs(boundary - RHYTHM_LANE_COUNT / 2) * 60}ms`;
      intro.appendChild(line);
    }
    // 線ごとに animationend が来るので、全部そろったら要素ごと外す(forwards で止まった線を残さない)
    let introEnded = 0;
    intro.addEventListener('animationend', () => { if (++introEnded >= RHYTHM_LANE_COUNT + 1) intro.remove(); });
    svg.appendChild(intro);

    // 手元のレーン番号(1〜5)はここで描いていた。2026-09-05にユーザー指示で消した。
    // プレイ中は判定ラインとノーツだけを見るので、番号は目の邪魔になるだけだった。
    // (以前プレイ画面側の数字を消したときに、こちらのSVGが残っていて実機に出ていた)

    clearNight();
    host.insertBefore(box, host.firstChild);
    mountNight(area,svg,box);
    currentArea = area;
    currentSvg = box;
    document.documentElement.dataset.rhythmPlayActive='true';
    syncPressed(area);
    if (!observedAreas.has(area)) {
      observedAreas.add(area);
      new MutationObserver(sync => {
        if(sync.some(m=>m.target===area&&m.attributeName==='data-eclipse-view')&&area.isConnected)mount(area);
        else if(sync.some(m=>m.attributeName==='data-pressed'))syncPressed(area);
      }).observe(area, { attributes:true, subtree:true, attributeFilter:['data-pressed','data-eclipse-view'] });
    }
  };
  const scan = () => {
    installStyle();
    if (currentArea && currentArea.isConnected && currentSvg && currentSvg.isConnected) return;
    clearNight();
    currentArea = document.querySelector('[data-rhythm-play-area]');
    currentSvg = currentArea ? laneSvgIn(currentArea) : null;
    // 同じ値なら書かない(書くたびに属性の変化として、ほかの見張りやスタイルの計算を起こすため)
    const active = currentArea ? 'true' : 'false';
    if (document.documentElement.dataset.rhythmPlayActive !== active) document.documentElement.dataset.rhythmPlayActive = active;
    if (currentArea) mount(currentArea);
  };
  // 演奏画面が道の幅の倍率を変えたときに呼ぶ(横向きの道の幅)。いまのレーンを外して作り直す
  window.rhythmLaneSvgRefresh = () => {
    if (currentSvg && currentSvg.isConnected && currentArea && sameRoad(currentArea,currentSvg)) return false;
    if (currentSvg) currentSvg.remove();
    currentSvg = null; currentArea = null;
    scan();
    return true;
  };
  const start = () => {
    scan();
    // 演奏の場所は部品ごと足されるので、足された部品の中にあるときだけ画面全体を探す。
    // いまの場所やレーンが外れたときは、これまでどおりすぐ探し直す
    // (2026-11-11 カルク: 演奏画面の外では変化のたびに画面全体を探し直し、バトル中は20秒で約200回動いていた)
    const hasArea = (n) => n.nodeType === 1 && (n.hasAttribute('data-rhythm-play-area') || !!n.querySelector('[data-rhythm-play-area]'));
    new MutationObserver((list) => {
      // プレイ中のノーツ増減では全画面querySelectorを繰り返さない。
      if (currentArea && currentArea.isConnected && currentSvg && currentSvg.isConnected) return;
      if (!currentArea && !list.some(m => Array.prototype.some.call(m.addedNodes, hasArea))) return;
      scan();
    }).observe(document.body, { childList:true, subtree:true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once:true });
  else start();
})();

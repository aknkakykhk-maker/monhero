function backdrop(skin,w,h) {
  // Two deterministic, self-contained paintings. No external resources or filters.
  const night=skin==='A', landscape=w>h
  const u=landscape?h/390:Math.min(w/390,h/735)
  const x0=w-(landscape?(night?95:112):61)*u, y0=(landscape?(night?.459:.36):.289)*h
  const horizon=h*(landscape?.645:.532)
  let seed=53817
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const f=v=>Math.round(v*100)/100
  let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>`
  const gradient=(name,colors,radial=false,dir='x1="0" x2="0" y1="0" y2="1"')=>{
    const type=radial?'radialGradient':'linearGradient'
    svg+=`<${type} id="bk${skin}${name}" ${radial?'':dir}>`
    for(const [pos,col,op=1] of colors) svg+=`<stop offset="${pos}%" stop-color="${col}" stop-opacity="${op}"/>`
    svg+=`</${type}>`
  }
  const ref=id=>`url(#bk${skin}${id})`
  const path=(d,color,line='none',sw=1,op=1,attrs='')=>{
    svg+=`<path d="${d}" fill="${color}" stroke="${line}" stroke-width="${sw}" opacity="${op}" ${attrs}/>`
  }
  const line=(d,c,t=1,a=1,attrs='')=>path(d,'none',c,t,a,attrs)
  const orb=(x,y,r,c,op=1)=>{svg+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" opacity="${op}"/>`}
  const group=(x=0,y=0,s=1,angle=0,op=1)=>{svg+=`<g transform="translate(${f(x)} ${f(y)}) rotate(${f(angle)}) scale(${f(s)})" opacity="${op}">`}
  const end=()=>{svg+='</g>'}
  gradient('sky',night?
    [[0,'#030617'],[18,'#0a143d'],[27,'#103668'],[39,'#127497'],[46,'#6ad0d1'],[53,'#f2cfbb'],[63,'#304473'],[100,'#050b23']]:
    [[0,'#15081f'],[17,'#451833'],[29,'#ad3345'],[38,'#ea6245'],[46,'#ffa558'],[54,'#ffde97'],[66,'#903d61'],[100,'#160a20']])
  gradient('shade',[[0,'#08051a',.95],[56,'#08051a',.52],[100,'#0d0921',0]])
  gradient('ground',[[0,'#070822',0],[100,'#030416',.92]])
  gradient('mist',[[0,'#fff9db',.62],[100,'#fff9db',0]],true)
  gradient('bloom',night?[[0,'#fff9d8'],[14,'#4bfeff',.75],[50,'#25dae8',.19],[100,'#23ceee',0]]:
    [[0,'#fff9db'],[37,'#ffd676',.7],[75,'#ff7738',.36],[100,'#ff4127',0]],true)
  gradient('metal',[[0,'#ffeb97'],[28,'#bd8738'],[47,'#fff2a9'],[65,'#f5a94d'],[100,'#fff8d7']],false,'x1="0" y1="0" x2=".6" y2="1"')
  gradient('sun',[[0,'#fffde4'],[52,'#ffec9a'],[100,'#ffab55']])
  gradient('orb',[[0,'#293682'],[45,'#0c355e'],[80,'#109097'],[100,'#98fce7']])
  gradient('flame',[[0,'#fff'],[20,'#cafffc',.85],[100,'#3ebaff',0]],false,'x1="0" y1="0" x2="1" y2="0"')
  gradient('silk',[[0,'#88edff',0],[54,'#50f7cc',.09],[100,'#62f6df',.5]])
  gradient('petal',[[0,'#fff4df'],[75,'#ffb2ab'],[100,'#e14b69']])
  svg+='</defs>'
  const rect=(y,ht,c)=>{svg+=`<rect width="${w}" y="${y}" height="${ht}" fill="${c}"/>`}
  rect(0,h,ref('sky'))
  if(landscape) rect(h*.11,h,'#10092b33')
  const sparkle=(x,y,r,c,op=1)=>{
    group(x,y,r,0,op)
    path('M0-1.6 Q.08-.12 .96 0 Q.08.12 0 1.6 Q-.08.12-.96 0 Q-.08-.12 0-1.6Z',c)
    end()
  }
  if(night){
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
  }else{
    group(x0,y0+u*28,u)
    orb(0,0,142,ref('bloom'),.9)
    orb(0,0,45,ref('sun'))
    for(const r of [50,56,85])svg+=`<circle r="${r}" fill="none" stroke="#ffdf80" stroke-width=".65" opacity=".59"/>`
    path('M-100 16l60 -2 45 2-64 1z M-27 22l102-3v5z M-61 36l63 -4 13 3 72 -1v4h-148z','#f37936','none',0,.51)
    end()
  }
  // Cloud streaks in front of the sun, below the astrolabe.
  for(let i=0;i<27;i++){
    const x=rand()*w,y=h*(rand()*.18+(night?.372:.303))
    group(x,y,u*(.25+rand()*.85),night?-6:0,(night&&landscape?.035:.2)+rand()*(night&&landscape?.085:.38))
    if(night){
      path('M-90 5Q-76 3-51 1 Q-34-3-31-1Q-28-6-23-4 Q-15-11-4-10 Q4-16 15-12 Q27-12 32-5 L75-4 L40-2 Q26 1-32 3Z','#d3ffff')
    }else{
      path('M-71 0H-28a2 2 0 0 0 0-4h-11a2 2 0 0 1 0-4H19a2 2 0 0 1 0 4H2a1 1 0 0 0 0 2H33a1 1 0 0 1 0 2h45l-50 1z','#ffdf82')
    }
    end()
  }
  const mountains=night?['#557aa4','#364e85','#203664','#0e2242','#07142d']:['#d4604b','#ad3946','#732641','#421636','#210c23']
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
      line(d,night?'#d7e7ff':'#ffd972',.85*u,.44)
      for(let i=3;i<peaks.length-2;i+=7){
        let [x,y]=peaks[i]
        group(x,y,s/72,0,.64)
        path('M0 0l-3 17 6-5 -2 20 5-7 11 22 -2-19 15 10-9-15L9 11 6 15Z',night?'#93c7e0':'#fc8b57','none',0,.58)
        path('M0 0l-14 13 6-3-5 13L2 7l5 3Z',night?'#d4f1ff':'#ffbd80','none',0,.85)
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
      group(x,a,u*(.3+.8*rand()),night?-1:0,.14+rand()*.24)
      svg+=`<ellipse rx="78" ry="9" fill="${ref('mist')}"/>`
      if(night)path('M-56 0L-15-1Q-10-4-3-3Q10-8 17-4 Q32-3 37-1L75-2L-7 2Z','#9ef7ff')
      else path('M-80 0h55q-4-4 8-4H56a1 1 0 0 1 0 2H35a1 1 0 0 0 0 2H97Q33 3-80 0Z','#ffb568')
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
  function pagoda(x,y,s,ink) {
    group(x,y,s)
    const rim='#ea9750'
    path('M-4 3L-2-134H2L4 3Z',ink)
    path('M0-181L1.5-159H-1.5Z M0-172L2-168 0-165-2-168Z M-1-159V-134H1V-159Z',ink)
    for(let i=0;i<9;i++)line(`M-${f(1.8+i*.3)} -${157-i*2}h${f(3.6+i*.6)}`,ink,1.35)
    for(let floor=4;floor>=0;floor--){
      group(0,-floor*26,1-.092*floor)
      path('M-42 2 H42L33-3 29-26 H-29 L-33-3Z',ink)
      path('M-27-23H27V-4H-27Z','#912c2e')
      for(let k=-3;k<=3;k++){
        if(k===0||k%2===0)continue
        path(`M${7*k-2} -18h4v12h-4z`,ref('sun'))
        line(`M${7*k} -18v13 M${7*k-2} -11h4`,ink,.8)
      }
      line('M-35-5H35 M-35-1H35',rim,1,.65)
      path('M-51-35 Q-34-27-6-46L0-54 7-46Q30-27 51-35L47-29 34-25 29-17H-29L-34-25-47-29Z',ink)
      path('M-50-34Q-31-28 0-52 Q29-28 50-34 Q29-28 0-35 Q-34-28-50-34','#672237')
      line('M-51-35Q-33-27-6-46L0-54 7-46Q30-27 51-35 M-48-30 Q0-23 48-30',rim,1.35)
      line('M-50-38Q-50-34-46-34 M50-38Q50-34 46-34',ink,1.8)
      for(let k=-6;k<=6;k++)line(`M${k*5} -26v5`,rim,.9,.45)
      end()
    }
    end()
  }
  if(!night){
    // Temple on the west cliff and a much smaller silhouette across the valley.
    const towerX=(landscape?49:42)*u,ground=h*(landscape?.63:.534)
    const size=landscape?u*.666:Math.min(u*.95,h/764)
    pagoda(towerX,ground,size,'#260e27')
    group(towerX,ground,size)
    path('M-59-13H-27L-7-1H39L53 16L67 24L58 35L72 70V106H-84V-38Z','#361130')
    path('M-61-14L-26-12L-12 0H38L52 16L63 23L49 20L27 8H-18Z','#6f2240')
    for(let i=0;i<4;i++){
      group(-27+16*i,12+i*2,1,-7)
      path('M0-6l5 19 4 1 2 37L-6 26Z','#6f2240','none',0,.55)
      end()
    }
    end()
    // White castle keep and two small watchtowers on a distant stone rampart.
    group(w-u*(landscape?55:29),horizon+18*u,u*(landscape?.96:.85),0,.95)
    path('M-44 1L45-5V47H-57Z','#932c42')
    path('M-37 2L-30-13 H27L35 4Z','#b04748')
    for(const [a,b,t] of [[-28,1,.48],[23,1,.63],[0,-10,1]]){
      group(a,b,t)
      for(let i=2;i>=0;i--){
        group(0,-i*14,1-i*.17)
        path('M-23 1H23L21-16H-21Z','#ffa15f')
        path('M8 1H22V-13H8Z','#c1504a')
        for(let j=-3;j<=3;j++)line('M'+(j*5)+' -9v5','#7a273d',2.4)
        path('M-29-17Q-23-14-12-23H12Q23-14 29-17L24-12 H-24Z','#76203a')
        line('M-27-13H27','#fdbc68',1)
        path('M-19-13L-7-21 6-13 H0 L-7-17-13-13Z','#ffd280')
        if(i===2){
          path('M-15-23L-9-30H9L15-23Z M-9-30L-14-35V-29L-8-26ZM9-30L14-35V-29L8-26Z','#8a2037')
          line('M-10-30H10','#ffce71',1.4)
        }
        end()
      }
      end()
    }
    end()
  }else{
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
      if(night)evergreen((dir===1?0:w)+dir*x,y,(.35+rand())*u,mountains[3])
    }
  }
  ridge(horizon+188*u,122*u,mountains[4],13,4)
  if(night){
    for(const dir of [1,-1])for(let i=0;i<18;i++){
      const x=rand()*104*u,y=h*.84+f(rand()*20)*u+x*1.2
      evergreen((dir===1?0:w)+dir*x,y,(.55+rand()*1.4)*u,'#060c21')
    }
    for(let i=0;i<68;i++){
      const x=(i%2?w:0)+(i%2?-1:1)*u*rand()*119,y=h*(.51+rand()*.41)
      orb(x,y,u*(rand()*2+2),ref('bloom'),.8);orb(x,y,u*.83,'#fcfabb')
    }
  }
  if(!night){
    function flower(x,y,s){
      group(x,y,s,rand()*360)
      path('M0-5C-10-14-1-18 0-13Q9-17 6-9L3-3Q7-10 15-7L12-5Q20 0 6 2L3 2Q13 4 10 11L8 10Q6 18 0 4Q-3 16-9 12L-8 10Q-17 8-5 2Q-19 1-14-5L-12-4Q-12-13-2-5L0 0Z',ref('petal'))
      path('M0-8L2-3 9-2 3 1 5 7 0 4-5 7-3 2-7-4-1-2Z','#ed4461')
      orb(0,0,2.4,'#ffdb90')
      end()
    }
    function sakura(x,y,s,angle){
      group(x,y,s,angle)
      path('M14-3L-18 21-37 24-56 52-85 61-109 88-103 74-130 72-111 69-83 53-59 45-50 26-74 16-102 24-73 11-37 13-13-16Z','#2a0d28')
      line('M-14 14L-39 20-58 48-80 56 M-44 20L-77 13-92 19','#6e2441',2)
      path('M-46 30L-70 29-90 42-69 25-45 26ZM-21 11L-21 44-29 65-26 43-29 12ZM-81 57L-89 76-72 97-86 74-80 68-45 57-76 65Z','#2a0d28')
      for(const [a,b] of [[-106,26],[-74,15],[-80,38],[-25,55],[-55,49],[-72,86],[-119,74],[-31,14],[-3,42],[-101,68]]){
        for(let i=0;i<7;i++){
          const cx=a+rand()*27-14,cy=b+rand()*17-9
          group(cx,cy,.45+rand()*.75,rand()*360)
          path('M-15 0Q-10-5-4-4L0-9Q9-8 5-4L15-3 9 5-4 3-9 7Z',['#762743','#a12a45','#e85865','#c33a56'][i%4])
          end()
        }
        for(let j=0;j<3;j++)flower(a+rand()*25-12,b+rand()*15-7,.26+rand()*.27)
      }
      end()
    }
    sakura(w,h*.152,u*(landscape?.86:1),landscape?8:1)
    if(landscape)sakura(0,h*.246,u*.62,-153)
    else sakura(-10,h*.282,u*.48,185)
    sakura(w+u*4,h*(landscape?.718:.624),u*1.13,-26)
    for(let i=0;i<64;i++){
      const x=(i%2?w:0)+(i%2?-1:1)*u*rand()*160, y=h*(.19+rand()*.67)
      group(x,y,u*(rand()*.53+.21),rand()*180,f(rand()*.55+.44))
      path('M-11-1C-5-5 1-7 9-4L7-2 12 0 Q6 7-11-1Z',ref('petal'))
      end()
    }
  }
  if(!night){
    for(const [a,b,r] of [[0,0,1.2],[20,-6,.9],[-11,8,.89],[7,12,.75],[-24,14,.52],[23,4,.51]]){
      group(w-(landscape?124:51)*u+a*u,h*(landscape?.436:.43)+b*u,r*u,-10)
      path('M-8-4 Q-2-3 0 0 Q4-4 8-3 Q3-2 0 2 Q-2-1-8-4','#632241')
      end()
    }
  }
  rect(0,landscape?120:154,ref('shade'))
  rect(h*.68,h*.32,ref('ground'))
  // Strip redundant attributes to keep the embedded SVG short.
  return svg.replaceAll(' stroke="none" stroke-width="0"','')
    .replaceAll(' stroke="none" stroke-width="1"','')
    .replaceAll(' opacity="1"','').replaceAll(' rotate(0)','').replaceAll(' scale(1)','')+'</svg>'
}

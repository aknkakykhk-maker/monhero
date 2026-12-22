// canvas 版のノーツ描画(RHYTHM_CANVAS_RENDERER)を実ブラウザで動かし、
//   ・粒の中心に画素が置かれ、何も無いところは透明のままか
//   ・種類ごとの色(TAP=桃・FLICK=緑・HOLD=水色・SLIDE=紫・モンスター=金)が出ているか
//   ・120フレーム描き続けたときの、1フレームあたりの JS 時間とレイアウト/塗り直しの回数
// を確かめる(2026-09-07・canvas 化)。Playwright が無い環境では SKIP。
//   node tools/mode/rhythm-canvas-render-check.js            # 検査
//   node tools/mode/rhythm-canvas-render-check.js --shot <path.png>   # 描いた絵も保存する
const fs=require('fs'),path=require('path'),http=require('http'),os=require('os');
const ROOT=path.resolve(__dirname,'../..'),PORT=8983;
const shotPath=(()=>{const i=process.argv.indexOf('--shot');return i>=0?process.argv[i+1]:null;})();
let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'✓':'✗'} ${name}${detail?` — ${detail}`:''}`);if(!ok)failed++;};
const PAGE=`<!doctype html><html><head><meta charset="utf-8"><style>
html,body{margin:0;background:#000}
#area{position:relative;width:390px;height:700px;overflow:hidden;background:#0b1224}
</style></head><body>
<div id="area" data-rhythm-play-area><i data-rhythm-judgment-line style="position:absolute;bottom:12%;left:0;right:0;height:3px;background:#fff"></i>
<canvas id="c" data-rhythm-note-canvas></canvas></div>
<script src="/monster-hero/data/rhythm-mode.js"><\/script>
</body></html>`;
const NOTES=[
  {type:'TAP',subLane:4,subLaneWidth:2,progress:.6},
  {type:'FLICK',subLane:8,subLaneWidth:2,progress:.7},
  {type:'HOLD',subLane:0,subLaneWidth:2,holdMs:700,progress:.8},
  {type:'SLIDE',lane:1,endLane:3,subLaneWidth:2,holdMs:900,progress:.9},
  {type:'TAP',subLane:6,subLaneWidth:2,progress:.5,monster:true},
  {type:'TAP',subLane:2,subLaneWidth:6,progress:.95},
  {type:'HOLD',subLane:6,subLaneWidth:4,holdMs:500,progress:1.0,endFlick:true},
  // 取り損ねた HOLD は消さず、終端まで薄い灰色で流す(実機「途中で判定ミスるとノーツ自体が消える」の再発防止)
  {type:'HOLD',subLane:8,subLaneWidth:2,holdMs:900,progress:.75,failed:true},
  // 指で触って取り損ねた FLICK。判定のために type が 'HOLD'・終端が60秒先に化けている。
  // 粒は判定ラインの下(画面外)にあり、レーンには何も残ってはいけない(2026-09-08・実機「レーンに白いあとが出続けた」)
  {type:'FLICK',subLane:6,subLaneWidth:2,holdMs:60000,progress:1.35,touched:true,failed:true},
];
(async()=>{
  let playwright;
  try{playwright=require(path.join(ROOT,'tools/node_modules/playwright'));}
  catch{try{playwright=require('playwright');}catch{console.log('SKIP: playwright が入っていないので実測できません');process.exit(0);}}
  const server=http.createServer((req,res)=>{
    const rel=decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/,''),file=path.join(ROOT,rel);
    if(!file.startsWith(ROOT)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404);res.end('not found');return;}
    res.writeHead(200,{'Content-Type':'text/javascript'});fs.createReadStream(file).pipe(res);
  });
  await new Promise(r=>server.listen(PORT,r));
  let browser;
  try{
    browser=await playwright.chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
    const page=await browser.newPage({viewport:{width:390,height:700},deviceScaleFactor:2});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.route('**/probe.html',route=>route.fulfill({status:200,contentType:'text/html; charset=utf-8',body:PAGE}));
    await page.goto(`http://localhost:${PORT}/probe.html`,{waitUntil:'networkidle'});
    check('rhythm-mode.js を読み込んでもエラーにならない',errors.length===0,errors[0]||'');
    const ready=await page.evaluate(()=>typeof RHYTHM_CANVAS_RENDERER==='object'&&typeof rhythmNoteCanvasGeometry==='function');
    check('canvas の描画部品がブラウザ側で使える',ready);
    if(!ready)throw new Error('部品が無い');
    const result=await page.evaluate(({notes,travelMs})=>{
      const area=document.querySelector('[data-rhythm-play-area]'),canvas=document.getElementById('c');
      const areaRect=area.getBoundingClientRect(),line=area.querySelector('[data-rhythm-judgment-line]'),lineRect=line.getBoundingClientRect();
      const noteHeight=20,spawnY=-noteHeight,judgmentY=lineRect.top-areaRect.top+lineRect.height/2-noteHeight/2,travelPx=judgmentY-spawnY;
      const yFor=p=>spawnY+rhythmProjectTravelProgress(p)*travelPx;
      const build=(source,index)=>{
        const note={type:source.type,timeMs:10000,lane:source.lane??Math.floor((source.subLane??0)/2),index};
        if(source.subLane!=null)note.subLane=source.subLane;
        if(source.subLaneWidth!=null)note.subLaneWidth=source.subLaneWidth;
        if(source.endFlick)note.endFlick=true;
        if(source.holdMs){note.endTimeMs=note.timeMs+source.holdMs;if(source.type==='SLIDE'){note.endLane=source.endLane??note.lane;note.slidePoints=[{timeMs:note.timeMs,lane:note.lane},{timeMs:note.endTimeMs,lane:note.endLane}];}}
        if(source.touched){note._rhythmOriginalType=note.type;note._rhythmGestureType=note.type;note.type='HOLD';}
        return note;
      };
      const built=notes.map(build);
      RHYTHM_CANVAS_RENDERER.attach(canvas);
      const frame=(step,collect)=>{
        const ok=RHYTHM_CANVAS_RENDERER.begin({width:areaRect.width,height:areaRect.height},{nowMs:step*16.7,effect:'FULL',lightweight:false,sizeScale:1});
        const heads=[];
        built.forEach((note,i)=>{
          const source=notes[i],progress=collect?source.progress:((step*0.006)+source.progress)%1.1-.05;
          const yPx=Math.round(yFor(progress)),releaseYpx=Math.round(yFor(progress-(source.holdMs||0)/travelMs)),bodyPx=Math.max(0,yPx-releaseYpx);
          // 帯を持つかは元の種類で決める(実機の tick と同じ)。触った FLICK だけは、直す前の tick と同じく
          // 60秒先の終端と長い帯の高さを渡し、それでも帯が出ないことを確かめる
          const visualTime=note.timeMs-(1-progress)*travelMs,hasBody=source.touched?true:rhythmNoteHasBody(note);
          const geo=rhythmNoteCanvasGeometry(note,yPx,note.lane,areaRect,noteHeight,hasBody?releaseYpx:null,{chartNowMs:visualTime,visualTime,travelMs,spawnY,travelPx},hasBody?bodyPx:0);
          const depthScale=Math.round((0.56+geo.scale*.44)*100)/100,brightness=Math.round((0.72+geo.scale*.28)*100)/100;
          RHYTHM_CANVAS_RENDERER.drawNote(note,geo,{failed:!!source.failed,monster:!!source.monster,wide:note.subLaneWidth>=5,pressed:false,alpha:source.failed?.34:1,pop:null,depthScale,brightness});
          heads.push({type:source.touched?'FLICK_TOUCHED':source.failed?'FAILED':source.monster?'MONSTER':note.type,cx:geo.head.cx,cy:geo.head.cy,band:geo.band&&geo.band.length?{x:(geo.band[3].left+geo.band[3].right)/2,y:geo.band[3].y}:null});
        });
        RHYTHM_CANVAS_RENDERER.end();
        return {ok,heads};
      };
      const first=frame(0,true);
      const g=canvas.getContext('2d'),dpr=canvas.width/areaRect.width;
      const pixel=(x,y)=>{const d=g.getImageData(Math.round(x*dpr),Math.round(y*dpr),1,1).data;return {r:d[0],g:d[1],b:d[2],a:d[3]};};
      const samples=first.heads.map(h=>({type:h.type,...pixel(h.cx,h.cy),band:h.band?pixel(h.band.x,h.band.y):null}));
      const empty=pixel(areaRect.width*.5,areaRect.height*.1);
      // 触って取り損ねた FLICK のレーン(サブレーン6〜7)の、画面の高さ 40% の位置
      const touchedSpan=rhythmProjectSubLaneRange(6,2,.4),touchedLane=pixel(areaRect.width*touchedSpan.center,areaRect.height*.4);
      // 120フレーム描き続けたときの JS 時間
      const times=[];
      for(let step=1;step<=120;step++){const t0=performance.now();frame(step,false);times.push(performance.now()-t0);}
      times.sort((a,b)=>a-b);
      return {ok:first.ok,drawn:RHYTHM_CANVAS_RENDERER.drawn,samples,empty,touchedLane,jsMedianMs:times[60],jsP95Ms:times[113],canvas:{w:canvas.width,h:canvas.height}};
    },{notes:NOTES,travelMs:2150});
    check('フレームの準備(begin)が通り、全ノーツを描いた',result.ok===true&&result.drawn===NOTES.length,`${result.drawn}/${NOTES.length}`);
    check('canvas の画素数がプレイエリア × 画素密度になっている',result.canvas.w===780&&result.canvas.h===1400,`${result.canvas.w}x${result.canvas.h}`);
    check('粒の中心に画素が置かれている(全ノーツ)',result.samples.filter(s=>s.type!=='FAILED'&&s.type!=='FLICK_TOUCHED').every(s=>s.a>200),result.samples.map(s=>`${s.type}:a${s.a}`).join(' '));
    const failedSample=result.samples.find(s=>s.type==='FAILED');
    check('取り損ねた HOLD は消えず、薄く(不透明度 .34 前後)灰色で描かれる',failedSample&&failedSample.a>40&&failedSample.a<170&&failedSample.band&&failedSample.band.a>40&&Math.abs(failedSample.r-failedSample.b)<70&&failedSample.g<160,failedSample?`粒 a${failedSample.a} rgb(${failedSample.r},${failedSample.g},${failedSample.b}) / 帯 a${failedSample.band?failedSample.band.a:'-'}`:'無し');
    check('何も無いところは透明のまま',result.empty.a===0,`a=${result.empty.a}`);
    check('触って取り損ねた FLICK のレーンに帯が残らない(終端60秒先の HOLD として描かない)',result.touchedLane.a===0,`a=${result.touchedLane.a}`);
    const by=type=>result.samples.find(s=>s.type===type);
    // 2026-09-26 にノーツの色を作り替えた(案B: TAP=水色・HOLD=緑・SLIDE=紫・FLICK=ピンク・横フリック左=オレンジ/右=黄緑)
    check('TAP は水色(青 > 赤)',by('TAP').b>by('TAP').r,`rgb(${by('TAP').r},${by('TAP').g},${by('TAP').b})`);
    check('FLICK はピンク(赤 > 緑)',by('FLICK').r>by('FLICK').g,`rgb(${by('FLICK').r},${by('FLICK').g},${by('FLICK').b})`);
    check('HOLD は緑(緑 > 赤)',by('HOLD').g>by('HOLD').r,`rgb(${by('HOLD').r},${by('HOLD').g},${by('HOLD').b})`);
    check('SLIDE は紫(青 > 緑)',by('SLIDE').b>by('SLIDE').g,`rgb(${by('SLIDE').r},${by('SLIDE').g},${by('SLIDE').b})`);
    check('モンスターノーツは金(赤 > 青)',by('MONSTER').r>by('MONSTER').b,`rgb(${by('MONSTER').r},${by('MONSTER').g},${by('MONSTER').b})`);
    console.log(`  1フレームの JS 時間(${NOTES.length}ノーツ・Chromium): 中央値 ${result.jsMedianMs.toFixed(2)}ms / 上位5% ${result.jsP95Ms.toFixed(2)}ms`);
    check('1フレームの JS 時間が 4ms 未満(中央値)',result.jsMedianMs<4,`${result.jsMedianMs.toFixed(2)}ms`);
    // 1レーンに空中と地上が同時に来ても、床にもう1個あるような絵を作らない。
    // 影の位置を消すことで地上まで欠けた場合も拾えるよう、半透明の縁を含め1画素ずつ比較する。
    const layers=await page.evaluate(()=>{
      const canvas=document.createElement('canvas'),rect={width:720,height:400};
      const note={type:'TAP',timeMs:1000,lane:2},air={...note,skyHeight:1};
      const slide={...note,type:'SLIDE',endLane:4,endTimeMs:1450,hand:'L',
        slidePoints:[{timeMs:1000,lane:2,sky:1},{timeMs:1450,lane:4,sky:1}]};
      const travel={chartNowMs:1000,visualTime:1000,travelMs:800,spawnY:-20,travelPx:330};
      const previous=RHYTHM_SKY_LIFT.ratio;
      RHYTHM_SKY_LIFT.ratio=.39;
      const run=(eclipse,light)=>{
        const r=rhythmBuildCanvasRenderer();
        r.attach(canvas,{eclipse});
        const g=canvas.getContext('2d');
        const draw=(ground,n,hasSky,failed=false)=>{
          r.begin(rect,{nowMs:1000,dpr:1,hasSky,lightweight:light,effect:light?'MINIMAL':'FULL'});
          for(const k of [ground&&note,n]){
            if(!k)continue;
            // 月蝕を付け忘れた呼び出しで影の座標が来ても床には描かない。
            const geo=rhythmNoteCanvasGeometry(k,310,k.lane,rect,20,null,travel);
            r.drawNote(k,geo,{failed:failed&&k===n});
          }
          r.end();
          return g.getImageData(0,0,720,400).data;
        };
        const cut=720*260*4;
        const ground=draw(true,null,false);
        const upper=p=>p.subarray(0,cut).some((v,i)=>i%4===3&&v);
        const lower=p=>p.subarray(cut).some((v,i)=>i%4===3&&v);
        const floorSame=p=>p.subarray(cut).every((v,i)=>v===ground[i+cut]);
        const shots=[air,{...air,type:'FLICK'},slide];
        const empty=shots.every(n=>{const p=draw(false,n,true);return upper(p)&&!lower(p);});
        const behind=shots.every(n=>{const p=draw(true,n,true);return upper(p)&&floorSame(p);});
        const missed=floorSame(draw(true,air,true,true))&&floorSame(draw(true,slide,true,true));
        const restore=[false,undefined,true].every(flag=>floorSame(draw(true,air,flag)));
        const base=draw(true,null,true);
        const same=base.every((v,i)=>v===ground[i]);
        const classicShadow=lower(draw(false,air,true))&&lower(draw(false,slide,true));
        // 地上の板が空中の判定線を横切る瞬間。社長の決め(2026-11-24 r1119-165 案J・2026-12-22「先に公開する」)のとおり、地上の板は線の下を通る。
        // 線の芯は、板の上でも線の色のまま。線の上下には板の色が残る(板ごと消えて見えない)。板の無い所には何も足さない。
        // (12/22 の朝までは、線を薄くして板の色を半分残す条件だった。それだと板が「線の上」に見える)
        const front={rim:[[0,'#68eeff',1],[1,'#70dcff',.46]],edge:[[0,'#79faff',.52],[1,'#86e8ff',.5]],lines:[[9,'#03112c'],[5,'#00bfdf'],[2,'#efffff']],
          mark:{x:.55,y:1.5,fill:'#91ffff',edge:'#021736',px:1.4},chevron:{x:.72,top:1.26,tip:1.93,color:'#bffbff',px:1.35}};
        r.begin(rect,{nowMs:1000,dpr:1,hasSky:true,lightweight:light,effect:light?'MINIMAL':'FULL'});
        const cross=rhythmNoteCanvasGeometry(note,154,note.lane,rect,20,null,travel);
        r.drawNote(note,cross,{});
        const sample=y=>g.getImageData(0,y,720,1).data;
        const rows=[158,163,164,169],raw=rows.map(sample);
        r.drawSkyCover({key:'check',line:{x0:5,x1:95,y:41},front,rim:0,depth:0,marks:[],dividers:[],edges:[]});
        const covered=rows.map(sample);
        r.end();
        let onLine=0,onPlate=0,lineKept=true,plateKept=true,nothingAdded=true;
        rows.forEach((y,k)=>{for(let i=0;i<raw[k].length;i+=4){
          const a=raw[k],b=covered[k];
          if(!a[i+3]){if(b[i+3])nothingAdded=false;continue;}
          if(a[i+3]<250)continue;
          if(y===163||y===164){onLine++;if(Math.abs(b[i]-239)+Math.abs(b[i+1]-255)+Math.abs(b[i+2]-255)>60)lineKept=false;}
          else{onPlate++;if(b[i+3]<248||Math.abs(b[i]-a[i])+Math.abs(b[i+1]-a[i+1])+Math.abs(b[i+2]-a[i+2])>60)plateKept=false;}
        }});
        const crossing=onLine>20&&onPlate>20&&lineKept&&plateKept&&nothingAdded;
        const crossNote=`線の上 ${onLine}・線の外 ${onPlate}・線の色${lineKept?'のまま':'が変わる'}・板の色${plateKept?'が残る':'が消える'}・板の無い所${nothingAdded?'は空のまま':'に線が出る'}`;
        r.release();
        return {empty,behind,missed,restore,same,visible:lower(ground),classicShadow,crossing,crossNote};
      };
      try{
        const clean=r=>r.empty&&r.behind&&r.missed&&r.restore&&r.same&&r.visible&&!r.classicShadow;
        const normal=run(true,false),minimal=run(true,true);
        const classic=run(false,false);
        const a=rhythmNoteCanvasGeometry(slide,310,2,rect,20,null,{...travel,eclipse:true});
        const b=rhythmNoteCanvasGeometry(slide,310,2,rect,20,null,travel);
        return {normal,minimal,clean:clean(normal)&&clean(minimal),classic:classic.classicShadow&&classic.visible,
          noProjection:!a.slideShadow&&b.slideShadow.length>0&&JSON.stringify(a.slide)===JSON.stringify(b.slide)};
      }finally{RHYTHM_SKY_LIFT.ratio=previous;}
    });
    check('月蝕は床に影・反射・柱を残さず、同じ列の地上ノーツが単体のときと全画素一致する',layers.clean,JSON.stringify(layers));
    check('クラシックは床の影を保ち、月蝕は帯本体の位置を変えず床用の帯を作らない',layers.classic&&layers.noProjection,JSON.stringify(layers));
    check('月蝕は地上の板が空中判定線を横切る瞬間も板と線の両方が見える',
      layers.normal.crossing&&layers.minimal.crossing,JSON.stringify(layers));
    const ticks=await page.evaluate(()=>{
      const rect={width:720,height:400},canvas=document.createElement('canvas'),r=rhythmBuildCanvasRenderer();
      const note={type:'HOLD',_rhythmOriginalType:'SLIDE',timeMs:1000,endTimeMs:1600,
        slidePoints:[{timeMs:1000,lane:1,sky:0},{timeMs:1600,lane:3,sky:1}]};
      const prev=RHYTHM_SKY_LIFT.ratio;
      RHYTHM_SKY_LIFT.ratio=.39;
      r.attach(canvas,{eclipse:true});
      try{
        const at=ms=>{
          r.enableHits(document.getElementById('area'));
          const skyHeight=rhythmNoteEffectHeight(note,true,ms);
          if(!r.pushTick({center:.5,width:.12,color:'#f0abfc',skyHeight}))return -1;
          r.begin(rect,{nowMs:performance.now()+45,dpr:1,effect:'FULL'});
          r.drawHits(320);r.end();
          const pixels=canvas.getContext('2d').getImageData(0,0,720,400).data;
          let lo=400,hi=-1;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
            const y=Math.floor(i/(720*4));
            lo=Math.min(y,lo);hi=Math.max(y,hi);
          }
          return hi<0?-1:Math.round((lo+hi+1)/2);
        };
        const heights=[at(1000),at(1300),at(1600),rhythmNoteEffectHeight(note,true),
          rhythmNoteEffectHeight(note,false),rhythmNoteEffectHeight({...note,slidePoints:note.slidePoints.map(p=>({...p,sky:1-p.sky}))},true)];
        // 光を1回だけ出し、消える前に板が右上へ移動した場合も、途中の場所に線を残さない。
        r.enableHits(document.getElementById('area'));
        if(!r.pushTick({follow:note,color:'#f0abfc'}))throw new Error('刻みの光が出ません');
        const start=performance.now(),ctx=canvas.getContext('2d'),tracked=[];
        const fill=ctx.fillRect;
        let rects=[];
        ctx.fillRect=function(x,y,w,h){rects.push([x+w/2,y+h/2,w]);return fill.call(this,x,y,w,h);};
        try{
          for(const [dt,cx,cy,pressed] of [[45,175,320,true],[90,280,242,true],[125,480,164,true],[150,480,164,false],[315,480,164,true]]){
            const geo={head:{cx,cy,w:87,h:20},slide:[],chartNowMs:1000+dt};
            r.begin(rect,{nowMs:start+dt,dpr:1,hasSky:true,effect:'FULL'});
            rects=[];
            r.drawHits(320);
            const floor=rects.length;
            r.drawNote(note,geo,{pressed});
            r.end();
            const light=rects.filter(p=>p[2]===87&&p[0]===cx&&p[1]===cy).length;
            tracked.push(floor===0&&(pressed&&dt<300?light>=2:light===0));
          }
        }finally{ctx.fillRect=fill;}
        // 空中の途中で終わる実譜面がある。柱だけを描き、下端が板と同じ位置かを両方式で調べる。
        const savedLine=RHYTHM_JUDGMENT_LINE_Y.ratio,area=document.createElement('div'),columns=[];
        area.style.cssText='position:absolute;left:-800px;top:0;width:720px;height:400px';
        document.body.appendChild(area);
        try{
          RHYTHM_JUDGMENT_LINE_Y.set(.8);
          for(const skyHeight of [.5,.75,1]){
            r.enableHits(area);
            r.begin(rect,{dpr:1,effect:'MINIMAL'});r.end();
            r.pushHit({sky:true,skyHeight,center:.5,width:.12,color:'#ffffff',judgment:'MARVELOUS'});
            r.begin(rect,{nowMs:performance.now()+45,dpr:1,effect:'MINIMAL'});
            r.drawHits(320);r.end();
            const pixels=ctx.getImageData(360,0,1,400).data;
            let bottom=400;
            while(bottom>0&&!pixels[bottom*4-1])bottom--;
            const el=rhythmSpawnHitEffect(area,{skyHeight,centerRatio:.5,widthRatio:.12,judgment:'MARVELOUS',defer:true}).el;
            const css=k=>parseFloat(el.style.getPropertyValue('--rhythm-'+k));
            columns.push([bottom,320-4*css('hit-lift'),css('far-h')-rhythmSkyLiftPx(rect,0)*skyHeight]);
          }
        }finally{area.remove();RHYTHM_JUDGMENT_LINE_Y.set(savedLine);}
        return {heights,tracked,columns};
      }finally{r.release();RHYTHM_SKY_LIFT.ratio=prev;}
    });
    check('上る帯の星は板と一緒に移動し、最後の光は上った時だけ空中に出る',
      [320,242,164].every((y,i)=>Math.abs(ticks.heights[i]-y)<=2)&&ticks.heights[3]===1&&ticks.heights[4]===0&&ticks.heights[5]===0,JSON.stringify(ticks));
    check('月蝕の星は押している板と同じ位置だけに光り、離した後や0.3秒後は残らない',
      ticks.tracked.every(Boolean),JSON.stringify(ticks.tracked));
    check('高さが半分・4分の3・一番上のとき、光の柱の下端がCanvasと画面部品の両方で板に合う',
      [242,203,164].every((y,i)=>ticks.columns[i].every(v=>Math.abs(v-y)<=1)),JSON.stringify(ticks.columns));
    if(shotPath){await page.screenshot({path:shotPath});console.log(`  描いた絵: ${shotPath}`);}
    await page.addScriptTag({url:'/monster-hero/data/rhythm-lane-svg.js'});
    const line=await page.evaluate(()=>{
      const area=document.getElementById('area'),el=area.querySelector('[data-rhythm-judgment-line]');
      const parts=['::before','::after'];
      const hints=()=>parts.map(p=>getComputedStyle(el,p).willChange).join(',');
      const look=()=>parts.map(p=>{
        const s=getComputedStyle(el,p);
        return [s.backgroundImage,s.boxShadow,s.width,s.height,s.opacity].join('|');
      }).join('/');
      const classic=hints();
      area.dataset.rhythmEclipse='1';
      const still=hints(),art=look(),base=el.getBoundingClientRect().y;
      area.dataset.eclipseMove='1';
      const bank='matrix(1, 0.025, 0, 1, 0, 0)';
      el.style.setProperty('--mh-eclipse-bank',bank);
      return {classic,still,moving:hints(),same:look()===art&&el.getBoundingClientRect().y===base,
        tilt:parts.every(p=>getComputedStyle(el,p).transform===bank)};
    });
    check('動く月蝕だけが判定線と目盛りの移動を準備し、色・影・寸法と判定位置を保つ',
      line.classic==='auto,auto'&&line.still==='auto,auto'&&line.moving==='transform,transform'&&line.same&&line.tilt&&errors.length===0,JSON.stringify({line,errors}));
  }catch(error){check('実行中にエラー',false,String(error));}
  finally{if(browser)await browser.close();server.close();}
  console.log(failed?`\n${failed}件のNGがあります`:'\nOK: canvas 版のノーツ描画');
  process.exit(failed?1:0);
})();

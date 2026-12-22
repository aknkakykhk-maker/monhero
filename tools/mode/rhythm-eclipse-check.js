// 月蝕の視点・指の座標と空中スライドの色を確認する。
// node tools/mode/rhythm-eclipse-check.js
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const src = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/data/rhythm-mode.js'), 'utf8');
const context = {};
const {on,moves,kind,mode,camera,core,lift,line,view,traceQuad} = vm.runInNewContext(src + `
  ;({on:rhythmEclipseOn, moves:rhythmEclipseCanMove, kind:rhythmEclipseSlideKind, mode:RHYTHM_SKY_SLIDE_COLOR_MODE,
     camera:rhythmEclipseCamera, core:rhythmSlideSkyCoreSpans, lift:RHYTHM_SKY_LIFT, line:RHYTHM_JUDGMENT_LINE_Y,
     view:RHYTHM_VIEW_ROTATION,traceQuad:rhythmTraceSlideQuad})
`, context);
// 演奏・鑑賞それぞれの正規化と、古い設定からの移行。実際の選択肢と既定値を読む。
const config = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx'), 'utf8');
const readSettings = config.slice(0,config.indexOf('const emptyRhythmBestRecord')) + `
  ;({play:normalizeRhythmSettings, watch:normalizeRhythmViewOptions, copy:rhythmViewOptionsFromPlay,
     grand:rhythmStageThemeActive,moon:rhythmMoonBackdrop,choices:rhythmStageChoices,
     cap:rhythmCapEffects,steps:RHYTHM_AUTO_EFFECT_STEPS.length})
`;
const {play,watch,copy,grand,moon,choices,cap,steps} = vm.runInContext(readSettings,context);
// 同じ音の出口で、鑑賞の入・切と音量が演奏と混ざらないことを、発音と実際の利得で確かめる。
{
  const se=vm.runInContext('RHYTHM_NOTE_SE_RUNTIME',context);
  let saved=play({noteSeType:'CLASSIC',noteSeVolume:70}),gain=0;
  context.localStorage={getItem:key=>{assert.equal(key,'mh_rhythm_settings_v1');return JSON.stringify(saved);}};
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){}};
  context.window={AudioContext:class{
    currentTime=0;
    createOscillator(){return {frequency:param,connect(){},start(){},stop(){}};}
    createGain(){return {gain:{...param,setValueAtTime:v=>{gain=v;}},connect(){}};}
  }};
  assert.equal(se.play(),true);
  const normal=gain;
  assert.ok(normal>0);
  const mute=se.bindListenSettings(watch({...saved,noteSeEnabled:false}));
  assert.equal(se.play(),false);
  assert.equal(se.playClear(),false);
  const quieter=se.bindListenSettings(watch({...saved,noteSeVolume:20}));
  mute(); // 前の画面の後片付けが遅れても、今の鑑賞が優先
  assert.equal(se.play(),true);
  assert.ok(gain>0&&gain<normal);
  quieter();
  assert.equal(se.play(),true);
  assert.equal(gain,normal);
  saved={...saved,noteSeEnabled:false};
  const unbind=se.bindListenSettings(watch({...saved,noteSeEnabled:true}));
  assert.equal(se.play(),true);
  context.window.__mhAudioEnabled=false;
  assert.equal(se.play(),false);
  context.window.__mhAudioEnabled=true;
  unbind();
  assert.equal(se.play(),false);
  delete context.localStorage;
  delete context.window;
}
for(const normalize of [play,watch,copy]){
  for (const laneStyle of [undefined,null,'',false,'unknown',{}]) {
    const s=normalize({laneStyle,noteSpeed:10});
    assert.equal(s.laneStyle,'ECLIPSE');
    assert.equal(s.stageTheme,'NONE');
    assert.ok(on(s)&&moon(s)&&moves(s));
  }
  assert.equal(normalize({stageTheme:'unknown'}).stageTheme,'NONE');
  assert.equal(normalize({stageTheme:'ECLIPSE_STILL'}).laneStyle,'ECLIPSE_STILL');
  assert.equal(normalize({stageTheme:'ECLIPSE_STILL',laneStyle:'CLASSIC'}).laneStyle,'CLASSIC');
  for(const stageTheme of ['NONE','MOONLIGHT','STARS','GRAND_OPEN']){
    for(const laneStyle of ['ECLIPSE','ECLIPSE_STILL','CLASSIC']){
      const s=normalize({laneStyle,stageTheme,noteSpeed:10,notePalette:'NEON',noteShape:'ROUND',stageEffect:'LIVE'});
      assert.equal(s.stageTheme,stageTheme);
      assert.equal(s.laneStyle,laneStyle);
      assert.equal(s.noteSpeed,10);
      assert.equal(s.notePalette,'NEON');
      assert.equal(s.noteShape,'ROUND');
      assert.equal(s.stageEffect,'LIVE');
      assert.equal(on(s),laneStyle!=='CLASSIC');
      assert.equal(moves(s),laneStyle==='ECLIPSE');
      // 前の曲の負荷調整を引き継いでも、選んだ方式だけで傾きが決まる。
      for(const opts of [{},{lightweightMode:true},{effectAmount:'MINIMAL'},{lightweightMode:true,effectAmount:'MINIMAL'}]){
        for(let level=0;level<=steps;level++){
          const adjusted=cap({...s,...opts,autoEffectDown:true},level);
          assert.equal(moves(adjusted),laneStyle==='ECLIPSE');
          assert.equal(adjusted.laneStyle,laneStyle);
          if(level===steps)assert.equal(adjusted.stageEffect,'SIMPLE');
        }
      }
      for(const flag of [false,true]){
        context.RELEASE_FLAGS={rhythmGrandOpen:flag};
        assert.equal(choices().some(([id])=>id==='GRAND_OPEN'),flag);
        assert.equal(grand(s),flag&&stageTheme==='GRAND_OPEN');
        assert.equal(moon(s),stageTheme==='MOONLIGHT'||(on(s)&&stageTheme!=='STARS'&&!grand(s)));
        const loaded=normalize(JSON.parse(JSON.stringify(s)));
        assert.equal(loaded.stageTheme,stageTheme);
        assert.equal(loaded.laneStyle,laneStyle);
      }
    }
  }
}
delete context.RELEASE_FLAGS;
// 「動きを減らす」は未設定のときに固定を選ぶ。明示的な選択は演奏・鑑賞の両方で有効。
{
  const device={window:{matchMedia:q=>({matches:q==='(prefers-reduced-motion: reduce)'})}};
  const reduced=vm.runInNewContext(src+'\n'+readSettings,device);
  const canMove=vm.runInContext('rhythmEclipseCanMove',device);
  for(const normalize of [reduced.play,reduced.watch,reduced.copy]){
    assert.equal(normalize({}).laneStyle,'ECLIPSE_STILL');
    assert.equal(canMove(normalize({})),false);
    for(const laneStyle of ['ECLIPSE','ECLIPSE_STILL','CLASSIC']){
      const settings=normalize({laneStyle,lightweightMode:true,effectAmount:'MINIMAL'});
      assert.equal(settings.laneStyle,laneStyle);
      assert.equal(canMove(settings),laneStyle==='ECLIPSE');
    }
  }
}

// 道の傾き・視点演出は、空中ノーツのある譜面だけで動かす(2026-12-22 社長)。演奏・マルチの観戦とも、譜面の中身で決める
{
  const part=f=>fs.readFileSync(path.resolve(__dirname,'../../monster-hero/src/parts',f),'utf8');
  const play=part('30-rhythm-play.jsx'),multi=part('77-screen-rhythm-multi.jsx');
  assert.match(play,/const skyChart=useMemo\(\(\)=>rhythmChartHasSky\(chart\?\.notes\),\[chart\]\);/);
  // 動かすかどうかは rhythmPlayView の1か所で決める。空中の無い譜面では動かさず、ある譜面では設定のとおり(見やすい視点が効いているときは止める)
  const device={window:{matchMedia:()=>({matches:false})}};vm.runInNewContext(src,device);
  const [playView,canMove,viewOn]=['rhythmPlayView','rhythmEclipseCanMove','rhythmEclipseViewOn'].map(name=>vm.runInContext(name,device));
  for(const laneStyle of ['ECLIPSE','ECLIPSE_STILL','CLASSIC'])for(const eclipseView of [true,false]){
    const settings={laneStyle,eclipseView},ground=playView({settings,hasSky:false}),sky=playView({settings,hasSky:true});
    assert.equal(ground.tilt||ground.view||ground.clear,false,'空中の無い譜面では何も動かさない');
    assert.equal(sky.tilt,!sky.clear&&canMove(settings));assert.equal(sky.view,!sky.clear&&viewOn(settings));
  }
  assert.match(play,/rhythmPlayView\(\{settings:settingsBase,hasSky:skyChart\}\)/);
  // SINGULARITY(singularCam)は専用の視点で動く。それ以外の難易度は、rhythmPlayView が決めたとおり
  assert.match(play,/const eclipseMove=eclipseStage&&\(!!singularCam\|\|playView\.tilt\);\s*const eclipseView=eclipseStage&&\(!!singularCam\|\|playView\.view\);/);
  assert.match(play,/const singular=difficulty\?\.id==='SINGULARITY'&&/);
  assert.match(play,/return eclipseMove\?RHYTHM_VIEW_ROTATION\.bindLaneCamera\(eclipseCam\):eclipseCam\.clear;/);
  assert.match(multi,/rhythmPlayView\(\{ settings, hasSky: skyChart \}\)/);
  assert.match(multi,/const moving = playView\.tilt;\s*const viewing = playView\.view;/);
  assert.equal((play.match(/rhythmEclipseCamera\(/g)||[]).length+(multi.match(/rhythmEclipseCamera\(/g)||[]).length,2,'カメラを作る所は演奏と観戦の2か所だけ');
}

// 折り返す帯の共通部分で、色・反射・芯・指が外れたときの暗さが抜けない。
// どちらの面も同じ向きで閉じ、従来の背景ではこれまでの頂点順を維持する。
function traceFace(y0,y1,align){
  const pts=[];
  let closed=0;
  const add=(x,y)=>pts.push([x,y]);
  traceQuad({moveTo:add,lineTo:add,closePath(){closed++;}},10,60,y0,16,71,y1,align);
  assert.equal(closed,1);
  assert.equal(pts.length,4);
  return pts;
}
function winding(pts){
  return Math.sign(pts.reduce((s,[x,y],i)=>{
    const [nx,ny]=pts[(i+1)%pts.length];
    return s+x*ny-y*nx;
  },0));
}
const forward=traceFace(102,41,true),turn=traceFace(41,102,true);
assert.deepEqual(forward,traceFace(102,41,false));
assert.deepEqual(turn,[[10,41],[16,102],[71,102],[60,41]]);
assert.deepEqual(traceFace(41,102,false),[[10,41],[60,41],[71,102],[16,102]]);
assert.notEqual(winding(forward),0);
assert.equal(winding(forward),winding(turn));
assert.equal(winding(forward),-winding(traceFace(41,102,false)));

function slide(heights){
  const slidePoints=heights.map((sky,i)=>({timeMs:1000+500*i,sky,lane:i>1?4:1}));
  return {type:'SLIDE',hand:'L',timeMs:1000,endTimeMs:slidePoints.at(-1).timeMs,slidePoints};
}
const note=slide([1,1,0,0,1,1]);
const snapshot=JSON.stringify(note);
const times=[1300,2200,3100];
for(const hand of ['L','R']){
  mode.set('HEIGHT');
  assert.deepEqual(times.map(t=>kind(note,t,hand)),['SKY_A','SKY_G','SKY_A']);
  const [[,end],[start]]=core(note);
  assert.deepEqual([end-1,end+1,start-1,start+1].map(t=>kind(note,t,hand)),['SKY_A','SKY_G','SKY_G','SKY_A']);
  mode.set('HAND');
  assert.ok(times.every(t=>kind(note,t,hand)==='SKY_'+hand));
}
mode.set('HEIGHT');
const many=slide(Array.from({length:21},(_,i)=>i%2));
assert.ok(core(many).length>8);
assert.equal(kind(many,1500,'L'),'SKY_A');
assert.equal(kind(many,2000,'R'),'SKY_G');

// 色の組を覚えても、曲の途中で配色を変えたときや元に戻したときに旧色を使わない。
{
  const mix=vm.runInContext('rhythmSkySlideMixRgb',context);
  const colors={ground:'10,61,170',air:'255,42,115'};
  for(const ground of ['10,61,170','208,84,0','10,61,170']){
    colors.ground=ground;
    for(const k of [0,.13,.13,.5,.5,.87,1,0]){
      const g=ground.split(',').map(Number),a=colors.air.split(',').map(Number);
      assert.equal(mix(colors,k),g.map((v,i)=>Math.round(v+(a[i]-v)*k)).join(','));
    }
  }
  assert.equal(mix(colors,1),'255,42,115');
  colors.air='213,130,97';
  assert.equal(mix(colors,1),'213,130,97');
  assert.equal(mix({rgb:'90,21,8'},.36),'90,21,8');
}
// 長いスライドも、節の直前・ちょうど・直後に先頭からたどった場合と同じ四角を描く。
{
  const quads=vm.runInContext('rhythmSlideSegmentQuads',context);
  const rect={width:844,height:390};
  for(const n of [many,slide(Array(20).fill(0))]){
    const ordered={...n,_rhythmSlideRenderPoints:Object.freeze(n.slidePoints.slice())};
    for(const t of [0,1000,5499,5500,5501,n.endTimeMs-1,n.endTimeMs]){
      const travel={visualTime:t,travelMs:820,spawnY:-20,travelPx:310};
      const expected=quads(n,t,travel,rect,10);
      if(t===5500)assert.ok(expected.length);
      assert.deepEqual(quads(ordered,t,travel,rect,10),expected);
    }
  }
}

assert.equal(camera([{type:'TAP',timeMs:1000}]),null);
// CHAIN SLIDE(節のある地上の帯)は、傾きにも視点にも数えない。ふつうのスライドの動きは1つも変わらない(2026-12-22 社長)
{
  const F=vm.runInContext('({slope:rhythmEclipseSlopeFor,view:rhythmEclipseViewFor,band:rhythmNoteIsNodeBand,sky:rhythmChartHasSky})',context);
  const {measureEclipse,eclipseSummary}=require('./rhythm-eclipse-report.js');
  const rect={left:0,top:0,width:390,height:844},air={type:'TAP',timeMs:9000,skyHeight:1,lane:2};
  const plain=slide([0,0,0,0]),far={...plain,timeMs:plain.timeMs+8000,endTimeMs:plain.endTimeMs+8000,slidePoints:plain.slidePoints.map(p=>({...p,timeMs:p.timeMs+8000}))};
  const chainOf=n=>({...n,nodeMs:[n.timeMs+120,n.timeMs+240]}),chain=chainOf(plain);
  assert.equal(F.band(chain),true);assert.equal(F.band(plain),false);
  assert.equal(F.slope([chain,air]),null);assert.equal(F.view([chain,air]),null);assert.equal(camera([chain,air],{tilt:true,view:true}),null);
  const pose=(v,t)=>{const o=v(t,rect,.8,.35,{});return [o.pitch,o.pan];};
  // CHAIN SLIDE が重なっても・離れていても、ふつうのスライドだけの譜面と同じ動き。CHAIN SLIDE だけの区間は動かない
  for(const notes of [[plain,chainOf({...plain,slidePoints:plain.slidePoints.map(p=>({...p,lane:5-p.lane}))})],[plain,chainOf(far)]]){
    const a=F.slope([plain,air]),b=F.slope([...notes,air]),va=F.view([plain,air]),vb=F.view([...notes,air]);let moving=0;
    for(let t=0;t<16000;t+=50){assert.equal(b(t,rect,.8,.35),a(t,rect,.8,.35));assert.deepEqual(pose(vb,t),pose(va,t));if(a(t,rect,.8,.35))moving++;}
    assert.ok(moving>10);
    for(let t=8000;t<12000;t+=50){assert.equal(b(t,rect,.8,.35),0);assert.ok(Math.abs(pose(vb,t)[0])+Math.abs(pose(vb,t)[1])===0);}
  }
  // 点検の道具も同じ数え方: CHAIN SLIDE だけ・空中ノーツの無い譜面は「傾きなし」
  const runtime={eclipseSlopeFor:F.slope,eclipseViewFor:F.view,eclipseHasSky:F.sky};
  for(const notes of [[chain,air],[plain]]){const m=measureEclipse(runtime,{notes,durationMs:12000});assert.equal(m.movingMs+m.view.movingMs,0);assert.match(eclipseSummary(m),/傾きなし/);}
  assert.ok(measureEclipse(runtime,{notes:[plain,air],durationMs:12000}).movingMs>0);
}
// 作成時の秒数を実際の描画と照合。左右で相殺する同時スライド・短い帯・曲の途中で切れる版も含む。
{
  const {measureEclipse,eclipseSummary}=require('./rhythm-eclipse-report.js');
  const runtime=vm.runInContext('({eclipseSlopeFor:rhythmEclipseSlopeFor})',context);
  const rect={left:0,width:844,height:390};
  line.set(.8);lift.set(true);
  const area={querySelectorAll:()=>[],querySelector:()=>null};
  const ground=slide([0,0,0,0]);
  const mirror={...ground,slidePoints:ground.slidePoints.map(p=>({...p,lane:5-p.lane}))};
  const none={movingMs:0,visibleMs:0,firstMs:null,firstVisibleMs:null,peakDegrees:0,peakMs:null};
  for(const notes of [[],[{type:'TAP',timeMs:200}],[{...ground,endTimeMs:1199}],[ground,mirror]]){
    const m=measureEclipse(runtime,{notes,durationMs:4000});
    assert.deepEqual(m,none);
    assert.match(eclipseSummary(m),/傾きなし/);
  }
  for(const n of [ground,note])for(const durationMs of [1200,4500]){
    const cam=camera([n]),m=measureEclipse(runtime,{notes:[n],durationMs:5000},durationMs);
    const angles=Array.from({length:durationMs},(_,t)=>{
      cam.draw(area,t,rect);
      return Math.atan(Math.abs(cam.tilt))*180/Math.PI;
    });
    const peak=Math.max(...angles);
    assert.ok(m.visibleMs>0 && m.visibleMs<=m.movingMs && m.movingMs<durationMs);
    assert.deepEqual(m,{movingMs:angles.filter(a=>a>0).length,visibleMs:angles.filter(a=>a>=.5).length,
      firstMs:angles.findIndex(a=>a>0),firstVisibleMs:angles.findIndex(a=>a>=.5),
      peakDegrees:Number(peak.toFixed(4)),peakMs:angles.indexOf(peak)});
    assert.match(eclipseSummary(m),/0\.5°以上.*最大/);
  }
}
for(const [width,height] of [[844,390],[390,844],[1366,768],[1920,480]]){
  const rect={left:13,top:17,width,height};
  line.set(.8);lift.set(width>height);
  const cam=camera([note]),style=new Map();
  const unbind=view.bindLaneCamera(cam);
  const layer={isConnected:true,style:{removeProperty(k){delete this[k];}}};
  const lineEl={style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)}};
  const area={querySelectorAll:()=>[layer],querySelector:k=>k.includes('judgment-line')?lineEl:null};
  const slope=t=>{
    cam.draw(area,t,rect);
    assert.equal(layer.style.transform,style.get('--mh-eclipse-bank'));
    return Number(layer.style.transform.split(',')[1]);
  };
  assert.equal(slope(0),0);
  const left=slope(1200);
  assert.ok(left<0 && slope(3100)>0);
  assert.equal(slope(1200),left);
  for(let t=0;t<4500;t+=13){
    const a=slope(t);
    assert.ok(Math.abs(a)*width/2<=height*.052);
    for(const ratio of [line.ratio,line.ratio-lift.ratio]){
      for(const u of [.06,.25,.5,.75,.94]){
        const x=rect.left+width*u,y=rect.top+ratio*height;
        const p=view.point(x,y+a*(x-rect.left-width/2));
        assert.equal(p.x,x);
        assert.ok(Math.abs(p.y-y)<1e-7);
      }
    }
  }
  assert.equal(slope(5000),0);
  const a=slope(1200),x=rect.left+width*.11,y=rect.top+height*.8;
  const banked=y+a*(x-rect.left-width/2);
  context.window={innerWidth:width+30,innerHeight:height+40};
  for(const angle of [90,270,0]){
    view.set(angle);
    const screen=view.unpoint(x,y),frame=view.framePoint(screen.clientX,screen.clientY);
    assert.ok(Math.abs(frame.x-x)<1e-7&&Math.abs(frame.y-banked)<1e-7);
    const touch=view.touch({...screen,radiusX:13,radiusY:7,identifier:19});
    assert.ok(Math.abs(touch.clientX-x)<1e-7&&Math.abs(touch.clientY-y)<1e-7);
    assert.equal(touch.radiusX,angle?7:13);
    assert.equal(touch.identifier,19);
  }
  // 画面サイズや左右の余白だけが変わる場合も中心を追従させる。
  cam.draw(area,1200,{...rect,left:rect.left+40});
  assert.ok(Math.abs(view.point(x+40,banked).y-y)<1e-7);
  unbind();
  assert.equal(layer.style.transform,undefined);
  assert.equal(style.size,0);
  assert.equal(view.point(x,banked).y,banked);
  assert.equal(view.unpoint(x,y).clientY,y);
}
assert.equal(JSON.stringify(note),snapshot);
// 空中の縁だけを厚くする。横幅や上がり方を変えても判定位置は動かず、奥の縁が手前より厚くならない。
{
  const playSource=fs.readFileSync(path.resolve(__dirname,'../../monster-hero/src/parts/30-rhythm-play.jsx'),'utf8');
  const start=playSource.indexOf('function rhythmSkyPlane('),end=playSource.indexOf('function RhythmSkyStage(',start);
  assert.ok(start>=0&&end>start);
  const {plane,rise,road,project}=vm.runInContext(playSource.slice(start,end)+
    '\n;({plane:rhythmSkyPlane,rise:RHYTHM_SKY_RISE_MODE,road:RHYTHM_ROAD_WIDTH,project:rhythmProjectBoundary})',context);
  const points=s=>s.split(' ').map(pair=>pair.split(',').map(Number));
  for(const type of ['A','B'])for(const wide of [false,true])for(const y of [.65,.8,.94]){
    rise.set(type);road.set(wide?.86:1);line.set(y);lift.set(wide);
    const glass=plane(true),classic=plane(false);
    assert.ok(Math.abs(glass.front.y/100-y+lift.ratio)<1e-9);
    assert.equal(glass.poly,classic.poly);
    assert.deepEqual(glass.front,classic.front);
    assert.equal(classic.sides,null);
    glass.markers.forEach((x,i)=>assert.ok(Math.abs(x-project(i,y)*100)<1e-9));
    for(const [i,edge] of [glass.leftEdge,glass.rightEdge].entries()){
      const surface=points(edge),lower=points(glass.sides[i].lower);
      assert.equal(surface.length,lower.length);
      let prev=0;
      lower.forEach(([x,y],index)=>{
        const [sx,sy]=surface[index],thickness=y-sy;
        assert.equal(x,sx);
        // 上面と下面をそれぞれ小数2桁までで書き出す丸め分を許す。
        assert.ok(thickness>=0&&thickness>=prev-.021&&thickness<=glass.depth+.011);
        prev=thickness;
      });
      assert.ok(prev>0&&Math.abs(prev-glass.depth)<.011);
    }
  }
}
// 月蝕の背景の絵は、左右に同じだけはみ出して置く(傾くと横へ動くため)。全体の img{max-width:100%} が効くと
// 幅が 100% で止まり、右端に約6%の暗い帯が出る(#10463 のあと)。外す指定が残っていることまで見る。
{
  const css=fs.readFileSync(path.resolve(__dirname,'../../monster-hero/data/rhythm-lane-svg.js'),'utf8');
  const rule=css.match(/\[data-rhythm-eclipse\] \[data-eclipse-scene\]\{([^}]*)\}/);
  assert.ok(rule,'月蝕の背景の絵を置く指定がある');
  const decl=Object.fromEntries(rule[1].split(';').filter(Boolean).map(d=>d.split(':').map(v=>v.trim())));
  const left=parseFloat(decl.inset.split(/\s+/)[3]),width=parseFloat(decl.width);
  const shown=decl['max-width']==='none'?width:Math.min(width,100);
  assert.ok(left<0&&left+shown>=100-left,`月蝕の背景の絵が右端まで届かない(左 ${left}%・見える幅 ${shown}%)`);
}
console.log('OK  演奏と鑑賞の叩く音、月蝕の既定値、空中と地上の色、左右の手の設定、折り返す帯、傾き、地上と空中の指の位置、背景の左右の端');

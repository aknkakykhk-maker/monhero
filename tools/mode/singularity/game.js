// ゲームの計算(曲の拍・道の投影・HELL の譜面)と、SINGULARITY の視点(runtime.js)を、画面なしで1つの場所に読み込む。
// 台本を作る道具も検査も、ここを通して「ゲームと同じ計算」で数える。先に node tools/mode/song-files/build.js(全曲版を作る)が要る
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),{createHash}=require('crypto');
const ROOT=path.resolve(__dirname,'../../..'),MODE=path.join(ROOT,'monster-hero/data/rhythm-mode.js');
const RUNTIME=path.join(__dirname,'runtime.js'),OUT=path.join(ROOT,'monster-hero/data/rhythm-singularity.js');
const runtimeText=()=>fs.readFileSync(RUNTIME,'utf8');

// songs … 視点に渡す曲ごとの表(省くと空)。配った物で確かめる時は readOut() の songs を渡す
const loadGame=({songs={}}={})=>{
  const ctx=vm.createContext({console,performance});
  vm.runInContext(fs.readFileSync(MODE,'utf8'),ctx,{filename:'rhythm-mode.js'});
  ctx.__songs=songs;
  vm.runInContext(`globalThis.__sg=(()=>{const SONGS=__songs;${runtimeText()}
    return {HOME,CHARS,TICK_MS,UNIT,LOOKS,unpack,matrix,pulseAt,camera,paint};})();
    globalThis.__g={RHYTHM_SONGS,RHYTHM_HELL_CHARTS,ids:RHYTHM_DEMO_SONG_IDS,onRoad:rhythmChartOnRoad,hasSky:rhythmChartHasSky,boundary:rhythmProjectBoundary,beatGrid:rhythmSongBeatGrid,
      beatLineTime:rhythmBeatLineTime,beatZeroAt:rhythmBeatZeroAt,climaxTable:typeof RHYTHM_SONG_CLIMAX==='object'?RHYTHM_SONG_CLIMAX:{},climaxAt:rhythmSongClimaxAt,projection:rhythmEclipseProjection,
      travel:rhythmProjectTravelProgress,scale:rhythmProjectionScale,skyLift:rhythmSkyLiftRatio,LIFT:RHYTHM_SKY_LIFT,LINE:RHYTHM_JUDGMENT_LINE_Y,held:rhythmHoldTrackedLane,heldMargin:rhythmHoldTrackingMarginLanes,laneAt:rhythmLaneCoordinateAtPoint};`,ctx,{filename:'singularity/runtime.js'});
  const g=ctx.__g,cache=new Map(),songOf=id=>g.RHYTHM_SONGS.find(s=>s.songId===id)||null;
  // 遊ぶ時と同じ、道に乗せた HELL の譜面(ノーツの並びと、流れの仕掛け)
  const hellChart=id=>{if(cache.has(id))return cache.get(id);const raw=g.RHYTHM_HELL_CHARTS[id];if(!raw){cache.set(id,null);return null;}
    const on=g.onRoad(raw),chart={notes:JSON.parse(JSON.stringify(on.notes)),scrollChanges:JSON.parse(JSON.stringify(raw.scrollChanges||[])),durationMs:raw.durationMs,level:raw.level};cache.set(id,chart);return chart;};
  return {...g,sg:ctx.__sg,ctx,songOf,hellChart,
    climax:id=>g.climaxTable[id]||[],
    // SINGULARITY を出す曲: HELL の譜面があり、空中のノーツがある曲
    songIds:()=>Array.from(g.ids).filter(id=>{const c=hellChart(id);return c&&c.notes.length&&g.hasSky(c.notes);}),
    // HELL の譜面の印。動きを作ったあとに HELL の譜面が変わったら、これが食い違う
    hellMark:id=>{const c=hellChart(id);return createHash('sha256').update(JSON.stringify([c.notes.map(n=>[n.type,n.timeMs,n.endTimeMs||0,n.subLane,n.subLaneWidth,n.skyHeight||0,n.slidePoints||0]),c.scrollChanges])).digest('hex').slice(0,10);},
  };
};

// ---- 配る物(monster-hero/data/rhythm-singularity.js)の読み書き ----
const pack=(q,unit,{CHARS,TICK_MS})=>{
  // 値が変わらない途中の点は落とす。間が20秒を超える所には、その時の途中の値の点を足す(前と同じ値を足すと、長く止まってから急に動く形に変わってしまう)
  const same=(a,b)=>Math.round(a/unit)===Math.round(b/unit),keep=q.filter((p,i)=>i===0||i===q.length-1||!(same(p[1],q[i-1][1])&&same(p[1],q[i+1][1])));
  // 1ミリ秒で置き直す所(1回転の 360度→0度・画面の外での左右の入れかわり)は、必ず同じ目盛りに置く。5ミリ秒離れると、間の姿勢が1コマ映ることがある
  const two=n=>CHARS[n>>6]+CHARS[n&63];let text='',tick=0;
  for(let i=0;i<keep.length;i++){
    const [t,v]=keep[i],goal=i&&t-keep[i-1][0]<1.6?tick:Math.max(tick,Math.round(t/TICK_MS)),n=Math.round(v/unit)+2048;if(n<0||n>4095)throw Error('値が目盛りに入らない '+v);
    const from=tick;while(goal-tick>4095){tick+=4095;const f=(tick-from)/(goal-from);text+=two(4095)+two(i?Math.round((keep[i-1][1]+(v-keep[i-1][1])*f*f*(3-2*f))/unit)+2048:n);}
    text+=two(goal-tick)+two(n);tick=goal;
  }
  return text;
};
// 1曲ぶん。ずっと元のままのチャンネルは書かない。up=ノーツが道の動きでずれて見える割合(%・表示 Lv. に使う) hell=HELL の譜面の印
const songRow=(game,made,{up,hell})=>{
  const {sg}=game,ch={};for(const c in made.ch){const q=made.ch[c],unit=sg.UNIT[c];if(!q.length||q.every(p=>Math.abs(p[1]-sg.HOME[c])<unit/2))continue;ch[c]=pack(q,unit,sg);}
  return {up,hell,looks:made.looks,fades:made.fades,tops:made.spins.map(([a,b,,,ending])=>ending?[Math.round(a),Math.round(b),1]:[Math.round(a),Math.round(b)]),pulse:Math.round(made.pulse*1e4)/1e4,ch};
};
const HEAD='// SINGULARITY(モンヒロビートのいちばん上の難易度)の視点と、曲ごとの台本。生成物なので直さない。\n// 編集元は tools/mode/singularity/(視点=runtime.js 部品と型=moves.js 曲の型=song-types.json 手で組んだ見せ場=hand/<曲>.json)。\n// 作り直し: node tools/mode/rhythm-singularity-script.js --all --write\n// SINGULARITY を選んだ時・始める時にだけ読む(起動の読み込みには入れない)。\n';
const outText=songs=>HEAD+'(()=>{\n'+runtimeText()+'\nconst SONGS={\n'+Object.keys(songs).sort().map(id=>JSON.stringify(id)+':'+JSON.stringify(songs[id])).join(',\n')+'\n};\nmhRegisterSingularity({camera,paint,LOOKS,SONGS});\n})();\n';
const readOut=(file=OUT)=>{if(!fs.existsSync(file))return {songs:{},text:''};const text=fs.readFileSync(file,'utf8');let got=null;vm.runInNewContext(text,{mhRegisterSingularity:v=>{got=v;}},{filename:'rhythm-singularity.js'});return {songs:JSON.parse(JSON.stringify(got.SONGS)),text};};
module.exports={loadGame,pack,songRow,outText,readOut,OUT,ROOT};

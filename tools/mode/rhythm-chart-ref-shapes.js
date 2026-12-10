#!/usr/bin/env node
// 参考の型(2026-12-10・社長「譜面作り用にこういう作り方があるから学習して」・MHB CHART ENGINE Rev.46)。
//
//   node tools/mode/rhythm-chart-ref-shapes.js                                   # 型の一覧(出せる・もとからある・ノーツが足りない)
//   node tools/mode/rhythm-chart-ref-shapes.js --track <曲> [--difficulty MASTER]  # その曲のどこに型が入るか(書かない)
//
// 【もと】社長が送ってくれた、ほかの音ゲーを遊んでいる画面11枚(docs/progress/chart-reference-2026-12-10/)。
//   写すのは**置き方(並べ方・組み合わせ)だけ**。絵・色・名前・音・ノーツの数は写さない。
//   型ごとの読み取りと、出せる/出せないの分け方は docs/progress/chart-reference-2026-12-10/PATTERNS.md。
//
// 【どこで効くか】生成器(rhythm-chart-v3-generate.js)の仕上げの途中(押さえている帯の中の直しの前)で、
//   曲の一覧(authoring/rhythm-song-registry.json)に refShapes を書いた曲の EXPERT・MASTER・HELL にだけ効く。
//   refShapes:true なら難易度に合う型を全部、["wide_hold_flick",...] なら書いた型だけ。**書いていない曲は1音も変わらない**
//   (配信中の曲の譜面は作り直さない・tools/mode/CLAUDE.md ⑩-2)。--ref-shapes / --no-ref-shapes で切り替えて試せる。
//
// 【置き方の決め方】どれも曲の解析(onsets・sustains・structure)だけから決める。乱数は使わない(同じ入力なら毎回同じ)。
//   ・型ごとに「その形が合う音」を探す(長く伸びる音 → 太い長押し / 8分で続く音 → 階段 / 区切りの強い一発 → 同時フリック など)
//   ・盛り上がりが型の下限より低い区切りには置かない。強い型(太い長押し・両端の同時)はサビ(盛り上がりの上位)を先に
//   ・型の前後は MARGIN_GRIDS だけ空ける(型の中身が前後のノーツと混ざって読めなくならないように)。モンスターノーツのある所には置かない
//   ・1分あたりの数と、同じ型どうしの間(小節)を決めて、使いすぎない(参考の画面の「決めの形」は曲の中で数回)
//   ・同じ型が続くときは左右を入れ替える(片側ばかりにならない)
'use strict';

const SUB=12;            // サブレーン(6レーン×2)
const MARGIN_GRIDS=2;    // 型の前後に空ける格子(16分2つ=8分1つ)

// --- 型の一覧(画面の番号は docs/progress/chart-reference-2026-12-10/ の絵) ---
// status: 'tool'(この道具で出せるようにした)/'existing'(もとから生成器が出せる)/'missing-note'(ゲームにノーツの種類が無い)/'unclear'(画面から正体が分からない)
const REF_SHAPE_CATALOG=Object.freeze([
  {id:'wide_hold_flick',name:'太い長押しの刻み+上フリック締め',shots:['01'],status:'tool',
    how:'長く伸びる音(1.5〜4拍)に、道の真ん中・幅3レーンの長押し。刻み(線)は今のゲームが自動で出す。終わりで上へ払う(終点フリック)'},
  {id:'wide_stair_zigzag',name:'太いタップの斜めの階段(くの字)',shots:['04'],status:'tool',
    how:'8分で続く音に、幅2レーンのタップを1レーンずつずらして並べ、端で折り返す'},
  {id:'stair_out_anchor',name:'外へ流れる階段+反対の端で受ける',shots:['05'],status:'tool',
    how:'片手が真ん中から外へ3段おりる。最後の段で、もう片手が反対の端を同時に叩く'},
  {id:'tap_scatter_wide_flick',name:'左右に散らしたタップ→太い上フリックで締め',shots:['07'],status:'tool',
    how:'左右へ散らしたタップ3つのあと、区切りの強い一発を幅4レーンの上フリックにする'},
  {id:'flick_stair',name:'上フリックの斜めの段',shots:['09'],status:'tool',
    how:'上フリック3つを1拍ずつ、斜め(左→右・右→左)に段を付けて置く'},
  {id:'mirror_flick_edges',name:'両端の上フリック同時(外へ開く)',shots:['03'],status:'tool',
    how:'区切りの強い一発に、道の両端の上フリック2つを同時に。真ん中は空ける(もとの左右対称の同時フリックの、離れた形)'},
  {id:'mirror_flick_touch',name:'真ん中で並ぶ上フリック同時',shots:['08'],status:'tool',
    how:'区切りの強い一発に、真ん中で隣り合う上フリック2つを同時に(もとの左右対称の同時フリックの、寄せた形)'},
  {id:'hold_side_flicks',name:'片手の長押しの間に、もう片手で横フリック',shots:['10'],status:'tool',
    how:'伸びる音に片側寄りの長押し。押さえている間の拍の音に、反対の側で横フリック(外→内→外)'},
  {id:'mirror_side_out',name:'左右逆向きの横フリック同時(外へ払う)',shots:['06'],status:'existing',
    how:'もとからある(Rev.24 左右対称の同時フリック・MASTER 以上は外向き)'},
  {id:'s_curve_slide',name:'S字の大きな帯',shots:['02'],status:'existing',
    how:'もとからある(Rev.43 スライドの曲線: S字・弧・行って戻る)'},
  {id:'long_diagonal_stair',name:'端まで続く斜めの長い階段',shots:['11','05'],status:'existing',
    how:'もとからある(形の語彙 stair_up_long / stair_down_long)'},
  {id:'hold_ticks',name:'長押しの刻み(線)',shots:['01','10'],status:'existing',
    how:'もとからある(長押しの刻み・EXPERT 以上は8分ごと)'},
  {id:'end_side_flick',name:'帯の終わりを横へ払う(向きの付いた終点フリック)',shots:['02'],status:'missing-note',
    how:'ゲームの終点フリックは向きを持てない(どの向きに払っても成立)。横向きを決めるにはノーツの仕組みを足す必要がある'},
  {id:'ghost_band',name:'奥へ伸びる半透明の太い帯',shots:['09'],status:'unclear',
    how:'左の奥へ伸びる色の付いた半透明の帯。判定のある長押しか、判定のない案内(飾り)の帯か、画面1枚では分からない'},
]);
const SHAPE_IDS_TOOL=REF_SHAPE_CATALOG.filter(s=>s.status==='tool').map(s=>s.id);

// 難易度ごとに使ってよい型(下の難易度ほど手の動きの少ない型だけ)
const SHAPES_BY_DIFFICULTY=Object.freeze({
  EXPERT:['wide_hold_flick','mirror_flick_touch','mirror_flick_edges','tap_scatter_wide_flick','stair_out_anchor'],
  MASTER:SHAPE_IDS_TOOL,
  HELL:SHAPE_IDS_TOOL,
});
// 型ごとの使う量。perMinute … 1分あたりの上限 / spacingBars … 同じ型どうしの間 / minIntensity … 盛り上がりの順位(0〜1)の下限
const SHAPE_RULES=Object.freeze({
  wide_hold_flick:       {perMinute:.8,spacingBars:8,minIntensity:.5},
  wide_stair_zigzag:     {perMinute:.8,spacingBars:8,minIntensity:.4},
  stair_out_anchor:      {perMinute:1, spacingBars:6,minIntensity:.3},
  tap_scatter_wide_flick:{perMinute:.8,spacingBars:8,minIntensity:.4},
  flick_stair:           {perMinute:.8,spacingBars:8,minIntensity:.4},
  mirror_flick_edges:    {perMinute:.6,spacingBars:8,minIntensity:.6},
  mirror_flick_touch:    {perMinute:.6,spacingBars:8,minIntensity:.5},
  hold_side_flicks:      {perMinute:.6,spacingBars:8,minIntensity:.4},
});

// --- 解析から使う物差し ---
const contextOf=audio=>{
  const timing=audio.timing,BEAT=timing.subdivisionsPerBeat,BAR=BEAT*timing.beatsPerBar;
  const onsetByGrid=new Map();
  for(const o of audio.onsets||[]){if(!Number.isFinite(o.grid)||o.grid<0)continue;const was=onsetByGrid.get(o.grid);if(!was||was.strength<o.strength)onsetByGrid.set(o.grid,o);}
  const strengths=[...onsetByGrid.values()].map(o=>Number(o.strength)||0).sort((a,b)=>a-b);
  const quantile=q=>strengths.length?strengths[Math.min(strengths.length-1,Math.floor(q*strengths.length))]:0;
  const sections=(audio.structure&&audio.structure.sections)||[];
  // 盛り上がりの順位(0〜1)。区切りの intensity を順位にする(曲ごとの音量の差に左右されない)
  const ranked=[...new Set(sections.map(s=>Number(s.intensity)||0))].sort((a,b)=>a-b);
  const rankOf=v=>ranked.length<=1?1:ranked.indexOf(v)/(ranked.length-1);
  const sectionOfBar=bar=>sections.find(s=>bar>=s.startBar&&bar<s.endBarExclusive)||null;
  const intensityOfBar=bar=>{const s=sectionOfBar(bar);return s?rankOf(Number(s.intensity)||0):0;};
  const firstBar=sections.length?sections[0].startBar:0,lastBar=sections.length?sections[sections.length-1].endBarExclusive:0;
  return {timing,BEAT,BAR,onsetByGrid,quantile,intensityOfBar,firstBar,lastBar,sustains:audio.sustains||[],durationMs:Number(audio.durationMs)||0};
};
const strengthAt=(C,grid)=>{const o=C.onsetByGrid.get(grid);return o?Number(o.strength)||0:0;};
const hasOnset=(C,grid,min=0)=>strengthAt(C,grid)>min;
// 8分の格子(拍の頭と裏)で音が続いているか
const eighthRun=(C,start,count,min)=>{for(let i=0;i<count;i++)if(!hasOnset(C,start+i*C.BEAT/2,min))return false;return true;};

// --- 型の組み立て。start(格子)から並べ、flip なら左右を写す ---
const N=(type,grid,subLane,subLaneWidth,extra={})=>({type,grid,lane:Math.floor(subLane/2),subLane,subLaneWidth,refShape:true,...extra});
const flipNote=note=>{const sub=SUB-note.subLane-note.subLaneWidth;const out={...note,subLane:sub,lane:Math.floor(sub/2)};
  if(note.flickDir==='left')out.flickDir='right';else if(note.flickDir==='right')out.flickDir='left';return out;};

// 各型: find(C,grid) … その格子から型が置けるなら {start,end,notes} を返す(end は最後に指が離れる格子)
const SHAPES={
  // 01: 長く伸びる音に、真ん中の太い長押し+終点の上フリック
  wide_hold_flick:{
    find(C,grid){
      const s=C.sustains.find(x=>x.startGrid===grid);if(!s)return null;
      const len=Math.round(Math.min(4*C.BEAT,s.grids)/2)*2;if(len<6)return null;
      if(!hasOnset(C,grid,C.quantile(.5)))return null;
      return {start:grid,end:grid+len,notes:[N('HOLD',grid,3,6,{durationGrids:len,endFlick:true})]};
    }},
  // 04: 8分の続きに、幅2レーンのタップを1レーンずつずらし、端で折り返す
  wide_stair_zigzag:{
    find(C,grid){
      if(grid%C.BEAT!==0)return null;
      const count=8;if(!eighthRun(C,grid,count,C.quantile(.2)))return null;
      const path=[8,6,4,2,0,2,4,6];
      return {start:grid,end:grid+(count-1)*C.BEAT/2,notes:path.map((sub,i)=>N('TAP',grid+i*C.BEAT/2,sub,4))};
    }},
  // 05: 片手が真ん中から外へ3段、最後の段でもう片手が反対の端を同時に
  stair_out_anchor:{
    find(C,grid){
      if(grid%C.BEAT!==0)return null;
      if(!eighthRun(C,grid,3,C.quantile(.25)))return null;
      const last=grid+C.BEAT;if(strengthAt(C,last)<C.quantile(.5))return null;
      return {start:grid,end:last,notes:[N('TAP',grid,4,2),N('TAP',grid+C.BEAT/2,2,2),N('TAP',last,0,2),N('TAP',last,9,3,{chord:true})]};
    }},
  // 07: 左右に散らしたタップ3つ(8分)→ 次の拍の強い一発を太い上フリックに。そのあと1拍は空ける
  tap_scatter_wide_flick:{
    find(C,grid){
      if(grid%C.BEAT!==C.BEAT/2)return null;
      if(!eighthRun(C,grid,3,C.quantile(.2)))return null;
      const end=grid+3*C.BEAT/2;if(strengthAt(C,end)<C.quantile(.7))return null;
      for(let g=end+1;g<=end+C.BEAT;g++)if(hasOnset(C,g,C.quantile(.6)))return null;
      return {start:grid,end,notes:[N('TAP',grid,1,3),N('TAP',grid+C.BEAT/2,7,3),N('TAP',grid+C.BEAT,4,3),N('FLICK',end,2,8)]};
    }},
  // 09: 上フリック3つを1拍ずつ斜めに
  flick_stair:{
    find(C,grid){
      if(grid%C.BEAT!==0)return null;
      for(let i=0;i<3;i++)if(strengthAt(C,grid+i*C.BEAT)<C.quantile(.45))return null;
      return {start:grid,end:grid+2*C.BEAT,notes:[N('FLICK',grid,1,3),N('FLICK',grid+C.BEAT,4,3),N('FLICK',grid+2*C.BEAT,8,3)]};
    }},
  // 03: 両端の上フリックを同時に(真ん中を空ける)
  mirror_flick_edges:{
    find(C,grid){
      if(grid%C.BEAT!==0||strengthAt(C,grid)<C.quantile(.85))return null;
      return {start:grid,end:grid,notes:[N('FLICK',grid,0,3),N('FLICK',grid,9,3,{chord:true})]};
    }},
  // 08: 真ん中で隣り合う上フリックを同時に
  mirror_flick_touch:{
    find(C,grid){
      if(grid%C.BEAT!==0||strengthAt(C,grid)<C.quantile(.8))return null;
      return {start:grid,end:grid,notes:[N('FLICK',grid,3,3),N('FLICK',grid,6,3,{chord:true})]};
    }},
  // 10: 伸びる音に片側寄りの長押し。押さえている間の拍の音に、反対の側で横フリック(外→内→外)
  hold_side_flicks:{
    find(C,grid){
      const s=C.sustains.find(x=>x.startGrid===grid);if(!s)return null;
      const len=Math.min(4*C.BEAT,Math.floor(s.grids/C.BEAT)*C.BEAT);if(len<3*C.BEAT)return null;
      const beats=[];for(let g=grid+C.BEAT;g<grid+len;g+=C.BEAT)if(hasOnset(C,g,C.quantile(.2)))beats.push(g);
      if(beats.length<2)return null;
      const dirs=['right','left','right'];
      return {start:grid,end:grid+len,notes:[N('HOLD',grid,2,3,{durationGrids:len}),
        ...beats.slice(0,3).map((g,i)=>N('FLICK',g,i%2?7:8,3,{flickDir:dirs[i]}))]};
    }},
};

// 型を置く場所を探す。返り値: [{id,start,end,notes}](start の順)。taken(start,end) が true の所は避ける
const planRefShapes=(audio,{shapes=SHAPE_IDS_TOOL,fromBar=null,toBar=null,taken=()=>false,limitScale=1,minutes=null,spacingScale=1}={})=>{
  const C=contextOf(audio);
  const lo=(fromBar??C.firstBar)*C.BAR,hi=(toBar??C.lastBar)*C.BAR;
  const playMinutes=minutes??Math.max(.5,C.durationMs/60000);
  const placed=[];
  const busy=(start,end)=>placed.some(p=>start-MARGIN_GRIDS<=p.end&&end+MARGIN_GRIDS>=p.start)||taken(start-MARGIN_GRIDS,end+MARGIN_GRIDS);
  // 強い型から順に(サビを先に取る)
  const order=[...shapes].filter(id=>SHAPES[id]).sort((a,b)=>SHAPE_RULES[b].minIntensity-SHAPE_RULES[a].minIntensity||SHAPE_IDS_TOOL.indexOf(a)-SHAPE_IDS_TOOL.indexOf(b));
  for(const id of order){
    const rule=SHAPE_RULES[id],limit=Math.max(1,Math.round(rule.perMinute*playMinutes*limitScale));
    // 候補: 置ける格子を盛り上がりの高い順・強い順に
    const cands=[];
    for(let g=Math.max(0,lo);g<hi;g++){
      const bar=Math.floor(g/C.BAR),intensity=C.intensityOfBar(bar);if(intensity<rule.minIntensity)continue;
      const built=SHAPES[id].find(C,g);if(!built||built.end>=hi)continue;
      cands.push({id,...built,score:intensity*2+strengthAt(C,g)});
    }
    cands.sort((a,b)=>b.score-a.score||a.start-b.start);
    const mine=[];
    for(const c of cands){
      if(mine.length>=limit)break;
      if(mine.some(m=>Math.abs(m.start-c.start)<rule.spacingBars*spacingScale*C.BAR))continue;
      if(busy(c.start,c.end))continue;
      mine.push(c);placed.push(c);
    }
  }
  placed.sort((a,b)=>a.start-b.start);
  // 同じ型が続くときは左右を入れ替える
  const flipCount=new Map();
  for(const p of placed){const k=flipCount.get(p.id)||0;flipCount.set(p.id,k+1);if(k%2===1)p.notes=p.notes.map(flipNote);}
  return placed.map(({id,start,end,notes})=>({id,start,end,notes}));
};

// 生成器の譜面(格子の notes)へ型を当てる。型の範囲(前後 MARGIN_GRIDS を含む)のノーツを外して型に置き換える。
// モンスターノーツ・終わりの長押し・押さえ(HOLD/SLIDE)をまたぐ所には置かない。notes は書き換えない(新しい配列を返す)
const applyRefShapes=(notes,audio,{difficulty,shapes=true}={})=>{
  const allowed=SHAPES_BY_DIFFICULTY[difficulty];if(!allowed)return {notes,placed:[]};
  const wanted=shapes===true?allowed:allowed.filter(id=>Array.isArray(shapes)&&shapes.includes(id));
  if(!wanted.length)return {notes,placed:[]};
  const endOf=n=>n.grid+(n.type==='HOLD'||n.type==='SLIDE'?Number(n.durationGrids)||((n.slidePoints&&n.slidePoints.length)?n.slidePoints[n.slidePoints.length-1].grid-n.grid:0):0);
  const fixed=notes.filter(n=>n.monsterSlot||n.endingHold||n.mirrorFlick);
  const held=notes.filter(n=>n.type==='HOLD'||n.type==='SLIDE');
  const taken=(from,to)=>fixed.some(n=>n.grid<=to&&endOf(n)>=from)
    // 型の範囲の外から伸びてくる押さえ・範囲の外まで伸びる押さえをまたがない
    ||held.some(n=>n.grid<=to&&endOf(n)>=from&&(n.grid<from||endOf(n)>to));
  const placed=planRefShapes(audio,{shapes:wanted,taken});
  if(!placed.length)return {notes,placed};
  const inside=n=>placed.some(p=>n.grid>=p.start-MARGIN_GRIDS&&n.grid<=p.end+MARGIN_GRIDS);
  const out=notes.filter(n=>!inside(n));
  for(const p of placed)for(const n of p.notes)out.push({...n});
  out.sort((a,b)=>a.grid-b.grid||(Number(a.subLane)||0)-(Number(b.subLane)||0));
  return {notes:out,placed};
};

// 格子 → 曲の時刻(ms)。速さの変わる曲(tempoWarp)は見本に使わない
const gridToMs=(audio,grid)=>audio.timing.beatZeroMs+grid*audio.timing.gridMs;
// 見本(公開しない): 型だけで作った譜面をゲームの形(ms)で返す
const sampleRuntimeNotes=(audio,options={})=>{
  const placed=planRefShapes(audio,options);
  const notes=[];
  for(const p of placed)for(const n of p.notes){
    const o={type:n.type,timeMs:Math.round(gridToMs(audio,n.grid)),lane:n.lane,subLane:n.subLane,subLaneWidth:n.subLaneWidth};
    if(n.type==='HOLD')o.endTimeMs=Math.round(gridToMs(audio,n.grid+n.durationGrids));
    if(n.endFlick)o.endFlick=true;
    if(n.flickDir)o.flickDir=n.flickDir;
    notes.push(o);
  }
  notes.sort((a,b)=>a.timeMs-b.timeMs||a.subLane-b.subLane);
  return {notes,placed:placed.map(p=>({id:p.id,fromMs:Math.round(gridToMs(audio,p.start)),toMs:Math.round(gridToMs(audio,p.end))}))};
};

module.exports={REF_SHAPE_CATALOG,SHAPE_IDS_TOOL,SHAPES_BY_DIFFICULTY,SHAPE_RULES,MARGIN_GRIDS,planRefShapes,applyRefShapes,sampleRuntimeNotes,flipNote};

if(require.main===module){
  const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
  const track=argOf('--track');
  if(!track){
    const label={tool:'出せる(この道具で足した)',existing:'もとから出せる',"missing-note":'ノーツの種類が足りない',unclear:'正体が分からない'};
    for(const s of REF_SHAPE_CATALOG)console.log(`${label[s.status].padEnd(14,'　')} ${s.id.padEnd(24)} 画${s.shots.join('・')} ${s.name}`);
    process.exit(0);
  }
  const path=require('path');
  const audio=require(path.join(__dirname,'authoring',`${track.replace(/_/g,'-')}-v3-audio.json`));
  const diff=argOf('--difficulty')||'MASTER';
  const placed=planRefShapes(audio,{shapes:SHAPES_BY_DIFFICULTY[diff]||SHAPE_IDS_TOOL});
  for(const p of placed)console.log(`${(gridToMs(audio,p.start)/1000).toFixed(2).padStart(7)}秒 ${p.id} (${p.notes.length}ノーツ)`);
  console.log(`合わせて ${placed.length}か所`);
}

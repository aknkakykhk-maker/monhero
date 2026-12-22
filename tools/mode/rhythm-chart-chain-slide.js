#!/usr/bin/env node
// 譜面を作る道具の CHAIN SLIDE(2026-12-10・MHB CHART ENGINE Rev.47・r1209-017 の決めごと)。
//
//   node tools/mode/rhythm-chart-chain-slide.js --track <曲>                 難易度ごとに、どこへ置くかを出す(書かない)
//   node tools/mode/rhythm-chart-chain-slide.js --track <曲> --difficulty MASTER
//
// 【なぜ】それまで CHAIN SLIDE は、できた譜面の短いなぞる帯を置き換える道具(rhythm-chain-slide-add.js)でしか入らず、
//   曲の聞かせ所にねらって置けなかった(社長「チェインスライド作ってから譜面生成ツールは一緒にアプデしたの？」)。
//   ここでは曲の解析(onsets・structure)から聞かせ所を探し、生成器が譜面を作る段で CHAIN SLIDE を置く。
//
// 【どこで効くか】生成器(rhythm-chart-v3-generate.js)の参考の型(rhythm-chart-ref-shapes.js)のすぐ後。
//   曲の一覧(authoring/rhythm-song-registry.json)に chainSlide を書いた曲だけ(true = 下の表どおり / ["EXPERT","MASTER","HELL"] = 書いた難易度だけ)。
//   --chain-slide / --no-chain-slide で切り替えて試せる。**書いていない曲は1音も変わらない**(配信中の曲の譜面は作り直さない・tools/mode/CLAUDE.md ⑩-2)。
//
// 【聞かせ所】どれも解析だけから決める。乱数は使わない(同じ入力なら毎回同じ)。
//   ・chorus_head … サビの頭。盛り上がりが上がった区切りの最初の小節の頭(盛り上がりの順位が上の区切り)
//   ・word_run    … 細かい言葉の並び。16分で詰まって続く音(帯の長さの中の16分の7割以上に音がある)。節がその1つ1つに乗る
//   ・climax      … 盛り上がり。盛り上がりのいちばん上の方の区切りの、拍の頭の強い一発から
//
// 【形】CHAIN SLIDE の決めごと(台帳 r1209-017 とその追記)どおり
//   ・地上だけ。長さは 0.3〜0.5 秒の16分の拍の上(r1210-013)。急な角度(r1210-005): 横の速さは「普通のスライドの上限」より速く、
//     CHAIN SLIDE の上限(ゲームの RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED)の9割以下。急にできない所には置かない
//   ・1本の斜め。3本に1本は途中で少し曲げる(r1209-023「1本斜めにとか少し曲がりがあるとか」)
//   ・節(白い板)と節ごとの判定はゲームが nodeMs から出す。nodeMs はゲームへ書き出すときに、ゲームと同じ
//     rhythmChainSlideNodeTimes で決める(rhythm-chain-slide-nodes.js)。ここでは chainSlide:true の印だけ付ける
//   ・帯の中の音は節が受け持つので、帯の範囲(前後 MARGIN_GRIDS を含む)のノーツは外す。モンスターノーツ・終わりの長押し・
//     左右対称の同時フリック・参考の型・範囲の外から伸びる押さえはまたがない
//
// 【量】易しい難易度は入れ過ぎない。EXPERT 以上で見せ場(台帳 r1210-006「入れる難易度は EXPERT 以上」・型 #9463 の量に合わせる)。
//   参考の型の CHAIN SLIDE(chain_*)も同じ本数の上限に数える。
'use strict';

const MARGIN_GRIDS=1;               // 帯の前後に空ける格子(16分1つ)
const MIN_MS=300,MAX_MS=500;        // 帯の長さ(r1210-013)
// 普通のスライドの横の速さの上限(rhythm-chain-slide-add.js と同じ。生成器の sweep)/ ゲームの CHAIN SLIDE の上限(RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED と同じ。rhythm-chart-chain-slide-check.js が突き合わせる)
const NORMAL_SPEED=Object.freeze({EASY:4,NORMAL:5,HARD:6,EXPERT:8,MASTER:10,HELL:10});
const CHAIN_MAX_SPEED=Object.freeze({EASY:6,NORMAL:8,HARD:10,EXPERT:13,MASTER:16,HELL:16});
// 難易度ごとの量。perMinute … 1分あたり / max … 1曲の上限 / minRank … 盛り上がりの順位(0〜1)の下限 / kinds … 使う聞かせ所 /
//   spacingBars … CHAIN SLIDE どうしの間(小節) / width … 帯の幅(サブレーン。12で道の幅)
const CHAIN_RULES=Object.freeze({
  EASY:  null,
  NORMAL:null,
  HARD:  {perMinute:.3,max:1, minRank:.75,kinds:['chorus_head'],                   spacingBars:16,width:4},
  EXPERT:{perMinute:1.2,max:5, minRank:.5, kinds:['chorus_head','word_run','climax'],spacingBars:6, width:4},
  MASTER:{perMinute:2,max:8,minRank:.35,kinds:['chorus_head','word_run','climax'],spacingBars:3, width:3},
  HELL:  {perMinute:2.5,max:10,minRank:.3,kinds:['chorus_head','word_run','climax'],spacingBars:3, width:3},
});
const KIND_BONUS=Object.freeze({chorus_head:3,word_run:2,climax:1.5});

const contextOf=audio=>{
  const timing=audio.timing,BEAT=timing.subdivisionsPerBeat,BAR=BEAT*timing.beatsPerBar;
  const gridMs=Number(timing.gridMs)||Number(timing.beatMs)/BEAT;
  const onsetByGrid=new Map();
  for(const o of audio.onsets||[]){if(!Number.isFinite(o.grid)||o.grid<0)continue;const was=onsetByGrid.get(o.grid);if(!was||was.strength<o.strength)onsetByGrid.set(o.grid,o);}
  const strengths=[...onsetByGrid.values()].map(o=>Number(o.strength)||0).sort((a,b)=>a-b);
  const quantile=q=>strengths.length?strengths[Math.min(strengths.length-1,Math.floor(q*strengths.length))]:0;
  const sections=(audio.structure&&audio.structure.sections)||[];
  const ranked=[...new Set(sections.map(s=>Number(s.intensity)||0))].sort((a,b)=>a-b);
  const rankOf=v=>ranked.length<=1?1:ranked.indexOf(v)/(ranked.length-1);
  const sectionOfBar=bar=>sections.find(s=>bar>=s.startBar&&bar<s.endBarExclusive)||null;
  const rankOfBar=bar=>{const s=sectionOfBar(bar);return s?rankOf(Number(s.intensity)||0):0;};
  return {timing,BEAT,BAR,gridMs,onsetByGrid,quantile,sections,rankOf,rankOfBar,durationMs:Number(audio.durationMs)||0};
};
const strengthAt=(C,g)=>{const o=C.onsetByGrid.get(g);return o?Number(o.strength)||0:0;};
const fillOf=(C,g,len)=>{let n=0;for(let i=0;i<len;i++)if(strengthAt(C,g+i)>0)n++;return n;};

// 帯の長さ(格子)の候補。16分(格子1つ)の倍数で 0.3〜0.5 秒。長い方から
const lengthsOf=C=>{const out=[];for(let L=1;L*C.gridMs<=MAX_MS+1;L++)if(L*C.gridMs>=MIN_MS-1)out.push(L);return out.reverse();};

// 聞かせ所の候補: [{kind,grid,score}]
const findSpots=(C,rule)=>{
  const out=[],lens=lengthsOf(C);if(!lens.length)return out;
  const L=lens[lens.length-1];       // いちばん短い長さで音の詰まりを見る
  const q3=C.quantile(.3),q75=C.quantile(.75);
  if(rule.kinds.includes('chorus_head'))
    C.sections.forEach((s,i)=>{
      const rank=C.rankOf(Number(s.intensity)||0),prev=i>0?C.rankOf(Number(C.sections[i-1].intensity)||0):-1;
      if(rank<Math.max(rule.minRank,.6)||rank<=prev)return;
      // 小節の頭か、そのすぐ後(8分まで)の音のある所
      for(let d=0;d<=C.BEAT/2;d++){const g=s.startBar*C.BAR+d;if(strengthAt(C,g)>q3){out.push({kind:'chorus_head',grid:g,score:KIND_BONUS.chorus_head+rank*2+strengthAt(C,g)});break;}}
    });
  for(const s of C.sections){
    const rank=C.rankOf(Number(s.intensity)||0);if(rank<rule.minRank)continue;
    for(let g=s.startBar*C.BAR;g<s.endBarExclusive*C.BAR;g++){
      if(g%(C.BEAT/2)!==0)continue;   // 8分の上から
      const st=strengthAt(C,g);
      if(rule.kinds.includes('word_run')&&st>q3&&fillOf(C,g,L+1)>=Math.ceil(.7*(L+1)))
        out.push({kind:'word_run',grid:g,score:KIND_BONUS.word_run+rank*2+st+fillOf(C,g,L+1)/(L+1)});
      if(rule.kinds.includes('climax')&&rank>=.8&&g%C.BEAT===0&&st>=q75&&fillOf(C,g+1,L-1)>=Math.ceil((L-1)/2))
        out.push({kind:'climax',grid:g,score:KIND_BONUS.climax+rank*2+st});
    }
  }
  out.sort((a,b)=>b.score-a.score||a.grid-b.grid);
  return out;
};

const isHeld=n=>n.type==='HOLD'||n.type==='SLIDE';
const endOf=n=>n.grid+(isHeld(n)?(Number(n.durationGrids)||((n.slidePoints&&n.slidePoints.length)?n.slidePoints[n.slidePoints.length-1].grid-n.grid:0)):0);
// ノーツの真ん中(レーン)。SLIDE は終わりの点、HOLD は(細る帯は終わりの)幅の真ん中
const centerAtEnd=n=>{
  if(n.type==='SLIDE'&&n.slidePoints&&n.slidePoints.length)return Number(n.slidePoints[n.slidePoints.length-1].lane)+.5;
  if(n.type==='HOLD'&&Array.isArray(n.holdPoints)&&n.holdPoints.length){const p=n.holdPoints[n.holdPoints.length-1];return (p.subLane+p.subLaneWidth/2)/2;}
  return (Number(n.subLane)+Number(n.subLaneWidth)/2)/2;
};
const centerAtStart=n=>n.type==='SLIDE'&&n.slidePoints&&n.slidePoints.length?Number(n.slidePoints[0].lane)+.5:(Number(n.subLane)+Number(n.subLaneWidth)/2)/2;

// 1本の CHAIN SLIDE を組み立てる。from/to は帯の真ん中(レーン)。bend なら途中で少し曲げる
const buildChain=(grid,len,from,to,width,bend)=>{
  const pts=[[0,from]];
  if(bend&&len>=4){const mid=Math.round(len/2),lin=from+(to-from)*mid/len,dir=to>from?1:-1;pts.push([mid,lin+dir*.5]);}
  pts.push([len,to]);
  const slidePoints=pts.map(([dg,c])=>({grid:grid+dg,lane:Math.round((c-.5)*100)/100,subLaneWidth:width}));
  const sub=Math.max(0,Math.round(from*2-width/2));
  return {type:'SLIDE',grid,lane:slidePoints[0].lane,subLane:sub,subLaneWidth:width,durationGrids:len,slidePoints,
    endLane:slidePoints[slidePoints.length-1].lane,chainSlide:true,chainSpot:true};
};
// 曲がりを入れた帯でも、どの区間も上限を超えないか
const maxSegSpeed=(note,gridMs)=>{let m=0;const q=note.slidePoints;for(let i=1;i<q.length;i++){const dt=(q[i].grid-q[i-1].grid)*gridMs/1000;if(dt>0)m=Math.max(m,Math.abs(q[i].lane-q[i-1].lane)/dt);}return m;};

// 置く所と形を決める。notes は格子の譜面(書き換えない)。返り値 {notes, placed:[{kind,grid,len,speed}]}
const applyChainSlides=(notes,audio,{difficulty,laneCount=6,difficulties=null,shapes=null,scale=1}={})=>{
  const D=String(difficulty||'').toUpperCase(),rule=CHAIN_RULES[D];
  if(!rule||(Array.isArray(difficulties)&&!difficulties.map(x=>String(x).toUpperCase()).includes(D)))return {notes,placed:[]};
  const C=contextOf(audio),lens=lengthsOf(C);if(!lens.length)return {notes,placed:[]};
  const need=NORMAL_SPEED[D]+.25,cap=CHAIN_MAX_SPEED[D]*.9,half=rule.width/4;
  const lo=half,hi=laneCount-half;                 // 帯の真ん中が動ける範囲(レーン)
  const minutes=Math.max(.5,C.durationMs/60000);
  const already=notes.filter(n=>n.chainSlide).length;
  // scale … 曲の一覧の chainSlideScale(2026-12-21・DEINOS PHAINEIN・社長「チェインスライドが無いから、もっと増やしたい」)。1分あたりの量だけを掛ける。1曲の上限(max)は変えない
  const per=rule.perMinute*(Number.isFinite(Number(scale))&&Number(scale)>=1&&Number(scale)<=3?Number(scale):1);
  const limit=Math.max(0,Math.min(rule.max,Math.round(per*minutes))-already);
  if(!limit)return {notes,placed:[]};
  const fixed=notes.filter(n=>n.monsterSlot||n.endingHold||n.mirrorFlick||n.refShape);
  const held=notes.filter(isHeld);
  const lastGrid=notes.length?notes.reduce((m,n)=>Math.max(m,endOf(n)),0):Math.floor((C.durationMs-C.timing.beatZeroMs)/C.gridMs);
  const blocked=(from,to)=>fixed.some(n=>n.grid<=to&&endOf(n)>=from)
    ||held.some(n=>n.grid<=to&&endOf(n)>=from&&(n.grid<from||endOf(n)>to));
  const spacing=rule.spacingBars*C.BAR;
  const placed=[],chainGrids=notes.filter(n=>n.chainSlide).map(n=>n.grid);
  let removed=new Set(),flip=0;
  // 形の語彙(Rev.48・rhythm-chart-chain-shapes.js)。shapes を渡したときだけ。渡さなければ下の Rev.47 の道を1音も変えずに通る
  const SH=shapes?require('./rhythm-chart-chain-shapes.js'):null,shapeIds=SH?SH.shapesFor(shapes,D):null;
  const used=new Map();
  for(const spot of findSpots(C,rule)){
    if(shapeIds&&shapeIds.length){
      if(placed.length>=limit)break;
      const g=spot.grid;
      if(g<C.BAR||g>=lastGrid-C.BAR)continue;
      if(chainGrids.some(x=>Math.abs(x-g)<spacing))continue;
      const prev=[...notes].filter(n=>!removed.has(n)&&endOf(n)<g-MARGIN_GRIDS).sort((a,b)=>endOf(b)-endOf(a))[0];
      const here=prev?centerAtEnd(prev):laneCount/2;
      const dir=here<laneCount/2?1:here>laneCount/2?-1:(flip%2?-1:1);
      const variant=SH.hashOf(D,g,flip)%6;
      for(const id of SH.orderShapes(shapeIds,spot.kind,used,placed.map(p=>({grid:p.grid,shape:p.shape})),g)){
        // 折れのある形の急さは「普通のスライドの上限」より速いこと(1本の斜めは Rev.47 と同じ +0.25)
        const b=SH.buildShape(id,{C,D,g,need:id==='line'?need:NORMAL_SPEED[D],cap,width:rule.width,laneCount,here,dir,variant});
        if(!b)continue;
        const from=g-MARGIN_GRIDS,to=g+b.len+MARGIN_GRIDS;
        if(blocked(from,to))continue;
        const chains=b.chains.map(c=>SH.chainNote(g,c.points,c.width,id));
        if(SH.shapeProblems(chains,{D,gridMs:C.gridMs,need:id==='line'?need:NORMAL_SPEED[D],cap,laneCount,steep:b.steep,wave:!!b.wave}).length)continue;
        // 次のノーツへ届くか(帯の終わりのどれかから、普通の速さの上限 × 1.2 まで)
        const next=notes.filter(n=>!removed.has(n)&&n.grid>to).sort((a,c)=>a.grid-c.grid)[0];
        if(next){const dt=(next.grid-(g+b.len))*C.gridMs/1000;
          const near=Math.min(...chains.map(c=>Math.abs(centerAtStart(next)-(Number(c.slidePoints[c.slidePoints.length-1].lane)+.5))));
          if(dt<.5&&near/Math.max(dt,.05)>NORMAL_SPEED[D]*1.2)continue;}
        for(const n of notes)if(n.grid>=from&&n.grid<=to)removed.add(n);
        const all=[...chains,...b.extras.map(x=>({...x,chainSpot:true}))];
        placed.push({kind:spot.kind,shape:id,grid:g,len:b.len,dir,speed:Math.round(Math.max(...chains.map(c=>maxSegSpeed(c,C.gridMs)))*10)/10,turns:Math.max(...chains.map(SH.turnsOf)),note:all});
        used.set(id,(used.get(id)||0)+1);chainGrids.push(g);flip++;
        break;
      }
      continue;
    }
    if(placed.length>=limit)break;
    const g=spot.grid;
    if(g<C.BAR||g>=lastGrid-C.BAR)continue;       // 曲の始まりの1小節・終わりの1小節には置かない
    if(chainGrids.some(x=>Math.abs(x-g)<spacing))continue;
    for(const len of lens){
      const from=g-MARGIN_GRIDS,to=g+len+MARGIN_GRIDS;
      if(blocked(from,to))continue;
      const T=len*C.gridMs/1000,dist=Math.min(hi-lo,Math.round(((need+cap)/2)*T*4)/4);
      if(dist/T<need)continue;                     // この長さでは急にできない(もっと短い長さへ)
      // 始まりは、前のノーツの指の位置の近く。動く向きは広い側へ(続くときは交互)
      const prev=[...notes].filter(n=>!removed.has(n)&&endOf(n)<from).sort((a,b)=>endOf(b)-endOf(a))[0];
      const here=prev?centerAtEnd(prev):laneCount/2;
      let dir=here<laneCount/2?1:here>laneCount/2?-1:(flip%2?-1:1);
      if(placed.length&&placed[placed.length-1].dir===dir&&Math.abs(here-laneCount/2)<.75)dir=-dir;
      let start=Math.max(lo,Math.min(hi,here-dir*.5));
      if(dir>0&&start+dist>hi)start=hi-dist;if(dir<0&&start-dist<lo)start=lo+dist;
      const chain=buildChain(g,len,start,start+dir*dist,rule.width,(placed.length+flip)%3===2);
      const sp=maxSegSpeed(chain,C.gridMs);
      if(sp>cap+1e-6||sp<need-1e-6){
        const straight=buildChain(g,len,start,start+dir*dist,rule.width,false);
        if(maxSegSpeed(straight,C.gridMs)>cap+1e-6)continue;
        Object.assign(chain,straight);
      }
      // 次のノーツへ届くか(帯の終わりから 0.5 秒以内のノーツへ、普通の速さの上限 × 1.2 まで)
      const next=notes.filter(n=>!removed.has(n)&&n.grid>to).sort((a,b)=>a.grid-b.grid)[0];
      const endC=Number(chain.slidePoints[chain.slidePoints.length-1].lane)+.5;
      if(next){const dt=(next.grid-(g+len))*C.gridMs/1000;if(dt<.5&&Math.abs(centerAtStart(next)-endC)/Math.max(dt,.05)>NORMAL_SPEED[D]*1.2)continue;}
      for(const n of notes)if(n.grid>=from&&n.grid<=to)removed.add(n);
      chain._kind=spot.kind;
      placed.push({kind:spot.kind,grid:g,len,dir,speed:Math.round(maxSegSpeed(chain,C.gridMs)*10)/10,note:chain});
      chainGrids.push(g);flip++;
      break;
    }
  }
  if(!placed.length)return {notes,placed};
  const out=notes.filter(n=>!removed.has(n));
  for(const p of placed){if(Array.isArray(p.note)){out.push(...p.note);continue;}const {_kind,...n}=p.note;out.push(n);}
  out.sort((a,b)=>a.grid-b.grid||(Number(a.subLane)||0)-(Number(b.subLane)||0));
  return {notes:out,placed:placed.map(({note,...p})=>p).sort((a,b)=>a.grid-b.grid)};
};

// 曲の一覧の chainSlide の値 → 生成器の設定(false / true / 難易度の並び)
const chainSlideOption=value=>value===true?true:Array.isArray(value)&&value.length?value.map(x=>String(x).toUpperCase()):false;

module.exports={CHAIN_RULES,NORMAL_SPEED,CHAIN_MAX_SPEED,MIN_MS,MAX_MS,MARGIN_GRIDS,applyChainSlides,findSpots,lengthsOf,contextOf,chainSlideOption};

if(require.main===module){
  const path=require('path'),fs=require('fs');
  const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
  const track=argOf('--track');
  if(!track){console.error('--track <曲> が要る');process.exit(2);}
  const audio=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring',`${track.replace(/_/g,'-')}-v3-audio.json`),'utf8'));
  const C=contextOf(audio),ms=g=>C.timing.beatZeroMs+g*C.gridMs;
  const diffs=argOf('--difficulty')?[argOf('--difficulty').toUpperCase()]:Object.keys(CHAIN_RULES);
  for(const d of diffs){
    if(!CHAIN_RULES[d]){console.log(`${d}: 置かない`);continue;}
    // 譜面の無い所へ置いたときの見込み(生成器の中では、ほかのノーツ・型との兼ね合いで減る)
    const res=applyChainSlides([],audio,{difficulty:d});
    console.log(`${d}: ${res.placed.length}本`+res.placed.map(p=>`\n  ${(ms(p.grid)/1000).toFixed(2).padStart(7)}秒 ${p.kind.padEnd(11)} ${Math.round(p.len*C.gridMs)}ms 横の速さ ${p.speed}`).join(''));
  }
}

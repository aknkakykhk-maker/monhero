// 場面と曲調で譜面の「顔」を変える(2026-12-22 社長「とにかく曲調や場面にあわせてバリエーションを」)。
//
// 【場面】曲の区切りとサビ(rhythm-chart-chorus.js)と、楽器ごとに分けた音の大きさから、小節ごとに決める。
//   intro 前奏 / verse Aメロ / bridge Bメロ / build 盛り上がる前 / chorus サビ / inter 間奏 / drop 落ちサビ / final 最後のサビ / outro 終わり
// 【顔】場面ごとに ①量 ②種類の割り振り(長押し・ゆったりしたスライド・同時押し・フリック) ③主役の動き(階段・左右交互・行き来・折り返し) ④動きの大きさ を変える。
// 【曲調】rock 激しいロック / electro 電子音 / ballad バラード / folk 民族調 / cute かわいい / pop ふつう。顔の強弱と好みの形に掛ける。
//   自動の見立ては目安。人が決めるときは chart-make-v2.js --style <名前>
// 新しい種類のノーツ・判定は足さない。音の無い所へは置かない(足すのは、鳴っている音の同時押しの相方だけ)。乱数は使わない。
'use strict';
const {chorusScores}=require('./rhythm-chart-chorus.js');
const SCENES=Object.freeze({
  //      名前          量    長押し 同時  フリック 動き  好みの形(引くほど選ばれる)
  intro: {name:'前奏',       rate:.85,hold:1.1,chord:.4,flick:.5, move:-.1, shape:{turn:-.3,trill:-.1},lead:'折り返し'},
  verse: {name:'Aメロ',      rate:.82,hold:1.7,chord:.2,flick:.25,move:-.2, shape:{turn:-.4,stair:-.1,trill:.25,alternate:.3},lead:'長押しとスライド'},
  bridge:{name:'Bメロ',      rate:.95,hold:1.1,chord:.5,flick:.5, move:0,   shape:{turn:-.35,trill:-.1},lead:'折り返し'},
  build: {name:'盛り上がる前',rate:1.25, hold:.2, chord:.2,flick:.3, move:0,   shape:{stair:-1.1,turn:.2,trill:.15,alternate:.35},lead:'階段'},
  chorus:{name:'サビ',       rate:1.18,hold:.6, chord:1.5,flick:1.3,move:.2,  shape:{alternate:-.4,trill:-.05,stair:.1},lead:'左右の大きい動きと同時押し'},
  inter: {name:'間奏',       rate:1.0, hold:.3, chord:.7,flick:.9, move:0,   shape:{trill:-.45,alternate:-.15,turn:.1},lead:'楽器のフレーズの連打'},
  drop:  {name:'落ちサビ',    rate:.5, hold:2.4,chord:0, flick:0,  move:-.3, shape:{turn:-.3,trill:.4},lead:'歌だけの長押し'},
  final: {name:'最後のサビ',  rate:1.32,hold:.6, chord:2.0,flick:1.8,move:.4,  shape:{alternate:-.45,stair:-.15},lead:'いちばん大きい動きと同時押し'},
  outro: {name:'終わり',      rate:.72,hold:1.4,chord:.6,flick:.8, move:-.1, shape:{turn:-.2,stair:-.2},lead:'長押し'}});
const STYLES=Object.freeze({
  rock:   {name:'激しいロック',hold:.8, slide:.7,chord:1.35,flick:1.0,move:.05, contrast:1.0,shape:{alternate:-.25,trill:.05}},
  electro:{name:'電子音',     hold:.45,slide:.6,chord:.8, flick:1.25,move:0,   contrast:1.15,shape:{trill:-.3,stair:-.35,turn:.1}},
  ballad: {name:'バラード',    hold:1.9,slide:2.1,chord:.55,flick:.35,move:-.15,contrast:1.15,shape:{turn:-.3,alternate:.3,trill:.3}},
  folk:   {name:'民族調',     hold:1.1,slide:1.4,chord:.6, flick:.6, move:.05, contrast:1.1,shape:{stair:-.4,turn:-.35,alternate:.15}},
  cute:   {name:'かわいい曲',  hold:.6, slide:.8,chord:.9, flick:1.7,move:.1,  contrast:1.0,shape:{trill:-.35,turn:-.1}},
  pop:    {name:'ふつう',     hold:1,  slide:1, chord:1,  flick:1,  move:0,   contrast:1,  shape:{}}});

const levelOf=(stems,part,a,b)=>{const l=stems.level[part],i=Math.max(0,Math.floor(a/stems.levelStepMs)),j=Math.min(l.length,Math.ceil(b/stems.levelStepMs));let s=0;for(let k=i;k<j;k++)s+=l[k];return j>i?s/(j-i):0;};
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[b.length>>1]:0;};

// 同じフレーズの小節を見つける。小節を4拍に分け、歌・旋律・和音・ベースの高さの種類(12音)の並びを比べる。
//   4小節続けて似ている所だけを認める(1小節だけの偶然を拾わない)。返り値: 小節 → 前にある、いちばん似た小節
const phraseTwins=(audio,stems)=>{
  const bars=audio.structure.bars,n=bars.length,vec=bars.map(b=>{const v=new Float64Array(48),add=(ms,m,w)=>{if(ms<b.startMs-30||ms>=b.endMs-30)return;v[Math.min(3,Math.floor((ms-b.startMs+30)/(b.endMs-b.startMs)*4))*12+m%12]+=w;};
    for(const c of stems.chord)add(c[0],c[1],1);for(const c of stems.vocal)add(c[0],c[2],1.5);for(const c of stems.bass)add(c[0],c[2],1.5);const s=Math.hypot(...v)||1;return v.map(x=>x/s);});
  const sim=(i,j)=>{let s=0;for(let k=0;k<48;k++)s+=vec[i][k]*vec[j][k];return s;},all=[];for(let i=0;i<n;i++)for(let j=0;j+4<=i;j++)all.push(sim(i,j));all.sort((x,y)=>x-y);
  const line=Math.max(.66,Math.min(.8,all.length?all[Math.floor(all.length*.96)]:1)),best=new Map();
  for(let i=0;i+4<=n;i++)for(let j=0;j+4<=i;j++){let s=0;for(let k=0;k<4;k++)s+=sim(i+k,j+k);s/=4;if(s<line)continue;for(let k=0;k<4;k++){const b=bars[i+k].bar,p=best.get(b);if(!p||s>p.score)best.set(b,{bar:bars[j+k].bar,score:Math.round(s*100)/100});}}
  return best;};

const sceneMap=(audio,layers,stems,twins=new Map(),unsure=null)=>{
  // unsure … 見分けの境目に近い小節 → 理由(道具の出力に「自信なし」と出す)
  const doubt=(from,to,why)=>{if(unsure)for(let b=from;b<to;b++)unsure.set(b,why);},near=(v,line,room=.15)=>Math.abs(v-line)<=Math.max(.02,Math.abs(line)*room);
  const bars=audio.structure.bars,sections=chorusScores(audio,layers).sections,f=new Map(bars.map(b=>[b.bar,{v:levelOf(stems,'vocals',b.startMs,b.endMs),d:levelOf(stems,'drums',b.startMs,b.endMs),e:b.intensity}]));
  const vMid=median([...f.values()].map(x=>x.v)),dMid=median([...f.values()].map(x=>x.d)),eMax=Math.max(...bars.map(b=>b.intensity),.01),by=new Map();
  const mean=(from,to,k)=>{let s=0,n=0;for(let b=from;b<to;b++)if(f.has(b)){s+=f.get(b)[k];n++;}return n?s/n:0;};
  const vocalSong=vMid>=.12;let sung=false,choruses=0;const chorusList=sections.filter(s=>s.chorus);
  sections.forEach((s,i)=>{
    for(let u=s.startBar;u<s.endBarExclusive;u+=4){const to=Math.min(s.endBarExclusive,u+4),v=mean(u,to,'v'),d=mean(u,to,'d'),e=mean(u,to,'e');let k;
      const sings=vocalSong&&v>=vMid*.6;
      if(s.chorus){k=chorusList.length>1&&s===chorusList[chorusList.length-1]?'final':'chorus';
        // サビとされた長い区切りの中でも、頭のほうが静かなら、そこはまだ手前
        if(s.bars>=16&&u<s.startBar+s.bars*.5&&e<mean(s.startBar,s.endBarExclusive,'e')*.82)k='bridge';}
      else if((!sung&&!sings&&i<=1)||(i===0&&u-s.startBar<8))k='intro';
      else if(i===sections.length-1&&e<eMax*.45)k='outro';
      else if(choruses&&d<dMid*.6&&(sings||!vocalSong)&&e<eMax*.6)k='drop';
      else if(vocalSong&&!sings)k='inter';
      else if(!vocalSong)k=e<eMax*.35?'verse':'inter';
      else k=e<eMax*.42?'verse':'bridge';
      if(vocalSong&&near(v,vMid*.6))doubt(u,to,'歌があるかどうかの境目');
      if(k==='drop')doubt(u,to,!vocalSong||near(d,dMid*.6)?'太鼓が抜けたかどうかの境目・歌の無い曲':'落ちサビは静かなつなぎと見分けにくい');
      else if((k==='verse'||k==='bridge')&&near(e,eMax*.42,.12))doubt(u,to,'Aメロと Bメロの境目');
      else if(k==='outro'&&near(e,eMax*.45,.12))doubt(u,to,'終わりかどうかの境目');
      if(s.chorus&&s.score<.8)doubt(u,to,'サビの点数が低い');if(!s.chorus&&s.score>=.68)doubt(u,to,'サビに近い点数');
      if(sings)sung=true;for(let b=u;b<to;b++)by.set(b,k);}
    if(s.chorus)choruses++;});
  // サビと同じフレーズがサビと同じくらいの大きさで鳴っていれば、そこもサビ(砂漠: 1分53秒ごろの2回目のサビを Bメロ・盛り上がる前と見ていた)
  {const big=k=>k==='chorus'||k==='final',keys=[...by.keys()].sort((x,y)=>x-y),e=b=>f.has(b)?f.get(b).e:0,hit=new Set();
    for(const [b,t] of twins)for(const [x,y] of [[b,t.bar],[t.bar,b]])if(!big(by.get(x))&&by.get(x)!=='intro'&&big(by.get(y))&&e(x)>=eMax*.5&&e(x)>=e(y)*.75)hit.add(x);
    for(const b of keys)if(hit.has(b)&&(hit.has(b-1)||hit.has(b+1)||big(by.get(b-1))||big(by.get(b+1)))){by.set(b,'chorus');doubt(b,b+1,'同じフレーズなのでサビと見た');}
    // サビに挟まれた1小節だけの別の場面はサビに含める。いちばん後ろのひと続きのサビを「最後のサビ」にする
    for(const b of keys)if(!big(by.get(b))&&big(by.get(b-1))&&big(by.get(b+1)))by.set(b,'chorus');
    const runs=[];for(const b of keys)if(big(by.get(b))){const r=runs[runs.length-1];if(r&&b-r[r.length-1]<=1)r.push(b);else runs.push([b]);}
    const long=runs.filter(r=>r.length>=4),last=long[long.length-1];for(const r of runs)for(const b of r)by.set(b,long.length>1&&r[0]>=last[0]?'final':'chorus');}
  // 盛り上がる前: サビの直前(手前の区切りの長さの半分・4小節まで)。曲の頭のサビと、落ちサビの前には作らない
  const order=[...by.keys()].sort((a,b)=>a-b),big=k=>k==='chorus'||k==='final';
  order.forEach((b,i)=>{if(!big(by.get(b))||i===0||big(by.get(order[i-1])))return;let n=0,k=by.get(order[i-1]),j=i-1;while(j-n>=0&&by.get(order[j-n])===k)n++;const len=Math.min(4,Math.floor(n/2)||(n>=2?1:0));for(let x=0;x<len;x++)by.set(order[j-x],'build');});
  return by;};

// 曲調の見立て(目安)。分けた音の大きさの割合・速さ・旋律の細かさから
const styleOf=(audio,stems)=>{
  const end=stems.durationMs,l=Object.fromEntries(['drums','bass','other','vocals'].map(p=>[p,levelOf(stems,p,0,end)])),sum=l.drums+l.bass+l.other+l.vocals||1,bpm=audio.timing.bpm;
  const share=k=>l[k]/sum,snares=stems.drums.filter(d=>d[1].includes('snare')&&d[2]>.2).length/(end/1000),orn=stems.lead.filter(n=>n[1]-n[0]<160).length/(end/1000);
  const facts={bpm,vocal:share('vocals'),drums:share('drums'),other:share('other'),snaresPerSec:snares,shortLeadPerSec:orn};
  let id='pop';if(share('vocals')<.2)id=share('drums')>=.3?'electro':'folk';else if(bpm<=125)id=share('drums')<.2&&orn>=3?'folk':'ballad';else if(bpm>=150&&share('drums')>=.12)id='rock';
  return {id,auto:true,facts:Object.fromEntries(Object.entries(facts).map(([k,v])=>[k,Math.round(v*100)/100]))};};

// 人が決めた場面の並び(曲の一覧の scenesByHand:[[始まりms,'chorus'],…]・2026-12-28 Kanon)。歌詞と歌の時刻が分かっている曲で、自動の見立てが違うときだけ書く。書いていない曲は自動のまま
//   解析の小節は1つのテンポの格子なので、拍のずれの曲線・つなぎ目がある曲は、ずれを足した本当の時刻で比べる(小節の真ん中がどの場面に入るか)
const handScenes=(audio,list)=>{const {tempoWarpForRevision}=require('./rhythm-chart-tempo-warp.js'),{CHART_REVISION_LATEST}=require('./rhythm-chart-v3-revision.js'),t=audio.timing,g=t.gridMs||t.beatMs/t.subdivisionsPerBeat,w=tempoWarpForRevision(CHART_REVISION_LATEST,audio);
  for(const [ms,k] of list)if(!Number.isFinite(ms)||!SCENES[k])throw new Error(`scenesByHand の場面の名前: ${Object.keys(SCENES).join(' / ')}`);
  return new Map(audio.structure.bars.map(b=>{const mid=(b.startMs+b.endMs)/2,at=mid+(w.active?w.at(Math.round((mid-t.beatZeroMs)/g)):0);let k=list[0][1];for(const [ms,name] of list)if(at>=ms)k=name;return [b.bar,k];}));};
const scenesFor=(audio,layers,stems,{style=null,hand=null}={})=>{const twins=phraseTwins(audio,stems),unsure=new Map(),by=hand&&hand.length?handScenes(audio,hand):sceneMap(audio,layers,stems,twins,unsure),st=style?{id:style,auto:false}:styleOf(audio,stems);if(!STYLES[st.id])throw new Error(`曲調の名前: ${Object.keys(STYLES).join(' / ')}`);
  return {style:st,byBar:Object.fromEntries(by),twins:Object.fromEntries([...twins].map(([b,t])=>[b,t.bar])),unsure:Object.fromEntries(unsure)};};
// 場面の並びを、時刻と自信つきの行にする(道具の出力・人が曲を聴いて確かめる用)
const sceneLines=audio=>{const out=[];for(const b of audio.structure.bars){const k=audio.scenes.byBar[b.bar],w=(audio.scenes.unsure||{})[b.bar],l=out[out.length-1];if(l&&l.k===k){l.to=b.endMs;if(w)l.why.add(w);}else out.push({k,from:b.startMs,to:b.endMs,why:new Set(w?[w]:[])});}
  const t=ms=>`${Math.floor(ms/60000)}:${String(Math.round(ms%60000/1000)).padStart(2,'0')}`;return out.map(l=>`${t(l.from)}〜${t(l.to)} ${SCENES[l.k].name}${l.why.size?`  ← 自信なし(${[...l.why].join('・')})`:''}`);};
const faceAt=(scenes,bar)=>{const s=SCENES[scenes.byBar[bar]]||SCENES.bridge,t=STYLES[scenes.style.id],mix=(a,b)=>{const o={...a};for(const [k,v] of Object.entries(b))o[k]=(o[k]||0)+v;return o;};
  return {scene:scenes.byBar[bar]||'bridge',rate:Math.max(.35,1+(s.rate-1)*t.contrast),hold:s.hold*t.hold,slide:s.hold*t.slide,chord:s.chord*t.chord,flick:s.flick*t.flick,move:s.move+t.move,shape:mix(s.shape,t.shape)};};

// 種類の割り振り。生成器の譜面を、場面の顔に合わせて直す(自動修正の前に通す)
const FLAGGED=['heldPair','monsterSlot','mirrorFlick','doubleSlide','chordRun','refShape','chainSpot','chainSlide','sweep','glideSlide'];
// minNotes … この難易度の下限(いまのツールの譜面のノーツ数から決める)。EASY・NORMAL が、長押しと静かな場面で減りすぎないため
const applyFaces=(chart,audio,{minNotes=0}={})=>{
  const scenes=audio.scenes;if(!scenes)return chart;audio=require('./rhythm-chart-v3-onsets.js').facesAudio(audio);
  const t=audio.timing,SUB=t.subdivisionsPerBeat,BAR=SUB*t.beatsPerBar,gridMs=t.gridMs||t.beatMs/SUB,level=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'].indexOf(chart.difficulty);
  const onset=new Map(audio.onsets.map(o=>[o.grid,o])),plain=n=>!FLAGGED.some(f=>n[f]),bandEnd=n=>n.grid+(n.durationGrids||0),counts={floor:0,thinned:0,filled:0,build:0,final:0,hold:0,slide:0,bandOff:0,gave:0,flickOn:0,flickOff:0,chordOn:0,chordOff:0};
  let notes=chart.notes.slice().sort((a,b)=>a.grid-b.grid||(a.subLane||0)-(b.subLane||0));
  const startsAt=()=>{const m=new Map();for(const n of notes){if(!m.has(n.grid))m.set(n.grid,[]);m.get(n.grid).push(n);}return m;};
  const held=(g,skip)=>notes.some(n=>n!==skip&&n.durationGrids&&n.grid<g&&bandEnd(n)>=g);
  // 旋律が途切れずに鳴っている長さ(格子)。歌は1音ずつが短くても、言葉がつながっていれば押さえていられる
  const sounding=new Set((audio.pitchCurve||[]).filter(p=>p.hz>0).map(p=>p.grid)),flow=g=>{let k=0;while(sounding.has(g+k+1)&&k<BAR)k++;return k+1;};
  const bars=[...new Set(notes.map(n=>Math.floor(n.grid/BAR)))].sort((a,b)=>a-b);
  // 貸し借り(owe)は場面の中だけで数える。場面が変わったら0から(前の場面の余りで、次の場面の顔がぼやけないように)
  const fresh=b=>bars.indexOf(b)===0||scenes.byBar[b]!==scenes.byBar[bars[bars.indexOf(b)-1]];
  // ⓪ 盛り上がる前は、鳴っている音を細かく拾って連ね、階段でためる。後ろの小節ほど細かく(HARD から。NORMAL は拍の頭だけ・EASY は足さない)
  const buildBars=Object.keys(scenes.byBar).map(Number).filter(b=>scenes.byBar[b]==='build').sort((a,b)=>a-b);
  for(const b of level>=1?buildBars:[]){let left=0;while(scenes.byBar[b+left+1]==='build')left++;
    const fine=level>=3&&left===0?Math.max(1,SUB/4):SUB/2,step=level===1||level===2&&left>0?SUB:gridMs*fine<78?fine*2:fine,at=startsAt();
    for(let g=b*BAR;g<(b+1)*BAR;g+=step){const o=onset.get(g);
      // 小節の後ろ半分だけを細かく。前半と、最後でない小節は半拍ずつ
      if(step<SUB/2&&g-b*BAR<BAR/2&&(g%(SUB/2)))continue;
      if(!o||o.strength<.25||at.has(g)||held(g)||at.has(g-1)&&gridMs<78||at.has(g+1)&&gridMs<78)continue;
      const before=notes.filter(n=>n.grid<g).pop(),w=level<=2?3:2,sub=before&&before.subLane!=null?before.subLane:5;
      const n={type:'TAP',grid:g,subLane:Math.max(0,Math.min(12-w,sub)),subLaneWidth:w,sourceStrength:o.strength,sourcePeakOffsetMs:o.gridOffsetMs,sourceCharacter:o.character,buildUp:true};n.lane=Math.floor(n.subLane/2);
      notes.push(n);notes.sort((x,y)=>x.grid-y.grid||(x.subLane||0)-(y.subLane||0));at.set(g,[n]);counts.build++;}}
  // ⓪-2 最後のサビは、1回目のサビより多く(1割増しまで)。鳴っているのに拾っていない音を、強い順に小節へ均等に足す
  {const bar=k=>Object.keys(scenes.byBar).map(Number).filter(b=>scenes.byBar[b]===k&&bars.includes(b)),per=l=>l.length?notes.filter(n=>l.includes(Math.floor(n.grid/BAR))).length/l.length:0,A=bar('chorus'),Z=bar('final'),step=level<=1?SUB:level===2?SUB/2:gridMs>=78?1:SUB/2;
    if(A.length&&Z.length){let need=Math.round((per(A)*(level<=1?1.02:level===2?1.04:1.1)-per(Z))*Z.length);
      const near=g=>{const at=startsAt(),r=Math.max(1,Math.ceil((level<=1?300:level===2?150:78)/gridMs));for(let k=-r+1;k<r;k++)if(at.has(g+k))return true;return false;};
      const pool=Z.map(b=>audio.onsets.filter(o=>Math.floor(o.grid/BAR)===b&&o.grid%step===0&&o.strength>=.3).sort((x,y)=>y.strength-x.strength));
      for(let r=0;need>0&&r<BAR;r++)for(const l of pool){if(need<=0)break;let o;while((o=l.shift())&&(near(o.grid)||held(o.grid)));if(!o)continue;const w=level<=1?4:level===2?3:2;
        notes.push({type:'TAP',grid:o.grid,lane:2,subLane:Math.min(5,12-w),subLaneWidth:w,sourceStrength:o.strength,sourcePeakOffsetMs:o.gridOffsetMs,sourceCharacter:o.character,finalUp:true});notes.sort((x,y)=>x.grid-y.grid||(x.subLane||0)-(y.subLane||0));need--;counts.final++;}}}
  // ① 同時押し。似合わない場面では相方を外し、サビでは鳴っている強い音に相方を足す
  const chordPerBar=[0,.05,.16,.6,.9,1][level];let owe=0;
  for(const b of bars){const face=faceAt(scenes,b),at=startsAt(),inBar=[...at.entries()].filter(([g])=>Math.floor(g/BAR)===b);
    // 静かな場面では、同時押しの連なり(chordRun)の印が付いた物も外してよい
    const calm=face.chord<.35,loose=n=>plain(n)||(calm&&n.chordRun&&!FLAGGED.some(f=>f!=='chordRun'&&n[f]));
    const chords=inBar.filter(([,l])=>l.length===2&&l.every(loose)&&l.every(n=>n.type==='TAP'));
    if(fresh(b))owe=0;owe+=chordPerBar*face.chord-chords.length;
    if(owe<=-.6&&face.chord<.9)for(const [,l] of chords.sort((x,y)=>(onset.get(x[0])?.strength||0)-(onset.get(y[0])?.strength||0))){if(owe>-.6)break;const drop=l[1];notes=notes.filter(n=>n!==drop);delete l[0].chord;delete l[0].chordRun;counts.chordOff++;owe++;}
    if(owe>=.7&&face.chord>=.9){const c=inBar.filter(([g,l])=>l.length===1&&l[0].type==='TAP'&&plain(l[0])&&!held(g)&&g%SUB===0&&onset.has(g)&&![-2,-1,1,2].some(k=>at.has(g+k)&&k*k*gridMs<4*140))
        .sort((x,y)=>(onset.get(y[0]).strength+(y[0]%BAR===0?.3:0))-(onset.get(x[0]).strength+(x[0]%BAR===0?.3:0)));
      for(const [,l] of c){if(owe<.7)break;const n=l[0],w=Math.min(4,Math.max(2,n.subLaneWidth)),wide=face.scene==='final'?0:1;
        n.subLaneWidth=w;n.subLane=wide;n.lane=Math.floor(n.subLane/2);n.chord=true;const m={...n,subLane:12-w-wide,chord:true};m.lane=Math.floor(m.subLane/2);notes.push(m);counts.chordOn++;owe--;}}
    owe=Math.max(-2,Math.min(2,owe));}
  notes.sort((a,b)=>a.grid-b.grid||(a.subLane||0)-(b.subLane||0));
  // ② フリック。似合わない場面では普通のタップへ、サビでは言葉の終わり・小節の締めをフリックへ
  const flickPerBar=[0,0,.13,.4,.55,.6][level];owe=0;
  for(const b of bars){const face=faceAt(scenes,b),at=startsAt(),grids=[...at.keys()].sort((x,y)=>x-y),inBar=grids.filter(g=>Math.floor(g/BAR)===b).map(g=>[g,at.get(g)]);
    const fl=inBar.flatMap(([,l])=>l).filter(n=>n.type==='FLICK'&&plain(n)&&!n.chord);if(fresh(b))owe=0;owe+=flickPerBar*face.flick-fl.length;
    if(owe<=-.8)for(const n of fl){if(owe>-.8)break;n.type='TAP';delete n.flickDir;counts.flickOff++;owe++;}
    if(owe>=.7){const gapAfter=g=>{const k=grids.indexOf(g);return k+1<grids.length?grids[k+1]-g:99;};
      for(const [g,l] of inBar.filter(([g,l])=>l.length===1&&l[0].type==='TAP'&&plain(l[0])&&!held(g)&&gapAfter(g)*gridMs>=220).sort((x,y)=>gapAfter(y[0])-gapAfter(x[0])||y[0]-x[0])){if(owe<.7)break;l[0].type='FLICK';counts.flickOn++;owe--;}}
    owe=Math.max(-2,Math.min(2,owe));}
  // ③ 長押しとスライド。伸びている音で、次まで間がある所のタップを、音の長さだけ押さえる形に。高さが動く音はゆったりしたスライドに
  const holdPerBar=[.42,.46,.4,.42,.45,.45][level];owe=0;
  for(const b of bars){const face=faceAt(scenes,b),at=startsAt(),grids=[...at.keys()].sort((x,y)=>x-y),inBar=grids.filter(g=>Math.floor(g/BAR)===b).map(g=>[g,at.get(g)]);
    const own=inBar.flatMap(([,l])=>l).filter(n=>n.durationGrids);if(fresh(b))owe=0;owe+=holdPerBar*(face.hold+face.slide)/2*(face.hold+face.slide>=2.4?1.6:1)-own.length*.8;
    // 似合わない場面の長押し・スライドは普通のタップへ戻す(見せ場の印が付いた物・CHAIN SLIDE は残す)
    if(owe<=-.6&&face.hold<.9)for(const n of own.filter(plain).sort((x,y)=>x.durationGrids-y.durationGrids)){if(owe>-.6)break;
      if(n.type==='SLIDE'){n.subLaneWidth=Math.max(2,n.slidePoints[0].subLaneWidth||2);n.subLane=Math.max(0,Math.min(12-n.subLaneWidth,Math.round((n.slidePoints[0].lane+.5)*2-n.subLaneWidth/2)));n.lane=Math.floor(n.subLane/2);}
      n.type='TAP';for(const k of ['durationGrids','slidePoints','endLane','holdPoints','holdTaper','endFlick'])delete n[k];counts.bandOff++;owe++;}
    if(owe>=.6){const keep=face.hold+face.slide>=2.4;   // 長押しが主役の場面は、伸びている歌・旋律の間の細かい音を譲る
      const cand=inBar.filter(([g,l])=>l.length===1&&l[0].type==='TAP'&&plain(l[0])&&!held(g)&&onset.has(g)&&onset.get(g).pitchHz>0).map(([g,l])=>{const o=onset.get(g),k=grids.indexOf(g),lead=Math.max(1,Math.ceil(110/gridMs));
          let stop=g+BAR;for(let j=k+1;j<grids.length&&grids[j]<g+BAR;j++){const q=at.get(grids[j]),x=onset.get(grids[j]);if(!keep||q.length>1||q.some(n=>!plain(n)||n.durationGrids)||grids[j]%BAR===0&&x&&x.strength>o.strength){stop=grids[j];break;}
            if(j-k>[0,0,1,2,3,3][level]){stop=grids[j];break;}}
          return {g,n:l[0],o,len:Math.min(stop-g-lead,Math.max(o.sustainGrids||0,keep?flow(g):0))};}).filter(c=>c.len*gridMs>=260).sort((x,y)=>y.len-x.len);
      for(const c of cand){if(owe<.6)break;if(held(c.g))continue;const n=c.n,next=onset.get(grids[grids.indexOf(c.g)+1]);
        const dp=next&&next.pitchHz>0?12*Math.log2(next.pitchHz/c.o.pitchHz):0,slide=level>=1&&face.slide>=.8&&Math.abs(dp)>=1&&c.len*gridMs>=380;
        const w=Math.max(level<=1?4:3,n.subLaneWidth);
        if(slide){const span=Math.min(level<=2?1:1.5,Math.max(.5,Math.round(Math.abs(dp)/3)/2)),a=Math.max(0,Math.min(5,n.subLane/2)),z=Math.max(0,Math.min(5,a+Math.sign(dp)*span)),W2=Math.min(3,w);
          const from=Math.max(0,Math.min(6-W2/2,a)),to=Math.max(0,Math.min(6-W2/2,z));if(from===to)continue;
          n.type='SLIDE';n.durationGrids=c.len;n.slidePoints=[{grid:c.g,lane:Math.round(from*2)/2,subLaneWidth:W2,ease:'inout'},{grid:c.g+c.len,lane:Math.round(to*2)/2,subLaneWidth:W2}];n.lane=n.slidePoints[0].lane;n.endLane=n.slidePoints[1].lane;n.subLaneWidth=W2;delete n.subLane;counts.slide++;}
        else{n.type='HOLD';n.durationGrids=c.len;n.subLaneWidth=w;n.subLane=Math.max(0,Math.min(12-w,n.subLane));n.lane=Math.floor(n.subLane/2);counts.hold++;}
        {const before=notes.length;notes=notes.filter(m=>m===n||!(m.grid>c.g&&m.grid<=c.g+c.len+1&&m.type==='TAP'&&plain(m)));counts.gave+=before-notes.length;}
        owe--;}}
    owe=Math.max(-2,Math.min(2.5,owe));}
  // ④ 下限。足りなければ、鳴っているのに拾っていない音を、音の大きい小節から順に1つずつ足す(同じ小節に偏らせない)
  if(notes.length<minNotes){const e=new Map((audio.structure.bars||[]).map(b=>[b.bar,b.intensity])),step=level<=1?SUB:SUB/2,min=level===0?380:level===1?280:150,w=level<=1?4:3,queue=bars.filter(b=>scenes.byBar[b]!=='drop').sort((a,b)=>(e.get(b)||0)-(e.get(a)||0)||a-b).map(b=>audio.onsets.filter(o=>Math.floor(o.grid/BAR)===b&&o.grid%step===0&&o.strength>=.2).sort((p,q)=>(q.grid%SUB===0)-(p.grid%SUB===0)||q.strength-p.strength));
    for(let r=0;r<6&&notes.length<minNotes;r++)for(const l of queue){if(notes.length>=minNotes)break;let o;while((o=l.shift())&&(held(o.grid)||notes.some(n=>Math.abs(n.grid-o.grid)*gridMs<min-1)));if(!o)continue;
      notes.push({type:'TAP',grid:o.grid,lane:2,subLane:4,subLaneWidth:w,sourceStrength:o.strength,sourcePeakOffsetMs:o.gridOffsetMs,sourceCharacter:o.character});counts.floor++;}
    notes.sort((x,y)=>x.grid-y.grid||(x.subLane||0)-(y.subLane||0));}
  // ⑤ 盛り上がりとノーツの量を合わせる。2小節ずつ、いまある量の並び(多い順)はそのままに、音の大きい所ほど多い順番へ近づける。
  //   足すのは鳴っているのに拾っていない音、抜くのは弱い音の単発のタップだけ。わざと詰めた・減らした場面(盛り上がる前・落ちサビ)は動かさない
  {const e=new Map((audio.structure.bars||[]).map(b=>[b.bar,b.intensity])),units=[];for(let i=0;i+1<bars.length;i+=2){const u=[bars[i],bars[i+1]];if(u.some(b=>['build','drop'].includes(scenes.byBar[b])))continue;units.push({u,e:u.reduce((s,b)=>s+(e.get(b)||0),0)});}
    const size=u=>notes.filter(n=>u.includes(Math.floor(n.grid/BAR))).length,have=units.map(x=>size(x.u)).sort((a,b)=>a-b),step=level<=1?SUB:level===2?SUB/2:gridMs>=78?1:SUB/2,min=level===0?380:level===1?280:level===2?150:78;
    // 足す所(音の大きい所)から先に。抜くのはそのあと(下限を割らないため)
    units.sort((a,b)=>a.e-b.e||a.u[0]-b.u[0]).map((x,i)=>[x,i]).reverse().forEach(([x,i])=>{let d=Math.round((have[i]-size(x.u))*.9);
      if(d<0)d=Math.max(d,Math.min(0,minNotes-notes.length));
      if(d<0){const at=startsAt(),weak=notes.filter(n=>x.u.includes(Math.floor(n.grid/BAR))&&n.type==='TAP'&&plain(n)&&!n.chord&&at.get(n.grid).length===1).sort((p,q)=>(onset.get(p.grid)?.strength||0)+(p.grid%SUB===0?.4:0)-(onset.get(q.grid)?.strength||0)-(q.grid%SUB===0?.4:0)),drop=new Set(weak.slice(0,-d));counts.thinned+=drop.size;notes=notes.filter(n=>!drop.has(n));}
      else if(d>0)for(const o of audio.onsets.filter(o=>x.u.includes(Math.floor(o.grid/BAR))&&o.grid%step===0&&o.strength>=.3).sort((p,q)=>q.strength-p.strength)){if(!d)break;if(held(o.grid)||notes.some(n=>Math.abs(n.grid-o.grid)*gridMs<min-1))continue;
        const w=level<=1?4:level===2?3:2;notes.push({type:'TAP',grid:o.grid,lane:2,subLane:Math.min(5,12-w),subLaneWidth:w,sourceStrength:o.strength,sourcePeakOffsetMs:o.gridOffsetMs,sourceCharacter:o.character});d--;counts.filled++;}});
    notes.sort((x,y)=>x.grid-y.grid||(x.subLane||0)-(y.subLane||0));}
  chart.notes=notes.sort((a,b)=>a.grid-b.grid||(a.subLane??a.lane*2)-(b.subLane??b.lane*2));chart.noteCount=notes.length;
  const kinds={};for(const n of notes)kinds[n.type]=(kinds[n.type]||0)+1;chart.typeCounts=kinds;chart.faces={style:scenes.style.id,...counts};return chart;};
module.exports={SCENES,STYLES,phraseTwins,sceneMap,styleOf,scenesFor,sceneLines,faceAt,applyFaces};

if(require.main===module){const fs=require('fs'),path=require('path'),arg=(n,f=null)=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:f;};
  const track=arg('--track'),dashed=track.replace(/_/g,'-'),dir=path.resolve(arg('--dir')),audio=JSON.parse(fs.readFileSync(path.join(arg('--analysis',dir),`${dashed}-v3-audio.json`),'utf8'));
  if(dir===path.join(__dirname,'authoring')){console.error('解析の置き場所の譜面には当てない(作業フォルダで)');process.exit(1);}
  for(const d of ['EASY','NORMAL','HARD','EXPERT','MASTER']){const file=path.join(dir,`${dashed}-v3-chart-${d.toLowerCase()}.json`);if(!fs.existsSync(file))continue;const c=applyFaces(JSON.parse(fs.readFileSync(file,'utf8')),audio,{minNotes:(JSON.parse(arg('--min-notes','{}'))[d])||0});
    console.log(d,JSON.stringify(c.faces));fs.writeFileSync(file,JSON.stringify(c,null,1));}}

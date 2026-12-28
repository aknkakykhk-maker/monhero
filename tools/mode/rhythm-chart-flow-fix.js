// 地上の譜面(MASTER など)の「いやらしい形」を、押す位置(レーン)の並べ方だけで減らす(2026-11-01 社長「指交差のいやらしい場面が多かった」・Rebellion)。
//
//   node tools/mode/rhythm-chart-flow-fix.js --song rebellion --difficulty MASTER            # 何件減るかを出すだけ(書かない)
//   node tools/mode/rhythm-chart-flow-fix.js --song rebellion --difficulty MASTER --write    # 目印の内側を書き換える
//   node tools/mode/rhythm-chart-flow-fix.js --song sheriruth --difficulty MASTER --mode must  # 押せない所・帯の中だけ直す(交差・届きにくいは動かさない)
//
// 【何を見るか】横持ちの親指2本のモデル(rhythm-ref-tiers.js の thumbCheck)の「押せない」「指が交差」「届きにくい(真ん中を越える)」「忙しい」と、
//   手の決まり(rhythm-chart-hand-rules.js)の「同じ側の押し始めが90ms未満」「真ん中で左右が同じ所」「地上の帯のすぐ横」「同時押しが隣り合う」「帯の中」「水平クロス」、両手のシミュレートの「押せない」。
//   交差の数え方(押さえている指を越える所)に入らない、「左右の手が入れ替わる流れ」「同じ指の速い横移動」も、真ん中越え・忙しいとして数える。
// 【直し方】そういう形が出た所のタップ・フリック(無ければ手前1拍半のもの)を、時刻・種類・幅はそのまま、別のレーンへ動かす候補を全部試し、
//   前後3秒の点数がいちばん下がるものを選ぶ。下がらなければ動かさない。ホールド・スライド・モンスターノーツは動かさない(音は1つも減らさない・増やさない)。
// 【決めごと】書くのは --song の曲の、--difficulty の目印の内側だけ。ほかの目印が1バイトでも変わりそうなら止める。
//   公開中の譜面は控え(rhythm-released-chart-lock-check.js)が見張るので、公開中の曲を直すときは社長が決めてから控えを --update する。
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.resolve(__dirname,'..','..');
const RUNTIME=path.join(ROOT,'monster-hero/data/rhythm-mode.js');
const {thumbCheck,THUMB_PROFILES,simulateRuntime}=require('./rhythm-ref-tiers.js');
const HR=require('./rhythm-chart-hand-rules.js');
const {tokensOf}=require('./rhythm-hell-confuse-fix.js');
const {RELEASED_MARKERS}=require('./rhythm-runtime-notes.js');
const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:null;};

const startOf=n=>n.k==='s'?n.pts[0][0]:n.t,endOf=n=>n.k==='s'?n.pts[n.pts.length-1][0]:n.k==='h'?n.end:n.t;
const xOf=n=>n.k==='s'?n.pts[0][1]+0.5:(n.sub+n.w/2)/2;
// ゲームのノーツ → 親指モデルの形
const fromRuntime=list=>list.map(n=>n.type==='SLIDE'?{k:'s',hand:null,pts:(n.slidePoints||[]).map(p=>[p.timeMs,Number(p.lane),Number(p.subLaneWidth)||2,Number(p.sky)||0,0]),src:n}
  :n.type==='HOLD'?{k:'h',t:n.timeMs,end:n.endTimeMs,sub:n.subLane,w:n.subLaneWidth||2,sky:0,src:n}
  :{k:n.type==='FLICK'?'f':'t',t:n.timeMs,sub:n.subLane,w:n.subLaneWidth||2,sky:Number(n.skyHeight)>0?1:0,mon:n.monsterSlot||0,src:n});
// 親指モデルの形 → ゲームのノーツ(数えるとき用。動かしたのはタップ・フリックの subLane だけ)
const toRuntime=list=>list.map(n=>n.k==='t'||n.k==='f'?{...n.src,subLane:n.sub,lane:Math.floor(n.sub/2),subLaneWidth:n.w}:n.src);
// 押せない・帯の中は「必ず直す」ものなので、いやらしい形(交差60・真ん中越え40 など)をいくつ消しても釣り合わない重さにする
//   (Rev.38: 100 のままだと、交差と真ん中越えを同時に消す1手が、ノーツを帯の中へ入れることがあった。7曲の作り比べで 帯の中 0→3 の譜面)
const MUST_W=1000;
const W={impossible:MUST_W,cross:60,reach:40,busy:10};
const SP_W={centerSwap:40,beside:20,chord:40,skyPath:40,stacked:40};
// 流れを崩す1歩(速い続き=半拍以内で、同じ側のまま1.6レーンより大きく跳ぶ・真ん中をまたいで3.5レーンより大きく跳ぶ・同じ所の叩き直し)を数える。
//   数え方は rhythm-chart-flow-report.js の flowStats と同じ。公開前の仕上げで、交差を消す代わりに跳びを増やさないために点数へ足す(flowWeight)
const flowBreaks=(list,beat)=>{const g=[];for(const n of list.slice().sort((a,b)=>startOf(a)-startOf(b))){const t=startOf(n),c=xOf(n),l=g[g.length-1];if(l&&t-l.t<5){l.sum+=c;l.count++;}else g.push({t,sum:c,count:1});}
  let jump=0,jack=0;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i];if(b.t-a.t>beat*.5+2)continue;const ca=a.sum/a.count,cb=b.sum/b.count,d=Math.abs(cb-ca);
    if(d<.25)jack++;else if(d>1.6&&!((ca<3.5)!==(cb<3.5)&&d<=3.5))jump++;}
  return {jump,jack};};
const score=(list,prof,beat,flowWeight=0)=>{const rt=toRuntime(list),fb=flowWeight?flowBreaks(list,beat):null;
  return (fb?(fb.jump+fb.jack*.5)*flowWeight:0)+thumbCheck(list.slice().sort((a,b)=>startOf(a)-startOf(b)),prof,beat).issues.reduce((a,i)=>a+W[i.kind],0)
    +HR.samePlace(rt).reduce((a,x)=>a+(SP_W[x.kind]||0),0)
    +HR.heldBandBlocked(rt).length*MUST_W+HR.flatCross(rt).length*100+HR.fastSameSide(rt).length*30
    +simulateRuntime(rt.filter(n=>!(n.skyHeight>0))).impossible*MUST_W;};
const counts=(list,prof,beat)=>{const c={cross:0,reach:0,busy:0,impossible:0};for(const i of thumbCheck(list.slice().sort((a,b)=>startOf(a)-startOf(b)),prof,beat).issues)c[i.kind]++;
  const rt=toRuntime(list),sp={};for(const x of HR.samePlace(rt))sp[x.kind]=(sp[x.kind]||0)+1;
  return {同じ側の速い押し始め:HR.fastSameSide(rt).length,交差:c.cross,真ん中越え:c.reach,忙しい:c.busy,押せない:c.impossible,真ん中で入れ替わり:sp.centerSwap||0,帯のすぐ横:sp.beside||0,隣り合う同時押し:sp.chord||0,帯の中:HR.heldBandBlocked(rt).length};};
// 並べ直す本体。直した数を返す
// kinds … 直す対象の親指の物差しの種類(null なら全部=今までどおり)。keepRanges … 交差・真ん中越えを見せ場として残す区間 [[始め,終わり]…](押せないはここでも直す)
// heldBand … 押さえている帯の中のノーツも対象にする(公開前の書き出しの仕上げで使う)
const flowFix=(notes,{prof=THUMB_PROFILES.landscape,beat,kinds=null,keepRanges=[],heldBand=false,flowWeight=0})=>{
  const kept=t=>keepRanges.some(([a,b])=>t>=a&&t<b);
  const local=(t,swap,v)=>notes.filter(n=>endOf(n)>=t-3000&&startOf(n)<=t+3000).map(n=>n===swap?v:n);
  const tried=new Set();let moved=0;
  const targets=()=>{const rt=toRuntime(notes);
    const th=thumbCheck(notes.slice().sort((a,b)=>startOf(a)-startOf(b)),prof,beat).issues.filter(i=>i.kind!=='busy'&&(!kinds||kinds.has(i.kind))&&!(i.kind!=='impossible'&&kept(i.t))).map(i=>({t:i.t,x:i.x,key:`${Math.round(i.t)}|${i.kind}|${i.what}`}));
    const sp=kinds?[]:HR.samePlace(rt).filter(x=>SP_W[x.kind]&&!kept(x.at)).map(x=>({t:x.at,x:null,key:`${Math.round(x.at)}|${x.kind}`}));
    const fs1=kinds?[]:HR.fastSameSide(rt).filter(x=>!kept(x.at)).map(x=>({t:x.at,x:null,key:`${Math.round(x.at)}|fast`}));
    const hb=heldBand?HR.heldBandBlocked(rt).map(x=>({t:x.at,x:null,key:`${Math.round(x.at)}|held`})):[];
    return [...th,...sp,...fs1,...hb].filter(x=>!tried.has(x.key)).sort((a,b)=>a.t-b.t);};
  for(let r=0;r<5000;r++){const list=targets();if(!list.length)break;const i0=list[0];tried.add(i0.key);
    const at=n=>Math.abs(startOf(n)-i0.t)<=5;
    const cands=[...notes.filter(at).sort((a,b)=>i0.x==null?0:Math.abs(xOf(a)-i0.x)-Math.abs(xOf(b)-i0.x)),
      ...notes.filter(n=>!at(n)&&startOf(n)<i0.t&&startOf(n)>=i0.t-beat*1.5).sort((a,b)=>startOf(b)-startOf(a))].filter(n=>n.k==='t'||n.k==='f');
    // モンスターノーツは動かさない。ただし「押さえている帯の中」だけは、ほかのノーツで直せなかったときの最後にモンスターノーツも動かす
    //   (Rev.38: 帯の中に置かれたモンスターノーツが直せずに残った。Rebellion short EXPERT 28.3秒)
    const must=/\|held$/.test(i0.key);
    cands.sort((a,b)=>(a.mon?1:0)-(b.mon?1:0));
    for(const n of cands){if(n.mon&&!must)continue;const t=startOf(n),base=score(local(t,null),prof,beat,flowWeight);let best=null;
      for(let sub=0;sub+n.w<=12;sub++){if(sub===n.sub)continue;const v={...n,sub};const sc=score(local(t,n,v),prof,beat,flowWeight);if(sc<base&&(!best||sc<best.sc))best={sc,sub};}
      if(best){n.sub=best.sub;moved++;break;}}}
  return moved;};

// ── 公開前の書き出し(authoring・作業フォルダ)の仕上げ(2026-11-11・MHB CHART ENGINE Rev.37) ──────────────────
//   node tools/mode/rhythm-chart-flow-fix.js --track <曲> [--dir <場所>] [--difficulty EXPERT,MASTER] [--mode must|keep-climax|smooth] [--write]
// <曲>-v3-fixed-<難易度>.json(自動修正後)のタップ・フリックの位置だけを動かす。時刻・種類・幅・ノーツ数は変えない。ゲームのデータ(rhythm-mode.js)は読まない・書かない。
//   must        … 横持ちの親指で「押せない」所と、押さえている帯の中のノーツだけを直す(交差はそのまま)
//   keep-climax … must に加えて、交差・真ん中越え・左右の入れ替わりなど「いやらしい形」を減らす。いちばん盛り上がる区切りの分は見せ場として残す
//   smooth      … keep-climax と同じだが、盛り上がる区切りの分も減らす(Rebellion の MASTER を直したときと同じ)
// 既定(2026-11-11 社長の決定 A): EXPERT・MASTER は keep-climax(交差・真ん中越えを減らし、いちばん盛り上がる区切りの交差は見せ場として残す)、EASY〜HARD は must。
//   曲の一覧(rhythm-song-registry.json)の handFinish に書けば全難易度その値(「交差はありでいい・普通に作って」と言われた曲は 'must')。--mode が優先
//   handFinish は難易度ごとにも書ける({EASY:'smooth',NORMAL:'smooth',HARD:'smooth'}。書いていない難易度は既定)。2026-11-11 公開中の譜面の作り直しで、
//   下の難易度の交差・届きにくいを跳びを増やさずに減らすため(フメン3)
const FINISH_MODES=['must','keep-climax','smooth'];
const FINISH_FLOW_WEIGHT=30;
// 山場(交差を見せ場として残す区切り)。Rev.38 から: サビ(rhythm-chart-chorus.js)のうち、盛り上がりが山の85%以上の区切り。
//   大きいだけの間奏は山場にしない。サビが見つからない曲は今までどおり、盛り上がりが山の85%以上の区切り
const climaxRanges=(audio,layers=null)=>{const secs=(audio.structure&&audio.structure.sections)||[],max=Math.max(0,...secs.map(s=>Number(s.intensity)||0));
  if(!(max>0))return [];
  const chorus=require('./rhythm-chart-chorus.js').chorusScores(audio,layers);
  if(chorus.hasChorus){const kept=chorus.chorus.filter(s=>s.parts.energy>=.85).map(s=>[s.startMs,s.endMs]);if(kept.length)return kept;}
  return secs.filter(s=>s.intensity>=max*.85).map(s=>[s.startMs,s.endMs]);};
const DEFAULT_FINISH={EXPERT:'keep-climax',MASTER:'keep-climax'};

// ── 最後の手段(2026-12-03・MHB CHART ENGINE Rev.44・追跡表 r1203-009 ④) ──────────────────
// 位置の並べ直し(flowFix)のあとにまだ残る「直さないと出せない所」を、人が手で直していたやり方で直す。
//   見るもの … 押さえ中の交差(rhythm-held-cross.js・公開の検査で新曲は0)・横持ち/縦持ちの押せない(thumbCheck)・
//              押さえている帯の中・水平クロス・両手のシミュレートの押せない
//   直し方   … ①押さえ中の交差は rhythm-held-cross.js の fixChart(位置だけ・手の決まりを悪くしない)
//              ②残った所のタップ・フリックを、ずらす(横の位置 → だめなら時刻を隣の鳴っている格子へ)。直さないと出せない所の数が減るときだけ
//              ③それでも減らなければ、そのノーツを抜く。モンスターノーツは横へずらすだけで、時刻は変えない・抜かない(残ったら「残り」に出す)
//   MASTER のタップが9割を超えたら(rhythm-width-variety-check.js の決まり)、拍の頭の単打(同じ時刻にほかのノーツが無いタップ)を、
//   音の強い順にフリックへ替えて9割以下にする(Reason の MASTER で手でしていた直し・2026-12-02)。社長の例外で9割を超えてよい曲は、
//   曲の一覧(rhythm-song-registry.json)に keepTapShare:true を書く(MASTER のタップの割合をそのままにする)
// 何をしたかは書き出しの handFinish.lastResort に残し、パイプラインの表示にも出す。
const HC=require('./rhythm-held-cross.js');
const mustOf=(rt,beat)=>{const sorted=fromRuntime(rt).sort((a,b)=>startOf(a)-startOf(b));
  const imp=p=>thumbCheck(sorted,THUMB_PROFILES[p],beat).issues.filter(i=>i.kind==='impossible');
  const held=HC.heldCrosses(rt).list,band=HR.heldBandBlocked(rt),flat=HR.flatCross(rt),sim=simulateRuntime(rt.filter(n=>!(n.skyHeight>0)&&!(n.slidePoints&&n.slidePoints.some(p=>p.sky>0)))).impossible;
  const at=[...held.map(x=>({t:x.at,why:'押さえ中の交差',note:x.note})),...imp('landscape').map(x=>({t:x.t,x:x.x,why:'押せない(横持ち)'})),
    ...imp('portrait').map(x=>({t:x.t,x:x.x,why:'押せない(縦持ち)'})),...band.map(x=>({t:x.at,why:'帯の中'})),...flat.map(x=>({t:x.at,why:'水平クロス'}))];
  return {total:at.length+sim,sim,at:at.sort((a,b)=>a.t-b.t)};};
// 90ms未満で続く打点は、1音だけ横へ動かすと次の音と同じ側になる。
// 連なり単位で左右の開始を両方試す。単打の位置だけを動かし、時刻・幅・フリック・同時押しは守る。
const alternateQuickTaps=(notes,beat,{pairsOnly=false,windows=[]}={})=>{
  const ordered=notes.slice().sort((a,b)=>startOf(a)-startOf(b)),actions=[];
  const assess=local=>{
    const rt=toRuntime(local),issues=thumbCheck(local,THUMB_PROFILES.landscape,beat).issues;
    const {sideHeightSwitch,skyAfterGround,besideHeldBand,heldHandSwitch,fastSameSide}=HR.analyze(rt);
    const flow=flowBreaks(local,beat);
    return {fast:fastSameSide.length,limits:[mustOf(rt,beat).total,HR.heldBandBlocked(rt).length,
      sideHeightSwitch.length,skyAfterGround.length,heldHandSwitch.length,besideHeldBand.length,
      HR.skyConfusable(rt).length,HR.samePlace(rt).length,flow.jump,
      issues.filter(x=>x.kind==='cross'||x.kind==='reach').length]};
  };
  for(let i=0,j;i<ordered.length;i=j){
    j=i+1;
    while(j<ordered.length&&startOf(ordered[j])-startOf(ordered[j-1])<HR.FAST_SAME_SIDE_MS)j++;
    if(j===i+1)continue;
    const run=ordered.slice(i,j);
    if(pairsOnly&&(run.length!==2||run.some(n=>n.k!=='t'||n.sky||n.mon||
      windows.some(([a,b])=>n.t>=a&&n.t<=b))))continue;
    if(!HR.fastSameSide(toRuntime(run)).length)continue;
    const local=ordered.filter(n=>endOf(n)>=startOf(run[0])-3000&&startOf(n)<=startOf(run.at(-1))+3000);
    if(pairsOnly&&local.some(n=>(n.k==='s'||n.k==='h')&&endOf(n)>=run[0].t&&startOf(n)<=run[1].t))continue;
    const before=assess(local);
    let best=null;
    for(const left of [true,false]){
      const moves=[];
      run.forEach((n,k)=>{
        if(n.k!=='t'||n.mon||run.some(o=>o!==n&&Math.abs(startOf(o)-n.t)<=2))return;
        const wantLeft=k%2?!left:left;
        if((xOf(n)<3)===wantLeft)return;
        // 反対の手で取れる中央寄りの位置。太い音は道から出さない。
        const sub=Math.round((wantLeft?4:8)-n.w/2);
        if(sub<0||sub+n.w>12)return;
        moves.push({n,from:n.sub,sub});
      });
      if(!moves.length)continue;
      for(const m of moves)m.n.sub=m.sub;
      const after=assess(local);
      for(const m of moves)m.n.sub=m.from;
      if(after.fast>=before.fast||after.limits.some((v,k)=>v>before.limits[k]))continue;
      if(!best||after.fast<best.fast||(after.fast===best.fast&&moves.length<best.moves.length))best={fast:after.fast,moves};
    }
    if(best)for(const {n,from,sub} of best.moves){
      n.sub=sub;
      actions.push({at:n.t,what:'ずらす(横)',why:'速い単打を左右へ',from,to:sub});
    }
  }
  return actions;
};
// HELL(rhythm-hell-mix.js の下書きの形 {k,t,sub,w,sky,mon}・toRt で同じ順のゲームの形にする)用の同じ最後の手段。
//   押さえ中の交差・押せない・帯の中・水平クロスが残る所のタップ・フリックを横へずらす → だめなら抜く(モンスターノーツは横へずらすだけ)
const lastResortDraft=(notes,toRt,beat)=>{const actions=[],tried=new Set(),s0=n=>n.k==='s'?n.pts[0][0]:n.t,e0=n=>n.k==='s'?n.pts[n.pts.length-1][0]:n.k==='h'?n.end:n.t;
  const before=mustOf(toRt(notes),beat).total;
  for(let r=0;r<400;r++){const rt=toRt(notes),m=mustOf(rt,beat);if(!m.total)break;
    const issue=m.at.find(x=>!tried.has(`${Math.round(x.t)}|${x.why}`));if(!issue)break;tried.add(`${Math.round(issue.t)}|${issue.why}`);
    const nearby=(t,drop=null)=>toRt(notes.filter(n=>n!==drop&&e0(n)>=t-3000&&s0(n)<=t+3000));
    const local=(t,drop)=>mustOf(nearby(t,drop),beat).total;
    const own=issue.note?notes[rt.indexOf(issue.note)]:null;
    const cands=[own,...notes.filter(n=>n!==own&&(n.k==='t'||n.k==='f')&&Math.abs(n.t-issue.t)<=5)].filter(n=>n&&(n.k==='t'||n.k==='f'));
    let done=false;
    for(const n of cands){const base=local(n.t),from=n.sub;let best=null;
      for(let sb=0;sb+n.w<=12;sb++){if(sb===from)continue;
        if(notes.some(o=>o!==n&&o.k!=='s'&&Math.abs(o.t-n.t)<=5&&(o.sky||0)===(n.sky||0)&&sb<o.sub+o.w&&o.sub<sb+n.w))continue;
        n.sub=sb;
        const near=nearby(n.t),sc=mustOf(near,beat).total;
        if(sc>=base)continue;
        // 同点なら、前段で取り除いた空中の重なりを戻さない位置を優先。
        const hits=require('./rhythm-hell-sameplace-fix.js').skyHits(near).length;
        if(!best||sc<best.sc||(sc===best.sc&&(hits<best.hits||
          (hits===best.hits&&Math.abs(sb-from)<Math.abs(best.s-from)))))best={sc,s:sb,hits};
      }
      n.sub=from;
      if(best){n.sub=best.s;if(n.k==='f'&&n.args)n.args=[n.t,n.sub,n.w,...n.args.slice(3)];actions.push({at:n.t,what:'ずらす(横)',why:issue.why+(n.mon?'・モンスターノーツ':''),from,to:best.s});done=true;break;}
      if(n.mon)continue;
      if(local(n.t,n)<base){notes.splice(notes.indexOf(n),1);actions.push({at:n.t,what:'抜く',why:issue.why,sub:from,sky:n.sky||0});done=true;break;}}
    if(done)tried.clear();}
  const left=mustOf(toRt(notes),beat);
  return {before,after:left.total,actions:actions.sort((a,b)=>a.at-b.at).map(x=>({...x,at:Math.round(x.at)})),left:left.at.map(x=>`${(x.t/1000).toFixed(2)}秒 ${x.why}`).concat(left.sim?[`両手のシミュレートの押せない ${left.sim}`]:[])};};
const MIX_TAP_MAX=0.9;
const tapShare=notes=>{let tap=0;for(const n of notes)if(n.type!=='HOLD'&&n.type!=='SLIDE'&&n.type!=='FLICK')tap++;return notes.length?tap/notes.length:0;};
const lastResort=(chart,audio,difficulty,{keepTapShare=false}={})=>{
  const {toRuntimeChart}=require('./rhythm-chart-review.js');
  const beat=audio.timing.beatMs,spb=Number(chart.subdivisionsPerBeat)||audio.timing.subdivisionsPerBeat||4,actions=[];
  const rtOf=()=>toRuntimeChart(chart,audio).notes;
  const fmt=t=>`${(t/1000).toFixed(2)}秒`;
  const before=mustOf(rtOf(),beat).total;
  // ① 押さえ中の交差を位置だけで直す
  {const rt=rtOf(),res=HC.fixChart(rt);
    res.notes.forEach((w,i)=>{const a=rt[i].src;if((w.type==='TAP'||w.type==='FLICK')&&w.subLane!==a.subLane&&!a.monsterSlot){
      actions.push({at:w.timeMs,what:'ずらす(横)',why:'押さえ中の交差',from:a.subLane,to:w.subLane});a.subLane=w.subLane;a.lane=Math.floor(w.subLane/2);}});}
  // ② ③ 残った所をずらす → 抜く
  const onsetGrids=new Set((require('./rhythm-chart-v3-onsets.js').facesAudio(audio).onsets||[]).map(o=>o.grid));
  const tried=new Set();
  for(let r=0;r<400;r++){
    const rt=rtOf(),m=mustOf(rt,beat);if(!m.total)break;
    const issue=m.at.find(x=>!tried.has(`${Math.round(x.t)}|${x.why}`));if(!issue)break;tried.add(`${Math.round(issue.t)}|${issue.why}`);
    const win=t=>rt.filter(n=>(n.endTimeMs||n.timeMs)>=t-3000&&n.timeMs<=t+3000);
    const local=t=>mustOf(win(t),beat).total;
    const cands=(issue.note?[issue.note]:[]).concat(rt.filter(n=>Math.abs(n.timeMs-issue.t)<=5&&(n.type==='TAP'||n.type==='FLICK')&&n!==issue.note)
      .sort((a,b)=>issue.x==null?0:Math.abs((a.subLane+a.subLaneWidth/2)/2-issue.x)-Math.abs((b.subLane+b.subLaneWidth/2)/2-issue.x)))
      .filter(n=>n&&(n.type==='TAP'||n.type==='FLICK'));
    // 押せないのが帯の頭なら、直前の単打を横へ逃がす。帯と音の時刻は守る。
    const beforeHold=!cands.length&&issue.why.startsWith('押せない')&&rt.some(n=>
      Math.abs(n.timeMs-issue.t)<=5&&(n.type==='HOLD'||n.type==='SLIDE'));
    if(beforeHold)cands.push(...rt.filter(n=>n.type==='TAP'&&!n.monsterSlot&&n.timeMs<issue.t-5
      &&n.timeMs>=issue.t-beat&&!rt.some(o=>o!==n&&o.timeMs===n.timeMs)).reverse());
    let done=false;
    for(const n of cands){const a=n.src,base=local(n.timeMs),w=Number(a.subLaneWidth)||2;
      // ずらす(横): 同じ時刻のノーツと重ならない位置で、直さないと出せない所がいちばん減る所(同点なら近い所)
      let best=null;const from=a.subLane;
      for(let s=0;s+w<=12;s++){if(s===from)continue;
        if(rt.some(o=>o!==n&&Math.abs(o.timeMs-n.timeMs)<=5&&o.type!=='SLIDE'&&s<(o.subLane+(o.subLaneWidth||2))&&o.subLane<s+w))continue;
        n.subLane=s;n.lane=Math.floor(s/2);const sc=local(n.timeMs);
        if(sc<base&&(!best||sc<best.sc||(sc===best.sc&&Math.abs(s-from)<Math.abs(best.s-from))))best={sc,s};}
      n.subLane=from;n.lane=Math.floor(from/2);
      if(best){a.subLane=best.s;a.lane=Math.floor(best.s/2);actions.push({at:n.timeMs,what:'ずらす(横)',why:issue.why+(a.monsterSlot?'・モンスターノーツ':''),from,to:best.s});done=true;break;}
      // モンスターノーツは横へずらすだけ(時刻を変えない・抜かない)
      if(a.monsterSlot||beforeHold)continue;
      // ずらす(時刻): 隣の鳴っている格子で、そこにノーツが無いとき
      const g0=a.grid;let bestG=null;
      for(const d of [-1,1]){const g=g0+d;if(!onsetGrids.has(g)||chart.notes.some(o=>o!==a&&o.grid===g))continue;
        a.grid=g;const sc=mustOf(win(n.timeMs).map(o=>o===n?toRuntimeChart({...chart,notes:[a]},audio).notes[0]:o),beat).total;a.grid=g0;
        if(sc<base&&(!bestG||sc<bestG.sc))bestG={sc,g};}
      if(bestG){a.grid=bestG.g;actions.push({at:n.timeMs,what:'ずらす(時刻)',why:issue.why,from:g0,to:bestG.g});done=true;break;}
      // 抜く
      const sc=mustOf(win(n.timeMs).filter(o=>o!==n),beat).total;
      if(sc<base){chart.notes.splice(chart.notes.indexOf(a),1);actions.push({at:n.timeMs,what:'抜く',why:issue.why,type:a.type,subLane:a.subLane});done=true;break;}}
    if(done)tried.clear();}
  const taps=fromRuntime(rtOf());
  actions.push(...alternateQuickTaps(taps,beat));
  for(const n of taps)if(n.k==='t'&&n.sub!==n.src.subLane){
    n.src.src.subLane=n.sub;n.src.src.lane=Math.floor(n.sub/2);
  }
  const left=mustOf(rtOf(),beat);
  // MASTER のタップの割合
  if(difficulty==='MASTER'&&!keepTapShare&&tapShare(chart.notes)>MIX_TAP_MAX){
    const byGrid=new Map();for(const n of chart.notes)byGrid.set(n.grid,(byGrid.get(n.grid)||0)+1);
    const heads=chart.notes.filter(n=>n.type==='TAP'&&!n.monsterSlot&&!n.chord&&n.grid%spb===0&&byGrid.get(n.grid)===1)
      .sort((a,b)=>(Number(b.sourceStrength)||0)-(Number(a.sourceStrength)||0)||a.grid-b.grid);
    const rtTime=new Map(rtOf().map(n=>[n.src,n.timeMs]));
    for(const a of heads){if(tapShare(chart.notes)<=MIX_TAP_MAX)break;a.type='FLICK';actions.push({at:rtTime.get(a)||0,what:'フリックへ',why:'MASTER のタップ9割以下',subLane:a.subLane});}}
  if(chart.notes.length!==chart.noteCount&&Number.isFinite(chart.noteCount))chart.noteCount=chart.notes.length;
  if(chart.typeCounts&&typeof chart.typeCounts==='object'){const tc={};for(const n of chart.notes)tc[n.type]=(tc[n.type]||0)+1;for(const k of Object.keys(chart.typeCounts))chart.typeCounts[k]=tc[k]||0;for(const k of Object.keys(tc))chart.typeCounts[k]=tc[k];}
  return {before,after:left.total,left:left.at.map(x=>`${fmt(x.t)} ${x.why}`).concat(left.sim?[`両手のシミュレートの押せない ${left.sim}`]:[]),
    actions:actions.sort((a,b)=>a.at-b.at).map(x=>({...x,at:Math.round(x.at)})),tapShare:+tapShare(chart.notes).toFixed(4)};};
const uncrossMoved=chart=>{let removed=0;const HM=require('./rhythm-hand-model.js'),notes=chart.notes||[],holds=notes.filter(n=>n.type==='HOLD'),middle=((Number(chart.laneCount)===6?6:5)-1)/2;
  for(const note of notes){if(note.cross!==true)continue;
    const covering=holds.filter(h=>h.grid<note.grid&&note.grid<=h.grid+(Number(h.durationGrids)||0));// 押さえている帯がもう無い(あとの段で帯が抜けた・スライドに替わった)なら、印だけが残っている(2026-12-26 さよならの前に)
    if(!covering.length){delete note.cross;removed++;continue;}
    if(covering.length!==1)continue;
    const holdLane=HM.noteTouchLane(covering[0]),noteLane=HM.noteTouchLane(note);
    if(!(holdLane<=middle?noteLane<holdLane:noteLane>holdLane)){delete note.cross;removed++;}}
  return removed;};
const finishAuthoring=(track,{dir=null,difficulties=['EASY','NORMAL','HARD','EXPERT','MASTER'],mode:modeArg=null,write=false,keepTapShare=false}={})=>{
  const modeMap=modeArg&&typeof modeArg==='object'?modeArg:null;
  if(modeArg&&!modeMap&&!FINISH_MODES.includes(modeArg))throw new Error(`--mode は ${FINISH_MODES.join(' / ')}`);
  if(modeMap&&Object.values(modeMap).some(m=>!FINISH_MODES.includes(m)))throw new Error(`handFinish の値は ${FINISH_MODES.join(' / ')}`);
  const {toRuntimeChart}=require('./rhythm-chart-review.js'),{assignSideFlickDirs}=require('./rhythm-side-flick.js');
  const dashed=track.replace(/_/g,'-'),base=dir||path.join(__dirname,'authoring');
  const {audio,layers}=require('./rhythm-chart-chorus.js').loadForTrack(track),beat=audio.timing.beatMs,out=[];
  for(const d of difficulties){const file=path.join(base,`${dashed}-v3-fixed-${d.toLowerCase()}.json`);if(!fs.existsSync(file))continue;
    const mode=(modeMap?modeMap[d]:modeArg)||DEFAULT_FINISH[d]||'must';
    const chart=JSON.parse(fs.readFileSync(file,'utf8')),notes=fromRuntime(toRuntimeChart(chart,audio).notes);
    const before=counts(notes,THUMB_PROFILES.landscape,beat);
    const moved=flowFix(notes,{beat,heldBand:true,flowWeight:mode==='must'?0:FINISH_FLOW_WEIGHT,kinds:mode==='must'?new Set(['impossible']):null,keepRanges:mode==='keep-climax'?climaxRanges(audio,layers):[]});
    const after=counts(notes,THUMB_PROFILES.landscape,beat);
    if(moved)for(const n of notes){if(!(n.k==='t'||n.k==='f'))continue;const a=n.src.src;if(a.subLane!==n.sub){a.subLane=n.sub;a.lane=Math.floor(n.sub/2);}}
    // 2026-12-21(DEINOS PHAINEIN): 動かした結果、押さえている帯の外側でなくなった「クロス」は印だけ外す(交差していないのに印が残ると、
    //   rhythm-chart-v3-check の「クロスが押さえっぱなしの外側にある」が誤って落ちる)。位置・時刻・種類は変えない
    // 2026-12-26(HEROES' HORIZON): 手の仕上げより前の並べ直し(phraseLanes)でも外側でなくなるので、moved が0でも見る
    const uncrossed=uncrossMoved(chart);
    // Rev.44: 位置の並べ直しで直らなかった所の最後の手段(ずらす → 抜く・MASTER のタップの割合)
    const last=lastResort(chart,audio,d,{keepTapShare});
    // 2026-12-27(Stay With Me short MASTER 966): 最後の手段が、押さえ中の交差を直すために反対側へずらした後にも、残った印を外す
    const uncrossedLast=last.actions.length?uncrossMoved(chart):0;
    if(moved||uncrossed||uncrossedLast||last.actions.length){
      // 位置を動かしたので、横フリックの向きを付け直す(自動修正と同じ決め方・MASTER だけ向きを持つ)
      if(d==='MASTER')assignSideFlickDirs(chart.notes,audio.timing);
      if(write){chart.handFinish={mode,moved,lastResort:{actions:last.actions,left:last.left}};fs.writeFileSync(file,JSON.stringify(chart,null,1)+'\n');}}
    out.push({difficulty:d,mode,notes:notes.length,moved,before,after,last,file});}
  return out;};

if(require.main===module&&argOf('--track')){
  const track=argOf('--track'),write=args.includes('--write');
  const entry=(JSON.parse(fs.readFileSync(path.join(__dirname,'authoring','rhythm-song-registry.json'),'utf8')).songs||{})[track]||{};
  const mode=argOf('--mode')||(FINISH_MODES.includes(entry.handFinish)||(entry.handFinish&&typeof entry.handFinish==='object')?entry.handFinish:null);
  // 帯の中の決まりより前からある曲は、作り直しても今の形のまま(生成器・自動修正と同じ一覧)。確かめたいときは --mode を付ける
  if(!argOf('--mode')&&(JSON.parse(fs.readFileSync(path.join(__dirname,'rhythm-held-band-existing.json'),'utf8')).tracks||[]).includes(track)){console.log('手の仕上げ: 前からある曲なので何もしない(--mode を付ければ試せる)');process.exit(0);}
  const res=finishAuthoring(track,{dir:argOf('--dir'),mode,write,keepTapShare:entry.keepTapShare===true,...(argOf('--difficulty')?{difficulties:argOf('--difficulty').split(',').map(x=>x.trim().toUpperCase())}:{})});
  console.log(`手の仕上げ(${mode?(typeof mode==='object'?JSON.stringify(mode):mode):'既定: EXPERT・MASTER は keep-climax / ほかは must'})${write?'':'・書かない(--write で書く)'}`);
  for(const r of res){const ch=Object.keys(r.before).filter(k=>r.before[k]!==r.after[k]).map(k=>`${k} ${r.before[k]}→${r.after[k]}`);
    console.log(`  ${r.difficulty.padEnd(7)} ${r.mode.padEnd(11)} ${r.notes}ノーツ・動かした ${r.moved}か所${ch.length?'  '+ch.join(' / '):''}`);
    // 最後の手段の記録(何をしたか・まだ残る所)
    const L=r.last,sum={};for(const a of L.actions)sum[a.what]=(sum[a.what]||0)+1;
    if(L.actions.length||L.left.length)console.log(`          最後の手段: 直さないと出せない所 ${L.before}→${L.after}${Object.keys(sum).length?'・'+Object.entries(sum).map(([k,v])=>`${k} ${v}`).join(' / '):''}${L.left.length?'・残り '+L.left.slice(0,4).join(' / '):''}`);
    for(const a of L.actions.filter(x=>args.includes('--verbose')||x.what!=='フリックへ').slice(0,args.includes('--verbose')?1e9:12))console.log(`            ${(a.at/1000).toFixed(2)}秒 ${a.what}(${a.why})${a.from!=null?` ${a.from}→${a.to}`:''}`);}
}else if(require.main===module){
  const songId=argOf('--song'),difficulty=String(argOf('--difficulty')||'').toUpperCase(),write=args.includes('--write');
  const marker=RELEASED_MARKERS[songId];
  if(!songId||!marker)throw new Error('--song は rhythm-runtime-notes.js の RELEASED_MARKERS にある曲');
  if(!['EASY','NORMAL','HARD','EXPERT','MASTER'].includes(difficulty))throw new Error('--difficulty は EASY〜MASTER(HELL は rhythm-hell-mix.js の uncross)');
  const source=fs.readFileSync(RUNTIME,'utf8');
  const ctx={Object,Number,Math,JSON,Array,String,Date,__MH_RHYTHM_CHART_SWITCH:null};vm.runInNewContext(source+'\nthis.S=RHYTHM_SONGS;this.B=RHYTHM_SONG_BEATS;',ctx);
  const song=ctx.S.find(s=>s.songId===songId);const beat=Number((ctx.B[songId]||[])[0]);
  if(!song||!Number.isFinite(beat))throw new Error(`${songId} の譜面か拍の表が無い`);
  const notes=fromRuntime(song.difficulties[difficulty].notes.map(n=>({...n})));
  const before=counts(notes,THUMB_PROFILES.landscape,beat);
  const orig=new Map(notes.map(n=>[n,n.sub]));
  // --mode must(2026-11-11 フメン3): 公開中の譜面でも「押せない」所だけを位置で直す(交差・届きにくいは動かさない)。
  //   参考動画から作った譜面(Sheriruth)を作り直さずに直すため。付けなければ今までどおり全部減らす形
  const songMode=argOf('--mode');
  //   --mode smooth: 交差・届きにくいも減らすが、跳び・叩き直しも点数に入れる(作る段の smooth と同じ。全部減らす形より跳びが増えない)
  if(songMode&&!['must','smooth'].includes(songMode))throw new Error('--song で使える --mode は must / smooth');
  const moved=flowFix(notes,songMode==='must'?{beat,heldBand:true,flowWeight:0,kinds:new Set(['impossible'])}:songMode==='smooth'?{beat,heldBand:true,flowWeight:FINISH_FLOW_WEIGHT}:{beat});
  const after=counts(notes,THUMB_PROFILES.landscape,beat);
  console.log(`${songId}/${difficulty}${songMode?`(${songMode})`:''} ノーツ ${notes.length} ・ 動かした ${moved}か所`);
  for(const k of Object.keys(before))console.log(`  ${k} ${before[k]} → ${after[k]}`);
  if(write&&moved){
    const name=`${marker}-${difficulty.toLowerCase()}`,open=`// <${name}-notes>`,close=`// </${name}-notes>`,a=source.indexOf(open),b=source.indexOf(close);
    if(a<0||b<0)throw new Error(`目印 ${name} が無い`);
    let body=source.slice(a+open.length,b);
    for(const n of notes){const o=orig.get(n);if(o===n.sub||!(n.k==='t'||n.k==='f'))continue;
      const call=n.k;const k=tokensOf(body).find(x=>x.call===call&&x.a[0]===n.t&&x.a[1]===o&&x.a[2]===n.w);
      if(!k)throw new Error(`${n.t} の ${call}(${o}) が目印の中に見つからない`);
      const text=body.slice(k.from,k.to);body=body.slice(0,k.from)+text.replace(new RegExp(`^${call}\\(${n.t},${o},${n.w}(?=[,)])`),`${call}(${n.t},${n.sub},${n.w}`)+body.slice(k.to);}
    const next=source.slice(0,a+open.length)+body+source.slice(b);
    const names=t=>[...t.matchAll(/\/\/ <([a-z0-9-]+)-notes>/g)].map(m=>m[1]).filter(x=>x!==name);
    const rt0=require('./rhythm-runtime-notes.js');
    const bad=names(source).filter(x=>(rt0.markerBlock(source,x)||{}).body!==(rt0.markerBlock(next,x)||{}).body);
    if(bad.length)throw new Error(`ほかの目印まで変わりそうなので止めた: ${bad.join(' ')}`);
    fs.writeFileSync(RUNTIME,next);console.log(`書いた: ${name} の目印の内側だけ(Lv. は rhythm-chart-level.js --write で)`);}
}
module.exports={alternateQuickTaps,flowFix,fromRuntime,toRuntime,counts,finishAuthoring,lastResort,lastResortDraft,mustOf,climaxRanges,FINISH_MODES,DEFAULT_FINISH};

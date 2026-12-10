#!/usr/bin/env node
// CHAIN SLIDE の形の語彙(2026-12-10・MHB CHART ENGINE Rev.48・台帳 r1209-017 の追記)。
//
//   node tools/mode/rhythm-chart-chain-shapes.js                         形の一覧(入り切り)
//   node tools/mode/rhythm-chart-chain-shapes.js --track <曲>            難易度ごとに、どの形が何本入るか(譜面の無い所へ置いたときの見込み)
//   node tools/mode/rhythm-chart-chain-shapes.js --track <曲> --sample-out <フォルダ> [--difficulty MASTER]   形ごとの見本の譜面(公開しない)
//
// 【なぜ】社長「チェインスライドをもっと活用してほしいね。急に右にいって急に左に折れるとかジグザグとかね」
//   「譜面なんて無限大なんだからいろんなバリエーション増やしてほしいね」。Rev.47 の CHAIN SLIDE は1本の斜め(3本に1本少し曲がる)だけだった。
//
// 【何をするか】1本の帯の中で向きが急に変わる形を、聞かせ所ごとに組み立てる(rhythm-chart-chain-slide.js の applyChainSlides が呼ぶ)。
//   ・ひな形をそのまま並べない。折れる位置は**その場の音の並び**(解析の打点)に合わせて決め、振れ幅は難易度の速さの幅の中で
//     場所ごとに変える。同じ形でも曲・場面ごとに違う形になる
//   ・使った形を数えて散らす(同じ形が続かない・使った回数の少ない形から)。乱数は使わない(同じ入力なら毎回同じ)
//   ・形ごとに入り切りできる(下の CHAIN_SHAPE_CATALOG の on)。曲の一覧の chainShapes:true は on の形だけ、
//     chainShapes:["kink_shallow","zigzag"] は書いた形だけ。--chain-shapes all|<id,id> で試せる
//   ・**既定は切**。chainShapes を書いていない曲は Rev.47 と1音も同じ。新曲は基本あり(台帳 r1210-071・社長が12の形の見本を見て「全部使う」)
//
// 【守ること】(CHAIN SLIDE の決めごと r1209-017 とその追記・tools/mode/CLAUDE.md の手の決まり)
//   ・地上だけ。帯の長さは 0.3〜1 秒(折れのある形。1本の斜めは今までどおり 0.3〜0.5 秒)。公開の見張り(rhythm-node-band-check.js)の 0.25〜1 秒の中
//   ・動く区間はどれも「普通のスライドの上限」より速く、CHAIN SLIDE の上限の9割まで(急な角度・r1210-005)。片手の半分の中で動く鏡の形だけ7割から
//   ・1つの区間(折れから次の折れまで)は難易度ごとの短さの下限より短くしない(親指で折り返せる長さ)
//   ・帯の点は半レーン刻み(ゲームが押す範囲を作れるように・r1210-043)。道の外へ出さない
//   ・2本の手を使う形(鏡・押さえ+くの字・折れ目でタップ)は左右の手の受け持ちを分け、帯どうし・ノーツと重ならない
//   ・白い板(節)はほかのノーツと同じ判定の1つ(社長「普通に他と同じ判定の1つだよ」)。節はゲームへ書き出すときに付く(今までどおり)
'use strict';

const D_ORDER=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
const rankOfDiff=d=>D_ORDER.indexOf(String(d||'').toUpperCase());

// 形の一覧。on … chainShapes:true のときに使うか(社長が見て外す形は false にする) / minDiff … 使う一番下の難易度 /
//   hell … HELL でも使うか / fit … 合う聞かせ所(chorus_head サビの頭・word_run 細かい言葉の並び・climax 盛り上がりの一発)
const CHAIN_SHAPE_CATALOG=Object.freeze([
  {id:'line',          on:true,minDiff:'HARD',  hell:true, fit:{chorus_head:1,word_run:1,climax:1},      name:'1本の斜め(今までの形)'},
  {id:'kink_shallow',  on:true,minDiff:'EXPERT',hell:true, fit:{chorus_head:2,word_run:1,climax:2},      name:'浅いくの字(急に右→少し左へ折れる)'},
  {id:'kink_deep',     on:true,minDiff:'EXPERT',hell:true, fit:{chorus_head:2,word_run:1,climax:3},      name:'深いくの字(急に右→急に左へ、始まりより先まで折り返す)'},
  {id:'there_back',    on:true,minDiff:'EXPERT',hell:true, fit:{chorus_head:3,word_run:1,climax:2},      name:'行って戻る(同じ速さで往復)'},
  {id:'stairs',        on:true,minDiff:'EXPERT',hell:true, fit:{chorus_head:1,word_run:3,climax:1},      name:'階段(急に動いて止まるをくり返して段々ずれる)'},
  {id:'zigzag',        on:true,minDiff:'MASTER',hell:true, fit:{chorus_head:1,word_run:3,climax:2},      name:'ジグザグ(右左右…2〜4回折れる)'},
  {id:'zigzag_grow',   on:true,minDiff:'MASTER',hell:true, fit:{chorus_head:2,word_run:3,climax:1},      name:'だんだん広がるジグザグ'},
  {id:'zigzag_shrink', on:true,minDiff:'MASTER',hell:true, fit:{chorus_head:1,word_run:3,climax:2},      name:'だんだん狭まるジグザグ'},
  {id:'wave',          on:true,minDiff:'MASTER',hell:true, fit:{chorus_head:2,word_run:2,climax:1},      name:'S字(なめらかに右へ・左へ)'},
  {id:'mirror',        on:true,minDiff:'MASTER',hell:true, fit:{chorus_head:3,word_run:1,climax:3},      name:'鏡(左右の手で同時に逆向き)'},
  {id:'hold_chain',    on:true,minDiff:'MASTER',hell:false,fit:{chorus_head:1,word_run:2,climax:3},      name:'片手で端を押さえながら、もう片手でくの字・ジグザグ'},
  {id:'kink_tap',      on:true,minDiff:'EXPERT',hell:false,fit:{chorus_head:2,word_run:1,climax:3},      name:'くの字の折れ目で、もう片手がタップ'},
]);
const SHAPE_BY_ID=Object.fromEntries(CHAIN_SHAPE_CATALOG.map(s=>[s.id,s]));
const SHAPE_IDS=CHAIN_SHAPE_CATALOG.map(s=>s.id);

// 形の長さ(折れのある形)と、1区間の短さの下限(ms)
const SHAPE_MIN_MS=300,SHAPE_MAX_MS=1000,MS_SLACK=5;   // 0.3秒ちょうどに格子が乗らない曲のため 5ms だけ見のがす
const MIN_LEG_MS=Object.freeze({HARD:200,EXPERT:170,MASTER:120,HELL:105});

// 曲の一覧の chainShapes / --chain-shapes の値 → 使う形の id の並び(null は形を使わない = Rev.47 のまま)
const chainShapesOption=value=>{
  if(value===true||value==='all'||value==='true')return CHAIN_SHAPE_CATALOG.filter(s=>s.on).map(s=>s.id);
  const list=Array.isArray(value)?value:typeof value==='string'&&value?value.split(','):null;
  if(!list)return null;
  const ids=list.map(x=>String(x).trim()).filter(x=>SHAPE_BY_ID[x]);
  return ids.length?ids:null;
};
// その難易度で使える形
const shapesFor=(ids,difficulty)=>{
  const r=rankOfDiff(difficulty);
  return (ids||[]).filter(id=>{const s=SHAPE_BY_ID[id];return s&&r>=rankOfDiff(s.minDiff)&&(String(difficulty).toUpperCase()!=='HELL'||s.hell);});
};

// 決まった並べ替えのための小さな数(乱数ではない)
const hashOf=(...xs)=>{let h=2166136261;for(const ch of xs.join('|')){h^=ch.charCodeAt(0);h=Math.imul(h,16777619)>>>0;}return h>>>0;};

// 形を試す順。合う聞かせ所ほど先・使った回数の多い形ほど後・曲の時間でとなりの帯と同じ形は大きく後ろへ(散らす)
//   placedShapes … もう置いた帯 [{grid,shape}](置く順は聞かせ所の強い順なので、となりは時間で見る)
const orderShapes=(ids,kind,used,placedShapes,grid)=>{
  const before=placedShapes.filter(p=>p.grid<grid).sort((a,b)=>b.grid-a.grid),after=placedShapes.filter(p=>p.grid>grid).sort((a,b)=>a.grid-b.grid);
  const near1=new Set([before[0],after[0]].filter(Boolean).map(p=>p.shape)),near2=new Set([before[1],after[1]].filter(Boolean).map(p=>p.shape));
  return [...ids].map(id=>{
    const s=SHAPE_BY_ID[id];let score=(s.fit[kind]||0)*2-(used.get(id)||0)*3+(hashOf(id,grid)%1000)/1000;
    if(id==='line')score-=1.5;               // 形を使う曲では、1本の斜めは折れのある形が入らない所の受け皿
    if(near1.has(id))score-=10;if(near2.has(id))score-=4;
    return {id,score};
  }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).map(x=>x.id);
};

const strengthAt=(C,g)=>{const o=C.onsetByGrid.get(g);return o?Number(o.strength)||0:0;};

// 区間の長さ(格子)の並びの候補を、良い順に出す。sets[i] … i番目の区間に使える長さの候補。折れ目と終わりが音のある所に来る並びほど良い
//   equal … どの区間も同じ長さ
const planLegs=(C,g,sets,{equal=false,minGrids,maxGrids,salt=''}={})=>{
  const all=[];
  const walk=(i,acc,total)=>{
    if(total>maxGrids)return;
    if(i===sets.length){
      if(total<minGrids)return;
      if(equal&&acc.some(x=>x!==acc[0]))return;
      let at=g,score=0;
      for(let k=0;k<acc.length;k++){at+=acc[k];score+=strengthAt(C,at)>0?1+strengthAt(C,at):0;}
      score+=(hashOf(salt,g,acc.join(','))%100)/1000;
      all.push({legs:[...acc],score,total});
      return;
    }
    for(const L of sets[i]){acc.push(L);walk(i+1,acc,total+L);acc.pop();}
  };
  walk(0,[],0);
  return all.sort((a,b)=>b.score-a.score).slice(0,8);   // 良い順に8つまで(入らなければ次の並びを試す)
};

const snapHalf=x=>Math.round(x*2)/2;
// 区間ごとの動き(レーン)を、速さの幅 [needV, capV] に収めて半レーン刻みにする。動かない区間(0)はそのまま
const fitDelta=(want,tSec,needV,capV)=>{
  if(want===0)return 0;
  const sign=Math.sign(want);let m=Math.abs(want);
  m=Math.max(m,needV*tSec);m=Math.min(m,capV*tSec);
  let r=snapHalf(m);
  if(r/tSec<needV-1e-9)r+=.5;
  if(r/tSec>capV+1e-9)r-=.5;
  if(r<=0||r/tSec<needV-1e-9||r/tSec>capV+1e-9)return null;
  return sign*r;
};

// 点の並び(始まりからの格子・相対の位置)を、道の範囲 [lo,hi] に収まる始まりの位置 s に置く。here に近い所から
const placeStart=(pos,lo,hi,here)=>{
  const mn=Math.min(...pos),mx=Math.max(...pos);
  const sLo=Math.ceil((lo-mn)*2-1e-9)/2,sHi=Math.floor((hi-mx)*2+1e-9)/2;
  if(sLo>sHi+1e-9)return null;
  return Math.max(sLo,Math.min(sHi,snapHalf(here)));
};

// 比の並び(区間ごとの動きの大きさ・向き)から1本の帯の点を作る。A … 1つ目の区間の基準の動き
const pathFrom=(C,legs,ratios,A,needV,capV,dir)=>{
  const pts=[[0,0]];let at=0,pos=0;
  for(let i=0;i<legs.length;i++){
    const t=legs[i]*C.gridMs/1000,d=fitDelta(dir*ratios[i]*A,t,needV,capV);
    if(d===null)return null;
    at+=legs[i];pos+=d;pts.push([at,pos]);
  }
  return pts;
};

// 1つの形を組み立てる。P … {C,D,g,need,cap,width,laneCount,here,dir,variant}
//   返り値 {len, chains:[{points:[[格子,真ん中のレーン]...],width}], extras:[ほかのノーツ(格子)], steep}
const BUILD={
  line(P){return ratioShape(P,[[1]],{legSets:P=>[lens(P,2,4)]});},
  kink_shallow(P){return ratioShape(P,[[1,-.5],[1,-.6]],{legSets:P=>[lens(P,2,4),lens(P,1,3)]});},
  kink_deep(P){return ratioShape(P,[[1,-1.5],[1,-1.3]],{legSets:P=>[lens(P,2,4),lens(P,2,4)]});},
  there_back(P){return ratioShape(P,[[1,-1]],{equal:true,legSets:P=>[lens(P,2,4),lens(P,2,4)]});},
  zigzag(P){
    const n=[3,4,5][P.variant%3];
    const zz=k=>Array.from({length:k},(_,i)=>i%2?-1:1);
    return ratioShape(P,[zz(n),zz(n===3?4:3)],{legSets:(P,r)=>r.map(()=>lens(P,1,3))});
  },
  zigzag_grow(P){return ratioShape(P,[[.5,-1,1.5],[.5,-1,1.5,-2]],{legSets:(P,r)=>r.map(()=>lens(P,1,3)),base:'small'});},
  zigzag_shrink(P){return ratioShape(P,[[1.5,-1,.5],[2,-1.5,1,-.5]],{legSets:(P,r)=>r.map(()=>lens(P,1,3)),base:'small'});},
  stairs(P){
    // 動く区間(1区間の下限)と止まる区間(格子1〜2)を交互に。止まる所は帯がまっすぐ下りる
    const move=lens(P,1,2),flat=[1,2];
    const sets=P.variant%2?[[1,0,1,0,1],[1,0,1]]:[[1,0,1],[1,0,1,0,1]];
    return ratioShape(P,sets,{legSets:(P,r)=>r.map(x=>x?move:flat),base:'step'});
  },
  wave(P){
    // なめらかな S 字: 格子ごとに点を打つ(右へふくらみ、真ん中を通って左へふくらみ、戻る)
    const {C}=P,minG=Math.ceil((SHAPE_MIN_MS-MS_SLACK)/C.gridMs),maxG=Math.floor(SHAPE_MAX_MS/C.gridMs);
    const Ts=[];
    for(let T=Math.max(6,minG+(minG%2));T<=maxG;T+=2)Ts.push({T,s:strengthAt(C,P.g+T/2)+strengthAt(C,P.g+T)+(hashOf('wave',P.g,T)%100)/1000});
    Ts.sort((a,b)=>b.s-a.s);
    const room=Math.floor((P.laneCount-2*Math.ceil(P.width/2-1e-9)/2)/2*2)/2;   // 真ん中から左右へ振れる幅(半レーン刻みで道の中)
    for(const {T} of Ts)for(const A of [2,1.5,1]){
      if(A>room)continue;
      const pts=Array.from({length:T+1},(_,i)=>[i,snapHalf(P.dir*A*Math.sin(2*Math.PI*i/T))]);
      const sp=pts.slice(1).map((p,i)=>Math.abs(p[1]-pts[i][1])/(C.gridMs/1000));
      if(Math.max(...sp)>P.cap+1e-9||Math.max(...sp)<P.need-1e-9)continue;
      const out=finishSingle(P,pts,T);if(out){out.wave=true;return out;}
    }
    return null;
  },
  mirror(P){
    // 左右の帯が同時に逆向きに動く。左の帯は左の半分、右の帯はその鏡写し(重ならない)
    const {C}=P;
    const pats=[[1,-1],[1,-1,1],[-1,1]];const r=pats[P.variant%pats.length];
    // 帯の幅は難易度の幅から。片手の半分に入り切らない速い曲は幅1レーンの帯にする
    for(const width of [P.width,2]){const hw=width/4,lo=hw,hi=P.laneCount/2-hw-.25;
    for(const plan of planLegs(C,P.g,r.map(()=>lens(P,1,2)),{minGrids:Math.ceil((SHAPE_MIN_MS-MS_SLACK)/C.gridMs),maxGrids:Math.floor(SHAPE_MAX_MS/C.gridMs),salt:'mirror'})){
    const needV=P.need*.7,t0=plan.legs[0]*C.gridMs/1000;
    for(const A of [snapHalf(P.cap*t0),snapHalf(P.cap*t0)-.5,1]){
      const rel=pathFrom(C,plan.legs,r,Math.max(.5,A),needV,P.cap,1);if(!rel)continue;
      const s=placeStart(rel.map(p=>p[1]),lo,hi,r[0]>0?lo:hi);if(s===null)continue;
      const left=rel.map(([dg,p])=>[dg,s+p]),right=left.map(([dg,c])=>[dg,P.laneCount-c]);
      return {len:plan.total,chains:[{points:left,width},{points:right,width}],extras:[],steep:.7};
    }}}
    return null;
  },
  hold_chain(P){
    // 片方の端(幅1レーン)を押さえ、もう片手が残りの広い所でくの字かジグザグ。押さえは帯と同じ長さ
    const {C}=P,holdLeft=P.here>=P.laneCount/2;   // 指の今いる側と反対の端を押さえる
    const hw=P.width/4,lo=holdLeft?1.5+hw:hw,hi=holdLeft?P.laneCount-hw:P.laneCount-1.5-hw;
    const pats=[[1,-1],[1,-1,1],[1,-.5]];
    for(let k=0;k<pats.length;k++){const r=pats[(P.variant+k)%pats.length];
    for(const plan of planLegs(C,P.g,r.map(()=>lens(P,1,3)),{minGrids:Math.ceil((SHAPE_MIN_MS-MS_SLACK)/C.gridMs),maxGrids:Math.floor(SHAPE_MAX_MS/C.gridMs),salt:'hold'})){
    const t0=plan.legs[0]*C.gridMs/1000,dir=holdLeft?1:-1;
    for(const v of [.7,.5,.3,0]){
      const rel=pathFrom(C,plan.legs,r,(P.need+(P.cap-P.need)*v)*t0,P.need,P.cap,dir);if(!rel)continue;
      const s=placeStart(rel.map(p=>p[1]),lo,hi,holdLeft?lo:hi);if(s===null)continue;
      const sub=holdLeft?0:2*P.laneCount-2;
      return {len:plan.total,chains:[{points:rel.map(([dg,p])=>[dg,s+p]),width:P.width}],
        extras:[{type:'HOLD',grid:P.g,durationGrids:plan.total,lane:Math.floor(sub/2),subLane:sub,subLaneWidth:2,chainShapePart:true}],steep:1};
    }}}
    return null;
  },
  kink_tap(P){
    // くの字の折れ目(強い音)で、もう片手が反対の端(幅1レーン)をタップする。帯はタップから半レーン空けた残りの中
    const {C}=P,tapRight=P.here<P.laneCount/2;
    const hw=P.width/4,lo=tapRight?hw:1.5+hw,hi=tapRight?P.laneCount-1.5-hw:P.laneCount-hw;
    for(const plan of planLegs(C,P.g,[lens(P,1,3),lens(P,1,3)],{minGrids:Math.ceil((SHAPE_MIN_MS-MS_SLACK)/C.gridMs),maxGrids:Math.floor(SHAPE_MAX_MS/C.gridMs),salt:'tap'})){
    const turn=P.g+plan.legs[0];if(strengthAt(C,turn)<=0)continue;   // 折れ目に音が無ければこの形にしない
    const dir=tapRight?-1:1,t0=plan.legs[0]*C.gridMs/1000;
    for(const v of [.6,.35,0]){
      const rel=pathFrom(C,plan.legs,[1,-.7],(P.need+(P.cap-P.need)*v)*t0,P.need,P.cap,dir);if(!rel)continue;
      const s=placeStart(rel.map(p=>p[1]),lo,hi,tapRight?hi:lo);if(s===null)continue;
      const sub=tapRight?2*P.laneCount-2:0;
      return {len:plan.total,chains:[{points:rel.map(([dg,p])=>[dg,s+p]),width:P.width}],
        extras:[{type:'TAP',grid:turn,lane:Math.floor(sub/2),subLane:sub,subLaneWidth:2,chord:true,chainShapePart:true}],steep:1};
    }}
    return null;
  },
};
// 区間の長さの候補(格子)。「1区間の下限」の格子数に 0〜(hi-lo) 格子を足した長さ(lo が1なら下限ちょうどから)
function lens(P,lo,hi){const base=Math.max(1,Math.ceil((MIN_LEG_MS[P.D]||120)/P.C.gridMs-1e-9));const out=[];for(let k=lo;k<=hi;k++)out.push(base+(k-1));return out;}
// 1本の帯の点を道の中へ置く
function finishSingle(P,rel,len){
  const hw=P.width/4,s=placeStart(rel.map(p=>p[1]),hw,P.laneCount-hw,P.here);
  if(s===null)return null;
  return {len,chains:[{points:rel.map(([dg,p])=>[dg,s+p]),width:P.width}],extras:[],steep:1};
}
// 比の形を組み立てる(比の候補・区間の候補・振れ幅を順に試す)
function ratioShape(P,ratioSets,{legSets,equal=false,base='mid'}={}){
  const {C}=P,minG=Math.ceil((SHAPE_MIN_MS-MS_SLACK)/C.gridMs),maxG=Math.floor(((ratioSets[0].length===1?500:SHAPE_MAX_MS)+1)/C.gridMs);
  const order=ratioSets.map((r,i)=>({r,i})).sort((a,b)=>((a.i+P.variant)%ratioSets.length)-((b.i+P.variant)%ratioSets.length));
  const fr=base==='small'?[.15,.35,.05,0]:base==='step'?[.2,.5,0]:[[.35,.6,.85][P.variant%3],.5,.2,0];
  for(const {r} of order){
    for(const plan of planLegs(C,P.g,legSets(P,r),{equal,minGrids:minG,maxGrids:maxG,salt:r.join(',')})){
    const t0=plan.legs[0]*C.gridMs/1000;
    for(const dir of [P.dir,-P.dir])for(const f of fr){
      const rel=pathFrom(C,plan.legs,r,(P.need+(P.cap-P.need)*f)*t0,P.need,P.cap,dir);
      if(!rel)continue;
      const out=finishSingle(P,rel,plan.total);
      if(out)return out;
    }}
  }
  return null;
}

// 形を1つ組み立てる(作れなければ null)
const buildShape=(id,P)=>BUILD[id]?BUILD[id](P):null;

// 帯のノーツ(格子)。points は [始まりからの格子, 真ん中のレーン]。帯の点の lane は「真ん中 − 0.5」を半レーン刻みに(r1210-043)
const chainNote=(grid,points,width,shape)=>{
  const slidePoints=points.map(([dg,c])=>({grid:grid+dg,lane:Math.round((c-.5)*2)/2,subLaneWidth:width}));
  const len=points[points.length-1][0];
  const sub=Math.max(0,Math.round(points[0][1]*2-width/2));
  return {type:'SLIDE',grid,lane:slidePoints[0].lane,subLane:sub,subLaneWidth:width,durationGrids:len,slidePoints,
    endLane:slidePoints[slidePoints.length-1].lane,chainSlide:true,chainSpot:true,chainShape:shape};
};

// 帯の区間ごとの横の速さ(レーン/秒)
const segSpeeds=(note,gridMs)=>{const q=note.slidePoints,out=[];for(let i=1;i<q.length;i++){const dt=(q[i].grid-q[i-1].grid)*gridMs/1000;out.push(dt>0?Math.abs(q[i].lane-q[i-1].lane)/dt:0);}return out;};
// 向きが変わった回数(折れ)
const turnsOf=note=>{let t=0,prev=0;const q=note.slidePoints;for(let i=1;i<q.length;i++){const d=Math.sign(q[i].lane-q[i-1].lane);if(d&&prev&&d!==prev)t++;if(d)prev=d;}return t;};

// 形の決まりどおりか(見張り・生成のどちらでも使う)。返り値: 問題の並び(空なら OK)
const shapeProblems=(chains,{D,gridMs,need,cap,laneCount=6,steep=1,wave=false})=>{
  const bad=[];
  for(const n of chains){
    const len=n.durationGrids*gridMs;
    if(len<SHAPE_MIN_MS-MS_SLACK||len>SHAPE_MAX_MS+1)bad.push(`長さ ${Math.round(len)}ms`);
    const sp=segSpeeds(n,gridMs);
    if(sp.some(v=>v>cap+1e-6))bad.push(`横の速さ ${Math.max(...sp).toFixed(1)} が上限 ${cap} を超える`);
    if(wave){if(Math.max(...sp)<need-1e-6)bad.push('S字が急でない');}
    else if(sp.some(v=>v>0&&v<need*steep-1e-6))bad.push(`動く区間が急でない(${Math.min(...sp.filter(v=>v>0)).toFixed(1)})`);
    if(!wave){
      // 1区間の短さの下限(折れから次の折れまで。止まる区間は数えない)
      const q=n.slidePoints,minLeg=Math.max(1,Math.ceil((MIN_LEG_MS[D]||120)/gridMs-1e-9));
      for(let i=1;i<q.length;i++)if(q[i].lane!==q[i-1].lane&&q[i].grid-q[i-1].grid<minLeg)bad.push(`区間が短い(格子 ${q[i].grid-q[i-1].grid})`);
    }
    if(n.slidePoints.some(p=>Math.abs(p.lane*2-Math.round(p.lane*2))>1e-9))bad.push('点が半レーン刻みでない');
    if(n.slidePoints.some(p=>p.lane+.5-n.subLaneWidth/4<-1e-6||p.lane+.5+n.subLaneWidth/4>laneCount+1e-6))bad.push('道の外');
  }
  return bad;
};

module.exports={CHAIN_SHAPE_CATALOG,SHAPE_BY_ID,SHAPE_IDS,SHAPE_MIN_MS,SHAPE_MAX_MS,MIN_LEG_MS,chainShapesOption,shapesFor,orderShapes,buildShape,chainNote,segSpeeds,turnsOf,shapeProblems,hashOf};

if(require.main===module){
  const args=process.argv.slice(2),argOf=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:undefined;};
  const track=argOf('--track');
  if(!track){
    for(const s of CHAIN_SHAPE_CATALOG)console.log(`${s.on?'入':'切'} ${s.id.padEnd(14)} ${s.minDiff.padEnd(6)}から${s.hell?'':'(HELL は使わない)'} ${s.name}`);
    process.exit(0);
  }
  const path=require('path'),fs=require('fs');
  const CS=require('./rhythm-chart-chain-slide.js');
  const audio=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring',`${track.replace(/_/g,'-')}-v3-audio.json`),'utf8'));
  const C=CS.contextOf(audio),ms=g=>C.timing.beatZeroMs+g*C.gridMs;
  const shapes=chainShapesOption(argOf('--chain-shapes')||'all');
  // --sample-out <フォルダ> … 見本(公開しない): 形ごとに「その形だけを1か所置いた譜面」(ゲームの形・ms・節つき)を書き出す。
  //   rhythm-chart-sample-video.js --notes <形>.json で動くGIFに撮る(撮る区間を一緒に出す)
  if(argOf('--sample-out')){
    const {chainNodeTimes}=require('./rhythm-chain-slide-nodes.js');
    const out=argOf('--sample-out'),D=(argOf('--difficulty')||'MASTER').toUpperCase(),songId=argOf('--song')||track;
    fs.mkdirSync(out,{recursive:true});
    const list=[];
    for(const id of shapes){
      const res=CS.applyChainSlides([],audio,{difficulty:D,shapes:[id]});
      const mine=res.placed.filter(p=>p.shape===id);if(!mine.length){console.log(`${id}: 置けない`);continue;}
      const pick=mine[Math.floor(mine.length/2)];   // まん中あたりの1か所
      const notes=res.notes.filter(n=>n.grid>=pick.grid&&n.grid<=pick.grid+pick.len&&(n.chainShape===id||n.chainShapePart)).map(n=>{
        const o={type:n.type,timeMs:Math.round(ms(n.grid)),lane:n.lane,subLane:n.subLane,subLaneWidth:n.subLaneWidth};
        if(n.type==='HOLD'||n.type==='SLIDE')o.endTimeMs=Math.round(ms(n.grid+n.durationGrids));
        if(n.type==='SLIDE'){o.endLane=n.endLane;o.slidePoints=n.slidePoints.map(p=>({timeMs:Math.round(ms(p.grid)),lane:p.lane,subLaneWidth:p.subLaneWidth}));o.nodeMs=chainNodeTimes(songId,o.timeMs,o.endTimeMs);}
        return o;});
      const from=ms(pick.grid)/1000-1.2,to=ms(pick.grid+pick.len)/1000+.6;
      fs.writeFileSync(path.join(out,`${id}.json`),JSON.stringify({shape:id,name:SHAPE_BY_ID[id].name,difficulty:D,notes},null,1)+'\n');
      list.push({id,clip:`${from.toFixed(1)}-${to.toFixed(1)}`,at:(ms(pick.grid)/1000).toFixed(2)});
      console.log(`${id}: ${(ms(pick.grid)/1000).toFixed(2)}秒 --clips ${from.toFixed(1)}-${to.toFixed(1)}`);
    }
    fs.writeFileSync(path.join(out,'clips.json'),JSON.stringify(list,null,1)+'\n');
    process.exit(0);
  }
  for(const d of D_ORDER){
    const res=CS.applyChainSlides([],audio,{difficulty:d,shapes});
    console.log(`${d}: ${res.placed.length}本`+res.placed.map(p=>`\n  ${(ms(p.grid)/1000).toFixed(2).padStart(7)}秒 ${p.kind.padEnd(11)} ${String(p.shape||'line').padEnd(13)} ${Math.round(p.len*C.gridMs)}ms`).join(''));
  }
}

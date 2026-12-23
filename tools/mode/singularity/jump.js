// SINGULARITY の視点が「飛んで」見えないかを数える。画面の上の印(判定線の両端・空中の判定ラインの両端・道の奥・これから取るノーツの場所)が、
// 1コマ(16.7ミリ秒)と 100ミリ秒でどれだけ動くかを、ゲームと同じ計算で測る。ノーツ自身が流れてくる分は数えない(視点が動かした分だけ)
'use strict';
const {laneOf,skyOf,endOf,PRESS}=require('./chart');
const FRAME=1000/60,SPAN=6,GROUND=PRESS.ground,ROAD_MS=800,AHEAD_MS=500;
// ---- 上限 ----(縦持ちの画面の幅を1とした割合・傾きは度)
// 根拠: 目がなめらかに追える速さは1秒に約30度。スマホ(幅6.5cm)を30cm離して見ると、100ミリ秒で画面の幅の約24%にあたる。
// ノーツは同時にいくつも追うので、その半分の12%までにする。判定線は半レーン(7%)まで。1コマの上限は、100ミリ秒の上限をなめらかに動く時の、いちばん速い1コマ分。
// play=ノーツを取っている間 / free=ノーツの無い見せ場(目で追う物が道だけなので、回転や引きを大きく残す。1回転は 1.2秒以上)
const LIMITS={
  play:{line:.07,sky:.10,far:.18,note:.12,angle:5,line1:.018,far1:.045},
  free:{line:.55,sky:.50,far:.80,note:.12,angle:46,line1:.10,far1:.15},
};
// 横持ちは画面が広く、1度に見える範囲も広いので、同じ割合を横は1.26倍の長さで数える(叩く直前の動きの上限と同じ比)
const unitOf=shape=>shape.w>shape.h?390*1.26:shape.w;
// 姿勢1つを画面に写す。印: 0・1=判定線の左右の端 / 2・3=空中の判定ラインの左右の端 / 4=道の奥
const stage=(game,shape)=>{
  game.LIFT.ratio=game.LIFT.base=shape.lift;game.LINE.ratio=GROUND;
  const {w:W,h:H,lift}=shape,view=game.projection(),rect={width:W,height:H},L=game.boundary(0,GROUND)*W,R=game.boundary(6,GROUND)*W;
  const marks=[[L,GROUND*H],[R,GROUND*H],[L,(GROUND-lift)*H],[R,(GROUND-lift)*H]];view.update({pitch:0,pan:0},rect,GROUND);const top=view.distance(0),unit=unitOf(shape);
  const look=(p,t)=>{
    const m=game.sg.matrix(p,W,H,GROUND,p.free,lift);view.update({pitch:Math.abs(p.pitch)<.012?0:p.pitch,pan:Math.abs(p.pan)<.002?0:p.pan},rect,GROUND);
    const q=marks.map(([x,y])=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]),k=1/(1+view.depth*top),x=(W/2+view.shiftX*top)*k,y=view.shiftY*top*k,s=p.flip<0?-1:1;
    q.push([m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]);
    return {t,q,angle:Math.atan2(m[1]*s,m[0]*s)*180/Math.PI,m,view:[view.depth,view.shiftX,view.shiftY]};
  };
  // 画面の外から外への動きは見えないので数えない
  const seen=([x,y])=>x>-W*.03&&x<W*1.03&&y>-H*.03&&y<H*1.03,gone=r=>!r.q.some(seen);
  const move=(a,b)=>{if(gone(a)&&gone(b))return {line:0,sky:0,far:0,angle:0};const f=n=>Math.hypot(b.q[n][0]-a.q[n][0],b.q[n][1]-a.q[n][1])/unit,d=Math.abs(b.angle-a.angle)%360;return {line:Math.max(f(0),f(1)),sky:Math.max(f(2),f(3)),far:f(4),angle:d>180?360-d:d};};
  const put=(r,X,Y,q)=>{const k=1/(1+r.view[0]*q),x=(X+r.view[1]*q)*k,y=(Y+r.view[2]*q)*k,m=r.m;return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];};
  // これから取るノーツ(あと 0〜500ミリ秒)の場所が、視点のせいで動いた量。道の上の同じ場所を、前と後の視点で写して比べる
  // ノーツ(道の上の場所)が、判定線へ着く left ミリ秒前に、画面のどこにあるか。もとの道の位置を1度だけ出し、前と後の視点で写す
  const road=(n,left)=>{const yr=GROUND*game.travel(1-left/ROAD_MS);return [game.boundary(n.lane,yr)*W,(yr-(n.sky?game.skyLift(yr):0))*H,Math.max(-2.3,Math.min(1.08,1-yr/GROUND))];};
  const place=(r,n,left)=>put(r,...road(n,left));
  const noteMove=(a,b,spots,first)=>{let best=0;for(let k=first;k<spots.length&&spots[k].t<=b.t+AHEAD_MS;k++){const at=road(spots[k],spots[k].t-b.t),u=put(a,...at),v=put(b,...at);best=Math.max(best,Math.hypot(u[0]-v[0],u[1]-v[1])/unit);}return best;};
  return {look,move,place,noteMove,shape};
};
const spotsOf=notes=>notes.map(n=>({t:n.timeMs,end:endOf(n),lane:laneOf(n),sky:skyOf(n)}));
const EMPTY={line:0,sky:0,far:0,note:0,angle:0,line1:0,far1:0};
const firstFrom=(spots,t)=>{let lo=0,hi=spots.length;while(lo<hi){const m=(lo+hi)>>1;if(spots[m].t<t)lo=m+1;else hi=m;}return lo;};
// 上限の何倍か(1より大きい=飛んで見える)と、その種類
const over=(v,free)=>{const lim=free?LIMITS.free:LIMITS.play;let x=0,why='';for(const c in lim)if(v[c]/lim[c]>x){x=v[c]/lim[c];why=c;}return [x,why];};
// from〜to を1コマずつ見て、上限を超えている所を返す(続いている物は1つにまとめる)。pose=時刻→姿勢 tops=ノーツの無い見せ場
const inTops=(tops,t)=>tops.some(([x,y,end])=>t>x-20&&(t<y+20||end));
const scan=(S,pose,spots,tops,from,to,each,goal=1)=>{
  const rows=[],out=[];let cur=null,first=firstFrom(spots,from);const close=()=>{if(cur){out.push(cur);cur=null;}};
  for(let i=0,t=from;t<=to;i++,t=from+i*FRAME){
    const r=S.look(pose(t),t);rows.push(r);if(i<SPAN)continue;while(first<spots.length&&spots[first].t<t)first++;
    const o=rows[i-SPAN],b=S.move(o,r),a=S.move(rows[i-1],r),v={...b,note:S.noteMove(o,r,spots,first),line1:a.line,far1:a.far},free=inTops(tops,t),[x,why]=over(v,free);if(each)each(t,v,free);
    if(x<=goal)continue;if(cur&&(t-cur.to>120||cur.free!==free))close();
    if(!cur)cur={from:o.t,to:t,x:0,peak:{...EMPTY},free};cur.to=t;for(const c in v)cur.peak[c]=Math.max(cur.peak[c],v[c]);if(x>cur.x){cur.x=x;cur.why=why;cur.at=t;}
  }
  close();return out;
};
// 1曲を、配る物(cam)で測る。飛んで見える所の一覧に、中にあるノーツの数と、落ち着いてから次のノーツまでの時間を付ける
const jumps=(game,id,cam,shape,tops,each)=>{
  const spots=spotsOf(game.hellChart(id).notes).sort((a,b)=>a.t-b.t),S=stage(game,shape),end=spots.reduce((t,n)=>Math.max(t,n.end),0);
  return scan(S,t=>({...cam.at(t)}),spots,tops,Math.max(0,spots[0].t-1500),Math.max(end+300,...tops.map(q=>q[1]+100)),each).map(e=>{const next=spots[firstFrom(spots,e.to)];return {...e,held:spots.filter(q=>q.t<=e.to&&q.end>=e.from).length,next:next?Math.round(next.t-e.to):null};});
};
module.exports={jumps,scan,stage,spotsOf,over,inTops,firstFrom,LIMITS,FRAME,SPAN};

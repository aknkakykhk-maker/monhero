// SINGULARITY の動きを数える。配る物(詰めたあとの台本)を、ゲームと同じカメラで動かして測る。
// 見る形は、縦持ち(390×844 の道 390×797)と横持ち(844×390)。ノーツの速さは10(道の時間0.8秒)
'use strict';
const {jumps,stage,spotsOf}=require('./jump');
const {laneOf,skyOf,endOf,pressMove,spotOf,PRESS,UPRIGHT_MS}=require('./compose');
const SHAPES=PRESS.shapes,GROUND=PRESS.ground,ROAD_MS=800,TOP_GAP_MS=590,SIM_MAX=.6;
const DIMS=8,MIRROR=[1,1,0,0,1,1,0,0];
// 1曲を測る。cam = game.sg.camera(曲)
const measure=(game,id,cam,row,bars)=>{
  const chart=game.hellChart(id),notes=chart.notes.slice().sort((a,b)=>a.timeMs-b.timeMs),{sg}=game,pose=t=>({...cam.at(t)}),bad=[],sec=t=>(t/1000).toFixed(1)+'秒';
  const matrixAt=(p,s)=>sg.matrix(p,s.w,s.h,GROUND,p.free,s.lift),place=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]];
  // 見せ場: ノーツ・押さえている帯と重ならない。次のノーツの 0.59秒前までに終わる
  let gap=1e9;
  for(const [a,b,ending] of row.tops){
    const hit=notes.find(n=>n.timeMs<b&&endOf(n)>a);if(hit)bad.push(sec(a)+' の見せ場が、'+sec(hit.timeMs)+' のノーツと重なる');
    const next=notes.find(n=>n.timeMs>=b);if(next&&!ending){gap=Math.min(gap,next.timeMs-b);if(next.timeMs-b<TOP_GAP_MS)bad.push(sec(a)+' の見せ場の終わりから次のノーツまで '+Math.round(next.timeMs-b)+'ミリ秒('+TOP_GAP_MS+' 以上)');}
  }
  const spots=notes.map(n=>spotOf(game,n)),press=[0,0],shift=[0,0],pressAt=['',''];
  SHAPES.forEach((s,i)=>{
    game.LIFT.ratio=game.LIFT.base=s.lift;game.LINE.ratio=GROUND;const view=game.projection(),w={};let moved=0,edge=0,edgeAt=0;
    notes.forEach((n,k)=>{
      const q=spots[k],before=pose(q.t-PRESS.ms),now=pose(q.t),d=pressMove(game,q,s,before,now);if(d>press[i]){press[i]=d;pressAt[i]=sec(q.t);}
      // 叩く時に、押す場所が画面の端へ出ていないか
      const [x,y]=place(matrixAt(now,s),q.x*s.w,(GROUND-(q.sky?s.lift:0))*s.h);if(x<8||x>s.w-8||y>s.h-12||y<0){edge++;edgeAt=edgeAt||q.t;}
      // 叩く0.5秒前に、いつもの道の位置から1レーン以上ずれて見えるか(表示 Lv. に使う)
      const p=pose(q.t-500),yr=GROUND*game.travel(1-500/ROAD_MS),X=game.boundary(laneOf(n),yr)*s.w,Y=(yr-game.skyLift(yr)*q.sky)*s.h;w.pitch=p.pitch;w.pan=p.pan;view.update(w,{width:s.w,height:s.h},GROUND);
      const far=view.distance(yr*s.h),z=1/(1+view.depth*far),[u,v]=place(matrixAt(p,s),(X+view.shiftX*far)*z,(Y+view.shiftY*far)*z);if(Math.hypot(u-X,v-Y)>=game.scale(yr)*s.w/6)moved++;
    });
    shift[i]=moved/notes.length;
    if(press[i]>s.limit)bad.push(s.name+': '+pressAt[i]+' のノーツで、叩く直前0.2秒に押す場所が '+press[i].toFixed(0)+'px 動く('+s.limit+'px 以内)');
    if(edge)bad.push(s.name+': 押す場所が画面の端に近すぎるノーツ '+edge+'個('+sec(edgeAt)+'〜)');
  });
  // 判定線の両端が画面の下へ出ないか・道がまっすぐで止まっている時間の割合
  let still=0,count=0,below=[0,0];const from=bars[0].a,to=bars[bars.length-1].b;
  for(let t=from;t<to;t+=40){
    const p=pose(t);count++;if(!p.spin&&Math.abs(p.roll)/16+Math.abs(p.pan)/.15+Math.abs(p.pitch)+Math.abs(p.slope)/.17+Math.abs(p.slide)/.09+Math.abs(p.thin-1)/.28<.25)still++;
    if(p.spin||p.split||p.fly||t>notes[notes.length-1].timeMs)continue;
    SHAPES.forEach((s,i)=>{const m=matrixAt(p,s);if([0,6].some(e=>place(m,game.boundary(e,GROUND)*s.w,GROUND*s.h)[1]>s.h-4)&&!below[i]){below[i]=t;bad.push(s.name+': '+sec(t)+' に判定線の端が画面の下へ出る');}});
  }
  // 見せ場の外では、判定線の両端がいつも画面の中にある。ノーツは、取る 0.15秒前には必ず見えている
  SHAPES.forEach(s=>{
    const S=stage(game,s),out=([x,y])=>x<-3||x>s.w+3||y<0||y>s.h;let away=0,awayAt=0,hidden=0,hiddenAt=0;
    for(let t=notes[0].timeMs;t<notes[notes.length-1].timeMs;t+=1000/30){if(row.tops.some(([a,b])=>t>=a&&t<=b))continue;if(S.look(pose(t),t).q.slice(0,2).some(out)){away++;awayAt=awayAt||t;}}
    for(const q of spotsOf(notes))if(out(S.place(S.look(pose(q.t-150),q.t-150),q,150))){hidden++;hiddenAt=hiddenAt||q.t;}
    if(away)bad.push(s.name+': 見せ場の外で、判定線の端が画面の外に出る('+sec(awayAt)+'〜・'+away+'コマ)');if(hidden)bad.push(s.name+': 取る 0.15秒前に画面の外にあるノーツ '+hidden+'個('+sec(hiddenAt)+'〜)');
  });
  // 視点が飛んで見える所(画面の上の速さが jump.js の上限を超える所)が無いか。5% は、台本の目盛りに丸めた分
  let jump=0;SHAPES.forEach(s=>{const far=jumps(game,id,cam,s,row.tops).filter(e=>e.x>1.05).sort((a,b)=>b.x-a.x);if(!far.length)return;jump+=far.length;const e=far[0];
    bad.push(s.name+': 視点が飛んで見える所 '+far.length+'か所(いちばん速いのは '+sec(e.at)+'・上限の'+e.x.toFixed(1)+'倍・次のノーツまで '+(e.next===null?'なし':e.next+'ミリ秒')+')');});
  // 似ている度合いの元: 1小節に8回、姿勢を並べる
  const track=[];for(const b of bars.slice(1,-1))for(let i=0;i<8;i++){const p=pose(b.a+(b.b-b.a)*(i+.5)/8);track.push([p.roll/16,p.pan/.15,p.pitch,(p.zoom-1)/.25,p.slope/.17,p.slide/.09,(p.thin-1)/.28,p.spin?2:0]);}
  return {bad,jump,press,shift,up:Math.round((shift[0]+shift[1])*50),still:still/count,gap:gap>1e8?null:Math.round(gap),track,notes:notes.length,sky:notes.filter(skyOf).length};
};
// 2曲の動きの似ている度合い(1=同じ・0=無関係)。左右が逆なだけの物も同じとみなす
const similar=(A,B)=>{
  const n=Math.min(A.length,B.length);let best=0;
  for(const f of [1,-1]){let xy=0,xx=0,yy=0;for(let i=0;i<n;i++)for(let c=0;c<DIMS;c++){const a=A[i][c],b=B[i][c]*(MIRROR[c]?f:1);xy+=a*b;xx+=a*a;yy+=b*b;}best=Math.max(best,xy/Math.sqrt(xx*yy||1));}
  return best;
};
// 表示の Lv.: 見失いやすいノーツの割合だけ、HELL の Lv. に足す(ゲームの rhythmSingularityLevel と同じ式)
const levelOf=(hell,up)=>Math.max(hell+1,Math.round(hell*(1+.35*up/100)));
module.exports={measure,similar,levelOf,SIM_MAX,TOP_GAP_MS,UPRIGHT_MS};

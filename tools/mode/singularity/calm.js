// 台本の動きが「飛んで」見えないようにする仕上げ。画面の上の速さが上限(jump.js の LIMITS)を超えた所だけを見つけ、
// その時に効いているチャンネルの点を、まず前後へのばしてゆっくりにし、のばす余地が無ければ小さくする。どの部品・どの曲にも同じ決まりで効く
'use strict';
const {scan,stage,spotsOf,inTops,firstFrom,LIMITS,FRAME,SPAN}=require('./jump'),{PRESS}=require('./chart');
const GOAL=.95; // 台本の目盛りに丸めた時に上限を越えないよう、少し内側をねらう
const SMALL={roll:.3,zoom:.008,pitch:.03,pan:.004,slope:.004,slide:.002,thin:.008,tall:.008,lift:.002,spin:2,fly:.01,flip:.02,split:9,dark:9};
// 1コマ(〜50ミリ秒)で別の姿勢へ移る点を外す。次の点へ、前の姿勢からまっすぐ向かう(部品の頭で姿勢を置き直していた所)
const unsnap=ch=>{let n=0;for(const c in ch){const q=ch[c];if(!(SMALL[c]<9))continue;for(let i=1;i<q.length-1;i++){const a=q[i-1],b=q[i];if(b[0]-a[0]<50&&b[0]-a[0]>1.5&&Math.abs(b[1]-a[1])>SMALL[c]){q.splice(i,1);i--;n++;}}}return n;};
// 上限に近い物・超えた物のはみ出しの合計
const excess=(v,free)=>{const lim=free?LIMITS.free:LIMITS.play;let x=0;for(const c in lim){const o=v[c]/lim[c]-.7;if(o>0)x+=o*o;}return x;};
// 前に見た時から点が変わった所(前後の点までの間)。変わっていない所は見直さない
const copyOf=ch=>Object.fromEntries(Object.entries(ch).map(([c,q])=>[c,q.map(k=>[k[0],k[1]])]));
const changed=(old,ch)=>{const out=[];for(const c in ch)for(const [a,b] of [[old[c]||[],ch[c]],[ch[c],old[c]||[]]]){const has=new Set(a.map(k=>k[0]+','+k[1]));b.forEach((k,i)=>{if(!has.has(k[0]+','+k[1]))out.push([(b[i-1]||k)[0]-50,(b[i+1]||k)[0]+150]);});}return out;};
const joined=l=>{const out=[];for(const r of l.sort((x,y)=>x[0]-y[0])){const z=out[out.length-1];if(z&&r[0]<=z[1]+100)z[1]=Math.max(z[1],r[1]);else out.push([Math.max(0,r[0]),r[1]]);}return out;};
// seen … 同じ曲で続けて呼ぶ時に、前に見終わった形を覚えておく箱
const calm=(game,{ch,list,tops,pose,seen={}})=>{
  const HOME=game.sg.HOME,spots=spotsOf(list),end=spots.reduce((t,n)=>Math.max(t,n.end),0),names=Object.keys(ch).filter(c=>SMALL[c]<9&&ch[c].length>1);
  const find=(q,t)=>{let lo=0,hi=q.length;while(lo<hi){const m=(lo+hi)>>1;if(q[m][0]<t)lo=m+1;else hi=m;}return lo;};
  let left=0;
  // 横持ちの直しで縦持ちがはみ出すことがあるので、両方が収まるまで回る
  for(let round=0;round<3;round++){left=0;for(const shape of PRESS.shapes){
    const S=stage(game,shape),worst=(A,B,C,t,free)=>{const a=S.look(A,t-SPAN*FRAME),b=S.look(B,t),c=S.look(C,t-FRAME),v={...S.move(a,b),note:S.noteMove(a,b,spots,firstFrom(spots,t))},one=S.move(c,b);v.line1=one.line;v.far1=one.far;return excess(v,free);};
    const mark=seen[shape.name];let ranges=mark?joined([...changed(mark.ch,ch),...mark.rest]):[[Math.max(0,spots[0].t-1500),Math.max(end+300,...tops.map(q=>q[1]+100))]],rest=[];
    for(let pass=0;pass<90&&ranges.length;pass++){
      const eps=ranges.flatMap(([a,b])=>scan(S,pose,spots,tops,a,b,null,GOAL)),touched=[];if(!pass)left+=eps.length;if(!eps.length){rest=[];break;}
      for(const e of eps){
        const t=e.at,free=e.free,A=pose(t-SPAN*FRAME),B=pose(t),C=pose(t-FRAME),full=e.x,sum=worst(A,B,C,t,free);
        // どのチャンネルが効いているか: 1つずつ止めてみて、上限からのはみ出しの合計が下がった量で見る(いちばん大きい1つだけで見ると、打ち消し合う2つの動きのどちらも選べない)
        const can=names.filter(c=>{const q=ch[c];for(let i=Math.max(1,find(q,t-SPAN*FRAME+1));i<q.length&&q[i-1][0]<t;i++)if(q[i][0]-q[i-1][0]>=1.5&&Math.abs(q[i][1]-q[i-1][1])>=SMALL[c])return true;return false;}); // 直せる点がある物だけ(拍の寄りは台本の点ではないので動かせない)
        const gain=can.map(c=>{const b={...B,[c]:A[c]},p={...C,[c]:A[c]};if(c==='spin'){b.free=p.free=A.free;}return [c,sum-worst(A,b,p,t,free)];}).filter(g=>g[1]>sum*.08).sort((x,y)=>y[1]-x[1]),best=gain.length?gain[0][1]:0;
        // 打ち消し合う動き(寄りながら低い位置へ、など)は、片方だけ止めると余計に動く。その時は、動いている物を全部一緒にゆるめる
        if(!gain.length)for(const c of can)gain.push([c,0]);
        for(const [c,g] of gain){
          if(g<best*.35)break;const q=ch[c];
          for(let i=Math.max(1,find(q,t-SPAN*FRAME+1));i<q.length;i++){
            const a=q[i-1],b=q[i];if(a[0]>=t)break;const d=b[1]-a[1],dt=b[0]-a[0];if(dt<1.5||Math.abs(d)<SMALL[c]||c==='spin'&&Math.abs(d)>300)continue;
            // のばす: 止まっている間へは大きく、動いている隣へは少しだけ
            const p=q[i-2],n=q[i+1],hold=(x,y)=>Math.abs(x[1]-y[1])<SMALL[c],step=dt*Math.min(.3,(full-1)*.5+.03);
            // 見せ場の中の点は、時間の外へ動かさない(道が画面の外にある姿勢が、ノーツのある所へ残る)
            const later=n&&!tops.some(([x,y])=>b[0]>x-1&&b[0]<=y+1)?Math.min(step,Math.max(0,hold(b,n)?n[0]-b[0]-20:(n[0]-b[0]-dt)*.3)):0,early=p&&!inTops(tops,a[0]+1)?Math.min(step,Math.max(0,hold(p,a)?a[0]-p[0]-20:(a[0]-p[0]-dt)*.3)):0;
            touched.push([a[0]-200,b[0]+200]);if(p)touched.push([p[0]-50,a[0]+150]);if(n)touched.push([b[0]-50,n[0]+150]);
            if(pass<30&&later+early>=step*.6){b[0]+=later;a[0]-=early;continue;}
            // 小さくする: もとの姿勢から遠い方の端を寄せる
            const k=Math.max(.75,Math.min(.95,1-(full/GOAL-1)*.5)),far=Math.abs(b[1]-HOME[c])>=Math.abs(a[1]-HOME[c]);
            if(pass<30){b[0]+=later*.5;a[0]-=early*.5;}
            if(far){const v=a[1]+d*k;for(let j=i;j<q.length&&hold(q[j],b);j++)if(q[j]!==b)q[j][1]=v;b[1]=v;}else{const v=b[1]-d*k;for(let j=i-2;j>=0&&hold(q[j],a);j--)q[j][1]=v;a[1]=v;}
          }
        }
      }
      rest=eps.map(e=>[e.from-120,e.to+120]);ranges=joined([...touched,...rest]);
    }
    seen[shape.name]={ch:copyOf(ch),rest};
  }if(!left)break;}
  return left;
};
// 坂と傾きが同じ向きに重なって、判定線の端が画面の下へ出る所を、もとの姿勢へ寄せる(のばした動きどうしが重なる所で起きる)
const keepIn=(game,{ch,tops,pose,from,to})=>{
  const HOME=game.sg.HOME;for(const shape of PRESS.shapes)for(let pass=0;pass<20;pass++){
    const S=stage(game,shape);let hit=0;
    for(let t=from;t<to;t+=20){if(inTops(tops,t))continue;const p=pose(t);if(Math.abs(p.slope)<.08)continue;const r=S.look(p,t); // 坂が小さい所は、視点の計算の側の抑えだけで足りる
     if(Math.max(r.q[0][1],r.q[1][1])<=shape.h-7)continue;hit++;
      for(const c of ['slope','roll','lift'])for(const k of ch[c])if(k[0]>t-450&&k[0]<t+450)k[1]=HOME[c]+(k[1]-HOME[c])*.94;t+=300;}
    if(!hit)break;
  }
};
module.exports={calm,keepIn,unsnap};

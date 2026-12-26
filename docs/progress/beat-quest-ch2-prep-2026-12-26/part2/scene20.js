// この見本の時刻は秒。照準が付いたら手動では命中するまで待つ。
'use strict';
const canvas = document.querySelector('canvas'), g = canvas.getContext('2d');
const mode = document.querySelector('#mode'), target = document.querySelector('#target');
const title = document.querySelector('h1'), note = document.querySelector('p');
const base = '../../../../monster-hero/images/';
const images = {};
const files = {
  whale: 'monsters/bq-story/20.webp',
  splash: 'fx/battle/water-splash.webp',
  ring: 'fx/battle/bq-power-starM.webp',
  hit: 'fx/battle/bq-power-starB.webp',
  slash: 'fx/battle/slash-cyan.webp',
  light: 'fx/battle/sparkle-cyan.webp',
};

// 39-beat-quest-combo-stage.jsx の pic と 56-monsuc-boutfx-show.jsx の補間・帯。
// 見本の素材は全て読み込み済みの画像。帯の単色部分だけを2Dの丸い線に渡す。
const X = { tex: k => images[k] };
const msxFxTint = color => color;
  const pic = (k, x, y, w, h = 0, { rot = 0, a = 1, op, flip = false } = {}) => { const c = typeof k === 'string' ? X.tex(k) : k; if (!c || a <= 0.004 || !w) return; g.save(); g.globalAlpha *= Math.min(1, a); if (op) g.globalCompositeOperation = op; g.translate(x, y); if (rot) g.rotate(rot); if (flip) g.scale(-1, 1); const q = h || w * c.height / c.width; if (c.r) g.drawImage(c.im, ...c.r, -w / 2, -q / 2, w, q); /* 画像の中の一部分を指す絵(39-beat-quest-combo-power.jsx) */ else g.drawImage(c, -w / 2, -q / 2, w, q); g.restore(); };
const msxCl = (v) => Math.max(0, Math.min(1, v)), msxPr = (t, a, d) => (t <= a ? 0 : t >= a + d ? 1 : (t - a) / d), msxLp = (a, b, u) => a + (b - a) * u;
const msxO3 = (v) => 1 - Math.pow(1 - msxCl(v), 3), msxI3 = (v) => Math.pow(msxCl(v), 3), msxEz = (v) => { const u = msxCl(v); return u * u * (3 - 2 * u); };
const msxEnv = (t, a, b, i, o) => (t <= a || t >= b ? 0 : Math.min(msxCl((t - a) / i), msxCl((b - t) / o)));
const msxHop = (t, s, d) => (t < s || t > s + d ? 0 : Math.sin((t - s) / d * Math.PI));
const msxStrip = (c, P, w0, w1, k, a = 1, a1 = a, tint = '') => { c.tint = msxFxTint(tint); c.strip(P, w0, w1, k, a, a1); c.tint = 0; };
const bands = {
  strip(points, width, endWidth, kind, alpha) {
    g.save();
    g.globalAlpha *= alpha;
    g.strokeStyle = this.tint;
    g.lineCap = g.lineJoin = 'round';
    g.lineWidth = width;
    g.beginPath();
    for (const [x,y] of points) g.lineTo(x,y);
    g.stroke();
    g.restore();
  }
};
const tile = (im,x,y,w,h) => ({im, r:[x,y,w,h],width:w,height:h});
const frame = (im,i) => tile(im,112*i,0,112,112);
const ease = (t,start,length) => msxEz(msxPr(t,start,length));

// 左ひれの下に固定した糸。各ひもの点を連続でほどき、右の端から抜く。
function knot(t) {
  if (t >= 1.38) return;
  const pull = ease(t,.08,.74), fall = ease(t,.4,.98);
  const paths = [];
  for (const sign of [1,-1]) {
    const line = [];
    const u = sign===1 ? pull : ease(t,.35,.72);
    for (let j=0;j<=80;j++) {
      const p=j/80;
      // 輪の自由端が引かれると、輪の長さが端に移る。
      const a = p*Math.PI*2;
      const x = 31*(1-Math.cos(a)) + Math.max(0,p-.75)*136;
      const y = 26*Math.sin(a) + Math.max(0,p-.75)*352;
      line.push([sign*msxLp(x,104*p,u) + 100*fall,
        msxLp(y,sign*16*Math.sin(p*4),u) + 195*fall*fall]);
    }
    paths.push(line);
  }
  const fold = [];
  for(let i=0;i<=48;i++) {
    const p=i/48;
    fold.push([msxLp(-56+106*p,-102+206*p,pull)+100*fall,
      msxLp(-43+18*Math.sin(p*Math.PI)+36*p,0,pull)+195*fall*fall]);
  }
  paths.push(fold);
  const a = 1-ease(t,.86,.52);
  for(const [width,col] of [[14,'#fce5af'],[10,'#24182d']]) {
    for (const path of paths) msxStrip(bands,path,width,width,'flat',a,a,col);
  }
}

let manual=false, start=0, fired=null, finished=false;
const aimAt=2.46, shootAt=4.12, end=7.2;
function scene(time,shot=shootAt) {
  const w=innerWidth,h=innerHeight, wide=w/h>1.4;
  const scale=Math.min(2,devicePixelRatio);
  if(canvas.width!==Math.round(w*scale)||canvas.height!==Math.round(h*scale)) {
    canvas.width=Math.round(w*scale); canvas.height=Math.round(h*scale);
  }
  g.setTransform(scale,0,0,scale,0,0);
  g.clearRect(0,0,w,h);
  const t=time, q=t-shot;
  const zoom=ease(t,2.02,.82)-ease(q,1.36,1.06);
  const rise=ease(t,1.05,.48)-ease(t,1.55,.72);
  const breath=msxHop(t,0,.57)+msxHop(t,.62,.57);
  const size=wide ? Math.min(w*.47,h*.84) : Math.min(w*.98,h*.53);
  const d=wide ? size*(1+.22*zoom+.018*breath) : Math.min(size*(1+.15*zoom+.018*breath),h*.47);
  const x=w*(wide ? .645:.50)-d*(wide ? .09:.01)*zoom;
  const y=h*(wide ? .542:.42)+d*(.012*Math.sin(t*3.2)-.026*rise-.022*breath-(wide ? .04:.016)*zoom);
  const angle=.021*Math.sin(3*t)-.055*rise+.027*msxHop(q,.5,1.2);
  g.fillStyle='rgba(4,27,51,'+(.11+.35*zoom-.09*ease(q,1.4,.8))+')';
  g.fillRect(0,0,w,h);
  g.save();
  g.translate(x,y); g.rotate(angle); g.scale(d/1000,d/1000);
  g.translate(-500,-500);
  pic('whale',500,500,1000);
  // 潮の根元、結び目、命中点はすべて同じ原画の座標。
  if(t>=1.20 && t<2.65) {
    const s=msxPr(t,1.20,1.45), f=2+Math.floor(14*s);
    const z=Math.min(420,1000*((y-(wide?6:h*.04+42))/d-.15))*(.86+.14*msxO3(s*3));
    pic(frame(images.splash,f),445,149-z*.47,z,0,{a:msxEnv(t,1.2,2.65,.12,.32)});
  }
  // 既存の水色の粒を放物線に沿って飛ばす。
  for(let i=0;i<18;i++) {
    const u=(t-1.28-.036*i)/.95;
    if(u<=0||u>=1) continue;
    const k=wide?1:.8;
    const height=Math.min(250,1000*((y-(wide?10:h*.04+54))/d-.16));
    const offset=(i%2?1:-1)*(110+18*(i%7))*k;
    pic(frame(images.light,Math.floor(16*u)),445+offset*u,149-height*(.63+.06*(i%6))*4*u*(1-u),
      24+i%5*7,0,{a:msxEnv(u,0,1,.1,.21)});
  }
  g.translate(743,724);
  const pos=g.getTransform(), tx=pos.e/scale, ty=pos.f/scale;
  knot(q);
  const radius=Math.max(28,d*.094);
  if(t>=aimAt && q<.22) {
    const a=msxEnv(t,aimAt,shot+.22,.19,.22);
    const z=(radius*1000/d)*2.34*(1+.68*(1-ease(t,aimAt,.47))+.034*Math.sin(t*7));
    pic(tile(images.ring,0,0,520,520),0,0,z,0,{rot:t*1.25,a});
  }
  g.restore();
  if(q>=0 && q<.35) {
    const u=q/.35, side=radius*3;
    pic(tile(images.slash,120*Math.floor(6*u),0,120,144),tx,ty,side,0,{a:1-ease(u,.6,.4)});
    pic(tile(images.hit,524,0,520,520),tx,ty,side*msxO3(u*2),0,{a:1-u});
  }
  if(q>=.9 && q<2.85) {
    for(let i=0;i<12;i++){
      const u=(q-.9-i*.039)/1.45;
      if(u<0||u>=1) continue;
      const theta=2.4*i, r=size*(.16+.24*(i%4)/3)*msxO3(u);
      pic(frame(images.light,Math.floor(u*16)),tx+r*Math.cos(theta),
        ty+r*Math.sin(theta)-size*.62*u*u,size*(.06+.035*(i%3)),0,{a:Math.sin(Math.PI*u)});
    }
  }
  const canAim = t>=aimAt && q<0;
  const [heading,desc]=t<1.2 ? ['息つぎの合図','予告　2拍後に全体攻撃'] :
    t<aimAt ? ['天まで潮吹き','全体攻撃'] :
    canAim ? ['ひと休み','攻撃対象　左ひれの結び目'] :
    q<1.38 ? ['結び目に命中','右の糸を解除中'] :
    ['封じ糸を解除','歌のかけら「海の旋律」'];
  if(title.textContent!==heading) {
    title.textContent=heading;
    note.textContent=desc;
  }
  target.hidden=!canAim;
  const reach=Math.max(48,radius*2);
  if(canAim) Object.assign(target.style,{left:tx+'px',top:ty+'px',width:reach+'px',height:reach+'px'});
  return {tx,ty,heading,reach};
}

function restart(playManually) {
  if(finished) requestAnimationFrame(tick);
  manual=playManually; fired=null; finished=false; start=performance.now();
  mode.textContent=manual?'自動で再生':'自分で狙う';
  mode.disabled=false;
  scene(0);
}
function tick(now) {
  const t=Math.max(0,(now-start)/1000);
  const shot=fired ?? (manual ? Infinity : shootAt);
  scene(t,shot);
  if(t>=shot+end-shootAt) {
    finished=true;
    mode.textContent='もう一度';
    return;
  }
  requestAnimationFrame(tick);
}
target.onclick=()=>{
  if(!target.hidden && fired===null) fired=(performance.now()-start)/1000;
};
mode.onclick=()=>restart(finished?manual:!manual);
window.ready=Promise.all(Object.entries(files).map(async ([key,file])=>{
  const im=new Image();
  im.src=base+file; await im.decode(); images[key]=im;
})).then(async ()=>{
  await document.fonts.ready;
  if(location.hash==='#capture') { scene(0); return; }
  restart(matchMedia('(prefers-reduced-motion:reduce)').matches);
  requestAnimationFrame(tick);
  addEventListener('resize',()=>{ if(finished) scene(end); });
}).catch(error=>{
  title.textContent='画像の読み込み失敗'; throw error;
});

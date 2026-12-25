// 剣士モッチーの二刀 2/3: つばと柄はいつもの絵のまま、刃だけを同じ描き方で足す。座標: 軸 x=0・つばの星の中心 y=0・上(剣先)が +。1 = いつもの絵の1px
const {chromium}=require('playwright');const fs=require('fs');const O=process.argv[2];
const page=()=>{
 const Q=4, W=300, UP=800, DN=250; // Q … 描く細かさ
 window.make=(kind,up)=>{ const dark=kind==='l';
  let seed=dark?11:29; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;}, mix=(a,b,p)=>a+(b-a)*p, cl=(v)=>Math.max(0,Math.min(1,v));
  const c=document.createElement('canvas');c.width=W*Q;c.height=(UP+DN)*Q;const g=c.getContext('2d');g.scale(Q,Q);g.translate(W/2,UP);g.scale(1,-1);g.lineJoin='miter';g.miterLimit=3;
  const glow=document.createElement('canvas');glow.width=c.width;glow.height=c.height;const G=glow.getContext('2d');G.scale(Q,Q);G.translate(W/2,UP);G.scale(1,-1);G.lineJoin='round';G.lineCap='round'; // 燃えた時に光る線だけの絵
  const C=dark?{out:'#07050f',rim:'#2a2050',line:'#e2e0fa',band:'#6b64ab',band2:'#4b4384',ink:'#0a0812',f:['#130f1f','#1a1529','#221b38','#2e2550','#463b7c','#7a70bd'],lit:'#a79fe0',wh:'#f6f3ff'}:{out:'#062230',rim:'#0f6686',line:'#ffffff',band:'#5de6f0',band2:'#25afc8',ink:'#07475c',f:['#0b6882','#128aa6','#1fa9c6','#3fcfe2','#6ff0f7','#b9fafc'],lit:'#c9fdff',wh:'#ffffff'};
  const poly=(p,f,s,w,t=g)=>{t.beginPath();p.forEach((q,i)=>i?t.lineTo(...q):t.moveTo(...q));t.closePath();if(f){t.fillStyle=f;t.fill();}if(s){t.strokeStyle=s;t.lineWidth=w;t.stroke();}};
  const line=(p,s,w,t=g)=>{t.beginPath();p.forEach((q,i)=>i?t.lineTo(...q):t.moveTo(...q));t.strokeStyle=s;t.lineWidth=w;t.stroke();};
  // 先の細る、光る割れ目(両端がとがる)
  const crack=(p,w,s,t=g)=>{const n=p.length,L=[],R=[];for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,h=(i===0||i===n-1?0:w/2);L.push([p[i][0]-dy/l*h,p[i][1]+dx/l*h]);R.push([p[i][0]+dy/l*h,p[i][1]-dx/l*h]);}poly([...L,...R.reverse()],s,null,0,t);};
  // 刃の外形(右半分)。つばの矢じりと同じ形で終わる
  const B0=dark?68.4:59.4, E=[[B0,20],[B0,175],[dark?59:56,470],[52,570],[68,620],[0,786]], wAt=(y)=>{for(let i=1;i<E.length;i++)if(y<=E[i][1])return mix(E[i-1][0],E[i][0],(y-E[i-1][1])/(E[i][1]-E[i-1][1]));return 0;};
  // 内側へ d だけ寄せた形(とがりは長く)
  const inset=(d)=>{const k=d/0.905;return [[B0-d,20],[B0-d,175],[(dark?59:56)-d,470],[52-d*1.02,570+d*0.25],[68-d*1.33,620+d*0.12],[0,786-d*2.6]];};
  const both=(e)=>[...e,...e.slice(0,-1).reverse().map(([x,y])=>[-x,y])];
  const blade=both(E);
  // つばの際は、いつもの絵の切り欠きを見せる
  g.save(); g.beginPath(); [[-90,86],[-44,86],[-44,64],[-24,44],[24,44],[44,64],[44,86],[90,86],[90,810],[-90,810]].forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q)); g.clip();
  poly(blade,C.out,C.out,5);            // 黒い縁
  poly(both(inset(0.2)),C.rim);           // 濃い縁の色
  poly(both(inset(2.5)),C.line);        // 細い光
  { // 帯: 左右と先で明るさを変える
    const a=inset(dark?4.6:5.4),b=inset(12.4); const gr=g.createLinearGradient(0,20,0,768); (dark?[[0,'#6b64ab'],[.3,'#544c92'],[.5,'#8078c4'],[.62,'#4d4588'],[.8,'#7a72be'],[1,'#b9b3ee']]:[[0,'#ffffff'],[.12,'#e8fdff'],[.3,'#62e8f1'],[.48,'#ffffff'],[.62,'#49d3e2'],[.8,'#a8f7fa'],[1,'#ffffff']]).forEach(q=>gr.addColorStop(...q));
    poly(both(a),gr);
    // 帯の割れ: 所どころ、色の違う面にする
    for(const s of [-1,1]) for(let i=0;i<13;i++){const y=60+i*44+rnd()*24,l=16+rnd()*34;const o=(q,d)=>s*(wAt(q)-d);const k=rnd();poly([[o(y,4.7),y],[o(y+l,4.7),y+l*0.86],[o(y+l*0.9,12.8),y+l],[o(y+l*0.12,12.8),y+l*0.3]],k<.4?C.band2:k<.75?C.band:C.lit);}
    line(both(b).concat([b[0]]),C.ink,2.2);
    // 光る線の絵
    line(blade.slice(1,-1),'#fff',3.2,G);
  }
  const inner=both(inset(12.6)); g.save(); g.beginPath(); inner.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q)); g.closePath(); g.clip(); G.save(); G.beginPath(); inner.forEach((q,i)=>i?G.lineTo(...q):G.moveTo(...q)); G.closePath(); G.clip();
  g.fillStyle=C.f[1];g.fillRect(-80,0,160,800);
  const core=(y)=>y<600?mix(27,15,cl(y/600)):mix(15,0,cl((y-600)/128)); // 中の筋の半分の幅
  // 左右の面: ななめに割れた大きな結晶。付け根は細かく、先へ行くほど長くなめらかに
  for(const s of [-1,1]){ let y=20,k=0; const P=[]; while(y<760){ const h=(dark?1.3:1.55)*mix(24,62,cl(y/520))*(0.72+0.6*rnd()); P.push([y,y+h*(0.15+0.7*rnd()),mix(0.32,0.68,rnd())]); y+=h; k++; } P.push([800,820,.5]);
    const X=(yy,u)=>s*mix(core(yy),wAt(yy)-12,u);
    for(let i=0;i<P.length-1;i++){ const [a0,b0,m0]=P[i],[a1,b1,m1]=P[i+1]; const lift=s<0?1:0; // 光は左上から
      const p0=[X(a0,0),a0],q0=[X(b0,1),b0],p1=[X(a1,0),a1],q1=[X(b1,1),b1],m=[X(mix(a0,b1,.5),mix(m0,m1,.5)),mix(a0,b1,.52)];
      const tone=()=>dark?[0,0,0,0,1,1,1,2,2,3][Math.floor(rnd()*10)]:[1,1,2,2,2,3,3,3,4,4][Math.floor(rnd()*10)];
      const face=(pts,t)=>{const g0=g.createLinearGradient(pts[0][0],pts[0][1],pts[2%pts.length][0],pts[2%pts.length][1]);t=Math.max(0,Math.min(5,t));g0.addColorStop(0,C.f[t]);g0.addColorStop(.55,C.f[t]);g0.addColorStop(.56,C.f[Math.min(5,t+(dark?0:1))]);g0.addColorStop(1,C.f[Math.min(5,t+1)]);poly(pts,g0);};
      face([p0,q0,m],tone()+lift*(dark?0:1)-(s>0&&!dark?1:0)); face([q0,q1,m],tone()); face([q1,p1,m],tone()+lift); face([p1,p0,m],tone()-(s>0?1:0));
      for(const [u,v,w] of [[p0,m,1.1],[q0,m,1.5],[q1,m,1.1],[p1,m,1.4]]) if(rnd()<.8) line([u,v],C.ink,w);
      // 光る割れ目: 折れ線。付け根に多く
      const pr=mix(dark?.95:.9,dark?.42:.6,cl(y/600)); if(rnd()<mix(.95,.5,cl(a0/560))){ const z=[p0,[mix(p0[0],m[0],.5)+s*1.5,mix(p0[1],m[1],.5)-3],m,[mix(m[0],q1[0],.45),mix(m[1],q1[1],.45)+5],[mix(m[0],q1[0],.96),mix(m[1],q1[1],.96)]]; crack(z,mix(6.4,4,cl(a0/600)),dark?C.band:C.lit); crack(z.map(([x,y])=>[x-1,y+.8]),2.2,dark?C.lit:C.wh); crack(z,3.6,'rgba(255,255,255,.34)',G); }
      // 面の角の、小さな照り
      if(rnd()<.62){ const w=6+rnd()*9; poly([m,[mix(m[0],q0[0],.55),mix(m[1],q0[1],.55)],[m[0]+s*w*.35,m[1]-w*1.15]],dark?C.f[4]:C.wh); }
    } }
  // 中の筋: 藤色 / 白の帯2本と、縦に長い結晶のひし形
  { const L=[],R=[]; for(let y=0;y<=742;y+=6){L.push([-core(y),y]);R.push([core(y),y]);} const gr=g.createLinearGradient(-27,0,27,0); (dark?[[0,'#191427'],[.49,'#251d3f'],[.5,'#0d0a16'],[1,'#1a142c']]:[[0,'#8ff2f8'],[.49,'#37c6dc'],[.5,'#0d7f9b'],[1,'#1ba4c2']]).forEach(q=>gr.addColorStop(...q)); poly([...L,...R.reverse()],gr);
    for(const s of [-1,1]){ const e=[]; for(let y=0;y<=742;y+=6) e.push([s*core(y),y]); line(e,C.ink,dark?8:7.4); line(e,s<0?C.band:C.band2,5); line(e.map(([x,y])=>[x-1.2,y]),s<0?C.wh:C.lit,1.6); line(e,'rgba(255,255,255,.6)',2.2,G); }
    let y=64; const D=[]; while(y<716){const h=mix(62,96,cl(y/500))*(y>560?0.95:1);D.push([y,Math.min(h,728-y)]);y+=h+3;}
    D.forEach(([y0,h],i)=>{ const w=core(y0+h/2)*0.62, x0=0, mid=y0+h*.42; const T=[x0,y0+h],B=[x0,y0],l=[-w,mid],r=[w,mid],o=[0,mid+h*.06];
      poly([T,l,B,r],null,C.ink,3); poly([T,l,o],dark?'#8d84cf':'#ffffff'); poly([l,B,o],dark?'#4b4185':'#7deef6'); poly([T,r,o],dark?'#33295c':'#2bb4cc'); poly([r,B,o],dark?'#1c1632':'#0b7690');
      line([T,o,B],dark?C.lit:C.wh,1.2); poly([[0,mid+h*.34],[-w*.34,mid+h*.04],[0,mid-h*.2],[w*.16,mid+h*.04]],C.wh); poly([T,l,B,r],'#fff',null,0,G);
      for(const s of [-1,1]) line([[s*w,mid],[s*core(mid),mid+(s<0?7:-5)]],C.ink,1.3); });
  }
  // 刃を横切る、くっきりした照り
  g.globalCompositeOperation='lighter'; for(const [y,h,a] of [[150,34,1],[196,9,.8],[352,46,1],[410,10,.8],[560,22,.8],[655,26,1]]) poly([[-80,y-46],[80,y+46],[80,y+46+h],[-80,y-46+h]],dark?`rgba(120,106,214,${.13*a})`:`rgba(255,255,255,${.3*a})`); g.globalCompositeOperation='source-over';
  g.restore(); G.restore(); g.restore();
  // いつもの絵の、つばと柄(見えている側の半分と、その鏡写し)。髪とコートのかかる所は使わない
  const im=up, k=4, ax=dark?150.4:147.2, sy=dark?299:303.5, side=dark?1:-1;
  const put=(flip)=>{ g.save(); g.scale(1,-1); if(flip) g.scale(-1,1); g.drawImage(im,-ax,-sy,im.width/k,im.height/k); g.restore(); };
  const half=(m)=>{ const q=(x)=>m*side*x; g.save(); g.beginPath(); const p=dark?[[-.3,49],[12,49],[30,50],[44,60],[46,86.5],[90,86.5],[130,60],[130,-40],[-.3,-40]]:[[-.3,58],[25,60],[32,60],[44,62],[46,86.5],[90,86.5],[130,60],[130,-40],[-.3,-40]]; p.forEach(([x,y],i)=>i?g.lineTo(q(x),y):g.moveTo(q(x),y)); g.closePath(); g.clip(); put(m<0); g.restore(); };
  half(-1); half(1); g.save(); g.beginPath(); g.rect(-34,-250,68,250+(dark?-22:-25)); g.rect(-45,-250,90,190); g.clip(); put(false); g.restore();
  // 継ぎ目の上に、つばから生えた結晶を重ねる(絵の割れ方と同じ、とがった面)
  const shard=(x,y,w,h,an,t)=>{ g.save(); g.translate(x,y); g.rotate(an); const T=[0,h],B=[0,-h*.32],l=[-w,h*.12],r=[w,h*.02],o=[w*.12,h*.2]; poly([T,l,B,r],C.ink,C.ink,3.4); poly([T,l,o],dark?['#7a70bd','#5a5098','#40376f'][t]:['#ffffff','#a6f6fa','#5de6f0'][t]); poly([l,B,o],dark?'#2a2148':'#25afc8'); poly([T,r,o],dark?'#1d1731':'#128aa6'); poly([r,B,o],dark?'#110d1c':'#0b6882'); line([T,o],dark?C.lit:C.wh,1.4); line([l,o],dark?C.band:C.wh,1.1); g.restore(); G.save(); G.translate(x,y); G.rotate(an); line([[0,h],[w*.12,h*.2],[0,-h*.32]],'rgba(255,255,255,.5)',1.8,G); G.restore(); };
  for(const [x,y,w,h,an,t] of [[-41,70,8,40,.16,2],[44,72,7,30,-.2,1],[-30,60,10,30,.42,1],[33,60,9,36,-.36,2],[-20,56,11,66,.1,1],[22,57,10,50,-.16,2],[-7,52,8,44,.05,2],[2,50,12,104,-.015,0],[13,50,7,34,-.2,1],[-13,48,6,26,.3,0]]) shard(x,y,w,h,an,t);
  return [c.toDataURL(),glow.toDataURL()]; };
};
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.setContent('<body></body>');await p.evaluate(page);
 for(const n of ['l','r']){const u='data:image/png;base64,'+fs.readFileSync(`${O}/up-${n}.png`).toString('base64');const r=await p.evaluate(async([n,u])=>{const i=new Image();i.src=u;await i.decode();return make(n,i);},[n,u]);r.forEach((d,j)=>fs.writeFileSync(`${O}/blade-${n}${j?'-glow':''}.png`,Buffer.from(d.split(',')[1],'base64')));}
 await b.close();})();

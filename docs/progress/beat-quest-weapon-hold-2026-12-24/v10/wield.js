// 本体へ入れる形の試作: 人の形の子(RIG)。用意の時に1回だけ部品に切って面へ置き、毎コマは四角を並べるだけ。
//   make(子, 武器の種類, 立ち絵, 武器の絵) → { list 面へ置く絵, draw(c, 背, u) }。u = 見本と同じ時刻(1.06 で当たる)
const wieldTrim=(im,lw,lh)=>{const w=im.width,h=im.height,d=im.getContext('2d').getImageData(0,0,w,h).data;let a=w,b=h,r=0,q=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>6){if(x<a)a=x;if(x>r)r=x;if(y<b)b=y;if(y>q)q=y}const c=document.createElement('canvas');c.width=r-a+1;c.height=q-b+1;c.getContext('2d',{willReadFrequently:true}).drawImage(im,-a,-b);const k=lw/w;return{im:c,x:a*k,y:b*k,w:c.width*k,h:c.height*k}};
const wieldMake=(n,f,id,max=420)=>{const m=MON[n],[, ,w,h]=m.box;ZZ=max/Math.max(w,h);MEM.now=MEM.n=0;const t0=performance.now(),b=prep(n),want=f==='bow'&&rigR(n)?['body','el','up','fo','hand','over','rel','rup','rfo']:['body','el','up','fo','hand','over'],Pz={},list=[];
 // 動かさない右腕は、体の絵へ焼きこむ(四角と面を減らす)
 for(const k of want)if(b[k]){let im=b[k];if(k==='body'&&!want.includes('rup')&&b.rup)im=cv(w,h,x=>{for(const q of['body','rel','rup','rfo'])x.drawImage(b[q],0,0)});const t=wieldTrim(im,w,h);list.push([`${id}${k}`,t.im]);Pz[k]={k:`${id}${k}`,x:t.x,y:t.y,w:t.w,h:t.h}}
 const W=IM[`${n}-${f}`],ws=Math.round(max*.62),wi=cv0(ws,ws,x=>{x.imageSmoothingQuality='high';x.drawImage(W,0,0,ws,ws)});list.push([`${id}wp`,wi]);const mem=MEM.now,cn=MEM.n;ZZ=1;const J=joints(n),L=J.L,A=f==='spear'?{...ARM.spear,g:[.34,.69],hd:.57}:ARM[f],LW=LEN[kind(n,f)];
 for(const k of Object.keys(P0))delete P0[k]; // 使い終わった大きい絵を手放す
 const piece=(c,p,tint)=>{if(p)c.img(p.k,p.x,p.y,p.w,p.h)},bone=(c,p,pv,to,a)=>{if(!p)return;c.save();c.translate(to[0],to[1]);c.rotate(rad(a));c.img(p.k,p.x-pv[0],p.y-pv[1],p.w,p.h);c.restore()};
 return{list,ms:performance.now()-t0,mem,cn,draw(c,H,u){const k=H/h,P=(x,y)=>[x-w/2,y-h];c.save();c.scale(-k,k);
  // 絵の向き(左向き)のまま計算する。角度は見本の左右を返した物
  const l1=len(L.P,L.E),l2=len(L.E,L.G),a1=180-ang(L.P,L.E),a2=180-ang(L.E,L.G),go=(r0,K)=>tr(u,[[.34,r0],...K,[1.98,r0]]),up=go(a1,[[.54,a1+8],[.82,-14],[.95,-26],[1.06,22,'i'],[1.14,50,'o'],[1.34,44],[1.55,46]]),fo=go(a2,[[.54,a2-6],[.82,-72],[.95,-88],[1.06,4,'i'],[1.14,32,'o'],[1.34,26],[1.55,28]]),wd=go(-58,[[.54,-42],[.72,-82],[.90,-112],[.97,-118],[1.02,-88,'i'],[1.06,-26,'l'],[1.14,-6,'o'],[1.28,-14],[1.55,-12]]);
  c.translate(-w/2,-h);piece(c,Pz.body);const E=add(L.P,pol(180-up,l1)),G=add(E,pol(180-fo,l2)),d1=a1-up,d2=a2-fo;bone(c,Pz.el,L.E,E,d2);bone(c,Pz.up,L.P,L.P,d1);bone(c,Pz.fo,L.E,E,d2);piece(c,Pz.over);
  const s=LW*h;c.save();c.translate(G[0],G[1]);c.scale(-1,1);c.rotate(rad(wd+A.a));c.img(`${id}wp`,-A.g[0]*s,-A.g[1]*s,s,s);c.restore();bone(c,Pz.hand,L.E,E,d2);c.restore()}}};

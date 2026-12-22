// ===== 叩いた時の光の描き分け(見本・2026-12-22 社長「演奏画面の強化は他にないの？」→ 選択「叩いた時の光」) =====
// 資料: docs/progress/beat/hit-light-2026-12-22/README.md
//
// ・種類(タップ・長押し・フリック・空中・同時押し・モンスターノーツ)は「形と飛び方」で、判定は「量」と「真ん中の星の色」で分ける
// ・印 mh_rhythm_hit_light_proto_v1('a' = 月の波紋 / 'b' = 刃の火花)。既定は切(いまの光のまま)
// ・判定・点・譜面・受け付ける範囲には触れない。WebGL が無い端末と観戦は、いまの光のまま
// ・重さの決めごと:
//     絵は 512×512 の1枚だけ。演奏の前に焼いて GPU へ渡す(色は貼るときに掛けるので、色ごとの絵を持たない)
//     1コマぶんの光を、1回の命令でまとめて描く。輪は帯の形で塗り、輪の内側の何も無い所は塗らない
//     演奏中に絵を焼かない・色の段(グラデーション)を作らない・画面の部品を足さない
const RHYTHM_HIT_LIGHT_KEY='mh_rhythm_hit_light_proto_v1';
const RHYTHM_HIT_LIGHT_CHOICES=Object.freeze([['','いまの光'],['a','A 月の波紋'],['b','B 刃の火花']]);
const rhythmHitLightPreference=()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(RHYTHM_HIT_LIGHT_KEY):'';return v==='a'||v==='b'?v:'';}catch(e){return '';}};
const rhythmHitLightSetPreference=value=>{const next=value==='a'||value==='b'?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_HIT_LIGHT_KEY,next);else localStorage.removeItem(RHYTHM_HIT_LIGHT_KEY);}}catch(e){}return next;};

// 押したレーンの光(部品のほう)。判定線の少し上から手前までの、薄い光だけ
const RHYTHM_HIT_LIGHT_PRESS='linear-gradient(to bottom,rgba(56,189,248,0) 0%,rgba(56,189,248,0) calc(100% - var(--mh-judgment-line-bottom,20%) - 17%),rgba(125,211,252,.1) calc(100% - var(--mh-judgment-line-bottom,20%) - 5%),rgba(186,230,253,.24) calc(100% - var(--mh-judgment-line-bottom,20%)),rgba(56,189,248,.16) calc(100% - var(--mh-judgment-line-bottom,20%) + 4%),rgba(37,99,235,.03) calc(100% - var(--mh-judgment-line-bottom,20%) + 13%))';
// ノーツ → 光の色の種類
const rhythmHitLightTone=note=>rhythmNoteIsNodeBand(note)?'NODE':rhythmNoteIsSlide(note)?'SLIDE':rhythmNoteHasBody(note)?'HOLD':note._mhCharge?'UP':'TAP';

// ── 光の絵(1枚) ──
// 赤 = 白い芯 / 緑 = 主の色を掛ける所 / 青 = 濃い色を掛ける所。3つの濃さを別々に焼き、色は貼るときに決める
const RHYTHM_HIT_LIGHT_ATLAS=(()=>{
  const SIZE=512,clamp=v=>v<0?0:v>1?1:v,step=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);},gauss=(x,s)=>Math.exp(-(x/s)*(x/s));
  // 帯の断面(横 128 画素)。u は 0(内側・左)〜1(外側・右)
  const STRIPS=[
    u=>{const d=Math.abs(u-.5)*2;return [gauss(d,.2),gauss(d,.46)*.8,gauss(d,.62)*.7];},                    // 0 やわらかい線
    u=>{const o=u;return [gauss(o-.8,.055),step(0,.8,o)*step(1,.86,o)*.62,step(0,.55,o)*step(1,.8,o)*.5];}, // 1 波(外のふちが立ち、内へなだらかに消える)
    u=>{const d=Math.abs(u-.5)*2,core=1-step(.4,.52,d),rim=1-step(.84,.98,d);return [core,(rim-core)*.95,0];}, // 2 固いふちの線(白+色)
    u=>{const d=Math.abs(u-.5)*2;return [0,gauss(d,.5)*(1-step(.8,1,d))*.7,gauss(d,.7)*(1-step(.8,1,d))*.7];}, // 3 白い芯の無い、広い光
    u=>{const d=Math.abs(u-.5)*2,rim=1-step(.8,.98,d);return [0,rim*.75,rim*.4];},                          // 4 固いふちの線(色だけ・残像)
    u=>{const d=Math.abs(u-.5)*2,e=1-step(.94,1,d);return [(gauss(d-.86,.07)*.75+gauss(d,.16)*.42)*e,(.34+.5*gauss(d-.86,.16)+.3*gauss(d,.3))*e,.42*e];}, // 5 押さえている帯(両ふちとまん中が明るい)
  ];
  // 絵(x,y は -1〜1)。[名前, 左, 上, 幅, 高さ, 塗り方]
  const len=Math.hypot,SPRITES=[
    ['dot',2,66,64,64,(x,y)=>{const d=len(x,y),e=1-step(.8,1,d);return [gauss(d,.24)*e,gauss(d,.42)*.85*e,gauss(d,.62)*.55*e];}],
    ['glow',70,66,64,64,(x,y)=>{const d=clamp(1-len(x,y));return [0,d*d*.6,d*Math.sqrt(d)*.42];}],
    ['lens',138,66,128,48,(x,y)=>{const e=1-x*x,k=e>0?Math.pow(e,1.6):0;return [gauss(y,.16*Math.sqrt(k)+.012)*k,gauss(y,.42*Math.sqrt(k)+.02)*k*.75,gauss(y,.6)*k*.55*(1-step(.8,1,Math.abs(y)))];}],
    // やわらかい4方向の星
    ['star',2,134,128,128,(x,y)=>{const ax=Math.abs(x),ay=Math.abs(y),h=clamp(1-ax),v=clamp(1-ay),d=len(x,y),e=1-step(.86,1,d);
      const r=Math.max(gauss(ay,.03*h+.006)*Math.pow(h,1.1),gauss(ax,.034*v+.006)*Math.pow(v,1.1),gauss(d,.1)),g=Math.max(gauss(ay,.075*h+.01)*Math.pow(h,1.5),gauss(ax,.08*v+.01)*Math.pow(v,1.5),gauss(d,.2));
      return [r*e,g*.85*e,gauss(d,.36)*.6*e];}],
    // 固いふちの4方向の星(白い面と色のふち)
    ['hard',134,134,128,128,(x,y)=>{const a=Math.pow(Math.pow(Math.abs(x)+1e-6,.46)+Math.pow(Math.abs(y)+1e-6,.46),1/.46),core=1-step(.56,.64,a),rim=1-step(.9,.99,a);return [core,(rim-core),0];}],
    // 固いふちの針(上が先)
    ['needle',266,134,32,128,(x,y)=>{const t=(y+1)/2,w=.92*(t<.3?Math.pow(t/.3,.8):Math.pow((1-t)/.7,.75)),d=Math.abs(x)/(w+1e-4),core=1-step(.42,.62,d),rim=1-step(.8,1,d);return w<.03?[0,0,0]:[core,rim-core,0];}],
    // やわらかい火花(上が先)
    ['spark',302,134,32,128,(x,y)=>{const t=(y+1)/2,k=t<.16?t/.16:Math.pow((1-t)/.84,1.5),w=.12+.5*k;return [gauss(x,w*.36+.02)*k,gauss(x,w*.75+.03)*k*.85,gauss(x,w*1.1)*k*.45*(1-step(.8,1,Math.abs(x)))];}],
    // しずく(上が頭)
    ['drop',338,134,48,96,(x,y)=>{const t=(y+1)/2,r=t<.36?Math.sqrt(Math.max(0,1-Math.pow((t-.36)/.34,2))):Math.pow(clamp((1-t)/.64),1.3),d=Math.abs(x)/(.82*r+1e-3),body=r<.03?0:1-step(.62,1,d),hi=gauss(len(x+.24,(t-.28)*2.4),.3);
      return [clamp(hi*1.1+body*.22),body*.8,body*.45];}],
    // 固い破片(ひし形)
    ['shard',390,134,48,96,(x,y)=>{const a=Math.abs(x)/.72+Math.abs(y),core=(1-step(.5,.6,a))*(x<.02?1:.35),rim=1-step(.86,.98,a);return [core,rim-core,rim*.2];}],
    // 落とした時の板のかけら(左・右)。割れ目はぎざぎざ
    ['halfL',2,266,96,48,(x,y)=>{const cut=.62+.2*Math.sin(y*7+1)+.12*Math.sin(y*17),b=(1-step(.92,1,-x))*(1-step(cut-.05,cut+.03,x))*(1-step(.86,.98,Math.abs(y)));return [b*(y<-.5?.3:.03),b*.9,b*.25];}],
    ['halfR',102,266,96,48,(x,y)=>{const cut=-.62+.2*Math.sin(y*7+1)+.12*Math.sin(y*17),b=(1-step(.92,1,x))*step(cut-.03,cut+.05,x)*(1-step(.86,.98,Math.abs(y)));return [b*(y<-.5?.3:.03),b*.9,b*.25];}],
  ];
  const cells=Object.freeze(Object.fromEntries(SPRITES.map(([name,x,y,w,h])=>[name,Object.freeze({u0:(x+.5)/SIZE,v0:(y+.5)/SIZE,u1:(x+w-.5)/SIZE,v1:(y+h-.5)/SIZE})])));
  // 帯は1本32画素の高さ。細く貼る時は縮めた絵(ミップマップ)を使うので、低いと隣の帯が混ざる
  const TOP=320,strips=Object.freeze(STRIPS.map((_,i)=>Object.freeze({u0:2.5/SIZE,u1:129.5/SIZE,v:(TOP+i*32+16)/SIZE})));
  let canvas=null;
  return {
    cells,strips,
    // 1回だけ焼く。焼いた板は使い回す(1MB)
    get canvas(){
      if(canvas||typeof document==='undefined')return canvas;
      const c=document.createElement('canvas');c.width=c.height=SIZE;const g=c.getContext('2d');if(!g)return null;
      const im=g.createImageData(SIZE,SIZE),d=im.data;for(let i=3;i<d.length;i+=4)d[i]=255;
      const put=(x,y,v)=>{const o=(y*SIZE+x)*4;d[o]=clamp(v[0])*255;d[o+1]=clamp(v[1])*255;d[o+2]=clamp(v[2])*255;};
      STRIPS.forEach((f,i)=>{for(let x=0;x<128;x++){const u=x/127,v=x===0||x===127?[0,0,0]:f(u);for(let y=0;y<32;y++)put(x+2,TOP+i*32+y,v);}});
      for(const [,x0,y0,w,h,f] of SPRITES)for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++)put(x0+x,y0+y,f((x+.5)/w*2-1,(y+.5)/h*2-1));
      g.putImageData(im,0,0);canvas=c;return canvas;
    },
  };
})();

// ── 1コマぶんの光を1回で描く部品 ──
// 頂点は 位置2・絵の位置2・濃さ1・主の色4バイト(うしろの1つは「下を隠す濃さ」)・濃い色4バイト = 28バイト
// 全部を1本の三角の帯につなぐ。輪や弧は、隣の点を分け合うので1区切り2点で済む(四角ずつ描く形の半分。同じ量で2倍細かく分けられる)。形と形の間は、点を1つずつ重ねて切る
const rhythmCreateHitLightGl=(gl,host)=>{
  const VS='attribute vec2 aPos;attribute vec2 aUv;attribute float aGain;attribute vec4 aTint;attribute vec4 aDeep;uniform vec2 uView;varying vec2 vUv;varying vec3 vTint;varying vec3 vDeep;varying vec2 vGain;'+
    'void main(){vUv=aUv;vTint=aTint.rgb;vDeep=aDeep.rgb;vGain=vec2(aGain,aTint.a);vec2 c=aPos/uView*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);}';
  // 重ね方は「明るいほうが残る」形(色 + 下×(1-明るさ))。光がいくつ重なっても白く飛びきらない
  const FS='precision mediump float;varying vec2 vUv;varying vec3 vTint;varying vec3 vDeep;varying vec2 vGain;uniform sampler2D uTex;'+
    'void main(){vec3 t=texture2D(uTex,vUv).rgb;vec3 c=min((vec3(t.r)+vTint*t.g+vDeep*t.b)*vGain.x,vec3(1.0));float a=max(max(c.r,max(c.g,c.b)),min(t.r+t.g+t.b,1.0)*vGain.y*min(vGain.x,1.0));gl_FragColor=vec4(c,a);}';
  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'hit light shader');return s;};
  const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FS));
  ['aPos','aUv','aGain','aTint','aDeep'].forEach((name,i)=>gl.bindAttribLocation(prog,i,name));gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog)||'hit light link');
  const uView=gl.getUniformLocation(prog,'uView'),uTex=gl.getUniformLocation(prog,'uTex');
  // 入れ物は 9000 点。同時に10個叩いて長押しが4本ある所でも約6500点(rhythm-hit-light-check.js が見張る)
  const MAX=9000,WORDS=7,bytes=new ArrayBuffer(MAX*WORDS*4),F=new Float32Array(bytes),U=new Uint32Array(bytes),B=new Uint8Array(bytes),vb=gl.createBuffer();
  let n=0,viewW=0,viewH=0,dpr=1,tint=0,deep=0,points=0,area=0,dropped=0,mipped=null;
  // 1周の角度は、分け方ごとに1回だけ計算して使い回す
  const units=[],unit=segs=>{let u=units[segs];if(!u){u=units[segs]=new Float32Array((segs+1)*2);for(let i=0;i<=segs;i++){u[i*2]=Math.cos(i/segs*Math.PI*2);u[i*2+1]=Math.sin(i/segs*Math.PI*2);}}return u;};
  const put=(x,y,u,v,g)=>{const o=n++*WORDS;F[o]=x*dpr;F[o+1]=y*dpr;F[o+2]=u;F[o+3]=v;F[o+4]=g;U[o+5]=tint;U[o+6]=deep;};
  // 新しい形の始まり。前の形の最後の点と、この形の最初の点を重ねて、間に何も描かれないようにする。need … この形の点の数(入りきらなければ描かない)
  const open=(need,x,y,u,v,g)=>{if(n+need+2>MAX){dropped++;return false;}if(n){const o=n++*WORDS;for(let i=o;i<o+WORDS;i++)U[i]=U[i-WORDS];put(x,y,u,v,g);}put(x,y,u,v,g);return true;};
  // 輪の分け方: 角が 0.3 画素より出ない細かさ(細かすぎると、三角の数で重くなる)
  const around=r=>Math.max(14,Math.min(64,Math.ceil(Math.PI*Math.sqrt(r*1.8))));
  const api={
    atlas:null,
    set scale(v){dpr=v;},
    // 色(rhythmHitLightInk が作った [主, 濃い])
    ink(c){tint=c[0];deep=c[1];},
    // 四角4点。a・b が片方の辺、c・d が向かいの辺
    quad(ax,ay,bx,by,cx,cy,dx,dy,u0,u1,v0,v1,g0,g1){
      if(!(g0>.004||g1>.004)||!open(4,ax,ay,u0,v0,g0))return;
      put(bx,by,u1,v0,g0);put(cx,cy,u0,v1,g1);put(dx,dy,u1,v1,g1);
    },
    // 絵を1枚。(x,y) が中心・w×h・rot(ラジアン)・濃さ g
    sprite(cell,x,y,w,h,rot,g){
      if(!(g>.004)||!(w>0)||!(h>0))return;const c=rot?Math.cos(rot):1,s=rot?Math.sin(rot):0,ax=c*w/2,ay=s*w/2,bx=-s*h/2,by=c*h/2;
      api.quad(x-ax-bx,y-ay-by,x+ax-bx,y+ay-by,x-ax+bx,y-ay+by,x+ax+bx,y+ay+by,cell.u0,cell.u1,cell.v0,cell.v1,g,g);
    },
    // まっすぐな帯。(x0,y0) の半分の太さ h0・濃さ g0 から (x1,y1) の h1・g1 まで
    beam(strip,x0,y0,h0,x1,y1,h1,g0,g1){
      const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy);if(!(l>.01))return;const nx=-dy/l,ny=dx/l;
      api.quad(x0-nx*h0,y0-ny*h0,x0+nx*h0,y0+ny*h0,x1-nx*h1,y1-ny*h1,x1+nx*h1,y1+ny*h1,strip.u0,strip.u1,strip.v,strip.v,g0,g1);
    },
    // 1周の輪(床に寝た形)。hx・hy … 横と縦の半分の太さ。back … 奥(上)の濃さの割合。分け方は大きさに合わせる
    ring(strip,cx,cy,rx,ry,hx,hy,g,back=1){
      if(!(g>.004)||!(rx>0))return;const segs=around(rx),u=unit(segs),u0=strip.u0,u1=strip.u1,v=strip.v,m=(1-back)/2,g0=g*(back+m),ax=rx-hx,ay=ry-hy,bx=rx+hx,by=ry+hy;
      if(!open(segs*2+2,cx+ax,cy,u0,v,g0))return;put(cx+bx,cy,u1,v,g0);
      for(let i=1;i<=segs;i++){const c=u[i*2],s=u[i*2+1],w=g*(back+m*(s+1));put(cx+c*ax,cy+s*ay,u0,v,w);put(cx+c*bx,cy+s*by,u1,v,w);}
    },
    // 1周を6色でつないだ輪
    wheel(strip,cx,cy,rx,ry,hx,hy,g,back,inks){
      if(!(g>.004)||!(rx>0))return;const u=unit(30),m=(1-back)/2;
      for(let c=0;c<6;c++){api.ink(inks[c]);for(let j=0;j<=5;j++){const i=c*5+j,x=u[i*2],y=u[i*2+1],w=g*(back+m*(y+1)),ax=cx+x*(rx-hx),ay=cy+y*(ry-hy);if(j)put(ax,ay,strip.u0,strip.v,w);else if(!open(12,ax,ay,strip.u0,strip.v,w))return;put(cx+x*(rx+hx),cy+y*(ry+hy),strip.u1,strip.v,w);}}
    },
    // 塗りつぶした丸。まん中は帯の中央の色、ふちだけ帯の端の消え方になる
    disc(strip,cx,cy,rx,ry,g){
      if(!(g>.004)||!(rx>0))return;const segs=around(rx),u=unit(segs),um=(strip.u0+strip.u1)/2;
      if(!open(segs*2+2,cx,cy,um,strip.v,g))return;put(cx+rx,cy,strip.u1,strip.v,g);
      for(let i=1;i<=segs;i++){put(cx,cy,um,strip.v,g);put(cx+u[i*2]*rx,cy+u[i*2+1]*ry,strip.u1,strip.v,g);}
    },
    // 弧(輪の一部)。hx・hy … 横と縦の半分の太さ。taper>0 … 両端が細くなる(斬り跡)。back … 奥(上)の濃さの割合。rot … 弧ごと回す
    arc(strip,cx,cy,rx,ry,hx,hy,a0,a1,segs,g,{taper=0,back=1,rot=0,g1=g}={}){
      if(!(g>.004||g1>.004)||!(rx>0))return;const cr=Math.cos(rot),sr=Math.sin(rot);
      for(let i=0;i<=segs;i++){
        const q=i/segs,a=a0+(a1-a0)*q,c=Math.cos(a),s=Math.sin(a),k=taper?Math.pow(Math.sin(Math.PI*Math.min(.999,Math.max(.001,q))),taper):1;
        const ix=c*(rx-hx*k),iy=s*(ry-hy*k),ox=c*(rx+hx*k),oy=s*(ry+hy*k),gg=(g+(g1-g)*q)*(back+(1-back)*(s+1)/2);
        const ax=cx+ix*cr-iy*sr,ay=cy+ix*sr+iy*cr,bx=cx+ox*cr-oy*sr,by=cy+ox*sr+oy*cr;
        if(i)put(ax,ay,strip.u0,strip.v,gg);else if(!open(segs*2+2,ax,ay,strip.u0,strip.v,gg))return;put(bx,by,strip.u1,strip.v,gg);
      }
    },
    // 曲がった斬り跡。(x0,y0) → (x1,y1) を (cx,cy) へ引っぱった曲線の、from〜to の区間。まん中が太く、両端が細い
    curve(strip,x0,y0,cx,cy,x1,y1,hw,from,to,segs,g,taper=.85){
      if(!(g>.004)||!(to>from))return;
      for(let i=0;i<=segs;i++){
        const q=i/segs,s=from+(to-from)*q,r=1-s,x=r*r*x0+2*r*s*cx+s*s*x1,y=r*r*y0+2*r*s*cy+s*s*y1,dx=2*r*(cx-x0)+2*s*(x1-cx),dy=2*r*(cy-y0)+2*s*(y1-cy),l=Math.hypot(dx,dy)||1,h=hw*Math.pow(Math.sin(Math.PI*Math.min(.998,Math.max(.002,q))),taper),nx=-dy/l*h,ny=dx/l*h;
        if(i)put(x-nx,y-ny,strip.u0,strip.v,g);else if(!open(segs*2+2,x-nx,y-ny,strip.u0,strip.v,g))return;put(x+nx,y+ny,strip.u1,strip.v,g);
      }
    },
    // 横向きの幅を持つ帯(押さえているノーツの帯)。pts は [中心x, y, 幅] を並べた配列、count は点の数
    ribbon(strip,pts,count,wide,g0,g1){
      if(count<2)return;
      for(let i=0;i<count;i++){const o=i*3,h=pts[o+2]*wide/2,g=g0+(g1-g0)*i/(count-1);if(i)put(pts[o]-h,pts[o+1],strip.u0,strip.v,g);else if(!open(count*2,pts[o]-h,pts[o+1],strip.u0,strip.v,g))return;put(pts[o]+h,pts[o+1],strip.u1,strip.v,g);}
    },
    get count(){return n;},
    // 検査・計測用: 直前までに渡した点の数・塗った広さ(CSS の画素)・入りきらずに描かなかった形の数
    stats(reset){const r={points,area,dropped};if(reset){points=0;area=0;dropped=0;}return r;},
    flush(){
      if(!n)return;if(host.lost()){n=0;return;}
      const entry=host.texture(api.atlas||(api.atlas=RHYTHM_HIT_LIGHT_ATLAS.canvas));if(!entry){n=0;return;}
      points+=n;if(typeof window!=='undefined'&&window.__mhHitLightArea){for(let i=2;i<n;i++){const a=(i-2)*7,b=a+7,c=a+14;area+=Math.abs((F[b]-F[a])*(F[c+1]-F[a+1])-(F[c]-F[a])*(F[b+1]-F[a+1]))/2/dpr/dpr;}}
      host.flush();gl.useProgram(prog);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,B.subarray(0,n*WORDS*4),gl.STREAM_DRAW);
      for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(0,2,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,28,8);gl.vertexAttribPointer(2,1,gl.FLOAT,false,28,16);
      gl.vertexAttribPointer(3,4,gl.UNSIGNED_BYTE,true,28,20);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,24);
      host.stencil(false);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindTexture(gl.TEXTURE_2D,entry.tex);
      // 小さく貼る時にふちがギザギザにならないよう、縮めた絵を1回だけ作る(演奏の前の試し描きで済む)
      if(mipped!==entry.tex){mipped=entry.tex;gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST);}
      const v=host.view();if(v[0]!==viewW||v[1]!==viewH){viewW=v[0];viewH=v[1];gl.uniform2f(uView,viewW,viewH);gl.uniform1i(uTex,0);}
      gl.drawArrays(gl.TRIANGLE_STRIP,0,n);n=0;host.claim(host.restore);
    },
    // 演奏の前に、絵を GPU へ渡し、このシェーダーと重ね方で1回だけ試し描きする(初めて使った瞬間に止まるのを、演奏の外で済ませる。画面の外なので見えない)
    warm(){if(!host.texture(api.atlas||(api.atlas=RHYTHM_HIT_LIGHT_ATLAS.canvas)))return;n=0;api.quad(-9,-9,-8,-9,-9,-8,-8,-8,0,.01,0,.01,1,1);api.flush();points=area=0;},
    dispose(){try{gl.deleteBuffer(vb);gl.deleteProgram(prog);}catch(e){}},
  };
  return api;
};

// ── 色 ── [主の色, 濃い色]。種類の色はノーツの色(RHYTHM_NOTE_COLORS)にそろえる
const rhythmHitLightInk=(a,b,solid=0)=>{const n=t=>{const v=parseInt(String(t).slice(1),16);return [v>>16&255,v>>8&255,v&255];},p=(c,s)=>((s<<24)|(c[2]<<16)|(c[1]<<8)|c[0])>>>0;return Object.freeze([p(n(a),Math.round(solid*255)),p(n(b),0)]);};
const RHYTHM_HIT_LIGHT_INKS=Object.freeze({
  TAP:rhythmHitLightInk('#62d3ff','#1a62ff'),HOLD:rhythmHitLightInk('#58f5b6','#0a9c7c'),SLIDE:rhythmHitLightInk('#bfa2ff','#6432f2'),NODE:rhythmHitLightInk('#93a4ff','#2a44f5'),
  UP:rhythmHitLightInk('#ff92cb','#e0248a'),LEFT:rhythmHitLightInk('#ffb469','#f0560a'),RIGHT:rhythmHitLightInk('#cdf75e','#5a9a0c'),AIR:rhythmHitLightInk('#ff8f9e','#c4173a'),
  MONSTER:rhythmHitLightInk('#ffd65a','#ff8000'),GRAY:rhythmHitLightInk('#8d96b4','#3d4464',.95),DULL:rhythmHitLightInk('#8ea0c4','#3b4a75'),
  // 真ん中の星は、判定の字と同じ色
  JUST:rhythmHitLightInk('#fff0b0','#ff9ed8'),MARVELOUS:rhythmHitLightInk('#ffd45c','#ff9410'),EXCELLENT:rhythmHitLightInk('#f59bf4','#b13bd6'),GREAT:rhythmHitLightInk('#ff9a82','#e23b3b'),GOOD:rhythmHitLightInk('#c6ee52','#6f9e10'),BAD:rhythmHitLightInk('#8fbcff','#3f6fd0'),
});
const RHYTHM_HIT_LIGHT_RAINBOW=Object.freeze(['#ff8fa6','#ffd86e','#a9f58c','#74e4ff','#c4a2ff','#ffa2e4'].map((c,i,l)=>rhythmHitLightInk(c,l[(i+1)%6])));
// 判定 → 光の量(4 = ぴったり … 0 = GOOD・-1 = BAD・-2 = MISS)
const rhythmHitLightLevel=(judgment,precise)=>judgment==='MARVELOUS'?(precise?4:3):judgment==='EXCELLENT'?2:judgment==='GREAT'?1:judgment==='GOOD'?0:judgment==='BAD'?-1:judgment==='MISS'?-2:3;

// ===== 描き手 =====
// push … 叩いた1回 / hold … 押さえている1本(毎コマ) / draw … たまっている光をこのコマの形で描く
const rhythmCreateHitLight=(id,pen)=>{
  let roll=20261222; // 散り方の種。Math.random は使わない(運の抽選と並びを混ぜない・測り直しても同じ絵になる)
  const C=RHYTHM_HIT_LIGHT_ATLAS.cells,S=RHYTHM_HIT_LIGHT_ATLAS.strips,INK=RHYTHM_HIT_LIGHT_INKS,RB=RHYTHM_HIT_LIGHT_RAINBOW,TAU=Math.PI*2;
  const out=u=>1-(1-u)*(1-u)*(1-u),soft=u=>1-(1-u)*(1-u),clamp=v=>v<0?0:v>1?1:v,seg=(t,a,b)=>clamp((t-a)/(b-a));
  // 決まった並びの乱数(光1回ごとの種と番号から。毎コマ Math.random を引かない)
  const rnd=(s,i)=>{let t=(s+Math.imul(i+1,0x6D2B79F5))|0;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
  const POOL=16,hits=Array.from({length:POOL},()=>({on:false})),links=Array.from({length:8},()=>({on:false})),holds=[],HOLDS=8;
  let next=0,nextLink=0,W0=0,H0=0,line=0,air=0,k=1,lane=0,now=0,amount=1,still=false,frame=0;
  const DIR={up:0,left:-1.02,right:1.02};
  const starInk=h=>h.lvl>=4?INK.JUST:h.lvl===3?INK.MARVELOUS:h.lvl===2?INK.EXCELLENT:h.lvl===1?INK.GREAT:h.lvl===0?INK.GOOD:INK.BAD;
  const xOf=h=>h.center*W0,yOf=h=>line-air*h.sky;
  // 判定ごとの粒の数
  const count=(h,list)=>Math.max(0,Math.round(list[Math.max(0,Math.min(4,h.lvl))]*amount*(h.crowd>1?.6:1)));

  // ── 落とした時(2案で同じ考え: 板が割れて、色が抜けて落ちる) ──
  const drawMiss=(h,t)=>{
    const u=t/460;if(u>=1)return false;const x=xOf(h),y=yOf(h),w=Math.min(h.w*1.1,160*k),f=u*u,g=Math.min(1,(1-u)*1.7);
    pen.ink(INK.GRAY);
    if(id==='b'){pen.sprite(C.halfL,x-w*.27-9*k*soft(u),y+5*k+f*64*k,w*.66,19*k,-.7*soft(u),g);pen.sprite(C.halfR,x+w*.27+9*k*soft(u),y+5*k+f*74*k,w*.66,19*k,.8*soft(u),g);}
    else for(let i=0;i<6;i++){const q=(i+.5)/6-.5,s=(9+6*h.rv[i])*k*(1-.35*u);pen.sprite(C.halfL,x+q*w*(1+.24*u),y+4*k+f*(48+40*h.rv[i+9])*k,s*1.7,s,(h.rv[i+20]-.5)*3.4*u,g);}
    return true;
  };

  // ===== 案A 月の波紋: 丸い波と、しぶき =====
  const A={
    life:h=>h.lvl<=-2?420:h.big?1000:h.fin?560:h.flick?520:h.sky?640:430,
    // 波1つ。r0 → r1(幅に対する割合)
    wave(x,y,w,r0,r1,u,hw,g,ink,asp=.27,half=0){
      if(!(u>0&&u<1))return;const rx=w*(r0+(r1-r0)*out(u)),ry=rx*asp,p=Math.pow(1-u,1.25)*g,th=hw*k*(1-.62*u)+.8;if(p<.09)return;// もう見えない薄さの波は描かない(輪は三角の数が多く、重さの元になる)
      pen.ink(ink);if(half)pen.arc(S[1],x,y,rx,ry,th,Math.max(1.5*k,th*asp*1.35),0,Math.PI,20,p);else pen.ring(S[1],x,y,rx,ry,th,Math.max(1.5*k,th*asp*1.35),p,.42);
    },
    crown(h,x,y,w,n,up,t,life,ink,seed=0,spread=.62){
      pen.ink(ink);
      for(let i=0;i<n;i++){
        const r=h.rv[i+seed],r2=h.rv[i+seed+40],r3=h.rv[i+seed+80],L=life*(.6+.4*r2),u=(t-r*46)/L;if(!(u>0&&u<1))continue;
        // 輪の上の、ばらばらの角度から飛び出す。まん中寄りほど高い
        const a=(i+.15+.7*r)/n*TAU,c=Math.cos(a),q=c*(.55+.45*r3),H=up*(.34+.66*r2)*(1-.42*Math.abs(q))*k,fly=q*w*spread*soft(u),px=x+c*w*.36+fly,py=y+Math.sin(a)*w*.09-4*H*u*(1-u);
        const vx=q*w*spread*2*(1-u),vy=-4*H*(1-2*u),s=(3.4+5.6*r3*r3+1.6*r)*k*(1-.3*u);
        pen.sprite(C.drop,px,py,s,s*(1.3+Math.min(1.7,Math.abs(vy)/(95*k))),Math.atan2(vy,vx)+Math.PI/2,Math.min(1,u*9)*Math.pow(1-u,.55));
      }
    },
    // 水の柱: 線から短く吹き上がって、すぐ細くなる
    spout(x,y,w,up,t,ms,g,ink){const u=t/ms;if(!(u>0&&u<1))return;const e=out(clamp(u/.4)),z=1-u,H=up*k*e;pen.ink(ink);pen.beam(S[3],x,y+3*k,w*.52*(.6+.4*z),x,y-H,w*.2*z+2*k,g*z,0);pen.beam(S[0],x,y+2*k,w*.17*z+1.5*k,x,y-H*.86,.8*k,g*z,0);},
    star(h,x,y,t,size,ms){const u=t/ms;if(u>=1)return;const e=u<.18?u/.18:1,s=size*k*(.55+.55*soft(e))*(1-.25*u),g=Math.pow(1-u,.7),a=s*.72,b=s*.55,c=s*.062;pen.ink(starInk(h));for(const d of [-1,1]){pen.beam(S[0],x,y,c,x+d*a,y,.3,g,g*.5);pen.beam(S[0],x,y,c,x,y+d*b,.3,g,g*.5);}pen.sprite(C.dot,x,y,s*.44,s*.4,0,g);},
    tap(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,ink=INK[h.tone]||INK.TAP,l=h.lvl;
      if(t<170){pen.ink(ink);const u=t/170;pen.sprite(C.glow,x,y-6*k,w*1.5,52*k,0,(1-u)*[.3,.55,.85,1,1][Math.max(0,l)]);pen.sprite(C.lens,x,y,w*(1.2+.45*u),[12,18,24,28,30][Math.max(0,l)]*k*(1-.5*u),0,(1-u)*(l>0?1:.7));}
      if(l<=-1){A.wave(x,y,w,.72,.42,t/380,4.4,.95,INK.BAD,.3,1);pen.ink(INK.BAD);for(let i=0;i<2;i++){const u=t/380;if(u<1)pen.sprite(C.drop,x+(i?1:-1)*w*.28,y+30*k*u*u,6*k,9*k,Math.PI,(1-u)*.8);}return;}
      A.wave(x,y,w,.42,[.9,.95,1.12,1.25,1.4][l],t/(l>1?400:320),[4.4,3.6,4.6,5.4,5.8][l],[.95,.85,1,1,1][l],l===0?INK.GOOD:ink,.27,l===0?1:0);
      if(l>=3&&h.crowd<2)A.wave(x,y,w,.3,.92,(t-75)/330,4,.8,ink);
      if(l>=4&&t<400&&h.crowd<2){const u=(t-20)/400;if(u>0&&u<1){const rx=w*(.5+1.12*out(u));pen.wheel(S[0],x,y,rx,rx*.27,2.4*k,1.6*k,(1-u)*.95,.4,RB);}}
      if(l>=1)A.star(h,x,y,t,[0,26,40,52,66][l],210);
      if(l>=2)A.spout(x,y,w,[0,0,46,64,76][l],t,230,.9,ink);
      A.crown(h,x,y,w,count(h,[0,3,5,8,10]),[0,30,44,62,74][l],t,450,ink);
    },
    // 長押しを離した時: 大きい波が2つと、高い王冠
    release(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,ink=INK[h.tone]||INK.HOLD,l=Math.max(0,h.lvl);if(h.lvl<0)return A.tap(h,t);
      if(t<170){pen.ink(ink);const u=t/170;pen.sprite(C.lens,x,y,w*(1.3+.6*u),24*k*(1-.5*u),0,1-u);}
      A.wave(x,y,w,.5,[1.1,1.3,1.6,1.85,2][l],t/520,7,1,ink);if(l>=2&&h.crowd<3)A.wave(x,y,w,.4,1.35,(t-90)/430,5,.85,ink);
      // 両はしの光が、上へ抜けていく
      const u=t/300;if(u<1){pen.ink(ink);for(const s of [-1,1]){const px=x+s*w*.5,a=y-150*k*out(u),b=y-(40+175*out(u))*k;pen.beam(S[0],px,a,3*k,px+s*2*k,b,.8*k,(1-u),0);pen.beam(S[0],px,Math.min(y,a+46*k),1*k,px,a,3*k,0,(1-u));}}
      A.spout(x,y,w,[50,70,96,120,132][l],t,300,1,ink);A.star(h,x,y,t,[30,44,58,72,84][l],260);A.crown(h,x,y,w,count(h,[4,7,10,14,16]),[50,70,92,116,130][l],t,560,ink,0,.85);
    },
    // フリック: 払った向きへ、波の先が3つ続けて飛ぶ
    flick(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,dir=DIR[h.flick]||0,ink=h.flick==='left'?INK.LEFT:h.flick==='right'?INK.RIGHT:INK.UP,l=h.lvl,sx=Math.sin(dir),sy=-Math.cos(dir),q=[.45,.7,.9,1,1.08][Math.max(0,l)];
      if(t<150){pen.ink(ink);const u=t/150;pen.sprite(C.lens,x,y,w*(1.2+.3*u),18*k*(1-.5*u),0,1-u);}
      A.wave(x,y,w,.4,.95,t/320,3.6,.7,ink);
      const n=l>=3?3:l>=1?2:1,far=(dir?138:190)*k*q;
      if(t<260)A.jet(x,y,dir,w,far*.7,t/260,ink);
      for(let i=0;i<n;i++){const u=(t-i*50)/380;if(!(u>0&&u<1))continue;const d=14*k+far*out(u),R=Math.max(34*k,Math.min(w*.7,66*k))*(.6+.6*u),hw=(12-6.5*u)*k;
        pen.ink(ink);pen.arc(S[1],x+sx*(d-R*.6),y+sy*(d-R*.6),R,R*.9,hw,hw,-1.12,1.12,14,Math.pow(1-u,.75)*(1-i*.14),{taper:.6,rot:dir-Math.PI/2});}
      if(l>=1)A.star(h,x,y,t,[0,26,38,48,58][l],200);
      const m=count(h,[2,4,7,10,12]);pen.ink(ink);
      for(let i=0;i<m;i++){const r=h.rv[i],r2=h.rv[i+30],u=(t-r*70)/(300+170*r2);if(!(u>0&&u<1))continue;
        const a=dir+(r-.5)*.85,d=(26+far*(.45+.75*r2)*soft(u)),px=x+(r2-.5)*w*.5+Math.sin(a)*d,py=y-Math.cos(a)*d+22*k*u*u,s=(4.4+4.6*r*r2)*k;pen.sprite(C.drop,px,py,s,s*(2.9-1.5*u),a,Math.min(1,u*8)*Math.pow(1-u,.7));}
    },
    // 払った向きへの短い噴き上がり
    jet(x,y,dir,w,len,u,ink){if(!(u>0&&u<1))return;const e=out(clamp(u/.5)),z=1-u,c=Math.sin(dir),s=-Math.cos(dir);pen.ink(ink);pen.beam(S[3],x,y,w*.36*z+4*k,x+c*len*e,y+s*len*e,w*.12*z,z*.95,0);pen.beam(S[0],x,y,w*.12*z+2*k,x+c*len*e*.9,y+s*len*e*.9,k,z,0);},
    // 空中: 宙に浮く輪と、下へ落ちる光の糸・ゆっくり舞う羽。床にも小さな波
    air(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,l=h.lvl,ink=INK.AIR,drop=air*h.sky;if(l<0)return A.tap(h,t);
      if(t<150){pen.ink(ink);const u=t/150;pen.sprite(C.glow,x,y,w*2.1,56*k,0,(1-u)*.9);pen.sprite(C.lens,x,y,w*(1.4+.5*u),22*k*(1-.5*u),0,1-u);}
      const u=t/520;if(u<1){const rx=w*(.42+(.5+.12*l)*out(u)),g=Math.pow(1-u,1.1);pen.ink(ink);pen.ring(S[0],x,y,rx,rx*.2,4.6*k*(1-.5*u)+.8,2.7*k,g,.55);if(l>=3){pen.ink(l>=4?INK.JUST:ink);pen.ring(S[0],x,y-3*k,rx*.66,rx*.13,2.2*k,1.4*k,g*.8,.55);}}
      const n=Math.max(1,Math.min(4,l+1));pen.ink(ink);
      for(let i=0;i<n;i++){const v=(t-20-i*26)/250;if(!(v>0&&v<1.35))continue;const q=n>1?i/(n-1)-.5:0,px=x+q*w*.86,a=y+drop*soft(clamp(v)),b=y+drop*soft(clamp(v-.35));pen.beam(S[0],px,b,.7*k,px,a,1.9*k,0,.85*(v>1?Math.max(0,1-(v-1)/.35):1));}
      A.wave(x,line,w,.22,.62,(t-230)/330,2.6,.6,ink);
      if(l>=1)A.star(h,x,y,t,[0,24,36,46,58][l],230);
      const m=count(h,[0,3,5,8,10]);
      for(let i=0;i<m;i++){const r=h.rv[i],r2=h.rv[i+30],r3=h.rv[i+60],v=(t-r*50)/(430+200*r2);if(!(v>0&&v<1))continue;
        // 輪の外まで広く散り、いちど浮いてから、ゆっくり落ちる。1つずつまたたく
        const a=(i+r)/m*TAU,px=x+Math.cos(a)*w*(.3+(.55+.4*r3)*soft(v))+Math.sin(v*4+r*6)*4*k,py=y+Math.sin(a)*w*.12-(20+34*r2)*k*Math.sin(Math.min(1,v*1.6)*Math.PI/2)+46*k*v*v,s=(9+13*r3)*k*(.62+.38*Math.sin(t/38+r*9));
        pen.ink(i%3===2?starInk(h):ink);pen.sprite(C.star,px,py,s*1.3,s*1.3,0,Math.min(1,v*8)*Math.pow(1-v,.7));}
    },
    // 押さえている間: 波が内へ吸い込まれ、両はしに光が立つ
    hold(o){
      const {x,y,w,ink,a,charge,since}=o,flick=.92+.08*Math.sin(now/47);
      pen.ink(ink);pen.sprite(C.glow,x,y,w*1.9,54*k,0,a*(.62+.2*charge));pen.sprite(C.lens,x,y,w*1.28,17*k,0,a*flick);
      // 押した瞬間: 外から輪が縮んで、つかむ
      if(since<240){const u=since/240,g=Math.sin(Math.min(1,u*1.15)*Math.PI*.92);for(let i=0;i<2;i++){const v=clamp(u*1.2-i*.2),rx=w*(1.75-1.13*out(v));pen.ring(S[1],x,y,rx,rx*.27,5.5*k,2*k,a*g*(i?.7:1),.45);}}
      if(!still)for(let i=0;i<2;i++){const v=((now/620+i*.5)%1),rx=w*(1.2-.64*soft(v));pen.ring(S[0],x,y,rx,rx*.27,2.6*k,1.5*k,a*Math.sin(Math.PI*v)*.8,.45);}
      const h=(44+48*charge)*k*(.94+.06*Math.sin(now/61));for(const s of [-1,1])pen.beam(S[0],x+s*w*.5,y+2*k,3.6*k,x+s*w*.47,y-h,1.1*k,a*(.85+.15*charge),0);
      if(!still)for(let i=0;i<5;i++){const c=now/760+i/5,v=c-Math.floor(c),q=rnd(Math.floor(c)*7+i,i)-.5,s=(4.4+2.6*q)*k;pen.sprite(C.dot,x+q*w*.8,y-(8+(h+26*k)*v),s*1.5,s*1.9,0,a*Math.sin(Math.PI*Math.min(1,v*1.1))*.9);}
    },
    // 押さえている帯(指の所から奥へ)
    trace(pts,n,ink,a){const p=.86+.14*Math.sin(now/90);pen.ink(ink);pen.ribbon(S[5],pts,n,1.04,a*.95*p,0);},
    // 同時押し: 2つの間を、水面の波が行き来して真ん中で重なる
    link(o,t){
      const u=t/420;if(u>=1)return false;const {x0,y0,x1,y1,ink}=o,N=22,amp=17*k*Math.pow(1-u,1.4),reach=out(clamp(t/110)),L=Math.hypot(x1-x0,y1-y0)||1,nx=-(y1-y0)/L,ny=(x1-x0)/L,turns=Math.max(1,Math.round(L/(92*k)))/2;pen.ink(ink);
      for(const side of [1,-1]){let px=0,py=0,pg=0;for(let i=0;i<=N;i++){const q=i/N,edge=Math.min(q,1-q)*2,on=edge<=reach?1:0,s=side*Math.sin(q*TAU*turns)*amp*(.55+.45*Math.cos(t/40)),x=x0+(x1-x0)*q+nx*s,y=y0+(y1-y0)*q+ny*s,g=on*Math.pow(1-u,1.1)*.95;
        if(i)pen.beam(S[0],px,py,4.4*k,x,y,4.4*k,pg*(side>0?1:.7),g*(side>0?1:.7));px=x;py=y;pg=g;}}
      const v=(t-90)/220;if(v>0&&v<1){pen.ink(INK.JUST);const mx=(x0+x1)/2,my=(y0+y1)/2;pen.sprite(C.star,mx,my,58*k*(.6+.5*soft(v)),42*k*(.6+.5*soft(v)),0,(1-v));const rx=30*k*(.3+.9*out(v));pen.ring(S[0],mx,my,rx,rx*.3,2*k,1.2*k,(1-v)*.8,.5);}
      return true;
    },
    // 線を通った時の小さな合図(刻み)
    tick(o,t){const u=t/300;if(u>=1)return false;pen.ink(o.ink);const w=o.w,rx=w*(.5+.45*out(u));pen.ring(S[0],o.x,o.y,rx,rx*.27,2.8*k*(1-.5*u),1.6*k,(1-u)*(o.weak?.55:.95),.5);if(!o.weak)pen.sprite(C.star,o.x,o.y,(34+10*u)*k,(26+8*u)*k,0,(1-u)*.9);return true;},
    // モンスターノーツ: 金の月がのぼる(大きい波3つ・後光・高い王冠)
    monster(h,t){
      const x=xOf(h),y=yOf(h),w=Math.max(h.w,96*k),ink=INK.MONSTER;
      for(let i=0;i<3;i++)A.wave(x,y,w,.4,1.35+i*.32,(t-i*105)/640,8-i*1.6,1-i*.12,ink);
      const u=t/820;if(u<1){pen.ink(ink);const e=out(clamp(t/300)),cy=y-52*k*e,g=Math.min(1,t/70)*Math.min(1,(1-u)*2.1),R=(34+52*e)*k,f=1-u/.5;if(f>0)pen.sprite(C.glow,x,cy,R*2.5,R*2.4,0,g*.9*f*Math.sqrt(f));
        for(let i=0;i<14;i++){const a=i*TAU/14+t/2300,r0=R+7*k,r1=r0+((i%2?20:36)+16*e)*k;pen.beam(S[3],x+Math.cos(a)*r0,cy+Math.sin(a)*r0,3*k,x+Math.cos(a)*r1,cy+Math.sin(a)*r1,8.5*k,g,0);}
        pen.ring(S[0],x,cy,R,R,5.4*k,5.4*k,g);pen.ring(S[0],x,cy,R-9*k,R-9*k,2*k,2*k,g*.7);}
      if(t<220){const v=t/220;pen.ink(INK.JUST);pen.sprite(C.star,x,y,150*k*(.6+.5*v),104*k*(.6+.5*v),0,1-v);}
      A.crown(h,x,y,w,Math.round(16*amount),150,t,820,ink,0,1);
    },
  };

  // ===== 案B 刃の火花: 斬り跡と火花。ふちのはっきりした形 =====
  const Bl={
    life:h=>h.lvl<=-2?420:h.big?820:h.fin?430:h.flick?400:h.sky?460:330,
    star(h,x,y,t,size,ms,rot=-.16){const u=t/ms;if(u>=1)return;const e=u<.16?.4+.75*u/.16:1.15-.2*Math.min(1,(u-.16)/.2),z=u<.45?1:1-(u-.45)/.55,s=size*k*e;pen.ink(starInk(h));pen.sprite(C.hard,x,y,s*1.5*(.3+.7*z),s*(.12+.88*z),rot,Math.min(1,z*1.6));},
    // 斬り跡1本: 中から両端へ伸び、細くなって消える
    cut(x,y,a,len,hw,t,ms,ink,strip=2){const u=t/ms;if(!(u>0&&u<1))return;const e=out(clamp(u/.32)),z=u<.4?1:Math.pow(1-(u-.4)/.6,1.2),c=Math.cos(a),s=Math.sin(a),L=len*k*e/2,H=hw*k*z;pen.ink(ink);pen.beam(S[strip],x,y,H,x+c*L,y+s*L,.2,1,1);pen.beam(S[strip],x,y,H,x-c*L,y-s*L,.2,1,1);},
    needles(h,x,y,n,t,{from=-1.45,to=1.45,dist=72,len=30,life=230,ink,seed=0,w=6.5,x0=.3}){
      pen.ink(ink);for(let i=0;i<n;i++){const r=h.rv[i+seed],r2=h.rv[i+seed+50],u=(t-r*18)/(life*(.7+.3*r2));if(!(u>0&&u<1))continue;
        const q=n>1?i/(n-1):.5,a=from+(to-from)*q+(r-.5)*.24,d=(8+dist*(.6+.4*r2)*out(u))*k,L=len*(1.15-.85*u)*(.75+.5*r)*k,px=x+(q-.5)*h.w*x0*2+Math.sin(a)*d,py=y-Math.cos(a)*d;pen.sprite(C.needle,px,py,w*k*(1-.35*u),L,a,Math.min(1,(1-u)*2.4));}
    },
    sliver(x,y,w,th,t,ms,ink){const u=t/ms;if(!(u>=0&&u<1))return;pen.ink(ink);const L=w*(.62+.5*out(u))/2,H=th*k*(1-u)+.3;pen.beam(S[2],x,y,H,x+L,y,.2,1,1);pen.beam(S[2],x,y,H,x-L,y,.2,1,1);},
    tap(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,ink=INK[h.tone]||INK.TAP,l=h.lvl;
      if(l<=-1){const u=t/320;if(u<1){pen.ink(INK.BAD);for(const s of [-1,1])pen.sprite(C.shard,x+s*w*.24,y+(10+20*u*u)*k,9*k*(1-.4*u),w*.42*(1-.3*u),Math.PI/2+s*(.2+.5*u),Math.min(1,(1-u)*1.6));}return;}
      if(l===0){Bl.sliver(x,y+8*k,w*1.25,6,t,240,INK.GOOD);return;}
      Bl.sliver(x,y,w*[1.1,1.3,1.6,1.8,2][l],[3.4,4.4,5.4,6,6.6][l],t,[190,210,230,250,260][l],ink);
      if(l>=3)Bl.cut(x,y-12*k,-1.05,[0,0,0,116,140][l],4.6,t,240,ink);
      if(l>=4){Bl.cut(x,y-12*k,-2.09,140,4.6,t-26,240,RB[4]);for(let i=0;i<6;i++){const u=t/300;if(u<1){const a=-Math.PI+(i+.5)*Math.PI/6,d=(20+52*out(u))*k;pen.ink(RB[i]);pen.sprite(C.shard,x+Math.cos(a)*d*1.2,y+Math.sin(a)*d*.8-6*k,6.5*k*(1-.4*u),13*k*(1-.4*u),a+Math.PI/2,Math.min(1,(1-u)*2));}}}
      Bl.star(h,x,y-4*k,t,[0,30,40,52,60][l],[0,170,200,220,240][l]);
      Bl.needles(h,x,y,count(h,[0,3,5,7,8]),t,{ink,dist:[0,40,54,70,80][l],len:[0,20,26,32,36][l]});
    },
    // 長押しを離した時: 2本の斬り上げが交わる
    release(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,ink=INK[h.tone]||INK.HOLD,l=h.lvl;if(l<0)return Bl.tap(h,t);
      Bl.sliver(x,y,w*2.1,7,t,280,ink);
      const R=Math.min(Math.max(w*.62,46*k),92*k)*[.7,.82,.92,1,1.08][l],n=l>=2?2:1;
      for(let i=0;i<n;i++){const v=(t-i*48)/300;if(!(v>0&&v<1))continue;const s=i?-1:1,e=out(clamp(v/.34)),z=v<.4?1:Math.pow(1-(v-.4)/.6,1.15),x0=x-s*R*1.02,y0=y+R*.34,cx=x+s*R*.78,cy=y-R*.2,x1=x+s*R*.86,y1=y-R*2.1;
        pen.ink(ink);pen.curve(S[4],x0,y0,cx,cy,x1,y1,15*k*z+.6,0,e,14,.7*z);pen.curve(S[2],x0,y0,cx,cy,x1,y1,8.4*k*z+.5,0,e,14,1);}
      Bl.star(h,x,y-6*k,t,[34,46,58,70,80][l],270);
      Bl.needles(h,x,y,count(h,[4,6,9,12,13]),t,{ink,from:-.72,to:.72,dist:[70,88,108,130,146][l],len:46,life:330,w:7.5,x0:.42});
    },
    // フリック: 払った向きへ、三日月の斬り跡が飛ぶ
    flick(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,dir=DIR[h.flick]||0,ink=h.flick==='left'?INK.LEFT:h.flick==='right'?INK.RIGHT:INK.UP,l=Math.max(0,h.lvl),sx=Math.sin(dir),sy=-Math.cos(dir),q=[.5,.72,.9,1,1.06][l];
      Bl.sliver(x,y,w*1.6,5,t,220,ink);
      const far=(dir?150:178)*k*q,R=Math.min(Math.max(w*.74,46*k),78*k)*(.7+.3*q);
      for(let i=(l>=3?2:l>=1?1:0);i>=0;i--){const u=(t-i*34)/330;if(!(u>0&&u<1))continue;const d=6*k+far*out(u),z=u<.4?1:1-(u-.4)/.6,hw=(i?9:11)*k*z+.4;pen.ink(ink);
        pen.arc(S[i?4:2],x+sx*(d-R*.5),y+sy*(d-R*.5),R*(1+.16*u),R*.82*(1+.1*u),hw,hw,-1.18,1.18,14,i?.62-.16*i:1,{taper:1.15,rot:dir-Math.PI/2});}
      Bl.star(h,x,y-4*k,t,[0,30,40,50,58][l],200);
      Bl.needles(h,x,y,count(h,[1,3,5,7,8]),t,{ink,from:dir-.3,to:dir+.3,dist:far/k*.92,len:44,life:270,w:6,x0:.34});
    },
    // 空中: 宙を横に走る斬り跡と、ひし形の枠。まっすぐ落ちる針が床を打つ
    air(h,t){
      const x=xOf(h),y=yOf(h),w=h.w,l=h.lvl,ink=INK.AIR,drop=air*h.sky;if(l<0)return Bl.tap(h,t);
      const L=Math.max(w*1.9,96*k)*[.6,.8,1,1.15,1.25][l];Bl.cut(x,y,-.035,L/k,6,t,260,ink);
      const u=t/300;if(u<1){const r=w*(.34+.42*out(u))+6*k,z=u<.35?1:1-(u-.35)/.65;pen.ink(ink);pen.arc(S[2],x,y,r,r*.46,3.4*k*z+.3,2.6*k*z+.3,0,TAU,4,Math.min(1,z*1.6));if(l>=4){pen.ink(RB[4]);pen.arc(S[2],x,y,r*1.4,r*.64,2.4*k*z,1.8*k*z,0,TAU,4,Math.min(1,z*1.6));}}
      Bl.star(h,x,y,t,[0,28,38,48,58][l],210,0);
      const n=count(h,[1,2,3,4,5]);pen.ink(ink);
      for(let i=0;i<n;i++){const r=h.rv[i],v=(t-24-i*20)/(150+30*r);if(!(v>0&&v<1))continue;const q=n>1?i/(n-1)-.5:0;pen.sprite(C.needle,x+q*w*1.1,y+(drop-14*k)*v*v+8*k,6*k,(26+16*v)*k,Math.PI,1);}
      for(let i=0;i<n;i++){const v=(t-24-i*20-(150+30*h.rv[i]))/130,q=n>1?i/(n-1)-.5:0;if(v>0&&v<1)Bl.sliver(x+q*w*1.1,line,22*k,2.6,v*130,130,ink);}
    },
    // 押さえている間: 両はしに刃が立ち、床との境から火花が散り続ける
    hold(o){
      const {x,y,w,ink,a,charge,since}=o,jig=.95+.05*Math.sin(now/31);pen.ink(ink);
      const drop=since<90?Math.pow(1-since/90,2)*70*k:0,h=(54+44*charge)*k*jig,ww=(10+3*charge)*k;
      pen.beam(S[4],x-w*.5,y,5*k*jig,x+w*.5,y,5*k*jig,a*.85,a*.85);pen.beam(S[2],x-w*.5,y,3*k,x+w*.5,y,3*k,a,a);
      for(const s of [-1,1])pen.sprite(C.needle,x+s*w*.53,y-h*.5+4*k-drop,ww,h,0,a);
      if(since>=80&&since<300){const u=(since-80)/220;for(const s of [-1,1])pen.sprite(C.hard,x+s*w*.53,y,54*k*(1-.5*u),36*k*(1-.7*u),0,a*(1-u)*1.2);}
      if(!still)for(const s of [-1,1])for(let i=0;i<3;i++){const c=now/170+i/3+(s>0?.17:0),n=Math.floor(c),v=c-n,r=rnd(n*5+i,s+3),r2=rnd(n*5+i,s+9),ang=s*(.35+1.05*r),d=(6+(24+26*r2)*out(v))*k;pen.sprite(C.needle,x+s*w*.53+Math.sin(ang)*d,y-Math.cos(ang)*d,4.6*k,(17-10*v)*k,ang,a*Math.min(1,(1-v)*2));}
    },
    trace(pts,n,ink,a){const p=.9+.1*Math.sin(now/40);pen.ink(ink);pen.ribbon(S[5],pts,n,1.04,a*p,0);},
    // 同時押し: 1本の刃が2つをつなぎ、真ん中で火花が散る
    link(o,t){
      const u=t/300;if(u>=1)return false;const {x0,y0,x1,y1,ink}=o,e=out(clamp(t/80)),z=u<.36?1:Math.pow(1-(u-.36)/.64,1.2),mx=(x0+x1)/2,my=(y0+y1)/2;pen.ink(ink);
      const H=9.5*k*z+.3;for(const [x,y] of [[x0,y0],[x1,y1]]){const px=x+(mx-x)*e,py=y+(my-y)*e;pen.beam(S[4],px,py,H*1.7,x,y,.4,.7,.7);pen.beam(S[2],px,py,H,x,y,.3,1,1);}
      const v=(t-60)/200;if(v>0&&v<1){const q=v<.4?1:1-(v-.4)/.6;pen.ink(INK.JUST);pen.sprite(C.hard,mx,my,92*k*(.4+.6*q),58*k*q+2,0,Math.min(1,q*1.5));pen.ink(ink);for(let i=0;i<6;i++){const a=i*TAU/6+.26,d=(10+34*out(v))*k;pen.sprite(C.needle,mx+Math.sin(a)*d,my-Math.cos(a)*d*.8,5.4*k,(22-13*v)*k,a,Math.min(1,(1-v)*2));}}
      return true;
    },
    tick(o,t){const u=t/240;if(u>=1)return false;Bl.sliver(o.x,o.y,o.w*1.35,o.weak?2.6:4,t,240,o.ink);if(!o.weak){const z=1-u;pen.ink(o.ink);pen.sprite(C.hard,o.x,o.y-3*k,44*k*(.5+.5*z),30*k*z+1,0,Math.min(1,z*1.5));}return true;},
    // モンスターノーツ: 金の爪あとが3本走る
    monster(h,t){
      const x=xOf(h),y=yOf(h),w=Math.max(h.w,96*k),ink=INK.MONSTER,cy=y-46*k;
      Bl.sliver(x,y,w*2.5,8,t,420,ink);
      for(let i=0;i<3;i++){const v=(t-i*50)/470;if(!(v>0&&v<1))continue;const e=out(clamp(v/.22)),z=v<.27?1:Math.pow(1-(v-.27)/.73,1.7),o=(i-1)*36*k,len=i===1?1.08:.94,x0=x+o+62*k*len,y0=cy-98*k*len,x1=x+o-58*k*len,y1=cy+86*k*len,cx=x+o+30*k,cyy=cy+16*k;
        pen.ink(ink);pen.curve(S[4],x0,y0,cx,cyy,x1,y1,17*k*z+.4,0,e,16,.72*z,.75);pen.curve(S[2],x0,y0,cx,cyy,x1,y1,8.6*k*z+.3,0,e,16,Math.min(1,z*3),.75);}
      if(t>90)Bl.star({...h,lvl:4},x,y-4*k,t-90,92,330);
      Bl.needles(h,x,y-8*k,Math.round(14*amount),t-60,{ink,from:-1.7,to:1.7,dist:150,len:50,life:430,w:8.5,x0:.4});
    },
  };
  const L=id==='b'?Bl:A;

  const drawHit=(h,t)=>{
    if(h.lvl<=-2)return drawMiss(h,t);if(t>=L.life(h))return false;
    if(h.lite){// 演出量「最小」・軽量モード: 動く粒は出さず、線の上の短い光だけ
      if(t>=220)return false;const u=t/220;pen.ink(h.big?INK.MONSTER:h.sky?INK.AIR:INK[h.tone]||INK.TAP);pen.sprite(id==='b'?C.hard:C.lens,xOf(h),yOf(h),h.w*1.5,(id==='b'?30:20)*k,0,(1-u)*(h.lvl>1?1:.6));return true;}
    if(h.big)L.monster(h,t);else if(h.flick)L.flick(h,t);else if(h.sky>.28)L.air(h,t);else if(h.fin)L.release(h,t);else L.tap(h,t);
    return true;
  };
  return {
    id,
    // このコマの大きさ。lineY … 判定線の高さ / airPx … 空中の線までの高さ(CSS の画素)
    size(w,h,lineY,airPx,laneW,options){W0=w;H0=h;line=lineY;air=airPx;lane=laneW;k=Math.max(.62,Math.min(1.7,Math.min(laneW/52.8,h/430)));amount=options.amount;still=options.still;},
    // hit … rhythmSpawnHitEffect が渡す形 + tone(ノーツの種類)・at(ノーツの時刻)
    push(hit,start,lite){
      const h=hits[next];next=(next+1)%POOL;
      h.on=true;h.start=start;h.center=hit.center;h.width=hit.width;h.sky=hit.sky?hit.skyHeight??1:0;h.lvl=rhythmHitLightLevel(hit.judgment||(hit.big?'MARVELOUS':''),hit.precise);h.big=!!hit.big;h.fin=!!hit.finish;h.flick=hit.flick||'';h.tone=hit.tone||'TAP';h.at=Number(hit.at);h.lite=!!lite;
      roll=(Math.imul(roll,1664525)+1013904223)|0;if(!h.rv)h.rv=new Float32Array(260);for(let i=0,n=h.big?260:110;i<n;i++)h.rv[i]=rnd(roll,i);let crowd=0,mate=null;
      for(const o of hits){if(!o.on||o===h||o.lvl<=-2)continue;if(start-o.start<170)crowd++;if(!lite&&h.lvl>=0&&o.lvl>=0&&Number.isFinite(h.at)&&Math.abs(o.at-h.at)<2&&start-o.start<140&&(!mate||Math.abs(o.center-h.center)<Math.abs(mate.center-h.center)))mate=o;}
      h.crowd=crowd;
      if(mate&&(Math.abs(mate.center-h.center)>.06||Math.abs(mate.sky-h.sky)>.3)){const l=links[nextLink];nextLink=(nextLink+1)%links.length;l.on=true;l.start=start;l.a=[mate.center,mate.sky];l.b=[h.center,h.sky];l.ink=h.sky>.3&&mate.sky>.3?INK.AIR:h.big||mate.big?INK.MONSTER:INK.TAP;}
      return true;
    },
    // たまっている光を全部描く(ノーツより下)
    draw(t){
      now=t;frame++;let c=0;
      for(const l of links){if(!l.on)continue;const e=Math.max(0,t-l.start);if(!L.link({x0:l.a[0]*W0,y0:line-air*l.a[1],x1:l.b[0]*W0,y1:line-air*l.b[1],ink:l.ink},e)){l.on=false;continue;}c++;}
      for(const h of hits){if(!h.on)continue;h.w=Math.max(30*k,h.width*W0);if(!drawHit(h,Math.max(0,t-h.start))){h.on=false;continue;}c++;}
      return c;
    },
    // 空中の高さで押している所: 線の少し上だけの薄い光(spans … [左端, 幅] の並び)
    press(spans,alpha){pen.ink(INK.DULL);for(const [x,w] of spans){const cx=x+w/2,top=air*.0+line-air;pen.beam(S[3],cx,top+2*k,w*.7,cx+(W0/2-cx)*.12,top-74*k,w*.6,alpha*.75,0);}},
    tick(x,y,w,ink,t,weak){return L.tick({x,y,w:Math.max(26*k,w),ink:INK[ink]||INK.HOLD,weak},t);},
    // 押さえている1本(毎コマ・ノーツの板の下)。note ごとに押し始めを覚える
    hold(note,x,y,w,tone,alpha,t){
      now=t;let s=null,free=null;for(const o of holds){if(o.note===note){s=o;break;}if(t-o.last>90)free=o;}
      if(!s){s=free;if(!s){if(holds.length>=HOLDS)return false;s={};holds.push(s);}s.note=note;s.last=-1e9;}
      if(t-s.last>90)s.from=t;s.last=t;
      L.hold({x,y,w:Math.max(26*k,w),ink:INK[tone]||INK.HOLD,a:alpha,charge:clamp((t-s.from)/700),since:t-s.from});return true;
    },
    trace(pts,n,tone,alpha,t){now=t;if(n>1)L.trace(pts,n,INK[tone]||INK.HOLD,alpha);},
    clear(){for(const h of hits)h.on=false;for(const l of links)l.on=false;for(const o of holds)o.note=null;holds.length=0;},
  };
};

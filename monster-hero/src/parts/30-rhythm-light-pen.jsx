// ===== 光の筆(2026-12-22): 演奏の光を、色のついた三角形だけで描く部品 =====
// 資料: docs/progress/beat/light-polish-2026-12-22/README.md
//
// ・絵(テクスチャ)を1枚も使わない。同じ広さを塗るとき、絵を貼るより約3分の1の時間で済む(作業環境で 17ms → 5ms / 画面1枚)。
//   焼く絵が無いので、演奏の前の準備も、曲の始まりのメモリも増えない
// ・やわらかい光は、帯の断面を何列かに分け、列ごとの色を GPU になめらかにつながせて作る
// ・光どうしは、重なるほど明るくなり、白く飛びきらない重ね方(スクリーン: 色 + 下×(1-色))。描く順番を気にしなくてよい。下を隠す物(暗い月など・solid のある色)だけは、ふつうの重ね方で描く
// ・1コマぶんを配列にためて、1回の命令で描く(隠す物が間に入るときだけ、そこで分かれる)。使うのは叩いた時の光(30-rhythm-hit-light.jsx)と、サビ・曲の終わり(30-rhythm-scene-light.jsx)

// ★公開の印(RHYTHM_LIGHT_RELEASE … 叩いた時の光 / RHYTHM_SCENE_LIGHT_RELEASE … サビと曲の終わり)は 17-release-changelog-login-missions.jsx にある
//   見比べ用の保存 mh_rhythm_light_v1: 'on' = 入 / 'off' = 切(前の描き方)/ 'hit' = 叩いた時の光だけ / 'scene' = サビと曲の終わりだけ / 未設定 = 公開の印のとおり
const RHYTHM_LIGHT_KEY='mh_rhythm_light_v1';
const RHYTHM_LIGHT_VALUES=Object.freeze(['on','off','hit','scene']);
const rhythmLightPreference=()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(RHYTHM_LIGHT_KEY):'';return RHYTHM_LIGHT_VALUES.includes(v)?v:'';}catch(e){return '';}};
const rhythmLightSetPreference=value=>{const next=RHYTHM_LIGHT_VALUES.includes(value)?value:'';try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_LIGHT_KEY,next);else localStorage.removeItem(RHYTHM_LIGHT_KEY);}}catch(e){}return next;};
// part … 'hit'(叩いた時の光)/ 'scene'(サビと曲の終わり)
const rhythmLightWanted=part=>{const v=rhythmLightPreference();return v?v==='on'||v===part:part==='scene'?RHYTHM_SCENE_LIGHT_RELEASE:RHYTHM_LIGHT_RELEASE;};

// 帯の断面。片側ぶんを [中心からの位置 0〜1, 白い芯, 主の色, 濃い色] で書く(反対側は同じ形)
const RHYTHM_LIGHT_STRIPS=(()=>{
  const both=half=>{const all=half.slice(1).reverse().map(([d,...c])=>[-d,...c]).concat(half);return Object.freeze({n:all.length,at:Float32Array.from(all,v=>(v[0]+1)/2),w:Float32Array.from(all.flatMap(v=>v.slice(1)))});};
  return Object.freeze([
    both([[0,1,.8,.7],[.2,.37,.66,.63],[.42,.02,.35,.44],[.68,0,.09,.2],[1,0,0,0]]),                                        // 0 やわらかい線(白い芯)
    both([[0,.86,.92,.6],[1,0,0,0]]),                                                                                    // 1 細い線・小さい粒(太さ3px くらいまで。列は3つだけ)
    both([[0,0,.7,.7],[.4,0,.37,.5],[.72,0,.09,.24],[1,0,0,0]]),                                                         // 2 芯の無い、広い光
    both([[0,0,1,0],[.9,0,1,0],[1,0,0,0]]),                                                                              // 3 べた塗り(ふちだけ、なめらかに消える)
    both([[0,.5,.86,.2],[.16,.24,.8,.24],[.4,.04,.62,.34],[.72,0,.46,.42],[.89,.12,.84,.46],[.95,.03,.42,.36],[1,0,0,0]]), // 4 光の柱(まん中が明るく、左右のふちが光る)
    both([[0,0,.95,.25],[.3,0,.8,.42],[.6,0,.36,.44],[.82,0,.1,.19],[1,0,0,0]]),                                         // 5 炎の外側(白い芯は無く、ふちへやわらかく消える)
    both([[0,.86,.9,.2],[.4,.4,.95,.3],[.7,.02,.55,.45],[1,0,0,0]]),                                                     // 6 判定線の上の棒
    both([[0,0,.62,.3],[.62,0,.6,.34],[.87,0,.7,.4],[.94,.2,1,.4],[.975,.04,.5,.3],[1,0,0,0]]),                          // 7 レーンの色(平らな色と、細く光るふち)
    both([[0,.12,.95,.25],[.44,0,.56,.46],[1,0,0,0]]),                                                                   // 8 細い炎(列を減らした 5)
    both([[0,.95,.5,.2],[.5,.8,.6,.3],[.82,.2,.5,.4],[1,0,0,0]]),                                                        // 9 白く熱い面(幅いっぱいに白く、ふちだけ色)
    both([[0,.95,1,0],[.34,.28,1,0],[.76,0,.8,0],[1,0,0,0]]),                                                            // 10 色の濃い棒(まん中が白く光る管)
    both([[0,.3,1,.35],[1,0,0,0]]),                                                                                      // 11 色の濃い火花(列は3つだけ)
  ]);
})();
// 色。主の色と濃い色(#rrggbb)。solid … 下を隠す濃さ(暗い月など)。断面ごとの色は、初めて使うときに1回だけ混ぜて覚える
const rhythmLightInk=(main,deep,solid=0)=>{const n=t=>{const v=parseInt(String(t).slice(1),16);return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255];};return {m:n(main),d:n(deep),solid,ramps:[],hot:null,cool:null};};

const rhythmCreateLightPen=(gl,host)=>{
  const VS='attribute vec2 aPos;attribute vec4 aColor;attribute float aPower;uniform vec2 uView;varying vec4 vColor;void main(){vColor=aColor*aPower;vec2 c=aPos/uView*2.0-1.0;gl_Position=vec4(c.x,-c.y,0.0,1.0);}';
  const FS='precision mediump float;varying vec4 vColor;void main(){gl_FragColor=vColor;}';
  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'light pen shader');return s;};
  const prog=gl.createProgram();gl.attachShader(prog,compile(gl.VERTEX_SHADER,VS));gl.attachShader(prog,compile(gl.FRAGMENT_SHADER,FS));
  // 点の入り口は、ほかの描き手が使わない番号(5〜7。ほかは 0〜4 だけ)に置く。作った時に1回だけ開ければ、ずっと開けたままにできる
  // (描くたびに開け閉めしない。前の描き手の入り口も、送ってある値もそのまま残るので、戻すのはシェーダー・入れ物・重ね方だけ = host.resume)
  gl.bindAttribLocation(prog,5,'aPos');gl.bindAttribLocation(prog,6,'aColor');gl.bindAttribLocation(prog,7,'aPower');gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog)||'light pen link');
  const uView=gl.getUniformLocation(prog,'uView');
  // 入れ物。点は 位置(4バイト×2)+ 色(4バイト)+ 濃さ(4バイト)= 16バイト。濃さを掛けるのは GPU 側(点ごとの計算を減らす)。いちばん混んだ所の点の数は rhythm-hit-light-check.js が見張る
  const MAX=16000,MAX_INDEX=80000,bytes=new ArrayBuffer(MAX*16),F=new Float32Array(bytes),U=new Uint32Array(bytes),B=new Uint8Array(bytes),I=new Uint16Array(MAX_INDEX),vb=gl.createBuffer(),ib=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,vb);for(let i=5;i<8;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(5,2,gl.FLOAT,false,16,0);gl.vertexAttribPointer(6,4,gl.UNSIGNED_BYTE,true,16,8);gl.vertexAttribPointer(7,1,gl.FLOAT,false,16,12);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);// 三角形の番号の入れ物を使うのは筆だけなので、つないだままにする
  // 送る長さに切った窓は、64点・256番号きざみで1回だけ作って使い回す(毎コマ作ると、ごみ集めで止まりやすくなる)
  const cutB=[],cutI=[],sendB=n=>{const k=(n+63)>>6;return cutB[k]||(cutB[k]=B.subarray(0,Math.min(MAX,k*64)*16));},sendI=n=>{const k=(n+255)>>8;return cutI[k]||(cutI[k]=I.subarray(0,Math.min(MAX_INDEX,k*256)));};
  const under=new Float32Array(7);// 空中の面の下(veil)。[6] が 1 以下なら、何もしない
  let nv=0,ni=0,viewW=0,viewH=0,dpr=1,ink=null,strip=null,ramp=null,rows=0,points=0,area=0,dropped=0;
  // 重ね方が変わる所(三角形の番号の位置と、下を隠すか)。ふつうは光だけなので1つ
  const segAt=new Int32Array(64),segHide=new Uint8Array(64);let ns=1,hides=0;
  // 断面の列ごとの色(濃さ1のとき)。白い芯 + 主の色 + 濃い色。1列を1つの数(赤・緑・青・下を隠す量)に詰める
  const rampOf=(c,index)=>{const s=RHYTHM_LIGHT_STRIPS[index],b=new Uint8Array(s.n*4),r=c.ramps[index]=new Uint32Array(b.buffer);for(let j=0;j<s.n;j++){const k=s.w[j*3],m=s.w[j*3+1],d=s.w[j*3+2];let top=0;for(let i=0;i<3;i++){const v=Math.min(1,k+c.m[i]*m+c.d[i]*d);b[j*4+i]=v*255+.5;top=Math.max(top,v);}b[j*4+3]=Math.max(top,Math.min(1,k+m+d)*c.solid)*255+.5;}return r;};
  const put=(x,y,color,g)=>{const p=nv++*4;F[p]=x;F[p+1]=y;U[p+2]=color;F[p+3]=g;};
  const tri=(a,b,c)=>{I[ni]=a;I[ni+1]=b;I[ni+2]=c;ni+=3;};
  // 1周の角度は、分け方ごとに1回だけ計算して使い回す
  const units=[],unit=n=>{let u=units[n];if(!u){u=units[n]=new Float32Array((n+1)*2);for(let i=0;i<=n;i++){u[i*2]=Math.cos(i/n*Math.PI*2);u[i*2+1]=Math.sin(i/n*Math.PI*2);}}return u;};
  // 円の分け方。ぼけた細い輪(断面1)は、角とのずれが約1px まで / くっきりした輪は約0.3px まで
  const around=(r,index)=>Math.max(10,Math.min(56,Math.ceil(Math.PI*Math.sqrt(r*(index===1?.5:1.6)))));
  // 細い光(lens)の三角形のつなぎ方: 0 = 手前の先・1〜9 = 3段×3列・10 = 向こうの先
  const LENS=Uint8Array.of(0,1,2,0,2,3,1,2,4,4,2,5,2,3,5,5,3,6,4,5,7,7,5,8,5,6,8,8,6,9,7,8,10,8,9,10);
  // 炎の舌の形: 段の位置・太さ・濃さ・芯の白さ(core … まん中 / near … 両わきへ広がる割合)と、三角形のつなぎ方
  const TONGUE={v:[-.12,.085,.23,.46,.76,1],w:[.2,.79,.98,.76,.4,.04],g:[0,.72,.95,.75,.35,0],core:[0,.97,.78,.21,0,0],near:[0,.3,.1,0,0,0],at:Uint8Array.from({length:120},(_,n)=>{const q=Math.floor(n/6),a=Math.floor(q/4)*5+q%4;return a+[0,1,5,5,1,6][n%6];})};
  const api={
    set scale(v){dpr=v;},
    ink(c){ink=c;ramp=null;const h=c.solid>0?1:0;if(h===hides)return;hides=h;if(segAt[ns-1]===ni){if(ns>1&&segHide[ns-2]===h)ns--;else segHide[ns-1]=h;}else if(ns<64){segAt[ns]=ni;segHide[ns++]=h;}},
    // ── 帯を1段ずつ積む ── begin で断面を選び、row で左右の端と濃さを渡すと、前の段とのあいだを塗る。段ごとに色(ink)を替えてよい
    begin(index){strip=index;ramp=null;rows=0;},
    row(ax,ay,bx,by,g){
      const s=RHYTHM_LIGHT_STRIPS[strip],n=s.n,at=s.at;if(nv+n>MAX||ni+n*6>MAX_INDEX){dropped++;rows=0;return;}
      if(!ramp)ramp=ink.ramps[strip]||rampOf(ink,strip);const v=g>1?1:g>0?g:0,base=nv,dx=bx-ax,dy=by-ay;
      for(let j=0,p=base*4;j<n;j++,p+=4){const q=at[j];F[p]=ax+dx*q;F[p+1]=ay+dy*q;U[p+2]=ramp[j];F[p+3]=v;}
      nv=base+n;if(rows){let o=ni;for(let a=base-n,b=base,end=nv-1;b<end;a++,b++){I[o]=a;I[o+1]=a+1;I[o+2]=b;I[o+3]=b;I[o+4]=a+1;I[o+5]=b+1;o+=6;}ni=o;}
      rows++;
    },
    // まっすぐな光。(x0,y0) の半分の太さ h0・濃さ g0 から (x1,y1) の h1・g1 まで
    beam(index,x0,y0,h0,x1,y1,h1,g0,g1){
      if(!(g0>.004||g1>.004))return;const dx=x1-x0,dy=y1-y0,l=Math.sqrt(dx*dx+dy*dy);if(!(l>.01))return;const nx=-dy/l,ny=dx/l;
      api.begin(index);api.row(x0-nx*h0,y0-ny*h0,x0+nx*h0,y0+ny*h0,g0);api.row(x1-nx*h1,y1-ny*h1,x1+nx*h1,y1+ny*h1,g1);
    },
    // 片側だけへ消える光(縁の外側など)。(x0,y0)・(x1,y1) がいちばん明るい縁、w0・w1 が横の幅(負なら左へ)
    side(x0,y0,w0,x1,y1,w1,g0,g1){
      if(!(g0>.004||g1>.004)||nv+8>MAX||ni+18>MAX_INDEX)return;const r=ink.ramps[2]||rampOf(ink,2),s=RHYTHM_LIGHT_STRIPS[2],m=(s.n-1)/2,b=nv;
      for(let i=0;i<=m;i++){const d=s.at[m+i]*2-1;put(x0+w0*d,y0,r[m+i],g0);put(x1+w1*d,y1,r[m+i],g1);if(i){const a=b+i*2;tri(a-2,a-1,a);tri(a,a-1,a+1);}}
    },
    // 両はしが細く消える光(まん中が (x,y)・長さの半分 l・半分の太さ h・向き c,s)
    lens(index,x,y,l,h,c,s,g){
      if(!(g>.004))return;
      if(index===1){// 細い物(列が3つ)は、点を直接書く
        if(nv+11>MAX||ni+36>MAX_INDEX)return;const r=ink.ramps[1]||rampOf(ink,1),o=r[1],v=g>1?1:g,v2=v*.8,A=F,C=U,sx=s*(h+.2),sy=c*(h+.2),tx=s*(h*.52+.2),ty=c*(h*.52+.2),b=nv,p=b*4;
        const cl=c*l,sl=s*l,ax=x-cl*.5,ay=y-sl*.5,bx=x+cl*.5,by=y+sl*.5;for(let i=2;i<44;i+=4)C[p+i]=o;
        A[p]=x-cl;A[p+1]=y-sl;A[p+3]=0;A[p+4]=ax+tx;A[p+5]=ay-ty;A[p+7]=0;A[p+8]=ax;A[p+9]=ay;A[p+11]=v2;A[p+12]=ax-tx;A[p+13]=ay+ty;A[p+15]=0;A[p+16]=x+sx;A[p+17]=y-sy;A[p+19]=0;A[p+20]=x;A[p+21]=y;A[p+23]=v;
        A[p+24]=x-sx;A[p+25]=y+sy;A[p+27]=0;A[p+28]=bx+tx;A[p+29]=by-ty;A[p+31]=0;A[p+32]=bx;A[p+33]=by;A[p+35]=v2;A[p+36]=bx-tx;A[p+37]=by+ty;A[p+39]=0;A[p+40]=x+cl;A[p+41]=y+sl;A[p+43]=0;
        for(let i=0;i<36;i++)I[ni+i]=b+LENS[i];nv+=11;ni+=36;return;}
      const n=RHYTHM_LIGHT_STRIPS[index].n;if(nv+n*3+2>MAX||ni+n*30>MAX_INDEX)return;const r=ink.ramps[index]||rampOf(ink,index),o=r[n>>1],head=nv;put(x-c*l,y-s*l,o,0);const b=nv;api.begin(index);
      for(let i=-1;i<=1;i++){const w=i?h*.52+.2:h+.2,px=x+c*l*i*.5,py=y+s*l*i*.5;api.row(px+s*w,py-c*w,px-s*w,py+c*w,i?g*.8:g);}
      const e=nv;put(x+c*l,y+s*l,o,0);for(let j=0;j<n-1;j++){tri(head,b+j,b+j+1);tri(e-n+j,e-n+j+1,e);}
    },
    // 1周の輪(床に寝た形)。hx・hy … 横と縦の半分の太さ。back … 奥(上)の濃さの割合
    ring(index,cx,cy,rx,ry,hx,hy,g,back=1){
      if(!(g>.004)||!(rx>0))return;const n=around(rx,index),u=unit(n),m=(1-back)/2;
      if(index===1){// 細い輪(列が3つ)は、1つのループで書く
        if(nv+n*3>MAX||ni+n*12>MAX_INDEX){dropped++;return;}const r=ink.ramps[1]||rampOf(ink,1),o=r[1],A=F,C=U,J=I,ix=rx-hx,iy=ry-hy,ox=rx+hx,oy=ry+hy,b=nv;let p=b*4,q=ni;
        for(let i=0;i<n;i++){const c=u[i*2],s=u[i*2+1],a=g*(back+m*(s+1)),v=b+i*3,w=i+1===n?b:v+3;A[p]=cx+c*ix;A[p+1]=cy+s*iy;C[p+2]=o;A[p+3]=0;A[p+4]=cx+c*rx;A[p+5]=cy+s*ry;C[p+6]=o;A[p+7]=a>1?1:a;A[p+8]=cx+c*ox;A[p+9]=cy+s*oy;C[p+10]=o;A[p+11]=0;p+=12;
          J[q]=v;J[q+1]=v+1;J[q+2]=w;J[q+3]=w;J[q+4]=v+1;J[q+5]=w+1;J[q+6]=v+1;J[q+7]=v+2;J[q+8]=w+1;J[q+9]=w+1;J[q+10]=v+2;J[q+11]=w+2;q+=12;}
        nv=b+n*3;ni=q;return;}
      api.begin(index);
      for(let i=0;i<=n;i++){const c=u[i*2],s=u[i*2+1];api.row(cx+c*(rx-hx),cy+s*(ry-hy),cx+c*(rx+hx),cy+s*(ry+hy),g*(back+m*(s+1)));}
    },
    // 弧。a0 → a1(ラジアン)。色は inks があれば区切りごとに替わる
    arc(index,cx,cy,rx,ry,hx,hy,a0,a1,n,g){
      if(!(g>.004)||!(rx>0))return;api.begin(index);for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n,c=Math.cos(a),s=Math.sin(a);api.row(cx+c*(rx-hx),cy+s*(ry-hy),cx+c*(rx+hx),cy+s*(ry+hy),g);}
    },
    // まん中がいちばん明るく、外へ消える丸(断面 index を、中心から外へ使う)。大きさに合わせて分け方を変える
    dot(index,x,y,rx,ry,g){
      if(!(g>.004)||!(rx>0))return;const s=RHYTHM_LIGHT_STRIPS[index],mid=(s.n-1)/2,n=index===3?Math.max(12,around(rx,3)):rx<9?6:rx<24?9:rx<110?12:18,u=unit(n);
      if(nv+1+n*mid>MAX||ni+n*mid*6>MAX_INDEX){dropped++;return;}
      const r=ink.ramps[index]||rampOf(ink,index),v=g>1?1:g,c=nv,A=F,C=U,J=I;put(x,y,r[mid],v);let p=nv*4,q=ni;
      for(let k=1;k<=mid;k++){const d=s.at[mid+k]*2-1,o=r[mid+k],b=c+1+(k-1)*n,dx=rx*d,dy=ry*d;
        for(let i=0;i<n;i++,p+=4){A[p]=x+u[i*2]*dx;A[p+1]=y+u[i*2+1]*dy;C[p+2]=o;A[p+3]=v;const j=i+1===n?0:i+1;
          if(k===1){J[q]=c;J[q+1]=b+i;J[q+2]=b+j;q+=3;}else{const a=b-n;J[q]=a+i;J[q+1]=a+j;J[q+2]=b+i;J[q+3]=b+i;J[q+4]=a+j;J[q+5]=b+j;q+=6;}}}
      nv=c+1+n*mid;ni=q;
    },
    // 4方向の細い光と、まん中の丸。小さい物は、点の少ない twinkle で描く
    star(x,y,rx,ry,g){if(!(g>.004))return;if(rx<26){api.twinkle(x,y,rx,ry,g);return;}const h=Math.max(.7,Math.min(rx,ry)*.075);api.lens(1,x,y,rx,h,1,0,g);api.lens(1,x,y,ry,h,0,1,g);api.dot(1,x,y,Math.min(rx,ry)*.3,Math.min(rx,ry)*.3,g);},
    // 4つの角のきらめき。まん中が白く、角へ細く消える(点は9つだけ)
    twinkle(x,y,rx,ry,g){
      if(!(g>.004)||nv+9>MAX||ni+24>MAX_INDEX)return;const r=ink.ramps[0]||rampOf(ink,0),s=RHYTHM_LIGHT_STRIPS[0],m=(s.n-1)/2,v=g>1?1:g,c=nv,a=r[m+1],w=Math.min(rx,ry)*.2;put(x,y,r[m],v);
      put(x+rx,y,a,0);put(x+w,y+w,a,v*.3);put(x,y+ry,a,0);put(x-w,y+w,a,v*.3);put(x-rx,y,a,0);put(x-w,y-w,a,v*.3);put(x,y-ry,a,0);put(x+w,y-w,a,v*.3);
      for(let i=0;i<8;i++)tri(c,c+1+i,c+1+(i+1&7));
    },
    // ひし形の光の針: (x,y) が先・(c,s) の向きの後ろへ長さ l・半分の太さ h
    needle(x,y,c,s,l,h,g,index=1){
      if(!(g>.004)||nv+5>MAX||ni+12>MAX_INDEX)return;const r=ink.ramps[index]||rampOf(ink,index),o=r[r.length>>1],v=g>1?1:g,mx=x-c*l*.34,my=y-s*l*.34,b=nv;
      put(x,y,o,v);put(mx+s*h,my-c*h,o,0);put(mx,my,o,v);put(mx-s*h,my+c*h,o,0);put(x-c*l,y-s*l,o,0);tri(b,b+1,b+2);tri(b,b+2,b+3);tri(b+1,b+4,b+2);tri(b+2,b+4,b+3);
    },
    // ── 火花ときらめきをまとめて描く ── 1つずつ needle・twinkle を呼ぶのと同じ絵。点が多いので、1つのループで書き込む
    // f … 1つにつき7つの数 [x の広がり, y の広がり, 上乗せの x, 遅れ ms, 1/長さ, 大きさ, 色の位置] / hue … 色(tone で作る) / t … 叩いてからの ms
    tone(index,edge=false){const r=ink.ramps[index]||rampOf(ink,index);return r[(r.length>>1)+(edge?1:0)];},
    sparks(f,hue,n,x,y,t,fall,long,g){
      if(nv+n*5>MAX||ni+n*12>MAX_INDEX||!(g>.004))return;const A=F,C=U,J=I;let v=nv,q=ni;
      for(let i=0;i<n;i++){const o=i*7,u=(t-f[o+3])*f[o+4];if(!(u>0&&u<1))continue;
        const w=1-u,ww=w*w,e=1-ww*w,ax=f[o],ay=f[o+1],px=x+ax*e,py=y+ay*e+fall*u*u,vx=ax*3*ww,vy=ay*3*ww+2*fall*u,m=1/(Math.sqrt(vx*vx+vy*vy)||1),c=vx*m,s=vy*m,l=(9+34*ww)*long,h=f[o+5]*(1-.55*u),a=w>.625?g:g*w*1.6,col=hue[i],mx=px-c*l*.34,my=py-s*l*.34,p=v*4;
        A[p]=px;A[p+1]=py;C[p+2]=col;A[p+3]=a;A[p+4]=mx+s*h;A[p+5]=my-c*h;C[p+6]=col;A[p+7]=0;A[p+8]=mx;A[p+9]=my;C[p+10]=col;A[p+11]=a;A[p+12]=mx-s*h;A[p+13]=my+c*h;C[p+14]=col;A[p+15]=0;A[p+16]=px-c*l;A[p+17]=py-s*l;C[p+18]=col;A[p+19]=0;
        J[q]=v;J[q+1]=v+1;J[q+2]=v+2;J[q+3]=v;J[q+4]=v+2;J[q+5]=v+3;J[q+6]=v+1;J[q+7]=v+4;J[q+8]=v+2;J[q+9]=v+2;J[q+10]=v+4;J[q+11]=v+3;q+=12;v+=5;}
      nv=v;ni=q;
    },
    glints(f,hue,n,x,y,t,fall,g){
      if(nv+n*9>MAX||ni+n*24>MAX_INDEX||!(g>.004))return;const A=F,C=U,J=I;let v=nv,q=ni;
      for(let i=0;i<n;i++){const o=i*7,u=(t-f[o+3])*f[o+4];if(!(u>0&&u<1))continue;
        const w=1-u,e=1-w*w,px=x+f[o+2]+f[o]*e,py=y+f[o+1]*e+fall*.5*u*u,z=f[o+5]*(.62+.38*Math.sin(t*.0263+i*2.1)),zy=z*1.35,b=z*.2,a=Math.min(1,g*(u<.143?u*7:1)*w*1.25),c0=hue[0],c1=hue[1],d=a*.3,p=v*4;
        A[p]=px;A[p+1]=py;C[p+2]=c0;A[p+3]=a;A[p+4]=px+z;A[p+5]=py;C[p+6]=c1;A[p+7]=0;A[p+8]=px+b;A[p+9]=py+b;C[p+10]=c1;A[p+11]=d;A[p+12]=px;A[p+13]=py+zy;C[p+14]=c1;A[p+15]=0;A[p+16]=px-b;A[p+17]=py+b;C[p+18]=c1;A[p+19]=d;
        A[p+20]=px-z;A[p+21]=py;C[p+22]=c1;A[p+23]=0;A[p+24]=px-b;A[p+25]=py-b;C[p+26]=c1;A[p+27]=d;A[p+28]=px;A[p+29]=py-zy;C[p+30]=c1;A[p+31]=0;A[p+32]=px+b;A[p+33]=py-b;C[p+34]=c1;A[p+35]=d;
        for(let j=1;j<9;j++){J[q]=v;J[q+1]=v+j;J[q+2]=j<8?v+j+1:v+1;q+=3;}v+=9;}
      nv=v;ni=q;
    },
    // 炎の舌1枚(曲がった帯・6段×5列)。(x,y) … 根元 / sa,ca … 向き / len・wid … 長さと半分の太さ / b0,b1,b2・curl … 曲がり / hot … 根元の芯を白く熱くする
    // 白い芯は、別の帯を重ねずに、まん中と両わきの色へ混ぜておく(色の表は、色ごとに1回だけ作る)。薄くなる時の明るさが2枚重ねと同じになるよう、濃さは up の2つの数で直す
    tongue(x,y,sa,ca,len,wid,b0,b1,b2,curl,g,hot){
      if(!(g>.004)||nv+30>MAX||ni+120>MAX_INDEX)return;const key=hot?'hot':'cool';let T=ink[key];
      if(!T){T=ink[key]=new Uint32Array(12);T.up=new Float32Array(24);const outer=ink.ramps[8]||rampOf(ink,8),core=ink.ramps[1]||rampOf(ink,1),ob=new Uint8Array(outer.buffer),cb=new Uint8Array(core.buffer),tb=new Uint8Array(T.buffer);
        for(let i=0;i<6;i++)for(let j=0;j<2;j++)for(let e=0;e<4;e++){const a=ob[(2+j)*4+e]/255*TONGUE.g[i],c=hot?cb[4+e]/255*TONGUE.core[i]*(j?TONGUE.near[i]:1):0;tb[(i*2+j)*4+e]=(1-(1-a)*(1-c))*255+.5;if(e===0){T.up[(i*2+j)*2]=a+c>0?(a+c)/(a+c-a*c):1;T.up[(i*2+j)*2+1]=a+c>0?a*c/(a+c-a*c):0;}}}
      const A=F,C=U,J=I,v=g>1?1:g,b=nv,K=T.up;let p=b*4;
      for(let i=0;i<6;i++){const q=TONGUE.v[i],vm=v*(K[i*4]-v*K[i*4+1]),vs=v*(K[i*4+2]-v*K[i*4+3]),d=(b0+q*(b1+q*b2))*wid*.55*q+curl*len*q*q,cx=x+sa*len*q+ca*d,cy=y-ca*len*q+sa*d,w=wid*TONGUE.w[i],hx=ca*w,hy=sa*w,mid=T[i*2],side=T[i*2+1];
        A[p]=cx-hx;A[p+1]=cy-hy;C[p+2]=side;A[p+3]=0;A[p+4]=cx-hx*.44;A[p+5]=cy-hy*.44;C[p+6]=side;A[p+7]=vs;A[p+8]=cx;A[p+9]=cy;C[p+10]=mid;A[p+11]=vm;A[p+12]=cx+hx*.44;A[p+13]=cy+hy*.44;C[p+14]=side;A[p+15]=vs;A[p+16]=cx+hx;A[p+17]=cy+hy;C[p+18]=side;A[p+19]=0;p+=20;}
      for(let i=0;i<120;i++)J[ni+i]=b+TONGUE.at[i];nv=b+30;ni+=120;
    },
    // 画面いっぱいなどの四角を、上と下の濃さで塗る
    fill(x0,y0,x1,y1,g0,g1){if(nv+4>MAX){dropped++;return;}const r=ink.ramps[3]||rampOf(ink,3),o=r[RHYTHM_LIGHT_STRIPS[3].n>>1],b=nv;put(x0,y0,o,g0);put(x1,y0,o,g0);put(x0,y1,o,g1);put(x1,y1,o,g1);tri(b,b+1,b+2);tri(b+2,b+1,b+3);},
    get count(){return nv;},
    // 次に送る光のうち、空中の面の下になる所(手前の線の左右 nl・nr・高さ ny → 奥の左右 fl・fr・高さ fy)を gain 倍に濃くする。面を重ねると暗くなるぶんの補い
    veil(nl,nr,ny,fl,fr,fy,gain){const v=under;v[0]=nl;v[1]=nr;v[2]=ny+.5;v[3]=(fl-nl)/Math.min(-1,fy-ny);v[4]=(fr-nr)/Math.min(-1,fy-ny);v[5]=fy;v[6]=gain;},
    // 検査・計測用: 直前までに渡した点の数・塗った広さ(CSS の画素)・入りきらずに描かなかった数
    stats(reset){const r={points,area,dropped};if(reset){points=0;area=0;dropped=0;}return r;},
    flush(){
      if(!ni||host.lost()){nv=ni=0;ns=1;segHide[0]=hides;return;}
      points+=nv;if(typeof window!=='undefined'&&window.__mhHitLightArea)for(let i=0;i<ni;i+=3){const a=I[i]*4,b=I[i+1]*4,c=I[i+2]*4;area+=Math.abs((F[b]-F[a])*(F[c+1]-F[a+1])-(F[c]-F[a])*(F[b+1]-F[a+1]))/2;}
      host.flush();
      // 空中の面は、色を置いた所だけに重ね直される(common.txt の coverAdd)。筆で置いた所も教える。教えないと、ノーツのまわりの四角の中だけ面が乗り、光が四角く切れて見える。三角形30枚ずつ囲む
      if(host.covering&&host.covering()){
        const v=under,k=v[6];if(k>1)for(let p=0,e=nv*4;p<e;p+=4){const y=F[p+1];if(y<=v[2]&&y>=v[5]){const x=F[p],d=y-v[2];if(x>=v[0]+v[3]*d&&x<=v[1]+v[4]*d){const g=F[p+3]*k;F[p+3]=g>1?1:g;}}}
        for(let i=0;i<ni;i+=90){let l=1e9,t=1e9,r=-1e9,b=-1e9;for(let k=i,e=Math.min(ni,i+90);k<e;k++){const p=I[k]*4,x=F[p],y=F[p+1];if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;}host.cover(l*dpr,t*dpr,r*dpr,b*dpr);}}
      under[6]=0;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,sendB(nv),gl.STREAM_DRAW);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,sendI(ni),gl.STREAM_DRAW);
      host.stencil(false);
      const v=host.view(),w=v[0]/dpr,h=v[1]/dpr;if(w!==viewW||h!==viewH){viewW=w;viewH=h;gl.uniform2f(uView,w,h);}
      // 光 … 色 + 下×(1-色)。いくつ重なっても白く飛びきらない / 隠す物 … 色 + 下×(1-隠す濃さ)
      for(let i=0;i<ns;i++){const a=segAt[i],b=i+1<ns?segAt[i+1]:ni;if(b>a){gl.blendFunc(gl.ONE,segHide[i]?gl.ONE_MINUS_SRC_ALPHA:gl.ONE_MINUS_SRC_COLOR);gl.drawElements(gl.TRIANGLES,b-a,gl.UNSIGNED_SHORT,a*2);}}
      nv=ni=0;ns=1;segHide[0]=hides;host.claim(host.resume);
    },
    // 演奏の前に、このシェーダーと2つの重ね方で1回ずつ試し描きする(初めて使った瞬間に止まるのを、演奏の外で済ませる。画面の外なので見えない)
    warm(){nv=ni=0;for(const solid of [1,0]){api.ink(rhythmLightInk('#ffffff','#ffffff',solid));api.beam(1,-9,-9,1,-8,-8,1,1,1);}api.flush();points=area=0;},
    dispose(){try{for(let i=5;i<8;i++)gl.disableVertexAttribArray(i);gl.deleteBuffer(vb);gl.deleteBuffer(ib);gl.deleteProgram(prog);}catch(e){}},
  };
  return api;
};

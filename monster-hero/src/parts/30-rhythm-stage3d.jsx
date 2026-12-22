// ===== 1つの立体の舞台(試作・2026-12-22 社長「更にその上のだんかいのものを作ってみて」→ 案A「1つの立体の舞台」) =====
// 資料: docs/progress/beat/stage3d-2026-12-22/README.md(作り・重さの前後・試し方)。
//
// いまの月蝕は、背景・地上の道・空中の道・判定線・ノーツを平らな絵として重ね、1枚ずつ変形している。
// ここでは、それを全部ノーツの WebGL(GL2D)1枚の中で、1つのカメラから奥行き(深さの記録)つきで描く。
// ・公開の印: localStorage の mh_rhythm_stage3d_proto_v1 が 'on' のときだけ(デバッグ画面で切り替える)。既定は切
// ・WebGL・必要な機能(instancing)が無い、準備に失敗した、途中で WebGL を取り上げられた … いまの描き方へ戻る
// ・見た目だけ。判定・入力・時刻・譜面・保存には触れない。判定線の高さでの位置はいまと同じ(tools/mode/rhythm-stage3d-check.js)
//
// 【1つのカメラ】道の遠近(rhythmProjectionDepth)は画面の高さに比例するので、地上の道は「1点へ向かう平らな面」、
//   空中の面(rhythmSkyLiftRatio)はその上の傾いた平らな面になる。奥行き s(0=消える点・1=画面の下端)を使うと、
//   画面の位置は x = 中央 + X・s、y = 消える点 + Y・s と書ける。カメラが動くときは q = 1 − y/判定線 に比例してずらす
//   (rhythmEclipseProjection と同じ式)。判定線では q=0 なので、どれだけ動いても判定線の位置は変わらない。
const RHYTHM_STAGE3D_KEY='mh_rhythm_stage3d_proto_v1';
const rhythmStage3dPreference=()=>{try{return typeof localStorage!=='undefined'&&['on','mid','low'].includes(localStorage.getItem(RHYTHM_STAGE3D_KEY))?localStorage.getItem(RHYTHM_STAGE3D_KEY):'';}catch{return '';}};
// 重さの段。on=強(細かさ2倍・結晶と粒が多い)/ mid=中(1.5倍・少なめ)/ low=弱(1.5倍・結晶と床の映り込みなし)。
// 演出量「少なめ」は中、「最小」・軽量モードは弱へ、自動で下がる
const rhythmStage3dTier=(pref,settings)=>{const weak=settings.effectAmount==='MINIMAL'||settings.lightweightMode?0:settings.effectAmount==='LOW'?1:2;return Math.min(weak,pref==='low'?0:pref==='mid'?1:2);};
const rhythmStage3dSetPreference=value=>{
  const next=['on','mid','low'].includes(value)?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_STAGE3D_KEY,next);else localStorage.removeItem(RHYTHM_STAGE3D_KEY);}}catch{}
  return next;
};
// 舞台を描いている間、平らな絵の層を隠す。ノーツの板がいちばん奥(背景も描く)になり、字・ライフ・マスモンは今までどおり上に載る
// 板の縦の高さの案(比べる試作・デバッグだけ)。社長「ノーツが太すぎる気がする」→「もっと細く」(2026-12-22)で、既定はいまの月蝕の65%。
// ground/sky=いまの板の高さに対する倍率・far=遠くで薄くする強さ・edge=縁の線の太さpx・gain=まわりの光の強さ(細くした分を光で助ける)・old=最初の試作の塗りと影
const RHYTHM_STAGE3D_THICK_KEY='mh_rhythm_stage3d_thick_proto';
const RHYTHM_STAGE3D_THICK=Object.freeze({
  first:Object.freeze({ground:1.62,sky:1,far:0,old:true}),
  mid:Object.freeze({ground:1.134,sky:.7,far:.45}),
  now:Object.freeze({ground:1,sky:1,far:.45}),
  p80:Object.freeze({ground:.80,sky:.80,far:.38,edge:.90,gain:1.25}),
  p65:Object.freeze({ground:.65,sky:.65,far:.30,edge:.75,gain:1.55}),
  p50:Object.freeze({ground:.50,sky:.50,far:.20,edge:.62,gain:1.95}),
});
const rhythmStage3dThick=()=>{try{const v=localStorage.getItem(RHYTHM_STAGE3D_THICK_KEY);return RHYTHM_STAGE3D_THICK[v]||RHYTHM_STAGE3D_THICK.p65;}catch{return RHYTHM_STAGE3D_THICK.p65;}};
const rhythmStage3dSetThick=v=>{try{if(RHYTHM_STAGE3D_THICK[v]&&v!=='p65')localStorage.setItem(RHYTHM_STAGE3D_THICK_KEY,v);else localStorage.removeItem(RHYTHM_STAGE3D_THICK_KEY);}catch{}return rhythmStage3dThickName();};
const rhythmStage3dThickName=()=>{const t=rhythmStage3dThick();return Object.keys(RHYTHM_STAGE3D_THICK).find(k=>RHYTHM_STAGE3D_THICK[k]===t);};
// コンボの箱の「COMBO」と「ALL MARVELOUS」などの字。舞台では板へ描いて、ノーツの後ろに置く。
// 字の大きさ・色は画面の部品から読み、変わったときだけ小さな絵に焼く
const RHYTHM_STAGE3D_LABELS=(()=>{
  let key='',made=[];
  const paint=(el,text,rect,dpr)=>{
    const cs=getComputedStyle(el),R=RHYTHM_VIEW_ROTATION.rectOf(el),fs=parseFloat(cs.fontSize)||10,ls=parseFloat(cs.letterSpacing)||0,pad=8;
    const w=R.width+pad*2,h=R.height+pad*2+8,c=document.createElement('canvas');c.width=Math.ceil(w*dpr);c.height=Math.ceil(h*dpr);
    const g=c.getContext('2d');g.scale(dpr,dpr);g.font=`${cs.fontWeight} ${fs}px ${cs.fontFamily}`;g.textBaseline='middle';
    const chars=[...text],sizes=chars.map(ch=>g.measureText(ch).width+ls),total=sizes.reduce((a,b)=>a+b,0);
    let x=pad+Math.max(0,(R.width-total)/2);const y=pad+fs*.52;
    const stops=(cs.backgroundImage.match(/rgba?\([^)]*\)/g)||[]);let fill=cs.color;
    if(stops.length>1){fill=g.createLinearGradient(pad,0,pad+R.width,0);stops.forEach((v,i)=>fill.addColorStop(i/(stops.length-1),v));}
    g.shadowColor='rgba(2,6,23,.92)';g.shadowBlur=3*dpr;g.shadowOffsetY=dpr;g.fillStyle=fill;
    chars.forEach((ch,i)=>{g.fillText(ch,x,y);x+=sizes[i];});
    const bar=getComputedStyle(el,'::after'),bw=parseFloat(bar.width);
    if(bar.content!=='none'&&bw>4){g.fillRect(pad+(R.width-bw)/2,pad+fs+4,bw,3);}
    return {c,x:R.left-rect.left-pad,y:R.top-rect.top-pad,w,h};
  };
  return {
    draw(box,ctx,dpr,rect){
      if(!box?.isConnected){key='';made=[];return;}
      const next=[box.dataset.comboTier,box.dataset.comboStatus,box.dataset.comboPos,box.offsetWidth,rect.width,rect.height,dpr].join('|');
      if(next!==key){key=next;made=[];
        for(const [sel,text] of [['[data-rhythm-combo-label]','COMBO'],['[data-rhythm-combo-status-mark]',box.dataset.comboStatus==='AM'?'ALL MARVELOUS':'FULL COMBO']]){const el=box.querySelector(sel);if(el)try{made.push(paint(el,text,rect,dpr));}catch(e){}}
        made.alpha=Number(getComputedStyle(box).opacity);if(!Number.isFinite(made.alpha))made.alpha=1;}
      ctx.globalAlpha=made.alpha;for(const m of made)ctx.drawImage(m.c,m.x,m.y,m.w,m.h);ctx.globalAlpha=1;
    },
  };
})();
const RHYTHM_STAGE3D_CSS=`
[data-rhythm-stage3d] [data-rhythm-note-canvas]{z-index:0!important;transform:none!important}
[data-rhythm-stage3d] :is([data-rhythm-lane-svg],[data-rhythm-lane-cover],[data-rhythm-lane-press-layer],[data-rhythm-judgment-band],[data-rhythm-hit-layer]){display:none!important}
[data-rhythm-stage3d] [data-rhythm-judgment-line]::before,[data-rhythm-stage3d] [data-rhythm-judgment-line]::after{content:none!important}
[data-rhythm-stage3d="hud"] [data-rhythm-combo-box]{visibility:hidden!important}
`;
const rhythmCreateStage3d=(gl,host)=>{
  const inst=gl.getExtension('ANGLE_instanced_arrays');
  if(!inst||RHYTHM_PROJECTION_CURVE!==1)return null;
  // 重さの切り分け用(測る道具だけが入れる)。ふだんは空
  const skip=String((typeof window!=='undefined'&&window.__mhStage3dSkip)||'');
  const LIGHTS=6,RIBBON_STRIDE=11,SLAB_STRIDE=16,LANES=RHYTHM_LANE_COUNT;
  // ── どのシェーダーも同じ行列・同じカメラを通す ──
  //   uCam … (ずれX, ずれY, 奥行きの動き, 1/判定線の高さpx)  uView … (幅, 高さ, 傾き, 奥の縮み)  uRoad … (道の幅の倍率, 空中の持ち上げpx/地上y, 上がり方B=1, 判定線px)
  //   place(x, 地上のy, 持ち上げ) … 画面の位置を出す。深さは地上の y だけで決まる(手前ほど小さい)
  const CAMERA='uniform vec4 uCam;uniform vec4 uView;uniform vec4 uRoad;'+
    'float scaleAt(float y){return max(0.004,uView.w+(1.0-uView.w)*y/uView.y);}'+
    'float liftAt(float y){return uRoad.z>0.5?uRoad.y*scaleAt(max(0.0,y)):uRoad.y*max(0.0,y);}'+
    'vec3 screenAt(float x,float y,float lift){float q=clamp(1.0-y*uCam.w,-2.3,1.08);float w=1.0+uCam.z*q;'+
    'vec2 p=vec2(x+uCam.x*q,y-lift+uCam.y*q)/w;p.y+=uView.z*(p.x-uView.x*0.5);return vec3(p,w);}'+
    'vec4 place(float x,float y,float lift,float bias){vec3 p=screenAt(x,y,lift);vec2 c=p.xy/uView.xy*2.0-1.0;return vec4(c.x,-c.y,clamp(0.92-scaleAt(y)*1.05-bias,-0.99,0.99),1.0);}';
  const PRECISION='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
  // 叩いた光。xyz=(レーン 0〜6, 奥行きの深さ 1/s, 高さ 0〜1) w=強さ
  const LIGHT_UNIFORMS='uniform vec4 uL['+LIGHTS+'];uniform vec3 uLc['+LIGHTS+'];';

  const LIT_FN=
    // uRun=(拍の光の先頭の奥行き(深さの対数), 強さ, 節目の波の先頭, 節目の波の強さ)
    'float runAt(float z,float head){float d=z-head;return d<0.0?exp(d*9.0):exp(-d*2.6);}'+
    // 叩いた光が面に落ちる強さ。レーンの横の距離と、奥行き(深さの対数)の距離で弱まる。奥へ伸びる照り返しの筋も足す
    'vec3 lit(vec3 at,float gloss){vec3 sum=vec3(0.0);for(int i=0;i<'+LIGHTS+';i++){float k=uL[i].w;if(k>0.004){float dx=at.x-uL[i].x;float dz=(at.y-log(uL[i].y))*4.2;float dh=(at.z-uL[i].z)*1.5;'+
    'float near=1.0/(1.0+dx*dx*1.7+dz*dz*1.4+dh*dh*1.2);float streak=exp(-dx*dx*2.6)*exp(-abs(dz)*0.75)*gloss;sum+=uLc[i]*k*(near*near*0.75+streak*0.40);}}'+
    'return sum/(1.0+0.75*max(sum.r,max(sum.g,sum.b)));}';

  // ── 背景(ぽっけの玉なしの絵) ──
  //   aPos=(画面の割合 x, 画面の割合 y)  aShade=上下の影(いまの [data-eclipse-backdrop]::after と同じ色・同じ位置。絵の外側5%ずつを含む高さで決める)
  const BG_VS='attribute vec2 aPos;attribute vec4 aShade;uniform vec4 uUvX;uniform vec4 uUvY;varying vec2 vUv;varying vec4 vShade;varying float vUp;'+
    'void main(){vUp=1.0-aPos.y;vShade=aShade;vUv=vec2(dot(uUvX.xyz,vec3(aPos,1.0)),dot(uUvY.xyz,vec3(aPos,1.0)));gl_Position=vec4(aPos.x*2.0-1.0,1.0-aPos.y*2.0,0.999,1.0);}';
  // uMood=(盛り上がり, 時刻, 拍の光, 縦横比)。サビでは空が明るい紫〜桃へ寄る
  const BG_FS=PRECISION+'varying vec2 vUv;varying vec4 vShade;varying float vUp;uniform sampler2D uTex;uniform vec4 uGlow;uniform vec4 uMood;'+
    'void main(){vec3 c=texture2D(uTex,vUv).rgb;c=c*(1.0-vShade.a)+vShade.rgb;c+=uGlow.rgb*(uGlow.a*vUp*0.5);c*=0.86;'+
    'if(uMood.x>0.01)c+=c*(vec3(0.22,0.05,0.26)+c*vec3(0.24,0.10,0.22))*uMood.x;gl_FragColor=vec4(c,1.0);}';

  // ── 手前の床。画面でいちばん広い面なので専用にして、光・色の移り変わりは全部頂点で計算する ──
  const FLOOR_VS='attribute vec4 aAt;attribute vec2 aKind;'+CAMERA+LIGHT_UNIFORMS+'uniform vec4 uRun;uniform vec4 uMood;uniform vec4 uBand;uniform vec4 uLine;varying vec3 vBase;varying vec3 vSeam;varying vec3 vAt;varying vec3 vSky;'+
    LIT_FN+
    'void main(){float y=aAt.y*uView.y;float g=min(1.0,aAt.y);float s=scaleAt(y)*uRoad.x;float zl=log(1.0/s);float lane=aAt.x;'+
    'vec3 b=vec3(0.129,0.100,0.258);vec3 d=vec3(0.075,0.059,0.188);vec3 e=vec3(0.047,0.039,0.133);vec3 c=g<0.78?mix(b,d,clamp((g-0.28)/0.5,0.0,1.0)):mix(d,e,(g-0.78)/0.22);c+=vec3(0.67,0.67,1.0)*0.026;'+
    'c=mix(c,vec3(0.44,0.33,0.72),exp(-aAt.y*8.5)*0.50*(1.0+uMood.x*0.4));'+
    'float beat=runAt(zl,uRun.x)*uRun.y;float wave=runAt(zl,uRun.z)*uRun.w;c+=vec3(0.42,0.62,1.0)*beat*0.10+vec3(1.0,0.80,0.42)*wave*0.30;vSeam=vec3(0.42,0.62,1.0)*beat*0.34+vec3(1.0,0.80,0.42)*wave*0.5;'+
    'float by=(aAt.y-uBand.x)/max(0.001,uBand.y);if(by>0.0&&by<1.0){float m=uBand.z;float t=by<m?by/m:(1.0-by)/(1.0-m);c+=mix(vec3(0.404,0.91,0.976)*0.10,vec3(0.851,0.275,0.937)*0.17,t)*smoothstep(0.0,0.5,t);}'+
    'float dl=max(0.0,1.0-abs(aAt.y-uLine.x)*uView.y/26.0);c+=vec3(1.0,0.72,0.33)*0.40*dl*dl;'+
    'c+=vec3(0.20,0.80,1.0)*exp(-max(0.0,lane)*2.6)*0.30+vec3(1.0,0.34,0.72)*exp(-max(0.0,'+LANES+'.0-lane)*2.6)*0.30;c+=lit(vec3(lane,zl,0.0),1.0)*0.46;'+
    'vBase=c;vSky=vec3(0.5+(lane/'+LANES+'.0-0.5)*(0.30+0.55*s),0.10+0.80*g,(0.35+0.65*(1.0-g))*(1.0+uMood.x*0.8));'+
    'vec3 p=screenAt(uView.x*(0.5+(lane/'+LANES+'.0-0.5)*s),y,0.0);float w=p.z/s;vec2 q=p.xy/uView.xy*2.0-1.0;vAt=vec3(lane,1.0/s,uView.x/'+LANES+'.0);gl_Position=vec4(q.x*w,-q.y*w,clamp(0.926-scaleAt(y)*1.05,-0.99,0.99)*w,w);}';
  const FLOOR_FS=PRECISION+'varying vec3 vBase;varying vec3 vSeam;varying vec3 vAt;varying vec3 vSky;uniform float uWet;uniform sampler2D uSky;'+
    'void main(){float unit=vAt.z/vAt.y;float lane=vAt.x;vec3 c=vBase;if(uWet>0.0){vec3 k=texture2D(uSky,vSky.xy).rgb;c+=k*k*(uWet*vSky.z);}'+
    'float near=abs(lane-floor(lane+0.5))*unit;float el=min(lane,'+LANES+'.0-lane)*unit;if(near<7.2){float m=1.0-near*0.14;c+=vSeam*(m*m);}'+
    'if(el<0.22*unit+3.5){vec3 en=lane<3.0?vec3(0.33,0.93,1.0):vec3(1.0,0.45,0.80);c=mix(c,en,clamp(2.6-abs(el-1.0),0.0,1.0)*0.95);c=mix(c,vec3(1.0),clamp(1.25-abs(el-1.4),0.0,1.0)*0.9);c=mix(c,vec3(1.0,0.86,0.58),clamp(1.05-abs(el-0.155*unit),0.0,1.0)*0.75);}'+
    'else c=mix(c,vec3(0.816,0.796,1.0),clamp(1.075-near,0.0,1.0)*0.40);gl_FragColor=vec4(c,1.0);}';

  // ── 道・空中の面・縁(同じシェーダー。aKind で塗り分ける) ──
  //   aAt=(レーンの境目, 地上の y の割合, 持ち上げの割合(空中の面=1), 高さ(レーンの幅を1とした立ち上がり))  aKind=(種類, 断面の位置0〜1)
  const ROAD_VS='attribute vec4 aAt;attribute vec2 aKind;'+CAMERA+LIGHT_UNIFORMS+'uniform vec4 uRun;uniform vec4 uMood;'+
    'varying vec4 vW;varying vec2 vKind;varying float vY;varying vec4 vGlow;varying vec4 vMix;'+
    LIT_FN+
    'void main(){float zl=log(1.0/(scaleAt(aAt.y*uView.y)*uRoad.x));vGlow=vec4(lit(vec3(aAt.x,zl,aAt.z),1.0),runAt(zl,uRun.x)*uRun.y);'+
    // vMix=(節目の波, 奥の霞み, 左の縁のにじみ, 右の縁のにじみ)
    'vMix=vec4(runAt(zl,uRun.z)*uRun.w,exp(-aAt.y*8.5)*0.50*(1.0+uMood.x*0.4),exp(-max(0.0,aAt.x)*2.6)*0.30,exp(-max(0.0,'+LANES+'.0-aAt.x)*2.6)*0.30);'+
    'float y=aAt.y*uView.y;float s=scaleAt(y)*uRoad.x;float x=uView.x*(0.5+(aAt.x/'+LANES+'.0-0.5)*s);'+
    'float unit=uView.x*s/'+LANES+'.0;float lift=liftAt(y)*aAt.z+unit*aAt.w;vec3 p=screenAt(x,y,lift);'+
    // 奥行きの正しい補間のため、w に実際の深さ(1/s)を渡す
    'float w=p.z/s;vec2 c=p.xy/uView.xy*2.0-1.0;float z=clamp(0.92-scaleAt(y)*1.05+(aAt.z>0.5?0.002:0.006),-0.99,0.99);'+
    'vW=vec4(aAt.x,1.0/s,aAt.z,p.y/uView.y);vKind=aKind;vY=aAt.y;gl_Position=vec4(c.x*w,-c.y*w,z*w,w);}';
  const ROAD_FS=PRECISION+'varying vec4 vW;varying vec2 vKind;varying float vY;varying vec4 vGlow;varying vec4 vMix;uniform vec4 uView;uniform vec4 uRoad;uniform vec4 uBand;'+
    'uniform vec4 uLine;uniform float uWet;uniform sampler2D uSky;uniform vec4 uMood;'+
    'float hair(float d,float w){return clamp(0.5+w*0.5-d,0.0,1.0);}'+
    'void main(){float lane=vW.x;float s=1.0/vW.y;float unit=uView.x*s/'+LANES+'.0;float y=vY;vec4 c;'+
    // 奥のぼかし(いまの道のマスクと同じ割合)
    'float fade=y<0.13?y/0.13*0.467:mix(0.467,1.0,clamp((y-0.13)/0.15,0.0,1.0));'+
    'if(vKind.x<0.5){'+
    // 0 地上の道
    'vec3 a=vec3(0.286,0.204,0.443);vec3 b=vec3(0.161,0.125,0.322);vec3 d=vec3(0.075,0.059,0.188);vec3 e=vec3(0.047,0.039,0.133);'+
    'float g=min(1.0,y);c=g<0.28?mix(vec4(a*0.8,0.62),vec4(b*0.8,1.0),g/0.28):g<0.78?mix(vec4(b*0.8,1.0),vec4(d,1.0),(g-0.28)/0.5):mix(vec4(d,1.0),vec4(e,1.0),(g-0.78)/0.22);'+
    'float odd=step(1.0,mod(lane,2.0));c.rgb+=vec3(0.67,0.67,1.0)*(0.020+0.012*odd);'+
    // 床のつや。奥へ向かう細い反射(背景の空の色を映す)。レーンごとに少しだけ明るさが変わる
    // 床は磨いたガラス。消える点を境に、空の絵を上下逆に映す(ぼかした小さな絵を1回だけ読む)。真下ほど映らず、奥ほどよく映る
    'if(uWet>0.0){vec2 uv=vec2(0.5+(lane/'+LANES+'.0-0.5)*(0.30+0.55*s),0.10+0.80*g);vec3 sky=texture2D(uSky,uv).rgb;c.rgb+=sky*sky*uWet*(0.35+0.65*(1.0-g))*(1.0+uMood.x*0.8);}'+
    'c.rgb=mix(c.rgb,vec3(0.44,0.33,0.72),vMix.y);'+
    // 拍に合わせて、レーンの境目と床を奥から手前へ走る光
    'float beat=vGlow.w;float wave=vMix.x;float seam=max(0.0,1.0-abs(lane-floor(lane+0.5))*unit*0.14);seam*=seam;c.rgb+=vec3(0.42,0.62,1.0)*beat*(0.10+0.34*seam)+vec3(1.0,0.80,0.42)*wave*(0.30+0.5*seam);'+
    'float near=abs(lane-floor(lane+0.5))*unit;float inner=step(0.4,lane)*step(lane,'+(LANES-.4).toFixed(1)+');c.rgb=mix(c.rgb,vec3(0.816,0.796,1.0),hair(near,1.15)*0.40*inner);'+
    // 判定の帯(GOOD の幅)と、判定線のまわりの金の光
    'float by=(y-uBand.x)/max(0.001,uBand.y);if(by>0.0&&by<1.0){float m=uBand.z;float t=by<m?by/m:(1.0-by)/(1.0-m);c.rgb+=mix(vec3(0.404,0.91,0.976)*0.10,vec3(0.851,0.275,0.937)*0.17,t)*smoothstep(0.0,0.5,t);}'+
    'float dl=(y-uLine.x)*uView.y;c.rgb+=vec3(1.0,0.72,0.33)*0.40*max(0.0,1.0-abs(dl)/26.0)*max(0.0,1.0-abs(dl)/26.0);'+
    'c.rgb+=vec3(0.20,0.80,1.0)*vMix.z+vec3(1.0,0.34,0.72)*vMix.w;'+
    'float el=min(lane,'+LANES+'.0-lane)*unit;vec3 en=lane<3.0?vec3(0.33,0.93,1.0):vec3(1.0,0.45,0.80);c.rgb=mix(c.rgb,en,hair(abs(el-1.0),4.2)*0.95);c.rgb=mix(c.rgb,vec3(1.0),hair(abs(el-1.4),1.5)*0.9);c.rgb=mix(c.rgb,vec3(1.0,0.86,0.58),hair(abs(el-0.155*unit),1.1)*0.75);'+
    'c.rgb+=vGlow.rgb*0.46;c.a*=fade;}'+
    'else if(vKind.x<1.5){'+
    // 1 地上の縁の壁(左=青・右=桃)。内側の面・上の面・外側の面で明るさが違う
    'vec3 neon=lane<3.0?vec3(0.33,0.918,1.0):vec3(1.0,0.455,0.804);float t=vKind.y;vec3 n=t<1.0?mix(neon*0.65,neon*1.2,t):t<2.0?mix(neon*1.1,neon*0.40+vec3(0.10),smoothstep(0.0,0.5,t-1.0)):mix(neon*0.34+vec3(0.06),vec3(0.03,0.03,0.12),pow(t-2.0,0.4));'+
    'float seam=abs(fract(vW.y*0.55)-0.5);if(t>0.9&&t<2.05)n=mix(n,vec3(1.0,0.93,0.73),smoothstep(0.47,0.495,seam)*0.8);'+
    'n+=(vec3(0.9)+neon*0.6)*vGlow.w*0.75*step(t,2.4)+vec3(1.0,0.86,0.5)*vMix.x;n*=1.0+uMood.x*0.28;'+
    'n+=vGlow.rgb*1.0;float al=t<2.0?1.0:mix(0.92,0.0,smoothstep(2.45,3.0,t));c=vec4(n,al*mix(fade,1.0,0.35));}'+
    'else if(vKind.x<2.5){'+
    // 2 空中のガラスの面
    'float g=clamp(y/uLine.x,0.0,1.0);c=g<0.55?vec4(0.063,0.24,0.44,0.13*g/0.55):g<0.91?mix(vec4(0.055,0.259,0.431,0.13),vec4(0.129,0.584,0.749,0.16),(g-0.55)/0.36):mix(vec4(0.129,0.584,0.749,0.16),vec4(0.478,0.949,1.0,0.31),(g-0.91)/0.09);'+
    'float near=abs(lane-floor(lane+0.5))*unit;float h=hair(near,1.0)*0.26;c=mix(c,vec4(0.549,0.929,1.0,1.0),h);'+
    'float ae=min(lane,'+LANES+'.0-lane)*unit;float al=hair(abs(ae-1.2),3.0);c=mix(c,vec4(0.40,0.92,1.0,1.0),al*0.9);c=mix(c,vec4(1.0),hair(abs(ae-1.2),1.2)*0.85);'+
    // ガラスの斜めの映り込み。カメラが動くと面の上をすべる
    'float gf=abs(fract(lane*0.17+vW.y*0.16+uRoad.w)-0.5);float gl=max(0.0,1.0-gf*11.0);c.rgb+=vec3(0.7,0.95,1.0)*gl*0.10;c.a+=gl*0.05;'+
    'c.rgb+=vec3(0.55,0.95,1.0)*vGlow.w*0.16*step(0.05,g);vec3 L=vGlow.rgb;c.rgb+=L*0.45;c.a=min(1.0,c.a+max(L.r,max(L.g,L.b))*0.16);c.a*=clamp(g*3.4,0.0,1.0);}'+
    'else{'+
    // 3 空中の面の縁(厚みのある側面と、光る上の角)
    'float g=clamp(y/uLine.x,0.0,1.0);float t=vKind.y;vec3 n=t<1.0?mix(vec3(0.40,0.86,1.0),vec3(0.92,1.0,1.0),t):mix(vec3(0.10,0.42,0.60),vec3(0.02,0.08,0.18),t-1.0);'+
    'float al=t<1.0?0.15+0.85*pow(t,3.0):mix(0.85,0.0,t-1.0);n+=vGlow.rgb*0.5;c=vec4(n,al*clamp(g*3.0,0.0,1.0));}'+
    'c.rgb=min(c.rgb,vec3(1.0));gl_FragColor=vec4(c.rgb*c.a,c.a);}';

  // ── 厚みのある板(ノーツ・終わりの横棒・判定線)。1つの形を1回の命令でまとめて置く ──
  //   aBase=(左右の角, 前後の角, 高さ 0〜1, 角の落とし方)  aNrm=面の向き
  //   aI0=(中心x, 地上のy, 半分の幅, 持ち上げpx)  aI1=(画面での全体の高さpx, 厚みの割合, 光り, 種類)  aI2=上の色と濃さ  aI3=横の色と押している印
  const SLAB_VS='uniform float uGrow;attribute vec4 aBase;attribute vec3 aNrm;attribute vec4 aI0;attribute vec4 aI1;attribute vec4 aI2;attribute vec4 aI3;'+CAMERA+LIGHT_UNIFORMS+
    'varying vec3 vN;varying vec4 vTop;varying vec4 vSide;varying vec4 vAt;varying vec3 vLit;varying float vSh;'+
    'void main(){vSh=aI1.w;float H=aI1.x;float T=H*aI1.y;float D=H-T;float cut=min(D*0.42,aI0.z*0.5);'+
    // 板は1つの固い物なので、持ち上げは板全体で同じ(空中の面の傾きを前後に掛けると、板が上へずれる)
    // 画面での外枠(上の面の奥の辺〜前の面の下の辺)の真ん中が、いまのノーツの中心と同じ高さになるように置く
    'float front=aI0.y+H*0.5;float dz=D*(aBase.y*0.5+0.5);if(aBase.y>0.0)dz-=0.0;dz+=aBase.w>0.5?-sign(aBase.y)*D*0.26:0.0;'+
    'float y=front-dz;float k=scaleAt(y)/scaleAt(aI0.y);float half_=aI0.z-(aBase.w>0.5?0.0:cut);if(aBase.w>1.5)half_=max(0.0,half_-1.6);'+
    'half_+=uGrow;y-=uGrow*sign(aBase.y)*0.55;float kx=mix(1.0,k,0.30);float x=uView.x*0.5+(aI0.x-uView.x*0.5)*kx+aBase.x*half_*kx;float lift=aI0.w+T*aBase.z+uGrow*(aBase.z*1.9-0.95);'+
    'vN=aNrm;vTop=aI2;vSide=aI3;vAt=vec4(aBase.x*half_,aBase.y,aBase.z,aI0.z);'+
    'float lane=((aI0.x+aBase.x*half_)/uView.x-0.5)/(scaleAt(aI0.y)*uRoad.x)*'+LANES+'.0+'+(LANES/2).toFixed(1)+';float deep=1.0/(scaleAt(y)*uRoad.x);float high=aI0.w>1.0?1.0:0.0;'+
    'vec3 sum=vec3(0.0);for(int i=0;i<'+LIGHTS+';i++){float dx=lane-uL[i].x;float dz2=log(deep/uL[i].y)*4.2;float dh=(high-uL[i].z)*1.5;sum+=uLc[i]*uL[i].w/(1.0+dx*dx*1.7+dz2*dz2*1.4+dh*dh*1.2);}vLit=sum;'+
    'gl_Position=place(x,y,lift,0.004+aBase.z*0.002+(aI0.w>1.0?0.006:0.0));}';
  const SLAB_FS=PRECISION+'uniform float uGrow;uniform float uOld;varying vec3 vN;varying vec4 vTop;varying vec4 vSide;varying vec4 vAt;varying vec3 vLit;varying float vSh;'+
    'void main(){if(uGrow>0.0){gl_FragColor=vec4(mix(vec3(1.0),vTop.rgb,0.10)*vTop.a*vSh,vTop.a*vSh);return;}vec3 n=normalize(vN);float up=clamp(n.y,0.0,1.0);float front=clamp(n.z,0.0,1.0);'+
    // 光は上の手前から。上の面が明るく、前の面は濃い色、左右の面はさらに暗い
    'vec3 top=mix(vTop.rgb*0.92,vec3(1.0),0.06+0.56*smoothstep(0.15,0.80,vAt.y));'+
    'if(uOld<0.5&&vSh>0.0){float gl=fract(vAt.x*0.0105+0.31);float facet=step(0.10,gl)*step(gl,0.26)*0.17;top=vTop.rgb*mix(0.80,0.50,smoothstep(-0.9,0.35,vAt.y))+vec3(1.0)*facet*(0.5+0.5*vAt.y)+mix(vTop.rgb,vec3(1.0),0.72)*smoothstep(0.52,0.86,vAt.y)*0.75;}'+
    'vec3 side=vSide.rgb*(0.42+0.50*front)*(0.72+0.5*vAt.z);vec3 c=mix(side,top,smoothstep(0.45,0.9,up));'+
    'float bevel=(1.0-smoothstep(0.0,0.35,abs(up-0.62)));c=mix(c,vec3(1.0),bevel*0.85);'+
    'float edge=smoothstep(vAt.w-3.4,vAt.w-1.6,abs(vAt.x));c=mix(c,vec3(1.0),edge*0.55*step(0.3,up));'+
    'float gloss=smoothstep(0.05,0.0,abs(fract(vAt.x*0.012+vTop.r*0.3+vAt.y*0.10)-0.5)-0.03)*up;c+=vec3(1.0)*gloss*0.20*uOld;'+
    // 真ん中の宝石の印(どの種類でも、板の中心=押す所が分かる)
    'float jw=abs(vAt.x)/7.5+abs(vAt.y+0.05)/0.78;c=mix(c,vTop.rgb*0.25,step(0.5,up)*smoothstep(1.35,1.15,jw)*step(0.001,vSh));c=mix(c,vec3(1.0),step(0.5,up)*smoothstep(1.0,0.80,jw)*step(0.001,vSh));'+
    'c+=vLit*(0.25+0.45*up);c=mix(c,vec3(1.0),vSide.a*0.42);gl_FragColor=vec4(min(c,vec3(1.0))*vTop.a,vTop.a);}';
  // 板のまわりの光(足し算)。板の並びをそのまま使い、床に寝た楕円の光を置く
  const HALO_VS='attribute vec4 aBase;attribute vec4 aI0;attribute vec4 aI1;attribute vec4 aI2;attribute vec4 aI3;'+CAMERA+'varying vec2 vP;varying vec4 vC;varying float vA;varying float vK;varying vec4 vHalf;varying vec3 vEdge;varying vec2 vPx;varying vec3 vSkew;'+
    'uniform float uOld;uniform float uEdgeW;void main(){float pad=uOld>0.5?aI1.x*1.35:max(6.0,aI1.x*0.80);vK=aI1.w*aI2.a;vHalf=vec4(aI0.z,aI1.x*0.5,pad,aI2.a);vEdge=mix(aI2.rgb,vec3(1.0),aI1.w>0.0?(uOld>0.5?0.90:uEdgeW):0.35);vPx=vec2(aBase.x*(aI0.z+pad),aBase.y*pad);float dk=0.30*(1.0-uView.w)/(uView.y*scaleAt(aI0.y));vSkew=vec3(dk,(aI0.x-uView.x*0.5)*dk,aI1.x*aI1.y);float y=aI0.y+aBase.y*pad;float x=aI0.x+aBase.x*(aI0.z+pad);float k=1.0;'+
    'vP=vec2(aBase.x*(aI0.z+pad)/pad,aBase.y);vA=aI0.z/pad;vC=vec4(aI3.rgb,aI1.z*aI2.a*(0.45+0.95*scaleAt(aI0.y)));gl_Position=place(x,y,aI0.w*k,0.003);}';
  const HALO_FS=PRECISION+'uniform float uDpr;uniform float uOld;uniform float uEdge;varying vec2 vP;varying vec4 vC;varying float vA;varying float vK;varying vec4 vHalf;varying vec3 vEdge;varying vec2 vPx;varying vec3 vSkew;void main(){float dx=max(0.0,abs(vP.x)-vA);float d=length(vec2(dx,vP.y));float a=max(0.0,1.0-d);vec4 o=vec4(vC.rgb*vC.a*a*a,min(uOld>0.5?0.50:0.24,a*(uOld>0.5?1.1:0.42))*vK);'+
    'float g=vK>0.0?(uOld>0.5?1.45:uEdge):0.55;float rad=min(vHalf.y*0.62,vHalf.x*0.5);float gy=min(vPx.y+vSkew.z,vHalf.y);vec2 q=abs(vec2(vPx.x-vSkew.y*gy,vPx.y))-vec2(vHalf.x*(1.0+vSkew.x*gy)+g,vHalf.y+g)+rad+g*0.5;float sd=length(max(q,0.0))+min(max(q.x,q.y),0.0)-rad-g*0.5;float e=clamp(0.5-sd*uDpr,0.0,1.0)*vHalf.w;gl_FragColor=o*(1.0-e)+vec4(vEdge*e,e);}';

  // ── 光の帯(スライド・ホールド) ──
  //   aA=(速さの表の位置, 時刻, 中心のレーン, 半分の幅)  aB=(高さ, 空中の色の割合, 左右±1, 断面 0=上の角 1=下の角)  aC=(中心の曲がり, 高さの傾き, 使わない)
  const RIBBON_VS='attribute vec4 aA;attribute vec4 aB;attribute vec3 aC;'+CAMERA+LIGHT_UNIFORMS+
    'uniform vec4 uGo;uniform vec4 uGo2;uniform vec2 uSize;varying vec4 vA;varying vec4 vB;varying vec3 vN;varying vec3 vLit;varying float vY;'+
    'float travelP(float p){float f=uGo2.x;float k=1.0/f;if(p<0.0)return p*(k-1.0)/(k*k)/(1.0-f);if(p>1.0)return 1.0+(p-1.0)*(k-1.0)/(1.0-f);return (1.0/(k-(k-1.0)*p)-f)/(1.0-f);}'+
    'void main(){float y=uGo.y+travelP(1.0-(aA.x-uGo.x)*uGo2.y)*uGo.z+uGo2.z;float s=scaleAt(min(y,uView.y))*uRoad.x;float unit=uView.x*s/'+LANES+'.0;'+
    'float half_=max(aA.w*uSize.x*unit,uSize.y)+0.6;float x=uView.x*0.5+(aA.z-'+(LANES/2).toFixed(1)+')*unit+aB.z*half_;'+
    // 厚みは下へ付ける(上の面の高さはいまの帯と同じ)。床に着いた所では床より下へ出さない
    'float air=liftAt(min(y,uView.y))*aB.x;float thick=min(air,unit*0.13)*aB.w;'+
    'vA=vec4(aB.z*half_,half_,aA.y-uGo.w,unit);vB=vec4(aB.y,aB.w,aB.x,0.0);vN=normalize(vec3(-aC.x*0.9,1.0,-aC.y*1.5));vY=y/uView.y;'+
    'float deep=1.0/s;vec3 sum=vec3(0.0);for(int i=0;i<'+LIGHTS+';i++){float dx=aA.z-uL[i].x;float dz=log(deep/uL[i].y)*4.2;float dh=(aB.x-uL[i].z)*1.5;sum+=uLc[i]*uL[i].w/(1.0+dx*dx*1.4+dz*dz*0.9+dh*dh*1.2);}vLit=sum;'+
    'if(y<-uView.y)gl_Position=vec4(2.0,2.0,2.0,1.0);else gl_Position=place(x,y,air-thick,0.001+(aB.w>0.5?-0.0005:0.0));}';
  const RIBBON_FS=PRECISION+'varying vec4 vA;varying vec4 vB;varying vec3 vN;varying vec3 vLit;varying float vY;uniform vec4 uGround;uniform vec4 uAir;uniform vec4 uState;uniform float uTime;'+
    'void main(){if(vA.z<0.0)discard;float k=vB.x;vec4 c=mix(uGround,uAir,k);float in_=vA.y-abs(vA.x);float side=vB.y;'+
    // 帯の傾きで明るさが変わる。流れる光のうねり(位置は動かさない)
    'vec3 n=normalize(vN);float d=clamp(dot(n,normalize(vec3(-0.35,0.86,0.42))),0.0,1.0);float wave=0.5+0.5*sin(vA.z*0.011+uTime*0.0052+vA.x/max(1.0,vA.w)*1.7);'+
    'vec3 col=c.rgb*c.rgb*0.55+c.rgb*(0.22+0.52*d)+c.rgb*0.22*wave*wave;float x=vA.x/max(0.5,vA.y);'+
    'col+=vec3(1.0)*0.13*smoothstep(0.22,0.0,abs(x+0.55));col*=1.0-0.30*smoothstep(0.35,1.0,x)*(1.0-k*0.4);float a=c.a;'+
    // 縁の光(幅は画面で一定)と、空中の白い芯
    'float rim=clamp(2.7-in_,0.0,1.0);col=mix(col,mix(vec3(0.80,0.90,1.0),vec3(1.0,0.93,0.98),k),rim*0.85);a=max(a,rim*0.95);'+
    'float core=clamp(uState.y-abs(vA.x),0.0,1.0)*k;col=mix(col,vec3(1.0),core*0.9);a=max(a,core*0.95);'+
    // 側面(厚み)は濃い色から下の光る縁へ
    'if(side>0.001){vec3 under=c.rgb*(0.30+0.32*side);col=mix(col,under,step(0.02,side));col=mix(col,c.rgb*1.25,smoothstep(0.80,1.0,side));a=0.92;}'+
    'float flow=pow(0.5+0.5*sin(vA.z*0.0235-uTime*0.0125+sin(x*2.4+vA.z*0.004)*1.3),6.0)*(1.0-x*x);col+=mix(vec3(0.45,0.78,1.0),vec3(1.0,0.62,0.86),k)*flow*0.50;'+
    // 押さえている間だけ、手元から奥へ光の玉がさかのぼる(離すと uState.x が 0 になって切れる)
    'float climb=fract(vA.z/420.0-uTime/360.0);float up_=uState.x*climb*climb*climb*(1.0-smoothstep(0.70,1.0,climb))*1.6*exp(-vA.z/900.0)*(1.0-0.6*x*x);col=mix(col,vec3(1.0),up_*0.50);a=min(1.0,a+up_*0.4);'+
    'if(side<0.02)a*=clamp(in_*1.6,0.0,1.0);col+=vLit*0.07;float head=uState.x*exp(-max(0.0,vA.z)/260.0);col+=c.rgb*head*0.55;col=mix(col,vec3(1.0),head*0.10);a=min(1.0,a+head*0.25);'+
    'a=max(a,0.88*step(0.001,uState.y));col*=1.0-uState.z*0.55;a*=uState.w*clamp(0.25+vY*5.0,0.0,1.0);gl_FragColor=vec4(min(col,vec3(1.0))*a,a);}';

  // ── 光の部品(粒・輪・柱・星・波)。1回の命令でまとめて置く。どれも足し算 ──
  //   aI0=(x, 地上のy, 持ち上げpx, 種類)  aI1=(横の大きさpx, 縦の大きさpx, 回転, 形の値)  aI2=色と濃さ
  //   種類 0 粒(正面を向く) 1 輪(面に寝る) 2 柱(下端から上へ立つ) 3 星(十字に伸びる光)
  const FX_VS='attribute vec4 aBase;attribute vec4 aI0;attribute vec4 aI1;attribute vec4 aI2;'+CAMERA+'varying vec2 vP;varying vec4 vC;varying vec2 vK;'+
    'void main(){vP=aBase.xy;vC=aI2;vK=vec2(aI0.w,aI1.w);float cs=cos(aI1.z);float sn=sin(aI1.z);vec2 q=vec2(aBase.x*aI1.x*cs-aBase.y*aI1.y*sn,aBase.x*aI1.x*sn+aBase.y*aI1.y*cs);'+
    'if(aI0.w>4.5){float t=aBase.y*0.5+0.5;float y=mix(aI0.y,aI1.y,t);float k=scaleAt(y)/scaleAt(aI0.y);gl_Position=place(uView.x*0.5+(aI0.x-uView.x*0.5+aBase.x*aI1.x)*k,y,liftAt(y)*aI0.z,0.004);}'+
    'else if(aI0.w>0.5&&aI0.w<1.5){float y=aI0.y+aBase.y*aI1.y;float k=scaleAt(y)/scaleAt(aI0.y);gl_Position=place(uView.x*0.5+(aI0.x-uView.x*0.5+aBase.x*aI1.x)*k,y,aI0.z*k,0.004);}'+
    'else{if(aI0.w>1.5&&aI0.w<2.5)q=vec2(aBase.x*aI1.x,-(aBase.y*0.5+0.5)*aI1.y);vec4 p=place(aI0.x,aI0.y,aI0.z,0.012);p.xy+=vec2(q.x,-q.y)/uView.xy*2.0;gl_Position=p;}}';
  const FX_FS=PRECISION+'varying vec2 vP;varying vec4 vC;varying vec2 vK;void main(){float d=length(vP);float a;vec3 c=vC.rgb;'+
    'if(vK.x<0.5){float g=max(0.0,1.0-d);a=g*g*0.75+smoothstep(0.34,0.0,d)*1.1;c=mix(c,vec3(1.0),smoothstep(0.40,0.05,d));}'+
    'else if(vK.x<1.5){float r=abs(d-0.80);a=smoothstep(0.17*vK.y+0.03,0.0,r)*1.1+smoothstep(0.30,0.0,r)*0.35+max(0.0,0.80-d)*0.08;a*=step(d,1.0)*smoothstep(1.0,0.92,d)+0.0;c=mix(c,vec3(1.0),smoothstep(0.06,0.0,r)*0.8);}'+
    'else if(vK.x<2.5){float h=vP.y*0.5+0.5;float w=abs(vP.x);float core=exp(-w*w*16.0);float body=exp(-w*w*3.4)*(1.0-w);float st=0.72+0.28*sin(vP.x*21.0+vK.y);a=(core*0.95+body*0.55*st)*pow(1.0-h,1.35)*smoothstep(0.0,0.035,h);c=mix(c,vec3(1.0),core*(1.0-h)*0.75);}'+
    'else if(vK.x>4.5){float t=vP.y*0.5+0.5;float w=abs(vP.x);a=pow(1.0-t,1.6)*(0.45+0.55*smoothstep(1.0,0.55,w))*(1.0-smoothstep(0.86,1.0,w));a+=pow(1.0-t,1.2)*smoothstep(0.10,0.0,abs(w-0.88))*0.55;c=mix(c,vec3(1.0),pow(1.0-t,4.0)*0.35);}'+
    'else if(vK.x>3.5){float w=max(0.0,abs(vP.x)-0.0);a=(1.0-smoothstep(0.42,1.0,abs(vP.y)))*(1.0-smoothstep(0.78,1.0,w));float hx=vP.x*0.5+0.5;vec3 hue=hx<0.25?mix(vec3(1.0,0.60,0.36),vec3(1.0,0.90,0.42),hx*4.0):hx<0.5?mix(vec3(1.0,0.90,0.42),vec3(0.50,0.96,0.70),hx*4.0-1.0):hx<0.75?mix(vec3(0.50,0.96,0.70),vec3(0.42,0.84,1.0),hx*4.0-2.0):mix(vec3(0.42,0.84,1.0),vec3(1.0,0.60,0.90),hx*4.0-3.0);c=mix(mix(vC.rgb,hue,vK.y),vec3(1.0),pow(max(0.0,1.0-abs(vP.y)*3.4),2.0)*0.38);a*=1.25;}'+
    'else{vec2 q=abs(vP);float cr=max(0.0,1.0-q.x)*exp(-q.y*q.y*230.0)+max(0.0,1.0-q.y)*exp(-q.x*q.x*230.0);a=cr*0.95+pow(max(0.0,1.0-d*1.8),2.0)*0.9;c=mix(c,vec3(1.0),min(1.0,a)*0.7);}'+
    'gl_FragColor=vec4(c*vC.a*min(a,vK.x>3.5&&vK.x<4.5?1.0:9.0),vK.x>3.5&&vK.x<4.5?min(1.0,vC.a*a)*vK.y*0.86:0.0);}';
  // ── 宙に浮く結晶。aBase=形の点・aNrm=面の向き  aI0=(横の位置レーン, 奥行き s, 高さレーン, 大きさ)  aI1=(向き, 傾き, 色, 濃さ) ──
  const GEM_VS='attribute vec4 aBase;attribute vec3 aNrm;attribute vec4 aI0;attribute vec4 aI1;'+CAMERA+'varying vec3 vN;varying vec3 vP;varying vec2 vC;'+
    'vec3 turn(vec3 v){float c=cos(aI1.x);float s=sin(aI1.x);v=vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c);c=cos(aI1.y);s=sin(aI1.y);return vec3(v.x*c-v.y*s,v.x*s+v.y*c,v.z);}'+
    'void main(){float s=aI0.y;float y=uView.y*(s-uView.w)/(1.0-uView.w);float unit=uView.x*s*uRoad.x/'+LANES+'.0;vec3 v=turn(aBase.xyz)*aI0.w;vN=turn(aNrm);vP=aBase.xyz;vC=aI1.zw;'+
    'float k=1.0+v.z*0.10;gl_Position=place(uView.x*0.5+(aI0.x+v.x)*unit*k,y,(aI0.z+v.y)*unit*k,v.z*0.012);}';
  const GEM_FS=PRECISION+'varying vec3 vN;varying vec3 vP;varying vec2 vC;uniform sampler2D uSky;uniform vec4 uMood;void main(){vec3 n=normalize(vN);float d=max(0.0,dot(n,normalize(vec3(-0.4,0.75,0.55))));float rim=pow(1.0-abs(n.z),2.2);'+
    'vec3 env=texture2D(uSky,vec2(0.5+n.x*0.42,0.42-n.y*0.36)).rgb;vec3 tint=mix(vec3(0.36,0.62,1.0),vec3(1.0,0.50,0.84),vC.x);vec3 c=tint*(0.08+0.26*d)+env*env*0.26+vec3(1.0)*pow(d,26.0)*0.40+mix(tint,vec3(1.0,0.90,0.66),0.4)*rim*0.55;'+
    'c+=tint*exp(-abs(vP.y)*3.2)*(0.22+0.55*uMood.x+0.25*uMood.z);float a=vC.y*0.88;gl_FragColor=vec4(min(c,vec3(1.0))*a,a);}';

  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s)||'stage3d shader');return s;};
  const program=(vs,fs,attributes,uniforms)=>{
    const p=gl.createProgram(),v=compile(gl.VERTEX_SHADER,vs),f=compile(gl.FRAGMENT_SHADER,fs);
    gl.attachShader(p,v);gl.attachShader(p,f);attributes.forEach((n,i)=>gl.bindAttribLocation(p,i,n));gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p)||'stage3d link');
    gl.deleteShader(v);gl.deleteShader(f);
    const u={};for(const n of uniforms)u[n]=gl.getUniformLocation(p,n);
    return {p,u,count:attributes.length};
  };
  let bg,floor,road,slab,halo,ribbon,fx,gem,quadBuf,roadBuf,slabBuf,instBuf,gemBuf,fxBuf,bgBuf,bgCount=0,skyTex=null;
  // ── 形 ──
  const roadMesh=()=>{
    // 奥は画面の上端より少し上から、手前は画面の外(1.64)まで。奥行きの補間は正しいので、分け方は粗くてよい
    const out=[],ys=[-.04,.03,.08,.15,.24,.35,.48,.6,.7,.78,.84,.92,1.1,RHYTHM_ECLIPSE_ROAD_END],airYs=[0,.05,.12,.22,.34,.48,.62,.75,.86,.94,1];
    const strip=(a,b,air,kind,list)=>{
      for(let i=0;i+1<list.length;i++){
        const y0=list[i],y1=list[i+1],v=(p,y)=>[p[0],y,air,p[1],kind,p[2]];
        out.push(...v(a,y0),...v(b,y0),...v(b,y1),...v(a,y0),...v(b,y1),...v(a,y1));
      }
    };
    const start=[],mark=()=>start.push(out.length/6);
    // 光は頂点で計算するので、路面は細かい格子にする。奥(背景へ溶ける所)と手前(不透明)を分けて置く
    const grid=(air,kind,list,parts)=>{for(let i=0;i<parts;i++)strip([LANES*i/parts,0,0],[LANES*(i+1)/parts,0,0],air,kind,list);};
    const farYs=[-.04,0,.02,.04,.07,.10,.13,.17,.22,.28],nearYs=[.28,.35,.43,.51,.58,.64,...Array.from({length:17},(_,i)=>.68+i*.0155),1,1.15,RHYTHM_ECLIPSE_ROAD_END];
    mark();grid(0,0,nearYs,12);
    mark();grid(0,0,farYs,12);
    // 縁の土手: 内側の斜面 → 上の平らな面 → 外へ下がる斜面。外を向いた垂直の壁はカメラから見えないので作らない
    for(const side of [-1,1]){
      const at=o=>side<0?-o:LANES+o,profile=[[at(-.02),0,0],[at(.02),.075,1],[at(.075),.075,2],[at(.20),.0,3]];
      for(let i=0;i+1<profile.length;i++)strip(profile[i],profile[i+1],0,1,ys);
    }
    mark();
    // 空中の面。y は「判定線の高さに対する割合」で持ち、送るときに判定線の高さを掛ける
    const line=RHYTHM_JUDGMENT_LINE_Y.ratio,air=airYs.map(v=>v*line);
    for(const side of [-1,1]){
      const at=o=>side<0?-o:LANES+o;
      strip([at(.055),0,2],[at(.012),0,1],1,3,air);
      strip([at(.012),0,1],[at(-.07),0,0],1,3,air);
    }
    grid(1,2,air,12);
    // 手前の断面(厚み)
    {const v=(x,h,t)=>[x,line,1,h,3,t];out.push(...v(0,0,1.02),...v(LANES,0,1.02),...v(LANES,-.10,2),...v(0,0,1.02),...v(LANES,-.10,2),...v(0,-.10,2));}
    mark();
    return {data:new Float32Array(out),start,line};
  };
  const slabMesh=()=>{
    // 8つの角。w=1 … 左右の端に寄った角(前後は内側)・w=0 … 前後の端の角(左右は内側)
    const ring=[[-1,-1,0],[1,-1,0],[1,-1,1],[1,1,1],[1,1,0],[-1,1,0],[-1,1,1],[-1,-1,1]],out=[];
    const nrm=[[0,0,1],[0,0,1],[1,0,.35],[1,0,-.35],[0,0,-1],[0,0,-1],[-1,0,-.35],[-1,0,.35]];
    const push=(c,h,n)=>out.push(c[0],c[1],h,c[2],n[0],n[1],n[2]);
    for(let i=0;i<8;i++){
      const a=ring[i],b=ring[(i+1)%8],na=nrm[i],nb=nrm[(i+1)%8];
      // 奥の面は見えない
      if(!(a[1]>0&&b[1]>0&&!a[2]&&!b[2])){
        push(a,0,na);push(b,0,nb);push(b,.84,nb);push(a,0,na);push(b,.84,nb);push(a,.84,na);
        const ta=[na[0]*.8,.62,na[2]*.8],tb=[nb[0]*.8,.62,nb[2]*.8],up=[0,1,0];
        push(a,.84,ta);push(b,.84,tb);push(b,1,up);push(a,.84,ta);push(b,1,up);push(a,1,up);
      }
    }
    for(let i=1;i<7;i++){push(ring[0],1,[0,1,0]);push(ring[i],1,[0,1,0]);push(ring[i+1],1,[0,1,0]);}
    return new Float32Array(out);
  };
  // 結晶: 六角の柱の両端がとがった形。面ごとに向きをそろえて、切り子の面に見せる
  const gemMesh=()=>{
    const out=[],pt=(i,r,y)=>[Math.cos(i*Math.PI/3)*r,y,Math.sin(i*Math.PI/3)*r];
    const face=(a,b,c)=>{
      const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
      const l=Math.hypot(...n)||1,m=a.map((q,i)=>(q+b[i]+c[i])/3),f=n[0]*m[0]+n[1]*m[1]+n[2]*m[2]<0?-1:1;n=n.map(q=>q/l*f);
      for(const p of [a,b,c])out.push(...p,0,...n);
    };
    const top=[0,1.25,0],low=[0,-1.5,0];
    for(let i=0;i<6;i++){
      const a=pt(i,.44,.62),b=pt(i+1,.44,.62),c=pt(i,.34,-.55),d=pt(i+1,.34,-.55);
      face(top,a,b);face(a,b,d);face(a,d,c);face(low,c,d);
    }
    return new Float32Array(out);
  };
  let roadInfo=null,slabCount=0,gemCount=0;
  const buffer=data=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);return b;};
  const makeRoad=()=>{roadInfo=roadMesh();if(!roadBuf)roadBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,roadBuf);gl.bufferData(gl.ARRAY_BUFFER,roadInfo.data,gl.STATIC_DRAW);};
  const CAM=['uCam','uView','uRoad'],LIT=['uL','uLc'];
  try{
    bg=program(BG_VS,BG_FS,['aPos','aShade'],['uUvX','uUvY','uTex','uGlow','uMood']);
    floor=program(FLOOR_VS,FLOOR_FS,['aAt','aKind'],[...CAM,...LIT,'uBand','uLine','uWet','uSky','uMood','uRun']);
    road=program(ROAD_VS,ROAD_FS,['aAt','aKind'],[...CAM,...LIT,'uBand','uLine','uWet','uSky','uMood','uRun']);
    slab=program(SLAB_VS,SLAB_FS,['aBase','aNrm','aI0','aI1','aI2','aI3'],[...CAM,...LIT,'uGrow','uOld']);
    halo=program(HALO_VS,HALO_FS,['aBase','aNrm','aI0','aI1','aI2','aI3'],[...CAM,'uDpr','uOld','uEdge','uEdgeW']);
    ribbon=program(RIBBON_VS,RIBBON_FS,['aA','aB','aC'],[...CAM,...LIT,'uGo','uGo2','uSize','uGround','uAir','uState','uTime']);
    fx=program(FX_VS,FX_FS,['aBase','aI0','aI1','aI2'],CAM);
    gem=program(GEM_VS,GEM_FS,['aBase','aNrm','aI0','aI1'],[...CAM,'uSky','uMood']);
    {const m=gemMesh();gemCount=m.length/7;gemBuf=buffer(m);}fxBuf=buffer(null);
    {// 影の色の変わり目(絵の高さに対する割合)ごとに帯を切る。色は濃さを掛けておく
      const stops=[[.01,.020,.020,.114,.949],[.18,.031,.031,.110,.282],[.35,.031,.031,.110,0],[.76,.035,.024,.118,.259],[1,.039,.031,.129,.918]];
      const at=t=>{if(t<=.01)return stops[0].slice(1);for(let i=1;i<stops.length;i++)if(t<=stops[i][0]){const a=stops[i-1],b=stops[i],k=(t-a[0])/(b[0]-a[0]);return a.slice(1).map((v,n)=>v+(b[n+1]-v)*k);}return stops[4].slice(1);};
      const ys=[0,...stops.slice(1,4).flatMap((q,i)=>{const a=stops[i][0],b=q[0];return [1,2,3,4].map(k=>a+(b-a)*k/4);}).concat([.82,.88,.94]).map(t=>t*1.1-.05).filter(y=>y>0&&y<1),1],o=[];
      for(const y of ys){const c=at((y+.05)/1.1);for(const x of [0,1])o.push(x,y,c[0]*c[3],c[1]*c[3],c[2]*c[3],c[3]);}
      bgBuf=buffer(new Float32Array(o));bgCount=o.length/6;}
    quadBuf=buffer(new Float32Array([-1,-1,1,-1,-1,1,1,1]));
    const mesh=slabMesh();slabCount=mesh.length/7;slabBuf=buffer(mesh);
    instBuf=buffer(null);makeRoad();
  }catch(e){host.restore();try{window.__mhStage3dError=String(e&&e.message||e).slice(0,400);}catch(_){}return null;}
  host.restore();

  // ── 1コマの状態 ──
  let W=0,H=0,dpr=2,bound=false,art=null,ready=false,time=0,program_=null,enabled=0,layerAir=false;
  const cam=new Float32Array(4),view=new Float32Array(4),roadU=new Float32Array(4),lights=new Float32Array(LIGHTS*4),lightRgb=new Float32Array(LIGHTS*3);
  let lightCount=0,band=[0,0,.5],lineRatio=0;
  const held=[],heldNext=[];
  const sent=new Map();
  const use=(prog,attributes)=>{
    if(program_!==prog){gl.useProgram(prog.p);program_=prog;}
    for(let i=0;i<Math.max(enabled,attributes);i++){if(i<attributes)gl.enableVertexAttribArray(i);else gl.disableVertexAttribArray(i);}
    enabled=attributes;
    if(sent.get(prog)!==frameId){
      sent.set(prog,frameId);
      if(prog.u.uCam){gl.uniform4fv(prog.u.uCam,cam);gl.uniform4fv(prog.u.uView,view);gl.uniform4fv(prog.u.uRoad,roadU);}
      if(prog.u.uL){gl.uniform4fv(prog.u.uL,lights);gl.uniform3fv(prog.u.uLc,lightRgb);}
    }
  };
  // 舞台の気分: power=サビの強さ(なめらかに追う)・beat=拍の光・quality 0弱/1中/2強
  let quality=2,thick=rhythmStage3dThick(),power=0,songMs=0,lastSong=null,finale=0;
  const mood=new Float32Array(4),run=new Float32Array(4),waves=[];
  const seeds=(()=>{let v=20261222;const next=()=>{v=(v*1103515245+12345)%2147483648;return v/2147483648;};return Array.from({length:260},next);})();
  let frameId=0,depthOn=false,writeOn=false;
  const depth=(test,write)=>{
    if(test!==depthOn){depthOn=test;if(test)gl.enable(gl.DEPTH_TEST);else gl.disable(gl.DEPTH_TEST);}
    if(write!==writeOn){writeOn=write;gl.depthMask(write);}
  };
  const open=()=>{
    host.flush();if(bound)return;
    host.claim(close);bound=true;program_=null;enabled=5;
    gl.disable(gl.STENCIL_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  };
  function close(){
    if(!bound)return;bound=false;
    depth(false,false);gl.enable(gl.STENCIL_TEST);
    // 6つ目の入口はほかの描き方が使わない。残すと次の命令が止まる
    for(let i=5;i<Math.max(5,enabled);i++)gl.disableVertexAttribArray(i);
    enabled=0;host.restore();
  }
  // ── 背景 ──
  const drawBackdrop=()=>{
    const entry=art&&host.texture(art);if(!entry||skip.includes('bg'))return;
    use(bg,2);gl.bindBuffer(gl.ARRAY_BUFFER,bgBuf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,8);
    // 絵の置き方は、いまの [data-eclipse-scene] と同じ(枠の112%×110%へ cover・上と左右の真ん中でそろえる)。傾きに合わせて回して横へずらす
    const bw=W*1.12,bh=H*1.10,k=Math.max(bw/entry.w,bh/entry.h),iw=entry.w*k,ih=entry.h*k;
    const slope=view[2],angle=-slope*.5934,cs=Math.cos(angle),sn=Math.sin(angle);
    // 遠くの物ほど、カメラが動いたときに道の奥といっしょに動く。絵の余白(左右6%)に収まるところまで
    const pan=Math.max(-W*.035,Math.min(W*.035,cam[0]*.42)),rise=Math.max(-H*.03,Math.min(H*.03,cam[1]*.42));
    const px=-W*.06+bw*.5,py=-H*.05+bh*.23,dx=-slope*.21*bw+pan;
    // 画面(0〜1)→ 絵(0〜1)
    const u=(a,b,c)=>[a/iw,b/iw,c/iw],v=(a,b,c)=>[a/ih,b/ih,c/ih];
    const ox=-px-dx,oy=-py-rise,X=u(W*cs,-H*sn,ox*cs-oy*sn+px+W*.06+(iw-bw)/2),Y=v(W*sn,H*cs,ox*sn+oy*cs+py+H*.05);
    gl.uniform4f(bg.u.uUvX,X[0],X[1],X[2],0);gl.uniform4f(bg.u.uUvY,Y[0],Y[1],Y[2],0);
    // 叩いた光で、空がほんの少し明るくなる
    let r=0,g=0,b=0;for(let i=0;i<LIGHTS;i++){const p=lights[i*4+3];r+=lightRgb[i*3]*p;g+=lightRgb[i*3+1]*p;b+=lightRgb[i*3+2]*p;}
    gl.uniform4f(bg.u.uGlow,r,g,b,.045);gl.uniform4fv(bg.u.uMood,mood);
    gl.uniform1i(bg.u.uTex,0);gl.bindTexture(gl.TEXTURE_2D,entry.tex);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,bgCount);
  };
  const drawRoad=(from,to)=>{
    if(skip.includes('road'+from))return;
    const part=from===0?floor:road;use(part,2);gl.bindBuffer(gl.ARRAY_BUFFER,roadBuf);
    gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,16);
    gl.uniform4f(part.u.uBand,band[0],band[1],band[2],0);gl.uniform4f(part.u.uLine,lineRatio,0,0,0);gl.uniform1f(part.u.uWet,quality>0&&skyTex?.20:0);gl.uniform4fv(part.u.uMood,mood);gl.uniform4fv(part.u.uRun,run);
    gl.uniform1i(part.u.uSky,0);gl.bindTexture(gl.TEXTURE_2D,skyTex);
    gl.drawArrays(gl.TRIANGLES,roadInfo.start[from],roadInfo.start[to]-roadInfo.start[from]);
  };
  // ── 板の並び ──
  let slabs=new Float32Array(SLAB_STRIDE*96),slabN=0;
  const colors=new Map();
  const rgb=text=>{let c=colors.get(text);if(c)return c;
    if(text[0]==='#')c=[1,3,5].map(i=>parseInt(text.slice(i,i+2),16)/255);else c=String(text).replace(/[^\d.,]/g,'').split(',').slice(0,3).map(v=>Number(v)/255);
    colors.set(text,c);return c;};
  const addSlab=(x,y,half,lift,h,thick,glow,top,side,alpha,press,shade=0)=>{
    if((slabN+1)*SLAB_STRIDE>slabs.length){const next=new Float32Array(slabs.length*2);next.set(slabs);slabs=next;}
    const o=slabN*SLAB_STRIDE,d=slabs;d[o]=x;d[o+1]=y;d[o+2]=half;d[o+3]=lift;d[o+4]=h;d[o+5]=thick;d[o+6]=glow;d[o+7]=shade;
    d[o+8]=top[0];d[o+9]=top[1];d[o+10]=top[2];d[o+11]=alpha;d[o+12]=side[0];d[o+13]=side[1];d[o+14]=side[2];d[o+15]=press;slabN++;
  };
  let order=[],sorted=new Float32Array(SLAB_STRIDE*96);
  // 近くに別の板があるときは影を消す(板どうしの間が詰まって見えないように)
  const softenShadows=()=>{
    if(thick.old)return;const d=slabs,S=SLAB_STRIDE;
    for(let i=0;i<slabN;i++){
      const a=i*S;if(!(d[a+7]>0))continue;let gap=1e9;
      for(let j=0;j<slabN;j++){const b=j*S;if(j===i||!(d[b+7]>0)||Math.abs(d[a]-d[b])>d[a+2]+d[b+2]+10)continue;gap=Math.min(gap,Math.abs((d[a+1]-d[a+3])-(d[b+1]-d[b+3]))-(d[a+4]+d[b+4])*.5);}
      d[a+7]=Math.max(.002,Math.min(1,gap/(d[a+4]*1.6)));
    }
  };
  const flushSlabs=(test=true)=>{
    if(slabN)softenShadows();
    if(!slabN)return;if(skip.includes('slab')){slabN=0;return;}
    // 奥から順に並べる(半透明のふちが正しく重なるように)
    order.length=slabN;for(let i=0;i<slabN;i++)order[i]=i;
    if(slabN>1)order.sort((a,b)=>slabs[a*SLAB_STRIDE+1]-slabs[b*SLAB_STRIDE+1]);
    if(sorted.length<slabs.length)sorted=new Float32Array(slabs.length);
    for(let i=0;i<slabN;i++){const o=order[i]*SLAB_STRIDE;sorted.set(slabs.subarray(o,o+SLAB_STRIDE),i*SLAB_STRIDE);}
    open();
    gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,sorted.subarray(0,slabN*SLAB_STRIDE),gl.STREAM_DRAW);
    const instances=()=>{gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);for(let i=0;i<4;i++){gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,SLAB_STRIDE*4,i*16);inst.vertexAttribDivisorANGLE(2+i,1);}};
    // まわりの光
    use(halo,6);gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);gl.vertexAttribPointer(1,2,gl.FLOAT,false,8,0);instances();
    depth(test,false);gl.uniform1f(halo.u.uDpr,dpr);gl.uniform1f(halo.u.uOld,thick.old?1:0);gl.uniform1f(halo.u.uEdge,thick.edge||1.05);gl.uniform1f(halo.u.uEdgeW,thick.edge?.5:.66);inst.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP,0,4,slabN);
    use(slab,6);gl.bindBuffer(gl.ARRAY_BUFFER,slabBuf);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
    depth(test,true);gl.uniform1f(slab.u.uGrow,0);gl.uniform1f(slab.u.uOld,thick.old?1:0);inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,slabCount,slabN);
    for(let i=0;i<4;i++)inst.vertexAttribDivisorANGLE(2+i,0);
    slabN=0;
  };
  // ── 光の部品 ──
  const FX_STRIDE=12;let fxData=new Float32Array(FX_STRIDE*256),fxN=0;const airFx=[],airHold=[],cores=[],note_=x=>Math.floor(Math.abs(x)/40)%19;
  const addFx=(x,y,lift,kind,sx,sy,rot,form,c,a)=>{
    if(!(a>.004))return;
    if((fxN+1)*FX_STRIDE>fxData.length){const next=new Float32Array(fxData.length*2);next.set(fxData);fxData=next;}
    const o=fxN*FX_STRIDE,d=fxData;d[o]=x;d[o+1]=y;d[o+2]=lift;d[o+3]=kind;d[o+4]=sx;d[o+5]=sy;d[o+6]=rot;d[o+7]=form;d[o+8]=c[0];d[o+9]=c[1];d[o+10]=c[2];d[o+11]=a;fxN++;
  };
  const flushFx=test=>{
    if(!fxN)return;open();
    gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.bufferData(gl.ARRAY_BUFFER,fxData.subarray(0,fxN*FX_STRIDE),gl.STREAM_DRAW);
    use(fx,4);for(let i=0;i<3;i++){gl.vertexAttribPointer(1+i,4,gl.FLOAT,false,FX_STRIDE*4,i*16);inst.vertexAttribDivisorANGLE(1+i,1);}
    gl.bindBuffer(gl.ARRAY_BUFFER,quadBuf);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
    depth(test,false);inst.drawArraysInstancedANGLE(gl.TRIANGLE_STRIP,0,4,fxN);
    for(let i=0;i<3;i++)inst.vertexAttribDivisorANGLE(1+i,0);
    fxN=0;
  };
  const mixRgb=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k];
  // 叩いた時。判定が良いほど、輪・柱・粒・星が増える。地上は青、空中は桃を基本に、いちばん良い判定は金と虹へ寄せる
  const drawHit=(hit,e)=>{
    const high=hit.skyHeight??(hit.sky?1:0),line=lineRatio,y=line*H,lift=RHYTHM_SKY_LIFT.ratio*H*high,x=hit.center*W,w=Math.max(30,hit.width*W);
    const rank=hit.precise?4:hit.judgment==='MARVELOUS'?3:hit.judgment==='EXCELLENT'?2:hit.judgment==='GREAT'?1:0;
    const base=high>.45?AIR_LIGHT:GROUND_LIGHT,gold=[1,.83,.42],tone=rank>=3?mixRgb(base,gold,.42):rank===0?mixRgb(base,GREY,.6):base;
    // 連打・同時押しの所では外側を絞って、次のノーツを隠さない
    const calm=1-.45*(hit.crowd||0),t=e/560,out=1-Math.pow(1-Math.min(1,t),3),fade=Math.max(0,1-t);
    addFx(x,y,lift,1,w*(.55+out*(.55+rank*.17))*calm,H*.030*(.6+out*(1+rank*.28))*calm,0,.35+fade*.5,tone,fade*fade*(.42+rank*.11));
    // 手元の芯(いちばん良い判定は虹)と、面にそって奥へ伸びる光
    const core=()=>addFx(x,y,lift,4,w*(rank>=4?.72+.10*out:.60+.16*out)*calm,(rank>=4?13:6.5+rank*2.3)*(1-.30*t),0,rank>=4?1:rank===3?.35:0,mixRgb(tone,WHITE,.15),Math.pow(fade,1.1)*(.7+rank*.13));
    if(rank>=1&&quality&&!hit.ownBeam)addFx(x,y,high,5,w*.5*(1-.25*t),y*(1-.16-.13*rank*(.6+.4*out)),0,0,mixRgb(base,tone,.4),Math.pow(fade,1.8)*(.20+.075*rank)*(1-.35*(hit.crowd||0)));
    if(rank===3&&e>45){const u=(e-45)/560,o2=1-Math.pow(1-Math.min(1,u),3);addFx(x,y,lift,1,w*(.4+o2*1.45)*calm,H*.030*(.4+o2*2.2)*calm,0,.2,mixRgb(tone,WHITE,.35),Math.pow(Math.max(0,1-u),2)*.55);}
    if(rank>=1){const p=Math.exp(-e/(105+rank*22));addFx(x,y+2,lift,2,w*(.50+.12*rank)*(1-.35*t),H*(.075+.042*rank)*(.75+.35*out)*calm,0,hit.center*40,tone,p*(.16+.05*rank));}
    if(rank>=2)addFx(x,y,lift+2,3,(18+rank*8)*(1-.4*t)*calm,(18+rank*8)*(1-.4*t)*calm,0,0,mixRgb(tone,WHITE,.4),Math.exp(-e/95)*.42);
    const n=quality===0?0:Math.round((quality===2?[4,8,12,17,22]:[2,5,7,10,13])[rank]*calm),sd=Math.floor(hit.start)%211,sec=e/1000;
    for(let i=0;i<n;i++){
      const r0=seeds[(sd+i*3)%260],r1=seeds[(sd+i*3+1)%260],r2=seeds[(sd+i*3+2)%260],ang=(r0-.5)*2.5,v=(120+230*r1)*(1+rank*.08)*(H/844),life=.32+.30*r2,k=sec/life;
      if(k>=1)continue;
      const px=x+(r0-.5)*w*.8+Math.sin(ang)*v*sec,up=Math.cos(ang)*v*sec-430*(H/844)*sec*sec,size=(2.6+4.4*r2)*(1-k*.6),c=rank>=3&&i%3===0?gold:rank===4&&i%3===1?AIR_LIGHT:mixRgb(tone,WHITE,.25*r1);
      // 飛ぶ向きへ伸びた火花
      addFx(px,y,lift+Math.max(-10,up),0,size,size*(1.9-k),Math.atan2(Math.sin(ang)*v,Math.cos(ang)*v-860*(H/844)*sec),0,c,(1-k)*1.05);
    }
    // 地上の芯は判定線のあとに描く(先に描くと、虹が判定線の光に隠れる)
    if(high>.45||layerAir)core();else cores.push(core);
  };
  // 宙に浮く結晶と粒。曲の時刻だけで決まるので、止めても巻き戻しても同じ絵になる
  const drawFloat=()=>{
    if(quality===0||skip.includes('float'))return;
    const tall=Math.min(1,H/W*.62);
    const n=quality===2?16:9,d=new Float32Array(n*8),items=[];
    for(let i=0;i<n;i++){
      const r=j=>seeds[(i*7+j)%260],side=i%2?1:-1,z=(i/n+r(0)*.05+songMs*.0000135)%1,s=.085*Math.pow(6.2,z);
      const show=Math.min(1,z*7)*Math.min(1,(1-z)*7);
      items.push([side*(4.7+3.4*r(1)),s,(3.0+r(2)*6.2)*tall+Math.sin(songMs*.0011+i*1.7)*.22,.26+.38*r(3),songMs*.00042*(r(4)>.5?1:-1)+i,(r(5)-.5)*.9,side>0?.72+.28*r(6):.05+.25*r(6),show]);
    }
    items.sort((a,b)=>a[1]-b[1]).forEach((v,i)=>d.set(v,i*8));
    open();use(gem,4);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.bufferData(gl.ARRAY_BUFFER,d,gl.STREAM_DRAW);
    for(let i=0;i<2;i++){gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,32,i*16);inst.vertexAttribDivisorANGLE(2+i,1);}
    gl.bindBuffer(gl.ARRAY_BUFFER,gemBuf);gl.vertexAttribPointer(0,4,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,3,gl.FLOAT,false,28,16);
    gl.uniform1i(gem.u.uSky,0);gl.bindTexture(gl.TEXTURE_2D,skyTex);gl.uniform4fv(gem.u.uMood,mood);
    depth(true,true);inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,gemCount,n);
    for(let i=0;i<2;i++)inst.vertexAttribDivisorANGLE(2+i,0);
    // 結晶のまわりの光と、手前へ流れる粒
    const top=view[3];
    // 「中」では、結晶のまわりの大きな光は出さず、光の筋も減らす(広く塗る物がいちばん重い)
    if(quality===2)for(const v of items){const unit=W*v[1]*roadU[0]/LANES,y=H*(v[1]-top)/(1-top);addFx(W/2+v[0]*unit,y,v[2]*unit,0,unit*v[3]*2.6,unit*v[3]*2.9,0,0,v[6]>.5?AIR_LIGHT:GROUND_LIGHT,(.10+.16*power+.07*mood[2])*v[7]);}
    const m=quality===2?46:16;
    for(let i=0;i<m;i++){
      const r=j=>seeds[(i*5+j+90)%260],z=(r(0)+songMs*(.000035+.00003*r(1))*(1+.0*power))%1,s=.075*Math.pow(16,z),unit=W*s*roadU[0]/LANES,y=H*(s-top)/(1-top);
      const lane=(r(2)-.5)*17,side=Math.abs(lane)<3.4?Math.sign(lane)*3.4+lane*.3:lane;
      const size=Math.max(1.1,unit*.045*(1+r(3))),tw=.6+.4*Math.sin(songMs*.004*(1+r(4))+i);
      addFx(W/2+side*unit,y,(r(3)*7+.4)*tall*unit,0,size*1.5,size*1.5,0,0,i%3?[.74,.72,1]:[1,.84,.60],Math.min(1,z*6)*Math.min(1,(1-z)*5)*tw*(.42+.5*power));
    }
    if(power>.03||mood[0]>.03)for(let i=quality===2?0:1;i<7;i+=quality===2?1:2){const a=(i/6-.5)*2.1+Math.sin(songMs*.00021+i*2.1)*.09,l=H*(.95+.3*Math.sin(i*5.1)),k=Math.min(1,mood[0]);addFx(W/2+Math.sin(a)*l*.5,H*.02,-Math.cos(a)*l*.5*(H>W?1:.72),0,l*.055,l*.52,-a,0,i%2?AIR_LIGHT:[.72,.70,1],k*(.10+.035*mood[2]));}
    flushFx(true);
  };
  // 曲の終わり(最後のノーツのあと約2秒)。判定線から奥へ広がる金の輪・レーンの境目に立つ光・昇る火花。白く光らせず、金と青と桃で見せる
  const drawFinale=()=>{
    if(!(finale>0)||finale>=1)return;
    const e=finale*2200,line=lineRatio*H,gold=[1,.80,.40],n=quality===2?54:26;
    for(let i=0;i<4;i++){const u=(e-i*210)/1150;if(u<=0||u>=1)continue;const o=1-Math.pow(1-u,2.4);addFx(W/2,line,0,1,W*(.10+.72*o),H*(.012+.14*o),0,.3*(1-u),i%2?mixRgb(gold,i>2?AIR_LIGHT:GROUND_LIGHT,.5):gold,(1-u)*(1-u)*.85);}
    for(let i=0;i<=LANES;i++){const u=(e-60-Math.abs(i-LANES/2)*85)/1250;if(u<=0||u>=1)continue;const x=W*rhythmProjectBoundary(i,lineRatio);addFx(x,line+2,0,2,W*.030*(1-.4*u),H*(.16+.42*Math.min(1,u*3.2)),0,i*9,i===LANES/2?gold:i<LANES/2?GROUND_LIGHT:AIR_LIGHT,Math.min(1,u*9)*(1-u)*.62);}
    for(let i=0;i<n;i++){const a=seeds[(i*3+11)%260],b=seeds[(i*3+12)%260],c=seeds[(i*3+13)%260],u=(e-b*620)/(900+500*c);if(u<=0||u>=1)continue;addFx(W*(.5+(a-.5)*.86)+Math.sin(u*4+i)*9,line,H*(.62+.2*c)*(1-Math.pow(1-u,1.8)),0,2.2+3.2*c*(1-u),4+6*(1-u),0,0,i%3===0?WHITE:i%3===1?gold:a<.5?GROUND_LIGHT:AIR_LIGHT,Math.min(1,u*10)*(1-u)*1.1);}
    flushFx(false);
  };
  // ── 帯の形(ノーツごとに1回だけ作って GPU に置く) ──
  const ribbons=new Map();
  const ribbonOf=note=>{
    const epoch=RHYTHM_SCROLL.points;let e=ribbons.get(note);
    if(e&&e.epoch===epoch){e.used=frameId;return e;}
    // ★入れ物を作る前に、必ず2Dの描き残しを出し切って自分の番にする。作ったあとに open すると、
    //   残っていた2Dの頂点がこの入れ物へ書き込まれ、その帯がずっと壊れる(大きなおかしな色の面が出る)
    open();
    if(e)gl.deleteBuffer(e.buf);
    const slide=rhythmNoteIsSlide(note),t0=Number(note.timeMs)||0,t1=rhythmReleaseTargetMs(note),s0=rhythmScrollPos(t0,note.scrollGroup),spans=slide?rhythmSlideSkyCoreSpans(note):[];
    const byTime=rhythmSlideSkyCoreSpansUsable(spans),times=new Set([t0,t1]);
    const points=slide?(note._rhythmSlideRenderPoints||rhythmSlidePoints(note)):rhythmNoteHasHoldPoints(note)?note.holdPoints:[];
    for(const p of points){const t=Number(p.timeMs);if(t>t0&&t<t1)times.add(t);}
    // 色の変わり目は細かく。ほかは曲がりがなめらかに見える刻み
    if(byTime)for(const [a,b] of spans)for(const t of [a,b])for(let d=-110;d<=110;d+=22)if(t+d>t0&&t+d<t1)times.add(t+d);
    const airMix=(list_,t)=>{let d=-Infinity;for(const [a,b] of list_)d=Math.max(d,Math.min(t-a,b-t));const x=Math.max(0,Math.min(1,.5+d/220));return x*x*(3-2*x);};
    const step=Math.max(slide?24:60,(t1-t0)/700);for(let t=t0+step;t<t1;t+=step)times.add(t);
    const list=[...times].sort((a,b)=>a-b),road_=RHYTHM_ROAD_WIDTH.factor,rows=[];
    for(const t of list){
      let c,hb,sky=0;
      if(slide){const w=rhythmSlideWidthAt(note,t);c=rhythmSlideFittedLane(Number(rhythmSlideExpectedLane(note,t))||0,w)+.5;hb=w/4*RHYTHM_BODY_WIDTH_RATIO;sky=rhythmSlideSkyAt(note,t);}
      else{const span=rhythmNoteVisualSpan(note,note.lane,1,t);c=((span.center-.5)/road_+.5)*LANES;hb=span.width/road_*LANES*RHYTHM_BODY_WIDTH_RATIO/2;}
      const mix=!slide||!rhythmSlideHasSky(note)?0:byTime?airMix(spans,t):sky>.05?1:0;
      rows.push([rhythmScrollPos(t,note.scrollGroup)-s0,t-t0,c,hb,sky,mix]);
    }
    const slopes=rows.map((r,i)=>{const a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],dt=Math.max(1,b[1]-a[1])/1000;return [Math.max(-2,Math.min(2,(b[2]-a[2])/dt*.16)),Math.max(-2,Math.min(2,(b[4]-a[4])/dt*.55))];});
    const out=[];
    const vert=(i,side,level)=>{const r=rows[i],k=slopes[i];out.push(r[0],r[1],r[2],r[3],r[4],r[5],side,level,k[0],k[1],0);};
    const band_=(a,b)=>{if(out.length){out.push(...out.slice(-RIBBON_STRIDE));vert(0,a[0],a[1]);}for(let i=0;i<rows.length;i++){vert(i,a[0],a[1]);vert(i,b[0],b[1]);}};
    const air=rows.some(r=>r[4]>.02);
    // 側面を先、上の面をあとに置く
    if(air){band_([-1,1],[-1,0]);band_([1,0],[1,1]);}
    band_([-1,0],[1,0]);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(out),gl.STATIC_DRAW);
    e={buf,count:out.length/RIBBON_STRIDE,s0,t0,epoch,used:frameId};ribbons.set(note,e);return e;
  };
  const sweep=()=>{if(ribbons.size>40)for(const [k,e] of ribbons)if(frameId-e.used>240){gl.deleteBuffer(e.buf);ribbons.delete(k);}};
  const lightPush=(lane,yr,high,power,color)=>{
    if(!(power>.01))return;
    let at=lightCount<LIGHTS?lightCount++:-1;
    if(at<0){let low=Infinity;for(let i=0;i<LIGHTS;i++)if(lights[i*4+3]<low){low=lights[i*4+3];at=i;}if(low>=power)return;}
    lights[at*4]=lane;lights[at*4+1]=1/Math.max(.02,rhythmProjectionScale(yr));lights[at*4+2]=high;lights[at*4+3]=power;
    lightRgb[at*3]=color[0];lightRgb[at*3+1]=color[1];lightRgb[at*3+2]=color[2];
  };
  const GROUND_LIGHT=[.36,.78,1],AIR_LIGHT=[1,.42,.78],GOLD_TOP=[1,.97,.82],GOLD_SIDE=[1,.70,.28],SKY_TOP=[.86,1,1],SKY_SIDE=[0,.70,.86],DIV_TOP=[.94,.88,1],DIV_SIDE=[.62,.50,.95],LINK_TOP=[.94,.985,1],LINK_SIDE=[.45,.86,1],GREY=[.58,.64,.72],GREY_SIDE=[.28,.33,.41],WHITE=[1,1,1];
  const laneOf=(ratio,yr)=>((ratio-.5)/rhythmProjectionScale(yr)+.5)*LANES;
  const api={
    get ready(){return ready&&!host.lost();},
    // 曲の前に、背景の絵を GPU へ渡しておく
    setArt(image){
      art=image||null;ready=!!art&&!!host.texture(art);if(!ready)return false;
      // 床と結晶への映り込み用。128×128 へ縮めてぼかした小さな絵(64KB)
      try{
        const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
        const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height,cw=Math.min(w,h*.62);
        // いったん 32×32 へ縮めてから広げると、ぼかしになる
        g.imageSmoothingQuality='high';g.drawImage(image,(w-cw)/2,0,cw,h,0,0,32,32);g.drawImage(c,0,0,32,32,0,0,128,128);
        skyTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,skyTex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        c.width=c.height=1;
      }catch(e){skyTex=null;}
      host.restore();return true;
    },
    // いちばん奥から地上の道まで。hits … いま光っている「叩いた光」の並び
    begin(o){
      if(host.lost())return false;
      W=o.w;H=o.h;dpr=o.dpr||2;time=o.now||0;frameId++;layerAir=false;slabN=0;heldNext.length=0;
      const line=RHYTHM_JUDGMENT_LINE_Y.ratio,p=o.projection;lineRatio=line;
      cam[0]=p?p.shiftX:0;cam[1]=p?p.shiftY:0;cam[2]=p?p.depth:0;cam[3]=1/(H*line);
      view[0]=W;view[1]=H;view[2]=o.slope||0;view[3]=RHYTHM_PROJECTION_CAMERA.top;
      const typeB=RHYTHM_SKY_RISE_MODE.id==='B',lift=RHYTHM_SKY_LIFT.ratio*H;
      roadU[0]=RHYTHM_ROAD_WIDTH.factor;roadU[1]=typeB?lift/rhythmProjectionDepth(line):lift/(line*H);roadU[2]=typeB?1:0;roadU[3]=(cam[0]/W)*1.6+view[2]*3;
      if(o.band)band=o.band;
      quality=o.quality??2;songMs=Number.isFinite(o.songMs)?o.songMs:songMs;fxN=0;airFx.length=airHold.length=cores.length=0;
      const jumped=lastSong!==null&&Math.abs(songMs-lastSong)>900;lastSong=songMs;if(jumped)waves.length=0;
      const want=quality?Math.max(0,Math.min(1,o.power||0)):0;power=jumped?want:power+(want-power)*.045;
      finale=quality?Math.max(0,Math.min(1,o.finale||0)):0;
      const b=o.beat,since=b?b.since:1e9,ease=quality?1:0,shine=power+finale*(1-finale)*3.2;
      mood[0]=Math.min(1.25,shine);mood[1]=time;mood[2]=b?Math.exp(-since/210)*(b.bar?1:.6)*ease:0;mood[3]=H/W;
      // 拍の光は、奥(深さの対数 2.6)から手前(-.2)へ1拍で走り切る
      run[0]=b?2.6-2.9*Math.min(1,since/Math.max(200,b.ms*.92)):-9;run[1]=b?(b.bar?.95:.55)*ease*(.8+.5*power):0;
      run[2]=-9;run[3]=0;
      // 節目の波は手前の判定線から奥へ
      for(let i=waves.length-1;i>=0;i--){const e=(o.now-waves[i].start)/waves[i].ms;if(e>=1||e<0){waves.splice(i,1);continue;}run[2]=-.1+2.9*e;run[3]=(1-e)*waves[i].gain;}
      lights.fill(0);for(let i=0;i<LIGHTS;i++)lights[i*4+1]=1;lightCount=0;
      if(!o.quiet){
        for(const hit of o.hits||[]){if(!hit)continue;const e=o.now-hit.start;if(e<0||e>620)continue;
          const high=hit.skyHeight??(hit.sky?1:0),power=(hit.judgment==='BAD'||hit.judgment==='GOOD'?.5:hit.judgment==='GREAT'?.8:1)*(hit.big?1.4:1)*Math.exp(-e/165);
          lightPush(laneOf(hit.center,line),line,high,power,high>.45?AIR_LIGHT:GROUND_LIGHT);}
        for(const q of held)lightPush(q[0],line,q[1],q[2]*(.86+.14*Math.sin(time/47)),q[3]);
      }
      held.length=0;
      open();
      gl.depthMask(true);writeOn=true;gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);
      // 手前の路面 → 背景(路面に隠れた所は描かない) → 奥の路面と縁、の順
      if(roadInfo.line!==line)makeRoad();
      depth(true,true);gl.disable(gl.BLEND);drawRoad(0,1);gl.enable(gl.BLEND);
      depth(true,false);drawBackdrop();
      // 道は床。上に載る物が埋まらないよう、深さは壁のぶんだけ残す
      drawFloat();
      // 結晶は道より奥にも手前にもある。床は半透明なので、深さを見ずに重ね、縁だけ深さで隠す
      depth(true,false);drawRoad(1,2);
      sweep();
      return true;
    },
    // 判定線(地上)。板と同じ部品で描く。中心は判定線の高さ
    line(){
      const line=lineRatio,half=W*rhythmProjectionScale(line)/2;
      addSlab(W/2,line*H,half,0,7.6,.40,1.15,GOLD_TOP,GOLD_SIDE,1,.25);
      flushSlabs(false);
      for(const f of cores)f();cores.length=0;
      for(let i=0;i<=LANES;i++){const x=W*rhythmProjectBoundary(i,line);addFx(x,line*H,0,3,7.5,9,0,0,[1,.80,.42],.95);addFx(x,line*H,0,0,3.6,4.6,0,0,GOLD_TOP,1);}
      flushFx(false);
    },
    // 帯1本。描けたら true
    ribbon(note,g,o){
      if(!(RHYTHM_NOTE_COLORS.SLIDE))return false;
      const t=g.travel,e=ribbonOf(note),slide=rhythmNoteIsSlide(note),sky=slide&&rhythmSlideHasSky(note);
      open();use(ribbon,3);gl.bindBuffer(gl.ARRAY_BUFFER,e.buf);
      const st=RIBBON_STRIDE*4;gl.vertexAttribPointer(0,4,gl.FLOAT,false,st,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,st,16);gl.vertexAttribPointer(2,3,gl.FLOAT,false,st,32);
      const far=RHYTHM_PROJECTION_CAMERA.far||RHYTHM_TRAVEL_FAR_SCALE,now=Number(t.chartNowMs)-e.t0;
      gl.uniform4f(ribbon.u.uGo,rhythmScrollPos(Number(t.visualTime),note.scrollGroup)-e.s0,Number(t.spawnY),Number(t.travelPx),Math.max(0,now));
      gl.uniform4f(ribbon.u.uGo2,far,1/Number(t.travelMs),g.halfH,0);
      gl.uniform2f(ribbon.u.uSize,o.size||1,sky?RHYTHM_SKY_LOOK.arc.minHalfWidthPx:0);
      const A=RHYTHM_SKY_LOOK.arc,ground=o.failed?GREY:rgb(sky?(A.ground||A.rgb):o.rgb),air=o.failed?GREY:rgb(A.air||A.rgb);
      gl.uniform4f(ribbon.u.uGround,ground[0],ground[1],ground[2],sky?A.alpha:.62);gl.uniform4f(ribbon.u.uAir,air[0],air[1],air[2],A.alpha);
      gl.uniform4f(ribbon.u.uState,o.pressed&&!o.off&&!o.failed?1:0,o.failed?0:2.1,o.off?1:0,o.alpha);gl.uniform1f(ribbon.u.uTime,o.still?0:time);
      depth(true,sky);gl.drawArrays(gl.TRIANGLE_STRIP,0,e.count);
      if(o.pressed&&!o.off&&!o.failed&&o.lane!==undefined)heldNext.push([o.lane,o.high||0,.62,(o.high||0)>.45?AIR_LIGHT:GROUND_LIGHT]);
      return true;
    },
    // 板1枚(ノーツの頭・終わりの横棒)。raw … カメラを通す前の位置
    get thick(){return thick;},
    slab(raw,o){
      const c=o.failed?GREY:rgb(o.top),s=o.failed?GREY_SIDE:rgb(o.side);
      addSlab(raw.x,raw.y,raw.w/2,raw.lift,o.h,o.thick||.4,o.glow||0,c,s,o.alpha,o.press||0,o.plain?0:1);
    },
    // 地上のスライドの区切りの線
    divider(x0,x1,y,alpha,h){addSlab((x0+x1)/2,y,(x1-x0)/2,0,h,.3,.25,DIV_TOP,DIV_SIDE,alpha,0,0);},
    // 同時押しをつなぐ線。x0〜x1 は板の端どうし(カメラを通す前の位置)
    link(x0,x1,y,alpha,h){if(x1>x0+1)addSlab((x0+x1)/2,y,(x1-x0)/2,0,h,.35,.5,LINK_TOP,LINK_SIDE,alpha,0,0);},
    // 地上の物が終わったところ・フレームの終わりで呼ぶ。積んだ板を描き切る
    flush(){if(layerAir&&finale>0)drawFinale();for(const q of airHold)addFx(...q);airHold.length=0;flushFx(false);flushSlabs(true);},
    // 叩いた光(描き手の枠から、残っている間毎コマ呼ばれる)
    hit(hit,elapsed){if((hit.skyHeight??(hit.sky?1:0))>.45)airFx.push(hit,elapsed);else drawHit(hit,elapsed);},
    // 押さえている間の手元の光。脈打つ輪・小さな星・上へ昇る火花(判定線とノーツを隠さない大きさにする)
    hold(raw,o){
      const x=raw.x,y=raw.y,w=raw.w*(o.size||1),c=(raw.sky||0)>.45?AIR_LIGHT:GROUND_LIGHT,p=.5+.5*Math.sin(time/95),lit=o.soft?.55:1;
      const put=[[x,y,raw.lift,1,w*(.78+.10*p),H*.030*(.95+.2*p),0,.5,c,.62*lit],[x,y,raw.lift,1,w*(.70+(time%520)/520*.75),H*.030*(.8+(time%520)/520*1.4),0,.15,c,.6*(1-(time%520)/520)*lit],
        [x,y+2,raw.lift,2,w*.42,H*(.085+.02*p),0,x,c,.40*lit]];
      if(quality)for(let i=0;i<(quality===2?9:5);i++){const u=(time/430+seeds[(i*7+note_(x))%260])%1,a=(seeds[(i*3+40)%260]-.5);put.push([x+a*w*1.05+Math.sin(u*5+i)*4,y,raw.lift+u*H*.17,0,2.3+2.4*(1-u),4.2+3*(1-u),0,0,i%3?c:WHITE,(1-u)*Math.min(1,u*8)]);}
      if((raw.sky||0)>.45||layerAir)airHold.push(...put);else for(const q of put)addFx(...q);
    },
    // コンボの節目・フルコンボ。判定線から奥へ光の波が走る
    milestone(kind,ms){waves.push({start:performance.now(),ms:kind==='combo'?900:1500,gain:kind==='combo'?.8:1.25});if(waves.length>2)waves.shift();},
    // 空中の面と空中の判定線。地上のノーツのあと・空中のノーツの前
    air(){
      layerAir=true;open();depth(true,false);drawRoad(2,3);
      const line=lineRatio,half=W*rhythmProjectionScale(line)/2,lift=RHYTHM_SKY_LIFT.ratio*H;
      addSlab(W/2,line*H,half,lift,7.2,.45,.85,SKY_TOP,SKY_SIDE,1,0);
      flushSlabs(false);
      for(let i=0;i<=LANES;i++){const x=W*rhythmProjectBoundary(i,line);addFx(x,line*H,lift,3,8,11,0,0,[.35,.92,1],.95);addFx(x,line*H,lift,0,3.8,5.4,0,0,WHITE,1);}
      for(let i=0;i<airFx.length;i+=2)drawHit(airFx[i],airFx[i+1]);airFx.length=0;flushFx(false);
    },
    get inAir(){return layerAir;},
    end(){for(const q of heldNext)held.push(q);close();},
    dispose(){try{for(const e of ribbons.values())gl.deleteBuffer(e.buf);ribbons.clear();if(skyTex)gl.deleteTexture(skyTex);skyTex=null;for(const b of [quadBuf,roadBuf,slabBuf,instBuf,gemBuf,fxBuf,bgBuf])gl.deleteBuffer(b);for(const p of [bg,floor,road,slab,halo,ribbon,fx,gem])gl.deleteProgram(p.p);}catch(e){}art=null;ready=false;},
  };
  return api;
};

// ============================================================================
// 振動(ハプティクス)
// ============================================================================
// 【2026-09-05・「オプションにある振動が機能してない」という指摘で作り直した】
// それまでは navigator.vibrate(8) を呼ぶだけだった。これには2つ問題があった。
//   1. iPhone(Safari)には Vibration API そのものが無い。呼んでも何も起きない
//   2. 8msは短すぎて、対応している端末でも無視されることがある
// そこで、
//   ・使える端末では navigator.vibrate を少し長め(12ms)で呼ぶ
//   ・iOSでは、17.4から入った「スイッチ型チェックボックス」を切り替えると端末が
//     コツンと鳴る仕組みを借りる。画面の外へ置いた見えないスイッチを押して代用する
//   ・どちらも無い端末では何も起きない(音とエフェクトはこれまでどおり出る)。
//     オプション画面には「この端末では振動できません」と出して、
//     「設定はあるのに効かない」状態にしない
const RHYTHM_HAPTICS=(()=>{
  let holder=null,built=false,toggled=false;
  const canVibrate=()=>typeof navigator!=='undefined'&&typeof navigator.vibrate==='function';
  // iOSのスイッチを1つだけ作って使い回す(押すたびに作ると、そのぶん引っかかる)
  const iosSwitch=()=>{
    if(built)return holder;
    built=true;
    if(typeof document==='undefined'||!document.body)return null;
    try{
      const input=document.createElement('input');
      input.type='checkbox';
      // スイッチ表示に対応していない端末では、この仕組みそのものが無い
      if(!('switch' in input))return null;
      input.setAttribute('switch','');
      input.setAttribute('aria-hidden','true');
      input.tabIndex=-1;
      const label=document.createElement('label');
      label.setAttribute('aria-hidden','true');
      label.style.cssText='position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none';
      label.appendChild(input);
      document.body.appendChild(label);
      holder={label,input};
    }catch{holder=null;}
    return holder;
  };
  return {
    // この端末で振動できるか(オプション画面の案内に使う)
    supported:()=>canVibrate()||!!iosSwitch(),
    // 標準のAPIが無く、iOSのスイッチで代用しているか
    fallback:()=>!canVibrate()&&!!iosSwitch(),
    tap:(ms=12)=>{
      if(canVibrate()){try{navigator.vibrate(ms);}catch{}return;}
      const entry=iosSwitch();
      if(!entry)return;
      try{toggled=!toggled;entry.input.checked=toggled;entry.label.click();}catch{}
    },
  };
})();

// 歓声(mhRhythmSideCheer)の長さ。CSS側と同じ値をここに持つ。
// 終わったら data-rhythm-side-hit を外して、待機の動きへ戻すために使う。
const RHYTHM_SIDE_CHEER_MS=700;
// ===== マスモンの絵を、演奏の前に1枚の小さな絵へ焼いておく(2026-09-25) =====
// ユーザー報告「どの端末でも演奏中にカクつく / モンスターノーツを踏むと画面が飛ぶ」。
// 以前はノーツの顔を DOM の要素(元絵＋部位ごとの染め絵をマスクで重ね、影を2重に付けたもの)の
// まま canvas の上へ置き、落ちてくるあいだ毎フレーム拡大率を書き換えていた。拡大率は
// 合成用のレイヤーの**内側**で変わるので、端末は毎フレーム、影とマスクを掛け直して
// 最大1024pxの絵を描き直していた。踏んだ瞬間の「弾ける」動きも同じところで起きる。
// いまは顔を焼いた絵にして、ノーツと同じ canvas へ drawImage するだけにした。見た目は同じ。
// 顔の枠(42px)・拡大(1.28倍)・影は、以前の CSS([data-rhythm-canvas-face])の値そのまま。
// ===== 判定文字の光を、演奏の前に1枚の絵へ焼いておく(2026-09-26) =====
// ユーザー報告「設定で軽くしてると平気だけど、演出量を上げるとやっぱり重くてカクつく(iPhone 16e)」。
// 判定文字(MARVELOUS など)の光は filter:drop-shadow を最大6枚重ねたもの(いちばん外はぼかし40px)。
// ぼかしは文字を描き直すたび・合成するたびに計算し直される。判定は1秒に何度も変わり、
// 「多め」「最大」ではそのたびに弾ませるので、文字の何倍もの大きさのレイヤーを作ってはぼかし直していた
// (実測: 6秒で約230回・合計6秒ぶんの描画。影を1枚にすると56msまで減る)。
// そこで、光(影の重なり)だけを判定の種類ごとに canvas で1度だけ焼き、文字の後ろ(::before)へ置く。
// 文字の色・金や虹の流れ・弾み・大きさの切り替えは今までどおり CSS が動かす(::after に同じ文字を重ねる)。
// 影の色・ずれ・ぼかしは、画面に当たっている CSS の値をそのまま読んで焼くので、演出量ごとの違いも同じになる。
// canvas の shadowBlur は、CSS の drop-shadow の2倍の値で同じぼけ方になる(ブラウザで測って合わせた)。
// 焼けないとき(フォントの幅が合わない・drop-shadow 以外の filter がある)は、今までどおり CSS のぼかしで出す。
const RHYTHM_HALO_KEYS=Object.freeze([['MISS',''],['BAD',''],['GOOD',''],['GREAT',''],['EXCELLENT',''],['MARVELOUS',''],['MARVELOUS','1']]);
// 画面に当たっている filter(getComputedStyle の値)を drop-shadow の並びへ分ける。ほかの関数が混ざっていれば null
const rhythmParseDropShadows=filter=>{
  const text=String(filter||'').trim();
  if(!text||text==='none')return [];
  const list=[];
  const rest=text.replace(/drop-shadow\(((?:[^()]|\([^()]*\))*)\)/g,(_,body)=>{
    const color=(body.match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/)||['rgb(0, 0, 0)'])[0];
    const nums=body.replace(color,'').match(/-?[\d.]+px/g)||[];
    list.push({color,x:parseFloat(nums[0])||0,y:parseFloat(nums[1])||0,blur:parseFloat(nums[2])||0});
    return '';
  }).trim();
  return rest?null:list;
};
const rhythmBakeJudgmentHalos=async(textEl,maxScale=2)=>{
  const host=textEl&&textEl.parentElement;
  if(!host||typeof document==='undefined'||typeof window==='undefined')return null;
  try{if(document.fonts&&document.fonts.ready)await document.fonts.ready;}catch(e){}
  // 光はぼけた絵なので、画面の画素密度の2倍までで足りる(3倍の端末でも見分けがつかない)
  const dpr=Math.min(Math.max(1,Number(maxScale)||2),Math.max(1,Number(window.devicePixelRatio)||1));
  const baked=[];
  const fail=()=>{baked.forEach(item=>URL.revokeObjectURL(item.url));return fail();};
  for(const [judgment,precise] of RHYTHM_HALO_KEYS){
    // 本物と同じ場所に、見えない見本を置いて CSS の値を読む(演出量・軽量モードの目印も同じように当たる)
    const probe=document.createElement('b');
    probe.className=textEl.className;probe.setAttribute('data-rhythm-judgment-text','');
    probe.dataset.judgment=judgment;if(precise)probe.dataset.judgmentPrecise=precise;
    probe.textContent=judgment;
    probe.style.cssText='position:absolute;left:0;top:0;visibility:hidden;transition:none;animation:none';
    host.appendChild(probe);
    const cs=getComputedStyle(probe);
    const shadows=rhythmParseDropShadows(cs.filter);
    const fs=parseFloat(cs.fontSize)||26,ls=parseFloat(cs.letterSpacing)||0;
    const font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const range=document.createRange();range.selectNodeContents(probe);
    const domWidth=range.getBoundingClientRect().width;
    host.removeChild(probe);
    if(!shadows)return fail();
    // 影が1枚だけなら焼かない(1枚の小さなぼかしは軽い。「最小」「軽量モード」はここに当たる)
    if(shadows.length<2)continue;
    const measure=document.createElement('canvas').getContext('2d');
    if(!measure)return fail();
    measure.font=font;
    const metrics=measure.measureText(judgment);
    const ascent=Number.isFinite(metrics.fontBoundingBoxAscent)?metrics.fontBoundingBoxAscent:metrics.actualBoundingBoxAscent;
    const descent=Number.isFinite(metrics.fontBoundingBoxDescent)?metrics.fontBoundingBoxDescent:metrics.actualBoundingBoxDescent;
    const runWidth=metrics.width+ls*judgment.length;
    // 画面の文字と canvas の文字で幅が合わなければ、フォントが違う。形がずれた光を出さないよう焼くのをやめる
    if(!(Math.abs(runWidth-domWidth)<=2)||!Number.isFinite(ascent)||!Number.isFinite(descent))return fail();
    const sigma=Math.sqrt(shadows.reduce((sum,s)=>sum+s.blur*s.blur,0));
    const offset=shadows.reduce((max,s)=>Math.max(max,Math.abs(s.x),Math.abs(s.y)),0);
    const margin=Math.ceil(2.5*sigma+offset+2);
    const cssW=runWidth+margin*2,cssH=fs+margin*2,W=Math.ceil(cssW*dpr),H=Math.ceil(cssH*dpr);
    const make=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c;};
    // 字の形(色は使わない。影は形だけから作られる)。行の高さ=字の大きさなので、上下の余り(ハーフレディング)を同じに取る
    const glyph=make(),gctx=glyph.getContext('2d');
    if(!gctx)return fail();
    gctx.setTransform(dpr,0,0,dpr,0,0);gctx.font=font;gctx.textBaseline='alphabetic';gctx.fillStyle='#000';
    const baseline=margin+(fs-(ascent+descent))/2+ascent;
    for(let i=0;i<judgment.length;i++)gctx.fillText(judgment[i],margin+measure.measureText(judgment.slice(0,i)).width+ls*i,baseline);
    // filter の並びと同じ順に、「それまでの全部(字＋影)」の影を下へ足していく。残すのは影だけ(字は ::after が描く)
    const halo=make(),hctx=halo.getContext('2d'),source=make(),sctx=source.getContext('2d'),shadow=make(),shctx=shadow.getContext('2d');
    if(!hctx||!sctx||!shctx)return fail();
    sctx.drawImage(glyph,0,0);
    const far=W+H+1000;
    for(const s of shadows){
      shctx.clearRect(0,0,W,H);
      shctx.shadowColor=s.color;shctx.shadowBlur=s.blur*2*dpr;shctx.shadowOffsetX=s.x*dpr+far;shctx.shadowOffsetY=s.y*dpr;
      shctx.drawImage(source,-far,0);
      hctx.globalCompositeOperation='destination-over';hctx.drawImage(shadow,0,0);
      sctx.globalCompositeOperation='destination-over';sctx.drawImage(shadow,0,0);
    }
    const url=await new Promise(resolve=>{try{halo.toBlob(blob=>resolve(blob?URL.createObjectURL(blob):null),'image/png');}catch(e){resolve(null);}});
    if(!url)return fail();
    baked.push({judgment,precise,url,width:cssW/fs,height:cssH/fs});
  }
  return baked.length?baked:null;
};
// ===== ライブ背景「派手」のサーチライトと光の粒を、1度だけ画像に焼く(2026-09-26) =====
// ユーザー報告「演出量とライブ背景をマックスに上げると重くなるし発熱がすごい」。
// 以前は、サーチライトを clip-path で台形に切り抜いた層として回し、光の粒は CSS の模様(radial-gradient)を
// 並べた「画面の2倍の高さ」の層を、画面の画素数そのままで上へ流していた。回転する層の切り抜きは合成のたびに
// マスクを通り、粒の層は大きな絵を2枚抱えることになる。
// いまは形を1度だけ canvas で描いて画像にし、<img> を CSS のアニメーション(合成だけで動く)で動かす。
// 画素密度は1.5倍まで(ぼけた光なので見分けがつかない)。位置・動き・速さ・色は以前の CSS のまま。
//   サーチライト … 幅38%・高さ135%。上の辺の44%〜56%から下の辺いっぱいへ広がる台形。色は上から78%で消える
//   光の粒 … 奥8粒(16秒で1周・濃さ.55)、手前6粒(9秒で1周・濃さ.7)。層の上半分と下半分に同じ並び
// ★動くものを毎フレーム canvas へ描き直す形は試してやめた。合成だけで済んでいた動きが毎フレームの塗りになり、
//   この環境の計測でも処理時間が倍近くに増えた。ジャケットと暗幕はもともと軽い(24×24 の絵の引き伸ばし・動かない層)ので変えていない。
const RHYTHM_STAGE_BEAM_COLORS=Object.freeze(['rgba(103,232,249,.22)','rgba(232,121,249,.24)','rgba(251,191,36,.24)','rgba(255,255,255,.26)']);
const RHYTHM_STAGE_SPARKS=Object.freeze([
  {duration:16000,opacity:.55,core:1,mid:2,end:4,dots:[[8,12],[27,63],[41,30],[58,85],[73,18],[88,52],[15,90],[64,45]]},
  {duration:9000,opacity:.7,core:2,mid:3,end:5,dots:[[5,40],[21,8],[36,77],[80,33],[93,70],[50,58]]},
]);
// サーチライト1本。box は要素の箱(CSS px)、回転の中心は箱の上辺の真ん中
const rhythmDrawStageBeam=(g,left,top,bw,bh,angleDeg,color,alpha=.75)=>{
  g.save();
  g.translate(left+bw/2,top);g.rotate(angleDeg*Math.PI/180);g.translate(-bw/2,0);
  g.beginPath();g.moveTo(.44*bw,0);g.lineTo(.56*bw,0);g.lineTo(bw,bh);g.lineTo(0,bh);g.closePath();
  const grad=g.createLinearGradient(0,0,0,bh);grad.addColorStop(0,color);grad.addColorStop(.78,color.replace(/[\d.]+\)$/,'0)'));
  g.globalAlpha=alpha;g.fillStyle=grad;g.fill();
  g.restore();
};
// 光の粒1つ(円の中心から core まで白、mid で水色.35、end で透明)
const rhythmStageSparkSprite=(layer,scale)=>{
  const r=layer.end,size=Math.ceil(r*2*scale)+2,c=document.createElement('canvas');c.width=size;c.height=size;
  const g=c.getContext('2d');if(!g)return c;
  const cx=size/2,grad=g.createRadialGradient(cx,cx,0,cx,cx,r*scale);
  grad.addColorStop(0,'rgba(236,254,255,.95)');grad.addColorStop(layer.core/r,'rgba(236,254,255,.95)');
  grad.addColorStop(layer.mid/r,'rgba(103,232,249,.35)');grad.addColorStop(1,'rgba(103,232,249,0)');
  g.fillStyle=grad;g.fillRect(0,0,size,size);
  return c;
};
// ===== ライブ背景を WebGL で1枚に描く(2026-09-26) =====
// 描画方式が WebGL のとき(デバッグ画面の「ライブ背景の描き方(検証用)」で切り替えられる)は、
// ジャケット・暗幕・サーチライト・光の粒を、canvas 1枚へ1回の描画でまとめて描く。
// CSS 版は「引き伸ばしたジャケット」「暗幕」「サーチライト2枚」「画面の2倍の高さの粒の層2枚」を毎フレーム重ね合わせており、
// GPU は画面およそ7枚ぶんを塗っている。こちらは画面1枚ぶんを、1秒に30回まで塗り直すだけで済む(動きがゆっくりなので見分けがつかない)。
// 形・位置・色・動きの速さは CSS 版(index.html の [data-rhythm-stage] と RHYTHM_STAGE_*)を写した。
// ★ノーツのタイミングの光([data-rhythm-stage-pulse])はレーンの上に置く必要があるので、ここでは描かない(CSS 版のまま)。
const RHYTHM_STAGE_GL_KEY='mh_rhythm_stage_gl_v1';
const rhythmStageGlPreference=()=>{try{if(typeof localStorage==='undefined')return '';const value=localStorage.getItem(RHYTHM_STAGE_GL_KEY);return value==='css'||value==='webgl'?value:'';}catch{return '';}};
const rhythmStageGlSetPreference=value=>{
  const next=value==='css'||value==='webgl'?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_STAGE_GL_KEY,next);else localStorage.removeItem(RHYTHM_STAGE_GL_KEY);}}catch{}
  return next;
};
// デバッグ画面の指定があればそれに従い、無ければノーツの描き方に合わせる(ノーツが WebGL のときだけ)
const rhythmStageGlActive=webglNotes=>{const pref=rhythmStageGlPreference();if(pref)return pref==='webgl';return !!webglNotes;};
// CSS の cubic-bezier と同じ緩急(x から y を求める)
const rhythmCubicBezier=(x1,y1,x2,y2)=>{
  const at=(a,b,t)=>((1-3*b+3*a)*t+(3*b-6*a))*t*t+3*a*t;
  return x=>{if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<20;i++){const v=at(x1,x2,t);if(Math.abs(v-x)<1e-5)break;if(v<x)lo=t;else hi=t;t=(lo+hi)/2;}return at(y1,y2,t);};
};
const rhythmStageEaseInOut=rhythmCubicBezier(.42,0,.58,1),rhythmStageEaseOut=rhythmCubicBezier(0,0,.58,1);
const RHYTHM_STAGE_GL_DOTS=RHYTHM_STAGE_SPARKS.flatMap((layer,index)=>layer.dots.map(([x,y])=>[x/100,y/100,index]));
const RHYTHM_STAGE_GL_BEAM_RGBA=RHYTHM_STAGE_BEAM_COLORS.map(color=>(color.match(/[\d.]+/g)||[]).map(Number));
// ライブ背景「ライブ」(2026-09-27)で足すもの。ペンライトの2色(コンボの段ごと。CSS の --stage-c1 / --stage-c2 と同じ色味)と、
// レーザー4本の出どころ(x,y は画面の割合)・向き(度。0が右・90が下)・首振りの幅、レーザーの色の順番
const RHYTHM_STAGE_LIVE_PENS=Object.freeze([[[103,232,249],[244,114,182]],[[232,121,249],[34,211,238]],[[251,191,36],[244,114,182]],[[253,224,71],[167,139,250]]]);
const RHYTHM_STAGE_LIVE_LASERS=Object.freeze([{x:-.02,y:1.02,base:-62,swing:22},{x:1.02,y:1.02,base:-118,swing:22},{x:.12,y:-.02,base:70,swing:26},{x:.88,y:-.02,base:110,swing:26}]);
const RHYTHM_STAGE_LIVE_LASER_COLORS=Object.freeze([[34,211,238],[232,121,249],[251,191,36],[167,139,250],[74,222,128]]);
const RHYTHM_STAGE_GL_VS='attribute vec2 aPos;uniform vec2 uSize;varying vec2 vP;void main(){vP=vec2((aPos.x+1.)*.5*uSize.x,(1.-aPos.y)*.5*uSize.y);gl_Position=vec4(aPos,0.,1.);}';
// ★レーザーは光の筋から離れた画素(perp²>480)、ペンライトは席から離れた画素(d>9)で計算を打ち切る(2026-09-27)。
//   そこでの明るさはどちらも 1/255 の1万分の1に届かないので、色は1段階も変わらない。実機の GPU は近くの画素がそろって
//   同じ分かれ道を通るので、画面の大半(筋や席から遠いところ)で指数関数の計算が丸ごと省ける。
//   (この作業環境の GPU のまね(SwiftShader)は分かれ道の両方を計算するので、rhythm-gpu-load-report.js の数字には出ない)
const RHYTHM_STAGE_GL_FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vP;
uniform vec2 uSize,uRes;uniform sampler2D uArt,uStatic;uniform float uArtA,uFx,uMode;
uniform vec4 uBeamL,uBeamR,uBeamC;uniform vec2 uBeamBox;
uniform float uLive,uPulse,uBeats,uPenKeep;uniform vec3 uPenA,uPenB;uniform vec4 uLas[4],uLasC[4];
vec4 over(vec4 c,vec4 s){return s+c*(1.-s.a);}
vec4 tint(vec3 rgb,float a){return vec4(rgb*a,a);}
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
vec4 lasers(){vec4 s=vec4(0.);for(int i=0;i<4;i++){vec4 L=uLas[i],C=uLasC[i];if(C.a<.01)continue;vec2 v=vP-L.xy;float along=dot(v,L.zw);if(along<0.)continue;
  float perp=abs(v.x*L.w-v.y*L.z);if(perp*perp>480.)continue;float k=(exp(-perp*perp/1.4)*.9+exp(-perp*perp/40.)*.3)*C.a*exp(-along/(1.6*uSize.y));s+=vec4(C.rgb*k,k);}return s;}
// 観客のペンライト。道の両側に、奥(上)ほど小さく詰まった列で地平線まで並ぶ(道そのものはレーンが上に重なって隠す)。
// 列は奥から18本。画素ごとに近い2列・左右1つずつの席だけを見る。席ごとに高さ・明るさを散らし、拍に合わせて傾いて揺れ、拍の頭で明るくなる
vec4 pens(){
  float y=vP.y/uSize.y;if(y<.16)return vec4(0.);
  float fi=18.*pow((y-.16)/.84,1./1.5);vec4 s=vec4(0.);
  for(int k=0;k<2;k++){float row=floor(fi)+float(k),ry=.16+.84*pow(row/18.,1.5),sc=mix(.35,1.,ry),cell=26.*sc,r=7.*sc,by=ry*uSize.y,i=floor(vP.x/cell);
    for(int j=-1;j<=1;j++){float n=i+float(j)+row*37.,h=hash(n);if(hash(n*3.1)>uPenKeep)continue;
      float sw=sin(uBeats*3.14159+h*6.2832),cs=cos(sw*.35),sn=sin(sw*.35);
      vec2 q=vP-vec2((i+float(j)+.5)*cell+(h-.5)*cell*.5+sw*r*.8,by-r*1.5+(hash(n*7.7)-.5)*r*1.6);q=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y);q.y*=.38;float d=dot(q,q)/(r*r);if(d>9.)continue;
      float a=(exp(-d/.06)*.95+exp(-d/.7)*.3)*mix(.45,1.,sc)*(.55+.45*hash(n*9.1))*(.5+.5*uPulse);s+=vec4((hash(n*5.3)<.5?uPenA:uPenB)*a,a);}}
  return s;}
float beam(vec4 b){vec2 d=vP-b.zw;vec2 l=vec2(b.x*d.x+b.y*d.y,-b.y*d.x+b.x*d.y);
  float hw=mix(.06,.5,clamp(l.y/uBeamBox.y,0.,1.))*uBeamBox.x;
  return clamp(hw-abs(l.x)+.5,0.,1.)*clamp(l.y+.5,0.,1.)*clamp(1.-l.y/(.78*uBeamBox.y),0.,1.);}
// uMode … 0: 動かない部分(ジャケット・暗幕)を焼く / 1: 焼いた絵にサーチライト・レーザーを重ねる / 2: ペンライト(足し算で重ねる)
//         3: 拍の頭の色みだけ(ペンライトの無い画面の上の帯。pens() はそこで0を返すので、2 と同じ色になる)
void main(){
  if(uMode>2.5){gl_FragColor=vec4(uPenA*.05*uPulse,.05*uPulse);return;}
  if(uMode>1.5){gl_FragColor=pens()+vec4(uPenA*.05*uPulse,.05*uPulse);return;}
  if(uMode>.5){
    vec4 c=texture2D(uStatic,gl_FragCoord.xy/uRes);
    if(uFx>.5){
      float beamA=uBeamC.a*(1.+uLive*uPulse*.9);
      c=over(c,tint(uBeamC.rgb,min(1.,beamA*beam(uBeamL))));
      c=over(c,tint(uBeamC.rgb,min(1.,beamA*beam(uBeamR))));
      if(uLive>.5)c=min(c+lasers(),vec4(1.));
    }
    gl_FragColor=c;return;
  }
  vec4 c=vec4(0.);
  vec2 uv=(vP-vec2(-.12,-.08)*uSize)/(vec2(1.24,1.16)*uSize);
  vec4 art=texture2D(uArt,uv);c=art*uArtA;
  float y=vP.y/uSize.y;
  float lin=y<.12?mix(.62,.3,y/.12):y<.35?mix(.3,.05,(y-.12)/.23):y<.7?mix(.05,.2,(y-.35)/.35):mix(.2,.55,(y-.7)/.3);
  vec3 dark=vec3(3.,4.,11.)/255.;
  c=over(c,tint(dark,lin));
  float t=length((vP-vec2(.5,.45)*uSize)/(vec2(.7,.55)*uSize));
  float rad=t<.7?mix(.62,.18,t/.7):t<1.?mix(.18,0.,(t-.7)/.3):0.;
  c=over(c,tint(dark,rad));
  gl_FragColor=c;
}`;
// 光の粒1つを、粒のまわりの四角だけで描く(以前は画面の全画素で、粒28個との距離を毎回計算していた)。
// uDot … 中心(CSS px)と四角の半径 / uLayer … 芯・中・端の半径と、層の濃さ(奥.55・手前.7)。重ね方は「上に重ねる」(乗算済みアルファ)
const RHYTHM_STAGE_GL_SPARK_VS='attribute vec2 aPos;uniform vec2 uSize;uniform vec4 uDot;varying vec2 vL;void main(){vL=aPos*uDot.z;vec2 p=uDot.xy+vL;gl_Position=vec4(p.x/uSize.x*2.-1.,1.-p.y/uSize.y*2.,0.,1.);}';
const RHYTHM_STAGE_GL_SPARK_FS=`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vL;uniform vec4 uLayer;
vec4 spark(float r,float core,float mid,float end){
  vec4 a=vec4(vec3(236.,254.,255.)/255.*.95,.95),b=vec4(vec3(103.,232.,249.)/255.*.35,.35);
  if(r<=core)return a;if(r<=mid)return mix(a,b,(r-core)/(mid-core));if(r<end)return mix(b,vec4(0.),(r-mid)/(end-mid));return vec4(0.);}
void main(){gl_FragColor=spark(length(vL),uLayer.x,uLayer.y,uLayer.z)*uLayer.w;}`;
// canvas へ WebGL の描き込み先を作る。作れなければ null(呼び出し側は CSS 版へ戻す)
const rhythmCreateStageGL=canvas=>{
  if(!canvas||typeof canvas.getContext!=='function')return null;
  const attrs={alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:false};
  let gl=null;try{gl=canvas.getContext('webgl',attrs)||canvas.getContext('experimental-webgl',attrs);}catch(e){gl=null;}
  if(!gl)return null;
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);return gl.getShaderParameter(s,gl.COMPILE_STATUS)?s:null;};
  const vs=shader(gl.VERTEX_SHADER,RHYTHM_STAGE_GL_VS),fs=shader(gl.FRAGMENT_SHADER,RHYTHM_STAGE_GL_FS);
  const svs=shader(gl.VERTEX_SHADER,RHYTHM_STAGE_GL_SPARK_VS),sfs=shader(gl.FRAGMENT_SHADER,RHYTHM_STAGE_GL_SPARK_FS);
  if(!vs||!fs||!svs||!sfs)return null;
  const link=(a,b)=>{const p=gl.createProgram();gl.attachShader(p,a);gl.attachShader(p,b);gl.bindAttribLocation(p,0,'aPos');gl.linkProgram(p);return gl.getProgramParameter(p,gl.LINK_STATUS)?p:null;};
  const prog=link(vs,fs),sparkProg=link(svs,sfs);
  if(!prog||!sparkProg)return null;
  gl.useProgram(prog);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  const u={};['uSize','uRes','uArt','uStatic','uArtA','uFx','uMode','uBeamL','uBeamR','uBeamC','uBeamBox','uLive','uPulse','uBeats','uPenA','uPenB','uLas','uLasC','uPenKeep'].forEach(name=>{u[name]=gl.getUniformLocation(prog,name);});
  gl.uniform1i(u.uArt,0);gl.uniform1i(u.uStatic,1);
  const su={};['uSize','uDot','uLayer'].forEach(name=>{su[name]=gl.getUniformLocation(sparkProg,name);});
  // 動かない部分(ジャケット・暗幕)を焼いておく絵。大きさ・ジャケットの濃さ・ジャケットが変わったときだけ焼き直す
  const staticTex=gl.createTexture(),fbo=gl.createFramebuffer();let staticKey='',artVersion=0;
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,staticTex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  const lasers=new Float32Array(16),laserColors=new Float32Array(16);
  // GPU の時間を測る(デバッグの「性能計測」が ON のときだけ。rhythmCreateGpuTimer は data/rhythm-mode.js。検査で部品だけ切り出したときは無い)
  const gpuTimer=typeof rhythmCreateGpuTimer==='function'?rhythmCreateGpuTimer(gl,'stage'):null;
  return {
    setArt(source){try{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);artVersion++;return true;}catch(e){return false;}},
    // w,h … CSS px / scale … 画素密度 / timeMs … 動きの時刻 / artA … ジャケットの濃さ / fx … サーチライトと粒を出すか / tier … 色の段
    // live … 「ライブ」のときだけ {beats:曲の頭から数えた拍(小数), bar:1小節の拍数, pulse:拍の頭の光(0..1)}。無ければ「派手」と同じ
    draw(options){if(gl.isContextLost())return;if(gpuTimer)gpuTimer.begin();try{this.drawFrame(options);}finally{if(gpuTimer)gpuTimer.end();}},
    // beam/sparks/laser/pens … 演出を1つずつ選ぶ設定(fx・2026-11-01)。サーチライト・光の粒(MANY/FEW/NONE)・レーザー・ペンライト(MANY/FEW/NONE)。渡さないときは全部出す(これまでと同じ)
    drawFrame({w,h,scale,timeMs,artA,fx,tier,live=null,beam=true,sparks='MANY',laser=true,pens='MANY'}){
      const pw=Math.max(1,Math.round(w*scale)),ph=Math.max(1,Math.round(h*scale));
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      gl.viewport(0,0,pw,ph);
      gl.useProgram(prog);gl.disable(gl.BLEND);
      gl.uniform2f(u.uSize,w,h);gl.uniform2f(u.uRes,pw,ph);gl.uniform1f(u.uArtA,artA);gl.uniform1f(u.uFx,fx?1:0);
      // 1. 動かない部分を焼き直す(変わったときだけ)
      const key=`${pw}x${ph}|${artA.toFixed(3)}|${artVersion}`;
      if(key!==staticKey){
        // ★焼いている間は、焼き先の絵を読み取り側(TEXTURE1)から外す。付けたままだと「読みながら書く」とみなされて描けない
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,staticTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,pw,ph,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
        gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,staticTex,0);
        gl.uniform1f(u.uMode,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);staticKey=key;
        gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,staticTex);gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1f(u.uMode,1);
      if(fx){
        const bw=.38*w,bh=1.35*h,top=-.12*h;
        // 7秒で片道・行って戻る(alternate)。右は3.5秒ずらす
        const swing=offset=>{const p=((timeMs+offset)/7000)%2;return rhythmStageEaseInOut(p>1?2-p:p);};
        const put=(loc,deg,cx)=>{const a=deg*Math.PI/180;gl.uniform4f(loc,Math.cos(a),Math.sin(a),cx,top);};
        put(u.uBeamL,-22+28*swing(0),-.1*w+bw/2);
        put(u.uBeamR,22-28*swing(3500),w+.1*w-bw/2);
        const rgba=RHYTHM_STAGE_GL_BEAM_RGBA[tier]||RHYTHM_STAGE_GL_BEAM_RGBA[0];
        gl.uniform4f(u.uBeamC,rgba[0]/255,rgba[1]/255,rgba[2]/255,beam?(rgba[3]||0)*.75:0);
        gl.uniform2f(u.uBeamBox,bw,bh);
      }
      const liveOn=!!(fx&&live);
      gl.uniform1f(u.uLive,liveOn?1:0);
      if(liveOn){
        const beats=Number(live.beats)||0,bar=Math.max(1,Number(live.bar)||4),pulse=Math.max(0,Math.min(1,Number(live.pulse)||0));
        gl.uniform1f(u.uPulse,pulse);gl.uniform1f(u.uBeats,beats);
        const pens=RHYTHM_STAGE_LIVE_PENS[tier]||RHYTHM_STAGE_LIVE_PENS[0];
        gl.uniform3f(u.uPenA,pens[0][0]/255,pens[0][1]/255,pens[0][2]/255);gl.uniform3f(u.uPenB,pens[1][0]/255,pens[1][1]/255,pens[1][2]/255);
        // レーザー4本(下の左右の角から上へ・上の左右から下へ)。4小節ごとに出す組と色が替わり、2小節かけて首を振る
        const barIndex=Math.floor(Math.max(0,beats)/bar),pattern=Math.floor(barIndex/4)%3,sweep=beats/(bar*2)*Math.PI;
        RHYTHM_STAGE_LIVE_LASERS.forEach((laser,i)=>{
          const on=pattern===1||(pattern===0?i<2:i>=2);
          const deg=laser.base+laser.swing*Math.sin(sweep+i*1.3),a=deg*Math.PI/180;
          lasers[i*4]=laser.x*w;lasers[i*4+1]=laser.y*h;lasers[i*4+2]=Math.cos(a);lasers[i*4+3]=Math.sin(a);
          const color=RHYTHM_STAGE_LIVE_LASER_COLORS[(barIndex+i)%RHYTHM_STAGE_LIVE_LASER_COLORS.length];
          laserColors[i*4]=color[0]/255;laserColors[i*4+1]=color[1]/255;laserColors[i*4+2]=color[2]/255;laserColors[i*4+3]=on&&laser?(.3+.7*pulse)*.8:0;
        });
        gl.uniform4fv(u.uLas,lasers);gl.uniform4fv(u.uLasC,laserColors);
      }
      // 2. 焼いた絵にサーチライト・レーザーを重ねて、画面全体を1回で描く
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      if(!fx)return;
      // 3. 光の粒(奥の層 → 手前の層)。層の上半分と下半分に同じ並びがあるので、画面にかかる方だけ描く
      gl.useProgram(sparkProg);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(su.uSize,w,h);
      for(const layer of sparks==='NONE'?[]:sparks==='FEW'?[1]:[0,1]){
        const spec=RHYTHM_STAGE_SPARKS[layer],end=spec.end,off=((timeMs/spec.duration)%1)*h;
        gl.uniform4f(su.uLayer,spec.core,spec.mid,end,spec.opacity);
        for(const [x,y,index] of RHYTHM_STAGE_GL_DOTS){if(index!==layer)continue;
          for(const cy of [y*h-off,y*h-off+h]){if(cy<-end-1||cy>h+end+1)continue;gl.uniform4f(su.uDot,x*w,cy,end+1,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}}
      }
      // 4. 「ライブ」のペンライトと拍の頭の色み。足し算で重ねる(以前の min(c+光,1) と同じ)
      //    ペンライトは画面の上 16% には無い(pens() が0を返す)。その帯は色みだけの軽い処理で塗り、ペンライトの計算は下の帯だけにする
      //    (2026-09-27・色は同じ。帯の境目は、画素の中心が 16% より上にある行だけを上の帯に入れる)
      if(liveOn){
        gl.useProgram(prog);gl.blendFunc(gl.ONE,gl.ONE);
        const top=Math.max(0,Math.min(ph,Math.floor(.16*ph-.5)));
        gl.enable(gl.SCISSOR_TEST);
        if(top>0){gl.uniform1f(u.uMode,3);gl.scissor(0,ph-top,pw,top);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
        // ペンライト「なし」は拍の頭の色みだけ(上の帯と同じ処理)、「少ない」は並びを間引く(uPenKeep)
        gl.uniform1f(u.uPenKeep,pens==='FEW'?.35:.8);gl.uniform1f(u.uMode,pens==='NONE'?3:2);gl.scissor(0,0,pw,ph-top);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
        gl.disable(gl.SCISSOR_TEST);
      }
      gl.disable(gl.BLEND);
    },
    release(){try{if(gpuTimer)gpuTimer.dispose();gl.deleteTexture(tex);gl.deleteTexture(staticTex);gl.deleteFramebuffer(fbo);gl.deleteBuffer(buf);gl.deleteProgram(prog);gl.deleteProgram(sparkProg);gl.deleteShader(vs);gl.deleteShader(fs);gl.deleteShader(svs);gl.deleteShader(sfs);}catch(e){}rhythmReleaseGL(gl);},
  };
};
// 画質「自動」で下げた段。アプリを開いているあいだだけ覚えておき、次の曲もこの段から始める(保存はしない)
const rhythmAutoQualityMemory={level:'HIGH'};
// 熱の手当て(2026-12-05 r1205-066 ①-3)。曲の序盤(5〜35秒)の1コマの平均を物差しにして、そのあと15秒ずつの平均が
// 2回続けて 1.25倍かつ +2.5ms より重くなったら、ノーツの板の画素の上限を 1.5倍へ一段下げる(設定の画質に関わらず。見た目が少し甘くなるだけで、位置・判定は同じ)。
// 曲の間は上げ直さない。端末はすぐ冷めないので、アプリを開いているあいだは次の曲もこの段から始め、最後に下げた曲の終わりから10分あいたら元へ戻す(保存はしない)
// ライフ0の間、画面のふちを赤く縁取る絵。画面いっぱいの div にグラデーションを塗って明滅させると、iPhone では画面いっぱいの面(約10MB)をもう1枚持つ。
// 絵(img)は小さいまま GPU が引き伸ばすので、面が要らない。形は前と同じ(左右のふちから 15%・上下のふちから 13% で消える赤。2026-12-24 r1223-166)
let rhythmDownVignetteSrc='';
const rhythmDownVignetteUrl=()=>{
  if(rhythmDownVignetteSrc)return rhythmDownVignetteSrc;
  try{
    const N=160,canvas=document.createElement('canvas');canvas.width=canvas.height=N;const ctx=canvas.getContext('2d');
    for(const [x0,y0,x1,y1,alpha] of [[0,0,N*.15,0,.45],[N,0,N*.85,0,.45],[0,0,0,N*.13,.34],[0,N,0,N*.87,.34]]){
      const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,`rgba(220,38,38,${alpha})`);g.addColorStop(1,'rgba(220,38,38,0)');ctx.fillStyle=g;ctx.fillRect(0,0,N,N);
    }
    rhythmDownVignetteSrc=canvas.toDataURL('image/png');
  }catch(e){}
  return rhythmDownVignetteSrc;
};
const RHYTHM_HEAT_DPR_CAP=1.5,RHYTHM_HEAT_BASE_FROM_MS=5000,RHYTHM_HEAT_BASE_TO_MS=35000,RHYTHM_HEAT_WINDOW_MS=15000,RHYTHM_HEAT_RATIO=1.25,RHYTHM_HEAT_PLUS_MS=2.5,RHYTHM_HEAT_COOL_MS=600000;
const rhythmHeatMemory={capped:false,until:0};
const rhythmHeatCappedNow=()=>{if(rhythmHeatMemory.capped&&rhythmHeatMemory.until>0&&Date.now()>rhythmHeatMemory.until){rhythmHeatMemory.capped=false;rhythmHeatMemory.until=0;}return rhythmHeatMemory.capped;};
// 1コマごとに呼ぶ。h … 曲ごとの数え(run._heat)。gap … rAF の間隔。止まっていた間(250ms以上)は数えない。下げる時が来たら true
const rhythmHeatStep=(h,frameNowMs,gap)=>{
  if(h.done||!(gap>0&&gap<250))return false;
  if(!h.first){h.first=frameNowMs;return false;}
  const t=frameNowMs-h.first;
  if(t<RHYTHM_HEAT_BASE_FROM_MS)return false;
  if(t<RHYTHM_HEAT_BASE_TO_MS){h.bn=(h.bn||0)+1;h.bs=(h.bs||0)+gap;return false;}
  if(!h.base){if(!(h.bn>=60)){h.done=true;return false;}h.base=h.bs/h.bn;h.ws=frameNowMs;h.wn=0;h.wsum=0;h.hot=0;}
  h.wn++;h.wsum+=gap;
  if(frameNowMs-h.ws<RHYTHM_HEAT_WINDOW_MS)return false;
  const avg=h.wn?h.wsum/h.wn:0;
  h.hot=h.wn>=30&&avg>h.base*RHYTHM_HEAT_RATIO&&avg>h.base+RHYTHM_HEAT_PLUS_MS?h.hot+1:0;
  h.ws=frameNowMs;h.wn=0;h.wsum=0;
  if(h.hot>=2){h.done=true;h.at=t;h.avg=Math.round(avg*10)/10;return true;}
  return false;
};
const RHYTHM_FACE_BOX=42,RHYTHM_FACE_ZOOM=1.28,RHYTHM_FACE_PAD=12;
const rhythmBakeMonsterFace=async(monster,dpr)=>{
  if(!monster||!monster.imageUrl||typeof document==='undefined')return null;
  // 焼く画素 / 顔の枠の1px。ノーツがいちばん手前で 1.28倍になるので、そこで画面の画素と1対1になる
  const ratio=RHYTHM_FACE_ZOOM*Math.max(1,Number(dpr)||1);
  const art=await bakeDyedMonsterCanvas({baseId:monster.baseId,src:monster.imageUrl,masuColors:monster.colors,spill:true},Math.round(RHYTHM_FACE_BOX*ratio));
  if(!art)return null;
  const pad=Math.ceil(RHYTHM_FACE_PAD*ratio),base=Math.round(RHYTHM_FACE_BOX*ratio),full=base+pad*2,artAt=Math.round((full-art.width)/2); // 尻尾の長い子は広く焼ける(まわりの余白 pad の中に収まる)

  const canvasOf=()=>{const c=document.createElement('canvas');c.width=full;c.height=full;return c;};
  // 弾ける演出のあいだは影なし(以前の CSS も filter:none にしていた)
  const plain=canvasOf(),plainCtx=plain.getContext('2d');
  if(!plainCtx)return null;
  plainCtx.drawImage(art,artAt,artAt);
  // filter:drop-shadow(0 1px 2px rgba(0,0,0,.58)) drop-shadow(0 0 4px rgba(253,224,71,.55)) と同じ順に重ねる。
  // canvas の shadowBlur は CSS の drop-shadow の2倍の値で同じぼけ方になる(ブラウザで測って合わせた)
  const shaded=canvasOf(),shadedCtx=shaded.getContext('2d');
  const glow=canvasOf(),glowCtx=glow.getContext('2d');
  if(!shadedCtx||!glowCtx)return null;
  shadedCtx.shadowColor='rgba(0,0,0,.58)';shadedCtx.shadowOffsetY=1*ratio;shadedCtx.shadowBlur=4*ratio;
  shadedCtx.drawImage(art,artAt,artAt);
  glowCtx.shadowColor='rgba(253,224,71,.55)';glowCtx.shadowBlur=8*ratio;
  glowCtx.drawImage(shaded,0,0);
  // box … 余白込みの一辺を「顔の枠(42px)の何倍か」で持つ。描くときはこれに拡大率を掛ける
  return {glow,plain,box:full/base};
};
// 曲の音をこの長さ待っても届かなければ、やめられる窓を出す(読み込みは続ける)
const RHYTHM_AUDIO_SLOW_MS=8000;
// 「曲を読み込んでいます」の窓の進み(2026-12-27 r1226-170 社長「この形で足す」)。大きさが分からない時は、数字を出さず、棒が流れて動いている事だけ分かる形にする
const RhythmSongLoadBar=({src})=>{
  const read=()=>{const p=src&&typeof MH_LOAD_PROGRESS!=='undefined'?MH_LOAD_PROGRESS.of(src):null;return p&&p.size>0?p:null;};
  const [p,setP]=useState(read);
  useEffect(()=>{setP(read());const t=setInterval(()=>setP(read()),250);return()=>clearInterval(t);},[src]);
  const mb=n=>(n/1e6).toFixed(1),rate=p?Math.max(0,Math.min(1,p.got/p.size)):0;
  return <div data-rhythm-load-bar={p?'size':'unknown'} role="progressbar" aria-live="off" aria-label="曲の読み込み" {...(p?{'aria-valuemin':0,'aria-valuemax':100,'aria-valuenow':Math.round(rate*100)}:{})} className="mt-4 w-full max-w-sm">
    <style>{'@keyframes mh-song-load{from{transform:translateX(-100%)}to{transform:translateX(400%)}}'}</style>
    {p&&<p className="mb-3 whitespace-nowrap font-black leading-none tabular-nums"><span className="text-[20px] text-white">{mb(p.got)}</span><span className="text-[13px] text-slate-300"> / {mb(p.size)}MB</span></p>}
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700">{p
      ?<div data-rhythm-load-fill className="h-full rounded-full bg-amber-400" style={{width:`${rate*100}%`,transition:'width .25s linear'}}/>
      :<div data-rhythm-load-fill className="h-full w-1/4 rounded-full bg-amber-400" style={{animation:'mh-song-load 1.4s linear infinite'}}/>}</div>
  </div>;
};
const RHYTHM_AUDIO_RECHECK_MS=120; // 3・2・1 のあと、曲の確かめをこれより長く待ったら、もう一度数える
const RHYTHM_AUDIO_STUCK_MS=1500; // 鳴らしてからこの長さ、曲の時計が 0 のままなら、鳴っていないとみなして確かめる
// ポーズから戻るときの数え方。開始のときの READY は要らない(もう構えている)ので 3→2→1 だけ
const RHYTHM_RESUME_COUNTDOWN_STEPS=Object.freeze(['3','2','1']);
// ビートクエストの番の始まりから最初のノーツまでの、いつもの助走(ms)。区間の頭(atMs)は最初のノーツの約1.3秒前にある
const QUEST_RESUME_LEAD_MS=1300;
// 一時停止の窓。ボタンは「金具の板」(41-game-buttons.jsx の .mhgx)。止めているあいだは、演奏中の表示(曲名・点・時間・ライフ)を隠す。
// 同じ中身が窓にあり、横画面では字が重なっていた(2026-12-22)。横は左に曲、右にボタンの2列(回した横にも効くよう data-pause-wide で決める)
const RHYTHM_PAUSE_CSS=`[data-rhythm-hud],[data-rhythm-song-clock]{visibility:hidden!important}
[data-rhythm-pause-menu]>h3{color:#fff6d8;letter-spacing:.12em;text-shadow:0 3px 0 #130c33}
[data-rhythm-pause-menu]>[data-rhythm-pause-info]{border:2px solid #6d62b5;border-radius:12px;background:#17112f}
[data-rhythm-pause-menu][data-pause-wide]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);column-gap:20px;row-gap:8px;align-content:center;justify-items:center;padding:12px 24px}
[data-rhythm-pause-menu][data-pause-wide]>*{grid-column:1}
[data-rhythm-pause-menu][data-pause-wide]>[data-rhythm-pause-actions]{grid-column:2;grid-row:1 / span 6;align-self:center}
`;

/* 曲が始まる前の幕(ジャケット・曲名・作曲者・難易度とレベル)。2026-10-10・社長の依頼。
   音源の読み込み・画面がそろうのを待つあいだと重ねて出し、READY→3→2→1 の前に閉じる。
   なので実際に増える待ちは「幕の長さ − 読み込みにかかった時間」だけで、カウントダウン・曲の頭・判定の時刻は動かない。
   ・はじめの1回は長め、同じ画面でのリトライは短め(何度もやり直す人を待たせない)
   ・タップで飛ばせる。ただしマルチは全員同じ長さで待つ(飛ばすと開始がずれる)
   ・軽量モード・演出「最小」では出さない。マルチだけは見た目を出さなくても待つ時間はそろえる */
// 2026-10-11 社長「ジャケットが出てから消えるまでが早い。伸ばして読み込みの猶予にするのもあり」。
//   1.8秒→3.0秒(リトライ0.9秒→1.4秒・社長が2案から選んだ)へ伸ばし、演奏前の準備(修理部・rhythmSongIntroHold)が済むまでは閉じない。
//   ・最短 … RHYTHM_SONG_INTRO_MS(リトライは _RETRY_MS)。準備が早く済んでもここまでは出す。幕が実際に描かれたフレームから数える(2026-10-21 社長「幕が見えてから3秒」)
//   ・最長 … RHYTHM_SONG_INTRO_MAX_MS。遅い端末で準備が済まなくても、ここで閉じてカウントダウンへ進む(準備は裏で続く)
//   ・タップで飛ばしたとき … 最短は待たないが、準備が済むまでは閉じない(最長は同じ)
//   ・マルチ … 全員そろえるため、最短=最長=RHYTHM_SONG_INTRO_MS(準備の待ちで延ばさない・飛ばせない)
//   ・閉じるときは RHYTHM_SONG_INTRO_CLOSE_MS かけて消す(この時間も最短・最長の内側に数えない。カウントダウンはそのあと)
const RHYTHM_SONG_INTRO_MS=3000;
const rhythmSongIntroNow=()=>typeof performance!=='undefined'?performance.now():Date.now();
const RHYTHM_SONG_INTRO_RETRY_MS=1400;
const RHYTHM_SONG_INTRO_MAX_MS=6000;
// 演奏前の準備(修理部)が幕の最長でも済まなかったとき、READY の前にもう一度だけ待つ上限
const RHYTHM_PREPARE_WAIT_MAX_MS=3000;
// 曲の読み込み・演奏前の準備・演奏のあいだの印(修理部ストックくんの「曲・画像の前もって落とし」が帯域と CPU を取り合わないよう止める用)。
// window.__mhSongPrepBusy … 決定の直後に true、曲が鳴り始める直前・やめたとき・画面を閉じたときに false('mh:song-prep-start' / 'mh:song-prep-end')
// window.__mhSongPlaying … 曲が鳴り始めたら true、曲の終わり・やめたとき・画面を閉じたときに false('mh:song-play-start' / 'mh:song-play-end')
// イベントは window へ出す CustomEvent(detail.songId)。値が変わったときだけ出す
// あわせて、準備中か演奏中のあいだは :root に data-mh-song-active を付ける(index.html が、演奏画面に隠れているアプリの外側の背景の絵を描かない。
// 季節の飾りの SVG の絵が、土台の層を塗り直すたびに描き直されて発熱の元になっていた。演奏画面が全部覆っているので見た目は同じ・2026-10-12)
const rhythmSongSignal=(flag,eventBase,on,songId)=>{try{if(typeof window==='undefined')return;const next=!!on;if(!!window[flag]===next)return;window[flag]=next;
  if(typeof document!=='undefined'&&document.documentElement){const root=document.documentElement;if(window.__mhSongPrepBusy||window.__mhSongPlaying)root.dataset.mhSongActive='1';else delete root.dataset.mhSongActive;}
  if(typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent(`${eventBase}-${next?'start':'end'}`,{detail:{songId:songId||''}}));}catch(e){}};
const rhythmSongPrepSignal=(on,songId)=>rhythmSongSignal('__mhSongPrepBusy','mh:song-prep',on,songId);
const rhythmSongPlaySignal=(on,songId)=>rhythmSongSignal('__mhSongPlaying','mh:song-play',on,songId);
const RHYTHM_SONG_INTRO_CLOSE_MS=240;
/* 演奏前の準備を幕へ渡す口(修理部ドライバーくんの「演奏前の準備」との決め事・2026-10-11)。
   rhythmSongIntroHold(promise) … 渡した Promise が済むまで幕を閉じない(何本でも。全部が済むまで待つ)。
   受け付けるのは「決定(beginRun)〜幕が閉じるまで」だけ。閉じたあとに渡されたものは待たない(false を返す)。
   失敗(reject)した Promise も「済んだ」と数える(幕が閉じなくなる事故を防ぐ)。最長 RHYTHM_SONG_INTRO_MAX_MS で必ず閉じる */
let rhythmSongIntroHolds=null;
const rhythmSongIntroHold=promise=>{
  const holds=rhythmSongIntroHolds;
  if(!holds||!promise||typeof promise.then!=='function')return false;
  const entry={done:false};holds.add(entry);
  Promise.resolve(promise).then(()=>{entry.done=true;},()=>{entry.done=true;});
  return true;
};
const rhythmSongIntroHoldsDone=holds=>!holds||[...holds].every(entry=>entry.done);
// 直前に幕を出した曲と難易度。同じものをもう一度遊ぶ(リスタート・結果からのリトライ)ときは短くする。
// メモリに置くだけで保存しない(アプリを開き直せば、はじめの1回はまた長めに出る)
let rhythmSongIntroLastKey='';
// 幕の難易度札の色。曲えらびの難易度の色(RHYTHM_DIFFICULTY_TONE)と同じ色相。
// Tailwindのクラスではなく色で持つのは、幕を外部CSSに頼らず必ず読める形で出すため
const RHYTHM_SONG_INTRO_DIFFICULTY_COLORS=Object.freeze({EASY:'#059669',NORMAL:'#0284c7',HARD:'#d97706',EXPERT:'#e11d48',MASTER:'#a21caf',HELL:'#7f1d1d',SINGULARITY:'#0b0714'});
// 演奏中の左上・一時停止の窓に出す、難易度の小さい札の色
const rhythmDifficultyChip=id=>id==='HELL'?'bg-red-900/90 text-red-200 ring-1 ring-red-500/70':id==='SINGULARITY'?'bg-black/90 text-amber-100 ring-1 ring-amber-200/80':'bg-fuchsia-700/85';
const rhythmSongIntroVisible=settings=>!!settings&&!settings.lightweightMode&&settings.effectAmount!=='MINIMAL';
// 作曲者の行。composer を持つ曲はそれを、よその作品の曲(credit)はその紹介文を出す。どちらも無ければ出さない
// 曲の前の画面の曲名の、字の大きさ(px)と行数。em は字の幅(英数字はおよそ0.6字ぶん・かな漢字は1字ぶん)の合計
//   縦 … 2行まで。24〜16px。折り返しで行の終わりが空くぶん、2行の9割で見積もる(320幅で「short ver.」が「sh…」で切れていた・2026-10-27)
//   横 … 20〜13px・1行。「円盤石の輪」(21-ring-load.jsx)の時だけ2行まで: 右に助手・左に吹き出しが居るので、低い横では
//        その間に収める。その幅は切り欠きの余白で変わるので、字の大きさは index.html の .rl-hero が --rl-em から決める
//        (前は幅の88%まで伸びて助手に重なり、いちばん長い曲名は「…」で切れていた・2026-12-24)
const rhythmIntroTitleFit=(title,isLandscape,ring,w=typeof window!=='undefined'?window.innerWidth:390)=>{
  const em=Math.max(1,[...String(title||'')].reduce((n,ch)=>n+(/[\x20-\x7e]/.test(ch)?.6:1),0));
  return isLandscape?{em,lines:ring?2:1,size:Math.max(13,Math.min(20,Math.floor((Math.min(w*.72,560)-16)/em)))}
    :{em,lines:2,size:Math.max(16,Math.min(24,Math.floor(Math.min(w-40,400)*2*.9/em)))};
};
const rhythmSongIntroCredit=song=>{if(!song)return '';if(typeof song.composer==='string'&&song.composer.trim())return `作曲: ${song.composer.trim()}`;return song.credit&&typeof song.credit.text==='string'?song.credit.text:'';};
// 曲の位置を「1:05」の形にする。ポーズ画面の「いまどのあたりか」に使う
const rhythmClockLabel=ms=>{const total=Math.max(0,Math.floor((Number(ms)||0)/1000));return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;};
// TAPを取った指が境界付近に残ると、iPhoneの接触中心が数px揺れただけでも
// floor(subLaneCoordinate)が隣へ変わり、同じ指で未来TAPを再判定していた。
// 判定ライン付近では1サブレーン約32〜38pxなので、.20は約6〜8px。
// 接触幅側の中心揺れdeadzone(6〜10px)と同程度だけを無視し、明確な横移動は残す。
const RHYTHM_TAP_REJUDGE_MOVE_SUBLANES=.20;
const rhythmAbilityEmoji=abilityId=>abilityId==='GENKI'?'💚':abilityId==='MUTEKI'?'🛡️':abilityId==='GAMAN'?'🧱':abilityId==='KONJO'?'🔥':abilityId==='HISSHI'?'🎯':abilityId==='ITAZURA'?'👻':'✨';
const rhythmAbilityTone=abilityId=>abilityId==='GENKI'?'border-emerald-300/50 bg-emerald-950/40 text-emerald-100'
  :abilityId==='MUTEKI'?'border-cyan-300/50 bg-cyan-950/40 text-cyan-100'
  :abilityId==='GAMAN'?'border-amber-300/50 bg-amber-950/40 text-amber-100'
  :abilityId==='KONJO'?'border-rose-300/50 bg-rose-950/40 text-rose-100'
  :abilityId==='HISSHI'?'border-lime-300/50 bg-lime-950/40 text-lime-100'
  :abilityId==='ITAZURA'?'border-violet-300/50 bg-violet-950/40 text-violet-100'
  :'border-white/20 bg-slate-900/60 text-slate-300';
// 能力ごとに「その能力になる血統」をまとめる。並びは RHYTHM_MONSTER_ABILITIES の順。
// 血統と子ごとの上書きの名前は rhythmAbilityHolderNames(data/rhythm-mode.js)が実データから作る。
// 公開前の子しかいない血統は出さない。子ごとの上書き(ドリーミィ)は血統のあとに子の名前で足す
const rhythmAbilityRows=()=>Object.values(RHYTHM_MONSTER_ABILITIES).map(ability=>{
  const {lineages,monsters}=rhythmAbilityHolderNames(ability.id);
  return {ability,lineages:[...lineages,...monsters]};
});
const rhythmSlotAbility=masu=>(masu&&masu.baseId)?rhythmMonsterAbilityForMonster(masu.baseId):null;

// モンスターノーツの説明。マスモン設定の画面へ置く「詳細」。
// 【2026-09-05・ユーザー指示】「マスモン設定のとこをUIやレイアウトを整えて。
//   モンスターノーツが何がつくかとか説明とかその辺の詳細を追加して」
// 能力の一覧は実データ(RHYTHM_MONSTER_ABILITIES / RHYTHM_MONSTER_ABILITY_BY_LINEAGE)から作る。
// 手で書き写すと、値を変えたときにここだけ古いまま残るため。
// 月蝕の、空中の判定線の色と太さ。奥の SVG(RhythmSkyStage)と、地上のノーツの上へ重ね直す絵(rhythmSkyCoverShape → drawSkyCover)の
// 両方がここを読む。片方だけ薄くすると、地上のノーツが空中の線を隠して「線の上」に見える(2026-11-24 r1119-165 で直し、12-22 に戻っていた)。
// 値は [太さpx, 色](下から順に、ごく弱い光・暗い縁・白い芯)。
// 断面(厚み)・ひし形の目盛り・山形の印は付けない(2026-12-24 社長「装飾ありすぎというか太くて邪魔」)
const RHYTHM_ECLIPSE_FRONT=Object.freeze({
  lines:[[9,'rgba(94,226,255,.15)'],[4.4,'rgba(3,17,44,.5)'],[2.2,'#e6fdff']],
});
// 見やすい視点(rhythmPlayView の clear)の、空中の面とその下の床の見え方。色・濃さ・厚みはここだけに置く(ほかの描き方が同じ見え方にするときも、ここを読む)。
//   glass … 空中の面。奥は透け、手前ほど深い色(下の道が一段下に沈む)
//   shade … 空中の線のすぐ下の床に落ちる影の帯。share・max は長さ(空中と地上の線の間に対する割合・上限%)。
//           note は、出てきた地上のノーツにかかる長さ(px)と濃さ。床より薄くする(ノーツは読む物なので、出てきた瞬間から見えるように)
//   rail … 面の下に見える、地上の道のふちを沈める濃さ
//   dim … 面の下を通る地上のノーツを暗くする割合。床の側を glass で沈めてあるので、ノーツは月蝕(RHYTHM_SKY_COVER_DIM)より明るく残す
const RHYTHM_CLEAR_DECK=Object.freeze({
  glass:[[0,'#070b2e',0],[.3,'#070b2e',.24],[.72,'#081240',.44],[1,'#0b2a60',.5]],
  shade:{share:.2,max:4.4,rgb:'3,4,15',alpha:.46,note:{px:9,alpha:.24}},
  rail:.5,
  dim:.11,
});
// 演奏・鑑賞・観戦で同じ位置を通す。地上の道の縁を、奥行きごとの高さだけ上げる。
function rhythmSkyPlane(eclipse,clear=false){
  const line=RHYTHM_JUDGMENT_LINE_Y.ratio,steps=24,top=.03,pts=[];
  for(let i=0;i<=steps;i++){const y=top+(line-top)*i/steps;pts.push({y:(y-rhythmSkyLiftRatio(y))*100,l:rhythmProjectBoundary(0,y)*100,r:rhythmProjectBoundary(RHYTHM_LANE_COUNT,y)*100,gy:y*100});}
  const f=v=>v.toFixed(2);
  const left=pts.map(p=>`${f(p.l)},${f(p.y)}`),right=pts.map(p=>`${f(p.r)},${f(p.y)}`).reverse();
  const last=pts[pts.length-1];
  const dividers=Array.from({length:RHYTHM_LANE_COUNT-1},(_,k)=>pts.map(p=>{const y=p.gy/100;return `${f(rhythmProjectBoundary(k+1,y)*100)},${f(p.y)}`;}).join(' '));
  const floorL=pts.map(p=>`${f(p.l)},${f(p.gy)}`),floorR=pts.map(p=>`${f(p.r)},${f(p.gy)}`).reverse();
  const rise=Math.max(0,last.gy-last.y); // 空中と地上の判定線の間
  // 両脇の面取りは境界の内側だけ。奥では道幅と一緒に細くなる。
  const sides=eclipse?['l','r'].map(edge=>{
    const surface=edge==='l'?left:right.slice().reverse();
    return surface.concat(pts.map(p=>`${f(p[edge]+(edge==='l'?1:-1)*(p.r-p.l)*.017)},${f(p.y)}`).reverse()).join(' ');
  }):null;
  // 曲線の道なら各点、直線の道なら四隅で十分。地上の板にだけ重ねる透明な面。
  const cover=eclipse?(RHYTHM_PROJECTION_CURVE===1&&RHYTHM_SKY_RISE_MODE.id!=='C'?[pts[0],last]:pts):null;
  const pane=cover?[...cover.flatMap(p=>[p.l,p.y]),...cover.slice().reverse().flatMap(p=>[p.r,p.y])]:null;
  const bars=cover?Array.from({length:RHYTHM_LANE_COUNT-1},(_,k)=>cover.flatMap(p=>[rhythmProjectBoundary(k+1,p.gy/100)*100,p.y])):null;
  // 空中の道より下に続く透明な面を毎コマ合成しない。空中の線の太さ(9px)のぶんを残す。傾き・視点はこの面全体を後から動かす。
  const airHeight=eclipse?Math.min(100,Math.ceil(8+last.y+2)):100;
  return {eclipse,clear,rise,sides,pane,bars,airHeight,floor:[...floorL,...floorR].join(' '),poly:[...left,...right].join(' '),leftEdge:left.join(' '),rightEdge:pts.map(p=>`${f(p.r)},${f(p.y)}`).join(' '),dividers,front:{l:last.l,r:last.r,y:last.y,gy:last.gy,
      // 空中の判定線の高さで見えている道(地面)の左右の端。線の長さはここに合わせる(2026-10-11 社長: マスモンにかからないように)
      roadL:rhythmProjectBoundary(0,Math.max(0,last.y/100))*100,roadR:rhythmProjectBoundary(RHYTHM_LANE_COUNT,Math.max(0,last.y/100))*100},
    markers:Array.from({length:RHYTHM_LANE_COUNT+1},(_,k)=>rhythmProjectBoundary(k,last.gy/100)*100),
    posts:[[last.l,last.gy,last.l,last.y],[last.r,last.gy,last.r,last.y]].map(a=>a.map(f)),
    // 奥のほうで地上の道と空中の道をつなぐ柱(案E の elp)。左右のふちの、奥から4割の所
    // (道の上の端では地上と空中が1点に寄って柱が見えないので、見える所まで手前へ出す)
    farPosts:(p=>[[p.l,p.gy,p.l,p.y],[p.r,p.gy,p.r,p.y]].map(a=>a.map(f)))(pts[Math.round(steps*.4)])};
}
// 空中の段の舞台(試作・2026-10-10・社長「見た目にもっと力いれてほしい」「奥行き感」)。
// 道と同じ台形を空中の高さへ持ち上げた「空中の面」に、レーンの区切り・奥から手前へ流れる光・光る縁・手前の光の柱・空中の判定ラインを描く。
// 色は rhythmSkyTheme()(空中のノーツの案ごと)。プレイエリアを 0〜100 の座標で描くので、画面の大きさに合わせて伸びる
// still … 軽量モード・演出量「最小」のときは、空中の道の流れる光と明滅を止める(2026-10-13・HELL でもオプションが同じように効くように)
function RhythmSkyStage({plane,still=false}){
  const theme=rhythmSkyTheme();if(theme.fx)Object.assign(RHYTHM_SKY_FX,theme.fx);
  // 空中の面・縁・柱・判定線は道の線と同じ白〜薄紫(改善部: 赤い枠が画面を占めて今の曲と並べると浮く。赤はノーツだけにする)
  const c='221,214,254',f=v=>Number(v).toFixed(2),fr=plane.front;
  const skyLaneLook=RHYTHM_SKY_LANE_LOOK.id,mk=Array.isArray(plane.markers)?plane.markers:[];
  // 空中の判定線の左右の端。'sky'(見やすさの案)は空中の道の手前の端=空中のノーツが着く幅。'road'(いま)は地上の道の幅+左右の余白
  const skyLineX=rhythmSkyLineX(plane);
  // 判定線を上へ動かしたときも、手前の縁を奥行き用のマスクで消さない。
  // 高さと viewBox を同じ比率で縮め、奥のぼかしの位置は画面全体に対する割合のまま保つ。
  const airHeight=plane.airHeight||100;
  const eclipseFadeEnd=Math.min(28,Math.max(1,fr.y*.8))*100/airHeight;
  const eclipseFade=plane.eclipse?'linear-gradient(transparent,#0007 '+(eclipseFadeEnd*.46)+'%,#000 '+eclipseFadeEnd+'%)':undefined;
  const deck=plane.clear?RHYTHM_CLEAR_DECK:null,onDeck=deck&&skyLaneLook!=='none';
  // 見やすい視点: 空中の線の下の床に落ちる影の帯(地上の道の幅だけ)と、面の下に見える地上の道のふちを沈める帯。
  // どちらも床にある物なので、空中の面とは別の1枚にし、道が動く段では地上の道と一緒に動かす(rhythmEclipseCamera の data-clear-floor)
  const floor=onDeck?(()=>{
    const x=(k,y)=>f(rhythmProjectBoundary(k,Math.min(1,y/100))*100),y0=fr.y,y1=y0+Math.min(deck.shade.share*plane.rise,deck.shade.max),N=RHYTHM_LANE_COUNT,high=Math.min(100,Math.ceil(y1+1));
    const shape=list=>list.map(([k,y])=>`${x(k,y)},${f(y)}`).join(' '),rail=(k,a,b)=>shape([[k+a,3],[k+b,3],[k+b,fr.y],[k+a,fr.y]]);
    return <svg data-clear-floor="" viewBox={'0 0 100 '+high} preserveAspectRatio="none" aria-hidden="true"
      style={{position:'absolute',inset:'0 0 auto',width:'100%',height:high+'%',pointerEvents:'none',overflow:'visible',zIndex:1}}>
      <defs><linearGradient id="mhClearShade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`rgb(${deck.shade.rgb})`} stopOpacity={deck.shade.alpha}/><stop offset=".45" stopColor={`rgb(${deck.shade.rgb})`} stopOpacity={deck.shade.alpha*.42}/><stop offset="1" stopColor={`rgb(${deck.shade.rgb})`} stopOpacity="0"/></linearGradient>
      <linearGradient id="mhClearRail" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stopColor="#070b2e" stopOpacity="0"/><stop offset=".4" stopColor="#070b2e" stopOpacity={deck.rail}/></linearGradient></defs>
      <polygon points={rail(0,-.2,.14)} fill="url(#mhClearRail)"/><polygon points={rail(N,-.14,.2)} fill="url(#mhClearRail)"/>
      <polygon points={shape([[0,y0],[N,y0],[N,y1],[0,y1]])} fill="url(#mhClearShade)"/>
    </svg>;
  })():null;
  // 動かす箱(div)と、奥をぼかす絵(svg)を分ける。箱に直にマスクを付けると、iPhone では面がマスクの分もう1枚増え、毎コマ重ね直す(道の SVG も同じ形。rhythm-lane-svg.js の mount)
  if(plane.eclipse)return <>{floor}<div data-rhythm-sky-stage="" data-eclipse-air="" aria-hidden="true" style={{position:'absolute',inset:'0 0 auto',width:'100%',height:airHeight+'%',pointerEvents:'none',zIndex:2}}><svg viewBox={'0 0 100 '+airHeight} preserveAspectRatio="none"
    style={{position:'absolute',inset:0,width:'100%',height:'100%',overflow:'visible',maskImage:eclipseFade,WebkitMaskImage:eclipseFade}}>
    {/* 中央は透かし、両脇のふちと手前の細い線だけで空中の面を見せる。判定線の上には短い横線を増やさない。 */}
    <defs><linearGradient id="mhEclipseGlass" x1="0" y1="0" x2="0" y2="1">
      {(deck?deck.glass:[[0,'#103572',0],[.55,'#0e426e',.13],[1,'#1b74a4',.17]]).map(([at,color,alpha])=><stop key={at} offset={at} stopColor={color} stopOpacity={alpha}/>)}
    </linearGradient>
    <linearGradient id="mhEclipseBevel" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".08" stopColor="#558cea" stopOpacity="0"/>
      <stop offset=".57" stopColor="#5cdeff" stopOpacity=".26"/>
      <stop offset=".74" stopColor="#e9ffff" stopOpacity=".63"/>
      <stop offset=".77" stopColor="#b0eeff" stopOpacity=".22"/>
      <stop offset="1" stopColor="#91faff" stopOpacity=".52"/>
    </linearGradient></defs>
    {skyLaneLook!=='none'&&<g opacity={(skyLaneLook==='el'||skyLaneLook==='elp')?.58:1}>
    <polygon points={plane.poly} fill="url(#mhEclipseGlass)"/>
    {plane.dividers.map((pts,i)=><polyline key={i} points={pts} stroke="#8cedff" strokeOpacity=".23" strokeWidth="1" fill="none" vectorEffect="non-scaling-stroke"/>)}
    {[plane.leftEdge,plane.rightEdge].map((pts,i)=><g key={i}>
      <polygon points={plane.sides[i]} fill="url(#mhEclipseBevel)"/>
      <polyline points={pts} stroke="#103660" strokeOpacity=".9" strokeWidth="4" fill="none" vectorEffect="non-scaling-stroke"/>
      <polyline points={pts} stroke="#a6faff" strokeWidth="1.65" fill="none" vectorEffect="non-scaling-stroke"/>
    </g>)}
    </g>}
    {RHYTHM_ECLIPSE_FRONT.lines.map(([px,col])=><line key={col} x1={fr.l} x2={fr.r} y1={fr.y} y2={fr.y}
      stroke={col} strokeWidth={px} vectorEffect="non-scaling-stroke"/>)}
  </svg></div></>;
  // 案D の面と柱の形(0〜100 の座標)。面は空中の判定線から奥へ SKY_LANE_DEPTH だけ。持ち上げ方は skyPlane と同じ式
  const skyLaneD=(()=>{
    if(!/^d[12][lm]$/.test(skyLaneLook))return null;
    const SKY_LANE_DEPTH=.14,line=RHYTHM_JUDGMENT_LINE_Y.ratio,base=rhythmProjectionScale(line),steps=8,ys=[];
    for(let i=0;i<=steps;i++)ys.push(line-SKY_LANE_DEPTH+SKY_LANE_DEPTH*i/steps);
    const lift=y=>(y-rhythmSkyLiftRatio(y))*100; // 空中の持ち上げは rhythmSkyLiftRatio(上端で0)と同じ
    const at=(k,y)=>`${f(rhythmProjectBoundary(k,y)*100)},${f(lift(y))}`;
    const surface=[...ys.map(y=>at(0,y)),...ys.slice().reverse().map(y=>at(RHYTHM_LANE_COUNT,y))].join(' ');
    const dividers=Array.from({length:RHYTHM_LANE_COUNT+1},(_,k)=>ys.map(y=>at(k,y)).join(' '));
    const k=skyLaneLook.endsWith('m')?{fill:'.1',div:'.22',edge:'.45',postOuter:'.32',postInner:'.1'}:{fill:'.055',div:'.13',edge:'.28',postOuter:'.2',postInner:'.06'};
    return {surface,dividers,k,allPosts:skyLaneLook.startsWith('d2')};
  })();
  const skyELook=skyLaneLook==='em'?{fill:'.13',div:'.32',edge:'.6'}:skyLaneLook==='el'||skyLaneLook==='elp'?{fill:'.06',div:'.16',edge:'.32',posts:skyLaneLook==='elp'}:null;
  return <svg data-rhythm-sky-stage data-rhythm-sky-still={still?'1':undefined} viewBox="0 0 100 100" preserveAspectRatio="none" style={{position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none',overflow:'visible',zIndex:2}}>
    <style>{`[data-rhythm-sky-still] *{animation:none!important}@keyframes mhSkyFlow{from{transform:translateY(-12px)}to{transform:translateY(${f(fr.y)}px)}}[data-rhythm-sky-flow]{animation:mhSkyFlow 1.3s linear infinite}[data-rhythm-sky-flow="2"]{animation-delay:-.65s}@keyframes mhSkyPulse{0%,100%{opacity:.55}50%{opacity:1}}[data-rhythm-sky-pulse]{animation:mhSkyPulse 1.3s ease-in-out infinite}@media (prefers-reduced-motion:reduce){[data-rhythm-sky-flow],[data-rhythm-sky-pulse]{animation:none}}`}</style>
    <defs>
      <linearGradient id="mhSkyFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`rgb(${c})`} stopOpacity="0"/><stop offset=".55" stopColor={`rgb(${c})`} stopOpacity=".04"/><stop offset="1" stopColor={`rgb(${c})`} stopOpacity=".2"/></linearGradient>
      <linearGradient id="mhSkyBand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`rgb(${c})`} stopOpacity="0"/><stop offset=".5" stopColor={`rgb(${c})`} stopOpacity=".22"/><stop offset="1" stopColor={`rgb(${c})`} stopOpacity="0"/></linearGradient>
      <linearGradient id="mhSkyPost" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor={`rgb(${c})`} stopOpacity="0"/><stop offset="1" stopColor={`rgb(${c})`} stopOpacity=".55"/></linearGradient>
      <linearGradient id="mhSkyFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`rgb(${RHYTHM_SKY_LOOK.floor.topRgb})`} stopOpacity={RHYTHM_SKY_LOOK.floor.topAlpha}/><stop offset="1" stopColor={`rgb(${RHYTHM_SKY_LOOK.floor.bottomRgb})`} stopOpacity={RHYTHM_SKY_LOOK.floor.bottomAlpha}/></linearGradient>
      <clipPath id="mhSkyClip"><polygon points={plane.poly}/></clipPath>
    </defs>
    {/* 案Z: 道(地面)を薄い紫の無地にする。床の影(床より暗い)が見えるように。参考の道も無地の紫。空中の譜面の曲だけ */}
    <polygon points={plane.floor} fill="url(#mhSkyFloor)"/>
    {/* 空中のレーンの見える化(試作・2026-10-11 社長「空中レーンもうまいこと視覚化できないかな？邪魔にならない程度に」)。
        空中のレーン=地上の判定ラインの道幅(6レーン)をそのまま空中の判定線の高さへ持ち上げた範囲。
        どの案も演奏の始めに1回置くだけの動かない線・面で、毎コマの描く数は増えない。デバッグの切り替え(RHYTHM_SKY_LANE_LOOK)で選ぶ。既定は案E はっきり(RHYTHM_SKY_LANE_LOOK_DEFAULT) */}
    {skyLaneLook==='a'&&<g data-rhythm-sky-lane-look="a">
      <rect x={f(mk[0])} y={f(fr.y-2.4)} width={f(mk[mk.length-1]-mk[0])} height="3.6" fill="rgb(226,232,240)" fillOpacity=".07"/>
      <line x1={f(mk[0])} y1={f(fr.y-2.4)} x2={f(mk[mk.length-1])} y2={f(fr.y-2.4)} stroke="rgb(226,232,240)" strokeOpacity=".2" strokeWidth="1" vectorEffect="non-scaling-stroke"/>
      {mk.map((x,k)=><line key={k} x1={f(x)} y1={f(fr.y-2.4)} x2={f(x)} y2={f(fr.y+1.2)} stroke="rgb(226,232,240)" strokeOpacity={k===0||k===mk.length-1?'.35':'.14'} strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
    </g>}
    {skyLaneLook==='b'&&<g data-rhythm-sky-lane-look="b">
      {mk.map((x,k)=><line key={k} x1={f(x)} y1={f(fr.y-3)} x2={f(x)} y2={f(fr.y+1.4)} stroke="rgb(226,232,240)" strokeOpacity={k===0||k===mk.length-1?'.5':'.28'} strokeWidth={k===0||k===mk.length-1?'1.6':'1.1'} vectorEffect="non-scaling-stroke"/>)}
    </g>}
    {skyLaneLook==='c'&&<g data-rhythm-sky-lane-look="c">
      {mk.map((x,k)=><line key={k} x1={f(x)} y1={f(fr.gy)} x2={f(x)} y2={f(fr.y)} stroke="rgb(226,232,240)" strokeOpacity={k===0||k===mk.length-1?'.16':'.07'} strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
    </g>}
    {/* 案D(2026-10-11 社長「通常レーンと柱で繋いだ薄めの空中レーンとかどうなんだろ？」): 案A の面+案C の柱を組み合わせた形。
        面 … 空中の判定線から奥へ少しだけ(道の高さの SKY_LANE_DEPTH)、地上のレーンを持ち上げた形の6レーン(区切りつき)。
        柱 … 地上の判定ラインから空中の判定線まで、まっすぐ上へ(空中のレーンは地上のレーンを真上へ持ち上げたものなので)。
             D1 は道の左右の端の2本だけ(この高さでは道の外を通るので地上のノーツにかからない)・D2 は区切りごとの7本(内側はごく薄く)。
        濃さは l(薄め)/ m(やや見える)の2段。どれも演奏の始めに1回置くだけ */}
    {skyLaneD&&<g data-rhythm-sky-lane-look={skyLaneLook}>
      <polygon points={skyLaneD.surface} fill="rgb(226,232,240)" fillOpacity={skyLaneD.k.fill}/>
      {skyLaneD.dividers.map((pts,k)=><polyline key={k} points={pts} fill="none" stroke="rgb(226,232,240)" strokeOpacity={k===0||k===skyLaneD.dividers.length-1?skyLaneD.k.edge:skyLaneD.k.div} strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
      {mk.map((x,k)=>(skyLaneD.allPosts||k===0||k===mk.length-1)&&<line key={`p${k}`} x1={f(x)} y1={f(fr.gy)} x2={f(x)} y2={f(fr.y)} stroke="rgb(226,232,240)" strokeOpacity={k===0||k===mk.length-1?skyLaneD.k.postOuter:skyLaneD.k.postInner} strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
    </g>}
    {/* 案E(2026-10-11 社長「通常の地上のレーンを空中用に立体的にもう1本出すイメージ」): 地上の道と同じ透視・同じ6レーン・同じ幅の道を、
        奥(道の上の端)から空中の判定線まで、まるごと空中の高さへ浮かせて描く(形は skyPlane の poly・dividers・leftEdge/rightEdge)。
        中は半透明で地上の道とノーツが透ける。区切りとふちは地上より細く薄く。el(薄め)/ em(はっきり)、elp は薄め+奥で地上の道とつなぐ柱。
        演奏の始めに1回置くだけ */}
    {skyELook&&<g data-rhythm-sky-lane-look={skyLaneLook}>
      <polygon points={plane.poly} fill="rgb(226,232,240)" fillOpacity={skyELook.fill}/>
      {plane.dividers.map((pts,k)=><polyline key={k} points={pts} fill="none" stroke="rgb(226,232,240)" strokeOpacity={skyELook.div} strokeWidth=".8" vectorEffect="non-scaling-stroke"/>)}
      {[plane.leftEdge,plane.rightEdge].map((pts,k)=><polyline key={`e${k}`} points={pts} fill="none" stroke="rgb(226,232,240)" strokeOpacity={skyELook.edge} strokeWidth="1.2" vectorEffect="non-scaling-stroke"/>)}
      {skyELook.posts&&plane.farPosts.map((a,k)=><line key={`p${k}`} x1={a[0]} y1={a[1]} x2={a[2]} y2={a[3]} stroke="rgb(226,232,240)" strokeOpacity={skyELook.edge} strokeWidth="1" vectorEffect="non-scaling-stroke"/>)}
    </g>}
    {/* 案Z(2026-10-11・社長の決定): 空中の面・縁・柱・字は無し。空中の判定の線は薄紫の細い線1本だけ
        (6px の淡い帯+中心2px。白は空中のものと押した光だけに使うので、線は白にしない)。
        2026-10-11 社長「空中線が左右に伸びすぎてマスモンにかかってるのが気になる」→ 横いっぱいをやめ、
        線の高さで見えている道の幅(front.roadL/roadR)に左右 RHYTHM_SKY_LOOK.line.marginPct(プレイエリアの幅の%)だけ足した長さにする */}
    <line x1={f(skyLineX[0])} y1={f(fr.y)} x2={f(skyLineX[1])} y2={f(fr.y)} stroke={`rgb(${RHYTHM_SKY_LOOK.line.bandRgb})`} strokeOpacity={RHYTHM_SKY_LOOK.line.bandAlpha} strokeWidth={RHYTHM_SKY_LOOK.line.bandPx} vectorEffect="non-scaling-stroke"/>
    <line x1={f(skyLineX[0])} y1={f(fr.y)} x2={f(skyLineX[1])} y2={f(fr.y)} stroke={`rgb(${RHYTHM_SKY_LOOK.line.coreRgb})`} strokeOpacity={RHYTHM_SKY_LOOK.line.coreAlpha} strokeWidth={RHYTHM_SKY_LOOK.line.corePx} vectorEffect="non-scaling-stroke"/>
  </svg>;
}
// 空中の判定線の左右の端(0〜100 の座標)。'sky'(見やすさの案)は空中の道の手前の端、'road'(いま)は地上の道の幅+左右の余白
function rhythmSkyLineX(plane){const fr=plane.front;return plane.eclipse||RHYTHM_SKY_LOOK.line.span==='sky'?[fr.l,fr.r]:[fr.roadL-RHYTHM_SKY_LOOK.line.marginPct,fr.roadR+RHYTHM_SKY_LOOK.line.marginPct];}
// 地上のノーツを空中の段の「下」に見せる(2026-11-24 r1119-165 社長の選択「案J 地上を少し暗く」)。
//   社長「空中レーンって薄いレーンが全体にある感じじゃん？ 地上レーンはこのレーン裏に出すような表示でできない？」
//   「できたら今までと空中レーンの見た目は変えないで明確に下にあるようにしたい」
// 空中の面・区切り・ふち・空中の判定線は SVG(RhythmSkyStage・ノーツより奥)にあるので、地上のノーツが空中の判定線を通ると、ノーツが線を隠して「線の上」に見えていた。
// ノーツの canvas で、地上のノーツを描いたあと・空中のノーツを描く前に、同じ面と線を「今描いてあるノーツの上にだけ」重ね直す(RHYTHM_CANVAS_RENDERER.drawSkyCover)。
// ノーツの無い所は SVG のまま(見た目は今と同じ・二重にならない)。ノーツの上だけ、面と線がノーツの手前に来たのと同じ絵になる。
// あわせて、空中の面と重なる所の地上のノーツを 15% だけ暗くする。形・色・濃さ・太さは RhythmSkyStage と同じ値から取る。
// オプション「空中の道の見え方」: はっきり(em)・控えめ(el/elp)は面ごと重ね直す。なし(none)ほか面の無い見た目は、空中の判定線だけ重ね直し、地上は暗くしない
const RHYTHM_SKY_COVER_DIM=.15;
// 2つの半透明の色を続けて塗ったのと同じになる、1つの色(下から順に渡す)
const rhythmStackColors=([r0,g0,b0,a0],[r1,g1,b1,a1])=>{const a=1-(1-a0)*(1-a1),k=a0*(1-a1);return `rgba(${[[r0,r1],[g0,g1],[b0,b1]].map(([u,v])=>Math.round((u*k+v*a1)/a)).join(',')},${a.toFixed(3)})`;};
function rhythmSkyCoverShape(plane){
  if(!plane)return null;
  const nums=str=>String(str).trim().split(/\s+/).flatMap(q=>q.split(',').map(Number));
  const look=RHYTHM_SKY_LANE_LOOK.id,L=RHYTHM_SKY_LOOK.line,[x0,x1]=rhythmSkyLineX(plane);
  // 月蝕も同じ決まり(案J)。面の塗りと「1割5分暗く」は、塗る回数を増やさないよう1つの色にまとめる(暗くする色を先に、面の色を上に重ねた値)。
  // 空中の線は、奥の SVG と同じ値(RHYTHM_ECLIPSE_FRONT)を1枚の絵に焼いて重ねる
  if(plane.eclipse){
    const thin=look==='el'||look==='elp',on=look!=='none';
    return {key:'eclipse:'+(plane.clear?'clear:':'')+look+'|'+plane.poly,clear:plane.clear===true,poly:on?plane.pane:null,
      fill:rhythmStackColors([10,5,30,plane.clear?RHYTHM_CLEAR_DECK.dim:RHYTHM_SKY_COVER_DIM],[15,66,108,thin?.06:.105]),edges:[],dividers:on?plane.bars:[],div:`rgba(140,237,255,${thin?.133:.23})`,divPx:1,
      front:RHYTHM_ECLIPSE_FRONT,shade:on&&plane.clear?RHYTHM_CLEAR_DECK.shade:null,line:{x0,x1,y:plane.front.y}};
  }
  // 濃さは RhythmSkyStage の skyELook(案E はっきり/薄め)と同じ
  const k=look==='em'?{fill:.13,div:.32,edge:.6}:look==='el'||look==='elp'?{fill:.06,div:.16,edge:.32}:null,c='226,232,240';
  return {key:`${look}|${plane.poly}`,poly:k?nums(plane.poly):null,dividers:k?plane.dividers.map(nums):[],edges:k?[nums(plane.leftEdge),nums(plane.rightEdge)]:[],
    fill:k?`rgba(${c},${k.fill})`:'',div:k?`rgba(${c},${k.div})`:'',divPx:.8,edge:k?`rgba(${c},${k.edge})`:'',edgePx:1.2,
    line:{x0,x1,y:plane.front.y,band:`rgba(${L.bandRgb},${L.bandAlpha})`,bandPx:L.bandPx,core:`rgba(${L.coreRgb},${L.coreAlpha})`,corePx:L.corePx},
    dim:k?`rgba(10,5,30,${RHYTHM_SKY_COVER_DIM})`:''};
}
// 縦画面の空中の高さの差を切り替える(デバッグ専用・2026-10-11 社長「中間を作って見比べる」)。保存は新しいキー mh_sky_lift_portrait_proto だけ。
// 横画面は39%のまま。ふつうのプレイ(この画面を通らない)は16%のまま
function RhythmSkyLiftSwitch(){
  const read=()=>{try{const v=Number(localStorage.getItem('mh_sky_lift_portrait_proto'));return v===25||v===39?v:16;}catch(e){return 16;}};
  const [value,setValue]=useState(read);
  const pick=v=>{try{if(v===16)localStorage.removeItem('mh_sky_lift_portrait_proto');else localStorage.setItem('mh_sky_lift_portrait_proto',String(v));}catch(e){}setValue(v);};
  return <section data-rhythm-sky-lift-switch className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">縦画面の空中の高さの差(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">空中と地上の判定ラインの差(画面の高さに対する割合)。横画面は39%のまま。ここで選んだ値は縦画面の試作の HELL だけに効きます。</p>
    <div className="mt-2 grid grid-cols-3 gap-2">{[16,25,39].map(v=><button key={v} type="button" data-rhythm-sky-lift={v} aria-pressed={value===v} onClick={()=>pick(v)} className={`min-h-[44px] rounded-xl text-sm font-black ${value===v?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{v}%{v===16?'(いま)':''}</button>)}</div></section>;
}
// 空中の受け付けの境目を、その人の構えに合わせて下げる(デバッグ専用・2026-10-12 社長「HELL の操作性」)。保存は新しいキー mh_sky_reach_adapt_proto だけ。
// 既定は入(2026-10-12 社長の決定)。切は境目が固定(地上の線の少し上)。入は、地上を線より下で押す人ほど空中の境目も下がる。次の演奏から効く
function RhythmSkyReachAdaptSwitch(){
  const [on,setOn]=useState(()=>!!RHYTHM_SKY_REACH_ADAPT.on);
  // 選んだ値は '1'(入)/'0'(切)で残す(既定は入。切を選んだ人の選択を消さない)
  const set=v=>{try{localStorage.setItem('mh_sky_reach_adapt_proto',v?'1':'0');}catch(e){}RHYTHM_SKY_REACH_ADAPT.on=v;RHYTHM_SKY_REACH_ADAPT.reset();setOn(v);};
  return <section data-rhythm-sky-reach-adapt className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">空中の受け付けを構えに合わせる(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">親指で判定ラインより下を押す人は、空中へ指を上げきれずに空中のノーツが取れないことがあります。入(既定)のときは、地上を押す深さのぶんだけ空中の受け付けの境目を下げます。空中のある HELL だけに効きます。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{[[false,'切'],[true,'入(既定)']].map(([v,label])=><button key={label} type="button" data-rhythm-sky-reach-adapt-pick={v?'on':'off'} aria-pressed={on===v} onClick={()=>set(v)} className={`min-h-[44px] rounded-xl text-sm font-black ${on===v?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{label}</button>)}</div></section>;
}
// SKY TAP の見た目の案を切り替える(デバッグ専用・2026-10-11 社長「スカイは透明だけどちょっと見にくい」)。保存は新しいキー mh_sky_box_look_proto だけ。
// ふつうのプレイ(この画面を通らない)はいまの案Zのまま
// HELL の見やすさの案を切り替える(デバッグ専用・2026-10-12)。保存は新しいキー mh_hell_vis_proto だけ。既定は案2 はっきり(RHYTHM_HELL_VIS_DEFAULT)
function RhythmHellVisSwitch(){
  const [value,setValue]=useState(()=>RHYTHM_HELL_VIS.id);
  const pick=v=>{RHYTHM_HELL_VIS.set(v);setValue(RHYTHM_HELL_VIS.id);};
  return <section data-rhythm-hell-vis-switch className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">HELL の見やすさ(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">空中の判定線の長さ・空中の板の明るさ・空中スライドの色・板の影をまとめて切り替えます。地上の5難易度は変わりません。演奏を始め直すと効きます。</p>
    <div className="mt-2 grid grid-cols-3 gap-2">{Object.keys(RHYTHM_HELL_VIS_LABELS).map(v=><button key={v} type="button" data-rhythm-hell-vis-pick={v} aria-pressed={value===v} onClick={()=>pick(v)} className={`min-h-[44px] rounded-xl text-[11px] font-black ${value===v?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{RHYTHM_HELL_VIS_LABELS[v]}</button>)}</div></section>;
}
// 空中を叩いたときの手ごたえの案を切り替える(デバッグ専用・2026-10-12)。保存は新しいキー mh_hell_sky_hit_proto(柱の光・既定は奥まで)と mh_hell_sky_text_proto(判定の文字の位置・既定は線の下)だけ
function RhythmHellSkyHitSwitch(){
  const [value,setValue]=useState(()=>RHYTHM_HELL_SKY_HIT.id),[text,setText]=useState(()=>RHYTHM_HELL_SKY_TEXT.id);
  const pick=v=>{RHYTHM_HELL_SKY_HIT.set(v);setValue(RHYTHM_HELL_SKY_HIT.id);};
  const pickText=v=>{RHYTHM_HELL_SKY_TEXT.set(v);setText(RHYTHM_HELL_SKY_TEXT.id);};
  const btn=(on,label,onClick,key)=><button key={key} type="button" aria-pressed={on} onClick={onClick} className={`min-h-[44px] rounded-xl text-[11px] font-black ${on?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{label}</button>;
  return <section data-rhythm-hell-sky-hit-switch className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">空中を叩いたときの手ごたえ(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">柱の光: 空中の線の高さにレーンの柱の光(白紫)。既定は空中のレーンの奥まで伸ばす形(短い柱も選べる)。判定の文字: 既定は空中の線のすぐ下。地上の5難易度は変わりません。演奏を始め直すと効きます。</p>
    <div className="mt-2 grid grid-cols-3 gap-2" data-rhythm-hell-sky-hit-row>{[['off','柱の光 切'],['on','短い柱'],['far','奥まで(既定)']].map(([v,l])=><span key={v} data-rhythm-hell-sky-hit-pick={v} className="contents">{btn(value===v,l,()=>pick(v),v)}</span>)}</div>
    <div className="mt-2 grid grid-cols-2 gap-2" data-rhythm-hell-sky-text-row>{[['below','文字 線の下(既定)'],['above','文字 線の上(前)']].map(([v,l])=><span key={v} data-rhythm-hell-sky-text-pick={v} className="contents">{btn(text===v,l,()=>pickText(v),v)}</span>)}</div></section>;
}
// 地上の判定の文字の置き場所の案を切り替える(デバッグ専用・2026-10-12)。保存は新しいキー mh_rhythm_judge_text_pos_proto だけ。既定は「いま」
function RhythmJudgeTextPosSwitch(){
  const [value,setValue]=useState(()=>RHYTHM_JUDGE_TEXT_POS.id);
  const pick=v=>{RHYTHM_JUDGE_TEXT_POS.set(v);setValue(RHYTHM_JUDGE_TEXT_POS.id);};
  return <section data-rhythm-judge-text-pos-switch className="mb-3 rounded-2xl border border-cyan-400/50 bg-cyan-950/25 p-3"><h3 className="text-xs font-black text-cyan-100">地上の判定の文字の置き場所(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-cyan-200/80">叩く直前のノーツが判定の文字の下を通らないようにする案です。EASY〜MASTER に効きます(空中のある譜面ではいまのまま)。判定は変わりません。演奏を始め直すと効きます。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{Object.keys(RHYTHM_JUDGE_TEXT_POS_LABELS).map(v=><button key={v} type="button" data-rhythm-judge-text-pos-pick={v} aria-pressed={value===v} onClick={()=>pick(v)} className={`min-h-[44px] rounded-xl text-[11px] font-black ${value===v?'bg-cyan-700 text-white ring-2 ring-cyan-200':'bg-slate-800 text-slate-300'}`}>{RHYTHM_JUDGE_TEXT_POS_LABELS[v]}</button>)}</div></section>;
}
// 空中のタップを上フリックと見分けやすくする案を切り替える(デバッグ専用・2026-10-12)。保存は新しいキー mh_sky_tap_distinct_proto だけ。既定は「いま」
function RhythmSkyTapDistinctSwitch(){
  const [value,setValue]=useState(()=>RHYTHM_SKY_TAP_DISTINCT.id);
  const [skyColor,setSkyColor]=useState(()=>RHYTHM_SKY_NOTE_COLOR.id);
  const pick=v=>{RHYTHM_SKY_TAP_DISTINCT.set(v);setValue(RHYTHM_SKY_TAP_DISTINCT.id);};
  const pickSkyColor=v=>{RHYTHM_SKY_NOTE_COLOR.set(v);setSkyColor(RHYTHM_SKY_NOTE_COLOR.id);};
  const [monsterLook,setMonsterLook]=useState(()=>RHYTHM_MONSTER_GOLD_ID);
  const pickMonsterLook=v=>{try{if(v===RHYTHM_MONSTER_GOLD_DEFAULT)localStorage.removeItem('mh_monster_note_gold_proto');else localStorage.setItem('mh_monster_note_gold_proto',v);}catch(e){}setMonsterLook(v);};
  const btn=(on,label,onClick,key,attr)=><button key={key} type="button" {...attr} aria-pressed={on} onClick={onClick} className={`min-h-[44px] rounded-xl text-[11px] font-black ${on?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{label}</button>;
  return <section data-rhythm-sky-tap-distinct-switch className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">空中のタップと上フリックの見分け(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">上から、空中のタップの板/空中のノーツの色の組(タップ・右手の長押し。組は板の案より先に効く)/マスモンのノーツの金色。上の2つは演奏を始め直すと、金色は読み込み直すと効きます。上フリックはピンクのままで、水色・青・緑・紫・オレンジ・黄緑・金とはぶつけていません。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{Object.keys(RHYTHM_SKY_TAP_DISTINCT_LABELS).map(v=>btn(value===v,RHYTHM_SKY_TAP_DISTINCT_LABELS[v],()=>pick(v),v,{'data-rhythm-sky-tap-distinct-pick':v}))}</div>
    <div className="mt-2 grid grid-cols-2 gap-2">{Object.keys(RHYTHM_SKY_NOTE_COLOR_LABELS).map(v=>btn(skyColor===v,RHYTHM_SKY_NOTE_COLOR_LABELS[v],()=>pickSkyColor(v),v,{'data-rhythm-sky-note-color-pick':v}))}</div>
    <div className="mt-2 grid grid-cols-3 gap-2">{Object.keys(RHYTHM_MONSTER_GOLD_LABELS).map(v=>btn(monsterLook===v,RHYTHM_MONSTER_GOLD_LABELS[v],()=>pickMonsterLook(v),v,{'data-rhythm-monster-gold-pick':v}))}</div></section>;
}
// HELL の「公開の印が真だったら」を試す(デバッグ専用・2026-10-12)。本番の印 RELEASE_FLAGS.rhythmHell は変えない。
// 入にすると、HELL の譜面がある公開曲(RHYTHM_HELL_CHARTS)で MASTER をクリアすると HELL が開き、初めてのときはお話 → 説明が出る。
// 保存は新しいキーだけ(mh_rhythm_hell_preview_proto・試したお話の既読 mh_rhythm_hell_story_seen_preview_proto)。自己ベストは本物の記録に残る
function RhythmHellPreviewSwitch({onChange, resetOnly=false}){
  const [on,setOn]=useState(()=>typeof rhythmHellPreviewOn==='function'&&rhythmHellPreviewOn());
  const set=v=>{try{if(v)localStorage.setItem(RHYTHM_HELL_PREVIEW_KEY,'1');else localStorage.removeItem(RHYTHM_HELL_PREVIEW_KEY);}catch(e){}setOn(v);onChange&&onChange();};
  const resetSeen=()=>{try{localStorage.removeItem(RHYTHM_HELL_STORY_SEEN_PREVIEW_KEY);}catch(e){}onChange&&onChange();};
  if(resetOnly) return <DebugTool page="reset" name="試したお話を未読に" reset="HELL の試作のお話" aliases="モンヒロビート HELL">
    <button data-rhythm-hell-preview-reset onClick={resetSeen}>試したお話を未読に</button>
  </DebugTool>;
  return <div data-rhythm-hell-preview className="mt-3 border-t border-pink-400/30 pt-2">
    <DebugPreviewSwitch storageKey={RHYTHM_HELL_PREVIEW_KEY} pick="data-rhythm-hell-preview-pick" on={on} set={set}/>
  </div>;
}
// SINGULARITY の「公開の印が真だったら」を試す(デバッグ専用・2026-12-22)。本番の印 RHYTHM_SINGULARITY_RELEASE は変えない。
// 入にすると、対象の曲で MASTER をクリアしていれば選べる。ランキングへは送らない(印が偽のあいだ)。自己ベストは本物の記録に残る
function RhythmSingularityPreviewSwitch({onChange}){
  const [on,setOn]=useState(()=>typeof rhythmSingularityPreviewOn==='function'&&rhythmSingularityPreviewOn());
  const set=v=>{try{if(v)localStorage.setItem(RHYTHM_SINGULARITY_PREVIEW_KEY,'1');else localStorage.removeItem(RHYTHM_SINGULARITY_PREVIEW_KEY);}catch(e){}setOn(v);onChange&&onChange();};
  return <div data-rhythm-singularity-preview className="mt-3 border-t border-pink-400/30 pt-2">
    <DebugPreviewSwitch storageKey={RHYTHM_SINGULARITY_PREVIEW_KEY} pick="data-rhythm-singularity-preview-pick" on={on} set={set}/>
  </div>;
}
// 空中のレーンの見える化の案(デバッグ専用・2026-10-11)。保存は新しいキー mh_sky_lane_look_proto だけ。
// 既定は「案E 空中の道(はっきり)」(2026-10-12 社長の決定)。既定と同じ案を選んだときはキーを消し、ほかの案(「なし」も)を選んだときだけ残す
const RHYTHM_SKY_LANE_LOOK_DEFAULT='em';
const RHYTHM_SKY_LANE_LOOK_LABELS=Object.freeze({none:'なし',a:'案A 判定線に薄い帯',b:'案B 区切りの目盛り',c:'案C 地上から細い柱',d1l:'案D1 面+端の柱(薄め)',d1m:'案D1 面+端の柱(やや見える)',d2l:'案D2 面+全部の柱(薄め)',d2m:'案D2 面+全部の柱(やや見える)',el:'案E 空中の道(薄め)',em:'案E 空中の道(はっきり・既定)',elp:'案E 空中の道(薄め)+奥の柱'});
const RHYTHM_SKY_LANE_LOOK={id:(()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem('mh_sky_lane_look_proto'):'';return v&&RHYTHM_SKY_LANE_LOOK_LABELS[v]?v:RHYTHM_SKY_LANE_LOOK_DEFAULT;}catch(e){return RHYTHM_SKY_LANE_LOOK_DEFAULT;}})(),
  set(id){const v=RHYTHM_SKY_LANE_LOOK_LABELS[id]?id:RHYTHM_SKY_LANE_LOOK_DEFAULT;this.id=v;try{if(v===RHYTHM_SKY_LANE_LOOK_DEFAULT)localStorage.removeItem('mh_sky_lane_look_proto');else localStorage.setItem('mh_sky_lane_look_proto',v);}catch(e){}}};
function RhythmSkyLaneLookSwitch(){
  const [value,setValue]=useState(()=>RHYTHM_SKY_LANE_LOOK.id);
  const pick=v=>{RHYTHM_SKY_LANE_LOOK.set(v);setValue(RHYTHM_SKY_LANE_LOOK.id);};
  return <section data-rhythm-sky-lane-look-switch className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">空中のレーンの見せ方(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">ここで選んだ見せ方は試作の HELL だけに効きます。演奏の始めに1回置くだけで、重さは変わりません。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{Object.keys(RHYTHM_SKY_LANE_LOOK_LABELS).map(v=><button key={v} type="button" data-rhythm-sky-lane-look-pick={v} aria-pressed={value===v} onClick={()=>pick(v)} className={`min-h-[44px] rounded-xl px-1 text-xs font-black ${value===v?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{RHYTHM_SKY_LANE_LOOK_LABELS[v]}</button>)}</div></section>;
}
function RhythmSkyBoxLookSwitch(){
  const [value,setValue]=useState(()=>RHYTHM_SKY_BOX_VARIANT.id);
  const pick=v=>{RHYTHM_SKY_BOX_VARIANT.set(v);setValue(RHYTHM_SKY_BOX_VARIANT.id);};
  return <section data-rhythm-sky-box-look-switch className="mb-3 rounded-2xl border border-rose-400/50 bg-rose-950/25 p-3"><h3 className="text-xs font-black text-rose-100">SKY TAP の見た目(試作・見比べ用)</h3>
    <p className="mt-1 text-[10px] font-bold text-rose-200/80">ここで選んだ見た目は試作の HELL だけに効きます。描く数は変わりません。</p>
    <div className="mt-2 grid grid-cols-2 gap-2">{Object.keys(RHYTHM_SKY_BOX_LOOKS).map(v=><button key={v} type="button" data-rhythm-sky-box-look={v} aria-pressed={value===v} onClick={()=>pick(v)} className={`min-h-[44px] rounded-xl px-1 text-xs font-black ${value===v?'bg-rose-600 text-white ring-2 ring-rose-200':'bg-slate-800 text-slate-300'}`}>{RHYTHM_SKY_BOX_LOOK_LABELS[v]}</button>)}</div></section>;
}
const RhythmMonsterNoteGuide=()=>{
  const ratios=rhythmMonsterNoteBaseRatios(RHYTHM_MONSTER_SLOT_MAX).map(ratio=>`${Math.round(ratio*100)}%`);
  return <section data-rhythm-monster-guide className="space-y-3">
    {/* 2026-10-01: 説明は長いので、押すと開く形にたたむ(マスモン設定の枠を先に見せるため) */}
    <details className="rounded-2xl border border-amber-300/40 bg-amber-500/10 p-4">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-black text-amber-100">モンスターノーツとは<span aria-hidden="true" className="text-[11px] text-amber-200/80">詳しく ▼</span></summary>
      <p className="mt-2 text-[11px] font-bold leading-relaxed text-amber-50/90" style={JA_WRAP_STYLE}>
        {jaWrap('ここで設定したマスモンは、曲の途中で金色の「モンスターノーツ」になって流れてきます。ノーツの真ん中には、そのマスモンの染色を反映した絵が出ます。')}
      </p>
      {/* 言葉の切れ目で折る(2026-10-26 ダメダシ「金色のノー／ツに」) */}
      <ul className="mt-2 space-y-1 text-[11px] font-bold leading-relaxed text-amber-50/90" style={JA_WRAP_STYLE}>
        <li>{jaWrapParts('・設定した順に、',<b>{jaWrap(`1体につき1回・最大${RHYTHM_MONSTER_SLOT_MAX}回`)}</b>,'出てきます。')}</li>
        <li>{jaWrap(`・出てくるのは曲のだいたい ${ratios.join(' / ')} あたりです（曲の切れ目に合わせるので前後します）。`)}</li>
        <li>{jaWrapParts('・',<b>{RHYTHM_MONSTER_ABILITY_JUDGMENTS.join('・')}</b>,' で取ると、そのマスモンの能力が出ます。GOOD・BAD・MISSでは出ません。')}</li>
        <li>{jaWrap('・判定の幅・スコアの計算・コンボの数え方は、ふつうのノーツとまったく同じです。')}</li>
        <li>{jaWrap('・いまはTAPのノーツだけがモンスターノーツになります。')}</li>
      </ul>
    </details>
    <details className="rounded-2xl border border-white/15 bg-slate-900/70 p-4">
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-sm font-black text-white">どの能力が付くか（能力の一覧）<span aria-hidden="true" className="text-[11px] text-slate-400">詳しく ▼</span></summary>
      <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>
        {jaWrapParts('能力は',<b className="text-slate-200">主血統</b>,'で決まります。副血統では変わりません。育成・染色でも変わりません。')}
      </p>
      <ul data-rhythm-ability-table className="mt-2 space-y-2">
        {rhythmAbilityRows().map(({ability,lineages})=>(
          <li key={ability.id} data-rhythm-ability={ability.id}
            className={`rounded-xl border p-2.5 ${rhythmAbilityTone(ability.id)}`}>
            <div className="flex items-baseline gap-1.5">
              <span aria-hidden="true" className="text-sm leading-none">{rhythmAbilityEmoji(ability.id)}</span>
              <b className="text-[12px] font-black leading-none">{ability.name}</b>
            </div>
            <p className="mt-1.5 text-[11px] font-bold leading-relaxed">{helpWrap(rhythmAbilityEffectText(ability))}</p>
            <p className="mt-1 text-[10px] font-bold leading-relaxed opacity-80" style={JA_WRAP_STYLE}>主血統: {lineages.join(' / ')}</p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[10px] font-bold leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>
        {jaWrap('無敵と我慢は効果の長さが違うので、それぞれの残り時間で別々に動きます。 両方効いているあいだは無敵が勝ち、無敵が切れたら我慢の軽減に変わります。 必死のあいだは、GREAT・EXCELLENTもMARVELOUSとして数えます（GOOD・BAD・MISSは変わりません）。 いたずらのあいだは、BAD・MISSでもライフが減らず、コンボも切れません（判定そのものは変わりません）。 残り時間と根性を持っているかは、演奏中の画面の右上に出ます。')}
      </p>
    </details>
  </section>;
};

// マスモン設定の本体。枠の並び順がそのままモンスターノーツの登場順(§3.3)。
// 枠には「何番目に出るか」と「その子で何の能力が出るか」まで出す。
// 名前だけを並べていたころは、設定してもプレイ中に何が起きるのか画面から分からなかった。
// 【2026-10-01・ユーザー指示「モンビーのマスモン編成をもっと分かりやすくして」】
//   ・いちばん上に「選ぶ → 曲の途中で金色のノーツになる → GREAT以上で取ると能力」の3行
//   ・枠ごとに「曲のだいたい何%あたりで出るか」と能力の札を出す
//   ・空き枠は大きな「＋ マスモンを選ぶ」。押した枠に入る(以前は一覧から押すと次の空き枠へ入るだけ)
//   ・設定済みの枠も「入れ替え」でその枠だけ差し替えられる(replaceRhythmMonsterSlot)
//   ・選ぶ一覧は窓(ModalFrame)にして、能力の札で比べられるようにした。画面を開いた瞬間には出さない
const RhythmMonsterSlotsPanel=({rhythmMonsterSlots,rhythmMonsterSlotIdsInUse,rhythmMonsterPickerOpen,setRhythmMonsterPickerOpen,rhythmMonsterMessage,setRhythmMonsterMessage,applyRhythmMonsterSlots,masuMons})=>{
  // どの枠へ入れるか。空き枠なら設定済みの数(=次の空き)、設定済みの枠ならその枠
  const [pickerTarget,setPickerTarget]=React.useState(0);
  const ratios=RHYTHM_MONSTER_NOTE_BASE_RATIOS;
  const openPicker=index=>{setPickerTarget(Math.min(index,rhythmMonsterSlots.length));setRhythmMonsterMessage('');setRhythmMonsterPickerOpen(true);};
  const target=Math.min(pickerTarget,rhythmMonsterSlots.length);
  const targetMasu=rhythmMonsterSlots[target]||null;
  const candidates=masuMons.filter(masu=>masu&&ALL_PLAYER_MONSTERS[masu.baseId]);
  const slotOf=masu=>rhythmMonsterSlotIdsInUse.indexOf(String(masu.id));
  return (
  <section data-rhythm-monster-slots className="rounded-2xl border border-fuchsia-400/40 bg-fuchsia-950/20 p-4">
              <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-black text-fuchsia-200">モンスターノーツ用マスモン</h3><span data-rhythm-monster-count className="shrink-0 rounded-full border border-fuchsia-300/50 px-2 py-0.5 text-[10px] font-black text-fuchsia-200">{rhythmMonsterSlots.length} / {RHYTHM_MONSTER_SLOT_MAX}体</span></div>
              <ol data-rhythm-monster-steps className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[10px] font-black leading-snug text-fuchsia-50/90" style={JA_WRAP_STYLE}>
                <li className="rounded-lg border border-fuchsia-300/25 bg-slate-950/50 px-1.5 py-2"><span className="block text-base leading-none">👾</span>マスモンを<br/>枠に選ぶ</li>
                <li className="rounded-lg border border-amber-300/30 bg-slate-950/50 px-1.5 py-2"><span className="block text-base leading-none">🌟</span>曲の途中で<br/>{jaWrap('金色のノーツに')}</li>
                <li className="rounded-lg border border-emerald-300/30 bg-slate-950/50 px-1.5 py-2"><span className="block text-base leading-none">✨</span>{RHYTHM_MONSTER_ABILITY_JUDGMENTS[RHYTHM_MONSTER_ABILITY_JUDGMENTS.length-1]}以上で<br/>取ると能力</li>
              </ol>
              <p className="mt-2 text-[10px] font-bold leading-relaxed text-fuchsia-100/80" style={JA_WRAP_STYLE}>{jaWrap(`上の枠から順に登場します。同じモンスターは別の個体でも重ねて設定できません。同じ能力は${RHYTHM_MONSTER_SAME_ABILITY_MAX}体までです。${RHYTHM_MONSTER_SLOT_MAX}体そろえる必要はなく、1〜3体でも遊べます。`)}</p>
              <ol className="mt-3 space-y-2">{Array.from({length:RHYTHM_MONSTER_SLOT_MAX},(_,index)=>{
                const masu=rhythmMonsterSlots[index]||null,base=masu?ALL_PLAYER_MONSTERS[masu.baseId]:null;
                const lineage=masu?monsterLineageOf(masu.baseId).main:null;
                const ability=rhythmSlotAbility(masu);
                const timing=<span className="block text-[10px] font-bold text-fuchsia-200/70">曲の約{Math.round((ratios[index]||0)*100)}%</span>;
                // 空き枠。押せるのは「次に入る枠」だけ(枠は上から詰めて使うため)。その先の枠は薄く出す
                if(!masu){
                  const next=index===rhythmMonsterSlots.length;
                  return <li key={index} data-rhythm-monster-slot={index+1}>
                    <button type="button" data-rhythm-monster-slot-add={index+1} disabled={!next} onClick={()=>openPicker(index)}
                      className={`flex min-h-[64px] w-full items-center gap-2.5 rounded-xl border-2 border-dashed p-2.5 text-left ${next?'border-fuchsia-300/60 bg-fuchsia-900/20 active:scale-[.98]':'border-white/10 bg-slate-900/40 opacity-50'}`}>
                      <span className="w-12 shrink-0 rounded-lg border border-fuchsia-300/40 py-1 text-center text-[11px] font-black leading-tight text-fuchsia-200">{index+1}番目{timing}</span>
                      <span className="min-w-0 flex-1 text-[12px] font-black text-fuchsia-100">{next?'＋ マスモンを選ぶ':'未設定'}</span>
                    </button>
                  </li>;
                }
                return <li key={index} data-rhythm-monster-slot={index+1} className="rounded-xl border border-white/10 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-12 shrink-0 rounded-lg border border-fuchsia-300/40 py-1 text-center text-[11px] font-black leading-tight text-fuchsia-200">{index+1}番目{timing}</span>
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-950">{base&&<DyedMonsterImage baseId={masu.baseId} src={masuDisplayImageUrl(base)} alt={masu.name} masuColors={getMasuColors(masu)} draggable={false} className="h-full w-full object-contain" artRoom={1}/>}</div>
                    <div className="min-w-0 flex-1"><b className="block truncate text-[13px] font-black">{masu.name}</b><small className="block truncate text-[10px] text-slate-400">{base?.name||masu.baseId}{lineage?` / ${lineage.name}血統`:''}</small></div>
                  </div>
                  {/* 設定した子で「何が起きるか」まで枠の中に出す。
                      名前だけでは、プレイ中に何が起きるのかここから分からなかった */}
                  <p data-rhythm-monster-slot-ability={ability?ability.id:'none'}
                    className={`mt-2 rounded-lg border px-2 py-1.5 text-[11px] font-bold leading-relaxed ${rhythmAbilityTone(ability?ability.id:'')}`}>
                    {ability
                      ?<><b className="font-black">{rhythmAbilityEmoji(ability.id)} {ability.name}</b> — {rhythmAbilityEffectText(ability)}</>
                      :<>この血統の能力はまだ決まっていません。モンスターノーツにはなりますが、能力は出ません。</>}
                  </p>
                  <div className="mt-2 grid grid-cols-4 gap-1.5">
                    <button type="button" aria-label={`${index+1}枠目を前へ`} disabled={index===0} onClick={()=>applyRhythmMonsterSlots(moveRhythmMonsterSlot(rhythmMonsterSlotIdsInUse,index,-1),'登場順を入れ替えました')} className="min-h-[44px] rounded-lg border border-white/20 text-[12px] font-black text-slate-200 disabled:opacity-30">↑ 前へ</button>
                    <button type="button" aria-label={`${index+1}枠目を後ろへ`} disabled={index>=rhythmMonsterSlots.length-1} onClick={()=>applyRhythmMonsterSlots(moveRhythmMonsterSlot(rhythmMonsterSlotIdsInUse,index,1),'登場順を入れ替えました')} className="min-h-[44px] rounded-lg border border-white/20 text-[12px] font-black text-slate-200 disabled:opacity-30">↓ 後へ</button>
                    <button type="button" data-rhythm-monster-replace={index+1} aria-label={`${index+1}枠目の${masu.name}を入れ替える`} onClick={()=>openPicker(index)} className="min-h-[44px] rounded-lg border border-fuchsia-300/50 text-[11px] font-black text-fuchsia-100">入れ替え</button>
                    <button type="button" data-rhythm-monster-remove aria-label={`${masu.name}を外す`} onClick={()=>applyRhythmMonsterSlots(removeRhythmMonsterSlot(rhythmMonsterSlotIdsInUse,masu.id),`${masu.name}を外しました`)} className="min-h-[44px] rounded-lg border border-rose-300/50 text-[11px] font-black text-rose-200">外す</button>
                  </div>
                </li>;})}</ol>
              {rhythmMonsterMessage&&<p data-rhythm-monster-message role="status" className="mt-2 text-[11px] font-bold text-amber-200">{rhythmMonsterMessage}</p>}
              {/* 選ぶ一覧。押した枠(target)へ入れる。設定済みの枠から開いたときは、その枠の子と差し替える */}
              {rhythmMonsterPickerOpen&&<ModalFrame label="モンスターノーツにするマスモンを選ぶ" border="border-fuchsia-400/70" onClose={()=>setRhythmMonsterPickerOpen(false)}>
                <h3 className="text-center text-base font-black text-fuchsia-100">{target+1}番目に出すマスモン</h3>
                <p className="mt-1 text-center text-[10px] font-bold text-slate-400">曲の約{Math.round((ratios[target]||0)*100)}%あたりで出ます{targetMasu?`（いまは ${targetMasu.name}）`:''}</p>
                <ul data-rhythm-monster-picker className="mh-scroll mt-3 max-h-[55vh] [[data-mh-view-rotation=true]_&]:max-h-[55vw] space-y-1.5 overflow-y-auto">
                {candidates.map(masu=>{
                  const base=ALL_PLAYER_MONSTERS[masu.baseId],issue=rhythmMonsterSlotReplaceIssue(rhythmMonsterSlotIdsInUse,target,masu.id,masuMons);
                  const ability=rhythmSlotAbility(masu),at=slotOf(masu);
                  const current=at===target;
                  const label=at>=0&&!current?`${at+1}番目に設定中`:issue?RHYTHM_MONSTER_SLOT_ISSUE_TEXT[issue]:'';
                  return <li key={masu.id}><button type="button" disabled={!!issue||current} onClick={()=>{const next=replaceRhythmMonsterSlot(rhythmMonsterSlotIdsInUse,target,masu.id,masuMons);applyRhythmMonsterSlots(next,targetMasu?`${target+1}番目を ${masu.name} に入れ替えました`:`${masu.name}を${target+1}番目に設定しました`);setRhythmMonsterPickerOpen(false);}}
                    className={`flex min-h-[56px] w-full items-center gap-2.5 rounded-xl border p-2 text-left ${issue||current?'border-white/10 bg-slate-900/40 opacity-50':'border-white/20 bg-slate-900/80 active:scale-[.98]'}`}>
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-950"><DyedMonsterImage baseId={masu.baseId} src={masuDisplayImageUrl(base)} alt="" masuColors={getMasuColors(masu)} draggable={false} className="h-full w-full object-contain" artRoom={1}/></div>
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-[12px] font-black">{masu.name}<small className="ml-1 text-[10px] font-bold text-slate-400">{base.name}</small></b>
                      <span className={`mt-0.5 inline-block max-w-full truncate rounded-md border px-1.5 py-0.5 text-[10px] font-black ${rhythmAbilityTone(ability?ability.id:'')}`}>{ability?`${rhythmAbilityEmoji(ability.id)}${ability.name}`:'能力なし'}</span>
                    </div>
                    {(label||current)&&<small className="shrink-0 text-right text-[10px] font-bold text-rose-300">{current?'この枠のモンスター':label}</small>}
                  </button></li>;})}
                {candidates.length===0&&<li className="rounded-xl border border-white/10 p-4 text-center text-[11px] font-bold text-slate-500">設定できるマスモンがいません</li>}
                </ul>
                <div className="mt-3"><ModalCloseButton onClick={()=>setRhythmMonsterPickerOpen(false)}/></div>
              </ModalFrame>}
            </section>
  );
};

// debugPlay … 音ゲーデバッグ画面から始めたプレイかどうか。
// デバッグ専用の表示(HOLD TEST / 中断して音ゲーデバッグへ戻る / 座標校正)は、
// ここが true のときだけ出す。体験版から入ったプレイヤーの画面へ出してはいけない
// (2026-09-05・実機の指摘「ここがデバッグのままになってる」)。
// tutorial … 「あそびかた練習」で開いたかどうか。
// 演奏画面をそのまま使って各ノーツの操作を1つずつ覚える(2026-09-05・ユーザー指示)。
// 練習なのでライフは減らさず、スコアも記録も残さない。
// quickRunAward … クイック∞周回を裏で回しているとき、この1曲で何周ぶん入ったか。
// ★以前は曲えらびの帯へ出していたが、帯はいま何WAVE・何周目かを出す唯一の場所なので、
//   そこへ知らせを重ねると肝心の進捗が読めなくなっていた
//   (2026-09-07・ユーザー提案「曲リザルトの画面で出すほうがいい。
//    そうしたら帯にわざわざ何周分追加とか表示する必要もない」)。
// 譜面メモ(DEBUG ONLY・2026-09-26)。音ゲーデバッグ画面から始めた演奏の結果画面にだけ出る。
// ユーザー指示「遊んだ感想を譜面に残す仕組みも」。曲を RHYTHM_CHART_NOTE_SEGMENT_MS ごとの区間に分け、
// 区間ごとに 👍/👎 と、ひとことメモを残す。「コピー」で JSON を渡してもらい、
// tools/mode/rhythm-chart-feedback.js --import で設計資料(tools/mode/authoring/feedback/)へ取り込む。
// 良い／変と言われた区間にどんな形・種類が多いかを数えるのが、自動譜面の「学習」の土台になる
// (docs/spec/RHYTHM_CHART_CORPUS.md)。プレイヤーには出ないので、更新履歴・ヘルプには載せない。
// 保存は新しいキー mh_rhythm_chart_notes_v1 だけ(既存の保存キーには触らない)。
// ===== 遊んだ記録(2026-09-28) =====
// 公開中の曲をふつうに最後まで遊んだとき、ノーツごとの判定のずれを縮めてサーバーへ送る(26-supabase.jsx の sbSendRhythmPlayLog)。
// 譜面生成ツールが「音に合わせて押せているか」を測るのに使う(docs/spec/RHYTHM_PLAY_LOG.md)。判定・スコア・保存には一切関わらない。
//   縮め方: 譜面のノーツの並び順に1ノーツ2文字。ずれ(ms・判定タイミング調整を通したあと)に600を足して0〜1200に挟み、36進2桁。
//           MISS は 'zz'、判定されずに終わったノーツは '--'、ずれの無い判定は '__'。HOLD / SLIDE は押し始めのずれ
//   保存は新しいキー mh_rhythm_play_log_device_v1(端末ごとのでたらめなID)だけ。既存の保存キーには触らない
const RHYTHM_PLAY_LOG_DEVICE_KEY='mh_rhythm_play_log_device_v1';
const RHYTHM_PLAY_LOG_VERSION=1;
const rhythmPlayLogEncode=notes=>(Array.isArray(notes)?notes:[]).map(note=>{
  const judgment=note&&note._rhythmFinalJudgment;
  if(!judgment)return '--';
  if(judgment==='MISS')return 'zz';
  const held=(note.type==='HOLD'||note.type==='SLIDE')&&note.holdJudgment&&Number.isFinite(Number(note.holdDeltaMs));
  const delta=held?Number(note.holdDeltaMs):note._rhythmDeltaMs;
  if(typeof delta!=='number'||!Number.isFinite(delta))return '__';
  return Math.max(0,Math.min(1200,Math.round(delta)+600)).toString(36).padStart(2,'0');
}).join('');
const rhythmPlayLogDeviceKey=async()=>{
  const saved=await storeGet(RHYTHM_PLAY_LOG_DEVICE_KEY,null);
  if(typeof saved==='string'&&/^[0-9a-z]{8,40}$/.test(saved))return saved;
  const made=Array.from({length:20},()=>Math.floor(Math.random()*36).toString(36)).join('');
  await storeSet(RHYTHM_PLAY_LOG_DEVICE_KEY,made);
  return made;
};
// 送るのは、公開中の曲(RHYTHM_DEMO_SONG_IDS)をデバッグ・練習・タイミング合わせ・アシストモード以外で最後まで遊んだときだけ
const rhythmPlayLogSend=async({song,difficulty,rawChart,notes,settings,mirror,cleared})=>{
  try{
    if(typeof sbSendRhythmPlayLog!=='function')return false;
    if(typeof RHYTHM_DEMO_SONG_IDS==='undefined'||!RHYTHM_DEMO_SONG_IDS.includes(song?.songId))return false;
    const deltas=rhythmPlayLogEncode(notes);
    if(!deltas||deltas.length>12000)return false;
    const deviceKey=await rhythmPlayLogDeviceKey();
    return await sbSendRhythmPlayLog({song_id:song.songId,difficulty:String(difficulty?.id||''),fingerprint:rhythmChartFingerprint(rawChart),
      app_build:typeof BUILD_DATE==='string'?BUILD_DATE:'',device_key:deviceKey,
      judge_offset_ms:Math.round(Number(settings?.judgmentTimingOffsetMs)||0),note_count:Array.isArray(notes)?notes.length:0,
      mirror:!!mirror,cleared:!!cleared,deltas,schema_version:RHYTHM_PLAY_LOG_VERSION});
  }catch{return false;}
};
// ===== タッチの診断(2026-09-30・data/rhythm-mode.js の RHYTHM_TOUCH_BRIDGE) =====
// 1曲ごとに、ポインタとタッチの突き合わせ・遅れ・取り消し・入力の無いMISSをまとめ、
// 端末に直近20曲ぶん残し(新しいキー mh_rhythm_touch_diag_v1。デバッグ画面で見る)、サーバーへ送る(26-supabase.jsx の sbSendRhythmTouchDiag)。
// 送るのは数だけ。名前・ブリーダーID・セーブデータは送らない。判定・スコア・保存には一切関わらない
const RHYTHM_TOUCH_DIAG_KEY='mh_rhythm_touch_diag_v1';
const RHYTHM_TOUCH_DIAG_KEEP=20;
const RHYTHM_TOUCH_DIAG_VERSION=1;
// 1曲ごとのでたらめな番号。リザルトの「押したのに反応しないことがあった」の報告の行を、この曲の診断の行と結ぶ(2026-10-01)
// 道の外に降りた指を、押した指として扱い始める、道の中へ入る深さ(サブレーン。1本=レーンの半分)
const RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES=1;
const rhythmTouchDiagPlayId=()=>{let id='';for(let i=0;i<12;i++)id+='0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random()*36)];return id;};
const rhythmTouchDiagOf=({song,difficulty,notes,inputTimes,inputLog,releaseLog,assist,mirror,cleared,frame})=>{
  const bridge=RHYTHM_TOUCH_BRIDGE.snapshot(),miss=rhythmTouchNoInputMisses(notes,inputTimes);
  let perfTouch=null;try{perfTouch=RHYTHM_PERF.snapshot().touch||null;}catch{perfTouch=null;}
  return {song_id:String(song?.songId||''),difficulty:String(difficulty?.id||''),note_count:Array.isArray(notes)?notes.length:0,
    platform:rhythmTouchPlatform(),standalone:!!rhythmTouchStandalone(),
    stats:{...bridge,inputs:Array.isArray(inputTimes)?inputTimes.length:0,misses:miss.misses,noInputMisses:miss.noInput,tapMiss:rhythmTapMissBreakdown(notes,inputLog),tapMissAlt:rhythmTapMissAltBreakdown(notes,inputLog),tapRel:rhythmTapReleaseBreakdown(notes,inputLog,releaseLog),
      outside:perfTouch?.outside||0,ignored:perfTouch?.ignored||0,gestures:perfTouch?.gestures||0,assist:!!assist,mirror:!!mirror,cleared:!!cleared,
      playId:rhythmTouchDiagPlayId(),fixes:rhythmTouchFixesActive(),timing:RHYTHM_TIMING_DIAG.snapshot(),
            // 1コマの重さ(2026-10-11)。足すだけ(古い行には無い)
            ...(frame&&typeof frame==='object'?{frame}:{}),
            // 演奏のあいだの画面の出来事(2026-11-07・MH_SCREEN_TRAIL)。足すだけ(古い行には無い)
            ...(typeof MH_SCREEN_TRAIL!=='undefined'?{scr:MH_SCREEN_TRAIL.compact(MH_SCREEN_TRAIL.sinceLast('play','start'))}:{})}};
};
// モンスターノーツの前後のコマ(2026-10-16・RHYTHM_FRAME_DIAG.mark)を stats.mon に足す。行の大きさの上限(stats は 4KB・表の check 制約)を
// 超えると行ごと断られるので、大きさが RHYTHM_TOUCH_DIAG_MON_MAX を超えるあいだ、うしろの回から手がかりを削り、それでも超えれば回ごと外す。
// 【2026-11-24】大きさは文字数ではなく、データベースの中の形(rhythmJsonbSizeEstimate・data/rhythm-mode.js)で測る。文字数(3500)で測っていたあいだ、
// iPhone の行が上限を超えて断られ、黙って消えていた。上限は 8192 へ上げ、送る側は 7600 で守る
const RHYTHM_TOUCH_DIAG_MON_MAX=RHYTHM_TOUCH_DIAG_STATS_MAX;
const rhythmTouchDiagWithMon=(diag,mon)=>{
  if(!diag||!diag.stats||!Array.isArray(mon)||!mon.length)return diag;
  const list=mon.map(m=>({...m}));
  const size=()=>rhythmJsonbSizeEstimate({...diag.stats,mon:list});
  for(let i=list.length-1;i>=0&&size()>RHYTHM_TOUCH_DIAG_MON_MAX;i--){delete list[i].c;if(size()>RHYTHM_TOUCH_DIAG_MON_MAX)delete list[i].i;}
  while(list.length&&size()>RHYTHM_TOUCH_DIAG_MON_MAX)list.pop();
  return list.length?{...diag,stats:{...diag.stats,mon:list}}:diag;
};
// 演奏を終了できた回だけ。演奏中は数値だけを持ち、今の rAF の時刻を共用する。
const rhythmLifeBegin=(run,doc)=>{
  if(!run)return;
  const s=run._touchLife||(run._touchLife={g:0,m:0,h:0,p:0,e:0,u:0,r:0,away:false});
  s.visible=doc.visibilityState==='visible';
  s.last=null; // 初回・ポーズからの復帰の前後をつながない
};
const rhythmLifeFrame=(s,now)=>{
  if(!s.visible||s.away)return;
  if(s.last!==null){
    const gap=now-s.last;
    if(gap>=1000){s.g++;s.m=Math.max(s.m,Math.round(gap));}
  }
  s.last=now;
};
const rhythmLifeLayout=(run,prev,next)=>{
  if(prev!==next&&run?._touchLife&&!run.finished&&!run.paused)run._touchLife.r++;
};
const rhythmLifeObserve=(readRun,win,doc)=>{
  const observe=ev=>{
    const run=readRun(),s=run?._touchLife;
    if(!s||run.finished)return;
    switch(ev.type){
      case 'visibilitychange':
        s.visible=doc.visibilityState==='visible';s.last=null;
        if(doc.visibilityState==='hidden')s.h++;
        break;
      case 'pagehide':s.away=true;s.last=null;s.p++;break;
      case 'pageshow':s.away=false;s.visible=doc.visibilityState==='visible';s.last=null;break;
      case 'error':if(!run.paused&&ev.target===win)s.e++;break;
      case 'unhandledrejection':if(!run.paused)s.u++;break;
    }
  };
  const types=['pagehide','pageshow','error','unhandledrejection'];
  for(const type of types)win.addEventListener(type,observe);
  doc.addEventListener('visibilitychange',observe);
  return()=>{
    for(const type of types)win.removeEventListener(type,observe);
    doc.removeEventListener('visibilitychange',observe);
  };
};
// 送る直前のコピーだけに添える。端末に残す診断・画面の履歴には書かない。
const rhythmLifeLines=new WeakMap();
const rhythmLifeRemember=(diag,run,dungeon)=>{
  try{
    const s=run._touchLife,scr=diag.stats.scr;
    if(!s||!Array.isArray(scr)||!scr.length||scr.length>=10||!scr[0].startsWith('0:play:start:'))return;
    const items=MH_SCREEN_TRAIL.sinceLast('play','start');
    if(items.length!==scr.length)return; // 既存の出来事を切った回は省く
    const elapsed=Math.round((Date.now()-items[0].t)/100)/10;
    if(!Number.isFinite(elapsed)||elapsed<0)return;
    const n=v=>Math.min(99,v);
    const q=dungeon?.quest?2:dungeon?1:0;
    const line=elapsed+':life1:g'+n(s.g)+',m'+Math.min(60000,s.m)+',h'+n(s.h)+',p'+n(s.p)+',e'+n(s.e)+',u'+n(s.u)+',r'+n(s.r)+',q'+q;
    if(line.length<=60&&scr.reduce((len,v)=>len+v.length,line.length)<=400)rhythmLifeLines.set(diag,line);
  }catch{}
};
const rhythmLifeForPost=diag=>{
  try{
    const line=rhythmLifeLines.get(diag);
    if(line){
      const stats={...diag.stats,scr:[...diag.stats.scr,line]};
      if(rhythmJsonbSizeEstimate(stats)<=RHYTHM_TOUCH_DIAG_STATS_MAX)return {...diag,stats};
    }
  }catch{}
  return diag;
};
const rhythmTouchDiagRecord=async(diag)=>{
  try{
    const saved=await storeGet(RHYTHM_TOUCH_DIAG_KEY,[]);
    const list=Array.isArray(saved)?saved.filter(item=>item&&typeof item==='object'):[];
    list.push({...diag,at:Date.now()});
    await storeSet(RHYTHM_TOUCH_DIAG_KEY,list.slice(-RHYTHM_TOUCH_DIAG_KEEP));
  }catch{}
  try{
    if(typeof sbSendRhythmTouchDiag!=='function'||!RHYTHM_DEMO_SONG_IDS.includes(diag.song_id))return false;
    diag=rhythmLifeForPost(diag);
    const deviceKey=await rhythmPlayLogDeviceKey();
    return await sbSendRhythmTouchDiag({device_key:deviceKey,app_build:typeof BUILD_DATE==='string'?BUILD_DATE:'',platform:diag.platform,standalone:diag.standalone,
      song_id:diag.song_id,difficulty:diag.difficulty,note_count:Math.max(1,diag.note_count),stats:rhythmTouchDiagFitStats(diag.stats),schema_version:RHYTHM_TOUCH_DIAG_VERSION});
  }catch{return false;}
};
/* リザルトの「押したのに反応しないことがあった」(2026-10-01・ユーザー指示)。
   表は追加しかできない(書き換え・削除のポリシーが無い)ので、診断の行を直さずに「報告の行」を1行足す。
   報告の行は stats が {kind:'report',playId} だけで、道具(rhythm-touch-diag.js)は数に入れずに playId で診断の行と結ぶ。
   端末の記録(mh_rhythm_touch_diag_v1)の同じ曲にも reported を足す(既存の項目は変えない) */
const rhythmTouchDiagReport=async(report)=>{
  if(!report||!report.playId)return false;
  try{
    const saved=await storeGet(RHYTHM_TOUCH_DIAG_KEY,[]);
    if(Array.isArray(saved)){const list=saved.filter(item=>item&&typeof item==='object');const hit=list.find(item=>item.stats&&item.stats.playId===report.playId);if(hit){hit.reported=true;await storeSet(RHYTHM_TOUCH_DIAG_KEY,list.slice(-RHYTHM_TOUCH_DIAG_KEEP));}}
  }catch{}
  try{
    if(typeof sbSendRhythmTouchDiag!=='function'||!RHYTHM_DEMO_SONG_IDS.includes(report.song_id))return false;
    const deviceKey=await rhythmPlayLogDeviceKey();
    return await sbSendRhythmTouchDiag({device_key:deviceKey,app_build:typeof BUILD_DATE==='string'?BUILD_DATE:'',platform:report.platform,standalone:!!report.standalone,
      song_id:report.song_id,difficulty:report.difficulty,note_count:Math.max(1,report.note_count),stats:{kind:'report',playId:report.playId},schema_version:RHYTHM_TOUCH_DIAG_VERSION});
  }catch{return false;}
};
// マルチの演奏中に画面が勝手に替わろうとして止めたとき(10-core.jsx の MH_MULTI_PLAY_GUARD・2026-11-15 r1115-006)。
// 診断の行に stats:{kind:'stray',to,scr} を1行足す(表は足すだけ・stats は4KBまで)。足すだけで、既存の診断の形は変えない
const rhythmTouchDiagStray=async(info)=>{
  try{
    if(!info||typeof sbSendRhythmTouchDiag!=='function'||!RHYTHM_DEMO_SONG_IDS.includes(info.song_id))return false;
    const deviceKey=await rhythmPlayLogDeviceKey();
    const scr=typeof MH_SCREEN_TRAIL!=='undefined'?MH_SCREEN_TRAIL.compact(MH_SCREEN_TRAIL.list().slice(-12)):[];
    return await sbSendRhythmTouchDiag({device_key:deviceKey,app_build:typeof BUILD_DATE==='string'?BUILD_DATE:'',platform:rhythmTouchPlatform(),standalone:!!rhythmTouchStandalone(),
      song_id:info.song_id,difficulty:info.difficulty,note_count:1,stats:{kind:'stray',to:String(info.to||'').slice(0,60),scr},schema_version:RHYTHM_TOUCH_DIAG_VERSION});
  }catch{return false;}
};
const RHYTHM_CHART_NOTES_KEY='mh_rhythm_chart_notes_v1';
const RHYTHM_CHART_NOTE_SEGMENT_MS=8000;
const RHYTHM_CHART_NOTE_MARKS=['', 'good', 'bad'];
// 保存値は「曲id|難易度 → メモ1件」。壊れている・形が違うときは空として扱う(消さない・上書きしない)
const normalizeRhythmChartNotes=value=>value&&typeof value==='object'&&!Array.isArray(value)?value:{};
// 同じ曲・難易度でも譜面を作り直すと中身が変わる。メモがどの譜面に対するものかを、ノーツ数と最初・最後の時刻で残す
const rhythmChartFingerprint=chart=>{
  const notes=Array.isArray(chart?.notes)?chart.notes:[];
  const times=notes.map(note=>Number(note.timeMs)).filter(Number.isFinite).sort((a,b)=>a-b);
  return `${notes.length}:${times.length?Math.round(times[0]):0}:${times.length?Math.round(times[times.length-1]):0}`;
};
// 結果の画面で、下の帯より下にまだ続き(ビートP・ライブログなど)があるあいだだけ、帯の上に「▼ …」の印を出す
// (2026-10-20 改善部 M8。幅320ほどの画面では、帯が判定の表のすぐ下に来て、続きがあることに気づけなかった)。
// 通常ソロのリザルトだけで使うスコア票。点・判定・操作のDOMは共用。
const RHYTHM_SOLO_RESULT_CSS=`/* 適用はソロ通常演奏だけ。変更するのは見た目で、DOM・成績・操作はそのまま。 */
[data-rhythm-result][data-mb-ticket=solo] {
 --bqt-night:#101126;--bqt-ink:#121629;--bqt-line:#444b67;--bqt-text:#eef1ff;--bqt-paper:#e9ebfd;--bqt-frost:#92f4fd;
 background:#111225;color:var(--bqt-text);
}
[data-mb-ticket=solo] [data-rhythm-result-backdrop] {opacity:.09}
[data-mb-ticket=solo] [data-rhythm-result-scroll] {padding-inline:clamp(9px,2.6cqw,18px);}
[data-mb-ticket=solo] [data-rhythm-result-song] {
 position:relative;isolation:isolate; background:linear-gradient(115deg,#303161 0%,#252355 54%,#322359 100%);
 border:0; border-radius:0; padding:10px 12px; min-width:0;
}
[data-mb-ticket=solo] [data-rhythm-result-song]::before {
 content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
 background:repeating-linear-gradient(-62deg,transparent 0 13px,#9380ff12 13px 14px);
 clip-path:polygon(64% 0,100% 0,100% 100%,48% 100%);
}
[data-mb-ticket=solo] [data-rhythm-result-jacket] {border:1px solid #9391bc88;border-radius:0;box-shadow:3px 3px #101225;}
[data-mb-ticket=solo] [data-rhythm-result-song-name] {font-size:clamp(15px,4.2cqw,22px);font-weight:900;}
[data-mb-ticket=solo] [data-rhythm-result-rank] {
 transform:none; border:0;border-left:1px solid #a7a7ed7a;border-radius:0;
 width:clamp(54px,17cqw,80px);height:65px; font-size:43px;line-height:1; background:transparent;box-shadow:none;
}
[data-mb-ticket=solo] [data-rhythm-result-title-ribbon] {
 transform:none;bottom:-1px;right:-1px;box-shadow:none;background:#ffcd54;
 font-size:8px;padding:2px 4px;border-radius:0;
}
[data-mb-ticket=solo] [data-rhythm-result-score-card] {
 color:#101629; margin-top:0; padding:9px 12px 10px;border:0;border-radius:0;
 background:var(--bqt-paper);border-bottom:4px solid #aaa8d5;position:relative;
}
[data-mb-ticket=solo] [data-rhythm-result-score-card] > div:first-child small:first-child {color:#424765;font-style:normal;letter-spacing:.2em;}
[data-mb-ticket=solo] [data-rhythm-result-score]{--mh-result-score-max:55px;color:#121629;text-shadow:none; font-weight:950;letter-spacing:-.045em;line-height:.99;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear] {border:0;border-radius:0;padding:0;background:none;column-gap:7px;margin-block:4px 2px;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear] b{background:#096958;color:white;-webkit-text-fill-color:white;border-radius:0;padding:3px 7px;letter-spacing:.06em;font-size:12px;line-height:1;text-shadow:none;filter:none;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear] small {color:#2c3c52;font-size:10px;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-clear][data-cleared=false] b {background:#8c1850;}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-record-prev]{color:#493023}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-combo-bonus]{color:#53318a}
[data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-record-gain]{color:#173f33;background:#d8f4e5;border-color:#527b6b;}
[data-mb-ticket=solo] [data-rhythm-result-score-card]>div:has(>[data-rhythm-result-best]) { border-color:#aaaac8; padding-top:5px; }
[data-mb-ticket=solo] [data-rhythm-result-score-card]>div:has(>[data-rhythm-result-best]) > * {color:#252d49;}
[data-mb-ticket=solo] [data-rhythm-next-rank] {color:#354460;}
[data-mb-ticket=solo] [data-rhythm-next-rank] b{color:#53318a;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best] [data-rhythm-best-diff]{color:#70305b;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best] [data-rhythm-best-diff][data-reached="1"]{color:#155c4f;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-gauge]{background:#b9bddb;border-radius:0;height:4px;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-fill]{background:#5e49ac;box-shadow:none;border-radius:0;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-mark]{background:#271f58;box-shadow:none;}
[data-mb-ticket=solo] [data-rhythm-result-vs-best-mark] small {color:#392e54}
[data-mb-ticket=solo] [data-rhythm-result-ratio]{height:3px;border-radius:0;margin-bottom:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgments]{gap:0;border-color:transparent;background:#17182e;min-width:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table]{border:0;background:none;border-radius:0;gap:0;padding:5px 9px;align-content:stretch;font-size:12px;font-style:normal;line-height:1.3;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] :is(dt,dd){padding-block:3px;border-bottom:1px solid #343752;align-content:center;min-width:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] :is(dt,dd):nth-last-child(-n+2){border:0;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] dt {letter-spacing:.015em;}
[data-mb-ticket=solo] [data-rhythm-result-judgment-table] dd {font-weight:800;}
[data-mb-ticket=solo] [data-rhythm-result-combo]{border-radius:0;background:#26233e;border:0;border-left:1px solid #67617d;width:36%;padding:8px;}
[data-mb-ticket=solo] [data-rhythm-result-combo]>small:first-child {color:#f3defc;font-size:10px;letter-spacing:.07em;}
[data-mb-ticket=solo] [data-rhythm-max-combo] {font-size:34px;color:#fff5ff;}
[data-mb-ticket=solo] [data-rhythm-result-combo] :is([data-rhythm-result-fast],[data-rhythm-result-slow]){border-radius:0;background:none;text-align:start;border-top:2px solid currentColor;padding-top:2px;font-size:9px;}
[data-mb-ticket=solo] [data-rhythm-result-combo] [data-rhythm-result-fast]{color:#a1efff;}
[data-mb-ticket=solo] [data-rhythm-result-combo] [data-rhythm-result-slow]{color:#f0b4ff;}
[data-mb-ticket=solo] [data-rhythm-result-actions]{background:#131529;border-top:1px solid #666280;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate{position:relative;isolation:isolate;background:transparent;border:0;border-radius:0;box-shadow:none;color:#081c2c;text-shadow:none;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate:not(.thin)::before{
 display:block;content:"";position:absolute;z-index:-1;inset:0;width:auto;height:auto;background:var(--bqt-frost);border:0;border-radius:0;opacity:1;
 clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);
 box-shadow:inset 0 -3px #4cb7cf;
}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate:not(.thin) span{color:#081c2c;text-shadow:none;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate.thin{background:#15182b;color:#dbe8ff;border:1px solid #626987;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate.thin::before{display:none;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate.thin span{color:#dbe8ff;}
[data-mb-ticket=solo] [data-rhythm-result-actions] .mhg-plate:active{transform:translateY(1px);}
[data-mb-ticket=solo] [data-rhythm-result-actions] button:focus-visible{outline:2px solid white;outline-offset:-3px;}
@container (min-width:680px){
 [data-mb-ticket=solo] [data-rhythm-result-song]{padding-block:5px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]{min-height:190px;}
 [data-mb-ticket=solo] [data-rhythm-result-score]{--mh-result-score-max:39px;}
 [data-mb-ticket=solo] [data-rhythm-result-judgment-table]{font-size:12px;}
 [data-mb-ticket=solo] [data-rhythm-result-combo]{width:36%;}
}
@container (max-width:350px){
 [data-mb-ticket=solo] [data-rhythm-result-scroll]{padding-inline:8px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]{padding-inline:9px;}
 [data-mb-ticket=solo] [data-rhythm-result-judgment-table]{font-size:11.5px;}
 [data-mb-ticket=solo] [data-rhythm-result-combo]{width:37%;}
}
/* 縦はスコアの下を目標2列に分け、自己ベスト線と「次のランク」を区別して読む。 */
@container (max-width:679px) {
 [data-mb-ticket=solo] [data-rhythm-result-score-card] {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:0 13px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]>div:first-child{grid-column:1/-1;padding-bottom:5px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]>div:has(>[data-rhythm-result-best]){
  grid-column:1;grid-row:2;display:flex;align-items:flex-start;flex-direction:column;justify-content:start;gap:0;margin:0;
 }
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-best]{font-size:16px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-next-rank]{grid-row:3;grid-column:1;line-height:1.25;font-size:10px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-result-vs-best]{grid-column:2;grid-row:2/span 2;border-top:1px solid #aaaac8;margin:0;padding:9px 4px 0 5px;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card] [data-rhythm-best-diff]{font-size:10.5px;line-height:1.4;}
 [data-mb-ticket=solo] [data-rhythm-result-score-card]:not(:has([data-rhythm-result-vs-best])) [data-rhythm-next-rank]{grid-column:1/-1;}
}
[data-mb-ticket=solo] [data-rhythm-result-score-card][data-new-record="1"] [data-rhythm-result-score]{background:none;color:#46247a;-webkit-text-fill-color:currentColor;filter:none;}
[data-mb-ticket=solo] [data-rhythm-result-score-card][data-new-record="1"]{border-bottom-color:#8062a0;}`;
// スクロールの箱(data-rhythm-result-scroll)を見て、いちばん下まで来たら消す
const RhythmResultMoreHint=({label,inline=false})=>{
  const [more,setMore]=React.useState(false);
  React.useEffect(()=>{
    const box=document.querySelector('[data-rhythm-result-scroll]');
    if(!box) return undefined;
    // 知らせる続き(ビートP・ライブログ)のいちばん下の見出しが、もう箱の中に見えていれば出さない
    // (2026-10-26 ダメダシ z01。見出しが見えているのに印が出たままで、ライブログの説明「棒=… / 数字=BAD・MISS」に重なって読めなかった)
    const update=()=>{
      const targets=[...box.querySelectorAll('[data-rhythm-result-beat-points],[data-rhythm-live-log]')];
      const last=targets[targets.length-1];
      const seen=!!last&&last.getBoundingClientRect().top<box.getBoundingClientRect().bottom-28;
      setMore(!seen&&box.scrollHeight-box.scrollTop-box.clientHeight>24);
    };
    update();
    box.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    const t=setTimeout(update,600);
    return ()=>{box.removeEventListener('scroll',update);window.removeEventListener('resize',update);clearTimeout(t);};
  },[]);
  if(!more) return null;
  // 印は下の帯の中(ボタンの上の1行)に置く。帯の上に浮かせていたら、解放の知らせ・助言の文・BEST SCORE の上に重なって読めなかった(2026-11-23 API総点検② V16・V17)
  //   横は高さが足りない(1行足すと判定の表と最大コンボの札が押しつぶされる)ので、ボタンの左に小さな札で並べる(inline)。縦はボタンの上の1行
  //   横の札は項目ごとに行を分ける(幅72pxに「ビートP・ライブログ」を入れると「ラ/イブログ」と言葉の途中で折れた。2026-12-09 点検)
  if(inline) return <div data-rhythm-result-more="inline" aria-hidden="true" className="pointer-events-none hidden w-[4.5rem] shrink-0 items-center justify-center self-stretch rounded-xl border border-white/15 bg-slate-900 px-1 text-center text-[10px] font-black leading-tight text-slate-200 landscape:flex">▼ 下に{String(label).split('・').map(item=><React.Fragment key={item}><br/>{item}</React.Fragment>)}</div>;
  return <div data-rhythm-result-more aria-hidden="true" className="pointer-events-none mb-1 flex justify-center landscape:hidden"><span className="rounded-full border border-white/15 bg-slate-900 px-3 py-0.5 text-[10px] font-black leading-4 text-slate-200">▼ 下に {label}</span></div>;
};
const RhythmChartNotePanel=({song,difficulty,chart})=>{
  const durationMs=Math.max(RHYTHM_CHART_NOTE_SEGMENT_MS,Number(song?.playDurationMs)||Number(chart?.durationMs)||0);
  const count=Math.ceil(durationMs/RHYTHM_CHART_NOTE_SEGMENT_MS);
  const key=`${song?.songId||''}|${difficulty?.id||''}`;
  const fingerprint=rhythmChartFingerprint(chart);
  const [marks,setMarks]=useState(()=>Array.from({length:count},()=>''));
  const [memo,setMemo]=useState('');
  const [status,setStatus]=useState('');
  useEffect(()=>{let alive=true;storeGet(RHYTHM_CHART_NOTES_KEY,{}).then(value=>{if(!alive)return;const saved=normalizeRhythmChartNotes(value)[key];
    if(!saved||saved.fingerprint!==fingerprint)return;
    const list=Array.isArray(saved.marks)?saved.marks:[];
    setMarks(Array.from({length:count},(_,i)=>RHYTHM_CHART_NOTE_MARKS.includes(list[i])?list[i]:''));
    setMemo(typeof saved.memo==='string'?saved.memo:'');});return()=>{alive=false;};},[key,fingerprint,count]);
  const entry=()=>({songId:song?.songId||'',displayName:song?.displayName||'',difficulty:difficulty?.id||'',level:Number(chart?.level)||0,
    fingerprint,segmentMs:RHYTHM_CHART_NOTE_SEGMENT_MS,marks,memo:memo.slice(0,1000),savedAt:new Date().toISOString()});
  const save=async()=>{const all=normalizeRhythmChartNotes(await storeGet(RHYTHM_CHART_NOTES_KEY,{}));const ok=await storeSet(RHYTHM_CHART_NOTES_KEY,{...all,[key]:entry()});setStatus(ok?'保存しました':'保存できませんでした');};
  const copy=async()=>{const text=JSON.stringify({kind:'monhero-rhythm-chart-note',version:1,...entry()});
    try{await navigator.clipboard.writeText(text);setStatus('コピーしました。チャットへ貼ってください');}catch{setStatus('コピーできませんでした');}};
  const cycle=i=>setMarks(list=>list.map((mark,k)=>k!==i?mark:RHYTHM_CHART_NOTE_MARKS[(RHYTHM_CHART_NOTE_MARKS.indexOf(mark)+1)%RHYTHM_CHART_NOTE_MARKS.length]));
  return <div data-rhythm-chart-note className="mx-auto my-3 max-w-md rounded-2xl border border-amber-300/50 bg-slate-900/80 p-3 text-left">
    <div className="flex items-baseline justify-between"><b className="text-[11px] font-black tracking-wider text-amber-200">譜面メモ（DEBUG）</b><small className="text-[9px] font-bold text-slate-400">区間を押すたびに 👍 → 👎 → なし</small></div>
    <div className="mt-2 grid grid-cols-6 gap-1">{marks.map((mark,i)=><button key={i} data-rhythm-chart-note-segment={i} data-mark={mark||'none'} onClick={()=>cycle(i)}
      className={`min-h-[40px] rounded-lg border text-[9px] font-black tabular-nums ${mark==='good'?'border-emerald-300 bg-emerald-800/70 text-emerald-50':mark==='bad'?'border-rose-300 bg-rose-900/70 text-rose-50':'border-white/15 bg-slate-800/70 text-slate-300'}`}>
      <span className="block">{rhythmClockLabel(i*RHYTHM_CHART_NOTE_SEGMENT_MS)}</span><span className="block text-[11px]">{mark==='good'?'👍':mark==='bad'?'👎':'・'}</span></button>)}</div>
    <textarea data-rhythm-chart-note-memo value={memo} onChange={e=>setMemo(e.target.value)} maxLength={1000} rows={2} placeholder="気になったところ（例: 1:20 のフリックが音と合っていない）"
      className="mt-2 w-full rounded-lg border border-white/15 bg-slate-950/80 p-2 text-[11px] font-bold text-slate-100"/>
    <div className="mt-2 grid grid-cols-2 gap-2"><button data-rhythm-chart-note-save onClick={save} className="min-h-[44px] rounded-xl bg-amber-700 text-[12px] font-black">保存</button><button data-rhythm-chart-note-copy onClick={copy} className="min-h-[44px] rounded-xl bg-slate-700 text-[12px] font-black">コピー</button></div>
    {status&&<p data-rhythm-chart-note-status className="mt-1 text-center text-[10px] font-bold text-amber-100">{status}</p>}
  </div>;
};
// ===== 判定ごとに変わる表示(2026-09-27・ユーザー指示「いまあるものを見た目変えずに軽く」) =====
// 以前は判定のたびに setView で演奏画面(RhythmTapTest・2,000行ほど)をまるごと作り直していた(CPU 1/4 の計測で1回およそ4〜6ms)。
// いまはスコアの札・コンボ数・判定の文字・ライフの数字だけを、小さな入れ物(rhythmCreateHud)を直接読むこの4つの部品が作り直す。
// 演奏画面全体を作り直すのは、コンボの段・100のくぎり・ライフの状態(ふつう・ピンチ・DOWN など)が変わったときと、能力が出たときだけ(applyJudgment の coarseKey)。
// ★見た目(要素・クラス・属性)は切り出す前とまったく同じ。値の出どころが view から hud に変わっただけ
// ★ほかの場所の view.score・view.combo は「段が変わったときの値」なので、判定ごとの数字を出すところでは使わない(使うなら hud を読む)
const rhythmHudInitial=()=>({score:0,combo:0,last:'',lastPrecise:false,fastSlow:'',lastDeltaMs:null,skyLast:'',skyLastPrecise:false,skyFastSlow:'',skyDeltaMs:null,counts:null,life:RHYTHM_LIFE_MAX,tickBroken:false,nodeCap:false});
// 空中のノーツか(判定の文字を空中の判定線の上に出す。2026-10-11 社長「地上は今まで通り、空中は地上と同じ仕組みを空中版の位置にする」)
const rhythmNoteIsSky=note=>rhythmNoteSkyHeight(note)>0||rhythmSlideHasSky(note);
/* 演奏中の様子を、演奏画面の外から「読むだけ」の窓(2026-11-07 助手とのセッションの顔とひとこと・80-screen-rhythm-assistant-session.jsx)。
   判定・スコア・譜面には一切使わない。演奏画面が開いているあいだだけ hud(上の帯の中身)・曲・曲の中の時刻を置く */
/* 読むだけの窓。マルチの観戦(2026-11-11)のために2つ足した: frames=フレームの数(送る側が1秒ごとに差を読んで、端末の重さを知る) /
   jd=見られているあいだだけ配列(判定のたびにノーツ番号と判定の番号を push するだけ。見られていなければ null で、何もしない)。送るのは演奏のループの外 */
const RHYTHM_PLAY_WATCH={hud:null,songId:'',timeMs:0,frames:0,jd:null,jx:null};
const RHYTHM_PLAY_WATCH_CODES={MARVELOUS:0,EXCELLENT:1,GREAT:2,GOOD:3,BAD:4,MISS:5};
const rhythmCreateHud=()=>{let state=rhythmHudInitial();const subs=new Set();
  return {get:()=>state,set(patch){state={...state,...patch};subs.forEach(fn=>fn());},subscribe(fn){subs.add(fn);return()=>{subs.delete(fn);};}};};
const useRhythmHud=hud=>React.useSyncExternalStore(hud.subscribe,hud.get);
// 要る値だけを読む(2026-10-11・発熱の手当て ②)。pick は数・文字など比べられる値を返すこと。値が変わらなければ React はその部品を描き直さない
// (以前は1つ変わるとスコア・コンボ・ライフ・判定の文字の4つがそろって描き直されていた。ライフは MISS 以外では変わらない)
const useRhythmHudPick=(hud,pick)=>React.useSyncExternalStore(hud.subscribe,()=>pick(hud.get()));
// コンボの横の FC / AM の印に要るのは「BAD・MISS があるか」「EXCELLENT・GREAT・GOOD があるか」だけ
/* 結果の称号(rhythmResultAchievements)と同じ決め方にそろえる(2026-12-10 点検 #2): 刻みを落としたら印を消す(tickBroken)・CHAIN SLIDE の節が MARVELOUS より下なら ALL MARVELOUS を FULL COMBO に下げる(nodeCap)。見た目だけ */
const rhythmHudCountsState=(c,h)=>{if(!c)return '';if(h&&h.tickBroken)return 'broken';if((Number(c.BAD)||0)+(Number(c.MISS)||0)>0)return 'broken';return (Number(c.EXCELLENT)||0)+(Number(c.GREAT)||0)+(Number(c.GOOD)||0)>0||(h&&h.nodeCap)?'FC':'AM';};
// 2026-12-06 社長の選択「案B」(台帳 r1205-070 追記3): 左上を2段にまとめる(ランクの輪+点数 / 難易度・Lv.・曲名)。
// ランクの帯と「→F」・BEST は外した(ランクは輪の字で分かる・BEST は結果で見せる)。
// 点数は押すたびに変わるので、コンボと同じく部品を描き直さずに字だけ直接書く(rhythmHudSetText)。React が描き直すのはランク・100万点の境目が変わったときだけ。
// 字の影はにじむ影をやめ、下のべた影(塗り直しの軽い形)にした。maxScore・bestScore は呼ぶ側の形を変えないため受け取るだけ
const rhythmHudScoreSize=big=>big?'clamp(18px,5.4cqw,22px)':'clamp(20px,6.2cqw,24px)';
const RhythmHudScore=({hud,maxScore,bestScore,compare=null,rankFx=true,look=null,totalNotes=0})=>{const rank=useRhythmHudPick(hud,h=>rhythmRankForScore(h.score)),big=useRhythmHudPick(hud,h=>h.score>=1000000);
  // S 以上のランクに上がった瞬間(2026-09-29・参考動画から)。ランクの丸が弾み、光の輪が広がって「S RANK!」が少しだけ出る。
  // 上がったときだけ(やり直しでスコアが0へ戻ったときは光らない)。Web Animations の transform と opacity だけ。
  // 演出量「最小」・軽量モードでは出さない(rankFx)。スコア・ランクの決め方には触らない
  const rankBadgeRef=useRef(null),rankRingRef=useRef(null),rankPopRef=useRef(null),rankSeenRef=useRef(rank),scoreRef=useRef(null),rankUpRef=useRef(null);
  const writeScore=useCallback(()=>{const el=scoreRef.current;if(!el)return;const text=Number(hud.get().score||0).toLocaleString();if(el._mhText!==text){rhythmHudSetText(el,text);el._mhText=text;}},[hud]);
  const setScoreRef=useCallback(el=>{scoreRef.current=el;if(el)writeScore();},[writeScore]);
  React.useLayoutEffect(()=>hud.subscribe(writeScore),[hud,writeScore]);
  React.useLayoutEffect(()=>{writeScore();});
  useEffect(()=>{const prev=rankSeenRef.current;rankSeenRef.current=rank;if(!rankFx||prev===rank)return;
    const order=id=>RHYTHM_RANKS.findIndex(item=>item.id===id);if(!(order(rank)>=0&&order(rank)<order(prev)&&order(rank)<=order('S')))return;
    if(typeof RHYTHM_FRAME_DIAG!=='undefined')RHYTHM_FRAME_DIAG.cue('rank');/* かくつきの記録に、ランクの光の時刻を残す */
    try{const badge=rankBadgeRef.current,ring=rankRingRef.current,pop=rankPopRef.current;
      if(look){/* 刃: 札が弾んで白い刃が横切り、ランクの字が刃の下に出る */const up=rankUpRef.current;
        if(badge&&typeof badge.animate==='function')badge.animate([{transform:'scale(1)'},{transform:'scale(1.5) rotate(-6deg)',offset:.2},{transform:'scale(1.12)',offset:.7},{transform:'scale(1)'}],{duration:760,easing:'cubic-bezier(.2,.9,.3,1)'});
        if(ring&&typeof ring.animate==='function')ring.animate([{opacity:1,transform:'skewX(-14deg) translateX(-40px)'},{opacity:1,transform:'skewX(-14deg) translateX(34px)',offset:.8},{opacity:0,transform:'skewX(-14deg) translateX(40px)'}],{duration:260,easing:'ease-out'});
        if(up&&typeof up.animate==='function'){up.firstChild.textContent=`${rank} RANK!`;up.animate([{opacity:0,transform:'translateX(-26px)'},{opacity:1,transform:'none',offset:.1},{opacity:1,transform:'none',offset:.84},{opacity:0,transform:'translateX(18px)'}],{duration:1500,easing:'ease-out'});}
        return;}
      if(badge&&typeof badge.animate==='function')badge.animate([{transform:'scale(1)'},{transform:'scale(1.4)',offset:.28},{transform:'scale(1)'}],{duration:620,easing:'cubic-bezier(.2,.9,.3,1.2)'});
      if(ring&&typeof ring.animate==='function')ring.animate([{opacity:1,transform:'scale(.8)'},{opacity:0,transform:'scale(2.4)'}],{duration:760,easing:'ease-out'});
      if(pop&&typeof pop.animate==='function'){pop.textContent=`${rank} RANK!`;pop.animate([{opacity:0,transform:'translateY(4px) scale(.7)'},{opacity:1,transform:'translateY(0) scale(1.1)',offset:.18},{opacity:1,transform:'translateY(0) scale(1)',offset:.75},{opacity:0,transform:'translateY(-6px) scale(1)'}],{duration:1500,easing:'ease-out'});}
    }catch(_){}},[rank,rankFx]);
  return <div className="flex items-center gap-1.5" style={look?{'--hl-rank':RHYTHM_HUD_LOOK_RANK_HEX[rank]}:undefined}><div ref={rankBadgeRef} data-rhythm-rank-badge data-hl-len={look?String(rank.length):undefined} className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-current bg-slate-950/85 landscape:h-8 landscape:w-8 ${RHYTHM_RANK_COLORS[rank]}`} style={{boxShadow:'0 2px 0 rgba(2,6,23,.9)'}}><b data-rhythm-rank className="text-base font-black leading-none">{rank}</b>{rankFx&&<><i ref={rankRingRef} data-rhythm-rank-ring aria-hidden="true" style={{position:'absolute',inset:-3,borderRadius:'9999px',border:'2px solid currentColor',boxShadow:'0 0 12px currentColor',opacity:0,pointerEvents:'none'}}/><b ref={rankPopRef} data-rhythm-rank-pop aria-hidden="true" style={{position:'absolute',left:-2,top:'100%',marginTop:2,zIndex:2,whiteSpace:'nowrap',fontSize:11,fontWeight:900,fontStyle:'italic',lineHeight:1,padding:'2px 6px',borderRadius:9999,background:'rgba(2,6,23,.88)',boxShadow:'0 0 10px currentColor',textShadow:'0 0 6px currentColor',opacity:0,pointerEvents:'none'}}/></>}</div>{/* 点数は100万点を超えると、320幅の左上に「1,050,000」がぎりぎりなので少し小さく(2026-10-29)。このコメントを style の中に書くと、横向きHUDの検査が読み取れなくなる */}<b ref={setScoreRef} data-rhythm-score data-big={look&&big?'1':undefined} className="block min-w-0 font-black leading-none tabular-nums" style={{fontSize:rhythmHudScoreSize(big),letterSpacing:'.01em',textShadow:'0 2px 0 rgba(2,6,23,.9)'}}/>{look&&<RhythmHudEdge hud={hud} maxScore={maxScore} bestScore={bestScore} compare={compare} totalNotes={totalNotes} fx={rankFx}/>}{look&&rankFx&&<span ref={rankUpRef} data-hl-rankup aria-hidden="true"><b/></span>}</div>;};
// フルコンボ・オールマーベラスが続いているか(comboStatus)。AM=ここまで全部MARVELOUS / FC=ここまでBAD・MISSなし / 空=切れた。アシストモードでは出さない
// 2026-11-28 台帳 r1128-071(社長「質を下げずに軽く」): コンボの数は押すたびに変わるので、部品を描き直さずに文字だけ直接書く。
// React が描き直すのは、出す・出さない(0 になった)・段(tier)・FC/AM の印が変わったときだけ。出来上がる画面の中身は前と同じ
const RhythmHudCombo=({hud,settings,assistOn,comboPosition,isLandscape,comboRef,comboRingRef,stageOk=false,ink=false})=>{const comboOn=useRhythmHudPick(hud,h=>h.combo>0),comboTier=useRhythmHudPick(hud,h=>h.combo>0?rhythmComboTier(h.combo):0),countsState=useRhythmHudPick(hud,h=>rhythmHudCountsState(h.counts,h));
  const numRef=useRef(null);
  // 板で描いているとき(RHYTHM_STAGE_HUD・2026-12-06 案B)は、同じ桁数の透明な字だけを置き(箱の大きさ・COMBO の字の位置を前と同じにするため)、桁が変わったときだけ書く
  const writeNum=useCallback(()=>{const el=numRef.current;if(!el)return;const v=Number(hud.get().combo)||0,stage=stageOk&&RHYTHM_STAGE_HUD.active;
    if(el._mhStage!==stage){if(stage)el.setAttribute('data-stage-hud','1');else el.removeAttribute('data-stage-hud');el._mhStage=stage;}
    const text=stage?(v>0?'0'.repeat(String(v).length):''):String(v);if(el._mhText!==text){rhythmHudSetText(el,text);el._mhText=text;}
    if(stage)RHYTHM_STAGE_HUD.combo(el,v,v>0?rhythmComboTier(v):0);},[hud,stageOk]);
  const setNumRef=useCallback(el=>{numRef.current=el;if(typeof comboRef==='function')comboRef(el);else if(comboRef)comboRef.current=el;if(el)writeNum();else if(stageOk&&RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.combo(null,0,0);},[comboRef,writeNum,stageOk]);
  React.useLayoutEffect(()=>hud.subscribe(writeNum),[hud,writeNum]);
  React.useLayoutEffect(()=>{writeNum();if(stageOk)RHYTHM_STAGE_HUD.dirty();});
  // 刃: 専用の板(RHYTHM_HUD_INK)。箱と一緒に出入りするので、出たときに渡し直す
  const setInkRef=useCallback(cv=>{RHYTHM_HUD_INK.comboCanvas(cv);if(cv)writeNum();},[writeNum]);
  if(settings.comboDisplay===false||!comboOn)return null;
  const comboStatus=settings.comboStatusDisplay===false||assistOn||!countsState||countsState==='broken'?'':countsState;
  return <div data-rhythm-combo-box data-combo-status={comboStatus} data-combo-tier={String(comboTier)} data-combo-pos={comboPosition} data-combo-wide={isLandscape?'1':''} aria-hidden="true" style={{'--mh-combo-opacity':rhythmFiniteInRange(settings.comboOpacity,RHYTHM_COMBO_OPACITY_MIN,RHYTHM_COMBO_OPACITY_MAX,100)/100}} className="pointer-events-none absolute z-[2] text-center">{ink?<span data-hl-digits><b ref={setNumRef} data-rhythm-combo data-combo-tier={String(comboTier)} className="block font-black leading-none tabular-nums text-white" style={{'--mh-combo-scale':rhythmComboTierScale(comboTier),'--mh-combo-size':rhythmFiniteInRange(settings.comboSize,RHYTHM_COMBO_SIZE_MIN,RHYTHM_COMBO_SIZE_MAX,100)/100}}/><canvas ref={setInkRef} data-hl-ink="combo"/></span>:<b ref={setNumRef} data-rhythm-combo data-combo-tier={String(comboTier)} className="block font-black leading-none tabular-nums text-white" style={{'--mh-combo-scale':rhythmComboTierScale(comboTier),'--mh-combo-size':rhythmFiniteInRange(settings.comboSize,RHYTHM_COMBO_SIZE_MIN,RHYTHM_COMBO_SIZE_MAX,100)/100}}/>}{settings.comboMilestoneFx===true&&<i ref={comboRingRef} data-rhythm-combo-ring aria-hidden="true"/>}<span data-rhythm-combo-label className="mt-1 block font-black leading-none tracking-[0.36em]">COMBO</span>{comboStatus&&<span data-rhythm-combo-status-mark={comboStatus} className="block font-black leading-none">{comboStatus==='AM'?'ALL MARVELOUS':'FULL COMBO'}</span>}</div>;};
// ライフの数字とバー。演奏画面全体が知る必要があるのはライフの状態(rhythmLifeState)だけなので、数字はここだけが作り直す
// 帯の長さは幅(width)ではなく、幅いっぱいの帯を右から切り抜いて(clip-path)出す(2026-10-13 社長報告「モンスターノーツのかくつき」・「元気」でライフが増えるとき)。
// 幅を140msかけて動かすと、そのあいだ毎コマ画面の並べ直し(レイアウト)が起きる。切り抜きなら塗り直しだけで済む。
// 色は段ごとの単色(半分より上=青緑・4分の1より上=黄・それ以下=赤。2026-12-06 案B でグラデーションをやめた)。10等分の目盛りは index.html の帯の ::after。MISS で減るときも同じ帯
const RhythmHudLife=({hud,settings,isLandscape,lifeBoxRef,lifeDamageRef,look=null})=>{const life=useRhythmHudPick(hud,h=>Math.ceil(Number(h.life)||0))/* ビートダンジョンは倍率で端数が出るので、出すときだけ整数(中の値は変えない) */;
  const lifeRatio=rhythmLifeRatio(life),lifeState=rhythmLifeState(life);
  return <div ref={lifeBoxRef} data-rhythm-life data-life-state={lifeState} data-life-wide={isLandscape?'1':''} style={{'--mh-life-ratio':lifeRatio,'--mh-life-scale':rhythmFiniteInRange(settings.lifeDisplaySize,RHYTHM_LIFE_SIZE_MIN,RHYTHM_LIFE_SIZE_MAX,150)/100}} className="relative flex flex-nowrap items-center justify-end gap-x-1"><span aria-hidden="true" data-rhythm-life-heart className="leading-none text-rose-400" style={{textShadow:'0 1px 0 rgba(2,6,23,.92)'}}>{lifeState==='down'?'💔':'♥'}</span>{/* ★太さ・幅は「小さい端末(320px)でも台形の外の空きへ収まる」ところで止めてある。
        これ以上太く・広くすると tools/mode/rhythm-hud-wedge-check.js が落ちる。
        気づきやすさは大きさではなく、色・点滅・ひび割れ・減った量の数字で出す */}<div data-rhythm-life-track className="relative rounded-full border bg-slate-950/80">{look&&<i data-hl-ghost aria-hidden="true"/>}<i data-rhythm-life-bar aria-hidden="true" className="absolute inset-y-0 left-0 rounded-full" style={{width:'100%',backgroundColor:lifeRatio>.5?'#2dd4bf':lifeRatio>.25?'#fbbf24':'#f43f5e',clipPath:`inset(0 ${(100-lifeRatio*100).toFixed(1)}% 0 0 round 999px)`,transition:settings.lightweightMode?'none':'clip-path 140ms linear'}}/></div><b data-rhythm-life-value className="font-black leading-none tabular-nums text-slate-200" style={{textShadow:'0 2px 0 rgba(2,6,23,.9)'}}>{lifeState==='down'?'DOWN':life}</b>{/* 減った量(「-50」)を、減ったその場に一瞬だけ出す。中身はapplyJudgmentが直接書く */}<b ref={lifeDamageRef} data-rhythm-life-damage aria-hidden="true" className="pointer-events-none absolute right-0 top-full mt-0.5 text-[11px] font-black leading-none tabular-nums"/></div>;};
// 判定の文字と FAST/SLOW(2026-11-28 台帳 r1128-071・社長「質を下げずに軽く」)。押すたびに変わるので、部品を描き直さずに直接書く。
// React は要素を1回作るだけで、文字・印(data-judgment など)・FAST/SLOW の色の名前には触らない(触る所を分けて、食い違いを起こさない)。
// 書く中身は前と同じ式(出来上がる画面の中身は同じ)。設定や状態(読み込み中など)が変わって React が描き直したあとも、同じ式で書き直す
// 文字は、中の文字の要素(テキストノード)を作り直さずに中身だけ書き換える(作り直すと、要素の出入りとして CSS の :has() まで見直しになる)。
// 空のときは React と同じく文字の要素を置かない
const rhythmHudSetText=(el,text)=>{const t=String(text??'');const n=el.firstChild;if(!t){if(n)el.textContent='';return;}if(n&&n.nodeType===3&&!n.nextSibling){if(n.data!==t)n.data=t;return;}el.textContent=t;};
const rhythmHudJudgmentFastSlowClass=(settings,fastSlow)=>`mt-1 block min-h-[16px] text-xs font-black tracking-[0.24em] ${!settings.fastSlowDisplay?'text-transparent':fastSlow==='FAST'?'text-cyan-300':fastSlow==='SLOW'?'text-fuchsia-300':'text-transparent'}`;
// stageOk … 板(RHYTHM_STAGE_HUD)で描いてよい部品か。演奏画面の判定の字だけ(マルチの観戦の札は今までどおり DOM)
const RhythmHudJudgment=({hud,settings,status,haloKeys,timingDisplay,judgmentTextRef,sky=false,stageOk=false,ink=false})=>{
  const textRef=useRef(null),smallRef=useRef(null),propsRef=useRef(null);propsRef.current={settings,status,haloKeys,timingDisplay,sky,stageOk};
  const write=useCallback(()=>{const el=textRef.current,sm=smallRef.current,p=propsRef.current;if(!el||!sm||!p)return;const h=hud.get(),{settings,status,haloKeys,timingDisplay}=p;
    const last=p.sky?h.skyLast:h.last,lastPrecise=p.sky?h.skyLastPrecise:h.lastPrecise,fastSlow=p.sky?h.skyFastSlow:h.fastSlow,lastDeltaMs=p.sky?h.skyDeltaMs:h.lastDeltaMs;
    const judgment=last||'',precise=lastPrecise?'1':'',halo=haloKeys&&settings.judgmentTextDisplay&&last&&status!=='error'&&status!=='loading'&&haloKeys.has(`${last}|${lastPrecise?'1':''}`)?'1':null;
    const text=status==='error'?'音源を再生できません':status==='loading'?(typeof beatQuestQuietLoading==='function'&&beatQuestQuietLoading()?'':'LOADING…'):settings.judgmentTextDisplay?last:'';
    const smallClass=rhythmHudJudgmentFastSlowClass(settings,fastSlow),smallText=settings.fastSlowDisplay?(fastSlow?(timingDisplay!=='STANDARD'&&typeof lastDeltaMs==='number'?`${fastSlow} ${Math.round(Math.abs(lastDeltaMs))}ms`:fastSlow):'—'):'—';
    // 板で描いているとき(RHYTHM_STAGE_HUD・2026-12-06 案B)は、字も印も DOM へ書かない。置き場所を測るため、FAST/SLOW の行は透明な「—」のまま置いておく
    const stage=p.stageOk&&RHYTHM_STAGE_HUD.active&&status!=='error'&&status!=='loading';
    if(el._mhStage!==stage){if(stage)el.setAttribute('data-stage-hud','1');else el.removeAttribute('data-stage-hud');el._mhStage=stage;}
    if(stage){
      if(el._mhJudgment!==''){el.setAttribute('data-judgment','');el._mhJudgment='';}
      if(el._mhPrecise!==''){el.setAttribute('data-judgment-precise','');el._mhPrecise='';}
      if(el._mhHalo!==null){el.removeAttribute('data-halo');el._mhHalo=null;}
      if(el._mhText!==''){rhythmHudSetText(el,'');el._mhText='';}
      const still=rhythmHudJudgmentFastSlowClass(settings,'');if(sm._mhClass!==still){sm.className=still;sm._mhClass=still;}
      if(sm._mhText!=='—'){rhythmHudSetText(sm,'—');sm._mhText='—';}
      RHYTHM_STAGE_HUD.judgment(el,p.sky,settings.judgmentTextDisplay?judgment:'',precise,settings.fastSlowDisplay&&fastSlow?smallText:'',fastSlow);
      return;
    }
    if(el._mhJudgment!==judgment){el.setAttribute('data-judgment',judgment);el._mhJudgment=judgment;}
    if(el._mhPrecise!==precise){el.setAttribute('data-judgment-precise',precise);el._mhPrecise=precise;}
    if(el._mhHalo!==halo){if(halo)el.setAttribute('data-halo',halo);else el.removeAttribute('data-halo');el._mhHalo=halo;}
    if(el._mhText!==text){rhythmHudSetText(el,text);el._mhText=text;}
    if(sm._mhClass!==smallClass){sm.className=smallClass;sm._mhClass=smallClass;}
    if(sm._mhText!==smallText){rhythmHudSetText(sm,smallText);sm._mhText=smallText;}},[hud]);
  const setTextRef=useCallback(el=>{textRef.current=el;if(typeof judgmentTextRef==='function')judgmentTextRef(el);else if(judgmentTextRef)judgmentTextRef.current=el;if(!el&&stageOk)RHYTHM_STAGE_HUD.judgment(null,sky,'','','','');},[judgmentTextRef,sky,stageOk]);
  React.useLayoutEffect(()=>hud.subscribe(write),[hud,write]);
  React.useLayoutEffect(()=>{write();if(stageOk)RHYTHM_STAGE_HUD.dirty();});
  const setInkRef=useCallback(cv=>{RHYTHM_HUD_INK.judgeCanvas(sky,cv);if(cv)write();},[sky,write]);
  return <><b ref={setTextRef} data-rhythm-judgment-text className="block text-[26px] font-black leading-none tracking-wide text-white"/><small ref={smallRef}/>{ink&&<canvas ref={setInkRef} data-hl-ink="judge" aria-hidden="true"/>}</>;};
// 演出の自動調整で下げた段。アプリを開いているあいだだけ覚えておき、次の曲もこの段から始める(保存はしない)
// ★オプションで見た目の設定を保存し直したら0へ戻す(rhythmResetAutoEffect)。戻さないと、「全部のせ」を選び直しても
//   アプリを開き直すまで下げたまま、しかも知らせも出なかった(2026-09-27 の点検で見つけた)
const rhythmAutoEffectMemory={level:0};
const rhythmResetAutoEffect=()=>{rhythmAutoEffectMemory.level=0;};
// 判定ラインの位置の合わせ(2026-10-14 社長「判定ラインの調整見づらいから実際の画面に切り替わって調整できるようにして」)。
// 演奏画面(本番と同じ描き方)の上に、受け付ける範囲の帯と、調整の操作を重ねる。値は動かすとすぐ演奏画面へ効き(保存はまだ)、
// 「保存して戻る」でこれまでと同じキーへ書く(地上=判定ラインの高さ judgmentLineHeight・空中=mh_rhythm_sky_line_offset_v1・
// 広さ=mh_rhythm_ground_accept_pct_v1 / mh_rhythm_sky_accept_pct_v1)。「やめる」は元の値へ戻す
// 受け付ける範囲の帯。演奏と同じ式(rhythmSkyAcceptLimit / rhythmGroundAcceptFrom)を、いま測った判定ラインの高さで数える。演奏エリアの上に重ねる(押せない)
const RhythmLineAdjustBands=({tick})=>{
  const L=RHYTHM_JUDGMENT_LINE_Y.ratio,lim=rhythmSkyAcceptLimit(),from=rhythmGroundAcceptFrom(),top=rhythmSkyAcceptTop();
  const pct=v=>`${(Math.max(0,Math.min(1,v))*100).toFixed(2)}%`;
  return <div data-rhythm-line-adjust-bands data-tick={tick} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
    <div data-rhythm-line-adjust-sky className="absolute inset-x-0" style={{top:pct(top),height:pct(lim-Math.max(0,top)),background:'rgba(244,114,182,.2)',borderBottom:'2px dashed rgba(251,207,232,.85)',borderTop:top>0?'2px dashed rgba(251,207,232,.85)':undefined}}/>
    <div data-rhythm-line-adjust-ground className="absolute inset-x-0 bottom-0" style={{top:pct(from),background:'rgba(34,211,238,.18)',borderTop:'2px dashed rgba(165,243,252,.85)'}}/>
    {lim>from&&<div data-rhythm-line-adjust-both className="absolute inset-x-0" style={{top:pct(from),height:pct(lim-from),background:'repeating-linear-gradient(135deg,rgba(244,114,182,.3) 0 8px,rgba(34,211,238,.3) 8px 16px)'}}/>}
  </div>;
};
// 調整の操作。演奏エリアの外(上の帯と同じ並び)に置くので、ボタンを押してもレーンを叩いたことにならない
// 調整の操作。演奏エリアの外(上の帯と同じ並び)に置くので、ボタンを押してもレーンを叩いたことにならない。
// 段階は2つ(2026-10-14 社長「時間で強制終了させるのやめて。普通に設定してそのあとに試すみたいな形にさせて」):
//   set … 設定する段階。曲もノーツも流さない(時間で終わらない)。5つの行を好きなだけ動かせる
//   try … 試す段階。地上と空中のノーツをくり返し流す。操作は小さくたたみ、レーンを隠さない
// 終わるのは「保存して戻る」「やめる」を押したときだけ。値(地上の下書き・元の値)は親(60-app.jsx)が持つので、段階を切り替えて作り直しても消えない
// 演奏中に何度も書き換える文字(ベスト比・経過時間・ライフの減り・ラッキーのポイント・能力のバッジ)は、文字の節(#text)を作り直さず中身だけ替える。
// textContent で入れ替えると、節の出し入れのたびに ':has(...)' を使う規則がアプリ全体の見た目を計算し直させていた
// (2026-10-15 計測。毎ノーツの重さの一部。モンスターノーツ・元気の回復の瞬間のかくつきに重なっていた)
const rhythmSetText=(el,text)=>{
  if(!el)return;
  const value=String(text),node=el.firstChild;
  if(node&&node.nodeType===3&&!node.nextSibling){if(node.nodeValue!==value)node.nodeValue=value;return;}
  el.textContent=value;
};
// ===== 曲鑑賞の帯(2026-11-23 r1119-112 案B) =====
// 鑑賞(lineAdjust.listen)ではスコア・ライフなどを隠し、ノーツと曲を見せる。下に「-10秒・止める・+10秒」と進みぐあい。
// 見た目と操作だけで、判定・譜面・音の同期は変えない(送る・戻すは listenSeek が音源の seek とノーツの作り直しで行う)
// 判定の文字とコンボ数は出す(2026-11-23 r1119-151 社長「設定でいじれていいからコンボ数の表示とか判定の表示とかもいれたい」)。
//   出す・出さないは、ふつうに遊ぶ時と同じ設定(判定の文字の表示 judgmentTextDisplay・コンボ数の表示 comboDisplay)に従う。鑑賞の結果は今までどおりどこにも残さない
// 左上はスコアの行を詰めて、曲名の横のジャケットを大きく見せる(同じ社長の指示「鑑賞のジャケットがちいさい」)
const RHYTHM_LISTEN_HIDE_CSS='[data-rhythm-pace],[data-rhythm-timing-meter],[data-rhythm-song-clock],[data-rhythm-hud-right],[data-rhythm-ability-badge]{visibility:hidden!important}[data-rhythm-hud-left]>:not([data-rhythm-hud-songline]){display:none!important}[data-rhythm-hud-right]{position:absolute!important;right:0}';
const rhythmListenClock=ms=>{const t=Math.max(0,Math.floor((Number(ms)||0)/1000));return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;};
// 鑑賞の画面の「判定・コンボ」入/切(2026-11-23 r1119-151 追記 社長「鑑賞の画面でワンタップで変えられるように」)。
// 鑑賞のあいだだけ、判定の文字(judgmentTextDisplay)とコンボ数(comboDisplay)をまとめて入/切する。ふつうに遊ぶ時のオプションの値は変えない。
// 覚え先は新しいキー mh_rhythm_listen_hud_v1('1'=入・'0'=切)。無い・壊れているときは、オプションのどちらかが入なら入(今の値に合わせる)
const RHYTHM_LISTEN_HUD_KEY='mh_rhythm_listen_hud_v1';
const rhythmListenHudRead=settings=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(RHYTHM_LISTEN_HUD_KEY):null;if(v==='1')return true;if(v==='0')return false;}catch{}
  return !!settings&&(settings.judgmentTextDisplay!==false||settings.comboDisplay!==false);};
const rhythmListenHudWrite=on=>{try{if(typeof localStorage!=='undefined')localStorage.setItem(RHYTHM_LISTEN_HUD_KEY,on?'1':'0');}catch{}};
// 判定とコンボを別々に入/切する(2026-11-24 r1119-162 社長「判定とかコンボの入りきりをひとにまとめないで」)。
// 覚え先は新しいキー mh_rhythm_listen_judge_v1・mh_rhythm_listen_combo_v1('1'=入・'0'=切)。
// 無い・壊れているときは、前のまとめた入/切(mh_rhythm_listen_hud_v1)を読む(前のキーは読むだけで書き換えない)。それも無ければ前と同じ既定
const RHYTHM_LISTEN_JUDGE_KEY='mh_rhythm_listen_judge_v1';
const RHYTHM_LISTEN_COMBO_KEY='mh_rhythm_listen_combo_v1';
const rhythmListenFlagRead=(key,settings)=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(key):null;if(v==='1')return true;if(v==='0')return false;}catch{}
  return rhythmListenHudRead(settings);};
const rhythmListenFlagWrite=(key,on)=>{try{if(typeof localStorage!=='undefined')localStorage.setItem(key,on?'1':'0');}catch{}};
// 鑑賞の画面の曲名(2026-11-23 r1119-154 社長の写真: 縦で「♪ 全部必 / 殺技でつ( / `･ω･)」と3行に崩れる)。
// 縦は右上の「🎧 鑑賞中・難易度」の札を曲名の下の段へ回して、曲名を ✕ の手前まで広げる(ジャケットは大きいまま=r1119-151)。
// 曲名は useRhythmFitText(29-rhythm-screens.jsx・#7403)で実際に測って収める: 字を縮める → 2行に折る → それでも入らない時だけ「…」
const RhythmListenSongTitle=({song,difficulty,isLandscape,mv=null})=>{
  const ref=React.useRef(null);
  const text=`♪ ${rhythmSongFullName(song)}`;
  const {fit,style}=useRhythmFitText(ref,{text,maxPx:isLandscape?13:14,minPx:9,lines:2,tighten:true});
  return <div data-rhythm-listen-songbox className="flex min-w-0 flex-1 flex-col items-start gap-1">
    <div ref={ref} data-rhythm-hud-song data-rhythm-listen-title-fit={fit.clip?'clip':`${fit.px}px/${fit.lines}`} className="block w-full min-w-0 font-black text-slate-100"
      style={{...style,lineHeight:'1.25',textShadow:'0 1px 4px rgba(2,6,23,.92)'}}>{text}</div>
    {!isLandscape&&<span data-rhythm-listen-badge className="max-w-full truncate rounded-full border border-teal-700 bg-slate-900/85 px-2 py-0.5 text-[10px] font-black leading-tight text-teal-200">{mv?'🎬 MV鑑賞中':'🎧 鑑賞中'}・{difficulty&&difficulty.id}</span>}
    {/* MV鑑賞では作り手を曲名の下に出す(r1126-106 追記4) */}
    {mv&&<span data-rhythm-listen-mv-credit className="max-w-full truncate text-[10px] font-black leading-tight text-fuchsia-100" style={{textShadow:'0 1px 4px rgba(2,6,23,.92)'}}>MV:{mv.by}</span>}
  </div>;
};
// ===== MV鑑賞の背景(2026-11-29 r1126-106 追記4・社長「通常鑑賞とMV鑑賞とわけるかんじ」) =====
// 鑑賞の画面のいちばん奥に MV を音なしで流す(曲の音と二重にしない)。絵は曲の時刻に合わせる:
//   MV の時刻 = 曲の時刻 − lead(29-rhythm-screens.jsx の RHYTHM_SONG_MVS)。曲が止まれば MV も止め、前後へ移れば MV も移る。
//   少しのずれ(20ms〜)は再生の速さを ±5% にして寄せ、大きいずれ(150ms〜)は位置を合わせ直す。0.1秒ごとに見る(毎フレームは見ない)
// 読み込むのは MV鑑賞を押したときだけ(この部品が出たとき)。判定・スコアには何も触れない(pointer-events:none)
const RhythmListenMvBack=({runRef,mv,bright='AUTO'})=>{
  const ref=useRef(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{const lead=(Number(mv&&mv.lead)||0)/1000;
    const id=setInterval(()=>{const v=ref.current,run=runRef.current,a=run&&run.audio;if(!v||!a)return;
      if(v.seeking)return;
      const playing=!run.finished&&!run.paused&&!(typeof a.paused==='function'&&a.paused())&&!(typeof a.ended==='function'&&a.ended());
      const target=(Number(a.songTimeMs&&a.songTimeMs())||0)/1000-lead;
      const dur=Number(v.duration);
      if(target<0){if(!v.paused)v.pause();if(v.currentTime>0.05)v.currentTime=0;return;}
      if(Number.isFinite(dur)&&target>=dur-0.05){if(!v.paused)v.pause();return;}
      if(!playing){if(!v.paused)v.pause();if(Math.abs(v.currentTime-target)>0.1)v.currentTime=target;return;}
      const diff=v.currentTime-target;
      if(Math.abs(diff)>0.15){v.currentTime=target;v.playbackRate=1;}
      else v.playbackRate=Math.abs(diff)>0.02?(diff>0?0.95:1.05):1;
      if(v.paused){try{const p=v.play();if(p&&typeof p.catch==='function')p.catch(()=>{});}catch(e){}}
    },100);
    return()=>{clearInterval(id);const v=ref.current;if(v){try{v.pause();}catch(e){}}};},[runRef,mv]);
  if(!mv)return null;
  return <div data-rhythm-listen-mv data-failed={failed?'1':undefined} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden" style={{zIndex:-1,background:'#000'}}>
    {!failed&&<video ref={ref} src={mv.src} muted playsInline preload="auto" disablePictureInPicture onError={()=>setFailed(true)}
      style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'contain'}}/>}
    {/* 演奏の場所と画面の外の箱は、ふだんは不透明なグラデーションで塗っている。MV鑑賞のときだけ透かして MV を見せる。
        遠近のレーン(data/rhythm-lane-svg.js)の道の黒(50%)とレーンの地(80%)、レーンの地(::before)も薄くする(線とノーツはそのまま) */}
    <style>{'main[data-rhythm-listen-mv-on],main[data-rhythm-listen-mv-on] [data-rhythm-play-area]{background:none!important}main[data-rhythm-listen-mv-on] [data-rhythm-play-area]::before{opacity:.5}main[data-rhythm-listen-mv-on] [data-rhythm-lane-svg]>polygon:first-of-type{fill-opacity:.08}main[data-rhythm-listen-mv-on] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill-opacity:.3}'}</style>
    {/* ノーツが見やすいよう、MV の上に薄い暗幕を1枚(動画に filter は掛けない。重くなるため) */}
    {/* 鑑賞のオプションの「背景・MVの明るさ」(r1211-032)で幕を濃くする。100%(おまかせ)は今までどおり */}
    <div data-rhythm-listen-mv-dim={bright} className="absolute inset-0" style={{background:`rgba(2,6,23,${bright==='40'?.62:bright==='70'?.36:.12})`}}/>
    {/* 操作を隠して演奏と同じ画面にしても作り手が分かるよう、右下にも小さく出す */}
    <p data-rhythm-listen-mv-by className="absolute whitespace-nowrap text-[9px] font-black text-white/70" style={{right:'calc(var(--mh-sa-right,0px) + 6px)',bottom:'calc(var(--mh-sa-bottom,0px) + 4px)',textShadow:'0 1px 3px #000'}}>MV:{mv.by}</p>
    {failed&&<p className="absolute inset-x-0 top-1/2 px-4 text-center text-[11px] font-bold text-slate-300">MVを読み込めませんでした</p>}
  </div>;
};
// ===== 歌詞(2026-12-11 r1211-033 社長「歌詞も表示できるようにしたい」・下に出す・鑑賞と演奏の両方・カラオケのように1字ずつ) =====
// data/rhythm-lyrics.js の RHYTHM_SONG_LYRICS[音源id] = [[行の頭ms, '行', [字ごとの、行の頭からのms]], …](音源の頭からの時刻=曲の時刻)。
// 画面の下(鑑賞は操作の帯の上・演奏は判定ラインの下の帯)に、今の行を大きく・次の行を小さく出し、歌った字まで黄色にする。
// 毎フレーム曲の時刻を読むが、行が替わったときだけ描き直し、字の色は数が変わったときだけ付け替える(重くしない)。判定・スコアには何も触れない
const rhythmSongLyricsOf=song=>{try{const id=song&&song.bgmTrackId;const v=typeof RHYTHM_SONG_LYRICS==='object'&&RHYTHM_SONG_LYRICS&&id?RHYTHM_SONG_LYRICS[id]:null;return Array.isArray(v)&&v.length?v:null;}catch(_){return null;}};
const RHYTHM_LYRIC_LEAD_MS=400, RHYTHM_LYRIC_HOLD_MS=2500;
const RhythmLyrics=({runRef,lines,isLandscape})=>{
  const [idx,setIdx]=useState(-1);
  const boxRef=useRef(null),curRef=useRef(null),doneRef=useRef(-1),idxRef=useRef(-1);
  const [bottom,setBottom]=useState(null),[top,setTop]=useState(null);
  useEffect(()=>{let raf=0,lastPos=0;
    const loop=now=>{raf=requestAnimationFrame(loop);const run=runRef.current,a=run&&run.audio;
      const ms=a&&typeof a.songTimeMs==='function'?Number(a.songTimeMs())||0:-1;
      // 出す行: 頭の少し前から、次の行の頭まで(最後の字のあと少しで消す)
      let i=-1;for(let k=0;k<lines.length;k++){if(lines[k][0]-RHYTHM_LYRIC_LEAD_MS<=ms)i=k;else break;}
      if(i>=0){const l=lines[i],end=l[0]+(l[2].length?l[2][l[2].length-1]:0)+RHYTHM_LYRIC_HOLD_MS;const nx=lines[i+1];if(ms>end&&(!nx||ms<nx[0]-RHYTHM_LYRIC_LEAD_MS))i=-1;}
      if(i!==idxRef.current){idxRef.current=i;doneRef.current=-1;setIdx(i);}
      if(i>=0&&curRef.current){const l=lines[i];let n=0;for(let k=0;k<l[2].length;k++){if(l[0]+l[2][k]<=ms)n=k+1;else break;}
        if(n!==doneRef.current){doneRef.current=n;const kids=curRef.current.children;for(let k=0;k<kids.length;k++){const on=k<n;if(kids[k]._on!==on){kids[k]._on=on;kids[k].style.color=on?'#fde047':'';}}}}
      // 鑑賞の操作の帯があるときはその上へ(0.5秒ごとに測る)
      if(now-lastPos>500){lastPos=now;const bar=document.querySelector('[data-rhythm-listen-bar]:not([data-layout="side"])');
        /* 「🔄横・縦」で回しているときは、測った箱も画面の高さ・幅も回した向きで見る(回さずに測ると歌詞が画面の外へ出ていた・2027-01-01) */const turned=viewTurned(),viewH=turned?window.innerWidth:window.innerHeight,viewW=turned?window.innerHeight:window.innerWidth;
        const b=bar?Math.round(viewH-viewRectOf(bar).top+8):null;setBottom(p=>p===b?p:b);
        // 横向き: HUD の左の固まりと、左へ回った時計の行の下に置く(狭い横画面では時計が2段目に下がる)
        if(isLandscape){const hl=document.querySelector('[data-rhythm-hud]>*');const ck=document.querySelector('[data-rhythm-song-clock]');
          let t=hl?viewRectOf(hl).bottom:0;if(ck){const r=viewRectOf(ck);if(r.left<viewW*0.4&&r.height>0)t=Math.max(t,r.bottom);}
          const tt=t>0?Math.round(t+6):null;setTop(p=>p===tt?p:tt);}}};
    raf=requestAnimationFrame(loop);return()=>cancelAnimationFrame(raf);},[runRef,lines,isLandscape]);
  if(idx<0)return null;
  const l=lines[idx],nx=lines[idx+1];
  // 横向きは下がレーンで埋まるので、HUD の下の左上(レーンの外の暗い所)へ左寄せで出す(2026-12-11 r1211-033 社長「横向きの重なりを直して」)
  const pos=isLandscape?{left:'calc(var(--mh-sa-left,0px) + 12px)',top:top!=null?`${top}px`:'calc(var(--mh-sa-top,0px) + 64px)',width:'34vw'}
    :{left:0,right:0,bottom:bottom!=null?`${bottom}px`:'calc(var(--mh-sa-bottom,0px) + 10px)'};
  return <div data-rhythm-lyrics data-layout={isLandscape?'side':'bottom'} aria-hidden="true" className={`pointer-events-none absolute z-[34] flex ${isLandscape?'justify-start':'justify-center px-3'}`}
    style={pos}>
    <div ref={boxRef} className={`max-w-[min(100%,640px)] rounded-xl border border-white/10 px-3 py-1.5 ${isLandscape?'text-left':'text-center'}`} style={{background:'rgba(2,6,23,.72)'}}>
      <div ref={curRef} key={idx} data-rhythm-lyric-now className={`font-black leading-snug text-white ${isLandscape?'text-[15px]':'text-[16px] max-[359px]:text-[13px]'}`} style={{wordBreak:'keep-all',overflowWrap:'anywhere',textShadow:'0 1px 3px rgba(2,6,23,.9)'}}>
        {[...l[1]].map((c,k)=><span key={k}>{c}</span>)}
      </div>
      {nx&&<div data-rhythm-lyric-next className="mt-0.5 truncate text-[11px] font-bold leading-tight text-slate-400">{nx[1]}</div>}
    </div>
  </div>;
};
const RhythmListenBar=({runRef,song,difficulty,mv=null,onSeek,onPause,onClose,isLandscape,paused=false,judgeOn=true,comboOn=true,lyricsOn=true,onToggleJudge=null,onToggleCombo=null,onToggleLyrics=null,onHide=null,onOptions=null})=>{
  const [now,setNow]=useState({ms:0,total:0});
  useEffect(()=>{const id=setInterval(()=>{const run=runRef.current;const a=run&&run.audio;if(!a)return;const ms=Number(a.songTimeMs&&a.songTimeMs())||0;const total=Number(a.durationMs)||0;setNow(p=>Math.abs(p.ms-ms)<120&&p.total===total?p:{ms,total});},250);return()=>clearInterval(id);},[runRef]);
  const pct=now.total>0?Math.max(0,Math.min(100,now.ms/now.total*100)):0;
  const btn='flex min-h-[44px] items-center justify-center rounded-xl border border-slate-500 bg-slate-800 font-black text-white';
  // 判定の文字とコンボ数の入/切(r1119-151 追記)。入は水色の縁、切は灰色で、いまどちらかが見て分かるように。
  // 判定とコンボは別々のボタン(2026-11-24 r1119-162)。どちらも押せる大きさ(高さ44px)で、細い画面では幅を分け合う
  const flagBtn=(key,label,on,onToggle,hideLabel,showLabel)=>typeof onToggle==='function'?<button type="button" data-rhythm-listen-toggle={key} data-state={on?'on':'off'} aria-pressed={on} onClick={onToggle}
    aria-label={on?hideLabel:showLabel}
    className={`flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl border px-0.5 leading-none ${on?'border-cyan-300 bg-cyan-900/80 text-cyan-50':'border-slate-600 bg-slate-800/90 text-slate-400'}`}>
    <small className="whitespace-nowrap text-[9px] font-black">{label}</small><b className="mt-1 text-[13px] font-black">{on?'入':'切'}</b></button>:null;
  const judgeToggle=flagBtn('judge','判定',judgeOn,onToggleJudge,'判定の文字を隠す','判定の文字を出す');
  const comboToggle=flagBtn('combo','コンボ',comboOn,onToggleCombo,'コンボ数を隠す','コンボ数を出す');
  // 歌詞の入/切(2027-01-01 r1226-838「歌詞のオンオフどこいった？」)。歌詞のある曲だけ(onToggleLyrics が来た時だけ)。値は鑑賞のオプションの「歌詞」そのもの
  const lyricsToggle=flagBtn('lyrics','歌詞',lyricsOn,onToggleLyrics,'歌詞を隠す','歌詞を出す');
  // 操作を隠す(2026-11-24 r1119-162 社長「動画用にも使いたいから実際は演奏するときと同じ表示にもできるように」)。
  // 押すと、この帯と ✕ を消し、上の表示もふつうに遊ぶ時と同じ形にする。画面のどこかを叩くと戻る(RhythmListenReveal)
  const hideBtn=typeof onHide==='function'?<button type="button" data-rhythm-listen-hide onClick={onHide} aria-label="操作を隠して、演奏する時と同じ画面にする"
    className="flex min-h-[44px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl border border-slate-500 bg-slate-800 px-0.5 leading-none text-white">
    <small className="whitespace-nowrap text-[9px] font-black text-slate-300">操作</small><b className="mt-1 whitespace-nowrap text-[12px] font-black">隠す</b></button>:null;
  return <>
    <style>{RHYTHM_LISTEN_HIDE_CSS}</style>
    {/* 一時停止の窓が開いているあいだは、帯と右上を出さない(窓の「再開」「リスタート」「曲選びへ戻る」に重なるため) */}
    {!paused&&<>
    <div data-rhythm-listen-top className="pointer-events-auto absolute z-[35] flex items-center gap-1.5" style={{top:'calc(var(--mh-sa-top,0px) + 8px)',right:'calc(var(--mh-sa-right,0px) + 10px)'}}>
      {/* 縦は札を曲名の下の段へ回す(RhythmListenSongTitle・r1119-154)。横は今までどおり ✕ の左 */}
      {isLandscape&&<span data-rhythm-listen-badge className="max-w-[220px] truncate rounded-full border border-teal-700 bg-slate-900/85 px-2.5 py-1 text-[11px] font-black text-teal-200">{mv?'🎬 MV鑑賞中':'🎧 鑑賞中'}・{difficulty&&difficulty.id}</span>}
      <button type="button" data-rhythm-listen-close onClick={onClose} aria-label="鑑賞をやめて曲選びへ戻る" className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-500 bg-slate-900/85 text-base font-black text-white">✕</button>
    </div>
    {/* 横はレーンの下に判定ラインがあり、下の帯だと重なるので、右の空き(レーンの外)へ縦に並べる。
        「判定・コンボ」のボタンを足して列が伸びたので、真ん中寄せをやめて右上の ✕ の下から並べる(r1119-151 追記) */}
    {isLandscape?<div data-rhythm-listen-bar data-layout="side" className="pointer-events-auto absolute z-[35] flex w-[96px] flex-col items-stretch gap-1.5 rounded-2xl border border-slate-600 bg-slate-900/90 p-1.5" style={{right:'calc(var(--mh-sa-right,0px) + 8px)',top:'calc(var(--mh-sa-top,0px) + 62px)'}}>
      <span data-rhythm-listen-time className="text-center text-[10px] font-black tabular-nums leading-tight text-slate-200">{rhythmListenClock(now.ms)}<br/><small className="text-[9px] text-slate-400">/ {rhythmListenClock(now.total)}</small></span>
      <div className="relative h-1.5 rounded-full bg-slate-700"><div className="absolute inset-y-0 left-0 rounded-full bg-teal-400" style={{width:`${pct}%`}}/></div>
      {/* 判定とコンボを分けてボタンが増えたので、-10秒・+10秒と判定・コンボをそれぞれ横に2つ並べ、列の高さは前と変えない(r1119-162) */}
      <div className="grid grid-cols-2 gap-1">
        <button type="button" data-rhythm-listen-seek="-10000" onClick={()=>onSeek(-10000)} aria-label="10秒戻す" className={`${btn} min-w-0 px-0.5 text-[11px]`}>-10秒</button>
        <button type="button" data-rhythm-listen-seek="10000" onClick={()=>onSeek(10000)} aria-label="10秒送る" className={`${btn} min-w-0 px-0.5 text-[11px]`}>+10秒</button>
      </div>
      {/* 歌詞のある曲は、止めるボタンの右に「歌詞」を並べる(判定・コンボと2×2。列の高さを変えないので、高さ320でもはみ出さない) */}
      <div className="flex gap-1"><button type="button" data-rhythm-listen-pause onClick={onPause} aria-label="止める" className="flex h-12 min-w-0 flex-1 items-center justify-center rounded-xl border border-teal-300/60 text-lg font-black text-white" style={{background:'linear-gradient(180deg,#14b8a6,#0e7490)'}}>Ⅱ</button>{lyricsToggle}</div>
      <div className="flex gap-1">{judgeToggle}{comboToggle}</div>
      {/* 鑑賞専用のオプション(r1211-032)。押すと止めて窓を開く。横の低い画面(高さ320)でも列が伸びないよう「操作 隠す」と横に並べる */}
      <div className="flex gap-1">{typeof onOptions==='function'&&<button type="button" data-rhythm-listen-options onClick={onOptions} aria-label="鑑賞のオプションを開く" className={`${btn} min-w-0 flex-1 px-0.5 text-[11px]`}>設定</button>}{hideBtn}</div>
    </div>
    :<div data-rhythm-listen-bar className="pointer-events-auto absolute z-[35] rounded-2xl border border-slate-600 bg-slate-900/90 px-3 py-2" style={{left:'10px',right:'10px',bottom:'calc(var(--mh-sa-bottom,0px) + 8px)'}}>
      <div className="flex items-center gap-2 text-[10px] font-black tabular-nums text-slate-200">
        <span data-rhythm-listen-time>{rhythmListenClock(now.ms)}</span>
        <div className="relative h-1.5 flex-1 rounded-full bg-slate-700"><div className="absolute inset-y-0 left-0 rounded-full bg-teal-400" style={{width:`${pct}%`}}/></div>
        <span>{rhythmListenClock(now.total)}</span>
        {/* 鑑賞専用のオプション(r1211-032)。下の列は320幅でいっぱいなので、時間の行の右に置く。押すと止めて窓を開く */}
        {typeof onOptions==='function'&&<button type="button" data-rhythm-listen-options onClick={onOptions} aria-label="鑑賞のオプションを開く" className="flex min-h-[44px] shrink-0 items-center justify-center rounded-xl border border-slate-500 bg-slate-800 px-3 text-[11px] font-black text-white">設定</button>}
          {lyricsToggle&&hideBtn&&<div className="flex w-[44px] shrink-0">{hideBtn}</div>}
      </div>
      {/* 判定・コンボ・操作を隠すのボタンが増えたので、1行に並べて幅を分け合う(320幅でも1行・r1119-162)。
            歌詞のある曲では「歌詞」が判定・コンボの隣に入り、「操作 隠す」は上の行の「設定」の隣へ移る(7つ並べると320幅で押しにくい) */}
      <div className="mt-1.5 flex items-center justify-center gap-1.5">
        <button type="button" data-rhythm-listen-seek="-10000" onClick={()=>onSeek(-10000)} aria-label="10秒戻す" className={`${btn} min-w-0 flex-1 px-0.5 text-[11px]`}>-10秒</button>
        <button type="button" data-rhythm-listen-pause onClick={onPause} aria-label="止める" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-teal-300/60 text-lg font-black text-white" style={{background:'linear-gradient(180deg,#14b8a6,#0e7490)'}}>Ⅱ</button>
        <button type="button" data-rhythm-listen-seek="10000" onClick={()=>onSeek(10000)} aria-label="10秒送る" className={`${btn} min-w-0 flex-1 px-0.5 text-[11px]`}>+10秒</button>
        {judgeToggle}{comboToggle}{lyricsToggle||hideBtn}
      </div>
    </div>}
    </>}
  </>;
};
// 鑑賞の操作を隠しているあいだ(r1119-162)。画面のどこを叩いても操作が戻る。見た目は何も出さない(動画に映らないように)。
// 一時停止の窓が開いているあいだは置かない(窓のボタンを押せるように)
const RhythmListenReveal=({onShow,paused=false})=>paused?null:<button type="button" data-rhythm-listen-reveal onClick={onShow} aria-label="鑑賞の操作を出す"
  className="pointer-events-auto absolute inset-0 z-[35] cursor-default bg-transparent" style={{WebkitTapHighlightColor:'transparent'}}/>;
const RhythmLineAdjustPanel=({adjust,onBump,isLandscape})=>{
  const read=()=>({ground:Number(adjust.ground),skyLine:RHYTHM_SKY_LINE_OFFSET.pct,groundW:RHYTHM_ACCEPT_WIDTH.ground,skyW:RHYTHM_ACCEPT_WIDTH.sky,skyTop:RHYTHM_ACCEPT_WIDTH.skyTop});
  const [vals,setVals]=useState(read);
  const apply=next=>{RHYTHM_SKY_LINE_OFFSET.pct=next.skyLine;RHYTHM_ACCEPT_WIDTH.ground=next.groundW;RHYTHM_ACCEPT_WIDTH.sky=next.skyW;RHYTHM_ACCEPT_WIDTH.skyTop=next.skyTop;setVals(next);onBump();};
  const change=(key,v)=>{if(key==='ground'){const g=rhythmFiniteStep(v,RHYTHM_JUDGMENT_LINE_HEIGHT_MIN,RHYTHM_JUDGMENT_LINE_HEIGHT_MAX,RHYTHM_JUDGMENT_LINE_HEIGHT_STEP);setVals(x=>({...x,ground:g}));adjust.onGround(g);return;}
    const norm=key==='skyLine'?rhythmNormalizeSkyLineOffset(v):key==='skyTop'?rhythmNormalizeSkyAcceptTop(v):rhythmNormalizeAcceptWidth(v);apply({...vals,[key]:norm});};
  // 空中の線を動かせる範囲は、いまの画面と地上の線の高さで決まる(画面に収まる分だけ)
  const skyRange=rhythmSkyLineOffsetRange(RHYTHM_SKY_LIFT.base,RHYTHM_JUDGMENT_LINE_Y.ratio);
  const rows=[
    ['ground','地上の判定ライン',RHYTHM_JUDGMENT_LINE_HEIGHT_MIN,RHYTHM_JUDGMENT_LINE_HEIGHT_MAX,RHYTHM_JUDGMENT_LINE_HEIGHT_STEP,'%',0],
    ['groundW','地上の受付の広さ',RHYTHM_ACCEPT_WIDTH_MIN_PCT,100,RHYTHM_ACCEPT_WIDTH_STEP_PCT,'%',0],
    ['skyLine','空中の判定ライン',skyRange.min,skyRange.max,RHYTHM_SKY_LINE_OFFSET_STEP_PCT,'%',1],
    ['skyW','空中の受付の広さ(下側)',RHYTHM_ACCEPT_WIDTH_MIN_PCT,100,RHYTHM_ACCEPT_WIDTH_STEP_PCT,'%',0],
    ['skyTop','空中の受付の上の端',RHYTHM_SKY_ACCEPT_TOP_MIN_PCT,RHYTHM_SKY_ACCEPT_TOP_MAX_PCT,RHYTHM_SKY_ACCEPT_TOP_STEP_PCT,'%',0],
  ];
  // 試す段階(保存したあと)は、操作パネルを出さない。右上の一時停止の下に小さく「位置を直す」「終わる」だけを置く
  //   (2026-10-14 社長「位置調整してるときにノーツ落ちてくるのも邪魔」「試しにやるにも左の設定邪魔」)
  // オプションの「▶ 見てみる」の見本(2026-11-11)。自動で叩いて流すだけなので、右上は「設定へ戻る」だけ(保存前の設定のまま戻る)
  if(adjust.preview)return <div data-rhythm-option-preview-panel className={`pointer-events-auto absolute z-[35] flex flex-col items-end gap-1 ${isLandscape?'right-1 top-[54px]':'right-2 top-[76px]'}`}>
    <button type="button" data-rhythm-option-preview-back onClick={adjust.onEnd} className="min-h-[44px] rounded-xl border border-white/30 bg-slate-900/90 px-3 text-[12px] font-black text-white">設定へ戻る</button>
    <span data-rhythm-option-preview-note className="max-w-[160px] rounded-lg bg-violet-900/85 px-2 py-1 text-right text-[10px] font-bold leading-snug text-violet-50">見本(自動で叩きます)<br/>保存前の設定で表示中</span>
  </div>;
  if(adjust.phase==='try')return <div data-rhythm-line-adjust-panel data-phase="try" className={`pointer-events-auto absolute z-[35] flex flex-col items-end gap-1 ${isLandscape?'right-1 top-[54px]':'right-2 top-[76px]'}`}>
    <button type="button" data-rhythm-line-adjust-fix onClick={adjust.onFix} className="min-h-[40px] rounded-lg border border-white/25 bg-slate-900/90 px-2 text-[11px] font-black text-cyan-100">位置を直す</button>
    <button type="button" data-rhythm-line-adjust-end onClick={adjust.onEnd} className="min-h-[40px] rounded-lg border border-white/25 bg-slate-900/90 px-2 text-[11px] font-black text-white">終わる</button>
  </div>;
  // 位置を設定する段階: ノーツは流さない・時間の制限もない。5つの値を動かし、下の「保存して試す」で保存してから試す
  return <div data-rhythm-line-adjust-panel data-phase="set" className={`pointer-events-auto absolute z-[35] overflow-y-auto rounded-xl border border-white/20 bg-slate-950/95 p-1.5 text-white shadow-[0_6px_18px_rgba(0,0,0,.5)] ${isLandscape?'left-1 top-1 bottom-1 w-[300px]':'inset-x-2 top-[76px] max-h-[62%]'}`}>
    <b className="block px-0.5 text-[11px] font-black leading-tight text-amber-200">判定ラインの位置を合わせる</b>
    {!isLandscape&&<small className="block px-0.5 text-[9px] font-bold leading-snug text-slate-300">水色=地上・桃色=空中を受け付ける範囲。「保存して試す」でノーツを流して叩けます</small>}
    {rows.map(([key,label,min,max,step,suffix,dec])=>{const v=Number(vals[key]);const shown=`${dec?v.toFixed(dec):v}${suffix}`;
      return <div key={key} data-rhythm-line-adjust-row={key} className="mt-0.5">
        <div className="flex items-baseline justify-between px-0.5"><small className="text-[10px] font-black text-cyan-100">{label}</small><output data-rhythm-line-adjust-value={key} className="text-[11px] font-black tabular-nums text-white">{shown}</output></div>
        <div className="grid grid-cols-[40px_1fr_40px] items-center gap-1">
          <button type="button" data-rhythm-line-adjust-nudge={`${key}-`} disabled={v<=min} onClick={()=>change(key,v-step)} className="min-h-[40px] rounded-lg bg-slate-100 text-[14px] font-black text-slate-900 disabled:opacity-35">−</button>
          <input type="range" data-rhythm-line-adjust-slider={key} aria-label={`${label}を変える`} min={min} max={max} step={step} value={v} onChange={e=>change(key,Number(e.target.value))} className="w-full accent-cyan-300"/>
          <button type="button" data-rhythm-line-adjust-nudge={`${key}+`} disabled={v>=max} onClick={()=>change(key,v+step)} className="min-h-[40px] rounded-lg bg-slate-100 text-[14px] font-black text-slate-900 disabled:opacity-35">＋</button>
        </div>
      </div>;})}
    <div className="mt-1.5 grid grid-cols-[1fr_auto] gap-1">
      <button type="button" data-rhythm-line-adjust-save onClick={adjust.onSaveTry} className="min-h-[40px] rounded-lg bg-amber-400 px-2 text-[12px] font-black text-slate-950">保存して試す</button>
      <button type="button" data-rhythm-line-adjust-cancel onClick={adjust.onCancel} className="min-h-[40px] rounded-lg border border-white/25 bg-slate-800 px-3 text-[12px] font-black">キャンセル</button>
    </div>
  </div>;
};
// 本オープン記念ステージの紙吹雪(B5)。決まった並び(乱数を使わない)なので、毎回同じ見え方になる
// SINGULARITY: 道と一緒に動く物を入れる2つの箱(0=奥: 道・判定の帯・空中・押した光 / 1=手前: 叩いた光・ノーツ・判定線)。動かすのは箱だけ(1つずつ動かすと、1コマ1.5ミリ秒重かった)。
// ほかの難易度では箱を作らず、画面の並びも今までのまま。測る処理より先に箱が画面に入るよう、この2つは画面の部品のはじめの方で呼ぶ(演奏と観戦で共通)
function useRhythmRigs(on,areaRef){
  const rigs=useMemo(()=>on?['back','front'].map(name=>{const box=document.createElement('div');box.setAttribute('data-eclipse-rig',name);return box;}):null,[on]);
  // 結果の画面から「もう1度プレイ」で戻ると、演奏の場所は新しい要素になる。描くたびに、いまの場所に入っているかを見て足す
  React.useLayoutEffect(()=>{const area=areaRef.current;if(rigs&&area&&rigs[0].parentNode!==area)area.append(...rigs);});
  React.useLayoutEffect(()=>()=>{if(rigs)rigs.forEach(box=>box.remove());},[rigs]);
  return rigs;
}
const rhythmInRig=(rigs,n,node)=>rigs?ReactDOM.createPortal(node,rigs[n]):node;
// looks … SINGULARITY の型の色(曲の途中で色が変わる曲は2つ以上)。同じ1枚を、曲が始まる前に1回だけ塗り替えて、ふつうの画像として置く。
// 絵は増えない・読みこみも増えない(canvas のまま動かすと、毎コマの重ね直しで1.5ミリ秒かかった)。塗り終わるまでは、もとの絵を出しておく
function RhythmMoonBackdrop({looks=null}){
  const ref=useRef(null),key=looks?looks.join('+'):'';
  React.useEffect(()=>{
    if(!key)return;let off=false;const urls=[],img=new Image(),work=document.createElement('canvas');img.decoding='async';
    img.onload=async()=>{
      const names=key.split('+');
      for(let n=0;n<names.length&&!off;n++){
        if(!mhSingularity.made?.paint(work,img,names[n]))return;
        const blob=await new Promise(done=>work.toBlob(done,'image/jpeg',.92));if(off||!blob)return;
        const url=URL.createObjectURL(blob),el=ref.current?.querySelectorAll('img')[n];urls.push(url);if(el)el.src=url;
      }
      work.width=work.height=1;
    };
    img.src=RHYTHM_ECLIPSE_ART;
    return()=>{off=true;img.onload=null;urls.forEach(url=>URL.revokeObjectURL(url));};
  },[key]);
  return <i ref={ref} aria-hidden="true" data-eclipse-backdrop="">{(key?key.split('+'):['']).map((look,n)=><img key={look} data-eclipse-scene="" draggable={false} alt="" decoding="async" src={RHYTHM_ECLIPSE_ART} style={n?{visibility:'hidden'}:undefined}/>)}<b data-eclipse-veil=""/></i>;
}
function RhythmGrandStage({settings}){
  return <div data-rhythm-grand-stage data-still={settings.effectAmount==='MINIMAL'||settings.lightweightMode?'1':undefined} aria-hidden="true">
  <style>{`[data-rhythm-grand-stage]{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background:radial-gradient(ellipse 70% 38% at 50% 0%,rgba(255,196,64,.42),rgba(255,196,64,0) 70%),linear-gradient(180deg,rgba(255,214,102,.10),rgba(255,214,102,0) 45%)}[data-rhythm-grand-stage] i{position:absolute;top:-4%;width:1.2vmin;height:2.2vmin;border-radius:2px;opacity:.9;animation:mhGrandConfetti linear infinite}[data-rhythm-grand-stage][data-still] i{animation:none}[data-rhythm-grand-stage] b{position:absolute;left:0;right:0;top:24%;text-align:center;font:900 7vmin/1 system-ui,sans-serif;letter-spacing:.12em;color:rgba(255,220,120,.16)}@keyframes mhGrandConfetti{from{transform:translateY(0) rotate(0deg)}to{transform:translateY(110vh) rotate(540deg)}}`}</style>
  <b>GRAND OPEN</b>
  {RHYTHM_GRAND_STAGE_CONFETTI.map((c,k)=><i key={k} style={{left:`${c.x}%`,background:c.color,animationDuration:`${c.dur}s`,animationDelay:`${c.delay}s`,top:settings.effectAmount==='MINIMAL'||settings.lightweightMode?`${c.y}%`:undefined}}/>)}
</div>;
}
const RHYTHM_GRAND_STAGE_CONFETTI=Object.freeze(Array.from({length:48},(_,k)=>Object.freeze({
  x:(k*37)%100, y:(k*53)%90, dur:6+(k*7)%6, delay:-((k*13)%11),
  color:['#ffd45e','#ff9ec4','#8fd8ff','#ffffff','#ffc061'][k%5]})));
/* ===== フルコンボ以上で曲を終えたときの演出(2026-11-23・社長が選んだ案A「光の柱と花火」・台帳 r1119-143) =====
   社長「フルコンボって文字で出るだけ」。演奏画面(道と判定ライン)を残したまま、その上へ重ねる:
   判定ラインが光って左右へ伸びる → 6本のレーンから光の柱が立つ → 称号が弾んで入り、後ろで光の筋が回り、火花が散る。
   段で差を付ける: fc=金・橙 / ae=水色と金・光の輪1つ / am=虹・画面が一瞬白く光る・光の輪3重・火花が倍。
   ★絵・動画は足さない。動かすのは transform と opacity だけ(柱・筋・粒はグラデーションの箱)。
   ★柱の位置は、出た瞬間に1回だけ道の形(rhythmProjectLane)から割合で決める。演奏の場所の中に置くので、🔄横でもそろう。
   ★タップで結果へ進む(onSkip)。火花は「火花」の演出を出さないにしたとき出さない。
   ★演出量「最小」・軽量モード・フルコンボの大きな表示OFF では、この重ね自体を出さない(finish が 'celebrate' へ進めない)。
     端末の「動きを減らす」設定では動かさず、称号だけを止めて出す(index.html) */
const RHYTHM_CELEBRATE_MS=1800;
const RHYTHM_CELEBRATE_TITLES=Object.freeze({fc:'FULL COMBO!',ae:'ALL EXCELLENT!!',am:'ALL MARVELOUS!!'});
const rhythmCelebrateTierOf=a=>!a?null:a.allMarvelous?'am':a.allExcellent?'ae':a.fullCombo?'fc':null;
const RHYTHM_CELEBRATE_RAINBOW=Object.freeze(['#f0abfc','#fde68a','#86efac','#67e8f9','#c4b5fd','#fb7185']);
const RHYTHM_CELEBRATE_AE=Object.freeze(['#67e8f9','#fde68a']);
/* ===== 結果の画面の出方(2026-11-23・案A・台帳 r1119-143) =====
   社長「スコアとか判定結果のほうをもっとメインに」「数字が上がる演出でじゃん！みたいな」「ハイスコアと比較して超えるかどうか」。
   札が下から順に入る → スコアが0から数え上がる(横に自己ベストの印の付いた棒・「自己ベストまで あと ○○」が減る)
   → 越えた瞬間に NEW RECORD の札と伸びた点が弾む → 止まる瞬間に数字が光って決まる(じゃん！)→ ランクのはんこ → 称号の札。
   判定の内訳は行ごとに右から入って数え上がる。経験値など下の物は最後に出る。ボタンは初めから押せる。
   ★タップでいつでも止まった形へ飛ぶ。演出の設定「結果の画面の演出」を「出さない」にしたときだけ、初めから止まった形(数えない)。
   (2026-11-24 までは演出量「最小」・軽量モード・動きを減らすでも止めていた。r1119-156 追記でいつも動く形にした)
   ★数字は React を通さず、要素の文字を直接書き換える(毎フレーム描き直さない)。止まった形の数字は React が初めから持っている
   ★新記録の全画面の重ね(2026-10-06)は、この数え上げが同じ役をするのでやめた(結果の中へまとめた)。時刻の表は RHYTHM_RESULT_COUNT */
/* ★2026-11-24 案A「判定が1行ずつ決まる」(台帳 r1119-156 追記2・社長の選択)。判定の行を上(JUST MARVELOUS)から1行ずつ数える(1行 260ms・数えるのは 200ms)。
   行が決まるたびに数字が弾んで光の粒が散り「カチッ」と鳴る(行ごとに少し高く)。スコアは行の進みに合わせて積み上がり、全部の行のあとに MAX COMBO が数えられ、
   スコアが決まる(じゃん！・決まる音)→ ランクのはんこ → 称号の札 → 下の物。7行で約2.4秒。タップでいつでも止まった形へ飛ぶのは前のまま */
const RHYTHM_RESULT_COUNT=Object.freeze({scoreAt:300,scoreMs:2120,janAt:2420,rowAt:300,rowStep:260,rowMs:250,comboAt:2120,comboMs:300,stampAt:2490,ribbonAt:2750,restAt:2750,endAt:3300});
// ★2026-11-24(台帳 r1119-156 追記): 演出量「最小」・軽量モード・端末の「動きを減らす(視差効果を減らす)」では止まった形にしていたが、
//   社長の iPhone で数え上げが見えなかった(動きを減らすが入っていると止まる)。社長「リザルトなんて重さ関係ないんだから設定とか関係なしに演出強くしていいよ」
//   → いつも数える。止めるのは演出の設定「結果の画面の演出」を「出さない」にしたときだけ(settings.fx.resultCount)
const rhythmResultCountAnimOn=settings=>!!settings&&rhythmFxOn(settings,'resultCount',true);
const rhythmCountEase=k=>1-Math.pow(1-k,3);
// 判定の行・MAX COMBO の数え上げの曲線(2026-11-24 r1119-166・社長「数値の上がりがカクカクしてる」)。スコアと同じ3乗では、0.2秒の出だしの1コマで行の数の2割以上が飛んでいた。
//   2乗のゆるい減速にして、数える長さを 0.25 秒(1行の間隔 0.26 秒の中)にした。出だしの1コマの増えは 23%→13%。スコアは3乗のまま(新記録の時刻 rhythmResultCrossMs が3乗で決まっている)
const rhythmCountEaseSoft=k=>1-(1-k)*(1-k);
// 数え上げが前の自己ベストを越える時刻(結果の画面に出てからのミリ秒)。越えないときは null
const rhythmResultCrossMs=(previous,score)=>{const prev=Number(previous)||0,to=Number(score)||0;if(!(prev>0)||!(to>prev))return null;
  return Math.round(RHYTHM_RESULT_COUNT.scoreAt+(1-Math.cbrt(1-prev/to))*RHYTHM_RESULT_COUNT.scoreMs);};
// 自己ベストとの差の文(止まった形と数えている途中で同じ言い方)
const rhythmBestDiffText=(value,prev,short=false)=>{const diff=value-prev;if(short&&diff!==0)return diff>0?`+${diff.toLocaleString()}`:`あと ${(-diff).toLocaleString()}`;return diff>0?`前の自己ベストから +${diff.toLocaleString()}`:diff===0?'自己ベストと同じスコア':`自己ベストまで あと ${(-diff).toLocaleString()}`;};
// off … 絵を出さない(ビートクエストの番の演奏。開いている間は変わらない)
const RhythmCelebrateFx=({tier,maxCombo,sparksOn,onSkip,finale='',off=false})=>{
  if(off)return null;
  const rootRef=useRef(null);
  const [lineRatio,setLineRatio]=useState(.88);
  React.useLayoutEffect(()=>{
    const host=rootRef.current&&rootRef.current.parentElement;
    if(!host||typeof getComputedStyle!=='function')return;
    const pct=parseFloat(getComputedStyle(host).getPropertyValue('--mh-judgment-line-bottom'));
    if(Number.isFinite(pct)&&pct>0&&pct<60)setLineRatio(1-pct/100);
  },[]);
  // 曲の終わり「月蝕」(30-rhythm-scene-light.jsx): 光はノーツの板のほうで描くので、ここは題の字だけ
  if(finale)return <div ref={rootRef} data-rhythm-celebrate data-rhythm-finale data-tier={finale} role="button" aria-label={`${RHYTHM_FINALE_TITLES[finale]} 結果へ進む`} onClick={onSkip}>
    <style>{RHYTHM_FINALE_CSS}</style>
    <div data-rhythm-celebrate-title><b data-rhythm-celebrate-slam>{RHYTHM_FINALE_TITLES[finale]}</b>{finale!=='fail'&&<small data-rhythm-celebrate-combo>MAX COMBO {maxCombo}</small>}</div>
  </div>;
  const t=RHYTHM_CELEBRATE_TITLES[tier]?tier:'fc';
  const lanes=Array.from({length:RHYTHM_LANE_COUNT},(_,i)=>{const at=rhythmProjectLane(i,lineRatio);return {left:at.center*100,width:Math.max(4,at.width*100*.86)};});
  const color=i=>t==='am'?RHYTHM_CELEBRATE_RAINBOW[i%6]:t==='ae'?RHYTHM_CELEBRATE_AE[i%2]:'#fde68a';
  const sparkCount=!sparksOn?0:t==='am'?30:t==='ae'?22:16;
  const rings=t==='am'?3:t==='ae'?1:0;
  return <div ref={rootRef} data-rhythm-celebrate data-tier={t} role="button" aria-label={`${RHYTHM_CELEBRATE_TITLES[t]} 結果へ進む`} onClick={onSkip}>
    <i data-rhythm-celebrate-dim aria-hidden="true"/>
    <i data-rhythm-celebrate-line aria-hidden="true"/>
    {lanes.map((lane,i)=><i key={i} data-rhythm-celebrate-pillar aria-hidden="true" style={{left:`${lane.left.toFixed(2)}%`,width:`${lane.width.toFixed(2)}%`,'--c':color(i),'--d':`${Math.round(150+Math.abs(i-(RHYTHM_LANE_COUNT-1)/2)*60)}ms`}}/>)}
    {t==='am'&&<i data-rhythm-celebrate-flash aria-hidden="true"/>}
    <div data-rhythm-celebrate-center aria-hidden="true">
      <i data-rhythm-celebrate-rays/>
      {Array.from({length:rings},(_,i)=><i key={`r${i}`} data-rhythm-celebrate-ring style={{'--c':['#ffffff','#f0abfc','#67e8f9'][t==='ae'?2:i],'--d':`${330+i*160}ms`}}/>)}
      {Array.from({length:sparkCount},(_,i)=>{const angle=i*137.5*Math.PI/180,radius=110+(i%5)*34;return <i key={`s${i}`} data-rhythm-celebrate-spark style={{'--x':`${Math.round(Math.cos(angle)*radius*1.2)}px`,'--y':`${Math.round(Math.sin(angle)*radius)}px`,'--d':`${450+(i%6)*50}ms`,'--s':`${5+(i%4)*2}px`,'--c':t==='am'?RHYTHM_CELEBRATE_RAINBOW[i%6]:t==='ae'?RHYTHM_CELEBRATE_AE[i%2]:(i%3?'#fde68a':'#ffffff')}}/>;})}
    </div>
    <div data-rhythm-celebrate-title>
      <b data-rhythm-celebrate-slam>{RHYTHM_CELEBRATE_TITLES[t]}</b>
      <small data-rhythm-celebrate-combo>MAX COMBO {maxCombo}</small>
    </div>
  </div>;
};
/* 称号(FULL COMBO!・ALL EXCELLENT!!・ALL MARVELOUS!!)の音をいつ鳴らすか。'celebrate'=お祝い画面に入ったとき / 'result'=お祝い画面が出ない設定で結果に入ったとき / null=鳴らさない(称号なし・失敗)。どの設定でも1回だけ */
const rhythmCelebrateSeWhen=(title,failed,showCelebrate)=>!title||failed?null:showCelebrate?'celebrate':'result';
// 演奏前・再開前の数え(READY・3・2・1)で音を鳴らすのは数字だけ(2026-11-20 音の点検 F6)
const rhythmCountdownCueOf=step=>/^[1-9]$/.test(String(step));
// 新記録の音(playNewRecord)を鳴らすか・いつ鳴らすか(2026-11-20 音の点検 F7)。「NEW RECORD」の札が出るときは、初めてのクリアでも
// 演出が出ない設定でも1回鳴らす。フルコンボの音を結果へ進むところで鳴らしたとき(rhythmCelebrateSeWhen が 'result')は、重ならないよう少し遅らせる
const RHYTHM_RECORD_SE_AFTER_FULLCOMBO_MS=800;
const rhythmRecordSeDelayOf=(isNewRecord,failed,practice,celebrateSeWhen)=>!isNewRecord||failed||practice?null:celebrateSeWhen==='result'?RHYTHM_RECORD_SE_AFTER_FULLCOMBO_MS:0;
/* 最後のノーツのあとの「FULL COMBO」の帯(2026-11-12・社長「モンビーでフルコンだったのになにも演出なかった」・キラメキ案 C2)。
   'full' … 帯・虹色の文字・光の筋・紙ふぶき / 'modest' … 帯と文字だけ・短く(軽量モード・演出量「最小」・マルチの「軽さ優先」) / 'off' … 出さない
   「フルコンボの大きな表示」を「なし」にしたときだけ出さない。おまかせでは、動きを減らす設定でも控えめな形で出す */
const rhythmFullComboBandMode=settings=>{const v=rhythmFxPick(settings,'fullComboBig');if(v==='OFF'||v==='NONE')return 'off';
  return 'full';};// ★2026-11-24(r1119-143 追記4): おまかせは軽量モード・演出量「最小」でも全部出す(控えめな形にしない)
const RHYTHM_QUEST_BAND_MS=1600; // ビートクエストの演奏で、フルコンボの帯を見せておく長さ(帯を出した時だけ)
const RHYTHM_FULLCOMBO_CONFETTI=Object.freeze(Array.from({length:22},(_,k)=>Object.freeze({x:((k*37)%100)+.5,h:(k*47)%360,d:((k*13)%9)/20,s:.8+((k*7)%5)/10,r:((k*29)%2)?1:-1})));
// ビートクエストの演奏には、モンヒロビートで選んだマスモンを出さない(2026-12-31 社長「びーくえはもんびーで設定してるますもんは関係ないから出さないで」)
const RHYTHM_NO_MONSTERS=Object.freeze([]);
const RhythmTapTest=({song,difficulty,settings:settingsIn,bestRecord,monsterEntries,onComplete,onExit,raidPlay=false,holdResultCount=false,onQuestOrb=null,quickRunAward=null,beatRankAward=null,onRankBarFull=null,onRankBarDone=null,onRankBarStart=null,debugPlay=false,tutorial=false,calibrating=false,onApplyCalibration=null,multi=false,multiRewardScale=1,lineAdjust=null,breederName='',rankTrialAtMs=0,regularSolo=false,onPlayHell=null,voiceAssistantId='',dungeon=null})=>{
  /* ビートダンジョン(39-rhythm-dungeon.jsx の rhythmDungeonPlayConfig)。null のときはふつうの演奏とまったく同じ */
  /* ダンジョンの呪いの階(左右反転・急に現れる・速いノーツ)は設定を上書きして遊ぶ(保存はしない)。呪いが無ければ元の設定のまま */
  const dungeonCursedSettings=useMemo(()=>dungeon&&Array.isArray(dungeon.curses)&&dungeon.curses.length&&typeof rhythmDungeonCurseSettings==='function'?rhythmDungeonCurseSettings(settingsIn,dungeon.curses,dungeon.coverHalf===true):settingsIn,[settingsIn,dungeon]);settingsIn=dungeonCursedSettings;
  const dungeonRef=useRef(dungeon);dungeonRef.current=dungeon;/* ビートクエストの番の演奏(ビートラッシュも)。お祝い・結果の画面を出さず、演奏の最後の絵のまま戦いへ戻る(2026-12-27) */const questTurnRef=useRef(false);questTurnRef.current=!!(dungeon&&dungeon.quest&&dungeon.quest.turn);/* その中の、約6秒の番の演奏だけ(1曲通すビートラッシュは入らない) */const questShortRef=useRef(false);questShortRef.current=questTurnRef.current&&!dungeon.quest.rush;/* 効き目の札の箱(39-rhythm-dungeon-effects.jsx・2026-12-17) */const dungeonPopRef=useRef(null);
  /* ビートクエスト(段1): 戦いの絵が読む、いまの曲の時刻 */const questMsGetter=useCallback(()=>{const r=runRef.current;return r&&r.audio&&typeof r.audio.songTimeMs==='function'?r.audio.songTimeMs():0;},[]);const dungeonStartLife=dungeon&&Number.isFinite(Number(dungeon.startLife))?Math.max(1,Math.min(RHYTHM_LIFE_MAX,Number(dungeon.startLife))):RHYTHM_LIFE_MAX;
  // 判定ラインの位置の合わせ(lineAdjust)は、練習と同じ扱い(ライフを減らさない・記録を送らない)。練習の説明の帯は出さない
  const rankTrial=debugPlay && Number.isFinite(rankTrialAtMs) && rankTrialAtMs > 0;
  const tutorialProp=tutorial;tutorial=tutorial||!!lineAdjust||rankTrial;
  // 合わせている間の地上の判定ラインの高さ(保存はまだ・親が持つ)。null なら設定のまま
  const lineAdjustRef=useRef(lineAdjust);lineAdjustRef.current=lineAdjust;
  // オプションの「▶ 見てみる」の見本は、曲が流れはじめたら自動で叩く(30-rhythm-preview-hands.jsx。ふつうの指と同じ合図を送るだけ)
  // 曲鑑賞(lineAdjust.listen・r1119-112)も同じ自動の手で叩く
  const listenMode=!!(lineAdjust&&lineAdjust.listen);
  // 結果の声。練習・タイミング合わせ・判定ラインの調整・曲の鑑賞・オプションの見本・試作曲・ビートクエストのターン制では鳴らさない
  const resultVoiceRef=useRef(null);
  {const on=!tutorial&&!calibrating&&!debugPlay&&!(dungeon&&dungeon.quest&&dungeon.quest.turn);
    resultVoiceRef.current={prepare:tier=>{if(on&&tier)try{RHYTHM_RESULT_VOICE.prepare(tier,voiceAssistantId,rhythmResultVoiceCalled(multi));}catch{}},play:tier=>{if(on&&tier)void RHYTHM_RESULT_VOICE.play(tier,voiceAssistantId,rhythmResultVoiceCalled(multi)).catch(()=>{});}};}
  // MV鑑賞(r1126-106 追記4)。MV のある曲だけ。背景を MV にするので、ジャケットのライブ背景は出さない(stageLevel を SIMPLE に)
  const listenMv=listenMode&&lineAdjust.mv&&typeof rhythmSongMv==='function'?rhythmSongMv(song):null;/* ビートクエストのターン制で、戦いの画面を後ろに敷くか(r1213-001 追記8) */const questBack=!!(dungeon&&dungeon.quest&&dungeon.quest.turn&&typeof BeatQuestPlayBack==='function');
  const previewHands=!!(lineAdjust&&(lineAdjust.preview||lineAdjust.listen));
  // 歌詞(r1211-033)。歌詞のある曲だけ。オプションの「歌詞」(鑑賞は鑑賞のオプション)が入のときに出す
  const lyricLines=useMemo(()=>rhythmSongLyricsOf(song),[song]);
  const lineHeightOverride=lineAdjust&&Number.isFinite(Number(lineAdjust.ground))?Number(lineAdjust.ground):null;
  // 重いときは演出を自動で控えめにする(設定 autoEffectDown・rhythmCapEffects)。この部品の中の settings は、下げた段を当てたもの
  const [effectCap,setEffectCap]=useState(()=>rhythmAutoEffectMemory.level);
  // 鑑賞の「判定・コンボ」入/切(r1119-151 追記)。鑑賞のあいだだけ、判定の文字とコンボ数の設定をこの値で上書きする(オプションの保存値は変えない)
  // 判定とコンボは別々に入/切する(2026-11-24 r1119-162)。覚え先は新しいキー(前のまとめたキーは読むだけ)
  // 鑑賞専用のオプション(r1211-032)があるときは、その値(判定の文字・コンボ数)から始め、入/切を押したらそちらへ書く(前のキーにも今までどおり書く)
  const listenView=listenMode&&lineAdjust.viewOptions?lineAdjust.viewOptions:null;
  React.useLayoutEffect(()=>{
    if(listenView)return RHYTHM_NOTE_SE_RUNTIME.bindListenSettings(listenView);
  },[listenView]);
  const listenViewPatchRef=useRef(null);listenViewPatchRef.current=listenMode&&typeof lineAdjust.onViewPatch==='function'?lineAdjust.onViewPatch:null;
  const [listenJudge,setListenJudge]=useState(()=>listenView?listenView.judgmentTextDisplay!==false:rhythmListenFlagRead(RHYTHM_LISTEN_JUDGE_KEY,settingsIn));
  const [listenCombo,setListenCombo]=useState(()=>listenView?listenView.comboDisplay!==false:rhythmListenFlagRead(RHYTHM_LISTEN_COMBO_KEY,settingsIn));
  const toggleListenJudge=useCallback(()=>setListenJudge(v=>{const next=!v;rhythmListenFlagWrite(RHYTHM_LISTEN_JUDGE_KEY,next);const put=listenViewPatchRef.current;if(put)setTimeout(()=>put({judgmentTextDisplay:next}),0);return next;}),[]);
  const toggleListenCombo=useCallback(()=>setListenCombo(v=>{const next=!v;rhythmListenFlagWrite(RHYTHM_LISTEN_COMBO_KEY,next);const put=listenViewPatchRef.current;if(put)setTimeout(()=>put({comboDisplay:next}),0);return next;}),[]);
  // 歌詞の入/切(r1226-838)。鑑賞のオプションの値をそのまま裏返して書く(この画面では覚えない)
  const listenLyrics=!!(listenView&&listenView.lyricsDisplay!==false);
  const toggleListenLyrics=useCallback(()=>{const put=listenViewPatchRef.current;if(put)put({lyricsDisplay:!listenLyrics});},[listenLyrics]);
  // 操作を隠す(r1119-162)。隠しているあいだは、上の表示もふつうに遊ぶ時と同じ形にする(listenLook=false)。覚えない(鑑賞を開くたびに出た状態から)
  const [listenBarHidden,setListenBarHidden]=useState(false);
  const listenLook=listenMode&&!listenBarHidden;
  // SINGULARITY(2026-12-22): 描画方式・背景の設定に関わらず、月蝕の道と専用の視点(data/rhythm-singularity.js)で遊ぶ。保存してある設定は書き換えない。
  // 視点の動きを読めるまでは、譜面と同じくここで待つ(読めない時は画面エラーの入口から「戻る」)。MV を流す鑑賞では動かさない
  const singular=difficulty?.id==='SINGULARITY'&&!listenMv&&!questBack&&!calibrating;
  const singularView=singular?(typeof mhSingularityView==='function'?mhSingularityView():mhSingularity.made):null;
  const settingsBase=useMemo(()=>{const looked=singular&&settingsIn?{...settingsIn,laneStyle:'ECLIPSE',stageTheme:'MOONLIGHT'}:settingsIn;
    const lined=lineHeightOverride===null||!looked?looked:{...looked,judgmentLineHeight:lineHeightOverride};
    // 判定が切のときは判定の下の FAST・SLOW の文字も一緒に隠す(入のときはオプションのまま)
    // 鑑賞専用のオプションがあるときは FAST・SLOW もそちらの値(判定が切なら一緒に隠す)
    return listenMode&&lined?{...lined,judgmentTextDisplay:listenJudge,comboDisplay:listenCombo,...(listenJudge?{}:{fastSlowDisplay:false})}:lined;},[settingsIn,lineHeightOverride,listenMode,listenJudge,listenCombo,singular]);
  const settings=useMemo(()=>settingsBase&&settingsBase.autoEffectDown!==false?rhythmCapEffects(settingsBase,effectCap):settingsBase,[settingsBase,effectCap]);
  // ノーツの色の組(B5・2026-11-07)。演奏画面を開いた最初の1回だけ当てる(描き先を取り付けるより前。演奏中は作り直さない)
  useState(()=>{try{if(typeof rhythmApplyNotePalette==='function')rhythmApplyNotePalette(settingsIn?.notePalette);}catch(e){}
    // ノーツの形(2026-11-07)も同じ時に当てる
    try{if(typeof rhythmApplyNoteShape==='function')rhythmApplyNoteShape(settingsIn?.noteShape);}catch(e){}
    // 空中ノーツの上がり方のタイプ(2026-11-23 r1119-138・r1119-146)も同じ時に当てる。見た目だけで、演奏の途中では切り替わらない
    try{if(typeof RHYTHM_SKY_RISE_MODE==='object')RHYTHM_SKY_RISE_MODE.set(settingsIn?.skyRiseType);}catch(e){}
    // 空中スライドの色の分け方(r1119-149 追記3)も同じ時に当てる
    try{if(typeof RHYTHM_SKY_SLIDE_COLOR_MODE==='object')RHYTHM_SKY_SLIDE_COLOR_MODE.set(settingsIn?.skySlideColor);}catch(e){}return 0;});
  // 演奏の途中で段が下がっても、作り直されない処理(毎フレームの処理・判定の処理)が最新の設定を読めるように
  const settingsLiveRef=useRef(settings);settingsLiveRef.current=settings;
  // タップ音を作り置きしておく(1回だけ。作り終わる前に叩いた音はクラシックで鳴る)
  // 叩いたときの演出の流し直し用の CSS(rhythmRestartStylesInstall)も、曲の前の幕のうちに用意しておく。
  // 2026-10-11 社長「最初なんだけど、押してる感じラグを感じる」: 最初に叩いたときに用意していたため、1回目の押しだけ
  // CPU 3倍で処理 73〜99ms・次の絵まで 147〜207ms かかっていた(曲の途中は 3ms・44ms)。見た目・判定・時刻は変えない
  useEffect(()=>{
    RHYTHM_NOTE_SE_RUNTIME.prepare?.();
    if(typeof setTimeout!=='function')return undefined;
    // 演奏の部品は曲が始まるまでに小さな style を足すことがあるので、幕・READY・カウントダウンの間(最初の8秒)は0.4秒ごとに見る。
    // 変わっていなければすぐ戻る(シートの数を数えるだけ)。最初の押しで決まりを差し込むと、ページ全体のスタイル計算がやり直しになる
    const install=()=>{try{rhythmRestartStylesInstall();}catch{}};
    const first=setTimeout(install,250),again=setInterval(install,400),stop=setTimeout(()=>clearInterval(again),8000);
    return ()=>{clearTimeout(first);clearInterval(again);clearTimeout(stop);};
  },[]);
  const stepEffectCapRef=useRef(null);
  // 下げたときは画面の上のほうへ一瞬だけ知らせる(黙って下がると「設定したのに演出が出ない」と思われるため)
  // 前の曲で下げた段のまま始めるときも、始めに1回知らせる(黙って控えめなまま始まらないように)
  const [effectCapNotice,setEffectCapNotice]=useState(()=>settingsIn&&settingsIn.autoEffectDown!==false&&rhythmAutoEffectMemory.level>0?1:0);
  // ★「にじむ光」は WebGL で描いているときしか効かない。そうでないときにその段を下げても何も変わらず、
  //   「控えめにしました」と知らせるだけで本当に軽くなるのが6秒ほど遅れていた(2026-09-27 の点検で見つけた)
  stepEffectCapRef.current=()=>{const base=RHYTHM_CANVAS_RENDERER.backend==='webgl'?settingsIn:{...settingsIn,noteBloom:false};const next=rhythmNextEffectCap(base,effectCap);if(next===null)return false;rhythmAutoEffectMemory.level=next;setEffectCap(next);setEffectCapNotice(value=>value+1);return true;};
  useEffect(()=>{if(!effectCapNotice)return undefined;const timer=setTimeout(()=>setEffectCapNotice(0),2500);return()=>clearTimeout(timer);},[effectCapNotice]);
  // モンスターノーツの演出の段。いちばん軽い段(NONE)では、ノーツへ重ねるマスモンの絵を
  // 作らない(2026-09-13・ユーザー指摘「あれは踏んだときまだカクつきがある / 設定は最小」)。
  // ★この絵だけは canvas ではなくDOMの要素で、毎フレーム transform と scale を書き換えている。
  //   ふつうのノーツには無い処理なので、ここを止めるといちばん効く。
  const monsterNoteEffect=RHYTHM_MONSTER_EFFECT_LEVELS.includes(settings.monsterNoteEffect)?settings.monsterNoteEffect:DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect;
  const monsterFaceHidden=rhythmMonsterEffectAtMost(monsterNoteEffect,'NONE');
  /* アシストモード・ミラー譜面(バンドリ！アワーノーツから取り入れた遊び方。2026-09-24)。
     練習・タイミング合わせでは使わない(アシストはデバッグから始めたプレイでも使わない)。
     譜面は演奏の前に1度だけ作り変える。元の譜面(song.difficulties)は書き換えない */
  const assistOn=!!settings.assistMode&&!tutorial&&!calibrating&&!debugPlay&&!multi,mirrorOn=!!settings.mirrorChart&&!tutorial&&!calibrating;
  const rawChart=song.difficulties[difficulty.id];
  /* ビートダンジョンの呪い「レーン入れ替え」「片手だけ」(段5)は、ミラー・アシストの後に作り変える(元の譜面は書き換えない・39-rhythm-dungeon.jsx) */
  const dungeonChartCurses=dungeon&&Array.isArray(dungeon.curses)?dungeon.curses.filter(c=>c==='swap'||c==='onehand').join(','):'';
  const transformedChart=useMemo(()=>{const base=assistOn||mirrorOn?rhythmTransformChart(song.difficulties[difficulty.id],{mirror:mirrorOn,assist:assistOn}):null;if(!dungeonChartCurses||typeof rhythmDungeonTransformChart!=='function')return base;return rhythmDungeonTransformChart(base||song.difficulties[difficulty.id],dungeonChartCurses.split(','));},[song.songId,difficulty.id,assistOn,mirrorOn,dungeonChartCurses]);
  /* ビートダンジョンの「速さが揺れる」「揺らぎのテンポ」「重い足音」は、譜面の速さの表に掛け合わせる(2026-12-22 総点検74番) */
  const dungeonScroll=dungeon&&Array.isArray(dungeon.scroll)?dungeon.scroll:null;
  /* 掛けたせいで早く判定線に触れて見えるノーツだけ、戻らない流れへ移す(時刻・判定は同じ)。ノーツの速さは演奏の始めの値で1度だけ */
  const calmTravelRef=useRef(0);if(!calmTravelRef.current)calmTravelRef.current=rhythmTravelMsForSpeed(settings.noteSpeed);
  const calmChart=useMemo(()=>dungeonScroll&&typeof rhythmDungeonCalmNotes==='function'?rhythmDungeonCalmNotes(transformedChart||rawChart,dungeonScroll,calmTravelRef.current):null,[transformedChart,rawChart,dungeonScroll]);
  const chart=calmChart||transformedChart||rawChart,laneRefs=useRef([]),runRef=useRef(null),frameRef=useRef(null),heldNotesRef=useRef([]),playAreaRef=useRef(null),judgmentLineRef=useRef(null),judgmentBandRef=useRef(null),judgmentTimerRef=useRef(null),judgmentRevisionRef=useRef(0),startLockRef=useRef(false),generationRef=useRef(0),mountedRef=useRef(false),glowNodesRef=useRef(null),liveTouchSubLanesRef=useRef([]),liveTouchSkySubLanesRef=useRef([]);
  // 判定の文字の大きさを一度で変えるか(デバッグの切り替え・既定は一度で)。演奏の始めに1回だけ読む
  const [judgmentSnap]=useState(()=>rhythmJudgmentSnapActive());
  // 地上の判定の文字の置き場所の案(デバッグ・既定は今のまま)。演奏の始めに1回だけ読む。空中のある譜面では使わない
  const [judgeTextPos]=useState(()=>RHYTHM_JUDGE_TEXT_POS.id);

  const tutorialBannerRef=useRef(null),tutorialStepRef=useRef(null);
  // 練習の説明の箱は top:14% に置いているが、狭い縦(320×640)では左上の時間の行に、横向きでは右上の一時停止に重なった
  // (2026-10-26 社長室の指摘)。箱の上端を「14%」と「HUD の下端+6px」の低いほうにする。触るのは箱の置き場所だけ
  useEffect(()=>{
    if(!tutorialProp)return undefined;
    // 箱は演奏の枠の中、HUD はその外(演奏画面の main)にあるので、どちらも画面の上での位置(回転していれば回転を戻した位置)で比べる
    const place=()=>{const banner=tutorialBannerRef.current,area=banner&&banner.offsetParent;if(!area)return;
      const hud=document.querySelector('[data-rhythm-hud]');if(!hud)return;
      const rectOf=el=>typeof RHYTHM_VIEW_ROTATION!=='undefined'&&RHYTHM_VIEW_ROTATION.rectOf?RHYTHM_VIEW_ROTATION.rectOf(el):el.getBoundingClientRect();
      const ar=rectOf(area);let bottom=rectOf(hud).bottom;
      // HUD の中の部品が HUD の箱より下へはみ出していても拾う(一時停止の丸など)
      for(const el of hud.children){const r=rectOf(el);if(r.height>0)bottom=Math.max(bottom,r.bottom);}
      const below=Math.ceil(bottom-ar.top+6);if(!Number.isFinite(below))return;
      const top=`max(14%, ${below}px)`;if(banner.style.top!==top)banner.style.top=top;};
    place();
    const timers=[setTimeout(place,250),setTimeout(place,1200)];
    window.addEventListener('resize',place);
    const ro=typeof ResizeObserver==='function'?new ResizeObserver(place):null;
    const hud=document.querySelector('[data-rhythm-hud]');
    if(ro&&hud)ro.observe(hud);
    return()=>{timers.forEach(clearTimeout);window.removeEventListener('resize',place);if(ro)ro.disconnect();};
  },[tutorialProp]);
  // タイミング合わせの案内(いま何回ぶん数えたか・途中経過のずれ)を書き換えるための控え。
  // 数えた回数が変わったときだけDOMへ書く(毎フレームReactを動かさない)
  const calibrationBannerRef=useRef(null),calibrationTapsRef=useRef(-1);
  const hasHold=chart.notes.some(note=>note.type==='HOLD');
  // デバッグ画面で譜面の中身をひと目で見るための表記。プレイヤーの画面には出さない。
  // 以前は data/rhythm-mode.js が DOM を直接 'MIX TEST' へ書き換えていて、
  // 体験版から入ったプレイヤーの画面にも出ていた(2026-09-05・実機の指摘)
  const debugChartLabel=chart.notes.some(note=>note.type==='FLICK'||note.type==='SLIDE')?'MIX TEST':hasHold?'HOLD TEST':'TAP TEST';
  // モンスターノーツで使うマスモン。枠の順(1〜4)がそのまま登場順(§3.3)。
  // useCallbackの依存を毎回変えないようrefで持つ
  const monsters=Array.isArray(monsterEntries)?monsterEntries:[];
  const monstersRef=useRef(monsters);monstersRef.current=monsters;
  // 親(App本体)は rhythmMonsterNoteEntries を描画のたびに map で作り直すため、配列の同一性では
  // 判定できない。ノーツの見た目に効く項目だけを文字列にして、中身が同じあいだはメモを保つ。
  const monsterSignature=monsters.map(m=>m?`${m.baseId}|${m.imageUrl}|${JSON.stringify(m.colors||null)}`:'-').join(',');
  // ノーツのDOMは譜面が変わらないかぎり同じものでよい。ここをuseMemoで固定しないと、
  // ノーツを1つ判定して setView するたびに全ノーツ(最大300要素)をReactが作り直し、
  // ref も付け直すため、タップのたびに一瞬止まって見える(2026-09-04の実機報告)。
  // ノーツを canvas 1枚へ描くか(発熱対策・2026-09-07)。公開フラグとデバッグ画面の上書きで決まり、演奏の途中では変えない
  const canvasNotes=useState(()=>rhythmCanvasNotesActive(RELEASE_FLAGS.rhythmCanvasNotes))[0];
  // 「動く物を1枚の板へ描く」(30-rhythm-stage-canvas.jsx・2026-12-06 から全員・全曲で既定は入・デバッグで切にできる)。画面を開いたときに一度だけ決める。
  // 入のあいだ、地上の押した光は部品(DOM)に書かず、ノーツと同じ板へ描く。stageIdleRef … 曲の前(tick が動いていない間)に1コマ描く関数
  const stageCanvas=useState(()=>canvasNotes&&!debugPlay&&!tutorial&&!calibrating&&rhythmStageCanvasWanted())[0];
  const stageIdleRef=useRef(null);
  useEffect(()=>{RHYTHM_STAGE_CANVAS.start(stageCanvas,()=>{if(stageIdleRef.current)stageIdleRef.current();},RHYTHM_LANE_PRESS_GRADIENT);return()=>RHYTHM_STAGE_CANVAS.stop();},[]);
  // 演奏前の準備(rhythmPrepareActive・デバッグの切り替え)。画面を開いたときに一度だけ決める。
  // prepareRef … この回の準備 {generation,promise,done,ms(準備にかかった時間),waitMs(READY の前に待った時間)}
  const prepareOn=useState(()=>rhythmPrepareActive())[0];
  const prepareRef=useRef(null);
  // 診断に足す1コマの重さと、そのときの描き方(2026-10-11)。壊れても診断の行は送れるよう、失敗したら null
  const rhythmFrameDiagOf=()=>{try{const area=typeof document!=='undefined'?document.querySelector('[data-rhythm-play-area]'):null,rect=area?area.getBoundingClientRect():null;
    return RHYTHM_FRAME_DIAG.snapshot({draw:!canvasNotes?'dom':RHYTHM_CANVAS_RENDERER.gpuBand?'gpu':String(RHYTHM_CANVAS_RENDERER.backend||'canvas'),gpu:rhythmWebglRendererName(),
      dpr:typeof window!=='undefined'?Math.round((window.devicePixelRatio||1)*100)/100:1,w:rect?Math.round(rect.width):0,h:rect?Math.round(rect.height):0,
      cores:typeof navigator!=='undefined'&&Number.isFinite(navigator.hardwareConcurrency)?navigator.hardwareConcurrency:0,
      effect:String(settings?.stageEffect||''),fps:String(settings?.frameRateMode||''),light:!!settings?.lightweightMode,
      // 熱の手当て(①-3)で板の画素を下げたか。1 … この曲の途中で下げた / 2 … 前の曲から下げたまま
      heat:heatCappedRef.current?(rhythmHeatCappedAtStartRef.current?2:1):0,
      // 空中を叩いたときの手ごたえ A(デバッグの切り替え・既定は off)。実機で入/切の重さを比べるため(2026-10-12 社長「実機で測ってから決める」)
      skyHit:typeof RHYTHM_HELL_SKY_HIT==='object'?String(RHYTHM_HELL_SKY_HIT.id||''):'',
      // 月蝕で遊んだか(1/0・2026-12-22)
      ecl:eclipse?1:0,
      // 月蝕の板の先焼き(数えた/曲の前に焼いた/先に焼いた/出た瞬間に焼いた・2026-12-22)
      plates:RHYTHM_CANVAS_RENDERER.plateStats.join('/'),
      // ノーツのふちのならし方(0 … 自前 / 1 … ブラウザの機能・2026-12-22)
      aa:RHYTHM_CANVAS_RENDERER.edgeMsaa?1:0,
      // ずれを ms の数字で出す設定か / 判定の字とコンボを板で描いたか(2026-12-23・字を焼く量が変わるので、止まりを設定で分けて見るため)
      ms:settings?.timingDisplay&&settings.timingDisplay!=='STANDARD'?1:0,hud:RHYTHM_STAGE_HUD.drawn>0?1:0,
      // 試作「動く物を1枚の板へ描く」の入/切(実機の記録で、同じ曲の入と切を比べるため・2026-12-05)
      ...(stageCanvas?{stage:'on'}:null),
      // 演奏前の準備(prep: したか・prepMs: かかった時間・prepWaitMs: 幕が閉じたあと READY の前に待った時間)
      prep:prepareOn?1:0,prepMs:prepareRef.current?prepareRef.current.ms:null,prepWaitMs:prepareRef.current?prepareRef.current.waitMs:null,
      // どちらの描き方で遊んだか(2026-10-11・GPU を既定にした前後を本番の記録で比べる): 描画方式の設定・GPU の帯の切り替え(default/gpu/off)・
      // WebGL を使うつもりだったか・自動で 2D に戻ったか(作れなかった/途中で取り上げられた)・GPU の帯の部品が作れずに CPU で刻んだか
      drawMode:String(settings?.noteDrawMode||''),gpuPref:rhythmGpuBandPreference()||'default',webglWanted:webglWanted?1:0,
      fallback:webglWanted&&(webglLost||RHYTHM_CANVAS_RENDERER.backend!=='webgl')?1:0,bandFallback:webglWanted&&RHYTHM_CANVAS_RENDERER.backend==='webgl'&&rhythmGpuBandActive()&&!RHYTHM_CANVAS_RENDERER.gpuBand?1:0});}catch(e){return null;}};
  // 空中の段(試作・2026-10-10): 空中のノーツがある譜面だけ、空中の判定ラインを出し、指の高さで地上と空中を分ける
  const skyChart=useMemo(()=>rhythmChartHasSky(chart?.notes),[chart]);
  // 空中の面は道の幅と判定ラインの高さから作るので、作る前に道の幅を入れる(2026-10-13・横向きの「道の幅」が空中の面へ1回遅れて効いていた)。
  // 判定ラインの高さは描くたびに測る(下の measure)。測った高さが変わったら、空中の面を描き直す(skyLineTick)
  RHYTHM_ROAD_WIDTH.set(orientationIsLandscape()?(RHYTHM_ROAD_WIDTHS[settings.roadWidth]||1):1);
  // 道とノーツは描画方式で、背景の絵は別の選択で決める。MVやクエスト専用の画面はそのまま。
  const eclipse=!listenMv&&!questBack&&rhythmEclipseOn(settings);
  const moonBackdrop=!listenMv&&!questBack&&rhythmMoonBackdrop(settings);
  // 自動調整の前の描画方式を使う。判定位置を合わせる画面は静止し、鑑賞・見本は演奏とそろえる。
  const eclipseStage=eclipse&&canvasNotes&&!calibrating&&(!lineAdjust||previewHands);
  // SINGULARITY の動きは、曲の時刻だけで決まる(譜面は見ない)。ミラーの時は動きも左右反転する
  const singularCam=useMemo(()=>singularView&&eclipseStage?singularView.camera(song?.songId,{mirror:mirrorOn}):null,[singularView,eclipseStage,song?.songId,mirrorOn]);
  // 道の傾きと視点演出は、空中ノーツのある譜面だけで動かす(2026-12-22 社長「3Dじゃないから意味ないんじゃない？ 凄いやりづらかった」)。
  // 難易度の名前ではなく譜面の中身で決める。無い譜面は設定が入でも道はまっすぐで、入力の座標変換もつながない。保存した設定は書き換えない。
  // 見やすい視点(道を動かさずに、空中と地上を見分けられるようにする)も含めて rhythmPlayView が決める。設定はここでは直に見ない。
  // SINGULARITY(singularCam)だけは専用の視点で動く。空中と地上の見分けの手がかり(clearView)は、そのまま付く
  const playView=useMemo(()=>rhythmPlayView({settings:settingsBase,hasSky:skyChart}),[settingsBase?.laneStyle,settingsBase?.eclipseView,skyChart]);
  const clearView=eclipse&&playView.clear;
  const eclipseMove=eclipseStage&&(!!singularCam||playView.tilt);
  const eclipseView=eclipseStage&&(!!singularCam||playView.view);
  // 演奏中の表示「刃」(30-rhythm-hud-look.jsx)。鑑賞・練習・タイミング合わせと、画面の上に戦いが出るビートクエストは今の形のまま
  const hudLook=useState(()=>listenMode||tutorial||calibrating||(dungeon&&dungeon.quest)?null:rhythmHudLookNow())[0];
  // 「能力中に光らせる」か「能力のカットイン」を切っている人には、名前の札が出ない。根性を持っている印を、残り秒と同じ札に出す
  // 自己ベストとの比べ方(SINGULARITY のコンボボーナスを、両側でそろえる)
  const hudCompare=useMemo(()=>hudLook?rhythmHudLookBest(difficulty.id,bestRecord,runRef):null,[hudLook,difficulty.id,bestRecord]);
  const hudKonjoPlate=!!hudLook&&(!settings.sideMonsterAbilityHighlight||settings.monsterCutIn===false);
  const eclipseCam=useMemo(()=>singularCam||(eclipseMove||eclipseView?
    rhythmEclipseCamera(chart?.notes,{tilt:eclipseMove,view:eclipseView}):null),[eclipseMove,eclipseView,chart,singularCam]);
  const eclipseCamRef=useRef(null);eclipseCamRef.current=eclipseCam;
  const rigs=useRhythmRigs(!!singularCam,playAreaRef),inRig=(n,node)=>rhythmInRig(rigs,n,node);
  React.useLayoutEffect(()=>{
    if(!eclipseCam)return;
    // 視点だけなら判定線は水平のまま。入力の座標変換は傾く時だけつなぐ。
    return eclipseMove?RHYTHM_VIEW_ROTATION.bindLaneCamera(eclipseCam):eclipseCam.clear;
  },[eclipseCam,eclipseMove]);
  // 案3の2段目(試作・2026-10-16): カメラを寝かせる。道の幅と同じく、描き始めより前に入れる(判定・入力・見た目がそろって変わる)
  const cameraDeep=useState(()=>rhythmCameraDeepActive())[0];
  RHYTHM_PROJECTION_CAMERA.set(cameraDeep);
  const [skyLineTick,setSkyLineTick]=useState(0);
  if(skyChart)RHYTHM_SKY_LIFT.set(orientationIsLandscape());
  // 得点やコンボだけ変わるときは、奥行きごとの座標や縁を作り直さない。
  const skyPlane=useMemo(()=>skyChart?rhythmSkyPlane(eclipse,clearView):null,[
    skyChart,eclipse,clearView,skyLineTick,RHYTHM_JUDGMENT_LINE_Y.ratio,RHYTHM_SKY_LIFT.ratio,
    RHYTHM_ROAD_WIDTH.factor,RHYTHM_PROJECTION_CAMERA.top,RHYTHM_SKY_RISE_MODE.id,
  ]);
  // 月蝕のガラス面は視点・傾きの行列だけが動く。スコアやコンボの更新でSVGを組み直さない。
  const eclipseSky=useMemo(()=>skyPlane&&eclipse?<RhythmSkyStage plane={skyPlane}/>:null,
    [eclipse,skyPlane,RHYTHM_SKY_LANE_LOOK.id]);
  // 地上のノーツの上に重ね直す空中の面と線の形(r1119-165)。ノーツを canvas で描くときだけ。描く輪からは ref で読む(輪が覚えている skyPlane は判定ラインを測る前のものなので)
  const skyCoverRef=useRef(null),skyDeferRef=useRef([]);
  if(canvasNotes&&skyPlane){if(!skyCoverRef.current||skyCoverRef.current.key!==`${eclipse?'eclipse:':''}${eclipse&&clearView?'clear:':''}${RHYTHM_SKY_LANE_LOOK.id}|${skyPlane.poly}`)skyCoverRef.current=rhythmSkyCoverShape(skyPlane);}else skyCoverRef.current=null;
  // 交差の持ち替え(2026-10-11 社長「交差のときは指を置き換えている」)。タッチ側の見回りが2本の SLIDE の指と帯を結び直すとき、
  // 本体の「指→ノーツ」の表(run.activePointers・note.activePointerId)も同じ瞬間に入れ替える。表が想定と違えば断る(タッチ側も結び直さない)
  useEffect(()=>{
    RHYTHM_GESTURE_RUNTIME.setSlideSwapListener?.((keyA,keyB,noteA,noteB)=>{RHYTHM_INPUT_REC.event('swap',{note:noteA?.index,other:noteB?.index,key:keyA,otherKey:keyB});
      const run=runRef.current;
      if(!run||run.finished||run.paused)return false;
      const indexA=run.activePointers.get(keyA),indexB=run.activePointers.get(keyB);
      if(indexA===undefined||indexB===undefined||run.notes[indexA]!==noteA||run.notes[indexB]!==noteB)return false;
      run.activePointers.set(keyA,indexB);run.activePointers.set(keyB,indexA);
      noteA.activePointerId=keyB;noteB.activePointerId=keyA;
      return true;
    });
    return()=>RHYTHM_GESTURE_RUNTIME.setSlideSwapListener?.(null);
  },[]);
  useEffect(()=>{RHYTHM_SKY_INPUT.active=skyChart;RHYTHM_SKY_REACH_ADAPT.reset();return()=>{RHYTHM_SKY_INPUT.active=false;RHYTHM_SKY_REACH_ADAPT.reset();};},[skyChart]);
  // 速さの表(試作・2026-10-10): 譜面に scrollChanges があるときだけ、ノーツの見た目の位置を表で変える(判定の時刻は変えない)。
  // アシスト・ミラーで作り変えた譜面にも効くよう、元の譜面から読む
  const {changes:scrollChanges,groups:scrollGroups}=useMemo(()=>dungeonScroll&&typeof rhythmDungeonChartScroll==='function'?rhythmDungeonChartScroll(rawChart,dungeonScroll,rhythmTravelMsForSpeed(settings.noteSpeed)):{changes:rawChart?.scrollChanges||null,groups:rawChart?.scrollGroups||null},[rawChart,dungeonScroll,settings.noteSpeed]);
  // 駆け込み('RUSH')は道の長さ(ノーツ速度で決まる)で速さを決めるので、ノーツ速度も渡す
  // 組(scrollGroups)のある譜面は、ノーツごとに従う表を持つ(note.scrollGroup)
  useEffect(()=>{rhythmScrollSet(scrollChanges,rhythmTravelMsForSpeed(settings.noteSpeed),scrollGroups);return()=>rhythmScrollSet(null);},[scrollChanges,scrollGroups,settings.noteSpeed]);
  // ノーツを描く canvas の画素密度の上限。演出量「最小」は2倍まで(以前から)、そのうえで画質の設定で下げる(2026-09-26)。
  // begin() と warmSprites() に**同じ値**を渡すこと(食い違うと焼いた光を捨てて作り直す)
  // 画質「自動」では、演奏中に詰まりが続くと一段ずつ下げる(tick が数える)。曲の途中で切り替えるのはノーツとマスモンの顔だけ。
  // 判定文字の光とライブ背景の光は、焼き直すあいだ一瞬消えるので、曲の始めの段のままにする
  const [autoQuality,setAutoQuality]=useState(()=>rhythmAutoQualityMemory.level);
  const autoQualityAtStart=useState(()=>rhythmAutoQualityMemory.level)[0];
  const autoQualityLevelRef=useRef(autoQuality);autoQualityLevelRef.current=autoQuality;
  const renderQualityNow=rhythmEffectiveRenderQuality(settings.renderQuality,autoQuality);
  const renderQualityStill=rhythmEffectiveRenderQuality(settings.renderQuality,autoQualityAtStart);
  const stepAutoQualityRef=useRef(null);
  stepAutoQualityRef.current=()=>setAutoQuality(level=>{const index=RHYTHM_RENDER_QUALITY_STEPS.indexOf(level);const next=RHYTHM_RENDER_QUALITY_STEPS[Math.min(RHYTHM_RENDER_QUALITY_STEPS.length-1,Math.max(0,index)+1)];rhythmAutoQualityMemory.level=next;return next;});
  // 熱の手当て(①-3)で下げた段。曲の途中で切り替えるのはノーツの板だけ(画質「自動」と同じ道を通る)
  const [heatCapped,setHeatCapped]=useState(()=>rhythmHeatCappedNow());
  const heatCappedRef=useRef(heatCapped);heatCappedRef.current=heatCapped;
  const rhythmHeatCappedAtStartRef=useRef(heatCapped);
  const noteCanvasMaxDpr=Math.min(settings.effectAmount==='MINIMAL'?2:RHYTHM_NOTE_CANVAS_MAX_DPR,rhythmRenderQualityCap(renderQualityNow,RHYTHM_NOTE_CANVAS_MAX_DPR),heatCapped?RHYTHM_HEAT_DPR_CAP:RHYTHM_NOTE_CANVAS_MAX_DPR);
  // 毎フレームの処理は作り直さないので、いまの値はここから読む(「自動」で曲の途中に変わるため)
  const noteCanvasMaxDprRef=useRef(noteCanvasMaxDpr);noteCanvasMaxDprRef.current=noteCanvasMaxDpr;
  const noteCanvasRef=useRef(null);
  // 検証用: デバッグ画面の「ノーツの描き方」で WebGL を選んだときだけ、同じ描き方を WebGL の描き込み先で描く(2026-09-26)
  // 描き方「軽い」(またはデバッグ画面の WebGL)。途中で端末に WebGL を取り上げられたら(webglcontextlost)、
  // canvas を作り直して「ふつう」の描き方へ戻す(一度 WebGL を使った canvas からは 2D を取り出せないため)
  const webglWanted=useState(()=>canvasNotes&&rhythmWebglNotesActive(settings.noteDrawMode))[0];
  const [webglLost,setWebglLost]=useState(false);
  const webglNotes=webglWanted&&!webglLost;
  // 演奏の光(30-rhythm-light-pen.jsx の公開の印)。演奏に入る時に1回だけ読む。WebGL で描けない端末では前の描き方のまま。鑑賞では、ふつうに遊ぶ時と同じに出す
  const lightOn=useState(()=>webglWanted&&rhythmLightWanted('hit'))[0],sceneLightOn=useState(()=>webglWanted&&(!tutorial||(listenMode&&!tutorialProp))&&rhythmLightWanted('scene'))[0];
  const lightStill=useState(()=>!!(typeof window!=='undefined'&&window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches))[0],sceneStateRef=useRef(null),sceneMarkRef=useRef('');
  // 曲の終わりの見せ場を描けるか。描き手が途中で失われた(WebGL を失って描き直した)ときは偽 = 前のお祝い
  const finaleReady=()=>sceneLightOn&&RHYTHM_CANVAS_RENDERER.sceneLight;
  const finaleTierOf=result=>finaleReady()?rhythmFinaleTierOf(result):'';
  useEffect(()=>{if(!canvasNotes)return undefined;RHYTHM_CANVAS_RENDERER.attach(noteCanvasRef.current,{eclipse,clearView,webgl:webglNotes,gpuBand:rhythmGpuBandActive(),light:lightOn,sceneLight:sceneLightOn,still:lightStill});const canvas=noteCanvasRef.current;if(canvas)canvas.dataset.rhythmNoteBackend=RHYTHM_CANVAS_RENDERER.backend;
    // ★WebGL を頼んだのに描き込み先が取れなかった(準備の途中で失敗した)ときは、文脈を失ったときと同じく
    //   canvas を作り直して「ふつう」の描き方へ戻す。そのままだと判定は進むのにノーツが見えない(2026-09-26)
    if(webglNotes&&canvas&&RHYTHM_CANVAS_RENDERER.ready===false){setWebglLost(true);return()=>{RHYTHM_CANVAS_RENDERER.release();};}
    const onLost=()=>setWebglLost(true);
    if(canvas&&RHYTHM_CANVAS_RENDERER.backend==='webgl')canvas.addEventListener('webglcontextlost',onLost);
    // WebGL で描けたときだけ、叩いたときの光もこの canvas で描く(DOM の部品は動かさない)。2D の canvas・DOM 版は今までどおり
    // 叩いたときの光: WebGL のときと、2D でも既定(デバッグの「叩いたときの光の描き方」で 画面の要素 を選んでいないとき)は、ノーツの canvas へ描く。
    // canvas が取れていなければ enableHits が受け付けず、今までどおり画面の要素で光らせる
    RHYTHM_CANVAS_RENDERER.enableHits(RHYTHM_CANVAS_RENDERER.backend==='webgl'||rhythmCanvasHitsActive()?playAreaRef.current:null);
    // 空中のノーツの弾け方(試作)は、2D の canvas でも canvas で描く(DOM の部品では形を変えられないため)
    RHYTHM_CANVAS_RENDERER.enableSkyHits(playAreaRef.current);
    return()=>{if(canvas)canvas.removeEventListener('webglcontextlost',onLost);RHYTHM_CANVAS_RENDERER.release();};},[canvasNotes,webglNotes,clearView]);
  const noteElements=useMemo(()=>canvasNotes?null:chart.notes.map((note,index)=>{const monsterSlot=rhythmNoteMonsterSlot(note),monster=monsterSlot?monsters[monsterSlot-1]||null:null;return <div key={index} ref={el=>laneRefs.current[index]=el} data-rhythm-note data-note-type={note.type} data-rhythm-note-wide={rhythmNoteIsWide(note)?'1':undefined} data-rhythm-monster-note={monster?monsterSlot:undefined} className="absolute top-0 h-5" style={{left:`calc(${note.lane*20}% + 5px)`,width:'calc(20% - 10px)',pointerEvents:'none'}}>{/* HOLDの帯は水色でそろえる。以前は根もとが emerald(緑)だったが、FLICKが緑なので
                「フリックとホールドの色が似ていて分かりにくい」と指摘された(2026-09-07)。
                ヘルプでも HOLD は「シアン(水色)」と説明しているので、そちらへ合わせる */}{note.type==='HOLD'&&<span data-rhythm-hold-body className="absolute left-[18%] right-[18%] bottom-1/2 rounded-t-lg bg-gradient-to-t from-cyan-500/90 to-cyan-200/70" style={{height:'var(--rhythm-hold-body, 0px)'}}/>}{(note.type==='HOLD'||note.type==='SLIDE')&&<span data-rhythm-end-bar data-rhythm-end-flick={note.endFlick===true?'1':undefined} aria-hidden="true" className="absolute z-[2] h-2 rounded-full border border-white/80 bg-gradient-to-r from-fuchsia-400 via-cyan-100 to-fuchsia-400 shadow-[0_0_10px_#67e8f9,0_0_18px_#d946ef]" style={{pointerEvents:'none',transform:'scaleY(var(--rhythm-end-depth-scale, 1))',boxShadow:settings.lightweightMode||settings.effectAmount==='MINIMAL'?'none':settings.effectAmount==='LOW'?'0 0 7px #67e8f9':'0 0 10px #67e8f9,0 0 18px #d946ef'}}/>}<span data-rhythm-note-head className={`absolute inset-0 rounded-full ${monster?'bg-gradient-to-b from-amber-100 to-amber-500 ring-2 ring-amber-200':note.type==='HOLD'?'border-2 border-white/90 bg-gradient-to-b from-cyan-50 to-cyan-400':'bg-gradient-to-b from-amber-200 to-fuchsia-500'}`} style={{boxShadow:settings.lightweightMode||settings.effectAmount==='MINIMAL'?'none':settings.effectAmount==='LOW'?'0 2px 6px rgba(15,23,42,.45)':'0 10px 15px -3px rgba(0,0,0,.24)'}}>{/* 長押しの押し始めは、帯と同じ色の丸が帯の下でわずかに太るだけで、
                「どこを押せばよいか」が読み取れなかった(2026-09-05・実機の指摘)。
                終わりには光るバーがあるのに、始まりには目印が無かった。
                白いふちと1本の線で「叩く粒」だと分かるようにする。線はspanではないので、
                幅広ノーツの両端バーが使う >span:last-child::before/::after とはぶつからない。
                判定・当たり判定・幅・速さは一切変えていない(見た目だけ) */}
                {!monster&&note.type==='HOLD'&&<i data-rhythm-hold-head-mark aria-hidden="true" className="pointer-events-none absolute left-[24%] right-[24%] top-1/2 block h-[2px] -translate-y-1/2 rounded-full bg-sky-950/55"/>}{/* 上へ払う矢印。以前は粒の ::after に「⇧」の文字で出していたが、
                幅広ノーツ(5サブレーン以上)の両端の縁取りが同じ ::before/::after を使うため、幅広のFLICKでは
                矢印と縁取りが場所を取り合い、どちらでもない縦線が残っていた(2026-09-07・ユーザー指摘)。
                実体のある要素へ切り出し、形はCSS(clip-path)の三角で描く。文字と違って端末のフォントに左右されず、大きさもそろう */}
                {note.type==='FLICK'&&<i data-rhythm-flick-arrow aria-hidden="true"/>}</span>{/* 設定したマスモンの染色済みの絵をノーツ中央へ出す(§3.5)。
                奥行きはレーンと同じ --rhythm-note-depth-scale へ乗せるので、毎フレームJSで書き換えない。
                絵はプレイ開始時に1度だけ組み立て、そのまま使い回す */}
                {monster&&!monsterFaceHidden&&<span data-rhythm-monster-face aria-hidden="true" className="absolute left-1/2 top-1/2 flex h-[42px] w-[42px] items-center justify-center" style={{transform:'translate(-50%,-50%) scale(var(--rhythm-note-depth-scale, 1))'}}>{monster.imageUrl&&<DyedMonsterImage baseId={monster.baseId} src={monster.imageUrl} alt="" masuColors={monster.colors} draggable={false} className="h-full w-full object-contain"/>}</span>}</div>;}),[chart.notes,monsterSignature,settings.lightweightMode,settings.effectAmount,monsterFaceHidden]);
  // canvas で描くときも、マスモンの絵(染色済み・透明部分あり)だけは要素のまま canvas の上へ重ねる。
  // 位置と大きさは tick が transform で書く。絵が無いノーツには要素を作らない
  // 両サイドのマスモンも、焼いた1枚の絵で出す(2026-09-25)。染色の重ね絵(元絵＋部位ごとの染め絵を
  // マスクで重ねたもの)のままだと、能力が効いて絵が1.14倍になるあいだや、跳ねる動きが切り替わるたびに、
  // 端末が最大1024pxの絵へマスクを掛け直して描き直す。モンスターノーツを踏んだ瞬間にちょうど重なる。
  // 大きさは横画面でいちばん大きくなるとき(一辺160px前後・能力中はその1.14倍)が収まる180px。
  const [sideArtUrls,setSideArtUrls]=useState([]);
  // 結果のひとこと(B3)。結果を出したときに1回だけ決めて、描き直しでセリフが変わらないようにする
  const partnerLineRef=useRef(null);
  useEffect(()=>{let cancelled=false;const made=[];
    const deviceDpr=typeof window!=='undefined'&&window.devicePixelRatio>0?window.devicePixelRatio:1;
    const px=Math.round(180*Math.min(3,Math.max(1,deviceDpr)));
    const toUrl=canvas=>new Promise(resolve=>{try{canvas.toBlob(blob=>resolve(blob?URL.createObjectURL(blob):null),'image/png');}catch(e){resolve(null);}});
    Promise.all(monsters.map(monster=>monster&&monster.imageUrl
      ?bakeDyedMonsterCanvas({baseId:monster.baseId,src:monster.imageUrl,masuColors:monster.colors,spill:true},Math.round(px/monsterArtBakeSpill(monster.baseId,monster.imageUrl))).then(canvas=>canvas?toUrl(canvas):null)
      :Promise.resolve(null)))
      .then(list=>{list.forEach(url=>{if(url)made.push(url);});if(cancelled){made.forEach(url=>URL.revokeObjectURL(url));return;}setSideArtUrls(list);});
    return()=>{cancelled=true;made.forEach(url=>URL.revokeObjectURL(url));};
  },[monsterSignature]);
  // canvas で描くときのマスモンの顔。演奏の前(カウントダウンのあいだ)に1体ずつ焼いておき、
  // tick は焼いた絵を canvas へ置くだけにする(rhythmBakeMonsterFace の説明を参照)。
  // いちばん軽い段(NONE)では焼かない＝顔を出さない。焼けていないうちは顔を出さないだけで、判定には関係しない。
  // 画素密度は RHYTHM_CANVAS_RENDERER.begin() と同じ決め方にそろえる。
  const faceBitmapsRef=useRef([]);
  useEffect(()=>{if(!canvasNotes||monsterFaceHidden){faceBitmapsRef.current=[];return undefined;}let cancelled=false;
    // ★焼き直すあいだは前の絵を使い続ける(画質「自動」で曲の途中に焼き直すとき、顔が一瞬消えないように)
    const deviceDpr=typeof window!=='undefined'&&window.devicePixelRatio>0?window.devicePixelRatio:1;
    const dpr=Math.min(deviceDpr,noteCanvasMaxDpr);
    // 焼けたら GPU へも先に渡しておく(渡していないと、そのモンスターノーツが画面に出た瞬間に渡すことになる・2026-10-13)
    monsters.forEach((monster,index)=>{rhythmBakeMonsterFace(monster,dpr).then(face=>{if(!cancelled&&face){faceBitmapsRef.current[index]=face;RHYTHM_CANVAS_RENDERER.preloadImage(face.plain);RHYTHM_CANVAS_RENDERER.preloadImage(face.glow);}});});
    return()=>{cancelled=true;};
  },[canvasNotes,monsterSignature,monsterFaceHidden,settings.lightweightMode,settings.effectAmount,noteCanvasMaxDpr]);
  // レーン枠・サブレーン境界・サブレーン発光も、遊んでいるあいだは中身が変わらない。
  // 発光の ON/OFF は setPressedLanes が直接DOMへ書くので、Reactが作り直す必要はない。
  // 押したレーンの光(2026-09-26 見直し)。奥の端から手前の端までなめらかに光り、判定ラインのところがいちばん明るい。
  // いちばん明るい位置は判定ラインの高さの設定(--mh-judgment-line-bottom)に合わせて動く。
  // ★ぼかしの影(box-shadow)と filter は付けない。以前は付けていて、押すたびにぼかしを描き直していた。
  //   付けなければ、出した瞬間に1回描いたあとは透明度が変わるだけなので軽い。
  //   canvas の光の柱も試したが、canvas は毎フレーム全体を描き直すので、光る面が広いと叩き続けたときに
  //   フレームが4割減った(実測)。そのため部品(DOM)の光へ戻した。消え方は CSS の transition(rhythm-mode.js)
  // 2026-09-27: 参考動画に寄せて、上の半分は光らせず、判定ラインのまわりから下を青く光らせる(離したあとは 0.32秒で消える)
  //   奥も薄く光らせて、どのレーンを押したか分かるようにする(同日・「前より少し押しにくく感じる」)
  const RHYTHM_LANE_PRESS_GRADIENT='linear-gradient(to bottom,rgba(56,189,248,.05) 0%,rgba(56,189,248,.1) 42%,rgba(56,189,248,.24) 58%,rgba(125,211,252,.5) calc(100% - var(--mh-judgment-line-bottom,20%) - 14%),rgba(224,242,254,.74) calc(100% - var(--mh-judgment-line-bottom,20%) - 3%),rgba(248,250,252,.9) calc(100% - var(--mh-judgment-line-bottom,20%)),rgba(56,189,248,.72) calc(100% - var(--mh-judgment-line-bottom,20%) + 4%),rgba(37,99,235,.55) 100%)';
  const laneElements=useMemo(()=><><div className="pointer-events-none absolute inset-0 grid" style={{gridTemplateColumns:`repeat(${RHYTHM_LANE_COUNT},minmax(0,1fr))`}}>{Array.from({length:RHYTHM_LANE_COUNT},(_,lane)=><div key={lane} data-rhythm-lane={lane} data-pressed="false" aria-hidden="true" className="relative border-r border-white/20 bg-slate-900/40" style={{/* ★filter をここへ入れない。押したレーンの filter を変えると、変化の60msのあいだ そのレーンが毎フレーム作り直しになる(2026-09-12・実機のカクつき調査) */transition:settings.lightweightMode?'none':'background-color 60ms linear, box-shadow 60ms linear, border-color 60ms linear',borderBottom:'3px solid transparent',boxSizing:'border-box'}}></div>)}</div><div className="pointer-events-none absolute inset-0" aria-hidden="true" data-rhythm-sublane-lines="">{Array.from({length:RHYTHM_LANE_COUNT},(_,index)=><i key={index} data-rhythm-sublane-boundary="" />)}</div>{inRig(0,<div className="pointer-events-none absolute inset-0" aria-hidden="true" data-rhythm-lane-press-layer="" style={{"--mh-lane-glow":settings.laneGlow==='NONE'?'0':settings.laneGlow==='LOW'?'.35':'1',/* 空中の譜面の曲だけ、押した光を紫の床(RhythmSkyStage・z-index:2)より上へ出す(2026-10-11 社長の決定「光を床の上に出す」)。ノーツ(5)より下。道の格子は床の下のまま。ふつうの曲は今までどおり z-index を持たない */...(skyChart?{zIndex:3}:null)}}>{/* ★will-change は置かない。以前はサブレーンの数だけすべてに willChange:"opacity" を常時付けていたが、 will-change は「これから変わる」と前もって伝えるものなので、付けっぱなしにすると 押していないあいだも10枚が合成レイヤーとして居座り続ける。opacity の45msの変化は will-change 無しでも十分間に合う(2026-09-12・実機のカクつき調査)。 */}{Array.from({length:RHYTHM_SUB_LANE_COUNT},(_,subLane)=><i key={subLane} data-rhythm-sublane-feedback={subLane} data-pressed="false" className="absolute inset-0 opacity-0" style={{...rhythmSubLaneGlowStyle(subLane,eclipse),background:RHYTHM_LANE_PRESS_GRADIENT}}/>)}</div>)}</>,[settings.lightweightMode,settings.effectAmount,settings.laneGlow,skyChart,eclipse,rigs]);
  const monsterForNote=note=>{const slot=rhythmNoteMonsterSlot(note);return slot?monstersRef.current[slot-1]||null:null;};
  // --- 両サイドのマスモン ---
  // レーンの外側に空いている三角形へ、設定したマスモンを置いて拍に合わせて跳ねさせる。
  // 跳ねるのはCSSアニメーションなので毎フレームのJSは走らない。置き場所と大きさは
  // rhythmLayoutSideMonsters が、プレイエリアの大きさが変わったときだけ測り直す。
  const fullComboBandRef=useRef(null),sideMonsterRefs=useRef([]),screenFlashRef=useRef(null),touchSweepRef=useRef(null),judgmentTextRef=useRef(null),skyJudgmentTextRef=useRef(null),skyJudgmentBurstRef=useRef(null),comboRef=useRef(null),judgmentBurstRef=useRef(null),comboRingRef=useRef(null);
  // 判定ごとに変わる表示の入れ物(rhythmCreateHud の説明を参照)
  const hudRef=useRef(null);if(!hudRef.current)hudRef.current=rhythmCreateHud();
  useEffect(()=>{const hud=hudRef.current;RHYTHM_PLAY_WATCH.hud=hud;RHYTHM_PLAY_WATCH.songId=(song&&song.songId)||'';RHYTHM_PLAY_WATCH.timeMs=0;return()=>{if(RHYTHM_PLAY_WATCH.hud===hud){RHYTHM_PLAY_WATCH.jd=null;RHYTHM_PLAY_WATCH.jx=null;RHYTHM_PLAY_WATCH.hud=null;RHYTHM_PLAY_WATCH.songId='';RHYTHM_PLAY_WATCH.timeMs=0;}};},[]);
  // 判定文字の光を焼いた絵にする(rhythmBakeJudgmentHalos の説明を参照)。演出量・軽量モードで影の枚数が変わるので、そのたびに焼き直す。
  // 焼けるまで・焼けなかったとき・影が1枚だけの判定は、今までどおり CSS のぼかしで出す(haloKeys に入っていない)。
  const [haloKeys,setHaloKeys]=useState(null);
  useEffect(()=>{
    let cancelled=false,made=null;
    setHaloKeys(null);
    const textEl=judgmentTextRef.current;
    if(!textEl||typeof document==='undefined')return undefined;
    rhythmBakeJudgmentHalos(textEl,rhythmRenderQualityCap(renderQualityStill,2)).then(baked=>{
      if(!baked)return;
      if(cancelled){baked.forEach(item=>URL.revokeObjectURL(item.url));return;}
      made=baked;
      let style=document.querySelector('style[data-rhythm-judgment-halo-style]');
      if(!style){style=document.createElement('style');style.setAttribute('data-rhythm-judgment-halo-style','');document.head.appendChild(style);}
      style.textContent=baked.map(item=>`[data-rhythm-judgment-text][data-halo="1"][data-judgment="${item.judgment}"]${item.precise?'[data-judgment-precise="1"]':':not([data-judgment-precise="1"])'}::before{background-image:url("${item.url}");width:${item.width.toFixed(4)}em;height:${item.height.toFixed(4)}em}`).join('\n');
      setHaloKeys(new Set(baked.map(item=>`${item.judgment}|${item.precise}`)));
    }).catch(()=>{});
    return()=>{cancelled=true;const style=document.querySelector('style[data-rhythm-judgment-halo-style]');if(style)style.textContent='';if(made)made.forEach(item=>URL.revokeObjectURL(item.url));};
  },[settings.effectAmount,settings.lightweightMode,renderQualityStill]);
  // ライフの強調(2026-09-12)。DOM へ data 属性を書くだけで、判定・スコア・ライフの数値には触らない。
  // lifeBoxRef … 減った瞬間にHUDのライフ表示を揺らす／lifeDamageRef … 減った量(「-50」)を一瞬出す
  const lifeBoxRef=useRef(null),lifeDamageRef=useRef(null);
  // ===== 背景の演出(ライブ背景。2026-09-24・ユーザー指示「全体的に地味だから設定ありきで派手な感じにしたい」) =====
  // 置くのはプレイエリアのいちばん奥(z-index:-1)。レーン・ノーツ・判定ライン・HUDより必ず後ろなので、
  // 入力にも判定にも触らない(pointer-events:none)。
  // ★重さに気をつける。ぼかしは CSS の filter を使わず、ジャケットを 24×24 の canvas へ一度だけ縮めて描き、
  //   それを引き伸ばして「ぼけた絵」にする(引き伸ばしの補間でぼける。毎フレームの作り直しが起きない)。
  //   動かすのは transform と opacity だけ(合成だけで済むもの)。
  const stageBaseLevel=rhythmStageLevel(settings);
  // 演出を1つずつ選ぶ設定(fx・2026-11-01)で「出す」などを選んだ背景の項目があれば、その項目が出る段まで背景を上げる
  // (ジャケット・タイミングの光・明るさ → 控えめ / サーチライト・光の粒 → 派手 / レーザー・ペンライト → ライブ)。おまかせだけならこれまでの段のまま
  const stageLevel=listenMv?'SIMPLE':rhythmFxStageLevel(settings,stageBaseLevel);
  const stageArtRef=useRef(null),stagePulseRef=useRef(null);
  // ライブ背景を WebGL で1枚に描くか(rhythmCreateStageGL の説明を参照)。ノーツと同じく演奏の始めに1回だけ決める。
  // 途中で端末に WebGL を取り上げられたら(webglcontextlost)、CSS 版へ戻す
  // 「ライブ」は GPU で背景を描ける端末なら、ノーツが Canvas でも WebGL で描く(デバッグ画面で CSS を選んでいるときは除く)
  const stageGlWanted=useState(()=>stageLevel!=='SIMPLE'&&(rhythmStageGlActive(webglWanted)||(stageLevel==='LIVE'&&rhythmStageGlPreference()!=='css'&&rhythmWebglGpuUsable())))[0];
  const [stageGlLost,setStageGlLost]=useState(false);
  const stageGl=stageGlWanted&&stageLevel!=='SIMPLE'&&!stageGlLost;
  const stageGlRef=useRef(null);
  // 道の演出(オプション「道の演出」・2026-09-26)。拍の線・道のふちの光は毎フレームの処理(tick)が canvas へ描き、
  // 奥のもやと光は動かない層で置く(光だけ小節の頭で脈打つ)。拍は曲ごとの表(RHYTHM_SONG_BEATS)から。判定・スコアには触らない
  const roadFxBase=settings.roadFx===true&&settings.effectAmount!=='MINIMAL'&&!settings.lightweightMode;
  // 道の演出を3つに分けて選べる(設定 fx の拍の線・道のふちの光・奥のもや・脈打ち。おまかせは「道の演出」どおり・2026-11-01)
  const roadBeatLineOn=rhythmFxOn(settings,'beatLine',roadFxBase),roadEdgeOn=rhythmFxOn(settings,'roadEdge',roadFxBase),roadFogOn=rhythmFxOn(settings,'roadFog',roadFxBase);
  const roadFxOn=roadBeatLineOn||roadEdgeOn||roadFogOn;
  const roadFxRef=useRef(null);roadFxRef.current=roadFxOn&&!tutorial?rhythmSongBeatGrid(song.songId):null;
  const roadPartsRef=useRef(null);roadPartsRef.current={line:roadBeatLineOn,edge:roadEdgeOn,fog:roadFogOn};
  const roadLinesRef=useRef(null);if(!roadLinesRef.current)roadLinesRef.current=new Float32Array(6*64);
  const roadGlowRef=useRef(null);
  // 盛り上がりの光(オプション「盛り上がりの光」・2026-09-29)。曲ごとの表(RHYTHM_SONG_CLIMAX)の区間に入ったら、
  // 毎フレームの処理(tick)が道の両側の光の筋を点ける。変わったときだけ触る。見た目だけで、判定・スコアには触らない
  const climaxFxOn=settings.climaxFx===true&&settings.effectAmount!=='MINIMAL'&&!settings.lightweightMode&&!tutorial&&typeof rhythmSongClimaxAt==='function';
  const climaxRef=useRef(null);
  // その譜面だけの演出(data/rhythm-mode.js の RHYTHM_CHART_SPECIAL_FX・2026-11-23 r1119-141)。見た目だけ(判定・点・譜面には触らない)。
  // 区間のチャージノーツ(ききのピンク)を取るほど道の奥の光の玉が大きくなり、最後の必殺ノーツを叩くと、溜めた光が判定まで駆け下りて弾ける。
  // 動かすのは玉(b)と駆け下りる光(em)の2つだけ・transform と opacity だけ。ノーツより下の層に置くので、ノーツを隠さない。軽量モードでも出す
  // 曲の鑑賞(listenMode)でも、ふつうに遊ぶ時と同じに出す(2026-11-23 社長「鑑賞でききの曲みたけど変わってないよ」)。練習・判定ラインの合わせ・オプションの見本では出さない
  const specialFx=(!tutorial||(listenMode&&!tutorialProp))&&typeof rhythmChartSpecialFx==='function'?rhythmChartSpecialFx(song.songId,difficulty.id):null;
  // 溜まる見た目は道の左右の端の光(社長「必殺ゲージ見にくい。レーン端をどんどん光らせて必殺で真ん中にくるかんじ」・前は道の奥の光の玉)
  const chargeEdgeLRef=useRef(null),chargeEdgeRRef=useRef(null),chargeBlastRef=useRef(null),chargeHitRef=useRef(null);
  const chargeEdgeClip=useMemo(()=>specialFx&&typeof rhythmSpanPolygon==='function'?{l:rhythmSpanPolygon(-.2,.16),r:rhythmSpanPolygon(RHYTHM_LANE_COUNT-.16,RHYTHM_LANE_COUNT+.2)}:null,[specialFx]);
  chargeHitRef.current=(note,judgment)=>{const run=runRef.current,c=run&&run.charge;if(!c)return;const z=note._mhZone,zone=c.zones[z];if(!zone)return;
    if(note._mhCharge===1){if(judgment!=='MISS')c.hits[z]=(c.hits[z]||0)+1;return;}
    if(c.fin[z])return;c.fin[z]=true;// 必殺ノーツが同時に2つある所(A)は、先に判定された方で1回だけ
    const blast=chargeBlastRef.current;if(!blast||typeof blast.animate!=='function')return;
    // 両端に溜まった光を真ん中へ寄せる(横に縮めて、真ん中で消える)。取り逃したときは、その場で消えるだけ
    for(const el of [chargeEdgeLRef.current,chargeEdgeRRef.current]){if(!el||typeof el.animate!=='function')continue;const o0=Number(el.style.opacity)||0;
      el.animate(judgment==='MISS'?[{opacity:o0},{opacity:0}]:[{opacity:o0,transform:'scaleX(1)'},{offset:.75,opacity:1,transform:'scaleX(.06)'},{opacity:0,transform:'scaleX(.02)'}],{duration:judgment==='MISS'?260:200,easing:'ease-in'});}
    const r=Math.min(1,(c.hits[z]||0)/Math.max(1,zone.n)),s0=.3+.9*r,H=blast.parentElement?blast.parentElement.clientHeight:0;
    const dy=Math.max(0,(Number.isFinite(run._hitY)?run._hitY:H*.8)-H*.04),tf=(y,sx,sy)=>`translate(-50%,-50%) translateY(${y.toFixed(1)}px) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    // 取り逃したら、その場で小さくしぼむ
    if(judgment==='MISS')return;
    // 溜めた量で大きさが変わる。道を駆け下りる(約0.16秒)→ 判定ラインで横に弾けて消える(B の次のノーツが来る前に引く)
    const big=1.2+2.8*r;
    try{if(typeof RHYTHM_NOTE_SE_RUNTIME.playAccent==='function')RHYTHM_NOTE_SE_RUNTIME.playAccent(judgment);}catch{}
    // 両端の光が真ん中へ寄りきったところ(0.15秒後)から、道の奥で弾けて判定まで駆け下りる
    blast.animate([{opacity:1,transform:tf(0,s0,s0)},{offset:.36,opacity:1,transform:tf(dy,s0*.8,s0*1.7)},{offset:.5,opacity:.95,transform:tf(dy,big*1.6,big*.5)},{opacity:0,transform:tf(dy,big*2.4,big*.7)}],{duration:440,delay:150,easing:'linear',fill:'backwards'});
  };
  // 光の筋が流れる速さは、曲の2拍で1周(拍の表が無い曲は 900ms)
  const climaxCycleMs=(()=>{const grid=climaxFxOn?rhythmSongBeatGrid(song.songId):null;return grid?Math.round(Math.min(1400,Math.max(500,grid.beatMs*2))):900;})();
  const stageArtSrc=stageLevel!=='SIMPLE'&&typeof rhythmSongArtSrc==='function'?rhythmSongArtSrc(song):'';
  const stageArtSize=rhythmFxArtSize(settings);
  // 曲名のとなりに出す小さなジャケット(ライブ背景の設定とは関係なく、絵がある曲なら出す)
  const hudArtSrc=typeof rhythmSongArtSrc==='function'?rhythmSongArtSrc(song):'';
  useEffect(()=>{
    const canvas=stageArtRef.current;
    if(!canvas||!stageArtSrc)return;
    let alive=true;const img=new Image();
    img.onload=()=>{if(!alive)return;try{const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.dataset.ready='1';}catch(_){}};
    img.src=stageArtSrc;
    return()=>{alive=false;img.onload=null;};
  },[stageArtSrc,stageGl,stageArtSize]);
  const sideMonsterElements=useMemo(()=>{
    if(settings.sideMonsterOpacity==='OFF')return null;
    const opacity=rhythmSideMonsterOpacityValue(settings.sideMonsterOpacity);
    return <div data-rhythm-side-monsters aria-hidden="true" className="pointer-events-none absolute inset-0">
      {monsters.map((monster,index)=>{
        if(!monster||!monster.imageUrl)return null;
        const slot=index+1;
        // ★マスモンの動きは**専用の設定(両サイドのマスモン｜動き)だけ**で決める。
        //   演出量では止めない(2026-09-13・ユーザー指摘「マスモンの動きが演出量で
        //   制御されてる / マスモンの動きは別に設定がある」)。
        //   軽量モードだけは「重いものを一括で止める」スイッチなので、ここでも止める。
        return <span key={slot} ref={el=>{sideMonsterRefs.current[index]=el;}}
          data-rhythm-side-monster={slot}
          data-rhythm-side-motion={settings.lightweightMode?'NONE':settings.sideMonsterMotion}
          data-rhythm-side-active="0"
          data-rhythm-side-phase="intro"
          style={{'--rhythm-side-opacity':opacity,'--rhythm-side-delay':`${index%2===0?0:-250}ms`}}>
          {/* 絵の入れ物を1枚はさむ。跳ねる動き(transform)は外のspanが使っているので、
              能力中の「さらに大きく見せる」はこちらのtransformで出す(重ねて書けないため)。
              DyedMonsterImage は染色ありのとき<div>で返るので、
              **className で大きさを渡さないと中身が0pxになって何も見えない**(実機で発生) */}
          {hudLook&&<><i data-hl-glow/><i data-hl-beam/><i data-hl-foot/></>}
          <span data-rhythm-side-monster-art>
            {/* 焼いた絵ができていればそれを1枚出す(sideArtUrls の説明を参照)。できるまでは今までどおり染色の重ね絵で出す */}
            {sideArtUrls[index]
              ?<img data-rhythm-side-monster-baked src={sideArtUrls[index]} alt="" draggable={false} className="h-full w-full object-contain" style={monsterArtBakeStyle(monster.baseId,monster.imageUrl)}/>
              :<DyedMonsterImage baseId={monster.baseId} src={monster.imageUrl} alt="" masuColors={monster.colors} draggable={false} className="h-full w-full object-contain"/>}
          </span>
          {hudLook&&<b data-hl-secs>{'\u00a0'}</b>}{hudLook&&monster.ability&&<b data-hl-name data-len={Math.min(4,[...monster.ability.name].length)}>{monster.ability.name}</b>}
        </span>;
      })}
    </div>;
  },[monsterSignature,settings.sideMonsterOpacity,settings.sideMonsterMotion,settings.lightweightMode,sideArtUrls,hudLook]);
  // --- マスモンの能力のカットイン(2026-09-26・ユーザー指示「マスモンのカットインは重くなる気しかしないならそのへんもちゃんと確認しながら」) ---
  // 能力が出たとき、そのマスモンの絵(両サイドと同じ焼いた1枚の画像)を画面の端から差し込む。
  // ★重さ: 部品は演奏開始時にマスモンの数だけ作って使い回す(途中で要素を増やさない)。
  //   動かすのは transform と opacity だけ(CSSアニメーション)。ぼかし・影は使わない。1曲に数回しか出ない。
  // ★演奏の邪魔をしない: ノーツより後ろ(道と同じ層)に置くので、ノーツは常にカットインの上に見える。
  // 設定「マスモン｜能力のカットイン」で出さないにできる。軽量モード・演出量「最小」では出さない。
  const cutInRefs=useRef([]);
  const cutInOn=!hudLook&&settings.monsterCutIn!==false&&!settings.lightweightMode&&settings.effectAmount!=='MINIMAL';/* 刃では、立っている本人が前へ出る(30-rhythm-hud-look.jsx の mhHlStep)。別の絵は重ねない */
  // モンスターノーツの層の先作り(試作・2026-10-16)。演奏を始めるときに1回読む
  const monLayersOn=useState(()=>rhythmMonLayersOn())[0];
  // 叩いた瞬間に新しい層・並べ直しを作らない(2026-12-22・既定は入・rhythmMonSteadyOn の説明を参照)
  const monSteadyOn=useState(()=>rhythmMonSteadyOn())[0];
  // モンスターノーツのかくつきの犯人さがし(試作・2026-10-27・デバッグ「確認待ちの試作」だけで入る)。iPhone の記録では、叩いた直後に JS の外で1コマ落ちが2つ続く。
  // 入れた日だけ、1曲の中のモンスターノーツごとに叩いた瞬間の演出を1つずつ止め、止めた物を記録(stats.mon の i.ab)に控える。落ちが消えた回の物が犯人。
  // 値 '1' … 1回目 跳ね / 2回目 能力名の札 / 3回目 光の輪 / 4回目 何も止めない。値 '2' … 粒の光(と画面全体の光) / 音 / カットイン / 全部。5回目からは何も止めない。
  // 止めるのは見た目と音だけ。判定・スコア・ライフ・能力の効き目・保存には触らない
  const monAbSet=useState(()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem('mh_rhythm_mon_ab_v1'):null;return v==='1'?['hop','flash','ring','']:v==='2'?['spark','se','cutin','all']:null;}catch{return null;}})[0];
  const cutInElements=useMemo(()=>{
    if(!cutInOn)return null;
    return <div data-rhythm-cutin aria-hidden="true">
      {monsters.map((monster,index)=>{
        if(!monster||!sideArtUrls[index])return null;
        return <div key={index+1} ref={el=>{cutInRefs.current[index]=el;}} data-rhythm-cutin-slot={index+1} data-side={index%2===0?'left':'right'}>
          <i data-rhythm-cutin-band/><img src={sideArtUrls[index]} style={monsterArtBakeStyle(monster.baseId,monster.imageUrl)} alt="" draggable={false} decoding="async"/>
        </div>;
      })}
    </div>;
  },[cutInOn,monsterSignature,sideArtUrls]);
  const abilityTimerRef=useRef(null),abilityRevisionRef=useRef(0),abilityBadgeRef=useRef(null),abilityFlashRef=useRef(null);
  // 能力名の札を見せる・隠す(印と visibility を書くだけ。要素は出し入れしない)
  // 叩いた瞬間に層を作らない形(monSteadyOn)では、隠すかわりにほぼ透明(.001)にして層を残し、消えたあとに次の能力名を先に書いておく
  const primeAbilityFlash=()=>{const el=abilityFlashRef.current,run=runRef.current;if(!monSteadyOn||!el||el.dataset.on==='1'||!run||!Array.isArray(run.notes))return;
    const next=run.notes.find(note=>!note.done&&rhythmNoteMonsterSlot(note)&&monsters[rhythmNoteMonsterSlot(note)-1]?.ability);if(next)rhythmSetText(el,`${monsters[rhythmNoteMonsterSlot(next)-1].ability.name}！`);};
  const setAbilityFlash=text=>{const el=abilityFlashRef.current;if(!el)return;const show=on=>{el.dataset.on=on?'1':'0';if(monSteadyOn)el.style.opacity=on?'1':'.001';else el.style.visibility=on?'visible':'hidden';};if(text){rhythmSetText(el,text);if(el.dataset.on!=='1')show(true);}else if(el.dataset.on!=='0'){show(false);primeAbilityFlash();}};
  const monHasAbility=monsters.some(m=>m&&m.ability);
  const emptyCounts=()=>Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,0]));
  // HOLD/SLIDEの追従を難易度ごとにやさしくする値を、演奏を始めるときにノーツへ焼き込む。
  // 譜面データ(data/rhythm-mode.js)は触らないので、保存データにもランキングにも影響しない。
  // 判定の関数は note からこの2つを読む(rhythmSlideTrackingTolerance / evaluatePosition)。
  // チェックポイント(判定線)の間隔は「難易度 × その譜面のレベル」で決まる。
  // 譜面データそのものは触らず、演奏を始めるときにノーツ1つ1つへ焼き込む
  // (追従の許容・猶予と同じやり方。保存データにもランキングにも影響しない)。
  const makeRuntimeNotes=(tickRules=false)=>{const tracking=rhythmSlideTrackingFor(difficulty.id);const checkpointIntervalMs=rhythmSlideCheckpointIntervalMs(difficulty.id,typeof rhythmChartJudgeLevel==='function'?rhythmChartJudgeLevel(song&&song.songId,difficulty.id,chart):chart?.level);/* 判定は付け直す前の Lv. の控え(2026-12-10 r1210-090・遊び心地とスコアを変えない) */const tickGrid=tickRules?rhythmSongBeatGrid(song.songId):null;/* CHAIN SLIDE のデバッグの試し(r1209-017・保存しない) */const protoOn=RHYTHM_NODE_BAND_PROTO.on(),protoChain=note=>protoOn&&RHYTHM_NODE_BAND_PROTO.wants(note);const steepCap=RHYTHM_NODE_BAND_PROTO.steep()?RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED[difficulty.id]||10:0,slideLanes=chart.notes.filter(n=>n.type==='SLIDE').flatMap(n=>(n.slidePoints||[]).map(p=>Number(p.lane))).filter(Number.isFinite),laneLo=slideLanes.length?Math.min(...slideLanes):0,laneHi=slideLanes.length?Math.max(...slideLanes):RHYTHM_LANE_COUNT-1;return chart.notes.map(note=>steepCap&&protoChain(note)?rhythmChainSlideProtoSteep(note,steepCap,laneLo,laneHi):note).map((note,index)=>({...note,index,done:false,activePointerId:null,holdJudgment:null,holdDeltaMs:0,_rhythmSlideToleranceBonusLanes:tracking.toleranceBonusLanes,_rhythmTrackingGraceMs:tracking.graceMs,_rhythmCheckpointIntervalMs:checkpointIntervalMs,...(tickRules&&rhythmNoteHasBody(note)?{_rhythmTickRules:true,_rhythmComboTicks:rhythmComboTickTimes(note,tickGrid,difficulty.id)}:{}),...(tickRules&&protoChain(note)?{_rhythmNodeProto:true,_rhythmComboTicks:rhythmChainSlideNodeTimes(note,tickGrid)}:{}),...(note.type==='SLIDE'?{_rhythmSlideRenderPoints:rhythmSlidePoints(note),_rhythmSlideCheckpoints:rhythmSlideCheckpointTimes(note,checkpointIntervalMs)}:{})}));};
  const initialView=()=>({status:lineAdjust&&lineAdjust.phase==='set'?'idle':'loading',score:0,combo:0,maxCombo:0,last:'',lastPrecise:false,fastSlow:'',counts:emptyCounts(),fast:0,slow:0,precise:0,life:dungeonStartLife,ability:null,result:null});
  const [view,setView]=useState(initialView);
  // 演奏中は左上の曲名とジャケットを薄くする(設定 hudSongFade)。始まって4秒で薄く、ポーズ中(status が playing でない間)は元に戻す
  const [hudSongDim,setHudSongDim]=useState(false);
  const beginRunFailRef=useRef(0); // いま始めている回の番号
  const songStartedOnceRef=useRef(false); // この画面で、曲が一度でも始まったか
  const [dungeonExitAsk,setDungeonExitAsk]=useState(false);
  // 鑑賞(r1119-151)は曲とジャケットを見せる画面なので薄くしない
  useEffect(()=>{if(view.status!=='playing'||settings.hudSongFade===false||listenLook){setHudSongDim(false);return undefined;}
    const timer=setTimeout(()=>setHudSongDim(true),4000);return()=>clearTimeout(timer);},[view.status,settings.hudSongFade,listenLook]);
  /* 演奏を始める前のカウントダウン(READY→3→2→1)。
     null のあいだは出さない。曲と毎フレームの処理はこれが終わってから動かす */
  const [countdownStep,setCountdownStep]=useState(null);
  const countdownTimerRef=useRef(null);
  const countdownResolveRef=useRef(null);
  /* ポーズから戻るときも 3→2→1 と数えてから曲を動かす。
     それまでは「再開」を押した瞬間に曲が動き出し、指を構え直すあいだに
     流れてきたノーツを落としていた。true のあいだはポーズメニューを隠して、
     止まったままのノーツ(最後に描いた場面)を見せる */
  const [resumeCountdown,setResumeCountdown]=useState(false);
  /* 曲が始まる前の幕(RHYTHM_SONG_INTRO_MS)。null のあいだは出さない。
     songIntroRef は「幕のあいだか」「飛ばされたか」を beginRun の待ちとポーズが読む */
  // 円盤石の輪(新しいホームの印)では、開いた最初のコマから幕を出しておく(key 0)。beginRun がすぐ本物の幕に替える。
  // 前は、空の道と LOADING… が一瞬見えてから幕が重なっていた(2026-12-23 窓口)
  const introRing=homeRefreshOn(); // 演奏の表示「刃」の時も輪を出す(2026-12-23 社長の選択 r1223-119)。「刃」専用の幕(RhythmHudLookIntro)は、新しいホームの印が切で「刃」だけを試している端末に残る
  const [songIntro,setSongIntro]=useState(()=>introRing&&!tutorial&&!calibrating&&!lineAdjust&&!(dungeon&&dungeon.quest)&&rhythmSongIntroVisible(settings)?{key:0,short:!multi&&rhythmSongIntroLastKey===`${song.songId}|${difficulty.id}`,skippable:!multi}:null);
  const songIntroRef=useRef(null);
  // 曲の音がまだ届かないときの窓(2026-12-22 総点検 5番「音が読めないと演奏画面から出られない」)。読み込みは裏で続け、届けば閉じて始まる
  const [audioWait,setAudioWait]=useState(false),audioWaitTimerRef=useRef(0),audioSlowRef=useRef(false); // audioSlowRef … 決めた長さを待っても曲が届いていない(読み込み中にポーズを押して窓を出しただけの時は false)
  const stopAudioWait=()=>{clearTimeout(audioWaitTimerRef.current);audioWaitTimerRef.current=0;setAudioWait(false);};
  // 幕が実際に描かれたフレームの時刻を記録し、最短はそこから数える(2026-10-21 社長「最低3秒は幕が見えてから3秒」)。
  //   読み込みが重いと、上げる処理から幕が描かれるまでに 0.6秒ほどかかり、見えている時間が短くなっていた。
  //   2回 rAF を待つのは、1回目は描く前・2回目は描いたあとに呼ばれるため。マルチは全員の開始をそろえるため今までどおり(上げた時刻から数える)
  const songIntroKey=songIntro?songIntro.key:null;
  useEffect(()=>{if(songIntroKey==null)return;let r2=0;
    const r1=requestAnimationFrame(()=>{r2=requestAnimationFrame(()=>{const intro=songIntroRef.current;
      if(!intro||intro.generation!==songIntroKey||!intro.visible||intro.shownAt!=null)return;
      intro.shownAt=rhythmSongIntroNow();
      if(intro.skippable){intro.minEnd=Math.max(intro.minEnd,intro.shownAt+intro.minMs);intro.maxEnd=Math.max(intro.maxEnd,intro.minEnd);}});});
    return()=>{cancelAnimationFrame(r1);cancelAnimationFrame(r2);};},[songIntroKey]);
  const resumingRef=useRef(false);
  // ポーズした時点の曲の位置(ミリ秒)。ポーズ画面の「いまどのあたりか」に使う
  const [pausedSongMs,setPausedSongMs]=useState(0);
  // 曲の進みぐあいのバー。毎フレーム setState せず、要素の幅を直接書き換える
  const songProgressRef=useRef(null);
  // 経過時間の文字(「0:48/2:25」)。秒が変わったときだけ毎フレームの処理が書き換える
  const songTimeRef=useRef(null);
  // 自己ベスト比(IIDXのペースメーカー)と、ずれメーター(osu!)。どちらも判定のたびに DOM へ直接書く
  const paceRef=useRef(null),meterTicksRef=useRef([]);
  // ラッキーラッシュ(アワーノーツのLUCK撃奏)。ゲージと点数は判定のたびに DOM へ直接書き、
  // RUSH中かどうかと、抽選の結果の一言だけを React の状態で持つ(変わるのは抽選のときだけ)
  const luckGaugeRef=useRef(null),luckPointsRef=useRef(null),luckBannerTimerRef=useRef(null);
  const [luckyRush,setLuckyRush]=useState(false);
  const [luckyBanner,setLuckyBanner]=useState(null);
  const luckOn=settings.luckyRush!==false&&!tutorial&&!calibrating&&!multi&&!(dungeon&&dungeon.quest&&dungeon.quest.turn);
  // 置いたまま使い回す形(monSteadyOn)では React を通さず、文字と印だけ書く(出し入れすると演奏画面全体を2回作り直していた・2026-12-22)
  const luckBannerElRef=useRef(null);
  const showLuckyBanner=useCallback((text,kind)=>{RHYTHM_FRAME_DIAG.cue(kind==='rush'?'rush':'lucky');/* かくつきの記録に、文字が出た時刻を残す */if(luckBannerTimerRef.current)clearTimeout(luckBannerTimerRef.current);
    const el=monSteadyOn?luckBannerElRef.current:null;
    if(el){rhythmSetText(el.firstChild,text);el.dataset.kind=kind;el.dataset.on=el.dataset.on==='1'?'2':'1';luckBannerTimerRef.current=setTimeout(()=>{luckBannerTimerRef.current=null;el.dataset.on='0';},kind==='rush'?1400:800);return;}
    setLuckyBanner({text,kind,id:Date.now()});luckBannerTimerRef.current=setTimeout(()=>{luckBannerTimerRef.current=null;setLuckyBanner(null);},kind==='rush'?1400:800);},[]);
  useEffect(()=>()=>{if(luckBannerTimerRef.current)clearTimeout(luckBannerTimerRef.current);},[]);
  const timingDisplay=RHYTHM_TIMING_DISPLAYS.includes(settings.timingDisplay)?settings.timingDisplay:'STANDARD';
  // 100コンボごとの演出。
  // 「段階(tier)が変わったときだけ」effectを動かすのが肝心で、以前は view.combo(=ノーツを取るたび
  // 毎回変わる値)を依存にしていたため、100→101など非節目の増加でも毎回effectが再実行され、
  // その"後片付け"がまだ生きていた表示タイマー(setTimeoutで1.1秒後にcomboMilestoneを0へ戻す処理)を
  // 節目の直後に即座に解除してしまっていた。結果、100コンボの表示だけがopacity:0のまま固まって
  // 二度と動かず、200・300では何も起きないように見えるバグになっていた。
  // tierを先に計算してそれをeffectの依存にすることで、実際に100の位が変わったときだけ動く。
  // 演出量MINIMAL・軽量モードでは出さない(端末を重くしないため)。
  // ライフが0になった瞬間だけ、画面の真ん中へ大きく「LIFE 0 / DOWN」を出す(2026-09-12)。
  // 数字を数えるのではなく「いま倒れた」と気づけるようにするためのもの。
  // ★comboMilestone と同じく、段(=0になった回数)が変わったときだけ effect を動かす。
  //   view.life を依存にすると、ライフが動くたびに後片付けが走って消すタイマーを解除してしまう。
  const [lifeDownCount,setLifeDownCount]=useState(0);
  const [lifeDownSlam,setLifeDownSlam]=useState(false);
  useEffect(()=>{
    if(lifeDownCount<=0){setLifeDownSlam(false);return;}
    setLifeDownSlam(true);
    const timer=setTimeout(()=>setLifeDownSlam(false),1400);
    return ()=>clearTimeout(timer);
  },[lifeDownCount]);
  const [comboMilestone,setComboMilestone]=useState(0);
  const comboMilestoneTier=Math.floor((Number(view.combo)||0)/RHYTHM_COMBO_MILESTONE_STEP);
  useEffect(()=>{
    // 100コンボのお祝い(設定 fx.combo100・おまかせは演出量「最小」と軽量モードで出さない。2026-11-01)
    if(!rhythmFxOn(settings,'combo100',!settings.lightweightMode&&settings.effectAmount!=='MINIMAL')||comboMilestoneTier<=0){
      setComboMilestone(0);
      return;
    }
    setComboMilestone(comboMilestoneTier*RHYTHM_COMBO_MILESTONE_STEP);
    const timer=setTimeout(()=>setComboMilestone(0),1100);
    return ()=>clearTimeout(timer);
  },[comboMilestoneTier,settings.lightweightMode,settings.effectAmount,settings.fx]);
  // 100→1段階目のように、コンボが伸びるほど演出を派手にする。ただしどこまでも大きくはせず
  // 500コンボ(5段階目)で頭打ちにする(数字自体はそのまま表示する)。
  const comboMilestoneStage=Math.min(5,comboMilestoneTier);
  // ランクゲージ横の「次のランクはここまで」の表示(2026-09-04)。
  // ランクの判定・しきい値そのものは増やさず、既存のrhythmRankForScore/rhythmRankProgressが
  // 使っているのと同じRHYTHM_RANKSから素直に導く値。最上位(M)に届いたら「★MAX」を出す。
  // 難易度のmaxScore(満点)も渡し、EASYで「→S」のようなその難易度では絶対に届かない
  // 次ランクを出さないようにする(2026-09-04、Codexレビューで指摘された不具合の修正)。
  // 次のランクの表示(rankNextLabel)は、スコアの札の部品(RhythmHudScore)が hud のスコアから決める
  // ライフとコンボの「見せ方の段」(2026-09-12)。どちらも数値そのものは変えず、
  // CSSへ渡す data 属性と拡大率を決めるだけ。
  const lifeRatio=rhythmLifeRatio(view.life);
  const lifeState=rhythmLifeState(view.life);
  const comboTier=rhythmComboTier(view.combo);
  // ライブ背景「派手」のサーチライトと光の粒を、1度だけ画像に焼く(RHYTHM_STAGE_* の説明を参照)。
  // 大きさはプレイエリアから決めるので、画面の大きさが変わったら焼き直す。サーチライトは色の段ごとに4枚
  const stageTierNow=Math.min(3,Math.floor(comboTier/2));
  const stageHostRef=useRef(null);
  const [stageImages,setStageImages]=useState(null);
  const stageFxBase=(stageBaseLevel==='VIVID'||stageBaseLevel==='LIVE')&&settings.effectAmount!=='MINIMAL';
  const stageBeamOn=rhythmFxOn(settings,'searchlight',stageFxBase);
  const stageSparksPick=rhythmFxPick(settings,'sparks'),stageSparks=stageSparksPick==='AUTO'?(stageFxBase?'MANY':'NONE'):stageSparksPick;
  const stageLaserOn=rhythmFxOn(settings,'laser',stageFxBase&&stageBaseLevel==='LIVE');
  const stagePensPick=rhythmFxPick(settings,'penlight'),stagePens=stagePensPick==='AUTO'?(stageFxBase&&stageBaseLevel==='LIVE'?'MANY':'NONE'):stagePensPick;
  const stageFxOn=stageBeamOn||stageSparks!=='NONE';
  const stageTimingOn=rhythmFxOn(settings,'timingLight',stageBaseLevel!=='SIMPLE');
  useEffect(()=>{
    const host=stageHostRef.current;
    if(!host||!stageFxOn||stageGl||typeof window==='undefined'||typeof document==='undefined')return undefined;
    let alive=true,made=[],timer=0,lastKey='';
    // 焼き終えた板は大きさ0にして、ごみ集めを待たずに中身を手放す(画面の2倍の高さの板が曲ごとに残らないように)
    const toUrl=canvas=>new Promise(resolve=>{const done=url=>{try{canvas.width=0;canvas.height=0;}catch(e){}resolve(url);};try{canvas.toBlob(blob=>done(blob?URL.createObjectURL(blob):null),'image/png');}catch(e){done(null);}});
    const bake=async()=>{
      const w=host.clientWidth,h=host.clientHeight;
      if(!(w>0&&h>0))return;
      // ぼけた光なので画素密度は1.5倍まで(以前は画面の画素数そのまま)
      // 画質「標準」は1.25倍、「省電力」は1倍
      const cap=renderQualityStill==='STANDARD'?1.25:rhythmRenderQualityCap(renderQualityStill,1.5);
      const scale=Math.min(cap,Math.max(1,Number(window.devicePixelRatio)||1));
      // 出す物だけ焼く(2026-12-11 r1210-002 Android で落ちる件): 光だけなら粒を、粒が「少し」なら奥の粒を作らない。
      //   粒の板は画面の2倍の高さで、出さない分まで作ると GPU の置き場を無駄に使う
      const key=`${w}x${h}@${scale}/${stageBeamOn?1:0}${stageSparks}`;
      if(key===lastKey)return;
      lastKey=key;
      const canvasOf=(cw,ch)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(cw*scale));c.height=Math.max(1,Math.round(ch*scale));const g=c.getContext('2d');if(g)g.setTransform(scale,0,0,scale,0,0);return [c,g];};
      const bw=.38*w,bh=1.35*h;
      const beams=stageBeamOn?await Promise.all(RHYTHM_STAGE_BEAM_COLORS.map(color=>{const [c,g]=canvasOf(bw,bh);if(!g)return null;rhythmDrawStageBeam(g,0,0,bw,bh,0,color,1);return toUrl(c);})):[];
      const sparkWant=[stageSparks==='MANY',stageSparks!=='NONE'];
      const sparks=await Promise.all(RHYTHM_STAGE_SPARKS.map((layer,i)=>{
        if(!sparkWant[i])return '';
        const [c,g]=canvasOf(w,h*2);if(!g)return null;
        const sprite=rhythmStageSparkSprite(layer,scale),size=sprite.width/scale;
        for(const [px,py] of layer.dots)for(const k of [0,1])g.drawImage(sprite,px/100*w-size/2,py/100*h+k*h-size/2,size,size);
        return toUrl(c);
      }));
      const urls=[...beams,...sparks.filter((u,i)=>sparkWant[i])];
      if(!alive||urls.some(url=>!url)){urls.forEach(url=>{if(url)URL.revokeObjectURL(url);});return;}
      const old=made;made=urls;
      setStageImages({beams,sparks});
      // 差し替えた古い画像は、読み替えが終わったころに片付ける
      setTimeout(()=>old.forEach(url=>URL.revokeObjectURL(url)),1000);
    };
    bake();
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{clearTimeout(timer);timer=setTimeout(bake,150);}):null;
    if(observer)observer.observe(host);
    return()=>{alive=false;clearTimeout(timer);if(observer)observer.disconnect();setStageImages(null);made.forEach(url=>URL.revokeObjectURL(url));};
  },[stageFxOn,stageGl,renderQualityStill,stageBeamOn,stageSparks]);
  // WebGL 版のライブ背景を動かす。色の段と演出の有無は毎回の描画でここから読む(描き直しの輪を作り直さない)
  // live … 「ライブ」のとき、曲の拍(RHYTHM_SONG_BEATS)。曲の時刻は毎フレームの処理(tick)が stageClockRef へ書く
  // art … 背景の絵の濃さ(「おだやか」は薄め)。これも毎回の描画で読むので、演出の段階が変わっても背景を作り直さない(2026-09-27)。
  //   以前は段階(stageLevel)が変わるたびに WebGL を作り直していた。「重いときは演出を自動で控えめに」が働いた瞬間、
  //   ただでさえ重い端末でシェーダーの組み立てをやり直すことになっていた
  const stageGlLiveRef=useRef(null);stageGlLiveRef.current={tier:stageTierNow,fx:stageFxOn||stageLaserOn||stagePens!=='NONE',beam:stageBeamOn,sparks:stageSparks,laser:stageLaserOn,pens:stagePens,live:stageLevel==='LIVE'&&(stageLaserOn||stagePens!=='NONE'),art:stageLevel==='CALM'?.34:.5,grid:stageLevel==='LIVE'&&!tutorial?rhythmSongBeatGrid(song.songId):null};
  const stageClockRef=useRef(null);if(!stageClockRef.current)stageClockRef.current={t:null,at:0};
  useEffect(()=>{
    const canvas=stageGlRef.current,host=stageHostRef.current;
    if(!stageGl||!canvas||!host||typeof window==='undefined'||typeof document==='undefined')return undefined;
    const renderer=rhythmCreateStageGL(canvas);if(renderer){try{CRASH_HB.startStep('g');}catch(e){}} // 落ちた時の足あとの印(1曲に1回)
    if(!renderer){setStageGlLost(true);return undefined;}
    let alive=true,frame=0,last=-1e9,artAt=-1,artSettled=false,dirty=true,lastTier=-1,lastFx=null,lastArt=null,w=host.clientWidth,h=host.clientHeight;
    const start=performance.now();
    // 動きを減らす設定の端末では、CSS 版と同じくサーチライトと光の粒を出さない
    const reduce=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    // 画素密度は CSS 版の焼いた画像と同じ(1.5倍まで。画質「標準」は1.25倍、「省電力」は1倍)
    const cap=renderQualityStill==='STANDARD'?1.25:rhythmRenderQualityCap(renderQualityStill,1.5);
    const scale=Math.min(cap,Math.max(1,Number(window.devicePixelRatio)||1));
    if(stageArtSrc){const img=new Image();img.onload=()=>{if(!alive)return;const c=document.createElement('canvas');c.width=stageArtSize;c.height=stageArtSize;const g=c.getContext('2d');if(!g)return;try{g.drawImage(img,0,0,stageArtSize,stageArtSize);}catch(_){return;}if(renderer.setArt(c)){artAt=performance.now();dirty=true;}};img.src=stageArtSrc;}
    const onLost=event=>{if(event&&typeof event.preventDefault==='function')event.preventDefault();setStageGlLost(true);};
    canvas.addEventListener('webglcontextlost',onLost);
    // 大きさは変わったときだけ測る(毎フレーム測ると配置の計算をその場でさせてしまう)
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(()=>{w=host.clientWidth;h=host.clientHeight;dirty=true;}):null;
    if(observer)observer.observe(host);
    const loop=now=>{
      frame=requestAnimationFrame(loop);
      const live=stageGlLiveRef.current||{},fx=!!live.fx&&!reduce,tier=Number(live.tier)||0;
      const fullArt=Number(live.art)||.5;
      if(tier!==lastTier||fx!==lastFx||fullArt!==lastArt){lastTier=tier;lastFx=fx;lastArt=fullArt;dirty=true;}
      const fading=artAt>=0&&now-artAt<800;
      if(artAt>=0&&!fading&&!artSettled){artSettled=true;dirty=true;}
      if(!dirty&&!fx&&!fading)return;
      // 動きはゆっくりなので、1秒に30回まで(60Hz なら1回おき)
      if(!dirty&&now-last<28)return;
      if(!(w>0&&h>0))return;
      last=now;dirty=false;
      const artA=artAt<0?0:fullArt*rhythmStageEaseOut(Math.min(1,(now-artAt)/800));
      // 「ライブ」: 曲の時刻から拍を数える。止めている間(時刻が届かない間)は、最後の時刻から0.25秒先で止める
      let liveArg=null;
      if(live.live&&fx){
        const clock=stageClockRef.current,grid=live.grid,songMs=clock&&Number.isFinite(clock.t)?clock.t+Math.min(250,Math.max(0,now-clock.at)):null;
        if(grid&&songMs!==null){const beats=(songMs-rhythmBeatZeroAt(grid,songMs))/grid.beatMs,index=Math.floor(beats),since=(beats-index)*grid.beatMs,onBar=((index%grid.bar)+grid.bar)%grid.bar===0;
          liveArg={beats,bar:grid.bar,pulse:beats>=0?Math.exp(-since/(onBar?240:160))*(onBar?1:.6):0};}
        else liveArg={beats:(now-start)/500,bar:4,pulse:0};
      }
      renderer.draw({w,h,scale,timeMs:now-start,artA,fx,tier,live:liveArg,beam:live.beam!==false,sparks:live.sparks||'MANY',laser:live.laser!==false,pens:live.pens||'MANY'});
    };
    frame=requestAnimationFrame(loop);
    return()=>{alive=false;cancelAnimationFrame(frame);if(observer)observer.disconnect();canvas.removeEventListener('webglcontextlost',onLost);renderer.release();};
  },[stageGl,stageArtSrc,renderQualityStill,stageArtSize]);
  /* フルコンボ・オールマーベラスが続いているか(プロセカ・CHUNITHM のコンボ色)。「COMBO」の字の色で見せる。
     AM=ここまで全部MARVELOUS / FC=ここまでBAD・MISSなし / 空=切れた。設定で出さないこともできる */
  /* アシストモードでは称号が付かないので出さない(出すと「取れる」と思わせてしまう) *//* フルコンボ・オールマーベラスの印(comboStatus)は、コンボ数の部品(RhythmHudCombo)が hud から決める */
  // コンボ数の置き場所(2026-09-12・ユーザー指示)。座標は index.html の
  // [data-combo-pos="…"] が持つので、ここは名前をそのまま属性へ渡すだけ。
  const comboPosition=RHYTHM_COMBO_POSITIONS.includes(settings.comboPosition)?settings.comboPosition:'CENTER';
  // 横画面向けHUD配置(§6.2)で使う。曲名の折り返し行数(WebkitLineClamp)はインラインstyleで
  // 決めるためTailwindのlandscape:だけでは切り替えられず、ここだけJSの向き判定を使う。
  // ほかのHUDレイアウトの出し分けはTailwindのlandscape:バリアントで完結させ、判定・スコア・
  // runには一切触らない(§6.1)。
  // 自前で画面を回しているあいだも「横向き」として扱う(端末は縦のままなので
  // matchMedia だけでは縦と答える)。orientationIsLandscape がその両方を見ている。
  const [isLandscape,setIsLandscape]=useState(()=>orientationIsLandscape());
  // 判定の字・FAST/SLOW・コンボの数を板へ描く(30-rhythm-stage-canvas.jsx の RHYTHM_STAGE_HUD・2026-12-06 案B・台帳 r1205-070 追記3)。
  // 板の描き方が入のときだけ。字の絵は、見た目に効く設定が変わるたびに焼き直す(焼いているあいだ・焼けなかったときは前の描き方=DOM)。
  // stageHudOn … 板で描いているか。変わったら判定の字・コンボの部品が描き直され、DOM へ書く・書かないが切り替わる
  const [stageHudOn,setStageHudOn]=useState(false);
  // 刃: 判定の字とコンボの数を、専用の小さな板へ焼いておく(30-rhythm-hud-look.jsx の RHYTHM_HUD_INK)
  const setInkTick=useState(0)[1];   // 焼けたら字の部品を書き直す
  const inkKey=hudLook?JSON.stringify([rhythmFxPick(settings,'judgeSize'),settings.effectAmount,settings.lightweightMode===true,rhythmFxPick(settings,'judgeFlow'),rhythmFxPick(settings,'comboBounce'),settings.comboSize,isLandscape]):'';
  useEffect(()=>{if(!inkKey)return undefined;const light=settings.lightweightMode===true||settings.effectAmount==='MINIMAL',root=playAreaRef.current&&playAreaRef.current.closest('main');if(!root)return undefined;
    RHYTHM_HUD_INK.start({root,judgeScale:Number(rhythmJudgeScaleStyle(settings).scale)||.8,comboScaleOf:rhythmComboTierScale,judgePops:!light||rhythmFxPick(settings,'judgeFlow')==='ON',comboPops:!light||rhythmFxPick(settings,'comboBounce')==='ON'});
    RHYTHM_HUD_INK.redraw();setInkTick(n=>n+1);return()=>RHYTHM_HUD_INK.stop();},[inkKey]);
  const stageHudKey=!hudLook&&stageCanvas&&!eclipseCam?JSON.stringify([settings.effectAmount,settings.lightweightMode===true,settings.judgmentFx===true,rhythmFxAttrs(settings),comboPosition,settings.comboSize,settings.comboOpacity,isLandscape,renderQualityStill,!!skyChart]):'';
  useEffect(()=>{
    if(!stageHudKey)return undefined;
    let cancelled=false;setStageHudOn(false);
    const text=judgmentTextRef.current,area=playAreaRef.current;
    if(!text||!area||!text.parentElement)return undefined;
    const fx=settings,light=fx.lightweightMode===true||fx.effectAmount==='MINIMAL',onFast={...fx,fastSlowDisplay:true};
    RHYTHM_STAGE_HUD.prepare({area,display:text.parentElement,judgmentClass:text.className,smallClassFast:rhythmHudJudgmentFastSlowClass(onFast,'FAST'),smallClassSlow:rhythmHudJudgmentFastSlowClass(onFast,'SLOW'),
      judgePops:!light||rhythmFxPick(fx,'judgeFlow')==='ON',comboPops:!light||rhythmFxPick(fx,'comboBounce')==='ON',
      combo:{pos:comboPosition,wide:isLandscape,size:rhythmFiniteInRange(fx.comboSize,RHYTHM_COMBO_SIZE_MIN,RHYTHM_COMBO_SIZE_MAX,100)/100,opacity:rhythmFiniteInRange(fx.comboOpacity,RHYTHM_COMBO_OPACITY_MIN,RHYTHM_COMBO_OPACITY_MAX,100)/100,scaleOf:rhythmComboTierScale},
      dpr:noteCanvasMaxDprRef.current||2,lost:()=>{if(!cancelled)setStageHudOn(false);}})
      .then(ok=>{if(!cancelled&&ok)setStageHudOn(true);}).catch(()=>{});
    return()=>{cancelled=true;RHYTHM_STAGE_HUD.stop();};
  },[stageHudKey]);
  // 縦持ちで曲名(版の名前を含む)が長い曲は、上の帯の曲名を字を小さくして5行まで出す(3行では「short ver.」が「short…」で切れていた。320幅は4行でも足りない・2026-10-27)
  useEffect(()=>{
    if(typeof window==='undefined'||typeof window.matchMedia!=='function')return;
    const mql=window.matchMedia('(orientation: landscape)');
    const onChange=()=>setIsLandscape(orientationIsLandscape());
    onChange();
    // 自前で回したときは端末の向きが変わらないので matchMedia は鳴らない
    const unsubscribeRotation=RHYTHM_VIEW_ROTATION.subscribe(onChange);
    if(mql.addEventListener)mql.addEventListener('change',onChange);else mql.addListener?.(onChange);
    return()=>{
      unsubscribeRotation();
      if(mql.removeEventListener)mql.removeEventListener('change',onChange);else mql.removeListener?.(onChange);
    };
  },[]);
  // 横向きの道の幅(オプション・2026-09-27)。横向きのときだけ効き、縦向きは常にこれまでの幅(1)。
  // 見た目・判定・入力はどれも RHYTHM_ROAD_WIDTH を読むので、ここで入れた値で全部がそろう。
  // ★描き始めより前に効かせるため、組み立ての中でも入れる(何度入れても同じ値)。
  //   向きが変わったら、配置(レーンの切り抜き・判定ラインの左右・両サイドのマスモン)とレーンの SVG を作り直す
  const roadFactor=isLandscape?(RHYTHM_ROAD_WIDTHS[settings.roadWidth]||1):1;
  RHYTHM_ROAD_WIDTH.set(roadFactor);
  React.useLayoutEffect(()=>{
    RHYTHM_ROAD_WIDTH.set(roadFactor);
    const area=playAreaRef.current;
    if(area){rhythmLayoutPlayArea(area);if(typeof window!=='undefined'&&typeof window.rhythmLaneSvgRefresh==='function')window.rhythmLaneSvgRefresh();}
  },[roadFactor]);
  // 演奏画面を離れたら、これまでの幅へ戻す(曲えらびの見本などに持ち越さない)
  useEffect(()=>()=>{RHYTHM_ROAD_WIDTH.reset();RHYTHM_PROJECTION_CAMERA.reset();},[]);
  /* レーンカバーの形。高さは設定の%で、横はレーンの台形(rhythmProjectionScale)に沿って切り抜く。
     台形のふちは少し曲がっているので、8か所で折って近づける(外へ1%だけはみ出させて、ふちの隙間を作らない) */
  // 道の幅の倍率(roadFactor)が変わったときも作り直す(台形の幅が変わるため)
  const laneCoverStyle=useMemo(()=>{
    let percent=rhythmFiniteStep(settings.laneCover,RHYTHM_LANE_COVER_MIN,RHYTHM_LANE_COVER_MAX,RHYTHM_LANE_COVER_STEP,0);
    if(!(percent>0))return null;
    // HELL(空中のノーツがある譜面)では、空中の面の幅にも合わせて隠し、空中の判定線(と判定の文字)には届かないところで止める(2026-10-13)。
    // 空中の面の同じ高さの幅は、持ち上げ前の奥行き t を y = t − 持ち上げ(t) から探して決める
    const line=RHYTHM_JUDGMENT_LINE_Y.ratio,base=rhythmProjectionScale(line);
    const skyAt=y=>{if(!skyChart||!(base>0))return 0;let lo=0,hi=line;for(let k=0;k<18;k++){const m=(lo+hi)/2;if(m-rhythmSkyLiftRatio(m)<y)lo=m;else hi=m;}return rhythmProjectionScale(lo);};
    if(skyChart)percent=Math.min(percent,Math.max(0,(line-RHYTHM_SKY_LIFT.ratio)*100-8));
    if(!(percent>0))return null;
    const steps=8,left=[],right=[];
    for(let i=0;i<=steps;i++){const t=i/steps,y=t*percent/100,half=Math.min(50,50*Math.max(rhythmProjectionScale(y),skyAt(y))+1);left.push(`${(50-half).toFixed(2)}% ${(t*100).toFixed(2)}%`);right.unshift(`${(50+half).toFixed(2)}% ${(t*100).toFixed(2)}%`);}
    const clip=`polygon(${left.concat(right).join(',')})`;
    return {height:`${percent}%`,clipPath:clip,WebkitClipPath:clip};
  },[settings.laneCover,roadFactor,skyChart,isLandscape,skyLineTick]);
  /* ===== 経過時間の箱の置き場所(2026-09-25) =====
     縦持ちと「🔄 横」で回した横画面では、左上のスコア表示のすぐ下・レーンの左ふちへ寄せて置く。
     右上に置いていたころは、ラッキーゲージと自己ベスト比が加わって縦に伸び、右上のコンボ数と重なっていた
     (重なりを測る確認で見つかった)。左ならコンボ数・ライフ・ポーズ(どれも右)と離れ、自己ベスト比もスコアの近くになる。
     ★高さは曲名の折り返しで変わるので、左上の表示の下端を実測して決める。横はレーンの台形のふちから決める。
     ★縦持ち・横持ち・回した横画面のどれも同じ置き方にする */
  const hudLeftRef=useRef(null);
  // スコアの右隣へ置くのに要る幅。「0:24/2:24」に縮めた進みぐあいのバー(20px以上)を添えた1行が収まる幅。
  // 自己ベスト比は長いと末尾が「…」になるが、ふつうの点差(±99,999まで)は収まる
  const RHYTHM_CLOCK_SIDE_MIN_WIDTH=100;
  const [clockPlace,setClockPlace]=useState(null);
  // ★端末を横にした横画面も左へ置く。右上(ライフの下)のままだと、ゲージと自己ベスト比のぶん縦に伸びて、横持ちのコンボ数とレーンにかかった
  const clockOnLeft=true;
  useEffect(()=>{
    if(!clockOnLeft){setClockPlace(null);return;}
    let frame=0;
    const measure=()=>{
      const area=playAreaRef.current,hud=hudLeftRef.current;
      if(!area||!hud)return;
      const ar=RHYTHM_VIEW_ROTATION.rectOf(area),hr=RHYTHM_VIEW_ROTATION.rectOf(hud);
      if(!(ar&&hr&&ar.width>0&&ar.height>0))return;
      const laneLeftAt=y=>ar.width/2-ar.width/2*rhythmProjectionScale(Math.min(1,Math.max(0,y)/ar.height));
      /* ★スコア表示の右隣(レーンの左ふちまで)が空いていれば、そこへ置く(2026-09-26・ユーザー指示
         「残り時間の位置がモンスターとかぶってて気になる / もうちょい上のエリアが空いてるからそっちに移動して」)。
         横画面ではスコアの下に左上のマスモンが来るので重なっていた。縦画面は隙間が20px前後しかないので、今までどおりスコアの下 */
      const sideTop=Math.max(4,Math.round(hr.top-ar.top)),sideLeft=Math.round(hr.right-ar.left)+12;
      const sideWidth=Math.floor(laneLeftAt(sideTop+48)-10-sideLeft);
      if(sideWidth>=RHYTHM_CLOCK_SIDE_MIN_WIDTH){
        setClockPlace(prev=>prev&&prev.top===sideTop&&prev.left===sideLeft&&prev.width===sideWidth?prev:{top:sideTop,left:sideLeft,width:sideWidth});
        return;
      }
      // 鑑賞では時間の1行だけ(ゲージ・自己ベスト比は出ない)なので、その高さで道のふちを測る
      const top=Math.round(hr.bottom-ar.top+8),bottom=top+(listenMode?18:44);
      const right=Math.floor(laneLeftAt(bottom)-6);
      /* 鑑賞の横画面では、左上のマスモンの右から始める(2026-12-22)。幅が足りなければ進みのバーが縮む。
         演奏中は自己ベスト比の行が狭くなって末尾が切れるので、よけない(前と同じ)。
         マスモンは跳ねるので、動く前の場所(offset)で見る */
      const mon=isLandscape&&listenMode?sideMonsterRefs.current[0]:null;
      const left=mon&&mon.offsetWidth>0&&mon.offsetTop<bottom&&mon.offsetLeft+mon.offsetWidth/2<ar.width/2?Math.max(12,Math.min(right-60,mon.offsetLeft+mon.offsetWidth+2)):12;
      const width=Math.max(60,right-left);
      setClockPlace(prev=>prev&&prev.top===top&&prev.left===left&&prev.width===width?prev:{top,left,width});
    };
    measure();frame=requestAnimationFrame(measure);const later=setTimeout(measure,400);
    window.addEventListener('resize',measure);
    return()=>{cancelAnimationFrame(frame);clearTimeout(later);window.removeEventListener('resize',measure);};
  // roadFactor(道の幅の倍率)も入れる。向きが変わると台形の幅が変わるので、変わったあとにも測り直す(2026-10-07・向きを切り替えた直後に箱の幅が6〜11px古かった)
  // listenLook も入れる。鑑賞の「操作 隠す」で左上が大きな曲名からスコアへ替わるので、測り直す(2026-12-22・横向きで残り時間が左上のマスモンに重なっていた)。
  // isLandscape も入れる。道の幅が「ふつう」だと roadFactor が変わらず、「🔄 横」で回しても測り直さなかった
  },[clockOnLeft,song.songId,view.status,roadFactor,listenLook,listenMode,isLandscape]);
  /* 100コンボごとの大きな字(「500 COMBO」)の高さ(2026-12-22)。上から38%の決め打ちだと、低い横画面で判定の字に重なって、どちらも読めなかった。
     判定の字(空中のある譜面では、空中の判定の字も)の置き場所を測り、その上に収まる高さにする。38%より下げることはない(縦画面は前と同じ)。
     測るのは曲の始まり・向きや大きさが変わったときだけ。大きな字が出る瞬間には測らない(並べ直しを起こさない) */
  useEffect(()=>{
    const apply=()=>{const area=playAreaRef.current;if(!area||!(area.offsetHeight>0))return;
      const H=area.offsetHeight,own=isLandscape?64:84;let top=H*.38;
      area.querySelectorAll('[data-rhythm-judgment-display],[data-rhythm-sky-judgment-display]').forEach(el=>{
        const scale=parseFloat(getComputedStyle(el).scale)||1,bottom=el.offsetTop+el.offsetHeight;
        top=Math.min(top,bottom-Math.max(54,el.offsetHeight)*scale-(timingDisplay==='METER'?16*scale:0)-own-6);});
      area.style.setProperty('--mh-milestone-top',`${Math.round(Math.max(4,top))}px`);};
    apply();const later=setTimeout(apply,400);window.addEventListener('resize',apply);
    return()=>{clearTimeout(later);window.removeEventListener('resize',apply);};
  },[isLandscape,view.status,skyChart,skyLineTick,timingDisplay,settings.judgmentLineHeight,settings.fx]);
  /* 横持ちのライフゲージの長さの上限(2026-09-25)。ライフ表示を200%にすると、左はしのハートがレーンのふちに7pxほどかかっていた。
     横持ちの器は「🔄 横」で回したときも端末の幅(vw)と合わないので、CSSの vw では決められない。器の幅を測って上限を渡す。
     上限 = 器の幅×0.38 − 150px(ライフの行の右はしはポーズの手前、左はしはレーンの右ふち+8px。そこからハートと数字の幅を引いたもの) */
  useEffect(()=>{
    const box=lifeBoxRef.current;
    if(!box)return;
    if(!isLandscape){box.style.removeProperty('--mh-life-track-max');return;}
    const apply=()=>{const area=playAreaRef.current;const ar=area?RHYTHM_VIEW_ROTATION.rectOf(area):null;if(!(ar&&ar.width>0))return;box.style.setProperty('--mh-life-track-max',`${Math.max(60,Math.floor(ar.width*0.38-150))}px`);};
    apply();const later=setTimeout(apply,400);window.addEventListener('resize',apply);
    return()=>{clearTimeout(later);window.removeEventListener('resize',apply);};
  },[isLandscape,view.status]);
  const stopFrame=useCallback(()=>{if(frameRef.current!==null)cancelAnimationFrame(frameRef.current);frameRef.current=null;},[]);
  /* 判定の文字を RHYTHM_JUDGMENT_DISPLAY_MS で消す予約。地上と空中で別々に持つ(2026-10-11 社長「HELL確認したら空中判定(マーベラス)がでっぱなし」)。
     ★それまでは予約が1本で、地上の判定が来るたびに空中の文字の消える時刻まで先へ延びていた。地上のノーツが続くあいだ
       空中の文字が残り、bot で Sheriruth HELL 最長2.6秒・Grievous Lady HELL 最長4.7秒残っていた。地上の消え方は変えていない */
  const skyJudgmentTimerRef=useRef(null),skyJudgmentRevisionRef=useRef(0);
  const clearJudgmentTimer=useCallback(()=>{if(judgmentTimerRef.current!==null)clearTimeout(judgmentTimerRef.current);judgmentTimerRef.current=null;++judgmentRevisionRef.current;
    if(skyJudgmentTimerRef.current!==null)clearTimeout(skyJudgmentTimerRef.current);skyJudgmentTimerRef.current=null;++skyJudgmentRevisionRef.current;},[]);
  const scheduleJudgmentClear=useCallback((sky=false)=>{
    if(sky){if(skyJudgmentTimerRef.current!==null)clearTimeout(skyJudgmentTimerRef.current);const revision=++skyJudgmentRevisionRef.current;
      skyJudgmentTimerRef.current=setTimeout(()=>{if(revision!==skyJudgmentRevisionRef.current)return;skyJudgmentTimerRef.current=null;hudRef.current.set({skyLast:'',skyLastPrecise:false,skyFastSlow:''});},RHYTHM_JUDGMENT_DISPLAY_MS);return;}
    if(judgmentTimerRef.current!==null)clearTimeout(judgmentTimerRef.current);const revision=++judgmentRevisionRef.current;judgmentTimerRef.current=setTimeout(()=>{if(revision!==judgmentRevisionRef.current)return;judgmentTimerRef.current=null;hudRef.current.set({last:'',lastPrecise:false,fastSlow:''});},RHYTHM_JUDGMENT_DISPLAY_MS);},[]);
  // 能力の発動表示(「ミーア　元気！」)は短時間で消す。判定表示とは別のタイマーで持つ
  const clearAbilityTimer=useCallback(()=>{if(abilityTimerRef.current!==null)clearTimeout(abilityTimerRef.current);abilityTimerRef.current=null;++abilityRevisionRef.current;setAbilityFlash('');},[]);
  /* カウントダウンの後始末。disposeRun がこれを呼ぶので、必ず disposeRun より前で定義する。
     const は「使う場所より後ろ」に書くと初期化前アクセスで画面が真っ白になる */
  const clearCountdown=useCallback(()=>{
    if(countdownTimerRef.current){clearTimeout(countdownTimerRef.current);countdownTimerRef.current=null;}
    /* 待っている側(beginRun の await)へも必ず答えを返す。
       タイマーを消すだけだと次の step が走らず、Promise が解決されないまま残り、
       そのプレイぶんの beginRun がずっと止まったままになる(リスタートのたびに1つ増える) */
    if(countdownResolveRef.current){const resolve=countdownResolveRef.current;countdownResolveRef.current=null;resolve(false);}
    setCountdownStep(null);
  },[]);
  const scheduleAbilityClear=useCallback(()=>{if(abilityTimerRef.current!==null)clearTimeout(abilityTimerRef.current);const revision=++abilityRevisionRef.current;abilityTimerRef.current=setTimeout(()=>{if(revision!==abilityRevisionRef.current)return;abilityTimerRef.current=null;setAbilityFlash('');},RHYTHM_MONSTER_ABILITY_DISPLAY_MS);},[]);
  // プレイエリア・判定ライン・ノーツの箱の大きさは、画面が回転・リサイズされない限り変わらない。
// (ノーツは absolute の固定高さで、奥行きの拡大は子要素のtransformなので外側の高さに響かない)
// それなのに毎フレーム getBoundingClientRect を3回呼んでいたため、直前のフレームで数百個の
// ノーツへ書き込んだスタイルを、毎フレーム強制的に計算し直させていた。ノーツが増える譜面ほど重く、
// これが実機のカクつきの主因だった。測った結果を覚えておき、変わりうるときだけ測り直す。
const travelCacheRef=useRef(null);
// 測った寸法が「遊べる形」になっているか。
// 高さが0でないことだけを見ていたため、まだ組み上がっていない最中の値
// (Tailwindが効く前・絵の読み込み前・画面の回転中など)をそのまま覚えてしまい、
// ノーツが画面の外に置かれたまま固定されて、判定(MISS)だけが進む状態になっていた
// (2026-09-05・実機の指摘「初回起動時はよくこの状態になる」)。
// リスタートで直っていたのは、そのとき覚えた値を捨てていたからにすぎない。
const rhythmTravelLooksReady=(areaRect,lineRect)=>{
  if(!(areaRect.height>0&&areaRect.width>0))return false;
  // 画面より大きいプレイエリアは、まだ中身が積み上がっている最中。
  // (実測: レイアウトが効く前は 844pxの画面で 3352px になっていた)
  const viewportHeight=typeof window!=='undefined'&&window.innerHeight>0?window.innerHeight:0;
  if(viewportHeight>0&&areaRect.height>viewportHeight*1.5)return false;
  // 逆に、画面に対して極端に小さいプレイエリアも「まだ組み上がっていない」。
  // ノーツを canvas 1枚へ描くようにしてから(2026-09-07)、スタイルが効く前の崩れ方が
  // 「要素が縦に積み上がって大きくなる」から「中身が絶対配置だけになって潰れる」へ変わった。
  // (実測: 844pxの画面で 18px)。この値を遊べる形とみなすと、見えないノーツをMISSにして
  // ライフだけが減る――2026-09-05の不具合がそのまま裏返しの形で戻る
  if(viewportHeight>0&&areaRect.height<viewportHeight*0.25)return false;
  // 判定ラインに厚みが無いなら、まだ形が決まっていない。
  // 以前は「中心がエリアの中にあること」しか見ておらず、線が高さ0のまま
  // エリアの先頭に居る状態(スタイルが効く前)をそのまま通していた
  if(!(lineRect.height>0))return false;
  const lineCenter=lineRect.top+lineRect.height/2;
  if(!(lineCenter>=areaRect.top&&lineCenter<=areaRect.bottom))return false;
  // 判定ラインは下から12%の位置に置く。エリアの上半分に居るなら、
  // まだ置き場所が決まっていない(高さ0でなくても、位置だけ未確定のことがある)
  // ★上限(下から32%)まで上げても、ラインの中心はエリアの68%のあたりに残る。
  //   余裕を見て上半分を少しだけ入れたところで区切る
  if(!(lineCenter>areaRect.top+areaRect.height*0.45))return false;
  return true;
};
const measureTravel=useCallback(()=>{
  const cached=travelCacheRef.current;
  if(cached)return cached;
  const area=playAreaRef.current,line=judgmentLineRef.current;
  if(!area||!line)return null;
  RHYTHM_PERF.layoutRead();RHYTHM_PERF.layoutRead();RHYTHM_PERF.layoutRead();
  const areaRect=RHYTHM_VIEW_ROTATION.rectOf(area),lineRect=RHYTHM_VIEW_ROTATION.rectOf(line),noteHeight=RHYTHM_VIEW_ROTATION.rectOf(laneRefs.current.find(Boolean))?.height||20;
  const spawnY=-noteHeight+(settings.noteStartPosition/100)*areaRect.height*.2;
  const judgmentY=lineRect.top-areaRect.top+lineRect.height/2-noteHeight/2;
  // ready:false は「まだノーツを正しい場所へ置けない」。判定を進めてよいかの目印にも使う
  const ready=rhythmTravelLooksReady(areaRect,lineRect);
  // ★HOLD/SLIDEの追従は「判定ラインの高さ」でレーンを測る。
  //   ラインを動かせるようにしたので、決めうちの .88 ではなく**実測した位置**を渡す
  if(ready){const lineRatio=(lineRect.top-areaRect.top+lineRect.height/2)/areaRect.height,moved=Math.abs(lineRatio-RHYTHM_JUDGMENT_LINE_Y.ratio)>.002;
    RHYTHM_JUDGMENT_LINE_Y.set(lineRatio);if(moved)setSkyLineTick(n=>n+1);}
  // hitY … 判定ラインの下端。叩いたときの光の入れ物(bottom:var(--mh-judgment-line-bottom))と同じ高さ。canvas で光を描くときに使う
  const result={spawnY,judgmentY,travelPx:judgmentY-spawnY,playAreaHeight:areaRect.height,rect:areaRect,noteHeight,ready,hitY:lineRect.top+lineRect.height-areaRect.top};
  // 組み上がっていると確かめられたときだけ覚える。そうでなければ毎フレーム測り直し、
  // 整った瞬間から正しい位置で流れ始める(遊べない状態のまま固定されない)
  if(ready)travelCacheRef.current=result;
  return result;
},[settings.noteStartPosition,settings.judgmentLineHeight]);
// --- 判定ラインの「幅」を描く ---
// 上下のふちがGOOD(前後0.17秒)の端、内側の明るいところがMARVELOUS(前後0.055秒)。
// 何ピクセルになるかはノーツ速度(travelMs)と画面の高さで変わるので、実測から毎回出す。
// 書き込むのは「前と違うときだけ」。位置が変わらないフレームでは何もしないので、
// 毎フレームの塗り直しは増えない。判定・スコアには一切関与しない見た目だけの処理。
const updateJudgmentBand=useCallback((travel,travelMs)=>{
  const el=judgmentBandRef.current;
  if(!el)return;
  const layout=travel&&travel.ready?rhythmJudgmentBandLayout(travel,travelMs):null;
  if(!layout){
    if(el._rhythmBandKey!=='off'){el.style.opacity='0';el._rhythmBandKey='off';}
    return;
  }
  const top=Math.round(layout.top),height=Math.round(layout.height);
  const centerPercent=Math.max(4,Math.min(96,layout.centerRatio*100));
  const key=`${top}/${height}/${centerPercent.toFixed(1)}`;
  if(el._rhythmBandKey===key)return;
  el._rhythmBandKey=key;
  const near=(centerPercent*.55).toFixed(1),far=(centerPercent+(100-centerPercent)*.45).toFixed(1);
  el.style.top=`${top}px`;
  el.style.height=`${height}px`;
  el.style.opacity='1';
  el.style.background='linear-gradient(180deg,rgba(103,232,249,0) 0%,'
    +`rgba(103,232,249,.10) ${near}%,`
    +`rgba(217,70,239,.17) ${centerPercent.toFixed(1)}%,`
    +`rgba(103,232,249,.10) ${far}%,`
    +'rgba(103,232,249,0) 100%)';
  const core=el.querySelector('[data-rhythm-judgment-core]');
  if(core){
    core.style.top=`${Math.round(layout.marvelousTop-layout.top)}px`;
    core.style.height=`${Math.max(2,Math.round(layout.marvelousBottom-layout.marvelousTop))}px`;
  }
},[]);
// 覚えている寸法が今も正しいか。プレイエリアの大きさが変わったら捨てて測り直す。
// 絵の読み込みが終わった・画面が回った・セーフエリアが確定した、はどれも resize を
// 起こさないことがあるので、window の resize だけでは取りこぼす。
useEffect(()=>{
  const area=playAreaRef.current;
  if(!area||typeof ResizeObserver==='undefined')return;
  // 監視するだけでDOMは書き換えないので、自分の変化で自分がまた呼ばれる心配はない
  const observer=new ResizeObserver(()=>{travelCacheRef.current=null;});
  observer.observe(area);
  return ()=>observer.disconnect();
},[]);
// 画面の大きさが変わったら測り直す。設定(開始位置・ノーツサイズ)を変えたときと、
// プレイの状態が切り替わった直後も、いったん捨てて測り直す。
useEffect(()=>{
  travelCacheRef.current=null;
  if(typeof window==='undefined')return;
  const invalidate=()=>{travelCacheRef.current=null;};
  window.addEventListener('resize',invalidate);
  window.addEventListener('orientationchange',invalidate);
  return ()=>{window.removeEventListener('resize',invalidate);window.removeEventListener('orientationchange',invalidate);};
},[settings.noteStartPosition,settings.noteSize,settings.judgmentLineHeight,view.status]);
// 判定ラインを合わせる「設定する段階」は曲を流さないので、上の測り直しを自分で回す。
// 地上の線・空中の線を動かすたびに測り、空中の線と受付の帯を新しい位置へ描き直す(2026-10-14)
const lineAdjustSetting=!!(lineAdjust&&lineAdjust.phase==='set');
useEffect(()=>{
  if(!lineAdjustSetting||typeof requestAnimationFrame==='undefined')return;
  let alive=true;
  const id=requestAnimationFrame(()=>{if(!alive)return;travelCacheRef.current=null;measureTravel();});
  return ()=>{alive=false;cancelAnimationFrame(id);};
},[lineAdjustSetting,settings.judgmentLineHeight,measureTravel]);
  // ===== 刻み(2026-10-17 社長の決定「刻みもノーツとして数える」・docs/playbot/reports/2026-10-17/combo-tick-v2/PLAN.md) =====
  // 指の処理(evaluateComboTicks)がノーツに数えた「押さえて通った刻み(_rhythmComboOk)」「外れて通った刻み(_rhythmComboDrop)」のうち、
  // まだ入れていない分を入れる。通った刻み = JUST MARVELOUS(run.tickJust・コンボ+1)、外れた刻み = MISS(run.tickMiss・コンボが切れる)。
  // 刻みの MISS でもライフは減らさない。いたずら(ゴースト血統)のあいだは、刻みの MISS でもコンボが切れない(社長の決定)。
  // judgment を渡すと押し終わりの清算: まだ通っていない残りの刻みを、GOOD 以上なら取った・BAD/MISS なら落としたとして片付ける
  // (押さえずに終わった帯・指の処理を通らない入力でも、刻みの数が必ずそろう)。
  // 判定の数(run.counts)・遊んだ記録・端末の記録には入れない(社長の決定「遊んだ記録・週次の学習・異変の報告には刻みを入れない」)
  const bareScoreArgs=run=>({tickRules:!!run.tickRules,tickJust:run.tickJust,nodeLoss:Number(run.nodeLoss)||0,tickTotal:run.tickTotal??(run.tickTotal=rhythmComboTickTotal(run.notes)),totalNotes:chart.totalNotes,maxScore:difficulty.maxScore});
  const tickScoreOf=run=>Math.floor(rhythmCalculateScoreTicks({judgments:run.counts,maxCombo:run.maxCombo,totalNotes:chart.totalNotes,maxScore:difficulty.maxScore,tickJust:run.tickJust-(Number(run.nodeLoss)||0),tickTotal:run.tickTotal??(run.tickTotal=rhythmComboTickTotal(run.notes))})*(assistOn?RHYTHM_ASSIST_SCORE_RATE:1));
  const comboTicksRef=useRef(null);
  comboTicksRef.current=(note,judgment=null)=>{
    const run=runRef.current,ticks=note&&note._rhythmComboTicks;
    if(!run||!run.tickRules||!Array.isArray(ticks)||!ticks.length)return 0;
    const okNow=()=>Number(note._rhythmComboOk)||0,dropNow=()=>Number(note._rhythmComboDrop)||0;
    // 曲の鑑賞では、外れて通った刻みも通ったとして数える(2026-11-28 台帳 r1126-100 追記1 社長「鑑賞でかくついたときにコンボが切れた。鑑賞なのに切れるのおかしい」)。
    // 自動の手はコマごとに帯をなぞるので、コマが大きく飛ぶと帯から外れて見えることがある。鑑賞の成績はどこにも残さない(今までどおり)
    if(lineAdjustRef.current&&lineAdjustRef.current.listen){const d=dropNow();if(d>0){note._rhythmComboOk=okNow()+d;note._rhythmComboDrop=0;}if(judgment)judgment='MARVELOUS';}
    if(judgment){const rest=ticks.length-okNow()-dropNow();if(rest>0){if(run.bare&&note._rhythmBareJ)rhythmDungeonBareRest(run.bare,rest,judgment,note._rhythmBareJ,rhythmNoteIsNodeBand(note));if(judgment==='BAD'||judgment==='MISS')note._rhythmComboDrop=dropNow()+rest;else note._rhythmComboOk=okNow()+rest;
      // CHAIN SLIDE: 清算した残りの節も、帯の判定と同じ段階で数える
      if(rhythmNoteIsNodeBand(note))for(let i=0;i<rest;i++)rhythmNodeGradePush(note,judgment==='BAD'||judgment==='MISS'?'MISS':judgment);}note._rhythmComboIdx=ticks.length;}
    // CHAIN SLIDE(r1209-017): 通った節の段階を読む。MARVELOUS より下の段は点を少し減らし(run.nodeLoss・ノーツの点の割合と同じ)、
    // 押さえている最中なら、節ごとに判定の文字を出し、タップ音のセットの終わりの音(end)を段階で鳴らす。押し終わりの清算では出さない(帯の判定が出る)
    {const grades=note._rhythmNodeGrades;let seen=Number(note._rhythmNodeGradesSeen)||0;
      if(Array.isArray(grades)&&seen<grades.length){let shown=null;
        for(;seen<grades.length;seen++){let g=grades[seen];if(lineAdjustRef.current&&lineAdjustRef.current.listen&&g==='MISS')g='MARVELOUS';
          if(g!=='MISS'){const rate=RHYTHM_JUDGMENTS.find(item=>item.id===g)?.scoreRate;run.nodeLoss=(Number(run.nodeLoss)||0)+(1-(Number.isFinite(rate)?rate:1));
            /* 称号のため(社長「節も判定に入れる」): MARVELOUS より下・GREAT 以下だった節を数える */if(g!=='MARVELOUS'){run.nodeBelowMarv=(Number(run.nodeBelowMarv)||0)+1;hudRef.current.set({nodeCap:true});}if(g==='GREAT'||g==='GOOD')run.nodeBelowExc=(Number(run.nodeBelowExc)||0)+1;}
          /* 白いノーツの判定の数(2026-12-10 社長「普通に他と同じ判定の1つ」)。結果の判定の表に足して出し、記録・ランキングへは nodeJudgments として別に足す(judgments の意味は変えない) */{const nc=run.nodeCounts||(run.nodeCounts=Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,0])));if(Object.prototype.hasOwnProperty.call(nc,g))nc[g]++;}
          shown=g;if(!judgment&&g!=='MISS')try{RHYTHM_NOTE_SE_RUNTIME.playClear(g);}catch{}}
        note._rhythmNodeGradesSeen=seen;
        if(!judgment&&shown){hudRef.current.set({last:shown,lastPrecise:false,fastSlow:'',lastDeltaMs:null});scheduleJudgmentClear(false);
          if(RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.pop(false);else if(judgmentTextRef.current)rhythmRestartAnimations([{el:judgmentTextRef.current,attr:'rhythmJudgmentPop'}]);}}}
    const ok=okNow()-(Number(note._rhythmComboSeenOk)||0),drop=dropNow()-(Number(note._rhythmComboSeenDrop)||0);
    if(!(ok>0)&&!(drop>0))return 0;
    note._rhythmComboSeenOk=okNow();note._rhythmComboSeenDrop=dropNow();
    // 同じコマに両方あるときは、落としてから通った順(外れて戻った)として数える
    if(run.bare)rhythmDungeonBareTicks(run.bare,ok,drop,drop>0&&rhythmItazuraKeepsCombo(run.abilities,'MISS',run.audio?.songTimeMs?.()??0));if(drop>0){run.tickMiss+=drop;if(run.tickRules)hudRef.current.set({tickBroken:true});if(!(run.combo>0&&rhythmItazuraKeepsCombo(run.abilities,'MISS',run.audio?.songTimeMs?.()??0)))run.combo=0;}
    if(ok>0){run.tickJust+=ok;run.combo+=ok;run.maxCombo=Math.max(run.maxCombo,run.combo);}
    if(!judgment){
      // 押さえている間はここでスコアと表示を書く(押し終わりは判定の処理がまとめて書く)
      if(!run.lifeDepleted)run.score=tickScoreOf(run)-run.scoreOffset;
      const score=run.lifeDepleted?run.lockedScore:run.score;
      hudRef.current.set({score,combo:run.combo});
      const coarseKey=`${rhythmComboTier(run.combo)}|${Math.floor(run.combo/RHYTHM_COMBO_MILESTONE_STEP)}|${rhythmLifeState(run.life)==='down'?'down':'up'}`;
      if(coarseKey!==run._viewCoarseKey){run._viewCoarseKey=coarseKey;setView(v=>({...v,score,combo:run.combo,maxCombo:run.maxCombo}));}
    }
    return ok;
  };
  const applyJudgment=useCallback((note,judgment,deltaMs)=>{const _judgeT0=RHYTHM_PERF.enabled&&typeof performance!=='undefined'?performance.now():0;const run=runRef.current;if(!run||run.finished||run.paused||note.done)return;RHYTHM_FRAME_DIAG.did('h');const bareRaw=judgment;/* ビートダンジョンの「判定の幅 ＋」: 出た判定を1段上げる(MISS は上げない) */{const dg=dungeonRef.current;if(dg&&dg.judgeLift>0&&typeof rhythmDungeonLiftJudgment==='function')judgment=rhythmDungeonLiftJudgment(judgment,dg.judgeLift);/* 違う遊びの「盾」(強化・装備): MISS を決まった回数だけ GOOD に */if(dg&&dg.shield>0&&judgment==='MISS'&&(run.dgShieldUsed||0)<dg.shield){run.dgShieldUsed=(run.dgShieldUsed||0)+1;judgment='GOOD';if(typeof rhythmDungeonShowPop==='function')rhythmDungeonShowPop(dungeonPopRef.current,'盾 MISS → GOOD','guard');}}/* 曲の鑑賞では、自動の手がいつも時刻どおりに取った扱いにする(2026-11-28 r1126-100 追記1)。自動の手はコマが来たときに押すので、
   かくついて1コマが長いと押すのが遅れ、判定の窓を外れて MISS・BAD になりコンボが切れていた。鑑賞の成績はランキングにも自己ベストにも入れない(今までどおり) */
if(lineAdjustRef.current&&lineAdjustRef.current.listen){deltaMs=0;judgment='MARVELOUS';}
if(run.bare)note._rhythmBareJ=bareRaw;/* 素の数え: 残りの刻みは持ち上げる前の判定でも清算する */
comboTicksRef.current(note,judgment);
// 必死(ユグドラシル血統の能力)のあいだは、GREAT・EXCELLENTをMARVELOUSとして数える(判定だけをここで置き換える。
// ずれは変えないので、ジャストのMARVELOUSになるのは本当にぴったりだったときだけ。2026-10-06 ユーザー指示)
if(rhythmHisshiUpgrades(run.abilities,judgment,run.audio?.songTimeMs?.()??0))judgment='MARVELOUS';
{const jd=RHYTHM_PLAY_WATCH.jd;if(jd!==null&&jd.length<480)jd.push(note.index,RHYTHM_PLAY_WATCH_CODES[judgment]??5);}/* 観戦: 見られているあいだだけ、判定を1件ためる */
RHYTHM_INPUT_REC.event(judgment==='MISS'?'miss':'hit',{note:note.index,j:judgment,dt:typeof deltaMs==='number'&&Number.isFinite(deltaMs)?Math.round(deltaMs):null,key:note.activePointerId,sky:rhythmNoteIsSky(note)});
if(note.activePointerId!==null){if(note.activePointerId!==-1)run.activePointers.delete(note.activePointerId);note.activePointerId=null;}note.releasedAtMs=null;rhythmFloatingNoteRemove(note);note.done=true;note._rhythmFinalJudgment=judgment;if(note._mhCharge&&chargeHitRef.current)chargeHitRef.current(note,judgment);note._rhythmDeltaMs=typeof deltaMs==='number'&&Number.isFinite(deltaMs)?deltaMs:null;
// MARVELOUSの中でも、とくにぴったり(±20ms)だったか。**見た目にしか使わない**(2026-09-12)。
// 判定の名前・スコア・コンボ・ライフ・判定数・FAST/SLOWの数え方には一切入れないので、
// run にも result にも残さない。judgmentTimingOffsetMs を通したあとのズレを見ている
const preciseHit=rhythmJudgmentIsPrecise(judgment,deltaMs);
// タイミング合わせのときだけ、叩いたずれをそのまま貯める(2026-09-13・ユーザー指示
// 「普通に実際の画面を使ってやればいい / そこで判定も合わせて出して調整するのが1番合う」)。
// ★判定・スコア・コンボ・ライフ・判定数・FAST/SLOWの数え方には一切入れない。貯めるだけ。
// ★MISSは入れない(叩けていないので、そのずれは意味を持たない)。
if(calibrating&&judgment!=='MISS'&&typeof deltaMs==='number'&&Number.isFinite(deltaMs)){if(!Array.isArray(run.deltas))run.deltas=[];run.deltas.push(deltaMs);}if(!calibrating&&note&&note.type==='TAP'&&judgment!=='MISS')RHYTHM_TIMING_DIAG.bias(deltaMs);
// HOLD / SLIDE を最後まで取れた・FLICKが成立したときは、そこで音と光を返す。
// TAPは指を置いた時点で音が鳴っているので対象にしない。
// (実機で「フリックが成功したのか分かりづらい」「取れた手ごたえがほしい」という報告があった)
const clearedGesture=judgment!=='MISS'&&(note.type==='HOLD'||rhythmNoteIsSlide(note)||note._rhythmOriginalType==='FLICK');
if(clearedGesture){
  // フリック(終点フリックを含む)は「シュッ」、ホールド・スライドの終わりは終わりの音。どちらも判定で鳴らし分ける(2026-09-27)
  if(note._rhythmOriginalType==='FLICK'||note.type==='FLICK'||note.endFlick)RHYTHM_NOTE_SE_RUNTIME.playFlick(judgment);
  else RHYTHM_NOTE_SE_RUNTIME.playClear(judgment);
  // 光は演出量の設定に従う(MINIMAL・軽量モードでは出さない)。音は設定に関わらず鳴らす
  if(!settings.lightweightMode&&!rhythmEffectAtMost(settings.effectAmount,'LIGHT'))note._rhythmClearAt=run.audio?.songTimeMs?.()??0;
}
// --- 取れたノーツを判定ラインで弾けさせる(2026-09-05「画面演出はあまりかわってない」への対応) ---
// 要素は使い回すので、押すたびにDOMは増えない。動くのは transform と opacity だけ。
// モンスターノーツは1曲に最大4回しか来ないので、光を大きく長くして特別扱いにする。
// ★モンスターノーツかどうかは、演出量のブロックの外で1回だけ出す。
//   振動はここへまとめる(演出量で強さが変わっていた。振動は専用の設定の管轄)。
const monsterHit=judgment!=='MISS'&&!!monsterForNote(note);
// 犯人さがし(monAbSet)で、このモンスターノーツで止める物。monAbOff('hop') が真ならその演出を出さない
const monAb=monsterHit&&monAbSet?monAbSet[(run.monAbCount=(run.monAbCount||0)+1)-1]||'':'';
const monAbOff=name=>monAb===name||monAb==='all';
if(judgment!=='MISS'){
  if(monsterHit&&!monAbOff('se')){RHYTHM_NOTE_SE_RUNTIME.playMonster();RHYTHM_FRAME_DIAG.cue('se');}
  // 空中のノーツ(試作)は、ふだんの音に「きらっ」を重ねる(空中のノーツがある譜面だけ)
  if(rhythmNoteSkyHeight(note)>0)RHYTHM_NOTE_SE_RUNTIME.playSky(judgment);
  if(!settings.lightweightMode&&settings.effectAmount!=='MINIMAL'){
    const area=playAreaRef.current;
    // 光の位置と幅はノーツと同じ投影から、**判定ラインの高さ**で出す(実測した比。ノーツの中心がラインに来たときと同じ値)。
    // ★2026-09-27 まで 1(=演奏の枠の下端)で出していた。道はラインの高さで枠の約8割に細くなるので、
    //   外側のレーンほど光が外へずれて広がり、道の外まではみ出していた(コマ送りで見つけた)
    const lineY=RHYTHM_JUDGMENT_LINE_Y.ratio;
    const span=rhythmNoteIsSlide(note)
      ?rhythmProjectSlideSpan(rhythmReleaseLane(note),note,lineY,run.audio?.songTimeMs?.()??note.timeMs)
      :rhythmNoteVisualSpan(note,note.lane,lineY,run.audio?.songTimeMs?.()??note.timeMs);
    // 流し直す印はここで集めて、最後にまとめて1回のレイアウトで付け直す
    // (箇所ごとに void offsetWidth を書くと、その回数ぶんページ全体のレイアウトが走る)。
    const restarts=[];
    // モンスターノーツの演出の強さ(2026-09-13・ユーザー依頼「軽量化バージョンもほしい」)。
    //   NORMAL … 粒2.1倍 ＋ 画面全体の光 ＋ そのマスモンが大きく跳ねる
    //   LIGHT  … 画面全体の光をやめる(いちばん重いのが全画面の描き直し)。粒と跳ねは残す
    //   OFF    … 粒もふつうのノーツと同じにし、跳ねもやめる
    // ★どの段でも音・能力名・振動は残す。取れたことが分からなくなるのがいちばん困る。
    const monsterEffect=RHYTHM_MONSTER_EFFECT_LEVELS.includes(settings.monsterNoteEffect)?settings.monsterNoteEffect:DEFAULT_RHYTHM_SETTINGS.monsterNoteEffect;
    // ★段の名前を並べて比べず、必ず順位(rhythmMonsterEffectAtMost)で見る。
    //   2026-09-13、ここが `monsterEffect!=='OFF'` のままだったため、あとから足した
    //   いちばん軽い段「最小」(NONE)が素通りし、**「少なめ」より重い光**が出ていた
    //   (踏んだ瞬間に 900ms・幅1.5倍・粒2.1倍の金色の光。ふつうのノーツは340ms)。
    //   ユーザー報告「設定を最小にしても固まるときがある / 踏んだときに起こる何かが原因」。
    const bigMonsterEffect=monsterHit&&!rhythmMonsterEffectAtMost(monsterEffect,'OFF')&&!monAbOff('spark');
    // フリックを取ったときは、払った向きへ炎の羽を吹き上げる(2026-09-27 に炎の筋、2026-09-28 に炎の羽へ・参考動画)。
    // 終点フリック(ホールド・スライドの最後で払う)も上向きの炎を出す(2026-09-28・ユーザー指示)
    const flickHit=rhythmNoteVisualType(note)==='FLICK'?(rhythmFlickDir(note)||'up'):(note.endFlick?'up':'');
    // ホールド・スライドを押し切ったときは、光を大きめにして手ごたえを出す(2026-09-27・参考動画)
    // 空中のノーツ(試作)は、空中の判定ラインの上で空中専用の弾け方にする
    // 設定 fx の「判定ラインで弾ける光」「画面のフラッシュ」で「なし」「出さない」を選んだときは出さない(おまかせはこれまでどおり・2026-11-01)
    const hitEffect=rhythmFxOn(settings,'burst',true)?rhythmSpawnHitEffect(area,{centerRatio:span.center,widthRatio:span.width,judgment,monster:bigMonsterEffect,precise:preciseHit,defer:true,flick:flickHit,finish:rhythmNoteHasBody(note),skyHeight:rhythmNoteEffectHeight(note,eclipse),tone:rhythmHitLightTone(note)}):null;
    if(hitEffect)restarts.push(hitEffect);
    if(monsterHit&&monsterEffect==='NORMAL'&&!monAbOff('spark')&&screenFlashRef.current&&rhythmFxOn(settings,'flash',true))restarts.push({el:screenFlashRef.current,attr:'rhythmFlash'});
    // そのマスモンが両サイドで大きく跳ねる(どのマスモンの番だったかが分かるように)
    // ★いちばん軽い段(NONE)では、このかたまりを丸ごと飛ばす
    //   (2026-09-13・ユーザー指摘「マスモンの表示より踏んだときの挙動だと思うんだけど」)。
    //   跳ねないのに phase を書き換えてアニメを切り替え、700msのタイマーまで張っていた。
    //   踏んだその瞬間にスタイルの計算が走るので、跳ねを出さない段では何もしないのが正しい。
    if(monsterHit&&!rhythmMonsterEffectAtMost(monsterEffect,'NONE')&&!monAbOff('hop')){
      const slot=rhythmNoteMonsterSlot(note),el=slot?sideMonsterRefs.current[slot-1]:null;
      if(el){
        // 「少なめ」では跳ねない(跳ねはそのマスモンの周りを描き直すため)
        if(!rhythmMonsterEffectAtMost(monsterEffect,'OFF'))restarts.push({el,attr:'rhythmSideHit'});
        // 出番が済んだので、このあとの待機は最初のぴょんぴょんとは別の動き(ゆらゆら)にする
        el.dataset.rhythmSidePhase='done';
        // 歓声(700ms)が終わったら印を外す。外さないと !important の指定が残り続けて
        // そのマスモンが曲の終わりまで止まったままになる(2026-09-05に出した不具合)
        // 続けて取ったときは、前のタイマーを消して張り直す(前のタイマーが、2回目の動きを途中で止めていた)
        clearTimeout(el._mhCheerTimer);el._mhCheerTimer=setTimeout(()=>{if(String(el.dataset.rhythmSideHit||'').startsWith('1'))el.dataset.rhythmSideHit='0';},RHYTHM_SIDE_CHEER_MS);/* 印は「1」と「1--b」を交互に使う(rhythmRestartAnimations)。「1」だけを見ていて、取った子が曲の終わりまで止まっていた(2026-12-22) */
      }
    }
    // 判定文字を一度だけ弾ませる
    const skyHit=rhythmNoteIsSky(note);
    const judgmentText=skyHit?skyJudgmentTextRef.current:judgmentTextRef.current;
    if(RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.pop(skyHit);else if(judgmentText)restarts.push({el:judgmentText,attr:'rhythmJudgmentPop'});
    // 判定の演出(オプション「判定の演出」)。GREAT 以上のとき、文字の後ろで光をはじけさせる。
    // 色の印は React を通さずここで直接付ける(弾ませ直すのと同じ瞬間にそろえるため)
    const burst=skyHit?skyJudgmentBurstRef.current:judgmentBurstRef.current;
    if(burst&&settingsLiveRef.current.judgmentFx===true&&(judgment==='GREAT'||judgment==='EXCELLENT'||judgment==='MARVELOUS')){burst.dataset.judgment=judgment;burst.dataset.judgmentPrecise=preciseHit?'1':'';restarts.push({el:burst,attr:'rhythmBurst'});}
    // コンボ数も1つ増えるたびに弾ませる(プロセカのように数字が跳ねる)
    const comboText=comboRef.current;
    if(RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.comboPop();else if(comboText)restarts.push({el:comboText,attr:'rhythmComboPop'});
    // ここで1回だけレイアウトを読む。集めた印をまとめて付け直す
    rhythmRestartAnimations(restarts);
  }else{
    // 演出量「最小」・軽量モードのとき。設定 fx で「出す」(弾ける光は大・標準・小も)を選んだ項目だけは動かす(2026-11-01 社長「自分で選んだ項目は選んだとおり」)。
    // 弾ける光のおまかせは、これまでどおり「押したときの光」の「いつも出す」で決まる
    const extra=[];
    if(rhythmFxOn(settings,'burst',rhythmTapLightOnly(settings))){
    // 設定「押したときの光」が「いつも出す」で、演出量「最小」・軽量モードのとき(2026-10-15・社長「演出量を最小にしても、フリックとかのタップ時の光は出る設定がほしい」)。
    // 判定ラインで弾ける光(rhythmSpawnHitEffect)だけを出す。判定文字・コンボ数の弾み・画面のフラッシュ・マスモンの跳ねは「最小」のまま止めておく。
    // モンスターノーツもふつうの大きさの光にする(900ms の大きな光は出さない)。判定・スコアには触らない
    const area=playAreaRef.current,lineY=RHYTHM_JUDGMENT_LINE_Y.ratio,nowMs=run.audio?.songTimeMs?.()??note.timeMs;
    const span=rhythmNoteIsSlide(note)?rhythmProjectSlideSpan(rhythmReleaseLane(note),note,lineY,nowMs):rhythmNoteVisualSpan(note,note.lane,lineY,nowMs);
    const flickHit=rhythmNoteVisualType(note)==='FLICK'?(rhythmFlickDir(note)||'up'):(note.endFlick?'up':'');
    const hitEffect=rhythmSpawnHitEffect(area,{centerRatio:span.center,widthRatio:span.width,judgment,monster:false,precise:preciseHit,defer:true,flick:flickHit,finish:rhythmNoteHasBody(note),skyHeight:rhythmNoteEffectHeight(note,eclipse),tone:rhythmHitLightTone(note)});
    if(hitEffect)extra.push(hitEffect);}
    if(monsterHit&&screenFlashRef.current&&rhythmFxPick(settings,'flash')==='ON')extra.push({el:screenFlashRef.current,attr:'rhythmFlash'});
    if(rhythmFxPick(settings,'judgeFlow')==='ON'){if(RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.pop(rhythmNoteIsSky(note));else{const text=rhythmNoteIsSky(note)?skyJudgmentTextRef.current:judgmentTextRef.current;if(text)extra.push({el:text,attr:'rhythmJudgmentPop'});}}
    if(rhythmFxPick(settings,'comboBounce')==='ON'){if(RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.comboPop();else if(comboRef.current)extra.push({el:comboRef.current,attr:'rhythmComboPop'});}
    if(extra.length)rhythmRestartAnimations(extra);
  }
}
// ★振動は「タップ時の振動」の管轄。モンスターノーツだけ強めにする(指でも違いが分かるように)。
//   それまでは演出量のブロックの中で tap(26) を呼んだうえ、ここでも tap() を呼んでいて、
//   モンスターノーツでは**2回**走っていた。しかも演出量を下げると強さが変わっていた。
if(settings.vibrationEnabled&&judgment!=='MISS')RHYTHM_HAPTICS.tap(monsterHit?26:12);const nextCombo=rhythmComboAfter(run.combo,judgment);let keptCombo=nextCombo;
/* いたずら(ゴースト血統の能力)のあいだは、BAD・MISSでもコンボが切れない(判定の数・スコアはふつうどおり。ライフは能力の計算で減らない)。
   アシストのコンボガードより先に見るので、いたずらで守れたときはガードを使わない */
if(nextCombo===0&&run.combo>0&&rhythmItazuraKeepsCombo(run.abilities,judgment,run.audio?.songTimeMs?.()??0))keptCombo=run.combo;
/* アシストモードのコンボガード(アワーノーツの「コンボ継続のアシスト」)。BAD・MISSで切れそうなコンボを、
   ガードが残っていれば代わりに受け止める。判定の数・ライフの減り方はふだんどおりで、コンボ数だけが続く。
   ガードは最大3つ。コンボをつないだ判定20回で1つたまり、最近ガードを使った(崩れている)ときは8回でたまる */
if(assistOn){const guard=run.assistGuard??RHYTHM_ASSIST_GUARD_MAX;run._assistJudged=(run._assistJudged||0)+1;
  if(keptCombo===0&&nextCombo===0&&run.combo>0&&(judgment==='BAD'||judgment==='MISS')&&guard>0){run.assistGuard=guard-1;run.assistGuarded=(run.assistGuarded||0)+1;run._assistLastGuardAt=run._assistJudged;run._assistStreak=0;keptCombo=run.combo;}
  else if(nextCombo>0){run.assistGuard=guard;run._assistStreak=(run._assistStreak||0)+1;const struggling=run._assistLastGuardAt!=null&&run._assistJudged-run._assistLastGuardAt<40;if(guard<RHYTHM_ASSIST_GUARD_MAX&&run._assistStreak>=(struggling?RHYTHM_ASSIST_GUARD_RECHARGE_STRUGGLING:RHYTHM_ASSIST_GUARD_RECHARGE)){run.assistGuard=guard+1;run._assistStreak=0;}}
  else{run.assistGuard=guard;run._assistStreak=0;}}
/* ラッキーラッシュ。うまく叩くほどゲージがたまり、満タンで抽選。RUSH中は2倍でたまり、当たりやすい。
   ★スコア・判定・コンボ・ライフには一切触らない。点数(ラッキーpt)は曲の終わりのおまけにだけ使う */
if(luckOn){const luckNow=run.audio?.songTimeMs?.()??0;const rushActive=run.luckRushUntil!=null&&luckNow<run.luckRushUntil;
  run.luckGauge=(run.luckGauge||0)+(RHYTHM_LUCK_GAIN[judgment]||0)*(rushActive?2:1);
  if(run.luckGauge>=RHYTHM_LUCK_GAUGE_MAX){run.luckGauge=0;const draw=rhythmLuckDraw(rushActive,Math.random());run.luckPoints=(run.luckPoints||0)+draw.points;run.luckDraws=(run.luckDraws||0)+1;
    if(draw.win){run.luckRushUntil=(rushActive?run.luckRushUntil:luckNow)+draw.rushMs;if(!rushActive)run.luckRushCount=(run.luckRushCount||0)+1;setLuckyRush(true);showLuckyBanner(rushActive?'RUSH 延長!':'LUCKY RUSH!!','rush');}
    else showLuckyBanner(`+${draw.points}pt`,'small');}
  const gaugeEl=luckGaugeRef.current;if(gaugeEl){const ratio=Math.min(1,run.luckGauge/RHYTHM_LUCK_GAUGE_MAX);gaugeEl.style.transform=`scaleX(${ratio.toFixed(3)})`;}
  const ptEl=luckPointsRef.current;if(ptEl&&ptEl._mhLuck!==run.luckPoints){ptEl._mhLuck=run.luckPoints||0;rhythmSetText(ptEl,`${run.luckPoints||0}pt`);}}
/* コンボの節目(オプション「コンボの節目」)。100のくぎりに届いた瞬間だけ、コンボ数のまわりに金の光の輪を広げる
   (「100 COMBO」の大きな数字は、もとからある演出 comboMilestone が出す)。コンボガードで数が据え置きのとき(増えていないとき)は出さない */
if(settingsLiveRef.current.comboMilestoneFx===true&&!settings.lightweightMode&&settings.effectAmount!=='MINIMAL'&&keptCombo>run.combo&&keptCombo>=RHYTHM_COMBO_MILESTONE_STEP&&keptCombo%RHYTHM_COMBO_MILESTONE_STEP===0){const el=comboRingRef.current;if(el)rhythmRestartAnimations([{el,attr:'rhythmRing'}]);}
/* コンボの節目の光(r1205-066 ③-2)。50・100・200…に届いた瞬間、道の左右のふちを光が奥へ駆け上がる(ノーツの canvas に描く・軽量・演出量「最小」では出ない) */
if(keptCombo>run.combo&&(keptCombo===50||(keptCombo>=RHYTHM_COMBO_MILESTONE_STEP&&keptCombo%RHYTHM_COMBO_MILESTONE_STEP===0))&&!settings.lightweightMode&&settings.effectAmount!=='MINIMAL'&&canvasNotes)RHYTHM_CANVAS_RENDERER.pushEdgeRun('combo');
run.combo=keptCombo;run.maxCombo=Math.max(run.maxCombo,keptCombo);run.counts[judgment]++;if(preciseHit)run.precise++;const side=judgment==='MISS'?null:rhythmFastSlow(deltaMs);if(side)run[side.toLowerCase()]++;/* くせの案内は EXCELLENT 以下のずれだけで決める(MARVELOUS のずれはくせと言えない・2026-12-10 点検 #4)。見た目だけ・保存しない */if(side&&judgment!=='MARVELOUS'){if(side==='FAST')run.fastLow=(Number(run.fastLow)||0)+1;else run.slowLow=(Number(run.slowLow)||0)+1;}const songTimeMs=run.audio?.songTimeMs?.()??0;
/* 最後のノーツを取りきった瞬間、BAD・MISS・落とした刻みが無ければ演奏画面の上へ「FULL COMBO」の帯を出す(曲の終わりを待たない)。
   判定・スコア・保存には触らない。称号の決め方はリザルトと同じ rhythmResultAchievements。アシスト・練習・タイミング合わせ・判定ラインの調整では出さない */
if(!run.fullComboBandShown&&!assistOn&&!tutorial&&!calibrating&&!lineAdjustRef.current&&chart.totalNotes>0&&RHYTHM_JUDGMENT_IDS.reduce((sum,id)=>sum+(Number(run.counts[id])||0),0)>=chart.totalNotes){run.fullComboBandShown=true;
  const ach=rhythmResultAchievements(run.counts,chart.totalNotes,run.tickRules?run.tickMiss:0,{marv:run.nodeBelowMarv,exc:run.nodeBelowExc});resultVoiceRef.current.prepare(rhythmCelebrateTierOf(ach));/* ビートクエストの番の演奏では、帯も締めの光も出さない(すぐ戦いへ戻る)。1曲通すビートラッシュでは出す */const bandMode=questShortRef.current?'off':rhythmFullComboBandMode(settingsLiveRef.current||settings);const bandEl=fullComboBandRef.current;
  if(bandEl&&bandMode!=='off'&&(ach.fullCombo||ach.allExcellent||ach.allMarvelous)){const tier=ach.allMarvelous?'am':ach.allExcellent?'ae':'fc';const label=bandEl.querySelector('[data-rhythm-fullcombo-title]');if(label)label.textContent=tier==='am'?'ALL MARVELOUS':tier==='ae'?'ALL EXCELLENT':'FULL COMBO';
    bandEl.dataset.tier=tier;bandEl.dataset.mode=bandMode;bandEl.hidden=false;bandEl.dataset.on='1';run.fullComboBandAt=performance.now();
    /* 締めの光(③-2): 最後の1打で判定線が幅いっぱいに光り、ふちを大きな光が奥へ駆け上がる */
    if(canvasNotes&&!settings.lightweightMode)RHYTHM_CANVAS_RENDERER.pushEdgeRun(tier);}}
// ライフ変化は能力(無敵・我慢)を通してから反映する。判定・コンボ・スコアそのものは変えない(§4.2)
// 練習ではライフを減らさない。途中で倒れると、まだ習っていないノーツまで届かなくなる
// lifeBefore … 減ったことを知らせる演出のためだけに控える(2026-09-12)。計算には使わない
/* ビートダンジョンの素の数え(装備・強化を除いた点)。本体の判定・点・ライフには触らない */
if(run.bare)rhythmDungeonBareJudge(run.bare,bareRaw,{abilities:run.abilities,songTimeMs,scoreNow:()=>rhythmDungeonBareScore(run.bare,bareScoreArgs(run))});
const lifeBefore=run.life;
run.life=(tutorial||calibrating)?RHYTHM_LIFE_MAX:rhythmLifeAfterWithMonsterAbilities(run.life,judgment,run.abilities,songTimeMs);
/* ビートダンジョン: 減りに倍率を掛ける(最大ライフ+200・点数×2)。増えるときは掛けない */
if(!tutorial&&!calibrating&&dungeonRef.current&&typeof rhythmDungeonScaleLife==='function')run.life=rhythmDungeonScaleLife(lifeBefore,run.life,dungeonRef.current.damageScale,dungeonRef.current.noHeal===true);
/* 違う遊び(段4): 癒やしの MARVELOUS・吸い取り・なぞり回復・ボスの吸い取り。回復なしの階は戻さない */
if(!tutorial&&!calibrating&&dungeonRef.current&&typeof rhythmDungeonPlayGain==='function'){const dg=dungeonRef.current;const chainDone=rhythmNoteIsNodeBand(note)&&judgment!=='MISS'&&!(Array.isArray(note._rhythmNodeGrades)&&note._rhythmNodeGrades.includes('MISS'));const lifeBeforeGain=run.life;const g=rhythmDungeonPlayGain(dg,run,judgment,chainDone);if(g>0&&dg.noHeal!==true)run.life=Math.min(RHYTHM_LIFE_MAX,run.life+g);else if(g<0)run.life=Math.max(0,run.life+g);/* 2026-12-17 社長「コンボ数でライフ回復とか能力の効果出てない」: 回復は効いていたが見えなかった。働いたら札を出し、戻ったぶんを数える(数字は変えない・39-rhythm-dungeon-effects.jsx) */if(g>0&&typeof rhythmDungeonGainReasons==='function'){const why=rhythmDungeonGainReasons(dg,run,judgment,chainDone);const healScale=Number(dg.healScale)>0?Number(dg.healScale):1;const real=Math.round((run.life-lifeBeforeGain)/healScale);if(real>0)run.dgHealed=(run.dgHealed||0)+real;if(why.length&&typeof rhythmDungeonShowPop==='function')rhythmDungeonShowPop(dungeonPopRef.current,dg.noHeal===true?`${why[0].label}(呪いで回復なし)`:real>0?`ライフ +${real} ${why.map(w=>w.label).join('・')}`:`${why[0].label}(ライフ満タン)`,dg.noHeal===true?'none':'heal');}}
/* ビートクエスト(2026-12-11 段1): ライフはパーティの体力に置きかえる。叩くとマスモンが攻撃し、守るノーツを落とすと傷(39-beat-quest.jsx) */
if(!tutorial&&!calibrating&&dungeonRef.current&&dungeonRef.current.quest&&typeof beatQuestOnJudge==='function'){const q=dungeonRef.current.quest;run.life=beatQuestOnJudge(q.cfg,q.live,note,judgment,Number.isFinite(Number(note.timeMs))?Number(note.timeMs):songTimeMs);/* ターン制(r1213-001 追記8): 叩くたびに後ろの戦いの画面へ光と小さなダメージを出す(39-beat-quest-battle.jsx) */if(q.turn&&typeof beatQuestTurnOnJudge==='function')beatQuestTurnOnJudge(q,judgment,preciseHit);}
let revived=false,abilityFlash=null;
// 根性ストックを持ったままライフが0になったら、その場で自動的にライフ50へ復活する(§4.4)
const stockRevive=rhythmConsumeKonjoStock(run.abilities,run.life);
if(stockRevive.revived){run.life=stockRevive.life;run.abilities=stockRevive.state;revived=true;abilityFlash={monster:run.konjoOwnerName||'',ability:RHYTHM_MONSTER_ABILITIES.KONJO.name};}
/* 違う遊びの「不屈」(ダンジョンの強化): ライフが0になったら1度だけ3割で立ち上がる */
if(!revived&&!tutorial&&!calibrating&&run.life<=0&&dungeonRef.current&&dungeonRef.current.revive===true&&!run.dgRevived){run.dgRevived=true;run.life=Math.round(RHYTHM_LIFE_MAX*.3);revived=true;if(typeof rhythmDungeonShowPop==='function')rhythmDungeonShowPop(dungeonPopRef.current,'不屈 ライフ3割で立ち上がった','heal');}
// モンスターノーツはGREAT以上で能力が出る(§3.4)。判定窓は専用に甘くしない
const monster=monsterForNote(note);
// モンスターノーツの前後のコマを実機の記録に残す(2026-10-16)。カットインの絵がもう用意できていたか(dec)も控える
if(monster){const ci=cutInOn?cutInRefs.current[rhythmNoteMonsterSlot(note)-1]:null,img=ci&&ci.querySelector('img');RHYTHM_FRAME_DIAG.mark(songTimeMs,judgment,{ly:monLayersOn?1:0,st:monSteadyOn?1:0,ci:cutInOn?1:0,dec:img?(img.complete&&img.naturalWidth>0?1:0):-1,lw:settings.lightweightMode?1:0,fx:String(settings.effectAmount||'').slice(0,3),...(monAbSet?{ab:monAb||'-'}:{})});}
if(monster&&monster.ability&&rhythmMonsterAbilityTriggers(judgment)){
  const activated=rhythmActivateMonsterAbility({ability:monster.ability,state:run.abilities,life:run.life,songTimeMs});
  run.abilities=activated.state;run.life=activated.life;
  if(activated.revived)revived=true;
  if(monster.ability.id==='KONJO'&&Number(activated.state?.konjoStock)>0)run.konjoOwnerName=monster.name;
  if(activated.applied){
    abilityFlash={monster:monster.name,ability:monster.ability.name};
    // どのマスモンの能力が効いているかを覚えておく(両サイドの表示で光らせるため)。
    // 判定・スコア・ライフには一切関係しない、見た目だけの控え。
    const slot=rhythmNoteMonsterSlot(note);
    run.abilityOwners=run.abilityOwners||{};
    if(!monAbOff('ring')){if(monster.ability.id==='MUTEKI'||monster.ability.id==='GAMAN'||monster.ability.id==='HISSHI'||monster.ability.id==='ITAZURA')run.abilityOwners[monster.ability.id]=slot;
    if(monster.ability.id==='KONJO'&&Number(activated.state?.konjoStock)>0)run.abilityOwners.KONJO=slot;}
    // 元気のように一瞬で終わる能力は、少しのあいだだけ光らせる
    if(!monAbOff('ring')){run.abilityFlashSlot=slot;
    run.abilityFlashUntilMs=songTimeMs+RHYTHM_SIDE_MONSTER_FLASH_MS;}
    // 能力が出た回数をマスモンごとに数える(リザルトに出す子を、ノーツを取れた子から選ぶため。見た目だけ・保存しない)
    run.abilityCounts=run.abilityCounts||[];
    if(slot>=1)run.abilityCounts[slot-1]=(Number(run.abilityCounts[slot-1])||0)+1;
    // カットインを1回だけ走らせる(見た目だけ。判定・スコア・ライフには触らない)
    if(cutInOn&&!monAbOff('cutin')){const cutIn=cutInRefs.current[slot-1];if(cutIn){RHYTHM_FRAME_DIAG.cue('cutin');rhythmRestartAnimations([{el:cutIn,attr:'rhythmCutinPlay'}]);}}
  }
}
const calculatedScore=run.tickRules?tickScoreOf(run):Math.floor(rhythmCalculateScore({judgments:run.counts,maxCombo:run.maxCombo,totalNotes:chart.totalNotes,maxScore:difficulty.maxScore})*(assistOn?RHYTHM_ASSIST_SCORE_RATE:1));if(!run.lifeDepleted)run.score=calculatedScore-run.scoreOffset;if(!run.lifeDepleted&&run.life===0){run.lifeDepleted=true;run.lockedScore=run.score;/* ライブログの「1番崩れた」の候補を、最後にDOWNした判定までにするための時刻(見た目だけ・保存しない) */run.liveLogDownMs=Number(note.timeMs)||0;}
// DOWN中に根性で蘇生したら、**その蘇生ノーツ自身は加算せず次のノーツから** 加算を再開する。
// DOWN中に止まっていたぶんを遡って足さないよう、そのぶんを差し引く量として持つ(§4.4)
if(revived&&run.lifeDepleted&&run.life>0){run.scoreOffset=rhythmScoreOffsetAfterRevive(calculatedScore,run.lockedScore);run.score=run.lockedScore;run.lifeDepleted=false;}
// ===== ライフの変化を目で分かるようにする(2026-09-12・ユーザー指示) =====
// 「ライフ変動や0になったときとか気付きにくい」。バーの数字が小さく動くだけでは気づけないので、
// 減ったその場でHUDを揺らし、減った量を数字で一瞬出す。書くのは data 属性と文字だけで、
// 判定・スコア・ライフの計算には一切関わらない。
// ★根性で蘇生した直後は「増えた」側になるので、減ったときだけ出す(lifeDelta<0)。
const lifeDelta=run.life-lifeBefore;
if(lifeDelta<0){
  // ここも印の付け直しなので、レイアウトの読み取りは1回にまとめる(rhythmRestartAnimations)。
  // 箇所ごとに void offsetWidth を書くと、その回数ぶんページ全体のレイアウトが走る。
  const lifeRestarts=[];
  const lifeBox=lifeBoxRef.current;
  if(lifeBox)lifeRestarts.push({el:lifeBox,attr:'rhythmLifeHit'});
  const lifeDamage=lifeDamageRef.current;
  /* ビートダンジョンは減り・戻りに倍率が掛かり端数が出るので、出すときだけ整数にする(中の値は変えない) */if(lifeDamage){rhythmSetText(lifeDamage,String(Math.min(-1,Math.round(lifeDelta))));lifeRestarts.push({el:lifeDamage,attr:'rhythmLifeDamageShow'});}
  rhythmRestartAnimations(lifeRestarts);
}
// 0になった瞬間だけ、大きく1度だけ知らせる(蘇生して戻った場合はここを通らない)
if(run.life===0&&lifeBefore>0)setLifeDownCount(count=>count+1);
// ★能力名の大きな表示は、いちばん軽い段(NONE)では出さない(2026-09-13)。
//   効いていることは左上のバッジと音・振動で分かる。能力そのものは当然かかる
const showAbilityFlash=!!abilityFlash&&!rhythmMonsterEffectAtMost(settings.monsterNoteEffect,'NONE')&&!monAbOff('flash');
const score=run.lifeDepleted?run.lockedScore:run.score,lastDeltaMs=judgment!=='MISS'&&typeof deltaMs==='number'&&Number.isFinite(deltaMs)?deltaMs:null;
// 判定ごとの表示(スコアの札・コンボ数・判定の文字・ライフの数字)は hud を書き換えるだけ(その4つの部品だけが作り直される)。
// 演奏画面全体(setView)は、コンボの段・100のくぎり・ライフの状態が変わったときと、能力が出たときだけ作り直す
/* 観戦: 判定の文字を同じにするための印(1=ぴったり 2=SLOW 4=FAST)。印のある判定だけ、ノーツ番号と印を並べてためる。見られていなければ null で何もしない */{const jx=RHYTHM_PLAY_WATCH.jx;if(jx!==null&&jx.length<480){const mk=(preciseHit?1:0)+(side==='SLOW'?2:side==='FAST'?4:0);if(mk)jx.push(note.index,mk);}}
hudRef.current.set(rhythmNoteIsSky(note)?{score,combo:run.combo,skyLast:judgment,skyLastPrecise:preciseHit,skyFastSlow:side||'',skyDeltaMs:lastDeltaMs,counts:{...run.counts},life:run.life}
  :{score,combo:run.combo,last:judgment,lastPrecise:preciseHit,fastSlow:side||'',lastDeltaMs,counts:{...run.counts},life:run.life});
// ライフは「DOWN(0)かどうか」だけを見る。演奏画面全体がライフで変えるのは DOWN の赤いふちだけで、
// 危険・注意などの段はライフの部品(RhythmHudLife)が hud から自分で描き直す。段まで見ると、元気で回復して段が変わった瞬間
// (=モンスターノーツを取った瞬間)に演奏画面全体を作り直していた(2026-10-15 社長「元気で回復したらまだかくついてる」)
const coarseKey=`${rhythmComboTier(run.combo)}|${Math.floor(run.combo/RHYTHM_COMBO_MILESTONE_STEP)}|${rhythmLifeState(run.life)==='down'?'down':'up'}`;
if(showAbilityFlash){RHYTHM_FRAME_DIAG.cue('flash');setAbilityFlash(`${abilityFlash.ability}！`);}
if(coarseKey!==run._viewCoarseKey){run._viewCoarseKey=coarseKey;setView(v=>({...v,score,combo:run.combo,maxCombo:run.maxCombo,last:judgment,lastPrecise:preciseHit,fastSlow:side||'',counts:{...run.counts},fast:run.fast,slow:run.slow,precise:run.precise,life:run.life,lastDeltaMs}));}scheduleJudgmentClear(rhythmNoteIsSky(note));
/* 自己ベスト比(beatmania IIDX のペースメーカー)。「自己ベストを曲のここまでの割合で割り戻した点」との差。
   前の記録が無い曲・練習・タイミング合わせでは出さない。★見た目だけで、スコアにも記録にも入れない */
const paceEl=paceRef.current;
if(paceEl&&settings.paceDisplay!==false&&!tutorial&&!calibrating&&Number(run.startBestScore)>0&&chart.totalNotes>0){const judged=RHYTHM_JUDGMENT_IDS.reduce((sum,id)=>sum+(Number(run.counts[id])||0),0);const diff=Math.round(rhythmScoreForBest(difficulty.id,score,run.maxCombo,run.lifeDepleted!==true)-Number(run.startBestScore)*judged/chart.totalNotes);paceEl.hidden=false;paceEl.dataset.pace=diff>=0?'up':'down';rhythmSetText(paceEl,`ベスト比 ${diff>=0?'+':'−'}${Math.abs(diff).toLocaleString()}`);}
// 叩いた場所の判定(オプション「叩いた場所に判定」・2026-09-29・参考動画から)。判定ラインのそのレーンの少し上に小さく出す。
// 位置は叩いたときの光と同じ投影(判定ラインの高さ)。見た目だけで、判定・スコアには触らない
if(settings.judgmentAtTap===true&&judgment!=='MISS'&&!calibrating&&!(lineAdjustRef.current&&lineAdjustRef.current.listen)){const lineY=RHYTHM_JUDGMENT_LINE_Y.ratio,nowMs=run.audio?.songTimeMs?.()??note.timeMs;
  const span=rhythmNoteIsSlide(note)?rhythmProjectSlideSpan(rhythmReleaseLane(note),note,lineY,nowMs):rhythmNoteVisualSpan(note,note.lane,lineY,nowMs);
  rhythmSpawnTapJudgment(playAreaRef.current,{centerRatio:span&&span.center,judgment,side:rhythmFastSlow(deltaMs),skyHeight:rhythmNoteEffectHeight(note,eclipse)});}
/* ずれメーター(osu! のヒットエラーメーター)。直近12回のずれを目盛りに並べ、古いものほど薄くする。
   目盛りの幅は BAD の窓(±185ms)。判定には一切関わらない */
if(settings.timingDisplay==='METER'&&judgment!=='MISS'&&typeof deltaMs==='number'&&Number.isFinite(deltaMs)){const ticks=meterTicksRef.current;if(ticks.length){const slot=(run._meterSlot=((run._meterSlot??-1)+1)%ticks.length);const range=RHYTHM_JUDGMENTS.find(item=>item.id==='BAD')?.windowMs||185;const tick=ticks[slot];if(tick){tick.style.left=`${(50+Math.max(-1,Math.min(1,deltaMs/range))*50).toFixed(2)}%`;tick.dataset.judgment=judgment;}ticks.forEach((el,i)=>{if(!el)return;const age=(slot-i+ticks.length)%ticks.length;el.style.opacity=el.dataset.judgment?String(Math.max(.12,1-age/ticks.length).toFixed(2)):'0';});}}if(showAbilityFlash)scheduleAbilityClear();if(_judgeT0)RHYTHM_PERF.judge(performance.now()-_judgeT0,!!monster);},[chart.totalNotes,difficulty.maxScore,scheduleAbilityClear,scheduleJudgmentClear,settings.vibrationEnabled,settings.monsterNoteEffect,settings.paceDisplay,settings.timingDisplay,tutorial,calibrating,assistOn,luckOn,showLuckyBanner,cutInOn,eclipse]);
  const finish=useCallback(()=>{const run=runRef.current;if(!run||run.finished||run.paused)return;run.finished=true;rhythmSongPlaySignal(false,song.songId);stopFrame();RHYTHM_NOTE_SE_RUNTIME.holdStopAll();RHYTHM_GESTURE_RUNTIME.clear();run.activePointers.clear();run.activeTouchInputs?.clear();run.outsideStartInputs?.clear();if(dungeonRef.current&&dungeonRef.current.quest&&dungeonRef.current.quest.turn&&!dungeonRef.current.quest.rush&&typeof beatQuestCarrySong==='function'&&beatQuestCarrySong(run.audio))run.audioCarried=true;else run.audio?.stop();
    // 判定ラインを合わせる「試す段階」は、曲の終わりで結果へ行かず、最初から流し直す(終わりは「止めて設定に戻る」「保存して戻る」「やめる」だけ。2026-10-14)
    if(lineAdjustRef.current){lineAdjustRef.current.onLoop?.();return;}
    /* 失敗かどうかは下の failed と同じ決め方。コンボボーナスはクリアした時だけ(rhythmComboBonusOf) */const bareScore=run.lifeDepleted?run.lockedScore:run.score,comboBonus=tutorial||calibrating||assistOn?0:rhythmComboBonusOf(difficulty.id,run.maxCombo,run.lifeDepleted!==true),score=bareScore+comboBonus;const achievements=rhythmResultAchievements(run.counts,chart.totalNotes,run.tickRules?run.tickMiss:0,{marv:run.nodeBelowMarv,exc:run.nodeBelowExc});/* アシストモードでは FULL COMBO 等の称号を付けない(アワーノーツと同じ) */if(assistOn){achievements.fullCombo=false;achievements.allExcellent=false;achievements.allMarvelous=false;}
    // ===== クリアか失敗か(2026-09-12・ユーザー指示「終了後にクリアか失敗かもわかるようにして」) =====
    // 失敗＝ライフが0になったまま曲を終えた(不可逆のDOWN)こと。根性で蘇生して0を脱していれば
    // run.lifeDepleted は false に戻っているので、そのときはクリア扱いになる。
    // 練習(tutorial)とタイミング合わせ(calibrating)はライフを減らさないので必ずクリア。
    const failed=!tutorial&&!calibrating&&run.lifeDepleted===true;
    // ビートPは正常に最後まで到達した公開プレイだけ。期間判定は rhythmEventPointAwardAt 側に残す
    // (開催中は通常どおり、非開催中はその1/5。2026-09-24・ユーザー指示)。
    // finishは先頭で run.finished=true にするため、再描画・画面遷移で同じ結果を二重付与しない。
    // みんなで対戦は、ライブに参加した人数ぶん多くもらえる(1人ふえるごとに+50%。2026-10-02・ユーザー指示)
    const multiScale=multi&&Number.isFinite(Number(multiRewardScale))&&Number(multiRewardScale)>1?Number(multiRewardScale):1;
    const scaleForMulti=award=>award&&multiScale>1?{...award,multiScale,amount:Math.floor(award.amount*multiScale+1e-9)}:award;
    const eventPointAward=(!debugPlay&&!tutorial&&!calibrating&&!assistOn
      &&typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS?.rhythmEventPoints===true
      &&typeof rhythmEventPointAwardAt==='function')
      // 曲の長さ(曲えらびに出ている長さと同じもの)を渡し、2分を超えたぶんの補正を掛ける(2026-09-28)
      ?scaleForMulti(rhythmEventPointAwardAt(Date.now(),song.songId,bareScore,Number(song.playDurationMs)||Number(rawChart&&rawChart.durationMs)||0)):null;
    // タイミング合わせのときは、貯めたずれから「判定タイミング調整」に入れる値を出す。
    // 助走(はじめの数回)は数に入れない。外れ値の落とし方・刻みは rhythmCalibrationOffsetFromTaps が持つ
    const calibration=calibrating
      ? rhythmCalibrationOffsetFromTaps((Array.isArray(run.deltas)?run.deltas:[]).slice(RHYTHM_CALIBRATION_WARMUP_COUNT))
      : null;
    /* 白いノーツ(CHAIN SLIDE)の判定の数。白いノーツのある譜面だけ nodeJudgments として足す(judgments はノーツだけのまま・2026-12-10 社長「表示は合計、記録は別に足す」) */const nodeBandNotes=run.tickRules?run.notes.filter(rhythmNoteIsNodeBand):[];const nodeTotal=nodeBandNotes.length?rhythmComboTickTotal(nodeBandNotes):0;const nodeJudgments=nodeTotal>0?Object.fromEntries(RHYTHM_JUDGMENT_IDS.map(id=>[id,Math.max(0,Number(run.nodeCounts?.[id])||0)])):null;
    /* 刻みの数え方のときは、刻みの数・取った数・落とした数と、物差しの版(scoreVersion 2)を足す。judgments・precise はノーツだけ(刻みは入れない) */const result={score,...(comboBonus>0?{comboBonus}:{}),judgments:{...run.counts},...(dungeonRef.current&&dungeonRef.current.quest&&dungeonRef.current.quest.turn?{questNotes:run.notes.map(n=>({lane:n.lane,type:n.type,j:n._rhythmFinalJudgment||'MISS'}))}:{}),...(nodeJudgments?{nodeJudgments}:{}),maxCombo:run.maxCombo,...(run.tickRules?{scoreVersion:2,tickTotal:run.tickTotal??rhythmComboTickTotal(run.notes),tickJust:run.tickJust,tickMiss:run.tickMiss}:{}),fast:run.fast,slow:run.slow,precise:run.precise,cleared:!failed,...(calibration?{calibration}:{}),...achievements,...(assistOn?{assist:true}:{}),...(dungeonRef.current?{dungeonEndLife:Math.max(0,Number(run.life)||0),...(run.dgRevived?{dungeonRevived:true}:{}),...(run.dgShieldUsed?{dungeonShieldUsed:run.dgShieldUsed}:{}),...(dungeonBuddyShareRef.current>0?{dungeonBuddyShare:dungeonBuddyShareRef.current}:{}),/* 素の数え(装備・強化を除いた点)。数えない階はわけだけ */...(run.bare?{dungeonBare:rhythmDungeonBareResult(run.bare,bareScoreArgs(run),{tickMiss:run.tickMiss,nodeBelow:{marv:run.nodeBelowMarv,exc:run.nodeBelowExc},nodeJudgments:nodeJudgments||null,scoreVersion:run.tickRules?2:1})}:run.bareOff&&run.bareOff!=='on'?{dungeonBareOff:run.bareOff}:{})}:{})};
    /* アシストモードのプレイは自己ベスト・ランキングに残さない(受け取る側が result.assist を見て保存しない)。
       ここでも自己ベストを混ぜない(NEW RECORD を出さない) */
    /* ビートダンジョンも自己ベストに入れない(39-rhythm-dungeon.jsx・CLAUDE.md ⑦)ので、NEW RECORD を出さない */const noBest=assistOn||!!dungeonRef.current;/* 素の点がいつものベスト(見せている高い方)を越えたか。結果の画面の札だけに使う */if(result.dungeonBare)result.dungeonBareNew=result.dungeonBare.score>(Number(run.startBestScore)||0);const isNewRecord=!noBest&&score>run.startBestScore;const merged=noBest?normalizeRhythmBestRecord(run.startBest):mergeRhythmBestRecord(run.startBest,result);
    // 遊んだ記録を送る(待たない・失敗しても何もしない)。デバッグ・練習・タイミング合わせ・アシストモードは送らない
    if(!debugPlay&&!tutorial&&!calibrating&&!assistOn)rhythmPlayLogSend({song,difficulty,rawChart,notes:run.notes,settings,mirror:mirrorOn,cleared:!failed});
    // フレンドの「最近」に曲名だけ残す(56-assistant-life-friend・2026-11-08 社長。公開中の曲だけ・スコアなどは残さない)
    if(!debugPlay&&!tutorial&&!calibrating&&typeof assistantLifeFriendNoteActivity==='function'&&typeof RHYTHM_DEMO_SONG_IDS!=='undefined'&&RHYTHM_DEMO_SONG_IDS.includes(song?.songId)){try{void assistantLifeFriendNoteActivity('beat',song?.displayName||'');}catch{}}
    // タッチの診断を残して送る(待たない・失敗しても何もしない)。デバッグ・練習・タイミング合わせは除く。アシストは印を付けて含める
    if(!debugPlay&&!tutorial&&!calibrating){try{RHYTHM_TIMING_DIAG.meta(run.audio?.info?.());}catch{}}
    if(!rankTrial)try{RHYTHM_INPUT_REC.finish({cleared:!failed,score:Number(run.score)||0});}catch{}
    const touchDiag=!debugPlay&&!tutorial&&!calibrating?rhythmTouchDiagWithMon(rhythmTouchDiagOf({song,difficulty,notes:run.notes,inputTimes:run.inputTimes,inputLog:run.inputLog,releaseLog:run.releaseLog,assist:assistOn,mirror:mirrorOn,cleared:!failed,frame:rhythmFrameDiagOf()}),RHYTHM_FRAME_DIAG.monSnapshot()):null;
    if(touchDiag)rhythmLifeRemember(touchDiag,run,dungeonRef.current);
    // ビートクエストの番の演奏は残さない。短い演奏が続くと、直近20曲ぶんの控えから、ふつうの曲の分が押し出されるため
    if(touchDiag&&!questShortRef.current)void rhythmTouchDiagRecord(touchDiag);
    // リザルトの「押したのに反応しないことがあった」に渡す。タッチで遊ぶ端末(iPhone・Android)だけ
    const touchReport=touchDiag&&touchDiag.platform!=='other'?{playId:touchDiag.stats.playId,song_id:touchDiag.song_id,difficulty:touchDiag.difficulty,note_count:touchDiag.note_count,platform:touchDiag.platform,standalone:touchDiag.standalone}:null;
    const liveLogEndMs=Number.isFinite(Number(song.playDurationMs))?Number(song.playDurationMs):chart.durationMs;
    const liveLog=rhythmLiveLogSections(run.notes,liveLogEndMs,RHYTHM_LIVE_LOG_SECTIONS,true);
    // DOWNしたまま終えたときだけ、その判定の時刻を渡す。根性で生き返った回(failed でない)は null で、全部が候補のまま(2026-12-10 社長)
    const liveLogDownMs=failed&&Number.isFinite(run.liveLogDownMs)?run.liveLogDownMs:null;
    const liveLogPick=rhythmLiveLogPick(run.notes,liveLogEndMs,liveLogDownMs,RHYTHM_LIVE_LOG_SECTIONS,true);
    // フルコンボ等を達成していれば、リザルトの数字を出す前に一度「FULL COMBO!」等を
    // 大きく見せる(2026-09-04、ユーザーからの要望)。演出量MINIMAL・軽量モードでは
    // 従来どおりそのままリザルトへ進む(演出だけの分岐で、判定・保存には関わらない)。
    const celebrateTitle=achievements.allMarvelous?'ALL MARVELOUS!!':achievements.allExcellent?'ALL EXCELLENT!!':achievements.fullCombo?'FULL COMBO!':null;
    // ★2026-11-24(台帳 r1119-143 追記4・社長「フルコンボしたときになにも演出なかった」→「結果と同じくいつも出す」):
    //   演出量「最小」・軽量モード(自動で入る物も)では出していなかったのをやめ、いつも出す。止めるのは「フルコンボの大きな表示」を「出さない」にしたときだけ
    const showCelebrate=!!celebrateTitle&&!failed&&rhythmFxOn(settings,'fullComboBig',true);
    // 曲の終わり「月蝕」: ひとりの演奏では、ふつうのクリアと失敗にも見せ場を付ける。「フルコンボの大きな表示」を「出さない」にした人には出さない
    const showFinale=finaleReady()&&!multi&&!raidPlay&&!dungeonRef.current&&!calibrating&&rhythmFxOn(settings,'fullComboBig',true);
    // ハイスコアを更新したときの演出(2026-10-06・ユーザー指示「ハイスコア更新したときはもっとちゃんと演出がほしい」)の材料。
    // previousBestScore … 更新前のBEST(初めての記録は0)。recordFx … 結果画面の上に重ねる演出を出すときだけ入れる。
    //   初めての記録(前のBESTが0)・失敗・練習・タイミング合わせ・演出量MINIMAL・軽量モードでは出さない(札と数字だけ)。
    //   id は演出ごとの印。結果へあとから項目が足されても(ラッキーラッシュなど)、効果音とタイマーが走り直さないために使う
    const previousBestScore=Math.max(0,Math.floor(Number(run.startBestScore)||0));
    // 新記録の全画面の重ね(recordFx)は 2026-11-23 にやめ、結果の数え上げ(countAnim)へまとめた。countAnim の id は数え上げを1回だけ走らせる印
    const countAnim=!tutorial&&!calibrating&&rhythmResultCountAnimOn(settings)?{id:`${Date.now()}-${score}-count`}:null;
    // 新記録の音(F7)。演出(recordFx)の有無と分けて、札が出るときに1回。id は結果へあとから項目が足されても鳴り直さないための印
    const recordSeDelay=rhythmRecordSeDelayOf(isNewRecord,failed,tutorial||calibrating,rhythmCelebrateSeWhen(celebrateTitle,failed,showCelebrate));
    // 数え上げるときは、前の自己ベストを越えた瞬間(初めての記録は数字が決まる瞬間)に鳴らす
    const recordSeAt=recordSeDelay===null?null:countAnim?Math.max(recordSeDelay,rhythmResultCrossMs(previousBestScore,score)??RHYTHM_RESULT_COUNT.janAt):recordSeDelay;
    const recordSe=recordSeAt===null?null:{id:`${Date.now()}-${score}-se`,delayMs:recordSeAt};
    setView(v=>({...v,status:showCelebrate||showFinale?'celebrate':'result',...(questTurnRef.current&&!showCelebrate?{status:'questdone'}:{}),score,combo:run.combo,maxCombo:run.maxCombo,counts:rhythmJudgmentsWithNodes(run.counts,nodeJudgments),fast:run.fast,slow:run.slow,fastLow:Number(run.fastLow)||0,slowLow:Number(run.slowLow)||0,precise:run.precise,result:{...result,...(nodeJudgments?{tickShown:rhythmTicksWithoutNodes(result,nodeJudgments,nodeTotal)}:{}),isNewRecord,previousBestScore,countAnim,recordSe,bestScore:merged.bestScore,eventPointAward,liveLog,liveLogEndMs,liveLogDownMs,liveLogPick,assistGuarded:assistOn?run.assistGuarded||0:0,mirror:mirrorOn,touchReport}}));
    /* フルコンボ・ALL EXCELLENT・ALL MARVELOUS の音は、お祝い画面が出ない設定(軽量モード・演出量が最小・フルコン演出OFF)でも鳴らす(2026-11-20 社長
       「フルコンボのとき鳴っていた SE が気づいたら無くなっている」)。お祝い画面が出るときは、その画面に入ったところで鳴る(下の status==='celebrate')ので、ここでは鳴らさない(二重に鳴らさない)。
       ノーツの効果音がOFF・音量0・全体ミュートのときは playFullCombo の中で鳴らない */
    if(rhythmCelebrateSeWhen(celebrateTitle,failed,showCelebrate)==='result'){try{RHYTHM_NOTE_SE_RUNTIME.playFullCombo(rhythmCelebrateTierOf(achievements)||'fc');}catch{}resultVoiceRef.current.play(rhythmCelebrateTierOf(achievements));}
    if(eventPointAward&&eventPointAward.amount>0&&typeof addRhythmEventPoints==='function')void addRhythmEventPoints(eventPointAward.amount);
    /* ラッキーラッシュのおまけ。公開の曲を最後まで遊んだときだけ(アシスト・練習・デバッグは除く)。上限10P、イベント・キャンペーンの期間外は1/5 */
    setLuckyRush(false);
    if(luckOn&&!assistOn&&!debugPlay&&typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS?.rhythmEventPoints===true&&typeof addRhythmEventPoints==='function'){
      // ビートPアップキャンペーン中も満額(2026-09-28)。ランキングイベント中と同じ扱い
      const offEvent=!(typeof rhythmEventPointFullRateAt==='function'&&rhythmEventPointFullRateAt(Date.now()));
      const luckBonus=rhythmLuckBonusPoints(run.luckPoints,offEvent);
      if(luckBonus>0){run.luckBonus=luckBonus;void addRhythmEventPoints(luckBonus);}
    }
    if(luckOn)setView(v=>v.result?{...v,result:{...v.result,luck:{points:run.luckPoints||0,draws:run.luckDraws||0,rush:run.luckRushCount||0,bonus:run.luckBonus||0}}}:v);
    onComplete(result,merged);
  },[chart.totalNotes,chart.durationMs,difficulty.maxScore,difficulty.id,onComplete,settings.effectAmount,settings.lightweightMode,settings.fx,settings.judgmentTimingOffsetMs,stopFrame,tutorial,calibrating,debugPlay,rankTrial,song.songId,song.playDurationMs,assistOn,mirrorOn,luckOn,multi,multiRewardScale]);
  // ビートアタックで倒れた時は、曲の途中で終える(39-beat-quest-attack-ui.jsx が呼ぶ)
  useEffect(()=>{if(!dungeonRef.current?.quest?.rush?.attack)return undefined;BEAT_QUEST_RUSH_VIEW.end=finish;return ()=>{if(BEAT_QUEST_RUSH_VIEW.end===finish)BEAT_QUEST_RUSH_VIEW.end=null;};},[finish]);
  // 結果の声(30-rhythm-result-voice.jsx)は、お祝い・結果を出たら止める(もう一度・次へ・画面を離れる)。お祝いをタップで飛ばした時も止める
  const voiceScene=view.status==='celebrate'||view.status==='result';
  useEffect(()=>voiceScene?()=>RHYTHM_RESULT_VOICE.stop():undefined,[voiceScene]);
  useEffect(()=>()=>RHYTHM_RESULT_VOICE.stop(),[]);   // お祝いに入る前に画面を離れた時も、用意した声を捨てる(次に別の助手で遊んだ時に残らないように)
  useEffect(()=>view.status==='celebrate'?RHYTHM_RESULT_VOICE.stopOnSkip():undefined,[view.status]);
  // celebrate画面: 出た瞬間に合成SEを1回鳴らし、既定の時間で自動的にresultへ進む。
  // 依存はview.statusだけにしてある。もしview.comboなど毎ノーツ変わる値を依存に入れると、
  // (かつてコンボ演出で実際に踏んだ通り)途中でeffectが再実行されるたびcleanupが走り、
  // 「あと少しで消す」という予約タイマーが節目と無関係に解除されてしまう。
  const celebrateTimerRef=useRef(null);
  // リザルトの「押したのに反応しないことがあった」を送った曲(playId)。同じ曲では1回だけ
  const [touchReportSent,setTouchReportSent]=useState(null);
  // 結果の数え上げ(2026-11-23・案A)。**依存は印(id)だけ**(結果へあとから項目が足されても走り直さない。celebrate と同じ注意)。
  // 数字は要素の文字を直接書き換える(中身は React が止まった形の値で持っている)。タップで止まった形へ飛ぶ
  const resultRootRef=useRef(null);
  const recordSeFireRef=useRef(null);
  // holdResultCount(2026-11-28 r1126-098): レイドの「ダメージを与える演出」が上に重なっているあいだは、数え上げを始めない。
  //   演出(4.3秒)の陰で数え上げ(3.3秒)と音が同時に走り、演出の SCORE・DAMAGE の数え上げのコマが落ちていた(社長「数字の動きがかくかく」)。
  //   見えないまま終わっていた結果の数え上げは、演出が閉じてから始まる。止めているあいだも「数え上げ中」として、経験値の棒は待たせる
  const resultCountIdRaw=view.status==='result'&&view.result&&view.result.countAnim?view.result.countAnim.id:null;
  const resultCountId=holdResultCount?null:resultCountIdRaw;
  // 数え上げが終わった(タップで飛ばしたときも)印。それまで下の経験値の棒は動き出さない(r1119-166。同じ時に動くと数え上げのコマが落ちていた)
  const [resultCountDoneId,setResultCountDoneId]=useState(null);
  const resultCountRunning=resultCountIdRaw!==null&&resultCountDoneId!==resultCountIdRaw;
  React.useLayoutEffect(()=>{
    const root=resultRootRef.current;
    if(!resultCountId||!root)return undefined;
    const T=RHYTHM_RESULT_COUNT;
    const items=[...root.querySelectorAll('[data-count-to]')].map(el=>({el,to:Number(el.dataset.countTo)||0,at:Number(el.dataset.countAt)||0,ms:Math.max(1,Number(el.dataset.countMs)||1),plain:el.dataset.countPlain==='1',ease:el.dataset.countPlain==='1'?rhythmCountEaseSoft:rhythmCountEase}));
    // 書き換える相手は、要素でなく中の字の部品にする(要素の文字を入れ替えると、毎コマ部品の出し入れになり、画面全体の見た目を計算し直していた・2026-12-22)
    const textOf=el=>{const n=el.firstChild;return n&&n.nodeType===3&&!n.nextSibling?n:el;};
    const cells=items.map(item=>({...item,el:textOf(item.el)}));
    const vs=root.querySelector('[data-rhythm-result-vs-best]'),fill=vs&&vs.querySelector('[data-rhythm-result-vs-best-fill]'),diff=root.querySelector('[data-rhythm-best-diff]');
    const card=root.querySelector('[data-rhythm-result-score-card]');
    const prev=card?Number(card.dataset.countPrev)||0:0,score=card?Number(card.dataset.countScore)||0:0,gaugeMax=vs?Math.max(1,Number(vs.dataset.max)||1):1;
    const wait=root.querySelector('[data-record-wait]');
    let raf=0,start=0,over=false;
    const valueAt=(item,t)=>Math.round(item.to*item.ease(Math.max(0,Math.min(1,(t-item.at)/item.ms))));
    const draw=t=>{
      for(const item of cells){const v=valueAt(item,t);const text=item.plain?String(v):v.toLocaleString();if(item.el.textContent!==text)item.el.textContent=text;}
      {const v=Math.round(score*rhythmCountEase(Math.max(0,Math.min(1,(t-T.scoreAt)/T.scoreMs))));
        if(fill)fill.style.transform=`scaleX(${Math.min(1,v/gaugeMax).toFixed(4)})`;
        if(diff&&prev>0){const line=textOf(diff),text=rhythmBestDiffText(v,prev,diff.dataset.short==='1');if(line.textContent!==text)line.textContent=text;const hit=v>=prev?'1':'0';if(diff.dataset.reached!==hit)diff.dataset.reached=hit;}
        // 越えた瞬間(初めての記録は数字が決まる瞬間)に札を金色へ
        if(!over&&wait&&((prev>0&&v>prev)||(!(prev>0)&&t>=T.janAt))){over=true;wait.removeAttribute('data-record-wait');}}
    };
    const finish=()=>{if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);raf=0;draw(1e9);if(wait)wait.removeAttribute('data-record-wait');root.setAttribute('data-rhythm-count-anim','done');setResultCountDoneId(resultCountId);
      root.removeEventListener('pointerdown',skipCount);};
    const skipCount=()=>{if(root.getAttribute('data-rhythm-count-anim')!=='1')return;finish();if(recordSeFireRef.current)recordSeFireRef.current();};
    if(typeof requestAnimationFrame!=='function'){finish();return undefined;}
    draw(0);
    // 案A の音(2026-11-24): 判定の行が決まるたびに「カチッ」(上の行から順に少しずつ高く)、スコアが決まる瞬間に決まる音。
    // タップで飛ばしたあとは鳴らさない。初めての記録はその瞬間に新記録の音が鳴るので、決まる音は重ねない
    const rowItems=items.filter(item=>item.el.closest('[data-rhythm-result-judgment-table]')).sort((a,b)=>a.at-b.at);
    const firstRecord=!!card&&card.dataset.newRecord==='1'&&!(prev>0);
    let rowSe=0,janSe=false;
    const sound=t=>{
      let fire=-1;while(rowSe<rowItems.length&&t>=rowItems[rowSe].at+rowItems[rowSe].ms){fire=rowSe;rowSe++;}
      // コマが飛んで2行いっしょに決まったときは、最後の1回だけ鳴らす
      if(fire>=0)try{RHYTHM_NOTE_SE_RUNTIME.playResultCount(fire,false);}catch{}
      if(!janSe&&t>=T.janAt){janSe=true;if(!firstRecord)try{RHYTHM_NOTE_SE_RUNTIME.playResultCount(0,true);}catch{}}
    };
    const step=now=>{if(!start)start=now;const t=now-start;draw(t);sound(t);if(t<T.endAt)raf=requestAnimationFrame(step);else finish();};
    raf=requestAnimationFrame(step);
    root.addEventListener('pointerdown',skipCount,{passive:true});
    return ()=>{if(raf&&typeof cancelAnimationFrame==='function')cancelAnimationFrame(raf);root.removeEventListener('pointerdown',skipCount);};
  },[resultCountId]);
  /* 新記録の音は、結果の画面に出たところで1回(演出が出ない設定・初めてのクリアでも。2026-11-20 音の点検 F7)。依存は印(id)だけ */
  const recordSeId=view.status==='result'&&view.result&&view.result.recordSe?view.result.recordSe.id:null;
  useEffect(()=>{
    if(!recordSeId)return undefined;
    const delay=Math.max(0,Number(view.result.recordSe.delayMs)||0);
    // 数え上げをタップで飛ばしたときは、待たずにすぐ鳴らす(recordSeFireRef)。鳴らすのは1回だけ
    let done=false;const fire=()=>{if(done)return;done=true;clearTimeout(timer);recordSeFireRef.current=null;try{RHYTHM_NOTE_SE_RUNTIME.playNewRecord();}catch{}};
    const timer=setTimeout(fire,delay);
    recordSeFireRef.current=fire;
    return ()=>{clearTimeout(timer);if(recordSeFireRef.current===fire)recordSeFireRef.current=null;};
  },[recordSeId]);
  useEffect(()=>{
    if(view.status!=='celebrate')return;
    const finale=finaleTierOf(view.result);
    RHYTHM_NOTE_SE_RUNTIME.playFullCombo(finale||rhythmCelebrateTierOf(view.result)||'fc');
    resultVoiceRef.current.play(rhythmCelebrateTierOf(view.result));
    celebrateTimerRef.current=setTimeout(()=>{setView(v=>v.status==='celebrate'?{...v,status:'result'}:v);},finale?RHYTHM_FINALE_MS[finale]:RHYTHM_CELEBRATE_MS);
    return ()=>{if(celebrateTimerRef.current){clearTimeout(celebrateTimerRef.current);celebrateTimerRef.current=null;}};
  },[view.status]);
  /* ビートクエストのターン制(T1): 6秒の譜面を終えたら、お祝い・結果の画面を出さずにすぐクエストの画面へ戻る(結果は onComplete で渡し済み)。questdone … 演奏の最後の絵を残したまま、戻るのを待っている */
  //   フルコンボの時は今までどおり status が celebrate になり、音もそこで鳴る。絵(大きな表示)だけを出さない
  const questTurnExitRef=useRef(false);
  useEffect(()=>{if(!(dungeon&&dungeon.quest&&dungeon.quest.turn))return;if((view.status==='questdone'||view.status==='celebrate'||view.status==='result')&&!questTurnExitRef.current){questTurnExitRef.current=true;/* フルコンボの帯が出ている時(ビートラッシュ)は、出てから1.6秒は見せてから戻る。曲の終わりが早い譜面で、お祝いが途中で切れないように。お祝いの状態が1.8秒で終わるより先に戻る */const at=runRef.current?.fullComboBandAt,left=at?RHYTHM_QUEST_BAND_MS-(performance.now()-at):0;const t=setTimeout(()=>{if(typeof onExit==='function')onExit();},Math.max(60,left));return ()=>clearTimeout(t);}return undefined;},[view.status]);
  // 見せ場の光は、止まった演奏の輪のかわりに、ノーツと同じ板へ描く(板も層も足さない)。結果へ進む・押して飛ばすと、すぐ止まる
  //   ビートクエストの番の演奏では描かない(演奏の最後の絵のまま戦いへ戻る)
  useEffect(()=>{
    const tier=view.status==='celebrate'&&!questTurnRef.current?finaleTierOf(view.result):'';if(!tier||typeof requestAnimationFrame!=='function')return undefined;
    const area=playAreaRef.current,calm=!!settings.lightweightMode||settings.effectAmount==='MINIMAL',toDisc=!multi&&!raidPlay&&!dungeonRef.current;let raf=0,from=0;if(area)area.dataset.rhythmSceneLight=tier==='fail'?'pre':'high';
    const step=now=>{if(!from)from=now;const travel=measureTravel();
      if(travel&&travel.ready!==false&&RHYTHM_CANVAS_RENDERER.begin(travel.rect,{hasSky:false,eclipseProjection:eclipseCamRef.current?.projection,nowMs:now,effect:settings.effectAmount,lightweight:false,maxDpr:noteCanvasMaxDprRef.current,sizeScale:1})){RHYTHM_CANVAS_RENDERER.drawFinale(tier,now-from,travel.hitY,calm,toDisc);RHYTHM_CANVAS_RENDERER.end();}
      if(now-from<RHYTHM_FINALE_MS[tier]+120)raf=requestAnimationFrame(step);};
    raf=requestAnimationFrame(step);return()=>cancelAnimationFrame(raf);
  },[view.status]);
  const skipCelebrate=()=>{if(celebrateTimerRef.current){clearTimeout(celebrateTimerRef.current);celebrateTimerRef.current=null;}setView(v=>v.status==='celebrate'?{...v,status:'result'}:v);};
  useEffect(()=>{
    if(debugPlay||tutorial||calibrating||typeof window==='undefined'||typeof document==='undefined')return;
    return rhythmLifeObserve(()=>runRef.current,window,document);
  },[debugPlay,tutorial,calibrating]);
  const lifeWideRef=useRef(isLandscape);
  useEffect(()=>{
    rhythmLifeLayout(runRef.current,lifeWideRef.current,isLandscape);
    lifeWideRef.current=isLandscape;
  },[isLandscape]);
  const scheduleTick=useCallback(()=>{stopFrame();
    if(!debugPlay&&!tutorial&&!calibrating&&typeof document!=='undefined')rhythmLifeBegin(runRef.current,document);
/* 省電力(settings.frameRateMode='POWER_SAVE')のときは、120Hz以上の画面で1回おきに描く。
   画面の速さはフレームの間隔をならして測る(はじめは60Hzとみなし、20フレームほどで落ち着く)。
   ならした間隔が10ms未満(=100Hzより速い)ときだけ、前に描いてから12.5ms経っていないフレームを飛ばす。
   120Hzならちょうど1回おき(毎秒60回)、144Hzでも1回おき(毎秒72回)で、間隔は乱れない。
   90Hzは抑えない(60へ落とすと間隔が 11ms/22ms と交互になり、かえってガタついて見える)。
   ★飛ばすのは描くことだけ。判定は指の入力のたびに曲の時刻で決めているので変わらない。
     取り逃しのMISSや長押しの終わりも、次に描くフレーム(8ms後)でいつもどおり数える */
const powerSave=settings.frameRateMode!=='DEVICE';const stagePulseOn=rhythmFxStageLevel(settings,rhythmStageLevel(settings))!=='SIMPLE'&&rhythmFxOn(settings,'timingLight',rhythmStageLevel(settings)!=='SIMPLE');let prevFrameMs=0,avgFrameMs=1000/60,lastDrawnMs=0;
const tick=(frameNowMs)=>{RHYTHM_PERF.frame(frameNowMs);RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();if(RHYTHM_TOUCH_BRIDGE.hasPending()&&touchSweepRef.current)touchSweepRef.current();const run=runRef.current;if(!run||run.finished||(run.paused&&!run._paintPaused))return;run._paintPaused=false;
if(run._touchLife)rhythmLifeFrame(run._touchLife,frameNowMs);
/* ★ここでプレイエリアの箱を先に測っておく形は、2026-09-25に入れて26日にやめた。毎フレームの最初の時点で
   配置の計算がたまっていることが多く、測るたびにその場で計算させていた(8秒で560ms。タップのときだけ測る
   以前の形は10秒で66ms)。箱はタップが来たときに初めて測る(同じフレームのタップは使い回す) */
/* 画質「自動」。rAF の間隔から「描くのが間に合わなかったフレーム」(いちばん短い間隔の1.8倍より長いもの)を数え、
   3秒のうち8%を超えたら一段下げる。止まっていた間(1秒以上あいた)は数えない。数えるだけで、判定・描画には触らない。
   (以前は250ms以上を数えなかったが、1フレームに200〜500msかかるほど遅い端末では、ほとんどのフレームが数えられず判断しなかった)
   3秒で5フレームあれば判断する(RHYTHM_AUTO_QUALITY_MIN_FRAMES。以前は30→10フレーム。10のときも、1秒に3フレームを割る端末では
   3秒の枠に10フレーム入らず、いつまでも判断しなかった。2026-09-27、性能計測の「自動で下げた記録」を足して確かめたら約2fpsで0件だった) */
/* 熱の手当て(①-3)。数えるだけで、判定・描画には触らない。下げたら画質「自動」と同じく次の枠は数えない */
if(canvasNotes){const h=run._heat||(run._heat={last:0});const hg=h.last?frameNowMs-h.last:0;h.last=frameNowMs;
  if(heatCappedRef.current){if(frameNowMs-(h.touch||0)>5000){h.touch=frameNowMs;rhythmHeatMemory.until=Date.now()+RHYTHM_HEAT_COOL_MS;}}
  else if(noteCanvasMaxDprRef.current>RHYTHM_HEAT_DPR_CAP&&rhythmHeatStep(h,frameNowMs,hg)){rhythmHeatMemory.capped=true;rhythmHeatMemory.until=Date.now()+RHYTHM_HEAT_COOL_MS;RHYTHM_PERF.autoStep('熱',String(RHYTHM_HEAT_DPR_CAP),Math.round(h.avg||0),Math.round((h.base||0)*10)/10);setHeatCapped(true);if(run._autoQuality)run._autoQuality.settle=1;}}
if(settings.renderQuality==='AUTO'){const aq=run._autoQuality||(run._autoQuality={last:0,start:frameNowMs,frames:0,slow:0,minGap:1e9});const gap=aq.last?frameNowMs-aq.last:0;aq.last=frameNowMs;
  // ★ずっと一様に遅い端末(1秒に20フレームを割る)は「いちばん短い間隔の1.8倍」では拾えないので、50ms 以上のフレームは常に遅いと数える(2026-09-27)
  if(gap>0&&gap<1000){aq.frames++;if(gap>=5&&gap<aq.minGap)aq.minGap=gap;if((gap>Math.max(5,aq.minGap)*1.8&&gap>20)||gap>=50)aq.slow++;}
  // ★一段下げた直後の枠は数えない。下げると光の絵やマスモンの顔を焼き直すので、その一瞬の詰まりで
  //   続けてもう一段下げてしまっていた(高→標準→省電力と一気に落ちる。2026-09-26 の点検で見つけた)
  if(frameNowMs-aq.start>=RHYTHM_AUTO_QUALITY_WINDOW_MS){if(aq.settle>0)aq.settle--;else if(aq.frames>=RHYTHM_AUTO_QUALITY_MIN_FRAMES&&aq.slow/aq.frames>RHYTHM_AUTO_QUALITY_SLOW_RATIO&&stepAutoQualityRef.current){const qi=RHYTHM_RENDER_QUALITY_STEPS.indexOf(autoQualityLevelRef.current);RHYTHM_PERF.autoStep('画質',RHYTHM_RENDER_QUALITY_STEPS[Math.min(RHYTHM_RENDER_QUALITY_STEPS.length-1,Math.max(0,qi)+1)],aq.slow,aq.frames);stepAutoQualityRef.current();aq.settle=1;}aq.start=frameNowMs;aq.frames=0;aq.slow=0;}}
/* 演出の自動調整(設定「重いときは演出を自動で控えめに」)。画質「自動」と同じ数え方で、3秒のうち8%を超えたら重い演出から一段下げる。
   画質「自動」を使っているときは、画質を下げきってから演出を下げる。下げた直後の枠は数えない(背景の絵の焼き直しで一瞬詰まるため) */
// ★「遅い」は、いちばん短い間隔の1.8倍を超え、**しかも20msを超えた(50fpsを割った)**コマだけ。
//   120Hz の画面では 1.8 倍が 15ms になり、ふつうの 60fps のコマ(16.7ms)まで遅いと数えて、なめらかな端末ほど
//   演出を削っていた。60Hz でも、追いつきの短い間隔(8ms など)が1回出ると以後のふつうのコマが全部遅い扱いになっていた
//   (2026-09-27 の点検で見つけた。画質の自動も同じ数え方)
if(settingsLiveRef.current.autoEffectDown!==false&&stepEffectCapRef.current){const ae=run._autoEffect||(run._autoEffect={last:0,start:frameNowMs,frames:0,slow:0,minGap:1e9,settle:0});const gap=ae.last?frameNowMs-ae.last:0;ae.last=frameNowMs;
  // ★ずっと一様に遅い端末(1秒に20フレームを割る)は「いちばん短い間隔の1.8倍」では拾えないので、50ms 以上のフレームは常に遅いと数える
  if(gap>0&&gap<1000){ae.frames++;if(gap>=5&&gap<ae.minGap)ae.minGap=gap;if((gap>Math.max(5,ae.minGap)*1.8&&gap>20)||gap>=50)ae.slow++;}
  if(frameNowMs-ae.start>=RHYTHM_AUTO_QUALITY_WINDOW_MS){const qualityFirst=settings.renderQuality==='AUTO'&&autoQualityLevelRef.current!==RHYTHM_RENDER_QUALITY_STEPS[RHYTHM_RENDER_QUALITY_STEPS.length-1];
    // ★タッチの直し方「lateInputEffectDown」(既定は切ってある・iPhoneだけ)。コマが遅れていなくても、
    //   この枠でタッチが RHYTHM_TOUCH_FIX_LATE_BURST 回以上 50ms 以上遅れて届いていたら、同じ道で演出を一段下げる
    const lateNow=RHYTHM_TOUCH_BRIDGE.lateCount(),lateBurst=rhythmTouchFixOn('lateInputEffectDown')&&lateNow-(ae.late||0)>=RHYTHM_TOUCH_FIX_LATE_BURST;ae.late=lateNow;
    if(ae.settle>0)ae.settle--;
    else if(!qualityFirst&&((ae.frames>=RHYTHM_AUTO_QUALITY_MIN_FRAMES&&ae.slow/ae.frames>RHYTHM_AUTO_QUALITY_SLOW_RATIO)||lateBurst)){
      if(stepEffectCapRef.current()){
        ae.settle=1;
        RHYTHM_PERF.autoStep(lateBurst?'演出(タッチの遅れ)':'演出',RHYTHM_AUTO_EFFECT_STEP_LABELS[rhythmAutoEffectMemory.level-1]||'',ae.slow,ae.frames);
      }
    }
    ae.start=frameNowMs;ae.frames=0;ae.slow=0;}}
if(powerSave){const gap=prevFrameMs?frameNowMs-prevFrameMs:0;prevFrameMs=frameNowMs;if(gap>0&&gap<50)avgFrameMs=avgFrameMs*.9+gap*.1;if(avgFrameMs<10&&lastDrawnMs&&frameNowMs-lastDrawnMs<12.5){frameRef.current=requestAnimationFrame(tick);return;}lastDrawnMs=frameNowMs;}RHYTHM_FRAME_DIAG.frame();const perfTickStart=typeof performance!=='undefined'&&performance.now?performance.now():0;const songTimeMs=run.audio.songTimeMs();RHYTHM_PERF.songTime(songTimeMs);RHYTHM_TIMING_DIAG.frame(songTimeMs,typeof run.audio.rawSongTimeMs==='function'?run.audio.rawSongTimeMs():null);rhythmSmoothClockLiveCheck();/* 取りこぼしの回収の長さ。直し方 inputAgeCap を入れた端末では、遅れて届く入力を待つぶん長い(入れていなければ、これまでと同じ値の定数) */const RHYTHM_MISS_RECLAIM_MS=rhythmMissReclaimMs();const travel=measureTravel(),visualTime=RHYTHM_VISUAL_CLOCK.tick(songTimeMs,frameNowMs)-settings.judgmentTimingOffsetMs/* 描く時刻は画面の更新に合わせてならす(r1205-020)。判定は songTimeMs のまま */,travelMs=rhythmTravelMsForSpeed(settings.noteSpeed);let perfScanned=0,perfDrawn=0,traceGround=0,traceSky=0;updateJudgmentBand(travel,travelMs);
/* ライブ背景の光。ノーツが判定ラインへ来る時刻(=曲のリズム)ごとに背景を光らせる。
   取れたかどうかでは変えない(下手でも曲に合わせて光る)。同時押しとモンスターノーツは強く光る。
   間隔が110ms未満の連打では光らせ直さない(光りっぱなしで何も分からなくなるため)。
   光らせ方は Web Animations の opacity だけ(合成だけで済む) */
if(stagePulseOn){const pulseEl=stagePulseRef.current,notes=run.notes;let index=run._stageNoteIndex||0,count=0,monster=false;while(index<notes.length&&notes[index].timeMs<=visualTime){count++;if(rhythmNoteMonsterSlot(notes[index]))monster=true;index++;}run._stageNoteIndex=index;if(count&&pulseEl&&typeof pulseEl.animate==='function'&&visualTime-(run._stagePulseAt??-1e9)>=110){run._stagePulseAt=visualTime;pulseEl.dataset.stagePulseKind=monster?'monster':'note';try{pulseEl.animate([{opacity:monster?1:count>1?.9:.62},{opacity:0}],{duration:monster?620:count>1?440:340,easing:'cubic-bezier(.2,.7,.3,1)'});}catch(_){}}}
// このフレームでノーツを正しい場所へ置けるか。置けないなら判定も進めない(下のvisitNoteを参照)
const placeable=!!travel&&travel.ready!==false;
if(placeable&&eclipseCamRef.current)eclipseCamRef.current.draw(playAreaRef.current,visualTime,travel.rect);
const eclipseProjection=eclipseCamRef.current?.projection;
// canvas で描くフレームの準備(全面を消し、大きさが変わっていれば作り直す)。DOM 版では何もしない
const canvasReady=canvasNotes&&placeable&&RHYTHM_CANVAS_RENDERER.begin(travel.rect,{hasSky:skyChart,lateSkyHits:!!skyCoverRef.current,eclipseProjection,visualTime,nowMs:frameNowMs,effect:settings.effectAmount,lightweight:settings.lightweightMode,maxDpr:noteCanvasMaxDprRef.current,sizeScale:settings.noteSize/100,bloom:settingsLiveRef.current.noteBloom===true,motion:settingsLiveRef.current.noteMotionFx===true,...rhythmFxRenderOptions(settings,settingsLiveRef.current)});
// 試作「動く物を1枚の板へ描く」: 地上の押した光を、ノーツより先に同じ板へ描く(既定は切)
if(canvasReady&&RHYTHM_STAGE_CANVAS.on)RHYTHM_STAGE_CANVAS.draw(frameNowMs,{glow:settings.laneGlow==='NONE'?0:settings.laneGlow==='LOW'?.35:1,lightweight:settings.lightweightMode===true,traceMask:holdTraceRef.current.g});
// 見やすい視点では、判定の字の光(ぼかした靄)だけをノーツの奥に置く。手前にあると、字の下を通る地上の板が薄く見えるため。字そのものはいつもどおり手前
const haloBack=!!(skyCoverRef.current&&skyCoverRef.current.clear);
if(canvasReady&&RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.draw(frameNowMs,'under',travel.rect,haloBack);
// 空中のある譜面では、空中のノーツをこのフレームの最後(地上のノーツと、その上に重ね直す空中の面と線のあと)に回す(r1119-165)
const skyCover=canvasReady?skyCoverRef.current:null,skyDefer=skyDeferRef.current;skyDefer.length=0;
// 叩いたときの光(WebGL のときだけ canvas で描く)。光の層はノーツの下なので、ノーツより先に描く
// ライブ背景「ライブ」の拍は、背景の描き直し(別の描き直しの輪)がこの時刻から数える
{const stageClock=stageClockRef.current;stageClock.t=visualTime;stageClock.at=frameNowMs;}
// 道の演出。拍の線(奥から流れる。小節の頭は明るい線)と、道のふちの光(拍を過ぎた瞬間に光ってすぐ消える)。
// 線の高さはノーツと同じ式(rhythmProjectTravelProgress)、幅は道の境目と同じ投影から出す。叩いたときの光・ノーツより下に描く
const roadGrid=roadFxRef.current;
if(roadGrid&&placeable){const {beatMs,zeroMs,bar}=roadGrid,phase=(visualTime-rhythmBeatZeroAt(roadGrid,visualTime))/beatMs,beatIndex=Math.floor(phase),since=(phase-beatIndex)*beatMs,onBar=((beatIndex%bar)+bar)%bar===0;
  if(canvasReady){const lines=roadLinesRef.current,areaH=travel.rect.height,areaW=travel.rect.width;let count=0;
    const scrollNow=rhythmScrollPos(visualTime),beatFrom=rhythmScrollTimeAt(scrollNow-travelMs*.35);for(let k=Math.ceil(((Number.isFinite(beatFrom)?beatFrom:visualTime)-rhythmBeatZeroAt(roadGrid,visualTime))/beatMs)-1;count<64;k++){const t=rhythmBeatLineTime(roadGrid,zeroMs+k*beatMs),st=rhythmScrollPos(t);if(st<scrollNow-travelMs*.35)continue;if(st>scrollNow+travelMs*1.05){if(!RHYTHM_SCROLL.back||rhythmScrollMinAfter(t)>scrollNow+travelMs*1.05)break;continue;}if(t<0)continue;
      const progress=1-(rhythmScrollPos(t)-rhythmScrollPos(visualTime))/travelMs,y=travel.spawnY+rhythmProjectTravelProgress(progress)*travel.travelPx+travel.noteHeight/2;
      if(!(y>=0&&y<=areaH))continue;const yr=y/areaH,o=count*6;
      lines[o]=y;lines[o+1]=rhythmProjectBoundary(0,yr)*areaW;lines[o+2]=rhythmProjectBoundary(RHYTHM_LANE_COUNT,yr)*areaW;lines[o+3]=((k%bar)+bar)%bar===0?1:0;lines[o+4]=rhythmProjectionScale(yr);
      // 奥で生まれるときはふわっと出し、判定ラインを過ぎたら消していく
      lines[o+5]=Math.min(1,Math.max(0,progress/.25))*(progress>1?Math.max(0,1-(progress-1)/.3):1);count++;}
    const parts=roadPartsRef.current||{};RHYTHM_CANVAS_RENDERER.drawRoadFx(lines,parts.line===false?0:count,parts.edge!==false&&beatIndex>=0?Math.exp(-since/(onBar?260:170))*(onBar?1:.55):0);}
  // 奥の光は小節の頭で脈打つ(Web Animations の opacity だけ。合成だけで済む)
  const glowEl=roadGlowRef.current;if(glowEl&&onBar&&beatIndex>=0&&run._roadBarAt!==beatIndex&&typeof glowEl.animate==='function'){run._roadBarAt=beatIndex;try{glowEl.animate([{opacity:1},{opacity:.5}],{duration:Math.min(900,beatMs*2),easing:'cubic-bezier(.2,.7,.3,1)'});}catch(_){}}
}
// 盛り上がりの光。いまが盛り上がる区間なら、その強さで点ける(重いときの自動調整で切られたら消す)
{const climaxEl=climaxRef.current;if(climaxEl){const level=settingsLiveRef.current.climaxFx===true?rhythmSongClimaxAt(song.songId,visualTime):0;
  if(run._climaxLevel!==level){run._climaxLevel=level;climaxEl.setAttribute('data-on',level>0?'1':'0');climaxEl.style.opacity=level>0?String(level):'0';}}}
// その譜面だけの演出(道の両端の光)。区間の中だけ出し、取った数でだんだん強く光らせる(変わったときだけ触る)
{const el=chargeEdgeLRef.current,er=chargeEdgeRRef.current,c=run.charge;if(el&&er&&c){run._hitY=travel.hitY;let z=-1;for(let k=0;k<c.zones.length;k++){const q=c.zones[k];if(visualTime<q.from-400&&(c.fin[k]||c.hits[k])){c.fin[k]=false;c.hits[k]=0;}/* 鑑賞の「-10秒」で区間より前へ戻ったら、溜め直す */if(!c.fin[k]&&visualTime>=q.from-400&&visualTime<=q.finaleMs+250){z=k;break;}}
  const r=z>=0?Math.min(1,(c.hits[z]||0)/Math.max(1,c.zones[z].n)):0,key=z>=0?`${z}:${c.hits[z]||0}`:'off';
  if(c.key!==key){c.key=key;const op=z>=0?(.1+.9*r).toFixed(3):'0';el.style.opacity=op;er.style.opacity=op;}}}
// サビの盛り上がり: 道の縁と外側の光を、叩いた光より先に描く(月蝕の舞台だけ)。背景の明るさは、場面が変わった時だけ書く。演出が自動で減った時(最小・軽量)は出さず、「少なめ」では動く粒を出さない
if(sceneLightOn&&eclipse){const live=settingsLiveRef.current,quiet=!!live.lightweightMode||live.effectAmount==='MINIMAL',scene=(sceneStateRef.current||(sceneStateRef.current=rhythmSceneLightState()))(song.songId,visualTime),mark=quiet?'none':scene.phase||(scene.has?'low':'none'),area=playAreaRef.current;if(area&&sceneMarkRef.current!==mark){sceneMarkRef.current=mark;area.dataset.rhythmSceneLight=mark;}if(canvasReady&&!quiet)RHYTHM_CANVAS_RENDERER.drawScene(scene,travel.hitY);}
if(canvasReady)RHYTHM_CANVAS_RENDERER.drawHits(travel.hitY);

// canvas 版のノーツ1個。見えるか・どこに置くかの決め方は DOM 版(下の visitNote)と同じ式。
// 判定はここへ来る前に visitNote が済ませている。描くだけで、judgment・score・input には触らない
// スライドの帯を GPU で描くか(作り替え B・デバッグの切り替え)。WebGL で帯の部品が作れたときだけ true
const gpuBandNow=canvasReady&&RHYTHM_CANVAS_RENDERER.gpuBand;
// part … 高さの変わるスライドの一部だけを描く(見やすい視点。RHYTHM_CANVAS_RENDERER.splitsSlide)。1 床に着いている所
const paintCanvasNote=(note,part=0)=>{
  const failedTrail=note.done&&note._rhythmFinalJudgment==='MISS'&&rhythmNoteHasBody(note)&&songTimeMs<rhythmReleaseTargetMs(note);
  const clearFlash=note.done&&Number.isFinite(note._rhythmClearAt)&&songTimeMs-note._rhythmClearAt<RHYTHM_CLEAR_FLASH_MS;
  // 取り終えたノーツは、弾ける演出が済んでからマスモンの絵を隠し、「片付け済み」の印を付ける。
  // 走査の先頭(scanFrom)はこの印まで進めない(DOM 版が要素の非表示を待つのと同じ)。
  // これが無いと取った瞬間に走査から外れ、絵が隠れずに判定ラインへ残った(2026-09-07・実機「canvas 版でマスモンが残る」)
  // 取り損ねた HOLD / SLIDE の残り(帯と終わりの棒)は、消さずに薄い灰色で帯の終わりまで流す(地上・空中・全難易度・ひとりもマルチも同じ)。
  // 2026-10-13 社長「消すなんてルール決めたことない」(10/13 午前の「約0.3秒で消す」は受け取り違いだったので戻した)。終わりを過ぎたら片付ける
  if(note.done&&!failedTrail&&!clearFlash){note._rhythmCanvasSettled=true;return;}
  const scrollNow=rhythmScrollPos(visualTime,note.scrollGroup);
  const progress=1-(rhythmScrollPos(note.timeMs,note.scrollGroup)-scrollNow)/travelMs,visible=failedTrail||note.activePointerId!==null||(progress>=-.1&&progress<=1.18);
  if(!visible||!travel||!canvasReady)return;
  if(!part)perfDrawn++;
  let yPx=travel.spawnY+rhythmProjectTravelProgress(progress)*travel.travelPx;
  if(note.type==='HOLD'&&note.activePointerId!==null)yPx=travel.judgmentY;
  if(clearFlash)yPx=travel.judgmentY;
  yPx=Math.round(yPx);
  // 帯を持つかは元の種類で決める。触った FLICK は判定のため type が 'HOLD' に化けているが帯は無い
  const hasBody=rhythmNoteHasBody(note);
  let releaseYpx=null,bodyPx=0;
  if(hasBody){
    const releaseTargetMs=rhythmReleaseTargetMs(note),releaseProgress=1-(rhythmScrollPos(releaseTargetMs,note.scrollGroup)-scrollNow)/travelMs;
    releaseYpx=Math.round(travel.spawnY+rhythmProjectTravelProgress(releaseProgress)*travel.travelPx);
    bodyPx=Math.max(0,yPx-releaseYpx);
  }
  const activeSlideLane=RHYTHM_GESTURE_RUNTIME.slideVisualLaneForIndex(note.index),visualLane=activeSlideLane===null?note.lane:activeSlideLane;
  const geo=rhythmNoteCanvasGeometry(note,yPx,visualLane,travel.rect,travel.noteHeight,releaseYpx,{chartNowMs:songTimeMs-settings.judgmentTimingOffsetMs,visualTime,travelMs,spawnY:travel.spawnY,travelPx:travel.travelPx,gpu:gpuBandNow,eclipse,eclipseProjection},bodyPx);
  const monster=!!monsterForNote(note);
  const depthScale=Math.round((0.56+geo.scale*.44)*100)/100,brightness=Math.round((0.72+geo.scale*.28)*100)/100;
  const notePressed=note.type==='HOLD'&&note.activePointerId!==null,noteSlideOff=notePressed&&RHYTHM_GESTURE_RUNTIME.slideOffForIndex(note.index);
  if(part){RHYTHM_CANVAS_RENDERER.drawSlideLow(note,geo,{slidePart:part,failed:failedTrail,pressed:notePressed,slideOff:noteSlideOff,alpha:1,depthScale,brightness});return;}
  // 押せている帯(外れていない)のサブレーン。そこを押している指の道の光は出さない(設定 holdTrace・2026-11-02)
  if(notePressed&&!noteSlideOff&&!failedTrail&&hasBody){const m=rhythmHoldTraceMask(note,visualLane);if(rhythmNoteIsSky(note)||(typeof rhythmSlideHasSky==='function'&&rhythmSlideHasSky(note))){traceSky|=m;
    // 空中のスライドを、空中の線と床の真ん中より下の指で押さえている間(坂の下半分・床に着いた所・指を下に置いたまま)は、床のレーンの光も出さない。
    // 光は指の高さで床か空中かに分かれるので、坂の途中で床の判定ラインから光が出ていた(社長 2026-12-23「押したタイミングが下のレーンのタップ判定から出てない？」)
    // 指の位置(_trackFinger)は押し始めてから約80ミリ秒は無く、そのあとも1〜2コマ遅れて届く。無い間は止め、真ん中より少し上(高さの4分の3)から止める。下がる坂では、もうすぐ床に着く所から止める
    if(rhythmNoteIsSlide(note)&&(!note._trackFinger||rhythmSlideSkyAt(note,songTimeMs+60)<.5||note._trackFinger.y>=travel.rect.height*(rhythmSkySplitRatio()-RHYTHM_SKY_LIFT.ratio*.25)))traceGround|=m;
  }else traceGround|=m;}
  RHYTHM_CANVAS_RENDERER.drawNote(note,geo,{failed:failedTrail,monster,wide:rhythmNoteIsWide(note),pressed:notePressed,slideOff:noteSlideOff,heldMs:songTimeMs-note.timeMs,alpha:failedTrail?.34:1,pop:clearFlash?Math.min(1,(songTimeMs-note._rhythmClearAt)/RHYTHM_CLEAR_FLASH_MS):null,depthScale,brightness});
  // マスモンの顔(焼いた絵)。以前の DOM 版と同じく、落下中は「奥行き×1.28倍」、
  // 取った瞬間は枠の大きさから2.1倍へ広がりながら消える(0.26秒・影なし)
  const monsterSlot=monster?rhythmNoteMonsterSlot(note):0,faceBitmap=monsterSlot?faceBitmapsRef.current[monsterSlot-1]:null;
  if(faceBitmap){
    if(clearFlash){
      const t=Math.min(1,Math.max(0,(songTimeMs-note._rhythmClearAt)/RHYTHM_CLEAR_FLASH_MS)),eased=1-(1-t)*(1-t);
      RHYTHM_CANVAS_RENDERER.drawFace(faceBitmap.plain,geo.head.cx,geo.head.cy,RHYTHM_FACE_BOX*faceBitmap.box*(1+1.1*eased),.95*(1-eased));
    }else{
      RHYTHM_CANVAS_RENDERER.drawFace(faceBitmap.glow,geo.head.cx,geo.head.cy,RHYTHM_FACE_BOX*faceBitmap.box*depthScale*RHYTHM_FACE_ZOOM,1);
    }
  }
};
// 練習の説明。曲の時刻で切り替わる。変わったときだけDOMへ書く(毎フレームReactを動かさない)
if(tutorial){const step=rhythmTutorialStepAt(songTimeMs,song.tutorialSteps||RHYTHM_TUTORIAL_STEPS);if(step!==tutorialStepRef.current){tutorialStepRef.current=step;const banner=tutorialBannerRef.current;if(banner){const title=banner.querySelector('[data-rhythm-tutorial-title]'),body=banner.querySelector('[data-rhythm-tutorial-text]');if(title)title.textContent=step.title;if(body)body.textContent=step.text;}}}
// タイミング合わせの案内。数えた回数が変わったときだけ書き換える。
// ★チュートリアルの案内(ノーツの種類の説明)とは別物。流用すると「れんしゅう」の文が出て
//   何をしている画面なのか分からなくなる(2026-09-13・ユーザー指摘「チュートリアルの流用？」)
if(calibrating){const taps=Array.isArray(run.deltas)?run.deltas.length:0;
  if(taps!==calibrationTapsRef.current){calibrationTapsRef.current=taps;const banner=calibrationBannerRef.current;
    if(banner){const title=banner.querySelector('[data-rhythm-calibration-title]'),body=banner.querySelector('[data-rhythm-calibration-text]');
      const counted=Math.max(0,taps-RHYTHM_CALIBRATION_WARMUP_COUNT);
      const remain=Math.max(0,RHYTHM_CALIBRATION_TAP_COUNT-counted);
      const now=counted>0?rhythmCalibrationOffsetFromTaps(run.deltas.slice(RHYTHM_CALIBRATION_WARMUP_COUNT)):null;
      if(title)title.textContent=taps<RHYTHM_CALIBRATION_WARMUP_COUNT
        ?`かまえて（初めの${RHYTHM_CALIBRATION_WARMUP_COUNT}回は数えません）`
        :remain>0?`あと ${remain} 回`:'おしまい！';
      if(body)body.textContent=now
        ?`いまのずれ ${now.rawMeanMs>0?'+':''}${now.rawMeanMs}ms（${counted}回ぶん）／ 判定とFAST・SLOWを見ながら、判定ラインに重なった瞬間に叩いてください`
        :'判定ラインにノーツが重なった瞬間に叩いてください。判定とFAST・SLOWはいつもどおり出ます';}}}
// 押さえたまま終わりまで来た HOLD/SLIDE。確定する前にタッチ側の終わりの見回り(settleHeld)を1回走らせる。
// 別々に走らせていたので、押しっぱなしで終わりの窓を過ぎても、どちらが先に走るかで成功にも MISS にもなっていた(2026-10-11)。
// 見回りの時計でまだ終わりの窓の中なら、ここではまだ確定しない(窓の中で離した指を MISS にしない)
// タッチ側の見回りが無いときは rhythmReleaseFallback で決める(押さえたまま窓を過ぎたら MISS・それまでは待つ)
const visitNote=note=>{if(note.type==='HOLD'&&note.activePointerId!==null&&songTimeMs>=note.endTimeMs+settings.judgmentTimingOffsetMs){const settled=RHYTHM_GESTURE_RUNTIME.settleHeld?.(note,songTimeMs);const own=settled===null?rhythmReleaseFallback(note,songTimeMs,settings.judgmentTimingOffsetMs):null;if(own){if(own.expiredWhileHeld)applyJudgment(note,'MISS',own.deltaMs);}else if(settled!==false&&songTimeMs>=note.endTimeMs+settings.judgmentTimingOffsetMs)applyJudgment(note,note.holdJudgment||'MISS',note.holdDeltaMs||0);}
// 指を離したまま戻ってこなかったHOLD/SLIDE。持ち替えの猶予を過ぎた時点で失敗にする。
// 終わりまで来ていたら、離していても成立させる(終わり際に離すぶんは元から許している)
if(!note.done&&note.activePointerId===null&&note.releasedAtMs!=null){
  const holdEndMs=Math.min(Number(note.endTimeMs),rhythmReleaseTargetMs(note))+settings.judgmentTimingOffsetMs;
  if(songTimeMs>=holdEndMs-RHYTHM_HOLD_RELEASE_GRACE_MS){note.releasedAtMs=null;rhythmFloatingNoteRemove(note);applyJudgment(note,note.holdJudgment||'MISS',note.holdDeltaMs||0);}
  else if(songTimeMs-note.releasedAtMs>=RHYTHM_HOLD_HANDOVER_GRACE_MS){const releasedAt=note.releasedAtMs;note.releasedAtMs=null;rhythmFloatingNoteRemove(note);applyJudgment(note,'MISS',releasedAt-holdEndMs);}
}
// ノーツを画面へ置けない状態(レイアウトがまだ組み上がっていない)のあいだに
// 過ぎてしまったぶんは、見えていないのだから取りようがない。
// MISSにしてライフとコンボを削るのは理不尽なので、スコアにも数にも入れずに取り除く。
// (2026-09-05・実機の指摘「初回起動時はよくこの状態になる」。
//  以前はここで見えないノーツを次々MISSにしていて、開幕から立て直せなかった)
// 【2026-09-07】浮いているノーツ(releasedAtMs)は、ここでは失敗にしない。
// 持ち替えのために離した HOLD/SLIDE は activePointerId が null に戻るので、下の「始点を過ぎたのに
// 誰も押していない → MISS」にそのまま当たっていた。始点から240ms以上たった HOLD を離すと、
// 上の猶予(200ms)を見る前に次のフレームで MISS になり、「離してから置き直す」持ち替えが
// 実際にはできていなかった(rhythm-input-scenario-check.js で見つけた)。
// 回収は RHYTHM_MISS_RECLAIM_MS(判定窓＋入力が遅れて届きうるぶん)で見る。
// フレームの時刻と入力の時刻が最大80msずれるため、判定窓ちょうどで回収すると
// 「窓の内側で叩いたのにノーツがもう無い」が起きる(rhythm-mode.js の該当コメント)。
if(!note.done&&note.activePointerId===null&&note.releasedAtMs==null&&!placeable&&songTimeMs-(note.timeMs+settings.judgmentTimingOffsetMs)>RHYTHM_MISS_RECLAIM_MS){note.done=true;note._rhythmUnplaceable=true;return;}
if(!note.done&&note.activePointerId===null&&note.releasedAtMs==null&&songTimeMs-(note.timeMs+settings.judgmentTimingOffsetMs)>RHYTHM_MISS_RECLAIM_MS)applyJudgment(note,'MISS',songTimeMs-note.timeMs);if(canvasNotes){if(skyCover&&rhythmNoteIsSky(note)){if(RHYTHM_CANVAS_RENDERER.splitsSlide(note))paintCanvasNote(note,1);skyDefer.push(note);return;}paintCanvasNote(note);return;}
const el=laneRefs.current[note.index];if(!el)return;
// 失敗したHOLD/SLIDEは薄いグレーにして、約0.3秒で消す(2026-10-12 以前は譜面上の終端まで流し続けていた)。
// 「もう取れない」ことが見えるようにするための表示だけの扱いで、判定・スコアには関与しない。
const failedTrail=note.done&&note._rhythmFinalJudgment==='MISS'&&rhythmNoteHasBody(note)&&songTimeMs<rhythmReleaseTargetMs(note);
// 終わったノーツは毎フレーム display を書き直さない。曲が進むほど終わったノーツが増え、
// そのぶん無駄な書き込みが積み上がって「遊んでいるうちにカクつく」原因になっていた。
// 一度隠したら覚えておき、値が変わるときだけ書く(見た目・判定は変わらない)。
// 取れた直後の短いあいだだけ、判定ラインに置いたまま光らせてから消す
const clearFlash=note.done&&Number.isFinite(note._rhythmClearAt)&&songTimeMs-note._rhythmClearAt<RHYTHM_CLEAR_FLASH_MS;
if(clearFlash){if(el._rhythmClearFlag!==true){el.dataset.rhythmClear='1';el._rhythmClearFlag=true;}}
else if(el._rhythmClearFlag===true){delete el.dataset.rhythmClear;el._rhythmClearFlag=false;}
// 取り損ねた残りは、消さずに薄い灰色で帯の終わりまで流す(canvas 版と同じ)
if(note.done&&!failedTrail&&!clearFlash){if(el._rhythmHidden!==true){el.style.display='none';el._rhythmHidden=true;}return;}
if(el._rhythmHidden===true){el.style.display='';el._rhythmHidden=false;}
const failedFlag=failedTrail?'true':'false';if(el._rhythmFailedFlag!==failedFlag){el.dataset.rhythmFailed=failedFlag;el._rhythmFailedFlag=failedFlag;}
const progress=1-(rhythmScrollPos(note.timeMs,note.scrollGroup)-rhythmScrollPos(visualTime,note.scrollGroup))/travelMs,visible=failedTrail||note.activePointerId!==null||(progress>=-.1&&progress<=1.18);const nextOpacity=failedTrail?'0.34':(visible?'1':'0');if(el._rhythmOpacity!==nextOpacity){el.style.opacity=nextOpacity;el._rhythmOpacity=nextOpacity;}const nextWillChange=visible?'transform, opacity':'';if(el._rhythmWillChange!==nextWillChange){el.style.willChange=nextWillChange;el._rhythmWillChange=nextWillChange;}
if(!visible||!travel)return;
perfDrawn++;let yPx=travel.spawnY+rhythmProjectTravelProgress(progress)*travel.travelPx;if(note.type==='HOLD'&&note.activePointerId!==null)yPx=travel.judgmentY;if(clearFlash)yPx=travel.judgmentY;yPx=Math.round(yPx);/* 縦位置は1px刻みへ丸めてある。丸めた値が前のフレームと同じなら書き直さない。   見た目は1pxも変わらないのに、書けばそのノーツは合成のやり直し対象になる。   ノーツが奥にいるあいだ(遠近の効きで1フレームの移動が1px未満)はここで止まる */const nextTransform=`translate3d(0,${yPx}px,0)`;if(el._rhythmTransform!==nextTransform){el.style.transform=nextTransform;el._rhythmTransform=nextTransform;}const releaseTargetMs=rhythmReleaseTargetMs(note),releaseProgress=1-(rhythmScrollPos(releaseTargetMs,note.scrollGroup)-rhythmScrollPos(visualTime,note.scrollGroup))/travelMs,releaseYpx=Math.round(travel.spawnY+rhythmProjectTravelProgress(releaseProgress)*travel.travelPx),bodyPx=Math.max(0,yPx-releaseYpx);if(note.type==='HOLD'){/* 帯の長さもfilterも「変わったときだけ」書く。とくにfilterを毎フレーム書くと、押していない間もそのノーツが毎フレーム塗り直しになり、画面の広い端末ほど重くなる */const holdBody=`${Math.round(bodyPx)}px`;if(el._rhythmHoldBody!==holdBody){el.style.setProperty('--rhythm-hold-body',holdBody);el._rhythmHoldBody=holdBody;}const holdFilter=note.activePointerId!==null?'brightness(1.3)':'';if(el._rhythmHoldFilter!==holdFilter){el.style.filter=holdFilter;el._rhythmHoldFilter=holdFilter;}}if(note.type==='SLIDE'||note._rhythmOriginalType==='SLIDE'){/* HOLDの帯と同じで、SLIDEの帯の高さも変わったときだけ書く。   毎フレーム書くと、押していないSLIDEまで毎フレーム塗り直しの対象になる */const slideBody=`${Math.round(bodyPx)}px`;if(el._rhythmSlideBody!==slideBody){el.style.setProperty('--rhythm-slide-height',slideBody);el.style.setProperty('--rhythm-slide-visible-height',slideBody);el._rhythmSlideBody=slideBody;}}const activeSlideLane=RHYTHM_GESTURE_RUNTIME.slideVisualLaneForIndex(note.index),visualLane=activeSlideLane===null?note.lane:activeSlideLane;rhythmLayoutNoteVisual(el,note,yPx,visualLane,playAreaRef.current,releaseYpx,{chartNowMs:songTimeMs-settings.judgmentTimingOffsetMs,visualTime,travelMs,spawnY:travel.spawnY,travelPx:travel.travelPx},{rect:travel.rect,noteHeight:travel.noteHeight,bodyHeight:bodyPx});};
const notes=run.notes;
// 末尾の打ち切りは「ノーツが時刻の昇順に並んでいる」ことが前提。譜面エディタなどから
// 並び順が崩れた譜面が来た場合は絞り込まず、従来どおり全ノーツを見る(取りこぼさないため)。
if(run.notesAscending===undefined)run.notesAscending=notes.every((n,i)=>i===0||n.timeMs>=notes[i-1].timeMs);
let scanFrom=run.scanFrom||0;
while(scanFrom<notes.length){
  const head=notes[scanFrom],headEl=laneRefs.current[head.index];
  // 判定が終わっていることが先頭を進める条件。表示の後始末(非表示)が残っているあいだは進めない。
  // 要素そのものが無いノーツは隠す対象が無いので、判定さえ終わっていれば進めてよい
  // (要素が無いと永久に先頭が止まり、絞り込みがまるごと効かなくなっていた)。
  if(!(head.done&&(canvasNotes?head._rhythmCanvasSettled===true:(headEl?headEl._rhythmHidden===true:true))))break;
  scanFrom++;
}
run.scanFrom=scanFrom;
// 速さの表(試作)があるときは、見た目の位置 S で打ち切る。戻る区間のある表は「この先いちばん手前へ来る位置」で打ち切る(戻らない表では S そのもの)
const scanHorizonMs=visualTime+travelMs*1.2,scanHorizonScroll=rhythmScrollNowMax(visualTime)+travelMs*1.2,scrollTable=!!RHYTHM_SCROLL.points;
// 押さえている HOLD/SLIDE を集めて、押さえている間の音(高い「シャラシャラ」)へ渡す(2026-09-28)。
// 渡すだけで、判定・スコアには触らない。並びは使い回す(毎フレーム配列を作らない)
const heldNotes=heldNotesRef.current;heldNotes.length=0;
for(let i=scanFrom;i<notes.length;i++){
  const note=notes[i];
  if(run.notesReady&&run.notesAscending&&(scrollTable?rhythmScrollMinAfter(note.timeMs)>scanHorizonScroll:note.timeMs>scanHorizonMs))break;
  perfScanned++;
  visitNote(note);
  // 指が帯から外れている間は、押さえている間の音を止める(2026-11-02 社長「外れても すーって音がなってて判定に入ってるように感じる」)。
  // 外れの判断は判定と同じ所(RHYTHM_GESTURE_RUNTIME の trackingBadSincePerf)を読む。戻ればまた一覧に入って鳴る
  if(!note.done&&note.activePointerId!==null&&note.type==='HOLD'&&rhythmNoteHasBody(note)&&!RHYTHM_GESTURE_RUNTIME.slideOffForIndex(note.index))heldNotes.push(note);
}
RHYTHM_NOTE_SE_RUNTIME.holdSync(heldNotes);
// 刻みの数え方: 押さえている帯の刻みを判定・コンボ・スコアへ入れる(comboTicksRef。押し終わりは判定の処理が残りを清算する)
if(run.tickRules)for(let i=0;i<heldNotes.length;i++)comboTicksRef.current(heldNotes[i]);
// ホールド・スライドで線(チェックポイント)を通ったとき、小さな光・小さな音・コンボの数字の軽いはねを出す(2026-10-17 社長「ホールドとかスライドで、
// 他ゲーはコンボ増えてくけど、あれのほうが爽快感はある」→ 案A: 見た目と音だけ。コンボの数・スコア・判定は変えない)。
// 印(note._rhythmTicks)は指の処理(evaluateCheckpoints)が、落とさずに通った線でだけ増やす。光はノーツの canvas の中(pushTick)、はねは今あるコンボの数字を animate で動かすだけ(画面の部品は足さない)。
// 軽量モードでは光とはねを出さない。演出量「最小」では弱い形で出す(音はタップ音の設定に従う)。
// 2026-10-17 社長「全然わかんないし音もないし」で、音を叩いた音の大きさに、光とはねをひとめで分かる強さに作り直した
// 曲がりの多い帯は線が約45msおきに来るので、1本の帯につき RHYTHM_HOLD_TICK_FX_GAP_MS に1回までにまとめる(光と音が忙しくなりすぎないように)
for(let i=0;i<heldNotes.length;i++){const note=heldNotes[i],ticks=Number(note._rhythmTicks)||0;if(!(ticks>(Number(note._rhythmTicksSeen)||0)))continue;note._rhythmTicksSeen=ticks;
  // CHAIN SLIDE(r1209-017)は節ごとに光らせる(まとめない)。音は節の判定と一緒に鳴らしてあるので、刻みの音は鳴らさない
  const nodeBand=rhythmNoteIsNodeBand(note);
  if(!nodeBand){if(frameNowMs-(Number(note._rhythmTickFxAt)||-1e9)<RHYTHM_HOLD_TICK_FX_GAP_MS)continue;}note._rhythmTickFxAt=frameNowMs;
  // 刻みごとの音は設定「刻みの音の大きさ」で鳴らす(既定0=鳴らさない。2026-10-17 社長「ださいからなくしていいよ」→「設定でいじれるように」)
  const slide=rhythmNoteIsSlide(note);if(!nodeBand)RHYTHM_NOTE_SE_RUNTIME.playTick(slide);
  if(settings.lightweightMode)continue;
  const weak=settings.effectAmount==='MINIMAL';
  const area=playAreaRef.current;
  if(area&&RHYTHM_CANVAS_RENDERER.hitsFor(area)){
    const color=nodeBand?'#ffffff':slide?'#f0abfc':'#67e8f9';
    if(eclipse&&slide&&rhythmSlideHasSky(note)){
      // 高さや左右が変わる帯の刻みは、板と同じ座標で描く。途中で離したら残さない。
      RHYTHM_CANVAS_RENDERER.pushTick({follow:note,color});
    }else{
      const at=run.audio?.songTimeMs?.()??note.timeMs,lineY=RHYTHM_JUDGMENT_LINE_Y.ratio;
      const span=slide?rhythmProjectSlideSpan(rhythmSlideExpectedLane(note,at),note,lineY,at):rhythmNoteVisualSpan(note,note.lane,lineY,at);
      RHYTHM_CANVAS_RENDERER.pushTick({center:span.center,width:span.width,color,skyHeight:rhythmNoteEffectHeight(note,eclipse,at)});
    }
  }
  const combo=comboRef.current;
  if(RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.tick(weak);
  else if(combo&&typeof combo.animate==='function'){try{combo._rhythmTickAnim?.cancel?.();combo._rhythmTickAnim=combo.animate(weak?[{transform:'scale(1)'},{transform:'scale(1.12)',offset:.25},{transform:'scale(1)'}]:[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.28)',filter:`brightness(1.9) drop-shadow(0 0 10px ${slide?'#f0abfc':'#67e8f9'})`,offset:.22},{transform:'scale(1)',filter:'brightness(1)'}],{duration:weak?160:240,easing:'ease-out'});}catch(_){}}
}
run.notesReady=true;
// 地上のノーツ → 空中の面と線(地上のノーツの上にだけ・地上を少し暗く) → 空中のノーツ(r1119-165)
if(skyCover){RHYTHM_CANVAS_RENDERER.drawSkyCover(skyCover);RHYTHM_CANVAS_RENDERER.drawSkyHits(travel.hitY);for(let i=0;i<skyDefer.length;i++)paintCanvasNote(skyDefer[i]);skyDefer.length=0;}
if(canvasReady&&RHYTHM_STAGE_HUD.active)RHYTHM_STAGE_HUD.draw(frameNowMs,'over',travel.rect,haloBack);
if(canvasNotes)RHYTHM_CANVAS_RENDERER.end();
RHYTHM_PERF.notes(perfScanned,perfDrawn,scanFrom,run.notesAscending);
// 押せている帯が変わったときだけ、道の光を付け直す(毎フレームは作り直さない)
if(settings.holdTrace===false){traceGround=0;traceSky=0;}
if(traceGround!==holdTraceRef.current.g||traceSky!==holdTraceRef.current.s){
  const groundChanged=traceGround!==holdTraceRef.current.g;holdTraceRef.current={g:traceGround,s:traceSky};
  // 地上: 押せている帯のサブレーンの道の光に印を付けて消す(指の位置の光・接触幅の光のどちらも CSS でまとめて止める)
  if(groundChanged&&!RHYTHM_STAGE_CANVAS.on){const area=playAreaRef.current;let nodes=glowNodesRef.current;if(area&&(!nodes||!nodes.length||!nodes[0].isConnected))nodes=glowNodesRef.current=Array.from(area.querySelectorAll('[data-rhythm-sublane-feedback]'));
    (nodes||[]).forEach((el,index)=>{const off=!!(traceGround>>index&1);if(off===(el.dataset.rhythmTraceOff==='true'))return;if(off)el.dataset.rhythmTraceOff='true';else delete el.dataset.rhythmTraceOff;});}
  // 空中: canvas に描く押した光から、押せている帯のサブレーンを外す
  setPressedLanes(pressedLanesNow());
}
// 無敵・我慢の残り時間と根性ストックは、毎フレームsetStateせずDOMへ直接書く。
// スコアやコンボと同じ頻度でReactを走らせると、そのぶんノーツの描画が遅れるため。
const badge=abilityBadgeRef.current;
// 能力の残り時間(右上)は、曲が動き出した最初のコマで空白1文字の場所を取り、自分だけの層にしておく(monSteadyOn・能力のあるマスモンがいるときだけ)。
// リザルトから「もう1度プレイ」すると要素が作り直されて hidden に戻るので、画面が出たときの1回ではなく、隠れていたらここで用意する
if(badge&&badge.hidden&&monSteadyOn&&monHasAbility){badge.hidden=false;badge.style.willChange='transform';if(!badge.textContent)badge.textContent='\u00a0';badge._rhythmBadgeText='';}
// 能力が1つも動いていないあいだは、文字列を組み立てること自体をやめる。
// 曲の大半は何も出ていないので、毎フレームの文字列生成と小数計算をまるごと省ける。
const hasAbilityBadge=badge&&(rhythmMonsterAbilityRemainingMs(run.abilities,'MUTEKI',songTimeMs)>0
  ||rhythmMonsterAbilityRemainingMs(run.abilities,'GAMAN',songTimeMs)>0
  ||rhythmMonsterAbilityRemainingMs(run.abilities,'HISSHI',songTimeMs)>0
  ||rhythmMonsterAbilityRemainingMs(run.abilities,'ITAZURA',songTimeMs)>0
  ||Number(run.abilities?.konjoStock)>0);
if(hudLook&&!hasAbilityBadge&&run.hudSecsOn){run.hudSecsOn=false;rhythmHudLookSecs(sideMonsterRefs.current,null,null);}
if(badge&&!hasAbilityBadge){
  // 層を残す形(monSteadyOn)では、消さずに空白1文字にする。出し入れすると上の帯が丸ごと並べ直しになる
  if(badge._rhythmBadgeText!==''){badge.textContent=monSteadyOn?'\u00a0':'';badge._rhythmBadgeText='';}
  if(!monSteadyOn&&!badge.hidden)badge.hidden=true;
}
if(hasAbilityBadge){
  const mutekiMs=rhythmMonsterAbilityRemainingMs(run.abilities,'MUTEKI',songTimeMs),gamanMs=rhythmMonsterAbilityRemainingMs(run.abilities,'GAMAN',songTimeMs),hisshiMs=rhythmMonsterAbilityRemainingMs(run.abilities,'HISSHI',songTimeMs),itazuraMs=rhythmMonsterAbilityRemainingMs(run.abilities,'ITAZURA',songTimeMs);
  if(hudLook){run.hudSecsOn=true;rhythmHudLookSecs(sideMonsterRefs.current,run.abilityOwners,{MUTEKI:mutekiMs,GAMAN:gamanMs,HISSHI:hisshiMs,ITAZURA:itazuraMs},hudKonjoPlate&&Number(run.abilities?.konjoStock)>0);}
  const text=[mutekiMs>0?`無敵 ${(mutekiMs/1000).toFixed(1)}s`:'',gamanMs>0?`我慢 ${(gamanMs/1000).toFixed(1)}s`:'',hisshiMs>0?`必死 ${(hisshiMs/1000).toFixed(1)}s`:'',itazuraMs>0?`いたずら ${(itazuraMs/1000).toFixed(1)}s`:'',Number(run.abilities?.konjoStock)>0?'根性 ストック':''].filter(Boolean).join(' / ');
  if(badge._rhythmBadgeText!==text){rhythmSetText(badge,text);badge._rhythmBadgeText=text;}
  if(!monSteadyOn&&badge.hidden!==(text===''))badge.hidden=text==='';
}
// 両サイドのマスモン: 能力が効いている枠だけを光らせる。
// 毎フレーム属性を書くと、そのぶん塗り直しが増える。**変わった瞬間だけ**書く。
if(settings.sideMonsterAbilityHighlight&&sideMonsterRefs.current.length){
  const owners=run.abilityOwners||{};
  const active=new Set();
  if(rhythmMonsterAbilityRemainingMs(run.abilities,'MUTEKI',songTimeMs)>0&&owners.MUTEKI)active.add(owners.MUTEKI);
  if(rhythmMonsterAbilityRemainingMs(run.abilities,'GAMAN',songTimeMs)>0&&owners.GAMAN)active.add(owners.GAMAN);
  if(rhythmMonsterAbilityRemainingMs(run.abilities,'HISSHI',songTimeMs)>0&&owners.HISSHI)active.add(owners.HISSHI);
  if(rhythmMonsterAbilityRemainingMs(run.abilities,'ITAZURA',songTimeMs)>0&&owners.ITAZURA)active.add(owners.ITAZURA);
  if(Number(run.abilities?.konjoStock)>0&&owners.KONJO)active.add(owners.KONJO);
  if(run.abilityFlashSlot&&songTimeMs<Number(run.abilityFlashUntilMs))active.add(run.abilityFlashSlot);
  const signature=[...active].sort().join(',');
  if(run.sideMonsterActiveSignature!==signature){
    run.sideMonsterActiveSignature=signature;RHYTHM_FRAME_DIAG.cue('side');
    sideMonsterRefs.current.forEach((el,index)=>{
      if(!el)return;
      const want=active.has(index+1)?'1':'0';
      if(el.dataset.rhythmSideActive!==want)el.dataset.rhythmSideActive=want;
    });
  }
}
const playEndTimeMs=Number.isFinite(Number(song.playDurationMs))?Number(song.playDurationMs):chart.durationMs;
/* 曲の進みぐあい(スコアの下の細いバーと経過時間)。バーは0.5%動いたときだけ、時間は秒が変わったときだけ書き換える。
   ★バーは合成用のレイヤーを持たないので、書き換えるたびに画面全体の層が塗り直される(2026-09-25にトレースで確認)。
   0.1%刻みだと1秒に約7回。バーの幅は長くても120px前後なので、0.5%(1px未満)刻みで見た目は変わらない */
const progressEl=songProgressRef.current;
if(progressEl){const ratio=playEndTimeMs>0?Math.max(0,Math.min(1,songTimeMs/playEndTimeMs)):0;if(Math.abs(ratio-(progressEl._mhRatio||0))>=.005||ratio===1){progressEl._mhRatio=ratio;progressEl.style.transform=`scaleX(${ratio.toFixed(4)})`;}}
if(run.luckRushUntil!=null&&songTimeMs>=run.luckRushUntil){run.luckRushUntil=null;setLuckyRush(false);}
const timeEl=songTimeRef.current;
RHYTHM_PLAY_WATCH.timeMs=songTimeMs;RHYTHM_PLAY_WATCH.frames++;/* 読むだけの窓(上の RHYTHM_PLAY_WATCH) */
if(timeEl){const shownMs=Math.max(0,Math.min(playEndTimeMs,songTimeMs)),second=Math.floor(shownMs/1000);if(timeEl._mhSecond!==second){timeEl._mhSecond=second;rhythmSetText(timeEl,`${rhythmClockLabel(shownMs)}/${rhythmClockLabel(playEndTimeMs)}`);}}
/* 譜面より音源のほうが長い曲(デュラハンの2曲は音源をバトルと共用しているので切れない)は、
   終わりの手前から音量をなめらかに落とす。何もしないと曲の途中でぶつっと止まる。
   音源が譜面とほぼ同時に終わる曲では何もしない(自然な終わりをいじらない)。 */
const audioDurationMs=Number(run.audio.durationMs)||0;
if(!run.fadedOut&&audioDurationMs>playEndTimeMs+RHYTHM_END_FADE_MARGIN_MS
  &&songTimeMs>=playEndTimeMs-RHYTHM_END_FADE_MS){
  run.fadedOut=true;
  run.audio.fadeOut?.(RHYTHM_END_FADE_MS);
}
if(RHYTHM_PERF.enabled)RHYTHM_PERF.tick(performance.now()-perfTickStart,perfTickStart-frameNowMs);RHYTHM_FRAME_DIAG.tick(frameNowMs,perfTickStart?performance.now()-perfTickStart:NaN,songTimeMs);if(songTimeMs>=playEndTimeMs||run.audio.ended())finish();else frameRef.current=requestAnimationFrame(tick);};frameRef.current=requestAnimationFrame(tick);},[applyJudgment,chart.durationMs,finish,measureTravel,settings.frameRateMode,settings.stageEffect,settings.lightweightMode,settings.judgmentTimingOffsetMs,settings.noteSpeed,song.playDurationMs,stopFrame,tutorial,updateJudgmentBand]);
  const disposeRun=useCallback(()=>{rhythmSongPrepSignal(false,song.songId);rhythmSongPlaySignal(false,song.songId);if(songIntroRef.current&&rhythmSongIntroHolds===songIntroRef.current.holds)rhythmSongIntroHolds=null;songIntroRef.current=null;setSongIntro(null);stopFrame();RHYTHM_NOTE_SE_RUNTIME.holdStopAll(.03);clearJudgmentTimer();clearAbilityTimer();clearCountdown();RHYTHM_GESTURE_RUNTIME.clear();rhythmFloatingNotesClear();const run=runRef.current;if(run){run.finished=true;run.paused=true;run.activePointers.clear();run.standbyPointers?.clear();run.activeTouchInputs?.clear();run.outsideStartInputs?.clear();run.inputFeedbackState?.clear();if(!run.audioCarried)run.audio?.stop();}runRef.current=null;setPressedLanes([]);},[clearAbilityTimer,clearCountdown,clearJudgmentTimer,stopFrame]);
  /* プレイエリアが「遊べる大きさ」になるまで待つ。
     毎フレーム測り直し、整ったらすぐ返す。整わないまま上限に達したら、
     待ち続けて遊べなくなるより始めたほうがましなので諦めて返す。 */
  /* READY→3→2→1 と数えてから返す。
     途中で画面を離れた・作り直された(generationが変わった)ら false を返して、
     呼び出し側が曲を鳴らさずに終われるようにする */
  const runCountdown=(generation,steps=RHYTHM_COUNTDOWN_STEPS)=>new Promise(resolve=>{
    countdownResolveRef.current=resolve;
    const done=value=>{if(countdownResolveRef.current===resolve)countdownResolveRef.current=null;resolve(value);};
    let index=0;
    const step=()=>{
      if(!mountedRef.current||generation!==generationRef.current){countdownResolveRef.current=null;clearCountdown();done(false);return;}
      if(index>=steps.length){setCountdownStep(null);countdownTimerRef.current=null;done(true);return;}
      setCountdownStep(steps[index]);
      /* 3・2・1 の数字ごとに短い音を1回(READY は鳴らさない。2026-11-20 音の点検 F6)。ノーツの効果音OFF・音量0・全体ミュートでは playCue の中で鳴らない */
      if(rhythmCountdownCueOf(steps[index]))try{RHYTHM_NOTE_SE_RUNTIME.playCue('count');}catch{}
      index++;
      countdownTimerRef.current=setTimeout(step,RHYTHM_COUNTDOWN_STEP_MS);
    };
    step();
  });
  /* 幕が閉じるまで待つ。最短の時間が過ぎて(またはタップで飛ばして)準備が済んだら、または最長に達したら閉じる。
     見えている幕は RHYTHM_SONG_INTRO_CLOSE_MS かけて消してから返す。幕が無ければすぐ true。
     途中で画面を離れた・作り直された(generationが変わった)ら false */
  const waitSongIntro=generation=>new Promise(resolve=>{
    const finish=intro=>{if(intro&&rhythmSongIntroHolds===intro.holds)rhythmSongIntroHolds=null;songIntroRef.current=null;setSongIntro(null);resolve(true);};
    const step=()=>{
      if(!mountedRef.current||generation!==generationRef.current){resolve(false);return;}
      const intro=songIntroRef.current,now=rhythmSongIntroNow();
      if(!intro||intro.generation!==generation){finish(null);return;}
      if(intro.closingAt!=null){if(now>=intro.closingAt){finish(intro);return;}setTimeout(step,Math.max(16,intro.closingAt-now));return;}
      // ひとりで遊ぶときの見えている幕は、描かれた(shownAt)あとから最短を数えるので、描かれるまでは最短が過ぎたとみなさない(最長は今までどおり)
      const painted=!intro.visible||!intro.skippable||intro.shownAt!=null;
      const ready=now>=intro.maxEnd||((intro.skipped||(painted&&now>=intro.minEnd))&&rhythmSongIntroHoldsDone(intro.holds));
      if(ready){
        if(!intro.visible){finish(intro);return;}
        intro.closingAt=now+RHYTHM_SONG_INTRO_CLOSE_MS;setSongIntro(v=>v?{...v,closing:true}:v);
        setTimeout(step,RHYTHM_SONG_INTRO_CLOSE_MS);return;
      }
      setTimeout(step,Math.max(16,Math.min(50,(intro.skipped?intro.maxEnd:Math.max(intro.minEnd,now+50))-now)));
    };
    step();
  });
  // 幕をタップしたら閉じる(マルチは飛ばせない)。準備がまだなら、済むまでは「まもなく はじまります」で待つ
  const skipSongIntro=()=>{const intro=songIntroRef.current;if(intro&&intro.skippable&&!intro.skipped){intro.skipped=true;setSongIntro(v=>v?{...v,skipped:true}:v);}};
  const waitUntilPlayable=generation=>new Promise(resolve=>{
    const deadline=(typeof performance!=='undefined'?performance.now():Date.now())+RHYTHM_LAYOUT_WAIT_MAX_MS;
    const step=()=>{
      if(!mountedRef.current||generation!==generationRef.current){resolve(false);return;}
      const area=playAreaRef.current,line=judgmentLineRef.current;
      if(area&&line&&rhythmTravelLooksReady(RHYTHM_VIEW_ROTATION.rectOf(area),RHYTHM_VIEW_ROTATION.rectOf(line))){
        // 測り直させる。待っているあいだに覚えた値があれば、それは整う前のもの
        travelCacheRef.current=null;resolve(true);return;
      }
      if((typeof performance!=='undefined'?performance.now():Date.now())>=deadline){travelCacheRef.current=null;resolve(false);return;}
      if(typeof requestAnimationFrame==='function')requestAnimationFrame(step);else setTimeout(step,16);
    };
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(step);else setTimeout(step,16);
  });
  /* 演奏前の準備(2026-10-11・修理部)。曲の最初のコマで初めて起きていた重い仕事を、幕のあいだに済ませる。
     bot で測ると、曲の最初のコマの tick に「道の大きさを測る(measureTravel のレイアウトの強制)」「ノーツの canvas の描き込み先を作る」
     「板・光を初めて描く」が乗っていた(CPU4倍で 1コマ 60ms 超)。ここで同じ仕事を1回しておく。
     ・道の大きさは measureTravel が覚える(曲が始まるまで測り直さない。大きさが変わったときは今までどおり測り直す)
     ・ノーツの canvas は、本番と同じ設定で、曲の頭のノーツを種類ごとに1つずつ道の真ん中へ描き、同じ処理の中ですぐ消す(画面には出ない)
     失敗しても演奏は止めない(済んだ扱い)。幕を出した直後のコマを重くしないよう、1コマ待ってから始める */
  const prepareRun=generation=>new Promise(resolve=>{
    const t0=rhythmSongIntroNow();
    const finish=()=>{const p=prepareRef.current;if(p&&p.generation===generation)p.ms=Math.round(rhythmSongIntroNow()-t0);resolve(true);};
    const work=()=>{
      try{
        if(!mountedRef.current||generation!==generationRef.current){finish();return;}
        const travel=measureTravel(),run=runRef.current;
        if(canvasNotes&&travel&&travel.ready!==false&&run&&Array.isArray(run.notes)){
          const R=RHYTHM_CANVAS_RENDERER,live=settingsLiveRef.current||{};
          const opts={nowMs:rhythmSongIntroNow(),effect:settings.effectAmount,lightweight:settings.lightweightMode,maxDpr:noteCanvasMaxDprRef.current,sizeScale:settings.noteSize/100,bloom:live.noteBloom===true,motion:live.noteMotionFx===true,...rhythmFxRenderOptions(settings,live)};
          if(R.begin(travel.rect,opts)){
            const travelMs=rhythmTravelMsForSpeed(settings.noteSpeed),seen=new Set();
            const yPx=travel.spawnY+rhythmProjectTravelProgress(.6)*travel.travelPx;
            for(const note of run.notes){
              if(seen.size>=12)break;
              // 帯のある(ホールド・スライド)ノーツは形の計算が別なので、板だけ温める(帯は最初のコマで作る)
              const monster=typeof monsterForNote==='function'&&!!monsterForNote(note),kind=`${rhythmNoteVisualType(note)}|${monster?1:0}|${rhythmNoteIsWide(note)?1:0}|${rhythmFlickDir(note)||''}`;
              if(seen.has(kind))continue;seen.add(kind);
              const t=note.timeMs,geo=rhythmNoteCanvasGeometry({...note,type:rhythmNoteHasBody(note)?'TAP':note.type},yPx,note.lane,travel.rect,travel.noteHeight,null,{chartNowMs:t,visualTime:t,travelMs,spawnY:travel.spawnY,travelPx:travel.travelPx,gpu:false},0);
              const depthScale=Math.round((0.56+geo.scale*.44)*100)/100,brightness=Math.round((0.72+geo.scale*.28)*100)/100;
              R.drawNote(note,geo,{failed:false,monster,wide:rhythmNoteIsWide(note),pressed:false,heldMs:0,alpha:1,pop:null,depthScale,brightness});
            }
            R.end();
            // 描いたものは同じ処理の中で消す(次に画面へ出るのは消したあとの canvas)
            if(R.begin(travel.rect,opts))R.end();
          }
        }
        // 判定の文字: 最初のタップで初めて「その判定の見た目(グラデーション・光)」のスタイル計算と文字の形作りが起き、
        // ページ全体のレイアウトと重なって長いコマになっていた。見えない写しで判定ごとに1度ずつ計算させてから捨てる
        const area=playAreaRef.current,display=area&&area.querySelector('[data-rhythm-judgment-display]');
        if(area&&display){
          const sandbox=document.createElement('div');
          sandbox.setAttribute('aria-hidden','true');
          sandbox.style.cssText='position:absolute;inset:0;visibility:hidden;pointer-events:none;contain:strict;overflow:hidden';
          const copy=display.cloneNode(true);copy.removeAttribute('data-rhythm-judgment-display');sandbox.appendChild(copy);area.appendChild(sandbox);
          const text=copy.querySelector('[data-rhythm-judgment-text]'),sub=copy.querySelector('small');
          if(text){for(const j of RHYTHM_JUDGMENTS)for(const precise of ['','1']){text.dataset.judgment=j.id;text.dataset.judgmentPrecise=precise;text.dataset.halo='1';text.textContent=j.id;if(sub)sub.textContent='FAST 12ms';void text.offsetWidth;}}
          sandbox.remove();
        }
      }catch(e){}
      finish();
    };
    if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>work());else setTimeout(work,16);
  });
  // ビートクエストの番の演奏で、音の出口の時計が止まっていて始められなかった時は、1回だけ自動で用意し直す(用意の中で出口を作り直す)。
  // 2回目もだめなら false を返し、「この番をやり直す」の窓にまかせる(2026-12-27)
  const questAgainRef=useRef(0);
  //   held … 始まる直前に一時停止されていた。用意し直すと演奏が新しくなり、「止めている」印が消えて、窓が閉じて曲が鳴り出していた(2027-01-01)。次の演奏へ引き継ぐ
  const questHeldRef=useRef(0);
  const questStartAgain=(startBestValue,generation,held=false)=>{if(questAgainRef.current===generation||!mountedRef.current||generation!==generationRef.current)return false;questAgainRef.current=generation+1;questHeldRef.current=held?generation+1:0;void beginRun(startBestValue);return true;};
  // 始まりの途中で思わぬ失敗をしても、0:00 のまま止めずに「もう一度」の窓を出す(2026-12-27)
  const beginRun=startBestValue=>beginRunSteps(startBestValue).catch(e=>{
    console.error('[rhythm] 演奏を始められませんでした:',e);
    if(beginRunFailRef.current!==generationRef.current||!mountedRef.current)return;
    startLockRef.current=false;stopAudioWait();disposeRun();setView(v=>({...v,status:'error'}));
  });
  const beginRunSteps=async startBestValue=>{if(startLockRef.current)return;startLockRef.current=true;if(typeof MH_SCREEN_TRAIL!=='undefined')MH_SCREEN_TRAIL.push('play','start:'+String(song&&song.songId||'').slice(0,24));const generation=++generationRef.current;beginRunFailRef.current=generation;disposeRun();rhythmSongPrepSignal(true,song.songId);setLifeDownCount(0);setView({...initialView(),status:'loading'});hudRef.current.set(rhythmHudInitial());sceneMarkRef.current='';/* サビの光の印は画面の部品に付く。部品は演奏ごとに作り直されるので、覚えている印も戻す(戻さないと、もう1度遊んだ時の始まりだけ背景が明るい) */if(dungeon&&dungeon.quest&&dungeon.quest.turn&&typeof beatQuestPlayRestart==='function')beatQuestPlayRestart(dungeon.quest);stopAudioWait();audioSlowRef.current=false;audioWaitTimerRef.current=setTimeout(()=>{if(mountedRef.current&&generation===generationRef.current){audioSlowRef.current=true;setAudioWait(true);}},RHYTHM_AUDIO_SLOW_MS);
const normalAudio=async()=>{const audio=await Audio_.startRhythmTrack(song.bgmTrackId,settings.bgmVolume,{autoStart:false,chunked:song.chunkAudio===true,...(questAtMs>0?{atMs:questAtMs}:{}),...(rankTrial?{atMs:rankTrialAtMs,skipCrashSong:true}:{})});return audio;};
/* 曲が始まる前の幕。読み込みと同時に上げ、カウントダウンの前で閉じる(RHYTHM_SONG_INTRO_MS)。
   チュートリアル・タイミング調整は曲を見せる場面ではないので出さない */
{const introKey=`${song.songId}|${difficulty.id}`;
const introMs=tutorial||calibrating||(dungeon&&dungeon.quest&&dungeon.quest.turn)?0:(!multi&&rhythmSongIntroLastKey===introKey?RHYTHM_SONG_INTRO_RETRY_MS:RHYTHM_SONG_INTRO_MS);
const introShown=introMs>0&&rhythmSongIntroVisible(settings);
if(introMs>0)rhythmSongIntroLastKey=introKey;
// 演奏前の準備の受付を、この回のぶんとして開け直す(前の回の受付は捨てる)
const holds=new Set();rhythmSongIntroHolds=holds;
const introStart=rhythmSongIntroNow();
// 幕を出さない設定(軽量・演出「最小」)やチュートリアルでも、準備の待ちだけは同じ決め事で行う(見た目なしで待つ)。
// マルチは全員そろえるため、見た目の有無に関係なく同じ長さで待ち、準備では延ばさない
const introMinMs=introShown||multi?introMs:0;
songIntroRef.current={generation,holds,visible:introShown,skippable:!multi,skipped:false,closingAt:null,minMs:introMinMs,shownAt:null,
  minEnd:introStart+introMinMs,maxEnd:introStart+(multi?introMinMs:Math.max(introMinMs,RHYTHM_SONG_INTRO_MAX_MS))};
setSongIntro(introShown?{key:generation,ms:introMs,short:introMs<RHYTHM_SONG_INTRO_MS,skippable:!multi}:null);}/* 直し方の入れ切りは、ゲームが端末の直近の診断の記録から自分で決める(人が調整する前提にしない) */try{rhythmTouchFixAutoSet(rhythmTouchFixAutoFrom(await storeGet(RHYTHM_TOUCH_DIAG_KEY,[])));RHYTHM_VISUAL_CLOCK.reset();}catch{rhythmTouchFixAutoSet({});}/* ビートクエストのターン制は技の区間(quest.atMs)から鳴らす。用意のときにその位置を広げておく(頭から鳴らして seek すると曲が飛んで聞こえた・2026-12-13) */const questAtMs=dungeon&&dungeon.quest&&dungeon.quest.turn&&Number(dungeon.quest.atMs)>0?Number(dungeon.quest.atMs):0;const questAudioCurrent=dungeon?.quest?.turn?()=>mountedRef.current&&generation===generationRef.current:null;
// 古い番が設定の読込を終えても、次の番や別画面の音は触らない。
if(questAudioCurrent&&!questAudioCurrent())return;
const outletWas=questAudioCurrent?Audio_.outletMade():0;
let audio=questAudioCurrent?await Audio_.startRhythmTrack(song.bgmTrackId,settings.bgmVolume,{autoStart:false,chunked:song.chunkAudio===true,clip:song.clip||null,atMs:questAtMs,questCurrent:questAudioCurrent,questStopCarry:()=>{if(typeof beatQuestCarryStop==='function')beatQuestCarryStop();}}):await normalAudio();if(!mountedRef.current||generation!==generationRef.current){audio?.stop();return;}stopAudioWait();if(!audio){rhythmSongPrepSignal(false,song.songId);startLockRef.current=false;songIntroRef.current=null;/* 用意の途中で、触った時の直しが出口を作り直した時 */if(questAudioCurrent&&Audio_.outletMade()!==outletWas&&questStartAgain(startBestValue,generation))return;setSongIntro(null);setView(v=>({...v,status:'error'}));return;}const startBest=normalizeRhythmBestRecord(startBestValue);/* 入力の記録(デバッグ設定で入れたときだけ。rhythm-mode.js の RHYTHM_INPUT_REC) */try{RHYTHM_INPUT_REC.begin(playAreaRef.current,()=>Number(audio.songTimeMs())||0,{songId:song.songId,difficultyId:difficulty.id,mirror:!!mirrorOn,assist:!!assistOn,offsetMs:Number(settings.judgmentTimingOffsetMs)||0,debugPlay:!!debugPlay,settings:(()=>{try{return JSON.parse(JSON.stringify(settings));}catch{return null;}})()});}catch{}RHYTHM_FRAME_DIAG.reset();RHYTHM_TIMING_DIAG.reset();RHYTHM_TIMING_DIAG.meta(audio.info?.());RHYTHM_TOUCH_BRIDGE.reset();/* ビートダンジョンの素の数え(装備・強化を除いた点・2026-12-19・39-rhythm-dungeon-effects.jsx)。数えない階は null */const bareOff=!tutorial&&!calibrating&&!debugPlay&&typeof rhythmDungeonBareOn==='function'?rhythmDungeonBareOn(dungeonRef.current,{assist:assistOn,buddyLane:dungeonRef.current&&Number.isInteger(dungeonRef.current.buddyLane)?dungeonRef.current.buddyLane:null,chartCurses:dungeonChartCurses}):'';const tickRules=rhythmTickRulesActive();rhythmFloatingNotesClear();runRef.current={audio,heroSeed:Math.random(),tickRules,bare:bareOff==='on'?rhythmDungeonBareStart():null,bareOff,notes:makeRuntimeNotes(tickRules),tickJust:0,tickMiss:0,tickTotal:null,activePointers:new Map(),standbyPointers:new Map(),activeTouchInputs:new Set(),inputTimes:[],combo:0,maxCombo:0,counts:emptyCounts(),fast:0,slow:0,precise:0,deltas:[],life:dungeonStartLife,lifeDepleted:false,score:0,lockedScore:0,scoreOffset:0,abilities:createRhythmMonsterAbilityState(),konjoOwnerName:'',finished:false,paused:false,generation,startBest,startBestScore:startBest.bestScore};if(specialFx&&typeof rhythmMarkChargeNotes==='function')runRef.current.charge={zones:rhythmMarkChargeNotes(runRef.current.notes,specialFx),hits:[],fin:[],key:''};laneRefs.current.forEach(el=>{if(el){el.style.display='block';el.style.opacity='0';el.style.filter='';/* styleを直接書き戻したら、「前に何を書いたか」の控えも一緒に捨てる。   控えだけ古いまま残ると、値が同じだと判断して書き込みを飛ばし、   実際の見た目とズレたまま固まる(例: 透明のまま出てこない)ため */el._rhythmHidden=false;el._rhythmOpacity=undefined;el._rhythmWillChange=undefined;el._rhythmFailedFlag=undefined;el._rhythmClearFlag=undefined;delete el.dataset.rhythmClear;el._rhythmHoldBody=undefined;el._rhythmHoldFilter=undefined;el._rhythmDepthScale=undefined;el._rhythmDepthBrightness=undefined;el._rhythmTransform=undefined;el._rhythmSlideBody=undefined;}});if(canvasNotes)RHYTHM_CANVAS_RENDERER.clear();rhythmLayoutPlayArea(playAreaRef.current);updateJudgmentBand(measureTravel(),rhythmTravelMsForSpeed(settings.noteSpeed));
/* 使い回すヒットエフェクトを先に作っておく。曲の途中で10個まとめて作ると、そこで一瞬引っかかる */
rhythmEnsureHitEffects(playAreaRef.current);
/* 光のスプライトも先に焼いておく。曲の中で「その種類のノーツが初めて出た瞬間」に作ると
   そこで数ms引っかかる(モンスターノーツは3枚まとめて作るのでいちばん重い)。
   カウントダウン(READY→3→2→1 の3.2秒)のあいだに済ませるので、プレイヤーには見えない。
   ★描くときと同じ設定を渡す。キャッシュのキーは種類と画素密度だけなので、
     違う設定で焼くとそのまま曲の終わりまで使われてしまう(2026-09-12) */
if(canvasNotes)RHYTHM_CANVAS_RENDERER.warmSprites({effect:settings.effectAmount,lightweight:settings.lightweightMode,tapLight:rhythmTapLightOnly(settings)||!['AUTO','NONE'].includes(rhythmFxPick(settings,'burst')),maxDpr:noteCanvasMaxDpr});
/* 月蝕の板の絵も、この譜面で出る分を曲の前に小分けに焼く(2026-12-22)。演奏中に初めて出た瞬間に焼いていて、そのたびに引っかかっていた */
if(canvasNotes)RHYTHM_CANVAS_RENDERER.warmPlates(runRef.current&&runRef.current.notes);
/* モンスターノーツの顔の絵も GPU へ渡しておく(焼き上がりが描き込み先より先だったときの分。渡してあれば何もしない) */
if(canvasNotes)faceBitmapsRef.current.forEach(face=>{if(face){RHYTHM_CANVAS_RENDERER.preloadImage(face.plain);RHYTHM_CANVAS_RENDERER.preloadImage(face.glow);}});
/* 長いスライドの帯も GPU へ置いておく(2026-10-18 社長の決定)。画面に入った1コマで形を作って送ると、iPhone で止まっていた(Sheriruth HELL の106秒あたり)。GPU の帯を使っていなければ何もしない */
if(canvasNotes)RHYTHM_CANVAS_RENDERER.warmSlideBands(runRef.current&&runRef.current.notes);
primeAbilityFlash();
/* カットインの絵は、出るまで見えない(visibility:hidden)ので、端末によっては**初めて出る瞬間**に画像を読み解く。
   取った瞬間に重ならないよう、演奏の前に読み解いておく(2026-10-13 社長報告「モンスターノーツを取った瞬間に一瞬かくつく」) */
cutInRefs.current.forEach(el=>{const img=el&&el.querySelector('img');if(img&&typeof img.decode==='function')img.decode().catch(()=>{});});
/* 両サイドのマスモンが跳ねる速さを曲の1拍へ合わせる。   プレイ開始時に一度書くだけで、あとはCSSアニメーションが回すので毎フレームのJSは走らない */
const sideBeatMs=rhythmSideMonsterBeatMs(song.bgmTrackId);
sideMonsterRefs.current.forEach(el=>{if(el){el.style.setProperty('--rhythm-side-beat',`${sideBeatMs}ms`);el.dataset.rhythmSideActive='0';el.dataset.rhythmSideHit='0';el.dataset.rhythmSidePhase='intro';}});
/* 判定ラインも同じ1拍で脈打たせる。ここで一度書くだけで、あとはCSSが回す。
   変わるのは厚み(scaleY)と濃さ(opacity)だけなので、判定の位置は動かない */
if(judgmentLineRef.current)judgmentLineRef.current.style.setProperty('--rhythm-beat',`${sideBeatMs}ms`);
if(!questAudioCurrent)startLockRef.current=false;setView({...initialView(),status:'playing'});hudRef.current.set(rhythmHudInitial());
/* ラッキーラッシュは1曲ごとに0から(リスタートで前のゲージ・RUSHを持ち越さない) */
setLuckyRush(false);setLuckyBanner(null);if(luckBannerElRef.current)luckBannerElRef.current.dataset.on='0';if(luckGaugeRef.current)luckGaugeRef.current.style.transform='scaleX(0)';if(luckPointsRef.current){luckPointsRef.current._mhLuck=0;luckPointsRef.current.textContent='0pt';}
/* ここまでで画面の中身はそろっているが、実際に置かれる大きさが決まるのは次の描画のあと。
   絵の読み込み・レイアウトの反映が終わる前に曲を鳴らし始めると、ノーツを正しい場所へ
   置けないまま曲だけ進み、MISSが積み上がる(2026-09-05・実機の指摘)。
   遊べる形になるまで待ってから鳴らす。待てない端末のために上限も置く */
await waitUntilPlayable(generation);
if(!mountedRef.current||generation!==generationRef.current){audio.stop();return;}
/* 演奏前の準備(デバッグの切り替え「する」のとき)。曲の最初のコマで初めて起きていた重い仕事を、幕のあいだに済ませる。
   幕の口(rhythmSongIntroHold)へ渡すので、幕は準備が済むまで閉じない(最長は幕の決め事どおり) */
/* ★準備でなにか失敗しても、例外で止めずに今までどおり曲を始める(済んだ扱い) */
try{if(prepareOn){const promise=prepareRun(generation).catch(()=>true);prepareRef.current={generation,promise,done:false,ms:null,waitMs:0};promise.then(()=>{const p=prepareRef.current;if(p&&p.generation===generation)p.done=true;});rhythmSongIntroHold(promise);}
else prepareRef.current=null;}catch(e){prepareRef.current=null;}
/* 用意した曲を、いまの音の出口で鳴らせるか(2026-12-27 r1226 HEROES' HORIZON が1回目だけ始まらない)。用意してから鳴らすまでの数秒に、音の自動の直しが出口を作り直すと、
   用意した曲は閉じた古い出口に残り、曲も譜面も 0:00 のまま止まっていた。曲名の幕の裏で確かめ、だめなら新しい出口で用意し直す(幕は済むまで待つ)。3・2・1 の裏でももう一度見る。
   ビートクエストのターン制は、自分の確かめ(canStartQuest・questValid)があるので通さない */
const liveRun=()=>mountedRef.current&&generation===generationRef.current;
/* 始められなかった訳。出口は動いているのに用意し直せない時は、曲が届かなかった(電波の文)。ほかは音の出口が動かない(音の準備の文・2026-12-27) */
let errorWhy='sound';
const swapAudio=async()=>{const next=await normalAudio();if(!liveRun()){next?.stop();return false;}audio.stop();if(!next){if(Audio_.isContextRunning())errorWhy='load';return false;}audio=next;if(runRef.current)runRef.current.audio=next;return true;};
const checkAudio=async()=>{errorWhy='sound';if(!audio.usable()&&!await swapAudio())return false;if(await audio.clockMoves())return true;if(!liveRun())return false;
  if(audio.usable()&&!await Audio_.healBeforeRhythm())return false;return liveRun()&&await swapAudio()&&await audio.clockMoves();};
const curtainCheck=questAudioCurrent?Promise.resolve(true):checkAudio().catch(()=>false);
if(!questAudioCurrent)rhythmSongIntroHold(curtainCheck);
/* 画面がそろってから READY→3→2→1 と数え、そのあとで曲を鳴らす。
   選んだ瞬間に曲が始まると構える間が無い(2026-09-05・ユーザー指摘)。
   ここで数えているあいだにレイアウトも完全に固まる */
/* 幕がまだ上がっていれば、閉じるのを待ってから数える。読み込みに時間がかかった端末ではもう閉じている */
if(!await waitSongIntro(generation)){audio.stop();return;}
if(!mountedRef.current||generation!==generationRef.current){audio.stop();return;}
/* 幕が最長で閉じても準備が残っていたら、READY を出す前にもう一度だけ待つ(上限 RHYTHM_PREPARE_WAIT_MAX_MS)。
   READY→3→2→1→曲 の間隔は変えない(合図の直後に曲が鳴らない間ができると構えがずれる・マクアケと決めた)。
   マルチは全員の時間をそろえるので待たない(準備は裏で続く)。待った時間は診断(stats.frame.prepWaitMs)に残す */
{const prep=prepareRef.current;if(prep&&prep.generation===generation&&!prep.done&&!multi){const t0=rhythmSongIntroNow();
  await Promise.race([prep.promise,new Promise(resolve=>setTimeout(resolve,RHYTHM_PREPARE_WAIT_MAX_MS))]);prep.waitMs=Math.round(rhythmSongIntroNow()-t0);
  if(!mountedRef.current||generation!==generationRef.current){audio.stop();return;}}}
/* ビートクエストの遊び方の案内(社長 12/15「説明中にノーツが流れてくる。まず説明して、そのあとに『叩いてみて』」)。説明が出ている間は曲もノーツも始めず、「次へ」で動き出す。
   案内が要らない番は null が返り、待たない(80-screen-rhythm-quest.jsx の beatQuestPlayGate) */
{const gq=dungeonRef.current&&dungeonRef.current.quest;const gate=gq&&gq.turn&&typeof beatQuestPlayGate==='function'?beatQuestPlayGate(gq):null;if(gate&&typeof gate.then==='function'){const permitted=await gate.catch(()=>true);if(permitted===false||!mountedRef.current||generation!==generationRef.current){audio.stop();return;}}}
/* ビートクエストのターン制は 3・2・1 を出さない(r1213-001 追記6「毎回321ってなるのテンポ悪い」)。譜面の頭に2拍の助走がある */
/* オプションの中の見本(lineAdjust.quick)も、くり返すたびに数えない */
if(questAudioCurrent){if(dungeonRef.current.quest.rush&&!(lineAdjustRef.current&&lineAdjustRef.current.quick)&&!await runCountdown(generation)){audio.stop();return;}}
else{
  // 幕の間の確かめが残っていれば、3・2・1 を出す前に待つ。マルチは全員の時間をそろえるので待たず、3・2・1 の裏で続ける
  const counts=!(lineAdjustRef.current&&lineAdjustRef.current.quick);let ok=multi?true:await curtainCheck;
  for(let round=0;ok;round++){
    if(!liveRun()){audio.stop();return;}
    const check=multi&&round===0?curtainCheck.then(good=>good&&checkAudio()).catch(()=>false):checkAudio().catch(()=>false);
    if(counts&&(round===0||!multi)&&!await runCountdown(generation)){audio.stop();return;}
    const since=rhythmSongIntroNow();ok=await check;
    // 数えている間に出口が替わって用意し直した時は、ひとりで遊ぶ時だけもう一度数える(数え終わってから間があくと、構えがずれる)
    if(ok&&audio.usable()&&(multi||!counts||rhythmSongIntroNow()-since<=RHYTHM_AUDIO_RECHECK_MS))break;
    if(round>=2)ok=false;
  }
  if(!liveRun()){audio.stop();return;}
  if(!ok){disposeRun();setView(v=>({...v,status:'error',errorWhy}));return;}
}
if(!mountedRef.current||generation!==generationRef.current){audio.stop();return;}
rhythmSongPrepSignal(false,song.songId);
if(questAudioCurrent){
  if(questHeldRef.current===generation){questHeldRef.current=0;pause();} // 用意し直す前に止められていた: 鳴らす前に、同じ一時停止の窓へ戻す
  const ready=audio.canStartQuest?await audio.canStartQuest():true;
  if(!questAudioCurrent()){audio.stop();return;}
  let started=false;
  try{started=ready&&(!audio.questValid||audio.questValid())&&audio.start()!==false;}catch{}
  startLockRef.current=false;
  if(!started){const held=!!(runRef.current&&runRef.current.audio===audio&&runRef.current.paused);disposeRun();if(!questStartAgain(startBestValue,generation,held))setView(v=>({...v,status:'error'}));return;}
  audio.questDidStart?.();
  // 上の確認を待つ間に一時停止されていたら、鳴り始めた所ですぐ止める(前は窓の裏で曲が進み、再開すると最初のノーツが過ぎていた・2026-12-29)
  if(runRef.current&&runRef.current.audio===audio&&runRef.current.paused)audio.pause();
}else if(audio.start()===false){disposeRun();setView(v=>({...v,status:'error'}));return;}
/* ビートクエストのターン制(T1・r1211-026): 技の短い譜面は、ボスの曲の決まった区間から鳴らす(39-beat-quest-turn.jsx)。区間の位置は用意のときに渡してある(startRhythmTrack の atMs)。
   前の番から預かって流れ続けている曲は、いきなり止めずに短く消してから止める(新しい区間の頭と重ねてつなぐ) */if(dungeonRef.current&&dungeonRef.current.quest&&dungeonRef.current.quest.turn){if(typeof beatQuestCarryFade==='function')beatQuestCarryFade(BEAT_QUEST_CARRY_FADE_MS);else if(typeof beatQuestCarryStop==='function')beatQuestCarryStop();}
songStartedOnceRef.current=true;
if(dungeonRef.current&&typeof dungeonRef.current.onSongStart==='function')void dungeonRef.current.onSongStart();
rhythmSongPlaySignal(true,song.songId);
scheduleTick();
/* 鳴らしたのに曲の時計が 0 のまま動かない時(鳴らす直前に端末が音を取り上げた時など)も、止まったままにせず「もう一度」の窓を出す。ターン制は自分の確かめがある */
if(!questAudioCurrent)setTimeout(async()=>{
  const run=runRef.current,stuck=()=>liveRun()&&run&&runRef.current===run&&!run.finished&&!run.paused&&!document.hidden&&!(run.audio.rawSongTimeMs()>0);
  if(!stuck()||await audio.clockMoves()||!stuck())return;
  songStartedOnceRef.current=false;disposeRun();void Audio_.healBeforeRhythm();setView(v=>({...v,status:'error',errorWhy:'sound'}));
},RHYTHM_AUDIO_STUCK_MS);};
  // rhythmChartSwitchHold: 演奏のあいだは「時刻で入れ替わる譜面」の答えを固定する。
  // 曲の途中で切り替えの時刻をまたいでも、総ノーツ数とレベルが変わらないようにするため
  // (data/rhythm-mode.js の RHYTHM_SWITCHING_CHARTS)。
  // プレイボット(tools/playbot)が人のように演奏するための、読み取り専用の参照(2026-10-07)。
  // 曲の再生位置とノーツの一覧を外から読めるようにするだけで、ゲームの動きは何も変わらない
  // (押すのはボットの側で、ふつうの指と同じ pointerdown を演奏エリアへ送る)。
  // 26-supabase.jsx の window.__mhTestHooks と同じ置き場所を使う
  // ★出るときは、置いた読み取り口を全部外す(2026-12-08 r1207-008 ビート部)。rhythmTickCounts だけ外し忘れていて、
  //   window からこの関数 → glowNodesRef → 演奏画面の部品(約440個と canvas)が、HOME へ戻っても持たれ続けていた。
  //   自分が置いた物のときだけ外す(次の演奏画面が先に置き直していたら触らない)
  useEffect(()=>{
    let mine=null;
    try{if(typeof window!=='undefined'){mine={
      // 演奏前の準備の結果(読むだけ・bot の前後比べ用): したか・かかった時間・READY の前に待った時間
      rhythmPrepare:()=>{const p=prepareRef.current;return {on:prepareOn,ms:p?p.ms:null,waitMs:p?p.waitMs:null,done:p?!!p.done:null};},
      rhythmSongMs:()=>{const run=runRef.current;return run&&!run.finished&&!run.paused?Number(run.audio.songTimeMs())||0:null;},
      // 1ノーツずつの判定とずれ(読むだけ)。モンヒロくんが「自分が押した時刻・位置」と見比べて、
      // 押したのに取れない・判定のずれ・ホールドが切れた、を数える(tools/playbot/lib/feel.js・2026-10-07)
      rhythmNoteResults:()=>{const run=runRef.current;return run?run.notes.map(note=>({index:note.index,done:!!note.done,judgment:note._rhythmFinalJudgment??null,deltaMs:Number.isFinite(note._rhythmDeltaMs)?note._rhythmDeltaMs:null,holdJudgment:note.holdJudgment??null,holdDeltaMs:Number.isFinite(note.holdDeltaMs)?note.holdDeltaMs:null,endTimeMs:Number.isFinite(note.endTimeMs)?note.endTimeMs:null,releaseTargetMs:Number.isFinite(note._rhythmReleaseTargetMs)?note._rhythmReleaseTargetMs:null,endFlick:note.endFlick===true,releaseDone:note._rhythmReleaseDone===true,releaseJudgment:note._rhythmReleaseJudgment??null,releaseDeltaMs:Number.isFinite(note._rhythmReleaseDeltaMs)?note._rhythmReleaseDeltaMs:null})):null;},
      rhythmTickCounts:()=>{const run=runRef.current;return run?{rules:!!run.tickRules,just:run.tickJust||0,miss:run.tickMiss||0,total:run.tickTotal??rhythmComboTickTotal(run.notes),combo:run.combo,maxCombo:run.maxCombo,score:run.score}:null;},
      rhythmNotes:()=>{const run=runRef.current;return run?run.notes.map(note=>({index:note.index,type:note.type,ticks:Number(note._rhythmTicks)||0,timeMs:note.timeMs,skyHeight:rhythmNoteSkyHeight(note),endTimeMs:note.endTimeMs,lane:note.lane,subLane:note.subLane,subLaneWidth:note.subLaneWidth,slidePoints:Array.isArray(note.slidePoints)?note.slidePoints.map(pt=>({timeMs:pt.timeMs,lane:pt.lane})):null,done:!!note.done})):null;},
    };window.__mhTestHooks={...(window.__mhTestHooks||{}),...mine};}}catch(_){}
    return()=>{try{const hooks=window.__mhTestHooks;if(hooks&&mine)for(const key of Object.keys(mine))if(hooks[key]===mine[key])delete hooks[key];}catch(_){}
      // 指の光の部品の覚えも手放す(data/rhythm-mode.js の RHYTHM_TOUCH_SPAN_RUNTIME。上の読み取り口と同じく演奏画面を持ち続けていた)
      try{if(typeof RHYTHM_TOUCH_SPAN_RUNTIME!=='undefined'&&RHYTHM_TOUCH_SPAN_RUNTIME.releaseScreen)RHYTHM_TOUCH_SPAN_RUNTIME.releaseScreen();}catch(_){}};
  },[]);
  // 自動の手には譜面のノーツそのものを渡す(2026-11-23 r1119-145)。読み取り口 rhythmNotes の控えには払う向き(flickDir)・終点フリック・
  // スライドの点の空中の高さが無く、左右のフリック(ダブルフリック)を上へ払い、空中スライドを地上で押して MISS になっていた(音も鳴らなかった)
  useEffect(()=>{
    if(!previewHands||typeof window==='undefined'||typeof rhythmPreviewHandsStart!=='function')return undefined;
    let stop=null;
    const wait=setInterval(()=>{if(stop)return;const ms=window.__mhTestHooks&&window.__mhTestHooks.rhythmSongMs?window.__mhTestHooks.rhythmSongMs():null;if(ms!=null&&playAreaRef.current){stop=rhythmPreviewHandsStart(playAreaRef.current,{notes:chart&&Array.isArray(chart.notes)?chart.notes:null});clearInterval(wait);}},100);
    return()=>{clearInterval(wait);if(stop)stop();};
  },[previewHands]);
  /* ビートダンジョンの「助手と一緒に」(段5): 決めた1レーンの地上のノーツだけを、見本と同じ自動の手で叩く。点数を下げる割合は結果で渡す */
  const dungeonBuddyLane=dungeon&&Number.isInteger(dungeon.buddyLane)&&!tutorial&&!calibrating?dungeon.buddyLane:null;
  const dungeonBuddyNotes=useMemo(()=>dungeonBuddyLane!==null&&typeof rhythmDungeonBuddyNotes==='function'&&chart&&Array.isArray(chart.notes)?rhythmDungeonBuddyNotes(chart.notes,dungeonBuddyLane):[],[chart,dungeonBuddyLane]);
  const dungeonBuddyShareRef=useRef(0);dungeonBuddyShareRef.current=dungeonBuddyNotes.length&&chart&&chart.totalNotes>0?Math.min(1,dungeonBuddyNotes.length/chart.totalNotes):0;
  useEffect(()=>{
    if(!dungeonBuddyNotes.length||previewHands||typeof window==='undefined'||typeof rhythmPreviewHandsStart!=='function')return undefined;
    let stop=null;
    const wait=setInterval(()=>{if(stop)return;const ms=window.__mhTestHooks&&window.__mhTestHooks.rhythmSongMs?window.__mhTestHooks.rhythmSongMs():null;if(ms!=null&&playAreaRef.current){stop=rhythmPreviewHandsStart(playAreaRef.current,{notes:dungeonBuddyNotes});clearInterval(wait);}},100);
    return()=>{clearInterval(wait);if(stop)stop();};
  },[dungeonBuddyNotes]);
  useEffect(()=>{mountedRef.current=true;rhythmChartSwitchHold(true);if(!(lineAdjust&&lineAdjust.phase==='set'))beginRun(bestRecord);return()=>{mountedRef.current=false;clearTimeout(audioWaitTimerRef.current);rhythmChartSwitchHold(false);++generationRef.current;startLockRef.current=false;disposeRun();};},[]);
  // 演奏中にアプリを離れた(画面が隠れた)回数を診断で数える。直し方 autoPauseOnHidden を入れた端末では、離れた時点で自動で一時停止する
  // (既定は切ってある。入れる前は、Androidは裏でも曲が進んで戻ると大量のMISSになる・iOSは時計が止まる、という推測を診断で確かめる段階。2026-10-07)
  // 依存を持たせず毎回つけ直すのは、いつも最新の pause を呼ぶため
  useEffect(()=>{
    if(typeof document==='undefined')return undefined;
    const onVisibility=()=>{
      if(!document.hidden)return;
      const run=runRef.current;
      if(!run||run.finished||run.paused)return;
      RHYTHM_TIMING_DIAG.hidden();
      if(rhythmTouchFixOn('autoPauseOnHidden'))pause();
    };
    document.addEventListener('visibilitychange',onVisibility);
    return()=>document.removeEventListener('visibilitychange',onVisibility);
  });
  // 曲鑑賞の「-10秒・+10秒」(r1119-112)。鑑賞のときだけ使う。音源を移し、ノーツを作り直して、移した先より前のノーツは
  // 判定せずに済んだことにする(MISS にしない)。自動の手は曲の時刻が跳んだのを見て、移した先から叩き直す(30-rhythm-preview-hands.jsx)
  const listenSeek=async deltaMs=>{const run=runRef.current;
    if(!listenMode||!run||run.finished||run.paused||!run.audio||typeof run.audio.seek!=='function')return;
    if(countdownStep!==null||songIntroRef.current)return;
    const nowMs=Number(run.audio.songTimeMs())||0;const lastNote=run.notes.reduce((m,n)=>Math.max(m,Number(n.endTimeMs)||0,Number(n.timeMs)||0),0);
    const limit=Math.max(0,Math.min(Number(run.audio.durationMs)||lastNote+2000,lastNote+2000)-3000);
    const target=Math.max(0,Math.min(limit,nowMs+deltaMs));
    RHYTHM_NOTE_SE_RUNTIME.holdStopAll(.03);run.activePointers.clear();run.standbyPointers?.clear();run.activeTouchInputs?.clear();run.outsideStartInputs?.clear();run.inputFeedbackState?.clear();run.activePointerFeedback?.clear();run.activePointerSkyFeedback?.clear();liveTouchSkySubLanesRef.current=[];setPressedLanes([]);
    const notes=makeRuntimeNotes(run.tickRules);
    notes.forEach(note=>{if((Number(note.timeMs)||0)<target-30){note.done=true;note._rhythmCanvasSettled=true;}});
    /* その譜面だけの演出(r1119-141): 作り直したノーツに印を付け直し、溜めた数と弾けた印を移った先に合わせる(ミハリ: 送った後にききノーツが出なかった)。
       移った先より前に終わった区間は弾けたことにする・移った先の区間はそこまでのききノーツを取れた数にする(鑑賞は自動の手が全部取る)・後の区間は空から */
    if(run.charge&&specialFx&&typeof rhythmMarkChargeNotes==='function'){const zones=rhythmMarkChargeNotes(notes,specialFx);run.charge.zones=zones;run.charge.key='';
      zones.forEach((q,k)=>{run.charge.fin[k]=q.finaleMs<target-30;run.charge.hits[k]=run.charge.fin[k]||target<q.from?0:notes.filter(n=>n._mhZone===k&&n._mhCharge===1&&n.done).length;});}
    run.notes=notes;run.scanFrom=0;run._stageNoteIndex=notes.findIndex(note=>!note.done);if(run._stageNoteIndex<0)run._stageNoteIndex=notes.length;
    laneRefs.current.forEach?.(el=>{if(el)el._rhythmHidden=false;});
    if(canvasNotes)RHYTHM_CANVAS_RENDERER.warmSlideBands(notes);
    await run.audio.seek(target);
  };
  // 鑑賞のオプションを変えて作り直した時(r1211-032)は、曲が鳴りはじめたら開いた時の位置へ移る(1回だけ)
  const listenSeekRef=useRef(listenSeek);listenSeekRef.current=listenSeek;
  const listenResumeMs=listenMode&&Number(lineAdjust.resumeMs)>0?Number(lineAdjust.resumeMs):0;
  useEffect(()=>{if(!listenResumeMs)return;let done=false;
    const id=setInterval(()=>{if(done)return;const run=runRef.current;const a=run&&run.audio;if(!a||run.paused||run.finished)return;
      const now=Number(a.songTimeMs&&a.songTimeMs())||0;if(now<=50)return;
      done=true;clearInterval(id);void listenSeekRef.current(listenResumeMs-now);},150);
    return()=>{done=true;clearInterval(id);};},[listenResumeMs]);
  // 鑑賞中の「設定」(r1211-032): 止めてから、いまの曲の位置を持って鑑賞のオプションの窓を開く
  const openListenOptions=listenMode&&typeof lineAdjust.onViewOptions==='function'?()=>{const run=runRef.current;
    if(countdownStep!==null||songIntroRef.current||!run||run.finished)return;
    const ms=Number(run.audio&&run.audio.songTimeMs&&run.audio.songTimeMs())||0;
    if(!run.paused)pause();lineAdjust.onViewOptions(ms);}:null;
  const pause=()=>{const run=runRef.current;
    // 曲の音を待っている間は、止める物が無い代わりに、やめられる窓を出す
    if(!run&&startLockRef.current&&view.status==='loading'){setAudioWait(true);return;}
    /* カウントダウン中は止められない。まだ曲が鳴っていないので、止めても再開できない。
       ボタンに disabled を付けるのではなくここで弾くのは、HUDの見た目を測る検査
       (rhythm-hud-wedge-check など)がHUDのJSXをそのまま写して使うため、
       式や disabled: 変種を持ち込むと測れなくなるから */
    if(countdownStep!==null)return;
    // 曲の前の幕のあいだも同じ(まだ曲が鳴っていない)
    if(songIntroRef.current)return;
    if(!run||run.finished||run.paused)return;RHYTHM_NOTE_SE_RUNTIME.holdStopAll(.03);run.activePointers.clear();run.standbyPointers?.clear();run.activeTouchInputs?.clear();run.outsideStartInputs?.clear();run.inputFeedbackState?.clear();run.activePointerFeedback?.clear();run.activePointerSkyFeedback?.clear();liveTouchSkySubLanesRef.current=[];setPressedLanes([]);run.notes.forEach(note=>{if(note.type==='HOLD'&&note.activePointerId!==null)note.activePointerId=-1;});setPausedSongMs(Math.max(0,Number(run.audio.songTimeMs())||0));run.paused=true;stopFrame();run.audio.pause();setView(v=>({...v,status:'paused'}));};
  /* ビートクエストの番を、最初のノーツの前で止めた時は、いつもの助走(QUEST_RESUME_LEAD_MS)がある所まで曲を戻してから再開する。
     遅い端末では、止める操作が鳴り出しのあとに届いて助走が先に流れ、再開すると0.2〜0.7秒で最初のノーツが来ていた(2027-01-02)。
     戻すのは、どのノーツもまだ叩いていなくて、曲の時刻も最初のノーツの前の時だけ。曲の途中で止めた時と、ふつうの演奏は、止めた所から続ける。
     数えている間に見えるノーツも、戻した位置で1コマだけ描き直す(描き直さないと、鳴り出した時にノーツが上へ飛ぶ) */
  const questBackBeforeFirst=run=>{
    if(!dungeonRef.current?.quest?.turn||typeof run.audio.backTo!=='function'||!run.notes.length)return;
    if(run.notes.some(note=>note.done||note.holdJudgment||note.activePointerId!==null))return;
    const first=run.notes.reduce((m,note)=>Math.min(m,Number(note.timeMs)),Infinity);
    if(!Number.isFinite(first)||!(run.audio.songTimeMs()<first)||!run.audio.backTo(first-QUEST_RESUME_LEAD_MS))return;
    run._paintPaused=true;scheduleTick();
  };
  /* 再開は 3→2→1 と数えてから(開始のカウントダウンと同じ部品を使い、READYだけ省く)。
     数えているあいだに画面を離れた・リスタートした(generationが変わった)ら鳴らさない。
     2度押しで数えが2本走らないよう resumingRef で止める */
  const resume=async()=>{
    const run=runRef.current;if(!run||run.finished||!run.paused||resumingRef.current)return;
    const generation=generationRef.current;resumingRef.current=true;setResumeCountdown(true);
    questBackBeforeFirst(run);
    // 今回の復帰対策は物語の番だけ。修行・週ボス・通常演奏の再開は変えない。
    const quest=dungeonRef.current?.quest;
    if(quest?.turn && Number(quest.ep)>0){
      const current=()=>mountedRef.current&&generation===generationRef.current&&runRef.current===run&&!run.finished&&run.paused&&!document.hidden;
      try{
        if(!await runCountdown(generation,RHYTHM_RESUME_COUNTDOWN_STEPS)||!current())return;
        let resumed=false;
        try{resumed=await run.audio.resume(current);}catch{}
        if(!current())return;
        // 音が戻らないときは、判定も結果も確定せず「この番をやり直す」へ。
        if(!resumed){disposeRun();setView(v=>({...v,status:'error'}));return;}
        run.paused=false;setView(v=>({...v,status:'playing'}));scheduleTick();
      }finally{
        resumingRef.current=false;
        if(mountedRef.current&&generation===generationRef.current)setResumeCountdown(false);
      }
      return;
    }
    const counted=await runCountdown(generation,RHYTHM_RESUME_COUNTDOWN_STEPS);resumingRef.current=false;
    if(!mountedRef.current)return;setResumeCountdown(false);
    if(!counted||generation!==generationRef.current||runRef.current!==run||run.finished||!run.paused)return;
    const resumed=await run.audio.resume();if(!resumed)return;run.paused=false;setView(v=>({...v,status:'playing'}));scheduleTick();
  };
  const restart=()=>{const startBest=runRef.current?.startBest;if(startBest)beginRun(startBest);};
  // ダンジョンの演奏をやめると、その回の潜りが終わる。1回確かめてから帰還する(2026-12-22 総点検194番)
  const abort=()=>{++generationRef.current;startLockRef.current=false;stopAudioWait();disposeRun();onExit();};
  // 曲を読めない・届かない窓から戻る。レイド・ダンジョン・マルチでは、曲が一度も始まっていないことを伝える(使った回数を減ったままにしない・マルチで途中でやめた扱いにしないため)
  // マルチは、読めなかった時と、RHYTHM_AUDIO_SLOW_MS を待っても届かない時だけ(読み込み中にポーズを押してすぐ戻ると、曲選びのやり直しに使えてしまう)
  const abortNoSong=()=>{const lost=view.status==='error'||audioSlowRef.current;if(!(raidPlay||(multi&&lost)||(dungeonRef.current&&!dungeonRef.current.quest))||songStartedOnceRef.current){abort();return;}++generationRef.current;startLockRef.current=false;stopAudioWait();disposeRun();onExit({noSong:true});};
  // 音を取り直す。待っている回は番号を進めて捨てる(あとから届いても鳴らさない)
  const retryAudio=()=>{++generationRef.current;startLockRef.current=false;beginRun(bestRecord);};
  // ageMs … 入力イベントが起きてから処理されるまでの遅れ(rhythmInputAgeMs)。判定に使う曲の時刻から差し引く。
  //          指が触れた瞬間の曲の時刻で判定するためのもので、判定窓そのものは変えない
  const inputStarts=(inputs,ageMs=0)=>{const run=runRef.current;if(!run||run.finished||run.paused)return;RHYTHM_FRAME_DIAG.did('i');const now=run.audio.songTimeMs()-(Number(ageMs)>0?Number(ageMs):0);if(Array.isArray(run.inputTimes)&&run.inputTimes.length<20000&&inputs.some(input=>!input?.rejudge))run.inputTimes.push(now);run.inputFeedbackState=run.inputFeedbackState||new Map();RHYTHM_GESTURE_RUNTIME.setInputAge?.(ageMs);const matchAgeMs=rhythmInputMatchAgeFor(ageMs);rhythmSetMatchNow(matchAgeMs>(Number(ageMs)||0)?run.audio.songTimeMs()-matchAgeMs:null);const matchedInputs=rhythmMatchInputBatch(run.notes,inputs,now,settings.judgmentTimingOffsetMs);rhythmSetMatchNow(null);RHYTHM_GESTURE_RUNTIME.setInputAge?.(0);matchedInputs.forEach(({input,target,deltaMs,standby})=>{/* MISS になった単押しの内訳(rhythmTapMissBreakdown・2026-11-17)のために、入力の時刻・位置・取ったノーツを覚える。数えるだけ */if(Array.isArray(run.inputTimes)&&!input?.rejudge){const log=run.inputLog||(run.inputLog=[]);if(log.length<20000)log.push([now,Number(input.subLaneCoordinate),target?Number(target.index):-1,rhythmInputRawExtraFor(ageMs)]);}run.inputFeedbackState.set(input.inputKey,{subLane:Math.max(0,Math.min(RHYTHM_SUB_LANE_COUNT-1,Math.floor(input.subLaneCoordinate))),subLaneCoordinate:Number(input.subLaneCoordinate),empty:!target||target.type==='TAP'});RHYTHM_TOUCH_SPAN_RUNTIME.recordPhysicalTarget(input.inputKey,target);
      // いま押さえている帯へ、持ち替えのために置いた2本目の指。
      // まだ何も取らないが、1本目が離れたらこの指へそのまま渡す(inputEndsを参照)。
      // 空打ちの音は鳴らさない(押し損ねたわけではないので)
      if(!target&&standby)RHYTHM_INPUT_REC.event('standby',{note:standby.index,key:input.inputKey,sub:input.subLaneCoordinate,sky:input.sky});
      if(!target&&standby){
        run.standbyPointers.set(input.inputKey,standby.index);
        if(input.captureTarget&&input.pointerId!==undefined){try{input.captureTarget.setPointerCapture(input.pointerId);}catch{}}
        return;
      }
      // 帯の内側で隣の TAP を取った指は、押したままなら持ち替えの控えにもする(2026-10-15 改善部 K1)。TAP の判定はこのあといつもどおり付ける
      if(target&&standby&&target.type==='TAP'){RHYTHM_INPUT_REC.event('standby',{note:standby.index,key:input.inputKey,tap:target.index});run.standbyPointers.set(input.inputKey,standby.index);if(input.captureTarget&&input.pointerId!==undefined){try{input.captureTarget.setPointerCapture(input.pointerId);}catch{}}}
      // 指を滑らせて取り直した(rejudge)ときも、ノーツが無ければ空押しの音を鳴らす(レーンが変わるたびの「シャッ」)。
      // ただし、ノーツの音の直後(150ms以内)は鳴らさない(2026-10-07・成功したタップのあとに指が数px動くと余分に鳴っていた)
      if(!target)RHYTHM_INPUT_REC.event('empty',{key:input.inputKey,sub:input.subLaneCoordinate,sky:input.sky,rejudge:!!input.rejudge});if(!target){if(!input.rejudge||!RHYTHM_NOTE_SE_RUNTIME.recentNoteSe?.(150)){RHYTHM_PERF.emptyTap();RHYTHM_NOTE_SE_RUNTIME.playEmpty();}if(input.captureTarget&&input.pointerId!==undefined){try{input.captureTarget.setPointerCapture(input.pointerId);}catch{}}return;}const judgment=rhythmJudgeTap(deltaMs);if(target.type==='HOLD'){
      // 持ち替えの途中(離したばかりで浮いている)なら、続きとして引き継ぐ。
      // 始点の判定は最初に押さえたときのものを保つ(持ち替えで良くも悪くもならない)
      const handover=target.releasedAtMs!=null;
      RHYTHM_INPUT_REC.event(handover?'handover':'hold',{note:target.index,key:input.inputKey,j:judgment,dt:Math.round(deltaMs),sub:input.subLaneCoordinate,sky:input.sky});
      target.activePointerId=input.inputKey;
      if(handover){target.releasedAtMs=null;rhythmFloatingNoteRemove(target);}
      else{target.holdJudgment=judgment;target.holdDeltaMs=deltaMs;}
      run.activePointers.set(input.inputKey,target.index);if(input.captureTarget&&input.pointerId!==undefined){try{input.captureTarget.setPointerCapture(input.pointerId);}catch{}}const side=rhythmFastSlow(deltaMs);hudRef.current.set(rhythmNoteIsSky(target)?{skyLast:'HOLD',skyLastPrecise:false,skyFastSlow:side||''}:{last:'HOLD',lastPrecise:false,fastSlow:side||''});scheduleJudgmentClear(rhythmNoteIsSky(target));return;}applyJudgment(target,judgment,deltaMs);});};
  // ★押さえているロング(ホールド/スライド)の終わりの窓の中で、その指が「同じころのフリック」の上へ動いたら、そこでロングを離したことにして、
  //   同じ指でフリックを取る(2026-10-15 社長「Crazy Party Night の最後、ホールドを離した流れでフリックしているつもりが毎回 MISS」)。
  //   ロングは離して終わる決まりなので、指を上げずに払うと終わりの窓のあいだ指がロングに結ばれたままで、フリックに一度も触れずに MISS になっていた。
  //   取り直すのはフリックだけ。ロングの離しの判定は、いつもの「指を離したとき」と同じ(この瞬間の時刻で決まる)。窓の広さは変えない。
  //   何も押さえていない指を滑らせて取る今の動き(inputMoves の empty)とは別の道で、そちらは変えない
  const takeHeldFlick=(inputKey,subLane,subLaneCoordinate)=>{
    const run=runRef.current;if(!run||run.finished||run.paused)return;
    const heldIndex=run.activePointers.get(inputKey),held=heldIndex===undefined?null:run.notes[heldIndex];
    if(!held||held.done||held.type!=='HOLD')return;
    const songNow=run.audio.songTimeMs(),offset=settings.judgmentTimingOffsetMs;
    if(songNow<Number(held.endTimeMs)+offset-RHYTHM_RELEASE_MAX_MS)return;
    const flick=run.notes.find(n=>n&&!n.done&&n.type==='FLICK'&&n.activePointerId===null&&Math.abs(songNow-(Number(n.timeMs)+offset))<=RHYTHM_INPUT_MATCH_WINDOW_MS&&(()=>{const span=rhythmProjectSubLaneSpan(n.subLane,n.subLaneWidth,1),tol=span.subLaneWidth<=1?RHYTHM_NARROW_TAP_TOLERANCE_SUB_LANES:RHYTHM_TAP_TOLERANCE_SUB_LANES;return subLaneCoordinate>=span.subLane-tol&&subLaneCoordinate<=span.subLane+span.subLaneWidth+tol;})());
    if(!flick)return;
    RHYTHM_INPUT_REC.event('held-flick',{note:held.index,flick:flick.index,key:inputKey});
    inputEnds([{inputKey}]);
    inputStarts([{lane:Math.floor(subLane/2),subLaneCoordinate,inputKey,rejudge:true,flickOnly:true}]);
  };
  const inputMoves=(inputKey,subLaneCoordinate)=>{const run=runRef.current,state=run?.inputFeedbackState?.get(inputKey);if(!state||!Number.isFinite(subLaneCoordinate))return;if(Math.abs(subLaneCoordinate-state.subLaneCoordinate)>=3)RHYTHM_PERF.touchJump();if(Math.abs(subLaneCoordinate-state.subLaneCoordinate)<RHYTHM_TAP_REJUDGE_MOVE_SUBLANES)return;const subLane=Math.max(0,Math.min(RHYTHM_SUB_LANE_COUNT-1,Math.floor(subLaneCoordinate)));if(subLane===state.subLane)return;state.subLane=subLane;state.subLaneCoordinate=subLaneCoordinate;if(state.empty)inputStarts([{lane:Math.floor(subLane/2),subLaneCoordinate,inputKey,rejudge:true}]);else if(typeof takeHeldFlick==='function')takeHeldFlick(inputKey,subLane,subLaneCoordinate);};
  // 押さえている帯へ先に置いてあった「控えの指」を探す。
  // 親指で遊ぶ人は「2本目を置いてから1本目を離す」ので、離した瞬間に渡せないと必ずMISSになる
  const standbyFingerFor=(run,noteIndex,exceptKey)=>{
    for(const [key,index] of run.standbyPointers){
      if(index!==noteIndex||key===exceptKey)continue;
      return key;
    }
    return null;
  };
  // ★「終わり際か、途中で離したか」は、ノーツの離しの的(rhythmReleaseTargetMs)で決める(2026-10-15)。
//   終わりが近づくと見回り側(RHYTHM_GESTURE_RUNTIME.checkHeldRelease)が、押しっぱなしの自動成功を待たせるためにノーツの終わりの時刻を「離しの的+判定の窓」まで延ばす。
//   本体がその延ばした時刻で判断していたので、見回り側の時計が少し遅れた回だけ、離しの的ぴったりで離しても「途中で離した」になり、浮いて MISS になっていた
//   (曲を通したときだけスライドがたまに落ちる件。grievous_lady MASTER 13.45秒・14.45秒などで、押し始め MARVELOUS・通過点すべて通過のまま MISS)
const inputEnds=inputs=>{const run=runRef.current;if(!run||run.finished||run.paused)return;const now=run.audio.songTimeMs();inputs.forEach(input=>{/* 指を離した時刻と位置を覚える(rhythmTapReleaseBreakdown・2026-11-29。数えるだけ。指の接触幅からの疑似タップは入れない) */if(Array.isArray(run.inputTimes)&&!RHYTHM_TOUCH_SPAN_RUNTIME.isSyntheticTapKey(input.inputKey)){const st=run.inputFeedbackState?.get(input.inputKey),rl=run.releaseLog||(run.releaseLog=[]);if(st&&rl.length<20000)rl.push([now,Number(st.subLaneCoordinate)]);}run.inputFeedbackState?.delete(input.inputKey);run.standbyPointers.delete(input.inputKey);const noteIndex=run.activePointers.get(input.inputKey);if(noteIndex===undefined)return;run.activePointers.delete(input.inputKey);const note=run.notes[noteIndex];if(!note||note.done)return;note.activePointerId=null;const holdEndMs=Math.min(Number(note.endTimeMs),rhythmReleaseTargetMs(note))+settings.judgmentTimingOffsetMs;
    // 先に置いてある指があれば、離したその場でそこへ渡す。
    // 浮いている状態を経由しないので、猶予の時間切れに巻き込まれない
    const takeover=standbyFingerFor(run,noteIndex,input.inputKey);
    if(takeover&&!note.done&&now<holdEndMs-RHYTHM_HOLD_RELEASE_GRACE_MS){
      RHYTHM_INPUT_REC.event('handover',{note:noteIndex,key:takeover,from:input.inputKey});
      note.activePointerId=takeover;
      note.releasedAtMs=null;rhythmFloatingNoteRemove(note);
      run.activePointers.set(takeover,noteIndex);
      run.standbyPointers.delete(takeover);
      // 経路の追従を続けるため、元の種類で結び直す(SLIDEがただのHOLDへ化けない)
      RHYTHM_GESTURE_RUNTIME.bind(takeover,note,note._rhythmOriginalType||note.type,now,settings.judgmentTimingOffsetMs);
      if(input.releaseTarget&&input.pointerId!==undefined){try{if(input.releaseTarget.hasPointerCapture?.(input.pointerId))input.releaseTarget.releasePointerCapture(input.pointerId);}catch{}}
      return;
    }
    // 終わり際まで来ていれば、そのまま成立させる。タッチ側が離しを判定していないとき(記録が途中で外れた)は、
    // 離した時刻で決める(押しっぱなしで窓を過ぎてから離したら MISS。2026-10-11)
    if(now>=holdEndMs-RHYTHM_HOLD_RELEASE_GRACE_MS){const own=rhythmReleaseFallback(note,now,settings.judgmentTimingOffsetMs);if(own)applyJudgment(note,own.judgment,own.deltaMs);else applyJudgment(note,note.holdJudgment||'MISS',note.holdDeltaMs||0);}
    // まだ途中なら、すぐには失敗にしない。指を入れ替えている途中かもしれないので、
    // 猶予のあいだは「浮いている」ことだけ覚えておく(rAFのvisitNoteが時間切れを見る)
    else{note.releasedAtMs=now;rhythmFloatingNoteAdd(note);}if(!note.done&&note.releasedAtMs===now)RHYTHM_INPUT_REC.event('float',{note:noteIndex,key:input.inputKey});if(input.releaseTarget&&input.pointerId!==undefined){try{if(input.releaseTarget.hasPointerCapture?.(input.pointerId))input.releaseTarget.releasePointerCapture(input.pointerId);}catch{}}});};
  // 入力のたびに getBoundingClientRect() を呼ぶと、そのフレームで書き込み待ちだった
  // ノーツの位置をすべて確定させられる(強制レイアウト)。指の数ぶん・touchmoveの数ぶん
  // これが起きるため、タップのたびに一瞬止まって見える原因になる。FLICK/SLIDE側と
  // 同じ「1フレームに1回だけ測る」キャッシュを共有する(フレームごと・画面サイズ変化ごとに捨てる)。
  const inputAreaRect=area=>RHYTHM_GESTURE_RUNTIME.areaRect(area)||RHYTHM_VIEW_ROTATION.rectOf(area);
  // 指の位置も「回す前・道を傾ける前の座標」へそろえてからレーンに直す。
  const inputPoint=(clientX,clientY)=>RHYTHM_VIEW_ROTATION.point(clientX,clientY);
  // 指を置くたびに10要素を querySelectorAll で引き直し、押していないサブレーンまで
  // 毎回書き込んでいた。要素は覚えておき、状態が変わったサブレーンだけ書き換える
  // (dataset/styleへの書き込みはそのたびにstyle再計算を誘発するため)。
  // 【2026-09-13・両手のときレーンが光らなくなる】
  // 押している場所には2つの出どころがある。指(touch)と、ポインタ(マウス＋接触幅の疑似入力'pen')。
  // それぞれが自分のぶんだけで setPressedLanes を呼んでいたため、**片方がもう片方を消して**いた。
  // 接触幅の疑似入力は指が太いほど何度も出るので、両手だとレーンの光が点いたり消えたりする。
  // 「押しているのに反応していないように見える」の一因。両方を足した集合を必ず渡す。
  const pressedLanesNow=()=>[...(liveTouchSubLanesRef.current||[]),...(runRef.current?.activePointerFeedback?.values()||[])];
  // 空中の段(試作): 空中の高さで押している指のサブレーン。地上の光の代わりに、空中の判定ラインの上で赤く光らせる(canvas で描く)。
  // 空中の段が無い譜面では、どの指も地上なので空のまま(既存の全曲は何も変わらない)
  const pressedSkyLanesNow=()=>[...(liveTouchSkySubLanesRef.current||[]),...(runRef.current?.activePointerSkyFeedback?.values()||[])];
  // 押せている帯のサブレーン(ビットの集まり。g=地上・s=空中)。tick が変わったときだけ書き換える(設定 holdTrace)
  const holdTraceRef=useRef({g:0,s:0});
  const setPressedLanes=coordinates=>{const area=playAreaRef.current;if(!area)return;const glowOpacity=settings.laneGlow==='NONE'?'0':settings.laneGlow==='LOW'?'.35':'1';
    /* 押しているサブレーンを印(ビット)にまとめる。指が動くたびに呼ばれる(iPhone の touchmove は指1本で毎秒60〜120回)ので、
       前と同じ押し方・同じ濃さなら DOM に触らずに抜ける(2026-11-28 r1126-100「ワルキューレの原曲がかくつく」。以前は毎回 Set と配列を作り、
       12本ぶんの dataset と style を読み直していた)。要素が作り直されたら覚えた印は捨てて書き直す。見た目は前と同じ */
    let mask=0;if(coordinates){for(const value of coordinates){const n=Math.max(0,Math.min(RHYTHM_SUB_LANE_COUNT-1,Math.floor(Number(value))));if(Number.isFinite(n))mask|=1<<n;}}
    let nodes=glowNodesRef.current;if(!nodes||!nodes.length||!nodes[0].isConnected){nodes=glowNodesRef.current=Array.from(area.querySelectorAll('[data-rhythm-sublane-feedback]'));glowNodesRef.lastKey=null;}
    const glowKey=`${mask}|${glowOpacity}`;
    if(glowNodesRef.lastKey!==glowKey){glowNodesRef.lastKey=glowKey;for(let index=0;index<nodes.length;index++){const el=nodes[index];/* 書くのは rhythmLaneGlowApply(触れている幅の光と1か所にまとめた・2026-11-28 r1128-071) */el._mhGlowWantPressed=((mask>>index)&1)===1;el._mhGlowWantOpacity=glowOpacity;rhythmLaneGlowApply(el);}}if(typeof RHYTHM_CANVAS_RENDERER!=='undefined'&&typeof RHYTHM_CANVAS_RENDERER.setSkyPressed==='function'){{const skyMask=settings.holdTrace!==false?holdTraceRef.current.s:0;RHYTHM_CANVAS_RENDERER.setSkyPressed(skyMask?pressedSkyLanesNow().filter(v=>!(skyMask>>Math.floor(Number(v))&1)):pressedSkyLanesNow(),Number(glowOpacity));}paintIdleSkyPress();}};
  // 曲が始まる前の待機中(幕・READY→3→2→1)は、毎フレームの描画(tick)がまだ動いていない。地上のレーンの光は画面の要素なので光るが、
  // 空中のレーンの光は canvas に描くので、そのままだと光らなかった(2026-10-13 社長「待機中、地上は光るのに空中は光らない」)。
  // 指の出入りのたびに、空中の押した光だけをここで1回描く(叩いた光・ノーツはまだ無い)。止めている間(ポーズ)はノーツの絵を残すので描かない
  const paintIdleSkyPress=()=>{
    if(!canvasNotes||frameRef.current!==null)return;
    const run=runRef.current;if(run&&(run.paused||run.finished))return;
    const travel=measureTravel();if(!travel||!travel.ready)return;
    if(!RHYTHM_CANVAS_RENDERER.begin(travel.rect,{nowMs:typeof performance!=='undefined'?performance.now():0,effect:settings.effectAmount,lightweight:settings.lightweightMode,maxDpr:noteCanvasMaxDprRef.current,sizeScale:settings.noteSize/100,...rhythmFxRenderOptions(settings)}))return;
    if(RHYTHM_STAGE_CANVAS.on)RHYTHM_STAGE_CANVAS.draw(typeof performance!=='undefined'?performance.now():0,{glow:settings.laneGlow==='NONE'?0:settings.laneGlow==='LOW'?.35:1,lightweight:settings.lightweightMode===true,traceMask:0,idle:true});
    RHYTHM_CANVAS_RENDERER.drawHits(travel.hitY);RHYTHM_CANVAS_RENDERER.end();
  };
  stageIdleRef.current=paintIdleSkyPress;
  // 演奏中は、演奏エリアの外に触れた指でもブラウザの既定の動き(ピンチ・ダブルタップ拡大)を止める
  // (2026-09-29・ユーザー報告「iPhoneだけだと思うんだけど両手操作で連続押しとかしてるときにたまにタップがきかなくなる」)。
  // 演奏エリアは自分で touch を preventDefault しているが、横持ちのiPhoneではノッチとホームバーの余白
  // (左右それぞれ約50px・下約20px)が演奏エリアの**外**にあり、そこへ触れた指は何も止められていなかった。
  // その指ともう1本がそろうと、Safari は二本指のジェスチャー(ピンチ)と見て**全部の指を取り消す**(touchcancel)ことがある。
  // Safari だけにある gesturestart / gesturechange も止める。
  // ボタンの上(ポーズなど)は止めない(iPhone は touchstart を止めると click が来なくなる)。ポーズ中・結果画面では何もしない
  useEffect(()=>{
    if(typeof document==='undefined'||view.status==='result'||view.status==='celebrate')return undefined;
    const playing=()=>{const run=runRef.current;return !!run&&!run.finished&&!run.paused;};
    const blockTouch=e=>{
      if(!playing())return;
      const area=playAreaRef.current,target=e.target;
      if(area&&target&&typeof area.contains==='function'&&area.contains(target))return;   // 演奏エリアは自分で止めている
      if(e.type==='touchstart')RHYTHM_PERF.touchOutside();
      if(target&&typeof target.closest==='function'&&target.closest('button,a,input,select,textarea,label,[role="button"]'))return;
      if(e.cancelable)e.preventDefault();
    };
    const blockGesture=e=>{if(!playing())return;RHYTHM_PERF.touchGesture();if(typeof e.preventDefault==='function')e.preventDefault();};
    // ===== ポインタとタッチの突き合わせ(2026-09-30・data/rhythm-mode.js の RHYTHM_TOUCH_BRIDGE) =====
    // ポインタだけ届いてタッチが来なかった指(ブラウザがタッチを落とした)は、ポインタの経路で入力として通す。
    // 押した時刻はポインタのイベントの時刻なので、判定は遅れない。ふつうの端末では一度も動かない
    const nowMs=()=>typeof performance!=='undefined'?performance.now():Date.now();
    const inArea=target=>{const area=playAreaRef.current;return !!(area&&target&&typeof area.contains==='function'&&area.contains(target));};
    const endRecovered=entry=>{
      const run=runRef.current;if(!run)return;
      if(run.activePointerFeedback)run.activePointerFeedback.delete(entry.id);
      if(run.activePointerSkyFeedback)run.activePointerSkyFeedback.delete(entry.id);
      setPressedLanes(pressedLanesNow());
      inputEnds([{inputKey:rhythmInputKey('pointer',entry.id),releaseTarget:playAreaRef.current,pointerId:entry.id}]);
    };
    const startRecovered=entry=>{
      const run=runRef.current,area=playAreaRef.current;if(!run||!area)return;
      const rect=inputAreaRect(area),p=inputPoint(entry.x,entry.y),lane=rhythmLaneAtPoint(p.x,p.y,rect),subLaneCoordinate=rhythmSubLaneCoordinateAtPoint(p.x,p.y,rect);
      if(lane===null||subLaneCoordinate===null){RHYTHM_PERF.touchIgnored();return;}
      run.activePointerFeedback=run.activePointerFeedback||new Map();run.activePointerSkyFeedback=run.activePointerSkyFeedback||new Map();(rhythmSkyGroundFeedback(p.y,rect)?(run.activePointerFeedback.set(entry.id,subLaneCoordinate),run.activePointerSkyFeedback.delete(entry.id)):(run.activePointerFeedback.delete(entry.id),run.activePointerSkyFeedback.set(entry.id,subLaneCoordinate)));setPressedLanes(pressedLanesNow());
      // 判定には指が触れた時刻を使う。取り戻しは描画の重さで数十ms遅れることがあるので、ふつうの上限(80ms)で切らない。
      // ただし時計の基準が食い違う端末(差が大きすぎる)では、ふつうの計り方に任せる
      const rawAge=nowMs()-Number(entry.stamp);
      inputStarts([{lane,subLaneCoordinate,inputKey:rhythmInputKey('pointer',entry.id),sky:rhythmSkyTouch(p.y,rect),subLaneCoordinateAtLine:rhythmSubLaneCoordinateAtLineIfBelow(p.x,p.y,rect),pointerId:entry.id}],rawAge>0&&rawAge<300?rawAge:rhythmInputAgeMs(entry.stamp,nowMs()));
      RHYTHM_TOUCH_BRIDGE.route('rec');
      // 取り戻すまでに指がもう離れていたら、すぐ離したことにする(TAP はこれで足りる)
      if(entry.upAt!=null)endRecovered(entry);
    };
    const sweepTimers=new Set();
    const sweep=()=>{if(!playing())return;RHYTHM_TOUCH_BRIDGE.sweep(nowMs()).forEach(startRecovered);};
    // 毎フレームの処理(tick)からも見る。タイマーは描画が重いと遅れるので、遅くても1コマで取り戻せるように
    touchSweepRef.current=sweep;
    const onPointerDown=e=>{
      if(e.pointerType!=='touch'||!playing()||!inArea(e.target))return;
      RHYTHM_TOUCH_BRIDGE.pointerDown(e.pointerId,e.clientX,e.clientY,e.timeStamp,nowMs());
      const id=setTimeout(()=>{sweepTimers.delete(id);sweep();},RHYTHM_TOUCH_BRIDGE_WAIT_MS+5);sweepTimers.add(id);
    };
    const onPointerUp=e=>{
      if(e.pointerType!=='touch')return;
      const entry=RHYTHM_TOUCH_BRIDGE.pointerUp(e.pointerId,nowMs(),e.timeStamp);
      if(entry)endRecovered(entry);
    };
    const onTouchStart=e=>{
      if(!playing())return;
      const now=nowMs();
      RHYTHM_TOUCH_BRIDGE.liveTouches(e.touches?.length||0);
      // 先に別の指の合図で見えていた指(lateFollow)は、数え直さない。ふちからの近さ・ほかの指の有無は診断に足すだけ(2026-11-11)
      const vw=typeof window!=='undefined'?Number(window.innerWidth)||0:0,vh=typeof window!=='undefined'?Number(window.innerHeight)||0:0,live=e.touches?.length||0;
      Array.from(e.changedTouches||[]).forEach(t=>{if(!inArea(t.target)||RHYTHM_TOUCH_BRIDGE.endedBeforeDelivery(t.identifier,e.timeStamp)||RHYTHM_TOUCH_BRIDGE.lateFollow(t.identifier,e.timeStamp))return;
        RHYTHM_TOUCH_BRIDGE.touchStart(t.identifier,t.clientX,t.clientY,e.timeStamp,now,now-e.timeStamp,{edgePx:vw>0&&vh>0?Math.max(0,Math.min(t.clientX,vw-t.clientX,t.clientY,vh-t.clientY)):NaN,live});});
      sweep();
    };
    const onTouchCancel=e=>{if(playing())RHYTHM_TOUCH_BRIDGE.touchCancel(e.changedTouches?.length||0);};
    const touchTypes=['touchstart','touchmove'],gestureTypes=['gesturestart','gesturechange'];
    touchTypes.forEach(type=>document.addEventListener(type,blockTouch,{passive:false}));
    gestureTypes.forEach(type=>document.addEventListener(type,blockGesture,{passive:false}));
    // 突き合わせは capture で、演奏エリアの入力処理(bubble)より先に見る
    document.addEventListener('pointerdown',onPointerDown,{capture:true,passive:true});
    document.addEventListener('pointerup',onPointerUp,{capture:true,passive:true});
    document.addEventListener('pointercancel',onPointerUp,{capture:true,passive:true});
    document.addEventListener('touchstart',onTouchStart,{capture:true,passive:true});
    document.addEventListener('touchcancel',onTouchCancel,{capture:true,passive:true});
    return ()=>{
      touchTypes.forEach(type=>document.removeEventListener(type,blockTouch,{passive:false}));
      gestureTypes.forEach(type=>document.removeEventListener(type,blockGesture,{passive:false}));
      document.removeEventListener('pointerdown',onPointerDown,{capture:true,passive:true});
      document.removeEventListener('pointerup',onPointerUp,{capture:true,passive:true});
      document.removeEventListener('pointercancel',onPointerUp,{capture:true,passive:true});
      document.removeEventListener('touchstart',onTouchStart,{capture:true,passive:true});
      document.removeEventListener('touchcancel',onTouchCancel,{capture:true,passive:true});
      sweepTimers.forEach(clearTimeout);sweepTimers.clear();
      if(touchSweepRef.current===sweep)touchSweepRef.current=null;
    };
  },[view.status]);
  const pointerDown=e=>{if(e.pointerType==='touch')return;e.preventDefault();const area=playAreaRef.current;if(!area)return;const rect=inputAreaRect(area),p=inputPoint(e.clientX,e.clientY),lane=rhythmLaneAtPoint(p.x,p.y,rect),subLaneCoordinate=rhythmSubLaneCoordinateAtPoint(p.x,p.y,rect);if(lane===null||subLaneCoordinate===null)return;const run=runRef.current;if(run){run.activePointerFeedback=run.activePointerFeedback||new Map();run.activePointerSkyFeedback=run.activePointerSkyFeedback||new Map();if(rhythmSkyGroundFeedback(p.y,rect))run.activePointerFeedback.set(e.pointerId,subLaneCoordinate);else run.activePointerSkyFeedback.set(e.pointerId,subLaneCoordinate);setPressedLanes(pressedLanesNow());}/* 疑似TAPは、本物の指が触れた時刻から数える(生成した時刻だと遅れの補正が効かない) */const originStamp=Number(e.nativeEvent?.__mhOriginStamp);if(e.pointerType==='pen'&&!Number.isFinite(originStamp))RHYTHM_TIMING_DIAG.pen();if(Number.isFinite(originStamp))RHYTHM_TOUCH_BRIDGE.route('syn');const perfNow=typeof performance!=='undefined'?performance.now():NaN;/* 【2026-10-07 21時・ユーザー報告「タップ抜けがひどくなった」】疑似TAPを本物の指の時刻まで巻き戻すのは、いったんやめる(10/6夕方の動きへ戻す。原因を調べてから入れ直す) */inputStarts([{lane,subLaneCoordinate,inputKey:rhythmInputKey('pointer',e.pointerId),sky:rhythmSkyTouch(p.y,rect),subLaneCoordinateAtLine:rhythmSubLaneCoordinateAtLineIfBelow(p.x,p.y,rect),captureTarget:e.currentTarget,pointerId:e.pointerId}],rhythmInputAgeMs(e.timeStamp,perfNow));};
  const pointerMove=e=>{if(e.pointerType==='touch'&&!RHYTHM_TOUCH_BRIDGE.isRecoveredPointer(e.pointerId))return;const run=runRef.current;if(!run?.activePointerFeedback?.has(e.pointerId)&&!run?.activePointerSkyFeedback?.has(e.pointerId))return;e.preventDefault();const area=playAreaRef.current;if(!area)return;const mp=inputPoint(e.clientX,e.clientY),subLaneCoordinate=rhythmSubLaneCoordinateAtPoint(mp.x,mp.y,inputAreaRect(area));if(subLaneCoordinate===null)return;if(rhythmSkyGroundFeedback(mp.y,inputAreaRect(area))){run.activePointerFeedback.set(e.pointerId,subLaneCoordinate);run.activePointerSkyFeedback?.delete(e.pointerId);}else{run.activePointerFeedback.delete(e.pointerId);(run.activePointerSkyFeedback=run.activePointerSkyFeedback||new Map()).set(e.pointerId,subLaneCoordinate);}setPressedLanes(pressedLanesNow());inputMoves(rhythmInputKey('pointer',e.pointerId),subLaneCoordinate);};
  const pointerEnd=e=>{if(e.pointerType==='touch')return;const run=runRef.current;if(run?.activePointerFeedback){run.activePointerFeedback.delete(e.pointerId);run.activePointerSkyFeedback?.delete(e.pointerId);setPressedLanes(pressedLanesNow());}else setPressedLanes(pressedLanesNow());inputEnds([{inputKey:rhythmInputKey('pointer',e.pointerId),releaseTarget:e.currentTarget,pointerId:e.pointerId}]);};
  useEffect(()=>{const area=playAreaRef.current;if(!area||view.status==='result'||view.status==='celebrate')return;const syncTouches=e=>{if(e.cancelable)e.preventDefault();const current=runRef.current;if(!current||current.finished||current.paused)return;if(e.type==='touchcancel')RHYTHM_PERF.touchCancel(e.changedTouches?.length||0);else if(e.type==='touchstart')RHYTHM_PERF.touchStart(e.touches?.length||0);current.activeTouchInputs=current.activeTouchInputs||new Set();
/* 【2026-11-17・r1117-002】自分の touchstart も、ほかの合図の指の一覧にも一度も出ずに、離しの合図だけ届いた接触を数える(押したのに入力にならなかった接触。数えるだけ)。
   離しの合図なしに一覧から消えていた指(droppedNoEnd)の、遅れて届いた離しは数えない */
RHYTHM_TIMING_DIAG.liveTouches(e.touches?.length||0);
if(e.type==='touchend'||e.type==='touchcancel')Array.from(e.changedTouches||[]).forEach(t=>{
  RHYTHM_TOUCH_BRIDGE.forgetTouch(t.identifier,e.timeStamp);
  const key=rhythmInputKey('touch',t.identifier);if(current.activeTouchInputs.has(key))return;if(current.droppedNoEnd?.has(key)){current.droppedNoEnd.delete(key);return;}RHYTHM_TOUCH_BRIDGE.endOnly(e.touches?.length||0);RHYTHM_INPUT_REC.event('endOnly',{key});});
const rect=inputAreaRect(area),live=new Set(),liveSubLanes=[],liveSkySubLanes=[],starts=[],movedTouchInputs=e.type==='touchmove'?new Set(Array.from(e.changedTouches||[]).map(touch=>rhythmInputKey('touch',touch.identifier))):null;
// 同じ touchstart でも、今押した指が一覧にないと capture で対応付けた入力が消える。
// 演奏面で今回押した指だけを補い、同時押しは従来どおりまとめて判定する。
const contacts=Array.from(e.touches||[]);
const changedStarts=e.type==='touchstart'?Array.from(e.changedTouches||[]):null;
if(changedStarts)for(const t of changedStarts){
  if(!contacts.some(c=>c.identifier===t.identifier)&&t.target&&area.contains(t.target)&&!RHYTHM_TOUCH_BRIDGE.endedBeforeDelivery(t.identifier,e.timeStamp))contacts.push(t);
}
contacts.forEach(touch=>{const inputKey=rhythmInputKey('touch',touch.identifier);live.add(inputKey);const tp=inputPoint(touch.clientX,touch.clientY),lane=rhythmLaneAtPoint(tp.x,tp.y,rect),subLaneCoordinate=rhythmSubLaneCoordinateAtPoint(tp.x,tp.y,rect);/* 空中の段(試作): 地上と空中の真ん中より上を押した指は、レーンの光(下まで伸びる柱)を出さない(rhythmSkyGroundFeedback) */if(subLaneCoordinate!==null&&rhythmSkyGroundFeedback(tp.y,rect))liveSubLanes.push(subLaneCoordinate);else if(subLaneCoordinate!==null)liveSkySubLanes.push(subLaneCoordinate);if(current.activeTouchInputs.has(inputKey)){
        /* 道の外(余白の外)に降りた指が、そのあと道の中へ滑ってきたときは、サブレーンを RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES 本ぶん中へ入ってから、押した指として扱う(2026-10-07・ユーザー指示)。
           これまでは降りた場所が外だと、道へ滑っても音も光も判定も出なかった。入ってすぐは拾わない(手のひら・指のつけ根の接触で、意図しない押下にしないため) */
        if(current.outsideStartInputs?.has(inputKey)&&movedTouchInputs?.has(inputKey)&&lane!==null&&subLaneCoordinate!==null&&subLaneCoordinate>=RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES&&subLaneCoordinate<=RHYTHM_SUB_LANE_COUNT-RHYTHM_OUTSIDE_SLIDE_IN_SUBLANES){current.outsideStartInputs.delete(inputKey);starts.push({lane,subLaneCoordinate,inputKey,sky:rhythmSkyTouch(tp.y,rect),subLaneCoordinateAtLine:rhythmSubLaneCoordinateAtLineIfBelow(tp.x,tp.y,rect)});return;}
        if(movedTouchInputs?.has(inputKey)&&subLaneCoordinate!==null)inputMoves(inputKey,subLaneCoordinate);return;}current.activeTouchInputs.add(inputKey);
/* 【2026-11-11・同期の総点検】自分の touchstart なしに見えた指(別の指の合図の指の一覧で初めて見えた)。
   そのうち「自分の離しの合図なしに一覧から消えていた、同じ番号の指」が戻っただけのものは、押し直していない(iPhone は指ごとに番号が1回きりなので、同じ番号は同じ接触)。
   iPhone では、それを新しく押した扱いにしない(押していないのに空打ち・早取りになるのを防ぐ)。判定の窓・スコアの数え方は変えない。Android は番号を使い回すので数えるだけ */
const ownStart=e.type==='touchstart'&&changedStarts.some(t=>t.identifier===touch.identifier);
if(!ownStart){const nowPerf=typeof performance!=='undefined'?performance.now():Date.now(),droppedAt=current.droppedNoEnd?.get(inputKey),back=droppedAt!==undefined&&nowPerf-droppedAt<=RHYTHM_TOUCH_BACK_MS,guarded=back&&rhythmTouchPlatform()==='ios';
  current.droppedNoEnd?.delete(inputKey);
  RHYTHM_TOUCH_BRIDGE.lateStart({id:touch.identifier,type:e.type,stamp:e.timeStamp,back,guarded});
  if(guarded){RHYTHM_INPUT_REC.event('back',{key:inputKey});return;}
  // 他の指の touchstart で先に見えた指も、あとでポインタから二重に取り戻さない。
  if(!back&&(e.type!=='touchstart'||(touch.target&&area.contains(touch.target))))RHYTHM_TOUCH_BRIDGE.touchStart(touch.identifier,touch.clientX,touch.clientY,e.timeStamp,nowPerf,null,e.type==='touchstart'?{revealedByStart:true}:null);}
const revealedStart=!ownStart;if(lane!==null&&subLaneCoordinate!==null&&!RHYTHM_TOUCH_BRIDGE.isIgnoredTouch(touch.identifier))RHYTHM_TOUCH_BRIDGE.route(revealedStart?'rev':'own');if(RHYTHM_TOUCH_BRIDGE.isIgnoredTouch(touch.identifier))return;if(lane!==null&&subLaneCoordinate!==null)starts.push({lane,subLaneCoordinate,inputKey,sky:rhythmSkyTouch(tp.y,rect),subLaneCoordinateAtLine:rhythmSubLaneCoordinateAtLineIfBelow(tp.x,tp.y,rect),...(revealedStart?{revealed:true}:{})});else{RHYTHM_PERF.touchIgnored();(current.outsideStartInputs=current.outsideStartInputs||new Set()).add(inputKey);}});liveTouchSubLanesRef.current=liveSubLanes;liveTouchSkySubLanesRef.current=liveSkySubLanes;setPressedLanes(pressedLanesNow());const ageMs=rhythmInputAgeMs(e.timeStamp,typeof performance!=='undefined'?performance.now():NaN);
/* 【2026-11-14・同期の総点検 2本目】別の指の合図の中で初めて見えた指(自分の touchstart が無い)は、この合図の時刻が自分のものではない。
   その指だけ分けて、ふだんの遅れより古くは戻さない(rhythmRevealedAgeMs。直し方 lateStampTypical を入れた iPhone だけ。ほかの端末は今までと同じ値)。判定の窓は変えない */
/* 同時に押した指は今までどおり1まとめで渡す(同じノーツを2本の指で取り合わないため)。分けるのは、直しの入った端末で見えた指があるときだけ */
const revealedStarts=rhythmTouchFixOn('lateStampTypical')?starts.filter(s=>s.revealed):[];
if(!revealedStarts.length){if(starts.length)inputStarts(starts,ageMs);}
else{const ownStarts=starts.filter(s=>!s.revealed);if(ownStarts.length)inputStarts(ownStarts,ageMs);
  RHYTHM_TIMING_DIAG.revealed(true);try{inputStarts(revealedStarts,rhythmRevealedAgeMs(ageMs));}finally{RHYTHM_TIMING_DIAG.revealed(false);}}
const ended=[];Array.from(current.activeTouchInputs).forEach(inputKey=>{if(live.has(inputKey)){current.missingHeld?.delete(inputKey);return;}
/* ★ロング(ホールド・スライド)を押さえている指が、自分の離しの合図(touchend/touchcancel の changedTouches)なしに指の一覧から消えたときは、
   すぐ離した扱いにせず RHYTHM_MISSING_TOUCH_CONFIRM_MS だけ待つ。そのあいだに一覧へ戻れば押さえたまま続ける(2026-10-15 社長「空スライド中に別の指でタップ・フリックすると空スライドが外れる」)。
   iPhone は別の指の合図の中で、押さえている指を一覧から一瞬落とすことがある(別の指の合図で初めて見える指が 1000タッチに約13回)。それで押さえている帯が離した扱いになり、暗くなる・切れる経路を塞ぐ */
const ownEnd=(e.type==='touchend'||e.type==='touchcancel')&&Array.from(e.changedTouches||[]).some(t=>rhythmInputKey('touch',t.identifier)===inputKey);
const heldIndex=current.activePointers.get(inputKey),heldNote=heldIndex===undefined?null:current.notes[heldIndex];
if(!ownEnd&&heldNote&&!heldNote.done&&heldNote.type==='HOLD'){current.missingHeld=current.missingHeld||new Map();if(!current.missingHeld.has(inputKey)){const since=performance.now();current.missingHeld.set(inputKey,since);RHYTHM_INPUT_REC.event('missing',{note:heldNote.index,key:inputKey});
  setTimeout(()=>{const run=runRef.current;if(run!==current||run.finished||run.missingHeld?.get(inputKey)!==since)return;run.missingHeld.delete(inputKey);if(!run.activeTouchInputs.has(inputKey))return;run.activeTouchInputs.delete(inputKey);run.outsideStartInputs?.delete(inputKey);inputEnds([{inputKey}]);},RHYTHM_MISSING_TOUCH_CONFIRM_MS);}return;}
/* 自分の離しの合図なしに一覧から消えた指を覚える(戻ってきたら「押し直していない」と分かるように。上の ownStart のところ) */
if(!ownEnd){current.droppedNoEnd=current.droppedNoEnd||new Map();if(current.droppedNoEnd.size>32)current.droppedNoEnd.clear();current.droppedNoEnd.set(inputKey,performance.now());}else current.droppedNoEnd?.delete(inputKey);
current.missingHeld?.delete(inputKey);current.activeTouchInputs.delete(inputKey);current.outsideStartInputs?.delete(inputKey);ended.push({inputKey});});if(ended.length)inputEnds(ended);};RHYTHM_GESTURE_RUNTIME.invalidateAreaRect();area.addEventListener('touchstart',syncTouches,{passive:false});area.addEventListener('touchmove',syncTouches,{passive:false});area.addEventListener('touchend',syncTouches,{passive:false});area.addEventListener('touchcancel',syncTouches,{passive:false});return()=>{area.removeEventListener('touchstart',syncTouches);area.removeEventListener('touchmove',syncTouches);area.removeEventListener('touchend',syncTouches);area.removeEventListener('touchcancel',syncTouches);liveTouchSubLanesRef.current=[];setPressedLanes([]);};},[view.status]);
  // フルコンボ以上の演出(view.status==='celebrate')は、演奏画面を残したまま上へ重ねる(RhythmCelebrateFx・2026-11-23)。ここでは画面を入れ替えない
  // ===== タイミング合わせのリザルト(2026-09-13・ユーザー指摘「設定にもなってない」) =====
  // スコアやランクは意味を持たないので出さない。測った値をその場で設定へ入れられるようにする。
  // ★ここで決めたら、親が保存してオプションへ戻す(戻ってから別のボタンをもう一度押す、という
  //   二度手間にしない)。入れないまま戻ることもできる。
  if(calibrating&&view.status==='result'){const measured=view.result&&view.result.calibration?view.result.calibration:null;
    const label=measured?`${measured.offsetMs>0?'+':''}${measured.offsetMs}ms`:'';
    return <main data-rhythm-calibration-result className="flex-1 overflow-y-auto bg-slate-950 p-4 text-white" style={{paddingTop:'calc(1rem + var(--mh-sa-top))',paddingBottom:'calc(1rem + var(--mh-sa-bottom))'}}>
      <p className="text-center text-xs text-cyan-300">モンヒロビート・オプション</p>
      <h2 className="text-center text-lg font-black">🎯 タイミング合わせ</h2>
      {measured?<>
        <div className="mx-auto mt-4 max-w-sm rounded-2xl border border-amber-300/50 bg-amber-950/30 p-4 text-center">
          <small className="block text-[11px] font-black tracking-[0.2em] text-amber-200">あなたのずれ</small>
          <b data-rhythm-calibration-offset className="mt-1 block text-4xl font-black tabular-nums text-amber-200">{label}</b>
          <p className="mt-2 text-[11px] font-bold leading-relaxed text-slate-200">
            数えた{measured.usedCount}回の平均は {measured.rawMeanMs>0?'+':''}{measured.rawMeanMs}ms（ばらつき ±{measured.spreadMs}ms{measured.droppedCount>0?`／${measured.droppedCount}回は外れ値として除外`:''}）でした。
          </p>
          <p className="mt-1 text-[11px] font-bold leading-relaxed text-slate-300">
            {measured.rawMeanMs<0?'ノーツより少し早く叩くくせがあります。':measured.rawMeanMs>0?'ノーツより少し遅れて叩くくせがあります。':'ほとんどずれていません。'}
            この値を入れると、いつもどおり叩いたときにちょうど真ん中で取れるようになります。
          </p>
          {!measured.stable&&<p data-rhythm-calibration-unstable className="mt-2 text-[11px] font-black text-rose-300">ばらつきが大きめです。もう1度合わせると、より合った値になります。</p>}
        </div>
        <div className="mx-auto mt-5 grid max-w-sm grid-cols-1 gap-2">
          <button data-rhythm-calibration-apply className="min-h-[52px] rounded-xl bg-amber-400 text-base font-black text-slate-950" onClick={()=>onApplyCalibration&&onApplyCalibration(measured)}>この値（{label}）にして戻る</button>
          <button data-rhythm-calibration-retry className="min-h-[48px] rounded-xl bg-fuchsia-700 font-black" disabled={startLockRef.current} onClick={()=>beginRun(runRef.current?.startBest)}>もう1度合わせる</button>
          <button data-rhythm-calibration-cancel className="min-h-[48px] rounded-xl border border-white/20 bg-slate-800 font-black" onClick={abort}>使わずにオプションへ戻る</button>
        </div>
      </>:<>
        <p className="mx-auto mt-5 max-w-sm rounded-2xl border border-rose-300/40 bg-rose-950/30 p-4 text-center text-[12px] font-bold leading-relaxed text-rose-100">うまく測れませんでした。ノーツが判定ラインへ来た瞬間に叩いてください（MISSは数えません）。</p>
        <div className="mx-auto mt-5 grid max-w-sm grid-cols-1 gap-2">
          <button data-rhythm-calibration-retry className="min-h-[52px] rounded-xl bg-fuchsia-700 text-base font-black" disabled={startLockRef.current} onClick={()=>beginRun(runRef.current?.startBest)}>もう1度合わせる</button>
          <button data-rhythm-calibration-cancel className="min-h-[48px] rounded-xl border border-white/20 bg-slate-800 font-black" onClick={abort}>オプションへ戻る</button>
        </div>
      </>}
    </main>;}
  if(view.status==='result'&&!questTurnRef.current){const result=view.result,/* ランク・満点の何% は、コンボボーナス(SINGULARITY)を抜いた点で出す */bareScore=rhythmBareScore(view.score,result),rank=rhythmRankForScore(bareScore);
    // 大きく出すマスモン。どの子かは rhythmResultHeroIndex が決める(モンスターノーツを取れた子からランダム。乱数は演奏の始めに1回だけ決めた heroSeed)。
    // 横に広いときは左の欄、縦持ちはスコアの札の左に出す。同じ子を1回だけ決めて両方で使う
    const index=rhythmResultHeroIndex(sideArtUrls,runRef.current?.abilityCounts,runRef.current?.heroSeed);const heroArt=index>=0?sideArtUrls[index]:'';const heroArtStyle=index>=0&&monsters[index]?monsterArtBakeStyle(monsters[index].baseId,monsters[index].imageUrl):undefined;
    // すぐ右に字がある所(縦の結果・ひとことの札)は、尻尾の先が字にかからない大きさまで
    const heroArtSmallStyle=index>=0&&monsters[index]?monsterArtBakeStyle(monsters[index].baseId,monsters[index].imageUrl,undefined,1.12):undefined;
    // ===== リザルトの演出は結果で変える(2026-09-13・ユーザー依頼
    //   「演奏後のリザルト結果に応じて演出を変えてほしい」) =====
    // ★段(tier)はランクから作る。CSSの条件を増やさずに済むよう、数字ひとつへまとめる。
    //   M=5 / SS=4 / S=3 / A=2 / B・C=1 / それ以下=0。
    // ★失敗(FAILED)は段に関わらず出さない。派手に祝う画面ではないため。
    // ★演出量と軽量モードはここでも効かせる(器へそのまま渡して、CSS側で止める)。
    const rankTier=result.cleared===false?0:({MF:5,M:5,SS:4,S:3,A:2,B:1,C:1}[rank]||0);
    // 数え上げ(2026-11-23・案A)。止まった形のときは countAnim が無い(演出の設定「結果の画面の演出」が「出さない」・練習)
    const countOn=!!result.countAnim&&!tutorialProp;
    const prevBest=Math.max(0,Number(result.previousBestScore)||0);
    const crossMs=countOn&&result.isNewRecord?(rhythmResultCrossMs(prevBest,view.score)??RHYTHM_RESULT_COUNT.janAt):null;
    const titleTier=rhythmCelebrateTierOf(result);
    const RC=RHYTHM_RESULT_COUNT;
    // 全画面の一新(42-refresh-f.jsx)。公開の印が切の端末では何も変わらない。いまはひとりの演奏の結果だけ(マルチ・レイドはこのあと。ダンジョンは別の担当)
    const rfb=homeRefreshOn()&&(regularSolo||multi||raidPlay);if(rfb)ensureRefreshBeatCss(); // 新しい見た目: ひとり・マルチ・レイドの結果(ダンジョンと練習は今のまま)
    return <main ref={resultRootRef} data-rhythm-result data-rbt={rfb?(multi?'multi':raidPlay?'raid':'1'):undefined} data-mb-ticket={regularSolo&&!rfb?'solo':undefined} data-rank={rank} data-rank-tier={String(rankTier)} data-rhythm-count-anim={countOn?'1':undefined} data-rhythm-result-tier={titleTier||undefined}
      data-rhythm-effect={settings.effectAmount} data-rhythm-lightweight={settings.lightweightMode?'true':'false'}
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white [container-type:inline-size] landscape:pl-[var(--mh-sa-left)] landscape:pr-[var(--mh-sa-right)]" style={{paddingTop:'var(--mh-sa-top)',...(crossMs!==null?{'--mh-record-badge-delay':`${crossMs}ms`}:{}),'--mh-count-score-at':`${RC.scoreAt}ms`,'--mh-count-jan':`${RC.janAt}ms`,'--mh-count-stamp':`${RC.stampAt}ms`,'--mh-count-ribbon':`${RC.ribbonAt}ms`,'--mh-count-rest':`${RC.restAt}ms`,'--mh-count-combo-pop':`${RC.comboAt+RC.comboMs}ms`,'--mh-row-ms':`${RC.rowMs}ms`}}>
{regularSolo&&!rfb&&<style data-rhythm-solo-result-skin>{RHYTHM_SOLO_RESULT_CSS}</style>}
{/* ===== リザルトの並び(2026-09-26・ユーザー依頼「リザルト画面や曲選択画面をこれを参考にしたい」＝バンドリ！のリザルト) =====
    上から「曲の札(ジャケット・曲名・難易度・ランクのゲージ・ランク)」→「SCORE と自己ベスト」→「判定の表と MAX COMBO」。
    そのあとに周回・ビートP・解放・ライブログを並べ、ボタンは下の帯へ固定する(スクロールしても隠れない・中身も隠さない)。
    器の幅が680px以上(スマホの横向き)のときは左にマスモンの絵を細めに置き(22%)、右は「曲の札(2列ぶち抜き)」の下に「スコア | 判定の表とMAX COMBO」を並べて、1画面で結果が読めるようにする
    (2026-09-26・ユーザー指摘「マスモンで左全部取るせいで横スペースがうまく使えてない」。31%あって、スコアと判定が縦に積まれ画面の外へはみ出していた)。
    ★向き(landscape:)ではなく器の幅で分ける。タブレットの横向きは枠が600px幅のままなので、2列にすると詰まる
    ★背景のジャケットのぼかしは止まった絵を1回描くだけ。軽量モードでは出さない(index.html) */}
{hudArtSrc&&!rfb&&<div data-rhythm-result-backdrop aria-hidden="true" style={{backgroundImage:`url("${hudArtSrc}")`}}/>}
<div data-rhythm-result-frame className="relative flex min-h-0 flex-1 flex-col [@container(min-width:680px)]:flex-row">
{/* 横に広いときだけ、左に演奏に連れていったマスモンを大きく出す。どの子かは rhythmResultHeroIndex が決める(モンスターノーツを取れた子からランダム。2026-09-26 ユーザーが選んだ決め方)。絵は両サイドのマスモン用に焼いた1枚(sideArtUrls)を使い回す。
    マスモンがいないときは曲のジャケットを出す */}
{/* ★マスモンの下に、この演奏で入ったもの(クイック∞周回・経験値・ダイヤ・ビートP・ラッキーラッシュ)をまとめて出す
    (2026-09-26・ユーザー指摘「マスモン表示エリアがもったいなく感じる」→「欄は残し、獲得物も出す」を選んだ)。
    横に広いときは下の同じ札を隠すので、同じことが2か所に出ることはない。縦持ちは今までどおり下の札だけ */}
{(()=>{const art=heroArt;
  const runOk=!!quickRunAward&&quickRunAward.loops>0,runFailed=!!quickRunAward&&quickRunAward.loops===0&&quickRunAward.cleared===false;
  const beat=result.eventPointAward&&result.eventPointAward.amount>0?result.eventPointAward:null;
  const luck=result.luck&&(result.luck.draws>0||result.luck.points>0)?result.luck:null;
  const gains=runOk||runFailed||!!beat||!!luck;
  if(rfb||(!art&&!hudArtSrc&&!gains))return null;
  return <aside data-rhythm-result-hero className="relative hidden w-[22%] max-w-[220px] shrink-0 flex-col items-center justify-center gap-2 p-2 [@container(min-width:680px)]:flex">
  {(art||hudArtSrc)&&<div aria-hidden="true" className="relative flex min-h-0 w-full flex-1 items-center justify-center">{art?<img data-rhythm-result-hero-art src={art} style={heroArtStyle} alt="" draggable={false} decoding="async" className="relative max-h-full w-full object-contain"/>:<img data-rhythm-result-hero-jacket src={hudArtSrc} alt="" draggable={false} decoding="async" className="relative aspect-square w-[82%] rounded-2xl border border-white/20 object-cover"/>}</div>}
  {gains&&<div data-rhythm-result-hero-gains className="relative w-full shrink-0 space-y-1.5 text-left">
    {runOk&&<div data-rhythm-result-hero-gains-run className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/60 px-2 py-1.5">
      <div className="flex items-baseline justify-between gap-1"><span className="text-[9px] font-black text-fuchsia-200">{quickRunAward.expedition?'遠征':'クイック∞周回'}</span><b className="text-[15px] font-black leading-none text-white">+{quickRunAward.loops}周{quickRunAward.expedition?'ぶん':''}</b></div>
      {quickRunAward.eventBoosted&&<div className="mt-0.5 text-[9px] font-black text-amber-200">{quickRunAward.scale>RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE?`${(rhythmLoopCampaignAt(Date.now())?.banner?.emoji)||'🎟️'} キャンペーン中 ×`:'🏆 イベント対象曲 ×'}{quickRunAward.scale}</div>}
      {quickRunAward.multiScale>1&&<div className="mt-0.5 text-[9px] font-black text-cyan-200">👥 対戦ボーナス ×{quickRunAward.multiScale}</div>}
      <div className="mt-0.5 text-[9px] font-black text-slate-300">{quickRunAward.expedition?`合計 ${Number(quickRunAward.total||0).toLocaleString()}周ぶん`:`${quickRunAward.fromLoop}周目 → ${quickRunAward.toLoop}周目`}</div>
      <div className={`mt-0.5 ${quickRunAward.expedition?'hidden':'flex'} flex-wrap gap-x-2 text-[9px] font-bold text-slate-300`}>
        <span>経験値 <b className="text-cyan-300">+{Number(quickRunAward.xp||0).toLocaleString()}</b></span>
        <span>ダイヤ <b className="text-amber-300">+{Number(quickRunAward.gold||0).toLocaleString()}</b></span>
        {quickRunAward.bond>0&&<span>絆 <b className="text-pink-300">+{Number(quickRunAward.bond).toLocaleString()}</b></span>}
        {quickRunAward.psyche>0&&<span>🌈 <b className="text-fuchsia-200">+{Number(quickRunAward.psyche).toLocaleString()}</b></span>}
        {quickRunAward.shard>0&&<span>🎖️ <b className="text-amber-200">+{Number(quickRunAward.shard).toLocaleString()}</b></span>}
      </div>
    </div>}
    {runFailed&&<div data-rhythm-result-hero-gains-run-failed className="rounded-xl border border-rose-400/50 bg-rose-950/60 px-2 py-1.5">
      <div className="flex items-baseline justify-between gap-1"><span className="text-[9px] font-black text-rose-200">{quickRunAward.expedition?'遠征':'クイック∞周回'}</span><b className="text-[15px] font-black leading-none text-rose-200">+0周</b></div>
      <p className="mt-0.5 text-[9px] font-bold leading-snug text-rose-100">ライフが0になったので周回クリアになりません（クリアなら +{Number(quickRunAward.baseLoops||0)}周）</p>
    </div>}
    {beat&&<div data-rhythm-result-hero-gains-beat className="flex items-baseline justify-between gap-1 rounded-xl border border-violet-400/50 bg-violet-950/60 px-2 py-1.5"><span className="whitespace-nowrap text-[9px] font-black text-violet-200">{rfb?<MarketCoin c="beatPoint" size={13}/>:'🎟️'} ビートP{beat.target?' ×1.5':''}{beat.lengthBonusPercent>0&&<span data-rhythm-result-hero-gains-beat-length className="block text-sky-200">長さ+{beat.lengthBonusPercent}%</span>}{beat.multiScale>1&&<span className="block text-cyan-200">👥 対戦 ×{beat.multiScale}</span>}</span><b className="text-[15px] font-black leading-none text-white">+{beat.amount.toLocaleString()}P</b></div>}
    {luck&&<div data-rhythm-result-hero-gains-luck className="flex items-baseline justify-between gap-1 rounded-xl border border-lime-300/50 bg-lime-950/50 px-2 py-1.5"><span className="text-[9px] font-black text-lime-200">🍀 ラッキー</span><b className="text-[13px] font-black leading-none tabular-nums text-white">{Number(luck.points).toLocaleString()}pt</b></div>}
  </div>}
</aside>;})()}
<div data-rhythm-result-body className="relative flex min-h-0 min-w-0 flex-1 flex-col">
<div data-rhythm-result-scroll className="min-h-0 flex-1 overflow-y-auto px-4 pb-3 pt-3">
{/* 英字の飾りの題「RHYTHM RESULT」は外した(2026-12-05 r1205-045 見た目の決まり §0b-7)。曲の札がいちばん上に来る */}
<div data-rhythm-result-summary className="[@container(min-width:680px)]:grid [@container(min-width:680px)]:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)] [@container(min-width:680px)]:items-start [@container(min-width:680px)]:gap-2">
{/* 横に広いときは、曲の札だけを2列ぶち抜きで上に置く(2026-09-26・ユーザー報告「また曲名切れ」)。
    半分の幅に曲の札を入れていたら、曲名が「魔窟…」になり、Lv.とランクのゲージもランクの丸に押しつぶされていた。
    この箱は横に広いときだけ中身を格子へそのまま並べ(contents)、曲の札=1行目の2列、スコア=左、判定=右(2行ぶん)にする */}
<div data-rhythm-result-summary-main className="[@container(min-width:680px)]:contents">
<section data-rhythm-result-song className="flex items-center gap-2.5 rounded-2xl border border-white/15 bg-slate-900/85 p-2.5 [@container(min-width:680px)]:col-span-2">
  {hudArtSrc&&<img data-rhythm-result-jacket src={hudArtSrc} alt="" draggable={false} decoding="async" className="h-16 w-16 shrink-0 rounded-xl border border-white/20 object-cover"/>}
  {/* 円盤石: 点を数えている間は CD のように回り、ランクの時刻(--mh-count-stamp)に止まって刻まれる */}{rfb&&<RefreshBeatDisc rank={tutorialProp?'':rank} letter={false} tier={titleTier||''} down={result.cleared===false}/>}{rfb&&heroArt&&<div className="rbt-mon" aria-hidden="true"><img src={heroArt} alt="" draggable={false} decoding="async"/></div>}
  <div className="min-w-0 flex-1">
    <b data-rhythm-result-song-name className="line-clamp-2 block text-base font-black leading-tight [word-break:auto-phrase]"><RhythmSongName song={song}/>{rhythmSongShortTag(song)}</b>
    <div data-rhythm-result-level-row className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 text-[11px]"><b data-rhythm-difficulty-name className={`font-black ${rhythmDifficultyTextColor(difficulty.id)}`}>{difficulty.id}</b>{Number.isFinite(Number(chart.level))&&<span data-rhythm-result-level className="font-black tabular-nums text-slate-300">Lv.{chart.level}</span>}{/* その難易度での出来(2026-10-20 改善部 M6)。ランクは点数そのもので決まり、EASY は満点でも B まで(上限ランクの決まりは変えない)。
        ほぼ満点でも大きな「D」だけが見えないよう、その難易度の満点に対して何%取れたかを小さく添える */}{Number(difficulty.maxScore)>0&&<span data-rhythm-result-achievement className="whitespace-nowrap font-black tabular-nums text-amber-200">満点の{Math.min(100,Math.floor(bareScore/Number(difficulty.maxScore)*100))}%</span>}</div>
    {/* ランクのゲージ。その難易度の満点で届く上の5ランクに目印を置き、いまのスコアまで塗る。
        区切りは RHYTHM_RANKS のまま(ランクの決め方は変えない)。満点で届かないランクは出さない */}
    {!tutorialProp&&(()=>{const max=Number(difficulty.maxScore)>0?Number(difficulty.maxScore):1000000;const asc=RHYTHM_RANKS.filter(item=>item.min>0&&item.min<=max).slice().reverse();const marks=asc.slice(-5);if(!marks.length)return null;const lowIndex=asc.indexOf(marks[0])-1;const low=lowIndex>=0?asc[lowIndex].min:0;const span=Math.max(1,max-low);const at=value=>Math.max(0,Math.min(100,(value-low)/span*100));return <div data-rhythm-result-gauge className="mt-1.5 pr-1.5">
      <div className="relative h-2 rounded-full bg-slate-800"><i data-rhythm-result-gauge-fill className="absolute inset-y-0 left-0 block rounded-full" style={{width:`${at(bareScore).toFixed(1)}%`}}/>{marks.map(item=><i key={item.id} className="absolute top-1/2 block h-3 w-px -translate-y-1/2 bg-white/60" style={{left:`${at(item.min).toFixed(1)}%`}}/>)}</div>
      <div className="relative mt-0.5 h-3 text-[9px] font-black leading-none">{marks.map(item=>{const reached=bareScore>=item.min;return <span key={item.id} data-rhythm-result-gauge-mark={item.id} data-reached={reached?'1':'0'} className={`absolute -translate-x-1/2 ${reached?RHYTHM_RANK_COLORS[item.id]||'text-white':'text-slate-600'}`} style={{left:`${at(item.min).toFixed(1)}%`}}>{item.id}</span>;})}</div>
    </div>;})()}
  </div>
  {!tutorialProp&&<div data-rhythm-result-rank data-r={rfb&&countOn?rank:undefined} data-rank-tier={String(rankTier)} className={`relative flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-full border-4 border-current text-[38px] font-black italic ${RHYTHM_RANK_COLORS[rank]}`}>{rank}{countOn&&<i data-rhythm-result-rank-ring aria-hidden="true"/>}{titleTier&&<b data-rhythm-result-title-ribbon data-tier={titleTier}>{titleTier==='am'?'ALL MARVELOUS':titleTier==='ae'?'ALL EXCELLENT':'FULL COMBO'}</b>}</div>}
</section>
{/* アシストモード・ミラー譜面で遊んだことを、結果の上で言う。アシストは記録に残らないことも添える */}
{(result.assist||result.mirror)&&<div data-rhythm-result-play-mode className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] font-black [@container(min-width:680px)]:col-start-1 [@container(min-width:680px)]:mt-0">{result.assist&&<span className="rounded-full border border-emerald-300/60 bg-emerald-500/15 px-2 py-0.5 text-emerald-100">🛟 アシストモード（スコア8割・記録には残りません{Number(result.assistGuarded)>0?`・ガード${Number(result.assistGuarded)}回`:''}）</span>}{result.mirror&&<span className="rounded-full border border-sky-300/60 bg-sky-500/15 px-2 py-0.5 text-sky-100">↔ ミラー譜面</span>}</div>}
<section data-rhythm-result-score-card data-new-record={result.isNewRecord?'1':'0'} data-record-wait={crossMs!==null?'1':undefined} data-count-prev={countOn?prevBest:undefined} data-count-score={countOn?view.score:undefined} className="mt-2 min-w-0 rounded-2xl border border-white/10 bg-slate-900/85 px-3 py-2 [@container(min-width:680px)]:col-start-1 [@container(min-width:680px)]:mt-0">
  {/* 2026-09-26 に見本の大きさへ(ユーザー指示「見本のほうがサイズ感が見やすい」)。SCOREの数字を大きく、
      縦持ちでも左にマスモンを出す(横に広いときは左の欄に出ているので、ここでは出さない) */}
  <div className="flex items-center gap-2">
    {heroArt&&!rfb&&<div data-rhythm-result-hero-portrait aria-hidden="true" className="-my-1 w-[34%] max-w-[150px] shrink-0 [@container(min-width:680px)]:hidden"><img data-rhythm-result-hero-art src={heroArt} style={heroArtSmallStyle} alt="" draggable={false} decoding="async" className="max-h-[140px] w-full object-contain"/></div>}
    <div className="min-w-0 flex-1">
      {/* ハイスコア更新(2026-10-06): 札を大きくし、前より何点伸びたかと前回のBESTを添える。演出が重なるときは、それが引いてから札を弾ませる */}
      <div className="flex flex-wrap items-center gap-1.5"><small className="text-[11px] font-black italic tracking-[.25em] text-slate-300">SCORE</small>{result.isNewRecord&&<b data-rhythm-new-record style={{'--mh-record-badge-delay':crossMs!==null?`${crossMs}ms`:'.15s'}} className="whitespace-nowrap rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-black leading-none text-slate-950">✨ NEW RECORD</b>}{result.isNewRecord&&Number(result.previousBestScore)>0&&view.score>result.previousBestScore&&<b data-rhythm-record-gain className="whitespace-nowrap rounded-full border border-lime-300/70 bg-lime-400/15 px-2 py-0.5 text-[10px] font-black leading-none tabular-nums text-lime-200">+{(view.score-result.previousBestScore).toLocaleString()}</b>}</div>
      {/* 7桁(100万点〜)でも、マスモンの絵の横の狭い幅(320幅で約166px)からはみ出さないよう、置ける幅で字を小さくする。横に広い画面の上限は38px(2026-10-29) */}
      <div className="[container-type:inline-size] [--mh-result-score-max:42px] [@container(min-width:680px)]:[--mh-result-score-max:38px]"><div className="relative">{countOn&&<i data-rhythm-result-jan aria-hidden="true"/>}<div data-rhythm-result-score {...(countOn?{'data-count-to':view.score,'data-count-at':RC.scoreAt,'data-count-ms':RC.scoreMs}:{})} className="font-black leading-none tabular-nums" style={{fontSize:`min(var(--mh-result-score-max), ${rhythmScoreFitSize(Math.max(Number(view.score)||0,Number(result.score)||0).toLocaleString(),42,22)})`}}>{view.score.toLocaleString()}</div></div></div>
      {Number(result.comboBonus)>0&&<small data-rhythm-result-combo-bonus className="mt-0.5 block whitespace-nowrap text-[11px] font-black tabular-nums text-amber-200">コンボボーナス +{Number(result.comboBonus).toLocaleString()}</small>}
      {result.isNewRecord&&Number(result.previousBestScore)>0&&<small data-rhythm-record-prev className="mt-0.5 block text-[10px] font-bold tabular-nums text-amber-200/90">前回のベスト {Number(result.previousBestScore).toLocaleString()}</small>}
    {/* ===== クリアか失敗か(2026-09-12・ユーザー指示) =====
    「終了後にクリアか失敗かもわかるようにして / それによって経験値も変わるから」。
    ランクやスコアより先に、まずここで結果を言い切る。失敗はライフが0になったまま
    曲を終えたとき(不可逆のDOWN)だけ。入る周回数(=経験値)も半分になる。
    ★古い result(cleared を持たない)はクリア扱いにする。
    ★2026-09-26 にスコアの下へ横長で置いた(数字を大きくするため、右の箱をやめた) */}
{/* 「叩いて練習する」(tutorialProp)は記録にもランクにも関わらないので、CLEAR と「次のランクまで」は出さず、ひとことだけにする
    (2026-10-26 カゲあつ「全部MISSでも大きくCLEAR、次のランクFまであと600,000と出る」) */}
{tutorialProp&&<p data-rhythm-result-practice className="mt-1.5 rounded-xl border-2 border-cyan-300/50 bg-cyan-950/40 px-2 py-1.5 text-[12px] font-black leading-snug text-cyan-100" style={JA_WRAP_STYLE}>{jaWrap('おつかれさま！本番の曲で遊んでみよう')}<small className="mt-0.5 block text-[9px] font-bold text-cyan-200/80" style={JA_WRAP_STYLE}>{jaWrap('練習のスコアは記録に残りません')}</small></p>}
{!tutorialProp&&(()=>{const failed=result.cleared===false;return <div data-rhythm-result-clear data-cleared={failed?'false':'true'} className="mt-1.5 flex items-center gap-2 rounded-xl border-2 px-2 py-1"><b className="shrink-0 text-lg font-black leading-none">{failed?'FAILED':'CLEAR'}</b><small className="min-w-0 break-keep text-[9px] font-black leading-snug">{/* 折ってよい所だけ <wbr>(横向きで「演奏しま／した」と折れていた・2026-10-27) */failed?<>ライフが0に<wbr/>なったまま<wbr/>曲が<wbr/>終わりました<wbr/>（DOWN）</>:<>ライフを<wbr/>残して<wbr/>最後まで<wbr/>演奏しました</>}</small></div>;})()}
    </div>
  </div>
  {rfb&&!tutorialProp&&(()=>{const kind=result.cleared===false?'ng':RFB_TIER[titleTier]||'ok';return <i className="rbt-stamp" data-k={kind}>{kind==='ng'?'FAILED':kind==='ok'?'CLEAR':<>{RFB_TIER_TEXT[kind].split(' ')[0]}<br/>{RFB_TIER_TEXT[kind].split(' ')[1]}</>}</i>;})()}
  {/* 新記録のときは BEST SCORE が上の大きなスコアと同じ数字になるので出さない(前回のベストは NEW RECORD の下に出ている・2026-11-23 API総点検② V19) */}
  {/* ダンジョン・無限回廊は自己ベストに入らないので「BEST SCORE 0」だった。代わりにこの階の点数(倍率の内わけ)と、階を越えたときのライフの戻りを出す(2026-12-17 社長の写真・39-rhythm-dungeon-effects.jsx) */}{!tutorialProp&&dungeon&&!dungeon.quest&&typeof dungeon.resultInfo==='function'&&typeof RhythmDungeonResultScore==='function'&&<RhythmDungeonResultScore info={(()=>{try{return dungeon.resultInfo(result);}catch{return null;}})()} healedInPlay={runRef.current&&runRef.current.dgHealed||0} bare={result.dungeonBare||null} bareNew={result.dungeonBareNew===true} bareOff={result.dungeonBareOff||''}/>}
  {!tutorialProp&&!(dungeon&&!dungeon.quest)&&!(result.isNewRecord&&Number(result.bestScore)===Number(result.score))&&<div className={`mt-1 flex items-baseline justify-between gap-2 border-t border-white/10 pt-1 text-[11px] font-black${rfb?' rbt-best':''}`}><span className="tracking-wider text-slate-400">BEST SCORE</span><b data-rhythm-result-best className="tabular-nums text-slate-100">{result.bestScore.toLocaleString()}</b></div>}
  {/* 次のランクまでのあと少し。その難易度の満点では届かないランクは出さない(rhythmNextRankId が止める) */}
{!tutorialProp&&(()=>{const nextId=rhythmNextRankId(bareScore,difficulty.maxScore);const next=nextId?RHYTHM_RANKS.find(item=>item.id===nextId):null;if(!next)return null;const need=next.min-bareScore;if(!(need>0))return null;return <p data-rhythm-next-rank={nextId} className="mt-0.5 text-[11px] font-black tabular-nums text-slate-300">次のランク <b className={RHYTHM_RANK_COLORS[nextId]||'text-white'}>{nextId}</b> まで あと {need.toLocaleString()}</p>;})()}
{/* 前の自己ベストとの差。更新したら「+いくつ」、届かなかったら「あといくつ」。
    次の1回の目標が数字で分かるようにする。前の記録が無い(初めて遊んだ)ときは出さない */}
{/* 2026-11-23 案A: 自己ベストの印を付けた棒を添え、数え上げに合わせて伸ばす(越えたら金の札が弾む)。届かなかったら「あと ○○」を赤みの字で残す */}
{/* アシストの点は自己ベストに入らないので、差の行と棒は出さない(上に「記録には残りません」と出ている・2026-12-10 点検 #5) */}{(()=>{const prev=prevBest;if(!(prev>0)||result.assist)return null;const diff=view.score-prev;const max=Math.max(view.score,prev)*1.004;
  return <div data-rhythm-result-vs-best data-prev={prev} data-score={view.score} data-max={max} className="mt-1">
    <div data-rhythm-result-vs-best-gauge aria-hidden="true" className="relative mt-2.5 h-1.5 rounded-full bg-slate-800"><i data-rhythm-result-vs-best-fill className="absolute inset-0 block rounded-full" style={{transform:`scaleX(${Math.min(1,view.score/max).toFixed(4)})`}}/><i data-rhythm-result-vs-best-mark className="absolute -top-1 -bottom-1 block w-0.5" style={{left:`${(prev/max*100).toFixed(2)}%`}}><small className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] font-black not-italic leading-none">BEST</small></i></div>
    <p data-rhythm-best-diff data-short={rfb&&result.isNewRecord?'1':undefined} data-reached={diff>=0?'1':'0'} className={`mt-1 text-[11px] font-black tabular-nums ${diff>0?'text-emerald-300':diff===0?'text-slate-400':'text-rose-300'}`}>{rhythmBestDiffText(view.score,prev,rfb&&result.isNewRecord)}</p>
  </div>;})()}
</section>
</div>
<div data-rhythm-result-summary-judgments className="mt-2 min-w-0 [@container(min-width:680px)]:col-start-2 [@container(min-width:680px)]:row-start-2 [@container(min-width:680px)]:row-span-2 [@container(min-width:680px)]:mt-0">
{/* 判定の割合を1本の帯で。数字の表を読む前に、どの判定が多かったかが色でひと目で分かる。
    色は遊んでいるときに弾ける光と同じ(rhythmJudgmentColor)。0件の判定は帯に出さない */}
{(()=>{const total=RHYTHM_JUDGMENT_IDS.reduce((sum,id)=>sum+(Number(view.counts[id])||0),0);if(!(total>0))return null;return <div data-rhythm-result-ratio aria-hidden="true" className="mb-1.5 flex h-2 w-full overflow-hidden rounded-full bg-slate-800">{RHYTHM_JUDGMENT_IDS.map(id=>{const count=Number(view.counts[id])||0;return count>0?<i key={id} data-rhythm-result-ratio-part={id} className="block h-full" style={{width:`${(count/total*100).toFixed(2)}%`,background:rhythmJudgmentColor(id)}}/>:null;})}</div>;})()}
<section data-rhythm-result-judgments className="flex items-stretch gap-2">
<dl data-rhythm-result-judgment-table className="grid min-w-0 flex-1 grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 rounded-2xl border border-white/10 bg-slate-900/85 px-3 py-2 text-[15px] italic max-[359px]:gap-y-0 max-[359px]:py-1.5 max-[359px]:text-[13px]">{RHYTHM_JUDGMENT_IDS.map(id=><React.Fragment key={id}>
  {/* ★ぴったりのMARVELOUS(前後0.02秒以内)の回数。MARVELOUSの**内数**だが、並びは
      MARVELOUSの**上**へ置く(2026-09-13・ユーザー指示「普通に表示はMarvelousの上に
      JUST Marvelousがくるようにして」)。スコア・ランク・自己ベストには一切関わらない。 */}
  {id==='MARVELOUS'&&<React.Fragment key="precise">
    {/* ★大きさも並びもほかの判定と同じにする(2026-09-13・ユーザー指摘
        「リザルトの方もJUST Marvelous地味すぎる / スコアには乗らないだけで
        並びは同じようにして色合いは合わせて」)。小さくしていたのをやめる */}
    <dt data-rhythm-result-precise-label data-rhythm-judgment-row="JUST" style={{'--mh-row-d':`${RC.rowAt}ms`}}>JUST MARVELOUS</dt>
    <dd data-rhythm-result-precise data-rhythm-judgment-row="JUST" className="text-right font-mono" style={{'--mh-row-d':`${RC.rowAt}ms`}} {...(countOn?{'data-count-to':Number(view.precise)||0,'data-count-at':RC.rowAt,'data-count-ms':RC.rowMs,'data-count-plain':'1'}:{})}>{Number(view.precise)||0}</dd>
  </React.Fragment>}
  {/* 判定の内訳は、遊んでいるときに出る判定の色と同じ色で出す
      (2026-09-13・ユーザー指示「JUST Marvelous（虹）/ Marvelous（金）みたいな」)。
      色は index.html の [data-rhythm-judgment-row] で決まる */}
  {(()=>{const at=RC.rowAt+(RHYTHM_JUDGMENT_IDS.indexOf(id)+1)*RC.rowStep;return <><dt data-rhythm-judgment-row={id} style={{'--mh-row-d':`${at}ms`}}>{id}</dt><dd data-rhythm-judgment-row={id} className="text-right font-mono" style={{'--mh-row-d':`${at}ms`}} {...(countOn?{'data-count-to':Number(view.counts[id])||0,'data-count-at':at,'data-count-ms':RC.rowMs,'data-count-plain':'1'}:{})}>{view.counts[id]}</dd></>;})()}
</React.Fragment>)}
</dl>
{/* MAX COMBO は判定の表の右に大きく出す(バンドリ！の COMBO の置き方)。色は遊んでいるときの段と同じ */}
<div data-rhythm-result-combo className="flex w-[34%] shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-slate-900/85 px-2 py-2 text-center [@container(min-width:680px)]:w-[31%]">
  {/* 狭い画面で「MAX/COMBO」と2行にならないよう、字の間を詰めて1行に保つ(2026-10-20 改善部 M3) */}
  <small className={`whitespace-nowrap text-[10px] font-black tracking-[.2em] max-[359px]:tracking-[.06em] ${rhythmComboTextColor(view.maxCombo)}`}>MAX COMBO</small>
  <b data-rhythm-max-combo className={`block text-[34px] font-black leading-tight tabular-nums max-[359px]:text-[28px] ${rhythmComboTextColor(view.maxCombo)}`} {...(countOn?{'data-count-to':Number(view.maxCombo)||0,'data-count-at':RC.comboAt,'data-count-ms':RC.comboMs,'data-count-plain':'1'}:{})}>{view.maxCombo}</b>
  {/* 刻みの数え方(2026-10-17): ホールド・スライドの刻みもノーツとしてコンボに数えたことと、取れた刻みの数を出す */}
  {view.result?.scoreVersion===2&&(()=>{/* 白いノーツは判定の表に入れて出すので、刻みの行は HOLD・SLIDE の刻みだけ(tickShown)。記録・ランキングの刻みの数は今のまま */const tk=view.result.tickShown||{just:view.result.tickJust,total:view.result.tickTotal,miss:view.result.tickMiss};return <small data-rhythm-result-ticks className="mt-0.5 block text-[10px] font-bold leading-tight text-slate-300">刻み <b className="tabular-nums text-white">{tk.just}</b>/{tk.total}{tk.miss>0?<span className="inline-block whitespace-nowrap text-rose-300">{/* かっこの途中で折れないかたまり(幅320で「(MISS／3)」と折れていた・2026-12-10 点検 #7) */}(MISS {tk.miss})</span>:null}{/* 中央そろえの2行で行の頭がずれていたので、左そろえにする(2026-11-23 API総点検② V22) */}<span className="block text-left text-[9px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('ホールド・スライドの刻みもコンボに数えます')}</span></small>;})()}
  <div className="mt-1.5 grid w-full grid-cols-2 gap-1 text-[10px] font-black"><span data-rhythm-result-fast className="rounded-lg bg-cyan-500/15 py-1 text-cyan-200">FAST<b className="block text-sm tabular-nums text-white">{view.fast}</b></span><span data-rhythm-result-slow className="rounded-lg bg-fuchsia-500/15 py-1 text-fuchsia-200">SLOW<b className="block text-sm tabular-nums text-white">{view.slow}</b></span></div>
</div>
</section>
{/* FAST と SLOW が大きく片寄ったときだけ、くせをひとこと。EXCELLENT 以下の FAST・SLOW だけで数える(上の数字はそのまま)。
    数が少ないうちは偶然の片寄りなので出さない(合わせて12回以上・片方が倍以上) */}
{(()=>{const fast=Number(view.fastLow)||0,slow=Number(view.slowLow)||0;if(calibrating||fast+slow<12)return null;const early=fast>=slow*2,late=slow>=fast*2;if(!early&&!late)return null;return <p data-rhythm-timing-tendency className={`mt-2 rounded-xl border px-3 py-2 text-[10px] font-bold leading-relaxed ${early?'border-cyan-400/30 bg-cyan-950/30 text-cyan-100':'border-fuchsia-400/30 bg-fuchsia-950/30 text-fuchsia-100'}`}>{/* 言葉の途中で折れていた(「オプ/ション」・2026-11-23 API総点検② V23) */}<span style={JA_WRAP_STYLE}>{jaWrap(`${early?'FASTが多めでした。少し早く叩くくせがあるようです。':'SLOWが多めでした。少し遅れて叩くくせがあるようです。'}${homeRefreshOn()?'気になるときは、オプションの「タイミング」で合わせられます。':'気になるときは、オプションの「タイミング調整」→「🎯 実際の画面で合わせる」で合わせられます。'}`)}</span></p>;})()}
</div>
</div>
{/* 2026-11-22 r1119-108(社長の選択「案A スコアが主」・点検 N50): 経験値の箱は、スコアと判定の下へ移した(いちばん上が「経験値 +4」で、今回のスコア・ランクが2番目・3番目だった)。
    ランクアップは重ねた画面(PlayerRankUpFx)の1回だけで伝え、この箱の中の RANK UP の札と判子は index.html で隠す(N51)。横・PC は左の列のまま */}
{/* ビートランクの経験値の棒(2026-10-30 社長「終わったあとに経験値ゲージのバーの動きが見れない」)。(はじめはリザルトのいちばん上に置いていた。2026-11-22 にスコアと判定の下へ移した)
    この1曲でたまった経験値と、ランクが上がったときのごほうび。裏のクイック周回の「経験値」と取り違えないよう、札に「🎵 ビートランク」と書く(PlayerRankGain) */}
<PlayerRankGain kind="beat" award={beatRankAward} hold={resultCountRunning} onFull={onRankBarFull} onDone={onRankBarDone} onStart={onRankBarStart} next={beatRankAward?`ランク${playerRankInfo(beatRankAward.xp).rank+1}で ${beatRankRewardText(playerRankInfo(beatRankAward.xp).rank+1)}`:''}/>
{/* 達成をひと目で分かるように、いちばん上の称号だけを大きく出す(2026-09-03)。
    ALL MARVELOUS > ALL EXCELLENT > FULL COMBO の順に上位。残りは下に小さく並べる。 */}
{!rfb&&<>{(result.fullCombo||result.allExcellent||result.allMarvelous)&&<div data-rhythm-result-celebrate className="my-3 text-center">
  <b className="block text-3xl font-black leading-tight">{result.allMarvelous?'ALL MARVELOUS!!':result.allExcellent?'ALL EXCELLENT!!':'FULL COMBO!'}</b>
  <small className="mt-1 block text-[10px] font-black text-amber-200">{result.allMarvelous?'全てMARVELOUS。文句なしの完璧です':result.allExcellent?'全てEXCELLENT以上。ほぼ完璧です':'1度もコンボを切らずに完走しました'}</small>
</div>}</>}
{!rfb&&<div className="my-3 flex flex-wrap justify-center gap-2 text-xs font-black text-slate-300">{result.fullCombo&&<span>FULL COMBO</span>}{result.allExcellent&&<span>ALL EXCELLENT</span>}{result.allMarvelous&&<span>ALL MARVELOUS</span>}</div>}{/* クイック∞周回を裏で回していたときだけ。曲の長さぶんが周回クリア扱いで入る */}
{/* ビートランクの経験値の棒は、上のまとめ(スコア・判定)のすぐ下にある(2026-11-22) */}
{/* 裏で∞周回していたのに失敗したとき。1周も入らないので、その理由をここで言う
    (2026-09-12・ユーザー指示「失敗しても入るようにすると放置で稼げるようになるから失敗は0にして」)。
    ★裏で周回していない人にはそもそも出ない(quickRunAwardがnullのまま) */}
{quickRunAward&&quickRunAward.loops===0&&quickRunAward.cleared===false&&<div data-rhythm-result-quick-run-failed className="my-3 rounded-2xl border border-rose-400/50 bg-rose-950/30 p-3 text-left [@container(min-width:680px)]:hidden">
  <div className="flex items-baseline justify-between gap-2">
    <span className="text-[10px] font-black tracking-wider text-rose-200">{quickRunAward.expedition?'遠征':'クイック∞周回'}</span>
    <b className="text-lg font-black leading-none text-rose-200">+0周</b>
  </div>
  <p className="mt-1 text-[10px] font-bold leading-relaxed text-rose-100">{quickRunAward.expedition?<>ライフが0になったので、遠征には入りません（クリアしていれば +{Number(quickRunAward.baseLoops||0)}周ぶんでした）。</>:<>ライフが0になったので、周回クリアにはなりません（クリアしていれば +{Number(quickRunAward.baseLoops||0)}周でした）。経験値・ダイヤ・絆・虹のプシュケーも入りません。</>}</p>
  {!quickRunAward.expedition&&<p className="mt-1 text-[9px] font-bold leading-relaxed text-slate-400">裏の周回は止まっていたぶんを取り戻しながら、そのまま続きます。</p>}
</div>}
{quickRunAward&&quickRunAward.loops>0&&<div data-rhythm-result-quick-run className="my-3 rounded-2xl border border-fuchsia-400/40 bg-fuchsia-950/30 p-3 text-left [@container(min-width:680px)]:hidden">
  <div className="flex items-baseline justify-between gap-2">
    <span className="text-[10px] font-black tracking-wider text-fuchsia-200">{quickRunAward.expedition?'遠征':'クイック∞周回'}</span>
    <b className="text-lg font-black leading-none text-white">+{quickRunAward.loops}周{quickRunAward.expedition?'ぶん':''}</b>
  </div>
  {/* イベントの対象曲だけ、ふだんの2倍ではなく3倍で入る(2026-09-11・ユーザー指示)。
      入った周回数だけでは「この曲だから多かった」と気づけないので、その場で言う */}
  {quickRunAward.eventBoosted&&<div data-rhythm-result-quick-run-event className="mt-1.5 rounded-xl border border-amber-300/50 bg-amber-950/40 px-2 py-1 text-[10px] font-black text-amber-200">{quickRunAward.scale>RHYTHM_PLAY_RUN_LOOP_EVENT_SCALE?`${(rhythmLoopCampaignAt(Date.now())?.banner?.emoji)||'🎟️'} キャンペーン中 ×`:'🏆 イベント対象曲 ×'}{quickRunAward.scale}（ふだんの曲は ×{RHYTHM_PLAY_RUN_LOOP_SCALE}）</div>}
  {quickRunAward.multiScale>1&&<div data-rhythm-result-quick-run-multi className="mt-1.5 rounded-xl border border-cyan-300/50 bg-cyan-950/40 px-2 py-1 text-[10px] font-black text-cyan-200">👥 「みんなで遊ぶ」のボーナス(人数・連続) ×{quickRunAward.multiScale}</div>}
  {quickRunAward.expedition?<div data-rhythm-result-expedition className="mt-1 text-[11px] font-black text-slate-200">合計 {Number(quickRunAward.total||0).toLocaleString()}周ぶん</div>:<div className="mt-1 text-[11px] font-black text-slate-200">{quickRunAward.fromLoop}周目 <span className="text-slate-500">→</span> {quickRunAward.toLoop}周目</div>}
  <div className={`mt-1.5 ${quickRunAward.expedition?'hidden':'flex'} flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-bold text-slate-300`}>
    <span>経験値 <b className="text-cyan-300">+{Number(quickRunAward.xp||0).toLocaleString()}</b></span>
    <span>ダイヤ <b className="text-amber-300">+{Number(quickRunAward.gold||0).toLocaleString()}</b></span>
    {quickRunAward.bond>0&&<span>絆 <b className="text-pink-300">+{Number(quickRunAward.bond).toLocaleString()}</b></span>}
    {quickRunAward.psyche>0&&<span>🌈 <b className="text-fuchsia-200">+{Number(quickRunAward.psyche).toLocaleString()}</b></span>}
    {quickRunAward.shard>0&&<span>🎖️ <b className="text-amber-200">+{Number(quickRunAward.shard).toLocaleString()}</b></span>}
  </div>
</div>}
{/* このクリアで上の難易度が開いたら、その場で知らせる。解放は曲えらびで鍵が外れるだけで、
    それまでは戻って難易度ボタンを見ないと気づけなかった。
    ★前の記録がまだクリアしていなかったときだけ(=このプレイで初めて開いたときだけ)出す。
    ★練習・タイミング合わせ・デバッグから始めたプレイは記録に残らないので出さない */}
{/* 連れていったマスモンのひとこと(B3・2026-11-07 社長「見た目と一言だけ」)。ひとりで遊んだ結果だけ。練習・合わせ・デバッグ・マルチには出さない。
    話すのは大きく出しているマスモン(index)。性格と結果でセリフが変わる(rhythmSoloPartnerLine)。券・育ちには何も触れない */}
{(()=>{if(tutorial||calibrating||debugPlay||multi||index<0||!monsters[index])return null;
  if(partnerLineRef.current===null)partnerLineRef.current=typeof rhythmSoloPartnerLine==='function'?rhythmSoloPartnerLine({masu:monsters[index],song,diffId:difficulty?.id,score:view.score,fullCombo:!!result.fullCombo,cleared:result.cleared!==false,who:breederName}):'';
  const line=partnerLineRef.current;if(!line)return null;
  return <div data-rhythm-result-partner-line className="mx-auto my-2 flex max-w-sm items-center gap-2 rounded-2xl border border-sky-300/40 bg-sky-950/40 px-3 py-2">
    {heroArt&&<img src={heroArt} style={heroArtSmallStyle} alt="" aria-hidden="true" className="h-12 w-12 shrink-0 object-contain"/>}
    <div className="min-w-0 flex-1"><small className="block truncate text-[10px] font-black text-sky-200">{monsters[index].name}</small><p style={JA_WRAP_STYLE} className="text-[12px] font-bold leading-snug text-white">{jaWrap(line)}</p></div>
  </div>;})()}
{(()=>{if(tutorial||calibrating||debugPlay||multi||result.assist||result.cleared===false)return null;const before=runRef.current?.startBest;if(before&&before.clear===true)return null;/* 新曲は HARD のクリアで EXPERT と MASTER が1度に開く(2026-10-09・rhythmDifficultyUnlockRequirement)ので、開いたものを全部並べる *//* ビートランク優待券で先に開いている難易度(rhythmBeatRankPassOpens)は「解放されました」に出さない */const openedIds=RHYTHM_SELECTABLE_DIFFICULTY_IDS.filter(id=>rhythmDifficultyUnlockRequirement(id,song.songId)===difficulty.id&&rhythmChartPlayable(song,id)&&!rhythmBeatRankPassOpens(id));if(!openedIds.length)return null;const opened=openedIds.join('・');return <div data-rhythm-result-unlock={openedIds.join(',')} className="mx-auto my-3 max-w-xs rounded-2xl border-2 border-amber-300/70 bg-amber-500/15 px-3 py-2 text-center"><b className="block text-base font-black text-amber-100">🔓 {opened} が解放されました！</b><small className="mt-0.5 block text-[10px] font-bold text-amber-200/90">この曲の {openedIds.map(id=>`${id}（Lv.${song.difficulties[id].level}）`).join('・')} を曲選びで選べます</small></div>;})()}
{result.luck&&(result.luck.draws>0||result.luck.points>0)&&<div data-rhythm-result-luck className="mx-auto my-2 max-w-xs rounded-2xl border border-lime-300/50 bg-lime-950/30 px-3 py-2 text-center [@container(min-width:680px)]:hidden"><small className="block text-[10px] font-black tracking-wider text-lime-200">🍀 ラッキーラッシュ</small><b className="mt-0.5 block text-lg font-black tabular-nums text-white">{Number(result.luck.points).toLocaleString()}pt</b><span className="mt-0.5 block text-[10px] font-bold text-lime-100">抽選 {result.luck.draws}回・RUSH {result.luck.rush}回{result.luck.bonus>0?`・おまけビートP +${result.luck.bonus}P`:''}</span></div>}
{result.eventPointAward&&result.eventPointAward.amount>0&&<div data-rhythm-result-beat-points className="mx-auto my-3 max-w-xs rounded-2xl border border-violet-400/50 bg-violet-950/35 px-3 py-2 text-center [@container(min-width:680px)]:hidden"><small className="block text-[10px] font-black tracking-wider text-violet-200">{rfb?<MarketCoin c="beatPoint" size={14}/>:'🎟️'} ビートP獲得</small><b className="mt-0.5 block text-2xl font-black text-white">+{result.eventPointAward.amount.toLocaleString()}P</b>{result.eventPointAward.multiScale>1&&<span data-rhythm-result-beat-points-multi className="mt-1 block text-[9px] font-black text-cyan-200">👥 「みんなで遊ぶ」のボーナス(人数・連続) ×{result.eventPointAward.multiScale}</span>}{result.eventPointAward.target&&<span className="mt-1 block text-[9px] font-black text-amber-200">イベント対象曲 {result.eventPointAward.targetBoost>0?`いつもの${result.eventPointAward.targetBoost}倍`:'1.5倍'}</span>}{result.eventPointAward.lengthBonusPercent>0&&<span data-rhythm-result-beat-points-length className="mt-1 block text-[10px] font-black text-sky-200">曲の長さ +{result.eventPointAward.lengthBonusPercent}%</span>}{result.eventPointAward.campaign&&<span data-rhythm-result-beat-points-campaign className="mt-1 block text-[9px] font-black text-amber-200">ビートPアップキャンペーン いつもの{result.eventPointAward.boost}倍</span>}{result.eventPointAward.offEvent&&<span data-rhythm-result-beat-points-off-event className="mt-1 block text-[9px] font-black text-violet-200">イベント開催中はこの5倍もらえます</span>}</div>}{/* ライブログ(バンドリ！アワーノーツの演奏後の振り返り)。曲を8つの区間に分け、区間ごとに
    MARVELOUS・EXCELLENTの割合を棒の高さで、BAD・MISSの数を下の数字で出す。いちばん崩れた区間を一言で言う */}
{(()=>{const sections=Array.isArray(result.liveLog)?result.liveLog:[];if(!sections.some(section=>section.total>0))return null;/* 1番崩れた区間は rhythmLiveLogPick(回数で選ぶ・DOWNしたまま終えた回はDOWNまでだけ)。pick が無い結果は、棒の数から回数で選ぶ */const pick=result.liveLogPick&&typeof result.liveLogPick==='object'?result.liveLogPick:{downMs:null,early:false,worst:sections.reduce((best,section,index)=>{const n=section.bad+section.miss;return n>0&&(!best||n>best.count)?{index,fromMs:section.fromMs,toMs:section.toMs,count:n}:best;},null)};const downMs=Number.isFinite(pick.downMs)?pick.downMs:null;const endMs=Math.max(1,Number(result.liveLogEndMs)||0);const worstPick=pick.worst&&Number.isInteger(pick.worst.index)?pick.worst:null;const worst=worstPick?sections[worstPick.index]:null;const afterDown=section=>downMs!=null&&section.fromMs>downMs;const downLabel=downMs!=null?rhythmClockLabel(downMs):'';const message=downMs==null?(worstPick?`1番崩れたのは ${rhythmClockLabel(worstPick.fromMs)}〜${rhythmClockLabel(worstPick.toMs)} の区間でした（BAD・MISS ${worstPick.count}回）。`:'どの区間も BAD・MISS なしで通せました。'):!worstPick?`${downLabel} でDOWN。`:pick.early?`${downLabel} でDOWN。曲の始め（0:00〜${downLabel}）で崩れました（DOWNまでの BAD・MISS ${worstPick.count}回）。まずはここを通せるように練習してみましょう。`:`${downLabel} でDOWN。DOWNまでで1番崩れたのは ${rhythmClockLabel(worstPick.fromMs)}〜${rhythmClockLabel(worstPick.toMs)} の区間でした（DOWNまでの BAD・MISS ${worstPick.count}回）。`;return <div data-rhythm-live-log className="mb-2 rounded-2xl border border-white/10 bg-slate-900/70 px-3 py-2">
  <div className="flex items-baseline justify-between gap-2"><b className="shrink-0 whitespace-nowrap text-[11px] font-black tracking-wider text-cyan-200">ライブログ</b><small className="min-w-0 break-keep text-right text-[9px] font-bold text-slate-400">{/* 2つの言い分けは、それぞれ折らないかたまりにする(字の幅の広い端末の幅320で「EXCELLEN／T」「数／字」と折れていた・2026-12-09) */}<span className="inline-block whitespace-nowrap">棒＝MARVELOUS・EXCELLENTの割合</span> <span className="inline-block whitespace-nowrap">/ 数字＝BAD・MISS</span></small></div>
  <div className="relative mt-2"><div className="grid grid-cols-8 items-end gap-1" style={{height:'44px'}}>{sections.map((section,i)=>{const rate=section.rate==null?0:section.rate;const color=section.total===0?'#334155':rate>=.9?'#fbbf24':rate>=.7?'#e879f9':rate>=.5?'#f87171':'#60a5fa';return <i key={i} data-rhythm-live-log-bar={String(i)} data-after-down={afterDown(section)?'1':undefined} className="block rounded-t" style={{height:`${Math.max(6,Math.round(rate*100))}%`,background:color,opacity:section.total===0?.4:afterDown(section)?.28:(section===worst?1:.85),outline:section===worst?'2px solid rgba(251,113,133,.9)':'none'}}/>;})}</div>
    {/* DOWNしたまま終えた回は、DOWNした時刻に赤い線を引く。線より右(薄い棒)は練習のヒントに入れていない(2026-12-10 社長) */}{downMs!=null&&<i data-rhythm-live-log-down aria-hidden="true" className="pointer-events-none absolute -top-1 bottom-0 w-0.5 rounded bg-rose-400" style={{left:`${Math.min(100,Math.max(0,downMs/endMs*100))}%`}}/>}</div>
  <div className="mt-1 grid grid-cols-8 gap-1 text-center text-[9px] font-black tabular-nums">{sections.map((section,i)=><span key={i} className={afterDown(section)?'text-slate-600':section.bad+section.miss>0?'text-rose-300':'text-slate-500'}>{section.total===0?'−':section.bad+section.miss}</span>)}</div>
  <div className="mt-0.5 flex justify-between text-[8px] font-bold tabular-nums text-slate-500"><span>0:00</span><span>{rhythmClockLabel(result.liveLogEndMs)}</span></div>
  <p data-rhythm-live-log-worst className="mt-1 text-[10px] font-bold leading-relaxed text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(message)}</p>
</div>;})()}
{/* 押したのに反応しないことがあった(2026-10-01・ユーザー指示)。押すと、この曲の指の記録に印を付けて送る。
    印の付いた曲と付いていない曲の数字を比べて、指がどこで消えているかを絞る(docs/spec/RHYTHM_TOUCH_DIAG.md)。
    タッチで遊ぶ端末(iPhone・Android)の公開プレイだけ。練習・タイミング合わせ・デバッグには出さない */}
{result.touchReport&&<div data-rhythm-touch-report className="mb-2 text-center">{touchReportSent===result.touchReport.playId
  ?<p data-rhythm-touch-report-done className="text-[11px] font-bold leading-relaxed text-emerald-200">送りました。ありがとうございます！反応しなかった原因を調べるのに使います</p>
  :<><button data-rhythm-touch-report-button className="min-h-[44px] rounded-xl border border-white/20 bg-slate-800/80 px-4 text-[12px] font-black text-slate-100" onClick={()=>{const report=result.touchReport;setTouchReportSent(report.playId);void rhythmTouchDiagReport(report);}}>👆 押したのに反応しないことがあった</button>
  <small className="mt-1 block text-[9px] font-bold text-slate-500">押すと、この曲の指の記録に印を付けて送ります（名前は送りません）</small></>}</div>}
{/* 譜面メモ(DEBUG ONLY)。デバッグ画面から始めた演奏にだけ出す */}
{debugPlay&&!tutorial&&!calibrating&&<RhythmChartNotePanel song={song} difficulty={difficulty} chart={chart}/>}
</div>
<div data-rhythm-result-actions className="relative shrink-0 border-t border-white/10 bg-slate-950/90 px-4 pt-2" style={{paddingBottom:'calc(.5rem + var(--mh-sa-bottom))'}}><RhythmResultMoreHint label={[result.eventPointAward&&result.eventPointAward.amount>0?'ビートP':null,Array.isArray(result.liveLog)&&result.liveLog.some(section=>section.total>0)?'ライブログ':null].filter(Boolean).join('・')||'続き'}/>{/* マルチだけ、縦⇄横の切り替えを左に置く(部屋の見出しと同じ部品。2026-10-10・社長「マルチの演奏後の結果画面でも縦横切り替えボタンほしい」)。
  ダンジョン・無限回廊の階のあとの結果にも置く(社長 12/17「演奏の前後にも」)。ソロ・レイドの結果は今のまま。上は曲の札とランクの丸で埋まっているので、指の届く下の列へ置く */}<div className="flex items-center gap-2">{(multi||(dungeon&&!dungeon.quest))&&<div data-rhythm-result-orientation className="shrink-0"><RhythmOrientationButton/></div>}<RhythmResultMoreHint inline label={[result.eventPointAward&&result.eventPointAward.amount>0?'ビートP':null,Array.isArray(result.liveLog)&&result.liveLog.some(section=>section.total>0)?'ライブログ':null].filter(Boolean).join('・')||'続き'}/><div className={multi?"grid min-w-0 flex-1 grid-cols-1 gap-2":(raidPlay||(dungeon&&!dungeon.quest)?"grid min-w-0 flex-1 grid-cols-1 gap-2":"grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2")}>{!multi&&!raidPlay&&!(dungeon&&!dungeon.quest)&&<button data-rhythm-result-retry className="mhg-plate thin" style={{minHeight:48,padding:'0 4px'}} disabled={startLockRef.current} onClick={()=>beginRun(mergeRhythmBestRecord(runRef.current?.startBest,result))}><span>もう1度プレイ</span></button>}<button data-rhythm-multi-result-back={multi?"":undefined} data-rhythm-raid-result-back={raidPlay?"":undefined} className="mhg-plate" style={{minHeight:48,padding:'0 8px'}} onClick={abort}><span>{multi&&'みんなの結果を見る'}{!multi&&raidPlay&&'レイドの結果を見る'}{!multi&&!raidPlay&&<>{dungeon&&!dungeon.quest?(dungeon.endless?'無限回廊へ戻る':'ダンジョンへ戻る'):<>{debugPlay?'音ゲーデバッグへ戻る':'曲選びへ戻る'}</>}</>}</span></button></div></div></div></div></div></main>}
  /* ★演奏画面そのものを器(container-type:inline-size)にして、HUDの幅や字の大きさは vw ではなく cqw で決める
     (2026-09-26・ユーザー報告「演奏中の曲名が切れてる / 時間バーが難易度に被ってる」)。
     「🔄 横」で絵を回したとき、vw は端末の縦の幅(390px)のままなので、左上の欄が109pxまで縮んで曲名が「SIX…」になり、
     はみ出した難易度の札へ時間の表示が重なっていた。cqw はこの器の幅なので、回しても横画面の幅になる。
     器が無いところ(HUDだけを写す検査)では cqw は画面幅と同じに振る舞うので、ふだんの見た目は変わらない */
  /* ★ここへ属性を足すときは className の「後ろ」へ置く。
     rhythm-screen-layout-check.js が <main data-rhythm-tap-test className="…overflow-hidden という
     文字列の並びをそのまま見ているので、あいだに挟むと「1画面になっていない」と落ちる。 */
  return <main data-rhythm-tap-test className="relative flex flex-1 min-h-0 flex-col overflow-hidden bg-slate-950 text-white landscape:pl-[var(--mh-sa-left)] landscape:pr-[var(--mh-sa-right)] [container-type:inline-size]" data-rhythm-view-wild={/* 道が大きく動く視点。「刃」の表示が、ジャケットとマスモンを道の奥へ置く(30-rhythm-hud-look.jsx が読む) */singularCam?'1':undefined} data-rhythm-hud-look={hudLook?hudLook.id:undefined} data-hl-multi={hudLook&&multi?'1':undefined} data-hl-tag-off={hudLook&&settings.monsterCutIn===false?'1':undefined} data-hl-mons={hudLook&&sideMonsterElements?'1':undefined} data-hl-hang={hudLook&&comboPosition==='LEFT'?'right':undefined} data-hl-marks={hudLook&&(assistOn||mirrorOn)?'1':undefined} data-hl-wide={hudLook&&isLandscape?'1':undefined} data-hl-status={hudLook?(resumeCountdown?'count':questTurnRef.current&&view.status==='celebrate'?'questdone':view.status):undefined} data-hl-step={hudLook&&settings.monsterCutIn!==false?'big':undefined} data-rhythm-solo-play={regularSolo?'1':undefined} data-rhythm-lightweight={settings.lightweightMode?'true':'false'} data-rhythm-counting={countdownStep!==null?'1':undefined} data-rhythm-effect={settings.effectAmount} {...rhythmFxAttrs(settings)} data-rhythm-listen-mv-on={listenMv?'1':undefined} data-rhythm-quest-back={questBack?'1':undefined} style={listenMv||questBack?{touchAction:'none',isolation:'isolate'}:{touchAction:'none'}}>{/* MV鑑賞の背景(r1126-106 追記4)。いちばん奥(isolation の中の z-index:-1) */}{listenMv&&<RhythmListenMvBack runRef={runRef} mv={listenMv} bright={rhythmFxPick(settings,'stageBright')}/>}{/* ビートクエストのターン制(r1213-001 追記8): 演奏の画面へ移らず、戦いの画面を薄くした上にノーツを流す。いちばん奥に戦いの画面を敷く */}{questBack&&(dungeon.quest.rush?<BeatQuestRushBack quest={dungeon.quest}/>:<BeatQuestPlayBack quest={dungeon.quest}/>)}{view.status==='error'&&dungeon?.quest?.turn&&<div data-bq-audio-error role="alert" className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-5 text-center">
  <style>{'main[data-rhythm-tap-test]:has(> [data-bq-audio-error]) [data-rhythm-judgment-display] > [data-rhythm-judgment-text]{visibility:hidden}'}</style>
  <p className="font-black">曲を再生できませんでした</p>
  <p className="text-[13px] font-bold leading-[1.5] text-slate-300" style={JA_LABEL_STYLE}>{jaWrap('電波のよい所で、もう一度試してください。')}</p>
  {/* つながらないままでも出られるように、一時停止の「中断してクエストへ戻る」と同じ所へ戻す(番も記録もそのまま・2026-12-27) */}
  <div className="flex w-full max-w-sm flex-col gap-3">
    <PlateButton data-bq-audio-retry onClick={()=>beginRun(bestRecord)}>この番をやり直す</PlateButton>
    <PlateButton thin data-bq-audio-exit onClick={abort}>クエストへ戻る</PlateButton>
  </div>
</div>}{/* 音が読めない・届くのが遅いとき(ターン制で読めない時は上の窓。届くのが遅い時は、ターン制もこの窓)。幕(z-45)より上に出す。マルチは途中から始めると皆とずれるので、戻るだけ */}{(view.status==='error'?!dungeon?.quest?.turn:audioWait)&&<div data-rhythm-audio-wait={view.status==='error'?'error':'slow'} role="alert" className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950 px-4 text-center" style={{zIndex:60,touchAction:'auto'}}>
  <style>{'main[data-rhythm-tap-test]:has(> [data-rhythm-audio-wait]) [data-rhythm-judgment-display] > [data-rhythm-judgment-text]{visibility:hidden}'}</style>
  <p className="text-[16px] font-black leading-[1.3]" style={JA_LABEL_STYLE}>{jaWrap(view.status!=='error'?'曲を読み込んでいます':view.errorWhy==='sound'?'音の準備ができませんでした':'曲を読み込めませんでした')}</p>
  <p className="mt-2 text-[13px] font-bold leading-[1.5] text-slate-300" style={JA_LABEL_STYLE}>{jaWrap(view.status!=='error'?'届いたら、このまま始まります。':view.errorWhy==='sound'?'もう一度試してください。':'電波のよい所で、もう一度試してください。')}</p>
  {view.status!=='error'&&<RhythmSongLoadBar src={(typeof BGM_TRACK_BY_ID!=='undefined'&&BGM_TRACK_BY_ID[song.bgmTrackId]?.src)||null}/>}
  <div className="mt-4 flex w-full max-w-sm flex-col gap-3">
    {!multi&&<PlateButton data-rhythm-audio-retry onClick={retryAudio}>もう一度</PlateButton>}
    <PlateButton thin data-rhythm-audio-exit onClick={abortNoSong}>{multi?'ルームへ戻る':calibrating?'オプションへ戻る':debugPlay?'音ゲーデバッグへ戻る':dungeon&&dungeon.quest?'クエストへ戻る':dungeon?'ダンジョンへ戻る':rankTrial?'譜面の比較に戻る':'曲選びへ戻る'}</PlateButton>
  </div>
</div>}{/* ===== 曲が始まる前の幕(2026-10-10・社長の依頼。2026-10-11 並びと長さを見直し) =====
    ジャケット・曲名・作曲者(または紹介文)・難易度とレベル。HUDもレーンも覆う(z-45)。
    2026-10-11 社長「ジャケット自体をもう少し上にして、その下に曲名のほうが見栄えがいい」。縦持ちも横持ちも、上にジャケット・下に文字を積む。
    ジャケットの大きさは画面の高さから決める(横持ち・360×640 でも文字まで収まる)。
    動きは index.html の [data-rhythm-song-intro] が持つ。出る動きは長さによらず同じで、閉じるときだけ data-intro-closing で消す
    (準備を待って延びても、途中で消えかけない)。タップで飛ばせる(マルチは飛ばせない) */}
{songIntro&&(()=>{const introTitle=rhythmSongFullName(song),
  introTitleFit=rhythmIntroTitleFit(introTitle,isLandscape,introRing),
  introLook=hudLook&&!introRing,introHint=songIntro.skipped?'まもなく はじまります':songIntro.skippable&&!songIntro.short?'タップでとばす':'',introCredit=rhythmSongIntroCredit(song),introLevel=Number(chart?.level),introColor=RHYTHM_SONG_INTRO_DIFFICULTY_COLORS[difficulty.id]||'#64748b';if(introLook)return <RhythmHudLookIntro key={songIntro.key} intro={songIntro} song={song} difficulty={difficulty} level={introLevel} art={hudArtSrc} color={RHYTHM_HUD_LOOK_DIFF_HEX[difficulty.id]||introColor} credit={introCredit} isLandscape={isLandscape} onSkip={skipSongIntro} closeMs={RHYTHM_SONG_INTRO_CLOSE_MS}/>;const introInner=<>
  {/* ジャケットの大きさ(2026-10-11 社長「ジャケット画像が小さかった」)。縦持ちは画面の幅の68%、横持ちは高さの54%を目安に、上限320px。
      ★高さで決めて幅は aspect-ratio で合わせ、縮んでよい(flexShrink:1)ことにする。曲名が長い・紹介文があるなどで下の文字が増えて
        画面に入りきらないときは、文字ではなくジャケットのほうが縮む(下限96px)。
      ★元の絵は512px。3倍の画面(iPhone)では約170pxを超えると引き伸ばしになるが、上限320px(約1.9倍)までなら輪郭はくずれない */}
  {/* ★2026-10-11 社長「曲によってジャケットサイズ違う」: 文字が多い曲(紹介文がある・曲名が長い)でジャケットのほうが縮み、
        Safari のバーで高さが低い横持ち(667×320 など)では曲ごとに大きさが変わっていた。ジャケットは縮めず(flex 0 0)全曲同じ大きさにし、
        収まらない分は文字の側で吸収する(曲名は2行まで・紹介文は1行で省略・横持ちは「タップでとばす」を難易度と同じ行へ)。
        横持ちは高さの54%(2026-10-11 社長が「前の大きさに戻して文字を詰める」を選んだ)。横持ちの曲名は1行で、長い曲名は字を小さくして収める
        (rhythmIntroTitleFit。省略の「…」は最後の手段)。全40曲を 844×390・390×844・640×360・932×430・844×330・667×320 で測り、全曲同じ大きさ・はみ出し0を確かめた */}
  {hudArtSrc&&<div data-rhythm-song-intro-art style={{position:'relative',flex:'0 0 auto',height:isLandscape?'min(54vh,40vw,320px)':'min(68vw,42vh,320px)',aspectRatio:'1 / 1',borderRadius:'14px',overflow:'hidden'}}><img src={hudArtSrc} alt="" draggable={false} decoding="async" style={{display:'block',width:'100%',height:'100%',objectFit:'cover'}}/><i data-rhythm-song-intro-shine aria-hidden="true"/></div>}
  <div data-rhythm-song-intro-text data-intro-title-long={introTitleFit.em>21?'1':undefined} style={{flex:'0 0 auto',minWidth:0,maxWidth:isLandscape?'min(72vw,560px)':'88vw',textAlign:'center'}}>
    <small style={{display:'block',fontSize:'11px',fontWeight:900,letterSpacing:'.32em',color:'#a5f3fc',textShadow:'0 1px 6px rgba(2,6,23,.95)'}}>♪ LIVE START</small>
    {/* 曲名は2行まで。切り詰める箱の内側に余白を取り、文字の影が四角く切れないようにする */}
    <b data-rhythm-song-intro-title style={{...(introTitleFit.lines===1?{display:'block',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}:{display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',overflowWrap:'anywhere'}),fontSize:`${introTitleFit.size}px`,'--rl-em':introTitleFit.em.toFixed(1),padding:'0 8px 3px',margin:isLandscape?'1px -8px 0':'4px -8px 0',fontWeight:900,lineHeight:1.25,color:'#fff',textShadow:'0 0 8px rgba(103,232,249,.5),0 2px 4px rgba(2,6,23,.95)'}}><RhythmSongName song={song}/></b>
    {introCredit&&<p data-rhythm-song-intro-credit style={{display:'-webkit-box',WebkitLineClamp:isLandscape?1:2,WebkitBoxOrient:'vertical',overflow:'hidden',margin:isLandscape?'1px 0 0':'3px 0 0',fontSize:'12px',fontWeight:700,lineHeight:1.4,color:'#cbd5e1'}}>{introCredit}</p>}
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',gap:'8px',marginTop:isLandscape?'5px':'10px'}}><span data-rhythm-song-intro-difficulty style={{borderRadius:'999px',padding:'3px 12px',fontSize:'13px',fontWeight:900,letterSpacing:'.08em',color:'#fff',background:introColor,boxShadow:`0 0 12px ${introColor}`}}>{difficulty.id}</span>{Number.isFinite(introLevel)&&introLevel>0&&<b data-rhythm-song-intro-level style={{fontSize:'16px',fontWeight:900,color:'#fff',fontVariantNumeric:'tabular-nums'}}>Lv.{introLevel}</b>}
      {/* 横持ちは縦の場所が少ないので、案内を難易度と同じ行へ置く */}
      {isLandscape&&introHint&&<small data-rhythm-song-intro-wait={songIntro.skipped?'':undefined} style={{marginLeft:'6px',fontSize:'10px',fontWeight:700,color:songIntro.skipped?'#a5f3fc':'#94a3b8'}}>{introHint}</small>}</div>
    {/* 飛ばしたあと準備がまだのときは、そのまま待っていることを伝える */}
    {!isLandscape&&introHint&&<small data-rhythm-song-intro-wait={songIntro.skipped?'':undefined} style={{display:'block',marginTop:'10px',fontSize:'10px',fontWeight:700,color:songIntro.skipped?'#a5f3fc':'#94a3b8'}}>{introHint}</small>}
  </div>
</>;
  // 新しいホームの印が入の時は、同じジャケットと文字を円盤石の輪(21-ring-load.jsx)の中に出す。長さ・とばし方は同じで、進み具合は「幕の最短の時間」と「演奏前の準備」
  const introProgress=()=>{const intro=songIntroRef.current;if(!intro&&songIntro.key===0)return 0;if(!intro||intro.closingAt!=null)return 1;const span=Math.max(1,intro.minMs),passed=(rhythmSongIntroNow()-(intro.minEnd-span))/span;return Math.min(rhythmSongIntroHoldsDone(intro.holds)?1:.9,intro.skipped?.9:passed);};
  return <div key={introRing?'ring':songIntro.key} data-rhythm-song-intro data-intro-ring={introRing?'1':undefined} data-intro-short={songIntro.short?'1':undefined} data-intro-closing={songIntro.closing?'1':undefined} data-intro-layout={isLandscape?'landscape':'portrait'} role="status" aria-live="polite" onPointerDown={songIntro.skippable?event=>{event.stopPropagation();skipSongIntro();}:undefined} style={{position:'absolute',inset:0,zIndex:45,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:isLandscape?'10px':'16px',padding:'12px calc(16px + var(--mh-sa-right,0px)) 12px calc(16px + var(--mh-sa-left,0px))',pointerEvents:'auto','--intro-close-ms':`${RHYTHM_SONG_INTRO_CLOSE_MS}ms`}}>{introRing?<RingLoad place="beat" layout={isLandscape?'landscape':'portrait'} progress={introProgress}>{introInner}</RingLoad>:introInner}
</div>;})()}{/* 上の帯は切り欠き(ノッチ・ダイナミックアイランド)の余白の内側へ置く(2026-11-29 API総点検 AT-2611E-006: 曲えらびは下げているのに、
    演奏中の G・スコア・ライフ・一時停止は縦 y=10・横 x=12 のままで切り欠きに隠れていた)。absolute は親の padding を無視するので、ここで足す。🔄横では --mh-sa-* が0 */}{hudLook&&<RhythmHudLook camera={singularCam?eclipseCam:null} song={song} chart={chart} endMs={Number.isFinite(Number(song.playDurationMs))?Number(song.playDurationMs):chart?.durationMs} art={hudArtSrc} isLandscape={isLandscape} intro={songIntro} milestone={comboMilestone} status={view.status} settings={settings}/>}<header data-rhythm-hud className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-3 pt-1.5" data-hl-diff={hudLook?difficulty.id:undefined} style={{paddingTop:'calc(0.375rem + var(--mh-sa-top, 0px))',paddingLeft:'calc(0.75rem + var(--mh-sa-left, 0px))',paddingRight:'calc(0.75rem + var(--mh-sa-right, 0px))'}} data-eclipse-hud={eclipse?'1':undefined}><div ref={hudLeftRef} data-rhythm-hud-left className="min-w-0 max-w-[44cqw] text-left landscape:max-w-[30cqw]" style={listenLook?(isLandscape?{maxWidth:'38cqw',width:'38cqw'}:{maxWidth:'calc(100cqw - 84px)',width:'calc(100cqw - 84px)'}):undefined}><div><RhythmHudScore hud={hudRef.current} maxScore={difficulty.maxScore} bestScore={bestRecord?.bestScore} compare={hudCompare} rankFx={!settings.lightweightMode&&settings.effectAmount!=='MINIMAL'} look={hudLook} totalNotes={chart.totalNotes}/>{/* 2段目: 難易度・Lv.・曲名(1行)。2026-12-06 案B(台帳 r1205-070 追記3)で、ジャケットと複数行の曲名をやめてここへまとめた(ジャケットは始まりの札で見せる)。
    字は11px(見た目の決まりの下限10px より上)。曲名は1行で、入らない分は「…」。幅の上限 37cqw は、この高さの道の台形にかからない幅(rhythm-hud-wedge-check が測る)。横持ちも点数の下の段に置き、左上の幅いっぱい(30cqw)を曲名に使う(点数の横に並べると曲名が2文字まで縮んでいた・ミハリの指摘 2026-12-06)。設定「演奏中は曲名を薄くする」は曲名だけを薄くする。タイミング合わせ(決まった練習の曲)では曲名を出さない(横向きで案内の札に重なるため) */}{!listenLook&&<div data-rhythm-hud-row2 className="mt-1.5 flex min-w-0 max-w-[37cqw] flex-nowrap items-center gap-1 landscape:mt-1 landscape:max-w-none"><span className={`shrink-0 rounded ${rhythmDifficultyChip(difficulty.id)} px-1.5 py-0.5 text-[10px] font-black leading-none`}>{difficulty.id}</span><small data-rhythm-mode-label className={`shrink-0 text-[11px] font-black leading-none tracking-[0.04em] text-cyan-200 ${calibrating?'landscape:hidden':''}`} style={{textShadow:'0 1px 0 rgba(2,6,23,.95)'}}>{calibrating?'タイミング合わせ':tutorial?'れんしゅう':debugPlay?debugChartLabel:`Lv.${chart.level}`}</small>{!calibrating&&<span data-rhythm-hud-songline data-rhythm-hud-song data-hud-song-dim={hudSongDim?'1':undefined} className="min-w-0 truncate text-[11px] font-black leading-none text-slate-100" style={{textShadow:'0 1px 0 rgba(2,6,23,.95)'}}>{hudLook?<b data-hl-song>{rhythmHudLookWords(rhythmSongFullName(song))}</b>:rhythmSongFullName(song)}</span>}</div>}</div>{/* 聞くだけの画面は、曲名のとなりに大きくジャケットを出す(2026-09-26・ユーザー指示「ジャケットは置くにもレーン外の曲名のあたりがいい」)。演奏中の左上からはジャケットを外した(2026-12-06 案B) */}
{listenLook&&<div data-rhythm-hud-songline data-hud-song-dim={hudSongDim?'1':undefined} className="mt-1 flex items-center gap-1.5 landscape:mt-0.5 landscape:min-w-0">{hudArtSrc&&<img data-rhythm-hud-art src={hudArtSrc} alt="" aria-hidden="true" decoding="async" draggable={false} className="h-16 w-16 shrink-0 rounded-lg border border-white/30 object-cover landscape:h-14 landscape:w-14" style={{boxShadow:'0 1px 6px rgba(2,6,23,.8)'}}/>}<RhythmListenSongTitle song={song} difficulty={difficulty} isLandscape={isLandscape} mv={listenMv}/></div>}</div><div data-rhythm-hud-right className="flex w-[33cqw] max-w-[33cqw] flex-col items-end gap-1.5">{/* ★縦持ちでも中身を右へそろえる(flex-col items-end)。ブロックのままだとポーズがライフの行の**左端**に並び、
    ライフ表示を大きくして行が左へ伸びると、ポーズもいっしょにレーンの上へ出ていた(2026-09-24・ユーザーの実機の指摘) */}<div className="flex flex-col items-end landscape:flex-row landscape:items-center landscape:gap-2"><RhythmHudLife hud={hudRef.current} settings={settings} isLandscape={isLandscape} lifeBoxRef={lifeBoxRef} lifeDamageRef={lifeDamageRef} look={hudLook}/><button data-rhythm-pause aria-label="ポーズ" className="pointer-events-auto mt-1 flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border border-white/30 bg-slate-900/90 text-2xl font-black text-white shadow-[0_3px_0_rgba(2,6,23,0.95)] landscape:mt-0" onClick={pause}>Ⅱ</button></div><b ref={abilityBadgeRef} data-rhythm-ability-badge hidden className="mt-1 block text-right text-[9px] font-black leading-none tracking-[0.06em] text-amber-200 landscape:inline-block landscape:mt-0.5" style={{textShadow:'0 1px 4px rgba(2,6,23,.92)'}}/></div></header>{listenMode&&settings&&settings.viewSongTitle===false&&<style>{'[data-rhythm-hud-songline]{visibility:hidden!important}'}</style>}{settings&&settings.lyricsDisplay===true&&lyricLines&&<RhythmLyrics runRef={runRef} lines={lyricLines} isLandscape={isLandscape}/>}{listenMode?(listenBarHidden?<RhythmListenReveal onShow={()=>setListenBarHidden(false)} paused={view.status==='paused'}/>:<RhythmListenBar runRef={runRef} song={song} difficulty={difficulty} mv={listenMv} onSeek={listenSeek} onPause={pause} onClose={onExit} isLandscape={isLandscape} paused={view.status==='paused'} judgeOn={listenJudge} comboOn={listenCombo} onToggleJudge={toggleListenJudge} onToggleCombo={toggleListenCombo} lyricsOn={listenLyrics} onToggleLyrics={lyricLines&&listenView?toggleListenLyrics:null} onHide={()=>setListenBarHidden(true)} onOptions={openListenOptions}/>):lineAdjust&&<RhythmLineAdjustPanel adjust={lineAdjust} onBump={()=>setSkyLineTick(n=>n+1)} isLandscape={isLandscape}/>}{/* ===== 曲の進みぐあい・経過時間・自己ベスト比(2026-09-24) =====
    ★レーン(台形)の右のふちに寄せて置く。音ゲーは目線がレーンに集まるので、レーンから遠いほど読みにくい
      (ユーザー指摘「残り時間がちょっと目に入りづらい / レーンより遠くなればなるほど目線的にきつくなる」)。
      それまではHUDの右の列の右はしにあり、「🔄 横」で回した横画面では画面のいちばん端まで離れていた。
    ★横の位置は台形のふち(rhythmProjectionScale)から決める。この高さの帯(縦持ち上から82〜112px・横持ち46〜76px)では、
      ふちは画面幅の62〜64%あたりにあるので、64%(横持ち64.5%)+4pxから始めれば、どの画面の高さでもレーンにかからない。
      縦持ちはポーズの下(ポーズはライフ200%でも75pxまで)、横持ちはライフの下(39pxまで)に置き、重ならない。
      横持ちは枠を中身の幅(max-content)にする。右はしまで伸ばすと、枠だけがポーズに重なる。
      縦持ちは右の余白までに収め、狭い画面ではバーが縮む(shrink)。
    ★HUDの検査(rhythm-hud-wedge-check)が写すのは <header> の中だけなので、ここは外に置いて自分で位置を決める。
      中身(時間・自己ベスト比)は毎フレームの処理と判定の処理が ref から直接書く */}
<div data-rhythm-song-clock data-clock-wide={isLandscape?'1':''} data-clock-side={clockOnLeft?'left':'right'} aria-hidden="true" className="pointer-events-none absolute z-30 flex flex-col items-start gap-1" style={clockOnLeft?(clockPlace?{left:`${clockPlace.left}px`,top:`${clockPlace.top}px`,width:`${clockPlace.width}px`}:{left:'12px',top:'110px',width:'100px',visibility:'hidden'}):{left:'calc(64.5% + 4px)',top:'46px',width:'max-content'}}>
  <div className="flex w-full min-w-0 items-center gap-1.5"><div className="relative h-[5px] w-12 min-w-0 shrink overflow-hidden rounded-full border border-white/25 bg-slate-950/80"><i ref={songProgressRef} className="absolute inset-y-0 left-0 w-full rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{transform:'scaleX(0)',transformOrigin:'left center'}}/></div><b ref={songTimeRef} data-rhythm-song-time className="shrink-0 text-[13px] font-black leading-none tabular-nums text-white" style={{textShadow:'0 2px 0 rgba(2,6,23,.95)'}}>0:00</b></div>
  {/* アシストモード・ミラー譜面で遊んでいることを、演奏中もひと目で分かるようにする */}
  {(assistOn||mirrorOn)&&<span data-rhythm-play-mode className="flex gap-1 text-[9px] font-black leading-none">{assistOn&&<span className="rounded bg-emerald-600/80 px-1 py-0.5 text-white">ASSIST</span>}{mirrorOn&&<span className="rounded bg-sky-600/80 px-1 py-0.5 text-white">MIRROR</span>}</span>}
  {/* ラッキーゲージ。満タンで抽選(ラッキーラッシュ)。中身は判定のたびに applyJudgment が書く */}
  {luckOn&&<div data-rhythm-luck data-rush={luckyRush?'1':'0'} className="flex items-center gap-1"><span className="text-[10px] leading-none">🍀</span><div className="relative h-[4px] w-10 overflow-hidden rounded-full border border-white/20 bg-slate-950/80"><i ref={luckGaugeRef} data-rhythm-luck-gauge className="absolute inset-y-0 left-0 w-full rounded-full" style={{transform:'scaleX(0)',transformOrigin:'left center'}}/></div><b ref={luckPointsRef} data-rhythm-luck-points className="text-[11px] font-black leading-none tabular-nums text-lime-200" style={{textShadow:'0 1px 0 rgba(2,6,23,1)'}}>0pt</b></div>}
  {/* 自己ベスト比。中身と色は判定のたびに applyJudgment が書く(前の記録が無ければ出さない) */}
  <b ref={paceRef} data-rhythm-pace hidden className="max-w-full truncate text-[10px] font-black leading-none tabular-nums text-slate-200" style={{textShadow:'0 1px 3px rgba(2,6,23,1),0 0 6px rgba(2,6,23,.9)'}}/>
</div>{/* ===== ライフ0(DOWN)の強調(2026-09-12・ユーザー指示) ===== */}
{/* 倒れているあいだ、画面のふちをずっと赤く縁取る。HUDの小さなバーだけでは
    「いつの間にか0だった」に気づけないため。指の当たり判定には関わらない(pointer-events-none) */}

{/* 0になったその瞬間だけ、大きく1度だけ出す(1.4秒で消える) */}
{lifeDownSlam&&<div data-rhythm-life-down-slam aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[32%] z-40 text-center"><b className="block text-5xl font-black leading-none">LIFE 0</b><small className="mt-1 block text-xs font-black tracking-[0.34em]">DOWN</small></div>}
<div ref={playAreaRef} data-rhythm-play-area data-rhythm-eclipse={eclipse?'1':undefined} data-eclipse-move={eclipseMove&&eclipseCam?'1':undefined} data-eclipse-view={eclipseCam?.hasView?'1':undefined} data-eclipse-singular={singularCam?'1':undefined} data-rhythm-mon-layers={monLayersOn?'1':undefined} data-rhythm-mon-steady={monSteadyOn?'1':undefined} data-rhythm-judgment-snap={judgmentSnap?'1':undefined} data-rhythm-judgment-fx={settings.judgmentFx===true&&!settings.lightweightMode&&settings.effectAmount!=='MINIMAL'?'1':undefined} data-rhythm-counting={countdownStep!==null?'1':undefined} data-rhythm-celebrating={view.status==='celebrate'&&!questTurnRef.current?'1':undefined} data-rhythm-strip={RHYTHM_STRIP.value||undefined} data-rhythm-lightweight={settings.lightweightMode?'true':'false'} data-rhythm-effect={settings.effectAmount} data-rhythm-tap-light={rhythmTapLightOnly(settings)&&rhythmFxPick(settings,'burst')==='AUTO'?'1':undefined} {...rhythmFxAttrs(settings)} data-fx-lane-line={['DARK','LIGHT'].includes(rhythmFxPick(settings,'laneLine'))?rhythmFxPick(settings,'laneLine'):undefined} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd} onPointerCancel={pointerEnd} className="relative mx-2 mb-2 flex-1 min-h-0 overflow-hidden border-x border-cyan-400/50" style={{/* position と overflow はここにも直接書く。ノーツも判定ラインもこの箱を基準に
    置いているので、Tailwindの relative が効く前だと基準が別の要素へ移り、
    判定ラインが画面の変なところへ出る(2026-09-05)。中身の置き場所に関わるものは
    外部CSSに任せない */position:'relative',overflow:'hidden',touchAction:'none',WebkitTouchCallout:'none',WebkitUserSelect:'none',userSelect:'none','--rhythm-note-size-scale':settings.noteSize/100,
    /* 判定ラインの高さ(下から何%)。ライン本体・弾ける光・判定文字がこれを見る
       (2026-09-13・ユーザー依頼「下過ぎて使いづらいという声があり」)。
       ★ノーツが流れ着く先は measureTravel が**ラインを実測**して決めるので、
         ここを動かすだけで譜面も判定もそのままついてくる */
    '--mh-judgment-line-bottom':`${rhythmFiniteStep(settings.judgmentLineHeight,RHYTHM_JUDGMENT_LINE_HEIGHT_MIN,RHYTHM_JUDGMENT_LINE_HEIGHT_MAX,RHYTHM_JUDGMENT_LINE_HEIGHT_STEP,DEFAULT_RHYTHM_SETTINGS.judgmentLineHeight)}%`,filter:settings.effectAmount==='MINIMAL'?'saturate(.78)':settings.effectAmount==='LOW'?'saturate(.92)':'none'}}>{laneElements}{/* ライブ背景。いちばん奥(z-index:-1)。見た目は index.html の [data-rhythm-stage] が持つ */}
{/* 影・星と絵を分けておき、傾けるたびにグラデーションを描き直さない。 */}
{sceneLightOn&&<style>{RHYTHM_SCENE_LIGHT_CSS}</style>}{moonBackdrop&&<RhythmMoonBackdrop looks={singularCam?singularCam.looks:null}/>}
{stageLevel!=='SIMPLE'&&<div ref={stageHostRef} data-rhythm-stage={stageLevel} data-stage-tier={String(stageTierNow)} data-stage-gl={stageGl?'1':undefined} aria-hidden="true" style={rhythmFxStageStyle(settings)}>
  {/* WebGL 版は、ジャケット・暗幕・サーチライト・光の粒をこの canvas 1枚に描く(暗幕の ::after は CSS 側で消す)。
      描き込み先を作り直すときは canvas も作り直す(1度片付けた canvas からは描き込み先を取り出せない) */}
  {stageGl&&<canvas key={`stage-gl-${renderQualityStill}`} ref={stageGlRef} data-rhythm-stage-gl/>}
  {!stageGl&&stageArtSrc&&<canvas key={`stage-art-${stageArtSize}`} ref={stageArtRef} data-rhythm-stage-art width={stageArtSize} height={stageArtSize}/>}
  {/* サーチライトと光の粒は、1度だけ焼いた画像を CSS のアニメーション(合成だけで動く)で動かす(2026-09-26)。
      以前はサーチライトを clip-path で切り抜いた層、光の粒を画面の2倍の高さの CSS の模様で作っていた */}
  {!stageGl&&stageFxOn&&stageImages&&<>{stageBeamOn&&<><img data-rhythm-stage-beam="left" src={stageImages.beams[stageTierNow]||stageImages.beams[0]} alt="" draggable={false}/><img data-rhythm-stage-beam="right" src={stageImages.beams[stageTierNow]||stageImages.beams[0]} alt="" draggable={false}/></>}
    {stageSparks==='MANY'&&<img data-rhythm-stage-sparks="far" src={stageImages.sparks[0]} alt="" draggable={false}/>}{stageSparks!=='NONE'&&<img data-rhythm-stage-sparks="near" src={stageImages.sparks[1]} alt="" draggable={false}/>}</>}
</div>}{/* 本オープン記念ステージ(B5・2026-11-07)。いつもの背景のすぐ上に、金の光と紙吹雪を重ねる。判定・スコアには何も触れない。
    本オープンの印が立つまでは選んであっても出さない(rhythmStageThemeActive)。演出量「最小」と軽量モードでは紙吹雪を止める */}
{rhythmStageThemeActive(settings)&&<RhythmGrandStage settings={settings}/>}{/* ノーツのタイミングの光だけは、レーンの上(z-index:1)・判定の帯とノーツ(2〜6)の下へ置く。
    背景の側に置くとレーンの暗い面に隠れて、下のふちがうっすら光るだけになっていた */}
{roadFogOn&&<><i data-rhythm-road-haze aria-hidden="true"/><i ref={roadGlowRef} data-rhythm-road-glow aria-hidden="true"/></>}{specialFx&&<i data-rhythm-charge-fx aria-hidden="true"><b ref={chargeEdgeLRef} data-edge="l" style={chargeEdgeClip?{clipPath:chargeEdgeClip.l}:undefined}/><b ref={chargeEdgeRRef} data-edge="r" style={chargeEdgeClip?{clipPath:chargeEdgeClip.r}:undefined}/><em ref={chargeBlastRef}/></i>}{climaxFxOn&&<i ref={climaxRef} data-rhythm-climax data-on="0" style={{'--climax-cycle':`${climaxCycleMs}ms`}} aria-hidden="true"><b data-side="l"/><b data-side="r"/></i>}{stageLevel!=='SIMPLE'&&stageTimingOn&&<i ref={stagePulseRef} data-rhythm-stage-pulse data-stage-tier={String(Math.min(3,Math.floor(comboTier/2)))} aria-hidden="true"/>}{sideMonsterElements}{cutInElements}<div ref={screenFlashRef} data-rhythm-screen-flash aria-hidden="true"/>{/* ===== コンボ数(2026-09-12・ユーザー指示) =====
    「コンボももう少し目立つように段階的に / あと右より過ぎるから邪魔にならないように真ん中に寄せて」。
    右上のHUDから**プレイエリアの真ん中**へ移した。
    ★HUDの左右の列は、レーンの台形の外側の空きに置いてある。その空きは上へ行くほど広く、
      **画面のいちばん上の中央は台形の頂点(ノーツが湧く点・幅18%)**なので、
      HUDの中では「真ん中へ寄せる」余地がそもそも無かった(左列35vw / 台形41〜59% / 右列33vw)。
      プロセカ・チュウニズムと同じく、場に重ねて中央へ置くのが素直な答え。
    ★邪魔にならないよう **ノーツより後ろ(z-2。ノーツはz-5、判定ラインはz-6)** に描き、
      少し透かす。コンボが0のあいだは出さない。
    ★大きさの上限が無くなったので、段(comboTier)でしっかり大きくできる
      (HUDに居たころは台形にかかるので1.13倍までしか上げられなかった)。 */}
<RhythmHudCombo stageOk ink={!!hudLook} hud={hudRef.current} settings={settings} assistOn={assistOn} comboPosition={comboPosition} isLandscape={isLandscape} comboRef={comboRef} comboRingRef={comboRingRef}/>{/* 判定ラインはTailwindのクラスを使わず、位置・高さ・色をすべてここへ直接書く。
    Tailwindは外部CDNのJITが後からCSSを作るため、間に合わないあいだ
    bottom-[12%] も h-[3px] も bg-gradient-to-r も効かず、
    「高さ0・背景なし＝見えない線」になる。実機で「演奏を始めたときに
    下部の判定ラインがないときがある」と報告された(2026-09-05)。
    判定ラインは音ゲーでいちばん大事な目印なので、外部CSSに依存させない */}
{/* 判定ラインの「幅」。上下のふちがGOOD(前後0.17秒)の端、内側の明るいところがMARVELOUS(前後0.055秒)で、
    その真ん中に下の判定ラインがちょうど乗る。位置と高さはノーツ速度と画面の高さで変わるので、
    実測から updateJudgmentBand が書き込む。見た目だけの要素で、判定・スコアには関与しない。
    判定ラインと同じ理由でTailwindに頼らず直接書く(CDNのCSSが間に合わなくても必ず出す) */}
{inRig(0,<div ref={judgmentBandRef} data-rhythm-judgment-band aria-hidden="true" style={{position:'absolute',left:0,right:0,top:0,height:0,opacity:0,pointerEvents:'none',
  /* z-index を必ず持たせる(2026-09-06)。DOMの順番では判定ラインの直前に置いてあるのに、
     レーンのSVG([data-rhythm-lane-svg])が z-index:1 を持っているため、
     z-index:auto(=0)のままだと**レーンの下に隠れて色がまったく出なかった**。
     実測でも、帯をまっ赤に塗りつぶしても画面の色は rgb(14,20,36) のまま変わらなかった。
     レーン(1)より上、ノーツ(4)・判定ライン(6)より下に置く。 */
  zIndex:2,transition:settings.lightweightMode?'none':'opacity 220ms ease-out'}}>
  <i data-rhythm-judgment-core aria-hidden="true" style={{position:'absolute',left:0,right:0,top:0,height:0,background:'linear-gradient(180deg,rgba(250,232,255,0),rgba(250,232,255,.26),rgba(250,232,255,0))'}}/>
  <i data-rhythm-judgment-edge data-edge="top" aria-hidden="true" style={{position:'absolute',left:0,right:0,top:0,height:'1px',background:'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))'}}/>
  <i data-rhythm-judgment-edge data-edge="bottom" aria-hidden="true" style={{position:'absolute',left:0,right:0,bottom:0,height:'1px',background:'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))'}}/>
</div>)}
{inRig(1,<div ref={judgmentLineRef} data-rhythm-judgment-line style={{position:'absolute',left:0,right:0,bottom:'var(--mh-judgment-line-bottom,12%)',height:'3px',background:'linear-gradient(90deg,#f0abfc,#cffafe,#f0abfc)',boxShadow:settings.lightweightMode||settings.effectAmount==='MINIMAL'?'none':settings.effectAmount==='LOW'?'0 0 8px #67e8f9':'0 0 18px #67e8f9,0 0 30px #c084fc'}}/>)}{eclipse?inRig(0,eclipseSky):skyPlane&&<RhythmSkyStage plane={skyPlane} still={settings.lightweightMode===true||settings.effectAmount==='MINIMAL'}/>}{/* ライフ0(DOWN)の赤いふち。ノーツより奥・道の上に置く(2026-10-12 社長の決定「赤いふちをノーツより奥へ」)。
    前はノーツより手前(z-20)で、端のレーンの手前のノーツが赤に重なって縁が桃色がかって見えていた(docs/proto/hell-edge-notes/)。
    ノーツの絵(canvas)は z-index 5・予備のノーツ(DOM)は 2 なので、その1つ下。空中の道(2)・押した光(3)よりは上。
    ★演奏の場所(data-rhythm-play-area)は isolation:isolate で重なりを中だけで決める箱なので、赤いふちも中に置く(外に置くと演奏の場所まるごとの上に来る) */}{lifeState==='down'&&<img data-rhythm-down-vignette src={rhythmDownVignetteUrl()} alt="" aria-hidden="true" className="pointer-events-none absolute inset-0" style={{width:'100%',height:'100%',maxWidth:'none',zIndex:canvasNotes?4:1}}/>}{/* 案Z: SKY / GROUND の字は無し(線の位置と影で高さを見せる) */}{/* 演奏を始める前のカウントダウン。Tailwindに頼らず直接書くのは判定ラインと同じ理由で、
    CDNのCSSが間に合わなくても必ず読める大きさで出るようにするため */}
{/* 最後のノーツのあとの「FULL COMBO」の帯(はじめは隠しておき、取りきった瞬間に判定の処理が出す。描き直しを起こさない) */}<div ref={fullComboBandRef} data-rhythm-fullcombo-band hidden aria-hidden="true"><i data-rhythm-fullcombo-sweep/><b data-rhythm-fullcombo-title>FULL COMBO</b><span data-rhythm-fullcombo-confetti>{RHYTHM_FULLCOMBO_CONFETTI.map((p,k)=><i key={k} style={{left:`${p.x}%`,'--h':p.h,'--d':`${p.d}s`,'--s':p.s,'--r':p.r}}/>)}</span></div>
{view.status==='celebrate'&&<RhythmCelebrateFx tier={rhythmCelebrateTierOf(view.result)} finale={finaleTierOf(view.result)} maxCombo={view.maxCombo} off={questTurnRef.current} sparksOn={!['OFF','NONE'].includes(rhythmFxPick(settings,'sparks'))} onSkip={skipCelebrate}/>}{countdownStep!==null&&<div data-rhythm-countdown aria-live="assertive" style={{position:'absolute',inset:0,zIndex:20,...(prepareOn?{contain:'strict'}:{}),display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'8px',pointerEvents:'none',background:'rgba(2,6,23,.35)'}}>{hudLook&&<i key={`cut-${countdownStep}`} data-hl-count-cut aria-hidden="true"/>}<b key={hudLook?countdownStep:undefined} data-step={hudLook?countdownStep:undefined} data-rhythm-countdown-step style={{fontSize:countdownStep==='READY'?'44px':'88px',fontWeight:900,lineHeight:1,color:'#fff',letterSpacing:countdownStep==='READY'?'.12em':'0',textShadow:'0 0 18px rgba(103,232,249,.85),0 2px 10px rgba(2,6,23,.95)'}}>{countdownStep}</b><small style={{fontSize:'12px',fontWeight:900,color:'#a5f3fc',textShadow:'0 1px 6px rgba(2,6,23,.95)'}}>{resumeCountdown?'まもなく 再開します':'まもなく はじまります'}</small></div>}
{/* 判定の文字(地上)。空中のある譜面でも、ふつうの難易度と同じ位置・大きさ・濃さ。
    2026-10-11 社長「地上は今まで通り、空中は地上と同じ仕組みを空中版の位置にする」で、空中のある譜面だけ判定線の下へ小さく薄く出していた形(10-10・改善部 R3)をやめた。
    空中のノーツの判定は、下の data-rhythm-sky-judgment-display が空中の判定線の上に出す */}<div data-rhythm-judgment-display data-rhythm-judge-text-pos={!skyChart&&judgeTextPos!=='now'?judgeTextPos:undefined} className="pointer-events-none absolute z-10 text-center" style={{...rhythmJudgeScaleStyle(settings),bottom:!skyChart&&(judgeTextPos==='raise'||judgeTextPos==='both')?'calc(var(--mh-judgment-line-bottom,12%) + 26%)':!skyChart?'calc(var(--mh-judgment-line-bottom,12%) + 18%)':'calc(var(--mh-judgment-line-bottom,12%) + 38px)',...(!skyChart&&(judgeTextPos==='fade'||judgeTextPos==='both')?{opacity:.55}:null)}}>{/* 判定文字の見た目(色のグラデーション・光・大きさ)は index.html が data-judgment ごとに持つ。
      どれも文字を透かしてグラデーションを敷くので、色を1つだけ選ぶインラインstyleでは書けない。
      判定ラインで弾ける光の単色は data/rhythm-mode.js の RHYTHM_JUDGMENT_COLORS が正本で、
      文字のグラデーションにも必ずその色を含める(rhythm-hit-effect-check.js が突き合わせる)。
      ここが渡すのは「どの判定か」「ぴったりか」の2つだけ。
      text-[26px] と text-white は、判定がまだ無いとき(LOADING…など)の見た目 */}{settings.judgmentFx===true&&<i ref={judgmentBurstRef} data-rhythm-judgment-burst aria-hidden="true"/>}<RhythmHudJudgment stageOk ink={!!hudLook} hud={hudRef.current} settings={settings} status={view.status} haloKeys={haloKeys} timingDisplay={timingDisplay} judgmentTextRef={judgmentTextRef}/>{/* ずれメーター。判定文字のすぐ上へ置く(文字の位置は動かさない)。判定ラインのすぐ上は叩く指で隠れるため。
    帯の色は判定窓(MARVELOUS 金・EXCELLENT 紫・GREAT 赤・GOOD 緑・BAD 青)で、真ん中がぴったり */}
{timingDisplay==='METER'&&<div data-rhythm-timing-meter aria-hidden="true" className="absolute bottom-full left-1/2 mb-1.5 h-[10px] w-[160px] -translate-x-1/2" style={{'--meter-mar':`${(55/185*50).toFixed(2)}%`,'--meter-exc':`${(100/185*50).toFixed(2)}%`,'--meter-gre':`${(150/185*50).toFixed(2)}%`,'--meter-goo':`${(170/185*50).toFixed(2)}%`}}><i data-rhythm-timing-meter-band/><i data-rhythm-timing-meter-center/>{Array.from({length:12},(_,i)=><i key={i} ref={el=>{meterTicksRef.current[i]=el;}} data-rhythm-timing-meter-tick style={{opacity:0}}/>)}</div>}</div>{/* 判定の文字(空中)。空中のノーツの判定だけを、地上と同じ出し方で空中の判定線の38px上に出す(RHYTHM_HELL_SKY_TEXT が below(既定)のときは、空中の線のすぐ下・来るノーツに重ならない)(地上と同時に叩いたら、それぞれの位置に1つずつ)。
    空中の判定線は地上の判定線から、道の高さの RHYTHM_SKY_LIFT.ratio ぶん上(横 39%・縦は設定の 16/25/39%) */}{skyChart&&<div data-rhythm-sky-judgment-display className="pointer-events-none absolute z-10 text-center" style={{...rhythmJudgeScaleStyle(settings),bottom:`calc(var(--mh-judgment-line-bottom,12%) + ${(RHYTHM_SKY_LIFT.ratio*100).toFixed(2)}% ${RHYTHM_HELL_SKY_TEXT.id==='below'?'- 64px':'+ 38px'})`}}>{settings.judgmentFx===true&&<i ref={skyJudgmentBurstRef} data-rhythm-judgment-burst aria-hidden="true"/>}<RhythmHudJudgment sky stageOk ink={!!hudLook} hud={hudRef.current} settings={settings} status="sky" haloKeys={haloKeys} timingDisplay={timingDisplay} judgmentTextRef={skyJudgmentTextRef}/></div>}{/* 能力が出たら、どのマスモンの何が出たかを短時間だけ見せる(§3.5) */}
{/* ラッキーラッシュ中は、プレイエリアのふちが金色に光る(ノーツより後ろ・入力に触らない) */}
{luckyRush&&<div data-rhythm-lucky-rush aria-hidden="true"/>}
{/* 演出を自動で控えめにしたお知らせ(設定「重いときは演出を自動で控えめに」)。2.5秒だけ出す */}
{/* ★判定ラインより下の空いた帯へ出す。上から13%だと、縦では経過時間・ラッキーの表示に、横では道の奥(ノーツの出てくるところ)にかかっていた(2026-09-27) */}{/* ビートクエストの演奏中は出さない(社長 12/15「レーンの上に何も重ねない」。控えめにすること自体は今までどおり) */}{effectCapNotice>0&&!(dungeon&&dungeon.quest)&&<div key={effectCapNotice} data-rhythm-effect-cap-notice role="status" className="pointer-events-none absolute left-1/2 bottom-[2.5%] z-30 -translate-x-1/2 whitespace-nowrap rounded-full border border-cyan-300/40 bg-slate-950/85 px-3 py-1 text-[11px] font-black text-cyan-100"><span data-rhythm-effect-cap-why>重いので</span>演出を控えめにしました</div>}
{/* 抽選の結果。当たりは大きく「LUCKY RUSH!!」、はずれは小さく「+2pt」 */}
{luckOn&&monSteadyOn&&<div ref={luckBannerElRef} data-rhythm-lucky-banner data-steady="1" data-on="0" aria-hidden="true"><b>{'\u00a0'}</b></div>}{luckyBanner&&<div key={luckyBanner.id} data-rhythm-lucky-banner data-kind={luckyBanner.kind} aria-hidden="true"><b>{luckyBanner.text}</b></div>}
{comboMilestone>0&&!(view.status==='celebrate'&&finaleReady())&&<div data-rhythm-combo-milestone data-milestone-stage={comboMilestoneStage} aria-hidden="true" className="pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 whitespace-nowrap text-center" style={{top:'var(--mh-milestone-top,38%)'}}><b className={`block font-black leading-none tabular-nums landscape:text-4xl ${comboMilestoneStage>=3?'text-6xl':'text-5xl'}`}>{comboMilestone}</b><small className="mt-1 block text-sm font-black tracking-[0.3em]">COMBO</small></div>}
                {/* 能力名の文字は、その大きさ・太さで初めて出る瞬間(最初のモンスターノーツ)に文字の形を用意するので、その1回だけ重かった(2026-10-13)。同じ書式で見えないまま置いておき、曲の前に用意を済ませる。見えない(visibility:hidden)ので、見た目・押せる所は変わらない */}{monsters.some(m=>m&&m.ability)&&<div data-rhythm-ability-warm aria-hidden="true" className="pointer-events-none absolute left-0 top-0 whitespace-nowrap rounded-full border-2 px-4 py-1.5 text-lg font-black" style={{visibility:'hidden'}}>{monsters.filter(m=>m&&m.ability).map(m=>m.ability.name).join('')}！</div>}{/* 能力名の札の高さ: 縦は判定の文字の下(下から12%+78px)。横は高さが足りず、同じ値だと判定の文字(MARVELOUS など)の真ん中に重なって判定が読めなかったので、判定ラインより下の空いた帯へ出す(2026-10-27) */}{/* 能力名の札は最初から置いておき、出すときは文字と印(data-on)だけを書き換える。出し入れや演奏画面全体の作り直しをすると、その瞬間だけ重かった(2026-10-15 計測・4回目のモンスターノーツ) */}{monsters.some(m=>m&&m.ability)&&<div ref={abilityFlashRef} data-rhythm-ability-flash data-on="0" className="pointer-events-none absolute bottom-[calc(12%+78px)] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-amber-200 bg-slate-950/90 px-4 py-1.5 text-lg font-black text-amber-100 landscape:bottom-[3%]" style={{...(monSteadyOn?{opacity:.001}:{visibility:'hidden'}),textShadow:settings.lightweightMode||settings.effectAmount==='MINIMAL'?'none':'0 0 10px rgba(251,191,36,.8)'}}>{'\u00a0'}</div>}{canvasNotes?inRig(1,<canvas key={webglNotes?'webgl':'2d'} ref={noteCanvasRef} data-rhythm-note-canvas aria-hidden="true"/>):noteElements}{/* レーンカバー(beatmania IIDX・SOUND VOLTEX の SUDDEN)。レーンの奥を幕で隠し、ノーツが見えはじめる位置を手前へ寄せる。
    隠すのはレーンの台形の中だけ(laneCoverStyle の clip-path)。左右の空きにあるコンボ数・マスモン・背景は隠さない。
    ノーツ(z-5)より前、判定ライン(z-6)より前(上端から伸びるので判定ラインとは重ならない)、HUD(z-30)より後ろ。
    ★隠すだけで、ノーツが流れる速さ・判定のタイミングは変わらない */}
{laneCoverStyle&&inRig(0,<div data-rhythm-lane-cover aria-hidden="true" style={laneCoverStyle}/>)}{dungeon&&((Array.isArray(dungeon.fx)&&dungeon.fx.length>0)||dungeonBuddyLane!==null)&&typeof RhythmDungeonPlayFx==='function'&&<RhythmDungeonPlayFx fx={Array.isArray(dungeon.fx)?dungeon.fx:[]} line={RHYTHM_JUDGMENT_LINE_Y.ratio} buddyLane={dungeonBuddyLane} buddyFace={dungeon.buddyFace||''}/>}{dungeon&&!dungeon.quest&&!tutorial&&!calibrating&&typeof RhythmDungeonLifePop==='function'&&<RhythmDungeonLifePop popRef={dungeonPopRef}/>}{dungeon&&dungeon.quest&&!tutorial&&!calibrating&&typeof BeatQuestPlayFx==='function'&&<BeatQuestPlayFx quest={dungeon.quest} getMs={questMsGetter} light={!!settings.lightweightMode}/>}{dungeon&&dungeon.quest&&dungeon.quest.turn&&typeof BeatQuestTurnFx==='function'&&<BeatQuestTurnFx quest={dungeon.quest} orb={settings.questOrb!==false}/>}{lineAdjust&&lineAdjust.phase==='set'&&<RhythmLineAdjustBands tick={skyLineTick}/>}{calibrating&&<div ref={calibrationBannerRef} data-rhythm-calibration-banner className="pointer-events-none absolute z-20 rounded-2xl border border-amber-300/60 bg-slate-950/92 text-center shadow-[0_0_18px_rgba(251,191,36,.18)]" style={isLandscape
      // 横持ち: HUDの左(スコア)と右(ライフ・ポーズ)にはさまれた上の空きへ。
      //   器を自前で回しているのでCSSの landscape: は効かない(@media が成立しない)。向きはJSで見る。
      //   ★真ん中に置かない。ライフ表示は設定で最大200%まで伸びて左へせり出すので、
      //     中央そろえだと大きくしたときにポーズボタンと重なる(2026-09-13に実測して分かった)。
      //     左のスコア(器の 12〜145px)と右のライフ(最大で 563px あたりまで)の**あいだ**へ置く。
      // ★2026-09-26: 横持ちで経過時間をスコアの右どなりへ移したので、上端を合わせると経過時間に、
      //   右端がライフの♥にかかるようになっていた。少し下げて、右端を内側へ寄せる
      ?{left:'19%',right:'39%',top:'calc(2% + 18px)',padding:'4px 10px'}
      // 縦持ち: 判定ラインの下の空き(bottom 12%より下)。上に置くとコンボ数と重なった
      //   (2026-09-13、実画面で確認)。ここなら目線も判定ラインの近くで済む
      :{left:'12px',right:'12px',bottom:'1.5%',padding:'8px 12px'}}><b data-rhythm-calibration-title className="block font-black text-amber-200" style={{fontSize:isLandscape?'12px':'14px',lineHeight:1.2}}>かまえて（初めの{RHYTHM_CALIBRATION_WARMUP_COUNT}回は数えません）</b><span data-rhythm-calibration-text className="mt-1 block font-bold text-slate-200" style={{fontSize:isLandscape?'9px':'11px',lineHeight:isLandscape?1.3:1.6}}>判定ラインにノーツが重なった瞬間に叩いてください。判定とFAST・SLOWはいつもどおり出ます</span></div>}{tutorialProp&&<div ref={tutorialBannerRef} data-rhythm-tutorial-banner className="pointer-events-none absolute inset-x-3 top-[14%] z-20 rounded-2xl border border-cyan-300/50 bg-slate-950/92 px-3 py-2.5 text-center shadow-[0_0_18px_rgba(34,211,238,.18)]"><b data-rhythm-tutorial-title className="block text-[14px] font-black text-cyan-100">{(song.tutorialSteps||RHYTHM_TUTORIAL_STEPS)[0].title}</b><span data-rhythm-tutorial-text className="mt-1 block text-[11px] font-bold leading-relaxed text-slate-200">{helpWrap((song.tutorialSteps||RHYTHM_TUTORIAL_STEPS)[0].text)}</span></div>}{view.status==='paused'&&!resumeCountdown&&<div data-rhythm-pause-menu data-pause-wide={isLandscape?'1':undefined} data-rhythm-debug-play={debugPlay?'1':undefined} className="absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 bg-slate-950/95 p-5 mhgx">{ensureGearPlateCss()}<style data-rhythm-pause-theme>{RHYTHM_PAUSE_CSS}</style><h3 className="text-2xl font-black">PAUSE</h3>{/* いま何を・どこまで遊んでいるか。止めた位置・スコア・コンボをここで見られる */}
{(()=>{const endMs=Number.isFinite(Number(song.playDurationMs))?Number(song.playDurationMs):chart.durationMs;const ratio=endMs>0?Math.max(0,Math.min(1,pausedSongMs/endMs)):0;return <div data-rhythm-pause-info className="w-full max-w-sm rounded-2xl border border-white/10 bg-slate-900/80 px-3 py-2.5">
  <div className="flex items-center gap-2"><b className="block min-w-0 flex-1 truncate text-[13px] font-black text-slate-100" style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>♪ {rhythmSongFullName(song)}{rhythmSongShortTag(song)}</b>{!listenMode&&!calibrating&&!tutorial&&<span data-rhythm-pause-life className="shrink-0 text-[11px] font-black tabular-nums text-rose-300">ライフ <b className="text-white">{hudRef.current.get().life}</b></span>}</div>
  <div className="mt-1 flex items-center gap-1.5 text-[10px] font-black"><span className={`shrink-0 rounded ${rhythmDifficultyChip(difficulty.id)} px-1.5 py-0.5 leading-none`}>{difficulty.id}</span>{!calibrating&&!tutorial&&<span className="text-cyan-300">Lv.{chart.level}</span>}{/* 曲鑑賞(r1119-112)はスコアを出さない決めごとなので、一時停止の窓にも SCORE・COMBO を出さない */}{!listenMode&&<><span className="ml-auto tabular-nums text-slate-300">SCORE <b className="text-white">{hudRef.current.get().score.toLocaleString()}</b></span><span className="tabular-nums text-slate-300">COMBO <b className="text-white">{hudRef.current.get().combo}</b></span></>}</div>
  <div className="mt-2 flex items-center gap-2"><div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10"><i className="absolute inset-y-0 left-0 block rounded-full bg-gradient-to-r from-cyan-300 to-fuchsia-400" style={{width:`${(ratio*100).toFixed(1)}%`}}/></div><small data-rhythm-pause-time className="shrink-0 text-[10px] font-black tabular-nums text-slate-300">{rhythmClockLabel(pausedSongMs)} / {rhythmClockLabel(endMs)}</small></div>
</div>;})()}
<p className="text-center text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('「再開」を押すと 3・2・1 と数えてから続きが始まります')}</p><div data-rhythm-pause-actions className="flex w-full max-w-sm flex-col gap-2.5"><button data-rhythm-pause-resume onClick={resume}>再開</button>{!multi&&!raidPlay&&!(dungeon&&dungeon.endless)/* 無限回廊は週間ランキングがあるので、同じ階のやり直しは出さない(2026-12-22 社長・総点検666番) */&&<button data-rhythm-pause-restart onClick={restart}>リスタート</button>}{/* SINGULARITY の動きがつらい時に、同じ譜面の HELL へ替えて頭から始める(2026-12-22) */singular&&!multi&&!raidPlay&&!listenMode&&typeof onPlayHell==='function'&&<button data-rhythm-pause-hell onClick={()=>onPlayHell()}>HELL に変えてやり直す</button>}<button data-rhythm-pause-exit onClick={dungeon&&!dungeon.quest&&!multi?()=>setDungeonExitAsk(true):abort}>{multi&&'中断してルームへ戻る'}{!multi&&rankTrial&&jaWrap('中断して譜面の比較に戻る')}{!multi&&!rankTrial&&<>{calibrating?'やめてオプションへ戻る':listenMode?'鑑賞をやめて曲選びへ戻る':tutorial?'練習をやめて曲選びへ戻る':debugPlay?'中断して音ゲーデバッグへ戻る':dungeon&&dungeon.quest?'中断してクエストへ戻る':dungeon?'やめて帰還する':'中断して曲選びへ戻る'}</>}</button></div>{dungeonExitAsk&&/* 演奏中の表示(時間・点)が窓の上に重ならないよう、画面のいちばん外へ出す */ReactDOM.createPortal(<div className="mhgx"><ConfirmSheet title="帰還しますか？" message={'この階は数えずに、潜りが終わります。\n今日の回数は戻りません。\nごほうびと拾った物は残ります。'} confirmLabel="帰還する" onConfirm={()=>{setDungeonExitAsk(false);abort();}} onCancel={()=>setDungeonExitAsk(false)}/></div>,rotationAwarePortalTarget()||document.body)}{/* ビートクエストの演奏中も向きを替えられる(社長 12/13「全画面に横向きボタン」・12/15 抜けていた)。替えてから「再開」で続きを遊ぶ */}{/* ダンジョン・無限回廊の演奏中も同じ(社長 12/17「全部の画面にいつでも」) */}{dungeon&&typeof RhythmOrientationButton==='function'&&<div data-rhythm-pause-orientation className="flex w-full items-center justify-center gap-2 text-[11px] font-bold text-slate-300"><span>画面の向き</span><RhythmOrientationButton/>{/* 敵へ飛ぶ光の玉を、演奏の途中でも切り替える(r1226-151)。ビートラッシュには玉が無いので出さない */dungeon.quest&&dungeon.quest.turn&&!dungeon.quest.rush&&typeof onQuestOrb==='function'&&<button type="button" data-rhythm-pause-orb role="switch" aria-checked={settings.questOrb!==false} aria-pressed={settings.questOrb!==false} onClick={()=>onQuestOrb(settings.questOrb===false)} className="mhg-tag lamp ml-2 shrink-0" style={{minHeight:44}}><span className="mhg-lamp-dot" aria-hidden="true"/><span className="mhg-tag-text"><b style={{whiteSpace:'nowrap'}}>ダメージの玉</b></span></button>}</div>}</div>}</div></main>;
};

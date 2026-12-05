// ===== 演奏中に動く物を、ノーツと同じ板(canvas)へまとめて描く試作(2026-12-05・社長「モンビーの重さやかくつきはずっとある課題」) =====
// 資料: docs/progress/beat-canvas-2026-12-05/README.md(今の作りとの対応表・移す順・戻し方・測った数字)。
//
// いまの演奏画面は、ノーツ・ロングノーツ・叩いた光・空中の押した光・道の拍の線は、もうノーツの板(WebGL)1枚に描いている。
// 画面の部品(DOM)として残っている「動く物」は、指が触れるたびに書き換わる物だけ(地上の押した光・判定の字・コンボ・HUD)。
// この試作は、そのうち数のいちばん多い「地上の押した光」(サブレーン12本の <i data-rhythm-sublane-feedback>)を、
// ノーツと同じ板へ、ノーツより先に描く。印が入のあいだ、12本の部品には1度も書かない(見た目の計算・層の作り直し・塗り直しが起きない)。
//
// ・公開の印: localStorage の mh_rhythm_stage_canvas_v1。既定(未設定)は入・全曲(2026-12-06 から)。デバッグ画面の
//   「動く物を1枚の板へ描く」で「切」を選ぶと 'off' が入り、前の描き方に戻る
// ・戻し方: 印を切にする(次の演奏から前の描き方)。板の用意に失敗したときも、その演奏は自動で前の描き方に戻る
// ・変えない物: 入力・判定・音・譜面・流れの速さ・保存・ランキング。光の形・色・濃さ・消え方は CSS の決まりを写した(下の表)
//
// 写した CSS(data/rhythm-mode.js の installRhythmGeometryStyles と 30-rhythm-play.jsx の laneElements):
//   形 … clip-path: rhythmSubLanePolygon(サブレーン)。道の左右の境目(rhythmProjectBoundary)を高さ 16 等分でつないだ台形
//   色 … background: RHYTHM_LANE_PRESS_GRADIENT(上から下への線形グラデーション。判定ラインの位置の変数を含むので、計算済みの値を部品から1回だけ読む)
//   光り始め … すぐ --mh-lane-glow の濃さ。animation: mhRhythmLaneTap 460ms ease-out forwards(0〜30% は濃さそのまま、100% で 3割)
//   光り終わり … すぐ 0(CSS には transition: opacity 320ms ease-out とあるが、光り始めの動きが付いていた部品では始まらない。下の FADE_MS の説明)
//   押せている帯の道(data-rhythm-trace-off) … opacity:0・animation:none(付いたらすぐ 0。外れたら光り始めからやり直し)
//   軽量モード … transition・animation なし(付いたら濃さそのまま・消えたらすぐ 0)
const RHYTHM_STAGE_CANVAS_KEY='mh_rhythm_stage_canvas_v1';
// 2026-12-06 社長「デバッグじゃなくて実装して みんなの声聞きたい」(台帳 r1205-070 追記2): 全員・全曲で既定を入にした。
// 保存値は '' (未設定=既定=入)/ 'on'(入)/ 'off'(切)。キーの名前と 'on' の意味は前と同じ。前の版の「既定(切)」はキーを消していたので、
// その人も未設定として入になる。'off' は今回足した値(デバッグ画面で「切」を選んだ人だけ)
const rhythmStageCanvasPreference=()=>{try{if(typeof localStorage==='undefined')return '';const v=localStorage.getItem(RHYTHM_STAGE_CANVAS_KEY);return v==='on'||v==='off'?v:'';}catch{return '';}};
const rhythmStageCanvasSetPreference=value=>{
  const next=value==='on'||value==='off'?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_STAGE_CANVAS_KEY,next);else localStorage.removeItem(RHYTHM_STAGE_CANVAS_KEY);}}catch{}
  return next;
};
// 試作のあいだは Sheriruth HELL だけに絞っていた。2026-12-06 に絞りを外し、全曲・全難易度で使う(切は 'off' のときだけ)
const rhythmStageCanvasWanted=()=>rhythmStageCanvasPreference()!=='off';
// CSS の ease-out(cubic-bezier(0,0,.58,1))は、30-rhythm-play.jsx の rhythmStageEaseOut(時間の割合 → 進み)を使う
// 光の色の定義(RHYTHM_LANE_PRESS_GRADIENT。上から下への linear-gradient)から、色と位置(0〜1)の並びを作る。
// 位置は「N%」か「calc(100% - var(--名前,既定) ± N%)」。変数の値は vars(名前 → 文字)から引く。読めない形が1つでもあれば null(→ 前の描き方に戻る)。
// ★計算済みの値(getComputedStyle の backgroundImage)は読まない。ブラウザごとに calc の書き出し方が違い、読み落とすと色がずれるため
const rhythmStageParseGradient=(text,vars={})=>{
  const m=/^linear-gradient\(\s*to bottom\s*,(.*)\)\s*$/.exec(String(text||''));if(!m)return null;
  const parts=[];let depth=0,cur='';
  for(const ch of m[1]){if(ch==='(')depth++;else if(ch===')')depth--;if(ch===','&&depth===0){parts.push(cur);cur='';}else cur+=ch;}
  parts.push(cur);
  const stops=[];
  for(const raw of parts){
    const c=/^\s*rgba\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)\s*(.+?)\s*$/.exec(raw);if(!c)return null;
    let pos=c[5].replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g,(_,name,fallback)=>{const v=String(vars[name]||'').trim();return v||String(fallback||'').trim();});
    const inner=/^calc\((.*)\)$/.exec(pos);if(inner)pos=inner[1];
    let sum=0,rest=pos.replace(/\s+/g,'');if(!/^[+-]?[\d.]+%([+-][\d.]+%)*$/.test(rest))return null;
    rest.replace(/([+-]?)([\d.]+)%/g,(_,sign,num)=>{sum+=(sign==='-'?-1:1)*Number(num);return '';});
    stops.push({t:sum/100,r:Number(c[1]),g:Number(c[2]),b:Number(c[3]),a:Number(c[4])});
  }
  if(stops.length<2||stops.some(s=>![s.t,s.r,s.g,s.b,s.a].every(Number.isFinite)))return null;
  for(let i=0;i<stops.length;i++)stops[i].t=Math.max(i?stops[i-1].t:0,Math.min(1,stops[i].t));   // CSS と同じく、前より手前の位置は前の位置に寄せる
  // 最初の色より上・最後の色より下は、その色のまま
  if(stops[0].t>0)stops.unshift({...stops[0],t:0});
  if(stops[stops.length-1].t<1)stops.push({...stops[stops.length-1],t:1});
  // CSS のグラデーションは「色に濃さを掛けた値」で混ぜる。板は掛ける前の色で混ぜるので、色と濃さの両方が変わる区間は真ん中がずれる
  // (判定ラインのすぐ下の白 → 水色で最大 30/255)。ずれの大きい区間にだけ、CSS と同じ混ぜ方で出した途中の色を足して合わせる
  const mixCss=(p,q,k)=>{const a=p.a+(q.a-p.a)*k,f=c=>a>0?(p[c]*p.a*(1-k)+q[c]*q.a*k)/a:p[c]+(q[c]-p[c])*k;return {t:p.t+(q.t-p.t)*k,r:f('r'),g:f('g'),b:f('b'),a};};
  const out=[stops[0]];
  for(let i=1;i<stops.length;i++){
    const p=stops[i-1],q=stops[i],mid=mixCss(p,q,.5);
    const err=Math.max(Math.abs(mid.r-(p.r+q.r)/2),Math.abs(mid.g-(p.g+q.g)/2),Math.abs(mid.b-(p.b+q.b)/2))*mid.a;
    const parts=q.t>p.t?Math.max(1,Math.min(4,Math.ceil(Math.sqrt(err/2)))):1;
    for(let k=1;k<parts;k++)out.push(mixCss(p,q,k/parts));
    out.push(q);
  }
  return out;
};
const RHYTHM_STAGE_CANVAS=(()=>{
  // FADE_MS・TRACE_MS … 光り終わり・押せている帯の印が付いたときに 0 へ消えるまでの長さ。**いまの画面は瞬時に消える**ので 0。
  //   CSS には transition: opacity 320ms ease-out(消え方)と 40ms linear(印)が書いてあるが、光り始めの動き(animation)が付いていた部品は、
  //   CSS の決まり(消え方の動きは「前の時点の animation を当てた値」どうしを比べて始める)で、動きが始まらずにそのまま 0 になる。
  //   Chrome の実画面で毎コマ濃さを読んで確かめた(docs/progress/beat-canvas-2026-12-05/data/curve-check.log)。
  //   「離すとふわっと消える」元の設計にしたいときは FADE_MS=320・TRACE_MS=40 にするだけ(見た目が変わるので社長に確かめてから)
  const TAP_MS=460,TAP_HOLD=.3,TAP_LOW=.3,FADE_MS=0,TRACE_MS=0,GL_STOPS=6;
  const nowMs=()=>typeof performance!=='undefined'&&performance.now?performance.now():0;
  let on=false,failed=false,subs=[],traceMask=0,light=false,stops=null,chunks=null,geoKey='',geo=null,idle=null,idleQueued=false,drawn=0,gradientText='';
  const blank=()=>({lit:false,off:false,litAt:0,fadeFrom:0,fadeAt:0,fadeMs:0,fadeLinear:false});
  const count=()=>typeof RHYTHM_SUB_LANE_COUNT==='number'?RHYTHM_SUB_LANE_COUNT:12;
  const reset=()=>{subs=Array.from({length:count()},blank);traceMask=0;stops=null;chunks=null;geoKey='';geo=null;idleQueued=false;drawn=0;failed=false;};
  // 光り始めてから e ミリ秒の濃さ(mhRhythmLaneTap)と、消え始めてから e ミリ秒の濃さ(transition)。0〜1。設定の濃さ --mh-lane-glow を掛ける前
  const tapLevel=e=>{if(e<=TAP_MS*TAP_HOLD)return 1;if(e>=TAP_MS)return TAP_LOW;return 1-(1-TAP_LOW)*rhythmStageEaseOut((e-TAP_MS*TAP_HOLD)/(TAP_MS*(1-TAP_HOLD)));};
  const fadeLevel=(from,e,ms,linear)=>{if(!(from>0)||!(ms>0))return 0;const k=e/ms;if(k>=1)return 0;if(!(k>0))return from;return from*(1-(linear?k:rhythmStageEaseOut(k)));};
  const levelOf=(s,t)=>{
    if(s.lit&&!s.off)return light?1:tapLevel(Math.max(0,t-s.litAt));
    return light?0:fadeLevel(s.fadeFrom,t-s.fadeAt,s.fadeMs,s.fadeLinear);
  };
  const fade=(s,t,ms,linear)=>{s.fadeFrom=levelOf(s,t);s.fadeAt=t;s.fadeMs=ms;s.fadeLinear=linear;};
  const queueIdle=()=>{if(idleQueued||!idle||typeof requestAnimationFrame!=='function')return;idleQueued=true;requestAnimationFrame(()=>{idleQueued=false;if(on&&idle)try{idle();}catch(e){}});};
  const setLit=(index,want)=>{
    const s=subs[index];if(!s||s.lit===want)return;
    const t=nowMs();
    if(want){s.lit=true;s.litAt=t;}else{if(!s.off)fade(s,t,FADE_MS,false);s.lit=false;}
    queueIdle();
  };
  const setTrace=mask=>{
    const next=Number(mask)||0;if(next===traceMask)return;
    const t=nowMs();
    for(let i=0;i<subs.length;i++){const off=!!(next>>i&1),s=subs[i];if(off===s.off)continue;
      if(off){if(s.lit)fade(s,t,TRACE_MS,true);s.off=true;}else{s.off=false;if(s.lit)s.litAt=t;}}
    traceMask=next;
  };
  // 道の左右の境目(0〜1)。大きさ・道の幅が変わったら作り直す
  const geometry=(w,h)=>{
    const steps=typeof RHYTHM_PROJECTION_EDGE_STEPS==='number'?RHYTHM_PROJECTION_EDGE_STEPS:16,n=count();
    const key=`${w}x${h}|${n}|${rhythmProjectBoundary(0,1)}|${rhythmProjectBoundary(n/2,0)}|${rhythmProjectBoundary(n/2,1)}`;
    if(geo&&geoKey===key)return geo;
    const edges=[];for(let b=0;b<=n;b++){const xs=new Float32Array(steps+1);for(let i=0;i<=steps;i++)xs[i]=rhythmProjectBoundary(b/2,i/steps);edges.push(xs);}
    geoKey=key;geo={steps,edges};return geo;
  };
  const edgeX=(xs,steps,y)=>{const f=Math.max(0,Math.min(steps,y*steps)),i=Math.min(steps-1,Math.floor(f)),k=f-i;return xs[i]+(xs[i+1]-xs[i])*k;};
  // 色の並びを、板(WebGL)が1回で塗れる数(6つ)ごとの段に分ける(段の境目の色は両方の段に入れる)。2D の板は数の上限が無いので1段
  const chunksOf=(list,limit)=>{
    const out=[];for(let i=0;i<list.length-1;i+=limit-1)out.push(list.slice(i,Math.min(list.length,i+limit)));
    return out.filter(c=>c.length>=2&&c[c.length-1].t>c[0].t);
  };
  const css=s=>`rgba(${Math.round(s.r*100)/100},${Math.round(s.g*100)/100},${Math.round(s.b*100)/100},${Math.round(s.a*10000)/10000})`;
  const ready=(ctx)=>{
    if(stops)return true;
    try{
      const el=typeof document!=='undefined'?document.querySelector('[data-rhythm-sublane-feedback]'):null;if(!el||!gradientText)return false;
      const name='--mh-judgment-line-bottom',parsed=rhythmStageParseGradient(gradientText,{[name]:getComputedStyle(el).getPropertyValue(name)});
      if(!parsed)return false;
      const C2D=typeof window!=='undefined'?window.CanvasRenderingContext2D:null,gl=!(C2D&&ctx instanceof C2D);
      const list=chunksOf(parsed,gl?GL_STOPS:parsed.length+1);if(!list.length)return false;
      stops=parsed;chunks=list;return true;
    }catch(e){return false;}
  };
  return {
    get on(){return on;},
    get drawn(){return drawn;},
    // 検査用(CSS の動きと突き合わせる): 光り始めからの濃さ・消え始めからの濃さ
    tapLevel,fadeLevel,
    // 演奏画面を開いたときに1回。active が偽なら前の描き方(何もしない)。idlePaint … 曲が始まる前(tick が動いていない間)に1コマ描く関数。
    // gradient … 光の色の定義(RHYTHM_LANE_PRESS_GRADIENT の文字)
    start(active,idlePaint,gradient){reset();gradientText=String(gradient||'');on=!!active&&!!gradientText;idle=on&&typeof idlePaint==='function'?idlePaint:null;},
    stop(){on=false;idle=null;gradientText='';reset();},
    // rhythmLaneGlowApply の代わり。部品には書かず、光らせたいか(指の位置・触れている幅)だけを覚える
    glow(el){
      if(!el)return;
      let index=el._mhStageIndex;
      if(index===undefined){index=Number(el.getAttribute('data-rhythm-sublane-feedback'));el._mhStageIndex=Number.isFinite(index)?index:-1;index=el._mhStageIndex;}
      if(index<0)return;
      setLit(index,el._mhGlowWantPressed===true||el._mhGlowWantTouch===true);
    },
    // begin() の直後(ノーツより先)に呼ぶ。描いた光がまだ動いていれば true(曲の前はもう1コマ描く合図)
    draw(frameNowMs,options={}){
      if(!on||failed)return false;
      const glow=Number(options.glow);if(!(glow>0)){setTrace(options.traceMask);return false;}
      light=options.lightweight===true;
      setTrace(options.traceMask);
      const t=Math.max(Number(frameNowMs)||0,0);
      let any=false,moving=false;
      for(let i=0;i<subs.length;i++){const s=subs[i],v=levelOf(s,t);s._v=v;if(v>.002){any=true;if(!(s.lit&&!s.off)||(!light&&t-s.litAt<TAP_MS))moving=true;}}
      if(!any)return false;
      const renderer=typeof RHYTHM_CANVAS_RENDERER!=='undefined'?RHYTHM_CANVAS_RENDERER:null;
      const stage=renderer&&typeof renderer.stageCtx==='function'?renderer.stageCtx():null;
      if(!stage||!stage.ctx||!(stage.w>0)||!(stage.h>0))return false;
      const ctx=stage.ctx,w=stage.w,h=stage.h;
      // 色を読めなかったら、この演奏は前の描き方に戻す(覚えていた光を部品へ書き直す)
      if(!ready(ctx)){failed=true;on=false;try{document.querySelectorAll('[data-rhythm-sublane-feedback]').forEach(el=>rhythmLaneGlowApply(el));}catch(e){}return false;}
      const g=geometry(w,h),steps=g.steps;
      ctx.save();ctx.setTransform(stage.dpr,0,0,stage.dpr,0,0);
      for(let i=0;i<subs.length;i++){
        const v=subs[i]._v;if(!(v>.002))continue;
        // となりも同じ濃さで光っていれば、1つの台形にまとめて塗る(指は2本のサブレーンにまたがることが多い。境目に線も出ない)
        let j=i;while(j+1<subs.length&&Math.abs(subs[j+1]._v-v)<.004)j++;
        const left=g.edges[i],right=g.edges[j+1];
        ctx.globalAlpha=Math.min(1,v*glow);
        for(const chunk of chunks){
          const y0=chunk[0].t,y1=chunk[chunk.length-1].t;
          // グラデーションは段ごとに1回だけ作って覚える(板・高さが変わったら作り直す)
          let grad=chunk._grad;
          if(!grad||chunk._ctx!==ctx||chunk._h!==h){grad=ctx.createLinearGradient(0,y0*h,0,y1*h);for(const s of chunk)grad.addColorStop((s.t-y0)/(y1-y0),css(s));chunk._grad=grad;chunk._ctx=ctx;chunk._h=h;}
          // その段の高さで切った台形(左の境目を上から下へ、右の境目を下から上へ)
          const ys=[y0];for(let k=Math.floor(y0*steps+1e-9)+1;k/steps<y1-1e-9;k++)ys.push(k/steps);ys.push(y1);
          ctx.beginPath();
          for(let k=0;k<ys.length;k++){const x=edgeX(left,steps,ys[k])*w,y=ys[k]*h;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
          for(let k=ys.length-1;k>=0;k--)ctx.lineTo(edgeX(right,steps,ys[k])*w,ys[k]*h);
          ctx.closePath();ctx.fillStyle=grad;ctx.fill();
        }
        drawn+=j-i+1;i=j;
      }
      ctx.globalAlpha=1;ctx.restore();
      if(moving&&options.idle===true)queueIdle();
      return moving;
    },
  };
})();

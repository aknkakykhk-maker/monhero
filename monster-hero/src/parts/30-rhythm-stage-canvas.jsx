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
      // 新しい光(30-rhythm-hit-light.jsx): 光らせる所と濃さだけを渡す。送るのは、叩いた時の光といっしょ(曲の前は、ここで送る)
      if(renderer.light){
        const line=RHYTHM_JUDGMENT_LINE_Y.ratio;
        for(let i=0;i<subs.length;i++){const v=subs[i]._v;if(!(v>.002))continue;let j=i;while(j+1<subs.length&&Math.abs(subs[j+1]._v-v)<.004)j++;renderer.pressLane(rhythmProjectBoundary(i/2,line),rhythmProjectBoundary((j+1)/2,line),Math.min(1,v*glow));drawn+=j-i+1;i=j;}
        if(options.idle===true)renderer.flushLight();
        if(moving&&options.idle===true)queueIdle();
        return moving;
      }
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
          // 月蝕の直線の路面は投影後も直線。各段の四隅だけで塗る。
          // 曲線の設定なら従来通り境界をたどる。区切り位置は大きさ・視点が動いても共用。
          const simple=stage.eclipse&&RHYTHM_PROJECTION_CURVE===1;
          const extend=!!stage.eclipseProjection&&y1===1;
          let ys=chunk._ys;
          if(!ys||chunk._steps!==steps||chunk._simple!==simple||chunk._extend!==extend){
            ys=[y0];
            if(!simple)for(let k=Math.floor(y0*steps+1e-9)+1;k/steps<y1-1e-9;k++)ys.push(k/steps);
            if(!extend||!simple)ys.push(y1);
            if(extend)ys.push(RHYTHM_ECLIPSE_ROAD_END);
            chunk._ys=ys;chunk._steps=steps;chunk._simple=simple;chunk._extend=extend;
          }
          ctx.beginPath();
          if(stage.eclipseProjection){
            // 押し続けた光も手前まで。各段の境の点は共通にして継ぎ目を作らない。
            const point=(edge,t,first)=>{
              const x=t>1?edge[steps]*t-edge[0]*(t-1):edgeX(edge,steps,t);
              stage.eclipseProjection.vertex(ctx,x*w,t*h,first);
            };
            for(let k=0;k<ys.length;k++)point(left,ys[k],k===0);
            if(ctx.joint&&chunk!==chunks[chunks.length-1])ctx.joint();
            for(let k=ys.length-1;k>=0;k--)point(right,ys[k],false);
          }else{
            for(let k=0;k<ys.length;k++){const x=edgeX(left,steps,ys[k])*w,y=ys[k]*h;if(k===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
            if(ctx.joint&&chunk!==chunks[chunks.length-1])ctx.joint();
            for(let k=ys.length-1;k>=0;k--)ctx.lineTo(edgeX(right,steps,ys[k])*w,ys[k]*h);
          }
          // 上下の段へぴったり続く辺は、ふちをうすくしない(境目に線が出る)
          if(ctx.joint&&chunk!==chunks[0])ctx.joint();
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

// ===== 判定の字・FAST/SLOW・コンボの数を板へ描く(2026-12-06 社長の選択「案B」・台帳 r1205-070 追記3) =====
// 資料: docs/progress/beat-hud-b-2026-12-06/README.md(止め絵の前後・動きの突き合わせ・重さの前後)。
//
// 判定の字・FAST/SLOW・コンボの数は押すたびに変わり、そのたびに DOM の字・印を書き換えて、見た目の計算・配置・塗り直しが起きていた
// (Sheriruth HELL の密な所で10秒に約300回)。板の描き方が入のときは、これらをノーツと同じ板へ描く。
// ・字の絵は演奏の前に1回だけ焼く(判定7種・コンボの数字 0〜9 を段ごとに)。毎コマ変えるのは置く位置・大きさ・濃さだけ
// ・見た目は CSS をそのまま読んで焼く: 本物と同じ場所に見えない見本を置き、字の大きさ・字の間・色のグラデーション・ふち取り・影・弾みの動きを読む。
//   だから演出量・軽量モード・設定(判定の字の大きさ・コンボの位置と大きさ・濃さ)ごとの違いも、前の描き方と同じになる
// ・DOM の部品は消さない。字を書かない(判定の字)・同じ桁数の透明な字を置く(コンボの数。桁が変わったときだけ書く)だけにして、
//   置き場所はその部品の箱から測る(変わったときだけ測る)。COMBO の字・段の帯・FULL COMBO の印・節目の輪は DOM のまま(段が変わったときだけ描き直す)
// ・焼けなかったとき(字の幅が合わない・読めない CSS)・板が使えないときは、前の描き方(DOM)のまま。途中で板が使えなくなったら DOM へ戻す
// 写した CSS の動き(index.html・data/rhythm-mode.js):
//   判定の字の弾み … mhRhythmJudgmentPop(220ms ease-out: .72→1.16(45%)→1)/ 判定の演出が入: mhRhythmJudgmentPopVivid(300ms cubic-bezier(.2,.9,.3,1.2): .6・下6px→1.28・上2px(45%)→1)
//   判定の字の大きさの切り替え … font-size .12s ease-out(前の字の大きさから。判定が空だった後は 26px から)
//   コンボの弾み … mhRhythmComboPop(180ms ease-out: 段の倍率×1.34→×.97(55%)→×1)。押せている帯の刻み … Web Animations(1.28倍・明るさ1.9倍、少なめは1.12倍)
//   コンボの段が変わったとき … 大きさ .18s cubic-bezier(.2,1.2,.4,1)・色 .18s ease。段5〜7の濃さの脈(mhRhythmComboGlow / Hot)
//   ★金の流れ(mhRhythmJudgmentSweep)・虹の流れ(判定・500コンボ)は、弾みの印が付くと animation が弾みに置き換わって止まっている(前の描き方でも)。
//     見本にも弾みの印を付けて読むので、板でも同じく止まった形になる。弾みが出ない設定で流れているときは、判定の字だけ 16 コマに焼いて流す
const rhythmStageCssEase=text=>{
  const t=String(String(text||'').split(/,(?![^(]*\))/)[0]||'').trim();   // 並び("ease-out, ease")の1つめ
  if(t==='linear')return k=>k;
  const named={ease:[.25,.1,.25,1],'ease-in':[.42,0,1,1],'ease-out':[0,0,.58,1],'ease-in-out':[.42,0,.58,1]};
  if(named[t])return rhythmCubicBezier(...named[t]);
  const m=/^cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/.exec(t);
  return m?rhythmCubicBezier(+m[1],+m[2],+m[3],+m[4]):rhythmCubicBezier(.25,.1,.25,1);
};
// CSS の時間("0.12s, 0.3s" など)の1つめ・名前の並びから、その名前の時間を ms で
const rhythmStageCssMs=(list,index=0)=>{const parts=String(list||'').split(',');const v=String(parts[Math.min(index,parts.length-1)]||'').trim();const n=parseFloat(v);return Number.isFinite(n)?(/ms$/.test(v)?n:n*1000):0;};
const rhythmStageTransitionOf=(cs,prop)=>{
  const props=String(cs.transitionProperty||'').split(',').map(s=>s.trim());let i=props.indexOf(prop);if(i<0)i=props.indexOf('all');if(i<0)return null;
  const ms=rhythmStageCssMs(cs.transitionDuration,i);if(!(ms>0))return null;
  return {ms,ease:rhythmStageCssEase(String(cs.transitionTimingFunction||'').split(/,(?![^(]*\))/)[i]||'ease')};
};
// 計算済みの linear-gradient(角度と色の並び)。読めなければ null
const rhythmStageParseLinear=text=>{
  const m=/^linear-gradient\((.*)\)$/.exec(String(text||'').trim());if(!m)return null;
  const parts=[];let depth=0,cur='';for(const ch of m[1]){if(ch==='(')depth++;else if(ch===')')depth--;if(ch===','&&depth===0){parts.push(cur.trim());cur='';}else cur+=ch;}parts.push(cur.trim());
  let angle=180;const head=parts[0];
  if(/^-?[\d.]+deg$/.test(head)){angle=parseFloat(head);parts.shift();}
  else if(/^to /.test(head)){const map={'to top':0,'to right':90,'to bottom':180,'to left':270};if(!(head in map))return null;angle=map[head];parts.shift();}
  const stops=[];
  for(const raw of parts){const c=/^(rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}|transparent)\s*(-?[\d.]+%)?$/.exec(raw);if(!c)return null;stops.push({color:c[1],pos:c[2]?parseFloat(c[2])/100:null});}
  if(stops.length<2)return null;
  if(stops[0].pos===null)stops[0].pos=0;if(stops[stops.length-1].pos===null)stops[stops.length-1].pos=1;
  for(let i=1;i<stops.length;i++){if(stops[i].pos!==null){stops[i].pos=Math.max(stops[i].pos,stops[i-1].pos);continue;}let j=i;while(stops[j].pos===null)j++;const a=stops[i-1].pos,b=stops[j].pos;for(let k=i;k<j;k++)stops[k].pos=a+(b-a)*(k-i+1)/(j-i+1);}
  return {angle,stops};
};
// 計算済みの text-shadow("rgba(2, 6, 23, 0.95) 0px 3px 0px, ...")
const rhythmStageParseTextShadows=text=>{
  const t=String(text||'').trim();if(!t||t==='none')return [];
  const out=[];for(const part of t.split(/,(?![^(]*\))/)){const color=(part.match(/rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/)||['rgb(0, 0, 0)'])[0];const nums=part.replace(color,'').match(/-?[\d.]+px/g)||[];out.push({color,x:parseFloat(nums[0])||0,y:parseFloat(nums[1])||0,blur:parseFloat(nums[2])||0});}
  return out;
};
// 弾みの動きの決まり(CSS の @keyframes を写した表)。[位置, 倍率, 縦のずれ px]。区間ごとに animation-timing-function が掛かる(CSS の決まり)
const RHYTHM_STAGE_POP_KEYS=Object.freeze({
  mhRhythmJudgmentPop:[[0,.72,0],[.45,1.16,0],[1,1,0]],
  mhRhythmJudgmentPopVivid:[[0,.6,6],[.45,1.28,-2],[1,1,0]],
  mhRhythmComboPop:[[0,1.34,0],[.55,.97,0],[1,1,0]],
});
const rhythmStagePopAt=(spec,e)=>{
  if(!spec||!Number.isFinite(e)||e>=spec.ms)return null;
  // 押した瞬間は、そのコマの時刻より少し後(入力の処理の中)に印が付くので、e が負になることがある。そのときは動きの最初の形(CSS も始まる前は 0% の形)
  const p=Math.max(0,e)/spec.ms,k=spec.keys;let i=0;while(i<k.length-2&&p>k[i+1][0])i++;
  const a=k[i],b=k[i+1],local=b[0]>a[0]?spec.ease((p-a[0])/(b[0]-a[0])):1;
  return {s:a[1]+(b[1]-a[1])*local,y:a[2]+(b[2]-a[2])*local};
};
const RHYTHM_STAGE_HUD=(()=>{
  const nowMs=()=>typeof performance!=='undefined'&&performance.now?performance.now():0;
  const SWEEPS={mhRhythmJudgmentSweep:[1,0],mhRhythmJudgmentRainbow:[0,2]},PULSE={mhRhythmComboGlow:.94,mhRhythmComboGlowHot:.96},FRAMES=16;
  let active=false,gen=0,sp=null,onLost=null,dirty=true,lastRect=null,drawn=0,why='';   // why … 焼けなかった理由(調べる用)
  const lane=()=>({el:null,key:'',fs:0,fsFrom:0,fsAt:-1e9,popAt:-1e9,small:'',smallKind:'',anchor:null});
  const st={ground:lane(),sky:lane(),combo:{el:null,value:0,tier:0,prevTier:0,tierAt:-1e9,popAt:-1e9,tickAt:-1e9,tickWeak:false,anchor:null,digits:0}};
  const canvasOf=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};
  const strip=name=>String(name||'').split(',')[0].trim().replace(/--b$/,'');
  const fontOf=cs=>`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  // ★焼いた物を演奏をまたいで使い回す(2026-12-13 r1210-002 追記・落ちる件の第2段)。
  //   判定の字とコンボの数字は、見本の部品の見た目(computed style)と画素密度だけで焼き上がりが決まる。前は演奏に入るたびに
  //   canvas を約110枚焼き直していた(ビートクエストは番ごとに演奏へ入るので、1遠征で約2,400枚・入るたびに malloc +45MB 前後の山)。
  //   見た目に効く値を全部並べた鍵(bakeKey)が同じなら、前に焼いた canvas をそのまま返す。値が1つでも違えば今までどおり焼く(見た目は変わらない)。
  //   演奏が終わって BAKE_IDLE_MS のあいだ次の演奏が来なければ手放す(曲えらびや HOME で持ち続けない)
  const BAKE_KEEP_MAX=96,BAKE_IDLE_MS=90000;
  const bakeCache=new Map();let bakeIdleTimer=0;
  // 縦横をすぐ戻した場合は再利用。向きが落ち着いたら前の向きだけの絵を手放す。
  // 待っている間に使い直した鍵は外す。予約には画像や画面の部品を持たせない。
  const oldTextKeys=new Set();
  let lastWide=null,trimTimer=0;
  const cancelTrim=()=>{if(trimTimer)clearTimeout(trimTimer);trimTimer=0;oldTextKeys.clear();};
  const trimOldText=()=>{trimTimer=0;for(const key of oldTextKeys)bakeCache.delete(key);oldTextKeys.clear();};
  const trackLayout=(wide,made)=>{
    const changed=lastWide!==null&&wide!==lastWide;lastWide=wide;
    if(!changed)return;
    cancelTrim();
    const keep=new Set();
    for(const s of Object.values(made.judge))keep.add(s.halo);
    for(const s of Object.values(made.combo))if(s.atlas)keep.add(s.atlas.canvas);
    for(const [key,v] of bakeCache)if(!keep.has(v.halo||v.canvas))oldTextKeys.add(key);
    if(oldTextKeys.size)trimTimer=setTimeout(trimOldText,3000);
  };
  // 手放せる持ち物の数え(10-core.jsx の MEM_HELD・数えるだけ)。取り置きの canvas の画素×4
  // HOME に戻ったら手放す(2026-12-14 社長の判断・落ちる件の第2段。前は演奏が終わって BAKE_IDLE_MS 待ってからだった)
  try{MEM_HELD.add('演奏の字の取り置き',()=>{let n=0;for(const v of bakeCache.values())n+=MEM_HELD.canvasBytes(v);return n;},{on:'HOME',release:()=>{bakeHold();cancelTrim();lastWide=null;bakeCache.clear();}});}catch(e){}
  const bakeGet=key=>{const v=bakeCache.get(key);if(!v)return null;oldTextKeys.delete(key);bakeCache.delete(key);bakeCache.set(key,v);return v;};
  const bakePut=(key,v)=>{oldTextKeys.delete(key);bakeCache.set(key,v);while(bakeCache.size>BAKE_KEEP_MAX)bakeCache.delete(bakeCache.keys().next().value);return v;};
  const bakeHold=()=>{if(bakeIdleTimer){clearTimeout(bakeIdleTimer);bakeIdleTimer=0;}};
  const bakeIdle=()=>{bakeHold();if(bakeCache.size)bakeIdleTimer=setTimeout(()=>{bakeIdleTimer=0;cancelTrim();lastWide=null;bakeCache.clear();},BAKE_IDLE_MS);};
  // 字の幅・高さを測るだけの板は1枚を使い回す(前は測るたびに 1×1 の canvas を作っていた)
  let measureG=null;const measureCtx=()=>measureG||(measureG=canvasOf(1,1).getContext('2d'));
  // 焼くときの下書きの台。番号ごとに1枚を使い回し、焼き終わったら大きさを0にして返す(2026-12-23)。
  //   前は影を1回重ねるたびに3〜4枚作って捨てていた。500コンボで虹色になる瞬間は、演奏中に数字30字を焼くので、その1コマで canvas が123枚できて止まっていた
  const drafts=[];
  const draftOf=(i,w,h)=>{const W=Math.max(1,Math.ceil(w)),H=Math.max(1,Math.ceil(h)),c=drafts[i]||(drafts[i]=canvasOf(W,H));
    c.width=W;c.height=H;return c;};   // 大きさを入れ直すと、中身も書き方(重ね方・影・字体)も始めの状態に戻る
  const dropDrafts=()=>{for(const c of drafts)if(c)c.width=c.height=0;};
  const preload=c=>{try{if(typeof RHYTHM_CANVAS_RENDERER!=='undefined'&&RHYTHM_CANVAS_RENDERER.preloadImage)RHYTHM_CANVAS_RENDERER.preloadImage(c);}catch(e){}};
  // 字を1字ずつ(字の間 ls)置く。x は字の並びの左、y は字の並びの基準線
  // 字の位置は頭からの幅で決める(1字ずつ測ると字の詰め=カーニングが抜けて、画面の字と幅が合わない。rhythmBakeJudgmentHalos と同じ)
  const runText=(g,text,x,y,ls)=>{for(let i=0;i<text.length;i++)g.fillText(text[i],x+g.measureText(text.slice(0,i)).width+ls*i,y);};
  const runWidth=(g,text,ls)=>g.measureText(text).width+ls*text.length;
  const metricsOf=(g,text)=>{const m=g.measureText(text);const a=Number.isFinite(m.fontBoundingBoxAscent)?m.fontBoundingBoxAscent:m.actualBoundingBoxAscent,d=Number.isFinite(m.fontBoundingBoxDescent)?m.fontBoundingBoxDescent:m.actualBoundingBoxDescent;return Number.isFinite(a)&&Number.isFinite(d)?{a,d}:null;};
  // 影の重なり(filter の drop-shadow の並び)を、それまでの全部の影として下へ足す(rhythmBakeJudgmentHalos と同じ焼き方)
  const dropShadows=(target,source,shadows,dpr)=>{
    if(!shadows.length)return;
    const W=target.width,H=target.height,acc=draftOf(0,W,H),ag=acc.getContext('2d'),sh=draftOf(1,W,H),sg=sh.getContext('2d'),far=W+H+1000;
    ag.drawImage(source,0,0);
    const halo=draftOf(2,W,H),hg=halo.getContext('2d');
    for(const s of shadows){sg.clearRect(0,0,W,H);sg.shadowColor=s.color;sg.shadowBlur=s.blur*2*dpr;sg.shadowOffsetX=s.x*dpr+far;sg.shadowOffsetY=s.y*dpr;sg.drawImage(acc,-far,0);
      hg.globalCompositeOperation='destination-over';hg.drawImage(sh,0,0);ag.globalCompositeOperation='destination-over';ag.drawImage(sh,0,0);}
    target.getContext('2d').drawImage(halo,0,0);
  };
  // 判定の字1種を焼く。見本 probe は本物と同じ場所・同じ幅に置いた見えない <b>
  const bakeJudgment=(probe,text,dpr,judgePops)=>{
    const cs=getComputedStyle(probe);const anim=strip(cs.animationName),animMs=rhythmStageCssMs(cs.animationDuration);
    probe.style.animation='none';const cs2=getComputedStyle(probe);
    const fs=parseFloat(cs2.fontSize)||26,ls=parseFloat(cs2.letterSpacing)||0,font=fontOf(cs2),shadows=rhythmParseDropShadows(cs2.filter);if(!shadows)return null;
    const range=document.createRange();range.selectNodeContents(probe);const domW=range.getBoundingClientRect().width/(probe.getBoundingClientRect().width/Math.max(1,probe.offsetWidth)||1);
    const g0=measureCtx();g0.font=font;const mt=metricsOf(g0,text);const runW=runWidth(g0,text,ls);
    if(!mt||!(Math.abs(runW-domW)<=2))return null;
    const key=['J',text,dpr,judgePops?1:0,anim,animMs,font,fs,ls,cs2.filter,cs2.backgroundImage,cs2.backgroundSize,cs2.backgroundPositionX,cs2.color,probe.offsetWidth,probe.offsetHeight,runW,mt.a,mt.d].join('\u0001');
    const hit=bakeGet(key);if(hit){probe.style.animation='';return {...hit};}
    const sigma=Math.sqrt(shadows.reduce((s,x)=>s+x.blur*x.blur,0)),off=shadows.reduce((m,x)=>Math.max(m,Math.abs(x.x),Math.abs(x.y)),0),margin=Math.ceil(2.5*sigma+off+2);
    const cssW=runW+margin*2,cssH=fs+margin*2,W=Math.ceil(cssW*dpr),H=Math.ceil(cssH*dpr),base=margin+(fs-(mt.a+mt.d))/2+mt.a;
    const glyph=draftOf(3,W,H),gg=glyph.getContext('2d');gg.setTransform(dpr,0,0,dpr,0,0);gg.font=font;gg.fillStyle='#000';runText(gg,text,margin,base,ls);
    const halo=canvasOf(W,H);dropShadows(halo,glyph,shadows,dpr);
    // 字の色: 背景のグラデーションを字で切り抜いた物(background-clip:text)。背景の箱は <b> の箱(幅いっぱい・高さ=字の大きさ)
    const lin=rhythmStageParseLinear(cs2.backgroundImage),bw=probe.offsetWidth||runW,bh=probe.offsetHeight||fs;
    const size=String(cs2.backgroundSize||'').split(/\s+/),sizeX=/%$/.test(size[0])?parseFloat(size[0])/100*bw:/px$/.test(size[0])?parseFloat(size[0]):bw,sizeY=/%$/.test(size[1]||'')?parseFloat(size[1])/100*bh:bh;
    const posX=String(cs2.backgroundPositionX||'0%').split(',')[0].trim(),pos0=/%$/.test(posX)?parseFloat(posX)/100:0;
    const sweep=judgePops?null:(SWEEPS[anim]&&animMs>0?SWEEPS[anim]:null);
    const textLeft=(bw-runW)/2;   // 字は箱の真ん中(text-align:center)
    const frames=[];const count=sweep?FRAMES:1;
    for(let f=0;f<count;f++){
      const c=canvasOf(W,H),g=c.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);g.font=font;
      if(lin){
        const p=sweep?sweep[0]+(sweep[1]-sweep[0])*f/count:pos0,ox=(bw-sizeX)*p,a=lin.angle*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),L=Math.abs(sizeX*dx)+Math.abs(sizeY*dy);
        const cx=ox+sizeX/2-textLeft+margin,cy=sizeY/2+margin;
        const grad=g.createLinearGradient(cx-dx*L/2,cy-dy*L/2,cx+dx*L/2,cy+dy*L/2);for(const s of lin.stops)grad.addColorStop(Math.max(0,Math.min(1,s.pos)),s.color);
        g.save();g.beginPath();g.rect(ox-textLeft+margin,margin,sizeX,sizeY);g.clip();g.fillStyle=grad;runText(g,text,margin,base,ls);g.restore();
      }else{g.fillStyle=cs2.color;runText(g,text,margin,base,ls);}
      frames.push(c);
    }
    probe.style.animation='';
    return {...bakePut(key,{halo,frames,period:sweep?animMs:0,w:cssW,h:cssH,cx:margin+runW/2,cy:margin+fs/2,fs})};
  };
  // コンボの数字 0〜9 を1枚に並べて焼く(段ごと)。slots があれば桁ごとに(グラデーションの段・虹は桁の位置で色が変わる)
  // digitJob … 1字ずつ焼ける形(step を呼ぶたびに1字。全部焼けたら true)。演奏中に少しずつ先に焼くのに使う(stepEarly)
  const digitJob=(spec,dpr,slotXs)=>{
    const {font,fs,adv,margin,fill,lin,bw,sizeX,pos0,stroke,strokeColor,shadows,drops,mt}=spec;
    const key='D\u0001'+JSON.stringify([font,fs,adv,margin,fill,lin,bw,sizeX,pos0,stroke,strokeColor,shadows,drops,mt,dpr,slotXs||null]);
    const hit=bakeGet(key);if(hit)return {step:()=>true,finish:()=>({...hit})};
    const rows=slotXs?slotXs.length:1,cw=adv+margin*2,ch=fs+margin*2,W=Math.ceil(cw*10*dpr),H=Math.ceil(ch*rows*dpr),base=margin+(fs-(mt.a+mt.d))/2+mt.a;
    const out=canvasOf(W,H),og=out.getContext('2d');
    const one=draftOf(4,cw*dpr,ch*dpr),g=one.getContext('2d'),tmp=draftOf(5,one.width,one.height),tg=tmp.getContext('2d');
    let r=0,d=0;
    const step=()=>{
      const ch_=String(d);g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,one.width,one.height);tg.setTransform(1,0,0,1,0,0);tg.clearRect(0,0,tmp.width,tmp.height);
      tg.setTransform(dpr,0,0,dpr,0,0);tg.font=font;tg.textBaseline='alphabetic';const x=margin+(adv-tg.measureText(ch_).width)/2;   // 等幅の数字(tabular-nums)の箱の真ん中に置く
      // 単色の字: paint-order:stroke fill(ふちの外側半分だけが見える)。グラデーションの字(background-clip:text・字の色は透明)は、背景の上にふちが丸ごと乗る
      const strokeNow=()=>{if(stroke>0){tg.lineWidth=stroke;tg.lineJoin='round';tg.strokeStyle=strokeColor;tg.strokeText(ch_,x,base);}};
      if(!lin)strokeNow();
      if(lin){const sx=slotXs?slotXs[r]:0,ox=(bw-sizeX)*pos0,a=lin.angle*Math.PI/180,dx=Math.sin(a),L=Math.abs(sizeX*dx)+Math.abs(fs*Math.cos(a)),cx=ox+sizeX/2-sx+margin,cy=fs/2+margin;
        const grad=tg.createLinearGradient(cx-dx*L/2,cy+Math.cos(a)*L/2,cx+dx*L/2,cy-Math.cos(a)*L/2);for(const s of lin.stops)grad.addColorStop(Math.max(0,Math.min(1,s.pos)),s.color);tg.fillStyle=grad;}
      else tg.fillStyle=fill;
      // グラデーションの字は、背景がふちの範囲まで敷かれる(background-clip:text の切り抜きはふち込み)。ふちの範囲にも同じ色を塗ってから、半透明の暗いふちを重ねる
      if(lin&&stroke>0){tg.lineWidth=stroke;tg.lineJoin='round';tg.strokeStyle=tg.fillStyle;tg.strokeText(ch_,x,base);}
      tg.fillText(ch_,x,base);
      if(lin)strokeNow();
      // text-shadow は字(ふち込み)の下へ
      for(let i=shadows.length-1;i>=0;i--){const s=shadows[i];g.save();g.shadowColor=s.color;g.shadowBlur=s.blur*dpr;g.shadowOffsetX=s.x*dpr+10000;g.shadowOffsetY=s.y*dpr;g.drawImage(tmp,-10000,0);g.restore();}
      g.drawImage(tmp,0,0);
      if(drops&&drops.length){const keep=draftOf(6,one.width,one.height);keep.getContext('2d').drawImage(one,0,0);g.clearRect(0,0,one.width,one.height);dropShadows(one,keep,drops,dpr);g.drawImage(keep,0,0);}
      og.drawImage(one,Math.round(d*cw*dpr),Math.round(r*ch*dpr));
      if(++d>9){d=0;r++;}
      return r>=rows;
    };
    return {step,finish:()=>({...bakePut(key,{canvas:out,cw,ch,rows,dpr})})};
  };
  const bakeDigits=(spec,dpr,slotXs)=>{const job=digitJob(spec,dpr,slotXs);while(!job.step());return job.finish();};
  const comboSpecOf=(box,num,dpr)=>{
    const bcs=getComputedStyle(box);const pulseName=strip(bcs.animationName),pulseMs=rhythmStageCssMs(bcs.animationDuration),pulseEase=rhythmStageCssEase(bcs.animationTimingFunction);
    const cs=getComputedStyle(num);const popName=strip(cs.animationName),popMs=rhythmStageCssMs(cs.animationDuration),popEase=rhythmStageCssEase(cs.animationTimingFunction);
    box.style.animation='none';num.style.animation='none';num.style.transition='none';
    const b2=getComputedStyle(box),c2=getComputedStyle(num);
    const fs=parseFloat(c2.fontSize)||40,font=fontOf(c2),g0=measureCtx();g0.font=font;const mt=metricsOf(g0,'0123456789');if(!mt)return null;
    const range=document.createRange();range.selectNodeContents(num);const k=num.getBoundingClientRect().width/Math.max(1,num.offsetWidth)||1,adv=range.getBoundingClientRect().width/k/10;
    const tr=String(c2.transform||'none'),mm=/matrix\(\s*([-\d.e]+)/.exec(tr),scale=mm?parseFloat(mm[1]):1;
    const org=String(c2.transformOrigin||'').split(/\s+/).map(parseFloat),bw0=num.offsetWidth||1,bh0=num.offsetHeight||fs;
    const stroke=parseFloat(c2.webkitTextStrokeWidth||c2.getPropertyValue('-webkit-text-stroke-width'))||0,strokeColor=c2.webkitTextStrokeColor||c2.getPropertyValue('-webkit-text-stroke-color')||'rgba(0,0,0,0)';
    const shadows=rhythmStageParseTextShadows(c2.textShadow),drops=rhythmParseDropShadows(c2.filter);if(!drops)return null;
    const lin=rhythmStageParseLinear(c2.backgroundImage);const size=String(c2.backgroundSize||'').split(/\s+/);const posX=String(c2.backgroundPositionX||'0%').split(',')[0].trim();
    const fill=lin?null:c2.color;
    const off=Math.max(0,...shadows.map(s=>Math.abs(s.x)+Math.abs(s.y)+s.blur),...drops.map(s=>Math.abs(s.x)+Math.abs(s.y)+2.5*s.blur));
    const spec={font,fs,adv,mt,margin:Math.ceil(off+stroke+2),fill,lin,sizePct:/%$/.test(size[0])?parseFloat(size[0])/100:1,pos0:/%$/.test(posX)?parseFloat(posX)/100:0,stroke,strokeColor,shadows,drops,
      scale,raw:parseFloat(c2.getPropertyValue('--mh-combo-scale'))||1,ox:Number.isFinite(org[0])?org[0]/bw0:.5,oy:Number.isFinite(org[1])?org[1]/bh0:.5,
      base:parseFloat(b2.opacity),pulse:PULSE[pulseName]&&pulseMs>0?{low:PULSE[pulseName],ms:pulseMs,ease:pulseEase}:null,
      pop:RHYTHM_STAGE_POP_KEYS[popName]&&popMs>0?{keys:RHYTHM_STAGE_POP_KEYS[popName],ms:popMs,ease:popEase}:null,
      tScale:rhythmStageTransitionOf(c2,'transform'),tColor:rhythmStageTransitionOf(c2,'color')};
    if(!Number.isFinite(spec.base))spec.base=1;
    // 4桁になった時の箱の幅。1000コンボの虹色の数字を、3桁のうちに先に焼くのに使う(stepEarly)。ブラウザの配置は 1/64px 刻みなので、そこへそろえる
    if(lin){const keep=num.textContent;num.textContent='0000';spec.w4=Math.round(num.getBoundingClientRect().width/scale*64)/64;num.textContent=keep;}
    box.style.animation='';num.style.animation='';num.style.transition='';
    return spec;
  };
  // 演奏の前に焼く。opts: {area, display, judgmentClass, smallClassFast, smallClassSlow, judgePops, comboPops, combo:{pos,wide,size,opacity,scaleOf}, dpr, lost}
  const prepare=async opts=>{
    const my=++gen;deactivate();bakeHold();
    try{if(document.fonts&&document.fonts.ready)await document.fonts.ready;}catch(e){}
    if(my!==gen)return false;
    const {area,display}=opts;if(!area||!display||!area.isConnected){why='no-area';return false;}
    const dpr=Math.max(1,Math.min(Number(opts.dpr)||2,Number(window.devicePixelRatio)||1));
    const made={judge:{},small:null,smallCache:new Map(),combo:{},dpr,judgePops:!!opts.judgePops};
    const host=document.createElement('div');host.setAttribute('aria-hidden','true');host.style.cssText='position:absolute;left:0;right:0;bottom:0;visibility:hidden;pointer-events:none';display.appendChild(host);
    try{
      const mk=(judgment,precise,pop)=>{const b=document.createElement('b');b.className=opts.judgmentClass;b.setAttribute('data-rhythm-judgment-text','');b.dataset.judgment=judgment;b.dataset.judgmentPrecise=precise;if(pop)b.dataset.rhythmJudgmentPop='1';b.textContent=judgment;b.style.cssText='position:absolute;left:0;right:0;top:0;transition:none';host.appendChild(b);return b;};
      const empty=mk('','',false);made.baseFs=parseFloat(getComputedStyle(empty).fontSize)||26;empty.remove();
      for(const [judgment,precise] of RHYTHM_HALO_KEYS){
        const probe=mk(judgment,precise,opts.judgePops);
        const cs=getComputedStyle(probe);const popName=strip(cs.animationName),popMs=rhythmStageCssMs(cs.animationDuration),popEase=rhythmStageCssEase(cs.animationTimingFunction);
        probe.style.transition='';const sizeT=rhythmStageTransitionOf(getComputedStyle(probe),'font-size');probe.style.transition='none';
        const sprite=bakeJudgment(probe,judgment,dpr,opts.judgePops);probe.remove();
        if(!sprite){why=`judge:${judgment}${precise}`;return false;}
        sprite.pop=opts.judgePops&&RHYTHM_STAGE_POP_KEYS[popName]&&popMs>0?{keys:RHYTHM_STAGE_POP_KEYS[popName],ms:popMs,ease:popEase}:null;sprite.sizeT=sizeT;
        made.judge[`${judgment}|${precise}`]=sprite;
      }
      // FAST/SLOW の字(text-xs・字の間 .24em・色はクラスの色)。中身(「FAST 12ms」など)は出たときに焼いて覚える
      const sm=document.createElement('small');sm.className=opts.smallClassFast;sm.textContent='FAST';sm.style.cssText='position:absolute;left:0;right:0;top:0';host.appendChild(sm);
      const scs=getComputedStyle(sm);made.small={font:fontOf(scs),fs:parseFloat(scs.fontSize)||12,ls:parseFloat(scs.letterSpacing)||0,lh:parseFloat(scs.lineHeight)||16,FAST:scs.color};
      sm.className=opts.smallClassSlow;made.small.SLOW=getComputedStyle(sm).color;sm.remove();
      // コンボ: 本物と同じ印・設定の見えない箱を、演奏エリアに置いて段ごとに読む
      if(opts.combo){
        const c=opts.combo;
        for(let tier=0;tier<=7;tier++){   // 段0 … 10コンボ未満
          const box=document.createElement('div');box.setAttribute('data-rhythm-combo-box','');box.dataset.comboTier=String(tier);box.dataset.comboPos=c.pos;box.dataset.comboWide=c.wide?'1':'';
          box.className='pointer-events-none absolute z-[2] text-center';box.style.setProperty('--mh-combo-opacity',String(c.opacity));box.style.visibility='hidden';
          const num=document.createElement('b');num.setAttribute('data-rhythm-combo','');num.dataset.comboTier=String(tier);if(opts.comboPops)num.dataset.rhythmComboPop='1';
          num.className='block font-black leading-none tabular-nums text-white';num.style.setProperty('--mh-combo-scale',String(c.scaleOf(tier)));num.style.setProperty('--mh-combo-size',String(c.size));num.textContent='0123456789';
          box.appendChild(num);area.appendChild(box);
          let spec=null;try{spec=comboSpecOf(box,num,dpr);}finally{box.remove();}
          if(!spec){why=`combo:${tier}`;return false;}
          spec.atlas=spec.lin?null:bakeDigits(spec,dpr,null);spec.slotAtlas=null;
          made.combo[tier]=spec;
        }
      }
    }catch(e){why=`error:${e&&e.message}`;return false;}finally{host.remove();dropDrafts();}
    if(my!==gen)return false;
    for(const s of Object.values(made.judge)){preload(s.halo);s.frames.forEach(preload);}
    for(const s of Object.values(made.combo))if(s.atlas)preload(s.atlas.canvas);
    if(opts.combo)trackLayout(!!opts.combo.wide,made);
    sp=made;onLost=typeof opts.lost==='function'?opts.lost:null;active=true;dirty=true;lastRect=null;drawn=0;
    return true;
  };
  // FAST/SLOW の小さい字(「FAST 12ms」など)。中身は出たときに焼いて覚える。
  // ★焼く台(canvas)は1枚だけ使い回し、GPU には絵だけを置いて、要らなくなったら自分で消す(2026-12-23)。
  //   前は中身が変わるたびに canvas と GPU の絵を1組作り、捨てるだけだった。「ずれの表示」を ms にすると、叩いた数の約6割で1組できる。
  //   捨てた物は、ブラウザの大きなごみ集めが1回にまとめて始末するので、その1回が長くなって演奏が止まる(手元で 0枚 36ms → 200枚 99ms → 400枚 185ms)。
  //   実機の記録でも、この字を板へ移した 12/06 の版から、一部の人だけ約330個叩くごとに 100〜150ms 止まっていた
  //   資料: docs/progress/beat/small-text-gc-2026-12-23/README.md。見張り: tools/mode/rhythm-play-canvas-reuse-check.js
  const SMALL_KEEP=96;let smallSheet=null;
  const dropSmall=s=>{if(s.gen===undefined){s.canvas.width=s.canvas.height=0;return;}
    try{if(typeof RHYTHM_CANVAS_RENDERER!=='undefined'&&RHYTHM_CANVAS_RENDERER.forgetImage)RHYTHM_CANVAS_RENDERER.forgetImage(s.canvas);}catch(e){}};
  const clearSmall=()=>{if(!sp)return;for(const s of sp.smallCache.values())dropSmall(s);sp.smallCache.clear();};
  const deactivate=()=>{active=false;early=null;clearSmall();sp=null;st.ground=lane();st.sky=lane();const el=st.combo.el;st.combo={el,value:0,tier:0,prevTier:0,tierAt:-1e9,popAt:-1e9,tickAt:-1e9,tickWeak:false,anchor:null,digits:0};};
  const smallSprite=(ctx,text,kind)=>{
    if(!sp||!sp.small||!text)return null;const cache=sp.smallCache,key=`${kind}|${text}`,onGpu=!!(ctx.isWebGL&&ctx.adoptImage);let s=cache.get(key);
    if(s){if(s.gen===undefined||(onGpu&&s.gen===ctx.generation))return s;cache.delete(key);}   // GPU の絵は、文脈が替わったら消えているので焼き直す
    const m=sp.small,g0=measureCtx();g0.font=m.font;const mt=metricsOf(g0,text);if(!mt)return null;
    const runW=runWidth(g0,text,m.ls),margin=2,W=Math.ceil((runW+margin*2)*sp.dpr),H=Math.ceil((m.lh+margin*2)*sp.dpr);
    // 台の大きさは、いつも字にぴったり合わせる(大きめに取ると、貼るときの丸めが変わって 1/255 違う画素が出る)
    const c=onGpu?(smallSheet||(smallSheet=canvasOf(W,H))):canvasOf(W,H),g=c.getContext('2d');
    if(c.width!==W||c.height!==H){c.width=W;c.height=H;}else{g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);}
    g.setTransform(sp.dpr,0,0,sp.dpr,0,0);g.font=m.font;g.fillStyle=m[kind]||'#fff';runText(g,text,margin,margin+(m.lh-(mt.a+mt.d))/2+mt.a,m.ls);
    s={canvas:c,w:runW+margin*2,h:m.lh+margin*2,cx:margin+runW/2,cy:margin+m.lh/2};
    if(onGpu){const image={width:W,height:H};if(!ctx.adoptImage(image,c))return null;s.canvas=image;s.gen=ctx.generation;}
    if(cache.size>=SMALL_KEEP){const old=cache.keys().next().value;dropSmall(cache.get(old));cache.delete(old);}
    cache.set(key,s);return s;
  };
  // 置き場所を測る(変わったときだけ)。rect は板(演奏エリア)の箱
  const measure=rect=>{
    const R=el=>RHYTHM_VIEW_ROTATION.rectOf(el);
    for(const name of ['ground','sky']){const L=st[name];L.anchor=null;const el=L.el;if(!el||!el.isConnected)continue;
      const display=el.parentElement,small=el.nextElementSibling;if(!display||!small)continue;
      const d=R(display),t=R(el),s=R(small),k=display.offsetHeight>0?d.height/display.offsetHeight:1;
      L.anchor={cx:d.left+d.width/2-rect.left,bottom:t.bottom-rect.top,k,sx:s.left+s.width/2-rect.left,sy:s.top+s.height/2-rect.top,alpha:Number(getComputedStyle(display).opacity)};
      if(!Number.isFinite(L.anchor.alpha))L.anchor.alpha=1;}
    const C=st.combo;C.anchor=null;
    if(C.el&&C.el.isConnected&&C.value>0&&sp&&sp.combo[C.tier]){const r=R(C.el);C.anchor={left:r.left-rect.left,top:r.top-rect.top,w:r.width,h:r.height,center:C.el.closest('[data-rhythm-combo-box]')?.dataset.comboPos==='CENTER'};}
    dirty=false;lastRect=rect;
  };
  // 段の虹・グラデーションの段は、桁の位置で色が変わるので、桁数が変わったときに焼く
  const slotArgs=(spec,digits,w)=>{const bw=w,sizeX=bw*spec.sizePct,left=(bw-digits*spec.adv)/2;return [{...spec,bw,sizeX,slotAtlas:null,slotReady:null},sp.dpr,Array.from({length:digits},(_,i)=>left+i*spec.adv)];};
  const slotAtlas=(spec,digits,w)=>{
    const key=`${digits}|${Math.round(w)}`;if(spec.slotAtlas&&spec.slotAtlas.key===key)return spec.slotAtlas;
    if(spec.slotReady&&spec.slotReady.key===key)return spec.slotAtlas=spec.slotReady;
    early=null;   // 先に焼いている途中なら、下書きの台がぶつかるので、そちらはやめる
    const a=bakeDigits(...slotArgs(spec,digits,w));dropDrafts();a.key=key;spec.slotAtlas=a;preload(a.canvas);return a;
  };
  // 500コンボからの虹色の数字は、桁の位置で色が変わるので、演奏中の箱の幅が分からないと焼けない。届いた瞬間に30字をまとめて焼くと、その1コマで止まる。
  // 300コンボ(1000コンボの4桁は800コンボ)を過ぎたら、1コマに1字ずつ先に焼いておく(2026-12-23)。間に合わない・幅が違ったときは、届いた時に焼く(slotAtlas)
  let early=null;
  const stepEarly=()=>{
    if(early){if(!early.job.step())return;const a=early.job.finish();a.key=early.key;early.spec.slotReady=a;preload(a.canvas);early=null;dropDrafts();return;}
    const C=st.combo,A=C.anchor,spec=sp.combo[7],v=C.value,digits=v>=300&&v<500?3:v>=800&&v<1000?4:0;if(!digits||!A||!spec||!spec.lin)return;
    const w=digits===3?A.w:Math.max(A.w,spec.w4||digits*spec.adv),key=`${digits}|${Math.round(w)}`;
    if((spec.slotAtlas&&spec.slotAtlas.key===key)||(spec.slotReady&&spec.slotReady.key===key))return;
    early={key,spec,job:digitJob(...slotArgs(spec,digits,w))};
  };
  // part … 0 光と字 / 1 光だけ / 2 字だけ
  const drawJudgment=(ctx,dpr,L,t,part=0)=>{
    const A=L.anchor;if(!A||!L.key||!L.el||!L.el.isConnected)return;const s=sp.judge[L.key];if(!s)return;   // 部品が外れたら(空中の判定線が無くなったなど)描かない
    let fs=s.fs;if(s.sizeT&&t-L.fsAt<s.sizeT.ms)fs=L.fsFrom+(s.fs-L.fsFrom)*s.sizeT.ease(Math.max(0,(t-L.fsAt)/s.sizeT.ms));
    const pop=rhythmStagePopAt(s.pop,t-L.popAt)||{s:1,y:0};
    const k=A.k,scale=k*(fs/s.fs)*pop.s,cx=A.cx,cy=A.bottom-k*fs/2+k*pop.y*pop.s;
    ctx.globalAlpha=A.alpha;ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*cx,dpr*cy);
    if(part!==2)ctx.drawImage(s.halo,-s.cx,-s.cy,s.w,s.h);
    if(part===1)return;
    const frame=s.period>0?s.frames[Math.floor(((t%s.period)+s.period)%s.period/s.period*s.frames.length)%s.frames.length]:s.frames[0];
    ctx.drawImage(frame,-s.cx,-s.cy,s.w,s.h);drawn++;
    if(L.small){const m=smallSprite(ctx,L.small,L.smallKind);if(m){ctx.setTransform(dpr*k,0,0,dpr*k,dpr*A.sx,dpr*A.sy);ctx.drawImage(m.canvas,-m.cx,-m.cy,m.w,m.h);}}
  };
  const drawCombo=(ctx,dpr,t)=>{
    const C=st.combo,A=C.anchor;if(!A||!C.value)return;const spec=sp.combo[C.tier];if(!spec)return;
    const text=String(C.value),n=text.length;
    // 濃さ: 段の濃さ×設定(箱の opacity)。段5〜7は脈打つ
    let alpha=spec.base;if(spec.pulse){const p=((t-C.tierAt)%spec.pulse.ms+spec.pulse.ms)%spec.pulse.ms/spec.pulse.ms,local=p<.5?p/.5:(1-p)/.5;alpha=spec.base*(spec.pulse.low+(1-spec.pulse.low)*spec.pulse.ease(local));}   // 0%・100% が低い濃さ、50% が段の濃さ
    // 大きさ: 段が変わった直後の切り替え(transition) > 押せている帯の刻み(Web Animations) > 弾み(CSS animation) > 段の倍率
    let scale=spec.scale;const prev=sp.combo[C.prevTier];
    const tw=spec.tScale&&prev&&t-C.tierAt<spec.tScale.ms?spec.tScale:null;
    let bright=0;
    if(tw)scale=prev.scale+(spec.scale-prev.scale)*tw.ease(Math.max(0,(t-C.tierAt)/tw.ms));
    else{const te=t-C.tickAt,tms=C.tickWeak?160:240;
      if(te>-50&&te<tms){const p=rhythmStageEaseOut(Math.max(0,te)/tms),o=C.tickWeak?.25:.22,peak=C.tickWeak?1.12:1.28,u=p<o?p/o:(1-p)/(1-o);scale=1+(peak-1)*u;if(!C.tickWeak)bright=.9*u;}
      else{const pop=rhythmStagePopAt(spec.pop,t-C.popAt);if(pop)scale=spec.raw*pop.s;}}
    const ox=A.left+A.w*spec.ox,oy=A.top+A.h*spec.oy,cx=A.left+A.w/2,cy=A.top+A.h/2,runLeft=cx-n*spec.adv/2;
    const paint=(sp2,a)=>{
      const atlas=sp2.lin?slotAtlas(sp2,n,A.w):sp2.atlas;if(!atlas)return;
      ctx.globalAlpha=Math.max(0,Math.min(1,a));ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*(ox-(ox-runLeft)*scale),dpr*(oy-(oy-cy)*scale));
      for(let i=0;i<n;i++){const d=text.charCodeAt(i)-48;if(d<0||d>9)continue;const row=sp2.lin?i:0;
        ctx.drawImage(atlas.canvas,Math.round(d*atlas.cw*atlas.dpr),Math.round(row*atlas.ch*atlas.dpr),Math.round(atlas.cw*atlas.dpr),Math.round(atlas.ch*atlas.dpr),i*sp2.adv-sp2.margin,-sp2.fs/2-sp2.margin,atlas.cw,atlas.ch);}
    };
    const cw=spec.tColor&&prev&&prev!==spec&&t-C.tierAt<spec.tColor.ms?spec.tColor.ease(Math.max(0,(t-C.tierAt)/spec.tColor.ms)):1;
    if(cw<1)paint(prev,alpha*(1-cw));
    paint(spec,alpha*cw);
    if(bright>0){const keep=ctx.globalCompositeOperation;ctx.globalCompositeOperation='lighter';paint(spec,alpha*bright);ctx.globalCompositeOperation=keep;}
    drawn++;
  };
  // 演奏中の表示「刃」(30-rhythm-hud-look.jsx の RHYTHM_HUD_INK)が字を受け持っているとき。字と弾みは向こうへ渡し、この板には何も描かない
  const ink=()=>typeof RHYTHM_HUD_INK!=='undefined'&&RHYTHM_HUD_INK.active;
  return {
    get active(){return active||ink();},
    get drawn(){return drawn;},
    prepare,
    stop(){gen++;deactivate();onLost=null;bakeIdle();},
    dirty(){dirty=true;},
    // 判定の字(sky … 空中の判定線の上の字)。judgment が空なら消す。small … FAST/SLOW の字(空なら出さない)・kind … 'FAST' / 'SLOW'
    judgment(el,sky,judgment,precise,small,kind){
      if(ink()){RHYTHM_HUD_INK.judgment(sky,judgment,precise,small,kind);return;}
      const L=sky?st.sky:st.ground;if(L.el!==el){L.el=el;dirty=true;}
      const key=judgment?`${judgment}|${precise?'1':''}`:'';
      if(key!==L.key){const t=nowMs(),prev=L.key&&sp?sp.judge[L.key]:null,next=key&&sp?sp.judge[key]:null;
        // 大きさの切り替え: いま見えている大きさから(前が空なら判定の無いときの大きさから)
        let cur=sp?sp.baseFs:26;if(prev){cur=prev.fs;if(prev.sizeT&&t-L.fsAt<prev.sizeT.ms)cur=L.fsFrom+(prev.fs-L.fsFrom)*prev.sizeT.ease(Math.max(0,(t-L.fsAt)/prev.sizeT.ms));}
        if(next){L.fsFrom=cur;L.fsAt=t;}L.key=key;}
      L.small=small||'';L.smallKind=kind||'';
    },
    pop(sky){if(ink()){RHYTHM_HUD_INK.pop(sky);return;}(sky?st.sky:st.ground).popAt=nowMs();},
    combo(el,value,tier){if(ink()){RHYTHM_HUD_INK.combo(Number(value)||0,Number(tier)||0);return;}const C=st.combo;if(C.el!==el){C.el=el;dirty=true;}const v=Number(value)||0,n=v?String(v).length:0;if(n!==C.digits){C.digits=n;dirty=true;}C.value=v;
      const tr=Number(tier)||0;if(tr!==C.tier){C.prevTier=C.tier;C.tier=tr;C.tierAt=nowMs();dirty=true;}},
    comboPop(){if(ink()){RHYTHM_HUD_INK.comboPop();return;}st.combo.popAt=nowMs();},
    tick(weak){if(ink()){RHYTHM_HUD_INK.tick(weak);return;}const C=st.combo;C.tickAt=nowMs();C.tickWeak=!!weak;},
    // layer: 'under' … ノーツより先(真ん中のコンボ。前の描き方でもノーツの下)/ 'over' … ノーツの後(判定の字・端のコンボ)
    // haloBack … 判定の字の光だけを、ノーツより先に描く(見やすい視点)
    draw(frameNowMs,layer,rect,haloBack=false){
      if(ink()){if(layer==='under')RHYTHM_HUD_INK.step();return;}
      if(!active||!sp||!rect)return;
      if(typeof RHYTHM_STAGE_CANVAS!=='undefined'&&!RHYTHM_STAGE_CANVAS.on){const lost=onLost;deactivate();if(lost)try{lost();}catch(e){}return;}
      const renderer=typeof RHYTHM_CANVAS_RENDERER!=='undefined'?RHYTHM_CANVAS_RENDERER:null,stage=renderer&&typeof renderer.stageCtx==='function'?renderer.stageCtx():null;
      if(!stage||!stage.ctx)return;
      if(dirty||rect!==lastRect)measure(rect);
      const ctx=stage.ctx,dpr=stage.dpr,t=Math.max(Number(frameNowMs)||0,0);
      ctx.save();
      try{
        const C=st.combo;
        if(layer==='under'){if(C.anchor&&C.anchor.center)drawCombo(ctx,dpr,t);if(haloBack){drawJudgment(ctx,dpr,st.ground,t,1);drawJudgment(ctx,dpr,st.sky,t,1);}}
        else{if(C.anchor&&!C.anchor.center)drawCombo(ctx,dpr,t);const part=haloBack?2:0;drawJudgment(ctx,dpr,st.ground,t,part);drawJudgment(ctx,dpr,st.sky,t,part);stepEarly();}
      }finally{ctx.globalAlpha=1;ctx.restore();}
    },
    debug(){const cs=sp&&sp.combo[st.combo.tier];return {spec:cs?{stroke:cs.stroke,strokeColor:cs.strokeColor,lin:!!cs.lin,adv:cs.adv,scale:cs.scale,raw:cs.raw,ox:cs.ox,oy:cs.oy,margin:cs.margin,fs:cs.fs,base:cs.base,pop:!!cs.pop,pulse:!!cs.pulse}:null,active,why,drawn,ground:st.ground.key.split('|')[0],sky:st.sky.key.split('|')[0],combo:st.combo.value,tier:st.combo.tier,anchors:{ground:st.ground.anchor,sky:st.sky.anchor,combo:st.combo.anchor}};},
  };
})();
if(typeof window!=='undefined')window.RHYTHM_STAGE_HUD_DEBUG=()=>RHYTHM_STAGE_HUD.debug();

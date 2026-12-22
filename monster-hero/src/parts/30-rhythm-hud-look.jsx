// ===== 演奏中の表示の作り直し(試作・2026-12-22 社長「コンボ数だとかライフだとか残り時間とかそういうのと含めて全部改良して」) =====
// 資料: docs/progress/beat/hud-look-2026-12-22/README.md(いま出ている物の一覧・3つの案・重さ)
//
// ・印 mh_rhythm_hud_look_v1('1'=刃 / '2'=月の輪 / '3'=道のふち)。既定は切。立体の舞台(30-rhythm-stage3d.jsx)とは別に入/切できる
// ・判定・点・ライフの決め方・設定の効き方には触れない。中身を書く所(30-rhythm-play.jsx)は今のままで、置き場所と見た目だけを替える
// ・判定の字とコンボの数は、この CSS から板(RHYTHM_STAGE_HUD)が焼く。DOM へは書かないので、重さは今と同じ道を通る
// ・動かすのは transform と opacity だけ。演奏中に出し入れする物を足さない
const RHYTHM_HUD_LOOK_KEY='mh_rhythm_hud_look_v1';
const RHYTHM_HUD_LOOKS=Object.freeze([['1','刃'],['2','月の輪'],['3','道のふち']]);
const rhythmHudLookPreference=()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(RHYTHM_HUD_LOOK_KEY):null;return RHYTHM_HUD_LOOKS.some(([id])=>id===v)?v:'';}catch(e){return '';}};
const rhythmHudLookSetPreference=value=>{const next=RHYTHM_HUD_LOOKS.some(([id])=>id===value)?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_HUD_LOOK_KEY,next);else localStorage.removeItem(RHYTHM_HUD_LOOK_KEY);}}catch(e){}return next;};
// 曲の残りがこれだけになったら、時間を強く見せる
const RHYTHM_HUD_LOOK_LAST_MS=15000;
const RHYTHM_HUD_LOOK_CSS=(()=>{
  const M='main[data-rhythm-hud-look]',one='main[data-rhythm-hud-look="1"]',two='main[data-rhythm-hud-look="2"]',three='main[data-rhythm-hud-look="3"]',X='!important';
  const J=(sel,name,img,size,rim)=>`${sel} [data-rhythm-judgment-text][data-judgment="${name}"]{background-image:${img}${X};background-size:100% 100%${X};font-size:${size}px;filter:${rim}${X};animation:none}`;
  // 字の外側の固いふち(にじむ光を使わず、4方向のべた影で縁取る)
  const rim=(c,w=2,drop=3)=>`drop-shadow(${w}px 0 0 ${c}) drop-shadow(-${w}px 0 0 ${c}) drop-shadow(0 ${w}px 0 ${c}) drop-shadow(0 -${w}px 0 ${c}) drop-shadow(0 ${drop}px 0 rgba(3,4,20,.9))`;
  const cut=(a,b,c)=>`linear-gradient(176deg,${a} 0%,${a} 46%,${b} 47%,${c} 100%)`;
  return `
${M}{--hl-ink:#050417;--hl-a:#67e8f9;--hl-b:#f9a8d4;--hl-gold:#ffe2a3;--hl-top:calc(var(--mh-sa-top, 0px) + 8px)}
${M} header[data-rhythm-hud]{text-shadow:0 2px 0 rgba(5,4,23,.85)${X}}
/* 曲の進み: 画面のいちばん上の細い線。残りの時間は右の列へ */
${M} [data-rhythm-song-clock]{left:0${X};right:0${X};top:0${X};width:auto${X};height:0;visibility:visible${X}}
${M} [data-rhythm-song-clock]>div:first-child{position:static}
${M} [data-rhythm-song-clock]>div:first-child>div{position:absolute;left:0;right:0;top:var(--mh-sa-top,0px);width:auto;height:4px;border:0;border-radius:0;background:rgba(5,4,23,.7)}
${M} [data-rhythm-song-clock]>div:first-child>div>i{border-radius:0;background:linear-gradient(90deg,var(--hl-a),var(--hl-b));will-change:transform}
${M} [data-rhythm-song-time]{position:absolute;right:calc(68px + var(--mh-sa-right,0px));top:calc(var(--hl-top) + 37px);font-size:13px;letter-spacing:.01em;color:#dfe5ff}
${M}[data-rhythm-hud-last] [data-rhythm-song-time]{color:var(--hl-gold);animation:mhHudLast 1s ease-in-out infinite}
@keyframes mhHudLast{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}
/* サビ: 進みの線が太くなり、点の色が月の金になる */
${M} [data-rhythm-song-clock]>div:first-child>div>i{transition:none}
${M}[data-rhythm-hud-high] [data-rhythm-score]{color:var(--hl-gold)}
${one}[data-rhythm-hud-high] [data-rhythm-song-clock]>div:first-child>div,${two}[data-rhythm-hud-high] [data-rhythm-song-clock]>div:first-child>div{height:7px}
/* ライフが減った瞬間・少ないとき(にじむ赤い光はやめ、色と動きで見せる) */
${M} [data-rhythm-life][data-life-state] [data-rhythm-life-track]{box-shadow:none${X}}
${M} [data-rhythm-life][data-rhythm-life-hit="1"] [data-rhythm-life-value]{animation:mhHudHurt 320ms ease-out 1}
@keyframes mhHudHurt{0%{transform:scale(1.3);opacity:1}30%{opacity:.35}60%{opacity:1}100%{transform:scale(1);opacity:1}}
${M} [data-rhythm-life][data-life-state="caution"] [data-rhythm-life-value]{color:#ffd970}
${M} [data-rhythm-life][data-life-state="danger"] [data-rhythm-life-value],${M} [data-rhythm-life][data-life-state="down"] [data-rhythm-life-value]{color:#ff8a9c}
/* ラッキーゲージ・自己ベスト比・遊び方の印は、左の列の下に静かに */
${M} [data-rhythm-luck]{position:absolute;left:calc(12px + var(--mh-sa-left,0px));top:calc(var(--hl-top) + 62px)}
${M} [data-rhythm-luck]>span:first-child{width:9px;height:9px;overflow:hidden;color:transparent;font-size:0;background:#a3e635;transform:rotate(45deg) scale(.8);border-radius:2px}
${M} [data-rhythm-luck]>div{width:38px;height:4px;border:0;border-radius:0;background:rgba(5,4,23,.75)}
${M} [data-rhythm-luck] [data-rhythm-luck-gauge]{border-radius:0;background:#a3e635}
${M} [data-rhythm-luck][data-rush="1"] [data-rhythm-luck-gauge]{background:#fde047}
${M} [data-rhythm-pace]{position:absolute;left:calc(12px + var(--mh-sa-left,0px));top:calc(var(--hl-top) + 78px)}
${M} [data-rhythm-play-mode]{position:absolute;left:calc(12px + var(--mh-sa-left,0px));top:calc(var(--hl-top) + 94px)}
/* 一時停止: 丸い札をやめて、2本の線だけ(押せる広さ 44px は同じ) */
${M} [data-rhythm-pause]{border:0;background:none;box-shadow:none;color:transparent;font-size:0;position:relative}
${M} [data-rhythm-pause]::before{content:"";width:16px;height:18px;border:solid #fff;border-width:0 5px}
${M} [data-rhythm-hud-row2]>span:first-child{border-radius:2px;box-shadow:none;font-size:11px;padding:3px 7px}
${M} [data-rhythm-life-value]{color:#fff}
${M} [data-rhythm-life-heart]{text-shadow:0 2px 0 rgba(5,4,23,.9)${X}}
/* 「S RANK!」は点・難易度に重ねず、ラッキーゲージの下へ */
${M} [data-rhythm-rank-pop]{left:0${X};top:calc(100% + 54px)${X};background:#050417${X};border-radius:3px${X}}
${M} [data-rhythm-rank-ring]{box-shadow:none${X}}
/* 判定の字は、道の真ん中へ。今の画面は大きさ(scale)が中央寄せの移動にも掛かり、既定の「標準」で画面の約9%右へずれている */
${M} [data-rhythm-judgment-display]{left:6%${X};transform:none${X}}
/* 判定: にじむ光をやめて、固いふちと2色の切り返し */
${J(M,'MISS','linear-gradient(180deg,#b8c1d6,#7f8aa6)',24,rim('#0a0c1f',1.5,2))}
${J(M,'BAD',cut('#eaf4ff','#8fbcff','#5b8def'),25,rim('#0a1030',2))}
${J(M,'GOOD',cut('#fbffe6','#c8f04a','#86c51a'),27,rim('#12230a',2))}
${J(M,'GREAT',cut('#fff3ee','#ff8d74','#e23b3b'),29,rim('#2c0712',2))}
${J(M,'EXCELLENT',cut('#fff5ff','#f48cf0','#b13bd6'),31,rim('#26083a',2))}
${J(M,'MARVELOUS',cut('#fffdf2','#ffd86b','#f0a12b'),34,rim('#33170a',2))}
${M} [data-rhythm-judgment-text][data-judgment="MARVELOUS"][data-judgment-precise="1"]{background-image:linear-gradient(96deg,#ff9db0 0%,#ffe08a 26%,#b8f5a0 46%,#8be9ff 66%,#d3b4ff 86%,#ffb0e4 100%)${X};background-size:100% 100%;font-size:37px;letter-spacing:.02em;filter:${rim('#1a0b3d',2.5)}${X};animation:none}
/* ラッキーラッシュの字: 道の幅に収め、コンボと重ねない。色は1色 */
${M} [data-rhythm-lucky-banner]{top:15.5%}
${M} [data-rhythm-lucky-banner] b{background:none;color:#fde047;font-size:15px;letter-spacing:.02em;text-shadow:0 2px 0 #050417,2px 0 0 #050417,-2px 0 0 #050417,0 -1px 0 #050417}
${M} [data-rhythm-lucky-banner][data-kind="rush"] b{font-size:18px;text-shadow:0 2px 0 #050417,2px 0 0 #050417,-2px 0 0 #050417,0 -1px 0 #050417}
/* コンボの節目の大きな字: 道の真ん中をふさがないよう、上へ寄せて小さく */
${M} [data-rhythm-combo-milestone]{top:27%}
${M} [data-rhythm-combo-label]{font-weight:900}

/* ───── 案1「刃」: 斜めに切った太い数字。ライフは10コマの刃 ───── */
${one} [data-rhythm-hud-left]>div{display:grid;grid-template-columns:auto 1fr;column-gap:4px;row-gap:5px;align-items:center}
${one} [data-rhythm-hud-left]>div>div:first-child{display:contents}
${one} [data-rhythm-score]{grid-column:1/3;grid-row:1;font-size:clamp(20px,7.2cqw,29px)${X};font-style:italic;letter-spacing:-.045em;line-height:1.02${X};text-shadow:0 2px 0 #050417,2px 3px 0 rgba(103,232,249,.38)${X}}
${one} [data-rhythm-rank-badge]{grid-column:1;grid-row:2;width:30px;height:23px;border:0;border-radius:0;background:currentColor;box-shadow:none${X};clip-path:polygon(22% 0,100% 0,78% 100%,0 100%)}
${one} [data-rhythm-rank]{color:#0a0820;font-size:17px;font-style:italic}
${one} [data-rhythm-hud-row2]{grid-column:2;grid-row:2;margin-top:0;max-width:none}
${one} [data-rhythm-hud-row2]>span:first-child{clip-path:polygon(10% 0,100% 0,90% 100%,0 100%);padding:4px 8px}
${one} [data-rhythm-life]{display:grid;grid-template-columns:auto auto;justify-content:end;justify-items:end;row-gap:3px;column-gap:5px;transform-origin:right top}
${one} [data-rhythm-life-value]{grid-column:2;grid-row:1;font-size:calc(15px*(1 + (var(--mh-life-scale,1) - 1)*.5))${X};font-style:italic}
${one} [data-rhythm-life-heart]{grid-column:1;grid-row:1;font-size:13px${X}}
${one} [data-rhythm-life-track]{grid-column:1/3;grid-row:2;width:min(31cqw,calc(84px*var(--mh-life-scale,1)))${X};max-width:31cqw${X};height:calc(9px*var(--mh-life-scale,1))${X};border:0;border-radius:0;background:rgba(5,4,23,.82);transform:skewX(-24deg)}
${one} [data-rhythm-life-bar]{border-radius:0;clip-path:inset(0 calc((1 - var(--mh-life-ratio,1))*100%) 0 0)${X}}
${one} [data-rhythm-life]:not([data-life-state="down"]) [data-rhythm-life-track]::after{border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),#050417 calc(10% - 2px) 10%)}
${one} [data-rhythm-combo]{font-style:italic;letter-spacing:-.03em;-webkit-text-stroke:3px #050417}
${one} [data-combo-pos="AUTO"]:not([data-combo-wide="1"]){top:max(12.5%,calc(var(--hl-top) + 88px));right:6%}
${one} [data-combo-pos="AUTO"]:not([data-combo-wide="1"]) [data-rhythm-combo]{font-size:calc(min(40px,10.4vw)*var(--mh-combo-size,1))}
${one} [data-rhythm-combo-label]{font-style:italic;letter-spacing:.2em;font-size:12px}
${one} [data-rhythm-judgment-text]{font-style:italic;letter-spacing:.01em}

/* ───── 案2「月の輪」: 一時停止のまわりの輪がライフ。コンボは道の真ん中、ノーツの後ろに大きく ───── */
${two} [data-rhythm-hud-left]>div>div:first-child{align-items:center;gap:8px}
${two} [data-rhythm-rank-badge]{width:42px;height:42px;border:0;background:radial-gradient(circle,rgba(9,7,34,.92) 0 57%,transparent 58%),conic-gradient(from 215deg,currentColor 0 290deg,rgba(255,255,255,.14) 290deg);box-shadow:none${X}}
${two} [data-rhythm-rank]{font-size:20px}
${two} [data-rhythm-score]{font-size:clamp(17px,5.6cqw,23px)${X};letter-spacing:-.02em;font-weight:800${X}}
${two} [data-rhythm-hud-row2]{margin-top:5px}
${two} [data-rhythm-hud-right]>div:first-child{position:relative;width:64px;height:64px;display:block}
${two} [data-rhythm-life]{position:absolute;inset:0;display:block${X}}
${two} [data-rhythm-life-track]{position:absolute;inset:0;width:64px${X};height:64px${X};max-width:none${X};border:0;border-radius:50%;box-shadow:none;background:none;overflow:visible}
${two} [data-rhythm-life-track]::before{content:""${X};position:absolute;inset:0;border-radius:50%;background:conic-gradient(rgba(5,4,23,.8) 0 360deg);-webkit-mask:radial-gradient(circle,transparent 24px,#000 25px);mask:radial-gradient(circle,transparent 24px,#000 25px)}
${two} [data-rhythm-life-bar]{inset:0;width:auto${X};border-radius:50%;clip-path:none${X};transition:none${X};background:none${X}}
${two} [data-rhythm-life-bar]::before{content:"";position:absolute;inset:1px;border-radius:50%;background:conic-gradient(var(--hl-life,#5eead4) calc(var(--mh-life-ratio,1)*360deg),transparent 0);-webkit-mask:radial-gradient(circle,transparent 24px,#000 25px);mask:radial-gradient(circle,transparent 24px,#000 25px)}
${two} [data-life-state="caution"]{--hl-life:#fbbf24}${two} [data-life-state="danger"],${two} [data-life-state="down"]{--hl-life:#fb4b6b}
${two} [data-rhythm-life]:not([data-life-state="down"]) [data-rhythm-life-track]::after{content:none}
${two} [data-rhythm-life-heart]{display:none}
${two} [data-rhythm-life-value]{position:absolute;left:0;right:0;text-align:center;top:67px;font-size:14px${X}}
${two} [data-rhythm-life-damage]{left:auto${X};top:4px${X};right:70px${X};font-size:15px;margin-top:16px}
${two} [data-rhythm-pause]{position:absolute;left:10px;top:10px;margin:0;width:44px;height:44px}
${two} [data-rhythm-pause]::before{width:13px;height:15px;border-width:0 4px}
${two} [data-rhythm-song-time]{right:calc(86px + var(--mh-sa-right,0px));top:calc(var(--hl-top) + 2px);font-size:12px}
${two} [data-combo-pos="AUTO"]:not([data-combo-wide="1"]){left:50%;right:auto;top:43%;transform:translateX(-50%);opacity:calc(.78*var(--mh-combo-opacity,1))}
${two} [data-combo-pos="AUTO"]:not([data-combo-wide="1"]) [data-rhythm-combo]{font-size:calc(min(64px,16.5vw)*var(--mh-combo-size,1));transform-origin:center center}
${two} [data-rhythm-combo]{font-weight:800;letter-spacing:-.02em;-webkit-text-stroke:1.5px rgba(5,4,23,.7)}
${two} [data-rhythm-combo-label]{letter-spacing:.5em;text-indent:.5em}
${two} [data-rhythm-combo-label]::after{content:none}

/* ───── 案3「道のふち」: ライフは道の右ふち・曲の進みは左ふち。上には点だけ ───── */
${three} [data-rhythm-hud-left]>div>div:first-child{align-items:flex-end;gap:6px}
${three} [data-rhythm-rank-badge]{width:auto;height:auto;border:0;background:none;box-shadow:none${X}}
${three} [data-rhythm-rank]{font-size:34px;line-height:.86;-webkit-text-stroke:4px #050417;paint-order:stroke fill}
${three} [data-rhythm-score]{font-size:clamp(17px,5.8cqw,24px)${X};letter-spacing:-.03em}
${three} [data-rhythm-hud-row2]{margin-top:7px}
${three} [data-rhythm-song-clock]>div:first-child>div{left:0;top:0;right:auto;width:400px;height:6px;margin-top:-3px;transform-origin:0 50%;will-change:transform;background:rgba(5,4,23,.8);box-shadow:0 0 0 1px rgba(255,255,255,.16)}
${three} [data-rhythm-song-clock]>div:first-child>div>i{background:var(--hl-a)}
${three} [data-rhythm-hud-right]>div:first-child,${three} [data-rhythm-hud-right],${three} [data-rhythm-life]{position:static}
/* 揺れ・点滅(transform)を箱に掛けると、帯の置き場所の基準が変わってしまう。案3では数字だけを動かす */
${three} [data-rhythm-life]{will-change:auto${X};animation:none${X};transform:none${X}}
${three} [data-rhythm-life-track]{position:absolute;left:0;top:0;width:400px${X};max-width:none${X};height:8px${X};margin-top:-4px;border:0;border-radius:0;transform-origin:0 50%;will-change:transform;background:rgba(5,4,23,.82);box-shadow:0 0 0 1px rgba(255,255,255,.2)}
${three} [data-rhythm-life-bar]{border-radius:0;clip-path:inset(0 calc((1 - var(--mh-life-ratio,1))*100%) 0 0)${X}}
${three} [data-rhythm-life]:not([data-life-state="down"]) [data-rhythm-life-track]::after{border-radius:0;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 2px),#050417 calc(10% - 2px) 10%)}
${three} [data-rhythm-life-heart]{font-size:15px${X}}
${three} [data-rhythm-life-value]{font-size:17px${X}}
${three} [data-rhythm-pause]{margin-top:5px}
${three} [data-rhythm-life-damage]{left:auto${X};top:calc(var(--hl-top) + 4px)${X};right:calc(92px + var(--mh-sa-right,0px))${X};font-size:15px}
${three} [data-combo-pos="AUTO"]:not([data-combo-wide="1"]){top:max(13%,calc(var(--hl-top) + 84px));right:6%}
${three} [data-combo-pos="AUTO"]:not([data-combo-wide="1"]) [data-rhythm-combo]{font-size:calc(min(42px,11vw)*var(--mh-combo-size,1));}
${three} [data-rhythm-combo]{-webkit-text-stroke:5px #050417;letter-spacing:-.04em}
${three} [data-rhythm-combo-label]{letter-spacing:.12em;font-size:12px}
${three} [data-rhythm-combo-label]::after{content:none}
/* 虹の段は、ふちが字の上に重なって描かれるので細くする */
${M} [data-rhythm-combo][data-combo-tier="7"]{-webkit-text-stroke:1.5px rgba(5,4,23,.85);filter:drop-shadow(0 3px 0 #050417)${X};background-size:100% 100%${X};animation:none}
@media (prefers-reduced-motion:reduce){${M}[data-rhythm-hud-last] [data-rhythm-song-time]{animation:none}}
`;})();
// 案3のふちの帯を、道のふちに合わせて動かす。月蝕のカメラ(ずれ・奥行き・傾き)が動いても道から離れないよう、演奏の1コマごとに呼ぶ。
// 書くのは2本の帯の transform だけ(0.3px より小さい動きは書かない)。使っていないときは何もしない
const RHYTHM_HUD_RIM=(()=>{
  const BASE=400;let bars=null,geo=null;
  return {
    set(next,g){bars=next;geo=g;},
    get on(){return !!bars;},
    draw(projection,slope){
      if(!bars||!geo)return;
      for(const b of bars){
        const p=b.p||(b.p={x:0,r:0,y:0}),e=[];
        for(const [x,y] of b.ends){p.x=p.r=x;p.y=y;if(projection)projection.row(p,'x','r','y',y);e.push(p.x+geo.dx,p.y+(slope||0)*(p.x-geo.w/2)+geo.dy);}
        const l=b.last;if(l&&Math.abs(l[0]-e[0])+Math.abs(l[1]-e[1])+Math.abs(l[2]-e[2])+Math.abs(l[3]-e[3])<.3)continue;b.last=e;
        const vx=e[2]-e[0],vy=e[3]-e[1];b.el.style.transform=`translate(${e[0].toFixed(1)}px,${e[1].toFixed(1)}px) rotate(${Math.atan2(vy,vx).toFixed(4)}rad) scaleX(${(Math.hypot(vx,vy)/BASE).toFixed(4)})`;
      }
    },
  };
})();
// 演奏画面の中に1つ置く。残りの時間を見るのは0.5秒ごと
const RhythmHudLook=({look,endMs,roadFactor,isLandscape,skyChart})=>{
  const ref=useRef(null);
  useEffect(()=>{
    const root=ref.current&&ref.current.closest('main');if(!root||look!=='3')return undefined;
    const measure=()=>{
      const area=root.querySelector('[data-rhythm-play-area]'),life=root.querySelector('[data-rhythm-life-track]'),time=root.querySelector('[data-rhythm-song-clock]>div:first-child>div');if(!area||!life||!time)return;
      const a=RHYTHM_VIEW_ROTATION.rectOf(area),m=RHYTHM_VIEW_ROTATION.rectOf(root);if(!(a.width>0&&a.height>0))return;
      // 手前(判定線の側)から奥へ伸びる。減ると奥から消えて、目の近くが最後まで残る
      // 空中のある譜面では、道の外側も空中のノーツが通る。ノーツを隠さないよう、空中の判定線より下だけに置く
      const line=RHYTHM_JUDGMENT_LINE_Y.ratio,near=line-.015,far=skyChart?Math.min(near-.08,line-rhythmSkyLiftRatio(line)+.03):isLandscape?.30:.24;
      const ends=side=>[near,far].map(y=>[a.width*rhythmProjectBoundary(side<0?0:RHYTHM_LANE_COUNT,y)+side*(3+5*y),a.height*y]);
      RHYTHM_HUD_RIM.set([{el:time,ends:ends(-1)},{el:life,ends:ends(1)}],{w:a.width,dx:a.left-m.left,dy:a.top-m.top});RHYTHM_HUD_RIM.draw(null,0);
    };
    measure();const later=setTimeout(measure,400);window.addEventListener('resize',measure);
    return()=>{clearTimeout(later);window.removeEventListener('resize',measure);RHYTHM_HUD_RIM.set(null,null);};
  },[look,roadFactor,isLandscape,skyChart]);
  useEffect(()=>{
    const root=ref.current&&ref.current.closest('main');if(!root)return undefined;let on=false,high=false;const climax=root.querySelector('[data-rhythm-climax]');
    const id=setInterval(()=>{const left=Number(endMs)-RHYTHM_PLAY_WATCH.timeMs,next=Number.isFinite(left)&&left>0&&left<=RHYTHM_HUD_LOOK_LAST_MS;
      if(next!==on){on=next;if(on)root.setAttribute('data-rhythm-hud-last','1');else root.removeAttribute('data-rhythm-hud-last');}
      const up=!!climax&&climax.isConnected&&climax.dataset.on==='1';if(up!==high){high=up;if(high)root.setAttribute('data-rhythm-hud-high','1');else root.removeAttribute('data-rhythm-hud-high');}},500);
    return()=>{clearInterval(id);root.removeAttribute('data-rhythm-hud-last');root.removeAttribute('data-rhythm-hud-high');};
  },[endMs]);
  return <style ref={ref} data-rhythm-hud-look-style>{RHYTHM_HUD_LOOK_CSS}</style>;
};

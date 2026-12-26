// ===== 演奏中の表示「刃」(2026-12-22 社長の選択 r1222-082「案1 刃」・「残り時間とかスコアとか…ジャケットの出し方とかますもんとかも」) =====
// 資料: docs/progress/beat/hud-blade-2026-12-22/README.md
//
// ・始まり(画面が斜めに切れて舞台が現れる)→ 演奏中(左右の刀)→ 節目 を、同じ「切れ」でつなぐ。曲の終わりは表示が引っ込むだけで、演出は RhythmCelebrateFx の側が持つ
// ・ジャケットは「吊り画面」・マスモンは「四隅で構える」(12/22 社長の選択。止め絵の2案ずつから)
// ・公開の印 RHYTHM_HUD_LOOK_RELEASE(17-release-changelog-login-missions.jsx。false の間は、いまの表示が既定)。端末の印 mh_rhythm_hud_look_v1('1'=刃・'0'=前の表示。デバッグ画面)が優先。道の背景(月蝕など)とは関係なく効く
// ・判定・点・ライフの決め方・設定の効き方には触れない。中身を書く所(30-rhythm-play.jsx)は今のままで、置き場所と見た目だけを替える
// ・置き場所の決めごと: 表示は道の外だけ。幅は道のふち(上ほど真ん中へ寄る斜めの線)から決める。見張り: tools/mode/rhythm-hud-look-shots.js
// ・重さの決めごと: 押すたびに変わる物は、上の帯の中で塗り直すだけにする(層を足さない)。その字は大きさを決めた箱(contain:strict)に入れ、並べ直しを起こさない。
//   演奏中に変えるのは transform と opacity と切り抜きだけ(left・width・字の大きさは変えない)。判定の字とコンボは専用の小さな板(RHYTHM_HUD_INK)へ先に焼いた字を写し、
//   弾むのは板ごと動かすだけ。演奏中に部品を出し入れしない。にじむ影(ぼかし)は使わない
const RHYTHM_HUD_LOOK_KEY='mh_rhythm_hud_look_v1';
const rhythmHudLookPreference=()=>{try{const v=typeof localStorage!=='undefined'?localStorage.getItem(RHYTHM_HUD_LOOK_KEY):null;return v==='0'||/^1/.test(String(v||''))?v[0]:'';}catch(e){return '';}};
const rhythmHudLookSetPreference=value=>{const next=value==='1'||value==='0'?value:'';
  try{if(typeof localStorage!=='undefined'){if(next)localStorage.setItem(RHYTHM_HUD_LOOK_KEY,next);else localStorage.removeItem(RHYTHM_HUD_LOOK_KEY);}}catch(e){}return next;};
const RHYTHM_HUD_LOOK=Object.freeze({id:'1'});
const rhythmHudLookNow=()=>(rhythmHudLookPreference()||(RHYTHM_HUD_LOOK_RELEASE?'1':'0'))==='1'?RHYTHM_HUD_LOOK:null;
// 100コンボごとに、数と下の字が一緒にふくらむ動き(縦だけ。横は置き場所を transform:none で決めているので、数だけが弾む)
// 道に入らない所までしかふくらませない(目立たせる役は、横切る白い刃)。ふくらんでいる間は、数の弾みを止める(RHYTHM_HUD_INK.hold。重なると道に入る)
const RHYTHM_HUD_LOOK_MILESTONE_MS=820;
const rhythmHudLookMilestone=root=>{const r=RHYTHM_VIEW_ROTATION.rectOf(root),k=r.width<360?1:r.height<700?1.06:1.1;return [{transform:'scale(1)'},{transform:`scale(${k})`,offset:.14},{transform:`scale(${(1+(k-1)*.75).toFixed(3)})`,offset:.6},{transform:'scale(1)'}];};
// 曲の残りがこれだけになったら、時間を強く見せる
const RHYTHM_HUD_LOOK_LAST_MS=15000;
// ランクの色(RHYTHM_RANK_COLORS の Tailwind の色と同じ値)と、難易度の札の色(始まりの幕の色 RHYTHM_SONG_INTRO_DIFFICULTY_COLORS。HELL だけ、暗い地で沈まない赤にする。SINGULARITY は黒い札に金の字)
const RHYTHM_HUD_LOOK_RANK_HEX=Object.freeze({G:'#94a3b8',F:'#d8b4fe',E:'#67e8f9',D:'#5eead4',C:'#86efac',B:'#f9a8d4',A:'#f87171',S:'#facc15',SS:'#fef08a',M:'#f0abfc',MF:'#fdba74'});
const RHYTHM_HUD_LOOK_DIFF_HEX=Object.freeze({EASY:'#059669',NORMAL:'#0284c7',HARD:'#d97706',EXPERT:'#e11d48',MASTER:'#a21caf',HELL:'#b3122f',SINGULARITY:'#0b0714'});
// マスモンの足もとの色(枠の順)
const RHYTHM_HUD_LOOK_MON_COLORS=Object.freeze(['#ff9ecb','#ffd23f','#8fe3ff','#b79bff']);

// 道が大きく動く段(SINGULARITY)のコンボ数の大きさ。大きいままだと、道のふち・空中の判定ライン・奥のノーツを隠す(r1223-181・r1223-187)
const RHYTHM_HUD_LOOK_WILD_COMBO=.62;
// 道のふち(画面の左端から道まで。幅に対する割合)。空中のある譜面では、空中の面のふちのほうが外にある。表示はこの外だけに置く
const rhythmHudLookEdge=(y,sky)=>{const line=RHYTHM_JUDGMENT_LINE_Y.ratio,at=v=>rhythmProjectBoundary(0,v),up=sky?line-RHYTHM_SKY_LIFT.ratio:0,v=Math.max(0,y);if(!sky||v>=up)return at(v);const top=at(0);return Math.min(at(v),top+(at(line)-top)*(v/up));};
// 上端 y0 から下端 y1 までの間で、いちばん狭い所(空中の面は、空中の線の所がいちばん外)
const rhythmHudLookEdgeIn=(y0,y1,sky)=>{const up=RHYTHM_JUDGMENT_LINE_Y.ratio-(sky?RHYTHM_SKY_LIFT.ratio:0);return sky&&y0<up&&y1>=up?Math.min(rhythmHudLookEdge(up-.0001,true),rhythmHudLookEdge(y1,true)):rhythmHudLookEdge(y1,sky);};
// 画面の端に置いた箱が、道にかからずに使える幅(px)。depth=箱の上から、いちばん下の字までの高さ
const rhythmHudLookRoom=(main,box,depth,left)=>{const area=main.querySelector('[data-rhythm-play-area]');if(!area)return 0;const R=el=>RHYTHM_VIEW_ROTATION.rectOf(el),a=R(area),b=R(box);if(!(a.width>0&&a.height>0))return 0;
  const edge=rhythmHudLookEdgeIn((b.top-a.top)/a.height,(b.top-a.top+depth)/a.height,!!main.querySelector('[data-rhythm-sky-judgment-display]'))*a.width,gap=left?b.left-a.left:a.left+a.width-(b.left+b.width);return Math.max(48,edge-gap-2);};

// ===== 判定の字とコンボの数を、専用の小さな板へ描く =====
// 前は、押すたびに字の縁取りと影を画面の部品(DOM)が計算し直すか、ノーツと同じ板(細かさ1.5〜2倍)に描いていた。
// ここでは画面の細かさいっぱい(3倍まで)で字を先に焼き、字が変わったときだけ写す。弾みは板ごとの transform なので、塗り直しが起きない。
const RHYTHM_HUD_INK=(()=>{
  // 大きさは設定「判定文字の大きさ」を掛ける前の px。面は上の明るい所と下の濃い所をはっきり分ける
  const WORDS=Object.freeze({
    MISS:[24,['#cdd5e6','#8d98b3'],'#0a0c1f'],BAD:[25,['#f1f7ff','#8fbcff','#5b8def'],'#0a1030'],GOOD:[27,['#fbffe6','#c8f04a','#86c51a'],'#12230a'],
    GREAT:[29,['#fff3ee','#ff8d74','#e23b3b'],'#2c0712'],EXCELLENT:[31,['#fff5ff','#f48cf0','#b13bd6'],'#26083a'],MARVELOUS:[34,['#fffdf2','#ffd86b','#f0a12b'],'#33170a'],
    'MARVELOUS|1':[37,null,'#1a0b3d'],
  });
  const W_W=340;   // 字を焼いておく紙の幅(板へは真ん中だけを写す)
  const RAINBOW=['#ff9db0','#ffe08a','#b8f5a0','#8be9ff','#d3b4ff','#ffb0e4'];
  // コンボの段の色(10・30・50・100・200・300・500 で上がる。段の決め方は rhythmComboTier のまま。いちばん上は虹色)
  const TIERS=[['#ffffff','#dfe8ff'],['#ffffff','#bfe6ff'],['#e9fdff','#7de3ff'],['#fffbe8','#ffe08a'],['#fff6d2','#ffd152'],['#fff0b8','#ffbd2e'],['#ffffff','#ffc07a'],null];
  // ★板は、画面の点(デバイスの画素)と1対1になる大きさ・場所に置く。縮めて見せる・小数の位置に置くと、毎コマ引き伸ばしの計算が要って重い(12/22 に測って約0.8ms/コマ)
  // 板は字がちょうど入る大きさ(毎コマ重ねる面積になる)。J_CY=字の真ん中が板の上から何 px か・J_UP=置き場所の箱の下から何 px か。
  // FAST/SLOW は字の下(SMALL_Y)。空中の字と、背の低い画面の地上の字は、字の横(beside。上や下に置くと判定線に触れる)
  const J_UP=44,J_CY=24,SMALL_Y=57,C_W=210,C_H=84;
  let active=false,opts=null,family='system-ui,sans-serif',words=new Map(),jk=.8,areaW=0,textW=250;
  const lane=beside=>({cv:null,key:null,small:null,kind:'',shown:false,beside}),widthOf=beside=>Math.min(W_W,Math.ceil((textW+18+(beside?96:0))/2)*2),st={ground:lane(false),sky:lane(true),combo:{cv:null,value:-1,tier:-1,fs:0,align:'right',room:0,cap:C_H*.74}};
  const density=k=>Math.max(1,Math.min(3,Number(typeof window!=='undefined'&&window.devicePixelRatio)||1))*k;
  const make=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};
  const face=(g,y,h,colors)=>{const lin=g.createLinearGradient(0,y,h*.07,y+h);
    lin.addColorStop(0,colors[0]);lin.addColorStop(.46,colors[0]);lin.addColorStop(.47,colors[1]);lin.addColorStop(1,colors[colors.length-1]);return lin;};
  const rainbow=(g,x,w)=>{const lin=g.createLinearGradient(x,0,x+w,0);RAINBOW.forEach((c,i)=>lin.addColorStop(i/(RAINBOW.length-1),c));return lin;};
  // 1つの字の並びを、ふち → 下の厚み → 面 の順に描く
  const stamp=(g,text,x,base,fs,fill,ink,rim,drop)=>{
    g.lineJoin='round';g.lineWidth=rim*2;g.strokeStyle=ink;g.fillStyle=ink;
    g.strokeText(text,x,base+drop);g.fillText(text,x,base+drop);g.strokeText(text,x,base);g.fillStyle=fill;g.fillText(text,x,base);
  };
  const word=key=>{
    const hit=words.get(key);if(hit)return hit;const spec=WORDS[key]||WORDS[key.split('|')[0]];if(!spec)return null;
    const d=density(jk),[fs,colors,ink]=spec,text=key.split('|')[0],c=make(W_W*d,(fs*1.5+12)*d),g=c.getContext('2d');
    g.setTransform(d,0,0,d,0,0);g.font=`italic 900 ${fs}px ${family}`;g.textAlign='center';g.textBaseline='alphabetic';
    const base=6+fs*1.02,w=g.measureText(text).width;
    stamp(g,text,W_W/2,base,fs,colors?face(g,base-fs*.76,fs*.8,colors):rainbow(g,W_W/2-w/2,w),ink,2.4,3);
    const made={c,w,cy:base-fs*.36,h:fs*1.5+12};words.set(key,made);return made;
  };
  const paintJudge=L=>{
    const cv=L.cv;if(!cv||!opts)return;const d=density(jk),J_W=widthOf(L.beside),J_H=L.beside?48:66,one=density(1);
    // 見える大きさ(CSS px)は整数。左右の真ん中に置いたとき小数にならないよう、幅は置き場所の幅と偶数・奇数をそろえる
    let cw=Math.ceil(J_W*jk);if((cw&1)!==(areaW&1))cw++;const ch=Math.ceil(J_H*jk),W=Math.round(cw*one),H=Math.round(ch*one);if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}
    const box=`${cw}|${ch}`;if(L.box!==box){L.box=box;cv.style.width=`${cw}px`;cv.style.height=`${ch}px`;cv.style.left=`${(areaW-cw)/2}px`;cv.style.bottom=`${Math.round(J_UP*jk-(ch-J_CY*jk))}px`;cv.style.transformOrigin=`50% ${(J_CY*jk).toFixed(1)}px`;}
    const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);const s=L.key?word(L.key):null;if(!s)return;
    const mid=W/2;g.drawImage(s.c,Math.round(mid-W_W/2*d),Math.round((J_CY-s.cy)*d));
    if(L.small){g.setTransform(d,0,0,d,mid-J_W/2*d,0);g.font=`italic 900 14px ${family}`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#050417';g.fillStyle=L.kind==='FAST'?'#7ff0ff':'#ff9bea';
      let x=J_W/2,y=SMALL_Y;if(L.beside){let half=g.measureText(L.small).width/2;const room=(J_W-s.w)/2-14;if(half*2>room){const k=Math.max(.7,room/half/2);g.font=`italic 900 ${(14*k).toFixed(1)}px ${family}`;half*=k;}x=Math.min(J_W/2+s.w/2+10+half,J_W-4-half);y=J_CY+3;}g.strokeText(L.small,x,y);g.fillText(L.small,x,y);}
  };
  const show=(L,on)=>{if(L.shown===on||!L.cv)return;L.shown=on;L.cv.style.opacity=on?'1':'0';};
  // ===== コンボの数字を焼く =====
  // 段が上がる・桁が増えると、0〜9 を新しい色と大きさで焼き直す(虹色は桁の位置で色が違うので40字)。届いた瞬間にまとめて焼くと、その1コマで止まる
  // (電話に近い遅さで、500コンボ 約25ms・1000コンボ 約30ms。2026-12-23 に測った)。だから、次に替わる分を、演奏の1コマに1字ずつ先に焼いておく(step)。
  // 持っているのは3つまで: いま使っている組・次の組・途切れて「1」に戻る時の組。ほかは大きさを0にして、その場で手放す
  const sets=new Map();let early=null,plan=true,ruler=null,bakedEarly=0,bakedLate=0;
  const drop=s=>{for(const c of s.cs)c.width=c.height=0;},clearSets=()=>{for(const s of sets.values())drop(s);sets.clear();if(early)drop(early.set);early=null;plan=true;};
  // step を呼ぶたびに1つだけ進める(その列の板を作る か 1字焼く)。全部焼けたら true。板は列ごとに分ける(虹色の4列を1枚で作ると、作るだけで1コマ重くなる)
  const digitJob=(key,tier,fs,d)=>{
    if(!ruler)ruler=make(1,1).getContext('2d');const font=`italic 900 ${fs}px ${family}`;ruler.font=font;
    const adv=ruler.measureText('0').width-fs*.035,cw=adv+fs*.34,ch=fs*1.24+8,rows=TIERS[tier]?1:4,base=4+fs*.92,cs=[];let n=0,g=null;
    return {key,set:{key,cs,adv,cw,ch,cy:base-fs*.36,rows,fs},step(){const r=Math.floor(n/10),i=n%10,x=cw*i+cw/2;
      if(!cs[r]){const c=cs[r]=make(cw*10*d,ch*d);g=c.getContext('2d');g.setTransform(d,0,0,d,0,0);g.font=font;g.textAlign='center';g.textBaseline='alphabetic';return false;}
      g.save();g.beginPath();g.rect(cw*i,0,cw,ch);g.clip();
      stamp(g,String(i),x,base,fs,TIERS[tier]?face(g,base-fs*.74,fs*.76,TIERS[tier]):rainbow(g,x-cw/2-adv*r,adv*4),'#050417',Math.max(2.2,fs*.062),Math.max(3,fs*.075));g.restore();return ++n>=rows*10;}};
  };
  // その数を出す時の組: 段・字の大きさ・桁
  const digitSpec=value=>{const C=st.combo,n=String(value).length,tier=Math.max(0,Math.min(7,value===C.value?C.tier:rhythmComboTier(value))),
    fs=Math.round(Math.min(C.fs*(opts.comboScaleOf?opts.comboScaleOf(tier):1),C.cap,(C.room||C_W-16)/(n*.63+.1))*2)/2,d=density(1);return {n,tier,fs,d,key:`${tier}|${fs}|${d}`};};
  const digitSet=({key,tier,fs,d})=>{
    let s=sets.get(key);if(s)return s;
    const job=early&&early.key===key?early:digitJob(key,tier,fs,d);do bakedLate++;while(!job.step());   // 間に合わなかった時は、残りをその場で焼く
    if(job===early)early=null;s=job.set;sets.set(key,s);return s;
  };
  // 次に組が替わる数(段の区切りか、桁の増える所)
  const nextChange=value=>{const now=digitSpec(value).key;for(const v of [...RHYTHM_COMBO_TIER_STEPS,1000,10000])if(v>value&&digitSpec(v).key!==now)return digitSpec(v);return null;};
  const step=()=>{
    if(!active||!opts||!st.combo.cv)return;
    if(early){bakedEarly++;if(early.step()){sets.set(early.key,early.set);early=null;}return;}
    if(!plan)return;const v=Math.max(0,st.combo.value),want=[v>0?digitSpec(v):null,digitSpec(1),nextChange(Math.max(1,v))].filter(Boolean);
    for(const [key,s] of sets)if(!want.some(w=>w.key===key)){drop(s);sets.delete(key);}
    const w=want.find(w=>!sets.has(w.key));if(w)early=digitJob(w.key,w.tier,w.fs,w.d);else plan=false;
  };
  const paintCombo=()=>{
    const C=st.combo,cv=C.cv;if(!cv||!(C.value>0)||!opts)return;const text=String(C.value),spec=digitSpec(C.value),{n,d}=spec,s=digitSet(spec);if(C.key!==spec.key){C.key=spec.key;plan=true;}
    const dh=Math.round(Math.min(C.fs,s.fs)),w0=Math.ceil(s.adv*n+(s.cw-s.adv)+8),w=C.align==='center'&&w0&1?w0+1:w0,h0=Math.ceil(s.fs*.9+14),h=(h0^dh)&1?h0+1:h0,W=Math.ceil(w*d),H=Math.ceil(h*d);
    if(C.dh!==dh){C.dh=dh;if(cv.parentElement)cv.parentElement.style.height=`${dh}px`;}
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;cv.style.width=`${w}px`;cv.style.height=`${h}px`;cv.style.marginTop=`${-h/2}px`;cv.style.marginLeft=C.align==='center'?`${-w/2}px`:'';}
    const g=cv.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);
    let x=(C.align==='right'?w-6-s.adv*n:C.align==='left'?6:w/2-s.adv*n/2)-(s.cw-s.adv)/2;
    for(let i=0;i<n;i++){const k=text.charCodeAt(i)-48,row=s.rows>1?i%s.rows:0;g.drawImage(s.cs[row],Math.round(s.cw*k*d),0,Math.round(s.cw*d),Math.round(s.ch*d),Math.round(x*d),Math.round((h/2-s.cy)*d),Math.round(s.cw*d),Math.round(s.ch*d));x+=s.adv;}
  };
  const bakeAll=()=>{let most=0;for(const id of ['MARVELOUS|1','MARVELOUS','EXCELLENT','GREAT','GOOD','BAD','MISS'])most=Math.max(most,word(id).w);textW=most;};
  const pop=(cv,frames,ms)=>{if(!cv||!opts||typeof cv.animate!=='function')return;try{if(cv._mhPop)cv._mhPop.cancel();cv._mhPop=cv.animate(frames,{duration:ms,easing:'cubic-bezier(.2,.8,.3,1)'});}catch(e){}};
  const CUT_IN=[{transform:'scale(1.3,.8)'},{transform:'scale(.97,1.06)',offset:.42},{transform:'scale(1)'}],countUp=k=>[{transform:`scale(${k})`},{transform:'scale(.98)',offset:.55},{transform:'scale(1)'}],COUNT_UP=countUp(1.22),COUNT_UP_WIDE=countUp(1.13);
  // コンボの数は、下のふち(影の下。CSS の transform-origin 92%)を止めて上へだけ弾む(下の「COMBO」「FULL COMBO」の字を隠さない)。横はすぐ上がライフの線なので小さめ
  const wide=()=>!!(opts&&opts.root&&opts.root.getAttribute('data-hl-wide'));
  let holdUntil=0;const mayPop=()=>!!(opts&&opts.comboPops)&&performance.now()>=holdUntil;
  return {
    get active(){return active;},
    // 横に FAST/SLOW を付けたときの板の幅(大きさの設定を掛ける前)
    judgeWidth(){return widthOf(true);},
    start(o){opts=o;words=new Map();clearSets();bakedEarly=bakedLate=0;try{family=getComputedStyle(o.root).fontFamily||family;}catch(e){}
      active=true;if(!areaW)jk=Number(o.judgeScale)||.8;bakeAll();
      for(const L of [st.ground,st.sky]){L.key=null;L.small=null;}},
    stop(){active=false;opts=null;words=new Map();clearSets();},
    // 毎コマ1回: 次に替わる数字を1字だけ先に焼く(30-rhythm-stage-canvas.jsx の draw から)。baked … 検査用: 先に焼いた字の数 / その場で焼いた字の数
    step,baked(){return {early:bakedEarly,late:bakedLate};},
    // ground・sky=FAST/SLOW を字の横に置くか。scale=字の大きさ(設定)。width=置き場所の幅
    place(ground,sky,scale,width){const w=Math.round(width)||0;if(st.ground.beside===ground&&st.sky.beside===sky&&jk===scale&&areaW===w)return;const bake=jk!==scale;st.ground.beside=ground;st.sky.beside=sky;jk=scale;areaW=w;if(opts&&bake){words=new Map();bakeAll();}for(const L of [st.ground,st.sky]){L.box='';if(L.key)paintJudge(L);}},
    // 板が画面に出た・外れた(部品から呼ぶ)
    judgeCanvas(sky,cv){const L=sky?st.sky:st.ground;L.cv=cv;L.key=null;L.small=null;L.shown=true;L.box='';if(cv)show(L,false);},
    comboCanvas(cv){const C=st.combo;C.cv=cv;C.value=-1;C.tier=-1;C.dh=0;C.key='';plan=true;if(cv){const b=cv.parentElement&&cv.parentElement.querySelector('[data-rhythm-combo]'),box=cv.closest('[data-rhythm-combo-box]'),pos=box?box.dataset.comboPos:'AUTO',main=cv.closest('main');C.fs=b?parseFloat(getComputedStyle(b).fontSize)||40:40;
      // 背の低い横画面(CSS の max-height:340px と同じ線)では、ライフの線から「COMBO」の字までが45pxしか無い。数がその間に収まる大きさまで
      C.cap=main&&main.getAttribute('data-hl-wide')&&main.clientHeight<=340?46:C_H*.74;
      C.align=pos==='CENTER'?'center':pos==='LEFT'?'left':'right';const z=main&&main.getAttribute('data-rhythm-view-wild')==='1'?RHYTHM_HUD_LOOK_WILD_COMBO:1;C.room=pos==='CENTER'||!main||!box?0:rhythmHudLookRoom(main,box,(C.fs*.5+Math.min(C.cap,C.fs*1.25)*.45+4)*z,pos==='LEFT')/z;}},
    judgment(sky,judgment,precise,small,kind){const L=sky?st.sky:st.ground,key=judgment?(precise&&judgment==='MARVELOUS'?`${judgment}|1`:judgment):'';
      if(!key){show(L,false);return;}
      if(L.key!==key||L.small!==small||L.kind!==kind){L.key=key;L.small=small;L.kind=kind;paintJudge(L);}
      show(L,true);},
    pop(sky){if(opts&&opts.judgePops)pop((sky?st.sky:st.ground).cv,CUT_IN,170);},
    combo(value,tier){const C=st.combo;if(C.value===value&&C.tier===tier)return;if(!(value>0))plan=true;C.value=value;C.tier=tier;paintCombo();},
    comboPop(){if(mayPop())pop(st.combo.cv,wide()?COUNT_UP_WIDE:COUNT_UP,150);},
    tick(weak){if(mayPop())pop(st.combo.cv,[{transform:'scale(1)'},{transform:`scale(${weak||wide()?1.08:1.16})`,offset:.25},{transform:'scale(1)'}],weak?160:240);},
    // 100コンボごとのふくらみの間、数の弾みを止める
    hold(ms){holdUntil=performance.now()+ms;},
    redraw(){const C=st.combo;if(C.cv){const v=C.value,t=C.tier;this.comboCanvas(C.cv);C.value=v;C.tier=t;paintCombo();}},
  };
})();

// 背の低い画面(iPhone SE など)では、空中の線と地上の線のあいだが狭く、2つの判定の字が重なる。そのときだけ、あいだを4つに分けて字を置き、地上の FAST/SLOW も字の横へ回す。
// 字の真ん中は、置き場所の箱の下から 44px(大きさの設定を掛ける前)
// 置き場所は、30-rhythm-play.jsx の決まり(空中のある譜面は線の38px 上・空中は線の64px 下 など)と同じ所を、整数の px で書き直す
const rhythmHudLookJudgeRoom=(root,scale)=>{const area=root.querySelector('[data-rhythm-play-area]'),ground=root.querySelector('[data-rhythm-judgment-display]'),sky=root.querySelector('[data-rhythm-sky-judgment-display]'),H=area?area.clientHeight:0,W=area?area.clientWidth:0;if(!(H>0&&W>0))return;
  // 判定線の高さは設定の値(--mh-judgment-line-bottom)から読む。RHYTHM_JUDGMENT_LINE_Y は、演奏の側が線を測ってから決まるので、ここではまだ前の曲の値のことがある
  const line=H*(parseFloat(getComputedStyle(area).getPropertyValue('--mh-judgment-line-bottom'))||12)/100,above=RHYTHM_HELL_SKY_TEXT.id==='above',lift=sky?RHYTHM_SKY_LIFT.ratio*H:0,room=above?0:lift,tight=room>0&&room<160*scale;   // 設定で空中の字を線の上に出しているときは、重ならない
  let k=scale,g=line+(sky?38:H*(/raise|both/.test(ground&&ground.dataset.rhythmJudgeTextPos||'')?.26:.18)),up=line+lift+(above?38:-64);
  // 横の画面では、地上の字を判定線の下(ノーツが来ない所)へ置く。線の上に置くと、叩く直前のノーツが字の後ろに隠れる(2026-12-24 r1223-214 社長の選択。縦は、線の下が親指で隠れるので今までどおり)。
  // 字の真ん中から上へ 19px・下へ 41px(FAST/SLOW を字の横へ回すと 22px)。ずれメーターを出しているときは、その下に 13px。線の下が狭い設定で入らなければ、今までどおり線の上に置く
  const meter=!!root.querySelector('[data-rhythm-timing-meter]'),mid=line-10-19*k,low=!(W>H)?0:mid-(meter?54:41)*k>=2?1:mid-(meter?36:22)*k>=2?2:0;
  if(low){g=mid-44*k;root.setAttribute('data-hl-low',String(low));}else root.removeAttribute('data-hl-low');
  if(tight&&!low){k=Math.min(scale,(W-8)/RHYTHM_HUD_INK.judgeWidth());const c=room*.27;g=line+c-44*k;up=line+room-c-44*k;root.setAttribute('data-hl-tight','1');}else root.removeAttribute('data-hl-tight');
  RHYTHM_HUD_INK.place(low?low===2:tight,!above,k,W);
  root.style.setProperty('--hl-gb',`${Math.round(g)}px`);root.style.setProperty('--hl-sb',`${Math.round(up)}px`);root.style.setProperty('--hl-jk',k.toFixed(3));};

// 能力の残り時間(秒)を、出している本人の肩に出す。30-rhythm-play.jsx の毎コマの処理から呼ぶ。書くのは数字が変わったときだけ(0.1秒ごと)
// 道が大きく動く段(SINGULARITY)で、道とかぶる間だけ表示を薄くする(r1223-181)。かぶる時間は曲の始めに1回だけ出し、あとは0.2秒ごとの処理が印を付け外しするだけ(濃さは CSS がなめらかに変える)。
// ほかの表示にも使う時は、RHYTHM_HUD_LOOK_DIM に1行足す。box は、演奏の場所の中での [左,上,右,下]
const RHYTHM_HUD_LOOK_DIM=Object.freeze({combo:{el:'[data-rhythm-combo-box]',box:(r,scale,pos)=>{const k=scale*RHYTHM_HUD_LOOK_WILD_COMBO,w=155*k,x=pos==='LEFT'?r.left-6:pos==='CENTER'?(r.left+r.right-w)/2:r.right+6-w;return [x,r.top-12*k,x+w,r.top+69*k];}}});
const rhythmHudLookDim=(root,camera,endMs,scale)=>{
  const area=root&&root.querySelector('[data-rhythm-play-area]'),rectOf=el=>RHYTHM_VIEW_ROTATION.rectOf(el);if(!area||!camera||!camera.covers)return null;
  const list=[];let size='';
  const measure=()=>{const a=rectOf(area),boxes={};size=`${area.clientWidth}|${area.clientHeight}`;list.length=0;if(!(a.width>0&&a.height>0))return;
    for(const id in RHYTHM_HUD_LOOK_DIM){const row=RHYTHM_HUD_LOOK_DIM[id],el=root.querySelector(row.el);if(!el)continue;const r=rectOf(el);boxes[id]=row.box({left:r.left-a.left,right:r.right-a.left,top:r.top-a.top},scale,el.dataset.comboPos);list.push({id,el,on:false,spans:[]});}
    if(!list.length)return;const spans=camera.covers(boxes,a.width,a.height,endMs);for(const x of list)x.spans=spans[x.id]||[];};
  // 0.2秒ごとに見るので、0.25秒早く薄くし始める。離れたあとも少し残す
  const at=now=>{const key=`${area.clientWidth}|${area.clientHeight}`;if(key!==size||!list.length||list.some(x=>!x.el.isConnected))measure();
    for(const x of list){const on=x.spans.some(([a,b])=>now>=a-250&&now<b+150);if(on!==x.on){x.on=on;if(on)x.el.setAttribute('data-hl-dim','1');else x.el.removeAttribute('data-hl-dim');}}};
  return {at,clear(){for(const x of list)x.el.removeAttribute('data-hl-dim');list.length=0;},list};
};
const rhythmHudLookSecs=(els,owners,left,konjo=false)=>{const by={},hold=konjo?Number(owners&&owners.KONJO):0;if(left)for(const id in left){const slot=Number(owners&&owners[id]);if(left[id]>0&&slot>0)by[slot]=Math.max(by[slot]||0,left[id]);}
  for(const el of els){if(!el)continue;const b=el._mhSecs||(el._mhSecs=el.querySelector('[data-hl-secs]'));if(!b)continue;const slot=Number(el.dataset.rhythmSideMonster),ms=by[slot]||0,text=ms>0?(ms/1000).toFixed(1):hold>0&&slot===hold?'根性':'';if(b._mhText===text)continue;b._mhText=text;rhythmSetText(b,text||'\u00a0');b.style.opacity=text?'1':'0';}};

// 曲名はレベルの下の段に出し、省かない(12/22 社長)。①そのまま1行 ②横に詰めて1行 ③背の高い縦画面だけ、2行 ④それでも入らない長い名前だけ、始めの数秒に横へ流して全部見せ、そのあと「…」。
// 使える幅は道のふちまで。戻り値は、流す長さ(px。流さないなら0)
const RHYTHM_HUD_LOOK_NAME=Object.freeze({squeeze:.74,line:13,tall:700});
// 空白で分けた言葉ごとに包む(2行のとき、「～」のあとや言葉の途中で折れないように)
const rhythmHudLookWords=name=>String(name).split(' ').map((w,i)=><React.Fragment key={i}>{i?' ':''}<i>{w}</i></React.Fragment>);
const rhythmHudLookNameFit=root=>{const {squeeze,line,tall}=RHYTHM_HUD_LOOK_NAME,box=root.querySelector('[data-rhythm-hud-songline]'),txt=box&&box.querySelector('[data-hl-song]'),area=root.querySelector('[data-rhythm-play-area]');if(!txt||!area)return 0;
  txt.removeAttribute('style');txt.removeAttribute('data-free');root.style.setProperty('--hl-nl','1');const R=el=>RHYTHM_VIEW_ROTATION.rectOf(el),a=R(area),b=R(box),sky=!!root.querySelector('[data-rhythm-sky-judgment-display]');if(!(a.width>0&&a.height>0))return 0;
  const room=n=>Math.max(40,rhythmHudLookEdge((b.top-a.top+line*n)/a.height,sky)*a.width-(b.left-a.left)-3),one=room(1),full=txt.offsetWidth,put=(w,k,css)=>{box.style.width=`${w.toFixed(1)}px`;txt.style.transform=k<1?`scaleX(${k.toFixed(3)})`:'';Object.assign(txt.style,css);};
  if(full*squeeze<=one){put(one,Math.min(1,one/full),{});return 0;}
  // 2行は、まず空白でだけ折る。それで入らない名前だけ、言葉の切れ目で折る(data-free)
  if(!root.getAttribute('data-hl-wide')&&a.height>=tall){const two=room(2);for(const free of [false,true])for(const k of [1,.92,.85,squeeze]){txt.toggleAttribute('data-free',free);put(two,k,{display:'block',width:`${(two/k).toFixed(1)}px`,whiteSpace:'normal'});if(txt.offsetHeight<=line*2+1&&txt.scrollWidth<=txt.offsetWidth+1){root.style.setProperty('--hl-nl','2');return 0;}}}
  put(one,squeeze,{display:'block',width:`${(one/squeeze).toFixed(1)}px`,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'});return full*squeeze-one;};
// 入りきらない名前を、始めの数秒に1回だけ流す(動かすのは transform だけ)。終わったら「…」の形に戻す
const rhythmHudLookNameRun=(root,over)=>{const txt=root.querySelector('[data-hl-song]');if(!(over>0)||!txt||typeof txt.animate!=='function')return;const k=RHYTHM_HUD_LOOK_NAME.squeeze,rest={width:txt.style.width,overflow:'hidden'};Object.assign(txt.style,{width:'max-content',overflow:'visible'});
  const ms=1000+over/42*1000+1400,at=x=>`translateX(${x}px) scaleX(${k})`,run=txt.animate([{transform:at(0)},{transform:at(0),offset:1000/ms},{transform:at(-over),offset:1-1400/ms},{transform:at(-over)}],{duration:ms,easing:'linear'}),back=()=>Object.assign(txt.style,rest);run.onfinish=back;run.oncancel=back;};

// 字の幅は端末の字体で変わる。この形を決めたときの字体より幅の広い字体の端末だけ、道に入る3つ(点・ベスト比・コンボの下の字)を、広がったぶん縮める。
// 数は、決めたときの字体での幅(字の大きさを1としたとき)。それより狭い字体では何もしない(印 data-hl-fw が付かないので、CSS も今のまま)
const RHYTHM_HUD_LOOK_FONT=Object.freeze([['--hl-fd','749,223',4.22],['--hl-fp','ベスト比 +119,070',8.84],['--hl-fc','FULL COMBO',6.57]]);
const rhythmHudLookFont=root=>{let g=null,family='system-ui,sans-serif';try{g=document.createElement('canvas').getContext('2d');family=getComputedStyle(root).fontFamily||family;}catch(e){}if(!g)return;g.font=`italic 900 100px ${family}`;let some=false;
  for(const [name,text,em] of RHYTHM_HUD_LOOK_FONT){const w=g.measureText(text).width/100,k=w>em*1.005?em/w:1;if(k<1)some=true;root.style.setProperty(name,k.toFixed(3));}
  root.toggleAttribute('data-hl-fw',some);};

// ダンジョンの札の文を2段に分ける(rhythmDungeonShowPop が、文を入れたあとに呼ぶ)。文の形は「ライフ +10 癒やしの MARVELOUS」「盾 MISS → GOOD」「癒やしの MARVELOUS(ライフ満タン)」
const rhythmHudLookPop=(el,text)=>{const root=el.closest&&el.closest('[data-rhythm-hud-look]'),area=root&&root.querySelector('[data-rhythm-play-area]');if(!area)return;
  const m=/^(ライフ \+\d+) (.+)$/.exec(text),n=/^(盾|不屈) (.+)$/.exec(text),k=/^(.+)\((.+)\)$/.exec(text),rows=m?[m[1],m[2]]:n?[n[2],n[1]]:k?[k[2],k[1]]:[text];
  el.textContent='';rows.forEach((t,i)=>{const line=document.createElement(i?'small':'b');line.textContent=t;el.appendChild(line);});
  el.style.removeProperty('--hl-pk');const a=RHYTHM_VIEW_ROTATION.rectOf(area),b=RHYTHM_VIEW_ROTATION.rectOf(el),edge=rhythmHudLookEdge((b.bottom-a.top)/a.height,!!root.querySelector('[data-rhythm-sky-judgment-display]'))*a.width,room=edge-(root.getAttribute('data-hl-wide')?b.left-a.left:a.right-b.right)-4;
  if(room>40&&b.width>room)el.style.setProperty('--hl-pk',(room/b.width).toFixed(3));
  // 横は難易度と曲名の段と同じ場所に出すので、札が出ている間(1.1秒)だけ、その段をしまう(札は演奏エリアの中にあり、左上の表示より上には置けない)
  const row=root.getAttribute('data-hl-wide')&&root.querySelector('[data-rhythm-hud-row2]');if(row&&typeof row.animate==='function')row.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:1100});};

// マスモンの大きさ: 決めた大きさ(--hl-m1・--hl-m3)のままだと足もとの板が道に入る画面(背が低い・コンボを大きくしている など)だけ、ふちに収まるまで縮める。
// 縦持ちだけ(横は、マスモンのいる所の道のふちが十分に遠い)
const rhythmHudLookMonFit=root=>{root.style.removeProperty('--hl-m1');root.style.removeProperty('--hl-m3');if(root.getAttribute('data-hl-wide'))return;
  const area=root.querySelector('[data-rhythm-play-area]'),sky=!!root.querySelector('[data-rhythm-sky-judgment-display]'),W=area?area.clientWidth:0,H=area?area.clientHeight:0;if(!(W>0&&H>0))return;
  for(const [name,slots] of [['--hl-m1',[1,2]],['--hl-m3',[3,4]]]){const el=slots.map(n=>root.querySelector(`[data-rhythm-side-monster="${n}"]`)).find(Boolean);if(!el)continue;
    const cs=getComputedStyle(el),top=parseFloat(cs.top),full=parseFloat(cs.width),gap=parseFloat(Number(el.dataset.rhythmSideMonster)%2?cs.left:cs.right);let size=full;   // 1・3 は左、2・4 は右
    const over=v=>gap+v*1.08-(rhythmHudLookEdgeIn(top/H,(top+v*1.07)/H,sky)*W+area.offsetLeft);while(size>full*.6&&over(size)>5)size-=1;if(size<full)root.style.setProperty(name,`${size.toFixed(1)}px`);}};

// ===== 左の刃: 点が伸びて、次のランクの切れ目へ届く =====
// 押すたびに書くのは切り抜きの形だけ(上の帯の中の小さな塗り直し。点の字と同じ層)。赤い印は「自己ベストを取ったときの、ここまでの点」
// SINGULARITY の自己ベストには、コンボボーナスが入っている。赤い印は刃(足す前の点)と比べるので、抜いた点(bare)で置く。
// 「自己ベスト更新」は、いまの点にもボーナスを足して(now)、同じ種類の点どうしで比べる。ほかの難易度では、どちらも点そのまま
const rhythmHudLookBest=(difficultyId,record,runRef)=>({bare:rhythmBareScore(record?.bestScore,record),now:score=>{const run=runRef.current;return rhythmScoreForBest(difficultyId,score,run?.maxCombo,run?.lifeDepleted!==true);}});
const RhythmHudEdge=({hud,maxScore,bestScore,compare=null,totalNotes,fx=true})=>{
  const fillRef=useRef(null),bestRef=useRef(null),stepRef=useRef(0),recordRef=useRef(0),max=Number(maxScore)>0?Number(maxScore):1000000,best=Number(bestScore)||0,bare=compare?compare.bare:best,total=Number(totalNotes)||0,nowRef=useRef(null);nowRef.current=compare?compare.now:null;
  const write=useCallback(()=>{const h=hud.get(),el=fillRef.current;if(!el)return;
    const r=Math.max(0,Math.min(1,(Number(h.score)||0)/max));if(Math.abs(r-(el._mhR??-1))>=.004||r===1){el._mhR=r;el.style.setProperty('--xr',r.toFixed(3));}
    // 10万点ごとに、数字が一度だけ弾む
    const step=Math.floor((Number(h.score)||0)/100000);if(step!==stepRef.current){const up=step>stepRef.current;stepRef.current=step;const num=el.closest('[data-rhythm-hud-left]')?.querySelector('[data-rhythm-score]');if(up&&fx&&num&&typeof num.animate==='function')num.animate([{transform:'scale(1)'},{transform:'scale(1.13)',offset:.2},{transform:'scale(1)'}],{duration:300,easing:'ease-out'});}
    // 自己ベストの点を越えたら、右の列の「ベスト比」が「自己ベスト更新」に替わる
    // recordRef … 越えた時の自己ベスト(0=まだ)。曲の終わりに記録が新しくなっても、札を引っ込めないように覚えておく。ライフが尽きてボーナスが無くなったら引っ込む
    const now=Number(h.score)||0,mine=typeof nowRef.current==='function'?nowRef.current(now):now,goal=recordRef.current||best,record=goal>0&&mine>goal;if(record!==(recordRef.current>0)){recordRef.current=record?goal:0;const root=el.closest('main'),tag=root&&root.querySelector('[data-hl-record]');if(tag){if(record)root.setAttribute('data-hl-recorded','1');else root.removeAttribute('data-hl-recorded');if(record&&fx&&typeof tag.animate==='function')tag.animate([{transform:'translateX(70px)',opacity:0},{transform:'translateX(-6px) scale(1.12)',opacity:1,offset:.45},{transform:'none',opacity:1}],{duration:460,easing:'cubic-bezier(.2,.9,.2,1)'});}}
    const mark=bestRef.current;if(mark&&best>0&&total>0&&h.counts){let n=0;for(const id of RHYTHM_JUDGMENT_IDS)n+=Number(h.counts[id])||0;const p=Math.min(1,bare*n/total/max);if(Math.abs(p-(mark._mhP??-1))>=.004){mark._mhP=p;mark.style.transform=`translateX(calc(var(--hl-w)*${p.toFixed(3)}))`;mark.style.opacity='1';}}
  },[hud,max,best,bare,total,fx]);
  React.useLayoutEffect(()=>hud.subscribe(write),[hud,write]);React.useLayoutEffect(()=>{write();});
  return <div data-hl-edge aria-hidden="true"><i ref={fillRef} data-hl-edge-fill/>{RHYTHM_RANKS.filter(k=>k.min>=max-200000&&k.min<max).map(k=><i key={k.id} data-hl-mark style={{left:`${(k.min/max*100).toFixed(2)}%`}}/>)}{best>0&&<i ref={bestRef} data-hl-best style={{opacity:0}}/>}</div>;
};

// ジャケットを小さくぼかした絵(幕の地)。24px に縮めてから引き伸ばすので、画面のぼかし(filter)を使わない
const rhythmHudLookBackdrop=(src,done)=>{const im=new Image();im.decoding='async';im.onload=()=>{try{const a=document.createElement('canvas');a.width=a.height=24;a.getContext('2d').drawImage(im,0,0,24,24);
  const b=document.createElement('canvas');b.width=b.height=160;const g=b.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(a,-8,-8,176,176);done(b.toDataURL('image/jpeg',.8));}catch(e){}};im.src=src;return()=>{im.onload=null;};};
let rhythmHudLookBackdropLast={src:'',url:''};
const useRhythmHudLookBackdrop=src=>{const [url,setUrl]=useState(()=>rhythmHudLookBackdropLast.src===src?rhythmHudLookBackdropLast.url:'');
  useEffect(()=>{if(!src||rhythmHudLookBackdropLast.src===src&&rhythmHudLookBackdropLast.url)return undefined;return rhythmHudLookBackdrop(src,u=>{rhythmHudLookBackdropLast={src,url:u};setUrl(u);});},[src]);return url;};
// 吊り画面: 傾けた形(CSS の perspective(300px) rotateY(24deg) skewY(-3deg)・画面の端の側の真ん中が軸)を、ふち・影ごと1枚の絵に焼く。right=右の列に吊る(左右が逆)。
// 立体の変形を掛けた部品のままだと、毎コマ1点ずつ描き直されて重い(12/22 に測って1コマ約0.9ms)。曲の間は動かないので、着いたところで焼いた絵に替える
const RHYTHM_HUD_LOOK_SCREEN_PAD=14;
const rhythmHudLookBakeScreen=(cv,img,w,h,right,x,y)=>{
  const iw=img.naturalWidth,ih=img.naturalHeight;if(!(iw>0&&ih>0&&w>0&&h>0))return 0;
  const rad=Math.PI/180,c=Math.cos(24*rad),n=Math.sin(24*rad),k=Math.tan(-3*rad),far=300,pad=RHYTHM_HUD_LOOK_SCREEN_PAD,d=Math.max(1,Math.min(3,Number(window.devicePixelRatio)||1)),side=right?-1:1;
  // x は軸からの道の側への距離、y は真ん中からの高さ
  const at=(x,y)=>{const z=far/(far+x*n);return [x*c*z,(y+x*k)*z];},wide=at(w,0)[0],W=Math.ceil(wide+pad*2+9),H=Math.ceil(h+pad*2+1),edge=right?x+w:x,left=right?Math.ceil(edge)+pad-W:Math.floor(edge)-pad,up=Math.floor(y)-pad,ox=edge-left,oy=y-up+h/2;
  cv.width=Math.ceil(W*d);cv.height=Math.ceil(H*d);cv.style.width=`${W}px`;cv.style.height=`${H}px`;cv.style.left=`${left}px`;cv.style.top=`${up}px`;
  const g=cv.getContext('2d');if(!g)return 0;g.setTransform(side*d,0,0,d,ox*d,oy*d);
  const quad=(grow,dx,dy,fill)=>{g.beginPath();[[-grow,-h/2-grow],[w+grow,-h/2-grow],[w+grow,h/2+grow],[-grow,h/2+grow]].forEach(([x,y],i)=>{const q=at(x+dx,y+dy);if(i)g.lineTo(q[0],q[1]);else g.moveTo(q[0],q[1]);});g.closePath();g.fillStyle=fill;g.fill();};
  quad(0,right?-7:7,7,'rgba(5,4,23,.55)');quad(3.5,0,0,'rgba(103,232,249,.75)');quad(2,0,0,'#0b0a22');
  // 絵は、画面の縦1列ずつ、元の絵のどの列に当たるかを逆に求めて写す(右に吊るときは、軸が絵の右端)
  g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const size=Math.min(iw,ih),sx0=(iw-size)/2,sy0=(ih-size)/2,back=u=>u*far/(c*far-u*n),cols=Math.round(wide*d);
  for(let i=0;i<cols;i++){const x0=back(i/d),x1=Math.min(w,back((i+1)/d)),z=far/(far+x0*n),top=(-h/2+x0*k)*z,sw=Math.max(.5,(x1-x0)/w*size);
    g.drawImage(img,right?sx0+size-x0/w*size-sw:sx0+x0/w*size,sy0,sw,size,right?Math.round(ox*d)-1-i:Math.round(ox*d)+i,(oy+top)*d,1,h*z*d);}
  return W;
};
// 始まりの幕のジャケットが、棒まで飛んで吊られる動き(2026-12-23 社長「ジャケットの動いて吊られるのがかっこいい」r1223-156)。
//   0〜70ms 少しふくらむ → 500ms までに弧を描いて棒へ → 棒が沈み、振り子のように揺れて 1350ms で止まる(カウントダウンの中で終わる)
// 出発点は、いま出ている幕のジャケット。★幕を作り替える時は、ここの印も直す(rhythm-hud-look-shots.js が、飛ぶ動きが始まることを見張る)
const RHYTHM_HUD_LOOK_FLY_FROM='[data-hl-intro-art],[data-intro-ring] [data-rhythm-song-intro-art]';
const RHYTHM_HUD_LOOK_FLY_MS=1350,RHYTHM_HUD_LOOK_FLY_LIFT=70,RHYTHM_HUD_LOOK_FLY_LAND=500;
// 棒に掛かったあとの沈み(px)
const rhythmHudLookFlyDip=ms=>{const t=ms-RHYTHM_HUD_LOOK_FLY_LAND;return t<=0?0:5*Math.exp(-t/150)*Math.sin(t/260*Math.PI*2)*(1-Math.pow(t/(RHYTHM_HUD_LOOK_FLY_MS-RHYTHM_HUD_LOOK_FLY_LAND),4));};
// 飛ぶ絵は size の大きさで置き、start 倍(幕のジャケットの見た目)から、縮めながら吊り画面の形(幅 w・perspective(300px) rotateY(24deg) skewY(-3deg))へ合わせる。
// size は、絵の細かさ(元の絵は512px)が落ちない所まで小さくして、飛んでいる間の画面のメモリを抑える(RHYTHM_HUD_LOOK_FLY_DENSITY = 見た目の1pxに使う点の数の上限)
const RHYTHM_HUD_LOOK_FLY_DENSITY=2;
const rhythmHudLookFlyAt=(ms,{dx,dy,size,start,w,right})=>{
  const end=w/size,side=right?-1:1,p=Math.max(0,Math.min(1,(ms-RHYTHM_HUD_LOOK_FLY_LIFT)/(RHYTHM_HUD_LOOK_FLY_LAND-RHYTHM_HUD_LOOK_FLY_LIFT))),ex=p*p*(1.7-.7*p),ey=1-Math.pow(1-p,2.2),t=Math.max(0,ms-RHYTHM_HUD_LOOK_FLY_LAND),u=t/(RHYTHM_HUD_LOOK_FLY_MS-RHYTHM_HUD_LOOK_FLY_LAND);
  const lean=(p<1?-11*Math.sin(Math.PI*p):12*Math.exp(-t/270)*Math.sin(t/430*Math.PI*2)*(1-Math.pow(u,4)))*side,puff=1+.05*Math.sin(Math.PI*Math.min(1,ms/(RHYTHM_HUD_LOOK_FLY_LIFT*2.4))),px=.41*size*side,py=-(size/2+9/end),n=v=>v.toFixed(3);
  return `translate(${n(dx*ex)}px,${n(dy*ey+rhythmHudLookFlyDip(ms))}px) scale(${(start*Math.pow(end/start,ex)*puff).toFixed(5)}) translate(${n(px)}px,${n(py)}px) rotate(${n(lean)}deg) translate(${n(-px)}px,${n(-py)}px) perspective(${n(300/end)}px) rotateY(${n(24*side*ex+lean*.9)}deg) skewY(${n(-3*side*ex)}deg)`;};
const rhythmHudLookFlyFrames=fn=>{const n=54,out=[];for(let i=0;i<=n;i++)out.push({transform:fn(RHYTHM_HUD_LOOK_FLY_MS*i/n)});return out;};
// 画面を斜めに切った2枚の幕と、切れ目の光。縦は上下に・横は左右に分かれる
const RhythmHudLookHalves=({art})=>{const url=useRhythmHudLookBackdrop(art),bg=url?{backgroundImage:`linear-gradient(rgba(5,4,23,.5),rgba(5,4,23,.72)),url(${url})`}:undefined;
  return <><i data-hl-half="a" style={bg}/><i data-hl-half="b" style={bg}/><i data-hl-slash/></>;};
// 切れ目の角度(縦は左 62% → 右 46%、横は下 40% → 上 54%)。幕の形(CSS の clip-path)と同じ線の上に光を置く
const rhythmHudLookCut=wide=>{const w=typeof window!=='undefined'?window.innerWidth:390,h=typeof window!=='undefined'?window.innerHeight:844,W=wide?Math.max(w,h):Math.min(w,h),H=wide?Math.min(w,h):Math.max(w,h);
  return wide?{'--hl-cx':'47%','--hl-cy':'50%','--hl-deg':`${(-Math.atan2(H,.14*W)*180/Math.PI).toFixed(2)}deg`,'--hl-len':`${Math.ceil(Math.hypot(H,.14*W)*1.3)}px`}
    :{'--hl-cx':'50%','--hl-cy':'54%','--hl-deg':`${(-Math.atan2(.16*H,W)*180/Math.PI).toFixed(2)}deg`,'--hl-len':`${Math.ceil(Math.hypot(.16*H,W)*1.3)}px`};};
// 曲が始まる前の幕。出す・閉じる・飛ばすの時間は 30-rhythm-play.jsx のまま
const RhythmHudLookIntro=({intro,song,difficulty,level,art,color,credit,isLandscape,onSkip,closeMs})=>{
  const title=rhythmSongFullName(song),em=[...String(title)].reduce((n,ch)=>n+(/[\x20-\x7e]/.test(ch)?.6:1),0),w=typeof window!=='undefined'?window.innerWidth:390,h=typeof window!=='undefined'?window.innerHeight:844;
  const avail=isLandscape?Math.max(w,h)*.44:Math.min(w,h)-48,size=Math.max(17,Math.min(isLandscape?50:58,Math.floor(avail/Math.max(4.5,em))));
  const two=size<30&&em>8,fit=two?Math.max(17,Math.min(38,Math.floor(avail*1.75/em))):size;   // 長い曲名は2行に折って大きいまま
  const hint=intro.skipped?'まもなく はじまります':intro.skippable&&!intro.short?'タップでとばす':'';
  return <div data-rhythm-song-intro data-hl-intro data-hl-wide={isLandscape?'1':undefined} data-intro-short={intro.short?'1':undefined} data-intro-closing={intro.closing?'1':undefined} data-intro-layout={isLandscape?'landscape':'portrait'} role="status" aria-live="polite"
    onPointerDown={intro.skippable?event=>{event.stopPropagation();onSkip();}:undefined} style={{...rhythmHudLookCut(isLandscape),'--hl-dc':color,'--intro-close-ms':`${closeMs}ms`}}>
    <RhythmHudLookHalves art={art}/>
    {art&&<div data-rhythm-song-intro-art data-hl-intro-art><img src={art} alt="" draggable={false} decoding="async"/></div>}
    <div data-rhythm-song-intro-text data-hl-intro-text>
      <b data-rhythm-song-intro-title style={{fontSize:`${fit}px`,...(two?{whiteSpace:'normal'}:null)}}><RhythmSongName song={song}/></b>
      {credit&&<p data-rhythm-song-intro-credit>{credit}</p>}
      <div data-hl-plate><span data-rhythm-song-intro-difficulty>{difficulty.id}</span>{Number.isFinite(level)&&level>0&&<b data-rhythm-song-intro-level><small>Lv.</small>{level}</b>}</div>
    </div>
    {hint&&<small data-rhythm-song-intro-wait data-hl-intro-hint>{hint}</small>}
  </div>;
};

// ===== 演奏画面の中に1つ置く。CSS・ジャケット・残り時間・節目 =====
const RhythmHudLook=({song,chart,endMs,art,isLandscape,intro,milestone,status,settings,camera})=>{
  const dimRef=useRef(null);
  const ref=useRef(null),fitRef=useRef(null),leftRef=useRef(null),jacketRef=useRef(null),screenRef=useRef(null),flyRef=useRef(null),flyStop=useRef(null),light=settings.lightweightMode||settings.effectAmount==='MINIMAL',lightRef=useRef(light);lightRef.current=light;const statusRef=useRef(status);statusRef.current=status;
  const spans=typeof RHYTHM_SONG_CLIMAX!=='undefined'&&Array.isArray(RHYTHM_SONG_CLIMAX[song.songId])?RHYTHM_SONG_CLIMAX[song.songId]:[];
  // 残り時間・終わりの15秒・サビ。見るのは 0.2 秒ごと、書くのは変わったときだけ
  useEffect(()=>{
    const root=ref.current&&ref.current.closest('main');if(!root)return undefined;let on=false,high=false,text='',seen='';const end=Number(endMs)||0;
    // 曲の拍に合わせて、絵だけが板の上で小さく弾む(体は動かさない・位置だけ)。2拍で1周し、となりのマスモンと1拍ずらす。
    // 曲の時刻とのずれは時々直す。設定「両サイドのマスモン｜動き」の NONE と軽量モードでは止める
    const grid=typeof rhythmSongBeatGrid==='function'?rhythmSongBeatGrid(song.songId):null,hops=[];let last0=-1;
    const hop=now=>{
      const amp=lightRef.current?0:settings.sideMonsterMotion==='NORMAL'?6:settings.sideMonsterMotion==='SMALL'?3:0,moving=now>0&&now!==last0;last0=now;
      if(!grid||!(grid.beatMs>0)||!amp){return;}
      const span=grid.beatMs*2,phase=(((now-rhythmBeatZeroAt(grid,now))%span)+span)%span;
      if(!hops.length&&now>0)root.querySelectorAll('[data-rhythm-side-monster]').forEach((el,i)=>{const art=el.querySelector('[data-rhythm-side-monster-art]');if(!art||typeof art.animate!=='function')return;
        hops.push([art.animate([{transform:'translateY(0)',easing:'cubic-bezier(.2,.7,.3,1)'},{transform:`translateY(-${amp}%)`,offset:.2,easing:'cubic-bezier(.5,0,.8,.5)'},{transform:'translateY(0)',offset:.42},{transform:'translateY(0)'}],{duration:span,iterations:Infinity}),(i%2)*grid.beatMs]);});
      for(const [a,shift] of hops){if(!moving){if(a.playState==='running')a.pause();continue;}if(a.playState!=='running')a.play();
        const want=(phase+shift)%span,have=(Number(a.currentTime)||0)%span,gap=Math.abs(want-have);if(Math.min(gap,span-gap)>70)a.currentTime=want;}
    };
    const step=()=>{
      // 曲名を流すのは、音が動き出してから1回だけ(3・2・1 の間は前の形のまま)
      if(!nameRan.current&&RHYTHM_PLAY_WATCH.timeMs>0&&statusRef.current==='playing'){nameRan.current=true;rhythmHudLookNameRun(root,nameOver.current);}
      const key=`${RHYTHM_JUDGMENT_LINE_Y.ratio}|${RHYTHM_HUD_INK.judgeWidth()}`;if(seen!==key){seen=key;if(fitRef.current)fitRef.current();}   // 演奏の側が判定線を測り終えたら・字の幅が決まったら、道のふちから決める大きさと字の置き場所を合わせ直す
      if(statusRef.current==='celebrate')return;   // 曲が止まると時刻が0へ戻る。お祝いの間は、最後の表示のまま
      const now=RHYTHM_PLAY_WATCH.timeMs,left=end-now,sec=Math.max(0,Math.floor(end/1000)-Math.floor(Math.max(0,now)/1000)),label=`${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}`;
      if(label!==text&&end>0&&leftRef.current){text=label;rhythmSetText(leftRef.current,label);}
      const last=left>0&&left<=RHYTHM_HUD_LOOK_LAST_MS;if(last!==on){on=last;if(on)root.setAttribute('data-rhythm-hud-last','1');else root.removeAttribute('data-rhythm-hud-last');}
      hop(now);if(dimRef.current)dimRef.current.at(now);
      const up=spans.some(([a,b])=>now>=a&&now<b);if(up!==high){high=up;if(high)root.setAttribute('data-rhythm-hud-high','1');else root.removeAttribute('data-rhythm-hud-high');}
    };
    dimRef.current=rhythmHudLookDim(root,camera,end,rhythmFiniteInRange(settings.comboSize,RHYTHM_COMBO_SIZE_MIN,RHYTHM_COMBO_SIZE_MAX,100)/100);
    step();const id=setInterval(step,200);
    return()=>{clearInterval(id);if(dimRef.current)dimRef.current.clear();hops.forEach(([a])=>{try{a.cancel();}catch(e){}});root.removeAttribute('data-rhythm-hud-last');root.removeAttribute('data-rhythm-hud-high');};
  },[endMs,song.songId,settings.sideMonsterMotion,settings.comboSize,camera]);
  const judgeScale=Number(rhythmJudgeScaleStyle(settings).scale)||.8;
  // 吊り画面を焼いた絵に替える(絵がまだ届いていなければ、届いてから)。大きさが変わったら焼き直す
  const hangRef=useRef(false),hang=()=>{const jacket=jacketRef.current,cv=screenRef.current,img=jacket&&jacket.querySelector('img'),root=jacket&&jacket.closest('main');if(!cv||!img||!root)return;hangRef.current=true;if(flyStop.current)return;
    const go=()=>{try{const cs=getComputedStyle(jacket),[x,y,w,h]=[cs.left,cs.top,cs.width,cs.height].map(parseFloat),right=root.getAttribute('data-hl-hang')==='right',base=cv.parentElement===root?null:RHYTHM_VIEW_ROTATION.rectOf(cv.parentElement),m=base&&RHYTHM_VIEW_ROTATION.rectOf(root);if(w>0&&rhythmHudLookBakeScreen(cv,img,w,h,right,x-(base?base.left-m.left:0),y-(base?base.top-m.top:0)))root.setAttribute('data-hl-baked','1');}catch(e){}};   // 小数のまま渡す(offsetLeft は切り捨てで、替わる瞬間に1点ずれる)
    if(img.complete&&img.naturalWidth>0)go();else img.addEventListener('load',go,{once:true});},hangNow=useRef(hang);hangNow.current=hang;
  const comboSize=Math.max(1,(Number(settings.comboSize)||100)/100),nameOver=useRef(0),nameRan=useRef(false);
  React.useLayoutEffect(()=>{const root=ref.current&&ref.current.closest('main'),area=root&&root.querySelector('[data-rhythm-play-area]');if(!area)return undefined;root.style.setProperty('--hl-cs',String(comboSize));rhythmHudLookFont(root);const fit=()=>{rhythmHudLookJudgeRoom(root,judgeScale);nameOver.current=rhythmHudLookNameFit(root);rhythmHudLookMonFit(root);RHYTHM_HUD_INK.redraw();if(hangRef.current)hangNow.current();};fitRef.current=fit;fit();
    if(typeof ResizeObserver!=='function')return undefined;const ro=new ResizeObserver(fit);ro.observe(area);return()=>ro.disconnect();},[judgeScale,comboSize,isLandscape,chart]);
  // 道が大きく動く段(SINGULARITY)では、吊り画面の絵を演奏の場所の中(道の奥)へ移す。移すと新しい絵になるので焼き直す
  const [stage,setStage]=useState(null);
  React.useLayoutEffect(()=>{const root=ref.current&&ref.current.closest('main');setStage(root&&root.getAttribute('data-rhythm-view-wild')==='1'?root.querySelector('[data-rhythm-play-area]'):null);},[status,!!intro,song.songId]);
  React.useLayoutEffect(()=>{if(hangRef.current)hangNow.current();},[stage]);
  // 幕が開くとき: 表示が左右から抜かれ、ジャケットは幕の場所から自分の場所へ飛ぶ
  const phase=intro?(intro.closing?'open':'wait'):'open',phaseRef=useRef('');
  React.useLayoutEffect(()=>{
    const root=ref.current&&ref.current.closest('main');if(!root)return;const before=phaseRef.current;phaseRef.current=phase;if(phase!=='open'&&flyStop.current)flyStop.current();if(phase!=='open'||before==='open')return;if(before===''||light){hangNow.current();return;}
    const ease='cubic-bezier(.16,.9,.24,1)',go=(sel,from,delay)=>{const el=root.querySelector(sel);if(el&&typeof el.animate==='function')el.animate([{transform:from,opacity:0},{transform:'none',opacity:1}],{duration:420,delay,easing:ease,fill:'backwards'});};
    go('[data-rhythm-hud-left]','translateX(-105%)',120);go('[data-rhythm-hud-right]','translateX(105%)',120);go('[data-rhythm-song-clock]','translateY(-26px)',200);go('[data-hl-line]','translateY(-26px)',200);
    root.querySelectorAll('[data-rhythm-side-monster]').forEach((el,i)=>{if(typeof el.animate==='function')el.animate([{transform:`translateX(${i%2===0?'-':''}130%)`},{transform:'none'}],{duration:460,delay:220+i*60,easing:ease,fill:'backwards'});});
    const jacket=jacketRef.current,flyer=flyRef.current,from=root.querySelector(RHYTHM_HUD_LOOK_FLY_FROM),box=from&&RHYTHM_VIEW_ROTATION.rectOf(from),edge=from?from.clientLeft:0,wide=box?box.width-edge*2:0;
    if(jacket&&flyer&&wide>0&&jacket.offsetWidth>0&&typeof flyer.animate==='function'){
      const m=RHYTHM_VIEW_ROTATION.rectOf(root),cs=getComputedStyle(jacket),[x,y,w,h]=[cs.left,cs.top,cs.width,cs.height].map(parseFloat),look=getComputedStyle(from),right=root.getAttribute('data-hl-hang')==='right',q=Math.min(1,RHYTHM_HUD_LOOK_FLY_DENSITY/(Number(window.devicePixelRatio)||1)),size=wide*q,left=box.left-m.left+edge+(right?wide-size:0),top=box.top-m.top+edge+(wide-size)/2,k=size/w,[gold,neon]=[flyer.querySelector('[data-hl-fly-rim="from"]'),flyer.querySelector('[data-hl-fly-rim="to"]')];
      Object.assign(flyer.style,{left:`${left}px`,top:`${top}px`,width:`${size}px`,height:`${size}px`,transformOrigin:right?'100% 50%':'0 50%'});
      // ふちは、幕の形と吊り画面の形を重ねて置き、透け具合だけで入れ替える
      Object.assign(gold.style,{inset:`${-edge*q}px`,border:edge?`${edge*q}px solid ${look.borderTopColor}`:'0',borderRadius:`${(parseFloat(look.borderTopLeftRadius)||0)*q}px`,boxShadow:look.boxShadow.replace(/(-?[\d.]+)px/g,(_,v)=>`${v*q}px`)});
      neon.style.boxShadow=`0 0 0 ${2*k}px #0b0a22,0 0 0 ${3.5*k}px rgba(103,232,249,.75),${(right?-7:7)*k}px ${7*k}px 0 rgba(5,4,23,.55)`;
      root.removeAttribute('data-hl-baked');root.setAttribute('data-hl-flying','1');from.style.visibility='hidden';
      const way={dx:right?x+w-left-size:x-left,dy:y+h/2-top-size/2,size,start:1/q,w,right},time={duration:RHYTHM_HUD_LOOK_FLY_MS,fill:'both'},rail=root.querySelector('[data-hl-rail]'),flip=right?' scaleX(-1)':'';
      const list=[flyer.animate(rhythmHudLookFlyFrames(ms=>rhythmHudLookFlyAt(ms,way)),time),gold.animate([{opacity:1},{opacity:1,offset:.12},{opacity:0,offset:.33},{opacity:0}],time),neon.animate([{opacity:0},{opacity:0,offset:.12},{opacity:1,offset:.33},{opacity:1}],time)];
      if(rail)list.push(rail.animate(rhythmHudLookFlyFrames(ms=>{const q=Math.max(0,Math.min(1,(ms-100)/300));return `translate(${((right?105:-105)*Math.pow(1-q,3)).toFixed(3)}%,${rhythmHudLookFlyDip(ms).toFixed(3)}px)${flip}`;}),time));
      const end=()=>{if(flyStop.current!==end)return;flyStop.current=null;hangNow.current();root.removeAttribute('data-hl-flying');list.forEach(a=>{try{a.cancel();}catch(e){}});};
      flyStop.current=end;list[0].onfinish=end;}
    else hangNow.current();
  },[phase]);
  // 100コンボごと: 数が一回り大きくなり、白い刃が横切る(道の上には何も出さない)
  useEffect(()=>{if(!(milestone>0)||light)return;const root=ref.current&&ref.current.closest('main'),box=root&&root.querySelector('[data-rhythm-combo-box]'),cut=root&&root.querySelector('[data-hl-cutline]');
    if(box&&typeof box.animate==='function'){RHYTHM_HUD_INK.hold(RHYTHM_HUD_LOOK_MILESTONE_MS);box.animate(rhythmHudLookMilestone(root),{duration:RHYTHM_HUD_LOOK_MILESTONE_MS,easing:'ease-out'});}
    if(box&&cut&&typeof cut.animate==='function'){const r=RHYTHM_VIEW_ROTATION.rectOf(box),m=RHYTHM_VIEW_ROTATION.rectOf(root);cut.style.left=`${(r.left-m.left+r.width/2).toFixed(1)}px`;cut.style.top=`${(r.top-m.top+r.height/2).toFixed(1)}px`;
      cut.animate([{opacity:1,transform:'rotate(-24deg) translateX(-70%) scaleX(.1)'},{opacity:1,transform:'rotate(-24deg) translateX(0) scaleX(1)',offset:.4},{opacity:0,transform:'rotate(-24deg) translateX(60%) scaleX(.2)'}],{duration:380,easing:'cubic-bezier(.3,.1,.2,1)'});}
  },[milestone]);
  // 曲えらびから切り替わった最初のコマから、幕で覆っておく(曲の札が出るまでの間に、舞台と「LOADING…」が一瞬見えないように)
  const introDone=useRef(false);if(intro)introDone.current=true;else if(status!=='loading')introDone.current=false;
  const cover=!light&&!intro&&status==='loading'&&!introDone.current;
  return <><style ref={ref} data-rhythm-hud-look-style>{RHYTHM_HUD_LOOK_CSS}</style>
    {cover&&<div data-hl-intro data-hl-cover data-hl-wide={isLandscape?'1':undefined} aria-hidden="true" style={rhythmHudLookCut(isLandscape)}><RhythmHudLookHalves art={art}/></div>}
    <div data-hl-line aria-hidden="true">{spans.map(([a,b],i)=>endMs>0&&<i key={i} style={{left:`${(a/endMs*100).toFixed(2)}%`,width:`${((Math.min(b,endMs)-a)/endMs*100).toFixed(2)}%`}}/>)}</div>
    <div data-hl-left aria-hidden="true"><small>残り</small><b ref={leftRef}>{rhythmClockLabel(Number(endMs)||0)}</b></div>
    {art&&<i data-hl-rail aria-hidden="true"/>}{art&&<div ref={jacketRef} data-hl-jacket aria-hidden="true"><img src={art} alt="" draggable={false} decoding="async"/></div>}
    {art&&(stage?ReactDOM.createPortal(<canvas ref={screenRef} data-hl-screen aria-hidden="true"/>,stage):<canvas ref={screenRef} data-hl-screen aria-hidden="true"/>)}
    {art&&!light&&<div ref={flyRef} data-hl-fly aria-hidden="true"><i data-hl-fly-rim="to"/><img src={art} alt="" draggable={false} decoding="sync"/><i data-hl-fly-rim="from"/></div>}
    <b data-hl-record aria-hidden="true">自己ベスト更新</b>
    <i data-hl-cutline aria-hidden="true"/></>;
};

// ===== 見た目 =====
// 切れの向きは「/」にそろえる(字の傾き・刃の先・幕の切れ目)。色は 墨(ふち)・水色と桃(道の左右の色)・金(サビと残りわずか)・ランクと難易度の色だけ
const RHYTHM_HUD_LOOK_CSS=(()=>{
  const M='main[data-rhythm-hud-look]',X='!important',tall=`${M}:not([data-hl-wide])`,wide=`${M}[data-hl-wide]`,ink='#050417';
  const mon=n=>`[data-rhythm-side-monster="${n}"]`;
  return `
${M}{container-type:size;--hl-gold:#ffd978;--hl-top:calc(var(--mh-sa-top,0px) + 9px);--hl-l:calc(10px + var(--mh-sa-left,0px));--hl-r:calc(10px + var(--mh-sa-right,0px))}
/* 幅は道のふち(上へ行くほど真ん中へ寄る斜めの線)から決める: nl=曲名の行数 / rt=吊り棒の上 / rk=ランクの札 / w・wr=左右の刃 / ct=コンボの上 / mt=マスモンの上 / m1・m3=マスモンの大きさ / jt・js=吊り画面の上と大きさ */
${tall}{--hl-rk:clamp(36px,11.3cqw,44px);--hl-w:min(calc(41.5cqw - 17px - var(--hl-rk)),122px);--hl-wr:min(29cqw,122px);--hl-ct:round(max(13.6cqh,calc(var(--hl-top) + 95px)),1px);--hl-mt:max(25.2cqh,calc(var(--hl-ct) + min(46px,11.8cqw)*var(--hl-cs,1) + 24px));--hl-m1:min(21.5cqw,11.2cqh);--hl-m3:min(16cqw,8cqh);--hl-rt:calc(var(--hl-top) + 76px + var(--hl-nl,1)*13px);--hl-jt:max(12.6cqh,calc(var(--hl-rt) + 9px));--hl-js:min(22cqw,calc(var(--hl-mt) - var(--hl-jt) - 13px))}
${wide}{--hl-rk:44px;--hl-w:min(calc(32cqw - 66px),128px);--hl-wr:min(15cqw,128px);--hl-ct:round(calc(var(--hl-top) + clamp(44px,5.7cqw,48px)),1px);--hl-rt:calc(var(--hl-top) + 89px);--hl-jt:max(27.4cqh,calc(var(--hl-rt) + 9px));--hl-js:min(9.4cqw,19.3cqh,calc(52cqh - var(--hl-jt) - 13px))}
/* ── 左の刀: 柄(ランク)+ 点 + 刃(次のランクまで) ── */
${M} header[data-rhythm-hud]{padding:var(--hl-top) var(--hl-r) 0 var(--hl-l)${X};text-shadow:none${X}}
${M} [data-rhythm-hud-left]{max-width:none${X}}
${M} [data-rhythm-hud-left]>div>div:first-child{display:grid;grid-template-columns:auto auto;column-gap:7px;align-items:end;justify-content:start}
${M} [data-rhythm-rank-badge]{grid-row:1/3;width:var(--hl-rk);height:calc(var(--hl-rk) - 1px);border:0;border-radius:0;background:currentColor;box-shadow:none${X};clip-path:polygon(15% 0,100% 0,85% 100%,0 100%)}
${M} [data-rhythm-rank-badge]::before{content:"";position:absolute;inset:0;background:linear-gradient(176deg,rgba(255,255,255,.55) 0 48%,rgba(5,4,23,.12) 49%)}
${M} [data-rhythm-rank]{position:relative;color:${ink};font-size:calc(var(--hl-rk)*.73);font-style:italic;letter-spacing:-.06em;padding-right:.05em}
${M} [data-rhythm-rank-badge][data-hl-len="2"] [data-rhythm-rank]{font-size:calc(var(--hl-rk)*.57);letter-spacing:-.1em;padding-right:.12em}
${M} [data-rhythm-score]{grid-column:2;grid-row:1;contain:strict;box-sizing:border-box;width:calc(var(--hl-w) + 16px);height:calc(1em + 4px);margin:0 -14px -4px -2px;padding:0 0 0 2px;white-space:nowrap;font-size:clamp(20px,7cqw,28px)${X};font-style:italic;letter-spacing:-.045em${X};line-height:.98${X};color:#fff;text-shadow:0 2px 0 ${ink},2px 3px 0 rgba(103,232,249,.42)${X}}
${M} [data-rhythm-score][data-big="1"]{font-size:clamp(17px,5.7cqw,24px)${X}}
${M}[data-hl-fw] [data-rhythm-score]{font-size:calc(clamp(20px,7cqw,28px)*var(--hl-fd))${X}}${M}[data-hl-fw] [data-rhythm-score][data-big="1"]{font-size:calc(clamp(17px,5.7cqw,24px)*var(--hl-fd))${X}}
${M}[data-rhythm-hud-high] [data-rhythm-score]{color:#ffe9a8}
${M} [data-hl-edge]{grid-column:2;grid-row:2;position:relative;width:var(--hl-w);height:9px;margin-top:5px;background:rgba(5,4,23,.86);clip-path:polygon(0 0,100% 0,calc(100% - 15px) 100%,0 100%)}
${M} [data-hl-edge-fill]{position:absolute;inset:1px 0;--x:calc(var(--xr,0)*100%);background:linear-gradient(180deg,#fff 0 34%,var(--hl-rank,#cbd5e1) 35%);clip-path:polygon(0 0,calc(var(--x) + 6px) 0,var(--x) 100%,0 100%)}
${M} [data-hl-edge-fill]::after{content:"";position:absolute;top:0;bottom:0;left:-6px;width:12px;background:#fff;transform:translateX(calc(var(--hl-w)*var(--xr,0)))}
${M} [data-hl-record]{position:absolute;z-index:30;right:var(--hl-r);top:calc(var(--hl-top) + 74px);visibility:hidden;padding:4px 11px 4px 13px;font-size:12px;font-weight:900;font-style:italic;line-height:1;white-space:nowrap;color:${ink};background:linear-gradient(176deg,#fff3cf 0 46%,var(--hl-gold) 47%);clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%);pointer-events:none}
@container (max-width:359px){${tall} [data-hl-record]{padding:4px 8px 4px 10px;font-size:11px}}
${M}[data-hl-recorded] [data-hl-record]{visibility:visible}
${M}[data-hl-recorded] [data-rhythm-pace]{visibility:hidden}
${M} [data-hl-mark]{position:absolute;top:0;bottom:0;width:2px;margin-left:-1px;background:rgba(255,255,255,.62)}
${M} [data-hl-best]{position:absolute;left:0;top:0;bottom:0;width:2px;margin-left:-1px;background:#ff5d7a}
/* 難易度とレベルの段・その下に曲名の段(幅と詰め方は rhythmHudLookNameFit) */
${M} [data-rhythm-hud-row2]{position:relative;margin-top:7px${X};max-width:none${X};gap:5px${X}}
${M} [data-rhythm-hud-songline]{position:absolute;left:0;top:calc(100% + 3px);overflow:hidden;height:calc(var(--hl-nl,1)*13px)}
${M} [data-hl-song]{display:inline-block;transform-origin:0 0;white-space:nowrap;font-size:11px;font-weight:900;font-style:italic;line-height:13px;letter-spacing:-.01em;word-break:auto-phrase}${M} [data-hl-song]:not([data-free]) i{white-space:nowrap}
${M} [data-rhythm-hud-row2]>span:first-child{border-radius:0;box-shadow:none;font-size:11px;font-style:italic;padding:3px 9px 3px 7px;clip-path:polygon(8% 0,100% 0,92% 100%,0 100%);background:var(--hl-dc,#b3122f);color:#fff}
${Object.entries(RHYTHM_HUD_LOOK_DIFF_HEX).map(([id,c])=>`${M} [data-hl-diff="${id}"]{--hl-dc:${c}}`).join('')}${M} [data-hl-diff="SINGULARITY"] [data-rhythm-hud-row2]>span:first-child{color:#fde68a}
${M} [data-rhythm-mode-label]{font-size:12px${X};font-style:italic;letter-spacing:0${X}}
/* ラッキー: 吊り棒そのものが緑のゲージになる。棒の先に pt */
${M} [data-rhythm-luck]{position:absolute;z-index:31;left:0;top:calc(var(--hl-rt) - 1px);height:11px;gap:5px;align-items:flex-start}
${M} [data-rhythm-luck]>span:first-child{display:none}
${M} [data-rhythm-luck]>div{width:calc(var(--hl-js) + 2.4cqw + 6px + var(--mh-sa-left,0px));height:4px;margin-top:1px;border:0;border-radius:0;background:linear-gradient(180deg,#c3cdf5 0 1px,#5b6690 1px)}
${M} [data-rhythm-luck-points]{contain:strict;width:36px;height:11px;line-height:11px}
${M} [data-rhythm-luck] [data-rhythm-luck-gauge]{border-radius:0;background:linear-gradient(180deg,#e4ffa8 0 1px,#a3e635 1px)}
${M} [data-rhythm-luck][data-rush="1"] [data-rhythm-luck-gauge]{background:linear-gradient(180deg,#fff7c2 0 1px,#fde047 1px)}
/* 高さ320の横画面(568×320)は、棒の先がすぐ道なので、pt は棒の端からぶら下がる札にする */
@container (max-height:340px){${wide} [data-rhythm-luck-points]{position:absolute;right:0;top:4px;width:40px;height:12px;line-height:12px;font-size:10px;text-align:center;background:rgba(5,4,23,.86);clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%)}${wide}[data-hl-hang="right"] [data-rhythm-luck-points]{right:auto;left:0;text-align:center}}
${M}[data-hl-hang="right"] [data-rhythm-luck]{left:auto;right:0;flex-direction:row-reverse}${M}[data-hl-hang="right"] [data-rhythm-luck-points]{text-align:right}
/* ASSIST・MIRROR の印: 吊り画面の下のふちに貼る(画面が無いときは、ラッキーの行の下) */
${M} [data-rhythm-play-mode]{position:absolute;left:var(--hl-l);top:calc(var(--hl-jt) + var(--hl-js) - 7px)}${wide} [data-rhythm-play-mode]{flex-direction:column;gap:2px;top:calc(var(--hl-jt) + var(--hl-js) - 21px)}@container (max-width:359px){${tall} [data-rhythm-play-mode]{flex-direction:column;gap:2px;top:calc(var(--hl-jt) + var(--hl-js) - 21px)}}
${M}:is([data-hl-multi],[data-hl-hang="right"]) [data-rhythm-play-mode]{flex-direction:row;top:calc(var(--hl-top) + 76px + var(--hl-nl,1)*13px)}
${M} [data-rhythm-ability-badge]{position:absolute;right:var(--hl-r);left:auto;top:var(--hl-mt);max-width:22cqw;margin:0${X};text-align:right;line-height:1.3;font-size:12px;font-style:italic;letter-spacing:0;color:var(--hl-gold)}${wide} [data-rhythm-ability-badge]{top:48cqh;max-width:14cqw}
${M}[data-hl-mons] [data-rhythm-ability-badge]{display:none}
/* ランクが上がった瞬間: 札が弾み、白い刃が横切る。字は刃の下 */
${M} [data-rhythm-rank-ring]{inset:-6px auto -6px 50%${X};width:9px;margin-left:-4px;border:0${X};border-radius:0${X};box-shadow:none${X};background:#fff}
${M} [data-rhythm-rank-pop]{display:none}
${M} [data-hl-rankup]{position:absolute;left:calc(var(--hl-l) + clamp(0px,57cqw - 183px,40px));top:calc(var(--hl-top) + 47px);z-index:2;padding:5px .8em 5px .7em;font-size:clamp(12px,4cqw,17px);font-weight:900;font-style:italic;line-height:1;letter-spacing:-.02em;white-space:nowrap;color:${ink};background:linear-gradient(176deg,rgba(255,255,255,.6) 0 46%,transparent 47%) var(--hl-rank,#facc15);clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%);opacity:0}
/* ── 右の刀: 柄(♥と数)+ 刃(ライフ)。刃先は左 ── */
${M} [data-rhythm-hud-right]{width:auto${X};max-width:none${X}}
${M} [data-rhythm-life]{display:grid;grid-template-columns:auto auto;justify-content:end;align-items:end;justify-items:end;column-gap:5px;row-gap:5px;transform-origin:right top;--hl-ls:calc(var(--mh-life-scale,1.5)/1.5)}
/* 縦の一時停止はライフのすぐ下。大きさの設定(100〜200%)でライフの丈が変わっても、一時停止は動かさない */
${tall} [data-rhythm-life]{height:38px;align-content:start}
${M} [data-rhythm-life-heart]{grid-area:1/1;font-size:14px${X};line-height:1;color:#ff6f8e;padding-bottom:3px;text-shadow:0 2px 0 ${ink}${X}}
${M} [data-rhythm-life-value]{grid-area:1/2;font-size:calc(22px*(.7 + .3*var(--hl-ls)))${X};font-style:italic;letter-spacing:-.04em;line-height:.98${X};color:#fff;text-shadow:0 2px 0 ${ink}${X}}
${M} [data-rhythm-life-track]{grid-area:2/1/3/3;width:calc(var(--hl-wr)*(.6 + .4*min(1.1,var(--hl-ls))))${X};max-width:none${X};height:calc(11px*var(--hl-ls))${X};border:0;border-radius:0;box-shadow:none${X};background:rgba(5,4,23,.86);clip-path:polygon(15px 0,100% 0,100% 100%,0 100%)}
${M} [data-rhythm-life-bar],${M} [data-hl-ghost]{position:absolute;inset:1px 0${X};border-radius:0;clip-path:polygon(calc((1 - var(--mh-life-ratio,1))*100% + 6px) 0,100% 0,100% 100%,calc((1 - var(--mh-life-ratio,1))*100%) 100%)${X};transition:none${X}}
${M} [data-rhythm-life-bar]::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.6) 0 34%,transparent 35%)}
${M} [data-hl-ghost]{background:#ffd3db;transition:clip-path 420ms cubic-bezier(.4,0,.7,1)${X}}
${M} [data-rhythm-life]:not([data-life-state="down"]) [data-rhythm-life-track]::after{border-radius:0;background:repeating-linear-gradient(114deg,transparent 0 calc(10% - 2px),${ink} calc(10% - 2px) 10%)}
${M} [data-rhythm-life][data-life-state] [data-rhythm-life-track]{animation:none${X}}
${M} [data-rhythm-life][data-rhythm-life-hit="1"]{animation:none${X}}
${M} [data-rhythm-life][data-rhythm-life-hit="1"] [data-rhythm-life-value]{animation:mhHlHurt 320ms ease-out 1}
@keyframes mhHlHurt{0%{transform:scale(1.34);color:#ff5d7a}100%{transform:scale(1)}}
${M} [data-life-state="caution"] [data-rhythm-life-value]{color:#ffd970}
${M} [data-life-state="danger"] [data-rhythm-life-value],${M} [data-life-state="down"] [data-rhythm-life-value]{color:#ff8a9c}
${M} [data-rhythm-life-damage]{right:calc(100% + 5px)${X};left:auto${X};top:3px${X};margin:0${X};font-size:16px${X};font-style:italic;text-shadow:0 2px 0 ${ink}${X}}
${wide} [data-rhythm-life-damage]{right:auto${X};left:0${X}}${M} [data-life-state="down"] [data-rhythm-life-damage]{display:none}
${M} [data-rhythm-pause]{border:0;background:none;box-shadow:none;color:transparent;font-size:0;margin-top:2px;margin-right:-10px}
${M} [data-rhythm-pause]::before{content:"";width:15px;height:17px;border:solid #fff;border-width:0 5px;box-shadow:0 2px 0 ${ink}}
/* ── 曲の進み(金=サビ)。前は画面の上のふちの端から端までで、道の奥から降ってくるノーツに重なった(2026-12-26 r1226-102 社長「微妙に上の線がノーツが振ってくるの邪魔してる」)。
   いまは道の外の短い線。下に地と金(data-hl-line)、その上に進み(data-rhythm-song-clock)。進みは金より少し細く、過ぎたサビも下のふちに残る。残りの時間は右の刃の下に大きく ── */
${M}{--hl-pl:auto;--hl-pr:calc(38px + var(--hl-r));--hl-pt:calc(var(--hl-top) + 70px);--hl-pw:70px}${wide}{--hl-pr:var(--hl-side);--hl-pt:calc(var(--hl-top) + 25px)}
${M} [data-rhythm-song-clock]{left:0${X};right:0${X};top:0${X};width:auto${X};height:0;visibility:visible${X}}
${M} [data-rhythm-song-clock]>div:first-child{position:static}
${M} [data-rhythm-song-clock]>div:first-child>div{position:absolute;left:var(--hl-pl);right:var(--hl-pr);top:var(--hl-pt);width:var(--hl-pw);height:3px;border:0;border-radius:0;background:none}
${M} [data-rhythm-song-clock]>div:first-child>div>i{border-radius:0;background:linear-gradient(90deg,#67e8f9,#f9a8d4)}
${M} [data-rhythm-song-time]{display:none}
${M} [data-hl-line]{position:absolute;left:var(--hl-pl);right:var(--hl-pr);top:var(--hl-pt);width:var(--hl-pw);height:5px;z-index:29;background:rgba(5,4,23,.86);pointer-events:none}
${M} [data-hl-line]>i{position:absolute;top:0;bottom:0;background:var(--hl-gold);opacity:.8}
${M}[data-rhythm-hud-high] [data-hl-line]>i{opacity:1}
${M} [data-hl-left]{position:absolute;z-index:30;right:calc(38px + var(--hl-r));top:calc(var(--hl-top) + 49px);display:flex;align-items:flex-end;gap:4px;line-height:1;color:#fff;text-shadow:0 2px 0 ${ink};pointer-events:none}
${M} [data-hl-left] small{padding-bottom:3px;font-size:11px;font-weight:900;color:#c9d4ff}
${M} [data-hl-left] b{display:block;contain:strict;width:2.3em;height:1.1em;text-align:right;font-size:19px;font-weight:900;font-style:italic;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums;transform-origin:100% 100%}
${wide}{--hl-side:calc(var(--hl-r) + var(--hl-wr) + 56px)}
${wide} [data-hl-left]{right:var(--hl-side);top:calc(var(--hl-top) + 2px)}
${M}[data-rhythm-hud-last] [data-hl-left] b{color:var(--hl-gold);animation:mhHlLast 1s cubic-bezier(.2,.8,.3,1) infinite}
@keyframes mhHlLast{0%{transform:scale(1.28)}45%,100%{transform:scale(1)}}
${M} [data-rhythm-pace]{position:absolute;left:auto;right:var(--hl-r);top:calc(var(--hl-top) + 76px);contain:strict;width:136px;height:15px;max-width:none;text-align:right;font-size:12px;font-style:italic;letter-spacing:-.02em;text-shadow:0 2px 0 ${ink}${X}}
${M}[data-hl-fw] [data-rhythm-pace]{font-size:calc(12px*var(--hl-fp))}${wide} [data-rhythm-pace]{right:var(--hl-side);top:calc(var(--hl-top) + 33px)}${wide} [data-hl-record]{right:calc(var(--hl-side) - 8px);top:calc(var(--hl-top) + 31px);padding:1px 8px 1px 10px;font-size:11px}
@container (max-width:700px) and (min-aspect-ratio:1/1){${wide} :is([data-rhythm-pace],[data-hl-record]){display:none}${wide} :is([data-hl-line],[data-rhythm-song-clock]){--hl-pw:46px}${wide} [data-hl-left] b{font-size:16px}${wide} [data-hl-left] small{padding-bottom:1px}${wide} [data-rhythm-life-value]{font-size:18px${X}}${wide} [data-rhythm-life-damage]{font-size:13px${X}}${wide} [data-hl-rankup]{font-size:13px}}
/* ── コンボと判定(字は RHYTHM_HUD_INK の板) ── */
${M} [data-rhythm-combo-box]{visibility:visible${X}}
/* 道が大きく動く段では、コンボ数を小さくし、横画面では止めるボタンの下の右端へ寄せる。道とかぶる間だけ薄くする(rhythmHudLookDim が印を付ける) */
${M}[data-rhythm-view-wild="1"] [data-rhythm-combo-box]{scale:${RHYTHM_HUD_LOOK_WILD_COMBO};transition:opacity .28s ease-out}${M} [data-rhythm-combo-box][data-hl-dim="1"]{opacity:calc(var(--mh-combo-opacity,1)*.7)${X}}
${M} [data-rhythm-combo]{font-style:italic;letter-spacing:-.035em;color:transparent${X};-webkit-text-stroke:0${X};text-shadow:none${X};filter:none${X};background:none${X};animation:none${X};transition:none${X}}
${M} [data-hl-ink]{position:absolute;pointer-events:none;will-change:transform,opacity}
/* 元の字は置き場所と大きさを測るためだけに残し、塗らない(塗ると、板の下に使わない層が残る) */
${M} [data-rhythm-combo]{position:absolute;right:0;top:0;visibility:hidden;will-change:auto}${M} [data-rhythm-combo-box]{transform-origin:100% 50%}${M} [data-combo-pos="LEFT"]{transform-origin:0 50%}${M} [data-rhythm-judgment-text][data-stage-hud],${M} [data-rhythm-judgment-text][data-stage-hud]+small{visibility:hidden}
${M} [data-hl-ink="combo"]{right:-6px;top:50%;max-width:none;transform-origin:100% 92%}
${M} [data-combo-pos="LEFT"] [data-hl-ink="combo"]{right:auto;left:-6px;transform-origin:0 92%}${M} [data-combo-pos="CENTER"] [data-hl-ink="combo"]{right:auto;left:50%;transform-origin:50% 92%}
${M} [data-hl-ink="judge"]{max-width:none}
${M} :is([data-rhythm-judgment-display],[data-rhythm-sky-judgment-display]){left:0${X};width:100%${X};scale:1${X};bottom:var(--hl-gb,calc(var(--mh-judgment-line-bottom,12%) + 38px))${X}}${M} [data-rhythm-sky-judgment-display]{bottom:var(--hl-sb)${X}}
/* ずれメーター: 字の下(FAST/SLOW の下)。背の低い画面では、空中の字との間 */
${M} [data-rhythm-timing-meter]{top:auto;bottom:calc(var(--hl-jk)*-9px)${X};margin:0${X};scale:var(--hl-jk)}${M}[data-hl-tight] [data-rhythm-timing-meter]{bottom:calc(var(--hl-jk)*62px)${X}}${M}[data-hl-low="2"] [data-rhythm-timing-meter]{bottom:calc(var(--hl-jk)*8px)${X}}${M}[data-hl-low] [data-rhythm-effect-cap-notice]{left:3%;transform:none;translate:none;padding:2px 8px;font-size:10px}${M}[data-hl-low] [data-rhythm-effect-cap-why]{display:none}
${M} [data-hl-digits]{position:relative;display:block;height:46px}
${tall} :is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]){top:var(--hl-ct)${X};right:var(--hl-r)${X}}
${tall} :is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]) [data-rhythm-combo]{font-size:calc(min(46px,11.8cqw)*var(--mh-combo-size,1))${X}}
${wide} :is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]){left:auto${X};right:round(calc(clamp(12px,13.8cqw - 66px,50px) + var(--mh-sa-right,0px)),1px)${X};top:var(--hl-ct)${X};transform:none${X}}
${wide} :is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]) [data-rhythm-combo]{font-size:calc(min(46px,5.6cqw)*var(--mh-combo-size,1))${X}}
${M}[data-rhythm-view-wild="1"] [data-rhythm-combo-box]:is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]){transform-origin:100% 0${X}}${wide}[data-rhythm-view-wild="1"] [data-rhythm-combo-box]:is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]){right:10px${X};margin-top:2px}/* 横画面の演奏の場所は、もうノッチを避けた内側にあるので、余白は足さない */
/* 設定「左」: 吊り画面と左右を入れ替える */
${M} [data-combo-pos="LEFT"] [data-rhythm-combo-label]{margin-left:0${X}}${M} [data-combo-pos="CENTER"] [data-rhythm-combo-label]{margin-right:auto${X}}
${M} [data-combo-pos="LEFT"]{left:var(--hl-l)${X};right:auto${X};top:var(--hl-ct)${X};transform:none${X};text-align:left}${tall} [data-combo-pos="LEFT"] [data-rhythm-combo]{font-size:calc(min(46px,11.8cqw)*var(--mh-combo-size,1))${X}}${wide} [data-combo-pos="LEFT"] [data-rhythm-combo]{font-size:calc(min(36px,4.4cqw)*min(1,var(--mh-combo-size,1)))${X}}
/* 横の「左」は、曲名の段と空中の線のあいだ(約50px)に入れるので、数字も下の字も小さく。高さ320の横画面では、下の字は出さない(すぐ下がマスモンの頭) */
${M} [data-rhythm-combo-box]:not([data-combo-pos="CENTER"]):not([data-combo-pos="LEFT"]){text-align:right}
${M} [data-rhythm-combo-label]{width:fit-content;margin:8px 0 0 auto${X};padding-right:2px;font-style:italic;letter-spacing:.2em;font-size:12px;font-weight:900;text-shadow:0 2px 0 ${ink}${X}}
${M} [data-rhythm-combo-label]::after{box-shadow:none${X};transform:skewX(-24deg)}
/* つながっている間は「COMBO」の字が「FULL COMBO」「ALL MARVELOUS」に替わる(2つ重ねて積まない) */
${M} [data-rhythm-combo-box]:is([data-combo-status="FC"],[data-combo-status="AM"]) [data-rhythm-combo-label]{display:none${X}}
${M} [data-rhythm-combo-status-mark]{position:static${X};margin:8px 0 0${X};padding-right:2px;transform:none${X};font-size:clamp(10px,3.1cqw,12px)${X};font-style:italic;letter-spacing:.03em${X};white-space:nowrap;background:none${X};color:#8be9ff${X};-webkit-text-fill-color:currentColor;filter:none${X};animation:none${X};text-shadow:0 2px 0 ${ink}${X}}
${wide} [data-rhythm-combo-status-mark]{font-size:clamp(10px,1.5cqw,12px)${X}}${M}[data-hl-fw] [data-rhythm-combo-status-mark]{transform:scaleX(var(--hl-fc))${X};transform-origin:100% 50%${X}}${M}[data-hl-fw] [data-combo-pos="LEFT"] [data-rhythm-combo-status-mark]{transform-origin:0 50%${X}}${M}[data-hl-fw] [data-combo-pos="CENTER"] [data-rhythm-combo-status-mark]{transform-origin:50% 50%${X}}
${M} [data-rhythm-combo-status-mark="AM"]{color:#ffd2f0${X}}
${wide} [data-combo-pos="CENTER"] :is([data-rhythm-combo-label],[data-rhythm-combo-status-mark]){margin-top:11px${X}}${wide} [data-combo-pos="LEFT"] :is([data-rhythm-combo-label],[data-rhythm-combo-status-mark]){margin-top:7px${X};font-size:10px${X};width:fit-content;transform:scaleX(.8);transform-origin:0 50%}@container (max-height:340px){${wide} [data-combo-pos="LEFT"] :is([data-rhythm-combo-label],[data-rhythm-combo-status-mark]){display:none${X}}}
${M} [data-rhythm-combo-milestone]{display:none}
/* コンボの節目の輪(設定「コンボの節目」): 「刃」では右上のコンボがポーズボタンのすぐ下に来るので、元の右上と同じに輪の上側を消し、横では中心を8px下げる(見張り: rhythm-small-screen-layout-check) */
${M} [data-rhythm-combo-box]:is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]) [data-rhythm-combo-ring]::before{-webkit-mask-image:linear-gradient(to bottom,transparent 0,transparent 45%,#000 62%);mask-image:linear-gradient(to bottom,transparent 0,transparent 45%,#000 62%)}
${wide} [data-rhythm-combo-box]:is([data-combo-pos="AUTO"],[data-combo-pos="RIGHT"],[data-combo-pos="HUD"]) [data-rhythm-combo-ring]{top:calc(32% + 8px)}
${M} [data-hl-cutline]{position:absolute;z-index:31;width:260px;height:9px;margin:-4px 0 0 -130px;background:#fff;clip-path:polygon(0 50%,38% 0,100% 44%,62% 100%);opacity:0;pointer-events:none}
${M} [data-rhythm-lucky-banner]{top:15.5%}
${M} [data-rhythm-lucky-banner] b,${M} [data-rhythm-lucky-banner][data-kind="rush"] b{background:none;color:#fde047;font-style:italic;font-size:15px;letter-spacing:0;text-shadow:0 2px 0 ${ink},2px 0 0 ${ink},-2px 0 0 ${ink},0 -1px 0 ${ink}}
/* ── ジャケット ── */
${M} [data-hl-jacket]{position:absolute;z-index:29;pointer-events:none}
${M} [data-hl-jacket] img{display:block;width:100%;height:100%;object-fit:cover}
${M} [data-hl-screen]{position:absolute;z-index:29;max-width:none;pointer-events:none;visibility:hidden}${M}[data-hl-baked] [data-hl-screen]{visibility:visible}${M}[data-hl-baked] [data-hl-jacket]{visibility:hidden;transform:none${X}}
/* 幕から棒まで飛ぶ絵(飛んでいる間だけ出す)。その間、置いてある方は隠す */
[data-hl-fly]{display:none;position:absolute;z-index:46;pointer-events:none;will-change:transform}${M}[data-hl-flying] [data-hl-fly]{display:block}${M}[data-hl-flying] :is([data-hl-jacket],[data-hl-screen]){visibility:hidden${X}}${M}[data-hl-status="paused"] [data-hl-fly]{visibility:hidden}
[data-hl-fly] img{position:relative;display:block;width:100%;height:100%;object-fit:cover}[data-hl-fly-rim]{position:absolute;inset:0}
@container (max-width:359px){${tall} [data-hl-name][data-len]{padding:4px 8px 4px 7px}}
${M} [data-hl-jacket]{left:calc(2.4cqw + var(--mh-sa-left,0px));top:var(--hl-jt);width:var(--hl-js);height:var(--hl-js);transform:perspective(300px) rotateY(24deg) skewY(-3deg);transform-origin:0 50%;box-shadow:0 0 0 2px #0b0a22,0 0 0 3.5px rgba(103,232,249,.75),7px 7px 0 rgba(5,4,23,.55)}
${wide} [data-hl-jacket]{left:calc(1.6cqw + var(--mh-sa-left,0px))}
/* 吊り棒: 曲名の段のすぐ下に渡し、短い線で画面を吊る。棒も線も字にはかからない */
${M} [data-hl-rail]{position:absolute;z-index:30;left:0;top:var(--hl-rt);width:calc(var(--hl-js) + 2.4cqw + 6px + var(--mh-sa-left,0px));height:3px;background:linear-gradient(180deg,#c3cdf5 0 1px,#5b6690 1px);pointer-events:none}
${M} [data-hl-rail]::before,${M} [data-hl-rail]::after{content:"";position:absolute;top:3px;width:2px;height:calc(var(--hl-jt) - var(--hl-rt) - 6px);background:rgba(160,220,255,.8)}
${M} [data-hl-rail]::before{left:calc(2.4cqw + var(--mh-sa-left,0px) + var(--hl-js)*.12)}${M} [data-hl-rail]::after{left:calc(2.4cqw + var(--mh-sa-left,0px) + var(--hl-js)*.7)}
/* コンボを左に出す設定のときは、画面を右の列に吊る(左右を入れ替える) */
${M}[data-hl-hang="right"] [data-hl-jacket]{left:auto;right:calc(2.4cqw + var(--mh-sa-right,0px));transform:perspective(300px) rotateY(-24deg) skewY(3deg);transform-origin:100% 50%;box-shadow:0 0 0 2px #0b0a22,0 0 0 3.5px rgba(103,232,249,.75),-7px 7px 0 rgba(5,4,23,.55)}
${M}[data-hl-hang="right"] [data-hl-rail]{left:auto;right:0;transform:scaleX(-1)}
${tall}[data-hl-hang="right"]{--hl-rt:calc(var(--hl-top) + 95px);--hl-jt:max(13.8cqh,calc(var(--hl-rt) + 9px))}${wide}[data-hl-hang="right"] [data-combo-pos="LEFT"]{top:calc(var(--hl-top) + 90px)${X}}${wide}[data-hl-hang="right"]{--hl-js:min(8.6cqw,17.6cqh,calc(52cqh - var(--hl-jt) - 13px))}
${tall}[data-hl-hang="right"][data-hl-marks]{--hl-ct:round(max(13.6cqh,calc(var(--hl-top) + 106px)),1px)}${wide}[data-hl-hang="right"][data-hl-marks] [data-rhythm-play-mode]{left:calc(var(--hl-l) + 90px);flex-direction:row;top:calc(var(--hl-top) + 73px)}
/* マルチ: 左の列には順位の板が入るので、吊り画面は出さず、マスモンを板の下へ下げる */
${M}[data-hl-multi] :is([data-hl-rail],[data-hl-jacket],[data-hl-screen]){display:none}
/* 道が大きく動く段(SINGULARITY。印 data-rhythm-view-wild は 30-rhythm-play.jsx が付ける): マスモンは薄くして道の奥に立つ(2026-12-23 社長の選択「B 道の奥へ置く」・r1223-018)。
   ジャケットも道の奥に吊る(同日 社長「ジャケット出したい」・r1223-168)。絵(data-hl-screen)は演奏の場所の中へ置くので、道がどう動いても、道とノーツが必ず手前を通る。測るための元の絵は見せない */
${M}[data-rhythm-view-wild="1"] [data-hl-jacket]{visibility:hidden${X}}${M}[data-rhythm-view-wild="1"] [data-hl-screen]{z-index:-1}${M}[data-rhythm-view-wild="1"] [data-rhythm-side-monsters]{z-index:-1;opacity:.7}
/* 順位の板は左上の表示のすぐ下から始まり、道に当たるまでの行だけ出る。曲名の段を足したぶんを詰めて、前の表示と同じ行数(SE の縦4・横5)を出す */
${M}[data-hl-multi] [data-rhythm-hud-row2]{margin-top:4px${X}}${M}[data-hl-multi] [data-rhythm-hud-songline]{top:calc(100% + 1px)}${wide}[data-hl-multi]{--hl-rk:clamp(38px,10.4cqh,44px)}${wide}[data-hl-multi] [data-rhythm-hud-row2]{margin-top:-2px${X}}${wide}[data-hl-multi] [data-rhythm-hud-left]>div>div:first-child{align-items:start}
${tall}[data-hl-multi]{--hl-mt:max(25.2cqh,min(31.5cqh,calc(var(--hl-top) + 236px)))}
/* ── マスモン: 足もとの板と光。体は動かさない(位置・大きさ・光だけ) ── */
/* 層の決まり: 足もとの板・光・能力の札は、1つずつ小さな層にして曲の前から作っておく。まとめると、下の全画面の層にくっついて画面1枚ぶんの合成が毎コマ増える(12/22 に測って見つけた)。
   光と札の出し入れは透明度だけ(取った瞬間に、塗り直しも層の作り直しも起こさない)。斜めの切り抜きは中の ::before へ掛ける(層そのものに掛けると、切り抜き用の層がもう1枚付く) */
${M} [data-rhythm-side-monster]{will-change:auto;opacity:1${X};animation:none${X};transform-origin:50% 100%}
${M} [data-rhythm-side-monster]:not([data-rhythm-side-active="1"]) :is([data-rhythm-side-monster-art],[data-hl-foot]){opacity:min(1,calc(var(--rhythm-side-opacity,.8)*1.25))}
${M} [data-rhythm-side-monster]::after{content:none${X}}
${M} [data-rhythm-side-monster][data-rhythm-side-monster] [data-rhythm-side-monster-art]{position:relative;transform:none;transition:none${X};will-change:transform;transform-origin:50% 100%}
${M} [data-hl-foot]{position:absolute;left:-8%;right:-8%;bottom:-7%;height:9%;will-change:transform}
${M} [data-hl-foot]::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,var(--fc,#8791b5) 0 44%,rgba(5,4,23,.82) 44%);clip-path:polygon(9% 0,100% 0,91% 100%,0 100%)}
${M} [data-hl-glow]{position:absolute;left:-34%;right:-34%;bottom:-22%;height:52%;background:radial-gradient(50% 50% at 50% 62%,var(--mc,#67e8f9) 0,transparent 100%);opacity:0;will-change:opacity}
${M} [data-hl-beam]{position:absolute;left:4%;right:4%;bottom:-3%;height:150%;opacity:0;will-change:opacity}
${M} [data-hl-beam]::before{content:"";position:absolute;inset:0;background:linear-gradient(0deg,var(--mc,#67e8f9) 0,transparent 100%);clip-path:polygon(0 0,100% 0,82% 100%,18% 100%)}
${M} [data-rhythm-side-phase="done"] [data-hl-foot]{--fc:var(--mc)}
${M} [data-rhythm-side-phase="done"] [data-hl-glow]{opacity:.6}
${M} [data-rhythm-side-active="1"] [data-hl-glow],${M} [data-rhythm-side-hit="1"] [data-hl-glow]{opacity:1}
${M} [data-rhythm-side-active="1"] [data-hl-beam],${M} [data-rhythm-side-hit="1"] [data-hl-beam]{opacity:.6}
/* 大きくするのは体だけ(足もとの板と札は動かさない)。拍の上下は transform、大きさは scale で持ち、重ねて効かせる */
${M} [data-rhythm-side-monster][data-rhythm-side-active="1"] [data-rhythm-side-monster-art]{scale:1.13}${M} [data-rhythm-side-monster][data-rhythm-side-active="1"]{z-index:2}
/* モンスターノーツを取った瞬間、本人が前へ出る。大きくなる向きは画面の端の側と上が主で、道のふちに収める(35%・65% の軸)。右の上はコンボがあるので、上へは少しだけ */
${M} [data-rhythm-side-monster]{--hl-big:1.2;--hl-up:-4%}${M}[data-hl-step="big"] [data-rhythm-side-monster]{--hl-big:1.36}
${tall}[data-hl-step="big"] :is(${mon(1)},${mon(2)}){--hl-big:1.24;--hl-up:8%}${wide}[data-hl-step="big"] [data-rhythm-side-monster]{--hl-up:2%}
${M} :is(${mon(1)},${mon(3)})[data-rhythm-side-monster] [data-rhythm-side-monster-art]{transform-origin:35% 100%}${M} :is(${mon(2)},${mon(4)})[data-rhythm-side-monster] [data-rhythm-side-monster-art]{transform-origin:65% 100%}
${M} [data-rhythm-side-monster][data-rhythm-side-hit="1"]{z-index:3;animation:none${X}}
${M} [data-rhythm-side-monster][data-rhythm-side-hit="1"] [data-rhythm-side-monster-art]{animation:mhHlStep 700ms cubic-bezier(.2,.8,.2,1) 1}
@keyframes mhHlStep{0%{translate:0 0;scale:1}14%,66%{translate:0 var(--hl-up);scale:var(--hl-big)}100%{translate:0 0;scale:1.13}}
${M} [data-hl-secs]{position:absolute;z-index:8;top:-4%;left:-2%;contain:strict;width:2.35em;height:1.17em;font-size:clamp(14px,4.8cqw,18px);font-weight:900;font-style:italic;letter-spacing:-.03em;line-height:1.17em;text-align:center;font-variant-numeric:tabular-nums;color:var(--hl-gold);opacity:0;will-change:opacity}
${M} [data-hl-secs]::before{content:"";position:absolute;inset:0;z-index:-1;background:rgba(5,4,23,.88);clip-path:polygon(5px 0,100% 0,calc(100% - 5px) 100%,0 100%)}
${M} :is(${mon(2)},${mon(4)}) [data-hl-secs]{left:auto;right:-2%}${wide} [data-hl-secs]{font-size:clamp(13px,2.1cqw,18px)}${wide} :is(${mon(3)},${mon(4)}) [data-hl-secs]{top:-20%}
${M} [data-hl-name]{position:absolute;z-index:9;left:50%;top:97%;opacity:0;will-change:transform,opacity;white-space:nowrap;font-weight:900;font-style:italic;font-size:clamp(14px,4.4cqw,17px);line-height:1;color:${ink};padding:5px 13px 5px 11px;transform:translateX(-50%)}
${M} [data-hl-name]::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--mc);clip-path:polygon(7px 0,100% 0,calc(100% - 7px) 100%,0 100%)}
/* 設定の「能力のカットイン」を切っている人には、能力の名前の札を出さない(残り秒は出る) */
${M}[data-hl-tag-off] [data-hl-name]{display:none}
${M} [data-rhythm-side-active="1"] [data-hl-name],${M} [data-rhythm-side-hit="1"] [data-hl-name]{opacity:1}
${M} [data-rhythm-side-hit="1"] [data-hl-name]{animation:mhHlTag 260ms cubic-bezier(.2,.9,.2,1) 1}
@keyframes mhHlTag{from{scale:.1 1}60%{scale:1.1}}
${M} [data-rhythm-ability-flash]{display:none}
${M} [data-hl-name][data-len="4"]{font-size:clamp(10px,3.3cqw,13px);padding:4px 7px 4px 6px}${wide} [data-hl-name][data-len="4"]{font-size:13px}
/* 横の内側の2体は、足もとの下がすぐ道・外側がとなりのマスモンなので、本人の体の下のほうへ重ねる */
${wide} [data-hl-name]{font-size:clamp(11px,2cqw,17px)}${wide} :is(${mon(1)},${mon(2)}) [data-hl-name]{top:66%}
/* 四隅で構える */
${tall} ${mon(1)}{left:1.4cqw${X};top:var(--hl-mt)${X};width:var(--hl-m1)${X};height:var(--hl-m1)${X}}
${tall} ${mon(2)}{left:auto${X};right:1.4cqw${X};top:var(--hl-mt)${X};width:var(--hl-m1)${X};height:var(--hl-m1)${X}}
${tall} ${mon(3)}{left:.8cqw${X};top:calc(var(--hl-mt) + var(--hl-m1) + 4.6cqh)${X};width:var(--hl-m3)${X};height:var(--hl-m3)${X}}
${tall} ${mon(4)}{left:auto${X};right:.8cqw${X};top:calc(var(--hl-mt) + var(--hl-m1) + 4.6cqh)${X};width:var(--hl-m3)${X};height:var(--hl-m3)${X}}
${wide} ${mon(1)}{left:10.8cqw${X};top:45%${X};width:7.4cqw${X};height:7.4cqw${X}}
${wide} ${mon(2)}{left:auto${X};right:10.8cqw${X};top:45%${X};width:7.4cqw${X};height:7.4cqw${X}}
${wide} ${mon(3)}{left:1cqw${X};top:52%${X};width:9cqw${X};height:9cqw${X}}
${wide} ${mon(4)}{left:auto${X};right:1cqw${X};top:52%${X};width:9cqw${X};height:9cqw${X}}
/* マルチの横画面: 左の列は順位の板(幅98・最大5行)なので、左の2体は板の右どなりと、板の下へ */
${wide}[data-hl-multi] ${mon(1)}{left:calc(118px + var(--mh-sa-left,0px))${X};top:calc(50.5cqh - min(6.4cqw,54px))${X};width:min(6.4cqw,54px)${X};height:min(6.4cqw,54px)${X}}
${wide}[data-hl-multi] ${mon(3)}{top:calc(var(--hl-top) + 226px)${X};width:min(6.2cqw,52px)${X};height:min(6.2cqw,52px)${X}}
/* 順位の板も、角を立てて左に色の線を引く(演奏画面の外から重ねている部品。60-app.jsx で main のとなりに置く) */
main[data-rhythm-hud-look]~[data-rhythm-multi-live] [data-rhythm-multi-live-row]{border-width:0 0 0 3px;border-color:#5b6690;border-radius:0;background:rgba(5,4,23,.82)}
main[data-rhythm-hud-look]~[data-rhythm-multi-live] [data-rhythm-multi-live-row][data-self="1"]{border-color:#67e8f9;background:linear-gradient(90deg,#0b5f78,rgba(11,95,120,.7))}
${M} ${mon(1)}{--mc:${RHYTHM_HUD_LOOK_MON_COLORS[0]}}${M} ${mon(2)}{--mc:${RHYTHM_HUD_LOOK_MON_COLORS[1]}}${M} ${mon(3)}{--mc:${RHYTHM_HUD_LOOK_MON_COLORS[2]}}${M} ${mon(4)}{--mc:${RHYTHM_HUD_LOOK_MON_COLORS[3]}}
/* ── 3・2・1 ── */
${M} [data-rhythm-countdown]{background:none${X}}
${M} [data-rhythm-countdown]>small{display:none}
${M} [data-rhythm-countdown-step]{position:relative;font-size:clamp(110px,38cqw,170px)${X};font-style:italic;letter-spacing:-.05em${X};-webkit-text-stroke:12px ${ink};paint-order:stroke fill;text-shadow:0 8px 0 ${ink}${X};animation:mhHlCount 800ms cubic-bezier(.2,.9,.2,1) both}
${wide} [data-rhythm-countdown-step]{font-size:130px${X}}
${M} [data-rhythm-countdown-step][data-step="READY"]{font-size:clamp(48px,16.5cqw,76px)${X};letter-spacing:-.02em${X}}
${wide} [data-rhythm-countdown-step][data-step="READY"]{font-size:72px${X}}
@keyframes mhHlCount{0%{opacity:0;transform:scale(2.1)}16%{opacity:1;transform:scale(.95)}26%{transform:scale(1)}82%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(.9)}}
${M} [data-hl-count-cut]{position:absolute;left:50%;top:50%;width:150%;height:4px;margin:-2px 0 0 -75%;background:linear-gradient(90deg,transparent,#fff 30% 70%,transparent);animation:mhHlSlash 420ms cubic-bezier(.3,.1,.2,1) both}
@keyframes mhHlSlash{0%{opacity:1;transform:rotate(-21deg) translateX(-60%) scaleX(.1)}45%{opacity:1;transform:rotate(-21deg) translateX(0) scaleX(1)}100%{opacity:0;transform:rotate(-21deg) translateX(50%) scaleX(.2)}}
/* ── 始まりの幕 ── */
[data-hl-intro]{position:absolute;inset:0;z-index:45;overflow:hidden;background:none${X}}
[data-hl-intro],[data-hl-intro][data-intro-closing="1"]{animation:none${X}}
[data-hl-half]{position:absolute;inset:0;background:#0b0922 center/cover no-repeat;will-change:transform}
[data-hl-half="a"]{clip-path:polygon(0 0,100% 0,100% 46%,0 62%)}
[data-hl-half="b"]{clip-path:polygon(0 61.8%,100% 45.8%,100% 100%,0 100%)}
[data-hl-wide] [data-hl-half="a"]{clip-path:polygon(0 0,54% 0,40% 100%,0 100%)}
[data-hl-wide] [data-hl-half="b"]{clip-path:polygon(53.8% 0,100% 0,100% 100%,39.8% 100%)}
@keyframes mhHlOpenA{to{transform:translate(14%,-64%)}}@keyframes mhHlOpenB{to{transform:translate(-14%,56%)}}
@keyframes mhHlOpenAw{to{transform:translate(-58%,12%)}}@keyframes mhHlOpenBw{to{transform:translate(64%,-12%)}}
[data-hl-intro][data-intro-closing="1"] [data-hl-half="a"]{animation:mhHlOpenA var(--intro-close-ms,240ms) cubic-bezier(.55,0,.85,.35) both}
[data-hl-intro][data-intro-closing="1"] [data-hl-half="b"]{animation:mhHlOpenB var(--intro-close-ms,240ms) cubic-bezier(.55,0,.85,.35) both}
[data-hl-intro][data-hl-wide][data-intro-closing="1"] [data-hl-half="a"]{animation-name:mhHlOpenAw}[data-hl-intro][data-hl-wide][data-intro-closing="1"] [data-hl-half="b"]{animation-name:mhHlOpenBw}
[data-hl-slash]{position:absolute;left:var(--hl-cx);top:var(--hl-cy);width:var(--hl-len);height:4px;margin:-2px 0 0 calc(var(--hl-len)*-.5);background:#fff;transform:rotate(var(--hl-deg)) scaleX(1);animation:mhHlDraw .16s cubic-bezier(.3,0,.1,1) .02s both}
[data-hl-slash]::before{content:"";position:absolute;left:0;right:0;top:-15px;height:34px;background:#fff;animation:mhHlFlash .3s ease-out .08s both}
[data-hl-slash]::after{content:"";position:absolute;left:0;right:0;top:6px;height:10px;background:var(--hl-dc,#67e8f9)}
@keyframes mhHlDraw{from{transform:rotate(var(--hl-deg)) scaleX(0)}}@keyframes mhHlFlash{from{opacity:1}to{opacity:0}}
[data-hl-cover] [data-hl-slash]{display:none}
[data-intro-closing="1"] [data-hl-slash]{animation:mhHlGone .16s linear both}
[data-intro-closing="1"] [data-hl-slash]::before{animation:mhHlFlash .16s ease-out both}
@keyframes mhHlGone{to{opacity:0}}
[data-hl-intro-art]{position:absolute${X};left:50%;top:29%;width:min(68%,300px);aspect-ratio:1/1;margin-left:calc(min(68%,300px)*-.5);overflow:visible${X};box-shadow:0 0 0 3px #fff,10px 10px 0 3px ${ink}${X};animation:mhHlCard .36s cubic-bezier(.15,.9,.25,1) .08s both${X};translate:0 -50%}
[data-hl-intro-art] img{display:block;width:100%;height:100%;object-fit:cover}
@keyframes mhHlCard{from{opacity:0;transform:translateX(64px) scale(1.1)}}
[data-hl-intro-text]{position:absolute${X};left:24px;right:24px;top:64%;animation:none${X};text-align:left}
[data-hl-intro-text] [data-rhythm-song-intro-title]{display:block;font-weight:900;font-style:italic;line-height:1.08;letter-spacing:-.03em;color:#fff;white-space:nowrap;overflow-wrap:anywhere;text-shadow:0 3px 0 ${ink},3px 5px 0 rgba(103,232,249,.4);animation:mhHlWipe .3s cubic-bezier(.2,.8,.2,1) .18s both}
@keyframes mhHlWipe{from{clip-path:inset(-10% 100% -20% 0);transform:translateX(-22px)}to{clip-path:inset(-10% -6% -20% -2%);transform:none}}
[data-hl-intro-text] [data-rhythm-song-intro-credit]{margin:7px 0 0;font-size:12px;font-weight:700;line-height:1.4;color:#d5dcf2;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;animation:mhHlUp .26s ease-out .34s both}
[data-hl-plate]{display:inline-flex;align-items:baseline;gap:10px;margin-top:14px;padding:7px 24px 8px 16px;font-style:italic;font-weight:900;line-height:1;color:#fff;background:var(--hl-dc,#b3122f);clip-path:polygon(13px 0,100% 0,calc(100% - 13px) 100%,0 100%);animation:mhHlUp .26s cubic-bezier(.2,.9,.2,1) .28s both}
[data-hl-plate] span{font-size:22px;padding-left:6px}[data-hl-plate] b{font-size:42px;letter-spacing:-.04em;font-variant-numeric:tabular-nums}[data-hl-plate] small{font-size:15px;margin-right:2px}
@keyframes mhHlUp{from{opacity:0;transform:translateX(-26px)}}
[data-hl-intro-hint]{position:absolute;left:0;right:0;bottom:calc(18px + var(--mh-sa-bottom,0px));text-align:center;font-size:11px;font-weight:700;color:#b9c3e2}
[data-hl-wide] [data-hl-intro-art]{left:23.5%;top:50%;width:auto;height:60%;margin-left:0;translate:-50% -50%}
[data-hl-wide] [data-hl-intro-text]{left:51%;right:calc(20px + var(--mh-sa-right,0px));top:50%;transform:translateY(-50%)}
[data-hl-wide] [data-hl-intro-hint]{bottom:10px;left:51%;right:20px;text-align:left}
[data-hl-intro][data-intro-short="1"] :is([data-hl-intro-art],[data-rhythm-song-intro-title],[data-hl-plate],[data-rhythm-song-intro-credit]){animation-duration:.2s${X};animation-delay:.1s${X}}
[data-hl-intro][data-intro-closing="1"] [data-hl-intro-text],[data-hl-intro][data-intro-closing="1"] [data-hl-intro-hint]{animation:mhHlGone .1s linear both${X}}
/* ── 曲の終わり: 表示が左右へ引っ込むだけ。字・光・結果へのつなぎは、曲の終わりの演出(RhythmCelebrateFx)の側が持つ(12/22 社長の選択) ── */
${M}[data-hl-status="celebrate"] :is([data-rhythm-hud-left],[data-rhythm-hud-right],[data-rhythm-song-clock],[data-hl-line],[data-hl-left],[data-hl-record],[data-hl-rail],[data-hl-jacket],[data-hl-screen],[data-rhythm-combo-box]){transition:translate .3s cubic-bezier(.6,0,.9,.4),opacity .3s linear;opacity:0${X}}
${M}[data-hl-status="celebrate"] :is([data-rhythm-ability-badge],[data-hl-name],[data-hl-secs]){display:none}
${M}[data-hl-status="celebrate"] :is([data-rhythm-hud-left],[data-hl-rail],[data-hl-jacket],[data-hl-screen]){translate:-190px 0}${M}[data-hl-status="celebrate"] :is([data-rhythm-hud-right],[data-hl-left],[data-hl-record],[data-rhythm-combo-box]){translate:190px 0}
${M} [data-rhythm-life-down-slam] b{font-style:italic;letter-spacing:-.04em;background:none;color:#ff5d7a;-webkit-text-stroke:8px ${ink};paint-order:stroke fill;text-shadow:0 6px 0 ${ink};filter:none}
${M} [data-rhythm-life-down-slam] small{display:none}
/* 一時停止の窓が出ている間は、同じ中身が窓にあるので表示をしまう(RHYTHM_PAUSE_CSS と同じ考え)。再開の 3・2・1 の間(count)は、もう出しておく */
${M}[data-hl-status="paused"] :is([data-rhythm-song-clock],[data-hl-line],[data-hl-left],[data-hl-record],[data-hl-rail],[data-hl-jacket],[data-hl-screen],[data-rhythm-combo-box]){visibility:hidden${X}}
/* ── ダンジョンの札(ライフ +10・盾 など。39-rhythm-dungeon-effects-ui.jsx): 道の上でなく、縦はライフの刃と残り時間のすぐ下、横は動かない難易度と曲名の段と入れ替わる。
   上の段に起きたこと・下の段に何の力か(rhythmHudLookPop が分け、道へ入る長さなら横に詰める) ── */
${M} [data-rhythm-dungeon-pop]{left:auto;right:var(--hl-r);top:calc(var(--hl-top) + 73px)${X};z-index:34;padding:3px 9px 3px 11px;border:0;border-radius:0;box-shadow:none;text-align:right;font-style:italic;line-height:1.1;transform:scaleX(var(--hl-pk,1))${X};transform-origin:100% 0;clip-path:polygon(6px 0,100% 0,calc(100% - 6px) 100%,0 100%)}
${M} [data-rhythm-dungeon-pop] :is(b,small){display:block;font-weight:900}${M} [data-rhythm-dungeon-pop] b{font-size:14px}${M} [data-rhythm-dungeon-pop] small{font-size:10px;opacity:.9}
${M} [data-rhythm-dungeon-pop][data-tone="heal"]{background:#07573f}${M} [data-rhythm-dungeon-pop][data-tone="guard"]{background:#0b4a72}${M} [data-rhythm-dungeon-pop][data-tone="none"]{background:#1a2238}
${wide} [data-rhythm-dungeon-pop]{right:auto;left:calc(var(--hl-l) - 4px);top:calc(var(--hl-top) + 54px)${X};text-align:left;transform-origin:0 0}
/* ── 控えめの設定 ── */
${M}[data-rhythm-lightweight="true"] :is([data-hl-glow],[data-hl-beam]),${M}[data-rhythm-effect="MINIMAL"] :is([data-hl-glow],[data-hl-beam]){display:none}
${M}[data-rhythm-lightweight="true"] :is([data-hl-left] b,[data-rhythm-life-value],[data-rhythm-side-monster]),${M}[data-rhythm-effect="MINIMAL"] :is([data-hl-left] b,[data-rhythm-life-value]){animation:none${X}}
@media (prefers-reduced-motion:reduce){[data-hl-half],[data-hl-slash],[data-hl-intro-art],[data-hl-intro-text] *,${M} [data-hl-left] b,${M} [data-rhythm-countdown-step],${M} [data-hl-count-cut]{animation:none${X}}}
`;})();

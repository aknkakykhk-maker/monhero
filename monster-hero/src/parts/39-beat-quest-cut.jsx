// ── ビートクエストの切り替え(出会い): 物語・地図・前の戦い → 戦い、戦い → 結果・物語・地図(社長 r1226-219「いきなり変わる。暗転やエンカウントのようなアクセントがほしい」) ──
// 画面の部品とは別の1枚を .mh-app の直下に重ねる。流れは 閉じる → 真っ暗 →(裏で画面を替える)→ 敵の影と名前 → 色が戻る → 開く。
//   重い用意(戦いの画面・絵・音・曲の先読み)は、真っ暗の裏で済ませる。閉じる間だけ1コマずつ描き、画面を替えた後は端末まかせの動き(animate)だけにするので、重くても止まって見えない
//   画面を替える仕事(swap)は必ず1回呼ぶ。演出が作れない時・途中で失敗した時も、替えることは止めない
// 見え方は社長が選んだ「音の波」(r1226-249)。波の形と色は 39-beat-quest-wave-kit.jsx(敵が消える演出・ガッツをためる演出と同じ)
const BEAT_QUEST_CUT = { on: null, hold: null, met: new Set() /* この画面を開いている間に、登場を見せたボス */ };
// 時刻(ms)。shut … 閉じ終わり・hit … 影と名前が出る・lit … 色が戻る・open … 開き始め・end … 終わり
const BEAT_QUEST_CUT_T = Object.freeze({
  foe: { shut: 270, hit: 320, lit: 510, open: 610, end: 820 },
  first: { shut: 360, hit: 460, lit: 840, open: 1060, end: 1320 },
  boss: { shut: 340, rise: 460, hit: 980, lit: 1130, plate: 1390, open: 2380, end: 2640 },
  again: { shut: 340, rise: 420, hit: 620, lit: 740, plate: 860, open: 1330, end: 1560 }, // 同じボスへの2回目から・やり直し
  quick: { shut: 170, open: 200, end: 400 },
  back: { shut: 230, open: 270, end: 520 },
  fade: { shut: 170, open: 200, end: 400 }, // 演出「短く」「なし」・動きを減らす設定。暗転だけ
});
// 音 [時刻の名前, ずれ ms, 音, 大きさ dB]。今ある音で仮に組んだ物(物語の音の作り直しと合わせる)
const BEAT_QUEST_CUT_SE = Object.freeze({
  foe: [['', 0, 'k-sound-1', -9], ['', 30, 'foe-wave', -9], ['hit', 0, 'low-1', -1], ['hit', 0, 'k-body-1', -7], ['lit', 0, 'rise', -13]],
    first: [['', 0, 'k-sound-1', -9], ['', 40, 'foe-wave', -8], ['hit', 0, 'low-2', -1], ['hit', 0, 'k-body-1', -6], ['lit', 0, 'rise', -11]],
    boss: [['', 0, 'k-sound-2', -8], ['', 40, 'foe-wave', -6], ['rise', 0, 'k-quake-2', -8], ['hit', 0, 'boss-slam', 0], ['hit', 20, 'low-3', -3], ['plate', 0, 'mb-p-clang', -3], ['plate', 0, 'low-1', -4]],
    quick: [['', 0, 'k-sound-1', -13]], back: [['', 0, 'bit-note', -8], ['', 0, 'k-gust-1', -17]], fade: [],
});
// kinds … 要る種類だけ。戦いを閉じた後に全部を読み直すと、手放した音がまた残る(beat-quest-se-hold-check.js)
const beatQuestCutSeLoad = (kinds) => { if (typeof Audio_ !== 'object' || !Audio_ || typeof Audio_.preloadSE !== 'function') return; new Set(kinds.flatMap((k) => BEAT_QUEST_CUT_SE[k] || []).map((x) => x[2])).forEach((n) => Audio_.preloadSE(beatQuestSeFile(n))); };

const BEAT_QUEST_CUT_CSS = `
.bqcut{position:absolute;inset:0;z-index:41000;overflow:hidden;container:bqcut / size;touch-action:none;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
.bqcut>canvas{position:absolute;inset:0;width:100%;height:100%}
.bqcut .dk{position:absolute;inset:0;background:#07050d;opacity:0}
.bqcut .bg{position:absolute;inset:-3%;background:var(--bg) center 62%/cover no-repeat;opacity:0}
.bqcut .rg{position:absolute;left:50%;top:44%;width:60cqmax;height:60cqmax;margin:-30cqmax 0 0 -30cqmax;border-radius:50%;border:3px solid #ffe2a0;opacity:0}
.bqcut .rg.r2{border-color:#8fd8ff;border-width:2px}
.bqcut .hl{position:absolute;left:50%;top:44%;width:96cqmin;height:96cqmin;margin:-48cqmin 0 0 -48cqmin;border-radius:50%;background:radial-gradient(closest-side,#e4ccffb8,#8d6bff70 46%,transparent);opacity:0}
.bqcut.boss .hl{width:150cqmin;height:150cqmin;margin:-75cqmin 0 0 -75cqmin;background:radial-gradient(closest-side,#fff6d8c0,var(--gl,#ffb27a) 26%,transparent)}
.bqcut>.elb{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bqcut .fg{position:absolute;left:0;right:0;top:12%;height:52%;transform-origin:50% 100%;opacity:0}
.bqcut.boss .fg{left:-26%;right:-26%;top:5%;height:74%}
.bqcut .fg img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqcut .fg .sh{filter:brightness(0)}.bqcut .fg .lt{opacity:0}.bqcut .fg .ey{opacity:0}
.bqcut .nm{position:absolute;left:0;right:0;top:67%;margin:0;padding:9px 10px 11px;text-align:center;color:#fff3d6;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 12px / 0 stretch;opacity:0}
.bqcut .nm small{display:block;font:900 13px/1.3 var(--bq-serif);color:#ffd58a;letter-spacing:.2em}
.bqcut .nm b{display:block;font:900 min(8.6cqw,34px,calc(90cqw/var(--n)))/1.2 var(--bq-serif);white-space:nowrap}
.bqcut.boss .nm{top:73%;opacity:1;border-image:none;--ph:min(27cqw,22cqh)}
@container bqcut (min-aspect-ratio:1/1){.bqcut .fg{top:5%;height:66%}.bqcut.boss .fg{top:-4%;height:86%}.bqcut .nm{top:72%;padding:6px 10px 8px}.bqcut.boss .nm{top:62%;left:6%;right:6%;--ph:34cqh}.bqcut .nm b{font-size:min(5cqw,34px)}}
`;
// 今見えている、いちばん大きい絵(img か CSS の背景)を探して、見えているとおりの置き方で写す。波の「ゆがみ」を作るのに使う。読み終わるまでは null(ゆがみ無しで進む)
const beatQuestCutPic = (root, host) => {
  const R = host.getBoundingClientRect(), W = host.clientWidth, H = host.clientHeight, turned = host.getAttribute('data-mh-view-rotation') === 'true', box = { pic: null }; let best = null;
  for (const n of root.querySelectorAll('img,[style*="background"],[class*="bg"],[class*="field"],[class*="scene"]')) {
    const r = n.getBoundingClientRect(), b = turned ? { x: r.top - R.top, y: R.right - r.right, w: r.height, h: r.width } : { x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height };
    const part = Math.max(0, Math.min(W, b.x + b.w) - Math.max(0, b.x)) * Math.max(0, Math.min(H, b.y + b.h) - Math.max(0, b.y)); if (part < W * H * 0.3 || (best && part <= best.part)) continue;
    const s = getComputedStyle(n), img = n.tagName === 'IMG', m = img ? null : /url\("?([^")]+)"?\)/.exec(s.backgroundImage || ''), src = img ? n.currentSrc || n.src : m && m[1]; if (!src || s.visibility === 'hidden') continue;
    best = { part, b, src, fit: img ? s.objectFit : /contain/.test(s.backgroundSize) ? 'contain' : 'cover', pos: (img ? s.objectPosition : (s.backgroundPosition || '').split(',').pop().trim()) || '50% 50%' };
  }
  // 台本の背景を指定している要素だけを使う。面積で会話窓の木目を拾わない。
  box.sceneCss=root.querySelector('[data-story-bg]')?.style.getPropertyValue('--story-bg') || '';
  if (!best) return box;
  const im = new Image(); im.onload = () => {
    try {
      const { b, fit, pos } = best, c = document.createElement('canvas'), iw = im.naturalWidth, ih = im.naturalHeight, k = (fit === 'contain' ? Math.min : Math.max)(b.w / iw, b.h / ih), [px, py] = pos.split(' ').map((v) => (/%$/.test(v) ? parseFloat(v) / 100 : 0.5));
      c.width = W; c.height = H; const x = c.getContext('2d'); x.rect(b.x, b.y, b.w, b.h); x.clip(); x.drawImage(im, b.x + (b.w - iw * k) * px, b.y + (b.h - ih * k) * (Number.isFinite(py) ? py : 0.5), iw * k, ih * k); box.pic = c;
    } catch (_) { /* 写せない絵は、ゆがみ無し */ }
  }; im.src = best.src; return box;
};
const beatQuestCutDraw = {
  // 閉じる: 真ん中から波が3つ広がる。波の所は絵がゆがみ、最後の波の内側から暗くなる
  wave: (g, W, H, p, pic, soft) => {
    const cx = W / 2, cy = H * 0.44, far = Math.hypot(W, H) * 0.62, ease = (v) => 1 - (1 - v) ** 2.1; g.clearRect(0, 0, W, H);
    g.fillStyle = `rgba(7,5,13,${0.42 * p})`; g.fillRect(0, 0, W, H);
    const wide = Math.max(26, Math.min(W, H) * 0.15), n = soft ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const v = Math.min(1, Math.max(0, (p - i * 0.15) / 0.7)); if (v <= 0 || v >= 1) continue; const r = far * ease(v), amp = 5 + 13 * (1 - v);
      if (pic) { g.save(); g.beginPath(); g.arc(cx, cy, r + wide / 2, 0, Math.PI * 2); g.arc(cx, cy, Math.max(0, r - wide / 2), 0, Math.PI * 2, true); g.clip(); const k = 1 + 0.13 * (1 - v * 0.5); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -cy); g.drawImage(pic, 0, 0, W, H); g.restore(); }
      g.save(); g.globalCompositeOperation = 'lighter'; const c = [BEAT_QUEST_WAVE_INK.gold, BEAT_QUEST_WAVE_INK.blue, BEAT_QUEST_WAVE_INK.violet][i], a = 1 - v * 0.55;
      beatQuestWavePath(g, cx, cy, r, amp); g.strokeStyle = `rgba(${c},${0.2 * a})`; g.lineWidth = 15; g.stroke(); g.strokeStyle = `rgba(${c},${0.95 * a})`; g.lineWidth = 3; g.stroke(); g.restore();
    }
    const d = Math.min(1, Math.max(0, (p - (soft ? 0.12 : 0.34)) / 0.66)), r = far * 1.12 * d ** 1.25; if (d > 0) { const q = g.createRadialGradient(cx, cy, r * 0.72, cx, cy, r + 1); q.addColorStop(0, '#07050d'); q.addColorStop(1, 'rgba(7,5,13,0)'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r + 1, 0, Math.PI * 2); g.fill(); }
    if (p > 0.86) { g.fillStyle = `rgba(7,5,13,${(p - 0.86) / 0.14})`; g.fillRect(0, 0, W, H); }
  },
  fade: (g, W, H, p) => { g.clearRect(0, 0, W, H); g.fillStyle = `rgba(7,5,13,${p})`; g.fillRect(0, 0, W, H); },
};
const beatQuestCutHost = () => (typeof document === 'undefined' ? null : document.querySelector('.mh-app[data-mh-view-rotation]') || document.body);
// お話が閉じる瞬間に呼ぶ: お話の画面をそのまま写して上に置き、次の切り替えが閉じ終わるまで持つ(後ろの地図が一瞬見えないように)。続きが来なければ自分で消える
const beatQuestCutHold = (afterGift = false, story = false) => {
  try {
    const host = beatQuestCutHost(), root = typeof document === 'undefined' ? null : document.querySelector('[data-event-story]'); if (!host || !root || BEAT_QUEST_CUT.on || BEAT_QUEST_CUT.hold) return;
    const box = beatQuestCutPic(root, host), pic = document.createElement('div'); pic.className = 'bqcut-hold'; pic.setAttribute('data-beat-quest-cut-hold', ''); pic.setAttribute('aria-hidden', 'true'); pic.inert = true;
    const css = document.createElement('style'); css.textContent = '.bqcut-hold{position:absolute;inset:0;z-index:40990;overflow:hidden;pointer-events:none}.bqcut-hold *{animation-delay:-60s!important;animation-play-state:paused!important;transition:none!important}'; const copy = root.cloneNode(true); pic.append(css, copy);
    const attach = () => { if (!host.isConnected || BEAT_QUEST_CUT.on || BEAT_QUEST_CUT.hold) return; host.appendChild(pic); let t;
      const held = { pic, box, keep: () => clearTimeout(t), off: () => { clearTimeout(t); pic.remove(); if (BEAT_QUEST_CUT.hold === held) BEAT_QUEST_CUT.hold=null; } };
      BEAT_QUEST_CUT.hold=held;t=setTimeout(held.off,story ? 15000 : 1200);
    };
    if(afterGift) return attach; attach();
  } catch (_) { /* 写せない端末は、そのまま */ }
};
// 物語を読んでいる間に、その次に出る絵だけを読む。閉じた直後に白い/透明な敵が走らないようにする。
let beatQuestEncounterArt = null;
const beatQuestEncounterWarm = (foe) => {
  if (!foe || typeof Image !== 'function') return null;
  const src=beatQuestFoeImg(foe);
  if (beatQuestEncounterArt?.getAttribute('src') === src) return beatQuestEncounterArt;
  const i=new Image();i.fetchPriority='high';i.decoding='async';i.alt='';i.src=src;
  if(i.decode) void i.decode().catch(()=>{});
  beatQuestEncounterArt=i;return i;
};
// 台詞を閉じた直後だけの出会い。保持した本物の物語画面の前に、次の戦いと同じ敵を置く。
const beatQuestEncounter = async (el, me, was, foe, short, put) => {
  const layer = put('bqenc', 'div'), fly = /^(Pixie|Ghost|Spooky|Pandora|BqNestBird)$/.test(foe.sp) || foe.look === 'BqNestBird', step = short ? [70,145,165] : [230,640,420];
  layer.setAttribute('data-bq-encounter','sheet');layer.dataset.approach=fly?'above':'side';
  const css=put('','style',layer);css.textContent=`
.bqenc{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}.bqcut:has(.bqenc){isolation:isolate}
.bqcut-hold.bqenc-on [data-story-sheet]{transition:transform .24s ease-in!important;transform:translateY(115%)!important}
.bqcut-hold.bqenc-on :is([data-story-banner],[data-bq-roll],[data-bq-act],[data-bq-big],[data-bq-stand],[data-story-bg-frame-label]){opacity:0!important}
.bqenc .arr{position:absolute;right:12%;top:19%;width:58%;height:48%;object-fit:contain;object-position:center bottom;opacity:0;transform-origin:50% 100%;filter:drop-shadow(0 4px 4px #35213670)}
.bqenc .company{position:absolute;left:6%;bottom:9%;width:48%;height:25%;display:flex;align-items:flex-end;justify-content:flex-start;pointer-events:none}
.bqenc .company img{min-width:0;max-width:75%;height:90%;flex:1 1 0;object-fit:contain;object-position:center bottom;transform-origin:50% 100%;opacity:0;filter:drop-shadow(0 3px 3px #33221f80)}
.bqenc .enemy-name{position:absolute;right:4%;top:68%;max-width:88%;padding:7px 18px 8px;background:linear-gradient(90deg,#2b171f00,#2b171feb 12%,#2b171fea 88%,#2b171f00);color:#fff2d6;text-shadow:0 2px #32131b;font:900 clamp(17px,6cqmin,29px)/1.2 var(--bq-serif);text-align:center;opacity:0}
.bqenc .story-floor{position:absolute;inset:0;z-index:-1;pointer-events:none;background-size:cover;background-position:50% 64%;opacity:0;transition:opacity .24s ease}
.bqenc[data-bq-encounter="arrival"] .story-floor,.bqenc[data-bq-encounter="brace"] .story-floor{opacity:1}
@container bqcut (max-aspect-ratio:1/1){.bqenc .company{left:3%;bottom:6.5%;width:75%;height:35%}.bqenc .company img{height:100%}.bqenc .arr{right:6%;top:18%;height:43%}.bqenc .enemy-name{right:3%;top:63%}}
@container bqcut (min-aspect-ratio:1/1){.bqenc .arr{right:11%;top:6%;width:50%;height:69%}.bqenc .enemy-name{top:78%;right:15%}.bqenc .company{left:6%;bottom:10%;width:40%;height:42%}}
`;
  if (el.clientHeight>el.clientWidth && was.box.sceneCss) { const floor=put('story-floor','div',layer);floor.style.backgroundImage=was.box.sceneCss; }
  const img=beatQuestEncounterWarm(foe) || put('arr','img',layer); img.className='arr';img.alt='';img.draggable=false;layer.appendChild(img);
  const st=BEAT_QUEST_STORE.get(), team=(beatQuestFieldParty(st.party,st.starter)?.members || []).slice(0,3), group=put('company','div',layer);
  for(const m of team) { const i=put('','img',group);i.src=beatQuestMonImg(m.sp);i.alt='';i.draggable=false; }
  const nm=put('enemy-name','b',layer); nm.textContent=foe.name || beatQuestMonName(foe.look || foe.sp);
  const snd=(n,db)=>{ if(typeof Audio_==='object' && Audio_?.fgPlaySeFile) Audio_.fgPlaySeFile(beatQuestSeFile(n),{db:db+BEAT_QUEST_SE.master,now:true,wanted:beatQuestSeSoon()}); };
  const wa=(n,v,t)=> n.animate(v,{duration:t,fill:'forwards',easing:'cubic-bezier(.18,.7,.25,1)'}), wait=(ms)=>new Promise(resolve=>{ let timer;const pass=()=>{clearTimeout(timer);me.step=null;resolve();};me.step=pass;timer=setTimeout(pass,ms); });
  was.pic.classList.add('bqenc-on');was.keep();await wait(step[0]);if(me.active && !me.active())return layer;layer.dataset.bqEncounter='arrival';
  // 仲間は台詞の枠が下がり切ってから、敵の方を向いて左から入る(台詞のボタンに重ねない)。
  [...group.children].forEach((i,k,a)=>wa(i,[{transform:'translateX(-130%) scaleX(-1)',opacity:0},{opacity:1,offset:.35},{transform:'scaleX(-1)',opacity:1}],step[1]*(.62+.12*(a.length-1-k))));
 
  const inMove=wa(img, fly ? [{transform:'translate(10%,-155%) rotate(-9deg)',opacity:1},{transform:'translate(0,2%)',offset:.78},{transform:'none',opacity:1}] : [{transform:'translateX(155%)',opacity:1},{transform:'translateX(-3%) scale(1.04,.96)',offset:.8},{transform:'none',opacity:1}],step[1]);snd(fly?'k-gust-1':'k-foot-1',-10);await wait(step[1]);if(me.active && !me.active())return layer;inMove.finish();
  layer.dataset.bqEncounter='brace';snd('low-1',-5);wa(nm,[{transform:'translateY(5px)',opacity:0},{transform:'none',opacity:1}],Math.min(120,step[2]));for (const i of group.children) wa(i,[{transform:'scaleX(-1) translateY(0)',opacity:1},{transform:'scaleX(-1) translateY(-7%)',opacity:1,offset:.38},{transform:'scaleX(-1) translateY(0)',opacity:1}],step[2]);await wait(step[2]);
  // 音の波が閉じるまで同じ背景・敵を保持する(前後で一瞬地図に戻らない)。
  me.step=null;return layer;
};
// opt … { foe(次の敵。無ければ影と名前なし)・first(初めての戦い)・quick(周回・修行・オート)・back(戦い → 結果・物語・地図) } / swap … 画面を替える仕事(1回だけ呼ぶ)
const beatQuestCut = async (opt, swap) => {
  const owner = typeof beatQuestSlotToken === 'function' ? beatQuestSlotToken() : null;
  const active = () => opt.slotSwitch || !owner || beatQuestSlotCanAct(owner);
  let me, swapped = null; const once = () => (swapped = swapped || Promise.resolve().then(() => active() && swap())), was = BEAT_QUEST_CUT.hold; let el = null;
  try {
    const host = beatQuestCutHost();
    // 同じタブの切り替えだけは旧戦闘の波より手前に出し、古い swap を実行せず終える。
    if (opt.slotSwitch && BEAT_QUEST_CUT.on && !BEAT_QUEST_CUT.on.slotSwitch) {
      const old=BEAT_QUEST_CUT.on; old.fast=true; if (old.step) old.step(); old.el?.remove(); BEAT_QUEST_CUT.on=null;
    }
    if (!host || BEAT_QUEST_CUT.on) { if (was) was.off(); return once(); }
    const plain = beatQuestFxLen() !== 'full' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches), foe = opt.foe || null, boss = !!foe && foe.kind === 'boss';
    const kind = plain ? 'fade' : opt.quick ? 'quick' : opt.back ? 'back' : !foe ? 'quick' : boss ? 'boss' : opt.first || (was && foe?.cutStory && !foe.cutRetry && foe.cutStep === 0) ? 'first' : 'foe', met = kind === 'boss' && (!!foe.cutRetry || BEAT_QUEST_CUT.met.has(foe.look || foe.sp)), T = BEAT_QUEST_CUT_T[met ? 'again' : kind], show = kind === 'boss' || kind === 'foe' || kind === 'first';
    const W = host.clientWidth, H = host.clientHeight, box = was ? was.box : plain ? { pic: null } : beatQuestCutPic(host, host);
    el = document.createElement('div'); el.className = `bqcut ${kind}`; el.setAttribute('data-beat-quest-cut', kind); if (opt.slotSwitch) el.setAttribute('data-beat-quest-slot-transition',''); el.setAttribute('aria-hidden', 'true');
    const css = document.createElement('style'); css.textContent = kind === 'boss' ? BEAT_QUEST_CEL_PLATE_CSS + BEAT_QUEST_CUT_CSS : BEAT_QUEST_CUT_CSS; const cv = document.createElement('canvas'); cv.width = W; cv.height = H; el.append(css, cv);
    const put = (cls, tag = 'i', at = el) => { const n = document.createElement(tag); n.className = cls; at.appendChild(n); return n; }, dk = put('dk');
    me = { fast: false, el, active, slotSwitch:!!opt.slotSwitch, boss: boss && show }; /* boss … ここで影と名前を見せた印。暗転だけの時(「演出」が短く・動きを減らす)は、戦いの側が登場を見せる */ el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (me.step) me.step(); else me.fast = true; }); // 出会いは一押し一段、元の波は飛ばす
    host.appendChild(el); BEAT_QUEST_CUT.on = me; beatQuestCutSeLoad([kind]); if (opt.back) beatQuestLvupWarm(); /* 結果の前に出る場面の絵と音 */
    let encounter=null;const freshStory=was && foe?.cutStory && !opt.quick && !opt.back && !foe.cutRetry && !plain;
    if(freshStory) encounter=await beatQuestEncounter(el,me,was,foe,foe.kind!=='boss' && foe.cutStep>0,put);
    if (!active()) return false;
    const t0 = performance.now(), now = () => performance.now() - t0, frame = () => new Promise((ok) => requestAnimationFrame(ok)), until = async (t) => { while (active() && !me.fast && now() < t) await frame(); };
    const se = BEAT_QUEST_CUT_SE[kind].map((x) => ({ at: (x[0] ? T[x[0]] : 0) + x[1], name: x[2], db: x[3] })), ring = (upto) => { if (!active()) return; for (const x of se) if (!x.done && x.at <= upto) { x.done = true; if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile(beatQuestSeFile(x.name), { db: x.db + BEAT_QUEST_SE.master, now: true, wanted: beatQuestSeSoon() }); } };
    // 敵の絵は、閉じる間に読んでおく
    const bgSrc = show ? beatQuestCutBg(foe) : '', stage = show ? beatQuestFoeStageOf(foe) : null, src = show ? beatQuestFoeImg(foe) : '', im = new Image(); let art = !src; if (src) { im.src = src; (im.decode ? im.decode() : Promise.resolve()).then(() => { art = true; }, () => { art = true; }); }
    // 1. 閉じる(ここだけ1コマずつ描く)
    const g = cv.getContext('2d'), draw = plain ? beatQuestCutDraw.fade : beatQuestCutDraw.wave; for (;;) { const p = me.fast ? 1 : Math.min(1, now() / T.shut); draw(g, W, H, p, box.pic, kind === 'quick' || kind === 'back'); ring(now()); if (p >= 1) break; await frame(); }
    dk.style.opacity = 1; cv.remove(); if (encounter) encounter.remove(); if (was) was.off();
    // 2. 裏で画面を替える。敵の影と名前は、替え終わるのを待たずに出す
    let ok; const job = once().then((v) => { ok = v; return v; }, (err) => { if (opt.slotSwitch) throw err; ok = false; }); await frame();
    const play = (n, k, ms, o = {}) => n.animate(k, { duration: me.fast ? 1 : ms, fill: 'both', easing: 'linear', ...o });
    let fg = null, nm = null, lt = null, bits = null;
    if (show) {
      while (!me.fast && !art && now() < T.hit + 500) await frame(); const late = Math.max(0, now() - T.hit); se.forEach((x) => { if (!x.done && x.at >= T.hit) x.at += late; });
      const elNow = boss ? beatQuestCelElOf(foe) : ''; if (boss) { BEAT_QUEST_CUT.met.add(foe.look || foe.sp); el.style.setProperty('--gl', `${BEAT_QUEST_CEL_EL[elNow].glow}90`); }
      if (bgSrc) put('bg').style.setProperty('--bg', bgSrc); const bg = el.querySelector('.bg'), hl = put('hl'), r1 = put('rg'), r2 = put('rg r2'); fg = put('fg', 'div'); const mk = (cls, u) => { const n = put(cls, 'img', fg); n.src = u; n.alt = ''; n.draggable = false; return n; }; mk('sh', src); lt = mk('lt', src); const ey = stage && stage.art.glow ? mk('ey', stage.art.glow) : null;
      if (boss) { nm = beatQuestCelPlate(elNow, foe.name || beatQuestMonName(foe.look || foe.sp)); nm.classList.add('nm'); if (!me.fast) { bits = beatQuestCelBits(el, now, 'elb'); beatQuestCelElBits(bits, elNow, T.hit + late, T.plate + late); } el.appendChild(nm); beatQuestCelPlateIn(nm, (n, k, ms, o) => n.animate(k, { duration: me.fast ? 1 : ms, delay: me.fast ? 0 : o.at - now(), easing: o.ease || 'linear', fill: 'both' }), T.plate + late); const spin = () => { if (bits && el.isConnected) { bits.draw(); requestAnimationFrame(spin); } }; spin(); }
      else { nm = put('nm', 'p'); const t = String(foe.name || beatQuestMonName(foe.look || foe.sp)); put('', 'b', nm).textContent = t; nm.style.setProperty('--n', Math.max(1, Array.from(t).length)); } // 名前は1行。長さに合わせて字を小さくする
      if (T.rise) { await until(T.rise); ring(now()); play(fg, [{ opacity: 0, transform: 'scale(.62) translateY(-6%)' }, { opacity: 1, transform: 'scale(.7) translateY(-4%)' }], 170, { easing: 'ease-out' }); if (ey) play(ey, [{ opacity: 0 }, { opacity: 1 }], 240); play(hl, [{ opacity: 0 }, { opacity: 0.45 }], 260); }
      await until(T.hit + late); ring(now()); const from = T.rise ? 'scale(.7) translateY(-4%)' : 'scale(1.5) translateY(6%)';
      play(fg, [{ opacity: 1, transform: from }, { opacity: 1, transform: 'scale(1.07,.95)', offset: 0.55 }, { opacity: 1, transform: 'none' }], boss ? 190 : 140, { easing: 'cubic-bezier(.2,.8,.3,1)' }); play(hl, [{ opacity: 0.45 }, { opacity: 1 }], 120); if (bg) play(bg, [{ opacity: 0 }, { opacity: 0.34 }], 240);
      if (!boss) play(nm, [{ opacity: 0, transform: 'scale(1.5)' }, { opacity: 1, transform: 'none' }], 130, { easing: 'cubic-bezier(.15,.9,.3,1)', delay: 30 });
      play(el, [{ transform: 'none' }, { transform: `translateY(${boss ? 10 : 5}px)` }, { transform: `translateY(${boss ? -5 : -2}px)` }, { transform: 'none' }], boss ? 260 : 170, { fill: 'none' });
      [r1, r2].forEach((r, i) => play(r, [{ opacity: 0.95, transform: 'scale(.12)' }, { opacity: 0, transform: `scale(${1.5 + i * 0.5})` }], (boss ? 520 : 380) + i * 90, { easing: 'cubic-bezier(.1,.7,.3,1)', delay: i * 50 }));
      await until(T.lit + late); ring(now()); play(lt, [{ opacity: 0 }, { opacity: 1 }], boss ? 150 : 100); if (bg) play(bg, [{ opacity: 0.34 }, { opacity: 0.6 }], 200);
      if (T.plate) { await until(T.plate + late); ring(now()); if (!me.fast) play(el, [{ transform: 'none' }, { transform: 'translateY(6px)' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], 200, { fill: 'none' }); }
      await until(T.open + late);
    } else await until(T.open);
    // 3. 替え終わって、新しい画面が1回描かれてから開く(重い端末では、その分だけ影と名前が長く残る)
    //   用意が遅い時は、暗いまま止まって見えないよう、音の波の輪を出し続ける(動きは端末まかせなので、重い仕事の間も動く)
    const busy = setTimeout(() => { for (let i = 0; i < 3; i++) put(`rg wt${i % 2 ? ' r2' : ''}`).animate([{ opacity: 0, transform: 'scale(.1)' }, { opacity: 0.8, transform: 'scale(.35)', offset: 0.25 }, { opacity: 0, transform: 'scale(1.1)' }], { duration: 1500, delay: i * 500, iterations: Infinity, easing: 'ease-out' }); }, show ? 500 : 260);
    //   替え終わる前に開けると、前の画面へ戻ったように見えてから急に替わる。やり直しも含めて待つ(それでも終わらない時は15秒で開く)
    if (opt.slotSwitch) await job; else await Promise.race([job, new Promise((r) => setTimeout(r, 15000))]); const wait = performance.now() + 1500, there = () => opt.back || !opt.foe || !ok || !!document.querySelector('[data-beat-quest-battle]'); while (!there() && performance.now() < wait) await frame(); await frame(); await frame(); clearTimeout(busy); el.querySelectorAll('.wt').forEach((n) => n.remove());
    ring(Math.max(now(), T.open + 1)); const ms = Math.max(120, T.end - T.open);
    if (fg && ok) { // 影だった敵が、そのまま戦いの場所へ立つ
      const q = document.querySelector('[data-beat-quest-battle] .bqp-foe-art img'), box = (n) => { const w = n.offsetWidth, h = n.offsetHeight, k = Math.min(w / (n.naturalWidth || 1), h / (n.naturalHeight || 1)); return { w, h, k }; };
      if (q && q.offsetWidth) { const R = (n) => { let x = 0, y = 0, e = n; const S = host; while (e && e !== S) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x: x + n.offsetWidth / 2, y: y + n.offsetHeight }; }, A = R(lt), B = R(q), k = box(q).k / (box(lt).k || 1); if (k > 0 && k < 4) play(fg, [{ transform: 'none', opacity: 1 }, { transform: `translate(${B.x - A.x}px,${B.y - A.y}px) scale(${k})`, opacity: 1, offset: 0.82 }, { transform: `translate(${B.x - A.x}px,${B.y - A.y}px) scale(${k})`, opacity: 0 }], ms, { easing: 'cubic-bezier(.3,.1,.2,1)' }); }
      else play(fg, [{ opacity: 1 }, { opacity: 0 }], ms);
    } else if (fg) play(fg, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.12)' }], ms * 0.6);
    if (nm) play(nm, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(12%)' }], ms * 0.6); el.querySelectorAll('.hl,.bg').forEach((n) => play(n, [{ opacity: n.className === 'bg' ? 0.6 : 1 }, { opacity: 0 }], ms * 0.7));
    await play(dk, [{ opacity: 1 }, { opacity: 0 }], ms, { easing: 'ease-in' }).finished;
    return ok === undefined ? job.then(() => ok) : ok; // 仕事が待つ時間より長くかかった時は、終わるのを待って本当の答えを返す
  } catch (_) { return once(); } finally { if (was) was.off(); if (el) el.remove(); if (el && BEAT_QUEST_CUT.on === me) BEAT_QUEST_CUT.on = null; }
};
// 戦いの場所の絵(次の戦いの記録と同じ引き方)。無ければ今までの戦いの背景
const beatQuestCutBg = (foe) => { if (foe && foe.cutPic) return `url("${beatQuestMugenArt(foe.cutPic)}")`; const no = foe && foe.cutStory, v = no ? (beatQuestStoryBattleBgStyle({ foe, run: { story: no } }) || {})['--bq-ch2-battle-bg'] : ''; return v || `url("images/ui/beat-quest-battle/battle-bg.png")`; };
// 次に出る敵(同じ戦いの次の姿なら、その敵のまま)
const beatQuestCutNextFoe = (b) => { const run = b && b.run; if (!run || b.over !== 'win' || run.ended) return null; const foe = run.nextPhase ? { ...run.foes[run.step], phase: run.nextPhase } : run.foes[run.step + 1]; return foe ? { ...foe, cutStory: run.train ? 0 : run.story, cutStep:run.step+1, cutRetry:!!(run.replayPlan || run.nextPhase || !run.firstClear) } : null; };

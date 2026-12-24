// ── ビートクエストのボスの見せ方(社長 r1223-371・372「絵はそのまま、見せ方で強く」) ──
// 絵は今のまま。大きさ・背の影・夕日の逆光・地面となじむ明暗・目の光・癖の気配・ライフが減った時の変わり方を、絵の上と下に重ねる。動くのは transform と opacity だけ(軽くするため)
// 座標は 1000 四方の絵を 100 とした割合。eye 目(左・右)[x, y, 大きさ] / mouth 口 / foot 足もと [x, 幅] / tone 目と気配の色 / kind 癖の気配(munch 食べた音符のかけら・crack ひび割れからもれる光)
// ひび: base 初めから・mid ライフ半分から・low 残り4分の1から
const BEAT_QUEST_FOE_LOOKS = Object.freeze({
  BqStory1: Object.freeze({ eye: [[41.6, 43.9, 2.3], [54.4, 43.9, 2.3]], mouth: [48, 47.4], foot: [48, 62], tone: '#ffb02e', kind: 'munch' }),
  BqStory10: Object.freeze({ eye: [[45.4, 16.6, 2.5], [53.9, 16.6, 2.5]], mouth: [50, 24], foot: [50, 82], tone: '#ffa22b', kind: 'crack',
    base: ['M50 49.5L47.4 54.9L40.8 53.2L38.2 56.6', 'M47.4 54.9L51.5 58.1L58.7 56.4L61.3 60.4', 'M51.5 58.1L48.5 64L50.9 69'],
    mid: ['M50 49.5L52.4 44.6L49.2 40.6L51.6 35.4', 'M38.2 56.6L33.6 52L29.4 47.6', 'M61.3 60.4L66.8 55.4L68.6 49'],
    low: ['M51.6 35.4L45.4 31.2L41 33.6L35.4 28.4', 'M51.6 35.4L57.8 30.2L64.2 32.6', 'M29.4 47.6L23.6 45L20.4 52.6L15.8 57.4', 'M68.6 49L77.2 46.4L80 54.8L85 60.2', 'M43.6 70.8L40.2 77.4L43 83.6', 'M61.4 74L63.8 80.4L60.6 86'] }),
});
const beatQuestFoeLookOf = (b) => (b && b.foe && b.foe.kind === 'boss' && Object.hasOwn(BEAT_QUEST_FOE_LOOKS, b.foe.look || '') ? BEAT_QUEST_FOE_LOOKS[b.foe.look] : null);
const BQFL_CSS = `
.bqp-field.boss .bqp-foe-art{right:-8cqw;top:12.5cqh;width:106cqw;height:73cqh;transform-origin:50% 100%}
.bqp-field.boss.foeturn .bqp-foe-art{transform:scale(1.07) translateY(2%)}
.bqp-field.boss .bqp-foe-art::before{display:none}
.bqfl{position:absolute;inset:0;transform-origin:50% 96%;animation:bqflBreath 3.4s ease-in-out infinite}.bqfl.mid{animation-duration:2.5s}.bqfl.low{animation:bqflWeary 2.1s ease-in-out infinite}
.bqfl>*{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bqfl img{object-fit:contain;object-position:center bottom;animation:none!important}
.bqfl .loom{filter:brightness(0) blur(9px);opacity:.5;transform:scale(1.045);transform-origin:50% 90%}
.bqfl .body{filter:drop-shadow(-1.5px -2px 0 #ffeab8) drop-shadow(2px 1px 0 #ffd38a99) drop-shadow(0 0 1px #1c0f08)!important}
.bqfl .lit{-webkit-mask:var(--art) center bottom/contain no-repeat;mask:var(--art) center bottom/contain no-repeat;background:linear-gradient(0deg,#2b2410b0 3%,#2b241046 15%,transparent 34%),radial-gradient(100% 74% at 50% 6%,transparent 58%,#3a200e4d 100%),linear-gradient(#fff0c038,transparent 34%)}
.bqfl .back{inset:-14% -4% 30%;height:auto;width:auto;background:radial-gradient(50% 50%,#fff3c8cc,#ffcf6f73 38%,transparent 72%);animation:bqflGlow 3.4s ease-in-out infinite}
.bqfl svg{overflow:visible}
.bqfl .eye{animation:bqflEye 2.6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}.bqfl.low .eye{animation-duration:.95s}
.bqfl .crk{animation:bqflCrack 2.6s ease-in-out infinite}.bqfl.low .crk{animation-duration:1.3s}
.bqfl .bit{animation:bqflBit 2.8s linear infinite;transform-box:fill-box}
.bqfl .puff{animation:bqflPuff 2.4s ease-out infinite;transform-box:fill-box;transform-origin:center}
.bqp-field.boss>.dust{position:absolute;z-index:0;left:0;right:0;bottom:9cqh;height:16cqh;pointer-events:none;background:radial-gradient(34% 46% at 34% 62%,#efe0b8b0,transparent 72%),radial-gradient(36% 46% at 72% 64%,#efe0b8a6,transparent 72%);animation:bqflDust 4.2s ease-in-out infinite}
.bqp-main.bossed .bqp-field .bqp-next:not(.now){position:absolute;left:0;right:0;top:56px;margin:0;width:auto;max-width:none;display:flex;align-items:center;gap:7px;padding:3px 12px 3px 9px}
.bqp-field.boss .bqp-sub,.bqp-field.boss .bqp-order{top:98px}
.bqp-field.boss>.bqp-next:not(.now){position:absolute;left:0;right:0;top:56px;width:auto;max-width:none;display:flex;align-items:center;gap:7px;padding:3px 12px 3px 9px}
.bqp-field.boss>.bqp-next:not(.now)>div{flex:1 1 auto;min-width:0;display:block}.bqp-field.boss>.bqp-next:not(.now)>div>b{display:block;max-width:none;font-size:14px}.bqp-field.boss>.bqp-next:not(.now) strong{font-size:19px}
.bqp-wide .bqp-field.boss .bqp-foe-art{right:-2cqw;top:34px;width:60cqw;height:94cqh}
.bqp-wide .bqp-field.boss .bqp-sub,.bqp-wide .bqp-field.boss .bqp-order{top:58px}
.bqp-wide .bqp-field.boss>.bqp-next:not(.now){left:auto;right:0;top:auto;bottom:5cqh;width:max-content}
.bqp-wide .bqp-field.boss>.bqp-next:not(.now)>div>b{display:none}
@media (max-height:640px) and (orientation:portrait){.bqp-field.boss .bqp-foe-art{right:-3cqw;top:40px;width:66cqw;height:82cqh}.bqp-field.boss>.bqp-next:not(.now){top:40px;left:0;right:auto;width:auto;max-width:56cqw;padding:2px 9px 2px 5px;gap:5px}.bqp-field.boss>.bqp-next:not(.now)>div>b,.bqp-field.boss>.bqp-next:not(.now) .bqv-dan{display:none}.bqp-field.boss>.bqp-next:not(.now) strong{font-size:15px}.bqp-field.boss>.bqp-next:not(.now) img{width:20px;height:20px}.bqp-field.boss .bqp-sub{top:70px}.bqp-field.boss .bqp-order{top:auto;bottom:4px;right:4px}.bqp-field.boss.foeturn .bqp-order{top:44px;bottom:auto}}
@keyframes bqflBreath{50%{transform:scale(1.012,1.022)}}
@keyframes bqflWeary{0%,100%{transform:rotate(-1.1deg)}50%{transform:rotate(1.2deg) scale(1.01,.985)}}
@keyframes bqflGlow{50%{opacity:.72;transform:scale(1.05)}}
@keyframes bqflEye{0%,100%{opacity:.72;transform:scale(1)}50%{opacity:1;transform:scale(1.14)}}
@keyframes bqflCrack{0%,100%{opacity:.55}50%{opacity:1}}
@keyframes bqflBit{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:1}80%{opacity:1}100%{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}
@keyframes bqflPuff{0%{transform:scale(.3);opacity:0}25%{opacity:.8}100%{transform:translate(var(--x),var(--y)) scale(1.5);opacity:0}}
@keyframes bqflDust{50%{transform:translateX(2%) scaleX(1.06);opacity:.7}}
@media(prefers-reduced-motion:reduce){.bqfl,.bqfl *,.bqp-field.boss>.dust{animation:none!important}}`;
const BeatQuestFoeLook = ({ b, look, src }) => {
  const r = Math.max(0, b.foe.hp) / Math.max(1, b.foe.hpMax), hurt = r <= 0.25 ? 'low' : r <= 0.5 ? 'mid' : '', c = look.tone, down = b.killed || b.foe.hp <= 0;
  const cracks = [...(look.base || []), ...(hurt ? look.mid || [] : []), ...(hurt === 'low' ? look.low || [] : [])];
  return (
    <div className={`bqfl ${hurt}`} data-beat-quest-foe-look={look.kind} data-hurt={hurt || undefined} style={{ '--art': `url("${src}")`, ...(down ? { opacity: 0.4, filter: 'grayscale(.8)' } : {}) }}>
      <i className="back" /><img className="loom" src={src} alt="" draggable={false} /><img className="body" src={src} alt="" draggable={false} /><i className="lit" />
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
        <defs><radialGradient id="bqflE"><stop offset="0" stopColor="#fff" stopOpacity=".95" /><stop offset=".2" stopColor={hurt === 'low' ? '#ffd0b0' : '#fff2c4'} /><stop offset=".45" stopColor={hurt === 'low' ? '#ff3a1c' : c} stopOpacity=".62" /><stop offset="1" stopColor={hurt === 'low' ? '#ff2a10' : c} stopOpacity="0" /></radialGradient></defs>
        <ellipse cx={look.foot[0]} cy="95.6" rx={look.foot[1] / 2} ry="2.6" fill="#140c06" opacity=".5" style={{ mixBlendMode: 'multiply' }} />
        {cracks.map((d, i) => <g key={d} className="crk" fill="none" strokeLinejoin="round" strokeLinecap="round" style={{ animationDelay: `${-0.3 * i}s` }}><path d={d} stroke="#ff7a12" strokeWidth="3.4" opacity=".3" /><path d={d} stroke="#ffb02e" strokeWidth="1.5" /><path d={d} stroke="#fff6cf" strokeWidth=".6" /></g>)}
        {look.kind === 'munch' ? [0, 1, 2, 3, 4].map((i) => <g key={i} className="bit" style={{ '--x': `${[-13, 9, -5, 15, 3][i] * 2.2}px`, '--y': `${[96, 88, 108, 92, 116][i]}px`, '--r': `${[-220, 180, 260, -160, 300][i]}deg`, animationDelay: `${-0.56 * i}s` }}><path transform={`translate(${look.mouth[0] + (i - 2) * 1.6} ${look.mouth[1] + 1.4}) scale(${0.95 + (i % 3) * 0.2})`} d={['M0 0h2.6v-4.6l2.6 1.1v1.3l-1.7-.6V.4A1.7 1.3 0 1 1 0 0z', 'M0 0l2.4-1.2 1 2-2.2 1.4z', 'M0 0l1.8-1.8 1.6 1.4-1 2.2-2 .2z'][i % 3]} fill="#3b2456" stroke="#c9a6ff" strokeWidth=".35" /></g>) : null}
        {hurt === 'low' && look.kind === 'munch' ? [-1, 1].map((s) => <ellipse key={s} className="puff" cx={look.mouth[0] + s * 13} cy={look.mouth[1] - 7} rx="3.4" ry="2.4" fill="#fff" style={{ '--x': `${s * 20}px`, '--y': '-16px', animationDelay: `${s * 0.3}s` }} />) : null}
        {look.kind === 'crack' ? [0, 1, 2, 3].slice(0, hurt ? 4 : 2).map((i) => <path key={i} className="bit" d={`M${[31, 66, 44, 74][i]} ${[60, 62, 72, 50][i]}l2.2-.8.9 1.7-1.6 1.5-1.6-.6z`} fill="#b3a583" stroke="#4e432c" strokeWidth=".4" style={{ '--x': `${[-14, 12, 6, 20][i]}px`, '--y': `${[104, 96, 72, 130][i]}px`, '--r': '260deg', animationDelay: `${-0.9 * i}s`, animationDuration: '3.6s' }} />) : null}
        {down ? null : look.eye.map(([x, y, s], i) => <g key={i} className="eye"><ellipse cx={x} cy={y} rx={s * 1.9} ry={s * 1.15} fill="url(#bqflE)" /></g>)}
      </svg>
    </div>
  );
};
// ボスの登場: 影が立つ → 足音が2つ(近づくたびに大きく) → 光が当たって名前と一緒に大きく出る。初めて会った時は長い版(約2.9秒)・この画面を開いている間の2回目からは短い版(約1.3秒)。押すと飛ばせる
const BQFI_CSS = `
.bqfi{position:absolute;inset:0;z-index:8;overflow:hidden;background:#0b0710;animation:bqfiOut var(--d) linear both}
.bqfi .sky{position:absolute;inset:0;background:linear-gradient(#0b0710d9,#1c0f1a66 45%,#0b0710e6),var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 62%/cover no-repeat;animation:bqfiSky var(--d) linear both}
.bqfi .sun{position:absolute;left:50%;top:38%;width:150cqmax;height:150cqmax;margin:-75cqmax 0 0 -75cqmax;background:repeating-conic-gradient(from 5deg,#ffcf6a3d 0 6deg,transparent 6deg 18deg);-webkit-mask-image:radial-gradient(closest-side,#000 6%,#0007 36%,transparent 66%);mask-image:radial-gradient(closest-side,#000 6%,#0007 36%,transparent 66%);opacity:0;animation:bqfiSun .6s var(--hit) ease-out both}
.bqfi .art{position:absolute;left:-8%;right:-8%;top:5%;height:70%;transform-origin:50% 100%;animation:bqfiWalk var(--hit) linear both}
.bqfi .art img{position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom;animation:none!important}
.bqfi .art .dark{filter:brightness(0)!important;animation:bqfiHide .12s var(--hit) linear both!important}
.bqfi .art .lit{opacity:0;filter:drop-shadow(-2px -3px 0 #ffe9b0) drop-shadow(0 12px 9px #000)!important;animation:bqfiShow .1s var(--hit) linear both!important}
.bqfi svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;animation:bqfiEyes var(--d) linear both}
.bqfi p{position:absolute;left:0;right:0;top:70%;margin:0;padding:12px 10px 15px;text-align:center;color:#fff3d6;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 14px / 0 stretch;animation:bqfiName .28s calc(var(--hit) + .04s) cubic-bezier(.15,.9,.3,1) both}
.bqfi small{display:block;font:900 14px/1.3 var(--bq-serif);color:#ffd58a;letter-spacing:.2em}.bqfi b{display:block;font:900 min(12cqw,50px)/1.15 var(--bq-serif);word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}
.bqfi .w{position:absolute;inset:0;background:#fff4d8;opacity:0;animation:bqfiFlash .4s var(--hit) ease-out forwards}
.bqfi:not(.long){--d:1.3s;--hit:.24s}.bqfi.long{--d:2.9s;--hit:1.5s}.bqp-wide .bqfi .art{height:76%;top:0}.bqp-wide .bqfi p{top:66%;padding:6px 10px 8px}
@keyframes bqfiOut{0%,88%{opacity:1}100%{opacity:0;visibility:hidden}}
@keyframes bqfiSky{from{transform:scale(1.02)}to{transform:scale(1.1)}}
@keyframes bqfiSun{from{opacity:0;transform:scale(.7)}to{opacity:1;transform:rotate(5deg)}}
@keyframes bqfiWalk{0%{transform:scale(.52) translateY(-6%);opacity:0}14%{opacity:1}30%{transform:scale(.56) translateY(-7%)}34%{transform:scale(.66,.63) translateY(-3%)}38%{transform:scale(.66) translateY(-4%)}66%{transform:scale(.7) translateY(-5%)}70%{transform:scale(.84,.8) translateY(-1%)}74%,92%{transform:scale(.84) translateY(-2%)}100%{transform:none}}
.bqfi:not(.long) .art{animation-name:bqfiJump}@keyframes bqfiJump{from{transform:scale(.8) translateY(-3%)}}
@keyframes bqfiHide{to{opacity:0}}@keyframes bqfiShow{to{opacity:1}}@keyframes bqfiEyes{0%,20%{opacity:0}27%,100%{opacity:1}}
@keyframes bqfiName{from{transform:translateX(-110%)}}@keyframes bqfiFlash{0%{opacity:.75}100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.bqfi *{animation-duration:.01s!important;animation-delay:0s!important}.bqfi .w,.bqfi .sun{display:none}}`;
const BEAT_QUEST_FOE_MET = new Set();
const BeatQuestFoeEntrance = ({ b, look, src, onDone }) => {
  const long = React.useRef(!BEAT_QUEST_FOE_MET.has(b.foe.look)).current, hit = long ? 1500 : 240;
  React.useEffect(() => { BEAT_QUEST_FOE_MET.add(b.foe.look); const dB = BEAT_QUEST_SE.master, on = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function', T = [];
    if (on) for (const [at, key, db] of long ? [[0, 'boss-rise', -9], [490, 'k-quake-2', -7], [1040, 'k-quake-1', -3], [hit, 'boss-slam', 0], [hit + 20, 'low-3', -3]] : [[0, 'foe-wave', -6], [hit, 'boss-slam', -1]]) T.push(setTimeout(() => Audio_.fgPlaySeFile(beatQuestSeFile(key), { db: dB + db, now: true }), at));
    T.push(setTimeout(onDone, long ? 2900 : 1300)); return () => T.forEach(clearTimeout); }, []);
  return (
    <div className={`bqfi${long ? ' long' : ''}`} data-beat-quest-boss-intro={long ? 'long' : 'short'} onClick={onDone}><style>{BQFI_CSS}</style>
      <i className="sky" /><i className="sun" />
      <div className="art"><img className="dark" src={src} alt="" draggable={false} /><img className="lit" src={src} alt="" draggable={false} />
        <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><radialGradient id="bqfiE"><stop offset="0" stopColor="#fff" /><stop offset=".3" stopColor={look.tone} stopOpacity=".9" /><stop offset="1" stopColor={look.tone} stopOpacity="0" /></radialGradient></defs>{look.eye.map(([x, y, s], i) => <ellipse key={i} cx={x} cy={y} rx={s * 2} ry={s * 1.1} fill="url(#bqfiE)" />)}</svg></div>
      <p><small>ボス</small><b>{beatQuestFoeNameWrap(b.foe.name)}</b></p><i className="w" />
    </div>
  );
};

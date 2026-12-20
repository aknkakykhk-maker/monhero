const BEAT_QUEST_STORY_BATTLE_BG = Object.freeze({
  11: 'bq2_fog_bridge',
  12: 'bq2_lighthouse_day',
  13: 'bq2_harbor_inn',
  14: 'bq2_pier',
  15: 'bq2_pier',
  16: 'bq2_lighthouse_day',
  17: 'bq2_lighthouse_night',
  18: 'bq2_breakwater_dawn',
  19: 'bq2_undersea_passage',
  20: 'bq2_undersea_hall',
  21: 'bq3_beach',
  22: 'bq3_grove',
  23: 'bq3_bell_town',
  24: 'bq3_chest_cape',
  25: 'bq3_herb_hill',
  26: 'bq3_island_quay',
  27: 'bq3_storehouse',
  28: 'bq3_storehouse',
  29: 'bq3_beach',
  30: 'bq3_chest_cape'
});
const BEAT_QUEST_STORY_BOSS_BG = Object.freeze({
  18: 'bq2_undersea_passage',
  28: 'bq3_island_quay'
});
const beatQuestStoryBattleBgStyle = b => {
  const run = b?.run;
  if (!Number.isInteger(run?.story) || run.train || run.cond || typeof STORY_SCENE_IMAGES === 'undefined') return undefined;
  const place = run.story >= 31 ? beatQuestStoryEpisode(run.story)?.boss?.[0]?.bg : null;
  const key = place ? BEAT_QUEST_STORY_BG[place] || place : b.foe?.kind === 'boss' && BEAT_QUEST_STORY_BOSS_BG[run.story] || BEAT_QUEST_STORY_BATTLE_BG[run.story];
  const src = key && STORY_SCENE_IMAGES[key];
  return src ? {
    '--bq-ch2-battle-bg': `url("${src}")`
  } : undefined;
};
const BEAT_QUEST_BATTLE_CSS = `
.bqb{position:relative;width:100%;min-height:54px;margin:4px 0 5px;padding:0 12px 0 60px;display:flex;align-items:center;justify-content:center;border-radius:12px;border:2px solid var(--e);color:#fff;font-size:20px;font-weight:900;line-height:1;white-space:nowrap;
  background:linear-gradient(180deg,var(--f1) 0 54%,var(--f2) 54% 100%);box-shadow:0 4px 0 var(--u);text-shadow:0 2px 0 var(--u),0 0 1px var(--u);transition:transform 60ms ease-out,box-shadow 60ms ease-out;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
.bqb::before{content:'';position:absolute;left:66px;right:10px;top:3px;height:2px;border-radius:2px;background:#fff;opacity:.45;pointer-events:none}
.bqb:enabled:active{transform:translateY(3px);box-shadow:0 1px 0 var(--u)}
.bqb .md{position:absolute;left:-4px;top:50%;transform:translateY(-52%);width:58px;height:58px;border-radius:999px;display:flex;align-items:center;justify-content:center;border:3px solid var(--e);background:radial-gradient(circle at 50% 38%,var(--f1),var(--f2) 70%);box-shadow:0 3px 0 var(--u)}
.bqb .md svg{width:38px;height:38px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35))}
.bqb span{min-width:0;overflow:hidden;text-overflow:ellipsis;letter-spacing:.12em;margin-left:-24px}
.bqb.long span{font-size:16px;letter-spacing:0;margin-left:0}
.bqb.def span{letter-spacing:.3em}
.bqb.atk{--f1:#ff8a4c;--f2:#e2361c;--e:#ffd2b8;--u:#6e1408}
.bqb.heal{--f1:#4ade80;--f2:#15803d;--e:#c9f7d9;--u:#073d1d}
.bqb.buff{--f1:#d779f0;--f2:#9333ea;--e:#f3d5ff;--u:#3b0c63}
.bqb.debuff{--f1:#a78bfa;--f2:#6d28d9;--e:#e2d7ff;--u:#2a1068}
.bqb.def{--f1:#6aa8ff;--f2:#2457d6;--e:#cfe2ff;--u:#0d2463}
.mhqb-foe{position:relative;flex:1 0 200px;min-height:200px;border-radius:16px;border:1px solid #3b3566;background:radial-gradient(90% 70% at 50% 60%,#2a1650,#140f2a);overflow:hidden}
.mhqb-foe img.art{position:absolute;left:50%;bottom:0;height:92%;max-width:80%;transform:translateX(-50%);object-fit:contain}
.mhqb-foe img.art.hit{animation:mhqbHit .6s ease-out}
.mhqb-foe img.art.down{opacity:.45;filter:grayscale(.6)}
@keyframes mhqbHit{0%{filter:brightness(2.2)}20%{transform:translateX(calc(-50% - 10px))}40%{transform:translateX(calc(-50% + 8px))}60%{transform:translateX(calc(-50% - 4px))}100%{transform:translateX(-50%);filter:none}}
.mhqb-foe .tag{position:absolute;left:12px;top:12px;right:12px}
.mhqb-foe .tag b{font-size:16px;font-weight:900}
.mhqb-foe .tag small{margin-left:6px;font-size:11px;font-weight:700;color:#fca5a5}
.mhqb-hp{height:8px;margin-top:4px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.mhqb-hp i{display:block;height:100%}
.mhqb-num{font-size:11px;font-weight:700;color:#e2e8f0;font-variant-numeric:tabular-nums}
.mhqb-run{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-run .step{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-run .step img,.mhqb-run .step i{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.mhqb-run .step i{display:flex;align-items:center;justify-content:center;font-style:normal;font-size:16px;font-weight:900;color:#94a3b8}
.mhqb-run .step small{font-size:11px;font-weight:900;color:#cbd5e1;white-space:nowrap;line-height:1.3}
.mhqb-run .step.now{border:2px solid #fde047}
.mhqb-run .step.done{opacity:.55}
.mhqb-foe .tag small.k-elite{color:#d8b4fe}
.mhqb-foe .tag small.k-mimic{color:#fde047}
.mhqb-foe .tag small.k-minion{color:#cbd5e1}
.mhqb-order{display:flex;align-items:center;gap:4px;min-height:36px}
.mhqb-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:4px}
.mhqb-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.mhqb-order img.now{border:2px solid #fde047}
.mhqb-order img.foe{border-color:#f87171}
.mhqb-party{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-mem{display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 4px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-mem.now{border:2px solid #fde047}
.mhqb-mem.down{opacity:.4}
.mhqb-mem.hurt{animation:mhqbHurt .5s ease-out}
@keyframes mhqbHurt{0%{background:#7f1d1d}30%{transform:translateX(-6px)}60%{transform:translateX(5px)}100%{transform:none;background:#1e1a36}}
.mhqb-mem img{width:44px;height:44px;border-radius:12px;object-fit:cover}
.mhqb-mem b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-mem .mhqb-hp{width:80%}
.mhqb-log{word-break:auto-phrase;padding:8px 12px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566;font-size:13px;font-weight:900;text-align:center;line-height:1.5}
.mhqb-log.foe{border-color:#93c5fd}
.mhqb-log.ally{border-color:#fde047}
.mhqb-panel{display:flex;flex-direction:column;gap:8px;padding:8px 16px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.mhqb-panel h3{font-size:16px;font-weight:900}
.mhqb-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
.mhqb-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mhqb-tech{min-height:52px;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-tech:active{transform:translateY(3px);box-shadow:none}
.mhqb-tech[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-tsheet.tech .mhqb-tech{display:flex;flex-direction:column;gap:2px;min-height:0}
.mhqb-tsheet.tech .mhqb-tech b{display:block;height:2.6em;line-height:1.3;white-space:normal;word-break:auto-phrase;overflow-wrap:anywhere;overflow:hidden}
.mhqb-tsheet.tech .mhqb-tech small i{font-style:normal;color:#cbd5e1;margin-right:4px}
.mhqb-tsheet.tech .mhqb-tech small{display:flex;flex-wrap:wrap;column-gap:6px;row-gap:0}
.mhqb-tsheet.tech .mhqb-tech small>*{white-space:nowrap}
.mhqb-tsheet.tech .mhqb-tech small i{margin-right:0}
.mhqb-tsheet.tech .mhqb-tech small .gt{color:#fde68a}
.mhqb-tsheet.tech .mhqb-tech b em.wp{display:inline-block;flex:none;overflow:visible;margin-left:4px;padding:0 4px;border-radius:4px;background:#fbbf24;color:#1e1a36;font-style:normal;font-weight:900;font-size:10px;line-height:1.5;vertical-align:1px;white-space:nowrap}
.mhqb-tsheet.tech .mhqb-tech b em.wp.auto{background:#7dd3fc}
.mhqb-tsheet.tech .mhqb-tech b em.wp.lost{background:#64748b;color:#fff}
.mhqb-tsheet.tech .mhqb-tech.lost{opacity:.5}
@media (max-width:359px){.mhqb-tsheet.tech .mhqb-tech small .hb{display:none}}
.mhqb-tsheet.tech .mhqb-tech.locked{opacity:.55;box-shadow:none}
.mhqb-tsheet.tech .mhqb-tech.look{background:#2a2350}
.mhqb-fxs{display:flex;gap:4px;flex-wrap:nowrap;overflow:hidden;min-height:16px}
.mhqb-fxc{display:inline-block;flex:none;font-style:normal;font-size:10px;font-weight:900;line-height:16px;padding:0 4px;border-radius:4px;white-space:nowrap;background:#6ee7b7;color:#064e3b}
.mhqb-fxc.foe{background:#c4b5fd;color:#2e1065}
.mhqb-tsheet .info dd .mhqb-fxc{margin-right:6px;vertical-align:1px}
.mhqb-tsheet .info dd b.dots{letter-spacing:1px;color:#fde047}
.mhqb-tsheet.tech{min-height:min(640px,calc(var(--mh-vh) - 190px))}
.mhqb-tsheet .info{display:flex;flex-direction:column;gap:6px;padding:12px;border-radius:14px;border:1px solid #3b3566;background:#141a36}
.mhqb-tsheet .info .nm{display:flex;align-items:baseline;gap:8px;min-width:0}
.mhqb-tsheet .info .nm b{font-size:16px;font-weight:900;line-height:1.3;min-width:0;word-break:auto-phrase;overflow-wrap:anywhere}
.mhqb-tsheet .info .nm i{font-style:normal;font-size:13px;color:#fde047;white-space:nowrap}
.mhqb-tsheet .info dl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 8px;margin:0;font-size:11px;font-weight:700;line-height:1.5;color:#cbd5e1}
.mhqb-tsheet .info dt{color:#94a3b8;white-space:nowrap}
.mhqb-tsheet .info dd{margin:0;min-width:0;word-break:auto-phrase}
.mhqb-tsheet .info dd b{color:#fff;font-weight:900;margin-right:6px}
.mhqb-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-tech b i{font-style:normal;font-size:11px;color:#cbd5e1}
.mhqb-tech:disabled{opacity:.45;box-shadow:none}
.mhqb-tech small .cost{color:#cbd5e1}
.mhqb-tech small .cost i{font-style:normal}
@media (max-width:360px){.mhqb-tech small .cost{display:block}.mhqb-tech small .cost i{display:none}}
.mhqb-gut{width:80%;height:4px;border-radius:999px;background:#2a2450;overflow:hidden}
.mhqb-gut i{display:block;height:100%;background:#fbbf24}
.mhqb-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.mhqb-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.mhqb-acts{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;align-items:end}
.mhqb-log.rest{border-color:#fbbf24}
.mhqb-tsheet{display:flex;flex-direction:column;gap:8px}
.mhqb-tsheet .who{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqb-tsheet .who button{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:44px;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff}
.mhqb-tsheet .who button[aria-pressed="true"]{border:2px solid #fde047}
.mhqb-tsheet .who img{width:32px;height:32px;border-radius:8px;object-fit:cover}
.mhqb-tsheet .who b{font-size:11px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
.mhqb-tsheet .cnt{font-size:13px;font-weight:900;display:flex;gap:8px;align-items:baseline}
.mhqb-tsheet .cnt small{font-size:11px;font-weight:700;color:#cbd5e1}
.mhqb-tsheet .who.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.mhqb-tsheet .rank-h{display:flex;flex-direction:column;gap:2px}
.mhqb-tsheet .rank-h b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-tsheet .rank-h small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.mhqb-rank{display:flex;flex-direction:column;gap:4px;list-style:none;margin:0;padding:0}
.mhqb-rank li{display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;align-items:center;gap:8px;min-height:44px;padding:4px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36}
.mhqb-rank .pl{font-size:16px;font-weight:900;text-align:center;font-variant-numeric:tabular-nums}
.mhqb-rank .nm{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-rank .faces{display:flex;gap:2px}
.mhqb-rank .faces img{width:28px;height:28px;border-radius:8px;object-fit:cover}
.mhqb-rank .sc{font-size:13px;font-weight:900;color:#fde68a;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqb-tsheet .who b.eq{font-size:11px;color:#fde68a}
.mhqb-drops{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));grid-auto-rows:1fr;gap:8px}
.mhqb-gear{display:flex;flex-direction:column;gap:2px;min-width:0;padding:6px 8px;border-radius:12px;border:1px solid #3b3566;border-left:4px solid;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.mhqb-gear:active{transform:translateY(3px);box-shadow:none}
.mhqb-gear[aria-pressed="true"]{border-top:2px solid #fde047;border-right:2px solid #fde047;border-bottom:2px solid #fde047}
.mhqb-gear b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0}
.mhqb-gear b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.mhqb-gear b i{font-style:normal;font-size:11px}
.mhqb-gear small{font-size:11px;font-weight:700;line-height:1.4;word-break:auto-phrase}
.mhqb-gear small.slot{color:#cbd5e1}
.mhqb-gear small.gain{color:#a7f3d0}
.mhqb-gear small.cost{color:#fca5a5}
.mhqb-gear small.tech{color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-gear:disabled{opacity:.45;box-shadow:none}
.mhqb-gear.drop{border-top-color:#ef4444;border-right-color:#ef4444;border-bottom-color:#ef4444}
.mhqb-tech small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqb-act{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.mhqb-act img,.mhqb-act i{position:absolute;opacity:0}
.mhqb-act .beam{left:50%;bottom:0;width:18px;height:62%;margin-left:-9px;border-radius:999px;background:linear-gradient(#fff,#fde68a 40%,rgba(253,230,138,0));transform-origin:50% 100%;animation:mhqbBeam .9s ease-out forwards}
@keyframes mhqbBeam{0%{opacity:1;transform:scaleY(0)}35%{opacity:1;transform:scaleY(1)}100%{opacity:0;transform:scaleY(1) scaleX(3)}}
.mhqb-act .glow{left:50%;top:38%;width:180px;height:180px;margin:-90px 0 0 -90px;animation:mhqbPop .9s ease-out .3s forwards}
@keyframes mhqbPop{0%{opacity:1;transform:scale(.3)}100%{opacity:0;transform:scale(1.4)}}
.mhqb-act .slash{left:50%;top:40%;width:220px;height:220px;margin:-110px 0 0 -110px;animation:mhqbSlash .8s ease-out forwards}
.mhqb-act .slash.b{animation-delay:.15s}
@keyframes mhqbSlash{0%{opacity:1;transform:rotate(var(--r)) scale(.2)}40%{opacity:1;transform:rotate(var(--r)) scale(1)}100%{opacity:0;transform:rotate(var(--r)) scale(1.1)}}
.mhqb-act .dash{left:50%;bottom:-10%;width:120px;height:120px;margin-left:-60px;object-fit:contain;animation:mhqbDash .9s ease-in forwards}
@keyframes mhqbDash{0%{opacity:1;transform:translateY(0) scale(.6)}50%{opacity:1;transform:translateY(-60%) scale(1.5)}70%{opacity:1;transform:translateY(-55%) scale(1.4)}100%{opacity:0;transform:translateY(-40%) scale(1.2)}}
.mhqb-act .star{left:50%;top:40%;width:150px;height:150px;margin:-75px 0 0 -75px;animation:mhqbPop .6s ease-out .45s forwards}
.mhqb-act .mini{width:80px;height:80px;margin:-40px 0 0 -40px;animation:mhqbPop .45s ease-out forwards}
.mhqb-act .dot{left:50%;top:40%;width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:999px;background:#a7f3d0;box-shadow:0 0 10px #34d399;animation:mhqbDrain .9s ease-in forwards}
@keyframes mhqbDrain{0%{opacity:1;transform:translate(0,0)}100%{opacity:0;transform:translate(var(--x),var(--y))}}
.mhqb-act .orb{width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:999px;background:radial-gradient(circle,#fff7cc 0,#fdba74 35%,#f97316 60%,rgba(249,115,22,0) 72%);animation:mhqbOrb .7s ease-in forwards}
@keyframes mhqbOrb{0%{opacity:1;transform:translate(0,-140px) scale(.6)}70%{opacity:1;transform:translate(0,0) scale(1.2)}100%{opacity:0;transform:translate(0,0) scale(1.6)}}
.mhqb-act .ring{width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:999px;border:4px solid #93c5fd;animation:mhqbPop .5s ease-out .65s forwards}
.mhqb-act .wave{left:-20%;right:-20%;top:-40px;height:60px;border-radius:999px;background:linear-gradient(90deg,rgba(249,115,22,0),#fb923c 30%,#fde68a 50%,#fb923c 70%,rgba(249,115,22,0));animation:mhqbWave .8s ease-in forwards}
@keyframes mhqbWave{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(160px)}}
@media (max-height:640px){.mhqb-order{display:none}.mhqb-foe{flex-basis:130px;min-height:130px}.mhqb-foe img.art{height:70%}.mhqb-run .step{padding:2px}.mhqb-run .step small{display:none}.mhqb-run .step img,.mhqb-run .step i{width:28px;height:28px;flex-basis:28px}}

.mhqs{position:fixed;inset:0;z-index:60;overflow:hidden;background:radial-gradient(80% 60% at 50% 35%,#2a1650,#0b0820);animation:mhqsIn .16s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs.big{animation:mhqsIn .16s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs .shake{position:absolute;inset:0;animation:mhqsQuake .5s 1.35s ease-out}
.mhqs .band{position:absolute;left:16px;right:16px;top:calc(12px + var(--mh-sa-top,0px));z-index:3;display:flex;align-items:baseline;justify-content:center;gap:8px;padding:8px 12px;border-radius:12px;background:#0f0b22;border:1px solid #3b3566;font-size:16px;font-weight:900;white-space:nowrap;min-width:0}
.mhqs .band em{font-style:normal;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mhqs .band small{font-size:11px;color:#fde68a;flex:0 0 auto}
.mhqs .band .fin{flex:0 0 auto;font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px;align-self:center}
.mhqs .foe{position:absolute;left:30%;right:0;top:11%;height:40%}
.mhqs .foe img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.mhqs .foe img.art.hit{animation:mhqsBrushHold .24s 1.35s ease-out}
@keyframes mhqsBrushHold{0%,30%{transform:translate3d(6px,-2px,0)}100%{transform:none}}
.mhqs .foe img.art.m-lunge{animation:mhqsLunge .75s .2s ease-in-out}
/* 1枚の絵に攻撃・敵の技・回復の4コマずつ(左→右、次の行)。暗い舞台は動かさない。 */
.mhqs-ally{background:radial-gradient(105% 64% at 58% 43%,#513222,#161025 57%,#09090f 100%)}
.mhqs-foe{background:radial-gradient(105% 64% at 44% 44%,#49202c,#1d0d1c 59%,#09090f 100%)}
.mhqs-heal{background:radial-gradient(95% 68% at 48% 57%,#245047,#101d26 62%,#090a13 100%)}
.mhqs .painted-hit{position:absolute;z-index:1;left:51%;top:43%;width:min(87%,580px);height:min(54%,300px);transform:translate(-50%,-50%);background-image:url(images/ui/beat-quest-fx/painted-strike.webp);background-size:200% 600%;opacity:0;pointer-events:none;animation:mhqsPaint .50s 1.22s steps(1,end) forwards}
.mhqs.bqcrit .painted-hit{width:min(98%,680px);height:min(60%,325px)}
.mhqs-foe .painted-hit{--fy:40%;--fy2:60%;top:52%;width:min(80%,460px);height:min(45%,230px)}
.mhqs-heal .painted-hit{--fy:80%;--fy2:100%;top:58%;width:min(76%,405px);height:min(40%,220px)}
.mhqs .party{z-index:2}
.mhqs .foe .hp,.mhqs .foe .num{z-index:3}
.mhqs .foe .num{pointer-events:none}
.mhqs .impact-flare{position:absolute;left:62%;top:43%;width:42%;height:12%;transform:translate(-50%,-50%);z-index:1;background:radial-gradient(ellipse,#fff6cc 0%,#ffe19388 23%,transparent 66%);opacity:0;pointer-events:none;animation:mhqsFlare .09s 1.35s steps(1,end) forwards}
@keyframes mhqsPaint{0%{opacity:1;background-position:0 var(--fy,0%)}26%{background-position:100% var(--fy,0%)}45%{background-position:0 var(--fy2,20%)}70%{opacity:.8;background-position:100% var(--fy2,20%)}100%{opacity:0;background-position:100% var(--fy2,20%)}}
@keyframes mhqsAccent{0%{transform:translate3d(3px,-1px,0)}40%{transform:translate3d(-2px,1px,0)}78%,100%{transform:none}}
@keyframes mhqsFlare{0%{opacity:.76}54%,100%{opacity:0}}
@media(prefers-reduced-motion:reduce){.mhqs .impact-flare{display:none}.mhqs .painted-hit{animation-name:mhqsPaintStill;animation-duration:.4s!important;animation-delay:1.35s!important}@keyframes mhqsPaintStill{0%,75%{opacity:1;background-position:0 var(--fy2,20%)}100%{opacity:0;background-position:0 var(--fy2,20%)}}}
/* すでに戦場で表示した手描きの舞台を引き継ぐ。全画面の閃光や粒は作らない。 */
.mhqs{--bq-fx-wash:linear-gradient(165deg,rgba(25,18,24,.69),rgba(35,16,11,.37) 43%,rgba(20,14,26,.86))}
.mhqs-foe{--bq-fx-wash:linear-gradient(155deg,rgba(56,15,24,.78),rgba(35,15,27,.47) 48%,rgba(20,11,25,.83))}
.mhqs-heal{--bq-fx-wash:linear-gradient(160deg,rgba(15,39,39,.64),rgba(14,43,31,.42) 55%,rgba(12,27,29,.8))}
.mhqs-ally,.mhqs-foe,.mhqs-heal{background:#09090f}
.mhqs .field-bg{position:absolute;inset:-18px;background-image:var(--bq-fx-wash),var(--bq-ch2-battle-bg,url(images/ui/beat-quest-battle/battle-bg.png));background-position:center,center 57%;background-size:cover,cover;pointer-events:none}
.mhqs .ui{position:absolute;inset:0;pointer-events:none}
.mhqs .painted-hit,.mhqs .impact-flare{max-width:100%;pointer-events:none}
.mhqs .painted-hit{-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 92%,transparent);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 92%,transparent)}
/* 筆の光点は絵の左下に描かれている。上下を返し、振り抜いた先が敵の胴に重なるようにする。 */
.mhqs-ally .painted-hit{left:54%;top:36%;width:min(82%,620px);height:min(35%,240px);transform:translate(-50%,-50%) rotate(180deg)}
.mhqs-ally.bqcrit .painted-hit{left:52%;width:min(94%,732px);height:min(43%,290px)}
.mhqs .impact-flare{top:30%;left:69%;width:24%;height:10%}
.mhqs-ally.bqcrit .impact-flare{top:31%;left:68%;width:min(62%,380px);height:min(26%,170px);background:radial-gradient(ellipse,#fffef5 0%,#fff1b8 16%,#ffd34dcc 34%,#ffb02e55 52%,transparent 70%);mix-blend-mode:screen;animation:mhqsCritFlare .42s 1.33s ease-out forwards}
.mhqs-ally.bqcrit .painted-hit{filter:brightness(1.3) drop-shadow(0 0 10px #ffd34d)}
@keyframes mhqsCritFlare{0%{opacity:0;transform:translate(-50%,-50%) scale(.55)}18%{opacity:1;transform:translate(-50%,-50%) scale(1.08)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3)}}
.mhqs .foe .num{left:20%;top:48%;z-index:4}
.mhqs-foe .painted-hit{top:69%}
.mhqs-heal .painted-hit{top:68%}
/* クリティカル(台帳 r1218-002・社長 OK 12/18 16:17 の見本): 普通は「CRITICAL!」を控えめに+黄色の太字の数字。
   スーパーは「SUPER / CRITICAL!」の2段で大きく+一回り大きく太い虹色の数字(虹の筆の絵を文字に敷く・読める黒縁)。
   揺れるのは戦場の絵(.shake の中)だけ。文字・数字・ライフ(.ui)は揺らさない。動きを減らす設定では揺らさず虹も止める */
/* 敵の左わきに右揃え。敵の胴の高さを基準にし、味方や顔の前を避ける。ふつうの攻撃演出はそのまま。 */
.mhqs .hit-readout{display:contents}
.mhqs.bqcrit .hit-readout,.mhqs-ally.ko .hit-readout{display:grid;position:absolute;left:22%;top:51%;transform:translate(-100%,-50%);gap:4px;justify-items:end;text-align:right;z-index:5;pointer-events:none}
.mhqs .critlbl{opacity:0;text-align:right;font-weight:900;font-style:italic;line-height:1;letter-spacing:.02em;white-space:nowrap;paint-order:stroke;transform-origin:right center;animation:mhqsCritIn .32s 1.35s ease-out forwards}
.mhqs .critlbl b{display:block}
.mhqs .critlbl.n{font-size:13px;color:#ffe9a3;-webkit-text-stroke:2px #3a2200}
.mhqs .critlbl.s{font-size:20px;color:#fff3ed;-webkit-text-stroke:2px #14101f;animation:mhqsSuperIn .42s 1.35s cubic-bezier(.2,1.6,.4,1) forwards}
.mhqs .critlbl.s b:first-child{font-size:28px}
.mhqs .critlbl.s b:first-child,.mhqs.bqcrit.bqsuper .foe .num{color:transparent;background:url(images/ui/beat-quest-fx/crit-rainbow-brush.webp) 0 50%/100% 100% no-repeat;-webkit-background-clip:text;background-clip:text;-webkit-text-stroke:2px #14101f;filter:saturate(1.6) drop-shadow(0 0 1px #14101f) drop-shadow(0 2px 0 #14101f)}
.mhqs-ally.bqsuper .painted-hit{left:56%;top:34%;width:min(96%,640px);height:auto;aspect-ratio:256/212;transform:translate(-50%,-50%);background-image:url(images/ui/beat-quest-fx/crit-rainbow-impact.webp);background-size:200% 200%;-webkit-mask-image:none;mask-image:none;filter:none;animation:mhqsRainbowHit 1s 1.2s steps(1,end) forwards}
.mhqs.bqsuper .impact-flare{background:radial-gradient(ellipse,#fffdf2 0%,#ffe7f7aa 24%,transparent 68%)}
.mhqs .crit-star{position:absolute;left:73%;top:24%;width:min(26%,150px);aspect-ratio:80/64;z-index:2;opacity:0;pointer-events:none;background:url(images/ui/beat-quest-fx/crit-rainbow-star.webp) center/contain no-repeat;transform:translate(-50%,-50%) scale(.5);animation:mhqsStar .7s 1.38s ease-out forwards}
.mhqs-ally.bqcrit .shake{animation:mhqsCritShake .24s 1.35s ease-out}
.mhqs-ally.bqcrit.bqsuper .shake{animation:mhqsSuperShake .62s 1.35s ease-out}
.mhqs-ally.bqcrit.ko .shake{animation:mhqsCritShake .24s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
.mhqs-ally.bqcrit.bqsuper.ko .shake{animation:mhqsSuperShake .62s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
@media (orientation:landscape) and (max-height:560px){.mhqs.bqcrit .hit-readout,.mhqs-ally.ko .hit-readout{left:40%}.mhqs-ally.bqsuper .painted-hit{left:60%;width:min(64%,520px)}}
[data-mh-view-rotation="true"] .mhqs.bqcrit .hit-readout,[data-mh-view-rotation="true"] .mhqs-ally.ko .hit-readout{left:40%}
[data-mh-view-rotation="true"] .mhqs-ally.bqsuper .painted-hit{left:60%;width:min(64%,520px)}
@keyframes mhqsCritShake{0%{transform:translate3d(6px,-3px,0)}35%{transform:translate3d(-5px,2px,0)}70%{transform:translate3d(2px,-1px,0)}100%{transform:none}}
@keyframes mhqsSuperShake{0%{transform:translate3d(14px,-8px,0)}14%{transform:translate3d(-13px,7px,0)}28%{transform:translate3d(8px,-4px,0)}42%{transform:none}50%{transform:translate3d(12px,6px,0)}64%{transform:translate3d(-10px,-5px,0)}80%{transform:translate3d(4px,2px,0)}100%{transform:none}}
@keyframes mhqsCritIn{0%{opacity:0;transform:translateY(3px)}100%{opacity:1;transform:none}}
@keyframes mhqsSuperIn{0%{opacity:0;transform:scale(1.24)}60%{opacity:1;transform:scale(.98)}100%{opacity:1;transform:none}}
@keyframes mhqsRainbowHit{0%{opacity:1;background-position:0 0}12%{background-position:100% 0}26%{background-position:0 100%}62%{opacity:1;background-position:0 100%}76%{opacity:.85;background-position:100% 100%}100%{opacity:0;background-position:100% 100%}}
@keyframes mhqsStar{0%{opacity:0;transform:translate(-50%,-50%) scale(.5) rotate(-20deg)}30%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(0)}100%{opacity:0;transform:translate(-50%,-50%) scale(1.3) rotate(12deg)}}
@media(prefers-reduced-motion:reduce){.mhqs-ally.bqcrit .shake,.mhqs-ally.bqcrit.bqsuper .shake,.mhqs-ally.bqcrit.ko .shake,.mhqs-ally.bqcrit.bqsuper.ko .shake{animation:none!important}.mhqs.bqcrit.bqsuper .foe .num{animation:mhqsReadout .01s forwards!important}.mhqs .crit-star{display:none}.mhqs .critlbl{animation:mhqsCritIn .01s forwards!important}.mhqs-ally.bqsuper .painted-hit{animation:mhqsRainbowStill .5s 1.35s forwards!important}@keyframes mhqsRainbowStill{0%,75%{opacity:1;background-position:0 100%}100%{opacity:0;background-position:0 100%}}}
/* 題の帯とライフを別の列にする。端末の向きではなく、縦横ボタンの器も見る。 */
.mhqs .foe{top:max(11%,calc(76px + var(--mh-sa-top,0px)))}
@media (orientation:landscape) and (max-height:560px){.mhqs .foe{top:max(11%,calc(58px + var(--mh-sa-top,0px)))}}
[data-mh-view-rotation="true"] .mhqs .foe{top:max(11%,calc(58px + var(--mh-sa-top,0px)))}
[data-mh-view-rotation="true"] .mhqs .foe .hp{top:auto;bottom:-18px}
.mhqs .hp{height:10px;border-radius:999px;background:#2a2450;overflow:hidden;position:relative}
.mhqs .foe .hp{position:absolute;left:10%;right:6%;top:-14px}
@media (orientation:landscape) and (max-height:560px){.mhqs .foe .hp{top:auto;bottom:-18px}}
.mhqs .hp i{position:absolute;left:0;top:0;bottom:0;width:var(--b)}
.mhqs .hp i.ghost{background:#fff;animation:mhqsCut .5s 1.8s ease-out forwards}
.mhqs .hp i.cur{background:#ef4444;animation:mhqsCut 0s 1.35s forwards}
.mhqs .hp i.cur.g{background:#34d399}
.mhqs .num{position:absolute;left:50%;top:40%;z-index:2;transform:translate(-50%,-50%) scale(.6);font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #1e1a36;paint-order:stroke;opacity:0;animation:mhqsNum .9s 1.35s ease-out forwards;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqs.bqcrit .hit-readout .num,.mhqs-ally.ko .hit-readout .num{position:static;transform:none;transform-origin:right center;font-size:32px;line-height:1;animation:mhqsReadout .9s 1.35s ease-out forwards}
.mhqs.bqcrit .hit-readout .num{color:#ffe04a;font-size:24px}
.mhqs.bqcrit.bqsuper .hit-readout .num{color:transparent;font-size:clamp(36px,10vw,44px);-webkit-text-stroke:2px #14101f;animation-name:mhqsSuperReadout}
@keyframes mhqsReadout{0%{opacity:1;transform:scale(.85)}60%{transform:scale(1.06)}100%{opacity:1;transform:none}}
@keyframes mhqsSuperReadout{0%{opacity:1;transform:scale(.74)}60%{transform:scale(1.16)}100%{opacity:1;transform:none}}
/* 技の形が敵の胴へ届いたところで数字を打つ。斜体の数字は10文字＋桁区切りだけの自作書体。 */
@font-face{font-family:BqImpactDigits;src:url(data:font/woff;base64,d09GRgABAAAAAAV4AAoAAAAABpQAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAABPUy8yAAABZAAAAC4AAABgRrpDuGNtYXAAAAGsAAAANQAAADwAWQCEZ2x5ZgAAAgAAAAKiAAADBqUmgVVoZWFkAAAA9AAAADYAAAA2JkAPMWhoZWEAAAEsAAAAHgAAACQFEgFuaG10eAAAAZQAAAAWAAAAMBceAFhsb2NhAAAB5AAAABoAAAAaBOsEGW1heHAAAAFMAAAAGAAAACAAEAAgbmFtZQAABKQAAACPAAAA/G8ZcRVwb3N0AAAFNAAAAEIAAACApK7oMQABAAAAAQAAFr4pC18PPPUAAQPoAAAAAOJ/ZgAAAAAA4n9mAAAI/5UCJAK8AAAAAwACAAAAAAAAeJxjYGRgYPrxPwxI8jJw/P/HxM8AFEEBPAB0ggSDAAB4nGNgZGBg4GGQY2BmAAEmBjQAAATYADF4nGNgZnzL3MLAysDCQBgwInPsgQBI6TBYMv34H8bAwPSDYRWaegUGBgAZNAb3AAB4nGN8xcDAxMvAQQxm2MTAAQBDXgKMAAB4nGNgYGBiYGBgBmIRIMkIplkYNIA0G5BmBMrqMFj+/w/k6zAY/P////7/i2BVQAAAjMgI1wAAAAAAAAAAIQA5AF0AjQCpAM4A+wESAUYBcwGDAAB4nGNgYpBjYGASZ9rDwM7Az8BgLmyuKM7MrmgubmwurK7MLqeRxyjlqZv977mzSqmmklyuxTTG+e0p/zQbV+saMOYomTIwMDJ4AYmtTLsYuBgYhM2NmY2B2o2F2UPmrDHzl/+3RSFeqYbx1oO/B6urGVMdQOqB9jCJAW0UAak3NxbnZ1ZkV7RnAVrH7uMU8iCEL/CePaO90r8InrA7puzyeTrSTDwlNuFT41Z719SWrrNxkVUxB5mjBDRHAGiODNQcdnYgUlZXNxcFut5cXdkcTLKzO7sFPwoS8rQTqvgSyDRNJUaTS7VAJkmdQ7xIQ5iJqcEqbK+7/b7UsEglayn1eLkm5QhFbS2g0QzKQEveAs3nYuAF2iAM8pkyu7I5yFz9/3O0/RQtebp4ntWWijHKMc7751TX0FD3CuYuEaA+YaAuoM/YQS5TVDc3Fwc7S7GDsUfp31/FC5Fief/++LJOYlSO0eCU+feMaU/95OCHZaGRkoYSWvEqIBcAfcbECzRJkEES5kd1kI/MoUZC/MnuFJp+wl3FRaXYkctgfTjQ2L9hE5ULlLlk4y0Zf9c7Ocbyi/omyIW+K8ix1dLOVFMAutEOaLIK0GROsBsZlRnNgV6LYzym9O/xUkZJ8WX8tUx7pv29xSSiasXADHYHG1A1L4Mogyw4liGBDfKVujjUFTDXhOR8ChF0dRLM/fcnRMDfIkc+W5VTNktTUilemV0qRY3JNz9qi3vAqtz0Nb7WX9RVElTUL6ip+CipMUDSoiDCv8bApAiMUEjAgRkQG7zLf4Sr+yef8VMI1Ciy5jZZG9EnmWTDJZ+lz2RXl/wvvdTbJ0ZEwrlUI8xfQyNZSx/oX47/UxnmM/QzsAHTuDE7KBb1C7j87PVF+5OnlwAA7DSyGwAAeJxtirEKgzAURY8apC0USqF76NjVtVPoLuIXCBYJhghBHPvtTWIoGfrgPc697wAnPhSEKTjGG6ZE+LRzxY1zYpE5NQfu/luIYF55JC59/0xc+faVWGROzQWrOtmvTs9vtZjxF2Tr9KTtYOTWqG7vUHRIelYcmpnQLBjGPx9JG3nyaxm8Jdloopl5X6WMIPIAeJx9xbkNgDAABMFbA+aVaAXz0w8Sck7/IricSUZB/waJQEFJRaSmoaWj1xjv/OR3csnNbnGr29zuDne66wNHcRdcAAA=) format('woff');font-weight:900;font-display:swap;unicode-range:U+002C,U+0030-0039}
.mhqs .foe .tech-mark{position:absolute;z-index:1;left:50%;top:57%;width:min(117%,470px);height:auto;overflow:visible;transform:translate(-68%,-57%);pointer-events:none;--brim:#6b3d16;--core:#ffdf54;--echo:#ffe89b}
.mhqs-ally.bqsuper .tech-mark{--brim:#352143;--core:#6cecff;--echo:#e3a5ff}
.mhqs .tech-mark .mark-once,.mhqs .tech-mark .mark-echo,.mhqs .tech-mark .mark-tip{opacity:0;transform-origin:150px 66px}
.mhqs .tech-mark .mark-once{animation:bqStrikeCut .48s 1.24s both}
.mhqs .tech-mark .mark-echo{animation:bqStrikeAnswer .55s 1.39s both}
.mhqs .tech-mark .mark-tip{fill:#fff9de;stroke:var(--brim);stroke-width:1;paint-order:stroke;animation:bqStrikePoint .55s 1.34s both}
.mhqs .tech-mark .mark-edge{fill:var(--brim);stroke:var(--brim);stroke-width:3.8;stroke-linejoin:round}
.mhqs .tech-mark .mark-ink{fill:var(--core)}
.mhqs .tech-mark .mark-echo .mark-ink{fill:var(--echo)}
@keyframes bqStrikeCut{0%{opacity:0;transform:translate(-8px,4px) scale(.62)}18%{opacity:1;transform:scale(1.04)}65%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.06)}}
@keyframes bqStrikeAnswer{0%{opacity:0;transform:scale(.72)}18%,50%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.075)}}
@keyframes bqStrikePoint{0%{opacity:0;transform:scale(.7)}15%{opacity:1;transform:scale(1.5)}65%{opacity:.95;transform:scale(1)}100%{opacity:0}}
.mhqs.bqcrit .hit-readout{gap:2px;left:25%}
.mhqs.bqcrit .hit-readout .num{position:relative;left:auto;top:auto;font:900 clamp(30px,8vw,36px)/.93 BqImpactDigits,'Arial Black',sans-serif;color:#fff3c7;-webkit-text-stroke:2.3px #3b1d1b;text-shadow:0 2px 0 #8f5226,0 3px 0 #261822;letter-spacing:.004em;filter:none;background:none;animation:bqPunchDigits .36s 1.35s both}
.mhqs.bqcrit.bqsuper .hit-readout .num{font-size:clamp(44px,11.8vw,54px);color:#fff9e9;-webkit-text-stroke:3px #3a2041;filter:none;background:none;text-shadow:-1px 2px 0 #f4a748,0 3px 0 #d96a50,1px 4px 0 #663959,1px 5px 0 #281b2d;animation:bqSuperPunchDigits .45s 1.35s both}
.mhqs.bqcrit .hit-readout .num::after{content:'';position:absolute;top:45%;left:calc(100% + 3px);width:clamp(13px,5vw,25px);height:5px;background:#ffdfa1;clip-path:polygon(0 55%,76% 28%,40% 9%,100% 48%,77% 76%,83% 57%,0 99%);pointer-events:none}
.mhqs.bqsuper .hit-readout .num::after{background:#fff3b8;height:7px}
@keyframes bqPunchDigits{0%{opacity:0;transform:scale(.8)}17%{opacity:1;transform:scale(1.1)}44%{opacity:1;transform:scale(.99)}100%{opacity:1;transform:none}}
@keyframes bqSuperPunchDigits{0%{opacity:0;transform:scale(.77)}16%{opacity:1;transform:scale(1.12)}36%{opacity:1;transform:translateY(2px) scale(.98)}60%{opacity:1;transform:translateY(-1px) scale(1.015)}100%{opacity:1;transform:none}}
@media(orientation:landscape) and (max-height:560px){.mhqs.bqcrit .hit-readout{left:40%}}
[data-mh-view-rotation="true"] .mhqs.bqcrit .hit-readout{left:40%}
@media(prefers-reduced-motion:reduce){.mhqs .tech-mark .mark-once,.mhqs .tech-mark .mark-echo,.mhqs .tech-mark .mark-tip{animation:bqStillHit .42s 1.35s both!important}.mhqs.bqcrit .hit-readout .num,.mhqs.bqcrit.bqsuper .hit-readout .num,.mhqs.bqcrit .critlbl{animation:bqShowNumber .01s 1.35s both!important}@keyframes bqStillHit{0%,100%{opacity:0;transform:none}1%,99%{opacity:1;transform:none}}@keyframes bqShowNumber{from{opacity:0;transform:none}to{opacity:1;transform:none}}}

/* 通常の一撃も同じ場所・同じ書体に揃え、数字の強弱は通常 < クリティカル < スーパーにする。敵・回復の数字は元のまま。 */
.mhqs-ally:not(.bqcrit) .hit-readout{display:grid;position:absolute;left:25%;top:51%;transform:translate(-100%,-50%);justify-items:end;z-index:5;pointer-events:none}
.mhqs-ally:not(.bqcrit) .hit-readout .num{position:static;transform-origin:right center;font:900 clamp(24px,7.2vw,29px)/.93 BqImpactDigits,'Arial Black',sans-serif;color:#fff4dd;-webkit-text-stroke:2px #382721;text-shadow:0 2px 0 #5d4334;animation:bqPlainDigits .32s 1.35s both}
@keyframes bqPlainDigits{0%{opacity:0;transform:scale(.88)}35%{opacity:1;transform:scale(1.015)}100%{opacity:1;transform:none}}
@media(orientation:landscape) and (max-height:560px){.mhqs-ally:not(.bqcrit) .hit-readout{left:40%}}
[data-mh-view-rotation="true"] .mhqs-ally:not(.bqcrit) .hit-readout{left:40%}
@media(prefers-reduced-motion:reduce){.mhqs-ally:not(.bqcrit) .hit-readout .num{animation:bqShowNumber .01s 1.35s both!important}}

/* ゴーストの顔は胴より左に大きく広がる。元絵の頬には数字を載せず、先端だけを向ける。 */
.mhqs-ally .hit-readout[data-wide-face]{left:22%}
@media(orientation:landscape) and (max-height:560px){.mhqs-ally .hit-readout[data-wide-face]{left:38%}}
[data-mh-view-rotation="true"] .mhqs-ally .hit-readout[data-wide-face]{left:38%}
/* 数字の中の色で区別できるようにする。通常は白、クリティカルは金、スーパーは橙から黄・緑・水色・紫・桃色。 */
.mhqs-ally:not(.bqcrit) .hit-readout .num{color:#fffaf1}
.mhqs.bqcrit .hit-readout .num{color:#ffe343;-webkit-text-stroke:2.5px #2c1930;text-shadow:0 2px 0 #985723,0 3px 0 #221625}
.mhqs.bqcrit.bqsuper .hit-readout .num{color:#71edff;-webkit-text-stroke:3px #261b40;text-shadow:0 2px 0 #47264f,0 4px 0 #171527}
@supports ((background-clip:text) or (-webkit-background-clip:text)){
  .mhqs.bqcrit.bqsuper .hit-readout .num{background-image:linear-gradient(95deg,#ff9148 0% 10%,#ffec56 21% 29%,#adff77 36% 45%,#55eaff 52% 61%,#909fff 70%,#c99bff 77% 80%,#ff80ce 90% 100%);background-size:100% 100%;background-repeat:no-repeat;-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent;text-shadow:none;filter:drop-shadow(0 2px 0 #613167) drop-shadow(0 2px 0 #251b38)}
}

/* 普通のクリティカルの見出しだけを右上がりに。数字とスーパーには同じ傾きをかけない。 */
.mhqs .critlbl.n b{font-size:15px;line-height:13px;letter-spacing:.035em;color:#ffe75b;-webkit-text-stroke:2px #322018;text-shadow:0 1px 0 #984d1f;transform:rotate(-8deg);transform-origin:left bottom}

/* 数字の傾きは、既存の当たりの動きとは分けて扱う。 */
.mhqs.bqcrit .hit-readout .num{rotate:-4deg}

/* スーパーは2行の見出しを一緒に傾ける。文字の出方・虹の塗りは以前と同じ。 */
.mhqs.bqsuper .critlbl.s{rotate:-8deg;transform-origin:left bottom}


.mhqs-foe .party .num{top:-30px;color:#fca5a5}
.mhqs-heal .party .num{top:-30px;color:#a7f3d0}
.mhqs .hero{position:absolute;left:-4%;bottom:10%;width:70%;height:52%;object-fit:contain;display:block;z-index:1;animation:mhqsEnter .3s ease-out both}
.mhqs .hero.m-aim,.mhqs .hero.m-pray{animation:mhqsEnter .3s ease-out both,mhqsAim .6s .5s ease-in-out}
.mhqs .hero.m-dash{animation:mhqsEnter .3s ease-out both,mhqsDash .7s .62s cubic-bezier(.25,1.5,.5,1)}
.mhqs .hero.m-jump{animation:mhqsEnter .3s ease-out both,mhqsJump .85s .5s ease-in-out}
.mhqs .hero.m-sway{animation:mhqsEnter .3s ease-out both,mhqsSway .7s .5s ease-in-out}
.mhqs .hero.m-bob{animation:mhqsEnter .3s ease-out both,mhqsBob .7s .5s ease-in-out}
.mhqs .orbs{position:absolute;left:6%;right:6%;bottom:3%;height:10%}
.mhqs .orbs i{position:absolute;left:var(--x);bottom:0;width:14px;height:14px;border-radius:50%;background:var(--c);box-shadow:0 0 14px var(--c);opacity:0;animation:mhqsOrb .6s ease-in forwards}
.mhqs .fx{position:absolute;width:60%;opacity:0;pointer-events:none;z-index:2}
.mhqs .fx-down{left:30%;top:22%;animation:mhqsDrop .45s .95s ease-in forwards}
.mhqs .fx-heal{left:20%;top:58%;animation:mhqsHeal .8s .9s ease-out forwards}
.mhqs .party{position:absolute;left:16px;right:16px;bottom:calc(16px + var(--mh-sa-bottom,0px));display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqs .pm{display:flex;flex-direction:column;align-items:center;gap:4px;position:relative}
.mhqs .pm img{width:64px;height:64px;border-radius:12px;object-fit:cover}
.mhqs .pm .hp{width:80%}
.mhqs .pm.hit img{animation:mhqsBrushHold .24s 1.35s ease-out}
.mhqs .pm .shield{position:absolute;left:50%;top:32px;width:104px;height:104px;transform:translate(-50%,-50%);border-radius:50%;border:4px solid #7dd3fc;box-shadow:0 0 6px #7dd3fc;animation:mhqsShield .6s 1.1s ease-out both}
.mhqs .whiteout{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4;animation:mhqsWhite .35s 1.35s ease-out}
/* 倒した番(社長 12/15「ハムを倒したとき、ダメージの演出なしで倒したことになっていた」): 最後の一撃の数字を大きく → 敵が白く光って揺れて崩れる → 「撃破!」→ 結果。
   ふつうの場面より 1.2 秒長い(BEAT_QUEST_SCENE_KO_MS)。演出を控えめにしていても数字・揺れ・倒れるは残す(CSS だけ・canvas を増やさない) */
.mhqs.ko{animation:mhqsIn .16s ease-out,mhqsOut .2s 3.4s ease-in forwards}
.mhqs.ko .shake{animation:mhqsQuake .5s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
.mhqs-ally .shake,.mhqs-ally.ko .shake{animation:none}
.mhqs.ko .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out,mhqsKo .8s 1.95s ease-in forwards}
.mhqs.ko .foe .hp{animation:mhqsFade .3s 2.2s ease-out forwards}
.mhqs .ko-stamp{position:absolute;left:73%;top:30%;z-index:5;font-size:clamp(40px,12vw,52px);font-weight:900;line-height:1;letter-spacing:.06em;color:#fde047;-webkit-text-stroke:4px #7c2d12;paint-order:stroke;white-space:nowrap;opacity:0;transform:translate(-50%,-50%) scale(1.30) rotate(-8deg);animation:mhqsStamp .45s 2.6s cubic-bezier(.2,1.5,.4,1) forwards;pointer-events:none}
@keyframes mhqsKo{0%{filter:brightness(1);transform:none;opacity:1}12%{filter:brightness(3.2) saturate(0);transform:translateX(-8px)}24%{transform:translateX(8px)}36%{filter:brightness(2.6) saturate(0);transform:translateX(-5px)}50%{transform:translateX(0);opacity:1}100%{filter:brightness(2.2) saturate(0);transform:translateY(22%) scale(1.12,.15);opacity:0}}
@keyframes mhqsStamp{0%{opacity:0;transform:translate(-50%,-50%) scale(1.30) rotate(-8deg)}100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-8deg)}}
@keyframes mhqsFade{to{opacity:0}}
.mhqs-foe .whiteout{background:#7dd3fc;animation-delay:1.15s}
.mhqs .cutin{position:absolute;left:-10%;right:-10%;top:34%;height:22%;z-index:5;display:flex;align-items:center;justify-content:flex-end;padding-right:16%;background:linear-gradient(90deg,#f97316,#fde047);transform:skewY(-8deg) translateX(-110%);overflow:hidden;animation:mhqsCut1 .62s .38s cubic-bezier(.2,.9,.3,1) forwards}
.mhqs .cutin .face{position:absolute;left:8%;top:-40%;width:52%;height:200%;object-fit:cover;object-position:50% 18%;transform:skewY(8deg)}
.mhqs .cutin b{font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #7c2d12;paint-order:stroke;transform:skewY(8deg);white-space:nowrap}
@keyframes mhqsIn{from{opacity:0}to{opacity:1}}
@keyframes mhqsOut{to{opacity:0}}
@keyframes mhqsQuake{0%,100%{transform:none}15%{transform:translate(calc(-14px * var(--amp)),calc(8px * var(--amp)))}35%{transform:translate(calc(12px * var(--amp)),calc(-6px * var(--amp)))}55%{transform:translate(calc(-8px * var(--amp)),calc(4px * var(--amp)))}75%{transform:translate(calc(4px * var(--amp)),0)}}
@keyframes mhqsEnter{from{transform:translateX(-50%);opacity:0}to{transform:none;opacity:1}}
@keyframes mhqsAim{0%,100%{transform:none}40%{transform:scale(1.15);filter:drop-shadow(0 0 calc(26px * var(--amp)) #fde047)}}
@keyframes mhqsDash{0%{transform:none}45%{transform:translate(95%,-55%) scale(1.25) rotate(6deg)}70%{transform:translate(80%,-45%) scale(1.15)}100%{transform:none}}
@keyframes mhqsJump{0%{transform:none}15%{transform:translateY(6%) scale(1.08,.9)}50%{transform:translate(35%,-75%) rotate(-12deg) scale(1.15)}80%{transform:translate(45%,6%) scale(1.15,.85)}100%{transform:none}}
@keyframes mhqsSway{0%,100%{transform:none}25%{transform:rotate(-12deg) scale(1.08)}60%{transform:rotate(12deg) scale(1.12)}}
@keyframes mhqsBob{0%,100%{transform:none}12%,45%,78%{transform:translate(18%,-16%) scale(1.08)}28%,62%{transform:none}}
@keyframes mhqsLunge{0%,100%{transform:none}45%{transform:translate(-18%,34%) scale(1.3)}}
@keyframes mhqsKnock{0%,100%{transform:none}15%{transform:translate(calc(18px * var(--amp)),calc(-6px * var(--amp))) rotate(calc(4deg * var(--amp)));filter:brightness(2.2)}35%{transform:translate(calc(-12px * var(--amp)),calc(4px * var(--amp)));filter:brightness(1.4)}60%{transform:translate(calc(6px * var(--amp)),0);filter:brightness(1)}}
@keyframes mhqsOrb{0%{opacity:0;transform:none}20%{opacity:1}100%{opacity:0;transform:translate(calc(18% - var(--x)),-320%) scale(.4)}}
@keyframes mhqsDrop{0%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:translate(0,190%) scale(1.5)}}
@keyframes mhqsHeal{0%{opacity:0;transform:scale(.6)}40%{opacity:1}100%{opacity:0;transform:translateY(60%) scale(1.8)}}
@keyframes mhqsWhite{0%{opacity:0}20%{opacity:calc(.35 + .45 * var(--amp))}100%{opacity:0}}
@keyframes mhqsCut1{0%{transform:skewY(-8deg) translateX(-110%)}25%{transform:skewY(-8deg) translateX(0)}75%{transform:skewY(-8deg) translateX(0);opacity:1}100%{transform:skewY(-8deg) translateX(110%);opacity:0}}
@keyframes mhqsNum{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}45%{opacity:1;transform:translate(-50%,-50%) scale(.9)}60%{transform:translate(-50%,-62%) scale(calc(1.6 + .6 * var(--amp)))}75%{transform:translate(-50%,-55%) scale(1.35)}100%{opacity:1;transform:translate(-50%,-55%) scale(1.35)}}
@keyframes mhqsCut{to{width:var(--a)}}
@keyframes mhqsShield{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}50%{opacity:1}100%{transform:translate(-50%,-50%) scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqs *{animation-duration:.01s!important;animation-delay:0s!important}}

/* フロリエルは花束の立ち絵(染色も維持)を使い、本人の4コマを小さな1層で送る。
   着弾の3コマ目を数字と同じ1.35秒に置く。回復のときは敵でなく味方の側。 */
.mhqs .bq-floriel-bloom{position:absolute;z-index:2;left:50%;top:53%;width:min(92%,42vmin,320px);aspect-ratio:1;transform:translate(-50%,-50%);background-size:400% 100%;background-repeat:no-repeat;pointer-events:none;opacity:0;animation:bqFlorielBloom .93s .94s steps(1,end) forwards}
.mhqs-heal .bq-floriel-bloom{left:34%;top:59%;width:min(48%,42vmin,320px)}
.mhqs .bq-floriel-charge{position:absolute;z-index:0;left:31%;bottom:22%;width:min(48%,33vmin,260px);aspect-ratio:1;border-radius:50%;transform:translateX(-50%);background:radial-gradient(circle,transparent 44%,#f2dfff77 54%,transparent 56%,#ffd79055 63%,transparent 67%);opacity:0;pointer-events:none;animation:bqFlorielCharge .74s .2s ease-in-out}
.mhqs .hero[class*="m-floriel-"]{left:3%;width:64%;--fl-motion:bqFlorielCast;animation:mhqsEnter .3s ease-out both,var(--fl-motion) .85s .58s ease-in-out}
.mhqs[data-bq-floriel-scene] .band em{white-space:normal;overflow-wrap:anywhere;line-height:1.2;font-size:clamp(12px,3.4vmin,16px)}
.mhqs .hero.m-floriel-cut{--fl-motion:bqFlorielCut}.mhqs .hero.m-floriel-lift,.mhqs .hero.m-floriel-rise{--fl-motion:bqFlorielLift}
.mhqs .hero.m-floriel-swing{--fl-motion:bqFlorielSwing}
.mhqs[data-bq-floriel-armed-ready]{--fl-bouquet:0;--fl-armed:1}
.mhqs .hero.bq-floriel-bouquet{animation:var(--fl-motion) .85s .58s ease-in-out,bqFlorielSwap 1.43s steps(1,end) both}
.mhqs .hero.bq-floriel-armed{opacity:0;--fl-before:0;--fl-during:var(--fl-armed,0);animation:var(--fl-motion) .85s .58s ease-in-out,bqFlorielSwap 1.43s steps(1,end) both}
@keyframes bqFlorielSwap{0%,100%{opacity:var(--fl-before,1)}70%{opacity:var(--fl-during,var(--fl-bouquet,1))}}
@keyframes bqFlorielCut{0%,100%{transform:none}30%{transform:translate(-3%,2%) rotate(-4deg)}62%{transform:translate(12%,-7%) rotate(4deg)}}
@keyframes bqFlorielLift{0%,100%{transform:none}55%{transform:translate(2%,-9%) rotate(-2deg)}}
@keyframes bqFlorielSwing{0%,100%{transform:none}33%{transform:translate(-3%,2%) rotate(-5deg)}73%{transform:translate(11%,-7%) rotate(6deg)}}
@keyframes bqFlorielCast{0%,100%{transform:none}28%{transform:translate(-1%,2%) rotate(-2deg)}68%{transform:translate(5%,-5%) rotate(3deg)}}
@keyframes bqFlorielCharge{0%,100%{opacity:0}45%{opacity:.9}}
@keyframes bqFlorielBloom{0%{opacity:1;background-position:0 0}20%{background-position:33.3333% 0}44%{background-position:66.6667% 0}70%{background-position:100% 0}100%{background-position:100% 0;opacity:0}}
@media(prefers-reduced-motion:reduce){.mhqs .bq-floriel-charge{display:none}.mhqs .hero[class*="m-floriel-"]{animation:none!important}.mhqs .hero.bq-floriel-armed{display:none}.mhqs .bq-floriel-bloom{animation:bqFlorielStill .46s 1.35s steps(1,end) forwards!important}@keyframes bqFlorielStill{0%{background-position:66.6667% 0;opacity:1}100%{background-position:66.6667% 0;opacity:0}}}

`;
const BEAT_QUEST_FX = 'images/fx/battle/';
const BeatQuestAllyAct = ({
  log,
  sp
}) => {
  if (!log || log.k !== 'ally') return null;
  const sc = 0.55 + 0.45 * (log.rate / 100);
  const body = (() => {
    if (log.habit === 'sure') return React.createElement(React.Fragment, null, React.createElement("i", {
      className: "beam"
    }), React.createElement("img", {
      className: "glow",
      src: `${BEAT_QUEST_FX}holy-glow.webp`,
      alt: ""
    }));
    if (log.habit === 'crit') return React.createElement(React.Fragment, null, React.createElement("img", {
      className: "slash",
      style: {
        '--r': '-35deg'
      },
      src: `${BEAT_QUEST_FX}slash-cyan.webp`,
      alt: ""
    }), React.createElement("img", {
      className: "slash b",
      style: {
        '--r': '35deg'
      },
      src: `${BEAT_QUEST_FX}slash-cyan.webp`,
      alt: ""
    }), React.createElement("img", {
      className: "glow",
      src: `${BEAT_QUEST_FX}sparkle-cyan.webp`,
      alt: ""
    }));
    if (log.habit === 'heavy') return React.createElement(React.Fragment, null, React.createElement(BeatQuestBodyImage, {
      sp: sp,
      className: "dash",
      src: beatQuestMonImg(sp)
    }), React.createElement("img", {
      className: "star",
      src: `${BEAT_QUEST_FX}toon-star.webp`,
      alt: ""
    }));
    if (log.habit === 'drain') return React.createElement(React.Fragment, null, [[-80, 120], [-30, 150], [20, 140], [70, 120], [0, 170]].map(([x, y], k) => React.createElement("i", {
      key: k,
      className: "dot",
      style: {
        '--x': `${x}px`,
        '--y': `${y}px`,
        animationDelay: `${k * 0.08}s`
      }
    })), React.createElement("img", {
      className: "glow",
      src: `${BEAT_QUEST_FX}leaf-green.webp`,
      alt: ""
    }));
    return React.createElement(React.Fragment, null, [[38, 34], [58, 46], [46, 30]].map(([l, t], k) => React.createElement("img", {
      key: k,
      className: "mini",
      style: {
        left: `${l}%`,
        top: `${t}%`,
        animationDelay: `${k * 0.18}s`
      },
      src: `${BEAT_QUEST_FX}toon-star.webp`,
      alt: ""
    })));
  })();
  return React.createElement("div", {
    "data-beat-quest-act": log.habit || 'eco',
    className: "mhqb-act",
    style: {
      transform: `scale(${sc})`,
      opacity: 0.6 + 0.4 * (log.rate / 100)
    }
  }, body);
};
const BeatQuestFoeAct = ({
  log,
  aim
}) => {
  if (!log || log.k !== 'foe') return null;
  const ring = log.rate >= 50;
  if (log.target === 'all') return React.createElement("div", {
    "data-beat-quest-act": "wave",
    className: "mhqb-act"
  }, React.createElement("i", {
    className: "wave"
  }), ring ? [17, 50, 83].map(x => React.createElement("i", {
    key: x,
    className: "ring",
    style: {
      left: `${x}%`,
      top: '40%'
    }
  })) : null);
  const x = [17, 50, 83][aim >= 0 ? aim : 1];
  return React.createElement("div", {
    "data-beat-quest-act": "orb",
    className: "mhqb-act"
  }, React.createElement("i", {
    className: "orb",
    style: {
      left: `${x}%`,
      top: '40%'
    }
  }), ring ? React.createElement("i", {
    className: "ring",
    style: {
      left: `${x}%`,
      top: '40%'
    }
  }) : null);
};
const BEAT_QUEST_CARRY = {
  audio: null,
  timer: 0
};
const beatQuestCarryStop = () => {
  const a = BEAT_QUEST_CARRY.audio;
  BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) {
    clearTimeout(BEAT_QUEST_CARRY.timer);
    BEAT_QUEST_CARRY.timer = 0;
  }
  if (a && typeof a.stop === 'function') {
    try {
      a.stop();
    } catch (_) {}
  }
};
const BEAT_QUEST_CARRY_FADE_MS = 220;
const beatQuestCarryFade = ms => {
  const a = BEAT_QUEST_CARRY.audio;
  if (!a || typeof a.fadeOut !== 'function') {
    beatQuestCarryStop();
    return;
  }
  BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) {
    clearTimeout(BEAT_QUEST_CARRY.timer);
    BEAT_QUEST_CARRY.timer = 0;
  }
  let faded = false;
  try {
    faded = a.fadeOut(ms) === true;
  } catch (_) {}
  const stop = () => {
    try {
      a.stop();
    } catch (_) {}
  };
  if (faded) setTimeout(stop, Math.max(0, Number(ms) || 0) + 40);else stop();
};
const beatQuestCarrySong = audio => {
  beatQuestCarryStop();
  if (!audio || typeof audio.stop !== 'function') return false;
  BEAT_QUEST_CARRY.audio = audio;
  BEAT_QUEST_CARRY.count = (BEAT_QUEST_CARRY.count || 0) + 1;
  BEAT_QUEST_CARRY.timer = setTimeout(beatQuestCarryStop, 30000);
  return true;
};
const BEAT_QUEST_WARM = {
  done: false
};
const beatQuestWarmPlay = () => {
  if (BEAT_QUEST_WARM.done || typeof window === 'undefined') return undefined;
  const jobs = [];
  if (typeof RHYTHM_NOTE_SE_RUNTIME !== 'undefined' && RHYTHM_NOTE_SE_RUNTIME && typeof RHYTHM_NOTE_SE_RUNTIME.prepare === 'function') jobs.push(() => RHYTHM_NOTE_SE_RUNTIME.prepare());
  if (typeof RHYTHM_FLICK_PLUME !== 'undefined' && RHYTHM_FLICK_PLUME && RHYTHM_FLICK_PLUME.rgb && typeof rhythmFlickImage === 'function') {
    Object.values(RHYTHM_FLICK_PLUME.rgb).forEach(rgb => {
      jobs.push(() => rhythmFlickImage('plume', rgb));
      jobs.push(() => rhythmFlickImage('wisp', rgb));
    });
  }
  let timer = 0,
    idle = 0,
    k = 0;
  const ric = typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback.bind(window) : null;
  const next = () => {
    timer = 0;
    idle = 0;
    if (k >= jobs.length) {
      BEAT_QUEST_WARM.done = true;
      return;
    }
    try {
      jobs[k++]();
    } catch (_) {}
    timer = setTimeout(() => {
      if (ric) idle = ric(next, {
        timeout: 1500
      });else next();
    }, 120);
  };
  timer = setTimeout(() => {
    if (ric) idle = ric(next, {
      timeout: 1500
    });else next();
  }, 900);
  return () => {
    if (timer) clearTimeout(timer);
    if (idle && typeof window.cancelIdleCallback === 'function') window.cancelIdleCallback(idle);
  };
};
const BEAT_QUEST_SCENE_MS = 2400;
const BEAT_QUEST_SCENE_KO_MS = 3600;
const beatQuestSceneKo = (b, last) => !!(b && last && last.k === 'ally' && b.foe && b.foe.hp <= 0 && b.over === 'win');
const BEAT_QUEST_SCENE_SEEN = {
  key: '',
  onEnd: null
};
const beatQuestSceneDue = b => {
  if (!b || !b.log || !b.log.length) return false;
  const lg = b.log[b.log.length - 1];
  return lg.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== beatQuestSceneKey(b);
};
const BEAT_QUEST_JUST_COLOR = '#fffbe6';
const BEAT_QUEST_JUDGE_COLOR = Object.freeze({
  MARVELOUS: '#fde047',
  EXCELLENT: '#f9a8d4',
  GREAT: '#7dd3fc',
  GOOD: '#a7f3d0',
  BAD: '#94a3b8',
  MISS: '#475569'
});
const BEAT_QUEST_SCENE_FX = Object.freeze({
  sure: 'holy-glow',
  crit: 'slash-cyan',
  heavy: 'toon-star',
  drain: 'leaf-green',
  eco: 'toon-star'
});
const BEAT_QUEST_FINISH_BY_TECH = Object.freeze({
  __proto__: null,
  'sk-0385': 'claw',
  'sk-0400': 'roll',
  'sk-0403': 'cannon',
  'sk-0259': 'thunder',
  'sk-0262': 'chain'
});
const BEAT_QUEST_FINISH_WEAPON_NAMES = Object.freeze({
  __proto__: null,
  'ひっかき': 'claw',
  'ローリンモッチ': 'roll',
  'モッチ砲': 'cannon',
  'サンダー': 'thunder',
  'ライトニング': 'chain'
});
const BEAT_QUEST_FINISH_HABIT = Object.freeze({
  __proto__: null,
  sure: 'beam',
  crit: 'blade',
  heavy: 'impact',
  drain: 'siphon',
  eco: 'flurry'
});
const beatQuestFinishLook = last => {
  if (!last || last.k !== 'ally' || !last.crit) return null;
  return BEAT_QUEST_FINISH_BY_TECH[last.id] || String(last.id || '').startsWith('wq:') && BEAT_QUEST_FINISH_WEAPON_NAMES[last.tech] || BEAT_QUEST_FINISH_HABIT[last.habit] || 'flurry';
};
const BEAT_QUEST_FINISH_MARKS = Object.freeze({
  __proto__: null,
  claw: ['M17 106Q79 27 167 28Q102 47 17 106Z M37 111Q99 41 172 42Q105 65 37 111Z M69 109Q130 51 175 55Q123 77 69 109Z', 'M97 3Q126 56 199 90Q152 85 125 62Q111 42 97 3Z M115 2Q147 55 204 71Q160 64 138 43Z'],
  roll: ['M44 90Q14 56 45 35Q79 11 137 37Q161 49 167 68Q132 30 75 33Q26 41 44 78Q61 97 112 95Q66 108 44 90Z M30 79L0 84L23 75Z', 'M66 98Q127 120 169 87Q188 67 170 46Q207 74 177 97Q137 122 66 98Z M7 59Q30 21 75 22Q28 32 7 70Z M174 50L181 31L181 50L199 45L187 58Z'],
  cannon: ['M5 95L133 64L119 72L158 61L134 74L14 98L42 88Z M23 86L117 62L87 73Z', 'M94 42C111 21 148 39 151 62C138 39 117 36 105 45C92 58 106 76 117 85C96 79 83 59 94 42Z M123 34C151 22 173 45 172 62C163 43 146 36 132 40Z M0 99L138 64L75 90Z'],
  thunder: ['M90 4L155 33L137 41L171 50L149 66L155 53L119 44L135 34Z M91 10L122 38L107 41L125 52L99 42L110 36Z', 'M173 4L160 29L187 27L161 61L176 36L152 40Z M209 39L190 54L202 57L165 68L187 58L177 56Z M125 84L149 69L138 82L154 79L127 100L138 85Z'],
  chain: ['M2 82L82 52L73 64L119 39L109 55L166 58L136 60L91 65L103 51L59 78L65 64Z M34 76L48 80L63 69L49 86Z', 'M135 65L115 80L126 79L85 103L111 82L98 84Z M170 53L202 42L192 53L214 55L176 62L194 55L184 54Z M80 56L86 41L71 46L84 26L80 39L95 34Z'],
  blade: ['M4 104Q30 102 50 92L180 21L61 99L23 108Z M25 111L95 81L53 105Z', 'M73 14L181 90L115 55Z M86 17L159 62L123 45Z M142 49L177 26L149 56Z'],
  beam: ['M3 91L166 60L139 69L16 96Z M34 82L130 63L84 74Z', 'M13 72L151 58L118 65Z M23 106L168 69L108 89Z M162 45L166 59L184 56L172 68L177 83L163 73L148 78L156 65Z'],
  impact: ['M44 76L111 61L103 43L141 60L161 29L158 58L192 53L168 69L182 87L153 78L134 100L138 77L93 86L114 72Z', 'M76 37Q103 18 128 34Q95 28 74 53Z M152 98Q186 93 195 71Q194 100 145 110Z M64 89L25 98L50 85Z'],
  flurry: ['M48 91L115 66L74 88Z M93 55L142 41L111 61Z M123 86L161 64L141 84Z', 'M28 84L109 53L79 73Z M104 99L161 73L135 94Z M142 32L180 17L156 36Z'],
  siphon: ['M147 54Q95 42 45 87Q81 49 123 48Q147 47 156 60Z M154 62Q117 62 86 83Q124 51 154 56Z', 'M158 69Q95 123 23 91Q91 107 147 69Z M148 45L160 35L164 48L183 54L167 62L163 78L151 66L134 61L151 56Z']
});
const BeatQuestFinishMark = ({
  mark,
  superHit
}) => {
  const spectrumId = 'bq-strike-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const paths = BEAT_QUEST_FINISH_MARKS[mark];
  if (!paths) return null;
  const paint = superHit ? {
    fill: 'url(#' + spectrumId + ')'
  } : undefined;
  return React.createElement("svg", {
    className: "tech-mark",
    "data-bq-finish-mark": mark,
    viewBox: "0 0 220 115",
    "aria-hidden": "true",
    focusable: "false"
  }, superHit ? React.createElement("defs", null, React.createElement("linearGradient", {
    id: spectrumId,
    x1: "0%",
    y1: "0%",
    x2: "100%",
    y2: mark === 'cannon' || mark === 'beam' ? '0%' : '65%'
  }, React.createElement("stop", {
    offset: "0%",
    stopColor: "#ff7247"
  }), React.createElement("stop", {
    offset: "18%",
    stopColor: "#ffe45c"
  }), React.createElement("stop", {
    offset: "35%",
    stopColor: "#aeff79"
  }), React.createElement("stop", {
    offset: "53%",
    stopColor: "#5beaff"
  }), React.createElement("stop", {
    offset: "71%",
    stopColor: "#8ba8ff"
  }), React.createElement("stop", {
    offset: "83%",
    stopColor: "#c693ff"
  }), React.createElement("stop", {
    offset: "100%",
    stopColor: "#ff70cc"
  }))) : null, React.createElement("g", {
    className: "mark-once"
  }, React.createElement("path", {
    className: "mark-edge",
    d: paths[0]
  }), React.createElement("path", {
    className: "mark-ink",
    style: paint,
    d: paths[0]
  })), superHit ? React.createElement("g", {
    className: "mark-echo"
  }, React.createElement("path", {
    className: "mark-edge",
    d: paths[1]
  }), React.createElement("path", {
    className: "mark-ink",
    style: paint,
    d: paths[1]
  })) : null, React.createElement("path", {
    className: "mark-tip",
    d: "M151 57L154 63L163 61L157 67L160 72L153 69L147 73L149 67L143 64L150 63Z"
  }));
};
const beatQuestSceneKey = b => `${b.run ? b.run.seed : ''}|${b.run ? b.run.step : 0}|${b.log.length}${Number.isInteger(b.foe?.phase) ? '|' + b.foe.phase : ''}`;
const beatQuestSceneBig = last => !!(last && last.k === 'ally' && (last.crit || last.rate >= 95));
const beatQuestFlorielScene = (b, last) => {
  if (!(b?.run?.story || b?.run?.train) || !['ally', 'heal'].includes(last?.k) || b.members?.[last.i]?.sp !== 'Floriel' || !last.tech || typeof beatQuestWeaponNamesOf !== 'function' || typeof BATTLE_FX_RENEW_SHEETS === 'undefined' || typeof BATTLE_FX_RENEW_SE_LAZY === 'undefined') return null;
  const names = beatQuestWeaponNamesOf('Floriel');
  if (!names) return null;
  const w = /^wq:[\w-]{1,40}:([nuL])$/.exec(last.id || '');
  let slot = null,
    i = -1;
  for (const k of ['n', 'u']) {
    const j = names[k].indexOf(last.tech);
    if (j >= 0) {
      slot = k;
      i = j;
      break;
    }
  }
  if (!slot || i > 8) return null;
  if (w) {
    if ((w[1] === 'n' ? 'n' : 'u') !== slot) return null;
  } else if (!beatQuestTechsOf('Floriel').some(t => t.name === last.tech && (t.id === last.id || !last.id && last.k === 'heal' && last.onAttack))) return null;
  const key = slot + i,
    snow = key === 'u5';
  const sheet = BATTLE_FX_RENEW_SHEETS[snow ? 'floriel-u6' : 'floriel-skill-' + key];
  const src = BATTLE_FX_RENEW_SE_LAZY[snow ? 'florielU6' : 'floriel:' + key];
  if (!sheet || sheet.n !== 4 || !src) return null;
  return {
    key,
    sheet: sheet.src,
    src,
    seAt: snow ? 430 : 940 + (typeof BATTLE_FX_RENEW_FLORIEL !== 'undefined' ? BATTLE_FX_RENEW_FLORIEL[key]?.se || 0 : 0),
    unique: slot === 'u'
  };
};
const beatQuestSceneSe = (last, floriel = null) => {
  if (!last || last.k === 'rest') return [];
  const a = f => `audio/${f}.mp3`;
  if (floriel) return [{
    at: 0,
    src: a(beatQuestSceneBig(last) ? 'se-ms-big-rise' : 'se-ms-cut-rise')
  }, ...(floriel.unique && floriel.key !== 'u5' ? [{
    at: 270,
    src: a('se-ms-kiki-charge')
  }] : []), {
    at: floriel.seAt,
    src: floriel.src,
    local: true
  }];
  if (last.k === 'foe') return [{
    at: 0,
    src: a('se-bt-magic-cast')
  }, {
    at: 420,
    src: a('se-raid-whoosh')
  }, {
    at: 1150,
    src: a('se-bt-guard')
  }, ...(last.v > 0 ? [{
    at: 1350,
    src: a('se-bt-dark-hit')
  }] : []), {
    at: 1780,
    src: a('se-ms-strike-s')
  }];
  if (last.k === 'heal') return [{
    at: 0,
    src: a('se-ms-cut-rise')
  }, {
    at: 900,
    src: a('se-bt-magic-cast')
  }, {
    at: 1350,
    src: a('se-bt-holy-hit')
  }, {
    at: 1780,
    src: a('se-ms-cheer')
  }];
  const cast = {
    sure: 'se-bt-magic-cast',
    crit: 'se-ms-slash-l',
    heavy: 'se-bt-swing',
    drain: 'se-bt-plant-hit',
    eco: 'se-bt-jab'
  }[last.habit] || 'se-bt-jab';
  const hit = {
    sure: 'se-bt-holy-hit',
    crit: 'se-bt-blade-2',
    heavy: 'se-ms-strike-l',
    drain: 'se-bt-plant-hit',
    eco: 'se-bt-punch'
  }[last.habit] || 'se-bt-punch';
  const big = beatQuestSceneBig(last);
  return [{
    at: 0,
    src: a(big ? 'se-ms-big-rise' : 'se-ms-cut-rise')
  }, ...(big ? [{
    at: 450,
    src: a('se-ms-kiki-charge')
  }] : []), {
    at: 950,
    src: a(cast)
  }, {
    at: 1350,
    src: a(last.crit ? 'se-ms-big-boom' : hit)
  }, ...[1450, 1550, 1650].map(at => ({
    at,
    src: a('se-bt-card-pick')
  })), {
    at: 1780,
    src: a(big || last.rate >= 90 ? 'se-ms-big-boom' : 'se-ms-strike-s')
  }];
};
const BeatQuestSceneArt = ({
  m,
  className,
  centered = true,
  mirrored = false,
  attacking = false,
  formFlash = false
}) => {
  if (typeof BeatQuestBody === 'function') return React.createElement(BeatQuestBody, {
    m: m,
    size: 280,
    className: className,
    centered: centered,
    mirrored: mirrored,
    form: attacking ? 'after' : 'before',
    formFlash: formFlash
  });
  const mon = beatQuestMonOf(m.sp);
  const src = mon ? mon.imgUrl || '' : '';
  return React.createElement("img", {
    className: className,
    src: src,
    alt: "",
    draggable: false
  });
};
const BeatQuestScene = ({
  b,
  onDone
}) => {
  const last = b.log[b.log.length - 1];
  const numRef = React.useRef(null);
  const doneRef = React.useRef(false);
  const timers = React.useRef([]);
  const florielSe = React.useRef(null);
  const stopFlorielSe = () => {
    if (florielSe.current) {
      florielSe.current.stop(0);
      florielSe.current = null;
    }
  };
  const finish = () => {
    if (doneRef.current) return;
    stopFlorielSe();
    doneRef.current = true;
    timers.current.forEach(clearTimeout);
    onDone();
  };
  const amp = Math.max(0.4, Math.min(1.25, (last.rate || 0) / 100 + (last.crit ? 0.2 : 0)));
  const split = beatQuestSplitOf(b, last);
  const shown = last.k === 'ally' ? split.fin : last.v;
  const big = beatQuestSceneBig(last);
  const ko = beatQuestSceneKo(b, last),
    sceneMs = ko ? BEAT_QUEST_SCENE_KO_MS : BEAT_QUEST_SCENE_MS;
  const floriel = beatQuestFlorielScene(b, last);
  const [armedReady, setArmedReady] = React.useState(false);
  React.useEffect(() => {
    let active = true;
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
      for (const se of [...beatQuestSceneSe(last, floriel), ...(ko ? [{
        at: 1950,
        src: 'audio/se-bt-ko.mp3'
      }, {
        at: 2600,
        src: 'audio/se-raid-boom-big.mp3'
      }] : [])]) timers.current.push(setTimeout(() => {
        if (!doneRef.current) {
          if (!se.local) Audio_.fgPlaySeFile(se.src);else {
            const wanted = () => active && !doneRef.current;
            Promise.resolve(Audio_.fgPlaySeFile(se.src, {
              wanted
            })).then(h => {
              if (!h) return;
              if (wanted()) florielSe.current = h;else h.stop(0);
            }).catch(() => {});
          }
        }
      }, se.at));
    }
    let counter = 0,
      lastNumber = null;
    const t0 = performance.now(),
      from = 1350,
      to = 1750;
    const step = () => {
      const t = performance.now() - t0;
      const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
      const value = Math.round(shown * u);
      const key = shown === 0 && last.k !== 'heal' ? u > 0 ? 'miss' : '' : value;
      if (numRef.current && key !== lastNumber) {
        lastNumber = key;
        numRef.current.textContent = key === 'miss' ? last.k === 'ally' ? '' : 'ノーダメージ' : key === '' ? '' : `${last.k === 'heal' ? '+' : last.k === 'foe' ? '−' : ''}${value.toLocaleString()}`;
      }
      if (t < to && !doneRef.current) counter = setTimeout(step, Math.min(34, Math.max(1, to - t)));
    };
    timers.current.push(setTimeout(step, from - 20), setTimeout(finish, sceneMs));
    return () => {
      active = false;
      stopFlorielSe();
      clearTimeout(counter);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const pct = (v, max) => `${Math.max(0, Math.min(100, v / max * 100))}%`;
  const foeAfter = b.foe.hp,
    foeBefore = last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + split.fin) : b.foe.hp;
  const finishMark = !floriel && shown > 0 ? beatQuestFinishLook(last) : null;
  const motion = last.k === 'foe' ? 'lunge' : last.k === 'heal' ? 'pray' : {
    sure: 'aim',
    crit: 'dash',
    heavy: 'jump',
    drain: 'sway',
    eco: 'bob'
  }[last.habit] || 'bob';
  const swing = floriel && (floriel.key === 'u7' || floriel.key === 'u8');
  const swordArt = swing && !who?.colors?.some(Boolean);
  const florielMove = swing ? 'swing' : floriel?.unique ? 'lift' : ['n1', 'n2', 'n8'].includes(floriel?.key) ? 'cut' : ['n3', 'n6', 'n7'].includes(floriel?.key) ? 'rise' : 'cast';
  const bloom = floriel && (shown > 0 || last.k === 'heal') ? React.createElement("i", {
    className: "bq-floriel-bloom",
    "data-bq-floriel-fx": floriel.key,
    style: {
      backgroundImage: 'url("' + floriel.sheet + '")'
    },
    "aria-hidden": "true"
  }) : null;
  const label = last.k === 'foe' ? `${b.foe.name}の「${last.tech}」` : `${who ? who.name || beatQuestMonName(who.sp) : ''}の「${last.tech}」`;
  const sup = last.k === 'ally' && last.crit && last.superCrit === true;
  const hurtEach = last.k === 'foe' ? last.target === 'all' ? Math.round(last.v / 3) : last.v : 0;
  return React.createElement("div", {
    "data-beat-quest-scene": last.k,
    "data-bq-floriel-scene": floriel?.key,
    "data-bq-floriel-armed-ready": armedReady || undefined,
    "data-beat-quest-scene-big": big ? '1' : undefined,
    "data-beat-quest-scene-ko": ko ? '1' : undefined,
    className: `mhqs mhqs-${last.k}${big ? ' big' : ''}${ko ? ' ko' : ''}${last.crit && last.k === 'ally' ? ' bqcrit' : ''}${last.crit && last.superCrit === true && last.k === 'ally' ? ' bqsuper' : ''}`,
    style: {
      '--amp': amp,
      ...beatQuestStoryBattleBgStyle(b)
    },
    onClick: finish
  }, React.createElement("div", {
    className: "shake"
  }, React.createElement("i", {
    className: "field-bg",
    "aria-hidden": "true"
  }), React.createElement("div", {
    className: "foe"
  }, React.createElement(BeatQuestBodyImage, {
    sp: b.foe.look || b.foe.sp,
    className: `art ${last.k === 'foe' ? 'm-lunge' : last.k === 'ally' ? 'hit' : ''}`,
    src: beatQuestMonImg(b.foe.look || b.foe.sp)
  }), last.k === 'ally' ? bloom : null, finishMark ? React.createElement(BeatQuestFinishMark, {
    mark: finishMark,
    superHit: sup
  }) : null), floriel?.unique ? React.createElement("i", {
    className: "bq-floriel-charge",
    "aria-hidden": "true"
  }) : null, last.k === 'heal' ? bloom : null, ally && who ? React.createElement(BeatQuestSceneArt, {
    m: who,
    attacking: true,
    formFlash: true,
    className: `hero m-${floriel ? 'floriel-' + florielMove : motion}${swordArt ? ' bq-floriel-bouquet' : ''}`
  }) : null, swordArt ? React.createElement("img", {
    className: "hero m-floriel-swing bq-floriel-armed",
    src: "images/xmas-special-2026/armed.webp",
    alt: "",
    "aria-hidden": "true",
    draggable: false,
    onLoad: () => setArmedReady(true)
  }) : null, !floriel && !finishMark && (shown > 0 || last.k === 'heal') ? React.createElement("i", {
    className: "painted-hit",
    "aria-hidden": "true"
  }) : null, last.k === 'ally' && last.crit && shown > 0 ? React.createElement("i", {
    className: "impact-flare",
    "aria-hidden": "true"
  }) : null), React.createElement("div", {
    className: "ui"
  }, React.createElement("div", {
    className: "band"
  }, last.k === 'ally' ? React.createElement("i", {
    className: "fin"
  }, "フィニッシュ") : null, React.createElement("em", null, label), React.createElement("small", null, last.k === 'foe' ? `${last.rate}% 防いだ` : `成績 ${last.rate}%`)), React.createElement("div", {
    className: "foe"
  }, last.k === 'ally' ? React.createElement("div", {
    className: "hit-readout",
    "data-wide-face": b.foe.sp === 'Ghost' ? "1" : undefined
  }, last.crit && shown > 0 ? sup ? React.createElement("span", {
    className: "critlbl s",
    "data-beat-quest-crit": "super"
  }, React.createElement("b", null, "SUPER"), ' ', React.createElement("b", null, "CRITICAL!")) : React.createElement("span", {
    className: "critlbl n",
    "data-beat-quest-crit": "crit"
  }, React.createElement("b", null, "CRITICAL!")) : null, React.createElement("b", {
    className: "num",
    ref: numRef
  }, "0")) : null, React.createElement("div", {
    className: "hp"
  }, React.createElement("i", {
    className: "ghost",
    style: {
      '--b': pct(foeBefore, b.foe.hpMax),
      '--a': pct(foeAfter, b.foe.hpMax)
    }
  }), React.createElement("i", {
    className: "cur",
    style: {
      '--b': pct(foeBefore, b.foe.hpMax),
      '--a': pct(foeAfter, b.foe.hpMax)
    }
  }))), last.k === 'foe' || last.k === 'heal' ? React.createElement("div", {
    className: "party"
  }, b.members.map((m, i) => {
    const hit = last.k === 'foe' && (last.target === 'all' || last.aim === i);
    const before = hit ? Math.min(m.hpMax, m.hp + hurtEach) : m.hp;
    return React.createElement("div", {
      key: i,
      className: `pm${hit ? ' hit' : ''}`
    }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
      m: m
    }) : React.createElement("img", {
      src: beatQuestFaceSrc(m.sp),
      alt: "",
      draggable: false
    }), hit ? React.createElement("i", {
      className: "shield",
      style: {
        opacity: 0.25 + 0.75 * (last.rate / 100)
      }
    }) : null, React.createElement("div", {
      className: "hp"
    }, React.createElement("i", {
      className: "ghost",
      style: {
        '--b': pct(before, m.hpMax),
        '--a': pct(m.hp, m.hpMax)
      }
    }), React.createElement("i", {
      className: "cur g",
      style: {
        '--b': pct(before, m.hpMax),
        '--a': pct(m.hp, m.hpMax)
      }
    })));
  }), React.createElement("b", {
    className: "num",
    ref: numRef
  }, "0")) : null), big && who && !last.crit ? React.createElement("div", {
    className: "cutin"
  }, React.createElement(BeatQuestSceneArt, {
    m: who,
    attacking: true,
    className: "face",
    centered: false
  }), React.createElement("b", null, "パーフェクト!")) : null, ko ? React.createElement("b", {
    className: "ko-stamp",
    "data-beat-quest-ko-stamp": true
  }, b.run?.nextPhase ? '復活!' : '撃破!') : null);
};
const BeatQuestTurnFx = ({
  quest
}) => {
  if (!quest || !quest.turn || !quest.label) return null;
  return React.createElement(React.Fragment, null, typeof BeatQuestPlayBack === 'function' ? React.createElement(BeatQuestPlayFront, {
    quest: quest
  }) : null, typeof BeatQuestPlayGateView === 'function' ? React.createElement(BeatQuestPlayGateView, null) : null);
};
const beatQuestElTable = () => typeof BEAT_QUEST_ELEMENTS === 'object' && BEAT_QUEST_ELEMENTS ? BEAT_QUEST_ELEMENTS : {};
const BeatQuestElementIcon = ({
  el,
  size = 16,
  label = false,
  className = ''
}) => {
  const m = BEAT_QUEST_EL_MARK[el],
    e = BEAT_QUEST_ELEMENTS[el];
  if (!m || !e) return null;
  return React.createElement("span", {
    "data-beat-quest-el": el,
    className: className,
    role: "img",
    "aria-label": `属性 ${e.label}`,
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      gap: 2,
      flex: '0 0 auto',
      lineHeight: 1
    }
  }, React.createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    "aria-hidden": "true",
    style: {
      display: 'block',
      flex: `0 0 ${size}px`
    }
  }, React.createElement("circle", {
    cx: "12",
    cy: "12",
    r: "11.5",
    fill: "#0b0820",
    stroke: m.color,
    strokeWidth: "1.5"
  }), m.d ? React.createElement("path", {
    d: m.d,
    fill: m.color,
    transform: "translate(2.4 2.4) scale(.8)"
  }) : React.createElement("path", {
    d: m.stroke,
    fill: "none",
    stroke: m.color,
    strokeWidth: "2.6",
    strokeLinecap: "round",
    transform: "translate(2.4 2.4) scale(.8)"
  })), label ? React.createElement("small", {
    style: {
      fontSize: 10,
      fontWeight: 900,
      color: m.color
    }
  }, e.label) : null);
};
const BEAT_QUEST_FLAME_D = 'M12 2.5c.6 3.6 3.2 5.2 4.6 7.6 1.9 3.2.6 9.4-4.6 9.4S5.5 13.3 7.4 10c.8-1.4 1.6-2.2 1.8-4 1.3 1 1.7 2.4 1.7 3.8C12.6 8 12.9 5.6 12 2.5z';
const BeatQuestFlames = ({
  n,
  size = 10
}) => n > 0 ? React.createElement("i", {
  className: "bqv-flames",
  "aria-hidden": "true"
}, Array.from({
  length: Math.min(3, n)
}, (_, k) => React.createElement("svg", {
  key: k,
  viewBox: "0 0 24 24",
  width: size,
  height: size
}, React.createElement("path", {
  d: BEAT_QUEST_FLAME_D,
  fill: "#f97316",
  stroke: "#7c2d12",
  strokeWidth: "1.2"
})))) : null;
const BeatQuestEl = ({
  el,
  s
}) => React.createElement(BeatQuestElementIcon, {
  el: el,
  size: s ? 16 : 20
});
const beatQuestFxLogText = last => last && Array.isArray(last.fx) && last.fx.length ? `・${last.fx.map(id => (BEAT_QUEST_TECH_FX[id] || {}).name).filter(Boolean).join('・')}` : '';
const beatQuestMarksOf = (m, foe = false) => {
  const out = [];
  if (!foe) {
    const fx = m.fx || {};
    if (m.streak > 0) out.push({
      t: `連打 ×${m.streak}`,
      k: 'up'
    });
    if (fx.chain) out.push({
      t: `組 ${Math.min(m.chain || 0, BEAT_QUEST_SET_CHAIN.need)}/${BEAT_QUEST_SET_CHAIN.need}`,
      k: 'up'
    });
  }
  for (const x of Array.isArray(m.buffs) ? m.buffs : []) if (x && x.name && x.turns > 0) out.push({
    t: `${x.name} ${x.turns}T`,
    k: x.bad ? 'down' : 'up'
  });
  return out;
};
const beatQuestFxShort = fx => {
  const p = v => `${Math.round(v * 100)}%`,
    out = [];
  if (!fx) return out;
  if (fx.atk) out.push(`攻撃+${p(fx.atk)}`);
  if (fx.hp) out.push(`ライフ+${p(fx.hp)}`);
  if (fx.guardUp) out.push(`防御+${p(fx.guardUp)}`);
  if (fx.streak) out.push('連打の手甲');
  if (fx.gamble) out.push('賭けの指輪');
  if (fx.chain) out.push('打楽器の組');
  if (fx.healer) out.push('癒しの花');
  if (fx.gutsUp && fx.gutsUp !== 1) out.push(`ガッツ回復×${fx.gutsUp}`);
  if (fx.marvUp) out.push(`MARVELOUSで+${p(fx.marvUp)}`);
  if (fx.fullUp) out.push(`フルコンボで+${p(fx.fullUp)}`);
  if (fx.foeHurt) out.push(`受けるダメージ+${p(fx.foeHurt)}`);
  return out;
};
const beatQuestTry = (b, who, i, perf, techId) => {
  if (!b || typeof beatQuestTurnApply !== 'function') return null;
  const r = beatQuestTurnApply({
    ...b,
    over: null,
    queue: [{
      who,
      i
    }]
  }, perf, techId);
  return r.log.length > b.log.length ? r.log[r.log.length - 1] : null;
};
const beatQuestPredictAlly = (b, i, tech) => {
  if (!tech) return null;
  const lo = beatQuestTry(b, 'ally', i, {
    rate: 0.85,
    base: 0.85,
    crit: false,
    critForce: 0,
    marv: 0.5,
    full: false
  }, tech.id);
  const hi = beatQuestTry(b, 'ally', i, {
    rate: 1,
    base: 1,
    crit: tech.habit === 'crit',
    critForce: tech.habit === 'crit' ? 1 : 0,
    marv: 1,
    just: 1,
    full: true
  }, tech.id);
  if (!lo || !hi) return null;
  const a = Math.min(lo.v, hi.v),
    z = Math.max(lo.v, hi.v);
  return {
    lo: a,
    hi: z,
    heal: lo.k === 'heal',
    sup: lo.sup || '',
    kill: lo.k === 'ally' && b.foe.hp > 0 && a >= b.foe.hp,
    maybe: lo.k === 'ally' && b.foe.hp > 0 && z >= b.foe.hp
  };
};
const beatQuestPredictFoe = b => {
  if (!b || b.over || !(b.foe.hp > 0) || typeof beatQuestFoeTechNow !== 'function') return null;
  const inQueue = b.queue.some(q => q.who === 'foe');
  const bb = inQueue ? b : {
    ...b,
    round: b.round + 1
  };
  const t = beatQuestFoeTechNow(bb);
  if (!t) return null;
  const l = beatQuestTry(bb, 'foe', 0, {
    rate: 0
  }, null);
  if (!l) return null;
  const g = beatQuestTry(bb, 'foe', 0, {
    rate: 0.85
  }, null);
  const each = x => x ? x.target === 'all' ? Math.round(x.v / 3) : x.v : 0;
  const hit = l.target === 'all' ? bb.members.map((m, i) => m.hp > 0 ? i : -1).filter(i => i >= 0) : [l.aim];
  return {
    t,
    target: l.target,
    aim: l.aim,
    v: each(l),
    lo: each(g),
    hit,
    stars: typeof beatQuestTechStars === 'function' ? beatQuestTechStars(t) : 1,
    dan: typeof beatQuestTechDan === 'function' ? beatQuestTechDan(t, bb.tier, true) : 3
  };
};
const BEAT_QUEST_TURN_LIVE = {
  q: null,
  unit: 0,
  dealt: 0,
  n: 0,
  w: 0,
  logAt: -1,
  on: null,
  playing: false
};
const beatQuestQuietLoading = () => !!BEAT_QUEST_TURN_LIVE.playing;
const beatQuestTurnLiveStart = (q, logAt) => {
  Object.assign(BEAT_QUEST_TURN_LIVE, {
    q,
    unit: Number(q && q.unit) || 0,
    dealt: 0,
    n: 0,
    w: 0,
    logAt
  });
};
const beatQuestTurnOnJudge = (q, judgment, precise = false) => {
  const L = BEAT_QUEST_TURN_LIVE;
  if (L.q !== q) beatQuestTurnLiveStart(q, L.logAt);
  const W = q && q.habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  const w = Number(W[judgment]) || 0;
  L.n += 1;
  L.w += w;
  const v = q && !q.foe ? L.unit * w : 0;
  L.dealt += v;
  if (typeof L.on === 'function') {
    try {
      L.on(judgment, v, !!precise && judgment === 'MARVELOUS');
    } catch (_) {}
  }
};
const beatQuestSplitOf = (b, log) => {
  const notes = log && log.k === 'ally' && Number.isFinite(log.nd) ? Math.max(0, Math.min(log.v, log.nd)) : 0;
  return {
    notes,
    fin: Math.max(0, (log && log.v || 0) - notes),
    n: log && Number.isFinite(log.nn) ? log.nn : 0
  };
};
const BEAT_QUEST_VIEW_CSS = `
.bqv-main{flex:1;min-height:0;display:flex;flex-direction:column}
.bqv-scroll{flex:1;min-height:0;overflow-y:auto;padding:0 12px 8px;display:flex;flex-direction:column;gap:8px}
.bqv-el{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;flex:0 0 20px;border-radius:999px;font-style:normal;font-size:11px;font-weight:900;color:#0b0820;line-height:1}
.bqv-el.s{width:16px;height:16px;flex-basis:16px;font-size:10px}
.bqv-chip{display:inline-flex;align-items:center;gap:2px;height:20px;padding:0 6px;border-radius:8px;border:1px solid #3b3566;background:#0f0c22;font-size:11px;font-weight:900;color:#e2e8f0;white-space:nowrap}
.bqv-chip.up{border-color:#fbbf24;color:#fde68a}
.bqv-chip.down{border-color:#a78bfa;color:#c4b5fd}
.bqv-chip.good{border-color:#fde047;background:#fde047;color:#1a1300}
.bqv-chip.weak{border-color:#38bdf8;color:#7dd3fc}
.bqv-chip.none{color:#64748b}
.bqv-foe{position:relative;display:grid;grid-template-columns:104px minmax(0,1fr);gap:6px 10px;padding:8px;border-radius:16px;border:1px solid #3b3566;background:#1a1433}
.bqv-foe .artbox{position:relative;height:104px;border-radius:12px;background:radial-gradient(circle at 50% 62%,#3b2370,#140f2a);overflow:hidden}
.bqv-foe .artbox img.art{position:absolute;left:50%;bottom:2px;height:94%;max-width:96%;transform:translateX(-50%);object-fit:contain}
.bqv-foe .artbox img.art.hit{animation:mhqbHit .6s ease-out}
.bqv-foe .artbox img.art.down{opacity:.45;filter:grayscale(.6)}
.bqv-foe .info{min-width:0;display:flex;flex-direction:column;gap:4px}
.bqv-foe .nm{display:flex;align-items:center;gap:6px;min-width:0}
.bqv-foe .nm b{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-foe .nm small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-bar{position:relative;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
.bqv-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:999px}
.bqv-bar i.cur{background:#ef4444;transition:width .25s ease-out}
.bqv-bar i.pred{background:repeating-linear-gradient(45deg,#fde047 0 4px,#f59e0b 4px 8px);border-radius:0}
.bqv-bar i.pred.lo{opacity:.55}
.bqv-num{display:flex;justify-content:space-between;align-items:baseline;gap:6px;font-size:11px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-num b{font-size:13px;font-weight:900;color:#fff}
.bqv-fst{display:flex;gap:8px;font-size:10px;font-weight:700;color:#94a3b8;white-space:nowrap;font-variant-numeric:tabular-nums}
.bqv-fst b{margin-left:3px;font-size:12px;font-weight:900;color:#fff}
.bqv-chips{display:flex;gap:4px;flex-wrap:wrap;min-height:20px}
.bqv-low{grid-column:1 / -1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px}
.bqv-pbox,.bqv-next{min-width:0;padding:6px 8px;border-radius:12px}
.bqv-pbox{border:2px solid #fde047;background:#2a2100}
.bqv-pbox.off{border:1px solid #3b3566;background:#0f0c22}
.bqv-pbox small i{font-style:normal}
.bqv-pbox small,.bqv-next small{display:block;font-size:11px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-pbox small{color:#fde68a}
.bqv-pbox.off small{color:#94a3b8}
.bqv-pbox b{display:flex;align-items:center;gap:4px;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;line-height:1.3}
.bqv-pbox.off b{font-size:13px;color:#94a3b8;line-height:1.9}
.bqv-pbox b em{font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px}
.bqv-pbox b em.may{background:none;color:#fde68a;border:1px solid #fde047}
.bqv-next{border:2px solid #ef4444;background:#3b0d14}
.bqv-next small{color:#fca5a5}
.bqv-next b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;min-width:0}
.bqv-dan{margin-left:auto;display:inline-flex;align-items:flex-end;gap:2px;flex:0 0 auto;font-style:normal}
.bqv-dan span{width:4px;border-radius:2px;background:#4b4370}
.bqv-dan span:nth-child(1){height:5px}.bqv-dan span:nth-child(2){height:7px}.bqv-dan span:nth-child(3){height:9px}.bqv-dan span:nth-child(4){height:11px}.bqv-dan span:nth-child(5){height:13px}
.bqv-dan span.on{background:#f87171}
.bqv-mem .bqv-bar i.pred{position:absolute;top:0;bottom:0;background:repeating-linear-gradient(45deg,#f87171 0 3px,#7f1d1d 3px 6px);border-radius:0}
.bqv-mem .bqv-bar i.pred.lo{background:repeating-linear-gradient(45deg,#fca5a5 0 3px,#b91c1c 3px 6px)}
.bqv-chip.danger{border-color:#ef4444;background:#7f1d1d;color:#fff}
.bqv-next .pd{display:flex;justify-content:space-between;align-items:baseline;gap:4px;font-size:11px;font-weight:700;color:#fecaca;white-space:nowrap}
.bqv-next .pd em{font-style:normal;font-size:16px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.bqv-next .pd em.aim{font-size:12px;color:#fde047}
.bqv-order{display:flex;align-items:center;gap:4px;min-height:36px}
.bqv-order small{font-size:11px;font-weight:700;color:#cbd5e1;margin-right:2px;white-space:nowrap}
.bqv-order.r{display:none}
.bqv-order img{width:32px;height:32px;border-radius:8px;border:1px solid #3b3566;background:#1e1a36;object-fit:cover}
.bqv-order img.now{border:2px solid #fde047}
.bqv-order img.foe{border-color:#f87171}
.bqv-order img.foe.now{border-color:#fde047}
.bqv-party{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.bqv-mem{position:relative;min-width:0;padding:6px;border-radius:14px;border:1px solid #3b3566;background:#1e1a36}
.bqv-mem.now{border:2px solid #fde047;padding:5px}
.bqv-mem.down{opacity:.4}
.bqv-mem.hurt{animation:mhqbHurt .5s ease-out}
.bqv-mem .r1{display:flex;gap:6px;align-items:center;min-width:0}
.bqv-mem .r1 img{width:32px;height:32px;flex:0 0 32px;border-radius:8px;object-fit:cover;background:#140f2a}
.bqv-mem .r1 div{min-width:0}
.bqv-mem .r1 b{display:block;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-mem .r1 b.long{font-size:11px}
.bqv-mem .r1 small{display:flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-mem .r1 small .s2{display:none}
.bqv-mem .st{display:flex;gap:6px;margin-top:4px;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-mem .st b{font-size:11px;font-weight:900;color:#fff}
.bqv-chip.hate{border-color:#c2410c;color:#fdba74}
.bqv-chip.hate.aim{border-color:#f97316;background:#431407}
.bqv-tech small .fl{margin-left:3px}
.bqv-flames{display:inline-flex;gap:0;vertical-align:-1px;font-style:normal}
.bqv-g{margin-top:4px;font-size:10px;font-weight:700;color:#cbd5e1}
.bqv-g .lb{display:flex;justify-content:space-between;align-items:baseline;white-space:nowrap}
.bqv-g .lb b{font-size:11px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.bqv-g .bqv-bar{height:6px;margin-top:1px}
.bqv-g .bqv-bar i{transition:width .25s ease-out}
.bqv-mem .marks{display:flex;gap:3px;margin-top:4px;height:20px;overflow:hidden}
.bqv-mem .marks .bqv-chip{height:18px;padding:0 4px;font-size:10px}
.bqv-mem .gear{margin-top:3px;font-size:10px;font-weight:700;line-height:1.35;color:#a7f3d0;height:2.7em;overflow:hidden}
.bqv-mem .gear div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-mem .gear .none{color:#64748b}
.bqv-mem .dmg{position:absolute;right:4px;top:4px;padding:1px 5px;border-radius:8px;background:#b91c1c;font-size:11px;font-weight:900;color:#fff;animation:bqvFade 1.6s ease-out forwards}
@keyframes bqvFade{0%,70%{opacity:1}100%{opacity:0}}
.bqv-panel{display:flex;flex-direction:column;gap:6px;padding:8px 12px calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #3b3566;background:#0f0b22}
.bqv-panel .head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.bqv-panel .head h3{font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-panel .head small{font-size:11px;font-weight:900;color:#fbbf24;white-space:nowrap}
.bqv-techs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.bqv-tech{display:flex;flex-direction:column;gap:1px;min-width:0;min-height:44px;padding:5px 8px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;text-align:left;box-shadow:0 3px 0 #0e0a20}
.bqv-tech:active{transform:translateY(3px);box-shadow:none}
.bqv-tech[aria-pressed="true"]{border:2px solid #fde047;padding:4px 7px}
.bqv-tech:disabled{opacity:.45;box-shadow:none}
.bqv-tech b{display:flex;gap:4px;font-size:13px;font-weight:900;white-space:nowrap;min-width:0;line-height:1.3}
.bqv-tech b em{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;font-style:normal}
.bqv-tech b i{font-style:normal;font-size:11px;color:#fbbf24}
.bqv-tech small{font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.4}
.bqv-tech small em{font-style:normal;color:#fde68a}
.bqv-tech small.ds{color:#94a3b8;white-space:normal;word-break:auto-phrase;height:2.8em}
.bqv-tech.rest b em{color:#fde68a}
.bqv-panel .warn{font-size:13px;font-weight:700;color:#fca5a5}
@media (max-width:360px){.bqv-next .pd em{font-size:14px}.bqv-next .pd em.aim{font-size:11px}.bqv-mem .st{gap:3px;font-size:9px;letter-spacing:-.3px}.bqv-mem .st b{font-size:10px}.bqv-tech small .hb{display:none}.bqv-mem .r1 small .s2{display:none!important}.bqv-mem .st{display:flex!important;margin-top:2px}.bqv-g{margin-top:2px}.bqv-pbox b{font-size:16px}.bqv-tech small.ds{display:none}.bqv-mem .gear{display:none}.bqv-mem .r1 img{width:24px;height:24px;flex-basis:24px}.bqv-mem .r1 b,.bqv-mem .r1 b.long{font-size:11px}.bqv-pbox small i{display:none}}
@media (max-height:640px){.bqv-foe{grid-template-columns:80px minmax(0,1fr)}.bqv-foe .artbox{height:80px}.bqv-tech small.ds{display:none}.bqv-mem .gear,.bqv-R .mhqb-run,.bqv-order{display:none}.bqv-mem .st{margin-top:1px;gap:5px}.bqv-mem .marks{margin-top:2px}}
/* 横(左右に分ける・窓口 12/13 18時「左に味方3体と技・ガッツ、右に敵と体力のバー・ダメージ予測」) */
.bqv-wide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"L R" "P R";column-gap:10px;padding:0 10px 0 calc(10px + var(--mh-sa-left,0px))}
.bqv-wide .bqv-scroll{display:contents}
.bqv-wide .bqv-L{grid-area:L;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px}
.bqv-wide .bqv-R{grid-area:R;min-height:0;overflow-y:auto;display:flex;flex-direction:column;gap:6px;padding-right:var(--mh-sa-right,0px);padding-bottom:8px}
.bqv-wide .bqv-panel{grid-area:P;padding:6px 0 calc(6px + var(--mh-sa-bottom,0px));border-top:0;background:none}
.bqv-wide .bqv-foe{grid-template-columns:minmax(0,1fr) 150px}
.bqv-wide .bqv-foe .artbox{grid-column:2;grid-row:1;height:150px}
.bqv-wide .bqv-foe .info{grid-column:1;grid-row:1}
.bqv-wide .bqv-tech small.ds{display:none}
.bqv-wide .bqv-mem .gear,.bqv-wide .bqv-L .mhqb-log{display:none}
.bqv-wide .bqv-mem .st{margin-top:1px;gap:5px}
.bqv-wide .bqv-mem .r1 small .s2{display:none}
.bqv-wide .bqv-g{margin-top:2px}
.bqv-wide .bqv-mem .marks{margin-top:2px}
.bqv-wide .bqv-order{min-height:32px}
.bqv-wide .bqv-L .bqv-order{display:none}
.bqv-wide .bqv-R .bqv-order.r{display:flex}
.bqv-wide .bqv-order img{width:28px;height:28px}
/* 演奏を重ねているとき(後ろに敷いた戦いの画面) */
.bqv-back{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden}
.bqv-back .bqv-dim{position:absolute;inset:0;background:rgba(2,6,23,.42);z-index:5}
.bqv-front{position:absolute;inset:0;z-index:29;pointer-events:none}
.bqv-front .bqv-fx{position:absolute;inset:0}
.bqv-front .bqv-fx i,.bqv-front .bqv-fx b{will-change:transform,opacity}
.bqv-front .bqv-fx i{position:absolute;left:0;top:0;width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:999px;opacity:0;background:radial-gradient(circle,#fff 0 28%,var(--c,#67e8f9) 52%,rgba(255,255,255,0) 72%)}
.bqv-front .bqv-fx b{position:absolute;left:0;top:0;opacity:0;font-size:16px;font-weight:900;color:#fff;text-shadow:0 2px 0 #7c2d12;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-front .bqv-fx b[data-just]{color:#fef08a;text-shadow:0 2px 0 #7c2d12,0 0 6px rgba(255,255,255,.9)}
main[data-rhythm-quest-back],main[data-rhythm-quest-back] [data-rhythm-play-area]{background:none!important}
main[data-rhythm-quest-back] [data-rhythm-play-area]::before{opacity:.8}
main[data-rhythm-quest-back] [data-rhythm-lane-svg]>polygon:first-of-type{fill-opacity:.6}
main[data-rhythm-quest-back] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill-opacity:.75}
main[data-rhythm-quest-back] [data-rhythm-hud-left],main[data-rhythm-quest-back] [data-rhythm-hud-songline],main[data-rhythm-quest-back] [data-rhythm-life],main[data-rhythm-quest-back] [data-rhythm-song-clock],main[data-rhythm-quest-back] [data-rhythm-luck]{visibility:hidden}
.bqv-back .bqv-faint{position:absolute;inset:0;display:flex;flex-direction:column;opacity:.32}
.bqv-back .bqv-faint .artbox{animation:bqvGone .3s ease-out both}
.bqv-back .bqv-main[data-bq-ch2-battle-bg]{background:var(--bq-ch2-battle-bg) center 59%/cover no-repeat}
.bqv-stage{position:absolute;inset:0;z-index:6;pointer-events:none}
.bqv-stage .foe,.bqv-stage .hero{position:absolute;top:calc(74px + var(--mh-sa-top,0px));width:40%;height:28%;display:flex;align-items:flex-end;justify-content:center}
.bqv-stage .foe{left:0;animation:bqvInL .35s ease-out both}
.bqv-stage .hero{right:0;animation:bqvInR .35s ease-out both}
/* 影のフィルター(drop-shadow)は、動かすたびに大きな描きの面を作るのでやめた(描画 −27MB・切り分けの計測) */
.bqv-stage img{max-width:100%;max-height:100%;object-fit:contain}
/* 叩くたびに動かす物は、最初から1枚の層にしておく(動かすたびに層を作って捨てない) */
.bqv-stage .foe,.bqv-stage .hero,.bqv-stage .hero .one{will-change:transform}
.bqv-stage .hero .art{max-width:100%;max-height:100%;width:auto;height:100%;object-fit:contain;transform:scaleX(-1)}
.bqv-stage .hero.many{flex-direction:column;align-items:flex-end;justify-content:flex-start;gap:2px}
.bqv-stage .hero.many .one{height:32%;display:flex;justify-content:flex-end}
.bqv-stage.wide .foe,.bqv-stage.wide .hero{top:auto;bottom:6%;width:26%;height:55%}
/* コンボの字が味方の絵に重ならないよう、置き場が「自動・上」のときだけ動かす(遊び手が左・右・真ん中を選んでいればそのまま) */
main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-pos="AUTO"],main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-pos="HUD"]{left:3%;right:auto;top:42%}
main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="AUTO"],main[data-rhythm-quest-back] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="HUD"]{left:auto;right:3%;top:20%}
@keyframes bqvInL{0%{transform:translateX(-40%);opacity:0}100%{transform:none;opacity:1}}
@keyframes bqvInR{0%{transform:translateX(40%);opacity:0}100%{transform:none;opacity:1}}
/* レーンは奥からせり上がる(位置を測るのに響かないよう transform は使わず、下から見せていく) */
main[data-rhythm-quest-back] [data-rhythm-play-area]{animation:bqvLaneRise .45s cubic-bezier(.2,.9,.3,1) both}
@keyframes bqvLaneRise{0%{clip-path:inset(70% 0 0 0);opacity:0}100%{clip-path:inset(0 0 0 0);opacity:1}}
/* 戦いの画面から演奏へ: 演奏の奥に敷いた戦いの画面が、押した瞬間の見た目(くっきり)から薄くなる。演奏から戻ったら、フィニッシュのあとに敵と味方が左右から戻る */
.bqv-back .bqv-faint{animation:bqvFaint .45s ease-out both}
@keyframes bqvFaint{0%{opacity:1}100%{opacity:.32}}
.bqv-entering .bqv-R{animation:bqvInL .35s ease-out both}
.bqv-entering .bqv-L{animation:bqvInR .35s ease-out both}
.bqv-entering .bqv-panel{animation:bqvInB .35s ease-out both}
@keyframes bqvInB{0%{transform:translateY(100%);opacity:0}100%{transform:none;opacity:1}}
/* 演奏の間は細かい字を出さない。並びは押した瞬間の戦いの画面と同じまま(跳ねない)、字だけ薄くなって消える */
.bqv-back .bqv-mem .st,.bqv-back .bqv-mem .marks,.bqv-back .bqv-mem .gear,.bqv-back .bqv-mem .r1 small,.bqv-back .bqv-mem .r1 b,.bqv-back .bqv-g .lb,.bqv-back .bqv-g+.bqv-g,.bqv-back .bqv-order,.bqv-back .bqv-foe .info,.bqv-back .bqv-low{animation:bqvGone .4s ease-out both}
@keyframes bqvGone{0%{opacity:1}100%{opacity:0}}
/* 演奏中の札(社長 12/15「相手のライフでノーツを隠すのは完全アウト」)。レーンの台形の外だけに置く:
   左上の空き = 敵の札(顔・名前・ターン・ライフの棒)とその下の技の札 / 右上の空き(ポーズの左)= ここまでのダメージ。
   幅はレーンの左右のふちから毎回測って決める(beatQuestLaneFit・道の幅の設定・縦横・横向きボタンで回した器のどれでも外へ収まる) */
.bqv-lstack{position:absolute;z-index:7;left:calc(6px + var(--mh-sa-left,0px));top:calc(6px + var(--mh-sa-top,0px));width:44%;display:flex;flex-direction:column;align-items:flex-start;gap:4px}
.bqv-band{width:100%;display:flex;align-items:center;gap:6px;padding:4px 6px;border-radius:12px;border:1px solid #ef4444;background:rgba(15,12,34,.88)}
.bqv-band.foe{border-color:#7dd3fc}
.bqv-band .face{flex:0 0 34px;width:34px;height:34px;border-radius:10px;overflow:hidden;background:#140f2a}
.bqv-band .face img{width:100%;height:100%;object-fit:cover}
.bqv-band .mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.bqv-band .mid p{display:flex;align-items:center;gap:4px;min-width:0}
.bqv-band .mid p b{font-size:12px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-band .mid p small{margin-left:auto;flex:0 0 auto;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-band .bqv-bar{height:7px}
.bqv-band .bqv-bar i.ghost{background:#fff;transition:width .45s ease-out .35s}
.bqv-band .bqv-bar i.cur{transition:width .12s ease-out}
.bqv-band .hpn{font-size:10px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-band .hpn b{font-size:12px;font-weight:900;color:#fff}
.bqv-turn{max-width:100%;display:flex;align-items:center;gap:6px;padding:3px 8px 3px 3px;border-radius:10px;border:1px solid #fde047;background:rgba(10,8,24,.86)}
.bqv-turn.foe{border-color:#fca5a5;background:rgba(127,29,29,.9)}
.bqv-turn img{flex:0 0 26px;width:26px;height:26px;border-radius:8px;object-fit:cover}
.bqv-turn span{min-width:0;color:#fff;font-size:11px;font-weight:900;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.bqv-run{position:absolute;z-index:7;top:calc(6px + var(--mh-sa-top,0px));right:calc(62px + var(--mh-sa-right,0px));min-width:58px;padding:3px 8px;border-radius:10px;border:1px solid rgba(253,230,138,.45);background:rgba(15,12,34,.82);text-align:right}
.bqv-run small{display:block;font-size:10px;font-weight:700;color:#fde68a;white-space:nowrap}
.bqv-run.foe small{color:#bae6fd}
.bqv-run b{display:block;font-size:18px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-chip.kill{border-color:#fde047;background:#3a2a00;color:#fde047}
`;
const BEAT_QUEST_CAMP_CSS = `
/* 戦いの時だけ読む草原・布・木の部品。角は9分割で残し、技や数値は文字のまま動かす。 */
.mhbq.bqv-camp{container:bqcamp / size;isolation:isolate;background:#3e2c1d;color:#fff4db;--bq-ink:#32271d;--bq-dim:#58462d;--bq-light:#fff2d3;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
.bqv-camp .bqv-mast{flex:none;position:relative;z-index:2;padding:0 max(7px,var(--mh-sa-right,0px)) 0 max(7px,var(--mh-sa-left,0px));background:#354339 url('images/ui/beat-quest-battle/battle-header.png') center/100% 100% no-repeat;color:var(--bq-light)}
.bqv-camp .bqv-mast > *{min-height:44px;margin:0;padding-top:0;padding-bottom:0;background:none;border:0;box-shadow:none}
.bqv-camp .bqv-mast h1,.bqv-camp .bqv-mast h2{font-family:var(--bq-serif);font-size:clamp(17px,4.9cqw,23px);color:var(--bq-light);letter-spacing:.07em;text-shadow:none}
.bqv-camp .bqv-mast button{min-height:44px;min-width:44px;padding:0 6px;border:0;background:transparent;color:var(--bq-light);box-shadow:none}
.bqv-camp .bqv-main{position:relative;min-width:0;min-height:0;gap:0;padding:0;background:#708364 url('images/ui/beat-quest-battle/battle-bg.png') center top/100% 72% no-repeat}
.bqv-camp .bqv-main[data-bq-ch2-battle-bg]{background:#586577 var(--bq-ch2-battle-bg) center top/max(100%,min(62cqh,118cqw)) auto no-repeat}
@container bqcamp (max-height:640px){.bqv-camp .bqv-main[data-bq-ch2-battle-bg]{background-position:center -62px;background-size:100% auto}}
.bqv-camp .bqv-main.bqv-wide[data-bq-ch2-battle-bg]{background-position:center 73%;background-size:cover}
.bqv-camp .bqv-scroll{min-width:0;min-height:0;position:relative;padding:0;gap:0;overflow-x:hidden;scrollbar-width:thin}
.bqv-camp .bqv-R{position:relative;display:flex;flex:1 0 auto;flex-direction:column;min-width:0}
.bqv-camp .bqv-L{display:flex;flex:none;flex-direction:column;min-width:0}
.bqv-camp .bqv-foe{flex:1;min-height:188px;display:grid;grid-template-columns:minmax(0,47fr) minmax(0,53fr);grid-template-rows:auto minmax(0,1fr) auto;align-content:start;gap:2px 0;padding:4px max(5px,var(--mh-sa-right,0px)) 3px max(4px,var(--mh-sa-left,0px));background:none;border:0;border-radius:0}
.bqv-camp .bqv-foe .artbox{grid-column:2;grid-row:1 / -1;align-self:stretch;height:auto;min-height:0;margin:28px 2px 0 0;border:0;border-radius:0;background:none;overflow:visible}
.bqv-camp .bqv-foe .artbox img.art{position:absolute;inset:auto 0 1% 0;width:100%;height:100%;max-width:100%;object-fit:contain;object-position:center bottom;transform:none}
.bqv-camp .bqv-foe .artbox img.art.hit{left:50%;right:auto;transform:translateX(-50%)}
.bqv-camp .bqv-foe .info,.bqv-camp .bqv-pbox,.bqv-camp .bqv-next,.bqv-camp .bqv-order,.bqv-camp .mhqb-log,.bqv-camp .bqv-tech,.bqv-camp .bqb,.bqv-camp .bqv-panel>.mhg-plate{border:0 solid transparent;border-radius:0;box-shadow:none}
.bqv-camp .bqv-foe .info{grid-column:1;grid-row:1;align-self:start;gap:2px;padding:7px 9px;color:var(--bq-ink);border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-foe .nm{gap:4px}
.bqv-camp .bqv-foe .nm b{font:900 max(12px,min(clamp(15px,4.9cqw,21px),calc(25.6cqw / var(--bq-nm-n,1))))/1.2 var(--bq-serif)}
.bqv-camp .bqv-foe .nm small,.bqv-camp .bqv-fst,.bqv-camp .bqv-num{color:var(--bq-dim);font-size:10px}
.bqv-camp .bqv-num{line-height:1.25;justify-content:flex-end}
.bqv-camp .bqv-num b,.bqv-camp .bqv-fst b,.bqv-camp .bqv-mem .st b,.bqv-camp .bqv-g .lb b{color:var(--bq-ink)}
.bqv-camp .bqv-fst{gap:5px;flex-wrap:wrap;line-height:1.25}
.bqv-camp .bqv-fst b{font-size:11px;margin-left:2px}
.bqv-camp .bqv-chips{align-items:center;gap:2px;min-height:0}
.bqv-camp .bqv-chip{height:auto;min-height:12px;line-height:1.2;border:0;border-radius:0;background:none;color:#4d4934;padding:0 1px;font-size:10px}
.bqv-camp .bqv-chip.up,.bqv-camp .bqv-chip.good{color:#29513c}
.bqv-camp .bqv-chip.down,.bqv-camp .bqv-chip.weak{color:#513852}
.bqv-camp .bqv-chip.danger,.bqv-camp .bqv-chip.hate.aim{color:#7e2b20}
.bqv-camp .bqv-chip.kill{color:#603a0c}
.bqv-camp .bqv-low{grid-column:1;grid-row:3;grid-template-columns:minmax(0,1fr);align-self:end;gap:2px;max-width:220px}
.bqv-camp .bqv-pbox,.bqv-camp .bqv-pbox.off,.bqv-camp .bqv-next{color:var(--bq-light);background:none;padding:5px 9px}
.bqv-camp .bqv-pbox,.bqv-camp .bqv-pbox.off{border-image:url('images/ui/beat-quest-battle/battle-prediction.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-next{border-image:url('images/ui/beat-quest-battle/battle-threat.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-pbox small,.bqv-camp .bqv-pbox.off small,.bqv-camp .bqv-next small,.bqv-camp .bqv-next .pd{color:#ffedcb;font-size:10px;line-height:1.25}
.bqv-camp .bqv-pbox b{font:bold clamp(15px,4cqw,20px)/1.2 var(--bq-serif);color:#fff4cd;flex-wrap:wrap}
.bqv-camp .bqv-pbox.off b{font:700 12px/1.35 sans-serif;color:#fff4cd}
.bqv-camp .bqv-next b{font:bold 13px/1.3 var(--bq-serif)}
.bqv-camp .bqv-next .pd{flex-wrap:wrap;gap:0 3px;line-height:1.25}
.bqv-camp .bqv-next .pd em,.bqv-camp .bqv-next .pd em.aim{font-size:11px;color:#fff0d4}
.bqv-camp .bqv-order{align-items:center;justify-content:flex-end;position:absolute;top:2px;right:3px;z-index:1;padding:3px 5px 3px 8px;min-height:24px;max-width:52%;gap:2px;border-image:url('images/ui/beat-quest-battle/battle-turn-order.png') 16 fill / 8px / 0 stretch}
.bqv-camp .bqv-order small{font-size:10px;color:var(--bq-light);margin-right:1px}
.bqv-camp .bqv-order img{width:clamp(18px,5.2cqw,25px);height:clamp(18px,5.2cqw,25px);min-width:0;object-fit:contain;border-radius:50%;border:1px solid #937650;background:#544737}
.bqv-camp .bqv-order img.now{border:2px solid #f4c974}
.bqv-camp .bqv-order img.foe{border-color:#e89c79}
.bqv-camp .mhqb-run{align-self:flex-start;grid-template-columns:repeat(3,auto);gap:2px;max-width:64%;padding:0 3px;margin-top:2px}
.bqv-camp .mhqb-run .step{flex-direction:row;gap:1px;padding:0 3px;border:1px solid #837259;background:#3b3e30;border-radius:2px}
.bqv-camp .mhqb-run .step.now{border-color:#e8c780}
.bqv-camp .mhqb-run .step img,.bqv-camp .mhqb-run .step i{width:14px;height:14px;flex-basis:14px;border-radius:0;background:none}
.bqv-camp .mhqb-run .step small{color:var(--bq-light);font-size:10px}
.bqv-camp .bqv-cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));height:clamp(38px,11.5cqh,115px);align-items:end;padding:0 2%;pointer-events:none}
.bqv-camp .bqv-cast img{display:block;justify-self:center;width:97%;height:100%;min-height:0;object-fit:contain;object-position:center bottom}
.bqv-camp .bqv-cast img.down{opacity:.45;filter:grayscale(.7)}
.bqv-camp .bqv-party{flex:none;gap:0;align-items:start;isolation:isolate;background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%;padding:4px 3px;color:var(--bq-ink)}
.bqv-camp .bqv-mem,.bqv-camp .bqv-mem.now{border:0;border-left:1px solid #ae976d;border-radius:0;padding:2px 5px;background:none}
.bqv-camp .bqv-mem:first-of-type{border-left-color:transparent}
.bqv-camp .bqv-mem.now:before{content:'';position:absolute;inset:2px auto auto 0;width:3px;height:20px;background:#41624d}
.bqv-camp .bqv-mem.down{opacity:.65}
.bqv-camp .bqv-mem .r1{gap:3px}
.bqv-camp .bqv-mem .r1>img{display:none}
.bqv-camp .bqv-mem .r1>div{display:flex;align-items:baseline;justify-content:space-between;width:100%;gap:2px}
.bqv-camp .bqv-mem .r1 b{font:900 clamp(12px,3.6cqw,16px)/1.3 var(--bq-serif)}
.bqv-camp .bqv-mem .r1 small{font-size:10px;gap:1px;color:var(--bq-dim)}
.bqv-camp .bqv-mem .r1 small .s2{display:none}
.bqv-camp .bqv-mem .r1 .bqv-el,.bqv-camp .bqv-mem .r1 [data-beat-quest-element]{width:12px;height:12px;flex-basis:12px}
.bqv-camp .bqv-mem .st,.bqv-camp .bqv-g,.bqv-camp .bqv-mem .gear,.bqv-camp .bqv-mem .gear .none{color:var(--bq-dim);line-height:1.2}
.bqv-camp .bqv-mem{display:flex;flex-direction:column}
.bqv-camp .bqv-mem .st{order:1;margin-top:3px;gap:3px;font-size:10px;letter-spacing:0;flex-wrap:wrap}
.bqv-camp .bqv-mem .st b{font-size:10px}
.bqv-camp .bqv-mem .marks{order:2;flex-wrap:wrap;height:auto;margin-top:2px}
.bqv-camp .bqv-mem .marks .bqv-chip{height:auto;font-size:10px;padding:0 1px}
.bqv-camp .bqv-mem .gear{order:3;height:auto;margin-top:2px;font-size:10px}
.bqv-camp .bqv-g{margin:2px 0 0}
.bqv-camp .bqv-bar,.bqv-camp .bqv-g .bqv-bar{height:8px;border:0;border-radius:0;background:transparent;border-image:url('images/ui/beat-quest-battle/battle-gauge-frame.png') 6 fill / 3px / 0 stretch;overflow:hidden}
.bqv-camp .bqv-bar i{border-radius:0;inset-block:2px}
.bqv-camp .bqv-bar i:first-child{max-width:100%;background-size:100% 100%!important;background-repeat:no-repeat!important}
.bqv-camp .bqv-foe .bqv-bar i.cur{background:url('images/ui/beat-quest-battle/battle-gauge-enemy.png') center/100% 100%}
.bqv-camp .bqv-g .bqv-bar:not([data-beat-quest-mem-hp]) i:first-child{background-image:url('images/ui/beat-quest-battle/battle-gauge-guts.png')!important;background-color:transparent!important}
.bqv-camp [data-beat-quest-mem-hp] i:first-child{background-image:url('images/ui/beat-quest-battle/battle-gauge-hp.png')!important}
.bqv-camp .bqv-L .mhqb-log{display:block;flex:none;padding:6px 12px;font-size:11px;text-align:left;line-height:1.35;color:#493526;background:none;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill / 6px / 0 stretch}
.bqv-camp .bqv-panel,.bqv-camp .bqv-wide .bqv-panel{flex:0 1 auto;min-height:0;max-height:46%;gap:5px;padding:7px max(7px,var(--mh-sa-right,0px)) max(7px,var(--mh-sa-bottom,0px)) max(7px,var(--mh-sa-left,0px));border:0;background:#493321 url('images/ui/beat-quest-battle/battle-command-desk.png') center/100% 100%;color:var(--bq-light);overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.bqv-camp .bqv-panel .head{flex:none}
.bqv-camp .bqv-panel h3{color:#fff1ca;font:bold clamp(14px,3.9cqw,19px)/1.3 var(--bq-serif)}
.bqv-camp .bqv-panel .head small,.bqv-camp .mhqb-num{color:#ffdf99}
.bqv-camp .bqv-panel .warn{color:#ffcfb0;font-size:11px;line-height:1.3}
.bqv-camp .bqv-techs{min-height:0;flex:0 1 auto;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(44px,auto);align-content:start;gap:3px 4px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.bqv-camp .bqv-tech,.bqv-camp .bqv-tech[aria-pressed="true"]{background:none;align-self:stretch;padding:7px 10px;min-height:44px;gap:1px;justify-content:center;color:#fff0d4;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill / 12px / 0 stretch}
.bqv-camp .bqv-tech.rest,.bqv-camp .bqv-tech:disabled{border-image-source:url('images/ui/beat-quest-battle/battle-btn-disabled.png')}
.bqv-camp .bqv-tech[aria-pressed="true"]{border-image-source:url('images/ui/beat-quest-battle/battle-btn-selected.png')}
.bqv-camp .bqv-tech:disabled{opacity:.7}
.bqv-camp .bqv-tech b{align-items:center;gap:3px;color:#fff4d9;font:bold 14px/1.25 var(--bq-serif)}
.bqv-camp .bqv-tech b svg{width:16px;height:16px;flex:0 0 16px}
.bqv-camp .bqv-tech b i{font:700 10px/1.25 sans-serif;color:#ffda90}
.bqv-camp .bqv-tech small,.bqv-camp .bqv-tech small.ds{font-size:10px;line-height:1.24;color:#f2e5c9}
.bqv-camp .bqv-tech small.ds{height:auto}
.bqv-camp .bqv-tech small em{color:#ffe2a8}
.bqv-camp .bqv-tech .mhqb-fxs{min-height:0;gap:3px;flex-wrap:wrap}
.bqv-camp .bqv-tech .mhqb-fxc{line-height:1.2;font-size:10px;color:#d3edc3;background:none;border:0;padding:0}
.bqv-camp .bqv-tech .mhqb-fxc.foe{color:#efcbf5}
.bqv-camp .bqb,.bqv-camp .bqv-panel>.mhg-plate{position:relative;flex:0 0 auto;min-height:44px;margin:0;padding:8px 14px;justify-content:center;gap:5px;background:none;color:#ffedc1;text-shadow:0 1px 1px #283626;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill / 16px / 0 stretch}
.bqv-camp .bqb::before,.bqv-camp .bqv-panel>.mhg-plate::before{content:none}
.bqv-camp .bqb .md{position:static;transform:none;width:24px;height:24px;border:0;background:none;box-shadow:none}
.bqv-camp .bqb .md svg{width:100%;height:100%;filter:none}
.bqv-camp .bqb span,.bqv-camp .bqb.long span{margin:0;letter-spacing:.04em;font:bold clamp(16px,4.7cqw,21px)/1.25 var(--bq-serif)}
.bqv-camp button:focus-visible{outline:2px solid #f7e39c;outline-offset:-3px}
.bqv-camp .bqv-wide{grid-template-columns:minmax(0,1.09fr) minmax(0,1fr);column-gap:0;background-size:100% 100%}
.bqv-camp .bqv-wide .bqv-R{grid-area:R;min-height:0;padding:0 max(3px,var(--mh-sa-right,0px)) 2px 1px;gap:0;overflow:auto}
.bqv-camp .bqv-wide .bqv-L{grid-area:L;gap:0;min-height:0;overflow-y:auto}
.bqv-camp .bqv-wide .bqv-panel{grid-area:P;max-height:58cqh;gap:3px;padding:3px max(5px,var(--mh-sa-left,0px)) max(4px,var(--mh-sa-bottom,0px))}
.bqv-camp .bqv-wide .bqv-cast{height:clamp(35px,15cqh,90px)}
.bqv-camp .bqv-wide .bqv-foe{min-height:0;grid-template-columns:minmax(0,53fr) minmax(0,47fr);padding:4px 1px}
.bqv-camp .bqv-wide .bqv-foe .artbox{grid-row:1 / -1;height:auto;margin-top:30px}
.bqv-camp .bqv-wide .bqv-tech{padding:5px 8px}
.bqv-camp .bqv-wide .bqv-tech .ds{display:none}
.bqv-camp .bqv-wide .bqv-order{right:2px;max-width:47%;flex-wrap:wrap;gap:1px}
.bqv-camp .bqv-wide .bqv-order img{height:20px;width:20px}
.bqv-camp .bqv-wide .bqv-order.r{display:flex}
@container bqcamp (max-height:655px){
 .bqv-camp .bqv-cast{height:clamp(35px,8.5cqh,55px)}
 .bqv-camp .bqv-mem .gear,.bqv-camp .bqv-tech small.ds{display:none}
 .bqv-camp .bqv-tech,.bqv-camp .bqv-tech[aria-pressed="true"]{padding:4px 8px}
 .bqv-camp .bqv-g,.bqv-camp .bqv-mem .st{margin-top:1px}
 .bqv-camp .bqv-panel{gap:3px;padding-block:4px}
 .bqv-camp .bqv-foe{min-height:161px}
}
@container bqcamp (max-width:360px){
 .bqv-camp .bqv-mem,.bqv-camp .bqv-mem.now{padding-inline:3px}
 .bqv-camp .bqv-mem .r1>div{flex-wrap:wrap}
 .bqv-camp .bqv-order img{width:17px;height:17px}
 .bqv-camp .bqv-mem .r1 small .s2,.bqv-camp .bqv-tech .hb,.bqv-camp .bqv-pbox small i{display:none}
 .bqv-camp .bqv-foe .info,.bqv-camp .bqv-low>div{padding-inline:6px}
}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide{grid-template-columns:minmax(0,56fr) minmax(0,44fr)}
 .bqv-camp .bqv-wide .bqv-panel{max-height:52cqh;padding-block:2px}
 .bqv-camp .bqv-wide .bqv-cast{height:32px}
 .bqv-camp .bqv-wide .bqv-foe{display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;min-height:245px}
 .bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{width:56%;max-width:none}
 .bqv-camp .bqv-wide .bqv-foe .artbox{position:absolute;inset:32px 1px 20px 56%;margin:0}
 .bqv-camp .bqv-wide .bqv-low>div,.bqv-camp .bqv-wide .bqv-foe .info{padding-inline:6px}
 .bqv-camp .bqv-wide .bqv-order small{display:none}
}
@media (prefers-reduced-motion:reduce){.bqv-camp .bqv-tech:active,.bqv-camp .bqb:active{transform:none}}

.bqv-camp .bqv-order:not(.r){display:flex}
.bqv-camp .bqv-mast .mh-screen-head{display:grid;grid-template-columns:1fr auto 1fr;gap:2px}
.bqv-camp .bqv-mast .mh-screen-head>button{justify-self:start}
.bqv-camp .bqv-mast .mh-screen-head>div:last-child{justify-self:end}
.bqv-camp .bqv-mast h2{font-style:normal;justify-content:center}
/* 狭い端末でも現在の味方の体力とガッツを下の操作板に隠さない。 */
.bqv-camp .bqv-mast .mh-screen-head{grid-template-columns:max-content minmax(0,1fr) max-content}
.bqv-camp .bqv-mast h2{white-space:nowrap}
.bqv-camp .bqv-foe .nm b{white-space:nowrap;overflow-wrap:normal;text-overflow:ellipsis;letter-spacing:-.02em}
.bqv-camp .bqv-foe .info,.bqv-camp .bqv-low{z-index:1}
.bqv-camp .bqv-chip.hate.aim{background:none;color:#7c3025}
.bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{align-self:start}
.bqv-camp .bqv-wide .bqv-low{align-self:end}
.bqv-camp .bqv-wide .bqv-mem .r1 b.long{font-size:12px}
.bqv-camp .bqv-tech .mhqb-fxs{overflow:visible}
@container bqcamp (max-width:425px) and (max-height:675px){
 .bqv-camp .bqv-scroll>.bqv-R{flex:1 1 0;min-height:0}
 .bqv-camp .bqv-foe{min-height:168px;grid-template-columns:minmax(0,49fr) minmax(0,51fr)}
 .bqv-camp .bqv-foe .info,.bqv-camp .bqv-low>div{padding:3px 6px}
 .bqv-camp .bqv-foe .info{gap:1px}
 .bqv-camp .bqv-cast{height:39px}
 .bqv-camp .bqv-party{padding-block:2px}
 .bqv-camp .bqv-mem .r1>div{flex-wrap:nowrap}
 .bqv-camp .bqv-mem .r1 b,.bqv-camp .bqv-mem .r1 b.long{font-size:12px}
 .bqv-camp .bqv-tech b,.bqv-camp .bqv-next b{font-size:12px}
 .bqv-camp .bqv-fst{gap:0 3px}
}
@container bqcamp (min-width:430px) and (max-height:450px){
 .bqv-camp .bqv-wide .bqv-cast{height:clamp(26px,11cqh,45px)}
 .bqv-camp .bqv-wide .bqv-mem .st,.bqv-camp .bqv-wide .bqv-mem .marks{margin-top:0}
 .bqv-camp .bqv-wide .bqv-mem .r1 small{gap:1px}
 .bqv-camp .bqv-wide .bqv-tech{padding:2px 7px}
 .bqv-camp .bqv-wide .bqv-tech b,.bqv-camp .bqv-wide .bqv-next b{font-size:12px}
 .bqv-camp .bqv-wide .bqv-techs{gap:1px 3px}
}
@container bqcamp (min-width:430px) and (max-height:350px){
 .bqv-camp .bqv-wide .bqv-L{background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%}
 .bqv-camp .bqv-wide .bqv-cast{display:none}
 .bqv-camp .bqv-wide .bqv-party{background:transparent;padding-block:2px}
 .bqv-camp .bqv-wide .bqv-mem .r1>img{display:block;width:23px;height:23px;flex:0 0 23px;background:transparent;border-radius:0}
 .bqv-camp .bqv-wide .bqv-mem .r1>div{display:block}
 .bqv-camp .bqv-wide .bqv-mem .r1 b,.bqv-camp .bqv-wide .bqv-mem .r1 b.long{font-size:11px}
 .bqv-camp .bqv-wide .bqv-g .lb{line-height:1.05}
 .bqv-camp .bqv-wide .bqv-g .bqv-bar{height:6px}
 .bqv-camp .bqv-wide .bqv-low{align-self:flex-start}
 .bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{width:57%}
 .bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low>div{padding:4px 6px}
 .bqv-camp .bqv-wide .bqv-foe .artbox{inset:35px 1px 5px 58%}
 .bqv-camp .bqv-wide .bqv-foe .nm b{font-size:16px}
 .bqv-camp .bqv-wide .bqv-techs .hb{display:none}
}
/* ターンの案内は表示だけ。操作面を隠さず、演奏やフィニッシュ中は出さない。 */
.bqv-camp .bqv-turn-cue{position:absolute;z-index:3;inset:32% auto auto 50%;width:max-content;max-width:calc(100% - 28px);padding:7px 15px;border:1px solid #ecc57d;border-inline-width:3px;background:#2d503e;color:#fff2cc;font:bold clamp(15px,4.2cqw,20px)/1.25 var(--bq-serif);text-align:center;overflow-wrap:anywhere;transform:translateX(-50%);pointer-events:none;animation:bqvTurnCue 1.1s ease-out both}
.bqv-camp .bqv-turn-cue.foe{background:#732f2a;border-color:#f6ba9e;color:#fff1db}
@keyframes bqvTurnCue{0%{opacity:0;transform:translate(-50%,4px)}12%,77%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
@media (prefers-reduced-motion:reduce){
 .bqv-camp .bqv-turn-cue{animation-timing-function:steps(1,end)}
 @keyframes bqvTurnCue{0%,95%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%)}}
}
.bqv-camp .bqv-order .bqv-order-icon{position:relative;display:flex;flex:none}
.bqv-camp .bqv-order .bqv-order-icon.now::after{content:'';position:absolute;left:calc(50% - 3px);top:-2px;width:6px;height:6px;transform:rotate(45deg);background:#ffe2a1;border:1px solid #644625}
.bqv-camp .bqv-order .bqv-order-icon.foe.now::after{background:#ffc5ac;border-color:#6d271d}
.bqv-camp .bqv-order img.foe.now{border-color:#ffbb9f}
.bqv-camp .bqv-mem.now{box-shadow:inset 0 0 0 2px #9c6a25;background:#fff4ce85;z-index:1}
.bqv-camp .bqv-mem.now::before{display:none}
.bqv-camp .bqv-cast{grid-template-rows:minmax(0,1fr);align-items:stretch}
.bqv-camp .bqv-cast-figure{position:relative;isolation:isolate;min-width:0;min-height:0;display:grid;grid-template-rows:minmax(0,1fr);justify-items:center;align-items:end;padding:6px 2px 2px}
.bqv-camp .bqv-cast-figure img{position:relative;z-index:1;opacity:.76}
.bqv-camp .bqv-cast-figure img.down{opacity:.38}
.bqv-camp .bqv-cast-figure.now{padding-top:2px;padding-bottom:4px;z-index:1}
.bqv-camp .bqv-cast-figure.now img{opacity:1}
.bqv-camp .bqv-cast-figure.now::after{content:'';position:absolute;z-index:0;inset:auto 10% 2px;height:11%;min-height:5px;border:2px solid #fff1ae;box-shadow:0 0 6px 2px #edaa47,inset 0 0 4px #ffd887;border-radius:50%}
.bqv-camp [data-bq-turn="foe"] .bqv-foe .artbox::before{content:'';position:absolute;inset:auto 9% 2%;height:14%;border:2px solid #ffd1ab;box-shadow:0 0 8px 3px #b95034,inset 0 0 4px #d78966;border-radius:50%;pointer-events:none}
.bqv-camp [data-bq-turn="foe"] .bqv-next{box-shadow:inset 0 0 0 2px #fac09d}
.bqv-camp [data-bq-turn="foe"] .bqv-next small{font-weight:900;color:#ffdfbb}
.bqv-camp [data-bq-turn="foe"] .bqv-panel{box-shadow:inset 0 2px #b65d45}
.bqv-camp .mhqb-run .step{min-height:21px;padding-inline:4px;gap:2px}
.bqv-camp .mhqb-run .step small{font-size:12px;line-height:1.2;font-weight:800;color:#fff2ce;white-space:nowrap}
.bqv-camp .mhqb-run .step i{color:#fff2ce;font-size:11px}
.bqv-camp .bqv-R .bqv-field{position:relative;min-height:0;flex:1 1 auto;display:flex;flex-direction:column}
.bqv-camp .mhqb-log:focus-visible{outline:2px solid #825225;outline-offset:-2px}
/* 横だけ、敵が奥・味方が手前の戦場を左に集め、右は行動専用にする。 */
.bqv-camp .bqv-wide{--bq-field-share:65.5%;grid-template-columns:minmax(0,var(--bq-field-share)) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto auto;grid-template-areas:"R P" "L P" "H P";background-position:left top;background-size:var(--bq-field-share) 100%}
.bqv-camp .bqv-wide .bqv-R{grid-area:R;min-height:0;overflow:hidden;padding:0}
.bqv-camp .bqv-wide .bqv-field{overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}
.bqv-camp .bqv-wide .bqv-L{grid-area:L;min-height:0;overflow:visible;background:none}
.bqv-camp .bqv-wide .bqv-cast{display:grid;height:clamp(50px,19cqh,105px);flex:none;min-height:0;grid-template-rows:minmax(0,1fr)}
.bqv-camp .bqv-wide .bqv-mem .r1>img{display:none}
.bqv-camp .bqv-wide .bqv-mem .r1>div{display:flex}
.bqv-camp .bqv-wide .bqv-party{background:#d9c49d url('images/ui/beat-quest-battle/battle-party-cloth.png') center/100% 100%;padding-block:2px}
.bqv-camp .bqv-wide .bqv-mem .marks{margin-top:0;min-height:0}
.bqv-camp .bqv-wide .bqv-mem .st{margin-top:1px}
.bqv-camp .bqv-wide .bqv-g{margin-top:1px}
.bqv-camp .bqv-wide .bqv-g .lb{line-height:1.05}
.bqv-camp .bqv-wide .bqv-g .bqv-bar{height:6px}
.bqv-camp .bqv-wide .bqv-foe{display:grid;grid-template-columns:minmax(0,38fr) minmax(0,62fr);grid-template-rows:auto minmax(0,1fr) auto;gap:1px 4px;min-height:148px;padding:3px 5px}
.bqv-camp .bqv-wide .bqv-foe .artbox{position:relative;inset:auto;grid-column:2;grid-row:1/-1;align-self:stretch;height:auto;min-height:0;margin:17px 0 0}
.bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low{width:100%;max-width:none}
.bqv-camp .bqv-wide .bqv-foe .info,.bqv-camp .bqv-wide .bqv-low>div{padding:3px 6px}
.bqv-camp .bqv-wide .bqv-foe .info{gap:1px}
.bqv-camp .bqv-wide .bqv-foe .nm b{font-size:18px}
.bqv-camp .bqv-wide .bqv-low{align-self:end;gap:2px}
.bqv-camp .bqv-wide .bqv-pbox{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 5px}
.bqv-camp .bqv-wide .bqv-pbox b{font-size:14px}
.bqv-camp .bqv-wide .bqv-order{right:4px;top:3px;max-width:58%}
.bqv-camp .bqv-wide>.mhqb-log{grid-area:H;display:block;min-height:0;margin:0;max-height:42px;padding:4px 8px;font-size:11px;line-height:1.35;color:#493526;text-align:left;overflow-wrap:anywhere;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill / 6px / 0 stretch}
.bqv-camp .bqv-wide .bqv-panel{align-self:stretch;min-height:0;max-height:none;gap:4px;padding:7px max(6px,var(--mh-sa-right,0px)) max(6px,var(--mh-sa-bottom,0px)) 6px;border-left:2px solid #886540}
.bqv-camp .bqv-wide .bqv-panel>.bqb,.bqv-camp .bqv-wide .bqv-panel>.mhg-plate{margin-top:auto}
/* 横画面の戦いの途中の戦利品(持ち物が満杯の時は「受け取らない」「捨てる物を選ぶ ▶」が下に付く)。札が3枚並ぶと欄の下からはみ出して押せなかった
   (ぽっけの点検 bq-trial-full-bag-landscape・第5章 #10294)。札の並びだけを欄の中でスクロールし、ボタンはいつも欄の下に見せる */
.bqv-camp .bqv-wide .bqv-panel:has(>[data-beat-quest-drops]){overflow:hidden}
.bqv-camp .bqv-wide .bqv-panel>[data-beat-quest-drops]{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;grid-auto-rows:auto}
.bqv-camp .bqv-wide .bqv-panel>:is([data-beat-quest-over],.mhqb-num,.mhqb-acts){flex:none}
.bqv-camp .bqv-wide .bqv-panel .head h3{font-size:clamp(12px,2cqw,18px)}
.bqv-camp .bqv-wide .bqv-techs,.bqv-camp .bqv-wide [data-beat-quest-guard-acts]{grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(44px,auto);flex:0 1 auto;gap:3px}
.bqv-camp .bqv-wide .bqv-techs .bqv-tech{padding:5px 7px}
.bqv-camp .bqv-wide .bqv-tech b{max-width:100%;white-space:normal;flex-wrap:wrap}
.bqv-camp .bqv-wide .bqv-tech small{white-space:normal;overflow-wrap:anywhere}
.bqv-camp .bqv-wide .bqv-tech b em{white-space:normal;overflow-wrap:anywhere}
.bqv-camp .bqv-wide .bqv-turn-cue{left:calc(var(--bq-field-share) / 2);max-width:calc(var(--bq-field-share) - 14px)}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide{--bq-field-share:60%}
 .bqv-camp .bqv-wide .bqv-cast{height:clamp(35px,14cqh,57px)}
 .bqv-camp .bqv-wide .bqv-foe{min-height:126px;grid-template-columns:minmax(0,48fr) minmax(0,52fr);padding-inline:3px;gap:0 2px}
 .bqv-camp .bqv-wide .bqv-foe .nm b{font-size:15px}
 .bqv-camp .bqv-wide .bqv-foe .artbox{margin-top:18px}
 .bqv-camp .bqv-wide .bqv-low>div,.bqv-camp .bqv-wide .bqv-foe .info{padding:2px 5px}
 .bqv-camp .bqv-wide .bqv-pbox b,.bqv-camp .bqv-wide .bqv-next b{font-size:11px}
 .bqv-camp .bqv-wide .bqv-pbox small,.bqv-camp .bqv-wide .bqv-next small,.bqv-camp .bqv-wide .bqv-next .pd{font-size:10px;line-height:1.1}
 .bqv-camp .bqv-wide .bqv-party{padding:2px 1px}
 .bqv-camp .bqv-wide .bqv-mem,.bqv-camp .bqv-wide .bqv-mem.now{padding:2px 3px}
 .bqv-camp .bqv-wide>.mhqb-log{padding-block:3px;max-height:30px}
 .bqv-camp .bqv-wide .bqv-panel{padding-top:5px;gap:3px}
 .bqv-camp .bqv-wide .bqv-techs .bqv-tech{padding:4px 6px}
}
/* 予告の狙いと範囲まで戦場に収める。技名・ランクは同じ行で押し合わない。 */
.bqv-camp .bqv-wide .bqv-foe .info .bqv-bar{height:6px}
.bqv-camp .bqv-wide .bqv-num{line-height:1.1;justify-content:space-between}
.bqv-camp .bqv-wide .bqv-fst{line-height:1.1}
.bqv-camp .bqv-wide .bqv-g .bqv-bar{height:5px;margin-top:0}
.bqv-camp .bqv-wide .bqv-g .lb b{font-size:10px}
.bqv-camp .bqv-wide .bqv-mem .st,.bqv-camp .bqv-wide .bqv-mem .marks{line-height:1.05}
.bqv-camp .bqv-wide .bqv-mem .marks .bqv-chip{min-height:10px;line-height:1.05}
.bqv-camp .bqv-wide .bqv-pbox,.bqv-camp .bqv-wide .bqv-next{padding-block:2px}
.bqv-camp .bqv-wide .bqv-next b,.bqv-camp .bqv-wide .bqv-next .pd,.bqv-camp .bqv-wide .bqv-pbox b,.bqv-camp .bqv-wide .bqv-pbox.off b{line-height:1.12}
.bqv-camp .bqv-wide .bqv-panel .head h3{white-space:normal;overflow-wrap:anywhere;line-height:1.15}
.bqv-camp .bqv-wide .bqv-tech b{display:grid;grid-template-columns:16px minmax(0,1fr);grid-template-areas:"icon name" ". rank";gap:0 3px;line-height:1.18}
.bqv-camp .bqv-wide .bqv-tech b:not(:has(svg)){grid-template-columns:minmax(0,1fr);grid-template-areas:"name" "rank"}
.bqv-camp .bqv-wide .bqv-tech b svg{grid-area:icon}
.bqv-camp .bqv-wide .bqv-tech b em{grid-area:name}
.bqv-camp .bqv-wide .bqv-tech b i{grid-area:rank;justify-self:end}
@container bqcamp (min-height:351px){
 .bqv-camp .bqv-wide:has(>.mhqb-log) .bqv-cast{height:clamp(53px,17cqh,87px)}
}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide .bqv-foe{grid-template-columns:minmax(0,36fr) minmax(0,37fr) minmax(0,27fr);min-height:100px}
 .bqv-camp .bqv-wide .bqv-foe .artbox{grid-column:3;margin-top:25px}
 .bqv-camp .bqv-wide .bqv-low{grid-column:2;grid-row:1/-1;align-self:end}
 .bqv-camp .bqv-wide .bqv-foe .nm,.bqv-camp .bqv-wide .bqv-fst{flex-wrap:wrap;gap:1px 2px}
 .bqv-camp .bqv-wide .bqv-next b{white-space:normal;overflow-wrap:anywhere}
 .bqv-camp .bqv-wide .bqv-next .pd{line-height:1.1;gap:2px}
 .bqv-camp .bqv-wide .bqv-dan{gap:1px}
 .bqv-camp .bqv-wide .bqv-dan span{width:2px}
}
/* 横の長い記録も専用の段で中だけスクロール。予告の高さを保つ。 */
.bqv-camp .bqv-wide>.mhqb-log{max-height:30px}
@container bqcamp (min-width:670px) and (min-height:351px){
 .bqv-camp .bqv-wide:has(>.mhqb-log) .bqv-cast{height:clamp(52px,16.4cqh,87px)}
 .bqv-camp .bqv-wide .mhqb-run{position:absolute;top:3px;left:39%;margin:0;z-index:1}
}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide .bqv-tech b:has(svg){grid-template-areas:"name name" "icon rank"}
}
/* 小さい横では番の帯を戦場と別の段に置く。記録の全文は「戦いの記録」で読む。 */
.bqv-camp .bqv-cue-slot{display:contents}
.bqv-camp .bqv-wide .bqv-mem .r1 small,.bqv-camp .bqv-wide .bqv-mem .st,.bqv-camp .bqv-wide .bqv-mem .st b,.bqv-camp .bqv-wide .bqv-g .lb,.bqv-camp .bqv-wide .bqv-g .lb b,.bqv-camp .bqv-wide .bqv-tech b i{font-size:10px}
@container bqcamp (max-height:350px){
 .bqv-camp .bqv-wide{grid-template-rows:21px minmax(0,1fr) auto auto;grid-template-areas:"C P" "R P" "L P" "H P"}
 .bqv-camp .bqv-wide>.bqv-cue-slot{display:grid;grid-area:C;min-width:0;place-items:center;background:#273b29}
 .bqv-camp .bqv-wide>.bqv-cue-slot .bqv-turn-cue{position:static;transform:none;box-sizing:border-box;margin:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 9px;font-size:13px;line-height:16px}
 .bqv-camp .bqv-wide>.mhqb-log{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 .bqv-camp .bqv-wide .bqv-pbox small i{display:none}
}
/* 実行は大きな色板のまま。見るだけの操作は脇の木札に分ける。 */
.bqv-camp .bqv-battle-lock{display:contents}
.bqv-camp .bqv-panel .head.bqv-noted-head{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px}
.bqv-camp .bqv-noted-head>div{min-width:0}
/* 物語の専用技だけ。横幅が足りない時は敵の名前を先に縮めて、構えている技は最後まで読めるようにする。 */
.bqv-original-foe-head{container-type:inline-size}
.bqv-original-foe-head h3{display:flex;align-items:baseline}
.bqv-original-foe-head .bqv-original-actor{flex:0 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-original-foe-head .bqv-original-move{flex:0 0 auto;white-space:nowrap;font-size:min(1em,8.9cqw)}

.bqv-camp .bqv-noted-head>div>small{display:block}
.bqv-camp .bqv-options{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:stretch;gap:4px;flex:none}
.bqv-camp .bqv-wide .bqv-options{margin-top:auto}
.bqv-camp .bqv-options:not(:has(.bqv-notes-btn)){grid-template-columns:minmax(0,1fr)}
.bqv-camp .bqv-options>.bqb,.bqv-camp .bqv-options>.mhg-plate{position:relative;min-width:0;min-height:44px;justify-content:center;margin:0;padding:5px 8px}
.bqv-camp .bqv-options>.mhg-plate{color:#fff4db;background:#49402f;border:1px solid #94754e}
.bqv-camp .bqv-notes-btn{min-width:44px;min-height:44px;padding:3px 7px;border:0;border-radius:0;background:none;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill / 12px / 0 stretch;color:#fff2d3;font-family:inherit;font-size:12px;font-weight:800;line-height:1.2;white-space:nowrap}
.bqv-camp .bqv-notes-btn:focus-visible,.bqv-camp .bqv-notes-body:focus-visible{outline:2px solid #d8b979;outline-offset:-2px}
.bqv-camp .bqv-notes-dimmer{position:absolute;z-index:12;inset:0;display:grid;place-items:center;background:#130e0abb;padding:max(8px,var(--mh-sa-top,0px)) max(8px,var(--mh-sa-right,0px)) max(8px,var(--mh-sa-bottom,0px)) max(8px,var(--mh-sa-left,0px))}
.bqv-camp .bqv-notes-sheet{display:flex;flex-direction:column;width:min(100%,420px);max-height:100%;min-height:0;padding:8px 13px;background:none;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch;color:#35271b}
.bqv-camp .bqv-notes-sheet header{display:flex;align-items:center;justify-content:space-between;gap:6px;flex:none;padding-bottom:3px;border-bottom:1px solid #8d6e49}
.bqv-camp .bqv-notes-sheet h3{margin:0;font:900 18px/1.3 var(--bq-serif);overflow-wrap:anywhere}
.bqv-camp .bqv-notes-body{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.bqv-camp .bqv-notes-body p{margin:7px 0}
.bqv-camp .bqv-notes-body .nm{font-size:15px;font-weight:800}
.bqv-camp .bqv-notes-body :is(ol,ul){margin:0;padding-inline-start:22px}
.bqv-camp .bqv-notes-body li{padding:5px 0;border-bottom:1px solid #9f815f80}
.bqv-camp .bqv-notes-body li:last-child{border-bottom:0}
.bqv-camp .bqv-notes-body li span{display:block;color:#5b4028}
@container bqcamp (max-height:350px){.bqv-camp .bqv-noted-head .bqv-notes-btn{font-size:11px;padding-inline:5px}}
`;
const useBeatQuestWideView = () => useBeatQuestWide();
const BeatQuestDanPips = ({
  d
}) => {
  const n = Math.max(1, Math.min(5, Math.round(Number(d) || 1)));
  return React.createElement("i", {
    className: "bqv-dan",
    "aria-label": `譜面の段 ${n}`
  }, [1, 2, 3, 4, 5].map(k => React.createElement("span", {
    key: k,
    className: k <= n ? 'on' : ''
  })));
};
const beatQuestPredictionLabel = sup => ({
  guts: 'ガッツ回復（上限前）',
  cheer: '全員の次の攻撃',
  guard: '次の攻撃への防御',
  wind: '素早さ（各自）'
})[sup] || 'ライフ回復（合計）';
const BeatQuestFoeCard = ({
  b,
  pred,
  fp,
  hit,
  live,
  active
}) => {
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const timed = beatQuestBossTimed(b);
  const el = beatQuestElOf(b.foe.sp);
  const weak = beatQuestElWeak(el);
  const max = Math.max(1, b.foe.hpMax),
    hp = Math.max(0, b.foe.hp);
  const pct = v => `${Math.max(0, Math.min(100, v / max * 100))}%`;
  const marks = beatQuestMarksOf(b.foe, true);
  const show = pred && !pred.heal;
  return React.createElement("div", {
    "data-beat-quest-foe": true,
    className: "bqv-foe"
  }, React.createElement("div", {
    className: "artbox"
  }, React.createElement(BeatQuestBodyImage, {
    sp: b.foe.look || b.foe.sp,
    key: `art${b.log.length}`,
    className: `art${hit ? ' hit' : ''}${b.killed ? ' down' : ''}`,
    src: beatQuestMonImg(b.foe.look || b.foe.sp)
  }), live ? null : React.createElement(BeatQuestAllyAct, {
    key: `act${b.log.length}`,
    log: hit ? b.log[b.log.length - 1] : null,
    sp: hit ? b.members[b.log[b.log.length - 1].i].sp : ''
  })), React.createElement("div", {
    className: "info"
  }, React.createElement("p", {
    className: "nm"
  }, React.createElement(BeatQuestEl, {
    el: el
  }), React.createElement("b", {
    style: {
      '--bq-nm-n': String(b.foe.name || '').length
    }
  }, b.foe.name), kind.label && kind.label !== b.foe.name ? React.createElement("small", null, kind.label) : null), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-foe-hp": true
  }, React.createElement("i", {
    className: "cur",
    style: {
      width: pct(hp)
    }
  }), show ? React.createElement(React.Fragment, null, React.createElement("i", {
    className: "pred lo",
    style: {
      left: pct(Math.max(0, hp - pred.lo)),
      width: pct(Math.min(hp, pred.lo))
    }
  }), React.createElement("i", {
    className: "pred",
    style: {
      left: pct(Math.max(0, hp - pred.hi)),
      width: pct(Math.max(0, Math.min(hp, pred.hi) - Math.min(hp, pred.lo)))
    }
  })) : null), React.createElement("div", {
    className: "bqv-num"
  }, React.createElement("span", null, "ライフ"), React.createElement("span", null, React.createElement("b", {
    "data-beat-quest-foe-hp-num": true
  }, hp.toLocaleString()), " / ", max.toLocaleString())), React.createElement("div", {
    "data-beat-quest-foe-stats": true,
    className: "bqv-fst"
  }, React.createElement("span", null, "攻撃", React.createElement("b", null, b.foe.atk)), React.createElement("span", null, "防御", React.createElement("b", null, b.foe.def)), React.createElement("span", null, "素早さ", React.createElement("b", null, b.foe.speed))), React.createElement("div", {
    className: "bqv-chips"
  }, weak.length ? React.createElement("span", {
    className: "bqv-chip weak"
  }, "苦手 ", weak.map(w => React.createElement(BeatQuestEl, {
    key: w,
    el: w,
    s: true
  }))) : null, b.killed && beatQuestBossOverkill(b) ? React.createElement("span", {
    "data-beat-quest-overkill": true,
    className: "bqv-chip kill"
  }, "撃破! 残り", Math.max(0, BEAT_QUEST_BOSS_ROUNDS - b.round + 1), "ターンで上乗せ") : null, marks.length ? marks.map((x, k) => React.createElement("span", {
    key: k,
    className: `bqv-chip ${x.k}`
  }, x.t)) : b.killed ? null : React.createElement("span", {
    className: "bqv-chip none"
  }, "弱体なし"), timed ? React.createElement("span", {
    className: "bqv-chip"
  }, "ターン ", b.round, "/", BEAT_QUEST_BOSS_ROUNDS) : React.createElement("span", {
    className: "bqv-chip"
  }, "ターン ", b.round))), React.createElement("div", {
    className: "bqv-low"
  }, show ? React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox"
  }, React.createElement("small", null, "ダメージ予測", React.createElement("i", null, "(成績85%以上)")), React.createElement("b", null, pred.lo === pred.hi ? pred.lo.toLocaleString() : `${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}`, pred.kill ? React.createElement("em", null, "倒せる") : pred.maybe ? React.createElement("em", {
    className: "may"
  }, "倒せる?") : null)) : pred && pred.heal ? React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox"
  }, React.createElement("small", null, beatQuestPredictionLabel(pred.sup)), React.createElement("b", null, "+", pred.lo, "〜", pred.hi, pred.sup === 'cheer' || pred.sup === 'guard' ? '%' : '')) : React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox off"
  }, React.createElement("small", null, active ? '味方の攻撃' : 'ダメージ予測'), React.createElement("b", null, active ? '味方のターンまで待つ' : '技を選ぶと出る')), React.createElement("div", {
    "data-beat-quest-foe-next": true,
    className: "bqv-next"
  }, React.createElement("small", null, active ? '敵のターン' : '次の行動'), fp ? React.createElement(React.Fragment, null, React.createElement("b", null, fp.t.name, React.createElement(BeatQuestDanPips, {
    d: fp.dan
  })), React.createElement("div", {
    className: "pd"
  }, React.createElement("span", {
    "data-beat-quest-aim": true
  }, fp.target === 'all' ? '全員に' : React.createElement(React.Fragment, null, "狙い ", React.createElement("em", {
    className: "aim"
  }, b.members[fp.aim] ? b.members[fp.aim].name || beatQuestMonName(b.members[fp.aim].sp) : ''))), React.createElement("span", null, "−", React.createElement("em", null, fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v), fp.target === 'all' ? 'ずつ' : ''))) : React.createElement(React.Fragment, null, React.createElement("b", null, "—"), React.createElement("div", {
    className: "pd"
  }, React.createElement("span", null, b.over ? '戦いは終わり' : 'なし'))))));
};
const BeatQuestMemCard = ({
  m,
  now,
  hurt,
  foeEl,
  inc = null,
  hate = 0,
  aimed = false
}) => {
  const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  const name = m.name || beatQuestMonName(m.sp);
  const el = beatQuestElOf(m.sp);
  const vs = beatQuestElVs(el, foeEl);
  const danger = !!(inc && m.hp > 0 && inc.v >= m.hp);
  const hl = m.hp > 0 ? beatQuestHateLevel(hate) : 0;
  const marks = [...(danger ? [{
    t: inc.lo >= m.hp ? '倒される' : '危ない',
    k: 'danger'
  }] : []), ...(vs === 'good' ? [{
    t: '得意',
    k: 'good'
  }] : vs === 'bad' ? [{
    t: '苦手',
    k: 'down'
  }] : []), ...beatQuestMarksOf(m)];
  const fx = beatQuestFxShort(m.fx);
  const pct = (v, max) => `${Math.max(0, Math.min(100, v / Math.max(1, max) * 100))}%`;
  return React.createElement("div", {
    "data-beat-quest-mem": true,
    className: `bqv-mem${now ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${hurt ? ' hurt' : ''}`
  }, hurt ? React.createElement("span", {
    className: "dmg"
  }, "−", hurt) : null, React.createElement("div", {
    className: "r1"
  }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    m: m,
    size: 32
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(m.sp),
    alt: "",
    draggable: false
  }), React.createElement("div", null, React.createElement("b", {
    className: name.length > 4 ? 'long' : ''
  }, name), React.createElement("small", null, "Lv.", m.lv, React.createElement(BeatQuestEl, {
    el: el,
    s: true
  }), React.createElement("span", {
    className: "s2"
  }, "攻", m.atk, " 防", Number.isFinite(m.def) ? m.def : 0, " 速", m.speed)))), React.createElement("div", {
    className: "st"
  }, React.createElement("span", null, "攻 ", React.createElement("b", null, m.atk)), React.createElement("span", null, "防 ", React.createElement("b", null, Number.isFinite(m.def) ? m.def : 0)), React.createElement("span", null, "速 ", React.createElement("b", null, m.speed))), React.createElement("div", {
    className: "bqv-g"
  }, React.createElement("div", {
    className: "lb"
  }, "ライフ", React.createElement("b", null, m.hp, "/", m.hpMax)), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-mem-hp": true
  }, React.createElement("i", {
    style: {
      width: pct(m.hp, m.hpMax),
      background: '#34d399'
    }
  }), inc && m.hp > 0 ? React.createElement(React.Fragment, null, React.createElement("i", {
    className: "pred",
    style: {
      left: pct(Math.max(0, m.hp - inc.v), m.hpMax),
      width: pct(Math.min(m.hp, inc.v) - Math.min(m.hp, inc.lo), m.hpMax)
    }
  }), React.createElement("i", {
    className: "pred lo",
    style: {
      left: pct(Math.max(0, m.hp - inc.lo), m.hpMax),
      width: pct(Math.min(m.hp, inc.lo), m.hpMax)
    }
  })) : null)), React.createElement("div", {
    className: "bqv-g"
  }, React.createElement("div", {
    className: "lb"
  }, "ガッツ", React.createElement("b", null, g)), React.createElement("div", {
    className: "bqv-bar"
  }, React.createElement("i", {
    style: {
      width: pct(g, BEAT_QUEST_GUTS_MAX),
      background: '#facc15'
    }
  }))), React.createElement("div", {
    className: "marks"
  }, hl ? React.createElement("span", {
    "data-beat-quest-hate": true,
    className: `bqv-chip hate${aimed ? ' aim' : ''}`
  }, "ヘイト", React.createElement(BeatQuestFlames, {
    n: hl
  })) : null, marks.length ? marks.map((x, k) => React.createElement("span", {
    key: k,
    className: `bqv-chip ${x.k}`
  }, x.t)) : hl ? null : React.createElement("span", {
    className: "bqv-chip none"
  }, "強化なし")), React.createElement("div", {
    className: "gear"
  }, fx.length ? fx.slice(0, 2).map((t, k) => React.createElement("div", {
    key: k
  }, k === 1 && fx.length > 2 ? `${t} ほか${fx.length - 2}` : t)) : React.createElement("div", {
    className: "none"
  }, "装備なし")));
};
const beatQuestOrderIcons = (b, mark = false) => (b.over ? [] : b.queue).map((q, k) => {
  const foe = q.who === 'foe',
    first = k === 0;
  const m = foe ? b.foe : b.members[q.i];
  const key = `${foe ? 'f' : 'a'}${k}`;
  const cls = `${foe ? 'foe' : ''}${first ? ' now' : ''}`;
  const face = !foe && typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    key: key,
    m: m,
    size: 32,
    className: cls
  }) : React.createElement("img", {
    key: key,
    className: cls,
    src: beatQuestFaceSrc(m.look || m.sp),
    alt: ""
  });
  return mark ? React.createElement("span", {
    key: key,
    className: `bqv-order-icon ${cls}`,
    role: "img",
    "aria-current": first ? 'step' : undefined,
    "aria-label": foe ? `敵・${m.name}` : m.name || beatQuestMonName(m.sp)
  }, face) : face;
});
const BeatQuestRunSteps = ({
  run,
  foe
}) => run ? React.createElement("div", {
  "data-beat-quest-run": true,
  className: "mhqb-run"
}, run.foes.map((f, k) => {
  const state = k < run.step ? 'done' : k === run.step ? 'now' : 'next';
  const open = state !== 'next' || f.kind === 'boss';
  return React.createElement("div", {
    key: k,
    className: `step ${state}`
  }, open ? React.createElement("img", {
    src: beatQuestFaceSrc(k === run.step && foe?.look || f.look || f.sp),
    alt: "",
    draggable: false
  }) : React.createElement("i", null, "?"), React.createElement("small", null, open ? (BEAT_QUEST_RUN_KINDS[f.kind] || {}).label : '—'));
})) : null;
const BeatQuestTurnCue = ({
  token,
  label,
  foe,
  paused
}) => {
  const seen = React.useRef(paused ? '' : token);
  const [shown, setShown] = React.useState('');
  React.useEffect(() => {
    if (paused || seen.current === token) return;
    seen.current = token;
    setShown(token);
  }, [paused, token]);
  return !paused && token && shown === token ? React.createElement("p", {
    key: token,
    "data-beat-quest-turn-cue": true,
    className: `bqv-turn-cue${foe ? ' foe' : ''}`,
    "aria-hidden": "true"
  }, label) : null;
};
const BeatQuestBattleView = ({
  b,
  pred,
  live,
  showLog = true,
  panel = null,
  cuePaused = false
}) => {
  const wide = useBeatQuestWideView();
  const now = beatQuestTurnNow(b);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const fp = beatQuestPredictFoe(b);
  const foeEl = beatQuestElOf(b.foe.sp);
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const icons = beatQuestOrderIcons(b, !live);
  const active = !live && now ? now : null;
  const foeTurn = active && active.who === 'foe';
  const turnToken = active ? `${beatQuestSceneKey(b)}|${b.round}|${active.who}|${active.i}` : '';
  const turnLabel = !active ? '' : foeTurn ? '敵のターン' : `${nameOf(b.members[active.i])}のターン`;
  const hurtOf = i => !live && last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || last.aim === i) ? last.target === 'all' ? Math.round(last.v / 3) : last.v : 0;
  const foeView = React.createElement(React.Fragment, null, React.createElement(BeatQuestRunSteps, {
    run: b.run,
    foe: b.foe
  }), !live && !wide && icons.length ? React.createElement("div", {
    "data-beat-quest-order": true,
    className: "bqv-order"
  }, React.createElement("small", null, "行動の順"), icons) : null, icons.length ? React.createElement("div", {
    "data-beat-quest-order-wide": true,
    className: "bqv-order r"
  }, React.createElement("small", null, "行動の順"), icons) : null, React.createElement(BeatQuestFoeCard, {
    b: b,
    pred: pred,
    fp: fp,
    hit: !live && last && last.k === 'ally',
    live: live,
    active: foeTurn
  }));
  const log = showLog && last ? React.createElement("div", {
    key: beatQuestSceneKey(b),
    "data-beat-quest-log": true,
    className: `mhqb-log ${last.k}`,
    role: "region",
    "aria-label": "戦いの記録",
    tabIndex: wide ? 0 : undefined
  }, beatQuestBattleLogText(last, b, true)) : showLog && !live && b.foe.phase === 0 ? React.createElement("div", {
    className: "mhqb-log foe",
    role: "status"
  }, "ムー「この歌だけは、終わらせぬ。」") : null;
  const backdrop = beatQuestStoryBattleBgStyle(b);
  return React.createElement("div", {
    className: `bqv-main${wide ? ' bqv-wide' : ''}`,
    "data-bq-turn": active ? active.who : undefined,
    "data-bq-ch2-battle-bg": backdrop ? '1' : undefined,
    style: backdrop
  }, React.createElement("div", {
    className: "bqv-cue-slot"
  }, !live ? React.createElement(BeatQuestTurnCue, {
    token: turnToken,
    label: turnLabel,
    foe: foeTurn,
    paused: cuePaused
  }) : null), React.createElement("div", {
    className: "bqv-scroll"
  }, React.createElement("div", {
    className: "bqv-R"
  }, live ? foeView : React.createElement("div", {
    className: "bqv-field"
  }, foeView)), React.createElement("div", {
    className: "bqv-L"
  }, live && icons.length ? React.createElement("div", {
    "data-beat-quest-order": true,
    className: "bqv-order"
  }, React.createElement("small", null, "行動の順"), icons) : null, !live ? React.createElement("div", {
    className: "bqv-cast",
    "aria-hidden": "true"
  }, b.members.map((m, i) => React.createElement("div", {
    key: i,
    className: `bqv-cast-figure${active && active.who === 'ally' && active.i === i ? ' now' : ''}`
  }, React.createElement(BeatQuestSceneArt, {
    m: m,
    className: m.hp <= 0 ? 'down' : ''
  })))) : null, React.createElement("div", {
    className: "bqv-party"
  }, live ? null : React.createElement(BeatQuestFoeAct, {
    key: `fact${b.log.length}`,
    log: last,
    aim: last && last.k === 'foe' ? last.aim : -1
  }), b.members.map((m, i) => React.createElement(BeatQuestMemCard, {
    key: `${i}-${b.log.length}`,
    m: m,
    now: !!(now && now.who === 'ally' && now.i === i),
    hurt: hurtOf(i),
    foeEl: foeEl,
    inc: !live && fp && fp.hit.includes(i) ? fp : null,
    hate: Array.isArray(b.hate) ? b.hate[i] : 0,
    aimed: !live && !!fp && fp.target !== 'all' && fp.aim === i
  }))), !wide || live ? log : null)), wide && !live ? log : null, panel);
};
const BEAT_QUEST_BACK_ORBS = 6,
  BEAT_QUEST_BACK_NUMS = 4;
const BeatQuestPlayBack = ({
  quest
}) => {
  React.useEffect(() => {
    BEAT_QUEST_TURN_LIVE.playing = true;
    return () => {
      BEAT_QUEST_TURN_LIVE.playing = false;
      BEAT_QUEST_TURN_LIVE.back = true;
    };
  }, []);
  const st = typeof useBeatQuestStore === 'function' ? useBeatQuestStore() : null;
  const b = st && st.battle;
  if (!b) return null;
  const now = beatQuestTurnNow(b) || {
    i: 0
  };
  const pred = !quest.foe && quest.techId && b.members[now.i] ? beatQuestPredictAlly(b, now.i, beatQuestTechById(b.members[now.i].sp, quest.techId, b.members[now.i])) : null;
  const wide = useBeatQuestWideView();
  const fp = quest.foe ? beatQuestPredictFoe(b) : null;
  const heroes = !quest.foe ? [now.i] : fp && fp.target === 'one' ? [fp.aim] : b.members.map((m, i) => m.hp > 0 ? i : -1).filter(i => i >= 0);
  return React.createElement("div", {
    "data-beat-quest-back": true,
    "aria-hidden": "true",
    className: "mhbq bqv-back"
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS), React.createElement("div", {
    className: "bqv-faint"
  }, React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: () => {},
    backLabel: "ビートクエストへ",
    compact: true
  })), React.createElement(BeatQuestBattleView, {
    b: b,
    pred: pred,
    live: true,
    showLog: false
  })), React.createElement("i", {
    className: "bqv-dim"
  }), React.createElement("div", {
    "data-beat-quest-stage": true,
    className: `bqv-stage${wide ? ' wide' : ''}`
  }, React.createElement("div", {
    className: "foe"
  }, React.createElement(BeatQuestBodyImage, {
    sp: b.foe.look || b.foe.sp,
    src: beatQuestMonImg(b.foe.look || b.foe.sp)
  })), heroes.length === 1 ? React.createElement("div", {
    className: "hero",
    "data-i": heroes[0]
  }, React.createElement(BeatQuestSceneArt, {
    m: b.members[heroes[0]],
    className: "art",
    mirrored: true,
    attacking: !quest.foe,
    formFlash: true
  })) : React.createElement("div", {
    className: "hero many"
  }, heroes.map(i => React.createElement("div", {
    key: i,
    className: "one",
    "data-i": i
  }, React.createElement(BeatQuestSceneArt, {
    m: b.members[i],
    className: "art",
    mirrored: true,
    attacking: !quest.foe,
    formFlash: true
  }))))));
};
const beatQuestLaneFit = root => {
  if (!root || typeof rhythmProjectBoundary !== 'function') return;
  const W = root.offsetWidth,
    H = root.offsetHeight;
  if (!(W > 0 && H > 0)) return;
  const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
  const edge = (y, side) => W * rhythmProjectBoundary(side === 'left' ? 0 : lanes, Math.max(0, Math.min(1, y / H)));
  root.querySelectorAll('[data-lane-fit]').forEach(el => {
    const side = el.getAttribute('data-lane-fit');
    for (let k = 0; k < 2; k++) {
      const bottom = el.offsetTop + el.offsetHeight;
      const room = side === 'left' ? edge(bottom, 'left') - 6 - el.offsetLeft : el.offsetLeft + el.offsetWidth - (edge(bottom, 'right') + 6);
      const w = Math.max(56, Math.floor(room));
      if (side === 'left') el.style.width = `${w}px`;else el.style.maxWidth = `${w}px`;
    }
  });
};
const BeatQuestPlayFront = ({
  quest
}) => {
  const wide = useBeatQuestWideView();
  const st = typeof useBeatQuestStore === 'function' ? useBeatQuestStore() : null;
  const b = st && st.battle;
  const rootRef = React.useRef(null),
    fxRef = React.useRef(null),
    runRef = React.useRef(null);
  React.useEffect(() => {
    const root = rootRef.current;
    if (!root || !b) return undefined;
    const fx = fxRef.current;
    const orbs = fx ? [...fx.querySelectorAll('i')] : [];
    const nums = fx ? [...fx.querySelectorAll('b')] : [];
    const hpGhost = root.querySelector('[data-beat-quest-band-hp] i.ghost');
    const hpBar = root.querySelector('[data-beat-quest-band-hp] i.cur'),
      hpNum = root.querySelector('[data-beat-quest-band-hp-num]');
    const main = root.closest('main');
    const runB = runRef.current ? runRef.current.querySelector('b') : null;
    const storyGuard = !!(quest.foe && b.run && b.run.story);
    const guardRank = storyGuard ? beatQuestStarsOf(beatQuestFoeTechNow(b)) : quest.stars;
    const stage = main ? main.querySelector('[data-beat-quest-stage]') : null;
    const art = stage ? stage.querySelector('.foe') : root.querySelector('.bqv-band .face');
    const heroEls = stage ? [...stage.querySelectorAll('.hero, .hero .one')].filter(x => !x.classList.contains('many')) : [];
    const party = main ? main.querySelector('[data-beat-quest-back] .bqv-party') : null;
    let ko = 0,
      kn = 0;
    const hp0 = b.foe.hp,
      max = Math.max(1, b.foe.hpMax);
    const anims = [];
    const keep = a => {
      anims.push(a);
      if (anims.length > 24) {
        const x = anims.shift();
        try {
          x.cancel();
        } catch (_) {}
      }
    };
    BEAT_QUEST_TURN_LIVE.on = (judgment, v, just = false) => {
      const L = BEAT_QUEST_TURN_LIVE;
      const color = just ? BEAT_QUEST_JUST_COLOR : BEAT_QUEST_JUDGE_COLOR[judgment] || '#fff';
      const rr = root.getBoundingClientRect();
      const hero = heroEls.length ? heroEls[L.n % heroEls.length] : party;
      const tgt = quest.foe ? hero : art;
      const src = quest.foe ? art : hero;
      if (!tgt || typeof tgt.animate !== 'function') return;
      const ctr = el => {
        const r = el.getBoundingClientRect();
        return [r.left - rr.left + r.width / 2, r.top - rr.top + r.height * 0.55, r];
      };
      const [tx, ty, t] = ctr(tgt);
      const [fromX, fromY] = src ? ctr(src) : [rr.width / 2, rr.height - 90];
      const good = judgment !== 'MISS' && judgment !== 'BAD',
        amp = just ? 1.25 : judgment === 'MARVELOUS' ? 1 : judgment === 'EXCELLENT' ? 0.85 : judgment === 'GREAT' ? 0.65 : 0.45;
      if (good && src && typeof src.animate === 'function') keep(src.animate([{
        transform: 'translateX(0)'
      }, {
        transform: `translateX(${quest.foe ? 10 : -14 * amp}px)`
      }, {
        transform: 'translateX(0)'
      }], {
        duration: 200,
        easing: 'ease-out'
      }));
      if (good && !quest.foe) keep(tgt.animate([{
        transform: 'translateX(0)',
        filter: 'brightness(1)'
      }, {
        transform: `translateX(${-9 * amp}px) scale(${1 - 0.05 * amp})`,
        filter: `brightness(${(1.6 + 1.2 * amp).toFixed(2)}) saturate(.4)`,
        offset: 0.3
      }, {
        transform: `translateX(${5 * amp}px)`,
        filter: 'brightness(1.3)',
        offset: 0.6
      }, {
        transform: 'translateX(0)',
        filter: 'brightness(1)'
      }], {
        duration: 300,
        delay: 300,
        easing: 'ease-out'
      }));
      if (quest.foe && !good) keep(tgt.animate([{
        transform: 'translateX(0)'
      }, {
        transform: 'translateX(10px)',
        offset: 0.4
      }, {
        transform: 'translateX(0)'
      }], {
        duration: 260,
        delay: 300,
        easing: 'ease-out'
      }));
      if (judgment !== 'MISS' && judgment !== 'BAD') {
        const o = orbs[ko++ % orbs.length];
        if (o) {
          o.style.setProperty('--c', quest.foe ? '#7dd3fc' : color);
          const sz = just ? 1.7 : judgment === 'MARVELOUS' ? 1.3 : judgment === 'EXCELLENT' ? 1.1 : judgment === 'GREAT' ? 0.9 : 0.7;
          const ex = quest.foe ? fromX + (tx - fromX) * 0.82 : tx,
            ey = quest.foe ? fromY + (ty - fromY) * 0.82 : ty;
          keep(o.animate([{
            transform: `translate(${fromX}px,${fromY}px) scale(${sz})`,
            opacity: 1
          }, {
            transform: `translate(${ex}px,${ey}px) scale(${sz * 0.7})`,
            opacity: 1,
            offset: 0.85
          }, {
            transform: `translate(${ex}px,${ey}px) scale(${sz * (quest.foe ? 2.6 : 1.6)})`,
            opacity: 0
          }], {
            duration: 380,
            easing: 'ease-in'
          }));
        }
      }
      if (!quest.foe && v > 0) {
        const n = nums[kn++ % nums.length];
        const nx = tx - 12,
          ny = t.top - rr.top + 10;
        if (n) {
          n.textContent = String(Math.max(1, Math.round(v)));
          const dx = L.n * 29 % 40 - 20;
          const ns = just ? 1.5 : judgment === 'MARVELOUS' ? 1.15 : judgment === 'EXCELLENT' ? 1 : 0.85;
          if (just) n.dataset.just = '1';else delete n.dataset.just;
          keep(n.animate([{
            transform: `translate(${nx + dx}px,${ny + 10}px) scale(${0.6 * ns})`,
            opacity: 0
          }, {
            transform: `translate(${nx + dx}px,${ny}px) scale(${ns})`,
            opacity: 1,
            offset: 0.25
          }, {
            transform: `translate(${nx + dx}px,${ny - 8}px) scale(${ns})`,
            opacity: 0
          }], {
            duration: 700,
            delay: 300,
            easing: 'ease-out',
            fill: 'backwards'
          }));
        }
        const left = Math.max(0, hp0 - Math.round(L.dealt));
        if (hpBar) hpBar.style.width = `${left / max * 100}%`;
        if (hpGhost) hpGhost.style.width = `${left / max * 100}%`;
        if (hpNum) hpNum.textContent = left.toLocaleString();
        if (runB) runB.textContent = Math.round(L.dealt).toLocaleString();
      }
      if (quest.foe && runB && L.n > 0 && typeof beatQuestGuardEff === 'function') runB.textContent = `${Math.round(beatQuestGuardEff(L.w / L.n, guardRank, storyGuard) * 100)}%`;
    };
    return () => {
      BEAT_QUEST_TURN_LIVE.on = null;
      anims.forEach(a => {
        try {
          a.cancel();
        } catch (_) {}
      });
    };
  }, [quest, wide]);
  React.useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const fit = () => beatQuestLaneFit(root);
    fit();
    const ts = [120, 500, 1200].map(ms => setTimeout(fit, ms));
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(root);
    return () => {
      ts.forEach(clearTimeout);
      if (ro) ro.disconnect();
    };
  }, [quest, wide, !!b]);
  if (!b) return null;
  return React.createElement("div", {
    ref: rootRef,
    "data-beat-quest-front": true,
    "aria-hidden": "true",
    className: "bqv-front"
  }, React.createElement("div", {
    "data-lane-fit": "left",
    className: "bqv-lstack"
  }, React.createElement("div", {
    "data-beat-quest-band": true,
    className: `bqv-band${quest.foe ? ' foe' : ''}`
  }, React.createElement("span", {
    className: "face"
  }, React.createElement("img", {
    src: beatQuestFaceSrc(b.foe.look || b.foe.sp),
    alt: "",
    draggable: false
  })), React.createElement("div", {
    className: "mid"
  }, React.createElement("p", null, React.createElement(BeatQuestEl, {
    el: beatQuestElOf(b.foe.sp),
    s: true
  }), React.createElement("b", null, b.foe.name), React.createElement("small", null, "T", b.round, beatQuestBossTimed(b) ? `/${BEAT_QUEST_BOSS_ROUNDS}` : '')), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-band-hp": true
  }, React.createElement("i", {
    className: "ghost",
    style: {
      width: `${Math.max(0, Math.min(100, b.foe.hp / Math.max(1, b.foe.hpMax) * 100))}%`
    }
  }), React.createElement("i", {
    className: "cur",
    style: {
      width: `${Math.max(0, Math.min(100, b.foe.hp / Math.max(1, b.foe.hpMax) * 100))}%`
    }
  })), React.createElement("span", {
    className: "hpn"
  }, React.createElement("b", {
    "data-beat-quest-band-hp-num": true
  }, Math.max(0, b.foe.hp).toLocaleString()), " / ", b.foe.hpMax.toLocaleString()))), quest.label ? React.createElement("div", {
    "data-beat-quest-play-turn": true,
    className: `bqv-turn${quest.foe ? ' foe' : ''}`
  }, quest.face ? React.createElement("img", {
    src: quest.face,
    alt: "",
    draggable: false
  }) : null, React.createElement("span", null, quest.label)) : null), React.createElement("div", {
    ref: runRef,
    "data-lane-fit": "right",
    "data-beat-quest-live": true,
    className: `bqv-run${quest.foe ? ' foe' : ''}`
  }, React.createElement("small", null, quest.foe ? '防いでいる' : 'ダメージ'), React.createElement("b", null, quest.foe ? '0%' : '0')), React.createElement("div", {
    ref: fxRef,
    className: "bqv-fx"
  }, Array.from({
    length: BEAT_QUEST_BACK_ORBS
  }, (_, k) => React.createElement("i", {
    key: `o${k}`
  })), Array.from({
    length: BEAT_QUEST_BACK_NUMS
  }, (_, k) => React.createElement("b", {
    key: `n${k}`
  }))));
};
const beatQuestSupportResult = l => {
  const n = `+${(l.v || 0).toLocaleString()}`;
  switch (l.sup) {
    case 'guts':
      return {
        label: 'ガッツ回復（1体の最大）',
        amount: n
      };
    case 'cheer':
      return {
        label: '次の攻撃の強化',
        amount: n + '%'
      };
    case 'guard':
      return {
        label: '次に受ける攻撃への防御',
        amount: n + '%'
      };
    case 'wind':
      return {
        label: '素早さ（1体あたり）',
        amount: n
      };
    case 'mend':
      return {
        label: 'ライフ回復（合計）',
        amount: n,
        extra: 'ガッツも回復対象'
      };
    case undefined:
    case '':
    case 'heal':
      return {
        label: 'ライフ回復（合計）',
        amount: n
      };
    default:
      return {
        label: '支援効果',
        amount: n
      };
  }
};
const BEAT_QUEST_TOTAL_MS = 1600;
const BeatQuestTotal = ({
  b,
  log,
  onDone
}) => {
  React.useEffect(() => {
    const t = setTimeout(onDone, BEAT_QUEST_TOTAL_MS);
    return () => clearTimeout(t);
  }, []);
  const sp = beatQuestSplitOf(b, log);
  const support = log.k === 'heal' ? beatQuestSupportResult(log) : null;
  const who = log.k === 'foe' ? b.foe : b.members[log.i];
  const nm = who ? who.name || beatQuestMonName(who.sp) : '';
  return React.createElement("div", {
    "data-beat-quest-total": log.k,
    className: "bqv-total",
    onClick: onDone
  }, React.createElement("div", {
    className: "card"
  }, React.createElement("small", null, nm, "の「", log.tech, "」"), React.createElement("small", {
    className: "h"
  }, log.k === 'foe' ? '受けたダメージ' : support ? support.label : '合計ダメージ'), React.createElement("b", {
    className: "sum"
  }, support ? support.amount : (log.v || 0).toLocaleString()), support && support.extra ? React.createElement("small", null, support.extra) : null, React.createElement("div", {
    className: "rows"
  }, log.k === 'ally' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "ノーツ", sp.n ? ` ${sp.n}回` : ''), React.createElement("b", null, sp.notes.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "フィニッシュ"), React.createElement("b", null, sp.fin.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%"))) : log.k === 'foe' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "防いだ"), React.createElement("b", null, log.rate, "%")), React.createElement("div", null, React.createElement("small", null, "相手"), React.createElement("b", null, log.target === 'all' ? '全員' : b.members[log.aim] ? b.members[log.aim].name || beatQuestMonName(b.members[log.aim].sp) : '—')), React.createElement("div", null, React.createElement("small", null, "1体ぶん"), React.createElement("b", null, log.target === 'all' ? Math.round(log.v / 3) : log.v))) : React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%")))), log.crit ? React.createElement("span", {
    className: "rk"
  }, log.superCrit ? 'SUPER CRITICAL!' : 'CRITICAL!') : log.k === 'ally' && log.rate >= 95 ? React.createElement("span", {
    className: "rk"
  }, "パーフェクト!") : null));
};
const BEAT_QUEST_TOTAL_CSS = `
.bqv-total{position:fixed;inset:0;z-index:58;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(2,6,23,.35);animation:mhqsIn .16s ease-out}
.bqv-total .card{width:min(340px,100%);padding:12px;border-radius:16px;border:2px solid #fde047;background:#1a1430;text-align:center;animation:bqvPop .35s cubic-bezier(.2,1.4,.4,1)}
.bqv-total[data-beat-quest-total="foe"] .card{border-color:#f87171}
.bqv-total .card>small{display:block;font-size:11px;font-weight:700;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-total .card>small.h{margin-top:4px;color:#cbd5e1}
.bqv-total .sum{display:block;font-size:48px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 #b45309}
.bqv-total[data-beat-quest-total="foe"] .sum{text-shadow:0 3px 0 #7f1d1d}
.bqv-total .rows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:8px}
.bqv-total .rows div{min-width:0;padding:4px;border-radius:12px;border:1px solid #3b3566;background:#0f0c22}
.bqv-total .rows small{display:block;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-total .rows b{display:block;font-size:16px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqv-total .rk{display:inline-block;margin-top:8px;padding:2px 10px;border-radius:8px;background:#fde047;color:#1a1300;font-size:13px;font-weight:900}
@keyframes bqvPop{0%{transform:scale(.7);opacity:0}100%{transform:none;opacity:1}}
`;
const beatQuestMonImg = sp => {
  const m = beatQuestMonOf(sp);
  return m ? m.imgUrl || '' : '';
};
const BeatQuestGearCard = ({
  base,
  on = false,
  owner = '',
  drop = false,
  off = false,
  five = false,
  onClick
}) => {
  if (!base) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  const slot = five && typeof BEAT_GEAR_SLOTS !== 'undefined' ? BEAT_GEAR_SLOTS.find(x => x.id === (typeof BEAT_GEAR_QUEST_SLOT_MOVE !== 'undefined' && BEAT_GEAR_QUEST_SLOT_MOVE[base.id] || base.slot)) : BEAT_QUEST_GEAR_SLOTS.find(x => x.id === base.slot);
  return React.createElement("button", {
    type: "button",
    className: `mhqb-gear${drop ? ' drop' : ''}`,
    "aria-pressed": on,
    disabled: off,
    style: {
      borderLeftColor: r.color
    },
    onClick: onClick
  }, React.createElement("b", null, React.createElement("em", null, base.name), React.createElement("i", {
    style: {
      color: r.color
    }
  }, r.name)), React.createElement("small", {
    className: "slot"
  }, slot ? slot.name : '', owner ? `・${owner}` : ''), React.createElement("small", {
    className: "gain"
  }, base.gain), React.createElement("small", {
    className: "cost"
  }, base.cost || '—'));
};
const beatQuestWeaponDropTech = t => {
  return t ? `${BEAT_QUEST_WEAPON_SLOT_NAME[t.slot] || ''} ${t.name} ランク${beatQuestTechRank(t)}` : '—';
};
const BeatQuestWeaponDropCard = ({
  id,
  fresh = false,
  off = false,
  onClick
}) => {
  const w = beatQuestWeaponFromDrop(id);
  if (!w) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[w.rarity] || BEAT_QUEST_RARITIES[0],
    rc = beatQuestWeaponRarityColor(w.rarity);
  return React.createElement("button", {
    type: "button",
    "data-beat-quest-drop-weapon": id,
    className: "mhqb-gear drop wpn",
    disabled: off,
    style: {
      borderLeftColor: rc
    },
    onClick: onClick
  }, React.createElement("b", null, React.createElement("em", null, beatQuestWeaponTierName(w)), React.createElement("i", {
    style: {
      color: rc
    }
  }, r.name)), React.createElement("small", {
    className: "slot"
  }, fresh ? '初めての武器・' : '', beatQuestWeaponSubName(w)), beatQuestWeaponActiveTechs(w).map(t => React.createElement("small", {
    key: t.id,
    className: "tech"
  }, beatQuestWeaponDropTech(t))));
};
const beatQuestDropName = id => BEAT_QUEST_GEAR_BY_ID[id] ? BEAT_QUEST_GEAR_BY_ID[id].name : beatQuestWeaponTierName(beatQuestWeaponFromDrop(id));
const beatQuestWeaponFresh = (st, id) => {
  const d = beatQuestWeaponDropOf(id);
  return !!d && !(st.weapons && st.weapons.items || []).some(w => w.sp === d.sp);
};
const beatQuestSupportLogText = l => {
  const r = beatQuestSupportResult(l);
  return `${r.label} ${r.amount}${r.extra ? '・' + r.extra : ''}`;
};
const beatQuestPreLogText = log => {
  const p = Array.isArray(log) && log.length >= 2 ? log[log.length - 2] : null;
  if (p && p.k === 'idle') return `何もしない → 全員のライフ +${p.v}・ガッツ +${p.g}`;
  if (p && p.k === 'heal') return `「${p.tech}」 成績 ${p.rate}% → ${beatQuestSupportLogText(p)}`;
  return '';
};
const BEAT_QUEST_SUPPORT_TEXT = Object.freeze({
  heal: '全員のライフ 最大+30%',
  guts: '全員のガッツ 最大+40',
  cheer: '全員の次の攻撃 最大+30%',
  guard: '次に受ける攻撃の防御 最大×2',
  wind: '味方の素早さを上げる',
  mend: '味方のライフとガッツを回復'
});
const BEAT_QUEST_ACT_TONE = Object.freeze({
  atk: 'atk',
  heal: 'heal',
  buff: 'buff',
  guts: 'buff',
  guard: 'buff',
  debuff: 'debuff'
});
const beatQuestActTone = t => BEAT_QUEST_ACT_TONE[typeof beatQuestTechSort === 'function' ? beatQuestTechSort(t) : 'atk'] || 'atk';
const BQB_INK = {
  stroke: '#1b0f05',
  strokeWidth: 1.6,
  strokeLinejoin: 'round'
};
const BEAT_QUEST_ACT_ICON = Object.freeze({
  atk: React.createElement("g", BQB_INK, React.createElement("path", {
    d: "M25.5 3.5 28.5 6.5 14 21 11 18Z",
    fill: "#e8eef7"
  }), React.createElement("path", {
    d: "M25.5 3.5 28.5 6.5 20 15Z",
    fill: "#aab6c8",
    stroke: "none"
  }), React.createElement("path", {
    d: "M8 15.5 16.5 24 14.5 26 6 17.5Z",
    fill: "#f6c445"
  }), React.createElement("path", {
    d: "M10.5 21.5 5.5 26.5",
    strokeWidth: "4.6",
    strokeLinecap: "round"
  }), React.createElement("path", {
    d: "M10.5 21.5 5.5 26.5",
    stroke: "#8a4b1c",
    strokeWidth: "2.4",
    strokeLinecap: "round"
  }), React.createElement("circle", {
    cx: "4.6",
    cy: "27.4",
    r: "2.2",
    fill: "#f6c445"
  })),
  def: React.createElement("g", _extends({}, BQB_INK, {
    stroke: "#0a1633"
  }), React.createElement("path", {
    d: "M16 2.5 27.5 6.5V15c0 7-5 11.5-11.5 14.5C9.5 26.5 4.5 22 4.5 15V6.5Z",
    fill: "#dfe6f2"
  }), React.createElement("path", {
    d: "M16 5.5 24.8 8.6V15c0 5.4-3.7 9-8.8 11.6-5.1-2.6-8.8-6.2-8.8-11.6V8.6Z",
    fill: "#2f6fe0"
  }), React.createElement("path", {
    d: "M16 5.5 24.8 8.6V15c0 5.4-3.7 9-8.8 11.6Z",
    fill: "#1d4fb0",
    stroke: "none"
  }), React.createElement("path", {
    d: "M16 9.5v13M10.5 14h11",
    stroke: "#f6c445",
    strokeWidth: "2.6",
    strokeLinecap: "round"
  })),
  heal: React.createElement("g", _extends({}, BQB_INK, {
    stroke: "#053b1c"
  }), React.createElement("path", {
    d: "M16 3C11 10 7 14.5 7 19.5a9 9 0 0 0 18 0C25 14.5 21 10 16 3Z",
    fill: "#bbf7d0"
  }), React.createElement("path", {
    d: "M16 6.5c3.6 5 6.5 8.6 6.5 13a6.5 6.5 0 0 1-6.5 6.5Z",
    fill: "#4ade80",
    stroke: "none"
  }), React.createElement("path", {
    d: "M16 13.5v10M11 18.5h10",
    stroke: "#fff",
    strokeWidth: "3",
    strokeLinecap: "round"
  })),
  buff: React.createElement("g", _extends({}, BQB_INK, {
    stroke: "#2a0b4a"
  }), React.createElement("path", {
    d: "M16 3 27 14h-6.5v6h-9v-6H5Z",
    fill: "#f0abfc"
  }), React.createElement("path", {
    d: "M16 3 27 14h-6.5v6H16Z",
    fill: "#c026d3",
    stroke: "none"
  }), React.createElement("path", {
    d: "M11.5 23.5h9M12.5 27.5h7",
    stroke: "#f6c445",
    strokeWidth: "2.6",
    strokeLinecap: "round"
  })),
  debuff: React.createElement("g", _extends({}, BQB_INK, {
    stroke: "#2a0b4a"
  }), React.createElement("path", {
    d: "M16 29 27 18h-6.5v-6h-9v6H5Z",
    fill: "#d8b4fe"
  }), React.createElement("path", {
    d: "M16 29 27 18h-6.5v-6H16Z",
    fill: "#7e22ce",
    stroke: "none"
  }), React.createElement("path", {
    d: "M11.5 8.5h9M12.5 4.5h7",
    stroke: "#a5b4fc",
    strokeWidth: "2.6",
    strokeLinecap: "round"
  }))
});
const BeatQuestActButton = ({
  tone = 'atk',
  label,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `bqb ${tone}${String(label || '').length >= 8 ? ' long' : ''}`
}), React.createElement("i", {
  className: "md",
  "aria-hidden": "true"
}, React.createElement("svg", {
  viewBox: "0 0 32 32",
  focusable: "false"
}, BEAT_QUEST_ACT_ICON[tone] || BEAT_QUEST_ACT_ICON.atk)), React.createElement("span", null, label));
const BEAT_QUEST_ADVENTURE_SHEET_CSS = `
/* ビートクエスト専用。共通の窓、戻る、回転中の出し先を変えず、窓の絵と並べ方だけ替える。 */
[data-bq-adventure-sheet].mh-msheet{
  --bqs-ink:#38271d;--bqs-muted:#5e4836;--bqs-line:#78553588;
  --bqs-paper:url('images/ui/beat-quest-battle/battle-foe-note.png');
  --bqs-linepaper:url('images/ui/beat-quest-battle/battle-log.png');
  --bqs-wood:url('images/ui/beat-quest-battle/battle-btn.png');
  --bqs-green:url('images/ui/beat-quest-battle/battle-btn-act.png');
  --bqs-disabled:url('images/ui/beat-quest-battle/battle-btn-disabled.png');
  container:bqSheet / size;
  box-sizing:border-box;
  padding:max(6px,var(--mh-sa-top,0px)) max(6px,var(--mh-sa-right,0px)) max(6px,var(--mh-sa-bottom,0px)) max(6px,var(--mh-sa-left,0px));
  background:rgba(24,16,10,.72)
}
[data-bq-adventure-sheet] .mh-msheet-box{
  box-sizing:border-box;width:100%;min-width:0;min-height:0;max-width:460px;max-height:100%;
  border:1px solid #6e4d30;border-radius:3px;background:#e8cc9e;color:var(--bqs-ink);box-shadow:0 7px 24px #21170d99
}
[data-bq-adventure-sheet] .mh-msheet-hd{
  min-height:42px;padding:6px 12px;background:#343626 url('images/ui/beat-quest-battle/battle-header.png') center / cover;
  border-bottom:1px solid #6e4d30;color:#fff0ce
}
[data-bq-adventure-sheet] .mh-msheet-hd h3{font-size:16px;letter-spacing:.06em}
[data-bq-adventure-sheet] .mh-msheet-bd{
  min-width:0;padding:10px;background:#ead2ab;border:6px solid transparent;border-image:var(--bqs-paper) 24 fill / 6px / 0 stretch;
  box-sizing:border-box;overscroll-behavior:contain
}
[data-bq-adventure-sheet] .mh-msheet-ft{
  min-width:0;padding:5px 10px;border-top:1px solid #6e4d30;
  background:#45352a url('images/ui/beat-quest-battle/battle-party-cloth.png') center / cover
}
[data-bq-adventure-sheet] :is(.mh-msheet-btn,.mhg-plate){
  min-width:44px;min-height:44px;padding:5px 12px;border:0 solid transparent;border-radius:0;
  background:transparent;border-image:var(--bqs-wood) 24 fill / 12px / 0 stretch;
  color:#fff1d0;font-size:13px;font-weight:800;line-height:1.3;box-shadow:none;text-shadow:0 1px 2px #251407
}
[data-bq-adventure-sheet] .mhg-plate[data-beat-quest-tech-toggle]:enabled{
  border-image:var(--bqs-green) 32 fill / 16px / 0 stretch
}
[data-bq-adventure-sheet] .mhg-plate:disabled{
  border-image:var(--bqs-disabled) 24 fill / 12px / 0 stretch;opacity:1;color:#f5e8d1
}
[data-bq-adventure-sheet] button:focus-visible{outline:2px solid #69492a;outline-offset:1px}
[data-bq-adventure-sheet] button:enabled:active{transform:translateY(1px);box-shadow:none}
[data-bq-adventure-sheet] .mhqb-tsheet{min-width:0;gap:8px}
[data-bq-adventure-sheet] .mhqb-tsheet .who{
  gap:1px;min-width:0;padding:1px;background:#4b3b2e url('images/ui/beat-quest-battle/battle-party-cloth.png') center / cover
}
[data-bq-adventure-sheet] .mhqb-tsheet .who button{
  min-width:44px;min-height:44px;justify-content:center;padding:4px 3px;gap:1px;box-sizing:border-box;color:#ffeed0;
  border:1px solid transparent;border-radius:0;background:#33251875
}
[data-bq-adventure-sheet] .mhqb-tsheet .who button[aria-pressed="true"]{
  border-color:#c8a476;background:#301f15;text-decoration:underline;text-decoration-color:#c8a476;text-underline-offset:2px
}
[data-bq-adventure-sheet] .mhqb-tsheet .who button img{border-radius:1px}
[data-bq-adventure-sheet] .mhqb-tsheet .who b{
  color:inherit;font-size:12px;max-width:100%;line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip;overflow-wrap:anywhere
}
[data-bq-adventure-sheet] .mhqb-tsheet .who b.eq{color:#f6dfbe;font-size:11px}
[data-bq-adventure-sheet] .mhqb-tsheet .cnt{margin:0;color:var(--bqs-ink);font-size:12px;flex-wrap:wrap}
[data-bq-adventure-sheet] .mhqb-tsheet .cnt small{color:var(--bqs-muted);font-size:11px}

/* 技の説明は紙の目立つ場所、候補は行の境界で分ける。名前・効果は収まるまで折り返す。 */
[data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech{min-height:0}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{
  min-width:0;padding:10px 12px;gap:7px;border:0 solid transparent;border-radius:0;background:#f4ddaf;
  border-image:var(--bqs-paper) 24 fill / 12px / 0 stretch;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info .nm{flex-wrap:wrap;gap:2px 8px;margin:0}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info .nm i{color:var(--bqs-muted);font-size:12px}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl{gap:4px 6px;font-size:12px;color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info :is(dt,dd){min-width:0;overflow-wrap:anywhere}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dt{color:var(--bqs-muted);white-space:normal}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dd b{color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dd b.dots{color:#684122}
[data-bq-adventure-sheet="tech"] .mhqb-techs{gap:0 6px;min-width:0}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech{
  min-width:44px;min-height:44px;box-sizing:border-box;padding:6px 5px;
  border:0;border-bottom:1px solid var(--bqs-line);border-radius:0;background:transparent;box-shadow:none;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech.look{
  background:#d9bb8b;box-shadow:inset 3px 0 #6e4e35
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech[aria-pressed="true"]{
  border-top:1px solid #947451;border-bottom-color:#947451
}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech b{height:auto;min-height:2.6em;overflow:visible;max-width:100%;white-space:normal}
[data-bq-adventure-sheet="tech"] .mhqb-tech small{font-size:11px;color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tech small span{color:var(--bqs-ink)}
[data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech .mhqb-tech small :is(i,.gt){color:#60401e}
[data-bq-adventure-sheet="tech"] .mhqb-fxs{display:flex;flex-wrap:wrap;overflow:visible}
[data-bq-adventure-sheet="tech"] .mhqb-fxc{max-width:100%;white-space:normal;overflow-wrap:anywhere}
[data-bq-adventure-sheet="tech"] .mhqb-tech.lost{opacity:.72}

/* 番付は一列。細い幅では顔を名前の下へ置き、長い名前・大きな点も隠さない。 */
[data-bq-adventure-sheet="rank"] .rank-h{
  min-width:0;margin-bottom:3px;padding:5px 9px;border:0 solid transparent;
  border-image:var(--bqs-linepaper) 12 fill / 6px / 0 stretch
}
[data-bq-adventure-sheet="rank"] .rank-h :is(b,small){white-space:normal;overflow:visible;overflow-wrap:anywhere;color:var(--bqs-ink)}
[data-bq-adventure-sheet="rank"] .rank-h b{font-size:15px}
[data-bq-adventure-sheet="rank"] .mh-msheet-bd .mhqb-rank{display:flex;flex-direction:column;gap:0;min-width:0}
[data-bq-adventure-sheet="rank"] .mhqb-rank li{
  grid-template-columns:32px minmax(0,1fr) auto auto;grid-template-areas:"place name faces score";
  column-gap:7px;row-gap:1px;min-width:0;padding:5px 3px;border:0;border-bottom:1px solid var(--bqs-line);border-radius:0;background:none
}
[data-bq-adventure-sheet="rank"] .mhqb-rank .pl{grid-area:place;color:#633a23}
[data-bq-adventure-sheet="rank"] .mhqb-rank .nm{
  grid-area:name;color:var(--bqs-ink);white-space:normal;overflow:visible;overflow-wrap:anywhere
}
[data-bq-adventure-sheet="rank"] .mhqb-rank .faces{grid-area:faces}
[data-bq-adventure-sheet="rank"] .mhqb-rank .faces img{border-radius:2px}
[data-bq-adventure-sheet="rank"] .mhqb-rank .sc{grid-area:score;color:#603a20;text-align:right}
@container bqSheet (max-width:420px){
  [data-bq-adventure-sheet="rank"] .mhqb-rank li{
    grid-template-columns:25px minmax(0,1fr) auto;grid-template-areas:"place name score" "place faces score"
  }
}

/* 満杯のときだけ開く装備。木の枠、紙の明細。通常の装備画面にはかけない。 */
[data-bq-adventure-sheet="gear"] .mh-msheet-bd{display:flex;flex-direction:column}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet{min-height:0;flex:1 1 auto}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet :is(.who,.cnt,.mhg-plate){flex:none}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet .mhqb-drops{
  min-height:44px;overflow-y:auto;overscroll-behavior:contain;align-content:start;scrollbar-color:#705137 #dabc8d
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who{
  grid-template-columns:repeat(4,minmax(0,1fr));padding:0 0 1px;background:none;border-bottom:1px solid var(--bqs-line)
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who button{
  background:transparent;border-bottom:2px solid transparent;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who button[aria-pressed="true"]{
  background:#d9bb8b;border-color:transparent;border-bottom-color:#6e4e35;text-decoration:none
}
[data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who button .eq{color:var(--bqs-muted)}
[data-bq-adventure-sheet="gear"] .mhqb-drops{
  grid-template-columns:repeat(2,minmax(0,1fr));gap:0 6px;grid-auto-rows:max-content;min-width:0
}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear{
  min-width:44px;min-height:72px;padding:6px 5px;border:0;border-bottom:1px solid var(--bqs-line);border-left:2px solid;
  border-radius:0;background:transparent;color:var(--bqs-ink);box-shadow:none
}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear[aria-pressed="true"]{background:#d9bb8b}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear b{flex-wrap:wrap;white-space:normal;overflow-wrap:anywhere}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear b em{overflow:visible}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear b i{
  align-self:flex-start;padding:1px 3px;background:#312820;color:inherit;line-height:1.4;white-space:nowrap
}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear small{color:var(--bqs-muted)}
[data-bq-adventure-sheet="gear"] .mhqb-drops .mhqb-gear.drop{
  background:#ecd0ae;border-bottom-color:#884b2e
}
[data-bq-adventure-sheet="gear"] .mhg-plate.danger{outline:1px solid #8c452c;outline-offset:-3px}

/* 回された窓の寸法に合わせる。端末の向きを表す media 条件には依存しない。 */
@container bqSheet (min-width:540px) and (max-height:480px){
  [data-bq-adventure-sheet] .mh-msheet-box,[data-bq-adventure-sheet] .mh-msheet-box:has(.mhqb-rank){max-width:680px}
  [data-bq-adventure-sheet] .mh-msheet-bd{padding:6px 8px;border-width:4px}
  [data-bq-adventure-sheet] .mh-msheet-hd{min-height:36px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech{
    min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-rows:auto auto 1fr;align-items:start
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .who{grid-column:1 / -1}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{grid-area:2 / 1 / 4 / 2;padding:6px 9px;gap:4px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl{font-size:13px;line-height:1.4;gap:4px 7px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech b{font-size:13px;line-height:1.35}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech small{font-size:12px;line-height:1.3}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .cnt{grid-area:2 / 2 / 3 / 3}
  [data-bq-adventure-sheet="tech"] .mhqb-techs{grid-area:3 / 2 / 4 / 3}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet{
    display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-rows:auto auto minmax(0,1fr) auto
  }
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who{grid-area:1 / 1 / 2 / 2}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .who + .who{grid-area:2 / 1 / 3 / 2}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > :is(.mhqb-drops,.cnt:not(:nth-last-child(2))){grid-area:1 / 2 / 5 / 3}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .cnt:nth-last-child(2){grid-area:3 / 1 / 4 / 2;align-content:start}
  [data-bq-adventure-sheet="gear"] .mhqb-tsheet > .mhg-plate{grid-area:4 / 1 / 5 / 2}
}

/* 高さの足りない横では、左右の紙だけを送る。確認・付け外し・閉じるは別の行に残す。 */
@container bqSheet (min-width:520px) and (max-height:430px){
  [data-bq-adventure-sheet="tech"] .mh-msheet-bd{display:flex;flex-direction:column;overflow:hidden}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet.tech{
    flex:1 1 auto;min-height:0;grid-template-rows:auto auto minmax(0,1fr);align-items:stretch;gap:5px 8px
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .who button{flex-direction:row;gap:4px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .who button img{width:26px;height:26px}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{min-height:0;overflow:hidden}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info > :is(.nm,.mhg-plate){flex:none}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl,
  [data-bq-adventure-sheet="tech"] .mhqb-techs{
    min-height:0;overflow-y:auto;overscroll-behavior:contain;align-content:start;scrollbar-color:#705137 #dabc8d
  }
  /* 小さい横画面: 操作は技名の横。説明の紙に重ねない。 */
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info{
    display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto minmax(0,1fr);
    align-items:start
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info .nm{grid-area:1 / 1;align-self:center}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info > .mhg-plate{
    grid-area:1 / 2;width:auto;max-width:102px;padding-inline:8px;white-space:normal;line-height:1.25
  }
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .info dl{grid-area:2 / 1 / 3 / -1;align-self:stretch;scrollbar-gutter:stable}
  [data-bq-adventure-sheet="tech"] .mhqb-techs{grid-auto-rows:max-content}
  [data-bq-adventure-sheet="tech"] .mhqb-tsheet .mhqb-tech{min-height:60px}
}

/* 編成: いまの隊員は布帯。候補は1枚の紙の上に並べ、ゲーム本来の顔・属性マークを読む。 */
[data-bq-adventure-sheet="pick"] .mhbq-look-row{
  margin:0 0 8px;padding:4px 6px;gap:6px;box-sizing:border-box;border:0;border-radius:0;
  background:#4b3b2e url('images/ui/beat-quest-battle/battle-party-cloth.png') center / cover;color:#fff1d1
}
[data-bq-adventure-sheet="pick"] .mhbq-look-row b{font-size:14px;line-height:1.3;white-space:normal;color:var(--bqs-ink)}
[data-bq-adventure-sheet="pick"] .mhbq-look-row button{
  min-width:44px;min-height:44px;padding:3px 8px;border:0 solid transparent;border-radius:0;
  background:transparent;border-image:var(--bqs-wood) 24 fill / 12px / 0 stretch;
  color:#fff1d1;font-size:12px;white-space:nowrap
}
[data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]{
  display:grid!important;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;max-width:none;
  border:0;border-bottom:1px solid var(--bqs-line);box-shadow:none;background:transparent
}
[data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]>button{
  min-width:44px;min-height:44px;padding:0 2px;margin:0;box-sizing:border-box;border:0;
  border-bottom:2px solid transparent;border-radius:0!important;box-shadow:none;background:transparent;color:var(--bqs-ink);
  font-size:11px;white-space:nowrap
}
[data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]>button[aria-pressed="true"]{
  border-bottom-color:#715033;background:#d9bb8b
}
[data-bq-adventure-sheet="pick"] .mhbq-pick-h{
  margin:8px 0 4px;color:var(--bqs-muted);font-size:12px;overflow-wrap:anywhere
}
[data-bq-adventure-sheet="pick"] .mh-msheet-bd .mhbq-pick{
  display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 2px
}
[data-bq-adventure-sheet="pick"] .mhbq-pick .mhbq-mem{
  min-width:44px;min-height:44px;padding:6px 3px;border:1px solid transparent!important;
  border-bottom-color:var(--bqs-line)!important;border-radius:0;box-shadow:none;background:transparent;color:var(--bqs-ink)
}
[data-bq-adventure-sheet="pick"] .mhbq-pick .mhbq-mem[aria-pressed="true"]{
  border-color:#765534!important;background:#d9bb8b
}
[data-bq-adventure-sheet="pick"] .mhbq-mem b{
  max-width:100%;white-space:normal;text-align:center;overflow:visible;overflow-wrap:anywhere;font-size:12px
}
[data-bq-adventure-sheet="pick"] .mhbq-mem small{color:var(--bqs-muted);font-size:11px}
[data-bq-adventure-sheet="pick"] .mhbq-art{background:#ddc19b;border-width:1px;border-radius:2px;box-sizing:content-box}
[data-bq-adventure-sheet="pick"] [data-beat-quest-stats] i{color:var(--bqs-muted)!important}
[data-bq-adventure-sheet="pick"] [data-beat-quest-stats] em{color:var(--bqs-ink)!important}
@container bqSheet (max-width:340px){
  [data-bq-adventure-sheet="pick"] [data-beat-quest-pick-el]{grid-template-columns:repeat(4,minmax(0,1fr));row-gap:1px}
}
@container bqSheet (min-width:540px) and (max-height:480px){
  [data-bq-adventure-sheet="pick"] .mh-msheet-box:has(.mhbq-pick){max-width:680px}
  [data-bq-adventure-sheet="pick"] .mh-msheet-bd .mhbq-pick{grid-template-columns:repeat(auto-fit,minmax(100px,1fr))}
}
/* 初めての武器で「パーティに入れてみる」は窓の外枠だけ。中の3体の表示・選択は結果の画面が担当。 */
`;
const BeatQuestGearSheet = ({
  st,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const [part, setPart] = React.useState('weapon');
  const [discard, setDiscard] = React.useState(false);
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const mine = st.loadout && st.loadout[key] || {};
  const ownerOf = uid => {
    const k = Object.keys(st.loadout || {}).find(x => Object.values(st.loadout[x]).includes(uid));
    if (!k || k === key) return '';
    const mm = party.members.find(x => beatQuestMemberKey(x) === k);
    return mm ? mm.name || beatQuestMonName(mm.sp) : 'ほかのマスモン';
  };
  const items = st.gear.items.filter(it => BEAT_QUEST_GEAR_BY_ID[it.base] && BEAT_QUEST_GEAR_BY_ID[it.base].slot === part);
  return React.createElement(ModalSheet, {
    title: "装備",
    onClose: onClose,
    dataProps: {
      'data-bq-adventure-sheet': 'gear'
    }
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS), React.createElement("div", {
    "data-beat-quest-gear-sheet": true,
    className: "mhqb-tsheet"
  }, React.createElement("div", {
    className: "who"
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => setSlot(i)
  }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    m: x
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(x.sp),
    alt: "",
    draggable: false
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), React.createElement("div", {
    className: "who"
  }, BEAT_QUEST_GEAR_SLOTS.map(g => {
    const it = st.gear.items.find(x => x.uid === mine[g.id]);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    return React.createElement("button", {
      key: g.id,
      type: "button",
      "aria-pressed": part === g.id,
      onClick: () => setPart(g.id)
    }, React.createElement("b", null, g.name), React.createElement("b", {
      className: "eq"
    }, b ? b.name : 'なし'));
  })), items.length ? React.createElement("div", {
    className: "mhqb-drops"
  }, items.map(it => {
    const worn = Object.values(st.loadout || {}).some(v => Object.values(v).includes(it.uid));
    return React.createElement(BeatQuestGearCard, {
      key: it.uid,
      base: BEAT_QUEST_GEAR_BY_ID[it.base],
      on: !discard && mine[part] === it.uid,
      owner: ownerOf(it.uid),
      drop: discard && !worn && !it.lock,
      onClick: () => {
        if (discard) {
          if (!worn) void beatQuestDiscardGear(it.uid);
          return;
        }
        void beatQuestEquip(key, part, mine[part] === it.uid ? null : it.uid);
      }
    });
  })) : React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, "この枠の装備はまだ無い。クエストの戦利品で手に入る")), React.createElement("p", {
    className: "cnt"
  }, "持ち物 ", st.gear.items.length, " / ", BEAT_QUEST_GEAR_MAX, React.createElement("small", null, discard ? '押すと捨てる(付けている物は捨てない)' : '')), React.createElement(PlateButton, {
    thin: true,
    tone: discard ? 'danger' : undefined,
    "data-beat-quest-discard": true,
    onClick: () => setDiscard(!discard)
  }, discard ? '捨てるのをやめる' : '捨てる物を選ぶ')));
};
const BEAT_QUEST_RANK_NO_DEPTH = true;
const BeatQuestRankSheet = ({
  st,
  onClose
}) => {
  const [tab, setTab] = React.useState('boss');
  const [rows, setRows] = React.useState(undefined);
  const week = beatQuestWeekKey();
  React.useEffect(() => {
    let alive = true;
    setRows(undefined);
    beatQuestRankFetch(tab, tab === 'boss' ? week : 'all').then(r => {
      if (alive) setRows(r);
    });
    return () => {
      alive = false;
    };
  }, [tab]);
  const boss = beatQuestTurnWeeklyBoss();
  const unit = tab === 'depth' ? '階' : '';
  return React.createElement(ModalSheet, {
    title: "ランキング",
    onClose: onClose,
    dataProps: {
      'data-bq-adventure-sheet': 'rank'
    }
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS), React.createElement("div", {
    "data-beat-quest-rank": true,
    className: "mhqb-tsheet"
  }, BEAT_QUEST_RANK_NO_DEPTH ? null : React.createElement("div", {
    className: "who two",
    "data-beat-quest-rank-tabs": true
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": tab === 'boss',
    onClick: () => setTab('boss')
  }, React.createElement("b", null, "今週のボス")), React.createElement("button", {
    type: "button",
    "aria-pressed": tab === 'depth',
    onClick: () => setTab('depth')
  }, React.createElement("b", null, "深層"))), React.createElement("div", {
    className: "rank-h"
  }, React.createElement("b", null, tab === 'boss' ? `${boss.name}へのダメージ` : '深層の最深到達階'), React.createElement("small", null, tab === 'boss' ? `4ターンの合計 × 段の倍率・自己ベスト ${(st.rank && st.rank.week === week ? st.rank.best : 0).toLocaleString()}` : '装備とマスモンを育てて潜る')), rows === undefined ? React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, "読み込み中")) : !rows || !rows.length ? React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, tab === 'depth' ? '深層はまだ開いていない' : 'まだ記録が無い')) : React.createElement("ol", {
    className: "mhqb-rank"
  }, rows.map((r, k) => React.createElement("li", {
    key: k
  }, React.createElement("b", {
    className: "pl"
  }, r.place), React.createElement("span", {
    className: "nm"
  }, r.user_name || '名無し'), React.createElement("span", {
    className: "faces"
  }, (Array.isArray(r.party) ? r.party : []).slice(0, 3).map((sp, q) => React.createElement("img", {
    key: q,
    src: beatQuestFaceSrc(sp),
    alt: "",
    draggable: false
  }))), React.createElement("b", {
    className: "sc"
  }, Number(r.score || 0).toLocaleString(), unit)))), !beatQuestRankOn() ? React.createElement("p", {
    className: "cnt"
  }, React.createElement("small", null, "公開の前なので、記録はまだ送らない")) : null));
};
const beatQuestHabitText = habit => ({
  sure: 'GREAT や GOOD でも成績が落ちにくい',
  crit: `クリティカルが出やすく(クリ率 +${BEAT_QUEST_CRIT.habitRate}%)、当たると${Math.round((BEAT_QUEST_CRIT.mul + BEAT_QUEST_CRIT.habitDmg) * 100) / 100}倍`,
  heavy: 'ダメージが1.2倍',
  drain: 'すべる音とジグザグの多い譜面',
  eco: '使うガッツが半分'
})[habit] || '';
const beatQuestGutsText = () => `使うと減り、ターンごとに${BEAT_QUEST_GUTS_REGEN}戻る`;
const BEAT_QUEST_RANK_TEXT = Object.freeze(['', 'うまく叩けなくても強い', 'うまく叩けなくても強め', '成績で強さが変わる', 'うまく叩くほど強い', 'うまく叩かないと弱い']);
const beatQuestFxRarityName = t => ({
  N: 'ふつう',
  U: 'レア',
  R: 'エピック',
  L: '伝説'
})[t && t.rarity] || 'ふつう';
const beatQuestFxNumText = e => `${e.id === 'elWeak' ? Math.floor(e.v) : Math.round(e.v)}${e.u}`;
const BeatQuestFxChips = ({
  fx
}) => React.createElement("span", {
  className: "mhqb-fxs"
}, fx.map(e => React.createElement("i", {
  key: e.id,
  className: `mhqb-fxc${e.side === 'foe' ? ' foe' : ''}`
}, e.s)));
const BeatQuestTechInfo = ({
  t,
  sp,
  lv,
  on,
  full,
  onToggle
}) => {
  const sel = on.includes(t.id),
    stars = beatQuestTechStars(t),
    rank = beatQuestTechRank(t);
  const fx = beatQuestTechEffects(t, {
    sp
  });
  const label = sel ? on.length > 1 ? '外す' : '最後の1つ' : full ? '外してから付ける' : '付ける';
  return React.createElement("div", {
    "data-beat-quest-tech-info": true,
    className: "info"
  }, React.createElement("p", {
    className: "nm"
  }, React.createElement("b", null, t.name), React.createElement("i", null, "ランク", rank)), React.createElement("dl", null, React.createElement("dt", null, "威力"), React.createElement("dd", null, React.createElement("b", {
    className: "num"
  }, t.power)), React.createElement("dt", null, "型"), React.createElement("dd", null, React.createElement("b", null, BEAT_QUEST_HABIT_NAME[t.habit] || '—'), beatQuestHabitText(t.habit)), React.createElement("dt", null, "ガッツ"), React.createElement("dd", null, React.createElement("b", {
    className: "num"
  }, beatQuestTechCost(t)), beatQuestGutsText()), fx.map((e, k) => React.createElement(React.Fragment, {
    key: e.id
  }, React.createElement("dt", null, k === 0 ? `効果${t.from === 'weapon' ? `(${beatQuestFxRarityName(t)})` : ''}` : ''), React.createElement("dd", null, React.createElement("i", {
    className: `mhqb-fxc${e.side === 'foe' ? ' foe' : ''}`
  }, e.s), React.createElement("b", {
    className: "num"
  }, beatQuestFxNumText(e)), e.turns ? `${e.turns}ラウンド・` : '', e.text))), React.createElement("dt", null, "熟練"), React.createElement("dd", null, t.from === 'weapon' ? React.createElement(React.Fragment, null, React.createElement("b", {
    className: "dots"
  }, '●'.repeat(fx.length ? fx[0].mastery : 0), '○'.repeat(5 - (fx.length ? fx[0].mastery : 0))), "うまく叩くと効果が強くなる") : React.createElement(React.Fragment, null, React.createElement("b", null, "—"), "武器のわざだけ強くなる")), React.createElement("dt", null, "ランク", rank), React.createElement("dd", null, BEAT_QUEST_RANK_TEXT[rank] || '')), React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-tech-toggle": true,
    disabled: sel && on.length <= 1 || !sel && full,
    onClick: () => onToggle(t)
  }, label));
};
const BeatQuestTechSheet = ({
  party,
  equip = null,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp, m.aw).lv;
  const key = beatQuestMemberKey(m);
  const wt = equip && typeof beatQuestMemberWeaponTechs === 'function' ? beatQuestMemberWeaponTechs(equip, key, m.sp, lv) : [];
  const lo = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key], wt);
  const on = lo.map(t => t.id);
  const autoIds = new Set(lo.filter(t => t.auto).map(t => t.id));
  const lost = beatQuestLostTechs(m.sp, lv, party.techs && party.techs[key], wt);
  const all = [...beatQuestLearnedTechs(m.sp, lv, wt)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  const saveIds = list => beatQuestTechSaveIds(m.sp, lv, party.techs && party.techs[key], wt, list);
  const save = list => {
    const ids = saveIds(list);
    if (ids) void beatQuestSetTechs(key, ids);
  };
  const [focusId, setFocusId] = React.useState(null);
  const focus = all.find(t => t.id === focusId) || all.find(t => on.includes(t.id)) || all[0];
  const stored = saveIds(on);
  const full = on.length >= BEAT_QUEST_TECH_MAX || !stored || stored.length >= BEAT_QUEST_TECH_MAX;
  const toggle = t => {
    if (on.includes(t.id)) {
      if (on.length > 1) void save(on.filter(x => x !== t.id));
      return;
    }
    if (!full) void save([...on, t.id]);
  };
  return React.createElement(ModalSheet, {
    title: "技セット",
    onClose: onClose,
    dataProps: {
      'data-bq-adventure-sheet': 'tech'
    }
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_ADVENTURE_SHEET_CSS), React.createElement("div", {
    "data-beat-quest-tech-sheet": true,
    className: "mhqb-tsheet tech"
  }, React.createElement("div", {
    className: "who"
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => {
      setSlot(i);
      setFocusId(null);
    }
  }, typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
    m: x
  }) : React.createElement("img", {
    src: beatQuestFaceSrc(x.sp),
    alt: "",
    draggable: false
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), focus ? React.createElement(BeatQuestTechInfo, {
    t: focus,
    sp: m.sp,
    lv: lv,
    on: on,
    full: full,
    onToggle: toggle
  }) : null, React.createElement("p", {
    className: "cnt"
  }, React.createElement("span", null, "付けた技 ", on.length, " / ", BEAT_QUEST_TECH_MAX), stored && stored.length > on.length ? React.createElement("small", null, "同名で非表示 ", stored.length - on.length, "枠") : null), React.createElement("div", {
    className: "mhqb-techs"
  }, all.map(t => {
    const sel = on.includes(t.id);
    return React.createElement("button", {
      key: t.id,
      type: "button",
      className: `mhqb-tech${focus && focus.id === t.id ? ' look' : ''}`,
      "aria-pressed": sel,
      onClick: () => setFocusId(t.id)
    }, React.createElement("b", null, t.name, t.from === 'weapon' ? React.createElement("em", {
      className: "wp"
    }, t.sub ? 'サブ' : '武器') : null, autoIds.has(t.id) ? React.createElement("em", {
      className: "wp auto"
    }, "自動") : null), React.createElement("small", null, React.createElement("i", null, `ランク${beatQuestTechRank(t)}`), React.createElement("span", null, "威力 ", t.power), React.createElement("span", {
      className: "gt"
    }, "ガッツ ", beatQuestTechCost(t))), React.createElement(BeatQuestFxChips, {
      fx: beatQuestTechEffects(t, {
        sp: m.sp
      })
    }));
  }), lost.map(t => React.createElement("button", {
    key: `lost-${t.id}`,
    type: "button",
    className: "mhqb-tech lost",
    disabled: true
  }, React.createElement("b", null, t.name, React.createElement("em", {
    className: "wp lost"
  }, "使えない")), React.createElement("small", null, React.createElement("i", null, `ランク${beatQuestTechRank(t)}`), React.createElement("span", null, "武器から覚えるわざ")))))));
};
const beatQuestBattleLogText = (l, b, linkPrevious = false) => {
  const burn = l.burn ? `・火傷 ${l.burn}` : '';
  if (l.k === 'rest') {
    const m = b.members[l.i];
    return `${m ? m.name || beatQuestMonName(m.sp) : '味方'}はガッツをためた(+${l.v})`;
  }
  if (l.k === 'idle') return `何もしない → 全員のライフ +${l.v}・ガッツ +${l.g}`;
  if (l.k === 'heal') {
    const main = beatQuestSupportLogText(l);
    const damage = !linkPrevious && l.dmg > 0 ? `・${l.dmg.toLocaleString()} ダメージ` : '';
    return `「${l.tech}」 成績 ${l.rate}% → ${main}${damage}${beatQuestFxLogText(l)}${burn}`;
  }
  if (l.k === 'ally') return `${l.crit ? l.superCrit ? 'スーパークリティカル! ' : 'クリティカル! ' : ''}「${l.tech}」 成績 ${l.rate}% → ${l.v.toLocaleString()} ダメージ${beatQuestFxLogText(l)}${l.streak ? `・連打 ${l.streak}` : ''}${burn}`;
  if (l.pre) return `${linkPrevious ? `${beatQuestPreLogText(b.log)}・` : ''}防御せずに「${l.tech}」で ${l.v} ダメージを受けた${linkPrevious ? '' : burn}`;
  return `${l.drained ? '弱った' : ''}「${l.tech}」を ${l.rate}% 防いだ → ${l.v} ダメージを受けた${burn}`;
};
const BeatQuestBattleNotes = ({
  info,
  b,
  onClose
}) => {
  const log = info.kind === 'log';
  const body = React.useRef(null),
    close = React.useRef(null);
  React.useLayoutEffect(() => {
    if (log && body.current) body.current.scrollTop = body.current.scrollHeight;
    if (close.current) close.current.focus({
      preventScroll: true
    });
  }, [log]);
  const keydown = e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const next = e.target === close.current ? body.current : close.current;
      if (next) next.focus();
    }
  };
  return React.createElement("div", {
    className: "bqv-notes-dimmer",
    "data-bq-notes-sheet": true,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": log ? '戦いの記録' : '効果',
    onKeyDown: keydown,
    onPointerDown: e => {
      if (e.target === e.currentTarget) e.preventDefault();
    }
  }, React.createElement("section", {
    className: "bqv-notes-sheet"
  }, React.createElement("header", null, React.createElement("h3", null, log ? '戦いの記録' : '効果'), React.createElement("button", {
    ref: close,
    type: "button",
    "data-mh-back": true,
    className: "bqv-notes-btn",
    onClick: onClose
  }, "閉じる")), React.createElement("div", {
    ref: body,
    className: "bqv-notes-body",
    tabIndex: 0,
    role: "region",
    "aria-label": log ? 'この戦いの記録を読む' : '効果の説明を読む'
  }, log ? b.log.length ? React.createElement("ol", null, b.log.map((l, i) => React.createElement("li", {
    key: i
  }, beatQuestBattleLogText(l, b)))) : React.createElement("p", null, "まだ記録はありません。") : React.createElement(BeatQuestBattleEffect, {
    info: info,
    b: b
  }))));
};
const BeatQuestBattleEffect = ({
  info,
  b
}) => {
  const {
    mode,
    t,
    m,
    fp,
    pred
  } = info;
  const sup = t && m ? beatQuestSupportOf(t) : '';
  const fx = t && m ? beatQuestTechEffects(t, {
    sp: m.sp
  }).filter(e => (!sup || !['crit', 'pierce', 'multi'].includes(e.id)) && (mode !== 'support' || e.id !== 'drain')) : [];
  const allyName = x => x.name || beatQuestMonName(x.sp);
  const support = BEAT_QUEST_SUPPORT;
  const pct = x => `${Math.round(x * 100)}%`;
  const isBoss = beatQuestFoeIsBoss(b.foe);
  const R = BEAT_QUEST_FX_RULE;
  const side = info.mode === 'support' ? '敵の攻撃は防御せずに受ける' : '';
  const supportRows = {
    heal: ['ライフ回復', `生きている味方のライフをそれぞれ最大${pct(support.heal)}回復`],
    guts: ['ガッツ回復', `生きている味方のガッツをそれぞれ最大${support.guts}回復`],
    mend: ['ライフとガッツの回復', `生きている味方のライフをそれぞれ最大${pct(support.mend.heal)}、ガッツを最大${support.mend.guts}回復`],
    cheer: ['攻撃アップ', `生きている味方それぞれの次の攻撃が最大${pct(support.cheer)}強くなる`],
    guard: ['防御アップ', `次に受ける攻撃に対して防御が最大${1 + support.guard}倍`],
    wind: ['素早さアップ', `生きている味方の素早さが最大${support.wind}上がる・${BEAT_QUEST_TECH_FX.first.turns}ラウンド`]
  };
  if (!m) return mode === 'guard' ? React.createElement(React.Fragment, null, React.createElement("p", {
    className: "nm"
  }, "防御"), React.createElement("p", null, "この攻撃を叩いた成績に応じて防ぐ。"), fp ? React.createElement("p", null, fp.target === 'all' ? '生きている味方全員' : b.members[fp.aim] ? allyName(b.members[fp.aim]) : '味方', "が対象。ダメージの目安：", fp.lo, "（成績85%）／", fp.v, "（防御なし）", fp.target === 'all' ? '・1体あたりの平均' : '', "。") : null) : React.createElement(React.Fragment, null, React.createElement("p", {
    className: "nm"
  }, "何もしない"), React.createElement("p", null, "このターンに、生きている味方のライフとガッツを最大値の", pct(BEAT_QUEST_IDLE.hp), "と", pct(BEAT_QUEST_IDLE.guts), "ずつ回復。敵の攻撃は防御せずに受ける。"));
  if (!t) return React.createElement(React.Fragment, null, React.createElement("p", {
    className: "nm"
  }, "ガッツをためる"), React.createElement("p", null, "このターンは攻撃せず、", allyName(m), "のガッツを最大", BEAT_QUEST_GUTS_REST, "回復。"));
  const replaced = !sup && mode === 'ally' && m.fx && m.fx.healer;
  return React.createElement(React.Fragment, null, React.createElement("p", {
    className: "nm"
  }, t.name), React.createElement("p", null, allyName(m), "・ガッツ ", beatQuestTechCost(t)), side ? React.createElement("p", null, side, "。") : null, sup && supportRows[sup] ? React.createElement("p", null, React.createElement("b", null, supportRows[sup][0], "："), supportRows[sup][1], "。回復量や強さは成績で変わる。", mode === 'ally' ? ' 攻める番では敵にもダメージ。' : '') : replaced ? React.createElement("p", null, "「癒しの花」により、攻撃の代わりに生きている味方のライフが回復。技の追加効果は発生しない。") : React.createElement("p", null, "対象：", b.foe.name, "。", pred && !pred.heal ? `ダメージ予測 ${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}（成績85%以上）。` : ''), !sup && !replaced && beatQuestHabitText(t.habit) ? React.createElement("p", null, React.createElement("b", null, "技の型：", BEAT_QUEST_HABIT_NAME[t.habit] || 'なし', "。"), " ", beatQuestHabitText(t.habit), "。") : null, !replaced && fx.length ? React.createElement(React.Fragment, null, React.createElement("p", null, React.createElement("b", null, "追加効果"), "：成績", pct(R.at), "以上で発生。続く長さは下の説明。"), React.createElement("ul", null, fx.map(e => {
    const weak = e.id === 'elWeak',
      bossEffect = e.side === 'foe' && isBoss;
    const value = bossEffect && !weak ? Math.round(e.v * R.bossMul * 10) / 10 : e.v;
    const rawTurns = weak ? Math.floor(value) : e.turns;
    const span = n => bossEffect ? Math.max(1, n - R.bossCut) : n;
    const turns = rawTurns ? span(rawTurns) : 0,
      long = rawTurns ? span(rawTurns + 1) : 0;
    const unit = BEAT_QUEST_FX_BY_FOE_TURN.includes(e.id) ? '回の敵の行動' : 'ラウンド';
    const target = e.side === 'foe' ? b.foe.name : e.side === 'ally' || e.id === 'first' && t.role === 'wind' ? '生きている味方全員' : allyName(m);
    if (e.id === 'slow' && bossEffect) return React.createElement("li", {
      key: e.id
    }, React.createElement("b", null, e.name, "：このボスには効かない"), React.createElement("span", null, "ボスの素早さと行動順は変わらない。"));
    const desc = e.id === 'para' && bossEffect ? '敵の攻撃が弱まる（行動の順は変わらない）' : e.text.replace(/体力/g, 'ライフ');
    return React.createElement("li", {
      key: e.id
    }, React.createElement("b", null, e.name, "：", !weak ? `${value}${e.u}` : '相性1段', turns ? `・${turns}${unit}` : '・その場のみ'), React.createElement("span", null, "対象：", target, "。", desc, "。", long > turns ? ` 成績${pct(R.longAt)}以上では${long}${unit}。` : ''));
  })), fx.some(e => (e.turns || e.id === 'elWeak') && !BEAT_QUEST_FX_BY_FOE_TURN.includes(e.id) && !(isBoss && e.id === 'slow')) ? React.createElement("p", null, "1ラウンドは全員の番がひと回りするまで。") : null) : !replaced ? React.createElement("p", null, "追加効果なし。") : null);
};
const BeatQuestBattle = ({
  st,
  onBack,
  onPlay
}) => {
  const b = st.battle;
  const boss0 = BEAT_QUEST_TURN_BOSSES.find(x => x.id === b.bossId) || beatQuestTurnWeeklyBoss();
  const boss = {
    ...boss0,
    songId: b.songId || boss0.songId
  };
  const run = b.run || null;
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(0);
  const [note, setNote] = React.useState(null);
  const boardRef = React.useRef(null),
    openerRef = React.useRef(null),
    wasOpenRef = React.useRef(false);
  const [gPick, setGPick] = React.useState('guard');
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = m => Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  const canUse = (m, t) => !!t && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map(id => beatQuestTechById(mem0.sp, id, mem0)).filter(Boolean) : [];
    const isAtk = t => (typeof beatQuestTechSort === 'function' ? beatQuestTechSort(t) : 'atk') === 'atk';
    const ka = list.findIndex(t => isAtk(t) && canUse(mem0, t));
    const k = ka >= 0 ? ka : list.findIndex(t => canUse(mem0, t));
    setPick(k >= 0 ? k : list.length);
    setGPick('guard');
  }, [now && now.who, now && now.i, b.round, b.log.length]);
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES.find(d => d.id === diffId) : null;
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const play = (tech, foe, actI = null) => {
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained), !!(b.run && (b.run.story || b.run.train)));
    if (!ts || !difficulty) return;
    const who = foe ? b.foe : b.members[actI !== null ? actI : now.i];
    const label = foe ? `${b.foe.name}の「${tech.name}」 叩いて防ぐ` : actI !== null ? `${nameOf(who)}の「${tech.name}」` : `${nameOf(who)}の「${tech.name}」 叩いて攻撃`;
    const n = ts.chart && Array.isArray(ts.chart.notes) ? ts.chart.notes.length : 0;
    let unit = 0;
    if (!foe && actI === null) {
      const l = beatQuestTry(b, 'ally', now.i, {
        rate: 1,
        base: 0,
        crit: false,
        marv: 0,
        full: false
      }, tech.id);
      if (l && l.k === 'ally') unit = l.v / 1.5 / Math.max(1, n);
    }
    const firstAt = n ? Math.min(...ts.chart.notes.map(x => Number(x.timeMs) || 0)) : 0;
    const quest = {
      turn: true,
      atMs: ts.atMs,
      firstAt,
      beatMs: ts.chart.section ? ts.chart.section.beatMs : 0,
      techId: foe ? null : tech.id,
      ...(actI !== null ? {
        act: {
          i: actI,
          techId: tech.id
        },
        techId: null
      } : {}),
      techName: tech.name,
      habit: tech.habit || '',
      stars: beatQuestTechStars(tech),
      unit,
      label,
      foe: !!foe,
      face: beatQuestFaceSrc(who.sp),
      ep: b.run && !b.run.ended ? Number(b.run.story) || 0 : 0,
      cost: foe ? 0 : beatQuestTechCost(tech),
      sup: !foe && (actI !== null || !!beatQuestSupportOf(tech))
    };
    beatQuestTurnLiveStart(quest, b.log.length);
    onPlay(ts.song, difficulty, {
      damageScale: 1,
      quest
    });
  };
  const back = () => {
    beatQuestCarryStop();
    void beatQuestTurnClose();
    onBack();
  };
  const mem = now && now.who === 'ally' ? b.members[now.i] : null;
  const full = !!(st.gear && st.gear.items.length >= BEAT_QUEST_GEAR_MAX);
  const wFull = !st.wok || !!(st.weapons && Array.isArray(st.weapons.items) && st.weapons.items.length >= BEAT_QUEST_WEAPON_BAG_MAX);
  const [gearOpen, setGearOpen] = React.useState(false);
  const techs = mem ? mem.techs.map(id => beatQuestTechById(mem.sp, id, mem)).filter(Boolean) : [];
  const restK = techs.length,
    resting = !!mem && pick === restK,
    picked = mem && !resting ? techs[pick] || null : null;
  const pred = mem && picked ? beatQuestPredictAlly(b, now.i, picked) : null;
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  const fp = foeTech ? beatQuestPredictFoe(b) : null;
  const gActs = foeTech ? beatQuestGuardActs(b) : [];
  const gAct = gPick !== 'guard' && gPick !== 'idle' ? gActs.find(({
    i,
    t
  }) => `${i}:${t.id}` === gPick) || null : null;
  const sceneKey = beatQuestSceneKey(b);
  const sceneLog = b.log.length ? b.log[b.log.length - 1] : null;
  const sceneWant = !!(sceneLog && sceneLog.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== sceneKey);
  const [scene, setScene] = React.useState(sceneWant);
  const [total, setTotal] = React.useState(false);
  React.useEffect(() => {
    if (typeof beatQuestBakeArt !== 'function') return;
    b.members.forEach(m => {
      if (m && Array.isArray(m.colors) && m.colors.some(Boolean)) beatQuestBakeArt('body', m.sp, m.colors, 280).catch(() => {});
    });
  }, [b.members.map(m => m.sp).join('|')]);
  React.useEffect(() => beatQuestWarmPlay(), []);
  React.useEffect(() => {
    const sprite = new Image();
    sprite.src = 'images/ui/beat-quest-fx/painted-strike.webp';
    const rainbow = b.run && (b.run.story || b.run.train) ? ['images/ui/beat-quest-fx/crit-rainbow-impact.webp', 'images/ui/beat-quest-fx/crit-rainbow-brush.webp', 'images/ui/beat-quest-fx/crit-rainbow-star.webp'].map(src => {
      const im = new Image();
      im.src = src;
      return im;
    }) : [];
    return () => {
      sprite.removeAttribute('src');
      rainbow.forEach(im => im.removeAttribute('src'));
    };
  }, []);
  const [entering, setEntering] = React.useState(false);
  React.useEffect(() => {
    if (!entering) return undefined;
    const t = setTimeout(() => setEntering(false), 400);
    return () => clearTimeout(t);
  }, [entering]);
  React.useEffect(() => {
    if (sceneWant) setScene(true);
  }, [sceneKey]);
  const sceneDone = () => {
    BEAT_QUEST_SCENE_SEEN.key = sceneKey;
    setScene(false);
    if (b.over && b.run && b.run.ended) {
      BEAT_QUEST_TURN_LIVE.back = false;
      if (typeof BEAT_QUEST_SCENE_SEEN.onEnd === 'function') BEAT_QUEST_SCENE_SEEN.onEnd();
      return;
    }
    setTotal(true);
    if (BEAT_QUEST_TURN_LIVE.back) {
      BEAT_QUEST_TURN_LIVE.back = false;
      setEntering(true);
    }
  };
  const notesReady = !!(now && !b.over && !sceneWant && !scene && !total);
  const noteToken = `${sceneKey}|${b.round}|${now ? now.who + ':' + now.i : ''}`;
  const opened = notesReady && note && note.token === noteToken ? note : null;
  React.useLayoutEffect(() => {
    if (boardRef.current) boardRef.current.inert = !!opened;
    if (!opened && wasOpenRef.current && openerRef.current && openerRef.current.isConnected) openerRef.current.focus({
      preventScroll: true
    });
    wasOpenRef.current = !!opened;
  }, [opened]);
  const showNote = (e, info) => {
    if (!notesReady || opened) return;
    openerRef.current = e.currentTarget;
    setNote({
      ...info,
      token: noteToken
    });
  };
  const logKnob = notesReady ? React.createElement("button", {
    type: "button",
    className: "bqv-notes-btn",
    "data-bq-battle-history": true,
    "aria-haspopup": "dialog",
    onClick: e => showNote(e, {
      kind: 'log'
    })
  }, "戦いの記録") : null;
  const effectKnob = info => notesReady ? React.createElement("button", {
    type: "button",
    className: "bqv-notes-btn",
    "data-bq-battle-effect": true,
    "aria-haspopup": "dialog",
    onClick: e => showNote(e, {
      kind: 'effect',
      ...info
    })
  }, "効果") : null;
  const panel = React.createElement("div", {
    className: "bqv-panel"
  }, b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱が開いた' : ''}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ターン)` : `パーティが倒れた(${run.step + 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, full ? `持ち物がいっぱい(${BEAT_QUEST_GEAR_MAX})。捨ててから受け取る` : '戦利品を1つ選ぶ'), React.createElement("div", {
    "data-beat-quest-drops": true,
    className: "mhqb-drops"
  }, run.drop.map(id => beatQuestIsWeaponDrop(id) ? React.createElement(BeatQuestWeaponDropCard, {
    key: id,
    id: id,
    fresh: beatQuestWeaponFresh(st, id),
    off: wFull,
    onClick: () => {
      if (!wFull) void beatQuestTakeDrop(id);
    }
  }) : React.createElement(BeatQuestGearCard, {
    key: id,
    five: true,
    base: BEAT_QUEST_GEAR_BY_ID[id],
    off: full,
    onClick: () => {
      if (!full) void beatQuestTakeDrop(id);
    }
  }))), full ? React.createElement("div", {
    className: "mhqb-acts"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-drop-skip": true,
    onClick: () => {
      void beatQuestSkipDrop();
    }
  }, "受け取らない"), React.createElement(PlateButton, {
    "data-beat-quest-drop-gear": true,
    onClick: () => setGearOpen(true)
  }, "捨てる物を選ぶ ▶")) : null) : b.over && run?.nextPhase ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, run.nextPhase === 1 ? 'ムー「消えるな……！」' : 'ムー「……止まれっ……！」'), React.createElement("p", {
    className: "mhqb-num"
  }, run.nextPhase === 1 ? 'みゅあ「むー♪ ……聞こえる？」' : 'みゅあ「お父さん、こっちだよ。」'), React.createElement(PlateButton, {
    "data-beat-quest-next": true,
    onClick: () => {
      void beatQuestRunAdvance();
    }
  }, "立ち向かう ▶")) : b.over && run && !run.ended ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.foe.name, " 撃破!"), React.createElement("p", {
    className: "mhqb-num"
  }, run.dropTaken && beatQuestDropName(run.dropTaken) ? `${beatQuestDropName(run.dropTaken)}を手に入れた・` : '', "経験値 +", run.gained, "・次の戦いの前にライフが少し戻る"), React.createElement(PlateButton, {
    "data-beat-quest-next": true,
    onClick: () => {
      void beatQuestRunAdvance();
    }
  }, "次の戦いへ ▶")) : b.over ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破! ${run && run.train ? '修行完了' : 'クエストクリア'}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ターン)` : `パーティが倒れた(${run ? run.step + 1 : 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, run && run.dropTaken && beatQuestDropName(run.dropTaken) ? `${beatQuestDropName(run.dropTaken)}を手に入れた・` : '', run && run.train ? '' : `ボスへのダメージ ${(st.last ? st.last.dealt : b.dealt).toLocaleString()}${st.last && st.last.newBest ? '(今週の最大を更新)' : ''}・`, "経験値 +", st.last ? st.last.exp : 0, st.last && st.last.soul ? `・覚醒の魂 +1(今週 ${st.last.soul}/${BEAT_QUEST_AWAKE_WEEKLY.soul})` : ''), React.createElement(PlateButton, {
    "data-beat-quest-close": true,
    onClick: () => {
      beatQuestCarryStop();
      void beatQuestTurnClose();
    }
  }, "戻る")) : mem ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "head bqv-noted-head"
  }, React.createElement("div", null, React.createElement("h3", null, nameOf(mem), "の行動"), React.createElement("small", null, "ガッツ ", gutsOf(mem))), logKnob), React.createElement("div", {
    "data-beat-quest-techs": true,
    className: "bqv-techs"
  }, techs.map((t, k) => React.createElement("button", {
    key: t.id,
    type: "button",
    className: "bqv-tech",
    "aria-pressed": pick === k,
    disabled: !canUse(mem, t),
    onClick: () => setPick(k)
  }, React.createElement("b", null, React.createElement("svg", {
    viewBox: "0 0 32 32",
    "aria-hidden": "true",
    focusable: "false"
  }, BEAT_QUEST_ACT_ICON[beatQuestActTone(t)]), React.createElement("em", null, t.name), React.createElement("i", null, `ランク${beatQuestTechRank(t)}`)), React.createElement("small", null, "威力 ", t.power, React.createElement("span", {
    className: "hb"
  }, "・", BEAT_QUEST_HABIT_NAME[t.habit] || ''), "・", React.createElement("em", null, "ガッツ ", beatQuestTechCost(t)), React.createElement("span", {
    className: "fl"
  }, React.createElement(BeatQuestFlames, {
    n: beatQuestHateFlames(mem.sp, t),
    size: 9
  }))), React.createElement(BeatQuestFxChips, {
    fx: beatQuestTechEffects(t, {
      sp: mem.sp
    })
  }), React.createElement("small", {
    className: "ds"
  }, beatQuestHabitText(t.habit)))), React.createElement("button", {
    type: "button",
    "data-beat-quest-rest-pick": true,
    className: "bqv-tech rest",
    "aria-pressed": resting,
    onClick: () => setPick(restK)
  }, React.createElement("b", null, React.createElement("em", null, "ガッツをためる")), React.createElement("small", null, "ガッツ +", BEAT_QUEST_GUTS_REST, "・", React.createElement("em", null, "演奏なし")), React.createElement("small", {
    className: "ds"
  }, "このターンは攻撃しない"))), React.createElement("div", {
    className: "bqv-options"
  }, resting || picked ? effectKnob({
    mode: 'ally',
    t: picked,
    m: mem,
    pred
  }) : null, resting ? React.createElement(PlateButton, {
    "data-beat-quest-rest": true,
    onClick: () => {
      void beatQuestTurnRest();
    }
  }, "ガッツをためる +", BEAT_QUEST_GUTS_REST, " ▶") : picked && canUse(mem, picked) ? React.createElement(BeatQuestActButton, {
    "data-beat-quest-attack": true,
    tone: beatQuestActTone(picked),
    label: picked.name,
    onClick: () => play(picked, false)
  }) : React.createElement(PlateButton, {
    "data-beat-quest-attack": true,
    disabled: true
  }, "技を選ぶ"))) : foeTech ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "head bqv-noted-head"
  }, foeTech.chartId && foeTech.id.startsWith('bq-story-') ? React.createElement("div", {
    className: "bqv-original-foe-head"
  }, React.createElement("h3", {
    title: b.foe.name + 'の「' + foeTech.name + '」'
  }, React.createElement("span", {
    className: "bqv-original-actor"
  }, b.foe.name, "の"), React.createElement("span", {
    className: "bqv-original-move"
  }, "「", foeTech.name, "」"))) : React.createElement("div", null, React.createElement("h3", null, b.foe.name, "の「", foeTech.name, "」")), logKnob), React.createElement("p", {
    className: "warn"
  }, fp ? `${fp.target === 'all' ? '全員' : nameOf(b.members[fp.aim])}に −${fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v}${fp.target === 'all' ? 'ずつ' : ''}` : '', "・", gPick === 'guard' ? `叩いた成績で防ぐ${b.foe.drained ? '(弱って短い)' : ''}` : '防御しない'), React.createElement("div", {
    "data-beat-quest-guard-acts": true,
    className: "bqv-techs"
  }, React.createElement("button", {
    type: "button",
    "data-beat-quest-guard-pick": true,
    className: "bqv-tech",
    "aria-pressed": gPick === 'guard',
    onClick: () => setGPick('guard')
  }, React.createElement("b", null, React.createElement("em", null, "防御")), React.createElement("small", null, "叩いた成績で防ぐ"), React.createElement("small", {
    className: "ds"
  }, "受けるダメージが減る")), gActs.map(({
    i,
    t
  }) => React.createElement("button", {
    key: `${i}:${t.id}`,
    type: "button",
    "data-beat-quest-guard-tech": t.id,
    className: "bqv-tech",
    "aria-pressed": gPick === `${i}:${t.id}`,
    onClick: () => setGPick(`${i}:${t.id}`)
  }, React.createElement("b", null, React.createElement("em", null, t.name), React.createElement("i", null, `ランク${beatQuestTechRank(t)}`)), React.createElement("small", null, nameOf(b.members[i]), "・", React.createElement("em", null, "ガッツ ", beatQuestTechCost(t))), React.createElement("small", {
    className: "ds"
  }, BEAT_QUEST_SUPPORT_TEXT[beatQuestSupportOf(t)] || ''))), React.createElement("button", {
    type: "button",
    "data-beat-quest-idle-pick": true,
    className: "bqv-tech rest",
    "aria-pressed": gPick === 'idle',
    onClick: () => setGPick('idle')
  }, React.createElement("b", null, React.createElement("em", null, "何もしない")), React.createElement("small", null, React.createElement("em", null, "演奏なし")), React.createElement("small", {
    className: "ds"
  }, "全員のライフとガッツ +10%"))), React.createElement("div", {
    className: "bqv-options"
  }, effectKnob(gPick === 'idle' ? {
    mode: 'idle'
  } : gAct ? {
    mode: 'support',
    t: gAct.t,
    m: b.members[gAct.i]
  } : {
    mode: 'guard',
    fp
  }), gPick === 'idle' ? React.createElement(PlateButton, {
    "data-beat-quest-idle": true,
    onClick: () => {
      void beatQuestTurnIdle();
    }
  }, "何もしない") : gAct ? React.createElement(BeatQuestActButton, {
    "data-beat-quest-guard-act": true,
    tone: beatQuestActTone(gAct.t),
    label: gAct.t.name,
    onClick: () => play(gAct.t, false, gAct.i)
  }) : React.createElement(BeatQuestActButton, {
    "data-beat-quest-guard": true,
    tone: "def",
    label: "防御",
    onClick: () => play(foeTech, true)
  }))) : null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest": true,
    "data-beat-quest-battle": true,
    className: `mhbq bqv-camp${entering ? ' bqv-entering' : ''}`
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS + BEAT_QUEST_CAMP_CSS), React.createElement("div", {
    className: "bqv-battle-lock",
    ref: boardRef
  }, React.createElement("div", {
    className: "bqv-mast"
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: back,
    backLabel: "ビートクエストへ",
    compact: true,
    right: typeof beatQuestHeadRight === 'function' ? beatQuestHeadRight() : null
  })), React.createElement(BeatQuestBattleView, {
    b: b,
    pred: pred,
    panel: panel,
    cuePaused: sceneWant || scene || !!(total && sceneLog && sceneLog.k !== 'rest')
  })), opened ? React.createElement(BeatQuestBattleNotes, {
    info: opened,
    b: b,
    onClose: () => setNote(null)
  }) : null, scene && sceneLog ? React.createElement(BeatQuestScene, {
    key: sceneKey,
    b: b,
    onDone: sceneDone
  }) : null, !scene && total && sceneLog && sceneLog.k !== 'rest' ? React.createElement(BeatQuestTotal, {
    key: `t${sceneKey}`,
    b: b,
    log: sceneLog,
    onDone: () => setTotal(false)
  }) : null, gearOpen ? React.createElement(BeatQuestGearSheet, {
    st: st,
    onClose: () => setGearOpen(false)
  }) : null);
};

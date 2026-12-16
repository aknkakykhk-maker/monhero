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
.mhqb-tech-find{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.mhqb-tech-find button{display:grid;place-content:center;gap:1px;min-height:44px;min-width:0;padding:3px 4px;border:1px solid #3b3566;border-radius:10px;background:#1e1a36;color:#fff;text-align:center;font-size:13px;font-weight:800;line-height:1.2}
.mhqb-tech-find button[aria-pressed="true"]{border-color:#fde047;background:#2a2350;color:#fef3c7}
.mhqb-tech-find button:focus-visible{outline:2px solid #a7f3d0;outline-offset:1px}
.mhqb-tech-find button:disabled{opacity:.55}
.mhqb-tech-find small{font-size:10px;font-weight:700;white-space:nowrap;color:#a7f3d0}
.mhqb-tech-empty{grid-column:1/-1;color:#cbd5e1;font-size:12px}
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
.mhqb-drops.bqv-drops{grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr));grid-auto-rows:auto}
.mhqb-gear.reward{min-height:44px}
.mhqb-gear.reward b{align-items:flex-start;white-space:normal}
.mhqb-gear.reward b em,.mhqb-gear.reward small{white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip}
.mhqb-gear.reward .mhqg-readout{margin-top:2px;gap:4px;font-size:11px}
.mhqb-gear.reward .mhqg-readout .fixed{gap:1px 4px}
/* 横の道中報酬は片列に詰めず、撃破後だけ画面幅を選択肢へ渡す。 */
[data-beat-quest-battle] .bqv-wide:has(>.bqv-rewards){grid-template-areas:"P";grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
[data-beat-quest-battle] .bqv-wide:has(>.bqv-rewards) :is(.bqv-L,.bqv-R){display:none}
[data-beat-quest-battle] .bqv-wide .bqv-rewards{max-height:none;gap:4px;padding:4px var(--mh-sa-right,0px) calc(4px + var(--mh-sa-bottom,0px)) 0}
[data-beat-quest-battle] .bqv-wide .bqv-drops{grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px}
[data-beat-quest-battle] .bqv-wide .bqv-drops .reward{padding:5px 6px;min-height:44px;gap:1px;line-height:1.2}
[data-beat-quest-battle] .bqv-wide .bqv-drops .reward .mhqg-readout{gap:2px;line-height:1.25}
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
.mhqs.big{animation:mhqsIn .16s ease-out,mhqsBg 1.3s .4s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs .shake{position:absolute;inset:0;animation:mhqsQuake .5s 1.35s ease-out}
.mhqs .band{position:absolute;left:16px;right:16px;top:calc(12px + var(--mh-sa-top,0px));z-index:3;display:flex;align-items:baseline;justify-content:center;gap:8px;padding:8px 12px;border-radius:12px;background:#0f0b22;border:1px solid #3b3566;font-size:16px;font-weight:900;white-space:nowrap;min-width:0}
.mhqs .band em{font-style:normal;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mhqs .band small{font-size:11px;color:#fde68a;flex:0 0 auto}
.mhqs .band .fin{flex:0 0 auto;font-style:normal;font-size:11px;font-weight:900;color:#1a1300;background:#fde047;padding:1px 6px;border-radius:8px;align-self:center}
.mhqs .foe{position:absolute;left:30%;right:0;top:11%;height:40%}
.mhqs .foe img.art{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.mhqs .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out}
.mhqs .foe img.art.m-lunge{animation:mhqsLunge .75s .2s ease-in-out}
.mhqs .foe .burst{position:absolute;left:50%;top:45%;width:110%;transform:translate(-50%,-50%);opacity:0;pointer-events:none;animation:mhqsBurst .7s 1.35s ease-out forwards}
.mhqs .foe .burst.b2{width:80%;animation-delay:1.42s;animation-duration:.6s}
.mhqs .foe .ring{position:absolute;left:50%;top:45%;width:40px;height:40px;border-radius:50%;border:6px solid #fff;transform:translate(-50%,-50%);opacity:0;animation:mhqsRing .55s 1.35s ease-out forwards}
.mhqs .sparks{position:absolute;left:50%;top:45%}
.mhqs .sparks i{position:absolute;left:0;top:0;width:10px;height:10px;border-radius:50%;background:var(--c);box-shadow:0 0 12px var(--c);opacity:0;animation:mhqsSpark .7s 1.37s ease-out forwards}
.mhqs .hp{height:10px;border-radius:999px;background:#2a2450;overflow:hidden;position:relative}
.mhqs .foe .hp{position:absolute;left:10%;right:6%;top:-14px}
@media (orientation:landscape) and (max-height:560px){.mhqs .foe .hp{top:auto;bottom:-18px}}
.mhqs .hp i{position:absolute;left:0;top:0;bottom:0;width:var(--b)}
.mhqs .hp i.ghost{background:#fff;animation:mhqsCut .5s 1.8s ease-out forwards}
.mhqs .hp i.cur{background:#ef4444;animation:mhqsCut 0s 1.35s forwards}
.mhqs .hp i.cur.g{background:#34d399}
.mhqs .num{position:absolute;left:50%;top:40%;z-index:2;transform:translate(-50%,-50%) scale(.6);font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #1e1a36;paint-order:stroke;opacity:0;animation:mhqsNum .9s 1.35s ease-out forwards;font-variant-numeric:tabular-nums;white-space:nowrap}
.mhqs.big .foe .num{color:#fde047}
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
.mhqs .fx-up{left:4%;top:52%;animation:mhqsFly .4s .95s ease-in forwards}
.mhqs .fx-up.f2{width:44%;animation-delay:1.02s}
.mhqs .fx-down{left:30%;top:22%;animation:mhqsDrop .45s .95s ease-in forwards}
.mhqs .fx-heal{left:20%;top:58%;animation:mhqsHeal .8s .9s ease-out forwards}
.mhqs .fx.slash2{left:36%;top:16%;width:60%;animation:mhqsSlash .4s 1.3s ease-out forwards}
.mhqs .party{position:absolute;left:16px;right:16px;bottom:calc(16px + var(--mh-sa-bottom,0px));display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.mhqs .pm{display:flex;flex-direction:column;align-items:center;gap:4px;position:relative}
.mhqs .pm img{width:64px;height:64px;border-radius:12px;object-fit:cover}
.mhqs .pm .hp{width:80%}
.mhqs .pm.hit img{animation:mhqsKnock .5s 1.35s ease-out}
.mhqs .pm .shield{position:absolute;left:50%;top:32px;width:104px;height:104px;transform:translate(-50%,-50%);border-radius:50%;border:4px solid #7dd3fc;box-shadow:0 0 28px #7dd3fc,inset 0 0 18px #7dd3fc;animation:mhqsShield .6s 1.1s ease-out both}
.mhqs .whiteout{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none;z-index:4;animation:mhqsWhite .35s 1.35s ease-out}
/* 倒した番(社長 12/15「ハムを倒したとき、ダメージの演出なしで倒したことになっていた」): 最後の一撃の数字を大きく → 敵が白く光って揺れて崩れる → 「撃破!」→ 結果。
   ふつうの場面より 1.2 秒長い(BEAT_QUEST_SCENE_KO_MS)。演出を控えめにしていても数字・揺れ・倒れるは残す(CSS だけ・canvas を増やさない) */
.mhqs.ko{animation:mhqsIn .16s ease-out,mhqsOut .2s 3.4s ease-in forwards}
.mhqs.ko .shake{animation:mhqsQuake .5s 1.35s ease-out,mhqsQuake .45s 2.6s ease-out}
.mhqs.ko .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out,mhqsKo .8s 1.95s ease-in forwards}
.mhqs.ko .num{font-size:46px}
.mhqs.ko .foe .hp{animation:mhqsFade .3s 2.2s ease-out forwards}
.mhqs .ko-stamp{position:absolute;left:50%;top:34%;z-index:5;font-size:60px;font-weight:900;line-height:1;letter-spacing:.06em;color:#fde047;-webkit-text-stroke:5px #7c2d12;paint-order:stroke;white-space:nowrap;opacity:0;transform:translate(-50%,-50%) scale(2.4) rotate(-8deg);animation:mhqsStamp .45s 2.6s cubic-bezier(.2,1.5,.4,1) forwards;pointer-events:none}
@keyframes mhqsKo{0%{filter:brightness(1);transform:none;opacity:1}12%{filter:brightness(3.2) saturate(0);transform:translateX(-8px)}24%{transform:translateX(8px)}36%{filter:brightness(2.6) saturate(0);transform:translateX(-5px)}50%{transform:translateX(0);opacity:1}100%{filter:brightness(2.2) saturate(0);transform:translateY(22%) scale(1.12,.15);opacity:0}}
@keyframes mhqsStamp{0%{opacity:0;transform:translate(-50%,-50%) scale(2.4) rotate(-8deg)}100%{opacity:1;transform:translate(-50%,-50%) scale(1) rotate(-8deg)}}
@keyframes mhqsFade{to{opacity:0}}
.mhqs-foe .whiteout{background:#7dd3fc;animation-delay:1.15s}
.mhqs .cutin{position:absolute;left:-10%;right:-10%;top:34%;height:22%;z-index:5;display:flex;align-items:center;justify-content:flex-end;padding-right:16%;background:linear-gradient(90deg,#f97316,#fde047);transform:skewY(-8deg) translateX(-110%);overflow:hidden;animation:mhqsCut1 .62s .38s cubic-bezier(.2,.9,.3,1) forwards}
.mhqs .cutin .face{position:absolute;left:8%;top:-40%;width:52%;height:200%;object-fit:cover;object-position:50% 18%;transform:skewY(8deg)}
.mhqs .cutin b{font-size:32px;font-weight:900;color:#fff;-webkit-text-stroke:3px #7c2d12;paint-order:stroke;transform:skewY(8deg);white-space:nowrap}
@keyframes mhqsIn{from{opacity:0}to{opacity:1}}
@keyframes mhqsOut{to{opacity:0}}
@keyframes mhqsBg{0%{background:radial-gradient(80% 60% at 50% 35%,#7c2d12,#0b0820)}100%{background:radial-gradient(80% 60% at 50% 35%,#2a1650,#0b0820)}}
@keyframes mhqsQuake{0%,100%{transform:none}15%{transform:translate(calc(-14px * var(--amp)),calc(8px * var(--amp)))}35%{transform:translate(calc(12px * var(--amp)),calc(-6px * var(--amp)))}55%{transform:translate(calc(-8px * var(--amp)),calc(4px * var(--amp)))}75%{transform:translate(calc(4px * var(--amp)),0)}}
@keyframes mhqsEnter{from{transform:translateX(-50%);opacity:0}to{transform:none;opacity:1}}
@keyframes mhqsAim{0%,100%{transform:none}40%{transform:scale(1.15);filter:drop-shadow(0 0 calc(26px * var(--amp)) #fde047)}}
@keyframes mhqsDash{0%{transform:none}45%{transform:translate(95%,-55%) scale(1.25) rotate(6deg)}70%{transform:translate(80%,-45%) scale(1.15)}100%{transform:none}}
@keyframes mhqsJump{0%{transform:none}15%{transform:translateY(6%) scale(1.08,.9)}50%{transform:translate(35%,-75%) rotate(-12deg) scale(1.15)}80%{transform:translate(45%,6%) scale(1.15,.85)}100%{transform:none}}
@keyframes mhqsSway{0%,100%{transform:none}25%{transform:rotate(-12deg) scale(1.08)}60%{transform:rotate(12deg) scale(1.12)}}
@keyframes mhqsBob{0%,100%{transform:none}12%,45%,78%{transform:translate(18%,-16%) scale(1.08)}28%,62%{transform:none}}
@keyframes mhqsLunge{0%,100%{transform:none}45%{transform:translate(-18%,34%) scale(1.3)}}
@keyframes mhqsKnock{0%,100%{transform:none}15%{transform:translate(calc(18px * var(--amp)),calc(-6px * var(--amp))) rotate(calc(4deg * var(--amp)));filter:brightness(2.2)}35%{transform:translate(calc(-12px * var(--amp)),calc(4px * var(--amp)));filter:brightness(1.4)}60%{transform:translate(calc(6px * var(--amp)),0);filter:none}}
@keyframes mhqsOrb{0%{opacity:0;transform:none}20%{opacity:1}100%{opacity:0;transform:translate(calc(18% - var(--x)),-320%) scale(.4)}}
@keyframes mhqsFly{0%{opacity:1;transform:scale(.6) rotate(-20deg)}88%{opacity:1}100%{opacity:0;transform:translate(85%,-175%) scale(calc(1 + .5 * var(--amp))) rotate(12deg)}}
@keyframes mhqsBurst{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}22%{opacity:1;transform:translate(-50%,-50%) scale(calc(1 + .7 * var(--amp)))}100%{opacity:0;transform:translate(-50%,-50%) scale(calc(1.4 + 1 * var(--amp)))}}
@keyframes mhqsRing{0%{opacity:1;transform:translate(-50%,-50%) scale(.5)}100%{opacity:0;transform:translate(-50%,-50%) scale(calc(5 + 3 * var(--amp)))}}
@keyframes mhqsSpark{0%{opacity:1;transform:none}100%{opacity:0;transform:translate(calc(var(--x) * (1 + var(--amp))),calc(var(--y) * (1 + var(--amp)))) scale(.3)}}
@keyframes mhqsDrop{0%{opacity:1;transform:scale(.8)}100%{opacity:0;transform:translate(0,190%) scale(1.5)}}
@keyframes mhqsHeal{0%{opacity:0;transform:scale(.6)}40%{opacity:1}100%{opacity:0;transform:translateY(60%) scale(1.8)}}
@keyframes mhqsSlash{0%{opacity:0;transform:rotate(35deg) scale(.4)}35%{opacity:1}100%{opacity:0;transform:rotate(35deg) scale(1.4)}}
@keyframes mhqsWhite{0%{opacity:0}20%{opacity:calc(.35 + .45 * var(--amp))}100%{opacity:0}}
@keyframes mhqsCut1{0%{transform:skewY(-8deg) translateX(-110%)}25%{transform:skewY(-8deg) translateX(0)}75%{transform:skewY(-8deg) translateX(0);opacity:1}100%{transform:skewY(-8deg) translateX(110%);opacity:0}}
@keyframes mhqsNum{0%{opacity:1;transform:translate(-50%,-50%) scale(.6)}45%{opacity:1;transform:translate(-50%,-50%) scale(.9)}60%{transform:translate(-50%,-62%) scale(calc(1.6 + .6 * var(--amp)))}75%{transform:translate(-50%,-55%) scale(1.35)}100%{opacity:1;transform:translate(-50%,-55%) scale(1.35)}}
@keyframes mhqsCut{to{width:var(--a)}}
@keyframes mhqsShield{0%{transform:translate(-50%,-50%) scale(.4);opacity:0}50%{opacity:1}100%{transform:translate(-50%,-50%) scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqs *{animation-duration:.01s!important;animation-delay:0s!important}}
.mhqs [data-beat-quest-life-track] i.cur{width:var(--life-end);animation:bqLifeTrack 2.3s ease-out both}
.mhqs [data-beat-quest-life-track] i.ghost{width:var(--life-end);animation:bqLifeTrack 2.3s .08s ease-out both}
@keyframes bqLifeTrack{0%,20%{width:var(--life-start)}31%,57%{width:var(--life-pre)}69%,82%{width:var(--life-hit)}94%,100%{width:var(--life-end)}}
.mhqs [data-beat-quest-life-caption]{display:flex;justify-content:center;flex-wrap:wrap;gap:3px;min-height:1em;max-width:100%;font-size:11px;font-weight:800;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap;color:#a7f3d0}
.mhqs [data-beat-quest-life-caption]>*{animation:bqLifeNumber .15s var(--life-at,1.35s) ease-out both}
.mhqs [data-beat-quest-life-caption] b{color:#fecaca}
@keyframes bqLifeNumber{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){.mhqs [data-beat-quest-life-track] i.cur,.mhqs [data-beat-quest-life-track] i.ghost{animation:none!important;width:var(--life-end)!important}}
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
    if (log.habit === 'heavy') return React.createElement(React.Fragment, null, React.createElement("img", {
      className: "dash",
      src: beatQuestMonImg(sp),
      alt: ""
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
const BEAT_QUEST_FINISH_BY_TECH = Object.freeze({});
const beatQuestFinishLook = last => last && last.id && BEAT_QUEST_FINISH_BY_TECH[last.id] || null;
const BEAT_QUEST_SCENE_HIT_FX = Object.freeze({
  sure: 'sparkle-cyan',
  crit: 'sparkle-pink',
  heavy: 'flame-swirl',
  drain: 'leaf-green',
  eco: 'spark-rise'
});
const beatQuestSceneKey = b => `${b.run ? b.run.seed : ''}|${b.run ? b.run.step : 0}|${b.log.length}`;
const beatQuestSceneBig = last => !!(last && last.k === 'ally' && (last.crit || last.rate >= 95));
const beatQuestSceneSe = last => {
  if (!last || last.k === 'rest') return [];
  const a = f => `audio/${f}.mp3`;
  if (last.k === 'foe') return [{
    at: 0,
    src: a('se-bt-magic-cast')
  }, {
    at: 420,
    src: a('se-raid-whoosh')
  }, {
    at: 1150,
    src: a('se-bt-guard')
  }, ...(beatQuestLifeHurtTotal(last) > 0 ? [{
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
    src: a(hit)
  }, {
    at: 1350,
    src: a('se-raid-boom')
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
  className
}) => {
  if (typeof BeatQuestBody === 'function') return React.createElement(BeatQuestBody, {
    m: m,
    size: 280,
    className: className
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
const beatQuestLifeLoss = row => row ? Math.max(0, row[1] - row[2]) : 0;
const beatQuestLifeGain = row => row ? Math.max(0, row[1] - row[0]) + Math.max(0, row[2] - row[1]) + Math.max(0, row[3] - row[2]) : 0;
const beatQuestLifeHurtOf = (log, i) => !log || log.k !== 'foe' ? 0 : log.life ? beatQuestLifeLoss(log.life.party[i]) : log.target === 'all' ? Math.round(log.v / 3) : log.aim === i ? log.v : 0;
const beatQuestLifeHurtTotal = log => log.life ? log.life.party.reduce((sum, row) => sum + beatQuestLifeLoss(row), 0) : log.v;
const beatQuestLifeAttack = log => log.life ? beatQuestLifeLoss(log.life.foe) : log.k === 'ally' ? log.v : log.dmg || 0;
const BeatQuestLifeTrack = ({
  row,
  max,
  green = false
}) => {
  const pct = n => `${Math.max(0, Math.min(100, n / Math.max(1, max) * 100))}%`;
  const style = {
    '--life-start': pct(row[0]),
    '--life-pre': pct(row[1]),
    '--life-hit': pct(row[2]),
    '--life-end': pct(row[3])
  };
  return React.createElement("div", {
    className: "hp",
    "data-beat-quest-life-track": green ? 'ally' : 'foe',
    "data-life-steps": row.join(','),
    role: "img",
    "aria-label": `体力 ${row[0]} → ${row[3]} / ${max}`,
    style: style
  }, React.createElement("i", {
    className: "ghost"
  }), React.createElement("i", {
    className: green ? 'cur g' : 'cur'
  }));
};
const BeatQuestLifeCaption = ({
  row
}) => {
  const pre = Math.max(0, row[1] - row[0]),
    hurt = beatQuestLifeLoss(row);
  const heal = Math.max(0, row[2] - row[1]),
    regen = Math.max(0, row[3] - row[2]);
  return React.createElement("small", {
    "data-beat-quest-life-caption": true
  }, pre ? React.createElement("span", {
    style: {
      '--life-at': '.54s'
    }
  }, "+", pre) : null, hurt ? React.createElement("b", null, "−", hurt) : null, heal ? React.createElement("span", null, "+", heal) : null, regen ? React.createElement("span", {
    style: {
      '--life-at': '1.96s'
    }
  }, "回復+", regen) : null);
};
const BeatQuestScene = ({
  b,
  onDone
}) => {
  const last = b.log[b.log.length - 1];
  const numRef = React.useRef(null);
  const doneRef = React.useRef(false);
  const timers = React.useRef([]);
  const finish = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    timers.current.forEach(clearTimeout);
    onDone();
  };
  const amp = Math.max(0.4, Math.min(1.25, (last.rate || 0) / 100 + (last.crit ? 0.2 : 0)));
  const split = beatQuestSplitOf(b, last);
  const shown = last.k === 'ally' ? split.fin : last.k === 'foe' ? beatQuestLifeHurtTotal(last) : last.v;
  const support = last.k === 'heal' ? beatQuestSupportView(last.sup) : null;
  const big = beatQuestSceneBig(last);
  const ko = beatQuestSceneKo(b, last),
    sceneMs = ko ? BEAT_QUEST_SCENE_KO_MS : BEAT_QUEST_SCENE_MS;
  React.useEffect(() => {
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
      for (const se of [...beatQuestSceneSe(last), ...(ko ? [{
        at: 1950,
        src: 'audio/se-bt-ko.mp3'
      }, {
        at: 2600,
        src: 'audio/se-raid-boom-big.mp3'
      }] : [])]) timers.current.push(setTimeout(() => {
        if (!doneRef.current) Audio_.fgPlaySeFile(se.src);
      }, se.at));
    }
    const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    const t0 = performance.now();
    const from = reduce ? -1 : 1350,
      to = reduce ? 0 : 1750;
    const step = () => {
      const t = performance.now() - t0;
      if (numRef.current) {
        const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
        const number = Math.round(shown * u).toLocaleString();
        numRef.current.textContent = support ? `+${number}${support.unit || ''}` : shown === 0 ? u > 0 && last.k !== 'ally' ? 'ノーダメージ' : '' : `${last.k === 'foe' ? '−' : ''}${number}`;
      }
      if (t < sceneMs) raf = requestAnimationFrame(step);else finish();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const foeAfter = b.foe.hp,
    oldFoe = Math.min(b.foe.hpMax, foeAfter + split.fin);
  const foeLife = last.life ? [...last.life.foe] : [oldFoe, oldFoe, foeAfter, foeAfter];
  if (last.life && split.notes) foeLife[0] = foeLife[1] = Math.max(foeLife[2], foeLife[0] - split.notes);
  const look = beatQuestFinishLook(last) || {};
  const fxName = last.k === 'heal' ? 'leaf-green' : last.k === 'foe' ? last.target === 'all' ? 'flame-swirl' : 'thunder-ball' : look.fx || BEAT_QUEST_SCENE_FX[last.habit] || 'toon-star';
  const hitFx = last.k === 'ally' ? look.hit || BEAT_QUEST_SCENE_HIT_FX[last.habit] || 'spark-rise' : 'smoke-dark';
  const motion = last.k === 'foe' ? 'lunge' : last.k === 'heal' ? 'pray' : look.motion || {
    sure: 'aim',
    crit: 'dash',
    heavy: 'jump',
    drain: 'sway',
    eco: 'bob'
  }[last.habit] || 'bob';
  const label = last.k === 'foe' ? `${b.foe.name}の「${last.tech}」` : `${who ? who.name || beatQuestMonName(who.sp) : ''}の「${last.tech}」`;
  const sparkN = Math.round(10 + 14 * Math.min(1, amp));
  const sparks = last.k === 'ally' ? Array.from({
    length: sparkN
  }, (_, k) => {
    const ang = k / sparkN * Math.PI * 2 + k % 3 * 0.2;
    const d = 90 + k % 4 * 30;
    return {
      x: `${Math.cos(ang) * d}px`,
      y: `${Math.sin(ang) * d}px`,
      c: ['#fde047', '#fff', '#f9a8d4', '#7dd3fc'][k % 4]
    };
  }) : [];
  return React.createElement("div", {
    "data-beat-quest-scene": last.k,
    "data-beat-quest-scene-big": big ? '1' : undefined,
    "data-beat-quest-scene-ko": ko ? '1' : undefined,
    className: `mhqs mhqs-${last.k}${big ? ' big' : ''}${ko ? ' ko' : ''}`,
    style: {
      '--amp': amp
    },
    onClick: finish
  }, React.createElement("div", {
    className: "shake"
  }, React.createElement("div", {
    className: "band"
  }, last.k === 'ally' ? React.createElement("i", {
    className: "fin"
  }, "フィニッシュ") : null, React.createElement("em", null, label), React.createElement("small", null, last.k === 'foe' ? `防御の効き目 ${last.rate}%` : `成績 ${last.rate}%`, support ? `・${support.tag}` : '', last.crit ? '・会心' : '')), React.createElement("div", {
    className: "foe"
  }, React.createElement("img", {
    className: `art ${last.k === 'foe' ? 'm-lunge' : last.k === 'ally' ? 'hit' : ''}`,
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
  }), last.k === 'ally' ? React.createElement(React.Fragment, null, React.createElement("img", {
    className: "burst",
    src: `${BEAT_QUEST_FX}${hitFx}.webp`,
    alt: ""
  }), React.createElement("img", {
    className: "burst b2",
    src: `${BEAT_QUEST_FX}${fxName}.webp`,
    alt: ""
  }), React.createElement("i", {
    className: "ring"
  }), React.createElement("div", {
    className: "sparks"
  }, sparks.map((p, k) => React.createElement("i", {
    key: k,
    style: {
      '--x': p.x,
      '--y': p.y,
      '--c': p.c
    }
  }))), React.createElement("b", {
    className: "num",
    ref: numRef
  }, "0")) : null, React.createElement(BeatQuestLifeTrack, {
    row: foeLife,
    max: b.foe.hpMax
  }), last.k === 'heal' && beatQuestLifeAttack(last) ? React.createElement("b", {
    className: "num",
    "data-beat-quest-support-damage": true
  }, "−", beatQuestLifeAttack(last).toLocaleString()) : null), ally && who ? React.createElement(BeatQuestSceneArt, {
    m: who,
    className: `hero m-${motion}`
  }) : null, React.createElement("img", {
    className: `fx fx-${last.k === 'foe' ? 'down' : last.k === 'heal' ? 'heal' : 'up'}`,
    src: `${BEAT_QUEST_FX}${fxName}.webp`,
    alt: ""
  }), last.k === 'ally' ? React.createElement("img", {
    className: "fx fx-up f2",
    src: `${BEAT_QUEST_FX}${fxName}.webp`,
    alt: ""
  }) : null, last.k === 'ally' && last.habit === 'crit' ? React.createElement("img", {
    className: "fx slash2",
    src: `${BEAT_QUEST_FX}slash-cyan.webp`,
    alt: ""
  }) : null, last.k === 'foe' || last.k === 'heal' || last.life && last.life.party.some(row => beatQuestLifeGain(row) > 0) ? React.createElement("div", {
    className: "party"
  }, b.members.map((m, i) => {
    const hurt = beatQuestLifeHurtOf(last, i),
      before = Math.min(m.hpMax, m.hp + hurt);
    const row = last.life ? last.life.party[i] : [before, before, m.hp, m.hp];
    const hit = hurt > 0;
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
    }) : null, React.createElement(BeatQuestLifeTrack, {
      row: row,
      max: m.hpMax,
      green: true
    }), React.createElement(BeatQuestLifeCaption, {
      row: row
    }));
  }), last.k !== 'ally' ? React.createElement("b", {
    className: "num",
    ref: numRef,
    "aria-label": support ? beatQuestSupportLogText(last) : undefined
  }, "0") : null) : null), big && who ? React.createElement("div", {
    className: "cutin"
  }, React.createElement(BeatQuestSceneArt, {
    m: who,
    className: "face"
  }), React.createElement("b", null, last.crit ? '会心!' : 'パーフェクト!')) : null, ko ? React.createElement("b", {
    className: "ko-stamp",
    "data-beat-quest-ko-stamp": true
  }, "撃破!") : null, React.createElement("i", {
    className: "whiteout"
  }));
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
  if (fx.hp) out.push(`体力+${p(fx.hp)}`);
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
const beatQuestTry = (b, who, i, perf, techId, act = null) => {
  if (!b || typeof beatQuestTurnApply !== 'function') return null;
  const r = beatQuestTurnApply({
    ...b,
    over: null,
    queue: [{
      who,
      i
    }]
  }, perf, techId, act);
  return r.log.length > b.log.length ? r.log[r.log.length - 1] : null;
};
const beatQuestPredictAlly = (b, i, tech) => {
  if (!tech) return null;
  const lo = beatQuestTry(b, 'ally', i, {
    rate: 0.85,
    base: 0.85,
    crit: false,
    marv: 0.5,
    full: false
  }, tech.id);
  const hi = beatQuestTry(b, 'ally', i, {
    rate: 1,
    base: 1,
    crit: tech.habit === 'crit',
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
    ...(lo.k === 'heal' ? {
      sup: lo.sup
    } : {}),
    kill: lo.k === 'ally' && b.foe.hp > 0 && a >= b.foe.hp,
    maybe: lo.k === 'ally' && b.foe.hp > 0 && z >= b.foe.hp
  };
};
const beatQuestPredictFoe = (b, act = null) => {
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
  }, null, act);
  if (!l) return null;
  const g = act?.idle ? l : beatQuestTry(bb, 'foe', 0, {
    rate: 0.85
  }, null, act);
  const per = bb.members.map((m, i) => {
    const a = beatQuestLifeHurtOf(l, i),
      z = beatQuestLifeHurtOf(g, i);
    return {
      lo: Math.min(a, z),
      v: Math.max(a, z)
    };
  });
  const hit = per.flatMap((d, i) => d.v > 0 ? [i] : []);
  const shown = l.target === 'all' ? per.filter((_, i) => bb.members[i].hp > 0) : [per[l.aim]];
  return {
    t,
    target: l.target,
    aim: l.aim,
    v: Math.max(0, ...shown.map(x => x.v)),
    lo: shown.length ? Math.min(...shown.map(x => x.lo)) : 0,
    hit,
    per,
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
  const actual = log?.k === 'ally' ? beatQuestLifeAttack(log) : 0;
  const notes = log?.k === 'ally' && Number.isFinite(log.nd) ? Math.max(0, Math.min(actual, log.nd)) : 0;
  return {
    notes,
    fin: Math.max(0, actual - notes),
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
.bqv-panel.bqv-rewards{min-height:0;max-height:72%;overflow-y:auto}
.bqv-panel.bqv-rewards>*{flex-shrink:0}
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
.bqv-guard-more{display:contents}
/* 自前で90度回した時はメディア条件が元の向きのまま。実際に横で表示する札だけを詰める。 */
[data-beat-quest-battle] .bqv-wide{gap:0 8px;padding-right:calc(8px + var(--mh-sa-right,0px));container-type:size;container-name:bq-land-battle}
[data-beat-quest-battle] .bqv-wide .bqv-R{gap:4px;padding-right:0;padding-bottom:4px}
[data-beat-quest-battle] .bqv-wide .bqv-R .mhqb-run{display:grid;gap:4px}
[data-beat-quest-battle] .bqv-wide .mhqb-run .step{flex-direction:row;justify-content:center;gap:4px;padding:2px 4px;min-height:24px}
[data-beat-quest-battle] .bqv-wide .mhqb-run .step small{display:block;font-size:10px}
[data-beat-quest-battle] .bqv-wide .mhqb-run .step img,
[data-beat-quest-battle] .bqv-wide .mhqb-run .step i{width:18px;height:18px;flex-basis:18px;border-radius:5px;font-size:11px}
[data-beat-quest-battle] .bqv-wide .bqv-order.r{min-height:22px}
[data-beat-quest-battle] .bqv-wide .bqv-order.r img{width:20px;height:20px;border-radius:6px}
[data-beat-quest-battle] .bqv-wide .bqv-foe{grid-template-columns:minmax(0,1fr) 88px;gap:4px 6px;padding:5px;border-radius:12px}
[data-beat-quest-battle] .bqv-wide .bqv-foe .artbox{height:88px;border-radius:9px}
[data-beat-quest-battle] .bqv-wide .bqv-foe .info{gap:2px;line-height:1.2}
[data-beat-quest-battle] .bqv-wide .bqv-fst{flex-wrap:wrap;gap:2px 5px}
[data-beat-quest-battle] .bqv-wide .bqv-chips{gap:2px}
[data-beat-quest-battle] .bqv-wide .bqv-chip{height:17px;padding:0 4px;font-size:10px}
[data-beat-quest-battle] .bqv-wide .bqv-low{grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:4px}
[data-beat-quest-battle] .bqv-wide .bqv-low>.bqv-pbox.off{display:none}
[data-beat-quest-battle] .bqv-wide .bqv-low>.bqv-pbox.off+.bqv-next{grid-column:1 / -1}
[data-beat-quest-battle] .bqv-wide :is(.bqv-pbox,.bqv-next){padding:4px 6px;border-radius:9px}
[data-beat-quest-battle] .bqv-wide .bqv-pbox b{font-size:16px;line-height:1.15;flex-wrap:wrap}
[data-beat-quest-battle] .bqv-wide :is(.bqv-pbox,.bqv-next) small{line-height:1.2}
[data-beat-quest-battle] .bqv-wide .bqv-next b{line-height:1.2;white-space:normal;overflow-wrap:anywhere}
[data-beat-quest-battle] .bqv-wide .bqv-next .pd{flex-wrap:wrap;line-height:1.2}
[data-beat-quest-battle] .bqv-wide .bqv-next .pd em{font-size:14px}
[data-beat-quest-battle] .bqv-wide .bqv-L{gap:4px}
[data-beat-quest-battle] .bqv-wide .bqv-party{gap:4px}
[data-beat-quest-battle] .bqv-wide .bqv-mem{padding:4px;border-radius:10px}
[data-beat-quest-battle] .bqv-wide .bqv-mem.now{padding:3px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .r1{gap:3px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .r1 img{width:25px;height:25px;flex-basis:25px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .r1 b{font-size:11px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .r1 small{line-height:1.1}
[data-beat-quest-battle] .bqv-wide .bqv-mem .bqv-g{line-height:1.1}
[data-beat-quest-battle] .bqv-wide .bqv-mem .st{gap:3px;font-size:9px;line-height:1.2}
[data-beat-quest-battle] .bqv-wide .bqv-mem .st b{font-size:9px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .marks{height:16px;margin-top:1px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .marks .bqv-chip{height:16px;font-size:9px}
[data-beat-quest-battle] .bqv-wide .bqv-panel:not(.bqv-rewards){gap:4px;padding-top:4px}
[data-beat-quest-battle] .bqv-wide .bqv-panel:has(>.bqv-techs)>.head{display:none}
[data-beat-quest-battle] .bqv-wide .bqv-panel .warn{font-size:12px;line-height:1.25}
[data-beat-quest-battle] .bqv-wide .bqv-techs{grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;max-height:142px;overflow-y:auto;padding:0 1px 2px}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-guard-acts]:not(:has([data-beat-quest-guard-tech])){grid-template-columns:repeat(2,minmax(0,1fr))}
[data-beat-quest-battle] .bqv-wide .bqv-tech{padding:4px;min-height:44px}
[data-beat-quest-battle] .bqv-wide .bqv-tech[aria-pressed="true"]{padding:3px}
[data-beat-quest-battle] .bqv-wide .bqv-tech b{font-size:12px}
[data-beat-quest-battle] .bqv-wide .bqv-tech b i{font-size:9px}
[data-beat-quest-battle] .bqv-wide .bqv-tech small .hb{display:none}
[data-beat-quest-battle] .bqv-wide .bqv-tech .mhqb-fxs:empty{display:none}
[data-beat-quest-battle] .bqv-wide .bqv-tech .mhqb-fxs{min-height:13px}
[data-beat-quest-battle] .bqv-wide .bqv-tech .mhqb-fxc{font-size:9px;line-height:13px}
[data-beat-quest-battle] .bqv-wide .bqv-panel .bqb{padding-left:42px;margin:1px 0 3px;min-height:44px;font-size:17px}
[data-beat-quest-battle] .bqv-wide .bqv-panel .bqb.long{font-size:15px}
[data-beat-quest-battle] .bqv-wide .bqv-panel .bqb::before{left:44px}
[data-beat-quest-battle] .bqv-wide .bqv-panel .bqb .md{left:1px;width:40px;height:40px}
[data-beat-quest-battle] .bqv-wide .bqv-panel .bqb .md svg{width:25px;height:25px}
[data-beat-quest-guard-more-next]{display:none}
/* 短い横では主な札を固定。支援が複数なら、擬似回転中でもタップで次の札へ。 */
@container bq-land-battle (max-height:275px){
[data-beat-quest-battle] .bqv-wide .bqv-panel:not(.bqv-rewards){gap:3px;padding-top:2px;padding-bottom:calc(4px + var(--mh-sa-bottom,0px))}
[data-beat-quest-battle] .bqv-wide:has([data-beat-quest-techs]>:nth-child(4)) .bqv-mem .st,
[data-beat-quest-battle] .bqv-wide:has(.bqv-guard-more>button:nth-child(2)) .bqv-mem .st,
[data-beat-quest-battle] .bqv-wide:has([data-beat-quest-techs]>:nth-child(4)) .bqv-mem .marks{display:none}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-techs] .mhqb-fxs{display:none}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-techs] .bqv-tech b{white-space:normal;line-height:1.2}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-techs] .bqv-tech b i{display:none}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-techs] .bqv-tech b em{overflow-wrap:anywhere}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-techs] .bqv-tech small{font-size:10px}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-guard-acts]:has(.bqv-guard-more>button:nth-child(2)){grid-template-columns:minmax(56px,1fr) minmax(0,1.65fr) minmax(72px,1fr)}
[data-beat-quest-battle] .bqv-wide .bqv-guard-more:has(>button:nth-child(2)){display:flex;gap:4px;min-width:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior-inline:contain;scroll-snap-type:x mandatory;position:relative}
[data-beat-quest-battle] .bqv-wide .bqv-guard-more:has(>button:nth-child(2)) .bqv-tech{flex:0 0 100%;scroll-snap-align:start}
[data-beat-quest-battle] .bqv-wide .bqv-panel:has(>[data-beat-quest-guard-more-next]){display:grid;grid-template-columns:minmax(0,1fr) 62px}
[data-beat-quest-battle] .bqv-wide .bqv-panel:has(>[data-beat-quest-guard-more-next])>:is(.warn,.bqv-techs){grid-column:1 / -1}
[data-beat-quest-battle] .bqv-wide .bqv-panel:has(>[data-beat-quest-guard-more-next])>button:not([data-beat-quest-guard-more-next]){grid-row:3;grid-column:1}
[data-beat-quest-battle] .bqv-wide [data-beat-quest-guard-more-next]{display:block;grid-row:3;grid-column:2;min-height:44px;margin:1px 0 3px;border:1px solid #7663aa;border-radius:9px;background:#241c42;color:#ede9fe;font-size:11px;font-weight:800}
[data-beat-quest-battle] .bqv-wide .bqv-panel>:is([data-beat-quest-rest],[data-beat-quest-idle]){height:44px;min-height:44px;align-self:center;padding:0 6px}
}
@container bq-land-battle (max-width:510px){
[data-beat-quest-battle] .bqv-wide .bqv-foe{grid-template-columns:minmax(0,1fr) 68px}
[data-beat-quest-battle] .bqv-wide .bqv-foe .artbox{height:68px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .st{gap:2px;font-size:8px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .st b{font-size:8px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .r1 img{width:21px;height:21px;flex-basis:21px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .r1 b{font-size:10px}
}
@container bq-land-battle (max-width:510px) and (max-height:275px){
[data-beat-quest-battle] .bqv-wide .bqv-R .bqv-order.r{display:none}
[data-beat-quest-battle] .bqv-wide .bqv-panel:not(.bqv-rewards){gap:2px}
[data-beat-quest-battle] .bqv-wide .bqv-foe .nm b{font-size:14px}
[data-beat-quest-battle] .bqv-wide .bqv-chips .bqv-chip.none{display:none}
[data-beat-quest-battle] .bqv-wide .bqv-low{grid-template-columns:minmax(0,1fr) minmax(0,2fr)}
[data-beat-quest-battle] .bqv-wide .bqv-low .bqv-pbox b{font-size:13px}
[data-beat-quest-battle] .bqv-wide .bqv-next b{font-size:12px;line-height:1.12}
[data-beat-quest-battle] .bqv-wide .bqv-party .bqv-mem{padding:2px 3px}
[data-beat-quest-battle] .bqv-wide .bqv-party .bqv-mem.now{padding:1px 2px}
[data-beat-quest-battle] .bqv-wide .bqv-party .bqv-mem .bqv-g .lb{line-height:1}
[data-beat-quest-battle] .bqv-wide .bqv-mem .bqv-el.s{width:14px;height:14px;flex-basis:14px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .bqv-g .bqv-bar{height:5px}
[data-beat-quest-battle] .bqv-wide .bqv-mem .bqv-g{margin-top:1px}
}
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
   左上の空き = 敵の札(顔・名前・ターン・体力の棒)とその下の技の札 / 右上の空き(ポーズの左)= ここまでのダメージ。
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
const BeatQuestFoeCard = ({
  b,
  pred,
  fp,
  hit,
  live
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
  const support = pred && pred.heal ? beatQuestSupportView(pred.sup) : null;
  return React.createElement("div", {
    "data-beat-quest-foe": true,
    className: "bqv-foe"
  }, React.createElement("div", {
    className: "artbox"
  }, React.createElement("img", {
    key: `art${b.log.length}`,
    className: `art${hit ? ' hit' : ''}${b.killed ? ' down' : ''}`,
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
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
  }), React.createElement("b", null, b.foe.name), kind.label && kind.label !== b.foe.name ? React.createElement("small", null, kind.label) : null), React.createElement("div", {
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
  }, React.createElement("span", null, React.createElement("b", {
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
  }, "倒せる?") : null)) : support ? React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox",
    title: `${support.card}（成績85%以上の予測）`
  }, React.createElement("small", null, support.preview, React.createElement("i", null, "(85%〜)")), React.createElement("b", null, "+", pred.lo === pred.hi ? pred.lo : `${pred.lo}〜${pred.hi}`, support.unit)) : React.createElement("div", {
    "data-beat-quest-pred": true,
    className: "bqv-pbox off"
  }, React.createElement("small", null, "ダメージ予測"), React.createElement("b", null, "技を選ぶと出る")), React.createElement("div", {
    "data-beat-quest-foe-next": true,
    className: "bqv-next"
  }, React.createElement("small", null, "次の行動"), fp ? React.createElement(React.Fragment, null, React.createElement("b", null, fp.t.name, React.createElement(BeatQuestDanPips, {
    d: fp.dan
  })), React.createElement("div", {
    className: "pd"
  }, React.createElement("span", {
    "data-beat-quest-aim": true
  }, fp.target === 'all' ? '全員に' : React.createElement(React.Fragment, null, "狙い ", React.createElement("em", {
    className: "aim"
  }, b.members[fp.aim] ? b.members[fp.aim].name || beatQuestMonName(b.members[fp.aim].sp) : ''))), React.createElement("span", null, fp.target === 'all' && b.members.filter(m => m.hp > 0).length > 1 ? '各ゲージで確認' : React.createElement(React.Fragment, null, "−", React.createElement("em", null, fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v))))) : React.createElement(React.Fragment, null, React.createElement("b", null, "—"), React.createElement("div", {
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
  }, "体力", React.createElement("b", null, m.hp, "/", m.hpMax)), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-mem-hp": true,
    "aria-label": inc ? `体力 ${m.hp}/${m.hpMax}、被ダメージ予測 ${inc.lo}〜${inc.v}` : `体力 ${m.hp}/${m.hpMax}`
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
const beatQuestOrderIcons = b => (b.over ? [] : b.queue).map((q, k) => q.who === 'foe' ? React.createElement("img", {
  key: `f${k}`,
  className: `foe${k === 0 ? ' now' : ''}`,
  src: beatQuestFaceSrc(b.foe.sp),
  alt: ""
}) : typeof BeatQuestFace === 'function' ? React.createElement(BeatQuestFace, {
  key: `a${k}`,
  m: b.members[q.i],
  size: 32,
  className: k === 0 ? 'now' : ''
}) : React.createElement("img", {
  key: `a${k}`,
  className: k === 0 ? 'now' : '',
  src: beatQuestFaceSrc(b.members[q.i].sp),
  alt: ""
}));
const BeatQuestRunSteps = ({
  run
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
    src: beatQuestFaceSrc(f.sp),
    alt: "",
    draggable: false
  }) : React.createElement("i", null, "?"), React.createElement("small", null, open ? (BEAT_QUEST_RUN_KINDS[f.kind] || {}).label : '—'));
})) : null;
const BeatQuestBattleView = ({
  b,
  pred,
  live,
  showLog = true,
  panel = null,
  foePreview
}) => {
  const wide = useBeatQuestWideView();
  const now = beatQuestTurnNow(b);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const fp = foePreview === undefined ? beatQuestPredictFoe(b) : foePreview;
  const foeEl = beatQuestElOf(b.foe.sp);
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const icons = beatQuestOrderIcons(b);
  const hurtOf = i => live ? 0 : beatQuestLifeHurtOf(last, i);
  return React.createElement("div", {
    className: `bqv-main${wide ? ' bqv-wide' : ''}`
  }, React.createElement("div", {
    className: "bqv-scroll"
  }, React.createElement("div", {
    className: "bqv-R"
  }, React.createElement(BeatQuestRunSteps, {
    run: b.run
  }), icons.length ? React.createElement("div", {
    "data-beat-quest-order-wide": true,
    className: "bqv-order r"
  }, React.createElement("small", null, "行動の順"), beatQuestOrderIcons(b)) : null, React.createElement(BeatQuestFoeCard, {
    b: b,
    pred: pred,
    fp: fp,
    hit: !live && last && last.k === 'ally',
    live: live
  })), React.createElement("div", {
    className: "bqv-L"
  }, icons.length ? React.createElement("div", {
    "data-beat-quest-order": true,
    className: "bqv-order"
  }, React.createElement("small", null, "行動の順"), icons) : null, React.createElement("div", {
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
    inc: !live && fp && fp.hit.includes(i) ? fp.per[i] : null,
    hate: Array.isArray(b.hate) ? b.hate[i] : 0,
    aimed: !live && !!fp && fp.target !== 'all' && fp.aim === i
  }))), showLog && last ? React.createElement("p", {
    "data-beat-quest-log": true,
    className: `mhqb-log ${last.k}`
  }, last.k === 'rest' ? `${nameOf(b.members[last.i])}はガッツをためた(+${last.v})` : last.k === 'heal' ? `「${last.tech}」 成績 ${last.rate}% → ${beatQuestSupportLogText(last)}${beatQuestFxLogText(last)}${beatQuestLifeAttack(last) ? `・${beatQuestLifeAttack(last)} ダメージ` : ''}${last.burn ? `・火傷 ${last.burn}` : ''}` : last.k === 'ally' ? `${last.crit ? '会心! ' : ''}「${last.tech}」 成績 ${last.rate}% → ${beatQuestLifeAttack(last).toLocaleString()} ダメージ${beatQuestFxLogText(last)}${last.streak ? `・連打 ${last.streak}` : ''}${last.burn ? `・火傷 ${last.burn}` : ''}` : last.pre ? `${beatQuestPreLogText(b.log)}・防御せずに「${last.tech}」で ${beatQuestLifeHurtTotal(last)} ダメージを受けた` : `${last.drained ? '弱った' : ''}「${last.tech}」 防御の効き目 ${last.rate}% → ${beatQuestLifeHurtTotal(last)} ダメージを受けた${last.burn ? `・火傷 ${last.burn}` : ''}`) : null)), panel);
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
  const fp = quest.foe ? beatQuestPredictFoe(b, quest.act || null) : null;
  const heroes = !quest.foe ? [quest.act?.i ?? now.i] : fp && fp.target === 'one' ? [fp.aim] : b.members.map((m, i) => m.hp > 0 ? i : -1).filter(i => i >= 0);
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
  }, React.createElement("img", {
    src: beatQuestMonImg(b.foe.sp),
    alt: "",
    draggable: false
  })), heroes.length === 1 ? React.createElement("div", {
    className: "hero",
    "data-i": heroes[0]
  }, React.createElement(BeatQuestSceneArt, {
    m: b.members[heroes[0]],
    className: "art"
  })) : React.createElement("div", {
    className: "hero many"
  }, heroes.map(i => React.createElement("div", {
    key: i,
    className: "one",
    "data-i": i
  }, React.createElement(BeatQuestSceneArt, {
    m: b.members[i],
    className: "art"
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
        const from = Math.min(hp0, Math.round(L.dealt - v)),
          to = Math.min(hp0, Math.round(L.dealt));
        const shown = Math.max(0, to - from);
        const n = shown ? nums[kn++ % nums.length] : null;
        const nx = tx - 12,
          ny = t.top - rr.top + 10;
        if (n) {
          n.textContent = String(shown);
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
        if (runB) runB.textContent = (hp0 - left).toLocaleString();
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
    src: beatQuestFaceSrc(b.foe.sp),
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
  }, React.createElement("small", null, quest.foe ? '防御の効き目' : 'ダメージ'), React.createElement("b", null, quest.foe ? '0%' : '0')), React.createElement("div", {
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
  const shown = log.k === 'foe' ? beatQuestLifeHurtTotal(log) : log.k === 'ally' ? beatQuestLifeAttack(log) : log.v || 0;
  const support = log.k === 'heal' ? beatQuestSupportView(log.sup) : null;
  const supportHit = support ? beatQuestLifeAttack(log) : 0;
  const recover = beatQuestRecoveryAside(log);
  const scoreExtra = log.k === 'ally' && beatQuestBossOverkill(b) && log.v > shown;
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
  }, support ? '+' : '', shown.toLocaleString(), support && support.unit), React.createElement("div", {
    className: "rows"
  }, log.k === 'ally' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "ノーツ", sp.n ? ` ${sp.n}回` : ''), React.createElement("b", null, sp.notes.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "フィニッシュ"), React.createElement("b", null, sp.fin.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%"))) : log.k === 'foe' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "防御の効き目"), React.createElement("b", null, log.rate, "%")), b.members.map((m, i) => {
    const v = beatQuestLifeHurtOf(log, i);
    return v > 0 ? React.createElement("div", {
      key: i
    }, React.createElement("small", null, m.name || beatQuestMonName(m.sp)), React.createElement("b", null, "−", v.toLocaleString())) : null;
  })) : React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%")), support && recover > 0 ? React.createElement("div", null, React.createElement("small", null, "追加回復"), React.createElement("b", null, "+", recover.toLocaleString())) : null)), log.k !== 'heal' && recover > 0 ? React.createElement("small", {
    "data-beat-quest-life-recovery": true
  }, "回復 +", recover.toLocaleString()) : null, support && (support.note || supportHit > 0) ? React.createElement("small", null, [support.note, supportHit > 0 && `与えたダメージ ${supportHit.toLocaleString()}`].filter(Boolean).join('・')) : null, log.burn > 0 ? React.createElement("small", null, "火傷 −", log.burn.toLocaleString()) : null, scoreExtra ? React.createElement("small", null, "順位用ダメージ ", log.v.toLocaleString()) : null, log.crit ? React.createElement("span", {
    className: "rk"
  }, "会心!") : log.k === 'ally' && log.rate >= 95 ? React.createElement("span", {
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
const BeatQuestBattleDropCard = ({
  id,
  armor = null,
  adventure = false,
  fresh = false,
  off = false,
  onClick
}) => {
  const variant = beatQuestAdventureVariantById(id);
  const w = beatQuestIsWeaponDrop(id) ? beatQuestWeaponFromDrop(id) : null;
  const original = variant || BEAT_QUEST_GEAR_BY_ID[id] || (w ? {
    rarity: w.rarity,
    name: beatQuestWeaponTierName(w)
  } : null);
  if (!original) return null;
  const a = armor && armor.base === id ? beatQuestArmorProfileOf(id, armor.armorTier) : null;
  const base = a ? {
    ...original,
    rarity: armor.rarity,
    name: a.name
  } : original;
  const item = variant ? {
    uid: beatQuestAdventureVariantUidOf(variant.id, 'gpreview'),
    base: variant.base,
    rarity: variant.rarity
  } : {
    base: id,
    ...(a ? {
      armorTier: armor.armorTier,
      rarity: armor.rarity
    } : {})
  };
  const fx = w ? adventure ? bqgAdventureWeaponFx(w) : beatQuestWeaponFx(w) : beatQuestItemFx(item, adventure);
  const effect = w ? bqgWeaponEffectText(w) : bqgGearEffectText(base, fx);
  const slot = w ? '武器' : (BEAT_GEAR_SLOTS.find(s => s.id === (variant ? variant.slot : beatGearSlotOf({
    ...item,
    from: 'quest'
  }))) || {}).name || '';
  const r = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  return React.createElement("button", {
    type: "button",
    "data-beat-quest-battle-drop": id,
    "data-beat-quest-drop-weapon": w ? id : undefined,
    className: `mhqb-gear reward${w ? ' drop wpn' : ''}`,
    disabled: off,
    style: {
      borderLeftColor: r.color
    },
    onClick: onClick
  }, React.createElement("b", null, React.createElement("em", {
    style: {
      color: bqgRarityInk(r.id)
    }
  }, base.name), React.createElement(BeatQuestRarityMark, {
    rarity: r.id
  })), React.createElement("small", {
    className: "slot"
  }, slot, w ? `・${bqgWeaponOwnerText(w)}${fresh ? '・初入手' : ''}` : '', a ? `・${armor.armorTier}段` : ''), React.createElement(BeatQuestEquipmentReadout, {
    fx: fx,
    effect: effect,
    cost: bqgGearCostText(base, fx),
    compact: true
  }), w ? beatQuestWeaponActiveTechs(w).map(t => React.createElement("small", {
    className: "tech",
    key: t.id
  }, t.name, " ランク", beatQuestTechRank(t))) : null);
};
const beatQuestDropName = id => BEAT_QUEST_GEAR_BY_ID[id] ? BEAT_QUEST_GEAR_BY_ID[id].name : beatQuestWeaponTierName(beatQuestWeaponFromDrop(id));
const beatQuestWeaponFresh = (st, id) => {
  const d = beatQuestWeaponDropOf(id);
  return !!d && !(st.weapons && st.weapons.items || []).some(w => w.sp === d.sp);
};
const BEAT_QUEST_SUPPORT_VIEW = Object.freeze({
  heal: {
    hp: true,
    label: '体力回復（主効果の合計）',
    preview: '回復合計',
    tag: '回復合計',
    card: `全員の体力 最大+${Math.round(BEAT_QUEST_SUPPORT.heal * 100)}%`
  },
  mend: {
    hp: true,
    label: '体力回復（主効果の合計）',
    preview: '回復合計',
    tag: '回復合計',
    card: `全員の体力 最大+${Math.round(BEAT_QUEST_SUPPORT.mend.heal * 100)}%・ガッツ 最大+${BEAT_QUEST_SUPPORT.mend.guts}`,
    note: `ガッツは主効果で各最大+${BEAT_QUEST_SUPPORT.mend.guts}`
  },
  wind: {
    label: '全員の素早さ（主効果）',
    preview: '素早さ',
    tag: '素早さ',
    card: `全員の素早さ 最大+${BEAT_QUEST_SUPPORT.wind}（基本${BEAT_QUEST_TECH_FX.first.turns}ラウンド）`,
    note: `基本${BEAT_QUEST_TECH_FX.first.turns}ラウンド`
  },
  guts: {
    label: 'ガッツ回復（各最大）',
    preview: 'ガッツ',
    tag: 'ガッツ回復',
    card: `全員のガッツ 最大+${BEAT_QUEST_SUPPORT.guts}`
  },
  cheer: {
    label: '全員の次の攻撃（主効果）',
    preview: '次の攻撃',
    tag: '攻撃',
    unit: '%',
    card: `全員の次の攻撃 最大+${Math.round(BEAT_QUEST_SUPPORT.cheer * 100)}%`
  },
  guard: {
    label: '次に受ける攻撃の防御（主効果）',
    preview: '次の防御',
    tag: '防御',
    unit: '%',
    card: `次に受ける攻撃の防御 最大×${1 + BEAT_QUEST_SUPPORT.guard}`
  }
});
const beatQuestSupportView = sup => BEAT_QUEST_SUPPORT_VIEW[sup || 'heal'] || {
  label: '支援の効果',
  preview: '支援',
  tag: '支援'
};
const beatQuestRecoveryAside = log => {
  if (!log.life) return 0;
  const total = log.life.party.reduce((n, row) => n + beatQuestLifeGain(row), 0);
  const primary = log.k === 'heal' && beatQuestSupportView(log.sup).hp ? log.v || 0 : 0;
  return Math.max(0, total - primary);
};
const beatQuestSupportLogText = l => {
  const s = beatQuestSupportView(l.sup),
    extra = beatQuestRecoveryAside(l);
  return [`${s.label} +${l.v}${s.unit || ''}`, s.note, extra > 0 && `追加回復 +${extra}`].filter(Boolean).join('・');
};
const beatQuestPreLogText = log => {
  const p = Array.isArray(log) && log.length >= 2 ? log[log.length - 2] : null;
  if (p && p.k === 'idle') return `何もしない → 全員の体力 +${p.v}・ガッツ +${p.g}`;
  if (p && p.k === 'heal') return `「${p.tech}」 成績 ${p.rate}% → ${beatQuestSupportLogText(p)}`;
  return '';
};
const beatQuestSupportCardText = t => BEAT_QUEST_SUPPORT_VIEW[beatQuestSupportOf(t)]?.card || '';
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
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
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
  }, React.createElement("small", null, "この枠の装備はまだ無い。クエストの落とし物で手に入る")), React.createElement("p", {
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
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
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
  crit: `MARVELOUS が${Math.round(BEAT_QUEST_CRIT_MARV * 100)}%以上なら、ダメージが${BEAT_QUEST_FORMULA.crit}倍`,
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
const BEAT_QUEST_TECH_FIND = Object.freeze({
  all: '全て',
  heal: '回復',
  guard: '守り'
});
const beatQuestTechFindKinds = (t, sp) => {
  const sup = beatQuestSupportOf(t),
    ids = beatQuestTechEffects(t, {
      sp
    }).map(e => e.id);
  return {
    heal: sup === 'heal' || sup === 'mend' || ids.includes('regen'),
    guard: sup === 'guard' || ids.includes('defUp') || ids.includes('cover')
  };
};
const BeatQuestTechInfo = ({
  t,
  sp,
  lv,
  on,
  full,
  onToggle,
  findMode = false
}) => {
  const sel = on.includes(t.id),
    stars = beatQuestTechStars(t),
    rank = beatQuestTechRank(t);
  const fx = beatQuestTechEffects(t, {
    sp
  });
  const support = beatQuestSupportCardText(t);
  const label = sel ? on.length > 1 ? '外す' : '最後の1つ' : full ? '外してから付ける' : '付ける';
  const action = React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-tech-toggle": true,
    disabled: sel && on.length <= 1 || !sel && full,
    onClick: () => onToggle(t)
  }, label);
  return React.createElement("div", {
    "data-beat-quest-tech-info": true,
    className: "info"
  }, React.createElement("p", {
    className: "nm"
  }, React.createElement("b", null, t.name), React.createElement("i", null, "ランク", rank)), findMode ? action : null, React.createElement("dl", null, React.createElement("dt", null, "威力"), React.createElement("dd", null, React.createElement("b", {
    className: "num"
  }, t.power)), React.createElement("dt", null, "型"), React.createElement("dd", null, React.createElement("b", null, BEAT_QUEST_HABIT_NAME[t.habit] || '—'), beatQuestHabitText(t.habit)), React.createElement("dt", null, "ガッツ"), React.createElement("dd", null, React.createElement("b", {
    className: "num"
  }, beatQuestTechCost(t)), beatQuestGutsText()), support ? React.createElement(React.Fragment, null, React.createElement("dt", null, "支援"), React.createElement("dd", null, support)) : null, fx.map((e, k) => React.createElement(React.Fragment, {
    key: e.id
  }, React.createElement("dt", null, k === 0 ? `効果${t.from === 'weapon' ? `(${beatQuestFxRarityName(t)})` : ''}` : ''), React.createElement("dd", null, React.createElement("i", {
    className: `mhqb-fxc${e.side === 'foe' ? ' foe' : ''}`
  }, e.s), React.createElement("b", {
    className: "num"
  }, beatQuestFxNumText(e)), e.turns ? `${e.turns}ラウンド・` : '', e.text))), React.createElement("dt", null, "熟練"), React.createElement("dd", null, t.from === 'weapon' ? React.createElement(React.Fragment, null, React.createElement("b", {
    className: "dots"
  }, '●'.repeat(fx.length ? fx[0].mastery : 0), '○'.repeat(5 - (fx.length ? fx[0].mastery : 0))), "うまく叩くと効果が強くなる") : React.createElement(React.Fragment, null, React.createElement("b", null, "—"), "武器のわざだけ強くなる")), React.createElement("dt", null, "ランク", rank), React.createElement("dd", null, BEAT_QUEST_RANK_TEXT[rank] || '')), !findMode ? action : null);
};
const BeatQuestTechSheet = ({
  party,
  equip = null,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const [filter, setFilter] = React.useState('all');
  const [focusId, setFocusId] = React.useState(null);
  const rows = party.members.map((m, i) => {
    const lv = beatQuestLevelOf(m.exp, m.aw).lv,
      key = beatQuestMemberKey(m);
    const saved = party.techs && party.techs[key];
    const wt = equip && typeof beatQuestMemberWeaponTechs === 'function' ? beatQuestMemberWeaponTechs(equip, key, m.sp, lv) : [];
    const lo = beatQuestLoadout(m.sp, lv, saved, wt),
      on = lo.map(t => t.id);
    const all = [...beatQuestLearnedTechs(m.sp, lv, wt)].sort((a, b) => a.rank - b.rank || a.power - b.power);
    const kinds = new Map(all.map(t => [t.id, beatQuestTechFindKinds(t, m.sp)]));
    return {
      i,
      m,
      lv,
      key,
      saved,
      wt,
      lo,
      on,
      all,
      kinds
    };
  });
  const {
    m,
    lv,
    key,
    saved,
    wt,
    lo,
    on,
    all,
    kinds
  } = rows[slot] || rows[0];
  const matches = Object.fromEntries(['heal', 'guard'].map(kind => [kind, rows.flatMap(r => r.all.filter(t => r.kinds.get(t.id)[kind]).map(t => ({
    i: r.i,
    t,
    set: r.on.includes(t.id)
  })))]));
  const mode = matches[filter] && matches[filter].length ? filter : 'all';
  const choices = mode === 'all' ? all : all.filter(t => kinds.get(t.id)[mode]);
  const useFilter = kind => {
    if (kind === 'all') {
      setFilter('all');
      return;
    }
    const list = matches[kind];
    const priority = x => {
      const sup = beatQuestSupportOf(x.t);
      const direct = kind === 'heal' ? sup === 'heal' || sup === 'mend' : sup === 'guard';
      return (x.set ? 0 : 4) + (direct ? 2 : 0) + (x.i === slot ? 1 : 0);
    };
    const first = list.reduce((best, x) => !best || priority(x) > priority(best) ? x : best, null);
    if (first) {
      setFilter(kind);
      setSlot(first.i);
      setFocusId(first.t.id);
    }
  };
  const autoIds = new Set(lo.filter(t => t.auto).map(t => t.id));
  const lost = mode === 'all' ? beatQuestLostTechs(m.sp, lv, saved, wt) : [];
  const save = list => beatQuestSetTechs(key, list.map(id => beatQuestTechSaveId(m.sp, wt, all.find(x => x.id === id) || {
    id
  })));
  const focus = choices.find(t => t.id === focusId) || choices.find(t => on.includes(t.id)) || choices[0];
  const full = on.length >= BEAT_QUEST_TECH_MAX;
  const toggle = t => {
    if (on.includes(t.id)) {
      if (on.length > 1) void save(on.filter(x => x !== t.id));
      return;
    }
    if (!full) void save([...on, t.id]);
  };
  return React.createElement(ModalSheet, {
    title: "技セット",
    onClose: onClose
  }, React.createElement("style", null, BEAT_QUEST_BATTLE_CSS), React.createElement("div", {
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
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), matches.heal.length || matches.guard.length ? React.createElement("div", {
    className: "mhqb-tech-find",
    role: "group",
    "aria-label": "仲間の回復・守り技を探す"
  }, Object.entries(BEAT_QUEST_TECH_FIND).map(([kind, label]) => {
    const list = matches[kind],
      unset = list ? list.filter(x => !x.set).length : 0;
    return React.createElement("button", {
      type: "button",
      key: kind,
      "data-beat-quest-tech-find": kind,
      "aria-pressed": mode === kind,
      disabled: list && !list.length,
      onClick: () => useFilter(kind)
    }, React.createElement("span", null, label), list ? React.createElement("small", null, list.length ? unset ? '未セット ' + unset : 'セット済み' : 'なし') : null);
  })) : null, focus ? React.createElement(BeatQuestTechInfo, {
    t: focus,
    sp: m.sp,
    lv: lv,
    on: on,
    full: full,
    onToggle: toggle,
    findMode: mode !== 'all'
  }) : null, React.createElement("p", {
    className: "cnt"
  }, "付けた技 ", on.length, " / ", BEAT_QUEST_TECH_MAX), React.createElement("div", {
    className: "mhqb-techs"
  }, mode !== 'all' && !choices.length ? React.createElement("p", {
    className: "mhqb-tech-empty"
  }, "この仲間が今使える", BEAT_QUEST_TECH_FIND[mode], "技はありません。") : null, choices.map(t => {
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
  const [gPick, setGPick] = React.useState('guard');
  const guardMoreRef = React.useRef(null);
  const guardMoreNext = () => {
    const list = guardMoreRef.current;
    if (!list || list.children.length < 2) return;
    const items = Array.from(list.children);
    const x = el => el.offsetLeft - items[0].offsetLeft;
    const current = items.reduce((best, el, i) => Math.abs(x(el) - list.scrollLeft) < Math.abs(x(items[best]) - list.scrollLeft) ? i : best, 0);
    list.scrollLeft = x(items[(current + 1) % items.length]);
  };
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
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained));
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
  const gActs = foeTech ? beatQuestGuardActs(b) : [];
  const gAct = gPick !== 'guard' && gPick !== 'idle' ? gActs.find(({
    i,
    t
  }) => `${i}:${t.id}` === gPick) || null : null;
  const fp = foeTech ? beatQuestPredictFoe(b, gPick === 'idle' ? {
    idle: true
  } : gAct ? {
    i: gAct.i,
    techId: gAct.t.id
  } : null) : null;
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
  const choosingDrop = b.over && run && Array.isArray(run.drop) && run.drop.length > 0 && !run.dropTaken;
  const panel = React.createElement("div", {
    className: `bqv-panel${choosingDrop ? ' bqv-rewards' : ''}`
  }, choosingDrop ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱が開いた' : ''}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ターン)` : `パーティが倒れた(${run.step + 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, full ? `持ち物がいっぱい(${BEAT_QUEST_GEAR_MAX})。捨ててから受け取る` : '落とし物を1つ選ぶ'), React.createElement("div", {
    "data-beat-quest-drops": true,
    className: "mhqb-drops bqv-drops"
  }, run.drop.map(id => {
    const weapon = beatQuestIsWeaponDrop(id),
      off = weapon ? wFull : full;
    return React.createElement(BeatQuestBattleDropCard, {
      key: id,
      id: id,
      armor: run.armorOffer,
      adventure: !!(run.story || run.train),
      fresh: weapon && beatQuestWeaponFresh(st, id),
      off: off,
      onClick: () => {
        if (!off) void beatQuestTakeDrop(id);
      }
    });
  })), full ? React.createElement("div", {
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
  }, "捨てる物を選ぶ ▶")) : null) : b.over && run && !run.ended ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.foe.name, " 撃破!"), React.createElement("p", {
    className: "mhqb-num"
  }, run.dropTaken && beatQuestDropName(run.dropTaken) ? `${beatQuestDropName(run.dropTaken)}を手に入れた・` : '', "経験値 +", run.gained, "・次の戦いの前に体力が少し戻る"), React.createElement(PlateButton, {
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
    className: "head"
  }, React.createElement("h3", null, nameOf(mem), "の行動"), React.createElement("small", null, "ガッツ ", gutsOf(mem))), React.createElement("div", {
    "data-beat-quest-techs": true,
    className: "bqv-techs"
  }, techs.map((t, k) => React.createElement("button", {
    key: t.id,
    type: "button",
    className: "bqv-tech",
    "aria-pressed": pick === k,
    disabled: !canUse(mem, t),
    onClick: () => setPick(k)
  }, React.createElement("b", null, React.createElement("em", null, t.name), React.createElement("i", null, `ランク${beatQuestTechRank(t)}`)), React.createElement("small", null, "威力 ", t.power, React.createElement("span", {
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
  }, "このターンは攻撃しない"))), resting ? React.createElement(PlateButton, {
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
  }, "技を選ぶ")) : foeTech ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "head"
  }, React.createElement("h3", null, b.foe.name, "の「", foeTech.name, "」")), React.createElement("p", {
    className: "warn"
  }, fp ? fp.target === 'all' && b.members.filter(m => m.hp > 0).length > 1 ? '全体攻撃（予測は各ゲージ）' : `${fp.target === 'all' ? '全体攻撃' : nameOf(b.members[fp.aim])}：予測 −${fp.lo < fp.v ? `${fp.lo}〜${fp.v}` : fp.v}` : '', "・", gPick === 'guard' ? `叩いた成績で防ぐ${b.foe.drained ? '(弱って短い)' : ''}` : '防御しない'), React.createElement("div", {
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
  }, "受けるダメージが減る")), gActs.length ? React.createElement("div", {
    className: "bqv-guard-more",
    ref: guardMoreRef
  }, gActs.map(({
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
  }, beatQuestSupportCardText(t))))) : null, React.createElement("button", {
    type: "button",
    "data-beat-quest-idle-pick": true,
    className: "bqv-tech rest",
    "aria-pressed": gPick === 'idle',
    onClick: () => setGPick('idle')
  }, React.createElement("b", null, React.createElement("em", null, "何もしない")), React.createElement("small", null, React.createElement("em", null, "演奏なし")), React.createElement("small", {
    className: "ds"
  }, "全員の体力とガッツ +10%"))), gActs.length >= 2 ? React.createElement("button", {
    type: "button",
    "data-beat-quest-guard-more-next": true,
    onClick: guardMoreNext
  }, "別の支援") : null, gPick === 'idle' ? React.createElement(PlateButton, {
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
  })) : null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest": true,
    "data-beat-quest-battle": true,
    className: `mhbq${entering ? ' bqv-entering' : ''}`
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS, choosingDrop ? BEAT_QUEST_EQUIPMENT_READOUT_CSS : null), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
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
    foePreview: foeTech ? fp : undefined
  }), scene && sceneLog ? React.createElement(BeatQuestScene, {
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

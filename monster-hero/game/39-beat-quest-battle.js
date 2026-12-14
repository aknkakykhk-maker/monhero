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
@media (max-width:359px){.mhqb-tsheet.tech .mhqb-tech small .hb{display:none}}
.mhqb-tsheet.tech .mhqb-tech.locked{opacity:.55;box-shadow:none}
.mhqb-tsheet.tech .mhqb-tech.look{background:#2a2350}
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
const BEAT_QUEST_SCENE_SEEN = {
  key: ''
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
  const shown = last.k === 'ally' ? split.fin : last.v;
  const big = beatQuestSceneBig(last);
  React.useEffect(() => {
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
      for (const se of beatQuestSceneSe(last)) timers.current.push(setTimeout(() => {
        if (!doneRef.current) Audio_.fgPlaySeFile(se.src);
      }, se.at));
    }
    let raf = 0;
    const t0 = performance.now();
    const from = 1350,
      to = 1750;
    const step = () => {
      const t = performance.now() - t0;
      if (numRef.current) {
        const u = Math.max(0, Math.min(1, (t - from) / (to - from)));
        numRef.current.textContent = shown === 0 && last.k !== 'heal' ? u > 0 ? last.k === 'ally' ? '' : 'ノーダメージ' : '' : `${last.k === 'heal' ? '+' : last.k === 'foe' ? '−' : ''}${Math.round(shown * u).toLocaleString()}`;
      }
      if (t < BEAT_QUEST_SCENE_MS) raf = requestAnimationFrame(step);else finish();
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      timers.current.forEach(clearTimeout);
    };
  }, []);
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const pct = (v, max) => `${Math.max(0, Math.min(100, v / max * 100))}%`;
  const foeAfter = b.foe.hp,
    foeBefore = last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + split.fin) : b.foe.hp;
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
  const hurtEach = last.k === 'foe' ? last.target === 'all' ? Math.round(last.v / 3) : last.v : 0;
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
    className: `mhqs mhqs-${last.k}${big ? ' big' : ''}`,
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
  }, "フィニッシュ") : null, React.createElement("em", null, label), React.createElement("small", null, last.k === 'foe' ? `${last.rate}% 防いだ` : `成績 ${last.rate}%`, last.crit ? '・会心' : '')), React.createElement("div", {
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
  }))), ally && who ? React.createElement(BeatQuestSceneArt, {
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
  }) : null, last.k === 'foe' || last.k === 'heal' ? React.createElement("div", {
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
  }, "0")) : null), big && who ? React.createElement("div", {
    className: "cutin"
  }, React.createElement(BeatQuestSceneArt, {
    m: who,
    className: "face"
  }), React.createElement("b", null, last.crit ? '会心!' : 'パーフェクト!')) : null, React.createElement("i", {
    className: "whiteout"
  }));
};
const BeatQuestPlayCoachHost = () => {
  const st = useBeatQuestStore();
  return React.createElement(BeatQuestPlayCoach, {
    b: st && st.battle
  });
};
const BeatQuestTurnFx = ({
  quest
}) => {
  if (!quest || !quest.turn || !quest.label) return null;
  const foe = !!quest.foe;
  return React.createElement(React.Fragment, null, typeof BeatQuestPlayBack === 'function' ? React.createElement(BeatQuestPlayFront, {
    quest: quest
  }) : null, !foe && typeof BeatQuestPlayCoach === 'function' && typeof useBeatQuestStore === 'function' ? React.createElement(BeatQuestPlayCoachHost, null) : null, React.createElement("div", {
    "data-beat-quest-turn-band": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 12,
      right: 12,
      bottom: 'calc(var(--mh-sa-bottom,0px) + 10px)',
      zIndex: 30,
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '4px 10px',
      borderRadius: 12,
      background: foe ? 'rgba(127,29,29,.9)' : 'rgba(10,8,24,.86)',
      border: `1px solid ${foe ? '#fca5a5' : '#fde047'}`
    }
  }, quest.face ? React.createElement("img", {
    src: quest.face,
    alt: "",
    style: {
      width: 32,
      height: 32,
      borderRadius: 8,
      objectFit: 'cover',
      flex: '0 0 32px'
    }
  }) : null, React.createElement("span", {
    style: {
      minWidth: 0,
      color: '#fff',
      font: '900 13px/1.3 sans-serif',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    }
  }, quest.label)));
};
const beatQuestElTable = () => typeof BEAT_QUEST_ELEMENTS === 'object' && BEAT_QUEST_ELEMENTS ? BEAT_QUEST_ELEMENTS : {};
const beatQuestElOf = sp => {
  const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null;
  return s && s.el ? s.el : '';
};
const BEAT_QUEST_EL_GOOD = Object.freeze({
  light: 'dark',
  dark: 'light'
});
const beatQuestElVs = (a, d) => !a || !d ? '' : BEAT_QUEST_EL_GOOD[a] === d ? 'good' : BEAT_QUEST_EL_GOOD[d] === a ? 'bad' : '';
const beatQuestElWeak = d => Object.keys(BEAT_QUEST_EL_GOOD).filter(a => BEAT_QUEST_EL_GOOD[a] === d);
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
const beatQuestMarksOf = (m, foe = false) => {
  const out = [];
  if (foe) {
    if (m.drained) out.push({
      t: '弱体 1T',
      k: 'down'
    });
  } else {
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
.bqv-band{position:absolute;z-index:7;left:calc(8px + var(--mh-sa-left,0px));right:calc(64px + var(--mh-sa-right,0px));top:calc(6px + var(--mh-sa-top,0px));display:flex;align-items:center;gap:8px;padding:6px 8px;border-radius:14px;border:1px solid #ef4444;background:rgba(15,12,34,.88)}
.bqv-band.foe{border-color:#7dd3fc}
.bqv-band.wide{right:auto;width:min(420px,42%)}
.bqv-band .face{flex:0 0 44px;width:44px;height:44px;border-radius:12px;overflow:hidden;background:#140f2a}
.bqv-band .face img{width:100%;height:100%;object-fit:cover}
.bqv-band .mid{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.bqv-band .mid p{display:flex;align-items:center;gap:4px;min-width:0}
.bqv-band .mid p b{font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.bqv-band .mid p small{margin-left:auto;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.bqv-band .bqv-bar{height:8px}
.bqv-band .hpn{font-size:11px;font-weight:700;color:#cbd5e1;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqv-band .hpn b{font-size:13px;font-weight:900;color:#fff}
.bqv-band .run{flex:0 0 auto;min-width:64px;text-align:right}
.bqv-band .run small{display:block;font-size:10px;font-weight:700;color:#fde68a;white-space:nowrap}
.bqv-band.foe .run small{color:#bae6fd}
.bqv-band .run b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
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
  const boss = (b.foe.kind || 'boss') === 'boss';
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
  }))) : null, b.killed ? React.createElement("span", {
    "data-beat-quest-overkill": true,
    className: "bqv-chip kill"
  }, "撃破! 残り", Math.max(0, BEAT_QUEST_BOSS_ROUNDS - b.round + 1), "ターンで上乗せ") : null, marks.length ? marks.map((x, k) => React.createElement("span", {
    key: k,
    className: `bqv-chip ${x.k}`
  }, x.t)) : b.killed ? null : React.createElement("span", {
    className: "bqv-chip none"
  }, "弱体なし"), boss ? React.createElement("span", {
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
  }, React.createElement("small", null, "全員の体力が戻る"), React.createElement("b", null, "+", pred.lo, "〜", pred.hi)) : React.createElement("div", {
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
  }, "体力", React.createElement("b", null, m.hp, "/", m.hpMax)), React.createElement("div", {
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
  panel = null
}) => {
  const wide = useBeatQuestWideView();
  const now = beatQuestTurnNow(b);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const fp = beatQuestPredictFoe(b);
  const foeEl = beatQuestElOf(b.foe.sp);
  const nameOf = m => m.name || beatQuestMonName(m.sp);
  const icons = beatQuestOrderIcons(b);
  const hurtOf = i => !live && last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || last.aim === i) ? last.target === 'all' ? Math.round(last.v / 3) : last.v : 0;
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
    inc: !live && fp && fp.hit.includes(i) ? fp : null,
    hate: Array.isArray(b.hate) ? b.hate[i] : 0,
    aimed: !live && !!fp && fp.target !== 'all' && fp.aim === i
  }))), showLog && last ? React.createElement("p", {
    "data-beat-quest-log": true,
    className: `mhqb-log ${last.k}`
  }, last.k === 'rest' ? `${nameOf(b.members[last.i])}はガッツをためた(+${last.v})` : last.k === 'heal' ? `「${last.tech}」 成績 ${last.rate}% → ${beatQuestSupportLogText(last)}` : last.k === 'ally' ? `${last.crit ? '会心! ' : ''}「${last.tech}」 成績 ${last.rate}% → ${last.v.toLocaleString()} ダメージ${last.drain ? '・敵を弱らせた' : ''}${last.streak ? `・連打 ${last.streak}` : ''}` : last.pre ? `${beatQuestPreLogText(b.log)}・防御せずに「${last.tech}」で ${last.v} ダメージを受けた` : `${last.drained ? '弱った' : ''}「${last.tech}」を ${last.rate}% 防いだ → ${last.v} ダメージを受けた`) : null)), panel);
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
    const hpBar = root.querySelector('[data-beat-quest-band-hp] i.cur'),
      hpNum = root.querySelector('[data-beat-quest-band-hp-num]');
    const main = root.closest('main');
    const runB = runRef.current ? runRef.current.querySelector('b') : null;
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
        transform: 'translateX(0)'
      }, {
        transform: `translateX(${-8 * amp}px) scale(${1 - 0.04 * amp})`,
        offset: 0.4
      }, {
        transform: 'translateX(0)'
      }], {
        duration: 260,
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
        if (hpNum) hpNum.textContent = left.toLocaleString();
        if (runB) runB.textContent = Math.round(L.dealt).toLocaleString();
      }
      if (quest.foe && runB && L.n > 0 && typeof beatQuestGuardEff === 'function') runB.textContent = `${Math.round(beatQuestGuardEff(L.w / L.n, quest.stars) * 100)}%`;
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
  if (!b) return null;
  return React.createElement("div", {
    ref: rootRef,
    "data-beat-quest-front": true,
    "aria-hidden": "true",
    className: "bqv-front"
  }, React.createElement("div", {
    "data-beat-quest-band": true,
    className: `bqv-band${quest.foe ? ' foe' : ''}${wide ? ' wide' : ''}`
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
  }), React.createElement("b", null, b.foe.name), React.createElement("small", null, "ターン ", b.round, (b.foe.kind || 'boss') === 'boss' ? `/${BEAT_QUEST_BOSS_ROUNDS}` : '')), React.createElement("div", {
    className: "bqv-bar",
    "data-beat-quest-band-hp": true
  }, React.createElement("i", {
    className: "cur",
    style: {
      width: `${Math.max(0, Math.min(100, b.foe.hp / Math.max(1, b.foe.hpMax) * 100))}%`
    }
  })), React.createElement("span", {
    className: "hpn"
  }, React.createElement("b", {
    "data-beat-quest-band-hp-num": true
  }, Math.max(0, b.foe.hp).toLocaleString()), " / ", b.foe.hpMax.toLocaleString())), React.createElement("div", {
    ref: runRef,
    "data-beat-quest-live": true,
    className: "run"
  }, React.createElement("small", null, quest.foe ? '防いでいる' : 'ダメージ'), React.createElement("b", null, quest.foe ? '0%' : '0'))), React.createElement("div", {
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
  }, log.k === 'foe' ? '受けたダメージ' : log.k === 'heal' ? '全員の体力' : '合計ダメージ'), React.createElement("b", {
    className: "sum"
  }, log.k === 'heal' ? '+' : '', (log.v || 0).toLocaleString()), React.createElement("div", {
    className: "rows"
  }, log.k === 'ally' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "ノーツ", sp.n ? ` ${sp.n}回` : ''), React.createElement("b", null, sp.notes.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "フィニッシュ"), React.createElement("b", null, sp.fin.toLocaleString())), React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%"))) : log.k === 'foe' ? React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "防いだ"), React.createElement("b", null, log.rate, "%")), React.createElement("div", null, React.createElement("small", null, "相手"), React.createElement("b", null, log.target === 'all' ? '全員' : b.members[log.aim] ? b.members[log.aim].name || beatQuestMonName(b.members[log.aim].sp) : '—')), React.createElement("div", null, React.createElement("small", null, "1体ぶん"), React.createElement("b", null, log.target === 'all' ? Math.round(log.v / 3) : log.v))) : React.createElement(React.Fragment, null, React.createElement("div", null, React.createElement("small", null, "成績"), React.createElement("b", null, log.rate, "%")))), log.crit ? React.createElement("span", {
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
const beatQuestWeaponDropTech = (w, slot) => {
  const t = beatQuestWeaponTechOf(w, slot);
  return t ? `${BEAT_QUEST_WEAPON_SLOT_NAME[slot]} ${t.name} ランク${beatQuestTechRank(t)}` : '—';
};
const BeatQuestWeaponDropCard = ({
  id,
  fresh = false,
  off = false,
  onClick
}) => {
  const w = beatQuestWeaponFromDrop(id);
  if (!w) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[w.rarity] || BEAT_QUEST_RARITIES[0];
  return React.createElement("button", {
    type: "button",
    "data-beat-quest-drop-weapon": id,
    className: "mhqb-gear drop wpn",
    disabled: off,
    style: {
      borderLeftColor: r.color
    },
    onClick: onClick
  }, React.createElement("b", null, React.createElement("em", null, beatQuestWeaponName(w)), React.createElement("i", {
    style: {
      color: r.color
    }
  }, r.name)), React.createElement("small", {
    className: "slot"
  }, fresh ? '初めての武器' : '武器'), React.createElement("small", {
    className: "tech"
  }, beatQuestWeaponDropTech(w, 'n')), React.createElement("small", {
    className: "tech"
  }, beatQuestWeaponDropTech(w, 'u')));
};
const beatQuestDropName = id => BEAT_QUEST_GEAR_BY_ID[id] ? BEAT_QUEST_GEAR_BY_ID[id].name : beatQuestWeaponName(beatQuestWeaponFromDrop(id));
const beatQuestWeaponFresh = (st, id) => {
  const d = beatQuestWeaponDropOf(id);
  return !!d && !(st.weapons && st.weapons.items || []).some(w => w.sp === d.sp);
};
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
  }, React.createElement("div", {
    className: "who two"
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
  drain: '成績が60%以上なら、次の敵の技が弱まる',
  eco: '使うガッツが半分'
})[habit] || '';
const beatQuestGutsText = () => `使うと減り、ターンごとに${BEAT_QUEST_GUTS_REGEN}戻る`;
const BEAT_QUEST_RANK_TEXT = Object.freeze(['', 'うまく叩けなくても強い', 'うまく叩けなくても強め', '成績で強さが変わる', 'うまく叩くほど強い', 'うまく叩かないと弱い']);
const BeatQuestTechInfo = ({
  t,
  lv,
  on,
  full,
  onToggle
}) => {
  const sel = on.includes(t.id),
    stars = beatQuestTechStars(t),
    rank = beatQuestTechRank(t);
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
  }, beatQuestTechCost(t)), beatQuestGutsText()), React.createElement("dt", null, "ランク", rank), React.createElement("dd", null, BEAT_QUEST_RANK_TEXT[rank] || '')), React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-tech-toggle": true,
    disabled: sel && on.length <= 1 || !sel && full,
    onClick: () => onToggle(t)
  }, label));
};
const BeatQuestTechSheet = ({
  party,
  onClose
}) => {
  const [slot, setSlot] = React.useState(0);
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp, m.aw).lv;
  const key = beatQuestMemberKey(m);
  const on = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key]).map(t => t.id);
  const all = [...beatQuestTechsOf(m.sp)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  const [focusId, setFocusId] = React.useState(null);
  const focus = all.find(t => t.id === focusId) || all.find(t => on.includes(t.id)) || all[0];
  const full = on.length >= BEAT_QUEST_TECH_MAX;
  const toggle = t => {
    if (on.includes(t.id)) {
      if (on.length > 1) void beatQuestSetTechs(key, on.filter(x => x !== t.id));
      return;
    }
    if (!full) void beatQuestSetTechs(key, [...on, t.id]);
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
  }), React.createElement("b", null, x.name || beatQuestMonName(x.sp))))), focus ? React.createElement(BeatQuestTechInfo, {
    t: focus,
    lv: lv,
    on: on,
    full: full,
    onToggle: toggle
  }) : null, React.createElement("p", {
    className: "cnt"
  }, "付けた技 ", on.length, " / ", BEAT_QUEST_TECH_MAX), React.createElement("div", {
    className: "mhqb-techs"
  }, all.map(t => {
    const sel = on.includes(t.id);
    return React.createElement("button", {
      key: t.id,
      type: "button",
      className: `mhqb-tech${focus && focus.id === t.id ? ' look' : ''}`,
      "aria-pressed": sel,
      onClick: () => setFocusId(t.id)
    }, React.createElement("b", null, t.name), React.createElement("small", null, React.createElement("i", null, `ランク${beatQuestTechRank(t)}`), React.createElement(React.Fragment, null, "威力 ", t.power, React.createElement("span", {
      className: "hb"
    }, "・", BEAT_QUEST_HABIT_NAME[t.habit] || ''))));
  }))));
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
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = m => Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
  const canUse = (m, t) => !!t && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map(id => beatQuestTechById(mem0.sp, id, mem0)).filter(Boolean) : [];
    const k = list.findIndex(t => canUse(mem0, t));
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
      face: beatQuestFaceSrc(who.sp)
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
    setTotal(true);
    if (BEAT_QUEST_TURN_LIVE.back) {
      BEAT_QUEST_TURN_LIVE.back = false;
      setEntering(true);
    }
  };
  const panel = React.createElement("div", {
    className: "bqv-panel"
  }, b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? React.createElement(React.Fragment, null, React.createElement("h3", {
    "data-beat-quest-over": true
  }, b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱が開いた' : ''}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ターン)` : `パーティが倒れた(${run.step + 1}戦目)`), React.createElement("p", {
    className: "mhqb-num"
  }, full ? `持ち物がいっぱい(${BEAT_QUEST_GEAR_MAX})。捨ててから受け取る` : '落とし物を1つ選ぶ'), React.createElement("div", {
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
  }))), React.createElement("small", {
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
  }, "全員の体力とガッツ +10%"))), gPick === 'idle' ? React.createElement(PlateButton, {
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
  }, React.createElement("style", null, BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_TOTAL_CSS), React.createElement("div", {
    style: {
      padding: '8px 16px 0'
    }
  }, React.createElement(ScreenHead, {
    title: "ビートクエスト",
    onBack: back,
    backLabel: "ビートクエストへ",
    compact: true
  })), React.createElement(BeatQuestBattleView, {
    b: b,
    pred: pred,
    panel: panel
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
const BQG_INK = '#2b1a10';
const BQG_MATS = Object.freeze({
  wood: {
    a: '#cf9152',
    b: '#8f5d2c',
    m: '#ecd9a8'
  },
  iron: {
    a: '#cdd6e6',
    b: '#8794ae',
    m: '#f2c44c'
  },
  gold: {
    a: '#f7cb48',
    b: '#d6951a',
    m: '#fff3b8'
  },
  silver: {
    a: '#e8edf6',
    b: '#a7b3ca',
    m: '#ffffff'
  },
  leaf: {
    a: '#72c76e',
    b: '#3f9150',
    m: '#fff2c9'
  },
  red: {
    a: '#ea5a51',
    b: '#b3332f',
    m: '#f7cb48'
  },
  dark: {
    a: '#51456e',
    b: '#2e2644',
    m: '#f2c44c'
  },
  sky: {
    a: '#93d6ff',
    b: '#4d9fe2',
    m: '#ffffff'
  },
  bone: {
    a: '#f5f0e5',
    b: '#cdc4b1',
    m: '#f2c44c'
  },
  stone: {
    a: '#adb2bf',
    b: '#787e90',
    m: '#ecd9a8'
  },
  leather: {
    a: '#bd7c42',
    b: '#885326',
    m: '#f2c44c'
  },
  pink: {
    a: '#ffb5c9',
    b: '#ee7c9e',
    m: '#fff3b8'
  },
  orange: {
    a: '#ffa24a',
    b: '#de711b',
    m: '#fff3b8'
  },
  violet: {
    a: '#b993ff',
    b: '#7c54d6',
    m: '#f2c44c'
  }
});
const BQG_ACCENTS = Object.freeze({
  green: '#58b45a',
  red: '#e5483f',
  blue: '#3f78e0',
  gold: '#f2c44c',
  violet: '#a66bff',
  sky: '#59b9ff',
  white: '#ffffff',
  pink: '#ff8fb0',
  dark: '#2b1a10'
});
const bqP = (d, f, o) => ({
  t: 'p',
  d,
  f,
  ...(o || {})
});
const bqC = (cx, cy, r, f, o) => ({
  t: 'c',
  cx,
  cy,
  r,
  f,
  ...(o || {})
});
const bqR = (x, y, w, h, rx, f, o) => ({
  t: 'r',
  x,
  y,
  w,
  h,
  rx,
  f,
  ...(o || {})
});
const bqL = (d, f, w, o) => ({
  t: 'l',
  d,
  f,
  w,
  ...(o || {})
});
const bqH = (d, o) => ({
  t: 'h',
  d,
  ...(o || {})
});
const bqRing = (cx, cy, r1, r2) => `M${cx} ${cy - r1}a${r1} ${r1} 0 1 0 .01 0ZM${cx} ${cy - r2}a${r2} ${r2} 0 1 0 .01 0Z`;
const bqStar = (cx, cy, r1, r2, n = 5) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? r2 : r1,
      a = Math.PI * i / n - Math.PI / 2;
    d += `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }
  return `${d}Z`;
};
const BQG_ROT = 'rotate(40 32 32)';
const BQG_FORMS = Object.freeze({
  sword: {
    rot: 1,
    s: [bqP('M32 2L39 11V41H25V11Z', 'a'), bqH('M29.5 13V38'), bqR(17, 40, 30, 6, 3, 'c'), bqR(28.5, 46, 7, 10, 2, 'b'), bqC(32, 59, 4, 'm')]
  },
  dagger: {
    rot: 1,
    s: [bqP('M32 8C41 17 41 30 37 41H27C27 29 27 17 32 8Z', 'a'), bqH('M31 16C30 24 30 32 30.5 38'), bqR(21, 40, 22, 5, 2.5, 'm'), bqR(28.5, 45, 7, 11, 2, 'b'), bqC(32, 58, 3.5, 'c')]
  },
  axe: {
    rot: 1,
    s: [bqR(29.5, 8, 5, 52, 2.5, 'b'), bqP('M34 9C49 6 58 18 55 33C47 28 41 28 34 31Z', 'a'), bqH('M38 13C46 12 51 18 51 26'), bqR(27.5, 13, 9, 5, 2, 'c'), bqR(27.5, 23, 9, 5, 2, 'c')]
  },
  mallet: {
    rot: 1,
    s: [bqR(29.5, 22, 5, 40, 2.5, 'b'), bqR(11, 5, 42, 21, 7, 'a'), bqR(17, 5, 6, 21, 0, 'c'), bqR(41, 5, 6, 21, 0, 'c'), bqH('M26 10H38')]
  },
  fork: {
    rot: 1,
    s: [bqR(30, 24, 4, 38, 2, 'b'), bqP('M21 3V16C21 26 43 26 43 16V3H37V15C37 20 27 20 27 15V3Z', 'a'), bqH('M24 5V15'), bqR(26.5, 24, 11, 5, 2, 'c')]
  },
  rod: {
    rot: 1,
    s: [bqR(29.5, 12, 5, 40, 2.5, 'a'), bqH('M31 18V46'), bqC(32, 9, 7.5, 'm'), bqL('M27 10H37', 'k', 1.5, {
      bare: 1
    }), bqC(32, 55, 7.5, 'm'), bqL('M27 56H37', 'k', 1.5, {
      bare: 1
    })]
  },
  sticks: {
    s: [bqR(29, 8, 6, 46, 3, 'a', {
      tr: 'rotate(28 32 32)'
    }), bqR(29, 8, 6, 46, 3, 'a', {
      tr: 'rotate(-28 32 32)'
    }), bqC(42.3, 12.6, 6, 'c'), bqC(21.7, 12.6, 6, 'c'), bqH('M40.5 10.5a3 3 0 0 1 3 0')]
  },
  bow: {
    s: [bqL('M22 6Q56 32 22 58', 'a', 6), bqL('M22 6V58', 'm', 1.5, {
      bare: 1
    }), bqL('M8 32H44', 'b', 3), bqP('M42 25L57 32L42 39Z', 'c'), bqL('M37 26.5Q39.5 32 37 37.5', 'c', 7)]
  },
  gauntlet: {
    s: [bqR(19, 45, 28, 14, 4, 'b'), bqP('M18 22C18 12 26 7 35 7C45 7 51 14 51 24V38H18Z', 'a'), bqP('M18 26C11 26 9 33 13 38H18Z', 'a'), bqC(25, 18, 3.2, 'm'), bqC(33.5, 15, 3.2, 'm'), bqC(42, 17.5, 3.2, 'm'), bqR(15, 36, 38, 10, 3, 'c'), bqH('M24 28H44')]
  },
  pouch: {
    s: [bqL('M32 15C22 0 42 0 32 15', 'c', 2.5), bqP('M20 16H44L48 56Q32 61 16 56Z', 'a'), bqR(18.5, 14, 27, 7, 3, 'b'), bqR(26, 27, 12, 21, 2.5, 'm'), bqC(32, 17.5, 3, 'c'), bqH('M21 26L19.5 50')]
  },
  kite: {
    s: [bqP('M32 4L55 12V30C55 45 44 55 32 60C20 55 9 45 9 30V12Z', 'a'), bqP('M32 13L47 18V30C47 40 40 47 32 51C24 47 17 40 17 30V18Z', 'b'), bqC(32, 30, 6.5, 'c'), bqH('M14 16L30 10')]
  },
  round: {
    s: [bqC(32, 32, 27, 'a'), bqC(32, 32, 19, 'b'), bqC(32, 32, 7, 'c'), bqC(32, 9.5, 2.2, 'm'), bqC(32, 54.5, 2.2, 'm'), bqC(9.5, 32, 2.2, 'm'), bqC(54.5, 32, 2.2, 'm'), bqH('M13 22A22 22 0 0 1 24 12')]
  },
  flower: {
    s: [bqL('M32 36V60', 'g', 4), bqP('M32 52C24 52 18 46 18 42C26 42 32 46 32 52Z', 'g'), bqP('M32 54C40 54 46 48 46 44C38 44 32 48 32 54Z', 'g'), ...[0, 1, 2, 3, 4].map(i => bqC(32 + 11.5 * Math.sin(i * 2 * Math.PI / 5), 24 - 11.5 * Math.cos(i * 2 * Math.PI / 5), 9, 'a')), bqC(32, 24, 7, 'c')]
  },
  bell: {
    s: [bqL('M32 3V14', 'c', 3), bqR(27.5, 12, 9, 7, 2.5, 'm'), bqC(32, 37, 21, 'a'), bqL('M17 41H47', 'k', 3, {
      bare: 1
    }), bqC(32, 48, 3.2, 'k', {
      flat: 1
    }), bqH('M17 29A16 16 0 0 1 28 19')]
  },
  pendant: {
    s: [bqL('M12 5Q32 32 52 5', 'm', 2.5), bqC(32, 39, 19, 'a'), bqL('M32 39m-9 0a9 9 0 1 1 9 9a5.5 5.5 0 1 1 -5.5 -5.5', 'c', 3, {
      bare: 1
    }), bqH('M19 31A15 15 0 0 1 27 24')]
  },
  moon: {
    s: [bqP('M41 5A27 27 0 1 0 56 45A21 21 0 1 1 41 5Z', 'a'), bqC(43, 29, 6.5, 'c'), bqH('M14 24A20 20 0 0 1 24 12'), bqP(bqStar(52, 14, 5, 2, 4), 'm')]
  },
  acorn: {
    s: [bqL('M32 6L20 26M32 6L44 26M32 6V40', 'c', 2.5), ...[[20, 30], [44, 30], [32, 44]].flatMap(([x, y]) => [bqP(`M${x - 8} ${y}C${x - 8} ${y + 15} ${x + 8} ${y + 15} ${x + 8} ${y}Z`, 'a'), bqP(`M${x - 10} ${y + 1}A10 8 0 0 1 ${x + 10} ${y + 1}Z`, 'b')])]
  },
  feathers: {
    s: [bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', {
      tr: 'rotate(-22 32 52)'
    }), bqP('M32 4C43 15 43 38 32 52C21 38 21 15 32 4Z', 'a', {
      tr: 'rotate(22 32 52)'
    }), bqL('M32 52L20 12', 'b', 1.5, {
      bare: 1
    }), bqL('M32 52L44 12', 'b', 1.5, {
      bare: 1
    }), bqC(32, 53, 6, 'c')]
  },
  vest: {
    s: [bqP('M18 7H26Q32 16 38 7H46L55 20L48 27V57H16V27L9 20Z', 'a'), bqR(16, 44, 32, 6, 0, 'b'), bqR(27.5, 42.5, 9, 9, 2, 'm'), bqH('M21 28V40')]
  },
  ring: {
    s: [bqP(bqRing(32, 41, 18, 11), 'm', {
      even: 1
    }), bqR(22, 4, 20, 20, 5, 'c'), bqC(28, 10, 1.8, 'w', {
      flat: 1
    }), bqC(36, 18, 1.8, 'w', {
      flat: 1
    }), bqC(32, 14, 1.8, 'w', {
      flat: 1
    })]
  },
  horn: {
    s: [bqP('M7 45C7 26 26 11 57 7C53 28 40 49 20 55Z', 'a'), bqP('M7 45C11 40 20 44 20 55C13 55 7 51 7 45Z', 'b'), bqL('M35 15C41 22 45 30 45 39', 'm', 4), bqH('M14 36C20 26 30 19 40 15')]
  },
  mask: {
    s: [bqP('M14 17L5 2L25 10Z', 'c'), bqP('M50 17L59 2L39 10Z', 'c'), bqP('M9 14H55V32C55 49 43 58 32 61C21 58 9 49 9 32Z', 'a'), bqP('M15 28Q22 23 28 30Q22 34 15 28Z', 'k', {
      flat: 1
    }), bqP('M49 28Q42 23 36 30Q42 34 49 28Z', 'k', {
      flat: 1
    }), bqL('M32 38V49', 'c', 3, {
      bare: 1
    }), bqL('M19 42L24 46M45 42L40 46', 'c', 2.5, {
      bare: 1
    })]
  },
  ribbon: {
    s: [bqP('M28 30L17 59L32 49Z', 'b'), bqP('M36 30L47 59L32 49Z', 'b'), bqP('M32 26L5 9V43Z', 'a'), bqP('M32 26L59 9V43Z', 'a'), bqR(25, 19, 14, 14, 4.5, 'c'), bqH('M9 16V34'), bqH('M55 16V34')]
  },
  earring: {
    s: [...[19, 45].flatMap(x => [bqP(bqRing(x, 13, 10.5, 5), 'm', {
      even: 1
    }), bqP(`M${x} 24C${x + 10} 37 ${x + 8} 53 ${x} 53C${x - 8} 53 ${x - 10} 37 ${x} 24Z`, 'a'), bqH(`M${x - 3} 34C${x - 4.5} 40 ${x - 4} 45 ${x - 2} 48`)])]
  },
  crown: {
    s: [bqP('M7 52V20L20 34L30 9L40 30L45 25L52 38L43 44L48 52Z', 'a'), bqR(7, 45, 38, 8, 2, 'b'), bqC(22, 49, 3.5, 'c'), bqC(30, 12, 3, 'c'), bqH('M11 28V42')]
  },
  wreath: {
    s: [bqP(bqRing(32, 34, 24, 15), 'g', {
      even: 1
    }), ...[0, 1, 2, 3, 4, 5].flatMap(i => {
      const x = 32 + 19.5 * Math.sin(i * Math.PI / 3),
        y = 34 - 19.5 * Math.cos(i * Math.PI / 3);
      return [bqC(x, y, 7, i % 2 ? 'c' : 'a'), bqC(x, y, 2.5, 'm', {
        flat: 1
      })];
    })]
  },
  scarf: {
    s: [bqP('M36 22C50 30 52 44 59 52L46 58C42 46 36 38 29 28Z', 'b'), bqP('M8 14C22 7 42 7 56 14L51 30C40 23 24 23 13 30Z', 'a'), bqL('M17 18C27 14 37 14 47 18', 'c', 2.5, {
      bare: 1
    }), bqL('M44 40L52 37', 'c', 2.5, {
      bare: 1
    })]
  },
  bangle: {
    s: [bqP(bqRing(32, 32, 26, 16), 'a', {
      even: 1
    }), bqL('M13 22A22 22 0 0 1 24 12', 'w', 2.5, {
      bare: 1,
      op: 0.5
    }), bqC(32, 11, 3.5, 'c'), bqC(11, 32, 3.5, 'c'), bqC(53, 32, 3.5, 'c'), bqC(32, 53, 3.5, 'c')]
  },
  brooch: {
    s: [bqP(bqStar(32, 33, 28, 12), 'a'), bqC(32, 34, 8, 'c'), bqH('M29 31a4 4 0 0 1 4 -2')]
  },
  twinbell: {
    s: [...[[19, -12], [45, 12]].flatMap(([x, r]) => [bqR(x - 3, 4, 6, 26, 3, 'b', {
      tr: `rotate(${r} ${x} 36)`
    }), bqP(`M${x - 11} 42C${x - 11} 24 ${x + 11} 24 ${x + 11} 42L${x + 14} 49H${x - 14}Z`, 'a', {
      tr: `rotate(${r} ${x} 36)`
    }), bqC(x, 52, 3.5, 'c', {
      tr: `rotate(${r} ${x} 36)`
    })])]
  },
  notestaff: {
    rot: 1,
    s: [bqR(30, 20, 4, 42, 2, 'b'), bqP(bqRing(32, 13, 12, 6), 'a', {
      even: 1
    }), bqC(32, 13, 3.6, 'c'), bqR(27, 26, 10, 5, 2, 'm')]
  },
  wing: {
    s: [bqP('M55 5C30 5 9 22 7 47L16 57C22 50 30 51 34 45C41 43 45 37 46 31C53 25 57 16 55 5Z', 'a'), bqL('M16 56C24 40 36 24 51 9', 'b', 2.5, {
      bare: 1
    }), bqL('M34 45C36 38 40 31 46 31M24 50C27 44 31 41 34 45', 'b', 1.5, {
      bare: 1
    }), bqH('M14 40C18 26 30 14 46 9')]
  },
  baton: {
    rot: 1,
    s: [bqR(29.5, 8, 5, 38, 2.5, 'a'), bqP('M32 40C41 43 43 57 32 62C21 57 23 43 32 40Z', 'b'), bqH('M28.5 47C27.5 51 28.5 55 30.5 57'), bqP(bqStar(32, 8, 9, 3.8), 'c')]
  },
  glass: {
    s: [bqP('M16 12H48C48 24 36 28 36 32C36 36 48 40 48 52H16C16 40 28 36 28 32C28 28 16 24 16 12Z', 'w'), bqP('M20 13H44C44 20 38 24 34 27H30C26 24 20 20 20 13Z', 'c', {
      flat: 1
    }), bqC(32, 37, 1.6, 'c', {
      flat: 1
    }), bqC(32, 43, 1.6, 'c', {
      flat: 1
    }), bqR(11, 5, 42, 8, 3, 'a'), bqR(11, 51, 42, 8, 3, 'a')]
  },
  metronome: {
    s: [bqP('M24 5H40L51 55H13Z', 'a'), bqP('M27 12H37L44 47H20Z', 'm'), bqL('M32 47L41 14', 'k', 2.5, {
      bare: 1
    }), bqR(35, 22, 8, 6, 2, 'c', {
      tr: 'rotate(15 39 25)'
    }), bqR(10, 52, 44, 8, 3, 'b')]
  },
  bookmark: {
    s: [bqL('M32 44V60', 'c', 3.5), bqP('M19 4H45V52L32 43L19 52Z', 'a'), bqL('M24 14H40M24 20H40M24 26H40', 'b', 1.5, {
      bare: 1
    }), bqC(29, 35, 3.2, 'k', {
      flat: 1
    }), bqL('M32 35V26', 'k', 2, {
      bare: 1
    })]
  },
  leafflute: {
    s: [bqP('M7 41C13 18 40 7 59 9C55 31 36 51 14 51Z', 'a'), bqL('M12 47C26 32 40 20 56 12', 'b', 2.5, {
      bare: 1
    }), bqC(12, 45, 6.5, 'b'), bqH('M16 32C22 22 32 16 44 13')]
  },
  drum: {
    s: [bqP('M11 22V44A21 9 0 0 0 53 44V22Z', 'a'), bqL('M11 30L20 46L29 32L38 48L46 32L53 44', 'c', 2.5, {
      bare: 1
    }), bqP('M11 22A21 9 0 0 0 53 22A21 9 0 0 0 11 22Z', 'm'), bqH('M20 21A14 5 0 0 1 34 17')]
  },
  castanet: {
    s: [bqP('M9 37C9 57 55 57 55 37Z', 'b', {
      tr: 'rotate(8 32 37)'
    }), bqP('M9 31C9 9 55 9 55 31Z', 'a', {
      tr: 'rotate(-10 32 31)'
    }), bqC(32, 16, 4, 'c', {
      tr: 'rotate(-10 32 31)'
    }), bqH('M16 24C20 16 28 13 36 13', {
      tr: 'rotate(-10 32 31)'
    })]
  }
});
const BEAT_QUEST_GEAR_LOOKS = Object.freeze({
  plain_sword: ['sword', 'wood', 'green'],
  combo_gauntlet: ['gauntlet', 'leather', 'red'],
  drum_stick: ['sticks', 'wood', 'red'],
  string_bow: ['bow', 'wood', 'violet'],
  village_mallet: ['mallet', 'wood', 'white'],
  stone_axe: ['axe', 'stone', 'green'],
  iron_sword: ['sword', 'iron', 'blue'],
  hunter_dagger: ['dagger', 'iron', 'red'],
  fork_spear: ['fork', 'silver', 'sky'],
  bell_rod: ['rod', 'red', 'gold'],
  plain_charm: ['pouch', 'leaf', 'white'],
  heavy_shield: ['kite', 'iron', 'gold'],
  heal_flower: ['flower', 'bone', 'gold'],
  bell_charm: ['bell', 'gold', 'red'],
  stone_pendant: ['pendant', 'stone', 'sky'],
  moon_charm: ['moon', 'silver', 'blue'],
  wood_shield: ['round', 'wood', 'green'],
  acorn_charm: ['acorn', 'wood', 'red'],
  feather_charm: ['feathers', 'bone', 'sky'],
  leather_vest: ['vest', 'leather', 'gold'],
  gamble_ring: ['ring', 'gold', 'red'],
  mu_horn: ['horn', 'dark', 'violet'],
  cursed_mask: ['mask', 'bone', 'violet'],
  ribbon: ['ribbon', 'red', 'gold'],
  earring: ['earring', 'sky', 'gold'],
  crown_shard: ['crown', 'gold', 'red'],
  flower_crown: ['wreath', 'pink', 'white'],
  traveler_scarf: ['scarf', 'orange', 'white'],
  wood_bangle: ['bangle', 'wood', 'green'],
  star_brooch: ['brooch', 'gold', 'blue'],
  twin_bell: ['twinbell', 'gold', 'red'],
  hold_staff: ['notestaff', 'wood', 'blue'],
  flick_wing: ['wing', 'sky', 'white'],
  conductor_baton: ['baton', 'silver', 'gold'],
  reverse_glass: ['glass', 'gold', 'violet'],
  metronome: ['metronome', 'wood', 'red'],
  score_mark: ['bookmark', 'bone', 'red'],
  grass_flute: ['leafflute', 'leaf', 'gold'],
  small_drum: ['drum', 'red', 'gold'],
  castanet: ['castanet', 'red', 'blue']
});
const bqgShape = (sh, i, pal) => {
  const fill = sh.f === 'k' ? BQG_INK : sh.f === 'w' ? '#f7f4ec' : sh.f === 'g' ? '#58b45a' : pal[sh.f] || pal.a;
  const line = sh.flat ? {} : {
    stroke: BQG_INK,
    strokeWidth: 2.6,
    strokeLinejoin: 'round'
  };
  const tr = sh.tr ? {
    transform: sh.tr
  } : {};
  if (sh.t === 'p') return React.createElement("path", _extends({
    key: i,
    d: sh.d,
    fill: fill
  }, sh.even ? {
    fillRule: 'evenodd'
  } : {}, line, tr));
  if (sh.t === 'c') return React.createElement("circle", _extends({
    key: i,
    cx: sh.cx,
    cy: sh.cy,
    r: sh.r,
    fill: fill
  }, line, tr));
  if (sh.t === 'r') return React.createElement("rect", _extends({
    key: i,
    x: sh.x,
    y: sh.y,
    width: sh.w,
    height: sh.h,
    rx: sh.rx,
    fill: fill
  }, line, tr));
  if (sh.t === 'h') return React.createElement("path", _extends({
    key: i,
    d: sh.d,
    fill: "none",
    stroke: "#fff",
    strokeOpacity: ".55",
    strokeWidth: "2.4",
    strokeLinecap: "round"
  }, tr));
  return React.createElement("g", _extends({
    key: i
  }, tr, {
    fill: "none",
    strokeLinecap: "round",
    strokeLinejoin: "round"
  }), sh.bare ? null : React.createElement("path", {
    d: sh.d,
    stroke: BQG_INK,
    strokeWidth: sh.w + 4
  }), React.createElement("path", _extends({
    d: sh.d,
    stroke: fill,
    strokeWidth: sh.w
  }, sh.op ? {
    strokeOpacity: sh.op
  } : {})));
};
const BeatQuestGearIcon = ({
  baseId,
  look: lookIn = null,
  className = '',
  style
}) => {
  const look = lookIn || BEAT_QUEST_GEAR_LOOKS[baseId] || ['pouch', 'stone', 'white'];
  const form = BQG_FORMS[look[0]] || BQG_FORMS.pouch;
  const pal = {
    ...(BQG_MATS[look[1]] || BQG_MATS.stone),
    c: BQG_ACCENTS[look[2]] || BQG_ACCENTS.gold
  };
  return React.createElement("svg", {
    className: className,
    style: style,
    viewBox: "-2 -2 68 68",
    "aria-hidden": "true",
    focusable: "false"
  }, React.createElement("g", {
    transform: form.rot ? BQG_ROT : undefined
  }, form.s.map((sh, i) => bqgShape(sh, i, pal))));
};
const BQG_WEAPON_FORM_LOOK = Object.freeze({
  sword: 'sword',
  dagger: 'dagger',
  stick: 'sticks',
  bell: 'bell',
  staff: 'rod',
  bow: 'bow',
  gauntlet: 'gauntlet',
  spear: 'fork',
  flute: 'leafflute',
  axe: 'axe',
  fan: 'wing',
  whip: 'ribbon',
  baton: 'baton',
  claw: 'gauntlet',
  hammer: 'mallet',
  katana: 'sword',
  chakram: 'bangle',
  greatsword: 'sword',
  tome: 'bookmark',
  scythe: 'axe'
});
const BQG_WEAPON_RARITY_LOOK = Object.freeze({
  N: ['wood', 'green'],
  U: ['iron', 'blue'],
  R: ['silver', 'violet'],
  L: ['gold', 'red']
});
const bqgWeaponLook = w => [BQG_WEAPON_FORM_LOOK[w.form] || 'sword', ...(BQG_WEAPON_RARITY_LOOK[w.rarity] || BQG_WEAPON_RARITY_LOOK.N)];
const BeatQuestWeaponTile = ({
  w,
  on = false,
  onClick,
  ...rest
}) => React.createElement("button", _extends({
  type: "button"
}, rest, {
  className: `mhqg-tile r${w.rarity}`,
  "aria-pressed": on,
  "aria-label": beatQuestWeaponName(w),
  onClick: onClick
}), React.createElement(BeatQuestGearIcon, {
  look: bqgWeaponLook(w)
}), w.plus ? React.createElement("i", {
  className: "pl num"
}, "+", w.plus) : null, w.star > 1 ? React.createElement("i", {
  className: "st num"
}, "★", w.star) : null, w.lock ? BQG_LOCK : null);
const BEAT_QUEST_GEAR_CSS = `
.mhqg{--rc:#e2e8f0;--g:16px;position:relative;display:flex;flex-direction:column;height:100%;min-height:0;color:#eef2ff;background:#0b1024;font-weight:700}
.mhqg .num{font-variant-numeric:tabular-nums}
.mhqg-hd{padding:8px var(--g) 0;flex:none}
.mhqg .rN{--rc:#e2e8f0}.mhqg .rU{--rc:#60a5fa}.mhqg .rR{--rc:#c084fc}.mhqg .rL{--rc:#fb923c}
.mhqg-who{display:flex;gap:6px;padding:0 var(--g) 6px;flex:none}
.mhqg-who button{flex:1;min-width:0;min-height:52px;display:flex;align-items:center;gap:6px;padding:0 8px;border:1px solid #343e66;border-radius:12px;background:#161d38;color:inherit;font-size:13px;font-weight:900;text-align:left;overflow:hidden}
.mhqg-who button[aria-pressed="true"]{border:2px solid #fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-who img{width:36px;height:36px;border-radius:999px;background:#1b2340;object-fit:cover;flex:none}
.mhqg-who span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
.mhqg-who small{display:block;font-size:10px;font-weight:700;color:#9aa6c8}
.mhqg-hero{flex:1 1 0;min-height:100px;position:relative;margin:0 var(--g);border:1px solid #343e66;border-radius:16px;overflow:hidden;background:#0a0f20}
.mhqg-hero.short{min-height:0}
.mhqg-hero .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:brightness(.45) saturate(.8)}
.mhqg-hero .mon{position:absolute;left:0;bottom:0;width:100%;height:92%;display:flex;align-items:flex-end;justify-content:center}
.mhqg-hero .mon img,.mhqg-hero .mon canvas{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom}
.mhqg-hero .type{position:absolute;right:8px;top:8px;height:32px;padding:0 10px;line-height:32px;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .type b{font-size:13px;font-weight:900;margin-left:6px}
.mhqg-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:6px var(--g) 0;flex:none}
.mhqg-stats div{border:1px solid #343e66;border-radius:12px;background:#161d38;padding:3px 0 2px;text-align:center;white-space:nowrap}
.mhqg-stats span{display:block;font-size:10px;color:#9aa6c8;line-height:13px}
.mhqg-stats b{display:block;font-size:20px;font-weight:900;line-height:24px}
.mhqg-stats em{display:block;font-style:normal;font-size:11px;line-height:13px;height:13px}
.mhqg .up{color:#fde047}.mhqg .down{color:#f87171}
.mhqg-slots{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:8px var(--g) 0;flex:none}
.mhqg-slots figure{margin:0;min-width:0}
.mhqg-slots figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-slots p{margin:2px 0 0;font-size:11px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;color:var(--rc)}
.mhqg-slots figure.set .mhqg-tile{box-shadow:0 0 0 2px #facc15}
.mhqg-slots .pv,.mhqg-subs .pv{display:block;font-size:10px;font-weight:900;line-height:14px;height:14px;text-align:center;color:#fde047;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-slots.five{gap:6px 8px}
.mhqg-subs{grid-column:2/5;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding-left:8px;border-left:2px solid #343e66}
.mhqg-subs figure{margin:0;min-width:0}
.mhqg-subs figcaption{font-size:10px;color:#9aa6c8;text-align:center;line-height:14px;height:14px;white-space:nowrap}
.mhqg-subs .mhqg-tile{width:74%;margin:0 auto}
.mhqg-subs p{margin:2px 0 0;font-size:10px;text-align:center;height:16px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--rc)}
.mhqg-set{grid-column:1/-1;display:flex;justify-content:center;gap:12px;padding-top:4px;border-top:2px solid #343e66;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap}
.mhqg-set:has(.on){border-top-color:#facc15}
.mhqg-set span.on{color:#fde047}
.mhqg-d .nm .set{display:flex;flex-direction:column;margin-top:4px;color:#fde047;line-height:16px}
.mhqg-d .nm .set b{font-size:12px;line-height:16px;color:#fde047}.mhqg-d .nm .set em{font-style:normal}
.mhqg-d .nm .set small{font-size:11px;color:#cbd5e1}
.mhqg-tile{position:relative;display:block;width:100%;aspect-ratio:1;padding:0;border:2px solid var(--rc);border-radius:12px;background:#0d1228;box-shadow:0 3px 0 #05070f;color:inherit;-webkit-tap-highlight-color:transparent}
.mhqg-tile:active{transform:translateY(2px);box-shadow:0 1px 0 #05070f}
.mhqg-tile.rU{background:#0c1730}.mhqg-tile.rR{background:#1a1133}.mhqg-tile.rL{background:#2a1708}
.mhqg-tile.rL::before{content:'';position:absolute;inset:0;border-radius:10px;background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(251,146,60,.2) 0 12deg,transparent 12deg 30deg)}
.mhqg-tile > svg:not(.lk){position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:1px}
.mhqg-tile.dim{opacity:.4}
.mhqg-tile .own{position:absolute;left:2px;bottom:2px;width:20px;height:20px;border-radius:999px;border:1px solid #fff;background:#1b2340;object-fit:cover}
.mhqg-tile .cmp{position:absolute;right:2px;bottom:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85)}
.mhqg-tile .lk{position:absolute;left:50%;bottom:2px;width:14px;height:14px;margin-left:-7px}
.mhqg-tile .dot{position:absolute;left:-5px;top:-5px;width:12px;height:12px;border-radius:999px;background:#ef4444;border:2px solid #0b1024}
.mhqg-tile.empty{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.empty::after{content:'+';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;padding:10px var(--g);align-content:start}
.mhqg-ft{display:flex;gap:8px;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));flex:none;border-top:1px solid #343e66;background:#10162c;margin-top:8px}
.mhqg-ft > *{flex:1;min-width:0}
.mhqg-pick{flex:none;margin-top:8px;border-top:2px solid #e8bc62;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-pick .tools{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;white-space:nowrap}
.mhqg-pick .tools b{font-size:16px;font-weight:900;flex:1}
.mhqg-now{margin:6px var(--g) 0;padding:6px 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;min-height:62px}
.mhqg-now b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-now span{display:block;font-size:11px;line-height:16px;min-height:16px}
.mhqg-now .cost{color:#fca5a5}
.mhqg-pick .mhqg-grid{max-height:calc((100vw - var(--g)*2 - 24px)/2 + 30px);max-height:min(calc((100vw - var(--g)*2 - 24px)/2 + 30px),200px);overflow-y:auto}
.mhqg-none{padding:16px var(--g);font-size:11px;color:#9aa6c8;text-align:center}
.mhqg-tabs{display:flex;gap:4px;padding:0 var(--g);flex:none;border-bottom:1px solid #343e66}
.mhqg-tabs button{position:relative;flex:1;min-width:0;min-height:44px;padding:0;border:1px solid #343e66;border-bottom:0;border-radius:12px 12px 0 0;background:#10162c;color:#9aa6c8;font-size:11px;font-weight:700;white-space:nowrap}
.mhqg-tabs button[aria-pressed="true"]{background:#161d38;color:#eef2ff;border-top:3px solid #e8bc62}
.mhqg-tabs small{font-size:10px;margin-left:3px;color:#9aa6c8}
.mhqg-tabs i{position:absolute;right:2px;top:2px;min-width:16px;height:16px;border-radius:999px;background:#dc2626;color:#fff;font-style:normal;font-size:10px;line-height:16px;text-align:center}
.mhqg-quick{display:flex;align-items:center;gap:8px;padding:8px var(--g) 0;background:#161d38;flex:none}
.mhqg .mhg-chip{min-width:44px;justify-content:center}
.mhqg-quick .mhg-seg > button{flex:0 0 auto;padding:0 10px}
.mhqg-quick .cnt{font-size:13px;white-space:nowrap}
.mhqg-list{flex:1;min-height:0;overflow-y:auto;background:#161d38;padding-bottom:var(--mh-sa-bottom,0px)}
.mhqg-d{--rc:#e2e8f0;color:#eef2ff;font-weight:700}
.mhqg-d.rU{--rc:#60a5fa}.mhqg-d.rR{--rc:#c084fc}.mhqg-d.rL{--rc:#fb923c}
.mhqg-d .top{display:flex;gap:10px;align-items:center}
.mhqg-d .top .mhqg-tile{width:72px;flex:none}
.mhqg-d .nm{min-width:0;flex:1}
.mhqg-d .nm b{display:block;font-size:16px;font-weight:900;line-height:1.3;color:var(--rc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-d .nm span{display:block;font-size:11px;color:#9aa6c8;white-space:nowrap;line-height:16px}
.mhqg-d .ops{display:flex;flex-direction:column;gap:10px}
.mhqg-d .ops .on{border:2px solid #fde047;color:#fde047}
.mhqg-d .tbl{margin-top:8px;border:1px solid #343e66;border-radius:12px;overflow:hidden;background:#10162c}
.mhqg-d .tbl div{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(0,1.2fr);align-items:center;min-height:26px;padding:0 8px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-d .tbl div:first-child{border-top:0;min-height:22px;font-size:10px;color:#9aa6c8;background:#0a0f20}
.mhqg-d .tbl span{text-align:right;overflow:hidden;text-overflow:ellipsis}
.mhqg-d .tbl span:first-child{text-align:left;font-size:11px;color:#9aa6c8}
.mhqg-d .tbl em{font-style:normal;font-size:11px;margin-left:3px}
.mhqg-d .insc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px}
.mhqg-d .insc i{font-style:normal;font-size:11px;color:#9aa6c8;width:100%;line-height:14px}
.mhqg-d .insc span{font-size:11px;line-height:24px;height:24px;padding:0 8px;border:1px solid var(--rc);border-radius:8px;background:#10162c;white-space:nowrap}
.mhqg-d .insc span.none{border-color:#343e66;color:#9aa6c8;min-width:44px;text-align:center}
.mhqg-d .fx{margin-top:8px;padding:8px 10px;border:1px solid var(--rc);border-radius:12px;background:#10162c;font-size:13px}
.mhqg-d .fx p{display:flex;gap:6px;margin:0;line-height:20px}
.mhqg-d .fx i{font-style:normal;font-size:11px;flex:none;width:50px;color:#9aa6c8;white-space:nowrap}
.mhqg-d .fx .cost{color:#fca5a5}
.mhqg-d .fx.cur{border-color:#343e66}
.mhqg-d .foot2{display:flex;gap:8px;width:100%}
.mhqg-d .foot2 > *{flex:1;min-width:0}
.mhqg-quick .tools{margin-left:auto;display:flex;gap:6px;align-items:center}
.mhqg .mhg-chip.on{border:2px solid #fde047;color:#fde047}
.mhqg-active{display:flex;gap:6px;align-items:center;padding:8px var(--g) 0;background:#161d38;flex:none;white-space:nowrap;overflow:hidden}
.mhqg-active .x{color:#9aa6c8;margin-left:3px}
.mhqg-active .cnt{margin-left:auto;font-size:11px;color:#9aa6c8}
.mhqg-f h4{margin:0 0 6px;font-size:11px;font-weight:700;color:#9aa6c8;line-height:16px}
.mhqg-f .cs{display:flex;flex-wrap:wrap;gap:12px 6px;margin-bottom:14px}
.mhqg-f .rc{border-color:var(--rc);color:var(--rc)}
.mhqg-f .mhg-chip[aria-pressed="true"]{border:2px solid #fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-tabs.two button{line-height:14px}
.mhqg-tabs.two small{display:block;margin:0;line-height:12px}
.mhqg-bar{height:6px;border-radius:3px;background:#05070f;overflow:hidden;margin:0 var(--g) 8px;flex:none}
.mhqg-bar i{display:block;height:100%;background:#e8bc62}
.mhqg-grid.g5{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.mhqg-cx{min-width:0}
.mhqg-cx p{margin:1px 0 0;font-size:10px;line-height:14px;height:14px;text-align:center;white-space:nowrap;overflow:hidden;color:#9aa6c8}
.mhqg-tile.unk{border:1px solid #343e66;background:#10162c;box-shadow:none}
.mhqg-tile.unk > svg{filter:brightness(0);opacity:.5}
.mhqg-tile.unk::after{content:'？';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:900;color:#9aa6c8}
.mhqg-tile .got{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-hint{display:flex;gap:10px;align-items:center;padding:8px var(--g) calc(8px + var(--mh-sa-bottom,0px));border-top:1px solid #343e66;background:#10162c;flex:none;min-height:62px}
.mhqg-hint .mhqg-tile{width:44px;flex:none}
.mhqg-hint div{min-width:0}
.mhqg-hint b{display:block;font-size:13px;font-weight:900;line-height:18px;color:var(--rc);white-space:nowrap}
.mhqg-hint span{display:block;font-size:11px;line-height:16px;color:#9aa6c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-tile .pl{position:absolute;right:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fff}
.mhqg-tile .chk{position:absolute;inset:0;border-radius:10px;background:rgba(127,29,29,.6);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:20px;font-weight:900;color:#fff}
.mhqg .shard{width:20px;height:20px;flex:none}
.mhqg-mat{display:inline-flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap}
.mhqg-ft.two{align-items:center;margin-top:0}
.mhqg-ft.two > *{flex:0 0 auto}
.mhqg-ft.two .gain{flex:1 1 auto;display:flex;align-items:center;gap:4px;font-size:13px;white-space:nowrap}
.mhqg-ft.two .gain b{font-size:20px;font-weight:900;color:#fde047}
.mhqg-quick .note{margin-left:auto;font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-forge{flex:1;min-height:0;display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;background:#161d38;overflow:hidden}
.mhqg-stage{flex:1 1 0;min-height:110px;position:relative;border:1px solid #343e66;border-radius:16px;background:#0a0f20;overflow:hidden}
.mhqg-stage::before{content:'';position:absolute;left:14%;right:14%;bottom:9%;height:16%;border-radius:50%;background:#1c2444}
.mhqg-stage > svg{position:absolute;left:0;right:0;margin:0 auto;top:17%;height:72%;width:auto;max-width:80%}
.mhqg-stage > svg.pop{animation:mhqgPop .45s ease-out}
.mhqg-stage .cap{position:absolute;left:0;right:0;top:6px;margin:0;text-align:center;font-size:13px;white-space:nowrap}
.mhqg-stage .cap b{color:var(--rc);font-weight:900;margin-right:6px}.mhqg-stage .cap span{color:#9aa6c8;font-size:11px}
.mhqg-stage .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-stage .res.ok{color:#fde047;border-color:#fde047}.mhqg-stage .res.fail{color:#9aa6c8;border-color:#55618a}
@keyframes mhqgPop{0%{transform:scale(1)}40%{transform:scale(1.14)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){.mhqg-stage > svg.pop{animation:none}}
.mhqg-step{display:flex;align-items:baseline;justify-content:center;gap:10px;font-size:20px;font-weight:900;white-space:nowrap;line-height:1.3;flex:none}
.mhqg-step small{font-size:13px;color:#9aa6c8}.mhqg-step .to{color:#fde047}
.mhqg-step span.to:not(.num){font-size:13px}
.mhqg-rows{border:1px solid #343e66;border-radius:12px;background:#10162c;overflow:hidden;flex:none}
.mhqg-rows div{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:28px;padding:0 10px;font-size:13px;white-space:nowrap;border-top:1px solid #232b4a}
.mhqg-rows div:first-child{border-top:0}
.mhqg-rows span{font-size:11px;color:#9aa6c8}.mhqg-rows em{font-style:normal}
.mhqg-rate{display:flex;align-items:center;gap:10px;padding:6px 10px;border:2px solid #fde047;border-radius:12px;background:rgba(42,36,10,.35);flex:none}
.mhqg-rate b{font-size:24px;font-weight:900;line-height:1.2;color:#fde047}
.mhqg-rate span{font-size:11px;color:#9aa6c8;white-space:nowrap}
.mhqg-rate p{margin:0 0 0 auto;font-size:11px;text-align:right;white-space:nowrap;line-height:1.4}
.mhqg-mats{display:flex;gap:8px;flex:none}
.mhqg-mats > div{flex:1;min-width:0;display:flex;align-items:center;gap:6px;min-height:44px;padding:0 10px;border:1px solid #343e66;border-radius:12px;background:#10162c;font-size:13px;white-space:nowrap}
.mhqg-mats .shard{width:28px;height:28px}
.mhqg-mats small{display:block;font-size:10px;color:#9aa6c8;line-height:1.2}
.mhqg-mats small b{color:#eef2ff}.mhqg-mats small b.down{color:#f87171}
.mhqg-mats small.wk{color:#7dd3fc;overflow:hidden;text-overflow:ellipsis}
.mhqg-mats > div > span{min-width:0}
.mhqg-warn{margin:0;font-size:11px;color:#fca5a5;text-align:center;white-space:nowrap;flex:none}
.mhqg-tile .st{position:absolute;left:2px;top:2px;font-style:normal;font-size:11px;font-weight:900;line-height:14px;padding:0 3px;border-radius:6px;background:rgba(5,7,15,.85);color:#fb923c}
.mhqg-stage.lit{background:repeating-conic-gradient(from 0deg at 50% 55%,rgba(253,224,71,.14) 0 10deg,transparent 10deg 30deg),#0a0f20}
.mhqg-pair{display:grid;grid-template-columns:64px minmax(0,1fr);gap:10px;align-items:center;flex:none}
.mhqg-pair small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-pair b{display:block;font-size:13px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhqg-pair .cost{display:block;font-size:11px;color:#fca5a5}
.mhqg-boxes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) 20px minmax(0,1fr);gap:8px;align-items:center;flex:none}
.mhqg-boxes .arrow{text-align:center;color:#9aa6c8;font-size:16px}
.mhqg-boxes .mhqg-tile.empty::after{content:''}
.mhqg-boxes > .mhqg-tile > svg{position:absolute;left:11%;top:9%;width:78%;height:78%}
.mhqg-line{display:flex;align-items:center;gap:8px;flex:none;white-space:nowrap}
.mhqg-line small{font-size:11px;color:#9aa6c8;flex:none;width:92px}
.mhqg-line .mhg-seg > button{flex:0 0 auto;padding:0 10px}
.mhqg-list.inner{border:1px solid #343e66;border-radius:12px;background:#10162c;flex:1 1 0;min-height:60px;padding-bottom:0}
.mhqg-forge .mhqg-grid{padding:8px}
.mhqg-list.inner.fit{flex:0 1 auto;max-height:42%}
.mhqg-recv{flex:none;text-align:center}
.mhqg-recv small{display:block;font-size:10px;color:#9aa6c8;line-height:14px}
.mhqg-recv .mhqg-chips{justify-content:center}
@media (max-width:340px){.mhqg-line small{width:auto}.mhqg-forge{gap:6px}}
.mhqg-chips{display:flex;flex-wrap:wrap;gap:4px;margin:3px 0 0}
.mhqg-chips span,.mhqg-chips button{font-size:11px;font-weight:700;line-height:24px;height:24px;padding:0 6px;border:1px solid #55618a;border-radius:8px;background:#10162c;color:#eef2ff;white-space:nowrap;position:relative}
.mhqg-chips button{height:44px;line-height:42px;min-width:44px;padding:0 10px;font-size:13px;box-shadow:0 2px 0 #05070f}
.mhqg-chips button[aria-pressed="true"]{border:2px solid #fde047;color:#fde047;background:#060914;box-shadow:inset 0 2px 0 #000}
.mhqg-chips button:disabled{color:#6b7694;border-color:#2a3350;box-shadow:none}
.mhqg-chips .hot{border:2px solid #fde047;color:#fde047}
.mhqg-chips .none{color:#9aa6c8;border-color:#343e66;min-width:36px;text-align:center}
.mhqg-note{margin:0;font-size:11px;color:#9aa6c8;text-align:center;white-space:nowrap;flex:none}
.mhqg-rows.pick button{display:flex;justify-content:space-between;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 10px;border:0;border-top:1px solid #232b4a;background:none;color:inherit;font-size:13px;font-weight:700;white-space:nowrap}
.mhqg-rows.pick button:first-child{border-top:0}
.mhqg-rows.pick button[aria-pressed="true"]{background:#060914;outline:2px solid #fde047;outline-offset:-2px}
.mhqg-rows.pick button.hot b{color:#fde047}
.mhqg-tabs button{letter-spacing:-.3px}
@media (max-width:340px){.mhqg-rate b{font-size:20px}}
@media (max-width:340px){.mhqg-grid.g5{grid-template-columns:repeat(4,minmax(0,1fr))}}
.mhqg-hero .awk{position:absolute;left:8px;top:8px;height:32px;display:flex;align-items:center;gap:5px;padding:0 10px;margin:0;border-radius:8px;background:rgba(5,7,15,.8);border:1px solid #343e66;font-size:11px;white-space:nowrap}
.mhqg-hero .awk i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #9aa6c8;background:none}
.mhqg-hero .awk i.on{background:#fde047;border-color:#fde047}
.mhqg-hero .go{position:absolute;right:8px;bottom:8px}
.mhqg-hero.a1 .mon > *,.mhqg-hero.a2 .mon > *{filter:drop-shadow(0 0 2px #fde047) drop-shadow(0 0 7px rgba(253,224,71,.75))}
.mhqg-hero.a2 .bg{filter:brightness(.6) saturate(1)}
.mhqg-hero.a2::after{content:'';position:absolute;inset:0;pointer-events:none;background:repeating-conic-gradient(from 0deg at 50% 60%,rgba(253,224,71,.16) 0 10deg,transparent 10deg 30deg)}
.mhqg-hero.a2 .mon,.mhqg-hero.a2 .awk,.mhqg-hero.a2 .type,.mhqg-hero.a2 .go,.mhqg-hero.a2 .res{z-index:1}
.mhqg-hero .mon.pop{animation:mhqgPop .45s ease-out}
.mhqg-hero .res{position:absolute;right:10px;bottom:10px;font-style:normal;font-size:20px;font-weight:900;padding:2px 12px;border-radius:8px;border:2px solid #fde047;color:#fde047;transform:rotate(-6deg);background:rgba(5,7,15,.85)}
.mhqg-awake{display:flex;flex-direction:column;gap:8px;padding:8px var(--g) 0;flex:none}
@media (max-width:340px){.mhqg{--g:10px}.mhqg-who button{min-height:48px;font-size:11px;padding:0 6px;gap:4px}.mhqg-who img{width:30px;height:30px}.mhqg-stats b{font-size:16px;line-height:20px}.mhqg-slots p{font-size:10px;letter-spacing:-.5px}.mhqg-d .top .mhqg-tile{width:60px}}
`;
const BEAT_QUEST_GEAR_WIDE_CSS = `
/* 上の帯で隊員・種類を切り替え、下の帯で確定する。残りの高さを絵と持ち物に使う。 */
[data-beat-quest-gear].mhqg{--g:12px;display:grid;grid-template-columns:39% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;overflow-y:auto}
.mhqg .mhqg-hd{grid-area:1/1;padding-top:4px}
.mhqg .mhqg-who,.mhqg .mhqg-tabs{grid-area:1/2;align-self:center;padding:0 var(--g) 0 0}
.mhqg .mhqg-who button{min-height:46px}
.mhqg .mhqg-hero{grid-area:2/1/4/2;min-height:0;margin-bottom:calc(10px + var(--mh-sa-bottom,0px))}
.mhqg .mhqg-ft{grid-area:3/2;margin-top:0}
.mhqg[data-beat-quest-gear="loadout"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg .mhqg-stats{grid-area:2/2;padding:0 var(--g) 0 0}
.mhqg .mhqg-slots{grid-area:3/2;align-self:center;padding:4px var(--g) 4px 0}
.mhqg .mhqg-slots .mhqg-tile{max-width:106px;margin:auto}
.mhqg .mhqg-slots.five{grid-template-columns:repeat(5,minmax(0,1fr));gap:4px 6px}
.mhqg .mhqg-slots.five .mhqg-tile{max-width:84px}
.mhqg .mhqg-slots.five p{font-size:10px}
.mhqg > .mhqg-subs{grid-area:4/1;align-self:end;border-left:0;border-top:2px solid #343e66;margin:0 var(--g) calc(6px + var(--mh-sa-bottom,0px));padding:2px 0 0}
.mhqg > .mhqg-subs .mhqg-tile{width:54px}
.mhqg[data-beat-quest-gear="loadout"]:has(> .mhqg-subs) .mhqg-ft{align-self:end}
.mhqg .mhqg-slots .mhqg-subs{grid-column:1/-1;grid-template-columns:repeat(3,minmax(0,1fr));border-left:0;border-top:2px solid #343e66;padding:2px 0 0}
.mhqg .mhqg-slots .mhqg-subs .mhqg-tile{width:46px}
.mhqg[data-beat-quest-gear="loadout"]:has(> .mhqg-subs) .mhqg-hero{grid-row:2/4;margin-bottom:4px}
.mhqg[data-beat-quest-gear="loadout"] .mhqg-hero{grid-row:2/5}
.mhqg[data-beat-quest-gear="loadout"] .mhqg-ft{grid-row:4}
.mhqg[data-beat-quest-gear="loadout"]:has(.mhqg-pick){grid-template-columns:43% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto}
.mhqg .mhqg-hero.short[data-beat-quest-gear-hero]{grid-row:2;margin-bottom:4px}
.mhqg:has(.mhqg-pick) .mhqg-stats{grid-area:3/1;padding-inline:var(--g)}
.mhqg:has(.mhqg-pick) .mhqg-slots{grid-area:4/1;padding-inline:var(--g)}
.mhqg .mhqg-pick{grid-area:2/2/5/3;display:flex;flex-direction:column;min-height:0;margin:0}
.mhqg .mhqg-pick .mhqg-grid{min-height:0;max-height:none;overflow-y:auto}
.mhqg .mhqg-awake{grid-area:2/2;overflow-y:auto;padding:4px var(--g) 4px 0}
.mhqg .mhqg-grid,.mhqg .mhqg-grid.g5{grid-template-columns:repeat(auto-fill,minmax(76px,1fr))}
.mhqg[data-beat-quest-gear="inv"]{grid-template-rows:auto auto minmax(0,1fr) auto}
.mhqg .mhqg-quick{grid-area:2/1/3/3;padding-block:2px}
.mhqg:has(.mhqg-active) .mhqg-quick{grid-column:1;padding-right:4px;gap:4px}
.mhqg .mhqg-active{grid-area:2/2;padding:2px;overflow-x:auto}
.mhqg .mhqg-active button{flex:none}
.mhqg[data-beat-quest-gear="inv"] .mhqg-list{grid-area:3/1/4/3}
.mhqg[data-beat-quest-gear="inv"] .mhqg-ft{grid-area:4/1/5/3;justify-content:center}
.mhqg[data-beat-quest-gear="codex"]{grid-template-rows:auto auto minmax(0,1fr)}
.mhqg .mhqg-bar{grid-area:2/1/3/3}
.mhqg[data-beat-quest-gear="codex"] .mhqg-list{grid-area:3/1/4/3;margin-right:23%}
.mhqg .mhqg-hint{grid-area:3/2;justify-self:end;width:37%;flex-direction:column;justify-content:center;text-align:center}
.mhqg .mhqg-hint .mhqg-tile{width:110px;max-width:100%}
.mhqg .mhqg-forge{grid-area:2/1/3/3;display:grid;grid-template-columns:38% minmax(0,1fr);grid-auto-rows:auto;row-gap:0;padding-block:4px;overflow-y:auto}
.mhqg .mhqg-forge>*{grid-column:2;margin-block:3px;align-self:center}
.mhqg .mhqg-forge .mhqg-stage{grid-area:1/1/12/2;min-height:172px;align-self:stretch}
.mhqg .mhqg-forge .mhqg-list.inner{min-height:84px;max-height:110px}
.mhqg[data-beat-quest-gear="forge"] .mhqg-ft,.mhqg[data-beat-quest-gear="fuse"] .mhqg-ft{grid-column:1/-1}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-forge{grid-template-columns:42% minmax(0,1fr);grid-template-rows:minmax(90px,1fr) auto auto}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-stage{grid-area:1/1;min-height:0}
.mhqg .mhqg-boxes{grid-area:2/1/4/2;align-self:center}
.mhqg[data-beat-quest-gear="fuse"] .mhqg-list.inner{grid-area:1/2;max-height:none;align-self:stretch}
:is([data-beat-quest-gear-filter],[data-beat-quest-gear-detail]) .mh-msheet-box{max-width:790px}
.mh-msheet-bd .mhqg-f{display:grid;grid-template-columns:84px 1fr;align-items:center}
.mh-msheet-bd .mhqg-d{display:grid;grid-template-columns:1fr 1fr;gap:6px 14px;align-items:center}
.mh-msheet-bd .mhqg-d .top{grid-area:1/1/4/2}
.mh-msheet-bd .mhqg-d .top .mhqg-tile{width:112px}
.mh-msheet-bd .mhqg-d :is(.tbl,.insc,.fx){margin-top:0}
/* 器を回しても、疑似要素の外側に頼らずボタン本体で44pxを取る。 */
.mhqg .mhg-chip{height:44px}
.mhqg .mhg-chip::before{inset:0}
.mhqg .mhqg-grid.g5{grid-template-columns:repeat(10,minmax(0,1fr));gap:4px;padding:4px}
.mhqg .mhqg-cx .mhqg-tile{width:50px;margin:auto}
.mhqg .mhqg-cx p{white-space:normal;height:auto;overflow-wrap:anywhere}
.mhqg[data-beat-quest-gear="codex"] .mhqg-list{margin-right:20%}
.mhqg[data-beat-quest-gear="codex"] .mhqg-hint{width:32%}
`;
const useBqgWide = () => {
  const read = () => typeof orientationIsLandscape === 'function' && orientationIsLandscape();
  const [wide, setWide] = React.useState(read);
  React.useEffect(() => {
    const refresh = () => setWide(read());
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' ? RHYTHM_VIEW_ROTATION.subscribe(refresh) : null;
    const media = window.matchMedia && window.matchMedia('(orientation: landscape)');
    if (media && media.addEventListener) media.addEventListener('change', refresh);
    window.addEventListener('resize', refresh);
    refresh();
    return () => {
      if (off) off();
      if (media && media.removeEventListener) media.removeEventListener('change', refresh);
      window.removeEventListener('resize', refresh);
    };
  }, []);
  return wide;
};
const BeatQuestGearStyle = () => {
  const wide = useBqgWide();
  return React.createElement("style", null, BEAT_QUEST_GEAR_CSS, wide ? BEAT_QUEST_GEAR_WIDE_CSS : null);
};
const BQG_LOCK = React.createElement("svg", {
  className: "lk",
  viewBox: "0 0 14 14",
  "aria-hidden": "true"
}, React.createElement("rect", {
  x: "2",
  y: "6",
  width: "10",
  height: "7",
  rx: "1.5",
  fill: "#fde047",
  stroke: "#05070f"
}), React.createElement("path", {
  d: "M4.5 6V4a2.5 2.5 0 0 1 5 0V6",
  fill: "none",
  stroke: "#fde047",
  strokeWidth: "1.6"
}));
const BQG_SHARD = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("polygon", {
  points: "14,2 24,12 14,26 4,12",
  fill: "#93c5fd",
  stroke: "#05070f",
  strokeWidth: "1.5"
}), React.createElement("polygon", {
  points: "14,2 14,26 4,12",
  fill: "#dbeafe"
}));
const BQG_STONE = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("polygon", {
  points: "14,2 25,8 25,20 14,26 3,20 3,8",
  fill: "#f0abfc",
  stroke: "#05070f",
  strokeWidth: "1.5"
}), React.createElement("polygon", {
  points: "14,8 20,11 20,17 14,20 8,17 8,11",
  fill: "#fdf4ff"
}));
const BQG_SOUL = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M14 2C19 8 24 11 24 17a10 10 0 0 1-20 0c0-4 3-6 4-10 2 2 3 3 3 5 1-3 2-6 3-10Z",
  fill: "#fde047",
  stroke: "#05070f",
  strokeWidth: "1.5",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M14 13c2 2 4 4 4 6a4 4 0 0 1-8 0c0-2 2-4 4-6Z",
  fill: "#fff7cc"
}));
const BQG_KEEPER = React.createElement("svg", {
  className: "shard",
  viewBox: "0 0 28 28",
  "aria-hidden": "true"
}, React.createElement("path", {
  d: "M14 2 25 6V14C25 20 20 24 14 26 8 24 3 20 3 14V6Z",
  fill: "#6ee7b7",
  stroke: "#05070f",
  strokeWidth: "1.5",
  strokeLinejoin: "round"
}), React.createElement("path", {
  d: "M14 7 20 9V14C20 17 17 20 14 21Z",
  fill: "#d1fae5"
}));
const BQG_BOX = React.createElement("svg", {
  viewBox: "-2 -2 68 68",
  "aria-hidden": "true"
}, React.createElement("g", {
  stroke: "#2b1a10",
  strokeWidth: "2.6",
  strokeLinejoin: "round"
}, React.createElement("rect", {
  x: "9",
  y: "24",
  width: "46",
  height: "32",
  rx: "4",
  fill: "#f5f0e5"
}), React.createElement("path", {
  d: "M6 12H58V26H6Z",
  fill: "var(--rc)"
}), React.createElement("rect", {
  x: "27",
  y: "19",
  width: "10",
  height: "14",
  rx: "3",
  fill: "#2b1a10"
})), React.createElement("path", {
  d: "M12 16H30",
  stroke: "#fff",
  strokeOpacity: ".55",
  strokeWidth: "2.4",
  strokeLinecap: "round"
}));
const BQG_NUM_FX = Object.freeze([['atk', '攻撃'], ['hp', '体力'], ['guardUp', '防御'], ['holdUp', '長押し'], ['flickUp', 'フリック'], ['outerUp', '外側レーン'], ['marvUp', 'MARVELOUS'], ['fullUp', 'フルコンボ'], ['greatUp', 'GREAT 救い']]);
const bqgPct = v => Math.round((Number(v) || 0) * 100);
const bqgCmp = (it, curIt) => {
  const a = beatQuestItemFx(it),
    c = curIt ? beatQuestItemFx(curIt) : {};
  for (const [k] of BQG_NUM_FX) {
    const d = bqgPct(a[k]) - bqgPct(c[k]);
    if (d) return d;
  }
  return 0;
};
const BeatQuestGearTile = ({
  it,
  on = false,
  owner = '',
  cmp = 0,
  isNew = false,
  dim = false,
  chk = false,
  onClick,
  ...rest
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base];
  return React.createElement("button", _extends({
    type: "button"
  }, rest, {
    className: `mhqg-tile r${b.rarity}${dim ? ' dim' : ''}`,
    "aria-pressed": on,
    "aria-label": b.name,
    onClick: onClick
  }), React.createElement(BeatQuestGearIcon, {
    baseId: b.id
  }), owner ? React.createElement("img", {
    className: "own",
    src: beatQuestFaceSrc(owner),
    alt: "",
    draggable: false
  }) : null, cmp ? React.createElement("i", {
    className: `cmp num ${cmp > 0 ? 'up' : 'down'}`
  }, cmp > 0 ? '▲' : '▼', Math.abs(cmp)) : null, it.plus ? React.createElement("i", {
    className: "pl num"
  }, "+", it.plus) : null, it.star > 1 ? React.createElement("i", {
    className: "st num"
  }, "★", it.star) : null, it.lock ? BQG_LOCK : null, isNew ? React.createElement("i", {
    className: "dot"
  }) : null, chk ? React.createElement("i", {
    className: "chk"
  }, "✓") : null);
};
const bqgSetsOn5 = (mine5, byUid) => {
  const got = {};
  for (const u of Object.values(mine5 || {})) {
    const it = byUid.get(u);
    const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
    if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id);
  }
  return BEAT_QUEST_SETS.filter(x => got[x.id]).map(x => ({
    id: x.id,
    name: x.name,
    n: got[x.id].size,
    max: x.bases.length
  }));
};
const bqgStatsOf = (m, fx) => {
  const s = beatQuestStatsWithFx(beatQuestMemberStats(m), fx || {});
  return {
    lv: s.lv,
    atk: s.atk,
    def: s.def,
    hp: s.hp,
    speed: s.spd
  };
};
const BQG_CODEX_EXTRA = Object.freeze({
  weapon: {
    drum_stick: '太鼓のばち',
    string_bow: '弦の弓',
    village_mallet: '村の木槌',
    stone_axe: '石の斧',
    iron_sword: '鉄の剣',
    hunter_dagger: '狩人の短剣',
    fork_spear: '音叉の槍',
    bell_rod: '鈴の棍'
  },
  charm: {
    bell_charm: '鈴のお守り',
    stone_pendant: '石の胸飾り',
    moon_charm: '月のお守り',
    wood_shield: '木の盾',
    acorn_charm: 'どんぐり',
    feather_charm: '羽根のお守り',
    leather_vest: '皮の胸当て'
  },
  deco: {
    ribbon: 'リボン',
    earring: '耳飾り',
    crown_shard: '王冠のかけら',
    flower_crown: '花の冠',
    traveler_scarf: 'スカーフ',
    wood_bangle: '木の腕輪',
    star_brooch: '星のブローチ'
  },
  inst: {
    conductor_baton: 'タクト',
    reverse_glass: '逆さの砂時計',
    metronome: 'メトロノーム',
    score_mark: '譜面の栞',
    grass_flute: '草笛',
    small_drum: '小さな太鼓',
    castanet: 'カスタネット'
  }
});
const BQG_CODEX = Object.freeze(Object.keys(BEAT_QUEST_GEAR_LOOKS).map(id => {
  const b = BEAT_QUEST_GEAR_BY_ID[id];
  if (b) return {
    id,
    slot: b.slot,
    name: b.name,
    rarity: b.rarity
  };
  const slot = Object.keys(BQG_CODEX_EXTRA).find(k => BQG_CODEX_EXTRA[k][id]);
  return slot ? {
    id,
    slot,
    name: BQG_CODEX_EXTRA[slot][id],
    rarity: 'N'
  } : null;
}).filter(Boolean));
const BQG_FILTER_NONE = Object.freeze({
  rar: [],
  insc: [],
  free: false,
  fresh: false,
  open: false
});
const bqgFilterCount = f => (f.rar.length ? 1 : 0) + (f.insc.length ? 1 : 0) + (f.free ? 1 : 0) + (f.fresh ? 1 : 0) + (f.open ? 1 : 0);
const bqgFilterHit = (f, it, worn, seen) => (!f.rar.length || f.rar.includes(BEAT_QUEST_GEAR_BY_ID[it.base].rarity)) && (!f.insc.length || (it.insc || []).some(x => f.insc.includes(x.id))) && (!f.free || !worn.has(it.uid)) && (!f.fresh || !seen.has(it.uid)) && (!f.open || !it.lock);
const BQG_FILTER_FLAGS = Object.freeze([['free', '付けていない物'], ['fresh', '新着'], ['open', '鍵なし']]);
const BeatQuestGearFilter = ({
  value,
  count,
  onApply,
  onClose
}) => {
  const [f, setF] = React.useState(value);
  const tog = id => setF({
    ...f,
    rar: f.rar.includes(id) ? f.rar.filter(x => x !== id) : [...f.rar, id]
  });
  return React.createElement(ModalSheet, {
    title: "絞り込み",
    onClose: onClose,
    dataProps: {
      'data-beat-quest-gear-filter': ''
    },
    footer: React.createElement("div", {
      className: "mhqg-d foot2"
    }, React.createElement(ModalSheetButton, {
      "data-beat-quest-gear-filter-clear": true,
      onClick: () => setF(BQG_FILTER_NONE)
    }, "全部外す"), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-filter-go": true,
      onClick: () => {
        onApply(f);
        onClose();
      }
    }, count(f), "個を見る"))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg mhqg-f",
    style: {
      height: 'auto',
      background: 'none'
    }
  }, React.createElement("h4", null, "レア度"), React.createElement("div", {
    className: "cs"
  }, BEAT_QUEST_RARITIES.map(r => React.createElement(ChipButton, {
    key: r.id,
    "data-beat-quest-gear-filter-rar": r.id,
    className: `rc r${r.id}`,
    "aria-pressed": f.rar.includes(r.id),
    onClick: () => tog(r.id)
  }, r.name))), React.createElement("h4", null, "刻印"), React.createElement("div", {
    className: "cs"
  }, BEAT_QUEST_INSCS.filter(x => x.live).map(x => React.createElement(ChipButton, {
    key: x.id,
    "data-beat-quest-gear-filter-insc": x.id,
    "aria-pressed": f.insc.includes(x.id),
    onClick: () => setF({
      ...f,
      insc: f.insc.includes(x.id) ? f.insc.filter(y => y !== x.id) : [...f.insc, x.id]
    })
  }, x.name))), React.createElement("h4", null, "そのほか"), React.createElement("div", {
    className: "cs",
    style: {
      marginBottom: 0
    }
  }, BQG_FILTER_FLAGS.map(([k, label]) => React.createElement(ChipButton, {
    key: k,
    "data-beat-quest-gear-filter-flag": k,
    "aria-pressed": !!f[k],
    onClick: () => setF({
      ...f,
      [k]: !f[k]
    })
  }, label)))));
};
const BeatQuestGearCodex = ({
  st,
  onBack
}) => {
  const [tab, setTab] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const got = beatQuestCodexGot(st.codex, st.gear);
  const inTab = id => BQG_CODEX.filter(c => id === 'all' || c.slot === id);
  const list = inTab(tab),
    total = BQG_CODEX.length,
    have = BQG_CODEX.filter(c => got.has(c.id)).length;
  const cur = BQG_CODEX.find(c => c.id === sel) || null,
    curGot = cur && got.has(cur.id),
    curBase = cur ? BEAT_QUEST_GEAR_BY_ID[cur.id] : null;
  const slotName = id => (BEAT_QUEST_GEAR_SLOTS.find(x => x.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "codex",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "図鑑",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "num",
      style: {
        fontSize: 13,
        whiteSpace: 'nowrap'
      }
    }, React.createElement("b", {
      style: {
        fontSize: 20,
        fontWeight: 900
      }
    }, have), "/", total)
  })), React.createElement("div", {
    className: "mhqg-bar"
  }, React.createElement("i", {
    style: {
      width: `${Math.round(have / total * 100)}%`
    }
  })), React.createElement("div", {
    className: "mhqg-tabs two",
    "data-beat-quest-gear-codex-tabs": true
  }, [{
    id: 'all',
    name: '全部'
  }, ...BEAT_QUEST_GEAR_SLOTS].map(g => React.createElement("button", {
    key: g.id,
    type: "button",
    "aria-pressed": tab === g.id,
    onClick: () => setTab(g.id)
  }, g.name, React.createElement("small", {
    className: "num"
  }, inTab(g.id).filter(c => got.has(c.id)).length, "/", inTab(g.id).length)))), React.createElement("div", {
    className: "mhqg-list"
  }, React.createElement("div", {
    className: "mhqg-grid g5"
  }, list.map(c => {
    const ok = got.has(c.id),
      n = st.codex.got[c.id] || 0;
    return React.createElement("div", {
      key: c.id,
      className: "mhqg-cx"
    }, React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-codex-item": c.id,
      className: `mhqg-tile ${ok ? `r${c.rarity}` : 'unk'}`,
      "aria-pressed": sel === c.id,
      "aria-label": ok ? c.name : 'まだ拾っていない装備',
      onClick: () => setSel(c.id)
    }, React.createElement(BeatQuestGearIcon, {
      baseId: c.id
    }), ok && n > 1 ? React.createElement("i", {
      className: "got num"
    }, "×", n) : null), React.createElement("p", null, ok ? c.name : '？？？'));
  }))), React.createElement("div", {
    className: `mhqg-hint${cur && curGot ? ` r${cur.rarity}` : ''}`,
    "data-beat-quest-gear-codex-hint": true
  }, cur ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: `mhqg-tile ${curGot ? `r${cur.rarity}` : 'unk'}`,
    style: {
      display: 'block'
    }
  }, React.createElement(BeatQuestGearIcon, {
    baseId: cur.id
  })), React.createElement("div", null, React.createElement("b", null, curGot ? cur.name : '？？？'), React.createElement("span", null, slotName(cur.slot), "・", curGot && curBase ? curBase.gain : '第1章の落とし物で出る'))) : React.createElement("div", null, React.createElement("b", null, "第1章"), React.createElement("span", null, have, "種類を拾った(全部で", total, "種類)"))));
};
const BQG_SORT_ITEMS = Object.freeze([{
  id: 'new',
  label: '新しい順'
}, {
  id: 'rarity',
  label: 'レア度'
}, {
  id: 'power',
  label: '強さ'
}]);
const bqgSorted = (items, sort) => {
  const list = items.map((it, i) => ({
    it,
    i,
    b: BEAT_QUEST_GEAR_BY_ID[it.base]
  }));
  if (sort === 'rarity') list.sort((x, y) => BEAT_QUEST_RARITY_RANK[y.b.rarity] - BEAT_QUEST_RARITY_RANK[x.b.rarity] || y.i - x.i);else if (sort === 'power') list.sort((x, y) => beatQuestItemScore(y.it) - beatQuestItemScore(x.it) || y.i - x.i);else list.sort((x, y) => y.i - x.i);
  return list.map(x => x.it);
};
const BeatQuestGearDetail = ({
  st,
  it,
  m,
  onClose,
  onForge = null
}) => {
  const [sure, setSure] = React.useState(false);
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    r = BEAT_QUEST_RARITY_BY_ID[b.rarity],
    slot = BEAT_QUEST_GEAR_SLOTS.find(x => x.id === b.slot);
  const key = beatQuestMemberKey(m),
    name = m.name || beatQuestMonName(m.sp);
  const mine = st.loadout && st.loadout[key] || {};
  const curIt = st.gear.items.find(x => x.uid === mine[b.slot]);
  const cur = curIt && curIt.uid !== it.uid ? BEAT_QUEST_GEAR_BY_ID[curIt.base] : null;
  const worn = mine[b.slot] === it.uid;
  const ownerKey = Object.keys(st.loadout || {}).find(k => Object.values(st.loadout[k]).includes(it.uid));
  const owner = ownerKey ? st.party.members.find(x => beatQuestMemberKey(x) === ownerKey) : null;
  const fxB = beatQuestItemFx(it),
    fxC = cur ? beatQuestItemFx(curIt) : {};
  const rows = BQG_NUM_FX.filter(([k]) => fxB[k] || fxC[k]);
  const pct = v => v ? `${v > 0 ? '+' : '−'}${Math.abs(v)}%` : '—';
  const setDef = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  const setCount = lo => {
    const x = setDef ? beatQuestSetsOn(lo, st.gear, key).find(y => y.id === setDef.id) : null;
    return x ? x.n : 0;
  };
  const setNow = setCount(st.loadout),
    setAfter = setDef ? setCount({
      ...(st.loadout || {}),
      [key]: {
        ...mine,
        [b.slot]: it.uid
      }
    }) : 0;
  return React.createElement(ModalSheet, {
    title: "装備の詳細",
    onClose: onClose,
    dataProps: {
      'data-beat-quest-gear-detail': b.id
    },
    footer: React.createElement("div", {
      className: `mhqg-d foot2`
    }, React.createElement(ModalSheetButton, {
      back: true,
      onClick: onClose
    }, "閉じる"), React.createElement(ModalSheetButton, {
      kind: "go",
      "data-beat-quest-gear-equip": true,
      onClick: () => {
        void beatQuestEquip(key, b.slot, worn ? null : it.uid);
        onClose();
      }
    }, worn ? '外す' : `${name}に付ける`))
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: `mhqg mhqg-d r${b.rarity}`,
    style: {
      height: 'auto',
      background: 'none'
    }
  }, React.createElement("div", {
    className: "top"
  }, React.createElement(BeatQuestGearTile, {
    it: {
      ...it,
      lock: false
    }
  }), React.createElement("div", {
    className: "nm"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, "・", slot ? slot.name : '', it.star > 1 ? `・★${it.star}` : '', it.plus ? `・+${it.plus}` : '', it.lb ? '・限界突破' : ''), React.createElement("span", null, owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない'), setDef ? React.createElement("span", {
    className: "set",
    "data-beat-quest-gear-set-row": setDef.id
  }, React.createElement("b", null, setDef.name, " ", React.createElement("em", {
    className: "num"
  }, setNow, "/", setDef.bases.length, setAfter !== setNow ? ` → ${setAfter}` : '')), React.createElement("small", null, "2つ ", setDef.twoShort), React.createElement("small", null, "3つ ", setDef.threeShort)) : null), React.createElement("div", {
    className: "ops"
  }, onForge ? React.createElement(ChipButton, {
    "data-beat-quest-gear-forge-open": true,
    onClick: () => {
      onClose();
      onForge(it.uid);
    }
  }, "鍛冶場") : null, React.createElement(ChipButton, {
    "data-beat-quest-gear-lock": true,
    className: it.lock ? 'on' : '',
    "aria-pressed": !!it.lock,
    onClick: () => void beatQuestSetGearLock(it.uid, !it.lock)
  }, "鍵"), !owner && !it.lock ? React.createElement(ChipButton, {
    "data-beat-quest-gear-discard": true,
    onClick: () => {
      if (!sure) {
        setSure(true);
        return;
      }
      void beatQuestDiscardGear(it.uid);
      onClose();
    }
  }, sure ? '本当に分解' : '分解') : null)), rows.length ? React.createElement("div", {
    className: "tbl"
  }, React.createElement("div", null, React.createElement("span", null, name, "では"), React.createElement("span", null, "今の物"), React.createElement("span", null, "この装備")), rows.map(([k, label]) => {
    const a = bqgPct(fxC[k]),
      z = bqgPct(fxB[k]),
      d = z - a;
    return React.createElement("div", {
      key: k
    }, React.createElement("span", null, label), React.createElement("span", {
      className: "num"
    }, pct(a)), React.createElement("span", {
      className: "num"
    }, pct(z), d ? React.createElement("em", {
      className: d > 0 ? 'up' : 'down'
    }, d > 0 ? '▲' : '▼', Math.abs(d)) : null));
  })) : null, React.createElement("div", {
    className: "insc",
    "data-beat-quest-gear-insc": true
  }, React.createElement("i", null, "刻印"), Array.from({
    length: BEAT_QUEST_INSC_SLOTS + (it.lb ? 1 : 0)
  }, (_, i) => {
    const x = (it.insc || [])[i],
      d = x && BEAT_QUEST_INSC_BY_ID[x.id];
    return d ? React.createElement("span", {
      key: i,
      className: "num"
    }, d.name, " +", x.v, "%") : React.createElement("span", {
      key: i,
      className: "none"
    }, "—");
  })), React.createElement("div", {
    className: "fx"
  }, React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, b.gain)), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, b.cost || '—'))), cur ? React.createElement("div", {
    className: "fx cur"
  }, React.createElement("p", null, React.createElement("i", null, "今の物"), React.createElement("span", null, cur.name)), React.createElement("p", null, React.createElement("i", null, "力"), React.createElement("span", null, cur.gain)), React.createElement("p", null, React.createElement("i", null, "引き換え"), React.createElement("span", {
    className: "cost"
  }, cur.cost || '—'))) : null));
};
const BeatQuestGearForge = ({
  st,
  it,
  onBack
}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[it.base],
    r = BEAT_QUEST_RARITY_BY_ID[b.rarity];
  const plus = it.plus || 0,
    max = plus >= BEAT_QUEST_FORGE.plusMax,
    can = beatQuestCanEnhance(it);
  const cost = max ? 0 : BEAT_QUEST_FORGE.cost[plus],
    rate = max ? 0 : BEAT_QUEST_FORGE.rate[plus],
    lack = st.mats.shard < cost;
  const now = beatQuestItemFx(it),
    next = beatQuestItemFx({
      ...it,
      plus: plus + 1
    });
  const rows = BQG_NUM_FX.filter(([k]) => now[k] > 0);
  const flash = st.forge && st.forge.uid === it.uid ? st.forge : null;
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.forge && st.forge.n || 0);
  }, []);
  const hold = React.useRef(0);
  const stop = () => {
    if (hold.current) {
      clearInterval(hold.current);
      hold.current = 0;
    }
  };
  React.useEffect(() => stop, []);
  const ok = can && !max && !lack;
  const live = React.useRef({});
  live.current = {
    ok,
    plus
  };
  const press = () => {
    if (!ok) return;
    void beatQuestEnhanceGear(it.uid);
    if (plus < 4) {
      stop();
      hold.current = setInterval(() => {
        const c = live.current;
        if (!c.ok || c.plus >= 5) {
          stop();
          return;
        }
        void beatQuestEnhanceGear(it.uid);
      }, 420);
    }
  };
  const result = flash && flash.n > shown ? flash.result : '';
  const [mode, setMode] = React.useState('plus');
  const star = it.star || 1,
    starMax = star >= BEAT_QUEST_FORGE.starMax,
    ecost = beatQuestEvolveCost(it);
  const evNext = beatQuestItemFx({
    ...it,
    plus: 0,
    star: star + 1
  });
  const evOk = can && !starMax && plus >= BEAT_QUEST_FORGE.plusMax && ecost && st.mats.stone >= ecost.stone && st.mats.shard >= ecost.shard;
  const fodder = beatQuestLimitFodder(st.gear, st.loadout, it.uid);
  const stamp = {
    ok: '成功',
    fail: '失敗',
    evolve: '進化',
    limit: '突破',
    inherit: '継承',
    reroll: '作り直し'
  }[result] || '';
  const insc = it.insc || [],
    slotsN = beatQuestInscSlots(it),
    free = insc.length < slotsN;
  const donors = beatQuestInheritDonors(st.gear, st.loadout, it.uid);
  const [donorUid, setDonorUid] = React.useState(''),
    [giveId, setGiveId] = React.useState(''),
    [reId, setReId] = React.useState(''),
    [reSure, setReSure] = React.useState(false);
  const donor = donors.find(x => x.uid === donorUid) || null;
  const give = donor && donor.insc.find(x => x.id === giveId) ? giveId : '';
  const giveOk = x => free && !insc.some(y => y.id === x.id);
  const inhCost = donor ? beatQuestRerollCost(donor) : 0,
    inhOk = !!give && giveOk({
      id: give
    }) && st.mats.shard >= inhCost;
  const reCost = beatQuestRerollCost(it),
    rePick = insc.some(x => x.id === reId) ? reId : '',
    reOk = !!rePick && st.mats.shard >= reCost;
  const inscChip = (x, o = {}) => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("span", {
      key: x.id,
      className: `num${o.hot ? ' hot' : ''}`
    }, d ? d.name : '', " +", x.v, "%");
  };
  const mat = (icon, name, have, need) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need)));
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "forge",
    className: `mhqg r${b.rarity}`
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "鍛冶場",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true,
    right: React.createElement("span", {
      className: "mhqg-mat",
      "data-beat-quest-gear-shard": true
    }, mode === 'star' ? React.createElement(React.Fragment, null, BQG_STONE, React.createElement("b", {
      className: "num"
    }, st.mats.stone.toLocaleString())) : null, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString()))
  })), React.createElement("div", {
    className: "mhqg-tabs",
    "data-beat-quest-gear-forge-tabs": true
  }, [['plus', '強化'], ['star', '進化'], ['limit', '限界突破'], ['inherit', '継承'], ['reroll', '作り直し']].map(([id, name]) => React.createElement("button", {
    key: id,
    type: "button",
    "data-beat-quest-gear-forge-tab": id,
    "aria-pressed": mode === id,
    onClick: () => {
      stop();
      setMode(id);
    }
  }, name))), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage${star > 1 ? ' lit' : ''}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, beatQuestItemName(it)), React.createElement("span", null, r.name, star > 1 ? `・★${star}` : '')), React.createElement(BeatQuestGearIcon, {
    baseId: b.id,
    className: result && result !== 'fail' ? 'pop' : '',
    key: flash ? flash.n : 0
  }), stamp ? React.createElement("i", {
    className: `res ${result === 'fail' ? 'fail' : 'ok'}`,
    "data-beat-quest-gear-result": result
  }, stamp) : null), mode === 'plus' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "強化"), React.createElement("span", {
    className: "num"
  }, "+", plus), !can ? null : max ? React.createElement("span", {
    className: "to"
  }, "これ以上は鍛えられない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "+", plus + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, rows.length ? rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(now[k]), "%", max ? null : React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(next[k]), "%")))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, "なし"))), !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、鍛えて伸びる数字を持っていない") : max ? null : React.createElement("div", {
    className: "mhqg-rate"
  }, React.createElement("span", null, "成功率"), React.createElement("b", {
    className: "num"
  }, rate >= 1 ? '必ず' : `${Math.round(rate * 100)}%`), React.createElement("p", null, rate >= 1 ? '失敗しない' : React.createElement(React.Fragment, null, "失敗しても失うのは", React.createElement("br", null), "かけら ", cost, " だけ"))), can && !max ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, cost)) : null, can && !max && lack ? React.createElement("p", {
    className: "mhqg-warn"
  }, "かけらが ", cost - st.mats.shard, " 足りない(装備を分解するともらえる)") : null) : mode === 'star' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "進化"), React.createElement("span", {
    className: "num"
  }, "★", star), !can ? null : starMax ? React.createElement("span", {
    className: "to"
  }, "これ以上は進化しない") : React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, "★", star + 1))), React.createElement("div", {
    className: "mhqg-rows"
  }, can && !starMax ? React.createElement(React.Fragment, null, rows.map(([k, label]) => React.createElement("div", {
    key: k
  }, React.createElement("span", null, label, "(+0 の時)"), React.createElement("b", {
    className: "num"
  }, "+", bqgPct(beatQuestItemFx({
    ...it,
    plus: 0
  })[k]), "%", React.createElement("em", {
    className: "up"
  }, " ▶ +", bqgPct(evNext[k]), "%")))), React.createElement("div", null, React.createElement("span", null, "強化"), React.createElement("b", {
    className: "num"
  }, "+", plus, React.createElement("em", null, " ▶ +0(鍛え直せる)")))) : React.createElement("div", null, React.createElement("span", null, "伸びる数字"), React.createElement("b", null, can ? `★${star} が上限` : 'なし'))), can && !starMax && ecost ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_STONE, '進化の石', st.mats.stone, ecost.stone), mat(BQG_SHARD, 'かけら', st.mats.shard, ecost.shard)) : null, !can ? React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は、進化で伸びる数字を持っていない") : starMax ? null : plus < BEAT_QUEST_FORGE.plusMax ? React.createElement("p", {
    className: "mhqg-warn"
  }, "+", BEAT_QUEST_FORGE.plusMax, " まで鍛えると進化できる(いま +", plus, ")") : !evOk ? React.createElement("p", {
    className: "mhqg-warn"
  }, "素材が足りない(進化の石はボスが落とす)") : null) : mode === 'limit' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "限界突破"), it.lb ? React.createElement("span", {
    className: "to"
  }, "済み") : React.createElement(React.Fragment, null, React.createElement("span", null, "まだ"), React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to"
  }, "済み"))), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement("div", null, React.createElement("span", null, "刻印の枠"), React.createElement("b", {
    className: "num"
  }, it.lb ? '+1' : React.createElement(React.Fragment, null, "+0", React.createElement("em", {
    className: "up"
  }, " ▶ +1"))))), it.lb ? null : fodder ? React.createElement("div", {
    className: "mhqg-pair",
    "data-beat-quest-gear-fodder": true
  }, React.createElement(BeatQuestGearTile, {
    it: {
      ...fodder,
      lock: false
    }
  }), React.createElement("div", null, React.createElement("small", null, "重ねる装備(同じ物・1回だけ)"), React.createElement("b", null, beatQuestItemName(fodder), fodder.plus ? ` +${fodder.plus}` : ''), React.createElement("span", {
    className: "cost"
  }, "重ねた装備は消える"))) : React.createElement("p", {
    className: "mhqg-warn"
  }, "同じ装備がもう1つ要る(付けていない・鍵なしの物)")) : mode === 'inherit' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-recv",
    "data-beat-quest-gear-inherit-to": true
  }, React.createElement("small", null, "受ける装備の刻印(空き枠 ", slotsN - insc.length, ")"), React.createElement("p", {
    className: "mhqg-chips"
  }, insc.map(x => inscChip(x, {
    hot: result === 'inherit' && flash.made === x.id
  })), give && giveOk({
    id: give
  }) ? inscChip(donor.insc.find(x => x.id === give), {
    hot: true
  }) : null, Array.from({
    length: Math.max(0, slotsN - insc.length - (give && giveOk({
      id: give
    }) ? 1 : 0))
  }, (_, i) => React.createElement("span", {
    key: `e${i}`,
    className: "none"
  }, "—")))), !free ? React.createElement("p", {
    className: "mhqg-warn"
  }, "刻印の空き枠が無い(限界突破で1つ増える)") : donor ? React.createElement("div", {
    className: "mhqg-pair",
    "data-beat-quest-gear-inherit-from": true
  }, React.createElement(BeatQuestGearTile, {
    it: donor,
    onClick: () => {
      setDonorUid('');
      setGiveId('');
    }
  }), React.createElement("div", null, React.createElement("small", null, "渡す装備 ・ 移す刻印を選ぶ"), React.createElement("b", null, beatQuestItemName(donor)), React.createElement("p", {
    className: "mhqg-chips"
  }, donor.insc.map(x => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-beat-quest-gear-inherit-insc": x.id,
      "aria-pressed": give === x.id,
      disabled: !giveOk(x),
      onClick: () => setGiveId(x.id),
      className: "num"
    }, d ? d.name : '', " +", x.v, "%");
  })))) : React.createElement("p", {
    className: "mhqg-note"
  }, "渡す装備を選ぶ(刻印を持つ・付けていない・鍵なしの物)"), free && donor ? React.createElement("p", {
    className: "mhqg-warn"
  }, "渡す装備「", beatQuestItemName(donor), "」は消える") : null, free && donor ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, inhCost)) : null, free ? React.createElement("div", {
    className: "mhqg-list inner fit"
  }, donors.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, donors.map(x => React.createElement(BeatQuestGearTile, {
    key: x.uid,
    "data-beat-quest-gear-uid": x.uid,
    it: x,
    on: donorUid === x.uid,
    onClick: () => {
      setDonorUid(x.uid);
      setGiveId('');
    }
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "渡せる装備が無い")) : null) : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mhqg-step"
  }, React.createElement("small", null, "作り直し"), React.createElement("span", {
    className: "to"
  }, rePick ? `${BEAT_QUEST_INSC_BY_ID[rePick].name} を別の刻印へ` : '刻印を1つ選ぶ')), insc.length ? React.createElement("div", {
    className: "mhqg-rows pick",
    "data-beat-quest-gear-reroll-rows": true
  }, insc.map(x => {
    const d = BEAT_QUEST_INSC_BY_ID[x.id];
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-beat-quest-gear-reroll-insc": x.id,
      "aria-pressed": rePick === x.id,
      className: result === 'reroll' && flash.made === x.id ? 'hot' : '',
      onClick: () => {
        setReId(x.id);
        setReSure(false);
      }
    }, React.createElement("span", null, d ? d.name : ''), React.createElement("b", {
      className: "num"
    }, "+", x.v, "%"));
  })) : React.createElement("p", {
    className: "mhqg-warn"
  }, "この装備は刻印を持っていない"), insc.length ? React.createElement("div", {
    className: "mhqg-mats"
  }, mat(BQG_SHARD, 'かけら', st.mats.shard, reCost)) : null, rePick ? React.createElement("p", {
    className: "mhqg-warn"
  }, "選んだ刻印は消え、別の種類が付く(前には戻せない)") : null)), React.createElement("div", {
    className: "mhqg-ft"
  }, mode === 'plus' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-enhance": true,
    disabled: !ok,
    onPointerDown: press,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onKeyDown: e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (ok) void beatQuestEnhanceGear(it.uid);
      }
    }
  }, "鍛える") : mode === 'star' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-evolve": true,
    disabled: !evOk,
    onClick: () => void beatQuestEvolveGear(it.uid)
  }, "進化する") : mode === 'limit' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-limit": true,
    disabled: !!it.lb || !fodder,
    onClick: () => void beatQuestLimitGear(it.uid)
  }, "限界突破する") : mode === 'inherit' ? React.createElement(PlateButton, {
    "data-beat-quest-gear-inherit": true,
    disabled: !inhOk,
    onClick: () => {
      void beatQuestInheritGear(donor.uid, give, it.uid);
      setDonorUid('');
      setGiveId('');
    }
  }, "継承する") : React.createElement(PlateButton, {
    "data-beat-quest-gear-reroll": true,
    disabled: !reOk,
    onClick: () => {
      if (!reSure) {
        setReSure(true);
        return;
      }
      void beatQuestRerollGear(it.uid, rePick);
      setReId('');
      setReSure(false);
    }
  }, reSure ? '本当に作り直す' : '作り直す')));
};
const BeatQuestGearFuse = ({
  st,
  onBack
}) => {
  const need = BEAT_QUEST_FORGE.fuseNeed;
  const [rar, setRar] = React.useState('N');
  const slots = beatQuestFuseSlots(rar);
  const [slot, setSlot] = React.useState(slots[0] || '');
  const [picks, setPicks] = React.useState([]);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.forge && st.forge.n || 0);
  }, []);
  const worn = new Set(Object.values(st.loadout || {}).flatMap(v => Object.values(v)));
  const pool = st.gear.items.filter(it => it.rarity === rar && !it.lock && !worn.has(it.uid));
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const chosen = picks.map(u => byUid.get(u)).filter(Boolean);
  const up = BEAT_QUEST_FORGE.fuseUp[rar],
    upR = BEAT_QUEST_RARITY_BY_ID[up];
  const made = st.forge && st.forge.result === 'fuse' && st.forge.n > shown && !chosen.length ? byUid.get(st.forge.uid) : null;
  const pickRar = id => {
    setRar(id);
    setPicks([]);
    const sl = beatQuestFuseSlots(id);
    setSlot(sl[0] || '');
  };
  const toggle = it => setPicks(picks.includes(it.uid) ? picks.filter(u => u !== it.uid) : picks.length < need ? [...picks, it.uid] : picks);
  const auto = () => {
    const cnt = {};
    pool.forEach(it => {
      cnt[it.base] = (cnt[it.base] || 0) + 1;
    });
    setPicks([...pool].filter(it => !it.plus && !(it.star > 1) && !it.lb).sort((a, c) => cnt[c.base] - cnt[a.base]).slice(0, need).map(it => it.uid));
  };
  const ok = chosen.length === need && !!slot && slots.includes(slot);
  const slotName = id => (BEAT_QUEST_GEAR_SLOTS.find(x => x.id === id) || {}).name || '';
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "fuse",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "合成",
    onBack: onBack,
    backLabel: "持ち物へ",
    compact: true
  })), React.createElement("div", {
    className: "mhqg-forge"
  }, React.createElement("div", {
    className: `mhqg-stage r${made ? made.rarity : up}`,
    "data-beat-quest-gear-stage": true
  }, React.createElement("p", {
    className: "cap"
  }, React.createElement("b", null, made ? beatQuestItemName(made) : `${upR ? upR.name : ''}の箱`), React.createElement("span", null, made ? 'できた' : slotName(slot))), made ? React.createElement(BeatQuestGearIcon, {
    baseId: made.base,
    className: "pop",
    key: st.forge.n
  }) : BQG_BOX), React.createElement("div", {
    className: "mhqg-boxes",
    "data-beat-quest-gear-fuse-boxes": true
  }, Array.from({
    length: need
  }, (_, i) => chosen[i] ? React.createElement(BeatQuestGearTile, {
    key: i,
    it: {
      ...chosen[i],
      lock: false
    },
    onClick: () => toggle(chosen[i])
  }) : React.createElement("span", {
    key: i,
    className: "mhqg-tile empty"
  })), React.createElement("span", {
    className: "arrow"
  }, "▶"), React.createElement("span", {
    className: `mhqg-tile r${up}`,
    style: {
      display: 'block'
    }
  }, BQG_BOX)), React.createElement("div", {
    className: "mhqg-line"
  }, React.createElement("small", null, "入れるレア度"), React.createElement(SegSwitch, {
    "data-beat-quest-gear-fuse-rar": true,
    items: Object.keys(BEAT_QUEST_FORGE.fuseUp).map(id => ({
      id,
      label: BEAT_QUEST_RARITY_BY_ID[id].name
    })),
    value: rar,
    onChange: pickRar
  })), React.createElement("div", {
    className: "mhqg-line"
  }, React.createElement("small", null, "できる物の部位"), React.createElement(SegSwitch, {
    "data-beat-quest-gear-fuse-slot": true,
    items: slots.map(id => ({
      id,
      label: slotName(id)
    })),
    value: slot,
    onChange: setSlot
  })), React.createElement("div", {
    className: "mhqg-list inner"
  }, pool.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pool.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-uid": it.uid,
    it: it,
    dim: !picks.includes(it.uid) && picks.length >= need,
    chk: picks.includes(it.uid),
    onClick: () => toggle(it)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "入れられる装備が無い(付けている物・鍵のある物は入れられない)"))), React.createElement("div", {
    className: "mhqg-ft two"
  }, React.createElement(PlateButton, {
    thin: true,
    "data-beat-quest-gear-fuse-auto": true,
    disabled: pool.length < need,
    onClick: auto
  }, "おまかせ"), React.createElement(PlateButton, {
    "data-beat-quest-gear-fuse-go": true,
    disabled: !ok,
    style: {
      flex: '1 1 auto'
    },
    onClick: () => {
      void beatQuestFuseGear(picks, slot);
      setPicks([]);
    }
  }, "合成する")));
};
const BeatQuestAwakePips = ({
  aw
}) => React.createElement("p", {
  className: "awk",
  "data-beat-quest-awake-pips": aw
}, "覚醒", Array.from({
  length: BEAT_QUEST_AWAKE_MAX
}, (_, i) => React.createElement("i", {
  key: i,
  className: i < aw ? 'on' : ''
})));
const BeatQuestMonArt = ({
  m
}) => {
  return React.createElement(BeatQuestBody, {
    m: m,
    size: 300,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  });
};
const BeatQuestAwakeScreen = ({
  st,
  m,
  who,
  onBack
}) => {
  const key = beatQuestMemberKey(m),
    c = beatQuestAwakenCheck(st.party, st.mats, key);
  const sp = beatQuestSpeciesOf(m.sp) || BEAT_QUEST_SPECIES.Mocchi,
    el = BEAT_QUEST_ELEMENTS[sp.el] || {};
  const [sure, setSure] = React.useState(false);
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    setShown(st.awake && st.awake.n || 0);
  }, []);
  const done = !!(st.awake && st.awake.key === key && st.awake.n > shown);
  const nextCap = c.cost ? beatQuestLevelCap(c.aw + 1) : c.cap;
  const go = () => {
    if (!c.ok) return;
    if (!sure) {
      setSure(true);
      return;
    }
    setSure(false);
    void beatQuestAwakenMember(key);
  };
  const wk = beatQuestNormalizeWeekly(st.weekly, beatQuestWeekKey());
  const left = k => Math.max(0, BEAT_QUEST_AWAKE_WEEKLY[k] - wk[k]);
  const mat = (icon, name, have, need, k, from) => React.createElement("div", null, icon, React.createElement("span", null, name, React.createElement("small", {
    className: "num"
  }, React.createElement("b", {
    className: have < need ? 'down' : ''
  }, have.toLocaleString()), " / ", need), React.createElement("small", {
    className: "wk",
    "data-beat-quest-awake-week": k
  }, left(k) > 0 ? `今週あと${left(k)}(${from})` : '今週の分は受け取り済み')));
  const at = (base, cap) => beatQuestStatAt(base, cap).toLocaleString();
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "awake",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "覚醒",
    onBack: onBack,
    backLabel: "装備へ",
    compact: true
  })), who, React.createElement("div", {
    className: `mhqg-hero a${c.aw}`,
    "data-beat-quest-awake-hero": c.aw
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: `mon${done ? ' pop' : ''}`,
    key: done ? st.awake.n : 0
  }, React.createElement(BeatQuestMonArt, {
    m: m
  })), React.createElement(BeatQuestAwakePips, {
    aw: c.aw
  }), React.createElement("p", {
    className: "type"
  }, el.label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", c.lv)), done ? React.createElement("i", {
    className: "res",
    "data-beat-quest-awake-result": true
  }, "覚醒") : null), React.createElement("div", {
    className: "mhqg-awake"
  }, React.createElement("div", {
    className: "mhqg-step",
    "data-beat-quest-awake-step": true
  }, React.createElement("small", null, "Lv 上限"), React.createElement("span", {
    className: "num"
  }, c.cap), c.cost ? React.createElement(React.Fragment, null, React.createElement("span", null, "▶"), React.createElement("span", {
    className: "to num"
  }, nextCap)) : React.createElement("span", {
    className: "to"
  }, "これ以上は覚醒しない")), React.createElement("div", {
    className: "mhqg-rows"
  }, React.createElement("div", null, React.createElement("span", null, "今の Lv"), React.createElement("b", {
    className: "num"
  }, c.lv, " / ", c.cap)), React.createElement("div", null, React.createElement("span", null, "攻撃(上限の時)"), React.createElement("b", {
    className: "num"
  }, at(sp.atk, c.cap), c.cost ? React.createElement("em", {
    className: "up"
  }, " ▶ ", at(sp.atk, nextCap)) : null)), React.createElement("div", null, React.createElement("span", null, "体力(上限の時)"), React.createElement("b", {
    className: "num"
  }, at(sp.hp, c.cap), c.cost ? React.createElement("em", {
    className: "up"
  }, " ▶ ", at(sp.hp, nextCap)) : null))), c.cost ? React.createElement("div", {
    className: "mhqg-mats",
    "data-beat-quest-awake-mats": true
  }, mat(BQG_SOUL, '覚醒の魂', st.mats.soul, c.cost.soul, 'soul', 'ボス'), mat(BQG_KEEPER, '番人の石', st.mats.keeper, c.cost.keeper, 'keeper', '回廊')) : null, React.createElement("p", {
    className: c.why === 'lv' || c.why === 'mats' ? 'mhqg-warn' : 'mhqg-note',
    "data-beat-quest-awake-why": c.why
  }, c.why === 'max' ? '覚醒の段はここまで' : c.why === 'lv' ? `Lv.${c.cap} になると覚醒できる` : c.why === 'mats' ? '素材が足りない(魂は今週のボス・石は無限回廊の20階)' : sure ? '素材は戻らない。もう一度押すと覚醒する' : '素材を使って Lv の上限を上げる')), React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-awake-go": true,
    disabled: !c.ok,
    onClick: go
  }, sure && c.ok ? '本当に覚醒する' : '覚醒する')));
};
const BeatQuestGearScreen = ({
  st,
  onBack
}) => {
  const [slot, setSlot] = React.useState(0);
  const [view, setView] = React.useState('loadout');
  const [pick, setPick] = React.useState('');
  const [tab, setTab] = React.useState('all');
  const [detail, setDetail] = React.useState('');
  const [filter, setFilter] = React.useState(BQG_FILTER_NONE);
  const [filterOpen, setFilterOpen] = React.useState(false);
  const [forge, setForge] = React.useState('');
  const [salv, setSalv] = React.useState(null);
  const [salvSure, setSalvSure] = React.useState(false);
  const [diff, setDiff] = React.useState(null);
  const wide = useBqgWide();
  const party = st.party,
    m = party.members[slot] || party.members[0],
    key = beatQuestMemberKey(m);
  const gc = typeof BEAT_GEAR_COMMON !== 'undefined' ? BEAT_GEAR_COMMON.get() : null;
  const slotDefs = gc ? BEAT_GEAR_SLOTS : BEAT_QUEST_GEAR_SLOTS;
  const loQ = gc ? beatGearQuestLoadoutOf(gc) : st.loadout || {};
  const mine = loQ[key] || {};
  const mineAll = gc ? (gc.loadout.quest || {})[key] || {} : mine;
  const gcByUid = gc ? new Map(gc.gear.items.map(it => [it.uid, it])) : null;
  const byUid = new Map(st.gear.items.map(it => [it.uid, it]));
  const slotOf = it => gc ? beatGearSlotOf({
    ...it,
    from: 'quest'
  }) : BEAT_QUEST_GEAR_BY_ID[it.base].slot;
  const eq = beatQuestMemberEquipFx({
    gear: st.gear,
    loadout: st.loadout,
    weapons: st.weapons,
    wield: st.wield,
    sub: st.wsub,
    ...(gc ? {
      common: gc
    } : {})
  }, key, m.sp);
  const fx = eq.fx,
    stats = bqgStatsOf(m, fx);
  const seen = new Set(st.ui.seen);
  const ownerSp = uid => {
    const k = Object.keys(loQ).find(x => Object.values(loQ[x]).includes(uid));
    const mm = k ? party.members.find(x => beatQuestMemberKey(x) === k) : null;
    return mm ? mm.sp : '';
  };
  const curBaseOf = slotId => {
    const it = byUid.get(mine[slotId]);
    return it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
  };
  const before = React.useRef(null);
  React.useEffect(() => {
    if (!before.current || before.current.key !== key) return;
    const p = before.current.stats;
    before.current = null;
    setDiff({
      atk: stats.atk - p.atk,
      def: stats.def - p.def,
      hp: stats.hp - p.hp,
      speed: stats.speed - p.speed
    });
  }, [st.loadout]);
  const equip = uid => {
    before.current = {
      key,
      stats
    };
    if (pick === 'weapon' && eq.wpn) void beatQuestWield(key, null);
    void (gc ? beatQuestEquip5(key, pick, uid) : beatQuestEquip(key, pick, uid));
    if (uid) void beatQuestUiPatch({
      seen: [uid]
    });
  };
  const myW = (st.weapons && st.weapons.items || []).filter(w => w.sp === m.sp);
  const wieldTo = uid => {
    before.current = {
      key,
      stats
    };
    void beatQuestWield(key, uid);
  };
  const subIdx = /^sub[0-2]$/.test(pick) ? Number(pick.slice(3)) : -1;
  const subCur = subIdx >= 0 ? eq.subs[subIdx] || null : null;
  const subTo = (uid, flow) => {
    before.current = {
      key,
      stats
    };
    void beatQuestWieldSub(key, subIdx, uid, flow);
  };
  const pickSlot = id => {
    setDiff(null);
    setPick(pick === id ? '' : id);
  };
  const who = React.createElement("div", {
    className: "mhqg-who",
    "data-beat-quest-gear-who": true
  }, party.members.map((x, i) => React.createElement("button", {
    key: i,
    type: "button",
    "aria-pressed": i === slot,
    onClick: () => {
      setSlot(i);
      setDiff(null);
    }
  }, React.createElement(BeatQuestFace, {
    m: x
  }), React.createElement("span", null, x.name || beatQuestMonName(x.sp), React.createElement("small", {
    className: "num"
  }, "Lv.", beatQuestLevelOf(x.exp, x.aw).lv)))));
  const detailIt = detail ? byUid.get(detail) : null;
  const detailNode = detailIt ? React.createElement(BeatQuestGearDetail, {
    st: st,
    it: detailIt,
    m: m,
    onClose: () => setDetail(''),
    onForge: view === 'inv' ? uid => {
      setForge(uid);
      setView('forge');
    } : null
  }) : null;
  if (view === 'forge' && byUid.get(forge)) return React.createElement(BeatQuestGearForge, {
    st: st,
    it: byUid.get(forge),
    onBack: () => setView('inv')
  });
  if (view === 'fuse') return React.createElement(BeatQuestGearFuse, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'codex') return React.createElement(BeatQuestGearCodex, {
    st: st,
    onBack: () => setView('inv')
  });
  if (view === 'awake') return React.createElement(BeatQuestAwakeScreen, {
    key: key,
    st: st,
    m: m,
    who: who,
    onBack: () => setView('loadout')
  });
  if (view === 'inv') {
    const newIn = id => st.gear.items.filter(it => !seen.has(it.uid) && (id === 'all' || slotOf(it) === id)).length;
    const cntIn = id => st.gear.items.filter(it => id === 'all' || slotOf(it) === id).length;
    const worn = new Set(Object.values(loQ).flatMap(v => Object.values(v)));
    const inTab = it => tab === 'all' || slotOf(it) === tab;
    const hitCount = f => st.gear.items.filter(it => inTab(it) && bqgFilterHit(f, it, worn, seen)).length;
    const list = bqgSorted(st.gear.items.filter(it => inTab(it) && bqgFilterHit(filter, it, worn, seen)), st.ui.sort);
    const fCount = bqgFilterCount(filter);
    const canSalv = it => !it.lock && !worn.has(it.uid);
    const salvList = salv ? st.gear.items.filter(it => salv.has(it.uid) && canSalv(it)) : [];
    const salvGain = salvList.reduce((a, it) => a + beatQuestSalvageGain(it), 0),
      salvRare = salvList.some(it => it.rarity === 'R' || it.rarity === 'L');
    const salvPick = ids => {
      setSalvSure(false);
      setSalv(new Set(st.gear.items.filter(it => canSalv(it) && !it.plus && ids.includes(it.rarity)).map(it => it.uid)));
    };
    const salvToggle = it => {
      if (!canSalv(it)) return;
      const n = new Set(salv);
      if (n.has(it.uid)) n.delete(it.uid);else n.add(it.uid);
      setSalvSure(false);
      setSalv(n);
    };
    const salvGo = () => {
      if (salvRare && !salvSure) {
        setSalvSure(true);
        return;
      }
      void beatQuestSalvageGear(salvList.map(it => it.uid));
      setSalv(null);
      setSalvSure(false);
    };
    const leave = () => {
      void beatQuestUiPatch({
        seen: st.gear.items.map(it => it.uid)
      });
      setView('loadout');
    };
    return React.createElement("div", {
      "data-mh-screen": true,
      "data-beat-quest-gear": "inv",
      className: "mhqg"
    }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
      className: "mhqg-hd"
    }, React.createElement(ScreenHead, {
      title: salv ? 'まとめて分解' : '持ち物',
      onBack: salv ? () => {
        setSalv(null);
        setSalvSure(false);
      } : leave,
      backLabel: salv ? '持ち物へ' : '装備へ',
      compact: true,
      right: salv ? null : React.createElement(ChipButton, {
        "data-beat-quest-gear-codex-open": true,
        onClick: () => setView('codex')
      }, "図鑑")
    })), React.createElement("div", {
      className: "mhqg-tabs",
      "data-beat-quest-gear-tabs": true
    }, [{
      id: 'all',
      name: '全部'
    }, ...slotDefs].map(g => {
      const n = newIn(g.id);
      return React.createElement("button", {
        key: g.id,
        type: "button",
        "aria-pressed": tab === g.id,
        onClick: () => setTab(g.id)
      }, g.name, React.createElement("small", {
        className: "num"
      }, cntIn(g.id)), n ? React.createElement("i", {
        className: "num"
      }, n) : null);
    })), salv ? React.createElement("div", {
      className: "mhqg-quick",
      "data-beat-quest-gear-salv-quick": true
    }, React.createElement(ChipButton, {
      "data-beat-quest-gear-salv-n": true,
      onClick: () => salvPick(['N'])
    }, "ふつう全部"), React.createElement(ChipButton, {
      "data-beat-quest-gear-salv-u": true,
      onClick: () => salvPick(['N', 'U'])
    }, "レア以下"), React.createElement("span", {
      className: "note"
    }, "鍵と装備中は残る")) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "mhqg-quick"
    }, React.createElement(SegSwitch, {
      "data-beat-quest-gear-sort": true,
      items: BQG_SORT_ITEMS,
      value: st.ui.sort,
      onChange: id => void beatQuestUiPatch({
        sort: id
      })
    }), React.createElement("div", {
      className: "tools"
    }, React.createElement("span", {
      className: "cnt num"
    }, st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX), React.createElement(ChipButton, {
      "data-beat-quest-gear-filter-open": true,
      className: fCount ? 'on' : '',
      onClick: () => setFilterOpen(true)
    }, "絞り込み", fCount ? ` ${fCount}` : ''))), fCount ? React.createElement("div", {
      className: "mhqg-active",
      "data-beat-quest-gear-filter-active": true
    }, filter.insc.length ? React.createElement(ChipButton, {
      onClick: () => setFilter({
        ...filter,
        insc: []
      })
    }, BEAT_QUEST_INSCS.filter(x => filter.insc.includes(x.id)).map(x => x.name).join('・'), React.createElement("span", {
      className: "x"
    }, "✕")) : null, filter.rar.length ? React.createElement(ChipButton, {
      onClick: () => setFilter({
        ...filter,
        rar: []
      })
    }, BEAT_QUEST_RARITIES.filter(r => filter.rar.includes(r.id)).map(r => r.name).join('・'), React.createElement("span", {
      className: "x"
    }, "✕")) : null, BQG_FILTER_FLAGS.filter(([k]) => filter[k]).map(([k, label]) => React.createElement(ChipButton, {
      key: k,
      onClick: () => setFilter({
        ...filter,
        [k]: false
      })
    }, label, React.createElement("span", {
      className: "x"
    }, "✕"))), React.createElement("span", {
      className: "cnt num"
    }, list.length, "個")) : null), React.createElement("div", {
      className: "mhqg-list"
    }, list.length ? React.createElement("div", {
      className: "mhqg-grid"
    }, list.map(it => React.createElement(BeatQuestGearTile, {
      key: it.uid,
      "data-beat-quest-gear-item": it.base,
      "data-beat-quest-gear-uid": it.uid,
      it: it,
      owner: ownerSp(it.uid),
      cmp: salv || mine[slotOf(it)] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[slotOf(it)])),
      isNew: !salv && !seen.has(it.uid),
      dim: !!salv && !canSalv(it),
      chk: !!salv && salv.has(it.uid) && canSalv(it),
      onClick: () => {
        if (salv) {
          salvToggle(it);
          return;
        }
        setDetail(it.uid);
        void beatQuestUiPatch({
          seen: [it.uid]
        });
      }
    }))) : React.createElement("p", {
      className: "mhqg-none"
    }, fCount ? '当てはまる装備が無い' : 'まだ無い。クエストの落とし物で手に入る')), salv ? React.createElement("div", {
      className: "mhqg-ft two",
      "data-beat-quest-gear-salv-ft": true
    }, React.createElement("span", {
      className: "gain"
    }, React.createElement("span", {
      className: "num"
    }, salvList.length, "個"), " ▶ ", BQG_SHARD, React.createElement("b", {
      className: "num"
    }, "+", salvGain)), React.createElement(PlateButton, {
      tone: "danger",
      "data-beat-quest-gear-salv-go": true,
      disabled: !salvList.length,
      onClick: salvGo
    }, salvSure ? '本当に分解する' : '分解する')) : React.createElement("div", {
      className: "mhqg-ft two"
    }, React.createElement("span", {
      className: "gain",
      "data-beat-quest-gear-shard": true
    }, BQG_SHARD, React.createElement("b", {
      className: "num"
    }, st.mats.shard.toLocaleString())), React.createElement(PlateButton, {
      thin: true,
      "data-beat-quest-gear-fuse-open": true,
      disabled: !st.gear.items.length,
      onClick: () => setView('fuse')
    }, "合成"), React.createElement(PlateButton, {
      thin: true,
      "data-beat-quest-gear-salv-open": true,
      disabled: !st.gear.items.length,
      onClick: () => {
        setSalv(new Set());
        setSalvSure(false);
      }
    }, "まとめて分解")), filterOpen ? React.createElement(BeatQuestGearFilter, {
      value: filter,
      count: hitCount,
      onApply: setFilter,
      onClose: () => setFilterOpen(false)
    }) : null, detailNode);
  }
  const pickSlotDef = slotDefs.find(g => g.id === pick);
  const pickItems = pick ? bqgSorted(st.gear.items.filter(it => slotOf(it) === pick), 'power') : [];
  const pickCur = pick ? curBaseOf(pick) : null;
  const setsOn = gc ? bqgSetsOn5(mine, byUid) : beatQuestSetsOn(st.loadout, st.gear, key);
  const subsNode = gc ? React.createElement("div", {
    className: "mhqg-subs",
    "data-beat-quest-gear-subs": true
  }, Array.from({
    length: BEAT_QUEST_SUB.max
  }, (_, i) => {
    const x = eq.subs[i];
    const t = x ? beatQuestSubTech(x.w, x.s) : null;
    return React.createElement("figure", {
      key: i,
      className: x ? `r${x.w.rarity}` : ''
    }, React.createElement("figcaption", null, "サブ", i + 1), x ? React.createElement(BeatQuestWeaponTile, {
      "data-beat-quest-gear-sub": i,
      w: x.w,
      on: pick === `sub${i}`,
      onClick: () => pickSlot(`sub${i}`)
    }) : React.createElement("button", {
      type: "button",
      className: "mhqg-tile empty",
      "data-beat-quest-gear-sub": i,
      "aria-pressed": pick === `sub${i}`,
      "aria-label": `サブ${i + 1}を選ぶ`,
      onClick: () => pickSlot(`sub${i}`)
    }), React.createElement("p", null, x ? beatQuestWeaponName(x.w) : 'なし'), React.createElement("b", {
      className: "pv"
    }, t ? `${x.s === 'u' ? '②' : '①'}${t.name}` : ''));
  })) : null;
  const subsAside = !!(subsNode && wide && !pick);
  const dnum = (v, unit = '') => diff && v ? React.createElement("em", {
    className: `num ${v > 0 ? 'up' : 'down'}`
  }, v > 0 ? '▲' : '▼', Math.abs(v), unit) : React.createElement("em", null);
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-beat-quest-gear": "loadout",
    className: "mhqg"
  }, React.createElement(BeatQuestGearStyle, null), React.createElement("div", {
    className: "mhqg-hd"
  }, React.createElement(ScreenHead, {
    title: "装備",
    onBack: onBack,
    backLabel: "クエストへ",
    compact: true,
    right: React.createElement(ChipButton, {
      "data-beat-quest-gear-inv-open": true,
      onClick: () => {
        setPick('');
        setDiff(null);
        setView('inv');
      }
    }, "持ち物 ", st.gear.items.length, "/", BEAT_QUEST_GEAR_MAX)
  })), who, React.createElement("div", {
    className: `mhqg-hero${pick ? ' short' : ''} a${m.aw || 0}`,
    "data-beat-quest-gear-hero": true
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/forest_night.jpg",
    alt: "",
    draggable: false
  }), React.createElement("div", {
    className: "mon"
  }, React.createElement(BeatQuestBody, {
    m: m,
    size: 300,
    style: {
      maxWidth: '100%',
      maxHeight: '100%',
      objectFit: 'contain'
    }
  })), React.createElement("p", {
    className: "type"
  }, (BEAT_QUEST_ELEMENTS[beatQuestMemberStats(m).el] || {}).label || '', React.createElement("b", {
    className: "num"
  }, "Lv.", stats.lv)), pick ? null : React.createElement(BeatQuestAwakePips, {
    aw: m.aw || 0
  }), pick ? null : React.createElement(ChipButton, {
    className: "go",
    "data-beat-quest-awake-open": true,
    onClick: () => {
      setDiff(null);
      setView('awake');
    }
  }, "覚醒")), React.createElement("div", {
    className: "mhqg-stats",
    "data-beat-quest-gear-stats": true
  }, React.createElement("div", null, React.createElement("span", null, "攻撃"), React.createElement("b", {
    className: "num"
  }, stats.atk.toLocaleString()), dnum(diff && diff.atk)), React.createElement("div", null, React.createElement("span", null, "防御"), React.createElement("b", {
    className: "num"
  }, stats.def.toLocaleString()), dnum(diff && diff.def)), React.createElement("div", null, React.createElement("span", null, "体力"), React.createElement("b", {
    className: "num"
  }, stats.hp.toLocaleString()), dnum(diff && diff.hp)), React.createElement("div", null, React.createElement("span", null, "素早さ"), React.createElement("b", {
    className: "num"
  }, stats.speed), dnum(diff && diff.speed))), React.createElement("div", {
    className: `mhqg-slots${gc ? ' five' : ''}`,
    "data-beat-quest-gear-slots": true
  }, slotDefs.map(g => {
    const it = byUid.get(mine[g.id]);
    const b = it ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    const lit = !!(b && b.set && setsOn.some(x => x.id === b.set && x.n >= 2));
    const wpn = g.id === 'weapon' ? eq.wpn : null;
    const dIt = gc && !it && !wpn ? gcByUid.get(mineAll[g.id]) : null;
    const db = dIt ? beatGearBaseOf(dIt) : null;
    const pv = gc && g.id !== 'weapon' && it ? beatGearPassiveOf({
      ...it,
      from: 'quest'
    }) : null;
    const rar = wpn ? wpn.rarity : b ? b.rarity : dIt ? dIt.rarity : '';
    return React.createElement(React.Fragment, {
      key: g.id
    }, React.createElement("figure", {
      className: `${rar ? `r${rar}` : ''}${lit && !wpn ? ' set' : ''}`
    }, React.createElement("figcaption", null, g.name), wpn ? React.createElement(BeatQuestWeaponTile, {
      "data-beat-quest-gear-slot": g.id,
      "data-beat-quest-gear-wield": wpn.uid,
      w: wpn,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : it ? React.createElement(BeatQuestGearTile, {
      "data-beat-quest-gear-slot": g.id,
      it: it,
      on: pick === g.id,
      onClick: () => pickSlot(g.id)
    }) : dIt ? React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: `mhqg-tile r${dIt.rarity}`,
      "aria-pressed": pick === g.id,
      "aria-label": db ? db.name : g.name,
      onClick: () => pickSlot(g.id)
    }, React.createElement(BeatQuestGearIcon, {
      baseId: ""
    })) : React.createElement("button", {
      type: "button",
      "data-beat-quest-gear-slot": g.id,
      className: "mhqg-tile empty",
      "aria-pressed": pick === g.id,
      "aria-label": `${g.name}を選ぶ`,
      onClick: () => pickSlot(g.id)
    }), React.createElement("p", null, wpn ? beatQuestWeaponName(wpn) : b ? b.name : db ? db.name : 'なし'), gc ? React.createElement("b", {
      className: "pv",
      "data-beat-quest-gear-passive": pv ? pv.id : ''
    }, wpn ? '武器' : pv ? pv.name : '') : null), g.id === 'weapon' && !wide ? subsNode : null);
  }), wide && pick && subsNode ? subsNode : null, setsOn.length ? React.createElement("div", {
    className: "mhqg-set",
    "data-beat-quest-gear-set": true
  }, setsOn.map(x => React.createElement("span", {
    key: x.id,
    className: x.n >= 2 ? 'on' : ''
  }, x.name, " ", React.createElement("b", {
    className: "num"
  }, x.n, "/", x.max)))) : null), subsAside ? subsNode : null, subIdx >= 0 ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, "サブ", subIdx + 1, "を選ぶ"), subCur ? React.createElement(ChipButton, {
    "data-beat-quest-gear-sub-off": true,
    onClick: () => subTo(null, 'n')
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), subCur ? React.createElement("div", {
    className: `mhqg-now r${subCur.w.rarity}`,
    "data-beat-quest-gear-sub-now": true
  }, React.createElement("b", null, beatQuestWeaponName(subCur.w)), React.createElement(SegSwitch, {
    "data-beat-quest-gear-sub-flow": true,
    items: BEAT_QUEST_SUB.slots.map(f => {
      const t = beatQuestWeaponTechOf(subCur.w, f);
      return {
        id: f,
        label: `${f === 'u' ? '②' : '①'}${t ? t.name : ''}`
      };
    }),
    value: subCur.s,
    onChange: f => subTo(subCur.w.uid, f)
  })) : React.createElement("div", {
    className: "mhqg-now"
  }, React.createElement("b", null, "なし"), React.createElement("span", null, "サブのわざは①か②から1つ")), myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).length ? React.createElement("div", {
    className: "mhqg-grid"
  }, myW.filter(w => !eq.wpn || w.uid !== eq.wpn.uid).map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!subCur && subCur.w.uid === w.uid,
    onClick: () => subTo(w.uid, subCur ? subCur.s : 'n')
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "このモンスターの武器はまだ無い。クエストの落とし物で手に入る")) : pick && pickSlotDef ? React.createElement("div", {
    className: "mhqg-pick",
    "data-beat-quest-gear-pick": pick
  }, React.createElement("div", {
    className: "tools"
  }, React.createElement("b", null, pickSlotDef.name, "を選ぶ"), pick === 'weapon' && eq.wpn ? React.createElement(ChipButton, {
    "data-beat-quest-gear-unwield": true,
    onClick: () => wieldTo(null)
  }, "外す") : mine[pick] ? React.createElement(ChipButton, {
    "data-beat-quest-gear-off": true,
    onClick: () => equip(null)
  }, "外す") : null, React.createElement(ChipButton, {
    onClick: () => {
      setPick('');
      setDiff(null);
    }
  }, "たたむ")), pick === 'weapon' && eq.wpn ? React.createElement("div", {
    className: `mhqg-now r${eq.wpn.rarity}`
  }, React.createElement("b", null, beatQuestWeaponName(eq.wpn)), React.createElement("span", null, beatQuestWeaponTechs(eq.wpn).map(t => t.name).join('・'))) : React.createElement("div", {
    className: `mhqg-now${pickCur ? ` r${pickCur.rarity}` : ''}`
  }, React.createElement("b", null, pickCur ? pickCur.name : 'なし'), React.createElement("span", null, pickCur ? pickCur.gain : '—'), React.createElement("span", {
    className: "cost"
  }, pickCur && pickCur.cost ? pickCur.cost : '')), pick === 'weapon' && gc && myW.length ? React.createElement("div", {
    className: "mhqg-grid",
    "data-beat-quest-gear-wield-list": true
  }, myW.map(w => React.createElement(BeatQuestWeaponTile, {
    key: w.uid,
    "data-beat-quest-gear-weapon": w.uid,
    w: w,
    on: !!eq.wpn && eq.wpn.uid === w.uid,
    onClick: () => wieldTo(w.uid)
  }))) : null, pickItems.length ? React.createElement("div", {
    className: "mhqg-grid"
  }, pickItems.map(it => React.createElement(BeatQuestGearTile, {
    key: it.uid,
    "data-beat-quest-gear-item": it.base,
    it: it,
    on: mine[pick] === it.uid && !(pick === 'weapon' && eq.wpn),
    owner: ownerSp(it.uid) === m.sp && mine[pick] === it.uid ? '' : ownerSp(it.uid),
    cmp: mine[pick] === it.uid ? 0 : bqgCmp(it, byUid.get(mine[pick])),
    isNew: !seen.has(it.uid),
    onClick: () => equip(it.uid)
  }))) : React.createElement("p", {
    className: "mhqg-none"
  }, "この枠の装備はまだ無い。クエストの落とし物で手に入る")) : React.createElement("div", {
    className: "mhqg-ft"
  }, React.createElement(PlateButton, {
    "data-beat-quest-gear-auto": true,
    disabled: !st.gear.items.length,
    onClick: () => {
      before.current = {
        key,
        stats
      };
      void (gc ? beatQuestEquipAuto5(key) : beatQuestEquipAuto(key));
    }
  }, "おすすめで付ける")), detailNode);
};
const BEAT_GEAR_COMMON_KEY = 'mh_gear_common_v1';
const BEAT_GEAR_COMMON_LOADOUT_KEY = 'mh_gear_common_loadout_v1';
const BEAT_GEAR_COMMON_CODEX_KEY = 'mh_gear_common_book_v1';
const BEAT_GEAR_COMMON_MIGRATED_KEY = 'mh_gear_common_migrated_v1';
const BEAT_GEAR_OLD_KEYS = Object.freeze({
  dGear: 'mh_rhythm_dungeon_gear_v1',
  dLoadout: 'mh_rhythm_dungeon_loadout_v1',
  dCodex: 'mh_rhythm_dungeon_collection_v1',
  dRun: 'mh_rhythm_dungeon_run_v1',
  qGear: 'mh_beat_quest_gear_v1',
  qLoadout: 'mh_beat_quest_loadout_v1',
  qCodex: 'mh_beat_quest_gear_book_v1',
  qMats: 'mh_beat_quest_mats_v1'
});
const beatGearCommonOn = () => typeof beatQuestOpen === 'function' && beatQuestOpen() === true;
const BEAT_GEAR_SLOTS = Object.freeze([Object.freeze({
  id: 'weapon',
  name: '武器',
  battle: true,
  play: false
}), Object.freeze({
  id: 'arm',
  name: '腕',
  battle: true,
  play: true
}), Object.freeze({
  id: 'chest',
  name: '胸',
  battle: true,
  play: true
}), Object.freeze({
  id: 'charm',
  name: 'お守り',
  battle: true,
  play: true
}), Object.freeze({
  id: 'inst',
  name: '楽器',
  battle: true,
  play: false
})]);
const BEAT_GEAR_SLOT_IDS = Object.freeze(BEAT_GEAR_SLOTS.map(s => s.id));
const BEAT_GEAR_PLAY_SLOTS = Object.freeze(['arm', 'chest', 'charm']);
const BEAT_GEAR_QUEST_SLOT_MOVE = Object.freeze({
  gamble_ring: 'arm',
  mu_horn: 'charm',
  cursed_mask: 'chest',
  heavy_shield: 'chest',
  stone_pendant: 'chest'
});
const BEAT_GEAR_RARITIES = Object.freeze([Object.freeze({
  id: 'N',
  name: 'ふつう',
  color: '#e2e8f0'
}), Object.freeze({
  id: 'U',
  name: 'レア',
  color: '#60a5fa'
}), Object.freeze({
  id: 'R',
  name: 'エピック',
  color: '#c084fc'
}), Object.freeze({
  id: 'L',
  name: '伝説',
  color: '#fb923c'
})]);
const BEAT_GEAR_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_GEAR_RARITIES.map(r => [r.id, r])));
const BEAT_GEAR_RARITY_IDX = Object.freeze({
  N: 0,
  U: 1,
  R: 2,
  L: 3
});
const BEAT_GEAR_BAG_MAX = 120;
const BEAT_GEAR_PLUS_MAX = 10;
const BEAT_GEAR_MAT_MAX = 9999999;
const BEAT_GEAR_UID_RE = /^[\w-]{1,40}$/;
const beatGearBaseOf = it => {
  if (!it) return null;
  if (it.from === 'dungeon') return typeof RHYTHM_DUNGEON_GEAR_BY_ID !== 'undefined' ? RHYTHM_DUNGEON_GEAR_BY_ID[it.base] || null : null;
  if (it.from === 'quest') return typeof BEAT_QUEST_GEAR_BY_ID !== 'undefined' ? BEAT_QUEST_GEAR_BY_ID[it.base] || null : null;
  return null;
};
const beatGearSlotOf = it => {
  const b = beatGearBaseOf(it);
  if (!b) return null;
  if (it.from === 'quest') return BEAT_GEAR_QUEST_SLOT_MOVE[b.id] || b.slot;
  return b.slot;
};
const BEAT_GEAR_BATTLE_FACE = Object.freeze({
  arm: Object.freeze({
    fx: 'atk',
    label: '攻撃',
    v: Object.freeze([4, 6, 8, 10])
  }),
  chest: Object.freeze({
    fx: 'hp',
    label: '体力',
    v: Object.freeze([6, 8, 10, 14])
  }),
  charm: Object.freeze({
    fx: 'guardUp',
    label: '守り',
    v: Object.freeze([3, 4, 6, 8])
  })
});
const BEAT_GEAR_PLAY_FACE = Object.freeze({
  arm: Object.freeze({
    fx: 'score',
    v: Object.freeze([1, 1, 2, 3]),
    label: v => `点数 +${v}%`
  }),
  chest: Object.freeze({
    fx: 'life',
    v: Object.freeze([30, 45, 60, 80]),
    label: v => `最大ライフ +${v}`
  }),
  charm: Object.freeze({
    fx: 'heal',
    v: Object.freeze([10, 15, 20, 30]),
    label: v => `階ごとに回復 +${v}`
  })
});
const beatGearPlayPlusMul = plus => 1 + 0.05 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const beatGearBattlePlusMul = plus => 1 + 0.08 * Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(plus) || 0)));
const BEAT_GEAR_PLAY_SCALE = Object.freeze(['life', 'drop', 'claw', 'marvHeal', 'chainHeal']);
const beatGearBattleFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  if (it.from === 'quest') return typeof beatQuestItemFx === 'function' ? beatQuestItemFx(it) : {};
  const face = BEAT_GEAR_BATTLE_FACE[beatGearSlotOf(it)];
  if (!face) return {};
  const v = face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0];
  return {
    [face.fx]: Math.round(v / 100 * beatGearBattlePlusMul(it.plus) * 1000) / 1000
  };
};
const beatGearCommonFx = (c, memberKey, noWeapon = false) => {
  const fx = {};
  const slots = c && c.loadout && c.loadout.quest && c.loadout.quest[memberKey] ? c.loadout.quest[memberKey] : {};
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map(it => [it.uid, it]));
  const sum = typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS : ['atk', 'hp', 'guardUp'];
  const add = (k, v) => {
    fx[k] = sum.includes(k) ? (fx[k] || 0) + v : v;
  };
  const sets = {};
  for (const id of BEAT_GEAR_SLOT_IDS) {
    if (id === 'weapon' && noWeapon) continue;
    const it = byUid.get(slots[id]);
    if (!it || beatGearSlotOf(it) !== id) continue;
    for (const [k, v] of Object.entries(beatGearBattleFx(it))) add(k, v);
    const b = it.from === 'quest' && typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
    if (b && b.set) (sets[b.set] = sets[b.set] || new Set()).add(b.id);
  }
  if (typeof BEAT_QUEST_SET_BY_ID === 'object') for (const [sid, got] of Object.entries(sets)) {
    const d = BEAT_QUEST_SET_BY_ID[sid];
    if (!d) continue;
    if (got.size >= 2) for (const [k, v] of Object.entries(d.two)) add(k, v);
    if (got.size >= 3) for (const [k, v] of Object.entries(d.three)) add(k, v);
  }
  return fx;
};
const BEAT_GEAR_PASSIVES = Object.freeze([Object.freeze({
  id: 'streak',
  fx: 'streak',
  name: '連撃'
}), Object.freeze({
  id: 'gamble',
  fx: 'gamble',
  name: '賭け'
}), Object.freeze({
  id: 'guard',
  fx: 'guardUp',
  name: '守り'
}), Object.freeze({
  id: 'curse',
  fx: 'drop',
  name: '呪い'
}), Object.freeze({
  id: 'heal',
  fx: 'healer',
  name: '癒し'
}), Object.freeze({
  id: 'guts',
  fx: 'gutsUp',
  name: 'ガッツ'
}), Object.freeze({
  id: 'count',
  fx: 'outer',
  name: '成績の数え方'
}), Object.freeze({
  id: 'count',
  fx: 'hold',
  name: '成績の数え方'
}), Object.freeze({
  id: 'count',
  fx: 'flick',
  name: '成績の数え方'
})]);
const beatGearPassiveOf = it => {
  if (!it || it.from !== 'quest' || beatGearSlotOf(it) === 'weapon') return null;
  const b = typeof BEAT_QUEST_GEAR_BY_ID === 'object' ? BEAT_QUEST_GEAR_BY_ID[it.base] : null;
  if (!b || !b.fx) return null;
  const p = BEAT_GEAR_PASSIVES.find(x => Number.isFinite(b.fx[x.fx]) && b.fx[x.fx] > 0);
  if (!p) return null;
  return {
    id: p.id,
    name: p.name,
    text: `${b.gain}${b.cost ? `・${b.cost}` : ''}`
  };
};
const beatGearQuestLoadoutOf = c => {
  const byUid = new Map((c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).map(it => [it.uid, it]));
  const out = {};
  for (const [k, v] of Object.entries(c && c.loadout && c.loadout.quest || {})) {
    const slots = Object.fromEntries(Object.entries(v || {}).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
const beatGearQuestEquip5 = (c, memberKey, slot, uid) => {
  const lo = {};
  for (const [k, v] of Object.entries(beatGearQuestLoadoutOf(c))) {
    const slots = Object.fromEntries(Object.entries(v).filter(([s, u]) => !(uid && u === uid) && !(k === memberKey && s === slot)));
    if (Object.keys(slots).length) lo[k] = slots;
  }
  if (uid) lo[memberKey] = {
    ...(lo[memberKey] || {}),
    [slot]: uid
  };
  return lo;
};
const beatGearQuestAuto5 = (c, memberKey) => {
  const lo = beatGearQuestLoadoutOf(c);
  const items = (c && c.gear && Array.isArray(c.gear.items) ? c.gear.items : []).filter(it => it.from === 'quest');
  const byUid = new Map(items.map(it => [it.uid, it]));
  const others = new Set(Object.entries(lo).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const score = it => typeof beatQuestItemScore === 'function' ? beatQuestItemScore(it) : 0;
  const mine = {
    ...(lo[memberKey] || {})
  };
  for (const s of BEAT_GEAR_SLOT_IDS) {
    const cur = byUid.get(mine[s]);
    let best = cur || null,
      bs = cur ? score(cur) : -1;
    for (const it of items) {
      if (others.has(it.uid) || beatGearSlotOf(it) !== s) continue;
      const sc = score(it);
      if (sc > bs) {
        best = it;
        bs = sc;
      }
    }
    if (best) mine[s] = best.uid;
  }
  return {
    ...lo,
    [memberKey]: mine
  };
};
const beatGearPlayFx = it => {
  const b = beatGearBaseOf(it);
  if (!b) return {};
  const out = {};
  if (it.from === 'dungeon') {
    const up = beatGearPlayPlusMul(it.plus);
    for (const [k, v] of Object.entries(b.fx)) out[k] = (out[k] || 0) + (BEAT_GEAR_PLAY_SCALE.includes(k) ? Math.round(v * up) : v);
    const AF = typeof RHYTHM_DUNGEON_AFFIX_BY_K !== 'undefined' ? RHYTHM_DUNGEON_AFFIX_BY_K : {};
    for (const a of Array.isArray(it.affixes) ? it.affixes : []) if (a && AF[a.k] && Number.isFinite(Number(a.v))) out[a.k] = (out[a.k] || 0) + Number(a.v);
    return out;
  }
  const face = BEAT_GEAR_PLAY_FACE[beatGearSlotOf(it)];
  if (!face) return out;
  out[face.fx] = Math.round(face.v[BEAT_GEAR_RARITY_IDX[it.rarity] || 0] * beatGearPlayPlusMul(it.plus));
  return out;
};
const BEAT_GEAR_PLAY_CAP = Object.freeze({
  life: 390,
  heal: 90,
  score: 9,
  boss: 60
});
const BEAT_GEAR_PLAY_KEYS = Object.freeze(['life', 'heal', 'score', 'boss', 'curse', 'drop', 'shield', 'coverHalf', 'heavyImmune', 'claw', 'marvHeal', 'zanBoss', 'reflect', 'crown', 'extraDoor', 'chainHeal']);
const beatGearPlayStats = items => {
  const out = Object.fromEntries(BEAT_GEAR_PLAY_KEYS.map(k => [k, 0]));
  for (const it of Array.isArray(items) ? items : []) {
    if (!BEAT_GEAR_PLAY_SLOTS.includes(beatGearSlotOf(it))) continue;
    for (const [k, v] of Object.entries(beatGearPlayFx(it))) if (k in out && Number.isFinite(v)) out[k] += v;
  }
  for (const [k, cap] of Object.entries(BEAT_GEAR_PLAY_CAP)) out[k] = Math.min(cap, out[k]);
  return out;
};
const beatGearNormalizeItem = raw => {
  if (!raw || typeof raw !== 'object' || typeof raw.uid !== 'string' || !BEAT_GEAR_UID_RE.test(raw.uid)) return null;
  const it = {
    uid: raw.uid,
    base: raw.base,
    from: raw.from
  };
  const b = beatGearBaseOf(it);
  if (!b) return null;
  const plus = Number.isFinite(Number(raw.plus)) ? Math.max(0, Math.min(BEAT_GEAR_PLUS_MAX, Math.floor(Number(raw.plus)))) : 0;
  const lock = raw.lock === true ? {
    lock: true
  } : {};
  const fresh = raw.isNew === true ? {
    isNew: true
  } : {};
  if (it.from === 'dungeon') {
    const one = typeof rhythmDungeonNormalizeItem === 'function' ? rhythmDungeonNormalizeItem({
      ...raw,
      plus: 0
    }) : null;
    if (!one) return null;
    return {
      uid: one.uid,
      base: one.base,
      from: 'dungeon',
      rarity: one.rarity,
      ...(plus ? {
        plus
      } : {}),
      affixes: one.affixes,
      ...(one.floor ? {
        floor: one.floor
      } : {}),
      ...lock,
      ...fresh
    };
  }
  const q = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear({
    items: [{
      ...raw
    }]
  }).items[0] : null;
  if (!q) return null;
  const {
    lock: _l,
    ...rest
  } = q;
  return {
    ...rest,
    from: 'quest',
    ...lock,
    ...fresh
  };
};
const beatGearMatNum = v => Number.isFinite(Number(v)) ? Math.max(0, Math.min(BEAT_GEAR_MAT_MAX, Math.floor(Number(v)))) : 0;
const beatGearNormalize = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const seen = new Set(),
    items = [];
  for (const x of Array.isArray(src.items) ? src.items : []) {
    const n = beatGearNormalizeItem(x);
    if (n && !seen.has(n.uid)) {
      seen.add(n.uid);
      items.push(n);
      if (items.length >= BEAT_GEAR_BAG_MAX) break;
    }
  }
  const m = src.mats && typeof src.mats === 'object' ? src.mats : {};
  return {
    v: 1,
    items,
    mats: {
      shard: beatGearMatNum(m.shard),
      stone: beatGearMatNum(m.stone),
      soul: beatGearMatNum(m.soul),
      keeper: beatGearMatNum(m.keeper)
    }
  };
};
const beatGearNormalizeLoadout = (raw, gear) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const byUid = new Map((gear && Array.isArray(gear.items) ? gear.items : []).map(it => [it.uid, it]));
  const fits = (uid, slot) => {
    const it = byUid.get(uid);
    return !!it && beatGearSlotOf(it) === slot;
  };
  const dungeon = {};
  const d = src.dungeon && typeof src.dungeon === 'object' ? src.dungeon : {};
  for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof d[s] === 'string' && fits(d[s], s)) dungeon[s] = d[s];
  const quest = {},
    used = new Set();
  const q = src.quest && typeof src.quest === 'object' && !Array.isArray(src.quest) ? src.quest : {};
  for (const [k, v] of Object.entries(q)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : typeof k === 'string' && k.length <= 80;
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_GEAR_SLOT_IDS) if (typeof v[s] === 'string' && !used.has(v[s]) && fits(v[s], s)) {
      slots[s] = v[s];
      used.add(v[s]);
    }
    if (Object.keys(slots).length) quest[k] = slots;
  }
  return {
    dungeon,
    quest
  };
};
const beatGearCodexKey = it => it && (it.from === 'dungeon' || it.from === 'quest') ? `${it.from === 'dungeon' ? 'd' : 'q'}:${it.base}` : '';
const beatGearNormalizeCodex = (raw, gear = null) => {
  const seen = {};
  const src = raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen) ? raw.seen : {};
  for (const [k, v] of Object.entries(src)) {
    const m = /^([dq]):([A-Za-z0-9_]{1,40})$/.exec(k);
    const n = Number(v);
    if (!m || !Number.isFinite(n) || n < 1) continue;
    seen[k] = Math.min(99999, Math.floor(n));
    if (Object.keys(seen).length >= 800) break;
  }
  for (const it of gear && Array.isArray(gear.items) ? gear.items : []) {
    const k = beatGearCodexKey(it);
    if (k && !seen[k]) seen[k] = 1;
  }
  return {
    seen
  };
};
const beatGearMigrateValues = old => {
  const o = old && typeof old === 'object' ? old : {};
  const dG = typeof rhythmDungeonNormalizeGear === 'function' ? rhythmDungeonNormalizeGear(o.dGear) : {
    items: [],
    shards: 0
  };
  const dL = typeof rhythmDungeonNormalizeLoadout === 'function' ? rhythmDungeonNormalizeLoadout(o.dLoadout, dG) : {};
  const qG = typeof beatQuestNormalizeGear === 'function' ? beatQuestNormalizeGear(o.qGear) : {
    items: []
  };
  const qL = typeof beatQuestNormalizeLoadout === 'function' ? beatQuestNormalizeLoadout(o.qLoadout, qG) : {};
  const qM = typeof beatQuestNormalizeMats === 'function' ? beatQuestNormalizeMats(o.qMats) : {
    shard: 0,
    stone: 0,
    soul: 0,
    keeper: 0
  };
  const items = [],
    taken = new Set();
  for (const it of dG.items) {
    const {
      plus,
      ...rest
    } = it;
    items.push({
      ...rest,
      from: 'dungeon',
      ...(plus ? {
        plus: Math.min(BEAT_GEAR_PLUS_MAX, plus * 2)
      } : {})
    });
    taken.add(it.uid);
  }
  const rename = {};
  for (const it of qG.items) {
    let uid = it.uid;
    if (taken.has(uid)) {
      uid = `${uid.slice(0, 39)}q`;
      let n = 0;
      while (taken.has(uid)) uid = `${it.uid.slice(0, 36)}q${(n++).toString(36)}`.slice(0, 40);
      rename[it.uid] = uid;
    }
    taken.add(uid);
    items.push({
      ...it,
      uid,
      from: 'quest'
    });
  }
  const gear = beatGearNormalize({
    items,
    mats: {
      shard: dG.shards + qM.shard,
      stone: qM.stone,
      soul: qM.soul,
      keeper: qM.keeper
    }
  });
  const quest = {};
  for (const [k, v] of Object.entries(qL)) {
    const slots = {};
    for (const s of ['weapon', 'charm', 'deco', 'inst']) {
      const u = v[s];
      if (!u) continue;
      const uid = rename[u] || u;
      const it = gear.items.find(x => x.uid === uid);
      const to = it && beatGearSlotOf(it);
      if (to && !slots[to]) slots[to] = uid;
    }
    if (Object.keys(slots).length) quest[k] = slots;
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon: {
      ...dL
    },
    quest
  }, gear);
  const seen = {};
  const dC = typeof rhythmDungeonNormalizeCodex === 'function' ? rhythmDungeonNormalizeCodex(o.dCodex, dG) : {
    seen: {}
  };
  const qC = typeof beatQuestNormalizeCodex === 'function' ? beatQuestNormalizeCodex(o.qCodex) : {
    got: {}
  };
  for (const [k, n] of Object.entries(dC.seen || {})) seen[`d:${k}`] = n;
  for (const [k, n] of Object.entries(qC.got || {})) if (typeof BEAT_QUEST_GEAR_BY_ID === 'undefined' || BEAT_QUEST_GEAR_BY_ID[k]) seen[`q:${k}`] = n;
  const codex = beatGearNormalizeCodex({
    seen
  }, gear);
  return {
    gear,
    loadout,
    codex
  };
};
const beatGearMigrate = async (io, now = Date.now()) => {
  try {
    const mark = await io.get(BEAT_GEAR_COMMON_MIGRATED_KEY, null);
    if (mark && typeof mark === 'object' && mark.v === 1) return 'done';
    const K = BEAT_GEAR_OLD_KEYS;
    const run = await io.get(K.dRun, null);
    if (run && typeof run === 'object' && !run.ended && run.v2) return 'later';
    const old = {};
    for (const [name, key] of Object.entries(K)) if (name !== 'dRun') old[name] = await io.get(key, null);
    const next = beatGearMigrateValues(old);
    for (const [k, v] of [[BEAT_GEAR_COMMON_KEY, next.gear], [BEAT_GEAR_COMMON_LOADOUT_KEY, next.loadout], [BEAT_GEAR_COMMON_CODEX_KEY, next.codex]]) {
      if ((await io.set(k, v)) === false) return 'fail';
    }
    const t = Number.isFinite(Number(now)) ? Number(now) : 0;
    if ((await io.set(BEAT_GEAR_COMMON_MIGRATED_KEY, {
      v: 1,
      at: t,
      d: next.gear.items.filter(x => x.from === 'dungeon').length,
      q: next.gear.items.filter(x => x.from === 'quest').length
    })) === false) return 'fail';
    return 'copied';
  } catch (_) {
    return 'fail';
  }
};
const beatGearViewUids = view => new Set((view && view.gear && Array.isArray(view.gear.items) ? view.gear.items : []).map(it => it.uid));
const beatGearOwnItems = (c, from) => c.gear.items.filter(it => it.from === from);
const beatGearQuestView = c => {
  const gear = beatQuestNormalizeGear({
    items: beatGearOwnItems(c, 'quest').map(({
      from: _f,
      isNew: _n,
      ...rest
    }) => rest)
  });
  const raw = {};
  for (const [k, v] of Object.entries(c.loadout.quest)) {
    const slots = {};
    for (const uid of Object.values(v)) {
      const it = gear.items.find(x => x.uid === uid);
      const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
      if (b && !slots[b.slot]) slots[b.slot] = uid;
    }
    raw[k] = slots;
  }
  const got = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('q:')) got[k.slice(2)] = n;
  return {
    gear,
    loadout: beatQuestNormalizeLoadout(raw, gear),
    codex: beatQuestNormalizeCodex({
      got
    }),
    mats: beatQuestNormalizeMats(c.mats)
  };
};
const beatGearQuestApply = (c, before, patch) => {
  let items = c.gear.items;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => ({
      ...it,
      from: 'quest',
      ...(old.get(it.uid) && old.get(it.uid).isNew ? {
        isNew: true
      } : {})
    }));
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'quest' && shown.has(it.uid))), ...next];
  }
  let mats = c.mats;
  if ('mats' in patch) {
    const b = before && before.mats ? before.mats : {};
    const p = patch.mats || {};
    mats = Object.fromEntries(['shard', 'stone', 'soul', 'keeper'].map(k => [k, beatGearMatNum((c.mats[k] || 0) + (beatGearMatNum(p[k]) - beatGearMatNum(b[k])))]));
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let quest = c.loadout.quest;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? patch.loadout || {} : before ? before.loadout : {};
    const byUid = new Map(gear.items.map(it => [it.uid, it]));
    quest = {};
    for (const [k, v] of Object.entries(c.loadout.quest)) {
      const keep = Object.fromEntries(Object.entries(v).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'dungeon'));
      if (Object.keys(keep).length) quest[k] = keep;
    }
    for (const [k, v] of Object.entries(lo && typeof lo === 'object' ? lo : {})) {
      const slots = {
        ...(quest[k] || {})
      };
      for (const u of Object.values(v || {})) {
        const it = byUid.get(u);
        const to = it && it.from === 'quest' ? beatGearSlotOf(it) : null;
        if (to) slots[to] = u;
      }
      if (Object.keys(slots).length) quest[k] = slots;
    }
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon: c.loadout.dungeon,
    quest
  }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('q:')));
    for (const [k, n] of Object.entries(patch.codex && patch.codex.got || {})) seen[`q:${k}`] = n;
    codex = {
      seen
    };
  }
  return {
    gear,
    loadout,
    codex: beatGearNormalizeCodex(codex, gear)
  };
};
const beatGearDungeonView = c => {
  const gear = rhythmDungeonNormalizeGear({
    items: beatGearOwnItems(c, 'dungeon').map(({
      from: _f,
      plus,
      ...rest
    }) => ({
      ...rest,
      plus: Math.floor((plus || 0) / 2)
    })),
    shards: c.mats.shard
  });
  const seen = {};
  for (const [k, n] of Object.entries(c.codex.seen)) if (k.startsWith('d:')) seen[k.slice(2)] = n;
  return {
    gear,
    loadout: rhythmDungeonNormalizeLoadout(c.loadout.dungeon, gear),
    codex: rhythmDungeonNormalizeCodex({
      seen
    }, gear)
  };
};
const beatGearDungeonApply = (c, before, patch) => {
  let items = c.gear.items;
  let mats = c.mats;
  if ('gear' in patch) {
    const shown = beatGearViewUids(before);
    const old = new Map(items.map(it => [it.uid, it]));
    const bPlus = new Map((before && before.gear ? before.gear.items : []).map(it => [it.uid, it.plus || 0]));
    const next = (patch.gear && Array.isArray(patch.gear.items) ? patch.gear.items : []).map(it => {
      const o = old.get(it.uid);
      const p = Math.max(0, Math.floor(Number(it.plus) || 0));
      const plus = o && o.from === 'dungeon' && bPlus.has(it.uid) && bPlus.get(it.uid) === p ? o.plus || 0 : Math.min(BEAT_GEAR_PLUS_MAX, p * 2);
      const {
        plus: _p,
        isNew,
        ...rest
      } = it;
      return {
        ...rest,
        from: 'dungeon',
        ...(plus ? {
          plus
        } : {}),
        ...(isNew === true ? {
          isNew: true
        } : {})
      };
    });
    const nextUids = new Set(next.map(it => it.uid));
    items = [...items.filter(it => !nextUids.has(it.uid) && !(it.from === 'dungeon' && shown.has(it.uid))), ...next];
    const bs = before && before.gear ? Number(before.gear.shards) || 0 : 0;
    mats = {
      ...mats,
      shard: beatGearMatNum((mats.shard || 0) + ((Number(patch.gear && patch.gear.shards) || 0) - bs))
    };
  }
  const gear = beatGearNormalize({
    items,
    mats
  });
  let dungeon = c.loadout.dungeon;
  if ('loadout' in patch || 'gear' in patch) {
    const lo = 'loadout' in patch ? patch.loadout || {} : before ? before.loadout : {};
    const byUid = new Map(gear.items.map(it => [it.uid, it]));
    dungeon = Object.fromEntries(Object.entries(c.loadout.dungeon).filter(([, u]) => byUid.get(u) && byUid.get(u).from === 'quest'));
    for (const s of BEAT_GEAR_PLAY_SLOTS) if (typeof lo[s] === 'string' && byUid.get(lo[s]) && byUid.get(lo[s]).from === 'dungeon') dungeon[s] = lo[s];
  }
  const loadout = beatGearNormalizeLoadout({
    dungeon,
    quest: c.loadout.quest
  }, gear);
  let codex = c.codex;
  if ('codex' in patch) {
    const seen = Object.fromEntries(Object.entries(c.codex.seen).filter(([k]) => !k.startsWith('d:')));
    for (const [k, n] of Object.entries(patch.codex && patch.codex.seen || {})) seen[`d:${k}`] = n;
    codex = {
      seen
    };
  }
  return {
    gear,
    loadout,
    codex: beatGearNormalizeCodex(codex, gear)
  };
};
const BEAT_QUEST_WEAPONS_KEY = 'mh_beat_quest_weapons_v1';
const BEAT_QUEST_WIELD_KEY = 'mh_beat_quest_wield_v1';
const BEAT_QUEST_WEAPON_BAG_MAX = 120;
const BEAT_QUEST_WEAPON_STAGE_MAX = 9;
const BEAT_QUEST_WEAPON_ROLE_LV_MAX = 5;
const BEAT_QUEST_WEAPON_FORMS = Object.freeze([Object.freeze({
  id: 'sword',
  name: '剣',
  n: 1,
  u: 1,
  freq: 'common',
  f: Object.freeze({
    name: '切り返し',
    habit: 'sure',
    role: 'sure'
  })
}), Object.freeze({
  id: 'dagger',
  name: '短剣',
  n: 2,
  u: 1,
  freq: 'common',
  f: Object.freeze({
    name: '二段突き',
    habit: 'eco',
    role: 'eco'
  })
}), Object.freeze({
  id: 'stick',
  name: 'ばち',
  n: 1,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '連打',
    habit: 'eco',
    role: 'tap'
  })
}), Object.freeze({
  id: 'bell',
  name: '鈴',
  n: 2,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '鈴の音',
    habit: 'eco',
    role: 'guts'
  })
}), Object.freeze({
  id: 'staff',
  name: '杖',
  n: 3,
  u: 2,
  freq: 'common',
  f: Object.freeze({
    name: '癒しの光',
    habit: 'sure',
    role: 'heal'
  })
}), Object.freeze({
  id: 'bow',
  name: '弓',
  n: 3,
  u: 3,
  freq: 'common',
  f: Object.freeze({
    name: '狙い撃ち',
    habit: 'sure',
    role: 'outer'
  })
}), Object.freeze({
  id: 'gauntlet',
  name: '手甲',
  n: 4,
  u: 3,
  freq: 'normal',
  f: Object.freeze({
    name: '連撃',
    habit: 'crit',
    role: 'streak'
  })
}), Object.freeze({
  id: 'spear',
  name: '槍',
  n: 4,
  u: 4,
  freq: 'normal',
  f: Object.freeze({
    name: '突進',
    habit: 'crit',
    role: 'first'
  })
}), Object.freeze({
  id: 'flute',
  name: '笛',
  n: 5,
  u: 4,
  freq: 'normal',
  f: Object.freeze({
    name: '調べ',
    habit: 'sure',
    role: 'hold'
  })
}), Object.freeze({
  id: 'axe',
  name: '斧',
  n: 5,
  u: 5,
  freq: 'normal',
  f: Object.freeze({
    name: '叩き割り',
    habit: 'heavy',
    role: 'heavy'
  })
}), Object.freeze({
  id: 'fan',
  name: '扇',
  n: 6,
  u: 5,
  freq: 'normal',
  f: Object.freeze({
    name: '風払い',
    habit: 'sure',
    role: 'all'
  })
}), Object.freeze({
  id: 'whip',
  name: '鞭',
  n: 6,
  u: 6,
  freq: 'normal',
  f: Object.freeze({
    name: '絡め取り',
    habit: 'drain',
    role: 'stall'
  })
}), Object.freeze({
  id: 'baton',
  name: 'タクト',
  n: 7,
  u: 6,
  freq: 'rare',
  f: Object.freeze({
    name: '指揮',
    habit: 'sure',
    role: 'cheer'
  })
}), Object.freeze({
  id: 'claw',
  name: '爪',
  n: 7,
  u: 7,
  freq: 'rare',
  f: Object.freeze({
    name: '引き裂き',
    habit: 'crit',
    role: 'crit'
  })
}), Object.freeze({
  id: 'hammer',
  name: '大槌',
  n: 8,
  u: 7,
  freq: 'rare',
  f: Object.freeze({
    name: '地鳴り',
    habit: 'heavy',
    role: 'all'
  })
}), Object.freeze({
  id: 'katana',
  name: '刀',
  n: 8,
  u: 8,
  freq: 'rare',
  f: Object.freeze({
    name: '居合',
    habit: 'crit',
    role: 'flick'
  })
}), Object.freeze({
  id: 'chakram',
  name: '投げ輪',
  n: 9,
  u: 8,
  freq: 'rare',
  f: Object.freeze({
    name: '返し刃',
    habit: 'heavy',
    role: 'twice'
  })
}), Object.freeze({
  id: 'greatsword',
  name: '大剣',
  n: 9,
  u: 9,
  freq: 'vrare',
  f: Object.freeze({
    name: '断ち切り',
    habit: 'heavy',
    role: 'heavy'
  })
}), Object.freeze({
  id: 'tome',
  name: '魔導書',
  n: 7,
  u: 9,
  freq: 'vrare',
  f: Object.freeze({
    name: '詠唱',
    habit: 'heavy',
    role: 'element'
  })
}), Object.freeze({
  id: 'scythe',
  name: '鎌',
  n: 9,
  u: 7,
  freq: 'vrare',
  f: Object.freeze({
    name: '刈り取り',
    habit: 'drain',
    role: 'drain'
  })
})]);
const BEAT_QUEST_WEAPON_FORM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_FORMS.map(f => [f.id, f])));
const BEAT_QUEST_WEAPON_FREQ_W = Object.freeze({
  common: 10,
  normal: 5,
  rare: 2,
  vrare: 1
});
const BEAT_QUEST_WEAPON_EXTRAS = Object.freeze([Object.freeze({
  id: 'el',
  name: '属性の一撃',
  habit: 'heavy',
  role: 'element'
}), Object.freeze({
  id: 'all',
  name: '総攻撃',
  habit: 'sure',
  role: 'all'
}), Object.freeze({
  id: 'guts',
  name: '気合いの拍',
  habit: 'eco',
  role: 'guts'
}), Object.freeze({
  id: 'guard',
  name: '守りの構え',
  habit: 'sure',
  role: 'guard'
})]);
const BEAT_QUEST_WEAPON_EXTRA_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_EXTRAS.map(x => [x.id, x])));
const BEAT_QUEST_WEAPON_RARITY = Object.freeze({
  N: Object.freeze({
    atk: 0.06,
    slots: Object.freeze(['n', 'u']),
    off: -2,
    cap: 0,
    add: 2,
    insc: Object.freeze([0, 1]),
    w: 55
  }),
  U: Object.freeze({
    atk: 0.10,
    slots: Object.freeze(['n', 'u', 'f']),
    off: -1,
    cap: 1,
    add: 1,
    insc: Object.freeze([1, 2]),
    w: 30
  }),
  R: Object.freeze({
    atk: 0.14,
    slots: Object.freeze(['n', 'u', 'f', 'x']),
    off: 0,
    cap: 2,
    add: 0,
    insc: Object.freeze([2, 3]),
    w: 12
  }),
  L: Object.freeze({
    atk: 0.18,
    slots: Object.freeze(['n', 'u', 'f', 'x', 'L']),
    off: 0,
    cap: 3,
    add: 0,
    insc: Object.freeze([3, 3]),
    w: 3
  })
});
const BEAT_QUEST_WEAPON_SLOTS = Object.freeze(['n', 'u', 'f', 'x', 'L']);
const BEAT_QUEST_WEAPON_SLOT_NAME = Object.freeze({
  n: '通常',
  u: '固有',
  f: '形の技',
  x: '添えの技',
  L: '伝説の技'
});
const beatQuestWeaponDanOf = (flow, stage) => {
  const s = Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(stage)) || 1));
  return flow === 'u' || flow === 'L' ? s <= 3 ? 3 : s <= 6 ? 4 : 5 : Math.min(5, Math.ceil(s / 2));
};
const BEAT_QUEST_WEAPON_DAN_POWER = Object.freeze([0, 8, 14, 24, 36, 53]);
const BEAT_QUEST_WEAPON_DAN_GUTS = Object.freeze([0, 14, 20, 26, 34, 44]);
const beatQuestWeaponFirstStageOf = (flow, dan) => {
  for (let s = 1; s <= BEAT_QUEST_WEAPON_STAGE_MAX; s++) if (beatQuestWeaponDanOf(flow, s) === dan) return s;
  return 1;
};
const beatQuestWeaponPowerOf = (flow, stage) => {
  const dan = beatQuestWeaponDanOf(flow, stage);
  const up = Math.max(0, Math.floor(Number(stage) || 1) - beatQuestWeaponFirstStageOf(flow, dan));
  return Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * (1 + 0.1 * up));
};
const beatQuestWeaponStarsOf = dan => dan <= 1 ? 1 : dan <= 3 ? 2 : 3;
const beatQuestWeaponNamesOf = sp => {
  const n = typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES && Array.isArray(HERO_ATK_NAMES[sp]) ? HERO_ATK_NAMES[sp] : null;
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  const u = m && m.unique && Array.isArray(m.unique.names) ? m.unique.names : null;
  return n && n.length >= 9 && u && u.length >= 9 ? {
    n,
    u
  } : null;
};
const beatQuestWeaponSpecies = () => typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES ? Object.keys(HERO_ATK_NAMES).filter(sp => !!beatQuestWeaponNamesOf(sp)) : [];
const beatQuestWeaponMonName = sp => {
  const m = typeof beatQuestMonOf === 'function' ? beatQuestMonOf(sp) : typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return m && m.name || sp;
};
const beatQuestWeaponName = w => {
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  return f ? `${beatQuestWeaponMonName(w.sp)}の${f.name}` : '';
};
const beatQuestWeaponClampStage = s => Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(s)) || 1));
const beatQuestWeaponStartStage = (form, rarity, slot) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form],
    R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!f || !R) return 1;
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.off);
};
const beatQuestWeaponCapStage = (w, slot) => {
  if (slot === 'f' || slot === 'x') return BEAT_QUEST_WEAPON_ROLE_LV_MAX;
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form],
    R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1));
  if (slot === 'L') return beatQuestWeaponClampStage(f.u + 1 + R.cap + star);
  return beatQuestWeaponClampStage((slot === 'u' ? f.u : f.n) + R.cap + star);
};
const beatQuestMasteryGain = (rate, full = false) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const g = r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 0.95 ? 3 : 4;
  return g + (g > 0 && full === true ? 1 : 0);
};
const beatQuestMasteryNeed = stage => 20 * Math.max(1, Math.floor(Number(stage)) || 1);
const beatQuestWeaponAddMastery = (w0, slot, gain) => {
  const g = Math.max(0, Math.floor(Number(gain)) || 0);
  if (!w0 || !Array.isArray(w0.techs) || !g) return {
    weapon: w0,
    up: null
  };
  const w = {
    ...w0,
    techs: w0.techs.map(t => ({
      ...t
    }))
  };
  const t = w.techs.find(x => x.slot === slot);
  if (!t) return {
    weapon: w0,
    up: null
  };
  const role = slot === 'f' || slot === 'x';
  const cap = beatQuestWeaponCapStage(w, slot);
  let lv = role ? t.lv || 0 : t.stage,
    m = (t.mastery || 0) + g;
  const from = lv;
  while (lv < cap && m >= beatQuestMasteryNeed(role ? lv + 1 : lv)) {
    m -= beatQuestMasteryNeed(role ? lv + 1 : lv);
    lv += 1;
  }
  if (lv >= cap) m = 0;
  if (role) t.lv = lv;else {
    if (!Number.isFinite(t.pick) || t.pick >= t.stage) t.pick = lv;
    t.stage = lv;
  }
  t.mastery = m;
  return {
    weapon: w,
    up: lv > from ? {
      slot,
      from,
      to: lv
    } : null
  };
};
const beatQuestWeaponPick = (w0, slot, stage) => {
  if (!w0 || !Array.isArray(w0.techs) || slot === 'f' || slot === 'x') return w0;
  const t0 = w0.techs.find(x => x.slot === slot);
  if (!t0) return w0;
  const lo = beatQuestWeaponStartStage(w0.form, w0.rarity, slot);
  const s = Math.max(lo, Math.min(t0.stage, Math.floor(Number(stage)) || t0.stage));
  return {
    ...w0,
    techs: w0.techs.map(t => t.slot === slot ? {
      ...t,
      pick: s
    } : t)
  };
};
const BEAT_QUEST_WEAPON_TECH_RE = /^wq:([\w-]{1,40}):(n|u|f|x|L)$/;
const beatQuestWeaponTechId = (uid, slot) => `wq:${uid}:${slot}`;
const BEAT_QUEST_WEAPON_NAME_PRE = Object.freeze(['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル']);
const beatQuestWeaponStem = n => {
  for (const p of BEAT_QUEST_WEAPON_NAME_PRE) if (n.startsWith(p) && n.length > p.length + 1) return n.slice(p.length);
  return n;
};
const BEAT_QUEST_WEAPON_RANKS = {};
const beatQuestWeaponRankOf = (sp, flow, stage) => {
  const s = beatQuestWeaponClampStage(stage);
  const names = beatQuestWeaponNamesOf(sp);
  if (!names) return beatQuestWeaponDanOf(flow, s);
  if (!BEAT_QUEST_WEAPON_RANKS[sp]) {
    const rows = [...names.n.slice(0, 9).map((n, i) => ['n', i + 1, n]), ...names.u.slice(0, 9).map((n, i) => ['u', i + 1, n])];
    const rk = rows.map(([f2, s2]) => beatQuestWeaponDanOf(f2, s2)),
      fam = {};
    rows.forEach(([,, n], i) => {
      const k = beatQuestWeaponStem(n);
      (fam[k] = fam[k] || []).push(i);
    });
    for (let loop = 0, moved = true; moved && loop < 20; loop++) {
      moved = false;
      for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) {
        const a = list[j - 1],
          b = list[j];
        if (rk[b] <= rk[a] && rk[a] < 5) {
          rk[b] = rk[a] + 1;
          moved = true;
        }
      }
      for (const o of [0, 9]) for (let i = o + 1; i < o + 9; i++) if (rk[i] < rk[i - 1]) {
        rk[i] = rk[i - 1];
        moved = true;
      }
    }
    BEAT_QUEST_WEAPON_RANKS[sp] = rk;
  }
  return BEAT_QUEST_WEAPON_RANKS[sp][(flow === 'n' ? 0 : 9) + s - 1];
};
const beatQuestWeaponTechOf = (w, slot) => {
  if (!w || !Array.isArray(w.techs)) return null;
  const t = w.techs.find(x => x.slot === slot);
  if (!t) return null;
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  const names = beatQuestWeaponNamesOf(w.sp);
  if (!f || !names) return null;
  const id = beatQuestWeaponTechId(w.uid, slot);
  if (slot === 'n' || slot === 'u' || slot === 'L') {
    const flow = slot === 'n' ? 'n' : 'u';
    const s = beatQuestWeaponClampStage(Number.isFinite(t.pick) ? t.pick : t.stage);
    const dan = beatQuestWeaponRankOf(w.sp, flow, s),
      dan0 = beatQuestWeaponDanOf(flow, s);
    return {
      id,
      name: (flow === 'n' ? names.n : names.u)[s - 1],
      kind: flow === 'n' ? 'pow' : 'wise',
      dist: [1],
      power: Math.round(beatQuestWeaponPowerOf(flow, s) * (slot === 'L' ? 1.1 : 1)),
      guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan0],
      rank: dan,
      habit: flow === 'n' ? f.f.habit : 'crit',
      dan,
      stars: beatQuestWeaponStarsOf(dan),
      slot,
      stage: s,
      from: 'weapon'
    };
  }
  const nt = slot === 'f' && typeof BEAT_QUEST_NEW_TECHS === 'object' && Array.isArray(BEAT_QUEST_NEW_TECHS[w.sp]) && BEAT_QUEST_NEW_TECHS[w.sp][0];
  const base = nt ? {
    name: nt[0],
    habit: f.f.habit,
    role: BEAT_QUEST_ROLE_OF_SORT[nt[1]] || f.f.role
  } : slot === 'f' ? f.f : BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id];
  if (!base) return null;
  const dan = Math.max(1, Math.min(5, beatQuestWeaponDanOf('n', f.n)));
  const lv = Math.max(0, Math.min(BEAT_QUEST_WEAPON_ROLE_LV_MAX, Math.floor(Number(t.lv)) || 0));
  return {
    id,
    name: base.name,
    kind: base.role === 'all' ? 'wise' : 'pow',
    dist: base.role === 'all' ? [3] : [1],
    power: Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * 1.05 * (1 + 0.05 * lv)),
    guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan],
    rank: dan,
    habit: base.habit,
    role: base.role,
    dan,
    stars: beatQuestWeaponStarsOf(dan),
    slot,
    lv,
    from: 'weapon'
  };
};
const beatQuestWeaponTechs = w => w && Array.isArray(w.techs) ? BEAT_QUEST_WEAPON_SLOTS.map(s => beatQuestWeaponTechOf(w, s)).filter(Boolean) : [];
const beatQuestWeaponFx = w => {
  const R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity];
  if (!R) return {};
  const F = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE : {
    stepUp: 0.08,
    starUp: 0.3,
    plusMax: 10
  };
  const plus = Math.max(0, Math.min(F.plusMax, Math.floor(Number(w.plus)) || 0)),
    star = Math.max(1, Math.min(3, Math.floor(Number(w.star)) || 1));
  return {
    atk: Math.round(R.atk * (1 + F.stepUp * plus) * (1 + F.starUp * (star - 1)) * 1000) / 1000
  };
};
const beatQuestWeaponPickW = (list, rnd) => {
  const sum = list.reduce((n, x) => n + x.w, 0);
  let r = rnd() * sum;
  for (const x of list) {
    r -= x.w;
    if (r < 0) return x.v;
  }
  return list[list.length - 1].v;
};
const beatQuestWeaponRollForm = (rnd = Math.random, freqs = null) => beatQuestWeaponPickW(BEAT_QUEST_WEAPON_FORMS.filter(f => !freqs || freqs.includes(f.freq)).map(f => ({
  v: f.id,
  w: BEAT_QUEST_WEAPON_FREQ_W[f.freq]
})), rnd);
const beatQuestWeaponRollRarity = (rnd = Math.random, min = 'N') => {
  const lo = ['N', 'U', 'R', 'L'].indexOf(min);
  return beatQuestWeaponPickW(['N', 'U', 'R', 'L'].filter((_, i) => i >= Math.max(0, lo)).map(id => ({
    v: id,
    w: BEAT_QUEST_WEAPON_RARITY[id].w
  })), rnd);
};
const beatQuestWeaponMake = ({
  uid,
  sp,
  form,
  rarity
}, rnd = Math.random) => {
  const R = BEAT_QUEST_WEAPON_RARITY[rarity];
  if (!R || !BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  const techs = R.slots.map(slot => {
    if (slot === 'f') return {
      slot,
      lv: 0,
      mastery: 0
    };
    if (slot === 'x') return {
      slot,
      id: BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id,
      lv: 0,
      mastery: 0
    };
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    return {
      slot,
      stage: s,
      pick: s,
      mastery: 0
    };
  });
  return {
    uid: String(uid),
    sp,
    form,
    rarity,
    plus: 0,
    star: 1,
    insc: [],
    lock: false,
    isNew: true,
    techs
  };
};
const BEAT_QUEST_WEAPON_DROP = Object.freeze({
  minion: Object.freeze({
    rate: 0.2,
    forms: Object.freeze(['common', 'normal']),
    min: 'N'
  }),
  elite: Object.freeze({
    rate: 0.5,
    forms: Object.freeze(['common', 'normal']),
    min: 'N'
  }),
  mimic: Object.freeze({
    rate: 0.5,
    forms: null,
    min: 'U'
  }),
  boss: Object.freeze({
    rate: 1,
    forms: null,
    min: 'U'
  })
});
const BEAT_QUEST_WEAPON_DROP_RE = /^w:([A-Za-z0-9_]{1,30}):([a-z]{1,12}):(N|U|R|L)(?::([a-z]{1,8}))?$/;
const beatQuestWeaponDropOf = id => {
  const m = typeof id === 'string' ? BEAT_QUEST_WEAPON_DROP_RE.exec(id) : null;
  if (!m) return null;
  const [, sp, form, rarity, x] = m;
  if (!BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  if (x && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[x]) return null;
  return {
    sp,
    form,
    rarity,
    x: x || ''
  };
};
const beatQuestIsWeaponDrop = id => !!beatQuestWeaponDropOf(id);
const beatQuestWeaponDropRoll = ({
  foe,
  won
}, rnd = Math.random) => {
  const D = foe && BEAT_QUEST_WEAPON_DROP[foe.kind];
  if (!won || !D || !beatQuestWeaponNamesOf(foe.sp)) return '';
  if (D.rate < 1 && rnd() >= D.rate) return '';
  const form = beatQuestWeaponRollForm(rnd, D.forms),
    rarity = beatQuestWeaponRollRarity(rnd, D.min);
  const x = BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes('x') ? BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id : '';
  return `w:${foe.sp}:${form}:${rarity}${x ? `:${x}` : ''}`;
};
const beatQuestWeaponFromDrop = (id, uid = 'drop') => {
  const d = beatQuestWeaponDropOf(id);
  if (!d) return null;
  const w = beatQuestWeaponMake({
    uid,
    sp: d.sp,
    form: d.form,
    rarity: d.rarity
  }, () => 0);
  if (!w) return null;
  return d.x ? {
    ...w,
    techs: w.techs.map(t => t.slot === 'x' ? {
      ...t,
      id: d.x
    } : t)
  } : w;
};
const beatQuestWeaponNum = (v, lo, hi, d) => Number.isFinite(Number(v)) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d;
const beatQuestNormalizeWeapon = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && /^[\w-]{1,40}$/.test(raw.uid) ? raw.uid : null;
  const sp = typeof raw.sp === 'string' && beatQuestWeaponNamesOf(raw.sp) ? raw.sp : null;
  const form = typeof raw.form === 'string' && BEAT_QUEST_WEAPON_FORM_BY_ID[raw.form] ? raw.form : null;
  const rarity = typeof raw.rarity === 'string' && BEAT_QUEST_WEAPON_RARITY[raw.rarity] ? raw.rarity : null;
  if (!uid || !sp || !form || !rarity) return null;
  const w = {
    uid,
    sp,
    form,
    rarity,
    plus: beatQuestWeaponNum(raw.plus, 0, 10, 0),
    star: beatQuestWeaponNum(raw.star, 1, 3, 1),
    insc: Array.isArray(raw.insc) ? typeof beatQuestNormalizeInsc === 'function' ? beatQuestNormalizeInsc(raw.insc) : [] : [],
    lock: raw.lock === true,
    isNew: raw.isNew === true,
    techs: []
  };
  const R = BEAT_QUEST_WEAPON_RARITY[rarity],
    seen = new Set();
  const allowed = new Set([...R.slots, ...(R.add >= 1 ? ['x'] : []), ...(R.add >= 2 ? ['f'] : [])]);
  for (const t of Array.isArray(raw.techs) ? raw.techs : []) {
    if (!t || typeof t !== 'object' || !allowed.has(t.slot) || seen.has(t.slot)) continue;
    if (t.slot === 'x' && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]) continue;
    seen.add(t.slot);
    if (t.slot === 'f' || t.slot === 'x') {
      const lv = beatQuestWeaponNum(t.lv, 0, BEAT_QUEST_WEAPON_ROLE_LV_MAX, 0);
      w.techs.push({
        slot: t.slot,
        ...(t.slot === 'x' ? {
          id: t.id
        } : {}),
        lv,
        mastery: lv >= BEAT_QUEST_WEAPON_ROLE_LV_MAX ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0)
      });
      continue;
    }
    const lo = beatQuestWeaponStartStage(form, rarity, t.slot),
      cap = beatQuestWeaponCapStage(w, t.slot);
    const stage = Math.max(lo, Math.min(cap, beatQuestWeaponNum(t.stage, 1, 9, lo)));
    const pick = Math.max(lo, Math.min(stage, beatQuestWeaponNum(t.pick, 1, 9, stage)));
    w.techs.push({
      slot: t.slot,
      stage,
      pick,
      mastery: stage >= cap ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0)
    });
  }
  for (const slot of R.slots) if (!seen.has(slot) && slot !== 'f' && slot !== 'x') {
    const s = beatQuestWeaponStartStage(form, rarity, slot);
    w.techs.push({
      slot,
      stage: s,
      pick: s,
      mastery: 0
    });
  }
  w.techs.sort((a, b) => BEAT_QUEST_WEAPON_SLOTS.indexOf(a.slot) - BEAT_QUEST_WEAPON_SLOTS.indexOf(b.slot));
  return w;
};
const BEAT_QUEST_PLAIN_WEAPON = Object.freeze({
  start: 1,
  cap: 3
});
const beatQuestNormalizePlainMastery = raw => {
  const stage = beatQuestWeaponNum(raw && raw.stage, BEAT_QUEST_PLAIN_WEAPON.start, BEAT_QUEST_PLAIN_WEAPON.cap, BEAT_QUEST_PLAIN_WEAPON.start);
  return {
    stage,
    pick: Math.max(1, Math.min(stage, beatQuestWeaponNum(raw && raw.pick, 1, 9, stage))),
    mastery: stage >= BEAT_QUEST_PLAIN_WEAPON.cap ? 0 : beatQuestWeaponNum(raw && raw.mastery, 0, 9999, 0)
  };
};
const beatQuestNormalizeWeapons = raw => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = [],
    seen = new Set();
  for (const x of Array.isArray(src.items) ? src.items : []) {
    const w = beatQuestNormalizeWeapon(x);
    if (w && !seen.has(w.uid) && items.length < BEAT_QUEST_WEAPON_BAG_MAX) {
      seen.add(w.uid);
      items.push(w);
    }
  }
  const scores = {};
  if (src.scores && typeof src.scores === 'object') for (const [k, v] of Object.entries(src.scores)) if ((BEAT_QUEST_WEAPON_FORM_BY_ID[k] || BEAT_QUEST_WEAPON_EXTRA_BY_ID[k]) && beatQuestWeaponNum(v, 0, 9999, 0) > 0) scores[k] = beatQuestWeaponNum(v, 0, 9999, 0);
  const plain = {};
  if (src.plain && typeof src.plain === 'object') for (const [k, v] of Object.entries(src.plain)) if (/^[\w-]{1,40}$/.test(k) && v && typeof v === 'object') plain[k] = beatQuestNormalizePlainMastery(v);
  return {
    v: 1,
    items,
    scores,
    plain
  };
};
const beatQuestNormalizeWield = (raw, weapons, spOf = null) => {
  const out = {};
  if (!raw || typeof raw !== 'object') return out;
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  for (const [k, uid] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || typeof uid !== 'string') continue;
    const w = byUid.get(uid);
    if (!w) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    if (sp && sp !== w.sp) continue;
    out[k] = uid;
  }
  const used = new Set();
  for (const k of Object.keys(out)) {
    if (used.has(out[k])) delete out[k];else used.add(out[k]);
  }
  return out;
};
const beatQuestWieldOf = (wield, weapons, memberKey, sp) => {
  const uid = wield && typeof wield === 'object' ? wield[memberKey] : null;
  if (!uid) return null;
  const w = (weapons && weapons.items || []).find(x => x.uid === uid) || null;
  return w && (!sp || w.sp === sp) ? w : null;
};
const BEAT_QUEST_WIELD_SUB_KEY = 'mh_beat_quest_wield_sub_v1';
const BEAT_QUEST_SUB = Object.freeze({
  max: 3,
  stat: 0.3,
  slots: Object.freeze(['n', 'u'])
});
const beatQuestNormalizeWieldSub = (raw, weapons, wield = {}, spOf = null) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  const used = new Set(Object.values(wield && typeof wield === 'object' ? wield : {}).filter(u => typeof u === 'string'));
  for (const [k, list] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || !Array.isArray(list)) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    const main = wield && typeof wield[k] === 'string' ? byUid.get(wield[k]) : null;
    const mine = [];
    for (const x of list) {
      if (mine.length >= BEAT_QUEST_SUB.max || !x || typeof x !== 'object' || typeof x.u !== 'string') continue;
      const w = byUid.get(x.u);
      if (!w || used.has(w.uid)) continue;
      if (sp && sp !== w.sp || main && main.sp !== w.sp) continue;
      used.add(w.uid);
      mine.push({
        u: w.uid,
        s: BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n'
      });
    }
    if (mine.length) out[k] = mine;
  }
  return out;
};
const beatQuestSubOf = (sub, weapons, memberKey, sp) => {
  const list = sub && typeof sub === 'object' && Array.isArray(sub[memberKey]) ? sub[memberKey] : [];
  const byUid = new Map((weapons && weapons.items || []).map(w => [w.uid, w]));
  return list.slice(0, BEAT_QUEST_SUB.max).map(x => ({
    w: x && byUid.get(x.u),
    s: x && BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n'
  })).filter(x => x.w && (!sp || x.w.sp === sp));
};
const beatQuestSubTech = (w, s) => {
  const t = beatQuestWeaponTechOf(w, s);
  return t ? {
    ...t,
    sub: true
  } : null;
};
const beatQuestSubSumKey = k => typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS.includes(k) : k === 'atk' || k === 'hp' || k === 'guardUp';
const beatQuestSubFx = subs => {
  const out = {};
  for (const x of subs) for (const [k, v] of Object.entries(beatQuestWeaponFx(x.w))) if (Number.isFinite(v) && beatQuestSubSumKey(k)) out[k] = (out[k] || 0) + v * BEAT_QUEST_SUB.stat;
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
};
const beatQuestWeaponState = (wRaw, wieldRaw, subRaw, party, readOk = true) => {
  const weapons = beatQuestNormalizeWeapons(wRaw);
  const members = party && Array.isArray(party.members) ? party.members : [];
  const spOf = k => {
    const m = members.find(x => beatQuestMemberKey(x) === k);
    return m ? m.sp : null;
  };
  const wield = beatQuestNormalizeWield(wieldRaw, weapons, spOf);
  const got = new Set(weapons.items.map(w => w.uid));
  const wkeep = wRaw && Array.isArray(wRaw.items) ? wRaw.items.filter(x => x && typeof x === 'object' && !(typeof x.uid === 'string' && got.has(x.uid))).slice(0, BEAT_QUEST_WEAPON_BAG_MAX) : [];
  const shape = v => v === null || v === undefined || typeof v === 'object' && !Array.isArray(v);
  const wok = readOk === true && shape(wRaw) && shape(wieldRaw) && shape(subRaw) && !(wRaw && wRaw.items !== undefined && !Array.isArray(wRaw.items));
  return {
    weapons,
    wield,
    wsub: beatQuestNormalizeWieldSub(subRaw, weapons, wield, spOf),
    wkeep,
    wok
  };
};
const beatQuestWeaponsForSave = (weapons, wkeep) => ({
  ...weapons,
  items: [...(weapons && weapons.items || []), ...(Array.isArray(wkeep) ? wkeep : [])]
});
const beatQuestWieldApply = (wield, sub, key, uid) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => k !== key && u !== uid));
  if (uid) nw[key] = uid;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) {
    const l = (list || []).filter(x => x && x.u !== uid);
    if (l.length) ns[k] = l;
  }
  return {
    wield: nw,
    sub: ns
  };
};
const beatQuestSubApply = (wield, sub, key, i, uid, s) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => !(uid && u === uid && k !== key)));
  if (uid && nw[key] === uid) return null;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) {
    const l = (list || []).filter(x => x && !(uid && x.u === uid && !(k === key)));
    if (l.length) ns[k] = l;
  }
  const mine = [...(ns[key] || [])];
  const idx = Math.max(0, Math.min(BEAT_QUEST_SUB.max - 1, Math.floor(Number(i)) || 0));
  const flow = BEAT_QUEST_SUB.slots.includes(s) ? s : 'n';
  const j = uid ? mine.findIndex(x => x.u === uid) : -1;
  if (j >= 0) mine[j] = {
    u: uid,
    s: flow
  };else if (uid) {
    if (idx < mine.length) mine[idx] = {
      u: uid,
      s: flow
    };else mine.push({
      u: uid,
      s: flow
    });
  } else mine.splice(idx, 1);
  if (mine.length) ns[key] = mine.slice(0, BEAT_QUEST_SUB.max);else delete ns[key];
  return {
    wield: nw,
    sub: ns
  };
};
const beatQuestWeaponsAddFromLog = (weapons, logs) => {
  let items = weapons && weapons.items || [];
  const ups = [];
  for (const x of Array.isArray(logs) ? logs : []) {
    if (!x || x.k !== 'ally' && x.k !== 'heal' || typeof x.id !== 'string') continue;
    const mm = BEAT_QUEST_WEAPON_TECH_RE.exec(x.id);
    if (!mm) continue;
    const gain = beatQuestMasteryGain((Number(x.rate) || 0) / 100, x.full === true);
    if (!gain) continue;
    const i = items.findIndex(w => w.uid === mm[1]);
    if (i < 0) continue;
    const r = beatQuestWeaponAddMastery(items[i], mm[2], gain);
    if (r.weapon !== items[i]) {
      items = items.map((w, j) => j === i ? r.weapon : w);
      if (r.up) ups.push({
        uid: mm[1],
        ...r.up
      });
    }
  }
  return {
    weapons: items === (weapons && weapons.items || []) ? weapons : {
      ...weapons,
      items
    },
    ups
  };
};

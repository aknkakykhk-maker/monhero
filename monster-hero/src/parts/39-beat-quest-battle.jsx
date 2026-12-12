// ==================== ビートクエストのターン制の戦いの部品(T1・2026-12-11) ====================
// クエストの画面(80-screen-rhythm-quest.jsx の BeatQuestScreen)の中で、戦いの途中だけ出す部品。画面そのものではないので 39 番台に置く
// 計算は 39-beat-quest-turn.jsx、戦いの状態(保存しない)は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE.battle。台帳 r1211-023・r1211-026。
// 画面: 上に敵(実装済みのマスモンの全身の絵・体力)・番の順(素早さ順・敵も含む)・3体のパーティ・下の板
//   味方の番 … 技を4つから選んで「この技で攻撃 ▶」→ 技の短い譜面(演奏画面)
//   敵の番   … 敵の技の予告(全体に少しずつ / 1体に大きく)→「防ぐ ▶」→ 敵の技の短い譜面
//   終わり   … 勝ち負け・与えたダメージ・経験値 →「戻る」
// 技を叩き終えて戻ると、直前の番の結果(成績・ダメージ / 防いだ割合・傷)と当たりの動きを出す。

const BEAT_QUEST_BATTLE_CSS = `
.mhqb-foe{position:relative;flex:1 0 200px;min-height:200px;border-radius:16px;border:1px solid #3b3566;background:radial-gradient(90% 70% at 50% 60%,#2a1650,#140f2a);overflow:hidden}
.mhqb-foe img.art{position:absolute;left:50%;bottom:0;top:var(--mhqb-tag-h,76px);height:calc(100% - var(--mhqb-tag-h,76px));max-height:none;width:80%;max-width:80%;transform:translateX(-50%);object-fit:contain;object-position:50% 100%}
/* 絵の枠は名前・体力の帯・数字の段の下から(社長 12/12「ライフバーが表に出てない？」)。段の高さは画面で測って --mhqb-tag-h に入れる */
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
/* 横(r1212-001 追記10・モンヒロビートと同じ縦横): 左に敵と味方、右に技の窓。向きは JS で決める(器を回したときは CSS の landscape が当たらない) */
.mhbq.mhqb-wide{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,42%);grid-template-rows:auto minmax(0,1fr)}
.mhbq.mhqb-wide>.mhqb-headrow{grid-column:1/-1}
.mhbq.mhqb-wide>.mhbq-body{grid-column:1;grid-row:2;padding-bottom:8px}
.mhbq.mhqb-wide>.mhqb-panel{grid-column:2;grid-row:2;min-height:0;overflow-y:auto;justify-content:flex-end;border-top:0;border-left:1px solid #3b3566;padding:8px 12px calc(8px + var(--mh-sa-bottom,0px))}
.mhbq.mhqb-wide .mhqb-run{display:none}
.mhbq.mhqb-wide .mhqb-foe{flex:1 0 112px;min-height:112px}
.mhbq.mhqb-wide .mhqb-order{min-height:32px}
.mhbq.mhqb-wide .mhqb-mem{flex-direction:row;flex-wrap:wrap;justify-content:center;gap:2px 6px;padding:4px}
.mhbq.mhqb-wide .mhqb-mem img{width:32px;height:32px;border-radius:8px}
.mhbq.mhqb-wide .mhqb-mem b{max-width:calc(100% - 40px)}
.mhbq.mhqb-wide .mhqb-techs{grid-template-columns:minmax(0,1fr)}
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
@keyframes mhqbOrb{0%{opacity:1;transform:translate(0,-140px) scale(.6)}100%{opacity:1;transform:translate(0,0) scale(1.2)}}
.mhqb-act .ring{width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:999px;border:4px solid #93c5fd;animation:mhqbPop .5s ease-out .65s forwards}
.mhqb-act .wave{left:-20%;right:-20%;top:-40px;height:60px;border-radius:999px;background:linear-gradient(90deg,rgba(249,115,22,0),#fb923c 30%,#fde68a 50%,#fb923c 70%,rgba(249,115,22,0));animation:mhqbWave .8s ease-in forwards}
@keyframes mhqbWave{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(160px)}}
@media (max-height:640px){.mhqb-order{display:none}.mhqb-foe{flex-basis:130px;min-height:130px}.mhbq:not(.mhqb-wide) .mhqb-foe .tag .mhqb-num{display:none}.mhqb-run .step{padding:2px}.mhqb-run .step small{display:none}.mhqb-run .step img,.mhqb-run .step i{width:28px;height:28px;flex-basis:28px}}

.mhqs{position:fixed;inset:0;z-index:60;overflow:hidden;background:radial-gradient(80% 60% at 50% 35%,#2a1650,#0b0820);animation:mhqsIn .16s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs.big{animation:mhqsIn .16s ease-out,mhqsBg 1.3s .4s ease-out,mhqsOut .2s 2.2s ease-in forwards}
.mhqs .shake{position:absolute;inset:0;animation:mhqsQuake .5s 1.35s ease-out}
.mhqs .band{position:absolute;left:16px;right:16px;top:calc(12px + var(--mh-sa-top,0px));z-index:3;display:flex;align-items:baseline;justify-content:center;gap:8px;padding:8px 12px;border-radius:12px;background:#0f0b22;border:1px solid #3b3566;font-size:16px;font-weight:900;white-space:nowrap;min-width:0}
.mhqs .band em{font-style:normal;overflow:hidden;text-overflow:ellipsis;min-width:0}
.mhqs .band small{font-size:11px;color:#fde68a;flex:0 0 auto}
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
.mhqs .foe .hp{position:absolute;left:10%;right:6%;bottom:-18px}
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

// 攻撃の動き(PLAN §7b・T2)。技を叩き終えて戻った直後に約1秒。成績が低いと小さく・薄く
//   味方: 精密 = 光線 / 会心 = 斬撃 / 重撃 = 体当たり(その子の全身の絵)/ 削り = 吸い取り(光の粒が戻る)/ 省エネ = 連打(小さな当たり3回)
//   敵: 全体の技 = 炎の波がパーティを通る / 1体の技 = 火の玉がその子へ。防いだ割合で青い盾の輪
const BEAT_QUEST_FX = 'images/fx/battle/';
const BeatQuestAllyAct = ({ log, sp }) => {
  if (!log || log.k !== 'ally') return null;
  const sc = 0.55 + 0.45 * (log.rate / 100);
  const body = (() => {
    if (log.habit === 'sure') return <><i className="beam" /><img className="glow" src={`${BEAT_QUEST_FX}holy-glow.webp`} alt="" /></>;
    if (log.habit === 'crit') return <><img className="slash" style={{ '--r': '-35deg' }} src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /><img className="slash b" style={{ '--r': '35deg' }} src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /><img className="glow" src={`${BEAT_QUEST_FX}sparkle-cyan.webp`} alt="" /></>;
    if (log.habit === 'heavy') return <><img className="dash" src={beatQuestMonImg(sp)} alt="" /><img className="star" src={`${BEAT_QUEST_FX}toon-star.webp`} alt="" /></>;
    if (log.habit === 'drain') return <>{[[-80, 120], [-30, 150], [20, 140], [70, 120], [0, 170]].map(([x, y], k) => <i key={k} className="dot" style={{ '--x': `${x}px`, '--y': `${y}px`, animationDelay: `${k * 0.08}s` }} />)}<img className="glow" src={`${BEAT_QUEST_FX}leaf-green.webp`} alt="" /></>;
    return <>{[[38, 34], [58, 46], [46, 30]].map(([l, t], k) => <img key={k} className="mini" style={{ left: `${l}%`, top: `${t}%`, animationDelay: `${k * 0.18}s` }} src={`${BEAT_QUEST_FX}toon-star.webp`} alt="" />)}</>;
  })();
  return <div data-beat-quest-act={log.habit || 'eco'} className="mhqb-act" style={{ transform: `scale(${sc})`, opacity: 0.6 + 0.4 * (log.rate / 100) }}>{body}</div>;
};
const BeatQuestFoeAct = ({ log, aim }) => {
  if (!log || log.k !== 'foe') return null;
  const ring = log.rate >= 50;
  if (log.target === 'all') return <div data-beat-quest-act="wave" className="mhqb-act"><i className="wave" />{ring ? [17, 50, 83].map((x) => <i key={x} className="ring" style={{ left: `${x}%`, top: '40%' }} />) : null}</div>;
  const x = [17, 50, 83][aim >= 0 ? aim : 1];
  return <div data-beat-quest-act="orb" className="mhqb-act"><i className="orb" style={{ left: `${x}%`, top: '40%' }} />{ring ? <i className="ring" style={{ left: `${x}%`, top: '40%' }} /> : null}</div>;
};

// ── 曲を止めずに鳴らし続ける(r1211-036・社長「曲も鳴らし続ける」) ──
// ターン制の番の演奏が終わったら、演奏画面は曲を止めずにここへ預ける(曲は区間の終わりからそのまま流れ続ける)。
// 攻撃の場面と次の技を選ぶ間も曲が途切れない。次の番の演奏が曲を鳴らし始めるとき・戦いを抜けるとき・30秒たったときに止める
const BEAT_QUEST_CARRY = { audio: null, timer: 0 };
const beatQuestCarryStop = () => {
  const a = BEAT_QUEST_CARRY.audio; BEAT_QUEST_CARRY.audio = null;
  if (BEAT_QUEST_CARRY.timer) { clearTimeout(BEAT_QUEST_CARRY.timer); BEAT_QUEST_CARRY.timer = 0; }
  if (a && typeof a.stop === 'function') { try { a.stop(); } catch (_) { /* 止められなくても先へ進む */ } }
};
const beatQuestCarrySong = (audio) => {
  beatQuestCarryStop();
  if (!audio || typeof audio.stop !== 'function') return false;
  BEAT_QUEST_CARRY.audio = audio; BEAT_QUEST_CARRY.count = (BEAT_QUEST_CARRY.count || 0) + 1; // count … 預けた回数(撮る道具が確かめる)
  BEAT_QUEST_CARRY.timer = setTimeout(beatQuestCarryStop, 30000);
  return true;
};

// ── 攻撃の場面(r1211-036)。短い譜面から戻った直後に、全身の絵が動いて技を放ち、効果が敵に当たり、数字と体力の帯が出るまでを1つの流れで見せる ──
// 叩いた成績(判定の数)が光になって技を出す子へ集まる → 型ごとの大きな動き(構える・踏み込む・跳ぶ・揺れる・連打)→ 効果が飛ぶ
// → 当たった所で爆発・飛び散る粒・画面全体の光と揺れ → 数字が数え上がって最後にドン → 体力の帯は残像を残して減る。
// 会心・成績95%以上は、切り込みの絵と背景の色変わり。成績が良いほど揺れと光が大きい。音は BEAT_QUEST_SCENE_SE(社長「もっと派手に」「無音になるの？」)。押すと飛ばせる
const BEAT_QUEST_SCENE_MS = 2400;
const BEAT_QUEST_SCENE_SEEN = { key: '' }; // 同じ番の場面は1回だけ(画面を開き直しても出し直さない)
const BEAT_QUEST_JUDGE_COLOR = Object.freeze({ MARVELOUS: '#fde047', EXCELLENT: '#f9a8d4', GREAT: '#7dd3fc', GOOD: '#a7f3d0', BAD: '#94a3b8', MISS: '#475569' });
const BEAT_QUEST_SCENE_FX = Object.freeze({ sure: 'holy-glow', crit: 'slash-cyan', heavy: 'toon-star', drain: 'leaf-green', eco: 'toon-star' });
const BEAT_QUEST_SCENE_HIT_FX = Object.freeze({ sure: 'sparkle-cyan', crit: 'sparkle-pink', heavy: 'flame-swirl', drain: 'leaf-green', eco: 'spark-rise' });
const beatQuestSceneKey = (b) => `${b.run ? b.run.seed : ''}|${b.run ? b.run.step : 0}|${b.log.length}`;
const beatQuestSceneBig = (last) => !!(last && last.k === 'ally' && (last.crit || last.rate >= 95));
// 場面の音(ゲームにある効果音を流用)。at … 場面の始まりからのミリ秒。撮る道具も同じ表で動画に音を重ねる
const beatQuestSceneSe = (last) => {
  if (!last || last.k === 'rest') return [];
  const a = (f) => `audio/${f}.mp3`;
  if (last.k === 'foe') return [
    { at: 0, src: a('se-bt-magic-cast') }, { at: 420, src: a('se-raid-whoosh') }, { at: 1150, src: a('se-bt-guard') },
    ...(last.v > 0 ? [{ at: 1350, src: a('se-bt-dark-hit') }] : []), { at: 1780, src: a('se-ms-strike-s') },
  ];
  if (last.k === 'heal') return [{ at: 0, src: a('se-ms-cut-rise') }, { at: 900, src: a('se-bt-magic-cast') }, { at: 1350, src: a('se-bt-holy-hit') }, { at: 1780, src: a('se-ms-cheer') }];
  const cast = { sure: 'se-bt-magic-cast', crit: 'se-ms-slash-l', heavy: 'se-bt-swing', drain: 'se-bt-plant-hit', eco: 'se-bt-jab' }[last.habit] || 'se-bt-jab';
  const hit = { sure: 'se-bt-holy-hit', crit: 'se-bt-blade-2', heavy: 'se-ms-strike-l', drain: 'se-bt-plant-hit', eco: 'se-bt-punch' }[last.habit] || 'se-bt-punch';
  const big = beatQuestSceneBig(last);
  return [
    { at: 0, src: a(big ? 'se-ms-big-rise' : 'se-ms-cut-rise') }, ...(big ? [{ at: 450, src: a('se-ms-kiki-charge') }] : []),
    { at: 950, src: a(cast) }, { at: 1350, src: a(hit) }, { at: 1350, src: a('se-raid-boom') },
    ...[1450, 1550, 1650].map((at) => ({ at, src: a('se-bt-card-pick') })),
    { at: 1780, src: a(big || last.rate >= 90 ? 'se-ms-big-boom' : 'se-ms-strike-s') },
  ];
};
const BeatQuestSceneArt = ({ m, className }) => {
  const mon = beatQuestMonOf(m.sp); const src = mon ? mon.imgUrl || '' : '';
  if (m.colors && m.colors.length && typeof DyedMonsterImage === 'function' && src) return <span className={className}><DyedMonsterImage baseId={m.sp} src={src} masuColors={m.colors} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></span>;
  return <img className={className} src={src} alt="" draggable={false} />;
};
const BeatQuestScene = ({ b, onDone }) => {
  const last = b.log[b.log.length - 1];
  const numRef = React.useRef(null);
  const doneRef = React.useRef(false);
  const timers = React.useRef([]);
  const finish = () => { if (doneRef.current) return; doneRef.current = true; timers.current.forEach(clearTimeout); onDone(); };
  const amp = Math.max(0.4, Math.min(1.25, (last.rate || 0) / 100 + (last.crit ? 0.2 : 0)));
  const big = beatQuestSceneBig(last);
  React.useEffect(() => {
    // 音(押して飛ばしたら、まだ鳴っていない音は鳴らさない)
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') {
      for (const se of beatQuestSceneSe(last)) timers.current.push(setTimeout(() => { if (!doneRef.current) Audio_.fgPlaySeFile(se.src); }, se.at));
    }
    let raf = 0; const t0 = performance.now(); const from = 1350, to = 1750;
    const step = () => {
      const t = performance.now() - t0;
      if (numRef.current) { const u = Math.max(0, Math.min(1, (t - from) / (to - from))); numRef.current.textContent = last.v === 0 && last.k !== 'heal' ? (u > 0 ? 'ノーダメージ' : '') : `${last.k === 'heal' ? '+' : last.k === 'foe' ? '−' : ''}${Math.round(last.v * u).toLocaleString()}`; }
      if (t < BEAT_QUEST_SCENE_MS) raf = requestAnimationFrame(step); else finish();
    };
    raf = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(raf); timers.current.forEach(clearTimeout); };
  }, []);
  // 集まる光(判定の数の割合で色を分ける・最大18粒)
  const jc = last.jc || {}; const total = Object.values(jc).reduce((n, v) => n + v, 0) || 1;
  const orbs = []; for (const [k, v] of Object.entries(jc)) { const n = Math.round((v / total) * 18); for (let q = 0; q < n && orbs.length < 18; q++) orbs.push(BEAT_QUEST_JUDGE_COLOR[k] || '#fff'); }
  const ally = last.k === 'ally' || last.k === 'heal';
  const who = ally ? b.members[last.i] : null;
  const pct = (v, max) => `${Math.max(0, Math.min(100, (v / max) * 100))}%`;
  const foeAfter = b.foe.hp, foeBefore = last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + last.v) : b.foe.hp;
  const fxName = last.k === 'heal' ? 'leaf-green' : last.k === 'foe' ? (last.target === 'all' ? 'flame-swirl' : 'thunder-ball') : BEAT_QUEST_SCENE_FX[last.habit] || 'toon-star';
  const hitFx = last.k === 'ally' ? BEAT_QUEST_SCENE_HIT_FX[last.habit] || 'spark-rise' : 'smoke-dark';
  const motion = last.k === 'foe' ? 'lunge' : last.k === 'heal' ? 'pray' : ({ sure: 'aim', crit: 'dash', heavy: 'jump', drain: 'sway', eco: 'bob' }[last.habit] || 'bob');
  const label = last.k === 'foe' ? `${b.foe.name}の「${last.tech}」` : `${who ? who.name || beatQuestMonName(who.sp) : ''}の「${last.tech}」`;
  const hurtEach = last.k === 'foe' ? (last.target === 'all' ? Math.round(last.v / 3) : last.v) : 0;
  // 当たった所から飛び散る粒(成績が良いほど多い)
  const sparkN = Math.round(10 + 14 * Math.min(1, amp));
  const sparks = last.k === 'ally' ? Array.from({ length: sparkN }, (_, k) => { const ang = (k / sparkN) * Math.PI * 2 + (k % 3) * 0.2; const d = 90 + (k % 4) * 30; return { x: `${Math.cos(ang) * d}px`, y: `${Math.sin(ang) * d}px`, c: ['#fde047', '#fff', '#f9a8d4', '#7dd3fc'][k % 4] }; }) : [];
  return (
    <div data-beat-quest-scene={last.k} data-beat-quest-scene-big={big ? '1' : undefined} className={`mhqs mhqs-${last.k}${big ? ' big' : ''}`} style={{ '--amp': amp }} onClick={finish}>
      <div className="shake">
        <div className="band"><em>{label}</em><small>{last.k === 'foe' ? `${last.rate}% 防いだ` : `成績 ${last.rate}%`}{last.crit ? '・会心' : ''}</small></div>
        <div className="foe">
          <img className={`art ${last.k === 'foe' ? 'm-lunge' : last.k === 'ally' ? 'hit' : ''}`} src={beatQuestMonImg(b.foe.sp)} alt="" draggable={false} />
          {last.k === 'ally' ? <>
            <img className="burst" src={`${BEAT_QUEST_FX}${hitFx}.webp`} alt="" />
            <img className="burst b2" src={`${BEAT_QUEST_FX}${fxName}.webp`} alt="" />
            <i className="ring" />
            <div className="sparks">{sparks.map((p, k) => <i key={k} style={{ '--x': p.x, '--y': p.y, '--c': p.c }} />)}</div>
            <b className="num" ref={numRef}>0</b>
          </> : null}
          <div className="hp"><i className="ghost" style={{ '--b': pct(foeBefore, b.foe.hpMax), '--a': pct(foeAfter, b.foe.hpMax) }} /><i className="cur" style={{ '--b': pct(foeBefore, b.foe.hpMax), '--a': pct(foeAfter, b.foe.hpMax) }} /></div>
        </div>
        {ally && who ? <BeatQuestSceneArt m={who} className={`hero m-${motion}`} /> : null}
        {ally ? <div className="orbs">{orbs.map((c, k) => <i key={k} style={{ '--c': c, '--x': `${(k % 6) * 16 + 10}%`, animationDelay: `${(k % 9) * 35}ms` }} />)}</div> : null}
        <img className={`fx fx-${last.k === 'foe' ? 'down' : last.k === 'heal' ? 'heal' : 'up'}`} src={`${BEAT_QUEST_FX}${fxName}.webp`} alt="" />
        {last.k === 'ally' ? <img className="fx fx-up f2" src={`${BEAT_QUEST_FX}${fxName}.webp`} alt="" /> : null}
        {last.k === 'ally' && last.habit === 'crit' ? <img className="fx slash2" src={`${BEAT_QUEST_FX}slash-cyan.webp`} alt="" /> : null}
        {last.k === 'foe' || last.k === 'heal' ? (
          <div className="party">
            {b.members.map((m, i) => {
              const hit = last.k === 'foe' && (last.target === 'all' || last.aim === i);
              const before = hit ? Math.min(m.hpMax, m.hp + hurtEach) : m.hp;
              return (
                <div key={i} className={`pm${hit ? ' hit' : ''}`}>
                  <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />
                  {hit ? <i className="shield" style={{ opacity: 0.25 + 0.75 * (last.rate / 100) }} /> : null}
                  <div className="hp"><i className="ghost" style={{ '--b': pct(before, m.hpMax), '--a': pct(m.hp, m.hpMax) }} /><i className="cur g" style={{ '--b': pct(before, m.hpMax), '--a': pct(m.hp, m.hpMax) }} /></div>
                </div>
              );
            })}
            <b className="num" ref={numRef}>0</b>
          </div>
        ) : null}
      </div>
      {big && who ? (
        <div className="cutin"><BeatQuestSceneArt m={who} className="face" /><b>{last.crit ? '会心!' : 'パーフェクト!'}</b></div>
      ) : null}
      <i className="whiteout" />
    </div>
  );
};

// 演奏中の帯(ターン制のときだけ・判定線の下)。だれの何の技かと、攻撃か防ぐか。譜面の上には何も重ねない
const BeatQuestTurnFx = ({ quest }) => {
  if (!quest || !quest.turn || !quest.label) return null;
  const foe = !!quest.foe;
  return (
    <div data-beat-quest-turn-band aria-hidden="true" style={{ position: 'absolute', left: 12, right: 12, bottom: 'calc(var(--mh-sa-bottom,0px) + 10px)', zIndex: 30, pointerEvents: 'none', display: 'flex', alignItems: 'center', gap: 8, padding: '4px 10px', borderRadius: 12, background: foe ? 'rgba(127,29,29,.9)' : 'rgba(10,8,24,.86)', border: `1px solid ${foe ? '#fca5a5' : '#fde047'}` }}>
      {quest.face ? <img src={quest.face} alt="" style={{ width: 32, height: 32, borderRadius: 8, objectFit: 'cover', flex: '0 0 32px' }} /> : null}
      <span style={{ minWidth: 0, color: '#fff', font: '900 13px/1.3 sans-serif', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{quest.label}</span>
    </div>
  );
};

const beatQuestMonImg = (sp) => { const m = beatQuestMonOf(sp); return m ? m.imgUrl || '' : ''; };

// ── 装備の札(③)。名前・レア度・枠・得・引き換え(無ければ「—」)の同じ4行。左の色の帯がレア度 ──
const BeatQuestGearCard = ({ base, on = false, owner = '', drop = false, off = false, onClick }) => {
  if (!base) return null;
  const r = BEAT_QUEST_RARITY_BY_ID[base.rarity] || BEAT_QUEST_RARITIES[0];
  const slot = BEAT_QUEST_GEAR_SLOTS.find((x) => x.id === base.slot);
  return (
    <button type="button" className={`mhqb-gear${drop ? ' drop' : ''}`} aria-pressed={on} disabled={off} style={{ borderLeftColor: r.color }} onClick={onClick}>
      <b><em>{base.name}</em><i style={{ color: r.color }}>{r.name}</i></b>
      <small className="slot">{slot ? slot.name : ''}{owner ? `・${owner}` : ''}</small>
      <small className="gain">{base.gain}</small>
      <small className="cost">{base.cost || '—'}</small>
    </button>
  );
};
// 装備の窓(③)。上で3体を選び、枠を選び、持ち物から付ける(もう一度押すと外す)
const BeatQuestGearSheet = ({ st, onClose }) => {
  const [slot, setSlot] = React.useState(0);
  const [part, setPart] = React.useState('weapon');
  const [discard, setDiscard] = React.useState(false); // 捨てる物を選ぶとき
  const party = st.party, m = party.members[slot] || party.members[0], key = beatQuestMemberKey(m);
  const mine = (st.loadout && st.loadout[key]) || {};
  const ownerOf = (uid) => { const k = Object.keys(st.loadout || {}).find((x) => Object.values(st.loadout[x]).includes(uid)); if (!k || k === key) return ''; const mm = party.members.find((x) => beatQuestMemberKey(x) === k); return mm ? (mm.name || beatQuestMonName(mm.sp)) : 'ほかのマスモン'; };
  const items = st.gear.items.filter((it) => BEAT_QUEST_GEAR_BY_ID[it.base] && BEAT_QUEST_GEAR_BY_ID[it.base].slot === part);
  return (
    <ModalSheet title="装備" onClose={onClose}>
      <style>{BEAT_QUEST_BATTLE_CSS}</style>
      <div data-beat-quest-gear-sheet className="mhqb-tsheet">
        <div className="who">
          {party.members.map((x, i) => (
            <button key={i} type="button" aria-pressed={i === slot} onClick={() => setSlot(i)}>
              <img src={beatQuestFaceSrc(x.sp)} alt="" draggable={false} /><b>{x.name || beatQuestMonName(x.sp)}</b>
            </button>
          ))}
        </div>
        <div className="who">
          {BEAT_QUEST_GEAR_SLOTS.map((g) => {
            const it = st.gear.items.find((x) => x.uid === mine[g.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
            return <button key={g.id} type="button" aria-pressed={part === g.id} onClick={() => setPart(g.id)}><b>{g.name}</b><b className="eq">{b ? b.name : 'なし'}</b></button>;
          })}
        </div>
        {items.length ? (
          <div className="mhqb-drops">
            {items.map((it) => {
              const worn = Object.values(st.loadout || {}).some((v) => Object.values(v).includes(it.uid));
              return <BeatQuestGearCard key={it.uid} base={BEAT_QUEST_GEAR_BY_ID[it.base]} on={!discard && mine[part] === it.uid} owner={ownerOf(it.uid)} drop={discard && !worn && !it.lock} onClick={() => { if (discard) { if (!worn) void beatQuestDiscardGear(it.uid); return; } void beatQuestEquip(key, part, mine[part] === it.uid ? null : it.uid); }} />;
            })}
          </div>
        ) : <p className="cnt"><small>この枠の装備はまだ無い。遠征の落とし物で手に入る</small></p>}
        <p className="cnt">持ち物 {st.gear.items.length} / {BEAT_QUEST_GEAR_MAX}<small>{discard ? '押すと捨てる(付けている物は捨てない)' : ''}</small></p>
        <PlateButton thin tone={discard ? 'danger' : undefined} data-beat-quest-discard onClick={() => setDiscard(!discard)}>{discard ? '捨てるのをやめる' : '捨てる物を選ぶ'}</PlateButton>
      </div>
    </ModalSheet>
  );
};

// ── ランキングの窓(④・設計 r1211-039)。今週のボス(4ラウンドで与えた合計ダメージ)と深層の最深到達階。上位50 ──
const BeatQuestRankSheet = ({ st, onClose }) => {
  const [tab, setTab] = React.useState('boss');
  const [rows, setRows] = React.useState(undefined); // undefined … 読み中 / null … 読めない
  const week = beatQuestWeekKey();
  React.useEffect(() => {
    let alive = true; setRows(undefined);
    beatQuestRankFetch(tab, tab === 'boss' ? week : 'all').then((r) => { if (alive) setRows(r); });
    return () => { alive = false; };
  }, [tab]);
  const boss = beatQuestTurnWeeklyBoss();
  const unit = tab === 'depth' ? '階' : '';
  return (
    <ModalSheet title="ランキング" onClose={onClose}>
      <style>{BEAT_QUEST_BATTLE_CSS}</style>
      <div data-beat-quest-rank className="mhqb-tsheet">
        <div className="who two">
          <button type="button" aria-pressed={tab === 'boss'} onClick={() => setTab('boss')}><b>今週のボス</b></button>
          <button type="button" aria-pressed={tab === 'depth'} onClick={() => setTab('depth')}><b>深層</b></button>
        </div>
        <div className="rank-h">
          <b>{tab === 'boss' ? `${boss.name}へのダメージ` : '深層の最深到達階'}</b>
          <small>{tab === 'boss' ? `${BEAT_QUEST_RANK_DIFF} の4ラウンドの合計・自己ベスト ${(st.rank && st.rank.week === week ? st.rank.best : 0).toLocaleString()}` : '装備とマスモンを育てて潜る'}</small>
        </div>
        {rows === undefined ? <p className="cnt"><small>読み込み中</small></p>
          : !rows || !rows.length ? <p className="cnt"><small>{tab === 'depth' ? '深層はまだ開いていない' : 'まだ記録が無い'}</small></p>
            : (
              <ol className="mhqb-rank">
                {rows.map((r, k) => (
                  <li key={k}>
                    <b className="pl">{r.place}</b>
                    <span className="nm">{r.user_name || '名無し'}</span>
                    <span className="faces">{(Array.isArray(r.party) ? r.party : []).slice(0, 3).map((sp, q) => <img key={q} src={beatQuestFaceSrc(sp)} alt="" draggable={false} />)}</span>
                    <b className="sc">{Number(r.score || 0).toLocaleString()}{unit}</b>
                  </li>
                ))}
              </ol>
            )}
        {!beatQuestRankOn() ? <p className="cnt"><small>公開の前なので、記録はまだ送らない</small></p> : null}
      </div>
    </ModalSheet>
  );
};

// ── 技の付け替えの窓(②)。3体を上で選び、覚えた技から4つまで付ける。押すたびに覚える(種族ごと) ──
const BeatQuestTechSheet = ({ party, onClose }) => {
  const [slot, setSlot] = React.useState(0);
  const m = party.members[slot] || party.members[0];
  const lv = beatQuestLevelOf(m.exp, m.aw).lv;
  const key = beatQuestMemberKey(m);
  const on = beatQuestLoadout(m.sp, lv, party.techs && party.techs[key]).map((t) => t.id);
  const all = [...beatQuestTechsOf(m.sp)].sort((a, b) => a.rank - b.rank || a.power - b.power);
  const toggle = (t) => {
    if (on.includes(t.id)) { if (on.length > 1) void beatQuestSetTechs(key, on.filter((x) => x !== t.id)); return; }
    if (on.length < BEAT_QUEST_TECH_MAX) void beatQuestSetTechs(key, [...on, t.id]);
  };
  return (
    <ModalSheet title="技の付け替え" onClose={onClose}>
      <style>{BEAT_QUEST_BATTLE_CSS}</style>
      <div data-beat-quest-tech-sheet className="mhqb-tsheet">
        <div className="who">
          {party.members.map((x, i) => (
            <button key={i} type="button" aria-pressed={i === slot} onClick={() => setSlot(i)}>
              <img src={beatQuestFaceSrc(x.sp)} alt="" draggable={false} /><b>{x.name || beatQuestMonName(x.sp)}</b>
            </button>
          ))}
        </div>
        <p className="cnt">付けた技 {on.length} / {BEAT_QUEST_TECH_MAX}<small>{on.length >= BEAT_QUEST_TECH_MAX ? '外してから付ける' : ''}</small></p>
        <div className="mhqb-techs">
          {all.map((t) => {
            const need = BEAT_QUEST_RANK_LV[t.rank] || 99, learned = lv >= need, sel = on.includes(t.id);
            return (
              <button key={t.id} type="button" className="mhqb-tech" aria-pressed={sel} disabled={!learned} onClick={() => toggle(t)}>
                <b><em>{t.name}</em><i>{'★'.repeat(beatQuestTechStars(t))}</i></b>
                <small>{learned ? <>威力 {t.power}・{BEAT_QUEST_HABIT_NAME[t.habit] || ''}<span className="cost"><i>・</i>ガッツ {beatQuestTechCost(t)}</span></> : `Lv.${need} で覚える`}</small>
              </button>
            );
          })}
        </div>
      </div>
    </ModalSheet>
  );
};

// いま横に見えているか(端末を横にした・「横画面」ボタンで器を回した の両方。モンヒロビートの縦横と同じ値を読む)
const useBeatQuestWide = () => {
  const read = () => (typeof orientationIsLandscape === 'function' ? !!orientationIsLandscape() : false);
  const [wide, setWide] = React.useState(read);
  React.useEffect(() => {
    const on = () => setWide(read());
    on();
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION && typeof RHYTHM_VIEW_ROTATION.subscribe === 'function' ? RHYTHM_VIEW_ROTATION.subscribe(on) : null;
    const mql = typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia('(orientation: landscape)') : null;
    if (mql) { if (mql.addEventListener) mql.addEventListener('change', on); else if (mql.addListener) mql.addListener(on); }
    if (typeof window !== 'undefined') window.addEventListener('resize', on);
    return () => {
      if (typeof off === 'function') off();
      if (mql) { if (mql.removeEventListener) mql.removeEventListener('change', on); else if (mql.removeListener) mql.removeListener(on); }
      if (typeof window !== 'undefined') window.removeEventListener('resize', on);
    };
  }, []);
  return wide;
};
const BeatQuestBattle = ({ st, onBack, onPlay }) => {
  const b = st.battle;
  const wide = useBeatQuestWide();
  // 敵の名前・体力の帯の段の下端(絵の枠の上端にする)。幅や名前の長さで段の高さが変わるので測る
  const tagRef = React.useRef(null);
  const [tagH, setTagH] = React.useState(76);
  React.useLayoutEffect(() => {
    const el = tagRef.current; if (!el) return undefined;
    const fit = () => { const h = Math.ceil(el.offsetTop + el.offsetHeight + 6); setTagH((h0) => (h0 === h ? h0 : h)); };
    fit();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
    if (ro) ro.observe(el);
    if (typeof window !== 'undefined') window.addEventListener('resize', fit);
    return () => { if (ro) ro.disconnect(); if (typeof window !== 'undefined') window.removeEventListener('resize', fit); };
  }, [wide]);
  const boss0 = BEAT_QUEST_TURN_BOSSES.find((x) => x.id === b.bossId) || beatQuestTurnWeeklyBoss();
  const boss = { ...boss0, songId: b.songId || boss0.songId }; // 譜面の音は遠征のあいだ今週のボスの曲
  const run = b.run || null;
  const kind = BEAT_QUEST_RUN_KINDS[b.foe.kind || 'boss'] || BEAT_QUEST_RUN_KINDS.boss;
  const now = beatQuestTurnNow(b);
  const [pick, setPick] = React.useState(0);
  const mem0 = now && now.who === 'ally' ? b.members[now.i] : null;
  const gutsOf = (m) => (Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX);
  const canUse = (m, t) => !!t && beatQuestTechCost(t) <= gutsOf(m);
  React.useEffect(() => {
    const list = mem0 ? mem0.techs.map((id) => beatQuestTechById(mem0.sp, id)).filter(Boolean) : [];
    const k = list.findIndex((t) => canUse(mem0, t)); setPick(k >= 0 ? k : -1);
  }, [now && now.who, now && now.i, b.round, b.log.length]);
  const last = b.log.length ? b.log[b.log.length - 1] : null;
  const diffId = BEAT_QUEST_TIER_DIFF[b.tier] || 'HARD';
  const difficulty = typeof RHYTHM_DIFFICULTIES !== 'undefined' ? RHYTHM_DIFFICULTIES.find((d) => d.id === diffId) : null;
  const play = (tech, foe) => {
    const ts = beatQuestTechSong(tech, boss, b.tier, foe, diffId, !!(foe && b.foe.drained));
    if (!ts || !difficulty) return;
    const who = foe ? b.foe : b.members[now.i];
    const label = foe ? `${b.foe.name}の「${tech.name}」 叩いて防ぐ` : `${who.name || beatQuestMonName(who.sp)}の「${tech.name}」 叩いて攻撃`;
    onPlay(ts.song, difficulty, { damageScale: 1, quest: { turn: true, atMs: ts.atMs, techId: foe ? null : tech.id, label, foe: !!foe, face: beatQuestFaceSrc(who.sp) } });
  };
  const back = () => { beatQuestCarryStop(); void beatQuestTurnClose(); onBack(); };
  const mem = now && now.who === 'ally' ? b.members[now.i] : null;
  const full = !!(st.gear && st.gear.items.length >= BEAT_QUEST_GEAR_MAX);
  const [gearOpen, setGearOpen] = React.useState(false);
  const techs = mem ? mem.techs.map((id) => beatQuestTechById(mem.sp, id)).filter(Boolean) : [];
  const foeTech = now && now.who === 'foe' ? beatQuestFoeTechNow(b) : null;
  const aim = foeTech && beatQuestTechTarget(foeTech) === 'one' ? beatQuestFoeAim(b) : -1;
  const nameOf = (m) => m.name || beatQuestMonName(m.sp);
  const orderIcons = (b.over ? [] : b.queue).map((q, k) => (q.who === 'foe'
    ? <img key={`f${k}`} className={`foe${k === 0 ? ' now' : ''}`} src={beatQuestFaceSrc(b.foe.sp)} alt="" />
    : <img key={`a${k}`} className={k === 0 ? 'now' : ''} src={beatQuestFaceSrc(b.members[q.i].sp)} alt="" />));
  // 攻撃の場面(r1211-036): 新しい番の記録があれば、1回だけ重ねて流す
  const sceneKey = beatQuestSceneKey(b);
  const sceneLog = b.log.length ? b.log[b.log.length - 1] : null;
  const sceneWant = !!(sceneLog && sceneLog.k !== 'rest' && BEAT_QUEST_SCENE_SEEN.key !== sceneKey);
  const [scene, setScene] = React.useState(sceneWant);
  React.useEffect(() => { if (sceneWant) setScene(true); }, [sceneKey]);
  const sceneDone = () => { BEAT_QUEST_SCENE_SEEN.key = sceneKey; setScene(false); };
  return (
    <div data-mh-screen data-beat-quest data-beat-quest-battle data-beat-quest-wide={wide ? '1' : '0'} className={`mhbq${wide ? ' mhqb-wide' : ''}`}><style>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS}</style>
      <div className="mhqb-headrow" style={{ padding: '8px 16px 0' }}><ScreenHead title="ビートクエスト" onBack={back} backLabel="ダンジョンへ" compact right={typeof RhythmOrientationButton === 'function' ? <RhythmOrientationButton /> : null} /></div>
      <div className="mhbq-body overflow-y-auto">
        {run ? (
          <div data-beat-quest-run className="mhqb-run">
            {run.foes.map((f, k) => {
              const state = k < run.step ? 'done' : k === run.step ? 'now' : 'next';
              const open = state !== 'next' || f.kind === 'boss';
              return (
                <div key={k} className={`step ${state}`}>
                  {open ? <img src={beatQuestFaceSrc(f.sp)} alt="" draggable={false} /> : <i>?</i>}
                  <small>{open ? (BEAT_QUEST_RUN_KINDS[f.kind] || {}).label : '—'}</small>
                </div>
              );
            })}
          </div>
        ) : null}
        <div data-beat-quest-foe className="mhqb-foe" style={{ '--mhqb-tag-h': `${tagH}px` }}>
          <img key={`art${b.log.length}`} className={`art${last && last.k === 'ally' ? ' hit' : ''}${b.killed ? ' down' : ''}`} src={beatQuestMonImg(b.foe.sp)} alt="" draggable={false} />
          <BeatQuestAllyAct key={`act${b.log.length}`} log={last} sp={last && last.k === 'ally' ? b.members[last.i].sp : ''} />
          <div ref={tagRef} className="tag"><b>{b.foe.name}</b><small className={`k-${b.foe.kind || 'boss'}`}>{kind.label}・ラウンド {b.round}{(b.foe.kind || 'boss') === 'boss' ? `/${BEAT_QUEST_BOSS_ROUNDS}` : ''}{b.killed ? '・撃破・追い打ち' : ''}</small>
            <div className="mhqb-hp"><i style={{ width: `${(b.foe.hp / b.foe.hpMax) * 100}%`, background: '#ef4444' }} /></div>
            <div className="mhqb-num">{b.foe.hp.toLocaleString()} / {b.foe.hpMax.toLocaleString()}</div></div>
        </div>
        {orderIcons.length ? <div data-beat-quest-order className="mhqb-order"><small>番の順</small>{orderIcons}</div> : null}
        <div className="mhqb-party" style={{ position: 'relative' }}>
          <BeatQuestFoeAct key={`fact${b.log.length}`} log={last} aim={last && last.k === 'foe' ? last.aim : -1} />
          {b.members.map((m, i) => (
            <div key={`${i}-${b.log.length}`} className={`mhqb-mem${now && now.who === 'ally' && now.i === i ? ' now' : ''}${m.hp <= 0 ? ' down' : ''}${last && last.k === 'foe' && last.v > 0 && (last.target === 'all' || last.aim === i) ? ' hurt' : ''}`}>
              {m.colors && typeof BeatQuestMemberArt === 'function' ? <BeatQuestMemberArt m={m} color="#3b3566" /> : <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />}
              <b>{nameOf(m)}</b>
              <div className="mhqb-hp"><i style={{ width: `${(m.hp / m.hpMax) * 100}%`, background: '#34d399' }} /></div>
              <span className="mhqb-num">{m.hp} / {m.hpMax}</span>
              <div className="mhqb-gut" aria-label={`ガッツ ${gutsOf(m)}`}><i style={{ width: `${gutsOf(m)}%` }} /></div>
            </div>
          ))}
        </div>
        {last ? (
          <p data-beat-quest-log className={`mhqb-log ${last.k}`}>
            {last.k === 'rest' ? `${nameOf(b.members[last.i])}はガッツをためた(+${last.v})`
              : last.k === 'heal' ? `「${last.tech}」 成績 ${last.rate}% → 全員の体力 +${last.v}`
              : last.k === 'ally' ? `${last.crit ? '会心! ' : ''}「${last.tech}」 成績 ${last.rate}% → ${last.v.toLocaleString()} ダメージ${last.drain ? '・敵を弱らせた' : ''}${last.streak ? `・連打 ${last.streak}` : ''}`
                : `${last.drained ? '弱った' : ''}「${last.tech}」を ${last.rate}% 防いだ → 傷 ${last.v}`}
          </p>
        ) : null}
      </div>
      <div className="mhqb-panel">
        {b.over && run && Array.isArray(run.drop) && run.drop.length && !run.dropTaken ? (<>
          <h3 data-beat-quest-over>{b.over === 'win' ? `${b.foe.name} 撃破!${b.foe.kind === 'mimic' ? ' 宝箱が開いた' : ''}` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ラウンド)` : `パーティが倒れた(${run.step + 1}戦目)`}</h3>
          <p className="mhqb-num">{full ? `持ち物がいっぱい(${BEAT_QUEST_GEAR_MAX})。捨ててから受け取る` : '落とし物を1つ選ぶ'}</p>
          <div data-beat-quest-drops className="mhqb-drops">
            {run.drop.map((id) => <BeatQuestGearCard key={id} base={BEAT_QUEST_GEAR_BY_ID[id]} off={full} onClick={() => { if (!full) void beatQuestTakeDrop(id); }} />)}
          </div>
          {full ? <div className="mhqb-acts">
            <PlateButton thin data-beat-quest-drop-skip onClick={() => { void beatQuestSkipDrop(); }}>受け取らない</PlateButton>
            <PlateButton data-beat-quest-drop-gear onClick={() => setGearOpen(true)}>捨てる物を選ぶ ▶</PlateButton>
          </div> : null}
        </>) : b.over && run && !run.ended ? (<>
          <h3 data-beat-quest-over>{b.foe.name} 撃破!</h3>
          <p className="mhqb-num">{run.dropTaken && BEAT_QUEST_GEAR_BY_ID[run.dropTaken] ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : ''}経験値 +{run.gained}・次の戦いの前に体力が少し戻る</p>
          <PlateButton data-beat-quest-next onClick={() => { void beatQuestRunAdvance(); }}>次の戦いへ ▶</PlateButton>
        </>) : b.over ? (<>
          <h3 data-beat-quest-over>{b.over === 'win' ? `${b.foe.name} 撃破! 遠征成功` : b.over === 'time' ? `${b.foe.name}に逃げられた(${BEAT_QUEST_BOSS_ROUNDS}ラウンド)` : `パーティが倒れた(${run ? run.step + 1 : 1}戦目)`}</h3>
          <p className="mhqb-num">{run && run.dropTaken && BEAT_QUEST_GEAR_BY_ID[run.dropTaken] ? `${BEAT_QUEST_GEAR_BY_ID[run.dropTaken].name}を手に入れた・` : ''}ボスへのダメージ {(st.last ? st.last.dealt : b.dealt).toLocaleString()}{st.last && st.last.newBest ? '(今週の最大を更新)' : ''}・経験値 +{st.last ? st.last.exp : 0}{st.last && st.last.soul ? `・覚醒の魂 +1(今週 ${st.last.soul}/${BEAT_QUEST_AWAKE_WEEKLY.soul})` : ''}</p>
          {/* 物語の遠征だけ: 勝てば次の話へ・負ければ同じ話にもう一度(体験版の通し点検 #9・ボタン1つの最小の直し) */}
          {st.last && st.last.story && typeof beatQuestStoryBegin === 'function' && (!st.last.won || BEAT_QUEST_STORY_FOES[st.last.story + 1]) ? <PlateButton data-beat-quest-story-next onClick={() => { const no = st.last.won ? st.last.story + 1 : st.last.story; beatQuestCarryStop(); void beatQuestTurnClose().then(() => beatQuestStoryBegin(no, b.tier)); }}>{st.last.won ? '次の話へ ▶' : 'もう一度 ▶'}</PlateButton> : null}
          <PlateButton data-beat-quest-close onClick={() => { beatQuestCarryStop(); void beatQuestTurnClose(); }}>戻る</PlateButton>
        </>) : mem ? (<>
          <div className="head"><h3>{nameOf(mem)}の番</h3><small>ガッツ {gutsOf(mem)}</small></div>
          <div data-beat-quest-techs className="mhqb-techs">
            {techs.map((t, k) => (
              <button key={t.id} type="button" className="mhqb-tech" aria-pressed={pick === k} disabled={!canUse(mem, t)} onClick={() => setPick(k)}>
                <b><em>{t.name}</em><i>{'★'.repeat(beatQuestTechStars(t))}</i></b>
                <small>威力 {t.power}・{BEAT_QUEST_HABIT_NAME[t.habit] || ''}<span className="cost"><i>・</i>ガッツ {beatQuestTechCost(t)}</span></small>
              </button>
            ))}
          </div>
          <div className="mhqb-acts">
            <PlateButton thin data-beat-quest-rest onClick={() => { void beatQuestTurnRest(); }}>ためる</PlateButton>
            <PlateButton data-beat-quest-attack disabled={!techs[pick] || !canUse(mem, techs[pick])} onClick={() => play(techs[pick], false)}>この技で攻撃 ▶</PlateButton>
          </div>
        </>) : foeTech ? (<>
          <h3>{b.foe.name}の「{foeTech.name}」</h3>
          <p className="warn">{aim >= 0 ? `${nameOf(b.members[aim])}に大きく` : '全員に少しずつ'}・叩いた成績で防ぐ{b.foe.drained ? '(弱って短い)' : ''}</p>
          <PlateButton data-beat-quest-guard onClick={() => play(foeTech, true)}>防ぐ ▶</PlateButton>
        </>) : null}
      </div>
      {scene && sceneLog ? <BeatQuestScene key={sceneKey} b={b} onDone={sceneDone} /> : null}
      {gearOpen ? <BeatQuestGearSheet st={st} onClose={() => setGearOpen(false)} /> : null}
    </div>
  );
};

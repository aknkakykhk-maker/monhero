// ビートクエストのお話で、人物を場面に立たせる層と、横へ流れる切り替え(社長 r1223-255 の仕上げ)。60-app.jsx のお話の画面から1行で呼ぶ。見た目だけ。
//   台本の行の stand:['mua','npc_king'] … その行から、場面(bg)が替わるか次の stand まで立つ([] で居なくなる)。話している人が明るく、ほかは少し沈む
//     'mon:Tiger' … モンスター(種族)/ 'mon:pick'・'mon:j1'・'mon:j2' … 相棒と仲間(付けた色のまま)/ 'mon:rest' … 中庭に残った子(12/27)
//     'foe' … その話のボス / 'foe2' … 今の戦いの2戦目の敵 / 'foe:BqMimic' … その敵 / 'foe:Mocchi:gold' … 金色 / stand:'auto' … ここから先は、話している人が立つ
//   第1章は、stand の無い場面なら、話している人が自分で立つ(beatQuestStandFill)
//   台本の行の joy:true … その行だけ、立っている子が光の中を前へ出てくる(相棒に選んだ直後・点検 N7)
//   台本の行の big … 画面いっぱいの見せ場(39-beat-quest-story-big.jsx)
//   台本の行の cut:'slide' … その行に入る時、幕が横へ流れて場面が替わる
// 絵は今ある物だけ。みゅあは全身(表情つき)、王様は胸から上(下の窓で胸元が隠れるように下へ寄せる)
// 助手の服は、顔(AssistantFace)と同じ決め方: 台本の行の服(outfit。話し手が「助手id@服」になる)→ お話の服 → ふだんの服。遊ぶ人の着替えには従わない(社長 r1226-426)
const beatQuestStandBody = (id, e, worn) => { const wear = worn || assistantWornOutfitName(assistantById(id)), art = wear && ASSISTANT_FULLBODY_ART[`${id}:${wear}`]; return art ? assistantFullBodyImageOf(art, e) : (worn && storyAssistantArtOf(id, worn)) || assistantFullBodyImageOf(id, e); };
const beatQuestStandWear = (who) => String(who || '').split('@').slice(1).find((f) => Object.prototype.hasOwnProperty.call(STORY_OUTFIT_DIRS, f)) || '';
const BEAT_QUEST_STAND_ART = Object.freeze({
  npc_king: Object.freeze({ side: 'r', src: () => (assistantById('npc_king') || {}).image || '' }),
  mua: Object.freeze({ side: 'l', src: (e, w) => beatQuestStandBody('mua', e, w) }),
  kiki: Object.freeze({ side: 'g', src: (e, w) => beatQuestStandBody('kiki', e, w) }),
  atsu: Object.freeze({ side: 'g', src: (e, w) => beatQuestStandBody('atsu', e, w) }),
  shirase: Object.freeze({ side: 'g', src: () => 'images/story-guests/shirase_full.webp' }),
  kuroba: Object.freeze({ side: 'g', src: () => 'images/story-guests/kuroba_full.webp' }),
  mochimaru: Object.freeze({ side: 'g', bell: true, src: () => 'images/monsters/mocchi.png' }), // 首の鈴で、相棒のモッチーと見分ける
  npc_chief: Object.freeze({ side: 'g', beard: true, src: () => 'images/monsters/mocchi.png' }), // 白いひげで、相棒のモッチー・もちまると見分ける(点検 N43)
});
//   台本の行の roll:[[助手の id, 役], …] … ゲーム画面の枠の中に、絵・名前・役が1人ずつ順に映る(押せば待たずに次の行へ)
const BeatQuestCastRoll = ({ roll, wide }) => <div data-bq-roll data-wide={wide ? '' : undefined}>{roll.map(([id, role], i) => { const w = assistantById(id); return w ? <div key={id} style={{ '--i': i }}><AssistantFace who={w} size={56} accent={w.accent} expression="happy" /><p><b>{w.name}</b><small>{role}</small></p></div> : null; })}</div>;
// 台本を組み立てる時に、立ち絵の印を埋める。敵の名前を絵の id に替え、印の無い場面(第1章・ゲームの中)は話している人を立たせる
const beatQuestStandFoe = (id) => { const [, sp, tint] = String(id).split(':'), m = beatQuestMonOf(sp); return m && (m.imgUrl || m.iconUrl) ? { src: m.imgUrl || m.iconUrl, tint: tint || '' } : null; };
const beatQuestStandFill = (rows, no) => {
  if (!Array.isArray(rows) || typeof beatQuestMonOf !== 'function') return rows;
  const boss = typeof BEAT_QUEST_STORY_FOES !== 'undefined' ? BEAT_QUEST_STORY_FOES[no] : null, run = BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run, two = run && run.story === no && Array.isArray(run.foes) && run.foes[1];
  const real = (id) => (id === 'foe' ? (boss ? [`foe:${boss.look || boss.sp}`] : []) : id === 'foe2' ? (two ? [`foe:${two.sp}`] : []) : [id]);
  let hand = false, left = '', right = '', game = true, fig = false; // fig … イッサ博士はお話の画面の立ち絵(storyFigure)で右に出るので、居る間は右に立たせない
  return rows.map((l) => {
    if (!l) return l;
    if (l.frame) game = l.frame === 'game';
    if (typeof l.bg === 'string') { hand = false; left = ''; right = ''; }
    if (l.figOut || typeof l.bg === 'string') { fig = false; } if (l.who === 'issa') { fig = true; right = ''; }
    if (l.stand === 'auto') { hand = false; left = ''; right = ''; }
    if (Array.isArray(l.stand)) { hand = true; const stand = l.stand.flatMap(real); return { ...l, stand }; }
    if (hand || no > 10 || !game || l.memory) return l;
    const who = storyBaseWho(l.who); if (who && Object.prototype.hasOwnProperty.call(BEAT_QUEST_STAND_ART, who)) { if (who === 'mua') left = 'mua'; else if (!fig) right = who; }
    return { ...l, stand: [left, right].filter(Boolean) };
  });
};
// 立たせるモンスターの種族。まだ選んでいない・いない時は空
const beatQuestStandMons = (id) => {
  const k = /^mon:(\w+)$/.exec(String(id)); if (!k) return [];
  const c = beatQuestStarterCast(), at = { pick: c.pickSp, j1: c.j1Sp, j2: c.j2Sp };
  return k[1] === 'rest' ? (c.has ? BEAT_QUEST_STARTER_MATES.filter((sp) => sp !== c.pickSp) : []) : [Object.prototype.hasOwnProperty.call(at, k[1]) ? at[k[1]] : k[1]].filter((sp) => sp && beatQuestSpeciesOf(sp));
};
const beatQuestStandAt = (script, step) => {
  let ids = []; if (!Array.isArray(script)) return ids;
  for (let i = 0; i <= step; i++) { const l = script[i]; if (!l) continue; if (typeof l.bg === 'string') ids = []; if (Array.isArray(l.stand)) ids = l.stand; }
  return ids.flatMap((id) => (Object.prototype.hasOwnProperty.call(BEAT_QUEST_STAND_ART, id) || /^foe:/.test(id) ? [id] : beatQuestStandMons(id).map((sp) => `mon:${sp}`)));
};
// お話の見た目は、起動の時に入れる1枚の CSS(70-bootstrap.jsx)にある。「横画面」ボタンで回している間のビートクエストのお話だけ、本当の横と同じ形に読み替える(r1226-245)。
//   回した時のための手当て([data-mh-view-rotation] の決まり)は、読み替えると二重になるので外す。お話を閉じる・向きを戻すと元の字へ戻す
const BeatQuestStoryTurn = () => {
  const turned = useViewTurned();
  React.useLayoutEffect(() => {
    const el = turned && document.getElementById('mh-anim-style'); if (!el) return undefined;
    const was = el.textContent; el.textContent = viewTurnedCss(was).replace(/\[data-mh-view-rotation="true"\]/g, '[data-mh-view-rotation="story"]');
    return () => { el.textContent = was; };
  }, [turned]);
  return null;
};
// 最後のページのボタンの字。押した先が分かるように(id の場面ごと)。書いていない場面は「閉じる」のまま
const BEAT_QUEST_STORY_LAST_LABEL = Object.freeze({ pre: 'モンスターを選ぶ', post: '戦いへ', start: '戦いへ', mid: '戦いへ', gift: '戦いへ', end1: '名前を付ける' });
const beatQuestStoryLastLabel = (id) => { const g = /_ep(\d+)_gift$/.exec(String(id || '')); if (g && typeof beatQuestGiftWindowOn === 'function' && beatQuestGiftWindowOn(Number(g[1]))) return '次へ'; /* すぐ後に武器の窓が出る */ const k = /_([a-z0-9]+)$/.exec(String(id || '')); return (k && Object.hasOwn(BEAT_QUEST_STORY_LAST_LABEL, k[1]) && BEAT_QUEST_STORY_LAST_LABEL[k[1]]) || '閉じる'; };
// 押した時、まだ動いている演出(立ち絵の出入り・幕・場面の替わり・配役の並び)を最後の形まで進める。進めた物があれば true(その押しでは次の行へ行かない)
//   残りがわずか(BEAT_QUEST_STORY_SOON)なら、待たずに次の行へ。ずっと続く動き(ゆらぎなど)は触らない
const BEAT_QUEST_STORY_SOON = 250;
const beatQuestStoryHurry = () => {
  const root = typeof document !== 'undefined' ? document.querySelector('[data-event-story]') : null; if (!root || typeof root.getAnimations !== 'function') return false;
  let list = []; try { list = root.getAnimations({ subtree: true }); } catch (_) { return false; }
  const left = (a) => { try { const t = a.effect.getComputedTiming(); return a.playState === 'running' && Number.isFinite(t.endTime) ? t.endTime - (Number(a.currentTime) || 0) : 0; } catch (_) { return 0; } };
  const run = list.filter((a) => left(a) > 0); if (!run.some((a) => left(a) > BEAT_QUEST_STORY_SOON)) return false;
  run.forEach((a) => { try { a.finish(); } catch (_) { /* 終わりの無い動きは残す */ } });
  return true;
};
// 横の狭い画面(幅664より下)では、台詞の窓を細くして、両わきに立つ人の場所を空ける(窓の「スキップ」「次へ」と顔の札に、立ち絵が重なっていた)。広い画面の窓は 28rem のまま
const BEAT_QUEST_STORY_SW_CSS = '[data-event-story]{--bq-sw:min(28rem,max(20rem,calc(var(--mh-vw,100vw) - 216px)))}[data-event-story] [data-story-sheet][data-story-sheet]{max-width:var(--bq-sw)}@media (orientation:landscape) and (max-width:640px){[data-event-story] [data-story-sheet] [data-story-speaker]>span:first-child,[data-event-story] [data-story-sheet] [data-assistant-face]{width:68px!important;height:68px!important}[data-event-story] [data-story-sheet] [data-story-line-box]>span:last-child{font-size:13px!important;line-height:1.45!important}[data-event-story] [data-story-sheet] [data-story-title-line]{display:none}[data-event-story] [data-story-figures][data-story-figure-side][data-story-figure-side][data-story-figure-side][data-story-figure-side]{width:calc((var(--mh-vw,100vw) - var(--bq-sw)) / 2 - 12px)}[data-event-story]:not([data-bq-story-fit]) [data-story-figures]:not([data-story-figure-side]):not([data-story-monsters="3"]){top:auto!important;bottom:10px!important;height:190px!important;align-items:flex-end!important}[data-event-story]:not([data-bq-story-fit]) [data-story-figures]:not([data-story-figure-side]):not([data-story-monsters="3"]) [data-story-monster]{height:180px!important;width:100px!important}[data-event-story]:not([data-bq-story-fit]) [data-story-figures]:not([data-story-figure-side]):not([data-story-monsters="3"]) [data-story-monster] img{object-position:50% 100%}}' /* 回想(第0章)は、窓の両わきに足をそろえて立つ(小さい絵が左上に浮いていた) */;
const BeatQuestStoryStand = (p) => { const wide = useBeatQuestWideView(); return <>{wide ? <ViewCss>{BEAT_QUEST_STORY_SW_CSS}</ViewCss> : null}<BeatQuestStoryStandBody {...p} /></>; };
const BeatQuestStoryStandBody = ({ script, step, onEnd }) => {
  const wide = useBeatQuestWideView(); // 横画面(縦横ボタンで回した横も)
  const line = script[step] || {}, ids = beatQuestStandAt(script, step), said = (id) => { for (let i = step; i >= 0; i--) if (script[i] && storyBaseWho(script[i].who) === id) return script[i]; return {}; };
  if (beatQuestBigOf(line) && ids.length) return <><ViewCss>{BEAT_QUEST_STAND_CSS}</ViewCss><BeatQuestStoryBig key={`big${step}`} script={script} step={step} ids={ids} onEnd={onEnd} /></>; // 画面いっぱいの見せ場(39-beat-quest-story-big.jsx)
  const roll = Array.isArray(line.roll) ? line.roll : null; const sheet = script[step - 1] && script[step - 1].big ? <ViewCss>{BEAT_QUEST_SHEET_BACK_CSS}</ViewCss> : null; if (!ids.length && !line.cut && !roll && !line.act) return sheet; // だれも立たない行でも、窓は戻す
  const hops = beatQuestHopsOf(line), act = beatQuestActOf(line) || {}; // 跳ねる順と動き(39-beat-quest-story-act.jsx)
  return (<>
    <ViewCss>{BEAT_QUEST_STAND_CSS}</ViewCss>{sheet}
    {ids.length ? <div data-bq-stand={ids.length} data-wide={wide ? '' : undefined} data-mons={ids.every((id) => /^(mon|foe):/.test(id)) ? '' : undefined} data-joy={line.joy ? '' : undefined} aria-hidden="true">{ids.map((id) => { if (id.startsWith('foe:')) { const f = beatQuestStandFoe(id); return f ? <span key={id} className={`mon foe${f.tint ? ` ${f.tint}` : ''}`}><img src={f.src} alt="" draggable={false} /></span> : null; } if (id.startsWith('mon:')) { const sp = id.slice(4), m = (BEAT_QUEST_STORE.get().party.members || []).find((x) => !x.from && x.sp === sp) || { sp }, hop = hops.indexOf(sp), move = act.sp === sp ? act.kind : ''; return <span key={hop >= 0 || move ? `${id}${line.two ? step - 1 : step}` : id} className="mon" data-hop={hop >= 0 ? '' : undefined} data-dash={move === 'dash' ? '' : undefined} data-back={move === 'back' ? '' : undefined} style={hop >= 0 ? { '--hop': hop } : undefined}><BeatQuestBody m={m} size={360} className="art" /></span>; } const a = BEAT_QUEST_STAND_ART[id], now = storyBaseWho(line.who) === id, last = said(id); return <span key={id} className={`${a.side}${now ? ' now' : line.who ? ' off' : ''}`}><img src={a.src(last.e || 'normal', beatQuestStandWear(last.who))} alt="" draggable={false} />{a.bell ? <i className="bell" /> : null}{a.beard ? <svg className="beard" viewBox="0 0 100 60" aria-hidden="true"><path d="M50 14C42 2 20 2 4 20c14-4 20 2 24 8 2 16 12 28 22 30 10-2 20-14 22-30 4-6 10-12 24-8C80 2 58 2 50 14Z" fill="#fffdf4" stroke="#8c7a62" strokeWidth="2.5" strokeLinejoin="round" /><path d="M50 14v10M38 30c2 8 5 14 9 19M62 30c-2 8-5 14-9 19" fill="none" stroke="#c9bda6" strokeWidth="2" strokeLinecap="round" /></svg> : null}</span>; })}</div> : null}
    {hops.length || act.kind ? <ViewCss>{BEAT_QUEST_ACT_CSS}</ViewCss> : null}<BeatQuestStoryAct script={script} step={step} wide={wide} />
    {roll ? <BeatQuestCastRoll roll={roll} wide={wide} /> : null}
    {line.cut === 'slide' ? <i key={`cut${step}`} data-bq-cut aria-hidden="true" /> : null}
  </>);
};
// 地図の札の「回想を読む」: 第0章を持つ話(1・6・9話)を終えた後だけ出す。読むだけで、進み具合には触れない。第1話の札には、旅の絵を見返す「始まりを見る」を並べる(札の高さは変えない)
const BeatQuestMapPrologue = ({ p, no }) => { const id = `bq_ch1_ep${no}_prologue`; return p && p.cleared.includes(no) && beatQuestPrologueNo(id) ? beatQuestPrologueRow(no, <PlateButton thin data-beat-quest-map-prologue onClick={() => beatQuestPlayStory(id, null)}>回想を読む</PlateButton>) : null; };
const beatQuestPrologueRow = (no, read) => (no === 1 && typeof beatQuestTripAgain === 'function' ? <div className="mhbq-story-actions">{read}<PlateButton thin data-beat-quest-trip-again onClick={() => beatQuestTripAgain()}>始まりを見る</PlateButton></div> : read);
// 大きい見せ場の次の行で、会話の窓を下から戻す。お話共通の「1.6秒かけて動く」(70-bootstrap.jsx)と同じ強さだと、後から置かれた方が勝って遅くなるので、強くしておく
const BEAT_QUEST_SHEET_BACK_CSS = '[data-event-story] [data-story-sheet][data-story-sheet]{transition:transform .28s ease-out}';
const BEAT_QUEST_STAND_CSS = `
[data-bq-stand]{position:absolute;z-index:2;left:0;right:0;top:calc(var(--mh-sa-top,0px) + 92px);bottom:calc(var(--story-sheet-h,50vh) - 3px);overflow:hidden;pointer-events:none}
[data-bq-stand] span{position:absolute;bottom:0;transition:filter .25s,transform .25s;transform-origin:50% 100%;animation:bqStandIn .4s ease-out both}
[data-bq-stand] span img{display:block;width:100%;height:auto;filter:drop-shadow(0 3px 10px #2a140a80)}
[data-bq-stand] .r{right:-5%;width:min(74%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .62))}
[data-bq-stand="1"] .r{right:0;left:0;margin:0 auto}
[data-bq-stand] .l{left:-1%;width:min(50%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .44));bottom:-11%;z-index:1}
[data-bq-stand] .mon{right:6%;width:min(48%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .46));bottom:3%}[data-bq-stand] .mon>*{display:block;width:100%!important;height:auto!important;aspect-ratio:1;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 5px 5px #0006)}
[data-bq-stand] .mon>*{translate:none!important}
[data-bq-stand][data-mons]{display:flex;justify-content:center;align-items:flex-end;gap:2%;padding:0 3%}[data-bq-stand][data-mons] .mon{position:relative;right:auto;flex:0 1 min(58%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .6));width:auto;min-width:0}
[data-bq-stand] .foe img{max-height:calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .66)}[data-bq-stand] .gold img{filter:sepia(1) saturate(3.4) hue-rotate(-8deg) brightness(1.12) drop-shadow(0 0 10px #ffe08a)!important}
[data-bq-stand] .g{right:3%;width:min(46%,calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .44));bottom:-6%}[data-bq-stand] .g img{max-height:calc((var(--mh-vh) - var(--story-sheet-h,50vh)) * .82);object-fit:contain;object-position:50% 100%}[data-bq-stand="1"] .g{left:0;right:0;margin:0 auto}
[data-bq-stand] .bell{position:absolute;left:50%;top:41%;width:13%;aspect-ratio:1;translate:-50% 0;border-radius:50% 50% 46% 46%;background:radial-gradient(circle at 38% 30%,#fff3b8,#f3c13a 45%,#a8741a);box-shadow:0 0 0 2px #6d4611,0 -5px 0 -1px #c23b3b}
[data-bq-stand] .beard{position:absolute;left:50%;top:31%;width:34%;translate:-50% 0}
[data-bq-stand] .off{filter:brightness(.72)}[data-bq-stand] .now{transform:scale(1.025)}
[data-event-story]:has([data-bq-stand],[data-bq-roll],[data-bq-act]) [data-story-banner]:not([data-story-banner-big]){top:calc(var(--mh-sa-top,0px) + var(--bq-ban,64px))!important;translate:0 max(0px,calc(50% - 38px))}
[data-bq-cut]{position:absolute;z-index:6;inset:0 -40%;pointer-events:none;background:linear-gradient(96deg,transparent 0,#20130a 12% 88%,transparent);transform:translateX(130%);animation:bqStandCut .62s cubic-bezier(.5,.05,.4,1) both}
[data-bq-roll]{position:absolute;z-index:2;left:50%;top:calc(var(--mh-sa-top,0px) + 112px + (var(--mh-vh) - var(--story-sheet-h,50vh) - 112px)/2);transform:translate(-50%,-50%);width:min(calc(100% - 32px),372px);display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px;border:3px solid #a8853f;border-radius:12px;background:#0d1020f2;box-shadow:0 6px 0 #3a2a12,0 0 0 3px #1c140a}
[data-bq-roll]>div{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:0;padding:10px 4px 8px;border-radius:8px;background:#1d2440;animation:bqRollIn .38s calc(.25s + var(--i)*1.05s) cubic-bezier(.2,.8,.3,1.2) both}
[data-bq-roll] p{margin:0;text-align:center;color:#fff}[data-bq-roll] b{display:block;font-size:16px;font-weight:900;line-height:1.3}[data-bq-roll] small{display:block;font-size:11px;font-weight:700;line-height:1.35;color:#ffd98a;word-break:keep-all}
@keyframes bqRollIn{from{opacity:0;transform:translateX(38px) scale(.9)}}
@media (max-height:640px) and (orientation:portrait){[data-bq-stand] .l{bottom:-52%}[data-bq-roll]{top:calc(var(--mh-sa-top,0px) + 100px + (var(--mh-vh) - var(--story-sheet-h,50vh) - 100px)/2);padding:5px;gap:4px}[data-bq-roll]>div{flex-direction:row;padding:6px;gap:6px}[data-bq-roll]>div>:first-child{transform:scale(.72);margin:-8px}[data-bq-roll] p{text-align:left;min-width:0}[data-bq-roll] small{font-size:10px}}
[data-bq-roll][data-wide]{left:0;right:0;top:auto;bottom:12px;transform:none;width:auto;padding:0;border:0;background:none;box-shadow:none;grid-template-columns:minmax(0,1fr) minmax(0,1fr);column-gap:calc(var(--bq-sw,28rem) + 12px);margin:0 8px}[data-bq-roll][data-wide]>div{border:2px solid #a8853f}
@keyframes bqStandIn{from{opacity:0}}
[data-bq-stand][data-joy] .mon{animation:bqJoy .8s cubic-bezier(.2,.9,.3,1.15) both}[data-bq-stand][data-joy] .mon::before{content:"";position:absolute;z-index:-1;inset:-22%;background:repeating-conic-gradient(#ffe9a0 0 9deg,#ffe9a000 9deg 22.5deg);-webkit-mask:radial-gradient(circle,#000 18%,#0009 38%,#0000 68%);mask:radial-gradient(circle,#000 18%,#0009 38%,#0000 68%);animation:bqJoyTurn 14s linear infinite}
@keyframes bqJoy{0%{opacity:0;transform:scale(.55) translateY(-14%)}45%{opacity:1;transform:scale(.86) translateY(0)}65%{transform:scale(.9) translateY(-9%)}100%{transform:none}}@keyframes bqJoyTurn{to{transform:rotate(1turn)}}
@keyframes bqStandCut{from{transform:translateX(-20%)}to{transform:translateX(130%)}}
[data-bq-stand][data-wide]{top:calc(var(--mh-sa-top,0px) + 8px);bottom:0}[data-bq-stand][data-wide] .r,[data-bq-stand="1"][data-wide] .r{left:auto;right:0;margin:0;width:max(100px,calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2))}[data-bq-stand][data-wide] .l{left:0;width:max(98px,calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2 - 10px));top:auto;bottom:0}[data-bq-stand][data-wide] .foe img{max-height:calc(var(--mh-vh) * .62)}[data-bq-stand][data-wide] .g,[data-bq-stand="1"][data-wide] .g{left:auto;right:6px;margin:0;bottom:0;width:max(104px,calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2 - 14px))}[data-bq-stand][data-wide] .g img{max-height:calc(var(--mh-vh) * .9)}[data-bq-stand][data-wide] .mon{right:14px;bottom:2%;width:max(96px,calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2 - 30px))}[data-bq-stand][data-wide][data-mons]{justify-content:space-between;gap:0;padding:0 14px}[data-bq-stand="1"][data-wide][data-mons]{justify-content:flex-end}[data-bq-stand][data-wide][data-mons] .mon{right:auto;flex:none;width:max(96px,calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2 - 30px))}[data-bq-stand][data-wide] .l img{max-height:calc(var(--mh-vh) * .93);object-fit:contain;object-position:50% 100%}
/* 横で3体: 左に1体・右に2体を、同じ地面の高さに並べる(窓の横の空き --side の中に収める) */
[data-bq-stand="3"][data-wide][data-mons]{--side:calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2)}[data-bq-stand="3"][data-wide][data-mons] .mon{position:absolute;left:auto;right:calc(var(--side) * -.02);bottom:2%;width:calc(var(--side) * .66)}[data-bq-stand="3"][data-wide][data-mons] .mon:nth-child(1){right:auto;left:calc(var(--side) * .13);width:calc(var(--side) * .74)}[data-bq-stand="3"][data-wide][data-mons] .mon:nth-child(2){right:calc(var(--side) * .4)}
[data-bq-stand="1"][data-wide][data-mons][data-joy]{bottom:calc(var(--story-sheet-h,100px) - 3px);justify-content:center}[data-bq-stand="1"][data-wide][data-mons][data-joy] .mon{bottom:0;width:calc((var(--mh-vh) - var(--story-sheet-h,100px)) * .64)}
@media(prefers-reduced-motion:reduce){[data-bq-stand][data-joy] .mon::before{animation:none}[data-bq-stand] span,[data-bq-roll]>div{animation:none;transition:none}[data-bq-cut]{display:none}}
`;

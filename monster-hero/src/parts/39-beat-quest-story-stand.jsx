// ビートクエストのお話で、人物を場面に立たせる層と、横へ流れる切り替え(社長 r1223-255 の仕上げ)。60-app.jsx のお話の画面から1行で呼ぶ。見た目だけ。
//   台本の行の stand:['mua','npc_king'] … その行から、場面(bg)が替わるか次の stand まで立つ([] で居なくなる)。話している人が明るく、ほかは少し沈む
//     'mon:Tiger' … モンスター(種族)/ 'mon:pick'・'mon:j1'・'mon:j2' … 相棒と仲間(付けた色と装備のまま・39-beat-quest-outfit.jsx)/ 'mon:rest' … 中庭に残った子(12/27)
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
  sorashido: { src: (e) => assistantFullBodyImageOf('sorashido', e) },
  npc_inn: { src: () => assistantById('npc_inn').image },
  npc_net: { src: () => assistantById('npc_net').image },
  npc_minion: { src: () => 'images/monsters/bq-blackband-member.png' },
  npc_mia: { src: () => 'images/monster-body-s/Mia.webp' },
  // 第3章: 箱をのぞくチェレ(第27話・箱ごと1枚)・鈴を抱くチェレ(第28話)/ 第28話の回想に立つ、小さいころのみゅあともちまる(第0章と同じ絵)
  chere_peek: { src: () => 'images/story-guests/bq3_chere_peek.webp' }, chere_bell: { src: () => 'images/story-guests/bq3_chere_bell.webp' },
  bq0_young_mua: { src: () => 'images/story-guests/bq0_young_mua.webp' }, bq0_mochimaru: { src: () => 'images/monsters/mocchi.png' },
  port_keeper: { src: () => BEAT_QUEST_STORY_ART[12] },
  port_hauler: { src: () => BEAT_QUEST_STORY_ART[13] },
  port_flower: { src: () => BEAT_QUEST_STORY_ART[14] },
  port_sleeper: { src: () => BEAT_QUEST_STORY_ART[16] },
  port_harp: { src: () => 'images/monsters/bq-tsukumo-harp.png' },
  port_gate: { src: () => BEAT_QUEST_STORY_ART[18] },
  port_whale: { src: () => BEAT_QUEST_STORY_ART[20] },
  port_shadow: { src: () => BEAT_QUEST_STORY_ART[20] },
  port_knot: { src: () => BEAT_QUEST_STORY_ART[20] },
});
//   台本の行の roll:[[助手の id, 役], …] … ゲーム画面の枠の中に、絵・名前・役が1人ずつ順に映る(押せば待たずに次の行へ)
const BeatQuestCastRoll = ({ roll, wide }) => <div data-bq-roll data-wide={wide ? '' : undefined}>{roll.map(([id, role], i) => { const w = assistantById(id); return w ? <div key={id} style={{ '--i': i }}><AssistantFace who={w} size={56} accent={w.accent} expression="happy" /><p><b>{w.name}</b><small>{role}</small></p></div> : null; })}</div>;
// 島の相手(39-beat-quest-island-story.jsx)も同じ立ち方で引く
const beatQuestStandArt = (id) => (Object.prototype.hasOwnProperty.call(BEAT_QUEST_STAND_ART, id) ? BEAT_QUEST_STAND_ART[id] : typeof BEAT_QUEST_ISLAND_CAST === 'object' && Object.prototype.hasOwnProperty.call(BEAT_QUEST_ISLAND_CAST, id) ? BEAT_QUEST_ISLAND_CAST[id] : null);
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
// 立ち絵の顔(第1章から同じ)。地の文のページは、次に話す人ならその顔を先に出す(前の台詞の顔が残ると、地の文と食い違う)。返すのは { e 顔, who 話し手(服を読む) }
//   台本の行の mood:{ 人: 顔 } … 地の文のページと、聞いている間の顔。その人が次に話すか、場面(bg)が替わるまで続く
//   台本の行の pose:{ 人: 顔 } … 話す人の立ち絵だけを、顔の札と違う絵にする(みゅあの happy は両手を上げて跳ぶ絵なので、静かな場面では使わない)
//   stop … 場面が替わったら、前の場面の顔を引き継がない(第2章から)
const beatQuestStandSaid = (script, step, id, stop = false) => {
  const me = (l) => !!l && storyBaseWho(l.who) === id, line = script[step] || {}, next = line.band && script[step + 1]?.two ? script[step + 1] : null;
  let row = me(next) ? next : null, e = (line.band && line.mood?.[id]) || '', moved = false;
  for (let i = step; i >= 0 && !row; i--) {
    const l = script[i]; if (me(l)) { row = l; break; }
    if (!e && !moved && l?.mood?.[id]) e = l.mood[id];
    if (l?.bg) { if (stop) break; moved = true; }
  }
  return { e: e || row?.pose?.[id] || row?.e || 'normal', who: row?.who || '' };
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
// 港の合図。灯台で見た白い手袋が、最後のひれの合図と同じ間で大きく2度動いて休む。
const BeatQuestPortCue = ({ cue, wide, distant, loan, reply }) => (
  <div data-bq-port-cue={cue} data-wide={wide ? '' : undefined} data-distant={distant ? '' : undefined} data-loan={loan ? '' : undefined} data-reply={reply ? '' : undefined} aria-hidden="true">
    {cue === 'glove' ? <svg viewBox="0 0 64 72" width="64" height="72" fill="#fffef4" stroke="#565686" strokeWidth="2.6" strokeLinejoin="round">
      <path d="M19 57C17 46 5 39 5 31C6 26 11 26 16 31L20 35L13 14C11 6 19 4 22 12L27 25L25 8C24 1 33 1 34 8L36 24L39 11C41 4 49 7 48 14L45 29L50 20C54 14 61 18 58 25C55 34 50 49 43 57Z"/>
      <rect x="16" y="55" width="31" height="12" rx="5"/>
    </svg> : null}
    {cue === 'bow' ? <svg viewBox="0 0 214 48" width="214" height="48" strokeLinecap="round" strokeLinejoin="round">
      <path d="M28 36L202 20" fill="none" stroke="#493624" strokeWidth="6"/>
      <path d="M28 36L202 20" fill="none" stroke="#fff3ce" strokeWidth="3"/>
      <path d="M11 25Q117 18 203 5L205 20L199 21L195 13Q106 25 11 31Z" fill="#b16838" stroke="#412430" strokeWidth="2"/>
      <path d="M18 26L46 24L45 36L20 39Z" fill="#231e38" stroke="#d3a358" strokeWidth="2"/>
      <circle cx="30" cy="32" r="2.5" fill="#ffe099"/>
    </svg> : null}
  </div>
);
const BeatQuestPortStand = ({ script, step, port = false, island = false }) => {
  const wide = useBeatQuestWideView(); // 横画面(縦横ボタンで回した横も)
  const line = script[step] || {}, cue = port && line.portFx, isle = island && line.islandFx, foe = island && line.islandArt ? 'island' + line.islandArt : line.portArt;
  const ids = port && (line.weaponArt || (line.memory && !island) || line.bandBig) ? [] : beatQuestStandAt(script, step);
  // 第19話。立ち絵を引き継ぐ間は糸も残す。勝利後は最初の地の文の間に足、弓の順で外す。
  let threads = null;
  if (port && ids.includes('npc_minion')) {
    for (let i = step; i >= 0; i--) {
      const row = script[i];
      if (row?.portFx === 'binding' || (i === step && row?.portFx === 'loosen')) threads = row.portFx;
      if (threads || row?.stand || row?.bg) break;
    }
  }
  // portArt はその行で指をさす相手。戦う時の原画を見せ、台詞と顔は話している人のままにする。
  if (port && ids.length === 1 && beatQuestStandArt(foe)) ids.push(foe);
  const mood = (id) => beatQuestStandSaid(script, step, id, port).e;
  const roll = Array.isArray(line.roll) ? line.roll : null; const tint = island ? beatQuestIslandTint(script, step) : ''; if (!ids.length && !line.cut && !roll && !cue && !isle && !tint) return null;
  return (<>
    <ViewCss>{BEAT_QUEST_STAND_CSS}</ViewCss>
    {port ? <ViewCss>{BEAT_QUEST_PORT_CSS}</ViewCss> : null}
    {island ? <ViewCss>{BEAT_QUEST_ISLAND_STORY_CSS}</ViewCss> : null}
    {tint ? <i key={tint} data-bq-island-tint={tint} aria-hidden="true" /> : null}
    {ids.length ? <div data-bq-stand={ids.length} data-bq-tint={tint || undefined} data-bq-port={port ? '' : undefined} data-wide={wide ? '' : undefined} aria-hidden="true">{ids.map((id, i) => {
      const mob = id.startsWith('foe:') ? beatQuestStandFoe(id) : null, a = mob ? { src: () => mob.src } : beatQuestStandArt(id), now = line.who === id; if (!a) return null; // foe: … 道中の相手
      const side = port ? (i === 1 || (ids.length === 1 && id === 'npc_mia') ? 'r' : 'l') : a.side;
      return <span key={id} data-cast={port ? id : undefined} className={`${side}${now ? ' now' : line.who && id !== foe && !mob ? ' off' : ''}`}>
        <img src={a.src(mood(id))} alt="" draggable={false} />
        {id === 'npc_minion' && threads && typeof BeatQuestPortThreads === 'function' ? <svg key={threads} data-bq-port-cue={threads} viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet"><BeatQuestPortThreads /></svg> : null}
        {id === 'port_knot' && typeof BeatQuestPortKnot === 'function' ? <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMax meet"><circle cx={BEAT_QUEST_PORT_TIE.at[0]} cy={BEAT_QUEST_PORT_TIE.at[1]} r="104" fill="#ffb4d544" /><BeatQuestPortKnot /></svg> : null}
      </span>;
    })}</div> : null}
    {cue && !threads ? <BeatQuestPortCue key={cue === 'night' ? 'night' : step} cue={cue} wide={wide}
      distant={cue === 'glove' && script.some((row) => row.bg === 'bq2_fog_bridge')}
      loan={cue === 'glove' && line.band} reply={cue === 'glove' && script[step - 1]?.portFx === 'glove'} /> : null}
    {isle ? <BeatQuestIslandCue key={beatQuestIslandCueFrom(script, step)} cue={isle} big={line.islandBig} wide={wide} band={line.band} solo={ids.length === 1} live /> : null}
    {roll ? <BeatQuestCastRoll roll={roll} wide={wide} /> : null}
    {line.cut === 'slide' ? <i key={`cut${step}`} data-bq-cut aria-hidden="true" /> : null}
  </>);
};
// 横の狭い画面(幅664より下)では、台詞の窓を細くして、両わきに立つ人の場所を空ける(窓の「スキップ」「次へ」と顔の札に、立ち絵が重なっていた)。広い画面の窓は 28rem のまま
const BEAT_QUEST_STORY_SW_CSS = '[data-event-story]{--bq-sw:min(28rem,max(20rem,calc(var(--mh-vw,100vw) - 216px)))}[data-event-story] [data-story-sheet][data-story-sheet]{max-width:var(--bq-sw)}@media (orientation:landscape) and (max-width:640px){[data-event-story] [data-story-sheet] [data-story-speaker]>span:first-child,[data-event-story] [data-story-sheet] [data-assistant-face]{width:68px!important;height:68px!important}[data-event-story] [data-story-sheet] [data-story-line-box]>span:last-child{font-size:13px!important;line-height:1.45!important}[data-event-story] [data-story-sheet] [data-story-title-line]{display:none}[data-event-story] [data-story-figures][data-story-figure-side][data-story-figure-side][data-story-figure-side][data-story-figure-side]{width:calc((var(--mh-vw,100vw) - var(--bq-sw)) / 2 - 12px)}[data-event-story]:not([data-bq-story-fit]) [data-story-figures]:not([data-story-figure-side]):not([data-story-monsters="3"]){top:auto!important;bottom:10px!important;height:190px!important;align-items:flex-end!important}[data-event-story]:not([data-bq-story-fit]) [data-story-figures]:not([data-story-figure-side]):not([data-story-monsters="3"]) [data-story-monster]{height:180px!important;width:100px!important}[data-event-story]:not([data-bq-story-fit]) [data-story-figures]:not([data-story-figure-side]):not([data-story-monsters="3"]) [data-story-monster] img{object-position:50% 100%}}' /* 回想(第0章)は、窓の両わきに足をそろえて立つ(小さい絵が左上に浮いていた) */;
const BeatQuestStoryStand = (p) => { const wide = useBeatQuestWideView(); return <>{wide ? <ViewCss>{BEAT_QUEST_STORY_SW_CSS}</ViewCss> : null}{p.port ? <BeatQuestPortStand {...p} /> : <BeatQuestStoryStandBody {...p} />}</>; };
const BeatQuestStoryStandBody = ({ script, step, onEnd }) => {
  const wide = useBeatQuestWideView(); // 横画面(縦横ボタンで回した横も)
  const line = script[step] || {}, ids = beatQuestStandAt(script, step), said = (id) => beatQuestStandSaid(script, step, id);
  if (beatQuestBigOf(line) && ids.length) return <><ViewCss>{BEAT_QUEST_STAND_CSS}</ViewCss><BeatQuestStoryBig key={`big${step}`} script={script} step={step} ids={ids} onEnd={onEnd} /></>; // 画面いっぱいの見せ場(39-beat-quest-story-big.jsx)
  const roll = Array.isArray(line.roll) ? line.roll : null; const sheet = script[step - 1] && script[step - 1].big ? <ViewCss>{BEAT_QUEST_SHEET_BACK_CSS}</ViewCss> : null; if (!ids.length && !line.cut && !roll && !line.act) return sheet; // だれも立たない行でも、窓は戻す
  const hops = beatQuestHopsOf(line), act = beatQuestActOf(line) || {}; // 跳ねる順と動き(39-beat-quest-story-act.jsx)
  return (<>
    <ViewCss>{BEAT_QUEST_STAND_CSS}</ViewCss>{sheet}
    {ids.length ? <div data-bq-room="tier" data-bq-stand={ids.length} data-wide={wide ? '' : undefined} data-mons={ids.every((id) => /^(mon|foe):/.test(id)) ? '' : undefined} data-joy={line.joy ? '' : undefined} aria-hidden="true">{ids.map((id) => { if (id.startsWith('foe:')) { const f = beatQuestStandFoe(id); return f ? <span key={id} className={`mon foe${f.tint ? ` ${f.tint}` : ''}`}><img src={f.src} alt="" draggable={false} /></span> : null; } if (id.startsWith('mon:')) { const sp = id.slice(4), m = beatQuestCastMon(sp), hop = hops.indexOf(sp), move = act.sp === sp ? act.kind : ''; return <span key={hop >= 0 || move ? `${id}${line.two ? step - 1 : step}` : id} className="mon" data-hop={hop >= 0 ? '' : undefined} data-dash={move === 'dash' ? '' : undefined} data-back={move === 'back' ? '' : undefined} style={hop >= 0 ? { '--hop': hop } : undefined}><BeatQuestBody m={m} className="art" /></span>; } const a = BEAT_QUEST_STAND_ART[id], now = storyBaseWho(line.who) === id, last = said(id); return <span key={id} className={`${a.side}${now ? ' now' : line.who ? ' off' : ''}`}><img src={a.src(last.e || 'normal', beatQuestStandWear(last.who))} alt="" draggable={false} />{a.bell ? <i className="bell" /> : null}{a.beard ? <svg className="beard" viewBox="0 0 100 60" aria-hidden="true"><path d="M50 14C42 2 20 2 4 20c14-4 20 2 24 8 2 16 12 28 22 30 10-2 20-14 22-30 4-6 10-12 24-8C80 2 58 2 50 14Z" fill="#fffdf4" stroke="#8c7a62" strokeWidth="2.5" strokeLinejoin="round" /><path d="M50 14v10M38 30c2 8 5 14 9 19M62 30c-2 8-5 14-9 19" fill="none" stroke="#c9bda6" strokeWidth="2" strokeLinecap="round" /></svg> : null}</span>; })}</div> : null}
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
/* 横で3体: 左に1体・右に2体。窓の横の空き --side は狭いけれど縦に長いので、右は手前と奥の2段にして、大きいまま重ねない。奥は入口と同じ87%・足もとに影(浮いて見えないように) */
[data-bq-stand="3"][data-wide][data-mons]{--side:calc((var(--mh-vw,100vw) - var(--bq-sw,28rem)) / 2);--s:min(calc(var(--side) * .69),calc(var(--mh-vh) * .36))}[data-bq-stand="3"][data-wide][data-mons] .mon{position:absolute;left:auto;right:calc(var(--side) * .37 - var(--s) / 2);bottom:2%;width:var(--s)}[data-bq-stand="3"][data-wide][data-mons] .mon:nth-child(1){right:auto;left:calc((var(--side) - var(--s)) / 2)}[data-bq-stand="3"][data-wide][data-mons] .mon:nth-child(2){right:calc(var(--side) * .6 - var(--s) * .45);bottom:calc(var(--mh-vh) * .378);width:calc(var(--s) * .87)}[data-bq-stand="3"][data-wide][data-mons] .mon::before{content:"";position:absolute;left:8%;right:8%;bottom:-6%;height:15%;border-radius:50%;background:radial-gradient(closest-side,#140c06d9,#140c06b0 50%,#140c0600)}
[data-bq-stand="1"][data-wide][data-mons][data-joy]{bottom:calc(var(--story-sheet-h,100px) - 3px);justify-content:center}[data-bq-stand="1"][data-wide][data-mons][data-joy] .mon{bottom:0;width:calc((var(--mh-vh) - var(--story-sheet-h,100px)) * .64)}
@media(prefers-reduced-motion:reduce){[data-bq-stand][data-joy] .mon::before{animation:none}[data-bq-stand] span,[data-bq-roll]>div{animation:none;transition:none}[data-bq-cut]{display:none}}
`;
// 桟橋の霧は枠の内側いっぱい。題字の下から地の文を置き、横ではその下に合図の場所を残す。
const BEAT_QUEST_PORT_CSS = `
[data-event-story^="bq_ch2_ep"] [data-story-speaker="issa"] [data-assistant-face] img{object-fit:cover!important;object-position:50% 0!important}
[data-event-story]:has([data-bq-port],[data-bq-port-cue="pearl"],[data-bq-port-cue][data-loan]) [data-story-banner]:not([data-story-banner-big]){top:calc(var(--mh-sa-top,0px) + 31px)!important;translate:0 50%}
/* ワトソンくんの言葉は上段。実測した吹き出しの下端から地の文と人物を並べる。 */
:is([data-event-story^="bq_ch2_ep"],[data-event-story^="bq_ch3_ep"])[data-story-has-stage]:has([data-bq-port]) [data-story-banner]:not([data-story-banner-big]){top:calc(var(--story-stage-bottom,136px) + 14px)!important;translate:0 50%}
:is([data-event-story^="bq_ch2_ep"],[data-event-story^="bq_ch3_ep"])[data-story-has-stage]:has([data-story-banner]) [data-bq-stand][data-bq-port]:not([data-wide]){top:calc(var(--story-stage-bottom,136px) + 148px)}
[data-event-story]:has([data-bq-port-cue="bow"]) [data-story-speaker="npc_minion"] [data-assistant-face] img{transform:scale(2.05);transform-origin:59% 39%}
[data-bq-port-cue="bow"]{display:grid;place-items:center;background:radial-gradient(ellipse at center,#ffeacc98,transparent 51%)}
[data-bq-stand][data-bq-port] span{width:50%;height:96%;bottom:0}
[data-bq-stand][data-bq-port] .l{left:0}
/* 第27話: 屋根より高い金の箱。箱ごとのチェレを、人の後ろに大きく */
[data-bq-stand][data-bq-port] [data-cast="chere_peek"]{z-index:0}
[data-bq-stand][data-bq-port] [data-cast="chere_peek"] img{transform:scale(1.85);transform-origin:76% 92%}
[data-bq-stand][data-bq-port] .r{right:0;left:auto;margin:0}
[data-bq-stand][data-bq-port] span img{width:100%;height:100%;object-fit:contain;object-position:50% 100%}
/* 門の向こうで最初に見えるのは天井の影。広間の床から離して、ひれの輪郭だけを見せる。 */
[data-bq-stand][data-bq-port] [data-cast="port_shadow"] img{filter:brightness(0);opacity:.5;object-position:center top;rotate:-12deg}
[data-bq-stand][data-bq-port]:not([data-wide]):has([data-cast="port_shadow"]){overflow:visible}
[data-bq-stand][data-bq-port]:not([data-wide]) [data-cast="port_shadow"]{top:-22px;bottom:auto;height:min(50vw,72%)}
[data-bq-port] [data-cast="port_knot"] svg,[data-bq-port] [data-bq-port-cue="binding"],[data-bq-port] [data-bq-port-cue="loosen"]{position:absolute;inset:0;width:100%;height:100%}
[data-bq-port-cue="loosen"] [data-port-thread]{stroke-dasharray:1.04 1.04;animation:bqPortLoosen .92s .52s ease-in-out both}
[data-bq-port-cue="loosen"] [data-port-thread="bow"]{animation-delay:1.6s}
@keyframes bqPortLoosen{0%{stroke-dashoffset:0}24%{transform:translate(-9px,-9px)}72%{opacity:1}100%{stroke-dashoffset:-1.04;transform:translate(82px,32px);opacity:0}}
@media(prefers-reduced-motion:reduce){[data-bq-port-cue="loosen"]{display:none}}
[data-bq-stand][data-bq-port][data-wide] span{width:max(0px,calc((100% - 28rem) / 2));height:94%;bottom:2%}
[data-bq-stand][data-bq-port][data-wide] .l img{max-height:100%}
[data-bq-stand][data-bq-port][data-wide] [data-cast="chere_peek"] img{transform:scale(1.5);transform-origin:50% 92%}
[data-bq-stand][data-bq-port]:not([data-wide]){top:calc(var(--mh-sa-top,0px) + 16px)}
[data-event-story]:has([data-story-banner],[data-story-stage]) [data-bq-stand][data-bq-port]:not([data-wide]){top:calc(var(--mh-sa-top,0px) + 158px)}
[data-bq-port-cue]{pointer-events:none;position:absolute;z-index:1;inset:var(--mh-sa-top,0px) 0 var(--story-sheet-h,50vh);overflow:hidden}
[data-bq-port-cue]:is([data-bq-port-cue="fog"],[data-bq-port-cue="clear"],[data-bq-port-cue="night"],[data-bq-port-cue="lamp"],[data-bq-port-cue="beacon"],[data-bq-port-cue="breath"]){inset:calc(var(--mh-sa-top,0px) + 10px) 10px 10px;border-radius:16px}
[data-bq-port-cue="fog"]::before,[data-bq-port-cue="clear"]::before,[data-bq-port-cue="clear"]::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#f1fbffef,#d5eeff70 52%,#f1fbffef);animation:bqFogIn 1.7s ease-out both}
[data-bq-port-cue="clear"]::before{right:27%;background:linear-gradient(90deg,#f1fbff,#dfecffd9 43%,transparent);animation:bqFogOut 1.8s ease-out both}
[data-bq-port-cue="clear"]::after{left:27%;background:linear-gradient(-90deg,#f1fbff,#dfecffd9 43%,transparent);animation:bqFogOut 1.8s ease-out both;--exit:105%}
[data-bq-port-cue="glove"] svg,[data-bq-port-cue="note"]::before,[data-bq-port-cue="pearl"]::before,[data-bq-port-cue="pearl"]::after{position:absolute;bottom:27%;left:calc(50% - 28px);width:56px;height:60px;transform-origin:50% 92%;animation:bqGlove 2.4s ease-in-out both}
[data-bq-port-cue="note"]::before,[data-bq-port-cue="pearl"]::before{content:"";height:56px;border-radius:50%;box-shadow:inset 0 0 8px #acfbff,0 0 20px #55e3ff;background:#ccfbff70 url(images/beat-quest-materials/bq_mat_note.webp) center/78% no-repeat;animation:bqPearl 1.4s ease-out both}
[data-bq-port-cue="pearl"]::before{background-image:radial-gradient(ellipse at 34% 20%,white,transparent 21%);animation:bqPortPop .8s .43s ease-out both}
[data-bq-port-cue="pearl"]::after{content:"";background:url(images/beat-quest-materials/bq_item_shard.webp) center/82% no-repeat,radial-gradient(ellipse,#faffff 5%,#7efaff80 45%,transparent 70%);animation:bqPearl .6s .92s ease-out both}
[data-bq-port-cue="glove"],[data-bq-port-cue="note"],[data-bq-port-cue="pearl"]{z-index:3}
@media(max-height:640px) and (orientation:portrait){[data-bq-port-cue="glove"] svg,[data-bq-port-cue="note"]::before,[data-bq-port-cue="pearl"]::before,[data-bq-port-cue="pearl"]::after{bottom:13%}}
/* 霧の橋から見える合図は灯台の窓辺。背景が縦に合わせて広がる分だけ中央から右へ。 */
[data-bq-port-cue][data-distant]:not([data-wide]) svg{width:32px;height:34px;top:max(114px,calc(var(--mh-vh) * .14));bottom:auto;left:calc(50% + var(--mh-vh) * .08 - 16px)}
@media(max-width:360px){
  [data-bq-port-cue][data-distant]:not([data-wide]) svg{top:138px;left:calc(50% + 15px)}
  [data-event-story]:has([data-bq-port]):has([data-story-figures]) [data-story-banner]:not([data-story-banner-big]){font-size:15px!important;line-height:1.33!important}
}
[data-event-story]:has([data-bq-port-cue][data-wide],[data-bq-port-cue][data-reply]) [data-story-banner]:not([data-story-banner-big]){font-size:15px!important;line-height:1.33!important}
/* みゅあの返事が届いたら、ぴたりと止まってから小さく何度も振り返す。 */
[data-bq-port-cue="glove"][data-reply] svg{animation:bqGloveReply .52s .65s ease-in-out 4 both}
[data-bq-port-cue="glove"][data-wide] svg,[data-bq-port-cue="note"][data-wide]::before,[data-bq-port-cue="pearl"][data-wide]::before,[data-bq-port-cue="pearl"][data-wide]::after{left:calc(50% - 22px);bottom:5px;width:44px;height:45px}
/* 横長の橋は背景の幅に合わせる。灯台の窓は左端から64%の位置。 */
[data-bq-port-cue="glove"][data-distant][data-wide] svg{left:calc(64% - 16px);bottom:8px;width:32px;height:34px}
[data-bq-port-cue="glove"][data-loan] svg{width:78px;height:84px;left:calc(50% - 39px);bottom:15%;animation:bqStandIn .45s ease-out both}
@media(min-height:641px) and (orientation:portrait){[data-bq-port-cue="glove"][data-loan] svg{bottom:33%}}
[data-bq-port-cue="glove"][data-loan][data-wide] svg{bottom:12px}
[data-event-story^="bq_ch2_ep"]:not([data-bq0-active]):has([data-bq-port-cue="window"],[data-bq-port-cue="note"]) [data-story-banner]:not([data-story-banner-big]){background:linear-gradient(145deg,#345974f5,#102738f0)!important;border-color:#b4edff!important}
[data-bq-port-cue="splash"]{background:url(images/fx/battle/water-splash.webp) center/contain no-repeat;animation:bqSplash 1.35s ease-out both}
[data-bq-port-cue="lamp"]{background:radial-gradient(ellipse at 50% 26%,#fff7bdce,transparent 48%);animation:bqFogIn 1.2s ease-in both}
[data-bq-port-cue="keeper"]{background:radial-gradient(ellipse at 77% 78%,#9aedffb8,transparent 34%)}
[data-bq-port-cue="beacon"]::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 42%,#fff0b798 51%,transparent 58%);animation:bqPortBeam 2.8s ease-in-out both}
[data-bq-port-cue="breath"]{background:linear-gradient(transparent,#b3e1ffa6);animation:bqPortBreath 3.1s ease-in-out both}
[data-bq-port-cue="night"]{background:linear-gradient(125deg,#060b25a6,#060b25e6);animation:bqFogIn 1.5s ease-in both}
/* 宿の明かりが消えるとき、額縁のない本編は画面の端まで夜にする。 */
[data-event-story^="bq_ch2_ep"]:not(:has([data-story-bg-frame="game"])) [data-bq-port-cue="night"]{inset:0;border-radius:0}
@keyframes bqPortBeam{0%,100%{transform:translateX(-80%)}50%{transform:translateX(70%)}}
@keyframes bqPortBreath{0%,100%{opacity:0;transform:translateY(12%)}50%{opacity:.85;transform:translateY(0)}}
@keyframes bqFogIn{from{opacity:0}}
@keyframes bqFogOut{to{transform:translateX(var(--exit,-105%));opacity:0}}
@keyframes bqGlove{0%,34%,68%,100%{transform:rotate(0)}17%{transform:rotate(-48deg)}51%{transform:rotate(48deg)}}
@keyframes bqGloveReply{0%,100%{transform:rotate(0)}25%{transform:rotate(-17deg)}75%{transform:rotate(17deg)}}
@keyframes bqPortPop{0%{opacity:0;transform:scale(.25)}60%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(1.4)}}
@keyframes bqPearl{from{opacity:0;transform:translateY(50px) scale(.2)}}
@keyframes bqSplash{0%{opacity:0;transform:scale(.25)}36%{opacity:1}100%{opacity:0;transform:scale(1.55)}}
@media(prefers-reduced-motion:reduce){[data-bq-port-cue],[data-bq-port-cue] svg,[data-bq-port-cue]::before,[data-bq-port-cue]::after{animation:none!important}[data-bq-port-cue="clear"],[data-bq-port-cue="splash"]{display:none}}
`;

// ── ビートクエストの最初の相棒(社長 12/14「1体選んで仲間が増える」→「相棒だけ自由・仲間は物語」・第2版OK) ──
// 第1話の始まりの途中で、武器を持てる31体から相棒を1体選ぶ。第3話と第5話で物語の仲間が1体ずつ入り、3体そろう(r1226-347)。
//   仲間は中庭にいたライガー(水)・スエゾー(風)・モッチー(火)から、相棒と同じ属性の子を外し、この並びで先から2体
//   3体そろうまでは、戦いに出るのは入った子だけ・敵の体力と攻撃を人数で下げる(1体 ×0.45・2体 ×0.7)・隊の入れ替えは閉じる
// 保存は新しいキー mh_beat_quest_open_starter_v2 { v:1, pick, joined:[入った仲間] }(今のキーの形は変えない)。
//   キーが無い端末は、だれでも第1話の相棒選びから(窓口の判断 12/14・公開の印の中なので遊ぶのは社長だけ)
//   下書き: docs/progress/beat-quest-starter-2026-12-15/DRAFT.md
// このファイルは 39-beat-quest.jsx より先に読まれるので、上の段でほかのファイルの定数を使わない(関数の中だけで使う)
const BEAT_QUEST_STARTER_KEY = 'mh_beat_quest_open_starter_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_STARTER_MATES = Object.freeze(['Tiger', 'Suezo', 'Mocchi']);
// 選ぶ画面の1行の特徴(体験版の3体・点検 N8)。Lv1 のライフ・攻撃・素早さ・防御の並びと食い違わない事を beat-quest-starter-check.js が見る
const BEAT_QUEST_STARTER_TRAIT = Object.freeze({ Mocchi: 'ライフと防御が高く、倒れにくい', Tiger: '攻撃が強く、最も速い', Suezo: '攻撃と防御のつり合いがよい' });
// 仲間になる話 [相棒, 1体目, 2体目]
const BEAT_QUEST_JOIN_AT = Object.freeze([1, 3, 5]);
const BEAT_QUEST_FEW_MUL = Object.freeze({ 1: 0.45, 2: 0.7 });
// 選べる子: 武器を持てる子(技の名前が両方そろっている子)のうち、このモードの種族の表にいる子。表の並びのまま
const beatQuestStarterChoices = () => {
  const ids = typeof BEAT_QUEST_SPECIES_IDS !== 'undefined' ? BEAT_QUEST_SPECIES_IDS : [];
  const wp = typeof beatQuestWeaponSpecies === 'function' ? new Set(beatQuestWeaponSpecies()) : null;
  return ids.filter((sp) => !wp || wp.has(sp));
};
// 選ぶ画面に出す子(体験版は3体だけ)。読む時の整え(beatQuestNormalizeStarter)は上の全部のまま = 前に別の子を選んだ記録も読める
const beatQuestStarterOffer = () => { const all = beatQuestStarterChoices(); return beatQuestTrialForm() ? BEAT_QUEST_TRIAL_TEAM.filter((sp) => all.includes(sp)) : all; };
const beatQuestStarterElOf = (sp) => { const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null; return s ? s.el : ''; };
// 第3話と第5話に入る仲間(相棒と同じ子・同じ属性の子は外す)
const beatQuestStarterMatesOf = (pick) => { const el = beatQuestStarterElOf(pick); return BEAT_QUEST_STARTER_MATES.filter((sp) => sp !== pick && beatQuestStarterElOf(sp) !== el).slice(0, 2); };
// 読むときは必ず整える。選んでいない・壊れている・選べない子なら null(= 第1話の相棒選びから)
const beatQuestNormalizeStarter = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1 || typeof raw.pick !== 'string') return null;
  if (!beatQuestStarterChoices().includes(raw.pick)) return null;
  const got = new Set(Array.isArray(raw.joined) ? raw.joined.filter((x) => typeof x === 'string') : []);
  // 仲間は決まった並びの先から入る(途中が抜けた形は作らない)
  //   前の仲間の所だけが読めず、その後ろに次の仲間がそのまま並んでいる時は、切らずに埋める
  const mates = beatQuestStarterMatesOf(raw.pick), at = (i) => (Array.isArray(raw.joined) ? raw.joined[i] : undefined), joined = [];
  mates.every((sp, i) => (got.has(sp) || (i in Object(raw.joined) && !mates.includes(at(i)) && at(i + 1) === mates[i + 1] && i + 1 < mates.length)) && joined.push(sp));
  return { v: 1, pick: raw.pick, joined };
};
// 3体そろうまで(相棒を選んだあと・仲間がまだ2体入っていない)
const beatQuestStarterLocked = (st) => !!st && st.joined.length < 2;
// 話 no を始めるときに入る仲間(第3話で1体目・第5話で2体目。もう入っている仲間は減らさない。先の話から始めたときはまとめて入る)
const beatQuestStarterJoinFor = (st, no) => {
  if (!st) return [];
  const at = Math.floor(Number(no) || 0), need = BEAT_QUEST_JOIN_AT.slice(1).filter((x) => at >= x).length;
  return beatQuestStarterMatesOf(st.pick).slice(st.joined.length, need);
};
// 戦いに出る隊(3体そろうまでは、相棒と入った仲間だけ。並びは隊の並びのまま)
const beatQuestFieldParty = (party, st) => {
  if (!party || !beatQuestStarterLocked(st)) return party;
  const ok = new Set([st.pick, ...st.joined]);
  const members = party.members.filter((m) => !m.from && ok.has(m.sp));
  return members.length ? { ...party, members } : party;
};
// 隊の並びの読めない所を、相棒と仲間のうち、隊にいない子で埋める(読めていれば同じ物を返す)。経験値はしまい場所から入る
const beatQuestPartyMend = (raw, starter) => {
  if (!starter) return raw;
  const box = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, list = Array.isArray(box.members) ? box.members : [], fine = (m) => !!(m && typeof m === 'object' && (BEAT_QUEST_SPECIES[m.sp] || (typeof m.from === 'string' && BEAT_QUEST_FROM_RE.test(m.from) && beatQuestSpeciesOf(m.sp))));
  const slots = Array.from({ length: BEAT_QUEST_SLOTS }, (_, i) => (fine(list[i]) ? list[i] : null)); if (slots.every(Boolean)) return raw;
  const rest = [starter.pick, ...beatQuestStarterMatesOf(starter.pick)].filter((sp) => !slots.some((m) => m && m.sp === sp));
  return { ...box, members: slots.map((m) => m || { sp: rest.shift() || starter.pick, exp: 0 }) };
};
// 仲間が入る時の経験値(社長 r1226-362): 相棒の今の Lv より1つ低い Lv の、始まりの経験値(Lv.1 より下げない)。もう持っている経験値の方が多ければ、そのまま。入る時の1回だけ(beatQuestStarterJoinSave)
const beatQuestStarterJoinLv = (party, pick, add) => {
  const bank = { ...((party && party.bank) || {}) }, list = (party && party.members) || [], num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const has = (sp) => Math.max(num(bank[sp]), ...list.filter((m) => m && !m.from && m.sp === sp).map((m) => num(m.exp)));
  const base = beatQuestExpAtLv(Math.max(1, beatQuestLevelOf(has(pick)).lv - 1));
  add.forEach((sp) => { bank[sp] = Math.max(has(sp), base); });
  return { ...party, bank, members: list.map((m) => (m && !m.from && add.includes(m.sp) ? { ...m, exp: bank[m.sp] } : m)) };
};
// 相棒を選んだときの隊: 左 = 相棒・中と右 = 仲間の2体(育てた経験値・覚醒・付けた技はしまい場所から読む)
const beatQuestStarterParty = (party, pick) => {
  // 今の隊の子の経験値は、しまい場所へ写してから入れ替える(隊から外れても育てた分は消えない)
  const bank = { ...((party && party.bank) || {}) };
  ((party && party.members) || []).forEach((m) => { const k = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp; const v = Number(m.exp) || 0; if (k && v > (Number(bank[k]) || 0)) bank[k] = v; });
  const raw = { ...(party || {}), bank, members: [pick, ...beatQuestStarterMatesOf(pick)].map((sp) => ({ sp, exp: Number(bank[sp]) || 0 })) };
  return typeof beatQuestNormalizeParty === 'function' ? beatQuestNormalizeParty(raw) : raw;
};
// 物語の台本の {pick}・{j1}・{j2}・{rest} と、行の出し分け(need)。data/assistants.js の beatQuestStoryLines が読む
//   need: 'pick' … 相棒を選んだ後だけ / 'noPick' … 選ぶ前だけ / 'pickPixie' … 相棒がピクシー / 'notPickPixie' … それ以外
//   mon: 'pick:Tiger'・'j1:Suezo' … そのモンスターの時だけ('pick:other' = 中庭の3体のほか) / second: 'mimic'・'foe' … 今の戦いの2戦目が宝箱の時・そうでない時だけ(戦いの外の読み返しは foe)
const beatQuestStarterCast = (no = 0) => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get().starter : null;
  const nm = (sp) => (typeof beatQuestMonName === 'function' ? beatQuestMonName(sp) : sp);
  const run = typeof BEAT_QUEST_STORE !== 'undefined' && BEAT_QUEST_STORE.get().battle ? BEAT_QUEST_STORE.get().battle.run : null;
  const second = run && run.story === no && Array.isArray(run.foes) && run.foes[1] && run.foes[1].kind === 'mimic' ? 'mimic' : 'foe';
  if (!st) return { has: false, second, pickSp: '', pick: '相棒', j1: '仲間', j2: '仲間', rest: BEAT_QUEST_STARTER_MATES.map(nm).join('と') };
  const mates = beatQuestStarterMatesOf(st.pick);
  // 自分の隊の子は、付けた名前で呼ぶ(付けていない子は種族の名前)。中庭に残る子(rest)は隊にいないので種族の名前のまま
  const look = (BEAT_QUEST_STORE.get().party || {}).look || {}, own = (sp) => (look[sp] && look[sp].name) || nm(sp);
  return { has: true, second, pickSp: st.pick, j1Sp: mates[0], j2Sp: mates[1], pick: own(st.pick), j1: own(mates[0]), j2: own(mates[1]), rest: BEAT_QUEST_STARTER_MATES.filter((sp) => sp !== st.pick).map(nm).join('と') };
};
const beatQuestStarterLineOk = (l, c) => {
  if (l && l.second && l.second !== (c.second || 'foe')) return false;
  if (l && l.mon) { const [who, sp] = String(l.mon).split(':'), at = c.has ? c[`${who}Sp`] : ''; if (!at || (sp === 'other' ? BEAT_QUEST_STARTER_MATES.includes(at) : at !== sp)) return false; }
  const n = l && l.need; if (!n) return true;
  return n === 'pick' ? c.has : n === 'noPick' ? !c.has : n === 'pickPixie' ? c.pickSp === 'Pixie' : n === 'notPickPixie' ? c.pickSp !== 'Pixie' : true;
};
const beatQuestStarterFill = (s, c) => (typeof s === 'string' ? s.replace(/\{(pick|j1|j2|rest)\}/g, (_, k) => c[k]) : s);
const beatQuestStarterApply = (lines, cast) => {
  const c = cast || beatQuestStarterCast();
  return (Array.isArray(lines) ? lines : []).filter((l) => beatQuestStarterLineOk(l, c)).map((l) => (l && (/\{(pick|j1|j2|rest)\}/.test(l.t || '') || /\{(pick|j1|j2|rest)\}/.test(l.fxText || '')) ? { ...l, t: beatQuestStarterFill(l.t, c), fxText: beatQuestStarterFill(l.fxText, c) } : l));
};

// ── 相棒を選ぶ画面(物語の途中に重ねる1画面・止め絵 DRAFT.md ①) ──
// 開くのは beatQuestStarterAsk(onPick)。決めるのは下の「力を借りる」だけ(札を押しただけでは決まらない)
const BEAT_QUEST_STARTER_ASK = (() => {
  let cb = null; let err = ''; const ls = new Set();
  return { get: () => cb, err: () => err, set: (f, e = '') => { cb = f; err = f ? String(e || '') : ''; ls.forEach((fn) => fn(cb)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
// err … 相棒を記録できなかった時の一言(12/17・全員1から)。出すと「戻る」も出る(別の隊で戦わせず、選び直すか戻るか)
const beatQuestStarterAsk = (onPick, err = '') => BEAT_QUEST_STARTER_ASK.set(onPick, err);
const BEAT_QUEST_STARTER_CSS = `
.mhbqs{position:fixed;inset:0;z-index:90;container:starter/size;overflow:hidden;background:#31291b;color:#302519}
.mhbqs-bg{position:absolute;inset:0;background:#30291f url(images/story-bg/bq0_town_silent.jpg) center 37%/cover no-repeat;pointer-events:none}
.mhbqs-layout{position:relative;height:100%;box-sizing:border-box;padding:calc(var(--mh-sa-top,0px) + 8px) max(8px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 8px) max(8px,var(--mh-sa-left,0px));display:grid;grid-template:"title" auto "guide" auto "roster" minmax(0,1fr) "choice" auto/ minmax(0,1fr);gap:6px}
.mhbqs h2{grid-area:title;justify-self:start;margin:0;padding:0 8px;color:#fff9e7;font:900 22px/1.45 serif;letter-spacing:.09em;text-shadow:0 1px 3px #21170d,0 0 5px #21170d}
.mhbqs-hd{grid-area:guide;display:flex;align-items:center;gap:3px;max-width:34em;min-width:0}
.mhbqs.few .mhbqs-hd:has(small) p{padding-top:5px;padding-bottom:3px}.mhbqs-hd small{display:block;margin-top:1px;color:#9a3412;font-size:12px;font-weight:900;line-height:1.35;word-break:auto-phrase}
@container starter (max-width:340px){.mhbqs.few .mhbqs-hd:has(small) img{width:26px;height:30px}.mhbqs.few .mhbqs-hd:has(small) p{padding-inline:3px;font-size:11.5px;letter-spacing:-.02em}.mhbqs.few .mhbqs-hd small{font-size:11px}}
.mhbqs-hd img{width:43px;height:45px;object-fit:contain;flex:none}
.mhbqs-hd p{background:#e6d3a6 padding-box;margin:0;min-width:0;flex:1;padding:0 7px 1px;color:#302719;border:6px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill/6px;font-size:13px;line-height:1.35}
.mhbqs-hd i{display:block;font:700 10px/1.4 sans-serif;color:#694e29}
.mhbqs-roster{background:#e6d3a6 padding-box;grid-area:roster;min-width:0;min-height:0;display:flex;flex-direction:column;border:12px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill/12px}
.mhbqs .mhg-seg{flex:none;display:flex;gap:0;padding:0 0 3px;border:0;border-bottom:1px solid #a88a5c;border-radius:0;background:none;box-shadow:none}
.mhbqs .mhg-seg button{position:relative;flex:1 1 0;min-width:0;min-height:44px;margin:0;padding:0;border:0;border-radius:0;background:transparent;color:#3d301e;box-shadow:none;text-shadow:none;font-size:12px}
.mhbqs .mhg-seg button[aria-pressed=true]{color:#231b10;background:rgba(120,87,38,.13);box-shadow:inset 0 -3px #70512d}
.mhbqs-list{flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-color:#ad9571 transparent}
.mhbqs-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0 2px}
.mhbqs-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0;min-height:44px;padding:2px 2px 5px;background:transparent;border:0;border-bottom:1px solid #bda378;border-radius:0;color:#34291b}
.mhbqs-card .art{width:100%;height:clamp(54px,18cqw,84px);display:block;object-fit:contain}
.mhbqs-card b{width:100%;font-size:12px;line-height:1.35;overflow-wrap:anywhere}
.mhbqs-card .el{position:absolute;top:3px;left:2px}.mhbqs-card .el img{display:block}
.mhbqs-card[aria-pressed=true]{background-color:rgba(132,91,29,.13);outline:2px solid #805d32;outline-offset:-2px}
.mhbqs button:focus-visible{outline:2px solid #fff;outline-offset:-4px;box-shadow:inset 0 0 0 5px #41311b}
.mhbqs-ft{grid-area:choice;min-width:0;align-self:end;padding:7px 10px;background:#d5bd94 url('images/ui/beat-quest-battle/battle-party-cloth.png') center/cover;border-block:1px solid #9b7e54}
.mhbqs-sel{display:flex;align-items:center;min-width:0;gap:6px;min-height:52px}
.mhbqs-sel .art{width:56px;height:56px;object-fit:contain;flex:none}
.mhbqs-sel .t{min-width:0;flex:1}
.mhbqs-sel .n{display:flex;gap:5px;align-items:center;flex-wrap:wrap;font:800 16px/1.35 serif}
.mhbqs-sel .n small{font:700 11px/1.35 sans-serif;color:#493720}
.mhbqs-sel [data-beat-quest-stats]{grid-template-columns:repeat(4,minmax(0,1fr))!important;max-width:unset!important;text-align:left!important;margin-top:4px}
.mhbqs-sel [data-beat-quest-stats] i{color:#574328!important}.mhbqs-sel [data-beat-quest-stats] em{color:#2b2117!important;font-size:13px!important}
.mhbqs-sel .none{margin:0;font-size:13px;color:#52412b}
.mhbqs-ft .mhg-plate{width:100%;margin:4px 0 0;min-height:44px;padding:0 4px;color:#fff7dd;text-shadow:0 1px #1e271e;box-shadow:none;border:12px solid transparent;border-radius:0;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/14px;background:transparent;font:bold 15px/1.25 sans-serif}
.mhbqs-ft .mhg-plate:disabled{color:#c0bbaa;text-shadow:none;opacity:1;border-image-source:url('images/ui/beat-quest-battle/battle-btn-disabled.png');border-image-slice:24 fill}
.mhbqs-quit{display:block;min-height:44px;margin:2px auto 0;padding:0 18px;border:0;background:none;color:#47341d;text-decoration:underline;font-size:13px}
.mhbqs-ft .mhg-plate::before{display:none}
@container starter (max-width:345px){.mhbqs .mhg-seg{width:calc(100% + 28px)!important;margin-inline:-14px}.mhbqs .mhg-seg button{margin:0!important;transform:none}}
@container starter (max-aspect-ratio: 1/1){
.mhbqs-card .art{height:auto;aspect-ratio:1}
.mhbqs-sel .art{width:clamp(64px,19cqw,76px);height:clamp(64px,19cqw,76px)}
}
/* 体験版: 大きい札3枚。縦は絵が左・字が右の3段、横は3枚を横に並べる */
.mhbqs.few .mhbqs-hd p{word-break:auto-phrase;line-break:strict}
.mhbqs.few .mhbqs-list{display:flex}
.mhbqs.few .mhbqs-grid{flex:1;grid-template-columns:minmax(0,1fr);grid-template-rows:repeat(3,minmax(0,1fr));gap:0;max-height:660px;margin:auto 0;height:100%}
.mhbqs.few .mhbqs-card{display:grid;grid-template:"art name" 1fr "art sk" auto "art st" 1fr/minmax(0,46%) minmax(0,1fr);align-items:center;column-gap:clamp(20px,7cqw,34px);padding:4px 8px;text-align:left;overflow:hidden}
.mhbqs.few .mhbqs-card:last-child{border-bottom:0}
.mhbqs.few .mhbqs-card .art{grid-area:art;width:100%;height:100%;min-height:0;aspect-ratio:auto;object-fit:contain}
.mhbqs.few .mhbqs-card b{grid-area:name;align-self:end;font:900 20px/1.3 serif}.mhbqs.few .mhbqs-card .sk{grid-area:sk;font-size:13px;font-weight:700;color:#493720}
.mhbqs.few .mhbqs-card .tr{display:block;word-break:auto-phrase;color:#7a3d1c}
@media(max-height:640px) and (orientation:portrait){.mhbqs.few .mhbqs-card{column-gap:10px;padding-block:2px}.mhbqs.few .mhbqs-card .ex{display:none}.mhbqs.few .mhbqs-card .tr{font-size:12px;line-height:1.2}.mhbqs.few .mhbqs-card b{font-size:16px;line-height:1.1}.mhbqs.few .mhbqs-card [data-beat-quest-stats]{margin-top:1px}}
.mhbqs.few .mhbqs-card [data-beat-quest-stats]{grid-area:st;align-self:start;margin-top:4px;max-width:150px!important}
.mhbqs.few .mhbqs-card i{color:#574328!important}.mhbqs.few .mhbqs-card em{color:#2b2117!important;font-size:13px!important}
.mhbqs.few .mhbqs-card .el{top:8px;left:8px;z-index:1}.mhbqs.few .mhbqs-card .art{translate:none!important}
@container starter (min-aspect-ratio: 6/5){
.mhbqs.few .mhbqs-layout{grid-template:"title guide" auto "roster roster" minmax(0,1fr) "choice choice" auto/auto minmax(0,1fr)}
.mhbqs.few .mhbqs-grid{grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:minmax(0,1fr)}
.mhbqs.few .mhbqs-card{grid-template-columns:minmax(0,52%) minmax(0,1fr);column-gap:16px;padding:4px 6px;border-bottom:0;border-right:1px solid #bda378}.mhbqs.few .mhbqs-card .art{transform:scale(1.04);transform-origin:40% 60%}.mhbqs.few .mhbqs-card:last-child{border-right:0}
.mhbqs.few .mhbqs-ft{align-self:end;padding:4px 10px}.mhbqs.few .mhbqs-ft .mhg-plate{margin:0}
}
@container starter (min-aspect-ratio: 6/5) and (max-width: 700px){
.mhbqs.few .mhbqs-card{grid-template-columns:minmax(0,46%) minmax(0,1fr);column-gap:6px;padding:4px}.mhbqs.few .mhbqs-card b{font-size:16px;white-space:nowrap}.mhbqs.few .mhbqs-card .sk{font-size:11px;line-height:1.3;white-space:nowrap}.mhbqs.few .mhbqs-card .tr{white-space:normal}
}
@container starter (min-aspect-ratio: 6/5){
.mhbqs-layout{grid-template:"title guide" auto "roster choice" minmax(0,1fr)/minmax(0,1.45fr) minmax(0,1fr);padding:calc(var(--mh-sa-top,0px) + 6px) max(10px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 6px) max(10px,var(--mh-sa-left,0px));align-items:center;gap:5px 10px}
.mhbqs-roster{height:100%}.mhbqs-grid{grid-template-columns:repeat(4,minmax(0,1fr))}.mhbqs-card .art{height:clamp(41px,15cqh,67px)}
.mhbqs-hd{width:100%}.mhbqs-hd img{width:34px;height:36px}.mhbqs-hd p{font-size:12px}
.mhbqs-ft{align-self:center;min-width:0;padding:8px 12px}.mhbqs-sel{flex-direction:column;gap:2px}.mhbqs-sel .art{width:100%;height:clamp(54px,28cqh,124px)}.mhbqs-sel .t{width:100%}.mhbqs-sel .none{padding:14px 0}.mhbqs-sel .n small{display:block}
}
`;
// お話を続けて押している勢いのまま、選ぶ画面や名前・色の窓のボタンを押してしまわないように、開いてすぐは受け付けない
//   0.5秒たって、指が0.35秒止まったら受け付ける(押し続けても4秒で開く)。それまではボタンを薄くする
const useBeatQuestCalm = (key) => {
  const [done, setDone] = React.useState(null);
  React.useEffect(() => {
    const t0 = Date.now(); let last = 0, id = 0; const on = () => { last = Date.now(); };
    window.addEventListener('pointerdown', on, true);
    const tick = () => { const n = Date.now(); if ((n - t0 >= 500 && n - last >= 350) || n - t0 >= 4000) { window.removeEventListener('pointerdown', on, true); setDone(key); } else id = setTimeout(tick, 50); };
    id = setTimeout(tick, 50);
    return () => { clearTimeout(id); window.removeEventListener('pointerdown', on, true); };
  }, [key]);
  return done === key;
};
const BeatQuestCalmGuard = ({ calm }) => (calm ? null : <div data-beat-quest-calm aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 32500, background: 'transparent', touchAction: 'none' }} />);
const BeatQuestStarterHost = () => {
  // 関数は React の state にそのまま入れない(更新の関数として呼ばれてしまう)。包んで持つ
  const [box, setBox] = React.useState(() => ({ cb: BEAT_QUEST_STARTER_ASK.get(), err: BEAT_QUEST_STARTER_ASK.err() }));
  React.useEffect(() => BEAT_QUEST_STARTER_ASK.subscribe((f) => setBox({ cb: f, err: BEAT_QUEST_STARTER_ASK.err() })), []);
  const cb = box.cb;
  return cb ? <BeatQuestStarterPick err={box.err} onPick={(sp) => { beatQuestTriedDrop(true); BEAT_QUEST_STARTER_ASK.set(null); cb(sp); }} onQuit={() => BEAT_QUEST_STARTER_ASK.set(null)} /> : null;
};
const BeatQuestStarterPick = ({ onPick, err = '', onQuit }) => {
  React.useLayoutEffect(() => { if (!beatQuestMapSpot) beatQuestSetMapSpot(1, false); }, []); // お話の途中なので、曲は鳴らさず、第1話の場所の音のまま(39-beat-quest-story-sound.jsx)
  const [el, setEl] = React.useState('all');
  const [sel, setSel] = React.useState('');
  const calm = useBeatQuestCalm('pick');
  const listRef = React.useRef(null);
  const [tried] = React.useState(beatQuestTriedTell);
  const choices = beatQuestStarterOffer(), few = choices.length <= 3; // few … 体験版の大きい札3枚(能力は札の中・下はボタンだけ)
  const shown = choices.filter((sp) => el === 'all' || beatQuestStarterElOf(sp) === el);
  // 絞ったら一覧の頭へ戻す(今の隊員を選ぶ窓と同じ)
  const chooseEl = (v) => { setEl(v); try { if (listRef.current) listRef.current.scrollTop = 0; } catch (_) {} };
  const sp = sel ? beatQuestSpeciesOf(sel) : null;
  const stats = sel ? beatQuestStatsAtLv(sel, 1) : null;
  return (
    <div data-beat-quest-starter className={`mhbqs${few ? ' few' : ''}`} role="dialog" aria-label="力を貸してくれるモンスターを選ぶ" data-calm={calm ? undefined : 'wait'}>
      <BeatQuestCalmGuard calm={calm} />
      <ViewCss>{BEAT_QUEST_STARTER_CSS}</ViewCss>
      <div className="mhbqs-bg" aria-hidden="true" />
      <div className="mhbqs-layout">
      <h2>だれの力を借りる？</h2>
      <div className="mhbqs-hd"><img src="images/story-guests/takt_face.webp" alt="" draggable={false} /><p data-beat-quest-starter-err={err ? '' : undefined}><i>タクト</i>{err || (few ? '残りの2体も、あとで力を貸してくれます' : '地下へいっしょに来てもらうのは、どなたにしますか？')}{tried ? <small data-beat-quest-starter-tried>公開前に試した記録は、初めからになりました</small> : null}</p></div>
      <div className="mhbqs-roster">
      {few ? null : <SegSwitch data-beat-quest-starter-el items={beatQuestPickElItems()} value={el} onChange={chooseEl} style={{ display: 'flex', width: '100%' }} />}
      <div ref={listRef} className="mhbqs-list">
        <div className="mhbqs-grid">
          {shown.map((x) => (
            <button key={x} type="button" data-beat-quest-starter-card={x} className="mhbqs-card" aria-pressed={sel === x} onClick={() => setSel(x)}>
              <span className="el"><BeatQuestElementIcon el={beatQuestStarterElOf(x)} size={few ? 34 : 16} /></span>
              <BeatQuestBody m={{ sp: x }} size={200} className="art" />
              <b>{beatQuestMonName(x)}</b>
              {few ? <><small className="sk">{BEAT_QUEST_STARTER_TRAIT[x] ? <span className="tr">{BEAT_QUEST_STARTER_TRAIT[x]}</span> : null}<span className="ex">必殺 {beatQuestSpeciesOf(x).skillName}</span></small><BeatQuestStatRow s={beatQuestStatsAtLv(x, 1)} /></> : null}
            </button>
          ))}
        </div>
      </div>
      </div>
      <div className="mhbqs-ft">
        {few ? null : <div data-beat-quest-starter-sel className="mhbqs-sel">
          {sp ? <BeatQuestBody m={{ sp: sel }} size={120} className="art" /> : null}
          {sp ? (
            <div className="t">
              <div className="n"><BeatQuestElementIcon el={sp.el} size={18} />{beatQuestMonName(sel)}<small>必殺 {sp.skillName}</small></div>
              <BeatQuestStatRow s={stats} />
            </div>
          ) : <p className="none">未選択</p>}
        </div>}
        <PlateButton data-beat-quest-starter-go disabled={!sel} onClick={() => { if (sel) onPick(sel); }}>力を借りる</PlateButton>
        {err && onQuit ? <button type="button" data-beat-quest-starter-quit onClick={onQuit} className="mhbqs-quit">戻る</button> : null}
      </div>
      </div>
    </div>
  );
};

// ── オープニング(社長 12/17「ビークエ開いたらオープニング風な流れにしたい」→「もう少し冒険感のある入りにする」) ──
// 相棒をまだ選んでいない時に第1話を始めると、始まりのお話(前半)の前に1回流す(約8秒・どこを押しても次へ・右上のスキップで飛ばす)。
//   相棒を選んだ後は出ない。保存は増やさない(出しただけでは進んだ扱いにしない・相棒が決まるまでは開くたびに流れる)。
//   台本の第1話(届いたソフト・題字・鐘・タクト)と重ねない: 題字・小包・鐘・タクトは出さず、第1章の土地の絵と「仲間とリズムで戦う」だけ。ムーの声・名前は出さない
// 絵はチャッピーの生成画像5枚(社長 12/17「オープニング画面に使われる画像は生成画像使いたい」・元絵 tools/art-sources/beat-quest-opening/received/・縦 1080×1920)。5枚目は締めの夜空
const BEAT_QUEST_OPENING_CUTS = Object.freeze([
  Object.freeze({ bg: 'images/story-bg/bq_op_01_field.jpg', t: '地図の外へ、道は続く' }),
  Object.freeze({ bg: 'images/story-bg/bq_op_02_windmill.jpg', t: '風の丘を越えて' }),
  Object.freeze({ bg: 'images/story-bg/bq_op_03_cave.jpg', t: '暗い洞窟を抜けて' }),
  Object.freeze({ bg: 'images/story-bg/bq_op_04_rock.jpg', t: 'まだ見ぬ景色のもとへ' }),
]);
const BEAT_QUEST_OPENING_NIGHT = 'images/story-bg/bq_op_05_night.jpg'; // 締めの夜空(5枚目)
const BEAT_QUEST_OPENING_MS = 1700, BEAT_QUEST_OPENING_WAIT = 4000; // 1枚の長さ(4枚 + 締め)/ 絵が届くまで待つ長さ(1枚ごとの上限。遅い回線で、絵が1枚も出ないまま終わっていた・通し点検 N26)
// 締めに並ぶ相棒の候補(社長 12/17「もっと色んなモンスター出しても良さそう」「シルエットにしなくてもいい」)。色のある本来の絵で、奥から3体ずつの3列(奥ほど小さく)。
//   相棒選び(beatQuestStarterChoices)に居ない子は出さない。だれと行くかはこの後で選ぶ
const BEAT_QUEST_OPENING_TEAM = Object.freeze([Object.freeze(['Golem', 'Suezo', 'Kyubi']), Object.freeze(['Undine', 'Ham', 'Plant']), Object.freeze(['Tiger', 'Mocchi', 'Pixie'])]);
const BEAT_QUEST_OPENING_ASK = (() => {
  let cb = null; const ls = new Set();
  return { get: () => cb, set: (f) => { cb = f; ls.forEach((fn) => fn(cb)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
// after … 閉じたら(最後まで見た・スキップした)呼ぶ。部品が無い時はすぐ呼ぶ
//   検査・撮る道具は window.__mhBeatQuestSkipOpening = true で飛ばす(tools/boot/quiet-boot-seed.js)
const beatQuestOpeningPlay = (after) => { if (typeof document === 'undefined' || (typeof window !== 'undefined' && window.__mhBeatQuestSkipOpening === true)) { if (after) after(); return; } BEAT_QUEST_OPENING_ASK.set(after || (() => {})); };
const BEAT_QUEST_OPENING_CSS = `
.mhbqo{position:fixed;inset:0;z-index:95;container:opening/size;overflow:hidden;background:#171711;color:#fff8e6;user-select:none;-webkit-user-select:none}
.mhbqo-bg,.mhbqo-end{position:absolute;inset:0;background-size:cover;background-position:center;background-repeat:no-repeat}
.mhbqo-bg{background-color:#2c3340;animation:mhbqoPan 2.2s ease-out both}
.mhbqo-caption{position:absolute;left:50%;bottom:calc(var(--mh-sa-bottom,0px) + 10%);width:max-content;max-width:90%;transform:translateX(-50%);text-align:center}
.mhbqo-cap{background:#e6d3a6 padding-box;margin:0;padding:4px 14px;border:6px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-log.png') 12 fill/6px;color:#392b1a;font:800 clamp(18px,5.3cqw,26px)/1.4 serif;letter-spacing:.05em;animation:mhbqoCap .42s ease-out both}
.mhbqo-step{display:flex;justify-content:center;margin-top:10px;gap:6px}.mhbqo-step i{width:17px;height:3px;background:#544935;border:1px solid #f4e3be}.mhbqo-step i.on{background:#f4e3be}
.mhbqo-skip{position:absolute;top:calc(var(--mh-sa-top,0px) + 8px);right:max(8px,var(--mh-sa-right,0px));min-height:44px;padding:0 8px;border:9px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill/11px;background:none;color:#fff6dc;font:bold 13px/1.2 sans-serif}
.mhbqo-end{display:grid;grid-template-rows:minmax(0,auto) auto;align-content:center;justify-items:center;gap:12px;padding:calc(var(--mh-sa-top,0px) + 12px) max(12px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 12px) max(12px,var(--mh-sa-left,0px))}
.mhbqo-team{display:flex;flex-direction:column;align-items:center;width:min(100%,410px,81cqh)}
.mhbqo-row{display:flex;justify-content:center;align-items:flex-end;width:100%;gap:2%;margin-bottom:-3%}.mhbqo-row:last-child{margin-bottom:0}
.mhbqo-team .art{display:block;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 2px 2px #20302066);animation:mhbqoHop .58s ease-out both;animation-delay:calc(var(--i,0) * .06s)}
.mhbqo-row.r0 .art{width:22%}.mhbqo-row.r1 .art{width:26%}.mhbqo-row.r2 .art{width:30%}
.mhbqo-actions{width:min(100%,314px);text-align:center;border:12px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill/12px;background:#e6d3a6 padding-box;color:#322717;padding:2px 6px 0}
.mhbqo-actions p{margin:0;font:700 13px/1.5 sans-serif;letter-spacing:.08em}.mhbqo-actions b{display:block;font:900 clamp(23px,7cqw,31px)/1.4 serif;letter-spacing:.07em}
.mhbqo-actions .mhg-plate{width:100%;margin:5px 0 0;min-height:44px;padding:0 4px;color:#fff7dd;text-shadow:0 1px #1e271e;box-shadow:none;border:12px solid transparent;border-radius:0;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/14px;background:#5c3f1c padding-box;font:bold 15px/1.25 sans-serif}
.mhbqo-actions .mhg-plate::before{display:none}
.mhbqo button:focus-visible{outline:2px solid white;outline-offset:-4px}
@container opening (min-aspect-ratio:6/5){
.mhbqo-bg,.mhbqo-end{background-position:center 54%}.mhbqo-end{grid-template-rows:1fr;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:center;gap:2cqw;padding-inline:4cqw}
.mhbqo-team{width:min(100%,112cqh,410px)}.mhbqo-actions{width:min(100%,300px)}
}
@keyframes mhbqoPan{from{transform:scale(1.035)}to{transform:scale(1)}}
@keyframes mhbqoCap{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:none}}
@keyframes mhbqoHop{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){.mhbqo *{animation-duration:.01s!important;animation-delay:0s!important}}
`;
const BeatQuestOpeningHost = () => {
  const [box, setBox] = React.useState(() => ({ cb: BEAT_QUEST_OPENING_ASK.get() }));
  React.useEffect(() => BEAT_QUEST_OPENING_ASK.subscribe((f) => setBox({ cb: f })), []);
  const cb = box.cb;
  return cb ? <BeatQuestOpening onDone={() => { BEAT_QUEST_OPENING_ASK.set(null); try { cb(); } catch (_) { /* 遊びは止めない */ } }} /> : null;
};
const BeatQuestOpening = ({ onDone }) => {
  const n = BEAT_QUEST_OPENING_CUTS.length;
  const [i, setI] = React.useState(0); // 0〜n-1 = 土地の絵・n = 締め
  const done = React.useRef(false);
  const finish = () => { if (done.current) return; done.current = true; onDone(); };
  React.useEffect(() => {
    if (i >= n) return undefined;
    // 1枚の時間は、その絵が届いてから数える。届かない時は BEAT_QUEST_OPENING_WAIT で先へ。次の絵も、いまの絵の後に取り寄せておく
    let t = 0, on = true; const go = () => { if (!on) return; on = false; clearTimeout(t); t = setTimeout(() => setI((x) => Math.min(n, x + 1)), BEAT_QUEST_OPENING_MS); const next = new Image(); next.src = i + 1 < n ? BEAT_QUEST_OPENING_CUTS[i + 1].bg : BEAT_QUEST_OPENING_NIGHT; };
    t = setTimeout(go, BEAT_QUEST_OPENING_WAIT); const im = new Image(); im.onload = go; im.onerror = go; im.src = BEAT_QUEST_OPENING_CUTS[i].bg;
    return () => { on = false; clearTimeout(t); };
  }, [i, n]);
  const cut = BEAT_QUEST_OPENING_CUTS[i];
  return (
    <div data-beat-quest-opening={i < n ? `cut${i + 1}` : 'end'} className="mhbqo" role="dialog" aria-label="ビートクエストのはじまり" onClick={() => { if (i < n) setI(i + 1); }}>
      <ViewCss>{BEAT_QUEST_OPENING_CSS}</ViewCss>
      {cut ? (
        <React.Fragment key={i}>
          <div className="mhbqo-bg" style={{ backgroundImage: `url(${cut.bg})` }} aria-hidden="true" />
          <div className="mhbqo-caption">
          <p className="mhbqo-cap">{cut.t}</p>
          <div className="mhbqo-step" aria-hidden="true">{BEAT_QUEST_OPENING_CUTS.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div>
          </div>
        </React.Fragment>
      ) : (
        <div className="mhbqo-end" key="end" style={{ backgroundImage: `url(${BEAT_QUEST_OPENING_NIGHT})` }}>
          <div className="mhbqo-team" aria-hidden="true" data-beat-quest-opening-team>
            {BEAT_QUEST_OPENING_TEAM.map((row, r) => {
              const ok = new Set(beatQuestStarterOffer());
              return <div key={r} className={`mhbqo-row r${r}`}>{row.filter((sp) => ok.has(sp)).map((sp, i) => <BeatQuestBody key={sp} m={{ sp }} size={200} className="art" style={{ '--i': r * 3 + i }} />)}</div>;
            })}
          </div>
          <div className="mhbqo-actions">
          <p>相棒と、リズムで戦え</p>
          <b>冒険が、始まる</b>
          <PlateButton data-beat-quest-opening-go onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); finish(); }}>始める</PlateButton>
          </div>
        </div>
      )}
      {i < n ? <button type="button" data-beat-quest-opening-skip className="mhbqo-skip" onClick={(e) => { e.stopPropagation(); finish(); }}>スキップ</button> : null}
    </div>
  );
};

// ── 公開前に試した記録(社長 12/27「前の体験版のデータは消しといて」→「公開の時に自動で消す」・台帳 r1226-150) ──
// 公開した版の記録は、新しい名前のキー(mh_beat_quest_open_*)で始める。名前は公開の道具 kokai.py が、公開の時にまとめて置き換える。
// 下の27個は公開前だけが使った名前で、公開した版は1度も書かない。だから、公開の後の記録には触らない。
//   ★捨てるのは1回だけ。全部捨て終えたら専用の印(BEAT_QUEST_TRIED_DONE_KEY)を付け、その後は見ない。途中で閉じた時は印が無いので、次に開いた時に続きを捨てる。捨てる物が無い人には、印も書かない。
//   ★名前は途中で切って書く(置き換えの道具に、捨てる側の名前まで替えられないため)。
//   ★いま読み書きしているキーと1つでも重なる時(名前を置き換えずに印だけを真にした時)は、何も捨てない。
// 残す物: 演出の設定・武器を見せる設定・専用の音量・ランキングの控え・見る印・12/17 より前の _v1・共通の装備
const BEAT_QUEST_TRIED_NAMES = Object.freeze(['party_v2', 'best_v2', 'story_v2', 'tutorial_v2', 'starter_v2', 'weapons_v2', 'wield_v2', 'wield_sub_v2', 'weapons_v3', 'wield_v3', 'combo_v1', 'farm_v1', 'story_equip_v1',
  'bag_v2', 'bag_loadout_v2', 'bag_book_v2', 'bag_armor_v2', 'ui_v2', 'weekly_v2', 'tx_v2', 'tavern_v2', 'tavern_tx_v2', 'train_daily_v1', 'train_intro_v1', 'tech_rate_v1', 'guide_v1', 'resume_v1']);
const BEAT_QUEST_TRIED_DONE_KEY = 'mh_beat_quest_tried_drop_v1'; // 捨て終えた印。付いたら二度と捨てない
const beatQuestTriedKey = (name) => `mh_beat_quest_${name}`;
const beatQuestLiveKeys = () => [...Object.values(BEAT_QUEST_SAVE_KEYS), ...Object.values(BEAT_QUEST_GEAR_BAG_KEYS), BEAT_QUEST_TX_KEY, BEAT_QUEST_TAVERN_TX_KEY, BEAT_QUEST_TUTORIAL_KEY, BEAT_QUEST_TRAIN_INTRO_KEY, BEAT_QUEST_STORY_EQUIP_KEY, BEAT_QUEST_ARMOR_META_KEY, BEAT_QUEST_USUAL_KEY, BEAT_QUEST_GUIDE_KEY, BEAT_QUEST_RESUME_KEY];
// 捨ててよい時だけ保存の場所を返す(公開の印が真・名前が重ならない・保存を止めている間でない・まだ捨て終えていない)
const beatQuestTriedStore = () => {
  try {
    if (BEAT_QUEST_RELEASE !== true || isStorageWriteBlocked()) return null;
    const live = beatQuestLiveKeys(); if (live.some((k) => typeof k !== 'string') || BEAT_QUEST_TRIED_NAMES.some((n) => live.includes(beatQuestTriedKey(n)))) return null;
    const ls = window.localStorage || null;
    return ls && ls.getItem(BEAT_QUEST_TRIED_DONE_KEY) === null ? ls : null;
  } catch (_) { return null; }
};
// 前に試した人で、公開した版の相棒をまだ選んでいないか(相棒を選ぶ画面で1行だけ伝える)。伝えるまで、物語の控え1つだけを残す
const beatQuestTriedTell = () => {
  const ls = beatQuestTriedStore(); if (!ls) return false;
  const box = (k) => { try { return JSON.parse(ls.getItem(k)) || {}; } catch (_) { return {}; } };
  const old = box(beatQuestTriedKey('story_v2')); return Array.isArray(old.started) && old.started.length > 0 && !box(BEAT_QUEST_STARTER_KEY).pick;
};
const beatQuestTriedDrop = (told = false) => {
  const ls = beatQuestTriedStore(); if (!ls) return 0;
  const wait = !told && beatQuestTriedTell(); let n = 0;
  for (const name of BEAT_QUEST_TRIED_NAMES) {
    if (wait && name === 'story_v2') continue;
    try { if (ls.getItem(beatQuestTriedKey(name)) !== null) { ls.removeItem(beatQuestTriedKey(name)); n += 1; } } catch (_) { /* 次に開いた時に捨てる */ }
  }
  try { if (n > 0 && BEAT_QUEST_TRIED_NAMES.every((name) => ls.getItem(beatQuestTriedKey(name)) === null)) storeSet(BEAT_QUEST_TRIED_DONE_KEY, { v: 1 }); } catch (_) { /* 印が書けなくても、捨てる物はもう無い */ }
  return n;
};
if (typeof window !== 'undefined' && typeof document !== 'undefined' && typeof setTimeout === 'function') setTimeout(() => beatQuestTriedDrop(), 4000); // 開いた直後の読み込みの邪魔をしない

// ── 試す人だけの「最初からやり直す」(窓口の判断 12/14・更新履歴とヘルプには載せない) ──
// 消すのはビートクエストだけのキー(この一覧に固定で書く。mh_beat_quest_ の前方一致では消さない)。
//   消さない: 共通の装備 mh_gear_common_*(公開中のダンジョンと共有)・ランキングの控え mh_beat_quest_rank_v1・見る印 mh_beat_quest_preview_proto・
//   ダンジョン・無限回廊・ほかの遊びのキー。自動では消さない(押した時だけ)
//   12/17 体験版の再開で、今読んでいるキー(_v2 と専用の装備の袋)だけを消す形にした。前の _v1 は読んでいないので消さない(BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_RESET_KEYS = Object.freeze([
  'mh_beat_quest_open_party_v2', 'mh_beat_quest_open_best_v2', 'mh_beat_quest_open_story_v2', 'mh_beat_quest_open_tutorial_v2', 'mh_beat_quest_open_starter_v2',
  'mh_beat_quest_open_weapons_v2', 'mh_beat_quest_open_wield_v2', 'mh_beat_quest_open_wield_sub_v2',
  'mh_beat_quest_open_weapons_v3', 'mh_beat_quest_open_wield_v3', 'mh_beat_quest_open_combo_v1', // 武器と技の作り直し・合体技の覚え書き(12/24・39-beat-quest-arm.jsx・39-beat-quest-combo.jsx)
  'mh_beat_quest_open_tech_rate_v1', // 技ごとの、いつもの成績の覚え書き(r1226-342・39-beat-quest-predict-ui.jsx)
  'mh_beat_quest_open_guide_v1', // 案内をやめた印(12/27・39-beat-quest-guide.jsx)
  'mh_beat_quest_open_resume_v1', // 途中で閉じた話の続き(12/27・39-beat-quest-resume.jsx)
  'mh_beat_quest_open_farm_v1', // 周回で拾ったかけらなど(12/24・39-beat-quest-farm.jsx)
  'mh_beat_quest_open_story_equip_v1', // 物語・修行だけの新しい付け方(旧版の装備4件は引き続き残す)
  'mh_beat_quest_open_bag_v2', 'mh_beat_quest_open_bag_loadout_v2', 'mh_beat_quest_open_bag_book_v2', 'mh_beat_quest_open_bag_armor_v2',
  'mh_beat_quest_open_ui_v2', 'mh_beat_quest_open_weekly_v2', 'mh_beat_quest_open_tx_v2',
  'mh_beat_quest_open_tavern_v2', 'mh_beat_quest_open_tavern_tx_v2', // 酒場の名簿と入れ替えの途中の印(本編で育てた子の保存は消さない)
]);
const beatQuestResetSave = async () => {
  let ok = true;
  for (const k of BEAT_QUEST_RESET_KEYS) {
    try { if ((await storeSet(k, null)) === false) ok = false; } catch (_) { ok = false; }
    try { if (typeof window !== 'undefined' && window.localStorage) window.localStorage.removeItem(k); } catch (_) { /* storeSet で null にしてある */ }
  }
  return ok;
};
// 「最初からやり直す」のボタンと、確かめの窓(2026-12-29 社長「どこをどうすればいいか分からない」)。置く所は、ビートクエストの「オプション」の窓と、デバッグ設定の「ビートクエストを試す」のすぐ下。
//   出すのは「ビートクエストを試す」を入れた端末だけ。公開の印が真の版では、だれにも出さない。消すキーと消す関数は上の物のまま
const beatQuestResetShown = () => BEAT_QUEST_RELEASE !== true && beatQuestPreviewOn();
const BeatQuestResetButton = ({ label = '最初からやり直す' }) => {
  const [ask, setAsk] = React.useState(false), [busy, setBusy] = React.useState(false), [part, setPart] = React.useState(false);
  if (!beatQuestResetShown()) return null;
  const run = async () => {
    if (busy) return; setBusy(true);
    if (!(await beatQuestResetSave())) { setPart(true); await new Promise((ok) => setTimeout(ok, 2500)); }
    try { window.location.reload(); } catch (_) { setBusy(false); }
  };
  return <><ViewCss>{CONTENT_VOLUME_CSS}</ViewCss><button type="button" className="mhcv-play" data-beat-quest-reset onClick={(e) => { e.stopPropagation(); setAsk(true); }}>{label}<small>試す人だけ</small></button>
    {ask && windowOnTop(
      <div className="mhcv ask" data-beat-quest-reset-ask role="dialog" aria-modal="true" aria-label="最初からやり直す" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget && !busy) setAsk(false); }} onPointerDown={(e) => e.stopPropagation()}>
        <div className="mhcv-win"><h3>最初からやり直す</h3>
          <p className="mhcv-ask" style={JA_WRAP_STYLE}>{jaWrap('ビートクエストだけを最初からにします。')}</p><p className="mhcv-ask" style={JA_WRAP_STYLE}>{jaWrap('モンヒロビートの記録や、ほかの遊びのデータは消えません。')}</p>{part ? <p className="mhcv-ask" role="alert" style={JA_WRAP_STYLE}>{jaWrap('一部を消せませんでした。読み込み直します。')}</p> : null}
          <div className="mhcv-foot2 yn"><button type="button" className="mhcv-play" data-beat-quest-reset-no disabled={busy} onClick={() => setAsk(false)}>やめる</button><button type="button" className="mhcv-go" data-beat-quest-reset-go disabled={busy} onClick={run}>最初からにする</button></div>
        </div>
      </div>)}</>;
};

// ── 名前と染め(⑦・社長 12/15「最初に選んだモンスターや途中加入のモンスターの名前を変えさせて。染色も。ストーリー中加入はそういう流れを作って」) ──
// 物語で心が通って仲間になった所(第1〜3話の終わりのお話の lookHere の行の後・社長 12/27 r1226-218・237)で「名前を付ける」→「色を染める」を1回ずつ(どちらも飛ばしてよい)。
//   まだ聞いていない印は隊の保存の look の ask(2 名前から・1 色だけ)。相棒を選んだ時・仲間が入った時に付け、窓が済んだら外す。
//   印の無い記録(前の流れで、選んだ直後にもう聞いた人)には出さない。窓の前に閉じた人には、次の話を始める時に続きを出す
//   あとからは入口・クエストの画面のマスモン(レーンの子を押した窓)からいつでも変えられる。
//   保存は隊の保存の look(しまい場所ごと・39-beat-quest.jsx の beatQuestNormalizeLook)。名前は育てた子と同じ12字まで。染めはマスモンの染め(部位ごと)と同じ色の id
const BEAT_QUEST_LOOK_ASK = (() => {
  let cur = null; const ls = new Set();
  return { get: () => cur, set: (v) => { cur = v; beatQuestLookSongKeep(cur); ls.forEach((fn) => fn(cur)); }, subscribe: (fn) => { ls.add(fn); return () => ls.delete(fn); } };
})();
// opts … { key(しまい場所), steps(['name','dye'] の並び), lead(促す一言・物語の中だけ), onDone }
const beatQuestLookAsk = (opts) => BEAT_QUEST_LOOK_ASK.set(opts || null);
// 物語の中で、入った子を1体ずつ(名前 → 染め)。全部済んだら done。隊に入っていない子(書けなかった)は飛ばす
// 名前の窓の案内の文を語のまとまりで折る(| が折ってよい所)。320幅で「ま／しょう」のように語尾だけが次の行へ落ちないように(体験版の通し点検 2026-12-18)
const beatQuestLookChunks = (t) => String(t || '').split('|').map((x, i) => <span key={i} style={{ display: 'inline-block' }}>{x}</span>);
// まだ名前と色を聞いていない子。no … その話で仲間になる子だけ(第1話 相棒・第3話 1体目・第5話 2体目)/ before … その話より前に仲間になった子(聞く前に閉じた人)
const beatQuestLookDue = ({ no = 0, before = 0 }) => {
  const s = BEAT_QUEST_STORE.get(), st = s.starter; if (!st) return [];
  const look = (s.party && s.party.look) || {};
  return [st.pick, ...beatQuestStarterMatesOf(st.pick)].filter((sp, i) => look[sp] && look[sp].ask && (no ? BEAT_QUEST_JOIN_AT[i] === no : BEAT_QUEST_JOIN_AT[i] < before));
};
const beatQuestLookAskMark = (party, sps, v = 2) => { const look = { ...((party && party.look) || {}) }; sps.forEach((sp) => { look[sp] = { ...(look[sp] || {}), ask: v }; }); return { ...party, look }; };
// 窓が1つ済むたびに、聞いた分の印を外す(名前だけ済んだら色だけ残す)
const beatQuestLookAskDone = (sp, step) => BEAT_QUEST_STORE.update((s) => {
  const cur = s.party && s.party.look && s.party.look[sp]; if (!cur || !cur.ask) return null;
  if (step === 'name') return cur.ask === 2 ? { party: beatQuestLookAskMark(s.party, [sp], 1) } : null;
  const { ask: _a, ...rest } = cur, look = { ...s.party.look }; if (Object.keys(rest).length) look[sp] = rest; else delete look[sp];
  return { party: beatQuestNormalizeParty({ ...s.party, look }) };
});
const beatQuestLookAskStory = (sps, kind, done) => {
  const st = typeof BEAT_QUEST_STORE !== 'undefined' ? BEAT_QUEST_STORE.get() : null;
  const keys = (sps || []).filter((sp) => st && st.party.members.some((m) => beatQuestMemberKey(m) === sp));
  const next = (i) => {
    if (i >= keys.length) { done(); return; }
    const nm = beatQuestMonName(keys[i]), left = ((st.party.look || {})[keys[i]] || {}).ask === 1;
    beatQuestLookAsk({ key: keys[i], steps: left ? ['dye'] : ['name', 'dye'], lead: st.starter && keys[i] === st.starter.pick ? '相棒に、|名前を付けて|あげましょう' : `仲間になった${nm}にも、|名前を|付けますか？`, onStep: (step) => { void beatQuestLookAskDone(keys[i], step); }, onDone: () => next(i + 1) });
  };
  next(0);
};
// 名前・染めを書く。patch … { name? } / { colors? }。書いた物は隊員の name・colors より強い(表が正)
const beatQuestSetLook = (key, patch) => BEAT_QUEST_STORE.update((s) => {
  if (!beatQuestKeyOk(key)) return null;
  const look = { ...((s.party && s.party.look) || {}) }; const cur = { ...(look[key] || {}) };
  if ('name' in patch) { const n = beatQuestLookName(patch.name); if (!n) return null; cur.name = n; }
  if ('colors' in patch) cur.colors = Array.isArray(patch.colors) ? patch.colors.slice(0, 8).map((c) => (typeof c === 'string' && c ? c : null)) : [];
  look[key] = cur;
  return { party: beatQuestNormalizeParty({ ...s.party, look }) };
});
const BEAT_QUEST_LOOK_CSS = `
[data-calm=wait] .row button,[data-calm=wait] .mhbql-dye-ft button{opacity:.3!important}.mhbql .row button,.mhbql-dye-ft button{transition:opacity .2s}
.mhbql,.mhbql-dye,[data-beat-quest-look-custom]{--bql-paper:#f6ecd5}
.mhbql,.mhbql-dye{--bql-way:#595a40 url(images/story-bg/bq_field_gate.webp) center/cover}
.mhbql{position:fixed;inset:0;z-index:31500;container:look/size;display:flex;align-items:center;justify-content:center;padding:calc(var(--mh-sa-top,0px) + 10px) max(10px,var(--mh-sa-right,0px)) calc(var(--mh-sa-bottom,0px) + 10px) max(10px,var(--mh-sa-left,0px));background:var(--bql-way);color:#342b1d}
.mhbql .box{width:min(372px,100%);max-height:100%;overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;align-items:center;gap:8px;padding:12px 15px;border:1px solid #674b2a;border-left:4px solid #86633b;background:var(--bql-paper);box-shadow:0 2px 0 #553c2d55,0 9px 22px #2a302830}
.mhbql .hd{align-self:stretch;display:flex;align-items:center;gap:6px}.mhbql .hd img{width:44px;height:44px;object-fit:contain;flex:none}.mhbql .hd p{margin:0;font-size:13px;font-weight:700;line-height:1.4}.mhbql .hd i{display:block;font:700 10px/1.4 sans-serif;color:#6a4b23}
.mhbql h2{align-self:stretch;margin:0;font:900 22px/1.4 serif;letter-spacing:.05em;text-align:center;border-top:1px solid #c6b08a;padding-top:5px}.mhbql .art{width:100%;height:clamp(76px,24cqh,184px);object-fit:contain}
.mhbql input{width:100%;min-height:48px;border:1px solid #92764e;border-bottom:2px solid #654c2f;border-radius:1px;background:#fff8e5;padding:7px;text-align:center;font:800 17px/1.4 sans-serif;color:#302619}
.mhbql input:focus-visible{outline:2px solid #594125;outline-offset:-3px}
.mhbql .cnt{align-self:flex-end;margin-top:-5px;font-size:11px;color:#5b4529;font-variant-numeric:tabular-nums}.mhbql .note{margin:0;font-size:12px;line-height:1.4;color:#52432d;text-align:center}
.mhbql .row,.mhbql-dye-ft{align-self:stretch;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.35fr);gap:6px;flex:none}
.mhbql .mhbql-skip,.mhbql-dye-ft .mhbql-skip,.mhbql .mhg-plate,.mhbql-dye-ft .mhg-plate,[data-beat-quest-look-custom] .mhbql-custom-acts button{height:48px;min-height:48px;padding:1px 4px;min-width:0;border:10px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill/11px;border-radius:0;background:transparent;box-shadow:none;color:#fff9e6;text-shadow:0 1px #302619;font:bold 13px/1.35 sans-serif}
.mhbql .mhg-plate,.mhbql-dye-ft .mhg-plate,[data-beat-quest-look-custom] .mhbql-custom-acts button:last-child{border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/14px}
/* 並べた2つのボタンは、上の端・下の端・高さをそろえる(社長 12/26) */
.mhbql .row>button,.mhbql .row>.mhg-plate,.mhbql-dye-ft>button,.mhbql-dye-ft>.mhg-plate{height:50px!important;min-height:50px!important;margin:2px 2px 5px!important;box-sizing:border-box}
.mhbql .mhg-plate:disabled{border-image:url('images/ui/beat-quest-battle/battle-btn-disabled.png') 24 fill/12px;color:#b5ad9a;opacity:1}.mhbql .mhg-plate::before,.mhbql-dye-ft .mhg-plate::before{display:none}
.mhbql .row button:focus-visible,.mhbql-dye-ft button:focus-visible,.mhbql-dye [data-dye-sheet] button:focus-visible,[data-beat-quest-look-custom] button:focus-visible{outline:2px solid #373c6a;outline-offset:-3px}
.mhbql .row .mhg-plate:focus-visible,.mhbql-dye-ft .mhg-plate:focus-visible,.mhbql-dye [data-dye-alpha-step]:focus-visible,[data-beat-quest-look-custom] [data-custom-color-step]:focus-visible,[data-beat-quest-look-custom] .mhbql-custom-acts button:last-child:focus-visible{outline-color:#ffdfa4}
.mhbql .row button:active:not(:disabled),.mhbql-dye-ft button:active:not(:disabled),[data-beat-quest-look-custom] .mhbql-custom-acts button:active:not(:disabled){transform:translateY(1px)}
.mhbql-dye [data-dye-sheet]{container:dye/size;background:var(--bql-way);padding:max(9px,var(--mh-sa-top,0px)) max(9px,var(--mh-sa-right,0px)) max(9px,var(--mh-sa-bottom,0px)) max(9px,var(--mh-sa-left,0px))!important;color:#392c1c}
.mhbql-dye [data-dye-sheet]>div{width:min(100%,520px);max-width:none;gap:6px;min-width:0}
.mhbql-dye [data-dye-sheet]>div>div:first-child{padding:5px 10px;border:1px solid #765632;border-left:4px solid #86633b;background:var(--bql-paper)}
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:nth-child(2){background:var(--bql-paper);border:1px solid #9a7d56}
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:first-child{height:42%}
.mhbql-dye-ft{padding:6px;border:1px solid #9a7d56;border-left:4px solid #86633b;background:var(--bql-paper)}
.mhbql-dye h3{color:#332817;font:900 19px/1.4 serif}
.mhbql-dye [data-dye-stage]{border:0;border-radius:0;background:none;box-shadow:none}
.mhbql-dye [data-dye-tabs]{gap:0;border-bottom:1px solid #9e845b}.mhbql-dye [role=tab]{min-height:44px;border:0;border-radius:0;background:transparent;color:#58412b}.mhbql-dye [aria-selected=true]{background:#d7dec9;color:#253729;box-shadow:inset 0 -3px #47634a}
.mhbql-dye .mh-scroll{overscroll-behavior:contain;scrollbar-color:#947957 #f1e5ca}.mhbql-dye .mh-scroll .space-y-2>div{color:#3d301e;border:0;background:transparent;border-radius:0;padding:2px 6px}
.mhbql-dye .mh-scroll .space-y-2>div>div:first-child,.mhbql-dye .mh-scroll .flex>span{font-size:11px;color:#493620}
.mhbql-dye .grid-cols-5{gap:2px 4px}.mhbql-dye .grid-cols-5>button{min-height:48px;background:transparent;color:#342b20;border:1px solid transparent;border-bottom-color:#cfba96;border-radius:0;box-shadow:none}.mhbql-dye .grid-cols-5>button[class~="ring-2"]{border-color:#3b5b3e;background-color:#dce5d1;outline:1px solid #3b5b3e;outline-offset:-2px}.mhbql-dye .grid-cols-5>button>span:last-child{font-size:11px}
.mhbql-dye input[type=range]{accent-color:#705331}.mhbql-dye [data-dye-alpha-step],[data-beat-quest-look-custom] [data-custom-color-step]{min-height:44px;color:#fff8e3;background:#5c4832;border:1px solid #947b58;border-radius:3px}
.mhbql-dye-lead{display:flex;align-items:center;gap:3px;padding:2px 6px;background:var(--bql-paper);border-bottom:1px solid #9a7d56;color:#38301f;font-size:12px;line-height:1.35}.mhbql-dye-lead img{width:32px;height:32px;object-fit:contain}
[data-beat-quest-look-custom] .mhbql-custom-sheet{background:var(--bql-paper);border:1px solid #765632;border-left:4px solid #86633b;color:#312718;border-radius:0}
[data-beat-quest-look-custom] .mhbql-custom-sheet h3,[data-beat-quest-look-custom] [data-custom-color-numbers] b,[data-beat-quest-look-custom] [data-custom-color-numbers] small,[data-beat-quest-look-custom] [data-custom-color-steppers] span{color:#33271b}
[data-beat-quest-look-custom] [data-custom-color-numbers]{border-color:#9e835b;background:#eee1c5;border-radius:0}[data-beat-quest-look-custom] [data-custom-color-numbers] small{font-size:10px}
@container look (min-aspect-ratio:6/5){
.mhbql .box{width:min(690px,100%);display:grid;grid-template-columns:minmax(90px,.7fr) minmax(0,1.25fr);gap:4px 12px;align-items:center}
.mhbql .box>*{grid-column:2}.mhbql .box>.art{grid-column:1;grid-row:1 / span 7;height:clamp(80px,42cqh,176px);align-self:center}
}
@container dye (max-height:650px) and (max-aspect-ratio:119/100){
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:first-child{height:39%}
}
@container dye (min-aspect-ratio:6/5){
.mhbql-dye [data-dye-sheet]>div{width:min(100%,850px)}.mhbql-dye [data-dye-sheet]>div>div:nth-child(2){flex-direction:row}
.mhbql-dye [data-dye-sheet]>div>div:nth-child(2)>div:first-child{height:100%;width:42%}.mhbql-dye-ft{width:min(58%,470px);align-self:end}
}
/* 低い横(568×320): 部位を1段に並べ、部位の名前の行(上の並びと同じ字)を省いて、色を3段見せる */
@container dye (min-aspect-ratio:6/5) and (max-height:345px){
.mhbql-dye [data-dye-sheet]>div{gap:4px}.mhbql-dye [data-dye-sheet]>div>div:first-child{padding:2px 10px}.mhbql-dye h3{font-size:16px;line-height:1.3}
.mhbql-dye [data-dye-tabs]{display:grid;grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}.mhbql-dye [role=tab]{padding-inline:0;min-width:0;letter-spacing:-.04em}
.mhbql-dye .mh-scroll .space-y-2>div>div:first-child:not(:only-child){display:none}
.mhbql-dye .grid-cols-5>button{min-height:44px;padding-block:2px}.mhbql-dye-ft{padding:3px 6px}
}
[data-beat-quest-look-custom]{container:custom/size}
@container custom (max-aspect-ratio:119/100){
[data-beat-quest-look-custom] .mhbql-custom-sheet>.flex-col>.aspect-square{width:min(100%,192px,29cqh)!important}
}
@container custom (min-aspect-ratio:6/5){
[data-beat-quest-look-custom] .mhbql-custom-sheet{width:min(658px,100%);max-width:none;padding:8px 12px}
.mhbql-custom-sheet>.flex-col{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,5fr);grid-template-rows:auto 1fr auto;align-items:center;gap:4px 12px}
.mhbql-custom-sheet>.flex-col>.aspect-square{grid-area:1/1/3/2;width:min(100%,38cqh)!important}
.mhbql-custom-sheet>.flex-col>.h-6{grid-area:3/1/4/2}
.mhbql-custom-sheet [data-custom-color-numbers]{grid-area:1/2/2/3}
.mhbql-custom-sheet [data-custom-color-steppers]{grid-area:2/2/4/3}
}
`;
const BeatQuestLookHost = () => {
  const [opts, setOpts] = React.useState(() => BEAT_QUEST_LOOK_ASK.get());
  React.useEffect(() => BEAT_QUEST_LOOK_ASK.subscribe((v) => setOpts(v)), []);
  if (!opts) return null;
  return <BeatQuestLookFlow key={`${opts.key}|${opts.steps.join()}`} opts={opts} onEnd={() => { BEAT_QUEST_LOOK_ASK.set(null); if (typeof opts.onDone === 'function') opts.onDone(); }} />;
};
const BeatQuestLookFlow = ({ opts, onEnd }) => {
  const st = useBeatQuestStore();
  const m = (st.party.members.find((x) => beatQuestMemberKey(x) === opts.key)) || { sp: opts.key };
  const base = beatQuestMonName(m.sp), now = m.name || base;
  const [i, setI] = React.useState(0); const step = opts.steps[i];
  const calm = useBeatQuestCalm(`${opts.key}|${step}`);
  const [name, setName] = React.useState(now);
  const [colors, setColors] = React.useState(() => (Array.isArray(m.colors) ? [...m.colors] : []));
  const [custom, setCustom] = React.useState(null); // { idx, h, s, v }
  const next = () => { if (typeof opts.onStep === 'function') opts.onStep(step); if (i + 1 < opts.steps.length) setI(i + 1); else onEnd(); };
  const saveName = () => { const n = beatQuestLookName(name); if (n && n !== now) void beatQuestSetLook(opts.key, { name: n }); next(); };
  const saveDye = () => { void beatQuestSetLook(opts.key, { colors }); next(); };
  // 知らない段・染めの部品が無いときは飛ばす(描いている途中で state を変えない)
  const skipStep = step !== 'name' && (step !== 'dye' || typeof DyeTabbedSheet !== 'function');
  React.useEffect(() => { if (skipStep) next(); }, [skipStep, i]);
  // 染めるのは変身後の色(ビートクエストの look.colors)なので、変身前の姿がある子も変身後の絵で染める
  const src = (typeof monsterAfterArtUrl === 'function' ? monsterAfterArtUrl(m.sp) : '') || ((typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[m.sp]) || {}).imgUrl || '';
  const lead = opts.lead ? <div className="hd"><img src="images/story-guests/takt_face.webp" alt="" draggable={false} /><p><i>タクト</i>{beatQuestLookChunks(opts.lead)}</p></div> : null;
  if (step === 'name') {
    return (
      <div data-beat-quest-look="name" data-calm={calm ? undefined : 'wait'} className="mhbql" role="dialog" aria-modal="true" aria-label="名前を付ける"><ViewCss>{BEAT_QUEST_LOOK_CSS}</ViewCss><BeatQuestCalmGuard calm={calm} />
        <div className="box">
          {lead}
          <h2>名前を付ける</h2>
          <BeatQuestBody m={m} size={300} className="art" />
          <input data-beat-quest-look-name type="text" value={name} maxLength={BEAT_QUEST_NAME_MAX} aria-label="名前" placeholder={base}
            onChange={(e) => setName(e.target.value.slice(0, BEAT_QUEST_NAME_MAX))} onKeyDown={(e) => { if (e.key === 'Enter') saveName(); }} />
          <span className="cnt">{String(name || '').length} / {BEAT_QUEST_NAME_MAX}文字</span>
          {opts.lead ? <p className="note">{beatQuestLookChunks('あとから|「ステータス」でも|変えられます')}</p> : null}
          <div className="row">
            <button type="button" data-beat-quest-look-skip className="mhbql-skip" onClick={next}>{opts.lead ? '今は付けない' : 'キャンセル'}</button>
            <PlateButton data-beat-quest-look-ok disabled={!beatQuestLookName(name)} onClick={saveName}>この名前に決定</PlateButton>
          </div>
        </div>
      </div>
    );
  }
  if (skipStep) return null;
  const nm = beatQuestLookName(name) || now;
  return (<>
    <ViewCss>{BEAT_QUEST_LOOK_CSS}</ViewCss>
    <BeatQuestCalmGuard calm={calm} />
    <div className="mhbql-dye" data-calm={calm ? undefined : 'wait'}>
    <DyeTabbedSheet plainTitle baseId={m.sp} src={src} name={nm} colors={colors} title={`${nm}を染める`} aria-label={`${nm}を染める`}
      onChange={(idx, c) => setColors((prev) => { const n = [...prev]; n[idx] = c; return n; })}
      onCustom={(idx) => { const p = typeof _parseCustomColorId === 'function' ? _parseCustomColorId(colors[idx]) : null; setCustom({ idx, h: p && p.h != null ? p.h : 210, s: p && p.s != null ? p.s : 0.7, v: p && p.v != null ? p.v : 0.7 }); }}
      note={opts.lead ? <div className="mhbql-dye-lead"><img src="images/story-guests/takt_face.webp" alt="" draggable={false} /><span>戻ってきた色の光で、好きな色に染められます(あとからでも変えられます)</span></div> : null}
      footer={<div data-beat-quest-look="dye" className="mhbql-dye-ft">
        <button type="button" data-beat-quest-look-skip className="mhbql-skip" onClick={next}>{opts.lead ? '今は染めない' : 'キャンセル'}</button>
        <PlateButton data-beat-quest-look-ok onClick={saveDye}>この色に決定</PlateButton>
      </div>} />
    </div>
    {custom && typeof CustomColorPicker === 'function' ? (
      <div data-beat-quest-look-custom className="fixed inset-0 flex items-center justify-center p-4" style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.94)', zIndex: 32000 }}>
        <div className="mhbql-custom-sheet p-4 w-full max-w-xs max-h-full overflow-y-auto mh-scroll flex flex-col gap-2">
          <h3 className="text-sm font-black text-white">カスタムカラー</h3>
          <CustomColorPicker h={custom.h} s={custom.s} v={custom.v} onChange={(h, s, v) => setCustom((p) => (p ? { ...p, h, s, v } : p))} />
          <div className="mhbql-custom-acts flex gap-2 mt-1 shrink-0">
            <button type="button" onClick={() => setCustom(null)} className="flex-1 bg-slate-800 text-slate-400 py-3 rounded-xl font-black text-xs">キャンセル</button>
            <button type="button" onClick={() => { setColors((prev) => { const n = [...prev]; n[custom.idx] = withColorAlpha(_encodeCustomColorId(custom.h, custom.s, custom.v), colorAlphaOf(prev[custom.idx])); return n; }); setCustom(null); }} className="flex-1 py-3 rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95">この色に決定</button>
          </div>
        </div>
      </div>
    ) : null}
  </>);
};

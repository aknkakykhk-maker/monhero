// ── ビートクエスト: お話で新しい武器を受け取る(社長 12/24・r1223-261 の台詞のまま。資料 WEAPON-SCENES.md) ──
// 山場の敵の前に場面を流し、終わったら武器を渡して、空いている枠へ持たせる。第3話の大剣だけは勝った後。
// 渡した印は、武器の箱(mh_beat_quest_weapons_v3)の gifts に、武器と同じ1回の書き込みで残す。武器だけ・印だけが残る事はない。
// 武器の記録が読めない端末・持ち物がいっぱいの時は、何も書かずに先へ進む(経験値とお話の進みは別の記録なので、いつもどおり入る)。
//   終えた話なのに印の無い武器は「あとで渡す」分で、読める時に beatQuestArmGiftLate が渡す。
// [武器の種類, 渡す相手(pick 相棒・j1 1体目の仲間・無ければ得意な子から), 時(before 山場の前・after 勝った後)]
const BEAT_QUEST_ARM_GIFTS = Object.freeze({
  1: [['spear', 'pick', 'before']], 2: [['bell', 'j1', 'before']], 3: [['axe', '', 'before'], ['greatsword', '', 'after']], 4: [['fan', '', 'before']], 5: [['gauntlet', '', 'before']],
  6: [['sword', '', 'before'], ['katana', '', 'before']], 7: [['flute', '', 'before']], 8: [['hammer', '', 'before']], 9: [['whip', '', 'before']], 10: [['scythe', '', 'before']],
});
const beatQuestArmGiftId = (no, form) => `${no}:${form}`;
const beatQuestArmGiftsOf = (no, when = '') => (Object.hasOwn(BEAT_QUEST_ARM_GIFTS, no) ? BEAT_QUEST_ARM_GIFTS[no] : []).filter((g) => !when || g[2] === when);
const beatQuestArmGiftLeft = (arms, no, when = '') => beatQuestArmGiftsOf(no, when).filter(([form]) => !arms.gifts.includes(beatQuestArmGiftId(no, form)));
// 渡した後の { arms, armWield }。渡す物が無い・書けない・入らない時は null。reach … 着いている話(開いている枠の数)
const beatQuestArmGiftGive = (s, list, reach) => {
  if (!s || !s.armOk || !list.length) return null;
  let arms = s.arms, wield = s.armWield, done = false;
  const team = beatQuestFieldParty(s.party, s.starter).members, mates = s.starter ? beatQuestStarterMatesOf(s.starter.pick) : [], slots = beatQuestArmSlotsAt(reach);
  for (const [no, [form, who]] of list) {
    const id = beatQuestArmGiftId(no, form), uid = `gift-${no}-${form}`; if (arms.gifts.includes(id)) continue;
    // 印だけが読めなくなっていても、同じ1本を2回は渡さない
    if (arms.items.some((w) => w.uid === uid) || arms.keep.some((w) => w.uid === uid)) { arms = { ...arms, gifts: [...arms.gifts, id] }; done = true; continue; }
    if (arms.items.length >= BEAT_QUEST_WEAPON_BAG_MAX) continue;
    arms = { ...arms, items: [...arms.items, { uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, isNew: true }], gifts: [...arms.gifts, id] }; done = true;
    const sp = who === 'pick' ? s.starter && s.starter.pick : who === 'j1' ? mates[0] : '', free = (m) => { const row = Object.hasOwn(wield, beatQuestMemberKey(m)) ? wield[beatQuestMemberKey(m)] : []; for (let k = 0; k < slots; k++) if (!row[k]) return k; return -1; };
    const rank = (m) => (sp && m.sp === sp ? 2 : 0) + (beatQuestWeaponFormsOf(m.sp).includes(form) ? 1 : 0), to = team.filter((m) => free(m) >= 0 && beatQuestArmCanUse(m.sp, { uid, form })).sort((a, b) => rank(b) - rank(a) || free(a) - free(b))[0];
    if (to) wield = beatQuestArmEquip(wield, arms, beatQuestMemberKey(to), free(to), uid);
  }
  return done ? { arms, ...(wield !== s.armWield ? { armWield: wield } : {}) } : null;
};
// 話 no の武器を渡す。書けたら true
const beatQuestArmGiftTake = (no, when) => BEAT_QUEST_STORE.update((s) => beatQuestArmGiftGive(s, beatQuestArmGiftLeft(s.arms, no, when).map((g) => [no, g]), Math.max(no, beatQuestArmReachNow)));
// あとで渡す分: 終えた話のうち、まだ渡していない武器をまとめて。戦いの途中では渡さない(戦いの中の技が変わらないように)
//   now … 今勝った話。勝った後に渡す武器が入ったら、終わりのお話の頭に場面を足す(beatQuestLiveStoryOf)
const beatQuestArmGiftFresh = new Set();
const beatQuestArmGiftLate = async (story, now = 0) => {
  const cleared = (story && story.cleared) || []; if (!cleared.length) return false;
  const due = now ? beatQuestArmGiftLeft(BEAT_QUEST_STORE.get().arms, now, 'after') : []; beatQuestArmGiftFresh.clear();
  const ok = await BEAT_QUEST_STORE.update((s) => (s.battle && !s.battle.over ? null : beatQuestArmGiftGive(s, cleared.flatMap((no) => beatQuestArmGiftLeft(s.arms, no).map((g) => [no, g])), beatQuestArmReach(story))));
  if (ok && due.length && !beatQuestArmGiftLeft(BEAT_QUEST_STORE.get().arms, now, 'after').length) beatQuestArmGiftFresh.add(now);
  return ok;
};
// 次の敵が山場で、まだ受け取っていない武器がある時だけ、その話の番号
const beatQuestArmGiftDue = (s) => {
  const run = s && s.battle && s.battle.run; if (!run || !run.story || run.nextPhase || run.step + 1 !== run.foes.length - 1 || !s.armOk) return 0;
  return s.arms.items.length < BEAT_QUEST_WEAPON_BAG_MAX && beatQuestArmGiftLeft(s.arms, run.story, 'before').length ? run.story : 0;
};
// 戦いと戦いの間に流す場面(1回の戦いの道のりで1度だけ)。mid … 1戦目の後(第1話)/ gift … 山場の前(第1話はボスの前の文も続けて流す)
//   お話を初めて進めている時だけ。負けてやり直した時は、この画面を開いている間に見た分を流さない(保存はしない)
const beatQuestSceneSeen = new Set();
const beatQuestRunScene = (s) => {
  const run = s && s.battle && s.battle.run, at = run && run.story && !run.nextPhase && !run.train ? beatQuestStoryAt(run.story) : null; if (!at) return null;
  const no = run.story, next = run.step + 1, last = run.foes.length - 1, split = run.firstClear === true && !run.replayPlan && Array.isArray(at.ep.mid), id = (k) => `bq_ch${at.ch.chapter}_ep${at.ep.no}_${k}`;
  if (split && next === 1 && last > 1 && !beatQuestSceneSeen.has(`${no}-mid`)) return { id: id('mid'), key: `${no}-mid`, no: 0 };
  const gift = beatQuestArmGiftDue(s); if (next !== last) return null;
  return gift || (split && !beatQuestSceneSeen.has(`${no}-boss`)) ? { id: id('gift'), key: `${no}-boss`, no: gift } : null;
};
// 「次の戦いへ」: 流す場面があれば、場面 → 武器を渡す → 次の戦い。武器を書けなくても戦いへ進む
let beatQuestRunGoBusy = false;
const beatQuestRunGo = () => {
  const x = beatQuestRunScene(BEAT_QUEST_STORE.get()); if (!x) { void beatQuestRunAdvance(); return; }
  if (beatQuestRunGoBusy) return; beatQuestRunGoBusy = true;
  beatQuestPlayStory(x.id, () => { beatQuestSceneSeen.add(x.key); void (x.no ? beatQuestArmGiftTake(x.no, 'before').catch(() => false) : Promise.resolve()).then(() => beatQuestRunAdvance()).finally(() => { beatQuestRunGoBusy = false; }); });
};

// 台詞は data/assistants.js の BEAT_QUEST_ARM_GIFT_LINES(お話の台本の置き場)
const beatQuestArmGiftScript = (no, when = 'before') => {
  const key = when === 'after' ? `${no}after` : no, rows = Object.hasOwn(BEAT_QUEST_ARM_GIFT_LINES, key) ? BEAT_QUEST_ARM_GIFT_LINES[key] : [], forms = beatQuestArmGiftsOf(no, when).map(([form]) => form);
  return beatQuestStarterApply(rows.map(([who, e, t, fx]) => (who ? { who, e, t, ...(fx ? { fxText: fx, holdMs: 2000 } : {}) } : { band: true, fxText: fx, weaponArt: forms, holdMs: 2000 })));
};
// 「槍を手に入れた」の札の上に、受け取った武器を光らせて大きく出す(社長 r1223-340)。低い横画面では札の左横に出す
const BQGIFT_CSS = `
.bqgift{position:absolute;left:0;right:0;bottom:calc(100% + 10px);height:190px;display:flex;justify-content:center;gap:4px;pointer-events:none}
.bqgift span{position:relative;flex:0 1 190px;min-width:0;height:190px;animation:bqgiftIn .5s cubic-bezier(.2,1.5,.4,1) both}.bqgift span+span{animation-delay:.18s}
.bqgift i{position:absolute;inset:-14%;background:repeating-conic-gradient(#ffe9a0 0 9deg,#ffe9a000 9deg 22.5deg);-webkit-mask:radial-gradient(circle,#000 18%,#0009 38%,#0000 68%);mask:radial-gradient(circle,#000 18%,#0009 38%,#0000 68%);animation:bqgiftTurn 14s linear infinite}
.bqgift img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 0 3px #fff) drop-shadow(0 0 10px #ffd34d) drop-shadow(0 4px 3px #0008)}
@keyframes bqgiftIn{from{transform:scale(.2) rotate(-24deg);opacity:0}}@keyframes bqgiftTurn{to{transform:rotate(1turn)}}
@media(orientation:landscape) and (max-height:560px){.bqgift{left:auto;right:calc(100% + 14px);bottom:auto;top:0;height:150px}.bqgift span{flex:0 0 150px;height:150px}}
[data-mh-view-rotation="true"] .bqgift{left:auto;right:calc(100% + 14px);bottom:auto;top:0;height:150px}[data-mh-view-rotation="true"] .bqgift span{flex:0 0 150px;height:150px}
@media(prefers-reduced-motion:reduce){.bqgift *{animation:none!important}}`;
const BeatQuestGiftArt = ({ forms }) => (<div className="bqgift" data-beat-quest-gift-art><style>{BQGIFT_CSS}</style>{forms.map((form) => <span key={form}><i /><img src={bqgWeaponArt({ form, rarity: 'N', tier: 1, plus: 0 })} alt={beatQuestArmKindName({ form })} draggable={false} /></span>)}</div>);

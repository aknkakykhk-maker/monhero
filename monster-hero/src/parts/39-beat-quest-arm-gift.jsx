// ── ビートクエスト: お話で新しい武器を受け取る(社長 12/24・r1223-261 の台詞のまま。資料 WEAPON-SCENES.md) ──
// 山場の敵の前に場面を流し、終わったら武器を渡して、空いている枠へ持たせる。第3話の大剣だけは勝った後。
// 渡した印は、武器の箱(mh_beat_quest_open_weapons_v3)の gifts に、武器と同じ1回の書き込みで残す。武器だけ・印だけが残る事はない。
// 武器の記録が読めない端末・持ち物がいっぱいの時は、何も書かずに先へ進む(経験値とお話の進みは別の記録なので、いつもどおり入る)。
//   終えた話なのに印の無い武器は「あとで渡す」分で、読める時に beatQuestArmGiftLate が渡す。
// [武器の種類, 渡す相手(pick 相棒・j1 1体目の仲間・無ければ得意な子から), 時(before 山場の前・after 勝った後)]
const BEAT_QUEST_ARM_GIFTS = Object.freeze({
  1: [['spear', 'pick', 'before']], 2: [['bell', 'pick', 'before']], 3: [['axe', '', 'before'], ['greatsword', '', 'after']], 4: [['fan', '', 'before']], 5: [['gauntlet', '', 'before']],
  6: [['sword', '', 'before'], ['katana', '', 'before']], 7: [['flute', '', 'before']], 8: [['hammer', '', 'before']], 9: [['whip', '', 'before']], 10: [['scythe', '', 'before']],
  11: [['dagger', '', 'before']], 12: [['chakram', '', 'before']], 13: [['claw', '', 'before']], 14: [['tome', '', 'before']],
  15: [['stick', '', 'before']], 16: [['bow', '', 'before']], 18: [['staff', '', 'before']],
});
// 受け取った1本の品名(社長 r1226-295)。お話に出てくる物の名前。uid(gift-話-種類)で引くだけで、保存には書かない
const BEAT_QUEST_ARM_GIFT_NAMES = Object.freeze({ '1:spear': 'お城の古槍', '2:bell': 'もちまるの店鈴', '3:axe': '祭りの火おこし斧', '3:greatsword': '祭りやぐらの大剣', '4:fan': '粉ひきの大扇', '5:gauntlet': 'かかしの手甲', '6:sword': '舞い手の剣', '6:katana': '舞い手の刀', '7:flute': '忘れられた笛', '8:hammer': '楽団の大太鼓槌', '9:whip': '黒羽の興行鞭', '10:scythe': '初刈りの鎌',
  '11:dagger': '網切りの短剣', '12:chakram': '灯台の投げ輪', '13:claw': '荷ほどきのかぎ爪', '14:tome': '角の硬い攻略本',
  '15:stick': '船べりのばち', '16:bow': '綱渡しの弓', '18:staff': '宿の窓ふき棒',
});
const beatQuestArmGiftName = (w) => { const m = /^gift-(\d+)-([a-z]+)$/.exec(String((w && w.uid) || '')), id = m && `${m[1]}:${m[2]}`; return id && m[2] === w.form && Object.hasOwn(BEAT_QUEST_ARM_GIFT_NAMES, id) ? BEAT_QUEST_ARM_GIFT_NAMES[id] : ''; };
const beatQuestArmGiftId = (no, form) => `${no}:${form}`;
const beatQuestArmGiftsOf = (no, when = '') => (Object.hasOwn(BEAT_QUEST_ARM_GIFTS, no) ? BEAT_QUEST_ARM_GIFTS[no] : []).filter((g) => !when || g[2] === when);
const beatQuestArmGiftLeft = (arms, no, when = '') => beatQuestArmGiftsOf(no, when).filter(([form]) => !arms.gifts.includes(beatQuestArmGiftId(no, form)));
// お話で名前を呼んで渡す相手(第1・2話 相棒)。ほかの話は空
const beatQuestArmGiftSpOf = (starter, who) => (!starter ? '' : who === 'pick' ? starter.pick : who === 'j1' ? beatQuestStarterMatesOf(starter.pick)[0] || '' : '');
// 渡した後の { arms, armWield }。渡す物が無い・書けない・入らない時は null。reach … 着いている話(開いている枠の数)
//   named … 場面で名前を呼んだ相手へ必ず持たせる(枠が埋まっていれば、開いている最後の枠と入れ替え、外した物は持ち物へ戻る)。あとで渡す分では、組んだ持ち方を変えない
const beatQuestArmGiftGive = (s, list, reach, named = false) => {
  if (!s || !s.armOk || !list.length) return null;
  let arms = s.arms, wield = s.armWield, done = false;
  const team = beatQuestFieldParty(s.party, s.starter).members, slots = beatQuestArmSlotsAt(reach);
  for (const [no, [form, who]] of list) {
    const id = beatQuestArmGiftId(no, form), uid = `gift-${no}-${form}`; if (arms.gifts.includes(id)) continue;
    // 印だけが読めなくなっていても、同じ1本を2回は渡さない
    if (arms.items.some((w) => w.uid === uid) || arms.keep.some((w) => w.uid === uid)) { arms = { ...arms, gifts: [...arms.gifts, id] }; done = true; continue; }
    if (arms.items.length >= BEAT_QUEST_WEAPON_BAG_MAX) continue;
    arms = { ...arms, items: [...arms.items, { uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, isNew: true }], gifts: [...arms.gifts, id] }; done = true;
    const sp = beatQuestArmGiftSpOf(s.starter, who), call = named && sp ? team.find((m) => m.sp === sp) : null, free = (m) => { const row = Object.hasOwn(wield, beatQuestMemberKey(m)) ? wield[beatQuestMemberKey(m)] : []; for (let k = 0; k < slots; k++) if (!row[k]) return k; return -1; };
    if (call && beatQuestArmCanUse(call.sp, { uid, form })) { const twin = beatQuestArmTwinAt(wield, arms, beatQuestMemberKey(call), call.sp, -1, uid); wield = beatQuestArmEquip(wield, arms, beatQuestMemberKey(call), twin >= 0 && twin < slots ? twin : free(call) >= 0 ? free(call) : slots - 1, uid); continue; } // 同じ技の武器を持っていたら、それと入れ替える。枠が埋まっていれば、開いている最後の枠と
    const rank = (m) => (sp && m.sp === sp ? 2 : 0) + (beatQuestWeaponFormsOf(m.sp).includes(form) ? 1 : 0), to = team.filter((m) => free(m) >= 0 && beatQuestArmCanUse(m.sp, { uid, form }) && beatQuestArmTwinAt(wield, arms, beatQuestMemberKey(m), m.sp, -1, uid) < 0).sort((a, b) => rank(b) - rank(a) || free(a) - free(b))[0];
    if (to) wield = beatQuestArmEquip(wield, arms, beatQuestMemberKey(to), free(to), uid);
  }
  return done ? { arms, ...(wield !== s.armWield ? { armWield: wield } : {}) } : null;
};
// 話 no の武器を渡した後の形(まだ書かない)。場面の文と、実際に渡す中身を同じ計算にする
const beatQuestArmGiftPlan = (s, no, when) => beatQuestArmGiftGive(s, beatQuestArmGiftLeft(s.arms, no, when).map((g) => [no, g]), Math.max(no, beatQuestArmReachNow), true);
// 話 no の武器を渡す。書けたら true
const beatQuestArmGiftTake = (no, when) => BEAT_QUEST_STORE.update((s) => beatQuestArmGiftPlan(s, no, when));
// あとで渡す分: 終えた話のうち、まだ渡していない武器をまとめて。戦いの途中では渡さない(戦いの中の技が変わらないように)
//   now … 今勝った話。勝った後に渡す武器が入ったら、終わりのお話の頭に場面を足す(beatQuestLiveStoryOf)
const beatQuestArmGiftFresh = new Set();
const beatQuestArmGiftLate = async (story, now = 0) => {
  const store = BEAT_QUEST_STORE, cleared = ((story && story.cleared) || []).filter((no) => no <= 10 || !beatQuestTrialForm()); if (!cleared.length) return false;
  const due = now ? beatQuestArmGiftLeft(BEAT_QUEST_STORE.get().arms, now, 'after') : []; beatQuestArmGiftFresh.clear();
  const ok = await BEAT_QUEST_STORE.update((s) => (s.battle && !s.battle.over ? null : beatQuestArmGiftGive(s, cleared.flatMap((no) => beatQuestArmGiftLeft(s.arms, no).map((g) => [no, g])), beatQuestArmReach(story))));
  if (ok && store===BEAT_QUEST_STORE && due.length && !beatQuestArmGiftLeft(BEAT_QUEST_STORE.get().arms, now, 'after').length) beatQuestArmGiftFresh.add(now);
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
// もらった武器を、自分で「装備する」を押して持たせる窓(r1226-234)。第1話を初めて進めている人で、案内をやめていない時だけ
//   渡し方と保存は beatQuestArmGiftTake のまま。返す値 true … この窓で渡し終えた。false … 窓を出さなかった・渡せなかった・途中で画面を離れた(呼び元が、今までどおり渡して進む)
const BEAT_QUEST_GIFT_WEAR = { on: null };
// 窓を出すか(お話の側が「手に入れた」の行を重ねて出さないためにも使う)
const beatQuestGiftWearOn = (no) => {
  const run = BEAT_QUEST_STORE.get().battle?.run;
  return no === 1 && !!run && run.firstClear === true && !!BEAT_QUEST_GIFT_WEAR.on && !!beatQuestGuideCache && !beatQuestGuideCache.stop;
};
const beatQuestGiftWear = (no) => {
  if (!beatQuestGiftWearOn(no)) return Promise.resolve(false);
  return new Promise((done) => BEAT_QUEST_GIFT_WEAR.on({ no, done }));
};
// 港では受け取りと同時に、直前の戦いに持ち替え用の印を付ける。武器の持ち方を変えずに進むこともできる。
const beatQuestPortGift = (s, no) => {
  const b = s.battle; if (!b || b.over !== 'win' || beatQuestArmGiftDue(s) !== no) return null;
  const patch = beatQuestArmGiftPlan(s, no, 'before');
  if (!patch || patch.arms.items.length === s.arms.items.length) return patch;
  return { ...patch, battle: { ...b, run: { ...b.run, portGift: patch.arms.items.at(-1).uid } } };
};
const beatQuestPortGo = (s, uid, key, slot) => {
  const b = s.battle, gift = s.arms.items.find((w) => w.uid === uid);
  if (!b || b.over !== 'win' || !b.run || b.run.portGift !== uid) return null;
  const field = beatQuestFieldParty(s.party, s.starter), to = field.members.find((m) => beatQuestMemberKey(m) === key);
  const change = key && slot >= 0;
  if (change && (!to || !beatQuestArmCanUse(to.sp, gift) || slot >= beatQuestArmSlotsAt(b.run.story) || beatQuestArmTwinAt(s.armWield, s.arms, key, to.sp, slot, uid) >= 0)) return null;
  const patch = change ? { armWield: beatQuestArmEquip(s.armWield, s.arms, key, slot, uid) } : {};
  const { portGift, ...run } = b.run;
  return { ...patch, battle: beatQuestRunNext({ ...b, run }, field, beatQuestEquipOf({ ...s, ...patch }, true)) };
};
// 「次の戦いへ」: 流す場面があれば、場面 → 武器を渡す → 次の戦い。武器を書けなくても戦いへ進む
let beatQuestRunGoBusy = false, beatQuestRunToldAt = '';
const beatQuestRunGo = async () => {
  const store = BEAT_QUEST_STORE, start = store.get();
  const here = () => store === BEAT_QUEST_STORE && (typeof beatQuestSlotJob === 'undefined' || !beatQuestSlotJob || beatQuestSlotJob.ready); // データを切り替えた後に、前のデータの続きを書かない
  // お話や、武器を装備する窓が済むまで、次の戦いへ進めない
  if (beatQuestRunGoBusy || start.battle?.run?.portGift) return;
  const x = beatQuestRunScene(start); if (!x) { void beatQuestRunAdvance(); return; }
  // 同じ戦いの後でもう見たお話(次の戦いへ替えられずに、もう一度押した時)は流し直さず、武器を渡す所から
  const at = `${start.battle.run.seed}|${start.battle.run.step}|${x.key}`, told = beatQuestRunToldAt === at;
  // お話の写し(切り替えの演出が閉じるまで持つ)は、武器を装備する窓が出る時は、窓が閉じてから。先に置くと、写しが窓の後ろに残る
  beatQuestRunGoBusy = true;
  if (typeof beatQuestEncounterWarm === 'function') beatQuestEncounterWarm(beatQuestCutNextFoe(BEAT_QUEST_STORE.get().battle));
  const after = async () => { try {
    const port = beatQuestPortEpisode(x.no), wear = !!x.no && beatQuestGiftWearOn(x.no);
    const restore = !port && beatQuestCutHold(wear, true);
    beatQuestSceneSeen.add(x.key); beatQuestRunToldAt = at;
    const gift = port ? BEAT_QUEST_STORE.update((s) => beatQuestPortGift(s, x.no)) : x.no ? beatQuestGiftWear(x.no).then((done) => done || here() && beatQuestArmGiftTake(x.no, 'before')) : Promise.resolve();
    await gift.catch(() => false);
    if (!here()) return;
    if (wear && restore) restore();
    const b = BEAT_QUEST_STORE.get().battle;
    if (b && !b.run?.portGift && b.run?.story === start.battle?.run?.story && b.run?.step === start.battle?.run?.step) await beatQuestRunAdvance();
  } catch (_) { /* 途中で失敗しても、もう一度押せるようにする */ } finally { if (here()) beatQuestRunGoBusy = false; } };
  if (told) void after(); else beatQuestPlayStory(x.id, () => { void after(); });
};

// 台詞は data/assistants.js の BEAT_QUEST_ARM_GIFT_LINES(お話の台本の置き場)
//   read … クリア後の読み返し(武器は渡さない・記録も見ない)。遊んでいる時の知らせは、実際に技が増える分だけ書く(枠が空いていなければ「手に入れた」だけ)
const beatQuestArmGiftNote = (text, no, when) => {
  const s = BEAT_QUEST_STORE.get(), plan = beatQuestArmGiftPlan(s, no, when), wield = plan && plan.armWield; if (!plan) return text;
  const team = beatQuestFieldParty(s.party, s.starter).members;
  const n = beatQuestArmGiftsOf(no, when).filter(([form, who]) => { const uid = `gift-${no}-${form}`, sp = beatQuestArmGiftSpOf(s.starter, who), to = team.find((m) => ((wield || s.armWield)[beatQuestMemberKey(m)] || []).includes(uid)); return to && (!sp || to.sp === sp); }).length;
  return text.replace(/(?:\{\w+\}の)?技が\d+つ増えた！/, (x) => (n ? x.replace(/\d+/, n) : ''));
};
// 武器を装備する窓が、この後に出るか。窓の側(beatQuestGiftWearOn)がまだ無い版では出ない
const beatQuestGiftWindowOn = (no) => (typeof beatQuestGiftWearOn === 'function' ? !!beatQuestGiftWearOn(no) : false);
const beatQuestArmGiftScript = (no, when = 'before', read = false) => {
  // もらった武器の窓(案内の側)が「手に入れた」を出す時は、お話の側の同じ札を外す(読み返しでは外さない)
  const shown = !read && when === 'before' && (beatQuestPortEpisode(no) || beatQuestGiftWindowOn(no));
  const key = when === 'after' ? `${no}after` : no, rows = (Object.hasOwn(BEAT_QUEST_ARM_GIFT_LINES, key) ? BEAT_QUEST_ARM_GIFT_LINES[key] : []).filter(([who]) => who || !shown), forms = beatQuestArmGiftsOf(no, when).map(([form]) => form);
  const own = !beatQuestPortEpisode(no) && (beatQuestStoryAt(no) || {}).ep, first = own && own.giftFirst ? { stand: 'auto' } : {}; // ボスより先に流す話は、話している人を立たせる
  return beatQuestStarterApply(rows.map(([who, e, t, fx, mood], i) => (who ? { ...(i ? {} : first), who, e, t, ...(mood ? { mood } : {}), ...(fx ? { fxText: fx, holdMs: 2000 } : {}) } : { band: true, fxText: read ? fx : beatQuestArmGiftNote(fx, no, when), weaponArt: forms, holdMs: 2000 })));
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
const BeatQuestGiftArt = ({ forms }) => (<div className="bqgift" data-beat-quest-gift-art><ViewCss>{BQGIFT_CSS}</ViewCss>{forms.map((form) => <span key={form}><i /><img src={bqgWeaponArt({ form, rarity: 'N', tier: 1, plus: 0 })} alt={beatQuestArmKindName({ form })} draggable={false} /></span>)}</div>);

// 港の受け取り。枠が埋まっていても、山場へ入る前にその場で持ち替えられる。
const BeatQuestPortGiftSheet = ({ st }) => {
  const run = st.battle.run, uid = run.portGift, w = st.arms.items.find((x) => x.uid === uid);
  const team = beatQuestFieldParty(st.party, st.starter).members;
  const row = (m) => st.armWield[beatQuestMemberKey(m)] || [], held = team.find((m) => row(m).includes(uid));
  const [member, setMember] = React.useState(held || team[0]), [slot, setSlot] = React.useState(-1);
  const [bad, setBad] = React.useState(false), busy = React.useRef(false);
  const key = beatQuestMemberKey(member), change = slot >= 0 && row(member)[slot] !== uid;
  const go = async (wear) => {
    if (busy.current) return;
    busy.current = true;
    const ok = await BEAT_QUEST_STORE.update((s) => beatQuestPortGo(s, uid, wear ? key : '', slot)).catch(() => false);
    if (!ok) { setBad(true); busy.current = false; }
  };
  const name = (m) => m.name || beatQuestMonName(m.sp), t = w && beatQuestArmTech(w, member.sp);
  const gain = BEAT_QUEST_ARM_GIFT_LINES[run.story]?.find(([who]) => !who)?.[3];
  return <ModalSheet stone="violet" title={w && gain ? gain : '持ち替え'} dataProps={{ 'data-beat-quest-port-gift': run.story }}
    footer={<><PlateButton thin={change} data-beat-quest-gift-go onClick={() => void go(false)}>{held ? '今の装備で進む' : '持ち替えず進む'}</PlateButton>
      {change ? <PlateButton data-beat-quest-gift-equip onClick={() => void go(true)}>持たせて進む</PlateButton> : null}</>}>
    <style>{`
      [data-beat-quest-port-gift] .mh-msheet-bd{container-type:inline-size}
      [data-beat-quest-port-gift] .mh-msheet-ft .mhg-plate{min-width:0;padding:0 8px;font-size:13px}
      .bqpg{display:grid;align-items:center;gap:12px;font-size:13px;font-weight:700;line-height:1.5}
      .bqpg .item{display:grid;grid-template-columns:76px 1fr;align-items:center;gap:8px}
      .bqpg .item .bqgift{position:relative;inset:auto;width:76px;height:76px}
      .bqpg .item .bqgift span{flex-basis:100%;height:100%}
      .bqpg .item strong{display:block;font-size:16px;color:#fde047}
      .bqpg .team,.bqpg .slots{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:8px}
      .bqpg .slots{grid-template-columns:repeat(2,minmax(0,1fr))}
      [data-beat-quest-port-gift] .bqpg .mhg-plate{min-width:0;padding:4px;font-size:13px;min-height:54px}
      .bqpg .mhg-plate>span{display:block;min-width:0;line-height:1.3}
      .bqpg .team img{width:28px;height:28px;object-fit:contain}
      .bqpg .team .mhg-plate{height:auto;flex-direction:column;gap:4px}
      .bqpg .team .mhg-plate>span:last-child{max-width:100%;white-space:normal;overflow-wrap:anywhere;text-wrap:balance;font-size:clamp(12px,4.5cqi,15px)}
      .bqpg .slots small{display:block;font-size:11px;font-weight:700}
      @container (min-width:460px){.bqpg{grid-template-columns:2fr 3fr}.bqpg .item{grid-template-columns:1fr;text-align:center}.bqpg .item .bqgift{margin:auto;width:96px;height:96px}}
    `}</style>
    {w ? <div className="bqpg">
      <div className="item"><BeatQuestGiftArt forms={[w.form]} /><div><strong>{t.name}</strong><span>{t.say}</span>{run.story === 12 ? <div>鞭の後に投げ輪</div> : null}<div>技ランク {t.rank}・ガッツ {t.guts}</div></div></div>
      <div><b>{held ? `${name(held)}が装備中` : '持ち物に追加済み'}</b>　仲間と枠を選択
        <div className="team">{team.map((m) => <PlateButton key={beatQuestMemberKey(m)} thin={key !== beatQuestMemberKey(m)} aria-pressed={key === beatQuestMemberKey(m)} data-beat-quest-gift-member={m.sp} icon={<BeatQuestFace m={m} size={28} />} onClick={() => { setMember(m); setSlot(-1); }}>{name(m)}</PlateButton>)}</div>
        <div className="slots">{BQA_NAMES.map((label, i) => {
          const old = st.arms.items.find((x) => x.uid === row(member)[i]);
          return <PlateButton key={i} disabled={!beatQuestArmCanUse(member.sp, w) || beatQuestArmTwinAt(st.armWield, st.arms, key, member.sp, i, uid) >= 0} thin={slot !== i} data-beat-quest-gift-slot={i} aria-pressed={slot === i} icon={old ? <GameIcon src={bqgWeaponArt(old)} size={28} /> : null} onClick={() => setSlot(slot === i ? -1 : i)}>{label}<small>{old ? beatQuestArmKindName(old) : '空き'}</small></PlateButton>;
        })}</div>
      </div>
    </div> : null}
    {bad ? <p role="alert">持ち替えを保存できませんでした。</p> : null}
  </ModalSheet>;
};

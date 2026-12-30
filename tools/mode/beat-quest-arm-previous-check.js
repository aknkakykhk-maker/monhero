// 13317a2e の本体で、古い技の選択を残した第8話の1戦目を終えて保存した検査用データ。
// 検査用の空のブラウザでだけ実行する。読み込みと技の選択は本体の保存処理を通す。
module.exports = async function previousArmCheck(page) {
  const fixture = require('./beat-quest-arm-previous.json');
  return page.evaluate(async ({ save, start }) => {
    const check = (v, message) => { if (!v) throw Error(message); };
    for (const [k, v] of Object.entries(save)) localStorage.setItem(k, JSON.stringify(v));
    await BEAT_QUEST_STORE.load();
    await beatQuestStoryLoad();
    const s = BEAT_QUEST_STORE.get(), party = s.party;
    const items = save[BEAT_QUEST_ARMS_KEY].items, worn = save[BEAT_QUEST_ARM_WIELD_KEY];
    check(s.arms.items.length === 8, '武器の本数 ' + s.arms.items.length);
    check(JSON.stringify(beatQuestArmsForSave(s.arms).items) === JSON.stringify(items), '武器が変わった');
    check(JSON.stringify(s.armWield) === JSON.stringify(worn), '装備が変わった');
    const rec = beatQuestResumeNormalize(save[BEAT_QUEST_RESUME_KEY]), b = beatQuestResumeBattle(s, rec);
    check(b && b.run.step === 0 && b.over === 'win', '1戦目から復元できない');
    const next = beatQuestRunNext(b, party, beatQuestEquipOf(s, true));
    check(next.run.step === 1 && !next.over && next.run.exp === rec.exp, '2戦目に進めない');
    const after = next.members.map((m) => m.techs.map((id) => [id, beatQuestTechById(m.sp, id, m).name]));
    check(after[0][0][1] === '先陣突破' && after[0][1][1] === '一番駆け', '旧版の槍から伝説の技を引けない');
    check(after.every((l) => l.length && l.length <= 4 && l.every(([id, n]) => n && id !== 'wq:old:n')), '古い技が残った');
    const set = () => { const st = BEAT_QUEST_STORE.get(); return beatQuestArmTechSet(st.party, beatQuestEquipOf(st, true), 0); };
    const toggle = async (id) => {
      const x = set(), ids = beatQuestArmTechPick(x, null, id, true);
      check(ids && await beatQuestSetTechs('Tiger', ids), '技の保存に失敗 ' + id);
      await BEAT_QUEST_STORE.load();
      check(set().list.map((t) => t.id).join() === ids.map((v) => v.replace(/^wa:own:/, '')).join(), '選択が残らない');
    };
    await toggle(after[0][0][0]);
    await toggle('sk-0386');
    await toggle(after[0][1][0]);
    await toggle(after[0][1][0]);
    for (const t of set().arms) await toggle(t.id);
    check(!set().arms.length && set().own.length === 1, '武器を持ったまま自分の技だけにできない');
    await toggle(after[0][1][0]);
    await toggle(after[0][0][0]);
    check(set().arms.length === 2 && JSON.stringify(BEAT_QUEST_STORE.get().armWield) === JSON.stringify(worn), '伝説の2技を選び直せない');
    return { start, after, worn, items, step: next.run.step, exp: rec.exp, picked: set().list.map((t) => t.name) };
  }, fixture);
};

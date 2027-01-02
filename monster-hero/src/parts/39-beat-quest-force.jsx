// ==================== ビートクエストの総合力(社長 r1223-895) ====================
// 1体の強さを1つの数字にした物。モンヒロバトルの総合力とは別の数字。保存しない(毎回、戦いの計算から出す)
//   総合力 = √(攻めの強さ × 耐える強さ) × 素早さ × 武器
//   攻め・耐える・素早さは、戦いの式(BEAT_QUEST_FORMULA)で使う攻撃・防御・ライフ・素早さから。Lv・防具・刻印の分は、その数字にもう入っているので足さない
//   武器は、能力の数字に出ない分(技が増える・技の威力が伸びる・回復する)だけを、下の表で足す
// 表の数は、同じ隊で1つずつ変えて「どれだけ強い敵に勝てるか」を測って決めた(docs/progress/beat-quest-dan-894-2026-12-26/README.md)
const BEAT_QUEST_FORCE = Object.freeze({
  bare: 0.83, each: 0.17, grow: 0.335, // 武器の倍率 = bare + 武器1本ごとに(each + grow × 威力が基準からいくつ伸びたか)。基準威力の1本で 1。種類ごとの元の威力の差も入る(窓口 12/27)
  form: Object.freeze({ bell: 0.076, flute: 0.67 }), // 最大ライフの割合で回復する武器の上乗せ。1体が2本持っても1回だけ。鈴の回復は本数を増やしても重ならず、笛は撃った数だけ回復するので、分けて測って決めた(12/26 測り直し)
  power: 12, // ランク1の攻撃技の基準威力
  spd: 0.1, spdRef: 50,
});
// m … 戦いの隊員(beatQuestTurnStart の members の1つ)
const beatQuestForceOf = (m) => {
  if (!m) return 0;
  const F = BEAT_QUEST_FORMULA, W = BEAT_QUEST_FORCE, n = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d), atk = Math.max(n(m.pow), n(m.wise));
  const hit = F.atkBase + atk * F.atkStat, life = n(m.hpMax) * (F.defRef + n(m.tough) * F.defTough + atk * F.defSame) / F.defRef;
  const arms = Object.values(m.wt || {}).filter((t) => t && !String(t.id).endsWith(':2') && beatQuestArmRoleOf(t.form)), kinds = new Set(arms.map((t) => (!beatQuestArmBySp(t) ? t.form : beatQuestArmHasFx(t, ['regen']) ? 'bell' : beatQuestArmHasFx(t, ['heal', 'revive']) ? (t.form === 'flute' ? 'flute' : 'bell') : ''))); // 28体は、回復する技だけを数える
  // 武器1本の分: 基準威力で each。威力が大きいほど必ず大きい(基準より下は二乗でなだらかに・上は grow の傾きで。つなぎ目の傾きは同じ)。だから、技の威力が上がる持ち替えで総合力は下がらない
  //   味方だけを助ける技は威力が無いので、技ランクの基準威力に育ちの倍率(up)を掛ける
  const one = (t) => { const x = t.help ? (t.armRole ? n(t.up, 1) * [12, 17, 23, 31][Math.max(1, Math.min(4, n(t.rank, 1))) - 1] / W.power : n(t.up, 1)) : n(t.power) / W.power; return x < 1 ? W.each * x * x : W.each + W.grow * (x - 1); };
  const arm = W.bare + arms.reduce((x, t) => x + one(t), 0) + Object.keys(W.form).reduce((x, k) => x + (kinds.has(k) ? W.form[k] : 0), 0);
  return Math.round(Math.sqrt(Math.max(0, hit * life)) * (Math.max(1, n(m.speed, W.spdRef)) / W.spdRef) ** W.spd * arm);
};
const beatQuestForceSum = (members) => (Array.isArray(members) ? members : []).reduce((x, m) => x + beatQuestForceOf(m), 0);
// 今の隊が、戦いに出た時の隊員(総合力を出すためだけに作る。戦いは始めない)
const beatQuestForceTeam = (party, equip) => beatQuestTurnStart({ party, boss: beatQuestStoryBossOf(1), tier: 2, equip, progression: true }).members;
// 推奨の総合力: 推奨 Lv の、体験版の3体が、その話までにもらう武器だけを持った隊(防具なし)。3体そろうまで(第1〜4話)は、相棒3通りの隊の平均。ボスの強さを決めた時と同じ隊(tools/mode/beat-quest-arm-balance.js)なので、手で1つずつ書かずに済む
//   lv … 推奨 Lv(物語は話の番号・修行は選んだ Lv)/ size … 戦いに出る数(第1・2話は1体・第3・4話は2体)
//   got … その話の山場の前にもらう武器を、もう持っているか。まだなら、その武器を除いた隊と比べる(第1・2話は武器1本の差が大きく、もらう前の手下の戦いだけむずかしくなるため・窓口 12/26)
const beatQuestForceNeed = (() => {
  const cache = new Map(), PLUS = [0, 0, 1, 2, 2, 3, 3, 4, 4, 5];
  return (lv, size = 3, got = true) => {
    const no = Math.max(1, Math.round(Number(lv)) || 1), n = Math.max(1, Math.min(3, size)), key = `${no}|${n}|${got ? 1 : 0}`;
    if (!cache.has(key)) {
      let exp = 0; for (let l = 1; l < no; l++) exp += beatQuestExpToNext(l);
      // 山場の後にもらう武器(大剣)は、空いた枠が無く袋に入ったままになるので数えない(数えると、だれも届かない推奨になる)
      const slots = beatQuestArmSlotsAt(no), forms = [];
      for (let k = 1; k <= Math.min(10, no); k++) forms.push(...(got || k < no ? beatQuestArmGiftsOf(k, 'before').map(([f]) => f) : []));
      const use = forms.slice(0, n * slots), plus = no <= 10 ? PLUS[no - 1] : Math.min(10, 5 + Math.floor((no - 10) / 2));
      const arms = beatQuestNormalizeArms({ items: use.map((form, i) => ({ uid: `n${i}`, form, rarity: 'N', tier: 1, plus, dup: 0 })) }); arms.items = arms.items.map((w) => ({ ...w, was: true })); // 技の強さは限界突破の前の数え方(beatQuestArmTechWas)
      const sumOf = (sps) => {
        const members = sps.map((sp) => ({ sp, exp })), armWield = {};
        members.forEach((m, i) => { armWield[beatQuestMemberKey(m)] = Array.from({ length: BEAT_QUEST_ARM_SLOTS }, (_, s) => (use[i + s * n] ? `n${i + s * n}` : null)); });
        return beatQuestForceSum(beatQuestForceTeam({ members, bank: {}, techs: {} }, { gear: { items: [] }, loadout: {}, arms, armWield, armSlots: slots }));
      };
      // 3体そろうまでは、相棒にどれを選んだかで隊が違う。1体を基準にすると、ほかを選んだ人だけむずかしくなるので、3通りの平均にする
      const T = BEAT_QUEST_TRIAL_TEAM, teams = n >= T.length ? [T.slice(0, n)] : T.map((_, r) => Array.from({ length: n }, (_x, i) => T[(r + i) % T.length]));
      cache.set(key, Math.round(teams.reduce((x, sps) => x + sumOf(sps), 0) / teams.length));
    }
    return cache.get(key);
  };
})();
// その話(修行は Lv と同じ番号の話)の山場の前にもらう武器を、もう持っているか。地図と戦いで同じ物を使う。やり直しや2回目からは持っているので、入れた推奨と比べる
//   戦いで落ちた同じ種類の武器は数えない(お話で渡した印 arms.gifts を見る)
//   arms … 武器の箱(BEAT_QUEST_STORE の arms)。もらった物は付けていなくても、その種類を持っていれば「持っている」(外して弱くなった分は、そのまま数字に出す)
const beatQuestForceGot = (arms, no) => { const items = arms && Array.isArray(arms.items) ? arms.items : [], gifts = arms && Array.isArray(arms.gifts) ? arms.gifts : [], n = Math.max(1, Math.round(Number(no)) || 1); return beatQuestArmGiftsOf(n, 'before').every(([form]) => gifts.includes(beatQuestArmGiftId(n, form)) && items.some((w) => w && w.form === form)); };
// 見せる推奨(地図の札と、その話の周回)のうち、測った線で決めた話。書いていない話(第1〜8話)と修行は、beatQuestDanForce と同じ数
//   第9・10話 … 社長の決め(r1226-762)。前の 3,146〜3,546 は、育てていない隊で5回に4回勝てる線(約3,300・約4,700)より低かった
//   第11話から … 準備した人(アビリティ・防具とアクセの強化・道具あり)が、成績80%で5回に4回勝てる総合力(tools/mode/beat-quest-force-line.js で測った線)。第12・14話は壁なので、前後の話より高い(社長の決め)
//     2027-01-02 に、強さの見直し(r1226-930・敵はそのまま)の後の線へ測り直した(--samples 2 --back 10)。第2・3章は、準備した人にはどの話も楽(ほぼ100%勝つ)。本公開の前に敵を合わせ直したら、もう一度測る
//   敵の強さを変えたら測り直して、ここを合わせる(beat-quest-force-line-check.js が見張る)
const BEAT_QUEST_FORCE_LINE = Object.freeze({ 9: 3300, 10: 4700, 11: 6700, 12: 10000, 13: 9300, 14: 10200, 15: 9400, 16: 9450, 17: 9550, 18: 9800, 19: 9850, 20: 10300,
  21: 10400, 22: 10700, 23: 10900, 24: 11000, 25: 11300, 26: 11700, 27: 11800, 28: 12400, 29: 12700, 30: 12900 });
// 譜面の段を決める数。見せる推奨(上の表)とは分ける: 表に合わせて、譜面がむずかしくならないようにする(窓口 2027-01-01)
//   修行のLvは章をまたぐので、場所の章で区別する。第2章は、もらった武器と拾った装備での進み方(話数と同じLvで見積もった値との差は、後半ほど小さい)
const beatQuestDanRaw = (base, no, train, ch) => {
  if (train && ch !== 1) return ch === 2 && no >= 12 && no <= 40 ? Math.round(base * 1.08) : base;
  if (!train && no >= 11 && no <= 20) return Math.round(base * (1 + (21 - no) * .0085));
  return no >= 3 && no <= (train ? 16 : 10) ? Math.round(base * (1 + (no - 2) * 0.002)) : base;
};
// 強さの見直し(社長 r1226-930・931: 味方だけ強く・敵はそのまま)で、基準の隊(話ごとの強化つき)の総合力が増えた分を割り戻す。[話か Lv, 譜面の段の分, 見せる推奨の分]。間は線でつなぐ
//   譜面の段 … 強化していない人の「隊 ÷ 基準」が前と同じになる数。強化した人は、前より譜面がやさしくなる
//   見せる推奨 … 「勝てる強さ」なので、敵が同じなら味方の数が増えても変わらない。増えた分を全部戻す
const BEAT_QUEST_FORCE_SWELL = Object.freeze([[1, 1, 1.02], [2, 1.016, 1.025], [3, 1.016, 1.036], [4, 1.015, 1.048], [5, 1, 1.046], [6, 1, 1.057], [7, 1.008, 1.066], [8, 1.028, 1.095], [9, 1.028, 1.098], [10, 1.06, 1.142], [20, 1.06, 1.17], [40, 1.06, 1.131]]);
const beatQuestForceSwell = (no, col) => { const L = BEAT_QUEST_FORCE_SWELL, x = Math.max(1, Number(no) || 1), k = L.findIndex((r) => r[0] >= x); return k < 0 ? L[L.length - 1][col] : k === 0 ? L[0][col] : L[k - 1][col] + (L[k][col] - L[k - 1][col]) * (x - L[k - 1][0]) / (L[k][0] - L[k - 1][0]); };
const beatQuestDanForce = (base, no, train = false, ch = 1) => Math.round(beatQuestDanRaw(base, no, train, ch) / beatQuestForceSwell(no, 1));
const beatQuestStoryForce = (base, no, train = false, ch = 1) => (!train && BEAT_QUEST_FORCE_LINE[no]) || Math.round(beatQuestDanRaw(base, no, train, ch) / beatQuestForceSwell(no, 2));
// 戦いから、物語・修行の段の決め手 { ratio: 隊の総合力 ÷ 推奨, ch: 章, no: 話 } を出す。物語・修行でなければ null
const beatQuestDanStory = (b, arms) => {
  const run = b && b.run; if (!run || !(run.story || run.train)) return null;
  const members = Array.isArray(b.members) ? b.members : [], lv = Number(run.trainLv) || Number(run.story) || 1;
  const need = beatQuestDanForce(beatQuestForceNeed(lv, members.length, beatQuestForceGot(arms, lv)), lv, !!run.train, run.ch);
  return { ratio: need > 0 && members.length ? beatQuestForceSum(members) / need : 1, ch: Number(run.ch) || 1, no: Number(run.story) || Number(run.trainLv) || 0, ...(beatQuestLessonFight(run) === 1 ? { tap: true } : {}) /* はじめての1戦目は、叩くだけの譜面 */ };
};

// 2027-01-02 の装備の強さの見直し(r1226-930)の前と比べる、決まった隊と品。控え ../beat-quest-gear-before.json は、見直しの前の本体(main d398399f)でこれを回した数
//   控えを作り直すのは、前の本体の道具で: node tools/mode/lib/beat-quest-gear-before.js <前の本体のフォルダ>(今の本体で作り直すと、検査の意味が無くなる)
'use strict';
const crypto = require('crypto'), FORMS = 'cannon knuckle mirror flag greatsword axe staff spear katana sword bow scythe chakram claw dagger hammer whip gauntlet stick fan baton tome bell flute'.split(' '), TEAM = ['Mocchi', 'Tiger', 'Suezo'];
const member = (J, sp, lv, arms, extra = {}) => { let exp = 0; for (let l = 1; l < lv; l++) exp += J.beatQuestExpToNext(l); const m = { sp, exp }, key = J.beatQuestMemberKey(m);
  return J.beatQuestTurnStart({ party: { members: [m], bank: {}, techs: {} }, boss: J.beatQuestStoryBossOf(1), tier: 2, progression: true, equip: { gear: { items: [] }, loadout: {}, arms: J.beatQuestNormalizeArms({ items: arms.map((w, i) => ({ uid: `a${i}`, dup: 0, ...w })) }), armWield: { [key]: [0, 1, 2, 3].map((i) => (arms[i] ? `a${i}` : null)) }, armSlots: 4, ...extra } }).members[0]; };
// 武器を2〜4本持った隊員。回復の武器(鈴・笛)どうし、回復の武器とふつうの武器、くじ。強化なしと強化ありの両方
const people = () => {
  const out = [], w = (form, plus = 0, rarity = 'N', tier = 1) => ({ form, plus, rarity, tier });
  for (const sp of TEAM) for (const lv of [1, 5, 10, 18]) { for (const f of FORMS) for (const heal of ['bell', 'flute']) if (f !== heal) out.push([sp, lv, [w(heal), w(f)]]); out.push([sp, lv, [w('bell'), w('flute'), w('dagger'), w('claw')]]); }
  let x = 20270102; const r = () => ((x = (x * 1103515245 + 12345) >>> 0) / 4294967296), pick = (a) => a[Math.floor(r() * a.length)];
  for (let i = 0; i < 600; i++) { const n = 2 + Math.floor(r() * 3), own = []; while (own.length < n) { const f = pick(FORMS); if (!own.includes(f)) own.push(f); } const sp = pick(TEAM), lv = 1 + Math.floor(r() * 20); out.push([sp, lv, own.map((f) => w(f, Math.floor(r() * 11), pick(['N', 'N', 'U', 'R', 'L']), 1 + Math.floor(r() * 4)))]); }
  return out;
};
const force = (J) => people().map(([sp, lv, arms]) => J.beatQuestForceOf(member(J, sp, lv, arms)));
// 点を競う所(equip.weekly)の、武器を持った隊員の能力と技の威力
const score = (J) => TEAM.flatMap((sp) => FORMS.flatMap((form) => [['N', 1, 0], ['U', 2, 7], ['L', 4, 10], ['R', 3, 14]].map(([rarity, tier, plus]) => { const m = member(J, sp, 8, [{ form, rarity, tier, plus }], { weekly: true }); return [m.pow, m.wise, m.hpMax, m.tough, m.speed, ...Object.values(m.wt).map((t) => [t.power, t.guts, t.up || 0, t.say])]; })));
// 今週のボスの、防具とアクセの効き目
const gear = (J) => { const out = [], m = { sp: 'Tiger', exp: 500 }, key = J.beatQuestMemberKey(m), party = { members: [m], bank: {}, techs: {} }, boss = J.beatQuestStoryBossOf(1);
  for (const base of Object.keys(J.BEAT_QUEST_GEAR_BY_ID)) for (let tier = 0; tier <= 14; tier++) for (const plus of [0, 1, 3, 5, 7, 10, 14, 20]) for (const star of [1, 2, 3]) for (const rarity of ['N', 'U', 'R', 'L']) {
    const x = { uid: tier ? 'bqa-x' : 'x', from: 'quest', base, plus, star, insc: [{ id: 'atk', v: 20 }, { id: 'outer', v: 11 }], ...(tier ? { armorTier: tier, rarity } : {}) };
    out.push(JSON.stringify(Object.entries(J.beatQuestTurnStart({ party, boss, tier: 2, equip: { weekly: true, gear: { items: [x] }, loadout: {}, common: { gear: { items: [x] }, loadout: { quest: { [key]: { [J.beatGearSlotOf(x)]: x.uid } } } } } }).members[0].fx || {}).sort()));
  } return out; };
const hash = (l) => crypto.createHash('sha256').update(l.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))).join('\n')).digest('hex').slice(0, 24);
module.exports = { people, force, score, gear, hash };
if (require.main === module) { const J = require(require('path').resolve(process.argv[2], 'tools/mode/beat-quest-measure')).measurePort({ journey: true }), g = gear(J); if (J.beatQuestItemFx) throw Error('見直しの後の本体では、控えを作らない'); require('fs').writeFileSync(require('path').join(__dirname, '../beat-quest-gear-before.json'), JSON.stringify({ note: '見直し(r1226-930)の前の本体で出した数。作り方は lib/beat-quest-gear-before.js', force: force(J), score: hash(score(J)), gear: hash(g), gearN: g.length }) + '\n'); console.log('控え', people().length, g.length); }

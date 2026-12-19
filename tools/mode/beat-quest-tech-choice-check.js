// 本体の計算と保存IDの読み方を使い、同名の候補を絞る動きを点検する。
// node tools/mode/beat-quest-tech-choice-check.js（実データ・実端末の保存・通信は使わない）
'use strict';
const a = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (p) => fs.readFileSync(path.join(root, 'monster-hero', p), 'utf8');
const part = (p) => read('src/parts/' + p + '.jsx');
const ally = read('data/ally-monsters.js');
const stub = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])].map((n) => 'var ' + n + '=' + JSON.stringify(n)).join(';');
const Q = vm.runInNewContext([stub, ally, read('data/assistant-masmon-techs.js'), part('39-beat-quest'), part('39-beat-quest-turn'), part('39-beat-quest-weapon'),
  '({ beatQuestTechsOf, beatQuestWeaponTechOf, beatQuestWeaponTechsMerged, BEAT_QUEST_TURN_BOSSES, beatQuestWeaponTechChoices, beatQuestLearnedTechs, beatQuestLoadout, beatQuestOwnTechs, beatQuestLostTechs, beatQuestTechSaveId, beatQuestTechSaveIds, beatQuestExpToNext, beatQuestNormalizeParty, beatQuestWeaponSpecies, beatQuestWeaponFormsOf, beatQuestWeaponMake, beatQuestWeaponState, beatQuestMemberWeaponTechs, beatQuestTurnStart, beatQuestTurnApply, beatQuestWeaponsAddFromLog, beatQuestTechStars, beatQuestTechRank, beatQuestTechById, beatQuestTechCost })',
].join('\n;\n'), { console });
const j = JSON.stringify, same = (x, y, desc) => a.equal(j(x), j(y), desc), ids = (a) => a.map((t) => t.id);
const sp = 'Mocchi', lv = 25;
const tech = (u, spec = {}) => Object.freeze({ id: 'wq:' + u + ':u', name: 'モッチ砲', from: 'weapon', power: 24, rank: 2, stars: 2, ...spec });
const main = tech('main'), sub1 = tech('sub1', { sub: true }), sub2 = tech('sub2', { sub: true }), sub3 = tech('sub3', { sub: true });
const unique = (extra, ...expected) => same(ids(Q.beatQuestWeaponTechChoices(Object.freeze(extra))), ids(expected));
const higherPower = tech('strong', { sub: true, power: 25, rank: 1, stars: 1 });
unique([main, sub1, higherPower], higherPower); // 威力が最優先
const higherRank = tech('rank4', { sub: true, rank: 4, stars: 1 });
unique([main, sub1, higherRank], higherRank); // 技の段が無い形では表示ランク
const stage1 = tech('stage1', { stage: 1, rank: 5, stars: 3 });
const stage2 = tech('stage2', { stage: 2, rank: 2, stars: 1, sub: true });
unique([stage1, stage2], stage2); // 段のある技はその段を使う
const higherStars = tech('stars3', { sub: true, stars: 3 });
unique([main, sub1, higherStars], higherStars);
unique([sub1, main, sub2, sub3], main); // 完全同点ならメイン、次にサブ順
unique([sub1, sub2, sub3], sub1);
unique([sub2, sub3], sub2);
unique([sub3, sub3], sub3); // 同じIDを二重に出さない
const other = tech('other', { name: '超狐火・星' }), other2 = tech('other2', { name: '超狐火' });
unique([other, sub1, main, other2], other, main, other2); // 別名の順と候補は変えない
unique([]);
console.log('OK 威力→段（なければランク）→★→メイン→サブ1/2/3・別名・同じID');

const own = Q.beatQuestOwnTechs(sp), oldOwn = own[0], second = own[1];
a.equal(own.length, 2);
const raw = Object.freeze([sub1, higherPower, other, other2]);
const saved = Object.freeze([sub1.id, oldOwn.id]);
const before = j({ raw, saved });
const loaded = (ss, ex) => ids(Q.beatQuestLoadout(sp, lv, ss, ex));
same(loaded(saved, raw), [higherPower.id, oldOwn.id]);
same(loaded(saved, [sub1, other, other2]), saved);
a(!Q.beatQuestLearnedTechs(sp, lv, raw).some((t) => t.id === sub1.id));
a(!Q.beatQuestLostTechs(sp, lv, saved, raw).length);
same(loaded([sub1.id, higherPower.id], raw), [higherPower.id]); // 同名分を自動でもう1枠にしない
const invalid = 'wq:unequipped:u';
a(Q.beatQuestLoadout(sp, lv, [sub1.id, invalid], raw)[1].auto);
same(Q.beatQuestTechSaveIds(sp, lv, saved, raw, [higherPower.id, oldOwn.id, other.id]), [...saved, other.id]);
same(Q.beatQuestTechSaveIds(sp, lv, saved, raw, [higherPower.id]), [sub1.id]); // 別の技を外す
same(Q.beatQuestTechSaveIds(sp, lv, saved, raw, [oldOwn.id]), [oldOwn.id]); // 明示的に同名の技を外す
same(Q.beatQuestTechSaveIds(sp, lv, [sub1.id, invalid], raw, [higherPower.id]), [sub1.id]); // 自動で埋めた候補も従来どおり外せる
same(j({ raw, saved }), before);
const twoAliases = Object.freeze([sub1.id, oldOwn.id, higherPower.id, second.id]);
same(loaded(twoAliases, raw), [higherPower.id, oldOwn.id, second.id]);
same(Q.beatQuestTechSaveIds(sp, lv, twoAliases, raw, loaded(twoAliases, raw)), twoAliases); // 古い選択の順も変えない
same(Q.beatQuestTechSaveIds(sp, lv, twoAliases, raw, [higherPower.id, oldOwn.id, second.id, other.id]), null); // 保存4枠を破らない
same(Q.beatQuestTechSaveIds(sp, lv, twoAliases, raw, [higherPower.id, oldOwn.id, other.id]), [sub1.id, oldOwn.id, higherPower.id, other.id]); // 別の技を外した後なら追加できる
const sameOwnMain = tech('same-own', { name: oldOwn.name });
const sameOwnSub = tech('same-own-sub', { name: oldOwn.name, power: sameOwnMain.power + 1, sub: true });
same(Q.beatQuestTechSaveId(sp, [sameOwnMain], sameOwnMain), oldOwn.id); // 同名の本人技に戻す従来の互換
same(Q.beatQuestTechSaveIds(sp, lv, [], [sameOwnMain], [sameOwnMain.id]), [oldOwn.id]); // 新しく付ける時だけ従来の保存方法
const held = Q.beatQuestTechSaveIds(sp, lv, [sameOwnMain.id], [sameOwnMain, other], [sameOwnMain.id, other.id]);
same(held, [sameOwnMain.id, other.id]); // 強い武器が外れ、元の技が唯一になった後も既選択は保持
same(loaded(held, [{ ...sameOwnMain, name: '大モッチ砲' }, other]), [sameOwnMain.id, other.id]); // 熟練で名前が変わっても自動枠に落ちない
same(loaded([oldOwn.id], [sameOwnMain, sameOwnSub]), [sameOwnSub.id]);
same(loaded([oldOwn.id], []), [oldOwn.id]);
same(loaded([oldOwn.id, sameOwnSub.id], [sameOwnMain, sameOwnSub]), [sameOwnSub.id]);
a(!loaded(null, raw).includes(sub1.id)); // 初期の「おすすめ」にも隠れる
console.log('OK 元IDの復帰・手動付け外し・保存4枠・旧データ・自動補完・本人技');

const rng = () => .21, boss = Q.BEAT_QUEST_TURN_BOSSES[0];
// 4組の別表記だけを照合する。元の武器の枠を直接渡したときも、装備していない枠を増やさない。
for (const [species, weaponName, ownName] of [
  ['Ham', 'ワンツー', 'ワン・ツー'], ['Golem', 'ハエタタキ', 'ハエたたき'],
  ['Monol', '針ぶっ刺し', '針ぶっさし'], ['Monol', '超おんぱ', '超おんば'],
]) {
  const original = Q.beatQuestTechsOf(species).find((t) => t.name === ownName);
  a(original, species + ': 技表の実ID');
  const one = tech('a', { name: weaponName, power: 1, guts: 6 }), two = tech('b', { name: ownName, power: 2, sub: true });
  const [merged] = Q.beatQuestWeaponTechsMerged(species, [one]);
  same([merged.name, merged.power, merged.guts], [weaponName, original.power, original.guts]);
  same(ids(Q.beatQuestWeaponTechChoices([one, two])), [two.id]);
  const selected = Object.freeze([one.id, original.id, two.id]);
  same(ids(Q.beatQuestLoadout(species, lv, selected, [one, two])), [two.id]);
  same(Q.beatQuestTechSaveIds(species, lv, selected, [one, two], [two.id]), selected);
  same(Q.beatQuestLostTechs(species, lv, selected, [one, two]), []);
  same(Q.beatQuestTechSaveId(species, [one], one), original.id);
  same(Q.beatQuestTechSaveId(species, [one, two], two), two.id);
  same([one.name, one.power, original.name], [weaponName, 1, ownName]);
}
const hamUid = 'ham-real', ham = Q.beatQuestWeaponMake({ sp: 'Ham', form: 'gauntlet', tier: 1, rarity: 'N', uid: hamUid }, rng);
const hamOwn = Q.beatQuestOwnTechs('Ham'), hamRaw = Q.beatQuestWeaponTechOf(ham, 'n'), hamSaved = Object.freeze(['sk-0339', hamRaw.id]);
same(hamOwn.map((t) => t.name), ['ワン・ツー', '飛び蹴り']);
same(Q.beatQuestOwnTechs('Monol').map((t) => t.id), ['sk-0513', 'sk-0512']); // ランク2の針ぶっさしを本人の初期技にしない
same(hamRaw.name, 'ワンツー');
same(Q.beatQuestLearnedTechs('Ham', lv, [hamRaw]).map((t) => t.name), ['飛び蹴り', 'ワンツー']);
same(ids(Q.beatQuestLoadout('Ham', lv, hamSaved, [hamRaw])), [hamRaw.id]);
same(ids(Q.beatQuestLoadout('Ham', lv, [hamOwn[0].id], [])), [hamOwn[0].id]);
const hamEquip = { gear: { items: [] }, loadout: {}, weapons: { items: [ham] }, wield: { Ham: hamUid } };
same(Q.beatQuestMemberWeaponTechs(hamEquip, 'Ham', 'Ham', lv).map((t) => t.slot), ['u']);
for (const [n1, n2] of [['コズミッグバン', 'コズミックバン'], ['ワンツー', 'マジワンツー'], ['針ぶっ刺し', '超針ぶっさし']]) {
  const x = tech('x', { name: n1 }), y = tech('y', { name: n2 }); unique([x, y], x, y);
}
console.log('OK 別表記4組・別技は別のまま・本人と武器の旧IDの保持・初期2技・使えない元の枠は追加しない');

let exp = 0;
for (let i = 1; i < lv; i++) exp += Q.beatQuestExpToNext(i);
const allSp = Q.beatQuestWeaponSpecies();
let setups = 0, duplicates = 0, preserved = 0, restored = 0;
for (const name of allSp) for (const form of Q.beatQuestWeaponFormsOf(name)) for (const rarity of ['N','U','R','L']) for (let tier = 1; tier <= 10; tier++) {
  const make = (u, r, t) => Q.beatQuestWeaponMake({ sp: name, form, tier: t, rarity: r, uid: u }, rng);
  const wp = [make('main', rarity, tier), make('sub1', rarity, tier), make('sub2', 'N', 1), make('sub3', 'L', tier)];
  const sub = { [name]: wp.slice(1).map((v) => ({ u: v.uid, s: 'n' })) };
  const wsave = { items: wp, scores: {}, plain: {} }, wear = { [name]: 'main' };
  let party = Q.beatQuestNormalizeParty({ members: [{ sp: name, exp }], techs: {} });
  const gear = Q.beatQuestWeaponState(wsave, wear, sub, party), equip = { gear: { items: [] }, loadout: {}, weapons: gear.weapons, wield: gear.wield, sub: gear.wsub };
  const all = Q.beatQuestMemberWeaponTechs(equip, name, name, lv);
  const want = Q.beatQuestLearnedTechs(name, lv, all);
  a.equal(new Set(want.map((t) => t.name)).size, want.length, name);
  const battle = () => Q.beatQuestTurnStart({ party, boss, tier: 2, equip });
  let m = battle().members[0];
  a.equal(m.lv, lv, name);
  same(Object.keys(m.wt), ids(all), name + ': 生の技IDは残る');
  same(m.techs, ids(Q.beatQuestLoadout(name, lv, null, all)), name + ': 戦いと技セット');
  const hide = all.find((t) => !want.some((w) => w.id === t.id));
  if (hide) {
    duplicates++;
    const rep = want.find((t) => t.name === hide.name);
    a(rep && rep.id !== hide.id && rep.power >= hide.power, name + ': 見える代表');
    const rawIds = Object.freeze([hide.id]), wpBefore = j(gear.weapons);
    party = { ...party, techs: { [name]: rawIds } };
    m = battle().members[0];
    same(m.techs, [rep.id], name + ': 隠れたIDで戦闘は代表');
    same(Q.beatQuestTechById(name, rep.id, m), rep, name + ': 威力・ガッツ・効果等は実際の代表');
    same(party.techs[name], rawIds, name + ': 隠れたIDの保存は不変');
    same(j(gear.weapons), wpBefore, name + ': 武器・熟練はそのまま');
    const otherChoice = want.find((t) => t.name !== hide.name);
    if (otherChoice) {
      same(Q.beatQuestTechSaveIds(name, lv, rawIds, all, [rep.id, otherChoice.id])[0], hide.id, name + ': 無関係な編集で保持');
      preserved++;
    }
    const removeMatch = all.filter((t) => t.id === hide.id || t.name !== hide.name);
    same(ids(Q.beatQuestLoadout(name, lv, rawIds, removeMatch)), [hide.id], name + ': 持ち替え後は元の技に戻る');
    restored++;
  }
  setups++;
}
a.equal(setups, 3160); // 2026-12-19 フロリエル(公開の印 FLORIEL_OPEN・剣・杖・鐘の3形)を足して 3040 + 3形×4レア度×10段 = 3160
a(duplicates > 0 && restored === duplicates && preserved > 0);
console.log('OK 実データ ' + setups + '装備構成・同名 ' + duplicates + '構成で元ID復帰・別の技の保存 ' + preserved + '件');

// 実戦で代表の元武器だけに熟練が入る。同名で隠れた武器は元の熟練をまるごと保持。
const real = [Q.beatQuestWeaponMake({ sp, form: 'stick', tier: 1, rarity: 'N', uid: 'weak' }, rng),
  Q.beatQuestWeaponMake({ sp, form: 'stick', tier: 2, rarity: 'N', uid: 'win' }, rng)];
real[0].star = real[1].star = 2;
real[0].techs.find((t) => t.slot === 'u').mastery = 4;
const set = Q.beatQuestNormalizeParty({ members: [{ sp, exp }], techs: { [sp]: ['wq:weak:u'] } });
const eq = { gear: { items: [] }, loadout: {}, weapons: { items: real, scores: {}, plain: {} }, wield: { [sp]: 'win' }, sub: { [sp]: [{ u: 'weak', s: 'n' }] } };
const start = Q.beatQuestTurnStart({ party: set, boss, tier: 2, equip: eq });
same(start.members[0].techs, ['wq:win:u']);
const log = Q.beatQuestTurnApply({ ...start, queue: [{ who: 'ally', i: 0 }] }, { rate: .97, full: true, crit: false }, 'wq:win:u').log[0];
a.equal(log.id, 'wq:win:u'); a.equal(log.tech, 'モッチ砲');
const change = Q.beatQuestWeaponsAddFromLog(eq.weapons, [log]);
same(change.weapons.items.find((w) => w.uid === 'weak'), real[0]);
a(change.weapons.items.find((w) => w.uid === 'win').techs.find((t) => t.slot === 'u').mastery > 0);
same(set.techs[sp], ['wq:weak:u']);
console.log('OK 実際の番で代表武器だけ熟練が増え、隠れた方は既存熟練とIDを保持');

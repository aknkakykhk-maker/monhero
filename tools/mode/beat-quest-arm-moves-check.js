#!/usr/bin/env node
// ビートクエストの武器の技の名前の表(39-beat-quest-arm-moves.jsx)を確かめる: 31体 × 20種がそろう / どの名前も、その子の技(前から持っている技か、社長が決めた名前) / 1体の中で同じ名前が並ばない / 上の名前が別の技
//   効果の見え方(39-beat-quest-aura*.jsx)も見る: 役割の表が出す効果の全部に見え方と短い字がある / 使う音のファイルがある / 1手が2秒までに収まる
//   node tools/mode/beat-quest-arm-moves-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), P = path.join(ROOT, 'monster-hero/src/parts/'), read = (f) => fs.readFileSync(P + f, 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note && !cond ? ` (${note})` : ''}`); };
const data = fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8'), at = data.indexOf('const HERO_ATK_NAMES = {'), end = data.indexOf('\n};', at);
const ctx = { console, FLORIEL_OPEN: true, BEAT_QUEST_ARM_TECH_NAMES: { sword: '切り返し' } }; vm.createContext(ctx);
vm.runInContext(`${data.slice(at, end + 3)}\n${read('39-beat-quest-arm-moves.jsx')}\nthis.Z = { HERO_ATK_NAMES, BEAT_QUEST_ARM_MOVES, BEAT_QUEST_ARM_MOVE_FORMS, BEAT_QUEST_ARM_MOVE_UP, BEAT_QUEST_ARM_STEPS, BEAT_QUEST_ARM_STEP_AT, BEAT_QUEST_ARM_MOVE_FROM, BEAT_QUEST_ARM_LINE_NAMES, beatQuestArmMoveFrom, beatQuestArmMoveName };`, ctx);
const Z = ctx.Z, sps = Object.keys(Z.HERO_ATK_NAMES), F = Z.BEAT_QUEST_ARM_MOVE_FORMS, bad = [], same = [];
ok('技の名前を持つ子の全部に表がある', sps.length === 31 && sps.every((s) => Z.BEAT_QUEST_ARM_MOVES[s]), sps.filter((s) => !Z.BEAT_QUEST_ARM_MOVES[s]).join());
// 固有技の名前は、その子の定義(ALL_PLAYER_MONSTERS の unique.names)から読む
const own = (sp) => { const i = data.search(new RegExp(`(^|[\\s{,])(${sp}|'${sp}'|"${sp}")\\s*:\\s*\\{`, 'm')), j = data.indexOf('unique', i), k = data.indexOf('names', j), m = /names\s*:\s*\[([^\]]*)\]/.exec(data.slice(k, k + 900)); return [...Z.HERO_ATK_NAMES[sp], ...(m ? [...m[1].matchAll(/'([^']*)'|"([^"]*)"/g)].map((x) => x[1] || x[2]) : [])]; };
// 社長が決めた、その子らしい名前(r1226-269・272)。足す時は、社長の OK をもらってからここに書く
const NEW = { Mocchi: ['もちちぎり', '花咲かモッチ', 'はなびらの矢', 'もちひっかき', 'もちもち昔話', '桜もちの宴', '桜の花守り', 'もちもちガード', 'もちつき応援', '宵闇ざくら', 'ローリンモッチ', '葉桜斬り', '夜桜刈り'], Tiger: ['はげましの足拍子', 'いかずち招き', '遠雷の矢', '狼の言い伝え', '癒しの遠吠え', '奮い立つ咆哮', 'たてがみの守り', '群れの盾', '吸命の牙', '雷撃コンボ'], Suezo: ['しっぽ太鼓', 'ねらいうちツバ', 'かじりつき', '癒しのまなざし', '見切りの目', '目覚めの歌', '大べろガード', '大しっぽ割り', 'はげましキッス', 'テレパシー', 'ぎらぎら熱線', '時とめ斬り', 'ばっくり刈り'] };
for (const sp of sps) { const L = String(Z.BEAT_QUEST_ARM_MOVES[sp] || '').split('|'), N = new Set([...own(sp), ...(NEW[sp] || [])]); if (L.length !== 20) bad.push(`${sp} ${L.length}個`); L.forEach((c, i) => { const [a, b] = c.split('>'); for (const x of [a, b]) if (x != null && !N.has(x)) bad.push(`${sp} ${F[i]} ${x}`); if (a === b) same.push(`${sp} ${F[i]}`); }); }
ok('どの名前も、その子が今持っている技', !bad.length, bad.slice(0, 8).join(' / ')); { // 1体が1つの戦いで持てる技(元の技2つ + 持てる武器)に、同じ名前が2つ並ばない(社長 r1226-273)。体験版の3体は0・ほかの28体は数を出すだけ(本公開までに直す)
  const { Q } = require('./beat-quest-measure'), gift = new Set(Object.values(Q.BEAT_QUEST_ARM_GIFTS).flat().map(([f]) => f)), rest = []; let n = 0;
  for (const sp of sps) for (const tier of [1, 3, Z.BEAT_QUEST_ARM_MOVE_UP, 7, 11]) {
    const list = [...Q.beatQuestOwnTechs(sp).map((t) => t.name), ...F.filter((f) => gift.has(f) || Q.beatQuestArmCan(sp, f)).map((f) => Z.beatQuestArmMoveName(sp, f, tier))], twin = list.filter((x, i) => list.indexOf(x) !== i);
    if (NEW[sp]) rest.push(...twin.map((x) => `${sp} ${x}`)); else if (twin.length && tier === 1) n++;
  }
  ok('体験版の3体は、どの武器を組んでも同じ名前の技が並ばない', !rest.length, rest.join(' / ')); console.log(`   (ほかの28体のうち、同じ名前が並ぶ組のある子: ${n}体)`);
}
ok('上の名前は、前と別の技', !same.length, same.join());
{ // 体験版の3体の、装備ランクⅠ・Ⅲ・Ⅶ・Ⅺ の名前(r1226-304): 使える武器の全部にある / 元の技・お話の武器・ほかの武器のどの段とも名前が重ならない / 新しい名前の元の動きが、その子に本当にある
  const { Q } = require('./beat-quest-measure'), S = Z.BEAT_QUEST_ARM_STEPS, bout = read('39-beat-quest-bout.jsx'), gift = [...new Set(Object.values(Q.BEAT_QUEST_ARM_GIFTS).flat().map(([f]) => f))], lack = [], twin = [], still = [];
  const HELP = new Set(['桜もちの宴', 'もちもちガード', 'もちつき応援', '癒しの遠吠え', '群れの盾', '癒しのまなざし', '見切りの目', '目覚めの歌', 'はげましキッス', 'テレポート', '吸命の牙', '桜の花守り', 'たてがみの守り', '奮い立つ咆哮', '大しっぽ割り', '大べろガード']); // 舞台の振り付けがまだ無い技(今までの場面で出る)。振り付けができたら、ここから外す
  for (const sp of ['Mocchi', 'Tiger', 'Suezo']) {
    const can = F.filter((f) => Q.beatQuestArmCan(sp, f)), rows = Object.entries(S[sp] || {}); if (rows.length !== can.length || can.some((f) => !S[sp][f]) || rows.some(([, v]) => ![3, 4].includes(v.split('|').length))) lack.push(sp);
    const all = [...Q.beatQuestOwnTechs(sp).map((t) => t.name), ...gift.filter((f) => !can.includes(f)).map((f) => Z.beatQuestArmMoveName(sp, f, 1)), ...rows.flatMap(([, v]) => v.split('|')), ...Object.values(Z.BEAT_QUEST_ARM_LINE_NAMES[sp]).flatMap((v) => v.split(/[/|]/))]; // 2つめ・3つめの系統(r1226-304)も入れる twin.push(...all.filter((x, i) => all.indexOf(x) !== i).map((x) => `${sp} ${x}`));
    const own = new RegExp(`\\n  ${sp}: \\['beat-quest-[a-z]+', '([^']+)'`).exec(bout)[1].split(' '), near = new RegExp(`\\n  ${sp.toLowerCase()}: '([^']+)'`).exec(bout)[1].split(' ').map((x) => x.split('>')[0]);
    for (const n of all) { const m = Z.beatQuestArmMoveFrom(sp, n); if (!own.includes(m) && !near.includes(m) && !HELP.has(m)) still.push(`${sp} ${n}`); }
    for (const n of Object.keys(Z.BEAT_QUEST_ARM_MOVE_FROM[sp])) if (!all.includes(n)) still.push(`${sp} ${n}(使っていない)`);
  }
  { // 系統の名前と数字の表(39-beat-quest-arm.jsx)がそろう・使える武器だけ・9文字まで(幅320pxの札で字が 9.5px を割らない)
    const odd = [], kinds = Q.BEAT_QUEST_ARM_LINE_KIND; for (const sp of ['Mocchi', 'Tiger', 'Suezo']) { const N = Z.BEAT_QUEST_ARM_LINE_NAMES[sp], R = Q.BEAT_QUEST_ARM_LINES[sp], can = F.filter((f) => Q.beatQuestArmCan(sp, f)); if (Object.keys(N).sort().join() !== can.slice().sort().join() || Object.keys(R).sort().join() !== can.slice().sort().join()) odd.push(`${sp} 武器`);
      for (const f of can) { const l = N[f].split('/'); if (l.length !== R[f].length || l.length !== kinds[f].split('|').length - 1 || l.some((x) => x.split('|').length !== 2)) odd.push(`${sp} ${f}`); for (const n of [...l.flatMap((x) => x.split('|')), ...S[sp][f].split('|')]) if ([...n].length > 9) odd.push(n); l.forEach((x, i) => { const [a, b] = x.split('|'); if ([1, 2, 3, 14].map((t) => Z.beatQuestArmMoveName(sp, f, t, i + 2)).join() !== [a, a, b, b].join()) odd.push(`${sp} ${f} ${i + 2}`); }); } }
    ok('系統の名前と数字がそろう・9文字まで', !odd.length, odd.join(' / '));
  }
  ok('体験版の3体は、使える武器の全部に段ごとの名前がある', !lack.length, lack.join()); ok('元の技・お話の武器・ほかの武器の、どの段とも名前が重ならない', !twin.length, twin.join(' / ')); ok('新しい名前の動きが、その子にある', !still.length, still.join(' / '));
  const at = (t) => Z.beatQuestArmMoveName('Mocchi', 'greatsword', t); ok('いちばん弱い大剣はモッチ砲・Ⅲ・Ⅶ・Ⅺで次の技・3つの物は3つ目のまま', [1, 2, 3, 6, 7, 10, 11, 14].map(at).join() === 'モッチ砲,モッチ砲,大モッチ砲,大モッチ砲,超モッチ砲,超モッチ砲,超モッチ砲ゴッド,超モッチ砲ゴッド' && Z.beatQuestArmMoveName('Mocchi', 'bell', 14) === '満開桜の大宴会' && at(undefined) === 'モッチ砲');
}
ok('表の並びが、武器20種とそろう', (() => { const s = read('39-beat-quest-arm.jsx'), R = s.slice(s.indexOf('BEAT_QUEST_ARM_ROLES'), s.indexOf('BEAT_QUEST_ARM_TECH_NAMES')); return F.length === 20 && new Set(F).size === 20 && F.every((f) => R.includes(`  ${f}: `)); })());
ok('装備ランクⅤから上の名前になる・知らない子は武器の名前', Z.BEAT_QUEST_ARM_MOVE_UP === 5 && Z.beatQuestArmMoveName('Ham', 'staff', 4) === '暗けい' && Z.beatQuestArmMoveName('Ham', 'staff', 5) === '超暗けい' && Z.beatQuestArmMoveName('', 'sword', 1) === '切り返し');
// 効果の見え方
const cc = { console, MSX_FX_TEX: {}, MSX_FX_MOVES: {}, React: {} }; vm.createContext(cc); const aura = read('39-beat-quest-aura.jsx'), cut = aura.indexOf('// 技の演出「なし」');
vm.runInContext(`${cut > 0 ? aura.slice(0, cut) : aura}\n${read('39-beat-quest-aura-more.jsx')}\nthis.Y = { BEAT_QUEST_AURA_KINDS, BEAT_QUEST_AURA_WORDS, BEAT_QUEST_AURA_WIND, BEAT_QUEST_AURA_SHORT, beatQuestAuraOf, beatQuestFxLen, BEAT_QUEST_FX_LEN };`, cc);
const Y = cc.Y, IDS = ['atkUp', 'defUp', 'regen', 'longBuff', 'teamGuts', 'heal', 'revive', 'cover', 'wall', 'defDown', 'atkDown', 'elWeak', 'longWeak', 'stagger', 'spendBuff', 'spendWeak'], miss = IDS.filter((k) => !Y.BEAT_QUEST_AURA_KINDS[k] || !Y.BEAT_QUEST_AURA_WORDS[k]);
ok('効果16種の全部に、見え方と短い字がある', !miss.length, miss.join());
const se = IDS.flatMap((k) => Y.BEAT_QUEST_AURA_KINDS[k].se.map(([, n]) => n)).filter((n) => !fs.existsSync(path.join(ROOT, `monster-hero/audio/se-${n}.mp3`))); ok('使う音のファイルがある', !se.length, se.join());
const slow = IDS.filter((k) => 60 + Y.BEAT_QUEST_AURA_WIND + Y.beatQuestAuraOf([k]).end - 60 > 2000), late = IDS.filter((k) => 60 + Y.BEAT_QUEST_AURA_SHORT.wind + Y.beatQuestAuraOf([k], true).end - 60 > 950);
ok('1手は2秒まで・「短く」は0.95秒まで', !slow.length && !late.length, `${slow} / ${late}`);
ok('演出の長さは、知らない値・壊れた設定なら「ふつう」', (() => { const r = ['x', undefined, 'short', 'none'].map((v) => { Y.BEAT_QUEST_FX_LEN.pick = () => v; return Y.beatQuestFxLen(); }); Y.BEAT_QUEST_FX_LEN.pick = () => { throw Error(); }; return r.join() === 'full,full,short,none' && Y.beatQuestFxLen() === 'full'; })());
console.log(ng ? `★NG ${ng}件` : '全部OK'); process.exit(ng ? 1 : 0);

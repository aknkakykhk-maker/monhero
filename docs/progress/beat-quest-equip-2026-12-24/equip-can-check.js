// 装備できる表の決まりを確かめる: node equip-can-check.js <tools/mode の場所>
'use strict';
const path = require('path'), { Q } = require(path.resolve(process.argv[2], 'beat-quest-measure.js')), T = require('./equip-can.js'), F = Object.keys(Q.BEAT_QUEST_ARM_ROLES || {}).length ? Object.keys(Q.BEAT_QUEST_ARM_ROLES) : 'sword dagger stick bell staff bow gauntlet spear flute axe fan whip baton claw hammer katana chakram greatsword tome scythe'.split(' ');
const KIND = { attack: ['dagger', 'bow', 'spear', 'claw', 'katana', 'greatsword', 'scythe'], support: ['sword', 'stick', 'bell', 'gauntlet', 'flute', 'fan', 'baton', 'tome'], weaken: ['staff', 'axe', 'whip', 'hammer', 'chakram'] };
const NG = { Tiger: ['bow', 'flute', 'stick', 'fan', 'tome', 'whip'], Suezo: ['gauntlet', 'claw'], Oboro: ['gauntlet', 'claw'], Plant: ['gauntlet', 'claw'], Monol: ['bow', 'flute', 'gauntlet', 'claw'] };
const S = Object.keys(Q.BEAT_QUEST_EX), bad = [], say = (c, m) => { if (!c) bad.push(m); };
say(S.length === 31 && S.every((x) => T[x]) && Object.keys(T).length === 31, '31体そろう');
for (const x of S) { const c = T[x].can; say(c.every((f) => F.includes(f)) && new Set(c).size === c.length, `${x}: 知らない武器か重なり`); say(c.length >= 8 && c.length <= 12, `${x}: ${c.length}種`); for (const f of Q.beatQuestWeaponFormsOf(x)) say(c.includes(f), `${x}: 得意な${f}が無い`); for (const [k, l] of Object.entries(KIND)) say(c.filter((f) => l.includes(f)).length >= 2, `${x}: ${k} が2種未満`); for (const f of NG[x] || []) say(!c.includes(f), `${x}: ${f} は絵に無理がある`); }
const num = Object.fromEntries(F.map((f) => [f, S.filter((x) => T[x].can.includes(f)).length])); for (const f of F) say(num[f] >= 8, `${f}: ${num[f]}体`);
const uni = (l) => new Set(l.flatMap((x) => T[x].can)), gifts = ['bell', 'axe', 'greatsword', 'fan', 'gauntlet', 'sword', 'katana', 'flute', 'hammer', 'whip', 'scythe'], first = S.map((x) => [x, uni([x, 'Tiger', 'Suezo'])]);
say(uni(['Mocchi', 'Tiger', 'Suezo']).size === 20, 'モッチー・ライガー・スエゾーで20種'); say(first.every(([, u]) => gifts.every((f) => u.has(f))), '第2話からの贈り物を、だれかが使える'); say(T.Tiger.can.includes('bell'), '第2話の鈴をライガーが使える');
const all = []; for (let a = 0; a < 31; a++) for (let b = a + 1; b < 31; b++) for (let c = b + 1; c < 31; c++) all.push([uni([S[a], S[b], S[c]]).size, [S[a], S[b], S[c]]]); all.sort((x, y) => x[0] - y[0]);
console.log('武器ごとの体数', JSON.stringify(num)); console.log('1体の種類の数', Math.min(...S.map((x) => T[x].can.length)), '〜', Math.max(...S.map((x) => T[x].can.length)), '平均', (S.reduce((n, x) => n + T[x].can.length, 0) / 31).toFixed(1));
console.log('第1章(選んだ子+ライガー+スエゾー)で使える種類: 最少', Math.min(...first.map((x) => x[1].size))); console.log(`好きな3体(${all.length}組): 平均 ${(all.reduce((n, x) => n + x[0], 0) / all.length).toFixed(1)}種・最少 ${all[0][0]}種 ${all[0][1]}・14種(7割)未満 ${all.filter((x) => x[0] < 14).length}組`);
console.log('槍を使えない子', S.filter((x) => !T[x].can.includes('spear')).join(' ')); console.log(bad.length ? 'NG\n' + bad.join('\n') : 'すべて OK'); process.exit(bad.length ? 1 : 0);

// 武器の技を1つの物差しで並べる。node docs/progress/beat-quest-tech-fit-2026-12-29/table.js
//   物差し: ガッツ = 威力 × 0.9 + 効果の値打ち。値打ちは下の見積もり(武器の種類20の今の数字がだいたい合うように決めた目安。測った数ではない)
'use strict';
const { Q } = require('../../../tools/mode/beat-quest-arm-balance.js');
const vm = require('vm'), fs = require('fs'), path = require('path'), src = fs.readFileSync(path.join(__dirname, '../../../monster-hero/src/parts/39-beat-quest-arm-moves.jsx'), 'utf8');
const nameOf = vm.runInNewContext(`${src};beatQuestArmMoveName`, { BEAT_QUEST_ARM_TECH_NAMES: {} });
const armSrc = fs.readFileSync(path.join(__dirname, '../../../monster-hero/src/parts/39-beat-quest-arm.jsx'), 'utf8');
const roleOf = vm.runInNewContext(`${armSrc.slice(armSrc.indexOf('const BEAT_QUEST_ARM_ROLES'), armSrc.indexOf('const BEAT_QUEST_ARM_LINE_KIND'))};(f, sp) => ({ ...BEAT_QUEST_ARM_ROLES[f], ...(BEAT_QUEST_ARM_SP[sp] || {})[f] })`);
const FOE = 7, TEAM = 54, LIFE = 36; // 敵の1ラウンドの攻撃を全部止める = ガッツ7 / 味方3体が1ラウンドに使う攻め = 54 / 味方全員のライフ全部 = 36
const worth = (r) => { const a = r.power * 0.9, t = r.turns || 0, n = (k) => r[k] || 0;
  return n('atkDown') * t * FOE + n('defUp') * t * FOE + n('stagger') * FOE + n('wall') * FOE + n('cover') * t * FOE / 2 + n('defDown') * t * TEAM + n('atkUp') * t * TEAM + n('elWeak') * t * TEAM / 2
    + n('regen') * t * LIFE + n('heal') * LIFE + n('revive') * LIFE / 3 + n('teamGuts') * (r.regen ? t : 1) * 0.3 + a * (n('crit') / 100 * 0.3 + n('pierce') * 0.35 + n('perWeak') + n('spendBuff') * 1.5 + n('spendWeak') * 1.5 + n('vsDefDown') / 2 + n('first') / 2) - (r.spendWeak ? 10 : 0) + n('drain') * a * 0.35 + (n('longBuff') + n('longWeak')) * 5 + (r.calm ? 1 : 0); };
const FORM = { sword: '剣', dagger: '短剣', stick: 'ばち', bell: '鈴', staff: '杖', gauntlet: '手甲', spear: '槍', flute: '笛', axe: '斧', fan: '扇', whip: '鞭', baton: '指揮棒', claw: '爪', hammer: '槌', katana: '刀', chakram: '輪', greatsword: '大剣', tome: '魔導書', scythe: '鎌' };
const KID = { Mocchi: 'モッチー', Tiger: 'ライガー', Suezo: 'スエゾー' };
if (require.main === module) for (const sp of Object.keys(KID)) { console.log(`\n### ${KID[sp]}\n\n| 技 | 武器 | ランク | ガッツ | 威力 | 効果 | 効果の値打ち | 物差しからのずれ |\n| --- | --- | --- | --- | --- | --- | --- | --- |`);
  for (const f of Q.BEAT_QUEST_ARM_CAN[sp]) for (let line = 1; line <= 1 + ((Q.BEAT_QUEST_ARM_LINES[sp][f] || []).length); line++) {
    const t = Q.beatQuestArmTech({ uid: 'x', form: f, rarity: 'N', tier: 1, plus: 0, dup: 0, ...(line > 1 ? { line } : {}) }, sp), r = line > 1 ? Q.BEAT_QUEST_ARM_LINES[sp][f][line - 2] : roleOf(f, sp);
    const pw = t.help ? 0 : r.power, w = worth({ ...r, power: pw }), d = r.guts - pw * 0.9 - w;
    console.log(`| ${nameOf(sp, f, 1, line)} | ${FORM[f]}${line > 1 ? ` ${line}` : ''} | ${t.rank} | ${r.guts} | ${t.help ? 'なし' : r.power} | ${r.say} | ${w.toFixed(0)} | ${d > 0 ? '+' : d < 0 ? '−' : ''}${Math.abs(d).toFixed(0)}${Math.abs(d) >= 9 ? ' ★' : ''} |`); } }
module.exports = { worth };

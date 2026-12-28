#!/usr/bin/env node
// ビートクエスト: 画面に出す数と字が、実際と合っているか(入口の能力値・戦利品の詳細の字と地・修行の曲の案内・技の場面の間の「ためる」)。保存・通信なし
//   node tools/mode/beat-quest-shown-check.js
'use strict';
const fs = require('fs'), path = require('path'), { Q } = require('./beat-quest-measure.js');
const read = (f) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts', f), 'utf8'), quest = read('80-screen-rhythm-quest.jsx'), battle = read('39-beat-quest-battle.jsx');
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
// 入口の能力値 = 戦いの始まりの数(武器20種・レア度・強化)
const from = quest.indexOf('const beatQuestHubStats = '), src = from < 0 ? '' : quest.slice(from, quest.indexOf('\n};', from) + 3);
ok('入口の能力値を出す計算がある・入口の札が使っている', !!src && /<BeatQuestStatRow s=\{hubStats\.get\(m\) \|\| ms\}/.test(quest));
if (src) {
  const hub = new Function('beatQuestFieldParty', 'beatQuestForceTeam', `${src}\nreturn beatQuestHubStats;`)((p) => p, Q.beatQuestForceTeam), bad = []; let n = 0;
  for (const form of Object.keys(Q.BEAT_QUEST_ARM_ROLES)) for (const [rarity, plus] of [['N', 0], ['R', 3], ['L', 10]]) {
    const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp, i) => ({ sp, exp: 900 * (i + 1) })), bank: {}, techs: {} }, armWield = Object.fromEntries(party.members.map((m, i) => [Q.beatQuestMemberKey(m), [`a${i}`, null, null, null]]));
    const equip = { gear: { items: [] }, loadout: {}, armSlots: 1, armWield, arms: Q.beatQuestNormalizeArms({ items: party.members.map((_, i) => ({ uid: `a${i}`, form, rarity, tier: 1, plus, dup: 0 })) }) };
    const row = hub({ party, starter: null }, equip), st = Q.beatQuestTurnStart({ party, boss: Q.beatQuestStoryBossOf(2), tier: 2, equip, progression: true, ch: 1 });
    party.members.forEach((m, i) => { const a = row.get(m), b = st.members[i]; n++; if (!a || a.atk !== b.atk || a.def !== b.def || a.hp !== b.hpMax || a.spd !== b.speed) bad.push(`${form} ${rarity} ${m.sp}`); });
  }
  ok('入口の能力値は、戦いの始まりの数と同じ', n === 180 && !bad.length, bad.slice(0, 4).join(' / ') || `${n}通り`);
  ok('計算できない時は空を返して、画面を止めない', hub({ party: null }, null).size === 0);
}
// 戦利品を選ぶ画面の紙: 字と紙の明るさの差(4.5倍以上)。紙の絵 battle-foe-note.png の、暗い方の地の色で比べる
const loot = read('39-beat-quest-loot.jsx'), paperInk = [...loot.matchAll(/^\.bqlo-paper[^\n]*/gm)].flatMap((m) => [...m[0].replace(/\.tr\{[^}]*\}/g, '').matchAll(/[;{]color:(#[0-9a-f]{6})/g)].map((x) => x[1]));
const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const faint = paperInk.filter((c) => (lum('#dfcea5') + 0.05) / (lum(c) + 0.05) < 4.5); ok('戦利品の紙: どの字の色も、紙との差が4.5倍以上', paperInk.length > 4 && !faint.length, faint.join(' ') || `${paperInk.length}色`);
// 修行の曲: 先読みが間に合わないと別の曲になるので、曲の名前を約束しない
const song = /<p data-beat-quest-train-song>([^]*?)<\/p>/.exec(quest);
ok('修行の札は、流れるとは限らない曲の名前を出さない', !!song && !/displayName|SONG_GRID|songId/.test(song[1]), song && song[1].slice(0, 30));
// 技の場面の間に、キーボードや読み上げで「ガッツをためる」を押した時: 場面を閉じてから進む(「成績 undefined%」が出ない)
ok('「ガッツをためる」は、出ている場面を閉じてから進む', /data-beat-quest-rest onClick=\{\(\) => \{ if \(scene\) sceneDone\(\);[^}]*beatQuestTurnRest\(\)/.test(battle));
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);

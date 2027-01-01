#!/usr/bin/env node
// 武器の熟練で、隊がどれだけ強くなるかを、本体の計算で測る(計算の遊び手の数。人が遊んだ数ではない)。本体のファイルは変えず、読む時だけ公開の印を入れる。保存・通信なし。
//   1体だけ: node tools/mode/beat-quest-jukuren-power.js --kinds katana,axe [--lv 35,100] [--seeds 8]   … 見本の測り(docs/progress/beat-quest-jukuren-2027-01-01/mihon/kouka.js --tuyosa)と同じ条件で比べる
//   隊ぜんぶ: node tools/mode/beat-quest-jukuren-power.js --team [--lv 15,25,35,50,100] [--seeds 8]     … 3体とも、持っている4種類を全部その Lv. まで育てた隊。--one は1枠目の種類だけ育てた隊 / --first は4種類とも育てて、戦いの中の働きは1枠目の種類だけにした隊
// 隊の強さ: 物語を通しで戦い、敵のライフと攻撃を同じ割合で上げていって、勝てるいちばん上の倍率(二分で探す)を、熟練なしの隊と比べた比
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), R = require('path').resolve(__dirname, '../..'), M = R + '/docs/progress/beat-quest-jukuren-2027-01-01/mihon/';
const SKILL = [40, 75, 97], NOS = [12, 16, 20], TEAMS = [['Mocchi', 'Tiger', 'Suezo'], ['KenshiMocchi', 'Tiger', 'Yaobikuni'], ['Eiki', 'Golem', 'Undine'], ['Zan', 'Mocchi', 'Snegurochka']];
if (isMainThread) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; }, team = process.argv.includes('--team'), one = process.argv.includes('--one'), first = process.argv.includes('--first'), seeds = Number(arg('seeds', 8)), lvs = arg('lv', team ? '15,25,35,50,100' : '100').split(',').map(Number), kinds = team ? ['team'] : arg('kinds', 'katana').split(','), N = 4, t0 = Date.now();
  Promise.all(Array.from({ length: N }, (_, part) => new Promise((ok, ng) => { const w = new Worker(__filename, { workerData: { team, one, first, seeds, lvs, kinds, part, N } }); w.on('message', ok); w.on('error', ng); }))).then((P) => {
    const get = (k) => P.flatMap((o) => o.list[k] || []), avg = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
    for (const kind of kinds) for (const lv of lvs) console.log(`${kind} Lv.${lv}`.padEnd(18), '隊の強さ(苦手/中/上手い)', SKILL.map((m) => { const a = get(`${kind}/0/${m}`), d = get(`${kind}/${lv}/${m}`).map((x, i) => x - a[i]), e = avg(d); return `${Math.exp(e).toFixed(2)}倍(±${Math.sqrt(avg(d.map((x) => (x - e) ** 2)) / d.length).toFixed(2)})`; }).join(' '), '| 1戦の節目の働き', SKILL.map((m) => avg(get(`${kind}/${lv}/${m}/ev`)).toFixed(1)).join('/') + '回');
    console.log(`${seeds}種・${Math.round((Date.now() - t0) / 1000)}秒`);
  }).catch((e) => { console.error(e); process.exitCode = 1; });
  return;
}
require(R + '/tools/mode/beat-quest-port-world').use({ text: [
  ['39-beat-quest-jukuren.jsx', /const BEAT_QUEST_JUKUREN_ON = false/, 'const BEAT_QUEST_JUKUREN_ON = true'],
  ['39-beat-quest-turn.jsx', /\|\$\{i\}\|\$\{st\.log\.length\}`\) % 10000/, () => '|${i}`) % 10000'], // 抽選が、記録の長さでずれないように
  ['39-beat-quest-turn.jsx', /\|aim`\) % 10000/, () => '|aim|${st.run && st.run.seed}|${st.run && st.run.step}`) % 10000'], // 敵の狙いを種ごとに替えて平均にする
] }); process.env.BQ_ALL31 = '1';
const { Q, seedOf, key, fight } = require(R + '/tools/mode/beat-quest-port-run'), { fixed, levelOf } = require(R + '/tools/mode/beat-quest-port-teams'), HOKA = require(M + 'kouka-hoka.js'), N20 = require(M + 'kouka-20.js'), J = require(M + 'kinds.js');
const { team: TEAM, one: ONE, first: FIRST, seeds, lvs, kinds, part, N } = workerData, W3 = { katana: 1, gauntlet: 1, bell: 1, bow: 1 }, SAME = { ...HOKA.SAME, ...N20.SAME };
const mix = (t) => { let h = 1779033703; for (let i = 0; i < t.length; i++) { h = Math.imul(h ^ t.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const won = (lv) => (lv >= 100 ? 100 : lv >= 50 ? 50 : lv >= 30 ? 30 : 0), cache = {};
const base = (kind, no, team) => (cache[kind + no + team] ||= (() => {
  const s = fixed(no, 3, 0, 'story', team, levelOf(no)), items = [];
  team.forEach((sp, i) => { const can = Q.BEAT_QUEST_ARM_CAN[sp], four = TEAM || i ? can.slice(0, 4) : [kind, kind, ...can.filter((f) => f !== kind)].slice(0, 4); four.forEach((form, j) => items.push({ uid: `j${i}-${j}`, form, tier: 4, rarity: 'U', plus: 8, dup: 1 })); s.armWield[key(s.party.members[i])] = four.map((_, j) => `j${i}-${j}`); });
  s.arms = Q.beatQuestNormalizeArms({ items, gifts: [] }); return s;
})());
// 見本の測りと同じ技: 武器の技と、ランク2の熟練の技(どちらも1.5倍に育った数)
const GAUNT = { gauntlet: [13, 21, { cover: 0.4, turns: 2 }], bell: [0, 21, { regen: 0.07, turns: 3 }], bow: [19, 23, { pierce: 0.2, turns: 0 }], katana: [19, 23, {}] };
const wear = (h, kind) => { const a = h.wt['wa:j0-0'], J2 = W3[kind] ? J.RANKS[kind][1] : Q.BEAT_QUEST_JUKUREN_KINDS[kind].ranks[1], R4 = Q.BEAT_QUEST_JUKUREN_KINDS[kind].ranks[1]; let b = { ...a, id: 'jk' };
  if (W3[kind]) { const [p, g, r] = GAUNT[kind]; Object.assign(a, { power: Math.round(p * 1.5), guts: g, rank: 2, armRole: r }); } else N20.wear(kind, a, b, { rank: 2 });
  b = { id: `jk:${kind}:2`, from: 'arm', form: kind, by: h.sp, name: 'x', kind: a.kind, dist: [], habit: '', power: Math.round(J2[0] * 1.5), guts: J2[1], rank: 2, armRole: kind === 'bell' ? { heal: R4[3] / 100, turns: 0 } : {}, jkt: { v: R4[2], e: R4[3] || 0 }, ...(J2[0] ? {} : { help: 'x' }) };
  h.wt[b.id] = b; h.techs = ['wa:j0-0', b.id, ...h.techs.filter((x) => x !== 'wa:j0-0')].slice(0, 4); return b.id; };
const turn = Q.beatQuestTurnApply, pick = Q.beatQuestPickTechFor, out = { list: {} };
for (const kind of kinds) for (const m of SKILL) for (const lv of [0, ...lvs]) {
  const list = out.list[`${kind}/${lv}/${m}`] = [], ev = out.list[`${kind}/${lv}/${m}/ev`] = [];
  let at = 0; for (const no of NOS) for (const team of TEAM ? TEAMS : SAME[kind]) for (let n = 0; n < seeds; n++) {
    if (at++ % N !== part) continue;
    let u = 1, flip = 0, two = null, last = null, rec = false; const s0 = base(kind, no, team), exp = {}, w = {};
    s0.party.members.forEach((p, i) => { const forms = TEAM ? (ONE ? [Q.BEAT_QUEST_ARM_CAN[team[i]][0]] : Q.BEAT_QUEST_ARM_CAN[team[i]].slice(0, 4)) : i ? [] : [kind]; exp[key(p)] = Object.fromEntries(forms.map((f) => [f, lv ? Q.beatQuestJukurenTotal(lv) : 0])); w[key(p)] = Object.fromEntries(forms.map((f) => [f, won(lv)])); });
    const jukuren = Q.beatQuestNormalizeJukuren({ v: 1, exp, won: w });
    const mod = (b) => { b.foe = { ...b.foe }; for (const k of ['hpMax', 'hp', 'atk', 'pow', 'wise']) if (Number.isFinite(b.foe[k])) b.foe[k] = Math.round(b.foe[k] * u);
      if (!TEAM) { b.jk = b.jk.filter((o) => o.i === 0 && o.k === kind); two = ['wa:j0-0', wear(b.members[0], kind)]; if (!lv) b.jk.forEach((o) => { o.bare = 1; }); } else if (!lv) b.jk = []; else if (FIRST) b.jk = b.jk.filter((o) => o.k === Q.BEAT_QUEST_ARM_CAN[team[o.i]][0]);
      last = null; return b; };
    Q.beatQuestTurnApply = (b, p, id, act) => { if (!p) return turn(b, p, id, act); const now = Q.beatQuestTurnNow(b), g = mix(`${n}|${no}|${m}|${b.run.step}|${b.round}|${now.who === 'ally' ? now.i : 'f'}`); let k = 0; for (let x = 0; x < 24; x++) if (g() < m / 100) k++; const q = k / 24, rate = Math.min(1, q + (1 - q) * 0.55); return turn(b, { rate, crit: false, marv: q, just: q * 0.3, mJ: k, nJ: 24, done: true, allMarv: k === 24 }, id, act); };
    Q.beatQuestPickTechFor = (mm, rate) => { if (TEAM || !mm.wt['wa:j0-0']) return pick(mm, rate); const L = two.filter((t) => mm.wt[t].guts <= mm.guts && mm.techs.includes(t)); return L.length === 2 ? L[flip++ % 2] : L[0] || pick(mm, rate); }; // その武器の技と熟練の技を交互に
    const win = (v) => { u = v; flip = 0; const s = structuredClone(s0); Object.assign(s, { jukuren, jukurenOk: true }); try { return fight(s, { mode: 'story', no, seed: seedOf(n, no, 5), rate: 0.8, ex: true, vary: true, mod, trace: (_a, b) => { if (rec && b.over) { ev.push((b.jk || []).reduce((x, o) => x + (o.S.ev || 0), 0)); } for (const x of b.members) if (!Number.isFinite(x.hp) || !Number.isFinite(x.guts)) throw Error('数が壊れた ' + kind); if (!Number.isFinite(b.foe.hp) || !Number.isFinite(b.dealt)) throw Error('数が壊れた ' + kind); } }).win; } catch (e) { if (/手番が終わらない/.test(e.message)) return false; throw e; } };
    let lo = Math.log(0.2), hi = Math.log(TEAM ? 12 : 5); for (let x = 0; x < 6; x++) { const mid = (lo + hi) / 2; if (win(Math.exp(mid))) lo = mid; else hi = mid; } rec = true; win(Math.exp(lo)); list.push((lo + hi) / 2);
  }
}
parentPort.postMessage(out);

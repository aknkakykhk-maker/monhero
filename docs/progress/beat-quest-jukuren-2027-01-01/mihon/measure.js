// 熟練の強さを測る(計算の遊び手)。本体のファイルは変えず、読む時だけ差し込む。
//   node docs/progress/beat-quest-jukuren-2027-01-01/mihon/measure.js [--seeds 24] [--jobs 4] [--nos 12,16,20] [--only none,one30,…] [--lv 60 --up 2](隊の Lv と、敵の倍率の幅) [--json 出す所]
// 出す数: 敵のライフと攻撃を同じ割合で上げていき、半分勝てる所(敵の倍率)。熟練なしの隊と比べた伸びが「敵に足す分」。手数は、敵が今のままの時
// 測っていない働き: 動く順を替える物(無拍子・押し返し)・狙われ方(物陰)・シールドと属性(射抜き・向かい風)・次の敵への持ち越し(貫き通し・渡り鈴)・澄み切り・二重奏・成績 +3%
'use strict';
const { Worker, isMainThread, workerData, parentPort } = require('node:worker_threads'), fs = require('fs'), R = require('path').resolve(__dirname, '../../../..');
const J = require('./kinds.js'), arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const TEAMS = [['Eiki', 'Tiger', 'Snegurochka'], ['KenshiMocchi', 'Mocchi', 'Yaobikuni'], ['Zan', 'Tiger', 'Undine']];
const MAIN = { Eiki: 'katana', Tiger: 'gauntlet', Snegurochka: 'bow', KenshiMocchi: 'katana', Mocchi: 'gauntlet', Yaobikuni: 'bell', Zan: 'katana', Undine: 'bell' };
// 1体が育てる物: one … 得意な1種類だけ / held … 持っている4本の種類ぜんぶ / stat … 持てる種類ぜんぶの「いつも効く分」だけ
const CASES = {
  none: {}, one30: { one: 30, plan: 'small' }, one100: { one: 100, plan: 'small' }, one300: { one: 300, plan: 'small' }, one100big: { one: 100, plan: 'big' },
  statSmall: { all: 100, plan: 'small' }, statBig: { all: 100, plan: 'big' }, allSmall: { all: 100, held: 100, plan: 'small' }, allBig: { all: 100, held: 100, plan: 'big' }, all300: { all: 300, held: 300, plan: 'small' },
  // 敵に足す分: その章までふつうに遊んだ人の育ち(持っている4種類が同じくらい)
  held15: { held: 15, own: 15, plan: 'small' }, held25: { held: 25, own: 25, plan: 'small' }, held35: { held: 35, own: 35, plan: 'small' }, held50: { held: 50, own: 50, plan: 'small' }, held70: { held: 70, own: 70, plan: 'small' },
};
if (!isMainThread) {
  const JKS = () => { // この中身は、ビートクエストの計算と同じ所で動く
    const has = (m, k, lv) => (m.jk && m.jk[k] >= lv), form = (t) => (t && t.from === 'arm' ? t.form : '');
    const over = (m, k) => Math.max(0, Math.floor(((m.jk[k] || 0) - 100) / 10));
    return { cfg: null,
      stat(m, key) { const c = this.cfg; m.jk = c && c.lv[m.sp]; const s = c && c.stat[m.sp]; if (!s) return; for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(m[k])) m[k] += s.atk; m.hpMax += s.hp; if (Number.isFinite(m.tough)) m.tough += s.def; if (Number.isFinite(m.def)) m.def += s.def; if (Number.isFinite(m.speed)) m.speed += s.spd; m.uke = 0; m.aim = 0; m.cs = 0; m.miss = 0; m.seen = 0; m.yo = has(m, 'bell', 94) ? 3 : 0; m.soft = 0; m.same = 0; m.rh = 0; },
      crit(st, i, t) { const m = st.members[i]; let v = 0; if (form(t) === 'katana') { if (has(m, 'katana', 1) && !m.first) v += 20; if (has(m, 'katana', 8) && m.miss) v += 10; if (has(m, 'katana', 23)) v += 5 * Math.min(4, m.seen || 0); } if (st.jkNext && st.jkNext.i !== i) v += st.jkNext.v; return v; },
      cdmg(st, i, t) { const m = st.members[i]; if (form(t) !== 'katana' || !m.jk) return 0; return (has(m, 'katana', 34) ? .06 * Math.min(3, m.cs || 0) : 0) + (has(m, 'katana', 81) && st.foe.hp >= st.foe.hpMax * .7 ? .15 : 0) + .01 * over(m, 'katana'); },
      pierce(st, i, t) { const m = st.members[i], a = has(m, 'bow', 1) && form(t) === 'bow' ? (.03 + .002 * over(m, 'bow')) * (m.aim || 0) : 0; return a + (st.jkMark && st.jkMark.i !== i && st.jkMark.r >= st.round ? .05 : 0); },
      back(m, v) { if (v > 0 && Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + v); }, // 安くなった分のガッツを返す
      after(st, i, t, crit, dmg) {
        const m = st.members[i], f = form(t), g = Number(t.guts) || 0; if (st.jkNext && st.jkNext.i !== i) st.jkNext = null;
        const bells = st.members.filter((x) => x.hp > 0 && x.yo > 0); if (bells.length && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * .01));
        if (!m.jk) { m.first = 1; return; }
        if (f === 'katana' && has(m, 'katana', 1)) {
          if (has(m, 'katana', 18) && m.wasCrit) this.back(m, Math.round(g * .2));
          if (crit) { m.cs = (m.cs || 0) + 1; m.seen = 0; m.miss = 0; if (has(m, 'katana', 40)) st.jkNext = { i, v: 10 }; if (has(m, 'katana', 43)) m.soft = .1; if (has(m, 'katana', 55) && Number.isFinite(m.x)) m.x = Math.min(100, m.x + 3); if (has(m, 'katana', 64) && !(st.foe.hp > 0)) this.back(m, 15); } else { m.cs = 0; m.miss = 1; }
          m.wasCrit = crit ? 1 : 0;
        }
        if (f === 'gauntlet' && has(m, 'gauntlet', 1)) { this.back(m, m.uke); if (has(m, 'gauntlet', 18)) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * .01 * m.uke)); if (has(m, 'gauntlet', 55) && m.uke >= 5) st.members.forEach((x) => { x.soft = Math.max(x.soft || 0, .1); }); m.uke = 0; }
        if (f === 'bell' && has(m, 'bell', 1)) {
          if (has(m, 'bell', 8) && m.yo > 0) this.back(m, 3); m.yo = has(m, 'bell', 55) && m.yo > 0 ? Math.min(5, m.yo + 1) : 3;
          const R = beatQuestTechRole(t) || {}, full = st.members.filter((x) => x.hp >= x.hpMax), low = st.members.filter((x) => x.hp > 0).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0], h = (R.heal || R.regen || 0);
          if (has(m, 'bell', 18) && h && full.length && low) low.hp = Math.min(low.hpMax, low.hp + Math.round(low.hpMax * h * .5 * full.length)); // あふれた分はおおよそ
          if (has(m, 'bell', 40)) full.forEach((x) => { if (Number.isFinite(x.x)) x.x = Math.min(100, x.x + 3); });
        }
        if (f === 'bow' && has(m, 'bow', 1)) { if (has(m, 'bow', 34)) st.jkMark = { i, r: st.round + 1 }; if (has(m, 'bow', 40) && st.foe.charge) this.back(m, Math.round(g * .3)); }
        m.first = 1;
      },
      take(st, j) { const m = st.members[j]; let v = 1 - (m.soft || 0); if (m.jk) { if (has(m, 'gauntlet', 8) && m.uke >= 3) v *= .94; if (has(m, 'gauntlet', 40)) v *= .925; if (has(m, 'gauntlet', 43)) v *= 1 - .03 * Math.min(3, m.same || 0); if (has(m, 'gauntlet', 72) && m.rh > 0) v *= .8; if (m.jk.gauntlet > 100) v *= 1 - .001 * over(m, 'gauntlet') * m.uke; } return v; },
      guard(st, j) { const up = st.members.map((m, i) => [i, m]).filter(([, m]) => m.hp > 0), low = up.slice().sort((a, b) => a[1].hp / a[1].hpMax - b[1].hp / b[1].hpMax)[0]; if (!low || low[0] !== j) return -1; const k = up.find(([i, m]) => i !== j && has(m, 'gauntlet', 23)); return k ? k[0] : -1; },
      hurt(st, j, to) { for (const k of new Set([j, to])) { if (k < 0) continue; const m = st.members[k]; m.soft = 0; m.hitNow = 1; m.rh = (m.rh || 0) + 1; m.same = (m.same || 0) + 1; if (!m.jk) continue; m.uke = has(m, 'gauntlet', 1) ? Math.min(5, (m.uke || 0) + 1) : 0; m.seen = (m.seen || 0) + 1; m.aim = has(m, 'bow', 94) ? Math.floor((m.aim || 0) / 2) : 0; }
        if (to >= 0 && has(st.members[to], 'gauntlet', 34)) this.back(st.members[j], 5);
        const bell = st.members.find((x) => x.hp > 0 && x.yo > 0 && has(x, 'bell', 23)), m = st.members[j]; if (bell && m.hp > 0 && m.hp < m.hpMax * .5 && !m.kit) { m.kit = 1; m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * .08)); } },
      round(st) { for (const m of st.members) { if (m.jk && has(m, 'bow', 1)) { if (!m.hitNow) m.aim = Math.min(4, (m.aim || 0) + 1); if (has(m, 'bow', 23)) this.back(m, m.aim); } m.hitNow = 0; m.rh = 0; if (m.yo > 0) m.yo -= 1; } },
    };
  };
  const A = '39-beat-quest-arm.jsx', T = '39-beat-quest-turn.jsx', put = (file, re, to) => [file, re, (...x) => (typeof to === 'function' ? to(...x) : to)];
  require(R + '/tools/mode/beat-quest-port-world').use({ text: [
    put(A, /const beatQuestArmRoundEnd = \(st\) => \{/, (x) => `const JK = (${JKS.toString()})();\n${x} JK.round(st);`), put(A, /(const beatQuestArmCarry = )/, (x) => `beatQuestArmRoundEnd.JK = JK;\n${x}`),
    put(A, /const c = Array\.isArray\(carry\) && carry\[i\]; m\.hp = c/, (x) => `JK.stat(m, key); ${x}`), put(A, /\* beatQuestExTake\(st, j\) \*/, () => '* beatQuestExTake(st, j) * JK.take(st, j) *'),
    put(A, /  const moved = to < 0 \? 0/, (x) => `  if (to < 0) { const k = JK.guard(st, j); if (k >= 0) { to = k; v = .2; } }\n${x}`), put(A, /  return c\.moved;\n\};/, () => '  JK.hurt(st, j, c.to); return c.moved;\n};'),
    put(T, /\+ beatQuestExCrit\(st, now\.i\)/, (x) => `${x} + JK.crit(st, now.i, t)`), put(T, /dmg0 \* crit2\.mul\)/, () => 'dmg0 * (crit2.mul + JK.cdmg(st, now.i, t)))'),
    put(T, /arm\.pierce \* 100\)/, () => '(arm.pierce + JK.pierce(st, now.i, t)) * 100)'), put(T, /    if \(st\.armed && t\) \{ const hit = st\.dealt - dealt0;/, (x) => `    if (st.armed && t) JK.after(st, now.i, t, critHit, st.dealt - dealt0);\n${x}`),
  ] });
  process.env.BQ_ALL31 = '1';
  const { Q, seedOf, key, fight } = require(R + '/tools/mode/beat-quest-port-run'), { fixed, levelOf } = require(R + '/tools/mode/beat-quest-port-teams'), JK = Q.beatQuestArmRoundEnd.JK;
  const build = (no, team) => {
    const s = fixed(no, 3, 0, 'story', team, workerData.lv || levelOf(no)); // 強めの隊の土台(防具・アクセあり)。武器だけ、決めた4本へ持ち替える
    const items = []; team.forEach((sp, i) => { const can = Q.BEAT_QUEST_ARM_CAN[sp], four = [MAIN[sp], ...['katana', 'gauntlet', 'bell', 'bow'].filter((f) => f !== MAIN[sp] && can.includes(f)), ...can.filter((f) => !['katana', 'gauntlet', 'bell', 'bow'].includes(f))].slice(0, 4); four.forEach((form, j) => items.push({ uid: `j${i}-${j}`, form, tier: 4, rarity: 'U', plus: 8, dup: 1 })); s.armWield[key(s.party.members[i])] = [0, 1, 2, 3].map((j) => `j${i}-${j}`); });
    s.arms = Q.beatQuestNormalizeArms({ items, gifts: [] }); return s;
  };
  const cfgOf = (c, team, s) => { const lv = {}, stat = {}; team.forEach((sp, i) => { const forms = s.arms.items.filter((w) => w.uid.startsWith(`j${i}-`)).map((w) => w.form), L = {}, S = { atk: 0, def: 0, hp: 0, spd: 0 }, add = (x) => Object.keys(S).forEach((k) => { S[k] += x[k]; });
    if (c.one) { L[MAIN[sp]] = c.one; add(J.sumAt(MAIN[sp], c.one, c.plan)); } if (c.held) forms.forEach((f) => { if (J.KINDS[f]) L[f] = c.held; });
    // 表のまだ無い種類のいつも効く分: 攻めの武器は刀、守りは手甲、支える武器は鈴と同じとみなす
    if (c.all || c.own) for (const f of c.own ? forms : Q.BEAT_QUEST_ARM_CAN[sp]) add(J.sumAt(J.KINDS[f] ? f : ['fan', 'flute', 'stick', 'baton', 'tome', 'flag', 'whip'].includes(f) ? 'bell' : ['hammer', 'mirror'].includes(f) ? 'gauntlet' : 'katana', c.all || c.own, c.plan)); lv[sp] = L; stat[sp] = S; }); return { lv, stat }; };
  const out = [];
  for (const [code, no, ti, u] of workerData.jobs) {
    const s = build(no, TEAMS[ti]); JK.cfg = code === 'none' ? null : cfgOf(CASES[code], TEAMS[ti], s); const force = JK.cfg && u === 1 ? JK.cfg.stat : null;
    const mod = (b) => { const f = { ...b.foe }; f.hpMax = Math.round(f.hpMax * u); f.hp = Math.round(f.hp * u); for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(f[k])) f[k] = Math.round(f[k] * u); return { ...b, foe: f }; };
    let win = 0, turns = 0; for (let n = 0; n < workerData.seeds; n++) { const r = fight(structuredClone(s), { mode: 'story', no, seed: seedOf(n, no, 5), rate: .8, ex: true, vary: true, mod, trace: (b0, b1) => { if (!Number.isFinite(b1.foe.hp) || b1.members.some((m) => !Number.isFinite(m.hp) || !Number.isFinite(m.guts))) throw Error('数が壊れた ' + code); } }); win += r.win; turns += r.win ? r.turns : 0; }
    out.push({ code, no, ti, u, n: workerData.seeds, win, turns, stat: force });
  }
  parentPort.postMessage(out);
} else {
  const seeds = Number(arg('seeds', 12)), jobsN = Number(arg('jobs', 4)), nos = arg('nos', '12,16,20').split(',').map(Number), only = arg('only', Object.keys(CASES).filter((k) => !CASES[k].own).join(',')).split(','), LV = Number(arg('lv', 0)), UP = Number(arg('up', 1)), U = [.3, .36, .43, .52, .62, .75, .9, 1, 1.2, 1.45].map((u) => +(u * UP).toFixed(3));
  const jobs = only.flatMap((c) => nos.flatMap((no) => TEAMS.flatMap((_, t) => U.map((u) => [c, no, t, u])))), t0 = Date.now();
  Promise.all(Array.from({ length: jobsN }, (_, k) => new Promise((ok, ng) => { const w = new Worker(__filename, { workerData: { seeds, lv: LV, jobs: jobs.filter((_, i) => i % jobsN === k) } }); w.on('message', ok); w.on('error', ng); }))).then((P) => {
    const all = P.flat(), half = (L) => { const p = U.map((u) => { const q = L.filter((x) => x.u === u); return q.reduce((a, x) => a + x.win, 0) / q.reduce((a, x) => a + x.n, 0); }); let i = p.findIndex((v) => v < .5); if (i < 0) return NaN; if (!i) return NaN; return Math.exp(Math.log(U[i - 1]) + (Math.log(U[i]) - Math.log(U[i - 1])) * (p[i - 1] - .5) / (p[i - 1] - p[i])); };
    // 手数: なしの隊が必ず勝てる、いちばん強い敵を相手にした時
    const at = (c, u) => { const L = all.filter((x) => x.code === c && x.u === u); return { p: L.reduce((a, x) => a + x.win, 0) / L.reduce((a, x) => a + x.n, 0), t: L.reduce((a, x) => a + x.turns, 0) / Math.max(1, L.reduce((a, x) => a + x.win, 0)) }; };
    const ref = U.filter((u) => at(only[0], u).p >= .97).at(-1) || U[0], t0s = at(only[0], ref).t;
    const rows = only.map((c) => { const L = all.filter((x) => x.code === c); return { code: c, half: half(L), turns: at(c, ref).t, byNo: nos.map((no) => half(L.filter((x) => x.no === no))) }; }), b = rows[0];
    for (const r of rows) console.log(r.code.padEnd(10), '半分勝てる敵の倍率', r.half.toFixed(3), `なしの ${(r.half / b.half).toFixed(2)}倍`, `| 手数 ${r.turns.toFixed(1)} (${Math.round(100 * (r.turns / t0s - 1))}%)`, '| 話ごと', r.byNo.map((x, i) => (x / b.byNo[i]).toFixed(2)).join(' '));
    console.log(`${jobs.length}組 × ${seeds}回・${Math.round((Date.now() - t0) / 1000)}秒`); if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ seeds, nos, lv: LV || 'その話の想定(11〜14)', rows }, null, 1) + '\n');
  }).catch((e) => { console.error(e); process.exitCode = 1; });
}

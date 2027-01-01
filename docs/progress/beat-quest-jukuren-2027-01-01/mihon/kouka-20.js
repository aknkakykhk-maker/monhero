// kouka.js が読む、残り20種類の中身。数は kinds-20.js の行にある。hooks は、ビートクエストの計算と同じ所で動く
//   me … その武器を育てた子 / p … 覚えた行の数を合わせた物(後の Lv. が前を上書き) / mine … その武器の技か / jt … 熟練の技か
'use strict';
const KINDS = require('./kinds-20.js');
const CAN3 = { spear: ['Mocchi', 'Tiger', 'Suezo'], axe: ['Mocchi', 'Tiger'], greatsword: ['Mocchi', 'Tiger'], fan: ['Suezo'], sword: ['Mocchi', 'Tiger', 'Suezo'], flute: ['Mocchi', 'Suezo'], hammer: ['Mocchi', 'Suezo'], whip: ['Suezo'], scythe: ['Tiger'], dagger: ['Tiger', 'Suezo'], cannon: ['Mocchi', 'Suezo'], baton: ['Suezo'], flag: ['Tiger'], chakram: ['Mocchi', 'Tiger', 'Suezo'], stick: ['Mocchi'], knuckle: ['Mocchi', 'Tiger'], claw: ['Tiger'], staff: ['Suezo'], tome: ['Suezo'], mirror: ['Suezo'] };
const TRIO = ['Mocchi', 'Tiger', 'Suezo'], FAR = { Mocchi: ['Eiki', 'Snegurochka'], Tiger: ['Golem', 'Yaobikuni'], Suezo: ['Zan', 'Undine'] };
const teams = (k) => { const W = CAN3[k], o = W.flatMap((w) => [[w, ...TRIO.filter((x) => x !== w)], [w, ...FAR[w]]]); while (o.length < 3) o.push([W[0], 'KenshiMocchi', 'Yaobikuni']); return o; };
// 本体の同じ武器の技 [威力, ガッツ] ランク1〜5(5は伸びを1つ先へ)と効果。a … いつも使う技 / b … 熟練の技と比べる技
const L5 = (x) => [...x, +(x[3] + (x[3] - x[2])).toFixed(2)], rk = (f) => [0, 1, 2, 3, 4].map(f);
const REAL = {
  spear: { n: [[12, 16], [17, 21], [23, 27], [31, 35], [41, 44]], a: rk((q) => ({ pierce: L5([.15, .2, .25, .3])[q], turns: 0 })) },
  axe: { n: [[14, 19], [19, 24], [26, 30], [35, 38], [45, 47]], a: rk((q) => ({ crit: [25, 30, 35, 40, 45][q], turns: 0 })) },
  greatsword: { n: [[14, 19], [19, 24], [26, 30], [35, 38], [45, 47]], a: rk((q) => ({ stagger: L5([.25, .3, .35, .4])[q], turns: 0 })) },
  fan: { n: [[0, 16], [0, 21], [0, 26], [0, 34], [0, 42]], a: rk((q) => ({ defUp: L5([.15, .2, .25, .35])[q], turns: 3 })), bn: [[11, 16], [16, 21], [22, 27], [30, 35], [40, 44]], b: rk((q) => ({ stagger: L5([.25, .3, .35, .4])[q], turns: 0 })) },
  flute: { n: [[0, 20], [0, 26], [0, 32], [0, 41], [0, 50]], a: rk((q) => ({ heal: L5([.15, .2, .25, .33])[q], turns: 0 })) },
  hammer: { n: [[13, 18], [18, 23], [24, 29], [32, 37], [41, 45]], a: rk((q) => ({ stagger: L5([.25, .3, .35, .4])[q], turns: 0 })) },
  whip: { n: [[9, 15], [14, 20], [19, 26], [26, 34], [35, 42]], a: rk((q) => ({ atkDown: L5([.15, .2, .25, .3])[q], turns: 2 })), bn: [[10, 15], [15, 20], [20, 26], [27, 34], [36, 42]], b: rk((q) => ({ stagger: L5([.25, .3, .35, .4])[q], turns: 0 })) },
  scythe: { n: [[11, 17], [16, 22], [22, 28], [30, 36], [40, 44]], a: rk((q) => ({ drain: L5([.15, .2, .25, .3])[q], turns: 0 })) },
  dagger: { n: [[9, 13], [14, 18], [19, 24], [26, 32], [35, 40]], a: rk((q) => ({ crit: [25, 30, 35, 40, 45][q], turns: 0 })) },
  cannon: { n: [[17, 24], [23, 30], [31, 37], [41, 46], [51, 55]], a: rk(() => ({ reload: 1, turns: 0 })) },
  baton: { n: [[0, 14], [0, 18], [0, 22], [0, 29], [0, 36]], a: rk((q) => ({ atkUp: L5([.15, .2, .25, .35])[q], turns: 2 })), bn: [[14, 18], [19, 23], [26, 29], [35, 37], [45, 46]], b: rk((q) => ({ teamGuts: [10, 15, 20, 25, 30][q], turns: 0 })) },
  flag: { n: [[0, 30], [0, 28], [0, 26], [0, 24], [0, 22]], a: rk(() => ({ lastStand: 1, turns: 0 })) },
  chakram: { n: [[12, 16], [17, 21], [23, 27], [31, 35], [40, 43]], a: rk((q) => ({ longWeak: [1, 1, 2, 2, 3][q], turns: 0 })), bn: [[11, 15], [16, 20], [22, 26], [30, 34], [39, 42]], b: rk((q) => ({ perWeak: L5([.1, .15, .2, .25])[q], turns: 0 })) },
  stick: { n: [[11, 15], [16, 20], [22, 26], [30, 34], [39, 42]], a: rk((q) => ({ teamGuts: [10, 15, 20, 25, 30][q], turns: 0 })) },
  knuckle: { n: [[7, 10], [10, 13], [14, 18], [19, 24], [24, 30]], a: rk(() => ({ comboUp: .15, turns: 0 })) },
  claw: { n: [[12, 16], [17, 21], [23, 27], [31, 35], [40, 43]], a: rk((q) => ({ crit: [25, 30, 35, 40, 45][q], turns: 0 })) },
  staff: { n: [[13, 17], [18, 22], [24, 28], [32, 36], [41, 44]], a: rk((q) => ({ elWeak: L5([.15, .2, .25, .3])[q], turns: 2 })) },
  tome: { n: [[0, 16], [0, 21], [0, 27], [0, 35], [0, 43]], a: rk((q) => ({ wall: L5([.25, .35, .45, .6])[q], turns: 0 })), bn: [[0, 14], [0, 18], [0, 23], [0, 29], [0, 35]], b: rk((q) => ({ heal: L5([.1, .13, .17, .22])[q], turns: 0 })) },
  mirror: { n: [[6, 13], [9, 18], [13, 25], [18, 32], [23, 39]], a: rk((q) => ({ reflect: L5([.25, .3, .35, .4])[q], turns: 0 })) },
  sword: { n: [[10, 14], [15, 19], [20, 25], [27, 33], [36, 42]], a: rk((q) => ({ crit: [25, 30, 35, 40, 45][q], turns: 0 })) },
};
const GROW = 1.5, TR = (k) => KINDS[k].list.filter((x) => x[3] !== 'g');
const params = (k, on) => Object.assign({}, ...TR(k).filter((x) => on.includes(x[0])).map((x) => x[3]));
const SETS = {}, TEAMS = {}, SAME = {};
for (const k of Object.keys(KINDS)) { const S = KINDS[k].stat; SETS[k] = { new: { traits: TR(k).map((x) => x[0]), stat: { 3: S[0], 20: S[1], 37: S[2] } } }; TEAMS[k] = teams(k).slice(0, 3); SAME[k] = teams(k); }
const wear = (k, a, b, c, jt) => { const R = REAL[k], q = c.rank - 1, J = KINDS[k].ranks[q], put = (o, n, r) => Object.assign(o, { power: Math.round(n[0] * GROW), guts: n[1], rank: c.rank, armRole: r }); put(a, R.n[q], R.a[q]); if (c.jt === 0) put(b, (R.bn || R.n)[q], (R.b || R.a)[q]); else { put(b, J, {}); b.jkt = 1; } };
const KEEP = ['za', 'zb', 'zc', 'zd', 'zcarry'];
const keep = (h) => Object.fromEntries(KEEP.map((k) => [k, h[k]]));
const begin = (b, h, last, c) => { const k = h.jk.kind; if (!KINDS[k]) return; const p = h.jk.p = params(k, c.on || []), z = last || {}; for (const x of [...KEEP, 'ze', 'zs']) h[x] = 0; h.zn = 0; for (const x of ['zl', 'zw', 'zg', 'zf', 'zr', 'zt', 'zp', 'zx', 'zsv']) b[x] = 0;
  if (k === 'axe') b.foe.cr = p.carry ? Math.floor((z.zcarry || 0) * p.carry) : 0; if (k === 'hammer') b.foe.st = p.keep ? z.zcarry || 0 : 0; if (k === 'fan' && p.carry) b.zl = b.round; if (k === 'whip') b.foe.rp = p.start || 0; if (k === 'scythe') h.za = p.keep ? z.za || 0 : 0; if (k === 'dagger') h.za = p.start || 0; if (k === 'claw') { b.foe.wd = 0; h.zbl = []; } if (k === 'staff') b.zel = p.keep && (z.zcarry || 0) ? ['前の色'] : []; if (k === 'tome') { h.za = Math.max(p.start || 0, p.keep ? Math.floor((z.za || 0) * p.keep) : 0); b.zpk = []; b.zpg = null; } if (k === 'mirror') { h.zm = []; h.zlast = 0; } if (k === 'knuckle') { h.zrt = -1; h.zup = 0; } if (['cannon', 'chakram', 'stick', 'knuckle'].includes(k)) h.za = p.start || 0; if (k === 'cannon') h.zb = 0; if (k === 'stick') { h.zb = z.zb || 0; if (p.keep) h.za = z.za || 0; } if (k === 'flag') h.za = Math.max(p.start || 0, p.keep ? Math.floor((z.za || 0) * p.keep) : 0); b.members.forEach((m) => { m.zst = 0; m.zhit = 0; }); b.zn2 = 0; b.zev = 0; b.zfx = 0; b.cz = []; b.gs = 0; b.zsk = 0; b.zj = 0; b.zd = 0;
  const q = b.queue; if (k === 'spear' && p.first && q.length) b.queue = [...q.filter((x) => x.who !== 'foe'), ...q.filter((x) => x.who === 'foe')]; };
const HOOKS = () => {
  const jt = (t) => !!(t && t.jkt), up = (st) => st.members.filter((x) => x.hp > 0), low = (st) => up(st).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0], high = (st) => up(st).sort((a, b) => b.hp / b.hpMax - a.hp / a.hpMax || b.hp - a.hp)[0];
  const heal = (m, v) => { if (m && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * v)); }, foeLeft = (st) => st.queue.slice(1).some((x) => x.who === 'foe'), all = (st) => beatQuestTechTarget(beatQuestFoeTechNow(st)) === 'all';
  const deal = (st, v) => { const d = Math.round(v); if (d > 0 && st.foe.hp > 0) { st.dealt += d; st.foe.hp = Math.max(0, st.foe.hp - d); } };
  const H = {
    spear: {
      mul(st, i, m, t, c, me, p, mine) { let v = st.round === 1 ? 1 + (p.r1 || 0) : 1; if (st.zg === st.round && m !== me) { v *= 1 + me.jk.fx; } if (m === me) { const f = foeLeft(st) || st.round === 1 || (p.jf && jt(t)); me.za = f ? 1 : 0; if (st.zg === st.round) v *= 1 + me.jk.fx; if (!mine) return v; if (f) { v *= 1 + (p.a || 0) + (p.chain || 0) * Math.min(3, me.zc || 0); if (p.aj && me.ze && !jt(t)) v *= 1 + p.aj; if (p.twice) v *= 1 + p.twice; } else v *= 1 + (p.late || 0); return v; }
        if (p.open) v *= 1 + (foeLeft(st) ? p.open : p.half ? p.open * p.half : 0); if (st.zw) v *= 1 + p.way; return v; },
      after(st, i, m, t, d, me, p, mine) { if (st.zg === st.round) st.zg = 0; if (m !== me) { st.zw = 0; return; } if (jt(t)) st.zg = st.round + 1; me.ze = jt(t) ? 1 : 0; if (!mine) return; if (me.za) { me.zc = (me.zc || 0) + 1; if (p.soft) me.zs = p.soft; if (p.weak) st.zf = p.weak; if (p.last) { st.queue = [st.queue[0], ...st.queue.slice(1).filter((x) => x.who !== 'foe'), ...st.queue.slice(1).filter((x) => x.who === 'foe')]; st.zl = st.round; if (p.way) st.zw = 1; } } else { me.zc = 0; if (p.rush) st.zr = 1; } },
      take(st, j, m, me, p) { let v = (1 - (st.zf || 0)) * (m === me ? 1 - (me.zs || 0) : 1); if (st.zl === st.round) { v *= 1 - (p.gap || 0); if (p.lowg && low(st) === m) v *= 1 - p.lowg; } return v; },
      foe(st) { st.zf = 0; }, order(st, me, p) { if (st.zr) { st.zr = 0; const k = st.members.indexOf(me), f = st.queue.findIndex((x) => x.who === 'foe'), a = st.queue.findIndex((x) => x.who === 'ally' && x.i === k); if (f >= 0 && a > f) { const q = st.queue.filter((_, n) => n !== a); q.splice(f, 0, { who: 'ally', i: k }); st.queue = q; } } },
    },
    axe: { dead: 1,
      mul(st, i, m, t, c, me, p, mine) { const n = st.foe.cr || 0; let v = (1 + (p.per || 0) * n) * (1 + (st.foe.zj || 0)); if (n >= 5) { if (m !== me) v *= 1 + (p.at5 || 0); if (c) v *= 1 + (p.crit || 0); } if (m === me && mine) { if (n >= 3) v *= 1 + (p.at3 || 0); if (n >= 10) v *= 1 + (p.at10 || 0); v *= 1 + (p.mine || 0) * n; if (jt(t)) v *= 1 + (p.jper || 0) * n; } return v; },
      add(st, me, p, n) { st.foe.cr = Math.min(p.max || 0, (st.foe.cr || 0) + n); me.zcarry = st.foe.cr; },
      after(st, i, m, t, d, me, p, mine) { if (m === me) { if (jt(t)) st.foe.zj = Math.max(st.foe.zj || 0, me.jk.fx); if (mine && p.c) { this.add(st, me, p, p.c + (me.zn ? 0 : p.c0 || 0) + (jt(t) ? p.cj || 0 : 0)); me.zn = 1; } } else if (d > 0 && p.team) { st.zev = (st.zev || 0) + 1; this.add(st, me, p, p.team); } },
      take(st, j, m, me, p) { const n = st.foe.cr || 0; return (1 - (p.dull || 0) * n) * (m === me && n >= 5 ? 1 - (p.foot || 0) : 1) * (p.lowg && n >= 10 && low(st) === m ? 1 - p.lowg : 1); },
      foe(st, me, p) { if (p.foe) this.add(st, me, p, p.foe); },
    },
    greatsword: {
      mul(st, i, m, t, c, me, p, mine) { if (m !== me) return st.zw ? 1 + p.next : 1; let v = 1; me.zu = 0; const g = Math.max(0, m.guts || 0); if (jt(t)) v *= 1 + me.jk.fx * Math.max(0, 1 - g / 60); if (!mine || (jt(t) && !p.j) || !p.use) return v; me.zu = Math.min(p.use, g); v *= (1 + (p.per || 0) * me.zu) * (me.zu >= 10 ? 1 + (p.big || 0) : 1); if (p.chain && me.zd) v *= 1 + p.chain; if (!me.zn) v *= 1 + (p.open || 0); if (p.all) { v *= 1 + p.all; if (p.half && st.jkLife <= .5) v *= 1 + p.half; if (p.pierce) v *= 1 + beatQuestPierceAdd(st.foe, beatQuestKindOf(t), p.pierce); } return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; return; } if (!mine) return; if (p.soft) me.zs = p.soft; me.zd = 0; if (me.zu || (p.all && (!jt(t) || p.j))) { m.guts = Math.max(0, m.guts - me.zu); if (p.all) { me.zd = 1; me.ze = st.round + 1; if (p.back) me.zb = Math.round(me.zu * p.back); if (p.weak) st.zf = p.weak; if (p.next) st.zw = 1; } me.zn = 1; } if (jt(t) && p.jback) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + Math.round(t.guts * p.jback)); },
      rest(st, m, me, p) { if (m === me && p.rest) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + p.rest); },
      take(st, j, m, me, p) { return (1 - (st.zf || 0)) * (m === me ? (1 - (me.zs || 0)) * (me.ze === st.round ? 1 - (p.after || 0) : 1) : 1); },
      foe(st) { st.zf = 0; }, round(st, me) { if (me.zb) { me.guts = Math.min(beatQuestGutsMaxOf(me), me.guts + me.zb); me.zb = 0; } },
    },
    fan: {
      on: (st) => st.zl > 0 && st.zl >= st.round - 1,
      mul(st, i, m, t, c, me, p) { let v = 1 + .005 * (me.jk.over || 0) * (m.zo ? 1 : 0); if (m.zo) v *= 1 + (p.miss || 0); if (m.zh) v *= 1 + (p.hit || 0); if (p.top && st.zl && m === high(st)) v *= 1 + p.top; if (st.zw && m !== me) v *= 1 + p.next; if (st.zl && p.all) v *= 1 + p.all; return v; },
      after(st, i, m, t, d, me, p, mine) { m.zo = 0; m.zh = 0; if (m !== me) { st.zw = 0; return; } if (jt(t)) { st.zf = me.jk.fx; st.zq = 1; if (p.next) st.zw = 1; } if (mine && p.pull) { st.zl = st.round; st.zk = jt(t) && p.long ? 2 : 1; if (p.soft) me.zs = p.soft; } },
      aim(st, m, me, p) { if (!st.zl && !st.zq) return 1; return m === high(st) ? (st.zq ? 999 : p.pull || 1) : 1; },
      take(st, j, m, me, p) { const A = all(st), key = st.round + '|' + st.log.length; if (st.zvk !== key) { st.zvk = key; st.zv = st.members.indexOf(high(st)); } const top = st.zl && st.zv === j; let v = (st.round === 1 ? 1 - (p.r1 || 0) : 1) * (1 - (st.zf || 0)) * (m === me ? 1 - (me.zs || 0) : 1); if (A) { v *= 1 - (p.wide || 0); if (p.wall && st.zl) v *= top ? 2.2 * (1 - (p.aim || 0)) : 0; } else if (top) v *= 1 - (p.aim || 0); return v; },
      foe(st, me, p) { const f = st.log[st.log.length - 1], vs = (f && f.vs) || []; if (st.zl) st.members.forEach((m, j) => { if (m.hp <= 0) return; if (vs[j] > 0) { m.zh = 1; } else { m.zo = 1; heal(m, p.heal || 0); } }); st.zf = 0; st.zq = 0; st.zk = (st.zk || 1) - 1; if (st.zk <= 0) st.zl = 0; },
    },
    sword: {
      type(st, me, p, t) { const b = p.both || (p.first && !me.zn) || (p.jb && jt(t)), z = st.zt || 'a'; return { a: b || z === 'a', g: b || z === 'g' }; },
      mul(st, i, m, t, c, me, p, mine) { const x = p.x || 1; let v = 1; if (m === me) { if (!mine || !p.a) return v; const y = me.zy = this.type(st, me, p, t); if (y.a) v *= 1 + p.a * x; if (p.sw && y.g) v *= 1 + p.sw; if (me.zr) v *= 1 + p.ret; v *= 1 + (p.chain || 0) * Math.min(3, me.zc || 0); } else if (m.zq > 0 && m.zqa) v *= 1 + p.a * x * m.zqx; if (p.all && up(st).every((z) => z === me || z.zq > 0)) v *= 1 + p.all; return v; },
      after(st, i, m, t, d, me, p, mine) { const was = st.zt || 'a'; st.zt = (Number(t.power) || 0) > 0 ? 'a' : 'g'; if (m !== me) { const pend = st.zp; if (m.zq) m.zq -= 1; return; } if (jt(t)) { const w = low(st); if (w) w.zs = Math.max(w.zs || 0, me.jk.fx); } if (!mine || !p.a) { me.zc = 0; return; } const y = me.zy || { a: 1 }, x = p.x || 1; me.zr = 0; me.zd = was; me.zn = 1; me.zc = (me.zc || 0) + 1;
        const grd = (w, v) => { w.zg = Math.max(w.zg || 0, v); }; if (y.g) { grd(me, p.g * x); heal(me, p.heal || 0); if (p.low) { const w = low(st); if (w) grd(w, p.low); } }
        if (p.pass) { const n = st.members.length; let k = 0; for (let s = 1; s < n && k < p.pass; s++) { const w = st.members[(i + s) % n]; if (w === me || w.hp <= 0) continue; const e = jt(t) ? p.jp || 1 : 1; w.zq = 1; w.zqa = y.a ? 1 : 0; w.zqx = e; if (y.g) grd(w, p.g * x * e); k++; } } },
      take(st, j, m, me) { return (1 - (m.zg || 0)) * (1 - (m.zs || 0)); },
      hurt(st, m, me, p) { if (m === me && me.zg && p.ret) me.zr = 1; m.zg = 0; }, foe(st) { st.zt = 'g'; },
    },
    flute: {
      mul(st, i, m, t, c, me, p) { const n = st.cz || [], left = up(st).filter((x) => x !== m && !n.includes(st.members.indexOf(x)) && st.queue.slice(1).some((q) => q.who === 'ally' && st.members[q.i] === x)).length; let v = 1; if (left === 0 && up(st).length > 1) { if (p.fin) st.zev = (st.zev || 0) + 1; v *= 1 + (p.fin || 0) + (p.jfin && st.zj === st.round ? p.jfin : 0); v *= 1 + .005 * (me.jk.over || 0); } else if (n.length) v *= 1 + (p.mid || 0); if (st.zg >= st.round) v *= 1 + me.jk.fx2; if (st.gs) { v *= 1 + (p.chain || 0) * Math.min(3, st.gs) + (p.full || 0); if (!n.length) v *= 1 + (p.lead || 0); } if (st.zw && m !== me) v *= 1 + p.next; return v; },
      after(st, i, m, t, d, me, p, mine) { st.cz = [...(st.cz || []).filter((x) => x !== i), i]; if (m !== me) st.zw = 0; if (m === me && jt(t)) { up(st).forEach((x) => heal(x, me.jk.fx)); st.zg = st.round + 1; if (p.jlow) heal(low(st), p.jlow); st.zj = st.round; } if (mine) { if (p.next) st.zw = 1; if (p.soft) st.zf = p.soft; } }, foe(st) { st.zf = 0; },
      take(st, j, m, me, p) { return (1 - (st.zf || 0)) * (st.round === 1 ? 1 - (p.r1 || 0) : 1) * (st.gs ? 1 - (p.g || 0) : 1); },
      round(st, me, p) { const ok = up(st).length > 1 && up(st).every((x) => (st.cz || []).includes(st.members.indexOf(x))); st.gs = ok ? (st.gs || 0) + 1 : 0; st.cz = []; if (ok && p.h) up(st).forEach((x) => heal(x, p.h)); if (ok && p.lowh) heal(low(st), p.lowh); },
    },
    hammer: {
      add(st, me, p, n) { if (!p.c) return; st.foe.st = Math.min(p.max, (st.foe.st || 0) + n * (p.boss && beatQuestBraceNow(st) ? 2 : 1)); if (p.rest && st.foe.st >= p.rest && !st.zsk) { st.foe.st = 0; st.zev = (st.zev || 0) + 1; if (p.all) st.zd = st.round + 1; if (p.next) st.zw = 1; if (p.heal) heal(low(st), p.heal); const k = st.queue.findIndex((x, n) => n > 0 && x.who === 'foe'); if (k > 0) st.queue = st.queue.filter((_, n) => n !== k); else st.zsk = 1; } me.zcarry = st.foe.st; },
      mul(st, i, m, t, c, me, p, mine) { const n = st.foe.st || 0; let v = st.zd >= st.round && p.all ? 1 + p.all : 1; if (m !== me) return v * (n >= 3 ? 1 + (p.at || 0) : 1) * (st.zw ? 1 + p.next : 1) * (st.zx ? 1 + p.jn : 1); if (!mine) return v; if (n >= 3) v *= 1 + (p.at3 || 0); if (n >= 5) v *= 1 + (p.at5 || 0); if (me.zr) v *= 1 + (p.ret || 0); if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; st.zx = 0; return; } if (jt(t)) { st.foe.zh = 2; if (p.jn) st.zx = 1; } if (!mine) return; me.zr = 0; if (p.soft) me.zs = p.soft; this.add(st, me, p, 1 + (me.zn ? 0 : p.c0 || 0) + (jt(t) ? p.cj || 0 : 0)); me.zn = 1; },
      take(st, j, m, me, p) { const n = st.foe.st || 0; return (1 - (p.dull || 0) * n) * (st.foe.zh ? 1 - me.jk.fx : 1) * (m === me ? (1 - (me.zs || 0)) * (n >= 3 ? 1 - (p.foot || 0) : 1) : 1); },
      foe(st, me, p) { me.zr = 1; if (st.foe.zh) st.foe.zh -= 1; this.add(st, me, p, 1); }, order(st) { if (st.zsk) { const k = st.queue.findIndex((x) => x.who === 'foe'); if (k >= 0 && st.queue.length > 1) st.queue = st.queue.filter((_, n) => n !== k); st.zsk = 0; } },
    },
    whip: {
      mul(st, i, m, t, c, me, p, mine) { const n = st.foe.rp || 0; let v = 1 + (p.per || 0) * n; if (m !== me) return v * (n >= 3 ? 1 + (p.at3 || 0) : 1) * (st.zw ? 1 + p.next : 1); if (!mine) return v; v *= 1 + (p.mine || 0) * n; if (me.zr) v *= 1 + (p.ret || 0); if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; return; } if (jt(t)) me.zb = d * me.jk.fx; if (!mine) return; me.zr = 0; if (!p.c) return; me.za = d; st.foe.rp = Math.min(p.max, (st.foe.rp || 0) + p.c + (me.zn ? 0 : p.c0 || 0) + (jt(t) ? p.cj || 0 : 0)); me.zn = 1; if (p.next && st.foe.rp >= 2) st.zw = 1; },
      take(st, j, m, me, p) { const n = st.foe.rp || 0; return (1 - (p.dull || 0) * n) * (m === me && n >= 2 ? 1 - (p.foot || 0) : 1) * (p.lowg && n >= 3 && low(st) === m ? 1 - p.lowg : 1); },
      foe(st, me, p) { me.zr = 1; if (me.zb) { deal(st, me.zb); me.zb = 0; } if (p.bite && st.foe.rp) { st.zev = (st.zev || 0) + 1; deal(st, p.bite * st.foe.rp * (me.za || 0)); } },
    },
    scythe: {
      got(st, me, p, n) { if (!p.per) return; const a = me.za || 0; me.za = Math.min(p.max, a + n); if (p.heal) heal(me, p.heal); if (p.low) heal(low(st), p.low); if (p.next) st.zw = 1; },
      life: (st) => (Number.isFinite(st.jkLife) ? st.jkLife : st.foe.hp / st.foe.hpMax),
      mul(st, i, m, t, c, me, p, mine) { const L = this.life(st), n = me.za || 0; if (m !== me) return (n >= 2 ? 1 + (p.team || 0) : 1) * (st.zw ? 1 + p.next : 1); let v = 1; if (jt(t)) v *= 1 + me.jk.fx * (1 - L); if (!mine) return v; v *= 1 + (p.per || 0) * n; if (n >= 2) v *= 1 + (p.half || 0); if (p.reap && L <= p.at) v *= 1 + p.reap; if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) st.zw = 0; const L = st.foe.hpMax >= 1e9 ? this.life(st) : Math.max(0, st.foe.hp) / st.foe.hpMax, q = Math.min(4, Math.floor((1 - L) * 4 + 1e-6)); if (q > (st.foe.sq || 0)) { this.got(st, me, p, q - (st.foe.sq || 0)); st.foe.sq = q; } if (mine && jt(t) && p.cj) this.got(st, me, { ...p, heal: 0, low: 0, next: 0 }, 1); },
      take(st, j, m, me, p) { return m !== me ? 1 : (1 - (p.dark || 0) * (me.za || 0)) * (this.life(st) > .5 ? 1 - (p.hide || 0) : 1); },
    },
    cannon: { // za 火薬 / zb 熟練の技で次が強くなる分 / zc こめている間か / zd 直前が大砲弾か
      mul(st, i, m, t, c, me, p, mine) { if (m !== me) return (st.zw ? 1 + (p.next || 0) : 1) * (me.zc ? 1 + (p.help || 0) : 1); const n = me.za || 0; let v = 1 + (me.zb || 0); me.zd = 0; if (!mine) return v; if (jt(t)) return v * (1 + (p.jper || 0) * n); v *= 1 + (p.per || 0) * n; if (n >= 5) v *= 1 + (p.at4 || 0); if (me.zb) v *= 1 + (p.aim || 0); if (p.big && n >= p.need) { me.zd = 1; v *= (1 + p.big) * (1 + (p.twice || 0)); } return v; },
      after(st, i, m, t, d, me, p, mine) { const add = (n) => { if (p.c) me.za = Math.min(p.max, (me.za || 0) + n); }; if (m !== me) { st.zw = 0; add(1); return; } me.zb = jt(t) ? me.jk.fx : 0; if (mine && p.soft) me.zs = p.soft; if (!mine || jt(t)) { add(1); return; } me.za = 0; me.zc = 1; if (me.zd) { if (p.next) st.zw = 1; if (p.weak) st.zf = p.weak; } },
      take(st, j, m, me, p) { return (1 - (st.zf || 0)) * (m === me ? 1 - (me.zs || 0) : 1) * (me.zc ? 1 - (m === me ? p.fort || 0 : p.wall || 0) : 1); }, foe(st) { st.zf = 0; },
    },
    baton: { // st.zn2 あと何体が主役になるか / m.zst 主役 / st.zx 熟練の技の後か
      mul(st, i, m, t, c, me, p) { if (m === me) return 1; let v = 1; if (st.zw) v *= 1 + (p.clap || 0); if (st.zn2 > 0 && p.lead) { v *= (1 + p.lead) * (1 + (p.ex || 0)) * (1 + .005 * (me.jk.over || 0)); if (st.jkLife <= .5) v *= 1 + (p.half || 0); if (st.zx) v *= (1 + me.jk.fx) * (1 + (p.jl || 0)); } else if (st.zn2 > 0 && st.zx) v *= 1 + me.jk.fx; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; m.zst = 0; if (st.zn2 > 0) { st.zn2--; m.zst = 1; heal(m, (p.heal || 0) + (st.zx ? me.jk.fx2 : 0)); if (p.clap) st.zw = 1; } return; } st.zx = jt(t) ? 1 : 0; if (!mine) return; st.zn2 = p.two ? 2 : 1; if (p.soft) me.zs = p.soft; },
      take(st, j, m, me, p) { return (m === me ? 1 - (me.zs || 0) : 1) * (st.round === 1 ? 1 - (p.r1 || 0) : 1) * (m.zst ? 1 - (p.star || 0) : 1 - (p.seat || 0)); },
    },
    flag: {
      mul(st, i, m, t, c, me, p) { const n = me.za || 0; let v = (1 + (p.per || 0) * n) * (1 + .0025 * (me.jk.over || 0)); if (p.full && n >= 4) v *= 1 + p.full; if (me.zb) v *= 1 + me.jk.fx; if (m !== me && st.zw) v *= 1 + p.next; if (m.zhit) v *= 1 + (p.hit || 0); return v; },
      after(st, i, m, t, d, me, p, mine) { m.zhit = 0; if (m !== me) { st.zw = 0; return; } me.zb = jt(t) ? 1 : 0; if (jt(t)) { if (p.cj) me.za = Math.min(p.max, (me.za || 0) + p.cj); if (p.jheal) heal(low(st), p.jheal); } if (!mine) return; if (p.soft) me.zs = p.soft; if (p.next) st.zw = 1; },
      take(st, j, m, me, p) { const n = me.za || 0; return (1 - (p.g || 0) * n) * (me.zb ? 1 - me.jk.fx2 : 1) * (m === me ? 1 - (me.zs || 0) : 1) * (p.lowg && n >= 3 && low(st) === m ? 1 - p.lowg : 1); },
      hurt(st, m, me, p) { if (p.hit) m.zhit = 1; if (m.hp <= 0) { if (p.last && !st.zsv) { st.zsv = 1; m.hp = 1; } else me.za = p.keep ? Math.floor((me.za || 0) * p.keep) : 0; } },
      round(st, me, p) { if (p.c && up(st).length === st.members.length) me.za = Math.min(p.max, (me.za || 0) + 1); if (p.low) heal(low(st), p.low); },
    },
    chakram: {
      mul(st, i, m, t, c, me, p, mine) { const n = me.za || 0; let v = 1; if (m !== me) return (st.zw ? 1 + p.next : 1) * (st.zx ? 1 + p.jn : 1) * (n >= 3 ? 1 + (p.team || 0) : 1); if (jt(t)) v *= 1 + me.jk.fx * (Number.isFinite(st.jkLife) ? st.jkLife : st.foe.hp / st.foe.hpMax); if (!mine) return v; v *= 1 + (p.per || 0) * n; me.ze = p.ex ? Math.min(p.hits, n) : 0; v *= 1 + (p.ex || 0) * me.ze; if (me.zr) v *= 1 + (p.ret || 0); if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; st.zx = 0; return; } if (!mine) return; me.zr = 0; if (p.next && me.za >= 2) st.zw = 1; if (p.jn && jt(t)) st.zx = 1; if (p.weak && me.ze) st.zf = p.weak; if (p.max) me.za = Math.min(p.max, (me.za || 0) + 1); },
      take(st, j, m, me, p) { const n = me.za || 0; return (1 - (st.zf || 0)) * (m === me ? 1 - (p.dodge || 0) * n : 1) * (p.lowg && n >= 3 && low(st) === m ? 1 - p.lowg : 1); }, foe(st, me) { st.zf = 0; me.zr = 1; },
    },
    stick: { // za 拍 / zb 直前のばちの技のダメージ / zc 前の自分の番の後に技を使った仲間の数
      add(st, me, p, n) { if (!p.max) return; me.za = Math.min(p.max, (me.za || 0) + n); if (p.need && me.za >= p.need && me.zb) { deal(st, me.zb * p.all * up(st).length); me.za = p.left || 0; st.zev = (st.zev || 0) + 1; st.zd = st.round + 1; me.zu = 1; if (p.heal) up(st).forEach((x) => heal(x, p.heal)); } },
      mul(st, i, m, t, c, me, p, mine) { const n = me.za || 0; let v = p.buff && st.zd >= st.round ? 1 + p.buff : 1; if (m !== me) return v * (st.zw ? 1 + p.next : 1); if (jt(t)) v *= 1 + me.jk.fx * Math.min(2, me.zc || 0); if (!mine) return v; v *= 1 + (p.per || 0) * n; if (me.zu) v *= 1 + (p.up || 0); if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; me.zc = (me.zc || 0) + 1; this.add(st, me, p, 1); return; } me.zc = 0; if (mine) { if (jt(t) && p.weak) st.zf = p.weak; me.zb = d; me.zu = 0; if (p.next) st.zw = 1; if (p.soft) me.zs = p.soft; } this.add(st, me, p, 1); }, foe(st) { st.zf = 0; },
      take(st, j, m, me, p) { return (1 - (st.zf || 0)) * (m === me ? (1 - (me.zs || 0)) * ((me.za || 0) >= 3 ? 1 - (p.foot || 0) : 1) : 1) * (p.beat && (me.za || 0) >= 3 ? 1 - p.beat : 1); },
    },
    knuckle: { // za のり / zrt 前の自分の番の成績 / zup この番で数えたか
      nori(st, me, p, t) { if (me.zup) return; me.zup = 1; const q = Number.isFinite(st.jkRt) ? st.jkRt : 0; me.zg = q >= me.zrt - 1e-9 ? 1 : 0; me.zrt = q; if (!p.max) return; me.za = me.zg ? Math.min(p.max, (me.za || 0) + 1) : p.jk && jt(t) ? me.za || 0 : p.keep ? Math.ceil((me.za || 0) * p.keep) : 0; },
      mul(st, i, m, t, c, me, p, mine) { if (m !== me) return (st.zw ? 1 + p.next : 1) * ((me.za || 0) >= 3 ? 1 + (p.team || 0) : 1); this.nori(st, me, p, t); const n = me.za || 0; let v = 1; if (jt(t) && me.zg) v *= 1 + me.jk.fx; if (!mine) return v; v *= 1 + (p.per || 0) * n; if (n >= 2) v *= 1 + (p.at2 || 0); v *= 1 + (p.ex || 0) * n; me.ze = p.ex ? n : 0; if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; return; } this.nori(st, me, p, t); me.zup = 0; if (me.zg && p.next) st.zw = 1; if (!mine) return; if (p.soft) me.zs = p.soft; if (p.weak && me.ze >= 2) st.zf = p.weak; me.ze = 0; },
      take(st, j, m, me, p) { const n = me.za || 0; return (1 - (st.zf || 0)) * (m === me ? (1 - (me.zs || 0)) * (n >= 2 ? 1 - (p.foot || 0) : 1) : 1) * (p.lowg && n >= 3 && low(st) === m ? 1 - p.lowg : 1); }, foe(st) { st.zf = 0; },
    },
    claw: { // foe.wd 傷 / zb 直前の爪の技のダメージ / zbl 熟練の技の痛み(あと2回)
      mul(st, i, m, t, c, me, p, mine) { const n = st.foe.wd || 0; if (m !== me) return n >= 3 ? 1 + (p.team || 0) : 1; if (!mine) return 1; let v = (1 + (p.mine || 0) * n) * (n ? 1 + (p.at1 || 0) : 1); if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) return; if (jt(t)) me.zbl = [...(me.zbl || []), [2, d * me.jk.fx]]; if (!mine || !p.c) return; me.zb = d; st.foe.wd = Math.min(p.max, (st.foe.wd || 0) + 1 + (me.zn ? 0 : p.c0 || 0) + (jt(t) ? p.cj || 0 : 0)); me.zn = 1; if (p.soft) me.zs = p.soft; },
      take(st, j, m, me, p) { const n = st.foe.wd || 0; return (1 - (p.dull || 0) * n) * (m === me ? (1 - (me.zs || 0)) * (n >= 3 ? 1 - (p.foot || 0) : 1) : 1) * (p.lowg && n >= 5 && low(st) === m ? 1 - p.lowg : 1); },
      round(st, me, p) { const L = st.foe.hpMax >= 1e9 ? st.jkLife : st.foe.hp / st.foe.hpMax, n = st.foe.wd || 0; let v = (me.zbl || []).reduce((x, b) => x + b[1], 0); me.zbl = (me.zbl || []).map(([a, b]) => [a - 1, b]).filter(([a]) => a > 0); if (p.bite && n) { if (!p.fade) st.zev = (st.zev || 0) + 1; v += p.bite * n * (me.zb || 0) * (p.twice && L <= .5 ? p.twice : 1); if (p.fade) st.foe.wd = n - 1; } if (v) deal(st, v); },
    },
    staff: { // st.zel 敵に当たった属性の種類
      el: (m, mine) => (mine ? '杖' : m.el || beatQuestElOf(m.sp) || '無'),
      mul(st, i, m, t, c, me, p, mine) { const E = st.zel || [], own = m === me && mine, e = this.el(m, own), isNew = !E.includes(e) && E.length < 4, n = E.length + (isNew ? 1 : 0); let v = 1; if (p.c) { if (isNew) v *= 1 + (p.fresh || 0); v *= 1 + (n >= 3 && p.three ? p.three : n >= 2 ? p.two || 0 : 0); } if (m !== me) return v * (st.zw ? 1 + p.next : 1); if (jt(t)) v *= 1 + me.jk.fx * Math.min(3, n); if (!mine) return v; v *= 1 + (p.per || 0) * n; if (jt(t)) v *= 1 + (p.jper || 0) * n; return v; },
      after(st, i, m, t, d, me, p, mine) { if (d > 0) { const e = this.el(m, m === me && mine); if (!st.zel.includes(e) && st.zel.length < 4) st.zel = [...st.zel, e]; me.zcarry = 1; } if (m !== me) { st.zw = 0; return; } if (!mine) return; if (p.next) st.zw = 1; if (p.soft) me.zs = p.soft; if (jt(t) && p.jweak) st.zf = p.jweak; },
      take(st, j, m, me, p) { const n = (st.zel || []).length; return (1 - (st.zf || 0)) * (n >= 2 ? 1 - (p.fog || 0) : 1) * (m === me ? (1 - (me.zs || 0)) * (n >= 3 ? 1 - (p.foot || 0) : 1) : 1) * (p.lowg && n >= 3 && low(st) === m ? 1 - p.lowg : 1); }, foe(st) { st.zf = 0; },
    },
    tome: { // za 頁 / st.zpk その戦いで使った技 / st.zpg 最後に書いた技
      fresh: (st, i, t) => !(st.zpk || []).includes(i + ':' + t.id),
      mul(st, i, m, t, c, me, p) { const n = me.za || 0, f = this.fresh(st, i, t); let v = 1 + .0025 * (me.jk.over || 0); if (f) v *= 1 + (p.fresh || 0); if (n >= 4) v *= 1 + (p.at4 || 0); if (m !== me && st.zw) v *= 1 + p.next; return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) st.zw = 0; if (p.c && this.fresh(st, i, t)) { st.zpk = [...(st.zpk || []), i + ':' + t.id]; me.za = Math.min(p.max, (me.za || 0) + 1); if (m !== me || !mine) st.zpg = { d, k: i }; } if (m !== me) return; if (jt(t)) { const w = low(st); up(st).forEach((x) => heal(x, me.jk.fx)); if (w) { heal(w, (p.jh || 0) * (me.za || 0)); w.zg = Math.max(w.zg || 0, me.jk.fx2); } if (p.jweak) st.zf = p.jweak; } if (!mine) return; if (p.soft) me.zs = p.soft; if (p.next) st.zw = 1; if (p.echo && me.za >= 6 && st.zpg) { st.zev = (st.zev || 0) + 1; if (st.zpg.d > 0) deal(st, st.zpg.d * p.echo); else heal(low(st), .05); } },
      take(st, j, m, me, p) { const n = me.za || 0; return (1 - (st.zf || 0)) * (1 - (p.g || 0) * n) * (n >= 4 ? 1 - (p.g4 || 0) : 1) * (m === me ? 1 - (me.zs || 0) : 1) * (1 - (m.zg || 0)) * (p.lowg && n >= 5 && low(st) === m ? 1 - p.lowg : 1); },
      foe(st) { st.zf = 0; }, hurt(st, m) { m.zg = 0; }, round(st, me, p) { if (p.low) heal(low(st), p.low); },
    },
    mirror: { // zm 写した技の威力(多くて2つ) / zlast 敵が最後に使った技の威力
      mul(st, i, m, t, c, me, p, mine) { if (m !== me) return st.zw ? 1 + p.next : 1; const pw = Math.max(1, Number(t.power) || 1); let v = 1, add = jt(t) ? me.jk.fx * (me.zlast || 0) * 1.5 : 0; if (!mine) return 1 + add / pw; const L = me.zm || []; if (L.length || (p.jf && jt(t))) v *= 1 + (p.a || 0) * Math.max(1, L.length); add += (p.x || 0) * L.reduce((a, b) => a + b, 0) * 1.5; if (L.length && jt(t)) v *= 1 + (p.jx || 0); return v * (1 + add / pw); },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; return; } if (!mine) return; if (p.soft) me.zs = p.soft; if ((me.zm || []).length) { if (p.next) st.zw = 1; if (p.weak) st.zf = p.weak; me.zm = []; } },
      aim(st, m, me, p) { return m === me ? p.pull || 1 : 1; },
      hurt(st, m, me, p) { const T = beatQuestFoeTechNow(st), pw = Number(T && T.power) || 0, k = st.round + '|' + st.log.length; me.zlast = pw; if (!p.c || !pw || (m !== me && !p.team) || me.zmk === k) return; me.zmk = k; me.zm = [...(me.zm || []), pw].sort((a, b) => b - a).slice(0, p.max); },
      take(st, j, m, me, p) { return (1 - (st.zf || 0)) * (st.round >= 2 ? 1 - (p.know || 0) : 1) * (m === me ? (1 - (me.zs || 0)) * (1 - (p.base || 0)) : 1) * (p.lowg && (me.zm || []).length && low(st) === m ? 1 - p.lowg : 1); }, foe(st) { st.zf = 0; },
    },
    dagger: {
      mul(st, i, m, t, c, me, p, mine) { const n = me.za || 0; let v = n >= 4 && p.all ? 1 + p.all : 1; if (m !== me) return v * (st.zw ? (1 + (p.next || 0)) * (1 + (p.pass || 0)) : 1); if (jt(t)) v *= 1 + me.jk.fx * Math.min(3, me.zd || 0); if (!mine) return v; v *= 1 + (p.per || 0) * n; if (n >= 4) v *= 1 + (p.at4 || 0); me.ze = p.ex && (me.zc || 0) % p.every === p.every - 1 ? 1 : 0; if (me.ze) v *= 1 + p.ex; if (jt(t) && me.zb) v *= 1 + (p.jaf || 0); return v; },
      after(st, i, m, t, d, me, p, mine) { if (m !== me) { st.zw = 0; return; } if (jt(t)) me.zd = (me.zd || 0) + 1; if (!mine) return; me.zc = (me.zc || 0) + 1; me.zb = me.ze; if (p.per) me.za = Math.min(p.max, (me.za || 0) + 1 + (jt(t) ? p.cj || 0 : 0)); if (p.soft) me.zs = p.soft; if (me.ze) { if (p.next) st.zw = 1; if (p.weak) st.zf = p.weak; } },
      take(st, j, m, me, p) { return (1 - (st.zf || 0)) * (m === me ? (1 - (me.zs || 0)) * (1 - (p.dodge || 0) * (me.za || 0)) : 1); }, foe(st) { st.zf = 0; },
    },
  };
  const me = (st) => { const m = st.members.find((x) => x.jk && H[x.jk.kind]); return m && (m.hp > 0 || H[m.jk.kind].dead) ? m : null; }, run = (st, f, d, ...x) => { const w = me(st); if (!w) return d; const h = H[w.jk.kind]; return h[f] ? h[f](st, ...x, w, w.jk.p || {}) : d; };
  const mine = (w, t) => !!(t && t.from === 'arm' && t.form === w.jk.kind);
  return {
    dmg(st, i, t, c) { const w = me(st); if (!w || !t) return 1; const m = st.members[i], h = H[w.jk.kind], k = mine(w, t) && m === w; return h.mul(st, i, m, t, c, w, w.jk.p || {}, k) * (k && !['fan', 'flute', 'baton', 'flag', 'tome'].includes(w.jk.kind) ? 1 + .005 * (w.jk.over || 0) : 1); },
    after(st, i, t, d) { const w = me(st); if (!w || !t) return; const m = st.members[i]; H[w.jk.kind].after(st, i, m, t, d, w, w.jk.p || {}, mine(w, t) && m === w); },
    take(st, j) { return run(st, 'take', 1, j, st.members[j]); }, aim(st, m) { return run(st, 'aim', 1, m); },
    hurt(st, j, to) { for (const k of new Set([j, to])) if (k >= 0) { const m = st.members[k], w = me(st); if (w && H[w.jk.kind].hurt) H[w.jk.kind].hurt(st, m, w, w.jk.p || {}); m.zs = 0; } },
    foe(st) { run(st, 'foe', 0); }, round(st) { run(st, 'round', 0); }, order(st) { run(st, 'order', 0); }, rest(st, i) { run(st, 'rest', 0, st.members[i]); },
  };
};
// 満ちた技の割合: その節目の働きが出ている技か(強さの測りが数える)
const top = (m, st) => { const p = m.jk.p || {}, k = m.jk.kind; return { spear: p.last && (st.round === 1 || st.queue.slice(1).some((x) => x.who === 'foe')), axe: p.team && (st.foe.cr || 0) >= 5, greatsword: p.all, fan: p.pull >= 999, sword: p.pass, flute: p.fin && m === st.members[0] && st.gs > 0, hammer: p.rest && (st.foe.st || 0) + 2 >= p.rest, whip: p.bite && (st.foe.rp || 0) >= 2, scythe: p.reap && (Number.isFinite(st.jkLife) ? st.jkLife : st.foe.hp / st.foe.hpMax) <= p.at, dagger: p.ex && ((m.zc || 0) % p.every === p.every - 1), cannon: p.big && m.za >= p.need, baton: p.ex, flag: p.per >= .014 && m.za >= 1, chakram: p.ex && m.za >= 1, stick: p.need && m.za >= p.need - 1, knuckle: p.ex && m.za >= 1, claw: p.c && !p.fade && (st.foe.wd || 0) >= 2, staff: p.two && (st.zel || []).length >= 1, tome: p.at4 && m.za >= 4, mirror: p.x && (m.zm || []).length }[k]; }, pool = (m, st) => ({ spear: m.zc, axe: st.foe.cr, greatsword: m.guts, fan: 0, sword: m.zc, flute: st.gs, hammer: st.foe.st, whip: st.foe.rp, scythe: m.za, dagger: m.za, cannon: m.za, baton: 0, flag: m.za, chakram: m.za, stick: m.za, knuckle: m.za, claw: st.foe.wd, staff: (st.zel || []).length, tome: m.za, mirror: (m.zm || []).length }[m.jk.kind] || 0);
const EV = ['hammer', 'stick', 'flute', 'whip', 'claw', 'axe']; // 節目の働きを、技ではなく戦いの中の数(st.zev)で数える種類
module.exports = { EV, KINDS, TEAMS, SETS, SAME, wear, begin, keep, HOOKS, top, pool };

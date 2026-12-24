#!/usr/bin/env node
// 武器と技の作り直しの案(docs/progress/beat-quest-mitra-2026-12-24/DESIGN.md)の計算の試し。本体のコードは使わない・変えない(成績→倍率の曲線だけ本体と同じ数字)。
//   node role-sim.js [--comps 1500] [--rate 0.8] [--old]
// 敵1体と3体の隊(1体に武器4本)。1手ずつの選び方を山登りで探し、「上手に選んだ時に何ラウンドで倒せるか」を隊ごとに比べる。乱数で当たり外れは作らない
'use strict';
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? Number(args[args.indexOf(k) + 1]) : d);
const CURVE = { 1: [0.5, 0.15, 0.9, 0.8], 2: [0.25, 0.3, 0.94, 1.2], 3: [0.12, 0.42, 0.955, 1.5], 4: [0.05, 0.5, 0.97, 1.8] };
const mul = (r, k) => { const [b, lo, hi, p] = CURVE[k]; return b + (1.5 - b) * Math.pow(Math.max(0, Math.min(1, (r - lo) / (hi - lo))), p) + 0.25 * Math.max(0, r - 0.2); };
const crit = (r) => { const m = Math.max(0, r - 0.2) * 100; return m < 50 ? 0 : m >= 95 ? 1 : (10 + 90 * ((m - 50) / 45) ** 2) / 100; };
// p 威力 / k 技のランク / g ガッツ / ほかは効果。文は DESIGN.md の表と同じ
const W = {
  sword: { n: '剣', p: 22, k: 2, g: 20, extendBuff: 1 }, dagger: { n: '短剣', p: 13, k: 1, g: 12, perDebuff: 0.3 },
  stick: { n: 'ばち', p: 12, k: 1, g: 10, teamGuts: 20 }, bell: { n: '鈴', p: 8, k: 1, g: 18, regen: 0.1, t: 3 },
  staff: { n: '杖', p: 19, k: 2, g: 34, elWeak: 0.15, t: 3 }, bow: { n: '弓', p: 20, k: 2, g: 26, pierce: 0.3 },
  gauntlet: { n: '手甲', p: 14, k: 1, g: 12, cover: 0.6, t: 2 }, spear: { n: '槍', p: 20, k: 2, g: 26, first: 0.4 },
  flute: { n: '笛', p: 12, k: 2, g: 28, heal: 0.3, revive: 0.4 }, axe: { n: '斧', p: 24, k: 3, g: 46, defDown: 0.2, t: 2 },
  fan: { n: '扇', p: 12, k: 1, g: 18, defUp: 0.35, t: 3 }, whip: { n: '鞭', p: 16, k: 2, g: 18, atkDown: 0.35, t: 3 },
  baton: { n: 'タクト', p: 8, k: 2, g: 28, atkUp: 0.18, t: 3 }, claw: { n: '爪', p: 22, k: 2, g: 24, crit: 0.3 },
  hammer: { n: '大槌', p: 22, k: 2, g: 24, stagger: 0.6 }, katana: { n: '刀', p: 28, k: 3, g: 40, spendBuff: 0.4 },
  chakram: { n: '投げ輪', p: 22, k: 2, g: 20, extendDebuff: 1 }, greatsword: { n: '大剣', p: 48, k: 4, g: 62, vsDefDown: 0.5 },
  tome: { n: '魔導書', p: 14, k: 1, g: 16, wall: 0.7 }, scythe: { n: '鎌', p: 24, k: 3, g: 34, spendDebuff: 0.5, drain: 0.25 },
};
const IDS = Object.keys(W);
W.own1 = { n: '自分の技(強)', p: 17, k: 1, g: 26 }; W.own2 = { n: '自分の技(軽)', p: 10, k: 1, g: 8 }; // くじの隊には入れない
const ATK = opt('--atk', 0.75), HP = opt('--hp', 460), OLD = args.includes('--old'), CAP = 2.5;
const EFF = (r) => (r < 0.6 ? 0.5 : r < 0.8 ? 0.8 : r < 0.95 ? 1 : 1.25); // 効果の大きさは成績で変わる(0 にはしない)
const guard = (r) => 1 - 0.75 * Math.pow(Math.max(0, Math.min(1, (r - 0.2) / 0.78)), 1.1);
// 1つの手順を通す。plan[手番] = 武器の番号(ガッツが足りなければ、払えるいちばん安い技か「ためる」)
// 技が難しいほど成績が下がる分(ランク1〜4)。上手い人ほど下がりは小さい
const drop = (r, k) => Math.max(0, r - [0, 0, 0.02, 0.06, 0.1][k] * (1 - r) / 0.2);
// o … { hp 敵の体力, atk 敵の攻撃, pow 味方の攻撃の倍率, own: true なら空き枠に自分の技 }(balance.js が使う)
const run = (party, plan, r, log, o = {}) => {
  const M = party.map((ws, i) => ({ i, ws, hp: 1, g: 60, b: {}, cover: 0, regen: 0, grow: 0, th: ws.some((x) => W[x] && W[x].thunder) ? 0 : null, last: '', fav: 0, open: 0, ex: (o.ex || [])[i], big: 0, bolt: 0, bare: 0 })); let G = o.gauge || 0, used = 0, bloom = null; const GAIN = r >= 0.95 ? 14 : r >= 0.8 ? 11 : r >= 0.6 ? 8 : 5, HP0 = o.hp || HP, F = { hp: HP0, d: {}, stag: 0, fr: 0 }; let wall = 0, n = 0, foeTurn = 0;
  const eff = (OLD ? 1 : EFF(r)), scale = OLD ? 0.4 : 1, half = OLD ? 0.5 : 1, long = r >= 0.95 ? 1 : 0;
  const Q = new Set(o.quirks || ['twice']); let R0 = 1, cheer = 0; // 敵の癖
  const foe = () => { if (F.stop) { F.stop = 0; return; } if (F.fr) { F.fr = 0; F.late = 1.3; return; } foeTurn += 1; G = Math.min(100, G + GAIN); let v = (o.atk || ATK) * guard(r) * (1 - (F.d.atkDown ? F.d.atkDown.v : 0)) * (1 - F.stag); F.stag = 0;
    if (Q.has('munch')) { if (R0 % 2) return; v *= 1.3; } // もぐもぐ: 奇数ラウンドは食べていて動かない
    if (Q.has('swell')) v *= 1 + 0.6 * (1 - Math.max(0, F.hp) / HP0); // ふくらむ
    if (Q.has('cheer')) v *= 1 + 0.12 * cheer; // 歓声
    const big = Q.has('charge') && foeTurn % 3 === 0; if (Q.has('charge')) v *= big ? 2 : 0.85; // ためる大技(3回に1回)
    if (F.late) { v *= F.late; F.late = 0; } if (wall) { v *= 1 - wall; wall = 0; }
    const up = M.filter((m) => m.hp > 0), all = foeTurn % 3 === 0; if (!up.length) return;
    const hit = (m, x) => { x *= (1 - (m.b.defUp ? m.b.defUp.v : 0)) * (m.open ? 1.5 : 1) * (m.bare ? 2 : 1); if (m.th) m.th -= 1; const c = up.find((y) => y !== m && y.cover > 0); if (c) { c.hp -= x * 0.6 * 0.6; x *= 0.4; } m.hp -= x; };
    if (all) up.forEach((m) => hit(m, v * 0.45)); else if (Q.has('aimWeak')) hit(up.reduce((a, b) => (b.hp < a.hp ? b : a)), v * 1.6); // 弱い子をにらむ: かばう子がいれば、その子が代わりに受ける
    else hit(up.find((m) => m.cover > 0) || up[foeTurn % up.length], v);
    if (Q.has('steal') && foeTurn % 2 === 0) { const id = ['atkUp', 'defUp', 'regen'].find((x) => M.some((m) => m.b[x])); if (id) { M.forEach((m) => { delete m.b[id]; }); F.hp = Math.min(HP0, F.hp + HP0 * 0.1); } } // 盗む: 2回に1回、強化を1種類取って自分の元気にする
    if (Q.has('echo') && F.top) { F.top.m.hp -= F.top.d / 420; F.top = null; } }; // こだま: いちばん強く撃った子へ返す
  for (let round = 1; round <= 15; round++) {
    for (const m of M) {
      if (m.hp <= 0) { if (m.i === Math.min(1, M.length - 1)) foe(); continue; } const at = n++; if (!plan.length) return null;
      m.bare = 0; const dig = plan[at % plan.length] % 5; if (plan[18 + (at % 18)] % 5 < 3 && m.ex && G >= 100) { G = 0; used += 1; const X = m.ex, E2 = EFF(r), hit = (p) => { const d = (o.pow || 1) * p * mul(drop(r, 4), 4) * (1 + (F.d.defDown ? F.d.defDown.v : 0)) * (F.lock ? 1.3 : 1) * (Q.has('shell') && !F.d.defDown ? 0.6 : 1); F.hp -= d; return d; };
        if (X.kind === 'big') { m.g = 100; m.big = 3; if (X.true) M.forEach((x) => { if (x.hp > 0) x.g = 100; }); }
        if (X.kind === 'bolt') { m.bolt = 3; m.boltN = X.true ? 0.7 : 0.45; hit(25); }
        if (X.kind === 'magic') { hit(70 * 1.3); if (X.true) M.forEach((x) => { if (x.hp > 0) x.g = Math.min(100, x.g + 30); }); }
        if (X.kind === 'allin') { hit(95); m.bare = 1; if (X.true) F.stag = 0.6; }
        if (X.kind === 'lock') { F.stop = 1; F.lock = X.true ? 4 : 3; }
        if (X.kind === 'bloom') bloom = { n: 0, d: 0, true: X.true };
        if (F.hp <= 0) return { round, turns: n + foeTurn, left: M.reduce((a, x) => a + Math.max(0, x.hp), 0) / M.length, win: true, used };
        }
      let w = W[m.ws[dig]] || null;
      if (w && w.g > m.g) w = null;
      if (log) log.push(`${round}R ${m.i + 1}体目 ${w ? w.n : 'ためる'}`);
      if (!w) { m.g = Math.min(100, m.g + 45); m.last = ''; m.fav = 0; } else {
        m.g -= w.g; let k = 1; const buffs = Object.keys(m.b).filter((x) => m.b[x]), debs = Object.keys(F.d).filter((x) => F.d[x]);
        k *= 1 + (m.b.atkUp ? m.b.atkUp.v : 0); k *= 1 + (F.d.defDown ? F.d.defDown.v : 0); k *= 1 + (F.d.elWeak ? F.d.elWeak.v : 0);
        if (w.perDebuff) k *= 1 + w.perDebuff * scale * debs.length; if (w.pierce) k *= 1 + w.pierce * scale; if (w.first && m.i < 1) k *= 1 + w.first * scale;
        if (w.vsDefDown && F.d.defDown) k *= 1 + w.vsDefDown * scale;
        if (w.spendBuff && buffs.length) { k *= 1 + w.spendBuff * scale * buffs.length; m.b = {}; }
        if (w.spendDebuff && debs.length) { k *= 1 + w.spendDebuff * scale * debs.length; F.d = {}; }
        // ── その子だけの技(ORIGINAL-TECHS.md): grow 元気をためて殴る / thunder 雷 / favor ごきげん / allIn 守りを捨てて次を1.6倍 / allGuts 残りのガッツを全部のせる / freeze 敵の技を先送り
        if (m.grow && w.p >= 16) { k *= 1 + 0.25 * m.grow; m.grow = 0; }
        if (w.thunder) { k *= 1 + 0.2 * m.th + (m.th === 3 ? 0.3 : 0); m.th = 0; } else if (m.th !== null) m.th = Math.min(3, m.th + 1);
        if (m.open) { k *= 1.6; m.open = 0; } if (w.allGuts) { k *= 1 + m.g / 100; m.g = 0; }
        m.fav = w.favor && m.last === w.n ? Math.min(2, m.fav + 1) : 0; m.last = w.n; if (w.favor) k *= [1, 1.2, 1.6][m.fav];
        const c = m.fav >= 2 ? 1 : Math.min(1, crit(drop(r, w.k)) + (w.crit || 0) * scale ); k = Math.min(CAP * 1.6, k) * (1 + 0.3 * c); if (m.big) k *= 1.5; if (m.bolt) k *= 1 + m.boltN; if (F.lock) k *= 1.3; if (Q.has('shell') && !F.d.defDown) k *= 0.6; // 固い守り: 防御ダウンの間だけ崩れる
        const d = (o.pow || 1) * w.p * mul(drop(r, w.k), w.k) * k; F.hp -= d; G = Math.min(100, G + GAIN); if (bloom) { bloom.n += 1; bloom.d += d; if (bloom.true) M.forEach((x) => { if (x.hp > 0) x.hp = Math.min(1, x.hp + 0.05); }); if (bloom.n >= 5) { F.hp -= bloom.d * 0.6; bloom = null; } } if (!F.top || F.top.d < d) F.top = { m, d }; if (w.drain) m.hp = Math.min(1, m.hp + w.drain * d / 150);
        if (F.hp <= 0) return { round, turns: n + foeTurn, left: M.reduce((a, x) => a + Math.max(0, x.hp), 0) / M.length, win: true, used };
        const put = (o, id, v, half2 = 1) => { const T = Math.max(1, (OLD ? 2 : w.t) + long - (half2 < 1 ? 1 : 0)); const x = v * eff * scale * half2; if (!o[id] || o[id].v * o[id].t <= x * T) o[id] = { v: x, t: T }; };
        for (const id of ['defDown', 'elWeak', 'atkDown']) if (w[id]) { put(F.d, id, w[id], half); cheer = 0; }
        const up = M.filter((x) => x.hp > 0);
        for (const id of ['atkUp', 'defUp', 'regen']) if (w[id]) up.forEach((x) => put(x.b, id, w[id]));
        if (w.extendBuff) up.forEach((x) => Object.values(x.b).forEach((b) => { if (b) b.t += 1; })); if (w.extendDebuff) Object.values(F.d).forEach((b) => { if (b) b.t += 1; });
        if (w.teamGuts) up.forEach((x) => { x.g = Math.min(100, x.g + w.teamGuts * eff); });
        if (w.heal) { up.forEach((x) => { x.hp = Math.min(1, x.hp + w.heal * eff); }); const dead = M.find((x) => x.hp <= 0); if (dead) { dead.hp = w.revive * eff; dead.b = {}; } }
        if (w.grow && r >= 0.6 && m.grow < 3) { m.grow += 1; } if (w.allIn) m.open = 1; if (w.freeze && !F.cd) { F.fr = 1; F.cd = 4; }
        if (w.cover) m.cover = w.t; if (w.stagger) F.stag = Math.max(F.stag, w.stagger * eff * scale); if (w.wall) wall = Math.max(wall, w.wall * eff * scale);
      }
      if (m.i === Math.min(1, M.length - 1)) foe(); if (Q.has('twice') && F.hp < HP0 / 2 && m.i === 2) foe(); // 癖「半分を切ると2回動く」。癖を渡さない時は前の試しと同じ(QUIRKS.md)
      if (M.every((x) => x.hp <= 0)) return { round, turns: n + foeTurn, left: 0, win: false };
    }
    R0 = round + 1; cheer += 1; if (F.lock) F.lock -= 1; for (const x of M) { if (x.big) x.big -= 1; if (x.bolt) x.bolt -= 1; }
    for (const x of M) { if (x.hp > 0 && x.b.regen) x.hp = Math.min(1, x.hp + x.b.regen.v); x.g = Math.min(100, x.g + 25); if (x.cover) x.cover -= 1;  for (const k of Object.keys(x.b)) if (x.b[k] && --x.b[k].t <= 0) delete x.b[k]; }
    if (F.cd) F.cd -= 1; for (const k of Object.keys(F.d)) if (--F.d[k].t <= 0) delete F.d[k];
  }
  return { round: 16, turns: 60, left: 0, win: false };
};
let seed = opt('--seed', 5); const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const score = (x) => (x.win ? x.turns - x.left * 1.5 : 100);
// 手順の山登り。隊ごとに同じ回数
const best = (party, r, tries = 260, o = {}) => { let p = Array.from({ length: 36 }, () => Math.floor(rnd() * 5)), s = run(party, p, r, null, o), v = score(s);
  for (let i = 0; i < tries; i++) { if (i === 90 || i === 180) { const q = Array.from({ length: 36 }, () => Math.floor(rnd() * 5)), t = run(party, q, r, null, o); if (score(t) < v) { p = q; s = t; v = score(t); } continue; }
    const q = p.slice(); for (let k = 0; k < 1 + (i % 3); k++) q[Math.floor(rnd() * 36)] = Math.floor(rnd() * 5); const t = run(party, q, r, null, o); if (score(t) <= v) { p = q; s = t; v = score(t); } } return { ...s, score: v, plan: p }; };
const pick4 = () => { const o = new Set(); while (o.size < 4) o.add(IDS[Math.floor(rnd() * IDS.length)]); return [...o]; };
module.exports = { W, IDS, run, best, pick4 };
if (require.main === module) {
  const N = opt('--comps', 1500), r = opt('--rate', 0.8), rows = [];
  for (let i = 0; i < N; i++) { const party = [pick4(), pick4(), pick4()], b = best(party, r); rows.push({ party, ...b }); }
  rows.sort((a, b) => a.score - b.score); const win = rows.filter((x) => x.win), q = (f, a) => { const v = a.map(f).sort((x, y) => x - y); if (!v.length) return '-'; return [v[0], v[Math.floor(v.length * 0.1)], v[Math.floor(v.length / 2)], v[Math.floor(v.length * 0.9)], v[v.length - 1]].map((x) => +x.toFixed(2)).join(' / '); };
  console.log(`${OLD ? '今の大きさの効果(4割・ボスで半分)' : '案の大きさ'} 成績${r * 100}% 隊${N}組 勝ち${Math.round(100 * win.length / N)}% 番(最短/上位1割/真ん中/下位1割/最長) ${q((x) => x.turns, win)} ラウンド ${q((x) => x.round, win)}`);
  const top = rows.slice(0, Math.floor(N / 10)), use = (a) => Object.fromEntries(IDS.map((k) => [k, a.filter((x) => x.party.some((m) => m.includes(k))).length / a.length]));
  const A = use(top), B = use(rows); console.log('上位1割での入りやすさ(全体を1として): ' + IDS.map((k) => [W[k].n, A[k] / B[k]]).sort((a, b) => b[1] - a[1]).map(([n, v]) => `${n}${v.toFixed(2)}`).join(' '));
  rows.slice(0, 3).forEach((x) => console.log(`  ${x.turns}番 残${Math.round(x.left * 100)}% ` + x.party.map((m) => m.map((k) => W[k].n).join('・')).join(' | ')));
}

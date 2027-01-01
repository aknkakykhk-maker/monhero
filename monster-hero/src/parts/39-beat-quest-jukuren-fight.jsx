// ── ビートクエスト: 武器の熟練の、戦いの中の働き(計算だけ) ── 中身の表は 39-beat-quest-jukuren-kinds.jsx・Lv. と保存は 39-beat-quest-jukuren.jsx
//   呼ぶのは 39-beat-quest-turn.jsx と 39-beat-quest-arm.jsx。どこも st.jk がある時だけ。公開の印が切の間は equip.jukuren が渡らないので、st.jk は作られない
//   st.jk … [{ i:隊員の番号, k:武器の種類, lv, won, S:{ 持ち主の、この戦いの数 }, M:[隊員ごとの数] }]。全部 JSON になる物だけ / st.jkR … 形態が変わる前までのラウンドの数
//   S の共通の名前: zw・zx 次に動く仲間のダメージ / zf 敵の次の攻撃を弱める分 / fx・fx2 最後に使った熟練の技の効果 / ev その種類の節目の働きが出た数 / fin とどめの決め方(育ちの条件)
//   M の共通の名前: s・g 次の被ダメージを減らす分
//   重なり: 同じ種類を2体が持つ時、敵に付く物(MARK の種類のダメージ・痛み)と被ダメージは、効き目の大きい方1つだけ(窓口 2027-01-02)。種類が違えば掛け合わせる
//   倒れた持ち主の働きは止まる(斧の「ひび」だけは残る)。回復は立っている子だけ
const BEAT_QUEST_JUKUREN_MARK = new Set(['axe', 'hammer', 'whip', 'claw', 'staff']);

// ── 覚えている数 ── その種類の全部の数を0で並べ、覚えた行の v を Lv. の順に上書きする。刀・手甲・鈴・弓は行の Lv. をそのまま名前にする(p[30] が 1 なら覚えている)
const BEAT_QUEST_JUKUREN_P = new Map();
const beatQuestJukurenP = (k, lv, won) => {
  const key = `${k}|${Math.min(100, lv)}|${won}`;
  if (!BEAT_QUEST_JUKUREN_P.has(key)) {
    const rows = beatQuestJukurenRows(k).filter((r) => r.sys !== 'sodachi'), p = {};
    for (const r of rows) for (const n of r.v ? Object.keys(r.v) : []) p[n] = 0;
    for (const r of rows) if (lv > 0 && beatQuestJukurenHas(r, lv, won)) { if (!r.stat && !r.rank) p[r.lv] = 1; if (r.v) Object.assign(p, r.v); }
    BEAT_QUEST_JUKUREN_P.set(key, Object.freeze(p));
  }
  return BEAT_QUEST_JUKUREN_P.get(key);
};

// ── 道具 ──
const bqjUp = (st) => st.members.filter((m) => m.hp > 0);
const bqjEdge = (st, better) => st.members.reduce((b, m, i) => (m.hp > 0 && (b < 0 || better(m, st.members[b])) ? i : b), -1);
const bqjLow = (st) => bqjEdge(st, (a, b) => a.hp / a.hpMax < b.hp / b.hpMax); // いちばん弱った子
const bqjHigh = (st) => bqjEdge(st, (a, b) => a.hp / a.hpMax > b.hp / b.hpMax || (a.hp / a.hpMax === b.hp / b.hpMax && a.hp > b.hp)); // いちばん元気な子
const bqjHeal = (st, i, v) => { const m = st.members[i]; if (m && m.hp > 0 && v > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * v * beatQuestItemsHealMul(m))); };
const bqjGuts = (m, v) => { if (m.hp > 0 && v > 0 && Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + v); };
const bqjLife = (st) => Math.max(0, st.foe.hp) / Math.max(1, st.foe.hpMax);
const bqjFoeLeft = (st) => st.queue.slice(1).some((q) => q.who === 'foe');
const bqjFoeLast = (st) => { const [now, ...q] = st.queue; st.queue = [now, ...q.filter((x) => x.who !== 'foe'), ...q.filter((x) => x.who === 'foe')]; };
const bqjAll = (st) => beatQuestTechTarget(beatQuestFoeTechNow(st)) === 'all';
const bqjAtk = (m, v) => beatQuestAtkValue((Number(m.atk) || 0) + v) / beatQuestAtkValue(Number(m.atk) || 0); // 攻撃を v 足した時の、ダメージの倍率
const bqjNote = (st, k, v) => { const L = st.log[st.log.length - 1]; if (L) L.jk = [...(L.jk || []), { k, v }]; }; // その番の記録(見せる用)
// 追い打ち。港のボスの守りを飛び越えない・倒れた敵には出ない(今週のボスだけは、倒した後の分も数える)
const bqjDeal = (x, v) => { const got = beatQuestExDeal(x.st, x.i, Math.round(v)); if (got > 0) bqjNote(x.st, x.k, got); return got; };
const bqjSoft = (x, i, v, box = 's') => { if (x.M[i]) x.M[i][box] = Math.max(x.M[i][box] || 0, v); };
const bqjLowGuard = (x, j, ok) => (x.p.lowg && ok && bqjLow(x.st) === j ? 1 - x.p.lowg : 1);
const bqjFell = (x, ok) => { if (!(x.st.foe.hp > 0)) x.S.fin = ok ? 1 : 0; }; // この技で倒した時の決め方

// ── 24種類の働き ── x = { st, S, M, p, me, i, k, R:何ラウンド目か, over:Lv.100 の後の10ごと }・a = { m, j:使った隊員の番号, t, own:持ち主か, mine:その武器の技か, jk:熟練の技か, fx, crit, d:与えたダメージ, raw:成績 }
//   begin(x, z) z は前の戦いから残った物 / keep(x) 次の戦いへ残す物 / mul(x, a) 与えるダメージの倍率 / after(x, a) 技の後 / take(x, j) 受けるダメージの倍率
//   hurt(x, j, e, to) 攻撃を受けた後 / foe(x, log) 敵が動いた後(数を返すと、敵の痛み) / round(x) ラウンドの終わり(同じ) / order(x, q) 次のラウンドの順番 / aim(x, j) 狙われやすさ / rest(x, j) ためた時
//   grow … [Lv.12, Lv.76] の「熟練値 +◯%」の条件(S, { win, boss, stand:全員が立っている })
const BEAT_QUEST_JUKUREN_HOOKS = {
  katana: { // ki 剣気 / nb 直前が一撃か / wc 直前がクリティカルか / aj 直前が熟練の技か / cut 残心
    full: ({ S, p }) => !!p[1] && (S.ki || 0) >= (p[50] ? 3 : p[30] ? 4 : 5),
    begin: ({ S }, z) => { S.ki = z.ki || 0; }, keep: ({ S }) => ({ ki: S.ki || 0 }),
    mul(x, { own, mine, jk, fx, crit }) {
      const { S, p } = x; if (!own) return 1; let v = jk && crit ? 1 + fx : 1; if (!mine) return v;
      if (this.full(x)) v *= (1.05 + (p[8] ? 0.05 : 0) + (p[30] ? 0.1 : 0) + (p[50] ? 0.05 : 0)) * (p[100] ? 1.15 : 1);
      if (p[26] && jk) v *= 1.05; if (p[34] && S.wc) v *= 1.05; if (p[64] && S.nb) v *= 1.1; if (p[68] && S.aj && !jk) v *= 1.08; if (p[81] && bqjLife(x.st) >= 0.5) v *= 1.04; if (p[94] && crit) v *= 1.03;
      return v;
    },
    after(x, { own, mine, jk, crit }) {
      const { S, p, st } = x; if (!own) return; S.aj = jk ? 1 : 0; S.cut = mine ? 1 : 0; if (!mine) return;
      const blow = this.full(x); S.ki = blow ? (p[55] ? 1 : 0) : p[1] ? Math.min(5, (S.ki || 0) + 1 + (p[72] && jk ? 1 : 0)) : 0; S.nb = blow ? 1 : 0; S.wc = crit ? 1 : 0;
      if (blow) { S.ev = (S.ev || 0) + 1; if (p[46]) bqjSoft(x, bqjLow(st), 0.18); if (p[43]) bqjGuts(x.me, 8); }
      if (crit) { if (p[40]) S.zw = 0.08; if (p[18]) bqjSoft(x, x.i, 0.05); }
    },
    take: ({ S, p, i }, j) => (j === i && p[87] && S.cut ? 0.95 : 1),
    hurt: ({ S, p, i, R }, j, e, to) => { if ((j === i || to === i) && p[23] && S.kr !== R) { S.kr = R; S.ki = Math.min(5, (S.ki || 0) + 1); } },
    rest: ({ S, i }, j) => { if (j === i) { S.cut = 0; S.aj = 0; } },
    grow: [(S) => S.ev > 0, (S) => !S.use],
  },
  gauntlet: { // u 受け / M.gb 代わりに受けた仲間の次の技
    cap: (p) => (p[43] ? 7 : 5),
    begin: ({ S, p }, z) => { S.u = Math.max(p[43] ? 2 : 0, p[50] ? z.u || 0 : 0); }, keep: ({ S }) => ({ u: S.u || 0 }),
    mul({ S, M, p, R }, { m, j, own, mine, jk, fx }) {
      let v = 1 + (M[j].gb || 0); if (!own) return v; const u = S.u || 0;
      if (jk) v *= bqjAtk(m, m.tough * (fx + (p[68] ? 0.08 : 0))); if (!mine) return v;
      if (p[1]) v *= 1 + u * (p[50] ? 0.025 : 0.015); if (p[46] && R >= 3) v *= 1.06; if (p[94]) v *= bqjAtk(m, m.tough * 0.06); if (p[100] && u >= 5) v *= 1.35;
      return v;
    },
    after(x, { j, mine, jk }) {
      const { S, M, p, st } = x, u = S.u || 0; M[j].gb = 0; if (!mine) return;
      if (p[18] && u >= 3) bqjHeal(st, x.i, 0.01); if (p[23]) bqjSoft(x, x.i, 0.05); if (p[55] && u >= 5) st.members.forEach((m, n) => { if (m.hp > 0) bqjSoft(x, n, 0.06); });
      if (p[100] && u >= 5) { S.u = u - 5; S.ev = (S.ev || 0) + 1; } if (p[26] && jk) S.u = Math.min(this.cap(p), (S.u || 0) + 1); S.top = Math.max(S.top || 0, S.u || 0);
    },
    take: ({ st, S, p, i }, j) => (j !== i ? (p[40] && bqjAll(st) ? 0.95 : 1) : (p[8] ? 1 - 0.01 * (S.u || 0) : 1) * (p[81] && S.u >= 5 ? 0.94 : 1)),
    guard: ({ st, p, i }, j) => (p[30] && j !== i && bqjLow(st) === j ? (p[72] ? 0.5 : 0.4) : 0),
    hurt(x, j, e, to) {
      const { S, M, p, me, i } = x; if (to === i && j !== i) { if (p[34]) M[j].gb = 0.15; if (p[30]) S.ev = (S.ev || 0) + 1; } if (j !== i && to !== i) return;
      if (p[1]) { S.u = Math.min(this.cap(p), (S.u || 0) + 1); S.top = Math.max(S.top || 0, S.u); } if (p[64]) bqjGuts(me, 2); if (p[87] && j === i && me.hp > 0) me.hp = Math.min(me.hpMax, me.hp + Math.round(e * 0.06));
    },
    grow: [(S) => S.top >= 3, (S, c) => !c.win],
  },
  bell: { // yo 余韻 / jb 熟練の技の回復 / bc 大鈴までの数 / jbig 大鈴がいつまで / jr 拍子合わせ / dl 直前の仲間のダメージ
    begin: ({ S, p }, z) => { S.yo = p[55] ? z.yo || 0 : 0; S.bc = z.bc || 0; }, keep: ({ S }) => ({ yo: S.yo || 0, bc: S.bc || 0 }),
    mul({ S, p, over, R }, { m, own, t, raw }) {
      if (own) return 1; let v = 1;
      if (S.yo > 0) { if (p[30]) v *= 1.04 + (p[64] ? 0.015 : 0) + 0.0025 * over; if (p[40] && m.hp >= m.hpMax) v *= p[94] ? 1.08 : 1.04; }
      if (S.jbig >= R) v *= 1.05 + (p[87] ? 0.03 : 0) + (p[100] ? 0.07 : 0);
      if (S.jr) { const s = beatQuestStarsOf(t); v *= raw + 0.03 > 1 ? 1.03 : beatQuestAttackMul(raw + 0.03, s) / Math.max(0.001, beatQuestAttackMul(raw, s)); } // 成績 +3%
      return v;
    },
    after(x, { own, mine, jk, d }) {
      const { S, p, st, R } = x; S.jr = 0; if (!own) { if (d > 0) S.dl = d; return; } if (!mine) return;
      if (p[1]) S.yo = 3; if (p[18]) bqjHeal(st, bqjLow(st), 0.01); if (jk) { S.jb = 3; if (p[26]) bqjHeal(st, bqjLow(st), 0.02); } if (p[34]) S.jr = 1;
      if (p[43] && S.dl) bqjDeal(x, (p[72] ? 0.09 : 0.04) * S.dl); S.bc = (S.bc || 0) + 1; S.heal = 1;
      if (p[50] && S.bc >= (p[100] ? 2 : 3)) { S.bc = 0; S.ev = (S.ev || 0) + 1; st.members.forEach((m, n) => { if (m.hp > 0) { bqjHeal(st, n, 0.04); bqjGuts(m, 4); } }); S.jbig = R + (p[87] ? 2 : 1); }
    },
    take: ({ st, S, p, i }, j) => (S.yo > 0 ? (p[8] ? 0.99 : 1) * (p[46] && bqjLow(st) === j ? 0.92 : 1) * (p[81] && j === i ? 0.9 : 1) : 1),
    hurt: ({ st, S, M, p }, j) => { const m = st.members[j]; if (!(m.hp > 0)) return; if (S.jb > 0) bqjHeal(st, j, S.fx); if (S.yo > 0 && p[23] && m.hp < m.hpMax * 0.5 && !M[j].kit) { M[j].kit = 1; bqjHeal(st, j, 0.08); } },
    round: ({ st, S, p }) => { if (p[1] && S.yo > 0) bqjHeal(st, bqjLow(st), p[68] ? 0.03 : 0.01); if (S.yo > 0) S.yo -= 1; if (S.jb > 0) S.jb -= 1; },
    grow: [(S) => !!S.heal, (S, c) => c.win && c.stand],
  },
  bow: { // a 狙い / mh 仲間が被弾した後 / hn このラウンドに被弾した / calm 前のラウンドは被弾なし / ar 次のラウンドの追い矢 / mr・mv 印付け
    begin: ({ S, p }) => { S.a = p[50] ? 2 : p[8] ? 1 : 0; },
    mul({ S, p, R }, { own, mine, jk }) {
      if (!own) return S.mr >= R ? 1 + S.mv : 1; if (!mine) return 1; const a = S.a || 0;
      return (p[1] ? 1 + 0.02 * a : 1) * (p[46] && a >= 2 ? 1.05 : 1) * (p[55] ? 1.03 : 1) * (p[68] && jk ? 1 + 0.015 * a : 1) * (p[81] && S.mh ? 1.04 : 1);
    },
    after(x, { mine, jk, fx, d }) {
      const { S, p, R } = x, a = S.a || 0, big = p[40] ? 1.15 : 1; if (!mine) return; S.mh = 0; if (p[34]) { S.mr = R + 1; S.mv = 0.03; } if (jk) S.ar = d * fx * big;
      if (p[30] && a >= (p[50] ? 2 : 3)) { bqjDeal(x, d * (p[100] ? 0.35 : 0.25) * big); S.ev = (S.ev || 0) + 1; S.a = a - (p[72] ? 1 : 2); if (p[64]) S.mv = 0.09; }
      if (p[26] && jk) S.a = Math.min(4, S.a + 2);
    },
    take: ({ S, p, i }, j) => (j === i ? (p[43] && S.a >= 2 ? 0.88 : 1) * (p[87] && S.calm ? 0.88 : 1) : 1),
    hurt: ({ S, p, i }, j, e, to) => { if (j !== i) S.mh = 1; if (j !== i && to !== i) return; const a = S.a || 0; S.hn = 1; S.hit = 1; S.a = p[94] ? Math.min(a, Math.max(1, a - 1)) : p[23] ? Math.min(1, a) : 0; },
    round: (x) => { const { S, p } = x; if (!S.hn && p[1]) S.a = Math.min(4, (S.a || 0) + 1); S.calm = S.hn ? 0 : 1; S.hn = 0; const v = S.ar; S.ar = 0; if (v) bqjDeal(x, v); },
    aim: ({ S, p, i }, j) => (j === i && p[18] ? 1 - 0.15 * (S.a || 0) : 1),
    grow: [(S, c) => c.win && !S.hit, (S, c) => c.boss],
  },
  spear: { // za 先手か / zc 先手が続いた数 / ze 直前が熟練の技か / zg 次のラウンドの最初の仲間 / zl 割り込んだラウンド / zr 次は先に動く
    mul({ st, S, p, R }, { own, mine, jk, fx }) {
      let v = (R === 1 ? 1 + p.r1 : 1) * (S.zg === R ? 1 + S.fx : 1), early = bqjFoeLeft(st);
      if (!own) return v * (p.open ? 1 + (early ? p.open : p.half * p.open) : 1); S.za = early || R === 1 || (p.jf && jk) ? 1 : 0; if (!mine) return v;
      return v * (S.za ? (1 + p.a + p.chain * Math.min(3, S.zc || 0)) * (p.aj && S.ze && !jk ? 1 + p.aj : 1) * (1 + p.twice) : 1 + p.late);
    },
    after(x, { own, mine, jk }) {
      const { st, S, p, R } = x; if (S.zg === R) S.zg = 0; if (!own) return; if (jk) S.zg = R + 1; S.ze = jk ? 1 : 0; if (!mine) return;
      if (!S.za) { S.zc = 0; S.late = 1; if (p.rush) S.zr = 1; return; }
      S.zc = (S.zc || 0) + 1; S.n = (S.n || 0) + 1; if (p.soft) bqjSoft(x, x.i, p.soft); if (p.weak) S.zf = p.weak;
      if (p.last) { if (bqjFoeLeft(st)) S.ev = (S.ev || 0) + 1; bqjFoeLast(st); S.zl = R; if (p.way) S.zw = p.way; }
    },
    take: (x, j) => (x.S.zl === x.R ? (1 - x.p.gap) * bqjLowGuard(x, j, true) : 1),
    order({ S, p, i, R }, q) {
      if (R === 1 && p.first) return [...q.filter((y) => y.who !== 'foe'), ...q.filter((y) => y.who === 'foe')]; if (!S.zr) return q; S.zr = 0;
      const f = q.findIndex((y) => y.who === 'foe'), a = q.findIndex((y) => y.who === 'ally' && y.i === i); if (f < 0 || a < f) return q; const o = q.filter((_, n) => n !== a); o.splice(f, 0, { who: 'ally', i }); return o;
    },
    grow: [(S) => S.n >= 2, (S, c) => c.win && S.n > 0 && !S.late],
  },
  axe: { // cr ひび / zj 熟練の技の上乗せ。持ち主が倒れても残る
    stay: 1, begin: ({ S, p }, z) => { S.cr = Math.floor((z.cr || 0) * p.carry); S.n = 0; }, keep: ({ S }) => ({ cr: S.cr || 0 }),
    add: ({ S, p }, n) => { const was = S.cr || 0; S.all = (S.all || 0) + n; S.cr = Math.min(p.max, was + n); S.n = (S.n || 0) + S.cr - was; },
    mul({ S, p }, { own, mine, jk, crit }) {
      const n = S.cr || 0, v = (1 + p.per * n) * (1 + (S.zj || 0)) * (n >= 5 ? (own ? 1 : 1 + p.at5) * (crit ? 1 + p.crit : 1) : 1);
      return mine ? v * (n >= 3 ? 1 + p.at3 : 1) * (n >= 10 ? 1 + p.at10 : 1) * (1 + p.mine * n) * (jk ? 1 + p.jper * n : 1) : v;
    },
    after(x, { own, mine, jk, fx, d }) {
      const { S, p } = x; if (jk) S.zj = Math.max(S.zj || 0, fx); if (mine && p.c) { this.add(x, p.c + (S.zn ? 0 : p.c0) + (jk ? p.cj : 0)); S.zn = 1; } else if (!own && d > 0 && p.team) { S.ev = (S.ev || 0) + 1; this.add(x, p.team); }
    },
    take: (x, j) => (1 - x.p.dull * (x.S.cr || 0)) * (j === x.i && x.S.cr >= 5 ? 1 - x.p.foot : 1) * bqjLowGuard(x, j, x.S.cr >= 10),
    foe(x) { if (x.p.foe) this.add(x, x.p.foe); },
    grow: [(S) => S.n >= 4, (S) => S.n >= 10],
  },
  greatsword: { // zu 使う残りのガッツ / zn 1回目の後 / zd 直前が使い切りか / zb 戻るガッツ / ze 軽い足のラウンド
    use: (p, jk) => p.use > 0 && (!jk || p.j > 0),
    mul({ st, S, p, me }, { t, own, mine, jk, fx }) {
      if (!own) return 1; const g = Math.max(0, Number(me.guts) || 0); S.zu = 0; let v = jk ? 1 + fx * Math.max(0, 1 - g / 60) : 1; if (!mine || !this.use(p, jk)) return v;
      S.zu = Math.min(p.use, g); v *= (1 + p.per * S.zu) * (S.zu >= 10 ? 1 + p.big : 1) * (S.zd ? 1 + p.chain : 1) * (S.zn ? 1 : 1 + p.open);
      if (p.all) v *= (1 + p.all) * (bqjLife(st) <= 0.5 ? 1 + p.half : 1) * (1 + beatQuestPierceAdd(st.run && (st.run.story || st.run.train) ? beatQuestAdventureDefense(st.foe) : st.foe, beatQuestKindOf(t), p.pierce));
      return v;
    },
    after(x, { t, mine, jk }) {
      const { S, p, me, R } = x; if (!mine) return; const on = this.use(p, jk) && (S.zu > 0 || p.all > 0); if (p.soft) bqjSoft(x, x.i, p.soft); S.zd = 0; bqjFell(x, on && p.all > 0);
      if (on) { me.guts = Math.max(0, me.guts - S.zu); S.zn = 1; S.n = (S.n || 0) + 1; if (p.all) { S.ev = (S.ev || 0) + 1; S.zd = 1; S.ze = R + 1; S.zb = Math.round(S.zu * p.back); if (p.weak) S.zf = p.weak; if (p.next) S.zw = p.next; } }
      if (jk && p.jback) bqjGuts(me, Math.round(t.guts * p.jback));
    },
    take: ({ S, p, i, R }, j) => (j === i && S.ze === R ? 1 - p.after : 1),
    round: ({ S, me }) => { if (S.zb) bqjGuts(me, S.zb); S.zb = 0; },
    grow: [(S) => S.n >= 2, (S, c) => c.win && !!S.fin],
  },
  fan: { // zl 風が向いている / zq 熟練の技の風 / zv 敵が攻撃する時の、いちばん元気な子 / M.zo 外れた・M.zh 受けた
    mul({ st, S, M, p, over }, { m, j }) {
      return (M[j].zo ? (1 + p.miss) * (1 + 0.005 * over) : 1) * (M[j].zh ? 1 + p.hit : 1) * (S.zl ? (p.top && bqjHigh(st) === j ? 1 + p.top : 1) * (1 + p.all) : 1);
    },
    after(x, { j, mine, jk, fx }) { const { S, M, p } = x; M[j].zo = 0; M[j].zh = 0; if (jk) { S.zf = fx; S.zq = 1; if (p.next) S.zw = p.next; } if (mine && p.pull) { S.zl = 1; if (p.soft) bqjSoft(x, x.i, p.soft); } },
    aim: ({ st, S, p }, j) => (!S.zl && !S.zq ? 1 : bqjHigh(st) === j ? (p.pull > 1 && p.pull < 99 && !S.zq ? p.pull : 1) : S.zq || p.pull >= 99 ? 0 : 1),
    start: ({ st, S }) => { S.zv = bqjHigh(st); },
    take: ({ st, S, p, R }, j) => { const top = S.zl && S.zv === j; return (R === 1 ? 1 - p.r1 : 1) * (bqjAll(st) ? (1 - p.wide) * (top && p.wall ? 1 - p.aim : 1) : top ? 1 - p.aim : 1); },
    wall: ({ st, S, p }, j) => (S.zl && p.wall && bqjAll(st) ? (S.zv === j ? 2.6 : 0) : 1), // 全体攻撃(1体に当たる分は3分の1)を1体で受ける。3体ぶんより少し軽い
    foe({ st, S, M, p }, log) { if (S.zl) { let n = 0; st.members.forEach((m, j) => { if (!(m.hp > 0)) return; if (log.vs[j] > 0) M[j].zh = 1; else { M[j].zo = 1; n += 1; bqjHeal(st, j, p.heal); } }); if (n) { S.n = (S.n || 0) + 1; S.ev = (S.ev || 0) + 1; } } S.zq = 0; S.zl = 0; },
    grow: [(S) => S.n >= 3, (S, c) => c.win && c.stand],
  },
  sword: { // zt 直前の出来事 a 攻撃・g 守り / za・zg いまの技の型 / zr 返し刃 / zc 続けた数 / M.q 渡した型の残り・qa 攻めの型か・qx 効き目
    form({ S, p }, jk) { const both = p.both || (p.first && !S.zn) || (p.jb && jk); S.za = both || (S.zt || 'a') === 'a' ? 1 : 0; S.zg = both || S.zt === 'g' ? 1 : 0; },
    mul(x, { j, own, mine, jk }) {
      const { st, S, M, p } = x, k = p.x || 1; let v = p.all && st.members.every((m, n) => !(m.hp > 0) || n === x.i || M[n].q > 0) ? 1 + p.all : 1;
      if (!own) return v * (M[j].q > 0 && M[j].qa ? 1 + p.a * k * M[j].qx : 1); if (!mine || !p.a) return v; this.form(x, jk);
      return v * (S.za ? 1 + p.a * k : 1) * (S.zg ? 1 + p.sw : 1) * (S.zr ? 1 + p.ret : 1) * (1 + p.chain * Math.min(3, S.zc || 0));
    },
    after(x, { j, t, own, mine, jk, fx }) {
      const { st, S, M, p, i } = x, k = p.x || 1, grd = (n, v) => bqjSoft(x, n, v, 'g'), was = (Number(t.power) || 0) > 0 ? 'a' : 'g';
      if (!own) { S.zt = was; if (M[j].q > 0) M[j].q -= 1; return; } if (jk) bqjSoft(x, bqjLow(st), fx); if (!mine || !p.a) { S.zc = 0; S.zt = was; return; }
      if (!S.za && !S.zg) this.form(x, jk); S.zt = was; S.zr = 0; S.zn = 1; S.zc = (S.zc || 0) + 1; S.la = S.za; S.lg = S.zg; if (S.za) S.ga = 1; if (S.zg) { S.gg = 1; grd(i, p.g * k); bqjHeal(st, i, p.heal); if (p.low) grd(bqjLow(st), p.low); }
      const line = [...new Set([...st.queue.slice(1).filter((q) => q.who === 'ally').map((q) => q.i), ...st.members.map((_, n) => (i + 1 + n) % st.members.length)])].filter((n) => n !== i && st.members[n].hp > 0).slice(0, p.pass); // 次に動く仲間から
      for (const n of line) { const e = jk ? p.jp || 1 : 1; Object.assign(M[n], { q: 1, qa: S.za, qx: e }); if (S.zg) grd(n, p.g * k * e); S.n = (S.n || 0) + 1; S.ev = (S.ev || 0) + 1; }
      S.za = 0; S.zg = 0;
    },
    hurt: ({ S, M, p, i }, j, e, to) => { if ((j === i || to === i) && M[i].g && p.ret) S.zr = 1; },
    foe: ({ S }) => { S.zt = 'g'; },
    grow: [(S) => !!(S.ga && S.gg), (S) => S.n >= 4],
  },
  flute: { // cz このラウンドに技を使った子 / gs 合奏が続いた数 / zg 熟練の技がいつまで / zj 熟練の技を使ったラウンド
    mul({ st, S, p, over, R }, { j }) {
      const n = S.cz || [], left = st.queue.slice(1).some((q) => q.who === 'ally' && q.i !== j && st.members[q.i].hp > 0 && !n.includes(q.i)); let v = S.zg >= R ? 1 + S.fx2 : 1;
      if (!left && bqjUp(st).length > 1) { if (p.fin) S.ev = (S.ev || 0) + 1; v *= (1 + p.fin + (S.zj === R ? p.jfin : 0)) * (1 + 0.005 * over); } else if (n.length) v *= 1 + p.mid;
      return S.gs ? v * (1 + p.chain * Math.min(3, S.gs) + p.full) * (n.length ? 1 : 1 + p.lead) : v;
    },
    after({ st, S, p, R }, { j, mine, jk, fx }) {
      S.cz = [...(S.cz || []).filter((n) => n !== j), j]; if (jk) { st.members.forEach((_, n) => bqjHeal(st, n, fx)); S.zg = R + 1; S.zj = R; bqjHeal(st, bqjLow(st), p.jlow); } if (mine) { if (p.next) S.zw = p.next; if (p.soft) S.zf = p.soft; }
    },
    take: ({ S, p, R }) => (R === 1 ? 1 - p.r1 : 1) * (S.gs ? 1 - p.g : 1),
    round({ st, S, p }) {
      const ok = bqjUp(st).length > 1 && st.members.every((m, n) => !(m.hp > 0) || (S.cz || []).includes(n)); S.gs = ok ? (S.gs || 0) + 1 : 0; S.cz = [];
      if (ok) { S.n = (S.n || 0) + 1; st.members.forEach((_, n) => bqjHeal(st, n, p.h)); bqjHeal(st, bqjLow(st), p.lowh); } else S.miss = 1;
    },
    grow: [(S) => S.n >= 2, (S, c) => c.win && S.n > 0 && !S.miss],
  },
  hammer: { // c 足止め / zsk 次のラウンドの番を飛ばす / zd 総がかりがいつまで / zh 熟練の技があと何回効くか / zr 敵が攻撃した後
    begin: ({ S, p }, z) => { S.c = p.keep ? z.c || 0 : 0; }, keep: ({ S }) => ({ c: S.c || 0 }),
    add({ st, S, p, R }, n) {
      if (!p.c) return; S.c = Math.min(p.max, (S.c || 0) + n * (p.boss && beatQuestBraceNow(st) ? 2 : 1)); S.top = Math.max(S.top || 0, S.c); if (!p.rest || S.c < p.rest || S.zsk) return;
      st.jk.forEach((o) => { if (o.k === 'hammer') o.S.c = 0; }); S.ev = (S.ev || 0) + 1; if (p.all) S.zd = R + 1; if (p.next) S.zw = p.next; if (p.heal) bqjHeal(st, bqjLow(st), p.heal);
      const k = st.queue.findIndex((q, a) => a > 0 && q.who === 'foe'); if (k > 0) st.queue = st.queue.filter((_, a) => a !== k); else S.zsk = 1; bqjNote(st, 'hammer', 0);
    },
    mul: ({ S, p, R }, { own, mine, jk }) => (S.zd >= R ? 1 + p.all : 1) * (!own ? (S.c >= 3 ? 1 + p.at : 1) : !mine ? 1 : (S.c >= 3 ? 1 + p.at3 : 1) * (S.c >= 5 ? 1 + p.at5 : 1) * (S.zr ? 1 + p.ret : 1) * (jk ? 1 + p.jper * (S.c || 0) : 1)),
    after(x, { mine, jk }) { const { S, p } = x; if (jk) { S.zh = 2; if (p.jn) S.zx = p.jn; } if (!mine) return; S.zr = 0; if (p.soft) bqjSoft(x, x.i, p.soft); this.add(x, 1 + (S.zn ? 0 : p.c0)); S.zn = 1; },
    take: ({ S, p, i }, j) => (1 - p.dull * (S.c || 0)) * (S.zh > 0 ? 1 - S.fx : 1) * (j === i && S.c >= 3 ? 1 - p.foot : 1),
    foe(x) { x.S.zr = 1; if (x.S.zh > 0) x.S.zh -= 1; this.add(x, 1); },
    order: ({ S }, q) => { if (!S.zsk) return q; S.zsk = 0; const k = q.findIndex((y) => y.who === 'foe'); return k >= 0 && q.length > 1 ? q.filter((_, n) => n !== k) : q; },
    grow: [(S) => S.top >= 5, (S) => S.ev >= 2],
  },
  whip: { // rp 縄 / za 直前の鞭の技のダメージ / zb 熟練の技の痛み / zr 敵が攻撃した後
    begin: ({ S, p }) => { S.rp = p.start; },
    mul({ S, p }, { own, mine, jk }) { const n = S.rp || 0; return !own ? (n >= 3 ? 1 + p.at3 : 1) : !mine ? 1 : (1 + p.mine * n) * (S.zr ? 1 + p.ret : 1) * (jk ? 1 + p.jper * n : 1); },
    after({ S, p }, { mine, jk, fx, d }) { if (jk) S.zb = d * fx; if (!mine) return; S.zr = 0; if (!p.c) return; S.za = d; S.rp = Math.min(p.max, (S.rp || 0) + p.c + (S.zn ? 0 : p.c0) + (jk ? p.cj : 0)); S.zn = 1; S.top = Math.max(S.top || 0, S.rp); if (p.next && S.rp >= 2) S.zw = p.next; },
    take: (x, j) => (1 - x.p.dull * (x.S.rp || 0)) * (j === x.i && x.S.rp >= 2 ? 1 - x.p.foot : 1) * bqjLowGuard(x, j, x.S.rp >= 3),
    foe({ S, p }) { S.zr = 1; const v = (S.zb || 0) + p.bite * (S.rp || 0) * (S.za || 0); if (p.bite && S.rp && S.za) S.ev = (S.ev || 0) + 1; S.zb = 0; return v; },
    grow: [(S) => S.top >= 4, (S) => !!S.pain],
  },
  scythe: { // za 魂 / sq 数えた4分の1
    begin: ({ S, p }, z) => { S.za = p.keep ? z.za || 0 : 0; }, keep: ({ S }) => ({ za: S.za || 0 }),
    got({ st, S, p, i }, n, quiet) { if (!p.per) return; S.za = Math.min(p.max, (S.za || 0) + n); S.n = (S.n || 0) + n; if (quiet) return; bqjHeal(st, i, p.heal); bqjHeal(st, bqjLow(st), p.low); if (p.next) S.zw = p.next; },
    mul({ st, S, p }, { own, mine, jk, fx }) {
      const L = bqjLife(st), n = S.za || 0; S.cut = 0; if (!own) return n >= 2 ? 1 + p.team : 1; const v = jk ? 1 + fx * (1 - L) : 1; if (!mine) return v;
      S.cut = p.reap && L <= p.at ? 1 : 0; return v * (1 + p.per * n) * (n >= 2 ? 1 + p.half : 1) * (S.cut ? 1 + p.reap : 1) * (jk ? 1 + p.jper * n : 1);
    },
    after(x, { mine, jk }) { const { st, S, p } = x, q = Math.min(4, Math.floor((1 - bqjLife(st)) * 4 + 1e-6)); if (q > (S.sq || 0)) { this.got(x, q - (S.sq || 0)); S.sq = q; } if (mine && jk && p.cj) this.got(x, p.cj, true); if (S.cut) S.ev = (S.ev || 0) + 1; bqjFell(x, mine && S.cut); },
    take: ({ st, S, p, i }, j) => (j === i ? (1 - p.dark * (S.za || 0)) * (bqjLife(st) > 0.5 ? 1 - p.hide : 1) : 1),
    grow: [(S) => S.n >= 3, (S, c) => c.win && !!S.fin],
  },
  dagger: { // za 足取り / zc 使った数 / zb 直前が続けた攻撃か / zd 熟練の技を使った数 / ze この技で続けるか
    begin: ({ S, p }) => { S.za = p.start; },
    mul({ S, p }, { own, mine, jk, fx }) {
      const n = S.za || 0, v = n >= 4 ? 1 + p.all : 1; if (!own) return v; const w = v * (jk ? 1 + fx * Math.min(3, S.zd || 0) : 1); S.ze = 0; if (!mine) return w;
      S.ze = p.ex && (S.zc || 0) % p.every === p.every - 1 ? 1 : 0; return w * (1 + p.per * n) * (n >= 4 ? 1 + p.at4 : 1) * (S.ze ? 1 + p.ex : 1) * (jk && S.zb ? 1 + p.jaf : 1);
    },
    after(x, { mine, jk }) {
      const { S, p } = x; bqjFell(x, mine && S.ze); if (jk) S.zd = (S.zd || 0) + 1; if (!mine) return; S.zc = (S.zc || 0) + 1; S.zb = S.ze; S.za = Math.min(p.max, (S.za || 0) + 1 + (jk ? p.cj : 0)); if (p.soft) bqjSoft(x, x.i, p.soft);
      if (S.ze) { S.ev = (S.ev || 0) + 1; S.zw = (1 + p.next) * (1 + p.pass) - 1; if (p.weak) S.zf = p.weak; }
    },
    take: ({ S, p, i }, j) => (j === i ? 1 - p.dodge * (S.za || 0) : 1),
    grow: [(S) => S.use >= 3, (S, c) => c.win && !!S.fin],
  },
  cannon: { // za 火薬 / zb 熟練の技の次の上乗せ / zc 弾をこめている間 / zd この技が大砲弾か
    begin: ({ S, p }) => { S.za = p.start; },
    mul({ S, p }, { own, mine, jk }) {
      if (!own) return S.zc ? 1 + p.help : 1; const n = S.za || 0, v = 1 + (S.zb || 0); S.zd = 0; if (!mine) return v; if (jk) return v * (1 + p.jper * n); S.zd = p.big && n >= p.need ? 1 : 0;
      return v * (1 + p.per * n) * (n >= 5 ? 1 + p.at4 : 1) * (S.zb ? 1 + p.aim : 1) * (S.zd ? (1 + p.big) * (1 + p.twice) : 1);
    },
    after(x, { own, mine, jk, fx }) {
      const { S, p } = x, add = () => { S.za = Math.min(p.max, (S.za || 0) + 1); }; if (!own) { add(); return; } S.zb = jk ? fx : 0; if (mine && p.soft) bqjSoft(x, x.i, p.soft); if (!mine || jk) { add(); return; }
      bqjFell(x, S.zd); if (S.za >= 5) S.n = (S.n || 0) + 1; S.za = 0; S.zc = 1; if (S.zd) { S.ev = (S.ev || 0) + 1; if (p.next) S.zw = p.next; if (p.weak) S.zf = p.weak; }
    },
    take: ({ S, p, i }, j) => (S.zc ? 1 - (j === i ? p.fort : p.wall) : 1),
    grow: [(S) => S.n >= 2, (S, c) => c.win && !!S.fin],
  },
  baton: { // zn あと何体が主役になるか / zj 熟練の技の後か / M.zst 主役
    mul: ({ st, S, p, over }, { own }) => (own || !(S.zn > 0) ? 1 : (1 + p.lead) * (1 + p.ex) * (1 + 0.005 * over) * (bqjLife(st) <= 0.5 ? 1 + p.half : 1) * (S.zj ? (1 + S.fx) * (1 + p.jl) : 1)),
    after(x, { j, own, mine, jk }) {
      const { st, S, M, p } = x; M[j].zst = 0; if (own) { S.zj = jk ? 1 : 0; if (!mine) return; S.zn = p.two ? 2 : 1; if (p.soft) bqjSoft(x, x.i, p.soft); return; }
      const star = S.zn > 0; bqjFell(x, star); if (!star) return; S.zn -= 1; M[j].zst = 1; S.n = (S.n || 0) + 1; if (p.ex) S.ev = (S.ev || 0) + 1; bqjHeal(st, j, p.heal + (S.zj ? S.fx2 : 0)); if (p.clap) S.zw = p.clap;
    },
    take: ({ M, p, R }, j) => (R === 1 ? 1 - p.r1 : 1) * (M[j].zst ? 1 - p.star : 1 - p.seat),
    rest: ({ M }, j) => { M[j].zst = 0; },
    grow: [(S) => S.n >= 3, (S, c) => c.win && !!S.fin],
  },
  flag: { // za 士気 / zb 熟練の技の間 / sv もう耐えた / M.zh 攻撃を受けた
    begin: ({ S, p }, z) => { S.za = Math.min(p.max, Math.max(p.start, Math.floor((z.za || 0) * p.keep))); }, keep: ({ S }) => ({ za: S.za || 0 }),
    mul: ({ S, M, p, over }, { j }) => (1 + p.per * (S.za || 0)) * (1 + 0.0025 * over) * (S.za >= 4 ? 1 + p.full : 1) * (S.zb ? 1 + S.fx : 1) * (M[j].zh ? 1 + p.hit : 1),
    after(x, { j, own, mine, jk }) { const { st, S, M, p } = x; M[j].zh = 0; if (!own) return; S.zb = jk ? 1 : 0; if (jk) { S.za = Math.min(p.max, (S.za || 0) + p.cj); bqjHeal(st, bqjLow(st), p.jheal); } if (!mine) return; if (p.soft) bqjSoft(x, x.i, p.soft); if (p.next) S.zw = p.next; },
    take: (x, j) => (1 - x.p.g * (x.S.za || 0)) * (x.S.zb ? 1 - x.S.fx2 : 1) * bqjLowGuard(x, j, x.S.za >= 3),
    hurt({ st, S, M, p }, j, e, to) { for (const n of new Set([j, to])) { const m = st.members[n]; if (!m) continue; M[n].zh = 1; if (m.hp > 0) continue; if (p.last && !S.sv) { S.sv = 1; m.hp = 1; bqjNote(st, 'flag', 0); } else S.za = Math.floor((S.za || 0) * p.keep); } },
    round({ st, S, p }) { if (p.c && st.members.every((m) => m.hp > 0)) { S.za = Math.min(p.max, (S.za || 0) + 1); S.ev = (S.ev || 0) + 1; } S.top = Math.max(S.top || 0, S.za || 0); bqjHeal(st, bqjLow(st), p.low); },
    rest: ({ S, i }, j) => { if (j === i) S.zb = 0; },
    grow: [(S) => S.top >= 3, (S, c) => c.win && c.stand],
  },
  chakram: { // za 輪 / ze もう何回当たるか / zr 敵が攻撃した後
    begin: ({ S, p }) => { S.za = p.start; },
    mul({ st, S, p }, { own, mine, jk, fx }) {
      const n = S.za || 0; if (!own) return n >= 3 ? 1 + p.team : 1; const v = jk ? 1 + fx * bqjLife(st) : 1; S.ze = 0; if (!mine) return v; S.ze = p.ex ? Math.min(p.hits, n) : 0;
      return v * (1 + p.per * n) * (1 + p.ex * S.ze) * (S.zr ? 1 + p.ret : 1) * (jk ? 1 + p.jper * n : 1);
    },
    after(x, { mine, jk }) { const { S, p } = x; bqjFell(x, mine && S.ze >= 3); if (!mine) return; S.was = S.za || 0; S.zr = 0; if (S.ze) S.ev = (S.ev || 0) + 1; if (p.next && S.za >= 2) S.zw = p.next; if (jk && p.jn) S.zx = p.jn; if (p.weak && S.ze) S.zf = p.weak; S.za = Math.min(p.max, (S.za || 0) + 1); },
    take: (x, j) => (j === x.i ? 1 - x.p.dodge * (x.S.za || 0) : 1) * bqjLowGuard(x, j, x.S.za >= 3),
    foe: ({ S }) => { S.zr = 1; },
    grow: [(S) => S.use >= 3, (S, c) => c.win && !!S.fin],
  },
  stick: { // za 拍 / zb 直前のばちの技のダメージ / zc 前の自分の番の後に技を使った仲間 / zd 囃子がいつまで / zu 総打ちの次
    begin: ({ S, p }, z) => { S.za = p.keep ? z.za || 0 : 0; S.zb = p.keep ? z.zb || 0 : 0; }, keep: ({ S }) => ({ za: S.za || 0, zb: S.zb || 0 }),
    add(x) {
      const { st, S, p, R } = x; S.za = Math.min(p.max, (S.za || 0) + 1); if (!p.need || S.za < p.need || !S.zb) return;
      bqjDeal(x, S.zb * p.all * bqjUp(st).length); S.za = p.left; S.ev = (S.ev || 0) + 1; S.zd = R + 1; S.zu = 1; st.members.forEach((_, n) => bqjHeal(st, n, p.heal));
    },
    mul({ S, p, R }, { own, mine, jk, fx }) { const n = S.za || 0, v = S.zd >= R ? 1 + p.buff : 1; if (!own) return v; const w = v * (jk ? 1 + fx * Math.min(2, S.zc || 0) : 1); return mine ? w * (1 + p.per * n) * (S.zu ? 1 + p.up : 1) * (jk ? 1 + p.jper * n : 1) : w; },
    after(x, { own, mine, jk, d }) { const { S, p } = x; if (!own) { S.zc = (S.zc || 0) + 1; this.add(x); return; } S.zc = 0; if (mine) { if (jk && p.weak) S.zf = p.weak; S.zb = d; S.zu = 0; if (p.next) S.zw = p.next; if (p.soft) bqjSoft(x, x.i, p.soft); } this.add(x); },
    take: ({ S, p, i }, j) => (S.za >= 3 ? (j === i ? 1 - p.foot : 1) * (1 - p.beat) : 1),
    grow: [(S) => S.use >= 3, (S) => S.ev >= 2],
  },
  knuckle: { // za のり / zq 前の自分の番の成績 / zg この番で増えたか / ze 続けて当たる数 / zup この番は数えた
    begin: ({ S, p }) => { S.za = p.start; S.zq = -1; },
    nori({ S, p }, raw, jk) { if (S.zup) return; S.zup = 1; S.zg = raw >= S.zq - 1e-9 ? 1 : 0; S.zq = raw; if (!S.zg) S.down = 1; S.za = S.zg ? Math.min(p.max, (S.za || 0) + 1) : p.jk && jk ? S.za || 0 : Math.ceil((S.za || 0) * p.keep); S.top = Math.max(S.top || 0, S.za); },
    mul(x, { own, mine, jk, fx, raw }) {
      const { S, p } = x; if (!own) return S.za >= 3 ? 1 + p.team : 1; this.nori(x, raw, jk); const n = S.za || 0, v = jk && S.zg ? 1 + fx : 1; S.ze = 0; if (!mine) return v; S.ze = p.ex ? n : 0;
      return v * (1 + p.per * n) * (n >= 2 ? 1 + p.at2 : 1) * (1 + p.ex * n) * (jk ? 1 + p.jper * n : 1);
    },
    after(x, { own, mine, jk, raw }) { const { S, p } = x; if (!own) return; this.nori(x, raw, jk); S.zup = 0; if (S.zg && p.next) S.zw = p.next; if (!mine) return; if (p.soft) bqjSoft(x, x.i, p.soft); if (S.ze) S.ev = (S.ev || 0) + 1; if (p.weak && S.ze >= 2) S.zf = p.weak; },
    take: (x, j) => (j === x.i && x.S.za >= 2 ? 1 - x.p.foot : 1) * bqjLowGuard(x, j, x.S.za >= 3),
    grow: [(S) => S.top >= 3, (S, c) => c.win && S.zq >= 0 && !S.down],
  },
  claw: { // wd 傷 / zb 直前の爪の技のダメージ / bl 熟練の技の痛み [残り, 数]
    mul({ S, p }, { own, mine, jk }) { const n = S.wd || 0; return !own ? (n >= 3 ? 1 + p.team : 1) : !mine ? 1 : (1 + p.mine * n) * (n ? 1 + p.at1 : 1) * (jk ? 1 + p.jper * n : 1); },
    after(x, { mine, jk, fx, d }) { const { S, p } = x; if (jk) S.bl = [...(S.bl || []), [2, d * fx]]; if (!mine || !p.c) return; const was = S.wd || 0; S.zb = d; S.wd = Math.min(p.max, was + 1 + (S.zn ? 0 : p.c0) + (jk ? p.cj : 0)); S.n = (S.n || 0) + S.wd - was; S.zn = 1; if (p.soft) bqjSoft(x, x.i, p.soft); },
    take: (x, j) => (1 - x.p.dull * (x.S.wd || 0)) * (j === x.i && x.S.wd >= 3 ? 1 - x.p.foot : 1) * bqjLowGuard(x, j, x.S.wd >= 5),
    round({ st, S, p }) { const n = S.wd || 0; let v = (S.bl || []).reduce((a, b) => a + b[1], 0); S.bl = (S.bl || []).map(([a, b]) => [a - 1, b]).filter(([a]) => a > 0); if (p.bite && n) { if (!p.fade) S.ev = (S.ev || 0) + 1; v += p.bite * n * (S.zb || 0) * (p.twice && bqjLife(st) <= 0.5 ? p.twice : 1); if (p.fade) S.wd = n - 1; } return v; },
    grow: [(S) => S.n >= 3, (S) => !!S.pain],
  },
  staff: { // el 敵に当たった色(杖の技は、いつも別の1色)
    begin: ({ S, p }, z) => { S.el = p.keep && z.el ? ['rest'] : []; }, keep: ({ S }) => ({ el: (S.el || []).length ? 1 : 0 }),
    of: ({ m, t, mine }) => (mine ? 'staff' : beatQuestTechElOf(t, m.el || beatQuestElOf(m.sp)) || 'none'),
    mul({ S, p }, a) {
      const E = S.el || [], fresh = !E.includes(this.of(a)) && E.length < 4, n = E.length + (fresh ? 1 : 0), v = p.c ? (fresh ? 1 + p.fresh : 1) * (1 + (n >= 3 && p.three ? p.three : n >= 2 ? p.two : 0)) : 1;
      if (!a.own) return v; const w = v * (a.jk ? 1 + a.fx * Math.min(3, n) : 1); return a.mine ? w * (1 + p.per * n) * (a.jk ? 1 + p.jper * n : 1) : w;
    },
    after(x, a) { const { S, p } = x, E = S.el || []; if (a.d > 0) { const e = this.of(a); if (!E.includes(e) && E.length < 4) S.el = [...E, e]; if (p.two && S.el.length >= 2) S.ev = (S.ev || 0) + 1; } if (!a.mine) return; if (p.next) S.zw = p.next; if (p.soft) bqjSoft(x, x.i, p.soft); if (a.jk && p.jweak) S.zf = p.jweak; },
    take: (x, j) => { const n = (x.S.el || []).length; return (n >= 2 ? 1 - x.p.fog : 1) * (j === x.i && n >= 3 ? 1 - x.p.foot : 1) * bqjLowGuard(x, j, n >= 3); },
    grow: [(S) => (S.el || []).length >= 2, (S, c) => c.win && (S.el || []).length >= 3],
  },
  tome: { // za 頁 / pk この戦いで使った技 / pg 最後に書いた技のダメージ
    begin: ({ S, p }, z) => { S.za = Math.min(p.max, Math.max(p.start, Math.floor((z.za || 0) * p.keep))); }, keep: ({ S }) => ({ za: S.za || 0 }),
    mul: ({ S, p, over }, { j, t }) => (1 + 0.0025 * over) * ((S.pk || []).includes(`${j}:${t.id}`) ? 1 : 1 + p.fresh) * (S.za >= 4 ? 1 + p.at4 : 1),
    after(x, { j, t, own, mine, jk, fx, d }) {
      const { st, S, p } = x, id = `${j}:${t.id}`; if (p.c && !(S.pk || []).includes(id)) { S.pk = [...(S.pk || []), id]; S.za = Math.min(p.max, (S.za || 0) + 1); S.n = (S.n || 0) + 1; if (!mine) S.pg = Math.max(0, d); } S.top = Math.max(S.top || 0, S.za || 0); if (p.at4 && S.za >= 4) S.ev = (S.ev || 0) + 1;
      if (jk) { const w = bqjLow(st); st.members.forEach((_, n) => bqjHeal(st, n, fx)); bqjHeal(st, w, p.jh * (S.za || 0)); bqjSoft(x, w, S.fx2, 'g'); if (p.jweak) S.zf = p.jweak; } if (!mine) return;
      if (p.soft) bqjSoft(x, x.i, p.soft); if (p.next) S.zw = p.next; if (p.echo && S.za >= 6 && Number.isFinite(S.pg)) { if (S.pg > 0) bqjDeal(x, S.pg * p.echo); else bqjHeal(st, bqjLow(st), 0.05); }
    },
    take: (x, j) => (1 - x.p.g * (x.S.za || 0)) * (x.S.za >= 4 ? 1 - x.p.g4 : 1) * bqjLowGuard(x, j, x.S.za >= 5),
    round: ({ st, p }) => { bqjHeal(st, bqjLow(st), p.low); },
    grow: [(S) => S.n >= 4, (S) => S.top >= 6],
  },
  mirror: { // zm 写しに取った技の威力 / zl 敵が最後に使った技の威力 / mk 写した番
    GROW: 1.5, // 敵の技の威力は育っていない数。自分の技と同じくらいに育った物として写す
    mul({ S, p }, { t, own, mine, jk, fx }) {
      if (!own) return 1; const pw = Math.max(1, Number(t.power) || 1), L = S.zm || [], add = jk ? fx * (S.zl || 0) : 0; S.back = 0; if (!mine) return 1 + add * this.GROW / pw; S.back = L.length;
      return (L.length || (p.jf && jk) ? 1 + p.a * Math.max(1, L.length) : 1) * (L.length && jk ? 1 + p.jx : 1) * (1 + (add + p.x * L.reduce((a, b) => a + b, 0)) * this.GROW / pw);
    },
    after(x, { mine }) { const { S, p } = x; bqjFell(x, mine && S.back); if (!mine) return; if (p.soft) bqjSoft(x, x.i, p.soft); if (!(S.zm || []).length) return; S.n = (S.n || 0) + 1; if (p.x) S.ev = (S.ev || 0) + 1; if (p.next) S.zw = p.next; if (p.weak) S.zf = p.weak; S.zm = []; },
    aim: ({ p, i }, j) => (j === i && p.pull ? p.pull : 1),
    hurt({ st, S, p, i, R }, j, e, to) { const T = beatQuestFoeTechNow(st), pw = Number(T && T.power) || 0, key = `${R}|${st.log.length}`; S.zl = pw; if (!p.c || !pw || (j !== i && to !== i && !p.team) || S.mk === key) return; S.mk = key; S.zm = [...(S.zm || []), pw].sort((a, b) => b - a).slice(0, p.max); },
    take: (x, j) => (x.R >= 2 ? 1 - x.p.know : 1) * (j === x.i ? 1 - x.p.base : 1) * bqjLowGuard(x, j, (x.S.zm || []).length > 0),
    grow: [(S) => S.n >= 2, (S, c) => c.win && !!S.fin],
  },
};

// ── 入口(st.jk がある時だけ呼ぶ) ──
const bqjX = (st, o) => ({ st, S: o.S, M: o.M, p: beatQuestJukurenP(o.k, o.bare ? 0 : o.lv, o.won), me: st.members[o.i], i: o.i, k: o.k, R: st.round + (st.jkR || 0), over: o.bare ? 0 : Math.max(0, Math.floor((o.lv - 100) / 10)) });
const bqjEach = (st, name, fn, just = []) => { for (const o of st.jk) { const H = BEAT_QUEST_JUKUREN_HOOKS[o.k]; if (H && (st.members[o.i].hp > 0 || H.stay || just.includes(o.i)) && (name === '' || H[name])) fn(H, bqjX(st, o), o); } };
const bqjOf = (st, x, j, t, more = {}) => { const own = j === x.i, mine = own && !!t && t.from === 'arm' && t.form === x.k, jk = mine && !!t.jkt; return { m: st.members[j], j, t, own, mine, jk, fx: jk ? t.jkt.v / 100 : x.S.fx || 0, ...more }; };
// 同じ種類を2体が持つ時のまとめ。one … いい方1つだけ
const bqjJoin = (list, one, pick) => { const by = {}; for (const [k, v] of list) by[k] = by[k] === undefined ? v : one(k) ? pick(by[k], v) : by[k] * v; return Object.values(by).reduce((a, b) => a * b, 1); };

// いつも効く分。何を持っていても、育てた種類の全部を足す
const beatQuestJukurenSteady = (j, key) => { const o = { atk: 0, def: 0, hp: 0, spd: 0 }; for (const k of Object.keys((j && j.exp && Object.hasOwn(j.exp, key) && j.exp[key]) || {})) { const s = beatQuestJukurenStats(k, beatQuestJukurenOf(j, key, k).lv); for (const n of Object.keys(o)) o[n] += s[n]; } return o; };
const beatQuestJukurenWear = (m, j, key) => { const s = beatQuestJukurenSteady(j, key); for (const k of ['atk', 'pow', 'wise']) if (Number.isFinite(m[k])) m[k] += s.atk; m.hpMax += s.hp; for (const k of ['tough', 'def']) if (Number.isFinite(m[k])) m[k] += s.def; if (Number.isFinite(m.speed)) m.speed += s.spd; };
// 熟練の技の1つ。id … jk:<種類>:<ランク>。技セットに選んだ物だけを持って出る
const BEAT_QUEST_JUKUREN_TECH_ID = /^jk:([a-z]{2,16}):([1-5])$/;
const beatQuestJukurenMove = (sp, form, rank, lv) => { const T = beatQuestJukurenTech(sp, form, rank, lv); return { id: `jk:${form}:${rank}`, from: 'arm', form, by: sp, name: T.name, kind: 'best', dist: [], habit: '', power: T.power, rank, guts: T.guts, armRole: { ...(form === 'bell' ? { heal: T.e / 100, turns: 0 } : {}), say: T.say }, say: T.say, jkt: { v: T.v, e: T.e }, ...(T.power ? {} : { help: T.say }) }; };
// 熟練の技の動きと音: 同じ武器の技の、同じ技ランクの動きを借りる(でかい物はランク4と5だけ)。ランク5は、自分の動きができるまでランク4の動き。返すのは、借りる技の名前
const beatQuestJukurenLike = (sp, id) => {
  const g = BEAT_QUEST_JUKUREN_TECH_ID.exec(String(id || '')), T = g && Object.hasOwn(BEAT_QUEST_ARM_TRIAL, sp) ? BEAT_QUEST_ARM_TRIAL[sp][`${g[1]}1`] : null, row = T && T[1 + Math.min(4, Number(g[2]))];
  const own = g && g[2] === '5' ? beatQuestJukurenTech(sp, g[1], 5).name : ''; if (own && Object.hasOwn(BEAT_QUEST_BOUT_OWN, sp) && BEAT_QUEST_BOUT_OWN[sp][1].includes(own)) return own; // 自分の動きを作ったランク5
  return Array.isArray(row) ? row[0] : '';
};
// 技に重ねる効果の見え方(39-beat-quest-aura.jsx の名前)。敵を弱らせる3つだけ(仲間を助ける技は、助ける技の場面で出る)
const BEAT_QUEST_JUKUREN_AURA = Object.freeze({ axe: ['defDown'], fan: ['atkDown'], hammer: ['atkDown'] });
const beatQuestJukurenAura = (id) => BEAT_QUEST_JUKUREN_AURA[(BEAT_QUEST_JUKUREN_TECH_ID.exec(String(id || '')) || [])[1]] || [];
// 熟練の技の時に手に持つ武器 [種類, 絵]。その種類を持って出ていればその1本、無ければ(技の極め)技ランクに合う絵
const beatQuestJukurenHold = (x, id) => { const g = BEAT_QUEST_JUKUREN_TECH_ID.exec(String(id || '')); return g ? Object.values(x.by).find((v) => v[0] === g[1]) || [g[1], beatQuestJukurenArt(g[1], BEAT_QUEST_JUKUREN_TECH_LV[g[2] - 1])] : null; };
// その子が選べる熟練の技。覚えたランクの全部。持っていない種類は「技の極め」(Lv.30 の試練)の後だけ
const beatQuestJukurenMoves = (j, key, sp, forms) => Object.keys((j && j.exp && Object.hasOwn(j.exp, key) && j.exp[key]) || {}).filter((f) => Object.hasOwn(BEAT_QUEST_JUKUREN_KINDS, f)).flatMap((f) => {
  const { lv, won } = beatQuestJukurenOf(j, key, f); if (!forms.includes(f) && !beatQuestJukurenRows(f).some((r) => r.all && beatQuestJukurenHas(r, lv, won))) return [];
  return beatQuestJukurenRows(f).filter((r) => r.rank && beatQuestJukurenHas(r, lv, won)).map((r) => beatQuestJukurenMove(sp, f, r.rank, lv));
});
// 戦いの始め。carry … 前の戦いから({ 種類: 残る物 })
const beatQuestJukurenBegin = (st, party, equip, carry) => {
  st.jk = st.members.flatMap((m, i) => {
    const key = beatQuestMemberKey(party.members[i]), forms = [...new Set(beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots || 1).map((w) => w.form))].filter((f) => Object.hasOwn(BEAT_QUEST_JUKUREN_KINDS, f));
    const bare = [...new Set(m.techs.map((id) => (BEAT_QUEST_JUKUREN_TECH_ID.exec(id) || [])[1]).filter((f) => f && !forms.includes(f)))]; // 持っていない種類の熟練の技(技の極め)。技の効果だけが動く
    return [...forms, ...bare].map((k) => { const { lv, won } = beatQuestJukurenOf(equip.jukuren, key, k); return { i, k, lv, won, ...(forms.includes(k) ? {} : { bare: 1 }), S: {}, M: st.members.map(() => ({})) }; });
  });
  st.jk.forEach((o) => { const H = BEAT_QUEST_JUKUREN_HOOKS[o.k], c = Array.isArray(carry) && carry[o.i] && carry[o.i].jk; if (H.begin) H.begin(bqjX(st, o), (!o.bare && c && c[o.k]) || {}); });
};
const beatQuestJukurenCarry = (st, i) => Object.fromEntries(st.jk.filter((o) => o.i === i && !o.bare && BEAT_QUEST_JUKUREN_HOOKS[o.k].keep).map((o) => [o.k, BEAT_QUEST_JUKUREN_HOOKS[o.k].keep(bqjX(st, o))]));
// 途中の続き(39-beat-quest-resume.jsx)で、終わった戦いの形に戻す時。残っていた物をそのまま持たせる(次の戦いへは、ふつうの合間と同じ所で渡る)
const beatQuestJukurenBack = (st, left) => { (st.jk || []).forEach((o) => { const z = left[o.i] && left[o.i][o.k]; if (z && !o.bare) Object.assign(o.S, o.k === 'staff' ? { el: z.el ? ['rest'] : [] } : z); }); return st; };
// 港のボスの形態が変わった時は、同じ戦いの続き。全部引き継ぐ
const beatQuestJukurenPhase = (next, st) => { next.jk = JSON.parse(JSON.stringify(st.jk)); next.jkR = (st.jkR || 0) + st.round; next.queue = beatQuestTurnOrder(next); };

// 刀の「一撃」: 必ずクリティカル
const beatQuestJukurenSure = (st, i, t, k) => (k || !st.jk.some((o) => { const x = bqjX(st, o); return o.k === 'katana' && bqjOf(st, x, i, t).mine && BEAT_QUEST_JUKUREN_HOOKS.katana.full(x); }) ? k : 1);
const beatQuestJukurenHit = (st, i, t, crit, raw) => {
  const list = []; if (!t) return 1;
  bqjEach(st, 'mul', (H, x) => { const a = bqjOf(st, x, i, t, { crit, raw }), help = BEAT_QUEST_JUKUREN_KINDS[x.k].help || x.k === 'bell'; list.push([x.k, H.mul(x, a) * (a.own ? 1 : (1 + (x.S.zw || 0)) * (1 + (x.S.zx || 0))) * (a.mine && !help ? 1 + 0.005 * x.over : 1)]); });
  return bqjJoin(list, (k) => BEAT_QUEST_JUKUREN_MARK.has(k), Math.max);
};
const beatQuestJukurenAfter = (st, i, t, d, crit, raw) => bqjEach(st, '', (H, x) => {
  const a = bqjOf(st, x, i, t, { crit, raw, d }), { S } = x; if (a.jk) { S.fx = t.jkt.v / 100; S.fx2 = (t.jkt.e || 0) / 100; } if (a.mine) S.use = (S.use || 0) + 1; if (!a.own) { S.zw = 0; S.zx = 0; }
  if (H.after) H.after(x, a);
});
const beatQuestJukurenRest = (st, i) => bqjEach(st, 'rest', (H, x) => H.rest(x, i));
const beatQuestJukurenAim = (st, w) => w.map((v, j) => { let n = v; bqjEach(st, 'aim', (H, x) => { n *= H.aim(x, j); }); return n; });
const beatQuestJukurenFoeStart = (st) => bqjEach(st, 'start', (H, x) => H.start(x));
// 受けるダメージの倍率。次の攻撃を弱める分(zf)と、次の被ダメージを減らす分(s・g)もここで掛ける
const beatQuestJukurenTake = (st, j) => { const list = []; bqjEach(st, '', (H, x) => { const q = x.M[j]; list.push([x.k, (H.take ? H.take(x, j) : 1) * (1 - (x.S.zf || 0)) * (1 - (q.s || 0)) * (1 - (q.g || 0))]); }); return bqjJoin(list, () => true, Math.min); };
const beatQuestJukurenWall = (st, j) => { let v = 1, on = false; bqjEach(st, 'wall', (H, x) => { if (on) return; v = H.wall(x, j); on = v !== 1; }); return v; };
const beatQuestJukurenGuard = (st, j) => { let g = null; bqjEach(st, 'guard', (H, x) => { const v = H.guard(x, j); if (v > (g ? g.v : 0)) g = { to: x.i, v }; }); return g; };
// 攻撃を受けた後。j … 狙われた子 / to … 代わりに受けた子(いなければ −1)。「次の被ダメージ」を減らす分は、ここで使い切る
const beatQuestJukurenHurt = (st, j, to, e) => { if (!(e > 0)) return; bqjEach(st, 'hurt', (H, x) => H.hurt(x, j, e, to), [j, to]); /* いま倒れた持ち主も、この1回だけは働く(旗の「耐える」) */ for (const o of st.jk) for (const n of [j, to]) if (n >= 0) { o.M[n].s = 0; o.M[n].g = 0; } };
// 敵の痛み(縄の食い込み・傷)。同じ種類は大きい方1つだけ
const bqjPain = (st, name, ...a) => { const by = {}; bqjEach(st, name, (H, x) => { const v = H[name](x, ...a); if (v > 0 && !(by[x.k] && by[x.k][1] >= v)) by[x.k] = [x, v]; }); for (const [x, v] of Object.values(by)) { bqjDeal(x, v); if (!(st.foe.hp > 0)) x.S.pain = 1; } };
const beatQuestJukurenFoe = (st, log) => { bqjPain(st, 'foe', log); for (const o of st.jk) o.S.zf = 0; };
// ラウンドの終わり。ここで倒した時は true(次のラウンドへ進めない)
const beatQuestJukurenRoundEnd = (st) => { bqjPain(st, 'round'); if (st.trial) beatQuestShirenRound(st); if (st.foe.hp > 0) return false; beatQuestPortRevive(st); if (st.foe.hp > 0) return false; st.killed = true; if (beatQuestBossOverkill(st)) return false; st.over = 'win'; return true; };
const beatQuestJukurenOrder = (st, q) => { let o = q; bqjEach(st, 'order', (H, x) => { o = H.order(x, o); }); return o; };

// ── 育ち(Lv.12・76)の「熟練値 +◯%」 ── 数は行の文から読む(文と数がずれない)
const beatQuestJukurenGrowPct = (row) => Number((/熟練値 \+(\d+)%/.exec(row.say) || [])[1]) || 0;
const beatQuestJukurenBonus = (st, i, form, win) => {
  const o = (st.jk || []).find((x) => x.i === i && x.k === form && !x.bare), H = o && BEAT_QUEST_JUKUREN_HOOKS[form]; if (!H) return 0;
  const c = { win, boss: st.foe.kind === 'boss', stand: st.members.every((m) => m.hp > 0) };
  return beatQuestJukurenRows(form).filter((r) => r.sys === 'sodachi' && !r.all && beatQuestJukurenHas(r, o.lv, o.won)).reduce((v, r) => v + (H.grow[r.lv === 12 ? 0 : 1](o.S, c) ? beatQuestJukurenGrowPct(r) / 100 : 0), 0);
};

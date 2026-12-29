// モンサクを芯だけで1回(46ターン)育てる小道具。アシモンの効き方(r1126-109 追記7)の検査と試算で同じ手を使うために分けた。
//   const { playRun } = require('./monsuc-over-mul-play');
//   const { s, ev } = playRun(SUC, { id, species, team, assistFit, style, focus, react, pick, seed, fight });
// 行動の選び方は monsuc-balance-sim.js の runLap と同じ(重みでくじ・体力3割未満は休む・修行は覚えられる技のいちばん高いランク・大会は出られる最初の札)。
// fight(s) … 試合1つの勝ち負けを返す関数(試算は本番の msxR3Fight・検査は決まった乱数)。省くと決まった乱数で勝ち負けを決める。
'use strict';
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];

const rngOf = (seed) => { let r = (seed * 2654435761 + 7) >>> 0; return () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; }; };
const wpickOf = (rnd) => (w) => { const ks = Object.keys(w).filter(k => w[k] > 0); let t = ks.reduce((a, k) => a + w[k], 0) * rnd(); for (const k of ks) { t -= w[k]; if (t <= 0) return k; } return ks[0]; };

const playRun = (SUC, o) => {
  const cfg = { style: { tr: 6, rest: 2, play: 0, shu: 2, cup: 2 }, focus: [0, 1, 2, 3, 4, 5], react: 'praise', pick: 'first', seed: 1, ...o };
  const rnd = rngOf(cfg.seed); const wpick = wpickOf(rnd);
  let s = SUC.newRun({ id: cfg.id, species: cfg.species, aid: cfg.aid || 'mua', team: cfg.team || [], aidBondLv: 1, ...(cfg.assistFit !== undefined ? { assistFit: cfg.assistFit } : {}) });
  const start = JSON.parse(JSON.stringify(s));
  let lastUse = null; const out = { wins: 0, losses: 0 };
  const fight = () => {
    if (typeof cfg.fight === 'function') { const f = cfg.fight(s); lastUse = f ? f.use : null; return Boolean(f && f.won); }
    return rnd() < 0.8;
  };
  let guard = 0;
  while (!s.over && guard++ < 260) {
    if (typeof cfg.onTurn === 'function') s = cfg.onTurn(s) || s; // 検査: 途中で保存して読み直す
    if (s.battle) {
      const opps = SUC.opponents(s); const wins = [];
      for (let j = 0; j < opps.length; j++) { const w = fight(); wins.push(w); if (!w) break; }
      const won = wins.length === opps.length && wins.every(Boolean); if (won) out.wins += 1; else out.losses += 1;
      s = SUC.settle(s, wins, lastUse).state;
      if (s.mealReady && !s.over) { const m = SUC.mealOpts(s); if (m[0]) s = SUC.meal(s, m[0]).state; }
      continue;
    }
    if (SUC.storyDue(s) !== null) s = SUC.storyStep(s, 'a').state;
    const ev = (slot) => { if (!SUC.events) return; const x = SUC.events.open(s, slot, {}); s = x.state; const e = x.out.ev; if (!e || e.watch) return; const ok = e.choices.filter(c => c.ok); if (!ok.length) return; const c = cfg.pick === 'first' ? ok[0] : cfg.pick === 'last' ? ok[ok.length - 1] : ok[Math.floor(rnd() * ok.length)]; const y = SUC.events.pick(s, c.c); if (y.out.ok) s = y.state; };
    ev('start');
    const vw = SUC.peek(s); let a;
    if (vw.can.includes('cond')) a = { kind: 'cond' };
    else if (vw.can.includes('retry')) a = { kind: 'retry' };
    else if (vw.can.includes('clinic')) a = { kind: 'clinic' };
    else {
      const frac = s.hp / s.hpMax; const w = { ...cfg.style };
      if (frac < 0.3) { w.rest += 8; w.tr = 0; w.shu = 0; } else if (frac < 0.5) w.rest += 3; if (s.stress > 70) w.play = (w.play || 0) + 5;
      if (!vw.can.includes('shugyo') || !vw.shugyo.techs.length) w.shu = 0;
      const cup = vw.cups.find(c => c.entry.ok); if (!cup) w.cup = 0;
      const k = wpick(w);
      if (k === 'tr' && cfg.focus === 'ev') { // 期待値: preview の伸び(失敗の分を引く)がいちばん大きい札
        let best = K[0], bv = -1; K.forEach(st => { const pv = SUC.preview(s, { kind: 'train', stat: st }); const g = pv && pv.gain ? Object.values(pv.gain).reduce((t, x) => t + x, 0) * (1 - (pv.fail || 0)) : 0; if (g > bv) { bv = g; best = st; } });
        a = { kind: 'train', stat: best };
      } else if (k === 'tr') a = { kind: 'train', stat: K[cfg.focus[Math.floor(rnd() * cfg.focus.length)]] };
      else if (k === 'shu') { const t = vw.shugyo.techs.slice().sort((x, y) => (x.rank || 0) - (y.rank || 0)).pop(); a = { kind: 'shugyo', course: 'fire', techs: [t.id] }; }
      else if (k === 'cup') a = { kind: 'cup', id: cup.id };
      else a = { kind: k === 'play' ? 'play' : 'rest' };
    }
    let x = SUC.act(s, a); if (!x.out.ok) x = SUC.act(s, { kind: 'rest' }); s = x.state;
    if (s.last && ['train', 'shugyo'].includes(s.last.kind) && cfg.react !== 'none') { s = SUC.react(s, cfg.react === 'scold' ? 'scold' : 'praise').state; ev('after'); }
    if (SUC.issaComes(s)) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
  }
  s = SUC.autoPts(s).state;
  return { s, start, ev: SUC.evaluate(s), ...out };
};

// 再戦しない旧版との比較用。新しい芯から優勝履歴どおりの追加報酬だけを引き、所持数も含めて照合する。
// プロの時渡りは旧版でも加算済み。
const withoutNewLeagueClocks = (s) => {
  const won = kind => Number(s.wonNow.includes(kind));
  const { sand, rainbow } = s.items;
  if (!Number.isInteger(sand) || !Number.isInteger(rainbow)) throw Error('砂時計の個数が整数ではない');
  return { ...s, items: { ...s.items, sand: sand - won('junior') - won('middle'), rainbow: rainbow - won('pro') } };
};
module.exports = { playRun, K, rngOf, withoutNewLeagueClocks };

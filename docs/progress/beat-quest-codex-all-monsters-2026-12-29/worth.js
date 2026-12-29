// 手本の技の見積もり（技の調整案 12月29日 table.js の worth と同式）。実測値ではない。
const FOE = 7, TEAM = 54, LIFE = 36;
const worth = (r) => { const a = r.power * 0.9, t = r.turns || 0, n = (k) => r[k] || 0;
  return n('atkDown') * t * FOE + n('defUp') * t * FOE + n('stagger') * FOE + n('wall') * FOE + n('cover') * t * FOE / 2 + n('defDown') * t * TEAM + n('atkUp') * t * TEAM + n('elWeak') * t * TEAM / 2
    + n('regen') * t * LIFE + n('heal') * LIFE + n('revive') * LIFE / 3 + n('teamGuts') * (r.regen ? t : 1) * 0.3 + a * (n('crit') / 100 * 0.3 + n('pierce') * 0.35 + n('perWeak') + n('spendBuff') * 1.5 + n('spendWeak') * 1.5 + n('vsDefDown') / 2 + n('first') / 2) - (r.spendWeak ? 10 : 0) + n('drain') * a * 0.35 + (n('longBuff') + n('longWeak')) * 5 + (r.calm ? 1 : 0); };
module.exports = { worth };

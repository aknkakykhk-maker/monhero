// ── EX・合体技の効果の板(社長 r1223-466「効果が出るのが一瞬で分からない。合体技はみんなそう」) ──
// 場面の後、戦いの画面へ戻る前に出す。技の名前 + 効果を1つずつ1行: 効いた子(敵)の顔・何が・いくつ・何ラウンド。
//   1行 0.8秒ずつ順に出し、出そろって 1.5秒とどまる。押すと、残りを全部出す → もう1回で進む。quick(演出なし)は、初めから全部出して 1.5秒
// 行は効果の部品(39-beat-quest-ex.jsx の表と同じ形)から作る。文を手で書かない
const BEAT_QUEST_FXB = Object.freeze({ step: 800, stay: 1500 });
const beatQuestFxRowOf = (p) => {
  const pc = (v) => `${Math.round(v * 100)}%`, [k, a, b, c, d] = p, up = (what, v, t, ic = 'up') => ({ who: a, what, v, t: t || 0, ic }), foe = (what, v, t, ic = 'down') => ({ who: 'foe', what, v, t: t || 0, ic });
  switch (k) {
    case 'guts': return up('ガッツ', b >= 100 ? '満タン' : `+${b}`, 0, 'guts');
    case 'heal': return up('ライフ', b >= 1 ? '満タン' : `+${pc(b)}`, 0, 'life');
    case 'shield': return up('ダメージを受け止める守り', pc(b), 0, 'guard');
    case 'atk': return up('攻撃', `+${pc(b)}`, c);
    case 'take': return up('受けるダメージ', `−${pc(b)}`, c, 'guard');
    case 'crit': return up('クリティカル率', `+${b}`, c);
    case 'regen': return up('毎ラウンド ライフ', `+${pc(b)}`, c, 'life');
    case 'gutsRegen': return up('毎ラウンド ガッツ', `+${b}`, c, 'guts');
    case 'back': return up('受けたダメージが戻る', pc(b), c, 'life');
    case 'bolt': return up('技を撃つと追い打ち', `${c || 1}回`, d);
    case 'dodge': return up('次の攻撃をかわす', `${b}回`, 0, 'guard');
    case 'counter': return { who: 'we', what: '敵の攻撃の後に反撃', v: `${b}回`, t: 0, ic: 'up' };
    case 'cost': return up('ライフを払う', `−${pc(b)}`, 0, 'down');
    case 'bare': return { who: 'we', what: '次に受けるダメージ', v: `+${pc(a)}`, t: 0, ic: 'down' };
    case 'revive': return { who: 'weak', what: '倒れた仲間が', v: '起きる', t: 0, ic: 'life' };
    case 'cover': return { who: 'we', what: '仲間をかばう', v: pc(a), t: b || 0, ic: 'guard' };
    case 'long': return { who: 'all', what: '強化が長く続く', v: `+${a}`, t: 0, ic: 'up', unit: 'ラウンド' };
    case 'stage': return { who: 'all', what: '技のたびガッツ', v: `+${a}`, t: b, ic: 'guts' };
    case 'relay': return { who: 'we', what: '続けて撃つ相手の技', v: `+${pc(a)}`, t: b, ic: 'up' };
    case 'wall': return { who: 'all', what: '次に受ける攻撃', v: `−${pc(a)}`, t: 0, ic: 'guard' };
    case 'unbare': return { who: 'we', what: '守りを捨てずに', v: '撃てた', t: 0, ic: 'guard' };
    case 'free': return { who: 'we', what: 'ライフを払わずに', v: '撃てた', t: 0, ic: 'life' };
    case 'bloomUp': return { who: 'all', what: '花が咲いて始まる', v: `${a}輪`, t: 0, ic: 'life' };
    case 'bloom': return { who: 'all', what: '5輪で返す花が', v: '咲く', t: 0, ic: 'life' };
    case 'stop': return foe('次の番', '止まる', 0, 'stop');
    case 'foeTaken': return foe('受けるダメージ', `+${pc(a)}`, b, 'up');
    case 'foeAtk': return foe('攻撃', `−${pc(a)}`, b);
    case 'flinch': return foe('次の技', `−${pc(a)}`, 0);
    case 'confuse': return foe(a > 1 ? '1回おきに' : '次の攻撃', '空振り', a > 1 ? a : 0, 'stop');
    default: return null; // hit は数字がもう出ている
  }
};
// 1回の EX の記録から行を作る。合体技は合体技の分、単発はその子の EX の分(真EX は足した分も)
//   大きさは、ためた時の成績(xq)の段で変わる。撃つ前の窓(beatQuestExSay)・本当に効く数と同じ数を出す。合体技は、合体した子の平均
const beatQuestFxRows = (b, log) => {
  const c = log.combo ? BEAT_QUEST_COMBOS.find((x) => x.id === log.combo) : null, at = (log.team && log.team.length ? log.team : log.list.map((x) => x.i)), alive = b.members.map((m, i) => i).filter((i) => b.members[i].hp > 0 || at.includes(i));
  const parts = c ? c.parts.map((p) => [p, at]) : log.list.flatMap((x) => { const X = beatQuestExOf(b.members[x.i].sp); return X ? [...X.parts, ...(x.best ? X.plus : [])].map((p) => [p, [x.i]]) : []; });
  const q = (me) => me.reduce((n, i) => n + (Number.isFinite(b.members[i].xq) ? b.members[i].xq : BEAT_QUEST_EX_RULE.bossRate), 0) / Math.max(1, me.length);
  return parts.map(([p, me]) => { const r = beatQuestFxRowOf(beatQuestExAt(p, q(me))); if (!r) return null; const to = r.who === 'foe' ? [] : r.who === 'all' ? alive : r.who === 'mates' ? alive.filter((i) => !me.includes(i)) : r.who === 'weak' ? [] : me; return { ...r, ...(p[0] === 'relay' && me.length > 2 ? { what: '続けて撃つ仲間の技' } : {}), to }; }).filter(Boolean).slice(0, 6);
};
const BEAT_QUEST_FXB_ICON = Object.freeze({ up: 'M12 3l8 9h-5v9H9v-9H4z', down: 'M12 21l-8-9h5V3h6v9h5z', guts: 'M14 2L4 14h6l-2 8 11-13h-7z', life: 'M12 21C5 16 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 8-10 13z', guard: 'M12 2l9 3v7c0 5-4 8.5-9 10-5-1.5-9-5-9-10V5z', stop: 'M7 3h10l5 5v8l-5 5H7l-5-5V8zM7 10v4h10v-4z' });
const BQFB_CSS = `
.bqfb{position:fixed;inset:0;z-index:63;display:flex;flex-direction:column;justify-content:center;gap:8px;padding:calc(12px + var(--mh-sa-top,0px)) 0 calc(12px + var(--mh-sa-bottom,0px));background:#0b0820c7;color:#fff;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.bqfb h3{margin:0 16px 4px;font-size:28px;line-height:1.25;font-weight:900;color:#ffe04d;text-align:center;-webkit-text-stroke:6px #3a1408;paint-order:stroke fill;word-break:auto-phrase;animation:bqfbName .2s ease-out}
.bqfb ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.bqfb li{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:4px 12px;min-height:104px;padding:8px 20px 8px 12px;background:#17614a;clip-path:polygon(0 0,100% 10px,100% 100%,0 calc(100% - 10px));visibility:hidden}
.bqfb li.foe{background:#7d2323;clip-path:polygon(0 10px,100% 0,100% calc(100% - 10px),0 100%)}
.bqfb li.on{visibility:visible;animation:bqfbL .26s cubic-bezier(.2,1.3,.4,1)}.bqfb li.foe.on{animation-name:bqfbR}
.bqfb .to{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:108px}.bqfb .to div{display:flex}.bqfb .to div>*+*{margin-left:-16px}
.bqfb .fc{display:block;flex:0 0 auto;width:46px;height:46px;overflow:hidden;border:2px solid #2c1a0c;border-radius:999px;background:#fff4d8}.bqfb .fc.n1{width:64px;height:64px}.bqfb .fc.n2{width:56px;height:56px}.bqfb .fc>*{display:block;width:100%!important;height:100%!important;max-width:none;object-fit:contain}
.bqfb .to b{font-size:13px;line-height:1.2;font-weight:900;white-space:nowrap}
.bqfb .fx{min-width:0}.bqfb .fx p{margin:0;font-size:16px;line-height:1.3;font-weight:900;word-break:auto-phrase}
.bqfb .fx strong{display:flex;align-items:center;gap:6px;font-size:34px;line-height:1.15;font-weight:900;color:#ffe04d;white-space:nowrap}.bqfb li.foe .fx strong{color:#ffd2bd}.bqfb .fx svg{width:26px;height:26px;flex:0 0 26px;fill:currentColor}
.bqfb .tn{text-align:center;font-size:13px;line-height:1.2;font-weight:900}.bqfb .tn b{display:block;font-size:30px;line-height:1.05}
.bqfb footer{height:20px;margin:0 16px;text-align:right;font-size:16px;line-height:20px;color:#ffe08a}
.bqfb.many li{min-height:88px;padding-block:4px}.bqfb.many{gap:4px}.bqfb.many ol{gap:4px}.bqfb.many .fx strong,.bqfb.many .tn b{font-size:24px}
.bqfb.wide{padding-inline:max(10%,var(--mh-sa-left,0px))}.bqfb.wide h3{margin-bottom:0}.bqfb.wide li{min-height:80px;padding-block:4px}.bqfb.wide .to{flex-direction:row;min-width:200px;justify-content:center;gap:8px}.bqfb.wide .fx{display:flex;align-items:center;gap:16px}
@media(max-width:350px){.bqfb li{gap:4px 8px;padding-inline:6px 10px}.bqfb .to{min-width:96px}.bqfb .to div>*+*{margin-left:-22px}.bqfb .fx strong{font-size:30px}}
@keyframes bqfbL{from{transform:translateX(-60%);opacity:0}}@keyframes bqfbR{from{transform:translateX(60%);opacity:0}}@keyframes bqfbName{from{transform:scale(1.4);opacity:0}}
@media(prefers-reduced-motion:reduce){.bqfb *{animation:none!important}}`;
const BeatQuestFxBoard = ({ b, log, rows, quick = false, wide = false, onDone }) => {
  const [n, setN] = React.useState(quick ? rows.length : 1), all = n >= rows.length, end = React.useRef(false), done = () => { if (end.current) return; end.current = true; onDone(); };
  React.useEffect(() => { const t = setTimeout(() => (all ? done() : setN(n + 1)), all ? BEAT_QUEST_FXB.stay : BEAT_QUEST_FXB.step); return () => clearTimeout(t); }, [n]);
  React.useEffect(() => { if (!quick && typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') Audio_.fgPlaySeFile(beatQuestSeFile(rows[n - 1].who === 'foe' ? 'k-body-1' : 'crit-ring'), { db: BEAT_QUEST_SE.master - 4, now: true }); }, [n]);
  const c = log.combo ? BEAT_QUEST_COMBOS.find((x) => x.id === log.combo) : null, name = c ? c.name : log.list.length === 1 ? log.list[0].name : 'EX';
  const live = b.members.filter((m) => m.hp > 0).length;
  return (
    <div className={`bqfb${wide ? ' wide' : ''}${rows.length > 4 ? ' many' : ''}`} data-beat-quest-fx-board={all ? 'all' : n} role="dialog" aria-label={`${name}の効果`} onClick={(e) => { e.stopPropagation(); if (all) done(); else setN(rows.length); }}>
      <style>{BQFB_CSS}</style><h3>{name}</h3>
      <ol>{rows.map((r, i) => { const foe = r.who === 'foe', who = foe ? '敵' : r.who === 'weak' ? '弱った仲間' : r.to.length >= live && live > 1 ? '味方全員' : r.to.length === 1 ? (b.members[r.to[0]].name || beatQuestMonName(b.members[r.to[0]].sp)) : `${r.to.length}体`; return (
        <li key={i} className={`${foe ? 'foe' : 'ally'}${i < n ? ' on' : ''}`} aria-hidden={i >= n}>
          <div className="to"><div>{(foe ? [{ sp: b.foe.look || b.foe.sp }] : r.to.map((k) => b.members[k])).map((m, k) => <span key={k} className={`fc n${foe ? 1 : r.to.length}`}><BeatQuestFace m={m} size={64} /></span>)}</div><b>{who}</b></div>
          <div className="fx"><p>{r.what}</p><strong><svg viewBox="0 0 24 24" aria-hidden="true"><path fillRule="evenodd" d={BEAT_QUEST_FXB_ICON[r.ic]} /></svg>{r.v}{r.unit ? <small>{r.unit}</small> : null}</strong></div>
          {r.t > 0 ? <div className="tn"><b>{r.t}</b>ラウンド</div> : null}
        </li>); })}</ol>
      <footer aria-hidden="true">{all ? '▼' : ''}</footer>
    </div>
  );
};

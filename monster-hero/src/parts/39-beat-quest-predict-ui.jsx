// ==================== ビートクエスト: ダメージ予測の札と、押すと開く詳しい窓(社長 r1226-342) ====================
// 戦いの画面 … 「○○〜○○」・細いゲージ(左 = 低い方・右 = 満点)・いつもの成績の印と「平均 72%」・撃破可能 / 撃破？
// 押すと開く窓 … 大きいゲージに3つの数・敵の残りライフの線・クリティカルの時・属性の相性・いまの強化
// 計算は beatQuestPredictAlly(39-beat-quest-battle.jsx)。ここは、いつもの成績の覚え書きと見た目だけ

// ── いつもの成績の覚え書き(mh_beat_quest_tech_rate_v1) ──
//   { v:1, all:[どの技でも・新しい順でなく古い順の成績%], by:{ '種族/技の印': [成績%] } }。演奏し終えた番だけを足し、古い分から捨てる。強さ・ランキングには使わない
//   無い・壊れた項目は「まだ無い」と読む。この版より新しい時(v が 1 でない)は読まず、書き戻さない
const BEAT_QUEST_USUAL_KEY = 'mh_beat_quest_tech_rate_v1';
const BEAT_QUEST_USUAL_MAX = Object.freeze({ all: 40, by: 20 });
const beatQuestUsualList = (x, max) => (Array.isArray(x) ? x.filter((n) => Number.isFinite(n) && n >= 0 && n <= 100).slice(-max) : []);
const beatQuestNormalizeUsual = (raw) => {
  const none = { v: 1, all: [], by: {} };
  if (raw === null || raw === undefined) return none;
  if (typeof raw !== 'object' || Array.isArray(raw)) return none;
  if (raw.v !== 1) return { ...none, locked: true };
  const by = {}; for (const [k, x] of Object.entries(raw.by && typeof raw.by === 'object' && !Array.isArray(raw.by) ? raw.by : {})) { const l = beatQuestUsualList(x, BEAT_QUEST_USUAL_MAX.by); if (l.length) by[k] = l; }
  return { ...raw, all: beatQuestUsualList(raw.all, BEAT_QUEST_USUAL_MAX.all), by };
};
// 技の印。武器の技は、同じ種類・同じ系統の武器なら同じ技なので、1本ごとに分けない
const beatQuestUsualId = (m, t) => `${m.sp}/${t.from === 'arm' ? `${t.form}:${t.line || 1}` : t.id}`;
const beatQuestUsualAdd = (book, m, t, rate) => {
  if (!book || book.locked || !m || !t || !Number.isFinite(rate)) return book;
  const v = Math.max(0, Math.min(100, Math.round(rate))), id = beatQuestUsualId(m, t);
  return { ...book, all: [...book.all, v].slice(-BEAT_QUEST_USUAL_MAX.all), by: { ...book.by, [id]: [...(Object.hasOwn(book.by, id) ? book.by[id] : []), v].slice(-BEAT_QUEST_USUAL_MAX.by) } };
};
// いつもの成績。その技の平均 → まだ無ければ全部の技の平均(all: true)→ それも無ければ null
const beatQuestUsualIn = (book, m, t) => {
  const mean = (l) => l.reduce((n, x) => n + x, 0) / l.length / 100, id = m && t ? beatQuestUsualId(m, t) : '', own = book && !book.locked && Object.hasOwn(book.by, id) ? book.by[id] : [];
  return own.length ? { rate: mean(own), all: false } : book && !book.locked && book.all.length ? { rate: mean(book.all), all: true } : null;
};
const BEAT_QUEST_USUAL = { v: null };
const beatQuestUsualBook = () => {
  if (!BEAT_QUEST_USUAL.v) { let raw = null; try { raw = JSON.parse(window.localStorage.getItem(BEAT_QUEST_USUAL_KEY)); } catch (_) { raw = null; } BEAT_QUEST_USUAL.v = beatQuestNormalizeUsual(raw); }
  return BEAT_QUEST_USUAL.v;
};
const beatQuestUsualOf = (m, t) => beatQuestUsualIn(beatQuestUsualBook(), m, t);
// 演奏した番が保存できた後に呼ぶ(80-screen-rhythm-quest.jsx)
const beatQuestUsualNote = (m, t, rate) => {
  const now = beatQuestUsualBook(), next = beatQuestUsualAdd(now, m, t, rate); if (next === now) return;
  BEAT_QUEST_USUAL.v = next; void Promise.resolve(storeSet(BEAT_QUEST_USUAL_KEY, next, false)).catch(() => false);
};

// ── ゲージ ── 左の端 = 低い方・右の端 = 満点
const beatQuestDamageAt = (pred, v) => (pred.hi > pred.lo ? Math.max(0, Math.min(100, ((v - pred.lo) / (pred.hi - pred.lo)) * 100)) : 100);
const beatQuestDamageRange = (pred) => (pred.lo === pred.hi ? pred.lo.toLocaleString() : `${pred.lo.toLocaleString()}〜${pred.hi.toLocaleString()}`);
const beatQuestDamageKill = (pred) => (pred.kill ? '撃破可能' : pred.maybe ? '撃破？' : '');
const BeatQuestDamageBar = ({ pred, hp = 0 }) => (
  <span className="bqd-bar" aria-hidden="true">
    <i className="fill" />
    {pred.avg ? <i className="usual" style={{ width: `${beatQuestDamageAt(pred, pred.avg.v)}%` }} /> : null}
    {hp > 0 && hp >= pred.lo && hp <= pred.hi ? <i className="foe" style={{ left: `${beatQuestDamageAt(pred, hp)}%` }} /> : null}
    {pred.avg ? <i className="pin" style={{ left: `${beatQuestDamageAt(pred, pred.avg.v)}%` }} /> : null}
  </span>
);
const BeatQuestDamageTag = ({ b, pred, onClick }) => {
  const kill = beatQuestDamageKill(pred), range = beatQuestDamageRange(pred);
  return (
    <button type="button" data-beat-quest-pred className={`bqp-pred bqd-tag${pred.kill ? ' kill' : ''}`} style={{ '--n': range.length }} disabled={!onClick} onClick={onClick || undefined} aria-haspopup="dialog"
      aria-label={`この技のダメージ ${range}${pred.avg ? `・平均${pred.avg.rate}%で約${pred.avg.v.toLocaleString()}` : ''}${kill ? `・${kill}` : ''}`}>
      {kill ? <em>{kill}</em> : <small className="t">ダメージ</small>}
      <b>{range}</b>
      <span className="g"><BeatQuestDamageBar pred={pred} hp={b.foe.hp} />{pred.avg ? <small data-beat-quest-pred-avg>平均 <strong>{pred.avg.rate}%</strong></small> : null}</span>
    </button>
  );
};

// いまの強化(味方の攻撃アップ・敵の防御ダウンなど)で、何%変わっているか。かかっている物を全部外した時と比べる
const beatQuestDamageBoost = (b, i, tech) => {
  const off = JSON.parse(JSON.stringify(b)), m = off.members[i], hit = (st) => { const l = beatQuestTry(st, 'ally', i, { rate: 1, base: 1, crit: false, critForce: 0, marv: 0, full: false }, tech.id); return l && l.k === 'ally' ? l.v : 0; };
  m.ab = {}; m.xb = {}; m.buffs = []; m.cheer = 0; off.foe.ad = {}; off.foe.xd = {}; off.foe.buffs = []; off.relay = null;
  const bare = hit(off); return bare > 0 ? Math.round((hit(b) / bare - 1) * 100) : 0;
};
const BeatQuestDamageSheet = ({ info, b }) => {
  const { t, m, i, pred } = info, hp = Math.max(0, b.foe.hp), num = (v) => v.toLocaleString(), signed = (v) => `${v > 0 ? '+' : '−'}${Math.abs(v)}%`;
  const el = beatQuestTechElOf(t, m.el || beatQuestElOf(m.sp)), foeEl = b.foe.el || beatQuestElOf(b.foe.sp), mul = Math.round((beatQuestElAtkMul(el, foeEl) - 1) * 100), boost = beatQuestDamageBoost(b, i, t);
  const at = pred.avg ? beatQuestDamageAt(pred, pred.avg.v) : 0, inBar = hp >= pred.lo && hp <= pred.hi;
  const reach = pred.kill ? (pred.avg ? '平均で倒せる' : '倒せる') : hp <= pred.hi ? '満点なら倒せる' : pred.maybe ? 'クリティカルなら倒せる' : `満点でも残り ${num(hp - pred.hi)}`;
  return <div className="bqd-sheet" data-beat-quest-damage-sheet>
    <p className="nm">{t.name}</p>
    <div className="big">
      {pred.avg ? <p className="flag" style={{ '--x': at / 100 }}><small>いつもはこの辺</small><b>約{num(pred.avg.v)}</b><small>{pred.avg.all ? 'ほかの技の平均' : '平均'} {pred.avg.rate}%</small></p> : null}
      <BeatQuestDamageBar pred={pred} hp={hp} />
      {inBar ? <p className="life" style={{ '--x': beatQuestDamageAt(pred, hp) / 100 }}><img src={beatQuestFaceSrc(b.foe.look || b.foe.sp)} alt="" /><small>残り {num(hp)}</small></p> : null}
      <p className="ends"><span><b>{num(pred.lo)}</b><small>成績 {pred.loRate}%</small></span><span><b>{num(pred.hi)}</b><small>満点</small></span></p>
    </div>
    <dl>
      <div><dt>敵の残りライフ</dt><dd><b>{num(hp)}</b><small>{reach}</small></dd></div>
      {pred.crit ? <div><dt>クリティカル時</dt><dd><small>最大</small><b>{num(pred.crit)}</b></dd></div> : null}
      <div><dt>属性の相性</dt><dd><BeatQuestEl el={el} s /><i aria-hidden="true">▶</i><BeatQuestEl el={foeEl} s /><b className={mul > 0 ? 'up' : mul < 0 ? 'down' : ''}>{mul ? `${mul > 0 ? '得意' : '苦手'} ${signed(mul)}` : 'ふつう'}</b></dd></div>
      <div><dt>いまの強化</dt><dd><b className={boost > 0 ? 'up' : boost < 0 ? 'down' : ''}>{boost ? signed(boost) : 'なし'}</b></dd></div>
    </dl>
  </div>;
};
const BEAT_QUEST_DAMAGE_CSS = `
/* 札: 味方や敵の札と同じ、手で描いた木の板(battle-prediction.png)。右下の角のめくれと下の影で、押せる形にする */
.bqv-camp .bqd-tag{right:6px;bottom:calc(var(--pb) + 3px);box-sizing:border-box;width:auto;max-width:60cqw;min-width:0;min-height:44px;display:grid;grid-template-columns:auto auto;align-items:center;justify-content:end;gap:3px 7px;margin:0;padding:5px 11px 7px;border:0;border-radius:0;font-family:inherit;text-align:right;cursor:pointer;pointer-events:auto;
 background:none;border-image:url('images/ui/beat-quest-battle/battle-prediction.png') 24 fill / 12px / 0 stretch;filter:drop-shadow(0 3px 0 #1a100a)}
.bqv-camp .bqd-tag:disabled{cursor:default;opacity:1;color:#fff}
.bqv-camp .bqd-tag::after{content:'';position:absolute;right:5px;bottom:4px;border:5px solid;border-color:transparent #e8c98a #e8c98a transparent}
.bqv-camp .bqd-tag:enabled:active{transform:translateY(3px);filter:none}
.bqv-camp .bqd-tag:focus-visible{outline:2px solid #ffdf6b;outline-offset:1px}
.bqd-tag .t{justify-self:start}
.bqd-tag small{display:inline!important;font-size:11px;line-height:1.2;color:#f3e3bd;text-shadow:none}
.bqd-tag b{order:0;font-size:min(var(--pd,26px),calc(54cqw/var(--n)));-webkit-text-stroke-width:4px}
.bqd-tag em{order:0;margin:0;padding:0 5px;font-size:12px}
.bqd-tag .g{grid-column:1/-1;display:flex;align-items:center;gap:8px;padding-right:5px}
.bqd-tag .g small strong{font-size:13px;color:#fff;font-variant-numeric:tabular-nums}
/* ゲージ: 敵のライフの帯と同じ、墨のふちの帯。明るい所 = いつも出る分 */
.bqd-bar{position:relative;display:block;flex:1 1 72px;min-width:60px;height:8px;border:1.5px solid #20120a;background:#2a1a10;box-shadow:0 0 0 1px #c9a56a}
.bqd-bar i{position:absolute;top:0;bottom:0}
.bqd-bar .fill{inset:0;background:repeating-linear-gradient(105deg,#b9822d 0 5px,#94631f 5px 10px)}
.bqd-bar .usual{left:0;background:linear-gradient(#ffe98a 0 45%,#f2b632 45%)}
.bqd-bar .pin{top:-6px;bottom:-4px;width:12px;margin-left:-6px;background:#fff6dc;clip-path:polygon(0 0,100% 0,100% 28%,62% 55%,62% 100%,38% 100%,38% 55%,0 28%);filter:drop-shadow(0 0 1px #20120a) drop-shadow(0 0 1px #20120a)}
.bqd-bar .foe{top:-4px;bottom:-4px;width:3px;margin-left:-1.5px;background:#e0402c;box-shadow:0 0 0 1px #20120a}
/* 窓 */
.bqv-camp .bqd-sheet p{margin:0}
.bqv-camp .bqd-sheet .nm{margin:6px 0 2px}
.bqd-sheet .big{position:relative;padding:0 6px}
.bqd-sheet .big .bqd-bar{height:18px;margin:14px 0 0}.bqd-sheet .big .bqd-bar .pin{top:-12px;bottom:-5px;width:20px;margin-left:-10px;background:#8f3413;filter:none;clip-path:polygon(0 0,100% 0,100% 20%,60% 42%,60% 100%,40% 100%,40% 42%,0 20%)}.bqd-sheet .big .bqd-bar .foe{top:-3px;bottom:-9px;width:4px;margin-left:-2px}
.bqd-sheet :is(.flag,.life){--w:124px;width:var(--w);margin-left:clamp(0px,calc(var(--x)*100% - var(--w)/2),calc(100% - var(--w)))!important;text-align:center}
.bqd-sheet .flag{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;column-gap:6px;line-height:1.25}
.bqd-sheet .flag small{white-space:nowrap;font-size:11px;font-weight:700}
.bqd-sheet .flag b{flex:0 0 100%;font:900 24px/1.1 'Arial Black','Noto Sans JP',sans-serif;color:#8f3413;font-variant-numeric:tabular-nums}
.bqd-sheet .life{--w:110px;display:flex;align-items:center;justify-content:center;gap:4px;margin-top:7px!important;color:#a02617;font-weight:800}
.bqd-sheet .life img{width:22px;height:22px;object-fit:contain;border-radius:50%;border:2px solid #b3261a;background:#54211a}.bqd-sheet .life small{font-size:11px}
.bqd-sheet .ends{display:flex;justify-content:space-between;margin-top:5px!important}
.bqd-sheet .ends span{display:grid;line-height:1.2}.bqd-sheet .ends span:last-child{text-align:right}
.bqd-sheet .ends b{font:900 20px/1.15 'Arial Black','Noto Sans JP',sans-serif;font-variant-numeric:tabular-nums}.bqd-sheet .ends small{font-size:11px;font-weight:700;color:#5b4028}
.bqd-sheet dl{margin:8px 0 2px;border-top:1px solid #9f815f80}
.bqd-sheet dl>div{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px;border-bottom:1px solid #9f815f80}.bqd-sheet dl>div:last-child{border:0}
.bqd-sheet dt{font-weight:700;color:#5b4028;white-space:nowrap}.bqd-sheet dd{display:flex;align-items:center;gap:5px;margin:0;text-align:right}
.bqd-sheet dd b{font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap}.bqd-sheet dd small{font-size:11px;font-weight:700}.bqd-sheet dd i{font-size:9px;font-style:normal;color:#8d6e49}
.bqd-sheet dd .up{color:#1f6b45}.bqd-sheet dd .down{color:#a02617}
/* 狭い・低い画面: 敵の足に掛けないように、少し小さく */
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){.bqv-camp .bqd-tag{right:3px;bottom:4px;padding:3px 9px 5px;--pd:20px;gap:1px 6px}.bqd-tag em{font-size:11px}}
@container bqcamp (min-aspect-ratio:1/1){.bqv-camp .bqd-tag{right:var(--fr);bottom:4px;max-width:46cqw;padding:3px 11px 5px;--pd:21px;gap:1px 8px}.bqd-tag em{font-size:11px}
 .bqv-camp .bqv-notes-sheet:has(.bqd-sheet){width:min(100%,680px)}.bqd-sheet{display:grid;grid-template-columns:1.15fr 1fr;column-gap:18px}.bqd-sheet .nm{grid-column:1/-1}.bqd-sheet dl{margin:0;border:0}}
`;

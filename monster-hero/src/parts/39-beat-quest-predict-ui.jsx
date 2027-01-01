// ==================== ビートクエスト: ダメージ予測の札と、押すと開く詳しい窓(攻め・守り・社長 r1226-342・354) ====================
// 攻撃の札はダメージの目盛り。守りと詳細の目盛りは成績(%)。白線は平均。
// 札 … 「○○〜○○」・目盛り・「平均 72%」・「61%以上で撃破」/「41%以上で耐える」
// 押すと開く窓 … ライフ(戦いの画面と同じライフバーと顔)→ 何%から倒せるか(耐えられるか)→ 大きい目盛り → クリティカル・属性・強化
// 計算は beatQuestPredictAlly・beatQuestPredictFoe(39-beat-quest-battle.jsx)。ここは、いつもの成績の覚え書きと見た目だけ

// ── いつもの成績の覚え書き(mh_beat_quest_open_tech_rate_v1) ──
//   { v:1, all:[どの技でも・新しい順でなく古い順の成績%], by:{ '種族/技の印': [成績%] }, def:[防御の番の成績%] }。演奏し終えた番だけを足し、古い分から捨てる。強さ・ランキングには使わない
//   無い・壊れた項目は「まだ無い」と読む。この版より新しい時(v が 1 でない)は読まず、書き戻さない
const BEAT_QUEST_USUAL_KEY = 'mh_beat_quest_open_tech_rate_v1';
const BEAT_QUEST_USUAL_MAX = Object.freeze({ all: 40, by: 20, def: 20 });
const beatQuestUsualList = (x, max) => (Array.isArray(x) ? x.filter((n) => Number.isFinite(n) && n >= 0 && n <= 100).slice(-max) : []);
const beatQuestNormalizeUsual = (raw) => {
  const none = { v: 1, all: [], by: {}, def: [] };
  if (raw === null || raw === undefined) return none;
  if (typeof raw !== 'object' || Array.isArray(raw)) return none;
  if (raw.v !== 1) return { ...none, locked: true };
  const by = {}; for (const [k, x] of Object.entries(raw.by && typeof raw.by === 'object' && !Array.isArray(raw.by) ? raw.by : {})) { const l = beatQuestUsualList(x, BEAT_QUEST_USUAL_MAX.by); if (l.length) by[k] = l; }
  return { ...raw, all: beatQuestUsualList(raw.all, BEAT_QUEST_USUAL_MAX.all), by, def: beatQuestUsualList(raw.def, BEAT_QUEST_USUAL_MAX.def) };
};
// 技の印。武器の技は、同じ種類・同じ系統の武器なら同じ技なので、1本ごとに分けない
const beatQuestUsualId = (m, t) => `${m.sp}/${t.from === 'arm' && !t.jkt ? `${t.form}:${t.line || 1}` : t.id}`;
const beatQuestUsualAdd = (book, m, t, rate, guard = false) => {
  if (!book || book.locked || (!guard && (!m || !t)) || !Number.isFinite(rate)) return book;
  const v = Math.max(0, Math.min(100, Math.round(rate))); if (guard) return { ...book, def: [...book.def, v].slice(-BEAT_QUEST_USUAL_MAX.def) };
  const id = beatQuestUsualId(m, t);
  return { ...book, all: [...book.all, v].slice(-BEAT_QUEST_USUAL_MAX.all), by: { ...book.by, [id]: [...(Object.hasOwn(book.by, id) ? book.by[id] : []), v].slice(-BEAT_QUEST_USUAL_MAX.by) } };
};
// 防御(guard)は、防御の番だけの平均。攻める技の成績とは混ぜない
// いつもの成績。その技の平均 → まだ無ければ全部の技の平均(all: true)→ それも無ければ null
const beatQuestUsualIn = (book, m, t, guard = false) => {
  const mean = (l) => l.reduce((n, x) => n + x, 0) / l.length / 100; if (guard) return book && !book.locked && book.def.length ? { rate: mean(book.def), all: false } : null;
  const id = m && t ? beatQuestUsualId(m, t) : '', own = book && !book.locked && Object.hasOwn(book.by, id) ? book.by[id] : [];
  return own.length ? { rate: mean(own), all: false } : book && !book.locked && book.all.length ? { rate: mean(book.all), all: true } : null;
};
const BEAT_QUEST_USUAL = { v: null };
const beatQuestUsualBook = () => {
  if (!BEAT_QUEST_USUAL.v) { let raw = null; try { raw = JSON.parse(window.localStorage.getItem(BEAT_QUEST_USUAL_KEY)); } catch (_) { raw = null; } BEAT_QUEST_USUAL.v = beatQuestNormalizeUsual(raw); }
  return BEAT_QUEST_USUAL.v;
};
const beatQuestUsualOf = (m, t, guard = false) => beatQuestUsualIn(beatQuestUsualBook(), m, t, guard);
// 演奏した番が保存できた後に呼ぶ(80-screen-rhythm-quest.jsx)
const beatQuestUsualNote = (m, t, rate, guard = false) => {
  const now = beatQuestUsualBook(), next = beatQuestUsualAdd(now, m, t, rate, guard); if (next === now) return;
  BEAT_QUEST_USUAL.v = next; void Promise.resolve().then(() => storeSet(BEAT_QUEST_USUAL_KEY, next, false)).catch(() => false); // 書けなくても、戦いは止めない
};

// ── 目盛り ── 左の端 = 低い方の成績・右の端 = 満点。色の付いた所 = 倒せる(攻め)/ 耐えられる(守り)
const beatQuestRateAt = (p, r) => Math.max(0, Math.min(100, ((r - p.loRate) / Math.max(1, 100 - p.loRate)) * 100));
const beatQuestDamageRange = (p) => (p.lo === p.hi ? p.hi.toLocaleString() : `${Math.min(p.lo, p.hi).toLocaleString()}〜${Math.max(p.lo, p.hi).toLocaleString()}`);
const beatQuestNeedSay = (need, does) => (need <= 0 ? `必ず${does}` : need >= 100 ? `満点で${does}` : `${need}%以上で${does}`);
const beatQuestDamageSay = (pred) => beatQuestNeedSay(pred.need, '撃破');
// 守りの予測を、目盛りの形にそろえる(lo = 低い成績の時・hi = 満点の時)
const beatQuestHurtPred = (fp) => ({ lo: fp.v, hi: fp.lo, loRate: fp.loRate, avg: fp.avg, need: fp.danger ? fp.need : 0 }); // 倒れる恐れが無ければ、目盛りは全部緑
const BeatQuestDamageBar = ({ pred, def = false, say = '' }) => {
  const at = pred.need === null ? 100 : Math.min(96, beatQuestRateAt(pred, pred.need)), pin = pred.avg ? beatQuestRateAt(pred, pred.avg.rate) : -1;
  // 色の中の字は、いつもの成績の印に掛からない広い方へ置く
  const [x, w] = pin > at ? (pin - at > 100 - pin ? [at, pin - at] : [pin, 100 - pin]) : [at, 100 - at];
  return <span className={`bqd-bar${def ? ' def' : ''}`} aria-hidden="true">
    {pred.need === null ? null : <i className="zone" style={{ left: `${at}%` }} />}
    {say && pred.need !== null && w >= 26 ? <small style={{ left: `${x}%`, width: `${w}%` }}>{say}</small> : null}
    {pred.avg ? <i className="pin" style={{ left: `${beatQuestRateAt(pred, pred.avg.rate)}%` }} /> : null}
  </span>;
};
// 攻撃の帯はダメージを同じ縮尺で表示。白線が平均、赤い三角が敵の残りライフ。
// 詳細の「何%で倒せるか」と防御は、これまでどおり成績の目盛り。
const BeatQuestAttackRange = ({ pred, hp }) => {
  const at = (v) => `${Math.max(0, Math.min(100, 100 * (v - pred.lo) / Math.max(1, pred.crit - pred.lo)))}%`;
  return <span className="bqd-attack">
    <span className="bqd-normal"><small>通常</small><strong>{beatQuestDamageRange(pred)}</strong></span>
    <span className="bqd-extra"><small>クリティカル</small><strong>〜{pred.crit.toLocaleString()}</strong></span>
    <span className="bqd-track" aria-hidden="true">
      <i style={{ width: at(pred.hi) }} />
      {pred.avg ? <i className="mean" style={{ left: at(pred.avg.v) }} /> : null}
      {hp <= pred.crit ? <i className="hp-mark" style={{ left: at(hp) }} /> : null}
    </span>
  </span>;
};
// 札(攻め・守りで同じ形)。flat … 演奏の成績で変わらない時は、目盛りを出さない / stamp … 「61%以上で撃破」/ note … クリティカルの時だけの話(小さく)
const BeatQuestRangeTag = ({ pred, def = false, hp, label, stamp = '', bad = false, note = '', head = null, dan = 0, extra = null, flat = false, plus = null, onClick, ...rest }) => {
  const range = beatQuestDamageRange(pred), split = !def && pred.crit > pred.hi && Number.isFinite(hp);
  return (
    <button type="button" {...rest} className={`bqp-pred bqd-tag${def ? ' def' : ''}`} style={{ '--n': range.length }} disabled={!onClick} onClick={onClick || undefined} aria-haspopup="dialog"
      aria-label={`${label} ${range}${split ? `・クリティカル最大${pred.crit}・敵の残りライフ${hp}` : ''}${pred.avg ? `・平均${pred.avg.rate}%` : ''}${stamp || note ? `・${stamp || note}` : ''}`}>
      {split ? <BeatQuestAttackRange pred={pred} hp={hp} /> : <>
      <span className="t">{head}<span><small>{label}</small>{extra || (dan ? <BeatQuestDanPips d={dan} /> : null)}</span></span>
      <b>{range}</b>
      {plus}{flat ? null : <BeatQuestDamageBar pred={pred} def={def} />}
      </>}
      <span className="g">{pred.avg ? <small data-beat-quest-pred-avg>平均 <strong>{pred.avg.rate}%</strong></small> : null}{stamp ? <em className={bad ? 'bad' : ''} data-beat-quest-kill={!def && pred.need !== null && pred.need < 100 ? '' : undefined /* はじめての案内(kill-able)が指す */}>{stamp}</em> : note ? <small className="cr">{note}</small> : null}</span>
    </button>
  );
};
const BeatQuestDamageTag = ({ b, pred, onClick }) => <BeatQuestRangeTag data-beat-quest-pred hp={b.foe.hp} pred={pred} label="ダメージ" stamp={pred.need === null ? '' : beatQuestDamageSay(pred)} note={pred.maybe ? 'クリティカルで撃破' : ''} onClick={onClick} />;
const beatQuestWhoFace = (m) => (typeof BeatQuestFace === 'function' ? <BeatQuestFace m={m} size={32} /> : <img src={beatQuestFaceSrc(m.sp)} alt="" />);
// 敵の番の札。bare … 防御しない行動を選んでいる時(演奏の成績では変わらない)
const BeatQuestHurtTag = ({ b, fp, bare = false, brace = false, braceOk = false, onClick }) => {
  const one = fp.target !== 'all' && b.members[fp.aim], head = one ? beatQuestWhoFace(one) : <em className="all">全員</em>;
  const pred = bare ? { lo: fp.v, hi: fp.lo, loRate: 0, avg: null, need: null } : beatQuestHurtPred(fp);
  // 大技の番: 炎の印と、受け止められるかの盾(灰 = まだ・青 = 用意ができている)
  const extra = brace ? <span className={`bw${braceOk ? ' ok' : ''}`} data-beat-quest-brace={braceOk ? 'ok' : ''}><i aria-hidden="true" />{braceOk ? <small>受け止める</small> : <BeatQuestDanPips d={fp.dan} />}</span> : null;
  return <BeatQuestRangeTag data-beat-quest-hurt def flat={bare} plus={bare && braceOk ? <span className="open" data-beat-quest-brace-gain><span>ボスの被ダメージ <strong>+{Math.round(BEAT_QUEST_QUIRKS.brace.open * 100)}%</strong></span><small>次のラウンドの終わりまで</small></span> : null} pred={pred} head={head} dan={fp.dan} extra={extra} label={bare && !braceOk ? '防がずに受ける' : brace ? '大技のダメージ' : '被ダメージ'} bad={!bare && fp.danger && fp.need === null}
    stamp={bare || !fp.danger ? '' : fp.need === null ? '満点でも倒れる' : beatQuestNeedSay(fp.need, '耐える')} onClick={onClick} />;
};

// いまの強化(味方の攻撃アップ・敵の防御ダウンなど)で、何%変わっているか。かかっている物を全部外した時と比べる
const beatQuestDamageBoost = (b, i, tech) => {
  const off = JSON.parse(JSON.stringify(b)), m = off.members[i], hit = (st) => { const l = beatQuestTry(st, 'ally', i, { rate: 1, base: 1, crit: false, critForce: 0, marv: 0, full: false }, tech.id); return l && l.k === 'ally' ? l.v : 0; };
  m.ab = {}; m.xb = {}; m.buffs = []; m.cheer = 0; off.foe.ad = {}; off.foe.xd = {}; off.foe.buffs = []; off.relay = null;
  const bare = hit(off); return bare > 0 ? Math.round((hit(b) / bare - 1) * 100) : 0;
};
// 守りの強化(味方の防御アップ・敵の弱りなど。かばうは別の行に出すので数えない)で、受けるダメージが何%変わっているか
const beatQuestHurtBoost = (b, i) => {
  const off = JSON.parse(JSON.stringify(b)), hit = (st) => { const l = beatQuestTry(st, 'foe', 0, { rate: 0 }, null); return l ? beatQuestHurtOf(l, i) : 0; };
  off.members.forEach((m) => { m.ab = {}; m.xb = {}; m.buffs = []; }); off.foe.ad = {}; off.foe.xd = {}; off.foe.buffs = []; off.foe.stag = 0; off.wall = 0;
  const bare = hit(off); return bare > 0 ? Math.round((hit(b) / bare - 1) * 100) : 0;
};
// ライフの段。戦いの画面と同じライフバーに、受ける分を縞で重ねる(敵 = 赤・味方 = 緑)
const BeatQuestLifeRow = ({ face, name, hp, max, lo, hi, foe = false, children = null }) => {
  const pct = (v) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`, a = Math.min(lo, hi, hp), z = Math.min(Math.max(lo, hi), hp);
  return <div className={`lifebox${foe ? ' foe' : ''}`}>
    <span className="fc">{face}</span>
    <p><small>{name}<i>の残りライフ</i></small><span><b>{hp.toLocaleString()}</b>/{max.toLocaleString()}</span></p>
    <div className="bqv-bar"><i className="cur" style={{ width: pct(hp) }} /><i className="pred lo" style={{ left: pct(hp - a), width: pct(a) }} /><i className="pred" style={{ left: pct(hp - z), width: pct(z - a) }} /></div>
    {children}
  </div>;
};
// 大きい目盛り(攻め・守りで同じ)。ends … 両端に数を出すか(守りで全員に当たる時は、1体ごとの段に出す)
const BeatQuestRateScale = ({ pred, def = false, say, avgText = '', ends = true }) => {
  const step = pred.loRate < 40 ? 20 : 10, ticks = []; for (let r = Math.ceil((pred.loRate + 4) / step) * step; r < 96; r += step) ticks.push(r);
  return <div className="big">
    {pred.avg ? <p className="flag" style={{ '--x': beatQuestRateAt(pred, pred.avg.rate) / 100 }}><small>{pred.avg.all ? 'ほかの技の平均' : def ? '防御の平均' : '平均'} <strong>{pred.avg.rate}%</strong></small>{avgText ? <b>{avgText}</b> : null}</p> : null}
    <BeatQuestDamageBar pred={pred} def={def} say={say} />
    <p className="ticks" aria-hidden="true">{ticks.map((r) => <i key={r} style={{ left: `${beatQuestRateAt(pred, r)}%` }}>{r}</i>)}</p>
    <p className="ends"><span><small>成績 {pred.loRate}%</small>{ends ? <b>{pred.lo.toLocaleString()}</b> : null}</span><span><small>満点</small>{ends ? <b>{pred.hi.toLocaleString()}</b> : null}</span></p>
  </div>;
};
const BeatQuestElRow = ({ from, to, mul }) => <div><dt>属性の相性</dt><dd><BeatQuestEl el={from} s /><i aria-hidden="true">▶</i><BeatQuestEl el={to} s />{mul}</dd></div>;
const beatQuestSigned = (v) => `${v > 0 ? '+' : '−'}${Math.abs(v)}%`;
const BeatQuestDamageSheet = ({ info, b }) => {
  const { t, m, i, pred } = info, hp = Math.max(0, b.foe.hp), num = (v) => v.toLocaleString();
  const el = beatQuestTechElOf(t, m.el || beatQuestElOf(m.sp)), foeEl = b.foe.el || beatQuestElOf(b.foe.sp), mul = Math.round((beatQuestElAtkMul(el, foeEl) - 1) * 100), boost = beatQuestDamageBoost(b, i, t);
  return <div className="bqd-sheet" data-beat-quest-damage-sheet>
    <p className="nm">{t.name}</p>
    <div className="lives"><BeatQuestLifeRow foe face={<img src={beatQuestFaceSrc(b.foe.look || b.foe.sp)} alt="" />} name="敵" hp={hp} max={Math.max(1, b.foe.hpMax)} lo={pred.lo} hi={pred.hi} /></div>
    <p className={`say${pred.need === null ? ' no' : ''}`} data-beat-quest-need>{pred.need === null ? <>通常なら残り <b>{num(hp - pred.hi)}</b></> : pred.need <= 0 ? '必ず倒せる' : pred.need >= 100 ? '満点なら倒せる' : <><b>{pred.need}%</b>以上で倒せる</>}</p>
    <BeatQuestRateScale pred={pred} say="倒せる" avgText={pred.avg ? `約${num(pred.avg.v)}` : ''} />
    <dl>
      {pred.crit ? <div><dt>クリティカル・スーパー</dt><dd><small>最大</small><b>{num(pred.crit)}</b>{pred.need === null && pred.crit >= hp ? <small>倒せる</small> : null}</dd></div> : null}
      {foeEl && el ? <BeatQuestElRow from={el} to={foeEl} mul={<b className={mul > 0 ? 'up' : mul < 0 ? 'down' : ''}>{mul ? `${mul > 0 ? '得意' : '苦手'} ${beatQuestSigned(mul)}` : 'ふつう'}</b>} /> : null}
      <div><dt>いまの強化</dt><dd><b className={boost > 0 ? 'up' : boost < 0 ? 'down' : ''}>{boost ? beatQuestSigned(boost) : 'なし'}</b></dd></div>
    </dl>
  </div>;
};
const BeatQuestHurtSheet = ({ fp, b }) => {
  const pred = beatQuestHurtPred(fp), many = fp.hit.length > 1, foeEl = b.foe.el || beatQuestElOf(b.foe.sp), nameOf = (m) => m.name || beatQuestMonName(m.sp), lead = fp.target === 'all' ? fp.hit[0] : fp.aim, num = (v) => v.toLocaleString();
  const mulOf = (m) => Math.round((beatQuestElTakeMul(foeEl, m.el || beatQuestElOf(m.sp)) - 1) * 100), mul = mulOf(b.members[lead]), boost = Math.min(...fp.hit.map((i) => beatQuestHurtBoost(b, i))), cover = b.armed ? b.members.find((m) => m.hp > 0 && m.ac && m.ac.v > 0 && m.ac.t > 0) : null;
  return <div className={`bqd-sheet def${many ? ' many' : ''}`} data-beat-quest-hurt-sheet>
    <p className="nm">{fp.t.name}{fp.target === 'all' ? <small>全員が受ける</small> : null}</p>
    <div className="lives">{fp.hit.map((i) => { const m = b.members[i], x = fp.inc[i]; return <BeatQuestLifeRow key={i} face={beatQuestWhoFace(m)} name={nameOf(m)} hp={m.hp} max={m.hpMax} lo={x.v} hi={x.lo}>
      {many ? <p className="take"><small>受ける</small><b>{x.lo < x.v ? `${num(x.lo)}〜${num(x.v)}` : num(x.v)}</b>{x.out ? <em className={x.need === null ? 'bad' : ''}>{x.need === null ? '満点でも倒れる' : beatQuestNeedSay(x.need, '耐える')}</em> : null}</p> : null}
    </BeatQuestLifeRow>; })}</div>
    <p className={`say${fp.danger && fp.need === null ? ' bad' : fp.danger ? '' : ' no'}`} data-beat-quest-need>{!fp.danger ? '倒れる心配なし' : fp.need === null ? '満点でも倒れる' : fp.need >= 100 ? '満点なら耐えられる' : <><b>{fp.need}%</b>以上で{many ? '全員' : ''}耐えられる</>}</p>
    <BeatQuestRateScale pred={pred} def say="耐えられる" ends={!many} avgText={pred.avg && !many ? `約${num(pred.avg.v)}` : ''} />
    <dl>
      {cover ? <div><dt>かばう</dt><dd><b>{nameOf(cover)}</b><small>{Math.round(cover.ac.v * 100)}%を代わりに受ける</small></dd></div> : null}
      {!foeEl ? null : many ? <div><dt>属性の相性</dt><dd><BeatQuestEl el={foeEl} s /><i aria-hidden="true">▶</i>{fp.hit.map((i) => { const x = mulOf(b.members[i]); return <React.Fragment key={i}><BeatQuestEl el={b.members[i].el || beatQuestElOf(b.members[i].sp)} s /><b className={x < 0 ? 'up' : x > 0 ? 'down' : ''}>{x ? beatQuestSigned(x) : '0%'}</b></React.Fragment>; })}</dd></div>
        : <BeatQuestElRow from={foeEl} to={b.members[lead].el || beatQuestElOf(b.members[lead].sp)} mul={<b className={mul < 0 ? 'up' : mul > 0 ? 'down' : ''}>{mul ? `${mul < 0 ? '得意' : '苦手'} ${beatQuestSigned(mul)}` : 'ふつう'}</b>} />}
      <div><dt>守りの強化</dt><dd><b className={boost < 0 ? 'up' : boost > 0 ? 'down' : ''}>{boost ? beatQuestSigned(boost) : 'なし'}</b></dd></div>
      {fp.bare > fp.v ? <div><dt>防御しない時</dt><dd>{many ? <small>最大</small> : null}<b>{num(fp.bare)}</b></dd></div> : null}
    </dl>
  </div>;
};
const BEAT_QUEST_DAMAGE_CSS = `
/* 札: 味方や敵の札と同じ、手で描いた木の板。右下の角のめくれと下の影で、押せる形にする */
.bqv-camp .bqd-tag{right:6px;bottom:calc(var(--pb) + 3px);box-sizing:border-box;width:auto;max-width:62cqw;min-width:min(200px,56cqw);min-height:44px;display:grid;grid-template-columns:auto auto;align-items:center;justify-content:space-between;gap:4px 8px;margin:0;padding:5px 11px 7px;border:0;border-radius:0;font-family:inherit;text-align:right;cursor:pointer;pointer-events:auto;
 background:none;border-image:url('images/ui/beat-quest-battle/battle-prediction.png') 24 fill / 12px / 0 stretch;filter:drop-shadow(0 3px 0 #1a100a)}
.bqv-camp .bqd-tag.def{max-width:72cqw;padding-top:9px;border-image-source:url('images/ui/beat-quest-battle/battle-threat.png')}
.bqv-camp .bqd-tag:disabled{cursor:default;opacity:1;color:#fff}
.bqv-camp .bqd-tag:enabled::after{content:'';position:absolute;right:5px;bottom:4px;border:5px solid;border-color:transparent #e8c98a #e8c98a transparent}
.bqv-camp .bqd-tag:enabled:active{transform:translateY(3px);filter:none}
.bqv-camp .bqd-tag:focus-visible{outline:2px solid #ffdf6b;outline-offset:1px}
.bqd-tag .t{display:flex;align-items:center;gap:4px;justify-self:start}.bqd-tag .t>span{display:grid;justify-items:start;gap:3px}.bqv-camp .bqd-tag .t small{line-height:1}
.bqv-camp .bqd-tag .t .bqv-dan{margin:0;height:9px}.bqv-camp .bqd-tag .t .bqv-dan span:not(.on){background:#f3e3bd59}.bqd-tag.def .bqd-bar{margin-top:5px}
.bqv-camp .bqd-tag .t :is(img,canvas){width:26px!important;height:26px!important;flex:none;object-fit:contain}
.bqd-tag .t .all{order:0;margin:0;padding:0;font:900 14px/1 var(--bq-serif);color:#ffd9b0;background:none;border:0;transform:none;box-shadow:none}
.bqd-tag small{display:inline!important;font-size:11px;line-height:1.2;color:#f3e3bd;text-shadow:none}
.bqd-tag b{order:0;font-size:min(var(--pd,26px),calc(54cqw/var(--n)));-webkit-text-stroke-width:4px}
.bqd-tag.def b{color:#ffd0bd}
.bqd-tag .bqd-bar{grid-column:1/-1;margin:0 1px}
.bqd-tag .g{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:16px;padding-right:7px}
.bqd-tag .g:empty{display:none}
.bqd-tag .open{grid-column:1/-1;justify-self:start;display:grid;justify-items:start;gap:1px;padding:0 2px 1px 0;font:800 12px/1.25 'Noto Sans JP',sans-serif;color:#ffe25c;white-space:nowrap}.bqd-tag .open strong{font-size:15px;font-variant-numeric:tabular-nums}.bqv-camp .bqd-tag .open small{font-size:10px;line-height:1.2}
.bqd-tag .g small strong{font-size:14px;color:#fff;font-variant-numeric:tabular-nums}
.bqd-tag .g em{order:0;margin:0 0 0 auto;padding:0;border:0;background:none;box-shadow:none;transform:none;font:900 14px/1.15 'Noto Sans JP',sans-serif;letter-spacing:0;color:#ffe25c;white-space:nowrap}
.bqd-tag.def .g em{color:#a9f0b4}.bqd-tag .g em.bad{color:#ffb0a0}.bqd-tag .g .cr{margin-left:auto}
.bqd-attack{grid-column:1/-1;display:grid;grid-template-columns:auto auto;align-items:end;gap:4px 9px;font:900 min(19px,calc(137px / var(--n)))/1.08 'Noto Sans JP',sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap;color:#ffdf76;text-align:left}
.bqd-attack .bqd-extra{color:#80edff;text-align:right}
.bqv-camp .bqd-tag .bqd-attack small{display:block!important;color:inherit;font-size:11px;line-height:1.2}
.bqd-attack strong{color:inherit;font:inherit;letter-spacing:0}
.bqd-track{grid-column:1/-1;position:relative;height:8px;border:1px solid #20120a;box-shadow:0 0 0 1px #d5b781;background:repeating-linear-gradient(120deg,#74efff 0 4px,#3799c6 4px 7px)}
.bqd-track i{position:absolute;inset:0 auto 0 0;background:#ffda68;border-right:2px solid #231629}
.bqd-track .mean{top:-2px;bottom:-2px;width:3px;background:white;border:0;box-shadow:0 0 0 1px #291c1b;transform:translateX(-50%)}
.bqd-track .hp-mark{top:-4px;bottom:auto;transform:translateX(-50%);background:none;border:5px solid transparent;border-top:8px solid #ff6455;filter:drop-shadow(0 1px 1px #150d08)}
@container bqcamp (max-width:360px) or (max-height:400px){.bqd-attack{font-size:min(16px,calc(115px / var(--n)));gap:3px 6px}}
/* 目盛り: 墨のふちの帯。色の付いた所 = 倒せる(金)・耐えられる(緑) */
.bqd-bar{position:relative;display:block;min-width:60px;height:8px;border:1.5px solid #20120a;background:repeating-linear-gradient(105deg,#6d5236 0 5px,#5c4329 5px 10px);box-shadow:0 0 0 1px #c9a56a}
.bqd-bar i{position:absolute;top:0;bottom:0}
.bqd-bar .zone{right:0;background:linear-gradient(#ffe98a 0 45%,#f2b632 45%);box-shadow:-2px 0 0 #20120a}
.bqd-bar.def .zone{background:linear-gradient(#a5e3a0 0 45%,#5fb36b 45%)}
.bqd-bar .pin{top:-6px;bottom:-4px;width:12px;margin-left:-6px;background:#fff6dc;clip-path:polygon(0 0,100% 0,100% 28%,62% 55%,62% 100%,38% 100%,38% 55%,0 28%);filter:drop-shadow(0 0 1px #20120a) drop-shadow(0 0 1px #20120a)}
/* 窓 */
.bqv-camp .bqd-sheet p{margin:0}
.bqv-camp .bqd-sheet .nm{margin:6px 0 4px;line-height:1.3}.bqd-sheet .nm small{margin-left:8px;font-size:11px;font-weight:700;color:#5b4028}
.bqd-sheet .lives{display:grid;grid-template-columns:minmax(0,1fr);gap:7px}
.bqd-sheet .lifebox{display:grid;grid-template-columns:36px minmax(0,1fr);column-gap:8px;align-items:center}
.bqd-sheet .fc{grid-row:span 3;display:grid;place-items:center}
.bqv-camp .bqd-sheet .fc :is(img,canvas){width:36px!important;height:36px!important;box-sizing:border-box;object-fit:contain;border-radius:50%;border:2px solid #2f7a55;background:#e8dcc0}
.bqv-camp .bqd-sheet .foe .fc img{border-color:#b3261a;background:#54211a}
.bqd-sheet .lifebox>p:not(.take){display:flex;align-items:baseline;justify-content:space-between;gap:6px;line-height:1.2;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.bqd-sheet .lifebox small{font-size:11px;font-weight:700}.bqd-sheet .lifebox small i{font-style:normal}
.bqd-sheet .lifebox p b{font-size:18px;font-weight:900}
.bqd-sheet .foe p b{color:#a02617}
.bqv-camp .bqd-sheet .bqv-bar{position:relative;height:14px;margin:0}
.bqv-camp .bqd-sheet .bqv-bar i{position:absolute;inset-block:2px}
.bqv-camp .bqd-sheet .bqv-bar i.cur{left:0;background:url('images/ui/beat-quest-battle/battle-gauge-hp.png') center/100% 100%}
.bqv-camp .bqd-sheet .foe .bqv-bar i.cur{background-image:url('images/ui/beat-quest-battle/battle-gauge-enemy.png')}
.bqd-sheet .take{display:flex;align-items:baseline;gap:5px;line-height:1.25}.bqv-camp .bqd-sheet .take b{font-size:14px;font-variant-numeric:tabular-nums}
.bqd-sheet .take em{margin-left:auto;font-style:normal;font-size:12px;font-weight:900;color:#1f6b45}.bqd-sheet .take em.bad{color:#a02617}
.bqv-camp .bqd-sheet .say{margin:9px 0 5px;font:900 17px/1.2 'Noto Sans JP',sans-serif;text-align:center;color:#8a4a05}
.bqd-sheet .say b{font:900 27px/1 'Arial Black','Noto Sans JP',sans-serif;font-variant-numeric:tabular-nums}
.bqv-camp .bqd-sheet.def .say{color:#1f6b45}.bqv-camp .bqd-sheet .say.no{color:#5b4028;font-size:15px}.bqd-sheet .say.no b{font-size:21px}.bqv-camp .bqd-sheet .say.bad{color:#a02617}
.bqd-sheet .big{position:relative;padding:0 8px}
.bqd-sheet .big .bqd-bar{height:22px;margin:13px 0 0}
.bqd-sheet .big .bqd-bar small{position:absolute;inset-block:0;display:grid;place-items:center;font:900 12px/1 'Noto Sans JP',sans-serif;color:#4a2606;white-space:nowrap}.bqd-sheet.def .big .bqd-bar small{color:#0f3a20}
.bqd-sheet .big .bqd-bar .pin{top:-12px;bottom:-5px;width:20px;margin-left:-10px;background:#3b2415;filter:none;clip-path:polygon(0 0,100% 0,100% 20%,58% 40%,58% 100%,42% 100%,42% 40%,0 20%)}
.bqd-sheet .flag{--w:132px;width:var(--w);margin-left:clamp(-8px,calc(var(--x)*100% - var(--w)/2),calc(100% - var(--w) + 8px))!important;text-align:center;line-height:1.2;white-space:nowrap}
.bqd-sheet .flag small{font-size:12px;font-weight:700}.bqd-sheet .flag strong{font-size:15px;font-weight:900}
.bqd-sheet .flag b{margin-left:6px;font:900 17px/1.1 'Arial Black','Noto Sans JP',sans-serif;font-variant-numeric:tabular-nums}
.bqd-sheet .ticks{position:relative;height:15px;margin:5px 1.5px 0!important}
.bqd-sheet .ticks i{position:absolute;transform:translateX(-50%);font-size:11px;line-height:15px;font-style:normal;font-weight:700;color:#5b4028;font-variant-numeric:tabular-nums}
.bqd-sheet .ticks i::before{content:'';position:absolute;left:50%;top:-5px;height:4px;border-left:1.5px solid #5b4028}
.bqd-sheet .ends{display:flex;justify-content:space-between;margin:-15px -6px 0!important}
.bqd-sheet .ends span{display:grid;line-height:15px}.bqd-sheet .ends span:last-child{text-align:right}
.bqd-sheet .ends b{font:900 19px/1.2 'Arial Black','Noto Sans JP',sans-serif;font-variant-numeric:tabular-nums}.bqd-sheet .ends small{font-size:11px;font-weight:700;color:#5b4028}
.bqd-sheet dl{margin:7px 0 2px;border-top:1px solid #9f815f80}
.bqd-sheet dl>div{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:27px;border-bottom:1px solid #9f815f80}.bqd-sheet dl>div:last-child{border:0}
.bqd-sheet dt{font-weight:700;color:#5b4028;white-space:nowrap}.bqd-sheet dd{display:flex;align-items:center;gap:5px;margin:0;text-align:right}
.bqd-sheet dd b{font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}.bqd-sheet dd small{font-size:11px;font-weight:700}.bqd-sheet dd i{font-size:9px;font-style:normal;color:#8d6e49}
.bqd-sheet dd .up{color:#1f6b45}.bqd-sheet dd .down{color:#a02617}
@container bqcamp (max-width:359px){.bqd-sheet .ticks i:first-child{display:none}.bqd-sheet.many dd{gap:3px}.bqd-sheet.many dd b{font-size:13px}}
/* 狭い・低い画面: 敵の足に掛けないように、少し小さく */
@container bqcamp (max-height:655px) and (max-aspect-ratio:1/1){.bqv-camp .bqd-tag{right:3px;bottom:4px;padding:3px 9px 5px;--pd:20px;gap:3px 6px;min-width:168px}.bqv-camp .bqd-tag.def{padding-top:8px}.bqd-tag .g em{font-size:12px}}
@container bqcamp (min-aspect-ratio:1/1){.bqv-camp .bqd-tag{right:var(--fr);bottom:4px;max-width:46cqw;padding:3px 11px 5px;--pd:21px;gap:3px 8px}.bqv-camp .bqd-tag.def{max-width:52cqw;padding-top:8px}.bqd-tag .g em{font-size:13px}
 .bqv-camp .bqv-notes-sheet:has(.bqd-sheet){width:min(100%,700px)}.bqd-sheet{display:grid;grid-template-columns:1.1fr 1fr;grid-template-rows:auto auto auto 1fr;column-gap:20px}.bqd-sheet .nm{grid-column:1/-1}.bqd-sheet .lives{grid-column:2;grid-row:2/4;align-content:start}.bqv-camp .bqd-sheet .say{grid-column:1;grid-row:2;margin-top:2px}.bqd-sheet .big{grid-column:1;grid-row:3/5}.bqd-sheet dl{grid-column:2;grid-row:4;margin:6px 0 0}
 .bqd-sheet.many .lives{grid-row:2/6}.bqd-sheet.many .big{grid-row:3}.bqd-sheet.many dl{grid-column:1;grid-row:4}}
/* 技が多くて戦場が縮んだ縦の、敵の番: 札を低くし、敵を札の上に立たせる */
@container bqpf (max-height:210px){.bqp-main:not(.bqp-wide) .foeturn .bqd-tag .open small{display:none!important}.bqp-main:not(.bqp-wide) .bqp-field.foeturn .bqp-foe-art{--fr:32px;--fb:39cqh;--fbb:39cqh;--fh:32cqh;--bh:35cqh}}
/* 横の低い画面: 次の攻撃の札は「顔と、2行(見出し・数)」に畳んで、ダメージの札の下へ隠さない。敵は札の上に立たせる */
@container bqcamp (max-width:700px) and (max-height:380px) and (min-aspect-ratio:1/1){.bqv-camp .bqp-sub .bqp-next{display:grid;grid-template-columns:auto auto;gap:0 4px;padding:4px 9px 3px 5px}.bqv-camp .bqp-sub .bqp-next>:is(img,canvas,.all){grid-row:1/3;align-self:center}.bqv-camp .bqp-sub .bqp-next>div>*,.bqv-camp .bqp-sub .bqp-next strong{grid-column:2;line-height:1.1}
 .bqv-camp .bqp-sub .bqp-next .guard{position:absolute;right:8px;top:3px}.bqv-camp .bqp-sub .bqp-next .guard i{width:11px;height:15px} /* 盾の印は、見出しの行の右の端 */
 .bqp-main .bqp-field{--fb:33cqh;--fbb:33cqh;--fh:41cqh;--bh:45cqh}.bqp-main .bqp-field.foeturn{--fb:38cqh;--fbb:38cqh;--fh:37cqh;--bh:40cqh}
 .bqv-camp .bqd-tag.def{right:4px;max-width:72cqw;--pd:18px}.bqv-camp .bqd-tag.def .t :is(img,canvas){width:22px!important;height:22px!important}}
`;

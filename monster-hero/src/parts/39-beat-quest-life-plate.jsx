// ビートクエスト: 敵の攻撃・回復の場面に出す、味方のライフの札(社長 r1226-258「相手の攻撃で味方のライフ変動が見えない」)。
//   受けた子は大きい札(名前・前→後の数字・受けた数・帯)、ほかの子は小さい札。当たった瞬間に緑が減り、減った分は橙で一瞬残ってから縮む。
//   見た目だけ。減る量・計算・進む順には触れない。動かす時刻は、場面(BeatQuestScene)が渡す
// 札に出す中身: pre … 場面の始め(敵の番に先に回復した時だけ from と違う)/ from … 当たる前 / to … 当たった直後
// その場で計算した味方の変動だけ。WeakMap のキーは使い捨ての行そのもの。
// 予測は別オブジェクト、保存・復帰した古い行は値を推定しない。
const BEAT_QUEST_LIFE_FRAMES = new WeakMap();
const beatQuestRememberLife = (before, after) => {
  const log = after.log[after.log.length - 1];
  if (!log || !['ally', 'ex', 'heal'].includes(log.k)) return;
  const h0 = before.members.map(m => m.hp), h1 = after.members.map(m => m.hp);
  if (h0.some((v,i) => v !== h1[i])) BEAT_QUEST_LIFE_FRAMES.set(log, { h0, h1 });
};
const beatQuestLifeEffect = (last) => last && BEAT_QUEST_LIFE_FRAMES.get(last);
const beatQuestLifeRows = (b, last) => b.members.map((m, i) => {
  const at = (L, d) => (Array.isArray(L) && Number.isFinite(L[i]) ? Math.max(0, Math.min(m.hpMax, L[i])) : d), foe = last.k === 'foe', hurt = foe ? beatQuestHurtOf(last, i) : 0;
  const frame = beatQuestLifeEffect(last) || last;
  const to = at(frame.h1, m.hp), from = foe ? beatQuestHpBefore(last, m, i, hurt) : at(frame.h0, to), pre = foe && !(BEAT_QUEST_CHARGE_SEEN.key && BEAT_QUEST_CHARGE_SEEN.key === beatQuestSceneKey(b)) /* 回復は、戦いの画面で見せ終わっている */ ? at(last.p0, from) : from;
  return { i, m, max: Math.max(1, m.hpMax), pre, from, to, hurt, on: to !== from || (foe && pre < from) };
});
const BeatQuestLifePlates = ({ b, last }) => {
  const R = beatQuestLifeRows(b, last), on = R.filter((r) => r.on), rest = R.filter((r) => !r.on), pct = (v, r) => `${(v / r.max) * 100}%`;
  if (!on.length) return null;
  const one = (r) => {
    const nm = r.m.name || beatQuestMonName(r.m.sp), ch = Array.from(String(nm)).length;
    return <div key={r.i} className={`pl${r.on ? ' on' : ''}${r.to > r.from ? ' up' : ''}`} data-beat-quest-life={r.i} role="img" aria-label={r.on ? `${nm} ライフ ${r.from} から ${r.to}` : `${nm} ライフ ${r.to}`}>
      <BeatQuestFace m={r.m} />
      <div className="bd">
        {r.on ? <p className="nm"><b style={{ '--n': ch }}>{nm}</b>{r.pre < r.from ? <em className="cure">+{r.from - r.pre}</em> : null}<em className="d">{r.to === r.from ? '' : (r.to > r.from ? '+' : '−') + Math.abs(r.to - r.from)}</em></p> : null}
        <p className="v">{r.on ? <s><b>{r.from}</b>→</s> : null}<b className="now">{r.on ? r.pre : r.to}</b><small>/{r.m.hpMax}</small></p>
        <div className="hp"><i className="ghost" style={{ width: pct(r.on ? r.pre : r.to, r) }} /><i className="cur" style={{ width: pct(r.on ? r.pre : r.to, r) }} /></div>
      </div>
    </div>;
  };
  return <div className={`bqh n${on.length}`} data-beat-quest-lifes>{on.length ? <div className="hit">{on.map(one)}</div> : null}{last.k === 'foe' && rest.length ? <div className="rest">{rest.map(one)}</div> : null}</div>;
};
// 場面を出さない時(演出「なし」)の、受けた子の1行ずつ。帯は、減った分を橙で残して見せる
const BeatQuestLifeLines = ({ b, last }) => { const R = last.k === 'foe' || last.k === 'heal' ? beatQuestLifeRows(b, last).filter((r) => r.on) : [], heal = last.k === 'heal'; return R.length ? <div data-beat-quest-life-lines style={{ marginTop: 8, display: 'grid', gap: 6, fontVariantNumeric: 'tabular-nums' }}>{R.map((r) => <div key={r.i} data-beat-quest-life={r.i}>
  <p style={{ margin: 0, display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 13, fontWeight: 800, lineHeight: 1.3 }}><span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.m.name || beatQuestMonName(r.m.sp)}</span><span style={{ marginLeft: 'auto', flex: 'none' }}>{r.from}→<b style={{ fontSize: 16, color: heal ? '#9df5a6' : '#ffb0a4' }}>{r.to}</b></span></p>
  <div style={{ position: 'relative', height: 8, background: '#2b1d12', border: '1px solid #c9a56a' }}><i style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(Math.max(r.from, r.to) / r.max) * 100}%`, background: heal ? '#d6ffd0' : '#ff9a3d' }} /><i style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${(Math.min(r.from, r.to) / r.max) * 100}%`, background: '#34d399' }} /></div>
</div>)}</div> : null; };
// 札を動かす。hit … 当たる時刻・end … 場面が閉じる時刻(ms)・steps … { 席の番号: [[当たりからの時刻, ここまでの割合], …] }(連打・順番に当たる技)。返す物 = 止める関数
const beatQuestLifePlay = (root, b, last, { hit, end, steps = null }) => {
  const box = root && root.querySelector('[data-beat-quest-lifes]'); if (!box) return () => {};
  const timers = [], anims = [], still = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const at = (ms, f) => timers.push(setTimeout(f, Math.max(0, ms))), go = (el, f, o) => { if (el && el.animate) anims.push(el.animate(f, { fill: 'both', ...o })); };
  beatQuestLifeRows(b, last).filter((r) => r.on).forEach((r) => {
    const el = box.querySelector(`[data-beat-quest-life="${r.i}"]`); if (!el) return; const num = el.querySelector('.now'), cur = el.querySelector('.cur'), ghost = el.querySelector('.ghost'), W = (v) => `${(v / r.max) * 100}%`;
    // 数字は、前の値から次の値へ短く数える
    const count = (t, v0, v1, ms) => { const n = still ? 1 : 5; for (let k = 1; k <= n; k++) at(t + (ms * k) / n, () => { num.textContent = String(Math.round(v0 + ((v1 - v0) * k) / n)); }); };
    const rise = (t, v0, v1, ms) => { count(t, v0, v1, ms); at(t, () => { go(cur, [{ width: W(v0) }, { width: W(v1) }], { duration: ms, easing: 'ease-out' }); go(ghost, [{ width: W(v1) }, { width: W(v1) }], { duration: 1 }); }); };
    if (last.k !== 'foe') { at(hit, () => el.classList.add('done')); rise(hit, r.from, r.to, 420); return; }
    if (r.pre < r.from) { at(100, () => el.classList.add('cured')); rise(100, r.pre, r.from, Math.min(320, hit * 0.4)); }
    const L = (steps && steps[r.i] && steps[r.i].length ? steps[r.i] : [[0, 1]]).map(([t, v]) => [hit + t, v]), t0 = L[0][0], tz = L[L.length - 1][0], left = Math.max(200, end - tz - 120), v = (k) => r.from + (r.to - r.from) * k;
    L.forEach(([t, k], i) => { const was = v(i ? L[i - 1][1] : 0), will = i === L.length - 1 ? r.to : v(k); at(t, () => { go(cur, [{ width: W(will) }, { width: W(will) }], { duration: 1 }); if (i === 0) go(ghost, [{ width: W(r.from) }, { width: W(r.from) }], { duration: 1 }); }); count(t, was, will, L.length > 1 ? 30 : 160); });
    at(t0, () => { el.classList.add('done'); if (r.to <= 0) at(tz - t0, () => el.classList.add('dead')); if (!still && r.hurt > 0) go(el, [{ transform: 'none' }, { transform: 'translate(-6px,2px)' }, { transform: 'translate(5px,-1px)' }, { transform: 'translate(-3px,0)' }, { transform: 'none' }], { duration: 260 }); });
    at(tz + Math.min(380, left * 0.4), () => go(ghost, [{ width: W(r.from) }, { width: W(r.to) }], { duration: Math.min(340, left * 0.4), easing: 'ease-in-out' }));
  });
  return () => { timers.forEach(clearTimeout); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* もう終わった動き */ } }); };
};
// EX・合体技・攻撃に付いた回復のあとだけ、同じライフの札で全席を同時に見せる。
// 原画・技名に数字を重ねず、結果待ちは最大760ms。タップでそのまま進める。
const BeatQuestLifeTail = ({ b, last, phases = [], life = true, onDone }) => {
  const big = life || phases.some(x=>x.why!=='round' && x.why!=='extra'), ms = big ? 840 : 440;
  const root = React.useRef(null), finish = React.useRef(onDone), done = React.useRef(false);
  finish.current = onDone;
  const end = () => { if (!done.current) { done.current = true; finish.current(); } };
  React.useLayoutEffect(() => {
    const stop = life ? beatQuestLifePlay(root.current,b,last,{hit:50,end:ms}) : () => {}, timer = setTimeout(end,ms);
    return () => { stop(); clearTimeout(timer); };
  }, []);
  return <div ref={root} className={'mhqs mhqs-heal bqp bqh-tail'+(phases.length?' bqg-on':'')+(life?' bqg-life':'')} data-bq-life-tail={last.k} role="status" aria-label="味方のゲージ変化" onClick={end} style={beatQuestStoryBattleBgStyle(b)}><div className="shake" aria-hidden="true"><i className="field-bg" /></div>{life ? <BeatQuestLifePlates b={b} last={last} /> : null}<BeatQuestGutsBands b={b} phases={phases} ms={ms} big={big} /></div>;
};
const BEAT_QUEST_LIFE_CSS = `
.mhqs.bqp.bqh-tail{animation:none!important;opacity:1!important}
.bqh-tail .shake,.bqh-tail .field-bg{animation:none!important}.bqh-tail .field-bg{filter:brightness(.42)}
.mhqs.bqh-tail.bqg-life.bqg-on .bqh{top:35%;bottom:auto}
.bqg-bands{position:absolute;z-index:6;left:5%;right:5%;top:50%;transform:translateY(-50%);color:#ffe27a;text-shadow:1px 2px 2px #331d06,0 1px 5px #24180b;text-align:center;pointer-events:none}
.bqg-life .bqg-bands{top:71%}.bqg-label{font:800 13px/1.4 var(--bq-serif);color:#fff2c3;margin-bottom:7px}
.bqg-party{display:flex;justify-content:center;align-items:start;gap:8px}
.bqg-mem{min-width:0;flex:1 1 0;max-width:220px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px;align-items:center}
.bqg-mem>span{grid-column:1/-1;font:800 12px/1.15 var(--bq-serif);overflow-wrap:anywhere;color:#fff}
.bqg-amounts{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:center;gap:3px 6px}
.bqg-amounts em{font:900 13px/1.2 BqImpactDigits,Arial,sans-serif;color:#efd7a4}.bqg-amounts small{font:700 10px sans-serif;margin-right:2px}
.bqg-amounts em.active{color:#ffde78}.bqg-bands.big .bqg-amounts em{font-size:18px}
.bqg-line{height:8px;background:#36291b;border:1px solid #95662c;box-shadow:0 1px 2px #241703;overflow:hidden}.bqg-line i{display:block;height:100%;background:#ffcc60 url('images/ui/beat-quest-battle/battle-gauge-guts.png') center/cover}
.bqg-num{font:900 13px/1.2 Arial,sans-serif}
.mhqs.bqp.bqh-tail .bqh .pl .v .now{color:white;text-shadow:0 1px 3px #14131f}

.mhqs.bqh-tail .bqh{inset:50% max(16px,6%) auto;transform:translateY(-50%);display:block}
.mhqs.bqh-tail .bqh .hit{align-items:center;justify-content:center}
.mhqs.bqh-tail .bqh .pl{max-width:240px;color:white;border:0;border-radius:0;background:none;text-shadow:0 1px 4px #050812,1px 0 2px #111}
.mhqs.bqh-tail .bqh .pl em,.mhqs.bqh-tail .bqh .pl :is(.now,s,small){color:#fff}.mhqs.bqh-tail .bqh .pl .d{color:#ffab91}.mhqs.bqh-tail .bqh .pl.up .d{color:#abffbd}
.mhqs.bqp .bqh .nm .d:empty{display:none}

.mhqs .bqh{position:absolute;left:10px;right:10px;top:77cqh;z-index:5;display:grid;gap:6px;pointer-events:none}
.mhqs-heal .bqh{top:auto;bottom:calc(12px + var(--mh-sa-bottom,0px))}
.bqh :is(.hit,.rest){display:flex;gap:6px;min-width:0}
.bqh p{margin:0}
.bqh .pl{flex:1 1 0;min-width:0;display:flex;align-items:center;gap:5px;padding:3px 7px 4px 5px;border:2px solid #8a6a3c;background:#d9c49d;color:#32271d;font-variant-numeric:tabular-nums}
.bqh .rest .pl{background:#c8b38c;border-width:1px;padding-block:2px}
.mhqs.bqp .bqh .pl :is(img,canvas){flex:none;width:30px;height:30px;object-fit:cover;border-radius:8px}
.mhqs.bqp .bqh .rest .pl :is(img,canvas){width:24px;height:24px}
.bqh .bd{flex:1;min-width:0}
.bqh .nm{position:relative;display:flex;align-items:center;gap:4px;height:18px;min-width:0;container-type:inline-size;--r:38px;--f:14px}
.bqh .nm:has(em){padding-inline-end:var(--r)}
.bqh.n1 .hit .nm:has(em){padding-inline-end:0}
.bqh .nm b{flex:0 1 auto;min-width:0;max-height:2.2em;overflow:hidden;word-break:break-all;font:900 clamp(10px,calc((100cqw - var(--r))/var(--n)),var(--f))/1.1 var(--bq-serif);letter-spacing:-.02em}
.bqh .nm em{position:absolute;right:0;top:50%;translate:0 -50%;font:900 15px/1 BqImpactDigits,'Arial Black',sans-serif;opacity:0}
.bqh .nm .d{color:#b3180c}.bqh .up .nm .d,.bqh .nm .cure{color:#146c2e}
.bqh .done .nm .d,.bqh .cured:not(.done) .nm .cure{opacity:1;animation:bqhPop .26s ease-out}
@keyframes bqhPop{0%{scale:1.9}60%{scale:.9}100%{scale:1}}
.bqh .v{display:flex;align-items:baseline;justify-content:flex-start;gap:2px;height:18px;line-height:18px;white-space:nowrap}
.bqh .v .now{font-size:15px;font-weight:900}.bqh .v small{font-size:10px;font-weight:700;color:#58462d}
.bqh .v s{display:none;text-decoration:none;font-size:11px;font-weight:800;color:#58462d}.bqh .v s b{margin-right:1px}
.bqh .done .v s{display:inline}.bqh .done .v small{display:none}
.bqh .done:not(.up) .v .now{color:#b3180c}.bqh .done.up .v .now{color:#146c2e}
.mhqs.bqp .bqh .hp{position:relative;width:100%;height:12px;border:2px solid #4a3218;border-radius:0;background:#2b1d12;overflow:hidden}
.mhqs.bqp .bqh .rest .hp{height:8px;border-width:1px}.bqh .rest .v{height:14px;line-height:14px}.bqh .rest .v .now{font-size:11px}
.mhqs.bqp .bqh .hp i{position:absolute;left:0;top:0;bottom:0;animation:none}
.mhqs.bqp .bqh .hp i.ghost{background:#ff9a3d}.mhqs.bqp .bqh .hp i.cur{background:#34d399}
.bqh :is(.up,.cured:not(.done)) .hp i.ghost{background:#d6ffd0!important}
.bqh .done:not(.up){background:#f6d3b4;border-color:#c0391f}.bqh .done.up{background:#dcefc4;border-color:#3f8a45}
.bqh .dead{background:#8f7f6c;border-color:#4d2018}.mhqs.bqp .bqh .dead :is(img,canvas){opacity:.55}
.bqh.n1 .hit .pl{padding:6px 12px 8px 8px;gap:10px}.mhqs.bqp .bqh.n1 .hit .pl :is(img,canvas){width:50px;height:50px}
.bqh.n1 .hit .bd{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;column-gap:8px}.bqh.n1 .hit .hp{grid-column:1/-1}
.bqh.n1 .hit .nm{height:28px;--r:56px;--f:17px}.bqh.n1 .hit .nm em{position:static;translate:none;margin-left:auto;font-size:22px;flex:none}.bqh.n1 .hit .cured:not(.done) .d,.bqh.n1 .hit .pl:not(.cured) .cure,.bqh.n1 .hit .done .cure{display:none}
.bqh.n1 .hit .v{height:28px;line-height:28px}.bqh.n1 .hit .v .now{font-size:26px}.bqh.n1 .hit .v s{font-size:17px}.bqh.n1 .hit .v small{font-size:13px}.mhqs.bqp .bqh.n1 .hit .hp{height:18px;margin-top:3px}
.mhqs.bqp .party{min-height:30px}
@container (orientation:landscape){
.mhqs .bqh{top:auto;bottom:calc(5px + var(--mh-sa-bottom,0px));left:calc(10px + var(--mh-sa-left,0px));right:calc(10px + var(--mh-sa-right,0px));display:flex}
.bqh .hit{flex:3 1 0}.bqh.n1 .hit{flex:1.5 1 0}.bqh .rest{flex:1 1 0}.bqh.n2 .rest{flex:.8 1 0}
.bqh .pl{padding-block:2px 3px}.mhqs.bqp .bqh .pl :is(img,canvas),.mhqs.bqp .bqh.n1 .hit .pl :is(img,canvas){width:32px;height:32px}
.bqh .hit .bd{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;align-items:center}.bqh .hit .hp{grid-column:1/-1}
.bqh:is(.n2,.n3) .hit .nm:has(em){padding-inline-end:0}.bqh:is(.n2,.n3) .hit .nm em{position:static;translate:none;margin-left:auto;flex:none}.bqh:is(.n2,.n3) .hit .pl:not(.cured) .cure,.bqh:is(.n2,.n3) .hit .done .cure,.bqh:is(.n2,.n3) .hit .cured:not(.done) .d{display:none}.bqh:is(.n2,.n3) .hit .nm{height:20px;--r:46px}.bqh:is(.n2,.n3) .hit .nm b{line-height:1}
.bqh.n1 .hit .pl{padding:2px 10px 3px 6px}.bqh.n1 .hit :is(.nm,.v){height:22px;line-height:22px}.bqh.n1 .hit .v .now{font-size:21px}.bqh.n1 .hit .nm em{font-size:19px}.mhqs.bqp .bqh.n1 .hit .hp{height:13px;margin-top:0}
}
@container (orientation:portrait){
.bqh:is(.n2,.n3) .hit .pl{display:grid;grid-template-columns:auto minmax(0,1fr);gap:3px 6px;padding:6px 7px 8px}
.bqh:is(.n2,.n3) .hit .bd{display:contents}.bqh:is(.n2,.n3) .hit :is(.v,.hp){grid-column:1/-1}
.mhqs.bqp .bqh:is(.n2,.n3) .hit .pl :is(img,canvas){width:36px;height:36px}
.bqh:is(.n2,.n3) .hit .nm{--r:0px;height:38px;display:block}.bqh:is(.n2,.n3) .hit .nm b{display:block}
.bqh:is(.n2,.n3) .hit .nm em{top:auto;bottom:0;right:auto;left:0;translate:none;font-size:17px}
.bqh:is(.n2,.n3) .hit .v{height:24px;line-height:24px}.bqh:is(.n2,.n3) .hit .v .now{font-size:20px}.bqh:is(.n2,.n3) .hit .v s{font-size:12px}
.mhqs.bqp .bqh:is(.n2,.n3) .hit .hp{height:15px}
}
@container (orientation:portrait) and (max-width:350px){.mhqs.bqp .bqh:is(.n2,.n3) .hit .pl :is(img,canvas){width:28px;height:28px}.bqh:is(.n2,.n3) .hit .pl{padding-inline:5px;column-gap:4px}.bqh:is(.n2,.n3) .hit .v{gap:0}.bqh:is(.n2,.n3) .hit .v .now{font-size:16px}.bqh:is(.n2,.n3) .hit .v s{font-size:11px;letter-spacing:-.04em}}
@container (orientation:portrait){.mhqs.bqp .bqp-hurt.heal{bottom:18cqh}.mhqs-foe:not(.bqbout) .bqh{top:auto;bottom:calc(12px + var(--mh-sa-bottom,0px))}.mhqs.bqp:not(.bqbout) .bqp-hurt:not(.heal){bottom:16cqh}}
@container (orientation:portrait) and (max-height:620px){.mhqs.bqp:not(.bqbout) .bqp-hurt:not(.heal){bottom:22cqh}.mhqs.bqp .bqp-hurt.heal{bottom:27cqh;height:38cqh}.mhqs.bqp.mhqs-heal .party .num{top:-62cqh}}
@container (orientation:landscape) and (max-width:640px){.bqh .hit .bd{column-gap:4px}.bqh:is(.n2,.n3) .hit .v s{display:none}.mhqs.bqp .bqh.n3 .hit .pl :is(img,canvas){width:28px;height:28px}}
/* 変動量と前→後は別の行。名前や4桁の数字を、弾んだ数字が覆わない。 */
.bqh .done .nm .d,.bqh .cured:not(.done) .nm .cure{animation-name:bqhBound}
@keyframes bqhBound{0%{transform:translateY(-3px)}65%{transform:translateY(1px)}100%{transform:none}}
@container (orientation:portrait){
.bqh.n1 .hit .bd{grid-template-columns:minmax(0,1fr);row-gap:14px}
.bqh.n1 .hit .nm{display:grid;grid-template-columns:minmax(0,1fr) max-content;height:23px;min-height:23px;align-items:center;gap:8px}
.bqh.n1 .hit .nm b{height:auto;max-height:none;white-space:normal;overflow-wrap:anywhere;font-size:clamp(11px,4cqw,16px)}
.bqh.n1 .hit .nm em{margin:0;line-height:1}.bqh.n1 .hit .v{justify-content:flex-end;height:24px;line-height:24px}
.bqh:is(.n2,.n3) .hit .pl{grid-template-columns:24px minmax(0,1fr);grid-template-rows:auto 24px auto auto;gap:5px 2px;padding:5px 5px 6px}
.bqh:is(.n2,.n3) .hit .nm{display:contents}
.bqh:is(.n2,.n3) .hit .nm b{grid-area:1/1/2/3;display:block;min-height:24px;max-height:none;overflow:visible;font:800 11px/1.1 var(--bq-serif);white-space:normal;overflow-wrap:anywhere;word-break:break-all;align-self:start}
.mhqs.bqp .bqh:is(.n2,.n3) .hit .pl :is(img,canvas){grid-area:2/1;width:23px;height:23px}
.bqh:is(.n2,.n3) .hit .nm em{position:static;translate:none;grid-area:2/2;justify-self:end;align-self:center;font-size:15px}
.bqh:is(.n2,.n3) .hit .v{grid-area:3/1/4/3;font-family:Arial,sans-serif;justify-content:center;height:22px}
.bqh:is(.n2,.n3) .hit .v .now{font-size:16px}.bqh:is(.n2,.n3) .hit .v s{font-size:11px}
.bqh:is(.n2,.n3) .hit .hp{grid-area:4/1/5/3}

}
@media(prefers-reduced-motion:reduce){.bqh .nm em{animation:none!important}}
`;

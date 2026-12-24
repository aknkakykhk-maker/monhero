// ── ビートクエストの EX の画面の部品: 戦いの札のゲージ・撃つ板・合体技の一覧(社長 12/24・r1223-270〜284。止め絵 combo/1-ex-gauge.jpg・4-list-steps.jpg のとおり) ──
// 新しい武器で戦う時(b.armed)だけ出る。計算は 39-beat-quest-ex.jsx・39-beat-quest-combo.jsx、場面は 39-beat-quest-ex-show.jsx
const BEAT_QUEST_EX_MARKS = Object.freeze({ atk: '攻撃↑', take: '守り↑', crit: 'クリ率↑', regen: '回復', gutsRegen: 'ガッツ回復', back: 'おぼろ返し', bolt: '追い打ち', taken: '守り↓', atkDown: '攻撃↓', confuse: 'まどい' });
// 技や敵の番の後に起きた EX の続き(追い打ち・反撃など)を、戦いの記録の文にする
const beatQuestExLogText = (l) => (Array.isArray(l.ex) ? l.ex : []).map((e) => ({ bolt: `・追い打ち ${e.v}`, counter: `・反撃 ${e.v}`, bloomed: `・花が返す ${e.v}`, miss: '・まどって空振り', dodge: '・ひらりとかわした', stage: `・全員のガッツ +${e.v}` })[e.k] || '').join('');

const BEAT_QUEST_EX_CSS = `
.bqx-g{display:flex;align-items:center;gap:6px;width:calc(100% + 8px);min-height:22px;margin:4px -4px 0;padding:0 7px;border:0;background:#22150d;color:#c9b08a;font:900 12px/1 inherit;transform:skewX(-7deg);text-align:left}
.bqx-g em{font-size:15px;font-style:italic;flex:none}.bqx-g .b{flex:1;height:8px;background:#0c0705}.bqx-g .b i{display:block;height:100%;background:#eba323}.bqx-g b{flex:none;font-size:13px;color:#fff1d2;font-variant-numeric:tabular-nums}
button.bqx-g{min-height:44px;margin-top:2px;background:#f2ac26;color:#6d1509;border-bottom:4px solid #8d4a0e;justify-content:space-between}button.bqx-g em{font-size:18px}button.bqx-g b{color:#6d1509;font-size:14px}
button.bqx-g[aria-pressed=true]{background:#ffdf62;outline:2px solid #fff7cf}
.bqp-mem:has(button.bqx-g[aria-pressed=true]){background:#fff6d6;box-shadow:inset 0 0 0 4px #ffe04d}
.bqp-mem:has(.bqx-g) .marks{flex-wrap:nowrap;overflow:hidden}
.bqx-p .row{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:8px;margin:6px 0}
.bqx-p .one{position:relative;display:flex;align-items:center;gap:6px;min-height:76px;padding:0 8px 0 0;background:#2a1a10;border:2px solid #c98b32;overflow:hidden}
.bqx-p .one .pic{align-self:end;flex:none;width:58px;height:72px;overflow:hidden}.bqx-p .one .pic img{width:100%;height:100%;object-fit:contain;object-position:center bottom}
.bqx-p .one div{min-width:0}.bqx-p .one small{display:block;font-size:11px;color:#e2cda5}.bqx-p .one b{display:block;font-size:14px;line-height:1.25;color:#fff6dc;overflow-wrap:anywhere;word-break:auto-phrase}.bqx-p .one i{font-style:normal;font-size:11px;font-weight:900;color:#ffb03a}
.bqx-p .row.n3 .one{flex-direction:column;align-items:stretch;padding:0 6px 5px;gap:0;text-align:center}.bqx-p .row.n3 .pic{align-self:center;height:46px}.bqx-p .row.n3 b{font-size:12px}
.bqx-p .say{margin:4px 0 6px;min-height:20px;text-align:center;font-size:14px;line-height:1.4;font-weight:900;color:#ffe08a;word-break:auto-phrase}
.bqx-p .say.hot{animation:bqxPulse .7s ease-in-out infinite alternate}.bqx-p .say.why{color:#ffb8a6}
.bqx-p .spark{position:absolute;left:50%;top:50%;width:84px;height:84px;margin:-42px;z-index:2;pointer-events:none;background:url('images/ui/beat-quest-fx/crit-rainbow-star.webp') center/contain no-repeat;animation:bqxSpin .5s steps(4) infinite}
.bqx-p .n3~.spark{top:26px;width:60px;height:60px;margin:-30px}.bqx-p .wrap{position:relative}.bqx-p .go{display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px;align-items:stretch}
.bqx-p .go .fire{min-height:54px;border:0;border-bottom:5px solid #8d4a0e;background:#f2ac26;color:#5b1406;font-size:20px;font-weight:900}.bqx-p .go .fire.hot{background:#ffd23f}
@keyframes bqxPulse{to{color:#fff}}@keyframes bqxSpin{to{transform:rotate(90deg) scale(1.12)}}
@container bqcamp (max-height:655px){.bqx-p .one{min-height:52px}.bqx-p .one .pic{height:50px;width:52px}.bqx-p .go .fire{min-height:46px}.bqx-g{min-height:18px;margin-top:2px}}
@media(prefers-reduced-motion:reduce){.bqx-p *{animation:none!important}}`;

const BeatQuestExGauge = ({ m, ready, on, onPick }) => {
  const v = Math.max(0, Math.min(BEAT_QUEST_EX_RULE.max, Math.floor(m.x || 0))), name = m.name || beatQuestMonName(m.sp);
  if (ready && onPick) return <button type="button" className="bqx-g" data-beat-quest-ex-pick aria-pressed={on} aria-label={`${name}の EX を撃つ`} onClick={onPick}><em>EX</em><b>撃つ{on ? ' ✓' : ''}</b></button>;
  return <div className="bqx-g" data-beat-quest-ex-gauge={v} role="img" aria-label={`EX ${v}/${BEAT_QUEST_EX_RULE.max}`}><em>EX</em><span className="b"><i style={{ width: `${v}%` }} /></span><b>{v}</b></div>;
};
// 撃つ板: 選んだ子と EX → まだ編み出していない組なら合図・編み出した組なら名前 → 撃つ
const BeatQuestExPanel = ({ b, list, spark, book, why, onFire, onCancel }) => {
  const hit = beatQuestComboFind(list.map((i) => b.members[i].sp)), known = hit && book && beatQuestComboFound(book, hit.c.id) ? hit.c : null, n = list.length;
  return (
    <div className="bqx-p" data-beat-quest-ex-panel={spark ? 'spark' : known ? 'combo' : 'ex'}>
      <div className="head bqv-noted-head"><div><h3>EXを撃つ</h3></div><small style={{ display: 'block' }}>撃っても、このターンの技は使える</small></div>
      <div className="wrap">
        <div className={`row n${n}`}>{list.map((i) => { const m = b.members[i], X = beatQuestExOf(m.sp); return <div key={i} className="one"><span className="pic"><BeatQuestSceneArt m={m} /></span><div><small>{m.name || beatQuestMonName(m.sp)}{m.xt ? <i> 真EX</i> : null}</small><b>{X.name}</b></div></div>; })}</div>
        {spark ? <i className="spark" aria-hidden="true" /> : null}
      </div>
      {why ? <p className="say why" role="alert">{why}</p> : <p className={`say${spark ? ' hot' : ''}`}>{spark ? `${hit.c.sps.length}体の力が、ひびき合っている…` : known ? `合体技「${known.name}」` : n === 1 ? beatQuestExOf(b.members[list[0]].sp).say : ''}</p>}
      <div className="go"><ChipButton data-beat-quest-ex-cancel onClick={onCancel}>やめる</ChipButton><button type="button" className={`fire${spark ? ' hot' : ''}`} data-beat-quest-ex-fire onClick={onFire}>{n > 1 ? `${n}体で撃つ` : '撃つ'}</button></div>
    </div>
  );
};

// ── 合体技の一覧。まだの技は、その組の子が EX を撃つほど見えてくる(beatQuestComboStep) ──
const BQC_CSS = `
.bqc{position:absolute;inset:0;display:flex;flex-direction:column;background:#cda777 url('images/ui/beat-quest-battle/battle-party-cloth.png') center/cover;color:#2c1a0c;overflow:hidden}
.bqc .tabs{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 12px 0;background:#3a2517}.bqc .tabs button{min-height:44px;border:0;background:#28180e;color:#c9b68c;font-size:16px;font-weight:900}.bqc .tabs button[aria-pressed=true]{background:#ecd7ac;color:#2c1a0c;border-top:4px solid #f5cf3f}.bqc .tabs small{font-size:13px;margin-left:8px}
.bqc .list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:12px 12px calc(16px + var(--mh-sa-bottom,0px));display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:8px;align-content:start}
.bqc article{display:grid;grid-template-columns:38% minmax(0,1fr);min-height:96px;background:#dcc79c;border:1px solid #a78250;position:relative}
.bqc article.on{background:#fff5dd}.bqc article.new{outline:3px solid #f5cf3f;outline-offset:-2px}.bqc article.s0{background:#b7a077;opacity:.8}
.bqc .pic{position:relative;overflow:hidden;background:#8a7650;display:flex;justify-content:center;align-items:flex-end;padding:0;border:0}.bqc .on .pic,.bqc .s5 .pic{background:url('images/ui/beat-quest-battle/battle-bg.png') center 70%/cover}
.bqc .pic img{flex:0 1 58%;min-width:0;height:84%;object-fit:contain;object-position:center bottom;margin:0 -5%}.bqc .pic .dark{filter:brightness(0) opacity(.86)}.bqc .pic .q{align-self:center;font-size:34px;font-weight:900;color:#55452a}
.bqc .pic .see{position:absolute;left:4px;bottom:4px;padding:3px 9px;background:#205b45;color:#fff;font-size:12px;font-weight:900}.bqc .badge{position:absolute;left:0;bottom:0;padding:3px 8px;background:#c22a1d;color:#fff;font-size:12px;font-weight:900}
.bqc .tx{min-width:0;display:flex;flex-direction:column;padding:8px 10px}.bqc .tx b{font-size:16px;line-height:1.3;overflow-wrap:anywhere;word-break:auto-phrase}.bqc .tx p{margin:3px 0 6px;font-size:13px;line-height:1.4;font-weight:700;word-break:auto-phrase}
.bqc .tx .ft{margin-top:auto;display:flex;justify-content:space-between;align-items:end;gap:6px;font-size:11px;font-weight:700;color:#6b4d2a}.bqc .dia{flex:none;font-size:14px;letter-spacing:-1px;color:#c98a1d}.bqc .on .dia{color:#c22a1d}
.bqc .none{padding:24px 16px;font-size:15px;font-weight:700;text-align:center}`;
const BeatQuestComboList = ({ st, onBack }) => {
  const [size, setSize] = React.useState(2), [play, setPlay] = React.useState(null), book = st.combo, first = React.useRef(book.seen).current; // 開いた時の「見た段」を覚えておき、見ている間は印を残す
  React.useEffect(() => { void beatQuestComboSeen(); }, []);
  const rows = BEAT_QUEST_COMBOS.filter((c) => c.sps.length === size).map((c, i) => { const s = beatQuestComboStep(book, c); return { c, i, s, fresh: s > 0 && s < 6 && s > beatQuestComboNum(first, c.id) }; }).sort((x, y) => y.fresh - x.fresh || y.s - x.s || x.i - y.i);
  const got = (n) => { const l = BEAT_QUEST_COMBOS.filter((c) => c.sps.length === n); return `${l.filter((c) => beatQuestComboFound(book, c.id)).length} / ${l.length}`; };
  const see = (c) => { const members = c.sps.map((sp) => st.party.members.find((m) => m.sp === sp) || { sp }), team = c.sps.map((_, i) => i); setPlay({ b: { members, foe: { sp: 'Mocchi', look: 'Golem', hp: 1 } }, log: { k: 'ex', list: team.map((i) => ({ i, name: beatQuestExOf(c.sps[i]).name })), combo: c.id, team, v: c.parts.some((p) => p[0] === 'hit') ? 1 : 0 } }); };
  const dia = (n) => '◆'.repeat(Math.min(5, n)) + '◇'.repeat(Math.max(0, 5 - n));
  return (
    <div data-mh-screen data-beat-quest-gear="combo" data-beat-quest-combo-list className="mhqg"><BeatQuestGearStyle /><style>{BQC_CSS}</style>
      <div className="bqc">
        <div className="mhqg-hd"><ScreenHead title="合体技" onBack={onBack} backLabel="装備へ" compact right={beatQuestGearHeadRight(null)} /></div>
        <div className="tabs">{[2, 3].map((n) => <button key={n} type="button" aria-pressed={size === n} onClick={() => setSize(n)}>{n}体<small>{got(n)}</small></button>)}</div>
        {book.locked ? <p className="none" role="alert">合体技の記録が読めません。記録を守るため、一覧は出していません。</p> : <div className="list" key={size}>
          {rows.map(({ c, s, fresh }) => { const on = s === 6, names = c.sps.map((sp) => beatQuestMonName(sp)).join('×'), show = s >= 3 ? c.sps : s === 2 ? c.sps.slice(0, 1) : [];
            return (
              <article key={c.id} className={`s${s}${on ? ' on' : ''}${fresh ? ' new' : ''}`} data-beat-quest-combo={c.id} data-step={s}>
                {on ? <button type="button" className="pic" aria-label={`${c.name}を見る`} onClick={() => see(c)}>{show.map((sp) => <img key={sp} src={beatQuestMonImg(sp)} alt="" loading="lazy" draggable={false} />)}<span className="see">▶ 見る</span></button>
                  : <div className="pic" aria-hidden="true">{show.length ? show.map((sp) => <img key={sp} className={s >= 5 ? '' : 'dark'} src={beatQuestMonImg(sp)} alt="" loading="lazy" draggable={false} />) : <span className="q">?</span>}{fresh ? <span className="badge">見えてきた</span> : null}</div>}
                <div className="tx"><b>{s >= 4 ? c.name : '? ? ?'}</b><p>{s >= 5 ? beatQuestComboSay(c) : s >= 1 ? c.hint : ''}</p><div className="ft"><span>{on ? names : s === 5 ? `${c.sps.length}体で撃てば、編み出せる` : ''}</span><span className="dia" aria-label={`見えてきた段 ${Math.min(5, s)}/5`}>{dia(s)}</span></div></div>
              </article>
            ); })}
        </div>}
      </div>
      {play ? <BeatQuestExShow b={play.b} log={play.log} demo onDone={() => setPlay(null)} /> : null}
    </div>
  );
};

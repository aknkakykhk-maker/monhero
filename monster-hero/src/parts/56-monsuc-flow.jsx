// ===== モンヒロサクセスの1ターンの送りを軽くする(2026-12-22 社長「自動はいらない」→ 押すまで待つ形の中で、画面をまとめる) =====
// ・トレーニングの結果と「どう声をかける?」を1枚にまとめる(押す回数が1回減る)
// ・ふつうの月の月替わりは、画面を1枚はさまず、メイン画面の上に月の札を重ねる(季節の変わり目・大会のあと・期の終わりの前は、いままでどおり1枚で見せる)
// ・「記録」には動いた数まで残す。保存の形は変えない(run.log の文が詳しくなるだけ)
// 公開の印 RELEASE_FLAGS.monsucTurnFlow(偽)の後ろ。見本を撮るときだけ window.__MSX_FLOW = true
const msxFlowOn = () => (typeof RELEASE_FLAGS !== 'undefined' && (RELEASE_FLAGS.monsucTurnFlow === true || RELEASE_FLAGS.monsucBeta4 === true)) || (typeof window !== 'undefined' && window.__MSX_FLOW === true);
// 背の低い縦画面(320×568など)で1枚にまとめると、結果の絵がつぶれる。そこだけは、いままでどおり2枚に分ける
const msxFlowRoom = () => typeof window === 'undefined' || window.innerWidth > window.innerHeight || window.innerHeight >= 640;
const MSX_FLOW_MS = Object.freeze({ month: 1500 });
const MSX_FLOW_CSS = `
.msx .v-ft.msx-flow-ask{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:stretch;height:auto!important;padding:6px 10px 8px}
.msx .msx-flow-ask p{grid-column:1/-1;margin:0;font-size:13px;font-weight:900;text-align:center;line-height:1.3}
.msx .v-ft.msx-flow-ask button{display:flex;flex-direction:column;align-items:center;justify-content:center;word-break:keep-all;min-height:52px;border-radius:10px;font-size:13px;line-height:1.25;white-space:normal;padding:4px 6px}
.msx .v-ft.msx-flow-ask button small{display:block;font-size:11px;font-weight:700}
.msx .v-ft.msx-flow-ask small b{display:block;font-weight:inherit;white-space:nowrap}.msx .v-ft.msx-flow-ask small i{font-style:normal;margin-right:-.5em}
.msx .v-ft.msx-flow-ask button.n{grid-column:1/-1;min-height:44px}
.msx .msx-flow-month{position:absolute;left:50%;top:10px;z-index:6;pointer-events:none;background:#fff;color:#1e1b4b;border:2px solid #0b0920;border-radius:10px;box-shadow:0 4px 0 #0b0920;padding:2px 20px 4px;font-size:34px;line-height:1.1;font-weight:900;white-space:nowrap;animation:msxFlowMonth 1.5s ease-out both}
.msx .msx-flow-month small{font-size:16px}
.msx.land .v-ft.msx-flow-ask{grid-template-columns:1fr 1fr .7fr;padding:3px 10px 5px;gap:4px 6px}.msx.land .v-ft.msx-flow-ask button{min-height:44px;padding:2px 6px}.msx.land .v-ft.msx-flow-ask button.n{grid-column:auto}.msx.land .v-ft.msx-flow-ask small b{display:inline}.msx.land .v-ft.msx-flow-ask small b+b{margin-left:.8em}
@keyframes msxFlowMonth{0%{transform:translate(-50%,-130%) rotate(-7deg)}16%,72%{transform:translate(-50%,0) rotate(-3deg);opacity:1}100%{transform:translate(-50%,-40%) rotate(-3deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.msx .msx-flow-month{animation:none;transform:translateX(-50%);opacity:1}}
`;
// 結果の画面の下に出す「どう声をかける?」。見通し(甘え度・恐れ度・方針)は、いままでの画面と同じ文
function MsxFlowAsk({ rc, nick, s, onPick }) {
  return <div className="v-ft msx-flow-ask" data-msx-flow-ask><p>{msxNoEmoji(rc.ask.replace('{mon}', nick))}</p>
    {rc.order.map((how) => <button key={how} type="button" className={how === 'praise' ? 'pr' : 'sc'} onClick={() => onPick(how)} data-msx-react-how={how}>{msxNoEmoji(rc[how].t)}<small>{(msxReactPreview(s, how) || (how === 'praise' ? '方針が甘い側へ' : '方針が厳しい側へ')).replace('回で 方針', '回で方針').split('・').map((x) => <b key={x}>{x.endsWith('」') ? <>{x.slice(0, -1)}<i>」</i></> : x}</b>)}</small></button>)}
    <button type="button" className="n" onClick={() => onPick(null)}>なにもしない</button><style>{MSX_FLOW_CSS}</style></div>;
}
// 月替わりを1枚はさまなくてよい月か
const msxFlowQuietTurn = (r0, s, v) => {
  const cal = msxCalendar(s.turn); const prev = msxCalendar(Math.max(1, s.turn - 1));
  if (cal.season !== prev.season || v.period.key === 'final' || v.period.left <= 1 || v.period.at === 1) return false;
  return !(Array.isArray(r0.log) ? r0.log : []).some((x) => x && Number(x.turn) === s.turn - 1 && /: (優勝|負け)$/.test(String(x.t || '')));
};
let msxFlowSeen = ''; // トレーニングの画面から戻ったときに、同じ月の札をもう1度出さない
function MsxFlowMonth({ id, turn }) {
  const [on, setOn] = useState(() => msxFlowSeen !== id);
  useEffect(() => { msxFlowSeen = id; const t = setTimeout(() => setOn(false), MSX_FLOW_MS.month); return () => clearTimeout(t); }, []);
  return on ? <div className="msx-flow-month" role="status" data-msx-flow-month>{msxCalendar(turn).month}<small>月</small><style>{MSX_FLOW_CSS}</style></div> : null;
}
// 「記録」に残す文の数字
const msxFlowSign = (n) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
const msxFlowActText = (o, s0, s1) => {
  const a = Object.entries((o && o.gain) || {}).filter(([, g]) => g).map(([k, g]) => `${MSX_STAT_NAME[k]} ${msxFlowSign(g)}`);
  const hp = Math.round((Number(s1.hp) || 0) - (Number(s0.hp) || 0)); const st = Math.round((Number(s1.stress) || 0) - (Number(s0.stress) || 0));
  if (hp) a.push(`体力 ${msxFlowSign(hp)}`); if (st) a.push(`ストレス ${msxFlowSign(st)}`);
  if (o && o.lvUp) a.push(`トレーニングLv.${o.trainLv}`);
  return a.length ? `(${a.join('・')})` : '';
};
const msxFlowReactText = (how, s0, s1, SUC) => `${how === 'praise' ? 'ほめた' : '叱った'}(${[['甘え度', s1.ama - s0.ama], ['恐れ度', s1.fear - s0.fear], ['忠誠度', SUC.loyalOf(s1) - SUC.loyalOf(s0)]].map(([n, d]) => [n, Math.round(Number(d) || 0)]).filter(([, d]) => d).map(([n, d]) => `${n} ${msxFlowSign(d)}`).join('・') || '変化なし'})`;
const msxFlowEvText = (title, pick, s0, s1) => {
  const gain = Object.fromEntries(MSX_STATS.map((k) => [k, Math.round((s1.stats[k] || 0) - (s0.stats[k] || 0))]));
  return `${title}${pick ? `「${pick}」` : ''}${msxFlowActText({ gain }, s0, s1)}`;
};

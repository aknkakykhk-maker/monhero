// ===== モンヒロサクセスの1ターンの送りを軽くする(2026-12-22 社長の答え: 並びを変えない範囲で・飛ばした中身が見られなくならないように) =====
// ・ふつうの成功の結果、叱る/褒めるを選んだあと、出来事の「つづく」は、読める長さだけ待って自動で次へ(「次へ」を押せばすぐ・場面を押すと止まって待つ)
// ・ふつうの月の月替わりは、画面を1枚はさまず、メイン画面の上に月の札を重ねる(季節の変わり目・大会のあと・期の終わりの前は、いままでどおり1枚で見せる)
// ・飛ばした中身は「記録」に数字まで残す。保存の形は変えない(run.log の文が詳しくなるだけ)
// 公開の印 RELEASE_FLAGS.monsucTurnFlow(偽)の後ろ。見本を撮るときだけ window.__MSX_FLOW = true
const msxFlowOn = () => (typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.monsucTurnFlow === true) || (typeof window !== 'undefined' && window.__MSX_FLOW === true);
const MSX_FLOW_MS = Object.freeze({ result: 3200, react: 2600, tev: 2400, month: 1500 });
const MSX_FLOW_CSS = `
.msx .msx-flow-bar{position:absolute;left:10px;right:10px;bottom:5px;height:4px;border-radius:2px;background:#0000002e;overflow:hidden;pointer-events:none}
.msx .msx-flow-bar i{display:block;height:100%;background:#3b1503;transform-origin:0 50%;animation:msxFlowBar linear both}
.msx .v-ft button.go{position:relative}
.msx .v-ft button.go>.msx-flow-bar{flex:none;padding:0;height:4px;font-size:0;border-radius:2px;background:#0000002e}
.msx .msx-flow-bar[hidden]{display:none!important}
.msx .msx-flow-month{position:absolute;left:50%;top:10px;z-index:6;pointer-events:none;background:#fff;color:#1e1b4b;border:2px solid #0b0920;border-radius:10px;box-shadow:0 4px 0 #0b0920;padding:2px 20px 4px;font-size:34px;line-height:1.1;font-weight:900;white-space:nowrap;animation:msxFlowMonth 1.5s ease-out both}
.msx .msx-flow-month small{font-size:16px}
@keyframes msxFlowBar{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes msxFlowMonth{0%{transform:translate(-50%,-130%) rotate(-7deg)}16%,72%{transform:translate(-50%,0) rotate(-3deg);opacity:1}100%{transform:translate(-50%,-40%) rotate(-3deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.msx .msx-flow-month{animation:none;transform:translateX(-50%);opacity:1}}
`;
// 「次へ」のボタンの中に置く。帯がいっぱいになったら自動で進む。場面・記録の箱を押すと止まり、あとは自分で「次へ」を押す
function MsxFlowAuto({ ms, onGo }) {
  const ref = React.useRef(null); const go = React.useRef(onGo); go.current = onGo;
  const [stop, setStop] = useState(false);
  const off = typeof navigator !== 'undefined' && navigator.webdriver && !(typeof window !== 'undefined' && window.__MSX_FLOW_AUTO); // 止め絵を撮る道具では止めておく(MsxAutoNext と同じ)
  useEffect(() => {
    if (off || stop) return undefined;
    const id = setTimeout(() => go.current(), ms);
    const root = ref.current && ref.current.closest('.msx'); const hit = (e) => { if (e.target.closest && e.target.closest('.v-body')) setStop(true); };
    if (root) root.addEventListener('pointerdown', hit);
    return () => { clearTimeout(id); if (root) root.removeEventListener('pointerdown', hit); };
  }, [stop, off]);
  return <span ref={ref} hidden={off || stop} className="msx-flow-bar" aria-hidden="true" data-msx-flow-auto={off || stop ? 'off' : ms}><i style={{ animationDuration: `${ms}ms` }}/><style>{MSX_FLOW_CSS}</style></span>;
}
// 自動で進めてよい結果: ふつうの成功だけ。Lvアップ・けが・出来事・弟子・声援のある月は、いままでどおり押すまで待つ
const msxFlowPlain = (o) => !!(o && (o.result === 'ok' || (!o.result && (o.kind === 'rest' || o.kind === 'play'))) && !o.lvUp && !o.cond && !o.event && !o.dsc && !o.ax && !o.arrange && !(o.cured || []).length);
// 読める長さ: 文の字数から(1字 0.11秒 + 2.4秒。3.2〜8秒)
const msxFlowReadMs = (lines) => Math.max(3200, Math.min(8000, 2400 + (Array.isArray(lines) ? lines : []).reduce((a, l) => a + String((l && l.t) || '').length, 0) * 110));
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
const msxFlowEvText = (title, pick, s0, s1) => {
  const gain = Object.fromEntries(MSX_STATS.map((k) => [k, Math.round((s1.stats[k] || 0) - (s0.stats[k] || 0))]));
  return `${title}${pick ? `「${pick}」` : ''}${msxFlowActText({ gain }, s0, s1)}`;
};

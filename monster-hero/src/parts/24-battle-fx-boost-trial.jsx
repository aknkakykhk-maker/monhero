// ==================== 技の演出の強化: 実機で新旧を比べる切り替え(デバッグだけ・台帳 r1222-007) ====================
//   公開の印が切のままでも、デバッグ画面で選んだ端末だけ新しい演出を出し、1発ごとの重さを画面の左上に小さく出す。
//   '' = 公開の印に従う(ふつうの人はずっとこれ) / 'new' 新しい / 'old' いま / 'swap' 1発ごとに交互
//   ★切のあいだは数えない・置かない。戦いの計算・進み・保存データ・ランキングには触れない。更新履歴・ヘルプには書かない
const BATTLE_FX_BOOST_TRIAL_KEY = 'mh_battle_fx_boost_trial_v1';
const BATTLE_FX_BOOST_TRIAL = (() => {
  const MODES = ['', 'new', 'old', 'swap'], norm = (v) => (MODES.includes(v) ? v : '');
  let mode = '', shot = 0, rows = { new: [], old: [] };
  try { mode = norm(localStorage.getItem(BATTLE_FX_BOOST_TRIAL_KEY)); } catch (e) {}
  return {
    get mode() { return mode; },
    get rows() { return rows; },
    set(v) { mode = norm(v); shot = 0; try { if (mode) localStorage.setItem(BATTLE_FX_BOOST_TRIAL_KEY, mode); else localStorage.removeItem(BATTLE_FX_BOOST_TRIAL_KEY); } catch (e) {} return mode; },
    clear() { rows = { new: [], old: [] }; },
    // この1発を新しい演出で出すか(1発につき1回だけ呼ぶ)
    next() { if (mode === 'old') return false; if (mode === 'swap') { shot += 1; return shot % 2 === 1; } return true; },
    add(kind, row) { const L = rows[kind]; if (!L || !(row.n > 3)) return; L.push(row); if (L.length > 30) L.shift(); },
    // 直近30発までの平均(最長だけは、いちばん遅いコマ)
    sum(kind) { const L = rows[kind]; if (!L || !L.length) return null; const t = (k) => L.reduce((s, x) => s + x[k], 0), n = t('n'), ms = t('ms'); return { shots: L.length, fps: Math.round(1000 * n / ms), max: Math.round(Math.max(...L.map((x) => x.max))), late: Math.round(1000 * t('late') / n) / 10, work: Math.round(10 * t('work') / n) / 10, sec: Math.round(t('work') / ms * 1000) }; },
  };
})();
// 左上の小さな数の札。押すと 新しい → いま → 交互 と替わる。「消す」で数を最初から
const BattleFxBoostTrialPanel = ({ anim }) => {
  const [, draw] = React.useState(0), mode = BATTLE_FX_BOOST_TRIAL.mode, busy = !!(mode && anim), kind = anim && anim.boost ? 'new' : 'old', ref = React.useRef('old');
  if (busy) ref.current = kind;
  React.useEffect(() => {
    if (!busy) return undefined;
    // work = コマの頭から、その画面を作り終えるまで主スレッドが使った時間。iPhone でも測れる(コマの頭で投げた合図が返るまで)
    const row = { n: 0, ms: 0, max: 0, late: 0, work: 0 }, ch = new MessageChannel(); let raf = 0, last = 0, head = 0;
    ch.port1.onmessage = () => { row.work += performance.now() - head; };
    const tick = (now) => { if (last) { const d = now - last; if (d < 1000) { row.n += 1; row.ms += d; row.max = Math.max(row.max, d); if (d > 25) row.late += 1; } } last = now; head = performance.now(); ch.port2.postMessage(0); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); ch.port1.onmessage = null; ch.port1.close(); BATTLE_FX_BOOST_TRIAL.add(ref.current, row); draw((v) => v + 1); };
  }, [busy]);
  if (!mode) return null;
  const line = (k, name) => { const s = BATTLE_FX_BOOST_TRIAL.sum(k); return <div key={k}>{name} {s ? `${s.shots}発 ${s.fps}コマ 最長${s.max}ms 遅れ${s.late}% 計算${s.work}ms/コマ ${s.sec}ms/秒` : 'まだ'}</div>; };
  const Q = BATTLE_FX_BOOST.quality.level;
  return (
    <div data-boost-trial className="absolute left-1 top-[58px] rounded-lg border border-cyan-300/60 bg-black/80 px-1.5 py-1 text-[9px] font-bold leading-tight text-cyan-100" style={{ zIndex: 6470, maxWidth: 'calc(100% - 8px)' }}>
      {line('old', 'いま')}{line('new', '新')}
      <div className="mt-0.5 flex gap-1">
        <button type="button" className="min-h-[28px] rounded bg-cyan-500 px-2 text-slate-900" onClick={() => { BATTLE_FX_BOOST_TRIAL.set({ new: 'old', old: 'swap', swap: 'new' }[mode] || 'new'); draw((v) => v + 1); }}>{{ new: '新しい', old: 'いま', swap: '交互' }[mode]} ⇄</button>
        <button type="button" className="min-h-[28px] rounded border border-white/40 px-2" onClick={() => { BATTLE_FX_BOOST_TRIAL.clear(); draw((v) => v + 1); }}>消す</button>
        <span className="self-center">{Q === 'lite' ? '弱' : '強'}{BATTLE_FX_BOOST.renderer ? '' : '・描画なし'}</span>
      </div>
    </div>
  );
};

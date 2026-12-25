// ===== モンサクの試合の重さ比べ(デバッグ設定の「確認待ちの試作」だけ・2026-12-23 窓口「最後の判定は iPhone の実機で」) =====
// 同じ試合の記録を、今の演出 → 新しい演出 → 今 → 新 と続けて流し、画面の1コマの間隔だけを数える。結果は端末に残し(mh_monsuc_bout_perf_v1・直近12回)、
// 表 monsuc_bout_perf があれば1回ぶん1行で送る(名前・ブリーダーID・セーブデータは送らない。無ければ送らない。作り方は docs/sql/monsuc-bout-perf/)
// 測り方の手本はモンヒロビートの1コマの重さ(rhythmTouchDiagOf の frame)。試合の計算・育成の保存・公開の印には触らない
const MSX_PERF_KEY = 'mh_monsuc_bout_perf_v1', MSX_PERF_TABLE = 'monsuc_bout_perf', MSX_PERF_ORDER = ['old', 'new', 'old', 'new'], MSX_PERF_LONG = 34;
// 流す試合(もちまる 対 ゴウリキ)。数字は見本用の作り物で、ゲームの計算は使わない。手元の道具(tools/success/bout-fx/bout-log.js)も同じ物を使う
const msxBoutSampleLog = () => {
  const mv = (sp, ids) => ids.map((id) => { const t = ASSISTANT_MASMON_TECHS.species[sp].find((x) => x.id === id), d = t.dist != null ? t.dist : t.d; return { ...t, dist: Array.isArray(d) ? d : [d] }; });
  const L = [], HP = { A: 1150, B: 820 }, G = { A: 62, B: 58 }; let d = 2, r = 1; const row = (o) => L.push({ r, d, ga: G.A, gb: G.B, ...o });
  const tech = (side, move, name, kind, guts, o) => { const f = side === 'A' ? 'B' : 'A'; G[side] = Math.max(0, G[side] - guts); if (o.hit) HP[f] = Math.max(0, HP[f] - o.dmg); row({ ev: 'tech', side, i: 0, ti: 0, move, name, kind, p: o.p, hit: !!o.hit, crit: !!o.crit, guarded: !!o.guarded, dmg: o.dmg || 0, foeHp: HP[f], why: 'pick' }); };
  row({ ev: 'start', aHp: [1150], bHp: [820], aMoves: [mv('Mocchi', ['sk-0402', 'sk-0401', 'sk-0405', 'sk-0404', 'sk-0403', 'sk-0414'])], bMoves: [mv('Golem', ['sk-0294', 'sk-0293', 'sk-0297', 'sk-0292', 'sk-0299'])] }); row({ ev: 'enter', side: 'A', i: 0, name: 'もちまる' }); row({ ev: 'enter', side: 'B', i: 0, name: 'ゴウリキ' });
  d = 1; G.A -= 6; row({ ev: 'move', side: 'A', i: 0, why: 'near', step: -1, to: 1, guts: G.A, cost: 6 });
  tech('A', 'sk-0401', 'もちき', 'pow', 24, { hit: 1, dmg: 128, p: 78 });
  G.A += 12; G.B += 10; tech('B', 'sk-0293', 'でこぴん', 'pow', 19, { hit: 1, dmg: 164, p: 64 });
  r = 2; G.A += 14; tech('A', 'sk-0405', 'ぺろりん', 'wise', 21, { hit: 0, p: 71 });
  G.A += 3; row({ ev: 'guard', side: 'A', i: 0, name: 'ガード', guts: G.A }); G.B += 18; tech('B', 'sk-0297', 'アッパー', 'pow', 30, { hit: 1, guarded: 1, dmg: 41, p: 58 });
  G.B += 16; G.B -= 10; row({ ev: 'blow', side: 'B', i: 0, ti: 0, name: '吹き飛ばし', guts: G.B, cost: 10 }); d = 3; row({ ev: 'move', side: 'A', i: 0, why: 'blown', step: 1, to: 3, guts: G.A, by: 'foe' });
  r = 3; G.A += 9; row({ ev: 'charge', side: 'A', i: 0, guts: G.A }); G.B += 10; G.A -= 6; d = 2; row({ ev: 'move', side: 'B', i: 0, why: 'near', step: -1, to: 2, guts: G.B, cost: 6 });
  G.A += 24; tech('A', 'sk-0404', 'さくら吹雪', 'wise', 26, { hit: 1, dmg: 98, p: 70 });
  G.B += 14; tech('B', 'sk-0292', 'のびーるパンチ', 'pow', 23, { hit: 1, dmg: 132, p: 55 });
  d = 3; row({ ev: 'move', side: 'A', i: 0, why: 'far', step: 1, to: 3, guts: G.A, cost: 6 });
  r = 4; G.A += 32; G.B += 22; tech('A', 'sk-0403', 'モッチ砲', 'wise', 25, { hit: 1, crit: 1, dmg: 226, p: 66 });
  tech('B', 'sk-0299', '大でこぴん', 'pow', 36, { hit: 0, p: 41 });
  r = 5; G.A += 45; tech('A', 'sk-0414', '超モッチ砲', 'wise', 50, { hit: 1, dmg: 368, p: 58 });
  row({ ev: 'ko', side: 'B', i: 0, name: 'ゴウリキ' }); row({ ev: 'end', winner: 'A', reason: 'ko' });
  return L;
};
// 流す試合をえらぶ口。sample = いつもの見本。ほかは、塗る面積の大きい技だけを出す重い試合(えらび方は tools/success/bout-fx/bout-area.js の数)。1技ずつ交代で出し、判定で終わる
const MSX_PERF_MATCHES = [
  { id: 'sample', label: 'もちまる 対 ゴウリキ(いつもの)', A: ['Mocchi', 'もちまる'], B: ['Golem', 'ゴウリキ'] },
  { id: 'pandora', label: 'パンドラ 対 ライガー', A: ['Pandora', 'パンドラ', ['ノヴァコズミックバン', 'カオスファイトクラウド', 'ダブルはり手', 'エクリプスノヴァ', 'カオスビッグバン']], B: ['Tiger', 'ライガー', ['雷撃コンボ', 'ライジングブースト', '落雷共鳴', 'コンビネーション', '終狼咆哮']], dye: ['custom:348:65:100', 'custom:197:65:100', 'custom:48:60:100'] },
  { id: 'kyubi', label: 'キュービ 対 ピクシー', A: ['Kyubi', 'キュービ', ['神光石火', '九重神眼', '天河天翔', 'ゆうわく', '煉獄九尾陣']], B: ['Pixie', 'ピクシー', ['バン', 'ヒールレイド', 'ギガサンダー', 'ビッグバン', 'コズミックバン']] },
  { id: 'illumine', label: 'イルミネ 対 クロミー', A: ['Illumine', 'イルミネ', ['バスターソード', 'ミラージュクロウ', 'ブレードダンス', 'ノクターン', 'レクイエムエンド']], B: ['Kuromy', 'クロミー', ['夢くいウィング', 'バク突進ずつき', '悪夢フィナーレ', '恨み帳メテオ', 'ダークパワー']] },
  { id: 'ark', label: 'アーク 対 スエゾー', A: ['Ark', 'アーク', ['白き誓い切なる願い', '灰よ還りて聖火となれ', '天の慈悲よ示されよ', '熾天の剣よ降り立て', '黎明よ終焉を照らせ']], B: ['Suezo', 'スエゾー', ['かみつき', 'キッス', '食う', 'ベロビンタ', 'ラブインパクト']], dye: ['custom:152:52:100', 'custom:268:46:100', 'custom:28:71:100'] },
  { id: 'ygg', label: 'ユグドラシル 対 モノリス', A: ['Yggdrasil', 'ユグドラシル', ['苺大噴', 'オーロラハック', 'パピヨンバースト', 'エターナルアーク', 'コスモフルーツ']], B: ['Monol', 'モノリス', ['クリムゾンブレイク', '超針ぶっさし', 'ドリルアタック', 'トリオビーム∞', 'オーロラゲート']] },
  { id: 'ghost', label: 'ゴースト 対 スエゾー', A: ['Ghost', 'ゴースト', ['びっくり', 'ドクロビーム', 'RSF', 'Woフォーチュン', '大パンチ']], B: ['Suezo', 'スエゾー', ['なめる', '熱視線', '歌う', 'ラブインパクト', 'しっぽアタック']] },
];
const MSX_PERF_FIVE = ['pandora', 'kyubi', 'illumine', 'ark', 'ygg'], msxPerfMatch = (id) => MSX_PERF_MATCHES.find((m) => m.id === id) || MSX_PERF_MATCHES[0];
const msxPerfLog = (m) => {
  if (!m.A[2]) return msxBoutSampleLog();
  const T = ASSISTANT_MASMON_TECHS.species, pick = ([sp, , names]) => names.map((n) => (T[sp].techs || T[sp]).find((x) => x.name === n)).filter(Boolean).map((t) => ({ ...t, dist: [].concat(t.dist != null ? t.dist : t.d) }));
  const A = pick(m.A), B = pick(m.B), hp = { A: 1200, B: 1400 }, base = { ga: 60, gb: 60 }, L = [{ r: 1, d: 1, ...base, ev: 'start', aHp: [1200], bHp: [1400], aMoves: [A], bMoves: [B] }, { r: 1, d: 1, ...base, ev: 'enter', side: 'A', i: 0, name: m.A[1] }, { r: 1, d: 1, ...base, ev: 'enter', side: 'B', i: 0, name: m.B[1] }];
  for (let k = 0; k < 5; k++) for (const [side, t] of [['A', A[k]], ['B', B[k]]]) { if (!t) continue; const f = side === 'A' ? 'B' : 'A', dmg = k === 4 && side === 'A' ? 100 : 120; hp[f] -= dmg; L.push({ r: k + 1, d: t.dist[0], ...base, ev: 'tech', side, i: 0, ti: 0, move: t.id, name: t.name, kind: t.kind, p: 70, hit: true, crit: false, guarded: false, dmg, foeHp: hp[f], why: 'pick' }); }
  L.push({ r: 5, d: 1, ...base, ev: 'end', winner: 'B', reason: 'judge' }); return L;
};
const msxPerfTeams = (m) => { const mk = ([sp, name], v) => ({ members: [{ species: sp, name, lv: 30, ...(m.dye ? { colors: m.dye } : null), stats: Object.fromEntries(window.ASSISTANT_MASMON_BATTLE.STAT_KEYS.map((k) => [k, v])) }] }); return { A: mk(m.A, 520), B: mk(m.B, 430) }; };
// 流している途中の印。最後まで流れたか「やめる」を押すと消える。残っていれば、途中で落ちたか読み直しになった
const MSX_PERF_MARK = 'mh_monsuc_bout_perf_run_v1', msxPerfMark = (v) => { try { if (v) localStorage.setItem(MSX_PERF_MARK, JSON.stringify(v)); else localStorage.removeItem(MSX_PERF_MARK); } catch (_) { /* 残せない端末では知らせないだけ */ } };
const msxPerfBroken = () => { try { const v = JSON.parse(localStorage.getItem(MSX_PERF_MARK) || 'null'); return v && Number.isFinite(v.turn) && Number.isFinite(v.all) ? v : null; } catch (_) { return null; } };
const msxPerfSum = (g) => { const n = g.length, s = g.reduce((a, b) => a + b, 0), h = g.slice(n >> 1), r2 = (v) => Math.round(v * 100) / 100; return n ? { n, avg: r2(s / n), over: r2(g.filter((v) => v > MSX_PERF_LONG).length / n * 100), late: r2(h.reduce((a, b) => a + b, 0) / h.length), lateOver: r2(h.filter((v) => v > MSX_PERF_LONG).length / h.length * 100), stall: g.filter((v) => v > 50).length, max: Math.round(Math.max(...g)) } : null; };
const msxPerfRead = () => { try { const v = JSON.parse(localStorage.getItem(MSX_PERF_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => x && typeof x === 'object' && Array.isArray(x.runs)) : []; } catch (_) { return []; } };
const msxPerfSend = async (rows) => { try { if (typeof fetch !== 'function' || sbTelemetryLocal()) return false; const res = await fetch(`${SUPABASE_URL}/rest/v1/${MSX_PERF_TABLE}`, { method: 'POST', headers: { ...SB_HEADERS, Prefer: 'return=minimal' }, body: JSON.stringify(rows) }); return res.ok; } catch (_) { return false; } };
const msxPerfScript = (src) => new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = () => ok(true); s.onerror = () => ok(false); document.head.appendChild(s); });
// 流している間だけの画面。1回ごとに作り直し、間に1秒、何も出さない時のコマの間隔(base)も測る
function MsxBoutPerfRun({ plan, onDone, onStop }) {
  const [turn, setTurn] = useState(0), [show, setShow] = useState(false), runs = useRef([]), box = useRef({ on: false, g: [], t0: 0, last: 0, hid: false }), { mode, match } = plan[turn], m = msxPerfMatch(match);
  const watch = useMemo(() => { const log = msxPerfLog(m), t = msxPerfTeams(m); return { r: { log, winner: log[log.length - 1].winner }, teamA: t.A, teamB: t.B }; }, [turn]), info = useMemo(() => ({ title: '重さ比べ', star: 2, venue: 'cup', opp: {} }), []);
  useEffect(() => { // コマの間隔を集める(始めから終わりまで同じ数え方)
    let raf = 0; const b = box.current, f = (t) => { if (b.on) { if (b.last) b.g.push(t - b.last); b.last = t; } raf = requestAnimationFrame(f); }, hide = () => { if (document.hidden) b.hid = true; }; raf = requestAnimationFrame(f); document.addEventListener('visibilitychange', hide); return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); };
  }, []);
  useEffect(() => { msxPerfMark({ turn: turn + 1, all: plan.length, at: Date.now() }); const b = box.current; const prev = window.__MSX_BOUT; Object.assign(b, { on: true, g: [], last: 0, hid: false }); const t = setTimeout(() => { b.base = msxPerfSum(b.g); window.__MSX_BOUT = mode === 'new'; Object.assign(b, { g: [], last: 0, t0: performance.now() }); setShow(true); }, 1000); return () => { clearTimeout(t); b.on = false; window.__MSX_BOUT = prev; }; }, [turn]);
  const end = () => { const b = box.current; if (!b.on) return; b.on = false; let s = 0, i = 0; while (i < b.g.length && s < 2000) s += b.g[i++]; runs.current.push({ mode, match, sec: Math.round((performance.now() - b.t0) / 1000), base: b.base ? b.base.avg : 0, first: msxPerfSum(b.g.slice(0, i)), body: msxPerfSum(b.g.slice(i)), hid: b.hid || undefined }); setShow(false); if (turn + 1 < plan.length) setTimeout(() => setTurn(turn + 1), 60); else onDone(runs.current); };
  return <div className="msx msc" data-msc-root="" data-msx-perf-run={mode} style={{ position: 'fixed', inset: 0, zIndex: 9000, overflow: 'hidden auto', color: '#fff', fontWeight: 700, background: '#1a1530' }}><style>{typeof MSC_CSS === 'string' ? MSC_CSS : ''}</style>
    {show ? <MonsucArena key={turn} s={{ id: 'perf' }} info={info} watch={watch} onEnd={end}/> : <p style={{ padding: '40vh 20px 0', textAlign: 'center' }}>{turn + 1} / {plan.length} の準備中<br/>{m.label}</p>}
    <button type="button" data-msx-perf-stop onClick={onStop} style={{ position: 'fixed', right: 8, bottom: 8, zIndex: 9001, minHeight: 44, padding: '0 14px', borderRadius: 10, background: '#3a2a52', color: '#fff' }}>{turn + 1}/{plan.length} やめる</button>
  </div>;
}
function MsxBoutPerfPanel() {
  const [run, setRun] = useState(null), [match, setMatch] = useState('sample'), [broken, setBroken] = useState(msxPerfBroken), [list, setList] = useState(msxPerfRead), [say, setSay] = useState('');
  const start = async (plan) => { setSay('読み込んでいます'); if (typeof ASSISTANT_MASMON_TECHS === 'undefined') await msxPerfScript('data/assistant-masmon-techs.js'); const e = await ambwLoadEngine(); if (!e || typeof ASSISTANT_MASMON_TECHS === 'undefined') { setSay('読み込めませんでした。つながりを確かめて、もう一度押してください'); return; } setSay(''); msxPerfMark(null); setBroken(null); setRun(plan); };
  const done = async (runs) => { msxPerfMark(null); setRun(null); const row = { at: Date.now(), build: typeof BUILD_DATE === 'string' ? BUILD_DATE : '', runs }, next = [row, ...msxPerfRead()].slice(0, 12); try { localStorage.setItem(MSX_PERF_KEY, JSON.stringify(next)); } catch (_) {} setList(next);
    const ua = String(navigator.userAgent || ''), ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), id = Date.now().toString(36), key = await rhythmPlayLogDeviceKey(), stand = Boolean(navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches));
    const ok = await msxPerfSend(runs.map(({ mode, ...stats }, i) => ({ device_key: key, app_build: row.build.slice(0, 32), platform: ios ? 'ios' : /Android/.test(ua) ? 'android' : 'other', standalone: stand, run_id: id, turn: i + 1, mode, stats: { ...stats, w: window.innerWidth, h: window.innerHeight, dpr: window.devicePixelRatio || 1 }, schema_version: 1 }))); setSay(ok ? '結果を送りました' : '結果はこの端末に残しました(送る先がまだありません)'); };
  const L = list[0], avg = (m, k, p = 'body') => { const v = L.runs.filter((r) => r.mode === m && r[p]).map((r) => r[p][k]); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : '-'; };
  return <section data-msx-perf className="mb-2 rounded-xl border border-lime-400/50 bg-slate-950/60 p-2.5"><b className="block text-[12px] font-black text-white">モンサクの試合の重さ比べ</b>
    {broken && <p data-msx-perf-broken className="mt-1 rounded-lg bg-red-900/60 p-2 text-[11px] font-black text-white">前回は {broken.turn} / {broken.all} 回目の途中で止まりました(落ちたか、読み直しになりました)</p>}
    <p className="mt-1 text-[10px] font-bold leading-relaxed text-slate-300">終わるまで画面にさわらず、ほかのアプリへ移らないでください。</p>
    <button type="button" data-msx-perf-five onClick={() => start(MSX_PERF_FIVE.map((id) => ({ mode: 'new', match: id })))} className="mt-2 min-h-[44px] w-full rounded-xl bg-lime-400 text-[12px] font-black text-slate-900 active:scale-95">重い試合を5回続けて流す(約4分)</button>
    <label className="mt-3 block text-[10px] font-bold text-slate-300">今の演出とくらべる試合<select data-msx-perf-match value={match} onChange={(e) => setMatch(e.target.value)} className="mt-1 block min-h-[44px] w-full rounded-xl border border-lime-400/50 bg-slate-900 px-2 text-[12px] font-bold text-white">{MSX_PERF_MATCHES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
    <button type="button" data-msx-perf-start onClick={() => start(MSX_PERF_ORDER.map((mode) => ({ mode, match })))} className="mt-2 min-h-[44px] w-full rounded-xl border border-lime-400 bg-slate-900 text-[12px] font-black text-lime-200 active:scale-95">今と新を2回ずつ流す(約3分)</button>{say && <p className="mt-1 text-[10px] font-bold text-lime-200">{say}</p>}
    {L && L.runs.length > 0 && L.runs.every((r) => r.mode === 'new') && <table data-msx-perf-table className="mt-2 w-full text-right text-[10px] font-bold text-slate-200"><thead><tr><th className="text-left">5回とも最後まで流れました</th><th>平均(ms)</th><th>50ms超え</th><th>最長(ms)</th></tr></thead><tbody>{L.runs.map((r, i) => <tr key={i}><td className="text-left">{i + 1} {msxPerfMatch(r.match).label}</td><td>{r.body ? r.body.avg : '-'}</td><td>{r.body ? r.body.stall : '-'}</td><td>{r.body ? r.body.max : '-'}</td></tr>)}</tbody></table>}
    {L && L.runs.some((r) => r.mode === 'old') && <table data-msx-perf-table className="mt-2 w-full text-right text-[10px] font-bold text-slate-200"><thead><tr><th className="text-left">{new Date(L.at).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })} {msxPerfMatch(L.runs[0].match).label}</th><th>今</th><th>新</th></tr></thead><tbody>{[['1コマの平均(ms)', 'avg'], ['34msを超えた(%)', 'over'], ['後半の平均(ms)', 'late'], ['50msを超えた(回)', 'stall'], ['最も長い1コマ(ms)', 'max'], ['始まり2秒で最も長い1コマ(ms)', 'max', 'first']].map(([t, k, p]) => <tr key={t}><td className="text-left">{t}</td><td>{avg('old', k, p)}</td><td>{avg('new', k, p)}</td></tr>)}</tbody></table>}
    {L && L.runs.some((r) => r.hid) && <p className="mt-1 text-[10px] font-bold text-amber-200">途中でほかの画面へ移ったので、この回の数字は当てになりません</p>}
    {run && ReactDOM.createPortal(<MsxBoutPerfRun plan={run} onDone={done} onStop={() => { msxPerfMark(null); setRun(null); setSay('途中でやめました'); }}/>, document.body)}
  </section>;
}

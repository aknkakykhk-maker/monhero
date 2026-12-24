// 見本だけ(ゲームには入れない)。本物の部品(ScreenHead・PlateButton・SegSwitch・GameIcon・TapCard)と計算(buildRunBondAwards・quickClearRewards・applyBondXpGain)をページの中から使う
(() => {
  const h = React.createElement, n = (v) => Number(v).toLocaleString();
  const CFG = window.__xpCfg || {}, LOOPS = CFG.loops || 1234, PT = LOOPS * 10, DIFF = 'Normal', one = quickClearRewards(DIFF, 1), psy = clearPsycheReward(DIFF);
  const I = (k) => `images/home-refresh/items/${k}.webp`, F = (k) => `images/monster-icons/face/${k}.png`;
  const mk = (id, face, name, bondXp, slot) => ({ id, face, name, slot, masu: { id, baseId: 'Mocchi', name, bondXp, rebirthCount: 40, levelCap: 400 } });
  const MONS = [mk('a', 'mocchi', 'もちまる', 9.0e5, '勇者'), mk('b', 'suezo', 'スエ', 5.2e5, '供'), mk('c', 'golem', 'ガンタ', 4.1e5, '供'), mk('d', 'tiger', 'シロ', 3.0e5, '供'),
    mk('e', 'ham', 'ハムキチ', 2.0e5, '控え'), mk('f', 'pixie', 'ルル', 1.6e5, '控え'), mk('g', 'naga', 'ナギ', 1.2e5, '控え'), mk('h', 'phoenix', 'ヒノ', 8.0e4, '控え'),
    mk('i', 'zilla', 'ゴン', 3.0e4, '編成外'), mk('j', 'worm', 'ムー', 9.0e3, '編成外'), mk('k', 'undine', 'しずく', 2.0e3, '編成外')];
  const masus = MONS.map((m) => m.masu), roster = MONS.slice(0, 8).map((m) => `masu:${m.id}`);
  const auto = buildRunBondAwards({ gain: one.bondXp * LOOPS, heroMasuId: 'a', participantMasuIds: ['b', 'c', 'd'], monsterRosterIds: roster, masuMons: masus });
  const TOTAL = auto.reduce((s, x) => s + x.gain, 0);
  const FREE = { one: { k: 100 }, many: Object.fromEntries('bcdefghijk'.split('').map((k) => [k, 10])), over: { a: 60, i: 25, k: 15 } };
  const css = `.xp{position:fixed;inset:0;z-index:99990;display:flex;background:var(--mh-bg,#0b1020);color:#fff}
  .xp .hero{position:relative;overflow:hidden;border-radius:16px;border:1px solid rgba(255,255,255,.14);flex:1 1 0;min-height:190px;background-size:cover;background-position:50% 60%}
  .xp .hero .mons{position:absolute;left:0;right:0;bottom:4px;display:flex;justify-content:center;gap:2px}.xp .hero .mons img{width:84px;height:84px;object-fit:contain}
  .xp .num{position:absolute;left:8px;top:8px;background:rgba(8,12,28,.82);border-radius:12px;padding:8px 12px}
  .xp .two{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.xp .side{display:flex;flex-direction:column;gap:8px;min-height:0}
  .xp .rw{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:6px;min-height:36px}
  .xp .list{overflow-y:auto;min-height:0;flex:1}.xp .row{display:grid;grid-template-columns:44px minmax(0,1fr) 44px 48px 44px;align-items:center;gap:4px;min-height:54px;border-top:1px solid rgba(255,255,255,.08)}
  .xp .row.num2{grid-template-columns:44px minmax(0,1fr) 44px 64px 44px}.xp .row.auto{grid-template-columns:44px minmax(0,1fr) auto}.xp .pm{padding:0!important;min-width:44px;font-size:20px!important}
  .xp .c1{display:flex;flex-direction:column}.xp .al{display:flex;flex-direction:column;flex:1;min-height:0}
  @media (orientation:portrait){.xp .goods{flex-direction:column;align-items:flex-start;gap:4px}}
  @media (orientation:landscape){.xp .al{display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:1fr auto;gap:0 12px}.xp .al .list{grid-column:2;grid-row:1/3}.xp .al .c3{grid-column:1;grid-row:2}.xp .tot{flex-direction:column;align-items:flex-start;gap:10px}.xp .rws{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.xp .rws .text-\\[16px\\]{font-size:13px}.xp .two{flex-direction:row}.xp .hero{flex:0 0 42%;min-height:0}.xp .side{flex:1}.xp .mh-screen-head{margin-bottom:6px!important;padding-bottom:2px!important}.xp .rw{min-height:30px}.xp .row{min-height:48px}}`;
  const Shell = ({ title, back, children }) => h('div', { className: 'xp' }, h('style', null, css), h('div', { className: SCREEN_SHELL_CLASS, style: { padding: 12 } }, h(ScreenHead, { title, onBack: () => {}, backLabel: back }), children));
  const TEAM4 = [['Golem', 118, 34, 22], ['Tiger', 92, 70, 20], ['Mocchi', 112, 16, 0], ['Suezo', 94, 86, 0]];
  const Hero = () => h('div', { className: 'hero', style: { backgroundImage: 'url(images/story-bg/bq_op_01_field.jpg)' } },
    h('div', { className: 'num' }, h('div', { className: 'text-[11px] font-bold text-slate-200' }, 'たまった旅'), h('div', { className: 'font-black tabular-nums leading-none', style: { fontSize: 38, color: '#fde047' } }, n(LOOPS), h('span', { style: { fontSize: 16 } }, '周ぶん')), h('div', { className: 'mt-1 text-[13px] font-black' }, `遊んだ時間 ${CFG.time || '3時間'}`)),
    h('div', { className: 'mons' }, TEAM4.map(([k, s, x, y]) => h('img', { key: k, src: `images/monster-body-s/${k}.webp`, alt: '', style: { position: 'absolute', width: s, height: s, left: `calc(${x}% - ${s / 2}px)`, bottom: y } }))));
  const Row = (src, label, val) => h('div', { className: 'rw', key: label }, h(GameIcon, { src: src ? I(src) : F('mocchi'), size: 28 }), h('span', { className: 'text-[13px] font-bold' }, label), h('b', { className: 'text-[16px] font-black tabular-nums' }, `+${n(val)}`));
  // 寄せ方の量は今の報酬方針と同じ関数を通す(プシュケー・ダイヤは2倍で経験値0)
  const Get = ({ pol }) => { const M = BATTLE_MODE_QUICK, x = applyQuickXpPolicy(one.breederXp, M, pol) * LOOPS, b = x ? TOTAL : 0;
    return h(Shell, { title: '受け取り', back: 'ホームへ戻る' }, h('div', { className: 'two' }, h(Hero), h('div', { className: 'side' },
      h('div', { className: 'flex items-center gap-2' }, h(PlateButton, { thin: true, className: 'pm' }, '−'), h('div', { className: 'flex-1 text-center text-[20px] font-black tabular-nums' }, `${n(LOOPS)}周ぶん`), h(PlateButton, { thin: true, className: 'pm' }, '＋'), h(PlateButton, { thin: true }, '全部')),
      h(SegSwitch, { style: { display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))' }, items: [{ id: 'growth', label: '育成' }, { id: 'psyche', label: 'プシュケー' }, { id: 'diamond', label: 'ダイヤ' }], value: pol, onChange: () => {} }),
      h('section', { className: SCREEN_PANEL_CLASS }, h('div', { className: 'rws' }, Row('breederXp', 'ブリーダー経験値', x), Row('diamond_300', 'ダイヤ', applyQuickDiamondPolicy(one.gold, M, pol) * LOOPS), Row(null, '絆経験値(合計)', b), Row('rainbow_psyche', '虹のプシュケー', applyQuickPsychePolicy(psy, M, pol) * LOOPS))),
      h(TapCard, { className: 'mh-panel-flat rounded-xl border border-white/10 bg-black/30', style: { padding: '6px 12px', minHeight: 44 } }, h('div', { className: 'flex items-center justify-between' }, h('span', { className: 'text-[13px] font-bold' }, '難易度'), h('b', { className: 'text-[13px] font-black' }, DIFF))),
      h('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignItems: 'end' } }, h(PlateButton, { thin: true, wide: true }, '前と同じで受け取る'), h(PlateButton, { wide: true }, x ? '絆を分ける ▶' : '受け取る'))))); };
  const gainOf = (m, g) => applyBondXpGain(m.masu, g), used = (m, g) => Math.min(g, Math.max(0, gainOf(m, g).masu.bondXp - m.masu.bondXp));
  // おまかせ: 上限で入らないぶんは、まだ入る子へ同じ量ずつ回す
  const autoPlan = () => { const g = {}; let left = 0; const full = []; auto.forEach((x) => { const m = MONS.find((y) => y.id === x.masuId), u = used(m, x.gain); g[m.id] = u; if (u < x.gain) { left += x.gain - u; full.push(m); } });
    const open = auto.filter((x) => !full.some((m) => m.id === x.masuId)); open.forEach((x) => { g[x.masuId] += Math.floor(left / open.length); }); return { g, left, full, open: open.length }; };
  const Alloc = ({ mode, pct }) => { if (pct) FREE[mode] = pct; const fr = mode !== 'auto', num = mode === 'over', A = autoPlan(), g = {};
    if (!fr) Object.assign(g, A.g); else MONS.forEach((m) => { g[m.id] = Math.floor(TOTAL * (FREE[mode][m.id] || 0) / 100); });
    const cut = fr ? MONS.filter((m) => used(m, g[m.id]) < g[m.id]) : []; cut.forEach((m) => { g[m.id] = used(m, g[m.id]); });
    const rest = fr && cut.length ? TOTAL - MONS.reduce((t, m) => t + g[m.id], 0) : 0;
    const list = fr && pct ? ['a','b','c','d','k','e','f','g','h','i','j'].map((id) => MONS.find((m) => m.id === id)) : fr ? [...MONS].sort((x, y) => (g[y.id] || 0) - (g[x.id] || 0)) : MONS.slice(0, 8);
    const note = !fr ? (A.left ? `${A.full[0].name}は上限。余り ${n(A.left)} をほかの${A.open}体へ` : '') : rest ? `${cut[0].name}は上限。余り ${n(rest)} を分けてください` : '';
    return h(Shell, { title: '絆を分ける', back: '受け取りへ戻る' }, h('div', { className: 'al' }, h('div', { className: 'c1' },
      h(SegSwitch, { style: { display: 'grid', gridTemplateColumns: '1fr 1fr' }, items: [{ id: 'auto', label: 'おまかせ' }, { id: 'free', label: '自由' }], value: fr ? 'free' : 'auto', onChange: () => {} }),
      h('div', { className: 'tot my-2 flex shrink-0 items-end justify-between gap-2' }, h('div', null, h('div', { className: 'text-[11px] font-bold text-slate-300' }, fr ? 'のこり / 合計' : '合計'), h('b', { className: 'text-[16px] font-black tabular-nums whitespace-nowrap' }, fr ? h('span', { style: { color: rest ? '#fde047' : undefined } }, n(rest)) : null, fr ? ` / ${n(TOTAL)}` : n(TOTAL))),
        fr ? h('div', { className: 'flex gap-2' }, h(PlateButton, { thin: true }, '均等'), h(SegSwitch, { items: [{ id: 'p', label: '割合' }, { id: 'n', label: '数' }], value: num ? 'n' : 'p', onChange: () => {} })) : h('span', { className: 'text-[11px] font-bold text-slate-300' }, '勇者 1・供 1/2・控え 1/4')),
      h('div', { className: 'mb-2 text-[13px] font-black', style: { color: '#fde047', minHeight: 20 } }, note)),
      h('div', { className: `list ${SCREEN_PANEL_CLASS}`, style: { paddingTop: 0, paddingBottom: 0 } }, list.map((m) => { const r = gainOf(m, g[m.id] || 0), full = fr ? cut.includes(m) : A.full.includes(m);
        const v = num ? n(g[m.id]) : `${Math.round(g[m.id] / TOTAL * 100)}%`;
        return h('div', { key: m.id, className: `row${fr ? num ? ' num2' : '' : ' auto'}` }, h('img', { src: F(m.face), alt: '', style: { width: 44, height: 44, objectFit: 'contain' } }),
          h('div', { className: 'min-w-0' }, h('div', { className: 'truncate text-[13px] font-black' }, m.name, h('span', { className: 'ml-1 text-[11px] font-bold text-slate-400' }, m.slot)), h('div', { className: 'whitespace-nowrap text-[11px] font-bold tabular-nums' }, `Lv.${r.before.level}`, h('span', { style: { color: r.gainedLevels ? '#fde047' : '#94a3b8' } }, ` → ${r.after.level}`), full ? h('span', { className: 'text-red-400' }, ' 上限') : null)),
          ...(fr ? [h(PlateButton, { key: 1, thin: true, className: 'pm' }, '−'), h('b', { key: 2, className: 'text-center text-[13px] font-black tabular-nums' }, v), h(PlateButton, { key: 3, thin: true, className: 'pm' }, '＋')] : [h('b', { key: 1, className: 'text-[13px] font-black tabular-nums' }, `+${n(g[m.id])}`)])); })),
      h('div', { className: 'c3 mt-2 shrink-0' }, h(PlateButton, { wide: true, disabled: rest > 0 }, '受け取る')))); };
  // 通しの動画用: 割合で分けた時の、子ごとの絆Lv(前 → 後)
  const plan = (pct) => Object.fromEntries(MONS.map((m) => { const r = gainOf(m, Math.floor(TOTAL * (pct[m.id] || 0) / 100)); return [m.id, [r.before.level, r.after.level]]; }));
  window.__xpParts = { Shell, TEAM4, plan, TOTAL, one, psy, LOOPS, PT };
  window.__xp = { render(name, props) { let el = document.getElementById('xp-host'); if (!el) { el = document.createElement('div'); el.id = 'xp-host'; document.body.appendChild(el); this.root = ReactDOM.createRoot(el); } this.root.render(name === 'get' ? h(Get, props) : name === 'alloc' ? h(Alloc, props) : props.node); },
    show(name) { this.hide(); const el = document.createElement('div'); el.id = 'xp-host'; document.body.appendChild(el); const C = Alloc, P = { get: 'growth', psyche: 'psyche', diamond: 'diamond' }[name]; const root = ReactDOM.createRoot(el); this.root = root; root.render(P ? h(Get, { pol: P }) : h(C, { mode: name })); },
    hide() { if (this.root) this.root.unmount(); this.root = null; document.getElementById('xp-host')?.remove(); } };
})();

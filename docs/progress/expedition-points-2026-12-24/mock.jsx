// 見本だけ(ゲームには入れない)。本物の部品(ScreenHead・PlateButton・SegSwitch・ScreenTabs・GameIcon・TapCard)と計算(buildRunBondAwards・quickClearRewards・applyBondXpGain)をページの中から使う
(() => {
  const h = React.createElement, n = (v) => Number(v).toLocaleString();
  const PT = 12340, LOOPS = 1234, DIFF = 'Normal', one = quickClearRewards(DIFF, 1), psy = clearPsycheReward(DIFF);
  const I = (k) => `images/home-refresh/items/${k}.webp`, F = (k) => `images/monster-icons/face/${k}.png`;
  const mk = (id, face, name, bondXp, slot) => ({ id, face, name, slot, masu: { id, baseId: 'Mocchi', name, bondXp, rebirthCount: 40, levelCap: 400 } });
  const MONS = [mk('a', 'mocchi', 'もちまる', 9.0e5, '勇者'), mk('b', 'suezo', 'スエ', 5.2e5, '供'), mk('c', 'golem', 'ガンタ', 4.1e5, '供'), mk('d', 'tiger', 'シロ', 3.0e5, '供'),
    mk('e', 'ham', 'ハムキチ', 2.0e5, '控え'), mk('f', 'pixie', 'ルル', 1.6e5, '控え'), mk('g', 'naga', 'ナギ', 1.2e5, '控え'), mk('h', 'phoenix', 'ヒノ', 8.0e4, '控え'),
    mk('i', 'zilla', 'ゴン', 3.0e4, '編成外'), mk('j', 'worm', 'ムー', 9.0e3, '編成外'), mk('k', 'undine', 'しずく', 2.0e3, '編成外')];
  const masus = MONS.map((m) => m.masu), roster = MONS.slice(0, 8).map((m) => `masu:${m.id}`);
  const auto = buildRunBondAwards({ gain: one.bondXp * LOOPS, heroMasuId: 'a', participantMasuIds: ['b', 'c', 'd'], monsterRosterIds: roster, masuMons: masus });
  const TOTAL = auto.reduce((s, x) => s + x.gain, 0);
  const FREE = { one: { k: 100 }, many: { a: 40, b: 10, i: 20, j: 20, k: 10 } };
  const css = `.xp{position:fixed;inset:0;z-index:99990;display:flex;background:var(--mh-bg,#0b1020);color:#fff}
  .xp .hero{position:relative;overflow:hidden;border-radius:16px;border:1px solid rgba(255,255,255,.14);flex:1 1 0;min-height:190px;background-size:cover;background-position:50% 60%}
  .xp .hero .mons{position:absolute;left:0;right:0;bottom:4px;display:flex;justify-content:center;gap:2px}.xp .hero .mons img{width:84px;height:84px;object-fit:contain}
  .xp .num{position:absolute;left:8px;top:8px;background:rgba(8,12,28,.82);border-radius:12px;padding:8px 12px}
  .xp .two{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.xp .side{display:flex;flex-direction:column;gap:8px;min-height:0}
  .xp .rw{display:grid;grid-template-columns:28px 1fr auto;align-items:center;gap:6px;min-height:36px}
  .xp .list{overflow-y:auto;min-height:0;flex:1}.xp .row{display:grid;grid-template-columns:44px minmax(0,1fr) 44px 48px 44px;align-items:center;gap:4px;min-height:54px;border-top:1px solid rgba(255,255,255,.08)}
  .xp .row.auto{grid-template-columns:44px minmax(0,1fr) auto}.xp .pm{padding:0!important;min-width:44px;font-size:20px!important}
  .xp .c1{display:flex;flex-direction:column}.xp .al{display:flex;flex-direction:column;flex:1;min-height:0}
  @media (orientation:portrait){.xp .goods{flex-direction:column;align-items:flex-start;gap:4px}}
  @media (orientation:landscape){.xp .al{display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:1fr auto;gap:0 12px}.xp .al .list{grid-column:2;grid-row:1/3}.xp .al .c3{grid-column:1;grid-row:2}.xp .tot{flex-direction:column;align-items:flex-start;gap:10px}.xp .rws{display:grid;grid-template-columns:1fr 1fr;gap:0 16px}.xp .rws .text-\\[16px\\]{font-size:13px}.xp .two{flex-direction:row}.xp .hero{flex:0 0 42%;min-height:0}.xp .side{flex:1}.xp .mh-screen-head{margin-bottom:6px!important;padding-bottom:2px!important}.xp .rw{min-height:30px}.xp .row{min-height:48px}}`;
  const Shell = ({ title, back, children }) => h('div', { className: 'xp' }, h('style', null, css), h('div', { className: SCREEN_SHELL_CLASS, style: { padding: 12 } }, h(ScreenHead, { title, onBack: () => {}, backLabel: back }), children));
  const Hero = () => h('div', { className: 'hero', style: { backgroundImage: 'url(images/story-bg/bq_op_01_field.jpg)' } },
    h('div', { className: 'num' }, h('div', { className: 'text-[11px] font-bold text-slate-200' }, 'たまったポイント'), h('div', { className: 'font-black tabular-nums leading-none', style: { fontSize: 38, color: '#fde047' } }, n(PT)), h('div', { className: 'mt-1 text-[13px] font-black' }, `周回 ${n(LOOPS)}回ぶん`)),
    h('div', { className: 'mons' }, ['mocchi', 'suezo', 'golem', 'tiger'].map((k) => h('img', { key: k, src: F(k), alt: '' }))));
  const tabs = (v) => h(ScreenTabs, { items: [{ id: 'get', label: '受け取り' }, { id: 'shop', label: '特別な交換品' }], value: v, onChange: () => {} });
  const Row = (src, label, val) => h('div', { className: 'rw', key: label }, h(GameIcon, { src: src ? I(src) : F('mocchi'), size: 28 }), h('span', { className: 'text-[13px] font-bold' }, label), h('b', { className: 'text-[16px] font-black tabular-nums' }, `+${n(val)}`));
  const Get = () => h(Shell, { title: '遠征', back: 'ホームへ戻る' }, h('div', { className: 'two' }, h(Hero), h('div', { className: 'side' }, tabs('get'),
    h('section', { className: SCREEN_PANEL_CLASS },
      h('div', { className: 'flex items-center gap-2 mb-1' }, h(PlateButton, { thin: true, className: 'pm' }, '−'), h('div', { className: 'flex-1 text-center text-[20px] font-black tabular-nums' }, `${n(LOOPS)}回ぶん`), h(PlateButton, { thin: true, className: 'pm' }, '＋'), h(PlateButton, { thin: true }, 'ぜんぶ')),
      h('div', { className: 'rws' }, Row('breederXp', 'ブリーダー経験値', one.breederXp * LOOPS), Row('diamond_300', 'ダイヤ', one.gold * LOOPS), Row(null, '絆経験値(合計)', TOTAL), Row('rainbow_psyche', '虹のプシュケー', psy * LOOPS))),
    h('div', { className: 'grid grid-cols-2 gap-2' }, [['難易度', DIFF], ['絆の配り方', 'おまかせ']].map(([a, b]) => h(TapCard, { key: a, className: 'mh-panel-flat rounded-xl border border-white/10 bg-black/30', style: { padding: '6px 10px', textAlign: 'left', minHeight: 44 } }, h('div', { className: 'text-[11px] font-bold text-slate-300' }, a), h('div', { className: 'text-[13px] font-black' }, b)))),
    h(PlateButton, { wide: true }, 'まとめて受け取る'))));
  const GOODS = [['skip_ticket_jo', '上級スキップチケット', 300, 5], ['hero_proof_shard', '勇者の証片', 500, 10], ['soul_crystal', '魂の結晶', 2000, 2], ['fruit_rainbow', '虹の果実', 3000, 1]];
  const Shop = () => h(Shell, { title: '遠征', back: 'ホームへ戻る' }, h('div', { className: 'two' }, h(Hero), h('div', { className: 'side' }, tabs('shop'),
    h('div', { className: 'grid grid-cols-2 gap-2' }, GOODS.map(([k, name, pt, left]) => h('section', { key: k, className: SCREEN_PANEL_CLASS, style: { padding: 8 } },
      h('div', { className: 'goods flex items-center gap-2' }, h(GameIcon, { src: I(k), size: 44 }), h('div', { className: 'min-w-0' }, h('div', { className: 'whitespace-nowrap text-[13px] font-black' }, (BREEDER_MARKET_ITEMS.find((x) => x.id === k) || {}).name || name), h('div', { className: 'text-[11px] font-bold text-slate-300' }, `今週あと ${left}個`))),
      h(PlateButton, { thin: true, wide: true, className: 'mt-2' }, `${n(pt)}ポイント`)))),
    h('p', { className: 'text-[11px] font-bold text-slate-300' }, '月曜の朝4時に入れ替わります'))));
  const Alloc = ({ mode }) => { const free = FREE[mode], fr = !!free;
    const list = fr ? [...MONS].sort((x, y) => (free[y.id] || 0) - (free[x.id] || 0)) : MONS.slice(0, 8);
    return h(Shell, { title: '絆の配り方', back: '遠征へ戻る' }, h('div', { className: 'al' }, h('div', { className: 'c1' }, h(SegSwitch, { items: [{ id: 'auto', label: 'おまかせ' }, { id: 'free', label: '自由' }], value: fr ? 'free' : 'auto', onChange: () => {} }),
      h('div', { className: 'tot my-2 flex shrink-0 items-end justify-between gap-2' }, h('div', null, h('div', { className: 'text-[11px] font-bold text-slate-300' }, '配る絆経験値'), h('b', { className: 'text-[20px] font-black tabular-nums' }, n(TOTAL))),
        fr ? h('div', { className: 'flex gap-2' }, h(PlateButton, { thin: true }, '1体に集中'), h(PlateButton, { thin: true }, '同じ量ずつ')) : h('span', { className: 'text-[11px] font-bold text-slate-300' }, '勇者 1・供 1/2・控え 1/4'))),
      h('div', { className: `list ${SCREEN_PANEL_CLASS}`, style: { paddingTop: 0, paddingBottom: 0 } }, list.map((m) => { const g = fr ? Math.floor(TOTAL * (free[m.id] || 0) / 100) : (auto.find((x) => x.masuId === m.id) || {}).gain || 0, r = applyBondXpGain(m.masu, g);
        return h('div', { key: m.id, className: `row${fr ? '' : ' auto'}` }, h('img', { src: F(m.face), alt: '', style: { width: 44, height: 44, objectFit: 'contain' } }),
          h('div', { className: 'min-w-0' }, h('div', { className: 'whitespace-nowrap text-[13px] font-black' }, m.name, h('span', { className: 'ml-1 text-[11px] font-bold text-slate-400' }, m.slot)), h('div', { className: 'whitespace-nowrap text-[11px] font-bold tabular-nums' }, `Lv.${r.before.level}`, h('span', { style: { color: r.gainedLevels ? '#fde047' : '#94a3b8' } }, ` → ${r.after.level}`))),
          ...(fr ? [h(PlateButton, { key: 1, thin: true, className: 'pm' }, '−'), h('b', { key: 2, className: 'text-center text-[13px] font-black tabular-nums' }, `${free[m.id] || 0}%`), h(PlateButton, { key: 3, thin: true, className: 'pm' }, '＋')] : [h('b', { key: 1, className: 'text-[13px] font-black tabular-nums' }, `+${n(g)}`)])); })),
      h('div', { className: 'c3 mt-2 shrink-0' }, h(PlateButton, { wide: true }, fr ? 'この配り方にする(残り 0%)' : 'この配り方にする')))); };
  window.__xp = { show(name) { this.hide(); const el = document.createElement('div'); el.id = 'xp-host'; document.body.appendChild(el); const C = { get: Get, shop: Shop, auto: Alloc, one: Alloc, many: Alloc }[name]; const root = ReactDOM.createRoot(el); this.root = root; root.render(h(C, { mode: name })); },
    hide() { if (this.root) this.root.unmount(); this.root = null; document.getElementById('xp-host')?.remove(); } };
})();

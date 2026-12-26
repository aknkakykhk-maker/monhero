// 演奏を通さずに、技の場面だけを撮る(結果は、よく叩けた時の成績で渡す)
//   node scene.js <名前> <話> ally <だれ 0-2> <技の名前|武器>     武器 … メインに持たせた武器の技
//   node scene.js <名前> <話> foe 0 <技の名前>                   敵の技
//   node scene.js <名前> <話> intro                              ボスの登場(3秒)
const { start, film, battle } = require('./bq'); const [name, ep, side, who = '0', tech = ''] = process.argv.slice(2);
(async () => { const s = await start({ done: Math.max(3, ep - 1) });
  if (side === 'intro') { const p = battle(s, { ep: +ep, hp: 9000, wait: 0, before: () => s.freeze() }).catch((e) => e); for (let i = 0; i < 400 && !(await s.js(() => !!document.querySelector('[data-beat-quest-boss-intro]'))); i++) { await s.step(4); await new Promise((r) => setTimeout(r, 50)); } /* 登場の頭から撮る */ await film(s, name, 3.4); await p; }
  else { await battle(s, { ep: +ep, ally: side === 'ally', hp: 9000, ...(side === 'foe' ? { foeTech: tech } : tech === '武器' ? {} : { techs: { [who]: [tech] } }), wait: 4200 });
    const id = side === 'foe' ? null : await s.js(([w, t]) => { const b = BEAT_QUEST_STORE.get().battle, m = b.members[w]; return m.techs.find((x) => (t === '武器' ? /^w[qa]:/.test(x) : (beatQuestTechById(m.sp, x, m) || {}).name === t)); }, [+who, tech]); if (side === 'ally' && !id) throw new Error('技が無い');
    await s.js((w) => BEAT_QUEST_STORE.update((st) => ({ battle: { ...st.battle, queue: [...st.battle.queue].sort((p, q) => (q.who === 'ally' && q.i === w) - (p.who === 'ally' && p.i === w)) } })), side === 'ally' ? +who : -1); await s.wait(1500); await s.freeze();
    await s.js(([id, perfect]) => { void beatQuestTurnDone(perfect ? { judgments: { MARVELOUS: 40 }, fullCombo: true, cleared: true, precise: 40 } : { judgments: { MARVELOUS: 38, GREAT: 2 }, fullCombo: true, cleared: true, precise: 30 }, { turn: true, techId: id }); }, [id, !!process.env.PERFECT]);
    const on = () => s.js(() => !!document.querySelector('[data-beat-quest-scene],.bqbout')); for (let i = 0; i < 90 && !(await on()); i++) { await s.step(16); await new Promise((r) => setTimeout(r, 60)); }
    let off = 0; await film(s, name, Number(process.env.SEC || 9), { stop: async () => { off = (await on()) ? 0 : off + 1; return off > 20; } }); }
  console.log(name, s.pageErrors); await s.close(); process.exit(0); })().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });

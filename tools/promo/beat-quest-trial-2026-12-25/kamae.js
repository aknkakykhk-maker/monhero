// 技が出る前の、相棒と敵が向かい合って待つ所(戦いの画面の「場」)だけを撮る: node kamae.js <名前> <話> <だれ 0-2> <技の名前> [秒]
//   命令の並び・体力・名札は出さない(演奏の画面の数字と食い違って見えないように)。絵・立つ場所・呼吸の動きはゲームのまま
const { start, film, battle } = require('./bq'); const [name, ep, who = '0', tech = '', sec = '3'] = process.argv.slice(2);
(async () => { const s = await start({ done: Math.max(3, ep - 1) }); await battle(s, { ep: +ep, ally: true, hp: 9000, ...(tech ? { techs: { [who]: [tech] } } : {}), wait: 1500 });
  await s.js((w) => BEAT_QUEST_STORE.update((st) => ({ battle: { ...st.battle, queue: [...st.battle.queue].sort((p, q) => (q.who === 'ally' && q.i === w) - (p.who === 'ally' && p.i === w)) } })), +who); await s.wait(3500);
  await s.shot(name + '-0'); console.log(JSON.stringify(await s.js(() => { const f = document.querySelector('.bqp-field') || document.querySelector('.bqv-field'); const q = (e) => { const r = e.getBoundingClientRect(); return [e.tagName, String(e.className.baseVal ?? e.className).slice(0, 40), Object.keys(e.dataset).join(','), [r.x, r.y, r.width, r.height].map(Math.round).join(' ')]; }; return [q(f), ...[...f.querySelectorAll('*')].filter((e) => e.children.length < 6 || e.parentElement === f).map(q).slice(0, 90)]; }), null, 0).replace(/\],\[/g, '],\n['));
  if (process.env.HIDE) { await s.hide(process.env.HIDE); await film(s, name, +sec); }
  console.log(name, s.pageErrors); await s.close(); process.exit(0); })().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });

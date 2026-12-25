// 技が出る前の、相棒と敵が向かい合って待つ所(戦いの画面の「場」)だけを撮る: node kamae.js <名前> <話> <だれ 0-2|防御> <技の名前> [秒]
//   だれに「防御」と書くと、敵の番の画面(狙われている子が前に出る)。XS=88,100,100 … 3体の EX ゲージ
//   命令の並び・体力・名札は出さない(演奏の画面の数字と食い違って見えないように)。絵・立つ場所・呼吸の動きはゲームのまま
const { start, film, battle } = require('./bq'); const HIDE = require('./kesu'); const [name, ep, who = '0', t0 = '', sec = '3'] = process.argv.slice(2), tech = t0 === '-' ? '' : t0;
const guard = who === '防御';
(async () => { const s = await start({ done: Math.max(3, ep - 1) }); await battle(s, { ep: +ep, ally: !guard, hp: 9000, ...(tech && !guard ? { techs: { [who]: [tech] } } : {}), wait: 1500 });
  if (process.env.XS) await s.js((x) => BEAT_QUEST_STORE.update((st) => ({ battle: { ...st.battle, members: st.battle.members.map((m, i) => ({ ...m, x: x[i] })) } })), process.env.XS.split(',').map(Number));
  await s.js((w) => BEAT_QUEST_STORE.update((st) => ({ battle: { ...st.battle, queue: [...st.battle.queue].sort((p, q) => (q.who === 'ally' && q.i === w) - (p.who === 'ally' && p.i === w)) } })), guard ? -1 : +who); await s.wait(3500);
  await s.shot(name + '-0'); if (process.env.TREE) console.log(JSON.stringify(await s.js(() => { const f = document.querySelector('.bqp-field') || document.querySelector('.bqv-field'); const q = (e) => { const r = e.getBoundingClientRect(); return [e.tagName, String(e.className.baseVal ?? e.className).slice(0, 40), Object.keys(e.dataset).join(','), [r.x, r.y, r.width, r.height].map(Math.round).join(' ')]; }; return [q(f), ...[...f.querySelectorAll('*')].filter((e) => e.children.length < 6 || e.parentElement === f).map(q).slice(0, 90)]; }), null, 0).replace(/\],\[/g, '],\n['));
  if (HIDE) { await s.hide(HIDE); await film(s, name, +sec); }
  console.log(name, s.pageErrors); await s.close(); process.exit(0); })().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });

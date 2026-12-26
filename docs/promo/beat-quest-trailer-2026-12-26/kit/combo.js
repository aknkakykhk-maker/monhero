// 合体技を撮る: node combo.js d01|d02|d05|t01 [again]   again … 掛け合いを短くした2回目の版
const { start, film, battle } = require('./bq'); const fs = require('fs'), path = require('path');
const [id, again] = process.argv.slice(2), SPS = { d01: ['Mocchi', 'Tiger'], d02: ['Mocchi', 'Suezo'], d05: ['Tiger', 'Suezo'], t01: ['Mocchi', 'Tiger', 'Suezo'] }[id];
const all = [...SPS, ...['Mocchi', 'Tiger', 'Suezo'].filter((x) => !SPS.includes(x))];
(async () => {
  const s = await start({ done: 3, more: { mh_beat_quest_party_v2: { members: all.map((sp) => ({ sp, exp: 900 })) }, ...(again ? { mh_beat_quest_combo_v1: { v: 1, ex: {}, found: [id], seen: {} } } : {}) } });
  await battle(s, { ep: Number(process.env.EP || 4), x: 100, hp: 9000 }); await s.shot('0-ready-' + id); console.log(await s.js(() => JSON.stringify([BEAT_QUEST_STORE.get().battle.queue, BEAT_QUEST_STORE.get().battle.members.map((m) => [m.sp, m.x])]))); await s.page.waitForSelector('[data-beat-quest-ex-pick]', { timeout: 9000 });
  // 押すボタン「飛ばす」だけを隠す
  await s.js(() => { const f = () => { for (const b of document.querySelectorAll('[data-beat-quest-ex-show] button,.bqe button')) if (/^飛ばす$/.test((b.innerText || '').trim())) b.style.visibility = 'hidden'; }; new MutationObserver(f).observe(document.body, { childList: true, subtree: true }); });
  for (let i = 0; i < SPS.length; i++) { await s.js((i) => document.querySelectorAll('[data-beat-quest-mem]')[i].querySelector('[data-beat-quest-ex-pick]').click(), i); await s.wait(150); }
  await s.wait(500); await s.shot('0-panel-' + id); await s.freeze(); if (!(await s.click('[data-beat-quest-ex-fire]'))) throw new Error('撃てない');
  const kind = () => s.js(() => (document.querySelector('[data-beat-quest-ex-show]') || { dataset: { beatQuestExShow: '' } }).dataset.beatQuestExShow);
  for (let i = 0; i < 80 && (await kind()).replace('load', '') === ''; i++) { await s.step(16); await new Promise((r) => setTimeout(r, 100)); }
  const kinds = []; let held = 0;
  await film(s, `gattai-${id}${again ? '-again' : ''}`, 40, { stop: async (_, t) => { const k = await kind(); if (!kinds.length || kinds[kinds.length - 1][0] !== k) kinds.push([k, +t.toFixed(2)]); if (k === 'found') { held++; if (held === 90) await s.click('.bqe'); } return !k; } });
  fs.writeFileSync(path.join(process.env.OUT, `gattai-${id}${again ? '-again' : ''}.kinds.json`), JSON.stringify(kinds)); console.log(JSON.stringify(kinds), s.pageErrors); await s.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 700)); process.exit(1); });

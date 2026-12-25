// 体験版(第1章の全部の戦い・クエストバトル・修行の場)で鳴る演奏の曲を、ゲームの計算で全部出す
const { start } = require('./bq'); (async () => { const s = await start({ done: 9 }); await s.click('[data-rhythm-hub-story]'); await s.wait(1500);
 console.log(JSON.stringify(await s.js(() => { const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }, name = (id) => (RHYTHM_SONGS.find((x) => x.songId === id) || {}).displayName || (BEAT_QUEST_SONG_GRID[id] || {}).name || id, out = {};
  const add = (id, w) => { (out[`${id}|${name(id)}`] = out[`${id}|${name(id)}`] || new Set()).add(w); };
  for (let ep = 1; ep <= 10; ep++) for (let seed = 1; seed <= 200; seed++) { const p = beatQuestRunPlan({ party, boss: beatQuestStoryBossOf(ep), seed }); for (let i = 0; i < 6; i++) { const f = p.at(i); if (f) add(f.songId, `${ep}話${f.kind === 'boss' ? 'ボス' : ''}`); } }
  const five = ['monster_hero', 'emerald_rush', 'glass_crown', 'rebellion', 'rebellion_short', 'kiki_issen'].map((id) => [id, name(id), !!BEAT_QUEST_SONG_GRID[id], BEAT_QUEST_MINION_SONGS.includes(id)]);
  return [Object.entries(out).map(([k, v]) => [k, [...v].join('・')]), five]; }), null, 1)); await s.close(); process.exit(0); })().catch((e) => { console.log('ERR', e.stack.slice(0, 500)); process.exit(1); });

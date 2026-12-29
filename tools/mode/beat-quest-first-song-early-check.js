#!/usr/bin/env node
// ビートクエスト: 話の最初の演奏の曲を、お話を読んでいる間に先に取り寄せるか(2026-12-27 通し点検 N26。遅い回線で、最初の演奏が25秒待って「曲を再生できませんでした」になった)。
//   node tools/mode/beat-quest-first-song-early-check.js [--size 390x844]      (先に node tools/build.js)
//   ① お話の間に、番の曲の「使う所」が1つだけ手元に届く(曲を丸ごとは取らない) ② そこで電波が切れても、最初の演奏は窓を出さずに始まる ③ 鳴るのは先に読んだ曲
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, has, click, begin, until, ATK }) => {
  let net = true; const got = [];
  await page.route((u) => /\/bgm-[^/]*\.mp3$/i.test(u.pathname), (r) => { if (!net) return r.abort('internetdisconnected'); if (r.request().headers().range) got.push(decodeURIComponent(new URL(r.request().url()).pathname.split('/').pop())); return r.fallback(); });
  // 第5話を、まだ始めていない形から始める(始まりのお話が流れる)。地図の曲は丸ごと手元にあり電波が無くても鳴るので、くじから外す
  await ev(() => { const k = 'mh_beat_quest_open_story_v2', s = JSON.parse(localStorage.getItem(k)); s.started = s.started.filter((n) => n < 5); s.cleared = s.cleared.filter((n) => n < 5); localStorage.setItem(k, JSON.stringify(s)); beatQuestSongLeave(); Audio_.dropQuestParts(); BEAT_QUEST_DRAW.last = 'emerald_rush'; });
  await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await ev(() => beatQuestStoryBegin(5, 2));
  must(await wait('[data-event-story]', 20000).then(() => true, () => false), '(前提) 戦いの前にお話が流れる');
  for (let i = 0; i < 60 && !(await ev(() => Object.keys(beatQuestKeptSecs()).length + (Audio_.questWholeSong() ? 1 : 0))); i++) await page.waitForTimeout(150);
  must(got.length === 1 && !(await has('[data-beat-quest-battle]')), `① お話の間に、番の曲の使う所を1つだけ取り寄せる(${got.join('・') || 'なし'})`);
  const song = await ev(() => { const w = Audio_.questWholeSong(), k = Object.keys(beatQuestKeptSecs()); return k[0] || BEAT_QUEST_SONG_POOL.find((id) => beatQuestSongFile(id) === w) || ''; });
  net = false; // ここで電波が切れる
  for (let i = 0; i < 200 && !(await has('[data-beat-quest-battle]')); i++) { await ev(() => { const s = document.querySelector('[data-event-story]'); if (!s) return; const b = [...s.querySelectorAll('button')].find((x) => /スキップ|閉じる/.test(x.textContent)); if (b) b.click(); }); await page.waitForTimeout(100); }
  await until('ally'); await wait(ATK, 20000); await begin(ATK, '最初の演奏');
  const next = setInterval(() => { ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()).catch(() => {}); }, 300);
  const r = await page.waitForFunction(() => { if (document.querySelector('[data-bq-audio-error],[data-rhythm-audio-wait]')) return '窓'; return (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 300 ? '始まった' : ''; }, null, { timeout: 25000 }).then((h) => h.jsonValue(), () => '何も起きない'); clearInterval(next);
  must(r === '始まった', `② お話の後に電波が切れても、最初の演奏が始まる(${r})`);
  const last = await ev(() => BEAT_QUEST_DRAW.last); must(!!song && last === song, `③ 鳴るのは先に読んだ曲(先に読んだ ${song || 'なし'}・鳴った ${last})`);
});

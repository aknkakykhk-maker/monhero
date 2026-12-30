#!/usr/bin/env node
// 「やってみる」の再戦・週替わりを、本物の画面で最後まで通す(2026-12-30)。
//   ① 決めた順に案内が出て、開始の手前まで着く(記録は変わらない)
//   ② その間に別の窓で途中の記録・今週の記録ができていたら、開始を続けて押しても始まらず、記録もそのまま
//   ③ 記録が元に戻ったら、同じボタンで始まり、済んだ印が付く
//   ④ 体験版の「遊び方」には週替わりが載らない
//   node tools/mode/beat-quest-trip-guide-check.js [--part=lap|weekly] [--size 390x664] [--shots <フォルダ>]
'use strict';
const PART = (process.argv.find((x) => x.startsWith('--part=')) || '').slice(7);
if (!PART) { const { spawn } = require('child_process'); Promise.all(['lap', 'weekly'].map((p) => new Promise((ok) => spawn(process.execPath, [...process.execArgv, __filename, `--part=${p}`, ...process.argv.slice(2)], { stdio: 'inherit' }).on('close', ok)))).then((l) => process.exit(l.some(Boolean) ? 1 : 0)); return; }
require('./lib/beat-quest-battle-page')(async ({ page, ev, wait, must, shot }) => {
  const K = PART, GO = K === 'lap' ? '[data-beat-quest-lap-go]' : '[data-beat-quest-start]', WANT = K === 'lap' ? ['lap-map', 'lap-spot', 'lap-foe', 'lap-rewards', 'lap-start'] : ['weekly-open', 'weekly-foe', 'weekly-rewards', 'weekly-rank', 'weekly-party', 'weekly-tech', 'weekly-start'];
  await ev(() => document.querySelector('[data-beat-quest-map] .mh-screen-head > button[aria-label]').click()); await wait('[data-rhythm-hub]');
  // 話は10話までクリア・途中の記録なし・今週はまだ
  await ev(async (k) => { window.__mhBeatQuestFull = false; const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem(beatQuestSlotKey(BEAT_QUEST_STORY_KEY, BEAT_QUEST_SLOT), JSON.stringify({ v: 1, started: all, cleared: all })); localStorage.removeItem(beatQuestSlotKey(BEAT_QUEST_RESUME_KEY, BEAT_QUEST_SLOT)); void k; }, K);
  if (K === 'weekly') {
    await ev(() => [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === '遊び方').click()); await wait('[data-beat-quest-howto-tab="1"]'); await ev(() => document.querySelector('[data-beat-quest-howto-tab="1"]').click()); await page.waitForTimeout(300);
    must(await ev(() => !!document.querySelector('[data-beat-quest-howto-item="el"]') && !document.querySelector('[data-beat-quest-howto-item="weekly"]')), '体験版の「遊び方」に、週替わりが載らない');
    await ev(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length && b.innerText.trim() === '閉じる').pop().click());
  }
  // 開き直して、変えた話の記録と本公開の形で始める
  await page.addInitScript((w) => { window.__mhBeatQuestFull = w; const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; /* 再戦は、次の話(第10話)が残っている人で見る */ localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: all, cleared: w ? all : all.slice(0, 9) })); }, K === 'weekly');
  await page.reload({ waitUntil: 'load' }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await require('../boot/pass-boot').passTitle(page, { timeout: 30000 });
  const quiet = async () => { for (let i = 0; i < 14; i++) { if (!await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]') && x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; })) break; await page.waitForTimeout(350); } };
  await wait('main.mh-home-scene', 60000); await quiet(); await ev(() => document.querySelector('[data-home-fac="rhythm"]').click()); await wait('[data-rhythm-mode-hub]'); await quiet(); await ev(() => document.querySelector('[data-rhythm-mode-hub]').click()); await wait('[data-rhythm-hub]'); await page.waitForTimeout(1500);
  const keep = () => ev(() => { const s = BEAT_QUEST_STORE.get(), g = (k) => localStorage.getItem(beatQuestSlotKey(k, BEAT_QUEST_SLOT)); return JSON.stringify([s.battle && 1, s.arms.items.length, beatQuestShardTotal(s), s.party.members.map((m) => m.exp), g(BEAT_QUEST_RESUME_KEY), g(BEAT_QUEST_BEST_KEY)]); });
  const before = await keep(); let started = false; for (let i = 0; i < 20 && !started; i++) { started = await ev((k) => beatQuestPracticeStart(k), K); await page.waitForTimeout(400); } must(started, '「やってみる」で始まる');
  const got = [], t0 = Date.now(); let at = 0, bad = '';
  while (Date.now() - t0 < 45000) {
    const q = await ev(() => { const p = document.querySelector('[data-bq-practice-step]'); if (!p) return null; const r = (p.querySelector('.mhbq-coach-ring') || p).getBoundingClientRect(), n = p.querySelector('[data-beat-quest-coach-next]'), b = p.querySelector('.mhbq-coach-bubble').getBoundingClientRect(), c = n && n.getBoundingClientRect(); return { s: p.dataset.bqPracticeStep, out: b.left < -1 || b.right > innerWidth + 1 || b.top < -1 || b.bottom > innerHeight + 1, x: c ? c.left + c.width / 2 : r.left + r.width / 2, y: c ? c.top + c.height / 2 : r.top + r.height / 2 }; });
    if (q && got[got.length - 1] !== q.s) { got.push(q.s); at = Date.now(); if (q.out) bad += ` ${q.s}`; await page.waitForTimeout(350); await shot(q.s); if (q.s.endsWith('-start')) break; }
    if (q && Date.now() - at > 700) { await page.mouse.click(q.x, q.y); await page.waitForTimeout(250); } await page.waitForTimeout(80);
  }
  must(JSON.stringify(got) === JSON.stringify(WANT), `決めた順に出る ${got.join(' → ')}`); must(!bad, `吹き出しが画面の中${bad}`); must(await keep() === before, '開始の手前までは、記録も持ち物も変わらない');
  // ② 別の窓で記録ができた形にして、続けて押す
  const spoiled = await ev((k) => { const w = beatQuestWeekKey(), key = beatQuestSlotKey(k === 'lap' ? BEAT_QUEST_RESUME_KEY : BEAT_QUEST_BEST_KEY, BEAT_QUEST_SLOT), old = localStorage.getItem(key), raw = JSON.stringify(k === 'lap' ? { v: 1, at: 'run', no: 3, tier: 2, seed: 7, step: 0, exp: 5 } : { ...(old ? JSON.parse(old) : {}), week: w, plays: 1, wins: 1, best: 100 }); localStorage.setItem(key, raw); return { key, old, raw }; }, K);
  const tapGo = async (n) => { const p = await ev((s) => { const b = document.querySelector(s); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, GO); for (let i = 0; i < n; i++) { await page.mouse.click(p[0], p[1]); await page.waitForTimeout(60); } };
  await tapGo(4); await page.waitForTimeout(1200); await tapGo(3); await page.waitForTimeout(1500); await shot('refused');
  const no = await ev(({ key, k }) => ({ raw: localStorage.getItem(key), battle: !!BEAT_QUEST_STORE.get().battle, did: beatQuestTutorialCache.seen.includes('did-' + k), say: document.body.innerText.includes('記録を確かめるため') || !!document.querySelector('[data-beat-quest-lap] [role="alert"],[data-beat-quest-lap] .msg,[data-beat-quest-lap] [role="status"]') }), { key: spoiled.key, k: K });
  must(!no.battle && !no.did, '記録ができていたら、7回押しても始まらない・済んだ印も付かない'); must(no.raw === spoiled.raw, '別の窓の記録は、そのまま残る'); must(no.say, '始まらない理由が画面に出る');
  // ③ 記録が元に戻ったら始まる
  await ev(({ key, old }) => { if (old === null) localStorage.removeItem(key); else localStorage.setItem(key, old); }, spoiled); await page.waitForTimeout(1300); await tapGo(1);
  let on = false; for (let i = 0; i < 60 && !on; i++) { on = await ev(() => !!BEAT_QUEST_STORE.get().battle); await page.waitForTimeout(150); }
  must(on, '記録が元に戻れば、同じボタンで始まる'); // 印は、戦いへの切り替えの場面が終わってから付く。遅い台でも待てるよう、付くまで見る(12秒まで)
  let did = false; const t1 = Date.now(); while (!did && Date.now() - t1 < 12000) { did = await ev((k) => beatQuestTutorialCache.seen.includes('did-' + k), K); if (!did) await page.waitForTimeout(150); }
  must(did, `始まった後に、済んだ印が付く ${Date.now() - t1}ms`);
});

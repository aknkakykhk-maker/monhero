#!/usr/bin/env node
// ビートクエスト: 切り替えの演出(39-beat-quest-cut.jsx)を、30コマ/秒で1コマずつ撮って、音つきの動画にする。検査機の描く速さに左右されない(時計を止めて1コマずつ進める)。
//   node tools/mode/beat-quest-cut-film.js --out <フォルダ> [--an a|b] [--size 390x844] [--scenes first,boss,next,back,quick] [--stills]
//   音は、ゲームが鳴らした [時刻・音・大きさ] を控えて後から合わせる(耳の確かめ用。曲は、替わる前と後の曲をなめらかに消して入れる)
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '../..');
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, has, coach, until, argOf, W, H }) => {
  const OUT = path.resolve(argOf('--out', 'cut-film')), AN = argOf('--an', 'a'), SC = argOf('--scenes', 'first,boss,next,back,quick').split(','), FPS = 30; fs.mkdirSync(OUT, { recursive: true });
  await ev((an) => {
    window.__mhBqCut = an; const real = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), F = window.__film = { on: false, t: 0, q: [], se: [], seen: new Map() };
    performance.now = () => (F.on ? F.t : real()); window.requestAnimationFrame = (f) => (F.on ? F.q.push(f) : raf(f)); const st = window.setTimeout.bind(window); F.real = (ms) => new Promise((r) => st(r, ms));
    window.setTimeout = (f, ms = 0, ...a) => { if (!F.on || ms < 30) return st(f, ms, ...a); const at = F.t + ms, id = st(() => {}, 1e8); (F.timers = F.timers || []).push({ at, f, a, id }); return id; };
    const ct = window.clearTimeout.bind(window); window.clearTimeout = (id) => { if (F.timers) F.timers = F.timers.filter((x) => x.id !== id); ct(id); };
    const play = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (src, o = {}) => { if (F.on) F.se.push([Math.round(F.t - F.t0), String(src).split('?')[0], o.db || 0]); else return play(src, o); };
    F.begin = () => { F.t = real(); F.t0 = F.t; F.se = []; F.seen.clear(); F.on = true; F.hold(); };
    F.hold = () => { for (const a of document.getAnimations()) { if (!F.seen.has(a)) { let c = 0; try { c = Number(a.currentTime) || 0; a.pause(); } catch (e) { continue; } F.seen.set(a, F.t - c); } } };
    F.step = async (ms) => { F.t += ms; F.hold(); for (const [a, s] of F.seen) { try { const e = a.effect && a.effect.getComputedTiming().endTime; if (Number.isFinite(e) && F.t - s >= e) { F.seen.delete(a); a.finish(); } else a.currentTime = F.t - s; } catch (e) { F.seen.delete(a); } }
      if (F.timers) { const due = F.timers.filter((x) => x.at <= F.t); F.timers = F.timers.filter((x) => x.at > F.t); due.forEach((x) => { try { x.f(...x.a); } catch (e) { console.error(e); } }); } const q = F.q; F.q = []; q.forEach((f) => f(F.t)); await F.real(0); await F.real(0); F.hold(); };
    F.end = () => { F.on = false; for (const a of F.seen.keys()) { try { a.play(); } catch (e) { /* 終わった動き */ } } const q = F.q; F.q = []; q.forEach((f) => raf(f)); (F.timers || []).forEach((x) => st(x.f, Math.max(0, x.at - F.t))); F.timers = []; };
  }, AN);
  const film = async (name, act, sec, lead = 0.6) => {
    await ev(() => window.__film.begin()); const n = Math.round(sec * FPS), go = Math.round(lead * FPS), d = path.join(OUT, `${AN}-${name}-${W}x${H}`); fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); let kinds = [];
    for (let i = 0; i < n; i++) { if (i === go) await act(); await ev((ms) => window.__film.step(ms), 1000 / FPS); if (i >= go && i < go + 6) await page.waitForTimeout(60); kinds.push(await ev(() => document.querySelector('[data-beat-quest-cut]')?.dataset.beatQuestCut || '')); await page.screenshot({ path: path.join(d, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 90 }); }
    const se = await ev(() => window.__film.se); await ev(() => window.__film.end()); fs.writeFileSync(path.join(d, 'se.json'), JSON.stringify({ se, kinds, lead: go / FPS, sec })); const on = kinds.filter(Boolean).length; must(on > 0, `${AN} ${name}: 演出 ${[...new Set(kinds.filter(Boolean))]} が ${Math.round(on / FPS * 1000)}ms 出た・音 ${se.length}個`);
  };
  const story = async (no, tier = 2) => { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(500); };
  const settle = async () => { for (let i = 0; i < 60 && await has('[data-beat-quest-cut]'); i++) await page.waitForTimeout(100); await page.waitForTimeout(500); };
  const winNow = () => ev(async () => { await BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, dropTaken: 'x', drop: [] } } })); }); // 撃破した後の形にする(勝ち方はここでは見ない)
  if (SC.includes('first')) { // 物語 → 戦い
    await story(); await ev(() => { void beatQuestPlayStory('bq_ch1_ep1_post', () => { beatQuestCutHold(); void beatQuestCut({ foe: { ...beatQuestRunPlan({ party: beatQuestFieldParty(BEAT_QUEST_STORE.get().party, BEAT_QUEST_STORE.get().starter), boss: beatQuestStoryBossOf(1), seed: 7 })[0], cutStory: 1 }, first: true }, () => BEAT_QUEST_STORE.update((s) => { const b = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss: beatQuestStoryBossOf(1), tier: 2, seed: 7, equip: beatQuestEquipOf(s, true), progression: true, ch: 1 }); b.run = { ...b.run, story: 1, ch: 1 }; return { battle: b, last: null }; })); }); });
    await wait('[data-event-story]'); await page.waitForTimeout(2500); await film('first', () => ev(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /スキップ|飛ばす/.test(x.innerText || x.getAttribute('aria-label') || '')); if (b) b.click(); else window.__film.err = 'スキップが無い'; }), 2.8); await settle();
  }
  if (SC.includes('next') || SC.includes('boss')) { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await ev(() => beatQuestStoryBegin(3, 2, false, null, false)); for (let i = 0; i < 100 && !(await has('[data-beat-quest-battle]')); i++) { await ev(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /スキップ|飛ばす/.test(x.innerText || '')); if (b) b.click(); }); await page.waitForTimeout(200); } await settle(); await coach(); }
  if (SC.includes('next')) { await winNow(); await page.waitForTimeout(500); await film('next', () => ev(() => { void beatQuestRunAdvance(); }), 2.2); await settle(); }
  if (SC.includes('boss')) { await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, step: s.battle.run.foes.length - 2, dropTaken: 'x', drop: [] } } }))); await page.waitForTimeout(500); await film('boss', () => ev(() => { void beatQuestRunAdvance(); }), 2.9); await settle(); }
  if (SC.includes('back')) { await film('back', () => ev(() => { void beatQuestCut({ back: true }, () => beatQuestTurnClose()); }), 1.8); await settle(); }
  if (SC.includes('quick')) { await film('quick', () => ev(() => { void beatQuestLapBegin(1, 2); }), 1.6); await settle(); }
  console.log('err ' + (await ev(() => window.__film.err || '')));
});

#!/usr/bin/env node
// ビートクエスト体験版で届いた3つ(2027-01-02)を、本物の画面と本物の保存で確かめる。
//   node tools/mode/beat-quest-press-once-check.js [--size 390x844] [--only loot|boss|train] [--shots <フォルダ>]
//   ① 戦利品: カードが飛び出して見えたら、並び終わる前でも・宝箱が残っていても、1回の押しで選ばれて「受け取る」が押せる。見える前の押しと、覆いの後ろは選ばない
//   ② ボス前のお話の「戦いへ」: 次の戦いへ替える更新が1回断られても・遅れても、倒した敵の板に戻らずに進む。断られ続けたら知らせを出し、もう一度押せば(お話を流し直さずに)進む
//   ③ 修行の回数: 開いたまま端末が眠って朝4時をまたいだ時・記録が先の日付の時・使えない形の時も、次の朝4時に戻る
'use strict';
const HOOK_KEY = 'mh_beat_quest_open_train_daily_v1';
require('./lib/beat-quest-battle-page')(async ({ page, ev, wait, fresh, must, shot, argOf }) => {
  const only = argOf('--only', ''), on = (x) => !only || only === x;
  const fx = await ev(() => beatQuestFxLen()); must(fx === 'full', `演出「ふつう」で見ている(${fx})`);
  if (on('loot')) {
    await fresh(5); await page.waitForTimeout(400);
    const deal = (drop) => ev((d) => BEAT_QUEST_STORE.update((s) => { const b = { ...s.battle, over: 'win', foe: { ...s.battle.foe, hp: 0 }, run: { ...s.battle.run, step: 0, settled: 0, ended: false, drop: d, dropTaken: '', armorOffers: undefined, seed: Math.floor(Math.random() * 1e9) } }; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return { battle: b }; }), drop);
    // 2枚目のカードが見え始めてから ms 後の、指を置く場所
    const spot = (ms) => ev((w) => new Promise((ok) => { const t = performance.now(), go = () => { const s = document.querySelector('.bqlo'), c = s && s.querySelectorAll('.bqlo-card')[1]; if (s && s.dataset.ready === '0' && c && +getComputedStyle(c).opacity > 0.9) setTimeout(() => { const r = c.getBoundingClientRect(); ok({ x: r.x + r.width / 2, y: r.y + r.height / 2, id: c.dataset.beatQuestLoot, ready: s.dataset.ready, chest: !!document.querySelector('[data-beat-quest-cel-chest]') }); }, w); else if (performance.now() - t > 9000) ok(null); else requestAnimationFrame(go); }; go(); }), ms);
    const now = () => ev(() => ({ sel: document.querySelector('.bqlo-card[aria-pressed="true"]')?.dataset.beatQuestLoot || '', go: !document.querySelector('[data-beat-quest-loot-take]').disabled, taken: BEAT_QUEST_STORE.get().battle.run.dropTaken }));
    for (const ms of [120, 200, 420]) { await deal(['traveler_scarf', 'bell_charm', 'kiki_ribbon_n']); const at = await spot(ms); if (!at) { must(false, '戦利品の並びが出ない'); continue; }
      await page.touchscreen.tap(at.x, at.y); await page.waitForTimeout(150); const z = await now();
      must(at.ready === '0' && z.sel === at.id && z.go && !z.taken, `見えてから${ms}ms(並び終わる前${at.chest ? '・宝箱が残っている' : ''})の1回の押しで選ばれ、受け取りはしない${z.sel === at.id ? '' : ` — ${JSON.stringify([at, z])}`}`); }
    // 宝箱が残っている間は短いので、混んだ台でも外さないよう、カードが見えたその1コマの中で、そこに有る物を押す
    let held = null; for (let i = 0; i < 4 && !held; i++) { await deal(['traveler_scarf', 'bell_charm', 'kiki_ribbon_n']);
      held = await ev(() => new Promise((ok) => { const t = performance.now(), go = () => { const s = document.querySelector('.bqlo'), c = s && s.querySelectorAll('.bqlo-card')[0]; if (s && s.dataset.ready === '0' && c && +getComputedStyle(c).opacity > 0.9) { if (!document.querySelector('[data-beat-quest-cel-chest]')) return ok(null); const r = c.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); hit.click(); return ok({ id: c.dataset.beatQuestLoot, hit: hit.closest('.bqlo-card')?.dataset.beatQuestLoot || '宝箱の覆い' }); } if (performance.now() - t > 9000) return ok(null); requestAnimationFrame(go); }; go(); })); }
    await page.waitForTimeout(150); { const z = await now(); must(held && held.hit !== '宝箱の覆い' && z.sel === held.hit && z.go && !z.taken, `宝箱が残っている間も、カードを押せて選ばれる${held && z.sel ? '' : ` — ${JSON.stringify([held, z])}`}`); }
    // 宝箱が開く前の押しは、飛ばすだけ
    await deal(['traveler_scarf', 'bell_charm', 'kiki_ribbon_n']); await ev(() => document.querySelectorAll('.bqlo-card')[1]?.click()); await page.waitForTimeout(150); { const z = await now(); must(!z.sel && !z.taken, `まだ見えていないカードは選ばない${z.sel ? ` — ${z.sel}` : ''}`); }
    await shot('loot');
  }
  if (on('train')) {
    // 時計だけを飛ばす(時限は進まない = 端末が眠っていた形)
    await ev(() => { const R = Date, real = R.now.bind(R); window.__sh = 0; window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(real() + window.__sh); } static now() { return real() + window.__sh; } }; window.__to = (x) => { window.__sh = R.parse(x) - real(); }; });
    const to = (x) => ev((v) => window.__to(v), `${x}:00+09:00`), load = async () => { await ev(() => BEAT_QUEST_STORE.load().then(() => BEAT_QUEST_STORE.idle())); await page.waitForTimeout(150); };
    const put = async (v) => { await ev(([k, x]) => localStorage.setItem(k, x), [HOOK_KEY, v]); await load(); };
    await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: null, last: null, farm: { ...s.farm, ticket: 0 } }))); await wait('[data-beat-quest-map]');
    const see = async () => { await ev(() => window.dispatchEvent(new CustomEvent('mh-beat-quest-bye-go', { detail: 'train' }))); await page.waitForTimeout(200); return ev(() => { const g = document.querySelector('[data-beat-quest-map-go]'); return !!g && /修行/.test(g.innerText) && !g.disabled; }); };
    const go = () => ev(async () => { const s = Object.values(BEAT_QUEST_TRAIN_SPOTS[1])[0], p = await beatQuestStoryLoad(), ok = await beatQuestTrainBegin(s, 1, beatQuestTrainLevels(p, s)[0], ''); await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); return ok; });
    const drain = async () => { let n = 0; for (let i = 0; i < 6; i++) if (await go()) n++; return n; };
    await put('null'); await to('2027-01-05T20:00'); await load(); must(await see() && await drain() === 5 && !(await see()), '1日に出発できるのは5回。使い切ると押せない');
    await to('2027-01-06T05:10'); await ev(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(200); must(await see(), '開いたまま端末が眠って、朝4時をまたいだ後に画面を見ると、戻っている');
    await put('{"day":"2027-01-20","used":5}'); must(await see() && await drain() === 5 && !(await see()), '記録が先の日付でも、今日の5回が使え、5回で終わる');
    await to('2027-01-20T12:00'); await load(); must(!(await go()), '先に使った日の分は、その日が来ても使えない');
    await to('2027-01-21T12:00'); await put('{"day":"x"}'); const kept = await ev((k) => localStorage.getItem(`mh_corrupt_${k}_v1`), HOOK_KEY); must(!(await go()) && kept === '{"day":"x"}', `使えない形の日は終わった事にして、元の字は控えに残す(${kept})`);
    await to('2027-01-22T05:10'); await load(); must(await see() && await go(), '使えない形だった人も、見ていただけで、次の朝4時に戻る');
    await ev(() => { window.__sh = 0; }); await load(); // 時計を戻す
  }
  // 終わりに第1話の画面へ入る(地図へ戻れない)ので、これを最後に回す
  if (on('boss')) {
    const text = (s) => ev((x) => document.querySelector(x)?.innerText.trim() || '', s);
    // 第 no 話を初めて進めている人の、2戦目に勝った所(もらう武器はまだ)
    const ready = async (no) => {
      await ev(async (n) => { const c = Array.from({ length: n - 1 }, (_, i) => i + 1), low = (x) => Number(String(x).replace('gift-', '').split(/[:-]/)[0]) < n; beatQuestSceneSeen.clear(); await BEAT_QUEST_RESUME.edit(() => null);
        await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null, armWield: {} })); // 装備中の武器は持ち物から外せないので、先に外す
        const ok = await BEAT_QUEST_STORE.update((s) => ({ story: { v: 1, started: [...c, n], cleared: c }, arms: { ...s.arms, gifts: s.arms.gifts.filter(low), items: s.arms.items.filter((w) => !/^gift-/.test(w.uid) || low(w.uid)) } })); if (!ok) throw new Error('検査の前提を書けない'); }, no);
      await fresh(no); const win = () => ev(() => BEAT_QUEST_STORE.update((s) => { const b = beatQuestRunSettle({ ...s.battle, over: 'win', foe: { ...s.battle.foe, hp: 0 } }); b.run = { ...b.run, dropTaken: 'none' }; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return { battle: b }; }));
      await win(); await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: beatQuestRunNext(s.battle, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, true)) }))); await win(); await wait('[data-beat-quest-next]');
      await ev(() => document.querySelector('[data-beat-quest-next]').click()); await wait('[data-event-story]');
      for (let i = 0; i < 300; i++) { if (await ev(() => { const s = document.querySelector('[data-event-story]'), bs = [...s.querySelectorAll('button')].filter((x) => !x.closest('[data-bq-story-turn]')); if (bs.some((x) => /戦いへ/.test(x.innerText))) return true; (bs.filter((x) => !/^スキップ/.test(x.innerText.trim())).pop() || s).click(); return false; })) return; await page.waitForTimeout(60); }
      throw new Error(`第${no}話: 「戦いへ」が出ない`);
    };
    // 「戦いへ」を押して、幕が開くまで。back … 幕の無い所に、倒した敵の板が1コマでも見えたか
    const fight = async () => { await ev(() => { const w = window.__w = { back: 0, off: false }; const t0 = performance.now(), tick = () => { if (w.off) return; if (performance.now() - t0 > 60 && !document.querySelector('[data-event-story],[data-beat-quest-cut],[data-beat-quest-cut-hold]') && document.querySelector('[data-beat-quest-next]')) w.back++; requestAnimationFrame(tick); }; [...document.querySelectorAll('[data-event-story] button')].find((x) => /戦いへ/.test(x.innerText)).click(); requestAnimationFrame(tick); });
      await page.waitForFunction(() => !document.querySelector('[data-event-story]:not(.bqcut-hold *),[data-beat-quest-cut],[data-beat-quest-cut-hold]') && !beatQuestRunGoBusy, null, { timeout: 30000 }); await page.waitForTimeout(120);
      return ev(() => { window.__w.off = true; const b = BEAT_QUEST_STORE.get().battle; return { back: window.__w.back, step: b.run.step, over: b.over }; }); };
    // 替える更新だけを、断る(n 回)・遅らせる(ms)
    const fault = (o) => ev((x) => { const S = BEAT_QUEST_STORE; window.__u = window.__u || S.update; let n = x.n || 0; S.update = function (f, a) { if (x.all) return Promise.resolve(false); if (document.querySelector('[data-beat-quest-cut]')) { if (n > 0) { n--; return Promise.resolve(false); } if (x.ms) return new Promise((r) => setTimeout(r, x.ms)).then(() => window.__u.call(S, f, a)); } return window.__u.call(S, f, a); }; }, o);
    const through = async (no, o, name) => { await ready(no); await fault(o); const r = await fight(); await fault({}); must(r.step === 2 && !r.over && !r.back, `第${no}話・${name}: 倒した敵の板に戻らず、ボス戦が始まる${r.step === 2 && !r.back ? '' : ` — ${JSON.stringify(r)}`}`); };
    // 話は前から順に(後ろの話でもらった武器を持ったまま、前の話の形は作れない)
    await through(2, { n: 1 }, '1回断られる');
    await ready(3); await fault({ all: true }); const r = await fight(), said = await text('[data-beat-quest-next-lost]'); must(r.step === 1 && /もう一度/.test(said), `断られ続けたら、知らせを出して止まる(${said || '知らせなし'})`); await shot('boss-lost');
    await fault({}); await ev(() => document.querySelector('[data-beat-quest-next]').click()); const again = await page.waitForFunction(() => { if (document.querySelector('[data-event-story]:not(.bqcut-hold *)')) return 'お話'; const b = BEAT_QUEST_STORE.get().battle; return b.run.step === 2 && !document.querySelector('[data-beat-quest-cut]') && 'ボス戦'; }, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => '進まない');
    must(again === 'ボス戦' && !(await text('[data-beat-quest-next-lost]')) && await ev(() => BEAT_QUEST_STORE.get().arms.gifts.includes('3:axe')), `もう一度押すと、お話を流し直さずに進み、武器も受け取っている(${again})`);
    await through(5, { ms: 7500 }, '7.5秒かかる');
    // 話の出発・続きから・周回も同じ(断られたまま黙って地図へ戻らない / 続きを捨てて話の始めからにしない)
    const home = () => ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null, last: null }))).then(() => wait('[data-beat-quest-map]')), failText = () => page.waitForFunction(() => (document.querySelector('[data-beat-quest-start-again]')?.closest('div')?.parentElement || {}).innerText, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => '');
    const calm = () => page.waitForFunction(() => !document.querySelector('[data-beat-quest-cut],[data-beat-quest-cut-hold],[data-event-story]'), null, { timeout: 30000 }).catch(() => {});
    const fighting = (step) => page.waitForFunction((n) => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.run.step === n && !document.querySelector('[data-beat-quest-cut]'); }, step, { timeout: 15000 }).then(() => true, () => false);
    await home(); await ev(() => BEAT_QUEST_RESUME.edit(() => null)); await calm();
    await fault({ n: 2 }); await ev(() => { void beatQuestStoryBegin(5, 2); }); must(await fighting(0), '話の出発: 2回断られても、地図へ戻らずに戦いが始まる');
    await calm(); await home(); await fault({ all: true }); await ev(() => { void beatQuestStoryBegin(5, 2); }); must(/始められませんでした/.test(await failText()), '話の出発: 断られ続けたら、地図で知らせる'); await calm(); await fault({}); must(await text('[data-beat-quest-start-again]') === 'もう一度始める', 'ボタンは「もう一度始める」'); await ev(() => document.querySelector('[data-beat-quest-start-again]').click()); must(await fighting(0), '知らせのボタンで、そのまま始まる');
    // 2戦目の前まで進めて閉じた人
    await calm(); await ev(() => BEAT_QUEST_STORE.update((s) => { const b = beatQuestRunSettle({ ...s.battle, over: 'win', foe: { ...s.battle.foe, hp: 0 } }); b.run = { ...b.run, dropTaken: 'none' }; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return { battle: b }; })); await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: beatQuestRunNext(s.battle, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, true)) })));
    const rec = () => ev(() => localStorage.getItem('mh_beat_quest_open_resume_v1')), had = await rec(); await home();
    const go = async () => { await ev(() => { void beatQuestStoryBegin(5, 2); }); await wait('[data-beat-quest-resume-yes]'); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-calm]')); await ev(() => document.querySelector('[data-beat-quest-resume-yes]').click()); };
    await fault({ all: true }); await go(); must(/続きを始められませんでした/.test(await failText()) && await rec() === had && JSON.parse(had).step === 0, '続きから: 断られ続けたら知らせ、続きの記録はそのまま(話の始めからにしない)');
    await fault({}); await ev(() => { document.querySelector('[data-beat-quest-start-again]').click(); }); await wait('[data-beat-quest-resume-yes]'); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-calm]')); await ev(() => document.querySelector('[data-beat-quest-resume-yes]').click()); must(await fighting(1), '知らせのボタンで、2戦目の続きから始まる'); await calm();
    // 第1話をまだ終えていない人は、地図でなく第1話の画面。そこでも知らせが見えて、始まった後に残らない
    await home(); await ev(() => BEAT_QUEST_RESUME.edit(() => null)); if (!(await ev(() => BEAT_QUEST_STORE.update(() => ({ story: { v: 1, started: [1], cleared: [] } }))))) throw new Error('検査の前提を書けない');
    await fault({ all: true }); await ev(() => [...document.querySelectorAll('[data-beat-quest-map] button')].find((b) => /^クエストへ/.test(b.innerText.trim())).click()); /* 入口は、第1話を終えていない人をそのまま第1話の画面へ送る */ const first = await page.waitForSelector('[data-beat-quest-first] [data-beat-quest-first-fail]', { timeout: 15000 }).then((h) => h.innerText(), () => ''); must(/話を始められませんでした[\s\S]*もう一度始める/.test(first), `第1話の画面: 断られ続けたら、知らせとボタンが出る(${first.replace(/\s+/g, ' ') || '何も無い'})`); await calm(); await shot('first-fail');
    await fault({}); await ev(() => document.querySelector('[data-beat-quest-start-again]')?.click()); must(await fighting(0) && await ev(() => BEAT_QUEST_START_FAIL.v === null), '押すと第1話が始まり、知らせは残らない');
  }
});

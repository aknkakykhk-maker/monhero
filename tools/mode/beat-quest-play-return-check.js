#!/usr/bin/env node
// ビートクエスト: 演奏が終わってから戦いの絵が出るまでの間に、別の画面が1コマも入らないか(2026-12-27。「記録を読み込んでいます」だけの深緑の画面が一瞬はさまっていた)。
//   node tools/mode/beat-quest-play-return-check.js [--size 390x844] [--cpu 4] [--only attack,full,light,guard,ex,combo,first,quit,resume,slow,finish] [--shots <フォルダ>] [--base <本番のアドレス>]
//   画面が描き替わるたびに、いま出ている画面を控える。攻撃・防ぐ番・EX・合体技の後と、途中でやめた時、読み込みがとても遅い時(戦いの絵が出る前に止まったままにならないか)
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, has, coach, begin, fresh, until, gauge, notes, HANDS, ATK, DEF, argOf }) => {
  const ONLY = argOf('--only', 'attack,full,light,guard,ex,combo,first,quit,resume,slow,finish').split(',');
  // 画面が描き替わるたびに、出ている画面と時刻を控える
  await ev(() => { const L = window.__mhSeen = [], P = window.__mhLuck = { all: 0, luck: 0 }, q = (s) => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }; const at = () => {
    if (q('[data-rhythm-celebrating="1"],[data-rhythm-celebrate]')) return 'お祝いの表示'; // フルコンボの大きな表示も、この演奏では出さない
    return q('[data-beat-quest-tavern-recovery]') ? '読み込み' : q('[data-beat-quest-battle]') ? '戦い' : q('[data-rhythm-play-area]') ? '演奏' : q('[data-beat-quest-reset]') ? 'はじめからの知らせ' : `ほか(${[...document.querySelectorAll('[data-mh-screen]')].map((e) => Object.keys(e.dataset).join('.')).join(' ')})`; };
    window.__mhIwai = { band: 0, from: 0, to: 0, edge: 0, finale: 0 }; const R = RHYTHM_CANVAS_RENDERER; for (const [k, name] of [['edge', 'pushEdgeRun'], ['finale', 'drawFinale']]) { const g = R[name]; R[name] = function (...a) { if (k !== 'edge' || a[0] !== 'combo') window.__mhIwai[k] += 1; return g.apply(this, a); }; }
    const f = (t) => { const w = window.__mhIwai; if (document.querySelector('[data-rhythm-play-area]')) { P.all += 1; if (document.querySelector('[data-rhythm-luck],[data-rhythm-lucky-banner],[data-rhythm-lucky-rush]')) P.luck += 1; } if (q('[data-rhythm-fullcombo-band][data-on="1"]')) { w.band += 1; w.from = w.from || t; w.to = t; } const n = at(), z = L[L.length - 1]; if (z && z.n === n) { z.b = t; z.c += 1; } else L.push({ n, a: t, b: t, c: 1 }); requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const back = async (what) => { let seen = []; for (let i = 0; i < 900; i++) { await ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); seen = await ev(() => window.__mhSeen); const k = seen.map((x) => x.n).lastIndexOf('演奏'); if (k >= 0 && seen.slice(k + 1).some((x) => x.n === '戦い')) break; await page.waitForTimeout(100); }
    const k = seen.map((x) => x.n).lastIndexOf('演奏'), after = seen.slice(k + 1), mid = after.slice(0, Math.max(0, after.findIndex((x) => x.n === '戦い'))); if (!after.some((x) => x.n === '戦い')) return must(false, `${what}: 戦いの絵が出ない ${JSON.stringify(seen.slice(-4))}`);
    must(!mid.length, `${what}: 演奏 → 戦い${mid.length ? ` の間に ${mid.map((x) => `${x.n} ${x.c}コマ・${Math.round(after[after.indexOf(x) + 1].a - x.a)}ms`).join(' / ')}` : ' の間に、別の画面は無い'}`); };
  await fresh();
  if (ONLY.includes('attack')) { await until('ally'); await begin(ATK, '攻撃'); await back('攻撃の後'); }
  // 全部叩けた時(フルコンボ)。ふつうの曲で出るお祝い(大きな字と紙吹雪の帯・両わきを駆け上がる光・曲の終わりの光)は、番の演奏では1コマも出さない。light … ノーツを WebGL で描く端末の時
  // 混んだ台では、機械の手が1つ落とす事がある。フルコンボが取れるまで、3回まで演奏する(画面は毎回見る)
  for (const [key, how, want] of [['full', '全部叩く', '2d'], ['light', 'WebGL で全部叩く', 'webgl']]) if (ONLY.includes(key)) { let full = false, gl = ''; const KEY = 'mh_rhythm_canvas_v1';
    const was = await ev(([k, v]) => { const old = localStorage.getItem(k); localStorage.setItem(k, v); window.__mhIwai = { band: 0, from: 0, to: 0, edge: 0, finale: 0 }; return old; }, [KEY, want === 'webgl' ? 'webgl' : 'canvas']);
    for (let i = 0; i < 3 && !full; i++) { await fresh(); await until('ally'); await begin(ATK, how); const list = await notes(); gl = await ev(() => RHYTHM_CANVAS_RENDERER.backend + (RHYTHM_CANVAS_RENDERER.sceneLight === true ? '+光' : '')); await ev(HANDS, [0, list]); await back(`${how}の後`); full = await ev(() => BEAT_QUEST_STORE.get().battle.log.filter((x) => x.k === 'ally').pop().full === true); }
    const w = await ev(() => window.__mhIwai); must(full && gl === (want === 'webgl' ? 'webgl+光' : want), `全部叩けている(フルコンボ ${full}・描き方 ${gl}・最後の回の判定 ${await ev(() => JSON.stringify(BEAT_QUEST_STORE.get().battle.log.filter((x) => x.k === 'ally').pop().jc))})`);
    must(!w.band && !w.edge && !w.finale, `${how}: 大きな字と紙吹雪の帯 ${w.band}コマ(${Math.round(w.to - w.from)}ms)・両わきの光 ${w.edge}回・曲の終わりの光 ${w.finale}コマ(どれも 0 のはず)`);
    await ev(([k, v]) => { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }, [KEY, was]); }
  if (ONLY.includes('guard')) { await until('foe'); await begin(DEF, '防ぐ番'); await back('防ぐ番の後'); }
  for (const [key, n, what] of [['ex', 1, 'EX'], ['combo', 2, '合体技']]) if (ONLY.includes(key)) { await fresh(); await until('ally'); await gauge(); for (let i = 0; i < 60 && !(await has('[data-beat-quest-ex-pick]')); i++) { await coach(); await page.waitForTimeout(150); }
    for (let k = 0; k < n; k++) { await ev((j) => document.querySelectorAll('[data-beat-quest-ex-pick]')[j].click(), k); await page.waitForTimeout(300); } await page.waitForTimeout(500);
    await ev(() => { window.__mhSeen.length = 0; }); await click('[data-beat-quest-ex-fire]'); await page.waitForTimeout(1500); for (let i = 0; i < 200 && !(await has(ATK)); i++) await page.waitForTimeout(100); // EX は演奏をはさまず、戦いの画面の中で見せる
    const seen = await ev(() => window.__mhSeen.map((x) => x.n)), shot = await ev(() => BEAT_QUEST_STORE.get().battle.log.filter((x) => x.k === 'ex').map((x) => x.list.length)); must(shot.join() === String(n) && seen.join() === '戦い', `${what}の見せ場: ${shot.join() || 0}体で撃ち、出た画面は ${seen.join(' → ')}`);
    await begin(ATK, `${what}の次の攻撃`); await back(`${what}の次の攻撃の後`); }
  // 第1話の、遊び方の案内が出る番
  if (ONLY.includes('first')) { await ev(() => { localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: [] })); }); await fresh(1); await until('ally'); await begin(ATK, '第1話の攻撃'); await back('第1話の攻撃の後'); await until('foe'); await begin(DEF, '第1話の防ぐ番'); await back('第1話の防ぐ番の後'); }
  // 途中でやめた時(一時停止 → 戻る)
  if (ONLY.includes('quit')) { await fresh(); await until('ally'); await begin(ATK, '途中でやめる'); await page.waitForTimeout(3500); await ev(() => document.querySelector('[data-rhythm-pause]')?.click()); await wait('[data-rhythm-pause-exit]'); await click('[data-rhythm-pause-exit]'); await back('途中でやめた後'); }
  // 一時停止から再開する時に台がつまって、音の時計を見に行くのが遅れた時(遅い端末)。音の時計は動いているので、「この番をやり直す」の窓を出さず、続きから始まる
  if (ONLY.includes('resume')) { await fresh(); await until('ally'); await begin(ATK, '再開'); await notes(); await page.waitForTimeout(1500); await click('[data-rhythm-pause]'); await wait('[data-rhythm-pause-resume]');
    await ev(() => { const was = window.setTimeout; window.__mhLate = 0; window.setTimeout = (f, d, ...a) => (d !== 40 ? was.call(window, f, d, ...a) : was.call(window, (...b) => { const end = performance.now() + 900; while (performance.now() < end); window.__mhLate += 1; f(...b); }, d, ...a)); window.__mhTimeoutBack = () => { window.setTimeout = was; }; });
    await click('[data-rhythm-pause-resume]'); const got = await page.waitForFunction(() => (window.__mhTestHooks.rhythmSongMs() !== null ? '続き' : document.querySelector('[data-bq-audio-retry]') ? 'やり直しの窓' : ''), null, { timeout: 30000 }).then((h) => h.jsonValue(), () => '止まったまま'), late = await ev(() => { window.__mhTimeoutBack(); return window.__mhLate; });
    must(got === '続き' && late >= 2, `再開の時に台が0.9秒ずつ${late}回つまっても: ${got}(続き のはず)`); if (got === '続き') { await click('[data-rhythm-pause]'); await wait('[data-rhythm-pause-exit]'); await click('[data-rhythm-pause-exit]'); } else await click('[data-bq-audio-exit]'); await back('再開の後でやめた後'); }
  // 記録の鍵をほかの窓が長く持っている時: 演奏の絵のまま止まり続けず、読み込み中の画面(戻るボタンつき)を出して、読めたら戦いへ
  if (ONLY.includes('slow')) { await fresh(); await until('ally'); await begin(ATK, '遅い読み込み'); await page.waitForTimeout(3500); await ev(() => document.querySelector('[data-rhythm-pause]')?.click()); await wait('[data-rhythm-pause-exit]'); await ev(() => new Promise((ok) => { void navigator.locks.request('beat-quest-save', () => { ok(); return new Promise((r) => setTimeout(r, 4000)); }); })); await click('[data-rhythm-pause-exit]');
    const read = await wait('[data-beat-quest-tavern-recovery]', 4000).then(() => true, () => false), end = await wait('[data-beat-quest-battle]', 12000).then(() => true, () => false); must(read && end, `読み込みが4秒かかる時: ${read ? '読み込み中の画面が出て' : '読み込み中の画面が出ない'}、${end ? '戦いへ戻る' : '戦いへ戻らない'}`); }
  // 演奏の一撃で倒し切った時。勝ちの場面も戦いの画面の中で出る。戦いが終わるので、この項目は最後に置く(続けて番を始められない)
  if (ONLY.includes('finish')) { await fresh(); await until('ally'); await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } }))); await begin(ATK, '倒し切る'); await ev(HANDS, [0, await notes()]); await back('倒し切った後');
    must(await ev(() => BEAT_QUEST_STORE.get().battle.over === 'win'), '倒し切ると勝ちになる'); }
  // 番の演奏ではラッキーラッシュを出さない(目盛り・字・黄色いふち。おまけのビートPもこの印の中で数える)
  const luck = await ev(() => window.__mhLuck); must(luck.all > 0 && !luck.luck, `演奏の ${luck.all}コマのうち、ラッキーラッシュの表示が ${luck.luck}コマ(0 のはず)`);
  // 番の演奏は、タッチの診断の控え(直近20曲ぶん)に入れない。ふつうの曲の分が押し出されるため
  const diag = await ev(() => JSON.parse(localStorage.getItem('mh_rhythm_touch_diag_v1') || '[]').length); must(diag === 0, `タッチの診断の控えに入った番の演奏 ${diag}回(0 のはず)`);
});

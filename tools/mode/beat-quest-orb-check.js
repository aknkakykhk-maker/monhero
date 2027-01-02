#!/usr/bin/env node
// ビートクエスト: 叩くたびに敵(防ぐ番は味方)へ飛ぶ光の玉を、オプション「ダメージの玉」で消せるか(社長 r1226-151)。
//   node tools/mode/beat-quest-orb-check.js [--size 390x844] [--cpu 4] [--only start,late,attack,guard] [--shots <フォルダ>] [--perf 3]
//   玉だけが消えて、ダメージの数・敵のひるみ・攻める側の動き・合計・成績が、出す時と同じ回数・同じ間合いで出るか。演奏の途中の一時停止から替えられて、設定が残るか。
//   --perf … 出す・出さないを交互に演奏して、コマの間の長さを比べる(検査はしない)
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, begin, fresh, until, notes, shot, slow, HANDS, ATK, DEF, argOf, SHOTS }) => {
  const ONLY = argOf('--only', 'start,late,attack,guard').split(','), PERF = Number(argOf('--perf', 0));
  // 手前の部品が動かす物を数える(玉 i・数 b・舞台の絵)。at … 最後のノーツを叩いてからの遅れ
  await ev(() => { window.__mhMoves = []; const was = Element.prototype.animate; Element.prototype.animate = function (k, o) { const kind = this.closest('.bqv-fx') ? (this.tagName === 'I' ? '玉' : '数') : this.closest('[data-beat-quest-stage]') ? '絵' : ''; if (kind) window.__mhMoves.push(`${kind}${(o && o.delay) || 0}/${o && o.duration}`); return was.call(this, k, o); }; });
  // いま演奏した曲の区間を控える。次の区間が読めると、本体は前の区間を手放す(spare が空になる)ので、入った時に覚えておく
  await ev(() => { let v = BEAT_QUEST_DRAW.spare; window.__mhPlayed = v; Object.defineProperty(BEAT_QUEST_DRAW, 'spare', { configurable: true, enumerable: true, get: () => v, set: (x) => { v = x; if (x) window.__mhPlayed = x; } }); });
  const pause = async () => { for (let i = 0; i < 20 && !(await ev(() => !!document.querySelector('[data-rhythm-pause-orb]'))); i++) { await click('[data-rhythm-pause]'); await page.waitForTimeout(150); } await page.waitForTimeout(200); };
  const lamp = () => ev(() => document.querySelector('[data-rhythm-pause-orb]').getAttribute('aria-checked') === 'true');
  // 1番を全部叩く。on … 玉を出すか(違っていれば、始まってすぐ一時停止で替える)
  const play = async (who, on, what) => { await until(who); await ev(() => { window.__mhMoves.length = 0; }); await begin(who === 'ally' ? ATK : DEF, what); const list = await notes(); await pause(); if (await lamp() !== on) await click('[data-rhythm-pause-orb]'); await page.waitForTimeout(250); const now = await lamp(); if (what === '撮る') await shot(`pause-${on ? 'on' : 'off'}`); await click('[data-rhythm-pause-resume]'); await notes(); await ev(HANDS, [0, list]);
    if (SHOTS) for (let i = 0; i < 60; i++) { if (await ev(() => window.__mhMoves.filter((x) => /^数|^絵/.test(x)).length) > 8) { await page.waitForTimeout(120); await shot(`${who}-${on ? 'on' : 'off'}`); break; } await page.waitForTimeout(100); }
    const frames = PERF ? await ev(() => new Promise((ok) => { const d = []; let z = performance.now(); const f = (t) => { if (!document.querySelector('[data-rhythm-play-area]')) return ok(d); d.push(t - z); z = t; requestAnimationFrame(f); }; requestAnimationFrame(f); })) : [];
    await wait('[data-beat-quest-battle]', 60000); await page.waitForTimeout(700);
    return ev(([want, fr]) => { const n = {}; for (const x of window.__mhMoves) n[x] = (n[x] || 0) + 1; const l = BEAT_QUEST_STORE.get().battle.log.filter((x) => x.k === want).pop() || {}; const s = JSON.parse(localStorage.getItem(RHYTHM_SETTINGS_KEY) || '{}'); const jc = l.jc || {}, sum = (ks) => ks.reduce((q, k) => q + (jc[k] || 0), 0); return { moves: n, rate: want === 'ally' ? l.rate : l.q, calc: ((r) => (r >= 1 ? 100 : Math.min(99.9, Math.floor(r * 1000 + 1e-6) / 10)))(beatQuestPerfOf({ judgments: jc }, l.habit || null).rate), /* 小数第1位まで・切り捨て。100 は全部 MARVELOUS だけ(r1226-604) */ hit: sum(['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD']), all: sum(['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'BAD', 'MISS']), jc: JSON.stringify(jc), notes: l.nn, saved: s.questOrb, frames: fr }; }, [who === 'ally' ? 'ally' : 'foe', frames]).then((r) => ({ ...r, now })); };
  const orbs = (r) => Object.entries(r.moves).filter(([k]) => /^玉/.test(k)).reduce((n, [, v]) => n + v, 0), rest = (r) => JSON.stringify(Object.entries(r.moves).filter(([k]) => !/^玉|^絵0\/320$/.test(k)).sort()); // 絵0/320 … 演奏の出だしに武器の形が変わる光。叩いた時の動きではない
  // 曲を鳴らす直前の確認を待つ間に一時停止しても、窓の裏で曲が進まず、頭から始まるか(前は、止めていた分だけ先へ飛び、最初のノーツを叩けなかった・2026-12-29)。確認を1.2秒に延ばして、必ずその間に止める
  if (!PERF && (ONLY.includes('start') || ONLY.includes('late'))) {
    await fresh(); await ev(() => { const was = Audio_.startRhythmTrack; Audio_.startRhythmTrack = async (...x) => { const t = await was(...x); if (t && t.canStartQuest) { const ask = t.canStartQuest; t.canStartQuest = async () => { await new Promise((ok) => setTimeout(ok, 1200)); if (window.__mhNoStart) { window.__mhNoStart = false; window.__mhAgain = true; return false; } return ask(); }; window.__mhTrack = t; } return t; }; window.__mhTrackWas = was; });
    if (ONLY.includes('start')) for (const [name, go, again] of [['物語', null], ['修行', () => beatQuestTrainBegin(beatQuestTrainSpot('c1_windmill'), 2, 4, '')], ['クエストバトル', () => beatQuestLapBegin(5, 2)], ['音の時計が止まって、用意し直した時', () => beatQuestLapBegin(5, 2), 1]]) { // 4つ目 … 直前の確かめを1回だけ断らせて、どの台でも用意し直しの道を通す(2027-01-01)
    if (go) { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); must(await ev(go), `${name}を始める`); await wait('[data-beat-quest-battle]', 30000); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-cut]'), null, { timeout: 30000 }); await ev(() => BEAT_QUEST_STORE.update((q) => ({ battle: { ...q.battle, foe: { ...q.battle.foe, hp: 999999, hpMax: 999999 } } }))); }
    await until('ally'); const kind = await ev(() => { const r = BEAT_QUEST_STORE.get().battle.run; return `話${r.story || '-'}・修行${r.train || '-'}・初回${!!r.firstClear}`; });
    await ev((x) => { window.__mhNoStart = !!x; window.__mhAgain = false; }, again); await begin(ATK, '始まりで止める'); await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks.rhythmSongMs() === 0, null, { timeout: 30000 }); await pause();
    if (again) await page.waitForFunction(() => window.__mhAgain && window.__mhTestHooks.rhythmSongMs() === null, null, { timeout: 30000 }); // 用意し直した演奏が、一時停止へ戻ってから読む(遅い台では、作り直しから戻るまでの約0.5秒の間に読んで赤になった・2027-01-03)
    const early = await ev(() => !window.__mhTrack.started() && window.__mhTestHooks.rhythmSongMs() === null), first = await ev(() => Math.min(...window.__mhTestHooks.rhythmNotes().map((n) => n.timeMs))); await page.waitForTimeout(3200);
    const held = await ev(() => ({ on: window.__mhTrack.started(), ms: window.__mhTrack.songTimeMs() })); await page.waitForTimeout(600); const held2 = await ev(() => window.__mhTrack.songTimeMs());
    if (again) must(await ev(() => window.__mhAgain && !!document.querySelector('[data-rhythm-pause-resume]')), `始まる直前に止める(${name}): 用意し直しても、一時停止の窓が出たまま`);
    must(early && !held.on && Math.abs(held2 - held.ms) < 5, `始まる直前に止める(${name}・${kind}): 窓が出ている間、曲は進まない(止めたのは鳴る前 ${early}・鳴っている ${held.on}・${Math.round(held.ms)} → ${Math.round(held2)}ms)`);
    await click('[data-rhythm-pause-resume]'); await page.waitForFunction(() => window.__mhTestHooks.rhythmSongMs && window.__mhTestHooks.rhythmSongMs() > 0, null, { timeout: 30000 }); const back = await ev(() => window.__mhTestHooks.rhythmSongMs());
    must(back < first - 500, `始まる直前に止める(${name}): 再開すると、最初のノーツの前から始まる(曲 ${Math.round(back)}ms・最初のノーツ ${Math.round(first)}ms)`); await wait('[data-beat-quest-battle]', 60000); await page.waitForTimeout(700);
    }
    // 鳴り出してから最初のノーツまでの間に止めて再開しても、いつもの助走(約1.3秒)が残るか。遅い端末では、止める操作が鳴り出しのあとに届いて助走が先に流れていた(2027-01-02)。
    //   止める位置は画面の中で曲の時計を見て決めるので、直す前の版では必ず赤になる。物語は12倍遅くしても見る。始まりの位置は、読み取りの遅れが入らないよう、曲の入れ物が鳴り出した瞬間に控える
    //   途中 … 最初のノーツを叩いた(過ぎた)あとに止めた時は、止めた所から続く。戻してはいけない
    if (ONLY.includes('late')) for (const [name, go, rate, mid] of [['物語・12倍遅い台', null, 12], ['物語', null, 1], ['修行', () => beatQuestTrainBegin(beatQuestTrainSpot('c1_windmill'), 2, 4, ''), 1], ['クエストバトル', () => beatQuestLapBegin(5, 2), 1], ['物語の途中', null, 1, 1], ['クエストバトルの途中', () => beatQuestLapBegin(5, 2), 1, 1]]) {
      if (go) { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); must(await ev(go), `${name}を始める`); await wait('[data-beat-quest-battle]', 30000); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-cut]'), null, { timeout: 30000 }); await ev(() => BEAT_QUEST_STORE.update((q) => ({ battle: { ...q.battle, foe: { ...q.battle.foe, hp: 999999, hpMax: 999999 } } }))); } else await fresh();
      let r = null; for (let i = 0; i < 3 && !(r && (mid || r.held < r.first)); i++) { // 台がつまって1コマが長く止まり、止める所が最初のノーツを過ぎた時は、見たい形になっていないので、次の番で演奏し直す(3回とも過ぎたら赤)
      await until('ally'); await ev((m) => { window.__mhTrack = null; window.__mhLate = null; const f = () => { const t = window.__mhTrack, h = window.__mhTestHooks; if (t && t.started() && h.rhythmNotes) { const first = Math.min(...h.rhythmNotes().map((n) => n.timeMs)), ms = t.rawSongTimeMs(), at = m ? first + 400 : first - 900; if (ms >= at) { document.querySelector('[data-rhythm-pause]').click(); if (!t.started()) { const was = t.resume, r = window.__mhLate = { first, held: t.rawSongTimeMs(), back: null }; t.resume = async (...x) => { const ok = await was(...x); if (r.back === null) r.back = t.rawSongTimeMs(); return ok; }; return; } } } requestAnimationFrame(f); }; requestAnimationFrame(f); }, !!mid);
      if (rate > 1) await slow(rate); await begin(ATK, '鳴り出してから止める'); await page.waitForFunction(() => window.__mhLate, null, { timeout: 60000 }); await page.waitForTimeout(400); await click('[data-rhythm-pause-resume]'); await page.waitForFunction(() => window.__mhLate.back !== null, null, { timeout: 60000 }); r = await ev(() => window.__mhLate); if (rate > 1) await slow(0);
      await page.waitForFunction(() => window.__mhTestHooks.rhythmSongMs && window.__mhTestHooks.rhythmSongMs() > 0 || !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 30000 }); await wait('[data-beat-quest-battle]', 60000); await page.waitForTimeout(700); }
      const say = `止めた所 ${Math.round(r.held - r.first)}ms → 再開 ${Math.round(r.back - r.first)}ms(最初のノーツを0として)`;
      if (mid) must(Math.abs(r.back - r.held) < 150, `途中で止める(${name}): 止めた所から続く。${say}`); else must(r.held < r.first && r.first - r.back > 1200 && r.first - r.back < 1500, `鳴り出してから最初のノーツの前で止める(${name}): 再開すると、いつもの助走(約1.3秒)がある。${say}`);
    }
    // 音の遅れが大きい端末(無線イヤホンなど・250ms)で、再開して鳴った瞬間にまた止める、を4回続けても、次の再開ができるか。鳴り出した直後の時計は遅れの分だけ前を指すので、
    //   止めるたびに覚える位置が下がり、用意した音の頭より前になると鳴らせなくなっていた(2027-01-03 ミハリの点検)
    if (ONLY.includes('late')) for (const [name, go] of [['物語', null], ['クエストバトル', () => beatQuestLapBegin(5, 2)]]) {
      if (go) { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); must(await ev(go), `音の遅れ250ms・${name}を始める`); await wait('[data-beat-quest-battle]', 30000); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-cut]'), null, { timeout: 30000 }); await ev(() => BEAT_QUEST_STORE.update((q) => ({ battle: { ...q.battle, foe: { ...q.battle.foe, hp: 999999, hpMax: 999999 } } }))); } else await fresh();
      await until('ally'); await ev(() => { const P = AudioContext.prototype; if (!window.__mhLagWas) window.__mhLagWas = Object.getOwnPropertyDescriptor(P, 'outputLatency'); Object.defineProperty(P, 'outputLatency', { configurable: true, get: () => 0.25 }); window.__mhTrack = null; window.__mhHeld = [];
        // 鳴ったら、止まるまで毎コマ「止める」を押す
        window.__mhStop = (n) => { const f = () => { const t = window.__mhTrack; if (t && t.started()) { const b = document.querySelector('[data-rhythm-pause]'); if (b) b.click(); if (!t.started()) { window.__mhHeld[n] = t.rawSongTimeMs() - Math.min(...window.__mhTestHooks.rhythmNotes().map((x) => x.timeMs)); return; } } requestAnimationFrame(f); }; requestAnimationFrame(f); }; window.__mhStop(0); });
      await begin(ATK, '遅れ250msで止める'); let ok = await page.waitForFunction(() => window.__mhHeld[0] !== undefined, null, { timeout: 60000 }).then(() => true, () => false);
      for (let n = 1; ok && n <= 4; n++) { await page.waitForTimeout(150); await ev((k) => window.__mhStop(k), n); await click('[data-rhythm-pause-resume]'); ok = await page.waitForFunction((k) => window.__mhHeld[k] !== undefined, n, { timeout: 8000 }).then(() => true, () => false); }
      if (ok) { await page.waitForTimeout(150); await click('[data-rhythm-pause-resume]'); ok = await page.waitForFunction(() => window.__mhTrack.started() && window.__mhTestHooks.rhythmSongMs() > 0, null, { timeout: 8000 }).then(() => true, () => false); }
      const held = await ev(() => { if (window.__mhLagWas) Object.defineProperty(AudioContext.prototype, 'outputLatency', window.__mhLagWas); return window.__mhHeld.map(Math.round); });
      must(ok && held.length === 5 && Math.min(...held) > -1300, `音の遅れ250ms(${name}): 鳴った瞬間に止めるのを4回続けても、再開できる。止めた所 ${held.join(' → ')}ms(最初のノーツを0として)`);
      if (!ok) break; await wait('[data-beat-quest-battle]', 60000); await page.waitForTimeout(700);
    }
    await ev(() => { Audio_.startRhythmTrack = window.__mhTrackWas; });
  }
  if (PERF) { const all = { true: [], false: [] }; await fresh(); for (let i = 0; i < PERF; i++) for (const on of [true, false]) { const r = await play('ally', on, '測る'); all[on].push(...r.frames); await fresh(); }
    for (const on of [true, false]) { const s = all[on].sort((a, b) => a - b), q = (k) => s[Math.floor(s.length * k)].toFixed(1); console.log(`玉を${on ? '出す' : '出さない'}: ${s.length}コマ 中央 ${q(0.5)}ms・遅い1割 ${q(0.9)}ms・遅い1分 ${q(0.99)}ms・33ms超 ${(s.filter((x) => x > 33.5).length / s.length * 100).toFixed(1)}%`); } }
  else for (const [key, who, what] of [['attack', 'ally', '攻撃'], ['guard', 'foe', '防ぐ番']]) if (ONLY.includes(key)) { // 2回とも、同じ戦いの同じ番を、同じ曲の同じ所で演奏する。戦いとくじを作り直すと譜面が替わり、ノーツの数が違って比べられない事がある
    await fresh(); await until(who); const same = await ev(() => JSON.stringify(BEAT_QUEST_STORE.get().battle)); const again = async () => { await ev(async (t) => { const S = BEAT_QUEST_DRAW, was = window.__mhPlayed; S.next = { ...was, state: 'ok', tries: 0 }; await Audio_.prepareQuestClip(was.clip, {}); await BEAT_QUEST_STORE.update(() => ({ battle: JSON.parse(t) })); }, same); await page.waitForTimeout(400); };
    // 混んだ台では、機械の手が1つ落とす事がある。当てた数がそろうまで、2回を組にして3度まで演奏し直す
    let a = null, b = null; for (let i = 0; i < 3 && !(b && b.hit === a.hit); i++) { if (i) await again(); a = await play(who, true, what); await again(); b = await play(who, false, what); }
    must(a.notes > 5 && a.notes === b.notes, `${what}: 同じ譜面どうしで比べている(ノーツ ${a.notes} / ${b.notes})`);
    must(orbs(a) > 5 && a.now && a.saved !== false, `${what}・出す: 玉 ${orbs(a)}回(ノーツ ${a.notes})`); must(orbs(b) === 0 && !b.now && b.saved === false, `${what}・出さない: 玉 ${orbs(b)}回・設定が残る(${b.saved})`);
    must(rest(a) === rest(b), `${what}: 玉のほかの動きは同じ ${rest(a)}${rest(a) === rest(b) ? '' : ` ≠ ${rest(b)}`}`);
    // 成績は叩いた時刻でも1つ2つ動くので、2回の成績を比べず、それぞれ「その演奏の判定の数から、ゲームの計算で出る成績」とぴったり同じかを見る。当てた数は2回とも同じ
    must(a.hit > 5 && a.hit === b.hit && a.all === a.notes && b.all === b.notes, `${what}: 当てた数は同じ(${a.hit} / ${b.hit}・ノーツ ${a.all} / ${b.all})`);
    must(a.rate === a.calc && b.rate === b.calc && (a.jc !== b.jc || a.rate === b.rate), `${what}: 成績は、玉を出しても出さなくても、叩いた判定だけで決まる(出す ${a.rate}=${a.calc} ${a.jc}・出さない ${b.rate}=${b.calc} ${b.jc})`); }
});

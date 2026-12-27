#!/usr/bin/env node
// ビートクエスト: 番の演奏の曲が読めない・届かない時に、戦いへ戻れるか・やり直せるか(2026-12-27。「この番をやり直す」だけで、つながらないままだと出られなかった)。
//   node tools/mode/beat-quest-audio-fail-check.js [--size 390x844] [--only attack,guard,first,lap,train,slow] [--shots <フォルダ>]
//   曲の読み込みだけを断って(slow は、返事をしないまま)窓を出し、①何度やり直しても固まらない ②「クエストへ戻る」で同じ番のまま戦いへ戻り、体力・ガッツ・記録が変わらない
//   ③つながった後は、続きから演奏できる を見る
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, wait, click, has, coach, begin, fresh, tough, until, notes, shot, HANDS, ATK, DEF, argOf }) => {
  const ONLY = argOf('--only', 'attack,guard,first,lap,train,slow').split(',');
  let net = 'ok', cut = 0; const held = [];
  await page.route((u) => /\.(mp3|m4a|aac|ogg|wav)$/i.test(u.pathname), (r) => { if (net === 'ok') return r.fallback(); cut += 1; if (net === 'hang') { held.push(r); return undefined; } return r.abort('internetdisconnected'); });
  const online = async () => { net = 'ok'; for (const r of held.splice(0)) await r.abort('internetdisconnected').catch(() => {}); };
  const forget = () => ev(() => { beatQuestSongLeave(); Audio_.dropQuestParts(); }); // 先に用意した曲を捨てる(次の番の曲を先に読んでいて、前の曲も控えに持っているため)
  const snap = () => ev(() => { const s = BEAT_QUEST_STORE.get(), b = s.battle; return JSON.stringify({ hp: b.members.map((m) => [m.hp, m.guts, m.x]), foe: b.foe.hp, log: b.log.length, round: b.round, over: b.over, key: beatQuestSceneKey(b), exp: s.party.members.map((m) => m.exp), saved: Object.keys(localStorage).filter((k) => /^mh_beat_quest/.test(k)).sort().map((k) => k + localStorage.getItem(k)).join('|').length }); });
  // くじが、後ろで流している曲(地図の Emerald Rush など)を引くと、もう全部が手元にあるので、断っても鳴って窓が出ない(ゲームとしては正しい)。
  //   29曲に1つなので、たまに赤になっていた(2026-12-27 に CI で2回続いた)。手元に無い曲を引き直しておく
  const elsewhere = () => ev(() => { const b = BEAT_QUEST_STORE.get().battle, S = BEAT_QUEST_DRAW, key = beatQuestDrawKey(b), held = new Set(Object.values(BEAT_QUEST_BGM)), here = (id) => held.has((beatQuestSongTrack(id) || {}).bgmTrackId); if (S.spare && here(S.spare.songId)) S.spare = null; if (S.next && S.next.key === key && !here(S.next.songId)) return; let t = beatQuestDraw(b); for (let i = 0; i < 200 && here(t.songId); i++) t = beatQuestDraw(b); if (here(t.songId)) throw new Error('手元に無い曲を引けない'); S.next = { ...t, tries: 9, state: 'bad', clip: beatQuestClipOf(t.songId, t.k) }; });
  const WIN = { fail: ['[data-bq-audio-error]', '[data-bq-audio-retry]', '[data-bq-audio-exit]'], slow: ['[data-rhythm-audio-wait]', '[data-rhythm-audio-retry]', '[data-rhythm-audio-exit]'] };
  const lost = async (start, who, what, n = 3) => {
    const sel = who === 'ally' ? ATK : DEF, slow = what === '遅い時'; await online(); await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); net = slow ? 'hang' : 'fail'; cut = 0; await forget(); await start(); await tough(); await until(who); // 戦いの前から電波が無い形。戦いの途中で切れた時は、控えの曲で続けられる
    for (let i = 0; i < 80 && !(await has(sel)); i++) { await coach(); await page.waitForTimeout(150); }
    await elsewhere(); const before = await snap(); await begin(sel, what); void (async () => { for (let i = 0; i < 40; i++) { await ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()).catch(() => {}); await page.waitForTimeout(250).catch(() => {}); } })();
    const [ERR, RETRY, EXIT] = WIN[slow ? 'slow' : 'fail'], open = await wait(ERR, 30000).then(() => true, () => false); if (!open) { await shot(`${what}-窓なし`); const now = await ev(() => { const S = BEAT_QUEST_DRAW, b = BEAT_QUEST_STORE.get().battle, on = (q) => !!document.querySelector(q); return JSON.stringify({ 控え: Object.keys(beatQuestKeptSecs()), 次: S.next && [S.next.songId, S.next.state], 演奏: on('[data-rhythm-play-area]'), 戦い: on('[data-beat-quest-battle]'), 待つ窓: on('[data-rhythm-audio-wait]'), 案内: on('[data-beat-quest-play-gate-next]'), 記録: b && b.log.length }); }); await online(); return must(false, `${what}: 曲を断ったのに、知らせの窓が出ない(断った ${cut}回)その時 ${now}`); }
    let again = 0; for (let i = 0; i < n; i++) { await click(RETRY); await page.waitForTimeout(200); if (await wait(ERR, 30000).then(() => true, () => false)) again += 1; }
    must(again === n, `${what}: 続けて${n}回やり直しても、窓に戻る(${again}回・断った ${cut}回)`); await shot(what);
    const exit = await has(EXIT); must(exit, `${what}: 戻るボタンが${exit ? 'ある' : '無い'}(窓のボタン ${await ev((s) => [...document.querySelectorAll(s + ' button')].map((b) => b.innerText).join('・'), ERR)})`);
    if (exit) { await click(EXIT); const b = await wait('[data-beat-quest-battle]', 10000).then(() => true, () => false); await page.waitForTimeout(500); const after = await snap(); must(b && after === before, `${what}: 戦いへ戻り、体力・ガッツ・記録は同じ${after === before ? '' : ` ${before} ≠ ${after}`}`);
      await online(); await begin(sel, what); }
    else { await online(); await click(RETRY); }
    await ev(HANDS, [0, await notes()]); await wait('[data-beat-quest-battle]', 60000); await page.waitForTimeout(400); const end = JSON.parse(await snap()); must(end.log > JSON.parse(before).log, `${what}: つながった後、続きから演奏できて番が進む`);
  };
  const five = () => fresh(), first = () => fresh(1);
  const lap = async () => { must(await ev(() => beatQuestLapBegin(5, 2)), '周回を始める'); await wait('[data-beat-quest-battle]'); }, train = async () => { must(await ev(() => beatQuestTrainBegin(beatQuestTrainSpot('c1_windmill'), 2, 4, '')), '修行を始める'); await wait('[data-beat-quest-battle]'); };
  if (ONLY.includes('attack')) await lost(five, 'ally', '攻撃');
  if (ONLY.includes('guard')) await lost(five, 'foe', '防ぐ番');
  if (ONLY.includes('first')) { await ev(() => localStorage.setItem('mh_beat_quest_tutorial_v2', JSON.stringify({ v: 1, seen: [] }))); await lost(first, 'ally', '第1話の案内の番'); }
  if (ONLY.includes('lap')) await lost(lap, 'ally', '周回');
  if (ONLY.includes('train')) await lost(train, 'ally', '修行');
  if (ONLY.includes('slow')) await lost(five, 'ally', '遅い時', 1);
});

#!/usr/bin/env node
// 戦利品の受け取りと、話の続きの記録(mh_beat_quest_open_resume_v1)がそろうかを、本物の画面と本物の保存で確かめる(2026-12-28)。
//   node tools/mode/beat-quest-loot-record-check.js [--size 390x844] [--shots <フォルダ>]
// 書く途中で止まった時の形は beat-quest-commit-check.js の「話の戦利品」が全部の位置で試す
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, ev, wait, fresh, must, shot }) => {
  const EP = 10; // 土台の記録では、第10話だけがまだ終わっていない
  const calm = () => page.waitForFunction(() => !document.querySelector('[data-beat-quest-cut]') && !BEAT_QUEST_CUT.on, null, { timeout: 30000 }); // 切り替えの演出が残っている間に次へ進めると、演出の裏の仕事が戦いを書き直し、記録と食い違う
  const settle = () => page.waitForTimeout(250);
  const rec = () => ev(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_resume_v1') || 'null'));
  const bag = () => ev(() => BEAT_QUEST_STORE.get().gear.items.length);
  const run = () => ev(() => { const b = BEAT_QUEST_STORE.get().battle; return b && { step: b.run.step, over: b.over, drop: (b.run.drop || []).slice(), taken: b.run.dropTaken || '', offers: (b.run.armorOffers || []).length, seed: b.run.seed, exp: b.run.exp }; });
  // 戦いに勝つ。決着の計算と保存は本物。候補は決めた品にする(くじで変わらないように)
  const win = (drop) => ev((d) => BEAT_QUEST_STORE.update((s) => { const b = beatQuestRunSettle({ ...s.battle, over: 'win', foe: { ...s.battle.foe, hp: 0 } }), r = b.run; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); const next = { ...b, run: { ...r, ...(r.replayDrops ? {} : { drop: d, armorOffers: undefined }) } }; return beatQuestTurnResolve(s, next); }), drop);
  const next = () => ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: beatQuestRunNext(s.battle, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, true)) })));
  const take = (id) => ev((x) => { const r = BEAT_QUEST_STORE.get().battle.run; return beatQuestTakeDrop(x, r.replayDropIndex, r.seed); }, id);
  // 画面の中の戦いを手放し、端末の記録から組み直す
  const again = (no = EP) => ev(async (n) => { await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); const s = BEAT_QUEST_STORE.get(), x = await beatQuestResumeFor(n, s.story, s.starter); return !!x && beatQuestResumeGo(x); }, no);
  const A = ['traveler_scarf', 'bell_charm', 'kiki_ribbon_n'], B = ['mu_horn', 'heal_flower', 'gamble_ring'];
  const close = () => ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })));
  const start = async () => { await close(); await ev(() => BEAT_QUEST_RESUME.edit(() => null)); await fresh(EP); }; // 「続きから / 最初から」を聞かれないように、前の記録を消してから

  // ① 選ぶ前: 選ぶ所から始まる
  await fresh(EP); await win(A); await settle();
  let r = await rec(); must(r && r.step === 0 && r.drop?.join() === A.join(), '勝った時に、選ぶ前の戦利品も覚える');
  must(await again() && (await run()).drop.join() === A.join() && (await run()).over === 'win', '選ぶ前から始めると、同じ候補を選ぶ所に戻る'); await wait('[data-beat-quest-drops]'); await shot('resume-pick');
  // ② 受け取った後
  const n0 = await bag(); await ev((x) => { const q = BEAT_QUEST_STORE.get().battle.run, go = () => beatQuestTakeDrop(x, q.replayDropIndex, q.seed); return Promise.all([go(), go(), go()]); }, A[0]); must(await bag() === n0 + 1, '続けて押しても1つだけ増える');
  r = await rec(); must(r && r.step === 0 && !r.drop, '受け取った時に、続きの記録も選び終えた形になる');
  must(await again() && !(await run()).drop.length && await bag() === n0 + 1, '受け取った後から始めると、選ぶ所は出ない');
  // ③ 受け取らない
  await calm(); await next(); await settle(); must((await rec()).seen === 1, '次の戦いが始まると、間の場面は見終えた形になる');
  await win(B); await settle(); await ev(() => { const q = BEAT_QUEST_STORE.get().battle.run; return beatQuestSkipDrop(q.replayDropIndex, q.seed); }); r = await rec();
  must(r.step === 1 && !r.drop && await again() && !(await run()).drop.length && await bag() === n0 + 1, '受け取らない: 持ち物はそのまま、記録は選び終えた形');
  // ④ 前の形の戦いが残っている画面
  await start(); await win(A); await settle(); const old = await ev(() => { window.__old = BEAT_QUEST_STORE.get().battle; return true; }), n1 = await bag();
  await take(A[1]); await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: window.__old }))); must(old && !(await rec()).drop, '決め終えた記録は、前の形に戻らない');
  await take(A[1]); must(await bag() === n1 + 1 && (await run()).taken === 'skip', '記録の上で決め終えた戦いは、次へ進むだけ');
  // ⑤ 書けない時: 何も増えず、選び直せる
  await start(); await win(A); await settle(); const n2 = await bag();
  const shut = (on) => ev((x) => { const P = Storage.prototype; if (!window.__set) window.__set = P.setItem; P.setItem = x ? function (k, v) { if (/^mh_beat_quest_/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return window.__set.call(this, k, v); } : window.__set; }, on);
  await shut(true); const got = await take(A[0]); await shut(false); const q5 = await run();
  if (got) must(false, '書けない時に、受け取れたと答えた'); else must(await bag() === n2 && !q5.taken && (await rec()).drop?.length === 3, '書けない時は増えず、選ぶ前のまま');
  must(await take(A[0]) && await bag() === n2 + 1, '書けるようになれば受け取れる');
  // ⑥ 満杯: 受け取れないまま、選ぶ前の形で残る
  await start(); await ev(() => BEAT_QUEST_STORE.update((s) => ({ gear: { ...s.gear, items: Array.from({ length: BEAT_QUEST_GEAR_MAX }, (_, i) => ({ uid: `f${i}`, base: 'kiki_ribbon_n', rarity: 'N', insc: [] })) } }))); await win(A); await settle(); const n3 = await bag();
  must(!(await take(A[0])) && await bag() === n3 && (await rec()).drop?.length === 3 && await again() && (await run()).drop.length === 3, '持ち物が上限の時は増えず、始め直しても選ぶ所に戻る');
  await ev(() => BEAT_QUEST_STORE.update((s) => ({ gear: { ...s.gear, items: s.gear.items.slice(0, 2) } })));
  // ⑦ 武器・段のある防具
  await start(); const wid = 'w:Mocchi:stick:U:guard', wn = () => ev(() => BEAT_QUEST_STORE.get().weapons.items.length), w0 = await wn(); await win([wid, 'heavy_shield']); await settle(); await take(wid); await again(); must(await wn() === w0 + 1 && !(await run()).drop.length, '武器も1本だけ増え、選び終えた形になる');
  // ⑧ 話の終わり
  await calm(); await next(); await win(A); await settle(); r = await rec(); must(r.at === 'run' && r.step === 1 && r.drop?.length === 3, '2戦目の選ぶ前も覚える');
  await ev(() => { window.__old = BEAT_QUEST_STORE.get().battle; }); await take(A[0]); await next(); const n4 = await bag(); await win(B); await settle(); r = await rec(); must(r.at === 'done' && r.step === 1 && r.drop?.join() === B.join(), '話の終わり: 続きは無くなり、終わりの戦利品の候補を覚える');
  // 選ばずに閉じた: 地図を開くと、選ぶ所から。経験値・話の進み・ほかの保存は変わらない
  const others = () => ev(() => JSON.stringify(Object.keys(localStorage).filter((x) => x.startsWith('mh_beat_quest_') && x !== 'mh_beat_quest_open_resume_v1').sort().map((x) => [x, localStorage.getItem(x)])));
  const back = async () => { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null, last: null }))); await wait('[data-beat-quest-map]').catch(() => {}); for (let i = 0; i < 20; i++) { if (await run()) return true; await page.waitForTimeout(100); } return false; }; // 地図が開くと、画面が自分で組み直す
  await ev(() => beatQuestStoryMark('cleared', 10)); const had = await others(), last = await run();
  must(await back() && ((q) => q.drop.join() === B.join() && !q.taken && q.seed === last.seed && q.exp === last.exp)(await run()), '選ばずに閉じても、次に開くと同じ候補を選ぶ所から'); await wait('[data-beat-quest-loot-ready]');
  must(!(await ev(() => !!document.querySelector('[data-beat-quest-grow],[data-beat-quest-result-reload-note]'))) && await others() === had && await bag() === n4, '経験値の場面と、消える注意は出ない・ほかの保存は変わらない'); await shot('resume-end');
  // よその窓に残っていた2戦目は、もう決め終えている
  await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: window.__old }))); await take(A[1]); { const n = await bag(), t = (await run()).taken, d = (await rec()).drop;
    must(n === n4, `前の戦いの残りを受け取ろうとしても、増えない(${n4} → ${n})`); must(t === 'skip', `前の戦いの残りは、決め終えた印になる(${t || '印なし'})`); must(d?.join() === B.join(), `終わりの戦利品の候補は、そのまま残る(${(d || []).join('・')})`); }
  must(await back(), 'もう一度、選ぶ所から'); await take(B[0]); r = await rec();
  must(await bag() === n4 + 1 && r.at === 'done' && r.step === 2 && !r.drop && !(await again()) && !(await back()), '終わりの戦利品を受け取ると、決め終えた形になり、続きは出ない');
  await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })));
  // ⑨ 記録を持たない戦い(クリア済みの話・修行・今週のボス)は、記録に触らず、受け取りは1回だけ
  const keep = JSON.stringify(await rec());
  for (const [name, more] of [['クリア済みの話', { story: 3, firstClear: false }], ['修行', { train: 'x', story: undefined, firstClear: undefined }], ['今週のボス', { story: undefined, train: undefined, firstClear: undefined }]]) {
    await fresh(3); await ev(([d, m]) => BEAT_QUEST_STORE.update((s) => { const b = { ...s.battle, over: 'win', foe: { ...s.battle.foe, hp: 0 }, run: { ...s.battle.run, ...m, replayDrops: undefined, replayDropIndex: undefined, replayPlan: undefined, settled: s.battle.run.step, drop: d, dropTaken: '' } }; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return { battle: b }; }), [A, more]);
    const n = await bag(), id = A[2]; await Promise.all([take(id), take(id)]); must(await bag() === n + 1 && JSON.stringify(await rec()) === keep, `${name}: 1つだけ増え、続きの記録はそのまま`); await close();
  }
  // ⑩ 前の版の記録・使えない値
  const base = { v: 1, at: 'run', no: EP, tier: 2, seed: 5, step: 0, seen: 0, exp: 20, foes: ['Ham', 'Ham', 'Golem'], team: [{ k: 'Mocchi', hp: 1 }] };
  const shape = (x) => ev((v) => JSON.stringify(beatQuestResumeNormalize(v)), x);
  must(await shape(base) === JSON.stringify(base), '前の版の記録は、そのまま読める');
  for (const [name, drop, want] of [['字', 'x', undefined], ['空', [], undefined], ['知らない品', ['no_such'], undefined], ['まざり', ['no_such', 3, null, A[0]], [A[0]]]]) must(JSON.stringify(JSON.parse(await shape({ ...base, drop, armorOffers: [{ base: 'x' }, null, 5] })).drop) === JSON.stringify(want), `候補の値が ${name} でも、読める所だけ使う`);
  must(await shape({ v: 1, at: 'done', no: EP, seed: 1, step: 1, tier: 2, drop: ['no_such'] }) === JSON.stringify({ v: 1, at: 'done', no: EP, seed: 1, step: 1 }) && JSON.parse(await shape({ v: 1, at: 'done', no: EP, seed: 1, step: 1, tier: 2, exp: 'x', drop: [A[0], 3] })).exp === 0, '終わりの候補も、読める所だけ使う');
  must(await shape({ v: 1, at: 'done', no: 'x', seed: 1, step: 1 }) === 'null', '終わった形の値が使えない時は、記録なし');
  // ⑪ 顔と名前が出るのは、仲間になったモンスターだけ(3体そろうまで、まだ仲間でないモンスターを出さない)。戦いの中と、話を終えた画面の両方で見る
  await fresh(5); const was = await ev(() => BEAT_QUEST_STORE.get().starter), all = await ev(() => BEAT_QUEST_STORE.get().party.members.map((m) => [m.sp, m.name || beatQuestMonName(m.sp)]));
  for (const n of [1, 2, 3]) for (const end of [false, true]) {
    await ev(([k, e, d, w]) => { const s = BEAT_QUEST_STORE.get(), b = s.battle, starter = { ...w, joined: s.party.members.slice(1, k).map((m) => m.sp) }, field = beatQuestFieldParty(s.party, starter).members.map((m) => m.sp), step = e ? b.run.foes.length - 1 : 0;
      const nb = { ...b, members: b.members.filter((m) => field.includes(m.sp)), over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, step, settled: step, ended: e, drop: d, dropTaken: '', seed: b.run.seed + 1 } }; window.__full = window.__full || b; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(nb); return BEAT_QUEST_STORE.update(() => ({ starter, battle: nb, last: e ? { won: true, dealt: 1, exp: 0 } : null })); }, [n, end, A, was]);
    for (let i = 0; i < 80 && !(await ev(() => !!document.querySelector('[data-beat-quest-loot-ready]'))); i++) { await ev(() => document.querySelector('[data-beat-quest-grow]')?.click()); await page.waitForTimeout(100); }
    await ev((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), A[0]); await page.waitForTimeout(200);
    const o = await ev(() => ({ faces: [...document.querySelectorAll('[data-beat-quest-loot]')].map((c) => c.querySelectorAll('.f img').length), rows: document.querySelectorAll('[data-beat-quest-loot-fit]').length, back: document.querySelectorAll('.bqlo-scene .m,.bqp-allies .f').length, text: document.querySelector('.bqlo-paper').innerText })), names = all.filter(([, name]) => o.text.includes(name)).length;
    must(o.faces.length === 3 && o.faces.every((x) => x === n) && o.rows === n && o.back === n && names === n, `仲間が${n}体の時、${end ? '話を終えた画面' : '戦いの中'}に出る顔と名前も${n}体だけ${names === n && o.rows === n && o.back === n ? '' : ` — ${JSON.stringify(o)}`}`);
    await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: window.__full, last: null })));
  }
  await ev((v) => BEAT_QUEST_STORE.update(() => ({ starter: v, battle: null, last: null })), was);
});

#!/usr/bin/env node
// 経験値の場面とレベルアップの場面(39-beat-quest-lvup.jsx・社長 r1226-334・345)が、本物の画面で正しく出ること
//   1. 物語・クエストバトル・ビートラッシュの勝ちの後に、結果より先に1回だけ出る。だれも上がらない時も出て、約1.5秒で終わる
//   2. 上がった時は、ゲージが満ちてから、上がったモンスターだけが LEVEL UP へ進み、最後の Lv・能力・総合力が計算と同じ
//   3. 場面が作れない端末(描く面・動き)でも、必ず結果へ進む
//   4. 押すと飛ばせる・同じ結果を開き直しても二度出ない・「演出」なしで、だれも上がらない時は出ない / 経験値の計算と保存は変えない
//   node tools/mode/beat-quest-grow-check.js [--size 844x390]
'use strict';
require('./lib/beat-quest-battle-page')(async ({ page, must, ev, has, W, H }) => {
  const SC = '.bqlu.on', gone = async (ms) => { for (let i = 0; i < ms / 50; i++) { if (!(await has('.bqlu'))) return true; await page.waitForTimeout(50); } return false; };
  const wait = async (sel, ms = 9000) => { for (let i = 0; i < ms / 50; i++) { if (await has(sel)) return true; await page.waitForTimeout(50); } return false; };
  // up … 上がる体の番号。上がる子は次の Lv の3つ手前・ほかは Lv 30 の始め
  const seed = (up) => ev((u) => BEAT_QUEST_STORE.update((x) => ({ battle: null, party: { ...x.party, members: x.party.members.map((m, i) => ({ ...m, exp: u.includes(i) ? beatQuestExpAtLv(6 + i) - 1 : beatQuestExpAtLv(30) + 5 })) } })), up);
  const exps = () => ev(() => BEAT_QUEST_STORE.get().party.members.map((m) => m.exp)), lvs = () => ev(() => BEAT_QUEST_STORE.get().party.members.map((m) => beatQuestLevelOf(m.exp).lv));
  const see = () => ev(() => { const e = document.querySelector('.bqlu'), t = (q) => [...e.querySelectorAll(q)].map((x) => x.textContent.trim()); return { all: e.querySelectorAll('.ga .u').length, up: t('.up .nm'), lv: t('.up .new'), old: t('.up .old b'), left: t('.ga .left b'), force: t('.up .fo b'), xp: t('.ga .xp b')[0], box: [...e.querySelectorAll('.up .tx,.up .ttl,.up .fo,.up li b,.ga .tx,.ga .xp p')].filter((x) => { for (let n = x; n && n !== e; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 0.6) return false; const r = beatQuestCoachRectOf(x), o = beatQuestCoachRectOf(e); return r.width && (r.left < o.left - 1 || r.right > o.right + 1 || r.top < o.top - 1 || r.bottom > o.bottom + 1); }).map((x) => { const r = beatQuestCoachRectOf(x), o = beatQuestCoachRectOf(e); return `${x.closest('.lay').className} ${x.className || x.tagName} 左${Math.round(r.left - o.left)} 右${Math.round(o.right - r.right)} 上${Math.round(r.top - o.top)} 下${Math.round(o.bottom - r.bottom)}`; }) }; });
  const lap = async () => { // クエストバトルを、オートで終わりまで
    await ev(() => beatQuestLapBegin(1, 2)); for (let i = 0; i < 40; i++) { const w = await ev(async () => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.run.ended) return 'end'; if (b.over) { await beatQuestLapGo(); return ''; } await BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 2 } } })); await beatQuestAutoDo(); return ''; }); if (w === 'end') break; await page.waitForTimeout(120); }
    return wait(SC, 15000);
  };
  // 物語: 終わった戦いの形を作って、結果へ
  const story = async (exp, shared) => { await ev(async ([e, s]) => { const st = BEAT_QUEST_STORE.get(), boss = beatQuestStoryBossOf(5), b = beatQuestRunStart({ party: beatQuestFieldParty(st.party, st.starter), boss, tier: 2, seed: Math.floor(Math.random() * 1e6), equip: beatQuestEquipOf(st, true), progression: true }), n = b.run.foes.length - 1; await BEAT_QUEST_STORE.update((x) => ({ party: { ...x.party, members: x.party.members.map((m) => ({ ...m, exp: m.exp + e })) }, last: { won: true, dealt: 900, exp: e, story: 5 }, battle: { ...b, over: 'win', foe: { ...b.foe, ...b.run.foes[n], hp: 0 }, log: [], run: { ...b.run, story: 5, ch: 1, step: n, settled: n, ended: true, drop: [], dropTaken: 'x', exp: e, farmExp: s } } })); }, [exp, shared]); return wait(SC); };

  await seed([]); must(await story(18, 6), '物語: だれも上がらない時も、経験値の場面が出る'); let t = Date.now(), r = await see();
  must(r.all === 3 && !r.up.length && /18/.test(await ev(() => document.querySelector('.bqlu').getAttribute('aria-label'))) && (await has('.bqlu .xp small')), `3体が並び、入った経験値と共有経験値が出る・LEVEL UP は無い(${r.all}体)`);
  must(!(await has('[data-beat-quest-run-result]')), '結果の画面は、まだ出ない'); must(await gone(6000) && await has('[data-beat-quest-run-result]'), `場面が終わると結果が出る(${Date.now() - t}ms)`);
  await page.waitForTimeout(300); must(!(await has('.bqlu')), '結果の後に、もう一度は出ない');

  await seed([0, 2]); const l0 = await lvs(); must(await story(18, 0), '物語: 2体が上がる'); t = Date.now(); let mid = null, end = null; for (let i = 0; i < 200 && await has('.bqlu'); i++) { const s = await see().catch(() => null); if (s) { if (!mid && s.left[0] === '0' && s.left[2] === '0') mid = s; end = s; } await page.waitForTimeout(40); }
  const l1 = await lvs(), F = await ev(() => { const S = BEAT_QUEST_STORE.get(); return beatQuestForceRows(S).map((x) => x.v); }), num = (v) => Number(String(v).replace(/\D/g, ''));
  must(!!mid && mid.lv.join() === [l0[0], l0[2]].join(), `ゲージが満ちた時は、まだ前の Lv(${mid ? mid.lv.join('・') : 'なし'})`);
  must(!!end && end.up.length === 2 && end.old.map(num).join() === [l0[0], l0[2]].join() && end.lv.map(num).join() === [l1[0], l1[2]].join() && l1[0] > l0[0], `上がった2体だけが Lv.${l0[0]}→${l1[0]}・Lv.${l0[2]}→${l1[2]} になる(${end ? end.lv.join('・') : 'なし'})`);
  must(!!end && (!end.force.length || end.force.map(num).join() === [F[0], F[2]].join()), `総合力は計算と同じ(${end ? end.force.join('・') : ''})`); const out = [...(mid ? mid.box : ['なし']), ...(end ? end.box : ['なし'])]; must(!out.length, `字と札が画面からはみ出さない ${out.slice(0, 4).join(' / ')}`);

  await seed([0]); must(await story(18, 0), '1体が上がる'); await page.waitForTimeout(450); await page.mouse.click(W / 2, H / 2); t = Date.now(); must(await gone(1500) && await has('[data-beat-quest-run-result]'), `押すと、すぐ結果へ進む(${Date.now() - t}ms)`);
  must(/Lv UP/.test(await ev(() => (document.querySelector('[data-beat-quest-result-exp] .up.on') || {}).textContent || '')), '結果の経験値の行は、動き終わった形で Lv UP の印が出る');

  await seed([0, 1, 2]); const e0 = await exps(); must(await lap(), 'クエストバトル: 場面が出る'); r = await see(); must(r.up.length === 3, `3体とも上がる時は1つの場面にまとめる(${r.up.length}体)`); await gone(8000); const e1 = await exps(), sum = await ev(() => BEAT_QUEST_STORE.get().battle.run.sum.exp); must(e1.every((v, i) => v === e0[i] + sum), `経験値の保存は、もらった分だけ(+${sum})`);

  await seed([1]); await ev(async () => { const song = RHYTHM_SONGS.find((x) => x.songId === 'lamia') || RHYTHM_SONGS[0], d = RHYTHM_PLAY_DIFFICULTIES.find((x) => x.id === 'HARD'), c = beatQuestRushConfig(5, song, d); for (let i = 0; i < c.quest.rush.notes; i++) beatQuestRushOnJudge(c.quest, i % 5 ? 'MARVELOUS' : 'MISS', false); await beatQuestRushDone({}, c.quest); const h = document.createElement('div'); h.id = 'rush-check'; h.style.cssText = 'position:fixed;inset:0;z-index:30000'; document.body.append(h); window.__rr = ReactDOM.createRoot(h); window.__rr.render(React.createElement(BeatQuestRushResult, { last: BEAT_QUEST_RUSH_LAST.v, onAgain() {}, onPick() {}, onBack() {} })); });
  must(await wait(SC), 'ビートラッシュ: 場面が出る'); r = await see(); must(r.all === 3 && r.up.length === 1 && await ev(() => document.querySelector('[data-bqrr]').dataset.bqrr === 'wait'), '上がった1体だけが LEVEL UP・結果はまだ始まらない'); must(await gone(8000) && await wait('[data-bqrr=ready]', 3000), '場面の後に、結果が始まる'); await ev(() => { window.__rr.unmount(); document.getElementById('rush-check').remove(); });

  // 場面が作れない端末でも、エラーの画面にならず、必ず結果へ進む(結果は全部この場面の後に出る)。描く面が無い … iPhone で面の合計が多すぎる時の形
  for (const [what, brk] of [['描く面が作れない', 'ctx'], ['動きが作れない', 'anim'], ['描く面も動きも作れない', 'both']]) for (const [who, up, calm] of [['上がらない', [], false], ['上がる', [0], false], ['動きを減らす・上がる', [0], true]]) {
    await page.emulateMedia({ reducedMotion: calm ? 'reduce' : 'no-preference' }); await seed(up);
    await ev((k) => { const C = HTMLCanvasElement.prototype, E = Element.prototype, g = C.getContext, a = E.animate; window.__fix = () => { C.getContext = g; E.animate = a; }; window.__hit = 0; const mine = (x) => !!x.closest('.bqlu'); if (k !== 'anim') C.getContext = function (...z) { if (mine(this)) { window.__hit++; return null; } return g.apply(this, z); }; if (k !== 'ctx') E.animate = function (...z) { if (mine(this)) { window.__hit++; throw new Error('検査: 動きが作れない'); } return a.apply(this, z); }; }, brk);
    const shown = await story(18, 0), out = await gone(8000), res = await has('[data-beat-quest-run-result]'), hit = await ev(() => { window.__fix(); return window.__hit; }), err = await ev(() => /エラーが起きました/.test(document.body.innerText));
    must((shown || out) && out && res && !err && (hit > 0 || (calm && brk === 'anim')), `${what}時(${who}): 結果へ進む${hit ? '' : '(作る所を通らない形)'}`);
  }
  await page.emulateMedia({ reducedMotion: 'no-preference' });

  await ev(() => { BEAT_QUEST_FX_LEN.pick = () => 'none'; }); await seed([]); must(!(await Promise.race([story(18, 0), page.waitForTimeout(1500).then(() => false)])) && await has('[data-beat-quest-run-result]'), '「演出」なしで、だれも上がらない時は、すぐ結果');
  await seed([0]); must(await story(18, 0) && await gone(6000), '「演出」なしでも、上がった時は動かない形で出る');
});

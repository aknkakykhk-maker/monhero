#!/usr/bin/env node
// 総合力(39-beat-quest-force.jsx・社長 r1223-895)と、敵の技の幅(39-beat-quest-foe-set.jsx・896・901・906・907)の検査。計算だけ・保存なし
//   node tools/mode/beat-quest-force-check.js
'use strict';
const { Q } = require('./beat-quest-measure.js'); let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
const TEAM = ['Mocchi', 'Tiger', 'Suezo'], FORMS = Object.keys(Q.BEAT_QUEST_ARM_ROLES), expOf = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l); return e; };
// rows … 1体目が持つ武器
const team = (lv, rows, slots = 4) => { const members = TEAM.map((sp) => ({ sp, exp: expOf(lv) })), arms = Q.beatQuestNormalizeArms({ items: rows.map((r, i) => ({ uid: `a${i}`, form: 'spear', rarity: 'N', tier: 1, plus: 0, dup: 0, ...r })) }); return Q.beatQuestForceTeam({ members, bank: {}, techs: {} }, { gear: { items: [] }, loadout: {}, arms, armSlots: slots, armWield: { [Q.beatQuestMemberKey(members[0])]: Array.from({ length: 4 }, (_, i) => (rows[i] ? `a${i}` : null)) } }); };
const f = (...a) => Q.beatQuestForceOf(team(...a)[0]);
ok('Lv が上がるほど高い(1〜40)', Array.from({ length: 39 }, (_, i) => f(i + 2, [{}]) > f(i + 1, [{}])).every(Boolean));
ok('同じ武器は、鍛える(+)・レア度・重ね・装備ランクのどれを上げても下がらない(24種)', FORMS.length === 24 && FORMS.every((form) => { const b = f(5, [{ form }]); return [{ plus: 1 }, { plus: 5 }, { rarity: 'U' }, { rarity: 'L' }, { dup: 1 }, { tier: 2 }].every((x) => f(5, [{ form, ...x }]) >= b) && f(5, [{ form, plus: 5, rarity: 'L' }]) > b; }));
ok('武器を1本足すと必ず高くなる(弱い武器でも・強い武器を持った後でも)', FORMS.every((form) => [[{}], [{ plus: 10, rarity: 'L' }], [{ plus: 10, rarity: 'L' }, { form: 'axe', plus: 10 }, { form: 'bell' }]].every((rows) => f(8, [...rows, { form }]) > f(8, rows))));
{ // 種類の違う武器へ替えても、画面に出る威力が上がるなら総合力は下がらない(窓口 12/27)。味方だけを助ける技は威力が無いので比べない
  const hits = FORMS.flatMap((form) => [{}, { plus: 6 }, { rarity: 'L' }, { tier: 3 }, { rarity: 'U' }, { rarity: 'R' }, { tier: 5 }, { tier: 9 }, { tier: 13 }].map((x) => { const m = team(6, [{ form, ...x }])[0], t = Object.values(m.wt)[0], W = Q.beatQuestArmStatOf({ form, rarity: 'N', tier: 1, plus: 0, ...x }); for (const [k, v] of [['atk', W.atk], ['pow', W.atk], ['wise', W.atk], ['hpMax', W.hp], ['tough', W.def], ['speed', W.spd]]) m[k] -= v; /* 武器の能力(r1226-590)は種類で違うので、外して技の分だけを比べる */ return { n: `${form}${JSON.stringify(x)}`, p: t.help ? 0 : t.power, f: Q.beatQuestForceOf(m) }; })).filter((x) => x.p > 0).sort((a, b) => a.p - b.p || a.f - b.f), odd = hits.filter((x, i) => i && x.p > hits[i - 1].p && x.f < hits[i - 1].f).map((x) => x.n);
  ok('威力が上がる持ち替えで、総合力の技の分は下がらない(攻める技の全部の組)', hits.length > 60 && !odd.length, odd.slice(0, 4).join()); }
ok('武器を外すと低くなる・0本でも数字が出る', f(5, []) > 0 && f(5, []) < f(5, [{}]));
{ const m = team(5, [{}])[0], up = (k, r) => Q.beatQuestForceOf({ ...m, [k]: Math.round(m[k] * r) }); ok('ライフ・防御・素早さを上げると高くなる(防具の分)', up('hpMax', 1.1) > Q.beatQuestForceOf(m) && up('tough', 1.2) > Q.beatQuestForceOf(m) && up('speed', 1.5) > Q.beatQuestForceOf(m)); }
{ // 回復の武器の上乗せは、測った強さ(ふつうの武器と替えた時に、隊が何倍強い敵に勝てるか: 鈴は1〜3本とも約1.05倍・笛は1本約1.2倍、2本約1.35倍、3本約1.45倍)に合わせる。測り方は docs/progress/beat-quest-force-hakari-2026-12-26/README.md
  const sum = (forms) => { const members = TEAM.map((sp) => ({ sp, exp: expOf(8) })), items = [], armWield = {}; members.forEach((m, i) => { armWield[Q.beatQuestMemberKey(m)] = ['spear', forms[i], null, null].map((form, s) => (form ? (items.push({ uid: `r${i}${s}`, form, rarity: 'N', tier: 1, plus: 3, dup: 0 }), `r${i}${s}`) : null)); }); return Q.beatQuestForceSum(Q.beatQuestForceTeam({ members, bank: {}, techs: {} }, { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items }), armSlots: 4, armWield })); };
  const S = 'sword', r = (f, n) => sum([0, 1, 2].map((i) => (i < n ? f : S))) / sum([S, S, S]), b = [1, 2, 3].map((n) => r('bell', n)), l = [1, 2, 3].map((n) => r('flute', n));
  ok('回復の武器の上乗せが、測った強さに合う', b.every((x) => x > 0.98 && x < 1.13) /* 前の本体で +10 まで強化した鈴3本が 1.124。技の強さを0凸の土台へ移したので、強化していない鈴も同じ数になる(r1226-948) */ && l[0] > 1.1 && l[0] < 1.3 && l[2] > 1.35 && l[2] < 1.65, `鈴 ${b.map((x) => x.toFixed(2)).join('・')} 笛 ${l.map((x) => x.toFixed(2)).join('・')}`); }
ok('壊れた隊員でも止まらない', [null, {}, { hpMax: NaN, pow: 'x' }].every((m) => Number.isFinite(Q.beatQuestForceOf(m))) && Q.beatQuestForceSum(null) === 0);
{ const n = Array.from({ length: 30 }, (_, i) => Q.beatQuestForceNeed(i + 1, i >= 4 ? 3 : i >= 2 ? 2 : 1)); ok('推奨の総合力は、話が進むほど高い(1〜30)', n.every((v, i) => Number.isFinite(v) && (!i || v > n[i - 1])), n.slice(0, 10).join('→')); }
{ const mk = (run, lv = 5) => Q.beatQuestDanStory({ members: team(lv, [{}]), run }); ok('段の決め手: 物語は話・修行は選んだ Lv の推奨と比べる。今週のボスは null', mk({ story: 5, ch: 1 }).no === 5 && mk({ train: 'x', trainLv: 12, ch: 1 }).no === 12 && mk({ train: 'x', trainLv: 12, ch: 1 }).ratio < mk({ train: 'x', trainLv: 4, ch: 1 }).ratio && mk({ step: 0 }) === null && mk(undefined) === null); }
// はじめから遊ぶ人(修行・武器の強化・防具なし。もらった武器を、本体の渡し方のまま付けた隊)が、第1〜10話の全部で「ふつう」(窓口 12/26)
//   地図と手下の2戦は武器をもらう前、ボスはもらった後。負けてやり直した時は、もらった武器を持ったまま始めからになる
{ const bad = [], seen = [], shown = (r) => r.toFixed(2);
  // drops … 戦いで落ちた武器を、全部の種類1本ずつ持っている人(付けていない)。拾っただけでは「もうもらった」と数えない
  for (const drops of [[], FORMS]) for (const rate of [0.8, 1]) for (const pick of TEAM) {
    const mates = Q.beatQuestStarterMatesOf(pick); let s = { armOk: true, arms: Q.beatQuestNormalizeArms({ items: drops.map((form) => ({ uid: `drop-${form}`, form, rarity: 'U', tier: 1, plus: 0, dup: 0 })), gifts: [] }), armWield: {}, party: { members: [pick, ...mates].map((sp) => ({ sp, exp: 0 })), bank: {}, techs: {} }, starter: { pick, joined: [] } };
    const give = (no, when) => { const r = Q.beatQuestArmGiftGive(s, Q.beatQuestArmGiftLeft(s.arms, no, when).map((g) => [no, g]), no, when === 'before'); if (r) s = { ...s, ...r }; };
    for (let no = 1; no <= 10; no++) {
      s.starter = { pick, joined: mates.slice(0, no >= 5 ? 2 : no >= 3 ? 1 : 0) }; const now = s.party.members.slice(0, (no >= 5 ? 3 : no >= 3 ? 2 : 1));
      const at = (step) => Q.beatQuestDanStory({ members: Q.beatQuestForceTeam({ ...s.party, members: now }, { gear: { items: [] }, loadout: {}, arms: s.arms, armWield: s.armWield, armSlots: Q.beatQuestArmSlotsAt(no) }), run: { story: no, ch: 1, step, foes: [0, 1, 2] } }, s.arms).ratio;
      const before = at(0); give(no, 'before'); const after = at(2), again = at(0); seen.push(before, after, again);
      for (const [k, r] of [['手下', before], ['ボス', after], ['やり直し', again]]) if (Q.beatQuestDanShift(r) !== 0) bad.push(`相棒${pick} ${no}話 ${k}${drops.length ? '(落ちた武器あり)' : ''} ${shown(r)}`);
      give(no, 'after'); now.forEach((m) => { m.exp += Math.round(Q.beatQuestAdventureBaseExp(no) * rate / 0.8); });
    }
  }
  ok('はじめから遊ぶ人は、相棒がどれでも、第1〜10話の手下・ボス・やり直しの全部で「ふつう」(落ちた武器を持っているだけでは変わらない)', seen.length === 360 && !bad.length, bad.slice(0, 5).join(' / ') || `総合力 ÷ 推奨 ${shown(Math.min(...seen))}〜${shown(Math.max(...seen))}`); }
{ const n = (no, got) => Q.beatQuestForceNeed(no, (no >= 5 ? 3 : no >= 3 ? 2 : 1), got), nos = Array.from({ length: 10 }, (_, i) => i + 1), has = (no, ...forms) => ({ items: forms.map((form) => ({ form })), gifts: forms.map((form) => `${no}:${form}`) });
  ok('推奨は、その話の武器をもらう前の方が低い。前の話の推奨より下がらない', nos.every((no) => n(no, false) < n(no, true) && (no === 1 || n(no, false) > n(no - 1, false))), nos.map((no) => `${n(no, false)}/${n(no, true)}`).join(' '));
  ok('「もう持っている」は、その話の山場の前の武器を、お話で全部もらって持っている時だけ(落ちた同じ種類だけなら「まだ」)。武器の記録が読めない時は「まだ」・もらう武器の無い話は「持っている」', Q.beatQuestForceGot(has(1, 'spear'), 1) && !Q.beatQuestForceGot({ ...has(1, 'spear'), gifts: [] }, 1) && !Q.beatQuestForceGot({ ...has(1, 'spear'), items: [] }, 1) && !Q.beatQuestForceGot(has(1, 'axe'), 1) && !Q.beatQuestForceGot(has(6, 'sword'), 6) && Q.beatQuestForceGot(has(6, 'sword', 'katana'), 6) && [null, undefined, {}, { items: null }].every((x) => !Q.beatQuestForceGot(x, 1)) && !Q.beatQuestForceGot(has(11), 11)
    && Q.beatQuestForceGot(has(11, 'dagger'), 11) && !Q.beatQuestForceGot({ ...has(11, 'dagger'), gifts: [] }, 11)
    && [17, 19, 20, 21].every((no) => Q.beatQuestForceGot(has(no), no)));
  const src = (f) => require('fs').readFileSync(require('path').join(__dirname, '../../monster-hero/src/parts', f), 'utf8');
  ok('地図の推奨と戦いの段が、どちらも持っている武器を見ている', /beatQuestForceNeed\(lv, team\.length, beatQuestForceGot\(equip && equip\.arms, lv\)\)/.test(src('80-screen-rhythm-quest.jsx')) && /beatQuestDanStory\(b, BEAT_QUEST_STORE\.get\(\)\.arms\)/.test(src('39-beat-quest-battle.jsx'))); }
// 敵の技の幅
const party = { members: TEAM.map((sp) => ({ sp, exp: 0 })) }, start = (boss, ch) => Q.beatQuestTurnStart({ party, boss, tier: 2, progression: true, ch }), seen = (st, low) => { const out = []; for (let r = 1; r <= 40; r++) for (const actAt of [0, r]) out.push(Q.beatQuestFoeTechNow({ ...st, armed: true, round: r, foe: { ...st.foe, actAt, hp: low ? 1 : st.foe.hpMax } })); return out; }, bad = [];
for (let no = 1; no <= 10; no++) {
  const st = start(Q.beatQuestStoryBossOf(no), 1), a = seen(st, false), b = seen(st, true), usual = a.filter((t) => !t.best), best = [...a, ...b].filter((t) => t.best), top = no >= 7 ? 3 : 2;
  if (!usual.some((t) => t.rank === 1)) bad.push(`${no}話 ランク1が無い`); if (usual.some((t) => t.rank > 2)) bad.push(`${no}話 ふだんの技がランク3以上`); if (!best.length || best.some((t) => t.rank !== top)) bad.push(`${no}話 決め技のランク`);
  if (Math.min(...best.map((t) => t.power)) <= Math.max(...usual.map((t) => t.power)) - 1) bad.push(`${no}話 決め技がふだんの技より弱い`); if (b.filter((t) => t.best).length <= a.filter((t) => t.best).length) bad.push(`${no}話 ライフが減っても決め技が増えない`);
  for (const t of [...a, ...b]) { const D = Q.beatQuestTechDan(t, 2, { ratio: 1, ch: 1, no }, true); if (D !== t.rank) bad.push(`${no}話 ${t.name} ランク${t.rank} と段 D${D}`); }
  for (const seed of [1, 2, 3, 4, 5]) for (const foe of Q.beatQuestRunPlan({ party, boss: Q.beatQuestStoryBossOf(no), seed })) if (foe.kind !== 'boss') { const l = seen(start(foe, 1), true); if (l.some((t) => t.rank > 2 || t.best) || !l.some((t) => t.rank === 1)) bad.push(`${no}話 ${foe.name} のランク`); }
}
ok('第1章: ふだんの技はランク1・2(1が必ずある)・決め技は第6話までランク2、第7話からランク3・手下とエリートは2まで・画面のランクと譜面の段が同じ', !bad.length, bad.slice(0, 5).join(' / '));
for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[1]) for (let lv = spot.lo; lv <= spot.hi; lv++) { const l = seen(start(Q.beatQuestTrainLord(spot, lv), 1), true); if (l.some((t) => t.rank > (t.best && lv >= 7 ? 3 : 2))) bad.push(`${spot.name} Lv${lv}`); }
ok('第1章の修行の主: ランク2まで・Lv7 からは決め技だけランク3', !bad.length, bad.slice(0, 5).join(' / '));
ok('今週のボス・ラッシュ(章を渡さない)は、前の選び方のまま', !start(Q.beatQuestStoryBossOf(1), 0).foe.set && start(Q.beatQuestStoryBossOf(1), 0).foe.techs.length === 5);
ok('大剣はランク3・譜面は HELL 並みまで・防御ダウン中の役割は残る(r1223-903)', Q.BEAT_QUEST_ARM_ROLES.greatsword.rank === 3 && Q.BEAT_QUEST_ARM_ROLES.greatsword.vsDefDown === 0.5 && Math.max(...FORMS.map((k) => Q.BEAT_QUEST_ARM_ROLES[k].rank)) === 3);
// 第1章の初戦・2戦目の違いと、港の道中2戦・山場の違いを調べる。周回は次の戦いで二重に掛けない。
{
  const equip = { arms: Q.beatQuestNormalizeArms({ items: [] }), armWield: {}, armSlots: 1 };
  const same = (a, b) => ['hpMax', 'atk', 'pow', 'wise', 'lv', 'def', 'speed'].every((k) => a[k] === b[k]);
  const speed = (base, row, boss) => boss ? row.bossSpeed || base.speed : Math.max(row.roadSpeed || 0, base.speed);
  const inOrder = (st) => JSON.stringify(st.queue) === JSON.stringify(Q.beatQuestTurnOrder(JSON.parse(JSON.stringify(st))));
  for (let no = 1; no <= 20; no++) {
    const ch = Math.ceil(no / 10), boss = Q.beatQuestStoryBossOf(no), args = { party, boss, equip, ch, tier: 2, seed: 123 };
    const plain = Q.beatQuestRunPlan(args), changed = no >= 3;
    const start = (f, lap = false) => Q.beatQuestTurnStart({ ...args, boss: f, progression: true, lap });
    let lap = Q.beatQuestLapStart({ ...args, no }), good = true;
    for (let step = 0; step < 4; step++) {
      const planned = lap.run.foes[step], base = start(planned, true).foe;
      const row = Q.BEAT_QUEST_LAP_POWER[no], expected = { ...base };
      if (changed) {
        expected.hpMax = Math.round(base.hpMax * (step === 3 ? row.bossHp : row.roadHp));
        expected.speed = speed(base, row, step === 3);
        for (const k of ['atk', 'pow', 'wise']) expected[k] = Math.round(base[k] * (step === 3 ? row.bossAtk : row.roadAtk));
      }
      good &&= lap.run.step === step && same(lap.foe, expected) && lap.foe.hp === expected.hpMax;
      if (ch === 2) good &&= inOrder(lap);
      if (!step) good &&= same(base, start(plain[0]).foe);
      if (step === 3) break;
      lap = Q.beatQuestLapSettle({ ...lap, over: 'win' });
      lap.run.lapDone = step;
      lap = Q.beatQuestLapNext(lap, party, equip);
    }
    const st = start(plain[2]), run = { story: no, ch, step: 2, firstClear: false };
    const story = Q.beatQuestStoryFightBegin({ ...st, run });
    const stronger = (f, base) => f.hpMax > base.hpMax && f.atk > base.atk;
    // 第2話のボスは、物語の時だけ攻撃1.42倍(社長 2026-12-31 r1226-569 の曲線)。周回と、ほかの数字は前のまま
    const second = { ...st.foe }; if (no === 2) for (const k of ['atk', 'pow', 'wise']) second[k] = Math.round(st.foe[k] * 1.42);
    if (ch === 2) {
      // 港の物語は表のライフをそのまま使い、道中が長い周回では短縮する。倍率の表とは独立に両方の実数を固定。
      const UP2 = [1.26, 1.27, 1.28, 1.2933, 1.3067, 1.32, 1.33, 1.34, 1.35, 1.36]; // 味方の武器の能力の分(r1226-591)
      const storyHp = [7500, 8300, 9300, 10300, 12000, 11300, 12800, 14500, 16400, 20000].map((v, i) => Math.round(v * UP2[i]))[no - 11];
      const lapHp = [3840, 3918, 4166, 4285, 4416, 4520, 4813, 4988, 5379, 5600].map((v, i) => Math.round(v * UP2[i]))[no - 11];
      const storyUp = [1.166, 1.094, 0.998, 1.12, 0.763, 1.028, 1.155, 1.018, 1.182, 1.194][no - 11]; // 話ごとのライフの調整(社長 2027-01-01 r1226-742。敵の強さの線 29 + 67×(話−1)^1.10 に合わせた数)
      const baseLap = start(plain[2], true).foe;
      good &&= Math.abs(story.foe.hpMax - storyHp * storyUp) <= 1 && st.foe.hpMax === storyHp && story.foe.atk > st.foe.atk
        && Math.abs(lap.foe.hpMax - lapHp) <= 1 /* 端数 */ && lapHp < baseLap.hpMax && lap.foe.atk > baseLap.atk && !same(story.foe, lap.foe);
    } else {
      good &&= changed ? stronger(story.foe, st.foe) && stronger(lap.foe, start(plain[2], true).foe) && !same(story.foe, lap.foe) : same(story.foe, second) && same(lap.foe, st.foe);
      // 第10話のボスだけ、物語で防御478。ほかの話の防御は変えない
      good &&= story.foe.def === (no === 10 ? 478 : st.foe.def) && story.foe.tough === (no === 10 ? 478 : st.foe.tough);
    }
    if (changed) {
      const row = Q.BEAT_QUEST_STORY_POWER[no];
      for (const [step, planned] of plain.entries()) {
        const before = start(planned), base = before.foe, expected = { ...base };
        const first = ch === 1 && step === 0;
        expected.speed = speed(base, row, step === 2);
        if (ch === 2 && step === 2) {
          // 港の主の守りは物語の開戦時にだけ変わる。測定元とは独立の値で両方の欄を照合。
          expected.def = [295, 440, 630, 560, 780, 630, 272, 417, 270, 120][no - 11];
        }
        if (no === 10 && step === 2) expected.def = expected.tough = 478;
        expected.hpMax = Math.round(base.hpMax * (step === 2 ? row.bossHp : first ? 1.01 : row.roadHp));
        for (const k of ['atk', 'pow', 'wise']) expected[k] = Math.round(base[k] * (step === 2 ? row.bossAtk : first ? 1.05 : row.roadAtk));
        const after = Q.beatQuestStoryFightBegin({ ...before, run: { ...run, step, firstClear: true } });
        good &&= same(after.foe, expected) && after.foe.hp === expected.hpMax;
        if (ch === 2) good &&= inOrder(after) && (step !== 2 || after.foe.tough === expected.def);
      }
    }
    good &&= same(st.foe, start(Q.beatQuestRunPlan(args)[2]).foe);
    ok('第' + no + '話: 物語・周回の強さと4戦の引き継ぎ', good);
  }
  // 物語と修行の防御は、190を超えても数字のまま効く(r1226-564)
  ok('物語の防御は、190を超えた分も弱めない', [100, 190, 478, 780].every((tough) => Q.beatQuestAdventureDefense({ tough, pow: 300, wise: 40 }).tough === tough));
  // 物語で実際に山場に着いた時のライフ。第3・4話は2体用の補正も通す。
  const storyLife = [800, 1450, 2000, 3500, 3900, 4600, 5250, 5900, 6500, 8400];
  // 武器の能力の分だけ、敵のライフも上がる(r1226-591)。倍率の表も、数で押さえる
  const up = [1, 1.078, 1.125, 1.137, 1.166, 1.2, 1.22, 1.226, 1.233, 1.24];
  for (const [i, base] of storyLife.entries()) {
    const no = i + 1, expected = no === 4 ? 3979 : Math.round(base * up[i]), size = no < 3 ? 1 : no < 5 ? 2 : 3;
    const field = { members: party.members.slice(0, size) };
    let b = Q.beatQuestRunStart({ party: field, boss: Q.beatQuestStoryBossOf(no), equip, tier: 2, seed: 123, progression: true, ch: 1 });
    b = Q.beatQuestStoryFightBegin({ ...b, run: { ...b.run, story: no, ch: 1, firstClear: true } });
    for (let n = 0; n < 2; n++) b = Q.beatQuestRunNext({ ...b, over: 'win' }, field, equip);
    ok('第' + no + '話の山場に着いた時のライフ', b.foe.kind === 'boss' && b.foe.hpMax === expected && b.foe.hp === expected, `${b.foe.hpMax}/${expected}`);
  }
  const members = team(12, [{}]), ratio = (ch) => Q.beatQuestDanStory({ members, run: { train: 'spot', trainLv: 12, ch } }).ratio;
  const base = Q.beatQuestForceNeed(12, members.length, Q.beatQuestForceGot(null, 12)), power = Q.beatQuestForceSum(members);
  ok('同じLv12でも第1章の修行の補正が第2章に掛からない', ratio(1) === power / Math.round(Math.round(base * 1.02) / 1.06) // 1.06 … 強さの見直し(r1226-930)で、基準の隊の強化の分だけ増えた割合を戻す
    && ratio(2) === power / Math.round(Math.round(base * 1.08) / 1.06) && ratio(3) === power / Math.round(base / 1.06));
  const needs = Array.from({ length: 12 }, (_, i) => Q.beatQuestStoryForce(Q.beatQuestForceNeed(i + 10), i + 10));
  const WALL = [12, 14], at = (no) => needs[no - 10], plain = needs.map((v, i) => [i + 10, v]).filter(([no]) => no <= 20 && !WALL.includes(no));
  ok('第10話から港の終わりまで、壁(第12・14話)のほかは推奨が上がり続ける', plain.every(([, v], i) => !i || v > plain[i - 1][1]), plain.map((x) => x.join(':')).join(' '));
  // 第9・10話は社長の決め(r1226-762)。武器をもらう前・後のどちらの数でも、前の話より下がらない。譜面の段を決める数は、前のまま
  const shown = Array.from({ length: 11 }, (_, i) => i + 1).map((no) => [false, true].map((got) => Q.beatQuestStoryForce(Q.beatQuestForceNeed(no, no >= 5 ? 3 : no >= 3 ? 2 : 1, got), no)));
  ok('第1〜11話の推奨は、話が進むほど上がる(第9話 3,300・第10話 4,700)', shown.every(([a], i) => !i || a >= Math.max(...shown[i - 1])) && shown[8][1] === 3300 && shown[9][1] === 4700, shown.map((x) => [...new Set(x)].join('/')).join(' '));
  ok('第9・10話の譜面の段は、見せる推奨と一緒に動かない', [9, 10].every((no) => { const b = Q.beatQuestForceNeed(no, 3); return Q.beatQuestDanForce(b, no) === Math.round(Math.round(b * (1 + (no - 2) * .002)) / (no === 9 ? 1.028 : 1.06)); }));
  const isle = Array.from({ length: 11 }, (_, i) => Q.beatQuestStoryForce(Q.beatQuestForceNeed(i + 20), i + 20));
  ok('第20〜30話の推奨は、話が進むほど上がる(第28話も第29話より低い)', isle.every((v, i) => !i || v > isle[i - 1]), isle.join(' '));
  ok('壁の話(r1226-567)の推奨は、前後の話より高い', WALL.every((no) => at(no) > at(no - 1) && at(no) > at(no + 1)));
}
// 第4話は2体で挑む。話数と同じLvの3体では見えない、低成績での難しさも自然な育ち方で検査する。
{
  const { execFileSync } = require('node:child_process');
  const trial = require.resolve('./beat-quest-trial-balance.js'), camps = 10;
  for (const pick of TEAM) {
    const run = (rates, grow, n = camps) => execFileSync(process.execPath, [trial, '--fourth-json', '--pick', pick, '--eps', '4', '--gear', 'std', '--drops', '--ex', '1', '--rec',
      '--camps', String(n), '--rates', rates, '--grow', String(grow)], { encoding: 'utf8' }).trim().split('\n').map((line) => JSON.parse(line));
    // 成績50%は初回に負けてもよい(社長 2026-12-30・ガッツの自動回復5)。そのかわり、5回挑めば8割以上の人が勝てる事を、40組で見る
    const [trained] = run('50', 3, 40), [mid, high] = run('60,80', 0), five = 1 - (1 - trained.wins / 40) ** 5;
    ok(pick + ' 第4話: 成績50%は5回の挑戦で8割以上、60%は初回に9割以上、80%は全勝',
      five >= 0.8 && mid.wins >= camps * 0.9 && high.wins === camps,
      `${trained.wins}/40(5回で${Math.round(five * 100)}%)・${mid.wins}/${camps}・${high.wins}/${camps}`);
  }
}
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);

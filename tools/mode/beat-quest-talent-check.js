#!/usr/bin/env node
// 節目の能力47種・ボス専用武器10本・武器の刻印(39-beat-quest-talent.jsx・台帳 r1223-399〜402)を、本体の計算そのもので確かめる。
//   node tools/mode/beat-quest-talent-check.js
// 見張る事: 表が社長に見せた設計(talents.js・uniques.js)と同じ / 渡していない戦いは今までと1文字も変わらない / どの能力・武器・刻印も本当に効く /
//   合わせた上限 / 保存(perks)は、読めない物・知らない物を消さない・かけらと同じ1回で書く
'use strict';
const fs = require('fs'), path = require('path'), B = require('./beat-quest-arm-balance.js'), { Q } = B;
const ROOT = path.resolve(__dirname, '..', '..'), D = path.join(ROOT, 'docs/progress/beat-quest-talent-2026-12-24/'), T = require(D + 'talents.js'), U = require(D + 'uniques.js'), read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src', f), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note !== '' && !cond ? ` (${note})` : ''}`); }, js = JSON.stringify, same = (a, b) => js(a) === js(b), near = (a, b) => Math.abs(a - b) < 1e-9;
const P = Q.BEAT_QUEST_PERKS, OWN = Q.BEAT_QUEST_PERK_OWN, UQ = Q.BEAT_QUEST_UNIQUES, I = Q.BEAT_QUEST_ARM_INSC;

// 1. 表
const fx = (l) => js(l).replace(/"again2"/g, '"told"');
ok('だれでも選べる16種が、設計と同じ', Object.keys(P).length === 16 && T.COMMON.every((x) => P[x.id] && P[x.id].name === x.name && P[x.id].say === x.say && fx(P[x.id].fx) === fx(x.fx)));
ok('その子だけの31種が、31体に1つずつある', same(Object.keys(OWN).sort(), Object.keys(Q.BEAT_QUEST_EX).sort()) && T.OWN.every((x) => OWN[x.sp].name === x.name && OWN[x.sp].say === x.say && fx(OWN[x.sp].fx) === fx(x.fx)));
ok('節目は Lv5〜50 の10回で、並ぶ3つが設計と同じ', T.STEPS.length === 10 && T.STEPS.every(([k, l]) => same(Q.BEAT_QUEST_PERK_STEPS[k], l)));
ok('ボス専用武器は10本・話も元の武器も1つずつ別', Object.keys(UQ).length === 10 && new Set(Object.values(UQ).map((x) => x.form)).size === 10 && U.every((x) => UQ[x.id].ep === x.ep && UQ[x.id].form === x.form && UQ[x.id].name === x.name && UQ[x.id].say === x.say && fx(UQ[x.id].fx) === fx(x.fx)));
const pct = (s) => [...s.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
ok('説明の文の割合が、計算の数と同じ', [...Object.values(P), ...Object.values(OWN), ...Object.values(UQ)].every((x) => { const n = x.fx.flat().filter((v) => typeof v === 'number').flatMap((v) => [Math.round(v * 100), Math.round(v)]); return pct(x.say.replace(/成績\d+〜\d+%|成績\d+%|80%の時|\d+%以下|60%を切る|\+100%まで|\(最大 \+\d+%\)/g, '')).every((v) => n.includes(v)); }));

const TOP = [...Object.values(P), ...Object.values(OWN)].flatMap((x) => { const m = x.say.match(/\(最大 \+(\d+)%\)/), f = x.fx.find((v) => v[0] === 'up' && v.length > 3); return m || f ? [{ name: x.name, ok: !!m && !!f && Math.round(f[2] * f[3] * 100) === Number(m[1]) }] : []; });
ok('回数の上限がある物は、文の「最大」が計算の上限と同じ', TOP.length >= 4 && TOP.every((x) => x.ok), TOP.filter((x) => !x.ok).map((x) => x.name).join());
ok('効果の文は「条件：効果」の形で、話し言葉・「子」が無い', [...Object.values(P), ...Object.values(OWN)].every((x) => (x.say.match(/：/g) || []).length <= 1 && !/なら、|すると|。|子/.test(x.say)));
ok('画面の呼び名は「アビリティ」(「節目の能力」「この子」「このモンスターだけ」を出さない)', !/節目の能力|この子|このモンスターだけ/.test(read('parts/39-beat-quest-perk-ui.jsx').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n')));

// 2. 戦いの用意。持ち方は先頭から4本ずつ
const equipOf = (no, team, forms, perks, mark = {}) => {
  const set = B.setup(no, false, team), n = team.length; set.equip.armSlots = 4;
  set.equip.arms = Q.beatQuestNormalizeArms({ items: forms.map((form, i) => ({ uid: `a${i}`, form, rarity: 'R', tier: 1, plus: 0, dup: 0 })) });
  set.equip.arms.items = set.equip.arms.items.map((w) => ({ ...w, ...(mark[w.uid] || {}) }));
  set.party.members.forEach((m, i) => { set.equip.armWield[Q.beatQuestMemberKey(m)] = [0, 1, 2, 3].map((k) => (forms[i + k * n] ? `a${i + k * n}` : null)); });
  if (perks) set.equip.talent = { perks }; return set;
};
const FORMS = ['spear', 'bell', 'axe', 'fan', 'greatsword', 'whip', 'baton', 'dagger', 'flute', 'hammer', 'tome', 'gauntlet'], TEAM = ['Mocchi', 'Golem', 'Pixie'];
const run = (set, seed, rate, steps = 60) => { // 同じくじの手順で進める(ガッツが足りなければためる)。set.foe … 長く戦うために敵を強くする倍率 [体力, 攻撃]
  let s = seed, st = B.start(10, set); if (set.foe) { st.foe.hp = st.foe.hpMax *= set.foe[0]; for (const k of ['atk', 'pow', 'wise']) st.foe[k] *= set.foe[1]; } const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let n = 0; n < steps && !st.over; n++) {
    const now = Q.beatQuestTurnNow(st), r = rnd(), go = Q.beatQuestExReady(st), q = Math.min(1, rate + (rnd() - 0.5) * 0.3);
    if (now.who === 'foe') { const g = r < 0.3 && st.members.findIndex((m) => m.hp > 0 && m.techs.some((id) => m.wt[id] && ['bell', 'flute', 'fan', 'tome'].includes(m.wt[id].form))); const m = Number.isInteger(g) && g >= 0 ? st.members[g] : null; st = Q.beatQuestTurnApply(st, B.perfOf(q), null, m ? { i: g, techId: m.techs.find((id) => m.wt[id] && ['bell', 'flute', 'fan', 'tome'].includes(m.wt[id].form)) } : null); continue; }
    if (go.length && r < 0.6) { st = Q.beatQuestExFire(st, go.slice(0, 1)); if (st.over) break; }
    const m = st.members[now.i], id = m.techs[Math.floor(rnd() * 5)], t = id && Q.beatQuestTechById(m.sp, id, m);
    st = !t || Q.beatQuestTalentCost(st, now.i, t) > m.guts ? Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID) : Q.beatQuestTurnApply(st, B.perfOf(q), id);
  }
  return st;
};
const differs = (a, b) => [3, 5, 8, 13, 21, 34].some((seed) => [0.55, 0.72, 0.9].some((rate) => { const x = run(a, seed, rate), y = run(b, seed, rate), f = (st) => js([st.foe.hp, st.dealt, st.round, st.over, st.members.map((m) => [m.hp, m.guts, Math.round(m.x), m.sh])]); return f(x) !== f(y); }));
{
  const a = equipOf(10, TEAM, FORMS), b = equipOf(10, TEAM, FORMS, {});
  ok('能力も刻印も専用武器も無ければ、戦いは今までと1文字も変わらない', [3, 5, 8, 13].every((seed) => same(run(a, seed, 0.8), run(b, seed, 0.8))) && !run(b, 3, 0.8).tl);
  const c = equipOf(10, TEAM, FORMS, null, { a0: { uniq: 'u_spear', insc: [{ id: 'ring', v: 10 }] } });
  ok('equip.talent を渡さなければ、武器に印があっても動かない', !run(c, 3, 0.8).tl);
  const calls = ['39-beat-quest-arm.jsx', '39-beat-quest-ex.jsx', '39-beat-quest-turn.jsx'].flatMap((f) => read('parts/' + f).split('\n').filter((l) => /beatQuestTalent\w+\(/.test(l)));
  ok('戦いの計算から呼ぶ所は、どれも「ある時だけ」の印が付いている', calls.length >= 12 && calls.every((l) => /st\.tl|m\.tl|equip\.talent/.test(l)), calls.filter((l) => !/st\.tl|m\.tl|equip\.talent/.test(l)).join());
  { // 戦いへ渡すのは、公開の印を見た時だけ。選ぶ所は 39-beat-quest-perk-ui.jsx の1つだけ
    const VISIT = '39-beat-quest-visit.jsx', from = fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter((f) => f.endsWith('.jsx') && f !== '39-beat-quest-talent.jsx').flatMap((f) => read('parts/' + f).split('\n').map((l) => ({ f, l }))).filter((x) => !/^\s*\/\//.test(x.l)), lines = from.map((x) => x.l);
    const give = from.filter((x) => /talent:\s*\{/.test(x.l)), fight = give.filter((x) => x.f !== VISIT), look = give.filter((x) => x.f === VISIT);
    ok('戦いへ渡すのは、武器の刻印か専用武器か節目の能力の、公開の印が入の時だけ', fight.length === 1 && fight.every(({ l }) => /beatQuestAiOn\(\)/.test(l) && /beatQuestUqOn\(\)/.test(l) && /beatQuestPerkOn\(\)\)\) \? \{ talent: \{ perks: .*beatQuestPerkOn\(\) \? beatQuestPerksOf\(s\.farm\) : \{\} \} \} : \{\}\)/.test(l)), give.map((x) => x.f).join());
    // 隊を見る画面(#11432)だけは、受け取った隊の技と数を出すために、もう1つ作ってよい。作った隊は見せるだけで、自分の戦いと順位へは渡さない
    ok('隊を見る画面で能力を渡す所は、受け取った隊を読む所のちょうど1つ', look.length === 1 && /\bequip = \{.*talent: \{ perks \} \}/.test(look[0].l) && read('parts/' + VISIT).split('const beatQuestVisitReadOf = ')[1].split('\n};')[0].includes(look[0].l), look.length + 'か所');
    const visit = from.filter((x) => x.f === VISIT).map((x) => x.l).join('\n'), part = (n) => { const a = visit.indexOf(`const ${n} = `); return a < 0 ? '' : visit.slice(a).split(/\n(?:\};|const )/)[0]; }, out = from.filter((x) => x.f !== VISIT && /\bbeatQuestVisitRead(?:Of)?\b/.test(x.l));
    ok('受け取った隊を読む所は、隊を見る画面の中だけで使う', visit.includes('beatQuestVisitRead(') && !out.length, [...new Set(out.map((x) => x.f))].join());
    const start = visit.match(/\bbeatQuest\w*(?:Start|Begin|Next|Resolve|Settle|Depart|Apply|Power|RecordSend)\(|\bBEAT_QUEST_STORE\.(?:update|set)\(|\bBEAT_QUEST_GEAR_BAG\.apply\(/g) || [];
    ok('隊を見る画面は、戦いを始める・自分の記録を書く・順位へ送る関数を呼ばない', !start.length, start.join());
    const send = ['beatQuestVisitWire', 'beatQuestVisitSend'].map(part); ok('隊の中身として送るのは、自分の隊だけ(受け取った隊を使わない)', send.every((t) => t && !/beatQuestVisitRead/.test(t)) && /beatQuestEquipOf\(st, true\)/.test(send[0]) && /beatQuestVisitWire\(/.test(send[1]));
    const ui = read('parts/39-beat-quest-perk-ui.jsx'); ok('能力を選ぶ所は1つだけで、公開の印が切なら何もしない', lines.filter((l) => /beatQuestPerkPick\(/.test(l)).length === 1 && /beatQuestPerkGo = async \(key, step, id\) => \{\s*if \(!beatQuestPerkOn\(\)\) return false;/.test(ui));
    ok('だれでも選べる能力には、どれも絵がある', Object.keys(Q.BEAT_QUEST_PERKS).every((id) => { const k = (ui.match(new RegExp(`\\b${id}: '([\\w./-]+)'`)) || [])[1]; return !!k && fs.existsSync(k.includes('/') ? path.join(ROOT, 'monster-hero', k) : path.join(ROOT, 'monster-hero/images', k.includes('-') ? 'beat-quest-armor' : 'beat-quest-weapons', `${k}-R.webp`)); }));
  }
}

// 3. どれも本当に効く
const none = (team) => equipOf(10, team, FORMS), key = (sp) => Q.beatQuestMemberKey({ sp });
const lift = (set) => { set.party.members.forEach((m) => { m.exp = 1e6; }); set.foe = [6, 3]; return set; };
{
  const dead = Object.keys(P).filter((id) => { const step = T.STEPS.find(([, l]) => l.includes(id))[0]; return !differs(lift(none(TEAM)), lift(equipOf(10, TEAM, FORMS, Object.fromEntries(TEAM.map((sp) => [key(sp), { [step]: id }]))))); });
  ok('だれでも選べる16種は、どれも戦いが変わる', !dead.length, dead.join());
  const MIX = ['greatsword', 'spear', 'fan', 'axe', 'hammer', 'whip', 'bell', 'dagger', 'tome', 'baton', 'flute', 'gauntlet']; // 先頭の子に、重い技・弱体・回復・強化を1本ずつ
  const dead2 = Object.keys(OWN).filter((sp) => { const team = [sp, ...TEAM.filter((x) => x !== sp)].slice(0, 3); return !differs(lift(equipOf(10, team, MIX)), lift(equipOf(10, team, MIX, { [key(sp)]: { 10: 'own' } }))); });
  ok('その子だけの31種は、どれも戦いが変わる', !dead2.length, dead2.join());
  const swapTo = (form) => [form, ...FORMS.filter((f) => f !== form)].slice(0, 12);
  const dead3 = Object.entries(UQ).filter(([id, u]) => !differs(lift(equipOf(10, TEAM, swapTo(u.form))), lift(equipOf(10, TEAM, swapTo(u.form), {}, { a0: { uniq: id } })))).map(([id]) => id);
  ok('ボス専用武器10本は、どれも戦いが変わる', !dead3.length, dead3.join());
  const dead4 = Object.entries(I).filter(([id, d]) => !differs(equipOf(10, TEAM, FORMS), equipOf(10, TEAM, FORMS, {}, Object.fromEntries(FORMS.map((_, i) => [`a${i}`, { rarity: d.only || 'R', insc: [{ id, v: d.hi }] }]))))).map(([id]) => id);
  ok('刻印は、どれも戦いが変わる', !dead4.length, dead4.join());
}

// 4. 数の確かめ(1つの場面を作って、倍率だけを見る)
const field = (perks, mark, forms = FORMS, edit = null) => { const st = B.start(10, lift(equipOf(10, TEAM, forms, perks, mark))); if (edit) edit(st); return st; };
const hitOf = (st, i, k) => Q.beatQuestTalentHit(st, i, st.members[i].wt[st.members[i].techs[k]]);
{
  const M = key('Mocchi'), a = field({ [M]: { 5: 'sub_stage', 15: 'solo' } }); a.armActed = true;
  ok('メインとサブを、武器の枠で見分ける', near(hitOf(a, 0, 0).mul, 1.24) && near(hitOf(a, 0, 1).mul, 1.18));
  const two = field({ [M]: { 5: 'sub_stage', 35: 'sub_stage' } }), one = field({ [M]: { 35: 'sub_stage' } });
  ok('同じ能力を2つ選ぶと、合計が1.5倍(Ⅱ)。2つ目だけなら、ふつうの数', near(hitOf(two, 0, 1).mul, 1.27) && near(hitOf(one, 0, 1).mul, 1.18));
  const own = (sp, edit) => { const team = [sp, ...TEAM.filter((x) => x !== sp)].slice(0, 3), st = B.start(10, lift(equipOf(10, team, FORMS, { [key(sp)]: { 10: 'own' } }))); st.foe.ad = {}; st.foe.xd = {}; edit(st); return hitOf(st, 0, 0); };
  ok('力もち: ガッツ60から効き、59では効かない', near(own('Mocchi', (st) => { st.members[0].guts = 60; }).mul, 1.18) && near(own('Mocchi', (st) => { st.members[0].guts = 59; }).mul, 1));
  ok('見抜く目: 弱体1つ・EX の弱体だけでも効き、無ければ効かない', near(own('Suezo', (st) => { st.foe.ad = { defDown: { v: 0.2, t: 1 } }; }).mul, 1.2) && near(own('Suezo', (st) => { st.foe.xd = { taken: { v: 0.3, t: 1 } }; }).mul, 1.2) && near(own('Suezo', () => {}).mul, 1));
  ok('孤高の稲光: ラウンドの1手目だけ 12% の追い打ち', near(own('Tiger', (st) => { st.armActed = false; }).bolt, 0.12) && near(own('Tiger', (st) => { st.armActed = true; }).bolt, 0));
  ok('Ⅱ でも、回数の上限・狐火の回数は変わらず、かわすのは2回', same(Q.beatQuestPerkTwo([['up', 'mates', 0.1, 2], ['tails', 9, 16], ['dodge', 1]]), [['up', 'mates', 0.1 * 1.5, 2], ['tails', 9, 24], ['dodge', 2]]));
  // 2回目(Ⅱ)の文の数字が、戦いの計算と同じか。文の「→」の後の数を読み、条件をそろえた戦いで出る数と比べる(窓口の頼み・r1223-937 の後)
  const grown = (t) => [...t.matchAll(/→\s[+−]?([\d.]+)(%?)/g)].map((m) => Number(m[1]) / (m[2] ? 100 : 1)), first = (id, n) => T.STEPS.find(([k, l]) => l.includes(id) && k < n), rate3 = (v) => Math.round(v * 1000) / 1000;
  const again = T.STEPS.flatMap(([n, l]) => l.filter((id) => first(id, n)).map((id) => ({ n, id, was: first(id, n)[0] })));
  ok('2回目に選べるのは13回分(共通12・固有1)', again.length === 13 && again.filter((x) => x.id === 'own').length === 1, js(again));
  const set2 = (sp, x) => ({ [key(sp)]: { [x.was]: x.id, [x.n]: x.id } }), stOf = (sp, x, edit) => { const team = [sp, ...TEAM.filter((y) => y !== sp)].slice(0, 3), st = B.start(10, lift(equipOf(10, team, FORMS, x ? set2(sp, x) : null))); if (edit) edit(st, st.members[0]); return st; };
  // どれも「2つ選んだ戦い」から出す。[条件をそろえる, 出る数(文の順), 技の札に出る物は true]
  const up = (k, edit) => (x, sp) => { const st = stOf(sp, x, edit), h = hitOf(st, 0, k), t = st.members[0].wt[st.members[0].techs[k]]; return { v: [h.mul > 1 ? h.mul - 1 : h.bolt], mark: Q.beatQuestPerkBoost(st, 0, t) }; }, fight = (st) => { st.armActed = true; };
  const REAL = {
    sub_stage: up(1, fight), solo: up(0, fight), swap_beat: up(1, (st, m) => { m.tl.prev = 'x'; }), parry: up(1, (st, m) => { m.tl.parry = 1; }), opening: up(1), dawn: up(1, (st, m) => { m.hp = 1; }),
    quartet: (x, sp) => { const a = up(1)(x, sp), b = up(1, (st, m) => { m.tl.kinds = ['p', 'q', 'r', 's', 'u']; })(x, sp); return { v: [a.v[0], b.v[0]], mark: a.mark }; },
    cloak: (x, sp) => ({ v: [1 - Q.beatQuestTalentTake(stOf(sp, x), 0)] }),
    heartbeat: (x, sp) => ({ v: [Q.beatQuestTalentGain(stOf(sp, x).members[0], null) - 1] }),
    sub_craft: (x, sp) => { const w = (st) => st.members[0].wt[st.members[0].techs[1]].fxUp; return { v: [w(stOf(sp, x)) / w(stOf(sp, null)) - 1] }; },
    encore: (x, sp) => { const st = stOf(sp, x, (s, m) => { m.x = 100; s.foe.hp = s.foe.hpMax *= 50; }), no = stOf(sp, null, (s, m) => { m.x = 100; s.foe.hp = s.foe.hpMax *= 50; }); return { v: [Q.beatQuestExFire(st, [0]).members[0].x - Q.beatQuestExFire(no, [0]).members[0].x] }; },
    breath: (x, sp) => { const st = stOf(sp, x, (s, m) => { m.hp = 1; }), i = Q.beatQuestTurnNow(st).i; if (i !== 0) { st.queue = [...st.queue.filter((q) => q.who === 'ally' && q.i === 0), ...st.queue.filter((q) => !(q.who === 'ally' && q.i === 0))]; st.at = 0; } const r = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID), m = r.members[0], h = hitOf(r, 0, 1); return { v: [(m.hp - 1) / m.hpMax, h.mul - 1], mark: Q.beatQuestPerkBoost(r, 0, m.wt[m.techs[1]]) }; },
  };
  const OWN2 = { Mocchi: up(1, (st, m) => { m.guts = 60; }), Suezo: up(1, (st) => { st.foe.ad = { defDown: { v: 0.2, t: 1 } }; }), Tiger: up(1, (st) => { st.armActed = false; }) };
  const bad2 = [], look = (x, sp, real) => { const say = Q.beatQuestPerkSay(sp, x.id, true), n = grown(say), r = real(x, sp); if (n.length !== r.v.length || n.some((v, k) => Math.abs(v - rate3(r.v[k])) > 0.0011) || (r.mark && !r.mark.includes(`+${Q.beatQuestPerkPct(n[x.id === 'breath' ? 1 : 0])}`))) bad2.push(`${say} / ${js(r)}`); };
  for (const x of again) if (x.id === 'own') for (const [sp, f] of Object.entries(OWN2)) look(x, sp, f); else if (!REAL[x.id]) bad2.push(`${x.id} の確かめが無い`); else look(x, 'Mocchi', REAL[x.id]);
  ok('2回目の文の数字が、戦いで出る数・技の札の印と同じ(共通12種・体験版の固有3種)', !bad2.length, bad2.join(' | '));
  // 札の印と、部品を外して打った時の実際の差を、31体の自分の技と武器の技の全部で突き合わせる(ミハリの気づき: 自分の技は、弱い一撃の補いのぶん式の数とずれる)
  { const off = [], own = new Set(), copy = (x) => JSON.parse(js(x)); let seen = 0, wide = 0;
    for (const sp of Object.keys(OWN)) for (const lv of [10, 30, 50]) for (const pk of [{ 5: 'sub_stage', 10: 'own', 15: 'solo' }, { 5: 'sub_stage', 10: 'swap_beat', 15: 'solo', 20: 'quartet', 25: 'opening', 30: 'own', 50: 'dawn' }]) {
      const set = equipOf(10, [sp, ...TEAM.filter((x) => x !== sp)].slice(0, 3), ['axe', 'bell'], { [key(sp)]: pk }); set.party.members.forEach((m) => { m.exp = 0; for (let l = 1; l < lv; l++) m.exp += Q.beatQuestExpToNext(l); });
      const st = B.start(10, set), m = st.members[0]; st.foe.hp = st.foe.hpMax = 1e9; st.queue = [{ who: 'ally', i: 0 }]; m.guts = 100; m.techs = [...m.techs, ...Object.keys(m.wt).filter((id) => !m.techs.includes(id))];
      for (const id of m.techs) { const t = Q.beatQuestTechById(m.sp, id, m), mark = t ? Q.beatQuestPerkBoost(st, 0, t) : ''; if (!t) continue; const n = [...mark.matchAll(/[\d.]+/g)].map(Number), lo = n[0] || 0, hi = n[n.length - 1] || 0; seen++; if (n.length > 1) wide++; if (t.from !== 'arm') own.add(sp);
        for (const rate of [0.85, 0.92, 1]) { const p = { ...B.perfOf(rate), critForce: 0 }, a = copy(st), b = copy(st); b.members.forEach((x) => { x.tl.fx = []; }); const A = Q.beatQuestTurnApply(a, p, id).dealt, C = Q.beatQuestTurnApply(b, p, id).dealt; if (!(C > 0)) continue; const v = (A / C - 1) * 100, slack = 1.6 + 200 / C; if (v < lo - slack || v > hi + slack) off.push(`${sp} Lv${lv} ${t.name} ${mark || '印なし'} 実際${v.toFixed(1)}%(成績${rate * 100})`); } }
    }
    ok(`技の札の印が、実際に打った時の差と同じ(31体・自分の技と武器の技・${seen}通り)`, !off.length && own.size === 31 && wide > 0, `${off.length}件 自分の技${own.size}体 幅${wide}: ${off.slice(0, 6).join(' / ')}`); }
  const cut = (k, v) => (Object.hasOwn(Q.BEAT_QUEST_TALENT_CAPS, k) ? Math.min(Q.BEAT_QUEST_TALENT_CAPS[k], v) : v), own2 = Object.keys(OWN).filter((sp) => { const want = OWN[sp].fx.flatMap((p) => { const q = Q.beatQuestPerkTwo([p])[0]; return [...p.flatMap((v, i) => (i && typeof v === 'number' && q[i] !== v ? [v < 1 ? rate3(cut(p[0], q[i])) : Math.round(cut(p[0], q[i]))] : [])), ...(p[0] === 'up' && p[3] ? [rate3(cut('up', q[2] * q[3]))] : [])]; }); return !same([...new Set(grown(Q.beatQuestPerkSay(sp, 'own', true)).map(rate3))].sort(), [...new Set(want)].sort()); });
  ok('固有31種の2回目の文に、増える数が全部出る', !own2.length, own2.join());
  ok('1回目の文には「→」を出さない・一覧も選ぶ札も同じ関数の文を使う', [...Object.keys(P)].every((id) => Q.beatQuestPerkSay('Mocchi', id) === P[id].say) && (read('parts/39-beat-quest-perk-ui.jsx').match(/beatQuestPerkSay\(m\.sp, x(\.id)?, (x\.)?two\)/g) || []).length === 2 && !/\.say\b/.test(read('parts/39-beat-quest-perk-ui.jsx')));
  const cap = field({ [M]: { 5: 'sub_stage', 10: 'swap_beat', 20: 'quartet', 30: 'dawn', 35: 'sub_stage', 40: 'swap_beat', 50: 'quartet' } }, {}, FORMS, (st) => { const L = st.members[0].tl; L.prev = 'x'; L.kinds = ['a', 'b', 'c', 'd']; st.members[0].hp = 1; });
  ok('攻撃の上乗せは、合わせて +50% で止まる', near(hitOf(cap, 0, 1).mul, 1.5));
  const u = field({}, { a0: { uniq: 'u_spear' } }, FORMS, (st) => { st.armActed = true; st.members[0].guts = 86; }), t = u.members[0].wt['wa:a0'];
  ok('エピックの槍はランク2、消費21。86から使うと残り65でも上限は同じ', t.rank === 2 && t.guts === 21 && Q.beatQuestTalentCount(u, 0, t).n === 65 && near(hitOf(u, 0, 0).mul, 2));
  u.members[0].guts = 60 + t.guts;
  ok('まんぷく知らずの槍: 残りガッツ60なら +100%で止まる・ほかの武器の技には付かない', near(hitOf(u, 0, 0).mul, 2) && near(hitOf(u, 0, 1).mul, 1) && Q.beatQuestTalentCount(u, 0, t).n === 60);
  const G = ['greatsword', ...FORMS.filter((f) => f !== 'greatsword')], g = field({}, { a0: { uniq: 'u_greatsword' } }, G, (st) => { st.members[0].tl.store = 3; }), sf = UQ.u_greatsword.fx, sv = sf.find((p) => p[0] === 'store'), ug = sf.find((p) => p[0] === 'uguts');
  const plain = field({}, {}, G).members[0].wt['wa:a0'];
  ok('エピック大剣は腰入れ両断・消費25。伝説は両方が同じ専用武器の効果を受ける', (() => {
    const l = field({}, { a0: { uniq: 'u_greatsword', rarity: 'L' } }, G, (st) => { st.members[0].tl.store = 3; });
    return plain.name === '腰入れ両断' && plain.guts === 25 && [31, 25].every((cost, i) =>
      l.members[0].wt[l.members[0].techs[i]].guts === cost - ug[1] && near(hitOf(l, 0, i).mul, 1 + sv[1] * 3));
  })());
  ok('歌をのむ大剣: 3回ためた分だけ強い・ガッツが下がる', near(hitOf(g, 0, 0).mul, 1 + sv[1] * 3) && g.members[0].wt['wa:a0'].guts === plain.guts - (ug ? ug[1] : 0));
  const both = field({}, { a0: { uniq: 'u_spear' }, a3: { uniq: 'u_fan' } }, FORMS);
  ok('専用武器は1体に1本まで(2本目は、ふつうの武器として使う)', both.members[0].tl.uq === 'wa:a0' && !both.members[0].tl.fx.some((p) => p[0] === 'tailwind'));
  const wrong = field({}, { a0: { uniq: 'u_bell' }, a1: { uniq: 'constructor' } });
  ok('元の武器と違う印・知らない印は使わない', !wrong.tl);
  const wind = field({}, { a0: { uniq: 'u_spear' } }, FORMS, (st) => { st.tl.next = { by: 0, ferry: 0.45, echo: 0, wind: 1 }; }), tt = (i) => wind.members[i].wt[wind.members[i].techs[0]];
  ok('追い風は次に動く仲間だけに効き、置いた本人には効かない', Q.beatQuestTalentCost(wind, 1, tt(1)) === 0 && Q.beatQuestTalentCost(wind, 0, tt(0)) === tt(0).guts);
  const lead = Q.beatQuestArmInscFx([{ rarity: 'R', insc: [{ id: 'lead', v: 8 }, { id: 'lead', v: 8 }, { id: 'lead', v: 8 }] }, { rarity: 'L', insc: [{ id: 'lead', v: 99 }, { id: 'linger', v: 1 }] }]);
  ok('刻印は、1本に2つ・幅の中・1体の上限まで', same(lead, [['up', 'first', 0.16], ['linger', 1]]));
  ok('壊れた刻印・知らない刻印・伝説だけの刻印は飛ばす', !Q.beatQuestArmInscOf({ rarity: 'R', insc: [null, { id: 'zzz', v: 5 }, { id: 'lead', v: 'a' }, { id: 'toString', v: 1 }, { id: 'linger', v: 1 }] }).length && !Q.beatQuestArmInscOf({ insc: 'x' }).length);
  const die = field({ [M]: { 15: 'last_note' } }, {}, FORMS, (st) => { st.members.forEach((m) => { m.hp = 1; }); st.queue = [{ who: 'foe', i: 0 }]; for (const k of ['atk', 'pow', 'wise']) st.foe[k] *= 50; st.foe.quirks = []; });
  let after = die; for (let k = 0; k < 6 && !after.over && after.members[0].hp <= 1; k++) { after = Q.beatQuestTurnApply(after, B.perfOf(0), null); after.queue = [{ who: 'foe', i: 0 }]; }
  const kept = after.members[0]; after.queue = [{ who: 'foe', i: 0 }]; let last = after; for (let k = 0; k < 6 && !last.over; k++) { last = Q.beatQuestTurnApply(last, B.perfOf(0), null); last.queue = [{ who: 'foe', i: 0 }]; }
  ok('不屈: ライフ20%で1回だけ耐え、2回目は倒れる', kept.hp === Math.round(kept.hpMax * 0.2) && kept.tl.end === 1 && last.over === 'lose', js([kept.hp, kept.hpMax, last.over]));
}

// 5. 保存
{
  const box = { v: 1, shard: 30, owed: [], future: { a: 1 }, perks: { Golem: { 5: 'cloak', 10: 'new_one', 99: 'x' }, Tiger: 'broken', Zzz: { 5: 'solo' } } }, st = { ...Q.beatQuestFarmState(JSON.parse(js(box))), mats: { shard: 4, stone: 1, soul: 2, keeper: 3 } }, perks = Q.beatQuestPerksOf(st.farm);
  ok('読んで書くだけで、中身が1つも変わらない(能力を知らない版の書き方のまま)', same(Object.entries(Q.beatQuestFarmForSave(st.farm)).sort(), Object.entries(box).sort()));
  ok('知らない能力・並ばない節目・Lv が足りない節目は使わない', same(Q.beatQuestPerkList(perks, 'Golem', 'Golem', 50), [{ step: 5, id: 'cloak', two: false }]) && !Q.beatQuestPerkList(perks, 'Golem', 'Golem', 4).length && !Q.beatQuestPerkList(perks, 'Tiger', 'Tiger', 50).length && !Q.beatQuestPerkList(perks, 'Zzz', 'Mocchi', 50).length);
  ok('まだ選んでいない節目は、下から順', same(Q.beatQuestPerkLeft(perks, 'Golem', 'Golem', 20), [10, 15, 20]) && same(Q.beatQuestPerkLeft({}, 'Mocchi', 'Mocchi', 4), []));
  const pick = (o) => Q.beatQuestPerkPick(st, { key: 'Golem', sp: 'Golem', lv: 12, chapter: 1, ...o }), first = pick({ key: 'Mocchi', sp: 'Mocchi', step: 10, id: 'own', chapter: 3 }), saved = Q.beatQuestFarmForSave(first.farm);
  ok('初めて選ぶのは、いつでも無料。ほかの子・知らない項目は残る', !first.mats && first.farm.shard === 30 && same(saved.perks, { ...box.perks, Mocchi: { 10: 'own' } }) && same(saved.future, box.future));
  const redo = pick({ step: 5, id: 'heartbeat' }), paid = pick({ step: 5, id: 'heartbeat', chapter: 2 });
  ok('選び直しは、第1章の間は無料・第2章からはかけら20。能力とかけらが同じ1回に入る', redo.farm.shard === 30 && paid.farm.shard === 10 && !paid.mats && paid.farm.raw.perks.Golem[5] === 'heartbeat' && paid.farm.raw.perks.Golem[10] === 'new_one');
  const poor = { ...st, farm: { ...st.farm, shard: 10 } }, bag = { ...st, farm: { ...st.farm, shard: 0 }, mats: { ...st.mats, shard: 25 } }, o = { key: 'Golem', sp: 'Golem', lv: 12, step: 5, id: 'heartbeat', chapter: 2 }, viaBag = Q.beatQuestPerkPick(bag, o);
  ok('かけらが足りなければ何も起きない・袋の分だけでも払える', Q.beatQuestPerkPick(poor, o) === null && !viaBag.mats && viaBag.farm.shard === 0 && viaBag.farm.bagUsed === 20 && viaBag.farm.raw.perks.Golem[5] === 'heartbeat');
  const mix = { ...st, farm: { ...st.farm, shard: 12 }, mats: { ...st.mats, shard: 15 } }, both = Q.beatQuestPerkPick(mix, o);
  ok('周回の分と袋の分を合わせて払う時も、能力とかけらの両方が変わる', both.farm.shard === 0 && !both.mats && both.farm.bagUsed === 8 && both.farm.raw.perks.Golem[5] === 'heartbeat');
  ok('戦いの途中は選べない・終わった戦いなら選べる', Q.beatQuestPerkPick({ ...st, battle: { over: null } }, o) === null && !!Q.beatQuestPerkPick({ ...st, battle: { over: 'win' } }, o));
  ok('読めない行・読めない全体は、読めないと分かる', !Q.beatQuestPerkReadable(st.farm, 'Tiger') && Q.beatQuestPerkReadable(st.farm, 'Golem') && Q.beatQuestPerkReadable(st.farm, 'Mocchi') && !Q.beatQuestPerkReadable({ raw: { perks: 'x' } }, 'Golem') && Q.beatQuestPerkReadable({ raw: {} }, 'Golem'));
  ok('選べない物: 並ばない能力・Lv が足りない・同じ物・壊れた行・読めない記録', [pick({ step: 5, id: 'solo' }), pick({ step: 15, id: 'solo' }), pick({ step: 5, id: 'cloak' }), pick({ key: 'Tiger', sp: 'Tiger', step: 5, id: 'cloak' }), pick({ step: 'toString', id: 'own' }), Q.beatQuestPerkPick({ ...st, farmOk: false }, o), Q.beatQuestPerkPick({ ...st, farm: { ...st.farm, raw: { perks: [] } } }, o)].every((x) => x === null));
  ok('選んでも、元の状態を書き替えない', same(st.farm.raw, box));
}
ok('新しい保存キーを作っていない', !/'mh_/.test(read('parts/39-beat-quest-talent.jsx')));
console.log(ng ? `NG が ${ng} 件` : 'すべて OK'); process.exit(ng ? 1 : 0);

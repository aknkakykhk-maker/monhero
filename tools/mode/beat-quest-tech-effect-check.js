#!/usr/bin/env node
// ビートクエストのわざの追加の効果(段1: 表と数字の計算・2026-12-14・台帳 r1213-001 追記43・46)を確かめる。
//   node tools/mode/beat-quest-tech-effect-check.js
// 本体の部品 39-beat-quest-turn.jsx・39-beat-quest-weapon.jsx を読み込んで回す。本物の保存・Supabase には触れない。
// 見張る事: 効果17の表の形・社長 OK の下書き(docs/progress/beat-quest-tech-effects-2026-12-14/effects.json)と同じ並びが出る・
//   レア度ごとの数(ふつう1・レア2・エピック2 ×1.25・伝説3 ×1.25)・自身のわざは1つで熟練0に固定・熟練0〜5 の数字・
//   どの子のどの武器のどのレア度でも、付く効果が重ならず表にある物だけ
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const P = 'monster-hero/src/parts/';
const ctx = { console }; vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgNames = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}
this.Z = { BEAT_QUEST_TECH_FX, BEAT_QUEST_FX_SPECIES, BEAT_QUEST_FX_RARITY, BEAT_QUEST_NEW_TECHS, BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_EXTRAS, ASSISTANT_MASMON_TECHS, HERO_ATK_NAMES, ALL_PLAYER_MONSTERS,
  beatQuestTechFxIds, beatQuestTechEffects, beatQuestFxValue, beatQuestTurnStart, beatQuestTurnApply, beatQuestTurnOrder, BEAT_QUEST_TURN_BOSSES, beatQuestFoeWeak, beatQuestTechCost, BEAT_QUEST_SUPPORT_HIT, beatQuestWeaponSpecies, beatQuestWeaponMake, beatQuestWeaponTechs, beatQuestWeaponTechOf, beatQuestWeaponStartStage, beatQuestWeaponAddMastery, beatQuestSubTech, beatQuestTechsOf };`, ctx);
const Z = ctx.Z, FX = Z.BEAT_QUEST_TECH_FX;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

// 1. 表の形
const ids = Object.keys(FX);
ok('効果は18(下書きの16 + 属性の弱み・窓口の判断 12/14 案A + かばう・台帳 r1216-001 タンク型)', ids.length === 18, ids.length);
ok('どの効果も 名前・札の字・かかる先・熟練0→5 の数字・続く長さ・ガッツの重み がある', ids.every((k) => { const f = FX[k]; return f.name && f.s && ['foe', 'ally', 'self'].includes(f.side) && Array.isArray(f.v) && f.v.length === 2 && f.v[1] > f.v[0] && Number.isInteger(f.turns) && f.w > 0 && f.text; }));
ok('札の字は3字まで(札の1行に入る)', ids.every((k) => [...FX[k].s].length <= 3), ids.filter((k) => [...FX[k].s].length > 3).join());
ok('画面の名前は「麻痺」「火傷」の漢字(追記46)', FX.para.name === '麻痺' && FX.burn.name === '火傷');
ok('ガッツの重みは下書き(GUTS.md)のとおり', same(Object.fromEntries(ids.map((k) => [k, FX[k].w])), { atkDown: 6, defDown: 6, burn: 7, para: 6, slow: 4, pierce: 5, multi: 6, crit: 4, drain: 5, first: 3, atkUp: 8, defUp: 7, guts: 4, regen: 8, cover: 5, taunt: 2, stealth: 2, elWeak: 6 }));
const SP = Z.beatQuestWeaponSpecies();
ok('武器を持てる30種とも個性(3つ目)がある', SP.length === 30 && SP.every((sp) => Array.isArray(Z.BEAT_QUEST_FX_SPECIES[sp]) && FX[Z.BEAT_QUEST_FX_SPECIES[sp][0]] && FX[Z.BEAT_QUEST_FX_SPECIES[sp][2]]), SP.filter((sp) => !Z.BEAT_QUEST_FX_SPECIES[sp]).join());
{
  const named = SP.map((sp) => {
    const w = Z.beatQuestWeaponMake({ uid: 'nameaudit', sp, form: 'sword', rarity: 'L' }, () => 0.6);
    return Z.beatQuestWeaponTechOf(w, 'x');
  });
  ok('ガッツを戻す武器の技は30種とも専用名・効果と識別子はガッツ回復のまま',
    named.length === 30 && new Set(named.map((t) => t.name)).size === 30
    && named.every((t) => t.role === 'guts' && t.id === 'wq:nameaudit:x' && t.name && !t.name.includes('拍'))
    && named.find((t) => t.sp === 'Mocchi').name === 'もちっと本気');
}

// 2. 社長 OK の下書きと同じ並び(下書きの道具の入れ方: 自身のわざは技表の型・武器の流れのわざは同じ名前の自身のわざの型 か 通常=精密・固有=会心)
const draft = JSON.parse(read('docs/progress/beat-quest-tech-effects-2026-12-14/effects.json'));
// 形のわざ(20)は台帳 r1216-001(PLAN.md §14-2)で、効果の1つ目・2つ目を形ごとの決め打ちに変えた。下書きの前の形のわざの名前は下書きと比べず、下の「形のわざ」で見る
const FORM_OLD = new Set(['切り返し', '二段突き', '連打', '鈴の音', '癒しの光', '狙い撃ち', '連撃', '突進', '調べ', '叩き割り', '風払い', '絡め取り', '指揮', '引き裂き', '地鳴り', '居合', '返し刃', '断ち切り', '詠唱', '刈り取り']);
{
  const bad = [];
  for (const sp of Z.beatQuestWeaponSpecies()) for (const f of Z.BEAT_QUEST_WEAPON_FORMS) for (const ff of [f.f, ...Object.values(f.tank || {})]) {
    const got = Z.beatQuestTechFxIds({ ...ff, slot: 'f', fxIds: ff.fx }, sp);
    if (!(got.length === 3 && same(got.slice(0, 2), ff.fx) && new Set(got).size === 3 && got.every((id) => FX[id]))) bad.push(`${sp}:${ff.name} ${got}`);
  }
  ok('形のわざ(20形 + 剣の騎士の段)は1つ目・2つ目が PLAN.md §14-2 の決め打ち・3つ目は重ならない', !bad.length, bad.slice(0, 5).join(' / '));
}
{
  let n = 0; const bad = [];
  for (const sp of Object.keys(draft.bySp)) {
    const want = draft.bySp[sp], got = {};
    const self = Z.ASSISTANT_MASMON_TECHS.species[sp] || [], selfHabit = Object.fromEntries(self.map((t) => [t.name, t.habit]));
    const u = Z.ALL_PLAYER_MONSTERS[sp] && Z.ALL_PLAYER_MONSTERS[sp].unique;
    for (const nm of Z.HERO_ATK_NAMES[sp].slice(0, 9)) got[nm] = Z.beatQuestTechFxIds({ name: nm, habit: selfHabit[nm] || 'sure' }, sp);
    for (const nm of u.names.slice(0, 9)) got[nm] = Z.beatQuestTechFxIds({ name: nm, habit: selfHabit[nm] || 'crit' }, sp);
    for (const t of self) got[t.name] = Z.beatQuestTechFxIds(t, sp);
    for (const x of Z.BEAT_QUEST_WEAPON_EXTRAS) {
      if (x.id !== 'guts') { got[x.name] = Z.beatQuestTechFxIds({ ...x, slot: 'x' }, sp); continue; }
      // 下書きでは共通名。現在の表示名を変えても、同じ枠・IDの実物を旧効果表と比較する。
      const item = Z.beatQuestWeaponMake({ uid: 'effectaudit', sp, form: 'sword', rarity: 'R' }, () => 0.6);
      got['気合いの拍'] = Z.beatQuestTechFxIds(Z.beatQuestWeaponTechOf(item, 'x'), sp);
    }
    for (const [nm] of Z.BEAT_QUEST_NEW_TECHS[sp] || []) got[nm] = Z.beatQuestTechFxIds({ name: nm, habit: 'sure', role: 'heal' }, sp);
    for (const nm of Object.keys(want)) { if (FORM_OLD.has(nm)) continue; n++; if (!same(want[nm], got[nm])) bad.push(`${sp}:${nm} ${want[nm]} → ${got[nm]}`); }
  }
  ok(`下書き(社長 OK)の全部のわざ ${n} と同じ並び`, n > 700 && !bad.length /* 前は 1388(> 1000)。形のわざ 20 × 30種 = 600 は上の「形のわざ」の検査へ移した */, bad.slice(0, 5).join(' / '));
}

// 3. 数と数字
{
  const own = Z.beatQuestTechsOf('Mocchi').find((t) => t.name === 'モッチ砲');
  const e = Z.beatQuestTechEffects(own, { sp: 'Mocchi', mastery: 5 });
  ok('自身のわざは効果1つ・熟練0の数字で固定(熟練を渡しても上がらない)', e.length === 1 && e[0].id === 'defDown' && e[0].v === 10 && e[0].mastery === 0, JSON.stringify(e.map((x) => [x.id, x.v])));
  const w = (rarity) => Z.beatQuestWeaponTechs(Z.beatQuestWeaponMake({ uid: 'c1', sp: 'Mocchi', form: 'sword', rarity }, () => 0.1)).find((t) => t.slot === 'n');
  const cnt = ['N', 'U', 'R', 'L'].map((r) => Z.beatQuestTechEffects(w(r)).length);
  ok('武器のわざの数 ふつう1・レア2・エピック2・伝説3', same(cnt, [1, 2, 2, 3]), cnt.join());
  const eU = Z.beatQuestTechEffects(w('U')), eR = Z.beatQuestTechEffects(w('R'));
  ok('レアは ×1・エピックは数字 ×1.25', eU.every((x) => x.v === FX[x.id].v[0]) && eR.every((x) => x.v === Math.round(FX[x.id].v[0] * 1.25 * 10) / 10), `${eU.map((x) => x.v)} / ${eR.map((x) => x.v)}`);
  const l5 = Z.beatQuestTechEffects(w('L'), { mastery: 5 }), l0 = Z.beatQuestTechEffects(w('L'), { mastery: 0 });
  ok('伝説の熟練5 は 熟練5の数字 ×1.25', l5.every((x) => x.v === Math.round(FX[x.id].v[1] * 1.25 * 10) / 10), l5.map((x) => `${x.id}${x.v}`).join());
  ok('熟練0 と 熟練5 の間はまっすぐ(熟練の段が上がると数字が下がらない)', [0, 1, 2, 3, 4, 5].every((m, i, a) => i === 0 || Z.beatQuestFxValue('burn', m) >= Z.beatQuestFxValue('burn', a[i - 1])) && Z.beatQuestFxValue('burn', 0) === 8 && Z.beatQuestFxValue('burn', 5) === 15);
  ok('熟練は 0〜5 に収める(壊れた値・はみ出した値)', Z.beatQuestTechEffects(w('N'), { mastery: 99 })[0].mastery === 5 && Z.beatQuestTechEffects(w('N'), { mastery: 'x' })[0].mastery === 0 && Z.beatQuestTechEffects(w('N'), { mastery: -3 })[0].mastery === 0);
  ok('わざが無い・名前が無いときは空', same(Z.beatQuestTechEffects(null), []) && same(Z.beatQuestTechEffects({}), []));
}

// 4. 全部の子・形・レア度で、付く効果が重ならず表にある物だけ
{
  let n = 0; const bad = [];
  for (const sp of SP) for (const f of Z.BEAT_QUEST_WEAPON_FORMS) for (const r of ['N', 'U', 'R', 'L']) {
    for (const t of Z.beatQuestWeaponTechs(Z.beatQuestWeaponMake({ uid: 'c', sp, form: f.id, rarity: r }, () => 0.3))) {
      n++; const e = Z.beatQuestTechEffects(t), want = Z.BEAT_QUEST_FX_RARITY[r].n;
      if (e.length !== want || new Set(e.map((x) => x.id)).size !== e.length || e.some((x) => !FX[x.id])) bad.push(`${sp}/${f.id}/${r}/${t.name}`);
    }
  }
  ok(`武器のわざ ${n} 本(30種×20形×4レア度)の効果の数・重なり`, n > 5000 && !bad.length, bad.slice(0, 5).join(' / '));
  const selfBad = [];
  for (const sp of SP) for (const t of Z.beatQuestTechsOf(sp)) { const e = Z.beatQuestTechEffects(t, { sp }); if (e.length !== 1 || !FX[e[0].id]) selfBad.push(`${sp}/${t.name}`); }
  ok('自身のわざは全部効果が1つ', !selfBad.length, selfBad.slice(0, 5).join(' / '));
}

// 5. 戦いに効かせる(その2: 敵にかかる物)。わざは武器の伝説(効果3つ)を作って隊員に持たせる
{
  const party = { members: [{ sp: 'Mocchi', name: 'a' }, { sp: 'Tiger', name: 'b' }, { sp: 'Pixie', name: 'c' }] };
  const boss0 = Z.BEAT_QUEST_TURN_BOSSES[0];
  const W = (name, extra = {}) => ({ id: 'wq:t1:n', name, kind: 'pow', dist: [1], power: 30, guts: 20, rank: 3, habit: 'sure', dan: 3, stars: 2, slot: 'n', stage: 5, from: 'weapon', sp: 'Kyubi', rarity: 'L', ...extra });
  // 隊員0 の番から始める戦い。kind … 'minion' か 'boss'
  const fight = (t, kind = 'minion') => {
    const st = Z.beatQuestTurnStart({ party, boss: { ...boss0, kind }, tier: 2 });
    st.members[0].techs = [t.id]; st.members[0].wt = { [t.id]: t }; st.members[0].sp = 'Kyubi';
    st.queue = [{ who: 'ally', i: 0 }, { who: 'ally', i: 1 }, { who: 'foe', i: 0 }, { who: 'ally', i: 2 }];
    return st;
  };
  const fx = (st, id) => (st.foe.buffs || []).find((x) => x.id === id);
  const fire = W('狐火', { habit: 'heavy' }); // 火傷・防御ダウン(型「重撃」)・隠れ身(伝説)
  ok('使うわざの効果(狐火 伝説): 火傷・防御ダウン・…', same(Z.beatQuestTechEffects(fire).map((x) => x.id).slice(0, 2), ['burn', 'defDown']), Z.beatQuestTechEffects(fire).map((x) => x.id).join());
  const lo = Z.beatQuestTurnApply(fight(fire), { rate: 0.59 }, fire.id);
  ok('成績 60% 未満ではかからない', !(lo.foe.buffs || []).length);
  const mid = Z.beatQuestTurnApply(fight(fire), { rate: 0.7 }, fire.id), hi = Z.beatQuestTurnApply(fight(fire), { rate: 0.95 }, fire.id);
  ok('成績 60% 以上でかかる・90% 以上は1ラウンド長い(火傷 3 → 4)', fx(mid, 'burn') && fx(mid, 'burn').turns === 3 && fx(hi, 'burn').turns === 4 && fx(hi, 'defDown').turns === 3);
  ok('数字は伝説の ×1.25(火傷 8 → 10・防御ダウン 10 → 12.5)', fx(hi, 'burn').v === 10 && fx(hi, 'defDown').v === 12.5);
  ok('記録に かけた効果 が残る', same(hi.log.slice(-1)[0].fx.slice(0, 2), ['burn', 'defDown']));
  const bs = Z.beatQuestTurnApply(fight(fire, 'boss'), { rate: 0.95 }, fire.id);
  ok('ボスは数字が半分・1ラウンド短い(火傷 5・3ラウンド)', fx(bs, 'burn').v === 5 && fx(bs, 'burn').turns === 3);
  // 同じ効果は重ならない(強い数字・長い方)
  const st2 = fight(fire); st2.foe.buffs = [{ id: 'burn', name: '火傷', turns: 1, bad: true, v: 20, base: 5 }];
  const re = Z.beatQuestTurnApply(st2, { rate: 0.95 }, fire.id);
  ok('同じ効果は重ならない(強い数字・長い方を残す)', re.foe.buffs.filter((x) => x.id === 'burn').length === 1 && fx(re, 'burn').v === 20 && fx(re, 'burn').turns === 4);
  const st3 = fight(fire); st3.foe.buffs = [{ id: 'slow', name: '鈍足', turns: 2, bad: true, v: 10 }, { id: 'para', name: '麻痺', turns: 1, bad: true, v: 10 }, { id: 'atkDown', name: '攻↓', turns: 2, bad: true, v: 10 }];
  const full = Z.beatQuestTurnApply(st3, { rate: 0.95 }, fire.id);
  ok('悪い物は3つまで(4つ目は一番古い物と入れ替わる)', full.foe.buffs.filter((x) => x.bad).length === 3 && !fx(full, 'slow') && !fx(full, 'para') && fx(full, 'burn') && fx(full, 'defDown'));
  // 防御ダウン: 次の攻撃のダメージが増える(装備の上限の内側)
  const plain = W('ふつうの一撃', { id: 'wq:t2:n' });
  const a0 = fight(plain); const d0 = Z.beatQuestTurnApply(a0, { rate: 1 }, plain.id).dealt;
  const a1 = fight(plain); a1.foe.buffs = [{ id: 'defDown', name: '防↓', turns: 2, bad: true, v: 20 }]; const d1 = Z.beatQuestTurnApply(a1, { rate: 1 }, plain.id).dealt;
  ok('防御ダウン 20% で与えるダメージ ×1.2', Math.abs(d1 / d0 - 1.2) < 0.03, `${d0} → ${d1}`);
  const a2 = fight(plain); a2.foe.buffs = [{ id: 'defDown', name: '防↓', turns: 2, bad: true, v: 500 }]; a2.members[0].fx = { atk: 1.3 };
  const a3 = fight(plain); a3.members[0].fx = { atk: 1.3 };
  const d2 = Z.beatQuestTurnApply(a2, { rate: 1 }, plain.id).dealt, d3 = Z.beatQuestTurnApply(a3, { rate: 1 }, plain.id).dealt;
  ok('防御ダウンは装備の攻撃と同じ足し算で上限(×2.4 まで)の内側', d2 / d3 <= 2.4 / 2.3 + 0.02, `${d3} → ${d2}`);
  // 火傷: ラウンドの終わりに 当てたダメージ × 数字% が入る
  let b = Z.beatQuestTurnApply(fight(fire), { rate: 0.95 }, fire.id); const base = fx(b, 'burn').base;
  const hp0 = b.foe.hp; let g = 0; while (b.round === 1 && !b.over && g++ < 10) b = Z.beatQuestTurnApply(b, 0.5, b.queue[0].who === 'ally' ? b.members[b.queue[0].i].techs[0] : null);
  const burnLog = b.log.find((x) => x.burn);
  ok('火傷はラウンドの終わりに 当てたダメージ × 10%(伝説)・1つ減る', burnLog && burnLog.burn === Math.max(1, Math.round(base * 0.1)) && fx(b, 'burn').turns === 3, `${burnLog && burnLog.burn} / ${base}`);
  ok('防御ダウンはラウンドの終わりに1つ減る(3 → 2)', fx(b, 'defDown') && fx(b, 'defDown').turns === 2);
  // 攻撃ダウン・麻痺: 敵の技が弱まり、敵の番ごとに1つ減る。麻痺は敵の番が最後に回る(ボスは順を変えない)
  const zap = W('ギガサンダー', { id: 'wq:t3:n', sp: 'Pixie' });
  ok('ギガサンダーの1つ目は麻痺', Z.beatQuestTechEffects(zap)[0].id === 'para');
  const p1 = Z.beatQuestTurnApply(fight(zap), { rate: 0.95 }, zap.id);
  ok('麻痺: 敵の番がこのラウンドの最後に回る', p1.queue[p1.queue.length - 1].who === 'foe' && p1.queue[0].who === 'ally' && Z.beatQuestFoeWeak(p1.foe) && p1.foe.drained === true);
  const pb = Z.beatQuestTurnApply(fight(zap, 'boss'), { rate: 0.95 }, zap.id);
  ok('麻痺: ボスは番の順を変えない(攻撃が弱まる分だけ)', pb.queue[1].who === 'foe' && !!fx(pb, 'para'));
  const toFoe = (s0) => { let s = s0, k = 0; while (s.queue[0] && s.queue[0].who !== 'foe' && k++ < 10) s = Z.beatQuestTurnApply(s, 0.5, s.members[s.queue[0].i].techs[0]); return s; };
  const f1 = toFoe(p1), f0 = JSON.parse(JSON.stringify(f1)); f0.foe.buffs = []; f0.foe.drained = false;
  const h1 = Z.beatQuestTurnApply(f1, 0.5, null), h0 = Z.beatQuestTurnApply(f0, 0.5, null);
  ok('麻痺した敵の技はダメージが小さく(−数字%)、敵の番のあと1つ減る(成績90%以上で 2 → 1)', h1.log.slice(-1)[0].v < h0.log.slice(-1)[0].v && h1.log.slice(-1)[0].drained && fx(f1, 'para').turns === 2 && fx(h1, 'para').turns === 1);
  const h2 = Z.beatQuestTurnApply(toFoe(Z.beatQuestTurnApply(fight(zap), { rate: 0.7 }, zap.id)), 0.5, null);
  ok('成績90%未満の麻痺は敵の番1回で消える', !fx(h2, 'para') && !Z.beatQuestFoeWeak(h2.foe) && !h2.foe.drained);
  // 鈍足: 次のラウンドの順で敵が遅くなる(ボスは変えない)
  const sl = fight(plain); sl.foe.speed = 999; sl.foe.buffs = [{ id: 'slow', name: '鈍足', turns: 2, bad: true, v: 2000 }];
  ok('鈍足: 敵の素早さが下がって番が後ろになる・ボスには効かない', Z.beatQuestTurnOrder(sl).slice(-1)[0].who === 'foe' && Z.beatQuestTurnOrder({ ...sl, foe: { ...sl.foe, kind: 'boss' } })[0].who === 'foe');
  // 支援・回復のわざでも敵にかかる効果はかかる。攻める番の支えは威力の 70% を当てる(r1216-001 Q14-7・Q14-9・前は当てなかった)
  const sup = W('ヒールソング', { id: 'wq:t4:n', sp: 'Mia' });
  const sh = Z.beatQuestTurnApply(fight(sup), { rate: 0.95 }, sup.id);
  ok('支援・回復のわざは効き目と、威力の 70% のダメージ(記録は heal のまま・dmg に当てた分・Q14-9)', sh.dealt > 0 && sh.log.slice(-1)[0].k === 'heal' && sh.log.slice(-1)[0].dmg === sh.dealt && Z.BEAT_QUEST_SUPPORT_HIT === 0.7);
}

// 6. 戦いに効かせる(その3: 自分・味方にかかる物)
{
  const party = { members: [{ sp: 'Mocchi', name: 'a' }, { sp: 'Tiger', name: 'b' }, { sp: 'Pixie', name: 'c' }] };
  const boss0 = Z.BEAT_QUEST_TURN_BOSSES[0];
  const W = (name, extra = {}) => ({ id: 'wq:s1:n', name, kind: 'pow', dist: [1], power: 30, guts: 20, rank: 3, habit: 'sure', dan: 3, stars: 2, slot: 'n', stage: 5, from: 'weapon', sp: 'Mocchi', rarity: 'L', ...extra });
  const fight = (t, sp = 'Mocchi') => {
    const st = Z.beatQuestTurnStart({ party, boss: { ...boss0, kind: 'minion' }, tier: 2 });
    st.members[0].techs = [t.id]; st.members[0].wt = { [t.id]: t }; st.members[0].sp = sp;
    st.queue = [{ who: 'ally', i: 0 }, { who: 'ally', i: 1 }, { who: 'foe', i: 0 }, { who: 'ally', i: 2 }];
    return st;
  };
  const ids = (t, sp) => Z.beatQuestTechEffects(t, { sp }).map((x) => x.id);
  const bf = (m, id) => (m.buffs || []).find((x) => x.id === id);
  // 攻撃アップ: 味方全員に2ラウンド(90%以上で3)。次の攻撃のダメージが増える
  const cheer = W('もちもち応援', { id: 'wq:s2:f', slot: 'f', role: 'cheer', habit: 'sure' }); // 新しく作ったわざ(強化): 攻撃アップ・…
  ok('もちもち応援の1つ目は攻撃アップ', ids(cheer, 'Mocchi')[0] === 'atkUp', ids(cheer, 'Mocchi').join());
  const c1 = Z.beatQuestTurnApply(fight(cheer), { rate: 0.95 }, cheer.id);
  ok('攻撃アップは生きている味方全員に・90%以上で3ラウンド・数字は伝説の ×1.25', c1.members.every((m) => bf(m, 'atkUp') && bf(m, 'atkUp').turns === 3 && bf(m, 'atkUp').v === 12.5));
  const plain = W('ためし打ち', { id: 'wq:s3:n', rarity: 'N', habit: 'drain' }); // 1つ目は攻撃ダウン(このわざのダメージは変わらない)
  const base = fight(plain); const d0 = Z.beatQuestTurnApply(base, { rate: 1 }, plain.id).dealt;
  const up = fight(plain); up.members[0].buffs = [{ id: 'atkUp', name: '攻↑', turns: 2, bad: false, v: 20 }]; const d1 = Z.beatQuestTurnApply(up, { rate: 1 }, plain.id).dealt;
  ok('攻撃アップ 20% で与えるダメージ ×1.2', Math.abs(d1 / d0 - 1.2) < 0.03, `${d0} → ${d1}`);
  const huge = fight(plain); huge.members[0].fx = { atk: 1.3 }; huge.members[0].buffs = [{ id: 'atkUp', name: '攻↑', turns: 2, bad: false, v: 900 }];
  const ref = fight(plain); ref.members[0].fx = { atk: 1.3 };
  const dh = Z.beatQuestTurnApply(huge, { rate: 1 }, plain.id).dealt, dr = Z.beatQuestTurnApply(ref, { rate: 1 }, plain.id).dealt;
  ok('攻撃アップも装備の上限の内側', dh / dr <= 2.4 / 2.3 + 0.02, `${dr} → ${dh}`);
  // 連撃・防御無視: その場で増える(記録に hits: 2)
  const multi = W('デンプシーロール', { id: 'wq:s4:n', rarity: 'N' });
  ok('デンプシーロールの1つ目は連撃', ids(multi, 'Ham')[0] === 'multi');
  const m0 = fight(plain), m1 = fight(multi, 'Ham');
  const dm0 = Z.beatQuestTurnApply(m0, { rate: 1 }, plain.id).dealt, mm = Z.beatQuestTurnApply(m1, { rate: 1 }, multi.id), dm1 = mm.dealt;
  ok('連撃(ふつう 10%): ダメージ ×1.1・記録に2回', Math.abs(dm1 / dm0 - 1.1) < 0.03 && mm.log.slice(-1)[0].hits === 2, `${dm0} → ${dm1}`);
  const lowM = Z.beatQuestTurnApply(fight(multi, 'Ham'), { rate: 0.5 }, multi.id), lowP = Z.beatQuestTurnApply(fight(plain), { rate: 0.5 }, plain.id);
  ok('成績60%未満は連撃もかからない', lowM.dealt === lowP.dealt && !lowM.log.slice(-1)[0].hits);
  const pier = W('ためし突き', { id: 'wq:s5:n', rarity: 'N' }); // 名前で「突き」→ 防御無視
  ok('「突き」の1つ目は防御無視', ids(pier, 'Mocchi')[0] === 'pierce');
  const dp = Z.beatQuestTurnApply(fight(pier), { rate: 1 }, pier.id).dealt;
  ok('防御無視でダメージが増える', dp > d0, `${d0} → ${dp}`);
  // 会心アップ: 型が会心でないわざは MARVELOUS 95% − 数字 で会心
  const sh = W('ためし斬', { id: 'wq:s6:n', rarity: 'N' }); // 名前で「斬」→ 会心アップ
  ok('「斬」の1つ目は会心アップ', ids(sh, 'Mocchi')[0] === 'crit');
  const k1 = Z.beatQuestTurnApply(fight(sh), { rate: 1, marv: 0.86 }, sh.id), k0 = Z.beatQuestTurnApply(fight(sh), { rate: 1, marv: 0.84 }, sh.id);
  ok('会心アップ(10ポイント): 型が精密でも MARVELOUS 85% 以上で会心', k1.log.slice(-1)[0].crit === true && !k0.log.slice(-1)[0].crit && Math.abs(k1.dealt / k0.dealt - 1.5) < 0.02);
  // 吸収: 与えたダメージの一部で体力が戻る
  const kiss = W('ためしキス', { id: 'wq:s7:n', rarity: 'N' });
  ok('「キス」の1つ目は吸収', ids(kiss, 'Mocchi')[0] === 'drain');
  const ks = fight(kiss); ks.members[0].hp = 1; const ka = Z.beatQuestTurnApply(ks, { rate: 1 }, kiss.id);
  ok('吸収(ふつう 8%): 与えたダメージ × 8% 戻る', ka.members[0].hp === 1 + Math.max(1, Math.round(ka.dealt * 0.08)), `${ka.dealt} → +${ka.members[0].hp - 1}`);
  // ガッツ回復: 使った後に戻る
  const gt = W('ためし気合', { id: 'wq:s8:n', rarity: 'N' });
  ok('「気合」の1つ目はガッツ回復', ids(gt, 'Mocchi')[0] === 'guts');
  const ga = Z.beatQuestTurnApply(fight(gt), { rate: 1 }, gt.id);
  ok('ガッツ回復(ふつう +8): 使うガッツを払った後に戻る', ga.members[0].guts === Math.min(100, 100 - Z.beatQuestTechCost(gt) + 8), ga.members[0].guts);
  // 挑発・隠れ身: ヘイトの足し引き
  const tn = W('ためし求愛', { id: 'wq:s9:n', rarity: 'N' }), hd = W('ためしミラージュ', { id: 'wq:s10:n', rarity: 'N' });
  ok('「求愛」は挑発・「ミラージュ」は隠れ身', ids(tn, 'Mocchi')[0] === 'taunt' && ids(hd, 'Mocchi')[0] === 'stealth');
  const h0 = fight(tn); h0.hate = [30, 30, 30];
  const ht = Z.beatQuestTurnApply(h0, { rate: 1 }, tn.id), hs = Z.beatQuestTurnApply(Object.assign(fight(hd), { hate: [30, 30, 30] }), { rate: 1 }, hd.id);
  ok('挑発でヘイトが上がり、隠れ身で下がる', ht.hate[0] > hs.hate[0] + 30, `${ht.hate[0]} / ${hs.hate[0]}`);
  // 防御アップ: 受けるダメージが減る
  const toFoe = (s0) => { let s = s0, k = 0; while (s.queue[0] && s.queue[0].who !== 'foe' && k++ < 10) s = Z.beatQuestTurnApply(s, 0.5, s.members[s.queue[0].i].techs[0]); return s; };
  const f0 = toFoe(fight(plain)); const f1 = JSON.parse(JSON.stringify(f0)); f1.members.forEach((m) => { m.buffs = [{ id: 'defUp', name: '防↑', turns: 2, bad: false, v: 20 }]; });
  const hv0 = Z.beatQuestTurnApply(f0, 0.5, null).log.slice(-1)[0].v, hv1 = Z.beatQuestTurnApply(f1, 0.5, null).log.slice(-1)[0].v;
  ok('防御アップ 20% で受けるダメージ ×0.8', Math.abs(hv1 / hv0 - 0.8) < 0.03, `${hv0} → ${hv1}`);
  // 自然回復・先制: ラウンドの終わりに戻る / 次のラウンドで先に動く。数ラウンドの物はラウンドの終わりに1つ減る
  const r0 = fight(plain); r0.members.forEach((m) => { m.hp = Math.round(m.hpMax / 2); m.buffs = [{ id: 'regen', name: '回復', turns: 3, bad: false, v: 6 }]; });
  r0.members[2].buffs.push({ id: 'first', name: '先制', turns: 2, bad: false, v: 9999 });
  let rr = r0, g = 0; while (rr.round === 1 && !rr.over && g++ < 10) rr = Z.beatQuestTurnApply(rr, 0.5, rr.queue[0].who === 'ally' ? rr.members[rr.queue[0].i].techs[0] : null);
  ok('自然回復: ラウンドの終わりに最大の6%戻り、1つ減る', rr.members.every((m) => m.hp <= 0 || bf(m, 'regen').turns === 2));
  ok('先制: 次のラウンドで先に動き、ラウンドの終わりに1つ減る', rr.queue[0].who === 'ally' && rr.queue[0].i === 2 && bf(rr.members[2], 'first').turns === 1);
}

// 7. 使うガッツの式(その4・追記45・46 Q7)。GUTS.md の「自身のわざ(効果1) 新」の列と同じ数字
{
  // 威力の分は ×1.0(12/14 窓口の判断 案A・追記48。GUTS.md は ×1.0 で作り直した)
  const want = { Mocchi: { モッチ砲: 31, 超モッチ砲: 56 }, Golem: { 合掌: 33 }, Ham: { おなら: 18 }, Pixie: { ギガサンダー: 44 }, Suezo: { テレポート: 20 }, Monol: { 'トリオビーム∞': 51 }, Plant: { 捕食: 43 },
    Zan: { ミラージュシフト: 22 }, Eiki: { 絶影桜華乱舞: 52 }, KenshiMocchi: { 'スターバースト・ストリーム': 54 }, Ark: { 神光よ汚れを祓え: 15 }, Snegurochka: { アイスコフィン: 12 }, Kyubi: { 狐火: 22 },
    Kuromy: { 夢くいウィング: 17 }, Ghost: { スリーセブン: 45 }, Orihime: { 求愛: 20 } };
  const bad = [];
  for (const [sp, l] of Object.entries(want)) for (const [n, v] of Object.entries(l)) { const t = Z.beatQuestTechsOf(sp).find((x) => x.name === n); const c = t ? Z.beatQuestTechCost(t) : null; if (c !== v) bad.push(`${sp}:${n} ${v}→${c}`); }
  ok('自身のわざの使うガッツが下書き(GUTS.md)の代表17本と同じ', !bad.length, bad.join(' / '));
  const W = (extra) => ({ id: 'wq:g:n', name: 'ためし', kind: 'pow', dist: [1], power: 30, guts: 34, rank: 4, habit: 'sure', slot: 'n', from: 'weapon', sp: 'Mocchi', rarity: 'L', ...extra });
  const l0 = W(), e0 = Z.beatQuestTechEffects(l0), want0 = Math.round(Math.max(6, Math.round(34 * 1.0)) + e0.reduce((n, e) => n + e.w * 1.25, 0));
  ok('武器 伝説・熟練0: 威力の分(×1.0)+ 効果3つの重み × 1.25', Z.beatQuestTechCost(l0) === Math.min(95, want0), `${Z.beatQuestTechCost(l0)} / ${want0}`);
  const l5 = W({ fxMastery: 5 }), want5 = Math.round(Math.max(6, Math.round(34 * 1.0)) + e0.reduce((n, e) => n + e.w * 1.5 * 1.25, 0));
  ok('熟練5 は効果の分 ×1.5', Z.beatQuestTechCost(l5) === Math.min(95, want5), `${Z.beatQuestTechCost(l5)} / ${want5}`);
  ok('上限は95(満タンからなら必ず撃てる)', Z.beatQuestTechCost(W({ guts: 200, fxMastery: 5 })) === 95);
  ok('省エネは全部を半分', Z.beatQuestTechCost(W({ habit: 'eco' })) === Math.round(Z.beatQuestTechCost(W({ habit: 'eco', id: 'x' , fxMastery: 0 })) ) && Z.beatQuestTechCost(W({ habit: 'eco' })) === Math.round(Math.min(95, Math.round(Math.max(6, Math.round(34 * 1.0)) + Z.beatQuestTechEffects(W({ habit: 'eco' })).reduce((n, e) => n + e.w * 1.25, 0))) / 2));
  ok('効果の多い伝説は ふつうより重い', Z.beatQuestTechCost(W()) > Z.beatQuestTechCost(W({ rarity: 'N' })));
}

// 8. 熟練(その6・追記47 案A): 流れのわざは「選んでいる段 − 始まりの段」・形のわざ/添えのわざは lv。保存の形はそのまま
{
  const w0 = Z.beatQuestWeaponMake({ uid: 'm1', sp: 'Mocchi', form: 'bow', rarity: 'L' }, () => 0.2);
  const s0 = Z.beatQuestWeaponStartStage('bow', 'L', 'n');
  ok('作ったばかりの武器は熟練0', Z.beatQuestWeaponTechs(w0).every((t) => t.fxMastery === 0));
  const at = (stage, pick) => ({ ...w0, techs: w0.techs.map((t) => (t.slot === 'n' ? { ...t, stage, pick } : t.slot === 'f' ? { ...t, lv: 3 } : t)) });
  ok('流れのわざ: 選んでいる段 − 始まりの段(段+2 → 熟練2)', Z.beatQuestWeaponTechOf(at(s0 + 2, s0 + 2), 'n').fxMastery === 2);
  ok('前の段を選ぶと熟練もその段の分', Z.beatQuestWeaponTechOf(at(s0 + 2, s0 + 1), 'n').fxMastery === 1);
  ok('熟練は5まで', Z.beatQuestWeaponTechOf(at(9, 9), 'n').fxMastery <= 5);
  ok('形のわざは熟練の段 lv(3)', Z.beatQuestWeaponTechOf(at(s0, s0), 'f').fxMastery === 3);
  const t2 = Z.beatQuestWeaponTechOf(at(s0 + 2, s0 + 2), 'n');
  ok('効果の数字は熟練2の値(伝説 ×1.25)', Z.beatQuestTechEffects(t2).every((e) => e.mastery === 2 && e.v === Z.beatQuestFxValue(e.id, 2, 1.25)));
  const subItem = { ...w0, techs: w0.techs.map((t) => t.slot === 'x' ? { ...t, lv: 2 } : t) };
  const subTech = Z.beatQuestSubTech(subItem, 'u');
  ok('サブ武器のわざも同じ熟練', subTech.id === Z.beatQuestWeaponTechOf(subItem, 'x').id && subTech.fxMastery === 2);
  const up = Z.beatQuestWeaponAddMastery(w0, 'n', 999).weapon;
  ok('上手に叩いて進化すると熟練も上がる(保存する techs の形は変わらない)', Z.beatQuestWeaponTechOf(up, 'n').fxMastery >= 1 && Object.keys(up.techs.find((t) => t.slot === 'n')).sort().join() === Object.keys(w0.techs.find((t) => t.slot === 'n')).sort().join());
  const sw = Z.beatQuestWeaponMake({ uid: 'm2', sp: 'Mocchi', form: 'sword', rarity: 'N' }, () => 0.2);
  // 使うガッツ(beatQuestTechCost)は種族なしで効果を数え、戦いは sp: m.sp で引く。自身のわざはどちらも同じ並び(種族で決まるのは3つ目だけ・ミハリ 12/14)
  { const bad = []; for (const sp of Object.keys(Z.ASSISTANT_MASMON_TECHS.species).concat(['Jack'])) for (const t of Z.beatQuestTechsOf(sp)) if (Z.beatQuestTechEffects(t).map((e) => e.id).join() !== Z.beatQuestTechEffects(t, { sp }).map((e) => e.id).join()) bad.push(`${sp}:${t.name}`);
    ok('自身のわざは 種族なし と 種族あり で効果が同じ(使うガッツと戦いがずれない)', !bad.length, bad.slice(0, 3).join(' / ')); }
  ok('上限の段が始まりと同じ武器(ふつうの剣)は熟練0のまま', Z.beatQuestWeaponTechOf(Z.beatQuestWeaponAddMastery(sw, 'n', 999).weapon, 'n').fxMastery === 0);
}

console.log(ng ? `NG ${ng} 件` : 'わざの追加の効果: すべて OK');
process.exit(ng ? 1 : 0);

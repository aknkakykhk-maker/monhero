#!/usr/bin/env node
// ビートクエストの装備と技の総点検。node tools/mode/beat-quest-weapon-tech-audit-check.js
// 形を無条件に総当たりせず、持てる子・形の表から落とし物を作る。実際の保存先・ランキングには接続しない。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const read = (p) => fs.readFileSync(path.resolve(__dirname, '../..', p), 'utf8');
const docs = 'docs/progress/beat-quest-weapon-tiers-2026-12-15/';
const plan = read(docs + 'PLAN.md'), learn = read(docs + 'TECH-LEARN-PLAN.md');
// 設計の表を直接照合する。章の番号で切り、前後に測定表が増えても別の表を拾わない。
const rows = (text, section) => {
  const lines = text.split(/\r?\n/), start = lines.findIndex((s) => s.startsWith(section));
  if (start < 0) throw Error('見出しが見つからない: ' + section);
  const out = new Map();
  for (const line of lines.slice(start + 1)) {
    if (/^##/.test(line)) break;
    if (!/^\s*\|/.test(line)) continue;
    const [k, ...v] = line.split('|').slice(1, -1).map((s) => s.trim().replace(/\*\*/g, ''));
    if (k && !/^---/.test(k)) out.set(k, v);
  }
  return out;
};
const ally = read('monster-hero/data/ally-monsters.js');
const imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const source = [
  ...imgs.map((s) => 'var ' + s + ' = "";'), ally, read('monster-hero/data/assistant-masmon-techs.js'),
  ...['39-beat-quest', '39-beat-quest-turn', '39-beat-quest-weapon'].map((f) => read('monster-hero/src/parts/' + f + '.jsx')),
].join('\n;\n');
vm.runInNewContext(source + '\n;(' + audit.toString() + ')();', {
  console, RHYTHM_LANE_COUNT: 6, forms: rows(plan, '## 1. '), weapons: rows(plan, '## 2. '), firstTwo: rows(learn, '### 12-1. '),
  skills: rows(plan, '### 14-2. '), knight: rows(plan, '### 14-5. '),
  draft: JSON.parse(read('docs/progress/beat-quest-tech-effects-2026-12-14/effects.json')).bySp,
});

function audit() {
  const spList = beatQuestWeaponSpecies(), allForms = new Set(), shown = new Set();
  let pairs = 0, drops = 0, slots = 0, used = 0, both = 0, subCases = 0, priority = 0, fallback = 0;
  let where = '全体';
  const expect = (ok, why) => { if (!ok) throw Error(where + '：' + why); };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  const distinct = (a) => new Set(a).size === a.length;
  const dropSlots = { N: 'nu', U: 'nuf', R: 'nufx', L: 'nufxL' };
  const extras = { el: '属性の一撃', all: '総攻撃', guts: '気合いの拍', guard: '守りの構え' };
  // §14-2 の例外。6種の専用技は騎士段も含めて形の技より優先。
  const special = {
    Eiki: '花鎮めの舞', KenshiMocchi: 'もち心の構え', Golem: '苔むす休息',
    Zan: '影走りの息継ぎ', Mocchi: 'もちもち応援', Tiger: 'たてがみの威嚇',
  };
  const support = { 魔導書: 'guard', タクト: 'cheer', 扇: 'wind', 笛: 'heal', 鈴: 'mend' };
  const boss = { ...BEAT_QUEST_TURN_BOSSES[0], kind: 'minion', speed: 1, songId: Object.keys(BEAT_QUEST_SONG_GRID).find((k) => BEAT_QUEST_SONG_GRID[k].bgm) };
  const count = (r) => ({ N: 1, U: 2, R: 2, L: 3 })[r];
  const plain = (s) => s.split('(')[0];
  const checkSkill = (w, t, form, x) => {
    const { sp, tier, rarity: r } = w, f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
    const a = beatQuestTechEffects(t);
    expect(t.id === 'wq:' + w.uid + ':' + t.slot && t.name && t.sp === sp && t.rarity === r, '名前・出所 ' + t.id);
    expect(a.length === count(r) && distinct(a.map((e) => e.id)) && a.every((e) => e.v > 0), '効果の抜け・重複 ' + t.name);
    if (t.slot === 'f' && !special[sp]) {
      const royal = w.form === 'sword' && [4, 10].includes(tier);
      const table = royal ? knight.get(String(tier)) : skills.get(form);
      const name = table[royal ? 1 : 0], wanted = table.slice(2, 4);
      expect(t.name === plain(name) && same(a.slice(0, 2).map((e) => e.name), wanted.map(plain)), '形の名前・効果 ' + t.name);
      expect(beatQuestSupportOf(t) === (support[form] || ''), '形の支援先 ' + t.name);
    } else if (t.slot === 'x' || t.slot === 'f') {
      const name = t.slot === 'x' ? extras[x] : special[sp];
      expect(t.name === name && same(a.map((e) => e.id), draft[sp][name].slice(0, count(r))), '添え・専用の名前と効果 ' + name);
    } else {
      // §12-2 と本体の段の土台(形の差を足し、上限9にしてからレア度を引く)。
      const normal = t.slot === 'n', base = normal ? tier + Number(f.n >= 7) : Math.max(1, tier - 2) + Number(f.u >= 7);
      const stage = Math.max(1, Math.min(9, Math.min(9, base) + ({ N: -2, U: -1, R: 0, L: 0 })[r] + Number(t.slot === 'L')));
      const name = (normal ? HERO_ATK_NAMES[sp] : ALL_PLAYER_MONSTERS[sp].unique.names)[stage - 1];
      // 効果下書き TABLE.md は自身の型で試算。本番は同じ技名でも通常＝形の型、固有・伝説＝会心。
      const habit = normal ? f.f.habit : 'crit';
      expect(t.stage === stage && t.name === name && t.habit === habit && t.kind === (normal ? 'pow' : 'wise'), '流れの段・名前・種類 ' + t.id + ' ' + name);
      expect(same(a.map((e) => e.id), beatQuestFxOfNamed(sp, name, habit).slice(0, count(r)).map((e) => e[0])), '名前と効果 ' + name);
    }
    slots++;
  };

  // 1枠ずつ選択できるかは、自動任せにせず、手動の保存用の並び → 戦闘開始 → 譜面 → 実際の1手まで通す。
  const play = (sp, equip, wt, candidates) => {
    for (let i = 0; i < candidates.length; i += 4) {
      const slice = candidates.slice(i, i + 4), saved = slice.map((t) => beatQuestTechSaveId(sp, wt, t));
      const party = { members: [{ sp, exp: 0 }], techs: { [sp]: [...saved] } };
      const st = beatQuestTurnStart({ party, boss, tier: 3, equip }), m = st.members[0];
      expect(same(saved, party.techs[sp]) && same(m.techs, slice.map((t) => t.id)), '選んだわざと戦闘のずれ ' + saved);
      expect(same(Object.keys(m.wt || {}), wt.map((t) => t.id)), '戦闘での武器の技の抜け');
      for (const chosen of slice) {
        const t = beatQuestTechById(sp, chosen.id, m);
        expect(t && t.name === chosen.name && t.power > 0 && t.power === chosen.power && beatQuestTechCost(t) > 0 && beatQuestTechCost(t) <= m.guts, '使えない技 ' + chosen.id);
        const song = beatQuestTechSong(t, boss, 3, false, 'EXPERT');
        expect(song && song.chart.totalNotes > 0 && song.song.displayName === t.name && song.song.difficulties.EXPERT === song.chart, '譜面 ' + t.name);
        const e = beatQuestTurnApply(st, { rate: 1, crit: false }, t.id).log[0], sup = beatQuestSupportOf(t);
        expect(e && e.id === t.id && e.tech === t.name && (sup ? e.k === 'heal' && e.sup === sup && e.dmg > 0 : e.k === 'ally' && e.v > 0), 'わざの発動・熟練用の記録 ' + t.id);
        used++;
      }
    }
  };

  // 同じ武器を4本集めた場合。サブは別々に選び育てられる一方、自動では同じ内容の重なりを後回しにする。
  const checkSub = (w, s) => {
    const sp = w.sp, items = [w, ...['a', 'b', 'c'].map((uid) => ({ ...w, uid }))];
    const equip = { weapons: { items }, wield: { [sp]: w.uid }, sub: { [sp]: items.slice(1).map(({ uid }) => ({ u: uid, s })) } };
    const wt = beatQuestMemberWeaponTechs(equip, sp, sp, 25), copies = wt.filter((t) => t.slot === s), ids = copies.map((t) => t.id);
    expect(copies.length === 4 && distinct(copies.map((t) => beatQuestTechDisplayName(t, wt))), 'メインとサブの区別 ' + s);
    expect(same(copies.map((t) => beatQuestTechSaveId(sp, wt, t)), ids)
      && same(beatQuestLoadout(sp, 25, ids, wt).map((t) => t.id), ids), '同名を手で選べない ' + s);
    if (sp === 'Mocchi' && w.form === 'stick' && w.tier === 3 && w.rarity === 'U') {
      const exp = Array.from({ length: 24 }, (_, i) => beatQuestExpToNext(i + 1)).reduce((a, b) => a + b);
      const party = { members: [{ sp, exp }], techs: { [sp]: ids } };
      const st = beatQuestTurnStart({ party, boss, tier: 3, equip });
      expect(same(st.members[0].techs, ids), '戦闘開始で選択が変わった');
      for (const id of ids) {
        const log = beatQuestTurnApply(st, { rate: 1, crit: false }, id).log;
        const got = beatQuestWeaponsAddFromLog(equip.weapons, log).weapons.items;
        expect(got.every((item) => item.techs.every((t) => (t.mastery || 0) === (id === 'wq:' + item.uid + ':' + t.slot ? 4 : 0))), '別の武器・別の枠に熟練 ' + id);
      }
      const [main, sub] = copies;
      expect(beatQuestSameSubTech(main, sub), '同内容を認識できない');
      for (const k of ['stage', 'dan', 'power', 'guts', 'rank', 'stars', 'fxMastery']) {
        expect(!beatQuestSameSubTech(main, { ...sub, [k]: sub[k] + 1 }), '異なる技を同一視 ' + k);
      }
    }
    const auto = beatQuestLoadout(sp, 25, [], wt), all = beatQuestLearnedTechs(sp, 25, wt);
    // 比較対象は新規取得の完全な複製。固有と伝説は同名でも別枠。ほかの技を落とさず余った分だけ同じ技を足す。
    const unique = (arr) => new Set(arr.map((t) => ids.includes(t.id) ? ids[0] : t.id)).size;
    expect(auto.length === 4 && distinct(auto.map((t) => t.id)) && unique(auto) === Math.min(4, unique(all)), '自動で別の候補が押し出された ' + s);
    if (unique(auto) < 4) fallback++;
    if (unique(all) >= 4 && copies.some((t) => auto.includes(t))) priority++;
    subCases++;
  };

  expect(spList.length === 30 && distinct(spList) && distinct(spList.map(beatQuestWeaponMonName)), '持てる子の抜け・重複');
  for (const sp of spList) {
    const name = beatQuestWeaponMonName(sp), owner = beatQuestOwnTechs(sp), mine = beatQuestWeaponFormsOf(sp);
    where = name;
    const registered = forms.get(name)[0].split('・');
    expect([2, 3].includes(mine.length) && distinct(mine) && same(mine.map((id) => BEAT_QUEST_WEAPON_FORM_BY_ID[id].name).sort(), registered.sort()), '形');
    const starters = firstTwo.get(name)[0].split(/(?<=\))・/).sort();
    expect(owner.length === 2 && owner.every((t) => t.rank === 1) && distinct(owner.map((t) => t.id))
      && same(owner.map((t) => t.name + '(' + t.power + ')').sort(), starters), '初めの2つ');
    play(sp, null, [], owner);
    const lost = beatQuestTechsOf(sp).find((t) => !owner.some((x) => x.id === t.id));
    for (const old of [[lost.id], ['wq:removed:n'], [lost.id, 'wq:removed:n']]) {
      const rep = beatQuestLoadout(sp, 1, old);
      expect(rep.length === 2 && rep.every((t) => t.auto), '全枠補った時の自動の印');
    }
    expect(!beatQuestLoadout(sp, 1, []).some((t) => t.auto), '未選択の技に補完の印');
    for (const form of mine) {
      const kind = BEAT_QUEST_WEAPON_FORM_BY_ID[form].name;
      pairs++; allForms.add(form);
      for (let tier = 1; tier <= 10; tier++) for (const [r, expected] of Object.entries(dropSlots)) {
        for (const x of expected.includes('x') ? Object.keys(extras) : ['']) {
          where = [name, kind, tier + '段', r, x].filter(Boolean).join('・');
          const raw = beatQuestWeaponFromDrop(['w', sp, form, r, x, 't' + tier].filter(Boolean).join(':'), 'main');
          const w = beatQuestNormalizeWeapon(raw);
          expect(w && w.tier === tier && w.form === form && beatQuestWeaponTierName(w) === weapons.get(kind)[tier - 1], '武器名・形・段');
          const equip = { weapons: { items: [w] }, wield: { [sp]: w.uid } };
          const wt = beatQuestMemberWeaponTechs(equip, sp, sp, 1), all = beatQuestLearnedTechs(sp, 1, wt);
          expect(wt.map((t) => t.slot).join('') === expected && distinct(wt.map((t) => t.id)), '枠の抜け・重複');
          expect(all.length === wt.length + owner.filter((a) => !wt.some((t) => t.name === a.name)).length && distinct(all.map((t) => t.id)), '自身のわざとの重なり');
          for (const t of wt) checkSkill(w, t, kind, x);
          if (!distinct(wt.map((t) => t.name))) {
            const u = wt.find((t) => t.slot === 'u'), l = wt.find((t) => t.slot === 'L');
            expect(l && u.name === l.name && l.power > u.power && beatQuestTechVariant(u, wt) === '固有' && beatQuestTechVariant(l, wt) === '伝説', '固有と伝説の区別');
            expect(same(beatQuestLoadout(sp, 1, [u.id, l.id], wt).map((t) => t.id), [u.id, l.id]), '固有と伝説の選択の維持');
            both++;
          }
          expect(distinct(all.map((t) => beatQuestTechDisplayName(t, wt))), '区別できない表示');
          if (!x || x === 'el') for (const s of ['n', 'u']) checkSub(w, s);
          play(sp, equip, wt, all);
          shown.add(beatQuestWeaponTierName(w)); drops++;
        }
      }
    }
  }
  where = '全体';
  expect(pairs === 76 && allForms.size === 20 && shown.size === 200 && drops === 7600 && slots === 31160, '検査範囲の不足');
  expect(both > 0 && subCases === 6080 && priority > 0 && fallback > 0, '重複時の検査不足');
  console.log('合格：' + spList.length + '種・初期技60個・' + pairs + '組・武器名' + shown.size + '件');
  console.log('合格：落とし物' + drops + '通り、技' + slots + '枠、初期技込みの選択・譜面・発動' + used + '回');
  console.log('合格：同名の固有・伝説' + both + '通り、同じ武器を4本持つ' + subCases + '通り（候補不足時に別の1本で補完' + fallback + '通り）');
}

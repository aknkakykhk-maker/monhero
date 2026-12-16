#!/usr/bin/env node
// ビートクエストの装備と技の総点検(社長 12/16・台帳 r1216-001 追記2 の3つめ)。
//   node tools/mode/beat-quest-gear-audit-check.js            … 調べて、NG があれば終わりのコードを 1 にする
//   node tools/mode/beat-quest-gear-audit-check.js --list     … 判断待ちと、武器から入らない技表のわざも全部書く
// 本体の部品 39-beat-quest-turn.jsx・39-beat-quest-weapon.jsx と、隊に入れられる子の表(39-beat-quest.jsx の BEAT_QUEST_SPECIES)を読む。本物の保存には触れない。
// 調べる事(武器を持てる30種それぞれ):
//   1. 持てる形が 2〜3 種で、どれも本当にある形・重なりなし・隊に入れられる子(BEAT_QUEST_SPECIES)・20形すべてが2体以上で使われる(PLAN.md §1)
//   2. その子自身のわざは初めの2つ(TECH-LEARN-PLAN.md §12-1 の表のとおり)・どちらもランク1・技表にある
//   3. 名前の並び(通常・固有の9段)に重なりがない・技表の別々のわざが同じ名前に見えない(見比べのならし beatQuestTechNameKey が別のわざをまとめない)
//   4. 持てる形 × レア度 × 段 × 添えの技 × 育ち(段の進化・熟練)で、開いた枠に必ずわざが入り、名前・威力・ガッツ・型・追加の効果がそろう
//   5. メインの1本から入るわざに同じ名前が2つ出ない(固有の技と伝説の技)。自身のわざとも重ならない(サブはメインと同じ名前でも「サブ」と分かるので残す)
//   6. 形の技の中身(役目)が、名前の種類(BEAT_QUEST_TECH_KINDS)と食い違わない
//   7. 保存した技の id が、まとめた先のわざとして読める(まとめて消えた方の id でも戦いに出せる)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const LIST = process.argv.includes('--list');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const P = 'monster-hero/src/parts/';
const ctx = { console };
vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgNames = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}
this.Z = { BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_FORMS_OF, BEAT_QUEST_WEAPON_FORM_BY_ID, BEAT_QUEST_WEAPON_RARITY, BEAT_QUEST_WEAPON_EXTRAS, BEAT_QUEST_WEAPON_ROLE_LV_MAX,
  BEAT_QUEST_TECH_FX, BEAT_QUEST_NEW_TECHS, BEAT_QUEST_TECH_KINDS, BEAT_QUEST_HABIT_NAME, BEAT_QUEST_SUB,
  beatQuestWeaponSpecies, beatQuestWeaponTierMax, beatQuestWeaponMake, beatQuestWeaponTechs, beatQuestWeaponNamesOf, beatQuestWeaponCapStage, beatQuestWeaponMonName, beatQuestSubTech,
  beatQuestOwnTechs, beatQuestTechsOf, beatQuestTechEffects, beatQuestTechSort, beatQuestTechNameKey, beatQuestWeaponTechsFor, beatQuestWeaponTechsMerged,
  beatQuestLearnedTechs, beatQuestLoadout, beatQuestTechSaveId };`, ctx);
const Z = ctx.Z;
const RAR = ['N', 'U', 'R', 'L'];
const K = Z.beatQuestTechNameKey;
const cut = (a, n = 4) => a.slice(0, n).join(' / ') + (a.length > n ? ` ほか${a.length - n}` : '');

// 隊に入れられる子(39-beat-quest.jsx の BEAT_QUEST_SPECIES のキー。部品ごと読むと画面の部品まで要るので、表の所だけを字で読む)
const partySrc = (read(P + '39-beat-quest.jsx').match(/const BEAT_QUEST_SPECIES = Object\.freeze\(\{([\s\S]*?)\n\}\);/) || [])[1] || '';
const PARTY = (partySrc.match(/^\s*([A-Za-z0-9_]+): Object\.freeze\(/gm) || []).map((s) => s.trim().split(':')[0]);
const SP = Z.beatQuestWeaponSpecies();

// ── 1. 持てる形 ──
ok('武器を持てる子は30種', SP.length === 30, SP.length);
ok('武器を持てる子はみな隊に入れられる', PARTY.length > 0 && SP.every((sp) => PARTY.includes(sp)), SP.filter((sp) => !PARTY.includes(sp)).join(','));
{
  const formIds = new Set(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.id));
  const bad = [], use = {};
  for (const sp of SP) {
    const l = Z.BEAT_QUEST_WEAPON_FORMS_OF[sp];
    if (!Array.isArray(l) || l.length < 2 || l.length > 3 || new Set(l).size !== l.length || !l.every((f) => formIds.has(f))) bad.push(`${sp}:${l}`);
    for (const f of l || []) use[f] = (use[f] || 0) + 1;
  }
  ok('持てる形は 2〜3 種・本当にある形・重なりなし', !bad.length, cut(bad));
  ok('形の表に、武器を持てない子が入っていない', Object.keys(Z.BEAT_QUEST_WEAPON_FORMS_OF).every((sp) => SP.includes(sp)), Object.keys(Z.BEAT_QUEST_WEAPON_FORMS_OF).filter((sp) => !SP.includes(sp)).join(','));
  ok('20形すべてが2体以上で使われる', [...formIds].every((f) => (use[f] || 0) >= 2), [...formIds].filter((f) => (use[f] || 0) < 2).join(','));
}

// ── 2. その子自身のわざ(初めの2つ)。TECH-LEARN-PLAN.md §12-1 の表 ──
const OWN2 = {
  Mocchi: ['もんた', 'もちき'], Golem: ['でこぴん', 'のびーるパンチ'], Ham: ['飛び蹴り', 'ワン・ツー'], Pixie: ['はり手', 'レイ'], Mia: ['はり手', 'サンダー'],
  Pandora: ['デュアルスラップ', 'ルミナスレイ'], Suezo: ['しっぽアタック', 'ツバはき'], Tiger: ['ひっかき', 'かみつき'], Monol: ['たおれこみ', '体当たり'],
  Oboro: ['つっつき', '根っこ'], Plant: ['つっつき', '根っこ'], Zan: ['シングルショット', 'ミラージュシフト'], Eiki: ['桜牙', '花裂き'], Mitarashi: ['もんた', 'もちき'],
  KenshiMocchi: ['エッジもんた', 'もちき・リープ'], Ark: ['我が瞳の真理を見よ', '神剣よ断罪を下せ'], Iblis: ['我が瞳の真理を見よ', '神剣よ断罪を下せ'],
  Snegurochka: ['アイスブレード', 'アクアウィップ'], Undine: ['アイスブレード', 'アクアウィップ'], Yaobikuni: ['アイスブレード', 'アクアウィップ'],
  Yggdrasil: ['頭突き', '空中脳天撃'], MelWhip: ['頭突き', '空中脳天撃'], Melody: ['ぞうさん頭突き', 'ピアノパラソル脳天撃'], Kuromy: ['バク頭突き', 'バク空中落下プレス'],
  Illumine: ['プラズマ', 'ヴェノムエッジ'], Dreamy: ['プラズマ', 'ヴェノムエッジ'], Kyubi: ['ひっかき', 'ひのこ'], Orihime: ['ひっかき', 'ひのこ'],
  Ghost: ['ピコピコハンマー', 'ソウルビーム'], Spooky: ['ピコピコハンマー', 'ソウルビーム'],
};
{
  const bad = [], rank = [];
  for (const sp of SP) {
    const own = Z.beatQuestOwnTechs(sp), all = Z.beatQuestTechsOf(sp);
    const got = own.map((t) => t.name).sort(), want = (OWN2[sp] || []).slice().sort();
    if (own.length !== 2 || JSON.stringify(got) !== JSON.stringify(want) || !own.every((t) => all.some((x) => x.id === t.id)) || new Set(own.map((t) => t.id)).size !== 2) bad.push(`${sp}: ${got.join('・')}(表は ${want.join('・')})`);
    if (!own.every((t) => Number(t.rank) === 1)) rank.push(sp);
  }
  ok('自身のわざは初めの2つ・TECH-LEARN-PLAN.md §12-1 の表のとおり・技表にある', !bad.length, cut(bad));
  ok('自身の2つはどちらもランク1', !rank.length, rank.join(','));
}

// ── 3. 名前の並び ──
{
  const dup = [], nu = [], own = [];
  for (const sp of SP) {
    const nm = Z.beatQuestWeaponNamesOf(sp);
    for (const k of ['n', 'u']) { const keys = nm[k].map(K); keys.forEach((x, i) => { if (keys.indexOf(x) !== i) dup.push(`${sp} ${k}:${nm[k][i]}`); }); }
    for (const a of nm.n) if (nm.u.some((b) => K(b) === K(a))) nu.push(`${sp}:${a}`);
    const tab = Z.beatQuestTechsOf(sp), seen = new Map();
    for (const t of tab) { const k = K(t.name); if (seen.has(k) && seen.get(k) !== t.name) own.push(`${sp}:${seen.get(k)}と${t.name}`); seen.set(k, t.name); }
  }
  ok('通常・固有の9段それぞれの中で、同じ名前が2つない', !dup.length, cut(dup));
  ok('通常と固有の並びに、同じ名前がない', !nu.length, cut(nu));
  ok('技表の別々のわざが、見比べで同じ名前にならない', !own.length, cut(own));
  ok('見比べ: 書き方だけ違う同じわざを同じに見る(ワン・ツー/ワンツー・ハエたたき/ハエタタキ・針ぶっさし/針ぶっ刺し・超おんば/超おんぱ)',
    K('ワン・ツー') === K('ワンツー') && K('ハエたたき') === K('ハエタタキ') && K('針ぶっさし') === K('針ぶっ刺し') && K('超おんば') === K('超おんぱ'));
  ok('見比べ: 別のわざはまとめない(コズミッグバン/コズミックバン・ワンツー/マジワンツー・超狐火/超狐火・星)',
    K('コズミッグバン') !== K('コズミックバン') && K('ワンツー') !== K('マジワンツー') && K('超狐火') !== K('超狐火・星'));
}

// ── 4〜7. 持てる形 × レア度 × 段 × 添えの技 × 育ち ──
const bad = { open: [], field: [], fx: [], dup: [], own: [], fsort: [], save: [] }; const subSame = new Set();
const push = (k, s) => { if (bad[k].length < 200) bad[k].push(s); };
const grow = (w, up, lv) => ({ ...w, techs: w.techs.map((t) => (t.slot === 'f' || t.slot === 'x' ? { ...t, lv } : { ...t, stage: Math.min(Z.beatQuestWeaponCapStage(w, t.slot), t.stage + up), pick: Math.min(Z.beatQuestWeaponCapStage(w, t.slot), t.stage + up) })) });
const checkSet = (sp, at, wpn, subs) => {
  const wt = Z.beatQuestWeaponTechsMerged(sp, Z.beatQuestWeaponTechsFor(wpn, subs));
  // メインの1本の中では同じ名前が2つ出ない。サブはメインと同じ名前でも残す(「サブ」と分かる)。サブ同士の重なりは数えて知らせる
  const mainKeys = wt.filter((t) => !t.sub).map((t) => K(t.name));
  mainKeys.forEach((k, i) => { if (mainKeys.indexOf(k) !== i) push('dup', `${at}: 「${wt.filter((t) => !t.sub)[i].name}」`); });
  const subKeys = wt.filter((t) => t.sub).map((t) => K(t.name));
  subKeys.forEach((k, i) => { if (subKeys.indexOf(k) !== i) subSame.add(`${sp}:${wt.filter((t) => t.sub)[i].name}`); });
  // 自身のわざは、武器のわざと同じ名前(書き方だけ違う物も)なら並ばない
  const learned = Z.beatQuestLearnedTechs(sp, 30, wt), wk = new Set(wt.map((t) => K(t.name)));
  for (const t of learned) if (t.from !== 'weapon' && wk.has(K(t.name))) push('own', `${at}: 「${t.name}」`);
  // まとめて消えた方の id(武器)と、まとめた自身のわざの id で保存していても、まとめた先のわざが出る
  for (const t of wt) for (const id of [t.id, ...(Array.isArray(t.same) ? t.same : [])]) {
    const lo = Z.beatQuestLoadout(sp, 30, [id], wt);
    if (!lo.length || lo[0].id !== t.id || lo[0].auto) push('save', `${at}: ${id} → ${lo.map((x) => x.id).join(',')}`);
  }
  for (const o of Z.beatQuestOwnTechs(sp)) {
    // 同じ名前の武器のわざが1つの時だけ自身の id で残す(メインとサブで2つある時は武器の id のまま・r1213-001 追記41 の作り)
    const ws = wt.filter((t) => K(t.name) === K(o.name)), w = ws[0]; if (ws.length !== 1) continue;
    if (Z.beatQuestTechSaveId(sp, wt, w) !== o.id) push('save', `${at}: ${w.name} を自身のわざの id で残さない`);
    const lo = Z.beatQuestLoadout(sp, 30, [o.id], wt);
    if (!lo.length || lo[0].id !== w.id) push('save', `${at}: 自身の ${o.name} の保存が武器のわざとして読めない`);
  }
};
let n = 0;
for (const sp of SP) {
  const forms = Z.BEAT_QUEST_WEAPON_FORMS_OF[sp];
  for (const form of forms) for (const rarity of RAR) for (let tier = 1; tier <= Z.beatQuestWeaponTierMax(form); tier++) {
    const exs = Z.BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes('x') ? Z.BEAT_QUEST_WEAPON_EXTRAS : [null];
    for (const ex of exs) {
      const w0 = Z.beatQuestWeaponMake({ uid: 'a', sp, form, rarity, tier }, () => 0);
      const at0 = `${sp}/${form}/${rarity}/${tier}段`;
      if (!w0) { push('open', `${at0} 作れない`); continue; }
      if (ex) for (const t of w0.techs) if (t.slot === 'x') t.id = ex.id;
      const shapes = [];
      for (const up of [0, 1, 2, 4, 9]) shapes.push([up, 0]); // 段を1つずつ・上限まで(固有と伝説が同じ段に並ぶのは上限の所)
      for (let lv = 1; lv <= Z.BEAT_QUEST_WEAPON_ROLE_LV_MAX; lv++) shapes.push([9, lv]);
      for (const [up, lv] of shapes) {
        const w = grow(w0, up, lv), at = `${at0}${up ? ` +${up}段育て` : ''}${lv ? ` 熟練${lv}` : ''}`;
        const ts = Z.beatQuestWeaponTechs(w); n++;
        if (ts.length !== w.techs.length || ts.map((t) => t.slot).join('') !== Z.BEAT_QUEST_WEAPON_RARITY[rarity].slots.join('')) push('open', `${at} ${ts.map((t) => t.slot).join('')}`);
        for (const t of ts) {
          if (!t.name || /undefined|NaN/.test(t.name) || !Number.isFinite(t.power) || t.power <= 0 || !Number.isFinite(t.guts) || t.guts <= 0 || !Z.BEAT_QUEST_HABIT_NAME[t.habit]
            || !Number.isFinite(t.rank) || t.rank < 1 || t.rank > 5 || !(t.stars >= 1 && t.stars <= 3)) push('field', `${at} ${t.slot}:${t.name}`);
          if ((t.fxIds || []).some((id) => !Z.BEAT_QUEST_TECH_FX[id]) || Z.beatQuestTechEffects(t, { sp }).some((e) => !e || !e.name || !Number.isFinite(e.v))) push('fx', `${at} ${t.slot}:${t.name}`);
          if (t.slot === 'f' && Z.BEAT_QUEST_TECH_KINDS[t.name] && Z.beatQuestTechSort({ name: t.name }) !== Z.beatQuestTechSort(t)) push('fsort', `${sp}/${form}: ${t.name}(名前の種類 ${Z.beatQuestTechSort({ name: t.name })}・中身 ${Z.beatQuestTechSort(t)})`);
        }
        checkSet(sp, at, w, []);
      }
    }
  }
  // メイン + サブ(同じ子の別の武器を最大3本・通常と固有のどちらかを選ぶ)。段とレア度の違う組で、同じわざが2つ出ないか
  for (const tier of [1, 5, 10]) for (const rarity of ['N', 'L']) for (const up of [0, 9]) {
    const main = grow(Z.beatQuestWeaponMake({ uid: 'm', sp, form: forms[0], rarity, tier }, () => 0), up, 0);
    const subs = [];
    forms.forEach((f, i) => { for (const s of Z.BEAT_QUEST_SUB.slots) subs.push({ w: grow(Z.beatQuestWeaponMake({ uid: `s${i}${s}`, sp, form: f, rarity, tier }, () => 0), up, 0), s }); });
    for (let a = 0; a < subs.length; a++) for (let b = a + 1; b < subs.length; b++) for (let c = b + 1; c <= subs.length; c++) {
      const pick = [subs[a], subs[b], subs[c]].filter(Boolean).slice(0, Z.BEAT_QUEST_SUB.max);
      checkSet(sp, `${sp} メイン${forms[0]}/${rarity}/${tier}段${up ? '育て' : ''} + サブ${pick.map((x) => `${x.w.form}:${x.s}`).join('・')}`, main, pick); n++;
    }
  }
}
ok(`調べた武器の形(30種 × 持てる形 × レア度 × 段 × 添えの技 × 育ち、メインとサブの組)`, n > 10000, n);
ok('開いた枠に必ずわざが入る(レア度どおりの枠・段を上限まで育てても)', !bad.open.length, cut(bad.open));
ok('わざの名前・威力・ガッツ・型・ランク・★がそろう', !bad.field.length, cut(bad.field));
ok('追加の効果は表(BEAT_QUEST_TECH_FX)にある物だけ', !bad.fx.length, cut(bad.fx));
ok('メインの1本から入るわざに、同じ名前が2つ出ない(固有と伝説が同じ段に並んでも1つ)', !bad.dup.length, cut(bad.dup));
ok('武器のわざと自身のわざを合わせても、同じ名前が2つ出ない(書き方だけ違う物も)', !bad.own.length, cut(bad.own));
ok('形の技の中身(役目)が、名前の種類と食い違わない', !bad.fsort.length, cut(bad.fsort));
ok('保存した技の id が、まとめた先のわざとして読める', !bad.save.length, cut(bad.save));

// ── 判断待ち・知らせるだけ(NG にしない) ──
console.log(`-- 判断待ち: サブ2本が同じわざ(どちらも「サブ」で見分けられない)になる子 ${new Set([...subSame].map((x) => x.split(':')[0])).size}種(例 ${[...subSame].slice(0, 3).join('・')})`);
// 新しく作ったわざ(BEAT_QUEST_NEW_TECHS)がある子は、どの形でも形の技がそのわざになる(PLAN.md §14-2「今の決めのまま」)。
//   形の役目(タンク・支え)と違う種類になる組を数える(§14-5 のタンク型より前の決め)
{
  const SORT_WORD = { atk: '攻撃', heal: '回復', guts: 'ガッツ', buff: '強化', guard: '守り', debuff: '弱体' };
  const ROLE_SORT = { heal: 'heal', mend: 'heal', guts: 'guts', cheer: 'buff', wind: 'buff', guard: 'guard', drain: 'debuff', stall: 'debuff' };
  const list = [];
  for (const sp of Object.keys(Z.BEAT_QUEST_NEW_TECHS)) for (const form of Z.BEAT_QUEST_WEAPON_FORMS_OF[sp] || []) {
    const f = Z.BEAT_QUEST_WEAPON_FORM_BY_ID[form], nt = Z.BEAT_QUEST_NEW_TECHS[sp][0];
    const roles = new Set([f.f && f.f.role, ...Object.values(f.tank || {}).map((x) => x && x.role)].filter(Boolean));
    const formSort = [...new Set([...roles].map((r) => ROLE_SORT[r] || 'atk'))];
    if (!formSort.includes(nt[1])) list.push(`${Z.beatQuestWeaponMonName(sp)}の${f.name}: 形の技「${(f.f && f.f.name) || ''}」(${formSort.map((x) => SORT_WORD[x]).join('・')})→「${nt[0]}」(${SORT_WORD[nt[1]] || nt[1]})`);
  }
  console.log(`-- 判断待ち: 新しく作ったわざで、形の役目と違う種類になる組 ${list.length}`);
  for (const s of LIST ? list : list.slice(0, 6)) console.log(`   ${s}`);
}
// 技表にあるが、自身の2つにも武器の名前の並びにも無いわざ(TECH-LEARN-PLAN.md §12-1 で「使えなくなる」と決めた物)
{
  let total = 0; const per = [];
  for (const sp of SP) {
    const nm = Z.beatQuestWeaponNamesOf(sp), reach = new Set([...nm.n, ...nm.u, ...Z.beatQuestOwnTechs(sp).map((t) => t.name)].map(K));
    const lost = Z.beatQuestTechsOf(sp).filter((t) => !reach.has(K(t.name)));
    total += lost.length; if (lost.length) per.push(`${Z.beatQuestWeaponMonName(sp)} ${lost.length}(${lost.map((t) => t.name).join('・')})`);
  }
  console.log(`-- 知らせるだけ: 技表にあって武器から入らないわざ ${total}(§12-1 の決めどおり使えない)`);
  if (LIST) for (const s of per) console.log(`   ${s}`);
}

console.log(ng ? `NG ${ng} 件` : 'すべてOK');
process.exit(ng ? 1 : 0);

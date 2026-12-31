#!/usr/bin/env node
// ビートクエストの装備の画面の5枠(武器・腕・胸・お守り・楽器)とサブ武器の札を、見る印の端末で開いて止め絵に撮る(段2後半の画面)。
//   node tools/mode/beat-quest-gear5-shots.js --out <フォルダ> [--sizes 390x844,844x390] [--all-weapons]
//   --all-weapons … 武器を 20形 × 段(--tiers 1-4 が既定)持たせ、持ち物の「武器」タブだけを撮る(武器の絵の一覧・BQG_WEAPON_ART)
//     --tiers 1-5 / 6-10 … 撮る段(持ち物は120本までなので、200本 = 10段は2回に分けて撮る・12/16 5〜10段の絵)
//   --long-names … 段の名前の長い武器(6字)を持たせ、装備の枠・持ち物の「武器」タブ・武器の鍛冶場を撮って、名前が切れないか数える(12/16 名前の作り直し・NAMES.md)
// 見本: 今の装備(古いキー → 共通のキーへ写る)+ 専用武器3本(モッチーにメイン1本・サブ2本)。付け替え(5枠)が共通のキーへ入るかも確かめる
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)。画面の中の崩れ(はみ出す字・小さい字)も数える
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'docs', 'progress', 'beat-quest-weapon-2026-12-14', 'gear5')));
const SIZES = String(argOf('--sizes', '390x844,844x390')).split(',').map((s) => s.split('x').map(Number));
const ALL_WEAPONS = args.includes('--all-weapons');
const TIERS = String(argOf('--tiers', '1-4')).split('-').map(Number); // [から, まで]
const ALL_N = 20 * (TIERS[1] - TIERS[0] + 1);
const LONG_NAMES = args.includes('--long-names');
//   --art … 防具の絵(チャッピーの80枚・r1217-007)を見る: 装備の枠・持ち物(全部)・重い盾の詳細と鍛冶場を撮り、防具の絵が読めたか数える
const ART = args.includes('--art');
//   --kiki … ききのリボン(r1217-008)を、ビートクエスト(持ち物のお守り・詳細)とダンジョン(装備の画面・選んだ所)で撮る
const KIKI = args.includes('--kiki');
//   --armor ok|broken … 胸の防具の段の品(皮の胸当ての6段・伝説・+14)を専用の袋と段の控え(mh_beat_quest_open_bag_armor_v2)に持たせ、詳細と鍛冶場を撮る(#10093)。
//     broken は控えを壊して(読めない JSON)、「防具の記録が読めませんでした」の知らせと、強化のボタンが止まるのを撮る
//   --armor rank … 腕・お守り・楽器の装備ランク(位 Ⅱ〜Ⅹ・絵は形 × 位)の品(台帳 r1217-009)も持たせ、腕・お守り・楽器の持ち物と、賭けの指輪の詳細・鍛冶場を撮る
const ARMOR = argOf('--armor', '');
//   --arms one|full … 新しい武器(mh_beat_quest_open_weapons_v3・r1223-315)の端末。one = 1話まで・武器1本 / full = 8話まで・4枠。枠と EX の帯、選ぶ窓を撮り、持たせた物が保存に入ったかを確かめる
const ARMS = argOf('--arms', '');
//   --tabs … 持ち物の札(全部・武器・防具・アクセ)の数が、保存にある今の武器・防具・アクセの数と合い、押すとその数だけ並ぶかを確かめる(--arms full と一緒に使う)
const TABS = args.includes('--tabs');
const PORT = 8200 + Math.floor(Math.random() * 500);
fs.mkdirSync(OUT, { recursive: true });
const INIT = (tutorialIds) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  // 隊の Lv(サブの枠はレベルで開く・r1215-013): モッチー Lv25(3枠)・タイガー Lv1(0枠)・ピクシー Lv6(1枠)
  if (!localStorage.getItem('mh_beat_quest_open_party_v2')) localStorage.setItem('mh_beat_quest_open_party_v2', JSON.stringify({ members: [{ sp: 'Mocchi', exp: 15040 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 618 }] }));
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 第1話はクリア済み(初めての人の流れ #10051 は入口を出さずに第1話へ入るので、装備の画面へ行けない)
  if (!localStorage.getItem('mh_beat_quest_open_story_v2')) localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: [1, 2, 3], cleared: [1, 2, 3] }));
  // 遊び方の案内(mh_beat_quest_open_tutorial_v2)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_open_guide_v1')) put('mh_beat_quest_open_guide_v1', { v: 1, stop: true }); // 読むだけの案内が、最初の1回の押しを受け取らないように
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: tutorialIds })); // 一覧は段の表から作る(quiet-boot-seed.js の beatQuestTutorialIds)。書き写すと、段が増えた時に案内が出て、最初の1回の押しが「次へ」に使われる
};
// 見本の持ち物: 11品ぜんぶ + かぶり。付け方には、楽器の枠を足す前の形(武器の枠に二刀の鈴)も混ぜて、読み直しで楽器へ寄るのを確かめる
const SEED = () => {
  const ids = ['plain_sword', 'plain_charm', 'twin_bell', 'combo_gauntlet', 'hold_staff', 'flick_wing', 'heavy_shield', 'gamble_ring', 'heal_flower', 'mu_horn', 'cursed_mask', 'plain_sword', 'plain_charm', 'plain_sword', 'flick_wing', 'gamble_ring', 'plain_charm', 'heavy_shield', 'drum_stick', 'stone_pendant', 'metronome'];
  // 刻印つきの見本(項目の無い物は、刻印を足す前に拾った装備として読まれる)
  const INSC = { 2: [{ id: 'hold', v: 18 }], 3: [{ id: 'atk', v: 12 }, { id: 'flick', v: 20 }], 6: [{ id: 'guard', v: 9 }, { id: 'hp', v: 21 }], 7: [{ id: 'atk', v: 16 }, { id: 'outer', v: 22 }], 9: [{ id: 'atk', v: 22 }, { id: 'hold', v: 30 }, { id: 'hp', v: 25 }], 10: [{ id: 'flick', v: 31 }, { id: 'guard', v: 13 }, { id: 'outer', v: 24 }], 12: [{ id: 'hp', v: 14 }], 17: [{ id: 'guard', v: 12 }, { id: 'atk', v: 15 }] };
  localStorage.setItem('mh_beat_quest_gear_v1', JSON.stringify({ items: ids.map((base, i) => ({ uid: `gs${i + 1}`, base, ...(i === 9 || i === 10 ? { lock: true } : {}), ...(i === 17 ? { plus: 5 } : i === 0 ? { plus: 3 } : i === 6 ? { plus: 10 } : {}), ...(INSC[i] ? { insc: INSC[i] } : {}) })) }));
  localStorage.setItem('mh_beat_quest_loadout_v1', JSON.stringify({ Mocchi: { weapon: 'gs3', charm: 'gs2', deco: 'gs8' }, Tiger: { weapon: 'gs4', charm: 'gs7' }, Pixie: { weapon: 'gs19', charm: 'gs9', deco: 'gs10', inst: 'gs21' } }));
  localStorage.setItem('mh_beat_quest_gear_book_v1', JSON.stringify({ got: { plain_sword: 5, plain_charm: 3, drum_stick: 1, future_base_ch2: 2, 'bad id': 9, twin_bell: 'x' } }));
  localStorage.setItem('mh_beat_quest_mats_v1', JSON.stringify({ shard: 128, stone: 5 }));
  // #10104 からビートクエストは専用の袋(mh_beat_quest_bag_*_v2)だけを読む。上の古いキーは読まれないので、同じ見本を袋にも入れる
  //   (共通の袋と同じ形: 5枠の付け方は quest の下)。#10090 の防具・飾り14品も1つずつ足す(持ち物と枠の候補に出す)
  const more = ['ribbon', 'wood_bangle', 'wood_shield', 'leather_vest', 'traveler_scarf', 'sailor_vest', 'reef_shield', 'bell_charm', 'acorn_charm', 'feather_charm', 'moon_charm', 'earring', 'star_brooch', 'flower_crown'];
  const bagItems = [...ids, ...more].map((base, i) => ({ uid: `gs${i + 1}`, base, from: 'quest', ...(i === 9 || i === 10 ? { lock: true } : {}), ...(i === 17 ? { plus: 5 } : i === 0 ? { plus: 3 } : i === 6 ? { plus: 10 } : {}), ...(INSC[i] ? { insc: INSC[i] } : {}) }));
  localStorage.setItem('mh_beat_quest_open_bag_v2', JSON.stringify({ v: 1, items: bagItems, mats: { shard: 128, stone: 5 } }));
  localStorage.setItem('mh_beat_quest_open_bag_loadout_v2', JSON.stringify({ dungeon: {}, quest: { Mocchi: { inst: 'gs3', charm: 'gs2', arm: 'gs8' }, Tiger: { arm: 'gs4', chest: 'gs7' }, Pixie: { arm: 'gs19', charm: 'gs9', inst: 'gs21' } } }));
  localStorage.setItem('mh_beat_quest_open_bag_book_v2', JSON.stringify({ seen: {} }));
  // 専用武器(段1の形)。モッチー: メイン w1(剣・エピック)・サブ w2(①)・w3(②)。w4 はまだ持たせていない
  localStorage.setItem('mh_beat_quest_open_weapons_v2', JSON.stringify({ v: 1, items: [
    { uid: 'w1', sp: 'Mocchi', form: 'sword', rarity: 'R', plus: 2, tier: 3 }, { uid: 'w2', sp: 'Mocchi', form: 'bell', rarity: 'U', tier: 2 },
    { uid: 'w3', sp: 'Mocchi', form: 'staff', rarity: 'L', star: 2, tier: 7 }, { uid: 'w4', sp: 'Mocchi', form: 'axe', rarity: 'N' }] }));
  localStorage.setItem('mh_beat_quest_open_wield_v2', JSON.stringify({ Mocchi: 'w1' }));
  localStorage.setItem('mh_beat_quest_open_wield_sub_v2', JSON.stringify({ Mocchi: [{ u: 'w2', s: 'n' }, { u: 'w3', s: 'u' }] }));
  localStorage.setItem('mh_beat_quest_open_ui_v2', JSON.stringify({ sort: 'new', seen: ids.slice(0, 14).map((_, i) => `gs${i + 1}`) }));
};
// 20形 × 段(--tiers)。持ち主は隊の3体に回す(持ち物の「武器」タブはレア度の高い順に並ぶ)。レア度は段で N・U・R・L を回す
const SEED_ALL_WEAPONS = ([t0, t1]) => {
  const forms = ['sword', 'dagger', 'stick', 'bell', 'staff', 'bow', 'gauntlet', 'spear', 'flute', 'axe', 'fan', 'whip', 'baton', 'claw', 'hammer', 'katana', 'chakram', 'greatsword', 'tome', 'scythe'];
  const sps = ['Mocchi', 'Tiger', 'Pixie'], items = [];
  for (let t = t0; t <= t1; t++) { const rarity = ['N', 'U', 'R', 'L'][(t - 1) % 4]; forms.forEach((form, i) => items.push({ uid: `a${t}-${i}`, sp: sps[i % 3], form, rarity, tier: t })); } // 段1〜4 = 前のレア度4段の絵・5〜10段 = <形>-t05〜t10
  localStorage.setItem('mh_beat_quest_open_weapons_v2', JSON.stringify({ v: 1, items }));
  localStorage.setItem('mh_beat_quest_open_wield_v2', JSON.stringify({})); localStorage.setItem('mh_beat_quest_open_wield_sub_v2', JSON.stringify({}));
};
// 段の名前の長い物(6字が上限・NAMES.md: 猛獣使いの鞭・終曲のタクト・宝珠の十字槍・楽長のタクト・連拍の剛手甲・鎮魂歌の大鎌・刻み拍の短剣・蒼銀の魔法剣・聖騎士の大剣・鋲打ちのばち)
const SEED_KIKI = () => {
  const g = JSON.parse(localStorage.getItem('mh_beat_quest_open_bag_v2'));
  ['n', 'u', 'r', 'l'].forEach((r, i) => g.items.unshift({ uid: `kk${i}`, base: `kiki_ribbon_${r}`, from: 'quest', rarity: 'NURL'[i], ...(r === 'l' ? { lock: true } : {}) }));
  localStorage.setItem('mh_beat_quest_open_bag_v2', JSON.stringify(g));
  const d = ['kiki_ribbon_n', 'kiki_ribbon_u', 'kiki_ribbon_r', 'kiki_ribbon_l', 'charm_kiki', 'mochi_band', 'golem_plate', 'ham_pouch'];
  localStorage.setItem('mh_rhythm_dungeon_gear_v1', JSON.stringify({ items: d.map((base, i) => ({ uid: `dkik${i}`, base, rarity: { kiki_ribbon_n: 'N', kiki_ribbon_u: 'U', kiki_ribbon_r: 'R', kiki_ribbon_l: 'L', charm_kiki: 'L', mochi_band: 'N', golem_plate: 'R', ham_pouch: 'N' }[base], affixes: [], plus: 0, floor: 3 })), shards: 40 }));
  // 写し済みの端末はダンジョンも共通の袋(mh_gear_common_*)を読むので、同じ見本を共通の袋にも入れる(撮るブラウザの中だけ)
  const items = d.map((base, i) => ({ uid: `dkik${i}`, base, from: 'dungeon', rarity: { kiki_ribbon_n: 'N', kiki_ribbon_u: 'U', kiki_ribbon_r: 'R', kiki_ribbon_l: 'L', charm_kiki: 'L', mochi_band: 'N', golem_plate: 'R', ham_pouch: 'N' }[base], affixes: [], floor: 3 }));
  localStorage.setItem('mh_gear_common_v1', JSON.stringify({ v: 1, items, mats: { shard: 40, stone: 0, soul: 0, keeper: 0 } }));
  localStorage.setItem('mh_gear_common_loadout_v1', JSON.stringify({ dungeon: {}, quest: {} }));
  localStorage.setItem('mh_gear_common_migrated_v1', JSON.stringify({ v: 1, at: 1 }));
};
const SEED_ARMOR = (mode) => {
  const g = JSON.parse(localStorage.getItem('mh_beat_quest_open_bag_v2'));
  g.items.push({ uid: 'bqa-shot-01', base: 'leather_vest', from: 'quest', rarity: 'N', plus: 10 }); g.armorSeal = 'shot-seal-01';
  // rank … 腕・お守り・楽器の位の品(控えに位・レア度・+10超の強化を持つ)
  const more = mode === 'rank' ? [['bqa-shot-02', 'gamble_ring', 2, 'N', 12], ['bqa-shot-03', 'gamble_ring', 5, 'R', 0], ['bqa-shot-04', 'plain_charm', 3, 'U', 4], ['bqa-shot-05', 'moon_charm', 6, 'L', 0], ['bqa-shot-06', 'twin_bell', 4, 'N', 0], ['bqa-shot-07', 'metronome', 6, 'R', 16], ['bqa-shot-08', 'wood_bangle', 8, 'U', 0], ['bqa-shot-09', 'combo_gauntlet', 7, 'R', 0], ['bqa-shot-10', 'acorn_charm', 10, 'L', 0], ['bqa-shot-11', 'hold_staff', 9, 'N', 0], ['bqa-shot-12', 'kiki_ribbon_n', 5, 'N', 0]] : [];
  const baseRarity = { gamble_ring: 'R', plain_charm: 'N', moon_charm: 'R', twin_bell: 'U', metronome: 'U', wood_bangle: 'N', combo_gauntlet: 'U', acorn_charm: 'N', hold_staff: 'U', kiki_ribbon_n: 'N' }; // 共通の袋には今の品のレア度で写す(位のレア度は控えだけ)
  for (const [uid, base, , , plus] of more) g.items.push({ uid, base, from: 'quest', rarity: baseRarity[base], ...(plus ? { plus: Math.min(10, plus) } : {}) });
  localStorage.setItem('mh_beat_quest_open_bag_v2', JSON.stringify(g));
  localStorage.setItem('mh_beat_quest_open_bag_armor_v2', mode === 'broken' ? '{' : JSON.stringify({ v: 1, current: { seal: 'shot-seal-01', items: [{ uid: 'bqa-shot-01', base: 'leather_vest', armorTier: 6, rarity: 'L', plus: 14, star: 1 },
    ...more.map(([uid, base, armorTier, rarity, plus]) => ({ uid, base, armorTier, rarity, plus, star: 1 }))] } }));
};
const SEED_LONG_NAMES = () => {
  const list = [['whip', 4, 'L'], ['baton', 10, 'R'], ['spear', 5, 'U'], ['baton', 5, 'N'], ['gauntlet', 10, 'R'], ['scythe', 10, 'L'], ['dagger', 10, 'L'], ['sword', 6, 'R'], ['greatsword', 6, 'L'], ['stick', 2, 'U'], ['greatsword', 1, 'N'], ['sword', 1, 'N']];
  const items = list.map(([form, tier, rarity], i) => ({ uid: `l${i}`, sp: 'Mocchi', form, rarity, tier, plus: i === 0 ? 9 : 0 }));
  localStorage.setItem('mh_beat_quest_open_weapons_v2', JSON.stringify({ v: 1, items }));
  localStorage.setItem('mh_beat_quest_open_wield_v2', JSON.stringify({ Mocchi: 'l0' })); localStorage.setItem('mh_beat_quest_open_wield_sub_v2', JSON.stringify({ Mocchi: [{ u: 'l1', s: 'n' }, { u: 'l2', s: 'u' }] }));
};
const MEASURE = () => {
  const out = [];
  // 下へ送って読める所か(窓そのものは画面に収まっていて、中が本当に送れる時だけ)。技が増えて、武器の詳細の技の一覧が送りになった(2026-12-31)
  const canScroll = (el) => { for (let p = el.parentElement; p; p = p.parentElement) { if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) { const q = p.getBoundingClientRect(); return q.bottom <= innerHeight + 1 && q.top >= -1; } } return false; };
  const root = document.querySelector('[role="dialog"]') || document.querySelector('[data-beat-quest-gear]');
  if (!root) return ['装備の画面が無い'];
  root.querySelectorAll('*').forEach((el) => {
    if (el.closest('svg')) return;
    const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()); if (!own) return;
    const cs = getComputedStyle(el), fs2 = parseFloat(cs.fontSize), t = el.textContent.trim().slice(0, 14);
    if (fs2 < 10) out.push(`小さい字 ${fs2}px: ${t}`);
    if (el.scrollWidth > el.clientWidth + 1 && cs.display !== 'inline' && !el.closest('.mhg-chip,.mhg-seg')) out.push(`はみ出し: ${t}`);
    const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1 || (r.bottom > innerHeight + 1 && !el.closest('.mhqg-list,.mhqg-grid') && !canScroll(el)))) out.push(`画面の外: ${t}`);
  });
  root.querySelectorAll('button').forEach((b) => { const r = b.getBoundingClientRect(); const pad = b.classList.contains('mhg-chip') ? 12 : 0; if (r.width && (r.height + pad < 44 || r.width < 44)) out.push(`押す所が小さい ${Math.round(r.width)}×${Math.round(r.height)}: ${(b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 10)}`); });
  return [...new Set(out)];
};
const SEED_ARMS = (mode) => {
  if (localStorage.getItem('mh_beat_quest_open_weapons_v3')) return;
  const one = mode === 'one', put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_beat_quest_open_weapons_v3', { v: 3, items: one ? [{ uid: 'a1', form: 'spear', rarity: 'U', tier: 1, plus: 2, dup: 0 }]
    : [{ uid: 'a1', form: 'stick', rarity: 'R', tier: 3, plus: 5, dup: 3 }, { uid: 'a2', form: 'bell', rarity: 'U', tier: 2, plus: 2, dup: 0 }, { uid: 'a3', form: 'spear', rarity: 'U', tier: 2, plus: 2, dup: 1 }, { uid: 'a4', form: 'tome', rarity: 'N', tier: 1, plus: 0, dup: 0 },
      { uid: 'a5', form: 'greatsword', rarity: 'L', tier: 4, plus: 10, dup: 6, lock: true }, { uid: 'a6', form: 'gauntlet', rarity: 'R', tier: 2, plus: 0, dup: 0 }, { uid: 'a7', form: 'chakram', rarity: 'N', tier: 1, plus: 1, dup: 0 }, { uid: 'a8', form: 'axe', rarity: 'U', tier: 1, plus: 0, dup: 0 }] });
  put('mh_beat_quest_open_wield_v3', one ? { Mocchi: ['a1', null, null, null] } : { Mocchi: ['a1', 'a2', 'a3', 'a4'], Tiger: ['a8', null, null, null] });
  const done = one ? [1] : [1, 2, 3, 4, 5, 6, 7]; put('mh_beat_quest_open_story_v2', { v: 1, started: done, cleared: done });
};
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    // 体験版の印(BEAT_QUEST_TRIAL_NO_GEAR)が真の main でも装備の画面を撮れるよう、配る JS の中だけ偽にする(ファイルは書き換えない)
    if (path.extname(f) === '.js') { const src = fs.readFileSync(f, 'utf8'); res.writeHead(200, { 'Content-Type': t }); res.end(src.includes('const BEAT_QUEST_TRIAL_NO_GEAR = true;') ? src.replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;') : src); return; }
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = []; let bad = 0;
  for (const [W, H] of SIZES) { const empty = false;
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT, require('../boot/quiet-boot-seed').beatQuestTutorialIds()); await page.addInitScript(SEED); if (ARMS) await page.addInitScript(SEED_ARMS, ARMS); if (ALL_WEAPONS) await page.addInitScript(SEED_ALL_WEAPONS, TIERS); if (LONG_NAMES) await page.addInitScript(SEED_LONG_NAMES); if (KIKI) await page.addInitScript(SEED_KIKI); if (ARMOR) await page.addInitScript(SEED_ARMOR, ARMOR);
    const closeOverlays = async () => {
      for (let i = 0; i < 24; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
          if (b) { b.click(); return true; }
          return false;
        });
        if (!closed) break; await page.waitForTimeout(400);
      }
    };
    const shot = async (name) => {
      await page.waitForTimeout(500);
      const file = `${name}${empty ? '-empty' : ''}-${tag}.png`; await page.screenshot({ path: path.join(OUT, file) });
      const ng = await page.evaluate(MEASURE); bad += ng.length;
      console.log(`  ${file}${ng.length ? '  NG ' + ng.slice(0, 6).join(' / ') : '  OK'}`);
    };
    const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); x.click(); }, sel);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeOverlays();
    await click('[data-rhythm-mode-hub]');
    // 続きがある人には、先に題の画面が出る(#11307)。人と同じに「つづきから」で入る
    await page.waitForSelector('[data-beat-quest-title-continue]:not([disabled]),[data-rhythm-hub]', { timeout: 30000 }); if (await page.$('[data-beat-quest-title-continue]')) await click('[data-beat-quest-title-continue]:not([disabled])');
    await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await closeOverlays();
    await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]', { timeout: 15000 }); await closeOverlays();
    await click('[data-beat-quest-gear-open]'); await page.waitForSelector(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])', { timeout: 15000 });
    if (ARMS) {
      const wield = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_wield_v3')));
      const must = (ok, text) => { if (!ok) { bad++; console.log('  NG ' + text); } };
      if (TABS) {
        await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
        const want = await page.evaluate(() => { const g = BEAT_QUEST_GEAR_BAG.get().gear.items.filter((it) => it.from === 'quest'), n = { 武器: 0, 防具: 0, アクセ: 0 }; for (const it of g) n[{ weapon: '武器', chest: '防具' }[beatGearSlotOf(it)] || 'アクセ'] += 1;
          for (const k of ['mh_beat_quest_open_weapons_v2', 'mh_beat_quest_open_weapons_v3']) n.武器 += (JSON.parse(localStorage.getItem(k) || '{}').items || []).length; return { 全部: n.武器 + n.防具 + n.アクセ, ...n }; });
        const tabs = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].map((b) => b.firstChild.textContent));
        must(JSON.stringify(tabs) === JSON.stringify(Object.keys(want)) && want.武器 && want.防具 && want.アクセ, `持ち物の札が 全部・武器・防具・アクセ: ${tabs}`);
        for (let i = 0; i < tabs.length; i++) {
          await click(`[data-beat-quest-gear-tabs] button:nth-child(${i + 1})`); await page.waitForTimeout(250);
          const got = await page.evaluate((k) => ({ n: Number(document.querySelector(`[data-beat-quest-gear-tabs] button:nth-child(${k}) small`).textContent), tiles: document.querySelectorAll('.mhqg-list .mhqg-tile').length }), i + 1);
          must(got.n === want[tabs[i]] && got.tiles === got.n, `「${tabs[i]}」の数 札${got.n}・並んだ数${got.tiles}・持っている数${want[tabs[i]]}`); await shot(`tabs-${i}`);
        }
        await click('[data-beat-quest-gear-tabs] button:nth-child(2)'); await page.waitForTimeout(250); await click('[data-beat-quest-gear-inv-arm="a5"]'); await page.waitForTimeout(250); await shot('tabs-arm-detail');
        await click('[data-beat-quest-arm-detail-grow]'); await page.waitForSelector('[data-beat-quest-farm-stage="a5"]', { timeout: 5000 });
        await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear="arms"] button')].find((b) => /持ち物へ/.test(b.innerText)).click()); await page.waitForTimeout(300);
        must(await page.$('[data-beat-quest-gear="inv"]'), '武器を育てる画面から持ち物へ戻る'); await page.close(); continue;
      }
      await shot(`arms-${ARMS}-01-slots`);
      must(await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-slots] [data-beat-quest-board-slot^="arm"]').length === 4 && !document.querySelector('[data-beat-quest-gear-slot="weapon"],[data-beat-quest-gear-subs]')), '武器は4枠だけ(古い武器の枠は出さない)');
      await click('[data-beat-quest-gear-slots] [data-beat-quest-board-slot="arm0"]'); await page.waitForTimeout(150); if (await page.$('[data-beat-quest-board-change]')) await click('[data-beat-quest-board-change]'); await shot(`arms-${ARMS}-02-window`);
      if (ARMS === 'one') { await click('[data-beat-quest-arm-off]'); await shot('arms-one-03-off'); await click('[data-beat-quest-arm-go]'); await page.waitForTimeout(600); must(!((await wield()).Mocchi || [])[0], '外した物が保存に入る'); await shot('arms-one-04-empty'); }
      else {
        await click('[data-beat-quest-arm-candidate="a5"]'); await shot('arms-full-03-compare');
        await click('[data-beat-quest-arm-candidate="a8"]'); await page.waitForTimeout(200); must(await page.evaluate(() => /から外して付け替える/.test(document.querySelector('[data-beat-quest-board-detail]').innerText)), 'ほかの仲間の武器は、移すと書く'); await shot('arms-full-04-move');
        await click('[data-beat-quest-arm-go]'); await page.waitForTimeout(600); const w = await wield(); must(w.Mocchi[0] === 'a8' && w.Mocchi[1] === 'a2' && !(w.Tiger || [])[0], '移した物が保存に入る ' + JSON.stringify(w)); await shot('arms-full-05-after');
        await click('[data-beat-quest-board-act="weekly"]'); await page.waitForTimeout(300); must(await page.evaluate(() => !document.querySelector('[data-beat-quest-board-slot]') && !!document.querySelector('[data-beat-quest-gear-slot="weapon"]')), '今週のボスは今までの枠'); await shot('arms-full-06-weekly');
      }
      await page.close(); continue;
    }
    if (KIKI) {
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^お守り/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(500);
      await shot('kiki-01-quest-inventory');
      const qa = await page.evaluate(() => [...document.querySelectorAll('img.wart')].filter((i) => /kiki-ribbon-/.test(i.src) && i.naturalWidth === 256).length);
      console.log(`  ききのリボンの絵(クエスト): ${qa}`); if (qa < 4) { bad += 1; console.log('  NG ききのリボンの絵が出ない'); }
      await click('[data-beat-quest-gear-uid="kk3"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot('kiki-02-quest-detail');
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
      await passTitle(page, { timeout: 30000 });
      await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await closeOverlays();
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      await page.waitForSelector('[data-rhythm-mode-dungeon]', { timeout: 30000 }); await closeOverlays();
      await click('[data-rhythm-mode-dungeon]'); await page.waitForSelector('[data-rhythm-dungeon-gear-open]', { timeout: 15000 }); await closeOverlays();
      await click('[data-rhythm-dungeon-gear-open]'); await page.waitForSelector('[data-rhythm-dungeon-item]', { timeout: 15000 }); await page.waitForTimeout(500);
      // ダンジョンの画面は上のクエストの崩れの物差し(MEASURE)の外なので、撮るだけ
      const raw = async (name) => { await page.waitForTimeout(500); const file = `${name}-${tag}.png`; await page.screenshot({ path: path.join(OUT, file) }); console.log(`  ${file}`); };
      await raw('kiki-03-dungeon-gear');
      await click('[data-rhythm-dungeon-item="dkik3"]'); await page.waitForTimeout(500); await raw('kiki-04-dungeon-pick');
      const dt = await page.evaluate(() => document.body.innerText.includes('点数 +6%・最大ライフ −60'));
      console.log(`  ダンジョンの伝説の説明: ${dt}`); if (!dt) { bad += 1; console.log('  NG 伝説の説明が出ない'); }
      await page.close(); continue;
    }
    if (ART) {
      const artCount = () => page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('img.wart')].filter((i) => /beat-quest-armor\//.test(i.src));
        await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
        return { n: imgs.length, ok: imgs.filter((i) => i.naturalWidth === 256).length };
      });
      await shot('art-01-loadout'); { const a = await artCount(); console.log(`  防具の絵(装備の枠): ${a.ok}/${a.n}`); if (!a.n || a.ok !== a.n) { bad += 1; console.log('  NG 防具の絵が読めない'); } }
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]'); await page.waitForTimeout(400);
      await shot('art-02-inventory'); { const a = await artCount(); console.log(`  防具の絵(持ち物): ${a.ok}/${a.n}`); if (a.n < 12 || a.ok !== a.n) { bad += 1; console.log('  NG 防具の絵が読めない'); } }
      await click('[data-beat-quest-gear-uid="gs7"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot('art-03-detail');
      await click('[data-beat-quest-gear-forge-open]'); await page.waitForSelector('[data-beat-quest-gear="forge"]'); await page.waitForTimeout(400); await shot('art-04-forge');
      { const a = await artCount(); console.log(`  防具の絵(鍛冶場): ${a.ok}/${a.n}`); if (!a.n || a.ok !== a.n) { bad += 1; console.log('  NG 鍛冶場の絵が読めない'); } }
      await page.close(); continue;
    }
    if (ARMOR) {
      const st = await page.evaluate(() => BEAT_QUEST_GEAR_BAG.armorState()); console.log(`  防具の控え: ${st}`);
      if (st !== (ARMOR === 'broken' ? 'broken' : 'ok')) { bad += 1; console.log('  NG 防具の控えの読みが違う'); }
      if (ARMOR === 'rank') {
        await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
        let n = 1;
        for (const tab of ['腕', 'お守り', '楽器']) {
          await page.evaluate((t) => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => b.innerText.trim().startsWith(t))?.click(), tab); await page.waitForTimeout(400);
          await shot(`rank-0${n++}-inventory-${{ '腕': 'arm', 'お守り': 'charm', '楽器': 'inst' }[tab]}`);
        }
        const tiles = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-uid] .tr')].length); console.log(`  ローマ数字の札: ${tiles}`);
        await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => b.innerText.trim().startsWith('腕'))?.click()); await page.waitForTimeout(300);
        await click('[data-beat-quest-gear-uid="bqa-shot-02"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot(`rank-0${n++}-detail-ring`);
        const nm = await page.evaluate(() => (document.querySelector('[data-beat-quest-gear-detail] .nm b') || {}).innerText || ''); console.log(`  詳細の名前: ${nm}`);
        if (nm !== '鉄の賭け指輪') { bad += 1; console.log('  NG 位の品の名前が違う'); }
        await click('[data-beat-quest-gear-forge-open]'); await page.waitForSelector('[data-beat-quest-gear="forge"]'); await shot(`rank-0${n++}-forge-ring`);
        await page.close(); continue;
      }
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^胸/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
      await shot(`armor-${ARMOR}-01-inventory-chest`);
      await click('[data-beat-quest-gear-uid="bqa-shot-01"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot(`armor-${ARMOR}-02-detail`);
      await click('[data-beat-quest-gear-forge-open]'); await page.waitForSelector('[data-beat-quest-gear="forge"]'); await shot(`armor-${ARMOR}-03-forge`);
      const f = await page.evaluate(() => ({ note: !!document.querySelector('[data-beat-quest-armor-broken]'), off: !!(document.querySelector('[data-beat-quest-gear-enhance]') || {}).disabled }));
      console.log(`  鍛冶場: 知らせ ${f.note} / 強化のボタン止め ${f.off}`);
      if (f.note !== (ARMOR === 'broken') || (ARMOR === 'broken' && !f.off)) { bad += 1; console.log('  NG 控えが読めない時の知らせ・止めが違う'); }
      await page.close(); continue;
    }
    if (LONG_NAMES) {
      await shot('long-01-loadout');
      await click('[data-beat-quest-gear-slot="weapon"]'); await page.waitForSelector('[data-beat-quest-gear-wield-list]'); await shot('long-02-pick-wield');
      await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
      await shot('long-03-inventory-weapons');
      // 鍛冶場は長い名前(猛獣使いの鞭・6字)で撮る
      await click('[data-beat-quest-gear-inv-weapon="l0"]'); await page.waitForSelector('[data-beat-quest-gear="wforge"]', { timeout: 5000 }); await shot('long-04-forge');
      await page.close(); continue;
    }
    if (ALL_WEAPONS) {
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
    }
    if (!ALL_WEAPONS) {
    await shot('01-loadout5');
    const five = await page.evaluate(() => ({ slots: [...document.querySelectorAll('[data-beat-quest-gear-slots] figure figcaption')].map((x) => x.textContent).join(','), subs: document.querySelectorAll('[data-beat-quest-gear-sub]').length, wield: !!document.querySelector('[data-beat-quest-gear-wield="w1"]'), pv: [...document.querySelectorAll('[data-beat-quest-gear-passive]')].map((x) => x.textContent).filter(Boolean).join(',') }));
    console.log(`  枠: ${five.slots} / サブの札 ${five.subs} / 専用武器 ${five.wield} / 力 ${five.pv}`);
    if (!/^武器,(サブ1,サブ2,サブ3,)?腕,胸,お守り,楽器/.test(five.slots.replace(/,サブ1,サブ2,サブ3/, '')) || five.subs !== 3 || !five.wield) { bad += 1; console.log('  NG 5枠・サブ・専用武器の出方が違う'); }
    // 段3: サブ3に斧(w4)を持たせる → サブ1を②へ → 武器の枠で持たせる窓。保存のキーへ書けたかを見る
    await click('[data-beat-quest-gear-sub="2"]'); await page.waitForSelector('[data-beat-quest-gear-pick="sub2"]'); await shot('06-pick-sub');
    await click('[data-beat-quest-gear-pick] [data-beat-quest-gear-weapon="w4"]'); await page.waitForTimeout(500); await shot('07-pick-sub-after');
    // ①②の切り替えは、使える技が2つある伝説の武器の時だけ出る(依頼03・12/17)。無ければ1つ目の技のまま撮る
    await click('[data-beat-quest-gear-sub="0"]');
    const hasFlow = await page.waitForSelector('[data-beat-quest-gear-sub-flow]', { timeout: 3000 }).then(() => true, () => false);
    if (hasFlow) { await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-sub-flow] button')].find((b) => /^②/.test(b.innerText.trim())).click()); await page.waitForTimeout(500); }
    await page.waitForTimeout(300); await shot(hasFlow ? '08-sub-flow' : '08-sub-one');
    await click('[data-beat-quest-gear-slot="weapon"]'); await page.waitForSelector('[data-beat-quest-gear-wield-list]'); await shot('09-pick-wield');
    const saved = await page.evaluate(() => ({ sub: localStorage.getItem('mh_beat_quest_open_wield_sub_v2'), wield: localStorage.getItem('mh_beat_quest_open_wield_v2') }));
    console.log(`  保存: サブ ${saved.sub} / メイン ${saved.wield}`);
    if (saved.sub !== JSON.stringify({ Mocchi: [{ u: 'w2', s: hasFlow ? 'u' : 'n' }, { u: 'w3', s: 'u' }, { u: 'w4', s: 'n' }] }) || saved.wield !== JSON.stringify({ Mocchi: 'w1' })) { bad += 1; console.log('  NG サブ・メインの保存が違う'); }
    await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
    // タイガー: 前の保存で武器の枠に付けていた連打の手甲は、腕の枠として読む(台帳 r1213-001・誰でも持てる武器3品は腕へ)
    await click('[data-beat-quest-gear-who] button:nth-child(2)'); await page.waitForTimeout(300); await shot('10-tiger-arm');
    { const n = await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-sub-shut]').length);
      console.log(`  サブの枠(タイガー Lv1): 閉じた枠 ${n}`); if (!ALL_WEAPONS && n !== 3) { bad += 1; console.log('  NG Lv1 のサブの枠が3つとも閉じていない'); } }
    { const t = await page.evaluate(() => ({ arm: (document.querySelector('[data-beat-quest-gear-slot="arm"]') || {}).getAttribute ? document.querySelector('[data-beat-quest-gear-slot="arm"]').getAttribute('aria-label') || '' : '', lo: JSON.stringify(BEAT_QUEST_GEAR_BAG.get().loadout.quest.Tiger || {}) }));
      console.log(`  共通の付け方(タイガー): ${t.lo}`);
      if (!/"arm":"gs4"/.test(t.lo) || /"weapon"/.test(t.lo)) { bad += 1; console.log('  NG 連打の手甲が腕の枠に読まれていない'); } }
    await click('[data-beat-quest-gear-slot="arm"]'); await page.waitForSelector('[data-beat-quest-gear-pick="arm"]'); await shot('11-pick-arm');
    { const n = await page.evaluate(() => ['plain_sword', 'combo_gauntlet', 'drum_stick'].filter((b) => document.querySelector(`[data-beat-quest-gear-pick] [data-beat-quest-gear-item="${b}"]`)).length);
      if (n !== 3) { bad += 1; console.log(`  NG 腕の候補に3品がそろっていない(${n})`); } }
    await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
    // ピクシー(ばち・癒しの花・ムーの角笛・メトロノーム)を見る → 胸の枠に重い盾を付ける(4枠ではお守りで癒しの花とぶつかっていた)
    await click('[data-beat-quest-gear-who] button:nth-child(3)'); await page.waitForTimeout(300); await shot('02-pixie');
    { const n = await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-sub-shut]').length);
      console.log(`  サブの枠(ピクシー Lv6): 閉じた枠 ${n}`); if (!ALL_WEAPONS && n !== 2) { bad += 1; console.log('  NG Lv6 のサブの枠が1つだけ開いていない'); } }
    await click('[data-beat-quest-gear-slot="chest"]'); await page.waitForSelector('[data-beat-quest-gear-pick="chest"]'); await shot('03-pick-chest');
    await click('[data-beat-quest-gear-pick] [data-beat-quest-gear-item="heavy_shield"]'); await page.waitForTimeout(600); await shot('04-pick-chest-after');
    const lo = await page.evaluate(() => JSON.stringify(BEAT_QUEST_GEAR_BAG.get().loadout.quest.Pixie));
    console.log(`  共通の付け方(ピクシー): ${lo}`);
    if (!/"chest":"gs7"/.test(lo) || !/"charm":"gs9"/.test(lo)) { bad += 1; console.log('  NG 胸とお守りが両方残っていない'); }
    await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
    await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]'); await shot('05-inventory5');
    // 持ち物の「武器」タブに武器(血統の専用)が並ぶ(GAPS 7)。押すとその子の武器の枠へ
    await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
    }
    const wt = await page.evaluate(() => ({ n: document.querySelectorAll('[data-beat-quest-gear-inv-weapon]').length, tab: ([...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim())) || {}).innerText || '' }));
    console.log(`  持ち物の武器タブ: ${wt.n} 本(タブ ${wt.tab.replace(/\s+/g, '')})`);
    if (ALL_WEAPONS) {
      // 武器の絵が全部読めて、仮の SVG に戻った札が無いこと
      const art = await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('[data-beat-quest-gear-inv-weapon] img.wart')];
        await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
        return { img: imgs.length, ok: imgs.filter((i) => i.naturalWidth === 256).length, svg: document.querySelectorAll('[data-beat-quest-gear-inv-weapon] > svg:not(.lk)').length };
      });
      console.log(`  武器の絵: ${art.ok}/${art.img} 枚読めた・仮の絵 ${art.svg}`);
      if (wt.n !== ALL_N || art.ok !== ALL_N || art.svg) { bad += 1; console.log(`  NG ${ALL_N}本の絵が出ない`); }
      await shot(`weapons-all-t${TIERS[0]}-${TIERS[1]}`); await page.close(); continue;
    }
    if (wt.n !== 4 || !/4/.test(wt.tab)) { bad += 1; console.log('  NG 持ち物の武器タブに武器4本が出ない'); }
    await shot('05b-inventory-weapons');
    // 武器を押すと武器の鍛冶場(r1215-010 ④)。鍛える → 保存の plus が増える。「持たせる」でその子の武器の枠へ
    await click('[data-beat-quest-gear-inv-weapon="w1"]'); await page.waitForSelector('[data-beat-quest-gear="wforge"]', { timeout: 5000 }); await shot('12-weapon-forge');
    await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-wforge-enhance]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }); await page.waitForTimeout(700);
    { const w1 = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_weapons_v2')).items.find((x) => x.uid === 'w1'));
      console.log(`  鍛えた後の保存(w1): +${w1.plus} 段${w1.tier}`);
      if (w1.plus !== 3 || w1.tier !== 3) { bad += 1; console.log('  NG 武器の鍛冶場で鍛えた強化が保存されない'); } }
    await shot('13-weapon-forge-after');
    await click('[data-beat-quest-wforge-tab="star"]'); await page.waitForTimeout(300); await shot('14-weapon-forge-star');
    if (await page.locator('[data-beat-quest-gear="wforge"] [data-beat-quest-gear-result]').count()) { bad += 1; console.log('  NG 進化のタブに強化の結果の札が残っている'); }
    await click('[data-beat-quest-wforge-wield]'); await page.waitForTimeout(500);
    if (!(await page.locator('[data-beat-quest-gear-wield-list]').count())) { bad += 1; console.log('  NG 鍛冶場の「持たせる」でその子の武器の枠が開かない'); }
    await shot('05c-inventory-weapon-to-slot');
    await page.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log('NG 画面のエラー:\n  ' + [...new Set(errors)].slice(0, 5).join('\n  ')); process.exit(1); }
  console.log(bad ? `NG 崩れ ${bad} 件` : 'OK 崩れ 0 件');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

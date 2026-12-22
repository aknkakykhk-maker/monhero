// 見本の場面。方向の比べ(plans): 同じ味方・同じ敵・同じ技の3場面 / 技の見本(skills): 属性と動きが違う6つ
'use strict';
const T = { mon: 'Tiger', file: 'tiger', name: 'ライガー', seed: 11 };
const S1 = { ...T, skill: 'ひっかき', el: 'slash', move: 'dash', power: 1, dmg: 86, hp0: 382, hp1: 296 };
const S2 = { ...T, skill: '雷撃', unique: true, el: 'bolt', move: 'cast', power: 2, dmg: 214, hp0: 296, hp1: 82, k: 1.25 };
const S3 = { ...T, skill: '突進', el: 'strike', move: 'dash', power: 3, dmg: 128, crit: true, ko: true, hp0: 82, hp1: 0, k: 1.15 };
const plans = [
  { id: 'now', title: 'いま', sub: '本番の作り(部品・待ち時間とも同じ)', scenes: [{ ...S1, v: 'now' }, { ...S2, v: 'now' }, { ...S3, v: 'now' }] },
  { id: 'p1', title: '案1 カメラ', sub: '寄る・横すべり・当たりで一拍止める', scenes: [{ ...S1, v: 'p1', wind: 190, I: 320, stop: 90, len: 1000 }, { ...S2, v: 'p1', wind: 560, I: 720, stop: 120, hits: [0, 180], len: 1950 }, { ...S3, v: 'p1', wind: 200, I: 340, stop: 170 }] },
  { id: 'p2', title: '案2 技の個性', sub: '属性と強さで軌跡と当たりの形を変える', scenes: [{ ...S1, v: 'p2', wind: 130, I: 240, stop: 60, k: 1.1, len: 960 }, { ...S2, v: 'p2', wind: 560, I: 660, stop: 80, hits: [0, 150, 270], k: 1.4, len: 1950 }, { ...S3, v: 'p2', wind: 140, I: 250, stop: 110, k: 1.4 }] },
  { id: 'p3', title: '案3 とどめと会心', sub: '必殺技・会心・とどめだけ画面全体で見せる', scenes: [{ ...S1, v: 'p3', wind: 130, I: 240, stop: 50, len: 900 }, { ...S2, v: 'p3', wind: 760, I: 860, stop: 130, hits: [0, 150, 270], k: 1.5, len: 2250 }, { ...S3, v: 'p3', wind: 140, I: 250, stop: 190, slow: 420, k: 1.5 }] },
];
const sk = (mon, file, name, skill, o) => ({ mon, file, name, skill, hp0: 382, ...o });
const skills = [
  sk('Golem', 'golem', 'ゴーレム', '大パンチ', { tag: 'ふつうの技・打撃・突っこむ', el: 'strike', move: 'dash', power: 1, dmg: 92, hp1: 290, wind: 170, I: 280, stop: 80, k: 1.3, len: 1000, seed: 21 }),
  sk('Mitarashi', 'mitarashi', 'ミタラシ', '火の粉吹雪', { tag: 'ふつうの技・炎・投げる', el: 'fire', move: 'throw', power: 1, dmg: 88, hp1: 294, wind: 150, I: 330, stop: 60, k: 1.1, len: 1150, seed: 22 }),
  sk('Tiger', 'tiger', 'ライガー', '影撃', { tag: 'ふつうの技・闇・影から斬る', el: 'dark', move: 'dash', power: 1, dmg: 97, hp1: 285, wind: 130, I: 240, stop: 60, k: 1.1, len: 1050, seed: 23 }),
  sk('Undine', 'undine', 'ウンディーネ', 'アクアウェイブ', { tag: 'ふつうの技・水・投げる', el: 'water', move: 'throw', power: 1, dmg: 84, hp1: 298, wind: 150, I: 330, stop: 60, k: 1.15, len: 1150, seed: 24 }),
  sk('Snegurochka', 'snegurochka', 'スネグーラチカ', 'アイスコフィン', { tag: '必殺技・氷・凍らせて砕く', unique: true, el: 'ice', move: 'cast', power: 2, dmg: 236, hp1: 146, wind: 520, I: 640, stop: 90, k: 1.35, len: 2050, seed: 25 }),
  sk('Pixie', 'pixie', 'ピクシー', 'ギガレイ', { tag: '必殺技・魔法・光線', card: 'レイ', unique: true, el: 'magic', move: 'beam', power: 2, dmg: 251, hp1: 131, wind: 520, I: 640, stop: 100, hits: [0, 160], k: 1.3, len: 2000, seed: 26 }),
];
// フロリエル: 技2つ(ふつうの技・必殺技)と変身シーン。A = 花吹雪の剣舞 / B = 咲く氷の大輪
const FL = { mon: 'Floriel', file: 'floriel', file2: 'floriel-after', name: 'フロリエル', card: '花の技', hp0: 382 };
const N = { ...FL, skill: '風花よ宵を斬り裂け', power: 1, dmg: 90, hp1: 292, seed: 31 }, U = { ...FL, skill: '幽幻なる氷華の大輪', unique: true, power: 2, dmg: 248, hp1: 134, seed: 32 };
const floriel = [
  { id: 'fn-now', sc: { ...N, v: 'now' } }, { id: 'fn-A', sc: { ...N, v: 'after', el: 'florA', move: 'dash', wind: 190, I: 300, stop: 70, k: 1.05, len: 1150 } }, { id: 'fn-B', sc: { ...N, v: 'after', el: 'florB', art: 'floriel-skill-n1', move: 'cast', wind: 190, I: 330, stop: 60, k: 1.05, len: 1200 } },
  { id: 'fu-now', sc: { ...U, v: 'now' } }, { id: 'fu-A', sc: { ...U, v: 'after', el: 'florA', move: 'dash', wind: 560, I: 680, stop: 110, k: 1.45, len: 2150 } }, { id: 'fu-B', sc: { ...U, v: 'after', el: 'florB', art: 'floriel-skill-u8', move: 'cast', wind: 520, I: 660, stop: 90, k: 1.45, len: 2250 } },
  ...['A', 'B'].flatMap((v) => [false, true].map((dye) => ({ id: `ft-${v}${dye ? '-dye' : ''}`, sc: { ...N, v, form: true, dye } }))),
];
// v3: 作り方から変えた3つ(炎・雷・フロリエル)。前の見本は k1-after・p2-1・fu-B、いまは k1-now・now-1・fu-now を使う
const v3 = [
  { id: 'v3-fire', sc: { ...skills[1], v: 'v3', fx2: 'fire' } }, { id: 'v3-thunder', sc: { ...S2, v: 'v3', fx2: 'thunder', crit: true } }, { id: 'v3-ice', sc: { ...U, v: 'v3', fx2: 'icebloom' } },
  { id: 'v3-form', sc: { ...N, v: 'v3', fx2: 'form', scene: true, dmg: 0, hp1: 382 } }, { id: 'v3-form-dye', sc: { ...N, v: 'v3', fx2: 'form', scene: true, dye: true, dmg: 0, hp1: 382 } },
];
// 変身から攻撃、元の姿に戻るまで(その場で流れる形。右下に時計)
const FB = { v: 'v3', big: true, clock: true, inplace: true }, NO = { ...N, ...FB, fx2: 'gust' }, SP = { ...U, ...FB, fx2: 'icebloom' };
const flow = [ { id: 'fl-n0', sc: { ...N, v: 'now', clock: true } }, { id: 'fl-u0', sc: { ...U, v: 'now', clock: true } }, { id: 'fl-n', sc: NO }, { id: 'fl-u', sc: SP }, { id: 'fl-nx2', sc: { ...NO, speed: 2 } }, { id: 'fl-ux2', sc: { ...SP, speed: 2 } }, { id: 'fl-dye', sc: { ...SP, dye: true } }, { id: 'fl-ndye', sc: { ...NO, dye: true } } ];
// 炎と雷の2回目: ぽっけの絵(炎2枚・雷2枚)を主役にした物。並べる相手は v3-fire・v3-thunder
const v4 = [{ id: 'v4-fire', sc: { ...skills[1], v: 'v3', fx2: 'fire2' } }, { id: 'v4-thunder', sc: { ...S2, v: 'v3', fx2: 'thunder2', crit: true } }];
// 残りの属性。炎(v4-fire)と同じ舞台で並べる
const el = (id, mon, file, name, skill, fx2, o) => ({ id, sc: sk(mon, file, name, skill, { v: 'v3', fx2, power: 1, ...o }) });
const elems = [ v4[0], el('el-ice', 'Snegurochka', 'snegurochka', 'スネグーラチカ', 'アイスコフィン', 'ice2', { unique: true, el: 'ice', dmg: 236, hp1: 146 }), el('el-water', 'Undine', 'undine', 'ウンディーネ', 'アクアウェイブ', 'water2', { el: 'water', dmg: 84, hp1: 298 }), el('el-leaf', 'Plant', 'plant', 'プラント', '葉っぱブレード', 'leaf2', { unique: true, el: 'leaf', dmg: 208, hp1: 174 }), el('el-light', 'Ark', 'ark', 'アーク', '裁きの光よ下れ', 'light2', { unique: true, el: 'holy', dmg: 262, hp1: 120 }) ];
// 10属性 × ふつうの技・必殺技。a = いまの本番の部品 / b = 見本
const T10 = [['fire', '炎', 'fire2', ['Mitarashi', 'ミタラシ', '火の粉吹雪'], ['Mitarashi', 'ミタラシ', '超モッチ砲']], ['bolt', '雷', 'thunder2', ['Pixie', 'ピクシー', 'サンダー'], ['Tiger', 'ライガー', '雷撃']], ['ice', '氷', 'ice2', ['Snegurochka', 'スネグーラチカ', 'アイスブレード'], ['Snegurochka', 'スネグーラチカ', 'アイスコフィン']], ['water', '水', 'water2', ['Undine', 'ウンディーネ', 'アクアウェイブ'], ['Undine', 'ウンディーネ', 'アクアドーム']], ['leaf', '草', 'leaf2', ['Plant', 'プラント', '根っこ'], ['Plant', 'プラント', '葉っぱブレード']],
  ['light', '光', 'light2', ['Ark', 'アーク', '白き誓い切なる願い'], ['Ark', 'アーク', '裁きの光よ下れ']], ['dark', '闇', 'dark2', ['Tiger', 'ライガー', '影撃'], ['Iblis', 'イブリース', '終焉に救いを与えよ']], ['magic', '魔法', 'magic2', ['Pixie', 'ピクシー', 'ディープキッス'], ['Pixie', 'ピクシー', 'ギガレイ']], ['slash', '斬撃', 'slash2', ['Tiger', 'ライガー', 'ひっかき'], ['Eiki', 'エイキ', '華影緋閃']], ['strike', '打撃', 'strike2', ['Golem', 'ゴーレム', '大パンチ'], ['Golem', 'ゴーレム', '大岩落とし']]];
const ten = T10.flatMap(([k, , fx2, n, u]) => [[n, false], [u, true]].flatMap(([[mon, name, skill], uq]) => { const o = { unique: uq, power: uq ? 2 : 1, dmg: uq ? 236 : 88, hp1: uq ? 146 : 294 }, id = `t-${k}-${uq ? 'u' : 'n'}`; return [{ id: `${id}a`, sc: sk(mon, mon.toLowerCase(), name, skill, { ...o, v: 'now' }) }, { id: `${id}b`, sc: sk(mon, mon.toLowerCase(), name, skill, { ...o, v: 'v3', fx2, res: 1 }) }]; })); // res 1 = 遊ぶときの細かさ(重さを測ったのと同じ)
// 動きの型の見本: 同じ子の技を続けて見て、違いが分かるか。[その子, [技, 必殺か, 型(acts.js)]]
const INARI = null, DINO = ['dino', 'ディノ'], GALI = ['gali', 'ガリ'];
const ACTS = [['Golem', 'ゴーレム', [['大パンチ', false, 'punch', DINO], ['大岩落とし', true, 'rock', INARI], ['竜巻アタック', true, 'spinner', GALI]]], ['Tiger', 'ライガー', [['ひっかき', false, 'claw', INARI], ['空中回転アタック', false, 'airroll', GALI], ['突進', false, 'charge', DINO], ['雷撃', true, 'zap', DINO]]], ['Pixie', 'ピクシー', [['ハイキック', false, 'kick', GALI], ['ディープキッス', false, 'kiss', INARI], ['ギガレイ', true, 'ray', DINO]]], ['Mocchi', 'モッチー', [['もんた', false, 'squash', DINO], ['もっちゃん', false, 'tumble', INARI], ['モッチ砲', true, 'cannon', GALI]]], ['Suezo', 'スエゾー', [['かみつき', false, 'bite', DINO], ['なめる', false, 'lick', INARI], ['熱視線', true, 'glare', GALI]]],
  ['KenshiMocchi', '剣士モッチー', [['ガッチョスラント', false, 'slash', DINO], ['ホリゾンタル・スクエア', true, 'square', INARI]]], ['Ham', 'ハム', [['ワンツー', false, 'onetwo', GALI], ['デンプシーロール', true, 'dempsey', DINO]]], ['Mia', 'ミーア', [['メガメロディ', false, 'sing', INARI]]], ['Ghost', 'ゴースト', [['カード', false, 'card', GALI]]]];
const acts = ACTS.flatMap(([mon, name, L]) => L.flatMap(([skill, uq, fx2, foe]) => { const o = { unique: uq, power: uq ? 2 : 1, dmg: uq ? 236 : 88, hp1: uq ? 146 : 294, foe }, F0 = mon.toLowerCase(); return [{ id: `c-${fx2}-a`, sc: sk(mon, F0, name, skill, { ...o, v: 'now' }) }, { id: `c-${fx2}-b`, sc: sk(mon, F0, name, skill, { ...o, v: 'v3', fx2, res: 1 }) }]; }));
acts.push({ id: 'c-punch-c', sc: sk('Golem', 'golem', 'ゴーレム', '大パンチ', { v: 'v3', fx2: 'punch', res: 1, crit: true, dmg: 142, hp1: 240, power: 1, foe: DINO }) });
module.exports = { plans, skills, floriel, v3, flow, v4, elems, T10, ten, ACTS, acts };

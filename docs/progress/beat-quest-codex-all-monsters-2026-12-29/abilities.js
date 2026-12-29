// 81a726cf の武器表で△・×だった183通りと、片方の能力もそろえる5通り。
// 測定専用。技名・技ランク・装備の入手条件は変えない。数値は装備Ⅰ、未強化、成績80%。
// 登録した180行を同じ名前の8組で共用。装備Ⅴで名前が変わる2行は「>」でつないだ。
'use strict';
const assert = require('node:assert/strict');
const weapons = require('./weapons');
const { worth } = require('./worth');

// ［固定名、基礎威力、効果］。空の効果は純粋な打撃。help は味方だけを助ける技。
const choices = {
  KenshiMocchi: { // 剣士モッチー
    sword: ['ホリゾンタル・スクエア', 22, { first: 0.3 }],
    bow: ['枝垂れクロス', 21, { perWeak: 0.2 }],
    gauntlet: ['ガッチャー・クロス', 15, { defDown: 0.1, turns: 1 }],
    bell: ['エアリアルもっちゃん', 16, { crit: 15 }],
    fan: ['もっさんスピン', 14, { stagger: 0.4 }],
    flute: ['黒桜吹雪', 21, { atkDown: 0.2, turns: 2 }],
    scythe: ['ヴォーパル・ストライク', 29, { pierce: 0.4 }],
  },
  Pixie: { // ピクシー
    tome: ['ディープキッス', 13, { drain: 0.4 }],
    baton: ['ギガライトニング', 21, { stagger: 0.5 }],
    bell: ['なげキッス', 12, { atkDown: 0.2, turns: 2 }],
    gauntlet: ['ハイキック', 16, { first: 0.25 }],
    sword: ['メガレイ', 23, { pierce: 0.25 }],
    flute: ['ヒールレイド', 22, { stagger: 0.55 }],
  },
  Zan: { // ザン
    scythe: ['ダークホウスト', 28, { perWeak: 0.25 }],
    sword: ['リバースレイド', 22, { vsDefDown: 0.4 }],
    gauntlet: ['レッグアーク', 15, { stagger: 0.4 }],
    bell: ['アサルトダンス', 15, { calm: 25 }],
    fan: ['ダブルサマー', 16, { crit: 20 }],
    flute: ['ライジングレイヴ', 23, {}],
    hammer: ['アサルトレイド', 22, { first: 0.35 }],
  },
  Eiki: { // エイキ
    fan: ['桜嵐刃', 15, { atkDown: 0.2, turns: 2 }],
    sword: ['千花連刃', 21, { perWeak: 0.2 }],
    flute: ['絶影桜華乱舞', 24, { crit: 25 }],
    bell: ['桜風刃', 16, { first: 0.25 }],
    gauntlet: ['花氷双牙', 15, { pierce: 0.3 }],
    scythe: ['緋雪乱刃', 29, {}],
  },
  Snegurochka: { // スネグーラチカ
    flute: ['ホワイトエレジー', 23, { stagger: 0.45 }],
    fan: ['アクアウェイブ', 14, { stagger: 0.4 }],
    tome: ['アクアドーム', 15, { atkDown: 0.25, turns: 2 }],
    axe: ['アイスコフィン', 27, { stagger: 0.65 }],
    gauntlet: ['ドルフィンブロー', 16, {}],
    sword: ['スプラッシュ', 22, { first: 0.3 }],
    scythe: ['ブラッドミスト', 27, { drain: 0.35 }],
  },
  Monol: { // モノリス
    bell: ['サケビ声', 13, { atkDown: 0.25, turns: 2 }],
    chakram: ['怪光線', 21, { defDown: 0.12, turns: 2 }],
    baton: ['わらわら', 21, { stagger: 0.45 }],
    gauntlet: ['針かみつき', 15, { pierce: 0.25 }],
    katana: ['超針ぶっ刺し', 28, { pierce: 0.4 }],
    flute: ['超おんぱ', 20, { atkDown: 0.3, turns: 2 }],
    scythe: ['トリオビームY', 29, { pierce: 0.3 }],
  },
  Oboro: { // オボロゲソウ
    bell: ['花粉', 13, { atkDown: 0.25, turns: 2 }],
    flute: ['クリスマスツリー', 21, { defDown: 0.15, turns: 2 }],
    tome: ['雑草魂', 13, { drain: 0.35 }],
    spear: ['種ガン', 24, { defDown: 0.12, turns: 2 }],
    axe: ['ドリルコンビネーション', 29, { pierce: 0.4 }],
    gauntlet: ['ビンタ', 16, { stagger: 0.3 }],
    sword: ['葉っぱブレード', 23, { crit: 20 }],
    hammer: ['捕食', 22, { drain: 0.35 }],
  },
  Yggdrasil: { // ユグドラシル
    bell: ['コスモフルーツ', 16, {}],
    flute: ['グリーンライト', 21, { stagger: 0.45 }],
    stick: ['苺大噴', 15, { stagger: 0.35 }],
    spear: ['スターボム', 24, { crit: 25 }],
    gauntlet: ['エターナルアーク', 14, { pierce: 0.35 }],
    sword: ['パピヨンバースト', 22, { perWeak: 0.2 }],
    scythe: ['シャドウレギオン', 28, { perWeak: 0.25 }],
  },
  Yaobikuni: { // ヤオビクニ
    bell: ['アクアキッス', 12, { atkDown: 0.2, turns: 2 }],
    fan: ['アクアウェイブ', 15, { stagger: 0.4 }],
    flute: ['ホワイトエレジー', 24, { stagger: 0.45 }],
    gauntlet: ['ドルフィンブロー', 16, { first: 0.25 }],
    sword: ['スプラッシュ', 23, { crit: 20 }],
    scythe: ['ブラッドミスト', 28, { drain: 0.35 }],
  },
  Ham: { // ハム
    gauntlet: ['正拳', 16, {}],
    stick: ['マジワンツー', 15, { first: 0.3 }],
    chakram: ['回し蹴り', 22, { perWeak: 0.15 }],
    axe: ['暗けい', 28, { pierce: 0.45 }],
    bell: ['デンプシーロール', 15, { crit: 25 }],
    fan: ['おなら', 13, { atkDown: 0.3, turns: 2 }],
    sword: ['後ろ蹴り', 22, { stagger: 0.45 }],
    flute: ['フラフラダンス', 18, { atkDown: 0.3, turns: 3 }],
    scythe: ['超放屁', 27, { stagger: 0.6 }],
  },
  Kyubi: { // キュービ
    bell: ['天河天翔', 16, { crit: 15 }],
    katana: ['神狐蒼火', 27, { elWeak: 0.2, turns: 2 }],
    flute: ['ゆうわく', 19, { drain: 0.4 }],
    gauntlet: ['陽炎', 14, { calm: 25 }],
    sword: ['狐火', 21, { defDown: 0.1, turns: 2 }],
  },
  Ghost: { // ゴースト
    scythe: ['グランドイリュージョン', 27, { perWeak: 0.25 }],
    stick: ['スリーセブン', 16, { crit: 30 }],
    tome: ['Woフォーチュン', 14, { crit: 30 }],
    gauntlet: ['体当たり', 15, { pierce: 0.25 }],
    bell: ['運命のコイン', 13, { crit: 40 }],
    flute: ['びっくり', 19, { stagger: 0.55 }],
  },
  Illumine: { // イルミネ
    sword: ['バスターソード', 24, {}],
    fan: ['ムーンライトヴェール', 13, { stagger: 0.45 }],
    bell: ['ルミナスオーロラ', 15, { elWeak: 0.15, turns: 2 }],
    flute: ['ノクターン', 21, { atkDown: 0.25, turns: 2 }],
  },
  Mia: { // ミーア
    flute: ['ヒールソング', 0, { heal: 0.35, revive: 0.4, help: 1 }],
    bell: ['なげキッス>アンコールキッス', 13, { atkDown: 0.2, turns: 2 }],
    sword: ['サンダービート', 21, { stagger: 0.45 }],
    fan: ['コズミックライブ', 16, {}],
    gauntlet: ['ギガメロディ', 15, { pierce: 0.25 }],
    scythe: ['ギガライトニング', 27, { stagger: 0.6 }],
  },
  Floriel: { // フロリエル
    bell: ['聖夜の花鐘よ雪天に鳴れ', 14, { stagger: 0.5 }],
    flute: ['目醒めよ氷棺の花', 22, { vsDefDown: 0.45 }],
    chakram: ['冬虹よ夜空に架かれ', 20, { first: 0.3 }],
    gauntlet: ['花明かりよ地平を渡れ', 14, { elWeak: 0.15, turns: 2 }],
    whip: ['花弁よ蒼穹を舞え', 19, { calm: 25 }],
    scythe: ['終わらぬ冬よ万花に還れ', 27, { stagger: 0.5, heal: 0.15 }],
  },
  Melody: { // メロディー
    bell: ['メロメロハート', 13, { atkDown: 0.25, turns: 2 }],
    stick: ['ドリームパワー', 15, { atkUp: 0.1, turns: 1 }],
    chakram: ['マリーランド大玉転がし', 23, { stagger: 0.4 }],
    axe: ['パウンドメテオ', 29, { stagger: 0.55 }],
    gauntlet: ['マリーランドアーチ', 15, { first: 0.3 }],
    sword: ['メロディタクトライト', 19, { teamGuts: 10 }],
    katana: ['ピンクバースト', 28, { crit: 30 }],
    scythe: ['スウィートパレード', 26, { atkUp: 0.12, turns: 2 }],
  },
  Ark: { // アーク
    sword: ['闇を裂く刃となれ', 24, { pierce: 0.3 }],
    bell: ['聖夜の鐘を鳴響け', 15, { pierce: 0.25 }],
    chakram: ['祈れ輪廻の環よ', 22, { perWeak: 0.2 }],
    gauntlet: ['終わりなき祈りよ響け', 13, { atkDown: 0.25, turns: 2 }],
  },
  Orihime: { // オリヒメ
    flute: ['織姫のくちづけ', 18, { atkDown: 0.25, turns: 2 }],
    bell: ['天河天翔', 16, { first: 0.25 }],
    baton: ['陽炎', 20, { calm: 25 }],
    whip: ['求愛', 17, { stagger: 0.5 }],
    gauntlet: ['下駄蹴り', 16, { crit: 20 }],
    sword: ['狐火', 22, { elWeak: 0.15, turns: 2 }],
    scythe: ['煉獄九尾陣', 28, { perWeak: 0.25 }],
  },
  MelWhip: { // メルホイップ
    bell: ['コスモフルーツ', 16, { crit: 20 }],
    stick: ['ヘビーレイン', 14, { defDown: 0.1, turns: 1 }],
    flute: ['グリーンライト', 22, { stagger: 0.4 }],
    spear: ['スターボム', 23, {}],
    gauntlet: ['エターナルアーク', 15, { pierce: 0.3 }],
    sword: ['ケーキ入刀', 22, { pierce: 0.35 }],
    scythe: ['シャドウレギオン', 28, { perWeak: 0.2 }],
  },
  Golem: { // ゴーレム
    stick: ['大パンチ', 16, {}],
    spear: ['ぐるぐるアタック>超ぐるぐるアタック', 16, { stagger: 0.55 }],
    scythe: ['超竜巻アタック', 26, { defDown: 0.12, turns: 2 }],
    bell: ['大でこぴん', 14, { stagger: 0.35 }],
    fan: ['竜巻アタック', 14, { atkDown: 0.2, turns: 2 }],
    sword: ['チョップ', 18, { stagger: 0.35 }],
    flute: ['合掌', 21, { stagger: 0.55 }],
  },
  Mitarashi: { // ミタラシ
    stick: ['超モッチ砲2', 16, { pierce: 0.15 }],
    sword: ['ガッチョ', 22, {}],
    whip: ['枝垂れ炎', 18, { defDown: 0.12, turns: 2 }],
    bell: ['大モッチ砲', 16, {}],
    fan: ['ガッチャー', 15, { stagger: 0.35 }],
    flute: ['超モッチ砲3', 23, { vsDefDown: 0.4 }],
    scythe: ['超蒼炎モッチ砲', 28, { elWeak: 0.2, turns: 2 }],
  },
  Pandora: { // パンドラ
    bell: ['デュアルキッス', 13, { defDown: 0.12, turns: 1 }],
    sword: ['ナイトサンダー', 21, { stagger: 0.45 }],
    fan: ['エクリプスキッス', 14, { atkDown: 0.25, turns: 2 }],
    gauntlet: ['セラフキック', 16, { first: 0.25 }],
    flute: ['ホーリーライトニング', 22, { pierce: 0.25 }],
  },
  Kuromy: { // クロミー
    stick: ['ドクロボム', 16, {}],
    tome: ['ダークパワー', 15, { crit: 25 }],
    baton: ['ブラックノートライト', 20, { pierce: 0.25 }],
    bell: ['黒音符バースト', 14, { stagger: 0.4 }],
    gauntlet: ['バコ・ベリースプラッシュ', 15, { atkDown: 0.2, turns: 2 }],
    sword: ['ダークオーロラ', 21, { defDown: 0.12, turns: 2 }],
    flute: ['ナイトメアアーク', 20, { atkDown: 0.3, turns: 2 }],
  },
  Spooky: { // スプーキー
    tome: ['Woフォーチュン', 15, { crit: 30 }],
    scythe: ['グランドイリュージョン', 26, { perWeak: 0.25 }],
    bell: ['スリーセブン', 15, { crit: 35 }],
    gauntlet: ['大パンチ', 16, {}],
    fan: ['ハトのおとしもの', 13, { defDown: 0.1, turns: 2 }],
    flute: ['びっくり', 19, { stagger: 0.55 }],
  },
  Plant: { // プラント
    bell: ['花粉', 13, { atkDown: 0.25, turns: 2 }],
    stick: ['ビンタ', 15, { stagger: 0.35 }],
    flute: ['クリスマスツリー', 20, { defDown: 0.15, turns: 2 }],
    baton: ['蒼花爆散', 22, { crit: 25 }],
    axe: ['ドリルコンビネーション', 28, { pierce: 0.4 }],
    gauntlet: ['雑草魂', 14, { drain: 0.35 }],
    sword: ['葉っぱブレード', 22, { first: 0.25 }],
  },
  Iblis: { // イブリース
    tome: ['今こそ真なる目醒め', 15, { drain: 0.3 }],
    bell: ['聖夜の鐘を鳴響け', 14, { pierce: 0.3 }],
    gauntlet: ['白き誓い切なる願い', 13, { atkDown: 0.25, turns: 2 }],
    sword: ['祈れ輪廻の環よ', 20, { perWeak: 0.25 }],
  },
  Undine: { // ウンディーネ
    flute: ['ホワイトエレジー', 24, { stagger: 0.5 }],
    tome: ['アクアドーム', 15, { atkDown: 0.25, turns: 2 }],
    bell: ['アクアキッス', 13, { atkDown: 0.2, turns: 2 }],
    gauntlet: ['ドルフィンブロー', 16, { first: 0.25 }],
    sword: ['スプラッシュ', 22, { defDown: 0.15, turns: 1 }],
    scythe: ['ブラッドミスト', 29, { drain: 0.35 }],
  },
  Dreamy: { // ドリーミィ
    bell: ['スウィートドリーム', 12, { atkDown: 0.3, turns: 2 }],
    baton: ['ドリームダンス', 20, { crit: 25 }],
    flute: ['ララバイノクターン', 19, { atkDown: 0.3, turns: 3 }],
    stick: ['ストレート', 16, {}],
    axe: ['クリムゾンノヴァ', 28, { crit: 30 }],
    sword: ['パステルソード', 23, { pierce: 0.25 }],
    hammer: ['モーニングスター', 24, { crit: 25 }],
    scythe: ['ドリーミィパレード', 27, { perWeak: 0.25 }],
  },
};

function describe(r) {
  const pc = n => Math.round(n * 100) + '%';
  const duration = r.turns ? '（' + r.turns + 'ラウンド）' : '';
  const effects = [];
  if (r.first) effects.push('ラウンドの先頭なら威力＋' + pc(r.first));
  if (r.perWeak) effects.push('敵の弱体1つにつき威力＋' + pc(r.perWeak));
  if (r.vsDefDown) effects.push('敵の防御低下中に威力＋' + pc(r.vsDefDown));
  if (r.pierce) effects.push('敵の防御を' + pc(r.pierce) + '無視');
  if (r.crit) effects.push('クリティカル率＋' + r.crit);
  if (r.calm) effects.push('狙われにくくなる（狙われやすさ−' + r.calm + '）');
  if (r.stagger) effects.push('敵の次の攻撃−' + pc(r.stagger));
  if (r.atkDown) effects.push('敵の攻撃−' + pc(r.atkDown) + duration);
  if (r.defDown) effects.push('敵の被ダメージ＋' + pc(r.defDown) + duration);
  if (r.elWeak) effects.push('有利な属性の攻撃＋' + pc(r.elWeak) + duration);
  if (r.atkUp) effects.push('味方全員の与えるダメージ＋' + pc(r.atkUp) + duration);
  if (r.drain) effects.push('与えたダメージの' + pc(r.drain) + 'を自分に吸収');
  if (r.heal) effects.push('味方全員のライフ' + pc(r.heal) + '回復');
  if (r.revive) effects.push('倒れた味方1体をライフ' + pc(r.revive) + 'で復活');
  if (r.regen) effects.push('味方全員のライフを毎回' + pc(r.regen) + '回復' + duration);
  if (r.wall) effects.push('味方全員の次の被ダメージ−' + pc(r.wall));
  if (r.teamGuts) effects.push('味方全員のガッツ＋' + r.teamGuts);
  return effects.join('・') || '効果なし';
}

// 名前が同じ2本は同じ定義を返す。本体の効果が残らないよう、技ランクだけ引き継ぐ。
function build(roles) {
  const result = {};
  for (const [sp, rows] of Object.entries(choices)) {
    const skills = result[sp] = {};
    for (const [form, [names, power, fx]] of Object.entries(rows)) {
      assert.equal(form, weapons.equivalent(sp, form));
      const fixed = [...new Set([1, 5].map(t => weapons.name(sp, form, t)))];
      assert.equal(names, fixed.join('>'), sp + ' ' + form);
      assert.equal(power === 0, !!fx.help);
      const role = { power, rank: roles[form].rank, ...fx };
      role.guts = Math.round(power * 0.9 + worth(role));
      role.say = describe(role);
      assert(role.guts > 0 && role.guts <= 100);
      skills[form] = role;
    }
    for (const form of weapons.forms(sp)) {
      const source = weapons.equivalent(sp, form);
      if (form !== source && skills[source]) {
        assert.equal(roles[form].rank, skills[source].rank);
        skills[form] = skills[source];
      }
    }
  }
  assert.equal(Object.values(result).flatMap(Object.keys).length, 188);
  return result;
}

// 吸収は自分だけが回復する。敵への弱体や狙われにくさは仲間の守りに数えない。
// 初期技には名前から決まる働きもある。ザンの「ミラージュシフト」は次の一撃の守り。
function aid(r, support = '') {
  return [
    (r.heal || r.regen || support === 'heal' || support === 'mend') && '回復',
    r.drain && '吸収', r.revive && '復活',
    (r.wall || r.defUp || r.cover || support === 'guard') && '守り',
    (r.teamGuts || support === 'guts' || support === 'mend') && 'ガッツ'
  ].filter(Boolean);
}
module.exports = { build, describe, aid };

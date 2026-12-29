// 案の照合専用。物語でもらった物も同じ表を使う。装備Ⅰ〜ⅣとⅤ以降が違う時のみ「>」で区切る。
'use strict';
const table = {
  KenshiMocchi: {
    sword: "ホリゾンタル・スクエア", katana: "ガッチョスラント>ジ・エクリプス", greatsword: "スターバースト・ストリーム", dagger: "ナイトメア・レイド",
    spear: "ソニック・リープ", axe: "バーストもっさま", chakram: "デュアル・サーキュラー", bow: "枝垂れクロス",
    gauntlet: "ガッチャー・クロス", bell: "エアリアルもっちゃん", fan: "もっさんスピン", flute: "黒桜吹雪",
    hammer: "ブラック・テンペスト", whip: "ブラック・チェイン", scythe: "ヴォーパル・ストライク",
  },
  Pixie: {
    staff: "ギガレイ", tome: "ディープキッス", bow: "テラレイ", whip: "サンダー",
    dagger: "バン", spear: "ライトニング", scythe: "テラバン", baton: "ギガライトニング",
    fan: "ディープキッス", chakram: "ドラゴ・ノヴァ", bell: "なげキッス", axe: "ビッグバン",
    greatsword: "ビッグバン", gauntlet: "ハイキック", sword: "メガレイ", katana: "コズミッグバン",
    flute: "ヒールレイド", hammer: "ギガサンダー",
  },
  Zan: {
    katana: "ブラッディクロス", dagger: "ダブルショット", chakram: "トリプルサマー", claw: "ソニックナイフ",
    scythe: "ダークホウスト", sword: "リバースレイド", greatsword: "アサルトライジング", gauntlet: "レッグアーク",
    axe: "メテオドライブ", spear: "アクシズバレット", bell: "アサルトダンス", fan: "ダブルサマー",
    flute: "ライジングレイヴ", hammer: "アサルトレイド", whip: "ソニックレイヴ",
  },
  Eiki: {
    katana: "華影緋閃>緋桜六華閃", fan: "桜嵐刃", greatsword: "絶華緋閃・零桜", sword: "千花連刃",
    spear: "氷花一閃", bow: "千華氷嵐", dagger: "桜閃爪", flute: "絶影桜華乱舞",
    axe: "桜華絶閃爪", chakram: "桜月輪", bell: "桜風刃", gauntlet: "花氷双牙",
    hammer: "桜月斬華", whip: "花霞斬", scythe: "緋雪乱刃",
  },
  Snegurochka: {
    bow: "クリスタルアロー", staff: "アクアブラスト", bell: "ジングルベル", flute: "ホワイトエレジー",
    spear: "アイスアロー", baton: "メリークリスマス", fan: "アクアウェイブ", tome: "アクアドーム",
    chakram: "ダブルバレッド", axe: "アイスコフィン", greatsword: "アイスコフィン", gauntlet: "ドルフィンブロー",
    sword: "スプラッシュ", katana: "超アイスブレード", hammer: "プレゼントキッス", whip: "超アクアウィップ",
    scythe: "ブラッドミスト",
  },
  Monol: {
    tome: "ファームアルファ", hammer: "超たおれこみ", axe: "大たおれこみ", greatsword: "トリオビーム∞",
    staff: "トリオビームX", bell: "サケビ声", chakram: "怪光線", baton: "わらわら",
    sword: "フォームガンマ", spear: "針ぶっ刺し", fan: "トリオビームZ", gauntlet: "針かみつき",
    katana: "超針ぶっ刺し", flute: "超おんぱ", whip: "3連アタック", scythe: "トリオビームY",
  },
  Oboro: {
    fan: "キンプン", whip: "コンビネーション", bell: "花粉", staff: "フラワービーム",
    flute: "クリスマスツリー", baton: "蒼花爆散", tome: "雑草魂", bow: "種マシンガン",
    dagger: "フェイスドリル", scythe: "超捕食", spear: "種ガン", axe: "ドリルコンビネーション",
    greatsword: "ドリルコンビネーション", gauntlet: "ビンタ", sword: "葉っぱブレード", katana: "乱れ咲き",
    hammer: "捕食",
  },
  Yggdrasil: {
    staff: "ワンダーブレイズ", hammer: "大玉転がし", dagger: "ぴろぴろ舌", bell: "コスモフルーツ",
    flute: "グリーンライト", tome: "オーロラハック", stick: "苺大噴", axe: "月面水爆",
    fan: "メニーウィング", spear: "スターボム", greatsword: "メテオストーム", gauntlet: "エターナルアーク",
    sword: "パピヨンバースト", katana: "ヘビーレイン", whip: "キャンディボム", scythe: "シャドウレギオン",
  },
  Yaobikuni: {
    bell: "アクアキッス", spear: "アクアゲイザー", fan: "アクアウェイブ", flute: "ホワイトエレジー",
    katana: "超アイスブレード", dagger: "ダブルバレッド", staff: "アクアドーム", bow: "アイスアロー>クリスタルアロー",
    whip: "超アクアウィップ", axe: "アイスコフィン", greatsword: "オーシャンノヴァ", gauntlet: "ドルフィンブロー",
    sword: "スプラッシュ", hammer: "アクアブラスト", scythe: "ブラッドミスト",
  },
  Ham: {
    gauntlet: "正拳", claw: "瞬撃", dagger: "バックナックル", stick: "マジワンツー",
    chakram: "回し蹴り", axe: "暗けい", hammer: "ドラゴンパンチ", spear: "超飛び蹴り",
    whip: "大放屁", katana: "超暗けい", bell: "デンプシーロール", greatsword: "ドラゴンキック",
    fan: "おなら", sword: "後ろ蹴り", flute: "フラフラダンス", scythe: "超放屁",
  },
  Kyubi: {
    fan: "八嵐天衝", bell: "天河天翔", claw: "下駄蹴り", katana: "神狐蒼火",
    staff: "超狐火", flute: "ゆうわく", scythe: "煉獄九尾陣", dagger: "提灯投げ",
    chakram: "火炎車", spear: "神光石火", axe: "炸裂気泡陣", greatsword: "九重神眼",
    gauntlet: "陽炎", sword: "狐火", hammer: "提灯落とし", whip: "なめろう",
  },
  Ghost: {
    scythe: "グランドイリュージョン", hammer: "ハトのおとしもの", chakram: "カード", staff: "ドクロビーム",
    baton: "RSF", dagger: "連続カード", stick: "スリーセブン", tome: "Woフォーチュン",
    gauntlet: "体当たり", spear: "コンビネーション", bell: "運命のコイン", axe: "大きなおとしもの",
    greatsword: "大きなおとしもの", fan: "Woフォーチュン", sword: "すてきステッキ", katana: "大パンチ",
    flute: "びっくり", whip: "びっくりドクロ",
  },
  Illumine: {
    sword: "バスターソード", tome: "アルスマグナ", staff: "アルカナフレア", scythe: "レクイエムエンド",
    fan: "ムーンライトヴェール", dagger: "アサシンクロウ", whip: "エーテルアイス", chakram: "ミラージュクロウ",
    bell: "ルミナスオーロラ", spear: "アサルトアロー", axe: "モーニングスター", greatsword: "クリムゾンノヴァ",
    gauntlet: "シールドバッシュ", katana: "ブレードダンス", flute: "ノクターン", hammer: "ストレート",
  },
  Mia: {
    bow: "テラメロディ", flute: "ヒールソング", bell: "なげキッス>アンコールキッス", baton: "メガメロディ",
    spear: "ライトニング", dagger: "ハミング", claw: "ハイキック", sword: "サンダービート",
    chakram: "メロディレイ", whip: "ビッグバンライブ", axe: "ボイスバン", greatsword: "ノヴァ・フィナーレ",
    fan: "コズミックライブ", gauntlet: "ギガメロディ", katana: "ギガサンダー", hammer: "テラボイスバン",
    scythe: "ギガライトニング",
  },
  Floriel: {
    staff: "戴け凍て星の花冠", bell: "聖夜の花鐘よ雪天に鳴れ", sword: "霜華よ我が刃となれ", bow: "銀百合よ夜天を貫け",
    flute: "目醒めよ氷棺の花", baton: "雪原の花よ奇跡を灯せ", fan: "蒼き翼よ吹雪を纏え", chakram: "冬虹よ夜空に架かれ",
    spear: "白華よ天を衝け", axe: "六花よ星を連れて降れ", greatsword: "幽幻なる氷華の大輪", gauntlet: "花明かりよ地平を渡れ",
    katana: "花束よ誓いの剣と成れ", hammer: "雪蕾よ静寂を砕け", whip: "花弁よ蒼穹を舞え", scythe: "終わらぬ冬よ万花に還れ",
  },
  Melody: {
    baton: "メロディタクト", flute: "ピアノワルツ", bell: "メロメロハート", stick: "ドリームパワー",
    staff: "キャンディレイン", fan: "リボンウィング", chakram: "マリーランド大玉転がし", spear: "ムーンサルトメロディー",
    dagger: "メロディ苺クッキー", axe: "パウンドメテオ", greatsword: "パウンドメテオ", gauntlet: "マリーランドアーチ",
    sword: "メロディタクトライト", katana: "ピンクバースト", hammer: "メロディキャンディボム", whip: "ぞうさんぴろぴろ鼻",
    scythe: "スウィートパレード",
  },
  Ark: {
    sword: "闇を裂く刃となれ", tome: "白き誓い切なる願い", greatsword: "永劫の贖いを全うせよ", staff: "神光よ汚れを祓え",
    baton: "聖光よ奇跡を灯せ", bell: "聖夜の鐘を鳴響け", bow: "裁きの光よ下れ", chakram: "祈れ輪廻の環よ",
    spear: "星屑の記憶よ甦れ", axe: "永劫の贖いを全うせよ", fan: "天の慈悲を示されよ", gauntlet: "終わりなき祈りよ響け",
    katana: "熾天の剣よ降り立て", flute: "今こそ真なる目醒め", hammer: "世界を揺らせ", whip: "蒼き荊よ咎を穿て",
    scythe: "終焉に救いを与えよ",
  },
  Orihime: {
    bow: "提灯投げ", flute: "織姫のくちづけ", fan: "八鈴天衝", bell: "天河天翔",
    staff: "超狐火・星", tome: "九重神眼", baton: "陽炎", chakram: "火炎車",
    whip: "求愛", katana: "神狐星火", spear: "神光石火", axe: "炸裂気泡陣",
    greatsword: "炸裂気泡陣", gauntlet: "下駄蹴り", sword: "狐火", hammer: "提灯落とし",
    scythe: "煉獄九尾陣",
  },
  MelWhip: {
    whip: "ぴろぴろ舌", baton: "オーロラハック", bell: "コスモフルーツ", staff: "ワンダーブレイズ",
    fan: "ライスシャワー", stick: "ヘビーレイン", chakram: "大玉転がし", flute: "グリーンライト",
    dagger: "パピヨンバースト", spear: "スターボム", axe: "月面水爆", greatsword: "月面水爆",
    gauntlet: "エターナルアーク", sword: "ケーキ入刀", katana: "メテオストーム", hammer: "キャンディボム",
    scythe: "シャドウレギオン",
  },
  Golem: {
    hammer: "フライングプレス", gauntlet: "パンチ", axe: "ハエタタキ>大ハエタタキ", greatsword: "大岩落とし>銀河破壊",
    stick: "大パンチ", spear: "ぐるぐるアタック>超ぐるぐるアタック", chakram: "キック", scythe: "超竜巻アタック",
    bell: "大でこぴん", fan: "竜巻アタック", sword: "チョップ", katana: "大キック",
    flute: "合掌", whip: "隕石落とし",
  },
  Mitarashi: {
    axe: "もっさん>もっさま", hammer: "超モッチ砲", greatsword: "超炎モッチ砲ゴッド", claw: "身勝手のモッチ砲 兆",
    gauntlet: "もっちゃん", spear: "モッチ砲", stick: "超モッチ砲2", sword: "ガッチョ",
    whip: "枝垂れ炎", katana: "身勝手のモッチ砲 極", bell: "大モッチ砲", fan: "ガッチャー",
    flute: "超モッチ砲3", scythe: "超蒼炎モッチ砲",
  },
  Pandora: {
    staff: "セイクリッドレイ", bell: "デュアルキッス", scythe: "ダイスキライライ", tome: "カオスコズミック",
    sword: "ナイトサンダー", bow: "アストラルクロスレイ>カオスメガレイ", whip: "ダークライトニング", greatsword: "エクリプスノヴァ",
    fan: "エクリプスキッス", spear: "アビスレイド", axe: "ツインビッグバン", gauntlet: "セラフキック",
    katana: "アビスサンダー", flute: "ホーリーライトニング", hammer: "デュアルバン",
  },
  Kuromy: {
    scythe: "夢くいウィング", stick: "ドクロボム", whip: "バクパタパタ耳", hammer: "巨大雪だるま転がし",
    dagger: "ナイトメアらっきょうボム", staff: "らっきょう大雨", tome: "ダークパワー", claw: "KUROMI'S5アタック",
    baton: "ブラックノートライト", spear: "クロミーズ5突撃", bell: "黒音符バースト", axe: "恨み帳メテオ",
    greatsword: "恨み帳メテオ", fan: "ダークパワー", gauntlet: "バコ・ベリースプラッシュ", sword: "ダークオーロラ",
    katana: "悪夢フィナーレ", flute: "ナイトメアアーク",
  },
  Spooky: {
    chakram: "カード・クラブ", tome: "Woフォーチュン", scythe: "グランドイリュージョン", staff: "ドクロビーム",
    axe: "大きなおとしもの", hammer: "グリンネーション", dagger: "連続カード", bell: "スリーセブン",
    gauntlet: "大パンチ", spear: "RSF", greatsword: "びっくりドクロ", fan: "ハトのおとしもの",
    sword: "すてきステッキ", katana: "体当たり", flute: "びっくり", whip: "運命のコイン",
  },
  Plant: {
    whip: "超捕食", staff: "フラワービーム", bell: "花粉", stick: "ビンタ",
    flute: "クリスマスツリー", baton: "蒼花爆散", chakram: "種マシンガン", fan: "キンプン",
    spear: "フェイスドリル", dagger: "種ガン", axe: "ドリルコンビネーション", greatsword: "ドリルコンビネーション",
    gauntlet: "雑草魂", sword: "葉っぱブレード", katana: "乱れ咲き", hammer: "コンビネーション",
    scythe: "捕食",
  },
  Iblis: {
    scythe: "終焉に救いを与えよ", tome: "今こそ真なる目醒め", greatsword: "永劫の贖いを全うせよ", staff: "神光よ汚れを祓え",
    whip: "蒼き荊よ咎を穿て", bell: "聖夜の鐘を鳴響け", baton: "終わりなき祈りよ響け", dagger: "闇を裂く刃となれ",
    hammer: "世界を揺らせ", spear: "星屑の記憶よ甦れ", axe: "裁きの光よ下れ", fan: "天の慈悲を示されよ",
    gauntlet: "白き誓い切なる願い", sword: "祈れ輪廻の環よ", katana: "熾天の剣よ降り立て", flute: "聖光よ奇跡を灯せ",
  },
  Undine: {
    staff: "アクアブラスト", whip: "超アクアウィップ", fan: "アクアウェイブ", spear: "ダブルバレッド",
    flute: "ホワイトエレジー", bow: "アイスアロー>クリスタルアロー", tome: "アクアドーム", bell: "アクアキッス",
    axe: "アイスコフィン", greatsword: "オーシャンノヴァ", gauntlet: "ドルフィンブロー", sword: "スプラッシュ",
    katana: "超アイスブレード", hammer: "アクアゲイザー", scythe: "ブラッドミスト",
  },
  Dreamy: {
    claw: "キャットクロウ", staff: "エーテルアイス", bell: "スウィートドリーム", baton: "ドリームダンス",
    fan: "アルスマグナ", flute: "ララバイノクターン", tome: "アルスマグナ", stick: "ストレート",
    dagger: "ミラージュクロウ", whip: "おもちゃの爆弾", spear: "ハートアロー", axe: "クリムゾンノヴァ",
    greatsword: "クリムゾンノヴァ", gauntlet: "ドールバッシュ", sword: "パステルソード", katana: "アルカナフレア",
    hammer: "モーニングスター", scythe: "ドリーミィパレード",
  },
};

// 名前に使うのはこの3つだけ。強化値・受け取った経路・ほかの装備・枠の順を参照しない。
function name(sp, form, tier) {
  const [low, high] = table[sp][form].split('>');
  return tier >= 5 && high ? high : low;
}

// 同じ系統・同じ技ランクの2本が名前を共有する場合は、技の定義も同じものを使う。
function equivalent(sp, form) {
  const source = { greatsword: 'axe', fan: 'tome' }[form];
  return source && table[sp][source] === table[sp][form] ? source : form;
}

function check(Q, roster) {
  const assert = require('node:assert/strict');
  const src = require('node:fs').readFileSync(require.resolve('../../../monster-hero/data/ally-monsters.js'), 'utf8');
  const begin = src.indexOf('const HERO_ATK_NAMES = {'), end = src.indexOf('\n};', begin);
  assert(begin >= 0 && end > begin);
  const hero = require('node:vm').runInNewContext(src.slice(begin, end + 3) + ';HERO_ATK_NAMES', { FLORIEL_OPEN: true });
  const all = require('../../../tools/masmon-battle/load').load().data.ALL_PLAYER_MONSTERS;
  const key = n => n.normalize('NFKC').replace(/[・\s]/gu, '');
  const types = Object.fromEntries(Q.BEAT_QUEST_WEAPON_FORMS.map(w => [w.id, w.type]));
  const gift = Object.entries(Q.BEAT_QUEST_ARM_GIFTS).flatMap(([no, gifts]) =>
    gifts.map(([form]) => ({ uid: 'gift-' + no + '-' + form, form })));
  assert.equal(gift.length, 12);
  const top = Q.beatQuestNormalizeArms({ items: Object.keys(types).map(form =>
    ({ uid: form, form, tier: 99, rarity: 'N', plus: 0, dup: 0 })) }).items;
  assert(top.length === Object.keys(types).length && top.every(x => x.tier === 14));
  const shared = [], counts = Array(5).fill(0), overlap = Array(5).fill(0);
  let total = 0, regular = 0, minimum = 0, tiers = 0, unique = 0;
  assert.deepEqual(Object.keys(table).sort(), Object.keys(roster).filter(s => !roster[s].trial).sort());
  for (const [sp, entries] of Object.entries(table)) {
    const forms = Object.keys(entries), own = roster[sp].techs.map(t => key(t.name));
    const pool = new Set([...hero[sp], ...all[sp].unique.names].filter(n => !own.includes(key(n))));
    const can = new Set(Q.BEAT_QUEST_ARM_CAN[sp]);
    regular += can.size;
    for (const w of gift) {
      assert(Q.beatQuestArmCanUse(sp, w));
      can.add(w.form);
    }
    assert.deepEqual(forms.slice().sort(), [...can].sort(), sp);
    total += forms.length;
    const lack = Math.max(0, forms.length - new Set([...pool].map(key)).size);
    minimum += lack;
    const seen = new Map(), options = [];
    let doubles = 0;
    for (const form of forms) {
      const tags = entries[form].split('>');
      assert(tags.length <= 2 && new Set(tags).size === tags.length);
      const source = equivalent(sp, form);
      for (const n of tags) {
        assert(pool.has(n) && !own.includes(key(n)), sp + ' ' + form + ' ' + n);
        if (seen.has(key(n))) {
          const other = seen.get(key(n));
          assert.equal(entries[other], entries[form]);
          assert(types[form] && types[form] === types[other]);
          assert.equal(source, equivalent(sp, other));
          shared.push({ sp, name: n, forms: [other, form], source });
          doubles++;
        }
        seen.set(key(n), form);
      }
      for (let tier = 1; tier <= 14; tier++) {
        const n = name(sp, form, tier);
        assert.equal(n, tier < 5 ? tags[0] : tags.at(-1));
        const w = { uid: 'test', form, tier, rarity: 'N', plus: 0, dup: 0 };
        const current = Q.beatQuestArmTech(w, sp);
        const planned = Q.beatQuestArmTech({ ...w, form: source }, sp);
        assert.equal(planned.rank, current.rank);
        assert(planned.rank <= 3);
        tiers++;
      }
      options.push(tags.map(key));
    }
    assert.equal(doubles, lack, sp);
    unique += seen.size;
    // 名前が変わる区切りだけを区別し、混在した装備ランクでも0〜4本の全組を数える。
    function visit(start, chosen) {
      counts[chosen.length]++;
      if (new Set(chosen).size !== chosen.length) overlap[chosen.length]++;
      if (chosen.length === 4) return;
      for (let i = start; i < options.length; i++)
        for (const n of options[i]) visit(i + 1, [...chosen, n]);
    }
    visit(0, []);
  }
  assert.equal(regular, 263);
  assert.equal(total, 454);
  assert.equal(shared.length, minimum);
  assert.equal(minimum, 15);
  assert.equal(tiers, 6356);
  // 同じ装備ランク・育ちで威力、消費、効果、持続、技ランクまで共通の定義になること。
  for (const { sp, forms } of shared) {
    for (let tier = 1; tier <= 14; tier++) for (const rarity of ['N','U','R','L']) {
      for (const plus of [0, Q.beatQuestWeaponPlusMax(tier)]) for (const dup of [0, 6]) {
        const [a,b] = forms.map(f => {
          const w = { uid: 'test', form: equivalent(sp, f), tier, rarity, plus, dup };
          return { ...Q.beatQuestArmTech(w, sp), name: name(sp, f, tier) };
        });
        assert.deepEqual(a, b);
      }
    }
  }
  return { regular, extra: total - regular, total, tiers, minimum, unique, counts, overlap, shared };
}
module.exports = { name, equivalent, check, forms: sp => Object.keys(table[sp]) };

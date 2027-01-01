// ビートクエスト: もともとの技の名前 → もともとの技ランク(1〜5)。社長 r1226-785
//   正本は monster-hero/data/assistant-masmon-techs.js の rank。その表に無い技(バトルの技の並び)は、下の ADD に、決めたわけの順で書く
//   rankOf(種族) → Map(技の名前 → ランク)。5 は技ランク5のために取っておく名前(技の表の1〜4には入れない)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..'), read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// 決め方: ①書き方ちがい・着せかえの技は、元の技と同じ ②「大・超」が付く技は、付かない技より下にしない ③残りは並びの前後の技の間。
//   目安 通常の技9つ … 1〜3つめ=1・4〜6つめ=2・7〜8つめ=3・9つめ=4 / 固有技9段 … 1〜2段め=2・3〜4段め=3・5〜6段め=4・7〜9段め=5(全部の技が正本にある8体の並びから)
const ADD = Object.fromEntries(Object.entries({
  Mocchi: '桜吹雪2 もっさん3 枝垂れ桜4 超モッチ砲2=5 超モッチ砲3=5 超モッチ砲ゴッド5 超モッチ砲ブルー5 身勝手のモッチ砲_兆5 身勝手のモッチ砲_極5',
  Tiger: 'たいあたり1 突進1 つながるワンツー2 無制限バースト3 炎撃3 かがやきいき5 氷雷突殺5',
  Suezo: 'なめキッス3 タンはき3 超食う5 超歌う5 瞬間移動熱視線5',
  Mitarashi: '火の粉吹雪2 もっさん3 枝垂れ炎4 超モッチ砲2=5 超モッチ砲3=5 超炎モッチ砲ゴッド5 超蒼炎モッチ砲5 身勝手のモッチ砲_兆5 身勝手のモッチ砲_極5',
  Ham: 'ワンツー1 大放屁3 フラフラダンス4 超放屁4 超暗けい5 デンプシーロール5 マジワンツー5',
  Golem: 'パンチ1 チョップ2 ハエタタキ3 大パンチ3 大岩落とし4 隕石落とし4 超竜巻アタック5 超ぐるぐるアタック5 銀河破壊5',
  Pixie: 'ディープキッス4 コズミッグバン5 テラレイ5 テラバン5 ドラゴ・ノヴァ5',
  Mia: 'ハミング1 メロディレイ1 サンダービート1 ヒールソング3 メガメロディ2 アンコールキッス4 ボイスバン3 ギガメロディ4 ビッグバンライブ4 コズミックライブ5 テラメロディ5 テラボイスバン5 ノヴァ・フィナーレ5',
  Monol: '針ぶっ刺し2 針かみつき2 2連アタック2 超たおれこみ4 超針ぶっ刺し3 3連アタック4 サケビ声2 怪光線3 超おんぱ3 ファームアルファ4 フォームガンマ5',
  Oboro: 'ビンタ1 雑草魂4 フェイスドリル4 超捕食5 ドリルコンビネーション5 花粉2 キンプン2 クリスマスツリー5',
  Plant: 'ビンタ1 雑草魂4 フェイスドリル4 超捕食5 ドリルコンビネーション5 花粉2 キンプン2 クリスマスツリー5',
  Zan: 'サマーソルト1 ダブルショット3 トリプルサマー3 アサルトダンス4 リバースレイド2 ソニックレイヴ2 アサルトライジング5 ブラッディクロス5',
  Ark: '闇を裂く刃となれ1 星屑の記憶よ甦れ1 終わりなき祈りよ響け2 聖夜の鐘を鳴響け3 天の慈悲を示されよ5 永劫の贖いを全うせよ5',
  Iblis: '闇を裂く刃となれ1 星屑の記憶よ甦れ1 終わりなき祈りよ響け2 聖夜の鐘を鳴響け3 天の慈悲を示されよ5 永劫の贖いを全うせよ5',
  Floriel: '花弁よ蒼穹を舞え4',
  Snegurochka: '超アイスブレード2 超アクアウィップ2',
  Undine: '超アイスブレード2 超アクアウィップ2 アクアゲイザー4 オーシャンノヴァ5',
  Yaobikuni: '超アイスブレード2 超アクアウィップ2 アクアゲイザー4 オーシャンノヴァ5',
  Illumine: 'ムーンライトヴェール5 ルミナスオーロラ5',
  Dreamy: 'ドールバッシュ2 キャットクロウ3 ハートアロー3 ドリームダンス4 パステルソード4 ララバイノクターン4 スウィートドリーム5 ドリーミィパレード5',
  Orihime: '織姫のくちづけ3 神狐星火4 八鈴天衝5',
  Ghost: 'グランドイリュージョン5',
  Spooky: 'グランドイリュージョン5',
}).map(([s, l]) => [s, l.split(' ').map((x) => [x.slice(0, -1).replace(/=$/, '').replace(/_/g, ' '), Number(x.slice(-1))])]));
let base = null;
const rankOf = (sp) => {
  if (!base) {
    const at = (s, a, b) => s.slice(s.indexOf(a), s.indexOf(b, s.indexOf(a)) + b.length);
    const T = Function(`${read('monster-hero/data/assistant-masmon-techs.js')};return ASSISTANT_MASMON_TECHS`)().species;
    const H = Function('FLORIEL_OPEN', `${at(read('monster-hero/data/ally-monsters.js'), 'const HERO_ATK_NAMES = {', '\n};')};return HERO_ATK_NAMES`)(true);
    const FM = Function(`${at(read('monster-hero/src/parts/39-beat-quest-turn.jsx'), 'const BEAT_QUEST_FLORIEL_SELF_MOTION', '});')};return BEAT_QUEST_FLORIEL_SELF_MOTION`)();
    base = { T, H, FM, N: require('../masmon-battle/load').load().data.ALL_PLAYER_MONSTERS };
  }
  const v = base.T[sp], list = Array.isArray(v) ? v : v.techs || v.list || Object.values(v), n = base.H[sp].map((x) => x.name || x), u = base.N[sp].unique.names;
  const m = new Map(list.map((t) => { const f = sp === 'Floriel' && base.FM[t.id]; return [f ? (f[0] === 'n' ? n : u)[f[1] - 1] : t.name, t.rank]; }));
  for (const [x, r] of ADD[sp] || []) { if (m.has(x)) throw new Error(`${sp} ${x} は正本にある`); m.set(x, r); }
  for (const x of [...n, ...u]) if (!m.has(x)) throw new Error(`${sp} ${x} のランクが無い`);
  return m;
};
module.exports = { rankOf, ADD };

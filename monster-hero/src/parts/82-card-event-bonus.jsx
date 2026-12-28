// ===== MFバトルカード: イベント期間のごほうびの倍(クリスマスイベント 2026・台帳 r1119-172 追記(期間中のボーナス)・追跡 r1125-044) =====
// 期間中は、対戦のごほうび(ビートP・カードランクの経験値・クイック周回)が 1.5倍。
//   掛ける所: 助手と対戦(手・オート)・みんなのデッキとの対戦・マルチ対戦。掛けない所: その日はじめての勝ちの上乗せ・杯と大会の賞品・レイドのボスとの1戦
//   重ね方(社長 2026-11-25「A 掛け算」): カード部屋の助手と対戦(×1.375)・マルチ対戦(×2)とは掛け算で重ねる(部屋の助手 ≒2.06倍・マルチ 3倍)
// ★期間は見るたびに時刻で決める(保存しない)。対戦の倍は、助手と対戦・みんなのデッキは始めた時点、マルチは終わった時点で決める
const CARD_EVENT_BONUS = Object.freeze({
  id: 'xmas_2026',
  name: 'クリスマスイベント',
  startAt: '2026-11-28T10:00:00+09:00',
  endAt: '2026-12-31T04:00:00+09:00',
  mult: 1.5,
  label: '1.5倍',
});
// デバッグで期間の前に見るための印(デバッグの画面だけが立てる。保存しない)
let cardEventBonusForce = false;
const cardEventBonusOn = (nowMs = Date.now()) => {
  if (cardEventBonusForce === true) return true;
  const t = Number(nowMs);
  if (!Number.isFinite(t)) return false;
  return t >= Date.parse(CARD_EVENT_BONUS.startAt) && t < Date.parse(CARD_EVENT_BONUS.endAt);
};
// いまの倍(期間外は 1)
const cardEventBonusMult = (nowMs = Date.now()) => (cardEventBonusOn(nowMs) ? CARD_EVENT_BONUS.mult : newyearRateAt('card', nowMs));
// 結果の画面に出すイベントの名前(お正月のおみくじは 17-newyear-omikuji-core.jsx)。終わった直後の試合の結果でも前のイベントの名前にならないよう、始まりの時刻で分ける
const cardEventBonusName = (nowMs = Date.now()) => (cardEventBonusOn(nowMs) || nowMs < Date.parse(NEWYEAR_2027.startAt) ? CARD_EVENT_BONUS.name : NEWYEAR_2027.name);
// 数に倍を掛ける(0 は 0 のまま・四捨五入。82 の cardLifeUpApply と同じ丸め)
const cardEventBonusApply = (n, ev = 1) => {
  const v = Number.isFinite(n) ? n : 0;
  return Number.isFinite(ev) && ev > 1 && v > 0 ? Math.round(v * ev) : v;
};

// ===== クリスマスイベントの期間中のボーナスの表(2026-12-19 社長「こんなことも答えられないのなめてる」) =====
// ヘルプの表(helpDataRows 'xmasEventBonuses')と、助手のおしゃべりの知識(tools/build-assistant-chat-digest.js)の両方がこの行を使う。
// 数字は書き写さず、それぞれの遊びの定数(RAID_XMAS_EVENT・RHYTHM_EVENT_POINT_CAMPAIGNS の xmas_2026・CARD_EVENT_BONUS・XMAS_BATTLE_BONUS_RATE)から作る。
// 終わりは 4:00 ちょうどなので、画面と同じく1分前の 3:59 と書く。ブラウザなしでも動くよう、ほかの画面の関数には頼らない
const EVENT_BONUS_WEEK = ['日', '月', '火', '水', '木', '金', '土'];
const eventBonusTimeLabel = (iso, minusMin = 0) => {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '';
  const d = new Date(ms - minusMin * 60000 + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${EVENT_BONUS_WEEK[d.getUTCDay()]}) ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const eventBonusPeriodLabel = (startAt, endAt) => `${eventBonusTimeLabel(startAt)} 〜 ${eventBonusTimeLabel(endAt, 1)}`;
const xmasEventBonusHelpRows = () => {
  const ev = typeof RAID_XMAS_EVENT !== 'undefined' ? RAID_XMAS_EVENT : null;
  if (!ev) return [];
  const rows = [['期間', `${new Date(Date.parse(ev.startAt) + 9 * 3600000).getUTCFullYear()}/${eventBonusPeriodLabel(ev.startAt, ev.endAt)}`]];
  const camps = typeof RHYTHM_EVENT_POINT_CAMPAIGNS !== 'undefined' && Array.isArray(RHYTHM_EVENT_POINT_CAMPAIGNS) ? RHYTHM_EVENT_POINT_CAMPAIGNS : [];
  const trip = typeof expeditionOn === 'function' ? expeditionOn() : typeof EXPEDITION_RELEASE !== 'undefined' && EXPEDITION_RELEASE === true; // 遠征が入の間は「クイック周回」と書かない(道具からは公開の印だけを見る)
  const beat = camps.find(c => c && c.id === 'xmas_2026');
  if (beat && Number(beat.boost) > 0) {
    const loop = Number(beat.loopBoost) > 0 ? Number(beat.loopBoost) : null;
    rows.push(['モンヒロビート', `ビートP${loop === Number(beat.boost) ? (trip ? 'と、曲で遠征にたまる周' : 'とクイック周回の周回数') : ''}が${beat.boost}倍(${eventBonusPeriodLabel(beat.startAt, beat.endAt)})`]);
  }
  if (typeof CARD_EVENT_BONUS !== 'undefined' && CARD_EVENT_BONUS && Number(CARD_EVENT_BONUS.mult) > 1) {
    rows.push(['MFバトルカード', `対戦のビートP・カードランクの経験値・${trip ? '遠征にたまる周' : 'クイック周回'}が${CARD_EVENT_BONUS.mult}倍(期間中)`]);
  }
  if (typeof XMAS_BATTLE_BONUS_RATE !== 'undefined' && Number(XMAS_BATTLE_BONUS_RATE) > 1) {
    rows.push(['モンヒロバトル', `経験値とダイヤが${XMAS_BATTLE_BONUS_RATE}倍(期間中)`]);
  }
  rows.push(['見られる場所', 'HOMEの「聖夜の名探偵」の「ボーナス」タブと、ヘルプのクリスマスイベントの頁']);
  return rows;
};
// ===== クリスマスイベントのボーナスの表ここまで =====

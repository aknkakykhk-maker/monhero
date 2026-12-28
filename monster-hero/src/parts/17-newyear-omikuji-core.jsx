// ===== お正月イベント 2027: おみくじの運勢とバフ(2026-12-28・計算と保存。画面は 82-newyear-omikuji.jsx) =====
// 1/1 0:00〜1/8 3:59(日本時間)。期間中に1回だけおみくじを引き、出た運勢の強さで6つのバフが期間の終わりまで付く。
//   どの運勢でも6つ全部付く。真ん中の小吉がクリスマスと同じ強さ(ビートP5倍・カード1.5倍・バトル1.5倍)。
//   倍がかかるのは受け取る数だけ。スコア・ランキングの点と送信・自己ベストには触らない
// ★期間は見るたびに時刻で決める(読み込みの時に決めない)。始まりと終わりはタイトルとホームのお正月の絵(NEWYEAR_ART_FROM・UNTIL)と同じ
// ★運勢を引いていない人は、どの倍も 1(ふだんと同じ)
const NEWYEAR_2027 = Object.freeze({
  id: 'newyear_2027', name: 'お正月イベント',
  startAt: '2027-01-01T00:00:00+09:00', endAt: '2027-01-08T04:00:00+09:00', displayEndAt: '2027-01-08T03:59:00+09:00', endLabel: '1/8(金) 3:59',
});
const NEWYEAR_STORY_ID = 'newyear_2027'; // お話(data/assistants.js の EVENT_REPLAYS)の id
// 弱い順。weight … 出やすさ(合計100)。beat … ビートPと曲で遠征にたまる周 / card … カードのごほうび / battle … バトルの経験値とダイヤ /
//   bond … 助手との仲良し度 / peer … 助手どうしの友情 / cut … ミッションの回数が少なくなる割合(%) / prize … ミッションのごほうび(%)
const NEWYEAR_FORTUNES = Object.freeze([
  { id: 'daikyo',   name: '大凶', weight: 6,  beat: 4,   card: 1.35, battle: 1.35, bond: 1.5,  peer: 1.5,  cut: 10, prize: 110 },
  { id: 'kyo',      name: '凶',   weight: 11, beat: 4.3, card: 1.4,  battle: 1.4,  bond: 1.6,  peer: 1.6,  cut: 13, prize: 113 },
  { id: 'suekichi', name: '末吉', weight: 18, beat: 4.7, card: 1.45, battle: 1.45, bond: 1.7,  peer: 1.7,  cut: 17, prize: 117 },
  { id: 'shokichi', name: '小吉', weight: 30, beat: 5,   card: 1.5,  battle: 1.5,  bond: 1.75, peer: 1.75, cut: 20, prize: 120 },
  { id: 'chukichi', name: '中吉', weight: 18, beat: 5.3, card: 1.55, battle: 1.55, bond: 1.8,  peer: 1.8,  cut: 23, prize: 123 },
  { id: 'kichi',    name: '吉',   weight: 11, beat: 5.7, card: 1.6,  battle: 1.6,  bond: 1.9,  peer: 1.9,  cut: 27, prize: 127 },
  { id: 'daikichi', name: '大吉', weight: 6,  beat: 6,   card: 1.65, battle: 1.65, bond: 2,    peer: 2,    cut: 30, prize: 130 },
].map(f => Object.freeze(f)));
const NEWYEAR_FORTUNE_DEFAULT = 'shokichi'; // 保存はあるのに運勢が読めない時に使う
const newyearFortuneOf = (id) => NEWYEAR_FORTUNES.find(f => f.id === id) || null;
const newyearOpenAt = (nowMs = Date.now()) => { const t = Number(nowMs); return Number.isFinite(t) && t >= Date.parse(NEWYEAR_2027.startAt) && t < Date.parse(NEWYEAR_2027.endAt); };
// 0〜1 の数から運勢を決める(選択肢は結果に関係しない)
const newyearRoll = (rand = Math.random()) => {
  const total = NEWYEAR_FORTUNES.reduce((s, f) => s + f.weight, 0);
  let left = Math.min(Math.max(Number(rand) || 0, 0), 0.999999999) * total;
  for (const f of NEWYEAR_FORTUNES) { if (left < f.weight) return f.id; left -= f.weight; }
  return NEWYEAR_FORTUNES[NEWYEAR_FORTUNES.length - 1].id;
};

// 紙の番号。運勢ごとに3枚(大吉 1・8・15 … 大凶 7・14・21)。文は data/assistants.js の NEWYEAR_2027_PAPERS
const newyearPaperNos = (id) => { const n = NEWYEAR_FORTUNES.length - NEWYEAR_FORTUNES.findIndex(f => f.id === id); return [n, n + 7, n + 14]; };
const newyearRollNo = (id, rand = Math.random()) => newyearPaperNos(id)[Math.min(2, Math.floor(Math.max(Number(rand) || 0, 0) * 3))]; // 3枚とも同じ割合
// 番号が無い・その運勢の番号でない時は、その運勢の1番目
const newyearPaperNoOf = (id, no) => (newyearPaperNos(id).includes(no) ? no : newyearPaperNos(id)[0]);

// ---- 保存(新しいキー1つ。1度書いたら書き直さない) ----
// { fortune: 運勢の id, no: 紙の番号, at: 引いた時刻(ミリ秒), sent: 引く前に受け取り終えていたミッション(「種別:期間:id」) }
//   値はあるのに運勢が読めない時は、小吉として扱う(書き直さない・引き直しにもしない)
const NEWYEAR_SAVE_KEY = 'mh_newyear_2027_v1';
let newyearSaved = null;      // 引いた結果。まだ引いていなければ null
let newyearLoaded = false;    // 保存を読み終えたか(読むまでは、引く画面を出さない)
const newyearListeners = new Set();
const newyearChanged = () => newyearListeners.forEach(fn => { try { fn(); } catch (_) {} });
const normalizeNewyearSave = (v) => {
  if (v === null || v === undefined) return null;
  const o = typeof v === 'object' && !Array.isArray(v) ? v : {};
  const fortune = newyearFortuneOf(o.fortune) ? o.fortune : NEWYEAR_FORTUNE_DEFAULT;
  return {
    fortune, no: newyearPaperNoOf(fortune, o.no),
    known: fortune === o.fortune && o.known !== false, // 運勢が読めたか(保存には書かない)。読めなかった人には、お話の読み直しで紙を出さない
    at: Number.isFinite(Number(o.at)) ? Number(o.at) : 0,
    sent: Array.isArray(o.sent) ? o.sent.filter(s => typeof s === 'string') : [],
  };
};
// 端末に字があるのに読めない(JSON が壊れている)かどうかも見て読む。戻り値 { ok, value }。ok:false は「読めなかった」(引かせない)
const newyearReadSave = async () => {
  try {
    const value = await storeGet(NEWYEAR_SAVE_KEY, null, false, true); // 4つ目 true … 読めない時は投げる・何も書かない
    return { ok: true, value: normalizeNewyearSave(value) };
  } catch (e) {
    // 中身が壊れている … 引いた事があるので小吉として扱う。保存の場所そのものが開かない … 読めなかった
    return e instanceof SyntaxError ? { ok: true, value: normalizeNewyearSave({}) } : { ok: false, value: null };
  }
};
const setNewyearSaved = (value) => { newyearSaved = normalizeNewyearSave(value); newyearLoaded = true; newyearChanged(); return newyearSaved; };
const loadNewyearSave = async () => { const r = await newyearReadSave(); if (r.ok) setNewyearSaved(r.value); return r.ok; };
// 引く。見せる前に保存し、書けたかを読み直して確かめる。もう引いてあれば、その結果を返す(引き直さない)
//   戻り値 { ok, save, already }。ok:false の時は何も変わっていない(もう一度押せる)
let newyearDrawing = null;
const drawNewyearFortune = ({ sent = [], now = Date.now(), rand = Math.random(), randNo = Math.random() } = {}) => {
  if (newyearDrawing) return newyearDrawing;
  newyearDrawing = (async () => {
    const before = await newyearReadSave();
    if (!before.ok) return { ok: false, save: null };
    if (before.value) return { ok: true, already: true, save: setNewyearSaved(before.value) };
    if (!newyearOpenAt(now) || isStorageWriteBlocked()) return { ok: false, save: null };
    const fortune = newyearRoll(rand), next = { fortune, no: newyearRollNo(fortune, randNo), at: Number(now), sent: sent.filter(s => typeof s === 'string') };
    if ((await storeSet(NEWYEAR_SAVE_KEY, next, false)) === false) return { ok: false, save: null };
    const after = await newyearReadSave();
    if (!after.ok || !after.value || after.value.fortune !== next.fortune || after.value.no !== next.no) return { ok: false, save: null };
    return { ok: true, already: false, save: setNewyearSaved(after.value) };
  })().catch(() => ({ ok: false, save: null })).finally(() => { newyearDrawing = null; });
  return newyearDrawing;
};
const useNewyear = () => {
  const [, tick] = React.useState(0);
  React.useEffect(() => { const fn = () => tick(n => n + 1); newyearListeners.add(fn); return () => { newyearListeners.delete(fn); }; }, []);
  return { loaded: newyearLoaded, save: newyearSaved };
};

// ---- いまの倍(期間の外・引いていない時は 1) ----
const newyearFortuneAt = (nowMs = Date.now()) => (newyearSaved && newyearOpenAt(nowMs) ? newyearFortuneOf(newyearSaved.fortune) : null);
const newyearRateAt = (kind, nowMs = Date.now()) => { const f = newyearFortuneAt(nowMs); const v = f ? Number(f[kind]) : 1; return Number.isFinite(v) && v > 1 ? v : 1; };
// 「仲良し度 +40」のように画面に出す量。本当に増える量(1回の量 × 運勢)とそろえる。kind … 'bond'(仲良し度)/ 'peer'(友情)
const newyearShownGain = (n, kind = 'bond') => (Number.isFinite(n) ? Math.round(n * newyearRateAt(kind)) : n);
// モンヒロビート: 今あるキャンペーンと同じ形で返す(data/rhythm-event.js の rhythmEventPointCampaignAt が、ほかのキャンペーンが無い時に使う)
//   loopScale は、曲1曲で遠征にたまる周の倍(ふだん2倍 × 運勢)
const newyearBeatCampaignAt = (nowMs = Date.now()) => {
  const f = newyearFortuneAt(nowMs);
  return f ? Object.freeze({ id: NEWYEAR_2027.id, name: NEWYEAR_2027.name, startAt: NEWYEAR_2027.startAt, endAt: NEWYEAR_2027.endAt, displayEndAt: NEWYEAR_2027.displayEndAt,
    boost: f.beat, loopScale: Math.round(f.beat * 20) / 10, loopBoost: f.beat }) : null;
};

// ---- ミッションの緩和 ----
//   デイリー・ウィークリー … 必要な回数が減り、ごほうびが増える。マンスリー … ごほうびだけ増える(回数は変えない)
//   ★週のとちゅう(1/8 金曜)でイベントが終わっても、その週は最後まで緩和したまま。終わった物が「まだ」に戻らず、目標も途中で増えない
//   ★1回・2回で終わる物の回数はそのまま。3回以上の物は、どの運勢でも必ず1回は減る。ごほうびは四捨五入(1個の物は1個のまま)
//   ★受け取りの印(sentDaily など)とギフトの id は今までのまま。同じミッションを2度は受け取れない
const newyearMissionActive = (type, nowMs) => {
  if (!newyearSaved) return null;
  const t = Number(nowMs), end = Date.parse(NEWYEAR_2027.endAt);
  if (!Number.isFinite(t) || t < Date.parse(NEWYEAR_2027.startAt)) return null;
  if (t >= end && !(type === 'weekly' && missionWeeklyPeriod(t) === missionWeeklyPeriod(end - 1))) return null;
  return newyearFortuneOf(newyearSaved.fortune);
};
const newyearMissionTarget = (n, cut) => (Number.isInteger(n) && n >= 3 ? n - Math.max(1, Math.floor(n * cut / 100)) : n);
const newyearSwapNumber = (text, from, to) => String(text).replace(new RegExp(`(^|[^\\d])${from}(?!\\d)`), (_, head) => `${head}${to}`);
const newyearMissionDefs = (type, list, nowMs = Date.now()) => {
  const f = newyearMissionActive(type, nowMs);
  if (!f) return list;
  const period = missionPeriodOf(type, nowMs);
  return list.map(m => {
    if (newyearSaved.sent.includes(`${type}:${period}:${m.id}`)) return m; // 引く前に受け取った物は、受け取った時の見え方のまま
    const out = { ...m, newyear: { prize: f.prize }, rewards: m.rewards.map(r => ({ ...r, amount: Number.isFinite(r.amount) ? Math.round(r.amount * f.prize / 100) : r.amount })) };
    if (type === 'monthly' || m.complete || m.key === 'extremeOrQuick') return out;
    const target = newyearMissionTarget(m.target, f.cut);
    // 説明の文の数字も、新しい回数にそろえる。「または◯◯」より後ろは別の道(alt)の回数
    const cut = String(m.condition).indexOf('または');
    let head = cut < 0 ? m.condition : m.condition.slice(0, cut), tail = cut < 0 ? '' : m.condition.slice(cut);
    if (target !== m.target) {
      const next = newyearSwapNumber(head, m.target, target);
      if (next === head) out.name = newyearSwapNumber(m.name, m.target, target);
      head = next; out.target = target; out.newyear.from = m.target;
    }
    if (m.alt) {
      const alt = newyearMissionTarget(m.alt.target, f.cut);
      if (alt !== m.alt.target) { tail = newyearSwapNumber(tail, m.alt.target, alt); out.alt = { ...m.alt, target: alt }; }
    }
    out.condition = head + tail;
    return out;
  });
};
// ミッションの札に出す小さな印。回数が減った物は「目標5→4」の形で、ごほうびだけの物は倍を書く
//   left … 終わるまでの残り(0 以下なら書かない)
const newyearMissionNote = (m, left = 0) => (m && m.newyear ? `お正月: ${m.newyear.from ? `目標${m.newyear.from}→${m.target}・` : ''}ごほうび${m.newyear.prize / 100}倍${left > 0 ? `・あと${left}` : ''}` : '');
// 引く時に、もう受け取り終えていたミッションの印(mh_missions を読むだけ)
const newyearSentMissions = (state) => [['daily', state.sentDaily, state.dailyPeriod], ['weekly', state.sentWeekly, state.weeklyPeriod], ['monthly', state.sentMonthly, state.monthlyPeriod]]
  .flatMap(([type, ids, period]) => (Array.isArray(ids) ? ids : []).map(id => `${type}:${period}:${id}`));
// ---- フレンドに見せる運勢(2026-12-28 社長 r1226-382「引いたおみくじは期間中フレンドから見れるようにしといて」) ----
// いつものプロフィールの送信の records に ny: ['2027', 運勢の id] を1つ足すだけ(34-friends-api.jsx)。倍率・時刻・ほかの記録は送らない。ランキングには送らない
//   送るのは「いまの状態をフレンドに見せる」が入の人・期間中・引いた人だけ。切にすると、次の送信で前の分も消える
const NEWYEAR_FRIEND_TAG = '2027';
const newyearFriendSend = (show, nowMs = Date.now()) => { const f = show ? newyearFortuneAt(nowMs) : null; return f ? [NEWYEAR_FRIEND_TAG, f.id] : null; };
// 受け取った物は、期間の印と7種類のどれかが合う時だけ運勢の id にする。ほかは空(古い版の人・見せない人・まだ引いていない人は区別できないので、画面には何も出さない)
const newyearFriendRead = (raw) => (Array.isArray(raw) && raw.length === 2 && raw[0] === NEWYEAR_FRIEND_TAG && typeof raw[1] === 'string' && newyearFortuneOf(raw[1]) ? raw[1] : '');
// 画面に出す運勢(期間中だけ)。records … friendsNormalizeRecords を通した物
const newyearFriendFortune = (records, nowMs = Date.now()) => (records && records.ny && newyearOpenAt(nowMs) ? newyearFortuneOf(records.ny) : null);
// バフの表(運勢の画面・ヘルプ・助手のおしゃべりが同じ行を使う)。[名前, 強さ, 説明]
const newyearBuffRows = (f) => [
  ['モンヒロビート', `${f.beat}倍`, 'ビートPと、曲で遠征にたまる周'],
  ['MFバトルカード', `${f.card}倍`, '対戦のビートP・カードランクの経験値・遠征にたまる周'],
  ['モンヒロバトル', `${f.battle}倍`, '経験値とダイヤ'],
  ['助手の仲良し度', `${f.bond}倍`, '1回の量と1日の上限'],
  ['助手どうしの友情', `${f.peer}倍`, '1回の量と1日の上限'],
  ['ミッション', `回数 約${f.cut}%減`, `ごほうび ${f.prize / 100}倍`],
];
// ===== お正月イベントの計算ここまで =====

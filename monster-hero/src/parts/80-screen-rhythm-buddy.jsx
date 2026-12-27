// ===== マスモンのモンヒロビート側(マルチに呼ぶ・ビートLvで育つ)の保存と画面 =====
// 仕様の正本: docs/spec/RHYTHM_BUDDY.md。計算は 33-rhythm-buddy.jsx(純粋)、部屋の中の動きは 77-screen-rhythm-multi.jsx。
// 画面に出す名前は「マスモン一覧(モンヒロビート)」「マスモンを呼ぶ」「ビートLv」「セッション券」(2026-10-07・ユーザー指示。
// 「相棒」という呼び名は使わない)。コードの名前(rhythmBuddy…)は作りはじめのまま。
// 保存は新しいキー RHYTHM_BUDDY_KEY だけ。マスモン本体の保存には触れない。セッション券の枚数は本体(60-app)が持ち、props で受け取る

// ---- 保存の窓口の作り(マスモンの RHYTHM_BUDDY_STORE・助手の RHYTHM_ASSIST_SESSION_STORE が使う) ----
// 読み書きは1本の列に並べ、同時に書いて片方が消えることを防ぐ。読むときは必ず正規化する
// 呼んだ1回を払う・返すときの保存。entries を全部書けたら true、1つでも書けなければ全部を前の値へ戻して 'save'
const rhythmBuddySaveTogether = async (entries) => ((await saveStoredValuesOrRollback(entries, storeGet, msxSetOrThrow)) ? true : 'save');
const rhythmBuddyMakeStore = (storeKey, normalize) => {
  let state = normalize(null);
  let kept = null; // 最後に読んだ・書いた中身。save が書けなかったとき、ここへ戻す
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (_) { /* 画面側の失敗で保存を止めない */ } });
  const read = async () => {
    try { kept = await storeGet(storeKey, null); state = normalize(kept); } catch (_) { /* 読めなければ既定値のまま */ }
    loaded = true;
  };
  const api = {
    get: () => state,
    load() {
      chain = chain.then(async () => {
        await read();
        emit();
      });
      return chain;
    },
    // fn(いまの状態) → 次の状態。null を返したら何もしない。戻り値の Promise は保存まで待つ(結果は fn の戻り値)
    update(fn) {
      let out = null;
      chain = chain.then(async () => {
        if (!loaded) await read();
        const next = fn(state);
        if (!next) return;
        out = normalize(next);
        state = out; kept = out;
        try { await storeSet(storeKey, state); } catch (_) { /* 保存できなくても遊びは続ける */ }
        emit();
      });
      return chain.then(() => out);
    },
    // 払う・返すとき用の update。端末に書けたときだけ状態を進める(書けなければ前のまま)。
    //   saver(entries) … 券も一緒に動くとき、60-app.jsx の consumeBuddyTicket・refundBuddyTicket へ渡して、控えと券をひとまとまりで書く
    //   戻り値: true / false(fn が null を返した・券が無い)/ 'save'(書けなかった)
    save(fn, saver = rhythmBuddySaveTogether) {
      let out = false;
      chain = chain.then(async () => {
        if (!loaded) await read();
        const next = fn(state);
        if (!next) return;
        const after = normalize(next);
        try { out = await saver([{ key: storeKey, before: kept, next: after }]); } catch (_) { out = 'save'; }
        if (out !== true) return;
        state = after; kept = after;
        emit();
      });
      return chain.then(() => out);
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
};

// マスモンの保存の窓口
const RHYTHM_BUDDY_STORE = rhythmBuddyMakeStore(RHYTHM_BUDDY_KEY, rhythmBuddyNormalize);

// ---- 呼んだ1回ごとの控え(2026-10-09・ユーザー指示「1曲も始まらなければ返す」。計算は 33-rhythm-buddy.jsx) ----
// いまの起動の印。アプリを閉じて残った控え(ほかの起動のもの)と、いま部屋にいる子の控えを見分ける
const RHYTHM_BUDDY_LOAD_ID = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const rhythmBuddyCallId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
// 返したときの一言。部屋を出てモードえらびへ戻った画面でも出るよう、画面の外に数秒だけ持つ(保存しない)。続けて返したぶんは足して出す
const RHYTHM_BUDDY_REFUND_NOTE = (() => {
  let note = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => { try { fn(note); } catch (_) { /* 画面側の失敗は無視 */ } });
  return {
    get: () => (note && Date.now() < note.until ? note : null),
    add(paid, n = 1) {
      if (paid !== 'free' && paid !== 'ticket') return;
      const live = note && Date.now() < note.until ? note : { free: 0, tickets: 0 };
      note = { free: live.free + (paid === 'free' ? n : 0), tickets: live.tickets + (paid === 'ticket' ? n : 0), until: Date.now() + 6000 };
      emit();
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
// 使ったときの一言「セッション券を1枚使いました(残り2枚)」。残りの枚数は画面が今の持ち物から出す。まとめて呼んだぶんは足して1行に(保存しない)
const RHYTHM_BUDDY_USED_NOTE = (() => {
  let note = null;
  const listeners = new Set();
  const live = () => (note && Date.now() < note.until ? note : null);
  const emit = () => listeners.forEach((fn) => { try { fn(live()); } catch (_) { /* 画面側の失敗は無視 */ } });
  return {
    get: live,
    add(n = 1) { const l = live(); note = { n: (l ? l.n : 0) + n, until: Date.now() + 6000 }; emit(); },
    clear() { if (note) { note = null; emit(); } },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
const useRhythmBuddyUsedNote = (tickets) => {
  const [note, setNote] = React.useState(() => RHYTHM_BUDDY_USED_NOTE.get());
  React.useEffect(() => RHYTHM_BUDDY_USED_NOTE.subscribe(setNote), []);
  React.useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(RHYTHM_BUDDY_USED_NOTE.get()), Math.max(0, note.until - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [note]);
  return note ? `セッション券を${note.n}枚使いました(残り${tickets}枚)` : '';
};
const useRhythmBuddyRefundNote = () => {
  const [note, setNote] = React.useState(() => RHYTHM_BUDDY_REFUND_NOTE.get());
  React.useEffect(() => RHYTHM_BUDDY_REFUND_NOTE.subscribe(setNote), []);
  React.useEffect(() => {
    if (!note) return undefined;
    const timer = setTimeout(() => setNote(RHYTHM_BUDDY_REFUND_NOTE.get()), Math.max(0, note.until - Date.now()) + 50);
    return () => clearTimeout(timer);
  }, [note]);
  return note ? rhythmBuddyRefundText(note.free, note.tickets) : '';
};
// 呼んだ1回を払う: 先に今日の無料ぶん、なければセッション券を1枚(useTicket)。払ったのと控えは同じひとまとまりで書く。
// 戻り値: 'free' / 'ticket' / ''(払えるものが無い)/ 'save'(端末に書けなかった。無料の回数も券も減っていない)
const rhythmBuddyPay = async (call, day, useTicket) => {
  const free = await RHYTHM_BUDDY_STORE.save((st) => rhythmBuddyUseFreeWithCall(st, day, call));
  if (free) return free === true ? 'free' : 'save';
  if (!useTicket) return '';
  const paid = await RHYTHM_BUDDY_STORE.save((st) => rhythmBuddyAddCall(st, { ...call, paid: 'ticket', day }), (entries) => useTicket(1, entries));
  return paid === true ? 'ticket' : paid ? 'save' : '';
};
const RHYTHM_BUDDY_PAY_NG_TEXT = '保存できなかったので、呼べませんでした。無料の回数もセッション券も減っていません';
const RHYTHM_BUDDY_REFUND_NG_TEXT = '保存できなかったので、まだ返せていません。空きを作って開き直すと、回数とセッション券が返ります';
// 控えを1つ片づけて、払ったものを返す。控えを消すのと、無料1回・券1枚(refundTicket)を返すのは同じひとまとまり(二重に返らない・消えない)。
// 戻り値: 返したもの 'free' / 'ticket' / ''(返さなかった・片づけ済み)/ 'save'(書けなかった。控えは残っていて、次に画面を開いたときに返す)
const RHYTHM_BUDDY_SETTLE_LEFT = new Map(); // 書けずに残っている控え(callId → how)
const rhythmBuddySettle = async (callId, how, refundTicket) => {
  if (!callId) return '';
  let r = null;
  const saved = await RHYTHM_BUDDY_STORE.save(
    (st) => { r = rhythmBuddySettleCall(st, callId, how, rhythmBuddyDayKey(Date.now())); return r ? r.next : null; },
    (entries) => (r.refund === 'ticket' && refundTicket ? refundTicket(1, entries) : rhythmBuddySaveTogether(entries)));
  if (saved === 'save') {
    RHYTHM_BUDDY_SETTLE_LEFT.set(callId, how);
    // 席をゆずった分は、1曲始まっていても返す。起動し直したあとの片づけでも返るように、「始まった」の印を外しておく
    if (how === 'bump') await RHYTHM_BUDDY_STORE.update((st) => rhythmBuddyUnmarkStarted(st, callId));
    return r.refund ? 'save' : '';
  }
  RHYTHM_BUDDY_SETTLE_LEFT.delete(callId);
  return saved !== true || (r.refund === 'ticket' && !refundTicket) ? '' : r.refund;
};
// アプリを閉じて残った控えを、起動ごとに一度だけ片づける(モンヒロビートの画面を開いたとき)。書けなければ、次に開いたときにもう一度
let rhythmBuddyLeftoversDone = false;
// 書けずに残っていた控えを、もう一度返す(画面を開いたとき・「空きを作る」を押したあと)
const rhythmBuddySettleLeft = async (refundTicket) => {
  for (const [callId, how] of [...RHYTHM_BUDDY_SETTLE_LEFT]) RHYTHM_BUDDY_REFUND_NOTE.add(await rhythmBuddySettle(callId, how, refundTicket));
};
const rhythmBuddySettleLeftoversOnce = async (refundTicket) => {
  await rhythmBuddySettleLeft(refundTicket);
  if (rhythmBuddyLeftoversDone) return;
  rhythmBuddyLeftoversDone = true;
  let r = null;
  const saved = await RHYTHM_BUDDY_STORE.save(
    (st) => { r = rhythmBuddySettleLeftovers(st, RHYTHM_BUDDY_LOAD_ID, rhythmBuddyDayKey(Date.now())); return r ? r.next : null; },
    (entries) => (r.tickets > 0 && refundTicket ? refundTicket(r.tickets, entries) : rhythmBuddySaveTogether(entries)));
  if (saved === 'save') { rhythmBuddyLeftoversDone = false; return; }
  if (saved !== true) return;
  if (r.free) RHYTHM_BUDDY_REFUND_NOTE.add('free', r.free);
  if (r.tickets && refundTicket) RHYTHM_BUDDY_REFUND_NOTE.add('ticket', r.tickets);
};

const useRhythmBuddyState = () => {
  const [state, setState] = React.useState(() => RHYTHM_BUDDY_STORE.get());
  React.useEffect(() => {
    const off = RHYTHM_BUDDY_STORE.subscribe(setState);
    void RHYTHM_BUDDY_STORE.load();
    return off;
  }, []);
  return state;
};
// 日付が変わったら(朝4:00)画面の数字を出し直すため、1分ごとに日付キーを見る
const useRhythmBuddyDayKey = () => {
  const [day, setDay] = React.useState(() => rhythmBuddyDayKey(Date.now()));
  React.useEffect(() => {
    const timer = setInterval(() => setDay(rhythmBuddyDayKey(Date.now())), 60000);
    return () => clearInterval(timer);
  }, []);
  return day;
};

// 種類の基本の能力値の一覧(なりやすい性格を決める)
const rhythmBuddyLeanOf = (baseId) => {
  const all = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? Object.values(ALL_PLAYER_MONSTERS) : [];
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[baseId] : null;
  return rhythmBuddySpeciesLean(base, all);
};
// 生まれつきのなりやすい性格(2026-11-06・種類のなりやすさ+運)。覚えていればそれ、まだならマスモンの id と種類から決まる値
const rhythmBuddyBornOf = (masuId, baseId, mon) => {
  const m = mon ? rhythmBuddyNormalizeMon(mon) : null;
  if (m && m.born) return m.born;
  const all = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? Object.values(ALL_PLAYER_MONSTERS) : [];
  const base = typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[baseId] : null;
  return rhythmBuddyBornTrait(masuId, base, all);
};
const rhythmBuddyMasuName = (masu) => {
  const base = masu && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
  return String((masu && masu.name) || (base && base.name) || 'マスモン').slice(0, 12);
};

// マスモンごとの、直近に言ったセリフ(保存しない。部屋を出ても覚えているのは、このページを開いている間だけ)
const rhythmBuddyTalkRecent = new Map();
// ひとりで遊んだ結果への、連れていったマスモンのひとこと(2026-11-07 本オープンの目玉 B3・社長「見た目と一言だけ」)。
//   セッション券・無料回数は使わない。育ち(経験値・なじみ)も付けない。相棒の記録(mh_rhythm_buddy_v1)は読むだけで書かない。
//   選び方はマルチの「部屋の人の結果への反応」と同じ(reactResult: フルコン・高得点・低め)。どれにも当たらないふつうの点は hMid、
//   途中でライフが尽きたときは hLow。言えるセリフが無ければ ''(吹き出しを出さない)
const rhythmSoloPartnerLine = ({ masu, song, diffId, score = 0, fullCombo = false, cleared = true, who = '' }) => {
  if (!masu || masu.id == null || !who) return '';
  try {
    const brain = rhythmBuddyMakeBrain(song ? [song] : []);
    const base = { masuId: String(masu.id), baseId: masu.baseId || null, songId: song?.songId || '', score, diffId, who };
    let text = cleared === false ? brain.talk({ ...base, kind: 'hLow' })
      : brain.talk({ ...base, kind: 'reactResult', fc: fullCombo ? 1 : 0, quit: false, missRate: 0 });
    if (!text && cleared !== false) text = brain.talk({ ...base, kind: 'hMid' });
    return typeof text === 'string' ? text : '';
  } catch (e) { return ''; }
};
// 部屋の中で相棒が演奏と選曲をするための「頭」。RHYTHM_MULTI.setCpuBrain へ渡す
const rhythmBuddyMakeBrain = (songs) => ({
  play({ songId, diffId, masuId, humans = 1 }) {
    const song = (songs || []).find((x) => x.songId === songId);
    const chart = song && song.difficulties ? song.difficulties[diffId] : null;
    const totalNotes = chart ? (Number(chart.totalNotes) > 0 ? Number(chart.totalNotes) : Array.isArray(chart.notes) ? chart.notes.length : 300) : 300;
    const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === diffId);
    const mon = RHYTHM_BUDDY_STORE.get().mons[masuId];
    const mood = rhythmBuddyMood(masuId, rhythmBuddyDayKey(Date.now()), mon);
    return rhythmBuddyPlay({
      mon, songId, diffId, totalNotes, maxScore: diffDef ? diffDef.maxScore : 1000000,
      durationMs: (chart && Number(chart.durationMs)) || (song ? Number(song.playDurationMs) || 0 : 0), mood, rand: Math.random,
      chartLevel: chart ? (typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(songId, diffId, chart) : Number(chart.level) || 0) : 0, humans, nowMs: Date.now(), // 相棒の上手さは付け直す前の Lv. の控え(2026-12-10 r1210-090)
    });
  },
  // 部屋のチャットで話す一言(2026-10-07)。性格・その日の調子で変わる。kind='result' のときは、MVP・出来で場面を決める。
  // 直近に言ったものは避ける(マスモンごとに8つ覚える)
  talk({ masuId, baseId = null, kind, songId = '', score = 0, diffId = '', mvp = false, me = '', who = '', mate = '', fc = 0, quit = false, missRate = 0, topicKind = '', topicSongId = '' }) {
    const mon = RHYTHM_BUDDY_STORE.get().mons[masuId];
    const norm = rhythmBuddyNormalizeMon(mon);
    const mood = rhythmBuddyMood(masuId, rhythmBuddyDayKey(Date.now()), mon);
    let scene = kind;
    if (kind === 'result') {
      const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === diffId);
      const ratio = Number(score) / ((diffDef && diffDef.maxScore) || 1000000);
      scene = mvp ? 'mvp' : ratio >= 0.9 ? 'high' : ratio >= 0.7 ? 'mid' : 'low';
    }
    // 部屋のほかの人(自分を含む)の結果への反応。目立つ結果(MVP・フルコン・高得点・伸びなかった・途中でやめた)だけに反応する
    if (kind === 'reactResult') {
      const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === diffId);
      const ratio = Number(score) / ((diffDef && diffDef.maxScore) || 1000000);
      scene = quit ? 'hQuit' : Number(fc) > 0 ? 'hFull' : mvp ? 'hMvp' : ratio >= 0.9 ? 'hHigh' : ratio < 0.6 ? (Number(missRate) >= 0.15 && Math.random() < 0.5 ? 'hMiss' : 'hLow') : '';
      if (!scene) return '';
    }
    // 時間帯のあいさつ・遊んだ回数に触れるあいさつ(部屋へ来たとき・あいさつされたとき、ときどき)
    if (kind === 'join' && Math.random() < 0.35) {
      const hour = new Date().getHours();
      scene = hour >= 5 && hour < 11 ? 'timeMorning' : hour >= 11 && hour < 17 ? 'timeNoon' : hour >= 17 && hour < 22 ? 'timeEvening' : 'timeNight';
    }
    if ((kind === 'join' || kind === 'replyHello') && norm.lives >= 5 && Math.random() < 0.4) scene = kind === 'join' ? 'bondJoin' : 'bondHello';
    const nameOf = (id) => { const song = id ? (songs || []).find((x) => x.songId === id) : null; if (!song) return ''; const full = rhythmSongFullName(song); return full.length <= 14 ? full : String(song.displayName || full); };
    // 会話のセリフに混ぜる、自分の育ち(無いものは入れない。値の無い穴を持つ文は選ばれない)
    const top = rhythmBuddyTopSongs(mon, 1)[0];
    const lastScore = norm.recent[0] ? norm.recent[0].score : 0;
    const traitDef = norm.trait ? rhythmBuddyTraitOf(norm.trait) : null;
    const vars = {
      song: nameOf(songId),
      fav: top ? nameOf(top.songId) : '',
      me: String(me || '').slice(0, 12), who: String(who || '').slice(0, 12), mate: String(mate || '').slice(0, 12),
      lv: String(rhythmBuddyLevelInfo(norm.exp).level),
      mood: mood && mood.label ? mood.label : '',
      trait: traitDef ? traitDef.label : '',
      // 性格の芽(ビートLv.10〜29・2026-11-06)。決まっていれば空
      sprout: (() => { const sp = norm.trait ? null : rhythmBuddyTraitOf(rhythmBuddyTraitSprout(norm, rhythmBuddyBornOf(masuId, baseId, mon))); return sp ? sp.label : ''; })(),
      plays: norm.lives > 0 ? String(norm.lives) : '',
      days: norm.streakDays > 0 ? String(norm.streakDays) : '',
      topic: topicSongId ? nameOf(topicSongId) : (RHYTHM_BUDDY_CONVO_TOPIC[topicKind] || ''),
      score: lastScore > 0 ? `${Math.round(lastScore / 10000)}万点` : '',
    };
    const key = String(masuId);
    const recent = rhythmBuddyTalkRecent.get(key) || [];
    // 個体差(2026-10-13): 一人称・呼び方・口ぐせ・好きな曲/苦手な曲・叩き方のくせ・好物/趣味・誕生日。個体番号と相棒の記録から決まる(保存しない)
    // baseId(種)で性別も決まる(ウンディーネ種・ピクシー種は女の子。2026-10-16)
    const persona = rhythmBuddyPersona(masuId, norm.trait, baseId);
    const favs = rhythmBuddyPersonaSongs(norm);
    Object.assign(vars, {
      self: persona.self, female: persona.gender === 'female', call: persona.call.call || '', food: persona.food, hobby: persona.hobby,
      like: favs.like ? nameOf(favs.like) : '', dislike: favs.dislike ? nameOf(favs.dislike) : '',
      hg: persona.habit.good, hb: persona.habit.bad, ht: persona.habit.talk,
    });
    // 人の呼び方は性格で変わり(「たろうっち」「たろうちゃん」「たろう様」「たろう」)、同じ性格の中でも1体ずつ違う(「たろうくん」「マスター」…)
    vars.hon = typeof persona.call.suf === 'string' ? persona.call.suf : rhythmBuddyHonorific(norm.trait);
    // 個体差の場面へ、ときどき振り替える。超不機嫌の日は誕生日の一言だけ
    const calm = !(mood && mood.id === 'awful');
    const base = scene;
    const r = Math.random();
    if ((kind === 'join' || kind === 'idle') && rhythmBuddyIsBirthday(persona, Date.now()) && r < 0.6) scene = 'pBday';
    else if (calm && scene === kind && kind === 'join' && r < 0.3) scene = 'pJoin';
    else if (calm && kind === 'idle' && r < 0.45) scene = ['pFood', 'pHobby', 'pHabit'][Math.floor(r / 0.15)] || 'pFood';
    else if (calm && kind === 'pick' && songId && songId === favs.like && r < 0.5) scene = 'pLike';
    else if (calm && kind === 'song' && songId && songId === favs.dislike && r < 0.6) scene = 'pSongDis';
    else if (calm && scene === 'low' && songId && songId === favs.dislike && r < 0.6) scene = 'pDislike';
    else if (calm && scene === 'low' && r < 0.3) scene = 'pLow';
    else if (calm && scene === 'high' && r < 0.3) scene = 'pHigh';
    const pickArgs = { trait: norm.trait, moodId: mood && mood.id ? mood.id : 'normal', vars, recent, rand: Math.random };
    let text = rhythmBuddyTalkPick({ kind: scene, ...pickArgs });
    if (!text && scene !== base) text = rhythmBuddyTalkPick({ kind: base, ...pickArgs });
    // 口ぐせ: 3回に1回くらい、文の頭か終わりに付ける(40文字に収まるときだけ)
    let quirked = false;
    if (text && calm && Math.random() < 0.33) { const q = rhythmBuddyApplyQuirk(text, persona.quirk, RHYTHM_BUDDY_TALK_MAX); quirked = q !== text; text = q; }
    // 返事の頭に、ときどき名前の呼びかけを付ける(「たろうっち、ナイス!」)。入りきらない・すでに名前が入っているときは付けない
    const callName = vars.call || `${vars.who}${vars.hon}`;
    if (text && vars.who && !(quirked && persona.quirk.pre) && RHYTHM_BUDDY_CONVO_CALLABLE.indexOf(scene) >= 0 && text.indexOf(vars.who) < 0 && text.indexOf(callName) < 0 && Math.random() < 0.3) {
      const call = `${callName}、`;
      if ((call + text).length <= RHYTHM_BUDDY_TALK_MAX) text = call + text;
    }
    // 性格ごとの話しぶり: ときどき文の終わりに絵文字を添える(ひょうきん=😆 甘えん坊=💕 など)
    const style = RHYTHM_BUDDY_TRAIT_STYLE[norm.trait];
    if (text && style && style.emoji.length && Math.random() < 0.25 && (text + '😆').length <= RHYTHM_BUDDY_TALK_MAX) text += style.emoji[Math.floor(Math.random() * style.emoji.length)];
    if (text) rhythmBuddyTalkRecent.set(key, [text, ...recent].slice(0, 8));
    return text;
  },
  // 性格ごとの話しぶり(聞き返す頻度・自分から話しかけるときの好み)
  style(masuId) {
    const norm = rhythmBuddyNormalizeMon(RHYTHM_BUDDY_STORE.get().mons[masuId]);
    const st = RHYTHM_BUDDY_TRAIT_STYLE[norm.trait];
    return st ? { ask: st.ask, starter: st.starter } : { ask: 0.6, starter: [1, 1, 1] };
  },
  // 2体のやりとりの種類(banter / banterRival / banterFriend)。性格が決まっていなければふつうの banter
  pair(masuIdA, masuIdB) {
    const mons = RHYTHM_BUDDY_STORE.get().mons;
    const a = rhythmBuddyNormalizeMon(mons[masuIdA]).trait;
    const b = rhythmBuddyNormalizeMon(mons[masuIdB]).trait;
    return a && b ? rhythmBuddyPairKind(a, b) : 'banter';
  },
  // 人の発言を読む(意図・曲名・呼ばれたマスモン)。names は呼んでいるマスモンの名前の並び。awaiting は聞き返して待っている返事の種類
  understand({ text, names = [], awaiting = '' }) {
    const list = [];
    (songs || []).forEach((song) => {
      if (!song || !song.songId) return;
      if (song.displayName) list.push({ id: song.songId, name: String(song.displayName) });
      const full = rhythmSongFullName(song);
      if (full && full !== song.displayName) list.push({ id: song.songId, name: full });
    });
    const parsed = rhythmBuddyConvoParse({ text, names, songs: list, awaiting });
    return { ...parsed, songId: parsed.song ? parsed.song.id : '' };
  },
  // 性格と今日の調子で選び方が変わる(たまに新しい曲にも挑戦)。{ songId, why }。遊べる曲が無ければ songId は ''
  pick(catalog, masuId) {
    const mon = RHYTHM_BUDDY_STORE.get().mons[masuId];
    const info = (id) => {
      const song = (songs || []).find((x) => x.songId === id);
      const levels = song && song.difficulties ? Object.values(song.difficulties).map((d) => Number(d && d.level) || 0) : [];
      return { level: levels.length ? Math.max(...levels) : 0, durationMs: song ? Number(song.playDurationMs) || 0 : 0 };
    };
    return rhythmBuddyChooseSong(mon, catalog, { mood: rhythmBuddyMood(masuId, rhythmBuddyDayKey(Date.now()), mon), info });
  },
});

// ---- 小さな部品 ----
// 染色は全身の絵(imgUrl)に合わせて作ってあるので、顔アイコンではなく全身の絵を丸い枠に収める
// (2026-10-07 ユーザー指摘「顔アイコンを使うと染色で絶対におかしくなる」)
function RhythmBuddyFace({ masu, sizeClass = 'h-10 w-10' }) {
  const base = masu && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
  const src = masuDisplayImageUrl(base);
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-full border-2 border-lime-300/70 bg-slate-800 ${sizeClass}`}>
      {src ? <DyedMonsterImage artRoom={1} baseId={masu.baseId} src={src} alt="" masuColors={getMasuColors(masu)} draggable={false} className="h-full w-full object-contain p-0.5" />
        : <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-lg">🎵</span>}
    </span>
  );
}
// その日の調子の顔(2026-10-07 ユーザー指示「機嫌の画像はこれを参考に」)。
// 参考にもらった画像は他社の素材なので使わず、「色付きの丸い玉にシンプルな顔」の雰囲気だけを借りてここで描く。
//   超ご機嫌=ピンク・大きく口を開けて笑う / ご機嫌=赤・にっこり / 普通=黄・口がまっすぐ / 不機嫌=青・への字 / 超不機嫌=紫・口を開けて落ちこむ
const RHYTHM_BUDDY_MOOD_FACE_COLORS = Object.freeze({
  great: ['#fbcfe8', '#ec4899'], good: ['#fca5a5', '#dc2626'], normal: ['#fde68a', '#f59e0b'], bad: ['#bae6fd', '#3b82f6'], awful: ['#ddd6fe', '#7c3aed'],
});
function RhythmBuddyMoodFace({ moodId, size = 24 }) {
  const [light, dark] = RHYTHM_BUDDY_MOOD_FACE_COLORS[moodId] || RHYTHM_BUDDY_MOOD_FACE_COLORS.normal;
  const gid = `mh-mood-${moodId}`;
  const ink = '#1f2937';
  const sad = moodId === 'bad' || moodId === 'awful';
  return (
    <svg data-rhythm-buddy-mood-face={moodId} width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="inline-block shrink-0 align-middle">
      <defs>
        <radialGradient id={gid} cx="35%" cy="30%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={dark} />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="18.5" fill={`url(#${gid})`} />
      <ellipse cx="14" cy="11" rx="6" ry="3.2" fill="#ffffff" opacity="0.35" />
      {sad
        ? <><path d="M10 15 L16 13" stroke={ink} strokeWidth="2.2" strokeLinecap="round" /><path d="M30 15 L24 13" stroke={ink} strokeWidth="2.2" strokeLinecap="round" /></>
        : <><rect x="13" y="11" width="2.6" height="7" rx="1.3" fill={ink} /><rect x="24.4" y="11" width="2.6" height="7" rx="1.3" fill={ink} /></>}
      {moodId === 'great' && <><path d="M11 22 Q20 36 29 22 Z" fill={ink} /><rect x="16" y="22.5" width="8" height="2.6" rx="1" fill="#ffffff" /><rect x="18.8" y="27" width="2.4" height="4" rx="1.2" fill="#f97316" /></>}
      {moodId === 'good' && <path d="M11 23 Q20 32 29 23" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />}
      {moodId === 'normal' && <path d="M13 26 L27 26" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />}
      {moodId === 'bad' && <path d="M13 29 Q20 22 27 29" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" />}
      {moodId === 'awful' && <ellipse cx="20" cy="28" rx="5" ry="4" fill={ink} />}
    </svg>
  );
}
function RhythmBuddyStars({ stars }) {
  return <span aria-label={`得意度${stars}`} className="shrink-0 text-[11px] leading-none tracking-tight text-amber-300">{'★'.repeat(stars)}<span className="text-slate-600">{'★'.repeat(Math.max(0, 5 - stars))}</span></span>;
}
// 今日の残り回数とセッション券
function RhythmBuddyAllowance({ freeLeft, tickets, className = '', compact = false }) {
  return (
    <p data-rhythm-buddy-allowance className={`font-black ${compact ? 'text-[10px] leading-none' : 'text-[11px] leading-snug'} ${className}`}>
      {/* 「セッション券/0枚」と途中で折れないよう、項目ごとに1かたまりにする(点検 N30・2026-11-22) */}
      <span className="whitespace-nowrap">今日の無料 <b className={freeLeft > 0 ? 'text-lime-300' : 'text-slate-400'}>あと{freeLeft}回</b></span>
      <span className="mx-1 text-slate-500">/</span><span className="whitespace-nowrap">セッション券 <b className="text-amber-200">{tickets}枚</b></span>
    </p>
  );
}
const rhythmBuddyDiffShort = Object.freeze({ EASY: 'EASY', NORMAL: 'NORMAL', HARD: 'HARD', EXPERT: 'EXPERT', MASTER: 'MASTER', HELL: 'HELL' });

// スコアの伸び(最近30回)。横は古い→新しい、縦は「その難易度の満点の何%か」(難易度ごとに満点が違うため)。
// 1本の線なので凡例は付けない。点を押すと、その回の曲・難易度・スコアを下に出す。数字の一覧も開ける
function RhythmBuddyScoreChart({ recent, songName }) {
  const list = (Array.isArray(recent) ? recent : []).slice().reverse(); // 古い順
  const [sel, setSel] = React.useState(-1);
  const [table, setTable] = React.useState(false);
  if (list.length === 0) return <p className="text-[11px] font-bold text-slate-500">まだ記録がありません。一緒にライブをすると、ここにスコアが並びます</p>;
  const pct = (x) => Math.round(x.score / x.max * 1000) / 10;
  const vals = list.map(pct);
  const lo = Math.max(0, Math.floor((Math.min(...vals) - 5) / 10) * 10);
  const W = 300; const H = 120; const L = 30; const R = 8; const T = 8; const B = 18;
  const xAt = (i) => (list.length === 1 ? L + (W - L - R) / 2 : L + (W - L - R) * i / (list.length - 1));
  const yAt = (v) => T + (H - T - B) * (1 - (v - lo) / Math.max(1, 100 - lo));
  const grid = [];
  for (let v = lo; v <= 100; v += lo >= 60 ? 10 : 20) grid.push(v);
  const pts = list.map((x, i) => `${xAt(i).toFixed(1)},${yAt(vals[i]).toFixed(1)}`).join(' ');
  const picked = sel >= 0 && sel < list.length ? list[sel] : list[list.length - 1];
  const pickedIndex = sel >= 0 && sel < list.length ? sel : list.length - 1;
  return (
    <div data-rhythm-buddy-chart>
      <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`最近${list.length}回のスコア。いちばん新しい回は満点の${vals[vals.length - 1]}%`}>
        {grid.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={yAt(v)} y2={yAt(v)} stroke="rgba(148,163,184,.18)" strokeWidth="1" />
            <text x={L - 4} y={yAt(v) + 3} textAnchor="end" fontSize="9" fontWeight="700" fill="rgb(148,163,184)">{v}%</text>
          </g>
        ))}
        <text x={L} y={H - 4} fontSize="9" fontWeight="700" fill="rgb(148,163,184)">古い</text>
        <text x={W - R} y={H - 4} textAnchor="end" fontSize="9" fontWeight="700" fill="rgb(148,163,184)">新しい</text>
        {list.length > 1 && <polyline points={pts} fill="none" stroke="rgb(163,230,53)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
        {list.map((x, i) => (
          <g key={i} onClick={() => setSel(i)} style={{ cursor: 'pointer' }}>
            <circle cx={xAt(i)} cy={yAt(vals[i])} r="11" fill="transparent" />
            <circle cx={xAt(i)} cy={yAt(vals[i])} r={i === pickedIndex ? 5 : 4} fill={i === pickedIndex ? 'rgb(253,224,71)' : 'rgb(163,230,53)'} stroke="rgb(15,23,42)" strokeWidth="2" />
          </g>
        ))}
      </svg>
      <p data-rhythm-buddy-chart-pick className="mt-1 text-[11px] font-black leading-snug text-slate-200">
        <span className="text-slate-400">{list.length - pickedIndex === 1 ? '1番新しい回' : `${list.length - pickedIndex}回前`}: </span>
        {songName(picked.songId)} {picked.diffId ? rhythmBuddyDiffShort[picked.diffId] : ''} <b className="text-lime-200">{picked.score.toLocaleString()}点</b>
        <span className="text-slate-400">(満点の{pct(picked)}%)</span>
      </p>
      <button type="button" onClick={() => setTable((v) => !v)} className="mt-1 min-h-[36px] rounded-lg bg-slate-800 px-2 text-[10px] font-black text-slate-200">{table ? '数字の一覧を閉じる' : '数字の一覧で見る'}</button>
      {table && (
        <ol data-rhythm-buddy-chart-table className="mt-1 space-y-0.5">
          {list.slice().reverse().map((x, i) => (
            <li key={i} className="flex items-center gap-2 text-[10px] font-bold">
              <span className="w-12 shrink-0 text-slate-500">{i === 0 ? '最新' : `${i + 1}回前`}</span>
              <span className="min-w-0 flex-1 truncate">{songName(x.songId)}</span>
              <span className="shrink-0 text-slate-400">{x.diffId}</span>
              <span className="w-[4.8rem] shrink-0 text-right tabular-nums">{x.score.toLocaleString()}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

// 1体の詳しい画面
// 「呼び方」の欄は、型(「◯◯ちゃん」)ではなく持ち主の名前を入れて出す(「テストちゃん」。2026-10-27 ダメダシ e01)。名前が無いときは型のまま
const rhythmBuddyCallText = (call, name) => {
  if (!call) return '';
  if (call.call) return call.call;
  const n = String(name || '').trim();
  return n && typeof call.suf === 'string' ? `${n}${call.suf}` : call.label;
};
function RhythmBuddyDetail({ masu, mon, dayKey, songName, onBack, ownerName = '', seeds = 0, onUseSeed = null }) {
  const m = rhythmBuddyNormalizeMon(mon);
  const info = rhythmBuddyLevelInfo(m.exp);
  const mood = rhythmBuddyMood(masu.id, dayKey, m);
  const trait = rhythmBuddyTraitOf(m.trait);
  const bornId = rhythmBuddyBornOf(masu.id, masu.baseId, m);
  const lean = rhythmBuddyTraitOf(bornId);
  // Lv.10〜29 の「性格の芽」(2026-11-06)。いまいちばん近い性格(遊び方で入れかわる)
  const sprout = rhythmBuddyTraitOf(rhythmBuddyTraitSprout(m, bornId));
  const [seedOpen, setSeedOpen] = React.useState(false);
  const [seedPick, setSeedPick] = React.useState('');
  const [seedBusy, setSeedBusy] = React.useState(false);
  const comfort = rhythmBuddyComfortLevelOf(m);
  const [allSongs, setAllSongs] = React.useState(false);
  const [traitsOpen, setTraitsOpen] = React.useState(false);
  const songs = rhythmBuddyTopSongs(m, allSongs ? RHYTHM_BUDDY_SONG_KEEP : 5);
  const songCount = Object.keys(m.songs).length;
  // 個体差のプロフィール(2026-10-13)。個体番号と相棒の記録から決まる(保存しない)
  const persona = rhythmBuddyPersona(masu.id, m.trait, masu.baseId);
  const favs = rhythmBuddyPersonaSongs(m);
  const bdayToday = rhythmBuddyIsBirthday(persona, Date.now());
  const profile = [
    // 性別は決まっている種(ウンディーネ種・ピクシー種)だけ出す(2026-10-16)
    ...(persona.gender === 'female' ? [['gender', '性別', '女の子']] : []),
    ['self', '一人称', persona.self],
    ['call', '呼び方', rhythmBuddyCallText(persona.call, ownerName)],
    ['quirk', '口ぐせ', persona.quirk.label],
    ['food', '好物', persona.food],
    ['hobby', '趣味', persona.hobby],
    ['birthday', '誕生日', `${persona.birthday.month}月${persona.birthday.day}日`],
    ['habit', '叩き方のくせ', persona.habit.label],
    ['like', '好きな曲', favs.like ? songName(favs.like) : 'まだない'],
    ['dislike', '苦手な曲', favs.dislike ? songName(favs.dislike) : 'まだない'],
  ];
  return (
    <div data-rhythm-buddy-detail className="space-y-2">
      <div className="flex items-center gap-3 rounded-2xl border border-lime-300/30 bg-slate-950/70 p-3">
        <RhythmBuddyFace masu={masu} sizeClass="h-16 w-16" />
        <div className="min-w-0 flex-1">
          <b className="block truncate text-base font-black">{rhythmBuddyMasuName(masu)}</b>
          <small className="block text-[12px] font-black text-lime-200">ビートLv.{info.level}{info.level >= RHYTHM_BUDDY_LEVEL_MAX ? '(最大)' : ''}</small>
          {info.need > 0 && (
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-slate-700"><span className="block h-full rounded-full bg-lime-400" style={{ width: `${Math.round(info.into / info.need * 100)}%` }} /></span>
          )}
          <small className="mt-0.5 block text-[10px] font-bold text-slate-400">一緒に遊んだライブ {m.lives}回</small>
        </div>
      </div>
      <section data-rhythm-buddy-comfort className="rounded-xl border border-cyan-300/30 bg-slate-950/60 p-2">
        <h4 className="text-[10px] font-black text-slate-400">叩ける譜面の目安</h4>
        <p className="text-sm font-black text-cyan-100">譜面Lv.{comfort}まで 無理なく叩けます</p>
        <small className="block text-[9px] font-bold leading-snug text-slate-400">よく一緒に遊んだ曲は、Lv.{comfort + 5}くらいまで届きます。それより上の譜面ほど、スコアが落ちます</small>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <section className="rounded-xl bg-slate-950/60 p-2">
          <h4 className="text-[10px] font-black text-slate-400">今日の調子</h4>
          <p data-rhythm-buddy-mood={mood.id} className="flex items-center gap-1 text-sm font-black"><RhythmBuddyMoodFace moodId={mood.id} size={22} />{mood.label}</p>
          <small className="block text-[9px] font-bold leading-snug text-slate-500">朝4:00に変わります。育つ早さは経験値×{rhythmBuddyMoodExpScale(mood.id, m.trait)}</small>
        </section>
        <section className="rounded-xl bg-slate-950/60 p-2">
          <h4 className="text-[10px] font-black text-slate-400">性格</h4>
          {trait
            ? <><p data-rhythm-buddy-trait={trait.id} className="text-sm font-black text-amber-200">{trait.label}{m.traitLock && <span data-rhythm-buddy-trait-locked className="ml-1 text-[10px] text-lime-200">🌱たねで選んだ</span>}</p><small className="block text-[9px] font-bold leading-snug text-slate-400">{trait.note}</small></>
            : sprout
              ? <><p data-rhythm-buddy-sprout={sprout.id} className="text-sm font-black text-lime-200">🌱 {sprout.label}っぽい?</p><small className="block break-keep text-[9px] font-bold leading-snug text-slate-500">性格の芽です。ビートLv.{RHYTHM_BUDDY_TRAIT_LEVEL}で決まるまで、遊び方で入れかわります</small></>
              : <><p className="text-sm font-black text-slate-400">まだ見えない</p><small className="block break-keep text-[9px] font-bold leading-snug text-slate-500">ビートLv.{RHYTHM_BUDDY_SPROUT_LEVEL}で芽が出て、Lv.{RHYTHM_BUDDY_TRAIT_LEVEL}で決まります。{lean ? `生まれつき${lean.label}になりやすいモンスターです` : ''}</small></>}
        </section>
      </div>
      <section data-rhythm-buddy-profile className="rounded-xl border border-pink-300/30 bg-slate-950/60 p-2">
        <h4 className="text-[10px] font-black text-slate-400">プロフィール</h4>
        {bdayToday && <p data-rhythm-buddy-birthday-today className="mt-1 rounded-lg bg-pink-900/50 px-2 py-1 text-[12px] font-black text-pink-100">🎂 今日は{rhythmBuddyMasuName(masu)}の誕生日です!</p>}
        <dl className="mt-1 grid grid-cols-2 gap-x-2 gap-y-1">
          {profile.map(([id, label, value]) => (
            <div key={id} data-rhythm-buddy-profile-item={id} className={`min-w-0 ${id === 'like' || id === 'dislike' || id === 'habit' ? 'col-span-2' : ''}`}>
              <dt className="text-[9px] font-black text-slate-500">{label}</dt>
              <dd className={`truncate text-[12px] font-black ${value === 'まだない' ? 'text-slate-500' : 'text-pink-100'}`}>{value}</dd>
            </div>
          ))}
        </dl>
        <small className="mt-1 block break-keep text-[9px] font-bold leading-snug text-slate-500">
          話し方や好みは1体ずつ違います。{m.trait ? '' : `性格が決まると、一人称・呼び方・口ぐせが性格に合ったものへ変わることがあります。`}叩き方のくせは話すことだけで、スコアには関係しません。好きな曲・苦手な曲は一緒に遊ぶと決まります
        </small>
      </section>
      <button data-rhythm-buddy-traits-toggle type="button" onClick={() => setTraitsOpen((v) => !v)} className="min-h-[36px] w-full rounded-lg bg-slate-800 text-[11px] font-black text-slate-200">
        {traitsOpen ? '性格の一覧を閉じる' : `性格の一覧を見る(${RHYTHM_BUDDY_TRAITS.length}つ)`}
      </button>
      {onUseSeed && (
        <section data-rhythm-buddy-seed className="rounded-xl border border-lime-300/30 bg-slate-950/60 p-2">
          <div className="flex items-center justify-between gap-2">
            <small className="text-[11px] font-black text-lime-100">🌱 性格の種 <b data-rhythm-buddy-seed-count className="text-amber-200">{seeds}個</b></small>
            <button data-rhythm-buddy-seed-open type="button" disabled={seeds <= 0} onClick={() => { setSeedOpen((v) => !v); setSeedPick(''); }}
              className={`min-h-[34px] rounded-lg px-3 text-[11px] font-black ${seeds > 0 ? 'bg-lime-500 text-slate-950' : 'bg-slate-800 text-slate-500'}`}>{seedOpen ? 'キャンセル' : '性格を選び直す'}</button>
          </div>
          <small className="mt-0.5 block break-keep text-[9px] font-bold leading-snug text-slate-400">1個使うと、性格を全部の中から選び直せます。選んだ性格は遊び方では変わりません(もう1度たねを使えば変えられます)</small>
          {seedOpen && (
            <div className="mt-1 space-y-1">
              <ul data-rhythm-buddy-seed-list className="grid grid-cols-2 gap-1">
                {RHYTHM_BUDDY_TRAITS.map((t) => (
                  <li key={t.id}><button type="button" data-rhythm-buddy-seed-pick={t.id} disabled={trait && trait.id === t.id && m.traitLock} onClick={() => setSeedPick(t.id)}
                    className={`min-h-[34px] w-full rounded-lg px-1 text-[11px] font-black ${seedPick === t.id ? 'bg-amber-300 text-slate-950' : trait && trait.id === t.id ? 'bg-slate-800 text-slate-500' : 'bg-slate-800 text-amber-100'}`}>{t.label}</button></li>
                ))}
              </ul>
              {seedPick && (
                <button data-rhythm-buddy-seed-use type="button" disabled={seedBusy} onClick={async () => {
                  setSeedBusy(true);
                  try { if (await onUseSeed(masu.id, seedPick)) { setSeedOpen(false); setSeedPick(''); } } finally { setSeedBusy(false); }
                }} className="min-h-[38px] w-full rounded-lg bg-lime-400 text-[12px] font-black text-slate-950">
                  たねを1個使って「{(rhythmBuddyTraitOf(seedPick) || {}).label}」にする
                </button>
              )}
            </div>
          )}
        </section>
      )}
      {traitsOpen && (
        <ul data-rhythm-buddy-traits className="space-y-1 rounded-xl bg-slate-950/60 p-2">
          {RHYTHM_BUDDY_TRAITS.map((t) => (
            <li key={t.id} className={`rounded-lg px-2 py-1 ${trait && trait.id === t.id ? 'bg-amber-900/40 ring-1 ring-amber-300/60' : ''}`}>
              <b className="text-[12px] font-black text-amber-200">{t.label}</b>
              <small className="block text-[10px] font-bold leading-snug text-slate-300">{t.note}</small>
              <small className="block text-[9px] font-bold leading-snug text-slate-500">なりやすい育て方: {t.how}</small>
            </li>
          ))}
        </ul>
      )}
      <section className="rounded-xl bg-slate-950/60 p-2">
        <h4 className="mb-1 text-[10px] font-black text-slate-400">スコアの伸び(最近{RHYTHM_BUDDY_RECENT_KEEP}回)</h4>
        <RhythmBuddyScoreChart recent={m.recent} songName={songName} />
      </section>
      <section className="rounded-xl bg-slate-950/60 p-2">
        <h4 className="mb-1 text-[10px] font-black text-slate-400">難易度の慣れ</h4>
        {rhythmBuddyShownDiffIds().map((id) => {
          const v = rhythmBuddyMastery(m.diffs[id]);
          return (
            <div key={id} className="flex items-center gap-2 py-0.5">
              <span className="w-16 shrink-0 text-[10px] font-black">{id}</span>
              <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-700"><span className="block h-full rounded-full bg-cyan-400" style={{ width: `${Math.round(v * 100)}%` }} /></span>
              <small className="w-10 shrink-0 text-right text-[10px] font-bold tabular-nums text-slate-400">{m.diffs[id]}回</small>
            </div>
          );
        })}
      </section>
      <section data-rhythm-buddy-songs className="rounded-xl bg-slate-950/60 p-2">
        <h4 className="mb-1 text-[10px] font-black text-slate-400">得意な曲{allSongs ? `(${songCount}曲)` : ''}</h4>
        {songs.length === 0 && <p className="text-[11px] font-bold text-slate-500">まだありません。一緒に遊んだ曲ほど得意になります</p>}
        {songs.map((x) => (
          <div key={x.songId} className="flex items-center gap-2 py-0.5">
            <span className="min-w-0 flex-1 truncate text-[11px] font-black">{songName(x.songId)}</span>
            {allSongs && <small className="shrink-0 text-[10px] font-bold tabular-nums text-slate-400">{x.plays}回</small>}
            <RhythmBuddyStars stars={x.stars} />
          </div>
        ))}
        {songCount > 5 && (
          <button data-rhythm-buddy-songs-all type="button" onClick={() => setAllSongs((v) => !v)} className="mt-1 min-h-[36px] w-full rounded-lg bg-slate-800 text-[11px] font-black text-slate-200">
            {allSongs ? '上位5曲だけにする' : `遊んだ曲を全て見る(${songCount}曲)`}
          </button>
        )}
      </section>
      {onBack && <button type="button" onClick={onBack} className="min-h-[44px] w-full rounded-xl bg-slate-700 text-sm font-black">一覧へ戻る</button>}
    </div>
  );
}

// ---- 一覧の並べ替え・種族・しぼりこみ(2026-10-07 ユーザー指示「バトル用みたいに絞り込みやソートをつけて」) ----
// 選んだ設定は新しい保存キーに覚える(既存のキーは触らない)。読むときは必ず正規化する
const RHYTHM_BUDDY_LIST_KEY = 'mh_masu_beat_list_v1';
const RHYTHM_BUDDY_SORTS = Object.freeze([
  Object.freeze({ key: 'level', label: 'ビートLv', firstDir: 'desc' }),
  Object.freeze({ key: 'lives', label: '遊んだ回数', firstDir: 'desc' }),
  Object.freeze({ key: 'mood', label: '今日の調子', firstDir: 'desc' }),
  Object.freeze({ key: 'recent', label: '最近遊んだ順', firstDir: 'desc' }),
  Object.freeze({ key: 'name', label: '名前', firstDir: 'asc' }),
  Object.freeze({ key: 'created', label: '登録した順', firstDir: 'asc' }),
]);
const RHYTHM_BUDDY_MOOD_RANK = Object.freeze({ great: 5, good: 4, normal: 3, bad: 2, awful: 1 });
// view … 'list'(1体1行) / 'card'(3列のカード。バトル側と同じ形)
const rhythmBuddyListDefaults = () => ({ sort: 'level', dir: 'desc', lineage: 'all', played: 'all', traits: [], moods: [], view: 'list' });
const rhythmBuddyNormalizeListSettings = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const d = rhythmBuddyListDefaults();
  const traitIds = [...RHYTHM_BUDDY_TRAIT_IDS, 'none'];
  return {
    sort: RHYTHM_BUDDY_SORTS.some((x) => x.key === o.sort) ? o.sort : d.sort,
    dir: o.dir === 'asc' || o.dir === 'desc' ? o.dir : d.dir,
    lineage: typeof o.lineage === 'string' && o.lineage ? o.lineage.slice(0, 40) : 'all',
    played: ['all', 'yes', 'no'].includes(o.played) ? o.played : 'all',
    traits: Array.isArray(o.traits) ? o.traits.filter((t) => traitIds.includes(t)) : [],
    moods: Array.isArray(o.moods) ? o.moods.filter((m) => RHYTHM_BUDDY_MOOD_RANK[m]) : [],
    view: o.view === 'card' ? 'card' : 'list',
  };
};
const useRhythmBuddyListSettings = () => {
  const [settings, setSettings] = React.useState(rhythmBuddyListDefaults);
  React.useEffect(() => {
    let alive = true;
    (async () => { try { const v = await storeGet(RHYTHM_BUDDY_LIST_KEY, null); if (alive) setSettings(rhythmBuddyNormalizeListSettings(v)); } catch (_) { /* 既定のまま */ } })();
    return () => { alive = false; };
  }, []);
  const update = (patch) => setSettings((prev) => {
    const next = rhythmBuddyNormalizeListSettings({ ...prev, ...patch });
    void storeSet(RHYTHM_BUDDY_LIST_KEY, next).catch(() => {});
    return next;
  });
  return [settings, update];
};
const rhythmBuddyLineageId = (baseId) => {
  try { return typeof monsterLineageOf === 'function' ? monsterLineageOf(baseId).main.id : ''; } catch (_) { return ''; }
};
// 一覧の行を作って、しぼりこみ・並べ替えをかける
const rhythmBuddyListRows = (masuMons, state, dayKey, settings) => {
  const st = settings || rhythmBuddyListDefaults();
  const rows = (Array.isArray(masuMons) ? masuMons : []).filter((x) => x && x.id && x.baseId).map((masu, index) => {
    const mon = state.mons[masu.id] || null;
    const m = rhythmBuddyNormalizeMon(mon);
    return {
      masu, mon, index, played: !!mon && m.lives > 0, exp: mon ? m.exp : -1, lives: m.lives,
      mood: rhythmBuddyMood(masu.id, dayKey, mon), trait: mon ? m.trait : '',
      recent: m.recent.length ? m.recent[0].at : 0, name: rhythmBuddyMasuName(masu), created: Number(masu.createdAt) || index,
    };
  }).filter((r) => (st.lineage === 'all' || rhythmBuddyLineageId(r.masu.baseId) === st.lineage)
    && (st.played === 'all' || (st.played === 'yes') === r.played)
    && (!st.traits.length || st.traits.includes(r.trait || 'none'))
    && (!st.moods.length || st.moods.includes(r.mood.id)));
  const val = (r) => (st.sort === 'level' ? r.exp : st.sort === 'lives' ? r.lives : st.sort === 'mood' ? RHYTHM_BUDDY_MOOD_RANK[r.mood.id] || 0
    : st.sort === 'recent' ? r.recent : st.sort === 'created' ? r.created : 0);
  const sign = st.dir === 'asc' ? 1 : -1;
  return rows.sort((a, b) => (st.sort === 'name' ? a.name.localeCompare(b.name, 'ja') * sign : (val(a) - val(b)) * sign) || (a.index - b.index));
};
// 一覧の上の3つのボタン(並べ替え・種族・しぼりこみ)。押すと設定の画面を開く
function RhythmBuddyListBar({ settings, onOpen, onChange }) {
  const sortOpt = RHYTHM_BUDDY_SORTS.find((x) => x.key === settings.sort) || RHYTHM_BUDDY_SORTS[0];
  const filterCount = (settings.played !== 'all' ? 1 : 0) + settings.traits.length + settings.moods.length;
  const lineage = settings.lineage !== 'all' && typeof lineageById === 'function' ? lineageById(settings.lineage) : null;
  // 320 幅で4つめ(表示の切り替え)が2行目へ落ちていた(2026-12-06 r1206-006)。縦の画面は1行に収め、並べ替えはバトルの一覧と同じ2段の字にする
  const btn = 'min-h-[44px] flex items-center gap-1.5 rounded-xl border px-2.5 py-1 active:scale-95';
  return (
    <div data-rhythm-buddy-list-bar className="flex flex-wrap gap-1.5 portrait:flex-nowrap">
      <button type="button" onClick={() => onOpen('sort')} aria-label={`並べ替え: ${sortOpt.label}${settings.dir === 'asc' ? '▲' : '▼'}`} className={`${btn} min-w-0 flex-1 justify-between border-white/10 bg-slate-900 landscape:basis-full`}>
        <span className="min-w-0 text-left leading-tight"><small className="block whitespace-nowrap text-[10px] font-black text-slate-400">並べ替え</small><b className="block truncate text-[11px] font-black text-white">{sortOpt.label}{settings.dir === 'asc' ? '▲' : '▼'}</b></span>
        <span aria-hidden="true" className="shrink-0 text-slate-400">›</span>
      </button>
      <button type="button" onClick={() => onOpen('lineage')} className={`${btn} shrink-0 ${lineage ? 'border-indigo-400 bg-indigo-900' : 'border-white/10 bg-slate-900'}`}>
        <span className="truncate text-[11px] font-black text-white">{lineage ? `${lineage.name}種` : '種族'}</span>
      </button>
      <button type="button" onClick={() => onOpen('filter')} className={`${btn} shrink-0 ${filterCount ? 'border-lime-400 bg-lime-950' : 'border-white/10 bg-slate-900'}`}>
        <span className="text-[11px] font-black text-white">絞り込み</span>
        {filterCount > 0 && <span className="text-[10px] font-black text-lime-300">{filterCount}</span>}
      </button>
      <button data-rhythm-buddy-view-toggle={settings.view} type="button" onClick={() => onChange({ view: settings.view === 'card' ? 'list' : 'card' })}
        aria-label={settings.view === 'card' ? '1行の表示にする' : 'カードの表示にする'} className={`${btn} shrink-0 justify-center border-white/10 bg-slate-900`}>
        <span aria-hidden="true" className="text-sm font-black text-white">{settings.view === 'card' ? '☰' : '▦'}</span>
      </button>
    </div>
  );
}
// 並べ替え・種族・しぼりこみの設定の画面(バトル側と同じく、画面いっぱいに重ねる)
function RhythmBuddyListSheet({ tab, settings, onChange, onTab, onClose }) {
  const chip = (on) => `min-h-[48px] rounded-2xl text-sm font-black flex items-center justify-center gap-1 active:scale-95 ${on ? 'bg-lime-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`;
  const toggle = (list, id) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  const lineages = typeof dexMainLineages === 'function' ? dexMainLineages() : [];
  return (
    <div data-rhythm-buddy-list-sheet className="fixed inset-0 z-[87000] flex flex-col" style={{ backgroundColor: 'rgba(2,6,23,0.98)', paddingTop: 'var(--mh-sa-top)' }}>
      <div className="flex shrink-0 items-center gap-2 border-b border-white/10 p-4">
        <h3 className="flex-1 text-base font-black text-white">並べ替え・絞り込み</h3>
        <button type="button" aria-label="閉じる" onClick={onClose} className="min-h-[44px] min-w-[44px] rounded-full bg-white/5 text-lg font-black">✕</button>
      </div>
      <div className="flex shrink-0 gap-2 px-4 pt-3">
        {[{ key: 'sort', label: '並べ替え' }, { key: 'lineage', label: '種族' }, { key: 'filter', label: '絞り込み' }].map((t) => (
          <button key={t.key} type="button" onClick={() => onTab(t.key)} className={`min-h-[44px] flex-1 rounded-xl text-xs font-black active:scale-95 ${tab === t.key ? 'bg-lime-500 text-slate-950' : 'border border-slate-800 bg-slate-900 text-slate-400'}`}>{t.label}</button>
        ))}
      </div>
      <div className="mh-scroll min-h-0 flex-1 overflow-y-auto p-4" style={{ paddingBottom: 'calc(1rem + var(--mh-sa-bottom))' }}>
        {tab === 'sort' && (
          <div className="grid grid-cols-2 gap-2.5">
            {RHYTHM_BUDDY_SORTS.map((opt) => {
              const active = settings.sort === opt.key;
              return (
                <button key={opt.key} type="button" onClick={() => onChange(active ? { dir: settings.dir === 'asc' ? 'desc' : 'asc' } : { sort: opt.key, dir: opt.firstDir })} className={chip(active)}>
                  {opt.label}{active && <span>{settings.dir === 'asc' ? '▲' : '▼'}</span>}
                </button>
              );
            })}
          </div>
        )}
        {tab === 'lineage' && (
          <div>
            <p className="mb-2.5 text-[10px] leading-relaxed text-slate-400">選んだ種族だけを表示します。並べ替え・絞り込みはそのまま効きます。</p>
            <div className="grid grid-cols-2 gap-2.5">
              {[{ id: 'all', label: '全て' }, ...lineages.map((l) => ({ id: l.id, label: `${l.name}種` }))].map((opt) => (
                <button key={opt.id} type="button" onClick={() => onChange({ lineage: opt.id })} className={chip(settings.lineage === opt.id)}>{opt.label}</button>
              ))}
            </div>
          </div>
        )}
        {tab === 'filter' && (
          <div className="space-y-4">
            <section>
              <h4 className="mb-1.5 text-[11px] font-black text-slate-300">一緒に遊んだか</h4>
              <div className="grid grid-cols-3 gap-2">
                {[{ id: 'all', label: '全て' }, { id: 'yes', label: '遊んだモンスター' }, { id: 'no', label: 'まだのモンスター' }].map((opt) => (
                  <button key={opt.id} type="button" onClick={() => onChange({ played: opt.id })} className={chip(settings.played === opt.id)}>{opt.label}</button>
                ))}
              </div>
            </section>
            <section>
              <h4 className="mb-1.5 text-[11px] font-black text-slate-300">性格<small className="ml-1 font-bold text-slate-500">(何も選ばなければ全て)</small></h4>
              <div className="grid grid-cols-2 gap-2">
                {[...RHYTHM_BUDDY_TRAITS.map((t) => ({ id: t.id, label: t.label })), { id: 'none', label: 'まだ見えない' }].map((opt) => (
                  <button key={opt.id} type="button" onClick={() => onChange({ traits: toggle(settings.traits, opt.id) })} className={chip(settings.traits.includes(opt.id))}>{opt.label}</button>
                ))}
              </div>
            </section>
            <section>
              <h4 className="mb-1.5 text-[11px] font-black text-slate-300">今日の調子<small className="ml-1 font-bold text-slate-500">(何も選ばなければ全て)</small></h4>
              <div className="grid grid-cols-2 gap-2">
                {RHYTHM_BUDDY_MOODS.map((mood) => (
                  <button key={mood.id} type="button" onClick={() => onChange({ moods: toggle(settings.moods, mood.id) })} className={chip(settings.moods.includes(mood.id))}>
                    <RhythmBuddyMoodFace moodId={mood.id} size={20} />{mood.label}
                  </button>
                ))}
              </div>
            </section>
            <button type="button" onClick={() => onChange({ lineage: 'all', played: 'all', traits: [], moods: [] })} className="min-h-[44px] w-full rounded-xl bg-slate-700 text-sm font-black">絞り込みを全て外す</button>
          </div>
        )}
      </div>
    </div>
  );
}
// 一覧に、並べ替え・しぼりこみのバーと設定の画面をまとめて付ける
const useRhythmBuddyListControls = () => {
  const [settings, update] = useRhythmBuddyListSettings();
  const [tab, setTab] = React.useState('');
  const bar = <RhythmBuddyListBar settings={settings} onOpen={setTab} onChange={update} />;
  const sheet = tab ? <RhythmBuddyListSheet tab={tab} settings={settings} onChange={update} onTab={setTab} onClose={() => setTab('')} /> : null;
  return { settings, bar, sheet };
};

// マスモンの一覧(1行ずつ)。onPick を渡すと「呼ぶ」ボタンが付く
function RhythmBuddyList({ masuMons, state, dayKey, onOpen, onPick = null, busy = false, canPay = true, calledIds = [], settings = null }) {
  const list = rhythmBuddyListRows(masuMons, state, dayKey, settings);
  // 0件: 字だけで下が空いていた。バトルの一覧と同じくモンスターの顔を置く(2026-12-06 r1206-006)
  if (list.length === 0) return <ScreenEmpty emoji={<img src="images/monster-icons/face/mocchi.png" alt="" draggable={false} className="mx-auto block h-24 w-24 rounded-full border border-white/15 bg-slate-800/60 object-cover opacity-70" />} lines={(masuMons || []).length ? ['絞り込みに当てはまるマスモンがいません。'] : ['まだマスモンがいません。', '勇者モンでランを終えると登録できます。']} />;
  if (settings && settings.view === 'card') {
    // バトル側と同じ3列のカード。絵・名前・ビートLv・調子の顔。呼ぶボタンは下に付ける(「マスモンを呼ぶ」のとき)
    return (
      <div data-rhythm-buddy-cards className="grid grid-cols-3 gap-2.5 pb-4">
        {list.map(({ masu, mon }) => {
          const mood = rhythmBuddyMood(masu.id, dayKey, mon);
          const level = mon ? rhythmBuddyLevelInfo(mon.exp).level : 0;
          const called = calledIds.includes(masu.id);
          return (
            <div key={masu.id} data-rhythm-buddy-card className="flex flex-col gap-1">
              <button type="button" onClick={() => onOpen(masu.id)} style={{ minHeight: '112px' }}
                className="mh-mb-card is-tap relative flex w-full select-none flex-col items-center gap-1 rounded-2xl border p-2">
                <span className="absolute right-1.5 top-1.5" aria-label={`今日の調子 ${mood.label}`}><RhythmBuddyMoodFace moodId={mood.id} size={18} /></span>
                <RhythmBuddyFace masu={masu} sizeClass="h-12 w-12" />
                <b className="w-full truncate text-center text-[11px] font-black">{rhythmBuddyMasuName(masu)}</b>
                <small className="text-[10px] font-black text-lime-200">{mon ? `ビートLv.${level}` : '未プレイ'}</small>
              </button>
              {onPick && (called
                ? <span data-rhythm-buddy-called className="rounded-xl border border-lime-300/50 py-2 text-center text-[10px] font-black text-lime-200">呼んでいる</span>
                : <button data-rhythm-buddy-call type="button" disabled={busy || !canPay} onClick={() => onPick(masu)}
                  className="min-h-[40px] rounded-xl bg-gradient-to-b from-lime-400 to-emerald-600 text-xs font-black text-slate-950 disabled:opacity-40">呼ぶ</button>)}
            </div>
          );
        })}
      </div>
    );
  }
  return (
    <ul className="space-y-1.5">
      {list.map(({ masu, mon }) => {
        const mood = rhythmBuddyMood(masu.id, dayKey, mon);
        const trait = mon ? rhythmBuddyTraitOf(mon.trait) : null;
        const level = mon ? rhythmBuddyLevelInfo(mon.exp).level : 1;
        return (
          <li key={masu.id} data-rhythm-buddy-row className="mh-mb-card is-tap flex items-center gap-2 rounded-xl border p-1.5">
            <button type="button" onClick={() => onOpen(masu.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left">
              <RhythmBuddyFace masu={masu} sizeClass="h-11 w-11" />
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[13px] font-black">{rhythmBuddyMasuName(masu)}</b>
                <small className="block truncate text-[11px] font-bold text-slate-400">
                  {homeRefreshOn() && !onPick ? (mon ? (trait ? trait.label : '性格はまだ') : '未プレイ') : <>{mon ? `ビートLv.${level}` : 'まだ一緒に遊んでいない'}{trait ? ` ・ ${trait.label}` : ''}</>}
                </small>
                <small className="block truncate text-[10px] font-bold text-cyan-200/80">譜面Lv.{rhythmBuddyComfortLevelOf(mon)}まで</small>
              </span>
              {homeRefreshOn() && !onPick && <span className="mhrc-beatlv"><small>ビートLv</small><b>{mon ? level : '—'}</b></span>}
              <span aria-label={`今日の調子 ${mood.label}`} className="shrink-0 text-center"><span className="flex justify-center"><RhythmBuddyMoodFace moodId={mood.id} size={24} /></span><small className="block text-[10px] font-black text-slate-400">{mood.label}</small></span>
            </button>
            {onPick && (calledIds.includes(masu.id)
              ? <span data-rhythm-buddy-called className="min-h-[44px] shrink-0 rounded-xl border border-lime-300/50 px-2 py-3 text-[10px] font-black text-lime-200">呼んでいる</span>
              : <button data-rhythm-buddy-call type="button" disabled={busy || !canPay} onClick={() => onPick(masu)}
                className="min-h-[44px] shrink-0 rounded-xl bg-gradient-to-b from-lime-400 to-emerald-600 px-3 text-xs font-black text-slate-950 disabled:opacity-40">呼ぶ</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// 部屋の中の「マスモンを呼ぶ」(下から出る選択の画面)
function RhythmBuddySheet({ masuMons = [], masuPicker = null, songName, tickets = 0, pick, onClose, calledIds = [], breederName = '', assistants = [], pickAssistant = null, guideAssistantId = '', freeSeats = 4, refused = null, onCallStart = null, preselectAssistant = '' }) {
  const state = useRhythmBuddyState();
  const dayKey = useRhythmBuddyDayKey();
  const [detailId, setDetailId] = React.useState('');
  const [busy, setBusy] = React.useState(false);
  const freeLeft = rhythmBuddyFreeLeft(state, dayKey);
  const detail = detailId ? (masuMons || []).find((x) => x && x.id === detailId) : null;
  const canPay = freeLeft > 0 || tickets > 0;
  const listControls = useRhythmBuddyListControls();
  // M/B管理の「マスモン一覧(バトル)」と同じ並べ替え・カードで選ぶ(2026-10-07・ユーザー指示「マスモン呼び出しも管理画面と同じものに」)
  // 何人かに印を付けて、まとめて呼ぶ(2026-11-07 社長「1人ずつじゃなくて複数選択がほしい」)。タブ(マスモン/助手)をまたいで選べる。
  // picks = [{ kind:'masu'|'assistant', id }](選んだ順)。部屋の空き席(freeSeats)より多くは選べない
  // preselectAssistant … モードえらびの「いまモンヒロビートにいる人」から来たときは、その助手に最初から印を付けて開く(2026-11-08)
  const [picks, setPicks] = React.useState(() => (preselectAssistant && (assistants || []).some((a) => a && a.id === preselectAssistant) && !calledIds.includes(rhythmAssistSessionKey(preselectAssistant)) && freeSeats > 0 ? [{ kind: 'assistant', id: preselectAssistant }] : []));
  const [pickNote, setPickNote] = React.useState('');
  // 広い画面(PC)では助手の顔を大きく(点検 N28: 直径約45px・名前12px で、窓の下が空いていた)
  const roomyNow = () => typeof window !== 'undefined' && window.innerWidth >= 900 && window.innerHeight >= 600;
  const [roomy, setRoomy] = React.useState(roomyNow);
  React.useEffect(() => { const on = () => setRoomy(roomyNow()); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  const isPicked = (kind, id) => picks.some((p) => p.kind === kind && p.id === id);
  const togglePick = (kind, id) => {
    const key = kind === 'assistant' ? rhythmAssistSessionKey(id) : id;
    if (calledIds.includes(key)) return;
    if (isPicked(kind, id)) { setPicks(picks.filter((p) => !(p.kind === kind && p.id === id))); setPickNote(''); return; }
    if (picks.length >= freeSeats) { setPickNote(`部屋の空き席は ${freeSeats} つです。ほかを外してから選んでください`); return; }
    setPicks([...picks, { kind, id }]); setPickNote('');
  };
  // 助手のタブ(2026-11-07 助手とのセッション・80-screen-rhythm-assistant-session.jsx)。公開の印が偽のあいだは出さない
  const assistOn = rhythmAssistSessionEnabled() && typeof pickAssistant === 'function' && (assistants || []).length > 0;
  const [tab, setTab] = React.useState(() => ((masuMons || []).length && !refused && !preselectAssistant ? 'masu' : 'assistant'));
  const tabNow = assistOn ? tab : 'masu';
  const masuPicks = picks.filter((p) => p.kind === 'masu');
  const singleMasu = masuPicks.length === 1 && picks.length === 1 ? (masuMons || []).find((x) => x && x.id === masuPicks[0].id) : null;
  // 使う回数: 無料の残りから先に使い、足りないぶんをセッション券で。券が足りないときは押せない(呼べる分だけ呼ぶ、はしない)
  //   モンビーに出かけている助手(rhythmAssistSessionVisitFree)は回数を使わない
  const visitPicks = picks.filter((p) => p.kind === 'assistant' && rhythmAssistSessionVisitFree(p.id)).length;
  const paidPicks = picks.length - visitPicks;
  const asleepPicks = picks.filter((p) => p.kind === 'assistant' && !rhythmAssistSessionVisitFree(p.id) && rhythmAssistSessionAsleep(p.id)).length;
  const useFree = Math.min(freeLeft, paidPicks);
  const useTickets = paidPicks - useFree;
  const shortTickets = Math.max(0, useTickets - tickets);
  // デュオになる組み合わせ(呼んでいる助手と、選んでいる助手を合わせて見る)
  const pickedAssistantIds = picks.filter((p) => p.kind === 'assistant').map((p) => p.id);
  const duoNow = assistOn && pickedAssistantIds.length && typeof rhythmAssistSessionDuosNow === 'function'
    ? rhythmAssistSessionDuosNow([...calledIds.map((c) => rhythmAssistSessionIdOf(c)).filter(Boolean), ...pickedAssistantIds]).filter((d) => pickedAssistantIds.includes(d.a) || pickedAssistantIds.includes(d.b))
    : [];
  // 払っているあいだは、次の1回を受けない(続けて2回押しても1回分)
  const busyRef = React.useRef(false);
  const callAll = async () => {
    if (busyRef.current || !picks.length || shortTickets > 0) return;
    busyRef.current = true;
    setBusy(true);
    // 前に断られた一言は、呼び直したら消す(来てくれたのに古い一言が残っていた・ミハリの指摘 B5)
    if (typeof onCallStart === 'function') { try { onCallStart(); } catch (_) { /* 消せなくても続ける */ } }
    const list = picks.slice();
    let left = []; // 端末に書けずに止まったら、呼べていない相手の印を残す(そのまま押し直せる)
    try {
      for (const p of list) {
        let r = '';
        if (p.kind === 'masu') { const masu = (masuMons || []).find((x) => x && x.id === p.id); if (masu) r = await pick(masu); }
        else { const who = (assistants || []).find((x) => x && x.id === p.id); if (who && pickAssistant) r = await pickAssistant(who); }
        if (r === 'save') { left = list.slice(list.indexOf(p)); break; }
      }
    } finally { busyRef.current = false; setBusy(false); setPicks(left); }
  };
  const choose = async (masu) => {
    if (busyRef.current || !canPay) return;
    busyRef.current = true;
    setBusy(true);
    try { await pick(masu); } finally { busyRef.current = false; setBusy(false); }
  };
  // まとめて呼ぶ帯(選んだ数・空き席・使う回数・デュオ)。タブをまたいで1つ
  const showMultiBar = !!(masuPicker || assistOn) && !detail;
  const multiBar = (
          <div data-rhythm-buddy-multi className={`mt-2 shrink-0 rounded-2xl border border-lime-300/40 bg-slate-950/85 p-2 ${roomy ? 'landscape:flex landscape:items-center landscape:gap-2' : ''}`}>
            {/* PC は窓の下端に全幅で、左に選んだ相手、右に「呼ぶ」(点検 N28。前は左の幅121pxの細い列の中にあった)。
                横のスマホは高さが足りず、下端に置くと一覧が1段しか見えないので、左の列のいちばん下に置く */}
            <div className={`min-w-0 ${roomy ? 'landscape:flex-1' : ''}`}>
            {picks.length === 0
              ? <p className="text-[11px] font-bold text-slate-400 landscape:self-center" style={JA_WRAP_STYLE}>{jaWrap('呼びたい相手をタップしてください(何人でも選べます)')}</p>
              : (
                <>
                  <div className="mb-1 flex flex-wrap items-center gap-1">
                    {picks.map((p) => {
                      const masu = p.kind === 'masu' ? (masuMons || []).find((x) => x && x.id === p.id) : null;
                      const who = p.kind === 'assistant' && typeof rhythmAssistSessionWho === 'function' ? rhythmAssistSessionWho(p.id) : null;
                      const name = masu ? rhythmBuddyMasuName(masu) : who ? who.name : '';
                      return <button key={`${p.kind}:${p.id}`} type="button" data-rhythm-buddy-picked={p.id} onClick={() => togglePick(p.kind, p.id)} className="rounded-full border border-white/20 bg-slate-800 px-2 py-0.5 text-[10px] font-black">{name} ✕</button>;
                    })}
                  </div>
                  <p data-rhythm-buddy-multi-cost className="text-[10px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>
                    {jaWrap(`空き席 ${freeSeats}。${paidPicks ? `無料 ${useFree}回${useTickets ? `・セッション券 ${useTickets}枚` : ''}を使います` : '回数は使いません'}${visitPicks ? `(モンヒロビートにいる助手 ${visitPicks}人は回数なし)` : ''}`)}
                  </p>
                  {asleepPicks > 0 && <p data-rhythm-buddy-multi-asleep className="text-[10px] font-bold text-indigo-200" style={JA_WRAP_STYLE}>{jaWrap('💤 寝ている助手は、来ないこともあります(来なければ回数は使いません)')}</p>}
                  {shortTickets > 0 && <p data-rhythm-buddy-multi-short className="text-[10px] font-black text-rose-300" style={JA_WRAP_STYLE}>{jaWrap(`セッション券が ${shortTickets}枚 足りません。選ぶ数を減らすと呼べます`)}</p>}
                  {duoNow.length > 0 && <p data-rhythm-buddy-multi-duo className="text-[10px] font-black text-pink-200">🎤 デュオ: {duoNow.map((d) => `${rhythmAssistSessionName(d.a)}×${rhythmAssistSessionName(d.b)}`).join('・')}</p>}
                </>
              )}
            {pickNote && <p data-rhythm-buddy-multi-note className="text-[10px] font-black text-amber-200">{pickNote}</p>}
            </div>
            <div className={`mt-1 flex gap-1.5 ${roomy ? 'landscape:mt-0 landscape:w-[40%] landscape:shrink-0' : ''}`}>
              {singleMasu && <button type="button" onClick={() => setDetailId(singleMasu.id)} className="min-h-[44px] shrink-0 rounded-xl bg-slate-700 px-2 text-[11px] font-black">詳しく</button>}
              <button data-rhythm-buddy-call-all type="button" disabled={busy || !picks.length || shortTickets > 0} onClick={callAll}
                className="min-h-[44px] flex-1 rounded-xl bg-gradient-to-b from-lime-400 to-emerald-600 px-3 text-sm font-black text-slate-950 disabled:opacity-40">{picks.length > 1 ? `まとめて呼ぶ(${picks.length}人)` : '呼ぶ'}</button>
            </div>
          </div>
  );
  return (
    <div className="absolute inset-0 z-[86000] flex items-end justify-center landscape:items-center">
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/75" onClick={onClose} />
      {/* 横・PC は高さを中身に合わせる(PC で窓の下 65% が空いていた・点検 N28/N31)。中身が多ければ 92% で止まり、一覧が送れる */}
      <section data-rhythm-buddy-sheet className="relative flex max-h-[88%] w-full max-w-md flex-col rounded-t-3xl border border-lime-300/30 bg-slate-900 p-3 shadow-2xl landscape:max-h-[92%] landscape:max-w-3xl landscape:rounded-3xl" style={{ paddingBottom: 'calc(.75rem + var(--mh-sa-bottom))' }}>
        <div className="flex min-h-0 flex-1 flex-col landscape:flex-row landscape:gap-3">
        {/* 横画面は、左に説明(題・残り回数・ことわり)、右にマスモンの一覧を並べる(高さが足りず、一覧が1段しか見えなかった。2026-10-07) */}
        <div className="shrink-0 landscape:flex landscape:w-[34%] landscape:flex-col landscape:overflow-y-auto">
        <header className="mb-2 flex items-center gap-2">
          <h3 className="min-w-0 flex-1 text-base font-black text-lime-200" style={JA_WRAP_STYLE}>{jaWrap(assistOn ? '🎵 一緒に遊ぶ相手を呼ぶ' : '🎵 マスモンを呼ぶ')}</h3>
          <button type="button" aria-label="閉じる" onClick={onClose} className="min-h-[40px] min-w-[40px] rounded-full bg-slate-800 text-lg font-black">✕</button>
        </header>
        {assistOn && (
          <div data-rhythm-buddy-tabs role="tablist" className="mb-2 flex gap-1.5">
            {[['masu', '🎵 マスモン'], ['assistant', '🎤 助手']].map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tabNow === id} data-rhythm-buddy-tab={id} onClick={() => setTab(id)}
                className={`min-h-[40px] flex-1 rounded-xl text-[13px] font-black ${tabNow === id ? 'border-2 border-pink-300 bg-pink-500/25 text-pink-100' : 'border border-white/10 bg-slate-800 text-slate-300'}`}>{label}</button>
            ))}
          </div>
        )}
        <RhythmBuddyAllowance freeLeft={freeLeft} tickets={tickets} className="mb-1 text-slate-200" />
        {/* 言葉の切れ目で折る(320幅で「呼べま／す」「あ／と」と折れていた・2026-10-26) */}
        {tabNow === 'assistant'
          ? <p data-rhythm-assist-note className={`mb-2 text-[10px] font-bold leading-relaxed text-slate-400 ${picks.length ? 'landscape:hidden' : ''}`} style={JA_WRAP_STYLE}>{jaWrap('助手をえらんで、CPUとしてこの部屋に呼べます。回数はマスモンと同じです(1日3回までは無料、そのあとはセッション券を1枚使います)。')}</p>
          : <p className={`mb-2 text-[10px] font-bold leading-relaxed text-slate-400 ${picks.length ? 'landscape:hidden' : ''}`} style={JA_WRAP_STYLE}>
          {jaWrap(`マスモンをえらんで、CPUとしてこの部屋に呼べます。部屋に空きがあるだけ、何体でも呼べます(1体につき1回)。部屋にいるあいだは何曲でも一緒に遊びます。1日${RHYTHM_BUDDY_FREE_PER_DAY}回までは無料、そのあとはセッション券を1枚使います。`)}
        </p>}
        {showMultiBar && !roomy && <div className="hidden landscape:mt-auto landscape:block">{multiBar}</div>}
        </div>
        {tabNow === 'assistant'
          ? (
            <div className="flex min-h-0 flex-1 flex-col">
              {refused && refused.id && (
                <p data-rhythm-assist-refused={refused.id} className="mb-2 shrink-0 rounded-xl border border-indigo-300/50 bg-indigo-950/70 px-2 py-1 text-[11px] font-black leading-snug text-indigo-100" style={JA_WRAP_STYLE}>
                  {jaWrap(`💤 ${rhythmAssistSessionName(refused.id)}${refused.line ? `「${refused.line}」……来てくれませんでした` : 'は起きませんでした'}(回数は使っていません)。もう1度呼ぶと、起きやすくなります`)}
                </p>
              )}
              <RhythmAssistSessionPicker assistants={assistants} calledIds={calledIds} guideAssistantId={guideAssistantId} picked={pickedAssistantIds} onToggle={(id) => togglePick('assistant', id)} roomy={roomy} />
            </div>
          )
          : (
        <div className="flex min-h-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto">
          {detail
            ? <RhythmBuddyDetail masu={detail} mon={state.mons[detail.id]} dayKey={dayKey} songName={songName} ownerName={breederName} onBack={() => setDetailId('')} />
            : masuPicker
              ? <div data-rhythm-buddy-picker>
                {masuPicker.renderSortFilterBar({ singleType: true })}
                {masuPicker.entries.length === 0
                  ? <p className="py-6 text-center text-[12px] font-bold text-slate-400">{helpWrap((masuMons || []).length ? '表示設定に当てはまるマスモンがいません' : 'マスモンがまだいません。モンヒロバトルのランを終えて、勇者モンをマスモンに登録すると、ここに並びます')}</p>
                  : <div className="grid grid-cols-3 gap-2.5 pb-4">
                    {masuPicker.entries.map((e) => (
                      <button key={e.key} type="button" data-rhythm-buddy-card data-picked={isPicked('masu', e.masu.id) ? '1' : undefined} onClick={() => togglePick('masu', e.masu.id)} style={masuPicker.cardStyle}
                        className={`relative ${masuPicker.cardClass} ${isPicked('masu', e.masu.id) ? 'border-lime-300 bg-slate-800' : 'border-white/10 bg-slate-900'}`}>
                        {/* 選んだ数は下の札だけで見せる。札には順番の数字ではなく印だけ(点検 N29) */}
                        {isPicked('masu', e.masu.id) && <b className="absolute right-1 top-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-lime-400 text-[12px] font-black text-slate-950">✓</b>}
                        {masuPicker.renderCardBody({
                          masu: e.masu, base: e.base, nameBand: true,
                          status: calledIds.includes(e.masu.id) ? <span className="rounded-full bg-lime-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">呼んでいる</span> : null,
                        })}
                      </button>
                    ))}
                  </div>}
              </div>
              : <div className="space-y-2">{listControls.bar}<RhythmBuddyList masuMons={masuMons} state={state} dayKey={dayKey} onOpen={setDetailId} onPick={choose} busy={busy} canPay={canPay} calledIds={calledIds} settings={listControls.settings} /></div>}
        </div>
        {listControls.sheet}
        {!masuPicker && !canPay && <p data-rhythm-buddy-empty className="mt-2 break-keep text-[11px] font-black text-rose-300">今日の無料ぶんを使い切りました。セッション券があれば呼べます</p>}
        </div>
          )}
        </div>
        {/* まとめて呼ぶ帯(縦と PC は窓の下端・横のスマホは左の列の下) */}
        {showMultiBar && <div className={roomy ? '' : 'landscape:hidden'}>{multiBar}</div>}
      </section>
    </div>
  );
}

// 画面: マスモン一覧(モンヒロビート)。M/B管理と、モンヒロビートのモードえらびから開く
const RHYTHM_MASU_BEAT_LOOK = `/* ビートLv: モード選びから来た時だけ。M/B管理側とセッション中の一覧には適用しない。 */
[data-masu-beat][data-monbeat-buddy-look]{
 --buddy-ink:#f2ecff;--buddy-surface:#161227;--buddy-rule:#55506e;--buddy-key:#9ff5fc;--buddy-quiet:#c6bbd8;
 color:var(--buddy-ink);background:#110d21;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-list-bar] button{
 min-height:44px;min-width:44px;background:#1d1831 none;color:#e8e0f5;
 border-radius:0;border-color:transparent;border-bottom-color:#8b7fa5;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-list-bar] button:active{
 background:#2c2540;border-bottom-color:var(--buddy-key);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-list-bar] [data-rhythm-buddy-view-toggle]{
 border-inline-start-color:#655e7b;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row].mh-mb-card{
 min-height:64px;border-radius:0;border:0;border-bottom:1px solid var(--buddy-rule);
 background:var(--buddy-surface) none;box-shadow:none;color:var(--buddy-ink);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button{
 min-height:48px;min-width:44px;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button >span:first-of-type >small:first-of-type{
 color:var(--buddy-key);font-variant-numeric:tabular-nums;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button >span:first-of-type >small:last-of-type{
 color:var(--buddy-quiet);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row] >button >span[aria-label]{
 border-left:1px solid #5a516c;padding-inline-start:6px;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-cards] [data-rhythm-buddy-card] >button{
 border-radius:2px;border-color:#665c7a;background:#1f1832 none;
 box-shadow:inset 0 -3px #100c1d;color:var(--buddy-ink);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-card] >button >small{
 color:var(--buddy-key);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child{
 background:#241b39;border-radius:1px;border-color:#635879;border-left:3px solid #a9e9f7;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>small:first-of-type{
 color:var(--buddy-key);font-size:17px;font-variant-numeric:tabular-nums;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>span,
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>span>span{
 border-radius:1px;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:first-child>div>span>span{
 background:var(--buddy-key);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >section:not([data-rhythm-buddy-seed]),
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] >div:nth-of-type(2)>section{
 background:#1b162c;border:0;border-radius:0;box-shadow:inset 0 -1px var(--buddy-rule);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] :is(h4,dt,small.text-slate-500){
 color:var(--buddy-quiet);
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] :is([data-rhythm-buddy-traits-toggle],[data-rhythm-buddy-songs-all]){
 min-height:44px;border-radius:0;border-bottom:1px solid #8a7a9b;background:#211832;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-detail] [data-rhythm-buddy-seed]{
 border-radius:2px;
}
[data-masu-beat][data-monbeat-buddy-look] button:focus-visible{outline:2px solid var(--buddy-key);outline-offset:-3px}

[data-masu-beat][data-monbeat-buddy-look]>.mh-screen-head>div>h2{
 color:var(--buddy-ink);font-style:normal;
}
[data-masu-beat][data-monbeat-buddy-look]>.mh-screen-head>button{
 min-height:44px;background:none;border-radius:0;border-color:transparent;border-inline-end-color:#625575;box-shadow:none;color:#eee8f7;
}
[data-masu-beat][data-monbeat-buddy-look] [data-mb-hero].mhp-hero{
 border-color:#6e6183;border-radius:2px;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] .mhp-hero-plate.wood{
 background:#16142deb;color:#eee8f7;border:1px solid #80788d;border-inline-start:3px solid #9ff5fc;border-radius:0;box-shadow:none;
}
[data-masu-beat][data-monbeat-buddy-look] .mhp-hero-plate.wood .mh-mb-plate-ink{
 color:#eee8f7!important;
}
[data-masu-beat][data-monbeat-buddy-look] [data-rhythm-buddy-row].is-tap::after{
 width:10px;height:10px;background:#aba6c8;clip-path:polygon(100% 0,100% 100%,0 100%);
}
[data-masu-beat][data-monbeat-buddy-look] .mhp-hero-plate.wood .mh-mb-plate-ink :is(b,span,p){
 color:#eee8f7!important;
}`;

function MasuBeatScreen({ monbeatLook = false, masuMons = [], songs = [], tickets = 0, onBack, backLabel = 'M/B管理へ戻る', breederName = '', seeds = 0, onUseTraitSeed = null }) {
  const state = useRhythmBuddyState();
  const dayKey = useRhythmBuddyDayKey();
  const [detailId, setDetailId] = React.useState('');
  const freeLeft = rhythmBuddyFreeLeft(state, dayKey);
  const detail = detailId ? (masuMons || []).find((x) => x && x.id === detailId) : null;
  const songName = (id) => { const song = (songs || []).find((x) => x.songId === id); return song ? rhythmSongFullName(song) : '(曲)'; };
  const listControls = useRhythmBuddyListControls();
  return (
    <div data-mh-screen data-masu-beat data-monbeat-buddy-look={monbeatLook ? "1" : undefined} className={SCREEN_SHELL_CLASS}>
      {monbeatLook && <style data-monbeat-beatlv-skin>{RHYTHM_MASU_BEAT_LOOK}</style>}
      {/* 横画面は、根の直下の子を「左の列(見出し・説明・並べ替え)」と「右の列(スクロールする一覧)」へ振り分ける
          (index.html の [data-mh-screen]:has(> .mh-scroll))。一覧だけを右の列へ入れ、広く使う。
          以前は説明も並べ替えも一覧と同じ入れ物に入れて max-w-md にしたため、左の列が空いて右が狭く、文字や札が切れた */}
      {/* 見た目(2026-12-06 r1206-006 束3): 320 幅で2行に折れていた名前を「マスモン一覧」+ 補足の1語に(バトルの一覧と同じ)。
          2行の補足と3行の説明の札を、牧場の絵の帯と木の札(今日の無料・セッション券)+ 1行の説明に */}
      <ScreenHead title="マスモン一覧" accent="text-lime-300" note="モンヒロビート" onBack={detail ? () => setDetailId('') : onBack} backLabel={detail ? '一覧へ戻る' : backLabel} />
      {!detail && <MbBand plate={<span className="mh-mb-plate-ink"><RhythmBuddyAllowance freeLeft={freeLeft} tickets={tickets} /></span>} />}
      {!detail && <ScreenLead>マルチに呼ぶと一緒に演奏し、ビートLvが育ちます</ScreenLead>}
      {!detail && <div className="mb-2 shrink-0">{listControls.bar}</div>}
      <div className={`w-full ${SCREEN_LIST_CLASS}`}>
        {detail
          ? <RhythmBuddyDetail masu={detail} mon={state.mons[detail.id]} dayKey={dayKey} songName={songName} ownerName={breederName} onBack={() => setDetailId('')} seeds={seeds} onUseSeed={onUseTraitSeed} />
          : <RhythmBuddyList masuMons={masuMons} state={state} dayKey={dayKey} onOpen={setDetailId} settings={listControls.settings} />}
      </div>
      {listControls.sheet}
    </div>
  );
}

// 結果画面で、呼んだマスモンを育てる(1ライブ1回。同じ回は2度数えない)。育ったことを短く見せる
function RhythmBuddyGrowth({ masu, round, songId, diffId, durationMs, teamRank, score = 0, maxScore = 0, chartLevel = 0, humans = 1 }) {
  const [shown, setShown] = React.useState(null);
  React.useEffect(() => {
    if (!masu || !round) return undefined;
    let alive = true;
    let outcome = null;
    const dayKey = rhythmBuddyDayKey(Date.now());
    RHYTHM_BUDDY_STORE.update((st) => {
      const moodId = rhythmBuddyMood(masu.id, dayKey, st.mons[masu.id]).id;
      const r = rhythmBuddyApplyLive(st.mons[masu.id], { round, songId, diffId, durationMs, teamRank, dayKey, lean: rhythmBuddyBornOf(masu.id, masu.baseId, st.mons[masu.id]), nowMs: Date.now(), score, maxScore, chartLevel, humans, moodId });
      if (!r.gain) return null;
      outcome = r;
      return { ...st, mons: { ...st.mons, [masu.id]: r.mon } };
    }).then(() => { if (alive && outcome) { setShown(outcome); if (typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.noteBuddyGrowth) RHYTHM_MULTI.noteBuddyGrowth(masu.id, outcome); } });
    return () => { alive = false; };
  }, [masu && masu.id, round]);
  if (!shown || !masu) return null;
  const level = rhythmBuddyLevelInfo(shown.mon.exp).level;
  const trait = shown.traitNew ? rhythmBuddyTraitOf(shown.traitNew) : null;
  return (
    // だれに入ったかを「◯◯に」で書き、縦では字を大きくする(点検 N43)
    <p data-rhythm-buddy-growth className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-lime-300/40 bg-lime-950/60 px-2 py-0.5 text-[10px] font-black leading-tight text-lime-100 [@media(orientation:portrait)_and_(min-height:700px)]:px-2.5 [@media(orientation:portrait)_and_(min-height:700px)]:py-1.5 [@media(orientation:portrait)_and_(min-height:700px)]:text-[12px] [[data-mh-view-rotation=true]_&]:px-2 [[data-mh-view-rotation=true]_&]:py-0.5 [[data-mh-view-rotation=true]_&]:text-[10px]">
      <span className="max-w-full truncate">🎵 {rhythmBuddyMasuName(masu)}に</span>
      <span className="text-lime-300">経験値+{shown.gain}</span>
      {shown.levelUp > 0 && <span data-rhythm-buddy-levelup className="rounded bg-amber-300 px-1 text-slate-950">ビートLv.UP! Lv.{level}</span>}
      {shown.familiarUp && <span className="text-amber-200">この曲の得意度+1</span>}
      {trait && <span className="text-pink-200">性格が「{trait.label}」になった!</span>}
    </p>
  );
}

// ==================== マスモンランキング(モンヒロビート・2026-10-07) ====================
// マスモン1体ごとの「ビートLv」と「難易度ごとの最高スコア」の順位。血統は関係なく、そのマスモンの名前と見た目(染色つき)で並べる。
// 中身は rhythm_buddy_ranks(39-rhythm-buddy-rank-api.jsx)。テーブルがまだ無いときは「準備中」と出す。
const RHYTHM_BUDDY_RANK_CACHE_MS = 20000;
const rhythmBuddyRankCache = new Map();
// 行を押すと開く、そのマスモンの詳しい画面(ランキングの行に入っている中身だけで出す。通信は増やさない)
function RhythmBuddyRankDetail({ entry, onClose, renderBreederIcon = null, songName }) {
  const base = ALL_PLAYER_MONSTERS[entry.monsterId];
  return (
    <div data-rhythm-buddy-rank-detail className="absolute inset-0 z-20 flex flex-col gap-2 overflow-y-auto bg-slate-950 p-3">
      <div className="flex items-center gap-2">
        <button data-rhythm-buddy-rank-detail-back type="button" aria-label="一覧へ戻る" onClick={onClose} className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300">←</button>
        <b className="min-w-0 flex-1 truncate text-base font-black text-lime-100">{entry.monName}</b>
      </div>
      <div className="flex flex-col items-center gap-3 landscape:flex-row landscape:items-start">
        <span className="relative block h-40 w-40 shrink-0 overflow-hidden rounded-2xl border border-lime-300/40 bg-slate-900 landscape:h-36 landscape:w-36">
          <DyedMonsterImage artRoom={1} baseId={entry.monsterId} src={masuDisplayImageUrl(base)} alt="" masuColors={entry.colors} draggable={false} className="h-full w-full object-contain" />
        </span>
        <div className="min-w-0 flex-1 space-y-2 self-stretch">
          <div className="flex items-center gap-2">
            {renderBreederIcon ? renderBreederIcon({ userName: entry.userName, icon: entry.icon, profileFrame: entry.profileFrame, breederId: entry.breederId }) : null}
            <span className="min-w-0 flex-1 leading-tight"><small className="block text-[10px] font-bold text-slate-400">ブリーダー</small><b className="block truncate text-sm font-black text-white">{entry.userName}</b></span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            {[['ビートLv', `Lv.${entry.beatLevel}`], ['経験値', entry.beatExp.toLocaleString()], ['ライブ', `${entry.lives}回`]].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-white/10 bg-slate-900 px-1 py-1.5"><small className="block text-[9px] font-bold text-slate-400">{k}</small><b className="block text-sm font-black text-lime-200">{v}</b></div>
            ))}
          </div>
        </div>
      </div>
      <section data-rhythm-buddy-rank-detail-scores className="rounded-2xl border border-lime-300/25 bg-slate-900/80 p-2">
        <b className="mb-1 block text-[12px] font-black text-lime-100">難易度別の最高スコア</b>
        <ul className="space-y-1">
          {rhythmBuddyShownDiffIds().map((id) => (
            <li key={id} className="flex items-center gap-2 text-[11px] font-bold">
              <span className="w-16 shrink-0 text-slate-400">{rhythmBuddyDiffShort[id]}</span>
              {entry.scores[id]
                ? <><b className="shrink-0 font-black text-lime-200">{entry.scores[id].toLocaleString()}点</b><span className="min-w-0 flex-1 truncate text-slate-400">{songName(entry.songs[id]) || ''}</span></>
                : <span className="text-slate-600">まだ記録がありません</span>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
// onGoRoom … 新しい見た目で、だれも載っていない時に出す「マルチの部屋へ」(総点検18位)
function RhythmBuddyRankingBoard({ renderBreederIcon = null, selfName = '', onClose = null, friendIds = null, onGoRoom = null }) {
  const [kind, setKind] = React.useState('level');
  const [diffId, setDiffId] = React.useState('MASTER');
  const [state, setState] = React.useState({ status: 'loading', entries: [] });
  const [selfId, setSelfId] = React.useState('');
  const [retry, setRetry] = React.useState(0);
  const [detail, setDetail] = React.useState(null);
  const [friendOnly, setFriendOnly] = React.useState(false);
  React.useEffect(() => { let alive = true; ensureBreederId().then((id) => { if (alive && typeof id === 'string') setSelfId(id); }).catch(() => {}); return () => { alive = false; }; }, []);
  const cacheKey = kind === 'score' ? `score:${diffId}` : 'level';
  React.useEffect(() => {
    let alive = true;
    const hit = rhythmBuddyRankCache.get(cacheKey);
    if (hit) setState({ status: 'ready', entries: hit.entries });
    else setState({ status: 'loading', entries: [] });
    if (hit && Date.now() - hit.at < RHYTHM_BUDDY_RANK_CACHE_MS) return () => { alive = false; };
    sbFetchRhythmBuddyRanks(kind, diffId).then((entries) => {
      if (!alive) return;
      if (entries == null) { setState({ status: 'missing', entries: [] }); return; }
      rhythmBuddyRankCache.set(cacheKey, { at: Date.now(), entries });
      setState({ status: 'ready', entries });
    }).catch(() => { if (alive && !hit) setState({ status: 'error', entries: [] }); });
    return () => { alive = false; };
  }, [cacheKey, retry]);
  const songName = (id) => { const song = (typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS : []).find((x) => x.songId === id); return song ? rhythmSongFullName(song) : ''; };
  // 上位50。フレンドだけのときは、取ってきた中からフレンドと自分のマスモンに絞ってから50に切る
  const friendSet = new Set(Array.isArray(friendIds) ? friendIds : []);
  const shown = (friendOnly ? state.entries.filter((e) => (e.breederId && (friendSet.has(e.breederId) || e.breederId === selfId)) || (!e.breederId && e.userName === selfName)) : state.entries).slice(0, RHYTHM_BUDDY_RANK_SHOW_LIMIT);
  const chip = (on) => `min-h-[36px] shrink-0 rounded-full border px-3 text-[11px] font-black ${on ? 'border-lime-300 bg-lime-500/25 text-lime-100' : 'border-white/10 bg-slate-900 text-slate-400'}`;
  const rfb = homeRefreshOn(); // 新しい見た目(公開の印が入の時だけ)。順位は円盤石に数字を刻む
  const medal = (i) => (rfb ? String(i + 1) : i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : String(i + 1));
  return (
    <div data-rhythm-buddy-ranking className="relative flex min-h-0 flex-1 flex-col gap-2 p-3">
      <div className="flex items-center gap-2">
        {onClose && <button data-rhythm-buddy-ranking-back type="button" aria-label="戻る" onClick={onClose} className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300">←</button>}
        <div className="min-w-0 flex-1 leading-tight">
          <b className="block truncate text-base font-black text-white">マスモンランキング</b>
          <small className="block text-[10px] font-bold text-slate-400">モンヒロビートで育てたマスモンの順位です</small>
        </div>
      </div>
      <div className="flex gap-1.5 overflow-x-auto">
        <button type="button" data-rhythm-buddy-ranking-tab="level" data-rbt-on={rfb && kind === 'level' ? '1' : undefined} onClick={() => setKind('level')} className={chip(kind === 'level')}>ビートLv</button>
        <button type="button" data-rhythm-buddy-ranking-tab="score" data-rbt-on={rfb && kind === 'score' ? '1' : undefined} onClick={() => setKind('score')} className={chip(kind === 'score')}>最高スコア</button>
      </div>
      {Array.isArray(friendIds) && friendIds.length > 0 && (
        <div className="flex gap-1.5">
          <button type="button" data-rhythm-buddy-ranking-friends aria-pressed={friendOnly} onClick={() => setFriendOnly((v) => !v)} className={chip(friendOnly)}>フレンドだけ</button>
        </div>
      )}
      {kind === 'score' && (
        <div data-rhythm-buddy-ranking-diffs className="flex gap-1.5 overflow-x-auto">
          {rhythmBuddyShownDiffIds().map((id) => <button key={id} type="button" data-rbt-diff={rfb ? id : undefined} data-rbt-on={rfb && diffId === id ? '1' : undefined} onClick={() => setDiffId(id)} className={chip(diffId === id)}>{rhythmBuddyDiffShort[id]}</button>)}
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-1.5 overflow-y-auto">
        {state.status === 'loading' && <p className="py-8 text-center text-sm font-bold text-slate-400">読み込み中…</p>}
        {state.status === 'missing' && (rfb ? <RefreshBeatEmpty data-rhythm-buddy-ranking-missing mon="golem" dim title="マスモンランキングは準備中です" note="もうしばらくお待ちください"/> : <p data-rhythm-buddy-ranking-missing className="py-8 text-center text-sm font-bold text-amber-200">マスモンランキングは準備中です</p>)}
        {state.status === 'error' && rfb && <RefreshBeatEmpty mon="suezo" dim title="読み込めませんでした" note="電波の良い場所でお試しください" act="もう1度読み込む" onAct={() => { rhythmBuddyRankCache.delete(cacheKey); setRetry((n) => n + 1); }}/>}
        {state.status === 'error' && !rfb && (
          <div className="py-8 text-center">
            <p className="text-sm font-bold text-amber-200">ランキングを読み込めませんでした</p>
            <button type="button" onClick={() => { rhythmBuddyRankCache.delete(cacheKey); setRetry((n) => n + 1); }} className="mt-2 min-h-[44px] rounded-xl bg-slate-800 px-4 text-sm font-black">もう1度読み込む</button>
          </div>
        )}
        {state.status === 'ready' && shown.length === 0 && rfb && (friendOnly
          ? <RefreshBeatEmpty data-rhythm-buddy-ranking-empty mon="ham" title="フレンドのマスモンは、まだ載っていません" act="全員の順位を見る" onAct={() => setFriendOnly(false)}/>
          : <RefreshBeatEmpty data-rhythm-buddy-ranking-empty mon="ham" title="まだ記録がありません" note="マルチの部屋でマスモンを呼んで、育ててみましょう" act="マルチの部屋へ" onAct={onGoRoom}/>)}
        {state.status === 'ready' && shown.length === 0 && !rfb && <p className="py-8 text-center text-sm font-bold text-slate-400">{helpWrap(friendOnly ? 'フレンドのマスモンは、まだ載っていません' : 'まだ記録がありません。マルチの部屋でマスモンを呼んで、育ててみましょう')}</p>}
        {state.status === 'ready' && shown.map((e, i) => {
          const base = ALL_PLAYER_MONSTERS[e.monsterId];
          const mine = (selfId && e.breederId === selfId) || (!e.breederId && !!selfName && e.userName === selfName);
          const score = e.scores[diffId] || 0;
          const sub = kind === 'score' ? (songName(e.songs[diffId]) || '') : `${e.lives}ライブ`;
          return (
            <article key={`${e.breederId || e.userName}-${e.individualId}`} data-rhythm-buddy-ranking-row={i + 1} data-mine={mine ? '1' : undefined}
              role="button" tabIndex={0} aria-label={`${e.monName}の詳しい画面を開く`} onClick={() => setDetail(e)}
              onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); setDetail(e); } }}
              className={`grid cursor-pointer grid-cols-[28px_32px_44px_minmax(0,1fr)_auto] items-center gap-2 rounded-xl border p-2 active:scale-[.99] ${mine ? 'border-lime-300/70 bg-lime-500/10' : i === 0 ? 'border-amber-500/50 bg-amber-500/10' : 'border-white/5 bg-slate-900'}${rfb ? ' rbt-line rbt-buddy' : ''}`} data-rbt-mine={rfb && mine ? '1' : undefined} data-rbt-kind={rfb ? kind : undefined}>
              <b className={`text-center text-sm font-black text-slate-200${rfb ? ' rbt-no' : ''}`}>{medal(i)}</b>
              {renderBreederIcon ? renderBreederIcon({ userName: e.userName, icon: e.icon, profileFrame: e.profileFrame, breederId: e.breederId }) : <span aria-hidden="true" className="text-lg">👤</span>}
              <span className="relative block h-11 w-11 overflow-hidden rounded-lg bg-slate-800">
                <DyedMonsterImage artRoom={1} baseId={e.monsterId} src={masuDisplayImageUrl(base)} alt="" masuColors={e.colors} draggable={false} className="h-full w-full object-contain" />
              </span>
              <span className="min-w-0 leading-tight">
                <b className="block truncate text-[13px] font-black text-white">{rfb ? <RbtFit>{e.monName}</RbtFit> : e.monName}</b>
                <small className="block truncate text-[10px] font-bold text-slate-400">{rfb ? <RbtFit>{`${e.userName}${mine ? '(あなた)' : ''}`}</RbtFit> : <>{e.userName}{mine ? '(あなた)' : ''}</>}</small>
                {sub && <small className="block truncate text-[10px] font-bold text-slate-500">{sub}</small>}
              </span>
              <b className="text-right text-base font-black leading-tight text-lime-200">
                {kind === 'score' ? <>{rfb ? <span>{score.toLocaleString()}</span> : score.toLocaleString()}<small className="block text-[9px] font-bold text-slate-400">点</small></> : <>{rfb ? <span>Lv.{e.beatLevel}</span> : <>Lv.{e.beatLevel}</>}<small className="block text-[9px] font-bold text-slate-400">{e.beatExp.toLocaleString()}EXP</small></>}
              </b>
            </article>
          );
        })}
      </div>
      {detail && <RhythmBuddyRankDetail entry={detail} onClose={() => setDetail(null)} renderBreederIcon={renderBreederIcon} songName={songName} />}
    </div>
  );
}

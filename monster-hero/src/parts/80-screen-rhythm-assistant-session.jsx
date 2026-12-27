// ===== モンヒロビート「助手とのセッション」の保存と画面(呼ぶシートの助手のタブ・結果の行・部屋の中の頭の振り分け) =====
// 設計の正本: docs/progress/beat-assistant-session/PLAN.md。計算は 33-rhythm-assistant-session.jsx(純粋)。
// 部屋の中の動きはマスモンの作り(77-screen-rhythm-multi.jsx の cpus・80-screen-rhythm-buddy.jsx の頭)をそのまま使い、
// 助手は masuId を 'as:<助手id>' にして見分ける。回数・控えはマスモンと同じ mh_rhythm_buddy_v1(控えに kind・assistantId を足す)。
// ★公開の印 RELEASE_FLAGS.rhythmAssistantSession の後ろ(rhythmAssistSessionEnabled)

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

// 助手とのセッションの保存の窓口
const RHYTHM_ASSIST_SESSION_STORE = rhythmBuddyMakeStore(RHYTHM_ASSIST_SESSION_KEY, rhythmAssistSessionNormalize);
const useRhythmAssistSessionState = () => {
  const [state, setState] = React.useState(() => RHYTHM_ASSIST_SESSION_STORE.get());
  React.useEffect(() => {
    const off = RHYTHM_ASSIST_SESSION_STORE.subscribe(setState);
    void RHYTHM_ASSIST_SESSION_STORE.load();
    return off;
  }, []);
  return state;
};
const rhythmAssistSessionWho = (assistantId) => (typeof assistantById === 'function' ? assistantById(assistantId) : null);
// 好きな曲の名前(曲の別の版は1つにまとめる。一覧に無い曲は出さない)
const rhythmAssistSessionLikedNames = (assistantId) => {
  const t = RHYTHM_ASSIST_SESSION_TASTE[assistantId];
  const songs = typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS : [];
  return t ? t.like.map((ids) => { const song = songs.find((x) => x && ids.includes(x.songId)); return song ? String(song.displayName || '') : ''; }).filter(Boolean) : [];
};
const rhythmAssistSessionName = (assistantId) => { const who = rhythmAssistSessionWho(assistantId); return String((who && who.name) || '助手').slice(0, 12); };

// プレイヤーの呼び方(2026-11-07 社長「ブリーダーとか呼び方がおかしい」・docs/rules/CALL_NAMES.md)。
// 台詞の {name} を、話す助手のいまの呼び方(仲良し度の段・性別・自分で決めた呼び方)に置きかえる。
// 名前・助手ごとの仲良し度 Lv・呼び方は本体(60-app)が rhythmAssistSessionSetCall で渡す(保存しない)
const RHYTHM_ASSIST_SESSION_CALL = { name: '', levelOf: null, styleOf: null };
const rhythmAssistSessionSetCall = (c) => { Object.assign(RHYTHM_ASSIST_SESSION_CALL, c || {}); };
const rhythmAssistSessionSpeak = (assistantId, text) => {
  const c = RHYTHM_ASSIST_SESSION_CALL;
  let lv; try { lv = typeof c.levelOf === 'function' ? c.levelOf(assistantId) : undefined; } catch (_) { lv = undefined; }
  let style = null; try { style = typeof c.styleOf === 'function' ? c.styleOf(assistantId) : null; } catch (_) { style = null; }
  return typeof assistantSpeakText === 'function' ? assistantSpeakText(text, c.name, lv, style, assistantId) : String(text || '').replace(/\{name\}/g, c.name || 'キミ');
};
// 台詞は 33-rhythm-assistant-session-lines.jsx(docs/progress/beat-assistant-session/lines/*.txt から生成)。
// 助手ごとに直近に言った台詞を覚えて避ける(保存しない)。同じ曲で同じ台詞を出さないため
const RHYTHM_ASSIST_SESSION_RECENT = new Map();
const RHYTHM_ASSIST_SESSION_RECENT_KEEP = 12;
// 場面の台詞を1つ選ぶ。[表情, 台詞]。無ければ null
const rhythmAssistSessionPickLine = (assistantId, scene, rand = Math.random) => {
  const table = typeof RHYTHM_ASSIST_SESSION_SOLO_LINES !== 'undefined' ? RHYTHM_ASSIST_SESSION_SOLO_LINES[assistantId] : null;
  const list = table && Array.isArray(table[scene]) ? table[scene] : [];
  if (!list.length) return null;
  const recent = RHYTHM_ASSIST_SESSION_RECENT.get(assistantId) || [];
  const fresh = list.filter((x) => !recent.includes(x[1]));
  const pool = fresh.length ? fresh : list;
  const hit = pool[Math.floor(rand() * pool.length)];
  RHYTHM_ASSIST_SESSION_RECENT.set(assistantId, [hit[1], ...recent.filter((t) => t !== hit[1])].slice(0, RHYTHM_ASSIST_SESSION_RECENT_KEEP));
  return [hit[0], rhythmAssistSessionSpeak(assistantId, hit[1])];
};
// 好きな曲・苦手な曲の結果の専用(曲の別の版も同じ曲として探す)
const rhythmAssistSessionSongScene = (assistantId, songId) => {
  const table = typeof RHYTHM_ASSIST_SESSION_SOLO_LINES !== 'undefined' ? RHYTHM_ASSIST_SESSION_SOLO_LINES[assistantId] : null;
  if (!table || !songId) return '';
  if (table[`song:${songId}`]) return `song:${songId}`;
  const t = RHYTHM_ASSIST_SESSION_TASTE[assistantId];
  const family = t ? [...t.like.find((ids) => ids.includes(songId)) || [], ...(t.dislike.includes(songId) ? t.dislike : [])] : [];
  const key = family.map((id) => `song:${id}`).find((k) => table[k]);
  return key || '';
};
const rhythmAssistSessionRatio = (score, diffId) => {
  const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === diffId);
  return Number(score) / ((diffDef && diffDef.maxScore) || 1000000);
};
// 部屋のチャットで話すひとこと(cpuBrain.talk の助手の分)。kind は部屋(77)が渡す場面の名前
//   join … 部屋に来た / pick・song … 曲が決まった(はじめて・好き・苦手) / result … 自分の結果(MVP のときだけ話す)
//   reactResult … 呼んだ人の結果(フル コン・高い・ふつう・低い・好きな曲の専用・苦手を乗りこえた) / lvUp・likeUp … 育った
// オプション「助手のひとこと」: 切る … 何も言わない / 少なめ … 来たとき・MVP・フルコン・演奏中のサビだけ
const RHYTHM_ASSIST_SESSION_FEW_KINDS = Object.freeze(['join', 'climax']);
const rhythmAssistSessionTalk = ({ assistantId, kind, songId = '', score = 0, diffId = '', mvp = false, fc = 0, quit = false, rand = Math.random }) => {
  const mode = RHYTHM_ASSIST_SESSION_STORE.get().talk;
  if (mode === 'off') return '';
  if (mode === 'few' && !RHYTHM_ASSIST_SESSION_FEW_KINDS.includes(kind) && !(kind === 'result' && mvp) && !(kind === 'reactResult' && Number(fc) > 0)) return '';
  const say = (scene) => { const hit = rhythmAssistSessionPickLine(assistantId, scene, rand); return hit ? hit[1] : ''; };
  const roomSong = () => {
    const v = typeof RHYTHM_MULTI !== 'undefined' ? RHYTHM_MULTI.view() : null;
    return (v && v.room && v.room.songId) || '';
  };
  // セッションLv.50・80・100 で開く特別な台詞の束。部屋に来たとき・呼んだ人の結果のときに、ときどき(3割)
  const special = () => {
    const lv = rhythmAssistSessionLevel(RHYTHM_ASSIST_SESSION_STORE.get(), assistantId);
    const open = [[100, 'sp100'], [80, 'sp80'], [50, 'sp50']].filter(([n]) => lv >= n).map(([, sc]) => sc);
    return open.length && rand() < 0.3 ? say(open[Math.floor(rand() * open.length)]) : '';
  };
  if (kind === 'join') { if (RHYTHM_ASSIST_SESSION_WAKE.woke.delete(assistantId)) { const w = say('woke'); if (w) return w; } return special() || say('join'); }
  if (kind === 'combo' || kind === 'miss' || kind === 'climax' || kind === 'last') return say(kind);
  if (kind === 'lvUp') return say('levelup');
  if (kind === 'likeUp') return say('likeup');
  if (kind === 'pick' || kind === 'song') {
    if (!songId) return '';
    // 曲が決まったとき(song)、セッションLv.75 からは聞きどころを話す
    if (kind === 'song' && rhythmAssistSessionLevel(RHYTHM_ASSIST_SESSION_STORE.get(), assistantId) >= RHYTHM_ASSIST_SESSION_LISTEN_LEVEL && rand() < 0.7) {
      const listen = say(`listen:${rhythmAssistSessionListenBase(songId)}`);
      if (listen) return listen;
    }
    const taste = rhythmAssistSessionTaste(assistantId, songId);
    if (taste === 'like') return say('like');
    if (taste === 'dislike') return say('dislike');
    const mon = rhythmAssistSessionMon(RHYTHM_ASSIST_SESSION_STORE.get(), assistantId);
    return !(mon.songs && mon.songs[songId]) && rand() < 0.6 ? say('first') : '';
  }
  if (kind === 'result') return mvp ? say('mvp') : '';
  if (kind === 'reactResult') {
    if (quit) return '';
    const sp = mode === 'few' ? '' : special();
    if (sp) return sp;
    const sid = songId || roomSong();
    // 好きな曲・苦手な曲の専用の場面。名前を special にすると、上の special() がこの塊の const を指して
    // 「初期化の前に使った」エラーになり、結果への反応が毎回黙っていた(2026-11-28 r1126-111)
    const songScene = rhythmAssistSessionSongScene(assistantId, sid);
    if (songScene && rand() < 0.5) return say(songScene);
    if (rhythmAssistSessionTaste(assistantId, sid) === 'dislike' && rand() < 0.5) return say('overcome');
    if (Number(fc) > 0) return say('fc');
    const ratio = rhythmAssistSessionRatio(score, diffId);
    return say(ratio >= 0.9 ? 'high' : ratio < 0.7 ? 'low' : 'mid');
  }
  return '';
};

// 部屋の中の「頭」を助手にも効くように包む。masuId が 'as:…' のときだけ助手の計算へ回し、ほかはマスモンのまま
const rhythmAssistSessionWrapBrain = (brain, songs) => ({
  ...brain,
  play(args) {
    const aid = rhythmAssistSessionIdOf(args && args.masuId);
    if (!aid) return brain.play(args);
    const { songId, diffId, humans = 1 } = args;
    const song = (songs || []).find((x) => x.songId === songId);
    const chart = song && song.difficulties ? song.difficulties[diffId] : null;
    const totalNotes = chart ? (Number(chart.totalNotes) > 0 ? Number(chart.totalNotes) : Array.isArray(chart.notes) ? chart.notes.length : 300) : 300;
    const diffDef = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === diffId);
    return rhythmAssistSessionPlay({
      state: RHYTHM_ASSIST_SESSION_STORE.get(), assistantId: aid, songId, diffId, totalNotes, maxScore: diffDef ? diffDef.maxScore : 1000000,
      durationMs: (chart && Number(chart.durationMs)) || (song ? Number(song.playDurationMs) || 0 : 0), rand: Math.random,
      chartLevel: chart ? (typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(songId, diffId, chart) : Number(chart.level) || 0) : 0, humans, nowMs: Date.now(), // 相棒の上手さは付け直す前の Lv. の控え(2026-12-10 r1210-090)
    });
  },
  talk(args) {
    const aid = rhythmAssistSessionIdOf(args && args.masuId);
    if (!aid) return brain.talk(args);
    try { return rhythmAssistSessionTalk({ assistantId: aid, ...args }); } catch (_) { return ''; }
  },
  style(masuId) { return rhythmAssistSessionIdOf(masuId) ? { ask: 0, starter: [1, 1, 1] } : brain.style(masuId); },
  pair(a, b) { return rhythmAssistSessionIdOf(a) || rhythmAssistSessionIdOf(b) ? 'banter' : brain.pair(a, b); },
  pick(catalog, masuId) {
    const aid = rhythmAssistSessionIdOf(masuId);
    return aid ? rhythmAssistSessionChooseSong(RHYTHM_ASSIST_SESSION_STORE.get(), aid, typeof rhythmSongPickable === 'function' ? rhythmSongPickable(catalog) : catalog) : brain.pick(catalog, masuId);
  },
});

// 呼ぶシートの「助手」のタブの中身。カードを押して選び、下の帯の「呼ぶ」で呼ぶ(マスモンのタブと同じ流れ)
// 2026-11-07 社長「複数選択がほしい」: 選んだ印(picked)は呼ぶシートが持ち、まとめて呼ぶ帯もシートが出す
function RhythmAssistSessionPicker({ assistants = [], calledIds = [], guideAssistantId = '', picked = [], onToggle = null, roomy = false }) {
  const state = useRhythmAssistSessionState();
  const list = (assistants || []).filter((who) => who && RHYTHM_ASSIST_SESSION_IDS.includes(who.id));
  const calledOf = (id) => calledIds.includes(rhythmAssistSessionKey(id));
  return (
    <div data-rhythm-assist-picker className="flex min-h-0 flex-1 flex-col">
      <RhythmAssistSessionGuide assistantId={guideAssistantId} />
      <div data-rhythm-assist-talk-option className="mb-2 flex shrink-0 items-center gap-1.5">
        <span className="shrink-0 text-[11px] font-black text-slate-300">助手のひとこと</span>
        {[['all', '全部'], ['few', '少なめ'], ['off', '切る']].map(([id, label]) => (
          <button key={id} type="button" data-rhythm-assist-talk={id} aria-pressed={state.talk === id}
            onClick={() => { void RHYTHM_ASSIST_SESSION_STORE.update((st) => (st.talk === id ? null : { ...st, talk: id })); }}
            className={`min-h-[36px] flex-1 rounded-lg text-[11px] font-black ${state.talk === id ? 'border-2 border-pink-300 bg-pink-500/25 text-pink-100' : 'border border-white/10 bg-slate-800 text-slate-300'}`}>{label}</button>
        ))}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {list.length === 0
          ? <p className="py-6 text-center text-[12px] font-bold text-slate-400">まだ呼べる助手がいません</p>
          : <div className="grid grid-cols-3 gap-2.5 pb-4">
            {list.map((who) => {
              const lv = rhythmAssistSessionLevel(state, who.id);
              return (
                <button key={who.id} type="button" data-rhythm-assist-card={who.id} data-picked={picked.includes(who.id) ? '1' : undefined} onClick={() => onToggle && onToggle(who.id)}
                  className={`relative flex min-h-[112px] w-full flex-col items-center gap-1 rounded-2xl border-2 p-2 active:scale-95 ${picked.includes(who.id) ? 'border-pink-300 bg-slate-800' : 'border-white/10 bg-slate-900'}`}>
                  <AssistantFace who={who} size={roomy ? 84 : 48} accent={who.accent} expression={picked.includes(who.id) ? 'happy' : null} />
                  {picked.includes(who.id) && <b className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-pink-400 text-[12px] font-black text-slate-950">✓</b>}
                  <span className={`w-full truncate rounded-lg border border-white/10 bg-slate-950/70 px-1 py-0.5 text-center font-black ${roomy ? 'text-[14px]' : 'text-[11px]'}`}>{who.name}</span>
                  <span className="whitespace-nowrap text-[10px] font-black text-pink-200">セッションLv.{lv}</span>
                  {lv >= RHYTHM_ASSIST_SESSION_TASTE_LEVEL && <span data-rhythm-assist-taste className="w-full truncate text-center text-[9px] font-bold text-slate-300">♡ {rhythmAssistSessionLikedNames(who.id).join('・')}</span>}
                  {calledOf(who.id) && <span className="rounded-full bg-lime-400 px-1.5 py-0.5 text-[10px] font-black text-slate-950">呼んでいる</span>}
                  {!calledOf(who.id) && !rhythmAssistSessionVisitFree(who.id) && rhythmAssistSessionAsleep(who.id) && <span data-rhythm-assist-asleep className="w-full rounded-xl bg-indigo-300/90 px-1 py-0.5 text-center text-[9px] font-black leading-tight text-slate-950">💤 寝ている</span>}
                  {!calledOf(who.id) && rhythmAssistSessionVisitFree(who.id) && <span data-rhythm-assist-visit aria-label="🎵 いまモンヒロビートにいる・回数なし" className="flex w-full flex-wrap justify-center rounded-xl bg-sky-400/90 px-1 py-0.5 text-center text-[9px] font-black leading-tight text-slate-950"><span className="whitespace-nowrap">🎵 いま</span><span className="whitespace-nowrap">モンヒロビート</span><span className="whitespace-nowrap">にいる・回数なし</span></span>}
                </button>
              );
            })}
          </div>}
      </div>
    </div>
  );
}

// セッションLv が上がったときの祝い(演出担当ハナビの 44-growth-fx.jsx の growthFxSessionLevel)。その回に上がった助手を、
// 少し待ってまとめて1回で渡す。祝いはマルチを出てから出る(ハナビの作り)。印が偽・関数が無いなら何もしない
const RHYTHM_ASSIST_SESSION_FX_QUEUE = { list: [], timer: null };
const rhythmAssistSessionQueueFx = (item) => {
  if (!rhythmAssistSessionEnabled() || typeof growthFxSessionLevel !== 'function') return;
  const q = RHYTHM_ASSIST_SESSION_FX_QUEUE;
  q.list.push(item);
  if (q.timer) return;
  q.timer = setTimeout(() => {
    const list = q.list; q.list = []; q.timer = null;
    try { growthFxSessionLevel(list); } catch (_) { /* 祝いが出せなくても続ける */ }
  }, 500);
};
// 助手ライフ(ナカヨシ5・56-assistant-life.jsx)へ「1曲一緒に遊んだ」を知らせる窓口(2026-11-07 社長「助手ライフと助手とのセッションは繋げたいね」)。
//   rhythmAssistSessionOnLive(fn) … fn({ assistantId, partnerIds, songId, round, gain, levelUp, level, likeUp, duo, at })。戻り値で外せる
//   知らせるのは育ちを保存したあと1回だけ(同じ回は2度数えないのと同じ)。受け手が失敗しても演奏の結果は止めない
const RHYTHM_ASSIST_SESSION_LIVE_LISTENERS = new Set();
const rhythmAssistSessionOnLive = (fn) => {
  if (typeof fn !== 'function') return () => {};
  RHYTHM_ASSIST_SESSION_LIVE_LISTENERS.add(fn);
  return () => { RHYTHM_ASSIST_SESSION_LIVE_LISTENERS.delete(fn); };
};
const rhythmAssistSessionEmitLive = (payload) => {
  RHYTHM_ASSIST_SESSION_LIVE_LISTENERS.forEach((fn) => { try { fn(payload); } catch (_) { /* 受け手の失敗で止めない */ } });
  // 助手ライフの受け口(56-assistant-life-house.jsx)。家の「今日あったこと」と生活のリズムの「誘って遊んだ」に数える
  if (typeof assistantLifeOnSessionLive === 'function') {
    const { assistantId, partnerIds, songId, levelUp, level, duo, at } = payload;
    try { assistantLifeOnSessionLive({ assistantId, partnerIds, songId, levelUp, level, duo, at }); } catch (_) { /* 受け手の失敗で止めない */ }
  }
};
// 助手ライフから「モンビーへ誘う」入口。rhythmAssistSessionInvite(id, { onResult })
//   ・自分だけのプライベートの部屋を作り、入れたらその助手を呼ぶ(払い方は呼ぶシートと同じ。今日の無料 → セッション券1枚)
//   ・払えないときは部屋へ行かず { ok:false, reason:'no_ticket' } を返す(呼び出し側が知らせる)。部屋の中で払えなかったときも onResult で知らせる
//   ・部屋に入る前にやめたら何もしない(誘いは5分で消える。払うのは部屋の中で呼ぶときだけ)
//   ・画面を開く道(60-app の openRhythmDemo)と券の数は 60-app が rhythmAssistSessionSetApp で渡す
const RHYTHM_ASSIST_SESSION_INVITE = { pending: null, app: null, listeners: new Set() };
const rhythmAssistSessionOnInvite = (fn) => { RHYTHM_ASSIST_SESSION_INVITE.listeners.add(fn); return () => { RHYTHM_ASSIST_SESSION_INVITE.listeners.delete(fn); }; };
const RHYTHM_ASSIST_SESSION_INVITE_TTL_MS = 5 * 60 * 1000;
// 家の部屋の「🎵 一緒にモンビー」(助手ライフ・56-assistant-life-house.jsx)も、ここで入れる。入れておくとボタンが出て、押すと家を閉じてから誘う。
//   ★家のファイルはこのファイルより後に読み込まれるので、読み込み時ではなく 60-app が呼ぶこの関数の中で入れる(先に触ると起動が止まる)
const rhythmAssistSessionSetApp = (app) => {
  RHYTHM_ASSIST_SESSION_INVITE.app = app && typeof app === 'object' ? app : null;
  if (typeof ASSISTANT_LIFE_LINKS !== 'undefined' && ASSISTANT_LIFE_LINKS) ASSISTANT_LIFE_LINKS.beatInvite = (id) => rhythmAssistSessionInvite(id);
};
// 助手が自分でモンビーに出かけているあいだ(助手ライフの「練習」の時間帯)は、その助手とは何回でも券なし(2026-11-07 社長の決定・台帳)。
//   帰ったら今までどおり回数を使う。呼んだ時点で決め、その部屋にいるあいだは無料のまま。助手ライフが非公開なら常に偽
//   (払っていないので控え mh_rhythm_buddy_v1 の calls には残さない。返すものも無い)
const rhythmAssistSessionVisitFree = (id) => {
  if (!rhythmAssistSessionEnabled() || typeof assistantLifeAtBeat !== 'function') return false;
  try { return assistantLifeAtBeat(id) === true; } catch (_) { return false; }
};
// 寝ている助手を呼ぶ(2026-11-07 社長「呼んで来てくれるときもあれば断られるときある」・ミハリの指摘 B4)。
//   寝ているか … 助手ライフのいまの時間帯の様子で doing が 'sleep'(助手ライフが非公開なら、いつも偽 = 今までどおり)
//   来てくれる割合(統括が決めた案) … もと5割・夜型(寝る時刻が0〜11時)+2割・あなたとの仲良し度で最大+2割・
//     同じ時間帯に断られた助手を呼び直すと1回ごとに+2割(9割まで)。断られた回数は起動の中だけ覚える(保存しない)
//   断られたら回数もセッション券も使わない。来てくれたら、部屋に来たときの一言を「起こされた」一言にする
const RHYTHM_ASSIST_SESSION_WAKE = { refused: {}, woke: new Set() };
// 寝ているかの正本は助手ライフの assistantLifeAsleep(ナカヨシ5・#4862。印が偽・失敗なら偽)
const rhythmAssistSessionAsleep = (id) => {
  if (!rhythmAssistSessionEnabled() || typeof assistantLifeAsleep !== 'function') return false;
  try { return assistantLifeAsleep(id) === true; } catch (_) { return false; }
};
// 起こして部屋に入れたことを助手ライフへ知らせる(家の「今日あったこと」と生活のリズムの「誘って遊んだ」)。入れたときだけ呼ぶ
const rhythmAssistSessionNoteWoken = (id) => {
  if (typeof assistantLifeOnWoken !== 'function') return;
  try { assistantLifeOnWoken({ assistantId: id, came: true, at: Date.now() }); } catch (_) { /* 受け手の失敗で止めない */ }
};
const rhythmAssistSessionWakeChance = ({ nightOwl = false, bondLevel = 1, bondMax = 1, retries = 0 } = {}) => {
  const bond = bondMax > 1 ? Math.max(0, Math.min(1, (Number(bondLevel) - 1) / (bondMax - 1))) : 0;
  const p = 0.5 + (nightOwl ? 0.2 : 0) + 0.2 * bond + 0.2 * Math.max(0, Math.floor(Number(retries) || 0));
  return Math.min(0.9, Math.round(p * 100) / 100);
};
const rhythmAssistSessionWakeKey = (id) => { let slot = ''; try { slot = typeof assistantLifeSlotAt === 'function' ? String(assistantLifeSlotAt().abs) : ''; } catch (_) { slot = ''; } return `${slot}:${id}`; };
const rhythmAssistSessionWakeChanceOf = (id) => {
  const rhythm = typeof ASSISTANT_LIFE_RHYTHM !== 'undefined' ? ASSISTANT_LIFE_RHYTHM[id] : null;
  const bed = rhythm && Number.isFinite(rhythm.bed) ? rhythm.bed : 22;
  const c = RHYTHM_ASSIST_SESSION_CALL;
  let lv = 1; try { lv = typeof c.levelOf === 'function' ? Number(c.levelOf(id)) || 1 : 1; } catch (_) { lv = 1; }
  // 仲良し度の上限を Lv40 へ広げても(2026-12-06 r1206-002)、起きてくれる率は前と同じく Lv30 でいちばん高くなる(Lv30 の人の率を下げない)
  const max = Math.min(30, typeof ASSISTANT_BOND_LEVELS !== 'undefined' && Array.isArray(ASSISTANT_BOND_LEVELS) ? ASSISTANT_BOND_LEVELS.length : 1);
  return rhythmAssistSessionWakeChance({ nightOwl: bed < 12, bondLevel: lv, bondMax: max, retries: RHYTHM_ASSIST_SESSION_WAKE.refused[rhythmAssistSessionWakeKey(id)] || 0 });
};
// 寝ている助手を起こしてみる。戻り値 { came, line }(line は起こされた・断った一言。台詞が無ければ空)
const rhythmAssistSessionTryWake = (id, rand = Math.random) => {
  const came = rand() < rhythmAssistSessionWakeChanceOf(id);
  const key = rhythmAssistSessionWakeKey(id);
  if (came) { delete RHYTHM_ASSIST_SESSION_WAKE.refused[key]; RHYTHM_ASSIST_SESSION_WAKE.woke.add(id); return { came: true, line: '' }; }
  RHYTHM_ASSIST_SESSION_WAKE.refused[key] = (RHYTHM_ASSIST_SESSION_WAKE.refused[key] || 0) + 1;
  const hit = rhythmAssistSessionPickLine(id, 'refuse', rand);
  return { came: false, line: hit ? hit[1] : '' };
};
const rhythmAssistSessionCanPayNow = () => {
  const app = RHYTHM_ASSIST_SESSION_INVITE.app;
  const free = typeof RHYTHM_BUDDY_STORE !== 'undefined' ? rhythmBuddyFreeLeft(RHYTHM_BUDDY_STORE.get(), rhythmBuddyDayKey(Date.now())) : 0;
  const tickets = app && typeof app.tickets === 'function' ? Number(app.tickets()) || 0 : 0;
  return free > 0 || tickets > 0;
};
const rhythmAssistSessionInviteDone = (onResult, r) => { if (typeof onResult === 'function') { try { onResult(r); } catch (_) { /* 受け手の失敗で止めない */ } } return r; };
const rhythmAssistSessionInvite = (id, opts = {}) => {
  const onResult = opts && opts.onResult;
  const app = RHYTHM_ASSIST_SESSION_INVITE.app;
  if (!rhythmAssistSessionEnabled() || !app || typeof app.open !== 'function') return rhythmAssistSessionInviteDone(onResult, { ok: false, reason: 'off' });
  if (!rhythmAssistSessionWho(id)) return rhythmAssistSessionInviteDone(onResult, { ok: false, reason: 'unknown' });
  if (!rhythmAssistSessionVisitFree(id) && !rhythmAssistSessionCanPayNow()) return rhythmAssistSessionInviteDone(onResult, { ok: false, reason: 'no_ticket' });
  const inRoom = typeof RHYTHM_MULTI !== 'undefined' && !!RHYTHM_MULTI.view();
  RHYTHM_ASSIST_SESSION_INVITE.pending = { id, at: Date.now(), onResult: typeof onResult === 'function' ? onResult : null };
  RHYTHM_ASSIST_SESSION_INVITE.listeners.forEach((fn) => { try { fn(); } catch (_) { /* 画面の失敗で止めない */ } });
  try { void app.open(inRoom ? 'RHYTHM_MULTI' : 'RHYTHM_MODE_SELECT'); } catch (_) { RHYTHM_ASSIST_SESSION_INVITE.pending = null; return rhythmAssistSessionInviteDone(onResult, { ok: false, reason: 'off' }); }
  return { ok: true, reason: 'opening' };
};
// 77-screen-rhythm-multi が読む。peek は見るだけ・take は1回だけ取り出す(古い誘いは捨てる)
const rhythmAssistSessionPeekInvite = () => {
  const p = RHYTHM_ASSIST_SESSION_INVITE.pending;
  if (p && Date.now() - p.at > RHYTHM_ASSIST_SESSION_INVITE_TTL_MS) { RHYTHM_ASSIST_SESSION_INVITE.pending = null; return null; }
  return p;
};
const rhythmAssistSessionTakeInvite = () => { const p = rhythmAssistSessionPeekInvite(); RHYTHM_ASSIST_SESSION_INVITE.pending = null; return p; };
// 友情Lv が上がった表示(2026-11-07 ナカヨシ5と決めた形。2026-12-26 増えるのは友情の点なので「友情 +3(Lv4 いい友だち)」)。段の名前が引けなければ数だけ
const rhythmAssistSessionPeerGainText = (gained, level) => {
  const stage = typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' && Number.isFinite(level) ? ASSISTANT_PEER_BOND_LEVELS.find((x) => x.level === level) : null;
  const name = stage && typeof assistantPeerStageName === 'function' ? assistantPeerStageName(stage) : '';
  return `+${gained}${name ? `(Lv${level} ${name})` : ''}`;
};
// 育ちを保存する。節目のセッション券がある回は、育ち・渡した印・券をひとまとまりで書く(onTickets = 60-app.jsx の refundBuddyTicket)。
//   まとめて書けなければ、育ちだけを今までどおり進めて、節目は「まだ」のまま残す(次に一緒に遊んだときに届く)
//   plan(いまの状態) → rhythmAssistSessionApplyLive の戻り値 / null。戻り値 { outcome, held }(held … 券を次へ回した)
const rhythmAssistSessionSaveGrowth = async (plan, assistantId, onTickets) => {
  let outcome = null, held = false;
  const run = (st) => { outcome = plan(st); return outcome ? outcome.next : null; };
  const saved = await RHYTHM_ASSIST_SESSION_STORE.save(run, (entries) => (outcome.tickets > 0 && typeof onTickets === 'function' ? onTickets(outcome.tickets, entries) : false));
  if (saved === true) return { outcome, held };
  await RHYTHM_ASSIST_SESSION_STORE.update((st) => {
    const next = run(st);
    if (!next || !(outcome.tickets > 0)) return next;
    held = true;
    const mon = { ...next.mons[assistantId], rewarded: rhythmAssistSessionMon(st, assistantId).rewarded };
    outcome = { ...outcome, next: { ...next, mons: { ...next.mons, [assistantId]: mon } }, tickets: 0 };
    return outcome.next;
  });
  return { outcome, held };
};
const RHYTHM_ASSIST_SESSION_TICKET_HELD_TEXT = '保存できなかったので、セッション券はまだ届いていません。次に一緒に遊ぶと届きます';
// 結果画面で、呼んだ助手を育てる(1ライブ1回。同じ回は2度数えない)。マスモンの RhythmBuddyGrowth と同じ作り
function RhythmAssistSessionGrowth({ assistantId, round, songId, diffId, durationMs, teamRank, score = 0, maxScore = 0, chartLevel = 0, humans = 1, onTickets = null, onTicketsHeld = null, ownerRes = null }) {
  const [shown, setShown] = React.useState(null);
  React.useEffect(() => {
    if (!assistantId || !round) return undefined;
    let alive = true;
    const dayKey = rhythmBuddyDayKey(Date.now());
    rhythmAssistSessionSaveGrowth((st) => {
      // 得意の応援(Lv.25 から)。呼んだ人のこの1曲の結果で決まる
      const before = rhythmAssistSessionMon(st, assistantId);
      const j = ownerRes && Array.isArray(ownerRes.j) ? ownerRes.j : null;
      const total = j ? j.reduce((a, b) => a + (Number(b) || 0), 0) : 0;
      const ownerDiff = (typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === (ownerRes && ownerRes.diffId));
      const cheer = rhythmAssistSessionEnabled() && ownerRes ? rhythmAssistSessionCheer(assistantId, {
        level: rhythmBuddyLevelInfo(before.exp).level, fc: Number(ownerRes.fc) > 0, marvRate: total > 0 ? (Number(j[0]) || 0) / total : 0,
        ratio: Number(ownerRes.score) / ((ownerDiff && ownerDiff.maxScore) || 1000000), cleared: ownerRes.cleared !== false && !ownerRes.quit,
        firstSong: !(before.songs && before.songs[songId]), diffId: ownerRes.diffId || diffId,
      }) : null;
      const r = rhythmAssistSessionApplyLive(st, assistantId, { round, songId, diffId, durationMs, teamRank, dayKey, nowMs: Date.now(), score, maxScore, chartLevel, humans, expBonus: cheer ? cheer.exp : 0 });
      return r.next ? { ...r, cheer } : null;
    }, assistantId, onTickets).then(({ outcome, held }) => {
      if (held && typeof onTicketsHeld === 'function') onTicketsHeld(RHYTHM_ASSIST_SESSION_TICKET_HELD_TEXT);
      // 得意の応援のビートP(同じ回は育ちが2度数えないので、ここも1回だけ)
      if (outcome && outcome.cheer && outcome.cheer.points > 0 && typeof addRhythmEventPoints === 'function') { try { void addRhythmEventPoints(outcome.cheer.points); } catch (_) { /* 足せなくても続ける */ } }
      if (outcome && outcome.levelUp > 0) {
        const after = rhythmBuddyLevelInfo((outcome.next.mons[assistantId] || {}).exp).level;
        rhythmAssistSessionQueueFx({ assistantId, levelBefore: after - outcome.levelUp, levelAfter: after, tickets: outcome.tickets || 0 });
      }
      // 部屋のチャットに、育ったひとこと(セッションLv.UP・苦手だった曲が好きになってきた)
      if (outcome && typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.noteBuddyGrowth) {
        const likeUp = outcome.likeUp > 0 && rhythmAssistSessionTaste(assistantId, songId) !== 'like' ? outcome.likeUp : 0;
        if (outcome.levelUp > 0 || likeUp > 0) RHYTHM_MULTI.noteBuddyGrowth(rhythmAssistSessionKey(assistantId), { levelUp: outcome.levelUp, likeUp });
      }
      if (alive && outcome) setShown(outcome);
      // 助手ライフへ知らせる(育ちを保存したあと1回だけ)
      if (outcome && rhythmAssistSessionEnabled()) {
        const called = rhythmAssistSessionCalledIds();
        const level = rhythmBuddyLevelInfo((outcome.next.mons[assistantId] || {}).exp).level;
        rhythmAssistSessionEmitLive({
          assistantId, partnerIds: called.filter((x) => x !== assistantId), songId, round,
          gain: outcome.gain || 0, levelUp: outcome.levelUp || 0, level, likeUp: outcome.likeUp || 0,
          duo: rhythmAssistSessionDuosNow(called).some((d) => d.a === assistantId || d.b === assistantId), at: Date.now(),
        });
      }
    });
    return () => { alive = false; };
  }, [assistantId, round]);
  if (!shown || !assistantId) return null;
  const level = rhythmBuddyLevelInfo((shown.next.mons[assistantId] || {}).exp).level;
  return (
    // だれに何が入ったかを「◯◯に」で分けて書き、縦では字を大きくする(点検 N43: 字10px・高さ18pxの帯で、自分に入ったように読めた)
    <p data-rhythm-assist-growth className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-pink-300/50 bg-pink-950/60 px-2 py-0.5 text-[10px] font-black leading-tight text-pink-100 [@media(orientation:portrait)_and_(min-height:700px)]:px-2.5 [@media(orientation:portrait)_and_(min-height:700px)]:py-1.5 [@media(orientation:portrait)_and_(min-height:700px)]:text-[12px] [[data-mh-view-rotation=true]_&]:px-2 [[data-mh-view-rotation=true]_&]:py-0.5 [[data-mh-view-rotation=true]_&]:text-[10px]">
      <span className="max-w-full truncate">🎤 {rhythmAssistSessionName(assistantId)}に</span>
      <span className="text-pink-200">経験値+{shown.gain}</span>
      {shown.levelUp > 0 && <span data-rhythm-assist-levelup className="rounded bg-amber-300 px-1 text-slate-950">セッションLv.UP! Lv.{level}</span>}
      {shown.likeUp > 0 && <span className="text-amber-200">好み度+{shown.likeUp}</span>}
      {shown.tickets > 0 && <span data-rhythm-assist-ticket className="text-lime-200">セッション券+{shown.tickets}</span>}
      {shown.cheer && <span data-rhythm-assist-cheer className="text-violet-200">{shown.cheer.label}</span>}
    </p>
  );
}

// 助手どうしの友情Lvを読む(56-assistant-peer.jsx。書かない)。公開の印 assistantPeer が偽なら、デュオは組まない
const rhythmAssistSessionPeerLevel = (a, b) => {
  if (typeof assistantPeerEnabled !== 'function' || !assistantPeerEnabled() || typeof ASSISTANT_PEER_STORE === 'undefined') return 0;
  return assistantPeerLevel(ASSISTANT_PEER_STORE.state, a, b);
};
const rhythmAssistSessionPeerSeen = (a, b) => {
  if (typeof ASSISTANT_PEER_STORE === 'undefined') return false;
  const st = ASSISTANT_PEER_STORE.state;
  return !!(st && Array.isArray(st.special) && st.special.includes(assistantPeerPairKey(a, b)));
};
const rhythmAssistSessionDuosNow = (ids) => rhythmAssistSessionDuos(ids, rhythmAssistSessionPeerLevel, rhythmAssistSessionPeerSeen);
// いま部屋に呼んでいる助手(呼んだ順)
const rhythmAssistSessionCalledIds = () => {
  const v = typeof RHYTHM_MULTI !== 'undefined' ? RHYTHM_MULTI.view() : null;
  return (v && v.myCpus ? v.myCpus : []).map((c) => rhythmAssistSessionIdOf(c.masuId)).filter(Boolean);
};
// 呼んだ助手みんなのビートP の上乗せ(セッションLv の上乗せ + 友情Lv4 以上のデュオ)。60-app の周回の報酬の倍率に掛ける
const rhythmAssistSessionRewardBonusNow = () => {
  const ids = rhythmAssistSessionCalledIds();
  return rhythmAssistSessionRewardBonus(RHYTHM_ASSIST_SESSION_STORE.get(), ids) + rhythmAssistSessionDuoBonus(rhythmAssistSessionDuosNow(ids));
};
// デュオの台詞を1本選ぶ(1曲のうちに同じものは出さない)。[[話す人, 表情, 台詞(呼び方入り)], …]
const rhythmAssistSessionPickPair = (duo, scene, used, rand = Math.random) => {
  const table = typeof RHYTHM_ASSIST_SESSION_PAIR_LINES !== 'undefined' ? RHYTHM_ASSIST_SESSION_PAIR_LINES[duo.key] : null;
  const list = table && Array.isArray(table[scene]) ? table[scene] : [];
  const fresh = list.filter((rows) => !used.has(rows));
  if (!fresh.length) return null;
  const rows = fresh[Math.floor(rand() * fresh.length)];
  used.add(rows);
  const callOf = (who, to) => (typeof assistantPeerCall === 'function' ? assistantPeerCall(who, to) : rhythmAssistSessionName(to));
  return rows.map(([who, expr, text]) => [who, expr, rhythmAssistSessionSpeak(who, String(text).replace(/\{c\}/g, callOf(who, who === duo.a ? duo.b : duo.a)))]);
};

// 演奏中の助手の顔とひとこと(2026-11-07 社長の止め絵の形)。演奏画面の外(60-app)から重ねる。演奏の仕組みには触れず、
// 30-rhythm-play.jsx の読むだけの窓(RHYTHM_PLAY_WATCH)から、コンボ・ミス・曲の時刻を読むだけ。
// 置き場所: 上の帯と時間の行の左側の表示のすぐ下(縦は時間の行の下・横は曲名の行の下。道の外)。
// 場面: 50/100/300コンボ・ミス3つ続き・サビ・最後の10秒。ひとことは 1.6秒で消える。同じ曲で同じ場面は1回(デュオの掛け合いは3回まで)。
// セッションLv.15 からサビで顔が光る。友情Lv3 のデュオは掛け合い、Lv5(特別なお話を見たあと)はサビで合体(顔が重なり、画面のふちに2人の色の光)
const RHYTHM_ASSIST_SESSION_BUBBLE_MS = 1600;
const RHYTHM_ASSIST_SESSION_COMBO_STEPS = Object.freeze([50, 100, 300]);
const RHYTHM_ASSIST_SESSION_LAST_MS = 10000;
const RHYTHM_ASSIST_SESSION_GATTAI_MS = 3600;
function RhythmAssistSessionPlayFace({ songId }) {
  const state = useRhythmAssistSessionState();
  const boxRef = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  const [say, setSay] = React.useState(null); // { aid, text, expr }
  const [glow, setGlow] = React.useState(false);
  const [gattai, setGattai] = React.useState(null); // { a, b }
  // 演奏が終わって結果(data-rhythm-result)が出たら、顔とひとことは消す(2026-11-07 社長「切れてるとこが多い」: 結果のボーナスの枠に顔が重なっていた)
  const [ended, setEnded] = React.useState(false);
  const ids = rhythmAssistSessionCalledIds().slice(0, 4);
  const idsKey = ids.join(',');
  React.useEffect(() => {
    if (!ids.length) return undefined;
    const said = new Set();
    const usedPair = new Set();
    const duos = rhythmAssistSessionDuosNow(ids);
    const song = typeof RHYTHM_SONGS !== 'undefined' && Array.isArray(RHYTHM_SONGS) ? RHYTHM_SONGS.find((x) => x && x.songId === songId) : null;
    const endMs = song ? Number(song.playDurationMs) || 0 : 0;
    let lastCombo = 0; let missRow = 0; let lastMiss = 0; let inClimax = false; let hideAt = 0; let turn = 0; let duoTalks = 0; let gattaiDone = false; let gattaiUntil = 0;
    const queue = [];
    const showNext = () => {
      const next = queue.shift();
      if (!next) { setSay(null); hideAt = 0; return; }
      setSay(next); hideAt = Date.now() + RHYTHM_ASSIST_SESSION_BUBBLE_MS;
    };
    const enqueue = (rows) => { if (queue.length || hideAt) return false; rows.forEach(([aid, expr, text]) => queue.push({ aid, expr, text })); showNext(); return true; };
    const speakDuo = (scene) => {
      if (queue.length || hideAt) return false;
      for (const d of duos) {
        const rows = rhythmAssistSessionPickPair(d, scene, usedPair);
        if (rows && enqueue(rows)) return true;
      }
      return false;
    };
    const mode = RHYTHM_ASSIST_SESSION_STORE.get().talk;
    const speak = (kind) => {
      if (queue.length || hideAt || mode === 'off') return;
      if (mode === 'few' && !RHYTHM_ASSIST_SESSION_FEW_KINDS.includes(kind)) return;
      // デュオがいれば、コンボ・サビのときは掛け合い(1曲3回まで)
      if ((kind === 'combo' || kind === 'climax') && duos.length && duoTalks < RHYTHM_ASSIST_SESSION_DUO_TALK_MAX && speakDuo('play')) { duoTalks += 1; return; }
      const order = ids.slice(turn).concat(ids.slice(0, turn));
      for (const aid of order) {
        const key = `${aid}:${kind}`;
        if (said.has(key)) continue;
        const hit = rhythmAssistSessionPickLine(aid, kind);
        if (!hit) continue;
        said.add(key); turn = (ids.indexOf(aid) + 1) % ids.length;
        enqueue([[aid, hit[0], hit[1]]]);
        return;
      }
    };
    const place = () => {
      const box = boxRef.current; const hud = document.querySelector('[data-rhythm-hud]');
      if (!box || !hud || !box.offsetParent) return;
      // 演奏画面ごと回して描く(RHYTHM_VIEW_ROTATION)ときも合うよう、画面上の位置ではなく offset の鎖で測る
      const at = (node) => { let top = 0; let left = 0; let el = node; while (el && el !== box.offsetParent) { top += el.offsetTop; left += el.offsetLeft; el = el.offsetParent; } return el === box.offsetParent ? { top, left } : null; };
      const hudAt = at(hud);
      if (!hudAt) return;
      // 上の帯と時間の行のうち、左側(顔の幅ぶん)にかかる表示(点数・曲名・時間)のいちばん下の、すぐ下に置く
      let bottom = hudAt.top;
      // 時間の行(data-rhythm-song-clock)は縦画面では上の帯の外にあるので、これも測る
      document.querySelectorAll('[data-rhythm-hud] *, [data-rhythm-song-clock] *').forEach((el) => {
        if (el.children.length || !el.offsetHeight) return;
        const p = at(el);
        if (!p || p.left - hudAt.left > 150) return;
        bottom = Math.max(bottom, p.top + el.offsetHeight);
      });
      const next = { top: Math.round(bottom + 6), left: Math.round(hudAt.left + 8) };
      setPos((q) => (q && q.top === next.top && q.left === next.left ? q : next));
    };
    const tick = () => {
      const done = !!document.querySelector('[data-rhythm-result]');
      setEnded((e) => (e === done ? e : done));
      if (done) return;
      place();
      const watch = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
      const h = watch && watch.hud ? watch.hud.get() : null;
      if (hideAt && Date.now() >= hideAt) showNext();
      if (gattaiUntil && Date.now() >= gattaiUntil) { gattaiUntil = 0; setGattai(null); }
      if (h) {
        const combo = Number(h.combo) || 0;
        const miss = h.counts ? Number(h.counts.MISS) || 0 : 0;
        if (RHYTHM_ASSIST_SESSION_COMBO_STEPS.some((n) => lastCombo < n && combo >= n)) speak('combo');
        if (miss > lastMiss) { missRow = combo === 0 ? missRow + (miss - lastMiss) : 0; if (missRow >= 3) { speak('miss'); missRow = 0; } }
        if (combo > 0) missRow = 0;
        lastCombo = combo; lastMiss = miss;
        const now = rhythmAssistSessionInClimax(songId || watch.songId, watch.timeMs);
        if (now && !inClimax) {
          const g = !gattaiDone ? duos.find((d) => d.gattai) : null;
          if (g) {
            // 合体(1曲1回): 2人の顔が重なり、画面のふちに2人の色の光。掛け合いは gattai の台詞
            gattaiDone = true; gattaiUntil = Date.now() + RHYTHM_ASSIST_SESSION_GATTAI_MS; setGattai({ a: g.a, b: g.b });
            const rows = mode === 'off' ? null : rhythmAssistSessionPickPair(g, 'gattai', usedPair);
            if (rows) { queue.length = 0; hideAt = 0; enqueue(rows); }
          } else speak('climax');
        }
        if (now !== inClimax) { inClimax = now; setGlow(now); }
        if (endMs > RHYTHM_ASSIST_SESSION_LAST_MS && Number(watch.timeMs) >= endMs - RHYTHM_ASSIST_SESSION_LAST_MS && Number(watch.timeMs) < endMs) speak('last');
      }
    };
    const t = setInterval(tick, 200);
    tick();
    return () => clearInterval(t);
  }, [idsKey, songId]);
  if (!ids.length || ended) return null;
  const whoA = gattai ? rhythmAssistSessionWho(gattai.a) : null;
  const whoB = gattai ? rhythmAssistSessionWho(gattai.b) : null;
  return (
    <>
      {whoA && whoB && ['left', 'right'].map((side) => (
        <div key={side} data-rhythm-assist-gattai-light={side} aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-[59] w-3"
          style={{ [side]: 0, background: `linear-gradient(180deg, ${whoA.accent || '#f472b6'}, ${whoB.accent || '#38bdf8'}, ${whoA.accent || '#f472b6'})`, opacity: 0.75, boxShadow: `0 0 18px 6px ${side === 'left' ? (whoA.accent || '#f472b6') : (whoB.accent || '#38bdf8')}` }} />
      ))}
      <div ref={boxRef} data-rhythm-assist-play aria-hidden="true" className="pointer-events-none absolute z-[60] flex w-[140px] flex-col gap-1"
        style={pos ? { top: pos.top, left: pos.left } : { visibility: 'hidden', top: 0, left: 0 }}>
        {ids.map((aid) => {
          const who = rhythmAssistSessionWho(aid);
          if (!who) return null;
          // 合体中は、相方の顔を自分の顔に重ねる(2つ目の顔は1つ目の後ろへ回す)
          if (gattai && aid === gattai.b) return null;
          const partner = gattai && aid === gattai.a ? whoB : null;
          const lit = (glow && rhythmAssistSessionLevel(state, aid) >= RHYTHM_ASSIST_SESSION_GLOW_LEVEL) || !!partner;
          const talker = say && (say.aid === aid || (partner && say.aid === gattai.b)) ? say : null;
          const face = (w, expr) => <img src={assistantFaceSrc(w, expr || null)} alt="" draggable={false} className="h-full w-full object-cover" />;
          return (
            <div key={aid} data-rhythm-assist-play-face={aid} data-glow={lit ? '1' : undefined} data-gattai={partner ? '1' : undefined} className={partner ? 'flex flex-col items-start gap-1' : 'flex items-start gap-1.5'}>
              <span className={`relative block h-10 shrink-0 ${partner ? 'w-[64px]' : 'w-10'}`}>
                {partner && (
                  <span data-rhythm-assist-gattai-partner className="absolute left-6 top-0 block h-10 w-10 overflow-hidden rounded-full border-2 bg-slate-800"
                    style={{ borderColor: partner.accent || '#38bdf8', boxShadow: `0 0 14px 4px ${partner.accent || '#38bdf8'}` }}>
                    {face(partner, say && say.aid === gattai.b ? say.expr : 'excited')}
                  </span>
                )}
                <span className="relative z-10 block h-10 w-10 overflow-hidden rounded-full border-2 bg-slate-800 transition-shadow duration-300"
                  style={{ borderColor: who.accent || '#f472b6', boxShadow: lit ? `0 0 14px 4px ${who.accent || '#f472b6'}` : 'none' }}>
                  {face(who, talker && talker.aid === aid ? talker.expr : partner ? 'excited' : null)}
                </span>
              </span>
              {talker && <span data-rhythm-assist-play-bubble className="block min-w-0 rounded-xl bg-white px-1.5 py-0.5 text-[9.5px] font-black leading-snug text-slate-900" style={JA_WRAP_STYLE}>
                {partner && <b className="mr-0.5" style={{ color: (rhythmAssistSessionWho(talker.aid) || {}).accent || '#db2777' }}>{rhythmAssistSessionName(talker.aid)}:</b>}{jaWrap(talker.text)}
              </span>}
            </div>
          );
        })}
      </div>
    </>
  );
}

// デュオの結果(友情Lv4 から2人のひとこと)と、2人で1曲終えたときの友情Lv +3(どの2人でも。1日12まで・ペアの1日の上限の中)。
// 同じ回(round)に2度は足さない。友情Lv を足すのは assistantPeerGain(56-assistant-peer.jsx)だけ
const RHYTHM_ASSIST_SESSION_PEER_DONE = new Set();
function RhythmAssistSessionDuoResult({ ids = [], round }) {
  const [shown, setShown] = React.useState([]);
  const key = `${round}:${ids.join(',')}`;
  React.useEffect(() => {
    if (!round || ids.length < 2) return undefined;
    let alive = true;
    const duos = rhythmAssistSessionDuosNow(ids);
    const used = new Set();
    const lines = duos.filter((d) => d.result).map((d) => ({ d, rows: rhythmAssistSessionPickPair(d, 'result', used) })).filter((x) => x.rows);
    (async () => {
      const gains = {};
      for (let i = 0; i < ids.length; i += 1) for (let j = i + 1; j < ids.length; j += 1) {
        const pk = `${round}:${rhythmAssistSessionPairKey(ids[i], ids[j])}`;
        if (RHYTHM_ASSIST_SESSION_PEER_DONE.has(pk) || typeof assistantPeerGain !== 'function') continue;
        RHYTHM_ASSIST_SESSION_PEER_DONE.add(pk);
        try { const r = await assistantPeerGain(ids[i], ids[j], 'session'); if (r && r.gained > 0) gains[rhythmAssistSessionPairKey(ids[i], ids[j])] = { gained: r.gained, level: r.levelAfter }; } catch (_) { /* 足せなくても続ける */ }
      }
      if (!alive) return;
      const out = lines.map(({ d, rows }) => ({ key: d.key, d, rows, gained: gains[d.key] ? gains[d.key].gained : 0, level: gains[d.key] ? gains[d.key].level : 0 }));
      Object.keys(gains).filter((k) => !out.some((x) => x.key === k)).forEach((k) => { const [a, b] = k.split('-'); out.push({ key: k, d: { a, b }, rows: null, gained: gains[k].gained, level: gains[k].level }); });
      setShown(out);
    })();
    return () => { alive = false; };
  }, [key]);
  if (!shown.length) return null;
  // ひとことのあるデュオは1組1行。ひとことの無いペアの友情Lv は1行にまとめる(4人呼ぶと6組並んで窮屈だった・2026-11-07 社長「切れてるとこが多い」)
  const withLines = shown.filter((x) => x.rows);
  const onlyGain = shown.filter((x) => !x.rows && x.gained > 0);
  return (
    <>
      {withLines.map(({ key: k, d, rows, gained, level }) => (
        <p key={k} data-rhythm-assist-duo-result={k} className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-violet-300/50 bg-violet-950/60 px-2 py-0.5 text-[10px] font-black leading-tight text-violet-100 landscape:col-span-2 [[data-mh-view-rotation=true]_&]:col-span-2">
          <span className="shrink-0">🎤 {rhythmAssistSessionName(d.a)}・{rhythmAssistSessionName(d.b)}</span>
          {rows.map(([who, , text], i) => <span key={i} className="min-w-0">{rhythmAssistSessionName(who)}「{text}」</span>)}
          {gained > 0 && <span data-rhythm-assist-peer-gain className="text-amber-200">友情 {rhythmAssistSessionPeerGainText(gained, level)}</span>}
        </p>
      ))}
      {onlyGain.length > 0 && (
        <p data-rhythm-assist-peer-gains className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0 rounded-xl border border-violet-300/40 bg-violet-950/50 px-2 py-0.5 text-[10px] font-black leading-tight text-violet-100 landscape:col-span-2 [[data-mh-view-rotation=true]_&]:col-span-2">
          {/* 6組並ぶと「(Lv1 顔見知り)」の繰り返しで画面の幅いっぱいだった(2026-11-08 社長)。まとめの行は「+3(Lv1)」と短く */}
          <span className="shrink-0">友情</span>
          {onlyGain.map(({ key: k, d, gained, level }) => <span key={k} data-rhythm-assist-peer-gain className="whitespace-nowrap text-amber-200">{rhythmAssistSessionName(d.a)}・{rhythmAssistSessionName(d.b)} +{gained}{Number(level) > 0 ? `(Lv${level})` : ''}</span>)}
        </p>
      )}
    </>
  );
}

// 結果のカードの見た目(Lv.45 で枠が助手の色・Lv.90 で名前入りの背景)。m.level は呼んだときのセッションLv(部屋の知らせに載る)
const rhythmAssistSessionCardStyle = (m, isMvp = false) => {
  const who = m && m.cpu && m.as ? rhythmAssistSessionWho(m.as) : null;
  if (!who || isMvp) return undefined;
  const lv = Number(m.level) || 0;
  if (lv < RHYTHM_ASSIST_SESSION_FRAME_LEVEL) return undefined;
  return { borderColor: who.accent || '#f472b6', borderWidth: 2, boxShadow: `inset 0 0 12px ${who.accent || '#f472b6'}55` };
};
function RhythmAssistSessionCardBack({ m }) {
  const who = m && m.cpu && m.as ? rhythmAssistSessionWho(m.as) : null;
  if (!who || (Number(m.level) || 0) < RHYTHM_ASSIST_SESSION_BACK_LEVEL) return null;
  return (
    <b data-rhythm-assist-card-back aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-1 z-0 select-none truncate text-center text-[15px] font-black italic tracking-widest opacity-25"
      style={{ color: who.accent || '#f472b6' }}>{who.name}</b>
  );
}

// プロフィールの欄「助手とのセッション」(Lv.50 の札・Lv.100 の称号)
function RhythmAssistSessionProfileBadges() {
  const state = useRhythmAssistSessionState();
  if (!rhythmAssistSessionEnabled()) return null;
  const list = rhythmAssistSessionBadges(state);
  if (!list.length) return null;
  const master = list.some((x) => x.master);
  return (
    <section data-profile-assist-session className="mb-4 rounded-2xl border border-pink-300/40 bg-pink-950/40 p-2.5">
      <b className="mb-1.5 flex items-center gap-1.5 text-[13px] font-black text-pink-100">🎤 助手とのセッション
        {master && <span data-profile-assist-master className="rounded-full bg-gradient-to-r from-amber-300 to-pink-300 px-2 py-0.5 text-[10px] font-black text-slate-950">称号 セッションマスター</span>}
      </b>
      <div className="flex flex-wrap gap-1.5">
        {list.map((x) => {
          const who = rhythmAssistSessionWho(x.assistantId);
          return (
            <span key={x.assistantId} data-profile-assist-badge={x.assistantId} className="flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px] font-black text-white"
              style={{ borderColor: (who && who.accent) || '#f472b6' }}>
              {who && <span className="block h-5 w-5 overflow-hidden rounded-full"><img src={assistantFaceSrc(who, x.master ? 'excited' : 'happy')} alt="" className="h-full w-full object-cover" draggable={false} /></span>}
              {rhythmAssistSessionName(x.assistantId)}とセッション Lv.{x.master ? RHYTHM_ASSIST_SESSION_MASTER_LEVEL : RHYTHM_ASSIST_SESSION_BADGE_LEVEL}
            </span>
          );
        })}
      </div>
    </section>
  );
}

// 一度きりの案内(2026-11-07 社長「この文で公開」)。呼ぶシートの「助手」のタブをはじめて開いたとき、いま選んでいる助手が1回だけ話す。
// 新しいキー mh_rhythm_assistant_session_seen_v1(⑦)。プレイヤーは {name}(話す助手の呼び方に置きかえる)
const RHYTHM_ASSIST_SESSION_SEEN_KEY = 'mh_rhythm_assistant_session_seen_v1';
const RHYTHM_ASSIST_SESSION_GUIDE_LINES = Object.freeze({
  mua: 'あたしたち助手も、ここから呼べるようになったよ！{name}、一緒に演奏しよ♪',
  kiki: '{name}、私たち助手も、ここから呼べるようになりました♪ 一緒に演奏しまつ',
  momosuke: 'ももたち助手も呼べるようになったよ！！{name}、ステージ一緒に立と♡',
  dra: 'おでたち助手も、ここから呼べるようになったんだ。{name}、一緒に叩こうな',
  atsu: 'てか、俺たち助手もここから呼べるようになったぞ！{name}、1曲いくか笑',
  kyuko: 'ほい！俺たち助手も、ここから呼べるようになったよぉ。{name}、一緒にやろぉ',
  sorashido: 'うぉぉぉ！ 自分たち助手も呼べるようになりました！ {name}、一緒に演奏しましょう笑',
  erubin: '俺たち助手も、ここから呼べるようになったんだ。{name}、よかったら一緒にね',
});
function RhythmAssistSessionGuide({ assistantId = '' }) {
  const [show, setShow] = React.useState(false);
  React.useEffect(() => {
    if (!rhythmAssistSessionEnabled()) return undefined;
    let alive = true;
    (async () => { try { const seen = await storeGet(RHYTHM_ASSIST_SESSION_SEEN_KEY, false); if (alive && seen !== true) setShow(true); } catch (_) { /* 読めなければ出さない */ } })();
    return () => { alive = false; };
  }, []);
  const id = RHYTHM_ASSIST_SESSION_GUIDE_LINES[assistantId] ? assistantId : 'mua';
  const who = rhythmAssistSessionWho(id);
  if (!show || !who) return null;
  const close = () => { setShow(false); void storeSet(RHYTHM_ASSIST_SESSION_SEEN_KEY, true).catch(() => {}); };
  return (
    <div data-rhythm-assist-guide className="mb-2 flex shrink-0 items-start gap-2 rounded-2xl border border-pink-300/50 bg-pink-950/60 p-2">
      <AssistantFace who={who} size={40} accent={who.accent} expression="happy" />
      <p className="min-w-0 flex-1 text-[11px] font-bold leading-snug text-pink-50" style={JA_WRAP_STYLE}>{jaWrap(rhythmAssistSessionSpeak(id, RHYTHM_ASSIST_SESSION_GUIDE_LINES[id]))}</p>
      <button type="button" data-rhythm-assist-guide-close aria-label="閉じる" onClick={close} className="min-h-[36px] shrink-0 rounded-lg bg-slate-800 px-2 text-[11px] font-black">分かった</button>
    </div>
  );
}

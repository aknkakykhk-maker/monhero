// ===== モンヒロサクセスのβ版(2026-11-13 社長「みゅあだけ解放・β版の始まりの話とチュートリアルを入れる」・台帳 #5964・#5977) =====
// 台本: docs/progress/player-raise/script/beta-mua.js(キズナ・社長「このまま入れる」)。場面:
//   scn.mua.beta.open … はじめて開いたとき(2択)/ scn.mua.beta.firstend … はじめての育成を終えてホームへ戻ったとき
//   tut.lock … 準備中の助手を押したとき(毎回)/ tut.<場面> … 最初の1回だけのみゅあの説明(MSX_BETA_TUT)
// 保存: 新しいキー mh_monsuc_beta_v1 = { v:1, seen:{ 場面の名前: 1 } }(育成をまたぐ・足すだけ。ほかのキーは触らない)
//   読み込みは msxBetaNorm を通す。書けなくても遊びは止めない(次に開いたときにもう一度出るだけ)。
// 公開の印は持たない(モンサクの画面の中からだけ呼ぶ)。公開の印 monheroSuccess はここでは開けない。

const MSX_BETA_KEY = 'mh_monsuc_beta_v1';
// β版で選べる助手(ほかは「準備中」)
const MSX_BETA_AIDS = Object.freeze(['mua']);
// デバッグの試し(追跡表 r1204-003 (2)・追記2・β3 に足す): 助手で「あつ」「きき」も選べるようにし、助手の絵を着替えに合わせる。既定は切。
//   デバッグの入口(debug)の準備画面だけが読む。保存は新しいキー1つ(この端末の切替の印だけ・'1' か無し)。
//   あつ・ききで始めた育成はランキングへ送らない(56-monsuc-rank.jsx・β3 で公開するときに MSX_BETA_AIDS へ足す)。更新履歴・ヘルプには載せない
const MSX_DBG_KIKI_KEY = 'mh_monsuc_dbg_kiki_v1';
const msxDbgKikiRead = () => { try { return localStorage.getItem(MSX_DBG_KIKI_KEY) === '1'; } catch (_) { return false; } };
const msxDbgKikiWrite = (on) => { try { if (on) localStorage.setItem(MSX_DBG_KIKI_KEY, '1'); else localStorage.removeItem(MSX_DBG_KIKI_KEY); } catch (_) {} };
// β3 の切替が入のとき、みゅあに足して選べる助手(r1204-003 追記2 (A)・r1204-005: あつは台本・札・あつ流まで揃っていて β版で絞っただけ)
const MSX_BETA3_AIDS = Object.freeze(['atsu', 'kiki']);
// β3 の公開(r1204-044・社長「すぐ公開の準備を始める」): 印 RELEASE_FLAGS.monsucBeta3 が真のあいだ、みんなの新しい育成が β3 の中身で始まる
//   (助手3人・特別な力・得意苦手・助手ごとの見た目・服・体力のアシスト・アシモンの相性・受け継ぐもの・みゅあの褒め 0.5)。
//   β3 の育成は芯の rankBeta が 3(β3 のランキングへ送る)。公開の前に始めた途中の育成は、記録の印のまま最後まで今までどおり(数を変えない)
const msxBeta3Rel = () => { try { return typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucBeta3 === true; } catch (_) { return false; } };
// β4 は公開中の助手・相性の仕組みを引き継ぐ。新規開始と編成の予告だけが現行版を参照する。
// 続き・引退・再送は必ず保存された版を使う。従来の非公開テストには適用しない。
// 印 RELEASE_FLAGS.monsucBeta4 が真になるまで、画面も新しい育成も今のまま(β3)。
const msxBeta4Rel = () => { try { return msxBeta3Rel() && RELEASE_FLAGS.monsucBeta4 === true; } catch (_) { return false; } };
// β3 の中身が入るか。公開の印が真なら誰でも。偽のあいだは、デバッグの入口(dbg)で切替が入のときだけ(今までどおり)
const msxBeta3On = (dbg = false) => msxBeta3Rel() || (dbg === true && msxDbgKikiRead());
// β3 で導入した助手別の見た目は β4 でも有効。デバッグで始めた β2 は含めない。
const msxRunIsB3 = (run) => !!(run && run.s && (run.s.rankBeta === 3 || run.s.rankBeta === 4));
// dbg … デバッグの入口のときだけ true(β3 の試しの切替を読む)。渡さなければ今までと同じ(β3 の公開の前はみゅあだけ)
// β4 で選べるようになる助手(印 monsucBeta4 が真になってから)
const MSX_BETA4_AIDS = Object.freeze(['sorashido', 'kyuko', 'erubin']);
const msxBetaAidOk = (aid, dbg = false) => MSX_BETA_AIDS.includes(aid) || (MSX_BETA4_AIDS.includes(aid) && msxBeta4Rel()) || (MSX_BETA3_AIDS.includes(aid) && msxBeta3On(dbg));

// ---- 助手の服(2026-12-22 社長「助手の着替えが反映されてたらなしにしたい。モンサクのイベントで季節によって着替えるとかのほうがいい」→ 着替えるのは「イベントの場面だけ」) ----
// モンサクの画面では、家の着替え(mh_assistant_costume_worn_v1)を使わず、いつもの服で出す。準備・育成・試合・引退・お話まで全部同じ。
//   季節の出来事(10月のハロウィン・12月のクリスマス)の場面だけ、その助手に季節の服があれば着替える。終わればいつもの服へ戻る。年の瀬・雪の日の出来事は着替えない。
//   前の版で育成の記録に付けた wear({ aid, c })は消さず、読まないだけ(この育成が始まったときの服の控えとして残る)。家の着替えそのものは変えない。
// 服に絵が無い表情は、ふだんの服へ戻さず 同じ服の近い表情(無ければ同じ服の normal)で出す(場面の途中で服が変わらない)
//   服ごとに絵が無い表情は、服の絵のフォルダを見て書いた(tools/success/monsuc-wear-browser-check.js が絵と食い違わないか見張る)
const MSX_WEAR_LACK = Object.freeze({ sorashido_hosei_v1: Object.freeze(['sleep']), erubin_sekiyuou_v1: Object.freeze(['sleep']) });
const MSX_WEAR_NEAR = Object.freeze({ sleep: ['normal'], excited: ['happy', 'wink'], wink: ['happy', 'excited'], happy: ['wink', 'excited'], surprise: ['troubled', 'normal'], troubled: ['surprise', 'crying'], crying: ['troubled'], angry: ['troubled'] });
const msxWearCostume = (id) => (typeof id === 'string' && id && typeof ASSISTANT_COSTUMES !== 'undefined' && Array.isArray(ASSISTANT_COSTUMES) ? ASSISTANT_COSTUMES.find((c) => c && c.id === id) || null : null);
// 保存の wear を正す(壊れていたら持たない)
const msxWearNorm = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.aid !== 'string' || !raw.aid || raw.aid.length > 24) return null;
  const c = typeof raw.c === 'string' && raw.c.length <= 64 ? raw.c : '';
  return { aid: raw.aid, c };
};
// いま家で着せている服(読むだけ)。その助手の服でなければふだんの服 ''
const msxWearLiveOf = (aid) => {
  try {
    const id = typeof ASSISTANT_COSTUME_WORN_NOW !== 'undefined' && ASSISTANT_COSTUME_WORN_NOW ? ASSISTANT_COSTUME_WORN_NOW[aid] : null;
    const c = typeof assistantCostumeById === 'function' ? assistantCostumeById(id) : null;
    return c && c.assistantId === aid ? c.id : '';
  } catch (_) { return ''; }
};
// 育成を始めるときに記録へ足す形
const msxWearAtStart = (aid) => ({ aid: String(aid || ''), c: msxWearLiveOf(aid) });
// 季節の出来事 → 季節の服。表に無い助手は、いつもの服のまま。絵は今ある着替えの絵だけ(持っていなくても出る。家の着替えには足さない)
const MSX_SEASON_WEAR = Object.freeze({
  halloween: Object.freeze(['mua', 'kiki', 'momosuke']),
  santa: Object.freeze(['mua', 'atsu', 'kiki', 'momosuke', 'dra', 'kyuko', 'sorashido', 'erubin']),
  newyear: Object.freeze(['mua', 'atsu', 'kiki', 'momosuke', 'dra', 'kyuko', 'sorashido', 'erubin']),
});
// ふだんの出来事 oct1〜3・xmas1〜3 と、その月に遊ぶ日の出来事 poct1〜3・pdec2(クリスマスの前の日)。前の行事の pdec1・pdec3 は雪とスケートの日なので着替えない(作り込んだ行事は、12月は3年ともサンタの服)
// 初もうで jan1〜3・finaljan は正月の服(2026-12-30 社長 r1226-543)
const MSX_SEASON_YEAR = Object.freeze({ newyear: 2027 }); // 服の id の年。書いていない季節は 2026
const msxSeasonOfEvent = (evId) => { const t = String(evId || ''); return /^ev\.season\.p?oct[123]$/.test(t) ? 'halloween' : /^ev\.season\.(?:xmas[123]|pdec2)$/.test(t) ? 'santa' : /^ev\.season\.(?:jan[123]|finaljan)$/.test(t) ? 'newyear' : ''; };
// 画面が描く瞬間の服の決まり。null … モンサクの外(何もしない)/ { season } … モンサクの中('' ならいつもの服)
let msxWearNow = null;
const msxWearSet = (w) => { msxWearNow = w && typeof w === 'object' ? w : null; };
// その育成の、いまの場面の季節(出来事の場面が終わるまで同じ。選んだあとの結果も同じ場面)
const msxWearSeason = (run) => (run && run.phase === 'event' && run.out && run.out.ev ? (run.out.ev.show && ['xmas', 'xm2', 'xm3'].includes(run.out.ev.show.kind) ? 'santa' : msxSeasonOfEvent(run.out.ev.id)) : ''); // 作り込んだクリスマスの行事(芯の SHOW)はサンタの服
// その助手に出す服の id('' いつもの服)。undefined … 何もしない
const msxWearFor = (aid) => {
  const w = msxWearNow;
  if (!w || !aid) return undefined;
  return w.season && MSX_SEASON_WEAR[w.season] && MSX_SEASON_WEAR[w.season].includes(aid) ? `${aid}_${w.season}_${MSX_SEASON_YEAR[w.season] || 2026}` : '';
};
// 服に絵が無い表情を、同じ服の近い表情へ
const msxWearEx = (cid, ex) => {
  const lack = MSX_WEAR_LACK[cid] || (/_newyear_2027$/.test(cid || '') ? ['sleep'] : null); // 正月の服に寝顔は無い
  if (!lack || !lack.includes(ex)) return ex;
  const near = (MSX_WEAR_NEAR[ex] || []).find((e) => !lack.includes(e));
  return near || 'normal';
};
// draw(表情) が絵の道筋を返す。服を固定しているときだけ、絵の出し口(assistants.js)が見る「いま着ている服」をその間だけ差し替えて呼び、すぐ戻す
const msxWearDraw = (aid, ex, draw) => {
  const cid = msxWearFor(aid);
  if (cid === undefined || typeof setAssistantCostumeWornNow !== 'function' || typeof ASSISTANT_COSTUME_WORN_NOW === 'undefined') return draw(ex);
  // まだ売り出していない服(正月の服)は、着替えの決まりでは着られない。お正月のお話と同じ「場面のあいだだけ着る」口で着せる
  const got = cid ? msxWearCostume(cid) : null;
  if (got && got.released === false && typeof setAssistantCostumeStoryNow === 'function' && typeof ASSISTANT_COSTUME_STORY_NOW !== 'undefined') {
    const was = ASSISTANT_COSTUME_STORY_NOW; setAssistantCostumeStoryNow({ ...(was && typeof was === 'object' ? was : {}), [aid]: cid });
    try { return draw(msxWearEx(cid, ex)); } finally { setAssistantCostumeStoryNow(was); }
  }
  const prev = ASSISTANT_COSTUME_WORN_NOW;
  const next = { ...(prev && typeof prev === 'object' ? prev : {}) };
  if (cid && msxWearCostume(cid)) next[aid] = cid; else delete next[aid];
  setAssistantCostumeWornNow(next);
  try { return draw(next[aid] ? msxWearEx(cid, ex) : ex); } finally { setAssistantCostumeWornNow(prev); }
};
// 最初の1回だけ出す説明の名前(台本の tut.<名前>)と、β版の話(scn.mua.beta.<名前>)
const MSX_BETA_TUT = Object.freeze(['scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire']);
const MSX_BETA_STORY = Object.freeze(['open', 'firstend', 'start']); // start … 育成の始まりの場面を1回見た(2回目から「とばす」を出す。56-monsuc-intro.jsx)
const msxBetaScene = (k) => (MSX_BETA_STORY.includes(k) ? `scn.mua.beta.${k}` : `tut.${k}`);
const msxBetaKnown = (k) => MSX_BETA_TUT.includes(k) || MSX_BETA_STORY.includes(k);
const msxBetaNorm = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const src = o.seen && typeof o.seen === 'object' && !Array.isArray(o.seen) ? o.seen : {};
  const seen = {}; Object.keys(src).forEach((k) => { if (msxBetaKnown(k) && src[k]) seen[k] = 1; });
  return { v: 1, seen };
};
let msxBetaCache = null; let msxBetaLoading = null; const msxBetaSubs = new Set();
const msxBetaNotify = () => msxBetaSubs.forEach((f) => { try { f((n) => n + 1); } catch (e) { /* 消えた画面 */ } });
const msxBetaLoad = () => {
  if (msxBetaLoading) return msxBetaLoading;
  msxBetaLoading = Promise.resolve(typeof storeGet === 'function' ? storeGet(MSX_BETA_KEY, null) : null)
    .catch(() => null).then((raw) => { msxBetaCache = msxBetaNorm(raw); msxBetaNotify(); return msxBetaCache; });
  return msxBetaLoading;
};
const msxBetaSeen = (k) => !!(msxBetaCache && msxBetaCache.seen[k]);
const msxBetaMark = (k) => {
  if (!msxBetaKnown(k)) return;
  if (!msxBetaCache) { msxBetaLoad().then(() => msxBetaMark(k)); return; }
  if (msxBetaCache.seen[k]) return;
  msxBetaCache = { v: 1, seen: { ...msxBetaCache.seen, [k]: 1 } };
  try { if (typeof storeSet === 'function') Promise.resolve(storeSet(MSX_BETA_KEY, msxBetaCache)).catch(() => {}); } catch (e) { /* 書けなくても遊びは止めない */ }
  msxBetaNotify();
};
// 読み終わったら描き直す(画面を開いた直後はまだ読めていない)
const useMsxBeta = () => {
  const [, setTick] = useState(0);
  useEffect(() => { msxBetaSubs.add(setTick); msxBetaLoad(); return () => { msxBetaSubs.delete(setTick); }; }, []);
  return msxBetaCache;
};

// ---- みゅあの説明の重ね窓 ----
// keys: 出す候補の名前(上から順に、まだ見ていない最初の1つ)。false・null は飛ばす。always: 見た印を見ずに毎回出す(tut.lock)
// ctx: 台本エンジンの差しこみ(callName・mon・bond)。onDone: 閉じたとき
function MsxBetaTalk({ keys, ctx = {}, always = false, onDone }) {
  const beta = useMsxBeta();
  const k = (Array.isArray(keys) ? keys : [keys]).filter(Boolean).find((x) => always || (beta && !beta.seen[x])) || null;
  const [loaded, setLoaded] = useState(false);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null); // 2択で選んだ記号
  useEffect(() => { let alive = true; if (typeof msxScriptLoad === 'function') msxScriptLoad('mua').then(() => { if (alive) setLoaded(true); }); return () => { alive = false; }; }, []);
  useEffect(() => { setI(0); setPicked(null); }, [k]);
  if (!k || (!always && !beta) || !loaded) return null;
  const se = msxSuc && msxSuc.script;
  const c = { ...ctx, aid: 'mua' };
  const evOf = (sc) => { try { return se && typeof se.event === 'function' ? se.event(sc, c) : null; } catch (e) { return null; } };
  const main = evOf(msxBetaScene(k));
  if (!main || !main.lines || !main.lines.length) return null;
  const tail = picked ? evOf(`${msxBetaScene(k)}.${picked}`) : null;
  const lines = main.lines.concat(tail ? tail.lines : [], main.after || []);
  const choices = Array.isArray(main.choices) ? main.choices : [];
  // 頁の数は分かれ道の前後で変えない(選ぶ前から、いちばん長い枝で数える。r1115-202 L2)
  const maxTail = choices.reduce((m, ch) => { const e = evOf(`${msxBetaScene(k)}.${ch.c}`); return Math.max(m, e && e.lines ? e.lines.length : 0); }, 0);
  const total = picked ? Math.max(lines.length, main.lines.length + maxTail + (main.after || []).length) : main.lines.length + maxTail + (main.after || []).length;
  const atChoice = !picked && choices.length > 0 && i >= main.lines.length - 1;
  const l = lines[Math.min(i, lines.length - 1)];
  const close = () => { if (!always) msxBetaMark(k); if (onDone) onDone(k); };
  const next = () => { if (i + 1 >= lines.length) close(); else setI(i + 1); };
  const choose = (cc) => { setPicked(cc); setI(main.lines.length); };
  const narr = l.who === 'narr';
  return (
    <div className="msx-ov msx-fade msx-beta-ov" data-msx-beta={k} onClick={atChoice ? undefined : next}>
      <div className="msx-beta-card" onClick={(e) => { e.stopPropagation(); if (!atChoice) next(); }}>
        {/* 話し手の名前は上の札の1つだけ(吹き出しの中の「みゅあ」と二重だった。r1119-033 窓-12) */}
        <div className="msx-beta-tag">{MSX_BETA_STORY.includes(k) ? 'β版のお話' : 'みゅあ'}</div>
        {narr ? <div className="msx-beta-narr">{l.t}</div> : (
          <div className="msx-beta-say"><img className="fc" src={msxFace('mua', l.e || 'happy')} alt=""/><div className="bub">{l.t}</div></div>
        )}
        {atChoice ? (
          <div className="msx-beta-opts">{choices.map((ch) => <button type="button" key={ch.c} className="msx-btn go" onClick={(e) => { e.stopPropagation(); choose(ch.c); }}>{ch.t}</button>)}</div>
        ) : <div className="msx-beta-nx">{i + 1 >= lines.length ? '閉じる ▶' : '次へ ▶'}<small>{Math.min(i, lines.length - 1) + 1}/{Math.max(total, lines.length)}</small></div>}
      </div>
    </div>
  );
}

// タイトルの横の「β」
function MsxBetaMark() { return <span className={`msx-beta-mk${msxBeta4Rel() ? ' b4' : ''}`} data-msx-beta-mark>{msxBeta4Rel() ? 'β4' : 'β'}</span>; }

const MSX_BETA_CSS = `
.msx .msx-beta-mk{display:inline-block;margin-left:5px;padding:0 6px;border-radius:6px;background:#f472b6;color:#fff;font-size:11px;font-weight:900;line-height:17px;vertical-align:2px;letter-spacing:0}
.msx .msx-beta-mk.b4{background:#9d174d;font-size:12px;line-height:18px}
.msx .msx-beta-ov{z-index:60;align-items:flex-end;padding:14px 12px 22px;background:#0b092073}
/* ストーリー選択の説明は「ストーリー詳細」のボタンを指すので、箱を上に出し、ボタンを光らせる(箱の下に隠れていた。r1119-033 窓-13) */
.msx .msx-beta-ov[data-msx-beta="scn"]{align-items:flex-start;padding-top:calc(14px + var(--mh-sa-top,0px))}
@keyframes msxBetaPoint{0%,100%{box-shadow:0 0 0 2px #fde047,0 0 10px #fde047aa}50%{box-shadow:0 0 0 4px #fde047,0 0 22px #fde047}}
.msx:has([data-msx-beta="scn"]) [data-msx-scenario-detail]{position:relative;z-index:61;animation:msxBetaPoint 1.1s ease-in-out infinite}
/* 下に決める・進むボタンの帯(.v-ft)がある画面では、その上に出す(帯のボタンに重ねない。r1120 ミハリ・Q-3-1) */
.msx:has(>.v-ft) .msx-beta-ov,.msx:has(.v-ft) .msx-beta-ov{padding-bottom:calc(var(--msx-ft-h,64px) + 14px)}
.msx .msx-beta-card{width:100%;max-width:420px;background:#1e1b3a;border:2px solid #f9a8d4;border-radius:14px;padding:10px 12px 8px;box-shadow:0 6px 24px #0008;cursor:pointer}
.msx .msx-beta-tag{display:inline-block;font-size:10px;font-weight:900;color:#1e1b3a;background:#f9a8d4;border-radius:5px;padding:1px 7px;margin-bottom:6px}
.msx .msx-beta-say{display:flex;gap:8px;align-items:flex-start}
.msx .msx-beta-say .fc{width:52px;height:52px;border-radius:50%;object-fit:cover;background:#fff2;flex:0 0 auto}
.msx .msx-beta-say .bub{flex:1 1 0;font-size:13px;font-weight:700;line-height:1.6;text-align:left}
.msx .msx-beta-say .who{display:block;font-size:10px;color:#f9a8d4;font-weight:900}
.msx .msx-beta-narr{font-size:13px;line-height:1.7;color:#e9e5ff;text-align:left;padding:4px 2px}
.msx .msx-beta-nx{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:6px;font-size:12px;font-weight:900;color:#fde68a}
.msx .msx-beta-nx small{color:#a5a3c8;font-weight:700;font-size:12px}
.msx .msx-beta-opts{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.msx .msx-beta-opts .msx-btn{text-align:center}
.msx .v-faces .lk.soon{position:relative}
.msx .v-faces .lk.soon b{position:absolute;left:0;right:0;bottom:-3px;font-size:10px;color:#fde68a;text-align:center;font-weight:900}
`;

// ============================================================
// ビートクエストの戦いの音(audio/se-bq-*.mp3)。技の演出(39-beat-quest-fx.jsx)と同じ「何が起きる技か」と強さ(0〜3)で引く。見た目と音だけで、計算・保存には触れない
//   当たる前の音(溜め・風切り)は、技の演出の部品が持つ今の音のまま。当たりから後と、会心・全体攻撃・撃破・ボスの登場がこの表
//   音は CC0 の録音と自作だけ。正本・作り方・出どころ: tools/art-sources/battle-se/(beatquest.py・beatquest-table.json・beatquest/sources.json)
//   属性の音は、炎・水・氷・光・闇が起きる技だけ(それ以外は、属性では音を変えない)
// ============================================================
const BEAT_QUEST_SE = Object.freeze({
  master: -5.8, lv: [-6, -3, 0, 0], // 強さごとの当たりの大きさ
  kind: { palm: 2.3, fist: -0.3, foot: 1.4, strike: 1.6, body: -1.2, quake: 3.9, teeth: -0.9, claw: -1.4, cut: 0.2, thrust: 1.2, whip: 1.7, spit: 3.9, splat: 0.5, beam: -1, blast: -0.5, bolt: 1.3, sound: -4, heart: -3.7, mind: -3.4, gas: -2.5, gust: 0.2, bang: 2.3, bomb: -2.6 },
  elem: { fire: ['fire', 1.4], water: ['water', -0.3], ice: ['ice', -0.6], light: ['holy', 1.6], dark: ['dark', -0.2] },
  bits: { coin: 'coin', note1: 'note', note2: 'note', sakura0: 'leaf', sakura1: 'leaf', leafS: 'leaf', card: 'leaf', flake: 'flake', ice: 'flake', rock: 'rock', puff: 'puff', drop: 'drop', dropY: 'drop', candy: 'candy', gift: 'candy' },
});
const beatQuestSeFile = (n) => `audio/se-${/^(mb|bt2)-/.test(n) ? n : `bq-${n}`}.mp3`;
// 当たりの音 [名前, 大きさ] のならび。n = 1・2 の替え玉
const beatQuestSeHit = (what, lv, n) => {
  const S = BEAT_QUEST_SE, e = S.elem[what.k], v = S.lv[lv];
  if (e) return [[`bt2-${lv >= 2 ? 'b' : 'h'}-${e[0]}`, e[1] + v], [`k-body-${n}`, S.kind.body - 6 + v]];
  const k = S.kind[what.k] == null ? 'strike' : what.k; return [[`k-${k}-${n}`, S.kind[k] + v]];
};
// 前の場面だけが鳴らす、名前の頭がまちまちな音(当たる前の「溜め」と、演出の面も間に合わない時のいちばん古い場面の音)。ここに控えた物も、戦いの音と一緒に手放す。値が真 = 回復の音(ふだんも鳴るので、演奏の間は持ったまま)
const BEAT_QUEST_SE_TAME = new Map(), beatQuestSeTame = (f, keep = false) => BEAT_QUEST_SE_TAME.set(f, keep || !!BEAT_QUEST_SE_TAME.get(f));
// 1手の音 [場面の始まりからの ms, 音, 大きさ dB]。pre = 当たる前の音(見せ場では、当たりの70ms前で消して「しん」とさせる)
const beatQuestFxSe = ({ heard, what, lv, ally, all, crit, ko, hit, boom, hits = [0], n = 1 }) => {
  const S = BEAT_QUEST_SE, out = [], add = (t, name, db) => out.push([Math.max(0, t), beatQuestSeFile(name), Math.max(-24, db + S.master)]);
  const pre = heard.filter(([t]) => t < hit - 40).map(([t, src, g]) => [t, src, Math.max(-14, 20 * Math.log10(Math.min(1.4, g)))]); pre.forEach((x) => beatQuestSeTame(x[1]));
  hits.forEach((d, i) => { if (i < 5) for (const [name, db] of beatQuestSeHit(what, lv, i % 2 ? 3 - n : n)) add(hit + d, name, db - Math.min(9, 3 * i)); }); // 続けて当たる技は、2発目から少しずつ小さく
  const bit = (what.bits || []).map((b) => S.bits[b]).find(Boolean); if (bit) add(hit + 60, `bit-${bit}`, 0); // 飾りの小さい音。大きさの指定が鳴り始めから効くようになって埋もれるので、前(-8)より上げた(2026-12-24)
  if (lv === 2) add(hit, 'w-2', -5); else if (lv === 3) add(hit, 'w-3', -2);
  if (crit) { add(hit - 20, 'mb-bt2-crit', -5); add(hit, 'crit-ring', -9); }
  if (!ally && all) { add(hit - 500, 'foe-wave', -6); add(hit, 'foe-hit-1', -3); add(hit + 90, 'foe-hit-2', -4); add(hit + 90, 'foe-hit-3', -6); }
  if (ko) { add(hit + 60, 'ko-shake', -7); add(boom, 'ko-shatter', 0); }
  return { pre, hush: lv === 3 ? hit - 70 : 0, list: out };
};
// 当たりの音が、まだ届いていない時の代わり(2026-12-27 r1226-220)。4G で控えの無い端末だと、最初の1手に間に合わず、無音か、何秒も遅れて鳴っていた
//   小さい2本(合わせて数十KB)だけを、地図を開いた時に読んで、戦いの音を手放す時も持ったままにする
const BEAT_QUEST_SE_SPARE = Object.freeze({ hit: 'audio/se-bq-k-strike-1.mp3', guard: 'audio/se-mb-guard-hit.mp3' });
// ボスの登場の音も、一緒に読んでおく。戦いを開いた瞬間に鳴るので、お話を飛ばしてボスから始まる時は、戦いを開いてから読むと間に合わない(前からいつも持ったままにしている音で、合わせて1MBほど)
const BEAT_QUEST_SE_BOSS_IN = Object.freeze(['k-sound-2' /* 登場の幕の1つ目 */, 'boss-rise', 'k-quake-2', 'k-quake-1', 'boss-slam', 'foe-wave', 'low-3']);
const beatQuestSeSpareLoad = () => { if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.preloadSE === 'function') [...Object.values(BEAT_QUEST_SE_SPARE), ...BEAT_QUEST_SE_BOSS_IN.map(beatQuestSeFile)].forEach((f) => Audio_.preloadSE(f)); };
// 戦いの音の順番待ち。前は 40〜80本を一度に頼み、細い回線を分け合っていた。最初の1手に要る分(first 本)は一度に頼み、残りは同時に4本まで、頼んだ順に読む。残りが無くなったら then を呼ぶ
//   はじめから4本ずつにすると、絵や曲に回線を取られて、かえって遅い(1.6Mbps で、最初の技の6本がそろうまで 4.8秒 → 9.5秒。2026-12-27 に測った)
const BEAT_QUEST_SE_LINE = { list: [], busy: 0, then: [] };
const beatQuestSeLineGo = () => {
  const Q = BEAT_QUEST_SE_LINE;
  while (Q.busy < 4 && Q.list.length) { Q.busy++; Promise.resolve(Audio_.preloadSE(Q.list.shift())).catch(() => {}).then(() => { Q.busy--; beatQuestSeLineGo(); }); }
  if (!Q.list.length && !Q.busy) Q.then.splice(0).forEach((f) => { try { f(); } catch (e) { /* 先に読めないだけ */ } });
};
const beatQuestSeLine = (files, first = 0) => { const Q = BEAT_QUEST_SE_LINE, L = [...new Set(files)]; L.slice(0, first).forEach((f) => Audio_.preloadSE(f)); Q.list = [...new Set([...L.slice(first), ...Q.list])]; beatQuestSeLineGo(); };
const beatQuestSeAfter = (f) => { BEAT_QUEST_SE_LINE.then.push(f); beatQuestSeLineGo(); };
// 1本を、決めた瞬間に鳴らす。読み終わっていれば待たずに鳴る。まだなら、その音は遅れて鳴らさず、当たり・守りの音だけ代わりを鳴らす
//   mem … 1手ぶんの控え(続けて当たる技で、代わりが重なり過ぎないように)/ waitMs … 待つ長さ。先に読んでいない、前の場面の音だけ長め
const BEAT_QUEST_SE_WAIT_MS = 60, BEAT_QUEST_SE_SPARE_GAP_MS = 90;
// 演出だけの音(切り替え・倒した時・ガッツをためる)の wanted。読み終わりが遅れたら、後からは鳴らさない
const beatQuestSeSoon = (ok = null) => { const t = performance.now(), owner=typeof beatQuestSlotToken==='function'?beatQuestSlotToken():null; return () => (!owner || beatQuestSlotIs(owner)) && performance.now() - t < 150 && (!ok || ok()); };
const beatQuestSeNow = (src, opts, mem, waitMs = BEAT_QUEST_SE_WAIT_MS) => {
  const owner=typeof beatQuestSlotToken==='function'?beatQuestSlotToken():null, here=()=>!owner||beatQuestSlotCanAct(owner);
  let state = 'wait'; const kind = /\/se-(?:bq-g-|mb-guard|mb-p-bell|mb-p-glass|bt-guard)/.test(src) ? 'guard' : /\/se-(?:bq-h-|bq-k-(?!quake)|bq-foe-hit|bq-boss-slam|bt2-|bt-(?!guard|magic-cast|swing|card)|ms-strike|ms-slash)/.test(src) ? 'hit' : '';
  Promise.resolve(Audio_.fgPlaySeFile(src, { ...opts, now: true, wanted: () => { if (state === 'late' || !here()) return false; state = 'on'; return true; } })).catch(() => {});
  setTimeout(() => { if (state !== 'wait' || !here()) return; state = 'late'; const t = performance.now(); if (!kind || src === BEAT_QUEST_SE_SPARE[kind] || t - (mem[kind] || -1e9) < BEAT_QUEST_SE_SPARE_GAP_MS) return; mem[kind] = t; mem.n = (mem.n || 0) + 1; Audio_.fgPlaySeFile(BEAT_QUEST_SE_SPARE[kind], { db: Math.max(-12, Number(opts.db) || 0), now: true, wanted: beatQuestSeSoon() }); }, waitMs); // 代わりの音まで届いていなければ、後から届いても鳴らさない
};
// この戦いの、隊と敵の技に要る音だけを先に読む
// 1つの技に要る音(前の場面で出る技だけ。サクセスの舞台で描ける技は空。その分は BEAT_QUEST_BOUT.seOf)
//   late … 真なら、サクセスの舞台で描ける技でも返す(舞台が間に合わず、前の場面で出す時の音)
const beatQuestFxSeOf = (b, m, id, late = false) => {
  const need = new Set(), foe = m === b.foe, t = beatQuestShownTech(b, m, id); if (!t || (!late && typeof msxFxEngine === 'function' && ALL_PLAYER_MONSTERS[b.members[0].sp] && beatQuestBoutMoveOf(m.sp, t.name, foe, m.look))) return need;
  ['w-2', 'w-3', 'mb-bt2-crit', 'ko-shake', ...(foe ? ['foe-wave', 'foe-hit-1', 'foe-hit-2', 'foe-hit-3'] : [])].forEach((n) => need.add(n)); const a = beatQuestFxActOf(m.sp, t.name, foe && !(beatQuestTechsOf(m.sp) || []).some((x) => x.name === t.name) ? 'bq-story-' : id, beatQuestElOf(m.sp)); if (!a) return need;
  const w = beatQuestFxWhat(a.act, t.name); for (const lv of [1, 2]) for (const n of [1, 2]) beatQuestSeHit(w, lv, n).forEach(([name]) => need.add(name));
  const bit = (w.bits || []).map((x) => BEAT_QUEST_SE.bits[x]).find(Boolean); if (bit) need.add(`bit-${bit}`); return need;
};
const beatQuestFxSeLoad = (b) => {
  if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.preloadSE !== 'function' || !b || !b.foe) return;
  const need = new Set(['rise', 'low-1', 'low-2', 'low-3', 'crit-ring', 'ko-shatter', 'bit-note', 'k-sound-1', 'k-sound-2', 'k-body-1', 'k-gust-1' /* 倒した時・ガッツをためる・切り替え */, 'k-bolt-1' /* EX のゲージが満タンになった時(39-beat-quest-ex-ui.jsx) */, ...(b.armed ? BEAT_QUEST_EX_SURGE_SE : []) /* EX のゲージを押した時 */]);
  if (b.foe.kind === 'boss' || (b.run && !b.run.ended && (b.run.foes || []).some((f) => f && f.kind === 'boss'))) ['boss-rise', 'boss-slam', 'foe-wave', 'k-quake-1', 'k-quake-2'].forEach((n) => need.add(n)); // 登場の音(39-beat-quest-foe-look.jsx)。戦いを開いた瞬間に鳴るので、その遠征の1戦目から読んでおく。foe-wave は2回目から
  [...b.members, b.foe].forEach((m) => (m.techs || []).forEach((id) => beatQuestFxSeOf(b, m, id).forEach((n) => need.add(n))));
  const line = [...Object.values(BEAT_QUEST_SE_SPARE), beatQuestSeFile('low-1'), beatQuestSeFile('rise')]; let open = true; beatQuestHitSeLoad(b, (f) => { if (open) line.push(f); else beatQuestSeLine([f]); }); open = false; // 種類ごとの当たりの音(39-beat-quest-hit-se.jsx)。後から分かる武器の振り付けの音は、分かった時に足す
  if (typeof beatQuestQuirkHas === 'function' && b.armed && beatQuestQuirkHas(b, 'brace')) line.push(...BEAT_QUEST_BRACE_REEL.se.map((v) => v[1])); // 「大技の構え」を持つ敵: 受け止めて体勢を崩した時の音
  const shine = beatQuestVanishFile('xmas-love-shimmer'); beatQuestSeTame(shine); // 倒した敵が消える時の音
  beatQuestSeLine([...line, ...[...need].map(beatQuestSeFile), shine], 16);
};
// サクセスの舞台の用意が長引いた時・作れなかった時: 前の場面へ切り替わるので、その1手の音をここで読む(ふだんは鳴らないので、戦いの始めには読まない)
const beatQuestFxSeLate = (b) => {
  const last = b && b.log && b.log[b.log.length - 1], m = last && (last.k === 'foe' ? b.foe : last.k === 'ally' ? b.members[last.i] : null); if (!m || typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.preloadSE !== 'function') return;
  const T = m.techs || [], id = T.find((x) => x === last.id) || T.find((x) => (beatQuestShownTech(b, m, x) || {}).name === (m === b.foe ? beatQuestLogMove(last) : last.tech)); if (id) beatQuestFxSeOf(b, m, id, true).forEach((n) => Audio_.preloadSE(beatQuestSeFile(n)));
  [...beatQuestFxTameOf(b, last), ...beatQuestSceneSe(last).map((x) => x.src)].forEach((f) => { beatQuestSeTame(f); Audio_.preloadSE(f); });
};
// 前の場面の溜めの音のファイル(演出の部品の時刻表から引く。見せ場の形も)
const beatQuestFxTameOf = (b, last) => {
  const o = beatQuestFxOf(b, last), a = beatQuestFxActOf(o.sp, o.tech, o.id, o.el), L = new Set(); if (!a || typeof battleFxBoostActTime !== 'function') return L;
  try { battleFxBoostActTime({ act: a.act, skill: a.skill }, 1450); for (const unique of [false, true]) { const r = battleFxBoostActBook[a.act]({ skill: a.skill, unique, crit: !!o.crit, short: false }, { x: 60, y: 420 }, { x: 200, y: 160 }); r.se.forEach(([t, f, g]) => { if (t < r.I && g >= 0.3 && /^audio\//.test(f)) L.add(f); }); } } catch (e) { /* 引けない時は、鳴らす時に読む */ }
  return L;
};
// 演奏を始める時: この番に出る技(use = [[出す子, 技の id] …])のほかの技だけが使う音を手放す。演奏中のメモリを減らす(2026-12-25)
//   戻ると戦いの画面が作り直され、上の先読みがもう一度走るので、次の番・オート・EX には全部そろっている。どの技でも使う音(せり上がり・守り・低い余韻など)は持ったまま
const beatQuestSePlayKeep = (b, use) => {
  if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.releaseSE !== 'function' || !b || !b.foe) return;
  const of = (m, id) => [...[...beatQuestFxSeOf(b, m, id)].map(beatQuestSeFile), ...BEAT_QUEST_BOUT.seOf(b, m, id)], keep = new Set([...use.flatMap(([m, id]) => of(m, id)), ...BEAT_QUEST_BOUT.seBase(), beatQuestSeFile('foe-wave')]), drop = new Set();
  [...b.members, b.foe].forEach((m) => (m.techs || []).forEach((id) => [...of(m, id), ...[...beatQuestFxSeOf(b, m, id, true)].map(beatQuestSeFile)].forEach((f) => { if (!keep.has(f)) drop.add(f); })));
  BEAT_QUEST_SE_LINE.list = BEAT_QUEST_SE_LINE.list.filter((f) => !drop.has(f)); BEAT_QUEST_SE_LINE.then = []; // 演奏の間は読み足さない。戻った時に、また並べ直す
  Audio_.releaseSE({ test: (u) => !Object.values(BEAT_QUEST_SE_SPARE).includes(u) && (drop.has(u) || BEAT_QUEST_SE_TAME.get(u) === false) });
};
// 遠征の結果を開いた時・戦いを閉じた時・クエストを出た時に、戦いの音を手放す。連戦の間は持ったまま(次の1手ですぐ鳴らすので)
const beatQuestSeLeave = () => { const b = BEAT_QUEST_STORE.get().battle; if (b && !(b.run ? b.run.ended : b.over)) return; beatQuestSongLeave(); BEAT_QUEST_SE_LINE.list = []; BEAT_QUEST_SE_LINE.then = []; if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.releaseSE === 'function') Audio_.releaseSE({ test: (u) => !Object.values(BEAT_QUEST_SE_SPARE).includes(u) && (/\/se-(?:mb-|bt2-|bq-(?!boss-|foe-wave|k-quake-|low-3))/.test(u) || BEAT_QUEST_SE_TAME.has(u)) }); }; // ボスの登場の音は、戦いを開いた瞬間に鳴るので持ったまま(合わせて1MBほど)
// ---- 技の場面をサクセスの舞台で描く時(39-beat-quest-bout.jsx)の音 ----
//   技そのものの音はサクセスの試合と同じ表(MonsucBoutSe)。その下に、せり上がり → 一瞬の「しん」→ 重い当たり → 低い余韻 の層を足す(社長 12/24「もっと迫力を」)
const BEAT_QUEST_BOUT_SE = Object.freeze({ rise: [-12, -9, -6, -4], low: [-7, -4.5, -3, -3.6], file: ['low-1', 'low-1', 'low-2', 'low-3'], again: -5, late: 22 });
// [[場面の始まりからの ms, 音, dB]]。late = 硬い当たりの山と重ねない(重ねると割れる)。q = 舞台の時刻(hit と、続けて当たる時刻 multi)
const beatQuestBoutSeList = (q, tier, { ko = false, crit = false } = {}) => {
  const S = BEAT_QUEST_BOUT_SE, L = [[Math.max(0, q.hit - 620), 'rise', S.rise[tier]], [q.hit + S.late, S.file[tier], S.low[tier]]];
  (q.multi || []).filter((m) => m > 90).slice(0, 4).forEach((m, i) => L.push([q.hit + m + S.late, 'low-1', S.low[tier] + S.again - i]));
  if (crit) L.push([q.hit + 70, 'crit-ring', -13]); if (ko) L.push([q.hit + 1080, 'low-2', -4], [q.hit + 1080, 'ko-shatter', -9]);
  return L.map(([t, n, db]) => [t, beatQuestSeFile(n), db]);
};
// 重ねると音の山が 1.0 を超えて割れる技だけ、その分を下げる。'種族/技' → 0.1dB 単位。表は node tools/mode/beat-quest-bout-cover-check.js --trim が作る
const BEAT_QUEST_BOUT_TRIM = Object.freeze({ 'Mocchi/ぺろりん': 20, 'Mocchi/宵闇ざくら': 4, 'Suezo/クロノキネシス': 6, 'Suezo/ラブインパクト': 13, 'Suezo/食う': 4, 'Suezo/超熱視線': 14, 'Golem/地震': 14, 'Golem/合掌': 2, 'Tiger/ひっかき': 15, 'Tiger/影撃': 2, 'Tiger/空中回転アタック': 4, 'Tiger/雷撃コンボ': 4, 'Tiger/ブリザード': 11, 'Tiger/落雷共鳴': 6, 'Tiger/終狼咆哮': 34, 'Ham/ドラゴンパンチ': 11, 'Ham/大砲屁': 12, 'Ham/回し蹴り': 8, 'Ham/瞬撃': 3, 'Ham/ドラゴンキック': 7, 'Pixie/サンダー': 2, 'Pixie/なげキッス': 4, 'Pixie/ギガレイ': 13, 'Pixie/投げ飛ばし': 5, 'Pixie/ギガサンダー': 25, 'Pixie/ファイトクラウド': 6, 'Pixie/コズミックバン': 9, 'Mia/サンダー': 2, 'Mia/なげキッス': 4, 'Mia/ギガレイ': 13, 'Mia/投げ飛ばし': 5, 'Mia/ギガサンダー': 25, 'Mia/ファイトクラウド': 6, 'Mia/コズミックバン': 9, 'Pandora/エクリプスキッス': 9, 'Pandora/アビスサンダー': 11, 'Pandora/ダークライトニング': 7, 'Pandora/アストラルクロスレイ': 6, 'Pandora/エクリプスノヴァ': 6, 'Pandora/カオスファイトクラウド': 18, 'Pandora/カオスビッグバン': 8, 'Pandora/ノヴァコズミックバン': 35, 'Monol/針ぶっさし': 4, 'Monol/トリオビームX': 1, 'Monol/大たおれこみ': 2, 'Monol/超おんば': 7, 'Monol/トリオビームY': 11, 'Monol/オーロラゲート': 27, 'Monol/ドリルアタック': 20, 'Monol/クリムゾンブレイク': 4, 'Monol/トリオビーム∞': 19, 'Oboro/根っこ': 6, 'Oboro/種マシンガン': 13, 'Oboro/乱れ咲き': 7, 'Oboro/デスブルーム': 19, 'Plant/根っこ': 6, 'Plant/種マシンガン': 13, 'Plant/乱れ咲き': 7, 'Plant/デスブルーム': 19, 'Zan/アサルトレイド': 16, 'Eiki/花裂き': 8, 'Eiki/花霞斬': 1, 'Eiki/桜月輪': 3, 'Eiki/千華氷嵐': 2, 'Eiki/緋桜六華閃': 21, 'Eiki/絶影桜華乱舞': 7, 'Eiki/絶華緋閃・零桜': 2, 'KenshiMocchi/ヴォーパル・ストライク': 3, 'KenshiMocchi/ジ・エクリプス': 15, 'Mitarashi/ぺろりん': 20, 'Mitarashi/宵闇ざくら': 4, 'Ark/翔べ震律の刃よ': 3, 'Ark/白き誓い切なる願い': 2, 'Ark/熾天の剣よ降り立て': 34, 'Ark/祈れ輪廻の環よ': 10, 'Ark/聖光よ奇跡を灯せ': 4, 'Ark/灰よ還りて聖火となれ': 6, 'Ark/天の慈悲よ示されよ': 7, 'Ark/黎明よ終焉を照らせ': 23, 'Floriel/風花よ宵を斬り裂け': 15, 'Floriel/雪蕾よ静寂を砕け': 6, 'Floriel/花明かりよ地平を渡れ': 3, 'Floriel/聖夜の花鐘よ雪天に鳴れ': 13, 'Floriel/雪原の花よ奇跡を灯せ': 17, 'Floriel/終わらぬ冬よ万花に還れ': 24, 'Floriel/花束よ誓いの剣と成れ': 6, 'Floriel/幽幻なる氷華の大輪': 14, 'Iblis/翔べ震律の刃よ': 3, 'Iblis/白き誓い切なる願い': 2, 'Iblis/熾天の剣よ降り立て': 34, 'Iblis/祈れ輪廻の環よ': 10, 'Iblis/聖光よ奇跡を灯せ': 4, 'Iblis/灰よ還りて聖火となれ': 6, 'Iblis/天の慈悲よ示されよ': 7, 'Iblis/黎明よ終焉を照らせ': 23, 'Snegurochka/ブラッドミスト': 6, 'Snegurochka/ジングルベル': 9, 'Snegurochka/アクアブラスト': 8, 'Snegurochka/ホワイトストーム': 9, 'Snegurochka/アクアウォール': 10, 'Undine/ブラッドミスト': 6, 'Undine/アクアブラスト': 8, 'Undine/ホワイトストーム': 9, 'Undine/アクアウォール': 10, 'Yaobikuni/ブラッドミスト': 6, 'Yaobikuni/アクアブラスト': 8, 'Yaobikuni/ホワイトストーム': 9, 'Yaobikuni/アクアウォール': 10, 'Yggdrasil/メテオストーム': 17, 'Yggdrasil/キャンディボム': 2, 'Yggdrasil/苺大噴': 6, 'Yggdrasil/エターナルアーク': 19, 'Yggdrasil/コスモフルーツ': 18, 'MelWhip/ライスシャワー': 16, 'MelWhip/メテオストーム': 17, 'MelWhip/キャンディボム': 2, 'MelWhip/苺大噴': 6, 'MelWhip/ケーキ入刀': 19, 'MelWhip/エターナルアーク': 19, 'MelWhip/コスモフルーツ': 18, 'Melody/マリーランド大玉転がし': 4, 'Melody/ドリームパワー': 20, 'Melody/ピンクバースト': 4, 'Melody/メロディタクト': 14, 'Melody/スウィートパレード': 3, 'Kuromy/ダークパワー': 18, 'Kuromy/恨み帳メテオ': 4, 'Kuromy/ダークオーロラ': 6, 'Ghost/ピコピコハンマー': 16, 'Ghost/連続カード': 5, 'Ghost/スリーセブン': 12, 'Ghost/コンビネーション': 4, 'Ghost/Woフォーチュン': 12, 'Spooky/ピコピコハンマー': 16, 'Spooky/連続カード': 5, 'Spooky/スリーセブン': 12, 'Spooky/コンビネーション': 4, 'Spooky/Woフォーチュン': 12, 'Illumine/シールドバッシュ': 7, 'Illumine/アサシンクロウ': 11, 'Illumine/クリムゾンノヴァ': 19, 'Illumine/ミラージュクロウ': 3, 'Illumine/レクイエムエンド': 5, 'Dreamy/シールドバッシュ': 7, 'Dreamy/アサシンクロウ': 11, 'Dreamy/クリムゾンノヴァ': 19, 'Dreamy/ミラージュクロウ': 3, 'Dreamy/レクイエムエンド': 5, 'Kyubi/神光石火': 7, 'Kyubi/煉獄九尾陣': 26, 'Kyubi/天河天翔': 19, 'Kyubi/八嵐天衝': 20, 'Kyubi/炸裂気泡陣': 18, 'Orihime/神光石火': 7, 'Orihime/煉獄九尾陣': 26, 'Orihime/天河天翔': 19, 'Orihime/八嵐天衝': 20, 'Orihime/炸裂気泡陣': 18 });
// 敵の番: 守りの玉の音まで重ねると割れる技だけ、さらに下げる(同じ --trim が作る)
const BEAT_QUEST_FOE_TRIM = Object.freeze({ 'Mocchi/超モッチ砲': 3, 'Suezo/かみつき': 3, 'Golem/合掌': 6, 'Tiger/かみつき': 10, 'Tiger/影撃': 4, 'Tiger/ライジングブースト': 8, 'Pixie/ギガライトニング': 3, 'Plant/捕食': 1, 'Ghost/大きなおとしもの': 9, 'Spooky/カード・クラブ': 2, 'Spooky/ドクロビーム': 4, 'Spooky/大きなおとしもの': 9, 'Spooky/スリーセブン': 4 });
const beatQuestFoeTrim = (key) => -(BEAT_QUEST_FOE_TRIM[key] || 0) / 10;
const beatQuestBoutTrim = (key) => -(BEAT_QUEST_BOUT_TRIM[key] || 0) / 10;
// 敵だけの技の音: 振り付けの se = [技の瞬間, 音, dB, 高さ]。時刻は marks(当たりを 0 とした ms)から引く。{ guard } = 守りの壁の音(2 みごとに受けた・1 受けた・0 割れた)
const BEAT_QUEST_FOE_GUARD_SE = Object.freeze({ 2: [['mb-guard-hit', -2, 1.1], ['mb-p-bell', -8, 1.2]], 1: [['mb-guard-hit', -3, 1]], 0: [['mb-p-glass-break', -5, 0.9]] });
const beatQuestFoeOwnSe = (q, row) => (row || []).flatMap(([at, n, db, rate = 1]) => [].concat(at === 'hit' ? 0 : (q.marks || {})[at]).filter(Number.isFinite).map((v) => [Math.max(0, q.hit + v), `audio/se-${n}.mp3`, db + BEAT_QUEST_SE.master, rate]));
const beatQuestFoeGuardSe = (q, lv) => (BEAT_QUEST_FOE_GUARD_SE[lv] || []).map(([n, db, rate]) => [q.hit + (lv ? 0 : 40), `audio/se-${n}.mp3`, db + BEAT_QUEST_SE.master, rate]);
const beatQuestFoeOwnSeLoad = (names) => { if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.preloadSE !== 'function') return; const S = new Set(Object.values(BEAT_QUEST_FOE_GUARD_SE).flat().map((x) => x[0])); names.forEach((n) => { const r = (MSX_FX_MOVES.bqfoe || {})[n.split('/')[1]]; if (r) (r.se || []).forEach((x) => S.add(x[1])); }); S.forEach((n) => Audio_.preloadSE(`audio/se-${n}.mp3`)); };

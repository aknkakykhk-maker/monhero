#!/usr/bin/env node
// 事件簿の登場人物の一覧の見張り(2026-12-01 社長「残りのメンバーの表示の仕組みってどうなってんの？作りからしておかしいよね？」→ 作りから直す・r1201-018)。
//   一覧(生死・行方不明・けが・黒いサンタの判・「ここにのこったのは◯人」)は、通った行の積み上げ(cur.panel)ではなく、
//   いまいる場所から表(xmasNovelCastTable / xmasNovelCastAt)で求め直す。ここでは、その表が物語どおりかを機械で確かめる。
//   1. 本物の進め方(エンジン)で物語の頭から全部の分かれ道をたどり(点数は結末の文にだけ効き、名指しした人は次の推理で上書きされ判は最後の推理のあとにしか無いので、重複の印に入れない)、通った道の panel 行を自分で積み上げた「本当の状態」と、
//      その場所で表が出す状態が、すべての panel 行で同じか(同じ場所に違う状態で着く道があれば NG)
//   2. 全章の頭・全結末・地図の分かれ道(問いの行)・行の途中へ跳ぶ所で、表が「入口の状態」を1つに決められているか
//   3. 選び直し(結末から問いへ戻る)・章から読み直し・古い保存(cur.panel が食い違う)でも、表示が表どおりか(cur.panel を見ていないか)
//   4. 黒いサンタの判(END-B)が、名簿の並びではなく台本の文のとおりの順か(名指しした人ごと)
//   5. 正典 CANON.md の「亡くなった」人が、その区間の場面の終わりで暗くなっているか
//   6. 画面が一覧を cur.panel から出していないか(xmasNovelCastAt を使っているか)
// 使い方: node tools/novel/xmas-novel-cast-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, XMAS_NOVEL_CAST, xmasNovelSceneById, xmasNovelFindRow, xmasNovelRowAt, xmasNovelRetryCur, xmasNovelJump, xmasNovelSettle, xmasNovelStep,
  xmasNovelApplyRow, xmasNovelAnswer, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelCondOk, xmasNovelScoreOf, xmasNovelAccusedOf, xmasNovelFreshCur, xmasNovelNormalizeCur,
  xmasNovelCastTable, xmasNovelCastAt, xmasNovelCastOps, xmasNovelCastStamp, xmasNovelCastStateKey, xmasNovelChapters, xmasNovelChapterHead, xmasNovelEndTitleRow, XMAS_NOVEL_STAMP_WHO };`, ctx);
const E = ctx.E;
const S = E.XMAS_NOVEL_SCRIPT;
const fails = [];
const fail = (m) => fails.push(m);
const K = (st) => E.xmasNovelCastStateKey(st);
const NAME = Object.fromEntries(E.XMAS_NOVEL_CAST.map((c) => [c.id, c.name]));
const show = (st) => Object.keys(st || {}).filter((k) => st[k]).map((k) => `${NAME[k] || k}:${st[k]}`).join(' ') || '(全員ふつう)';
const T = E.xmasNovelCastTable(S);

// ---- 1. 本物の進め方で全部の分かれ道をたどる ----
// 道の重複を省く印: 条件(場面・行・選択肢・返し)に出てくるフラグと手がかりだけを見る(f_<問いID> の全部を見ると数が爆発する)
const condKeys = new Set();
const walkCond = (c) => { if (c && Array.isArray(c.any)) c.any.forEach((g) => (g && Array.isArray(g.all) ? g.all : []).forEach((a) => { if (a && typeof a.k === 'string') condKeys.add(a.k); })); };
S.scenes.forEach((sc) => { walkCond(sc.cond); (sc.rows || []).forEach((r) => { walkCond(r && r.c); ((r && r.options) || []).forEach((o) => walkCond(o && o.c)); Object.keys((r && r.replies) || {}).forEach((k) => (r.replies[k] || []).forEach((x) => walkCond(x && x.c))); }); });
const COND_FLAGS = [...condKeys].filter((k) => /^f_/.test(k)).sort();
const COND_CLUES = [...condKeys].filter((k) => /^cl_/.test(k)).map((k) => k.slice(3)).sort();
const ALL_ENDS = S.scenes.filter((s) => s.ending && s.ending.id).map((s) => s.ending.id);
const panelRows = [];
S.scenes.forEach((sc) => (sc.rows || []).forEach((r, idx) => { if (r && r.t === 'panel') panelRows.push({ sc, idx, r }); }));
// 1行すすめる(xmasNovelStep と同じ。同じ場面の中で次の行が見つかる時は、場面を引き直さずに速く進める)
const BY_ID = new Map(S.scenes.map((sc) => [sc.id, sc]));
const END_TITLE = new Map(S.scenes.map((sc) => [sc.id, E.xmasNovelEndTitleRow(sc)]));
const fastStep = (c, endings) => {
  const sc = BY_ID.get(c.scene);
  const rows = (sc && sc.rows) || [];
  // 条件を見る材料(xmasNovelCtx と同じ中身。点数と名指しは、条件に出た時だけ数える)
  const cx = { read: [], flags: c.flags || {}, clues: c.clues || [], endings, get score() { return E.xmasNovelScoreOf(S, c.ans); }, get acc() { return E.xmasNovelAccusedOf(S, c); } };
  const et = END_TITLE.get(c.scene);
  for (let i = (Number(c.idx) || 0) + 1; i < rows.length; i += 1) {
    if (et && rows[i] === et) continue;
    if (E.xmasNovelCondOk(rows[i] && rows[i].c, cx)) return { cur: { ...c, idx: i }, row: rows[i], scene: sc, ending: null };
  }
  return E.xmasNovelStep(S, c, { endings, read: [] });
};
const checkedRows = new Set();
const reachedScenes = new Set();
const atQ = new Map(); // "場面#行#派" → 本当の状態(問いの行)
let steps = 0;
let mismatch = 0;
for (const endings of [[], ALL_ENDS]) {
  const seenKeys = new Set();
  const work = [];
  const fresh = E.xmasNovelFreshCur(S);
  work.push({ st: E.xmasNovelSettle(S, fresh, { endings, read: [] }), truth: {} });
  while (work.length && steps < 3000000) {
    let { st, truth } = work.pop();
    for (let guard = 0; st && st.row && guard < 6000; guard += 1) {
      steps += 1;
      const cur = st.cur;
      reachedScenes.add(cur.scene);
      const r = st.row;
      if (r.t === 'panel') {
        if (E.xmasNovelCondOk(r.c, { flags: cur.flags || {} })) truth = E.xmasNovelCastStamp(S, cur, E.xmasNovelCastOps(truth, r), r);
        const shown = E.xmasNovelCastAt(S, cur);
        checkedRows.add(`${cur.scene}#${cur.idx}`);
        if (K(shown) !== K(truth) && mismatch < 30) { mismatch += 1; fail(`${cur.scene} の ${r.id}(派 ${cur.flags.f_A1 || 0}): 表は「${show(shown)}」、通った道では「${show(truth)}」`); }
      }
      if (r.t !== 'q') { st = fastStep(E.xmasNovelApplyRow(cur, r), endings); continue; }
      // 問いの行: 着いた場所と状態で重複を省く(フラグ・点・名指しまで同じなら、その先は同じ)
      const key = `${cur.scene}#${cur.idx}#${COND_FLAGS.map((k) => cur.flags[k] || 0).join(',')}#${COND_CLUES.map((n) => ((cur.clues || []).some((c) => c.n === n) ? 1 : 0)).join('')}#${K(truth)}`;
      if (seenKeys.has(key)) break;
      seenKeys.add(key);
      const qk = `${cur.scene}#${cur.idx}#${cur.flags.f_A1 || 0}`;
      if (!atQ.has(qk)) atQ.set(qk, truth);
      const shownQ = E.xmasNovelCastAt(S, cur);
      if (K(shownQ) !== K(truth) && mismatch < 30) { mismatch += 1; fail(`問い ${r.id}(${cur.scene}): 表は「${show(shownQ)}」、通った道では「${show(truth)}」`); }
      const picks = r.kind === 'action' ? E.xmasNovelOptionsOf(r, E.xmasNovelCtx(S, cur, endings, [])).map((o) => o.i)
        : r.kind === 'person' ? E.XMAS_NOVEL_CAST.map((c) => c.id)
          // 突きつけ: やり直しのない推理は手がかりを全部(行き先が分かれる)。ほかは正解と、行き先のある返しを持つ外れ1つ(外れて戻るだけの物は先が同じ)
          : r.once ? (cur.clues || []).map((c) => c.n)
            : [...new Set([...(r.answer || []), ...(r.pass ? [] : (cur.clues || []).map((c) => c.n).filter((n) => !(r.answer || []).includes(n)).slice(0, 1))])];
      picks.forEach((pick) => {
        const a = E.xmasNovelAnswer(S, cur, r, pick, endings, []);
        if (a.then === 'retry') return;
        let c = a.cur; (a.replies || []).forEach((x) => { c = E.xmasNovelApplyRow(c, x); });
        const next = a.then === 'next' ? E.xmasNovelStep(S, c, { endings, read: [] }) : E.xmasNovelSettle(S, E.xmasNovelJump(S, c, a.then.to, { endings, read: [] }), { endings, read: [] });
        work.push({ st: next, truth });
      });
      st = null;
    }
  }
}
if (steps >= 3000000) fail('たどる道が多すぎて打ち切った(検査の作りを見直す)');
// panel 行のうち、本物の進め方で着かなかった物(地図・栞からだけ入る場面)は、表で入口が決まっているかだけ見る
const unreachedPanel = panelRows.filter(({ sc, idx }) => !checkedRows.has(`${sc.id}#${idx}`));
unreachedPanel.forEach(({ sc, r }) => { if (!T.at[sc.id]) fail(`${sc.id} の ${r.id}: 表に入口の状態が無い(物語の頭からたどれない場面の panel 行)`); });

// ---- 2. 全章の頭・全結末・問いの行・行の途中へ跳ぶ所で、入口の状態が1つに決まっているか ----
const sidesOf = (sid) => Object.keys(T.at[sid] || {});
const panelAfter = (sc) => (sc.rows || []).some((r) => r && r.t === 'panel');
// 違う状態で入れる場面(null)の先に panel 行があれば NG(その場面と、そこから行ける場面)
Object.keys(T.at).forEach((sid) => sidesOf(sid).forEach((v) => {
  if (T.at[sid][v] !== null) return;
  const sc = E.xmasNovelSceneById(S, sid);
  if (sc && panelAfter(sc)) fail(`${sid}(${v}): 違う状態で入れる場面に panel 行がある(表で1つに決められない)`);
}));
// 行の途中へ跳ぶ所(問いの行への跳び・選び直し): 入口の状態 + 前の panel 行 と同じか
Object.keys(T.rows).forEach((k) => {
  const [sid, i] = k.split('#');
  Object.keys(T.rows[k]).forEach((v) => {
    // 表の組(「f_A1=2&f_kg1=0…」)を全部フラグに戻す(並び行の条件に f_A1 以外のフラグが出る道・r1202-013 カノンの亡霊)
    const flags = {};
    v.split('&').forEach((kv) => { const [fk, fv] = kv.split('='); if (fk) flags[fk] = Number(fv) || 0; });
    const want = E.xmasNovelCastAt(S, { scene: sid, idx: Number(i), flags, ans: {} }, { before: true });
    T.rows[k][v].forEach((st) => { if (K(st) !== K(want)) fail(`${sid} の ${i} 行目へ跳ぶ道(${v}): 跳んだ先の状態「${show(st)}」が、表の「${show(want)}」と違う`); });
  });
});
const heads = E.xmasNovelChapters(S).map((ch) => ({ ch, head: E.xmasNovelChapterHead(S, ch.id) })).filter((x) => x.head);
heads.forEach(({ ch, head }) => { if (!T.at[head.id] && !ch.past && !ch.outside) fail(`${ch.disp || ch.id} の頭 ${head.id} が表に無い`); });
const ends = S.scenes.filter((s) => s.ending);
const endsWithPanel = ends.filter(panelAfter);
endsWithPanel.forEach((e) => { if (!T.at[e.id]) fail(`結末 ${e.id} に panel 行があるのに、表に入口が無い`); });

// ---- 3. 選び直し・章から読み直し・古い保存(cur.panel が食い違う)でも、表示は場所だけで決まる ----
let retries = 0;
ends.forEach((e) => {
  const t = e.next && !E.xmasNovelSceneById(S, e.next) ? E.xmasNovelFindRow(S, e.next) : null;
  if (!t) return;
  [1, 2].forEach((side) => {
    // 結末に着いた時の状態(死の印付き)のまま、地図の記録なしで問いへ戻る(前の不具合の形)
    const dead = { scene: e.id, idx: (e.rows || []).length, flags: { f_A1: side }, clues: [], ans: {}, panel: { atsu: 'dead', sorashido: 'dead', myua: 'missing' } };
    const back = E.xmasNovelRetryCur(S, dead, e.next, null, null);
    const want = atQ.get(`${back.scene}#${back.idx}#${side}`);
    const shown = E.xmasNovelCastAt(S, back);
    if (want && K(shown) !== K(want)) fail(`${e.id} の「選び直す」(派 ${side}): 戻った先の一覧が「${show(shown)}」(問いの時点は「${show(want)}」)`);
    retries += 1;
  });
});
heads.forEach(({ head }) => [1, 2].forEach((side) => {
  const polluted = { scene: head.id, idx: 0, flags: { f_A1: side }, clues: [], ans: {}, panel: { atsu: 'santa', kiki: 'dead' } };
  const a = E.xmasNovelCastAt(S, polluted); const b = E.xmasNovelCastAt(S, { ...polluted, panel: {} });
  if (K(a) !== K(b)) fail(`${head.id}: 古い保存の cur.panel で一覧が変わる`);
}));
// 古い保存の cur.panel は読めるまま残す(正規化で消えない)
const kept = E.xmasNovelNormalizeCur({ scene: 'C3-1', idx: 0, flags: {}, clues: [], ans: {}, panel: { kuroba: 'dead', atsu: 'santa' } }, S);
if (!kept || !kept.panel || kept.panel.kuroba !== 'dead' || kept.panel.atsu !== 'santa') fail('古い保存の cur.panel が正規化で消えた(保存の形を変えない決まり)');

// ---- 4. 黒いサンタの判(END-B)は、台本の文のとおり ----
const endB = E.xmasNovelSceneById(S, 'END-B');
const stampRows = endB ? endB.rows.map((r, i) => ({ r, i })).filter(({ r }) => r.t === 'panel' && r.stamp) : [];
const stampIds = stampRows.filter(({ r }) => r.stamp !== 'all').map(({ r }) => r.id);
stampIds.forEach((id) => { if (!Object.prototype.hasOwnProperty.call(E.XMAS_NOVEL_STAMP_WHO, id)) fail(`END-B の判の行 ${id} に、誰に付くかが決まっていない(XMAS_NOVEL_STAMP_WHO に足す)`); });
let stampChecked = 0;
['atsu', 'myua', 'sorashido', 'kiki', 'ichika', 'kuroba'].forEach((acc) => {
  const ans = { Q11a: { t: 1, f: false, done: true, pick: acc } };
  const order = [];
  let prev = null;
  stampRows.forEach(({ r, i }) => {
    const st = E.xmasNovelCastAt(S, { scene: 'END-B', idx: i, flags: { f_A1: 1 }, ans });
    const fresh = E.XMAS_NOVEL_CAST.map((c) => c.id).filter((id) => st[id] === 'santa' && (!prev || prev[id] !== 'santa'));
    order.push(fresh.map((id) => NAME[id]).join('・') || '—');
    prev = st;
  });
  stampChecked += 1;
  const first = order[0];
  if (['atsu', 'myua', 'sorashido', 'kiki', 'ichika'].includes(acc) && first !== NAME[acc]) fail(`END-B(${NAME[acc]}を名指し): 最初の判が ${first}(名指しした人に付くはず)`);
  if (acc === 'kuroba' && first !== '—') fail(`END-B(亡くなった黒羽を名指し): 最初の判が ${first}(誰とも書かない)`);
  if (acc !== 'kiki' && order[1] !== 'きき') fail(`END-B(${NAME[acc]}を名指し): 2つめの判が ${order[1]}(ききのノートが止まる)`);
  if (order[2] !== 'ドラ') fail(`END-B(${NAME[acc]}を名指し): 3つめの判が ${order[2]}(ドラの帽子)`);
  if (acc !== 'ichika' && order[3] !== 'イチーカ') fail(`END-B(${NAME[acc]}を名指し): 4つめの判が ${order[3]}(イチーカの悲鳴)`);
  if (/あつ/.test(order.slice(0, -1).join('・')) && acc !== 'atsu') fail(`END-B(${NAME[acc]}を名指し): あつに最後より前で判が付いた(あつは最後に呼ばれて返事が無い)`);
});

// ---- 5. 正典の「亡くなった」人は、その区間の場面の終わりで暗い ----
const DIR = path.join(ROOT, 'docs/progress/event-xmas-2026');
const canonMd = fs.readFileSync(path.join(DIR, 'if-routes-r1126-115/CANON.md'), 'utf8');
const NAMEID = Object.fromEntries(E.XMAS_NOVEL_CAST.map((c) => [c.name, c.id]));
const deadAt = {}; let sec = '';
canonMd.split('\n').forEach((line) => {
  const h = line.match(/^##\s+(.*)$/); if (h) { sec = h[1]; return; }
  if (!/^居場所の表/.test(sec) || !/^\|/.test(line)) return;
  const c = line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim());
  if (c.length >= 4 && c[3] === '亡くなった' && NAMEID[c[1]]) (deadAt[c[0]] = deadAt[c[0]] || []).push(NAMEID[c[1]]);
});
// 区間 → 場面: 「日付の並び」の章・場面(C3-1〜C3-4・幕間 C3-M など)。区間の最後の場面の終わりで見る
//   (区間の途中で亡くなる人がいるので、区間の最後に暗くなっていればよい)。逆に、表で亡くなった人は正典でも亡くなった人か
//   (きゅうこだけは、正典で「隠れている」= みんなが亡くなったと思っている間なので外す)
const spanScenes = {}; sec = '';
canonMd.split('\n').forEach((line) => {
  const h = line.match(/^##\s+(.*)$/); if (h) { sec = h[1]; return; }
  if (!/^日付の並び/.test(sec) || !/^\|/.test(line)) return;
  const c = line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((x) => x.trim());
  if (c.length < 3 || !/^D\d/.test(c[0])) return;
  const ids = [];
  c[2].replace(/(C\d+)-(\d+)〜C\d+-(\d+)|(C\d+-[0-9A-Z]+)/g, (m, ch, a, b, one) => {
    if (one) ids.push(one); else for (let k = Number(a); k <= Number(b); k += 1) ids.push(`${ch}-${k}`);
    return m;
  });
  spanScenes[c[0]] = ids;
});
let canonChecked = 0;
Object.keys(spanScenes).forEach((span) => {
  const ids = spanScenes[span].filter((id) => E.xmasNovelSceneById(S, id) && T.at[id]);
  if (!ids.length || !/^C[1-7]-/.test(ids[ids.length - 1])) return; // 本編の1回目の推理まで(後半は道で違う・正典に書かない)
  const sc = E.xmasNovelSceneById(S, ids[ids.length - 1]);
  [1, 2].forEach((side) => {
    const st = E.xmasNovelCastAt(S, { scene: sc.id, idx: (sc.rows || []).length, flags: { f_A1: side }, ans: {} });
    (deadAt[span] || []).forEach((id) => { if (st[id] !== 'dead') fail(`${sc.id}(区間 ${span} の終わり): 正典で亡くなった ${NAME[id]} が、一覧で「${st[id] || 'ふつう'}」`); });
    Object.keys(st).filter((id) => st[id] === 'dead' && id !== 'kyuko').forEach((id) => { if (!(deadAt[span] || []).includes(id)) fail(`${sc.id}(区間 ${span} の終わり): 一覧で亡くなった ${NAME[id]} が、正典では亡くなっていない`); });
    canonChecked += 1;
  });
});
if (canonChecked < 16) fail(`正典と突き合わせた場面が ${canonChecked} しかない(検査の前提が崩れた)`);

// ---- 6. 画面は一覧を cur.panel から出さない ----
const screen = fs.readFileSync(P('79-screen-xmas-novel.jsx'), 'utf8');
if (/states=\{[^}]*cur\.panel/.test(screen) || /xmasNovelPanelLine\([^)]*cur\.panel/.test(screen)) fail('画面が一覧を cur.panel(持ち歩いた積み上げ)から出している');
if ((screen.match(/xmasNovelCastAt\(/g) || []).length < 3) fail('画面の一覧・文・変わった人が xmasNovelCastAt(表)から出ていない');

if (checkedRows.size < panelRows.length * 0.8) fail(`本物の進め方で確かめた panel 行が ${checkedRows.size}/${panelRows.length} しかない`);
if (fails.length) {
  console.error(`✗ 事件簿の登場人物の一覧の検査で ${fails.length} 件`);
  fails.slice(0, 25).forEach((m) => console.error(`  - ${m}`));
  process.exit(1);
}
console.log(`✓ 事件簿の登場人物の一覧: panel 行 ${panelRows.length} 件のうち ${checkedRows.size} 件を全分岐(${steps} 歩)で表と突き合わせ・章の頭 ${heads.length}・結末 ${ends.length}(一覧のある結末 ${endsWithPanel.length})・選び直し ${retries} 回・判の順 ${stampChecked} 通り・正典 ${canonChecked} 場面`);

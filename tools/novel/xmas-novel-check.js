#!/usr/bin/env node
// クリスマスのミステリーノベルの見張り(台帳 r1126-022)。
//   1. 生成物(79-xmas-novel-script.jsx)が台本と同じか(xmas-novel-build.js --check と同じ)
//   2. 分かれ道を全部たどる: 行動の選択は全部の選択肢、推理の問いは「一発目で正解」と「まちがえてから正解」の両方、
//      人を選ぶ問いは返しの決まっている人も選ぶ。どの道も止まらずにエンディングへ着くか・どのエンディングにも着けるか
//   3. 保存の正規化: 壊れた値・古い場面IDを入れても落ちず、既定へ戻るか
//   4. 画面の部品に、決まった入口(openXmasNovel・XmasNovelScreen)があるか
// 使い方: node tools/novel/xmas-novel-check.js   (結果は最後の数行だけ見ればよい)
//         node tools/novel/xmas-novel-check.js --sample   仮の台本(SAMPLE.md)の分かれ道をたどる(生成物は見ない)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const fails = [];
const fail = (m) => fails.push(m);

const SAMPLE_MODE = process.argv.includes('--sample');
// 1. 生成物
if (!SAMPLE_MODE) try { execFileSync(process.execPath, [path.join(__dirname, 'xmas-novel-build.js'), '--check'], { stdio: 'pipe' }); }
catch (e) { fail(`生成物が台本と違う(node tools/novel/xmas-novel-build.js で作り直す)\n${String(e.stdout || '').split('\n').slice(-4).join('\n')}`); }

// たどるときは、エンディングを全部見たあとの状態にする(真グッドのあとだけ出る、おまけの選択肢も通る・r1126-062)
let SEEN = [];
// 2. 読み込み(純粋な部品なので、そのまま vm で動かせる)
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelApplyRow, xmasNovelJump, xmasNovelOptionsOf,
  xmasNovelCtx, xmasNovelPersonChoices, xmasNovelNormalize, xmasNovelScoreGroups, xmasNovelRecordFirst, xmasNovelRecordEnding, xmasNovelPlayableAt, xmasNovelReadableAt, XMAS_NOVEL_GAME };`, ctx);
const E = ctx.E;
const S = SAMPLE_MODE ? require('./xmas-novel-build.js').parseScript(fs.readFileSync(path.join(ROOT, 'docs/progress/xmas-novel/SAMPLE.md'), 'utf8'), 'docs/progress/xmas-novel/SAMPLE.md') : E.XMAS_NOVEL_SCRIPT;
SEEN = E.xmasNovelScenes ? E.xmasNovelScenes(S).filter((x) => x.ending).map((x) => x.ending.id) : (S.scenes || []).filter((x) => x.ending).map((x) => x.ending.id);
const endingsAll = S.scenes.filter((s) => s.ending).map((s) => s.ending.id);
const reached = new Map();
let paths = 0; let stuck = 0;
const visited = new Set();
const endBranchSeen = new Set();
const MAX_PATHS = 80000; // r1126-108 で分かれ道が増え、4000 では A1 の③(おまけ)までたどり着けなくなった。r1126-115 追記19 の途中で主役が変わる道(M2 ははじめから出る)で 20000 では過去編の END-I2 まで届かなくなった

// 返しを読んだあと then のとおりに進める(画面の XmasNovelScreen と同じ手順)
const afterAnswer = (res, q) => {
  let cur = res.cur;
  (res.replies || []).forEach((r) => { cur = E.xmasNovelApplyRow(cur, r); });
  if (res.then === 'retry') return { cur, again: true };
  if (res.then && res.then.to) return { cur: E.xmasNovelJump(S, cur, res.then.to), jumped: true };
  return { cur: { ...cur }, next: true, q };
};
const clueNames = (cur) => (cur.clues || []).map((c) => c.n);

const walk = (cur0, depth, log) => {
  if (paths >= MAX_PATHS) return;
  let st = E.xmasNovelSettle(S, cur0, { endings: SEEN });
  for (let steps = 0; steps < 5000; steps += 1) {
    if (!st.row) {
      paths += 1;
      if (st.ending) {
        const e = st.ending.id; reached.set(e, (reached.get(e) || 0) + 1);
        // パネル: 全滅のバッドエンド(END-B)の終わりは12人みんな暗い(END-B2 は全滅しないバッド・r1126-115 追記32) / 真グッド・ノーマルグッドは、きゅうこの「死んだと見せかけ」が外れている
        const pn = st.cur.panel || {};
        if (st.ending.kind === 'bad' && e === 'END-B' && S.src.includes('SCRIPT') && Object.keys(pn).filter((k) => pn[k] === 'dead' || pn[k] === 'santa').length !== 12) fail(`${e}: 終わりのパネルが12人みんな暗くなっていない ${JSON.stringify(pn)}`);
        if ((e === 'END-G' || e === 'END-N') && pn.kyuko) fail(`${e}: きゅうこのパネルが戻っていない(${pn.kyuko})`);
        // あつルートなどの「選び直す」(次: 問いの行)は、選び直したあとも先へ進めるか、1回だけ見る
        if (st.scene.next && !S.scenes.some((x) => x.id === st.scene.next) && depth < 3) walk(E.xmasNovelJump(S, st.cur, st.scene.next), depth + 1, [...log, `${e}→${st.scene.next}`]);
      } else { stuck += 1; if (stuck <= 5) fail(`エンディングに着かずに止まった: ${st.cur.scene} ${log.slice(-6).join(' > ')}`); }
      return;
    }
    const row = st.row;
    visited.add(st.cur.scene);
    if (row.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, row), { endings: SEEN }); continue; }
    // 問い: 分かれる
    const tries = [];
    if (row.kind === 'action') {
      const opts = E.xmasNovelOptionsOf(row, E.xmasNovelCtx(S, st.cur, SEEN));
      // 見たエンディングで出る選択肢(おまけ・end_G)は、まだ見ていないときに出ないこと
      const gated = (row.options || []).filter((o) => JSON.stringify(o.c || '').includes('end_'));
      if (gated.length && E.xmasNovelOptionsOf(row, E.xmasNovelCtx(S, st.cur, [])).some((o) => gated.some((g) => g.x === o.x))) fail(`${row.id}: エンディングを見る前から、見たあとだけの選択肢が出ている`);
      if (!opts.length) { fail(`${row.id}: 出せる選択肢が1つも無い`); return; }
      // 強制バッド・偽りエンドなど、エンディングの章(END)の場面へ飛ぶ枝は、同じ選択・同じ派で一度たどれば十分(戻るだけ・r1126-108 で道が増えて上限を超えた)
      opts.forEach((o) => {
        const sc = o.to ? S.scenes.find((x) => x.id === o.to) : null;
        if (sc && sc.chapter === 'END') { const key = `${row.id}|${o.i}|${(st.cur.flags || {}).f_A1 || 0}`; if (endBranchSeen.has(key)) return; endBranchSeen.add(key); }
        // 主役の探偵が入れ替わる枝(f_DET を書く選択肢・r1126-115 追記19 の途中の分かれ道)も、同じ選択・同じ派で一度たどれば十分(その先は版の場面の1本道。3人分の枝で道が上限を超えるため)
        if (JSON.stringify(o.set || '').includes('f_DET') && !/^A1$/.test(row.id)) { const key = `det|${row.id}|${o.i}|${(st.cur.flags || {}).f_A1 || 0}`; if (endBranchSeen.has(key)) return; endBranchSeen.add(key); }
        // 遅れて効く危ない選択(f_late_*=1 を書く・2026-11-29 強制バッドの入口を散らす)も、同じ選択・同じ派で一度たどれば十分(数場面先で強制バッドへ入って戻るだけ)
        if ((o.set || []).some((x) => /^f_late_/.test(x.k) && x.v === 1)) { const key = `late|${row.id}|${o.i}|${(st.cur.flags || {}).f_A1 || 0}`; if (endBranchSeen.has(key)) return; endBranchSeen.add(key); }
        tries.push([o.i]);
      });
    } else {
      const ans = row.answer || [];
      if (row.kind === 'present' && row.once) {
        // やり直しのない突きつけ(1回目の推理の3段目・4段目・r1126-115 追記37): 正解と外れを1回ずつ。
        //   正解の手がかりを拾い損ねた道では選べないので、外れの行き先(後半)だけをたどる(拾い損ねは台本どおりの道)
        const have = clueNames(st.cur);
        const okClue = ans.find((a) => have.includes(a));
        const wrong = have.find((n) => !ans.includes(n));
        if (okClue) tries.push([okClue]);
        if (wrong) tries.push([wrong]);
        if (!okClue && !wrong) { fail(`${row.id}: 手がかり帳が空で、突きつけられない`); return; }
      } else if (row.kind === 'present') {
        const have = clueNames(st.cur);
        if (!ans.some((a) => have.includes(a))) { fail(`${row.id}: 正解の手がかり(${ans.join(' / ')})が、この問いまでに手がかり帳にたまっていない(道: ${log.slice(-4).join(' > ')})`); return; }
        const wrong = have.find((n) => !ans.includes(n));
        // 一発目でフラグが決まる問いだけ分ける(ほかは、まちがえてから正解の1本道。行き先は変わらないので道の数を増やさない)
        if (row.first || !wrong) tries.push([ans.find((a) => have.includes(a))]);
        if (wrong) tries.push([wrong, ans.find((a) => have.includes(a))]);
      } else if (row.once) {
        // やり直しのない推理: 正解・行き先の決まった人・ほかの人・「まだ決めない」を1回ずつ
        const people = E.xmasNovelPersonChoices().map((p) => p.id);
        const keys = new Set([ans[0], ...Object.keys(row.route || {}).filter((k) => k !== '*' && !/^o\d/.test(k)), people.find((p) => !ans.includes(p) && !(row.route || {})[p]), ...(row.extra || []).map((x) => x.key)]);
        keys.forEach((k) => { if (k) tries.push([k]); });
      } else {
        const people = E.xmasNovelPersonChoices().map((p) => p.id);
        tries.push([ans[0]]);
        const special = Object.keys(row.replies || {}).filter((k) => people.includes(k) && !ans.includes(k));
        special.forEach((p) => tries.push([p, ans[0]]));
        const plain = people.find((p) => !ans.includes(p) && !special.includes(p));
        if (plain) tries.push([plain, ans[0]]);
      }
    }
    tries.forEach((seq) => {
      let cur = st.cur;
      for (const pick of seq) {
        const res = E.xmasNovelAnswer(S, cur, row, pick, SEEN);
        const a = afterAnswer(res, row);
        if (a.again) { cur = a.cur; continue; }
        if (a.jumped) { walk(a.cur, depth, [...log, `${row.id}=${pick}`]); return; }
        walk({ ...a.cur, idx: a.cur.idx + 1 }, depth, [...log, `${row.id}=${pick}`]);
        return;
      }
      fail(`${row.id}: 正解を選んでも先へ進まない`);
    });
    return;
  }
  fail(`行が多すぎて止まらない: ${st.cur.scene}`);
};
walk(E.xmasNovelFreshCur(S), 0, []);
// 過去編(真グッドのあとに「章から」で読む章・r1126-046): はじめの場面から読むと、章の場面を全部通り、エンディングに着かずに終わるか
S.chapters.filter((c) => c.past).forEach((c) => {
  const first = S.scenes.find((x) => x.chapter === c.id);
  if (!first) { fail(`${c.id}: 過去編の場面が無い`); return; }
  let st = E.xmasNovelSettle(S, { ...E.xmasNovelFreshCur(S), scene: first.id, idx: 0 }, { endings: SEEN });
  const seen = new Set();
  for (let n = 0; n < 2000 && st.row; n += 1) {
    seen.add(st.cur.scene); visited.add(st.cur.scene);
    if (st.scene && st.scene.chapter !== c.id) { fail(`${c.id}: 過去編から別の章(${st.scene.id})へ出てしまう`); break; }
    if (st.row.t === 'q') {
      // もしもの道の入口(r1126-108 第4弾 A12i)だけは置いてよい: 行動の選択で、①が今までの道・②から先が全部【もしも】(金の文字)
      const row = st.row;
      const opts = row.kind === 'action' ? (row.options || []) : [];
      if (!opts.length || opts[0].gold || !opts.slice(1).length || !opts.slice(1).every((o) => o.gold)) { fail(`${c.id}: 過去編に選択がある(${row.id})`); break; }
      opts.slice(1).forEach((o, k) => {
        const a = afterAnswer(E.xmasNovelAnswer(S, st.cur, row, k + 1, SEEN), row);
        walk(a.jumped ? a.cur : { ...a.cur, idx: a.cur.idx + 1 }, 0, [`${row.id}=${k + 1}`]);
      });
      const a0 = afterAnswer(E.xmasNovelAnswer(S, st.cur, row, 0, SEEN), row);
      st = a0.jumped ? E.xmasNovelSettle(S, a0.cur, { endings: SEEN }) : E.xmasNovelStep(S, a0.cur, { endings: SEEN });
      continue;
    }
    st = E.xmasNovelStep(S, st.cur, { endings: SEEN });
  }
  if (st.ending) fail(`${c.id}: 過去編のあとにエンディング(${st.ending.id})へ進んでしまう`);
  const miss = S.scenes.filter((x) => x.chapter === c.id && !seen.has(x.id)).map((x) => x.id);
  if (miss.length) fail(`${c.id}: 過去編で通らない場面 ${miss.join(' ')}`);
  if (S.scenes.some((x) => x.chapter === c.id && !x.jumpOnly)) fail(`${c.id}: 過去編の場面が並びで入れる形になっている(本編から迷いこむ)`);
});
// 着けないエンディングは、台本の「次」の書き損じのことが多いので注意に出す(1つも着けなければ止める)。過去編の中のもしもの道(A12i)も数えるので、過去編のあとで
const unreached = endingsAll.filter((e) => !reached.has(e));
if (!reached.size) fail('どのエンディングにも着かない');
unreached.forEach((e) => fail(`エンディング ${e} に着く道が無い(台本の「次」を確かめる)`));
// どの道でも通らない場面(台本の「次」の書き損じのことが多い)。台本係へ知らせる注意で、止めない
const unvisited = S.scenes.filter((s) => !visited.has(s.id) && !(s.rows || []).every((r) => r.t === 'flag')).map((s) => s.id);

// 3. 保存の正規化
const bad = [null, 1, 'x', [], { v: 9, cur: { scene: 'C99-9', idx: -3 }, read: 'no', endings: [1, 'END-G', 'END-G'], first: { Q: { f: 'yes' } }, snaps: { C1: 3, zz: {} }, auto: 7 },
  { cur: { scene: S.scenes[0].id, idx: 2, flags: { f_a: 1, f_b: 'x', bad: 2 }, clues: [{ n: 'a' }, 3], ans: { Q: { t: 'x' } }, panel: { kyuko: 'dead', nobody: 'dead', dra: 'zzz' } } }];
bad.forEach((b, i) => {
  try {
    const n = E.xmasNovelNormalize(b, S);
    if (n.v !== 1 || !Array.isArray(n.read) || !Array.isArray(n.endings) || typeof n.first !== 'object') fail(`正規化 ${i}: 形が崩れた`);
    if (i === 4 && n.cur && n.cur.scene !== 'C99-9') { /* 無い場面IDは null */ }
    if (i === 4 && n.cur) fail('正規化: 台本に無い場面IDの進み具合が残った');
    if (i === 4 && (n.endings.length !== 1 || n.auto !== 0)) fail('正規化: 見たエンディングの重なり・オートの値が直らない');
    if (i === 5 && n.cur && (n.cur.panel.kyuko !== 'dead' || n.cur.panel.nobody || n.cur.panel.dra)) fail('正規化: 壊れたパネルの状態が残った');
    if (i === 5 && (!n.cur || n.cur.flags.f_b !== undefined || n.cur.flags.bad !== undefined || n.cur.clues.length !== 1)) fail('正規化: 壊れたフラグ・手がかりが残った');
  } catch (e) { fail(`正規化 ${i}: 落ちた ${e.message}`); }
});
// エンドヒストリー: はじめて見た日時だけ残る・壊れた日時は捨てる
let eh = E.xmasNovelNormalize({ endAt: { 'END-G': 'x', 'END-B': '2026-12-01T00:00:00Z', bad: '2026-12-01T00:00:00Z' } }, S);
if (eh.endAt['END-G'] || !eh.endAt['END-B'] || eh.endAt.bad) fail('正規化: エンドヒストリーの日時が直らない');
eh = E.xmasNovelRecordEnding(eh, 'END-B', '2026-12-09T00:00:00Z');
if (eh.endAt['END-B'] !== '2026-12-01T00:00:00Z' || eh.endings.length !== 1) fail('エンドヒストリー: 2回目に見た日時で上書きした');
// 見たエンディングが 50 個で切れていた(エンドが57個に増えた)。上限で落とさない・はじめて見た日時が残っている物は戻す
{
  const ids = Array.from({ length: 70 }, (_, i) => `END-Z${i + 1}`);
  const big = E.xmasNovelNormalize({ endings: ids }, null);
  if (big.endings.length !== 70) fail(`正規化: 見たエンディングが ${big.endings.length} 個に切れた(70 個のはず)`);
  const cut = E.xmasNovelNormalize({ endings: ids.slice(20), endAt: Object.fromEntries(ids.map((e) => [e, '2026-12-01T00:00:00Z'])) }, null);
  if (cut.endings.length !== 70) fail(`正規化: 日時の残っている見たエンディングが戻らない(${cut.endings.length} 個)`);
  if (E.xmasNovelNormalize(cut, null).endings.length !== 70) fail('正規化: 2回通すと数が変わる');
}
// イベントの期間(11/28 10:00〜12/31 3:59・r1126-063。ランキングの受付と裏クイックの3倍に使う)
const at = (iso) => E.xmasNovelPlayableAt(Date.parse(iso));
if (at('2026-11-28T09:59:00+09:00') || !at('2026-11-28T10:00:00+09:00') || !at('2026-12-31T03:59:00+09:00') || at('2026-12-31T04:00:00+09:00')) fail('イベントの期間の境目がちがう');
// 事件簿は 11/28 10:00 からずっと読める(2026-12-22 社長「事件簿は常設コンテンツへ」)
const rd = (iso) => E.xmasNovelReadableAt(Date.parse(iso));
if (rd('2026-11-28T09:59:00+09:00') || !rd('2026-11-28T10:00:00+09:00') || !rd('2026-12-31T04:00:00+09:00') || !rd('2027-06-01T00:00:00+09:00')) fail('読める期間の境目がちがう(開幕の前は閉じ、そのあとはずっと開く)');
if (!E.XMAS_NOVEL_GAME || !E.XMAS_NOVEL_GAME.series || !E.XMAS_NOVEL_GAME.sub) fail('ゲームの名前(XMAS_NOVEL_GAME)が無い');
// 一発目の記録は、2回目から書き変えない
let sv = E.xmasNovelNormalize(null, S);
sv = E.xmasNovelRecordFirst(sv, 'Qx', false); sv = E.xmasNovelRecordFirst(sv, 'Qx', true);
if (sv.first.Qx.f !== false) fail('一発目の記録が、読み直しで書き変わる');

// 4. 画面の入口
const screen = fs.readFileSync(P('79-screen-xmas-novel.jsx'), 'utf8');
// 立ち絵の見せ方(r1126-067): 台本の印は寄り・ふだん・引きだけ。置き方は、頭がボタン列より下・切れ目が箱の上・縦横の比率どおり・見せ方の順に大きい
if (!SAMPLE_MODE) {
  const FR = ['close', 'normal', 'far'];
  S.scenes.forEach((sc) => { if (sc.frame && !FR.includes(sc.frame)) fail(`${sc.id}: 立ち絵の見せ方の印がおかしい(${sc.frame})`); (sc.rows || []).forEach((r) => { if (r.f && !FR.includes(r.f)) fail(`${r.id}: 立ち絵の見せ方の印がおかしい(${r.f})`); }); });
  // 寄り・引きは台詞の行に付ける(場面まるごとの印はやめた・r1126-115 追記15)
  const hasF = (f) => S.scenes.some((sc) => sc.frame === f || (sc.rows || []).some((r) => r.f === f));
  if (!hasF('close') || !hasF('far')) fail('立ち絵の見せ方: 寄り・引きの行が1つも無い(台本の〔立ち:寄り〕〔立ち:引き〕が読めていない)');
  // 当て方の決まり(CRAFT.md 9: 場面まるごとの印なし・寄りは場面で2行まで・引きは1行まで・寄りと引きを隣りあわせない・暗い場面で明るい差分なし)
  try { execFileSync(process.execPath, [path.join(__dirname, 'xmas-novel-stand-list.js'), '--strict'], { stdio: 'pipe' }); }
  catch (e) { fail(`立ち絵の当て方が決まりに合わない(node tools/novel/xmas-novel-stand-list.js --write で issues.tsv を見る)\n${String(e.stdout || '').trim().split('\n').slice(-1)[0]}`); }
  const cut = (a, b) => { const i = screen.indexOf(a); return i < 0 ? '' : screen.slice(i, screen.indexOf(b, i)); };
  const src = `${cut('const XMAS_NOVEL_FRAMES', 'const useXmasNovelPlace')}\nthis.F = { XMAS_NOVEL_MARKS, xmasNovelPlaceFig, xmasNovelFrameOf, XMAS_NOVEL_STAND_SPANS, xmasNovelKeepSpan };`;
  const fx = vm.createContext({});
  try { vm.runInContext(src, fx); } catch (e) { fail(`立ち絵の置き方の部品が読めない ${e.message}`); }
  const F = fx.F;
  if (F) {
    [[390, 844, 56, 674], [844, 390, 56, 390], [1180, 820, 60, 610]].forEach(([w, , top, cutY]) => {
      Object.entries(F.XMAS_NOVEL_MARKS).forEach(([who, mark]) => {
        const hs = FR.map((frame) => {
          const p = F.xmasNovelPlaceFig({ stageW: w, top, cutY, ar: 0.9, mark, frame });
          if (p.top < top - 1) fail(`${who} ${frame} ${w}px: 頭が上のボタン列にかかる(top ${p.top})`);
          if (Math.abs(p.w / p.h - 0.9) > 0.02) fail(`${who} ${frame}: 縦横の比率が変わる`);
          return p.h;
        });
        if (!(hs[0] >= hs[1] && hs[1] >= hs[2])) fail(`${who} ${w}px: 寄り ≥ ふだん ≥ 引き の大きさになっていない ${hs.join('/')}`);
      });
    });
    // 総点検 AT-2611E-137: 顔の印を持つ人は目から顎の長さがそろう / 助手はどの表情でも、見えている所(立てた指・広げた腕)が置き場の端で切れない
    [[390, 56, 674], [844, 56, 390], [1180, 60, 610]].forEach(([w, top, cutY]) => {
      FR.forEach((frame) => {
        const faces = [];
        Object.entries(F.XMAS_NOVEL_MARKS).forEach(([who, m]) => {
          if (!(m.chin > m.eye) || !(m.ar > 0)) return;
          const p = F.xmasNovelPlaceFig({ stageW: w, top, cutY, ar: m.ar, mark: m, frame, who, face: 'normal' });
          faces.push([who, p.h * (m.chin - m.eye)]);
          Object.keys((F.XMAS_NOVEL_STAND_SPANS && F.XMAS_NOVEL_STAND_SPANS[who]) || { normal: 1 }).forEach((face) => {
            const q = F.xmasNovelPlaceFig({ stageW: w, top, cutY, ar: m.ar, mark: m, frame, who, face });
            const [kl, kr] = F.xmasNovelKeepSpan(who, m, frame, face);
            const L = q.left + q.w * kl;
            const R = q.left + q.w * kr;
            if (who !== 'myua' && (L < -2 || R > w + 2)) fail(`立ち絵 ${who} ${face} ${frame} ${w}px: 見えている所が置き場の端で切れる(${Math.round(L)}〜${Math.round(R)})`);
          });
        });
        const vs = faces.map((x) => x[1]);
        if (vs.length && Math.max(...vs) > Math.min(...vs) * 1.03) fail(`立ち絵 ${frame} ${w}px: 顔(目から顎)の大きさがそろっていない ${faces.map(([k, v]) => `${k}${Math.round(v)}`).join(' ')}`);
      });
    });
    if (F.xmasNovelFrameOf({ f: 'close' }, { frame: 'far' }) !== 'close' || F.xmasNovelFrameOf({}, { frame: 'far' }) !== 'far' || F.xmasNovelFrameOf({}, {}) !== 'normal') fail('立ち絵の見せ方: 行の印 > 場面の印 > ふだん の順になっていない');
  }
}
// 黒いサンタの影は、お話の中で本当に現れた・見られた場面(帯の文が影を描く所)だけ。選択肢を待つ間・章の札には出さない。名前を伏せた声(？？？)が実際に話す行では出す(台帳 r1129・言い直し)
{
  const sheetAt = screen.indexOf('className="mh-nv-sheet"');
  const sheetPart = sheetAt >= 0 ? screen.slice(sheetAt, sheetAt + 4000) : '';
  if (/<XmasNovelStalker|<XmasNovelBossShadow/.test(sheetPart)) fail('影: 選択肢の枠の中に黒いサンタの影がある(選択肢の間は出さない)');
  if (/card\.kind === 'chapter' && <XmasNovelStalker/.test(screen)) fail('影: 章の札に黒いサンタの影がある');
  if (!/row\.n === '？？？'\) return <div[^\n]{0,200}<XmasNovelBossShadow/.test(screen)) fail('影: 名前を伏せた話し手(？？？)が話す行に黒いサンタの影が出ない(話す行では出す・r1129 言い直し)');
  if (!/\(isLine \|\| \(isBand && xmasNovelIsSilhouette\(row\)\)\) && <XmasNovelFigure/.test(screen)) fail('影: 立ち絵・影を出す条件が「台詞の行か、影を描く帯の行」になっていない(選択肢の行で出るおそれ)');
  const sil = (r) => /黒いサンタのシルエット|黒いサンタの影/.test((r && r.x) || '');
  const n = S.scenes.reduce((a, sc) => a + (sc.rows || []).filter((r) => r.t === 'band' && sil(r)).length, 0);
  if (!SAMPLE_MODE && n > 6) fail(`影: 影を描く帯が ${n} 個に増えた。本当に現れた場面か確かめ、残す理由を docs/progress/event-xmas-2026/shadow/README.md の表に足して上限を上げる`);
}
// 5. 12年前の人の絵(2026-11-29): 名札だけの行の立ち絵は「12年前」の背景の場面でだけ出る。
//    幼いきゅうこ(kyuko_child)の絵は、早い章の写真の手がかり・人物調書・遺された影・予告編(イベントの画面)に使わない(真相が割れる)
if (!SAMPLE_MODE) {
  const cutS = (a, b) => { const i = screen.indexOf(a); return i < 0 ? '' : screen.slice(i, screen.indexOf(b, i)); };
  const eng = fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8');
  const pc = vm.createContext({});
  try {
    vm.runInContext(`${cutS('const XMAS_NOVEL_BG_SHIFT', '\n});\n')}\n});\n${cutS('const xmasNovelSceneBgName', '\n};\n')}\n};\n${cutS('const xmasNovelRowWho', '\n};\n')}\n};\n`
      + `${eng.slice(eng.indexOf('const XMAS_NOVEL_PAST_FIGURES'), eng.indexOf('\n', eng.indexOf('const XMAS_NOVEL_PAST_FIGURES')))}\n`
      + 'this.R = { xmasNovelRowWho, XMAS_NOVEL_PAST_FIGURES };', pc);
  } catch (e) { fail(`12年前の人: 名札から立ち絵を引く部品が読めない ${e.message}`); }
  const R = pc.R;
  if (R) {
    const ids = Object.values(R.XMAS_NOVEL_PAST_FIGURES);
    ids.forEach((id) => {
      ['full', 'face'].forEach((k) => { const f = path.join(ROOT, 'monster-hero/images/story-guests', `${id}_${k}.webp`); if (!fs.existsSync(f)) fail(`12年前の人の絵が無い: ${path.relative(ROOT, f)}`); });
      if (!eng.includes(`id: '${id}'`)) fail(`12年前の人 ${id} が人物の表(XMAS_NOVEL_SPEAKERS_EXTRA)に無い`);
    });
    let shown = 0;
    S.scenes.forEach((sc) => (sc.rows || []).forEach((r, i) => {
      if (ids.includes(r.body) && !/12年前/.test(sc.bg || '')) fail(`${sc.id}:${r.id}: 12年前の人の影(〔遺体〕)が12年前の場面の外にある`);
      if (r.body === 'kyuko_child') fail(`${sc.id}:${r.id}: 幼いきゅうこの絵を影にしている`);
      if (r.t === 'clue' && /kyuko_child|story-guests/.test(JSON.stringify(r))) fail(`${sc.id}:${r.id}: 手がかりに人物の絵を使っている`);
      const w = R.xmasNovelRowWho(r, sc);
      if (!ids.includes(w)) return;
      shown += 1;
      if (!/^(C12|IF2|UW)-/.test(sc.id)) fail(`${sc.id}:${r.id}: 12年前の人(${w})の立ち絵が過去編・もしもの道・上書きの聖夜の外で出る`);
    }));
    if (!shown) fail('12年前の人: 立ち絵の出る行が1つも無い(名札から引けていない)');
    // 名札が「12年前」の背景の外にあるときは出さない(作った行で確かめる)
    if (R.xmasNovelRowWho({ t: 'line', n: '幼いきゅうこ', id: 'x' }, { id: 'C4-1', bg: '開かずの部屋', rows: [] }) !== '') fail('12年前の人: 今の場面でも幼いきゅうこの絵が出てしまう');
  }
  // 人物調書・遺された影・イベントの画面(予告編)・写真の手がかりで幼いきゅうこの絵を引いていない
  ['79-xmas-novel-profile.jsx', '79-xmas-novel-deaths.jsx', '79-screen-xmas-event.jsx', '79-xmas-novel-map.jsx', '79-xmas-novel-ends.jsx'].forEach((f) => {
    const p = P(f); if (fs.existsSync(p) && /kyuko_child/.test(fs.readFileSync(p, 'utf8'))) fail(`${f}: 幼いきゅうこの絵(kyuko_child)を使っている`);
  });
}
['const openXmasNovel', 'const XmasNovelScreen', 'XMAS_NOVEL_STORAGE_KEY', 'xmasNovelReadableAt(Date.now())'].forEach((w) => { if (!screen.includes(w)) fail(`画面の部品に ${w} が無い`); });
const parts = JSON.parse(fs.readFileSync(P('parts.json'), 'utf8')).parts.map((p) => p.file);
['79-xmas-novel-engine.jsx', '79-xmas-novel-script.jsx', '79-screen-xmas-novel.jsx'].forEach((f) => { if (!parts.includes(f)) fail(`parts.json に ${f} が無い`); });
if (parts.indexOf('79-screen-xmas-novel.jsx') < parts.indexOf('79-xmas-novel-script.jsx')) fail('parts.json: 画面が台本データより前にある');

const groups = E.xmasNovelScoreGroups(S).length;
console.log(`台本 ${S.src}: 場面 ${S.scenes.length} / 推理の問い(成績のまとまり) ${groups} / たどった道 ${paths}${paths >= MAX_PATHS ? '(上限で打ち切り)' : ''}`);
console.log(`着いたエンディング: ${endingsAll.map((e) => `${e}×${reached.get(e) || 0}`).join(' ')}`);
if (unreached.length) console.log(`注意: 着く道の無いエンディング ${unreached.join(' ')}(台本の「次」を確かめる)`);
if (unvisited.length) console.log(`注意: どの道でも通らない場面 ${unvisited.length} 個(台本の「次」を確かめる): ${unvisited.join(' ')}`);
if (fails.length) { console.log(`NG ${fails.length} 件`); fails.slice(0, 20).forEach((f) => console.log(`  - ${f}`)); process.exit(1); }
console.log('OK: ノベルの台本・分かれ道・保存の正規化');

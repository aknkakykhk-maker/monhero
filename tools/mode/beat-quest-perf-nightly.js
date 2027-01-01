#!/usr/bin/env node
// ビートクエストの戦いの道順(入口 → 遠征 → 技の演奏 … → 結果)の重さを、2つの版で同じ条件で測って比べる(夜の比べ nightly-perf の1手順)。
//
// 【なぜあるか】(2026-12-13 窓口「夜の重さの比べに、ビートクエストの戦いの道順を足す。演奏中の描画−buf と長い仕事を毎晩 main で測れるように」)
//   演奏の重さの比べ(rhythm-perf-gate.js)はふつうの演奏の6曲だけを流す。ビートクエストは戦いの画面の上で技の短い譜面を何度も流し、
//   番ごとに演奏の部品を作り直すので、メモリ(描画−buf)と「技を押した瞬間の長い仕事」が別に増えうる(#9904・#9910 で手で測っていた)。
//
// 使い方(先に node tools/build.js。手元の版は作業ツリーのままを測る):
//   node tools/mode/beat-quest-perf-nightly.js --base <ref>              … <ref> の版と手元を比べる(各2回・iPhone の形・遠征1回・番30まで)
//   node tools/mode/beat-quest-perf-nightly.js --base <ref> --changed    … ビートクエスト・演奏の部品・音のプログラムが変わっていなければ「対象外」で終わる
//   --runs N(既定2・交互に元→先→先→元…・2回の平均で比べる)/ --turns N(既定30)/ --json <file> 結果を書く / --device iphone|android
//   --long-runs N(既定3)… 演奏の外の長い仕事を測る回数。手元で道具が通るかだけを見る時に 1 にする
// 測るのは tools/mode/beat-quest-route-measure.js(落ちる件の担当が作った道順・物差しは tools/run/repeat-memory-measure.js と同じ)。
// 【NG の決まり】(番の数は戦いの乱数で変わるので、長い仕事は1番あたりで比べる)
//   ・描画−buf のいちばん高い所が 元 + REND_MB を超えた(#9910 の決まり「main を超えない・+10MB 以内」)
//   ・技を押した直後の長い仕事の中央値が 元×(1+PRESS_RATIO) と 元+PRESS_MIN の両方を超えた
//   ・演奏中の長い仕事の合計(1番あたり)が 元×(1+PLAY_RATIO) と 元+PLAY_MIN の両方を超えた
//   ・先の版で、ページが落ちた・ページのエラーが出た・番を1回もできなかった
//   → 終了コード 1。測れなかったら 2。対象外・OK は 0
// 【並べて見るだけの数字】演奏の外の戦いの長い仕事(50ms 超)の回数。beat-quest-long-task-measure.js を元と先で交互に LONG_RUNS 回ずつ流し、
//   中央の値と幅を出す。揺れが大きいので合否には使わない(測れなくても終了コードは変えず、理由だけを書く)。GPU に近い設定で測る(実機の重さではない)
// 本物の Supabase へは送らない(道順の道具が通信を止める)。保存データは測るブラウザの中だけ。ゲームの中身は変えない。
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const arg = (name, fallback = null) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback; };
const flag = (name) => process.argv.includes(`--${name}`);

// 戦いの乱数の種(2つの版で同じ敵・同じ曲の戦いにする。乱数のままだと敵ごとの曲の違いが版の違いに混ざった・2026-12-13)
const SEED = Number(arg('seed', 20261213)) || 20261213;
const REND_MB = 10;                         // 描画−buf のいちばん高い所: 元 +10MB まで
const PRESS_RATIO = 0.25, PRESS_MIN = 40;   // 技を押した直後の長い仕事(中央値)
const LONG_RUNS = Math.max(1, Number(arg('long-runs', 3)) || 3), LONG_LIMIT_MIN = 5; // 演奏の外の長い仕事: 各3回・1回5分で打ち切る(ふつうは約1分)
const PLAY_RATIO = 0.25, PLAY_MIN = 30;     // 演奏中の長い仕事の合計(1番あたり ms)
// これらのファイルが変わった時だけ比べる(--changed)。ビートクエストの部品・演奏の部品・音・描き方
const WATCH = ['monster-hero/src/parts/39-beat-quest', 'monster-hero/src/parts/80-screen-rhythm-quest', 'monster-hero/src/parts/30-rhythm-',
  'monster-hero/src/parts/28-rhythm-', 'monster-hero/src/parts/29-rhythm-', 'monster-hero/src/parts/33-rhythm-', 'monster-hero/src/parts/14-audio',
  'monster-hero/data/rhythm-mode.js', 'monster-hero/index.html'];


// 2つの版で、見張るファイルのうち変わった物
const site = require('../site-revision');
function questChanges(base, head = null) {
  return site.differences(base,head).filter(f=>WATCH.some(w=>f.startsWith(w)));
}

// 比べる元の版の配るフォルダを作る: 作業ツリーの monster-hero を写し(ハードリンク)、元と違うファイルだけ git から取り出して置き換える
function makeBaseRoot(base) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-quest-nightly-'));
  const cp = spawnSync('cp', ['-al', path.join(ROOT, 'monster-hero'), path.join(dir, 'monster-hero')]);
  if (cp.status !== 0) throw new Error(`写せない: ${String(cp.stderr).slice(0, 200)}`);
  const previous = site.revision(base);
  let n = 0;
  for (const f of site.differences(base).filter(f=>f.startsWith('monster-hero/'))) {
    const dst = path.join(dir, f);
    fs.rmSync(dst, {force:true}); // 必ずリンクを切ってから書く
    const body = previous.get(f);
    if (!body) { n += 1; continue; }
    fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.writeFileSync(dst,body); n += 1;
  }
  return { dir, n };
}

function measure(root, label, device, turns) {
  const out = path.join(os.tmpdir(), `mh-quest-nightly-${process.pid}-${label}-${Date.now()}.json`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, [path.join(__dirname, 'beat-quest-route-measure.js'), '--device', device, '--cycles', '1', '--max-turns', String(turns), '--seed', String(SEED),
    ...(root ? ['--root', root] : []), '--json', out], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 45 * 60000 });
  const tail = String(r.stdout || '').split('\n').filter((l) => /^(道順|長い仕事)/.test(l)).join(' / ');
  console.log(`  ${label}: ${Math.round((Date.now() - t0) / 60000)}分 ${tail}`);
  if (!fs.existsSync(out)) { console.log(`  ${label}: 測れなかった(終了コード ${r.status}) ${String(r.stderr || '').split('\n').slice(-3).join(' ').slice(0, 300)}`); return null; }
  const j = JSON.parse(fs.readFileSync(out, 'utf8')); fs.rmSync(out, { force: true });
  const rb = (x) => (Number(x.rend) || 0) - (Number(x.buf) || 0);
  const rows = (j.rows || []).filter((x) => Number.isFinite(Number(x.rend)));
  const play = rows.filter((x) => x.label === '演奏').map(rb).sort((a, b) => a - b);
  const press = ((j.lt && j.lt.press) || []).slice().sort((a, b) => a - b);
  const med = (a) => (a.length ? a[a.length >> 1] : null);
  const turnsDone = Number(j.turns) || 0;
  return {
    turns: turnsDone, crashed: j.crashed || null, errors: j.errors || [],
    rendMax: rows.length ? Math.max(...rows.map(rb)) : null, rendPlayMed: med(play), rendEnd: rows.length ? rb(rows[rows.length - 1]) : null,
    pressMed: med(press), pressMax: press.length ? press[press.length - 1] : null,
    playLtPerTurn: turnsDone ? Math.round(((j.lt && j.lt.play && j.lt.play.ms) || 0) / turnsDone) : null,
    // 演奏していた時間のうち、長い仕事が占めた割合(%)。番ごとの譜面の長さ(どの技が出たか)に左右されない
    playLtPct: j.lt && j.lt.playSec ? Math.round(((j.lt.play && j.lt.play.ms) || 0) / j.lt.playSec / 10) : null,
  };
}

// 回ごとの値をまとめる(2回なら平均・3回以上は中央値)。1回ずつだと番の数(戦いの乱数)で描画−buf が ±15MB ぶれた(2026-12-13 #9910 の前後で 270→270 と 255→269)
const medOf = (list, k) => { const a = list.map((x) => x[k]).filter((v) => Number.isFinite(v)).sort((x, y) => x - y); if (!a.length) return null; if (a.length % 2 === 0) return Math.round((a[a.length / 2 - 1] + a[a.length / 2]) / 2); return a[a.length >> 1]; };

// 演奏の外の長い仕事(並べて見るだけ)。測れなかった回は理由を残し、数には入れない
function longOnce(root) {
  const out = path.join(os.tmpdir(), `mh-quest-long-${process.pid}-${Date.now()}.json`);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'beat-quest-long-task-measure.js'), '--gpu', ...(root ? ['--root', root] : []), '--json', out],
    { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26, timeout: LONG_LIMIT_MIN * 60000 });
  try {
    if (!fs.existsSync(out)) return { ok: false, why: r.error ? String(r.error.message) : `終了コード ${r.status} ${String(r.stderr || '').trim().split('\n').pop().slice(0, 200)}` };
    return JSON.parse(fs.readFileSync(out, 'utf8'));
  } catch (e) { return { ok: false, why: `結果を読めない: ${e.message}` }; } finally { fs.rmSync(out, { force: true }); }
}
const longSum = (list) => { const n = list.filter((x) => x.ok).map((x) => x.n).sort((x, y) => x - y); return n.length ? { med: medOf(n.map((v) => ({ v })), 'v'), min: n[0], max: n[n.length - 1], runs: n.length } : null; };
const longWord = (s) => (s ? `${s.med}回(${s.min}〜${s.max}・${s.runs}回測って)` : '測れない');
function longCompare(baseRoot, once = longOnce) {
  const t0 = Date.now(), got = { base: [], head: [] };
  for (let i = 0; i < LONG_RUNS; i++) for (const who of i % 2 === 0 ? ['base', 'head'] : ['head', 'base']) got[who].push(once(who === 'base' ? baseRoot : null));
  const base = longSum(got.base), head = longSum(got.head);
  console.log(`  演奏の外の長い仕事(並べて見るだけ・合否に使わない) 元 ${longWord(base)} → 先 ${longWord(head)}・${Math.round((Date.now() - t0) / 60000)}分`);
  for (const [who, list] of [['元', got.base], ['先', got.head]]) for (const x of list) if (!x.ok) console.log(`    ${who}: 測れない ${x.why}`);
  return { base, head, baseRuns: got.base, headRuns: got.head };
}

function main() {
  const base = arg('base'); if (!base) { console.log('--base <ref> を付けてください'); process.exit(2); }
  const device = arg('device', 'iphone'), turns = Number(arg('turns', 30)) || 30, runs = Math.max(1, Number(arg('runs', 2)) || 2);
  const changed = questChanges(base);
  if (changed === null) { console.log(`ビートクエストの重さの比べ: 版 ${base} が見つからない`); process.exit(2); }
  if (flag('changed') && !changed.length) { console.log(`ビートクエストの重さの比べ: 対象外(${base} から、ビートクエスト・演奏の部品・音のプログラムの変更なし)`); return; }
  console.log(`ビートクエストの重さの比べ: 元 ${base} / 先 手元の作業ツリー・${device}・遠征1回・番${turns}まで・各${runs}回`);
  if (changed.length) console.log(`  変わったファイル: ${changed.slice(0, 12).join(' ')}${changed.length > 12 ? ` ほか${changed.length - 12}` : ''}`);
  let baseRoot;
  try { baseRoot = makeBaseRoot(base); console.log(`  元の版: ${baseRoot.n} ファイルを差し替えて配る`); } catch (e) { console.log(`  元の版を作れない: ${e.message}`); process.exit(2); }
  const A = [], B = []; let longTasks = null;
  try {
    // 交互に流す(元→先→先→元…)。時間とともに数が上がるずれを打ち消す
    for (let i = 0; i < runs; i++) {
      const order = i % 2 === 0 ? ['base', 'head'] : ['head', 'base'];
      for (const who of order) { const m = measure(who === 'base' ? baseRoot.dir : null, who === 'base' ? '元' : '先', device, turns); if (m) (who === 'base' ? A : B).push(m); }
    }
    try { longTasks = longCompare(baseRoot.dir); } catch (e) { longTasks = { why: e.message }; console.log(`  演奏の外の長い仕事: 測れない ${e.message}(合否には使わない)`); }
  } finally { fs.rmSync(baseRoot.dir, { recursive: true, force: true }); }
  const res = { base, device, turns, runs, at: new Date().toISOString(), changed, baseRuns: A, headRuns: B, longTasks, ng: [] };
  const out = (code) => { const file = arg('json'); if (file) fs.writeFileSync(file, JSON.stringify(res, null, 1)); process.exit(code); };
  if (!A.length || !B.length) { console.log('  測れなかった(どちらかの版が1回も最後まで流れない)'); res.ng.push('測れなかった'); out(2); }
  const a = Object.fromEntries(['rendMax', 'rendPlayMed', 'rendEnd', 'pressMed', 'pressMax', 'playLtPerTurn', 'playLtPct', 'turns'].map((k) => [k, medOf(A, k)]));
  const b = Object.fromEntries(Object.keys(a).map((k) => [k, medOf(B, k)]));
  res.base_med = a; res.head_med = b;
  const rowOf = (name, k, unit) => console.log(`  ${name.padEnd(16)} 元 ${a[k] ?? '-'}${unit} → 先 ${b[k] ?? '-'}${unit}`);
  rowOf('描画−buf 最高', 'rendMax', 'MB'); rowOf('描画−buf 演奏中', 'rendPlayMed', 'MB'); rowOf('描画−buf 終わり', 'rendEnd', 'MB');
  rowOf('押した直後の長い仕事', 'pressMed', 'ms'); rowOf('演奏中の長い仕事/番', 'playLtPerTurn', 'ms'); rowOf('演奏中の長い仕事の割合', 'playLtPct', '%'); rowOf('番', 'turns', '');
  if (Number.isFinite(a.rendMax) && Number.isFinite(b.rendMax) && b.rendMax > a.rendMax + REND_MB) res.ng.push(`描画−buf の最高が ${a.rendMax}→${b.rendMax}MB(+${REND_MB}MB 超)`);
  if (Number.isFinite(a.pressMed) && Number.isFinite(b.pressMed) && b.pressMed > a.pressMed * (1 + PRESS_RATIO) && b.pressMed > a.pressMed + PRESS_MIN) res.ng.push(`技を押した直後の長い仕事が ${a.pressMed}→${b.pressMed}ms`);
  if (Number.isFinite(a.playLtPerTurn) && Number.isFinite(b.playLtPerTurn) && b.playLtPerTurn > a.playLtPerTurn * (1 + PLAY_RATIO) && b.playLtPerTurn > a.playLtPerTurn + PLAY_MIN) res.ng.push(`演奏中の長い仕事(1番あたり)が ${a.playLtPerTurn}→${b.playLtPerTurn}ms`);
  for (const m of B) { if (m.crashed) res.ng.push(`先の版でページが落ちた(${m.crashed})`); if (m.errors.length) res.ng.push(`先の版でページのエラー: ${m.errors[0]}`); if (!m.turns) res.ng.push('先の版で番を1回もできなかった'); }
  if (res.ng.length) { console.log(`NG: ${res.ng.join(' / ')}`); out(1); }
  console.log('OK: ビートクエストの戦いの道順は重くなっていない'); out(0);
}

if (require.main === module) main();
module.exports = { questChanges, makeBaseRoot, longCompare, WATCH };

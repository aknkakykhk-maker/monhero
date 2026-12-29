// run-checks.js --changed の選び方を見張る(2026-11-11)。
//
//   node tools/run-checks-select-check.js
//
// きっかけ: 2026-11-11 に数えたら、変えたファイルを名指しで読んでいる検査のうち 43%(1615件中697件)が
// --changed で選ばれていなかった(ファイル名の語だけで選び、当たる語は上限40本で切っていたため)。
// また playbot/sim/hate-sim-check.js は、どの領域にも入らず一度も回っていなかった。
// 選び方は画面に出ないので、壊れても誰も気づかない。ここで機械に確かめさせる。
//
//   ① parts・data のファイルを1つ変えたとき、そのファイルを名指しで読む検査が必ず選ばれる
//      (名指しの見つけ方は run-checks-deps.js とは別に、ここで素朴に書く。片方の取りこぼしをもう片方で拾う)
//   ② tools/ の *-check.js は、どれかの領域に入っている(一度も回らない検査を作らない)
//   ③ FORCE_CHECKS・必須検査・いつも回す検査に書いた検査が、ファイルとして在る
//   ④ 検査そのものを変えたら、その検査が選ばれる
//   ⑤ 変えた行が分かるときは、その行の定義(と同じファイルで呼んでいる所)の名前を見ている検査を選び、関わらない検査は選ばない(2026-12-04 r1204-047)
//   ⑥ main でも元から落ちる検査の印は、控えと同じ行で落ちたときだけ付く(新しい行で落ちたら NG のまま)
//   ⑫ 撮り比べは、変わった部品が出る画面だけに絞って PR でも回る(tools/browser/scene-parts.js・2026-12-24)
const fs = require('fs');
const path = require('path');
const TOOLS = __dirname;
const ROOT = path.resolve(TOOLS, '..');
const rc = require('./run-checks');
const { buildDepIndex, touchedNames } = require('./run-checks-deps');

let failed = 0;
const ck = (name, ok, detail) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : `\n    ${detail}`}`); if (!ok) failed++; };

const areas = rc.discoverAreas();
const all = [];
for (const [name, list] of areas) if (!['required', 'ci'].includes(name)) for (const c of list) if (!all.includes(c)) all.push(c);
const idx = buildDepIndex(all);

// ② どこにも入らない検査
const files = [];
(function walk(dir, rel) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f);
    if (fs.statSync(full).isDirectory()) { if (!['node_modules', 'art-sources', 'out'].includes(f)) walk(full, rel + f + '/'); }
    else if (f.endsWith('-check.js')) files.push(rel + f);
  }
})(TOOLS, '');
const orphan = files.filter(f => !all.includes(f));
ck(`tools/ の *-check.js ${files.length}本が、どれかの領域に入っている`, !orphan.length, `どこにも入らない: ${orphan.join(', ')}`);

// ③ 書いた検査が在る
const listed = new Set([...rc.REQUIRED, ...rc.alwaysChecks(), ...rc.FORCE_CHECKS.flatMap(r => r.checks)]);
const missing = [...listed].filter(c => !fs.existsSync(path.join(TOOLS, c.split(' ')[0])));
ck(`必須・いつも回す・FORCE_CHECKS に書いた検査 ${listed.size}本が在る`, !missing.length, missing.join(', '));

// ① 名指しで読む検査の漏れ
const parts = fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter(f => f.endsWith('.jsx'));
const sources = new Map(all.map(c => [c, (() => { try { return fs.readFileSync(path.join(TOOLS, c.split(' ')[0]), 'utf8'); } catch { return ''; } })()]));
const users = new Map(); // 変えたファイル -> 名指しで読む検査
const addUser = (f, c) => { if (!users.has(f)) users.set(f, new Set()); users.get(f).add(c); };
for (const [c, src] of sources) {
  for (const p of parts) if (src.includes(p)) addUser(`monster-hero/src/parts/${p}`, c);
  const re = /['"`/](data\/(?:images\/)?[A-Za-z0-9_-]+\.js)['"`]/g;
  let m;
  while ((m = re.exec(src))) if (fs.existsSync(path.join(ROOT, 'monster-hero', m[1]))) addUser(`monster-hero/${m[1]}`, c);
}
// 曲別化後も全曲版に結び付いた検査をすべて選ぶ。重いものをどこで回すかはこの後で決める。
{
  const full = 'monster-hero/data/rhythm-mode.js';
  const expected = new Set([...users.get(full),...rc.FORCE_CHECKS.filter(r=>r.re.test(full)).flatMap(r=>r.checks)]);
  for (const f of ['monster-hero/rhythm-charts/example.js','monster-hero/data/rhythm-list.js','tools/mode/song-files/common.txt']) {
    const selected = new Set(rc.planForChanges([f],areas,false,40,idx).picked);
    const missing = [...expected].filter(c=>!selected.has(c));
    ck(f+' は全曲版の検査 '+expected.size+' 本を引き継ぐ', !missing.length,missing.join(', '));
  }
}
let pairs = 0;
const misses = [];
for (const [f, cs] of users) {
  const picked = new Set(rc.planForChanges([f], areas, false, 40, idx).picked);
  for (const c of cs) { pairs++; if (!picked.has(c)) misses.push(`${f} → ${c}`); }
}
ck(`ファイルを1つ変えたとき、名指しで読む検査が選ばれる(${users.size}ファイル・${pairs}組)`, !misses.length && pairs > 500,
  misses.length ? `漏れ ${misses.length}件: ${misses.slice(0, 8).join(' / ')}` : `組が少なすぎる(${pairs})。名指しの見つけ方が壊れていないか`);

// ③-2 選んだ後に「60秒を超える検査は夜だけ」で外す所まで通して、変えた部品を読む検査が1本も落ちない(2026-12-22 #10469)。
//      選ぶ段だけを見ていて、その後で外れるのに気づけなかった
{
  const times = JSON.parse(fs.readFileSync(path.join(TOOLS, 'run-checks-times.json'), 'utf8')).times;
  const left = (files) => { const p = rc.planForChanges(files, areas, false, 60, idx); const out = new Set(rc.nightlyOnly(p.picked, p.kind, times, p.reads)); return new Set(p.picked.filter(c => !out.has(c))); };
  const lost = []; let heavy = 0;
  for (const [f, set] of idx.direct) {
    if (!/^monster-hero\/src\/parts\/[^/]+\.jsx$/.test(f)) continue;
    const run = left([f]);
    for (const c of set) { if (times[c] > rc.NIGHTLY_ONLY_SEC) heavy++; if (!run.has(c)) lost.push(`${path.basename(f)} → ${c}`); }
  }
  ck(`部品を変えたら、それを読む検査は長くても夜へ送らない(60秒超 ${heavy}組)`, !lost.length && heavy > 20, lost.slice(0, 8).join(' / '));
  const play = left(['monster-hero/src/parts/30-rhythm-play.jsx']);
  ck('30-rhythm-play.jsx を変えたら、行を照合する2本が回る', ['mode/rhythm-record-fx-check.js', 'mode/rhythm-touch-bridge-check.js'].every(c => play.has(c)));
  ck('部品と関係のない変更では、今までどおり長い検査を夜へ送る', !left(['tools/team/lib.js']).has('mode/rhythm-touch-bridge-check.js'));
  // 小さな道具を通して部品を読む検査も結び付く
  const through = [...idx.direct].filter(([f]) => /src\/parts\//.test(f)).flatMap(([f, set]) => [...set].filter(c => !fs.readFileSync(path.join(TOOLS, c.split(' ')[0]), 'utf8').includes(path.basename(f))));
  ck(`道具を通して部品を読む検査も結び付く(${through.length}組)`, through.length > 50);
}

// ④ 検査そのものを変えたら選ばれる
const sample = ['card/card-pvp-check.js', 'playbot/sim/hate-sim-check.js', 'run-checks-select-check.js'].filter(c => all.includes(c));
const selfMiss = sample.filter(c => !rc.planForChanges([`tools/${c}`], areas, false, 40, idx).picked.includes(c));
ck(`検査そのものを変えたら、その検査が選ばれる(${sample.length}本)`, sample.length === 3 && !selfMiss.length, `選ばれない: ${selfMiss.join(', ')}`);

// 選び方を変えたら、この検査が選ばれる
const own = rc.planForChanges(['tools/run-checks-deps.js'], areas, false, 40, idx).picked.includes('run-checks-select-check.js');
ck('run-checks-deps.js を変えたら、この検査が選ばれる', own);

// ⑤ 変えた行に関わる名前で選ぶ
{
  const f = 'monster-hero/src/parts/69-screen-home.jsx';
  const byCheck = idx.identNames && idx.identNames.get(f);
  const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n');
  let probe = null;
  for (const [c, names] of byCheck || []) {
    for (const n of names) {
      const L = lines.findIndex(l => new RegExp(`(?:const|let|var|function\\*?|class)\\s+${n}\\b`).test(l));
      if (L >= 0) { probe = { c, n, L: L + 1 }; break; }
    }
    if (probe) break;
  }
  ck('名前で選ぶ索引に 69-screen-home.jsx の項目がある', !!probe);
  if (probe) {
    const t = touchedNames(f, [[probe.L, probe.L]], '');
    ck(`定義の行を変えたら、その名前が「関わる」になる(${probe.n})`, t && t.has(probe.n));
    const plan = rc.planForChanges([f], areas, false, 1000, idx, new Map([[f, { ranges: [[probe.L, probe.L]], text: '' }]]));
    ck(`定義の行を変えたら、その名前を見ている検査が選ばれる(${probe.c})`, plan.picked.includes(probe.c));
    const whole = rc.planForChanges([f], areas, false, 1000, idx);
    ck('変えた行が分からないときは、今までどおりファイル全体で選ぶ', whole.picked.length >= plan.picked.length && [...byCheck.keys()].every(c => whole.picked.includes(c) || !all.includes(c)));
  }
}

// ⑥ 元から落ちる検査の印
{
  const known = { 'x/a-check.js': { lines: ['NG: 何かが 3 件おかしい'] } };
  const same = rc.knownFailOf({ command: 'x/a-check.js', status: 'NG', output: 'OK: いい\nNG: 何かが 5 件おかしい\n' }, known);
  const extra = rc.knownFailOf({ command: 'x/a-check.js', status: 'NG', output: 'NG: 何かが 3 件おかしい\nNG: 新しく壊れた\n' }, known);
  const other = rc.knownFailOf({ command: 'x/b-check.js', status: 'NG', output: 'NG: 何かが 3 件おかしい\n' }, known);
  ck('元から落ちる印: 控えと同じ行(数は違ってよい)なら付き、新しい行や一覧に無い検査には付かない', !!same && !extra && !other);
  const list = rc.readKnownFail();
  const missing = Object.keys(list).filter(c => !fs.existsSync(path.join(TOOLS, c.split(' ')[0])));
  const noLines = Object.keys(list).filter(c => !list[c].timeout && (!Array.isArray(list[c].lines) || !list[c].lines.length));
  ck('元から落ちる一覧(run-checks-known-fail.json)の検査が在り、控えの行がある', !missing.length && !noLines.length, `無い: ${missing.join(', ')} / 行が無い: ${noLines.join(', ')}`);
}

// ⑦ 手元と CI に分ける(2026-12-05 r1205-033)。検査を減らさず、回す場所だけを分ける
{
  const f = 'monster-hero/data/changelog.js';
  const plan = rc.planForChanges([f, 'monster-hero/src/parts/69-screen-home.jsx'], areas, false, 60, idx);
  const sp = rc.splitLocal(plan, { parallel: 4 });
  const both = new Set([...sp.local, ...sp.ci]);
  ck('分けた手元と CI を合わせると、選んだ検査がちょうど全部(減らしていない・重ならない)', both.size === plan.picked.length && plan.picked.every(c => both.has(c)) && sp.local.length + sp.ci.length === plan.picked.length);
  // 2026-12-06: どの parts でも当たる FORCE の決まりだけで選ばれたブラウザの検査(撮り比べ)は、変えた画面と結びつかないので CI へ
  const broadForce = c => plan.kind.get(c) === 'force' && plan.forceBroad.has(c) && rc.opensBrowser(c) && !rc.PROTECT_RE.test(c);
  const mustLocal = plan.picked.filter(c => (['required', 'always', 'self', 'force'].includes(plan.kind.get(c)) || rc.PROTECT_RE.test(c)) && !broadForce(c));
  ck('必須・いつも回す・画面を絞った FORCE・保存/ランキング/譜面の錠は必ず手元', mustLocal.every(c => sp.local.includes(c)), mustLocal.filter(c => !sp.local.includes(c)).join(', '));
  ck('必須の4本(構文・見えない変数・字の{}・真っ白)は手元', ['check-syntax.js', 'undefined-reference-check.js', 'jsx-text-brace-check.js', 'render-error-check.js'].every(c => sp.local.includes(c)));
  ck('錠の検査の名前を見分ける(保存キー・公開中の譜面・ランキング)', ['boot/saved-value-lock-check.js', 'mode/rhythm-released-chart-lock-check.js', 'ranking/pending-resend-check.js'].every(c => rc.PROTECT_RE.test(c)));
  const full = rc.splitLocal(plan, { parallel: 4, localMin: 99999, localLimit: 99999 });
  ck('時間と本数の枠を外せば、変えた画面と結びつかない重い検査のほかは全部手元になる', full.ci.every(c => plan.kind.get(c) === 'token' || broadForce(c)), full.ci.filter(c => !(plan.kind.get(c) === 'token' || broadForce(c))).join(', '));
  const lines = rc.failLinesOf('OK: よい\n\x1b[31mNG: 悪い 3 件\x1b[0m\nNG: 悪い 3 件\n');
  ck('落ち方の控えの行を取り出す(色を外し、同じ行は1つ)', lines.length === 1 && lines[0] === 'NG: 悪い 3 件', JSON.stringify(lines));
  const long = Array.from({ length: 26 }, (_, i) => 'NG: 場面' + (i + 1)).join('\n') + '\n' + 'OK: 正常\n'.repeat(1200);
  const saved = { command: 'x/a-check.js', output: long.slice(-6000), failLines: rc.failLinesOf(long) };
  const message = rc.failureText(saved);
  ck('並列で失敗の行が末尾6000文字から消えても、元の行と残りの数が見える',
    message.includes('NG: 場面1\n') && message.includes('NG: 場面10\n') && message.includes('ほか 16 行') &&
    !message.includes('OK:') && saved.failLines.length === 26);
  ck('控えがない時は出力の失敗行、時間切れなどで失敗行がなければ末尾を表示',
    rc.failureText({ output: 'NG: 最初\nOK: 最後' }).trim() === 'NG: 最初' &&
    rc.failureText({ command: saved.command, output: '実行中の場面', failLines: [] }).includes('実行中の場面'));
}

// ⑧ ブラウザの検査は、変えた画面・部品と結びつくときだけ手元(2026-12-06 社長「最近検査にめちゃくちゃ時間掛かってるけど全部必要なやつ？」)。
//   ・撮り比べ(どの parts でも当たる FORCE)は CI ・画面を絞った FORCE(モンヒロビートの四辺の帯)は手元
//   ・ファイル名の語だけで当たったブラウザの検査は CI ・保存/ランキングの錠は語だけでも手元
{
  const rhythm = rc.planForChanges(['monster-hero/src/parts/29-rhythm-screens.jsx'], areas, false, 60, idx);
  const sp = rc.splitLocal(rhythm, { parallel: 4 });
  ck('撮り比べ(どの parts でも当たる FORCE)は CI へ', rhythm.picked.includes('browser/visual-compare-check.js') && sp.ci.includes('browser/visual-compare-check.js'));
  ck('画面を絞った FORCE のブラウザの検査は手元(29-rhythm-screens → rhythm-edge-band)', sp.local.includes('ui/rhythm-edge-band-check.js'));
  const tokenBrowser = rhythm.picked.filter(c => rhythm.kind.get(c) === 'token' && rc.opensBrowser(c) && !rc.PROTECT_RE.test(c));
  ck('ファイル名の語だけで当たったブラウザの検査は CI へ', tokenBrowser.every(c => sp.ci.includes(c)), tokenBrowser.filter(c => !sp.ci.includes(c)).join(', '));
  const fake = { picked: ['ranking/x-save-browser-check.js'], kind: new Map([['ranking/x-save-browser-check.js', 'token']]), readers: new Map(), rank: new Map([['ranking/x-save-browser-check.js', 1]]), forceBroad: new Set() };
  ck('保存/ランキングの錠は、語だけで当たっても手元', rc.splitLocal(fake, { parallel: 4 }).local.includes('ranking/x-save-browser-check.js'));
  ck('どの parts でも当たる決まりを見分ける(撮り比べは当たる・フルコンボの音は当たらない)',
    rc.isBroadForceRule(rc.FORCE_CHECKS.find(r => r.checks.includes('browser/visual-compare-check.js'))) && !rc.isBroadForceRule(rc.FORCE_CHECKS.find(r => r.checks.includes('mode/rhythm-fullcombo-se-check.js'))));
}

// ⑨ 変更の多い束でも、変えた物に直に関わる検査は上限で落ちない(2026-12-27。束100 で譜面・お知らせの検査が落ちていた)
{
  const crowd = parts.map(p => `monster-hero/src/parts/${p}`); // 部品を全部変えた束(語の当たりが上限をはるかに超える)
  const at = (f) => rc.planForChanges([...crowd, f], areas, false, 60, idx);
  ck('見張りの束は、上限で落ちる検査が100本を超える(ここが緩いと、下の見張りが空振りする)', at('monster-hero/data/changelog.js').dropped > 100);
  const lost = (f, cs) => { const s = new Set(at(f).picked); return cs.filter(c => !s.has(c)); };
  const news = all.filter(c => /^changelog\//.test(c));
  ck(`お知らせの中身を変えたら、changelog/ の検査が全部回る(${news.length}本)`, news.length >= 15 && !lost('monster-hero/data/changelog.js', news).length, lost('monster-hero/data/changelog.js', news).join(', '));
  const charts = ['mode/rhythm-chart-v3-check.js', 'mode/rhythm-chart-hand-rules-check.js', 'mode/rhythm-chart-flow-check.js', 'mode/rhythm-chart-level-check.js'];
  ck('公開中の譜面を変えたら、全曲の譜面を見る4本が回る', !lost('monster-hero/rhythm-charts/x.js', charts).length, lost('monster-hero/rhythm-charts/x.js', charts).join(', '));
  const audio = [...all.filter(c => /^audio\//.test(c)), 'mode/rhythm-audio-fail-check.js', 'boot/boot-check.js'], src = 'monster-hero/src/parts/13-asset-source.jsx';
  ck(`曲の読み先を変えたら、tools/audio/ の全部と、曲が読めない時・起動の検査が回る(${audio.length}本)`, audio.length >= 35 && !lost(src, audio).length && rc.planForChanges([src], areas, false, 60, idx).picked.includes('audio/title-first-tap-sound-check.js'), lost(src, audio).join(', '));
  const dye = ['image/dye-precision-check.js', 'image/mocchi-dye-mask-check.js'], art = 'monster-hero/images/monsters/example.png';
  ck('モンスターの絵を変えたら、そのフォルダを読む染めの検査が回る', !lost(art, dye).length, lost(art, dye).join(', '));
  ck('別の下のフォルダだけを見る検査は、結び付けない', !idx.named(art).has('image/dye-v2-check.js') && idx.named('monster-hero/images/monsters/dye2/example.png').has('image/dye-v2-check.js'));
  // 変えた行の名前を見ている検査: 上限(60)を超える90本でも、先のファイルの名前の語で当たっていても、落ちない・夜へ送られない
  const f = 'monster-hero/src/parts/69-screen-home.jsx', name = 'HomeAssistantCommentToggle', line = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').findIndex(l => l.startsWith(`function ${name}(`)) + 1;
  const every = new Set(rc.alwaysChecks()), pic = 'monster-hero/images/song-art/rhythm-example.jpg', seen = all.filter(c => /^mode\/rhythm-/.test(c) && !every.has(c) && !(idx.named(f) || new Set()).has(c)).slice(0, 90);
  const fake = { ...idx, assembled: new Set(), ident: new Map([[f, new Set(seen)]]), identNames: new Map([[f, new Map(seen.map(c => [c, new Set([name])]))]]) };
  const p = rc.planForChanges([pic, f], areas, false, 60, fake, new Map([[f, { ranges: [[line, line]], text: '' }]]));
  const night = new Set(rc.nightlyOnly(p.picked, p.kind, Object.fromEntries(seen.map(c => [c, 300])), p.reads, p.forcedSpecific));
  const gone = seen.filter(c => !p.picked.includes(c) || night.has(c));
  ck(`変えた行の名前を見ている検査は、上限を超えても落ちず、夜へも送られない(${seen.length}本)`, line > 0 && seen.length === 90 && !gone.length, `${gone.length}本: ${gone.slice(0, 6).join(', ')}`);
  // その分が上限の中へ割り込むと、語の当たりで選ばれていた別の検査が押し出される(2026-12-27 に送る前に見つけた。混ぜた変更70件のうち36件)
  const before = rc.planForChanges([pic, f], areas, false, 60, { ...fake, ident: new Map() }, new Map()).picked, out = before.filter(c => !p.picked.includes(c));
  ck(`変えた行の名前を見ている検査を足しても、それまで選ばれていた検査が1本も外れない(${before.length}本)`, before.some(c => !seen.includes(c) && p.kind.get(c) === 'token') && !out.length, `${out.length}本: ${out.slice(0, 6).join(', ')}`);
  // 長い検査は「名指しで読む」だけだと夜へ送られる。変えた行の名前も見ているなら、絵とどちらを先に見ても PR で回す(2026-12-27)
  const long = 'boot/home-screen-guide-check.js', guide = 'monster-hero/images/guide/example.webp', one = { ...fake, ident: new Map([[f, new Set([long])]]), identNames: new Map([[f, new Map([[long, new Set([name])]])]]) };
  const nightOf = (files) => { const q = rc.planForChanges(files, areas, false, 60, one, new Map([[f, { ranges: [[line, line]], text: '' }]])); return !q.picked.includes(long) || rc.nightlyOnly(q.picked, q.kind, { [long]: 300 }, q.reads, q.forcedSpecific).includes(long); };
  ck('絵のフォルダを名指しで読む長い検査も、変えた行の名前を見ていれば夜へ送られない(絵が先でも後でも)', idx.named(guide).has(long) && !nightOf([f, guide]) && !nightOf([guide, f]));
}

// 重い検査(実測 60 秒超)は公開では回さず夜だけ(2026-12-08 r1207-012 追記3 案3)。残す物は重くても公開で回す
{
  const t = { 'x/heavy-browser-check.js': 300, 'x/light-check.js': 10, 'ranking/x-save-browser-check.js': 300, 'x/self-heavy-check.js': 300, 'check-syntax.js': 300 };
  const kind = new Map([['x/self-heavy-check.js', 'self']]);
  const out = rc.nightlyOnly(Object.keys(t), kind, t);
  ck('重い検査は夜だけ(60 秒超・残す物でない)', out.length === 1 && out[0] === 'x/heavy-browser-check.js', out.join(' / '));
  // 2026-12-24 r1223-278 社長「直した画面の分は回す」
  const H = 'x/heavy-browser-check.js', V = 'browser/visual-compare-check.js', at = (c, k, specific) => rc.nightlyOnly([c], new Map([[c, k]]), { [c]: 300 }, new Set(), specific).length;
  ck('重くても、変えた行の名前を見ている検査・その画面を名指しした決まりの検査は PR で回す', !at(H, 'ident') && !at(H, 'identFile') && !at(H, 'force', new Set([H])));
  ck('重くて、語が当たっただけ・広い決まりだけの検査は夜のまま', at(H, 'token') === 1 && at(H, 'force') === 1 && at(H, 'named') === 1);
  ck('撮り比べは全画面のまま PR に残さない(画面を絞って戻す)。道具そのものを直したときは全画面', at(V, 'force', new Set([V])) === 1 && at(V, 'self') === 0);
  ck('必須・保存/ランキング・直したその検査・時間の分からない検査は外さない', rc.nightlyOnly(['check-syntax.js', 'ranking/x-save-browser-check.js', 'x/self-heavy-check.js', 'x/unknown-check.js'], kind, t).length === 0);
}

// 名前で夜へ移した検査(run-checks-night.json・社長の決め r1222-016)
{
  const file = JSON.parse(fs.readFileSync(path.join(TOOLS, 'run-checks-night.json'), 'utf8')), night = file['夜だけ'];
  ck(`夜の一覧は全部、夜に回る検査の中に在る(${night.length}本)`, night.length === new Set(night).size && night.every(c => all.includes(c)), night.filter(c => !all.includes(c)).join(' / '));
  ck('夜の一覧に、必須・保存データ・ランキング・開催中の催しの検査を入れない', !night.some(c => rc.PROTECT_RE.test(c) || areas.get('required').includes(c) || /xmas/.test(c)));
  const one = night.includes('mode/multi-stamp-check.js') ? 'mode/multi-stamp-check.js' : night[0], out = (kind, reads, specific) => rc.nightlyOnly([one], new Map([[one, kind]]), {}, reads, specific).length;
  ck('時間の表に無くても夜へ送る', out('token') === 1 && out('named') === 1);
  ck('その検査自身・その画面の部品を直したときは今までどおり回す', !out('self') && !out('ident') && !out('identFile') && !out('named', new Set([one])) && !out('force', new Set(), new Set([one])));
}

// ⑨ どの画面にも出る窓を変えたら、画面の種類ごとの代表の検査も選ばれ、長くても夜へ送られない(2026-12-22 #10555)
{
  const cw = require('./run-checks-common-window');
  const f = 'monster-hero/src/parts/60-app.jsx';
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const lines = src.split('\n');
  const names = cw.mountedNames(src);
  ck(`どの画面にも出る窓の名前を、並べる行から読める(${[...names].join('・')})`, ['updateNotice', 'storageTroubleNotice', 'CloudConflictNotice'].every(n => names.has(n)));
  const gone = cw.SCREEN_CHECKS.map(([, c]) => c).filter(c => !all.includes(c));
  ck(`画面の代表の検査 ${cw.SCREEN_CHECKS.length}本が在る`, !gone.length, gone.join(', '));
  const times = JSON.parse(fs.readFileSync(path.join(TOOLS, 'run-checks-times.json'), 'utf8')).times;
  const missingFor = (file, L, text) => { const p = rc.planForChanges([file], areas, false, 40, idx, new Map([[file, { ranges: [[L, L]], text }]])); const night = new Set(rc.nightlyOnly(p.picked, p.kind, times, p.reads)); return cw.SCREEN_CHECKS.map(([, c]) => c).filter(c => !p.picked.includes(c) || night.has(c)); };
  const mount = lines.findIndex(l => l.includes('{storageTroubleNotice}')) + 1;
  const added = missingFor(f, mount, `${lines[mount - 1]}<NewEverywhereNotice/>`);
  ck('どの画面にも出る窓を足したら、代表の検査が全部回る(#10555 の形)', mount > 0 && !added.length, added.join(', '));
  const ui = 'monster-hero/src/parts/41-cloud-backup-ui.jsx';
  const L = fs.readFileSync(path.join(ROOT, ui), 'utf8').split('\n').findIndex(l => /function CloudConflictNotice\b/.test(l)) + 1;
  const inside = missingFor(ui, L + 1, '  const x = 1;');
  ck('その窓の中身を変えても、代表の検査が全部回る', L > 0 && !inside.length, inside.join(', '));
  const reason = (file, at, text) => cw.commonWindowReason([file], new Map([[file, { ranges: [[at, at]], text }]]));
  ck('HOME の上に出る窓の出し方を変えたときも当てはまる', !!reason(f, 1, "      {bootPhase==='GAME'&&gameState==='HOME'&&onboarded&&someNewGuide&&("));
  ck('関係のない行では足さない(毎回全部の画面を回さない)', !reason(f, 1, "  const next = gameState === 'HOME' ? 1 : 2;") && !cw.commonWindowReason(['tools/team/lib.js', 'monster-hero/data/help.js'], null));
}

// ⑪ 組み立て後の本体(game-system.jsx)を読む短い検査は、名前の結び付く部品を触ったら必ず選ばれる(2026-12-22)。
//    変えた行が名前から離れていても、上限の本数に達していても漏らさない
{
  const f = 'monster-hero/src/parts/30-rhythm-play.jsx';
  const hud = ['mode/rhythm-hud-wedge-check.js', 'mode/rhythm-landscape-hud-check.js', 'mode/rhythm-screen-layout-check.js'];
  const far = new Map([[f, { ranges: [[1, 1]], text: '' }]]);
  const lost = [far, null].flatMap(h => { const p = new Set(rc.planForChanges([f], areas, false, 1, idx, h).picked); return hud.filter(c => !p.has(c)); });
  ck('30-rhythm-play.jsx を触ったら、組み立て後の本体で HUD を見る3本が選ばれる(上限1本・離れた行でも)', !lost.length, lost.join(', '));
  const other = new Set(rc.planForChanges(['monster-hero/src/parts/82-card-battle-core.jsx'], areas, false, 1, idx).picked);
  ck('関係のない部品を触っても、その3本は増えない', hud.every(c => !other.has(c)));
}

// ⑩ 2人以上のプレイヤーを開く検査は、プレイヤーごとに保存場所を分ける(tools/mode/separate-players.js・2026-12-22)。
//    1つの保存場所を使うと「ほかの画面でゲームが進んでいます」の窓がほかの人に出て、ボタンを押せない
{
  const ONE_PLAYER = ['mode/rhythm-song-shop-check.js', 'mode/rhythm-song-notice-landscape-check.js', 'mode/rhythm-assistant-session-sheet-check.js', 'mode/rhythm-song-title-fit-check.js']; // 偽の通信は使うが、開くのは1人だけ
  // 観戦の重さ(フレームの間隔)を測る検査。分けると1台の中で画面どうしが場所を取り合い、込んだ時の測りが揺れる(2026-12-22 に6回ずつ比べて、
  // 分けない0回・分ける4回が線を超えた)。合格の線は緩めず、この1本だけ1つの保存場所のまま。窓が出て落ちるようになったら、重さの場面を別の検査に分けてから分ける
  const WEIGHT = ['mode/rhythm-multi-spectate-check.js'];
  const shared = all.filter(c => { const s = sources.get(c) || ''; return /new BroadcastChannel\(`fake-ws:/.test(s) && !/separatePlayers\(|__relaySend/.test(s) && !ONE_PLAYER.includes(c) && !WEIGHT.includes(c); });
  ck('マルチの検査は、プレイヤーごとに保存場所を分けている', !shared.length, `browser.newContext( を separatePlayers(browser, に替える: ${shared.join(', ')}`);
}

// ⑫ 撮り比べは、変わった部品が出る画面だけに絞って PR で回る(2026-12-24 #10683・#10685 が撮り比べなしで緑になり、束ねた後で崩れが見つかった)
{
  const SP = require('./browser/scene-parts');
  const part = (name, text) => SP.declsOf(`monster-hero/src/parts/${name}`, text);
  const decls = [
    ...part('a.jsx', "function HomeCard() {\n  return moji();\n}\nfunction App() {\n  return <HomeCard a={1} />;\n}"),
    ...part('b.jsx', 'const moji = () => 1;\nfunction Mado() {\n  return 1;\n}\nfunction HelpBody() {\n  return <Mado />;\n}\nfunction Alone() {\n  return 1;\n}'),
  ];
  const map = { HomeCard: ['home'], HelpBody: ['help'], App: SP.IDS };
  const f = (file, a, b, text = '') => SP.scenesFor([`monster-hero/src/parts/${file}`], new Map([[`monster-hero/src/parts/${file}`, { ranges: [[a, b]], text }]]), { decls, map }).scenes.join(',');
  const typical = SP.IDS.filter(id => SP.TYPICAL.includes(id)).join(',');
  ck('⑫ 画面に出る部品を直したら、その画面を撮る', f('a.jsx', 2, 2) === 'home', f('a.jsx', 2, 2));
  ck('⑫ 計算の関数を直したら、使っている部品の画面を撮る', f('b.jsx', 1, 1) === 'home', f('b.jsx', 1, 1));
  ck('⑫ 対応表に無い窓を直したら、それを開く部品の画面を撮る', f('b.jsx', 3, 3) === 'help', f('b.jsx', 3, 3));
  ck('⑫ どこにでも出る部品を直したら、場所ごとの代表を撮る', f('a.jsx', 5, 5) === typical, f('a.jsx', 5, 5));
  ck('⑫ どの画面にも出ない部品だけなら、何も撮らない(夜に任せる)', f('b.jsx', 9, 9) === '', f('b.jsx', 9, 9));
  const withData = [...decls, ...SP.declsOf('monster-hero/data/x.js', "const E_LIST = ['neko.webp'];"), ...part('c.jsx', 'function Zukan() {\n  return E_LIST;\n}\nfunction App2() {\n  return E_LIST;\n}')];
  const by = (file) => SP.scenesFor([`monster-hero/${file}`], null, { decls: withData, map: { ...map, Zukan: ['market'], App2: SP.IDS } }).scenes.join(',');
  ck('⑫ データを直したら、それを出す画面を撮る', by('data/x.js') === 'market', by('data/x.js'));
  ck('⑫ 絵を差し替えたら、それを出す画面を撮る', by('images/a/neko.webp') === 'market', by('images/a/neko.webp'));
  ck('⑫ どこでも使っていない絵なら、何も撮らない', by('images/a/inu.webp') === '', by('images/a/inu.webp'));
  const lack = SP.scenesFor(['monster-hero/src/parts/a.jsx'], null, { decls, map: { HomeCard: ['home'] } }).scenes;
  ck('⑫ 対応表にまだ無い画面は、いつも撮る', lack.length === SP.IDS.length, lack.join(','));
  const [h0, h1] = SP.IDS, joined = JSON.stringify(SP.merge({ Mark: [h0], Kieta: [h0] }, { Mark: [h1], Atarashii: [h1] }, new Set(['Mark', 'Atarashii'])));
  ck('⑫ 対応表の作り直しは、前に出ていた画面を消さず、もう無い部品だけ外す', joined === JSON.stringify({ Atarashii: [h1], Mark: [h0, h1] }), joined);
  const real = Object.entries({ '69-home-refresh.jsx': 'home', '58-screen-rhythm.jsx': 'beat-songs', '56-assistant-life-house.jsx': 'life-room' });
  const bad = real.filter(([p, id]) => !SP.scenesFor([`monster-hero/src/parts/${p}`], null).scenes.includes(id));
  ck('⑫ 本物の部品でも、その画面が選ばれる', !bad.length, JSON.stringify(bad));
  const keep = process.env.MH_VC_ONLY; delete process.env.MH_VC_ONLY;
  const note = rc.keepVisualCompare(['browser/visual-compare-check.js'], ['monster-hero/index.html'], 'HEAD');
  ck('⑫ 夜送りになった撮り比べを PR に残し、撮る画面を渡す', /home/.test(note) && (process.env.MH_VC_ONLY || '').split(',').includes('home'), note);
  if (keep === undefined) delete process.env.MH_VC_ONLY; else process.env.MH_VC_ONLY = keep;
}

// ⑬ 助手の絵を触ったら、絵を見る検査が必ず選ばれる(2026-12-26。#10989 で範囲の表の検査が選ばれなかった。決まりが png だけを見ていて、今の WebP に当たっていなかった)
{
  const need = {
    'monster-hero/images/assistant/kyuko_angry.webp': ['card/card-art-box-check.js', 'assistant/assistant-art-scenes-check.js'],
    'monster-hero/images/assistant/stand-normal/kyuko_angry.webp': ['card/card-art-box-check.js', 'assistant/assistant-art-scenes-check.js', 'assistant/life-stand-edge-check.js', 'assistant/life-stand-stale-check.js', 'assistant/art-edge-check.js'],
    'monster-hero/images/assistant/fullbody/kyuko__angry.webp': ['assistant/life-fullbody-edge-check.js', 'assistant/life-fullbody-pocket-check.js', 'assistant/life-stand-stale-check.js', 'assistant/art-edge-check.js'],
  };
  const forced = (f) => new Set(rc.FORCE_CHECKS.filter(r => r.re.test(f)).flatMap(r => r.checks));
  for (const [f, checks] of Object.entries(need)) {
    const lack = checks.filter(c => !forced(f).has(c));
    ck(`⑬ ${f.split('assistant/')[1]} を触ったら、絵の検査が必ず回る`, fs.existsSync(path.join(__dirname, '..', f)) && !lack.length, lack.join(', ') || '絵が無い');
  }
  // 絵の決まりが、もう無い拡張子だけを見る形に戻っていないか: 助手の絵を名指しする決まりは、今ある絵に1枚は当たる
  const pics = require('child_process').execFileSync('git', ['ls-files', 'monster-hero/images/assistant'], { cwd: path.join(__dirname, '..'), encoding: 'utf8' }).split('\n').filter(Boolean);
  const empty = rc.FORCE_CHECKS.filter(r => /images\\\/assistant/.test(r.re.source) && !pics.some(f => r.re.test(f)));
  ck('⑬ 助手の絵を名指しする決まりが、今ある絵に当たる', pics.length > 0 && !empty.length, empty.flatMap(r => r.checks).join(', '));
}

// ⑭ 配信のポートをくじで選ぶ検査は、同じ台のほかの検査の決めた番号に、たまたま当たって落とす(2026-12-28: 8950+くじ が 8957 の2本を落とした)
//    決めた番号どうしの重なりは、道具が同じ組へ入れて順に回すので大丈夫。くじは道具から見えない
{
  const dice = files.filter(f => /\bPORT\w*\s*=[^;\n]*Math\.random/.test(fs.readFileSync(path.join(TOOLS, f), 'utf8')));
  ck('⑭ 配信のポートをくじで選ぶ検査が無い(listen(0) で、空いている番号を取る)', !dice.length, dice.join(', '));
}

require('./ci/selection-test')(rc);
console.log(failed ? `\nNG ${failed}件` : '\nすべて OK');
process.exit(failed ? 1 : 0);

// 広い検査の「台に分ける」仕組みを見張る(2026-12-07 r1207-018)。
//   node tools/wide-checks-shard-check.js
// ① --shard 1/n .. n/n の割り当ての和が、選んだ全部と同じ(漏れ・重複なし)。台数をいろいろ変えても同じ
// ② 分け方は何度呼んでも同じ(台ごとに別の機械で呼んでも食い違わない)
// ③ 台がずれて重い物が偏っていない(最長の台が全体の 1/n の2倍を超えない・1本が重すぎるときを除く)
// ④ まとめる道具が、漏れ・重複・台の欠け・失敗を NG にし、全部揃って通ったら通す
// ⑤ compiled-check.yml の広い検査が --shard を使い、まとめの仕事(wide-checks)を持つ・on: の条件は変えていない
// ⑥ 変更と関係のない失敗を分ける(r1207-012 追記3): 夜の全検査で同じ落ち方 → 元から / ほかの PR 3 本以上 → 不安定 / それ以外は新しく落ちた
// ⑧ 落ちた台だけを回し直した時、いちばん新しい回の結果だけを使う(古い失敗で赤のままにしない・古い成功で緑に化けさせない)
// ⑨ 2・4・8・10台のどれでも台の欠けや漏れを見逃さない。
// ⑦ build で always の全件を一度ずつ分担する。単独実行が必要なら従来の直列に戻す
const fs = require('fs');
const path = require('path');
const rc = require('./run-checks');
const { merge, classify } = require('./wide-checks-merge');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let failed = 0;
const ck = (name, ok, detail) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : `\n    ${detail}`}`); if (!ok) failed++; };

const areas = rc.discoverAreas();
const all = [];
for (const [, list] of areas) for (const c of list) if (!all.includes(c)) all.push(c);
const sample = all.filter((_, i) => i % 2 === 0); // 偶数番目だけ(広い選び方の見本)
const times = JSON.parse(fs.readFileSync(path.join(__dirname, 'run-checks-times.json'), 'utf8')).times || {};

{
  const pair = ['boot/browser-gesture-guard-check.js', 'boot/page-zoom-guard-check.js'];
  const { lanes, solo } = rc.planLanes(pair, 2);
  ck('同じマシンでは起動時の操作2件を同じ組で回し、単独再検査の対象に残す',
    !solo.length && lanes.some(l => l.commands.length === 2 && pair.every(c => l.commands.includes(c))));
  ck('別のマシンでは起動時の操作を同時に回せる', rc.shardPlan(pair, 2).every(sh => sh.commands.length === 1));
}
// 台の中の組は、空いたらほかの組の残りを取る。4つの組が同時に取りに来ても、漏れ・重複が無く、同じポートの検査は分かれない
{
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'queue-check-')), file = path.join(dir, 'queue.json');
  const { lanes, solo } = rc.planLanes(all, 4, times), want = all.filter(c => !solo.includes(c));
  const units = lanes.flatMap((l, lane) => l.groups.map(g => ({ lane, sec: g.sec, commands: g.commands })));
  ck('組の中のまとまりを足すと、選んだ検査と同じ', same(units.flatMap(u => u.commands).slice().sort(), want.slice().sort()));
  fs.writeFileSync(file, JSON.stringify(units));
  // 組0は早く終わり、組3は遅い。1まとまり取るごとに、組の番号×2ミリ秒かかる
  const code = `const rc=require(process.argv[3]),l=+process.argv[1],got=[];for(const c of rc.takeFromQueue(process.argv[2],l)){got.push(c);Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,l*2);}require('fs').writeFileSync(process.argv[2]+'.out'+l,JSON.stringify(got));`;
  fs.writeFileSync(path.join(dir, 'lane.js'), code.replace(/process\.argv\[(\d)\]/g, (_, k) => `process.argv[${+k + 1}]`));
  require('child_process').spawnSync('sh', ['-c', 'for l in 0 1 2 3; do "$0" "$1" $l "$2" "$3" & done; wait', process.execPath, path.join(dir, 'lane.js'), file, path.join(__dirname, 'run-checks.js')], { stdio: 'inherit', timeout: 60000 });
  const got = [0, 1, 2, 3].map(l => { try { return JSON.parse(fs.readFileSync(`${file}.out${l}`, 'utf8')); } catch { return []; } });
  ck('4つの組が同時に取りに来ても、漏れも重複も無い', same(got.flat().slice().sort(), want.slice().sort()), `${got.flat().length} / ${want.length}`);
  ck('同じポートを使う検査は、取り合いの後も同じ組が続けて回す', units.filter(u => u.commands.length > 1).every(u => got.some(g => { const k = g.indexOf(u.commands[0]); return k >= 0 && same(g.slice(k, k + u.commands.length), u.commands); })));
  ck('先に終わった組は、ほかの組の残りを取る', got[0].some(c => !lanes[0].commands.includes(c)));
  fs.rmSync(dir, { recursive: true, force: true });
}
for (const n of [1, 2, 3, 4, 5, 8, 10]) {
  const a = rc.shardPlan(sample, n), b = rc.shardPlan(sample, n);
  const flat = [].concat(...a.map(s => s.commands));
  const dup = flat.filter((c, i) => flat.indexOf(c) !== i);
  const miss = sample.filter(c => !flat.includes(c));
  ck(`${n}台に分けた和 = 選んだ ${sample.length} 本(漏れ ${miss.length}・重複 ${dup.length})`, a.length === n && !dup.length && !miss.length && flat.length === sample.length, `${miss.slice(0, 3)} ${dup.slice(0, 3)}`);
  ck(`${n}台: 何度呼んでも同じ分け方`, JSON.stringify(a.map(s => s.commands)) === JSON.stringify(b.map(s => s.commands)));
}
{
  const n = 4, sh = rc.shardPlan(sample, n);
  const sec = c => (Number.isFinite(times[c]) ? times[c] : (rc.opensBrowser(c) ? 60 : 2));
  const sums = sh.map(s => s.commands.reduce((a, c) => a + sec(c), 0));
  const tot = sums.reduce((a, b) => a + b, 0), biggest = Math.max(...sample.map(sec));
  ck(`4台の重さが偏らない(最長 ${Math.round(Math.max(...sums))}秒・全体の1/4 は ${Math.round(tot / 4)}秒)`, Math.max(...sums) <= Math.max(tot / 4 * 2, biggest * 1.5 + tot / 4), sums.join(' '));
}
// PR の build で回さなくなった「いつも回す検査」: 1本でも欠けたら止め、落ちたら「元から」「不安定」に逃がさない
{
  const { missingAlways } = require('./wide-checks-merge');
  const always = new Set(areas.get('always')), one = [...always][0], now = Date.now(), at = new Date(now).toISOString();
  const history = { branch: 'x', nightly: { at, onMain: true, results: [{ command: one, status: 'TIMEOUT' }] }, recent: ['a', 'b', 'c'].map(branch => ({ branch, at, bad: [{ command: one, status: 'TIMEOUT' }] })) };
  const bad = () => [{ command: one, status: 'TIMEOUT' }];
  ck('いつも回す検査の失敗は、夜や他の PR で落ちていても数える', classify(bad(), history, now).fresh.length === 0 && classify(bad(), history, now, always).fresh.length === 1);
  const results = [...always].map(command => ({ command, status: 'OK' }));
  ck('いつも回す検査が1本でも欠けたら止める', missingAlways({ results }, always).length === 0 && missingAlways({ results: results.slice(1) }, always).length === 1);
  const picked = files => new Set(rc.planForChanges(files, areas, false, 60).picked);
  ck('文書だけ・道具の版だけの変更でも、いつも回す検査は全部選ぶ', [['docs/x.md'], ['tools/package-lock.json']].every(f => { const p = picked(f); return [...always].every(c => p.has(c)); }));
  const flow = fs.readFileSync(path.join(__dirname, '../.github/workflows/compiled-check.yml'), 'utf8');
  ck('PR のまとめは --strict-always を使い、main に入った回の build はいつもの検査を回す', /wide-checks-merge\.js shard-results wide-checks\.json 10 .*--strict-always/.test(flow)
    && /if: github\.event_name == 'push'\n\s+run: node tools\/ci-always\.js 4/.test(flow));
}
// 文書だけの変更は2台で回す。休みの印がそろわない・台が欠けた・ほかの変更が混ざったときは止めるか4台に戻す
{
  const { splitIdle } = require('./wide-checks-merge');
  const os = require('os'), { execFileSync } = require('child_process');
  const { running } = require('./site-shards');
  const r = (index, total) => ({ shard: { index, total, planned: ['a', 'b'], assigned: index === 1 ? ['a'] : ['b'] }, results: [{ command: index === 1 ? 'a' : 'b', status: 'OK' }] });
  const idle = (index, of) => ({ idle: { index, of } });
  const see = list => { const x = splitIdle(list, 4); return [...x.problems, ...merge(x.ran, x.total).problems]; };
  ck('2台で回し、残り2台が休みの印を出したら通す', see([r(1, 2), r(2, 2), idle(3, 2), idle(4, 2)]).length === 0);
  ck('休みの印が欠けた・食い違う・回すはずの台が無いときは止める', [[r(1, 2), r(2, 2), idle(3, 2)], [r(1, 2), r(2, 2)], [r(1, 2), idle(3, 2), idle(4, 2)], [r(1, 2), idle(2, 2), idle(3, 2), idle(4, 2)],
    [r(1, 2), r(2, 2), idle(3, 2), idle(4, 3)], [idle(1, 0), idle(2, 0), idle(3, 0), idle(4, 0)]].every(list => see(list).length > 0));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-shards-'));
  try {
    const run = (...a) => execFileSync('git', ['-c', 'user.name=試験', '-c', 'user.email=test@example.invalid', ...a], { cwd: dir, encoding: 'utf8', stdio: 'pipe' }).trim();
    const count = base => execFileSync('bash', [path.join(__dirname, 'ci/shard-count.sh'), base], { cwd: dir, encoding: 'utf8' }).trim();
    run('init', '-q'); fs.writeFileSync(path.join(dir, 'a'), '1'); run('add', '-A'); run('commit', '-qm', '元'); const base = run('rev-parse', 'HEAD');
    const after = files => { run('checkout', '-q', '--detach', base); for (const f of files) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), 'x'); } run('add', '-A'); run('commit', '-qm', '変更'); return count(base); };
    ck('文書・台帳だけなら2台', after(['docs/progress/handoff/メモ.md', 'tools/team/requests.json', 'AGENTS.md']) === '2');
    ck('ほかの変更が1つでもあれば4台・分からないときも4台', [['docs/a.md', 'tools/x.js'], ['monster-hero/data/help.js'], ['docs/sql/a.sql'], ['docs/sql/a.md'], ['.github/workflows/a.yml'], ['docs/a.js'], ['docs/a b.md', 'docs/c.py']].every(f => after(f) === '4')
      && count('0'.repeat(40)) === '4' && count('HEAD') === '4');
    const put = (i, o) => fs.writeFileSync(path.join(dir, `wide-checks-shard-${i}.json`), JSON.stringify(o));
    put(1, {}); put(2, {}); put(3, idle(3, 2)); put(4, idle(4, 2));
    ck('配信物の照合も、回した台の数で見る', running(dir, 4) === 2 && (() => { put(4, {}); try { running(dir, 4); return false; } catch { return true; } })());
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// 長い検査の小分け: 台に分けても、検査の中に書いた分を全部1回ずつ回す
{
  const { expand, namesIn, fillTimes, pick } = require('./ci/parts');
  const whole = all.filter(c => !c.includes(' ') && fs.existsSync(path.join(__dirname, c)) && namesIn(fs.readFileSync(path.join(__dirname, c), 'utf8')).length > 1);
  const e = expand(all), split = rc.shardPlan(e, 4, fillTimes(e, times), true).flatMap(sh => sh.commands);
  ck(`長い検査 ${whole.length} 本を小分けにしても、全部の分が1回ずつ台に入る`, whole.length > 0 && same([...split].sort(), [...e].sort()) && new Set(e).size === e.length
    && whole.every(c => !e.includes(c) && namesIn(fs.readFileSync(path.join(__dirname, c), 'utf8')).every(n => e.includes(`${c} --part ${n}`))) && all.filter(c => !whole.includes(c)).every(c => e.includes(c)));
  ck('小分けの名前なしなら全部を見る・知らない名前は止める', same(pick(['a', 'b'], []), ['a', 'b']) && same(pick(['a', 'b'], ['--part', 'b']), ['b'])
    && (() => { try { pick(['a'], ['--part', 'x']); return false; } catch { return true; } })());
  const stories = 'mode/beat-quest-teach-later-check.js', first = 'mode/beat-quest-ep1-flow-check.js', news = 'changelog/news-board-check.js';
  const expected = [
    ...['ep7-390', 'ep7-320', 'ep6', 'ep3', 'ep2-4'].map(k => `${stories} --part ${k}`),
    ...['Mocchi', 'Tiger', 'Suezo'].map(k => `${first} --part ${k}`),
    ...['p390', 'p320', 'p360', 'p844', 'p568'].map(k => `${news} --part ${k}`),
  ].sort();
  const parts = expand([stories, first, news]);
  ck('第1話・その後の話・お知らせの全組を2・4・8・10台で各1回だけ回す', [2, 4, 8, 10].every(n =>
    same(rc.shardPlan(parts, n, fillTimes(parts, times), true).flatMap(sh => sh.commands).sort(), expected)));
  const firstTimes = rc.prExecutionTimes([], {}), recent = rc.prExecutionTimes([], { [parts[0]]: 37 });
  ck('同時に開いていた組にそれぞれ初期の秒数があり、実測を優先する',
    parts.every(c => firstTimes[c] > 0) && recent[parts[0]] === 37);
  const busy = [`${stories} --part ep7-320`, `${first} --part Tiger`, `${news} --part p844`];
  const fx = 'mode/beat-quest-fx-off-check.js', mixed = [...busy, fx], machine = rc.planLanes(mixed, 4, times);
  ck('ブラウザの重い通しは同じ台なら重ねず、別の台なら分ける',
    machine.lanes.some(l => busy.every(c => l.commands.includes(c))) &&
    rc.shardPlan(mixed, 4, times, true).every(sh => sh.commands.length === 1));
  ck('演出の入と切は、この台のほかの検査が終わってから1回だけ回す',
    same(machine.solo, [fx]) && machine.lanes.every(l => !l.commands.includes(fx)));
  const vc = 'browser/visual-compare-check.js', vcParts = expand([vc]);
  ck('手元で同時に回す時も CI と同じ小分け(撮り比べも)・秒数の表を作り直す回は分けない', same(rc.localParts(all), e) && vcParts.length === 7 && same(rc.localParts([vc]), vcParts) && same(rc.localParts(all, { saveTimes: true }), all));
  ck('同じポートの検査を見落とさない(短い名前で受けていても)', same(rc.portsOf("const P = Number(process.env.PORT) || 8951, server = 1;"), [8951]) && same(rc.portsOf("const PORT = Number(process.env.CARD_PORT) || 8951;"), [8951]) && rc.portsOf('const wait = opts.timeout || 8000;').length === 0);
  {
    const pair = ['battle/sorashido-copy-predict-browser-check.js', 'battle/sorashido-copy-predict-classic-browser-check.js'], lanes = rc.planLanes([...pair, ...all.slice(0, 40)], 4, {}).lanes;
    ck('ほかの検査を読んで動く入口は、読む先と同じ組に入る(同じポートを取り合わない)', lanes.some(l => pair.every(c => l.commands.includes(c))));
  }
  ck('元から落ちる一覧にある検査は分けない', same(expand([whole[0]], new Set(whole)), [whole[0]]));
  // 決まり(FORCE)が小分けの名前で、ほかの道が分けない名前で同じ検査を選ぶ事がある。前は両方が回り、分けない回は5分を超えて回し直しもされなかった(2026-12-27)
  { const as = 'boot/asset-storage-check.js', three = ['base', 'stand-in', 'hold'].map(n => `${as} --part ${n}`);
    ck('分けない名前と小分けの名前の両方で選ばれても、小分けを1回ずつ回す', same(expand([three[0], as, three[1], three[2]]), three) && same(expand([as]), three)); }
}
// 直近の実績から分ける。古い表に無い重い検査も、初めから別の台へ行く
{
  const { fromResults } = require('./ci/check-times');
  const row = (command, sec, status = 'OK') => ({ command, sec, status });
  const t = fromResults([{ results: [row('a', 10), row('b', 300), row('c', 5, 'NG')] }, { results: [row('a', 30), row('a', 20), row('b', 0, 'SKIP')] }, {}, null]);
  ck('実績は、通った回の真ん中の値だけを使う', same(t, { a: 20, b: 300 }));
  const names = all.filter(c => !rc.planLanes([c], 2, {}).solo.length && !(c in times)).slice(0, 8);
  const heavy = Object.fromEntries(names.map((c, i) => [c, i < 4 ? 300 : 1]));
  const split = rc.shardPlan(names, 4, heavy, true);
  ck('実績で重いと分かった4本は4台に分かれる', names.length === 8 && split.every(sh => sh.commands.filter(c => heavy[c] === 300).length === 1));
  const step = fs.readFileSync(path.join(__dirname, '../.github/workflows/compiled-check.yml'), 'utf8').split('  wide-checks-shard:')[1].split('  site-compare:')[0];
  ck('4台が同じ回を選ぶ(やり直しても変わらない時刻で区切り、欠けたら止める)',
    /UPDATED: \$\{\{ github\.event\.pull_request\.updated_at \}\}/.test(step) && /head_repository_id == \.workflow_run\.repository_id/.test(step) && /test "\$\(ls "\$dir" \| wc -l\)" = /.test(step));
}
// 単独実行と、ゲームに差がない撮り比べ。割り振る重さだけを変え、検査はすべて残す。
{
  const audio = 'audio/rhythm-loudness-check.js', visual = 'browser/visual-compare-check.js';
  const small = ['boot-flow-check.js', 'check-syntax.js', 'compiled-runtime-check.js', 'rules-index-check.js'];
  const costs = { [audio]: 100, [visual]: 720, ...Object.fromEntries(small.map(c => [c, 45])) };
  const t = rc.executionTimes(['tools/browser/visual-compare-check.js'], costs);
  ck('画面の変更なしは実行見込みだけ短くする', t[visual] === 1 && costs[visual] === 720);
  ck('画面の変更ありは撮影時間を見込む', rc.executionTimes(['monster-hero/index.html'], costs)[visual] === 720);
  const input = [visual, audio, ...small], split = rc.shardPlan(input, 2, t, true);
  ck('単独の重い検査を通常の分担の後に積み増さない', split.some(sh => sh.commands.length === 1 && sh.commands[0] === audio));
  ck('台の中では従来どおり単独実行する', same(rc.planLanes(input, 4, t).solo, [audio]));
  ck('見込みを変えても全件を重複なく実行', same(split.flatMap(sh => sh.commands).sort(), [...input].sort()));
  for (const n of [1, 2, 4]) {
    const run = () => rc.shardPlan(sample, n, times, true).map(sh => sh.commands);
    const a = run();
    ck('PRの'+n+'台の分担は再現でき、漏れも重複もなし', same(a, run()) && same(a.flat().sort(), [...sample].sort()));
  }
}
// ④ まとめる道具
{
  const planned = ['a-check.js', 'b-check.js', 'c-check.js', 'd-check.js'];
  const mk = (i, assigned, over = {}) => ({ areas: [], totalSec: 10, onMain: false, shard: { index: i, total: 2, planned, assigned }, results: assigned.map(c => ({ command: c, status: 'OK', sec: 1 })), ...over });
  const good = [mk(1, ['a-check.js', 'c-check.js']), mk(2, ['b-check.js', 'd-check.js'])];
  const r = merge(good, 2);
  ck('まとめ: 揃って通れば問題なし・結果は4本', !r.problems.length && !r.bad.length && r.merged.results.length === 4, r.problems.join(' / '));
  {
    const { droppedLine } = require('./wide-checks-merge'), of = (n) => droppedLine(merge(good.map(g => ({ ...g, shard: { ...g.shard, dropped: n } })), 2).merged);
    ck('まとめ: 上限で回さなかった本数を PR の結果に出す(多ければ警告・無ければ出さない・合否は変えない)', /^::warning::.*340 本/.test(of(340)) && /^::notice::.*12 本/.test(of(12)) && of(0) === '' && droppedLine(r.merged) === '');
  }
  ck('まとめ: 1台の結果が無い → 問題', merge([good[0]], 2).problems.some(p => /2\/2 台目の結果が無い/.test(p)));
  ck('まとめ: 漏れ → 問題', merge([mk(1, ['a-check.js']), good[1]], 2).problems.some(p => /漏れ: c-check/.test(p)));
  ck('まとめ: 重複 → 問題', merge([mk(1, ['a-check.js', 'b-check.js', 'c-check.js']), good[1]], 2).problems.some(p => /重複: b-check/.test(p)));
  const failing = mk(2, ['b-check.js', 'd-check.js']); failing.results[0].status = 'NG';
  ck('まとめ: 失敗は bad に数える', merge([good[0], failing], 2).bad.length === 1);
  failing.results[0].knownFail = true;
  ck('まとめ: 元から落ちる印の付いた失敗は数えない', merge([good[0], failing], 2).bad.length === 0);
  const half = mk(2, ['b-check.js', 'd-check.js']); half.results.pop();
  ck('まとめ: 割り当てたのに回していない → 問題', merge([good[0], half], 2).problems.some(p => /d-check.js を回していない/.test(p)));
}
// ⑥ 元から・不安定の分け方
{
  const now = Date.parse('2026-12-08T12:00:00Z');
  const ng = (command, line) => ({ command, status: 'NG', output: `NG: ${line} 3件` });
  const nightly = { at: '2026-12-08T03:00:00Z', onMain: true, results: [ng('a-check.js', '壊れた'), { command: 't-check.js', status: 'TIMEOUT' }] };
  const recent = ['x', 'y', 'z'].map(b => ({ branch: b, at: '2026-12-08T10:00:00Z', bad: [ng('f-check.js', 'x'), ng('g-check.js', 'x')] })).concat([{ branch: 'old', at: '2026-12-06T00:00:00Z', bad: [ng('h-check.js', 'x')] }]);
  const c1 = classify([ng('a-check.js', '壊れた'), { command: 't-check.js', status: 'TIMEOUT' }], { nightly, recent: [] }, now);
  ck('分け方: 夜の全検査と同じ落ち方・同じ時間切れ → 元から', c1.mainFail.length === 2 && c1.fresh.length === 0);
  ck('分け方: 夜の全検査と違う落ち方 → 新しく落ちた', classify([ng('a-check.js', 'ほかの所')], { nightly, recent: [] }, now).fresh.length === 1);
  ck('分け方: 古い夜の結果(36 時間より前)は使わない', classify([ng('a-check.js', '壊れた')], { nightly: { ...nightly, at: '2026-12-06T00:00:00Z' }, recent: [] }, now).fresh.length === 1);
  ck('分け方: main で回していない夜の結果は使わない', classify([ng('a-check.js', '壊れた')], { nightly: { ...nightly, onMain: false }, recent: [] }, now).fresh.length === 1);
  const c2 = classify([ng('f-check.js', 'x')], { recent: recent.map(x => ({ ...x, sha: x.branch })), branch: 'me', sha: 'me' }, now, new Set(), sha => [sha]);
  ck('分け方: ほかの PR 3 本以上で落ちた → 不安定', c2.flaky.length === 1 && c2.flaky[0].flakyBranches === 3);
  ck('分け方: 自分の枝は数えない(2 本だけ → 新しく落ちた)', classify([ng('g-check.js', 'x')], { recent, branch: 'z' }, now).fresh.length === 1);
  ck('分け方: 24 時間より前の PR は数えない', classify([ng('h-check.js', 'x')], { recent: recent.concat([{ branch: 'old2', at: '2026-12-06T00:00:00Z', bad: [ng('h-check.js', 'x')] }, { branch: 'old3', at: '2026-12-06T00:00:00Z', bad: [ng('h-check.js', 'x')] }]) }, now).fresh.length === 1);
  ck('分け方: 材料が無ければ今までどおり全部数える', classify([ng('a-check.js', '壊れた')], null, now).fresh.length === 1);
}
// ⑧ わざと落とす試し: 台もまとめも、新しい赤を通さない(2026-12-23 台も見分けて緑にするようにした)
{
  const { judgeShard, repeats, passedOf } = require('./wide-checks-merge');
  const now = Date.parse('2026-12-23T00:00:00Z'), at = '2026-12-22T20:00:00Z';
  const ng = (command, ...failLines) => ({ command, status: 'NG', failLines });
  const others = (...bad) => ({ branch: 'me', sha: 'me', nightly: null, recent: ['a', 'b', 'c'].map(branch => ({ branch, sha: branch, at, bad })) });
  const own = sha => [sha]; // どの枝も別々のコミットだけを持つ
  const judge = (r, h, strict, commitsOf = own) => judgeShard({ shard: { assigned: [r.command] }, results: [r] }, h, now, strict, commitsOf);
  const passes = (...a) => { const j = judge(...a); return !j.fresh.length && !j.problems.length; };
  const wrap = 'ui/x-wrap-check.js', two = 'NG: 字が崩れていない — 2件 例: 横: 「あ」 | 縦: 「い」';
  ck('試し: ほかの PR 3本と同じ所だけなら通す', passes(ng(wrap, two), others(ng(wrap, two))));
  ck('試し: ほかの PR が2本なら止める', !passes(ng(wrap, two), { ...others(ng(wrap, two)), branch: 'c' }));
  ck('試し: 新しい所が1つ混ざったら止める', !passes(ng(wrap, 'NG: 字が崩れていない — 2件 例: 横: 「あ」 | 縦: 「新」'), others(ng(wrap, two))));
  ck('試し: 例に出ない所が増えた(件数だけ増えた)ら止める', !passes(ng(wrap, two.replace('2件', '3件')), others(ng(wrap, two))));
  ck('試し: 同じ検査の別の項目が落ちたら止める', !passes(ng(wrap, two, 'NG: 画面が開く'), others(ng(wrap, two))));
  ck('試し: 落ちた所が分からない赤は止める', !passes(ng(wrap), others(ng(wrap))) && !passes(ng(wrap, 'NG 1件'), others(ng(wrap, 'NG 1件'))));
  const slow = 'Error: locator.click: Timeout 30000ms exceeded.';
  ck('試し: 検査ごとの時間切れ(TIMEOUT)は、ほかの PR も時間切れでも止める', !passes({ command: wrap, status: 'TIMEOUT' }, others({ command: wrap, status: 'TIMEOUT' })));
  ck('試し: 待ちすぎの文だけの赤・待ちすぎが混ざった赤は止める', !passes(ng(wrap, slow), others(ng(wrap, slow))) && !passes(ng(wrap, 'NG: 検査が最後まで進む — page.waitForFunction: Timeout 40000ms exceeded.'), others(ng(wrap, 'NG: 検査が最後まで進む — page.waitForFunction: Timeout 40000ms exceeded.'))) && !passes(ng(wrap, two, slow), others(ng(wrap, two, slow))));
  const share = table => sha => table[sha] || null;
  const seen = (table) => passes(ng(wrap, two), others(ng(wrap, two)), undefined, share(table));
  ck('試し: 別々のコミットの3本なら通す(下の比べる元)', seen({ me: ['m'], a: ['1'], b: ['2'], c: ['3'] }));
  ck('試し: この PR のコミットを持つ枝(積んだ枝・まとめの枝)は数えない', !seen({ me: ['m'], a: ['m', '1'], b: ['m', '2'], c: ['m', '3'] }) && !seen({ me: ['m'], a: ['1'], b: ['2'], c: ['m', '3'] }));
  ck('試し: ほかの枝どうしが積んであれば1本と数える(間の枝でつながる時も)', !seen({ me: ['m'], a: ['1'], b: ['1', '2'], c: ['3'] }) && !seen({ me: ['m'], a: ['1'], b: ['3'], c: ['1', '3'] }));
  ck('試し: この PR とつながる枝に積んだ枝も数えない', !seen({ me: ['m'], a: ['m', 'x'], b: ['x'], c: ['3'] }));
  ck('試し: main に入った枝は、まとめて1本と数える', !seen({ me: ['m'], a: [], b: [], c: ['3'] }));
  ck('試し: コミットの一覧が取れない枝・この PR が分からない時は止める', !seen({ me: ['m'], a: ['1'], b: ['2'] }) && !seen({ a: ['1'], b: ['2'], c: ['3'] }) && !passes(ng(wrap, two), { ...others(ng(wrap, two)), sha: '' }));
  const night = r => ({ branch: 'me', recent: [], nightly: { at, onMain: true, results: [r] } });
  ck('試し: main と同じ落ち方なら通し、件数が増えていたら止める', passes(ng(wrap, two), night(ng(wrap, two))) && !passes(ng(wrap, two.replace('2件', '3件')), night(ng(wrap, two))));
  const vis = 'browser/visual-compare-check.js';
  ck('試し: 撮り比べは、どちらに当てはまっても止める', !passes(ng(vis, two), others(ng(vis, two))) && !passes(ng(vis, two), night(ng(vis, two))));
  const save = 'boot/save-keys-check.js';
  ck('試し: 保存データの検査は「不安定」では通さない', !passes(ng(save, two), others(ng(save, two))));
  const { PROTECTED_FILES } = require('./run-checks-protect');
  const guards = PROTECTED_FILES.flatMap(c => [c, c + ' --part 1']);
  ck('目で確かめて追加した守りの検査は全て実在し、重複が無い',
    PROTECTED_FILES.length >= 87 && new Set(PROTECTED_FILES).size === PROTECTED_FILES.length && PROTECTED_FILES.every(c => all.includes(c)));
  ck('データ選びと別のデータで装備中の品を守る検査を両方とも含む',
    ['mode/beat-quest-slots-check.js', 'mode/beat-quest-slots-worn-check.js'].every(c => PROTECTED_FILES.includes(c)));
  ck('追加した守りは小分けでも他の3枝と同じ赤を「不安定」で通さない',
    guards.every(c => !passes(ng(c, two), others(ng(c, two)))));
  ck('追加した守りは300秒でも自動で夜へ送らない',
    !rc.nightlyOnly(guards, new Map(), Object.fromEntries(guards.map(c => [c, 300]))).length);
  ck('受取済みの表示だけの検査や似た名前まで一括で守りにしない',
    !rc.PROTECT_RE.test('mode/species-challenge-reward-claimed-check.js') && !rc.PROTECT_RE.test('other/rite-press-check.js'));
  ck('試し: いつも回す検査は止める', !passes(ng(wrap, two), others(ng(wrap, two)), new Set([wrap])));
  ck('試し: ファイルが無い(MISSING)・材料が無いときは止める', !passes({ command: wrap, status: 'MISSING' }, others(ng(wrap, two))) && !passes(ng(wrap, two), null));
  ck('試し: 回していない検査がある・形が違うときは止める', judgeShard({ shard: { assigned: [wrap, 'z'] }, results: [{ command: wrap, status: 'OK' }] }, null, now).problems.length === 1 && judgeShard({}, null, now).problems.length === 1);
  // 本当に命令として動かし、終わりの番号を見る
  const os = require('os'), { spawnSync } = require('child_process');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-judge-'));
  try {
    const f = path.join(dir, 's.json');
    const code = (results, text) => { fs.writeFileSync(f, text || JSON.stringify({ shard: { index: 1, total: 1, planned: [wrap], assigned: [wrap] }, results })); return spawnSync(process.execPath, [path.join(__dirname, 'wide-checks-merge.js'), '--judge', f], { env: { ...process.env, PATH: dir }, encoding: 'utf8' }).status; };
    ck('試し(命令): 通った台は 0・新しい赤と、壊れた結果は 0 以外', code([{ command: wrap, status: 'OK' }]) === 0 && code([ng(wrap, two)]) === 1 && code([]) === 1 && code(null, '{') !== 0);
    fs.rmSync(f);
    ck('試し(命令): 結果のファイルが無ければ止める', spawnSync(process.execPath, [path.join(__dirname, 'wide-checks-merge.js'), '--judge', f]).status !== 0);
    ck('--judge-later は、台の結果を書き出すときだけ使える', spawnSync(process.execPath, [path.join(__dirname, 'run-checks.js'), '--judge-later', '--script', 'check-syntax.js']).status === 2);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  const rows = passedOf([{ command: 'a', flaky: true }, { command: 'b', mainFail: true }, { command: 'c', status: 'OK', notices: ['知らせ: x'] }, { command: 'd', status: 'NG' }]);
  ck('通した赤と知らせを記録する(止めた赤は入れない)', same(rows.map(r => r.why), ['不安定', '元から', '知らせ']));
  const h = n => ({ recent: Array.from({ length: n }, () => ({ at, passed: [{ command: 'a', why: '不安定' }] })) });
  ck('24時間に3回目で知らせる', repeats(rows, h(1), now).length === 0 && same(repeats(rows, h(2), now), [{ command: 'a', why: '不安定', count: 3 }]));
  const y = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/compiled-check.yml'), 'utf8');
  const job = y.split('\n  wide-checks-shard:')[1].split('\n  site-compare:')[0];
  const steps = job.split('\n      - ').filter(s => /--judge/.test(s));
  ck('台は、書き出した結果を必ずその場で見分ける(失敗を無視しない・条件は回す段と同じ)', steps.length === 2 && /--judge-later/.test(steps[0]) && /wide-checks-merge\.js --judge wide-checks-shard-\$\{\{ matrix\.shard \}\}\.json/.test(steps[1])
    && steps.every(s => /if: steps\.size\.outputs\.run == 'yes'\n/.test(s) && !/continue-on-error|\|\| true/.test(s)));
  ck('--judge-later を使うのは PR の台だけ', y.split('--judge-later').length === 2);
}
// ⑦ 同じ機械で分ける always は単独実行が必要な検査と並走させない
{
  const { plan } = require('./ci-always');
  const always = areas.get('always');
  const basis = { 'changelog/same-day-genre-check.js': 0.3, 'image/monster-image-quality-check.js': 7.2 };
  const weights = rc.buildShardTimes(always, basis, true);
  ck('build: 一式の時だけ分担用の時間にし、元の見積もりを変えない',
    weights['changelog/same-day-genre-check.js'] === 15.2 && weights['image/monster-image-quality-check.js'] === 0 &&
    basis['changelog/same-day-genre-check.js'] === 0.3 && rc.buildShardTimes(all, basis, true) === basis &&
    rc.buildShardTimes(always.slice(1), basis, true) === basis && rc.buildShardTimes(always, basis, false) === basis);
  ck('build: 指定した分担時間は上書きせず、0秒の検査も含めてすべて担当に割り当てる',
    same(rc.shardPlan(always, 4, basis).map(s => s.commands), rc.planLanes(always, 4, basis).lanes.map(l => l.commands)) &&
    same(rc.shardPlan(always, 4).flatMap(s => s.commands).sort(), [...always].sort()));
  for (const n of [1, 2, 3, 4]) {
    const groups = plan(always, n);
    ck(`build: always を漏れ・重複なく分担する(${n}組)`, same(groups.flat().sort(), [...always].sort()) && new Set(always).size === always.length);
    ck(`build: 各組の担当は --area always --shard と同じ(${n}組)`, groups.length === 1 ? same(groups[0], always) : same(groups, rc.shardPlan(always, n).map(s => s.commands)));
  }
  const solo = rc.planLanes(all, 2).solo[0];
  const mixed = [...new Set([always[0], solo])];
  ck('build: 単独実行が必要なら元の順で全件を直列実行', !!solo && same(plan(mixed, 2), [mixed]));
  ck('build: 夜の全検査で always 一式を二重に呼ばない', !areas.get('ci').some(c => c.startsWith('ci-always.js')));
}
// ⑤ ワークフロー
{
  const y = fs.readFileSync(path.join(__dirname, '..', '.github/workflows/compiled-check.yml'), 'utf8');
  ck('compiled-check.yml: 広い検査が --shard で台に分かれる', /run-checks\.js --changed --full --fresh[^\n]*--shard/.test(y) && /matrix:/.test(y));
  ck('compiled-check.yml: まとめの仕事 wide-checks が wide-checks-merge.js を回す', /wide-checks:[\s\S]*wide-checks-merge\.js/.test(y));
  ck('compiled-check.yml: まとめの仕事が夜の全検査・ほかの PR の結果と照らし合わせる(r1207-012 追記3)', /wide-checks-history\.js history\.json[\s\S]*wide-checks-merge\.js shard-results wide-checks\.json 10 --history history\.json/.test(y) && /actions: read/.test(y));
}
// ⑧ 回し直した時の結果の選び方。成果物の番号は時刻の順に並ばない(2026-12-25 #10782)
{
  const os = require('os'), { spawnSync } = require('child_process');
  const { newestShards, refreshShards } = require('./wide-checks-merge');
  const art = (id, n, at) => ({ id, name: `wide-checks-shard-${n}`, created_at: at, expired: false }), job = (n, at) => ({ name: `wide-checks-shard (${n})`, started_at: at });
  const T = { s1: '2026-12-24T22:19:28Z', a1: '2026-12-24T22:40:05Z', s2: '2026-12-24T22:45:06Z', a2: '2026-12-24T23:01:57Z' };
  const real = newestShards([art(281747, 3, T.a1), art(24757, 3, T.a2), art(850985, 1, '2026-12-24T22:37:22Z')], [job(3, T.s2), job(1, T.s1)]);
  ck('回し直し: 番号が小さくても、新しくできた結果を使う。1つしか無い台には触らない', same(real.use.map(u => [u.index, u.id]), [['3', 24757]]) && !real.drop.length, JSON.stringify(real));
  ck('回し直し: 回し直しが結果を残さず止まったら、前の回の結果を使わない', same(newestShards([art(9, 3, T.a1)], [job(3, T.s2)]).drop.map(d => d.index), ['3']));
  ck('回し直し: 仕事の一覧に無い台・ほかの名前の成果物を使わない', newestShards([art(9, 3, T.a2)], []).drop.length === 1 && !newestShards([{ id: 1, name: 'wide-checks', created_at: T.a2 }], []).drop.length);
  // 集めた場所を入れ替えて、まとめの合否まで見る。old/new は 1台目の回ごとの結果
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-rerun-'));
  try {
    const body = status => JSON.stringify({ shard: { index: 1, total: 1, planned: ['x.js'], assigned: ['x.js'] }, results: [{ command: 'x.js', status, failLines: status === 'NG' ? ['NG: x'] : [] }], totalSec: 1 });
    const zipOf = (name, status) => { const d = path.join(tmp, name); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'wide-checks-shard-1.json'), body(status));
      const z = path.join(tmp, `${name}.zip`), r = spawnSync('python3', ['-c', 'import sys,zipfile; zipfile.ZipFile(sys.argv[1],"w").write(sys.argv[2],"wide-checks-shard-1.json")', z, path.join(d, 'wide-checks-shard-1.json')]); if (r.status !== 0) throw Error('zip を作れない'); return fs.readFileSync(z); };
    const zips = { 900: zipOf('old-ng', 'NG'), 100: zipOf('new-ok', 'OK'), 901: zipOf('old-ok', 'OK'), 101: zipOf('new-ng', 'NG') };
    const run = (name, picked, arts, jobs, attempt = '2', broken = false) => {
      const dir = path.join(tmp, 'dir-' + name); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'wide-checks-shard-1.json'), body(picked)); // 集める部品が置いた物
      let calls = 0;
      const call = p => { calls++; if (broken) throw Error('読めない'); if (/\/jobs\?/.test(p)) return JSON.stringify({ total_count: jobs.length, jobs }); if (/\/zip$/.test(p)) return zips[/artifacts\/(\d+)\/zip/.exec(p)[1]]; return JSON.stringify({ total_count: arts.length, artifacts: arts }); };
      const said = console.log; console.log = () => {}; let stale; try { stale = refreshShards(dir, { GITHUB_RUN_ATTEMPT: attempt, GITHUB_REPOSITORY: 'o/r', GITHUB_RUN_ID: '1' }, call); } finally { console.log = said; }
      const m = merge(fs.readdirSync(dir).map(f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))), 1), problems = [...m.problems, ...stale];
      return { green: !problems.length && !m.bad.length, bad: m.bad.length, calls };
    };
    const two = (a, b) => [art(a, 1, T.a1), art(b, 1, T.a2)];
    ck('回し直し: 古い失敗が置かれていても、新しい成功で緑になる', run('a', 'NG', two(900, 100), [job(1, T.s2)]).green);
    const back = run('b', 'OK', two(901, 101), [job(1, T.s2)]);
    ck('回し直し: 古い成功が置かれていても、新しい失敗で赤になる(緑に化けない)', !back.green && back.bad === 1, JSON.stringify(back));
    ck('回し直し: 新しい回の結果が無ければ、古い成功があっても赤', !run('c', 'OK', [art(901, 1, T.a1)], [job(1, T.s2)]).green);
    ck('回し直し: GitHub から読めなければ赤(古い成功で通さない)', !run('d', 'OK', two(901, 101), [job(1, T.s2)], '2', true).green);
    ck('回し直し: 一覧が空なら、置いてある古い成功を使わず赤', !run('f', 'OK', [], [job(1, T.s2)]).green);
    ck('回し直し: その台だけ一覧から抜けていれば赤', !run('g', 'OK', [art(5, 2, T.a2)], [job(1, T.s2), job(2, T.s2)]).green);
    ck('回し直し: 配信物の照合表だけが残った台も、一覧に無ければ使わない', newestShards([], [], ['3']).drop.map(d => d.index).join() === '3');
    // 道具を丸ごと動かす: 確かめられない時は、終わり方が赤なだけでなく、控えにも「そろった」と書かない(夜の修正依頼が古い結果を信じるため)
    {
      const dir = path.join(tmp, 'whole'), bin = path.join(tmp, 'bin'), out = path.join(tmp, 'out.json'); fs.mkdirSync(dir); fs.mkdirSync(bin);
      fs.writeFileSync(path.join(dir, 'wide-checks-shard-1.json'), body('OK')); fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
      const go = attempt => { const r = spawnSync(process.execPath, [path.join(__dirname, 'wide-checks-merge.js'), dir, out, '1'], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GITHUB_RUN_ATTEMPT: attempt, GITHUB_REPOSITORY: 'o/r', GITHUB_RUN_ID: '1' } }); return [r.status, JSON.parse(fs.readFileSync(out, 'utf8')).complete]; };
      ck('丸ごと: 1回目は緑で「そろった」', same(go('1'), [0, true]));
      ck('丸ごと: 回し直して読めない時は赤で、控えも「そろっていない」', same(go('2'), [1, false]), JSON.stringify(go('2')));
    }
    const first = run('e', 'OK', [], [], '1');
    ck('1回目は今までどおり(問い合わせもしない)', first.green && first.calls === 0);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
// ⑨ 2・4・8・10台。ワークフローに書いてある命令をそのまま取り出して動かし、わざと欠けさせる
{
  const os = require('os'), { spawnSync, execFileSync } = require('child_process');
  const ROOT = path.join(__dirname, '..'), y = fs.readFileSync(path.join(ROOT, '.github/workflows/compiled-check.yml'), 'utf8');
  const job = (a, b) => y.slice(y.indexOf(`\n  ${a}:\n`), y.indexOf(`\n  ${b}:\n`));
  const shardJob = job('wide-checks-shard', 'site-compare'), compareJob = job('site-compare', 'wide-checks'), mergeJob = job('wide-checks', 'nightly-gate'), nightJob = job('nightly-checks', 'nightly-perf');
  const units = JSON.parse((/shard: (\[[\d, ]+\])/.exec(shardJob) || [])[1] || '[]'), N = units.length;
  const mergeCmd = (/run: node (tools\/wide-checks-merge\.js shard-results .*)/.exec(mergeJob) || [])[1] || '', siteCmd = (/run: node (tools\/site-shards\.js shard-results .*)/.exec(mergeJob) || [])[1] || '';
  ck('束: 起こす台は1〜10で、まとめと照合表に渡す台数も同じ', same(units, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) && mergeCmd.includes(` wide-checks.json ${N} `) && siteCmd.trim().endsWith(` ${N}`), `${units} / ${mergeCmd} / ${siteCmd}`);
  ck('束: 夜の全検査は今までどおり4台', /shard: \[1, 2, 3, 4\]/.test(job('nightly-checks-shard', 'nightly-checks')) && /nightly-checks\.json 4\n/.test(nightJob) && /site-shards\.js shard-results 4\n/.test(nightJob));
  // 照合の仕事は「4なら照合する」と読む。束の印を渡すと8になり、黙って飛ばす
  ck('束: 配信版の照合(site-compare)は台数の印を渡さず、「4なら照合」のまま', /shard-count\.sh "\$\{\{ github\.event\.pull_request\.base\.sha \}\}"\)"/.test(compareJob) && !/head_ref/i.test(compareJob) && /total == '4'/.test(compareJob));
  const steps = shardJob.slice(shardJob.indexOf('    steps:'));
  ck('枝の名前と本文を環境変数で渡し、命令の中に直に書かない', /HEAD_REF: \$\{\{ github\.head_ref \}\}/.test(steps) &&
    /PR_BODY: \$\{\{ github\.event\.pull_request\.body \}\}/.test(steps) && /shard-count\.sh "[^\n]*" "\$HEAD_REF" "\$PR_BODY"\)/.test(steps) &&
    (steps.match(/pull_request\.body/g) || []).length === 1 && (steps.match(/github\.head_ref/g) || []).length === 1);
  const cap = shardJob.slice(shardJob.indexOf('max-parallel:'), shardJob.indexOf('      matrix:'));
  ck('休みの台も含めて重い直し10・束8・ふつう4台の上限を守る', cap.includes('\\n<!-- 検査の台 10 -->\\n') &&
    cap.includes('\\n<!-- 検査の台 10 -->\\r\\n') && /&& 10 \|\|[\s\S]*claude\/merge-batch-[\s\S]*claude\/batch-[\s\S]*&& 8 \|\| 4/.test(cap));

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-pr-shards-'));
  try {
    // 台数を決める道具: 束の名前だけ8台。順番の道具(ci-turn)が数える台数とも合う
    const repo = path.join(tmp, 'repo'); fs.mkdirSync(repo);
    const git = (...a) => execFileSync('git', ['-c', 'user.name=試験', '-c', 'user.email=test@example.invalid', ...a], { cwd: repo, encoding: 'utf8', stdio: 'pipe' }).trim();
    git('init', '-q'); fs.writeFileSync(path.join(repo, 'a.js'), '1'); git('add', '-A'); git('commit', '-qm', '元'); const base = git('rev-parse', 'HEAD');
    const put = f => { git('checkout', '-q', '--detach', base); fs.writeFileSync(path.join(repo, f), 'x'); git('add', '-A'); git('commit', '-qm', '変更'); };
    const count = (...a) => execFileSync('bash', [path.join(__dirname, 'ci/shard-count.sh'), ...a], { cwd: repo, encoding: 'utf8' }).trim();
    const { costOf, WIDE_MARK, WIDE_COST } = require('./team/ci-turn');
    const batch = ['claude/merge-batch-20261226-120', 'claude/batch-202612271700'], plain = ['claude/gift-1227', 'claude/merge-batches', 'x/claude/merge-batch-1', 'claude/fix-merge-batch-1', '$(echo claude/merge-batch-1)', ''];
    put('b.js');
    ck('束: 束の枝だけ8台で、ほかの枝は4台', batch.every(b => count(base, b) === '8') && plain.every(b => count(base, b) === '4') && count(base) === '4');
    const says = (body, b = plain[0]) => count(base, b, body);
    ck('重い直し: 決まった1行がある時だけ10台で、順番の道具が数える台数とも合う', [WIDE_MARK, `説明\r\n\r\n${WIDE_MARK}\r\n表`, `${WIDE_MARK}\n${'あ'.repeat(20000)}`].every(b => says(b) === '10') && says(WIDE_MARK, batch[0]) === '10' && WIDE_COST === 12);
    ck('重い直し: 似た文・別の数・命令の形では増えない', ['検査の台 10', `${WIDE_MARK} です`, `注: ${WIDE_MARK}`, ` ${WIDE_MARK}`, `${WIDE_MARK} `, WIDE_MARK.replace('10', '1\r0'), '<!-- 検査の台 99 -->', '$(echo 10)', ''].every(b => says(b) === '4'));
    ck('束: 順番の道具も、束は広い検査8台・ほかは4台と数える(ほかに build と照合の2台)', [...batch, ...plain].every(b => costOf(b) === Number(count(base, b)) + 2));
    ck('束: 比べる元が分からない・差が0件なら4台', count('0'.repeat(40), batch[0]) === '4' && count('HEAD', batch[0]) === '4');
    put('c.md');
    ck('文書だけなら印や束でも2台', count(base, batch[0]) === '2' && says(WIDE_MARK) === '2' && says(WIDE_MARK, batch[0]) === '2');

    const { expand, fillTimes } = require('./ci/parts'), planned = expand(all), weights = fillTimes(planned, times);
    const plans = new Map([2, 4, 8, N].map(n => [n, rc.shardPlan(planned, n, weights, true)]));
    for (const [n, plan] of plans) {
      const flat = plan.flatMap(s => s.commands);
      ck(`全${planned.length}本を${n}台に1回ずつ割り当てる`, plan.length === n && plan.every(s => s.commands.length) &&
        new Set(flat).size === planned.length && same(flat.sort(), [...planned].sort()));
    }

    const site = JSON.stringify({ files: { 'index.html': [1, 'a'.repeat(64)], 'monster-hero/version.json': [1, 'b'.repeat(64)], 'monster-hero/index.html': [1, 'c'.repeat(64)], 'monster-hero/asset-manifest.json': [1, 'd'.repeat(64)] }, count: 4, bytes: 4, derived: 2 });
    const doc = (i, total, p = plans.get(total)) => ({ areas: [], totalSec: 1, onMain: false, shard: { index: i, total, planned, assigned: p[i - 1].commands.slice() }, results: p[i - 1].commands.map(command => ({ command, status: 'OK', sec: 1 })) });
    const bin = path.join(tmp, 'bin'); fs.mkdirSync(bin); fs.writeFileSync(path.join(bin, 'gh'), '#!/bin/sh\nexit 1\n', { mode: 0o755 }); // GitHub へは問い合わせない
    let no = 0;
    const go = (change = () => {}, total = N) => {
      const cwd = path.join(tmp, `go${++no}`), dir = path.join(cwd, 'shard-results'); fs.mkdirSync(dir, { recursive: true });
      const docs = {}, sites = {};
      for (const i of units) {
        if (i <= total) { docs[i] = doc(i, total); sites[i] = site; }
        else docs[i] = { idle: { index: i, of: total } };
      }
      change(docs, sites);
      for (const [i, d] of Object.entries(docs)) fs.writeFileSync(path.join(dir, `wide-checks-shard-${i}.json`), JSON.stringify(d));
      for (const [i, s] of Object.entries(sites)) fs.writeFileSync(path.join(dir, `site-${i}.site`), s);
      const run = cmd => { const [file, ...args] = cmd.trim().split(/\s+/); return spawnSync(process.execPath, [path.join(ROOT, file), ...args], { cwd, encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GITHUB_RUN_ATTEMPT: '1' } }); };
      const m = run(mergeCmd), s = run(siteCmd); let complete = null; try { complete = JSON.parse(fs.readFileSync(path.join(cwd, 'wide-checks.json'), 'utf8')).complete; } catch { /* 書けなければ null のまま */ }
      return { merge: m.status, site: s.status, complete, said: `${m.stdout}${m.stderr}`.split('\n').filter(l => /^NG/.test(l)).slice(0, 3).join(' / ') };
    };
    const red = r => r.merge === 1 && r.complete === false;
    for (const n of plans.keys()) {
      const whole = go(undefined, n);
      ck(`${n}台の実行結果と${N - n}台の休みがそろえば緑`, whole.merge === 0 && whole.site === 0 && whole.complete === true, JSON.stringify(whole));
      const gone = units.map(i => go((d, s) => { delete d[i]; delete s[i]; }, n));
      ck(`${n}台: 実働・休みのどの1台が欠けても赤`, gone.every(r => red(r) && r.site !== 0), JSON.stringify(gone.find(r => !red(r) || r.site === 0)));
      const died = units.slice(0, n).map(i => go(d => { delete d[i]; }, n));
      ck(`${n}台: 照合表だけ残して途中で消えた台があれば赤`, died.every(red), JSON.stringify(died.find(r => !red(r))));
      const lost = units.slice(0, n).map(i => go(d => { d[i].results.pop(); }, n));
      ck(`${n}台: 担当の検査が1本回っていなければ赤`, lost.every(red), JSON.stringify(lost.find(r => !red(r))));
      ck(`${n}台: 担当の割り当てから1本抜けていれば赤`, red(go(d => { d[n].shard.assigned.pop(); d[n].results.pop(); }, n)));
      ck(`${n}台: 同じ検査が2台に入っていれば赤`, red(go(d => { const c = d[1].shard.assigned[0]; d[n].shard.assigned.push(c); d[n].results.push({ command: c, status: 'OK', sec: 1 }); }, n)));
      const failOne = go(d => { d[n].results[0] = { ...d[n].results[0], status: 'NG', failLines: ['NG: わざと'] }; }, n);
      ck(`${n}台目の検査が1本落ちれば赤`, failOne.merge === 1, JSON.stringify(failOne));
    }
    ck('後ろの台がまとめて来なければ赤(4台分だけ見て緑にしない)', red(go((d, s) => { for (const i of units.slice(4)) { delete d[i]; delete s[i]; } })));
    ck('10台で分けたのに、後ろの6台が「休み」と言えば赤', red(go((d, s) => { for (const i of units.slice(4)) { d[i] = { idle: { index: i, of: 4 } }; delete s[i]; } })));
    ck('台数の答えが台ごとに食い違えば赤', red(go(d => { d[1] = doc(1, 4); })));
    ck('配信物の照合は、台の数を渡さなければ止まる', spawnSync(process.execPath, [path.join(__dirname, 'site-shards.js'), tmp], { encoding: 'utf8' }).status !== 0);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
console.log(failed ? `\nNG ${failed} 件` : '\nOK');
process.exit(failed ? 1 : 0);

// 検査の道具か資料だけを直した送り直しで、同じ PR の前の回に通った重い検査の結果を使う(2026-12-31 社長 r1226-705「条件付きで使う」)。
//   run-checks.js が台に分ける前に呼ぶ。設計と条件: docs/progress/check-speed-1231/reuse-design.md
//
// 【決め】1つでも外れたら、分からなければ、必ず全部回す。使った回と検査は台の結果に書き、まとめ(wide-checks-merge.js)が確かめて残す。
// 【使わない検査】前の回で10秒未満だった物は、使わずに毎回回す(全部足しても1台30秒ほど)。残るのは重い検査だけなので、見落としの入る所が小さい。
// 分担は全部の検査で決め、各台が自分の分から抜く。材料を取り寄せられなかった台は、自分の分を全部回すだけ(漏れない・赤にもしない)。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { PROTECT_RE } = require('../run-checks-protect');
const ROOT = path.resolve(__dirname, '../..');

const HOUR = 3600e3, DAY = 24 * HOUR, JST = 9 * HOUR;
const MIN_SEC = 10;
const MARGIN = 1.5 * HOUR; // 台が回り終わるまでの見込み。この間に日や催しの境目があれば、初めから使わない
const BUILDERS = ['build.js', 'site-proof.js', 'site-release.js', 'site-revision.js'];
const NEVER = new Set(['browser/visual-compare-check.js']); // 撮り比べは PR の差と控えで見る物が変わる
const baseOf = c => c.split(' ')[0];
const dayOf = ms => Math.floor((ms + JST) / DAY);

// ---- 時刻の境目 ----
// 毎日の区切り(0時・4時・5時)と、本体のデータに書いてある日時。お知らせの固定(pinTop の days)だけは、書いた日時の何日後かで終わる
function boundaryBetween(from, to, sources) {
  for (let d = dayOf(from) * DAY - JST; d <= to; d += DAY) for (const h of [0, 4, 5]) if (d + h * HOUR > from && d + h * HOUR <= to) return `${h}時の区切り`;
  const hit = at => at > from && at <= to, label = at => new Date(at + JST).toISOString().slice(0, 16).replace('T', ' ');
  for (const src of sources) {
    let last = NaN;
    for (const m of src.matchAll(/\bpinTop\s*:\s*\{[^}]*?\bdays\s*:\s*([\d.]+)|(['"`])(20\d\d)-(\d\d)-(\d\d)(.{0,24}?)\2/g)) {
      if (m[1]) { if (hit(last + Number(m[1]) * DAY)) return `お知らせの固定の終わり ${label(last + Number(m[1]) * DAY)}`; continue; }
      const rest = m[6], day = `${m[3]}-${m[4]}-${m[5]}`;
      const t = /^[T ](\d\d?):(\d\d)(?::(\d\d)(?:\.\d+)?)?(Z|\+09:00)?$/.exec(rest);
      if (!t) {
        // 日付だけなら0時の区切りと同じ。読めない形は、その日の前後だけ「分からない」にする
        if (rest && Math.abs(dayOf(from) * DAY - Date.parse(day)) <= DAY) return `読めない日時 ${m[0]}`;
        continue;
      }
      const at = Date.parse(`${day}T${t[1].padStart(2, '0')}:${t[2]}:${t[3] || '00'}${t[4] || '+09:00'}`);
      if (!Number.isFinite(at)) return `読めない日時 ${m[0]}`;
      if (hit(at)) return `催しなどの日時 ${label(at)}`;
      if (rest[0] === ' ') last = at;
    }
    for (const m of src.matchAll(/Date\.UTC\(\s*(20\d\d)\s*,([\d\s,]+)\)/g)) {
      const at = Date.UTC(Number(m[1]), ...m[2].split(',').map(Number));
      if (hit(at)) return `催しなどの日時 ${label(at)}`;
    }
  }
  return '';
}
// 夜の全検査が、いちばん近い夜に回っているか。6時までは前の日の分でもよい
function nightlyFresh(n, now) {
  if (!n || n.onMain !== true || n.complete !== true) return false;
  const at = Date.parse(n.at), hour = ((now + JST) % DAY) / HOUR;
  return at <= now && dayOf(at) >= dayOf(now) - (hour < 6 ? 1 : 0);
}

// ---- 検査が読む道具 ----
const CODE = /\.(?:[cm]?js|py)$/;
const SCAN = /\b(?:readdir|readdirSync|opendir|opendirSync|glob|globSync|scandir|listdir|walk)\s*\(|\bls-files\b/;
const GIT = /['"`]git['"`]|\bgit (?:-|[a-z])/;
// シェルで丸ごと探す・写す(grep・find・cp -r など)
const SHELL = /['"`](?:grep|find|rg|cp|tar|rsync|ls|cat)(?:['"`]| )|\bcpSync\s*\(/;
// 名前を組み立てて読む道具(`${名前}.js`・名前 + '.js')。何を読むか、文からは言い切れない
const BUILT_NAME = /(?:\$\{[^}]*\}[\w-]*\.(?:[cm]?js|py)\b|\+\s*['"`][\w-]*\.(?:[cm]?js|py)['"`])/;
// 今の時刻と、道具の中に書いた日付を比べる検査(「Date.now() < 期限」)。期限を過ぎると結果が変わる。計算した期限までは文から分からないので、日付と比べる文の両方があれば使わない
const NOW = String.raw`(?:Date\.now\(\)|new Date\(\)|\bnow(?:Ms)?\b)`;
const COMPARES_NOW = new RegExp(`${NOW}[^;\\n<>=]{0,40}[<>]=?|[<>]=?[^;\\n<>]{0,40}${NOW}`);
const HAS_DATE = /\b20[23]\d[-/][01]?\d[-/][0-3]?\d|\b(?:Date\.UTC|new Date)\(\s*20\d\d|\b1[6-9]\d{8}(?:\d{3})?\b/;
const GAME_DIR = /monster-hero|\/proc\b|tools\/out|tmpdir\(\)|mkdtemp/;
// フォルダを丸ごと読む行が、道具と資料の置き場所を読まないと言い切れるか。言い切れなければ、その検査は毎回回す
function scansElsewhere(text) {
  for (const line of text.split('\n')) {
    if (!SCAN.test(line) || GAME_DIR.test(line)) continue;
    const args = [...line.matchAll(/(?:readdir|readdirSync|opendir|opendirSync|glob|globSync|scandir|listdir)\s*\(\s*(?:path\.join\(\s*)?([A-Za-z_$][\w$]*)?/g)].map(m => m[1]);
    if (!args.length) return line.trim();
    for (const name of args) {
      const n = name && name.replace(/\$/g, '\\$');
      // 関数の引数なら、呼ぶ所しだいで何でも読める
      if (!name || new RegExp(`\\bfunction\\b[^(]*\\([^)]*\\b${n}\\b|\\([^()]*\\b${n}\\b[^()]*\\)\\s*=>|\\b${n}\\s*=>`).test(text)) return line.trim();
      const defs = [...text.matchAll(new RegExp(`(?:const|let|var|,)\\s*${n}\\s*=(?!=)([^;\\n]*)`, 'g'))].map(m => m[1]);
      if (!defs.length || !defs.every(d => GAME_DIR.test(d))) return line.trim();
    }
  }
  return '';
}
// files: 道具のコード(tools/… の一覧)/ read: 中身を読む。名前の出てくる道具は、呼ばれるかどうかを調べず「読む」とみなす(site-revision.js の buildTools と同じ広めの見方)
function toolIndex(files, read) {
  const byName = new Map(), texts = new Map(), links = new Map(), oddity = new Map();
  for (const f of files) for (const key of new Set([path.posix.basename(f), path.posix.basename(f).replace(CODE, '')])) byName.set(key, [...(byName.get(key) || []), f]);
  const text = f => { if (!texts.has(f)) texts.set(f, read(f).replace(/^\s*(?:\/\/|\*|#).*$/gm, '')); return texts.get(f); };
  const next = f => {
    if (links.has(f)) return links.get(f);
    const out = new Set(), t = text(f);
    // 拡張子の無い名前は、読み込みの行か、フォルダつきの時だけ道具の名前とみなす。名前を変数で渡して読み込む道具は、全部の行で見る
    const loose = f.endsWith('.py') || /\b(?:require|import)\(\s*(?=[^)'"`\s])[^)'"`]*\)/.test(t);
    for (const line of t.split('\n')) {
      const loads = loose || /\b(?:require|import)\b/.test(line);
      for (const m of line.matchAll(/(^|[^\w.-])([\w.-]+)(?=['"`])/g)) if (byName.has(m[2]) && (CODE.test(m[2]) || loads || m[1] === '/')) for (const g of byName.get(m[2])) out.add(g);
    }
    links.set(f, out);
    return out;
  };
  const oddOf = f => {
    if (!oddity.has(f)) {
      const t = text(f), scan = scansElsewhere(t);
      oddity.set(f, { git: GIT.test(t), scan: scan || t.split('\n').some(l => SHELL.test(l) && !GAME_DIR.test(l)), clock: COMPARES_NOW.test(t) && HAS_DATE.test(t), built: t.split('\n').some(l => BUILT_NAME.test(l) && !GAME_DIR.test(l)), docs: /['"`/]docs\b/.test(t) });
    }
    return oddity.get(f);
  };
  // 検査1本: 読む道具の一覧と、言い切れない理由
  const reads = command => {
    const start = `tools/${baseOf(command)}`;
    if (!files.includes(start) || !start.endsWith('.js')) return { files: new Set([start]), unsure: 'js の検査ではない', docs: true };
    const seen = new Set(), todo = [start];
    let unsure = '', docs = false;
    while (todo.length) {
      const f = todo.pop();
      if (seen.has(f)) continue;
      seen.add(f);
      const o = oddOf(f);
      if (!unsure && (o.git || o.scan || o.clock || o.built)) unsure = `${f} が${o.git ? ' git の記録を読む' : o.scan ? 'フォルダを丸ごと読む' : o.clock ? '今の時刻と日付を比べる' : '名前を組み立てて読む'}`;
      docs = docs || o.docs;
      todo.push(...next(f));
    }
    return { files: seen, unsure, docs };
  };
  return Object.assign(reads, { text });
}

// ---- 決める(計算だけ) ----
// now / prev.made … { pr, run, main, base, head, tree, startedAt } / changed … [{ status, file }] 前の回との差(分からなければ null)
// closed … 直したら全部回す道具 / readsOf … 検査1本が読む道具 / fixed … 必ず回す検査 / sources … 催しの日時を探す文
const no = why => ({ use: false, why });
const DOC = /^docs\/(?!sql\/).*\.(?:md|txt|png|jpe?g|webp)$/;
const CLOSED = /^tools\/(?:run-checks|wide-checks|site-|ci\/|harness\.js$)/;
function decide({ now, prev, changed, closed = new Set(), readsOf, fixed = new Set(), planned, sources, at = Date.now() }) {
  const made = prev && prev.made;
  if (!made) return no('同じ PR の前の回の記録が無い');
  if (!now || !now.pr || made.pr !== now.pr || !made.run || made.run === now.run) return no('同じ PR の前の回ではない');
  if (prev.complete !== true || !Array.isArray(prev.results)) return no('前の回が最後まで回っていない');
  if (prev.reused || made.full !== true) return no('前の回も、その前の結果を使っていた(続けて使わない)');
  for (const [k, name] of [['main', '比べる元の main'], ['base', '比べる元の版']]) if (!now[k] || made[k] !== now[k]) return no(`${name}が前の回と違う`);
  if (!changed) return no('前の回との差が分からない');
  if (!changed.length) return no('前の回から何も変わっていない');
  for (const { status, file } of changed) {
    if (!['A', 'M'].includes(status)) return no(`消した・名前を変えた物がある: ${file}`);
    if (CLOSED.test(file) || closed.has(file)) return no(`検査を選ぶ・分ける・組み立てる道具を直した: ${file}`);
    if (!DOC.test(file) && !/^tools\/(?!art-sources\/).*\.js$/.test(file)) return no(`検査の道具(js)と資料のほかを直した: ${file}`);
  }
  const from = Number(made.startedAt);
  if (!Number.isFinite(from) || !(from > 0) || from > at) return no('前の回の始まった時刻が分からない');
  if (!nightlyFresh(made.nightly, at)) return no('夜の全検査が前の晩に回っていない');
  const until = at + MARGIN, edge = boundaryBetween(from, until, sources);
  if (edge) return no(`前の回からこの回の終わりまでに境目がある: ${edge}`);

  const before = new Map(prev.results.map(r => [r.command, r])), tools = changed.map(c => c.file).filter(f => f.startsWith('tools/')), docs = changed.some(c => c.file.startsWith('docs/'));
  // 検査と道具の中に書いた日時が、この間にある検査も使わない
  const edges = new Map(), dated = f => { if (!edges.has(f)) edges.set(f, !!(readsOf.text && boundaryBetween(from, until, [readsOf.text(f)]))); return edges.get(f); };
  const commands = planned.filter(c => {
    const r = before.get(c);
    if (!r || r.status !== 'OK' || r.reused || r.retriedAlone || r.firstTry || r.knownFail || (r.notices || []).length || !(r.sec >= MIN_SEC)) return false;
    if (fixed.has(c) || fixed.has(baseOf(c)) || NEVER.has(baseOf(c)) || PROTECT_RE.test(c)) return false;
    const reads = readsOf(c);
    return !reads.unsure && !(docs && reads.docs) && !tools.some(f => reads.files.has(f)) && ![...reads.files].some(dated);
  });
  if (!commands.length) return no('前の結果を使える重い検査が無い');
  return { use: true, from: { run: made.run, head: made.head, until, commands }, sec: commands.reduce((a, c) => a + before.get(c).sec, 0) };
}

// ---- GitHub の台で材料を読む ----
const git = (...a) => {
  const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 120000 });
  if (r.status !== 0) throw Error(`git ${a[0]}: ${String(r.stderr || r.error || '').trim().slice(0, 200)}`);
  return r.stdout.trim();
};
// この回の材料の記録。PR の仮のマージコミット(1つ目の親 = main・2つ目の親 = PR の先端)でなければ null
function madeNow(env = process.env, run = git, at = Date.now()) {
  try {
    const pr = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).pull_request;
    const [, main, head, more] = run('rev-list', '-1', '--parents', 'HEAD').split(' ');
    if (!env.GITHUB_RUN_ID || !head || more || head !== pr.head.sha) return null;
    return { pr: pr.number, run: String(env.GITHUB_RUN_ID), main, base: pr.base.sha, head, tree: run('rev-parse', 'HEAD^{tree}'), startedAt: at };
  } catch { return null; }
}
// 前の回の木を作り直し、記録と同じ時だけ、今の木との差を出す
function changedSince(made, now, run = git) {
  try {
    run('merge-base', '--is-ancestor', made.head, now.head);
    const tree = run('merge-tree', '--write-tree', made.main, made.head).split('\n')[0];
    if (tree !== made.tree) return null;
    const list = run('-c', 'core.quotePath=false', 'diff-tree', '-r', '--no-renames', '--raw', '-z', tree, now.tree).split('\0').filter(Boolean);
    const out = [];
    for (let i = 0; i < list.length; i += 2) {
      const [mode, next, , , status] = list[i].slice(1).split(' ');
      out.push({ status: status === 'M' && mode !== next ? 'T' : status, file: list[i + 1] });
    }
    return out;
  } catch { return null; }
}
// 同じ PR の、いちばん新しい回。記録の無い回は使わない。読めない結果が1つでもあれば(取り寄せの失敗の印も)、どれも使わない
function previousOf(pr, dirs) {
  const docs = [];
  for (const dir of dirs) if (dir && fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) { try { docs.push(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))); } catch { return null; } }
  return docs.filter(d => d && d.made && d.made.pr === pr).sort((a, b) => Date.parse(b.at) - Date.parse(a.at))[0] || null;
}
function sourcesOfDates() {
  const out = [];
  const read = dir => { for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) { const f = `${dir}/${e.name}`; if (e.isDirectory()) read(f); else if (/\.(?:jsx?|json)$/.test(e.name)) out.push(fs.readFileSync(path.join(ROOT, f), 'utf8')); } };
  read('monster-hero/data'); read('monster-hero/src/parts');
  return out;
}
// 検査を起こす時に、どの検査にも必ず入る道具(run-checks.js の checkEnv が付ける --require と、その先)。検査の文には名前が出てこない。
// 書いてある名前をたどった物と、本当に起こして読み込まれた物の両方を数える。確かめられなければ止まり、全部回す
function startupTools(readsOf, env = require('../run-checks').checkEnv({})) {
  const rel = f => path.relative(ROOT, path.resolve(ROOT, f)).split(path.sep).join('/'), options = env.NODE_OPTIONS || '';
  const heads = [...options.matchAll(/(?:--(?:require|import|loader|experimental-loader)|-r)(?:=|\s+)("(?:[^"\\]|\\.)*"|\S+)/g)].map(m => rel(m[1][0] === '"' ? JSON.parse(m[1]) : m[1]));
  const r = spawnSync(process.execPath, ['-e', 'process.stdout.write("\\n読み込んだ物:" + JSON.stringify(Object.keys(require.cache)))'], { cwd: ROOT, encoding: 'utf8', timeout: 60000, env: { ...process.env, ...env } });
  const loaded = r.status === 0 && /\n読み込んだ物:(.*)$/.exec(r.stdout);
  if (!heads.length || !loaded) throw Error('検査を起こす時に入る道具を確かめられない');
  const all = [...heads, ...JSON.parse(loaded[1]).map(rel)].filter(f => f.startsWith('tools/') && !f.startsWith('tools/node_modules/'));
  return new Set(all.flatMap(f => [f, ...readsOf(f.slice('tools/'.length)).files]));
}
// 直したら全部回す道具: 配る物を作る・検査を選ぶ・まとめる・どの検査にも入る
function closedTools(readsOf) {
  const { libChains } = require('../run-checks-deps');
  const chain = [...libChains(['run-checks.js', 'wide-checks-merge.js', 'wide-checks-history.js']).values()].flatMap(s => [...s]).map(f => path.relative(ROOT, f).split(path.sep).join('/'));
  // 配る物を作る道具は、site-revision.js の buildTools() だと名前の出る検査まで数えて600本を超えるので、検査と同じたどり方で数える(実際に読む道具と照らした: docs/progress/check-speed-1231/reuse-design.md)
  return new Set([...BUILDERS.flatMap(c => [...readsOf(c).files]), ...chain, ...startupTools(readsOf)]);
}
const toolFiles = () => git('ls-files', '--', 'tools', ':!tools/art-sources').split('\n').filter(f => CODE.test(f));
const repoIndex = () => toolIndex(toolFiles(), f => fs.readFileSync(path.join(ROOT, f), 'utf8'));
// planned: 小分けにした後の、この PR で選んだ全部の検査 / 返す物: { made, reused(使える検査の全部), why }
function forShards(planned, { fixed, newSongs = false, env = process.env, log = s => console.log(s) } = {}) {
  const made = madeNow(env);
  if (!made) return { made: null };
  const skip = why => { log(`前の回の結果は使わない(全部回す): ${why}`); return { made, why }; };
  try {
    if (newSongs) return skip('新曲の PR');
    const prev = previousOf(made.pr, [env.MH_CHECK_TIMES_DIR, env.MH_PREVIOUS_DIR]);
    const changed = prev && changedSince(prev.made, made);
    const readsOf = repoIndex(), closed = closedTools(readsOf);
    const r = decide({ now: made, prev, changed, closed, fixed, planned, readsOf, sources: sourcesOfDates() });
    if (!r.use) return skip(r.why);
    log(`前の回 ${r.from.run} の結果を使える検査 ${r.from.commands.length} 本(前は合わせて ${Math.round(r.sec / 60)} 分)。自分の分から抜いて、残りは全部回す`);
    return { made, reused: r.from };
  } catch (e) { return skip(`確かめられない(${String(e.message).split('\n')[0]})`); }
}
module.exports = { decide, forShards, boundaryBetween, nightlyFresh, toolIndex, scansElsewhere, madeNow, changedSince, previousOf, MIN_SEC, NEVER, BUILDERS, CODE, startupTools, closedTools, repoIndex };

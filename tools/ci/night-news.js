// 夜の全検査で「前の夜から新しく落ちた物」だけを朝に出す(2026-12-22 社長「知らせる形を作ってから移す」)。読むだけで、合否は変えない。
//   node tools/ctx.js nightly --new            … いちばん新しい夜と、その前の夜を比べる
//   node tools/ci/night-news.js --all          … 続いて落ちている物も全部並べる
//   node tools/ci/night-news.js <新しい結果.json> <前の結果.json> … 手元の結果どうしを比べる
// 新しく落ちた物・前から落ちているが落ち方が変わった物・直った物・回っていない物を分ける。
// 「ここ5夜」には、その検査が前の夜にも落ちていたかを出す(行ったり来たりする揺れと、新しい不具合を見分けるため)。
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { sameAsNightly } = require('../wide-checks-merge');
const REPO = 'aknkakykhk-maker/monhero';
const BACK = 5;
const bad = r => !!r && ['NG', 'TIMEOUT', 'MISSING'].includes(r.status);
// 小分けにした検査(--part)は、前の夜が分ける前なら元の検査と比べる
const find = (map, command) => map.get(command) || map.get(command.replace(/ --part .*/, ''));
const table = night => new Map(night.results.map(r => [r.command, r]));

// nights: 新しい順の夜の結果
function news(nights) {
  const [now, before, ...older] = nights, prev = table(before), cur = table(now);
  const out = { fresh: [], changed: [], same: [], fixed: [], lost: [] };
  for (const r of now.results) {
    if (!bad(r)) continue;
    const p = find(prev, r.command);
    const seen = [before, ...older].map(n => { const x = find(table(n), r.command); return x ? (bad(x) ? '×' : '○') : '−'; }).join('');
    const row = { command: r.command, status: r.status, seen, lines: (r.failLines || []).slice(0, 2) };
    if (!bad(p)) out.fresh.push(row);
    else if (sameAsNightly(r, p) || r.status === 'MISSING') out.same.push(row);
    else out.changed.push(row);
  }
  for (const p of before.results) {
    const parts = now.results.filter(r => r.command === p.command || r.command.startsWith(p.command + ' --part '));
    if (!parts.length) out.lost.push(p.command);
    else if (bad(p) && !parts.some(bad)) out.fixed.push(p.command);
  }
  return out;
}
function render(n, nights, all) {
  const at = x => new Date(Date.parse(x.at) + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ');
  const L = [`夜の全検査(${at(nights[0])} に終わった回)を、前の夜(${at(nights[1])})と比べた`];
  // 台が欠けた夜は「落ちていない」と読めてしまうので、必ず先に出す
  if (nights[0].complete === false || nights[0].planned !== nights[0].results.length) L.push('⚠ この夜は全部を回し切っていない。下の一覧に無くても安心できない');
  if (nights[0].onMain !== true) L.push('⚠ main ではない版で回した結果');
  const show = (title, rows) => { if (rows.length) { L.push(`${title} ${rows.length} 本`); for (const r of rows) { L.push(`  ${r.status} ${r.command}(前の夜から順に ${r.seen})`); for (const l of r.lines) L.push('      ' + String(l).trim().slice(0, 160)); } } };
  if (!n.fresh.length) L.push('新しく落ちた検査は無い');
  show('🔴 新しく落ちた', n.fresh);
  show('🟠 前から落ちているが、落ち方が変わった', n.changed);
  if (n.fixed.length) L.push(`🟢 直った ${n.fixed.length} 本: ${n.fixed.join(' / ')}`);
  if (n.lost.length) L.push(`⚪ 前の夜にあって今回は回っていない ${n.lost.length} 本: ${n.lost.slice(0, 12).join(' / ')}${n.lost.length > 12 ? ' ほか' : ''}`);
  if (all) show('続いて落ちている(同じ落ち方)', n.same); else L.push(`続いて落ちている(同じ落ち方) ${n.same.length} 本(並べるなら node tools/ci/night-news.js --all)`);
  if (nights[0].sha && nights[1].sha) L.push(`この間に入った変更: https://github.com/${REPO}/compare/${nights[1].sha.slice(0, 10)}...${nights[0].sha.slice(0, 10)}`);
  return L.join('\n');
}

// 二重に起こさない: 動いている回・12時間以内に終わった回があれば、その理由を返す(取り消した回は数えない)
function tooSoon(run, now) {
  if (!run || run.conclusion === 'cancelled') return '';
  const min = Math.floor((now - Date.parse(run.created_at)) / 60000), when = `${Math.floor(min / 60)}時間${min % 60}分前に始まった回`;
  if (run.status !== 'completed') return `${when}が動いています ${run.html_url || ''}`;
  return min < 12 * 60 ? `${when}が済んでいます ${run.html_url || ''}` : '';
}
// 昨夜の分が無ければ、差を見る前にそれを知らせる(夜の検査に任せた物が、だれにも見られないまま過ぎないように)
const missing = (night, now) => { const h = (now - Date.parse(night.at)) / 3600e3; return h > 20 ? `⚠⚠ 昨夜の夜の検査は終わっていない(いちばん新しい結果は ${Math.floor(h)} 時間前)。下は古い夜どうしの比べ。起こすなら node tools/ctx.js nightly --start` : ''; };

const gh = (p, opts) => execFileSync('gh', ['api', p], { maxBuffer: 1 << 28, timeout: 60000, ...opts });
function load() {
  const list = JSON.parse(gh(`repos/${REPO}/actions/artifacts?name=nightly-checks&per_page=30`)).artifacts
    .filter(a => !a.expired && a.workflow_run?.head_branch === 'main').sort((a, b) => b.created_at.localeCompare(a.created_at));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-night-'));
  try {
    const nights = [];
    for (const a of list) {
      if (nights.length > BACK) break;
      const zip = path.join(tmp, a.id + '.zip');
      fs.writeFileSync(zip, gh(`repos/${REPO}/actions/artifacts/${a.id}/zip`));
      const night = JSON.parse(execFileSync('unzip', ['-p', zip, 'nightly-checks.json'], { maxBuffer: 1 << 28 }));
      // 途中で止まった夜を比べる元にすると、欠けた検査が全部「新しく落ちた」になる。元にするのは回し切った夜だけ
      if (nights.length && (night.complete === false || !night.results?.length)) continue;
      nights.push({ ...night, sha: a.workflow_run.head_sha });
    }
    return nights;
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
function main(argv) {
  const files = argv.filter(a => !a.startsWith('--'));
  const nights = files.length === 2 ? files.map(f => JSON.parse(fs.readFileSync(f, 'utf8'))) : load();
  if (nights.length < 2) { console.log('比べる夜が2回分ありません'); return; }
  if (files.length !== 2) { const m = missing(nights[0], Date.now()); if (m) console.log(m); }
  console.log(render(news(nights), nights, argv.includes('--all')));
}
module.exports = { news, render, main, tooSoon, missing };
if (require.main === module) { try { main(process.argv.slice(2)); } catch (e) { console.error('夜の結果を読めませんでした:', String(e.stderr || e.message).trim().slice(0, 300)); process.exitCode = 1; } }

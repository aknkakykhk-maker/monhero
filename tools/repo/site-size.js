#!/usr/bin/env node
// 公開物(GitHub Pages)の合計の大きさと、1週間で増えた分を1行で出す(2026-12-22 窓口・木曜の報告用)。
//   node tools/repo/site-size.js              … 1週間前と比べる
//   node tools/repo/site-size.js --days 30    … 日数を変える
//   node tools/repo/site-size.js --all        … 増えた所・減った所の一覧も出す
//
// 合計は、いちばん新しい公開の成果物(github-pages)の大きさ。成果物の記録は1日ほどで消えるので、増えた分は、
// いまと前の main のファイルの一覧(GitHub の tree)をフォルダごとに比べて出す
// (どちらも今の「公開しない物」の決まりで数える。生成物は除く。公開から外しただけの減りは、増えた分に出ない)
// 読むだけで何も書かない。gh が使える所で動かす。1MB = 100万バイト
'use strict';
const { execFileSync } = require('child_process');
const { unpublished, generated } = require('../site-proof');
const REPO = 'repos/aknkakykhk-maker/monhero';
const args = process.argv.slice(2);
const at = args.indexOf('--days'), DAYS = at >= 0 ? Number(args[at + 1]) : 7;
if (!(DAYS > 0)) { console.error('NG 日数を数字で指定してください'); process.exit(1); }
const LIMIT = 1000;
const gh = p => JSON.parse(execFileSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 256 << 20 }));
const mb = n => n / 1e6, sign = n => `${n >= 0 ? '+' : '−'}${Math.abs(mb(n)).toFixed(1)}MB`;

const latest = () => { // いちばん新しい公開の成果物
  const l = gh(`${REPO}/actions/artifacts?name=github-pages&per_page=30`).artifacts.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  if (!l.length) throw Error('公開した成果物が見つかりません');
  return l[0].size_in_bytes;
};
const mainAt = until => gh(`${REPO}/commits?sha=main&per_page=1&until=${until.toISOString().slice(0, 19)}Z`)[0].sha;
function files(sha) {
  const top = gh(`${REPO}/git/trees/${sha}`).tree.find(t => t.path === 'monster-hero');
  const t = gh(`${REPO}/git/trees/${top.sha}?recursive=1`);
  if (t.truncated) throw Error('ファイルの一覧が大きすぎて全部は読めませんでした');
  const by = {};
  for (const e of t.tree) {
    if (e.type !== 'blob' || unpublished('monster-hero/' + e.path) || generated('monster-hero/' + e.path)) continue;
    const p = e.path.split('/').slice(0, -1), k = p.slice(0, p[0] === 'images' ? (p[1] === 'assistant' ? 3 : 2) : 1).join('/') || '(直下)';
    by[k] = (by[k] || 0) + e.size;
  }
  return by;
}
try {
  const size = latest();
  const a = files(mainAt(new Date(Date.now() - DAYS * 86400000))), b = files(mainAt(new Date()));
  const sum = o => Object.values(o).reduce((t, n) => t + n, 0);
  const diff = [...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, (b[k] || 0) - (a[k] || 0)]).filter(x => x[1]).sort((x, y) => y[1] - x[1]);
  const up = diff.filter(x => x[1] >= 1e5).slice(0, 3).map(([k, n]) => `${k} ${sign(n)}`).join('・');
  const room = LIMIT - mb(size);
  console.log(`公開物 ${mb(size).toFixed(0)}MB(${DAYS}日前より ${sign(sum(b) - sum(a))}・上限1GBまで ${room >= 0 ? `あと ${room.toFixed(0)}MB` : `${(-room).toFixed(0)}MB 超過`})増えた所: ${up || 'なし'}`);
  if (args.includes('--all')) for (const [k, n] of diff) console.log(`  ${sign(n)}\t${k}`);
} catch (e) { console.error('NG', e.message.split('\n')[0]); process.exit(1); }

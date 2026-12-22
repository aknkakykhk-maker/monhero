// PR の検査で「止めずに通した物」(元から・不安定・知らせ)のうち、24時間に3回以上出た物を1行で出す(2026-12-23)。
//   node tools/ci/passed-reds.js    … node tools/ctx.js brief / nightly にも出る
// 数えるのは CI のまとめ(wide-checks-merge.js の repeat)。ここは、いちばん新しい PR の結果を1つ読むだけ。
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const REPO = 'repos/aknkakykhk-maker/monhero';

function text(repeat) {
  if (!Array.isArray(repeat) || !repeat.length) return '';
  return `  ⚠ 止めずに通した物が24時間に3回以上(持ち主の部で直す): ${repeat.slice(0, 8).map(x => `${x.command}(${x.why}・${x.count}回)`).join(' / ')}${repeat.length > 8 ? ` ほか${repeat.length - 8}本` : ''}`;
}
function line(api) {
  const list = ((api(`${REPO}/actions/artifacts?name=wide-checks&per_page=5`) || {}).artifacts || []).filter(a => !a.expired);
  if (!list.length) return '';
  const a = list.sort((x, y) => y.created_at.localeCompare(x.created_at))[0];
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'passed-reds-'));
  try {
    const zip = spawnSync('gh', ['api', `${REPO}/actions/artifacts/${a.id}/zip`], { maxBuffer: 1 << 26, timeout: 20000 });
    if (zip.status !== 0) return '';
    fs.writeFileSync(path.join(dir, 'a.zip'), zip.stdout);
    const j = spawnSync('unzip', ['-p', path.join(dir, 'a.zip'), 'wide-checks.json'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    return j.status === 0 ? text(JSON.parse(j.stdout).repeat) : '';
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
module.exports = { line, text };
if (require.main === module) {
  const api = p => { const r = spawnSync('gh', ['api', p], { encoding: 'utf8', timeout: 20000 }); return r.status === 0 ? JSON.parse(r.stdout) : null; };
  console.log(line(api) || '止めずに通した物で、24時間に3回以上の物は無い');
}

// 本番が main に追い付いているかを、版の時刻だけで素早く見る(2026-12-22 本番が約1時間半止まっていたのに、CI は緑だった)。
//   node tools/ctx.js live        … 1行で出す。main のゲームの変更から30分以上たっても本番が古ければ終了コード1
//   (朝の node tools/ctx.js brief にも同じ1行が出る)
// 中身と印まで全部照らすのは tools/repo/deployed-check.js。ここは組み立てをしないので数秒で終わる。
'use strict';
const { execFileSync } = require('child_process');
const LIVE = 'https://aknkakykhk-maker.github.io/monhero/monster-hero/version.json';
const LIMIT_MIN = 30;

// want: main のあるべき版 / changed: その変更が main に入った時刻(秒) / live: 本番の版
function judge({ want, changed, live, now }) {
  const min = Math.max(0, Math.floor((now - changed * 1000) / 60000));
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(live || '')) return { state: 'unknown', text: '本番の版: 読めない(ネットか公開の状態を確かめる)' };
  if (live === want) return { state: 'ok', text: `本番の版: main と同じ(${live})` };
  if (live > want) return { state: 'unknown', text: `本番の版: 本番 ${live} が、手元の main ${want} より新しい(git fetch origin main をしてからもう一度)` };
  if (min < LIMIT_MIN) return { state: 'wait', text: `本番の版: ${live}(main の ${want} を公開中のはず・入ってから${min}分)` };
  return { state: 'late', text: `⚠ 本番が古いまま: 本番 ${live} / main ${want}(入ってから${min}分)。deploy の中の「Deploy to GitHub Pages」が動いたかを見て、窓口へ` };
}
async function check({ fetchMain = false } = {}) {
  if (fetchMain) execFileSync('git', ['fetch', '-q', 'origin', 'main'], { cwd: __dirname, timeout: 60000, stdio: 'pipe' });
  const clock = require('../site-time');
  const changed = clock.at('origin/main');
  let live = '';
  try { const r = await fetch(`${LIVE}?_=${Date.now()}`, { cache: 'no-store', signal: AbortSignal.timeout(15000) }); if (r.ok) live = (await r.json()).build; } catch { /* 下で「読めない」と出す */ }
  return judge({ want: clock.asJst(changed), changed, live, now: Date.now() });
}
module.exports = { judge, check };
if (require.main === module) check({ fetchMain: true }).then(r => { console.log(r.text); process.exitCode = r.state === 'late' || r.state === 'unknown' ? 1 : 0; }, e => { console.error('確かめられませんでした:', e.message); process.exitCode = 1; });

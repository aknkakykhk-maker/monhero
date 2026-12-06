// each-page.js(大きさ・場面ごとの回を同時に進める部品)の見張り(2026-12-06 開発部・ブラウザ検査の見直し)。ブラウザは使わない。
//
//   node tools/browser/each-page-check.js
//
// 部品が崩れると、40本あまりのブラウザ検査の出力の順が変わったり、落ちた回を見逃したりする。次を確かめる。
//   ① 出力は元の順のまま(後ろの回が先に終わっても、前の回の行のあとに出る)
//   ② 同時に進める(MH_CHECK_PAGES=3)と、待ちが重なって速く終わる。1 なら1つずつ
//   ③ どれかの回が例外で止まったら、新しい回を始めず、例外を投げ直す(検査が失敗で終わる)
//   ④ 回の引数と番号が正しく渡る
//   ⑤ 途中で process.exit しても、貯めた行を捨てない
const { spawnSync } = require('child_process');
const path = require('path');

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail && !ok ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const run = (body, pages) => {
  const src = `const { eachPage } = require(${JSON.stringify(path.join(__dirname, 'each-page.js'))});
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    (async () => { ${body} })().catch((e) => { console.log('外へ出た例外: ' + e.message); process.exit(1); });`;
  const r = spawnSync(process.execPath, ['-e', src], { encoding: 'utf8', env: { ...process.env, MH_CHECK_PAGES: String(pages) } });
  return { out: (r.stdout || '').trim().split('\n'), code: r.status };
};

const ORDER = `let run = 0, peak = 0; const t0 = Date.now();
  await eachPage([[300, 'a'], [60, 'b'], [150, 'c'], [20, 'd']], async ([ms, name], i) => { run++; peak = Math.max(peak, run); console.log('始め ' + name + i); await sleep(ms); console.log('終わり ' + name + i); run--; });
  console.log('山 ' + peak); console.log('時間 ' + (Date.now() - t0));`;
const WANT = ['始め a0', '終わり a0', '始め b1', '終わり b1', '始め c2', '終わり c2', '始め d3', '終わり d3'];
const took = {};
for (const pages of [3, 1]) {
  const { out, code } = run(ORDER, pages);
  check(`① 同時${pages}: 出力が元の順のまま`, out.slice(0, 8).join('|') === WANT.join('|') && code === 0, out.join(' / '));
  const peak = Number((out[8] || '').split(' ')[1]), ms = Number((out[9] || '').split(' ')[1]);
  took[pages] = ms;
  if (pages === 3) check('② 同時3: 3つまで重なる', peak === 3, `山 ${peak}・${ms}ms`);
  else check('② 同時1: 1つずつ進み、同時3のほうが速く終わる(箱が重い日でも比べられるよう、決めた秒数ではなく互いに比べる)', peak === 1 && ms >= 520 && took[3] < ms, `山 ${peak}・同時1 ${ms}ms・同時3 ${took[3]}ms`);
  check(`④ 同時${pages}: 回の引数と番号が渡る`, out.includes('始め c2') && out.includes('終わり d3'));
}
{
  const THROW = `try { await eachPage([1, 2, 3, 4, 5, 6, 7], async (n) => { console.log('回 ' + n); await sleep(n === 2 ? 30 : 120); if (n === 2) throw new Error('2で止まる'); }); console.log('投げ直さなかった'); }
    catch (e) { console.log('投げ直し ' + e.message); }`;
  const a = run(THROW, 3);
  check('③ 同時3: 例外を投げ直し、新しい回を始めない(7つのうち始めたのは同時に動いていた分まで)', a.out[a.out.length - 1] === '投げ直し 2で止まる' && !a.out.includes('回 5') && !a.out.includes('投げ直さなかった'), a.out.join(' / '));
  const b = run(THROW, 1);
  check('③ 同時1: 元の for と同じく、2で止まって3は始めない', b.out.join('|') === '回 1|回 2|投げ直し 2で止まる', b.out.join(' / '));
  const c = run(`await eachPage([1, 2], async (n) => { await sleep(n === 1 ? 50 : 10); throw new Error('回' + n); });`, 3);
  check('③ 2つとも止まったら、前の回の例外で失敗に終わる', c.code === 1 && c.out.join('|') === '外へ出た例外: 回1', c.out.join(' / '));
}
{
  const EXIT = `await eachPage([1, 2], async (n) => { console.log('行 ' + n); if (n === 2) { await sleep(20); process.exit(3); } await sleep(500); });`;
  const { out, code } = run(EXIT, 3);
  check('⑤ 途中で process.exit しても、後ろの回の貯めた行が出る', code === 3 && out.includes('行 1') && out.includes('行 2'), `${code} ${out.join(' / ')}`);
}
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);

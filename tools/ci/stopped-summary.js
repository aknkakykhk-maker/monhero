// 検査から本番の Supabase へ出ようとして止めた通信の数を、CI の記録に短く出す(tools/ci/no-production.js の MH_PRODUCTION_LOG)。合否は変えない。
//   node tools/ci/stopped-summary.js <記録のファイル>
'use strict';
const fs = require('fs');
const file = process.argv[2];
const rows = file && fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const count = key => Object.entries(rows.reduce((a, r) => { a[r[key]] = (a[r[key]] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
console.log(`本番の Supabase へ出る前に止めた通信: ${rows.length} 件 / 出ようとした検査 ${count('command').length} 本`);
for (const [name, n] of count('command')) console.log(`  検査 ${n} ${name}`);
for (const [name, n] of count('what').slice(0, 12)) console.log(`  宛先 ${n} ${name}`);

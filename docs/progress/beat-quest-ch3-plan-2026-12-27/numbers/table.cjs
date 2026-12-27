'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
function table(name, header, rows) {
  const head = header.split(' ');
  for (const row of rows) {
    assert.equal(row.length, head.length, name);
    assert(row.every(x => typeof x === 'number' ? Number.isFinite(x) : typeof x === 'string' && !/[,\r\n"]/.test(x)));
  }
  const csv = [head, ...rows].map(row => row.join(',')).join('\n') + '\n';
  const file = path.join(__dirname, name + '.csv');
  if (process.argv[2] === '--write') fs.writeFileSync(file, csv);
  else assert(csv === fs.readFileSync(file, 'utf8'), name + ' の再計算結果が異なる');
  console.log(name, rows.length, '件');
}
module.exports = table;

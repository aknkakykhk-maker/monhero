// 新しい絵が、今出ている絵より重くないか: node <ここ>/size-check.js [--list]
const fs = require('fs'), path = require('path'), { foes } = require('../load.js'), G = path.resolve(__dirname, '../../../../monster-hero') + '/', con = {}, mon = {};
for (const f of fs.readdirSync(G + 'data/images')) for (const m of fs.readFileSync(G + 'data/images/' + f, 'utf8').matchAll(/const (\w+) = ['"](images\/[^'"?]+)/g)) con[m[1]] = m[2];
for (const m of fs.readFileSync(G + 'data/ally-monsters.js', 'utf8').matchAll(/id:\s*'(\w+)'[^\n]*?name:\s*"([^"]+)"[^\n]*?imgUrl:\s*(\w+)/g)) mon[m[1]] = con[m[3]];
for (const m of fs.readFileSync(G + 'src/parts/39-beat-quest-turn.jsx', 'utf8').matchAll(/id: '(\w+)', name: '([^']+)', imgUrl: [^\n]*?'(images\/[^']+)'/g)) mon[m[1]] = m[3];
const limit = (n) => fs.statSync(G + mon[foes[n].look || foes[n].sp]).size; module.exports = limit;
if (require.main === module) { const N = fs.readdirSync(__dirname + '/art').map((f) => parseInt(f)); const bad = N.filter((n) => fs.statSync(`${__dirname}/art/${n}.webp`).size > limit(n)); const sum = (f) => Math.round(N.reduce((a, n) => a + f(n), 0) / 1024); console.log(`${N.length}枚 今 ${sum(limit)}KB → 新 ${sum((n) => fs.statSync(`${__dirname}/art/${n}.webp`).size)}KB / 今より重い: ${bad.join(' ') || 'なし'}`); process.exitCode = bad.length ? 1 : 0; }

// 新しい絵が、今出ている絵より重くないか: node <ここ>/size-check.js [--list]
const fs = require('fs'), path = require('path'), { foes } = require('../load.js'), G = path.resolve(__dirname, '../../../../monster-hero') + '/', con = {}, mon = {};
for (const f of fs.readdirSync(G + 'data/images')) for (const m of fs.readFileSync(G + 'data/images/' + f, 'utf8').matchAll(/const (\w+) = ['"](images\/[^'"?]+)/g)) con[m[1]] = m[2];
for (const m of fs.readFileSync(G + 'data/ally-monsters.js', 'utf8').matchAll(/id:\s*'(\w+)'[^\n]*?name:\s*"([^"]+)"[^\n]*?imgUrl:\s*(\w+)/g)) mon[m[1]] = con[m[3]];
for (const m of fs.readFileSync(G + 'src/parts/39-beat-quest-turn.jsx', 'utf8').matchAll(/id: '(\w+)', name: '([^']+)', imgUrl: [^\n]*?'(images\/[^']+)'/g)) mon[m[1]] = m[3];
// 57・92話は今の仮の絵(イブリース)が特別に軽いので、元にした絵の重さを上限にする
const SRC = { 57: 'images/monsters/c010.png', 92: 'images/monsters/phoenix.png' }, now = (n) => fs.statSync(G + mon[foes[n].look || foes[n].sp]).size, limit = (n) => SRC[n] ? fs.statSync(G + SRC[n]).size : now(n); module.exports = limit;
if (require.main === module) { const N = fs.readdirSync(__dirname + '/art').map((f) => parseInt(f)); const bad = N.filter((n) => fs.statSync(`${__dirname}/art/${n}.webp`).size > limit(n)); const sum = (f) => Math.round(N.reduce((a, n) => a + f(n), 0) / 1024); console.log(`${N.length}枚 今 ${sum(now)}KB → 新 ${sum((n) => fs.statSync(`${__dirname}/art/${n}.webp`).size)}KB / 今より重い: ${bad.join(' ') || 'なし'}`); process.exitCode = bad.length ? 1 : 0; }

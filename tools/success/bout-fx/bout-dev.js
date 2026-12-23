// 手元の部品(56-monsuc-boutfx-* から 56-monsuc-boutperf.jsx まで)だけをその場で差しかえる(--dev)。全体の作り直し(約1分)を待たない。edit = 差しかえる前に文を直す関数(測る時だけの細工)
'use strict'; const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../..');
module.exports = async (pg, edit = (s) => s) => {
  const D = path.join(ROOT, 'monster-hero/src/parts'), PS = JSON.parse(fs.readFileSync(path.join(D, 'parts.json'), 'utf8')).parts.map((x) => x.file), my = PS.slice(PS.findIndex((f) => /^56-monsuc-boutfx-/.test(f)), PS.indexOf('56-monsuc-boutperf.jsx') + 1), nx = PS[PS.indexOf(my[my.length - 1]) + 1], first = (f) => /^(?:const|let|function) [A-Za-z_$][\w$]*/m.exec(fs.readFileSync(path.join(D, f), 'utf8'))[0], babel = require(path.join(ROOT, 'tools/node_modules/@babel/core'));
  let src = fs.readFileSync(path.join(ROOT, 'monster-hero/game-system.compiled.js'), 'utf8'); const a = src.indexOf(`\n${first(my[0])}`), b = src.indexOf(`\n${first(nx)}`, a); if (a < 0 || b < 0) throw new Error('差しかえる所が見つからない');
  const js = babel.transformSync(edit(my.map((f) => fs.readFileSync(path.join(D, f), 'utf8')).join('\n')), { presets: [require.resolve(path.join(ROOT, 'tools/node_modules/@babel/preset-react'))], configFile: false, babelrc: false, compact: false }).code; src = src.slice(0, a + 1) + js + src.slice(b);
  await pg.route(/game-system\.compiled\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: src }));
};

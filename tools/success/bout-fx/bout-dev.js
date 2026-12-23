// 手元の部品(56-monsuc-bout-se.jsx と、56-monsuc-boutview.jsx から 56-monsuc-boutperf.jsx まで)だけをその場で差しかえる(--dev)。全体の作り直し(約2分)を待たない。edit = 差しかえる前に文を直す関数(測る時だけの細工)
'use strict'; const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../../..');
module.exports = async (pg, edit = (s) => s) => {
  const D = path.join(ROOT, 'monster-hero/src/parts'), PS = JSON.parse(fs.readFileSync(path.join(D, 'parts.json'), 'utf8')).parts.map((x) => x.file), read = (f) => fs.readFileSync(path.join(D, f), 'utf8'), first = (f) => /^(?:const|let|function) [A-Za-z_$][\w$]*/m.exec(read(f))[0], babel = require(path.join(ROOT, 'tools/node_modules/@babel/core'));
  let src = fs.readFileSync(path.join(ROOT, 'monster-hero/game-system.compiled.js'), 'utf8');
  for (const [from, to] of [['56-monsuc-bout-se.jsx', '56-monsuc-bout-se.jsx'], ['56-monsuc-boutview.jsx', '56-monsuc-boutperf.jsx']]) {
    const i = PS.indexOf(from), j = PS.indexOf(to), my = PS.slice(i, j + 1), a = src.indexOf(`\n${first(from)}`), b = src.indexOf(`\n${first(PS[j + 1])}`, a); if (i < 0 || a < 0 || b < 0) throw new Error(`差しかえる所が見つからない: ${from}`);
    const js = babel.transformSync(edit(my.map(read).join('\n')), { presets: [require.resolve(path.join(ROOT, 'tools/node_modules/@babel/preset-react'))], configFile: false, babelrc: false, compact: false }).code; src = src.slice(0, a + 1) + js + src.slice(b);
  }
  await pg.route(/game-system\.compiled\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: src }));
};

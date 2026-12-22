// マスモンの登録の窓: 「登録する」は、窓を開くごとに1回だけ効くことを確かめる(本物の部品をそのまま動かす・2026-12-22)
const fs = require('fs'), path = require('path'), babel = require(path.join(__dirname, '../node_modules/@babel/core'));
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/68-screen-run-result.jsx'), 'utf8'), from = src.indexOf('function MasuRegisterModal('), rest = src.slice(from), code = rest.slice(0, rest.indexOf('\n}\n') + 3);
let ng = 0; const ck = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok ? '' : ` — ${more}`}`); if (!ok) ng += 1; };
ck('登録の窓の部品を取り出せた', from >= 0 && code.length > 200);
const js = babel.transformSync(code, { presets: [path.join(__dirname, '../node_modules/@babel/preset-react')], configFile: false, babelrc: false }).code;
const open = () => { // useRef・useState だけを持つ小さな代わりで、1回ぶんの描画を作る
  const calls = { made: 0, closed: 0 }, React = { createElement: (type, props, ...kids) => ({ type, props: props || {}, kids: kids.flat(9) }), Fragment: 'f' };
  const scope = { React, useRef: (v) => ({ current: v }), useState: (v) => [v, () => {}], homeRefreshOn: () => false, jaWrap: (v) => v, ALL_PLAYER_MONSTERS: {}, RefreshDiscRite: 'x', bondLevelInfo: () => ({ level: 1 }) };
  const Modal = new Function(...Object.keys(scope), `${js};return MasuRegisterModal;`)(...Object.values(scope));
  const tree = Modal({ mainHero: { name: 'モッチー' }, masuNameInput: 'モッチー', registerMasuMon: () => { calls.made += 1; return { baseId: 'Mocchi' }; }, setMasuNameInput: () => {}, setShowMasuRegisterModal: () => { calls.closed += 1; } });
  const all = []; const walk = (n) => { if (n && n.props) { all.push(n); n.kids.forEach(walk); } }; walk(tree);
  return { calls, go: all.find((n) => n.type === 'button' && n.kids.includes('登録する')) };
};
const a = open(); ck('「登録する」のボタンがある', !!a.go);
if (a.go) { a.go.props.onClick(); ck('押すと1体登録して閉じる', a.calls.made === 1 && a.calls.closed === 1, JSON.stringify(a.calls)); a.go.props.onClick(); a.go.props.onClick(); ck('続けて押しても1体のまま', a.calls.made === 1, `${a.calls.made}体`); const b = open(); b.go.props.onClick(); ck('窓を開き直せば、また登録できる', b.calls.made === 1); }
process.exit(ng ? 1 : 0);

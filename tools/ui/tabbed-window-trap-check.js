#!/usr/bin/env node
// 下のタブのある画面の「箱」(.mh-screen-shell)の中に、手書きの窓(fixed inset-0)が置かれていないかを、構文から見る。
//   node tools/ui/tabbed-window-trap-check.js
// 箱は重なり順を閉じこめる(isolation)ので、中の fixed の窓は z-index をいくつにしても下のタブの下になり、窓の下のボタンが押せない
// (2026-12-24 r1223-290 M/B管理の「チケットを使う」)。共通の ModalSheet か、windowOnTop / shellWindow(41-screen-ui.jsx)で箱の外へ出す。
//   見る範囲: 60-app.jsx で HomeRefreshNav を出している gameState の画面 → 箱の中の JSX → そこで使う部品(中の部品も順にたどる)
//   見ない物: 中身が portal / windowOnTop の窓・箱の外に置いた窓・押せない飾り(pointer-events-none)・タブを消してから出す窓(ALLOW)
// 実際に押せるかは tabbed-window-tap-check.js(ブラウザ)が見る。
'use strict';
const fs = require('fs'), path = require('path');
const TOOLS_DIR = path.join(__dirname, '..');
const { readPartsManifest, PARTS_DIR } = require(path.join(TOOLS_DIR, 'harness'));
const parser = require(require.resolve('@babel/parser', { paths: [TOOLS_DIR] }));
const DIR = process.env.PARTS_DIR || PARTS_DIR;

// 箱の中にあってよい窓。「部品名: 理由」。増やす前に、窓を出している間タブが消えるか・ボタンがタブの上にあるかを画面で確かめる
const ALLOW = {
  AssistantBubble: 'メニューの外を押すための透明な幕(押すボタンは無い)',
  RaidJackRewardList: '出している間は下のタブを消す(xmas-event-nav-browser-check.js が見ている)',
  RaidJackRankingList: '出している間は下のタブを消す(同上)',
  CardShareDeckDetail: '下のタブがあるのは自分のプロフィールだけで、そこの札(mode="self")はこの窓を開かない',
  AssistantLifeFriendProfileVisit: 'フレンドの家は body へ出している(箱の中に描くのは ReactDOM が無い時の控えだけ)',
  XmasStoryTab: '話の窓を出している間は下のタブを消す(同上)',
};
// 真ん中に小さく出る確認の窓は、タブまで届かないので見ない(縦390・縦320・横844 で押せる事を確かめた。2026-12-24)
const SMALL = new Set(['ConfirmSheet']);
// カードの画面は、タブが出るのは入口だけで、中の画面・窓ではタブを消す(84-screen-card-battle.jsx の refreshCardTop)
const SKIP_STATES = /^CARD_/;

const comps = new Map(); // 部品名 → { node, file }
const files = readPartsManifest().filter((n) => fs.existsSync(path.join(DIR, n)));
const kids = (n) => { const o = []; for (const k in n) { if (k === 'loc' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue; const v = n[k]; if (Array.isArray(v)) { for (const x of v) if (x && typeof x.type === 'string') o.push(x); } else if (v && typeof v.type === 'string') o.push(v); } return o; };
const asts = new Map();
for (const f of files) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  if (!/<[A-Za-z]/.test(src)) continue;
  let ast; try { ast = parser.parse(src, { sourceType: 'script', plugins: ['jsx'], errorRecovery: true, allowReturnOutsideFunction: true }); } catch (e) { console.log(`NG: ${f} を読めない — ${e.message}`); process.exit(1); }
  asts.set(f, { ast, src });
  for (const s of ast.program.body) {
    if (s.type === 'FunctionDeclaration' && /^[A-Z]/.test(s.id.name)) comps.set(s.id.name, { node: s, file: f });
    if (s.type === 'VariableDeclaration') for (const d of s.declarations) if (d.id.type === 'Identifier' && /^[A-Z]/.test(d.id.name) && d.init) comps.set(d.id.name, { node: d.init, file: f });
  }
}
const nameOf = (el) => (el.openingElement.name.type === 'JSXIdentifier' ? el.openingElement.name.name : '');
const attrText = (el, key, src) => { const a = el.openingElement.attributes.find((x) => x.type === 'JSXAttribute' && x.name.name === key); return a && a.value ? src.slice(a.value.start, a.value.end) : ''; };
const isPortal = (n) => n.type === 'CallExpression' && ((n.callee.type === 'Identifier' && /^(windowOnTop|shellWindow|cardShopPortal)$/.test(n.callee.name)) || (n.callee.type === 'MemberExpression' && n.callee.property.name === 'createPortal'));
const isShell = (el, src) => /SCREEN_SHELL_CLASS|mh-screen-shell/.test(attrText(el, 'className', src));
const hits = new Map(), done = new Set();
// 「const node = (<div …/>); return ReactDOM.createPortal(node, …)」の node(変数に入れてから外へ出す窓)
const portaled = (root) => { const out = new Set(); const f = (n) => { if (isPortal(n) && n.arguments[0] && n.arguments[0].type === 'Identifier') out.add(n.arguments[0].name); kids(n).forEach(f); }; f(root); return out; };
let outside = new Set();
// 自分を箱の外へ出す部品(ModalSheet・CardShopSheet など)。渡した中身も一緒に外へ出るので、子はたどらない
const goesOut = (nm) => { const f = comps.get(nm).node; if (!f.body) return false; const ret = f.body.type === 'BlockStatement' ? f.body.body.filter((x) => x.type === 'ReturnStatement').map((x) => x.argument).pop() : f.body; return !!ret && (isPortal(ret) || (ret.type === 'ConditionalExpression' && isPortal(ret.consequent))); };
// inShell の間に出てくる窓を数え、使っている部品へ進む
const walk = (n, file, src, inShell, owner, trail) => {
  if (isPortal(n)) return;
  if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && outside.has(n.id.name)) return;
  if (n.type === 'JSXElement') {
    const cls = attrText(n, 'className', src), nm = nameOf(n);
    if (inShell && /\bfixed\b/.test(cls) && /\binset-0\b/.test(cls) && !/pointer-events-none/.test(cls)) { const k = `${owner} ${file}:${n.loc.start.line}`; if (!hits.has(k)) hits.set(k, { owner, trail }); return; }
    if (!inShell && isShell(n, src)) inShell = true;
    if (/^[A-Z]/.test(nm) && comps.has(nm)) { visit(nm, inShell, [...trail, nm]); if (goesOut(nm)) return; }
  }
  for (const c of kids(n)) walk(c, file, src, inShell, owner, trail);
};
const visit = (nm, inShell, trail) => { const k = `${nm}|${inShell}`; if (SMALL.has(nm) || done.has(k)) return; done.add(k); const c = comps.get(nm), keep = outside; outside = portaled(c.node); walk(c.node, c.file, asts.get(c.file).src, inShell, nm, trail); outside = keep; };

// 下のタブを出している gameState を 60-app.jsx から読み、その画面を起点にする
const app = asts.get('60-app.jsx');
const navStates = new Set(), blocks = [];
const states = (t) => [...t.matchAll(/gameState\s*===\s*'([A-Z_]+)'/g)].map((m) => m[1]);
const scan = (n) => {
  if (n.type === 'LogicalExpression' && n.operator === '&&') {
    const left = app.src.slice(n.left.start, n.left.end), st = /^\(*gameState\s*===/.test(left) ? states(left) : [];
    if (st.length) { blocks.push({ st, node: n.right }); if (/<HomeRefreshNav\b|onHomeRefreshNavigate=/.test(app.src.slice(n.right.start, n.right.end))) st.filter((s) => !SKIP_STATES.test(s)).forEach((s) => navStates.add(s)); }
  }
  kids(n).forEach(scan);
};
scan(app.ast);
for (const b of blocks) if (b.st.some((s) => navStates.has(s))) walk(b.node, '60-app.jsx', app.src, false, b.st[0], [b.st[0]]);

let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
check('下のタブのある画面を読めている', ['MB_MANAGEMENT', 'TEMPLE', 'BREEDER_MARKET', 'SETTINGS', 'PROFILE'].every((s) => navStates.has(s)), [...navStates].join('・'));
check('箱の中の部品をたどれている(M/B管理の帯とチケットの窓)', done.has('AssistantMasmonRanchSheet|true'), `${[...done].filter((k) => k.endsWith('|true')).length}個`);
const bad = [...hits].filter(([, v]) => !ALLOW[v.owner]);
check('下のタブのある画面の箱の中に、手書きの窓を置いていない(ModalSheet・windowOnTop・shellWindow で箱の外へ出す)', !bad.length, bad.map(([k, v]) => `${k}(${v.trail.join(' → ')})`).join(' / '));
const stale = Object.keys(ALLOW).filter((o) => ![...hits.values()].some((v) => v.owner === o));
check('ALLOW に、もう無い窓が残っていない', !stale.length, stale.join('・'));
process.exit(failed ? 1 : 0);

// 窓(確認・お知らせ・エラー・選ぶ窓・報酬・案内)を src/parts から全部拾い、「古い見た目」かどうかを見分ける部品。
//   2026-12-26 社長「ここもしょぼいまま」(「タイトル画面へ戻りますか？」)。見張りは old-window-check.js。
//   窓とみなす物: 共通の窓の部品(COMMON) / role="dialog"・aria-modal / 画面いっぱいの幕(fixed inset-0)で、中に押す物か字の箱がある物
//   古いとみなす物(どれか1つでも):
//     box … 窓の箱が、紺・灰・紫などのべた塗り(bg-slate-900 など)で、石・木・紙などの見た目の仕組みに乗っていない
//     btn … 窓の中の <button> が、色のべた塗りか細い線だけの角丸
//     native … ブラウザ標準の confirm / alert
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const DIR = process.env.PARTS_DIR || path.join(ROOT, 'monster-hero/src/parts');
const parser = require(require.resolve('@babel/parser', { paths: [path.join(ROOT, 'tools')] }));

const COMMON = new Set(['ModalSheet', 'ModalFrame', 'ConfirmSheet', 'AluSheet', 'AluResult', 'MsxSheet']);
// 押すボタンに、ゲームの見た目が付いている印
const SKINNED_BTN = /(?:^|[\s"'`])(?:mhg-|mh-button|mh-msheet-btn|mh-market-buybtn|mhp-|mhbs-|mhbt-)/;
const FLAT = /(?:^|\s)(?:bg-(?:slate|gray|zinc|red|rose|violet|purple|indigo|fuchsia|pink|blue|sky|cyan|teal|emerald|green|lime|amber|yellow|orange)-\d{2,3}(?:\/\d+)?|bg-gradient-to-\w+|bg-(?:black|white)(?:\/\d+)?|bg-\[#[^\]]+\])/;
const LINE = /(?:^|\s)border(?:-\d)?(?:\s|$)/;
const DEBUG_FILE = /debug|31-debug-ui|23-rpg-debug|14-audio|-css\.jsx$/;

const walk = (node, visit, parents = []) => {
  if (!node || typeof node.type !== 'string') return;
  if (visit(node, parents) === false) return;
  const next = parents.concat(node);
  for (const k of Object.keys(node)) {
    if (k === 'loc' || k === 'leadingComments' || k === 'trailingComments' || k === 'innerComments') continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach((x) => walk(x, visit, next)); else if (v && typeof v === 'object') walk(v, visit, next);
  }
};
const nameOf = (el) => { const n = el.openingElement && el.openingElement.name; return !n ? '' : n.type === 'JSXIdentifier' ? n.name : n.property ? `${n.object.name}.${n.property.name}` : ''; };
const attr = (el, name) => (el.openingElement.attributes || []).find((a) => a.type === 'JSXAttribute' && a.name && a.name.name === name);
const srcOf = (code, a) => (a && a.value ? code.slice(a.value.start, a.value.end) : '');
const textIn = (node) => {
  const out = [];
  walk(node, (n) => {
    if (n.type === 'JSXAttribute' && !/^(title|label|closeLabel|aria-label|message|okLabel|confirmLabel)$/.test(String(n.name.name))) return false;
    if (n.type === 'JSXText') out.push(n.value); else if (n.type === 'StringLiteral' && /[぀-ヿ一-鿿]/.test(n.value)) out.push(n.value);
    else if (n.type === 'TemplateElement' && /[぀-ヿ一-鿿]/.test(n.value.raw)) out.push(n.value.raw);
    return undefined;
  });
  return out.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' / ');
};
const ownerOf = (parents) => {
  for (let i = parents.length - 1; i >= 0; i -= 1) {
    const p = parents[i];
    if (p.type === 'VariableDeclarator' && p.id && p.id.name && /^[A-Z]/.test(p.id.name)) return p.id.name;
    if (p.type === 'FunctionDeclaration' && p.id && /^[A-Z]/.test(p.id.name)) return p.id.name;
  }
  return '';
};

// 窓を出している条件の式(開き方を知るため。外側の if (…) return も見る)
const gateOf = (code, parents, node) => {
  const out = [];
  for (let i = parents.length - 1; i >= 0; i -= 1) {
    const p = parents[i], child = parents[i + 1] || node;
    if (p.type === 'LogicalExpression' && p.right === child) out.push(code.slice(p.left.start, p.left.end));
    else if (p.type === 'ConditionalExpression' && p.test !== child) out.push(`${p.alternate === child ? '!' : ''}(${code.slice(p.test.start, p.test.end)})`);
    else if (p.type === 'IfStatement' && p.test !== child) out.push(`${p.alternate === child ? '!' : ''}if(${code.slice(p.test.start, p.test.end)})`);
    if (/Function/.test(p.type) && parents[i - 1] && parents[i - 1].type === 'VariableDeclarator') break;
  }
  return out.map((s) => s.replace(/\s+/g, ' ').slice(0, 140));
};

function scanFile(file) {
  const code = fs.readFileSync(file, 'utf8');
  let ast;
  try { ast = parser.parse(code, { sourceType: 'script', plugins: ['jsx'], errorRecovery: true, allowReturnOutsideFunction: true }); } catch (e) { return [{ file: path.basename(file), line: 0, kind: 'parse', error: e.message }]; }
  const out = [];
  const isRoot = (n) => {
    if (n.type !== 'JSXElement') return false;
    const nm = nameOf(n);
    if (COMMON.has(nm)) return true;
    if (!/^[a-z]/.test(nm)) return false;
    const cls = srcOf(code, attr(n, 'className'));
    if (/pointer-events-none/.test(cls)) return false;
    const role = srcOf(code, attr(n, 'role'));
    return /dialog/.test(role) || !!attr(n, 'aria-modal') || /fixed inset-0/.test(cls) || /mh-title-dialog(?!-)/.test(cls);
  };
  walk(ast, (n, parents) => {
    if (n.type === 'CallExpression') {
      const c = n.callee, nm = c.type === 'Identifier' ? c.name : c.type === 'MemberExpression' && c.object.name === 'window' ? `window.${c.property.name}` : '';
      if (/^(window\.)?(confirm|alert)$/.test(nm)) out.push({ file: path.basename(file), line: n.loc.start.line, kind: 'native', owner: ownerOf(parents), text: textIn(n).slice(0, 80), flat: ['native'], gate: gateOf(code, parents, n) });
      return undefined;
    }
    if (!isRoot(n)) return undefined;
    if (parents.some((p) => isRoot(p))) return undefined; // 外の窓の中身
    const nm = nameOf(n), common = COMMON.has(nm), cls = srcOf(code, attr(n, 'className'));
    const btns = []; let boxFlat = false, seenBtn = 0;
    walk(n, (m, ps) => {
      if (m.type !== 'JSXElement') return undefined;
      const t = nameOf(m), c = srcOf(code, attr(m, 'className')), st = srcOf(code, attr(m, 'style'));
      if (t === 'button') {
        seenBtn += 1;
        if (!SKINNED_BTN.test(c) && (FLAT.test(c.replace(/["'`{}]/g, ' ')) || LINE.test(c.replace(/["'`{}]/g, ' ')) || /background/.test(st))) btns.push({ line: m.loc.start.line, text: textIn(m).slice(0, 24), cls: c.slice(0, 110) });
      } else if (/(?:Button|PlateButton|ChipButton|AluGo|AluBtn)$/.test(t)) seenBtn += 1;
      if (!common && t === 'div' && ps.length <= 2 && FLAT.test(c.replace(/["'`{}]/g, ' ')) && !/fixed inset-0/.test(c)) boxFlat = true;
      return undefined;
    });
    const flat = [];
    if (boxFlat) flat.push('box'); if (btns.length) flat.push('btn');
    out.push({ file: path.basename(file), line: n.loc.start.line, kind: common ? nm : 'hand', owner: ownerOf(parents), text: textIn(n).slice(0, 110), buttons: seenBtn, flat, btns, gate: gateOf(code, parents, n), rf: /refreshWindowClass|mh-ontop/.test(cls) || parents.some((p) => p.type === 'CallExpression' && /^(shellWindow|windowOnTop)$/.test(p.callee.name || '')), cls: cls.slice(0, 90) });
    return undefined;
  });
  return out;
}
// 横に並べた段(flex・grid)の中で、主の板と控えの板を直に混ぜている所。高さと余白が違うので、上下がずれる。PlateRow に入れる
//   (2026-12-26 社長「ボタンふたつの位置とかサイズ違うのはわざと？」)
function scanRows(file) {
  const code = fs.readFileSync(file, 'utf8');
  let ast;
  try { ast = parser.parse(code, { sourceType: 'script', plugins: ['jsx'], errorRecovery: true, allowReturnOutsideFunction: true }); } catch (e) { return []; }
  const out = [];
  const kidsOf = (n) => (n.children || []).flatMap(function flat(c) {
    if (!c) return [];
    if (c.type === 'JSXElement') return [c];
    if (c.type === 'JSXFragment') return (c.children || []).flatMap(flat);
    if (c.type === 'JSXExpressionContainer') return flat(c.expression);
    if (c.type === 'LogicalExpression') return flat(c.right);
    if (c.type === 'ConditionalExpression') return [...flat(c.consequent), ...flat(c.alternate)];
    return [];
  });
  walk(ast, (n, parents) => {
    if (n.type !== 'JSXElement' || nameOf(n) !== 'div') return undefined;
    const cls = ` ${srcOf(code, attr(n, 'className')).replace(/["'`{}]/g, ' ')} `, st = srcOf(code, attr(n, 'style'));
    const row = (/\sflex\s/.test(cls) && !/\sflex-col\s/.test(cls)) || (/\sgrid\s/.test(cls) && !/\sgrid-cols-1\s/.test(cls)) || /display:\s*'grid'/.test(st);
    if (!row) return undefined;
    const kinds = new Set(), kids = kidsOf(n);
    for (const k of kids) {
      const t = nameOf(k), c = srcOf(code, attr(k, 'className'));
      if (t === 'ModalCloseButton' || (t === 'PlateButton' && attr(k, 'thin'))) kinds.add('控え');
      else if (t === 'PlateButton' || (t === 'button' && /mh-button-primary/.test(c))) kinds.add('主');
    }
    if (kinds.size > 1) out.push({ file: path.basename(file), line: n.loc.start.line, kind: '段', owner: ownerOf(parents), text: textIn(n).slice(0, 60), flat: ['row'] });
    return undefined;
  });
  return out;
}
const keyOf = (w) => `${w.file}\t${w.owner}\t${w.kind}\t${(w.flat || []).join('・')}\t${String(w.text || '').slice(0, 14)}`;
const targetFiles = () => fs.readdirSync(DIR).filter((f) => f.endsWith('.jsx')).sort().map((f) => path.join(DIR, f));
module.exports = { scanFile, scanRows, keyOf, targetFiles, DEBUG_FILE };
if (require.main === module) {
  const all = targetFiles().flatMap((f) => [...scanFile(f), ...scanRows(f)]);
  if (process.argv.includes('--json')) fs.writeSync(1, JSON.stringify(all));
  else for (const w of all) console.log(`${w.file}:${w.line} [${w.kind}${w.rf ? '+rf' : ''}] ${w.flat && w.flat.length ? `古い(${w.flat.join('・')}${w.btns && w.btns.length ? w.btns.length : ''})` : '－'} ${w.owner} 「${(w.text || w.error || '').slice(0, 70)}」`);
  if (!process.argv.includes('--json')) console.log(`合計 ${all.length}`);
}

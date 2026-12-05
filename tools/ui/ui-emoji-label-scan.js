// ボタン・タブ・札の字に入った絵文字を探す部品。見張り(ui-emoji-label-check.js)が使う。
//   2026-12-05 社長「下のタブの表示が絵文字も文字数に含めてるから見た目が悪い。そういうのをちゃんとするスキル作ってんじゃないの？」
//   見る字: <button>・onClick を持つ要素・role="tab"/"button"・className に mhg- を持つ部品の中の字(JSX の字・文字列・テンプレート)と、
//          label の値(JSX の label="…"、オブジェクトの label / shortLabel / tabLabel など)。
//   見ない字: 台詞(「」・語尾のある文)・長い文(説明文・吹き出しの本文)・比べる値・識別子・注記。
//          ファイルは ui-kanji-scan.js の SKIP_FILE(台詞集・お話の台本・デバッグ画面・CSS・生成物)と同じ物を丸ごと見ない。
//          label と並んだ icon / emoji の値(タブの定義 { icon: '🏠', label: 'ホーム' })も見る。
//   決まった記号(能力の ❤️🏋️📖🎯👣🛡️・▶◀ などの向き・©®™)は見ない(ui-rules スキル §3-5 の GameIcon mark)。
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const { SKIP_FILE } = require('./ui-kanji-scan.js');

let parser;
function getParser() {
  if (!parser) parser = require(path.join(ROOT, 'tools/node_modules/@babel/parser'));
  return parser;
}

const EMOJI = /\p{Extended_Pictographic}/u;
const EMOJI_G = /\p{Extended_Pictographic}/gu;
// 決まった記号(どの画面でも同じ意味の物。ui-rules §3-5)
const ALLOWED = new Set([...'❤🏋📖🎯👣🛡▶◀⏩⏪⏭⏮⏯⏸⏹⏺↔↕↖↗↘↙↩↪©®™‼⁉']);
// 台詞・説明文らしい文(ui-kanji-scan.js の SPEECH と同じ考え)
const SPEECH = /[「」『』♪〜]|だよ|だね|よね|ます(?:ね|よ)|でつ|じゃん|ね[!！。…]|よ[!！。…]|っす|でしょ|なぁ|ねぇ|だぞ|ぜ[!！]/;
const MAX_LEN = 20; // 絵文字を除いて、これより長い文はボタンの字ではないとみなす
const LABEL_KEY = /^(?:label|shortLabel|tabLabel|btnLabel|buttonLabel|navLabel|chipLabel)$/;
const ICON_KEY = /^(?:icon|emoji|ic|mark|ico)$/;
const SKIP_ATTR = /^(?:data-|className$|class$|key$|id$|style$|type$|name$|ref$|role$|htmlFor$|src$|href$|value$|alt$|aria-|title$|placeholder$)/;

function emojisOf(t) {
  return [...new Set((t.match(EMOJI_G) || []).filter(e => !ALLOWED.has(e)))];
}
function plain(t) {
  return t.replace(/[‍️︎]/g, '').replace(EMOJI_G, '').replace(/\s+/g, ' ').trim();
}
function looksLabel(t) {
  const p = plain(t);
  if (SPEECH.test(t)) return false;
  return p.length <= MAX_LEN;
}

function attrName(a) { return a && a.type === 'JSXAttribute' && a.name ? String(a.name.name || '') : ''; }
function attrStr(a) {
  if (!a || !a.value) return '';
  if (a.value.type === 'StringLiteral') return a.value.value;
  const e = a.value.expression;
  if (e && e.type === 'StringLiteral') return e.value;
  if (e && e.type === 'TemplateLiteral') return e.quasis.map(q => q.value.cooked || '').join(' ');
  return '';
}
function elName(el) {
  const n = el.openingElement && el.openingElement.name;
  if (!n) return '';
  if (n.type === 'JSXIdentifier') return n.name;
  if (n.type === 'JSXMemberExpression') return (n.object.name || '') + '.' + (n.property.name || '');
  return '';
}
// ボタンらしい要素か(何のボタンかの名前を返す。違えば '')
function buttonKind(el) {
  const name = elName(el);
  const attrs = (el.openingElement && el.openingElement.attributes) || [];
  if (name === 'button') return 'button';
  for (const a of attrs) {
    const an = attrName(a);
    if (an === 'onClick' || an === 'onPointerDown' || an === 'onTouchStart') return name || 'onClick';
    if (an === 'role' && /^(?:tab|button|menuitem)$/.test(attrStr(a))) return attrStr(a);
    if (an === 'className' && /(?:^|\s|['"`{])mhg-/.test(' ' + attrStr(a))) return 'mhg';
  }
  if (/Button$|Btn$|^Tab$|Tab$|Chip$/.test(name)) return name;
  return '';
}

function skipByParent(node, parent) {
  if (!parent) return false;
  if (parent.type === 'ObjectProperty' && parent.key === node) return true;
  if (parent.type === 'JSXAttribute') return SKIP_ATTR.test(attrName(parent)) && !LABEL_KEY.test(attrName(parent));
  if (parent.type === 'BinaryExpression' && /^[!=]==?$/.test(parent.operator)) return true;
  if (parent.type === 'SwitchCase') return true;
  if (parent.type === 'MemberExpression' && parent.property === node) return true;
  if (parent.type === 'CallExpression' || parent.type === 'OptionalCallExpression') {
    const c = parent.callee; const nm = c && (c.property ? (c.property.name || '') : (c.name || ''));
    if (/^(?:includes|startsWith|endsWith|indexOf|test|match|replace|split|getItem|setItem|removeItem|querySelector|querySelectorAll|getElementById|log|warn|error|info|debug|has|get|set|delete|alert|confirm)$/.test(nm)) return true;
  }
  return false;
}

// ファイルの中の当たり [{line, kind, text, emojis}]
function scanFile(rel) {
  if (SKIP_FILE.test(rel)) return [];
  const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  if (!EMOJI.test(src)) return [];
  let ast;
  try { ast = getParser().parse(src, { sourceType: 'script', plugins: ['jsx'], errorRecovery: true }); } catch (e) { return []; }
  const out = [];
  const seen = new Set();
  const push = (n, kind, text) => {
    if (seen.has(n.start)) return;
    const em = emojisOf(text);
    if (!em.length || !looksLabel(text)) return;
    seen.add(n.start);
    out.push({ line: n.loc.start.line, kind, text: text.replace(/\s+/g, ' ').trim(), emojis: em });
  };
  // btn … いちばん近いボタンらしい要素の名前(無ければ '')。label … label の値の中か
  const visit = (n, parent, btn, label) => {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach(x => visit(x, parent, btn, label)); return; }
    if (n.type === 'JSXElement') { const k = buttonKind(n); if (k) btn = k; }
    // 要素の属性は、label 以外はボタンの字ではない(onClick の中の処理など)
    if (n.type === 'JSXAttribute') {
      const an = attrName(n);
      if (LABEL_KEY.test(an)) label = 'label';
      else { btn = ''; label = ''; }
    }
    if (n.type === 'ObjectProperty' && n.key && LABEL_KEY.test(n.key.name || n.key.value || '')) { visit(n.value, n, btn, 'label'); return; }
    // タブ・ボタンの定義 { icon: '🏠', label: 'ホーム' } … label と並んだ icon / emoji の値も札の字として見る(字は「絵文字 + label」で出す)
    if (n.type === 'ObjectExpression') {
      const keyOfP = p => p && p.type === 'ObjectProperty' && p.key ? String(p.key.name || p.key.value || '') : '';
      const lab = n.properties.find(p => LABEL_KEY.test(keyOfP(p)) && p.value && p.value.type === 'StringLiteral');
      if (lab) for (const p of n.properties) {
        if (!ICON_KEY.test(keyOfP(p)) || !p.value || p.value.type !== 'StringLiteral') continue;
        const t = p.value.value + ' ' + lab.value.value;
        if (EMOJI.test(p.value.value) && emojisOf(p.value.value).length && looksLabel(t)) push(p.value, 'icon+label', t);
      }
    }
    if ((n.type === 'StringLiteral' || n.type === 'TemplateElement' || n.type === 'JSXText') && (btn || label)) {
      const text = n.type === 'TemplateElement' ? (n.value.cooked || '') : n.value;
      if (EMOJI.test(text) && !skipByParent(n, parent)) push(n, label || btn, text);
    }
    for (const k in n) {
      if (k === 'loc' || /omments$/.test(k) || k === 'extra') continue;
      const v = n[k];
      if (v && typeof v === 'object') visit(v, n, btn, label);
    }
  };
  visit(ast.program, null, '', '');
  return out;
}

function targetFiles() {
  return fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter(f => f.endsWith('.jsx'))
    .map(f => `monster-hero/src/parts/${f}`).filter(f => !SKIP_FILE.test(f));
}

// 一覧の鍵(行番号は動くので使わない。ファイル + 字)
function keyOf(file, it) { return `${path.basename(file)}\t${it.text}`; }

module.exports = { scanFile, targetFiles, keyOf, emojisOf, plain };

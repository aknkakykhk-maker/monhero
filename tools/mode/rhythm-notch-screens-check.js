#!/usr/bin/env node
// 切り欠きのあるスマホ(iPhone など)を横に持った時、モンヒロビートの字・ボタン・顔の絵が、左右の切り欠きの下へ入らないかを見張る。
//
//   node tools/mode/rhythm-notch-screens-check.js                      844×390・左右47px・下21px で全部の場面を開く
//   node tools/mode/rhythm-notch-screens-check.js --only solo,multi    組を絞る(組の名前は rhythm-rotated-scenes.js)
//   SHOT_DIR=<フォルダ> で、測った画面を全部撮る
//
// 【なぜ要るか】2026-12-24 横の見回りで、マスモン設定・遊びかた・ノーツ図鑑・記録・観戦・ダンジョンの2画面が、余白(--mh-sa-left / right)を使わず、
//   「戻る」・助手の顔・枠の札・「閉じる」が切り欠きの下に25〜40px入っていた。画面を足すたびに1つずつ足し忘れるので、全部の場面で測る。
//   場面の一覧と開き方は rhythm-rotated-scenes.js(「横画面にする」の検査と同じ物。新しい画面はそちらに足す)。
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { ROOT, open } = require('./rhythm-rotated-lib');
const { GROUPS, kit } = require('./rhythm-rotated-scenes');
const argv = process.argv.slice(2), at = argv.indexOf('--only'), only = at >= 0 ? argv[at + 1].split(',') : [];
const SIDE = 47, BOTTOM = 21, SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed += 1; };
let playwright;
try { playwright = require('playwright'); } catch (e) { try { playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので、開いて確かめられません'); process.exit(0); } }

const NOTCH = `document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = 'html{--mh-safe-left:${SIDE}px;--mh-safe-right:${SIDE}px;--mh-safe-bottom:${BOTTOM}px}'; document.head.appendChild(s); });`;
// まだ公開していない画面は、公開の印が切の間だけ数えない(印を入れたら、自動で数えるようになる)
const questOut = !/BEAT_QUEST_RELEASE\s*=\s*true/.test(fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter((f) => /beat-quest|rhythm-quest|core/.test(f)).map((f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8')).join('\n'));
const NOT_YET = questOut ? { 'クエストの戦い': '未公開(BEAT_QUEST_RELEASE が切)。担当が作りかえている途中' } : {};
// 切り欠きの帯(左右 side px)の中に見えている、字・押す物・小さい絵(ページの中で動かす)。
//   数えない物: 横に送れる欄の中(送れば見える)・ほかの物の下に隠れた物・画面いっぱいの下敷き
const IN_NOTCH = (side) => {
  const W = innerWidth, H = innerHeight, out = [], seen = new Set();
  const name = (e) => (e.getAttribute('aria-label') || e.textContent || e.getAttribute('alt') || e.tagName).replace(/\s+/g, ' ').trim().slice(0, 16);
  const clip = (e, r) => { let q = { l: r.left, r: r.right, t: Math.max(0, r.top), b: Math.min(H, r.bottom) }; for (let p = e.parentElement; p; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) return null; if (s.overflowX !== 'visible' || s.overflowY !== 'visible') { const b = p.getBoundingClientRect(); q = { l: Math.max(q.l, b.left), r: Math.min(q.r, b.right), t: Math.max(q.t, b.top), b: Math.min(q.b, b.bottom) }; } } return q.r - q.l > 2 && q.b - q.t > 2 ? q : null; };
  const look = (e, r, kind) => {
    const q = clip(e, r); if (!q) return; const s = getComputedStyle(e); if (s.visibility === 'hidden' || Number(s.opacity) < .1) return;
    const l = side - q.l, rr = q.r - (W - side), deep = Math.max(l, rr); if (deep < 3) return;
    const x = l > rr ? (q.l + Math.min(side, q.r)) / 2 : (Math.max(W - side, q.l) + q.r) / 2, top = document.elementFromPoint(Math.max(1, Math.min(W - 1, x)), (q.t + q.b) / 2);
    if (!top || !(top.contains(e) || e.contains(top))) return;
    const key = `${kind}「${name(e)}」`; if (seen.has(key)) return; seen.add(key); out.push(`${key} ${Math.round(deep)}px(${l > rr ? '左' : '右'})`);
  };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = walk.nextNode())) { const e = n.parentElement; if (!n.data.trim() || !e || /^(STYLE|SCRIPT)$/.test(e.tagName) || !e.getClientRects().length) continue; const g = document.createRange(); g.selectNodeContents(n); for (const r of g.getClientRects()) look(e, r, '字'); }
  // 画面のふちにぴったり付いた絵は、わざと端まで敷いた背景なので数えない
  for (const e of document.querySelectorAll('button,[role="button"],input,img')) { const r = e.getBoundingClientRect(), img = e.tagName === 'IMG'; if (r.width > 4 && r.width < W * .5 && !(img && (r.left <= 0 || r.right >= W))) look(e, r, img ? '絵' : '押す物'); }
  // 横の狭い欄で起きる、案内文の切れ(錠の説明が「HELL・SIN…」・見出しが「マスモン一／覧」)も一緒に見る(2026-12-24)
  for (const e of document.querySelectorAll('[data-rhythm-difficulty-lock-hint]')) if (e.getClientRects().length && e.scrollWidth > e.clientWidth + 1) out.push(`錠の説明が切れる「${name(e)}」 ${e.scrollWidth}/${e.clientWidth}px`);
  for (const e of document.querySelectorAll('[data-screen-title]')) { const g = document.createRange(); g.selectNodeContents(e); const rows = new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size; if (rows > 1 && [...e.textContent.trim()].length <= 7) out.push(`短い見出しが${rows}行に折れる「${name(e)}」`); }
  return out;
};

const runGroup = async (g, out) => {
  const lines = []; let s = null, n = 0; const t0 = Date.now();
  const visit = async (id) => {
    if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await s.page.screenshot({ path: path.join(SHOT_DIR, `${g.id}-${String(n).padStart(2, '0')}-${id.replace(/[\s/→()]+/g, '_')}.png`) }); }
    n += 1; const bad = await s.page.evaluate(IN_NOTCH, SIDE); if (NOT_YET[id]) { if (bad.length) console.log(`INFO: ${g.name}: ${id} は数えない — ${NOT_YET[id]}(いま ${bad.length}つ)`); return; }
    lines.push([`${g.name}: ${id}`, bad.length === 0, bad.slice(0, 6).join(' / ')]);
  };
  try {
    s = await open({ playwright, size: [844, 390], out, init: [NOTCH, ...(g.init || [])], socket: g.socket });
    if (g.walk) { await s.page.goto(s.pageUrl).catch(() => {}); await g.walk(s, (id) => visit(id), (m) => lines.push([`${g.name}: ${m}`, false, ''])); } else { await s.boot(); }
    const t = kit(s); t.rotate = async () => {}; // 端末そのものが横なので、「横画面にする」は押さない
    for (const sc of g.walk ? [] : g.scenes) {
      const ok = await sc.go(t).catch((e) => { lines.push([`${g.name}: ${sc.id}`, false, String(e.message || e).split('\n')[0]]); return null; });
      if (ok === null) continue;
      if (!ok) { lines.push([`${g.name}: ${sc.id}`, false, '開けなかった(入口が変わったら rhythm-rotated-scenes.js を直す)']); continue; }
      await visit(sc.id);
    }
  } catch (e) { lines.push([`${g.name}: 最後まで進める`, false, String((e && e.message) || e).split('\n')[0]]); } finally { if (s) await s.close(); }
  return { lines, n, sec: Math.round((Date.now() - t0) / 1000) };
};

(async () => {
  const groups = GROUPS.filter((g) => !only.length || only.includes(g.id));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-notch-')), queue = groups.map((g, i) => [g, i]), results = [];
  const lanes = Math.max(1, Math.min(groups.length, Number(process.env.MH_CHECK_PAGES) || Math.min(7, os.cpus().length + 3)));
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const [g, i] = queue.shift(); results[i] = await runGroup(g, out); } }));
  results.forEach((r, i) => { r.lines.forEach((l) => check(...l)); console.log(`INFO: ${groups[i].name} … ${r.n}画面 ${r.sec}秒`); });
  fs.rmSync(out, { recursive: true, force: true });
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

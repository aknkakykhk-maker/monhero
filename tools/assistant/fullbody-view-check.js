#!/usr/bin/env node
// 助手の全身画の「画面に出す版」(images/assistant/fullbody-view/)が、原本(fullbody/)とそろっているかを見る(2026-12-05 r1205-010 案B)。
//   無い・大きさ違い・余分・data/assistants.js の ASSISTANT_FULLBODY_VIEW との食い違いを見る。
//   決まり(比率・MAX_H・名前の分け方)は作る道具 tools/assistant/fullbody-view-make.py と同じ。
//   前は make.py --check(Python の PIL)を呼んでいたが、CI に PIL が無いので、絵の大きさを sharp で読む形にした(2026-12-08 r1207-012)。
//   落ちたら: python3 tools/assistant/fullbody-view-make.py --write で作り直し、出た一覧を ASSISTANT_FULLBODY_VIEW へ写す
'use strict';
const fs = require('fs');
const path = require('path');
const sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));

const ROOT = path.join(__dirname, '..', '..', 'monster-hero');
const SRC = path.join(ROOT, 'images', 'assistant', 'fullbody');
const DST = path.join(ROOT, 'images', 'assistant', 'fullbody-view');
const MAX_H = 1600; // fullbody-view-make.py の MAX_H と同じ
const NAME_RE = /^(.+?)(?:__[a-z]+)?\.(?:webp|png|PNG)$/;
const pyRound = (x) => { const f = Math.floor(x), d = x - f; return d > 0.5 || (d === 0.5 && f % 2 === 1) ? f + 1 : f; }; // Python の round と同じ(偶数へ丸める)
const size = async (f) => { const m = await sharp(f, { limitInputPixels: false }).metadata(); return [m.width, m.height]; };

async function main() {
  const by = new Map();
  for (const f of fs.readdirSync(SRC).sort()) {
    const m = NAME_RE.exec(f);
    if (!m) continue;
    if (!by.has(m[1])) by.set(m[1], []);
    by.get(m[1]).push(f);
  }
  const names = [], ng = [], want = new Set();
  for (const [name, files] of by) {
    const sizes = new Map();
    for (const f of files) sizes.set(f, await size(path.join(SRC, f)));
    const top = Math.max(...[...sizes.values()].map(([, h]) => h));
    if (top <= MAX_H) continue;
    names.push(name);
    const k = MAX_H / top;
    for (const f of files) {
      const [w, h] = sizes.get(f);
      const tw = Math.max(1, pyRound(w * k)), th = Math.max(1, pyRound(h * k));
      const base = f.replace(/\.[^.]+$/, '') + '.webp';
      want.add(base);
      const out = path.join(DST, base);
      if (!fs.existsSync(out)) { ng.push(`無い: ${base}`); continue; }
      const [vw, vh] = await size(out);
      if (Math.abs(vw - tw) > 1 || Math.abs(vh - th) > 1) ng.push(`大きさ違い: ${base} ${vw}x${vh}(あるべき ${tw}x${th})`);
    }
  }
  const extra = fs.existsSync(DST) ? fs.readdirSync(DST).filter((x) => !want.has(x)).sort() : [];
  const js = fs.readFileSync(path.join(ROOT, 'data', 'assistants.js'), 'utf8');
  const m = /const ASSISTANT_FULLBODY_VIEW = new Set\(\[([^\]]*)\]\)/.exec(js);
  const listed = new Set(m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : []);
  const lack = names.filter((n) => !listed.has(n)).sort(), more = [...listed].filter((n) => !names.includes(n)).sort();
  if (lack.length || more.length) ng.push(`data/assistants.js の ASSISTANT_FULLBODY_VIEW が縮小版のある服と違う(足りない ${JSON.stringify(lack)}・余分 ${JSON.stringify(more)})`);
  ng.push(...extra.map((x) => `余分(原本が無い・縮めなくてよい): ${x}`));
  ng.slice(0, 10).forEach((x) => console.log('NG', x));
  console.log(`${ng.length ? 'NG' : 'OK'}: 全身画の縮小版 ${want.size}枚・服 ${names.length}組` + (ng.length ? `・問題 ${ng.length}件` : ''));
  process.exit(ng.length ? 1 : 0);
}

main().catch((e) => { console.log('NG', e && e.message ? e.message : e); process.exit(1); });

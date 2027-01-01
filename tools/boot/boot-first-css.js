#!/usr/bin/env node
// 起動の画面(#loading)を、HTML が全部届く前に描くための「最初に描く分の見た目」を作る(2027-01-01 社長「最初はなにもうつってない」)。
//   node tools/boot/boot-first-css.js --write   tools/site-source.html の <style id="mh-boot-first-css"> を作り直す
//   node tools/boot/boot-first-css.js --check   合っているかを見る(boot-first-paint-check.js からも見る)
//
// 【しくみ】見た目の正本は、#loading の後ろにある大きい <style>。その中の「起動の最初に描く分: ここから」〜「ここまで」を、
// 注記を外して <head> の小さい <style> に写す。同じ決まりが後ろの正本にもう一度あるので、上書きの強さ(順番)は写しを足す前と変わらない。
// 直すのは正本だけ。直したら --write で写しを作り直す
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.join(__dirname, '..', 'site-source.html');
const TAG = /<style id="mh-boot-first-css">[\s\S]*?<\/style>/;
const PART = /\/\* 起動の最初に描く分: ここから \*\/([\s\S]*?)\/\* 起動の最初に描く分: ここまで \*\//g;
const make = (html) => {
  const parts = [...html.matchAll(PART)].map((m) => m[1]);
  if (!parts.length) throw Error('「起動の最初に描く分」の印がありません');
  const css = parts.join('\n').replace(/\/\*[\s\S]*?\*\//g, '').replace(/[ \t]*\n\s*/g, '\n').trim();
  return `<style id="mh-boot-first-css">\n${css}\n</style>`;
};
const check = (html) => { const now = (html.match(TAG) || [''])[0]; return now === make(html); };
module.exports = { make, check };
if (require.main === module) {
  const html = fs.readFileSync(FILE, 'utf8');
  if (process.argv.includes('--write')) { const css = make(html); if (!TAG.test(html)) throw Error('<style id="mh-boot-first-css"> がありません'); fs.writeFileSync(FILE, html.replace(TAG, () => css)); console.log(`最初に描く分の見た目: ${css.length} 文字`); }
  else if (!check(html)) { console.error('NG: 最初に描く分の見た目が、正本と違います。node tools/boot/boot-first-css.js --write'); process.exit(1); }
  else console.log('OK: 最初に描く分の見た目は、正本と同じ');
}

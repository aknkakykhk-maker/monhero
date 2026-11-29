#!/usr/bin/env node
// 事件簿の「書かれた物を読む場面」(台本の〔紙:…〕・台帳 r1126-115 追記10③)で使う字体を作る。
//   手書き風(Klee One)と丸い字(Zen Maru Gothic)を、紙に出る字+ひらがな・カタカナ・数字だけに絞って Google Fonts から取り、
//   monster-hero/vendor/fonts/ に置く(どちらも SIL Open Font License。同じ所に LICENSE を置く)。端末に字体が無くても手書き風と活字が見分けられるように
// 使い方: node tools/novel/xmas-novel-paper-fonts.js          作り直す(ネットが要る)
//         node tools/novel/xmas-novel-paper-fonts.js --check  紙に出る字が字体に入っているかだけ見る(足りなければ 1 で終わる)
// 台本に〔紙:…〕を足したら、組み立て(xmas-novel-build.js)のあとにこれを打つ。足りない字は端末の明朝で出る(壊れはしない)
'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');
const crypto = require('crypto');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..', '..');
const SCRIPT = path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx');
const SCREEN = path.join(ROOT, 'monster-hero/src/parts/79-screen-xmas-novel.jsx');
const DIR = path.join(ROOT, 'monster-hero/vendor/fonts');
const LIST = path.join(DIR, 'xmas-paper-fonts.json');
// 画面の XMAS_NOVEL_PAPER_FONT と同じ割り当て(手書き風・丸い字だけ。活字は端末の明朝)
const KIND_FONT = { letter: 'hand', memo: 'hand', note: 'hand', ledger: 'hand', card: 'round', diary: 'round' };
// 行ごとに字体を替える紙(画面の XMAS_NOVEL_PAPER_ROW_FONT と同じ。print は端末の明朝なので作らない)
const ROW_FONT = { 'HJ-6:HJ-6-3': 'round', 'HJ-6:HJ-6-4': 'round', 'END-H3:H3-3': 'round', 'C2-4:2-4-2b': 'print', 'PQ-4:PQ-4-6': 'print', 'OUT-G:OUT-G-5': 'print' };
const FONTS = { hand: { family: 'Klee One', wght: 600 }, round: { family: 'Zen Maru Gothic', wght: 700 } };
const BASE = (() => { let s = '0123456789０１２３４５６７８９、。，．・：；！？「」『』（）〔〕—―…‥ー〜／　○●'; for (let c = 0x3041; c <= 0x3096; c++) s += String.fromCharCode(c); for (let c = 0x30a1; c <= 0x30fa; c++) s += String.fromCharCode(c); return s; })();

const paperTexts = () => {
  const ctx = vm.createContext({});
  vm.runInContext(`${fs.readFileSync(SCRIPT, 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
  const out = { hand: '', round: '' };
  for (const sc of ctx.S.scenes) for (const r of sc.rows || []) {
    const f = r.paper && (ROW_FONT[r.k] || KIND_FONT[r.paper.k]); if (!f || !FONTS[f]) continue;
    const quotes = [...String(r.x || '').matchAll(/『([^』]*)』/g)].map((m) => m[1]).join('');
    out[f] += (r.paper.x || '') + quotes; // 『』の無い行は紙に字を出さない(読めない走り書きの線だけ)
  }
  return out;
};
const uniq = (s) => [...new Set([...s.replace(/\{[^}]*\}/g, '').replace(/\s/g, '')])].sort().join('');
const need = () => { const t = paperTexts(); return { hand: uniq(t.hand + BASE), round: uniq(t.round + BASE) }; };

const get = (url, headers = {}) => new Promise((res, rej) => {
  https.get(url, { headers }, (r) => {
    if (r.statusCode !== 200) { rej(new Error(`${r.statusCode} ${url.slice(0, 80)}`)); r.resume(); return; }
    const b = []; r.on('data', (d) => b.push(d)); r.on('end', () => res(Buffer.concat(b)));
  }).on('error', rej);
});

(async () => {
  const want = need();
  if (process.argv.includes('--check')) {
    const have = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')) : {};
    let bad = 0;
    for (const k of Object.keys(FONTS)) {
      const miss = [...want[k]].filter((c) => !String((have[k] || {}).chars || '').includes(c));
      if (miss.length) { bad += 1; console.log(`NG: ${FONTS[k].family} に無い字 ${miss.length} 字: ${miss.slice(0, 30).join('')}`); }
      if (!fs.existsSync(path.join(DIR, `xmas-paper-${k}.woff2`))) { bad += 1; console.log(`NG: vendor/fonts/xmas-paper-${k}.woff2 が無い`); }
    }
    console.log(bad ? '→ node tools/novel/xmas-novel-paper-fonts.js で作り直す' : 'OK: 紙の字体に、紙に出る字がそろっている');
    process.exit(bad ? 1 : 0);
  }
  fs.mkdirSync(DIR, { recursive: true });
  const list = {}; const hash = crypto.createHash('sha256');
  for (const [k, f] of Object.entries(FONTS)) {
    const css = String(await get(`https://fonts.googleapis.com/css2?family=${encodeURIComponent(f.family)}:wght@${f.wght}&text=${encodeURIComponent(want[k])}`,
      { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36' }));
    const m = css.match(/url\((https:[^)]+)\)\s*format\(['"]?woff2/);
    if (!m) throw new Error(`${f.family}: woff2 の場所が見つからない`);
    const buf = await get(m[1]);
    fs.writeFileSync(path.join(DIR, `xmas-paper-${k}.woff2`), buf);
    hash.update(buf);
    list[k] = { family: f.family, weight: f.wght, chars: want[k] };
    console.log(`書いた: vendor/fonts/xmas-paper-${k}.woff2(${f.family} ${want[k].length}字・${Math.round(buf.length / 1024)}KB)`);
  }
  fs.writeFileSync(LIST, `${JSON.stringify(list, null, 1)}\n`);
  // 画面の字体の版(URL の ?v=)を書き換える。字が増えても古い字体が残らないように
  const v = hash.digest('hex').slice(0, 10);
  const src = fs.readFileSync(SCREEN, 'utf8');
  const next = src.replace(/const XMAS_NOVEL_PAPER_FONT_V = '[^']*';/, `const XMAS_NOVEL_PAPER_FONT_V = '${v}';`);
  if (next === src && !src.includes(`'${v}'`)) console.log('注意: 画面に XMAS_NOVEL_PAPER_FONT_V が見つからない');
  fs.writeFileSync(SCREEN, next);
  console.log(`字体の版: ${v}(画面の XMAS_NOVEL_PAPER_FONT_V)。このあと node tools/build.js`);
})().catch((e) => { console.error(`NG: ${e.message}`); process.exit(1); });

#!/usr/bin/env node
// 本番に出ている版が、main の版と同じか・中身と印が合っているかを確かめる(2026-12-09 r1209-005 ②)。
//
//   node tools/repo/deployed-check.js              本番 https://aknkakykhk-maker.github.io/monhero/ を見る
//   node tools/repo/deployed-check.js --wait 15    合うまで最大15分、30秒おきに見直す(公開の直後用)
//   node tools/repo/deployed-check.js --ref <ref>  比べる相手(既定 origin/main。先に git fetch origin main)
//
// 見るもの:
//   ① 本番の index.html の GAME_BUILD(本体JSのキャッシュキー)・版の日時が、main に記録された印と同じ
//   ② 本番の version.json が main と同じ
//   ③ 本番の game-system.compiled.js の中身のハッシュが、本番の GAME_BUILD と同じ(印と中身がずれていない)
//   ④ 本番の tailwind.css の中身のハッシュが、本番の index.html の ?v= と同じ
// 生成物を main に記録しなくなっても「記録した印」と「配った中身」が同じことを、公開のあとに外から確かめられる。
// 読むだけで、何も書かない。
'use strict';
const crypto = require('crypto');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const SITE = 'https://aknkakykhk-maker.github.io/monhero/monster-hero/';
const args = process.argv.slice(2);
const val = (f, d) => { const i = args.indexOf(f); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const REF = val('--ref', 'origin/main');
const WAIT_MIN = Number(val('--wait', '0')) || 0;

const show = (file) => execFileSync('git', ['show', `${REF}:${file}`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const get = async (name) => {
  const r = await fetch(`${SITE}${name}${name.includes('?') ? '&' : '?'}_=${Date.now()}`, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${name} を取れない(${r.status})`);
  return Buffer.from(await r.arrayBuffer());
};
const sha12 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
const pick = (html, re) => (re.exec(html) || [])[1] || '';
const GAME_BUILD = /var GAME_BUILD = '([^']*)';/;
const BUILD_DATE = /window\.__mhBuildDate = '([^']*)';/;
const TW = /tailwind\.css\?v=([0-9a-z]+)/;

async function once() {
  const mainHtml = show('monster-hero/index.html');
  const mainVersion = show('monster-hero/version.json').trim();
  const html = (await get('index.html')).toString('utf8');
  const version = (await get('version.json')).toString('utf8').trim();
  const rows = [];
  const add = (label, live, want) => rows.push({ label, live, want, ok: live === want });
  add('① GAME_BUILD(本番 / main)', pick(html, GAME_BUILD), pick(mainHtml, GAME_BUILD));
  add('① 版の日時(本番 / main)', pick(html, BUILD_DATE), pick(mainHtml, BUILD_DATE));
  add('② version.json(本番 / main)', version, mainVersion);
  const js = await get(`game-system.compiled.js?v=${pick(html, GAME_BUILD)}`);
  add('③ 本体JSの中身 / 本番の GAME_BUILD', sha12(js), pick(html, GAME_BUILD));
  const css = await get(`tailwind.css?v=${pick(html, TW)}`);
  add('④ tailwind.css の中身 / 本番の ?v=', sha12(css), pick(html, TW));
  return rows;
}

(async () => {
  const until = Date.now() + WAIT_MIN * 60000;
  for (;;) {
    let rows;
    try { rows = await once(); } catch (e) { rows = [{ label: '本番を読めない', live: String(e.message || e), want: '', ok: false }]; }
    const bad = rows.filter((r) => !r.ok);
    if (!bad.length) {
      console.log(`OK: 本番は ${REF} と同じ版で、中身と印も合っている(GAME_BUILD ${rows[0].live}・${rows[1].live})`);
      return;
    }
    if (Date.now() >= until) {
      for (const r of bad) console.log(`NG: ${r.label}: ${r.live} / ${r.want}`);
      // ①②だけが違うなら、まだ反映の途中のことが多い。③④が違うなら、配った中身と印がずれている
      console.log(bad.every((r) => /^[①②]/.test(r.label))
        ? '→ 本番がまだ前の版。公開(Actions の Build and deploy Pages)が終わっていないか、落ちている。--wait 15 で待つか Actions を見る'
        : '→ 配った中身と印が合っていない。すぐ窓口へ(公開の流れの不具合)');
      process.exit(1);
    }
    await new Promise((r) => setTimeout(r, 30000));
  }
})();

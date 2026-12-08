#!/usr/bin/env node
// 画像の画素を sharp で読み書きする小さな口(検査が Python の PIL 無しで絵を読むため・2026-12-08 r1207-012)。
//   CI には PIL が無く、tools の npm ci で sharp が入る。検査の Python 側(tools/assistant/sharp_pil.py)と
//   node 側(life-fullbody-edge-check.js の readAlpha)が、ここを子のプロセスとして呼ぶ。
//   node tools/assistant/sharp-raw.js read <絵>                      … 標準出力へ "幅 高さ\n" + RGBA の生の画素
//   node tools/assistant/sharp-raw.js resize <幅> <高さ> <新幅> <新高さ> … 標準入力の RGBA を Lanczos で縮め・広げて、RGBA を標準出力へ
//   node tools/assistant/sharp-raw.js size <絵>...                   … 1行ずつ "幅 高さ"
'use strict';
const path = require('path');
const sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));

sharp.cache(false);
const out = (buf) => new Promise((ok) => (process.stdout.write(buf) ? ok() : process.stdout.once('drain', ok)));

async function readStdin() {
  const chunks = [];
  for await (const c of process.stdin) chunks.push(c);
  return Buffer.concat(chunks);
}

async function main() {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'read') {
    const { data, info } = await sharp(a[0], { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    await out(Buffer.from(`${info.width} ${info.height}\n`, 'ascii'));
    await out(data);
  } else if (cmd === 'resize') {
    const [w, h, tw, th] = a.map(Number);
    const src = await readStdin();
    const data = await sharp(src, { raw: { width: w, height: h, channels: 4 }, limitInputPixels: false })
      .resize(tw, th, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
    await out(data);
  } else if (cmd === 'size') {
    for (const f of a) {
      const m = await sharp(f, { limitInputPixels: false }).metadata();
      await out(`${m.width} ${m.height}\n`);
    }
  } else {
    console.error('使い方: sharp-raw.js read <絵> | resize <幅> <高さ> <新幅> <新高さ> | size <絵>...');
    process.exit(2);
  }
}

main().catch((e) => { console.error(e && e.message ? e.message : e); process.exit(1); });

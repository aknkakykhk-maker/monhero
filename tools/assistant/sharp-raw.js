#!/usr/bin/env node
// 画像の画素を sharp で読み書きする小さな口(検査が Python の PIL 無しで絵を読むため・2026-12-08 r1207-012)。
//   CI には PIL が無く、tools の npm ci で sharp が入る。検査の Python 側(tools/assistant/sharp_pil.py)と
//   node 側(life-fullbody-edge-check.js の readAlpha)が、ここを子のプロセスとして呼ぶ。
//   node tools/assistant/sharp-raw.js read <絵>                      … 標準出力へ "幅 高さ\n" + RGBA の生の画素
//   node tools/assistant/sharp-raw.js resize <幅> <高さ> <新幅> <新高さ> … 標準入力の RGBA を Lanczos で縮め・広げて、RGBA を標準出力へ
//   node tools/assistant/sharp-raw.js size <絵>...                   … 1行ずつ "幅 高さ"
//   node tools/assistant/sharp-raw.js serve                        … 1つのプロセスのまま、頼みを順に受ける(絵ごとの起動を省く・2026-12-26)
//     頼み: "read <絵の道筋の JSON>\n" / "resize <幅> <高さ> <新幅> <新高さ>\n" + RGBA。返事: "ok <長さ>\n" + 上の read・resize と同じ中身 / "ng <わけの JSON>\n"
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

async function readPixels(file) {
  const { data, info } = await sharp(file, { limitInputPixels: false }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return [Buffer.from(`${info.width} ${info.height}\n`, 'ascii'), data];
}
const resizePixels = (src, [w, h, tw, th]) => sharp(src, { raw: { width: w, height: h, channels: 4 }, limitInputPixels: false })
  .resize(tw, th, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();

async function serve() {
  const it = process.stdin[Symbol.asyncIterator]();
  let have = [], size = 0;
  const more = async () => { const { done, value } = await it.next(); if (done) return false; have.push(value); size += value.length; return true; };
  const join = () => { if (have.length > 1) have = [Buffer.concat(have, size)]; return have[0] || Buffer.alloc(0); };
  const take = async (n) => { while (size < n) if (!(await more())) throw new Error('頼みが途中で切れた'); const b = join(); have = [b.subarray(n)]; size = b.length - n; return b.subarray(0, n); };
  for (;;) {
    let at;
    while ((at = join().indexOf(10)) < 0) if (!(await more())) return;
    const line = (await take(at + 1)).toString('utf8').trim(), sp = line.indexOf(' '), cmd = line.slice(0, sp), rest = line.slice(sp + 1);
    try {
      let parts;
      if (cmd === 'read') parts = await readPixels(JSON.parse(rest));
      else if (cmd === 'resize') { const n = rest.split(' ').map(Number); parts = [await resizePixels(await take(n[0] * n[1] * 4), n)]; } else throw new Error(`知らない頼み ${cmd}`);
      await out(Buffer.from(`ok ${parts.reduce((t, b) => t + b.length, 0)}\n`, 'ascii'));
      for (const b of parts) await out(b);
    } catch (e) { await out(Buffer.from(`ng ${JSON.stringify(String((e && e.message) || e))}\n`, 'utf8')); }
  }
}

async function main() {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'read') {
    for (const b of await readPixels(a[0])) await out(b);
  } else if (cmd === 'serve') {
    await serve();
  } else if (cmd === 'resize') {
    await out(await resizePixels(await readStdin(), a.map(Number)));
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

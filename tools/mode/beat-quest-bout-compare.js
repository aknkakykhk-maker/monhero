#!/usr/bin/env node
// 技の見本の動画: 左 = モンヒロサクセスの試合 / 右 = ビートクエスト。1コマずつ撮った物(時計を送る撮り方)を、当たりの瞬間でそろえて並べ、両方の音を入れる
//   node tools/mode/beat-quest-bout-compare.js --out <dir> --ms <サクセスのコマのフォルダ> --bq <ビートクエストのコマのフォルダ> --rows "はり手=Pixie-はり手,…"
//     左のコマは tools/success/bout-fx/bout-shoot.js(--techs。1技1フォルダ)、右は beat-quest-fx-foe-sheet.js --steps
//   はじめに ビートクエストの音 → そのあと3分の1の速さ(音なし)。音の山の高さ(割れないか)も計算して出す
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), ROOT = path.resolve(__dirname, '../..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('--out', '.')), MS = opt('--ms'), BQ = opt('--bq'), FPS = 30, SR = 44100, PRE = 1000, LEN = 2400; fs.mkdirSync(OUT, { recursive: true });
const ff = (a, o = {}) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { maxBuffer: 1 << 28, ...o }), pcm = new Map(), dec = (f) => { if (!pcm.has(f)) { const b = ff(['-i', path.join(ROOT, 'monster-hero', f), '-f', 'f32le', '-ac', '1', '-ar', String(SR), '-']); pcm.set(f, new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); } return pcm.get(f); };
// se = [[ms, 音, dB, 高さ]…] を1本に混ぜる。0 ms = 動画の始まり
const mix = (se) => { const x = new Float32Array(Math.round(LEN / 1000 * SR)); for (const [t, f, db, rate = 1] of se) { if (!fs.existsSync(path.join(ROOT, 'monster-hero', f))) { console.log('音が無い', f); continue; } const s = dec(f), g = 10 ** (db / 20), o = Math.round(t / 1000 * SR); for (let i = 0; i < s.length / rate; i++) { const j = o + i; if (j >= 0 && j < x.length) { const p = i * rate, k = p | 0; x[j] += g * (s[k] + ((s[k + 1] || 0) - s[k]) * (p - k)); } } } return x; };
const stat = (x) => { let p = 0; for (const v of x) p = Math.max(p, Math.abs(v)); const h = Math.round(PRE / 1000 * SR), r = (a, b) => { let e = 0; for (let i = a; i < b; i++) e += x[i] * x[i]; return 10 * Math.log10(e / (b - a) + 1e-12); }; return { 山: +p.toFixed(3), 当たり: +r(h, h + SR * .12 | 0).toFixed(1), 余韻: +r(h + SR * .35 | 0, h + SR * .75 | 0).toFixed(1) }; };
const parts = [];
for (const [i, row] of opt('--rows').split(',').entries()) {
  const [name, bqDir] = row.split('='), I = JSON.parse(fs.readFileSync(path.join(BQ, bqDir, 'info.json'), 'utf8')), M = JSON.parse(fs.readFileSync(path.join(MS, name, 'info.json'), 'utf8')), tm = M.times[0];
  const fr = path.join(OUT, `f${i}`); fs.rmSync(fr, { recursive: true, force: true }); fs.mkdirSync(fr, { recursive: true }); const N = Math.round(LEN / 1000 * FPS), L = fs.readdirSync(path.join(MS, name)).filter((f) => f.endsWith('.jpg')).sort((a, b) => parseInt(a.split('-').pop()) - parseInt(b.split('-').pop())), h = Math.round(I.hit / 1000 * FPS);
  for (let k = 0; k < N; k++) { fs.copyFileSync(path.join(MS, name, L[Math.min(L.length - 1, k)]), path.join(fr, `l${String(k).padStart(3, '0')}.jpg`)); fs.copyFileSync(path.join(BQ, bqDir, `${String(Math.max(0, Math.min(I.frames - 1, h - PRE / 1000 * FPS + k))).padStart(5, '0')}.jpg`), path.join(fr, `r${String(k).padStart(3, '0')}.jpg`)); }
  const last = M.se.map((x, j) => [j, x]).filter(([j, x]) => j && x[0] < M.se[j - 1][0]).pop(), ms = mix((last ? M.se.slice(last[0]) : M.se).map(([t, ...q]) => [t - tm.abs + PRE, ...q])), bq = mix(I.se.map(([t, ...q]) => [t - I.hit + PRE, ...q]));
  console.log(name, 'サクセス', JSON.stringify(stat(ms)), 'ビートクエスト', JSON.stringify(stat(bq)), I.bout ? '' : '★舞台で描いていない');
  const wav = path.join(OUT, `a${i}.f32`), both = Buffer.concat([ms, bq].map((x) => Buffer.from(x.buffer))); fs.writeFileSync(wav, both);
  const lab = path.join(OUT, `t${i}.png`); execFileSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image,ImageDraw,ImageFont\nf=ImageFont.truetype("/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc",20)\nm=Image.new("RGB",(790,46),"#000");d=ImageDraw.Draw(m)\nd.text((12,10),"モンヒロサクセス "+sys.argv[2],font=f,fill="#fff");d.text((412,10),"ビートクエスト "+sys.argv[3],font=f,fill="#ffe25c");m.save(sys.argv[1])', lab, name, bqDir.replace(/^[^-]*-/, '')]);
  const D = LEN / 1000, sl = 3, a0 = PRE / 1000 - .35, V = path.join(OUT, `p${i}.mp4`), sides = (n) => `[0:v]scale=390:844,setsar=1[l${n}];[1:v]scale=390:844,setsar=1[r${n}];[l${n}]pad=400:844[lp${n}];[lp${n}][r${n}]hstack[h${n}];[2:v][h${n}]vstack`;
  // 1回目 = 左の音 / 2回目 = 右の音 / 3回目 = ゆっくり
  ff(['-framerate', String(FPS), '-i', path.join(fr, 'l%03d.jpg'), '-framerate', String(FPS), '-i', path.join(fr, 'r%03d.jpg'), '-loop', '1', '-framerate', String(FPS), '-t', String(D), '-i', lab, '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', wav, '-f', 'lavfi', '-t', String(1.3 * sl), '-i', `anullsrc=r=${SR}:cl=mono`,
    '-filter_complex', `${sides(1)},format=yuv420p,split=3[x][y][z];[x]drawbox=x=0:y=884:w=390:h=6:color=yellow:t=fill[x1];[y]drawbox=x=400:y=884:w=390:h=6:color=yellow:t=fill[y1];[z]trim=${a0}:${a0 + 1.3},setpts=(PTS-STARTPTS)*${sl},fps=${FPS}[z1];[x1][y1][z1]concat=n=3:v=1[v];[3:a][4:a]concat=n=2:v=0:a=1[a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '27', '-preset', 'fast', '-c:a', 'aac', '-b:a', '160k', '-ar', '44100', V]); parts.push(V);
}
fs.writeFileSync(path.join(OUT, 'list.txt'), parts.map((p) => `file '${p}'`).join('\n')); ff(['-f', 'concat', '-safe', '0', '-i', path.join(OUT, 'list.txt'), '-c', 'copy', path.join(OUT, 'compare.mp4')]); console.log(path.join(OUT, 'compare.mp4'));

#!/usr/bin/env node
// rhythm-view-shots.js で撮ったコマを、横(または縦)に並べて、題・説明・曲の音を付けた1本の動画にする(2026-12-22 見やすい視点の比べ)。
//
//   node tools/mode/rhythm-view-compare-video.js --frames <コマの親フォルダ> --panels "tate-now=今の月蝕,tate-still=月蝕（固定）,tate-a=案A" \
//        --audio monster-hero/audio/bgm-deinos-phainein.mp3 --from 35 --sec 20 --fps 60 --title "…" --note "…" --out <動画.mp4> [--stack 1] [--slow 6-9,6-9g] [--under "上がる@40,下がる@80"]
//
//   --from … 1コマ目の曲の時刻(秒) / --stack 1 … 縦に積む(横画面用) / --mark 1,2 … 見出しに色を付ける面(0から。既定は最後の1つ) / --slow a-b[,c-d] … 終わりに、その区間(1コマ目からの秒)を半分の速さでもう一度(音なし・いくつでも。末尾に g を付けた区間は白黒)
//   --under … どの面にも、見出しの下に小さい題字を置く(文字@面の幅の何%の所か)。何を見ればよいかを画面の外で示す
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const ROOT = path.resolve(__dirname, '../..'), { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright')), sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
(async () => {
  const dir = path.resolve(arg('frames')), panels = arg('panels').split(',').map(x => { const i = x.indexOf('='); return { dir: path.join(dir, x.slice(0, i)), label: x.slice(i + 1) }; });
  const fps = Number(arg('fps', 60)), sec = Number(arg('sec', 20)), stack = arg('stack') === '1', out = path.resolve(arg('out')), n = Math.round(sec * fps);
  const m = await sharp(path.join(panels[0].dir, 'f00000.jpg')).metadata(), w = m.width, h = m.height, gap = 6, tag = 40, k = panels.length;
  const W = stack ? w : w * k + gap * (k - 1), top = 58, under = (arg('under') || '').split(',').filter(Boolean).map(x => x.split('@')), tag2 = under.length && !stack ? 34 : 0, body = stack ? k * (tag + h) : tag + tag2 + h, H0 = top + body, note = arg('note', ''), foot = note ? 62 : 0, H = H0 + foot, even = x => x + (x % 2);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-view-video-')), png = path.join(tmp, 'frame.png');
  // 題・見出し・説明の枠を1枚だけ描き、コマをその穴に置く
  const on = new Set(arg('mark', String(k - 1)).split(',').filter(Boolean).map(Number)); // 見出しに色を付ける面(0から。既定は最後の1つ)
  const cells = panels.map((p, i) => stack ? `<b class="${on.has(i) ? 'on' : ''}" style="left:0;top:${top + i * (tag + h)}px;width:${w}px">${esc(p.label)}</b>` : `<b class="${on.has(i) ? 'on' : ''}" style="left:${i * (w + gap)}px;top:${top}px;width:${w}px">${esc(p.label)}</b>${tag2 ? under.map(([t, x]) => `<i style="left:${i * (w + gap) + w * Number(x) / 100 - 70}px;top:${top + tag}px">${esc(t)}</i>`).join('') : ''}`).join('');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), page = await b.newPage({ viewport: { width: even(W), height: even(H) } });
  await page.setContent(`<meta charset="utf-8"><style>*{margin:0;box-sizing:border-box}body{width:${even(W)}px;height:${even(H)}px;background:#0b0d18;color:#fff;font-family:"IPAPGothic",sans-serif;overflow:hidden}h1{position:absolute;left:0;top:0;width:100%;height:${top}px;line-height:${top}px;text-align:center;font-size:${Math.min(29, W / 30)}px;white-space:nowrap}b{position:absolute;height:${tag}px;line-height:${tag}px;text-align:center;font-size:23px;background:#1b2140;white-space:nowrap}b.on{background:#7a4a12}i{position:absolute;width:140px;height:${tag2}px;line-height:${tag2}px;text-align:center;font-style:normal;font-size:21px;color:#9be7ff}p{position:absolute;left:0;top:${H0}px;width:100%;height:${foot}px;display:flex;align-items:center;justify-content:center;text-align:center;font-size:${Math.min(23, W / 34)}px;line-height:1.3;padding:0 14px;color:#ffe9b0}</style><h1>${esc(arg('title', ''))}</h1>${cells}${note ? `<p>${esc(note)}</p>` : ''}`);
  await page.waitForTimeout(150); await page.screenshot({ path: png }); await b.close();
  const at = i => stack ? [0, top + i * (tag + h) + tag] : [i * (w + gap), top + tag + tag2];
  const build = (file, from, count, rate, audio, gray = false) => {
    const inputs = ['-loop', '1', '-framerate', String(fps), '-i', png]; for (const p of panels) inputs.push('-framerate', String(rate), '-start_number', String(from), '-i', path.join(p.dir, 'f%05d.jpg'));
    let f = '', last = '[0:v]'; panels.forEach((p, i) => { const [x, y] = at(i); if (gray) f += `[${i + 1}:v]hue=s=0[g${i}];`; f += `${last}[${gray ? `g${i}` : `${i + 1}:v`}]overlay=${x}:${y}:shortest=1[v${i}];`; last = `[v${i}]`; });
    if (rate < fps) { f += `${last}drawbox=x=0:y=0:w=${even(W)}:h=4:color=0xffd24a:t=fill[z];`; last = '[z]'; }
    const dur = count / rate, a = audio ? ['-ss', String(arg('from')), '-t', String(dur), '-i', path.resolve(ROOT, arg('audio'))] : ['-f', 'lavfi', '-t', String(dur), '-i', 'anullsrc=r=44100:cl=stereo'];
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...inputs, ...a, '-filter_complex', f.replace(/;$/, ''), '-map', last, '-map', `${k + 1}:a`, '-t', String(dur), '-r', String(fps), '-c:v', 'libx264', '-preset', 'medium', '-crf', arg('crf', '25'), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '128k', '-movflags', '+faststart', file]);
  };
  const parts = [path.join(tmp, 'a.mp4')]; build(parts[0], 0, n, fps, true);
  for (const [i, z] of (arg('slow') || '').split(',').filter(Boolean).entries()) { const gray = z.endsWith('g'), [s, e] = z.replace(/g$/, '').split('-').map(Number), file = path.join(tmp, `s${i}.mp4`); parts.push(file); build(file, Math.round(s * fps), Math.round((e - s) * fps), fps / 2, false, gray); }
  if (parts.length === 1) fs.copyFileSync(parts[0], out); else { const l = path.join(tmp, 'l.txt'); fs.writeFileSync(l, parts.map(x => `file '${x}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', l, '-c', 'copy', '-movflags', '+faststart', out]); }
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(out, `${even(W)}x${even(H)}`, (fs.statSync(out).size / 1e6).toFixed(1) + 'MB');
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });

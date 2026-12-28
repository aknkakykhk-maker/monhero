/* 確認用MP4の再書き出し。ゲームからは呼ばない。使い方は PLAYER.md。 */
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const {createCanvas, GlobalFonts, loadImage, ImageData} = require('@napi-rs/canvas');
require('./game/film.js');
const plan = require('./game/timeline.json');
const file = name => path.join(__dirname, 'game', name);
const [mode, lead, from='0', to=String(plan.duration)] = process.argv.slice(2);
const first = Math.round(Number(from)*plan.fps);
const stop = Math.round(Number(to)*plan.fps);
const cut = Math.round(plan.climax.start*plan.fps);
const end = Math.round(plan.climax.end*plan.fps);
process.stdout.on('error', error => {
  console.error(error.code === 'EPIPE' ? '出力先が終了しました。FFmpeg の表示を確認してください。' : error);
  process.exit(1);
});

// 必要な区間だけ復号し、短編の全コマをメモリーに置かずに渡す。
async function* frames() {
  const {width, height} = plan.climax;
  const video = createCanvas(width,height);
  const ctx = video.getContext('2d', {alpha:false});
  const pixels = new ImageData(width,height);
  const offset = Math.max(cut, first);
  const count = Math.min(stop, end) - offset;
  if (count <= 0) return;
  const child = spawn('ffmpeg', [
    '-v','error','-xerror','-nostdin','-ss',String((offset-cut)/plan.fps),
    '-i',file(plan.climax.file),'-an','-frames:v',String(count),'-f','rawvideo','-pix_fmt','rgba','pipe:1'
  ], {stdio:['ignore','pipe','inherit']});
  const done = once(child,'close');
  let filled=0, sent=0;
  for await (const bytes of child.stdout) {
    let i = 0;
    while (i < bytes.length) {
      const n = Math.min(bytes.length-i, pixels.data.length-filled);
      pixels.data.set(bytes.subarray(i,i+n),filled);
      i+=n;
      filled+=n;
      if (filled===pixels.data.length) {
        ctx.putImageData(pixels,0,0);
        filled=0;
        sent++;
        yield video;
      }
    }
  }
  if ((await done)[0] || sent!==count || filled) throw Error('短編の復号に失敗しました');
}

async function exportFrames() {
  if (process.stdout.isTTY || !['landscape','portrait'].includes(mode) ||
      !['atsu','sorashido'].includes(lead) || !(0<=first && first<stop && stop<=plan.duration*plan.fps)) {
    throw Error('node render.cjs landscape|portrait atsu|sorashido [開始秒 終了秒] の出力を ffmpeg へ渡してください');
  }
  for (const [style,src] of Object.entries(plan.fonts)) {
    fs.accessSync(file(src));
    GlobalFonts.registerFromPath(file(src),style==='bold' ? 'KanonB' : 'KanonR');
  }
  const [w,h] = plan.base[mode];
  const canvas = createCanvas(w*2,h*2);
  const images = new Map();
  const picture = new KanonPicture(canvas,plan,{factory:createCanvas,lead,images});
  const clip = frames();
  for (let i=first;i<stop;i++) {
    const t = i/plan.fps;
    if (i===first || i%8===0) {
      const keys = picture.required(t,1.1,.3);
      for (const key of images.keys()) if (!keys.has(key)) images.delete(key);
      for (const key of keys) if (!images.has(key)) images.set(key,await loadImage(file(plan.art[key].file)));
    }
    const source = (i>=cut && i<end) ? (await clip.next()).value : null;
    picture.render(t,source);
    await new Promise((resolve,reject) => process.stdout.write(canvas.data(),e=>e?reject(e):resolve()));
    if ((i-first)%500===0) console.error('描画中',t.toFixed(2),'秒');
  }
  await clip.next();
}

exportFrames().catch(e=>{console.error(e);process.exitCode=1});

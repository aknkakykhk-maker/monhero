// ビートクエスト第1章の村長の絵(立ち絵と顔)を作る。モッチーの絵に、白いあごひげとまゆげを描き足す(2027-01-02 社長 r1226-912「A あごひげ+まゆげ」「顔アイコンの方もつけてね」)
//   前は画面の側でひげを重ねていて、横に広い画面だとくちばしの上へずれた。絵を1枚にして、ずれないようにする
//   使い方: node tools/image/bq-chief-art.js [--check](--check は、置いてある絵が今の元の絵から作った物と同じかだけを見る)
const fs = require('fs'), path = require('path'), sharp = require('sharp');
const IMG = path.join(__dirname, '../../monster-hero/images');
// 600×600 の立ち絵の上での形(くちばしの下の線は y=205・目は (217,128) と (380,128))
const LINE = 'stroke="#8f7f80" stroke-linejoin="round"', HAIR = 'fill="none" stroke="#c6bdb8" stroke-width="2.6" stroke-linecap="round"';
const SHAPE = `<defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffefa"/><stop offset=".6" stop-color="#f7f3ea"/><stop offset="1" stop-color="#d9d3ca"/></linearGradient></defs>
<path d="M210 199C199 214 197 232 205 247C200 259 205 272 216 277C215 291 226 302 239 303C243 318 256 327 269 325C276 337 287 344 297 356C303 359 307 353 311 345C320 340 328 334 332 325C345 327 358 318 362 303C375 302 385 291 384 277C395 272 400 259 395 247C403 232 401 214 390 199C366 209 334 208 300 208C266 208 234 209 210 199Z" fill="url(#h)" ${LINE} stroke-width="1.8"/>
<path d="M226 224C221 236 222 246 228 256M246 222C240 250 246 276 258 298M274 224C268 256 274 290 288 318M304 226C299 262 302 300 300 334M332 224C336 254 330 284 318 308M356 222C361 248 354 272 343 292M376 224C380 236 378 246 373 256" ${HAIR}/>
<path d="M210 199C234 209 266 208 300 208C334 208 366 209 390 199L392 207C366 218 334 217 300 217C266 217 234 218 208 207Z" fill="#b9a9ad" opacity=".45"/>
<path d="M180 109C184 97 200 90 216 93C230 95 240 101 243 110C232 106 224 105 214 106C202 106 190 110 180 109ZM420 109C416 97 400 90 384 93C370 95 360 101 357 110C368 106 376 105 386 106C398 106 410 110 420 109Z" fill="url(#h)" ${LINE} stroke-width="1.6"/>`;
const ART = [
  { from: 'monsters/mocchi.png', to: 'story-guests/chief_full.webp', put: (w) => `scale(${w / 600})` },
  { from: 'monster-icons/face/mocchi.png', to: 'story-guests/chief_face.webp', put: (w) => `scale(${w / 256}) translate(-117.4 6.8) scale(.822)` }, // 顔の絵の目 (61,112)・(195,112) に合わせる
];
(async () => {
  let bad = 0;
  for (const a of ART) {
    const base = sharp(path.join(IMG, a.from)), { width: w, height: h } = await base.metadata();
    const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g transform="${a.put(w)}">${SHAPE}</g></svg>`);
    const made = await base.ensureAlpha().composite([{ input: svg }]).webp({ lossless: true, effort: 6 }).toBuffer(), to = path.join(IMG, a.to);
    if (process.argv.includes('--check')) { const same = fs.existsSync(to) && Buffer.compare(await sharp(to).raw().toBuffer(), await sharp(made).raw().toBuffer()) === 0; if (!same) bad++; console.log(`${same ? 'OK' : 'NG'} ${a.to}`); }
    else { fs.writeFileSync(to, made); console.log(`${a.to} ${w}x${h} ${made.length}B`); }
  }
  process.exit(bad ? 1 : 0);
})();

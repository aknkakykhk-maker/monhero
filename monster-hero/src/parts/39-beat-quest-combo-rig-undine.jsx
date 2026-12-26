// d25・d52・d53。高さ1024の立ち絵に合わせた座標。
// 顔から腰までを一枚に残し、腕は髪の下で回す。指先の位置も同じ回転で求める。
const BEAT_QUEST_RIG_UNDINE = Object.freeze({
  sp: 'Undine', width: 1024 * 2 / 3, x: 325, top: 9, bottom: 1004, waist: 625, fin: 790,
  spine: [328, 327, 335, 362, 403],
  arms: [
    {
      pivot: [258, 327], tip: [165, 543],
      outline: 'M249 325 Q259 335 273 342 Q257 396 231 454 Q218 511 206 524 L197 524 L188 542 L179 540 L171 545 L157 541 Q154 516 167 481 L196 422 Q229 374 250 321Z',
      under: 'M240 317 L277 338 Q260 398 235 454 Q218 516 207 549 L186 568 Q159 525 176 467 L182 420Z',
      sample: [193, 357, 29, 29],
      socket: 'M248 301 Q235 320 233 341 Q256 354 275 350 L274 315Z',
      cover: 'M222 287 Q242 319 270 340 L266 318 L277 326 L260 275Z',
    },
    {
      pivot: [389, 327], tip: [478, 543],
      outline: 'M371 342 L378 345 Q392 335 399 325 Q410 366 432 399 L469 466 Q489 503 485 543 L470 544 L465 537 L456 541 L446 524 L438 524 Q424 513 413 461 Q396 416 371 339Z',
      under: 'M370 338 L404 312 L472 429 Q492 513 462 581 Q466 551 452 566 Q421 511 410 461 Q384 391 370 338Z',
      erase: 'M461 542 L493 527 L488 579 L451 589Z',
      sample: [432, 347, 31, 41],
      socket: 'M395 301 Q408 320 416 341 Q396 354 368 351 L370 315Z',
      cover: 'M370 319 L370 298 L412 299 Q395 332 378 343 L381 317Z',
    },
  ],
});

// この師弟だけの切り分け。暖機中に各面を一度だけ作り、絵にひも付ける。
// 背後は同じ側の髪の束、肩は腕の上部の模様を使う。顔・首・飾りは描き足さない。
const beatQuestWaterParts = (() => {
  const cache = new WeakMap();
  return (im, rig) => {
    if (cache.has(im)) return cache.get(im);
    // 合体技用の正方形は中央寄せ・血統の倍率込み。原画で代用した場合は倍率なし。
    const baked = im.src.startsWith('blob:');
    const def = baked && monsterArtScaleOf(rig.sp, beatQuestMonImg(rig.sp), 'object-contain', null);
    const scale = im.naturalHeight * (def ? def.scale : 1) / 1024, w = rig.width;
    const ox = (im.naturalWidth - w * scale) / 2 + im.naturalWidth * (def ? def.tx : 0);
    const oy = (im.naturalHeight - 1024 * scale) / 2 + im.naturalHeight * (def ? def.ty : 0);
    const layer = (left, top, width, height, paint) => {
      const cv = document.createElement('canvas');
      cv.width = Math.ceil(width * scale);
      cv.height = Math.ceil(height * scale);
      const c = cv.getContext('2d');
      c.scale(scale, scale);
      c.translate(-left, -top);
      paint(c);
      return [cv, left, top, cv.width / scale, cv.height / scale];
    };
    const whole = (c) => c.drawImage(im, -ox / scale, -oy / scale, im.naturalWidth / scale, im.naturalHeight / scale);
    const patch = (c, [x, y, dx, dy], ...dest) => c.drawImage(im, ox + x * scale, oy + y * scale, dx * scale, dy * scale, ...dest);
    const body = layer(0, 0, w, rig.waist + 8, (c) => {
      whole(c);
      for (const arm of rig.arms) {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        const p = new Path2D(arm.outline);
        c.lineWidth = 3;
        c.stroke(p);
        if (arm.erase) c.fill(new Path2D(arm.erase));
        c.fill(p);
        c.restore();
        c.save();
        c.clip(new Path2D(arm.under));
        const [x, y] = arm.pivot;
        const dir = x < rig.x ? -1 : 1;
        c.translate(x, y);
        c.transform(1, 0, dir * 0.37, 1, 0, 0);
        patch(c, arm.sample, -62, -30, 124, 305);
        c.restore();
        c.save();
        c.clip(new Path2D(arm.socket));
        patch(c, [x + dir * 14 - 5, y + 32, 10, 28], x - 30, y - 30, 60, 60);
        c.restore();
      }
    });
    const arms = rig.arms.map(({ pivot: [x, y], outline, cover }, i) => {
      const left = i ? x - 42 : x - 150;
      const sleeve = layer(left, y - 30, 192, 290, (c) => {
        const dir = i ? 1 : -1;
        c.save();
        c.beginPath();
        c.ellipse(x + dir * 4, y + 8, 16, 24, -dir * 0.35, 0, 2 * Math.PI);
        c.clip();
        patch(c, [x + dir * 16 - 5, y + 44, 10, 19], x - 25, y - 18, 50, 52);
        c.restore();
        c.save();
        c.clip(new Path2D(outline));
        whole(c);
        patch(c, [x + dir * 14 - 5, y + 32, 10, 23], x - 25, y - 20, 50, 40);
        c.restore();
        // 肩口だけをぼかして、腕の角度が変わっても縁が残らないようにする。
        c.globalCompositeOperation = 'destination-in';
        const edge = c.createLinearGradient(x, y - 12, x + dir * 7, y + 17);
        edge.addColorStop(0, 'transparent');
        edge.addColorStop(1, '#000');
        c.fillStyle = edge;
        c.fillRect(left, y - 30, 192, 290);
      });
      const fringe = cover && layer(x - 43, y - 49, 86, 80, (c) => {
        c.clip(new Path2D(cover));
        whole(c);
      });
      return { sleeve, fringe };
    });
    const tail = layer(0, rig.waist, w, 1024 - rig.waist, whole);
    const parts = { body, arms, tail };
    cache.set(im, parts);
    return parts;
  };
})();

// 腕の長さは固定。尾は腰から段階的に角度を増やし、ひれを別に振る。
const beatQuestWaterPose = (g, art, rig, x, foot, h, { arms = [0, 0], rot = 0, tail = 0, fin = 0, flip = false } = {}) => {
  if (!art || !art.im) return [[x - h * 0.15, foot - h * 0.55], [x + h * 0.15, foot - h * 0.55]];
  const { body, arms: cut, tail: [cv, , , w] } = beatQuestWaterParts(art.im, rig);
  const z = h / (rig.bottom - rig.top), mid = (rig.top + rig.bottom) / 2;
  const turn = (u, v, a) => { g.translate(u, v); g.rotate(a); g.translate(-u, -v); };
  g.save();
  g.translate(x, foot - h / 2);
  g.rotate(rot);
  g.scale(flip ? -z : z, z);
  g.translate(-rig.x, -mid);
  g.save();
  const dy = (rig.fin - rig.waist) / 12, k = cv.width / w;
  // 1〜12の和が78。最後の4か所にひれの角度を分け、傾きに応じた分だけ重ねる。
  const angle = (n) => tail * n / 78 + (n >= 9 ? fin / 4 : 0);
  for (let i = 0; i <= 12; i++) {
    const j = Math.min(3, Math.floor(i / 3)), y = rig.waist + dy * i;
    const spine = rig.spine[j] + (rig.spine[j + 1] - rig.spine[j]) * (i / 3 - j);
    turn(spine, y, angle(i));
    const overlap = 1.5 + Math.abs(angle(i + 1)) * 76;
    const sy = i * dy, len = i === 12 ? cv.height / k - sy : dy + overlap;
    g.drawImage(cv, 0, sy * k, cv.width, len * k, 0, y, w, len);
  }
  g.restore();
  g.drawImage(...body);
  const hands = rig.arms.map(({ pivot, tip: [tx, ty] }, i) => {
    const a = arms[i] || 0, [px, py] = pivot;
    g.save();
    turn(px, py, a);
    g.drawImage(...cut[i].sleeve);
    g.restore();
    if (cut[i].fringe) g.drawImage(...cut[i].fringe);
    const u = (px + (tx - px) * Math.cos(a) - (ty - py) * Math.sin(a) - rig.x) * (flip ? -z : z);
    const v = (py + (tx - px) * Math.sin(a) + (ty - py) * Math.cos(a) - mid) * z;
    return [x + u * Math.cos(rot) - v * Math.sin(rot), foot - h / 2 + u * Math.sin(rot) + v * Math.cos(rot)];
  });
  g.restore();
  return hands;
};

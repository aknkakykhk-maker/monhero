// 剣と柄を握る手、長い袖を一枚で抜き、肩当ての下で振る。座標は原画の上200を除いたもの。
const beatQuestEikiParts = (() => {
  const cache = new WeakMap();
  return (im) => {
    if (cache.has(im)) return cache.get(im);
    const z = im.naturalHeight / 1218,
      ox = (im.naturalWidth / z - 1024) * 0.5;
    const layer = (paint) => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(1024 * z);
      c.height = Math.ceil(1218 * z);
      const g = c.getContext('2d');
      g.scale(z, z);
      g.translate(0, 200);
      g.drawImage(im, -ox, -200, im.naturalWidth / z, 1218);
      paint(g);
      return c;
    };
    const arm = new Path2D(
      'M0 247L207 252L207 317L326 197L348 158L362 195L366 164L394 141Q407 133 428 162Q398 210 373 246Q353 370 295 465L255 534L246 541L232 540L239 588L229 605Q234 642 225 659L200 657L198 636L203 614L208 596L202 584L214 561L216 539L194 596L144 702L97 795L59 854L0 899Z',
    );
    const shoulder = new Path2D('M341 13L399 57L425 108L435 108L415 173L408 150L400 159L397 140L380 130L366 101L345 97Z');
    const body = layer((g) => {
      g.globalCompositeOperation = 'destination-out';
      g.fill(arm);
      g.strokeStyle = '#000';
      g.lineWidth = 4;
      g.stroke(arm);
      // 鍔の房と重なる裾のふちを、すぐ内側の同じ布の色で継ぐ。
      g.globalCompositeOperation = 'destination-over';
      g.clip(new Path2D('M248 570Q206 624 196 676L246 688L276 566Z'));
      g.drawImage(im, (ox + 243) * z, 770 * z, 47 * z, 120 * z, 195, 570, 54, 120);
    });
    const sleeve = layer((g) => {
      g.globalCompositeOperation = 'destination-in';
      g.fill(arm);
    });
    const cap = layer((g) => {
      g.globalCompositeOperation = 'destination-in';
      g.fill(shoulder);
    });
    const all = { body, sleeve, cap };
    cache.set(im, all);
    return all;
  };
})();
const beatQuestEikiPose = (g, art, x, y, h, rot, angle) => {
  if (!art) return [x + 0.3 * h, y - 0.6 * h];
  const { body, sleeve, cap } = beatQuestEikiParts(art.im),
    z = h / 1218;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  g.scale(-z, z);
  g.translate(-512, -1018);
  const put = (c) => g.drawImage(c, 0, -200, 1024, 1218);
  put(body);
  g.save();
  g.translate(397, 163);
  g.rotate(angle);
  g.translate(-397, -163);
  put(sleeve);
  g.restore();
  put(cap);
  g.restore();
  const dx = (115 + 394 * Math.cos(angle) + 710 * Math.sin(angle)) * z,
    dy = (-855 - 394 * Math.sin(angle) + 710 * Math.cos(angle)) * z;
  return [x + dx * Math.cos(rot) - dy * Math.sin(rot), y + dx * Math.sin(rot) + dy * Math.cos(rot)];
};

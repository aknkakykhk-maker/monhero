// 花弁と茎を一緒に回す。根元は元の絵の茎どうしが重なる位置に取る。
const beatQuestOboroParts = (() => {
  const saved = new WeakMap();
  return (im) => {
    if (saved.has(im)) return saved.get(im);
    const z = im.naturalWidth / 512,
      def = im.src.startsWith('blob:') && monsterArtScaleOf('Oboro', beatQuestMonImg('Oboro'), 'object-contain', null);
    const k = def ? def.scale : 1;
    const layer = (paint) => {
      const c = document.createElement('canvas');
      c.width = c.height = im.naturalWidth;
      const g = c.getContext('2d');
      g.scale(z, z);
      g.drawImage(im, 256 - 256 / k, 256 - 256 / k, 512 / k, 512 / k);
      paint(g);
      return c;
    };
    const petals = [
      [205, 301, 'M0 142H170L189 261L216 282Q206 300 212 328L203 331L186 314L160 384L0 414Z'],
      [259, 263, 'M157 32H373V177L307 193L279 246L270 264Q260 269 247 264L243 240L160 166Z'],
      [311, 301, 'M307 267L328 247L321 197L374 181L413 147L512 131V414L344 384L328 314L315 331L304 325Q310 309 299 284Z'],
    ].map(([x, y, d]) => [x, y, new Path2D(d)]);
    const body = layer((g) => {
      g.globalCompositeOperation = 'destination-out';
      for (const [x, y, p] of petals) {
        // 両脇は葉とひと続き。軸のすぐ内側に茎の太さぶんだけ元絵を残す。
        g.save();
        g.beginPath();
        g.rect(0, 0, 512, 512);
        if (x === 259) g.rect(237, 258, 42, 30);
        else g.rect(x < 259 ? 193 : 297, 266, 26, 70);
        g.clip('evenodd');
        g.fill(p);
        g.restore();
      }
    });
    const flowers = petals.map(([x, y, p]) => [
      x,
      y,
      layer((g) => {
        g.globalCompositeOperation = 'destination-in';
        g.fill(p);
      }),
    ]);
    const parts = { body, flowers };
    saved.set(im, parts);
    return parts;
  };
})();

const beatQuestOboroPose = (g, art, x, foot, h, rot, angles) => {
  if (!art) return [x, foot - h];
  const { body, flowers } = beatQuestOboroParts(art.im),
    z = h / 428;
  g.save();
  g.translate(x, foot - h * 0.5);
  g.rotate(rot);
  g.scale(z, z);
  g.translate(-256, -256);
  g.drawImage(body, 0, 0, 512, 512);
  flowers.forEach(([a, b, cv], i) => {
    g.save();
    g.translate(a, b);
    g.rotate(angles[i]);
    g.drawImage(cv, -a, -b, 512, 512);
    g.restore();
  });
  g.restore();
  // しずくの着地点も、茎の根元→体の順に回す。
  const t = angles[1],
    u = 3 + 18 * Math.cos(t) + 222 * Math.sin(t),
    v = 8 + 18 * Math.sin(t) - 222 * Math.cos(t);
  return [x + z * (u * Math.cos(rot) - v * Math.sin(rot)), foot - h * 0.5 + z * (u * Math.sin(rot) + v * Math.cos(rot))];
};

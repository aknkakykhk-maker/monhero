// ビートクエスト・3体だけの試着。配信の parts.json には含めず、撮影するページにだけ読む。
const BEAT_QUEST_WEAR_ON = false;

// 立ち絵の元の画素で [中心x, 中心y, 幅, 高さ, 傾き(度)]。装備・ランクの余白は透明度から取る。
// back だけは中心でなく留め具。neck の上端はあごの下。wrist は武器と反対の腕・前足・一本足。
const BEAT_QUEST_WEAR_KIDS = {
  Mocchi: {
    neck: [515, 433, 374, 337, 0], face: [513, 121, 158, 150, 0],
    back: [703, 410, 355, 405, 5], wrist: [795, 585, 109, 88, -12],
    flower: [341, 116, 122, 128, -19], body: [514, 577, 450, 451, 0],
  },
  Tiger: {
    neck: [504, 467, 312, 305, 0], face: [505, 220, 127, 136, 0],
    back: [661, 464, 429, 395, 5], wrist: [610, 742, 99, 85, -4],
    flower: [366, 209, 110, 120, -20], body: [506, 559, 327, 328, 0],
  },
  Suezo: {
    neck: [580, 799, 184, 164, 0], face: [579, 305, 156, 142, 0],
    back: [795, 713, 385, 349, 1], wrist: [580, 911, 130, 90, 0],
    flower: [389, 365, 136, 145, -17], body: [580, 860, 286, 300, 0],
  },
};

function beatQuestWear(sp, base, gear, time = 0, layers = null) {
  if (!BEAT_QUEST_WEAR_ON || !Object.hasOwn(BEAT_QUEST_WEAR_KIDS, sp) || !gear) return base;
  const K = BEAT_QUEST_WEAR_KIDS[sp], width = base.naturalWidth || base.width, height = base.naturalHeight || base.height;
  const canvas = (w, h) => {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    return cv.getContext('2d');
  };
  const behind = canvas(width, height), front = canvas(width, height);
  // 透明な余白を除き、縦の細い帯ごとに体の丸みに沿わせる。絵の加工は装備だけ。
  function fit(im, w, h, bend) {
    const s = canvas(im.width, im.height);
    s.drawImage(im, 0, 0);
    const data = s.getImageData(0, 0, im.width, im.height).data;
    let l = im.width, r = 0, t = im.height, b = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 8) continue;
      const x = (i >> 2) % im.width, y = Math.floor((i >> 2) / im.width);
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
    }
    const p = canvas(w, h);
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w, d = bend * (2 * u - 1) ** 2;
      p.drawImage(im, l + x / w * (r - l + 1), t, (r - l + 1) / w, b - t + 1, x, bend - d, 1, h - bend);
    }
    // 丸みの両端と下側を落とす。影にも装備の透明度を使う。
    p.globalCompositeOperation = 'source-atop';
    const g = p.createLinearGradient(0, 0, w, h * 0.3);
    g.addColorStop(0, '#23163955'); g.addColorStop(0.4, '#23163900'); g.addColorStop(1, '#23163966');
    p.fillStyle = g; p.fillRect(0, 0, w, h);
    return p.canvas;
  }
  function put(name, point, bend, split) {
    if (!gear[name]) return;
    const [x, y, w, h, angle] = point, pic = fit(gear[name], w, h, bend);
    const cape = name === 'chest-mantle';
    if (split) {
      behind.save(); behind.translate(x, y); behind.rotate(angle * Math.PI / 180);
      // 留め具は固定。息よりわずかに遅れて、背中の布だけ最大2度なびく。
      if (cape) behind.rotate(0.035 * Math.sin((time - 120) * 2 * Math.PI / 3100));
      behind.drawImage(pic, -w * (cape ? 0.21 : 0.5), -h * (cape ? 0.24 : 0.5));
      behind.restore();
      if (layers && cape) {
        layers.cloth = canvas(width, height);
        layers.cloth.drawImage(behind.canvas, 0, 0);
      }
      // 留め具の縁はひだに沿って薄くする。切断面そのものに影を落とさない。
      const p = pic.getContext('2d');
      p.globalCompositeOperation = 'destination-in';
      p.fillStyle = split(p, w, h); p.fillRect(0, 0, w, h);
    }
    const ctx = front;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle * Math.PI / 180);
    ctx.translate(-w * (cape ? 0.21 : 0.5), -h * (cape ? 0.24 : 0.5));
    ctx.shadowColor = 'rgba(40,15,53,0.48)';
    ctx.shadowBlur = Math.max(3, w * 0.022); ctx.shadowOffsetY = w * 0.018;
    ctx.drawImage(pic, 0, 0); ctx.restore();
  }
  function fade(g, lo, hi) {
    g.addColorStop(lo, '#0000'); g.addColorStop(hi, '#000');
    return g;
  }
  // マントは背中へ。肩に乗るひだと留め具だけ手前に返す。
  put('chest-mantle', K.back, 0, (p, w, h) =>
    fade(p.createRadialGradient(w * 0.21, h * 0.24, w * 0.205, w * 0.21, h * 0.24, 0), 0, 0.24));
  put('chest-vest', K.body, 19);
  // あご・腕の奥を通る鎖は後ろへ。手前の鎖と飾りは胸の上。
  put('chest-pendant', K.neck, 21, (p, w, h) =>
    fade(p.createRadialGradient(w / 2, -h * 0.94, h * 1.25, w / 2, -h * 0.94, h * 1.34), 0, 1));
  put('chest-mask', K.face, 8);
  put('charm-flower', K.flower, 6);
  put('arm-bangle', K.wrist, 6, (p, w, h) =>
    fade(p.createRadialGradient(w / 2, -h * 0.42, h * 0.87, w / 2, -h * 0.42, h * 0.90), 0, 1));
  const [x, y, w, , a] = K.wrist;
  put('arm-gauntlet', [x, y + w * 0.28, w, Math.round(w * 1.42), a + 140], 6);
  // 元画像と等寸の一時面だけを返す。戦闘側の息・姿勢・技・被弾・転倒の変換が1回で全層にかかる。
  if (layers) {
    layers.body = canvas(width, height);
    layers.body.drawImage(base, 0, 0);
    layers.body.drawImage(front.canvas, 0, 0);
    layers.front = front.canvas;
  }
  behind.drawImage(base, 0, 0);
  behind.drawImage(front.canvas, 0, 0);
  return behind.canvas;
}

// 技の切り分けで、布の端が胴の幅に入ると目や手の位置まで変わる。体の範囲は装備前のままにする。
// 背中の布は、体の変換がかかった所で、体の部品より先に出す。
function beatQuestWearPose(sp, base, gear) {
  if (!BEAT_QUEST_WEAR_ON || !Object.hasOwn(BEAT_QUEST_WEAR_KIDS, sp) || !gear?.['chest-mantle']) return null;
  const layers = {}, K = BEAT_QUEST_WEAR_KIDS[sp];
  beatQuestWear(sp, base, gear, 0, layers);
  const box = BEAT_QUEST_GRIP_KIDS[sp].box;
  if (sp !== 'Tiger') {
    const [x, y, w, h] = K.back;
    const left = Math.floor(x - w * 0.27), top = Math.floor(y - h * 0.29);
    const tw = w + 50, th = h + 46;
    MSX_FX_TEX.bqWearCloth = [tw, th, g => g.drawImage(layers.cloth.canvas, -left, -top)];
    const k = sp === 'Suezo' ? 1024 / base.naturalWidth : 1;
    return {
      art: { im: layers.body.canvas, r: box },
      back(c) { c.img('bqWearCloth', left * k, top * k, tw * k, th * k, [0, 0, 1, 1]); },
    };
  }

  // ライガーの横姿は正面の1枚を使わない。元絵から毛色を読み、既存の頭・肩・前足の動きに合わせる。
  const side = beatQuestTigerSide, kit = side.kitOf, draw = side.draw;
  side.kitOf = (X, o, id, skin) => kit(X, id === sp ? { ...o, im: base, r: box } : o, id, skin);
  const parts = {};
  for (const [key, name] of Object.entries({ neck: 'chest-pendant', back: 'chest-mantle', face: 'chest-mask', flower: 'charm-flower', wrist: 'arm-bangle' })) {
    const part = {};
    beatQuestWear(sp, base, { [name]: gear[name] }, 0, part);
    parts[key] = part.front;
  }
  side.draw = (g, C, pose, opt = {}) => {
    if (opt.only) return draw(g, C, pose, opt);
    const [hx, hy, hr] = pose.head, [sx, sy] = pose.S;
    const put = (key, x, y, angle, scale = 1, im = parts[key]) => {
      const [u, v] = K[key];
      g.save(); g.translate(x, y); g.rotate(angle); g.scale(-scale, scale);
      g.drawImage(im, -u, -v); g.restore();
    };
    const turning = pose.front && opt.front;
    const shoulder = turning ? [sx - 104, sy - 85] : [sx - 40, sy - 102];
    put('back', ...shoulder, 0.68, 1.1, layers.cloth.canvas);
    draw(g, C, pose, { ...opt,
      wear(n, leg) {
        if (n !== 'fN') return;
        const [[u, v], [x, y]] = leg.slice(1);
        put('wrist', x, y - 20, Math.atan2(y - v, x - u) - Math.PI / 2, 1.08);
      },
      rider: () => ({
        arm() {
          // たてがみが肩までかぶさるので、その上に鎖と留め具を出す。
          put('neck', hx - 38, sy - 57, -0.50, 0.73);
          put('back', ...shoulder, 0.68, 0.92);
          put('face', hx + 83, hy - 107, hr + 0.4, 0.72);
          put('flower', hx - 44, hy - 132, hr, 0.92);
        },
      }),
    });
    // 振り向く数コマだけは正面の頭を描いて途中で戻る。額と花はその頭に含まれる。
    if (turning) {
      put('neck', hx + 14, sy - 34, -0.18, 0.86);
      put('back', ...shoulder, 0.3, 0.92);
    }
  };
  return null;
}

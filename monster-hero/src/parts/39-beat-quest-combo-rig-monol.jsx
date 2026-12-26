// モノリス。原画の上端から43が天面。正面から見て奥の角は左右に50ずつ内側にある。
const beatQuestMonolKit = (K) => {
  const { g, X } = K;
  return (o, x, foot, h, { skin = 'im', rot = 0, flip = false, a = 1, mid = 0, yaw = 0, shine = 0, reflect = null } = {}) => {
    if (!o || a <= 0 || h <= 0) return;
    const im = X.skin(o, skin), r = o.r, u = im.width / (o.im.naturalWidth || o.im.width), z = h / 932;
    const turn = Math.max(-0.46, Math.min(0.46, yaw)), d = 340 * Math.sin(turn), side = Math.abs(d) - 50;
    const paint = (y, n) => g.drawImage(im, r[0] * u, (r[1] + y * r[3] / 932) * u, r[2] * u, n * r[3] / 932 * u, -303, y, 606, n);
    g.save(); g.globalAlpha *= Math.min(1, a); g.translate(x, foot - h * mid); g.rotate(rot); g.translate(0, h * mid);
    g.scale((flip ? -1 : 1) * z * r[2] / r[3] * 932 / 606, z); g.translate(0, -932);
    if (!turn) paint(0, 932);
    else {
      // 奥の角が手前の縁を越えると側面が見える。天面の手前の辺は正面と共有する。
      g.transform(Math.cos(turn), -0.05 * Math.sin(turn), 0, 1, -d / 2, 0);
      if (side > 0) {
        g.save(); if (d < 0) g.scale(-1, 1);
        const edge = 299 + side, tone = g.createLinearGradient(297, 0, edge, 0);
        tone.addColorStop(0, '#684265'); tone.addColorStop(0.13, '#352b49'); tone.addColorStop(1, '#101325');
        g.beginPath(); g.moveTo(296, 44); g.lineTo(edge, 3); g.lineTo(edge, 876); g.lineTo(296, 920); g.closePath();
        g.fillStyle = tone; g.fill(); g.strokeStyle = '#090914'; g.lineWidth = 4; g.stroke(); g.restore();
      }
      g.save(); g.transform(1, 0, -d / 43, 1, d, 0); paint(0, 44); g.restore();
      paint(43, 889);
    }
    if (reflect || shine > 0) {
      g.save(); g.translate(0, 486); g.scale(582, 582);
      g.beginPath(); g.rect(-0.5, -0.741, 1, 1.482); g.clip();
      if (reflect) { g.save(); reflect(g); g.restore(); }
      if (shine > 0) {
        const p = 0.82 * Math.sin(turn), beam = g.createLinearGradient(p - 0.14, -0.24, p + 0.14, 0.24);
        beam.addColorStop(0, '#badbff00'); beam.addColorStop(0.46, '#cddaff42'); beam.addColorStop(0.49, '#fff4fe99');
        beam.addColorStop(0.52, '#f7faff44'); beam.addColorStop(1, '#aadfff00');
        g.globalAlpha *= Math.min(1, shine); g.fillStyle = beam; g.fillRect(-0.5, -0.75, 1, 1.5);
      }
      g.restore();
    }
    g.restore();
  };
};

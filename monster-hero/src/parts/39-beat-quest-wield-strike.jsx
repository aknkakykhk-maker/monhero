// ── ビートクエスト: 28体の武器の技で、持っている武器が「一撃」を見せる(公開の印 BEAT_QUEST_ALL31_ON の間だけ・体験版の3体は通らない) ──
// 体の動き(振り付け)はそのまま。当たりの瞬間に合わせて、持っている武器と同じ絵が光をまとって現れ、種類ごとの動きで当てる
//   剣・斧・槌・鎌など … 上から振りぬく(刃の跡が残る)/ 槍 … まっすぐ突く / 拳当て … 3回続けて突く / 弓・大砲 … そばに構えて撃つ / 杖・鈴・笛など … 掲げて光の輪を放つ
//   舞台へは、効果の重ね(39-beat-quest-aura.jsx の beatQuestAuraOf)と同じ口で渡す。aura が無い技でも、これだけで重ねられる
const BEAT_QUEST_STRIKE_KIND = Object.freeze({ swing: 'cut', thrust: 'stab', cast: 'ray', raise: 'ray', shoot: 'shot', fire: 'shot', punch: 'jab' });
const beatQuestStrikeOf = async (x, arm, layer) => {
  if (!arm || !/^wa:/.test(String(x.techId || ''))) return layer; const K0 = BEAT_QUEST_WIELD_KIDS[arm.sp], F = BEAT_QUEST_WIELD_FORMS[arm.form], im = K0 && F && await BEAT_QUEST_WIELD.img(arm.art); if (!im) return layer;
  const PX = 300, S = beatQuestWieldStraight(im, arm.form, K0, PX / Math.max(0.4, F.len * K0.size)), W0 = S.cv.width, H0 = S.cv.height, kind = arm.form === 'gauntlet' ? 'jab' : BEAT_QUEST_STRIKE_KIND[F.swing] || 'cut'; // 長さ PX の1枚。握る所(gx, gy)で回す
  MSX_FX_TEX.aqStrike = [W0, H0, (c) => c.drawImage(S.cv, 0, 0)]; MSX_FX_TEX.aqStrikeG = [W0 + 40, H0 + 40, (c) => { c.filter = 'blur(9px)'; c.drawImage(S.cv, 20, 20); c.filter = 'none'; c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, W0 + 40, H0 + 40); }];
  const om = beatQuestOmenOf(arm.sp), C = om ? om.glow : '#fff0b0', R = Math.PI / 180, tex = ['aqStrike', 'aqStrikeG', 'orb', 'halo', 'flat', 'ring'];
  // 武器1本。p 握る所・an 向き(度・0 = 相手の方・-90 = 真上)・L 長さ・d 相手の側(1 = 右)
  const put = (c, p, an, L, d, a, hot = 0.5) => { if (a <= 0.01) return; const z = L / PX; c.save(); c.translate(p[0], p[1]); c.scale(d, 1); c.rotate(an * R); c.scale(z, z); const a0 = c.a, tag = c.tint; c.add = 1; c.a = a0 * a * 0.8; c.tint = msxFxTint(C); c.img('aqStrikeG', -S.gx - 20, -S.gy - 20, W0 + 40, H0 + 40); c.add = 0; c.tint = tag; c.a = a0 * a; c.img('aqStrike', -S.gx, -S.gy, W0, H0); if (hot > 0) { c.add = 1; c.a = a0 * a * hot; c.img('aqStrike', -S.gx, -S.gy, W0, H0); c.add = 0; } c.a = a0; c.restore(); };
  const RF = (W0 - S.gx) / PX; /* 握る所から先までの割合(槍や杖は、まん中を握る) */ const tip = (p, an, L0, d, f = 0.94, L = L0 * RF) => [p[0] + d * Math.cos(an * R) * L * f, p[1] + Math.sin(an * R) * L * f];
  // 光の跡: 点の並び(古い → 新しい)
  const trail = (c, P, w, a, col = C) => { if (P.length < 2 || a <= 0.01) return; c.add = 1; msxStrip(c, P, 1, w * 2.6, 'halo', 0, a * 0.8, col); msxStrip(c, P, 0.5, w * 0.8, 'halo', 0, a); c.add = 0; };
  const flare = (c, x, y, q, z, an = null) => { if (q < 0 || q > 260) return; const g = msxO3(q / 60), f = 1 - msxPr(q, 60, 200); c.add = 1; msxPic(c, 'orb', x, y, z * 1.5 * g, f * 0.7, 0, 1, 1, C); if (an != null) { const u = [Math.cos(an), Math.sin(an)], L = z * (0.7 + 1.1 * g); msxStrip(c, [[x - u[0] * L, y - u[1] * L], [x, y], [x + u[0] * L, y + u[1] * L]].slice(0, 2), 0.5, z * 0.16 * f, 'halo', 0, f, ''); msxStrip(c, [[x, y], [x + u[0] * L, y + u[1] * L]], z * 0.16 * f, 0.5, 'halo', f, 0, ''); } c.add = 0; };
  const draw = (c, V) => {
    if (!V.hit) return; const q = V.q, a = V.at(V.sd), o = V.at(V.od), d = Math.sign(o.x - a.x) || (V.sd[0] === 'A' ? 1 : -1), L = Math.max(o.h * 0.62, Math.min(o.h * 1.0, F.len * K0.size * a.h * 1.35)), ex = o.x, ey = o.y - o.h * 0.5; // 相手が飛んでも、当てた場所に残す
    if (kind === 'cut') {
      if (q < -170 || q > 330) return; const ang = (t) => (t < -60 ? msxLp(-104, -122, msxEz(msxPr(t, -170, 110))) : t < 45 ? msxLp(-122, 34, Math.pow(msxPr(t, -60, 105), 1.5)) : 34 + 10 * msxO3(msxPr(t, 45, 200))), p = [ex - d * (L * RF * 0.62 + o.w * 0.06), ey + L * 0.10], al = msxCl((q + 170) / 60) * (1 - msxPr(q, 150, 170));
      const T = []; for (let i = 9; i >= 0; i--) { const t = Math.min(q, 60) - i * 9; if (t > -70) T.push(tip(p, ang(t), L, d, 0.80)); } trail(c, T, L * 0.24, q > -60 ? 1 - msxPr(q, 60, 190) : 0); put(c, p, ang(q), L, d, al, q < 0 ? 0.55 : 0.3); flare(c, ex, ey, q, o.h * 0.42, d > 0 ? 0.62 : Math.PI - 0.62);
    } else if (kind === 'stab') {
      if (q < -190 || q > 330) return; const s = q < -70 ? -0.34 * msxEz(msxPr(q, -190, 120)) : q < 20 ? msxLp(-0.34, 0.62, Math.pow(msxPr(q, -70, 90), 1.8)) : 0.62 - 0.12 * msxEz(msxPr(q, 120, 200)), G = (v) => [ex - d * (L * (RF + 0.42)) + d * L * v, ey + L * 0.05], p = G(s), al = msxCl((q + 190) / 60) * (1 - msxPr(q, 150, 170)), t = tip(p, -5, L, d);
      if (q > -70) trail(c, [tip(G(-0.34), -5, L, d), t], L * 0.10, 1 - msxPr(q, 40, 170)); put(c, p, -5, L, d, al, 0.45); flare(c, t[0], t[1], q, o.h * 0.36, d > 0 ? -0.08 : Math.PI + 0.08);
    } else if (kind === 'jab') {
      const J = [[-190, 0.16, -0.14], [-95, -0.16, 0.12], [0, 0, 0]]; for (const [t, dy, r] of J) { const k = q - t; if (k < -80 || k > 230) continue; const s = k < 0 ? msxLp(-0.55, 0, Math.pow(msxPr(k, -80, 80), 1.7)) : -0.5 * msxEz(msxPr(k, 50, 170)), z = L * 0.6, p = [ex - d * (z * 0.85 - z * s * 1.6), ey + o.h * dy]; put(c, p, r * 60, z, d, msxCl((k + 80) / 40) * (1 - msxPr(k, 90, 130)), 0.4); if (k > -50) trail(c, [[p[0] - d * z * 0.9, p[1]], [p[0] + d * z * 0.4, p[1]]], z * 0.22, 1 - msxPr(k, 0, 130)); flare(c, ex, ey + o.h * dy, k, o.h * (t ? 0.24 : 0.36)); }
    } else {
      const shot = kind === 'shot', b = [a.x - (a.p.x || 0) + d * a.w * 0.40, a.y - a.h * 0.62], l = L * 0.9, al = msxCl((q + 420) / 110) * (1 - msxPr(q, 300, 220)); if (q < -420 || q > 520) return; const kick = shot ? 0.12 * msxDec(q, -70, 240) : 0, an = shot ? (arm.form === 'bow' ? -90 : -4) - 40 * kick : msxLp(-58, -88, msxEz(msxPr(q, -420, 260))) + 34 * msxEnv(q, -90, 260, 70, 200), p = [b[0] - d * l * kick, b[1] + (shot ? 0 : l * 0.34) + Math.sin(q / 90) * 2], m = shot ? (arm.form === 'bow' ? [p[0] + d * l * 0.12, p[1]] : tip(p, an, l, d)) : tip(p, an, l, d);
      const u = msxPr(q, -420, 330); c.add = 1; if (q < -70) for (let i = 0; i < 9; i++) { const v = msxFr(q / 330 + i / 9 + 9), r = l * 0.7 * (1 - v), w = i * 2.4; msxPic(c, 'orb', m[0] + Math.cos(w) * r, m[1] + Math.sin(w) * r, l * 0.10 * (0.5 + v), v * u, 0, 1, 1, C); } msxPic(c, 'orb', m[0], m[1], l * (0.35 + 0.45 * u), 0.8 * u * (1 - msxPr(q, -30, 220)), 0, 1, 1, C); c.add = 0;
      put(c, p, an, l, d, al, 0.35 + 0.35 * msxDec(q, -80, 260));
      if (q > -80 && q < 180) { const e = msxPr(q, -80, 75), w = l * (shot ? 0.12 : 0.17) * (1 - msxPr(q, 20, 150)), t = msxMix2(m, [ex, ey], msxO3(e)), s = msxMix2(m, [ex, ey], msxEz(msxPr(q, -30, 110))); trail(c, [s, msxMix2(s, t, 0.5), t], w, 1); }
      if (!shot) for (let i = 0; i < 2; i++) { const v = (q + 80 - i * 90) / 420; if (v > 0 && v < 1) { c.add = 1; msxPic(c, 'ring', m[0], m[1], l * (0.3 + 1.3 * msxO3(v)), 0.7 * (1 - v), 0, 1, 1, C); c.add = 0; } }
      flare(c, ex, ey, q, o.h * 0.36, shot ? Math.atan2(ey - m[1], ex - m[0]) : null);
    }
  };
  const base = layer || { bare: true, se: [], ids: [], team: false, end: 0, tex: [], cam() {}, mate: () => 1, shade: () => 1, dim: () => 0, back() {}, front() {} };
  return Object.assign(Object.create(base), { tex: [...new Set([...(base.tex || []), ...tex])], front(c, V) { draw(c, V); base.front(c, V); }, strike: true });
};

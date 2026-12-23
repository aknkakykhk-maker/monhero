// 円盤石の再生の演出の見本(本体にはまだ入れない)。時刻 t(ミリ秒)だけで絵が決まるので、途中で押しても最後の形へ飛ばせる。
//   溜め 0〜920(彫りの溝を光が昇る) → 息をのむ 920〜1080(暗転) → 解き放つ 1080 → 現れる 1100〜1650 → 結果 1650〜2000
//   使う絵は images/home/temple-altar.webp とモンスターの絵だけ。モンスターは大きさと明るさだけを変え、体は動かさない
(function (g) {
  const TAU = Math.PI * 2, CL = (v) => Math.max(0, Math.min(1, v)), seg = (t, a, b) => CL((t - a) / (b - a));
  const eo = (v) => 1 - Math.pow(1 - v, 3), ei = (v) => v * v * v, back = (v) => 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2);
  const mk = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const load = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ng; i.src = src; });
  const CX = 822, CY = 472, R0 = 412, G = 420; // 絵(1600)の中の円盤石の中心と半径 / 溝の光を描く升
  const TONE = [['#bfeaff', '#5cc0ff'], ['#ffeaa0', '#ffb52e'], ['#ffffff', '#ff9ad8']];
  const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const HOLD = 600; // いちばん珍しいときだけ、溜めを延ばす
  g.DiscRiteProto = async (host, o) => {
    const { W, H, base, mon, name, rows, tier = 0 } = o;
    const s = Math.max(W * .465 / R0, H * .40 / 1000 * .62), art = 1600 * s, dcx = W / 2, dcy = Math.min(CY * s, H * .25), ox = dcx - CX * s, oy = dcy - CY * s, R = R0 * s;
    const feet = dcy + R * 1.5, mh = R * 1.55;
    host.innerHTML = `<div class="dr-cam"><img class="dr-art" src="${base}images/home/temple-altar.webp"></div><div class="dr-dim"></div><div class="dr-foot"></div><div class="dr-cam dr-cam2"><canvas class="dr-gl"></canvas></div><canvas class="dr-fx dr-back"></canvas><div class="dr-shadow"></div><img class="dr-mon" src="${mon}"><img class="dr-mon dr-lit" src="${mon}"><canvas class="dr-fx dr-front"></canvas><div class="dr-flash"></div>
      <div class="dr-res"><div class="dr-name">${name}<small>誕生</small></div><div class="dr-stats">${rows.map(([l, v, d]) => `<div class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}${Math.abs(d) && d >= rows.best ? ' max' : ''}"><i>${l}</i><b>${v}</b><u>${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d)}</u></div>`).join('')}</div><button class="dr-btn">一覧へ戻る</button></div>`;
    const el = (q) => host.querySelector(q), cam = el('.dr-cam'), cam2 = el('.dr-cam2'), foot = el('.dr-foot'), gl = el('.dr-gl'), dim = el('.dr-dim'), bk = el('.dr-back'), fr = el('.dr-front'), mo = [...host.querySelectorAll('.dr-mon')], res = el('.dr-res'), fl = el('.dr-flash'), sh = el('.dr-shadow');
    cam.style.cssText = cam2.style.cssText = `left:${ox}px;top:${oy}px;width:${art}px;height:${art}px;transform-origin:${CX / 16}% ${CY / 16}%`;
    gl.width = gl.height = G; gl.style.cssText = `left:${(CX - R0) / 16}%;top:${(CY - R0) / 16}%;width:${R0 / 8}%;height:${R0 / 8}%`;
    const DP = Math.min(1.5, g.devicePixelRatio || 1); for (const c of [bk, fr]) { c.width = W * DP; c.height = H * DP; }
    for (const m of mo) m.style.cssText = `left:${W / 2 - mh * .6}px;top:${feet - mh}px;width:${mh * 1.2}px;height:${mh}px`;
    sh.style.cssText = `left:${W / 2 - mh * .42}px;top:${feet - mh * .07}px;width:${mh * .84}px;height:${mh * .13}px`;
    const img = await load(`${base}images/home/temple-altar.webp`);
    // 彫りの溝だけを拾う(絵の暗い所)。絵は変えず、上に光だけを重ねる
    const stone = mk(G), kx = stone.getContext('2d', { willReadFrequently: true }); kx.imageSmoothingQuality = 'high'; kx.drawImage(img, CX - R0, CY - R0, R0 * 2, R0 * 2, 0, 0, G, G);
    const d = kx.getImageData(0, 0, G, G), p = d.data, mask = mk(G), mx = mask.getContext('2d');
    for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const i = (y * G + x) * 4, r = Math.hypot(x - G / 2, y - G / 2) / (G / 2), l = p[i] * .5 + p[i + 1] * .4 + p[i + 2] * .1; p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = 255 * CL((112 - l) / 38) * CL((.79 - r) / .02); }
    mx.putImageData(d, 0, 0);
    const tint = (col) => { const c = mk(G), x = c.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; if (tier === 2) { const cg = x.createConicGradient(0, G / 2, G / 2);['#ff8fa0', '#ffe08a', '#a0f5b0', '#8ad2ff', '#d0a8ff', '#ff8fa0'].forEach((k, i) => cg.addColorStop(i / 5, k)); x.fillStyle = cg; } else x.fillStyle = col; x.fillRect(0, 0, G, G); return c; };
    const lit = tint(TONE[tier][0]), half = mk(G / 6), soft = mk(G / 14); { const im = tint(TONE[tier][1]); half.getContext('2d').drawImage(im, 0, 0, G / 6, G / 6); const x = soft.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(half, 0, 0, G / 14, G / 14); } // にじみ = 小さく写して引き伸ばす(blur を使わない)
    const gx = gl.getContext('2d'), tmp = mk(G), tx = tmp.getContext('2d'), hold = tier === 2 ? HOLD : 0, T1 = 920 + hold, T2 = T1 + 160, END = T2 + 920;
    const shard = Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU + rnd(i) * .3, q = .5 + rnd(i + 9) * .4, z = 4 + Math.pow(rnd(i + 5), 2.4) * 17; return { a, q, z, sp: .8 + rnd(i + 3) * 1.1, rot: (rnd(i + 7) - .5) * 9, pts: [0, 1, 2, 3, 4].map((k) => { const b = k / 5 * TAU, r = .45 + rnd(i * 5 + k) * .55; return [Math.cos(b) * r * 1.35, Math.sin(b) * r * .8]; }) }; });
    const render = (t) => {
      t = Math.min(t, END + 60000);
      const c1 = seg(t, 0, T1), hush = seg(t, T1, T1 + 70) * (1 - seg(t, T2 - 20, T2 + 10)), burst = t >= T2, tb = t - T2, b = seg(tb, 0, 520);
      // 寄る → 一瞬つめる → 引く
      const z = burst ? 1 + .15 * Math.pow(1 - seg(tb, 0, 420), 3) : 1 + .07 * ei(c1) + .1 * hush, k = burst ? 5 * Math.pow(1 - seg(tb, 0, 260), 2) : 1.6 * ei(c1) * (1 - hush);
      cam.style.transform = cam2.style.transform = `translate(${Math.sin(t * .11) * k}px,${Math.cos(t * .13) * k}px) scale(${z})`;
      foot.style.opacity = eo(seg(tb, 200, 620));
      dim.style.opacity = burst ? .5 - .2 * seg(tb, 300, 800) : .12 + .56 * c1 + .24 * hush;
      // 溝の光: 下から上へ。先頭がいちばん明るい
      gx.clearRect(0, 0, G, G); const rise = burst ? 1 : eo(seg(t, 40, T1 * .94)), pow = burst ? 1 - .62 * seg(tb, 200, 900) : 1 - .55 * hush;
      tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, G, G); tx.imageSmoothingQuality = 'high'; tx.drawImage(soft, -5, -5, G + 10, G + 10); tx.drawImage(half, 0, 0, G, G); tx.drawImage(lit, 0, 0);
      tx.globalCompositeOperation = 'destination-in'; const y = G * (1.02 - rise * 1.12), gr = tx.createLinearGradient(0, y - 6, 0, y + 54); gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#000'); tx.fillStyle = gr; tx.fillRect(0, 0, G, G);
      gx.globalAlpha = pow; gx.drawImage(tmp, 0, 0);
      if (rise < 1) { gx.globalCompositeOperation = 'source-over'; gx.globalAlpha = 1; tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, G, G); tx.drawImage(mask, 0, 0); tx.globalCompositeOperation = 'destination-in'; const g2 = tx.createLinearGradient(0, y - 4, 0, y + 74); g2.addColorStop(0, '#0000'); g2.addColorStop(.2, '#000'); g2.addColorStop(1, '#0000'); tx.fillStyle = g2; tx.fillRect(0, 0, G, G); gx.drawImage(tmp, 0, 0); gx.globalAlpha = 1; }
      const X = bk.getContext('2d'), F = fr.getContext('2d'); for (const c of [X, F]) { c.setTransform(DP, 0, 0, DP, 0, 0); c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; }
      const [c0, cA] = TONE[tier], col = (i) => tier === 2 ? ['#ff9aa8', '#ffe08a', '#a4f5b6', '#94d6ff', '#d5b4ff'][i % 5] : i % 3 ? cA : c0;
      const dia = (c, x, yy, r, q = 2.1) => { c.beginPath(); c.moveTo(x, yy - r * q); c.lineTo(x + r, yy); c.lineTo(x, yy + r * q); c.lineTo(x - r, yy); c.fill(); };
      if (!burst) { // 魂の欠片が円盤石へ吸い込まれる
        for (let i = 0; i < 26 + tier * 10; i++) { const st = rnd(i) * T1 * .72, L = seg(t, st, st + 420); if (L <= 0 || L >= 1) continue; const a = rnd(i + 40) * TAU, q = ei(L), r = (1.75 - 1.2 * q) * R, sw = a + q * 1.1; F.globalAlpha = Math.sin(L * Math.PI) * .95; F.fillStyle = col(i); const x = dcx + Math.cos(sw) * r, yy = dcy + Math.sin(sw) * r * 1.1; F.save(); F.translate(x, yy); F.rotate(sw + Math.PI / 2 + .5); dia(F, 0, 0, 1.6 + rnd(i + 80) * 1.6, 2 + 5 * q); F.restore(); }
      } else {
        // 光の柱と放射(後ろ) → 足元の輪
        const ray = seg(tb, 0, 160) * (1 - seg(tb, 420, 1300) * (tier ? .55 : .8)), n = 14 + tier * 4;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + tb * .00012, w = .035 + rnd(i) * .06, L = R * (1.7 + rnd(i + 3) * 1.4) * eo(seg(tb, 0, 300)); const g1 = X.createRadialGradient(dcx, dcy + R * .5, R * .2, dcx, dcy + R * .5, L); g1.addColorStop(0, col(i)); g1.addColorStop(1, '#0000'); X.globalAlpha = ray * (.22 + .2 * rnd(i + 6)); X.fillStyle = g1; X.beginPath(); X.moveTo(dcx, dcy + R * .5); X.arc(dcx, dcy + R * .5, L, a - w, a + w); X.fill(); }
        const pil = 1 - seg(tb, 60, 560); if (pil > 0) { const w = R * (.25 + .75 * eo(seg(tb, 0, 140))) * (.35 + .65 * pil), g1 = X.createLinearGradient(dcx - w, 0, dcx + w, 0); g1.addColorStop(0, '#0000'); g1.addColorStop(.5, c0); g1.addColorStop(1, '#0000'); X.globalAlpha = pil * .85; X.fillStyle = g1; X.fillRect(dcx - w, 0, w * 2, feet); }
        for (let i = 0; i < 2 + (tier ? 1 : 0); i++) { const q = eo(seg(tb, i * 90, 620 + i * 130)); if (q <= 0 || q >= 1) continue; X.globalAlpha = (1 - q) * .9; X.strokeStyle = c0; X.lineWidth = 7 * (1 - q) + .5; X.beginPath(); X.ellipse(dcx, feet - 6, R * (.3 + 1.5 * q), R * (.3 + 1.5 * q) * .24, 0, 0, TAU); X.stroke(); }
        // 砕けた石のかけら(円盤石の絵の切れはし)
        for (const q of shard) { const L = seg(tb, 0, 760); if (L >= 1) break; const r = R * q.q + R * q.sp * eo(L) * 1.05, x = dcx + Math.cos(q.a) * r, yy = dcy + Math.sin(q.a) * r + 260 * L * L; F.save(); F.globalCompositeOperation = 'source-over'; F.globalAlpha = 1 - ei(L); F.translate(x, yy); F.rotate(q.rot * L); const zz = q.z * (1.1 - .4 * L); F.beginPath(); q.pts.forEach(([a, bb], i) => F[i ? 'lineTo' : 'moveTo'](a * zz, bb * zz)); F.closePath(); F.save(); F.clip(); F.drawImage(img, CX - 60 + q.a * 8, CY + 90, 90, 90, -zz, -zz, zz * 2, zz * 2); F.restore(); F.globalAlpha *= .45 * (1 + Math.sin(q.a * 9)); F.fillStyle = '#1b0f08'; F.fill(); F.strokeStyle = c0; F.lineWidth = 1; F.stroke(); F.restore(); }
        for (let i = 0; i < 26 + tier * 14; i++) { const L = seg(tb, 0, 500 + rnd(i) * 600); if (L >= 1) continue; const a = rnd(i + 20) * TAU, r = R * (.3 + (.9 + rnd(i + 2) * 1.3) * eo(L)); F.globalAlpha = 1 - L; F.fillStyle = col(i); F.save(); F.translate(dcx + Math.cos(a) * r, dcy + R * .4 + Math.sin(a) * r + 60 * L * L); F.rotate(a + Math.PI / 2); dia(F, 0, 0, 1.7 + rnd(i + 60) * 2, 5 - 3 * L); F.restore(); }
        // 珍しい個体は、結果が出たあとも光の輪と欠片が残る
        if (tier) { const q = eo(seg(tb, 200, 700)); X.save(); X.translate(dcx, feet - mh * .55); X.rotate(tb / 9000); X.strokeStyle = tier === 2 ? (() => { const cg = X.createConicGradient(0, 0, 0);['#ff8fa0', '#ffe08a', '#a0f5b0', '#8ad2ff', '#d0a8ff', '#ff8fa0'].forEach((kk, i) => cg.addColorStop(i / 5, kk)); return cg; })() : cA; const HR = mh * .66 * (1.25 - .25 * q); for (const [r, lw, al] of [[1, 7, .22], [1, 2, 1], [.86, 1, .8]]) { X.globalAlpha = q * al; X.lineWidth = lw; X.beginPath(); X.arc(0, 0, HR * r, 0, TAU); X.stroke(); } for (let i = 0; i < 36; i++) { X.globalAlpha = q * (i % 3 ? .5 : 1); X.lineWidth = i % 3 ? 1 : 2.4; X.beginPath(); X.moveTo(Math.cos(i / 36 * TAU) * HR * .97, Math.sin(i / 36 * TAU) * HR * .97); X.lineTo(Math.cos(i / 36 * TAU) * HR * (i % 3 ? .92 : .87), Math.sin(i / 36 * TAU) * HR * (i % 3 ? .92 : .87)); X.stroke(); } X.restore();
          for (let i = 0; i < 6 + tier * 5; i++) { const L = ((tb / (1900 + i * 120) + rnd(i)) % 1); F.globalAlpha = Math.sin(L * Math.PI) * seg(tb, 500, 900); F.fillStyle = col(i); dia(F, dcx + (rnd(i + 5) - .5) * mh * 1.5, feet - L * mh * 1.1, 2.4 + rnd(i) * 1.8); } }
      }
      fl.style.opacity = burst ? .46 * Math.pow(1 - seg(tb, 0, 240), 1.5) : 0;
      const mi = seg(tb, 30, 330), sc = burst ? .72 + .28 * back(mi) : .7; mo.forEach((m, i) => { m.style.transform = `translateY(${-(1 - eo(seg(tb, 60, 460))) * mh * .22}px) scale(${sc})`; m.style.opacity = burst ? (i ? seg(tb, 0, 50) * (1 - seg(tb, 260, 560)) : +(tb > 200)) : 0; });
      sh.style.opacity = seg(tb, 250, 460) * .6;
      const r = eo(seg(tb, 520, 820)); res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 34}px)`; res.style.pointerEvents = r > .3 ? 'auto' : 'none';
      [...res.querySelectorAll('.dr-stats>div')].forEach((e, i) => { const q = seg(tb, 600 + i * 55, 760 + i * 55); e.style.opacity = q; e.querySelector('u').style.transform = `scale(${1 + .5 * (1 - eo(q))})`; });
    };
    await Promise.all([...host.querySelectorAll('img')].map((i) => i.decode().catch(() => 0)));
    return { render, END, T2 };
  };
})(window);

// 見本10体の見た目。座標は「元の絵を400の枠に収めた」座標。under=絵の後ろ / over=絵の前。dye(h,s,l,x,y) → [h,s,l] か [色1, 色2, 混ぜる割合]
const P = (d, f, o = '') => `<path d="${d}" fill="${f}" ${o}/>`;
const OL = 'stroke-linejoin="round" stroke-linecap="round"';
const flame = (x, y, s, r = 0, c = ['#b3200c', '#ff6a13', '#ffd23f']) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P('M0 0C-22-6-26-30-12-46C-12-34-4-34-4-42C-6-58 4-70 12-78C10-62 28-48 26-26C25-8 14 0 0 0Z', c[1], `stroke="${c[0]}" stroke-width="3" ${OL}`)}${P('M2-3C-9-7-11-20-3-30C-1-22 5-24 7-38C16-28 16-6 2-3Z', c[2])}</g>`;
const bolt = (x, y, s, r = 0, f = '#ffe45c', e = '#5a4100') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P('M6-30L-12 4L-1 4L-8 30L14-8L3-8L14-30Z', f, `stroke="${e}" stroke-width="2.5" ${OL}`)}</g>`;
const spark = (x, y, s, f = '#ffe08a') => P(`M${x} ${y - s}L${x + s * .28} ${y - s * .28}L${x + s} ${y}L${x + s * .28} ${y + s * .28}L${x} ${y + s}L${x - s * .28} ${y + s * .28}L${x - s} ${y}L${x - s * .28} ${y - s * .28}Z`, f);
const note = (x, y, s, r, f = '#3a2b4d') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M5 0L5-30L20-24" fill="none" stroke="${f}" stroke-width="5" ${OL}/><ellipse cx="-2" cy="1" rx="8" ry="6" fill="${f}" transform="rotate(-20)"/></g>`;
const leaf = (x, y, s, r, f = '#6fa23a') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${P('M0 0C6-12 18-14 28-8C22 4 10 8 0 0Z', f, 'stroke="#38551c" stroke-width="1.6"')}<path d="M2 0L22-6" stroke="#38551c" stroke-width="1.2"/></g>`;
const near = (h, a, b) => (a <= b ? h >= a && h <= b : h >= a || h <= b);

const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; // なめらかな境目
const S = {};
// 1 大きなハム: 太め・こげ茶・横綱のしめ縄・かじった音符
S[1] = { src: 'ham.png', w: 1.2, h: 1, size: .98,
  dye: (h, s, l) => near(h, 8, 45) && s > .28 && l < .72 ? [h - 6, s * .72, l * .68] : [h, s, l],
  over: `<g ${OL}>${P('M150 268C170 292 232 292 256 268L257 283C234 308 170 308 149 283Z', '#f6efdc', 'stroke="#6b5434" stroke-width="2.4"')}${[164, 180, 196, 212, 228, 243].map((x, i) => `<path d="M${x} ${277 + [2, 8, 11, 11, 8, 3][i]}l7 13" stroke="#b79f70" stroke-width="2.4"/>`).join('')}
  ${[172, 203, 234].map((x, i) => P(`M${x} ${[294, 300, 294][i]}l9 0l0 12l-7 0l9 0l0 13l-9 0l0-12l-6 0Z`, '#fffdf5', 'stroke="#8a7a5c" stroke-width="1.5"')).join('')}</g>${note(294, 236, 1.15, 14)}${P('M286 228a7 7 0 0 1 9-7', 'none', 'stroke="#fff" stroke-width="3"')}` };
// 10 ゴーレム: 苔と花・胸のひびから太鼓の光
S[10] = { src: 'golem.png', size: 1.0,
  dye: (h, s, l, x, y) => [h + 12, Math.min(1, s * (1.02 + .35 * ss(230, 390, y))), l * (.96 - .2 * ss(230, 390, y))],
  over: `<g ${OL}><g fill="none" stroke="#7a2f00" stroke-width="7"><path d="M200 186L190 206L206 218L194 240L203 258M190 206L166 200L156 212M206 218L232 212L242 226"/></g><g fill="none" stroke="#ffb638" stroke-width="3.6"><path d="M200 186L190 206L206 218L194 240L203 258M190 206L166 200L156 212M206 218L232 212L242 226"/></g>
  ${P('M66 104C74 84 112 78 126 86C120 92 116 90 113 100C108 96 104 98 101 108C96 102 90 104 87 116C80 106 74 110 66 104Z', '#7d9c45', 'stroke="#46602a" stroke-width="2"')}${P('M276 84C300 78 330 90 337 112C330 112 326 108 320 118C314 108 308 108 303 114C298 100 288 98 276 84Z', '#7d9c45', 'stroke="#46602a" stroke-width="2"')}${P('M168 26C180 17 218 17 231 26C226 33 221 28 216 36C208 28 202 32 196 38C190 28 178 34 168 26Z', '#8aab4e', 'stroke="#46602a" stroke-width="2"')}
  ${[[86, 84], [306, 86]].map(([x, y]) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 6}" rx="3.6" ry="6" fill="#fff" stroke="#8b8f9a" stroke-width=".9" transform="rotate(${a} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="3.6" fill="#f4c430"/>`).join('')}${leaf(120, 334, .9, -20)}${leaf(276, 342, .8, 200)}</g>` };
// 12 巻き潮の番人: 青緑・体を巻く渦・巻き貝
S[12] = { src: 'ark.png', size: 1.02,
  dye: (h, s, l) => near(h, 180, 250) && s > .3 ? [h - 20, s * .78, l * (1 - .24 * ss(.95, .6, l))] : [h, s, l],
  under: `<g ${OL}>${P('M18 262C40 176 360 176 384 262C350 214 54 214 18 262Z', '#1c7f92', 'stroke="#0b4a59" stroke-width="3.5"')}${P('M70 214C150 184 260 184 332 214C260 200 150 200 70 214Z', '#9fe9ef')}</g>`,
  over: `<g ${OL}>${P('M10 236C2 300 90 352 212 350C318 348 402 306 390 226C384 270 312 306 206 308C96 308 24 284 10 236Z', '#2ba3b3', 'stroke="#0b4a59" stroke-width="3.8"')}${P('M22 268C52 310 130 330 210 330C296 328 366 300 382 262C374 318 296 344 212 344C116 344 40 316 22 268Z', '#1c7f92')}${P('M20 262C66 304 140 318 206 316C290 314 356 290 384 250C360 278 292 302 206 304C128 304 58 290 20 262Z', '#bdf4f7')}
  ${P('M390 226C400 196 384 172 356 172C338 173 330 190 340 200C350 208 362 200 358 190C374 194 380 210 368 224C362 232 352 238 344 240C362 246 384 240 390 226Z', '#2ba3b3', 'stroke="#0b4a59" stroke-width="3.8"')}${P('M382 218C388 198 378 184 362 180C376 190 378 206 368 222Z', '#d8fbfd')}
  ${P('M96 352C140 374 220 380 268 362C222 366 150 364 96 352Z', '#2ba3b3', 'stroke="#0b4a59" stroke-width="3"')}</g>
  ${[[26, 214, 7], [312, 176, 6], [404, 196, 6], [66, 352, 6], [48, 336, 4], [326, 350, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#dffbff" stroke="#0b4a59" stroke-width="2"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .3}" fill="#fff"/>`).join('')}
  <g transform="translate(236 128) rotate(16) scale(.95)" ${OL}>${P('M-2 8C0-22 32-28 44-6C50 10 30 26 8 20C0 18-3 14-2 8Z', '#f3d9b0', 'stroke="#7a5230" stroke-width="2.8"')}${P('M8 20C0 18-3 14-2 8C6 16 34 18 46 2C46 16 28 26 8 20Z', '#d9ac78')}<path d="M7 8C8-12 30-14 33-1C34 9 20 12 18 3" fill="none" stroke="#9c6636" stroke-width="3"/></g>` };
// 33 石段の火蜥蜴: 赤い体・しっぽの火・背は低め
const kat = (n) => ({ src: 'c034.png', ...n });
S[33] = kat({ size: .94,
  dye: (h, s, l, x, y) => s < .16 || near(h, 60, 200) ? [h, s, l] : l < .42 ? [8, .32, l * .62] : [[9, .8, l * .7], [28, .82, l * .92], ss(30, 0, Math.hypot((x - 121) * .55, (y - 235) * .75)) * .95],
  under: `${flame(322, 196, 1.35, 22)}${flame(306, 184, .8, -12)}`,
  over: `${flame(330, 206, .8, 48)}<g ${OL}>${[[72, 142], [88, 152], [154, 150], [168, 140]].map(([x, y]) => P(`M${x} ${y}l6-8l6 8l-6 7Z`, '#5a1710')).join('')}</g>${flame(121, 8, .58, 0)}${flame(98, 14, .42, -22)}${flame(144, 14, .42, 22)}${spark(268, 120, 8)}${spark(22, 150, 7)}` });
// 53 日除けの砂ヤモリ: 小さめ・左向き・縞の日除け布と斑点
S[53] = kat({ size: .76, flip: true,
  dye: (h, s, l) => s < .16 || near(h, 60, 200) ? [h, s, l] : l < .42 ? [196, .3, l * .95] : [h + 7, s * .72, Math.min(.93, l * 1.03)],
  over: `<g ${OL}>${[[66, 262, 7], [82, 284, 5], [54, 288, 5], [176, 262, 7], [160, 286, 5], [188, 290, 5], [252, 186, 6], [278, 188, 5], [42, 188, 5], [200, 186, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#4d8894" opacity=".8"/>`).join('')}
  ${P('M44 128C74 148 168 148 200 128C214 146 214 176 206 196L186 178L168 200L146 182L122 206L98 182L76 200L58 178L38 196C30 174 32 146 44 128Z', '#f7efe0', 'stroke="#4b3524" stroke-width="3.4"')}
  ${P('M60 134C70 139 82 141 92 142L86 191L76 200L62 182Z', '#d5552f')}${P('M112 144L134 144L134 194L122 206L110 194Z', '#d5552f')}${P('M154 142C164 141 176 138 184 134L184 180L168 200L158 191Z', '#d5552f')}<path d="M44 128C74 148 168 148 200 128" fill="none" stroke="#4b3524" stroke-width="4"/>
  ${P('M66 62C60 18 92-10 121-10C150-10 182 18 176 62C160 44 82 44 66 62Z', '#d5552f', 'stroke="#4b3524" stroke-width="3.4"')}${P('M100-6C92 10 90 30 92 47L108 45C106 26 108 6 114-10Z', '#f7efe0')}${P('M130-10C138 8 140 26 138 45L154 49C156 30 152 8 144-6Z', '#f7efe0')}<path d="M66 62C82 44 160 44 176 62" fill="none" stroke="#4b3524" stroke-width="3.4"/></g>` });
// 36 火花のかぶと: 黒鉄と金・前立て・火花
S[36] = { src: 'c059.png', size: 1.0,
  dye: (h, s, l) => near(h, 75, 170) ? [28, 1, l] : near(h, 340, 24) && s > .3 ? [14, s * .34, l * .5] : near(h, 24, 60) ? [h - 2, Math.min(1, s * 1.05), l * .86] : [h, s, l],
  over: `<g ${OL}>${P('M150 176C112 160 70 116 74 50C96 92 126 120 164 134Z', '#f2b632', 'stroke="#5b3208" stroke-width="3.6"')}${P('M206 176C244 160 286 116 282 50C260 92 230 120 192 134Z', '#f2b632', 'stroke="#5b3208" stroke-width="3.6"')}${P('M84 82C98 116 124 140 152 152', 'none', 'stroke="#fff0b0" stroke-width="4"')}${P('M272 82C258 116 232 140 204 152', 'none', 'stroke="#fff0b0" stroke-width="4"')}
  <circle cx="178" cy="146" r="19" fill="#c3341d" stroke="#5b3208" stroke-width="3.6"/><circle cx="178" cy="146" r="9" fill="#f2b632"/></g>${flame(179, 22, .85)}${[[120, 30, 10], [236, 24, 12], [60, 128, 9], [300, 130, 10], [146, 4, 7], [214, 66, 8], [330, 86, 7], [30, 90, 7]].map(([x, y, s]) => spark(x, y, s, '#ffcf4d')).join('')}` };
// 66 薪置き場のあばれミタラシ: 橙に燃える体・背の炎・くわえた薪・すす
S[66] = { src: 'mitarashi.png', size: .96,
  dye: (h, s, l, x, y) => (near(h, 345, 14) && s > .4) ? [[24 - y * .03, .95, Math.min(.8, l * 1.12)], [14, .35, l * .5], ss(270, 345, y)] : [h, s, l],
  under: `${flame(110, 150, 2.1, -28)}${flame(292, 150, 2.1, 26)}${flame(84, 240, 1.7, -46)}${flame(318, 240, 1.7, 44)}${flame(150, 74, 1.1, -14)}${flame(252, 74, 1.1, 14)}${flame(200, 62, 1.25, -4)}`,
  over: `<g ${OL}><g transform="rotate(-7 200 137)">${P('M112 126L286 126L286 149L112 149Z', '#9a6a3c', 'stroke="#3f2614" stroke-width="3.4"')}<path d="M130 133L190 133M206 141L262 141M150 143L176 143" stroke="#6b4424" stroke-width="2.6"/><ellipse cx="286" cy="137.5" rx="7" ry="11.5" fill="#e3bd85" stroke="#3f2614" stroke-width="3"/><ellipse cx="286" cy="137.5" rx="3" ry="5.5" fill="none" stroke="#a8763f" stroke-width="2"/>${P('M106 120L126 124L118 136L130 142L122 152L106 154Z', '#2b1a12')}</g></g>${flame(112, 136, .62, -20)}${spark(62, 92, 8)}${spark(344, 96, 9)}${spark(40, 190, 7)}` };
// 67 脊の雷ツバメ: 紺の背・白い胸・赤いのど・二またの尾・雷
S[67] = { src: 'phoenix.png', size: .9,
  dye: (h, s, l, x, y) => { if (near(h, 80, 170)) return [48, 1, .6]; if (s < .25 && y < 300) return [h, s, l]; const gold = near(h, 28, 65), r = Math.hypot((x - 191) / 48, (y - 238) / 48), th = Math.hypot((x - 191) / 34, (y - 190) / 17);
    if (y > 262 && !(r < 1 && !gold)) return s < .3 ? [h, s, l] : [48 + (l - .5) * 14, 1, Math.min(.93, .5 + l * .42)];
    if (gold && y > 120 && y < 192 && Math.abs(x - 191) < 26) return [h, s, l];
    const back = gold ? [205, .55, Math.min(.92, l * 1.25)] : [224, .55, l * .56];
    if (th < 1.25) return [[12, .66, l * .74], back, ss(.8, 1.25, th)];
    return [[212, .3, Math.min(.97, .6 + l * .42)], back, ss(.82, 1.08, r)]; },
  under: `<g ${OL}>${P('M176 258C166 312 142 356 104 396C146 380 180 344 196 292Z', '#1d2c5c', 'stroke="#0d1533" stroke-width="3"')}${P('M212 258C222 312 246 356 284 396C242 380 208 344 192 292Z', '#1d2c5c', 'stroke="#0d1533" stroke-width="3"')}</g>`,
  over: `${bolt(44, 226, 1.15, 14)}${bolt(346, 226, 1.15, -14)}${bolt(118, 330, .8, 24)}${bolt(270, 330, .8, -24)}` };

// 62 雨鳴りの大ムカデ: とぐろを巻いて頭を持ち上げる(全部プログラムで描く)
S[62] = { size: 1, draw: () => { const O = '#141a2e'; const pts = []; const seg = (a, b, c, d, n) => { for (let i = 0; i < n; i++) { const t = i / n, u = 1 - t; pts.push([0, 1].map((k) => u * u * u * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t * t * t * d[k])); } };
  seg([366, 262], [404, 340], [310, 376], [206, 360], 7); seg([206, 360], [70, 340], [36, 250], [132, 224], 8); seg([132, 224], [230, 206], [292, 214], [270, 150], 5); pts.push([256, 126], [238, 96]);
  const n = pts.length; let out = `<ellipse cx="206" cy="386" rx="170" ry="12" fill="#1a2238" opacity=".25"/>`;
  pts.forEach(([x, y], i) => { const [px, py] = pts[Math.max(0, i - 1)], [qx, qy] = pts[Math.min(n - 1, i + 1)], a = Math.atan2(qy - py, qx - px) * 180 / Math.PI, r = 20 + 20 * Math.min(1, i / 12);
    if (i < n - 1) { const L = r * 1.05, w = i % 2 ? 5 : -5; for (const s of [-1, 1]) out += `<g transform="translate(${x} ${y}) rotate(${a}) scale(1 ${s})" ${OL}><path d="M0 ${r * .7}L${w + 7} ${r + L * .45}L${w - 5} ${r + L}" fill="none" stroke="${O}" stroke-width="11"/><path d="M0 ${r * .7}L${w + 7} ${r + L * .45}L${w - 5} ${r + L}" fill="none" stroke="#f08a32" stroke-width="6"/><path d="M${w + 6} ${r + L * .5}L${w - 5} ${r + L}" fill="none" stroke="#ffd07a" stroke-width="2.5"/></g>`;
      out += `<g transform="translate(${x} ${y}) rotate(${a})" ${OL}>${P(`M${-r * .62} ${-r}C${r * .5} ${-r * 1.08} ${r * .8} ${-r * .6} ${r * .8} 0C${r * .8} ${r * .6} ${r * .5} ${r * 1.08} ${-r * .62} ${r}C${-r * .3} ${r * .4} ${-r * .3} ${-r * .4} ${-r * .62} ${-r}Z`, 'url(#pl)', `stroke="${O}" stroke-width="3.8"`)}${P(`M${-r * .3} ${-r * .78}C${r * .36} ${-r * .84} ${r * .56} ${-r * .5} ${r * .6} ${-r * .12}C${r * .2} ${-r * .3} ${-r * .1} ${-r * .34} ${-r * .3} ${-r * .3}Z`, '#6f92c4')}${P(`M${-r * .34} ${r * .5}C0 ${r * .6} ${r * .36} ${r * .5} ${r * .56} ${r * .22}C${r * .48} ${r * .72} ${r * .1} ${r * .86} ${-r * .4} ${r * .82}Z`, '#22304f')}<circle cx="${r * .2}" cy="0" r="${r * .13}" fill="#f0b33a"/></g>`; } });
  // 尾の先
  const [tx, ty] = pts[0]; out = `<g ${OL}>${P(`M${tx - 8} ${ty + 4}C${tx - 4} ${ty - 34} ${tx + 2} ${ty - 50} ${tx - 14} ${ty - 72}C${tx + 14} ${ty - 58} ${tx + 16} ${ty - 28} ${tx + 10} ${ty + 4}Z`, '#f08a32', `stroke="${O}" stroke-width="3.4"`)}</g>` + out;
  // 頭
  out += `<g transform="translate(222 84)" ${OL}><g fill="none"><path d="M-26-34C-58-70-104-72-128-44M28-34C52-76 100-84 128-62" stroke="${O}" stroke-width="10"/><path d="M-26-34C-58-70-104-72-128-44M28-34C52-76 100-84 128-62" stroke="#f08a32" stroke-width="5"/></g>
  ${P('M-34 34C-58 44-58 72-30 80C-38 66-30 58-14 54Z', '#f7e3bd', `stroke="${O}" stroke-width="3.6"`)}${P('M34 34C58 44 58 72 30 80C38 66 30 58 14 54Z', '#f7e3bd', `stroke="${O}" stroke-width="3.6"`)}
  ${P('M0-48C40-48 58-20 54 10C51 38 30 56 0 56C-30 56-51 38-54 10C-58-20-40-48 0-48Z', 'url(#hd)', `stroke="${O}" stroke-width="4"`)}${P('M-20-46C-10-26 10-26 20-46C14-40-14-40-20-46Z', '#7c2118')}<path d="M0-34L0-8M-30 30C-14 36 14 36 30 30" fill="none" stroke="#7c2118" stroke-width="3"/>${P('M-38-22C-28-40 6-44 22-38C2-34-20-26-30-8Z', '#f08463')}${P('M-46 24C-30 46 30 46 46 24C38 48 20 54 0 54C-20 54-38 48-46 24Z', '#8f2a1f')}
  ${P('M-42-6L-10 8C-14 24-38 22-42-6Z', '#ffe45c', `stroke="${O}" stroke-width="3.4"`)}${P('M42-6L10 8C14 24 38 22 42-6Z', '#ffe45c', `stroke="${O}" stroke-width="3.4"`)}<ellipse cx="-24" cy="10" rx="3.4" ry="7" fill="${O}"/><ellipse cx="24" cy="10" rx="3.4" ry="7" fill="${O}"/><path d="M-16 38L-8 44L0 38L8 44L16 38" fill="none" stroke="${O}" stroke-width="3.6"/></g>`;
  for (const [x, y, s] of [[56, 138, 1], [84, 196, .7], [340, 150, .9], [322, 196, .7], [36, 214, .8], [372, 122, .7]]) out += `<g transform="translate(${x} ${y}) rotate(14) scale(${s})">${P('M0-20C10-4 12 2 12 8A12 12 0 0 1-12 8C-12 2-10-4 0-20Z', '#8fd3f4', 'stroke="#24507a" stroke-width="3"')}<path d="M-6 8a6 6 0 0 0 5 6" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></g>`;
  return `<defs><linearGradient id="pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7fb8"/><stop offset=".45" stop-color="#33476f"/><stop offset="1" stop-color="#1c2744"/></linearGradient><radialGradient id="hd" cx=".38" cy=".28" r=".85"><stop offset="0" stop-color="#ee6a45"/><stop offset=".5" stop-color="#c8412a"/><stop offset="1" stop-color="#8a261c"/></radialGradient></defs>` + out; } };

// 71 はぐれ歯車: 欠けた歯・銅線の手足(全部プログラムで描く)
S[71] = { size: .98, draw: () => { const O = '#3b2412'; const gear = (cx, cy, r, n, d, c, miss = -1, rot = 0) => { const pt = (a, q) => `${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`; let p = ''; const st = Math.PI * 2 / n; for (let i = 0; i < n; i++) { const a = i * st + rot; const o = i === miss ? r + d * .3 : r + d; p += `${i ? 'L' : 'M'}${pt(a - st * .27, r)}L${pt(a - st * .19, o)}${i === miss ? `L${pt(a - st * .04, r + d * .05)}` : ''}L${pt(a + st * .19, i === miss ? r + d * .45 : o)}L${pt(a + st * .27, r)}A${r} ${r} 0 0 1 ${pt(a + st * .73, r)}`; }
      return P(p + 'Z', c[2], `stroke="${O}" stroke-width="5" transform="translate(5 8)" ${OL}`) + P(p + 'Z', c[0], `stroke="${O}" stroke-width="4" ${OL}`) + `<path d="M${cx - r * .84} ${cy + r * .1}A${r * .85} ${r * .85} 0 0 1 ${cx + r * .3} ${cy - r * .8}" fill="none" stroke="${c[1]}" stroke-width="${r * .09}" stroke-linecap="round"/>`; };
  const wire = (d) => `<g fill="none" ${OL}><path d="${d}" stroke="${O}" stroke-width="15"/><path d="${d}" stroke="#d9743a" stroke-width="9"/><path d="${d}" stroke="#ffc08a" stroke-width="2.6" stroke-dasharray="7 6"/></g>`;
  const B = ['#e0a63c', '#ffe39a', '#9a621e'], T = ['#7fa3a8', '#d5ecec', '#48666c'];
  let o = `<ellipse cx="200" cy="386" rx="120" ry="11" fill="#1a2238" opacity=".25"/>` + wire('M154 288C150 320 128 322 130 352') + wire('M246 288C250 320 274 322 270 352') + wire('M96 184C50 176 58 240 34 224C16 212 26 186 42 192') + wire('M304 176C352 160 344 104 372 112');
  o += gear(130, 362, 17, 8, 8, T, -1, .2) + gear(270, 362, 17, 8, 8, T, -1, .5);
  o += `<g transform="translate(372 108) rotate(28)" ${OL}>${P('M-15-16L15-16L15 12L-15 12Z', '#5b6b78', `stroke="${O}" stroke-width="4"`)}${P('M-10-34L-4-34L-4-16L-10-16ZM4-34L10-34L10-16L4-16Z', '#e8edf0', `stroke="${O}" stroke-width="3"`)}</g>`;
  o += gear(200, 192, 108, 10, 30, B, 8, .1);
  o += `<circle cx="200" cy="192" r="74" fill="#6e4416" stroke="${O}" stroke-width="4"/><circle cx="200" cy="190" r="66" fill="#33261d"/><g ${OL}>${P('M150 172L190 188C186 208 154 206 150 172Z', '#7df0ff', 'stroke="#103840" stroke-width="3"')}${P('M250 172L210 188C214 208 246 206 250 172Z', '#7df0ff', 'stroke="#103840" stroke-width="3"')}<circle cx="173" cy="190" r="4.6" fill="#fff"/><circle cx="227" cy="190" r="4.6" fill="#fff"/><path d="M168 226L180 218L192 228L204 218L216 228L232 218" fill="none" stroke="#7df0ff" stroke-width="5"/></g>`;
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .6, x = 200 + Math.cos(a) * 91, y = 192 + Math.sin(a) * 91; o += `<circle cx="${x}" cy="${y}" r="7" fill="${B[1]}" stroke="${O}" stroke-width="2.6"/><path d="M${x - 4} ${y - 2}L${x + 4} ${y + 2}" stroke="${O}" stroke-width="2.2"/>`; }
  o += bolt(20, 158, .8, 16, '#7df0ff', '#134a56') + bolt(384, 60, .7, -10, '#7df0ff', '#134a56') + bolt(346, 58, .6, -30, '#7df0ff', '#134a56'); return o; } };
module.exports = S;

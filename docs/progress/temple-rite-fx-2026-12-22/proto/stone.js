const rfDrawStone = (size = 384) => {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'); if (!ctx) return null;
  let seed = 20261222; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const height = new Float32Array(size * size);
  for (const [cells, amp] of [[4, 1], [9, 0.42], [23, 0.17], [52, 0.13], [120, 0.12]]) {
    const grid = new Float32Array(cells * cells); for (let i = 0; i < grid.length; i += 1) grid[i] = rnd();
    const lo = new Int32Array(size), hi = new Int32Array(size), t = new Float32Array(size);
    for (let i = 0; i < size; i += 1) { const p = i * cells / size, a = Math.floor(p), f = p - a; lo[i] = a % cells; hi[i] = (a + 1) % cells; t[i] = f * f * (3 - 2 * f); }
    for (let y = 0; y < size; y += 1) { const r0 = lo[y] * cells, r1 = hi[y] * cells, v = t[y];
      for (let x = 0; x < size; x += 1) { const a = grid[r0 + lo[x]], b = grid[r0 + hi[x]], c = grid[r1 + lo[x]], d = grid[r1 + hi[x]], u = t[x]; const m = a + (b - a) * u; height[y * size + x] += amp * (m + (c + (d - c) * u - m) * v); } }
  }
  // 細いひび: 端から端へふらつく線を少しだけ彫る
  for (let n = 0; n < 7; n += 1) { let x = rnd() * size, y = rnd() * size, a = rnd() * 6.283; for (let i = 0; i < 90; i += 1) { a += (rnd() - 0.5) * 0.9; x = (x + Math.cos(a) + size) % size; y = (y + Math.sin(a) + size) % size; height[Math.floor(y) * size + Math.floor(x)] -= 0.16 * (1 - i / 90); } }
  const image = ctx.createImageData(size, size), px = image.data;
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
    const i = y * size + x, dx = height[y * size + (x + 1) % size] - height[i], dy = height[((y + 1) % size) * size + x] - height[i];
    const l = (dx * 0.8 + dy) * -5.2, o = i * 4; px[o] = px[o + 1] = px[o + 2] = l > 0 ? 255 : 0; px[o + 3] = Math.min(110, Math.abs(l) * (l > 0 ? 100 : 165));
  }
  ctx.putImageData(image, 0, 0); return canvas;
};

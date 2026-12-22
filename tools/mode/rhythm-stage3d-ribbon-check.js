#!/usr/bin/env node
// 1つの立体の舞台(試作): 帯(HOLD・SLIDE)の形を置いた GPU の入れ物が、あとから別の頂点で上書きされないことを確かめる。
//   node tools/mode/rhythm-stage3d-ribbon-check.js
// 2D の描き残しがあるまま帯の入れ物を作ると、その帯がずっと壊れる(右上に大きなおかしな色の面が出て、帯が消える・2026-12-22)。
// 描き残しがある・ない、HOLD・SLIDE の4通りで、入れ物を読み、描いた絵にもおかしな色が無いことを見る。
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise(r => srv.listen(0, r));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); let failed = 0;
  try {
    const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`);
    await p.waitForFunction(() => { try { return typeof rhythmCreateGL2D === 'function' && typeof rhythmCreateStage3d === 'function'; } catch (e) { return false; } }, null, { timeout: 60000 });
    const run = broken => p.evaluate(broken => {
      const out = [];
      // broken … 直す前の形(入れ物を作る前に自分の番にしない)。この検査が壊れた形を見つけられることも毎回確かめる
      let make = rhythmCreateStage3d;
      if (broken) { const t = rhythmCreateStage3d.toString(), u = t.replace(/open\(\);\s*if\s*\(e\)\s*gl\.deleteBuffer/, 'if(e)gl.deleteBuffer'); if (u === t) return ['直した所が見つからない']; make = (0, eval)('(' + u + ')'); }
      for (const type of ['HOLD', 'SLIDE']) for (const pending of [false, true]) {
        const c = document.createElement('canvas'); c.width = 390; c.height = 844;
        const ctx = rhythmCreateGL2D(c, true, true), gl = c.getContext('webgl'), scene = ctx.createScene(make);
        const art = document.createElement('canvas'); art.width = art.height = 64; art.getContext('2d').fillRect(0, 0, 64, 64); scene.setArt(art);
        // 入れ物ごとに「STATIC で置いたあと、もう一度書かれたか」を控える
        const fixed = new Map(); let now = null, hit = 0; const bind = gl.bindBuffer.bind(gl), data = gl.bufferData.bind(gl);
        gl.bindBuffer = (t, x) => { now = x; bind(t, x); };
        gl.bufferData = (t, d, use) => { if (fixed.has(now)) hit++; else if (use === gl.STATIC_DRAW) fixed.set(now, 1); data(t, d, use); };
        const note = type === 'HOLD' ? { type, timeMs: 1000, endTimeMs: 1600, lane: 2, subLane: 5, subLaneWidth: 4 }
          : { type, timeMs: 1000, endTimeMs: 1600, lane: 2, subLane: 4, subLaneWidth: 3, path: [{ timeMs: 1000, lane: 2, subLane: 4 }, { timeMs: 1600, lane: 3, subLane: 6 }] };
        scene.begin({ w: 390, h: 844, dpr: 1, now: 100, projection: null, slope: 0, quality: 1, songMs: 700, hits: [] });
        // 舞台の番をいったん終えて2Dへ戻し、描き残しを作る
        scene.end(); if (pending) ctx.drawImage(art, 10, 10, 4, 4);
        const travel = { chartNowMs: 700, visualTime: 700, spawnY: -40, travelPx: 720, travelMs: 700 };
        let drew = false; try { drew = scene.ribbon(note, { travel, halfH: 8 }, { alpha: 1, size: 1, rgb: [40, 220, 130] }); } catch (e) { out.push(`${type}: 描けない ${e.message}`); }
        scene.end(); ctx.flush && ctx.flush();
        const px = new Uint8Array(390 * 844 * 4); gl.readPixels(0, 0, 390, 844, gl.RGBA, gl.UNSIGNED_BYTE, px);
        let odd = 0, green = 0; for (let i = 0; i < px.length; i += 4) { const r = px[i], g = px[i + 1], bl = px[i + 2]; if ((r > 235 && g < 25 && bl > 235) || (r < 25 && g > 225 && bl > 225)) odd++; if (g > r + 30 && g > bl + 10) green++; }
        const name = `${type}・2Dの描き残し${pending ? 'あり' : 'なし'}`;
        if (!drew) out.push(name + ': 帯が描かれなかった'); if (hit) out.push(`${name}: 帯の入れ物が${hit}回上書きされた`); if (odd > 200) out.push(`${name}: おかしな色 ${odd}画素`);
        if (type === 'HOLD' && green < 500) out.push(`${name}: 緑の帯が見えない(${green}画素)`);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      return out;
    }, broken);
    const good = await run(false), bad = await run(true);
    for (const m of good) { failed++; console.log('✗ ' + m); }
    if (!bad.some(m => /上書きされた/.test(m))) { failed++; console.log('✗ わざと壊した形を見つけられない: ' + bad.join(' / ')); }
    else console.log('  (わざと直す前の形にすると: ' + bad.join(' / ') + ')');
  } finally { await b.close(); srv.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 帯の入れ物は、2Dの描き残しがあっても上書きされない(HOLD・SLIDE)'); process.exit(failed ? 1 : 0);
})();

#!/usr/bin/env node
// モンサクの試合の新しい演出: 染めた子の技の途中で、別に描いた体の一部・持ち物(MSX_FX_DYE に書いた絵)が、元の色に戻らないかを見る
//   node tools/success/bout-fx/bout-dye-check.js [--dev]   … 社長 12/23「染色したらどうなるの」→ 体とそろえる
//   1 染めた時に、その子の色の版ができる・色が狙いの色相になる / 2 染めていない時は1枚も作らない / 3 試合の準備が終わった時に、技で使う版が全部そろっている(技の途中で焼かない)
'use strict'; const path = require('path'), ROOT = path.resolve(__dirname, '../../..'), lib = require('../../battle/lib/tactics-battle-page');
(async () => {
  const P = 9300 + process.pid % 600; await lib.serve(ROOT, P); const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), pg = await br.newPage({ viewport: { width: 390, height: 525 } }); const errs = []; pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.route(/supabase\.co|cdnjs|googleapis/, (r) => r.abort()); if (process.argv.includes('--dev')) await require('./bout-dev')(pg); await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof msxFxEngine === 'function' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 60000 }); if (!await pg.evaluate(() => typeof ASSISTANT_MASMON_TECHS !== 'undefined')) await pg.addScriptTag({ url: 'data/assistant-masmon-techs.js' }); await require('./bout-floriel').putFloriel(pg);
  const R = await pg.evaluate(async () => {
    window.__MSX_BOUT_KEEP = true; const out = { ng: [], ok: [] }, T = ASSISTANT_MASMON_TECHS.species, host = document.createElement('div'); document.body.append(host); const COL = ['blue', 'blue', 'blue', 'blue', 'blue'], fams = {};
    for (const sp in MSX_FX_FAMILY) if (T[sp]) (fams[MSX_FX_FAMILY[sp]] = fams[MSX_FX_FAMILY[sp]] || []).push(sp);
    const hue = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let x = 0, y = 0, n = 0; for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { const r = d[i], g = d[i + 1], b = d[i + 2], M = Math.max(r, g, b), m = Math.min(r, g, b); if (M - m < 30) continue; let h = M === r ? (g - b) / (M - m) : M === g ? 2 + (b - r) / (M - m) : 4 + (r - g) / (M - m); h *= Math.PI / 3; x += Math.cos(h); y += Math.sin(h); n++; } return n < 20 ? null : (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
    for (const f in fams) {
      await msxFxLoadMoves(fams[f][0]); const mine = (k, sp) => { const D = MSX_FX_DYE[k]; return typeof D !== 'object' || !!D.src || Number.isInteger(D[sp]); }; /* 子ごとに分かれた部品({ Ark: 0 } など)は、持ち主の子でだけ染まる */ const need = (n) => { const r = MSX_FX_MOVES[f] && MSX_FX_MOVES[f][n]; return r ? msxFxTexNeeds(r).filter((k) => MSX_FX_DYE[k] != null) : []; };
      for (const sp of fams[f]) {
        const tl = T[sp].techs || T[sp], use = tl.filter((t) => need(t.name).length); if (!use.length) continue; const src = msxFxDyeSrc(sp);
        for (const k of new Set(use.flatMap((t) => need(t.name)))) { if (!mine(k, sp)) { if (msxFxDyeTex(k, sp, COL, src)) out.ng.push(`${sp} ${k}: ほかの子の部品なのに、染めた版ができた`); continue; } const cv = MSX_FX_DYE[k].src ? await msxFxDyeArt(k, sp, COL) : msxFxDyeTex(k, sp, COL, src), h = cv && hue(cv); if (h == null || Math.abs(h - 220) > 30) out.ng.push(`${sp} ${k}: 染めても色が変わらない(色相 ${h == null ? 'なし' : Math.round(h)})`); else out.ok.push(`${sp} ${k}`); if (msxFxDyeTex(k, sp, null, src) || msxFxDyeTex(k, sp, [], src)) out.ng.push(`${sp} ${k}: 染めていないのに染めた版ができた`); }
        for (const dyed of [true, false]) { const box = document.createElement('div'); box.innerHTML = '<canvas></canvas><div></div>'; host.append(box); const mv = use.slice(0, 6), fr = { d: 1, act: { A: 0, B: 0 }, hp: { A: [9], B: [9] }, g: { A: 50, B: 50 } }, g = msxFxEngine(box.firstChild, box.lastChild, box, { venue: 'cup', teams: { A: { members: [{ species: sp, name: sp, ...(dyed ? { colors: COL } : {}) }] }, B: { members: [{ species: sp, name: sp }] } }, log: [{ ev: 'start', aMoves: [mv], bMoves: [[]] }], frames: [fr], w: 390, h: 525, shake: 0 }); if (!await g.load()) out.ng.push(`${sp}: 舞台が立ち上がらない`); for (const k of new Set(mv.flatMap((t) => need(t.name)))) if (g.has(`${k}@A0`) !== (dyed && mine(k, sp))) out.ng.push(`${sp} ${k}: ${dyed ? '試合の前に染めた版がそろっていない(置き場が足りないか、焼けていない)' : '染めていないのに染めた版を置いた'}`); g.free(); box.remove(); }
      }
    }
    for (const k in MSX_FX_DYE) { const D = MSX_FX_DYE[k]; if (typeof D === 'object' && !D.src) for (const sp in D) if (!out.ok.includes(`${sp} ${k}`)) out.ng.push(`${sp} ${k}: 持ち主と書いてあるのに、染まるのを確かめられなかった`); }
    return out;
  });
  errs.forEach((e) => R.ng.push(e)); console.log(`見た部品 ${R.ok.length}: ${R.ok.join('・')}`); if (R.ng.length) { console.log('NG\n' + R.ng.join('\n')); process.exit(1); } console.log('OK 染めた子の部品は、体と同じ色にそろう'); process.exit(0);
})().catch((e) => { console.log('NG', e.stack.slice(0, 600)); process.exit(1); });

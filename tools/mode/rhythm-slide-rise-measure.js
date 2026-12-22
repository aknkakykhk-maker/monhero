#!/usr/bin/env node
// 高さの変わるスライド(地上から空中へ上がる・下りる)の坂が、色を抜いた白黒の画面でも見分けられるかを数字で出す(2026-12-23 社長「地上から空中が色以外でわからないね」)。
//
//   node tools/mode/rhythm-slide-rise-measure.js --song nothing_without_you --at 130000 --sec 7 --view 縦,横 --look '{"mh_rhythm_easy_view_proto_v1":"off"},{}' [--root 版] [--overlay フォルダ]
//
// 時計を止めて同じ場面を進め(rhythm-view-shots.js と同じ仕組み)、0.1秒ごとに画面を撮る。坂の始まりと上り切り(折れ目)の少し手前と少し奥で、帯の明るさ(WCAG の相対輝度)を比べる。
// 【数字の読み方】
//   折れ目の段差 … 明るいほう ÷ 暗いほう(コントラスト比)。1.0 は白黒だと見分けがつかない。1.3 くらいから、はっきり別の面に見える。「弱い1割」は、下から1割の値
//   帯の見えやすさ … 坂の帯の明るさ ÷ すぐ外側の床の明るさ。坂の陰を濃くしすぎて、帯そのものが見えにくくなっていないか
//   床の変わり方 … 坂の内側(道の真ん中の側)の床が、1つ目の見た目に比べて何倍暗い・明るいか(床の影や、床まで届く側面が見えているか)
'use strict';
const path = require('path');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const S = require('./lib/rhythm-play-session'), sharp = require(path.join(S.ROOT, 'tools/node_modules/sharp'));
const lin = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }, LIN = Float64Array.from({ length: 256 }, (_, i) => lin(i));
const pct = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(s.length * q))] : NaN; }, ratio = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
const lab = ([r, g, b]) => { const R = lin(r), G = lin(g), B = lin(b), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * R + .3576 * G + .1805 * B) / .95047), y = f(.2126 * R + .7152 * G + .0722 * B), z = f((.0193 * R + .1192 * G + .9505 * B) / 1.08883); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const deltaE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }; // 人の目の色の差。2 くらいまでは見分けがつかない

// 1つの見た目を撮る。返すのは、撮った時刻・坂・測る場所ごとの明るさ(v)と色(rgb)。still … 月蝕（固定）で撮る(比べる相手) / draw … 描き方('canvas' は 2D)
async function collect({ song, view, at, sec, ls, root, overlay, still = false, draw }) {
  const p = await S.openPlay({ song, diff: 'HELL', view, from: at, lead: 700, raster: true, step: true, dpr: 2, root, draw,
    overlay: overlay ? { dir: path.resolve(overlay), missing: new Set(), previous: { has: () => true } } : null, settings: { autoEffectDown: false, noteSpeed: 10, laneStyle: still ? 'ECLIPSE_STILL' : 'ECLIPSE' }, storage: { ...ls } });
  try {
    const { page } = p; await page.evaluate(ms => window.__mhStep.start(ms), at);
    // 点数・判定の文字・叩いた光は、帯の明るさの邪魔になるので外す
    await page.addStyleTag({ content: '[data-rhythm-hud],[data-rhythm-song-clock],[data-rhythm-life],[data-rhythm-combo-box],[data-rhythm-judgment-text],[data-rhythm-hit-layer],header{visibility:hidden!important}' });
    await page.evaluate(() => {
      const R = RHYTHM_CANVAS_RENDERER, draw = R.drawNote.bind(R); R.drawHits = () => 0; R.drawSkyHits = () => 0; if (RHYTHM_STAGE_HUD.stop) RHYTHM_STAGE_HUD.stop(); window.__rise = [];
      // 手前のふちを坂に重ね直す幅(毎コマ)。坂の無い所まで広がっていないかを見る
      window.__edgeW = []; if (R.drawSkyEdge) { const c = R.stageCtx().ctx, paste = c.drawImage.bind(c), edge = R.drawSkyEdge.bind(R); let on = false; c.drawImage = (...a) => { if (on) window.__edgeW.push(a[7]); return paste(...a); }; R.drawSkyEdge = () => { on = true; try { edge(); } finally { on = false; } }; }
      // 帯の上の時刻 t の点(真ん中の x・半分の幅・y・床の y)。描き手の投影(rhythmSlideSegmentQuads)と同じ
      const pointAt = (n, t, g) => { const tr = g.travel, k = 1 - (rhythmScrollPos(t, n.scrollGroup) - rhythmScrollPos(tr.visualTime, n.scrollGroup)) / Number(tr.travelMs), y = Number(tr.spawnY) + rhythmProjectTravelProgress(k) * Number(tr.travelPx) + g.halfH, r = Math.min(1, y / g.rect.height), s = rhythmProjectSlideSpan(rhythmSlideExpectedLane(n, t), n, r, t); return { x: g.rect.width * s.center, half: g.rect.width * s.width * RHYTHM_BODY_WIDTH_RATIO / 2, y: y - rhythmSkyLiftPx(g.rect, r) * rhythmSlideSkyAt(n, t), floor: y }; };
      R.drawNote = (n, g, o) => {
        const G = g.slideGpu || g.slideAt; if (G && n.slidePoints && !o.failed) { const now = Number(G.travel.chartNowMs), edge = rhythmSkyLineRatio() * G.rect.height + 9, end = n.slidePoints[n.slidePoints.length - 1].timeMs;
          for (const r of rhythmSlideRamps(n)) { if (Math.abs(r.b - r.a) < .7) continue;
            // 折れ目の手前と奥(35ms ずつ。板と重なる始めと終わりは測らない)
            for (const [kind, t] of [[r.b > r.a ? '上り始め' : '下り始め', r.from], [r.b > r.a ? '上り切り' : '下り切り', r.to]]) if (t - 45 > Math.max(now, n.timeMs) + 25 && t + 45 < end) { const a = pointAt(n, t - 35, G), b = pointAt(n, t + 35, G); if (Math.min(a.y, b.y) > 30) window.__rise.push({ id: `${n.index}/${r.from}/${kind}`, kind, up: r.b > r.a, a, b }); }
            // 坂の途中の帯と、そのすぐ外側(道の端の側)の床
            for (const k of [.3, .7]) { const t = r.from + (r.to - r.from) * k; if (t < Math.max(now, n.timeMs) + 40) continue; const c = pointAt(n, t, G), side = c.x > G.rect.width / 2 ? 1 : -1; if (c.y > 40) window.__rise.push({ id: `${n.index}/${r.from}/帯${k}`, kind: '帯', up: r.b > r.a, a: c, out: { x: c.x + side * (c.half + 16), y: c.y } }); }
            // 坂が空中の線のすぐ下のふちに掛かっている所(ふちの真ん中の高さ)と、すぐ横のふち。先頭の板の光がふちに届くほど近い間は測らない
            if (pointAt(n, Math.max(now, n.timeMs), G).y - edge > 60) for (let k = .05, last = null; k < .96; k += .05) { const t = r.from + (r.to - r.from) * k, c = pointAt(n, t, G); if (last && t > Math.max(now, n.timeMs) + 20 && (last.y - edge) * (c.y - edge) <= 0) { const side = c.x > G.rect.width / 2 ? 1 : -1; window.__rise.push({ id: `${n.index}/${r.from}/ふち`, kind: 'ふち', up: r.b > r.a, a: { x: c.x, half: c.half, y: edge }, out: { x: c.x + side * (c.half + 24), y: edge } }); break; } last = c; }
            // 坂の真ん中あたりの、道の真ん中の側の床
            const m = (r.from + r.to) / 2 + (r.to - r.from) * .05; if (m > now + 20) { const c = pointAt(n, m, G), side = c.x > G.rect.width / 2 ? -1 : 1; if (c.y > 40) window.__rise.push({ id: `${n.index}/${r.from}/床`, kind: '床', up: r.b > r.a, floor: { x: c.x + side * (c.half + (c.floor - c.y) * .32), y: c.floor } }); } } }
        return draw(n, g, o);
      };
    });
    const out = [], box = await page.evaluate(() => { const a = document.querySelector('[data-rhythm-play-area]').getBoundingClientRect(); return { x: a.left, y: a.top, w: a.width }; });
    for (let t = 0; t < sec * 1000; t += 100) {
      const marks = await page.evaluate(async () => { for (let i = 0; i < 6; i++) { window.__rise.length = 0; await window.__mhStep.frame(1000 / 60); } return window.__rise.slice(); });
      if (!marks.length) continue;
      const { data, info } = await sharp(await page.screenshot({ type: 'png', scale: 'device' })).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      const lum = (x, y) => { let s = 0, n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const X = Math.round((box.x + x) * 2) + dx, Y = Math.round((box.y + y) * 2) + dy; if (X < 0 || Y < 0 || X >= info.width || Y >= info.height) return NaN; const k = (Y * info.width + X) * 3; s += .2126 * LIN[data[k]] + .7152 * LIN[data[k + 1]] + .0722 * LIN[data[k + 2]]; n++; } return s / n; };
      const color = (x, y) => { const c = [0, 0, 0]; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = Math.max(0, Math.min(info.width - 1, Math.round((box.x + x) * 2) + dx)), Y = Math.max(0, Math.min(info.height - 1, Math.round((box.y + y) * 2) + dy)), k = (Y * info.width + X) * 3; for (let i = 0; i < 3; i++) c[i] += data[k + i] / 9; } return c; };
      const paint = q => [-.62, -.32, .32, .62].map(f => color(q.x + q.half * f, q.y)).reduce((a, c) => a.map((v, i) => v + c[i] / 4), [0, 0, 0]);
      // 帯の明るさは、真ん中の白い芯と左右の縁を避けて4か所の平均
      const face = q => { const v = [-.62, -.32, .32, .62].map(f => lum(q.x + q.half * f, q.y)); return v.reduce((a, b) => a + b, 0) / 4; };
      for (const m of marks) out.push({ key: `${t}/${m.id}`, kind: m.kind, up: m.up, v: m.floor ? lum(m.floor.x, m.floor.y) : m.out ? [face(m.a), lum(m.out.x, m.out.y)] : [face(m.a), face(m.b)], rgb: m.out ? paint(m.a) : null, edge: m.kind === 'ふち' ? color(m.out.x, m.out.y) : null });
    }
    const edge = await page.evaluate(() => window.__edgeW.slice(-60));
    return { out, edge, width: box.w, errors: p.errors };
  } finally { await p.browser.close(); }
}
module.exports = { collect, ratio, pct, deltaE };
if (require.main === module) (async () => {
  const looks = JSON.parse(`[${arg('look', '{}')}]`), at = Number(arg('at', 130000)), sec = Number(arg('sec', 7));
  for (const view of arg('view', '縦,横').split(',')) {
    const got = []; for (const ls of looks) got.push(await collect({ song: arg('song', 'nothing_without_you'), view, at, sec, ls: { mh_rhythm_easy_view_proto_v1: 'on', ...ls }, root: path.resolve(arg('root', S.ROOT)), overlay: arg('overlay') }));
    const base = new Map(got[0].out.filter(m => m.kind === '床').map(m => [m.key, m.v]));
    for (const [i, g] of got.entries()) {
      const line = []; for (const kind of ['上り始め', '上り切り', '下り始め', '下り切り']) { const r = g.out.filter(m => m.kind === kind && m.v.every(Number.isFinite)).map(m => ratio(m.v[0], m.v[1])); if (r.length) line.push(`${kind} ${pct(r, .5).toFixed(2)}(弱い1割 ${pct(r, .1).toFixed(2)}・${r.length}か所)`); }
      const f = g.out.filter(m => m.kind === '床' && m.up && Number.isFinite(m.v) && base.has(m.key)).map(m => ratio(m.v, base.get(m.key)));
      console.log(`${view} ${JSON.stringify(looks[i])}\n   折れ目の段差: ${line.join(' / ')}\n   坂の帯の見えやすさ: ${['上り', '下り'].map(k => { const r = g.out.filter(m => m.kind === '帯' && m.up === (k === '上り') && m.v.every(Number.isFinite)).map(m => ratio(m.v[0], m.v[1])); return `${k} ${pct(r, .5).toFixed(2)}(弱い1割 ${pct(r, .1).toFixed(2)}・${r.length}か所)`; }).join(' / ')}\n   上る坂の横の床の変わり方: ${pct(f, .5).toFixed(2)}倍(${f.length}か所)${g.errors.length ? `\n   エラー ${g.errors[0]}` : ''}`);
    }
  }
})().catch(e => { console.error(e && e.stack || e); process.exit(1); });

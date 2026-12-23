#!/usr/bin/env node
// 月蝕で、空中の線と面の手前が、地上のノーツより「手前」に見えるかを画素で確かめる(2026-12-22)。
//
//   node tools/mode/rhythm-sky-line-front-check.js [--root <見る版の置き場>]
//
// 【なぜ要るか】
//   社長 2026-11-24「空中線通るときにちゃんと下を通ってる？なんか線の上にあるように見える」→ 案J(空中の面と線を、地上のノーツの手前に重ね直し、重なる所を1割5分暗く・r1119-165)。
//   12-22 の月蝕の手直しで、重ね直す線の濃さが2割以下に下がり、暗くする指定も外れて、地上のホールドが空中の線を隠す見え方に戻っていた。
//   線の色や濃さを軽さのために薄めても、ここで落ちる。
// 【見る物】(2D と WebGL・縦と横・空中の道の見え方 はっきり/控えめ/なし と、見やすい視点)
//   ・地上のホールドの帯が空中の線を横切る所で、線の白い芯・水色・暗いふちが、奥の SVG と同じ色のままか
//   ・面の下にある間だけ、帯が1〜3割暗くなるか(面の外の明るさは変えない)
//   ・空中を叩いた手元の光は、線の後ろに隠れないか
//   ・奥の SVG と重ね直しが、同じ値(RHYTHM_ECLIPSE_FRONT)を読んでいるか。演奏と観戦の両方が、線のあとに空中の光を描いているか
// Playwright が無い環境では SKIP。
'use strict';
const fs = require('fs'), path = require('path');
const HERE = path.resolve(__dirname, '../..'), at = process.argv.indexOf('--root'), ROOT = at > 0 ? path.resolve(process.argv[at + 1]) : HERE;
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? '✓' : '✗'} ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const part = f => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8'), play = part('30-rhythm-play.jsx'), multi = part('77-screen-rhythm-multi.jsx');

// 1) 書き方: 同じ値を読んでいるか・描く順
const stage = play.slice(play.indexOf('function RhythmSkyStage('), play.indexOf('function rhythmSkyLineX('));
check('奥の空中の面(SVG)が、線の色と太さを RHYTHM_ECLIPSE_FRONT から読む', stage.includes('RHYTHM_ECLIPSE_FRONT.lines.map('));
// 2026-12-24 社長「スカイレーンのタップ判定ラインの横線、装飾ありすぎというか太くて邪魔」。断面・ひし形の目盛り・山形の印を戻さない。いちばん濃い所(白い芯)は3px まで
{ const F = play.slice(play.indexOf('const RHYTHM_ECLIPSE_FRONT='), play.indexOf('});', play.indexOf('const RHYTHM_ECLIPSE_FRONT='))), core = Number((F.match(/\[([\d.]+),'#[0-9a-f]{6}'\]\]/) || [])[1]); check('空中の判定線は、細い線だけ(断面・目盛り・山形が無い)', core > 1 && core <= 3 && !/rim:|edge:|mark:|chevron:/.test(F) && !/data-eclipse-rim|mhEclipseRim/.test(stage), `芯 ${core}px`); }
check('重ね直しの形も、同じ RHYTHM_ECLIPSE_FRONT を渡す', /front:RHYTHM_ECLIPSE_FRONT,/.test(play.slice(play.indexOf('function rhythmSkyCoverShape('))));
for (const [name, src] of [['演奏', play], ['観戦', multi]]) check(`${name}: 空中の面と線 → 空中の手元の光 → 空中のノーツ の順に描く`, /lateSkyHits:/.test(src) && /drawSkyCover\(skyCover\);[\s\S]{0,120}drawSkyHits\(/.test(src));

// 2) 画素
let chromium; try { ({ chromium } = require(path.join(HERE, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP playwright が無いので、画素は見ない'); process.exit(failed ? 1 : 0); } }
const names = ['RHYTHM_ECLIPSE_FRONT', 'RHYTHM_CLEAR_DECK', 'rhythmSkyPlane', 'rhythmSkyLineX', 'RHYTHM_SKY_COVER_DIM', 'rhythmStackColors', 'rhythmSkyCoverShape'];
const body = require('@babel/parser').parse(play, { sourceType: 'script', plugins: ['jsx'] }).program.body;
const code = names.map(n => { const s = body.find(x => (x.type === 'FunctionDeclaration' && x.id.name === n) || (x.type === 'VariableDeclaration' && x.declarations[0].id.name === n)); return s ? play.slice(s.start, s.end) : ''; }).join('\n');

const inPage = ({ webgl, W, H, lift, look }) => {
  const area = document.createElement('div'); area.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px`; const cv = document.createElement('canvas'); area.appendChild(cv); document.body.appendChild(area);
  const R = RHYTHM_CANVAS_RENDERER, rect = { left: 0, top: 0, width: W, height: H }, D = 2;
  RHYTHM_JUDGMENT_LINE_Y.set(.88); RHYTHM_SKY_LIFT.ratio = lift; const clear = look === 'clear'; window.RHYTHM_SKY_LANE_LOOK = { id: clear ? 'em' : look }; // オプション「空中の道の見え方」の代わり
  R.attach(cv, { eclipse: true, webgl, clearView: clear }); if (R.backend !== (webgl ? 'webgl' : '2d')) return { skip: 'WebGL を作れない' };
  if (R.enableHits) R.enableHits(area); if (R.enableSkyHits) R.enableSkyHits(area);
  const cover = rhythmSkyCoverShape(rhythmSkyPlane(true, clear)), lineY = cover.line.y * H / 100, cx = W * .5 + W * .1, w = W * .1;
  // 地上のホールド: 空中の線をまたいで、上(面の下)から下(面の外)まで続く帯
  const top = lineY - H * .16, bot = lineY + H * .1, half = y => w * (.6 + .4 * y / H) / 2, band = [top, bot].map(y => ({ y, left: cx - half(y), right: cx + half(y) }));
  const note = { type: 'HOLD', lane: 3, subLane: 6, subLaneWidth: 2, timeMs: 2000, endTimeMs: 3000, index: 1 }, geo = () => ({ band, head: { cx, cy: bot, w: half(bot) * 2, h: 12 }, end: null, scale: 1, yRatio: bot / H, centerY: bot });
  const read = () => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d', { willReadFrequently: true }); if (webgl) { const gl = cv.getContext('webgl'), px = new Uint8Array(cv.width * cv.height * 4); gl.readPixels(0, 0, cv.width, cv.height, gl.RGBA, gl.UNSIGNED_BYTE, px); return (x, y) => { const k = ((cv.height - 1 - Math.round(y * D)) * cv.width + Math.round(x * D)) * 4, a = px[k + 3] / 255; return a ? [px[k] / a, px[k + 1] / a, px[k + 2] / a, a] : [0, 0, 0, 0]; }; } g.drawImage(cv, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; return (x, y) => { const k = (Math.round(y * D) * c.width + Math.round(x * D)) * 4; return [d[k], d[k + 1], d[k + 2], d[k + 3] / 255]; }; };
  const frame = (withCover, hit) => {
    R.begin(rect, { hasSky: true, lateSkyHits: true, visualTime: 1000, nowMs: hit || 5000, effect: 'LIGHT', dpr: D, maxDpr: D, sizeScale: 1 });
    if (hit) R.drawHits(H * .88 + 2); else R.drawNote(note, geo(), { alpha: 1, depthScale: 1, brightness: 1 });
    if (withCover) { R.drawSkyCover(cover); if (R.drawSkyHits) R.drawSkyHits(H * .88 + 2); }
    if (webgl && cv.getContext('webgl')) { const g = R.stageCtx && R.stageCtx(); if (g && g.ctx.flushPending) g.ctx.flushPending(); }
    return read();
  };
  // 目盛り(境目)を避けて、帯の中の1点で見る
  const marks = cover.marks || [], free = x => marks.every(m => Math.abs(m * W / 100 - x) > W * .012), xs = []; for (let x = cx - half(lineY) * .7; x <= cx + half(lineY) * .7; x += 1) if (free(x)) xs.push(x);
  const avg = (px, y) => { const s = [0, 0, 0]; let n = 0; for (const x of xs) { const p = px(x, y); if (p[3] < .1) continue; n++; for (let i = 0; i < 3; i++) s[i] += p[i]; } return s.map(v => v / Math.max(1, n)); };
  const bare = frame(false), on = frame(true), y0 = lineY - H * .05, yOut = lineY + H * (clear ? .095 : .07);  // 見やすい視点は、断面が厚く、その下に影がかかる
  const out = { core: avg(on, lineY), edge: [avg(bare, lineY - 1.75), avg(on, lineY - 1.75)], under: [avg(bare, y0), avg(on, y0)], outside: [avg(bare, yOut), avg(on, yOut)], n: xs.length };
  // 空中を叩いた光(出してから0.04秒)
  if (R.pushHit) {
    R.pushHit({ center: .5, width: .16, color: '#f0abfc', judgment: 'MARVELOUS', precise: false, big: false, sparkScale: 1, flick: '', finish: false, sky: true, skyHeight: 1 });
    const px = frame(true, performance.now() + 40); let best = 0; for (let x = W * .44; x < W * .56; x += 1) { const p = px(x, lineY - 3.6); best = Math.max(best, p[3] > .3 ? p.slice(0, 3).reduce((a, v) => a + Math.min(255, v), 0) : 0); } out.flash = best;
  }
  R.release && R.release(); area.remove(); return out;
};
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), light = a => a[0] * .3 + a[1] * .59 + a[2] * .11;
(async () => {
  const file = path.join(ROOT, 'monster-hero/data/rhythm-mode.js'); if (!fs.existsSync(file)) { console.log('✗ data/rhythm-mode.js が無い(先に node tools/build.js)'); process.exit(1); }
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  try {
    const page = await browser.newPage(); await page.setContent('<!doctype html><body style="margin:0"></body>'); await page.addScriptTag({ path: file }); await page.addScriptTag({ content: code });
    for (const webgl of [false, true]) for (const [tag, W, H, lift] of [['縦', 390, 844, .16], ['横', 844, 390, .39]]) for (const [look, name] of [['em', 'はっきり'], ['el', '控えめ'], ['none', 'なし'], ['clear', '見やすい視点']]) {
      const r = await page.evaluate(inPage, { webgl, W, H, lift, look }), who = `${webgl ? 'WebGL' : '2D'}・${tag}・${name}`; if (r.skip) { console.log(`SKIP ${who}: ${r.skip}`); continue; }
      const core = dist(r.core, [230, 253, 255]), edge = light(r.edge[1]) / light(r.edge[0]), dim = light(r.under[1]) / light(r.under[0]), outside = light(r.outside[1]) / light(r.outside[0]);
      check(`${who}: 地上の帯が横切っても、空中の線の芯は白く、すぐ外の縁は暗い`, r.n > 5 && core < 26 && edge < .82, `芯の色のずれ ${core.toFixed(0)}(26 まで)・縁 ${edge.toFixed(2)}倍`);
      check(`${who}: 面の下だけ${look === 'none' ? '暗くしない' : '少し暗い'}`, (look === 'none' ? Math.abs(dim - 1) < .02 : dim > .7 && dim < .92) && Math.abs(outside - 1) < .02, `下 ${dim.toFixed(2)}倍・外 ${outside.toFixed(2)}倍`);
      if (look === 'em' || look === 'clear') check(`${who}: 空中を叩いた光が、線の後ろに隠れない`, r.flash > 330, `明るさ ${Math.round(r.flash)}/765`);
    }
  } finally { await browser.close(); }
  console.log(failed ? `✗ ${failed}件` : '✓ 空中の線は、地上のノーツより手前に見える: OK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error('✗ 検査を回せなかった:', e && e.stack || e); process.exit(1); });

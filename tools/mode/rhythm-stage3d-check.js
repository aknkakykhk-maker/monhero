#!/usr/bin/env node
// 1つの立体の舞台(試作・30-rhythm-stage3d.jsx)の位置を、いまの式と突き合わせる。
//   node tools/mode/rhythm-stage3d-check.js
// シェーダーの place / liftAt / scaleAt を同じ式で計算し直し、判定線の高さで「カメラがどこにいても、いまの位置と同じ」ことと、
// 途中の高さでも、いまの投影(rhythmProjectBoundary・rhythmSkyLiftRatio・rhythmEclipseProjection)と同じことを確かめる。
// 式を写しただけにならないよう、シェーダーの文面そのものを JS に置き換えて動かす。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const src = fs.readFileSync(path.join(root, 'monster-hero/data/rhythm-mode.js'), 'utf8');
const stage = fs.readFileSync(path.join(root, 'monster-hero/src/parts/30-rhythm-stage3d.jsx'), 'utf8');
const cx = {}; vm.runInNewContext(src, cx);
const g = vm.runInContext(`({boundary:rhythmProjectBoundary,scale:rhythmProjectionScale,lift:rhythmSkyLiftRatio,L:RHYTHM_JUDGMENT_LINE_Y,S:RHYTHM_SKY_LIFT,
  make:rhythmEclipseProjection,rise:RHYTHM_SKY_RISE_MODE,cam:RHYTHM_PROJECTION_CAMERA,road:RHYTHM_ROAD_WIDTH,depth:rhythmProjectionDepth})`, cx);
// シェーダーの共通部を取り出して JS へ
const text = /const CAMERA=([\s\S]*?);\n  const PRECISION/.exec(stage)[1];
const glsl = vm.runInNewContext(text);
const body = glsl.slice(glsl.indexOf('float scaleAt'));
const js = body.replace(/float (\w+)\(([^)]*)\)\{/g, (_, n, a) => `function ${n}(${a.replace(/float /g, '')}){`)
  .replace(/vec[34] (\w+)\(([^)]*)\)\{/g, (_, n, a) => `function ${n}(${a.replace(/float /g, '')}){`)
  .replace(/vec2 p=vec2\(([^;]*)\)\/w;/, 'var p=((a,b)=>({x:a/w,y:b/w}))($1);').replace(/return vec3\(p,w\);/, 'return {x:p.x,y:p.y,z:w};')
  .replace(/float (\w)=/g, 'var $1=').replace(/function place[\s\S]*$/, '');
const near = (a, b, msg, tol = 0.02) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} と ${b}`);
let n = 0;
for (const [W, H] of [[390, 844], [844, 390], [320, 568]]) for (const type of ['A', 'B']) for (const road of [1, .86]) {
  g.rise.set(type); g.road.set(road); g.S.set(W > H);
  const line = g.L.ratio, rect = { width: W, height: H }, proj = g.make();
  for (const pose of [{ pitch: 0, pan: 0 }, { pitch: 1, pan: .12 }, { pitch: -1, pan: -.14 }, { pitch: .4, pan: -.05 }]) for (const slope of [0, .04, -.05]) {
    proj.update(pose, rect, line);
    const lift = g.S.ratio * H, top = g.cam.top;
    const env = { max: Math.max, min: Math.min, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
      uCam: { x: proj.shiftX, y: proj.shiftY, z: proj.depth, w: 1 / (H * line) }, uView: { x: W, y: H, z: slope, w: top },
      uRoad: { x: road, y: type === 'B' ? lift / g.depth(line) : lift / (line * H), z: type === 'B' ? 1 : 0, w: 0 } };
    vm.runInNewContext(js, env);
    for (const lane of [0, 1.5, 3, 6]) for (const yr of [.05, .3, .6, line, .95]) for (const sky of [0, .5, 1]) {
      const x0 = g.boundary(lane, yr) * W, y0 = yr * H, up = g.lift(yr) * H * sky;
      near(env.scaleAt(y0) * road, g.scale(yr), '奥の縮み', 1e-6);
      near(env.liftAt(y0) * sky, up, '持ち上げ');
      const got = env.screenAt(x0, y0, env.liftAt(y0) * sky);
      const p = { l: x0, r: x0, y: y0 - up }; proj.row(p, 'l', 'r', 'y', y0);
      near(got.x, p.l, '横の位置'); near(got.y, p.y + slope * (p.l - W / 2), '縦の位置');
      if (yr === line) { near(got.x, x0, '判定線の横の位置'); near(got.y, y0 - up + slope * (x0 - W / 2), '判定線の縦の位置'); }
      n++;
    }
  }
}
// 厚みのある板: 画面での上の端と下の端が、いまの板の中心から同じだけ離れていること(地上・空中とも)
{
  const vs = stage.slice(stage.indexOf("const SLAB_VS="), stage.indexOf("const SLAB_FS="));
  const pick = (re, what) => { const m = re.exec(vs); assert.ok(m, `板のシェーダーの ${what} が読めない`); return m[1]; };
  const T = pick(/float T=([^;]+);/, 'T'), D = pick(/float D=([^;]+);/, 'D'), front = pick(/float front=([^;]+);/, 'front'), dz0 = pick(/float dz=([^;]+);/, 'dz'), lift = pick(/float lift=([^;]+?)(?:\+uGrow[^;]*)?;/, 'lift');
  for (const y of [60, 312, 674]) for (const up of [0, 60, 153]) for (const [H, thick] of [[9, .4], [18, .44], [24, .4]]) {
    const at = (by, bz) => { const e = { aI0: { x: 100, y, z: 40, w: up }, aI1: { x: H, y: thick }, aBase: { x: 1, y: by, z: bz, w: 0 }, uGrow: 0, k: 1, H };
      e.T = vm.runInNewContext(T, e); e.D = vm.runInNewContext(D, e); e.front = vm.runInNewContext(front, e); e.dz = vm.runInNewContext(dz0, e); return e.front - e.dz - vm.runInNewContext(lift, e); };
    near(at(1, 1), y - up - H / 2, '板の上の端', 1e-6); near(at(-1, 0), y - up + H / 2, '板の下の端', 1e-6); n += 2;
  }
}
// 既定は切。デバッグの印だけで入る
{
  const at = v => vm.runInNewContext(stage.slice(stage.indexOf('const RHYTHM_STAGE3D_KEY'), stage.indexOf('// 重さの段')) + ';rhythmStage3dPreference()', { localStorage: { getItem: () => v } });
  for (const v of [null, '', 'off', '1', 'ON']) assert.equal(at(v), '', '既定は切');
  assert.equal(at('on'), 'on');
}
console.log(`✓ 立体の舞台の位置: いまの投影と一致(${n}点・ずれ 0.02px 以内・判定線はカメラと傾きによらず同じ)`);

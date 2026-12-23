#!/usr/bin/env node
// 技の演出の強化の共通の部品(monster-hero/src/parts/24-battle-fx-boost-gl.jsx)を、本物のブラウザの WebGL で確かめる。
//   ・公開の印が切なら何も作らない / 絵の重ね方(通常・加算・塗り替え)の色が合う / 組の絵の上限を超えたら古い組から手放す
//   ・戦いを出たら canvas を 1×1 にしてから手放す / 途中で失われたら「使えない」に変わり、次の戦いで作り直す / 重いときの弱
//   ・映像(EXスキル・ボスの必殺技)が途中で軽い描き方へ替わる時に、1コマも消えない
//   node tools/battle/battle-fx-boost-check.js
'use strict';
const fs = require('fs'), path = require('path');
const { loadPlaywright } = require('./lib/tactics-battle-page');
const ROOT = path.resolve(__dirname, '../..');
const SRC = path.join(ROOT, 'monster-hero/src/parts/24-battle-fx-boost-gl.jsx');

// 音は、組み立ての表の時刻(当たる絵の瞬間)にそのまま鳴らす。now を付けない口だと、音の部品の先読みで 0.1秒遅れる(2026-12-23)
const lateSounds = () => fs.readdirSync(path.dirname(SRC)).filter((f) => /^24-battle-fx-boost.*\.jsx$/.test(f)).flatMap((f) => fs.readFileSync(path.join(path.dirname(SRC), f), 'utf8').split('\n')
  .flatMap((l, n) => [...l.replace(/^\s*\/\/.*$/, '').matchAll(/Audio_\.playSe\w*\((?:[^()]|\([^()]*\))*\)/g)].map((m) => ({ at: `${f}:${n + 1}`, call: m[0] }))));

(async () => {
  // メモリの少ない端末かの判定(10-core.jsx)も、本物の行をそのまま一緒に動かす
  const low = fs.readFileSync(path.join(path.dirname(SRC), '10-core.jsx'), 'utf8').match(/^const FX_LOW_MEMORY_GB = .*\n^const fxLowMemoryDevice = .*$/m);
  if (!low) { console.log('NG: 10-core.jsx に fxLowMemoryDevice が見つからない'); process.exit(1); }
  const code = `${low[0]}\n${fs.readFileSync(SRC, 'utf8')}`;
  const br = await loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let out;
  const errors = [];
  try {
    const pg = await br.newPage();
    pg.on('pageerror', (e) => errors.push(String(e)));
    await pg.setContent('<!doctype html><body></body>');
    out = await pg.evaluate(async (src) => {
      const R = [], ok = (name, pass, note = '') => R.push({ name, pass: !!pass, note: String(note) });
      const make = (flag, order = []) => new Function('order', `const BATTLE_FX_BOOST_PUBLIC_RELEASE=${flag};const MEM_HELD={add(){}};${src};return {BATTLE_FX_BOOST,battleFxBoostOn,battleFxBoostTint,battleFxBoostQuality,BATTLE_FX_BOOST_TEX_MAX};`)(order);
      const cv = (w = 1, h = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; document.body.appendChild(c); return c; };
      const solid = (w, h, col) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, w, h); return c; };
      const px = (c, x, y) => { const g = c.getContext('webgl'), b = new Uint8Array(4); g.readPixels(x, c.height - 1 - y, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); return [...b]; };
      const near = (a, b, d = 6) => a.every((v, i) => Math.abs(v - b[i]) <= d);

      const off = make(false), c0 = cv();
      ok('印が切なら使えない・WebGL を作らない', !off.battleFxBoostOn() && !off.BATTLE_FX_BOOST.usable() && off.BATTLE_FX_BOOST.open(c0) === null && !!c0.getContext('2d'));

      window.__mhBattleFxBoostSoft = true;
      const on = make(true), B = on.BATTLE_FX_BOOST;
      ok('軽さ「軽め」「最軽量」・省エネでは使わない', B.usable({ load: 'RICH' }) && B.usable({ load: 'STANDARD' }) && !B.usable({ load: 'LIGHT' }) && !B.usable({ load: 'MINIMAL' }) && !B.usable({ eco: true }));
      // メモリの少ない端末: 4GB 以下は今までの演出(豪華・標準を選んでいても)。8GB・教えてくれない・読めない時は新しい演出
      const gb = (v) => Object.defineProperty(navigator, 'deviceMemory', { configurable: true, get: () => { if (v === 'throw') throw new Error('x'); return v; } });
      const shows = (v) => { gb(v); const k = cv(), made = B.open(k); const r = on.battleFxBoostOn() && B.usable({ load: 'RICH' }) && !!made; B.close(); return r; };
      gb(4); const c4 = cv();
      ok('4GB の端末では使わない・WebGL を作らない', !on.battleFxBoostOn() && B.open(c4) === null && !!c4.getContext('2d'));
      ok('4GB の端末では、自分で豪華・標準を選んでいても使わない', !B.usable({ load: 'RICH' }) && !B.usable({ load: 'STANDARD' }) && !shows(2) && !shows(0.5));
      ok('8GB の端末では使う', shows(8));
      ok('メモリの大きさを教えない端末・読めない値では使う', shows(undefined) && shows(null) && shows(0) && shows(-1) && shows(NaN) && shows('4') && shows('throw'));
      gb(4); window.__mhBattleFxBoostPreview = true;
      ok('撮る道具・デバッグで選んだ時は、4GB でも見られる', on.battleFxBoostOn());
      delete window.__mhBattleFxBoostPreview; delete navigator.deviceMemory;
      const c = cv(), r = B.open(c);
      ok('作れる', !!r);
      r.resize(100, 200, 1);
      const red = solid(64, 64, 'rgb(200,40,20)');
      r.addSet('a', red, { all: [0, 0, 64, 64] }); r.addSet('b', solid(64, 64, 'rgb(0,100,200)'), { all: [0, 0, 64, 64] });
      const A = r.sprite('a', 'all'), Bl = r.sprite('b', 'all');
      const shot = (f, bloom = 0) => { r.begin(); f(); r.flush(bloom); };
      shot(() => r.draw(A, 10, 20, 40, 40));
      ok('置いた所だけに、元の色で出る', near(px(c, 30, 40), [200, 40, 20, 255]) && near(px(c, 70, 40), [0, 0, 0, 0]), px(c, 30, 40));
      shot(() => { r.alpha = 0.5; r.draw(A, 10, 20, 40, 40); });
      ok('濃さ半分', near(px(c, 30, 40), [100, 20, 10, 128]), px(c, 30, 40));
      shot(() => { r.draw(A, 0, 0, 100, 200); r.add = 1; r.alpha = 0.5; r.draw(Bl, 0, 0, 100, 200); });
      ok('加算', near(px(c, 50, 90), [200, 90, 120, 255]), px(c, 50, 90));
      shot(() => { r.tint = on.battleFxBoostTint('#102030', 1); r.draw(A, 0, 0, 100, 200); });
      ok('塗り替え', near(px(c, 50, 90), [16, 32, 48, 255]), px(c, 50, 90));
      shot(() => { r.save(); r.translate(50, 100); r.rotate(Math.PI / 2); r.draw(A, 10, -5, 30, 10); r.restore(); r.draw(Bl, 0, 0, 10, 10); });
      ok('回して置く・元に戻る', px(c, 50, 125)[0] > 180 && px(c, 85, 100)[3] === 0 && px(c, 5, 5)[2] > 180);
      shot(() => { r.reveal = [32, 32, 0, 1.6]; r.draw(A, 0, 0, 100, 100); });
      ok('角度で少しずつ見せる', px(c, 75, 60)[3] > 200 && px(c, 25, 40)[3] === 0, [px(c, 75, 60), px(c, 25, 40)]);
      shot(() => { r.add = 1; r.draw(A, 30, 80, 40, 40); }, 0.5);
      ok('にじみは加算の物のまわりに出る', px(c, 73, 100)[0] > 6, px(c, 73, 100));
      shot(() => { r.draw(A, 40, 90, 20, 20); }, 0.5);
      ok('通常の重ねはにじまない', px(c, 66, 100)[0] === 0);
      shot(() => { for (let i = 0; i < 9000; i++) r.draw(A, 0, 0, 10, 10); r.strip(A, [[0, 0], [50, 50], [90, 60]], 6, 2, 1); });
      ok('多すぎる四角で止まらない', c.getContext('webgl').getError() === 0);
      const act = r.actor('enemy', red);
      ok('画面の絵を写す・同じ絵は写し直さない', act && r.actor('enemy', red) === act);

      const n = 1024 * 2, per = n * n * 4;
      for (let i = 0; i < 4; i++) { r.begin(); r.addSet(`big${i}`, solid(n, n, '#123'), { all: [0, 0, n, n] }); }
      ok('組の絵の上限を超えたら古い組から手放す', per * 2 <= on.BATTLE_FX_BOOST_TEX_MAX && r.hasSet('big3') && !r.hasSet('big0') && r.sprite('a', 'all') === null && A.set.tex === null);
      ok('手放した組の絵を置いても止まらない', (() => { r.begin(); r.draw(A, 0, 0, 9, 9); return r.flush(0.2); })());

      const url = red.toDataURL();
      ok('読んで使える', await B.load('late', url, { all: [0, 0, 64, 64] }) && r.hasSet('late'));
      const wait = B.load('after', url, { all: [0, 0, 64, 64] });
      // 手放す順番: 大きさを 1×1 にしてから loseContext
      const g = c.getContext('webgl'), ext = g.getExtension('WEBGL_lose_context'), seen = [], real = ext.loseContext.bind(ext);
      const get = g.getExtension.bind(g); g.getExtension = (k) => (k === 'WEBGL_lose_context' ? { loseContext: () => { seen.push(`${c.width}x${c.height}`); real(); } } : get(k));
      B.close();
      ok('canvas を 1×1 にしてから手放す', seen.join() === '1x1' && g.isContextLost() && B.renderer === null, seen);
      ok('戦いを出たあとに届いた絵は捨てる', (await wait) === false);
      ok('手放したあとに描いても止まらない', r.flush(0.2) === false && r.actor('x', red) === null && r.bytes() === 0);

      const c2 = cv(), r2 = B.open(c2); r2.resize(50, 50, 1);
      c2.getContext('webgl').getExtension('WEBGL_lose_context').loseContext(); await new Promise((f) => setTimeout(f, 60));
      ok('途中で失われたら使えないに変わる', !B.usable() && B.renderer === null && r2.flush(0) === false);
      B.close(); const r3 = B.open(cv());
      ok('次の戦いで作り直す', !!r3 && B.usable()); B.close();
      for (let i = 0; i < 40; i++) { const k = cv(), x = B.open(k); if (!x) { ok('40回開け閉めしても作れる', false, i); break; } x.resize(390, 844, 1); B.close(); k.remove(); if (i === 39) ok('40回開け閉めしても作れる', true); }

      const q = on.battleFxBoostQuality();
      for (let i = 0; i < 100; i++) q.frame(17); const a = q.level;
      for (let i = 0; i < 30; i++) q.frame(900); const b = q.level;
      for (let i = 0; i < 10; i++) { q.frame(60); q.rest(); } const d = q.level;
      for (let i = 0; i < 24; i++) q.frame(34); const e = q.level;
      for (let i = 0; i < 100; i++) q.frame(10);
      ok('重いコマが続いたときだけ弱へ・戻さない', a === 'full' && b === 'full' && d === 'full' && e === 'lite' && q.level === 'lite', [a, b, d, e]);
      return R;
    }, code);
    // 四角に分けて貼る絵の継ぎ目に、横に長いすき間が出ない(2026-12-23 フロリエルの花に1コマだけ横線が出た)。真っすぐに近い傾きで少しずつ回して、いちばん長いすき間を数える
    out.push(await pg.evaluate(([src]) => {
      const B = new Function(`const BATTLE_FX_BOOST_PUBLIC_RELEASE=true;const MEM_HELD={add(){}};${src};return BATTLE_FX_BOOST;`)(), c = document.createElement('canvas'); document.body.append(c);
      const r = B.open(c); r.resize(300, 300, 2.5); const k = document.createElement('canvas'); k.width = k.height = 480; const x = k.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 480, 480);
      const mesh = []; for (let i = 0; i < 12; i++) { const l = [170, 60, 210, 45, 90, 25, 0, 12, 70, 100, 30, 140][i]; mesh.push(l, i * 40, 480 - l * 1.7 | 0, 40); }
      r.addSet('seam', k, { a: [0, 0, 480, 480] }, { a: mesh }); const sp = r.sprite('seam', 'a'), g = c.getContext('webgl2') || c.getContext('webgl'), w = c.width, h = c.height, n = new Uint8Array(w * h * 4); let long = 0;
      for (let i = 0; i < 240; i++) {
        const f = 0.5 * (1 + 0.018 * Math.sin(i / 6)); r.begin(); r.save(); r.translate(150 + i * 0.0137, 150 + i * 0.0071); r.rotate((i - 120) / 120 * 0.008); r.scale(f, f); r.draw(sp, -240, -240, 480, 480); r.restore(); r.flush(0); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, n);
        for (let y = 1; y < h - 1; y++) { let run = 0; for (let q = 0; q < w; q++) { const at = (y * w + q) * 4 + 3; if (n[at] < 128 && n[at - w * 4] > 200 && n[at + w * 4] > 200) { run++; if (run > long) long = run; } else run = 0; } }
      }
      const mid = n[(Math.floor(h / 2) * w + Math.floor(w / 2)) * 4 + 3]; B.close(); c.remove();
      return { name: '四角に分けた絵の継ぎ目に、長い横線が出ない', pass: mid > 200 && long < 40, note: `いちばん長いすき間 ${long}画素 / まん中の濃さ ${mid}` };
    }, [code]));
    // 映像(EXスキル・ボスの必殺技)が途中で軽い描き方へ替わる時、面が空のまま画面に出ない(2026-12-23 に1コマ消えていた)。
    //   面は大きさを変えると中身が消えるので、変えてよいのは描く時だけ。画面の更新は、毎秒30回の端末をまねて手で進める
    out.push(...await pg.evaluate(async (src) => {
      const real = window.requestAnimationFrame; let q = []; window.requestAnimationFrame = (f) => q.push(f);
      try {
        const Film = new Function(`${src};return BattleFxBoostExFilm;`)(), R = [];
        for (const [name, boss, show] of [['EXスキル', false, 'wings'], ['ボスの必殺技', true, 'wings']]) {
          Film.weak = false; const box = document.createElement('div'), cv = document.createElement('canvas'), img = document.createElement('canvas'); img.width = img.height = 64; img.getContext('2d').fillRect(8, 8, 48, 48); box.append(cv); document.body.append(box);
          const film = new Film(cv, 200, 400, { boss, img, name: '検査の技', tag: '検査', c1: '#ff8080', c2: '#802020', show }), c = film.K.cv, g = film.K.g, full = c.width; let hollow = 0;
          const ink = () => { const n = new Uint8Array(c.width * c.height * 4); g.readPixels(0, 0, c.width, c.height, g.RGBA, g.UNSIGNED_BYTE, n); return n.some((v, i) => i % 4 === 3 && v); };
          for (let i = 0; i < 30; i++) { film.draw(300 + i * 30); if (!ink()) hollow++; const w2 = c.width, L = q; q = []; L.forEach((f) => f(i * 33.4)); if (c.width !== w2) hollow++; }
          R.push({ name: `${name}の映像: 軽い描き方へ替わる時に1コマも消えない`, pass: Film.weak === true && c.width === 120 && full > 120 && hollow === 0, note: `空 ${hollow}コマ / 幅 ${full}→${c.width} / 替わった ${Film.weak}` });
          film.free(); box.remove();
        }
        Film.close(); return R;
      } finally { window.requestAnimationFrame = real; }
    }, fs.readFileSync(path.join(path.dirname(SRC), '24-battle-fx-boost-excut.jsx'), 'utf8')));
  } finally { await br.close(); }
  const sounds = lateSounds(), late = sounds.filter((x) => !/\bnow: true\b/.test(x.call));
  out.push({ name: `音を絵に合わせて今すぐ鳴らす(now・${sounds.length}か所)`, pass: sounds.length >= 5 && !late.length, note: late.map((x) => `${x.at} ${x.call}`).join(' / ') || '鳴らす所が見つからない' });
  const bad = out.filter((x) => !x.pass);
  for (const x of out) console.log(`${x.pass ? 'OK' : 'NG'} ${x.name}${x.pass ? '' : ` … ${x.note}`}`);
  { // 分かれたパンドラのマスク: 印が切の間は、事前ダウンロードの一覧に載せない
    const { buildManifest, BOOST_ONLY_RE } = require('../build-asset-manifest.js'), n = (battleBoost) => Object.keys(buildManifest({ battleBoost, monsucBout: false }).manifest.files).filter((f) => BOOST_ONLY_RE.test(f)).length, a = n(false), b = n(true);
    console.log(`${a === 0 && b === 2 ? 'OK' : 'NG'} 分かれたパンドラのマスクは、印が切なら一覧に0枚・入なら2枚(${a}/${b})`); if (a !== 0 || b !== 2) bad.push('pandora-mask');
  }
  errors.forEach((e) => console.log('NG ページのエラー', e));
  if (bad.length || errors.length) process.exit(1);
  console.log(`技の演出の強化の共通の部品: ${out.length} 件すべて OK`);
})().catch((e) => { console.error(e); process.exit(1); });

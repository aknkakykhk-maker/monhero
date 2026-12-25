// 染め直した絵を「裏の作業(Worker)」で作る仕組みを、実際のブラウザで確かめる(2026-10-09)。
//
//   node tools/image/dye-recolor-worker-check.js
//
// 【なぜ要るか】
// 起動して初めてマスモン一覧を開くと、染色した子の数×部位の数だけ、1024px前後の絵を1画素ずつ染め直して
// PNGへ書き出す処理が画面と同じ所で走り、40体(半分が染色)で一覧が出るまで4秒・止まっていた合計3.4秒
// (ユーザー報告「ゲームを始めてマスモン一覧を押すと少し固まる」)。染め直しを Worker へ移し、絵は blob: のURLで渡す。
//
// 【見かた】
// ① 裏の作業で作った絵が、画面側で作った絵と1画素も違わない(縮小して作るモッチーは画面側のまま)
// ② 染色したマスモン40体のセーブで、起動して初めてマスモン一覧を開いても長く止まらない(止まった合計1.5秒未満・最長0.4秒未満)
// ③ 染め絵の控えの上限を超えるほど持っていても、表示中の絵が欠けない(blob: のURLを使用中に片づけない)
// ④ 部位の絵(getDyeRegionMasks・2026-12-25 から裏の作業)が、画面側で作った絵と1画素も違わない。裏の作業が使えない・返事をしない端末でも同じ絵が出る
const http = require('http');
const path = require('path');
const fs = require('fs');

const ROOT = path.join(__dirname, '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) {
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); }
}

const { passBoot } = require('../boot/pass-boot'); // 起動の画面を通る共通の部品。ブラウザを開く前に読む(1回目の「画面をタップ」も押す)

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// 画面が30秒答えなければ、そこで止めて理由を出す(前は10分の時間切れまで待っていた・2026-12-25)。
//   描く側のプロセスが計算を続けていれば、ゲームの側が回り続けている疑い。手が空いていれば、ブラウザの側で止まった疑い。文を分け、ゲームの不具合がブラウザの癖に紛れないようにする
const rendererTicks = () => {
  const all = fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x)).map((p) => { try { const t = fs.readFileSync(`/proc/${p}/stat`, 'utf8'), f = t.slice(t.lastIndexOf(')') + 2).split(' '); return { p: +p, pp: +f[1], t: +f[11] + +f[12] }; } catch (_) { return null; } }).filter(Boolean);
  const mine = new Set([process.pid]); for (let n = 0; n !== mine.size;) { n = mine.size; for (const x of all) if (mine.has(x.pp)) mine.add(x.p); }
  return all.filter((x) => mine.has(x.p)).reduce((s, x) => { try { return s + (fs.readFileSync(`/proc/${x.p}/cmdline`, 'utf8').includes('--type=renderer') ? x.t : 0); } catch (_) { return s; } }, 0);
};
const waitMs = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = async (page, where, fn, arg, limit = 30000) => {
  const none = {}, got = await Promise.race([page.evaluate(fn, arg), waitMs(limit).then(() => none)]);
  if (got !== none) return got;
  let busy = null; try { const a = rendererTicks(); await waitMs(3000); busy = (rendererTicks() - a) / 300; } catch (_) { /* 数えられない台 */ }
  console.log(`  画面のプロセスの計算: ${busy == null ? '数えられない' : `1秒あたり ${Math.round(busy * 1000)}ms`}`);
  check(`${where[0]}: 画面が答えない(${busy != null && busy < 0.1 ? 'ブラウザの側で止まった疑い' : 'ゲームの側が回り続けている疑い'})`, false, where[1]);
  console.log(`NG ${failed}件`); process.exit(1); // 固まった画面は、閉じる命令も返らない事があるので待たない
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});


const BASES = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro', 'Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi', 'Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost', 'Spooky'];
const COLORS = ['red', 'orange', 'yellow', 'lime'];
const makeMasus = (n) => Array.from({ length: n }, (_, i) => ({ id: 'm' + i, baseId: BASES[i % BASES.length], name: 'テスト' + i, bondXp: 1000 + i, createdAt: i + 1,
  ...(i % 2 === 0 ? { colors: [COLORS[i % 4], COLORS[(i + 1) % 4], COLORS[(i + 2) % 4]] } : {}) }));

(async () => {
  const server = await serve();
  const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    // ① 同じ絵になるか
    {
      const page = await browser.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => typeof getRecoloredImage === 'function' && typeof ALL_PLAYER_MONSTERS !== 'undefined', null, { timeout: 90000 });
      const rows = await page.evaluate(async () => {
        const px = async (url) => { const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d'); x.drawImage(img, 0, 0); return [c.width, c.height, x.getImageData(0, 0, c.width, c.height).data]; };
        const out = [];
        for (const [baseId, color, idx] of [['Mocchi', 'red', 0], ['Tiger', 'lime', 0], ['Ham', 'orange', 1], ['Kuromy', 'yellow', 0], ['Melody', 'red', 0], ['Eiki', 'lime', 2]]) {
          const src = ALL_PLAYER_MONSTERS[baseId].imgUrl;
          _dyeRecolorCache.clear(); _dyeRecolorWorkerBroken = false;
          const a = await getRecoloredImage(src, color, baseId, idx);
          _dyeRecolorCache.clear(); const keep = _dyeRecolorWorker; _dyeRecolorWorker = null; _dyeRecolorWorkerBroken = true;
          const b = await getRecoloredImage(src, color, baseId, idx);
          _dyeRecolorCache.clear(); _dyeRecolorWorker = keep; _dyeRecolorWorkerBroken = false;
          if (!a || !b) { out.push({ baseId, ok: false, why: `作れなかった worker=${!!a} 画面側=${!!b}` }); continue; }
          const [w1, h1, d1] = await px(a); const [w2, h2, d2] = await px(b);
          // 新しい染め方(DYE_V2_ON)は、絵を縮めてから染める。縮め方が画面側と裏の作業でわずかに違うので、2つに分けて見る:
          //   染める計算 = 元の大きさのまま両方で染めて、1画素も違わない / 縮めた絵 = 見えている所の色のずれが平均で1未満(255段階)
          if (typeof DYE_V2_ON !== 'undefined' && DYE_V2_ON) {
            const im = new Image(); im.src = src; await im.decode(); const W = im.naturalWidth, H = im.naturalHeight, dye = _regionDyeSettingFor(baseId, idx);
            const [, , full] = await px(await _recolorInWorker(src, W, H, _resolveColorTarget(color), dye));
            const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'); cx.drawImage(im, 0, 0); const own = cx.getImageData(0, 0, W, H); _recolorImageData(own.data, color, baseId, idx); cx.putImageData(own, 0, 0);
            const [, , side] = await px(cv.toDataURL());
            let calc = 0, sum = 0, seen = 0; for (let i = 0; i < full.length; i++) if (full[i] !== side[i]) calc++;
            if (w1 === w2 && h1 === h2) for (let i = 0; i < d1.length; i += 4) if (d1[i + 3] > 250) { seen += 3; for (let j = 0; j < 3; j++) sum += Math.abs(d1[i + j] - d2[i + j]); }
            const mean = seen ? sum / seen : 99;
            out.push({ baseId, ok: calc === 0 && mean < 1, why: `元の大きさ ${W}x${H} で違う値 ${calc}個 / 縮めた ${w1}x${h1} のずれ 平均${mean.toFixed(3)}`, worker: a.startsWith('blob:') });
            continue;
          }
          let diff = 0; if (w1 !== w2 || h1 !== h2) diff = -1; else for (let i = 0; i < d1.length; i++) if (d1[i] !== d2[i]) diff++;
          out.push({ baseId, ok: diff === 0, why: `${a.slice(0, 5)} ${w1}x${h1} / 画面側 ${w2}x${h2} 違う値 ${diff}個`, worker: a.startsWith('blob:') });
        }
        return out;
      });
      for (const r of rows) check(`① ${r.baseId}: 裏の作業で作った絵が画面側と同じ`, r.ok, r.why);
      check('① 縮小しない絵は、裏の作業(blob:)で作っている', rows.filter((r) => r.baseId !== 'Mocchi').every((r) => r.worker), JSON.stringify(rows.map((r) => [r.baseId, r.worker])));
      await page.close();
    }
    // ④ 部位の絵。作り方を3通りに替えて、同じ絵になるか
    {
      const page = await browser.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => typeof getDyeRegionMasks === 'function' && typeof ALL_PLAYER_MONSTERS !== 'undefined', null, { timeout: 90000 });
      const [rows, late] = await page.evaluate(async () => {
        const px = async (url) => { const img = new Image(); img.src = url; await img.decode(); const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0); return [c.width, x.getImageData(0, 0, c.width, c.height).data]; };
        const same = async (a, b) => { if (!a || !b || a.length !== b.length) return -1; let diff = 0; for (let k = 0; k < a.length; k++) { const [w1, d1] = await px(a[k]), [w2, d2] = await px(b[k]); if (w1 !== w2 || d1.length !== d2.length) return -1; for (let i = 3; i < d1.length; i += 4) if (d1[i] !== d2[i]) diff++; } return diff; };
        const post = Worker.prototype.postMessage; let asked = 0, mute = false, held = null, broke = false; Worker.prototype.postMessage = function (m, ...r) { if (m && m.ink) { asked++; if (broke) throw new Error('渡せない'); if (mute) { held = () => post.call(this, m, ...r); return undefined; } } return post.call(this, m, ...r); };
        const make = async (id, how) => { _dyeRegionMaskCache.clear(); asked = 0; const keep = _dyeRecolorWorker, ms = _dyeMaskWait.ms;
          if (how === 'broken') { _dyeRecolorWorker = null; _dyeRecolorWorkerBroken = true; } if (how === 'mute') { mute = true; _dyeMaskWait.ms = 50; await new Promise((r) => setTimeout(r, 60)); }
          const u = await getDyeRegionMasks(id, ALL_PLAYER_MONSTERS[id].imgUrl), n = asked; _dyeRecolorWorker = keep; _dyeRecolorWorkerBroken = false; mute = false; _dyeMaskWait.ms = ms; return [u, n]; };
        const fresh = () => { _dyeMaskWait.off = false; };
        // 染めた子がたくさん並んでいる時(静かな形)は頼まない
        _dyedShown = DYE_CROWD + 1; const [d0, plain] = await make('Mocchi', 'worker'), quiet = _dyeCrowded(); _dyedShown = DYE_CROWD;
        const who = [_dyeIsChromium(window.navigator), _dyeIsChromium({}), _dyeIsChromium({ userAgentData: {} }), _dyeIsChromium({ userAgentData: { brands: [{ brand: 'Safari' }] } }), _dyeIsChromium(null), _dyeIsChromium({ userAgentData: { brands: [{ brand: 'Not A Brand' }, { brand: 'Chromium' }] } }), quiet, _dyeCrowded()];
        const out = []; for (const id of ['Mocchi', 'Pandora', 'Eiki', 'Tiger', 'Iblis', 'Ghost']) { const [w, n] = await make(id, 'worker'), [m, n2] = await make(id, 'broken'), [q, n3] = await make(id, 'mute'); fresh(); out.push({ id, parts: w && w.length, asked: n, side: n2, muted: n3, a: await same(w, m), b: await same(m, q) }); }
        // 返事が無かった後: 次の子は頼まない → 遅れて返事が届いたら、また頼む / 渡す所で失敗しても、待ちの控えを残さない
        const [, first] = await make('Mocchi', 'mute'), off1 = _dyeMaskWait.off, [, second] = await make('Tiger', 'worker'); held(); for (let i = 0; i < 100 && _dyeMaskWait.off; i++) await new Promise((r) => setTimeout(r, 100)); const off2 = _dyeMaskWait.off, [, third] = await make('Tiger', 'worker'), size = _dyeRecolorWaiting.size; broke = true; const [b] = await make('Mocchi', 'worker'); broke = false; out.late = { first, off1, second, off2, third, broke: b && b.length, left: _dyeRecolorWaiting.size - size, plain, made: d0 && d0.length, who }; return [out, out.late];
      });
      check('④ 返事が来なければ次からは頼まず、遅れて返事が届いたらまた頼む', late.first === 1 && late.off1 && late.second === 0 && !late.off2 && late.third === 1, JSON.stringify(late));
      check('④ 裏の作業へ渡せない時も部位の絵ができ、待ちの控えが残らない', late.broke >= 3 && late.left === 0, JSON.stringify(late));
      check('④ 静かな形にするのは Chromium 系で、染めた絵が境目を超えて並んだ時だけ(名乗りが無い・読めない時は速い形)', JSON.stringify(late.who) === '[true,false,false,false,false,true,true,false]', JSON.stringify(late.who));
      check('④ 染めた子がたくさん並んでいる時は、部位の絵を画面側で作る(裏の作業へは頼まない)', late.plain === 0 && late.made >= 3, JSON.stringify(late));
      for (const r of rows) check(`④ ${r.id}: 部位の絵 ${r.parts}枚が、裏の作業・画面側・返事が無い時で同じ`, r.a === 0 && r.b === 0 && r.parts >= 3, `違う画素 ${r.a}個 / ${r.b}個`);
      check('④ 部位の絵は裏の作業に頼んでいる(使えない時は頼まない)', rows.every((r) => r.asked === 1 && r.side === 0 && r.muted === 1), JSON.stringify(rows.map((r) => [r.id, r.asked, r.side, r.muted])));
      await page.close();
    }
    // ⑤ 焼いた1枚を PNG に固める所(_canvasPng)。裏の作業で固めても同じ絵・使えない時は画面側で固める
    {
      const page = await browser.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => typeof _canvasPng === 'function' && typeof ALL_PLAYER_MONSTERS !== 'undefined', null, { timeout: 90000 });
      const rows = await page.evaluate(async () => {
        const px = async (blob) => { const b = await createImageBitmap(blob), c = document.createElement('canvas'); c.width = b.width; c.height = b.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(b, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
        const post = Worker.prototype.postMessage, blobOf = HTMLCanvasElement.prototype.toBlob; let asked = 0, side = 0, mute = false; Worker.prototype.postMessage = function (m, ...r) { if (m && m.bmp) { asked++; if (mute) return undefined; } return post.call(this, m, ...r); }; HTMLCanvasElement.prototype.toBlob = function (...a) { side++; return blobOf.apply(this, a); };
        const out = []; for (const id of ['Mocchi', 'Pandora', 'Eiki', 'Ghost']) { const im = new Image(); im.src = ALL_PLAYER_MONSTERS[id].imgUrl; await im.decode(); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * 0.7); c.height = Math.round(im.naturalHeight * 0.7); const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height); x.globalAlpha = 0.43; x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#3a7fd1'; x.fillRect(0, 0, c.width, c.height);
          const row = { id, n: [], bad: 0 }, ref = await px(await new Promise((r) => blobOf.call(c, r, 'image/png'))); const one = async () => { asked = side = 0; const d = await px(await _canvasPng(c)); row.n.push([asked, side]); if (d.length !== ref.length) row.bad = -1; else for (let i = 0; i < d.length; i++) if (d[i] !== ref[i]) row.bad++; };
          await one(); _dyeMaskWait.png = true; await one(); const ms = _dyeMaskWait.ms; mute = true; _dyeMaskWait.ms = 50; await new Promise((r) => setTimeout(r, 60)); await one(); mute = false; _dyeMaskWait.ms = ms; await one(); _dyeMaskWait.off = _dyeMaskWait.png = false; out.push(row); }
        return out;
      });
      for (const r of rows) check(`⑤ ${r.id}: 焼いた絵を裏の作業で固めても、画面側で固めた物と同じ`, r.bad === 0, `違う値 ${r.bad}個`);
      check('⑤ ふだん(切)は画面側で固める。入れると裏の作業だけ・返事が無ければ画面側で固め、次からは頼まない', rows.every((r) => JSON.stringify(r.n) === '[[0,1],[1,0],[1,1],[0,1]]'), JSON.stringify(rows.map((r) => r.n)));
      await page.close();
    }
    // ⑥ 裏の作業が途中で止まっても、色が付かないまま残らない(染める・部位の絵・固める、のどこで止まっても、画面側で最後まで作る)
    {
      const page = await browser.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await page.waitForFunction(() => typeof _canvasPng === 'function' && typeof ALL_PLAYER_MONSTERS !== 'undefined', null, { timeout: 90000 });
      const rows = await page.evaluate(async () => {
        const post = Worker.prototype.postMessage, kind = (m) => (m && m.bmp ? 'png' : m && m.ink ? 'mask' : 'dye'); let stop = null, lost = 0; Worker.prototype.postMessage = function (m, ...r) { if (stop === 'all' || kind(m) === stop) { lost++; return undefined; } return post.call(this, m, ...r); };
        const px = async (im) => { if (im.decode) await im.decode().catch(() => {}); const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 256, 256); return x.getImageData(0, 0, 256, 256).data; }, gap = (a, b) => { let s = 0, n = 0; for (let i = 0; i < a.length; i += 4) if (b[i + 3] > 200) { n++; s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); } return Math.round(s / n / 3 * 10) / 10; };
        const id = 'Tiger', src = ALL_PLAYER_MONSTERS[id].imgUrl, plain = await px(await msxFxLoadImg(src)), make = async (n, how) => { _dyeRegionMaskCache.clear(); _dyedBakeCache.clear(); lost = 0; stop = how; const t = Date.now(), im = await Promise.race([msxFxDyedImg(id, src, [0, 1, 2, 3, 4, 5].map((k) => `custom:${(k * 60 + 350 + n) % 360}:80:90`)), new Promise((r) => setTimeout(() => r(null), 15000))]); stop = null; const o = { im: im && await px(im), ms: Date.now() - t, lost, off: _dyeMaskWait.off }; _dyeMaskWait.off = false; return o; };
        _dyeMaskWait.png = true; _dyeMaskWait.ms = 60; const ok = await make(1, null), out = []; let n = 2; for (const how of ['dye', 'mask', 'png', 'all', 'dye']) { if (n === 6) _dyedShown = DYE_CROWD + 1; /* 最後の1回は、たくさん並んでいる時の形 */ const q = await make(n++, how); out.push({ how, lost: q.lost, off: q.off, color: q.im ? gap(q.im, plain) : 0, same: q.im ? gap(q.im, ok.im) : 999 }); } return out;
      });
      for (const r of rows) check(`⑥ 裏の作業が止まっても色が付く(${{ dye: '染める所', mask: '部位の絵', png: '固める所', all: '全部' }[r.how]})`, r.lost > 0 && r.off && r.color > 8 && r.same < 8, JSON.stringify(r));
      await page.close();
    }
    // ②③ 起動して初めてマスモン一覧を開く
    for (const [n, label] of [[40, '②'], [150, '③']]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript((masus) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', 'はかる'); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true);
        put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
        put('mh_assistant_selected_v1', 'momosuke'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
        put('mh_masu_mons', masus);
        put('mh_rhythm_tutorial_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
        window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) { /* 測れないなら空 */ }
      }, makeMasus(n));
      // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
      await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      await passBoot(page, { timeout: 90000 });
      await page.waitForTimeout(2000);
      await page.evaluate(() => { setInterval(() => { const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:始|はじ)める|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 250); });
      await page.waitForFunction(() => document.querySelector('button[data-home-fac="management"]') && !document.querySelector('[role=dialog]'), null, { timeout: 60000 });
      await page.waitForTimeout(1500);
      await page.locator('button[data-home-fac="management"]').click();
      await page.getByText('マスモン一覧(バトル)').first().waitFor({ timeout: 20000 });
      await page.waitForTimeout(600);
      const at = `${label} ${n}体`, t0 = await ask(page, [at, '一覧を開く前'], () => { window.__lt = []; return performance.now(); });
      await page.getByText('マスモン一覧(バトル)').first().click();
      const shown = await ask(page, [at, '一覧を開く所'], async (t) => { for (const end = performance.now() + 20000; !document.querySelector('[data-mh-screen] .grid button');) { if (performance.now() > end) return -1; await new Promise((r) => setTimeout(r, 5)); } return performance.now() - t; }, t0);
      check(`${at}: 一覧が出る`, shown >= 0, shown < 0 ? '20秒待っても出ない' : '');
      // 下までスクロールして全員ぶんの絵を出し、作り終わるまで待つ
      for (let y = 0; y < 30; y++) await ask(page, [at, '一覧を下へ送る所'], async () => { const box = document.querySelector('[data-mh-screen] .grid')?.parentElement; if (box) box.scrollTop += 400; await new Promise((r) => setTimeout(r, 150)); });
      const pics = await ask(page, [at, '絵がそろうのを待つ所'], async () => {
        await new Promise((r) => setTimeout(r, 4000));
        const imgs = [...document.querySelectorAll('[data-mh-screen] img')];
        const blob = imgs.filter((i) => i.src.startsWith('blob:'));
        return { blob: blob.length, broken: blob.filter((i) => i.complete && i.naturalWidth === 0).length };
      });
      const lt = await ask(page, [at, '止まりの数を読む所'], (t) => window.__lt.filter((x) => x[0] >= t - 5), t0);
      const total = Math.round(lt.reduce((a, x) => a + x[1], 0)); const max = Math.round(lt.reduce((a, x) => Math.max(a, x[1]), 0));
      if (label === '②') {
        check(`② 染色したマスモン${n}体: 一覧が1秒以内に出る`, shown < 1000, `${Math.round(shown)}ms`);
        check(`② 染色したマスモン${n}体: 開いてから止まった時間が短い(合計1.5秒未満・最長0.4秒未満。直す前は合計3.4秒・最長0.6秒)`, total < 1500 && max < 400, `合計${total}ms 最長${max}ms ${lt.length}件`);
      }
      check(`${label} ${n}体: 染め絵が裏の作業で作られ、1枚も欠けない`, pics.blob > 0 && pics.broken === 0, JSON.stringify(pics));
      await context.close();
    }
  } catch (e) { check('実行', false, e.message); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' | '));
  await Promise.race([browser.close(), waitMs(15000)]); server.close();
  console.log(failed ? `NG ${failed}件` : 'OK: 染め直しは裏の作業で作られ、絵も同じ');
  process.exit(failed ? 1 : 0);
})();

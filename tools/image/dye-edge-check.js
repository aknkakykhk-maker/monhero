const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 染色もどきの「輪郭の塗り残し」を実測して見張る検査。
//
// 部位マスクは解析を軽くするため縮小した画像(MASK_ANALYSIS_MAX_SIZE)で作っている。
// 元絵がそれより大幅に大きいモンスターは、マスクの1画素が元絵の3画素ぶんになり、
//   ・部位の境目がマスクの画素単位の階段(ジャギー)になる
//   ・輪郭の半透明部分が染色から外れ、元の色の縁が残る
// という形で模様カスタムの丸プレビュー(96px表示)に出てしまう。
// これを避けるためMASK_HIRES_BASE_IDSのモンスターはマスクだけ高解像度で書き出しており、
// この検査はその効き目が失われていないかを数値で確かめる。
//
//   輪郭の塗り残し … 元絵の解像度で、絵が見えている(alpha>=32)のにどの部位マスクにも
//                    入っていない画素の割合。輪郭から3px以内に限って数える。
//                    大きいほど「染めたのに元の色の縁が残る」状態になる。
//
// ギザギザそのものは数値にしづらいため、ここではマスクが解析サイズのまま
// 書き出されていないか(=高解像度書き出しが外れていないか)を主に見張る。
const fs = require('fs');
const path = require('path');
const http = require('http');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const from = source.indexOf('const DYE_V2_ON = ');
const to = source.indexOf('const DyedMonsterImage =');
if (from < 0 || to < 0) { console.log('NG: 染色処理を切り出せませんでした'); process.exit(1); }
const dyeSource = source.slice(from, to);

// 染めた色が元の色とはっきり違うほど塗り残しが見つけやすいので、寒色で染めて測る
const COLORS = ['blue', 'blue', 'blue'];
const RIM_BARE_LIMIT = 5; // %
// 内側の塗り残し。部位の定義が実際のイラストの色とずれていると、腕と体の境目などに
// 元の色の筋(点線状の塗り残し)が残る。定義を実測値へ合わせた状態で0%なので、
// 「気づかないうちに定義とイラストがずれた」ことを拾えるよう厳しめにしておく
const INNER_BARE_LIMIT = 0.2; // %
// 人魚2体も肌を染色対象に含めるため、ほかのモンスターと同じ厳しい内側塗り残し上限で検査する。
const INNER_BARE_LIMIT_BY_ID = {};
// 元の陰影を保つ設定(MASU_COLOR_REGION_DYE の gloss に数値を入れたモンスター)で、
// 染め上がりの彩度がどれだけばらつくか。彩度を一律に固定する塗りだと0になる
const GLOSS_SPREAD_MIN = 0.05;
// 元の陰影を保つ設定が外れていないか気付けるよう、対象をここにも明示しておく
const GLOSS_EXPECTED = ['Mocchi'];
// 部位ごとの「染め上がりの彩度 ÷ その部位で狙っている彩度」の下限。
// 元の彩度に比例させる塗り(MASU_COLOR_REGION_DYE の gloss)は、元が白い部位だと
// 「元が白い＝染めても白い」となり、明度しか変わらず色がほとんど入らなくなる。
// 実際にアークの染色②(元の彩度0.008の白い部分)が「黒しか入らない」状態になっていた。
// 見た目では気付きにくく例外も出ないので、部位ごとに数値で見張る。
//
// 比べる相手は「選んだ色の彩度」ではなく「その部位の sat を掛けた彩度」にしている。
// sat は淡く仕上げたいときに意図して下げる設定なので、そこまで不具合として数えると
// 意図した調整のたびに落ちてしまい、検査の意味がなくなる
const REGION_SAT_RATIO_MIN = 0.45;
// ── 染色の大型アップデート(印 DYE_V2_OPEN)を入れた形も見る: MH_OPEN_FLAGS=DYE_V2_OPEN(ゲームのファイルは変えない) ──
// 印を入れると部位の表が新しい物に替わり、「目は染めない」の範囲(notBbox)が表から消える。
// そこで範囲は、印が切の時の表から読んで渡す(除く範囲は印が切の時とぴったり同じ)
// 公開して、ファイルの印そのものが入った時も同じ見方をする(2026-12-23。前は合図だけを見ていて、印を入れると目を塗り残しに数えて落ちた)
const DYE_V2 = String(process.env.MH_OPEN_FLAGS || '').split(',').map((f) => f.trim()).includes('DYE_V2_OPEN')
  || /^var DYE_V2_OPEN\s*=\s*true/m.test(fs.readFileSync(path.join(root, 'monster-hero/data/ally-monsters.js'), 'utf8'));
// 新しい版から目を染めなくなった子は、四角ではなく目の形で持つ(元絵の画素)。四角で除くと、まわりの毛の塗り残しも
// 目の半分だけが染まった時も見逃す(2026-12-23 ハムで実際にあった)。
// この形の外は塗り残し0.2%以下、形の中は「染まっていない」ことを両方見る
const EYE_SHAPES = { Ham: [
  [[447,431],[448,425],[451,420],[454,417],[458,415],[466,415],[473,417],[480,420],[486,425],[490,431],[493,437],[495,442],[494,448],[490,451],[482,451],[474,449],[466,448],[457,447],[452,441],[448,436]],
  [[603,428],[602,422],[600,419],[595,416],[590,415],[581,415],[575,418],[569,421],[564,426],[560,431],[557,436],[555,442],[555,447],[558,450],[565,451],[572,450],[580,448],[595,447],[599,441],[602,436]],
] };
const EYE_DYED_LIMIT = 1; // % 目の形の中(縁の4pxを除く)で染まってよい割合
// floor(あざやかさの下限)を付けた子は、影をあざやかさでなく明るさ(shade)で残す。あざやかさのばらつきでは測れないので、
// 部位の中の「明るい所と暗い所の差」が、元の絵の何倍かを直に測る。
//   少なすぎる = 元の陰影が消えてのっぺり / 多すぎる = 元の絵では目立たない光が、別の色に見える
//   (2026-12-23 社長「両サイドの光での色なのかな？それが染めると違和感でない？」。直す前のモッチーは 1.7〜2.0倍だった)
// 替えた理由: 前の「あざやかさのばらつき 0.03以上」は、差が広いほど良しとする測り方で、この癖を見逃した(窓口 OK・モッチーだけ。floor の無い子は前の測り方のまま)
// 黒はあざやかさが無いので、影なしで染めた時より明るさの差が残っているかも見る
const LIGHT_RATIO = { min: 0.8, max: 1.45 };
const LIGHT_COLORS = ['blue', 'red'];
const SHADE_RATIO_MIN = { black: 1.15 };
// 高解像度マスクが必ず効いていてほしいモンスター(元絵が解析サイズより大幅に大きいもの)。
// MASK_HIRES_BASE_IDSからうっかり外れたときに気付けるよう、ここにも明示しておく
const EXPECTED = ['Mocchi', 'Ark', 'Ham', 'Zan', 'Undine', 'Yaobikuni', 'Monol'];

const page = `<!doctype html><meta charset="utf-8">
<!-- 画像はPNGファイルになったので、monster-hero/ を基準にパスを解決させる -->
<base href="/monster-hero/"><body>
<script src="/monster-hero/data/images/images-ally.js"></script>
<script src="/monster-hero/data/ally-monsters.js"></script>
<script>
${DYE_V2 ? 'window.DYE_V2_OPEN = DYE_V2_OPEN = !/off/.test(location.search);' : ''}
${dyeSource}
window.__skipBoxes = () => Object.fromEntries(Object.entries(MASU_COLOR_REGION_HUES).map(([id, row]) => [id, (row || []).flatMap((def) => (Array.isArray(def) ? def : [def])
  .flatMap((a) => (a && a.notBbox) ? (Array.isArray(a.notBbox[0]) ? a.notBbox : [a.notBbox]) : []))]));
window.__hasFloor = (id) => (MASU_COLOR_REGION_DYE[id] || []).some && (MASU_COLOR_REGION_DYE[id] || []).some((x) => x && x.floor);
// floor と shade を付けた部位ごとに、明るさの差が「つやも影も無しで染めた時」の何倍残っているか
window.__shadeRatio = async (id, colorId) => {
  const base = baseMonsterOf(id), art = await load(base.imgUrl), n = art.naturalWidth, h = art.naturalHeight;
  const grab = (im) => { const c = document.createElement('canvas'); c.width = n; c.height = h; const x = c.getContext('2d'); x.drawImage(im, 0, 0, n, h); return x.getImageData(0, 0, n, h); };
  const sd = (d, m) => { let k = 0, a = 0, b = 0; for (let p = 0; p < n * h; p += 3) { if (m[p*4+3] < 200 || d[p*4+3] < 250) continue; const v = (0.299*d[p*4] + 0.587*d[p*4+1] + 0.114*d[p*4+2]) / 255; k++; a += v; b += v * v; } return Math.sqrt(Math.max(0, b / k - (a / k) ** 2)); };
  // 部位の中の、明るい所(上から1割)と暗い所(下から1割)の差 ÷ 真ん中の明るさ。
  // 輪郭の線・深いしわ(元の絵で、部位の真ん中の明るさの8割より暗い所)は、光の当たり方ではないので数えない
  // 部位が分かれていても見えるのは1つの体(モッチーのお腹と手足)なので、floor の部位をまとめて1つの数にする
  const Lp = (q, p) => 0.299*q[p*4] + 0.587*q[p*4+1] + 0.114*q[p*4+2], was = [], now = [];
  const mid = (a, t) => a[Math.min(a.length - 1, Math.floor(a.length * t))];
  const collect = (d, m, o) => { const at = []; for (let p = 0; p < n * h; p++) if (m[p*4+3] >= 230 && o[p*4+3] >= 250) at.push(p);
    const line = mid(at.map((p) => Lp(o, p)).sort((a, b) => a - b), 0.5) * 0.8;
    for (const p of at) if (Lp(o, p) >= line) { was.push(Lp(o, p)); now.push(Lp(d, p)); } };
  const spread = (v) => { v.sort((a, b) => a - b); return (mid(v, 0.9) - mid(v, 0.1)) / mid(v, 0.5); };
  const orig = grab(art).data;
  const masks = await Promise.resolve(getDyeRegionMasks(id, base.imgUrl)), out = [];
  for (let i = 0; i < masks.length; i++) {
    const one = _regionDyeSettingFor(id, i);
    if (!masks[i] || !((MASU_COLOR_REGION_DYE[id] || [])[i] || {}).floor) continue;
    const m = grab(await load(masks[i])).data;
    const dyed = grab(await load(await Promise.resolve(getRecoloredImage(base.imgUrl, colorId, id, i)))).data;
    const flat = grab(art); _recolorPixels(flat.data, _resolveColorTarget(colorId), false, one.sat, null, 0);
    collect(dyed, m, orig);
    out.push({ part: i + 1, ratio: +(sd(dyed, m) / Math.max(1e-6, sd(flat.data, m))).toFixed(2) });
  }
  if (out.length) out[0].light = +(spread(now) / Math.max(0.004, spread(was))).toFixed(2);
  return out;
};
window.__targets = () => Object.keys(MASK_HIRES_BASE_IDS);
// 案の段階のモンスター(UPCOMING_MONSTER_DRAFTS)は、本体より先に染色マスクと染め方だけ入る(2026-10-05 ゴースト)
const baseMonsterOf = (id) => ALL_PLAYER_MONSTERS[id] || ((typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' && UPCOMING_MONSTER_DRAFTS) || {})[id];
window.__glossTargets = () => Object.entries(MASU_COLOR_REGION_DYE)
  .filter(([, v]) => (Array.isArray(v) ? v : [v]).some((x) => x && typeof x.gloss === 'number')).map(([k]) => k);
// 部位ごとに、染めたあとの彩度が狙った彩度のどれくらいまで届いているかを測る。
// 部位マスクの中だけを見るので、「①は染まるが②は白いまま」のような部位単位の
// 塗り漏れを拾える(画像全体の平均では①に埋もれて気付けない)
window.__regionSaturation = async (id, colorId) => {
  const base = baseMonsterOf(id);
  const masks = await Promise.resolve(getDyeRegionMasks(id, base.imgUrl));
  if (!masks) return { error: 'マスクを作れませんでした' };
  const art = await load(base.imgUrl);
  const n = art.naturalWidth;
  const grab = (im) => { const c = document.createElement('canvas'); c.width = n; c.height = n;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, n, n); return x.getImageData(0, 0, n, n).data; };
  const target = _resolveColorTarget(colorId);
  const out = [];
  for (let i = 0; i < masks.length; i++) {
    if (!masks[i]) { out.push(null); continue; }
    // 実際の表示と同じく、その部位に効く設定で染めた画像を使う
    const dyedUrl = await Promise.resolve(getRecoloredImage(base.imgUrl, colorId, id, i));
    if (!dyedUrl) { out.push(null); continue; }
    const dd = grab(await load(dyedUrl));
    const md = grab(await load(masks[i]));
    let cnt = 0, sum = 0;
    for (let p = 0; p < n * n; p += 3) {
      // マスクは位置で決める部位(posBbox)だと絵の無い透明な余白まで含むことがある。
      // 透明な画素はRGBが0で彩度0と出てしまい、染まっていないように見えるので除く
      if (md[p*4+3] < 128 || dd[p*4+3] < 250) continue;
      cnt++; sum += _rgbToHsv(dd[p*4], dd[p*4+1], dd[p*4+2])[1];
    }
    // その部位で狙っている彩度(選んだ色の彩度 × その部位の sat)
    const want = Math.max(0.01, Math.min(1, target.s * _regionDyeSettingFor(id, i).sat));
    out.push(cnt ? { mean: +(sum / cnt).toFixed(3), want: +want.toFixed(3), ratio: +(sum / cnt / want).toFixed(2) } : null);
  }
  return { target: target.s, regions: out };
};
// 染め上がりの彩度がどれだけばらついているかを測る。
// 彩度を一律に固定する塗り方だと全画素が同じ値になり、ばらつきは0になる
window.__glossSpread = async (id) => {
  const base = baseMonsterOf(id);
  // つや(gloss)のある部位の設定で測る(2026-12-22 エイキは①髪につやの設定が無く、⑤袖と衣などにある)
  const row = MASU_COLOR_REGION_DYE[id];
  const at = Array.isArray(row) ? Math.max(0, row.findIndex((x) => x && typeof x.gloss === 'number')) : 0;
  const url = await Promise.resolve(getRecoloredImage(base.imgUrl, 'blue', id, at));
  if (!url) return { error: '染め直せませんでした' };
  const im = await load(url);
  const n = im.naturalWidth;
  const cv = document.createElement('canvas'); cv.width = n; cv.height = n;
  const ctx = cv.getContext('2d'); ctx.drawImage(im, 0, 0);
  const d = ctx.getImageData(0, 0, n, n).data;
  const vals = [];
  for (let p = 0; p < n * n; p += 7) {
    if (d[p*4+3] < 250) continue;
    vals.push(_rgbToHsv(d[p*4], d[p*4+1], d[p*4+2])[1]);
  }
  if (!vals.length) return { error: '不透明な画素がありません' };
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) * (b - mean), 0) / vals.length);
  return { sd: +sd.toFixed(4), mean: +mean.toFixed(3), n: vals.length };
};
window.__analysisSize = () => MASK_ANALYSIS_MAX_SIZE;
const load = (url) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = url; });
window.__measure = async (id, colors, skipBoxes, shapes) => {
  const base = baseMonsterOf(id);
  const t0 = performance.now();
  const masks = await Promise.resolve(getDyeRegionMasks(id, base.imgUrl));
  const ms = Math.round(performance.now() - t0);
  if (!masks) return { error: 'マスクを作れませんでした' };
  const art = await load(base.imgUrl);
  // 立ち絵は正方形とは限らない(人魚2体は1024x1536)。正方形で測ると下半分を見落とすので実寸で測る
  const n = art.naturalWidth, nh = art.naturalHeight;
  const cv = document.createElement('canvas'); cv.width = n; cv.height = nh;
  const ctx = cv.getContext('2d'); ctx.drawImage(art, 0, 0);
  const ad = ctx.getImageData(0, 0, n, nh).data;
  // 全部位のマスクを元絵の解像度へ戻して足し合わせる
  const sum = new Uint16Array(n * nh);
  const maskSizes = [];
  for (let i = 0; i < masks.length; i++) {
    if (!masks[i]) { maskSizes.push(0); continue; }
    const mi = await load(masks[i]);
    maskSizes.push(mi.naturalWidth);
    const mc = document.createElement('canvas'); mc.width = n; mc.height = nh;
    const mx = mc.getContext('2d');
    mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high';
    mx.drawImage(mi, 0, 0, n, nh);
    const md = mx.getImageData(0, 0, n, nh).data;
    for (let p = 0; p < n * nh; p++) sum[p] = Math.min(255, sum[p] + md[p * 4 + 3]);
  }
  // 部位定義の notBbox は「肌・目なので狙って染めない」と宣言した範囲なので、塗り残しに数えない
  const skip = skipBoxes || [];
  const eye = new Uint8Array(n * nh); let eyeAll = 0, eyeDyed = 0;
  if (shapes) {
    const draw = (grow) => { const c = document.createElement('canvas'); c.width = n; c.height = nh; const x = c.getContext('2d');
      x.fillStyle = '#f00'; x.strokeStyle = '#f00'; x.lineWidth = Math.abs(grow) * 2; x.lineJoin = 'round';
      for (const s of shapes) { x.globalCompositeOperation = 'source-over'; x.beginPath(); s.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fill(); if (grow < 0) x.globalCompositeOperation = 'destination-out'; x.stroke(); }
      return x.getImageData(0, 0, n, nh).data; };
    const out = draw(2), inn = draw(-4);
    for (let p = 0; p < n * nh; p++) { if (out[p*4+3] > 127) eye[p] = 1; if (inn[p*4+3] > 127) { eyeAll++; if (sum[p] >= 32) eyeDyed++; } }
  }
  const isSkipped = (x, y) => skip.some(([x0, y0, x1, y1]) => {
    const nx = x / n, ny = y / nh;
    return nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1;
  });
  const on = new Uint8Array(n * nh);
  for (let p = 0; p < n * nh; p++) on[p] = ad[p * 4 + 3] >= 32 ? 1 : 0;
  let rim = 0, rimBare = 0, inner = 0, innerBare = 0;
  for (let y = 0; y < nh; y++) for (let x = 0; x < n; x++) {
    const p = y * n + x;
    if (!on[p]) continue;
    if ((skip.length && isSkipped(x, y)) || eye[p]) continue;
    // 数えるのは「色が付いている画素」だけ。白いハイライトや黒い輪郭線は
    // もともと染めない部分なので、塗り残しとして数えると意味がなくなる
    const r = ad[p*4], g = ad[p*4+1], b2 = ad[p*4+2];
    const mx = Math.max(r, g, b2), mn = Math.min(r, g, b2);
    const s = mx === 0 ? 0 : (mx - mn) / mx, v = mx / 255;
    if (s < 0.1 || v < 0.25) continue;
    const isRim = [[x-3,y],[x+3,y],[x,y-3],[x,y+3]].some(([a, b]) => (a < 0 || b < 0 || a >= n || b >= nh) ? true : !on[b * n + a]);
    if (isRim) { rim++; if (sum[p] < 32) rimBare++; continue; }
    inner++;
    if (sum[p] < 32) innerBare++;
  }
  return { ms, n, eyeDyedRatio: eyeAll ? +(eyeDyed / eyeAll * 100).toFixed(2) : null, maskSizes, rim, rimBare, inner, innerBare,
    rimBareRatio: +(rimBare / Math.max(1, rim) * 100).toFixed(2),
    innerBareRatio: +(innerBare / Math.max(1, inner) * 100).toFixed(2) };
};
</script></body>`;

const MIME = { '.js': 'text/javascript', '.html': 'text/html' };
const server = http.createServer((req, res) => {
  if (req.url.split('?')[0] === '/harness.html') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(page); return; }
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  const file = path.join(root, rel);
  if (!file.startsWith(root) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright がありません'); process.exit(0); }
  await new Promise(r => server.listen(8982, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const problems = [];
  try {
    // 「染めない」範囲は、印が切の時の表から読む
    const offTab = await browser.newPage();
    await offTab.goto('http://localhost:8982/harness.html?off', { waitUntil: 'load' });
    const skipBoxes = await offTab.evaluate(() => window.__skipBoxes());
    await offTab.close();
    const tab = await browser.newPage();
    const errs = [];
    tab.on('pageerror', e => errs.push(String(e)));
    await tab.goto('http://localhost:8982/harness.html', { waitUntil: 'load' });
    if (errs.length) { console.log('NG: 実行時エラー — ' + errs[0]); process.exitCode = 1; }
    const declared = await tab.evaluate(() => window.__targets());
    const analysisSize = await tab.evaluate(() => window.__analysisSize());
    EXPECTED.forEach((id) => { if (!declared.includes(id)) problems.push(`${id}: MASK_HIRES_BASE_IDS から外れています(高解像度マスクが効きません)`); });
    const targets = Array.from(new Set([...EXPECTED, ...declared]));
    // 元の陰影を保つ設定にしたモンスターは、染めたあとも彩度にばらつきが残ること。
    // 設定が外れると全画素が同じ彩度になり、のっぺりした塗りに戻ってしまう
    const glossDeclared = await tab.evaluate(() => window.__glossTargets());
    GLOSS_EXPECTED.forEach((id) => { if (!glossDeclared.includes(id)) problems.push(`${id}: MASU_COLOR_REGION_DYE の gloss 指定が外れています(のっぺりした塗りに戻ります)`); });
    for (const id of Array.from(new Set([...GLOSS_EXPECTED, ...glossDeclared]))) {
      const g = await tab.evaluate((i) => window.__glossSpread(i), id);
      if (!g || g.error) { problems.push(`${id}: 染め上がりを測れませんでした（${(g && g.error) || '不明'}）`); continue; }
      console.log(`${id.padEnd(8)} 染め上がりの彩度 平均 ${g.mean} / ばらつき ${g.sd}`);
      const hasFloor = await tab.evaluate((i) => window.__hasFloor(i), id);
      if (hasFloor) {
        for (const color of LIGHT_COLORS) {
          const rows = await tab.evaluate(([i, c]) => window.__shadeRatio(i, c), [id, color]);
          if (!rows.length) problems.push(`${id}: ${color} の明るさの差を、1部位も測れませんでした`);
          else {
            const x = rows[0].light, where = `染色${rows.map((q) => q.part).join('・')}`;
            console.log(`${id.padEnd(8)} ${color} の明るさの差(元の絵の何倍か) ${where} をまとめて ${x}`);
            if (!(x >= LIGHT_RATIO.min)) problems.push(`${id}: ${where}を ${color} で染めた時の明るさの差が、元の絵の ${x} 倍しかありません(下限 ${LIGHT_RATIO.min})。のっぺりした塗りになっています`);
            if (x > LIGHT_RATIO.max) problems.push(`${id}: ${where}を ${color} で染めた時の明るさの差が、元の絵の ${x} 倍あります(上限 ${LIGHT_RATIO.max})。光や影が別の色に見えます`);
          }
        }
        for (const [color, min] of Object.entries(SHADE_RATIO_MIN)) {
          const rows = await tab.evaluate(([i, c]) => window.__shadeRatio(i, c), [id, color]);
          if (!rows.length) problems.push(`${id}: ${color} の影の残りを、1部位も測れませんでした`);
          console.log(`${id.padEnd(8)} ${color} の影の残り(影なしの何倍か) ${rows.map((x) => `染色${x.part} ${x.ratio}`).join(' / ')}`);
          rows.filter((x) => !(x.ratio >= min)).forEach((x) => problems.push(`${id}: 染色${x.part}を ${color} で染めた時の影が、影なしの ${x.ratio} 倍しかありません(下限 ${min})。のっぺりした塗りになっています`));
        }
        continue;
      }
      if (g.sd < GLOSS_SPREAD_MIN) {
        problems.push(`${id}: 染め上がりの彩度のばらつきが ${g.sd} (下限 ${GLOSS_SPREAD_MIN})。元の陰影が消えてのっぺりした塗りになっています`);
      }
    }
    // 部位ごとに色がちゃんと入るか(白い部位が染まらないまま残っていないか)
    for (const id of targets) {
      const g = await tab.evaluate((i) => window.__regionSaturation(i, 'blue'), id);
      if (!g || g.error) { problems.push(`${id}: 部位ごとの染め上がりを測れませんでした（${(g && g.error) || '不明'}）`); continue; }
      console.log(`${id.padEnd(8)} 部位ごとの染め上がりの彩度 ${g.regions.map((r, i) => `染色${i+1} ${r ? `${r.mean}(狙い${r.want}の${Math.round(r.ratio*100)}%)` : '—'}`).join(' / ')}`);
      g.regions.forEach((r, i) => {
        if (r && r.ratio < REGION_SAT_RATIO_MIN) {
          problems.push(`${id}: 染色${i+1}の染め上がりの彩度が${r.mean}で、その部位で狙っている${r.want}の${Math.round(r.ratio*100)}%しかありません。元が白い部位に元の彩度比例の塗り(gloss)を掛けていないか確認してください(MASU_COLOR_REGION_DYEはモンスターごとだけでなく部位ごとにも書けます)`);
        }
      });
    }
    for (const id of targets) {
      const r = await tab.evaluate(([i, c, s, e]) => window.__measure(i, c, s, e), [id, COLORS, skipBoxes[id], DYE_V2 ? EYE_SHAPES[id] : null]);
      if (!r || r.error) { problems.push(`${id}: ${(r && r.error) || '計測できませんでした'}`); continue; }
      console.log(`${id.padEnd(8)} 元絵 ${r.n}px / マスク ${r.maskSizes.join(',')}px / 生成 ${r.ms}ms / 輪郭の塗り残し ${r.rimBareRatio}% / 内側の塗り残し ${r.innerBareRatio}%`);
      if (r.maskSizes.some(s => s > 0 && s <= analysisSize)) {
        problems.push(`${id}: マスクが解析サイズ(${analysisSize}px)のまま書き出されています。高解像度書き出しが効いていません`);
      }
      if (r.rimBareRatio > RIM_BARE_LIMIT) {
        problems.push(`${id}: 輪郭の塗り残しが ${r.rimBareRatio}% (上限 ${RIM_BARE_LIMIT}%)。染めても元の色の縁が残ります`);
      }
      if (r.eyeDyedRatio !== null) {
        console.log(`${id.padEnd(8)} 目の中の染まり ${r.eyeDyedRatio}%`);
        if (r.eyeDyedRatio > EYE_DYED_LIMIT) problems.push(`${id}: 染めないはずの目の中が ${r.eyeDyedRatio}% 染まっています (上限 ${EYE_DYED_LIMIT}%)`);
      }
      const innerLimit = INNER_BARE_LIMIT_BY_ID[id] ?? INNER_BARE_LIMIT;
      if (r.innerBareRatio > innerLimit) {
        problems.push(`${id}: 内側の塗り残しが ${r.innerBareRatio}% (上限 ${innerLimit}%)。腕と体の境目などに元の色の筋が残ります — 部位定義の色相がイラストと合っているか確認してください`);
      }
    }
    await tab.close();
  } finally {
    await browser.close();
    server.close();
  }
  if (problems.length) { problems.forEach(p => console.log('NG: ' + p)); process.exitCode = 1; }
  else console.log('OK: 高解像度マスクの輪郭にも内側にも塗り残しはありません');
})();

// MFバトルカードの対戦前の画面(83 の CardVsIntro)を、助手・マルチ・レイドのボス・練習試合で撮る。画面の部品だけを画面いっぱいに出す(保存・通信には触れない)。
//
//   node tools/card/card-vs-shoot.js <出力フォルダ> [--off(今の本番の見た目)] [--only mua,kyuko,long,pvp,raid,tutorial,faces(助手8人の顔に3体がかからないか)] [--sizes tate,s320,yoko,s568,rot] [--x2]
//   node tools/card/card-vs-shoot.js <出力フォルダ> --movie [--sizes tate]   2.6秒の動きを、コマを時刻つきで集めて mp4 に(音なし)
//   node tools/card/card-vs-shoot.js <出力フォルダ> --weight [--sizes tate,yoko]  今の本番の見た目と交互に10回ずつ出し直し(--runs で回数)、VS の2.3秒の重さを中央値で比べる。--try '<CSS>' で、その CSS を足した新しい見た目も並べて測る(@@ で区切って何通りでも)・--events で内訳も出す
//   node tools/card/card-vs-shoot.js <出力フォルダ> --names                  全モンスターの「名前と立ち絵」の組を書き出し、名前の違う絵が無いかを見る
//
// --only rank2,rank10,rank15,rank30 で、カードのランクが上がった時のお祝い(43 の PlayerRankUpFx・kind=card)を同じように撮る(--movie も)。
//
// 写真のときは、画面から出た字・札どうしの重なり・10px より小さい字も書き出す。
const http = require('http'); const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'); const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const OUT = path.resolve(argv[0] || '.'); const OFF = argv.includes('--off'); const MOVIE = argv.includes('--movie');
const SIZES = { tate: [390, 844], s320: [320, 568], yoko: [844, 390], s568: [568, 320], rot: [390, 844] }; // rot = 端末は縦のまま、縦横ボタンで回した横
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const FOE = {
  mua: { who: 'mua', name: 'みゅあ', line: { t: '《やさしく》いくからね〜♪ いっしょに楽しもう！', e: 'happy' }, deckName: 'みゅあのモッチーまっしぐら隊', styleName: 'のんびり長期戦・守り', styleId: 'guard', monsters: ['モッチー', 'ゴーレム', 'ハム'] },
  kyuko: { who: 'kyuko', name: 'きゅうこ', line: { t: '手加減はなしじゃぞ。覚悟はよいかの？', e: 'happy' }, deckName: 'きゅうこの本気のカチコチカウンター要塞', styleName: null, monsters: ['ライガー', 'ディノ', '剣士モッチー'] },
  long: { who: 'dra', name: 'ドラ', line: { t: 'ふん、《かかってこい》。すぐに終わらせてやる。', e: 'happy' }, deckName: 'ドラの本気のカチコチカウンター要塞', styleName: 'ワカクサケンザイの力くらべ', styleId: 'guard', monsters: ['ラベンダーキール', 'ワカクサケンザイ', 'ナハトファルター'] },
  pvp: { name: 'ながいなまえのブリーダーさん', icon: 'Suezo', deckName: '大会用のデッキその2', monsters: ['ナーガ', 'ピクシー', 'ジョーカー'] },
  raid: { name: '黒いサンタ', raidBoss: true, deckName: 'クリスマスのデッキ', monsters: ['ドラゴン', 'ゴーレム', 'ガリ'] },
  tutorial: { who: 'mua', name: 'みゅあ', line: { t: 'まずは練習だよ！', e: 'happy' }, monsters: ['モッチー', 'ハム', 'スエゾー'] },
};
// 助手8人の顔に、3体と名前の札がかからないか(横に広い子を両脇に置く)。--only faces
const WHO_NAMES = { mua: 'みゅあ', kiki: 'きき', momosuke: 'ももすけ', dra: 'ドラ', atsu: 'あつ', kyuko: 'きゅうこ', sorashido: 'ソラシド', erubin: 'えるびん' }; const WHOS = Object.keys(WHO_NAMES);
WHOS.forEach((who) => { FOE[`face-${who}`] = { who, name: WHO_NAMES[who], line: { t: 'よろしく！', e: 'happy' }, deckName: 'デッキ', monsters: ['モッチー', 'ゴーレム', 'グジラ'] }; });
const kindsOf = (v) => v.split(',').flatMap((k) => (k === 'faces' ? WHOS.map((w) => `face-${w}`) : [k]));
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (size, off = OFF) => {
    const [width, height] = SIZES[size]; const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: argv.includes('--x2') || MOVIE || argv.includes('--weight') ? 2 : 1 })).newPage();
    page.on('pageerror', (e) => { console.log(`NG: ${size} エラー ${e.message}`); process.exitCode = 1; });
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (!off) await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof CardVsIntro === 'function' && typeof ReactDOM !== 'undefined' && document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 });
    if (size === 'rot') { await page.evaluate(() => { applyForcedRotation(true); if (!document.querySelector('[data-mh-view-rotation="true"]')) { const b = document.createElement('div'); b.setAttribute('data-mh-view-rotation', 'true'); b.style.cssText = `position:fixed;z-index:99999;left:${innerWidth}px;top:0;width:${innerHeight}px;height:${innerWidth}px;transform:rotate(90deg);transform-origin:0 0`; document.body.appendChild(b); } }); await page.waitForTimeout(600); /* タイトルでは回らないので、カードの画面と同じ「回した器」を作る */ }
    return page;
  };
  // ランクアップのお祝い。もらう物は本体の計算(97 の cardRankFxGains)で作る
  const mountRank = (page, kind) => page.evaluate((to) => {
    window.__vsRoot?.unmount(); document.getElementById('__vs')?.remove(); if (homeRefreshOn()) document.documentElement.setAttribute('data-mh-card', '');
    const from = to === 15 ? 13 : to - 1; let points = 0, tickets = 0; for (let r = from + 1; r <= to; r++) { points += r * 100; if (r % 5 === 0) { points += r * 200; tickets += 1; } }
    const d = document.createElement('div'); d.id = '__vs'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0d1826'; document.body.appendChild(d);
    window.__vsRoot = ReactDOM.createRoot(d); window.__vsRoot.render(React.createElement(PlayerRankUpFx, { kind: 'card', from, to, gains: cardRankFxGains({ from, to, points, tickets }), onClose: () => {} }));
  }, Number(kind.slice(4)));
  const mount = (page, kind, foe) => (/^rank\d+$/.test(kind) ? mountRank(page, kind) : mountVs(page, kind, foe));
  const mountVs = (page, kind, foe) => page.evaluate(async ([kind, foe]) => {
    const db = CARD_BATTLE_DATA; const no = (n) => { const m = Object.entries(db.monsters).find(([, x]) => x.name === n); if (!m) throw new Error(`いない: ${n}`); return m[0]; };
    const intro = { mode: kind === 'pvp' ? 'pvp' : kind === 'tutorial' ? 'tutorial' : 'assistant', foe: { ...foe, monsters: foe.monsters.map(no) }, me: kind === 'tutorial' ? { name: '練習試合', monsters: ['ディノ', 'ピクシー', 'ゴーレム'].map(no) } : { name: 'モンヒロ太郎', deckName: 'はじまりのデッキ', monsters: ['モッチー', 'バロン', 'ライガー'].map(no) } };
    if (foe.styleId) intro.foe.styleId = Object.keys(CARD_DECK_STYLE_LABEL)[0];
    await cardArtPreload(db, [...intro.foe.monsters, ...intro.me.monsters]); window.__vsRoot?.unmount(); document.getElementById('__vs')?.remove(); if (homeRefreshOn()) document.documentElement.setAttribute('data-mh-card', '');
    const d = document.createElement('div'); d.id = '__vs'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;overflow:hidden;background:#000'; /* overflow:hidden は、ゲームの一番外の入れ物(.mh-app)と同じ */ rotationAwarePortalTarget().appendChild(d);
    window.__vsRoot = ReactDOM.createRoot(d); window.__vsRoot.render(React.createElement(CardVsIntro, { db, intro, meIcon: kind === 'tutorial' ? null : React.createElement(CardPvpAvatar, { icon: 'Mocchi', className: 'h-full w-full' }), onDone: () => { window.__vsDone = performance.now(); } }));
  }, [kind, foe]);
  const measure = (page) => page.evaluate(() => { const root = document.querySelector('[data-card-vs],[data-player-rank-up-fx]'), out = []; if (!root) return ['画面なし']; const R = root.getBoundingClientRect(); const texts = [];
    root.querySelectorAll('*').forEach((e) => { if (e.tagName === 'STYLE' || ![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) return; const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (!r.width) return; const n = e.textContent.trim().slice(0, 10); if (r.left < R.left - 1 || r.right > R.right + 1 || r.top < R.top - 1 || r.bottom > R.bottom + 1) out.push(`画面の外:${n}`); if (parseFloat(getComputedStyle(e).fontSize) < 9.9) out.push(`10px未満:${n} ${getComputedStyle(e).fontSize}`); texts.push([e, r, n]); });
    texts.forEach(([a, r, n], i) => texts.slice(i + 1).forEach(([b, s, m]) => { if (a.contains(b) || b.contains(a)) return; const w = Math.min(r.right, s.right) - Math.max(r.left, s.left), h = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); if (w > 2 && h > 3) out.push(`字の重なり:${n}と${m}`); }));
    root.querySelectorAll('[data-card-vs-side]').forEach((side) => { const b = [...side.querySelectorAll('[data-card-vs-mon]')].map((e) => e.getBoundingClientRect()); b.forEach((x, i) => { if (x.left < R.left - 1 || x.right > R.right + 1) out.push(`${side.dataset.cardVsSide}の${i + 1}体目が横へ出る`); if (b[i + 1] && x.right - b[i + 1].left > 2) out.push(`${side.dataset.cardVsSide}の${i + 1}・${i + 2}体目が重なる`); }); });
    // 助手の顔(頭のてっぺん〜顎・顔の真ん中から左右へ、顔の大きさの元 F ぶん)に、3体の見えている体と名前の札がかからないか。顔の点は助手ライフの表(assistantLifeStandFace)
    const art = root.querySelector('[data-card-vs-foe-art] img'); const f = art && cardArtFaceBySrc(art.getAttribute('src')); const vb = art && cardVsBoxOf(art.getAttribute('src'));
    if (f && vb) { const a = art.getBoundingClientRect(), X = a.left + vb[0] * a.width, W = (vb[2] - vb[0]) * a.width, Y = a.top + vb[1] * a.height, H = (vb[3] - vb[1]) * a.height; const cx = X + (f.cx || 0.5) * W; const len = H * ASSISTANT_LIFE_STAND_EC * (f.m || 1) / (f.fit || 1);
      const F = f.head ? { left: X, right: X + W, top: Y + f.top * H, bottom: Y + H } : { left: cx - len, right: cx + len, top: Y + f.top * H, bottom: Y + f.chin * H }; root.dataset.face = JSON.stringify(Object.values(F).map(Math.round));
      if (F.left < R.left - 1) out.push(`助手の顔が横で切れる ${Math.round(R.left - F.left)}px`); if (F.right > R.right + 1) out.push(`助手の顔が横で切れる ${Math.round(F.right - R.right)}px`);
      root.querySelectorAll('[data-card-vs-side="foe"] [data-card-vs-mon]').forEach((m, i) => { const im = m.querySelector('img'), b = cardVsBoxOf(im.getAttribute('src')) || [0, 0, 1, 1], r = im.getBoundingClientRect(); const body = { left: r.left + b[0] * r.width, right: r.left + b[2] * r.width, top: r.top + b[1] * r.height, bottom: r.top + b[3] * r.height };
        [['体', body], ['名前', m.querySelector('[data-card-vs-mon-name]').getBoundingClientRect()]].forEach(([n, q]) => { const w = Math.min(F.right, q.right) - Math.max(F.left, q.left), h = Math.min(F.bottom, q.bottom) - Math.max(F.top, q.top); if (w > 1 && h > 1) out.push(`${i + 1}体目の${n}が助手の顔にかかる ${Math.round(w)}×${Math.round(h)}px`); }); }); }
    return out; });
  if (argv.includes('--weight')) {
    // 開き直さずに、同じ画面で VS を出し直す(1回目は絵の読み込みが入るので数えない)。測る順は毎回入れ替える
    const RUNS = Number(opt('--runs', 10)), MARKS = [120, 500, 1000, 1400, 1850, 2300], TRY = opt('--try', '').split('@@').filter(Boolean);
    const ready = async (size, kind, off, css) => {
      const page = await open(size, off); if (css) await page.addStyleTag({ content: css }); const cdp = await page.context().newCDPSession(page); let layers = []; cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers; });
      await page.evaluate(() => { [...document.body.children].forEach((e) => { if (!/^(SCRIPT|STYLE)$/.test(e.tagName)) e.style.display = 'none'; }); }); // 裏のタイトルの動きを数えない(ゲームの中では、VS の裏に別の画面は無い)
      await mount(page, kind, FOE[kind]); await page.waitForTimeout(3000); await page.evaluate(() => { window.__vsRoot.unmount(); document.getElementById('__vs').remove(); }); await page.waitForTimeout(700); // 1回目で絵を読み終えておく
      await cdp.send('Performance.enable'); return { page, cdp, layers: () => layers };
    };
    const once = async ({ page, cdp, layers }, kind) => {
      await page.evaluate(() => { window.__vsRoot.unmount(); document.getElementById('__vs')?.remove(); }); await page.waitForTimeout(400);
      const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
      await page.evaluate(async () => { if (homeRefreshOn()) document.documentElement.setAttribute('data-mh-card', ''); void document.body.offsetHeight; await new Promise((r) => setTimeout(r, 300)); }); // カードの画面の印は、ゲームでは VS より前に付いている
      await cdp.send('HeapProfiler.collectGarbage'); const a = await m();
      await page.evaluate(() => { window.__fr = []; let last = performance.now(); const t0 = last; const f = (t) => { window.__fr.push(t - last); last = t; if (t - t0 < 2600) requestAnimationFrame(f); }; requestAnimationFrame(f); }); await mount(page, kind, FOE[kind]); await cdp.send('LayerTree.enable'); await page.waitForTimeout(2300);
      const img = await page.evaluate(() => { const seen = new Map(); document.querySelectorAll('[data-card-vs] img,[data-card-vs] canvas').forEach((i) => seen.set(i.currentSrc || i, (i.naturalWidth || i.width) * (i.naturalHeight || i.height) * 4)); if (homeRefreshOn()) { seen.set('disc', 264 * 264 * 4); seen.set('stone', 320 * 160 * 4); seen.set('scene', innerWidth > innerHeight ? 560 * 329 * 4 : 300 * 500 * 4); } /* 背景に敷く絵 */ return [...seen.values()].reduce((x, y) => x + y, 0) / 1048576; });
      const b = await m(); const fr = await page.evaluate(() => window.__fr.slice(1)); await cdp.send('HeapProfiler.collectGarbage'); const n = layers().length, drawn = layers().filter((l) => l.drawsContent && l.width * l.height > 0).length; await cdp.send('LayerTree.disable'); await page.evaluate(() => { window.__vsRoot.unmount(); document.getElementById('__vs').remove(); }); await page.waitForTimeout(400); const c = await m();
      return { 'CPU ms(2.3秒の合計)': (b.TaskDuration - a.TaskDuration) * 1000, '本体が実際に動いた ms(ほかの物に待たされた分を除く)': (b.ThreadTime - a.ThreadTime) * 1000, 'JS ms': (b.ScriptDuration - a.ScriptDuration) * 1000, '並べる・決まり引き ms': (b.LayoutDuration - a.LayoutDuration + b.RecalcStyleDuration - a.RecalcStyleDuration) * 1000, '描く・ほか ms': (b.TaskDuration - a.TaskDuration - b.ScriptDuration + a.ScriptDuration - b.LayoutDuration + a.LayoutDuration - b.RecalcStyleDuration + a.RecalcStyleDuration) * 1000, 'JS の増え MB': (c.JSHeapUsedSize - a.JSHeapUsedSize) / 1048576, '絵 MB': img, '層': n, '絵のある層': drawn, '33msを超えたコマ': fr.filter((x) => x > 33.4).length };
    };
    const med = (v) => { const s = v.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
    const LABEL = { off: '本番', on: '新しい' }; const keys = ['off', 'on', ...TRY.map((_, i) => `try${i}`)]; TRY.forEach((_, i) => { LABEL[`try${i}`] = `試し${i + 1}`; });
    for (const size of opt('--sizes', 'tate,yoko').split(',')) {
      const all = {}, pages = {}, cpu = {}; for (const k of keys) { all[k] = []; cpu[k] = []; pages[k] = await ready(size, 'mua', k === 'off', /^try/.test(k) ? TRY[Number(k.slice(3))] : ''); }
      // 本体の時間: 出し直すだけを交互に RUNS 回。掃除(GC)と層の数え取りは揺れの元なので、ここには混ぜない
      for (let i = 0; i < RUNS; i++) for (const k of (i % 2 ? [...keys].reverse() : keys)) {
        const { page, cdp } = pages[k]; const task = async () => (await cdp.send('Performance.getMetrics')).metrics.find((x) => x.name === 'TaskDuration').value * 1000;
        await page.evaluate(() => { window.__vsRoot.unmount(); document.getElementById('__vs')?.remove(); if (homeRefreshOn()) document.documentElement.setAttribute('data-mh-card', ''); void document.body.offsetHeight; }); await page.waitForTimeout(40);
        let a = await task(); const t0 = Date.now(), row = []; await mount(page, 'mua', FOE.mua); for (const t of MARKS) { await page.waitForTimeout(Math.max(0, t - (Date.now() - t0))); const b = await task(); row.push(b - a); a = b; } cpu[k].push([row.reduce((x, y) => x + y, 0), ...row]);
      }
      console.log(`${size} 本体の時間 ms(${RUNS}回の中央値。合計 / ${MARKS.map((t, i) => `${i ? MARKS[i - 1] : 0}〜${t}ms`).join(' / ')})`);
      for (const k of keys) { const c = cpu[k], tot = c.map((r) => r[0]); console.log(`   ${LABEL[k]}: ${c[0].map((_, n) => med(c.map((r) => r[n])).toFixed(1)).join(' / ')}  (合計の幅 ${Math.min(...tot).toFixed(1)}〜${Math.max(...tot).toFixed(1)})`); }
      for (let i = 0; i < 2; i++) for (const k of keys) all[k].push(await once(pages[k], 'mua')); // 絵・層・コマは回数で変わらないので2回だけ
      for (const n of ['JS の増え MB', '絵 MB', '層', '絵のある層', '33msを超えたコマ']) console.log(`${size} ${n}: ${keys.map((k) => `${LABEL[k]} ${med(all[k].map((r) => r[n])).toFixed(1)}`).join(' → ')}`);
      if (argv.includes('--events')) for (const k of keys) { // 何にかかったか(表示のしごとの名前ごとの合計)と、0.1秒ごとの山。同じ条件の1回ぶん
        await browser.startTracing(pages[k].page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.animations', 'toplevel'] }); await once(pages[k], 'mua'); const raw = await browser.stopTracing(); fs.writeFileSync(path.join(OUT, `trace-${size}-${k}.json`), raw); const ev = JSON.parse(raw.toString()).traceEvents;
        const mains = new Set(ev.filter((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain').map((e) => `${e.pid}/${e.tid}`)); const load = {}; ev.forEach((e) => { const id = `${e.pid}/${e.tid}`; if (e.ph === 'X' && mains.has(id)) load[id] = (load[id] || 0) + 1; });
        const main = Object.entries(load).sort((x, y) => y[1] - x[1])[0][0]; const sum = {}, times = {}; const xs = ev.filter((e) => e.ph === 'X' && `${e.pid}/${e.tid}` === main); const t0 = Math.min(...xs.map((e) => e.ts));
        xs.forEach((e) => { const q = sum[e.name] = sum[e.name] || [0, 0]; q[0] += e.dur / 1000; q[1] += 1; if (e.name === 'Commit' || e.name === 'Paint' || e.name === 'PrePaint' || e.name === 'Layerize' || e.name === 'UpdateLayoutTree') { const b = Math.floor((e.ts - t0) / 1e5); times[b] = (times[b] || 0) + e.dur / 1000; } });
        console.log(`${size} ${LABEL[k]} 内訳: ${Object.entries(sum).sort((x, y) => y[1][0] - x[1][0]).slice(0, 16).map(([n, [d, c]]) => `${n} ${d.toFixed(1)}/${c}`).join(' | ')}`);
        console.log(`   0.1秒ごと: ${Array.from({ length: 34 }, (_, i) => (times[i] || 0).toFixed(1)).join(' ')}`);
      }
      for (const k of keys) await pages[k].page.context().close();
    }
  } else if (argv.includes('--names')) {
    const page = await open('tate'); const rows = await page.evaluate(() => Object.entries(CARD_BATTLE_DATA.monsters).map(([no, m]) => ({ no, name: m.name, species: m.species, main: m.main || null, base: !m.main ? (ALL_PLAYER_MONSTERS[CARD_SPECIES_ART[m.species]] || {}).name || null : null, art: String(cardMonArt(m) || '').split('?')[0] })));
    fs.writeFileSync(path.join(OUT, 'names.json'), JSON.stringify(rows, null, 1)); const by = {}; rows.forEach((r) => { (by[r.art] = by[r.art] || new Set()).add(r.name); });
    Object.entries(by).forEach(([a, s]) => console.log(`${a.split('/').pop() || '立ち絵なし(カードの絵)'} … ${[...s].join('・')}`)); console.log(`${rows.length}枚`);
  } else await Promise.all(opt('--sizes', 'tate,s320,yoko,s568').split(',').map(async (size) => {
    const page = await open(size);
    for (const kind of kindsOf(opt('--only', MOVIE ? 'mua' : 'mua,kyuko,long,pvp,raid,tutorial'))) {
      if (MOVIE) {
        const cdp = await page.context().newCDPSession(page); const frames = []; cdp.on('Page.screencastFrame', (f) => { frames.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); /* 閉じた後に届いたコマ */ });
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 }); await mount(page, kind, FOE[kind]); const from = Date.now() / 1000; await page.waitForTimeout(/^rank/.test(kind) ? 5200 : 2700); await cdp.send('Page.stopScreencast'); while (frames.length > 2 && frames[1][0] < from) frames.shift(); // 出る前のタイトルのコマは捨てる
        const dir = fs.mkdtempSync(path.join(OUT, 'f-')); const list = frames.map(([t, d], i) => { fs.writeFileSync(path.join(dir, `${i}.jpg`), Buffer.from(d, 'base64')); return `file '${i}.jpg'\nduration ${Math.max(0.001, (frames[i + 1] ? frames[i + 1][0] : t + 0.1) - t).toFixed(4)}`; }).join('\n'); fs.writeFileSync(path.join(dir, 'l.txt'), list);
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-i', path.join(dir, 'l.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(OUT, `vs-${kind}-${size}.mp4`)]); fs.rmSync(dir, { recursive: true }); console.log(`動画 ${kind}-${size} ${frames.length}コマ`); continue;
      }
      await mount(page, kind, FOE[kind]); await page.waitForTimeout(/^rank/.test(kind) ? 5000 : kind === 'tutorial' ? 1200 : 2300); await page.screenshot({ path: path.join(OUT, `${kind}-${size}.png`) });
      if (size === 'rot') { console.log(`${kind}-rot: 撮った(向きが違うので測らない。目で見る)`); continue; } const bad = await measure(page); console.log(`${kind}-${size}: ${bad.length ? [...new Set(bad)].slice(0, 8).join(' / ') : 'よし'}`);
    }
  }));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });

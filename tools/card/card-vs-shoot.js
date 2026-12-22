// MFバトルカードの対戦前の画面(83 の CardVsIntro)を、助手・マルチ・レイドのボス・練習試合で撮る。画面の部品だけを画面いっぱいに出す(保存・通信には触れない)。
//
//   node tools/card/card-vs-shoot.js <出力フォルダ> [--off(今の本番の見た目)] [--only mua,kyuko,long,pvp,raid,tutorial,faces(助手8人の顔に3体がかからないか)] [--sizes tate,s320,yoko,s568] [--x2]
//   node tools/card/card-vs-shoot.js <出力フォルダ> --movie [--sizes tate]   2.6秒の動きを、コマを時刻つきで集めて mp4 に(音なし)
//   node tools/card/card-vs-shoot.js <出力フォルダ> --names                  全モンスターの「名前と立ち絵」の組を書き出し、名前の違う絵が無いかを見る
//
// 写真のときは、画面から出た字・札どうしの重なり・10px より小さい字も書き出す。
const http = require('http'); const path = require('path'); const fs = require('fs'); const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'); const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const OUT = path.resolve(argv[0] || '.'); const OFF = argv.includes('--off'); const MOVIE = argv.includes('--movie');
const SIZES = { tate: [390, 844], s320: [320, 568], yoko: [844, 390], s568: [568, 320] };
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
  const open = async (size) => {
    const [width, height] = SIZES[size]; const page = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: argv.includes('--x2') || MOVIE ? 2 : 1 })).newPage();
    page.on('pageerror', (e) => { console.log(`NG: ${size} エラー ${e.message}`); process.exitCode = 1; });
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (!OFF) await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof CardVsIntro === 'function' && typeof ReactDOM !== 'undefined' && document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 });
    return page;
  };
  const mount = (page, kind, foe) => page.evaluate(async ([kind, foe]) => {
    const db = CARD_BATTLE_DATA; const no = (n) => { const m = Object.entries(db.monsters).find(([, x]) => x.name === n); if (!m) throw new Error(`いない: ${n}`); return m[0]; };
    const intro = { mode: kind === 'pvp' ? 'pvp' : kind === 'tutorial' ? 'tutorial' : 'assistant', foe: { ...foe, monsters: foe.monsters.map(no) }, me: kind === 'tutorial' ? { name: '練習試合', monsters: ['ディノ', 'ピクシー', 'ゴーレム'].map(no) } : { name: 'モンヒロ太郎', deckName: 'はじまりのデッキ', monsters: ['モッチー', 'バロン', 'ライガー'].map(no) } };
    if (foe.styleId) intro.foe.styleId = Object.keys(CARD_DECK_STYLE_LABEL)[0];
    await cardArtPreload(db, [...intro.foe.monsters, ...intro.me.monsters]); window.__vsRoot?.unmount(); document.getElementById('__vs')?.remove(); if (homeRefreshOn()) document.documentElement.setAttribute('data-mh-card', '');
    const d = document.createElement('div'); d.id = '__vs'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;background:#000'; document.body.appendChild(d);
    window.__vsRoot = ReactDOM.createRoot(d); window.__vsRoot.render(React.createElement(CardVsIntro, { db, intro, meIcon: kind === 'tutorial' ? null : React.createElement(CardPvpAvatar, { icon: 'Mocchi', className: 'h-full w-full' }), onDone: () => { window.__vsDone = performance.now(); } }));
  }, [kind, foe]);
  const measure = (page) => page.evaluate(() => { const root = document.querySelector('[data-card-vs]'), out = []; if (!root) return ['画面なし']; const R = root.getBoundingClientRect(); const texts = [];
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
  if (argv.includes('--names')) {
    const page = await open('tate'); const rows = await page.evaluate(() => Object.entries(CARD_BATTLE_DATA.monsters).map(([no, m]) => ({ no, name: m.name, species: m.species, main: m.main || null, base: !m.main ? (ALL_PLAYER_MONSTERS[CARD_SPECIES_ART[m.species]] || {}).name || null : null, art: String(cardMonArt(m) || '').split('?')[0] })));
    fs.writeFileSync(path.join(OUT, 'names.json'), JSON.stringify(rows, null, 1)); const by = {}; rows.forEach((r) => { (by[r.art] = by[r.art] || new Set()).add(r.name); });
    Object.entries(by).forEach(([a, s]) => console.log(`${a.split('/').pop() || '立ち絵なし(カードの絵)'} … ${[...s].join('・')}`)); console.log(`${rows.length}枚`);
  } else await Promise.all(opt('--sizes', 'tate,s320,yoko,s568').split(',').map(async (size) => {
    const page = await open(size);
    for (const kind of kindsOf(opt('--only', MOVIE ? 'mua' : 'mua,kyuko,long,pvp,raid,tutorial'))) {
      if (MOVIE) {
        const cdp = await page.context().newCDPSession(page); const frames = []; cdp.on('Page.screencastFrame', (f) => { frames.push([f.metadata.timestamp, f.data]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); /* 閉じた後に届いたコマ */ });
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 }); await mount(page, kind, FOE[kind]); const from = Date.now() / 1000; await page.waitForTimeout(2700); await cdp.send('Page.stopScreencast'); while (frames.length > 2 && frames[1][0] < from) frames.shift(); // 出る前のタイトルのコマは捨てる
        const dir = fs.mkdtempSync(path.join(OUT, 'f-')); const list = frames.map(([t, d], i) => { fs.writeFileSync(path.join(dir, `${i}.jpg`), Buffer.from(d, 'base64')); return `file '${i}.jpg'\nduration ${Math.max(0.001, (frames[i + 1] ? frames[i + 1][0] : t + 0.1) - t).toFixed(4)}`; }).join('\n'); fs.writeFileSync(path.join(dir, 'l.txt'), list);
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-i', path.join(dir, 'l.txt'), '-vf', 'fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-crf', '20', path.join(OUT, `vs-${kind}-${size}.mp4`)]); fs.rmSync(dir, { recursive: true }); console.log(`動画 ${kind}-${size} ${frames.length}コマ`); continue;
      }
      await mount(page, kind, FOE[kind]); await page.waitForTimeout(kind === 'tutorial' ? 1200 : 2300); await page.screenshot({ path: path.join(OUT, `${kind}-${size}.png`) });
      const bad = await measure(page); console.log(`${kind}-${size}: ${bad.length ? [...new Set(bad)].slice(0, 8).join(' / ') : 'よし'}`);
    }
  }));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });

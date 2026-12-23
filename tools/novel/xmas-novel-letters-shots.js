#!/usr/bin/env node
// 事件簿の「手紙・紙・書き置き」のカード(台本の〔紙:…〕と、赤い字の予告の手紙)を、全部の場面で撮って位置を確かめる。
//   台本から紙の行を全部数え、iPhone 縦(390×844・上下の余白あり)・横(844×390)・背の低い横(780×320)で1枚ずつ撮る。
//   カードが上のボタンの帯・下の文の枠に重なっていないか、絵の場所の真ん中にあるかを数で出し、突き合わせ表(README.md)を書く。
// 使い方: node tools/novel/xmas-novel-letters-shots.js <出力ディレクトリ>            全部(紙 48 + 予告の手紙 5)× 3つの向き
//         node tools/novel/xmas-novel-letters-shots.js <出力ディレクトリ> --only GH-0  行の番号・場面にその語を含む物だけ
//         node tools/novel/xmas-novel-letters-shots.js <出力ディレクトリ> --vp port   1つの向きだけ(port / land / low)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PORT = 8000 + Math.floor(Math.random() * 900);
const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] || '' : '');
const ONLY = arg('--only');
const VPS = [
  { id: 'port', label: '縦', vp: { width: 390, height: 844 }, safe: { top: 47, bottom: 34 } },
  { id: 'land', label: '横', vp: { width: 844, height: 390 }, safe: { top: 0, bottom: 21 } },
  { id: 'low', label: '背の低い横', vp: { width: 780, height: 320 }, safe: { top: 0, bottom: 0 } },
].filter((v) => !arg('--vp') || v.id === arg('--vp'));

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const ALL_END = [...new Set(ctx.S.scenes.map((sc) => sc.ending && (sc.ending.id || sc.ending)).filter((x) => typeof x === 'string'))];
const ROWS = [];
for (const sc of ctx.S.scenes) (sc.rows || []).forEach((r, idx) => {
  const fxl = Array.isArray(r.fx) && r.fx.includes('letter');
  if (!r.paper && !fxl) return;
  // 行の条件に派(f_A1)があれば、その派で開く(ソラシド側の行は f_A1=2)
  const side = (JSON.stringify(r.c || {}).match(/"k":"f_A1","op":"=","v":(\d)/) || [])[1];
  ROWS.push({ scene: sc.id, idx, id: r.id, k: r.k, side: side ? Number(side) : 1, kind: r.paper ? r.paper.k : '予告の手紙', x: String(r.x || '') });
});
const LIST = ONLY ? ROWS.filter((r) => r.id.includes(ONLY) || r.scene.includes(ONLY)) : ROWS;

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

const boot = async (browser, v) => {
  const page = await (await browser.newContext({ viewport: v.vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.addInitScript(() => {
    const put = (k, val) => localStorage.setItem(k, JSON.stringify(val));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    const m = /[?&]seed=([^&]+)/.exec(location.search);
    if (m) localStorage.setItem('mh_xmas_novel_v1', decodeURIComponent(m[1]));
  });
  await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
  return { page, errors };
};

// 1枚ごとに読み込み直す(事件簿は1度開くと同じページでは開き直せない)
const openAt = async (page, r, v) => {
  const endings = r.scene.startsWith('C0') || r.scene.startsWith('C1') ? [] : ALL_END;
  const seed = { cur: { scene: r.scene, idx: r.idx, flags: { f_A1: r.side }, clues: [], ans: {}, panel: {} }, endings, endAt: Object.fromEntries(endings.map((e) => [e, '2026-12-03T12:15:00.000Z'])) };
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html?seed=${encodeURIComponent(JSON.stringify(seed))}`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
  await passTitle(page, { timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
  // 端末の上下の余白(切り欠き・ホームバー)の代わり: env(safe-area-inset-*) と同じだけ帯と文の枠を寄せる
  if (v.safe.top || v.safe.bottom) {
    await page.addStyleTag({ content: `.mh-nv-top { top: ${Math.max(8, v.safe.top)}px !important; } .mh-nv-box { bottom: ${Math.max(10, v.safe.bottom)}px !important; }` });
  }
  await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
  await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
  await page.waitForTimeout(900);
  for (let t = 0; t < 40; t += 1) { // 字送りが終わるまで(最大 10 秒)
    const typing = await page.evaluate(() => !!document.querySelector('[data-xmas-novel-text][data-typing]'));
    if (!typing) break;
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(1300);
};

const measure = (page) => page.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const rr = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { t: Math.round(b.top), b: Math.round(b.bottom), l: Math.round(b.left), r: Math.round(b.right) }; };
  const root = q('[data-xmas-novel="read"]');
  const card = q('[data-xmas-novel="read"] .mh-nv-paper:not(.out) .sheet') || q('[data-xmas-novel-letter]');
  const area = card ? card.closest('.mh-nv-paper-area') : null;
  const bar = rr(q('.mh-nv-top[data-xmas-novel-readbar]'));
  const box = rr(q('[data-xmas-novel-box]'));
  const c = rr(card);
  const boxText = (q('[data-xmas-novel-text]') || {}).textContent || '';
  return {
    row: root ? root.getAttribute('data-row') : '', bar, box, card: c, area: rr(area),
    fs: area ? area.getAttribute('data-xmas-novel-paper-fs') : '',
    hand: (q('.mh-nv-paper:not(.out)') || { getAttribute: () => '' }).getAttribute('data-hand') || '',
    vw: innerWidth, vh: innerHeight, boxText: boxText.replace(/\s+/g, ' ').trim(),
  };
});

(async () => {
  const { chromium } = require(fs.existsSync(path.join(ROOT, 'tools', 'node_modules', 'playwright')) ? path.join(ROOT, 'tools', 'node_modules', 'playwright') : 'playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const results = [];
  let bad = 0;
  try {
    for (const v of VPS) {
      const { page, errors } = await boot(browser, v);
      for (const r of LIST) {
        const name = `${v.id}-${r.scene}-${r.id}`.replace(/[^A-Za-z0-9_-]/g, '_');
        let m = null; let err = '';
        try { await openAt(page, r, v); m = await measure(page); } catch (e) { err = String(e).split('\n')[0]; }
        await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 78 });
        const probs = [];
        if (err) probs.push(err);
        else if (!m || !m.card) probs.push('カードが出ていない');
        else {
          if (m.bar && m.card.t < m.bar.b + 2) probs.push(`上の帯に ${m.bar.b - m.card.t + 2}px 重なる`);
          const xs = m.box ? Math.min(m.card.r, m.box.r) - Math.max(m.card.l, m.box.l) > 0 : false;
          if (m.box && xs && m.card.b > m.box.t - 16) probs.push(`文の枠(名札)に ${m.card.b - m.box.t + 16}px 重なる`);
          if (m.card.l < 4 || m.card.r > m.vw - 4) probs.push('左右が画面の外');
          const off = m.area ? Math.round(((m.card.t + m.card.b) / 2) - ((m.area.t + m.area.b) / 2)) : 0;
          if (Math.abs(off) > 24) probs.push(`絵の場所の真ん中から ${off}px ずれる`);
          if (Number(m.fs) && Number(m.fs) < 12) probs.push(`字が ${m.fs}px まで小さい`);
        }
        if (errors.length) probs.push(`エラー ${errors.splice(0)[0]}`);
        if (probs.length) bad += 1;
        results.push({ v: v.id, r, name, m, probs });
        console.log(`${probs.length ? 'NG' : 'OK'}: ${v.label} ${r.scene} ${r.id} ${r.kind}${m && m.hand ? `(${m.hand})` : ''} 字${m ? m.fs : ''}px${probs.length ? ` — ${probs.join(' / ')}` : ''}`);
      }
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  // 突き合わせ表
  const rowsMd = LIST.map((r) => {
    const cells = VPS.map((v) => { const x = results.find((y) => y.v === v.id && y.r === r); return x ? `[${x.probs.length ? 'NG' : 'OK'}](${x.name}.jpg)${x.m && x.m.fs ? ` ${x.m.fs}px` : ''}` : '-'; });
    const x = results.find((y) => y.r === r && y.m);
    const box = x && x.m ? x.m.boxText.slice(0, 40) : '';
    return `| ${r.scene} | ${r.id} | ${r.kind} | ${x && x.m ? x.m.hand || '-' : '-'} | ${r.x.replace(/\|/g, '｜').slice(0, 44)} | ${box.replace(/\|/g, '｜')} | ${cells.join(' | ')} |`;
  });
  const md = [
    '# 事件簿の手紙・紙・書き置きのカード 突き合わせ表',
    '',
    `台本の紙の行 ${ROWS.filter((r) => r.kind !== '予告の手紙').length} か所 + 赤い字の予告の手紙 ${ROWS.filter((r) => r.kind === '予告の手紙').length} か所。作り直し: \`node tools/novel/xmas-novel-letters-shots.js docs/progress/event-xmas-2026/letters\``,
    '縦は 390×844(上 47px・下 34px の余白あり)、横は 844×390、背の低い横は 780×320。OK = 上の帯・文の枠に重ならず、置き場(帯と文の枠の間。横で文の枠が右に寄るときはその左の空きも候補)の真ん中(±24px)にある。数字はカードの字の大きさ',
    '',
    `| 場面 | 行 | 紙 | 書き手 | 台本の文 | 文の枠に出る文 | ${VPS.map((v) => v.label).join(' | ')} |`,
    `| --- | --- | --- | --- | --- | --- | ${VPS.map(() => '---').join(' | ')} |`,
    ...rowsMd, '',
  ].join('\n');
  if (!ONLY && !arg('--vp')) fs.writeFileSync(path.join(OUT, 'README.md'), md);
  console.log(`${bad ? 'NG' : 'OK'}: ${results.length} 枚のうち ${bad} 枚に問題`);
  process.exit(bad ? 1 : 0);
})();

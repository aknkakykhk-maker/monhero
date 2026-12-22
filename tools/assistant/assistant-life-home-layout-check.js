// HOME の助手の顔バッジとドックを、いろいろな端末の大きさで開いて確かめる(2026-11-07 社長「顔は小さく・施設のすぐそばに」
//   「まだまだ仕上がりが甘すぎるからちゃんと検査しながらすすめて」→ 2026-11-17 ホーム一新で顔はドックボタンの右上のバッジになった)。
//   node tools/assistant/assistant-life-home-layout-check.js            検査(手元の配信)
//   node tools/assistant/assistant-life-home-layout-check.js --shots    止め絵も撮る(docs/progress/assistant-peer/shots/home-faces-*.png)
//   LIFE_BASE=https://aknkakykhk-maker.github.io/monhero/ で本番の版を見る(公開後の確かめ)
// 見ること(どの大きさでも):
//   ・会った助手8人がバッジに出る(居場所の記録は全員ぶん。顔は1つのボタンに3人まで全員・4人以上は「+人数」か顔2つ+「+残り」2026-11-29 社長)
//   ・顔バッジは、その施設のボタンの右上にあり、ボタン・ほかの部品・画面の端に重ならない
//   ・ドックのボタンどうし・みゅあの吹き出しとドックが重ならない。吹き出しの台詞が長いときも
// 大きさ: 縦 390×844・390×664(iPhone の Safari)・375×667・320×568 / 横 844×390・667×375 / 🔄横(モンヒロビートで回してから戻る)390×844・375×667
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9233;
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk, homeFacesProblems, waitFaces, homeBadgeCounts } = require(path.resolve(__dirname, 'life-browser-shared'));
const SHOTS = process.argv.includes('--shots');
const shotDir = path.join(root, 'docs/progress/assistant-peer/shots');
const BASE = process.env.LIFE_BASE ? process.env.LIFE_BASE.replace(/\/?$/, '/') : `http://localhost:${PORT}/`;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const VIEWS = [
  { id: 'p390x844', name: '縦 390×844', w: 390, h: 844 },
  { id: 'p390x664', name: '縦 390×664', w: 390, h: 664 },
  { id: 'p375x667', name: '縦 375×667', w: 375, h: 667 },
  { id: 'p320x568', name: '縦 320×568', w: 320, h: 568 },
  { id: 'l844x390', name: '横 844×390', w: 844, h: 390 },
  { id: 'l667x375', name: '横 667×375', w: 667, h: 375 },
  // 小さい横(本番の 568×320 で顔が画面の下で切れた・2026-11-08)。前は assistant-life-home-faces-small-check.js が同じ見張りを別に回していた(2026-12-07 r1207-012 でここへまとめた)
  { id: 'l568x320', name: '横 568×320', w: 568, h: 320 },
  { id: 'r390x844', name: '🔄横 390×844', w: 390, h: 844, rot: true },
  { id: 'r375x667', name: '🔄横 375×667', w: 375, h: 667, rot: true },
];
// 吹き出しを、HOME で出うるいちばん長いくらいの台詞にする(助手の台詞は切らずに全部出す)
//   (いま HOME で出る台詞でいちばん長いのは、MFバトルカードの告知の66文字)
const LONG = 'トーナメントでも総当たりでもいいし、来られなくても登録したデッキが代わりに戦ってくれるんだ♪ 仲間を呼んで、表が光るところ見てみて〜';

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  let server = null;
  if (!process.env.LIFE_BASE) {
    server = http.createServer((req, res) => {
      const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
      if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
    });
    await new Promise(r => server.listen(PORT, r));
  }
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    await eachPage(VIEWS, async (v) => {
      const T = `[${v.name}] `;
      const page = await browser.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: SHOTS ? 2 : 1 });
      const errors = []; page.on('pageerror', e => errors.push(String(e)));
      await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
      await page.addInitScript(quietBootSeed());
      await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(oneTimeNoticeSeed());
      // 刷新した新しいホームで見るとき(HOME_REFRESH=1。tools/ui/home-refresh-life-layout-check.js が入れる)
      if (process.env.HOME_REFRESH === '1') await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
      await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true });
      // 2026-11-27 r1126-073 から HOME の吹き出しは「切」(顔だけ)が既定。長い吹き出しとドックの重なりを見るので「入」を選んだ人にする(tools/home-layout-check.js と同じ)
      await page.addInitScript(() => { if (localStorage.getItem('mh_home_assistant_comment_v1') === null) localStorage.setItem('mh_home_assistant_comment_v1', 'true'); });
      await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.goto(`${BASE}monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await toHome(page);
      // 🔄横: HOME は回して描かない(モンヒロビートを出ると回転を戻す)。モンヒロビートで🔄横にしてから戻り、回転が戻って顔バッジがボタンの右上にあるかを見る
      if (v.rot) {
        await waitFaces(page);
        await page.locator('[data-home-fac="rhythm"]').click({ timeout: 10000 });
        await page.getByRole('button', { name: '戻る' }).first().waitFor({ timeout: 15000 });
        await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); await page.waitForTimeout(900);
        await page.getByRole('button', { name: '戻る' }).first().click({ timeout: 5000 });
        await page.locator('.mh-home-player').waitFor({ timeout: 15000 });
        check(`${T}モンヒロビートで🔄横にしたまま HOME へ戻っても、HOME は回さずに描く`, await page.evaluate(() => !RHYTHM_VIEW_ROTATION.active()));
      }
      await waitFaces(page);
      await page.waitForTimeout(1600); // 顔バッジは 0.7秒ごとにボタンを測り直す
      await finishTalk(page); await page.waitForTimeout(800); // 流れてきた掛け合い(特別なお話など)は読み終えてから見る
      // 見える顔は顔の点(data-assistant-life-home-dot-face)。3人までは全員・4人以上は顔2つ+「+N」(2026-11-29 社長)
      const bc = await homeBadgeCounts(page);
      check(`${T}会った助手8人がバッジに出る(顔は3人まで全員・4人以上は「+人数」か顔2つ+「+残り」)`, bc.ids.length === 8 && new Set(bc.ids).size === 8 && bc.faces + bc.extras === 8 && bc.extras > 0 && bc.bad.length === 0, `居場所の記録 ${bc.ids.length}人 / 顔 ${bc.faces}枚 / +n ${bc.extras}人${bc.bad.length ? ' / ' + bc.bad.join(' / ') : ''}`);
      { const ng = await homeFacesProblems(page); check(`${T}顔バッジはボタンの右上にあり、ボタン・画面の端に重ならない/ドックのボタンどうしも重ならない`, ng.length === 0, ng.slice(0, 6).join(' / ')); }
      // 顔バッジとドックのボタンが画面の中(上下左右)。前は assistant-life-home-faces-small-check.js(5つの大きさ)が見ていた
      { const out = await page.evaluate(() => { const ng = [];
          for (const f of document.querySelectorAll('[data-assistant-life-home-faces]')) { const r = f.getBoundingClientRect(); if (!r.width) continue; if (r.top < -10 || r.left < -10 || r.bottom > innerHeight + 1 || r.right > innerWidth + 10) ng.push(`顔バッジが画面の外 ${f.getAttribute('data-assistant-life-home-faces')}`); }
          for (const sel of ['[data-home-fac]', '[data-home-monhero-success]', '.mh-home-dock', '.mh-home-side-btn', '.mh-home-event-banner', '.mh-home-tour-banner', '.mh-home-settings']) for (const e of document.querySelectorAll(sel)) { if (!e.offsetParent || e.closest('.mh-home-menu:not(.is-open)')) continue; /* 閉じたメニュー(☰)の中のボタンは画面の外に引っ込むのが正しい */ const r = e.getBoundingClientRect(); if (!r.width) continue; if (r.top < -1 || r.left < -1 || r.bottom > innerHeight + 1 || r.right > innerWidth + 1) ng.push(`ボタンが画面の外 ${sel}`); }
          return ng; });
        check(`${T}顔バッジとドックのボタンが画面の中`, out.length === 0, [...new Set(out)].join(' / ')); }
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, `home-faces-${v.id}.png`) });
      // 吹き出しを長くする
      const grew = await page.evaluate((t) => { const el = document.querySelector('.mh-home-assistant [data-bubble-text]'); if (!el) return false; el.textContent = t; window.dispatchEvent(new Event('resize')); return true; }, LONG);
      await page.waitForTimeout(1800);
      { const ng = await homeFacesProblems(page); check(`${T}吹き出しの台詞が長くても、ドック・顔バッジが重ならない`, grew && ng.length === 0, grew ? ng.slice(0, 6).join(' / ') : '吹き出しの文字が見つからない'); }
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, `home-faces-${v.id}-long.png`) });
      check(`${T}実行時エラーがない`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
    });
  } finally {
    await browser.close();
    if (server) server.close();
  }
  console.log(failed ? `\nNG ${failed}件` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();

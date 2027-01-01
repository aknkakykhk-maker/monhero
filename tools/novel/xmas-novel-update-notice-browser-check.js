// 事件簿を読んでいるあいだに新しいバージョンを検知しても、更新の知らせを事件簿の上に出さないことを確かめる(台帳 r1206-019)。
//
//   node tools/novel/xmas-novel-update-notice-browser-check.js        (SHOTS=<フォルダ> で撮影も残す)
//
// 社長が公開版で見つけた: 第四章を読んでいる最中に、オレンジの「新しいバージョンがあります」が出て、手がかり・ログのボタンに重なった。
//
// 見ること:
//   ・事件簿を開いたあとで version.json が新しい番号を返しても(検知はする)、知らせは出ない
//   ・事件簿を閉じると、従来どおり知らせが出る。勝手に読み込み直さない
//   ・「あとで更新する」で閉じられる(これまでどおり)
//   ・例外が出ない
require('../boot/auto-seed').ownStories('HOME の案内と更新の知らせそのものを確かめる'); // お話の種を自動で入れない
const http = require('http');
const path = require('path');
const fs = require('fs');
const root = path.resolve(__dirname, '..', '..');
const PORT = 9244;
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(PORT, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    const shot = async (name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
    // 前から遊んでいる人(案内はすべて済み)
    await page.addInitScript(() => {
      window.__mhSupabaseStubbed = true;
      if (!sessionStorage.getItem('__seeded')) {
        sessionStorage.setItem('__seeded', '1');
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_guide_shown_v1', true); put('mh_battle_tutorial_seen_v1', true);
        // はじめての人と同じく、最初のバトルを終えるまで HOME でお話を自動で流さない(知らせはお話が閉じるまで待つので、検査を静かにする)
        put('mh_story_one_at_a_time_v1', true);
      }
    });
    await page.route(/supabase|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    // version.json は、はじめは今の番号(検知しない)。newer を立てたら新しい番号を返す
    let newer = false, reloads = 0, newerHits = 0;
    await page.route(/version\.json/, async (r) => {
      if (!newer) return r.continue();
      newerHits += 1;
      r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ build: '2099-01-01T00:00:00Z' }) });
    });
    page.on('framenavigated', (f) => { if (f === page.mainFrame()) reloads += 1; });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 60 && !await page.evaluate(() => !!document.querySelector('.mh-home-player')); i++) {
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    // HOME に出る窓(ログインボーナス・お話など)を閉じきる。窓があるあいだは、知らせは従来どおり閉じるまで待つため
    //   「お詫びの配布」は、束100(#11122)で新しい形の窓(role="dialog"・ボタンは「確認」)になり、知らせはその窓が閉じるまで待つようになった(2026-12-27)
    const clearOverlays = async () => {
    let calm = 0, stuck = 0;
    for (let i = 0; i < 400 && calm < 6; i++) {
      if (await page.evaluate(() => !!document.querySelector('[data-update-notice]'))) return;
      const open = await page.evaluate(() => {
        const any = !!document.querySelector('[data-story-stage],[aria-modal="true"],[role="dialog"]');
        const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-update-notice]') && /^(スキップ|受け取る|確認|閉じる|あとで読む|あとで|あとでやる|今はいい|いまはいい|今は見ない|(?:分|わ)かった！?|OK|次へ|×|✕)$/.test(((x.innerText || '').trim().split('\n')[0] || x.getAttribute('aria-label') || '').trim()));
        if (b) b.click();
        return { any, hit: !!b };
      });
      calm = open.any || open.hit ? 0 : calm + 1;
      stuck = open.any && !open.hit ? stuck + 1 : 0;
      if (stuck >= 60) { // 押せるボタンが30秒見つからない窓。名前を出して止める(前は200秒回り続け、訳の分からない赤になった)
        check('HOME に出る窓を閉じきれる', false, await page.evaluate(() => [...document.querySelectorAll('[data-story-stage],[aria-modal="true"],[role="dialog"]')].map((e) => (e.innerText || e.getAttribute('aria-label') || e.className || '').replace(/\s+/g, ' ').slice(0, 60)).join(' / ')));
        return;
      }
      await page.waitForTimeout(500);
    }
    };
    await clearOverlays();
    const notice = () => page.evaluate(() => !!document.querySelector('[data-update-notice]'));
    check('HOME に着いた時点では知らせが出ていない(検査の前提)', !await notice());

    // 事件簿を開いて読み始める
    await page.evaluate(() => openXmasNovel({ force: true }));
    await page.locator('[data-xmas-novel-new]').click({ timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(400);
    await page.locator('[data-xmas-novel-new-ok]').click({ timeout: 1500 }).catch(() => {});
    for (let i = 0; i < 6; i++) { await page.mouse.click(195, 600); await page.waitForTimeout(500); }
    // 読んでいるあいだに新しい版が出る(画面へ戻ったときの問い合わせで検知させる)
    const reloadsBefore = reloads;
    newer = true;
    await page.evaluate(() => window.dispatchEvent(new Event('pageshow')));
    let shown = false;
    for (let i = 0; i < 10; i++) { await page.waitForTimeout(500); shown = shown || await notice(); }
    await shot('novel-reading');
    const novelOpen = await page.evaluate(() => !!document.querySelector('[data-xmas-novel-host]'));
    check('事件簿を読んでいるあいだに新しい版を検知しても、更新の知らせは出ない', novelOpen && !shown, JSON.stringify({ novelOpen, shown, 検知の問い合わせ: newerHits }));

    // 事件簿を閉じる(メニュー → 事件簿を閉じる)
    for (let i = 0; i < 30 && await page.evaluate(() => !!document.querySelector('[data-xmas-novel-host]')); i++) {
      const vis = await page.evaluate(() => { const b = ['[data-xmas-novel-menu-close]', '[data-xmas-novel-close]', 'button[data-xmas-novel-menu]'].map((x) => document.querySelector(x)).find((x) => x && x.offsetParent); if (b) { b.click(); return true; } return false; });
      if (!vis) await page.mouse.click(195, 600);
      await page.waitForTimeout(500);
    }
    // 閉じたあと HOME で流れるお話などの窓は、従来どおり知らせより先に出る。片づけてから知らせを見る
    await clearOverlays();
    let after = false;
    for (let i = 0; i < 20 && !after; i++) { await page.waitForTimeout(500); after = await notice(); }
    await shot('after-close');
    check('事件簿を閉じると、更新の知らせが従来どおり出る', after, JSON.stringify(await page.evaluate(() => ({ novel: !!document.querySelector('[data-xmas-novel-host]'), home: !!document.querySelector('.mh-home-player'), screen: document.body.innerText.slice(0, 60) }))));
    check('勝手に読み込み直さない', reloads === reloadsBefore, `読み込み ${reloads - reloadsBefore}回`);
    await page.locator('[aria-label="あとで更新する（この通知を閉じる）"]').first().click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(800);
    check('「あとで更新する」で閉じられる(これまでどおり)', !await notice());
    check('例外が出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) {
    check('検査の実行', false, String(e).split('\n')[0]);
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

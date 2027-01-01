// 事件簿の上に、ゲーム本体の初回案内(バトル練習の誘いなど)が重ならないことを、新規セーブから実際のブラウザで通して確かめる(台帳 r1206-018)。
//
//   node tools/novel/xmas-novel-first-guide-browser-check.js        (SHOTS=<フォルダ> で撮影も残す)
//
// 社長が公開版の初見プレイで見つけた: 新規セーブで名前とアイコン → 村の案内をスキップ → HOME の「聖夜の名探偵」→
// 「事件簿を開く」→「はじめから」で、序章のタイトルに、みゅあの「はじめてのバトル、やってみよ！」が重なった。
//
// 見ること:
//   ・上の手順を自動で通し、事件簿を開いているあいだ、初回案内(バトル練習の誘い)が出ない
//   ・事件簿を閉じても、事件のページのあいだは案内を出さず、HOME へ戻ると出る(練習の誘いは HOME だけの案内・2026-12-26。既読・完了にしていない)
//   ・判定より先に事件簿が開いていたときは判定を待ち、案内を「出した」印(mh_battle_tutorial_guide_shown_v1)も付けない。閉じて HOME にいると出る
//   ・例外が出ない
require('../boot/auto-seed').ownStories('HOME の案内の窓そのものを確かめる'); // お話の種を自動で入れない
const http = require('http');
const path = require('path');
const fs = require('fs');
const root = path.resolve(__dirname, '..', '..');
const PORT = 9241;
const SHOTS = process.env.SHOTS || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const FORWARD = /^(TAP TO START|トップ画面へ進む|次へ|つぎへ|はじめる|始める|決定！?|この名前で(始める|決定)?|これにする|この助手にする|OK|受け取る|スキップ)$/;
const SETUP = [/^名前を決める$/, /^アイコンを選ぶ$/];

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
    // 時計は 12/6 の開催中に合わせる(事件簿は本編まで開いている)。通信は空で返す
    await page.addInitScript(() => {
      window.__mhSupabaseStubbed = true;
      const shift = new Date('2026-12-06T12:00:00+09:00').getTime() - Date.now();
      const R = Date; const now = () => R.now() + shift;
      class D extends R { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }
      D.parse = R.parse; D.UTC = R.UTC; window.Date = D;
    });
    await page.route(/supabase|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    const shot = async (name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}.png`) }); } };
    const labelsOf = () => page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled).map((b) => ((b.innerText || '').trim().split('\n')[0] || b.getAttribute('aria-label') || '').trim()));
    const press = async (pick) => {
      const ok = await page.getByRole('button', { name: pick, exact: true }).first().click({ timeout: 3000 }).then(() => true).catch(() => false);
      if (!ok) await page.evaluate((l) => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && (((x.innerText || '').trim().split('\n')[0] || x.getAttribute('aria-label') || '').trim()) === l); b && b.click(); }, pick);
    };

    // ① 助手えらび → あいさつ → 名前とアイコン → 村の案内(スキップ)
    const done = new Set();
    let onboarded = false;
    for (let i = 0; i < 160 && !onboarded; i++) {
      onboarded = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('mh_onboarded') || 'false') === true; } catch { return false; } });
      if (onboarded) break;
      const input = page.locator('input[type="text"]:visible').first();
      if (await input.count() && !(await input.inputValue().catch(() => 'x'))) await input.fill('けんさ').catch(() => {});
      const labels = await labelsOf();
      const save = labels.includes('保存') ? '保存' : null;
      const icon = !save && done.has('アイコンを選ぶ') && !done.has('icon') && labels.includes('モッチー') ? 'モッチー' : null;
      if (icon) done.add('icon');
      const setup = !save && !icon && SETUP.map((re) => labels.find((l) => re.test(l) && !done.has(l))).find(Boolean);
      const pick = save || icon || setup || labels.find((l) => FORWARD.test(l)) || labels.find((l) => l && !/閉じる|戻る|やめる|×|^お知らせ$|^設定$|更新情報|不具合情報/.test(l));
      if (!pick) { await page.waitForTimeout(500); continue; }
      if (setup) done.add(setup);
      await press(pick);
      await page.waitForTimeout(350);
    }
    // 村の案内(名前とアイコンのあとに始まる)を「スキップ」で飛ばす
    let tourSeen = false;
    for (let i = 0; i < 40 && !tourSeen; i++) {
      if ((await labelsOf()).includes('スキップ')) await press('スキップ');
      await page.waitForTimeout(250);
      tourSeen = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('mh_tutorial_seen_v1') || 'false') === true; } catch { return false; } });
    }
    check('① 新規セーブで名前とアイコンを決め、村の案内をスキップして HOME へ', onboarded && tourSeen, JSON.stringify({ onboarded, tourSeen }));

    // ② HOME の「聖夜の名探偵」→「事件簿を開く」→「はじめから」。
    //    社長の端末では、バトル練習の誘いが出る前に入口を押せて、事件簿の上に誘いが出た。ここでは誘いの有無にかかわらず押し進め、
    //    誘いが(出ていても・あとから出ても)事件簿の上に見えないことを見る
    const guideUp = () => page.evaluate(() => !!document.querySelector('[aria-label="初めての案内"]'));
    const novelUp = () => page.evaluate(() => !!document.querySelector('[data-xmas-novel-host]'));
    const tap = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b) { b.click(); return true; } return false; }, sel);
    let opened = false;
    for (let i = 0; i < 40 && !opened; i++) { opened = await tap('[data-home-xmas-entry]'); if (!opened) await page.waitForTimeout(250); }
    let novel = false;
    for (let i = 0; i < 40 && !novel; i++) {
      if (!await tap('[data-xmas-novel-open]')) await page.evaluate(() => { const t = [...document.querySelectorAll('button,[role="tab"]')].find((x) => x.offsetParent && /^物語/.test((x.innerText || '').trim())); t && t.click(); });
      await page.waitForTimeout(300);
      novel = await novelUp();
    }
    check('② HOME の「聖夜の名探偵」から事件簿が開く', opened && novel, JSON.stringify({ opened, novel }));
    await tap('[data-xmas-novel-new]');
    await page.waitForTimeout(400);
    await tap('[data-xmas-novel-new-ok]');
    let overlap = false;
    for (let i = 0; i < 12; i++) { await page.waitForTimeout(500); overlap = overlap || await guideUp(); if (i === 3) await shot('a-novel-prologue'); }
    check('② 事件簿の序章に、ゲーム本体の初回案内が重ならない', !overlap);
    // ③ 事件簿を閉じて HOME へ戻ると、待っていた誘いが出る(既読・完了にしていない)
    // 章の題のあいだは上の段が出ないので、画面を押して送りながら「閉じる」を押す
    for (let i = 0; i < 30 && await novelUp(); i++) {
      const vis = await page.evaluate(() => { const b = ['[data-xmas-novel-menu-close]', '[data-xmas-novel-close]', 'button[data-xmas-novel-menu]'].map((x) => document.querySelector(x)).find((x) => x && x.offsetParent); if (b) { b.click(); return true; } return false; });
      if (!vis) await page.mouse.click(195, 600);
      await page.waitForTimeout(500);
    }
    const homeUp = () => page.evaluate(() => !!document.querySelector('.mh-home-player'));
    let early = false;
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(500); early = early || (await guideUp() && !(await homeUp())); }
    await shot('a-after-close');
    check('③ 事件簿を閉じた先の画面(HOME ではない)には、バトル練習の誘いを出さない', !(await novelUp()) && !(await homeUp()) && !early, JSON.stringify({ novel: await novelUp(), home: await homeUp(), early }));
    for (let i = 0; i < 12 && !await homeUp(); i++) {
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /戻る/.test(`${x.getAttribute('aria-label') || ''}${x.innerText || ''}`)); if (b) b.click(); });
      await page.waitForTimeout(500);
    }
    let after = false;
    for (let i = 0; i < 20 && !after; i++) { await page.waitForTimeout(500); after = await guideUp(); }
    await shot('a-home');
    check('③ HOME へ戻ると、待っていたバトル練習の誘いが出る', await homeUp() && after, JSON.stringify({ home: await homeUp(), after }));

    // ④ 誘いの判定より先に事件簿が開いていたとき(前から遊んでいて村の案内は済み・誘いはまだ): 判定を待ち、出した印も付けない。
    //    タイトル画面のうちに事件簿を開き、その下で HOME へ進める
    const p2 = await browser.newPage({ viewport: { width: 390, height: 844 } });
    p2.on('pageerror', (e) => errors.push(String(e)));
    await p2.addInitScript(() => {
      window.__mhSupabaseStubbed = true;
      if (!sessionStorage.getItem('__seeded')) {
        sessionStorage.setItem('__seeded', '1');
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      }
    });
    await p2.route(/supabase|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await p2.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await p2.waitForFunction(() => typeof openXmasNovel === 'function', null, { timeout: 60000 }).catch(() => {});
    await p2.evaluate(() => openXmasNovel({ force: true }));
    const home2 = () => p2.evaluate(() => !!document.querySelector('.mh-home-player'));
    // タイトルの入口は本物のクリックでないと進まないので、事件簿の層をいったん見えなくして押す(開いている扱いはそのまま)
    await p2.evaluate(() => { document.querySelector('[data-xmas-novel-host]').style.display = 'none'; });
    for (let i = 0; i < 60 && !await home2(); i++) {
      await p2.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await p2.waitForTimeout(500);
    }
    await p2.waitForTimeout(4000);
    const reached = await home2();
    await p2.evaluate(() => { document.querySelector('[data-xmas-novel-host]').style.display = ''; });
    const s2 = await p2.evaluate(() => ({ novel: !!document.querySelector('[data-xmas-novel-host]'), guide: !!document.querySelector('[aria-label="初めての案内"]'), mark: localStorage.getItem('mh_battle_tutorial_guide_shown_v1') }));
    check('④ 事件簿を開いたまま HOME に着いても、誘いは出ず、出した印も付かない', reached && s2.novel && !s2.guide && !(s2.mark && JSON.parse(s2.mark) === true), JSON.stringify({ reached, ...s2 }));
    for (let i = 0; i < 12; i++) {
      if (!await p2.evaluate(() => !!document.querySelector('[data-xmas-novel-host]'))) break;
      await p2.evaluate(() => { const b = ['[data-xmas-novel-menu-close]', '[data-xmas-novel-close]', 'button[data-xmas-novel-menu]'].map((x) => document.querySelector(x)).find((x) => x && x.offsetParent); b && b.click(); });
      await p2.waitForTimeout(500);
    }
    let g2 = false;
    for (let i = 0; i < 20 && !g2; i++) { await p2.waitForTimeout(500); g2 = await p2.evaluate(() => !!document.querySelector('[aria-label="初めての案内"]')); }
    const mark2 = await p2.evaluate(() => localStorage.getItem('mh_battle_tutorial_guide_shown_v1'));
    const st2 = await p2.evaluate(() => ({ novel: !!document.querySelector('[data-xmas-novel-host]'), home: !!document.querySelector('.mh-home-player') }));
    check('④ 事件簿を閉じて HOME にいると、誘いが出て、そこで印が付く', g2 && mark2 && JSON.parse(mark2) === true, `印=${mark2} ${JSON.stringify(st2)}`);
    await p2.close();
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

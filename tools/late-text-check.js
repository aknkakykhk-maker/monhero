#!/usr/bin/env node
require('./shared-serve'); // :8899 が無ければ立てる
// 更新履歴とヘルプの本文を、開いた時に読む形(2026-12-24 r1223-389)が、今までと同じに動くかを確かめる。
//
//   node tools/late-text-check.js      (先に node tools/build.js)
//
//   ① 分けた4つのファイルが、いまの data/changelog.js・help.js から作った物と同じ
//   ② 一覧だけで、既読の印・並び・分類・タブ・助手の告知が元と同じ。外した本文は全部、本文のファイルにある
//   ③ 起動しても本文を読まない。HOME の未読の数が出る
//   ④ 更新履歴を開くと本文が出る / 読めない時はやり直しのボタンが出て、押すと出る
//   ⑤ ヘルプも同じ。読んだ後の頁の中身は、元の help.js を丸ごと読んだ時と同じ
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const GAME = path.join(__dirname, '..', 'monster-hero');
const { run, make } = require('./split-late-text');

// 元のデータ・分けたデータのどちらかで本体を読み、決まった物を書き出す(1つのプロセスで1回)
if (process.argv[2] === '--dump') {
  if (process.argv[3] === 'split') {
    const made = make(), real = fs.readFileSync;
    fs.readFileSync = (file, ...rest) => {
      const m = /monster-hero[\\/]data[\\/](changelog|help)\.js$/.exec(String(file));
      return m ? made[`data/${m[1]}-list.js`] : real(file, ...rest);
    };
  }
  const m = require('./harness').loadDyeModule();
  const tab = new Set(m.changelogEntriesOfTab('issue').map((e) => e.id));
  fs.writeFileSync(process.argv[4], JSON.stringify({
    entries: m.CHANGELOG_ENTRIES.map((e) => { const { items, fixedId, idTitle, group, ...rest } = e; return { ...rest, group: m.changelogGroupIdOf(e), tab: tab.has(e.id) }; }),
    items: m.CHANGELOG_ENTRIES.map((e) => e.items || null),
    rows: ['update', 'issue'].map((t) => m.changelogRowsOfTab(t).map((r) => [r.key, r.entries.map((e) => e.id)])),
    notices: m.ASSISTANT_UPDATE_NOTICES.map(({ enabled, ...n }) => n),
  }));
  process.exit(0);
}

let failed = 0;
const ok = (name, pass, detail = '') => { if (!pass) failed++; console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); };
const same = (a, b) => { try { assert.deepEqual(a, b); return true; } catch (e) { return false; } };

const stale = run({ check: true }).stale;
ok('① 分けたファイルが最新', !stale.length, stale.join('・'));
const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'mh-late-'));
// CI でもこの2回に限り、同じ本体の変換だけを渡す。データは別プロセスの VM が別々に読む。
const env = process.env.CI ? { ...process.env, MH_TRANSFORM_CACHE_DIR: dir } : process.env;
const dump = (kind) => {
  const f = path.join(dir, `${kind}.json`);
  execFileSync(process.execPath, [__filename, '--dump', kind, f], { env, stdio: ['ignore', 'ignore', 'inherit'] });
  return JSON.parse(fs.readFileSync(f, 'utf8'));
};
let full, split;
try { full = dump('full'); split = dump('split'); }
finally { fs.rmSync(dir, { recursive: true, force: true }); }
ok('② 出る項目の数がある', full.entries.length > 2000, `${full.entries.length}件`);
ok('② 項目の印・日付・題・分類・タブ・並びが同じ', same(split.entries, full.entries));
ok('② 日ごと・話題ごとのまとまりが同じ', same(split.rows, full.rows));
ok('② 助手の告知(id・セリフ・行き先・期間)が同じ', same(split.notices, full.notices), `${full.notices.length}件`);
const bodies = (() => { const w = {}; for (const f of ['changelog', 'help']) new Function('window', fs.readFileSync(path.join(GAME, `data/${f}-body.js`), 'utf8'))(w); return w.__mhLateText; })();
const lost = full.entries.filter((e, i) => !same(split.items[i] || bodies.changelog[e.id], full.items[i]));
ok('② 本文がどの項目にもある', !lost.length, lost.slice(0, 3).map((e) => e.title).join(' / '));
ok('② 本文を外している', split.items.filter((x) => !x).length > full.items.length * 0.8);

(async () => {
  const { chromium } = require('playwright');
  const { passBoot } = require('./boot/pass-boot');
  const { quietBootSeed } = require('./boot/quiet-boot-seed');
  const URL0 = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const asked = [], block = { on: true }, errors = [];
    await context.route('**/*', (route) => {
      const u = route.request().url(), m = /data\/(changelog|help)-body\.js/.exec(u);
      if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(u)) return route.abort();
      if (m) { asked.push(m[1]); if (block.on) return route.abort(); }
      return route.continue();
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_rhythm_tutorial_seen_v1']) put(k, true); });
    await page.addInitScript(quietBootSeed());
    await page.goto(URL0, { waitUntil: 'load', timeout: 60000 });
    await passBoot(page, { timeout: 60000 });
    await page.waitForFunction(() => document.querySelector('.mh-home-scene'), null, { timeout: 30000 });
    await page.waitForTimeout(1500);
    for (let i = 0; i < 6; i++) if (!await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /受け取|閉じる|あとで|スキップ|確認|OK/.test(x.textContent)); if (b) b.click(); return !!b; })) break; else await page.waitForTimeout(500);
    ok('③ 起動しただけでは本文を読まない', asked.length === 0, asked.join('・'));
    // 起動の途中で足される項目(data/rhythm-step3-release.js)もあるので、元の項目が1つも欠けていないかを見る
    // eslint-disable-next-line no-undef
    const ids = new Set(await page.evaluate(() => CHANGELOG_ENTRIES.map((e) => e.id)));
    ok('③ 一覧は起動でそろっている', full.entries.every((e) => ids.has(e.id)), `${ids.size}件`);

    // 更新履歴
    await page.locator('.mh-home-update').first().dispatchEvent('click');
    await page.waitForSelector('[data-changelog-list]', { timeout: 20000 });
    // NEW がある人は「NEW」のタブから開くので、「更新情報」へ移ってから見る(2026-12-26 r1223-864)
    await page.locator('.mh-changelog-tabs button', { hasText: '更新情報' }).first().click();
    const openRow = () => page.evaluate(async () => { const wait = () => new Promise((r) => setTimeout(r, 80)); for (let i = 0; i < 40; i++) {
      // eslint-disable-next-line no-undef
      const row = [...document.querySelectorAll('[data-changelog-list] [data-news-id]')].find((e) => { const x = CHANGELOG_ENTRIES.find((c) => c.id === e.dataset.newsId); return x && !x.items; });
      if (row) { if (row.dataset.changelogOpen !== '1') row.querySelector('[data-changelog-toggle]').click(); await wait(); return row.dataset.newsId; }
      document.querySelectorAll('[data-news-fold][aria-expanded="false"],[data-news-more]').forEach((b) => b.click()); await wait(); } return ''; });
    const id = await openRow();
    ok('④ 本文を後から読む項目を開ける', !!id, id);
    await page.waitForSelector('[data-late-text="changelog"][data-late-text-state="failed"] [data-late-text-retry]', { timeout: 30000 }).catch(() => {});
    ok('④ 読めない時は、やり直しのボタンが出る', await page.locator('[data-changelog-detail] [data-late-text-retry]').count() === 1);
    if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'late-news-failed.png') });
    block.on = false;
    await page.locator('[data-late-text-retry]').first().dispatchEvent('click', undefined, { timeout: 30000 }); // 押せなければ、ここで理由を出して落ちる
    await page.waitForFunction(() => !document.querySelector('[data-changelog-detail] [data-late-text]'), null, { timeout: 30000 }).catch(() => {});
    const plain = (t) => String(t).replace(/[\s\u200B-\u200D\u2060]/g, '');
    const want = full.items[full.entries.findIndex((e) => e.id === id)] || ['(見つからない)'];
    const shown = plain(await page.evaluate((x) => document.querySelector(`[data-news-id="${x}"] [data-changelog-detail]`)?.textContent || '', id));
    ok('④ やり直すと、その項目の本文が全部出る', want.every((x) => shown.includes(plain(x).replace(/^■/, ''))), `${want.length}行`);
    if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'late-news.png') });
    ok('④ ヘルプの本文はまだ読まない', !asked.includes('help'));
    await page.evaluate(() => document.querySelector('.mh-title-dialog--changelog .mh-dialog-close, .mh-title-dialog--changelog [data-mh-back]')?.click());
    await page.waitForTimeout(400);

    // ヘルプ(HOME の設定から開く)
    block.on = true;
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.waitForSelector('[data-mh-help]', { timeout: 20000 });
    await page.evaluate(async () => { document.querySelector('[data-help-cat="battle"]').click(); await new Promise((r) => setTimeout(r, 300)); [...document.querySelectorAll('[data-help-topic]')].find((b) => b.dataset.helpTopic !== 'tutorial').click(); });
    await page.waitForSelector('[data-late-text="help"][data-late-text-state="failed"]', { timeout: 30000 }).catch(() => {});
    ok('⑤ ヘルプも、読めない時はやり直しのボタンが出る', await page.locator('[data-mh-help] [data-late-text-retry]').count() === 1);
    if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'late-help-failed.png') });
    block.on = false;
    await page.locator('[data-mh-help] [data-late-text-retry]').first().dispatchEvent('click', undefined, { timeout: 30000 }); // 押せなければ、ここで理由を出して落ちる
    await page.waitForFunction(() => !document.querySelector('[data-late-text]'), null, { timeout: 30000 }).catch(() => {});
    ok('⑤ やり直すと、頁の本文が出る', await page.evaluate(() => document.querySelector('[data-help-scroll]').textContent.length) > 150 && await page.locator('[data-late-text]').count() === 0);
    if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'late-help.png') });
    // 印は時刻や端末で変わる物もあるので、元の help.js の頁を、同じ画面の中の印でふるって比べる
    const raw = JSON.parse(JSON.stringify(require('vm').runInNewContext(`${fs.readFileSync(path.join(GAME, 'data/help.js'), 'utf8')}\nHELP_CATEGORIES`, {})));
    const { count, wrong } = await page.evaluate(([cats, keep]) => {
      const wrong = []; let count = 0;
      // eslint-disable-next-line no-undef
      for (const c of HELP_GUIDE) for (const p of c.topics) { count++; const from = cats.find((x) => x.id === c.id).topics.find((x) => x.id === p.id);
        // eslint-disable-next-line no-undef
        if (!keep.includes(p.id) && JSON.stringify(p.blocks) !== JSON.stringify(from.blocks.filter(releasedForPlayers))) wrong.push(`${c.id}/${p.id}`); }
      return { count, wrong };
    }, [raw, require('./split-late-text').HELP_KEEP]);
    ok('⑤ どの頁の本文も、元の help.js と同じ', count > 100 && !wrong.length, `${count}頁${wrong.length ? ` / 違う: ${wrong.slice(0, 5).join('・')}` : ''}`);
    ok('⑤ 起動の途中で書き替える頁は、書き替えた後の本文', await page.evaluate(() => JSON.stringify(helpTopicById('settings', 'backup') || HELP_GUIDE.flatMap((c) => c.topics).find((t) => t.id === 'backup')).includes('.mhsave'))); // eslint-disable-line no-undef
    ok('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } catch (e) { ok('ブラウザの確かめが最後まで進む', false, String(e && e.message || e).split('\n')[0]); } finally { await browser.close(); }
  console.log(failed ? `NG: ${failed}件` : 'OK: 全部通りました');
  process.exit(failed ? 1 : 0);
})();

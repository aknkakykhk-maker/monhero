#!/usr/bin/env node
// HOME に着いたあとで遅れて出る案内の窓(今はクリスマス特別編の案内)を、本物のブラウザで見張る(2026-12-22 検査係7)
//
//   node tools/boot/home-notice-browser-check.js
//
// なぜ: 共通の種 eventStorySeed がこの窓を「見た」ことにするので、ほかの検査では窓が出ない。
//   窓が本当に出なくなっても、どの検査も気づけない、を作らないために、窓そのものはここで見る。
// 見ること:
//   ① まだ見ていない人: HOME で窓が出る。閉じると印が付き、読み込み直しても出ない
//   ② 共通の種を入れた検査: この窓も、ほかの窓(ログインボーナスなど)も出ない(①で窓が出るまでにかかった時間より長く待って確かめる)
//   ③ 共通の種は、前からある告知の既読を消さない
// 時計は開催中の時刻に合わせる(終わったあとの日に回しても同じに見える)。配信は自分で立て、Supabase へは出ない
'use strict';
const { passTitle } = require('./pass-boot');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const QUIET = require('./quiet-boot-seed');

const PORT = 9617;
const PAGE_URL = `http://localhost:${PORT}/monster-hero/index.html`;
const NOTICE = 'xmas_special_2026_home_v1';
const GUIDE = '[data-xmas-special-home-guide]';
const OPEN_AT = '2026-12-22T12:00:00+09:00';
let ng = 0;
const check = (name, ok, detail = '') => { if (!ok) ng += 1; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); };

const clock = { content: `(() => { const off = Date.parse(${JSON.stringify(OPEN_AT)}) - Date.now(); const RD = Date;
  class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
  D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` };
// 遊び始めた人のセーブ。告知の既読には、前からある印を1つ入れておく(③)
const save = () => {
  if (localStorage.getItem('mh_onboarded') !== null) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true); put('mh_breeder_points_granted', true); put('mh_masu_migrated', true);
};
// 告知の既読の一覧
const seenIds = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || '[]'), 'mh_seen_update_notices_v1');

const toHome = async (page) => {
  await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
  await passTitle(page, { timeout: 30000 });
  await page.locator('main.mh-home-scene').waitFor({ timeout: 60000 });
};
const open = async (browser, seeds) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await context.route(/supabase\.co/, (r) => r.abort());
  for (const s of [clock, save, ...seeds]) await context.addInitScript(s);
  return context.newPage();
};

(async () => {
  const server = spawn('python3', [path.resolve(__dirname, '..', 'serve.py'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 1500));
  let browser;
  try {
    browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
    check('この案内の id が、共通の種が本体から読む一覧にある', QUIET.homeNoticeIds().includes(NOTICE), QUIET.homeNoticeIds().join(', '));

    // ① 窓そのもの。告知の窓だけは先に既読にして(その後ろで待つため)、この案内だけ外す
    //   告知の既読は最初の1回だけ入れる(毎回入れると、閉じて付いた印が読み込み直しで消える)
    const page = await open(browser, [QUIET.oneTimeNoticeSeed(),
      { content: `(() => { if (localStorage.getItem('__notice_seeded')) return; localStorage.setItem('__notice_seeded', '1'); ${QUIET.updateNoticeSeed({ except: [NOTICE] }).content} })();` },
      QUIET.eventStorySeed({ except: [NOTICE] })]);
    await toHome(page);
    const from = Date.now();
    const shown = await page.locator(GUIDE).waitFor({ timeout: 30000 }).then(() => true, () => false);
    const took = Date.now() - from;
    check('① まだ見ていない人には、HOME で案内の窓が出る', shown, `${took}ms`);
    check('① 閉じる前は、印が付いていない', !(await seenIds(page)).includes(NOTICE));
    await page.locator(GUIDE).getByRole('button', { name: '閉じる', exact: true }).first().click({ timeout: 10000 }).catch(() => {});
    await page.waitForFunction((id) => JSON.parse(localStorage.getItem('mh_seen_update_notices_v1') || '[]').includes(id), NOTICE, { timeout: 10000 }).catch(() => {});
    check('① 閉じると窓が消えて、印が付く', (await page.locator(GUIDE).count()) === 0 && (await seenIds(page)).includes(NOTICE));
    const quiet = Math.max(4000, took * 3);
    await toHome(page);
    await page.waitForTimeout(quiet);
    check('① 読み込み直しても、もう出ない', (await page.locator(GUIDE).count()) === 0, `${quiet}ms 待った`);
    await page.context().close();

    // ②③ 共通の種だけ(updateNoticeSeed は入れない)。告知の窓は手で既読にする
    const calm = await open(browser, [QUIET.updateNoticeSeed({ except: [NOTICE] }), QUIET.eventStorySeed()]);
    await toHome(calm);
    // 特別編の案内に限らず、どんな窓も出ないこと(これから増える窓が種から漏れたら、ここで分かる)
    const dialogs = await calm.evaluate((ms) => new Promise((done) => {
      const seen = new Set(), until = Date.now() + ms;
      // 名前や役割(role)では数えない。役割の無い窓(お詫びの配布)を見落とすため、「画面のほとんどを覆って、押すのを受け止める物」を数える
      const look = () => {
        const home = document.querySelector('main.mh-home-scene');
        document.querySelectorAll('body *').forEach((el) => {
          const st = getComputedStyle(el);
          if (st.position !== 'fixed' || st.pointerEvents === 'none' || st.visibility === 'hidden' || (home && (el.contains(home) || home.contains(el)))) return;
          const r = el.getBoundingClientRect();
          if (r.width * r.height >= innerWidth * innerHeight * 0.6) seen.add(el.getAttribute('aria-label') || (el.innerText || '').trim().split('\n').slice(0, 2).join(' ') || el.className);
        });
        if (Date.now() < until) setTimeout(look, 200); else done([...seen]);
      };
      look();
    }), quiet);
    check('② 共通の種を入れた検査では、HOME に着いてからどんな窓も出ない', dialogs.length === 0, dialogs.length ? `出た窓: ${dialogs.join(' / ')} → quiet-boot-seed.js へ既読を足す` : `${quiet}ms 見続けた`);
    check('② 共通の種(eventStorySeed)を入れた検査では、窓が出ない', (await calm.locator(GUIDE).count()) === 0, `${quiet}ms 待った`);
    const ids = await seenIds(calm);
    check('③ 共通の種は、前からある告知の既読を消さない', ids.includes(NOTICE) && ids.some((id) => /^update_notice_/.test(id)), `${ids.length}件`);
  } finally { await browser?.close(); server.kill(); }
  console.log(ng ? `\n${ng}件 NG` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

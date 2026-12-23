#!/usr/bin/env node
// アカウント連携のおすすめの窓2つを、本物のブラウザで「出る・出ない」まで見張る(2026-12-13 助手部ココロ・ミハリの気がかり #9909)
//  - 12/11 の「おすすめ」(41-cloud-backup-ui.jsx の CloudLinkTip・mh_cloud_link_tip_seen_v1)
//  - 12/13 の助手からのおすすめ(CloudLinkAssistantTip・mh_cloud_link_assistant_tip_seen_v1)
// 見ること:
//  ① まだ連携していない人の最初の起動: 12/11 の窓が出て印が付く。同じ起動では助手の窓は出ない
//  ② 次の起動: 助手の窓が出て印が付く。「連携する ▶」で連携の窓が開く。その次の起動ではどちらも出ない
//  ③ 連携済みの人: どちらも出ない・印も付かない
//  ④ はじめての案内の途中(mh_onboarded が true でない): どちらも出ない・印も付かない
//  ⑤ ほかの窓(ログイン報酬)が開いているあいだは出ない。閉じたら出る
//  ⑥ 印が壊れた値(JSON でない)のとき: 落ちずに「まだ」と読んで1回だけ出し、正しい印に書き直す。その次の起動では出ない
// 配信 serve.py はこの検査が自分で立てる。Supabase へは出ない(通信は止める)
'use strict';
const { passTitle } = require('./pass-boot');
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const QUIET = require(path.join(__dirname, 'quiet-boot-seed'));
const TOOLS_DIR = path.resolve(__dirname, '..');
const PORT = 8994;
const PAGE_URL = `http://localhost:${PORT}/monster-hero/index.html`;
const TIP = 'mh_cloud_link_tip_seen_v1';
const ATIP = 'mh_cloud_link_assistant_tip_seen_v1';
let ng = 0;
const check = (name, ok, detail = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); };

// 遊び始めた人のセーブ(ログイン報酬は受け取り済み・告知は既読)。sessionStorage の印で、読み込み直しても上書きしない
const saveSeed = ({ onboarded = true, signedIn = false } = {}) => `(() => { try {
  if (sessionStorage.getItem('mh_check_seeded')) return; sessionStorage.setItem('mh_check_seeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', ${onboarded}); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true);
  put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_masu_level_cap_compensation_notice_seen_v1', true); put('mh_breeder_points_granted', true);
  ${signedIn ? `put('mhcloud_auth_v1', { v: 1, access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 864e5, user_id: '11111111-2222-3333-4444-555555555555', providers: ['google'], at: Date.now() });` : ''}
} catch (e) {} })();`;
// 静かな起動は、起動のたびに2つの窓を「出したことにする」印 {v:1,at:1} を付ける。その偽の印だけを毎回外す
// (本物の印は出した時刻が入るので残る。⑤ で 12/11 の窓を出したことにするときは at:2 を使う)
const unquietSeed = `(() => { try { for (const k of ['${TIP}', '${ATIP}']) { const v = JSON.parse(localStorage.getItem(k) || 'null');
  if (v && v.at === 1) localStorage.removeItem(k); } } catch (e) {} })();`;

const state = (page) => page.evaluate(([a, b]) => ({
  tip: !!document.querySelector('[data-cloud-link-tip]'), atip: !!document.querySelector('[data-cloud-link-assistant-tip]'),
  tipKey: localStorage.getItem(a), atipKey: localStorage.getItem(b),
}), [TIP, ATIP]);

// 起動して HOME へ。closeOthers のときだけ、ほかの一度きりの窓を閉じる(おすすめの窓の「あとで」は押さない)
const boot = async (page, { reload = false } = {}) => {
  if (reload) await page.reload({ waitUntil: 'load', timeout: 90000 });
  else await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body?.innerText.includes('TAP TO START'), { timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
  await passTitle(page, { timeout: 30000 }).catch(() => {});
};
// 窓が出るまで(最大 ms)待つ。closeOthers なら、おすすめ以外の窓の閉じるボタンを押しながら待つ
const waitTips = async (page, ms, { closeOthers = true } = {}) => {
  const until = Date.now() + ms;
  let s = await state(page);
  while (Date.now() < until && !s.tip && !s.atip) {
    if (closeOthers) await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => /^(確認|閉じる|OK|受け取る|次へ|(?:分|わ)かった|はい|スキップ|あとで読む)$/.test((x.innerText || '').trim()));
      if (b) b.click();
    });
    await page.waitForTimeout(500);
    s = await state(page);
  }
  return s;
};

const newPage = async (browser, seed, { loginBonus = false } = {}) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.route(/supabase\.co/, r => r.abort());
  await page.addInitScript(seed);
  if (!loginBonus) await page.addInitScript(QUIET.loginBonusDoneSeed());
  await page.addInitScript(QUIET.quietBootSeed(loginBonus ? { except: ['login_bonus'] } : {})); await page.addInitScript(QUIET.updateNoticeSeed()); await page.addInitScript(QUIET.oneTimeNoticeSeed());
  await page.addInitScript(unquietSeed);
  return page;
};

(async () => {
  const server = spawn('python3', [path.join(TOOLS_DIR, 'serve.py'), String(PORT)], { stdio: 'ignore' });
  await new Promise(r => setTimeout(r, 1500));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    // ①② まだ連携していない人。起動を3回
    {
      const page = await newPage(browser, saveSeed());
      await boot(page);
      let s = await waitTips(page, 20000);
      check('① 最初の起動で 12/11 のおすすめが出る', s.tip && !s.atip, JSON.stringify(s));
      check('① 出した時点で 12/11 の印が付く', !!s.tipKey && !s.atipKey);
      await page.click('[data-cloud-link-tip-later]');
      await page.waitForTimeout(6000);
      s = await state(page);
      check('① 同じ起動では助手のおすすめを出さない', !s.atip && !s.atipKey, JSON.stringify(s));
      await boot(page, { reload: true });
      s = await waitTips(page, 20000);
      check('② 次の起動で助手のおすすめが出る', s.atip && !s.tip, JSON.stringify(s));
      check('② 出した時点で助手の印が付く', !!s.atipKey);
      await page.click('[data-cloud-link-assistant-tip-go]');
      await page.waitForTimeout(800);
      const sheet = await page.evaluate(() => !document.querySelector('[data-cloud-link-assistant-tip]') && /Google で連携する/.test(document.body.innerText));
      check('② 「連携する ▶」で連携の窓が開く', sheet);
      await boot(page, { reload: true });
      s = await waitTips(page, 12000);
      check('② その次の起動ではどちらも出ない', !s.tip && !s.atip, JSON.stringify(s));
      await page.close();
    }
    // ③ 連携済み
    {
      const page = await newPage(browser, saveSeed({ signedIn: true }));
      await boot(page);
      const s = await waitTips(page, 12000);
      check('③ 連携済みの人にはどちらも出ない', !s.tip && !s.atip && !s.tipKey && !s.atipKey, JSON.stringify(s));
      await page.close();
    }
    // ④ はじめての案内の途中
    {
      const page = await newPage(browser, saveSeed({ onboarded: false }));
      await boot(page);
      const s = await waitTips(page, 12000, { closeOthers: false });
      check('④ はじめての案内の途中にはどちらも出ない', !s.tip && !s.atip && !s.tipKey && !s.atipKey, JSON.stringify(s));
      await page.close();
    }
    // ⑤ ログイン報酬の窓が開いているあいだ(12/11 の窓は出したことにして、助手の窓で見る)
    {
      const page = await newPage(browser, saveSeed(), { loginBonus: true });
      await page.addInitScript(`(() => { try { localStorage.setItem('${TIP}', JSON.stringify({ v: 1, at: 2 })); } catch (e) {} })();`);
      await boot(page);
      await page.waitForFunction(() => /ログインボーナス/.test(document.body.innerText), { timeout: 30000 }).catch(() => {});
      const open = await page.evaluate(() => /ログインボーナス/.test(document.body.innerText));
      let s = await waitTips(page, 7000, { closeOthers: false });
      check('⑤ ログイン報酬の窓が開いているあいだは出ない', open && !s.atip && !s.atipKey, `窓=${open} ${JSON.stringify(s)}`);
      s = await waitTips(page, 20000);
      check('⑤ ほかの窓を閉じたら助手のおすすめが出る', s.atip, JSON.stringify(s));
      await page.close();
    }
    // ⑥ 助手の印が壊れた値(12/11 の窓は出したことにする)
    {
      const page = await newPage(browser, saveSeed());
      await page.addInitScript(`(() => { try { if (sessionStorage.getItem('mh_check_broken')) return; sessionStorage.setItem('mh_check_broken', '1');
        localStorage.setItem('${TIP}', JSON.stringify({ v: 1, at: 2 })); localStorage.setItem('${ATIP}', '{壊れた'); } catch (e) {} })();`);
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await boot(page);
      let s = await waitTips(page, 20000);
      let fixed = false; try { fixed = !!JSON.parse(s.atipKey).at; } catch (_) {}
      check('⑥ 印が壊れていても落ちず、1回だけ出して正しい印に書き直す', s.atip && fixed && errors.length === 0, `${JSON.stringify(s)} エラー=${errors.length}`);
      await page.click('[data-cloud-link-assistant-tip-later]');
      await boot(page, { reload: true });
      s = await waitTips(page, 12000);
      check('⑥ 書き直したあとの起動では出ない', !s.tip && !s.atip, JSON.stringify(s));
      await page.close();
    }
  } finally { await browser.close(); server.kill(); }
  console.log(ng ? `\n${ng} 件 NG` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

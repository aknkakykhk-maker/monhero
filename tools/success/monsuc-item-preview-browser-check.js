#!/usr/bin/env node
// 持ち物を使って元の画面に戻り、見込みと実際の上昇量を比べる。各画面の写真は SHOT_DIR で出力。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const { quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const root = path.resolve(__dirname, '../../monster-hero');

// 既存の育成には触れず、検査用の途中状態で本体の MsxPlay を表示する。
async function mount() {
  const { SUC } = await msxLoad();
  await msxBetaLoad();
  const el = document.createElement('div');
  const kit = msxKit();
  el.className = 'msx v3 ' + msxLayout() + (msxPolOn() ? ' pol' : '') + (kit ? ' kit kit-' + kit + (kit === 'a' ? '' : ' kit-w') : '');
  const wrap = document.createElement('div');
  wrap.className = 'msx-wrap';
  wrap.style.zIndex = '99999999';
  wrap.appendChild(el);
  el.dataset.msxView = 'play';
  if (msxKitWood('play', false) !== undefined) el.dataset.msxWood = '';
  document.body.appendChild(wrap);
  const container = ReactDOM.createRoot(el);
  window.unmountTest = () => { container.unmount(); wrap.remove(); };
  function Game({ initial }) {
    const [run, setRun] = React.useState(initial);
    window.testRun = run;
    msxAidLookCur = msxAidLookAid(run, true);
    el.classList.toggle('lk', !!msxAidLookCur);
    if (msxAidLookCur) el.dataset.msxAidlook = msxAidLookCur;
    if (kit) msxKitStyle(MSX_POL_CSS + MSX_KIT_CSS + MSX_KIT_ROOMS_CSS + MSX_KIT_LISTS_CSS + msxKitAidVars(), msxSceneBg(run.s.turn).bg);
    return React.createElement(React.Fragment, null, React.createElement('style', null, MSX_CSS + MSX_SCENE_CSS + MSX_BETA_CSS),
      React.createElement(MsxPlay, { run, setRun, owned: {}, onPause() {}, onQuit() {}, callNameOf: () => '', bondLvOf: () => 1, debug: true }));
  }
  window.showTest = ({ aid, stats, item, team = [] }) => {
    const s = SUC.newRun({ id: 'preview-' + aid, species: 'Mocchi', aid, team, rankBeta3: true, rankBeta4: true, hpAssist3: true, aidSkill3: true, aidBondLv: 3 });
    Object.assign(s, { turn: 19, debutWon: true, hp: s.hpMax, tickets: 3, bag: { [item]: 1 } });
    Object.assign(s.stats, stats);
    s.ax3.e = 6;
    const initial = { v: 1, id: s.id, s, phase: 'main', nick: 'モッチ', out: null, log: [] };
    container.render(React.createElement(Game, { key: aid + item, initial }));
  };
}

async function useItem(page, from, item) {
  await page.locator('[data-msx-' + from + '-bag]').click();
  await page.locator('.v-bagw .v-big').click();
  await page.locator('[data-msx-item-fx="' + item + '"]').click();
  await page.locator('[data-msx-' + from + '-bag]').waitFor();
  assert.deepEqual(await page.evaluate(k => [testRun.s.bag[k], testRun.s.turn], item), [0, 19]);
}

async function checkTrain(page, shot, aid) {
  const item = 'fruit_pow';
  const pow = aid === 'mua' ? 964 : 950;
  await page.evaluate(arg => showTest(arg), { aid, stats: { pow }, item });
  await page.locator('.v-act button.v-p').filter({ hasText: 'トレーニング' }).click();
  await page.locator('[data-tm=pow]').click();
  const stamp = page.locator('[data-msx-ax-toggle=' + aid + ']');
  await stamp.click();
  const gain = () => page.locator('.v-st .main em').evaluate(el => Number(el.textContent));
  const before = await gain();
  await useItem(page, 'train', item);
  assert.equal(await stamp.getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('.v-tr.sel [data-tm]').getAttribute('data-tm'), 'pow');
  const expected = await gain();
  assert(expected > before);
  await shot('train-' + aid);
  await page.locator('.v-ft .go').click();
  await page.waitForFunction(() => testRun.phase === 'result');
  const out = await page.evaluate(() => testRun.out);
  assert.equal(out.result, 'ok');
  assert(out.ax);
  assert.equal(out.gain.pow, 999 - pow);
  assert.equal(expected, out.gain.pow, aid + 'の果実を使った後の上昇量');
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(15000);
    await page.addInitScript(quietBootSeed());
    await page.addInitScript(updateNoticeSeed());
    // すべて手元のファイルで応答し、ネットワークにはつながない。
    const base = 'http://127.0.0.1/monster-hero/';
    await page.route('**/*', route => {
      const url = route.request().url();
      if (!url.startsWith(base)) return route.abort();
      const file = path.resolve(root, decodeURIComponent(new URL(url).pathname.slice('/monster-hero/'.length)));
      if (!file.startsWith(root + path.sep) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return route.fulfill({ status: 404 });
      return route.fulfill({ path: file });
    });
    if (page.routeWebSocket) await page.routeWebSocket('**/*', ws => ws.close());
    await page.goto(base + 'index.html', { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForFunction(() => typeof MsxPlay === 'function' && typeof msxLoad === 'function', null, { timeout: 90000 });
    for (const [width, height] of [[390, 844], [320, 568], [844, 390]]) {
      await page.setViewportSize({ width, height });
      const shot = async name => {
        if (!process.env.SHOT_DIR) return;
        await page.screenshot({ path: path.join(process.env.SHOT_DIR, name + '-' + width + 'x' + height + '.png'), animations: 'disabled' });
      };
      await page.evaluate(mount);
      for (const aid of ['mua', 'kiki']) await checkTrain(page, shot, aid);
      assert.deepEqual(errors, []);
      console.log('OK: ' + width + '×' + height + ' 持ち物から戻ったときの見込み');
      await page.evaluate(() => { window.unmountTest(); });
    }
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });

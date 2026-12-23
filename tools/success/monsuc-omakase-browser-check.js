#!/usr/bin/env node
// おまかせ育成(r1203-002)の通し検査(本物のブラウザ・縦 390×844)。デバッグ設定の入口から押して進める。
//   ① 新しく育成 → ストーリー → はじめる6段の最後(6/6)に「🤖 おまかせ育成」が出る(今日の無料 あと1回)
//   ② 押すと方針の窓(簡易: 攻め・守り・バランス)→ 攻めを選ぶ → 詳細方針に攻めの中身が入っている → 詳細を変えて始める → 名場面のダイジェスト → 「育成の結果へ」で引退の画面へ
//   ③ 名場面を見終えると稼いだビートPが1回だけ財布へ(読み直しても二重に払わない)。ふつうの入口(HOME)から開く
//   ③ 保存: mh_monsuc_omakase_v1 の used が 1(使った印は消える)・mh_monsuc_run_v1 に omakase(方針 atk・見た印)と終わった育成(s.over)
//   ④ 同じ日にもう一度 6/6 へ行くと「今日の分は使いました」で押せない
//   ⑤ どこでもページのエラーが出ない
//   SHOT_DIR=<フォルダ> で止め絵(6/6・方針の窓・名場面・最後の評価・使ったあと)を撮る
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const SEED = () => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', '検査ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  set('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi', 'Hare']);
  window.__mhSupabaseStubbed = true;
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) }); };

(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); } // 道具の playwright と入っているブラウザの版が違うとき
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.addInitScript(SEED);
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const points = () => page.evaluate(() => { try { return Number(JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1'))) || 0; } catch (e) { return 0; } });
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const toStep6 = async () => {
    const startNew = await page.evaluate(() => { const b = [...document.querySelectorAll('.msx button')].find((x) => /新しく育成を(?:始|はじ)める/.test(x.innerText)); if (b) b.click(); return !!b; });
    await page.waitForTimeout(300);
    // 途中の育成があるときの確かめ
    await page.evaluate(() => { const b = [...document.querySelectorAll('.msx .msx-btn.go')].find((x) => /新しく|始める|はじめる/.test(x.innerText)); if (b) b.click(); });
    await page.waitForSelector('[data-msx-scenario]', { timeout: 10000 }).catch(() => {});
    await click('[data-msx-scenario-next]');
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(250);
      if (await page.$('[data-msx-oma-open]')) return startNew;
      if (!(await click('.msx .v-ft button.go:not([disabled])'))) break;
    }
    return startNew && !!(await page.$('[data-msx-oma-open]'));
  };
    let viaHome = false;
    const enter = async () => {
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
      for (let i = 0; i < 6; i++) {
        const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
        if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
        await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
      }
      // ふつうの入口(HOME のモンヒロサクセスのボタン)から開く。デバッグの入口の育成はビートPを財布に足さないので、払い出しを確かめられない
      const home = page.locator('[data-home-monhero-success]').first();
      if (await home.count()) {
        await home.dispatchEvent('click');
        if (await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 }).then(() => true).catch(() => false)) { viaHome = true; return; }
      }
      await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
      await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
      await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
      await page.locator('footer button[aria-label=""]').dispatchEvent('click');
      await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
      const entry = page.locator('[data-debug-monhero-success]');
      await entry.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
      await entry.dispatchEvent('click');
      await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });

  };
  try {
    await enter();

    // ①
    check('6/6 の段に「おまかせ育成」が出る', await toStep6());
    await page.waitForFunction(() => { const b = document.querySelector('[data-msx-oma-open]'); return b && /あと1回/.test(b.innerText); }, null, { timeout: 10000 }).catch(() => {});
    const btnText = await page.evaluate(() => (document.querySelector('[data-msx-oma-open]') || {}).innerText || '');
    check('今日の無料 あと1回と出る', /今日の無料 あと1回/.test(btnText), btnText.replace(/\s+/g, ' '));
    await shot(page, 'oma-01-step6');
    // ②
    await click('[data-msx-oma-open]'); await page.waitForTimeout(300);
    check('方針の窓に3つの方針が出る', (await page.$$('[data-msx-oma-pol]')).length === 3);
    await click('[data-msx-oma-pol="atk"]'); await page.waitForTimeout(200);
    await shot(page, 'oma-02-policy');
    // 詳細方針: 攻めの中身が入っている(1番目が ちから)・4つの欄が出る・1つ変えると「詳細方針で」になる
    await click('[data-msx-oma-mode="detail"]'); await page.waitForTimeout(250);
    const dt = await page.evaluate(() => ({ ord: [...document.querySelectorAll('[data-msx-oma-ord]')].map((e) => e.getAttribute('data-msx-oma-ord')), cups: document.querySelectorAll('[data-msx-oma-cup]').length, rests: document.querySelectorAll('[data-msx-oma-rest]').length, techs: document.querySelectorAll('[data-msx-oma-tech]').length, rest30: !!document.querySelector('[data-msx-oma-rest="30"].sel') }));
    check('詳細方針に 能力の順番・出る大会・休む目安・覚えたい技 が出る', dt.ord.length === 6 && dt.cups === 4 && dt.rests === 4 && dt.techs > 0, JSON.stringify(dt));
    check('簡易方針(攻め)を選ぶと、詳細の欄にその中身が入る', dt.ord[0] === 'pow' && dt.rest30, JSON.stringify(dt.ord));
    await shot(page, 'oma-02b-detail');
    await click('[data-msx-oma-rest="50"]'); await click('[data-msx-oma-cup="small"]'); await click('[data-msx-oma-tech]');
    await page.evaluate(() => { const b = document.querySelectorAll('[data-msx-oma-ord] button')[2]; if (b) b.click(); }); // 2番目(かしこさ)を上へ
    await page.waitForTimeout(250);
    const gt = await page.evaluate(() => (document.querySelector('[data-msx-oma-go]') || {}).innerText || '');
    check('詳細を変えると「詳細方針で」始める', /詳細方針でおまかせ育成/.test(gt), gt);
    await shot(page, 'oma-02c-detail-edit');
    const pt0 = await points();
    await click('[data-msx-oma-go]');
    await page.waitForSelector('[data-msx-oma-digest]', { timeout: 90000 }).catch(() => {});
    check('名場面のダイジェストが出る', !!(await page.$('[data-msx-oma-digest]')));
    await page.waitForTimeout(1500);
    await shot(page, 'oma-03-digest');
    let n = 0; let finalSeen = false;
    for (; n < 16; n++) {
      if (await page.$('[data-msx-oma-grade]')) { finalSeen = true; await page.waitForTimeout(400); await shot(page, 'oma-04-final'); }
      const t = await page.evaluate(() => (document.querySelector('[data-msx-oma-next]') || {}).innerText || '');
      if (!t) break;
      await click('[data-msx-oma-next]'); await page.waitForTimeout(250);
      if (/育成の結果へ/.test(t)) break;
    }
    check('最後に総合力と評価が出る', finalSeen);
    await page.waitForTimeout(800);
    const after = await page.evaluate(() => ({ digest: !!document.querySelector('[data-msx-oma-digest]'), view: (document.querySelector('.msx') || { getAttribute: () => null }).getAttribute('data-msx-view'), text: (document.querySelector('.msx') || {}).innerText || '' }));
    // いつもの育成の終わりと同じ流れ(ヒーローズファイナルのお話 → 引退の評価・能力ポイント・保存枠)へ進む
    check('「育成の結果へ」でいつもの育成の終わり(お話・引退)へ進む', !after.digest && after.view === 'play' && after.text.trim().length > 20, after.text.replace(/\s+/g, ' ').slice(0, 80));
    await shot(page, 'oma-05-retire');
    // ビートP(ミハリ #8623): 名場面を見終えたとき、大会などで稼いだ分が1回だけ財布へ入る
    await page.waitForTimeout(800);
    const pt1 = await points();
    const earned = await page.evaluate(() => { try { const r = JSON.parse(localStorage.getItem('mh_monsuc_run_v1')); return { e: Math.floor(Number(r.s.beatEarned) || 0), sent: r.beatSent }; } catch (e) { return null; } });
    check('入口はふつうの入口(HOME)', viaHome);
    check('名場面を見終えると、稼いだビートPが財布に入る', !!earned && earned.e > 0 && pt1 - pt0 === earned.e && earned.sent === earned.e, JSON.stringify({ pt0, pt1, earned }));
    // ③
    const sv = await page.evaluate(() => { const g = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }; return { oma: g('mh_monsuc_omakase_v1'), run: g('mh_monsuc_run_v1') }; });
    check('mh_monsuc_omakase_v1 の used が 1・結果を保存したので使った印(pending)は消えている', !!(sv.oma && sv.oma.used === 1 && /^\d{4}-\d{2}-\d{2}$/.test(sv.oma.day) && !sv.oma.pending), JSON.stringify({ day: sv.oma && sv.oma.day, used: sv.oma && sv.oma.used, pending: sv.oma && sv.oma.pending }));
    check('おまかせの記録に前の詳細方針が残る', !!(sv.oma && sv.oma.last && sv.oma.last.policy === 'custom' && sv.oma.last.plan && sv.oma.last.plan.rest === 50 && sv.oma.last.plan.order[0] === 'wise' && sv.oma.last.plan.cups.small === false && sv.oma.last.plan.techs.length === 1), JSON.stringify(sv.oma && sv.oma.last));
    check('途中の育成に omakase(詳細・見た印)と終わった育成', !!(sv.run && sv.run.omakase && sv.run.omakase.policy === 'custom' && sv.run.omakase.seen === true && sv.run.s && sv.run.s.over), JSON.stringify(sv.run && sv.run.omakase && { policy: sv.run.omakase.policy, seen: sv.run.omakase.seen, n: (sv.run.omakase.scenes || []).length, over: sv.run.s && sv.run.s.over }));
    // ④ 引退の画面から HOME(モンサクルーム)へ戻って、もう一度 6/6 へ
    await enter(); // 読み直して入り直す(保存から読む)
    await page.evaluate(() => { const b = document.querySelector('[data-msx-home-cont]'); if (b) b.click(); }); await page.waitForTimeout(1200); // 続き(引退の前)を開いても
    const pt2 = await points();
    check('読み直して続きを開いても、二重に払わない', pt2 === pt1, JSON.stringify({ pt1, pt2 }));
    await enter();
    await toStep6();
    await page.waitForTimeout(500);
    const b2 = await page.evaluate(() => { const b = document.querySelector('[data-msx-oma-open]'); return b ? { dis: b.disabled, t: b.innerText.replace(/\s+/g, ' ') } : null; });
    check('同じ日の2回目は「今日の分は使いました」で押せない', !!(b2 && b2.dis && /今日の分は使いました/.test(b2.t)), JSON.stringify(b2));
    await shot(page, 'oma-06-used');
  } catch (e) { check('最後まで進む', false, String(e && e.message || e).slice(0, 200)); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed} 件` : 'おまかせ育成の通し検査 OK');
  process.exit(failed ? 1 : 0);
})();

#!/usr/bin/env node
// モンサクの助手の絵を、プレイヤーが着せている着替えに合わせる(追跡表 r1204-009・r1204-003 追記2 (B)・追記6・β3 の切替の中)を実ブラウザで確かめる。2026-12-04 クラフト
//   ① どの服・どの表情でも、出す絵のファイルがあり、ふだんの服へ戻らない(服に無い表情は同じ服の近い表情・無ければ normal)
//   ② 着ている服(あつのサンタ服)で始めると、育成の記録 wear に服が残り、準備画面・育成中の絵がその服
//   ③ 家で着替えても、その育成が終わるまで服は変わらない ④ 服の記録が無い古い育成はふだんの服 ⑤ 着替えなしで始めた記録はふだん
// 使い方: node tools/success/monsuc-wear-browser-check.js(SHOT_DIR=<フォルダ> で止め絵)
'use strict';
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
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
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
  // β版の話と説明は見たことにする(この検査は助手の選び方だけを見る)
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  set('mh_monsuc_beta_v1', { v: 1, seen });
  window.__mhSupabaseStubbed = true;
};

const WEAR_SEED = () => {
  // 着替え: あつにサンタ服を着せている(持っている服と今着ている服・本体の保存キーへ書くのは検査の種だけ)
  if (!sessionStorage.getItem('__wearSeeded')) {
    localStorage.setItem('mh_assistant_costume_owned_v1', JSON.stringify(['atsu_santa_2026']));
    localStorage.setItem('mh_assistant_costume_worn_v1', JSON.stringify({ atsu: 'atsu_santa_2026' }));
    localStorage.setItem('mh_monsuc_dbg_kiki_v1', '1');
    sessionStorage.setItem('__wearSeeded', '1');
  }
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) }); };

(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
  const page = await ctx.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.addInitScript(SEED);
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
  const enter = async () => {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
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
    await page.waitForTimeout(400);
  };
  // 準備画面の助手の段(3つ目)まで進む
  const toAid = async () => {
    await clickText(/新しく育成を(?:始|はじ)める/); await page.waitForTimeout(300);
    await page.waitForSelector('[data-msx-scenario]', { timeout: 10000 }).catch(() => {});
    await click('[data-msx-scenario-next]');
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(250);
      if (await page.$('.v-faces')) return true;
      if (!(await click('.msx .v-ft button.go:not([disabled])'))) break;
    }
    return !!(await page.$('.v-faces'));
  };
  const backHome = async () => {
    for (let i = 0; i < 6 && !(await page.$('.msx[data-msx-view="home"]')); i++) {
      if (!(await click('.v-hd .bk')) && !(await click('.scn-hd .bk'))) break;
      await page.waitForTimeout(250);
    }
  };

  const runOf = () => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('mh_monsuc_run_v1')); } catch (e) { return null; } });
  // 画面に出ている助手(あつ)の絵の道筋
  const atsuImgs = () => page.evaluate(() => { const a = [...document.querySelectorAll('.msx img')].map((i) => i.getAttribute('src') || ''); [...document.querySelectorAll('.msx *')].forEach((el) => { const b = el.style && el.style.backgroundImage; if (b && b !== 'none') a.push(b); }); return a.filter((s) => /assistant\/.*atsu/.test(s)); });
  // 場面を送って、あつの絵が出るまで進める(生まれる場面・始まりの場面・説明)。
  //   育成の初めにふつうの出来事(大道芸人など・地の文と選択肢だけで助手の絵が出ない)が運で出ることがあるので、送るボタンが無いときは最初の選択肢を選んで先へ進む
  const advance = async () => {
    for (let i = 0; i < 200; i++) {
      if ((await atsuImgs()).length) return true;
      await page.mouse.click(195, 700).catch(() => {});
      await page.evaluate(() => { const bs = [...document.querySelectorAll('.msx button:not([disabled])')]; const pick = bs.find((b) => /^(?:とばす|次へ|つぎへ|OK|閉じる|決定|はい|育成を始める|進む|続ける|つづける|続きから)/.test(b.innerText.trim())); if (pick) { pick.click(); return; } const opt = document.querySelector('.msx .v-opts button.v-opt:not([disabled])'); if (opt) opt.click(); });
      await page.waitForTimeout(150);
    }
    console.log('  いまのボタン:', (await page.$$eval('.msx button', (a) => a.map((x) => x.innerText.trim().replace(/\s+/g, ' ').slice(0, 14)))).join(' | '));
    return false;
  };
  try {
    await page.addInitScript(WEAR_SEED);
    await enter();
    // ① 絵の表: どの服のどの表情でも、出す絵が実際にある(同じ服の近い表情へ寄せる・服は変えない)
    const table = await page.evaluate(() => {
      const out = [];
      const EX = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited', 'sleep'];
      (ASSISTANT_COSTUMES || []).filter((c) => c && c.imageDir && /^images\//.test(c.imageDir)).forEach((c) => {
        msxWearSet({ aid: c.assistantId, c: c.id });
        EX.forEach((ex) => {
          const face = msxFace(c.assistantId, ex); const body = msxBody(c.assistantId, ex);
          out.push({ id: c.id, dir: c.imageDir.split('/').pop(), ex, face, body });
        });
      });
      msxWearSet(null);
      return out;
    });
    const bad = []; const otherDir = [];
    table.forEach((r) => {
      [r.face, r.body].forEach((p) => {
        const file = path.join(ROOT, 'monster-hero', String(p || '').split('?')[0]);
        if (!p || !fs.existsSync(file)) bad.push(`${r.id}:${r.ex}:${p}`);
        if (p && !new RegExp(`(?:/|-)${r.dir}/|_${r.dir}(?:__|\\.)`).test(p)) otherDir.push(`${r.id}:${r.ex}:${p}`);
      });
    });
    check('どの服・どの表情でも、出す絵のファイルがある', table.length > 50 && bad.length === 0, `${table.length}件 ${bad.slice(0, 3).join(' / ')}`);
    check('どの服・どの表情でも、ふだんの服へ戻らない(同じ服の絵)', otherDir.length === 0, otherDir.slice(0, 3).join(' / '));
    const lack = await page.evaluate(() => { msxWearSet({ aid: 'sorashido', c: 'sorashido_hosei_v1' }); const r = { ex: msxWearDraw('sorashido', 'sleep', (e) => e), face: msxFace('sorashido', 'sleep'), excited: msxWearDraw('sorashido', 'excited', (e) => e) }; msxWearSet(null); return r; });
    check('補正服(ソラシド)に無い表情 sleep は、同じ服の normal で出す', lack.ex === 'normal' && /hosei\/face\/sorashido_normal/.test(lack.face) && lack.excited === 'excited', JSON.stringify(lack));
    // 止め絵: 表情が無い服(補正服のソラシド)。sleep を頼んだ顔・全身と、ふだんの服の sleep を並べる
    if (SHOT_DIR) {
      await page.evaluate(() => {
        const mk = (label, src) => `<figure style="margin:4px;text-align:center;color:#fff;font:12px sans-serif"><img src="${src}" style="height:150px;background:#334"><figcaption>${label}</figcaption></figure>`;
        msxWearSet({ aid: 'sorashido', c: 'sorashido_hosei_v1' });
        const a = mk('補正服 sleep→顔', msxFace('sorashido', 'sleep')) + mk('補正服 sleep→全身', msxBody('sorashido', 'sleep')) + mk('補正服 happy', msxBody('sorashido', 'happy'));
        msxWearSet(null);
        const d = document.createElement('div'); d.id = '__wearShot'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;flex-wrap:wrap;align-content:flex-start;padding:10px';
        d.innerHTML = '<div style="width:100%;color:#fff;font:bold 14px sans-serif">着ている服に無い表情(ソラシドの補正服に sleep が無い)→ 同じ服の normal</div>' + a; document.body.appendChild(d);
      });
      await page.waitForTimeout(1200); await shot(page, 'wear-01-lack-expression');
      await page.evaluate(() => { const d = document.getElementById('__wearShot'); if (d) d.remove(); });
    }
    // ② あつ(サンタ服を着ている)で始めると、記録に服が残り、絵がサンタ服
    check('準備画面: 助手の段まで進める', await toAid());
    await page.evaluate(() => { const b = [...document.querySelectorAll('.v-faces button')].find((x) => x.querySelector('img') && x.querySelector('img').alt === 'あつ'); if (b) b.click(); });
    await page.waitForTimeout(400);
    const cardImgs = await atsuImgs();
    check('準備画面: あつの札の絵がいま着ている服(サンタ)', cardImgs.length > 0 && cardImgs.every((s) => /santa/.test(s)), cardImgs.join(' '));
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(250); if (await clickText(/^🌱 育成を始める$/)) break; if (!(await click('.msx .v-ft button.go:not([disabled])'))) break; }
    let run = null; for (let i = 0; i < 60 && !(run && run.s); i++) { await page.waitForTimeout(250); run = await runOf(); }
    check('あつで始めた育成の記録に、始めたときの服が残る', !!run && run.s && run.s.aid === 'atsu' && run.wear && run.wear.aid === 'atsu' && run.wear.c === 'atsu_santa_2026', JSON.stringify(run && run.wear));
    // 場面を少し進める
    await advance();
    const playImgs = await atsuImgs();
    check('育成中: あつの絵がサンタ服', playImgs.length > 0 && playImgs.every((s) => /santa/.test(s)), playImgs.length ? playImgs.slice(0, 3).join(' ') : 'あつの絵が出る場面まで進めなかった');
    await shot(page, 'wear-02-start-santa');
    // ③ 家で着替えた(ふだんの服へ)ことにして読み直しても、この育成はサンタ服のまま
    await page.evaluate(() => localStorage.setItem('mh_assistant_costume_worn_v1', JSON.stringify({})));
    await enter();
    const live = await page.evaluate(() => (typeof ASSISTANT_COSTUME_WORN_NOW !== 'undefined' ? JSON.stringify(ASSISTANT_COSTUME_WORN_NOW) : '?'));
    check('家ではふだんの服に着替えている', live === '{}', live);
    await clickText(/続きから|つづきから|育成の続き|続ける/); await page.waitForTimeout(800);
    await advance();
    const after = await atsuImgs();
    check('育成中に着替えても、その育成の絵はサンタ服のまま', after.length > 0 && after.every((s) => /santa/.test(s)), after.length ? after.slice(0, 3).join(' ') : 'あつの絵が出る場面まで進めなかった');
    await shot(page, 'wear-03-changed-at-home');
    // ④ 服の記録が無い古い育成(切替は入)は、ふだんの服
    const old = await page.evaluate(() => { msxWearSet({ aid: 'atsu', c: '' }); const f = msxFace('atsu', 'happy'); const b = msxBody('atsu', 'happy'); msxWearSet(null); return [f, b]; });
    if (SHOT_DIR) {
      await page.evaluate(() => {
        const mk = (label, src) => `<figure style="margin:4px;text-align:center;color:#fff;font:12px sans-serif"><img src="${src}" style="height:150px;background:#334"><figcaption>${label}</figcaption></figure>`;
        msxWearSet({ aid: 'atsu', c: '' }); const a = mk('記録なし・着替えなし 顔', msxFace('atsu', 'happy')) + mk('記録なし・着替えなし 全身', msxBody('atsu', 'happy')); msxWearSet(null);
        const d = document.createElement('div'); d.id = '__wearShot'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111;display:flex;flex-wrap:wrap;align-content:flex-start;padding:10px';
        d.innerHTML = '<div style="width:100%;color:#fff;font:bold 14px sans-serif">着替えなし・服の記録が無い古い育成 → ふだんの服</div>' + a; document.body.appendChild(d);
      });
      await page.waitForTimeout(1200); await shot(page, 'wear-04-no-costume');
      await page.evaluate(() => { const d = document.getElementById('__wearShot'); if (d) d.remove(); });
    }
    check('服の記録が無い古い育成は、ふだんの服', old.every((s) => s && !/santa|halloween|hosei|winter|twintail|sekiyuou|card-master/.test(s)), old.join(' '));
    // ⑤ 着替えなし: 何も着ていないとき、始めた育成の記録はふだんの服('')
    await backHome();
    const noWear = await page.evaluate(() => msxWearAtStart('kiki'));
    check('着替えなしで始めると、記録の服はふだん(空)', noWear && noWear.aid === 'kiki' && noWear.c === '', JSON.stringify(noWear));
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-wear-browser-check: ${failed} 件` : 'OK monsuc-wear-browser-check: すべて');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

// 黒いサンタのレイドバトル(A)の「段階の伸び＋連携」(r1129 レイド 追記3)を、実際のブラウザで確かめる。
//   node tools/battle/raid-xmas-chain-browser-check.js      (止め絵: RAID_SHOT_DIR=<フォルダ> を付ける)
//   ① デバッグ画面の「黒いサンタの段階3で戦う」から始まり、連携の札が 0/15段・×1.30 で出る
//   ② オートで進めると段が動き、札の段と倍率がそろう
//   ③ 降参すると、与ダメージがデバッグのイベントid(raid_xmas_debug)で1回だけ届き、ほかの表へ書かない
//   ④ 実行時エラー・横のはみ出しが無い
const { passTitle } = require('../boot/pass-boot');
const http = require('http');
const path = require('path');
const fs = require('fs');

// イベントの「閉幕とお礼」は終了の時刻に自動で流れる。既読にしておかないと会話で止まる
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const root = path.resolve(__dirname, '..', '..');
const PORT = 8994;
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json',
  '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp',
  '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.ico':'image/x-icon' };

const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

const SHOT = process.env.RAID_SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

(async () => {
  let playwright;
  try { playwright = require('playwright'); }
  catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve();
  const errors = [];
  let browser;
  try {
    browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      localStorage.setItem('mh_breeder_name', JSON.stringify('検査ブリーダー'));
      localStorage.setItem('mh_breeder_icon', JSON.stringify('🐣'));
      localStorage.setItem('mh_onboarded', JSON.stringify(true));
      localStorage.setItem('mh_tutorial_seen_v1', JSON.stringify(true));
      localStorage.setItem('mh_battle_tutorial_seen_v1', JSON.stringify(true));
      localStorage.setItem('mh_battle_tutorial_guide_shown_v1', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_v1', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_pending_v1', JSON.stringify(false));
      localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo']));
      // B(マスモン)用。1体目は攻撃力を大きく伸ばした個体(初級ジャックのライフ70,000を短いターンで削りきれる)
      localStorage.setItem('mh_masu_mons', JSON.stringify([
        { id: 'rj-m1', baseId: 'Mocchi', name: '検査モッチー', bondXp: 300, createdAt: 1, statPoints: { hp: 0, atk: 400000, def: 0, guts: 0 } },
        { id: 'rj-m2', baseId: 'Suezo', name: '検査スエゾー', bondXp: 300, createdAt: 2, statPoints: { hp: 0, atk: 0, def: 0, guts: 0 } },
      ]));
      localStorage.setItem('mh_monster_roster', JSON.stringify(['masu:rj-m1', 'masu:rj-m2']));
    });
    await page.addInitScript(eventStorySeed());
    const posts = [];
    const otherWrites = [];
    let watching = false;   // 戦闘を始めてから結果が出るまでの間だけ数える(起動時のプロフィール同期などは別物)
    // 通信を差し替えたので、ゲーム側の「自動操作では書き込まない」止めを外す(26-supabase.jsx)
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await page.evaluate(() => { window.__mhSupabaseStubbed = true; }).catch(() => {});
    // 助手のおしゃべりの中継(Edge Function)も本物へ届けない。差し替えが無いと本物の中継が AI を呼ぶ(2026-10-27)
    await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.route('**/rest/v1/**', async (route) => {
      const req = route.request();
      const url = req.url();
      if (/raid_jack_/.test(url)) {
        if (req.method() === 'POST') { posts.push({ url, body: req.postData() }); await route.fulfill({ status: 201, body: '' }); return; }
        await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); return;
      }
      // ジャック戦から、ほかの表(rankings など)へ書き込みが出たら記録する
      // /rpc/ は読み出し(音ゲーのランキングなど)もPOSTで呼ぶので、表への書き込みだけを見る
      // bond_levels / friend_profiles / breeder_profiles は、マスモンがいると起動後に自動で同期される(戦闘を始めず20秒待つだけでも出ることを確かめた)ので除く
      if (watching && req.method() !== 'GET' && !/\/rest\/v1\/(rpc\/|bond_levels|friend_profiles|breeder_profiles|friend_playtime_devices)/.test(url)) otherWrites.push(`${req.method()} ${url}`);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /閉じる|あとで|OK/ }).first();
      if (!(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().click();
    await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
    await page.locator('[data-raid-jack-debug]').waitFor({ timeout: 20000 });
    await page.locator('[data-raid-fight-tier]').selectOption('3');
    watching = true;
    await page.locator('[data-raid-xmas-fight-start]').click();
    await page.locator('[data-battle-controls]').waitFor({ timeout: 30000 });
    await page.locator('[data-raid-xmas-chain]').waitFor({ timeout: 30000 });
    await page.waitForTimeout(1500);
    const chip0 = (await page.locator('[data-raid-xmas-chain]').first().innerText()).replace(/\s+/g, ' ');
    check('黒いサンタの段階3で、連携の札が 0/15段・与ダメ ×1.30 で出る', /0\/15段/.test(chip0) && /×1\.30/.test(chip0), chip0);
    const bossName = await page.evaluate(() => document.body.innerText.includes('黒いサンタ・罰'));
    check('敵は黒いサンタ・罰', bossName);
    const noOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
    check('縦持ち 390 幅で横にはみ出さない', noOverflow);
    if (SHOT) await page.screenshot({ path: path.join(SHOT, 'chain-0.png') });
    // オートで数ターン進めて、段が動くか(上がる・半分になるのどちらでも、札の数字と倍率がそろっている)を見る
    await page.locator('[data-battle-auto-button]').first().click().catch(() => {});
    let stage = 0, chipText = chip0;
    for (let i = 0; i < 90; i++) {
      await page.waitForTimeout(1000);
      if (await page.locator('[data-raid-jack-result]').isVisible().catch(() => false)) break;
      const s = Number(await page.locator('[data-raid-xmas-chain]').first().getAttribute('data-raid-xmas-chain').catch(() => '0')) || 0;
      if (s > stage) { stage = s; chipText = (await page.locator('[data-raid-xmas-chain]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
        if (SHOT && stage >= 2) await page.screenshot({ path: path.join(SHOT, `chain-up-${stage}.png`) }).catch(() => {}); }
      if (stage >= 4) break;
    }
    console.log(`INFO: オートで上がった段の最大 ${stage} / 札 ${chipText}`);
    if (stage > 0) {
      const m = chipText.match(/(\d+)\/15段.*×(\d+\.\d+)/);
      check('段と倍率がそろう(1.3 × (1 + 0.05 × 段))', !!m && Math.abs(Number(m[2]) - 1.3 * (1 + 0.05 * Number(m[1]))) < 0.006, chipText);
    }
    // 降参して、与ダメージがデバッグのイベントidで1回だけ届くこと
    await page.locator('[data-battle-auto-button]').first().click().catch(() => {});
    if (!(await page.locator('[data-raid-jack-result]').isVisible().catch(() => false))) {
      await page.locator('[data-battle-menu-button]').click();
      await page.locator('[data-battle-quit]').click();
      await page.getByText('あきらめますか？').waitFor({ timeout: 10000 });
      await page.getByRole('button', { name: /降参|あきらめる|リタイア/ }).filter({ hasText: /降参|あきらめる|リタイア/ }).last().click();
    }
    await page.locator('[data-raid-jack-result]').waitFor({ timeout: 30000 });
    await page.waitForTimeout(800);
    const hits = posts.filter((p) => /raid_jack_hits/.test(p.url)).map((p) => { try { return JSON.parse(p.body); } catch { return null; } }).filter(Boolean);
    check('与ダメージは raid_xmas_debug で battle として1回だけ届く', hits.length === 1 && hits[0].event_id === 'raid_xmas_debug' && hits[0].source === 'battle', JSON.stringify(hits).slice(0, 200));
    check('ほかの表へ書き込まない', otherWrites.filter((w) => !/raid_battle_logs/.test(w)).length === 0, otherWrites.join(', ').slice(0, 200));
    check('実行時エラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) {
    check('通しで最後まで動く', false, String(e && e.message || e).slice(0, 300));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\nNG ${failed} 件` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();

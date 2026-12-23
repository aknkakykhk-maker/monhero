// 魂格の結晶を使う画面(魂格特性)を、実際のブラウザで確かめる。
//
//   python3 tools/serve.py  は要らない(このツールが自前でポートを開く)
//   node tools/mode/species-challenge-browser-check.js
//
// 見るのは次のとおり。
//   ① デバッグ設定(DEBUG MENU) → ⚔️バトル → ⚔️バトルモード → 本番と同じBATTLE MODEカルーセルから入れる
//   ② 種族選択 → 難易度 → 勇者 → 供モン → 出撃確認 の各画面が出て、iPhone縦で横にはみ出さない
//   ③ 勇者と同じモンスターは供モンに出ない(同じbaseIdの重複拒否)
//   ④ 供モン0体でも出撃できる
//   ⑤ WAVE1のバトルまで到達して、どこでも実行時エラー(真っ白)にならない
//   ⑥ 種族チャレンジのランキング画面が開き、種族タブと難易度タブ(14)が並ぶ
//
// このサンドボックスは外部CDN(Tailwind)へ出られないため、Tailwindの読み込みだけ
// 打ち切って起動し、横スライドに必要な最小限のCSSだけ自前で足す。
// そのため「見た目そのもの」は確認できない。ここで分かるのは
// 「画面が出るか」「押せるか」「実行時エラーが出ないか」「横スクロール事故が無いか」まで。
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
        { id: 'rj-m1', baseId: 'Mocchi', name: '検査モッチー', bondXp: 300, createdAt: 1, soulRankStage: 1, soulPointMaxReachedLevel: 520, levelCap: 600, statPoints: { hp: 0, atk: 400000, def: 0, guts: 0 } },
        { id: 'rj-m2', baseId: 'Suezo', name: '検査スエゾー', bondXp: 300, createdAt: 2, statPoints: { hp: 0, atk: 0, def: 0, guts: 0 } },
      ]));
      localStorage.setItem('mh_owned_items', JSON.stringify({ soul_crystal: 12, soul_rank_respec_scroll: 2 }));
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
      if (watching && req.method() !== 'GET' && !/\/rest\/v1\/(rpc\/|bond_levels|friend_profiles|breeder_profiles)/.test(url)) otherWrites.push(`${req.method()} ${url}`);
      await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    const clickText = async (re) => { await page.getByText(re).first().dispatchEvent('click'); await page.waitForTimeout(400); };
    await page.getByRole('button', { name: 'M/B管理' }).first().dispatchEvent('click');
    await page.waitForTimeout(500);
    await clickText(/マスモン一覧/);
    await page.getByText('検査モッチー').first().waitFor({ timeout: 20000 });
    await page.getByText('検査モッチー').first().dispatchEvent('click');
    await page.locator('[data-soul-trait-entry]').first().waitFor({ timeout: 20000 });
    await page.locator('[data-soul-trait-entry]').first().dispatchEvent('click');
    await page.locator('[data-soul-trait-screen]').waitFor({ timeout: 20000 });
    const text = await page.locator('[data-soul-trait-screen]').innerText();
    check('魂格特性の画面に結晶の所持が出る(12個)', /魂格の結晶/.test(text) && /所持 12個/.test(text), text.replace(/\s+/g, ' ').slice(0, 200));
    const before = Number((await page.locator('[data-soul-trait-screen]').innerText()).match(/(?:総獲得|もらった)\s*(\d+)/)?.[1]);
    check('総獲得の魂格Pは導出分(520-500=20)', before === 20, String(before));
    await page.locator('[data-soul-crystal-open]').dispatchEvent('click');
    await page.locator('[data-soul-crystal-sheet]').waitFor({ timeout: 10000 });
    check('使う確認に 1個・10個・ぜんぶ の3つが出る', await page.locator('[data-soul-crystal-use-1]').count() === 1 && await page.locator('[data-soul-crystal-use-10]').count() === 1 && await page.locator('[data-soul-crystal-use-all]').count() === 1);
    await page.locator('[data-soul-crystal-use-10]').dispatchEvent('click');
    await page.waitForTimeout(800);
    const after = await page.locator('[data-soul-trait-screen]').innerText();
    check('10個使うと総獲得が30になり、所持が2個になる', /(?:総獲得|もらった)\s*30/.test(after.replace(/\n/g, ' ')) && /所持 2個/.test(after) && /使った分 \+10P/.test(after), after.replace(/\s+/g, ' ').slice(0, 220));
    const saved = await page.evaluate(() => ({ items: JSON.parse(localStorage.getItem('mh_owned_items') || '{}'), mons: JSON.parse(localStorage.getItem('mh_masu_mons') || '[]') }));
    check('保存: 結晶の所持が2・個体のボーナスが10', saved.items.soul_crystal === 2 && saved.mons.find((m) => m.id === 'rj-m1').soulBonusPoints === 10, JSON.stringify(saved.items) + ' ' + saved.mons.map((m) => m.soulBonusPoints));
    check('使っていない個体にはボーナス項目を書かない', !('soulBonusPoints' in saved.mons.find((m) => m.id === 'rj-m2')));
    // 魂格再編の書を使うと、結晶で足したぶん(10)が結晶として持ち物へ戻る(2026-10-21 社長「結晶で使った分は結晶にもどる仕様にしたい」)
    await page.locator('[data-soul-trait-respec-open]').dispatchEvent('click');
    await page.locator('[data-soul-trait-respec-sheet]').waitFor({ timeout: 10000 });
    const sheet = (await page.locator('[data-soul-trait-respec-sheet]').innerText()).replace(/\s+/g, ' ');
    check('再編の確認に「魂格の結晶 10個 が持ち物に戻ります」と、結晶2→12個・獲得済み30→20Pが出る', /魂格の結晶 10個 が持ち物に戻ります/.test(sheet) && /2 → 12個/.test(sheet) && /30 → 20P/.test(sheet), sheet.slice(0, 220));
    const SHOT = process.env.SOUL_SHOT_DIR || '';
    if (SHOT) {
      await page.screenshot({ path: `${SHOT}/respec-confirm-390.png` });
      await page.setViewportSize({ width: 320, height: 568 });
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SHOT}/respec-confirm-320.png` });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(300);
    }
    await page.locator('[data-soul-trait-respec-confirm]').dispatchEvent('click');
    await page.waitForTimeout(800);
    const saved2 = await page.evaluate(() => ({ items: JSON.parse(localStorage.getItem('mh_owned_items') || '{}'), mons: JSON.parse(localStorage.getItem('mh_masu_mons') || '[]') }));
    const m1 = saved2.mons.find((m) => m.id === 'rj-m1');
    check('保存: 結晶が2→12・書が2→1・この子のボーナス項目は消える', saved2.items.soul_crystal === 12 && saved2.items.soul_rank_respec_scroll === 1 && !('soulBonusPoints' in m1), JSON.stringify(saved2.items) + ' ' + m1.soulBonusPoints);
    const after2 = (await page.locator('[data-soul-trait-screen]').innerText()).replace(/\s+/g, ' ');
    check('画面: 総獲得が20に戻り、結晶の所持が12個', /(?:総獲得|もらった)\s*20/.test(after2) && /所持 12個/.test(after2), after2.slice(0, 220));
    check('二重に戻らない: 戻すものが無いので「全リセット」は押せない', await page.locator('[data-soul-trait-respec-open]').isDisabled());
    check('ほかの個体には触れない', !('soulBonusPoints' in saved2.mons.find((m) => m.id === 'rj-m2')) && JSON.stringify(saved2.mons.find((m) => m.id === 'rj-m2')) === JSON.stringify(saved.mons.find((m) => m.id === 'rj-m2')));
    check('実行時エラーが出ない', errors.length === 0, errors.join(' / '));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\nNG ${failed}件` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();

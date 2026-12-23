#!/usr/bin/env node
// MFバトルカード: パックの新しい売り場と、袋を切る画面(87-card-pack-stone.jsx。全画面の一新の印が入の端末だけ)を、実際のブラウザで確かめる
//   node tools/card/card-pack-stone-browser-check.js
//   ① 棚の8つを押すと台の袋が替わり、値段は CARD_PACKS のまま
//   ② 「買って開ける」を続けて何度押しても、買うのは1回だけ
//   ③ 袋を開ける: 続けて押しても1回だけ切れる / 途中で指を離すと元に戻る
//   ④ キラを何度押しても1回だけ出る・「全部めくる」を何度押しても、最後に全部めくれて結果が出る
//   ⑤ 結果は、渡した中身を1枚も増やさず減らさず出す / 「とばす」はどの場面でも結果へ行く
//   ⑥ 動きを減らす設定・短め でも最後まで行ける。飛ぶかけらが残らない
//   ⑦ 印が切の端末では、今までの画面のまま(公開の印が入った版では、配るファイルの印だけを切に書き換えて開き、同じ事を確かめる)。公開の印が入っていれば、下見の印の無い端末でも新しい画面
//   ⑧ 実行時エラーが無い
//   ⑨ 見せ場の溜めの途中で押すと、すぐめくれて1回で閉じる(2回目の押しは並びへ戻す)
//   ⑪ 音(持つ・切る・切れた・溜め・めくれた・結果)が決まりどおりに鳴って止まる
//   ⑩ スターターキットと戦術カードも、渡した中身を増やさず減らさず出す。戦術カードの2パック目は SR のほかが自動でめくれる
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
// 公開の印(全員に新しい見た目を出す)。入っている版でも⑦の「切の画面」を見られるように、切で開く時だけ、配るファイルの中の印を切に書き換える
const RELEASE_ON = /const HOME_REFRESH_PUBLIC_RELEASE = true/, RELEASED = RELEASE_ON.test(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'));
const N = (no, rarity = 'normal', slot = 'tech', point = 0) => ({ no, rarity, slot, fresh: point === 0, point });
const PACKS = [[N('001'), N('013'), N('F115'), N('025', 'normal', 'tech', 10), N('C-003S', 'kira', 'mon')], [N('002'), N('013'), N('C-001V', 'alt', 'mon')]];

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve(); const errors = []; const browser = await playwright.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const open = async ({ refresh = true, reduce = false, fx = null, closed = false } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: reduce ? 'reduce' : 'no-preference' });
      await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await ctx.addInitScript(([rf, f]) => { if (rf) localStorage.setItem('mh_home_refresh_preview_proto', '1'); if (f) localStorage.setItem('mh_card_pack_fx_v1', f); }, [refresh, fx]);
      let rewritten = 0;
      if (closed && RELEASED) await ctx.route(/\/monster-hero\/(game\/17-release|game-system\.compiled)[^/]*\.js/, async (r) => { const res = await r.fetch(); const body = await res.text(); if (RELEASE_ON.test(body)) rewritten += 1; await r.fulfill({ response: res, body: body.replace(RELEASE_ON, 'const HOME_REFRESH_PUBLIC_RELEASE = false') }); });
      const page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof CardPackOpen === 'function' && typeof ReactDOM !== 'undefined', null, { timeout: 90000 });
      if (closed && RELEASED && !rewritten) throw new Error('公開の印を切に書き換えられなかった(印の書き方か、配るファイルの名前が変わった)');
      const mount = (what, packs) => page.evaluate(([what, packs]) => {
        const old = document.getElementById('__pk'); if (old) old.remove(); const d = document.createElement('div'); d.id = '__pk';
        d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;background:#0f172a;color:#fff'; document.body.appendChild(d); const e = React.createElement;
        window.__buys = []; window.__done = 0;
        ReactDOM.createRoot(d).render(what === 'shop'
          ? e(CardShopPacks, { db: CARD_BATTLE_DATA, point: 5000, busy: false, collection: {}, onBuyPack: (...a) => { window.__buys.push(a); return new Promise((r) => setTimeout(r, 400)); } })
          : e(CardPackOpen, { db: CARD_BATTLE_DATA, result: { packId: 'p1', packs, dupPoint: 10, cost: 600, gacha: { add: 20, now: 230 } }, onDone: () => { window.__done += 1; } }));
      }, [what, packs]);
      return { page, mount, ctx, T: (s) => page.locator(`#__pk ${s}`) };
    };
    const names = (T) => T('[data-card-pack-result]').evaluateAll((els) => els.map((x) => x.getAttribute('data-card-pack-result') + (x.querySelector('.cps-count') ? x.querySelector('.cps-count').textContent : '')).sort().join(','));
    const want = ['001', '002', '013×2', '025', 'C-001V', 'C-003S', 'F115'].sort().join(',');
    const main = async () => {
      const { page, mount, T, ctx } = await open();
      await mount('shop'); await T('[data-card-shop-look="stone"]').waitFor();
      const seen = [];
      for (const id of ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8']) { await T(`[data-card-shop-pick="${id}"]`).click(); seen.push(await page.evaluate((id) => { const p = cardPackOf(id), t = (s) => document.querySelector(s).textContent; return !!document.querySelector(`#__pk [data-card-shop-pack="${id}"]`) && t(`[data-card-shop-buy="${id}-1"]`).includes(p.price.toLocaleString()) && t(`[data-card-shop-buy="${id}-5"]`).includes(p.bundle.price.toLocaleString()); }, id)); }
      check('① 棚の8つで台の袋と値段が替わる', seen.length === 8 && seen.every(Boolean), seen.join(','));
      await T('[data-card-shop-buy="p8-5"]').click();
      await page.locator('[data-card-pack-confirm-ok]').evaluate((b) => { b.click(); b.click(); b.click(); }); await page.waitForTimeout(100);
      const buys = await page.evaluate(() => window.__buys);
      check('② 続けて押しても、買うのは1回だけ', buys.length === 1 && buys[0][0] === 'p8' && buys[0][1] === 5, JSON.stringify(buys));
      await mount('open', PACKS); const bag = T('[data-card-pack-tear]'); await bag.waitFor(); await page.waitForTimeout(300);
      const q = await bag.boundingBox(); await page.mouse.move(q.x + 5, q.y + 20); await page.mouse.down(); await page.mouse.move(q.x + q.width * 0.35, q.y + 22, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(500);
      check('③ 途中で指を離すと、袋は元に戻る', await T('.cps-bag[data-cut="0"]').count() === 1 && await T('.cps-bag-body').evaluate((b) => b.style.clipPath) === 'none');
      await bag.evaluate((b) => { b.click(); b.click(); b.click(); }); await T('[data-card-pack-card="4"]').waitFor({ timeout: 6000 }); await page.waitForTimeout(700);
      await page.evaluate(() => { window.__spots = 0; new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.matches('[data-card-pack-spot]')) window.__spots += 1; }))).observe(document.getElementById('__pk'), { childList: true, subtree: true }); });
      await T('[data-card-pack-card="4"]').evaluate((b) => { b.click(); b.click(); b.click(); });
      await T('[data-card-pack-flip-all]').evaluate((b) => { b.click(); b.click(); });
      await T('[data-card-pack-next]').waitFor({ timeout: 9000 });
      check('④ キラを続けて押しても、見せ場は1回だけ。全部めくれる', await page.evaluate(() => window.__spots) === 1 && await T('[data-card-pack-flipped="1"]').count() === 5, `見せ場 ${await page.evaluate(() => window.__spots)}回`);
      await T('[data-card-pack-next]').click(); await T('[data-card-pack-tear]').evaluate((b) => b.click()); await T('[data-card-pack-flip-all]').waitFor(); await page.waitForTimeout(600); await T('[data-card-pack-flip-all]').click();
      await T('[data-card-pack-result-view]').waitFor({ timeout: 9000 }); check('⑤ 結果は、2パック分の中身と同じ', await names(T) === want, await names(T));
      check('⑥ 飛ぶかけらが残らない', await T('.cps-burst-front, .cps-burst-back').count() === 0);
      await T('[data-card-pack-done]').click(); check('⑤ 終わりのボタンは1回だけ戻る', await page.evaluate(() => window.__done) === 1); await ctx.close();
    };
    const skip = async () => {
      const { page, mount, T, ctx } = await open(); const at = [];
      for (const step of ['bag', 'cut', 'table', 'spot']) {
        await mount('open', PACKS); await T('[data-card-pack-tear]').waitFor();
        if (step !== 'bag') { await T('[data-card-pack-tear]').evaluate((b) => b.click()); await page.waitForTimeout(step === 'cut' ? 600 : 1900); }
        if (step === 'spot') { await T('[data-card-pack-card="4"]').evaluate((b) => b.click()); await page.waitForTimeout(500); }
        await T('[data-card-pack-skip]').evaluate((b) => b.click()); await T('[data-card-pack-result-view]').waitFor({ timeout: 3000 }); await page.waitForTimeout(step === 'spot' ? 3200 : 900);
        at.push(await names(T) === want && await T('[data-card-pack-spot]').count() === 0);
      }
      check('⑤ とばすは、袋・切る途中・並び・見せ場のどこからでも結果へ行く', at.every(Boolean), at.join(',')); await ctx.close();
    };
    const tap = async () => {
      const { page, mount, T, ctx } = await open(); await mount('open', [PACKS[1]]); await T('[data-card-pack-tear]').waitFor(); await T('[data-card-pack-tear]').evaluate((b) => b.click()); await T('[data-card-pack-card="2"]').waitFor(); await page.waitForTimeout(700);
      await T('[data-card-pack-card="2"]').evaluate((b) => b.click()); await page.waitForTimeout(700); await T('[data-card-pack-spot][data-stage="charge"]').evaluate((b) => b.click()); await page.waitForTimeout(150);
      const now = await T('[data-card-pack-spot]').getAttribute('data-stage'); await T('[data-card-pack-spot]').evaluate((b) => b.click()); await page.waitForTimeout(700);
      const closed = await T('[data-card-pack-spot]').count() === 0; await page.waitForTimeout(3000);
      check('⑨ 溜めの途中で押すとすぐめくれ、もう1度押すと閉じて、あとから出直さない', now === 'open' && closed && await T('[data-card-pack-spot]').count() === 0 && await T('[data-card-pack-card="2"]').getAttribute('data-card-pack-flipped') === '1', `${now}/${closed}`); await ctx.close();
    };
    const sounds = async () => {
      const { page, mount, T, ctx } = await open();
      await page.evaluate(() => { window.__log = []; Audio_.fgPlaySeFile = (src, o) => { const n = src.replace(/^.*se-pk-|\.mp3$/g, ''); window.__log.push(n); return Promise.resolve({ stop: () => window.__log.push(`${n}×`) }); }; });
      await mount('open', [PACKS[1]]); const bag = T('[data-card-pack-tear]'); await bag.waitFor(); await page.waitForTimeout(300); const q = await bag.boundingBox();
      await page.mouse.move(q.x + 5, q.y + 20); await page.mouse.down(); await page.waitForTimeout(2100); await page.mouse.move(q.x + q.width * 0.5, q.y + 22, { steps: 6 }); await page.mouse.move(q.x + q.width * 0.97, q.y + 22, { steps: 6 }); await page.mouse.up();
      await T('[data-card-pack-card="2"]').waitFor(); await page.waitForTimeout(700); await T('[data-card-pack-card="0"]').click(); await page.waitForTimeout(300);
      await T('[data-card-pack-card="2"]').evaluate((b) => b.click()); await page.waitForTimeout(700); await T('[data-card-pack-spot]').evaluate((b) => b.click()); await page.waitForTimeout(200); await T('[data-card-pack-skip]').evaluate((b) => b.click()); await page.waitForTimeout(300);
      const log = (await page.evaluate(() => window.__log)).join(' ');
      check('⑪ 音: 持つ間はくり返し、切り始めで止まる。溜めはめくれた時に止まり、とばすと残りの音も止まる', /^rustle hold (hold×? ?)+cut (hold× )?cut× open shine (open× |shine× )*deal flip alt-charge alt-charge× alt-open /.test(log.replace('hold× cut', 'hold× cut')) && / alt-open× .*result$/.test(log), log); await ctx.close();
    };
    const kinds = async () => {
      const { page, T, ctx } = await open();
      const put = (kind) => page.evaluate((kind) => { const old = document.getElementById('__pk'); if (old) old.remove(); const d = document.createElement('div'); d.id = '__pk'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;background:#0f172a;color:#fff'; document.body.appendChild(d);
        let el, want; if (kind === 'kit') { const k = CARD_BATTLE_DATA.starters.powerful; el = React.createElement(CardPackOpen, { db: CARD_BATTLE_DATA, result: { ...cardStarterOpenResult(CARD_BATTLE_DATA, 'powerful', {}, true), deckAdded: true }, onDone() {} }); want = [...k.monsters, ...k.cards]; }
        else { const n = CARD_TACTIC_CARDS.filter((c) => c.r === 'N').slice(0, 3), sr = CARD_TACTIC_CARDS.find((c) => c.r === 'SR'); const p = [...n, sr].map((c) => ({ id: c.id, r: c.r, dup: false })); el = React.createElement(CardTacticPackOpen, { packs: [p, p.map((c) => ({ ...c, dup: true }))], onDone() {} }); want = [...p, ...p].map((c) => c.id); }
        ReactDOM.createRoot(d).render(el); const m = {}; want.forEach((x) => { m[x] = (m[x] || 0) + 1; }); return Object.keys(m).map((x) => x + (m[x] > 1 ? `×${m[x]}` : '')).sort().join(','); }, kind);
      const kitWant = await put('kit'); await T('[data-card-pack-tear]').waitFor(); await T('[data-card-pack-tear]').evaluate((b) => b.click()); await T('[data-card-pack-flip-all]').waitFor(); await T('[data-card-pack-skip]').evaluate((b) => b.click()); await T('[data-card-pack-result-view]').waitFor(); const kitGot = await names(T);
      const tacWant = await put('tactic'); await T('[data-card-pack-tear]').waitFor(); await T('[data-card-pack-tear]').evaluate((b) => b.click()); await T('[data-card-pack-flip-all]').waitFor(); await T('[data-card-pack-flip-all]').click(); await T('[data-card-pack-next]').waitFor({ timeout: 12000 }); await T('[data-card-pack-next]').click(); await T('[data-card-pack-tear]').evaluate((b) => b.click()); await T('[data-card-pack-card="3"]').waitFor(); await page.waitForTimeout(1600);
      const autoN = await T('[data-card-pack-flipped="1"]').count(); await T('[data-card-pack-skip]').evaluate((b) => b.click()); await T('[data-card-pack-result-view]').waitFor(); const tacGot = await names(T);
      check('⑩ スターターキットの中身が、結果とぴったり同じ', kitGot === kitWant && kitGot.length > 20, kitGot.slice(0, 60)); check('⑩ 戦術カードの中身が、結果とぴったり同じ・2パック目は SR だけ残る', tacGot === tacWant && autoN === 3, `${tacGot} / 自動 ${autoN}枚`); await ctx.close();
    };
    const calm = async (opt, label) => {
      const { page, mount, T, ctx } = await open(opt); await mount('open', PACKS); const t0 = Date.now();
      for (let i = 0; i < 2; i++) { await T('[data-card-pack-tear]').waitFor(); await T('[data-card-pack-tear]').evaluate((b) => b.click()); await T('[data-card-pack-flip-all]').waitFor({ timeout: 5000 }); await T('[data-card-pack-flip-all]').click(); if (!i) { await T('[data-card-pack-next]').waitFor({ timeout: 9000 }); await T('[data-card-pack-next]').click(); } }
      await T('[data-card-pack-result-view]').waitFor({ timeout: 9000 }); check(`⑥ ${label}でも最後まで行ける`, await names(T) === want, `${((Date.now() - t0) / 1000).toFixed(1)}秒`); await page.waitForTimeout(50); await ctx.close();
    };
    const off = async () => { const { mount, T, ctx } = await open({ refresh: false, closed: true }); await mount('open', PACKS); await T('[data-card-pack-tear]').waitFor(); const a = await T('[data-card-pack-look="stone"]').count(); await mount('shop'); await T('[data-card-shop-buy="p8-1"]').waitFor(); check('⑦ 印が切の端末は、今までの画面のまま', a === 0 && await T('[data-card-shop-look="stone"]').count() === 0); await ctx.close();
      if (RELEASED) { const v = await open({ refresh: false }); await v.mount('shop'); await v.T('[data-card-shop-look="stone"]').waitFor({ timeout: 9000 }).catch(() => {}); check('⑦ 公開の印が入っていれば、下見の印の無い端末でも新しい画面', await v.T('[data-card-shop-look="stone"]').count() === 1); await v.ctx.close(); } };
    await Promise.all([main(), tap(), kinds(), sounds()]); await Promise.all([skip(), calm({ reduce: true }, '動きを減らす設定'), calm({ fx: 'OFF' }, '短め'), off()]);
    check('⑧ 実行時エラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) { check('途中で止まらない', false, String(e.message || e).slice(0, 500)); } finally { await browser.close(); server.close(); }
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();

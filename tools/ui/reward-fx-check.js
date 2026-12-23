#!/usr/bin/env node
// もらう・達成した・買った瞬間の演出(44-reward-fx.jsx)の見張り。2026-12-22 オイワイくん
//   印(homeRefreshOn)を入れたまっさらなブラウザで、本物のボタンを押して確かめる:
//   ・「全て受け取る」を続けて2回押しても、ダイヤは1回ぶんだけ / 石の札が出て、ひとりでに消える / 受け取り済みで見返せる
//   ・演出の途中で開き直しても、もらった物は入っていて、もう1度は受け取れない
//   ・音は場面ごとに1本。「特別」は、早くとばすと音も割れた所へ飛び、遅くとばすとそのまま、閉じると小さくして止まる
//   ・買った時に札が出て、買う窓は閉じる。円盤石は「特別」が下のタブより上に出て、閉じられる
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SRC = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/44-reward-fx.jsx'), 'utf8');
const errors = [];
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : ` (${detail})`}`); if (!ok) errors.push(name); };
check('見た目だけ(保存・画面の切り替え・通信の言葉が無い)', !/storeSet|storeGet|localStorage|sessionStorage|setGameState|supabase|fetch\(/.test(SRC));
check('動きを減らす設定で最後の形だけを出す', /rewardFxStill\(\) \? ' done'/.test(SRC) && /useState\(still\)/.test(SRC));
const SE_FILES = [...SRC.matchAll(/'(audio\/se-(?:rw|lf)-[a-z]+\.mp3)'/g)].map((m) => m[1]);
check('音7種類のファイルがそろっている', SE_FILES.length === 7 && SE_FILES.every((f) => fs.existsSync(path.join(ROOT, 'monster-hero', f))), SE_FILES.join(' '));
let playwright; try { playwright = require('playwright'); } catch { try { playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(errors.length ? 1 : 0); } }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES } = require('../browser/visual-scenes');
const serveRev = require('../browser/serve-rev');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
(async () => {
  const rev = serveRev.make(ROOT); // SHOT_REV=<コミット> … その版で確かめる(ほかの枝と合わせた版など)。無ければ手元の版
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (f.startsWith(ROOT + path.sep) && serveRev.serve(rev, ROOT, f, r, MIME[path.extname(f)])) return;
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port, out = path.join(ROOT, 'tools/out/reward-fx-check'); fs.mkdirSync(out, { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => 0.37, persona: 'reward-fx-check', report });
  const errs = []; s.page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await s.page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (e) { /* 入らなければ下の確かめで落ちる */ } });
  const go = (id) => SCENES.find((x) => x.id === id).go(s);
  const saved = () => s.page.evaluate(() => { const v = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }; const g = v('mh_gifts') || []; return { gold: Number(v('mh_gold')) || 0, left: g.filter((x) => !x.claimedAt).length, done: g.filter((x) => x.claimedAt).length, discs: (v('mh_unlocked_monsters') || []).length }; });
  const card = () => s.page.locator('[data-reward-fx="small"]').count();
  // 音の口を控えに替えて、どの音を・何秒目から・いつ止めたかを見る(このブラウザでは音の部品を読まないため)
  const listen = () => s.page.evaluate(() => { window.__se = []; Audio_.fgPlaySeFile = (src, o) => { const e = { name: src.replace(/^.*se-(rw-)?|\.mp3$/g, ''), at: o && o.at ? Math.round(o.at() * 1000) : 0, stop: null, t: performance.now() }; window.__se.push(e); return Promise.resolve({ stop: (sec) => { if (e.stop === null) e.stop = sec; } }); }; });
  const heard = async () => { const list = await s.page.evaluate(() => window.__se.splice(0)); return list; };
  const names = (list) => list.map((x) => x.name).join(',');
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    await go('gift'); await s.wait(800); await listen();
    const before = await saved();
    const want = await s.page.evaluate(() => (JSON.parse(localStorage.getItem('mh_gifts')) || []).filter((g) => !g.claimedAt).flatMap((g) => g.rewards).filter((r) => r.type === 'diamond').reduce((n, r) => n + r.amount, 0));
    await s.page.evaluate(() => { const b = document.querySelector('[data-gift-claim-all]'); b.click(); b.click(); });
    await s.page.waitForSelector('[data-reward-fx="small"]', { timeout: 5000 }).catch(() => {});
    check('受け取ると石の札が出る(閉じるまで進めない窓は出ない)', await card() === 1 && await s.page.locator('[data-reward-receipt]').count() === 0);
    { const h = names(await heard()); check('受け取った音が1本だけ鳴る', h === 'gift', h); }
    const got = await saved();
    check('続けて2回押しても、ダイヤは1回ぶんだけ', want > 0 && got.gold - before.gold === want, `増えた ${got.gold - before.gold} / 正しくは ${want}`);
    check('札が出ている間も、下のボタンを押せる', await s.page.evaluate(() => { const t = [...document.querySelectorAll('[role="tab"]')].pop().getBoundingClientRect(); const e = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2); return !!e && !!e.closest('[role="tab"]'); }));
    await s.page.reload(); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const again = await saved();
    check('演出の途中で開き直しても、もらった物は1回ぶん入っている', again.gold === got.gold && again.left === 0 && again.done >= before.left, JSON.stringify(again));
    await go('gift'); await s.wait(600);
    check('もう1度は受け取れない', await s.page.locator('[data-gift-claim-all]').isDisabled());
    await s.page.evaluate(() => [...document.querySelectorAll('[role="tab"]')].pop().click()); await s.wait(400);
    // もらった物の名前と数(石の札に出した物と同じ文)が、「受取済み」のタブに全部出ているか。行の作り(クラス)には頼らない
    const missing = await s.page.evaluate(() => { const text = document.querySelector('[data-mh-screen]').textContent.replace(/[\s,]/g, '');
      return (JSON.parse(localStorage.getItem('mh_gifts')) || []).filter((g) => g.claimedAt).flatMap((g) => g.rewards.map((r) => giftRewardText(r))).filter((t) => { const [, name, amount] = /^(.*?)(?: ×([\d,]+))?$/.exec(t); const clean = (v) => v.replace(/^[^\p{L}\p{N}「]+/u, '').replace(/[\s,]/g, ''); return !text.includes(clean(name)) || (amount && !text.includes(`×${clean(amount)}`)); }); });
    const done = (await saved()).done;
    check('受け取った物を「受取済み」で見返せる(名前と数)', done >= before.left && missing.length === 0, `受取済み ${done}件・出ていない物 ${missing.slice(0, 4).join(' / ')}`);
    await s.backHome(); await listen();
    const buy = async (scene, tab) => { await go(scene); await s.wait(700); await s.page.evaluate((t) => { const b = [...document.querySelectorAll('[role="tab"]')].find((x) => x.textContent.trim() === t); if (b) b.click(); }, tab); await s.wait(500); /* 前に開いたタブが覚えられているので選び直す */ const price = await s.page.evaluate(() => { const b = [...document.querySelectorAll('.mh-market-buybtn')].find((x) => !x.disabled && x.getClientRects().length); b.click(); return Number(b.textContent.replace(/[^0-9]/g, '')); }); await s.wait(500); await s.page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] .mh-button-primary')].pop(); b.click(); b.click(); }); return price; };
    await buy('market-diamond-item', 'アイテム'); await s.wait(700);
    check('買うと石の札が出て、買う窓は閉じている', await card() === 1 && await s.page.locator('[role="dialog"] .mh-button-primary').count() === 0);
    { const h = names(await heard()); check('買った音が1本だけ鳴る', h === 'buy', h); }
    await s.page.waitForSelector('[data-reward-fx="small"]', { state: 'detached', timeout: 6000 }).catch(() => {});
    check('札はひとりでに消える', await card() === 0);
    await s.backHome();
    const d0 = await saved(); const price = await buy('market-diamond', '円盤石');
    await s.page.waitForSelector('[data-disc-rebirth]', { timeout: 5000 }).catch(() => {});
    // 祭壇の演出(43-rite-fx.jsx・神殿の再生と同じ)が入っていればそれ、まだなら円盤石が割れる「特別」。どちらも押せば最後の形になる
    const RITE = '[data-mh-rite="disc"],[data-reward-fx="special"]', CLOSE = '[data-mh-rite="disc"] button,[data-reward-fx-close]';
    await s.wait(700); await s.page.evaluate((q) => { const el = document.querySelector(q); if (el) el.click(); }, RITE);
    await s.wait(700);
    const d1 = await saved();
    check('円盤石は1つだけ買えて、「特別」が出る', price > 0 && d0.gold - d1.gold === price && d1.discs === (d0.discs || 8) + 1 && await s.page.locator(RITE).count() === 1, `値段 ${price} / 減った ${d0.gold - d1.gold} / 円盤石 ${d0.discs}→${d1.discs}`);
    check('「特別」は下のタブより上に出る', await s.page.evaluate((q) => !!document.elementFromPoint(innerWidth / 2, innerHeight - 6).closest(q), RITE));
    await s.page.locator(CLOSE).last().click({ timeout: 8000 }); await s.wait(500);
    check('「特別」を閉じられる', await s.page.locator(RITE).count() === 0);
    // Lvアップの音: 助手ライフの中で上がった仲良し度・友情だけ lf-bond。どれも1本だけ
    await s.backHome(); await listen();
    const levelSe = async (inLife, call) => {
      await s.page.evaluate(([life, c]) => { const st = ASSISTANT_LIFE_STORE.state; const was = st.open; st.open = life; try { if (c === 'bond') growthFxAssistantBond('mua', 1, 400); else growthFxBreederLevel(17, 18, '確かめ'); } finally { st.open = was; } }, [inLife, call]);
      await s.page.waitForSelector('[data-reward-fx="happy"]', { timeout: 8000 }); await s.wait(400);
      await s.page.locator('[data-reward-fx="happy"]').click(); await s.page.waitForSelector('[data-reward-fx="happy"]', { state: 'detached', timeout: 5000 });
      return names(await heard());
    };
    const lv = [await levelSe(false, 'bond'), await levelSe(true, 'bond'), await levelSe(true, 'breeder')];
    check('仲良し度Lvの音は、助手ライフの中なら lf-bond・外なら happy の1本だけ(ブリーダーLvはいつも happy)', lv.join('/') === 'happy/lf-bond/happy', lv.join('/'));
    // 「特別」をその場に出して、とばす時刻を変えながら音を見る
    await heard();
    const special = async (skipAt) => {
      await s.page.evaluate(() => { const el = document.createElement('div'); document.body.appendChild(el); const root = ReactDOM.createRoot(el); window.__sp = () => { root.unmount(); el.remove(); };
        root.render(React.createElement(RewardFxSpecial, { small: '確かめ', big: '初クリア', art: null, onClose: () => setTimeout(window.__sp, 0) })); });
      // 押す時刻は、音が鳴り始めてからの時間をページの中で数える(外から待つと、混んだ台では割れた後になる)
      const at = await s.page.evaluate((ms) => new Promise((done) => { const tick = () => { const el = document.querySelector('[data-reward-fx="special"]'), e = window.__se[0]; if (!el || !e || performance.now() - e.t < ms) { setTimeout(tick, 10); return; } const t = performance.now() - e.t; el.click(); el.click(); done(Math.round(t)); }; tick(); }), skipAt);
      await s.wait(200);
      const skipped = JSON.parse(JSON.stringify(await s.page.evaluate(() => window.__se)));
      await s.page.locator('[data-reward-fx-close]').click(); await s.page.waitForSelector('[data-reward-fx="special"]', { state: 'detached', timeout: 5000 });
      return { at, skipped, closed: await heard() };
    };
    let early = await special(200); for (let i = 0; i < 5 && early.at >= 1300; i += 1) early = await special(200); // 台が止まって割れる前に押せなかった回だけ、やり直す
    check('割れる前にとばせた(確かめの前提)', early.at < 1300, `${early.at}ミリ秒`);
    const late = await special(1700);
    check('「特別」を早くとばすと、鳴っていた音は止まり、割れた所(1360ミリ秒)から1本だけ鳴る', names(early.skipped) === 'special,special' && early.skipped[0].stop === 0.05 && early.skipped[1].at >= 1360 && early.skipped[1].at < 1500 && early.skipped[1].stop === null, JSON.stringify(early.skipped));
    check('割れた後にとばしたら、音はそのまま続く', names(late.skipped) === 'special' && late.skipped[0].stop === null, JSON.stringify(late.skipped));
    check('「特別」を閉じると、0.2秒で小さくして止まる', [early, late].every((x) => x.closed[x.closed.length - 1].stop === 0.2), JSON.stringify([early.closed, late.closed]));
    // バトルの合間の結果: 円盤石が題・名前・札にかぶらず、全部が画面に入っている(2026-12-22 総点検: アシストカードの結果で、題と名前が円盤石に隠れていた)
    for (const [w, h] of [[390, 844], [320, 640], [844, 390]]) {
      await s.page.setViewportSize({ width: w, height: h }); await s.wait(300);
      const bad = await s.page.evaluate(async () => {
        const out = [], m = ALL_PLAYER_MONSTERS.Mocchi, a = ALL_PLAYER_MONSTERS.Suezo, t = TEACHING_CARDS[0];
        const rows = [['hp', 'ライフ'], ['atk', 'ちから'], ['def', '丈夫さ'], ['guts', 'ガッツ']].map(([key, label]) => ({ key, label, before: 720, after: 1864 }));
        for (const [name, C, effect] of [
          ['アシストカード', TeachingResultFx, { id: t.id, name: BREEDER_EVO_NAMES[t.id][1], icon: t.icon, fromLevel: 0, toLevel: 1, maxLevel: 2, desc: 'バトル中、味方全員のちからが20%上がり、WAVEが進むたびにさらに2%ずつ上がる', ms: 1900 }],
          ['仲間の合流', AllyJoinFx, { wave: 3, ms: 2600, name: a.name, imgUrl: a.imgUrl, baseId: 'Suezo', rows, apt: '零A 近B 中C 遠A' }],
          ['成長', TrainingResultFx, { wave: 3, ms: 2800, entries: [{ key: 'a', name: m.name, imgUrl: m.imgUrl, baseId: 'Mocchi', rows }] }],
          ['固有技', SkillResultFx, { ms: 2200, changes: [{ key: 'a', monName: m.name, skillName: 'モッチ砲', iconUrl: m.iconUrl, from: 2, to: 4, powerBefore: 120, powerAfter: 156, gutsBefore: 44, gutsAfter: 44 }] }]]) {
          const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:95000'; document.body.appendChild(el);
          const root = ReactDOM.createRoot(el); root.render(React.createElement(C, { effect })); await new Promise((r) => setTimeout(r, 1700));
          const box = (x) => x.getBoundingClientRect(), disc = el.querySelector('.mh-ph-rune'), d = disc && box(disc);
          for (const x of el.querySelectorAll('.mh-ph-plate,.mh-ph-title,.mh-train-sub,.mh-ph-panel')) { const r = box(x);
            if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || x.scrollHeight > x.clientHeight + 6) out.push(`${name}: 「${x.textContent.slice(0, 10)}」が入りきらない`);
            if (d && r.left < d.right && r.right > d.left && r.top < d.bottom - 1 && r.bottom > d.top + 1) out.push(`${name}: 円盤石が「${x.textContent.slice(0, 10)}」にかぶる`); }
          root.unmount(); el.remove();
        }
        return out;
      });
      check(`バトルの合間の結果で、円盤石が字にかぶらず、全部入っている(${w}×${h})`, bad.length === 0, bad.join(' / '));
    }
    check('JavaScript のエラーが出ない', errs.length === 0, errs.join(' / '));
  } finally { await s.close(); server.close(); }
  console.log(errors.length ? `NG ${errors.length} 件` : 'すべてOK');
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

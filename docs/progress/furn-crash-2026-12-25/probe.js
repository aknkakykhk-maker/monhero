// 助手ライフの家具(段階B・2026-11-08 社長 GIFT-PLAN.md)を、実際に開いて確かめる。公開の印 assistantLifeFurniture はページの中でだけ立てる
//   node tools/assistant/assistant-life-furn-browser-check.js           検査
//   node tools/assistant/assistant-life-furn-browser-check.js --shots   止め絵も撮る(docs/progress/assistant-peer/gifts/stageB/)
//   LIFE_BASE=https://aknkakykhk-maker.github.io/monhero/ で本番の版を見る(公開後の確かめ)
//   ① 印が偽なら、部屋の「🪑 部屋の家具」も交換所の「家具」タブも出ない
//   ② 印が真: 部屋のシートに「🪑 部屋の家具」→ 家具のシートが画面に収まる(縦 390×844・375×667・横 844×390)
//   ③ 贈ると: 持ち物が1つ減る・部屋の保存(mh_assistant_life_room_v1)に置く・ひとことが流れる・お知らせの帯に量
//   ④ 部屋の絵: 置いた家具が部屋の中に出て、名札・顔・もとからある家具に重ならない(吹き出しは家具より前)。重なりの前後は顔・扉・灯りを消した膜より後ろ(z-index 2)
//   ⑤ 押し入れ・入れかえ・しまうのボタン/同じ家具は二度と贈れない(贈れる一覧から消える)
//   ⑥ 交換所: 「家具」タブに12種類、「アイテム」タブには家具が並ばない
//   ⑦ ページのエラーが出ない
//   ⑧ 8人の部屋に3つずつ置いても、家具が吹き出し・名札・Lv・顔・もとの家具に隠れない(重なるときは測って空いた所へずらす。出かけた札の後ろはよい)
// ★2026-11-11 模様替え(公開の印 assistantLifeRoomEdit)が出てからは、自分の家は「好きな所にいくつでも」になった(確かめは assistant-life-roomedit-browser-check.js)。
//   ここは「天井・壁・床に1つずつ」の置き方(フレンドの家の控えを描く道・印がオフのとき)を、印をオフにして確かめる
const { eachPage } = require('/home/user/monhero/tools/browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http = require('http'), path = require('path'), fs = require('fs');
const root = '/home/user/monhero', PORT = +process.env.P;
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve("/home/user/monhero/tools/assistant", '..', 'boot/quiet-boot-seed'));
const { MIME, STORY_IDS, seed, toHome, waitFaces, finishTalk } = require(path.resolve("/home/user/monhero/tools/assistant", 'life-browser-shared'));
const SHOTS = process.argv.includes('--shots');
const shotDir = path.join(root, 'docs/progress/assistant-peer/gifts/stageB');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

(async () => {
  let chromium;
  try { ({ chromium } = require('/home/user/monhero/tools/node_modules/playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  if (SHOTS) fs.mkdirSync(shotDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const open = async (w, h, furn) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: SHOTS ? 2 : 1 });
    page.on('pageerror', e => errors.push(`${w}x${h}: ${e}`));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
    await page.addInitScript(seed, { storyIds: STORY_IDS, life: true, intro: false, bondAll: null });
    await page.addInitScript((on) => {
      const t = setInterval(() => { try { if (typeof RELEASE_FLAGS !== 'undefined') { RELEASE_FLAGS.assistantLifeFurniture = !!on; RELEASE_FLAGS.assistantLifeRoomEdit = false; clearInterval(t); } } catch {} }, 2);
      if (localStorage.getItem('mh_check_furn') === null) { localStorage.setItem('mh_check_furn', '1'); const o = JSON.parse(localStorage.getItem('mh_owned_items') || '{}');
        Object.assign(o, { furn_sofa: 1, furn_trophy: 1, furn_lantern: 1, furn_record: 1, furn_heartmirror: 1, furn_bear: 2 }); localStorage.setItem('mh_owned_items', JSON.stringify(o)); }
    }, furn);
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`${process.env.LIFE_BASE ? process.env.LIFE_BASE.replace(/\/?$/, '/') : `http://localhost:${PORT}/`}monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page);
    return page;
  };
  // HOME の助手どうしのおしゃべりの帯(タップで次へ・2026-11-08 社長)が出ていると押せないので、帯の「閉じる」を押してから押す
  const openHouse = async (page) => { for (let i = 0; i < 5; i++) { const pc = page.locator('[data-assistant-peer-close]'); if (await pc.count()) await pc.first().click({ timeout: 2000 }).catch(() => {}); try { await page.locator('[data-home-assistant-life]').click({ timeout: 4000 }); break; } catch (e) { if (i === 4) throw e; await page.waitForTimeout(800); } } await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 6000 }).catch(() => {}); await page.waitForTimeout(400); };
  const openRoomFurn = async (page, id) => { await page.locator(`[data-assistant-life-room="${id}"]`).click(); await page.waitForTimeout(250); await page.locator('[data-assistant-life-room-act="furn"]').click(); await page.waitForTimeout(300); };
  const inView = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) return false; const r = el.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1; }, sel);
  // 仲良し度の段が上がったときの画面(ほかの場面と同じ演出・2026-11-08)は押して閉じる
  const closeFx = async (page) => { for (let i = 0; i < 6 && await page.locator('[data-growth-fx-sheet]').count(); i++) { await page.locator('[data-growth-fx-sheet]').first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(400); } };
  const give = async (page, id, key) => { await openRoomFurn(page, id); await page.locator(`[data-assistant-life-furn-give="${key}"]`).click(); await page.waitForTimeout(700); await finishTalk(page); await page.waitForTimeout(600); await closeFx(page); await page.locator('[data-assistant-life-scene-back]').click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(300); };
  // 部屋の家具が、名札・顔・吹き出しに重ならず、部屋の中にあり、後ろ側(z-index 2 以下)にあるか
  const furnProblems = (page, id) => page.evaluate((rid) => {
    const ng = []; const room = document.querySelector(`[data-assistant-life-room="${rid}"]`); if (!room) return ['部屋が無い'];
    const rr = room.getBoundingClientRect();
    const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    for (const f of room.querySelectorAll('[data-assistant-life-room-furn]')) {
      const glyph = f.lastElementChild || f; const r = glyph.getBoundingClientRect();
      if (r.left < rr.left - 1 || r.right > rr.right + 1 || r.top < rr.top - 1 || r.bottom > rr.bottom + 1) ng.push(`部屋からはみ出す ${f.dataset.assistantLifeRoomFurn}`);
      if (Number(getComputedStyle(f).zIndex) > 3) ng.push(`前に出すぎ ${f.dataset.assistantLifeRoomFurn}`);
      for (const o of room.querySelectorAll('[data-assistant-life-room-furn]')) if (o !== f && hit(r, (o.lastElementChild || o).getBoundingClientRect())) ng.push(`家具どうしが重なる ${f.dataset.assistantLifeRoomFurn}`);
      // 吹き出しは家具より前に出る白い札(文字は読める)なので、重なってよい。前後が逆になっていないかだけ見る
      for (const b of room.querySelectorAll('[data-assistant-life-room-bub]')) if (Number(getComputedStyle(b).zIndex) <= Number(getComputedStyle(f).zIndex)) ng.push('吹き出しが家具より後ろ');
      for (const s of ['.pl', '.lv', '.pp > span', '.fu']) for (const o of room.querySelectorAll(s)) if (o.getClientRects().length && hit(r, o.getBoundingClientRect())) ng.push(`${f.dataset.assistantLifeRoomFurn} が ${s} に重なる`);
    }
    return ng;
  }, id);
  try {
    // ⑧ 8人の部屋に家具を3つずつ置いても、家具が吹き出し・名札・Lv・顔・もとの家具・出かけた札・ほかの家具に隠れない(縦 390・375・横 844・🔄横 667)
    //    (2026-11-08 ミハリ「縦 390 のあつの部屋で、考えごとの吹き出しがトロフィーの下半分を隠す」。重なるときは測って空いた所へずらす)
    for (const [w, h, tag] of Array(+process.env.N||4).fill([844, 390, '横 844'])) {
      const page = await open(w, h, true);
      await page.evaluate(() => { localStorage.setItem('mh_assistant_life_room_v1', JSON.stringify(Object.fromEntries(['atsu', 'mua', 'kiki', 'momosuke', 'dra', 'kyuko', 'sorashido', 'erubin'].map(id => [id, { put: { ceil: 'lantern', wall: 'trophy', floor: 'sofa' }, kept: [], got: { lantern: '2026-11-08', trophy: '2026-11-08', sofa: '2026-11-08' } }])))); });
      await page.reload({ waitUntil: 'domcontentloaded' }); await toHome(page); await waitFaces(page);
      const cdp=await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate',{rate:+process.env.R||1}); const t0=Date.now(); await page.evaluate(()=>{window.__ev=[];const d=e=>{const c=e&&e.closest&&e.closest('button,[role=button],[data-home-fac]');return (c?(c.getAttribute('aria-label')||c.textContent||'').slice(0,20):'(なし)')+'<'+(e&&e.tagName)+' '+String(e&&e.className||'').slice(0,40)};for(const t of ['pointerdown','pointerup','click'])window.addEventListener(t,e=>window.__ev.push(Math.round(performance.now())+' '+t+' '+d(e.target)+(e.defaultPrevented?' 止':'')),true);}); await openHouse(page); await page.waitForTimeout(500); console.log('   開くまで',Date.now()-t0);
      const ng = await page.evaluate(() => { const out = [];
        const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        for (const room of document.querySelectorAll('[data-assistant-life-room]')) { const rr = room.getBoundingClientRect(); const fs = [...room.querySelectorAll('[data-assistant-life-room-furn]')].filter(f => f.dataset.assistantLifeRoomFurnHidden !== '1');
          for (const f of fs) { const r = (f.lastElementChild || f).getBoundingClientRect(); const n = f.dataset.assistantLifeRoomFurn;
            if (r.left < rr.left - 1 || r.right > rr.right + 1 || r.top < rr.top - 1 || r.bottom > rr.bottom + 1) out.push(`${n} 部屋からはみ出す`);
            // 出かけた札(.tag)は前に出る札で部屋は暗くしてあるので、その後ろはよい(空いていれば札も避ける)
            // 出かけている部屋(札が部屋を覆う)は、家具どうしとはみ出しだけを見る
            if (!room.querySelector('.tag')) for (const s of ['[data-assistant-life-room-bub]', '.pl', '.lv', '.pp > span', '.fu']) for (const o of room.querySelectorAll(s)) if (o.getClientRects().length && hit(r, o.getBoundingClientRect())) out.push(`${n} が ${s} に重なる`);
            for (const o of fs) if (o !== f && hit(r, (o.lastElementChild || o).getBoundingClientRect())) out.push(`${n} 家具どうし`); } }
        return [...new Set(out)]; });
      // 縦 390・375・横 844 では24個全部を描く。🔄横 667 の小さな部屋で、人がいてどう置いても隠れる家具だけは描かない(家具のシートには並ぶ)
      const count = await page.locator('[data-assistant-life-room-furn][data-assistant-life-room-furn-hidden="0"]').count();
      check(`⑧ ${tag}: 8人の部屋に3つずつ置いても、見えている家具が吹き出し・名札・Lv・顔・もとの家具に隠れない${w === 667 ? '' : '(24個全部見える)'}`, (w === 667 ? count >= 16 : count >= 24) && ng.length === 0, `${count}個 ${ng.slice(0, 4).join(' | ')}`);
      if(count<24) {console.log('   押した先',JSON.stringify(await page.evaluate(()=>window.__ev)));await page.screenshot({path:process.env.SHOT+'.png'});} if(count<24) for(const ms of [0,1500]){await page.waitForTimeout(ms);console.log('   +'+ms,JSON.stringify(await page.evaluate(()=>({部屋:document.querySelectorAll('[data-assistant-life-room]').length,案内:document.querySelectorAll('[data-assistant-life-intro]').length,置き場:(localStorage.getItem('mh_assistant_life_room_v1')||'').split('sofa').length,窓:[...document.querySelectorAll('[role=dialog],[data-assistant-life-land],[data-growth-fx-sheet]')].map(e=>(e.className||'').slice(0,30)).slice(0,4),家具:document.querySelectorAll('[data-assistant-life-room-furn]').length,隠れ:document.querySelectorAll('[data-assistant-life-room-furn-hidden="1"]').length}))));}
      if (SHOTS) await page.screenshot({ path: path.join(shotDir, `furn-${w}-8-all.png`) });
      await page.close();
    }
    check('⑦ ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

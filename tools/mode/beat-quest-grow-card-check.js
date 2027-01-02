#!/usr/bin/env node
// 「育てる」の強化の枠で、字どうしが重ならず、下のボタンが画面の中にある事を、本物の画面で確かめる(ミハリの点検 2027-01-02)。先に node tools/build.js
//   node tools/mode/beat-quest-grow-card-check.js [--sizes 390x844,390x729,320x568,844x390,568x320] [--out <写真>]
//   武器24種 × 4つの強さ(ふつうⅠ +0・+9 / 伝説Ⅴ +17 / 伝説ⅩⅣ 10凸 +99)。能力が1〜4つの武器・2けたの強化・3けたの数字まで入る。保存は検査のブラウザの中だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..'), { passTitle } = require('../boot/pass-boot'), Z = require('../boot/quiet-boot-seed');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, OUT = opt('--out', ''), SIZES = opt('--sizes', '390x844,390x729,320x568,844x390,568x320').split(','); if (OUT) fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const FORMS = 'cannon knuckle mirror flag greatsword axe staff spear katana sword bow scythe chakram claw dagger hammer whip gauntlet stick fan baton tome bell flute'.split(' '), ROWS = opt('--rows', 'N1+0,N1+9,L5+17,L14+99*10').split(',').map((x) => { const m = /^(.)(\d+)\+(\d+)(?:\*(\d+))?$/.exec(x); return [m[1], Number(m[2]), Number(m[3]), Number(m[4] || 0)]; }); // --rows … 強さの4つ(レア度・装備ランク・強化*凸)
const SEED = ({ forms, rows }) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = [1, 2, 3, 4, 5, 6, 7, 8];
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  put('mh_beat_quest_open_party_v2', { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_open_guide_v1', { v: 1, stop: true }); put('mh_beat_quest_open_farm_v1', { v: 1, shard: 9999, owed: [] });
  put('mh_beat_quest_open_weapons_v3', { v: 3, gifts: ['1:spear', '2:bell', '3:axe', '3:greatsword', '4:fan', '5:gauntlet', '6:sword', '6:katana', '7:flute', '8:hammer'], items: forms.flatMap((form) => rows.map(([rarity, tier, plus, dup], i) => ({ uid: `${form}${i}`, form, rarity, tier, plus, dup }))) });
  put('mh_beat_quest_open_wield_v3', { Mocchi: ['hammer0', null, null, null] });
};
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, ok)); const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}); let ng = 0;
  const one = async (size) => {
    const [width, height] = size.split('x').map(Number), cx = await br.newContext({ viewport: { width, height }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), errs = [];
    await cx.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); const p = await cx.newPage(); p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed', 'beatQuestTutorialAllSeed']) await p.addInitScript(Z[f]()); await p.addInitScript(SEED, { forms: FORMS, rows: ROWS });
    await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await p.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(p, { timeout: 30000 }); await p.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    const need = async (q) => { await p.waitForSelector(q, { timeout: 15000 }); await p.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); }, q); await p.waitForTimeout(300); };
    for (let i = 0; i < 12 && await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|あとで引く|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await p.waitForTimeout(250);
    await need('[data-home-fac="rhythm"]'); await need('[data-rhythm-mode-hub]'); await p.waitForSelector('[data-rhythm-hub]'); await p.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await need('[data-rhythm-hub-gear]'); await need('[data-beat-quest-farm-open]'); await p.waitForSelector('.bqg-c', { timeout: 15000 }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
    // 字の形は端末で違うので、①いつもの字 ②数字も矢印も幅の広い字(DejaVu Sans・GitHub の台で出る字に近い)③字の間を広げて約1.2倍にした形(①にも②にも重ねる) で見る。④は②のまま、強化を「+99 → +100」・能力を3けたに書き替えた形(これからの上限の分)
    await p.evaluate(() => { window.__big = () => { const c = document.querySelector('.bqg-c'), put = (e, t) => { e.firstChild.data = t; }, lv = c.querySelector('.lvl'), to = lv.querySelector('span'); if (!to) return; put(lv, '+99'); put(to, ' → +100'); c.querySelectorAll('.vs .v').forEach((v) => { const pc = v.querySelector('small').textContent === '威力', q = [...v.children]; put(q[1], pc ? '+214%' : '+706'); put(q[3], pc ? '+216%' : '+709'); }); }; });
    const look = async (big = false) => p.evaluate(async (big) => {
      let caps = 0; const bad = [], rows = {}, next = () => new Promise((f) => requestAnimationFrame(() => requestAnimationFrame(f)));
      // 字の箱: 中の文字そのものの範囲(要素の余白は入れない)。行の高さの分の重なりは見ないので、上下は字の大きさぶんだけにする
      const boxes = (root, sel) => [...root.querySelectorAll(sel)].flatMap((e) => { const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim()); if (!t.length) return []; const g = document.createRange(); g.setStart(t[0], 0); g.setEnd(t[t.length - 1], t[t.length - 1].data.length); const b = g.getBoundingClientRect(), fs = parseFloat(getComputedStyle(e).fontSize), mid = (b.top + b.bottom) / 2; return b.width ? [{ t: g.toString(), l: b.left, r: b.right, u: mid - fs * .42, d: mid + fs * .42 }] : []; });
      const all = [...document.querySelectorAll('[data-beat-quest-farm-arm]')].map((b) => b.dataset.beatQuestFarmArm);
      for (const uid of all) { document.querySelector(`[data-beat-quest-farm-arm="${uid}"]`).click(); await next(); const c = document.querySelector('.bqg-c');
        if (big) { window.__big(); await next(); }
        const C = c.getBoundingClientRect(), L = boxes(c, 'h4,.lvl,.lvl span,.vs small,.vs span,.vs em,.nt .k,.nt b'), q = document.querySelector('[data-beat-quest-farm-plus]'), go = q ? q.getBoundingClientRect() : { left: 0, right: 0, top: 0, bottom: 0 } /* 上限まで強化した武器は、ボタンが無い */; if (!q) caps++; else if (!c.querySelector('.vs .v')) bad.push(`${uid} 数字の行が無い`); rows[c.querySelectorAll('.vs .v').length] = 1 + (rows[c.querySelectorAll('.vs .v').length] || 0);
        const k = [...c.querySelectorAll('.nt .k')].at(-1); if (k && !/^かけら\s*9,999 \/ [\d,]+$/.test(k.textContent.trim())) bad.push(`${uid} かけらが「持っている数 / 要る数」でない「${k.textContent}」`); // 社長 2027-01-02: 数の並びは、どこもこの順
        for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.l < C.left || a.r > C.right + .5) bad.push(`${uid} 枠の外「${a.t}」`); if (a.l < go.right && a.r > go.left && a.u < go.bottom && a.d > go.top) bad.push(`${uid} ボタンと「${a.t}」`); for (let k = i + 1; k < L.length; k++) { const b = L[k], x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.d, b.d) - Math.max(a.u, b.u); if (x > .5 && y > .5 && !a.t.includes(b.t) && !b.t.includes(a.t)) bad.push(`${uid}「${a.t}」と「${b.t}」${x.toFixed(1)}px`); } }
        for (const b of document.querySelectorAll('[data-beat-quest-farm-plus],.bqf-foot button')) { const g = b.getBoundingClientRect(); if (g.bottom > innerHeight + .5) bad.push(`${uid}「${b.innerText.slice(0, 6)}」が下に ${(g.bottom - innerHeight).toFixed(1)}px 切れる`); } }
      return { n: all.length, rows, bad, caps };
    }, big);
    const r = await look(), as = async (name, css, big) => { const t = await p.addStyleTag({ content: css }); await p.waitForTimeout(200); r.bad.push(...(await look(big)).bad.map((x) => `${name} ${x}`)); if (OUT) for (const u of ['bell2', 'hammer3']) { await p.evaluate((x) => document.querySelector(`[data-beat-quest-farm-arm="${x}"]`).click(), u); await p.waitForTimeout(150); if (big) await p.evaluate(() => window.__big()); await p.screenshot({ path: path.join(OUT, `${name}-${u}-${size}.jpg`), type: 'jpeg', quality: 86 }); } await t.evaluate((e) => e.remove()); };
    if (OUT) for (const u of ['bell2', 'hammer3', 'spear2']) { await p.evaluate((x) => document.querySelector(`[data-beat-quest-farm-arm="${x}"]`).click(), u); await p.waitForTimeout(300); await p.screenshot({ path: path.join(OUT, `${u}-${size}.jpg`), type: 'jpeg', quality: 86 }); }
    const wide = '.bqg-c,.bqg-c *{font-family:"DejaVu Sans",sans-serif !important}'; await as('広い字', wide); const sp = '.bqg-c :is(.lvl,.vs) *,.bqg-c .lvl{letter-spacing:.11em !important}'; await as('1.2倍', sp); await as('広い字の1.2倍', wide + sp); await as('3けた', wide, true);
    if (!opt('--rows', '') && r.caps) r.bad.push(`上限の武器は0本のはずなのに ${r.caps}本(ボタンと字の重なりを見ていない)`); // 決まった4つの強さは、どれも強化の途中
    const good = r.n === 96 && !r.bad.length && !errs.length; if (!good) ng++; console.log(`${good ? 'OK' : 'NG'} ${size} 武器 ${r.n}本(数字の行の数ごと ${JSON.stringify(r.rows)}${r.caps ? `・上限の武器 ${r.caps}本` : ''})${r.bad.length ? ` — ${r.bad.length}件: ${r.bad.slice(0, 8).join(' / ')}` : ''}${errs.length ? ` 画面のエラー ${errs[0]}` : ''}`); await cx.close();
  };
  for (let i = 0; i < SIZES.length; i += 3) await Promise.all(SIZES.slice(i, i + 3).map((s) => one(s).catch((e) => { ng++; console.log(`NG ${s} ${String(e.message).slice(0, 200)}`); })));
  await br.close(); srv.close(); console.log(ng ? `NG ${ng}件` : 'すべてOK'); process.exit(ng ? 1 : 0);
})();

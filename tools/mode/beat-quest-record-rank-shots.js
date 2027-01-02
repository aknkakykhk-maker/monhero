#!/usr/bin/env node
// ビートクエストの順位(チーム総合力・単体総合力・物語・モンスターのLv.)を、体験版の入口から開いて撮る(r1226-822)。
//   node tools/mode/beat-quest-record-rank-shots.js --out <フォルダ> [--sizes 390x844,320x568,844x390]   … 大きさごとに同時に開く。約1分
//   --title を付けると、題の右上の「ランキング」だけを試す
// 保存データは撮るブラウザの中だけ。通信は全部止め、順位の返事だけこの道具が作る(本番のサーバーへは出ない)。公開の印は、配る JS の中だけで入にする
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), { passTitle } = require('../boot/pass-boot'), seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'tools', 'out', 'beat-quest-record-rank'))), SIZES = argOf('--sizes', '390x844,320x568,844x390').split(','); fs.mkdirSync(OUT, { recursive: true });
const SRC = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = SRC.indexOf('const SEED ='), SEED = eval(`(${SRC.slice(at + 12, SRC.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const NAMES = ['そら', 'ミントチョコ', 'たけのこ大将', 'rin', 'モッチー親方', 'ゆずしお', 'Kaito', 'はなまる', 'さばの味噌煮', 'ぴの', 'ドラゴンライダー', 'まさ', 'こむぎ', 'とうふ', 'SUEZO', 'あおい'], ICONS = ['Mocchi', 'Tiger', 'Suezo', 'Golem', 'Pixie', 'Ham'];
const LONG = '超絶最強無敵ブリーダー伝説の勇者モッチー使い一号さん';
const LONG12 = 'ウルトラモッチー大王三世さ'.slice(0, 12);
const board = (body, self, scene) => {
  const kind = body.p_kind, row = (i, name, o = {}) => ({ place: i + 1, breeder_id: `t${i}`, user_name: name, icon: ICONS[i % 6], profile_frame: null, force: 9840 - i * 173, party: ['Mocchi', 'Tiger', 'Suezo'], story: i < 24 ? 10 : 9, lv: 41 - Math.floor(i / 2), sp: ['Tiger', 'Mocchi', 'Suezo'][i % 3], solo: 4120 - i * 61, solo_sp: ['Tiger', 'Mocchi', 'Suezo', 'Golem'][i % 4], solo_name: ['', 'もちまる', '', 'ゴロ助'][i % 4], solo_lv: 41 - Math.floor(i / 2), at: new Date(Date.UTC(2027, 0, 3, 1) + i * 5400000).toISOString(), ...o });
  const all = Array.from({ length: 50 }, (_, i) => row(i, scene === 'long' && i % 3 === 1 ? LONG : NAMES[i % 16])), me = (place) => ({ ...row(place - 1, scene === 'long' ? LONG : 'テスト'), place, breeder_id: self, force: 5213, story: kind === 'story' ? 10 : 7, lv: 18, sp: 'Mocchi', icon: 'Mocchi', solo: 2034, solo_sp: 'Mocchi', solo_name: scene === 'long' ? LONG12 : '', solo_lv: 18, ...(scene === 'top' ? { force: 9512 } : {}) });
  if (scene === 'old' && kind === 'solo') return { ok: false, reason: 'bad' }; // 単体をまだ知らないサーバー
  if (scene === 'long') all.forEach((x, i) => { if (i % 3 === 1) Object.assign(x, { solo_name: LONG12, solo: 128450 - i, solo_lv: 100 }); });
  if (scene === 'locked') return { ok: true, total: 348, rows: all, me: null };
  if (scene === 'zero') return { ok: true, total: 0, rows: [], me: null };
  if (body.p_ids) { const rows = [0, 3, 6].map((i, k) => ({ ...all[i], place: k + 1 })); rows.push({ ...me(4) }); return { ok: true, total: 4, rows, me: rows[3] }; }
  if (scene === 'top') { const rows = all.slice(); rows[2] = me(3); return { ok: true, total: 348, rows, me: rows[2] }; }
  return { ok: true, total: scene === 'long' ? 1862 : 348, rows: all, me: me(scene === 'long' ? 1284 : 127) };
};
(async () => {
  let on = 0, bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'} ${text}`); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); if (path.extname(f) !== '.js') { fs.createReadStream(f).pipe(res); return; }
    res.end(fs.readFileSync(f, 'utf8').replace(/BEAT_QUEST_RECORD_RANK_RELEASE ?= ?(true|false|!0|!1)/, () => { on++; return 'BEAT_QUEST_RECORD_RANK_RELEASE = true'; }).replace(/BEAT_QUEST_RECORD_RANK_CACHE_MS ?= ?60 ?\* ?1000/, 'BEAT_QUEST_RECORD_RANK_CACHE_MS = 0'));
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const run = async (size) => {
    const [W, H] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); page.setDefaultTimeout(30000);
    let scene = 'usual', self = ''; const puts = [], reads = [], gone = (r) => (scene === 'none' ? r.fulfill({ status: 404, json: { code: 'PGRST202', message: 'not found' } }) : scene === 'hang' ? new Promise(() => {}) : null); // none … サーバーに関数が無い / hang … 返事が来ない
    try {
      page.on('pageerror', (e) => must(false, `${size} 画面のエラー ${String((e && e.message) || e).slice(0, 300)}`));
      await page.route(/supabase\.co/, (r) => { const u = r.request().url(), body = () => JSON.parse(r.request().postData() || '{}');
        if (/beat_quest_record_put/.test(u)) { puts.push(body()); self = body().p_owner; return scene === 'down' ? r.abort() : gone(r) || r.fulfill({ json: scene === 'closed' || scene === 'locked' ? { ok: false, reason: scene } : scene === 'old' ? { ok: true } : { ok: true, solo: 1 } }); }
        if (/beat_quest_record_board/.test(u)) { reads.push(body()); return scene === 'down' ? r.abort() : gone(r) || r.fulfill({ json: board(body(), self, scene === 'closed' ? 'zero' : scene) }); }
        if (/friend_links/.test(u)) return r.fulfill({ json: scene === 'alone' ? [] : [0, 3, 6].map((i) => ({ requester_id: self, target_id: `t${i}`, status: 'accepted', updated_at: '2027-01-01T00:00:00Z' })) });
        return r.abort(); });
      await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
      for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed', 'beatQuestTutorialAllSeed']) await page.addInitScript(seeds[s]());
      await page.addInitScript(() => setInterval(() => document.querySelector('[data-newyear-close]')?.click(), 200));
      const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); x.click(); }, sel);
      const closeAll = async () => { for (let i = 0; i < 24; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-rhythm-mode-select],[data-bq-record-rank]') && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); return !!b; }))) break; await page.waitForTimeout(250); } };
      const shot = async (name) => { await page.waitForTimeout(500);
        const ng = await page.evaluate(() => { const r = document.querySelector('[data-bq-record-rank] .mh-msheet-box') || document.querySelector('[data-rhythm-hub]'), out = []; for (const x of r.querySelectorAll('button,b,p,small,span')) { const q = x.getBoundingClientRect(); if (!q.width) continue; const t = x.textContent.trim().slice(0, 12); if (q.right > innerWidth + 1 || q.left < -1) out.push('はみ出し ' + t); if (!x.matches('.nm,.mon>span') && r.matches('.mh-msheet-box') && x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') out.push('切れ ' + t); if (x.tagName === 'BUTTON' && r.matches('.mh-msheet-box') && q.height < 43.5) out.push('低い ' + t); } for (const li of r.querySelectorAll('.mhqb-rank li')) { const q = [...li.children].filter((x) => !x.matches('.bqv-go') /* 行の全面に敷いた透明な押す所(隊を見る)。字や絵は持たない */).map((x) => x.getBoundingClientRect()).filter((x) => x.width && x.height); if (q.some((a, i) => q.some((b, k) => k > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1))) out.push('重なり ' + li.textContent.slice(0, 10)); } return [...new Set(out)].slice(0, 6); });
        must(!ng.length, `${size} ${name}${ng.length ? ' → ' + ng.join(' | ') : ''}`); await page.screenshot({ path: path.join(OUT, `${name}-${size}.jpg`), type: 'jpeg', quality: 88 }); };
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
      await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await closeAll(); await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-hub]'); await closeAll(); 
      if (args.includes('--title')) { // 題の右上の「ランキング」(r1226-914)を、題→窓→題→入口の順に試す
      await page.evaluate(()=>{window.__mhBeatQuestSkipOpening=false;});
      await click('[data-rhythm-mode-hub-open]'); await page.waitForSelector('[data-beat-quest-title-rank]:not(:disabled)',{timeout:25000}); await page.waitForTimeout(3000);
      await page.screenshot({path:path.join(OUT,`t1-${size}.png`)}); must(puts.length===0,`${size} 題を出しただけでは送らない`);
      await page.locator('[data-beat-quest-title-rank]').tap(); await page.waitForSelector('[data-beat-quest-record-board=ready]',{timeout:15000}); await page.waitForTimeout(900);
      must(puts.length===1,`${size} 題から開いた時に1回送る(${puts.length}) ${JSON.stringify(puts.map(p=>[p.p_row.user_name,p.p_row.story,p.p_row.force,p.p_row.lv]))}`);
      await page.screenshot({path:path.join(OUT,`t2-${size}.png`)});
      await page.evaluate(()=>[...document.querySelectorAll('[data-bq-record-rank] button')].find(b=>/閉じる/.test(b.innerText+(b.getAttribute('aria-label')||''))).click()); await page.waitForTimeout(500);
      must(await page.evaluate(()=>!!document.querySelector('[data-beat-quest-title-continue]')&&!document.querySelector('[data-bq-record-rank]')),`${size} 閉じると題に戻る`);
      await click('[data-beat-quest-title-continue]'); await page.waitForSelector('[data-rhythm-hub]',{timeout:15000}); await page.waitForTimeout(1200); must(!!(await page.$('[data-beat-quest-record-open]')),`${size} 入口にもある`); must(puts.length===1,`${size} 入口で二重に送らない`);
      const same2=await page.evaluate(()=>{const r=beatQuestRecordNow(BEAT_QUEST_STORE.get(),{cleared:[1]});return [r.force,r.lv]}); must(same2[0]===puts[0].p_row.force&&same2[1]===puts[0].p_row.lv,`${size} 題から送った数は入口の数と同じ ${same2}`);
      // 記録を読めない時は、見るだけ(始めたばかりの数を送らない)。酒場の入れ替えの印を壊して、開き直す
      await page.evaluate(()=>{ for (const k of Object.keys(localStorage)) if (/record_rank_v1$/.test(k)) localStorage.removeItem(k); const own=Object.keys(localStorage).find(k=>/beat_quest_open_.*story_v2$/.test(k)).replace(/story_v2$/,''); localStorage.setItem(own+'tavern_tx_v2','{'); });
      puts.length=0; await page.addInitScript(()=>{window.__mhBeatQuestSkipOpening=false;}); await page.reload({waitUntil:'load'}); await page.getByRole('button',{name:'TAP TO START'}).click({force:true,timeout:60000}); await passTitle(page,{timeout:30000});
      await page.waitForFunction(()=>!!document.querySelector('main.mh-home-scene'),null,{timeout:60000}); await closeAll(); await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-hub]'); await closeAll(); await page.evaluate(()=>{window.__mhBeatQuestSkipOpening=false;}); await click('[data-rhythm-mode-hub-open]');
      await page.waitForSelector('[data-beat-quest-title-rank]:not(:disabled)',{timeout:25000}); await page.waitForTimeout(1500); await page.locator('[data-beat-quest-title-rank]').tap(); await page.waitForSelector('[data-beat-quest-record-board=ready]',{timeout:15000}); await page.waitForTimeout(900);
      must(puts.length===0,`${size} 記録を読めない時は送らない(${puts.length}) ${await page.evaluate(()=>BEAT_QUEST_STORE.get().entryRead)}`);
      return;
      }
      await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]'); await closeAll(); await page.waitForTimeout(1200);
      if (!(await page.$('[data-rhythm-hub]'))) throw new Error('入口が無い'); await shot('0-hub');
      if (!on) throw new Error('印を入れられない'); must(puts.length === 1, `${size} 入口を開いた時に送るのは1回(${puts.length})`);
      const tabTo = async (k) => { await click(`[data-beat-quest-record-tab=${k}]`); await page.waitForTimeout(200); await ready('ready'); };
      // 送った単体総合力は、ステータスの画面の「総合力」のいちばん高い1体と、数・種族・名前・Lv. が1の位まで同じ
      const same = async (label) => { const now = await page.evaluate(() => { const r = beatQuestRecordNow(BEAT_QUEST_STORE.get(), { cleared: [1] }); return { ...r.solo, force: r.force, solo: r.solo.force, name: r.solo.name || beatQuestMonName(r.solo.sp) }; });
        await click('[data-rhythm-hub-slot="0"]'); await page.waitForSelector('[data-bq-status-member]'); const list = [];
        for (const k of await page.$$eval('[data-bq-status-member]', (x) => x.map((b) => b.dataset.bqStatusMember))) { await click(`[data-bq-status-member="${k}"]`); await page.waitForTimeout(150); list.push(await page.evaluate(() => { const b = document.querySelector('[data-bq-status-member][aria-pressed=true]'), n = (s) => Number(document.querySelector(s).querySelector('b').textContent.replace(/,/g, '')); return { v: n('[data-beat-quest-force-one]'), team: n('[data-beat-quest-force-team]'), name: b.querySelector('b').textContent, lv: Number(b.querySelector('small').textContent.replace('Lv.', '')) }; })); }
        await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-status] .mhqg-hd button')][0].click()); await page.waitForSelector('[data-beat-quest-record-open]');
        const top = list.reduce((a, x) => (x.v > a.v ? x : a)); must(now.solo > 0 && now.solo === top.v && now.name === top.name && now.lv === top.lv && now.solo <= now.force && now.force === list[0].team && list.reduce((a, x) => a + x.v, 0) === now.force, `${size} ${label}: ステータスと同じ数(${now.name} Lv.${now.lv} ${now.solo} / 3体 ${list.map((x) => x.v).join('・')})`); return now; };
      { const a = await same('今の隊'); must(puts[0].p_row.solo === a.solo && puts[0].p_row.force === a.force && puts[0].p_row.solo_exp === a.exp, `${size} 送った数も同じ(${puts[0].p_row.solo})`);
        const put = (how) => page.evaluate((h) => { const s = BEAT_QUEST_STORE.get(); window.__bqrrKeep = window.__bqrrKeep || { party: s.party, armWield: s.armWield }; if (h === 'back') { BEAT_QUEST_STORE.update(() => window.__bqrrKeep); return; }
          const P = window.__bqrrKeep.party, exp = h === 'grow' ? [200, 400000, 4000] : [900, 900, 60000]; BEAT_QUEST_STORE.update(() => ({ party: beatQuestNormalizeParty({ ...P, bank: {}, members: P.members.map((m, i) => ({ ...m, exp: exp[i] })), look: { ...(P.look || {}), [P.members[1].sp]: { name: 'もちまる' } } }), armWield: h === 'bare' ? {} : window.__bqrrKeep.armWield })); }, how);
        for (const [how, label] of [['grow', '育てて名前を付けた隊'], ['bare', '武器を全部外した隊']]) { await put(how); await page.waitForTimeout(300); await same(label); } await put('back'); await page.waitForTimeout(300); await same('元の隊'); }
      const ready = (v) => page.waitForSelector(`[data-beat-quest-record-board=${v}]`), close = () => page.evaluate(() => [...document.querySelectorAll('[data-bq-record-rank] .mh-msheet-ft button')].pop().click()), open = async (s, v = 'ready') => { scene = s; await page.evaluate(() => { BEAT_QUEST_RECORD_REST.until = 0; }); await click('[data-beat-quest-record-open]'); await ready(v); };
      await open('usual'); await shot('1-force'); must(puts.length === 1, `${size} 上がっていなければ、順位を開いても送らない(${puts.length})`); must(reads.length === 1, `${size} 読むのは1回(${reads.length})`);
      await click('[data-beat-quest-record-tab=solo]'); await page.waitForTimeout(200); await ready('ready'); await shot('1b-solo'); await click('[data-beat-quest-record-tab=story]'); await page.waitForTimeout(200); await ready('ready'); await shot('2-story'); await click('[data-beat-quest-record-tab=lv]'); await page.waitForTimeout(200); await ready('ready'); await shot('3-lv');
      await click('[data-beat-quest-record-near="1"]'); await page.waitForTimeout(200); await ready('ready'); await shot('4-friend'); await close();
      await open('top'); await shot('5-me-in-list'); await tabTo('solo'); await shot('5b-solo-me-in-list'); await close(); await open('long'); await shot('6-long-name'); await tabTo('solo'); await shot('6b-solo-long-name'); await close(); await open('old'); await tabTo('solo'); await shot('13-solo-old-server'); await tabTo('story'); must(await page.evaluate(() => document.querySelectorAll('.bqrr .mhqb-rank li').length === 50), `${size} 単体をまだ知らないサーバー: ほかの3つはそのまま見られる`); await close(); await open('zero'); await shot('7-zero'); await close();
      await open('alone'); await click('[data-beat-quest-record-near="1"]'); await page.waitForTimeout(200); await ready('ready'); await shot('8-no-friend'); await close(); await open('down', 'error'); await shot('9-offline'); await close(); await page.evaluate(() => localStorage.removeItem('mh_beat_quest_record_rank_v1'));
      { const n1 = puts.length, tab = async (k) => { await click(`[data-beat-quest-record-tab=${k}]`); await page.waitForTimeout(150); await ready('error'); }; await open('down', 'error'); await tab('story'); await tab('lv'); await tab('force'); must(puts.length === n1 + 1, `${size} 届かない時: 種類を1周しても送るのは1回(${puts.length - n1})`);
        await click('[data-beat-quest-record-none] button'); await page.waitForTimeout(150); await ready('error'); await tab('story'); await tab('lv'); await tab('force'); must(puts.length === n1 + 2, `${size} もう1度読み込む: 押した直後の1回だけ送る(${puts.length - n1 - 1})`); await close(); }
      const n0 = puts.length; await open('closed'); must(puts.length === n0 + 1 && !(await page.evaluate(() => localStorage.getItem('mh_beat_quest_record_rank_v1'))), `${size} 受付が閉じている: 控えを書かず、準備中と出る`); await shot('10-closed'); await close();
      await open('locked'); must(await page.evaluate(() => /別の端末/.test(document.querySelector('[data-beat-quest-record-why]')?.textContent || '')), `${size} 別の端末の鍵: 訳が出る`); await shot('12-locked'); await close();
      await open('none', 'error'); await shot('11-no-function'); must(await page.evaluate(() => !!document.querySelector('[data-beat-quest-record-none] button')), `${size} 関数が無い: もう1度読み込むを押せる`); await close();
      await open('hang', 'wait'); await click('[data-beat-quest-record-tab=story]'); await ready('wait'); const t0 = Date.now(); await ready('error'); must(Date.now() - t0 < 14000, `${size} 返事が来ない: 待っても止まらず、読み込めない画面になる(${Math.round((Date.now() - t0) / 1000)}秒)`); await close();
      await page.waitForSelector('[data-bq-record-rank]', { state: 'detached' }); await click('[data-rhythm-hub-story]'); await page.waitForSelector('.mhbq-map'); must(true, `${size} 返事が来ない間も、物語へ進める`);
      console.log(`  ${size} 送った中身 ${JSON.stringify(puts[0].p_row)}`);
    } catch (e) { must(false, `${size} ${String((e && e.message) || e).slice(0, 400)}`); await page.screenshot({ path: path.join(OUT, `ng-${size}.jpg`), type: 'jpeg' }).catch(() => {}); } finally { await page.close(); }
  };
  try { await Promise.all(SIZES.map(run)); } finally { await browser.close(); server.close(); }
  console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})();

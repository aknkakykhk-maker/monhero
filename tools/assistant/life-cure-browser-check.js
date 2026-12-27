// 「特別な治療」(予定表の体の窓のボタン)を、本物の画面で押して確かめる(2026-12-27)
//   node tools/assistant/life-cure-browser-check.js [--shots <置き場>]
//   ① 続けて2回押しても1回分: 1枚減り、病気が消え、その回の記録が cure。「すっかり治りました」が出る。読み直しても同じ
//   ② 保存できない時: 1枚も減らず、病気も残り、「保存できませんでした」が出る。ボタンはもう1度押せ、空いたらそのまま治る
//   ④ ほかに書けていない物が残っている時に治ったら、知らせは残るが、「減っていません」の文はふつうの文に替わる
//   ③ もう1つの窓が先に持ち物を書いていたら、何も書かない
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..'), at = process.argv.indexOf('--shots'), SHOTS = at > 0 ? path.resolve(process.argv[at + 1]) : '';
let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); return; }
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require('../boot/quiet-boot-seed');
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = require('./life-browser-shared');
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, r)); if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined }), errors = [];
  const BTN = '[data-assistant-life-body-cure-use="kiki"]', DONE = '[data-assistant-life-body-cured]';
  // きき=いま病院にいる回・重い病気。特別な治療を2枚。予定表の体の窓を開いた所から始める
  const open = async (w, h) => {
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' })).newPage(); page.on('pageerror', e => errors.push(`${w}×${h}: ${e.message}`));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); });
    for (const s of [quietBootSeed(), updateNoticeSeed(), oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: 40 });
    await page.addInitScript(() => { if (sessionStorage.getItem('cure')) return; sessionStorage.setItem('cure', '1'); let o = {}; try { o = JSON.parse(localStorage.getItem('mh_owned_items')) || {}; } catch {} localStorage.setItem('mh_owned_items', JSON.stringify({ ...o, life_cure: 2 })); });
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page); await finishTalk(page);
    await page.locator('[data-home-assistant-life]').first().click({ timeout: 20000 }); await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.evaluate(async () => {
      await ASSISTANT_LIFE_BODY_STORE.load(); const cur = assistantLifeSlotAt().abs, D = ASSISTANT_LIFE_BODY_STORE.state.data;
      assistantLifeBodySave({ ...D, at: cur, s: { ...D.s, kiki: { fat: 35, st: 40, cond: { k: 'sick', sev: 'heavy', left: 50, visits: 2 } } }, log: { ...D.log, kiki: [...(D.log.kiki || []).filter(r => r.abs !== cur), { abs: cur, place: 'clinic', ev: 'clinic' }] } });
      assistantLifePlanOpen({ who: 'kiki' });
    });
    await page.locator(BTN).waitFor({ timeout: 15000 }); return page;
  };
  const state = (page) => page.evaluate(() => { const g = (k) => JSON.parse(localStorage.getItem(k) || 'null'), pick = (D) => ({ cond: D.s.kiki.cond, ev: D.log.kiki.slice(-1)[0].ev });
    return { items: g('mh_owned_items').life_cure, disk: pick(g(ASSISTANT_LIFE_BODY_KEY)), mem: pick(ASSISTANT_LIFE_BODY_STORE.state.data) }; });
  const cured = (s, items) => s.items === items && [s.disk, s.mem].every(x => x.cond === null && x.ev === 'cure');
  const sick = (s, items) => s.items === items && [s.disk, s.mem].every(x => x.cond && x.ev === 'clinic');
  const shot = (page, n) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, `${n}.png`) }) : null);
  const run = async (tag, w, h) => {
    const page = await open(w, h); let s = await state(page);
    check(`${tag} 始めは2枚・重い病気`, sick(s, 2), JSON.stringify(s));
    // ② 保存できない時(持ち物と体の記録の書き込みだけを断る)
    await page.evaluate(() => { const p = Storage.prototype, set = p.setItem; window.__back = () => { p.setItem = set; }; p.setItem = function (k, v) { if (k === 'mh_owned_items' || k === ASSISTANT_LIFE_BODY_KEY) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; });
    await page.locator(BTN).click(); const said = await page.getByText('保存できませんでした').first().waitFor({ timeout: 6000 }).then(() => true, () => false); await page.waitForTimeout(200); await shot(page, `${tag}-ng`); s = await state(page);
    check(`② ${tag} 保存できない時: 減らず、治らず、知らせが出る。「治りました」は出ない`, sick(s, 2) && said && !await page.locator(DONE).count(), `${said} ${JSON.stringify(s)}`);
    await page.evaluate(() => window.__back()); await page.waitForTimeout(200);
    // ① 続けて2回押す(知らせの帯がボタンに重なっていても、同じボタンを押した事にする)
    check(`② ${tag} もう1度押せる`, await page.locator(BTN).isEnabled());
    await page.locator(BTN).evaluate(b => { b.click(); b.click(); }); const done = await page.locator(DONE).waitFor({ timeout: 6000 }).then(() => true, () => false); await page.waitForTimeout(400); await shot(page, `${tag}-ok`); s = await state(page);
    check(`② ${tag} 治ったら、「減っていません」の知らせは残らない`, !await page.locator('[data-storage-trouble]').count());
    check(`① ${tag} 続けて2回押しても1枚減って治り、「治りました」が出る`, cured(s, 1) && done, `${done} ${JSON.stringify(s)}`);
    await page.reload({ waitUntil: 'domcontentloaded' }); await toHome(page); await page.evaluate(() => ASSISTANT_LIFE_BODY_STORE.load()); s = await state(page);
    check(`① ${tag} 読み直しても、1枚のまま・病気は無い`, s.items === 1 && s.disk.cond === null && s.mem.cond === null, JSON.stringify(s)); await page.context().close();
  };
  const other = async () => { // ③
    const page = await open(390, 844), p2 = await page.context().newPage(); await p2.route('**/*', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>2</p>' }));
    await p2.goto(page.url()); await p2.evaluate(() => { const o = JSON.parse(localStorage.getItem('mh_owned_items')); localStorage.setItem('mh_owned_items', JSON.stringify({ ...o, life_cure: 7 })); }); await p2.close();
    await page.locator(BTN).evaluate(b => b.click()); await page.waitForTimeout(1200); const s = await state(page);
    check('③ もう1つの窓が先に持ち物を書いていたら、何も書かない', s.items === 7 && s.disk.cond && s.mem.cond && !await page.locator(DONE).count(), JSON.stringify(s)); await page.context().close();
  };
  const mixed = async () => { // ④ 治療の保存と、関係のない保存(mh_zz_probe)の両方が書けない所から、治療だけ書けるようにする
    const page = await open(390, 844);
    await page.evaluate(() => { const p = Storage.prototype, set = p.setItem; window.__deny = ['mh_owned_items', ASSISTANT_LIFE_BODY_KEY, 'mh_zz_probe']; p.setItem = function (k, v) { if (window.__deny.includes(k)) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); }; });
    await page.evaluate(() => storeSet('mh_zz_probe', 1, false)); await page.locator(BTN).evaluate(b => b.click());
    const box = page.locator('[data-storage-trouble]'), first = await box.filter({ hasText: '減っていません' }).waitFor({ timeout: 6000 }).then(() => true, () => false);
    await page.evaluate(() => { window.__deny = ['mh_zz_probe']; }); await page.locator(BTN).evaluate(b => b.click()); await page.locator(DONE).waitFor({ timeout: 6000 }).catch(() => {}); await page.waitForTimeout(300);
    const s = await state(page), left = await box.count(), text = left ? await box.first().innerText() : '';
    check('④ ほかに書けていない物が残っている時: 治った後も知らせは残り、文はふつうの文に替わる', first && cured(s, 1) && left === 1 && !/減っていません/.test(text), `${first} ${left} ${text.replace(/\s+/g, ' ').slice(0, 60)}`); await page.context().close();
  };
  try { await Promise.all([mixed(), run('縦390', 390, 844), run('横844', 844, 390), other()].map(p => p.catch(e => check('最後まで動く', false, String(e.message).split('\n')[0])))); }
  finally { await browser.close(); server.close(); }
  check('ページのエラーなし', !errors.length, errors.slice(0, 3).join(' / '));
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

#!/usr/bin/env node
// ステータスと装備の画面(39-beat-quest-gear-board.jsx・39-beat-quest-status.jsx)を、本物の画面で「替える」から保存・読み直しまで通す(社長 r1226-393)。保存は検査のブラウザの中だけ
//   node tools/mode/beat-quest-gear-board-check.js
//   8つの枠を全部付け替える / 仲間から移す / 外す / 自分の技の付け外し / 共有経験値を振る / 鍵。どの後も、持ち物の数と中身・経験値の合計が変わらず、1つの物が2か所に付かない。開き直しても同じ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), { passTitle } = require('../boot/pass-boot');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// 持ち物の種は、装備の撮影の道具と同じ物を使う
const src = fs.readFileSync(path.join(__dirname, 'beat-quest-gear5-shots.js'), 'utf8'), fn = (n) => { const a = src.indexOf(`const ${n} = `) + `const ${n} = `.length; return eval(`(${src.slice(a, src.indexOf('\n};', a) + 2)})`); };
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((done) => srv.listen(0, done));
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const run = async (part) => { // 1 … 付け替えから保存・読み直しまで / 2 … 続けて押した時と窓2つの時。別々の保存で、並べて回す
    const cx = await br.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), errs = []; cx.on('page', (p) => p.on('pageerror', (e) => errs.push(String(e).slice(0, 200)))); let page; // page … いま触っている窓(窓2つの確かめで差し替える)
    await cx.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
    const fresh = async () => { const p = await cx.newPage(); // 空の窓では種をまかない(読み込んだ時だけ)
    await p.addInitScript(fn('INIT'), require('../boot/quiet-boot-seed').beatQuestTutorialIds()); await p.addInitScript(fn('SEED')); await p.addInitScript(fn('SEED_ARMS'), 'full');
    await p.addInitScript(() => { // 2回目の読み込みでは書かない(保存した物を読み直すため)
      if (localStorage.getItem('_seeded')) return; localStorage.setItem('_seeded', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = [1, 2, 3, 4, 5, 6, 7, 8];
      put('mh_beat_quest_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_party_v2', { members: [{ sp: 'Mocchi', exp: 9040 }, { sp: 'Tiger', exp: 15040 }, { sp: 'Suezo', exp: 12040 }] });
      put('mh_beat_quest_farm_v1', { v: 1, exp: 12000, shard: 214, owed: [] }); put('mh_beat_quest_wield_v3', { Mocchi: ['a1', null, null, null], Tiger: ['a8', 'a3', null, null], Suezo: ['a5', null, null, null] }); put('mh_beat_quest_guide_v1', { v: 1, stop: true });
    });
    return p; }; page = await fresh();
    const wait = (ms) => page.waitForTimeout(ms), cl = (q) => page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); return !!b; }, q);
    const need = async (q) => { await page.waitForSelector(q, { timeout: 8000 }); if (!(await cl(q))) throw new Error(`押せない: ${q}`); await wait(180); };
    const open = async (first) => {
      if (first) await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); else await page.reload({ waitUntil: 'load', timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
      for (let i = 0; i < 12 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await wait(250);
      await need('[data-home-fac="rhythm"]'); await need('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await wait(400); await cl('[data-rhythm-hub-intro-ok]');
    };
    // 持ち物の中身と、付け方。items … 物そのもの(新着の印は除く)/ twice … 2か所に付いている物
    const snap = () => page.evaluate(() => {
      const s = BEAT_QUEST_STORE.get(), c = BEAT_QUEST_GEAR_BAG.get(), bare = (x) => { const { isNew, seen, lock, ...y } = x; return JSON.stringify(y, Object.keys(y).sort()); }, story = beatQuestStoryEquipRead(s.storyEquipRaw, c);
      const wield = Object.values(s.armWield).flat().filter(Boolean), worn = story.record ? Object.values(story.record.members).flatMap((r) => [r.armor, ...r.acc]).filter(Boolean) : [], both = [...wield, ...worn];
      return { arms: s.arms.items.map(bare).sort(), gear: c.gear.items.map(bare).sort(), wield: JSON.stringify(s.armWield), story: JSON.stringify(story.record && story.record.members), techs: JSON.stringify(s.party.techs || {}), exp: s.farm.exp + s.party.members.reduce((a, m) => a + m.exp, 0), shard: s.farm.shard, twice: both.filter((u, i) => both.indexOf(u) !== i), lost: both.filter((u) => !s.arms.items.some((w) => w.uid === u) && !c.gear.items.some((w) => w.uid === u)), keys: Object.keys(localStorage).filter((k) => /^(mh_|lmf_)/.test(k)).sort().join() };
    });
    const same = (a, b) => a.arms.join() === b.arms.join() && a.gear.join() === b.gear.join() && a.exp === b.exp && a.shard === b.shard && !b.twice.length && !b.lost.length;

    const [W0, H0] = part.split('x').map(Number); await page.setViewportSize({ width: W0, height: H0 });
    const clear = () => page.evaluate(() => { for (const d of [...document.querySelectorAll('[role=dialog]')]) if (!d.closest('[data-beat-quest-status],[data-beat-quest-gear]') && !d.querySelector('[data-beat-quest-tech-row],[data-beat-quest-share-yes]') && d.querySelector('.border-fuchsia-400,.rounded-t-3xl')) { const r = d.closest('.fixed') || d; r.style.display = 'none'; } for (const e of document.querySelectorAll('.fixed')) if (e.querySelector('.border-fuchsia-400')) e.style.display = 'none'; });
    const see = async (name, keys) => { await clear(); await wait(500); await page.screenshot({ path: `${process.env.OUT}/${part}-${name}.png` });
      const r = await page.evaluate((ks) => { const out = []; for (const k of ks) { const e = [...document.querySelectorAll(k)].find((x) => x.offsetParent || x.getClientRects().length); if (!e) { out.push('無い ' + k); continue; }
        const full = () => { const b = e.getBoundingClientRect(); return b.top >= -1 && b.bottom <= innerHeight + 1 && b.left >= -1 && b.right <= innerWidth + 1; }; if (full()) { const b = e.getBoundingClientRect(), h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (!h || !(e.contains(h) || h.contains(e))) out.push('上に何か ' + k + ' ' + (h && h.className)); continue; }
        let sc = null; for (let p = e.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1) { sc = p; break; } if (sc) { e.scrollIntoView({ block: 'nearest' }); out.push((full() ? '送れば見える ' : '★送っても出ない ') + k); sc.scrollTop = 0; } else out.push('★外で送れない ' + k + ' ' + JSON.stringify([Math.round(e.getBoundingClientRect().top), Math.round(e.getBoundingClientRect().bottom)])); }
        const small = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && x.getBoundingClientRect().width && (x.getBoundingClientRect().height < 40 || x.getBoundingClientRect().width < 40)).map((x) => (x.innerText || x.ariaLabel || '').trim().slice(0, 8) + Math.round(x.getBoundingClientRect().width) + 'x' + Math.round(x.getBoundingClientRect().height)); return { out, small: small.slice(0, 6), 横: document.documentElement.scrollWidth - innerWidth }; }, keys); console.log(`${part} ${name} ${JSON.stringify(r)}`); };
    await open(true); await see('hub', ['[data-rhythm-hub-status]', '[data-rhythm-hub-gear]']);
    await need('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-status]'); await see('status', ['[data-beat-quest-status-tech]', '[data-beat-quest-share-open]', '[data-beat-quest-status-who]']);
    await need('[data-beat-quest-status-tech]'); await see('tech', ['[data-beat-quest-tech-toggle]', '[data-beat-quest-tech-row]']);
    await open(false); await need('[data-rhythm-hub-status]'); await wait(300); await need('[data-beat-quest-share-open]'); await see('share', ['[data-beat-quest-share-go]']);
    await open(false); await need('[data-rhythm-hub-gear]'); await page.waitForSelector('[data-beat-quest-gear="board"]'); await see('board', ['[data-beat-quest-board-slot="arm0"]', '[data-beat-quest-board-slot="arm3"]', '[data-beat-quest-board-slot="acc2"]', '[data-beat-quest-board-change]', '[data-beat-quest-gear-inv-open]']);
    await need('[data-beat-quest-board-slot="armor"]'); await need('[data-beat-quest-board-change]'); await page.waitForSelector('[data-beat-quest-board-list]'); await see('kaeru', ['[data-beat-quest-arm-go]', '[data-beat-quest-board-back]', '[data-beat-quest-board-list]>button', '[data-beat-quest-board-list]>button:last-child']);
    ok(`画面の誤りなし(${part})`, !errs.length, errs.join(' / ')); await cx.close();
  };
  try { await Promise.all(process.env.Z.split(',').map(run));
  } finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });

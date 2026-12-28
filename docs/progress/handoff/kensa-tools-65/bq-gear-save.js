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
    await open(true); await need('[data-rhythm-hub-gear]'); await page.waitForSelector('[data-beat-quest-gear="board"]', { timeout: 15000 }); await wait(500);
    const s0 = await snap(); ok(`持ち物を読めている(${part})`, s0.arms.length >= 8 && s0.gear.length >= 10, `武器 ${s0.arms.length}・防具とアクセ ${s0.gear.length}`);
    if (part === 1) {
    // 8つの枠: 付けられて、今と違う物を選んで付ける
    const slots = ['arm0', 'arm1', 'arm2', 'arm3', 'armor', 'acc0', 'acc1', 'acc2'], done = []; let now = s0, moved = 0;
    for (const id of slots) {
      await need(`[data-beat-quest-gear-slots] [data-beat-quest-board-slot="${id}"]`); await need('[data-beat-quest-board-change]'); await page.waitForSelector('[data-beat-quest-board-list]', { timeout: 5000 });
      const pick = await page.evaluate(() => { const l = [...document.querySelectorAll('[data-beat-quest-board-list]>button')]; for (const b of l) { if (b.classList.contains('no') || /今の装備/.test(b.innerText)) continue; b.click(); const own = /ライガー|スエゾー/.test(b.querySelector('small').innerText); return { name: b.querySelector('small').innerText.replace(/\s+/g, ' '), own }; } return null; });
      if (!pick) { done.push(`${id}: 候補なし`); await need('[data-beat-quest-board-back]'); continue; }
      await wait(150); await need('[data-beat-quest-arm-go]'); await page.waitForSelector('[data-beat-quest-gear-slots]', { timeout: 6000 }); await wait(250); const next = await snap(), change = next.wield !== now.wield || next.story !== now.story; if (pick.own) moved++;
      if (!change || !same(s0, next)) done.push(`${id}: ${pick.name} ${change ? '中身が変わった' : '付いていない'}`); now = next;
    }
    ok('8つの枠を全部付け替えても、持ち物の数と中身は同じ・2か所に付かない', !done.length, done.join(' / ')); ok('仲間が付けている物を移せた', moved > 0, `${moved}回`);
    await need('[data-beat-quest-gear-slots] [data-beat-quest-board-slot="arm1"]'); await need('[data-beat-quest-board-change]'); await need('[data-beat-quest-arm-off]'); await need('[data-beat-quest-arm-go]'); await wait(300);
    const off = await snap(); ok('外しても、持ち物から消えない', off.wield !== now.wield && same(s0, off)); now = off;
    // 持ち物の詳細の鍵
    await need('[data-beat-quest-gear-inv-open]'); await need('[data-beat-quest-gear-inv-arm="a5"]'); const l0 = await page.evaluate(() => !!BEAT_QUEST_STORE.get().arms.items.find((w) => w.uid === 'a5').lock); await need('[data-beat-quest-arm-detail-lock]'); await wait(300); const l1 = await page.evaluate(() => !!BEAT_QUEST_STORE.get().arms.items.find((w) => w.uid === 'a5').lock); ok('武器の詳細から鍵をかけられる', l0 !== l1 && same(s0, await snap()));
    // ステータス: 自分の技の付け外し・共有経験値
    await open(false); await need('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-status]', { timeout: 15000 }); await wait(500);
    const s1 = await snap(); ok('開き直しても、付け方と持ち物が同じ', s1.wield === now.wield && s1.story === now.story && same(s0, s1)); ok('ステータスの技は4つまで・戦いと同じ', await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), p = beatQuestFieldParty(s.party, s.starter), a = beatQuestArmTechSet(p, beatQuestEquipOf(s, true), 0).list.map((t) => t.name), b = [...document.querySelectorAll('[data-beat-quest-status-techs] .nm>b')].map((x) => x.textContent); return a.length <= 4 && a.join() === b.join(); }));
    await need('[data-beat-quest-status-who] button:nth-child(3)'); await need('[data-beat-quest-status-tech]'); await need('[data-beat-quest-tech-row][data-tech-from="own"]'); await need('[data-beat-quest-tech-toggle]'); await wait(300); const t1 = await snap(); ok('自分の技の付け外しが保存される', t1.techs !== s1.techs && same(s0, t1));
    await page.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].filter((b) => b.innerText.trim() === '閉じる').pop().click()); await wait(200); await need('[data-beat-quest-status-who] button:nth-child(1)'); await need('[data-beat-quest-share-open]'); await need('[data-beat-quest-share-go]'); await need('[data-beat-quest-share-yes]'); await wait(700);
    const e1 = await snap(), mine = await page.evaluate(() => BEAT_QUEST_STORE.get().party.members[0].exp); ok('共有経験値を振っても、経験値の合計は同じ', mine > 9040 && same(s0, e1), `${mine}`);
    await open(false); await need('[data-rhythm-hub-status]'); await wait(500); const s2 = await snap(); ok('もう1度開き直しても同じ', s2.techs === e1.techs && s2.wield === e1.wield && same(s0, s2)); const grew = s2.keys.split(',').filter((k) => k !== 'mh_beat_quest_tx_v2' /* 前からある、書き途中を守る控え */ && !s1.keys.split(',').includes(k)); ok('保存のキーは増えない', !grew.length, grew.join('・'));
    } else {
    // 続けて押した時・窓2つの時(ミハリの点検と同じ見方)。どちらの窓で決めても、持ち物の数と中身・経験値の合計は変わらない
    const board = async (who, slot) => { await open(!page.url().startsWith('http')); await need('[data-rhythm-hub-gear]'); await page.waitForSelector('[data-beat-quest-gear="board"]', { timeout: 15000 }); await wait(400); await need(`[data-beat-quest-gear-who] button:nth-child(${who})`); await need(`[data-beat-quest-gear-slots] [data-beat-quest-board-slot="${slot}"]`); await need('[data-beat-quest-board-change]'); await page.waitForSelector('[data-beat-quest-board-list]', { timeout: 5000 }); };
    const cands = () => page.evaluate(() => { document.querySelectorAll('[data-beat-quest-board-list]>button').forEach((b) => { const k = Object.keys(b).find((x) => x.startsWith('__reactFiber')); if (k) b.setAttribute('data-u65', b[k].key); }); return 0; }).then(() => page.evaluate(() => [...document.querySelectorAll('[data-u65]')].filter((b) => !b.classList.contains('no') && !/今の装備/.test(b.innerText)).map((b) => b.getAttribute('data-u65')))), mash = (q, n) => page.evaluate(([x, k]) => { for (let i = 0; i < k; i++) { const b = document.querySelector(x); if (b) b.click(); } }, [q, n]);

    const one = page, two = await fresh(); const say = () => page.evaluate(() => [...document.querySelectorAll('[role=alert],[data-beat-quest-gear="board"] .bad,[data-beat-quest-gear="board"] p')].map((e) => e.innerText.trim()).filter(Boolean).join('|').slice(0, 160));
    const sel = async (u) => { if (!(await cl(`[data-u65="${u}"]`))) throw new Error('候補が無い ' + u); await wait(150); };
    const freeOf = () => page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), c = BEAT_QUEST_GEAR_BAG.get(), r = beatQuestStoryEquipRead(s.storyEquipRaw, c), w = r.record ? Object.values(r.record.members).flatMap((x) => [x.armor, ...x.acc]) : []; return c.gear.items.filter((x) => !w.includes(x.uid) && !x.lock).map((x) => x.uid); });
    const who = (u) => page.evaluate((x) => { const s = BEAT_QUEST_STORE.get(), c = BEAT_QUEST_GEAR_BAG.get(), r = beatQuestStoryEquipRead(s.storyEquipRaw, c); return Object.entries((r.record && r.record.members) || {}).filter(([, v]) => [v.armor, ...v.acc].includes(x)).map(([k]) => k).join(); }, u);
    const SLOT = process.env.SLOT || 'armor';
    await board(1, SLOT); const a1 = await cands(); page = two; await board(2, SLOT); const a2 = await cands(); let X = a2.find((u) => a1.includes(u)); console.log('  候補', SLOT, a1.join(), '/', a2.join()); await sel(X); page = one; await sel(X); await need('[data-beat-quest-arm-go]'); await wait(500); const A1 = await snap(), h1 = await who(X);
    page = two; await cl('[data-beat-quest-arm-go]'); await wait(800); const msgA = await say(); page = one; await open(false); const A2 = await snap(), h2 = await who(X); ok('A 防具を窓2つで: 1か所だけ・持ち物は同じ', !!X && same(s0, A1) && same(s0, A2), `先 ${h1} → 後 ${h2} / 後の窓の文: ${msgA}`);
    // B 先の窓で分解した物を、後の窓で付ける
    page = two; await board(2, 'acc0'); const cB = await cands(), fr = await freeOf(), G = cB.find((u) => fr.includes(u)); await sel(G); page = one; const bagN = await page.evaluate(() => [BEAT_QUEST_GEAR_BAG.get().gear.items.length, BEAT_QUEST_STORE.get().farm.shard]);
    await need('[data-rhythm-hub-gear]'); await page.waitForSelector('[data-beat-quest-gear="board"]'); await need('[data-beat-quest-gear-inv-open]'); await wait(300);
    const opened = await page.evaluate(async (u) => { const it = BEAT_QUEST_GEAR_BAG.get().gear.items.find((x) => x.uid === u), b = [...document.querySelectorAll('[data-beat-quest-gear-inv-grid] button')]; for (const x of b) { x.click(); await new Promise((r) => setTimeout(r, 90)); const d = document.querySelector('[data-beat-quest-gear-detail]'); if (d && d.dataset.beatQuestGearDetail === it.base && document.querySelector('[data-beat-quest-gear-discard]:not([disabled])')) return it.base; const c = [...document.querySelectorAll('[role=dialog] button')].find((y) => /閉じる/.test(y.innerText || y.ariaLabel || '')); if (c) c.click(); await new Promise((r) => setTimeout(r, 60)); } return ''; }, G);
    if (opened) { await mash('[data-beat-quest-gear-discard]', 1); await wait(120); await mash('[data-beat-quest-gear-discard]', 4); await wait(600); } const B1 = await page.evaluate(() => BEAT_QUEST_GEAR_BAG.get().gear.items.map((x) => x.uid)), gone = fr.concat(cB).filter((u, i, a) => a.indexOf(u) === i && !B1.includes(u));
    const sB = await snap(); ok('B 分解を続けて押しても、減るのは1つ', !!opened && s0.gear.length - sB.gear.length === 1 && !sB.lost.length, `${s0.gear.length} → ${sB.gear.length}・消えた ${gone}`);
    page = two; if (gone[0] && gone[0] !== G && cB.includes(gone[0])) await sel(gone[0]); await cl('[data-beat-quest-arm-go]'); await wait(800); const msgB = await say(), B2 = await snap(); ok('B 分解済みの物は、古い窓からは付かない', !B2.lost.length && !B2.twice.length && B2.gear.length === sB.gear.length && B2.gear.join() === sB.gear.join(), `文: ${msgB}`);
    // C 保存に書けない時(装備・共有経験値)
    page = two; await board(1, 'acc1'); const cC = await cands(), rC = await freeOf(), Y = cC.find((u) => rC.includes(u)); await sel(Y); const C0 = await snap(), raw0 = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /beat_quest/.test(k)).sort()));
    await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/beat_quest/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return window.__set.call(this, k, v); }; }); await cl('[data-beat-quest-arm-go]'); await wait(900); const msgC = await say(), C1 = await snap(), raw1 = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /beat_quest/.test(k)).sort()));
    ok('C 書けない時は、画面も保存も前のまま・文が出る', C1.story === C0.story && raw0 === raw1 && /保存できません/.test(msgC), msgC); await page.evaluate(() => { Storage.prototype.setItem = window.__set; }); await cl('[data-beat-quest-arm-go]'); await wait(700); const C2 = await snap(); ok('C 書けるようになったら、もう一度押して付く', C2.story !== C0.story && !C2.lost.length && !C2.twice.length);
    const share = async () => { await open(false); await need('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-status]'); await wait(400); await need('[data-beat-quest-status-who] button:nth-child(3)'); await need('[data-beat-quest-share-open]'); await need('[data-beat-quest-share-go]'); await page.waitForSelector('[data-beat-quest-share-yes]'); };
    await share(); const D0 = await snap(); await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/beat_quest/.test(k)) throw new DOMException('full', 'QuotaExceededError'); return window.__set.call(this, k, v); }; }); await cl('[data-beat-quest-share-yes]'); await wait(900); const D1 = await snap(), msgD = await page.evaluate(() => [...document.querySelectorAll('[role=alert]')].map((e) => e.innerText).join('|')); await open(false); const D2 = await snap(); ok('D 共有経験値が書けない時・開き直しても、合計は同じ', D0.exp === D1.exp && D0.exp === D2.exp, `${D0.exp}/${D1.exp}/${D2.exp} 文: ${msgD}`);
    // E 自分の技の付け外しを続けて
    await need('[data-rhythm-hub-status]'); await wait(400); await need('[data-beat-quest-status-who] button:nth-child(3)'); await need('[data-beat-quest-status-tech]'); await need('[data-beat-quest-tech-row][data-tech-from="own"]'); await mash('[data-beat-quest-tech-toggle]', 7); await wait(600); const E1 = await snap(); await open(false); const E2 = await snap(); ok('E 技の付け外しを7回続けても、開き直しと同じ', E1.techs === E2.techs && !E2.lost.length, E2.techs.slice(0, 120));
    }
    ok(`画面の誤りなし(${part})`, !errs.length, errs.join(' / ')); await cx.close();
  };
  try { await Promise.all([run(2)]);
  } finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });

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
    { const Z = require('../boot/quiet-boot-seed'); for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await p.addInitScript(Z[f]()); } // ほかの遊びのお話・知らせを上に出さない
    await p.addInitScript(fn('INIT'), require('../boot/quiet-boot-seed').beatQuestTutorialIds()); await p.addInitScript(fn('SEED')); await p.addInitScript(fn('SEED_ARMS'), 'full');
    await p.addInitScript(() => { // 2回目の読み込みでは書かない(保存した物を読み直すため)
      if (localStorage.getItem('_seeded')) return; localStorage.setItem('_seeded', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = [1, 2, 3, 4, 5, 6, 7, 8];
      put('mh_beat_quest_open_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_open_party_v2', { members: [{ sp: 'Mocchi', exp: 9040 }, { sp: 'Tiger', exp: 15040 }, { sp: 'Suezo', exp: 12040 }] });
      put('mh_beat_quest_open_farm_v1', { v: 1, exp: 12000, shard: 214, owed: [] }); put('mh_beat_quest_open_wield_v3', { Mocchi: ['a1', null, null, null], Tiger: ['a8', 'a3', null, null], Suezo: ['a5', null, null, null] }); put('mh_beat_quest_open_guide_v1', { v: 1, stop: true });
    });
    return p; }; page = await fresh();
    const wait = (ms) => page.waitForTimeout(ms), cl = (q) => page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); return !!b; }, q);
    const need = async (q) => { await page.waitForSelector(q, { timeout: 8000 }); if (!(await cl(q))) throw new Error(`押せない: ${q}`); await wait(180); };
    const toList = async () => { if (!await page.$('[data-beat-quest-board-list]')) await need('[data-beat-quest-board-change]'); }; // 空の枠は1回で選ぶ画面が開く。付いている枠は、紙の「替える」から(2026-12-29)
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
      await need(`[data-beat-quest-gear-slots] [data-beat-quest-board-slot="${id}"]`); await toList(); await page.waitForSelector('[data-beat-quest-board-list]', { timeout: 5000 });
      const pick = await page.evaluate(() => { const l = [...document.querySelectorAll('[data-beat-quest-board-list]>button')]; for (const b of l) { if (b.classList.contains('no') || /今の装備/.test(b.innerText)) continue; b.click(); const own = /ライガー|スエゾー/.test(b.querySelector('small').innerText); return { name: b.querySelector('small').innerText.replace(/\s+/g, ' '), own }; } return null; });
      if (!pick) { done.push(`${id}: 候補なし`); await need('[data-beat-quest-board-back]'); continue; }
      await wait(150); await need('[data-beat-quest-arm-go]'); await page.waitForSelector('[data-beat-quest-gear-slots]', { timeout: 6000 }); await wait(250); const next = await snap(), change = next.wield !== now.wield || next.story !== now.story; if (pick.own) moved++;
      if (!change || !same(s0, next)) done.push(`${id}: ${pick.name} ${change ? '中身が変わった' : '付いていない'}`); now = next;
    }
    ok('8つの枠を全部付け替えても、持ち物の数と中身は同じ・2か所に付かない', !done.length, done.join(' / ')); ok('仲間が付けている物を移せた', moved > 0, `${moved}回`);
    await need('[data-beat-quest-gear-slots] [data-beat-quest-board-slot="arm1"]'); await toList(); await need('[data-beat-quest-arm-off]'); await need('[data-beat-quest-arm-go]'); await wait(300);
    const off = await snap(); ok('外しても、持ち物から消えない', off.wield !== now.wield && same(s0, off)); now = off;
    // 装備できない物は、理由を言う
    await need('[data-beat-quest-gear-slots] [data-beat-quest-board-slot="arm0"]'); await toList(); const no = await page.evaluate(async () => { const b = document.querySelector('.bqgb-c.no'); if (!b) return 'なし'; b.click(); await new Promise((r) => setTimeout(r, 150)); return (document.querySelector('[data-beat-quest-board-no]') || { innerText: '' }).innerText.replace(/\s+/g, ''); }); ok('装備できない物は、理由を言う', /使えない|装備している|1本まで/.test(no), no); await need('[data-beat-quest-board-back]');
    // 背の低い画面でも、「替える」「持ち物」「育てる」が画面の中にあって押せる(click() は画面の外の物も押せてしまうので、場所で見る)
    const out = []; for (const [w, h] of [[390, 664], [375, 553], [360, 560], [346, 568], [360, 640], [375, 667], [320, 568], [568, 320], [667, 331], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await wait(350); for (const id of ['arm0', 'armor', 'acc0']) { await cl(`[data-beat-quest-gear-slots] [data-beat-quest-board-slot="${id}"]`); await wait(60);
      const r = await page.evaluate(() => { const bad = []; for (const [n, q] of [['替える', '[data-beat-quest-board-change]'], ['持ち物', '[data-beat-quest-board-act="bag"]'], ['育てる', '[data-beat-quest-board-act="grow"]']]) { const e = document.querySelector(q), x = e && e.getBoundingClientRect(); if (!x) { bad.push(`${n}が無い`); continue; } const at = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); if (x.bottom > innerHeight || x.top < 0) bad.push(`${n}が ${Math.round(x.bottom - innerHeight)}px 外`); else if (!e.contains(at)) bad.push(`${n}の上に物がかぶる`); if (x.height < 44) bad.push(`${n}が低い`); }
        const f = document.querySelector('.bqgb-f'); if (f.scrollHeight - f.clientHeight > 1) bad.push('枠の中身があふれる'); for (const e of document.querySelectorAll('[data-beat-quest-gear-who] button span')) if (e.scrollWidth - e.clientWidth > 1) { bad.push('仲間の名前が切れる'); break; } return bad; }); if (r.length) out.push(`${w}x${h} ${id}: ${r.join('・')}`); } }
    await page.setViewportSize({ width: 844, height: 390 }); await wait(350); ok('背の低い画面でも、下のボタンが画面の中にある', !out.length, out.join(' / '));
    // 持ち物の詳細の鍵
    await need('[data-beat-quest-gear-inv-open]'); await need('[data-beat-quest-gear-inv-arm="a5"]'); const l0 = await page.evaluate(() => !!BEAT_QUEST_STORE.get().arms.items.find((w) => w.uid === 'a5').lock); await need('[data-beat-quest-arm-detail-lock]'); await wait(300); const l1 = await page.evaluate(() => !!BEAT_QUEST_STORE.get().arms.items.find((w) => w.uid === 'a5').lock); ok('武器の詳細から鍵をかけられる', l0 !== l1 && same(s0, await snap()));
    // 武器の名前と色: 決めた物が残り、開き直しても同じ。空で元の名前に戻る。ほかの武器は変わらない
    const armOf = () => page.evaluate(() => { const s = BEAT_QUEST_STORE.get().arms.items, w = s.find((x) => x.uid === 'a5'); return { nick: w.nick || '', dye: (w.dye || []).join(), lock: !!w.lock, name: beatQuestArmItemName(w), base: beatQuestArmBaseName(w), rest: JSON.stringify(s.filter((x) => x.uid !== 'a5').map(({ isNew, ...x }) => x)) }; }), a0 = await armOf();
    await need('[data-beat-quest-arm-detail-name]'); await page.fill('[data-beat-quest-arm-nick]', 'ほしの音'); await need('[data-beat-quest-arm-look-ok]'); await page.waitForSelector('[data-beat-quest-arm-detail-dye]', { timeout: 5000 }); await need('[data-beat-quest-arm-detail-dye]'); await page.waitForSelector('[data-dye-tabs]', { timeout: 5000 }); await page.evaluate(() => [...document.querySelectorAll('[data-dye-sheet] button')].find((b) => b.innerText.trim() === '青').click()); await wait(300); await need('[data-beat-quest-arm-look-ok]'); await wait(500);
    const a1 = await armOf(), drawn = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-arm-detail] img.wart')].some((x) => x.src.startsWith('blob:') && x.naturalWidth > 0)); ok('武器の名前と色を変えられる(ほかの武器は変わらない・鍵がかかる)', a1.nick === 'ほしの音' && a1.name === 'ほしの音' && a1.dye.startsWith('blue') && a1.lock && a1.rest === a0.rest && drawn, JSON.stringify({ ...a1, rest: '' }) + drawn);
    await open(false); const a2 = await armOf(); ok('開き直しても、名前と色が残る', a2.nick === a1.nick && a2.dye === a1.dye && a2.rest === a1.rest);
    await page.evaluate(() => beatQuestArmSetLook('a5', { nick: '', dye: [null, null] })); const a3 = await armOf(); ok('空で決めると、元の名前と色に戻る', a3.nick === '' && a3.dye === '' && a3.name === a0.base);
    const s0look = s0; s0look.arms = (await snap()).arms;
    // ステータス: 自分の技の付け外し・共有経験値
    await open(false); await need('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-status]', { timeout: 15000 }); await wait(500);
    const s1 = await snap(); ok('開き直しても、付け方と持ち物が同じ', s1.wield === now.wield && s1.story === now.story && same(s0, s1)); ok('ステータスの技は4つまで・戦いと同じ', await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), p = beatQuestFieldParty(s.party, s.starter), a = beatQuestArmTechSet(p, beatQuestEquipOf(s, true), 0).list.map((t) => t.name), b = [...document.querySelectorAll('[data-beat-quest-status-techs] .nm>b')].map((x) => x.textContent); return a.length <= 4 && a.join() === b.join(); }));
    await need('[data-beat-quest-status-who] button:nth-child(3)'); await need('[data-beat-quest-status-tech]'); await need('[data-beat-quest-tech-row][data-tech-from="own"]'); await need('[data-beat-quest-tech-toggle]'); await wait(300); const t1 = await snap(); ok('自分の技の付け外しが保存される', t1.techs !== s1.techs && same(s0, t1));
    await page.evaluate(() => [...document.querySelectorAll('[role=dialog] button')].filter((b) => b.innerText.trim() === '閉じる').pop().click()); await wait(200); await need('[data-beat-quest-status-who] button:nth-child(1)'); await need('[data-beat-quest-share-open]'); await need('[data-beat-quest-share-go]'); await need('[data-beat-quest-share-yes]'); await wait(700);
    const e1 = await snap(), mine = await page.evaluate(() => BEAT_QUEST_STORE.get().party.members[0].exp); ok('共有経験値を振っても、経験値の合計は同じ', mine > 9040 && same(s0, e1), `${mine}`);
    await open(false); await need('[data-rhythm-hub-status]'); await wait(500); const s2 = await snap(); ok('もう1度開き直しても同じ', s2.techs === e1.techs && s2.wield === e1.wield && same(s0, s2)); const grew = s2.keys.split(',').filter((k) => k !== 'mh_beat_quest_open_tx_v2' /* 前からある、書き途中を守る控え */ && !k.startsWith('mh_assistant_') /* HOME にいる間に助手どうしが話し出すと、前からある助手のキーが初めて書かれる。この画面は助手のキーに触らない */ && !s1.keys.split(',').includes(k)); ok('保存のキーは増えない', !grew.length, grew.join('・'));
    } else {
    // 続けて押した時・窓2つの時(ミハリの点検と同じ見方)。どちらの窓で決めても、持ち物の数と中身・経験値の合計は変わらない
    const board = async (who, slot) => { await open(!page.url().startsWith('http')); await need('[data-rhythm-hub-gear]'); await page.waitForSelector('[data-beat-quest-gear="board"]', { timeout: 15000 }); await wait(400); await need(`[data-beat-quest-gear-who] button:nth-child(${who})`); await need(`[data-beat-quest-gear-slots] [data-beat-quest-board-slot="${slot}"]`); await toList(); await page.waitForSelector('[data-beat-quest-board-list]', { timeout: 5000 }); };
    const cands = () => page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-arm-candidate]')].filter((b) => !b.classList.contains('no') && !/今の装備/.test(b.innerText)).map((b) => b.dataset.beatQuestArmCandidate)), mash = (q, n) => page.evaluate(([x, k]) => { for (let i = 0; i < k; i++) { const b = document.querySelector(x); if (b) b.click(); } }, [q, n]);
    await board(1, 'arm0'); const w0 = await snap(), c1 = await cands(); await need(`[data-beat-quest-arm-candidate="${c1[0]}"]`); await mash('[data-beat-quest-arm-go]', 4); await wait(30); await mash('[data-beat-quest-arm-go]', 3); await wait(500);
    const m1 = await snap(); ok('「装備する」を続けて押しても、1回の付け替えと同じ', m1.wield !== w0.wield && same(s0, m1));
    const share = async () => { await open(!page.url().startsWith('http')); await need('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-status]', { timeout: 15000 }); await wait(400); await need('[data-beat-quest-status-who] button:nth-child(3)'); await need('[data-beat-quest-share-open]'); await need('[data-beat-quest-share-go]'); await page.waitForSelector('[data-beat-quest-share-yes]', { timeout: 5000 }); };
    const left = () => page.evaluate(() => BEAT_QUEST_STORE.get().farm.exp), one = page, two = await fresh(), f0 = await left();
    await share(); page = two; await share(); page = one; await mash('[data-beat-quest-share-yes]', 5); await wait(700); const f1 = await left(), m2 = await snap(); ok('共有経験値の「はい」を続けて押しても、1回ぶんだけ', f1 < f0 && f1 >= 0 && same(s0, m2), `${f0} → ${f1}`);
    page = two; await mash('[data-beat-quest-share-yes]', 2); await wait(900); const m3 = await snap(), f2 = await left(); page = one; await open(false); const m4 = await snap(); ok('窓2つで共有経験値を振っても、経験値の合計は同じ', f2 >= 0 && same(s0, m3) && same(s0, m4), `${f1} → ${f2}`);
    // 同じ武器を、先の窓でモッチーへ・後の窓でライガーへ
    await board(1, 'arm0'); const l1b = await cands(); page = two; await board(2, 'arm0'); const both = (await cands()).find((u) => l1b.includes(u)); await need(`[data-beat-quest-arm-candidate="${both}"]`); page = one; await need(`[data-beat-quest-arm-candidate="${both}"]`); await need('[data-beat-quest-arm-go]'); await wait(500); const t0 = await snap();
    page = two; await cl('[data-beat-quest-arm-go]'); await wait(700); page = one; await open(false); const t2 = await snap(); page = two; await open(false); const t3 = await snap(); ok('窓2つで同じ武器を付けても、1か所だけ・持ち物は同じ', !!both && same(s0, t0) && same(s0, t2) && t2.wield === t3.wield, both);
    }
    ok(`画面の誤りなし(${part})`, !errs.length, errs.join(' / ')); await cx.close();
  };
  try { await Promise.all([run(1), run(2)]);
  } finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });

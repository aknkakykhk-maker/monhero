#!/usr/bin/env node
// お正月イベント(1/1 0:00〜1/8 3:59)のお話 → おみくじ → バフの表 → HOME の帯 を、本物の画面で通しで確かめる(2026-12-28)。
//   node tools/boot/newyear-omikuji-browser-check.js            … 縦390・横844・縦320・縦360×640・横667・横640・横568 を順に4つずつ
//   SHOT_DIR=<置き場> [SIZES=tate,yoko,s320] [SCALE=2] [FORTUNE=daikichi] … 写真も残す(FORTUNE は、その運勢が出るまで乱数を固定)
// 見るもの: ①お話が自動で流れ、飛ばしても引ける ②結果は紙が開く前に保存されている ③バフの表が6行・画面からはみ出さない
//   ④開き直しても同じ結果で、もう引けない・お話もくり返さない ⑤帯から見返せる ⑥1/8 4:00 を過ぎたら帯が消え、保存は残る ⑦12/31 は何も出ない ⑧期間の後のお話の読み直し(自分の紙と一言・引いていない人と読めない人は1行) ⑨あとで引く ⑩期間の途中ではじめた人 ⑪箱の所からも出られる(書けない時・期間が終わった時)
// 外の網は全部切る(本番のサーバーには何も送らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot');
const ROOT = path.resolve(__dirname, '..', '..'), DIR = process.env.SHOT_DIR || '', KEY = 'mh_newyear_2027_v1';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SIZES = { tate: [390, 844], yoko: [844, 390], s320: [320, 568], t640: [360, 640], y667: [667, 375], y640: [640, 360], y568: [568, 320] };
let bad = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === '' ? '' : ` — ${detail}`}`); if (!ok) bad++; };
(async () => {
  const { chromium } = require('playwright');
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  if (DIR) fs.mkdirSync(DIR, { recursive: true });
  const one = async (size) => {
    const [w, h] = SIZES[size];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: Number(process.env.SCALE || 1), serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
    await ctx.addInitScript(() => {
      const iso = localStorage.getItem('__at') || '2027-01-01T09:00:00+09:00', off = Date.parse(iso) - Date.now(), RD = Date;
      window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
      if (localStorage.getItem('__ready')) return;
      localStorage.setItem('__ready', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 1234567);
      ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1'].forEach((k) => put(k, true));
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mocchi']);
    });
    // 種は毎回「見た」を書き直すので、1回目の起動だけに効かせる(お正月のお話だけは見ていない事にする)
    const once = (s) => ({ content: `if(!localStorage.getItem('__seeded')){${s.content}}` });
    await ctx.addInitScript(once(seeds.eventStorySeed({ except: ['newyear_2027'] })));
    await ctx.addInitScript(once(seeds.oneTimeNoticeSeed())); await ctx.addInitScript(once(seeds.updateNoticeSeed()));
    await ctx.addInitScript(() => localStorage.setItem('__seeded', '1'));
    const page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
    const shot = async (name) => { if (DIR) await page.screenshot({ path: path.join(DIR, `${size}-${name}.jpg`), type: 'jpeg', quality: 88 }); };
    const saved = () => page.evaluate((k) => localStorage.getItem(k), KEY);
    const boot = async () => { await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await passBoot(page, { timeout: 90000 }); };
    // 画面の外へ出た・枠で切れた字が無いか
    const fit = (sel) => page.evaluate((s) => { const root = document.querySelector(s); if (!root) return ['無い']; const W = innerWidth, H = innerHeight, out = [];
      for (const e of root.querySelectorAll('button,p,strong,span,em,h2,b,dd,dt,small')) { const r = e.getBoundingClientRect(); if (!r.width || !(e.textContent || '').trim()) continue;
        if (r.left < -1 || r.right > W + 1) out.push(`横: ${e.textContent.slice(0, 14)}`); else if (!e.closest('.nyo-buffs') && (r.top < -1 || r.bottom > H + 1)) out.push(`縦: ${e.textContent.slice(0, 14)}`);
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible') out.push(`切れ: ${e.textContent.slice(0, 14)}`); } return [...new Set(out)].slice(0, 4); }, sel);
    const fitOk = async (name, sel) => { const r = await fit(sel); check(`${size} ${name}: 字がはみ出さない`, r.length === 0, r.join(' / ')); };
    try {
      await boot();
      await page.locator('[data-event-story="newyear_2027"]').waitFor({ timeout: 40000 }).then(() => check(`${size} ①お話が自動で流れる`, true), () => check(`${size} ①お話が自動で流れる`, false));
      await page.waitForTimeout(2600); await shot('1-story');
      const tap = await page.evaluate(() => { const b = document.querySelector('[data-event-story] [data-newyear-close]'); if (!b) return 'スキップが無い'; const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.width < 44 || r.height < 44 || r.right > innerWidth || r.top < 0 ? '小さい・画面の外' : b.contains(e) ? '' : `上に ${e && e.className}`; });
      const told = await page.locator('[data-newyear-line]').innerText(); check(`${size} ①スキップが押せて、場面の説明の行が出る`, tap === '' && told.replace(/\s/g, '').includes('元日の朝。'), `${tap} / ${told.slice(0, 40)}`);
      check(`${size} お話のあいだは、まだ引いていない`, (await saved()) === null);
      await page.getByRole('button', { name: 'スキップ' }).first().click();
      const nyo = (p) => page.locator(`[data-newyear-omikuji="${p}"]`);
      await nyo('ask').waitFor({ timeout: 8000 }); await page.waitForTimeout(500); await shot('2-ask'); await fitOk('選ぶ所', '[data-newyear-omikuji]');
      if (size === 'tate') { // ⑨「あとで引く」: 何も書かず HOME へ。帯が「おみくじを引く」になり、開き直してもお話はくり返さず、帯から引ける
        await page.locator('[data-newyear-close]').click(); await page.locator('[data-home-newyear="ready"]').waitFor({ timeout: 15000 }); await page.waitForTimeout(700); await shot('2-later');
        await boot(); await page.locator('[data-home-newyear="ready"]').waitFor({ timeout: 40000 }); await page.waitForTimeout(2500);
        check('⑨あとで引く: 何も書かない・開き直してもお話はくり返さない', (await saved()) === null && (await page.locator('[data-event-story="newyear_2027"]').count()) === 0);
        await page.locator('[data-home-newyear="ready"]').click(); await nyo('ask').waitFor({ timeout: 8000 }); check('⑨あとで引く: 帯から引ける', true);
      }
      for (const n of [2, 0]) { await page.locator(`[data-newyear-option="${n}"]`).click(); await nyo('react').waitFor(); if (n === 2) { await page.waitForTimeout(300); await shot('3-react'); } await page.locator('[data-newyear-line]').click(); }
      await nyo('box').waitFor(); await shot('4-box');
      // ⑪ 箱の所からも出られる(端末に書けない時・箱まで来てから期間が終わった時に、行き止まりにならない)
      check(`${size} ⑪箱の所に「あとで引く」がある`, (await page.locator('[data-newyear-close]').innerText()) === 'あとで引く');
      if (size === 's320') {
        await page.evaluate(() => { window.__set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).includes('newyear')) throw new Error('QuotaExceededError'); return window.__set.call(this, k, v); }; });
        await page.locator('[data-newyear-shake]').click(); await page.getByRole('alert').waitFor({ timeout: 8000 }); await shot('4-ng');
        check('⑪書けない時: 結果を見せず、もう一度振れて、出口もある', (await saved()) === null && (await nyo('box').count()) === 1 && (await page.locator('[data-newyear-shake]').innerText()) === 'もう一度振る' && (await page.locator('[data-newyear-close]').count()) === 1);
        await page.evaluate(() => { Storage.prototype.setItem = window.__set; });
      }
      if (size === 'yoko') {
        await page.evaluate(() => { const D = window.Date, gap = Date.parse('2027-01-08T04:00:30+09:00') - D.now(); window.__D = D; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + gap); } static now() { return D.now() + gap; } }; });
        await page.locator('[data-newyear-shake]').click(); await page.getByRole('alert').waitFor({ timeout: 8000 }); await shot('4-over');
        check('⑪箱まで来てから期間が終わった時: 書かず、「閉じる」だけで出られる', (await saved()) === null && (await page.locator('[data-newyear-shake]').count()) === 0 && (await page.locator('[data-newyear-over]').innerText()) === '閉じる' && (await page.locator('[data-newyear-close]').innerText()) === '閉じる');
        await page.locator('[data-newyear-over]').click(); await page.waitForTimeout(300); check('⑪閉じたら HOME へ戻る', (await page.locator('[data-newyear-omikuji]').count()) === 0);
        await page.evaluate(() => { window.Date = window.__D; }); await boot(); await page.locator('[data-home-newyear="ready"]').click({ timeout: 40000 }); await nyo('ask').waitFor();
        for (const n of [0, 0]) { await page.locator(`[data-newyear-option="${n}"]`).click(); await nyo('react').waitFor(); await page.locator('[data-newyear-line]').click(); }
        await nyo('box').waitFor();
      }
      if (process.env.FORTUNE) await page.evaluate((id) => { const i = ['daikyo', 'kyo', 'suekichi', 'shokichi', 'chukichi', 'kichi', 'daikichi'].indexOf(id); const v = [.03, .1, .25, .5, .75, .9, .97][i]; Math.random = () => v; }, process.env.FORTUNE);
      check(`${size} ②振る前は保存が無い`, (await saved()) === null);
      await page.locator('[data-newyear-shake]').click(); await nyo('shake').waitFor(); await page.waitForTimeout(300); await shot('5-shake');
      await nyo('stick').waitFor({ timeout: 6000 }); const first = await saved();
      check(`${size} ②紙が開く前に保存されている`, !!first && !!JSON.parse(first).fortune, first);
      await page.waitForTimeout(1100); await shot('6-stick');
      await nyo('paper').waitFor({ timeout: 6000 }); const slip = page.locator('[data-newyear-paper]'), full = page.locator('[data-newyear-paper-all]');
      await page.waitForTimeout(700); if (DIR) { await shot('7-paper-a'); await page.waitForTimeout(1500); await shot('7-paper-b'); }
      check(`${size} 紙: 浮かび終わるまでボタンは出ない`, (await full.count()) === 0 && !(await page.locator('[data-newyear-next]').isVisible())); await slip.click({ position: { x: 60, y: 60 } });
      await full.waitFor({ timeout: 1500 }).then(() => check(`${size} 紙: 押したら全部出る`, true), () => check(`${size} 紙: 押したら全部出る`, false)); check(`${size} 紙: 押した時は、紙も開き終えた形になる`, await page.evaluate(() => getComputedStyle(document.querySelector('.nyo-slip-paper')).clipPath === 'none' && getComputedStyle(document.querySelector('.nyo-flap')).display === 'none')); await page.waitForTimeout(900); await shot('7-paper');
      const paper = await page.locator('[data-newyear-paper]').getAttribute('data-newyear-paper');
      const paperNo = await page.locator('[data-newyear-paper]').getAttribute('data-newyear-paper-no');
      check(`${size} ②紙の運勢と番号が保存と同じ`, paper === JSON.parse(first).fortune && paperNo === String(JSON.parse(first).no), `${paper} ${paperNo} / ${first}`);
      await page.locator('[data-newyear-next]').click(); await nyo('buffs').waitFor(); await page.waitForTimeout(400); await shot('8-buffs');
      check(`${size} ③バフは6行`, (await page.locator('[data-newyear-buff]').count()) === 6); await fitOk('バフの表', '[data-newyear-omikuji]');
      await page.locator('[data-newyear-next]').click(); await nyo('talk').waitFor(); await page.waitForTimeout(400); await shot('9-talk');
      for (let i = 0; i < 14 && await nyo('talk').count(); i++) { await fitOk(`締め${i + 1}`, '.nyo-say'); if (i === 5) await shot('10-closing'); await page.locator('[data-newyear-line]').click(); await page.waitForTimeout(120); }
      check(`${size} 締めのあとは HOME`, (await page.locator('[data-newyear-omikuji]').count()) === 0);
      await page.waitForTimeout(1500);
      const band = page.locator(`[data-home-newyear="${paper}"]`); check(`${size} ⑤HOME の帯に運勢が出る`, (await band.count()) === 1); await shot('11-home');
      await band.click(); await nyo('view').waitFor({ timeout: 5000 }); check(`${size} ⑤帯から見返せる(引く画面ではない)`, true); await shot('11-view');
      await page.locator('[data-newyear-paper-again]').click(); check(`${size} ⑤同じ紙を見返せる`, (await full.getAttribute('data-newyear-paper-no')) === paperNo); await page.locator('[data-newyear-next]').click(); await nyo('view').waitFor({ timeout: 5000 }); await page.locator('[data-newyear-next]').click();
      // ミッションの画面: バフの印と残り
      await page.getByRole('button', { name: /ミッション/ }).first().click(); await page.locator('[data-mission-newyear]').first().waitFor({ timeout: 15000 }); await page.waitForTimeout(700); await shot('12-mission');
      const notes = await page.locator('[data-mission-newyear]').allTextContents();
      check(`${size} ミッションにバフの印と「あと」が出る`, notes.length >= 4 && notes.some((t) => /目標\d+→\d+・ごほうび[\d.]+倍・あと\d+/.test(t)), notes.join(' / '));
      const wide = await page.evaluate(() => [...document.querySelectorAll('[data-mission-newyear]')].filter((e) => { const box = e.closest('article').getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth || [...e.children].some((c) => c.scrollWidth > c.clientWidth + 1 || c.getBoundingClientRect().right > box.right + 1); }).map((e) => `${e.textContent}(幅${e.clientWidth}・中身${e.scrollWidth}・${[...e.children].map((c) => `${c.scrollWidth}/${c.clientWidth}`).join(' ')})`)); check(`${size} ミッションの印がはみ出さない`, wide.length === 0, wide.join(' / '));
      // ④ 開き直し
      await boot(); await page.locator(`[data-home-newyear="${paper}"]`).waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
      check(`${size} ④開き直しても同じ結果・お話は流れない`, (await saved()) === first && (await page.locator('[data-event-story="newyear_2027"]').count()) === 0);
      // ⑧ 期間が終わった後のお話の読み直し(イベント回想): 自分の紙と助手の一言。運勢が読めない人・引いていない人は1行のまま。どれも引かず、書かない
      const replay = async (value, name) => {
        await page.evaluate(([k, v]) => { localStorage.setItem('__at', '2027-01-20T12:00:00+09:00'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); const s = JSON.parse(localStorage.getItem('mh_rhythm_event_story_v1') || '[]'); if (!s.includes('newyear_2027')) localStorage.setItem('mh_rhythm_event_story_v1', JSON.stringify([...s, 'newyear_2027'])); }, [KEY, value]);
        await boot(); await page.locator('.mh-home-scene').waitFor({ timeout: 40000 }); // 期間の後の起動で出る助手のアドバイスなどは閉じてから進む
        for (let i = 0; i < 6; i++) { await page.waitForTimeout(700); const x = page.getByRole('button', { name: /^(閉じる|あとで|OK)$/ }); if (await x.count()) await x.first().click({ timeout: 2000 }).catch(() => {}); }
        await page.locator('.mh-home-player').first().click({ timeout: 10000 });
        await page.getByRole('button', { name: /思い出|イベント回想/ }).first().click(); await page.locator('[data-event-replay-genre="event"]').click(); await page.locator('[data-event-replay-group="newyear"]').click(); await page.locator('[data-event-replay-open="newyear_2027"]').click();
        const story = page.locator('[data-event-story="newyear_2027"]'); await story.waitFor({ timeout: 8000 }); const said = []; let slips = 0, buffs = 0;
        for (let i = 0; i < 260 && await story.count(); i++) {
          if (await slip.count()) { slips++; check(`${size} ⑧${name}: 紙は保存と同じ`, `${await slip.getAttribute('data-newyear-paper')} ${await slip.getAttribute('data-newyear-paper-no')}` === `${paper} ${paperNo}`); await slip.click({ position: { x: 60, y: 60 } }); await full.waitFor(); await shot('13-replay-paper'); await page.locator('[data-newyear-next]').click(); }
          else { said.push(await page.locator('[data-newyear-line] p').innerText().catch(() => '')); if (slips && said.length && !said.shot) { said.shot = 1; await page.waitForTimeout(250); await shot('14-replay-talk'); } await page.locator('[data-newyear-line]').click().catch(() => {}); }
          buffs += await page.locator('[data-newyear-buffs],[data-newyear-option]').count(); await page.waitForTimeout(30);
        }
        return { slips, buffs, text: said.join('\n').replace(/\s/g, ''), kept: (await saved()) === value };
      };
      const ONE = 'みんなに見守られて、最後の1本が出てきた', END = '本年も、どうぞよろしく';
      if (size === 'yoko') { const r = await replay(first, '引いた人'); check('⑧引いた人の読み直し: 自分の紙が1回・選び方とバフの表は出ない・締めまで・書き直さない', r.slips === 1 && r.buffs === 0 && !r.text.includes(ONE) && r.text.includes(END) && r.kept, JSON.stringify({ ...r, text: r.text.slice(-200) })); }
      if (size === 's320') for (const [v, name] of [[null, '引いていない人'], ['{"fortune":"zzz"}', '運勢が読めない人'], ['{こわれた', '字が壊れている人']]) { const r = await replay(v, name); check(`⑧${name}の読み直し: 1行の場面のまま・書き直さない`, r.slips === 0 && r.buffs === 0 && r.text.includes(ONE) && r.text.includes(END) && r.kept, JSON.stringify({ ...r, text: r.text.slice(-120) })); }
      if (size === 'tate') {
        await page.evaluate(() => localStorage.setItem('__at', '2027-01-08T04:00:30+09:00'));
        await boot(); await page.locator('.mh-home-scene').waitFor({ timeout: 40000 }); await page.waitForTimeout(2500);
        check('⑥1/8 4:00 を過ぎたら帯が消え、保存は残る', (await page.locator('[data-home-newyear]').count()) === 0 && (await saved()) === first);
        await page.evaluate((k) => { localStorage.setItem('__at', '2026-12-31T23:50:00+09:00'); localStorage.removeItem(k); }, KEY);
        await boot(); await page.locator('.mh-home-scene').waitFor({ timeout: 40000 }); await page.waitForTimeout(2500);
        // ⑩ 期間の途中(1/5)にはじめて遊ぶ人: はじめての説明にお正月のお話が割り込まず、何も書かれない
        await page.evaluate(() => { localStorage.clear(); localStorage.setItem('__ready', '1'); localStorage.setItem('__seeded', '1'); localStorage.setItem('__at', '2027-01-05T12:00:00+09:00'); });
        await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await passBoot(page, { timeout: 60000 }).catch(() => {}); await page.waitForTimeout(5000); await shot('15-new');
        check('⑩途中ではじめた人: はじめての説明に割り込まない', (await page.locator('[data-event-story="newyear_2027"],[data-newyear-omikuji]').count()) === 0 && (await saved()) === null);
        await page.evaluate(() => { localStorage.clear(); localStorage.setItem('__at', '2026-12-31T23:50:00+09:00'); });
        await boot(); await page.locator('.mh-home-scene').waitFor({ timeout: 40000 }); await page.waitForTimeout(2500);
        check('⑦12/31 は帯もお話も出ない', (await page.locator('[data-home-newyear],[data-event-story="newyear_2027"]').count()) === 0);
      }
      check(`${size} 画面のエラーが無い`, errors.length === 0, errors.join(' / '));
    } catch (e) { check(`${size} 通しで動く`, false, String(e.message).slice(0, 400)); await shot('99-stop').catch(() => {}); }
    finally { await ctx.close(); }
  };
  const sizes = (process.env.SIZES || 'tate,yoko,s320,t640,y667,y640,y568').split(','); await Promise.all([0, 1, 2, 3].map(async (k) => { for (let i = k; i < sizes.length; i += 4) await one(sizes[i]); }));
  await browser.close(); server.closeAllConnections(); server.close();
  console.log(bad ? `NG ${bad}件` : 'お正月のおみくじの通しは全部 OK'); process.exitCode = bad ? 1 : 0;
})();

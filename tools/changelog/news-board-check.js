#!/usr/bin/env node
// お知らせの新しい画面(51-news-board.jsx・印 homeRefreshOn が入の端末だけ)を、本物の画面で確かめて撮る(2026-12-23)。
//   node tools/changelog/news-board-check.js                       確かめるだけ(縦390・縦320・横844・横568 を同時に)
//   node tools/changelog/news-board-check.js --shots <フォルダ> [--old] [--sizes 390,320,844] [--dsf 2]   止め絵も撮る(--old は今の画面)
//   node tools/changelog/news-board-check.js --weight --sizes 390 [--old]   開く重さを測る
// 一番上に留める3件(newsPin): many=何か月も開いていない人(未読が100件を超える)でも先頭 / unpin=期限が過ぎた形で配ると、今までの順(イベント → 新モンスター → 新曲)へ戻る / 読んだあと(開き直した時)も先頭
// 見ること: ① 前に見た時より新しい物が一番上に全部そろう ② 開いた時に描く数が今の画面より少ない ③ 押すと1つだけ開く
//   ③' 7件から上は、大きい3つと遊びごとの行に畳む(6件までは畳まない)・縦390では3つと行の頭が1画面に入る ④ 送り切ると全部の項目が出る(消えた物が無い) ⑤ 閉じただけでは既読にならない・全部読んだら「新しいお知らせ」が無くなる ⑥ 44px・字の切れ・横はみ出し・絵の欠け
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES } = require('../browser/visual-scenes');
const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const OLD = args.includes('--old'), SHOTS = val('--shots', ''), OUT = path.resolve(SHOTS || path.join(ROOT, 'tools/out/news-board'));
process.env.SHOT_DSF = val('--dsf', '1');
const SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390], 568: [568, 320], few: [390, 844], new3: [390, 844], 360: [360, 640], minor: [390, 844], many: [390, 844], unpin: [390, 844] };
// 細かい直しの印(minor:true)を付けて配る題(minor の回だけ。本物のデータは変えない。本物に付いている印は、この回だけ外して数をそろえる)。3つは新しい所、1つは過去の日
const MINOR_TITLES = ['タクティクスバトルの敵の絵が、くっきり見えるようになりました', 'モンヒロビートを続けて遊ぶときのメモリと「月蝕」の描画を軽くしました', 'まとめてダウンロードする量が、約104MB少なくなりました', '図鑑・曲の鑑賞画面・音の動作を軽くしました'];
const LAST_SEEN = '2026-12-22 00:00', FEW_KINDS = ['content', 'update', 'update']; // たまった人。この時刻までのお知らせは見た人、として開く(昔の既読の形で入れて、読み替えも一緒に通す)
//   一覧に出る未読は100件まで。これより後の「不具合以外」が100件に近づいたら、時刻を進める(2026-12-26 に 102件になって落ちた。MINOR_TITLES の新しい3つ=12/22 07:45 より前にする)
// 少ない人(few の回だけ)。本物のお知らせは毎日増えるので、時刻を決め打ちにすると件数が変わって落ちる(2026-12-23)。
//   本物を全部見た人に、いちばん新しい所へ見本を3件(大きい札1・1行2)だけ足して配る。本物のデータは変えない
const FEW_DATA = `\n;(() => { const newest = CHANGELOG.map(e => (e && typeof e.date === 'string' ? e.date : '')).sort().pop(), at = (n) => new Date(Date.parse(newest.replace(' ', 'T') + ':00Z') + n * 6e4).toISOString().slice(0, 16).replace('T', ' ');
  window.__newsFewSeen = newest; CHANGELOG.unshift(...${JSON.stringify(FEW_KINDS)}.map((type, i) => ({ date: at(3 - i), type, group: ['ui', 'battle', 'rhythm'][i], status: 'new', title: '検査の見本のお知らせ ' + (i + 1), items: ['検査の中だけで足した見本です。'] })));
  try { if (!localStorage.getItem('__news_few')) { for (const t of ['update', 'issue']) { localStorage.removeItem('mh_changelog_seen_ids_' + t); localStorage.setItem('mh_changelog_seen_' + t, JSON.stringify(newest)); } localStorage.setItem('__news_few', '1'); } } catch (_) { /* 中の空の枠では保存が使えない */ } })();`
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let bad = 0;
const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note ? ` … ${note}` : ''}`); };

async function run(tag, port) {
  const [w, h] = SIZE[tag], FEW = tag === 'few' || tag === 'new3', // new3 = 同じ見本の3件で「NEW」のタブを最後まで読む回
    SEEN_FIRST = tag === 'many' ? '2026-09-01 00:00' : tag === 'unpin' ? '2026-12-19 23:10' : LAST_SEEN; /* unpin は、イベントと新モンスター(12/19 23:33)のお知らせが未読に要る */ let SEEN = SEEN_FIRST;
  fs.mkdirSync(path.join(OUT, '_bot', tag), { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(OUT, '_bot', tag), rand: () => 0.4, persona: `news-${tag}`, report, viewport: { width: 390, height: 844 } });
  const p = s.page, errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  if (FEW) await p.route(/\/data\/changelog(?:-list)?\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'monster-hero/data/changelog.js'), 'utf8') + FEW_DATA }));
  if (tag === 'unpin') await p.route(/\/data\/changelog(?:-list)?\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: `${fs.readFileSync(path.join(ROOT, 'monster-hero/data/changelog.js'), 'utf8')}\n;CHANGELOG.forEach(e => { if (e.newsPin) e.newsPin = '2026-12-23T00:00:00+09:00'; }); for (let i = CHANGELOG.length; i--;) if (CHANGELOG[i].date > '2026-12-19 23:33' && CHANGELOG[i].date < '2026-12-22 00:00') CHANGELOG.splice(i, 1); /* 未読を100件までに収める(この回の写しだけ) */` }));
  if (tag === 'minor') await p.route(/\/data\/changelog(?:-list)?\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: `${fs.readFileSync(path.join(ROOT, 'monster-hero/data/changelog.js'), 'utf8')}\n;CHANGELOG.forEach(e => { e.minor = ${JSON.stringify(MINOR_TITLES)}.includes(e.title); });` }));
  await p.addInitScript(([old, seen]) => { try {
    localStorage.setItem('mh_changelog_timed_seen_fix_v1', 'true'); // 昔の一度きりの補正は済んだ人(まっさらだと、時刻で出る項目がまとめて未読へ戻る)
    if (!old) localStorage.setItem('mh_home_refresh_preview_proto', '1');
    // きのうも来た人(前に来た日が無いと、しばらく来ていない人として、NEW がタブごとに30件までになる。2026-12-25 r1223-837)
    if (!localStorage.getItem('mh_login_bonus')) localStorage.setItem('mh_login_bonus', JSON.stringify({ currentDay: 2, lastGrantedPeriod: new Date(Date.now() - 19 * 3600000).toISOString().slice(0, 10), totalLoginDays: 1 }));
    if (!localStorage.getItem('__news_seeded')) for (const t of ['update', 'issue']) { localStorage.removeItem(`mh_changelog_seen_ids_${t}`); localStorage.setItem(`mh_changelog_seen_${t}`, JSON.stringify(seen)); localStorage.setItem('__news_seeded', '1'); }
  } catch (_) { /* 中の空の枠では保存が使えない */ } }, [OLD, SEEN_FIRST]);
  const shot = async (name) => { if (!SHOTS) return; await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, `${OLD ? 'old' : 'new'}-${name}-${tag}.png`) }); };
  const measure = async (name) => {
    const r = await p.evaluate(() => {
      const root = document.querySelector('.mh-title-dialog--changelog'), small = [], cut = [];
      root.querySelectorAll('button,a').forEach(b => { const q = b.getBoundingClientRect(); if (q.width && (q.height < 43.5 || q.width < 43.5)) small.push(`${b.innerText.slice(0, 14)} ${Math.round(q.width)}×${Math.round(q.height)}`); });
      root.querySelectorAll('b,small,h3,h4,p,button,em,time').forEach(e => { if (!e.closest('.mh-changelog-tabs') && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent.slice(0, 20)); });
      root.querySelectorAll('img').forEach(e => { if (e.style.display === 'none' || (e.complete && !e.naturalWidth && e.loading !== 'lazy')) cut.push(`絵が出ない ${e.src.split('/').pop()}`); });
      return { small, cut, wide: root.scrollWidth - root.clientWidth };
    });
    check(`${tag} ${name}: 押す所44px・字が切れない・はみ出さない・絵が出る`, !r.small.length && !r.cut.length && r.wide <= 0, [...r.small, ...r.cut].slice(0, 6).join(' / '));
  };
  const tab = async (label) => { await p.locator('.mh-changelog-tabs button', { hasText: label }).click(); await p.waitForTimeout(400); };
  // 「NEW」のタブ(2026-12-26 r1223-864)。見終わったら、開いた物の印を戻して、下の確かめの数を変えない
  const newTab = async () => {
    const kept = await p.evaluate(() => localStorage.getItem('mh_changelog_read_v1'));
    const look = () => p.evaluate(() => { const badgeFits = (x) => { const m = x.querySelector('em'); if (!m) return true; const t = document.createRange(); t.selectNodeContents(m); const q = t.getBoundingClientRect(), r = m.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right; }; // 「99+」が赤い丸からはみ出さない
      const b = document.querySelector('[data-news-board="new"]'), items = [...b.querySelectorAll('[data-news-item]')], em = document.querySelector('[data-changelog-new-unread]'), open = b.querySelector('[data-changelog-open="1"]'), l = document.querySelector('[data-changelog-list]').getBoundingClientRect();
      const texts = [...document.querySelectorAll('.mh-changelog-tabs button')].map(x => { const t = document.createRange(); t.selectNodeContents(x.childNodes[0]); const q = t.getBoundingClientRect(), r = x.getBoundingClientRect(), e = x.querySelector('em')?.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right && r.height >= 44 && r.width >= 44 && !(e && e.left < q.right - 0.5 && e.bottom > q.top + 4) && badgeFits(x); });
      return { first: document.querySelector('.mh-changelog-tabs button').innerText.includes('NEW'), ids: items.map(e => e.dataset.newsId).join(), marks: items.filter(e => e.querySelector('.mhn-new')).length, done: items.filter(e => e.querySelector('.mhn-done') && e.dataset.newsItem === 'read').map(e => e.dataset.newsId), from: items.every(e => e.querySelector('[data-news-from]')?.textContent), left: +document.querySelector('[data-news-left]').dataset.newsLeft, num: em ? +em.dataset.changelogNewUnread : 0,
        sum: [...document.querySelectorAll('[data-changelog-tab-unread],[data-changelog-event-unread]')].reduce((a, e) => a + +(e.dataset.changelogTabUnread || e.dataset.changelogEventUnread), 0), open: open && open.dataset.newsId, top: open && Math.round(open.getBoundingClientRect().top - l.top), tabs: texts.every(Boolean) }; });
    const a = await look(); await shot('0-new'); await measure('NEW のタブ');
    check(`${tag} 「NEW」が左端のタブで最初に出る・どのタブの物か分かる・タブの字と数が重ならない`, a.first && a.from && a.tabs && a.num === a.sum && a.left === a.sum && a.marks === a.ids.split(',').length && !a.done.length, JSON.stringify({ sum: a.sum, num: a.num, marks: a.marks, tabs: a.tabs }));
    const order = await p.evaluate((ids) => { const by = new Map(CHANGELOG_ENTRIES.map((e, i) => [e.id, [newsPinned(e, Date.now()) ? 0 : 1, i]])), at = ids.split(',').map(id => by.get(id)); return at.every((x, i) => !i || at[i - 1][0] < x[0] || (at[i - 1][0] === x[0] && at[i - 1][1] < x[1])); }, a.ids);
    check(`${tag} 「NEW」のタブは新しい順(留める物だけ先頭)`, order);
    // 2つめを開く → 3つめを押す。前の説明がたたまれても、押した札が画面の上で動かない
    const heads = p.locator('[data-news-item] [data-changelog-toggle]'), topAt = (i) => heads.nth(i).evaluate(e => e.closest('[data-news-id]').getBoundingClientRect().top);
    await heads.nth(1).click(); await p.waitForTimeout(500); await heads.nth(2).evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 40; }); await p.waitForTimeout(200);
    const y0 = await topAt(2), sc = await list0(); await heads.nth(2).evaluate(e => e.click()); await p.waitForTimeout(300); const y1 = await topAt(2), b = await look(), sc1 = await list0();
    check(`${tag} 前の説明がたたまれても、押した札は画面の上で動かない`, Math.abs(y1 - y0) <= 1.5 || sc1 === 0, `${Math.round(y0)}→${Math.round(y1)} 送り ${Math.round(sc)}→${Math.round(sc1)}`);
    const opened = a.ids.split(',').slice(1, 3);
    check(`${tag} 開いた物は「読んだ」になって同じ所に残り、数だけ減る`, b.ids === a.ids && b.done.join() === opened.join() && b.left === a.left - 2 && b.num === b.left && b.sum === b.left, `あと${b.left}`);
    await measure('NEW で説明を開いた所');
    await p.locator('[data-news-next]').click(); await p.waitForTimeout(300); const c = await look(), nextId = a.ids.split(',')[3] || a.ids.split(',')[0];
    check(`${tag} 「次の NEW」で、次のまだ開いていない物が頭から見える`, c.open === nextId && c.top >= -1 && c.top <= (c.open === a.ids.split(',')[0] ? 80 : 10) && c.left === b.left - 1, `頭まで ${c.top}px`);
    await tab('更新情報'); await tab('NEW'); const d = await look(); check(`${tag} ほかのタブへ行って戻っても、読んだ物が同じ所にある`, d.ids === c.ids.split(',').slice(0, d.ids.split(',').length).join() && d.done.length > 0 && d.left === c.left);
    if (tag === 'new3') { // 残りを「次の NEW」だけで読み切る
      for (let i = 0; i < 9 && await p.locator('[data-news-next]').count(); i++) { await p.locator('[data-news-next]').click(); await p.waitForTimeout(200); }
      const z = await look(); check('new3 「次の NEW」だけで最後まで読める・読み切っても一覧は残る', z.left === 0 && !z.num && z.ids === a.ids && await p.locator('[data-news-last]').count() === 1 && await p.locator('[data-news-read-all]').count() === 0); await shot('0-new-done'); await measure('NEW を読み切った所'); return;
    }
    // 印を元へ戻して開き直す(置いた値を本体に読ませるため、画面も読み直す)
    await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(k => localStorage.setItem('mh_changelog_read_v1', k), kept); await p.reload({ waitUntil: 'load' }); await s.backHome(); await s.dismissOverlays(10);
    for (let i = 0; i < 4 && !(await p.locator('[data-changelog-list]').count()); i++) { await p.waitForTimeout(500); await s.dismissOverlays(10); await SCENES.find(x => x.id === 'home-changelog').go(s).catch(() => {}); }
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
  };
  const list0 = () => p.locator('[data-changelog-list]').evaluate(e => e.scrollTop);
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    const open = SCENES.find(x => x.id === 'home-changelog').go;
    const shown = () => p.locator('[data-changelog-list]').count();
    for (let i = 0; i < 4 && !(await shown()); i++) { await p.waitForTimeout(500); await s.dismissOverlays(10); await open(s).catch(() => {}); }
    if (!(await shown())) { await p.screenshot({ path: path.join(OUT, `_stop-${tag}.png`) }); check(`${tag} お知らせを開ける`, false); return; }
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
    if (!OLD && !args.includes('--weight')) { if (tag === 'many') { const t = await p.locator('[data-changelog-new-unread]').innerText(), n = await p.locator('[data-news-item]').count(); check('many 「NEW」のタブも 99+ で止める・はじめに描くのは一部だけ', t === '99+' && n > 0 && n <= 60, `${t}・${n}件`); await shot('0-new'); }
      if (['390', '320', '360', '844', '568', 'new3'].includes(tag)) await newTab(); // ほかの回はお知らせを差しかえていて、読み直すと元へ戻るので見ない
      if (tag === 'new3') { check('new3 JSのエラーが無い', !errs.length, errs.slice(0, 2).join(' / ')); return; }
      await tab('更新情報'); }
    const first = await p.evaluate(() => ({ nodes: document.querySelectorAll('[data-changelog-list] *').length, imgs: document.querySelectorAll('[data-changelog-list] img').length, board: document.querySelectorAll('[data-news-board]').length }));
    console.log(`   ${tag} 開いた時に描く物 ${first.nodes} 個・絵 ${first.imgs} 枚`);
    if (args.includes('--weight')) { // 開く重さ(CPU を4分の1に絞り、5回の真ん中)。前後は --old の有無で比べる
      const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const times = [];
      for (let i = 0; i < 5; i++) {
        await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await p.waitForTimeout(600);
        times.push(await p.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(e => /^(更新履歴|お知らせ)/.test((e.getAttribute('aria-label') || e.innerText || '').trim())); const t = performance.now(); b.click();
          while (!document.querySelector('[data-changelog-list]')) await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); return performance.now() - t; })); await p.waitForTimeout(500);
      }
      const px = await p.evaluate(() => [...new Map([...document.querySelectorAll('[data-changelog-list] img')].filter(i => i.complete && i.naturalWidth).map(i => [i.currentSrc, i.naturalWidth * i.naturalHeight * 4])).values()].reduce((a, b) => a + b, 0));
      await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
      console.log(`重さ ${tag} ${OLD ? '今' : '新'}: 開くまで ${Math.round(times.sort((a, b) => a - b)[2])}ミリ秒・JSのメモリ ${(heap / 1048576).toFixed(1)}MB・絵の展開 ${(px / 1048576).toFixed(1)}MB`); return;
    }
    await shot('1-top');
    if (OLD && tag === 'minor') { // 今の画面では、印のある項目も今までどおり出る
      const r = await p.evaluate(async (titles) => { const text = []; for (const b of [...document.querySelectorAll('[data-changelog-toggle]')].slice(0, 40)) { b.click(); await new Promise(k => setTimeout(k, 30)); text.push(...[...document.querySelectorAll('[data-changelog-detail] .mh-changelog-item b')].map(e => e.textContent.replace(/[\u200B-\u200D\u2060]/g, ''))); } return { n: CHANGELOG_ENTRIES.filter(changelogIsMinor).length, miss: titles.filter(t => !text.includes(t)) }; }, MINOR_TITLES);
      check('minor 今の画面: 印のある項目も、今までどおり1件ずつ出る', r.n === MINOR_TITLES.length && !r.miss.length, r.miss.join(' / ')); return;
    }
    if (OLD) {
      check(`${tag} 印が切: 今までの一覧のまま`, first.board === 0 && await p.locator('article[data-changelog-group]').count() > 0);
      await p.locator('[data-changelog-toggle]').first().click(); await shot('2-open'); await p.locator('[data-changelog-toggle]').first().click();
      await tab('イベント'); await shot('3-event'); await tab('不具合情報'); await shot('4-issue'); return;
    }
    const list = p.locator('[data-changelog-list]');
    const unfoldAll = (sel) => p.evaluate((q) => document.querySelectorAll(`${q} [data-news-fold][aria-expanded="false"]`).forEach(b => b.click()), sel);
    const freshIds = () => p.evaluate(() => [...document.querySelectorAll('[data-news-fresh] [data-news-id]')].filter(e => !e.closest('[data-news-minor]')).map(e => e.dataset.newsId));
    // 留める3件(期限の内だけ)。読む前は「新しいお知らせ」の先頭、読んだあとは一番上の別のまとまり。どちらも二重に出さない
    const pins = await p.evaluate(() => changelogEntriesOfTab('update').filter(e => newsPinned(e, Date.now())).map(e => e.id));
    const pinState = () => p.evaluate((ids) => { const b = document.querySelector('[data-news-board="update"]'), cards = [...b.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId); return { head: cards.slice(0, ids.length).join() === ids.join(), dup: ids.some(id => cards.filter(x => x === id).length !== 1), apart: b.firstElementChild.hasAttribute('data-news-pin'), n: document.querySelectorAll('[data-news-pin] [data-news-id]').length, box: b.closest('[data-changelog-list]').scrollTop }; }, pins);
    if (tag === 'many') {
      const q = await pinState(), n = await p.evaluate(() => +document.querySelector('[data-news-fresh]').dataset.newsFresh);
      check('many 未読が100件を超えても、留める物が先頭の大きい3つに出る', n === 100 && (!pins.length || (q.head && !q.dup && !q.apart)), `${n}件・留める物 ${pins.length}件`); await shot('1-many');
      // 開催中のイベントの札は、更新情報の一覧で開いても NEW が消え、イベントのタブの数も減る
      const ev = await p.evaluate(async () => { const c = changelogPinnedEntries().find(e => changelogEntriesOfTab('update').some(x => x.id === e.id)); if (!c) return null; const l = document.querySelector('[data-changelog-list]'), wait = (n) => new Promise(r => setTimeout(r, n)), q = () => l.querySelector(`[data-news-id="${CSS.escape(c.id)}"]`), num = () => +(document.querySelector('[data-changelog-event-unread]')?.dataset.changelogEventUnread || 0);
        for (let i = 0; i < 300 && !q(); i++) { document.querySelectorAll('[data-news-fold][aria-expanded="false"]').forEach(b => b.click()); await wait(30); if (!q()) l.scrollTop = 1e7; await wait(30); }
        if (!q()) return { found: false }; const a = [!!q().querySelector('.mhn-new'), num()]; q().querySelector('[data-changelog-toggle]').click(); await wait(300); const z = [!!q().querySelector('.mhn-new'), num()]; q().querySelector('[data-changelog-toggle]').click(); await wait(100); document.querySelectorAll('[data-news-fold][aria-expanded="true"]').forEach(b => b.click()); l.scrollTop = 0; await wait(300); return { found: true, a, z }; });
      if (ev) check('many イベントの札を更新情報の一覧で開いても、NEW が消えて数が減る', ev.found && ev.a[0] && !ev.z[0] && ev.z[1] === ev.a[1] - 1, JSON.stringify(ev));
      return;
    }
    if (FEW) SEEN = await p.evaluate(() => window.__newsFewSeen);
    const want = await p.evaluate((seen) => { const pinned = new Set(changelogPinnedEntries().map(e => e.id)); return changelogEntriesOfTab('update').filter(e => e.date > seen && !changelogIsMinor(e) && !pinned.has(e.id)).map(e => ({ id: e.id, group: changelogGroupIdOf(e), big: newsIsBig(e) })); }, SEEN);
    const head = await p.evaluate(() => { const box = document.querySelector('[data-changelog-list]').getBoundingClientRect(), f = document.querySelector('[data-news-fresh]');
      const seen = e => { const q = e.getBoundingClientRect(); return q.top >= box.top && q.bottom <= box.bottom + 1; };
      const at = document.querySelector('[data-news-board]').firstElementChild;
      return { first: !!f && (at === f || (at.hasAttribute('data-news-pin') && at.nextElementSibling === f)), n: f && +f.dataset.newsFresh, tops: [...f.querySelectorAll('[data-news-top] [data-news-id]')].map(e => ({ id: e.dataset.newsId, seen: seen(e) })), folds: [...f.querySelectorAll('[data-news-fold]')].map(e => ({ n: +e.dataset.newsCount, seen: seen(e) })), rows: f.querySelectorAll('[data-news-row]').length }; });
    check(`${tag} 前に見た時より新しい物が一番上にある`, head.first && head.n === want.length, `${head.n}/${want.length}件`);
    check(`${tag} はじめに描くのは一部だけ`, first.nodes < 1500, `${first.nodes}個`);
    if (FEW && pins.length) { const q = await pinState(); check('few 留める物を読んだあとに新しいお知らせが来ても、留める物が一番上', q.apart && q.head && !q.dup && q.n === pins.length); await shot('1-few'); }
    if (tag === 'unpin') check('unpin 期限が過ぎたら留めない', !pins.length && await p.locator('[data-news-pin]').count() === 0);
    if (FEW) check('few 6件までは畳まない', want.length === FEW_KINDS.length && !head.folds.length && head.rows > 0);
    else {
      check(`${tag} 大きい3つと、遊びごとの行に畳む`, head.tops.length === 3 && head.folds.length > 0 && !head.rows && 3 + head.folds.reduce((a, f) => a + f.n, 0) === want.length, `行 ${head.folds.length}本`);
      const groups = head.tops.map(t => want.find(x => x.id === t.id).group); if (pins.length) { const q = await pinState(); check(`${tag} 留める物が、大きい3つの先頭に出る`, q.head && !q.dup && !q.apart, groups.join()); }
      else check(`${tag} 3つの順: イベント → 新モンスター → 新曲`, groups.join() === 'event,monster,rhythm', groups.join());
      if (tag === '390') check('390 大きい3つと行の頭が、最初の1画面に入る', head.tops.every(t => t.seen) && head.folds.filter(f => f.seen).length >= 2, `見える行 ${head.folds.filter(f => f.seen).length}本`);
    }
    await measure('更新情報');
    if (tag === 'minor') {
      const m = await p.evaluate(() => { const f = document.querySelector('[data-news-fresh]'), row = f.querySelectorAll('[data-news-minor]'), fold = [...f.querySelectorAll('[data-news-fold]')]; return { rows: row.length, n: row[0] && +row[0].dataset.newsMinor, last: !!row[0] && fold[fold.length - 1] === row[0].querySelector('[data-news-fold]'), marks: row[0] && row[0].querySelectorAll('.mhn-new').length, on: CHANGELOG_ENTRIES.filter(changelogIsMinor).length }; });
      check('minor 細かい直しは、遊びの行の下に1行だけ・件数に数えない', m.on === MINOR_TITLES.length && m.rows === 1 && m.n === 3 && m.last && !m.marks, JSON.stringify(m));
      await p.locator('[data-news-fresh] [data-news-minor] [data-news-fold]').click(); await p.waitForTimeout(200); await p.locator('[data-news-fresh] [data-news-minor]').scrollIntoViewIfNeeded();
      check('minor 押すと題が並ぶ', await p.locator('[data-news-fresh] [data-news-minor] [data-news-row]').count() === 3); await shot('6-minor'); await measure('細かい直しを開いた所');
      await p.locator('[data-news-fresh] [data-news-minor] [data-news-fold]').click(); await list.evaluate(e => { e.scrollTop = 0; });
    }
    if (!FEW) { // 大きい札が残っている遊び(モンヒロビート)を1つ開く
      const f = p.locator('[data-news-fresh] [data-changelog-group="rhythm"]'); await f.locator('[data-news-fold]').click(); await p.waitForTimeout(200);
      await f.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 60; }); await shot('2-unfold'); await measure('行を開いた所');
      check(`${tag} 3つに入らなかった大きい札は、開いた中の先頭にある`, await f.evaluate(e => { const all = [...e.querySelectorAll('[data-news-id]')]; const n = all.filter(x => x.hasAttribute('data-news-big')).length; return n > 0 && all.slice(0, n).every(x => x.hasAttribute('data-news-big')); }));
    }
    { // 新しいお知らせの中でも、まだ開いていない物に NEW が付く。開いた物だけ消え、タブの数が1つ減り、並びは動かない(r1223-179)
      await unfoldAll('[data-news-fresh]'); await p.waitForTimeout(200);
      const look = () => p.evaluate(() => { const f = document.querySelector('[data-news-fresh]'), items = [...f.querySelectorAll('[data-news-id]')].filter(e => !e.closest('[data-news-minor]')); const t = document.querySelector('[data-changelog-tab-unread]');
        return { ids: items.map(e => e.dataset.newsId).join(), marks: items.filter(e => e.querySelector('[data-changelog-toggle] .mhn-new')).length, n: items.length, tab: t ? +t.dataset.changelogTabUnread : 0 }; });
      const a = await look(); await p.locator('[data-news-fresh] [data-news-id] [data-changelog-toggle]').first().click(); await p.waitForTimeout(300); const z = await look();
      const kept = await p.evaluate(() => JSON.parse(localStorage.getItem('mh_changelog_read_v1')).ids.includes(document.querySelector('[data-news-fresh] [data-changelog-open="1"]').dataset.newsId));
      check(`${tag} 未読の全部に NEW・タブの数も同じ`, a.n > 0 && a.marks === a.n && a.tab === a.n, `NEW ${a.marks}/${a.n}・タブ ${a.tab}`);
      check(`${tag} 開いた物だけ NEW が消えて数が1つ減る・並びは動かない・既読に残る`, z.marks === a.n - 1 && z.tab === a.n - 1 && z.ids === a.ids && kept, `NEW ${z.marks}・タブ ${z.tab}`);
      await p.locator('[data-news-fresh] [data-changelog-open="1"] [data-changelog-toggle]').click(); await p.evaluate(() => document.querySelectorAll('[data-news-fresh] [data-news-fold][aria-expanded="true"]').forEach(b => b.click())); await p.waitForTimeout(200); await list.evaluate(e => { e.scrollTop = 0; });
    }
    const row = p.locator('[data-news-row] [data-changelog-toggle]').first(); await row.scrollIntoViewIfNeeded(); await row.click(); await p.waitForTimeout(200);
    check(`${tag} 題を押すと説明が開く`, await p.locator('[data-news-row] [data-changelog-detail] p').count() > 0); await shot('2c-detail'); await measure('説明を開いた所');
    const big = p.locator('[data-news-big] [data-changelog-toggle]').first(); await big.scrollIntoViewIfNeeded(); await big.click(); await p.waitForTimeout(500);
    check(`${tag} 開く説明はいつも1つ`, await p.locator('[data-changelog-detail]').count() === 1); await shot('2b-big');
    await p.locator('[data-changelog-fold-bottom]').click(); await p.waitForTimeout(200);
    check(`${tag} たたむと閉じる`, await p.locator('[data-changelog-detail]').count() === 0);
    if (tag !== '320') { // 320 は1つも開かずに閉じた人の既読を見る(下)
      await unfoldAll('[data-news-fresh]'); await p.waitForTimeout(200); const got = await freshIds();
      check(`${tag} 開くと全部の題が出る・二重に出ない`, got.length === want.length && new Set(got).size === got.length && want.every(x => got.includes(x.id)), `${got.length}/${want.length}件`);
    }
    await list.evaluate(e => { e.scrollTop = 1500; }); await p.waitForTimeout(400);
    check(`${tag} 「上へ」は一覧・「閉じる」に重ならず、下のメニューも押し出さない`, await p.evaluate(() => { const b = document.querySelector('[data-changelog-to-top]'), l = document.querySelector('[data-changelog-list]'); if (!b) return false; const x = b.getBoundingClientRect(), y = l.getBoundingClientRect(); const c = document.querySelector('.mh-title-dialog--changelog [data-mh-back]').getBoundingClientRect(), n = document.querySelector('.mh-notice-shared-nav'), d = document.querySelector('.mh-title-dialog--changelog').getBoundingClientRect();
      return (x.top >= y.bottom - 1 || x.right <= y.left + 1) && (x.left >= c.right - 1 || x.bottom <= c.top + 1) && (!n || n.getBoundingClientRect().bottom <= d.bottom + 1); }));
    if (SHOTS) { const day = p.locator('[data-changelog-day="2026-12-19"]'); for (let i = 0; i < 8 && !(await day.count()); i++) { await p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 1e6; }); await p.waitForTimeout(150); }
      await day.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top; }); await p.waitForTimeout(300); await shot('5-past'); }
    if (tag === '390') {
      const left = await p.evaluate(async () => {
        const l = document.querySelector('[data-changelog-list]');
        for (let i = 0; i < 400 && !document.querySelector('[data-changelog-end]'); i++) { l.scrollTop = 1e7; await new Promise(r => setTimeout(r, 30)); }
        document.querySelectorAll('[data-news-fold][aria-expanded="false"]').forEach(b => b.click()); await new Promise(r => setTimeout(r, 500));
        const got = new Set([...document.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId)), all = changelogEntriesOfTab('update');
        return { end: !!document.querySelector('[data-changelog-end]'), miss: all.filter(e => !got.has(e.id)).length, all: all.length };
      });
      check(`${tag} 下まで送ると、過去の分も全部出る`, left.end && !left.miss, `${left.all}件・出ない物 ${left.miss}件`);
      await p.locator('[data-changelog-to-top]').click(); await p.waitForFunction(() => document.querySelector('[data-changelog-list]').scrollTop < 50, null, { timeout: 8000 }).catch(() => {});
      check(`${tag} 「上へ」で頭へ戻る`, await p.locator('[data-changelog-list]').evaluate(e => e.scrollTop < 50));
    }
    await tab('イベント'); await shot('3-event'); await measure('イベント');
    await tab('不具合情報'); await shot('4-issue'); await measure('不具合情報');
    check(`${tag} 不具合情報は1行の一覧だけ(大きい札にしない)`, await p.locator('[data-news-big]').count() === 0 && await p.locator('[data-news-row],[data-news-fold]').count() > 0);
    await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await p.waitForTimeout(500);
    // 閉じただけでは既読にしない(2026-12-25 r1223-828)。まだ開いていない物は、開き直しても「新しいお知らせ」に残る。細かい直しだけは、見たタブの分が読んだ物になる
    const state = () => p.evaluate(() => { const read = changelogReadNormalize(JSON.parse(localStorage.getItem('mh_changelog_read_v1'))), ids = new Set(read ? read.ids : []), pin = new Set(changelogPinnedEntries().map(e => e.id));
      const left = changelogEntriesOfTab('update').filter(e => !pin.has(e.id) && changelogIsUnread(read, ids, e.id)), f = document.querySelector('[data-news-fresh]');
      return { ok: !!read, left: left.filter(e => !changelogIsMinor(e)).length, minors: left.filter(changelogIsMinor).length, fresh: (f ? +f.dataset.newsFresh : 0) + document.querySelectorAll('[data-news-pin] .mhn-new').length }; }); // 留める物の一部だけ読んだ時は、残りは「注目のお知らせ」に NEW で出る
    await open(s); await p.waitForTimeout(500); await tab('更新情報'); const again = await state();
    check(`${tag} 閉じて開き直しても、まだ開いていない物は残る`, again.ok && again.left > 0 && again.fresh === again.left && !again.minors, JSON.stringify(again));
    await p.locator('[data-news-read-all]').click(); await p.locator('[data-news-read-all-yes]').click(); await p.waitForTimeout(200);
    await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await p.waitForTimeout(500); await open(s); await p.waitForTimeout(500);
    check(`${tag} 全部読んだあとは「新しいお知らせ」が無い`, await p.locator('[data-news-board="update"]').count() === 1 && (await state()).left === 0 && await p.locator('[data-news-fresh]').count() === 0);
    if (pins.length) { const q = await pinState(); check(`${tag} 全部読んだあとも、留める物が一番上にある・二重に出ない`, q.apart && q.head && !q.dup && q.n === pins.length); await shot('7-read'); await measure('読んだあと'); }
    check(`${tag} JSのエラーが無い`, !errs.length, errs.slice(0, 2).join(' / '));
  } catch (e) { check(`${tag} 最後まで進む`, false, String(e.message || e).split('\n')[0]); await p.screenshot({ path: path.join(OUT, `_stop-${tag}.png`) }).catch(() => {}); } finally { await s.close?.().catch?.(() => {}); await s.browser?.close?.().catch?.(() => {}); }
}
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  await Promise.all(val('--sizes', '390,320,360,844,568,few,new3,minor,many,unpin').split(',').map(t => run(t, server.address().port)));
  server.close(); console.log(bad ? `NG ${bad}件` : 'OK 全部通りました'); process.exit(bad ? 1 : 0);
})();

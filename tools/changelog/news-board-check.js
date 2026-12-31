#!/usr/bin/env node
// お知らせの画面(51-news-board.jsx)を、本物の画面で確かめて撮る(2026-12-23。2026-12-27 r1226-181 で「遊びごとに1枚」へ)。
//   node tools/changelog/news-board-check.js                       確かめるだけ(下の回を同時に)
//   node tools/changelog/news-board-check.js --shots <フォルダ> [--sizes 390,320,844] [--dsf 2]   止め絵も撮る
//   node tools/changelog/news-board-check.js --weight --sizes 390   開く重さを測る
// 回: 390・320・360・844・568=12/22 から後を見ていない人 / few=見本の5件だけ見ていない人 / many=何か月も開いていない人(未読100件超) / minor=細かい直しの印 / unpin=留める期限が過ぎた形 / edge=開いたまま、留める期限とイベントの終わりをまたぐ人
// 見ること: ① 同じ遊びは何件あっても札1枚。ホームの丸・「NEW」・各タブの数は、どれも札の枚数 ② 札を開いただけでは既読にならない。押した題の1件だけ「見た」になり、全部押した時に札の NEW と数が消える
//   ③「直した所」のたたみにも、中に見ていない題があれば NEW ④「次の NEW」は、札の中の次の題 → 次の札。札の下の「次の NEW」は、見ていない題が残っていても次の札へ
//   ⑤ 押した札・題が画面の上で動かない ⑥ 留める物 → イベント → 大きい知らせのある遊び → ほか ⑦ 全部ひらくと項目が全部出る(消えた物が無い) ⑧ 44px・字の切れ・横はみ出し・字の重なり・絵の欠け
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES } = require('../browser/visual-scenes');
const { unfoldNews } = require('./news-unfold');
const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const SHOTS = val('--shots', ''), OUT = path.resolve(SHOTS || path.join(ROOT, 'tools/out/news-board'));
process.env.SHOT_DSF = val('--dsf', '1');
const SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390], 568: [568, 320], 360: [360, 640], few: [390, 844], edge: [390, 844], minor: [390, 844], many: [390, 844], unpin: [390, 844] };
const LAST_SEEN = '2026-12-22 00:00'; // この時刻までのお知らせは見た人、として開く(昔の既読の形で入れて、読み替えも一緒に通す)
// few の回だけ、本物を全部見た人に、いちばん新しい所へ見本を足して配る(本物のデータは変えない)。モンヒロビート4件(新曲・更新・直した所2)・バトル1件・開催中のイベント1件
const FEW = [['content', 'rhythm'], ['update', 'rhythm'], ['fix', 'rhythm'], ['fix', 'rhythm'], ['update', 'battle'], ['event', 'other']];
const SAMPLE = '検査の見本のお知らせ';
const FEW_DATA = `\n;(() => { const newest = CHANGELOG.map(e => (e && typeof e.date === 'string' ? e.date : '')).sort().pop(), at = (n) => new Date(Date.parse(newest.replace(' ', 'T') + ':00Z') + n * 6e4).toISOString().slice(0, 16).replace('T', ' ');
  CHANGELOG.unshift(...${JSON.stringify(FEW)}.map(([type, group], i) => ({ date: at(9 - i), type, group, status: 'new', title: '${SAMPLE} ' + (i + 1), items: ['検査の中だけで足した見本です。'], ...(type === 'event' ? { assistantNotice: { id: 'update_notice_news_board_check_v1', type: 'content', notifyFrom: new Date(Date.now() - 864e5).toISOString(), notifyUntil: new Date(Date.now() + 3 * 864e5).toISOString() } } : {}) })));
  try { if (!localStorage.getItem('__news_few')) { for (const t of ['update', 'issue']) { localStorage.removeItem('mh_changelog_seen_ids_' + t); localStorage.setItem('mh_changelog_seen_' + t, JSON.stringify(newest)); } localStorage.setItem('__news_few', '1'); } } catch (_) { /* 中の空の枠では保存が使えない */ } })();`;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let bad = 0;
const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note ? ` … ${note}` : ''}`); };

async function run(tag, port) {
  const [w, h] = SIZE[tag], SEEN = tag === 'many' ? '2026-09-01 00:00' : LAST_SEEN;
  fs.mkdirSync(path.join(OUT, '_bot', tag), { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(OUT, '_bot', tag), rand: () => 0.4, persona: `news-${tag}`, report, viewport: { width: 390, height: 844 } });
  const p = s.page, errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  const more = { few: FEW_DATA, edge: `${FEW_DATA}\n;(() => { const e = CHANGELOG.find(x => x.title === '${SAMPLE} 1'); e.newsPin = new Date(Date.now() + 36e5).toISOString(); })();`, unpin: "\n;CHANGELOG.forEach(e => { if (e.newsPin) e.newsPin = '2026-12-23T00:00:00+09:00'; });",
    // 細かい直し: MFバトルカードは全部、モンヒロビートは1件おきに印を付ける
    minor: "\n;CHANGELOG.forEach((e, i) => { delete e.minor; if (e.date > '2026-12-22' && (e.group === 'cardBattle' || (e.group === 'rhythm' && i % 2))) { e.minor = true; delete e.image; } });" }[tag];
  if (more) await p.route(/\/data\/changelog(?:-list)?\.js/, r => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(ROOT, 'monster-hero/data/changelog.js'), 'utf8') + more }));
  await p.addInitScript((seen) => { try {
    localStorage.setItem('mh_changelog_timed_seen_fix_v1', 'true'); // 昔の一度きりの補正は済んだ人(まっさらだと、時刻で出る項目がまとめて未読へ戻る)
    // きのうも来た人(前に来た日が無いと、しばらく来ていない人として、NEW がタブごとに30件までになる。2026-12-25 r1223-837)
    if (!localStorage.getItem('mh_login_bonus')) localStorage.setItem('mh_login_bonus', JSON.stringify({ currentDay: 2, lastGrantedPeriod: new Date(Date.now() - 19 * 3600000).toISOString().slice(0, 10), totalLoginDays: 1 }));
    if (!localStorage.getItem('__news_seeded')) for (const t of ['update', 'issue']) { localStorage.removeItem(`mh_changelog_seen_ids_${t}`); localStorage.setItem(`mh_changelog_seen_${t}`, JSON.stringify(seen)); localStorage.setItem('__news_seeded', '1'); }
  } catch (_) { /* 中の空の枠では保存が使えない */ } }, SEEN);
  const wait = (ms) => p.waitForTimeout(ms);
  const shot = async (name) => { if (!SHOTS) return; await wait(500); await p.screenshot({ path: path.join(OUT, `new-${name}-${tag}.png`) }); };
  const measure = async (name) => {
    const r = await p.evaluate(() => {
      const root = document.querySelector('.mh-title-dialog--changelog'), small = [], cut = [];
      root.querySelectorAll('button,a').forEach(b => { const q = b.getBoundingClientRect(); if (q.width && (q.height < 43.5 || q.width < 43.5)) small.push(`${b.innerText.slice(0, 14)} ${Math.round(q.width)}×${Math.round(q.height)}`); });
      root.querySelectorAll('b,strong,small,h3,h4,h5,p,button,em,time').forEach(e => { if (!e.closest('.mh-changelog-tabs') && e.textContent.trim() && e.getClientRects().length && getComputedStyle(e).display !== 'inline' && e.scrollWidth > e.clientWidth + 1) cut.push(e.textContent.slice(0, 20)); });
      // 遊びの名前・件数・印が、互いに重ならない(字そのものの幅で見る)
      root.querySelectorAll('.mhn-name,.mhn-fold').forEach(row => { const q = [...row.children].filter(e => e.textContent.trim()).map(e => { const t = document.createRange(); t.selectNodeContents(e); return e.matches('em') ? e.getBoundingClientRect() : t.getBoundingClientRect(); }); q.forEach((a, i) => q.slice(i + 1).forEach(b => { if (a.right > b.left + .5 && b.right > a.left + .5 && a.bottom > b.top + 3 && b.bottom > a.top + 3) cut.push(`重なり ${row.textContent.slice(0, 18)}`); })); });
      root.querySelectorAll('img').forEach(e => { if (e.style.display === 'none' || (e.complete && !e.naturalWidth && e.loading !== 'lazy')) cut.push(`絵が出ない ${e.src.split('/').pop()}`); });
      return { small, cut, wide: root.scrollWidth - root.clientWidth };
    });
    check(`${tag} ${name}: 押す所44px・字が切れない・重ならない・はみ出さない・絵が出る`, !r.small.length && !r.cut.length && r.wide <= 0, [...r.small, ...r.cut].slice(0, 6).join(' / '));
  };
  const tab = async (label) => { await p.locator('.mh-changelog-tabs button', { hasText: label }).click(); await wait(350); };
  const top = () => p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 0; });
  // 画面に出ている数と、保存から数え直した正しい数
  const look = () => p.evaluate(() => {
    const read = changelogReadNormalize(JSON.parse(localStorage.getItem('mh_changelog_read_v1'))), ids = new Set(read ? read.ids : []), events = new Set(changelogPinnedEntries().map(e => e.id)), now = Date.now();
    const un = CHANGELOG_ENTRIES.filter(e => !changelogIsMinor(e) && changelogIsUnread(read, ids, e.id, events.has(e.id)));
    const count = (list) => new Set(list.map(e => (events.has(e.id) || newsPinned(e, now) ? e.id : newsPlayOf(e)))).size, issue = (e) => ['fix', 'issue'].includes(e.type);
    const n = (sel, key) => { const e = document.querySelector(sel); return e ? +e.dataset[key] : 0; }, tabNo = (name) => { const b = [...document.querySelectorAll('.mh-changelog-tabs button')].find(x => x.innerText.includes(name)), e = b && b.querySelector('em'); return e ? +e.textContent : 0; };
    const board = document.querySelector('[data-news-board]') || document.querySelector('[data-changelog-list]') /* 開催中の物が無い時の「イベント」 */, items = [...board.querySelectorAll('[data-news-item]')];
    return { ids: un.map(e => e.id), want: { all: count(un), update: count(un.filter(e => !events.has(e.id) && !issue(e))), event: un.filter(e => events.has(e.id)).length, issue: count(un.filter(e => !events.has(e.id) && issue(e))) },
      got: { all: n('[data-changelog-new-unread]', 'changelogNewUnread'), update: tabNo('更新情報'), event: tabNo('イベント'), issue: tabNo('不具合情報') }, home: n('em[data-changelog-entry-count]', 'changelogEntryCount'),
      tab: board.dataset.newsBoard, keys: items.map(e => e.dataset.newsKey || `e:${e.dataset.newsId}`), fresh: items.filter(e => e.dataset.newsItem === 'new').length, left: n('[data-news-left]', 'newsLeft'),
      plays: Object.fromEntries([...board.querySelectorAll('[data-news-play][data-news-item]')].map(e => [e.dataset.newsPlay, { n: +e.dataset.newsCount, text: e.querySelector('.mhn-name small')?.textContent || '', isNew: !!e.querySelector('.mhn-playhead .mhn-new'), done: !!e.querySelector('.mhn-playhead .mhn-done') }])) };
  });
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const topOf = (loc) => loc.evaluate(e => e.getBoundingClientRect().top - document.querySelector('[data-changelog-list]').getBoundingClientRect().top);
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    const open = async () => { for (let i = 0; i < 5 && !(await p.locator('[data-changelog-list]').count()); i++) { await s.dismissOverlays(10); await SCENES.find(x => x.id === 'home-changelog').go(s).catch(() => {}); await wait(400); } };
    const close = async () => { await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await wait(400); };
    await open();
    if (!(await p.locator('[data-changelog-list]').count())) { await p.screenshot({ path: path.join(OUT, `_stop-${tag}.png`) }); check(`${tag} お知らせを開ける`, false); return; }
    await p.setViewportSize({ width: w, height: h }); await wait(600);
    const nodes = await p.evaluate(() => document.querySelectorAll('[data-changelog-list] *').length);
    if (args.includes('--weight')) { // 開く重さ(CPU を4分の1に絞り、5回の真ん中)
      const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const times = [];
      for (let i = 0; i < 5; i++) {
        await close(); await wait(300);
        times.push(await p.evaluate(async () => { const b = [...document.querySelectorAll('button')].find(e => /^(更新履歴|お知らせ)/.test((e.getAttribute('aria-label') || e.innerText || '').trim())); const t = performance.now(); b.click();
          while (!document.querySelector('[data-changelog-list]')) await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); return performance.now() - t; })); await wait(500);
      }
      await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
      console.log(`重さ ${tag}: 開くまで ${Math.round(times.sort((a, b) => a - b)[2])}ミリ秒・描く物 ${nodes}個・JSのメモリ ${(heap / 1048576).toFixed(1)}MB`); return;
    }
    // ===== 「NEW」のタブ =====
    const a = await look(); await shot('1-new'); await measure('NEW のタブ');
    check(`${tag} 「NEW」のタブから出る・はじめに描くのは一部だけ`, a.tab === 'new' && nodes < 1500, `${nodes}個`);
    check(`${tag} ホームの丸・「NEW」・各タブの数が、札の枚数で合う`, same(a.want, a.got) && a.home === a.want.all && a.fresh === a.want.all && a.left === a.want.all && a.keys.length === a.want.all, JSON.stringify({ ...a.got, 件数: a.ids.length }));
    check(`${tag} 同じ遊びの札は1枚だけ`, new Set(a.keys).size === a.keys.length);
    const order = await p.evaluate(() => { const now = Date.now(), ev = new Set(changelogPinnedEntries().map(e => e.id)); return [...document.querySelectorAll('[data-news-item]')].map(e => { const x = CHANGELOG_ENTRIES.find(c => c.id === e.dataset.newsId); return x ? (newsPinned(x, now) ? 0 : ev.has(x.id) ? 1 : 9) : 3; }); });
    check(`${tag} 留める物 → イベント → 遊びの順`, order.every((x, i) => !i || order[i - 1] <= x), order.join(''));
    const texts = await p.evaluate(() => [...document.querySelectorAll('.mh-changelog-tabs button')].every(x => { const t = document.createRange(); t.selectNodeContents(x.childNodes[0]); const q = t.getBoundingClientRect(), r = x.getBoundingClientRect(), e = x.querySelector('em')?.getBoundingClientRect(); return q.left >= r.left && q.right <= r.right && r.height >= 44 && r.width >= 44 && !(e && e.left < q.right - .5 && e.bottom > q.top + 4); }));
    check(`${tag} タブの字と数が重ならない`, texts);
    if (tag === 'edge') { // 開いたまま4日進める(留める期限は1時間後・イベントの終わりは3日後) → 1件押しても、並んでいる札と外の数がそろったまま。開き直すと今の時刻で数える
      await p.evaluate(() => { const real = Date.now.bind(Date); Date.now = () => real() + 4 * 864e5; }); await p.locator('[data-news-play="battle"] .mhn-playhead').click(); await p.locator('[data-news-play="battle"] [data-news-id] [data-changelog-toggle]').first().click(); await wait(250);
      const b = await look(), saved = b.ids.length; check('edge 期限をまたいで1件押しても、札の NEW と「NEW」・ホームの数が同じ', a.fresh > 2 && b.fresh === a.fresh - 1 && b.got.all === b.fresh && b.home === b.fresh && b.left === b.fresh && same(b.keys, a.keys), JSON.stringify({ 前: a.got, 後: b.got, 札: b.fresh }));
      await tab('更新情報'); const u = await look(); check('edge ほかのタブの数も、並んでいる札と同じ', u.got.update === u.fresh, `${u.got.update}/${u.fresh}`);
      await close(); await open(); const c = await look(); check('edge 開き直すと、今の時刻の数でそろう・既読は減らない', same(c.want, c.got) && c.home === c.want.all && c.fresh === c.want.all && c.ids.length <= saved, JSON.stringify(c.got));
      check('edge JSのエラーが無い', !errs.length, errs.slice(0, 2).join(' / ')); return;
    }
    if (tag === 'many') { check('many 未読が100件を超えても、数は札の枚数のまま', a.ids.length > 50 && a.want.all <= 20, `${a.ids.length}件・${a.want.all}枚`); }
    if (tag === 'unpin') { check('unpin 期限が過ぎたら留めない', await p.evaluate(() => !CHANGELOG_ENTRIES.some(e => newsPinned(e, Date.now())))); }
    if (tag === 'minor') {
      const m = await p.evaluate(() => ({ on: CHANGELOG_ENTRIES.filter(changelogIsMinor).length, card: !!document.querySelector('[data-news-play="cardBattle"]') }));
      await unfoldNews(p, { scope: '[data-news-play="rhythm"]', past: false });
      const inFresh = await p.evaluate(() => [...document.querySelectorAll('[data-news-play="rhythm"] [data-news-id]')].filter(e => changelogIsMinor(CHANGELOG_ENTRIES.find(c => c.id === e.dataset.newsId))).length);
      await unfoldNews(p, { scope: '[data-news-play="rhythm"]' });
      const inPast = await p.evaluate(() => [...document.querySelectorAll('[data-news-play="rhythm"] [data-news-past] [data-news-id]')].filter(e => changelogIsMinor(CHANGELOG_ENTRIES.find(c => c.id === e.dataset.newsId))).length);
      check('minor 細かい直しだけの遊びに札を出さない・NEW に数えず「前の更新」に入る', m.on > 2 && !m.card && inFresh === 0 && inPast > 0, JSON.stringify({ ...m, inFresh, inPast })); return;
    }
    // 札を開いただけでは、何も既読にならない
    if (tag === 'many') { // 何百件もある札: 件数と、中に並ぶ題の数・NEW の数が合う(全部押すのは、下のいちばん少ない札で見る)
      const big = Object.keys(a.plays).sort((x, y) => a.plays[y].n - a.plays[x].n)[0], whole = await unfoldNews(p, { scope: `[data-news-play="${big}"]`, past: false }); await wait(200);
      const r = await p.locator(`[data-news-play="${big}"]`).evaluate(e => ({ n: e.querySelectorAll('[data-news-id]').length, marks: e.querySelectorAll('[data-news-id] [data-changelog-toggle] [data-news-mark="new"]').length }));
      check('many 何百件ある札も、中の題が全部 NEW 付きで並ぶ', whole && a.plays[big].n > 80 && r.n === a.plays[big].n && r.marks === r.n && same((await look()).ids, a.ids), `${big} ${r.marks}/${a.plays[big].n}件`);
      await p.locator(`[data-news-play="${big}"] > .mhn-playhead`).click(); await wait(150); await top();
    }
    // 最後の1件まで押す札。何百件もたまった人(many)は、4件より多い中でいちばん少ない札。ほかはモンヒロビート
    const id = tag === 'many' ? Object.keys(a.plays).filter(k => a.plays[k].n > 4).sort((x, y) => a.plays[x].n - a.plays[y].n)[0] : 'rhythm', card = p.locator(`[data-news-play="${id}"]`), head = card.locator('.mhn-playhead');
    await head.click(); await wait(250); const b = await look();
    check(`${tag} 札を開いただけでは、NEW も数も変わらない`, same(b.want, a.want) && same(b.got, a.got) && same(b.ids, a.ids) && b.plays[id].isNew && b.plays[id].n === a.plays[id].n);
    await card.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 8; }); await shot('2-card'); await measure('札を開いた所');
    await unfoldNews(p, { scope: `[data-news-play="${id}"]`, past: false }); await wait(150);
    const inside = await card.evaluate(e => { const list = [...e.querySelectorAll('[data-news-id]')], fix = e.querySelector('[data-news-fixes]'); return { ids: list.map(x => x.dataset.newsId), marks: list.filter(x => x.querySelector('[data-changelog-toggle] [data-news-mark="new"]')).length, bigs: list.map(x => x.hasAttribute('data-news-big')).lastIndexOf(true) + 1, bigN: list.filter(x => x.hasAttribute('data-news-big')).length, fix: fix && !!fix.querySelector('.mhn-fold .mhn-new') }; });
    const wantIn = await p.evaluate(([ids, k]) => { const now = Date.now(), ev = new Set(changelogPinnedEntries().map(e => e.id)); return ids.filter(x => { const e = CHANGELOG_ENTRIES.find(c => c.id === x); return !ev.has(x) && !newsPinned(e, now) && newsPlayOf(e) === k; }); }, [a.ids, id]);
    check(`${tag} 中に、見ていない題が全部 NEW 付きで並ぶ・件数と同じ・大きい知らせが先`, same([...inside.ids].sort(), [...wantIn].sort()) && inside.marks === wantIn.length && a.plays[id].n === wantIn.length && inside.bigs === inside.bigN && inside.fix !== false, `${inside.marks}/${wantIn.length}件`);
    // 題を1件押す → その1件だけ「見た」
    const item = card.locator('[data-news-id]').nth(1), itemId = inside.ids[1]; await item.scrollIntoViewIfNeeded(); await item.locator('[data-changelog-toggle]').click(); await wait(250); const c = await look();
    const itemMark = await card.locator(`[data-news-id="${itemId}"] [data-changelog-toggle] [data-news-mark]`).getAttribute('data-news-mark');
    const others = await card.locator('[data-news-id] [data-changelog-toggle] [data-news-mark="new"]').count();
    check(`${tag} 題を押すと、その1件だけ「見た」になり保存される`, itemMark === 'read' && !c.ids.includes(itemId) && c.ids.length === a.ids.length - 1 && others === wantIn.length - 1 && c.plays[id].n === wantIn.length - 1 && c.plays[id].isNew, `残り ${c.plays[id].n}件`);
    check(`${tag} 札の中に残っているあいだは、札の NEW が消えない`, c.plays[id].isNew && !c.plays[id].done && c.want.all === a.want.all && c.got.all === a.got.all);
    check(`${tag} 説明を開いている札に「たたむ」は1つ`, await card.locator('button', { hasText: /^たたむ$/ }).count() === 1);
    check(`${tag} 開く説明はいつも1つ`, await p.locator('[data-changelog-detail]').count() === 1 && await p.locator('[data-changelog-detail] p').count() > 0); await shot('3-detail'); await measure('説明を開いた所');
    if (inside.ids.length > 3) { // 上の説明がたたまれても、押した題は同じ高さ
      const next = card.locator(`[data-news-id="${inside.ids[2]}"]`); await next.evaluate(e => { const l = document.querySelector('[data-changelog-list]'); l.scrollTop += e.getBoundingClientRect().top - l.getBoundingClientRect().top - 40; }); await wait(150);
      const y0 = await topOf(next); await next.locator('[data-changelog-toggle]').evaluate(e => e.click()); await wait(250); const y1 = await topOf(next), st = await p.locator('[data-changelog-list]').evaluate(e => e.scrollTop);
      check(`${tag} 押した題は画面の上で動かない`, Math.abs(y1 - y0) <= 1.5 || st === 0, `${Math.round(y0)}→${Math.round(y1)}`);
    }
    // 説明の下の「次の NEW」だけで、この札を最後まで → 札が「見た」になり、次の札が開く
    for (let i = 0; i < wantIn.length + 5 && (await look()).plays[id].n > 0; i++) // 札の中の題の数だけ押す
      { await card.locator('[data-changelog-detail] [data-news-next]').click(); await wait(60); }
    const d = await look();
    check(`${tag} 中を全部押したら、札の NEW と数が消えて「見た」になる`, !d.plays[id].isNew && d.plays[id].done && !d.plays[id].text && d.want.all === a.want.all - 1 && same(d.want, d.got) && d.home === d.want.all && same(d.keys, a.keys), JSON.stringify(d.got));
    if (tag === 'few') { await shot('4-done'); }
    if (await card.locator('[data-changelog-detail] [data-news-next]').count()) {
      await card.locator('[data-changelog-detail] [data-news-next]').click(); await wait(300);
      const at = await p.evaluate((from) => { const open = [...document.querySelectorAll('[data-news-key]')].find(e => e.dataset.newsKey !== `p:${from}` && (e.classList.contains('is-unfold') || e.querySelector('[data-changelog-open="1"]'))); return open ? { top: Math.round(open.getBoundingClientRect().top - document.querySelector('[data-changelog-list]').getBoundingClientRect().top), closed: !document.querySelector(`[data-news-play="${from}"]`).classList.contains('is-unfold'), end: (l => l.scrollTop + l.clientHeight >= l.scrollHeight - 2)(document.querySelector('[data-changelog-list]')) } : null; }, id);
      check(`${tag} 札の終わりの「次の NEW」で、次の札が頭から見える`, !!at && at.closed && at.top >= -1 && (at.top <= 90 || at.end), // 一覧が短くて送り切れない時は、見えていればよい
        JSON.stringify(at));
    }
    // 札の下の「次の NEW」は、見ていない題が残っていても次へ行ける(残りは NEW のまま)
    if (tag !== 'few') {
      const from = p.locator('[data-news-play][data-news-item="new"]').first(), name = await from.getAttribute('data-news-play'); if (!(await from.evaluate(e => e.classList.contains('is-unfold')))) await from.locator('.mhn-playhead').click(); await wait(150);
      const n0 = (await look()).plays[name].n; await p.locator(`[data-news-play="${name}"] > .mhn-body > .mhn-act [data-news-next]`).click(); await wait(250); const e = await look();
      check(`${tag} 札の下の「次の NEW」は、残りがあっても次の札へ・残りは NEW のまま`, e.plays[name].n === n0 && e.plays[name].isNew && !(await p.locator(`[data-news-play="${name}"]`).evaluate(x => x.classList.contains('is-unfold'))));
    }
    if (tag === 'few') { // イベントと残りを、1件ずつ最後まで
      check('few 見本のモンヒロビート4件は札1枚・イベントは1件で1枚', a.plays.rhythm.n === 4 && a.plays.battle.n === 1 && Object.keys(a.plays).length === 2 && a.want.event > 0, JSON.stringify(a.got));
      const more = await p.evaluate((label) => { const e = CHANGELOG_ENTRIES.filter(x => x.title.startsWith(label) && x.type !== 'event'), ev = new Set(), k = (n) => newsCardKeys(e.slice(0, n).map(x => x.id), ev).length; return [k(1), k(2), k(4), k(5)]; }, SAMPLE);
      check('few 同じ遊びの更新が増えても、数は1のまま', more.join() === '1,1,1,2', more.join());
      const evs = p.locator('[data-news-item][data-changelog-event],[data-news-key^="e:"] [data-news-item="new"]'); for (let i = 0; i < 9 && await evs.count(); i++) { await evs.first().locator('[data-changelog-toggle]').click(); await wait(120); }
      const battle = p.locator('[data-news-play="battle"]'); if (!(await battle.evaluate(e => e.classList.contains('is-unfold')))) await battle.locator('.mhn-playhead').click(); await battle.locator('[data-news-id] [data-changelog-toggle]').first().click(); await wait(200);
      const z = await look(); check('few 全部押したら、どの数も0・札は残る', !z.want.all && same(z.want, z.got) && !z.home && same(z.keys, a.keys) && await p.locator('[data-news-last]').count() === 1 && await p.locator('[data-news-read-all]').count() === 0, JSON.stringify(z.got)); await shot('5-all'); await measure('全部押した所');
    }
    // ===== 更新情報・不具合情報 =====
    await top(); await tab('更新情報'); await shot('6-update'); await measure('更新情報');
    const pins = await p.evaluate(() => { const now = Date.now(), want = changelogEntriesOfTab('update').filter(e => newsPinned(e, now)).map(e => e.id), got = [...document.querySelectorAll('[data-news-board="update"] [data-news-id]')].map(e => e.dataset.newsId); return { want, head: got.slice(0, want.length).sort().join() === [...want].sort().join(), dup: new Set(got).size !== got.length }; });
    check(`${tag} 留める物が、更新情報の一番上にある・二重に出ない`, pins.head && !pins.dup, `${pins.want.length}件`);
    if (tag === '390' || tag === 'many') for (const [label, type] of [['更新情報', 'update'], ['不具合情報', 'issue']]) {
      await tab(label); const all = await unfoldNews(p); await wait(200);
      const r = await p.evaluate((t) => { const got = [...document.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId), set = new Set(got), list = changelogEntriesOfTab(t); return { n: list.length, miss: list.filter(e => !set.has(e.id)).length, dup: got.length - set.size, big: document.querySelectorAll('[data-news-big]').length }; }, type);
      check(`${tag} ${label}: 全部ひらくと、過去の分も全部出る・二重に出ない`, all && !r.miss && !r.dup && (type === 'update' || !r.big), `${r.n}件・出ない物 ${r.miss}件`);
    }
    await tab('更新情報'); { // 前の更新(NEW の無い札)も、上へ戻るボタンも
      const quiet = p.locator('.mhn-play.is-past .mhn-playhead, [data-news-play] .mhn-playhead').first(); await quiet.click(); await wait(200); await unfoldNews(p, { scope: '[data-news-play].is-unfold' }); await p.locator('[data-changelog-list]').evaluate(e => { e.scrollTop = 1500; }); await wait(300);
      check(`${tag} 「上へ」は一覧・「閉じる」に重ならず、下のメニューも押し出さない`, await p.evaluate(() => { const b = document.querySelector('[data-changelog-to-top]'), l = document.querySelector('[data-changelog-list]'); if (!b) return false; const x = b.getBoundingClientRect(), y = l.getBoundingClientRect(); const c = document.querySelector('.mh-title-dialog--changelog [data-mh-back]').getBoundingClientRect(), n = document.querySelector('.mh-notice-shared-nav'), q = document.querySelector('.mh-title-dialog--changelog').getBoundingClientRect();
        return (x.top >= y.bottom - 1 || x.right <= y.left + 1) && (x.left >= c.right - 1 || x.bottom <= c.top + 1) && (!n || n.getBoundingClientRect().bottom <= q.bottom + 1); }));
      if (tag === '390') await measure('前の更新を開いた所');
      await p.locator('[data-changelog-to-top]').click(); await p.waitForFunction(() => document.querySelector('[data-changelog-list]').scrollTop < 50, null, { timeout: 8000 }).catch(() => {});
      check(`${tag} 「上へ」で頭へ戻る`, await p.locator('[data-changelog-list]').evaluate(e => e.scrollTop < 50));
    }
    await tab('不具合情報'); await shot('7-issue'); await measure('不具合情報');
    await tab('イベント'); await shot('8-event'); await measure('イベント');
    // ===== 閉じても残る・全部見たことにする =====
    if (tag !== 'few') {
      const f = await look(); await close(); await open(); const g = await look();
      check(`${tag} 閉じて開き直しても、まだ押していない題は NEW のまま`, same(f.ids, g.ids) && g.ids.length > 0 && same(g.want, g.got) && g.fresh === g.want.all);
      await p.locator('[data-news-read-all]').click(); await p.locator('[data-news-read-all-ask] [data-mh-back]').click(); await wait(150); const k = await look(); check(`${tag} 「全部見たことにする」のキャンセルでは減らない`, same(k.ids, g.ids));
      await p.locator('[data-news-read-all]').click(); await p.locator('[data-news-read-all-yes]').click(); await wait(200);
    }
    await close(); await open(); const z = await look();
    check(`${tag} 全部見たあとは「NEW」のタブが無く、更新情報から出る`, z.tab === 'update' && !z.ids.length && same(z.want, z.got) && !z.home && await p.locator('.mhn-new').count() === 0 && await p.locator('.mh-changelog-tabs button', { hasText: 'NEW' }).count() === 0);
    await shot('9-read'); await measure('全部見たあと');
    check(`${tag} JSのエラーが無い`, !errs.length, errs.slice(0, 2).join(' / '));
  } catch (e) { check(`${tag} 最後まで進む`, false, String(e.message || e).split('\n').slice(0, 2).join(' ')); await p.screenshot({ path: path.join(OUT, `_stop-${tag}.png`) }).catch(() => {}); } finally { await s.close?.().catch?.(() => {}); await s.browser?.close?.().catch?.(() => {}); }
}
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  // 10本を一斉に起こすと、期限をまたぐ例でクリックが間に合わなかった。
  // 各幅とデータの組を別の台に配れるようにする。端末と保存は従来どおり1例ずつ独立。
  const parts = require('../ci/parts').pick(['p390', 'p320', 'p360', 'p844', 'p568']);
  const groups = { p390: ['390', 'unpin'], p320: ['320', 'minor'], p360: ['360', 'few'], p844: ['844', 'edge'], p568: ['568', 'many'] };
  if (args.includes('--part') && args.includes('--sizes')) throw Error('--part と --sizes は同時に指定できません');
  const tags = args.includes('--sizes') ? val('--sizes').split(',') : parts.flatMap(key => groups[key]);
  await Promise.all(Array.from({ length: Math.min(4, tags.length) }, async () => {
    while (tags.length) await run(tags.shift(), server.address().port);
  }));
  server.close(); console.log(bad ? `NG ${bad}件` : 'OK 全部通りました'); process.exit(bad ? 1 : 0);
})();

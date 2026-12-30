#!/usr/bin/env node
// お知らせの NEW が「1件ずつ、開くまで残る」ことの見張り(2026-12-25 r1223-828 社長「全部、開くまで残す」)。
//   node tools/changelog/news-read-check.js            計算の部分 + 本物の画面(5人を同時に・1分ほど)
//   node tools/changelog/news-read-check.js --logic    計算の部分だけ
// 見ること: ① 閉じても・タブを替えても残る ② 開いた1件だけ消える・開き直しても消えたまま ③ 昔の物が NEW に戻らない(今遊んでいる人・初めての人・上限を超えた人・遅れて公開された物)
//   ④ 壊れた保存でも開く ⑤ 今までの既読のキー(mh_changelog_seen_ids_*)を書きかえない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
let bad = 0;
const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note === '' ? '' : ` … ${note}`}`); };
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8');

// ===== 計算の部分 =====
const DAY = 86400000, NOW = Date.parse('2026-08-10T12:00:00+09:00');
const stamp = (ms) => new Date(ms + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ');
const load = (list) => {
  const a = src.indexOf('const CHANGELOG_TYPES'), b = src.indexOf('// 不具合情報タブに出す状態バッジ', a);
  if (a < 0 || b < a) { check('既読の計算を取り出せる', false); process.exit(1); }
  const ctx = { CHANGELOG: list, releasedForPlayers: () => true, console };
  vm.createContext(ctx);
  vm.runInContext(`${src.slice(a, b)}\nthis.api={CHANGELOG_ENTRIES,CHANGELOG_READ_MAX,CHANGELOG_READ_LATE_MS,changelogReadLoad,changelogReadAdd,changelogReadAll,changelogReadNormalize,changelogReadForReturn,changelogIsUnread,changelogBadgeText,changelogMayPin};`, ctx);
  const api = ctx.api, idOf = (title) => (api.CHANGELOG_ENTRIES.find(e => e.title === title) || {}).id;
  const unread = (read) => { const ids = new Set(read ? read.ids : []); return api.CHANGELOG_ENTRIES.filter(e => api.changelogIsUnread(read, ids, e.id, api.changelogMayPin(e, NOW))).map(e => e.title); };
  return { ...api, idOf, unread };
};
const item = (title, daysAgo, more = {}) => ({ type: 'update', date: stamp(NOW - daysAgo * DAY), title, items: [title], ...more });
const event = (title, daysAgo, until = NOW + 5 * DAY) => item(title, daysAgo, { type: 'event', assistantNotice: { id: title, notifyFrom: new Date(NOW - daysAgo * DAY).toISOString(), notifyUntil: new Date(until).toISOString() } });
{
  const base = [item('今日', 0.1), item('昨日', 1), item('不具合・昨日', 1.2, { type: 'fix' }), item('5日前', 5), item('不具合・6日前', 6, { type: 'fix' }), item('30日前', 30), event('開催中', 20)];
  const g = load(base), seen = ['5日前', '30日前'].map(g.idOf);
  const old = g.changelogReadLoad(null, false, seen, NOW);
  check('今遊んでいる人: 読んだ日時より前は、別のタブの物も読んだ物になる', g.unread(old).join() === '今日,昨日,不具合・昨日,開催中', g.unread(old).join());
  const one = g.changelogReadAdd(old, [g.idOf('昨日')], NOW);
  check('開いた1件だけ NEW が消える', g.unread(one).join() === '今日,不具合・昨日,開催中', g.unread(one).join());
  const again = g.changelogReadLoad(JSON.parse(JSON.stringify(one)), true, seen, NOW);
  check('保存して読み直しても同じ', JSON.stringify(again) === JSON.stringify(one));
  check('開催中のイベントも、開いたら消える', g.unread(g.changelogReadAdd(one, [g.idOf('開催中')], NOW)).join() === '今日,不具合・昨日');
  check('初めての人(既読が無い): 開催中のイベントだけ NEW', g.unread(g.changelogReadLoad(null, false, [], NOW)).join() === '開催中');
  check('全部読んだことにする: 1つも残らない', g.unread(g.changelogReadAll(NOW)).length === 0);
  for (const [name, raw] of Object.entries({ 'null': null, 文字: 'x', 数字: 3, 配列: [1], 空: {}, 版が違う: { v: 2, base: '2026-08-01 00:00', ids: [] }, 境目が変: { v: 1, base: 'きのう', ids: [] }, 印が配列でない: { v: 1, base: '2026-08-01 00:00', ids: {} } })) {
    const read = g.changelogReadLoad(raw, true, seen, NOW);
    check(`壊れた保存(${name}): 昔の物が NEW に戻らない`, !!g.changelogReadNormalize(read) && g.unread(read).length === 0);
  }
  check('印の中の変な値は、捨てて読む', JSON.stringify(g.changelogReadNormalize({ v: 1, base: '2026-08-01 00:00', ids: ['a', 1, null, 'a', ''] }).ids) === '["a"]');

  // 遅れて公開された物: 境目の近くの日時でも、出る前から読んだ事にしない
  const late = load([...base, item('遅れて公開', 1.5)]), latest = load(base).changelogReadLoad(null, false, [g.idOf('今日')], NOW);
  check('遅れて公開された物(日時は1日半前)は NEW で出る', late.unread(latest).includes('遅れて公開'), late.unread(latest).join());
  // これから出る物
  check('これから出る物は NEW で出る', load([...base, item('明日', -1)]).unread(g.changelogReadLoad(null, false, [], NOW)).includes('明日'));
  // イベントが終わったあと、読んだ人には戻らない
  const ended = load(base.map(e => (e.type === 'event' ? event('開催中', 20, NOW - DAY) : e))), done = g.changelogReadAll(NOW);
  check('読んだイベントは、終わっても NEW に戻らない', ended.unread(done).length === 0);
  // 印を書き直した項目(seenAliases)
  const alias = load(base.map(e => (e.title === '昨日' ? { ...e, title: '昨日(直した)', seenAliases: [g.idOf('昨日')] } : e)));
  check('題を直した項目も、読んだ人には戻らない', !alias.unread(alias.changelogReadLoad(one, true, [], NOW)).includes('昨日(直した)'));
  // お知らせの一覧を読み込めなかった時は、何も決めない(書かない)
  check('一覧が0件の時は、既読を作らない', load([]).changelogReadLoad(null, false, [], NOW) === null);
}
{ // 上限: 古い物から落とす。落とした物は NEW に戻らない
  const many = Array.from({ length: 2600 }, (_, i) => item(`知らせ${i}`, 0.02 * i + 0.01)); many.push(event('長いイベント', 60));
  const g = load(many); let read = g.changelogReadLoad(null, false, [g.idOf('知らせ2599')], NOW); read = g.changelogReadAdd(read, [g.idOf('長いイベント')], NOW);
  const opened = new Set(['長いイベント']);
  for (let i = 2500; i >= 100; i -= 50) { const titles = Array.from({ length: 50 }, (_, k) => `知らせ${i - k}`); titles.forEach(t => opened.add(t)); read = g.changelogReadAdd(read, titles.map(g.idOf), NOW); }
  const left = g.unread(read);
  check(`印は${g.CHANGELOG_READ_MAX}件まで`, read.ids.length <= g.CHANGELOG_READ_MAX && g.CHANGELOG_READ_MAX <= 1000, `${read.ids.length}件・${JSON.stringify(read).length}字`);
  check('上限で落とした物は NEW に戻らない(開催中のイベントも)', !left.some(t => opened.has(t)), left.filter(t => opened.has(t)).slice(0, 3).join());
  check('まだ開いていない新しい物は NEW のまま', Array.from({ length: 50 }, (_, i) => `知らせ${i}`).every(t => left.includes(t)));
}
{ // しばらく来ていない人: 7日以上ならタブごとに新しい30件まで。毎日来る人には当てない
  const list = Array.from({ length: 80 }, (_, i) => item(`新${i}`, 0.1 + i * 0.1)).concat(Array.from({ length: 50 }, (_, i) => item(`直${i}`, 0.15 + i * 0.1, { type: 'fix' })), [event('催し', 9), item('細かい', 0.12, { minor: true }), item('ずっと前', 40)]);
  const g = load(list), start = g.changelogReadLoad(null, false, [g.idOf('ずっと前')], NOW), at = (day) => g.unread(g.changelogReadForReturn(start, day, NOW)), n = (l, c) => l.filter(t => t.startsWith(c)).length;
  const away = at('2026-08-03'), daily = at('2026-08-04');
  check('7日ぶりの人: タブごとに新しい30件だけ NEW・イベントは残る', n(away, '新') === 30 && n(away, '直') === 30 && away.includes('新29') && !away.includes('新30') && away.includes('催し') && away.includes('細かい'), `更新${n(away, '新')}・不具合${n(away, '直')}`);
  check('6日ぶりまでの人: 1件も減らさない', daily.length === 132, String(daily.length));
  check('前に来た日が分からない人は、久しぶりとして扱う', at(null).length === away.length && at('こわれ').length === away.length);
  const once = g.changelogReadForReturn(start, '2026-08-03', NOW);
  check('もう1度起動しても、それ以上は減らない', JSON.stringify(g.changelogReadForReturn(once, '2026-08-10', NOW)) === JSON.stringify(once));
}
{ const g = load([item('x', 1)]); check('入口の数は大きくなりすぎない', g.changelogBadgeText(3) === '3' && g.changelogBadgeText(99) === '99' && g.changelogBadgeText(2377) === '99+', g.changelogBadgeText(2377)); }
if (process.argv.includes('--logic')) { console.log(bad ? `NG ${bad}件` : 'OK 計算の部分'); process.exit(bad ? 1 : 0); }

// ===== 本物の画面 =====
let pw; try { pw = require('playwright'); } catch (_) { console.log('SKIP: playwright が無いので画面は見ない'); process.exit(bad ? 1 : 0); }
const { reachNews } = require('../boot/pass-boot'), { unfoldNews } = require('./news-unfold');
const http = require('http');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const KEY = 'mh_changelog_read_v1', CUT = '2026-12-19 23:10';
const TODAY = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10), AWAY = new Date(Date.now() + 5 * 3600000 - 14 * DAY).toISOString().slice(0, 10);
const login = (day) => JSON.stringify({ currentDay: 1, lastGrantedPeriod: day, totalLoginDays: 9 });
const keep = { mh_login_bonus: login(TODAY), mh_changelog_timed_seen_fix_v1: 'true', mh_changelog_seen_update: JSON.stringify(CUT), mh_changelog_seen_issue: JSON.stringify(CUT) };
const PEOPLE = {
  今遊んでいる人: keep,
  初めての人: {},
  '2週間ぶりの人': { ...keep, mh_login_bonus: login(AWAY) },
  保存が壊れた人: { ...keep, [KEY]: '{"v":1,"base":' },
  全部読んだことにする人: keep,
};
async function visit(browser, port, who, seed) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } }), errs = [];
  await ctx.route(u => u.hostname !== 'localhost', r => r.abort()); // 本番へは1つも送らない
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e.message || e)));
  await p.addInitScript(s => { if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1'); for (const k of Object.keys(s)) localStorage.setItem(k, s[k]); }, seed);
  const boot = async () => { await p.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await reachNews(p, { timeout: 90000 }); };
  const open = async () => { await p.waitForFunction(() => { if (document.querySelector('[data-news-board]')) return true; const b = [...document.querySelectorAll('button')].find(x => /お知らせ/.test(x.innerText || '')); if (b) b.click(); return false; }, null, { timeout: 30000, polling: 400 }); await p.waitForTimeout(300); };
  const close = async () => { await p.locator('.mh-title-dialog--changelog [data-mh-back]').click(); await p.waitForFunction(() => !document.querySelector('[data-news-board]')); };
  const tab = async (label, id) => { await p.locator('.mh-changelog-tabs button', { hasText: label }).click(); await p.waitForSelector(`[data-news-board="${id}"],[data-changelog-event-empty]`); };
  // 画面に出ている数(aria-label は止めない本当の数)と、中身から数えた正しい数
  const look = () => p.evaluate((key) => {
    const read = changelogReadNormalize(JSON.parse(localStorage.getItem(key))), ids = new Set(read ? read.ids : []), pins = new Set(changelogPinnedEntries().map(e => e.id));
    // 数は、遊びごとの札の枚数(同じ遊びは何件でも1。留める物は1件で1枚)。n は中の件数
    const left = (t) => changelogEntriesOfTab(t).filter(e => !pins.has(e.id) && !changelogIsMinor(e) && changelogIsUnread(read, ids, e.id)), now = Date.now(), ev = [...pins].filter(id => changelogIsUnread(read, ids, id, true));
    const cards = (list) => new Set(list.map(e => (newsPinned(e, now) ? e.id : newsPlayOf(e)))).size, count = (t) => cards(left(t));
    const num = (sel) => { const e = document.querySelector(sel); return e ? Number((e.getAttribute('aria-label') || '').replace(/\D/g, '')) : 0; };
    const tabs = [...document.querySelectorAll('.mh-changelog-tabs button')], of = (name) => { const b = tabs.find(x => x.innerText.includes(name)), e = b && b.querySelector('em'); return e ? Number(e.getAttribute('aria-label').replace(/\D/g, '')) : 0; };
    return { ok: !!read, want: { update: count('update'), issue: count('issue'), event: ev.length }, cards: cards([...left('update'), ...left('issue')]) + ev.length, n: { update: left('update').filter(e => !changelogMayPin(e, now)).length, issue: left('issue').filter(e => !changelogMayPin(e, now)).length } /* 30件の数えに入らない物(イベントの終わりの知らせなど。開くまで残す決まり)は除く */, raw: left('update').length, left: [...left('update'), ...left('issue')].map(e => e.id).concat(ev).sort(), tab: { update: of('更新情報'), issue: of('不具合情報'), event: of('イベント') }, entry: num('em[data-changelog-entry-count]'), all: CHANGELOG_ENTRIES.length,
      old: ['update', 'issue'].map(t => localStorage.getItem(`mh_changelog_seen_ids_${t}`)).join('|'), newer: (cut => changelogEntriesOfTab('update').filter(e => e.date > cut && !pins.has(e.id) && !changelogIsMinor(e) && !changelogMayPin(e, now)).length)('2026-12-19 23:10') };
  }, KEY);
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), text = (v) => `更新${v.tab.update}枚${v.n.update}件・イベント${v.tab.event}・不具合${v.tab.issue}枚${v.n.issue}件`;
  try {
    await boot(); await open(); const a = await look();
    check(`${who}: お知らせが開き、タブの数が中身と合う`, a.ok && same(a.tab, a.want), text(a));
    if (who === '今遊んでいる人') check(`${who}: 前に読んだ日時より後の物だけ NEW`, a.n.update === a.newer && a.n.update > 0 && a.n.update < a.all / 4, `${a.n.update}/${a.all}件`);
    else if (who === '2週間ぶりの人') check(`${who}: タブごとに30件まで`, a.n.update === 30 && a.n.issue === 30, text(a));
    else if (who !== '全部読んだことにする人') check(`${who}: 昔の物が NEW で並ばない`, a.n.update === 0 && a.n.issue === 0, text(a));
    // 「NEW」のタブ(2026-12-26 r1223-864): NEW がある時だけ最初に出て、3つのタブのまだ押していない題が全部、二重に無く並ぶ
    const sum = a.cards; await unfoldNews(p, { scope: '[data-news-board="new"]', past: false }); const inNew = await p.evaluate(() => { const b = document.querySelector('[data-news-board="new"]'), l = document.querySelector('[data-changelog-list]'); if (!b) return { on: false, tab: [...document.querySelectorAll('.mh-changelog-tabs button')].some(x => x.innerText.includes('NEW')) };
      const ids = [...b.querySelectorAll('[data-news-id]')].map(e => e.dataset.newsId), em = document.querySelector('[data-changelog-new-unread]'); return { on: true, same: [...ids].sort().join(), n: ids.length, uniq: new Set(ids).size, marks: [...b.querySelectorAll('[data-news-id] [data-changelog-toggle] .mhn-new')].length, cards: b.querySelectorAll('[data-news-item="new"]').length, num: em ? +em.dataset.changelogNewUnread : 0, minor: ids.filter(id => changelogIsMinor(CHANGELOG_ENTRIES.find(e => e.id === id))).length }; });
    check(`${who}: 「NEW」のタブは、NEW がある時だけ最初に出て全部並ぶ`, sum ? inNew.on && [inNew.uniq, inNew.marks].every(x => x === inNew.n) && inNew.same === a.left.join() && inNew.cards === sum && inNew.num === sum && !inNew.minor : !inNew.on && !inNew.tab, JSON.stringify({ sum, ...inNew, same: undefined }));
    await tab('不具合情報', 'issue'); await tab('イベント', 'event'); await tab('更新情報', 'update'); await close(); const entry = await look();
    check(`${who}: 入口の数は「NEW」のタブの札の枚数(同じ遊びは1)`, entry.entry === a.cards, String(entry.entry));
    await open(); const b = await look(); check(`${who}: タブを替えても、閉じても NEW が残る`, same(b.tab, a.tab) && same(b.left, a.left), text(b));
    if (who === '今遊んでいる人') {
      await tab('更新情報', 'update'); const head = p.locator('[data-news-play][data-news-item="new"] .mhn-playhead').first(); await head.click(); await p.waitForTimeout(200); check(`${who}: 札を開いただけでは減らない`, same((await look()).left, a.left)); await unfoldNews(p, { scope: '[data-news-play].is-unfold', past: false }); await p.locator('[data-news-play].is-unfold [data-news-id] [data-changelog-toggle]').first().click(); await p.waitForTimeout(200); const c = await look();
      check(`${who}: 1件開くと、その分だけ減る`, c.left.length === a.left.length - 1 && c.raw === a.raw - 1 && c.n.issue === a.n.issue && same(c.tab, c.want), text(c));
      await close(); await boot(); await open(); const d = await look(); check(`${who}: ゲームを開き直しても同じ`, same(d.tab, c.tab) && same(d.left, c.left) && d.old === a.old, text(d));
    }
    if (who === '全部読んだことにする人' && await p.locator('[data-news-read-all]').count()) {
      await p.locator('[data-news-read-all]').click(); await p.locator('[data-news-read-all-ask] [data-mh-back]').click(); check(`${who}: キャンセルでは減らない`, same((await look()).tab, a.tab));
      await p.locator('[data-news-read-all]').click(); await p.locator('[data-news-read-all-yes]').click(); await p.waitForTimeout(200); const c = await look();
      check(`${who}: 押すと3つのタブが全部0になる`, !c.tab.update && !c.tab.issue && !c.tab.event && await p.locator('.mhn-new').count() === 0, text(c));
      await close(); await boot(); await open(); const d = await look(); check(`${who}: 開き直しても0のまま・ボタンも出ない`, same(d.tab, c.tab) && d.old === a.old && await p.locator('[data-news-read-all]').count() === 0 && await p.locator('[data-news-board="update"]').count() === 1 && await p.locator('.mh-changelog-tabs button', { hasText: 'NEW' }).count() === 0, text(d));
    }
    check(`${who}: 今までの既読のキーを書きかえない・JSのエラーが無い`, (await look()).old === a.old && !errs.length, errs.slice(0, 2).join(' / '));
  } catch (e) { check(`${who}: 最後まで進む`, false, String(e.message || e).split('\n')[0]); }
  await ctx.close();
}
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await Promise.all(Object.entries(PEOPLE).map(([who, seed]) => visit(browser, server.address().port, who, seed)));
  await browser.close(); server.close(); console.log(bad ? `NG ${bad}件` : 'OK 全部通りました'); process.exit(bad ? 1 : 0);
})();

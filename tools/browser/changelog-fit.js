// 撮り比べの中で使う: 今回足した・直した更新履歴の項目だけを窓で開いて測る(2026-12-22 窓口)。
// 撮り比べは両方の版に枝の data/changelog.js を配る(中身が増えるたびに赤くしないため)。
// そのぶん、足した項目の崩れは比べても出ないので、ここで はみ出し・切れ・折れ・絵の欠け を直に測る。
'use strict';
const vm = require('vm');

const FILE = 'monster-hero/data/changelog.js';
// 測り残しは出さない(超えたら NG)。まとめた直しで多いときは PR を分ける
const MAX_ENTRIES = 150;
// 細い端末の幅も測る(撮り比べの大きさに足す)
const NARROW = { tag: 'semai', w: 320, h: 640, name: '細い縦', sa: { top: 0, bottom: 0, left: 0, right: 0 } };

const entriesOf = (text) => {
  const box = {};
  vm.createContext(box);
  vm.runInContext(`${text}\n;this.__list=CHANGELOG;`, box, { timeout: 10000 });
  return JSON.parse(JSON.stringify(box.__list));
};
// 枝で足した・直した項目
const changedEntries = (baseText, headText) => {
  const before = new Set(entriesOf(baseText).map((e) => JSON.stringify(e)));
  return entriesOf(headText).filter((e) => !before.has(JSON.stringify(e)));
};
// 枝で消した項目(題が無くなった物)。そろえて配ると見た目には出ないので、件数を結果に出す
const removedEntries = (baseText, headText) => {
  const now = new Set(entriesOf(headText).map((e) => e.title));
  return entriesOf(baseText).filter((e) => !now.has(e.title));
};
// 出す時を決めた項目(visibleFrom)を測るときの時計。いちばん遅い時刻の1時間後まで進める
const clockFor = (entries, now) => entries.reduce((at, e) => { const from = Date.parse(e.visibleFrom); return Number.isFinite(from) ? Math.max(at, from + 3600e3) : at; }, now);
// 項目が指す絵の道(monster-hero/ から)。版の印(?v=)は外す
const imagesOf = (entries) => [...new Set((JSON.stringify(entries).match(/images\/[\w./-]+\.(?:png|jpe?g|webp|gif|svg)/gi) || []).map((p) => `monster-hero/${p}`))];

// ページの中で実行する。開いてある項目を測って、崩れの一覧を返す(項目が無ければ null)
const inPage = async (title) => {
  const plain = (t) => String(t).replace(/[\u200B-\u200D\u2060]/g, ''); // 折り位置の見えない字は比べない
  const list = document.querySelector('[data-changelog-list]');
  // 新しいお知らせの画面(公開の印 homeRefresh)は、開いた1件の札か行([data-news-id])がまるごと項目になる
  const item = document.querySelector('[data-changelog-list] [data-news-board]')
    ? [...document.querySelectorAll('[data-changelog-list] [data-news-id][data-changelog-open="1"]')].find((s) => s.querySelector('[data-changelog-detail]') && [...s.querySelectorAll('[data-changelog-toggle] b')].some((b) => plain(b.textContent) === plain(title)))
    : [...document.querySelectorAll('[data-changelog-detail] .mh-changelog-item')].find((s) => { const b = s.querySelector('b'); return b && plain(b.textContent) === plain(title); });
  if (!list || !item) return null;
  const issues = [];
  const label = (el) => `${el.tagName.toLowerCase()}「${(el.textContent || el.getAttribute('alt') || '').trim().slice(0, 30)}」`;
  for (const img of item.querySelectorAll('img')) {
    img.loading = 'eager';
    img.scrollIntoView({ block: 'center' });
    if (!img.complete) await new Promise((done) => { img.addEventListener('load', done); img.addEventListener('error', done); setTimeout(done, 8000); });
    if (img.style.display === 'none' || !img.naturalWidth) issues.push(`絵が読めない: ${img.getAttribute('src')}`);
  }
  item.scrollIntoView({ block: 'start' });
  const box = list.getBoundingClientRect();
  for (const el of [item, ...item.querySelectorAll('*')]) {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (cs.display === 'none' || cs.visibility === 'hidden' || (!r.width && !r.height)) continue;
    if (r.right > box.right + 1 || r.left < box.left - 1) issues.push(`はみ出し: ${label(el)}`);
    else if (el.clientWidth && el.scrollWidth > el.clientWidth + 1 && !/auto|scroll/.test(cs.overflowX)) issues.push(`横にあふれる: ${label(el)}`);
    if (/hidden|clip/.test(cs.overflowY) && el.clientHeight && el.scrollHeight > el.clientHeight + 1) issues.push(`縦に切れる: ${label(el)}`);
  }
  // 折れ: 行の頭に来てはいけない字(japanese-linebreak-check.js と同じ並び)と、英単語・数字の途中
  const badHead = /[ー。、』」）】〉》〕｝ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ：；！？]/;
  const blockOf = (node) => { let el = node.parentElement; while (el && el !== item && getComputedStyle(el).display.startsWith('inline')) el = el.parentElement; return el; };
  const walker = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let prev = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const block = blockOf(node);
    for (let i = 0; i < node.data.length; i++) {
      const ch = node.data[i];
      if (/\s/.test(ch)) { if (prev) prev.joined = false; continue; }
      range.setStart(node, i); range.setEnd(node, i + 1);
      const r = range.getClientRects()[0];
      if (!r || !r.width) continue;
      if (prev && prev.block === block && r.top > prev.top + r.height * 0.5) {
        const near = node.data.slice(Math.max(0, i - 8), i + 8);
        if (badHead.test(ch)) issues.push(`行の頭に「${ch}」が来る: …${near}…`);
        else if (prev.joined && /[A-Za-z0-9]/.test(ch) && /[A-Za-z0-9]/.test(prev.ch)) issues.push(`英単語・数字の途中で折れる: …${near}…`);
      }
      prev = { block, top: r.top, ch, joined: true };
    }
  }
  return [...new Set(issues)].slice(0, 8);
};

// 新しいお知らせの画面で、いま一覧に出ている物から、題の項目を開く(畳んだ行は先に開いておく)。まだ出ていなければ false
const openNews = (title) => {
  const plain = (x) => String(x).replace(/[\u200B-\u200D\u2060]/g, '');
  const item = [...document.querySelectorAll('[data-changelog-list] [data-news-id]')].find((el) => [...el.querySelectorAll('[data-changelog-toggle] b')].some((b) => plain(b.textContent) === plain(title)));
  if (!item) return false;
  if (item.dataset.changelogOpen !== '1') item.querySelector('[data-changelog-toggle]').click();
  return true;
};
// 畳んだ行を開き、題の一覧のうち、いま出ている物を返す
const shownNews = async (titles) => {
  const plain = (x) => String(x).replace(/[\u200B-\u200D\u2060]/g, '');
  const list = document.querySelector('[data-changelog-list]');
  for (let i = 0; i < 9; i++) { // 札 → 直した所・前の更新 と、中へ順にひらく
    const folds = [...list.querySelectorAll('[data-news-fold][aria-expanded="false"]')];
    if (!folds.length) break;
    folds.forEach((b) => b.click()); await new Promise((done) => setTimeout(done, 60));
  }
  const shown = new Set([...list.querySelectorAll('[data-news-id] [data-changelog-toggle] b')].map((b) => plain(b.textContent)));
  return titles.filter((t) => shown.has(plain(t)));
};
// 続きを出す。もう無ければ false
const moreNews = async () => {
  const more = [...document.querySelectorAll('[data-changelog-list] [data-news-more]')];
  if (!more.length) return false;
  more.forEach((b) => b.click()); await new Promise((done) => setTimeout(done, 120));
  return true;
};
const openOld = (t) => {
  const row = [...document.querySelectorAll('[data-changelog-list] article[data-changelog-group]')].find((a) => {
    const peek = a.querySelector('[data-changelog-peek]');
    const plain = (x) => String(x).replace(/[\u200B-\u200D\u2060]/g, '');
    return peek ? plain(peek.textContent).includes(plain(t)) : [...a.querySelectorAll('.mh-changelog-item b')].some((b) => plain(b.textContent) === plain(t));
  });
  if (!row) return false;
  if (row.getAttribute('data-changelog-open') !== '1') row.querySelector('[data-changelog-toggle]').click();
  return true;
};
// 更新履歴の窓で、題の項目を全部開いて測る。返り値は 題 → 崩れの一覧(どのタブにも無い題は入らない)
//   タブは1回ずつだけ開き、一覧を下へ送りながら、出てきた物をその場で測る。前は項目ごとに3つのタブを開き直して
//   2500件を超える一覧を毎回最後まで出していたので、束(20件)の計測だけで15分を超えた(2026-12-26)
const measureRows = async (s, titles) => {
  const got = new Map(), left = () => titles.filter((t) => !got.has(t));
  const take = async (title, opener) => { if (!await s.page.evaluate(opener, title)) return; await s.wait(600); got.set(title, await s.page.evaluate(inPage, title)); };
  for (const tab of ['更新情報', 'イベント', '不具合情報']) {
    if (!left().length) break;
    await s.page.locator('.mh-changelog-tabs button', { hasText: tab }).first().click({ timeout: 8000 });
    await s.wait(400);
    if (!await s.page.evaluate(() => !!document.querySelector('[data-changelog-list] [data-news-board]'))) { for (const t of left()) await take(t, openOld); continue; }
    for (let turn = 0; turn < 200 && left().length; turn++) {
      for (const t of await s.page.evaluate(shownNews, left())) await take(t, openNews);
      if (!left().length || !await s.page.evaluate(moreNews)) break;
    }
  }
  return got;
};

// session(size) で開いた画面を使って測る。返り値は { measured, skipped, issues:[{ size, title, what }] }
const measure = async ({ entries, sizes, session, open }) => {
  // 開発メモ(dev)は窓に出ない。出す時や合図を持つ項目(releaseFlag・unreleasedFlag・visibleFrom)は、窓に無ければ「まだ出ない」に数える
  const skipped = entries.filter((e) => e.dev === true).map((e) => e.title);
  const targets = entries.filter((e) => e.dev !== true).slice(0, MAX_ENTRIES);
  const gated = (e) => !!(e.releaseFlag || e.unreleasedFlag || e.visibleFrom);
  const issues = [];
  const total = entries.filter((e) => e.dev !== true).length;
  if (total > MAX_ENTRIES) issues.push({ size: '全部', title: '(測り残し)', what: `足した・直した項目が ${total} 件あり、${MAX_ENTRIES} 件を超える分を測れない。PR を分ける` });
  if (!targets.length) return { measured: 0, skipped, issues };
  for (const size of sizes) {
    const s = await session(size);
    try {
      if (!await open(s)) { issues.push({ size: size.name, title: '(全部)', what: '更新履歴の窓が開けない' }); continue; }
      const got = await measureRows(s, [...new Set(targets.map((e) => e.title))]);
      for (const e of targets) {
        const what = got.get(e.title) || null;
        if (what === null && gated(e)) { if (!skipped.includes(e.title)) skipped.push(e.title); }
        else if (what === null) issues.push({ size: size.name, title: e.title, what: '更新履歴の窓に見つからない' });
        else for (const w of what) issues.push({ size: size.name, title: e.title, what: w });
      }
    } catch (error) {
      issues.push({ size: size.name, title: '(途中)', what: `測れなかった: ${String(error.message).split('\n')[0].slice(0, 120)}` });
    } finally { await s.close(); }
  }
  return { measured: targets.length, skipped, issues };
};

module.exports = { FILE, NARROW, MAX_ENTRIES, changedEntries, removedEntries, clockFor, imagesOf, measure };

// 更新履歴とヘルプを「起動で読む小さい一覧」と「開いた時に読む本文」に分ける(2026-12-24 r1223-389 社長の選択「HOME のメモリを軽くする」)。
//
//   node tools/split-late-text.js          … 4つのファイルを作り直す(build.js の中の stamp-version.js が毎回呼ぶ)
//   node tools/split-late-text.js --check  … 書き出さず、いまの中身と合っているかだけ見る
//
// 正本は今までどおり monster-hero/data/changelog.js と help.js(人が直すのはこの2つだけ。検査もこの2つを読む)。
//   data/changelog-list.js … CHANGELOG から本文(items)を外した物 / data/changelog-body.js … 項目の印(id) → 本文
//   data/help-list.js      … help.js から頁の本文(blocks)を外した物 / data/help-body.js … 頁の id → 本文
// 読む側は 16-late-text.jsx の LATE_TEXT。
//
// 本文が無くても今と同じに決まるよう、本文から決まる物は一覧に書いておく:
//   ・既読の印(id)。本文からも作るので、ここで作って fixedId に書く(作り方は本体の changelogEntryId をそのまま借りる)
//   ・遊びの分類(group)。本文を見ないと決まらない項目だけ書く(changelogGroupIdOf を借りる)
//   ・助手の告知(assistantNotice)の付いた項目は、本文が告知のセリフになるので、一覧にも本文を残す
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { createHash } = require('crypto');

const GAME = path.join(__dirname, '..', 'monster-hero');
const FILES = ['data/changelog-list.js', 'data/changelog-body.js', 'data/help-list.js', 'data/help-body.js'];
// 起動の途中で本文を書き替える頁(data/mhsave-backup.js)。後から読むと書き替えが効かないので、一覧に残す
const HELP_KEEP = ['settings', 'backup'];
const NOTE = '// tools/split-late-text.js が data/changelog.js・data/help.js から作る。直接直さない\n';

const read = (rel) => fs.readFileSync(path.join(GAME, rel), 'utf8');
const js = (value) => JSON.stringify(value).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const lines = (list) => `[\n${list.map(js).join(',\n')}\n]`;
const versioned = (rel, text) => `${rel}?v=${createHash('sha256').update(text).digest('hex').slice(0, 12)}`;
const run1 = (code, name) => vm.runInNewContext(code, {}, { filename: name, timeout: 10000 });
const cut = (text, from, to) => {
  const a = text.indexOf(from), b = text.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`本体の「${from}」〜「${to}」が見つかりません(tools/split-late-text.js の目印を直してください)`);
  return text.slice(a, b);
};

// 本体と同じ決め方(印と分類)
const rules = () => {
  const src = read('src/parts/17-release-changelog-login-missions.jsx');
  return run1(`${cut(src, 'const changelogEntryId = entry =>', '\n};')}\n};\n${cut(src, 'const CHANGELOG_GROUPS =', '\n// 日付(降順)')}\n({ changelogEntryId, changelogGroupIdOf })`, '17(一部)');
};

const splitChangelog = (entries, { changelogEntryId, changelogGroupIdOf }) => {
  const body = {};
  const list = entries.map((entry) => {
    const { items, idTitle, ...rest } = entry;
    const id = changelogEntryId(entry);
    const out = { ...rest, fixedId: id };
    if (!Array.isArray(items) || entry.assistantNotice) return items === undefined ? out : { ...out, items };
    if (body[id] && js(body[id]) !== js(items)) throw new Error(`更新履歴に、印が同じで本文が違う項目があります: ${entry.title}`);
    body[id] = items;
    const group = changelogGroupIdOf(entry);
    return changelogGroupIdOf(out) === group ? out : { ...out, group };
  });
  return { list, body };
};
const splitHelp = (categories) => {
  const body = {};
  const list = categories.map((category) => ({ ...category, topics: category.topics.map((topic) => {
    if (HELP_KEEP.includes(topic.id) || !Array.isArray(topic.blocks)) return topic;
    if (Object.hasOwn(body, topic.id)) throw new Error(`ヘルプの頁の id が重なっています: ${topic.id}`);
    const { blocks, ...rest } = topic;
    body[topic.id] = blocks;
    return rest;
  }) }));
  return { list, body };
};

const make = () => {
  const out = {};
  const news = splitChangelog(run1(`${read('data/changelog.js')}\nCHANGELOG`, 'changelog.js'), rules());
  out['data/changelog-body.js'] = `${NOTE}(window.__mhLateText=window.__mhLateText||{}).changelog=${js(news.body)};\n`;
  out['data/changelog-list.js'] = `${NOTE}const CHANGELOG_BODY_FILE = '${versioned('data/changelog-body.js', out['data/changelog-body.js'])}';\nconst CHANGELOG = ${lines(news.list)};\n`;
  const source = read('data/help.js');
  const h = run1(`${source}\n({ HELP_CATEGORIES, HELP_INTRO })`, 'help.js');
  const help = splitHelp(h.HELP_CATEGORIES);
  out['data/help-body.js'] = `${NOTE}(window.__mhLateText=window.__mhLateText||{}).help=${js(help.body)};\n`;
  // help.js の表より後ろ(画面との対応表・文を取り出す関数)は、そのまま写す
  const tail = source.slice(source.indexOf('\nconst HELP_SCREEN_COVERAGE ='));
  if (!tail.startsWith('\nconst HELP_SCREEN_COVERAGE =')) throw new Error('help.js の HELP_SCREEN_COVERAGE が見つかりません');
  out['data/help-list.js'] = `${NOTE}const HELP_BODY_FILE = '${versioned('data/help-body.js', out['data/help-body.js'])}';\nconst HELP_INTRO = ${js(h.HELP_INTRO)};\nconst HELP_CATEGORIES = ${lines(help.list)};\n${tail}`;
  return out;
};

const run = ({ check = false } = {}) => {
  const made = make(), stale = [];
  for (const rel of FILES) {
    const full = path.join(GAME, rel);
    if (fs.existsSync(full) && fs.readFileSync(full, 'utf8') === made[rel]) continue;
    stale.push(rel);
    if (!check) fs.writeFileSync(full, made[rel]);
  }
  return { stale, sizes: Object.fromEntries(FILES.map((rel) => [rel, Buffer.byteLength(made[rel])])) };
};

module.exports = { run, make, FILES, HELP_KEEP };

if (require.main === module) {
  const check = process.argv.includes('--check'), r = run({ check });
  console.log(Object.entries(r.sizes).map(([f, n]) => `${f} ${Math.round(n / 1024)}KB`).join(' / '));
  if (check && r.stale.length) { console.error(`NG: 作り直しが要ります: ${r.stale.join('・')}(node tools/build.js)`); process.exit(1); }
}

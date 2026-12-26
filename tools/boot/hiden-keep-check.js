#!/usr/bin/env node
// 秘伝のツール(モンヒロの外の公開ページ)の保存を、モンヒロが消したり古い内容に戻したりしないかの見張り(2026-12-26 r1226-123)。
//   node tools/boot/hiden-keep-check.js
//   ① モンヒロの中に、前のツールの入口・部品・ページが残っていない
//   ② 復元: 端末に秘伝(lmf_hiden_v1)が1セットでもあれば、3つの鍵とも触らない。中身が読めないときも触らない
//   ③ 復元: 秘伝の鍵が無いか0セットのときだけ、セーブにある分を書く。セーブに無い鍵は消さない
//   ④ 書き出しには、今までどおり3つとも入る
//   ⑤ ファイル(2か所)・コード・クラウドの復元が、どれも同じ口を通る。ほかに lmf_ へ触る所が無い
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${!cond && detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const partsDir = 'monster-hero/src/parts';
const parts = fs.readdirSync(path.join(ROOT, partsDir)).filter((f) => f.endsWith('.jsx')).map((f) => [f, read(`${partsDir}/${f}`)]);
const src = read('monster-hero/data/mhsave-backup.js');
const KEYS = ['lmf_aisho_v1', 'lmf_hiden_v1', 'lmf_hiden_seeded'];

// ①
ok('① monster-hero/atsutool/ が無い', !fs.existsSync(path.join(ROOT, 'monster-hero/atsutool')));
const left = [...parts, ['site-source.html', read('tools/site-source.html')], ['sw.js', read('monster-hero/sw.js')]].filter(([, s]) => /atsutool/i.test(s)).map(([f]) => f);
ok('① 入口・重ね表示・先読みに、前のツールの名前が残っていない', left.length === 0, left.join(' / '));

// 本物の mhsave-backup.js を、偽の端末の保存で動かす
function device(initial) {
  const store = new Map(Object.entries(initial));
  const touched = [];
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { touched.push(k); store.set(k, String(v)); },
    removeItem: (k) => { touched.push(k); store.delete(k); },
    key: (i) => [...store.keys()][i] ?? null,
    get length() { return store.size; },
  };
  const window = { localStorage, location: { reload() {} }, requestAnimationFrame: () => 0 };
  const document = { readyState: 'complete', documentElement: { dataset: {} }, querySelector: () => null, querySelectorAll: () => [], addEventListener() {} };
  vm.runInNewContext(src, { window, document, MutationObserver: class { observe() {} }, setTimeout: () => 0 });
  const lmf = () => JSON.stringify(KEYS.map((k) => localStorage.getItem(k)));
  return { window, store, lmf, touched, restore: (save) => window.mhApplyBackupRestore(save, Object.keys(save).filter((k) => k.startsWith('mh_'))) };
}
const OLD = { lmf_aisho_v1: '{"o":1}', lmf_hiden_v1: '[{"id":"old"}]', lmf_hiden_seeded: '1' };
const SAVE = { mh_onboarded: 'true', mh_gold: '777', ...OLD };
const run = (dev, save = SAVE) => { const d = device({ mh_onboarded: 'true', mh_gold: '1', ...dev }); const before = d.lmf(); d.restore(save); return { d, before, after: d.lmf(), wrote: d.touched.filter((k) => k.startsWith('lmf_')) }; };

// ② 触らない
const KEEP = {
  '1セットある': { lmf_hiden_v1: '[ {"id":"new"} ]', lmf_aisho_v1: '{"n":2}', lmf_hiden_seeded: '1' },
  '秘伝だけある(ほかの2つは無い)': { lmf_hiden_v1: '[{"id":"new"}]' },
  '壊れた文字列': { lmf_hiden_v1: '[{"id":"new"', lmf_aisho_v1: '{"n":2}' },
  '空の文字列': { lmf_hiden_v1: '' },
  '配列でない(知らない形)': { lmf_hiden_v1: '{"units":[]}' },
  'null の文字': { lmf_hiden_v1: 'null' },
};
for (const [name, dev] of Object.entries(KEEP)) {
  const r = run(dev);
  ok(`② ${name}: 3つの鍵に1度も書かない・1文字も変わらない`, r.wrote.length === 0 && r.before === r.after, `${r.before} → ${r.after}`);
  ok(`② ${name}: mh_ のセーブは戻る`, r.d.store.get('mh_gold') === '777');
}

// ③ 戻す
const all = JSON.stringify(KEYS.map((k) => OLD[k]));
for (const [name, dev] of Object.entries({ '鍵が無い': {}, '0セット': { lmf_hiden_v1: '[]', lmf_aisho_v1: '{"n":2}' }, '0セット(空白入り)': { lmf_hiden_v1: ' [ ] ' }, '秘伝は無く、ほかの鍵だけある': { lmf_aisho_v1: '{"n":2}', lmf_hiden_seeded: '1' } })) {
  ok(`③ ${name}: 3つともセーブの内容になる`, run(dev).after === all);
}
const noTool = run({ lmf_hiden_v1: '[]', lmf_aisho_v1: '{"n":2}', lmf_hiden_seeded: '1' }, { mh_onboarded: 'true', mh_gold: '777' });
ok('③ セーブに3つとも無ければ、何も書かず消さない', noTool.wrote.length === 0 && noTool.before === noTool.after);
const twice = device({ mh_onboarded: 'true' }); twice.restore(SAVE); twice.store.set('lmf_hiden_v1', '[{"id":"old"},{"id":"added"}]'); const kept = twice.lmf(); twice.restore(SAVE);
ok('③ 戻したあとで足した秘伝は、同じセーブをもう1度戻しても残る', twice.lmf() === kept);

// ④
const out = device({ mh_gold: '1', ...OLD, lmf_other: 'x' }).window.mhAddExtraBackupKeys({});
ok('④ 書き出しに3つとも入る(ほかの lmf_ は入れない)', JSON.stringify(out) === JSON.stringify(OLD), JSON.stringify(out));
ok('④ 60-app.jsx の2か所とクラウドの書き出しが、同じ口を呼ぶ', parts.map(([, s]) => (s.match(/window\.mhAddExtraBackupKeys\(data\);/g) || []).length).reduce((a, b) => a + b, 0) === 3 && /addExtraBackupKeys\(data\);\s*return btoa/.test(src));

// ⑤
const calls = Object.fromEntries(parts.map(([f, s]) => [f, (s.match(/window\.mhApplyBackupRestore\((?:decoded\.)?data, /g) || []).length]).filter(([, n]) => n));
ok('⑤ コード・ファイル・クラウドの復元が、共通の口を呼ぶ', JSON.stringify(calls) === JSON.stringify({ '26-cloud-save.jsx': 1, '60-app.jsx': 2 }), JSON.stringify(calls));
ok('⑤ mhsave-backup.js のファイルの復元も、共通の口を呼ぶ', /applyBackupRestore\(data, keys\);\s*setMessage/.test(src));
const others = [...parts, ...fs.readdirSync(path.join(ROOT, 'monster-hero/data')).filter((f) => f.endsWith('.js') && f !== 'mhsave-backup.js').map((f) => [f, read(`monster-hero/data/${f}`)]), ['site-source.html', read('tools/site-source.html')]]
  .filter(([, s]) => /lmf_|localStorage\.clear\(/.test(s)).map(([f]) => f);
ok('⑤ ほかに lmf_ へ触る所・保存を丸ごと消す所が無い', others.length === 0, others.join(' / '));

console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
process.exit(failed ? 1 : 0);

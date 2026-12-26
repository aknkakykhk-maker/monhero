#!/usr/bin/env node
// 秘伝のツール(モンヒロの外の公開ページ)の保存を、モンヒロが消したり古い内容に戻したりしないかの見張り(2026-12-26 r1226-123)。
//   node tools/boot/hiden-keep-check.js
//   ① モンヒロの中に、前のツールの入口・部品・ページが残っていない
//   ② 復元: 秘伝(lmf_hiden_v1)と初回投入の印(lmf_hiden_seeded)は、端末の秘伝が無いか0セットのときだけ書く
//   ③ 復元: 育成プラン(lmf_aisho_v1)は、端末のプランが無いか空のときだけ書く。どちらも、中身が読めないときは触らない・消さない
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

// ②③ 秘伝とプランの全部の組み合わせ。戻すか残すかは、それぞれの状態だけで決まる
const HIDEN = { // [端末の値, 戻すか]
  '秘伝なし': [null, true], '0セット': ['[]', true], '0セット(空白入り)': [' [ ] ', true],
  '秘伝あり': ['[ {"id":"new"} ]', false], '秘伝が壊れた文字列': ['[{"id":"new"', false], '秘伝が空の文字列': ['', false], '秘伝が知らない形': ['{"units":[]}', false], '秘伝が null の文字': ['null', false],
};
const PLAN = {
  'プランなし': [null, true], 'プランが空 {}': ['{}', true], 'プランが空の文字列': ['', true],
  'プランあり': ['{ "n" : 2 }', false], 'プランが壊れた文字列': ['{"n":', false], 'プランが配列(知らない形)': ['[]', false], 'プランが null の文字': ['null', false],
};
for (const [hn, [hv, hBack]] of Object.entries(HIDEN)) for (const [pn, [pv, pBack]] of Object.entries(PLAN)) for (const seeded of [null, '0']) {
  const dev = {}; if (hv !== null) dev.lmf_hiden_v1 = hv; if (pv !== null) dev.lmf_aisho_v1 = pv; if (seeded !== null) dev.lmf_hiden_seeded = seeded;
  const r = run(dev);
  const want = JSON.stringify([pBack ? OLD.lmf_aisho_v1 : pv, hBack ? OLD.lmf_hiden_v1 : hv, hBack ? OLD.lmf_hiden_seeded : seeded]);
  const wrote = [...(pBack ? ['lmf_aisho_v1'] : []), ...(hBack ? ['lmf_hiden_seeded', 'lmf_hiden_v1'] : [])].sort();
  ok(`②③ ${hn} × ${pn} × 印${seeded === null ? 'なし' : 'あり'}: 秘伝は${hBack ? '戻す' : '残す'}・プランは${pBack ? '戻す' : '残す'}`, r.after === want && JSON.stringify([...r.wrote].sort()) === JSON.stringify(wrote) && r.d.store.get('mh_gold') === '777', `${r.before} → ${r.after}`);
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

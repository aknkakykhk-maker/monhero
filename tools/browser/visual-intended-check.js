#!/usr/bin/env node
// 撮り比べの控え(visual-intended.json)が、緩くならないことを見張る(2026-12-22 窓口)。
//   ① 判定そのもの: まとめ書き・前方一致・上限超え・控えていない画面・main に残った控えが、通らないこと(わざと壊した入力で確かめる)
//   ② 今のファイルの書き方
//   ④ 助手のひとことの固定が、今の本体に効いていること
//   ③ main に残った控え: main の上では空であること。枝でこのファイルを直すときは、残った分を消してから足すこと
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const V = require('./visual-intended');
const { SCENES, SIZES } = require('./compare-scenes');

const ROOT = path.resolve(__dirname, '..', '..');
const sceneIds = SCENES.map((s) => s.id), sizeTags = SIZES.map((z) => z.tag);
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) ng += 1; };
const git = (args) => { try { return execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (e) { return null; } };

// ① わざと壊した入力
const good = { scene: sceneIds[0], size: sizeTags[0], maxRate: 5, reason: '見出しの色を変えた', ok: 'r1222-001' };
check('正しい書き方は誤り0', V.problems([good], sceneIds, sizeTags).length === 0);
for (const [name, bad] of [
  ['全部を許す書き方', { ...good, scene: '*' }],
  ['前方一致の書き方', { ...good, scene: `${sceneIds[0].slice(0, 3)}*` }],
  ['大きさをまとめる書き方', { ...good, size: '*' }],
  ['知らない項目(all)', { ...good, all: true }],
  ['上限が無い', { ...good, maxRate: undefined }],
  ['上限が100%', { ...good, maxRate: 100 }],
  ['社長の OK の記録が無い', { ...good, ok: '' }],
  ['PR の番号だけの OK', { ...good, ok: '#10513' }],
  ['理由が無い', { ...good, reason: '' }],
]) check(`${name}は通らない`, V.problems([bad], sceneIds, sizeTags).length > 0);
check('同じ画面・大きさを2回は通らない', V.problems([good, { ...good, maxRate: 9 }], sceneIds, sizeTags).length > 0);
const diff = (extra = {}) => ({ id: good.scene, size: good.size, rate: 3, ...extra });
const rows = V.ledgerRows('- 2026-12-22 r1222-001 社長「OK」\n- 2026-12-22 進め方 r1222-002 …\n  本文で r9999-999 に触れただけ\n');
check('台帳の行の番号を拾う(見出しの後ろの番号も)', rows.has('r1222-001') && rows.has('r1222-002') && !rows.has('r9999-999'));
check('台帳に無い番号は通らない', V.problems([{ ...good, ok: 'r9999-999' }], sceneIds, sizeTags, (id) => rows.has(id)).length > 0);
const gitStub = (tree, body) => (args) => { if (args[0] === 'rev-parse') return 'x'; if (args[0] === 'ls-tree') return tree; if (body === null) throw Error('読めない'); return body; };
const throws = (fn) => { try { fn(); return false; } catch (e) { return true; } };
const onlyBranch = (args) => (args[0] === 'ls-tree' ? 'f\n' : args[0] === 'show' && args[1].startsWith('HEAD:') ? '- 2026-12-22 r1222-002 枝で足した行\n' : args[0] === 'show' ? '- 2026-12-22 r1222-001 社長「OK」\n' : 'x');
check('枝の台帳に足しただけの番号は通らない(main の台帳を見る)', !V.ledgerAt(onlyBranch, 'BASE').has('r1222-002') && V.ledgerAt(onlyBranch, 'BASE').has('r1222-001')
  && /INTENDED\.ledgerAt\(run, base\)/.test(fs.readFileSync(path.join(__dirname, 'visual-compare-check.js'), 'utf8')));
check('main に控えがまだ無いときは空', V.readAt(gitStub('', null), 'b', V.FILE) === null);
check('main の控えが読めない・壊れているときは落とす', throws(() => V.readAt(gitStub('f\n', null), 'b', V.FILE)) && throws(() => V.parse(V.readAt(gitStub('f\n', '{'), 'b', V.FILE))));
check('上限の内の違いは意図した違いになる', !!V.apply([diff()], [good])[0].intended);
check('実際の違いに対して緩すぎる上限は落ちる', !V.apply([diff()], [{ ...good, maxRate: 99 }])[0].intended && !V.apply([diff({ rate: 40 })], [{ ...good, maxRate: 46 }])[0].intended && !!V.apply([diff({ rate: 40 })], [{ ...good, maxRate: 44 }])[0].intended);
check('上限を超えた違いは落ちる', !V.apply([diff({ rate: 5.1 })], [good])[0].intended);
check('絵の大きさが変わった違いは控えられない', !V.apply([diff({ sizeChanged: true })], [good])[0].intended);
check('控えていない画面の違いは落ちる', !V.apply([diff({ id: sceneIds[1] })], [good])[0].intended);
check('控えていない大きさの違いは落ちる', !V.apply([diff({ size: sizeTags[1] })], [good])[0].intended);
check('main に残った控え(同じ OK の番号)は、次の PR には効かない', V.effective([good], [good]).length === 0 && V.effective([{ ...good, maxRate: 90 }], [good]).length === 0);
check('この PR で足した控えは効く', V.effective([good], []).length === 1);

// ② 今のファイル
let entries = [];
try { entries = V.parse(fs.readFileSync(path.join(ROOT, V.FILE), 'utf8')); } catch (e) { check('控えのファイルが読める', false, e.message); }
const run = (args) => execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
let rows0 = null;
if (entries.length) { try { rows0 = V.ledgerAt(run, (git(['merge-base', 'origin/main', 'HEAD']) || 'HEAD').trim()); } catch (e) { check('main の台帳が読める', false, String(e.message).split('\n')[0]); rows0 = new Map(); } }
const bad = V.problems(entries, sceneIds, sizeTags, rows0 ? (id) => rows0.has(id) : undefined);
check('控えのファイルの書き方に誤りが無い', bad.length === 0, bad.slice(0, 4).join(' / '));

// ③ 残った控え
const onMain = git(['merge-base', '--is-ancestor', 'HEAD', 'origin/main']) !== null && git(['status', '--porcelain', '--', V.FILE]) === '';
if (onMain) check('main に控えが残っていない(前の PR の分は消す)', entries.length === 0, entries.map((e) => `${e.scene}/${e.size}(${e.ok})`).join(' '));
else {
  const base = (git(['merge-base', 'origin/main', 'HEAD']) || '').trim();
  let before = [];
  try { before = base ? V.parse(V.readAt(run, base, V.FILE)) : []; } catch (e) { check('main の控えが読める', false, String(e.message).split('\n')[0]); }
  const left = V.leftovers(entries, before);
  const now = fs.existsSync(path.join(ROOT, V.FILE)) ? fs.readFileSync(path.join(ROOT, V.FILE), 'utf8') : '';
  const edited = base ? (git(['show', `${base}:${V.FILE}`]) || '') !== now : false;
  if (edited) check('控えを直すときは、main に残った分を消してから足している', left.length === 0, left.map((e) => `${e.scene}/${e.size}(${e.ok})`).join(' '));
  else if (left.length) console.log(`注意: main に残った控えが ${left.length} 件ある(この PR では効かない。消してよい): ${left.map((e) => `${e.scene}/${e.size}(${e.ok})`).join(' ')}`);
}
// ④ 助手のひとことの固定(stable-shot.js): 本体の「せりふを選ぶ関数」に効き、何回呼んでも・ほかで乱数を引いても同じせりふになる(2026-12-23)
{
  const { fixLines, stableInit } = require('./stable-shot');
  const fixed = fixLines(fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8'));
  check('助手のひとことを固定できる(せりふを選ぶ関数の形が変わっていない)', !!fixed, 'stable-shot.js の LINE_FROM を直す');
  const pick = (noise) => {
    const vm = require('vm'), box = vm.createContext({ console }); box.window = box;
    vm.runInContext(`(${stableInit})(${Date.UTC(2026, 11, 1)})`, box);
    vm.runInContext(fixed, box);
    return vm.runInContext(`(() => { const out = []; for (let i = 0; i < 6; i++) { for (let k = 0; k < ${noise} * i; k++) Math.random(); out.push(pickAssistantLine('rhythmHome', null, 1, 'mua').t); } return JSON.stringify(out); })()`, box);
  };
  if (fixed) { const a = pick(0), b = pick(7); check('同じ場面のひとことは、呼んだ回数とほかの乱数で変わらない', a === b && new Set(JSON.parse(a)).size === 1, `${a} / ${b}`); }
}
// ⑤ 撮り直し(visual-retry.js): 違いが出た画面と、撮れなかった画面を1回だけ。撮れなかった画面が多ければ撮り直さず赤(2026-12-24 #10706)
{
  const { retryPairs, MISSED_MAX } = require('./visual-retry');
  const pairs = Array.from({ length: 20 }, (_, i) => [{ id: `s${i}` }, 'tate']), at = (...n) => n.map((i) => ({ id: `s${i}`, size: 'tate' }));
  const ids = (r) => r.again.map(([sc]) => sc.id).join(',');
  check('違いが出た画面と、撮れなかった画面を撮り直す', ids(retryPairs(pairs, at(1), [...at(3), ...at(3)])) === 's1,s3');
  check('何も無ければ撮り直さない', ids(retryPairs(pairs, [], [])) === '');
  check('撮れなかった画面が多いときは、違いの分だけ撮り直す', ids(retryPairs(pairs, at(1), at(...Array.from({ length: MISSED_MAX + 1 }, (_, i) => i + 2)))) === 's1');
}
console.log(ng ? `${ng}件のNGがあります` : 'すべてOK');
process.exit(ng ? 1 : 0);

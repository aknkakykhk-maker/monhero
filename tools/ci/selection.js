// 行で絞る案。入力は従来の方法で選び終えた検査。過去の結果でも同じ関数を使う。
'use strict';
const fs = require('fs');
const path = require('path');
const { words, readSignals } = require('./selection-lines');
const { libChains } = require('../run-checks-deps');
const { SCREEN_CHECKS } = require('../run-checks-common-window');
const { PROTECT_RE } = require('../run-checks-protect');
const ROOT = path.resolve(__dirname, '../..');
const PLAYBACK = ['audio/bgm-check.js', 'audio/bgm-head-skip-check.js'];
const SCREENS = new Set(['browser/visual-compare-check.js', 'ui/rhythm-edge-band-check.js',
  'mode/rhythm-rotated-screens-check.js', 'mode/rhythm-notch-screens-check.js']);
const baseOf = c => c.replace(/ --part .*/, '');
const markers = src => new Set(src.match(/\b(?:mh_[a-zA-Z0-9_]+|data-[\w-]+)\b/g) || []);
const add = (map, key, c) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(c);
};

// 広さはそのPRで選ばれた本数ではなく、全検査のうち何本がその名前を使うかで測る。
function catalog(rc, areas = rc.discoverAreas()) {
  const all = [...new Set([...areas].filter(([k]) => k !== 'ci').flatMap(([, list]) => list))];
  const sources = new Map();
  for (const c of all) {
    const file = path.join(ROOT, 'tools', c.split(' ')[0]);
    if (fs.existsSync(file)) sources.set(c, fs.readFileSync(file, 'utf8'));
  }
  const libraries = new Map();
  for (const [c, deps] of libChains(all)) {
    for (const lib of deps) add(libraries, path.relative(ROOT, lib).split(path.sep).join('/'), c);
  }
  const rules = [];
  const fixed = new Set([...rc.REQUIRED, ...rc.REQUIRED.map(c => c.replace(/ --check$/, '')),
    ...rc.alwaysChecks(), ...SCREEN_CHECKS.map(([, c]) => c)]);
  // 部品全体にかかる決まりは、変更行の名前や過去の赤では拾えない。
  // 従来の選び方で入ったものは残す。画面の比較だけは下の音の表専用の判定に従う。
  for (const rule of rc.FORCE_CHECKS) {
    if (rc.isBroadForceRule(rule)) {
      for (const c of rule.checks) if (!SCREENS.has(c)) fixed.add(c);
    } else rules.push(rule);
  }
  const index = indexSources(sources, { libraries, rules, fixed });
  // 単独で動かす確認用の道具もある。変更したものだけを、検査と同じ基準で調べる。
  index.toolMarkers = file => {
    if (!/^tools\/(?!art-sources\/|out\/|node_modules\/)(?:[\w-]+\/)*[\w.-]+\.js$/.test(file)) return [];
    if (!index.markers.has(file)) {
      const src = path.join(ROOT, file);
      index.markers.set(file, fs.existsSync(src) ? markers(fs.readFileSync(src, 'utf8')) : new Set());
    }
    return index.markers.get(file);
  };
  return index;
}

function indexSources(sources, { libraries = new Map(), rules = [], fixed = new Set() } = {}) {
  const users = new Map(), readers = new Map(), byFile = new Map(), images = new Set();
  for (const [c, src] of sources) {
    byFile.set('tools/' + c.split(' ')[0], markers(src));
    // 絵の範囲の表を別の道具で照合する検査も対象。名前に image が無いことがある。
    if (/(?:^image\/|images?[/'"-]|[-/]art-|[-/]visual-|\.(?:png|webp|jpe?g)\b)/i.test(c + '\n' + src)) images.add(c);
    for (const word of new Set(words(src))) add(users, word, c);
    for (const name of src.match(/[\w.-]+\.(?:jsx?|json|css|html)\b/g) || []) add(readers, name, c);
  }
  return { sources, libraries, rules, fixed, users, readers, markers: byFile, images };
}

function select(picked, times, files, signal, index) {
  // 検査だけの直し、対応外の形式のみの直しは、絞る根拠が無い。新曲の全体検査も維持する。
  const names = new Set(signal.names);
  if (!files.some(f => f.startsWith('monster-hero/')) || (!names.size && !signal.sound && !signal.image)
      || picked.some(c => c.includes(' --song '))) {
    return { selected: picked, omitted: [] };
  }
  const keep = new Set(index.fixed), changed = new Set(files);
  for (const f of files) {
    // 直した検査・共通の道具と同じ保存キーや画面の目印を使う、別の検査を拾う。
    for (const name of index.markers.get(f) || index.toolMarkers?.(f) || []) names.add(name);
    for (const c of index.libraries.get(f) || []) keep.add(c);
    const readers = index.readers.get(path.basename(f));
    if (readers && (readers.size <= 30 || f.startsWith('tools/'))) for (const c of readers) keep.add(c);
    for (const rule of index.rules) if (rule.re.test(f)) {
      // 音の表の行だけなら、音の仕組みそのものを変えた時の一括指定は当てない。
      if (signal.audioOnly && /\/(?:13-bgm-and-rhythm-settings|14-audio)\.jsx$/.test(f)) continue;
      for (const c of rule.checks) if (!signal.audioOnly || !SCREENS.has(c)) keep.add(c);
    }
  }
  if (signal.sound) for (const c of PLAYBACK) keep.add(c);
  if (!signal.audioOnly) for (const c of SCREENS) keep.add(c);
  for (const name of names) {
    const checks = index.users.get(name);
    if (checks && checks.size <= 60) for (const c of checks) keep.add(c);
  }
  const omitted = [];
  const selected = picked.filter(command => {
    const c = baseOf(command);
    if (!index.sources.has(c) || !Number.isFinite(times[c]) || times[c] < 10) return true;
    if (changed.has('tools/' + c.split(' ')[0]) || keep.has(c) || PROTECT_RE.test(c)) return true;
    if (signal.image && index.images.has(c)) return true;
    omitted.push(command);
    return false;
  });
  return { selected, omitted };
}

function filesAt(repo, from, head) {
  // 生成後の本体や台の照合結果は混ぜない。履歴を検証するときも同じ差分を使う。
  return require('child_process').execFileSync('git', ['diff', '--no-ext-diff', '--no-textconv', '--no-renames', '--name-only', '-z', from, head, '--'],
    { cwd: repo, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).split('\0').filter(Boolean);
}

function forPr(rc, picked, base, times) {
  const from = require('child_process').execFileSync('git', ['merge-base', base || 'origin/main', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const files = filesAt(ROOT, from, 'HEAD');
  const signal = readSignals(ROOT, from, 'HEAD', files);
  return select(picked, times, files, signal, catalog(rc)).selected;
}

module.exports = { forPr, filesAt, select, catalog, indexSources, baseOf };

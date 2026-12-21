// 手元とPRで同じ基点を使う。全曲版の demo ID を比較し、複数曲の同時追加にも対応する。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '../..');
const data = 'monster-hero/data/rhythm-mode.js';
function ids(source) {
  const values = vm.runInNewContext(source + '\n;RHYTHM_DEMO_SONG_IDS', {}, {timeout:15000});
  if (!Array.isArray(values) || !values.length || values.some(id => !/^[a-z0-9_]+$/.test(id)) || new Set(values).size !== values.length)
    throw Error('曲IDの一覧が不正です');
  return Array.from(values);
}
function additions(files, base='origin/main') {
  if (!files.includes(data) && !files.some(f=>f.startsWith('monster-hero/rhythm-charts/'))) return [];
  const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:32*1024*1024});
  const ref = git('merge-base',base,'HEAD').trim();
  const before = new Set(ids(require('../site-revision').readAt(ref,data).toString()));
  return ids(fs.readFileSync(path.join(root,data),'utf8')).filter(id=>!before.has(id));
}
function extend(plan, areas, songs) {
  if (!songs.length) return;
  const add = (command,kind,why) => {
    if (plan.picked.includes(command)) return;
    plan.picked.push(command);
    plan.kind.set(command,kind);
    plan.reasons.set(command,why);
  };
  // 新曲手順の従来の一式をPRでも必ず実行。夜間だけの物も新曲PRではここへ戻す。
  for (const area of ['mode','newsong','audio','changelog']) {
    for (const c of areas.get(area)) add(c,'songFull','新曲の全体検査 '+area);
  }
  for (const id of songs) {
    add('mode/new-song.js --song '+id,'song','追加した譜面 '+id);
    add('audio/rhythm-loudness-check.js --song '+id,'song','追加した音源 '+id);
    add('mode/rhythm-stall-check.js --song '+id,'songFull','新曲の重さ '+id);
  }
}
module.exports = {ids, additions, extend};

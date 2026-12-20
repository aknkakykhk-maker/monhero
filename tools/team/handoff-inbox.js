#!/usr/bin/env node
// node tools/team/handoff-inbox.js [--watch]
// node tools/team/handoff-inbox.js --check <依頼ID>  … origin/main に当たるか1枚ずつ仮の索引で点検
// 窓口・部署共用。未返信(pending)と返信後に依頼文・差分が変わった物(updated)を JSON で表示。本文・差分は実行しない。
// --watch は2分ごとに更新があった一覧だけ表示。受領・採用・保留の判断は窓口に残す。
'use strict';
const { execFileSync } = require('child_process');
const { ROOT, deptsOfFile } = require('./lib');
const fs = require('fs');
const os = require('os');
const path = require('path');
const branch = 'chappy/beat-quest-handoff';
const dir = 'docs/progress/beat-quest-handoff';
// ls-tree -rz の名前はタブや改行を含み得る。差分本体を読まず、同名で中身が替わったときも通知する。
function treeBlobs(tree) {
  const blobs = new Map();
  for (const row of tree.split('\0')) {
    const m = /^\d+ blob ([a-f0-9]+)\t([\s\S]+)$/.exec(row);
    if (m) blobs.set(m[2], m[1]);
  }
  return blobs;
}
// 窓口が返信を入れたコミットの題に「【引受待ち】依頼ID 担当 次の一手」を添えると、
// 10分たっても「【受領】依頼ID 担当 次の一手」等の記録がない物を再掲。本文には立ち入らない。
function followUp(waiting, now = Date.now()) {
  return waiting.filter(item => now - item.since >= 10 * 60000).map(item => item.id);
}
function inbox(blobs, log) {
  // --first-parent の新しい順で比べる。時計のずれに依存せず、同じコミットの返信と変更は再掲しない。
  const last = new Map();
  let order = 0, event;
  const states = new Map();
  for (const row of log.split('\0')) {
    const header = /^[a-f0-9]{40,64}(?: (\d+) (.*))?$/.exec(row);
    if (header) {
      order++;
      const m = /^【(引受待ち|ミハリ待ち|引き継ぎ待ち|受領|保留|完了)】\s*([^\s/]+)\s+(\S+)\s+(.+)$/.exec(header[2] || '');
      event = m && { state: m[1], id: m[2], owner: m[3], next: m[4], since: Number(header[1]) * 1000 };
      continue;
    }
    const file = row.replace(/^\n/, '');
    if (!file.startsWith(dir + '/')) continue;
    const name = file.slice(dir.length + 1);
    if (event && !states.has(event.id) && blobs.has(name) && blobs.has('requests/' + event.id + '.md') &&
        [`replies/${event.id}-claude.md`, `replies/${event.id}.md`].includes(name)) states.set(event.id, event);
    const id = /^requests\/([^/]+)(?:\.md|\/[\s\S]+\.(?:patch|diff))$/.exec(name)?.[1];
    const key = id ? 'requests/' + id : name;
    if (!last.has(key)) last.set(key, order);
  }
  const patches = new Map();
  for (const file of blobs.keys()) {
    const id = /^requests\/([^/]+)\/[\s\S]+\.(?:patch|diff)$/.exec(file)?.[1];
    if (!id) continue;
    if (!patches.has(id)) patches.set(id, []);
    patches.get(id).push(file);
  }
  const pending = [], updated = [];
  for (const file of blobs.keys()) {
    const id = /^requests\/([^/]+)\.md$/.exec(file)?.[1];
    if (!id || id === 'README') continue;
    const replies = ['replies/' + id + '-claude.md', 'replies/' + id + '.md'].filter(f => blobs.has(f));
    const files = patches.get(id) || [];
    const row = { id, patches: files, blobs: Object.fromEntries([file, ...files].map(f => [f, blobs.get(f)])) };
    if (!replies.length) pending.push(row);
    else if (replies.every(f => last.get('requests/' + id) < last.get(f))) updated.push(row);
  }
  const waiting = [...states.values()].filter(x => x.state.endsWith('待ち'));
  return { pending, updated, waiting, counts: { pending: pending.length, withPatch: pending.filter(x => x.patches.length).length, updated: updated.length } };
}
function pending(paths) {
  return inbox(new Map(paths.map(p => [p, ''])), '').pending.map(({ id, patches }) => ({ id, patches }));
}
const options = { cwd: ROOT, encoding: 'utf8', timeout: 90000, maxBuffer: 32 << 20 };
const git = (...args) => execFileSync('git', args, { ...options, stdio: 'pipe' });

// 採否の違う案を一緒に当てない。逆向きに当たるときも、重複の候補として人に戻す。
function inspect(base, patch, cwd = ROOT) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'handoff-'));
  try {
    const env = { ...process.env, GIT_INDEX_FILE: path.join(temp, 'index') };
    const run = (args, input) => execFileSync('git', args, { ...options, env, cwd, input, stdio: ['pipe', 'pipe', 'pipe'] });
    run(['read-tree', base]);
    const files = run(['apply', '--numstat', '-z'], patch).split('\0').filter(Boolean).map(s => s.replace(/^[^\t]+\t[^\t]+\t/, ''));
    const departments = [...new Set(files.flatMap(f => deptsOfFile(f).map(d => d.id)))];
    const fits = (...args) => {
      try { run(['apply', '--cached', '--check', ...args], patch); return true; }
      catch (e) { if (e.status !== 1) throw e; return false; }
    };
    return { files, departments, result: fits() ? '適用候補' : fits('--reverse') ? '重複候補' : '要調整' };
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
function scan(id, previousSha) {
  const ref = 'refs/remotes/origin/' + branch;
  git('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', 'origin', 'refs/heads/' + branch + ':' + ref);
  const sha = git('rev-parse', '--verify', ref).trim();
  if (sha === previousSha) return null; // 見回りで変更がなければ履歴も読まない
  const blobs = treeBlobs(git('ls-tree', '-rz', sha + ':' + dir, '--', 'requests', 'replies'));
  if (!id) {
    const log = git('log', '--first-parent', '--no-renames', '--name-only', '-z', '--format=%H %ct %s', sha, '--', dir + '/requests/', dir + '/replies/');
    return { sha, ...inbox(blobs, log) };
  }
  const paths = [...blobs.keys()];
  if (id.includes('/') || !paths.includes('requests/' + id + '.md')) throw new Error('依頼が見つかりません');
  git('fetch', '--quiet', '--no-tags', '--no-write-fetch-head', 'origin', 'refs/heads/main:refs/remotes/origin/main');
  const base = git('rev-parse', '--verify', 'refs/remotes/origin/main').trim();
  const patches = paths.filter(p => p.startsWith('requests/' + id + '/') && /\.(patch|diff)$/.test(p));
  return { sha, base, id, patches: patches.map(file => {
    const patch = execFileSync('git', ['cat-file', 'blob', sha + ':' + dir + '/' + file], { ...options, encoding: 'buffer' });
    return { file, blob: blobs.get(file), ...inspect(base, patch) };
  }) };
}
if (require.main === module) {
  const [mode, id, extra] = process.argv.slice(2);
  const watch = mode === '--watch';
  if (extra || (mode === '--check' ? !id : mode && (!watch || id))) throw new Error('使い方: handoff-inbox.js [--watch | --check 依頼ID]');
  let previous, snapshot;
  function tick() {
    try {
      snapshot = scan(id, snapshot?.sha) || snapshot;
      const result = id ? snapshot : { ...snapshot, followUp: followUp(snapshot.waiting) };
      const key = JSON.stringify(watch ? [result.pending, result.updated, result.waiting, result.followUp] : result);
      if (previous !== key) console.log(JSON.stringify({ at: new Date().toISOString(), ...result }));
      previous = key;
    } catch (e) {
      console.error('受信箱を確認できません。未返信ゼロとは扱わず窓口で確認してください。', e.message);
      if (!watch) process.exitCode = 1;
      previous = snapshot = undefined;
    }
  }
  tick();
  if (watch) setInterval(tick, 120000);
}
module.exports = { pending, inspect, treeBlobs, inbox, followUp };

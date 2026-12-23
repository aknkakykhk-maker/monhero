// 配信の更新時刻。同じ版を別の機械で組み立てても日時が変わらないようにする。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const template = 'tools/site-source.html';
const version = 'monster-hero/version.json';
// Tailwind の設定とテーマも CSS の生成元。どちらかだけを直しても配信内容が変わる。
const styles = ['tools/build-tailwind.js', 'tools/theme/halloween-theme-css.js'];
// 配らない絵の決まり。変えると公開する物とダウンロードの一覧が変わる(2026-12-22)
const artRule = 'tools/image/unpublished-art.js';
const inputs = ['index.html', 'monster-hero', template, ...styles, artRule];
const git = (...args) => execFileSync('git', args, {cwd:root, stdio:'pipe', encoding:'utf8', maxBuffer:64<<20}).trim();
const commit = ref => git('rev-parse','--verify','--end-of-options',ref+'^{commit}');
const tracked = (sha, file) => git('ls-tree','--name-only',sha,'--',file) === file;
function fromStamp(stamp) {
  assert.match(stamp,/^\d{4}-\d\d-\d\d \d\d:\d\d$/);
  const epoch = Date.parse(stamp.replace(' ','T')+':00+09:00')/1000;
  assert.equal(asJst(epoch),stamp,'配信の日時が不正です');
  return epoch;
}
function asJst(epoch) {
  assert.ok(Number.isSafeInteger(epoch) && epoch>0, '版の時刻を秒で指定してください');
  return new Date((epoch+9*3600)*1000).toISOString().slice(0,16).replace('T',' ');
}
function recorded(sha) {
  return fromStamp(JSON.parse(git('show',sha+':'+version)).build);
}
function at(ref) {
  const sha = commit(ref);
  if (!tracked(sha,template)) return recorded(sha);
  // main へ入った時点で決める。道具・資料だけなら直近の配信時刻を引き継ぐ。
  const change = git('log','-1','--first-parent','--format=%H',sha,'--',...inputs);
  assert.match(change,/^[a-f0-9]{40}$/,'配信の変更が見つかりません');
  const parent = git('rev-list','-1','--parents',change).split(' ')[1];
  assert.ok(parent,'配信の基点まで履歴を取得してください（浅い取得では版を決めません）');
  // 初回の移行は同じ物を配る。全件照合が1バイトでも違えば公開できない。
  if (!tracked(parent,template)) return recorded(parent);
  const epoch = Number(git('log','-1','--format=%ct',change));
  asJst(epoch);
  return epoch;
}
function worktree() {
  // 分離した組み立て場所には履歴がない。呼び出し元が該当の版を確定して渡す。
  const provided = process.env.MH_SITE_SOURCE_DATE_EPOCH;
  if (provided !== undefined) {
    assert.match(provided,/^[1-9]\d*$/);
    asJst(Number(provided));
    return Number(provided);
  }
  const head = commit('HEAD');
  if (!tracked(head,template)) return recorded(head);
  if (!git('diff','--name-only',head,'--',...inputs) &&
      !git('ls-files','--others','--exclude-standard','--',...inputs)) return at(head);
  // 手元の未記録の編集だけは従来の時刻で試せる。公開時は必ず確定済みの版を再生成する。
  return Math.floor(Date.now()/1000);
}
module.exports = {template,version,inputs,commit,tracked,fromStamp,asJst,at,worktree};

// 撮影の道具の小さな配り口を、古い版(git のコミット)の画面に切り替える(社長の指摘の較正 tools/browser/president-eye-calibrate.js)。
// SHOT_REV=<コミット> のとき、その版と今とで違うファイルだけ git から読んで配る(作業ツリーを作らない。1つ 3.6GB あるため)。
// 指定が無いときは何もしない(今の作業ツリーのファイルをそのまま配る)。
'use strict';
const path = require('path');
const {revision,differences} = require('../site-revision');

const make = (ROOT, rev = process.env.SHOT_REV) => {
  if (!rev) return null;
  if (path.resolve(ROOT) !== path.resolve(__dirname,'../..')) throw Error('比較する場所が違います');
  const base = revision(rev);
  const changed = new Set(differences(rev));
  const cache = new Map();
  // SHOT_SAME_FILES(カンマ区切り)の道は古い版を配らず、今のファイルを配る(撮り比べが更新履歴の中身をそろえる・2026-12-22)
  const same = new Set(String(process.env.SHOT_SAME_FILES || '').split(',').filter(Boolean));
  // 配るファイル(ROOT からの相対の道)の中身。違わない物は null(今のファイルを使う)。古い版に無い物は false
  const fromRev = (rel) => {
    const p = rel.replace(/^\/+/, '').split(path.sep).join('/');
    if (same.has(p)) return null;
    if (!base.has(p)) return false;
    if (!changed.has(p) && !base.files.has(p)) return null;
    if (cache.has(p)) return cache.get(p);
    const buf = base.get(p);
    cache.set(p, buf);
    return buf;
  };
  fromRev.changedCount = changed.size;
  return fromRev;
};

// http の配り口から呼ぶ: 古い版の中身を返せたら true
const serve = (fromRev, ROOT, file, res, type) => {
  if (!fromRev) return false;
  const buf = fromRev(path.relative(ROOT, file));
  if (buf === null) return false;
  if (buf === false) { res.writeHead(404); res.end(); return true; }
  res.writeHead(200, { 'Content-Type': type || 'application/octet-stream' });
  res.end(buf);
  return true;
};

module.exports = { make, serve };

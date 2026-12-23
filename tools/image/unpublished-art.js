// 公開物(GitHub Pages)と「まとめてダウンロード」に入れない絵の決まり(2026-12-22 社長「見た目悪くしないで軽くしたい」・公開物の上限は 1GB)。
//
// 助手の全身画の原本 images/assistant/fullbody/ のうち、縮小版 images/assistant/fullbody-view/ を画面に出す服の分。
//   ゲームは data/assistants.js の assistantFullBodyImageOf で縮小版だけを読む(ASSISTANT_FULLBODY_VIEW)。
//   原本は、立ち絵・顔アイコン・縮小版を作り直す道具と縁の検査が読むので、リポジトリには残す(消さない・移さない)。
// 一覧は手で書かず、ゲームと同じ ASSISTANT_FULLBODY_VIEW から決める。新しい服も、縮小版を足せば自動で同じ決まりになる。
// 縮小版のファイルが無い絵は外さない(絵が出なくなるより、重いまま配る側へ倒す)。
// 使う所: tools/site-proof.js(公開する物の一覧)・tools/build-asset-manifest.js(ダウンロードの一覧) / 検査: tools/image/unpublished-art-check.js
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const GAME_DIR = path.resolve(__dirname, '..', '..', 'monster-hero');
const FULLBODY_RE = /^images\/assistant\/fullbody\/(([a-z0-9_-]+?)(?:__[a-z]+)?\.webp)$/;

let views = null;
function viewNames() {
  if (views) return views;
  const m = /const ASSISTANT_FULLBODY_VIEW = new Set\(\[([^\]]*)\]\)/.exec(fs.readFileSync(path.join(GAME_DIR, 'data', 'assistants.js'), 'utf8'));
  if (!m) throw Error('data/assistants.js に ASSISTANT_FULLBODY_VIEW が見つかりません');
  views = new Set([...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]));
  return views;
}
// rel は monster-hero/ からの道筋
function isUnpublishedArt(rel) {
  const m = FULLBODY_RE.exec(rel);
  return !!m && viewNames().has(m[2]) && fs.existsSync(path.join(GAME_DIR, 'images', 'assistant', 'fullbody-view', m[1]));
}
module.exports = { isUnpublishedArt, viewNames };

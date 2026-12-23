// 公開の印(全員に新しい見た目を出す HOME_REFRESH_PUBLIC_RELEASE)が入った版でも、「印が切の時の、今までの画面」を検査で見るための読み替え。
//   const { closeHomeRefresh, RELEASED } = require('../boot/refresh-closed-route');
//   const closed = await closeHomeRefresh(page か context);  … 開く前(goto の前)に呼ぶ
//   await page.goto(…); …読み終わった後… closed.confirm();   … 本当に切へ書き換わったかを確かめる(できていなければ落ちる)
// 配る JS の中の印だけを、その検査のブラウザの中で切に書き換える。ファイルは変えない。印が切の版では何もしない
const fs = require('fs'); const path = require('path');
const ON = /const HOME_REFRESH_PUBLIC_RELEASE = true/;
const RELEASED = ON.test(fs.readFileSync(path.resolve(__dirname, '..', '..', 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'));
const closeHomeRefresh = async (target) => {
  let done = 0;
  if (RELEASED) await target.route(/\/monster-hero\/(game\/17-release|game-system\.compiled)[^/]*\.js/, async (r) => {
    const res = await r.fetch(); const body = await res.text(); if (ON.test(body)) done += 1;
    await r.fulfill({ response: res, body: body.replace(ON, 'const HOME_REFRESH_PUBLIC_RELEASE = false') });
  });
  return { confirm: () => { if (RELEASED && !done) throw new Error('公開の印を切に書き換えられなかった(印の書き方か、配るファイルの名前が変わった)'); } };
};
module.exports = { closeHomeRefresh, RELEASED };

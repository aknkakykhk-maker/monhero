// 検査の中で、配信用の本体(game-system.compiled.js)を書き換えて読ませたいときの手伝い(2026-12-11 r1211-031)。
//
// index.html は本体を切れ端(GAME_CHUNKS・monster-hero/game/*.js)で読むので、game-system.compiled.js の取得を
// page.route で書き換えても、そのままでは効かない。この手伝いは、検査の中で配る index.html だけ GAME_CHUNKS を空にして、
// 本体を丸ごと(game-system.compiled.js)読ませる。ファイルは書き換えない。
//   const { useWholeGame } = require('./lib/whole-game');   // tools/boot から。ほかの場所からは相対パスを合わせる
//   await useWholeGame(page);   // page でも context でもよい。page.goto より前に呼ぶ
async function useWholeGame(target) {
  await target.route(/\/monster-hero\/(index\.html)?(\?[^/]*)?$/, async (route) => {
    const res = await route.fetch();
    const body = (await res.text()).replace(/^var GAME_CHUNKS = .*;$/m, 'var GAME_CHUNKS = [];');
    await route.fulfill({ response: res, body, headers: { ...res.headers(), 'content-type': 'text/html; charset=utf-8' } });
  });
}
module.exports = { useWholeGame };

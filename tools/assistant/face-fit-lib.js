// 助手の顔の置き方の表(monster-hero/src/parts/15-face-fit.jsx)を、道具から読む。値を書き写さず、ゲームと同じ計算を使う
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), WEB = path.join(ROOT, 'monster-hero');
// 顔の絵の道は、画面と同じ関数(data/assistants.js の assistantArtFile)で作る。書き写さずに、その2行を取り出して使う
const artFileSource = () => {
  const src = fs.readFileSync(path.join(WEB, 'data/assistants.js'), 'utf8');
  const lines = [/^const ASSISTANT_WEBP_ART_RE = .*$/m, /^const assistantArtFile = .*$/m].map((re) => (src.match(re) || [])[0]);
  if (lines.some((x) => !x)) throw new Error('data/assistants.js から assistantArtFile を取り出せない');
  return lines.join('\n');
};
const load = () => {
  const ctx = vm.createContext({ mhSmallArt: (src) => { const small = src.split('?')[0].replace(/^images\//, 'images/small-art/'); return fs.existsSync(path.join(WEB, small)) ? small : src; } });
  const read = (rel) => fs.readFileSync(path.join(WEB, rel), 'utf8');
  vm.runInContext(`${read('data/images/images-ally.js')}\n${read('data/breeder.js')}\n${artFileSource()}
${read('src/parts/15-face-fit.jsx')}
    ;var ASSISTANTS = Object.keys(FACE_FIT_FACES).map((imagePrefix) => ({ imagePrefix, imageDir: 'images/assistant' }));
    this.out = { FACE_FIT_FACES, FACE_FIT_CARDS, FACE_FIT_WINDOW, faceFitOf, faceFitCss, faceWindowStyle, assistantArtFile, items: BREEDER_MARKET_ITEMS, cards: TEACHING_CARDS };`, ctx);
  return ctx.out;
};
// { scale, x, y }(% の translate + 真ん中からの拡大)に直した形。並べて見る道具用
const asTransform = (f) => (f ? { scale: f.s, x: (f.x + f.s / 2 - .5) * 100, y: (f.y + f.s / 2 - .5) * 100 } : null);
module.exports = { load, asTransform, ROOT, WEB };

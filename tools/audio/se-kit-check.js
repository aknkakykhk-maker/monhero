// 効果音のファイルを鳴らす共通の口(monster-hero/src/parts/14-se-kit.jsx の SeKit)の決まりを確かめる。
//   重ねすぎない・止められる・止めたあとに鳴り出さない・消音で鳴らなくても壊れない
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/14-se-kit.jsx'), 'utf8');
let ng = 0;
const ok = (name, v, more = '') => { console.log(`${v ? 'OK' : 'NG'}: ${name}${v || !more ? '' : ' — ' + more}`); if (!v) ng++; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const make = ({ delay = 0, silent = false, quiet = false } = {}) => {
  const log = [];
  const Audio_ = {
    isBackgroundSeQuiet: () => quiet,
    preloadSE: (s) => log.push(['load', s]),
    fgPlaySeFile: async (s, o) => {
      if (delay) await wait(delay);
      if (silent || (o.wanted && !o.wanted())) return null;
      log.push(['play', s, o.db, o.back, o.now]);
      return { stop: (sec) => log.push(['stop', s, sec]) };
    },
  };
  const c = vm.createContext({ Audio_, setTimeout, clearTimeout, Date, Promise, Map, Number, String, Math });
  vm.runInContext(src + ';this.K=SeKit', c);
  return { K: c.K, log, n: (t, s) => log.filter((x) => x[0] === t && (!s || x[1] === `audio/se-${s}.mp3`)).length };
};
(async () => {
  ok('部品の一覧(parts.json)に、Audio_ の後ろで並んでいる(並べないとゲームに入らない)', (() => { const f = JSON.parse(fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/parts.json'), 'utf8')).parts.map((x) => x.file); return f.indexOf('14-se-kit.jsx') > f.indexOf('14-audio.jsx'); })());
  let t = make();
  t.K.load(['cb-play']); ok('先に読む', t.n('load', 'cb-play') === 1);
  t.K.play('cb-play'); t.K.play('cb-play'); await wait(5);
  ok('同じ音を続けて鳴らすと1回だけ', t.n('play', 'cb-play') === 1);
  await wait(140); t.K.play('cb-play'); await wait(5);
  ok('間が空けば、また鳴る', t.n('play', 'cb-play') === 2);
  t = make(); t.K.play('cb-hit1', { now: true }); t.K.play('cb-play'); await wait(5); { const p = t.log.filter((x) => x[0] === 'play'); ok('now を付けた音だけ、先読み無しで鳴らす', p.length === 2 && p[0][3] === true && p[1][3] === false); }
  t = make();
  ['a', 'b', 'c', 'd', 'e'].forEach((x) => { t.K.play(x, { scope: 'card' }); }); t.K.play('z', { scope: 'life' }); await wait(5);
  ok('同じ組は同時に4本まで。古い方を止める', t.n('stop', 'a') + (t.n('play', 'a') ? 0 : 1) === 1 && t.n('play', 'e') === 1 && t.n('stop', 'e') === 0, JSON.stringify(t.log));
  t.K.stop('card'); await wait(5);
  ok('組をまとめて止める(ほかの組はそのまま)', ['b', 'c', 'd', 'e'].every((x) => t.n('stop', x) === 1) && t.n('stop', 'z') === 0);
  t = make();
  t.K.play('hit', { scope: 'card', at: 60 }); t.K.play('ui', { scope: 'card', at: 20 }); await wait(40); t.K.stop('card'); await wait(60);
  ok('あとで鳴らす予約は、止めれば鳴らない', t.n('play', 'ui') === 1 && t.n('play', 'hit') === 0);
  t = make({ delay: 40 });
  t.K.play('late').stop(); await wait(80);
  ok('読み込み中に止めたら、あとから鳴り出さない', t.n('play', 'late') === 0);
  t = make();
  const h = t.K.play('win'); await wait(1400); h.stop(0.2);
  ok('長い音は、1秒より後でも止められる', t.log.some((x) => x[0] === 'stop' && x[1] === 'audio/se-win.mp3' && x[2] === 0.2));
  t = make(); t.K.home('su-step'); await wait(5);
  ok('HOME まわりの音が鳴る', t.n('play', 'su-step') === 1);
  ok('homeSe は裏の周回でも呼ばれるので、裏の印(back)を付けて鳴らす。play は付けない', t.log.some((x) => x[0] === 'play' && x[3] === true));
  t = make(); t.K.play('su-step'); await wait(5); ok('play に裏の印は付かない', t.log.some((x) => x[0] === 'play' && x[3] === false));
  t = make(); t.K.play('cb-hit1', { now: true }); t.K.play('cb-play'); await wait(5); { const p = t.log.filter((x) => x[0] === 'play'); ok('now を付けた音だけ、先読み無しで鳴らす', p.length === 2 && p[0][4] === true && p[1][4] === false); }
  t = make({ quiet: true }); t.K.home('su-step'); await wait(5);
  ok('裏の周回のあいだは、HOME まわりの音を鳴らさない', t.n('play') === 0);
  t = make({ silent: true });
  t.K.play('x'); await wait(5); t.K.stop();
  ok('消音などで鳴らない時も、控えが残らない', t.K.live().length === 0);
  const c = vm.createContext({ setTimeout, clearTimeout, Date, Promise, Map }); vm.runInContext(src + ';this.K=SeKit', c);
  let threw = false; try { c.K.load(['x']); c.K.play('x').stop(); c.K.stop(); } catch (_) { threw = true; }
  ok('音の仕組みが無い所で呼んでも壊れない', !threw);
  console.log(ng ? `${ng}件のNGがあります` : 'すべてOK'); process.exit(ng ? 1 : 0);
})();

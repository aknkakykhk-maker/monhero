// お話の種(quiet-boot-seed.js の eventStorySeed)を入れ忘れた検査に、ブラウザを開く所で自動で入れる(2027-01-01)。
//
// なぜ: 行事のたびに、期間中のお話が HOME に自動で流れて画面を覆い、種を入れ忘れた検査がまとめて落ちていた
//   (9/20 第2回の閉幕・10/15 タクティクス・10/27 話せるようになった日・元日のお正月)。1本ずつ足すやり方では、次の新しい検査がまた漏れる。
// どこで入るか: 全部の検査がブラウザを開く時に通る first-tap.js の attach。ページの種より先に入るので、検査が自分で書いた値が勝つ
// 入る検査(3つともそろった物だけ):
//   ・いま動いている物が、tools の中の「〇〇-check.js」
//   ・ゲームを起動する(TAP TO START・passTitle・passBoot)
//   ・お話の種の事を、検査にも、いっしょに読む部品にも、1つも書いていない
// 入らない検査:
//   ・自分で種を入れている物(except で外している物も)… 書いてあるとおりに動く
//   ・お話・案内そのものを見る物 … 先頭に require('../boot/auto-seed').ownStories('<理由>') と書く
// 漏れが無い事は tools/boot/quiet-boot-seed-coverage-check.js の⑧が見る
'use strict';
const fs = require('fs');
const path = require('path');
const TOOLS = path.resolve(__dirname, '..');
const SEED_WORD = /\b(?:eventStorySeed|quietBootSeed)\b/;
const OWN = /\bownStories\(\s*'([^']+)'/;
const BOOTS = /TAP TO START|passTitle|passBoot/;
const SHARED = /[\\/]boot[\\/](?:quiet-boot-seed|auto-seed|pass-boot|first-tap)\.js$/;

// 検査1本の書き方を読む。boots=ゲームを起動する / seeded=自分(か、読みこむ部品)が種を扱う / own=お話を自分で見る理由 / auto=自動で入れる
const classify = (file) => {
  const text = fs.readFileSync(file, 'utf8');
  const libs = [...text.matchAll(/require\('(\.[^']+)'\)/g)].map((m) => path.resolve(path.dirname(file), m[1])).map((p) => (fs.existsSync(`${p}.js`) ? `${p}.js` : p))
    .filter((p) => p.endsWith('.js') && fs.existsSync(p) && !SHARED.test(p));
  const boots = /chromium|playwright/.test(text) && BOOTS.test(text), own = (text.match(OWN) || [])[1] || '';
  const seeded = SEED_WORD.test(text) || libs.some((p) => SEED_WORD.test(fs.readFileSync(p, 'utf8')));
  return { text, boots, seeded, own, auto: boots && !seeded && !own };
};

// その検査に自動で入れる種(入れない検査なら null)
const autoSeedFor = (file) => {
  if (!file || !/-check\.js$/.test(file) || !path.resolve(file).startsWith(TOOLS + path.sep) || !fs.existsSync(file)) return null;
  return classify(path.resolve(file)).auto ? require('./quiet-boot-seed').eventStorySeed() : null;
};

// お話・案内そのものを見る検査が、先頭で呼ぶ印。理由を必ず書く(中では何もしない。上の classify が文字で見つける)
const ownStories = (why) => { if (typeof why !== 'string' || why.length < 4) throw new Error('ownStories には理由を書く'); };

module.exports = { autoSeedFor, classify, ownStories };

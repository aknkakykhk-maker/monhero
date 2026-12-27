// その人だけに届くお詫び(17-release-changelog-login-missions.jsx の PLAYER_COMPENSATION_GIFTS)の playerMarks に書く印を作る。
//
//   node tools/player-gift-mark.js <ギフトのid>      … PLAYER ID を1行に1つ打ち、最後に Ctrl+D。印だけを出す
//
// リポジトリは公開なので、PLAYER ID はソース・コミット・PR・資料に書かない(打つ時の引数にもしない。履歴に残るため)。
// 数字の 0 と英字の O は見分けにくい(2026-09-21 に取り違えて届かなかった)。含む時は知らせる。
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8');
const iterations = Number((/const PLAYER_GIFT_MARK_ITERATIONS = (\d+)/.exec(src) || [])[1]);
const markOf = (id, salt) => crypto.pbkdf2Sync(String(id).trim().toUpperCase(), Buffer.from(salt, 'hex'), iterations, 32, 'sha256').toString('hex');
const saltOf = (giftId) => { const at = src.indexOf(`id: '${giftId}'`); return at < 0 ? '' : (/^[^}]*?markSalt: '([0-9a-f]{32})'/.exec(src.slice(at, at + 400)) || [])[1] || ''; };
module.exports = { markOf, saltOf };
if (require.main === module) {
  const salt = saltOf(process.argv[2] || '');
  if (!salt || !iterations) { console.error('使い方: node tools/player-gift-mark.js <markSalt のあるギフトのid>   (PLAYER ID は標準入力から)'); process.exit(1); }
  const ids = fs.readFileSync(0, 'utf8').split('\n').map((x) => x.trim().toUpperCase()).filter(Boolean);
  ids.forEach((id, i) => {
    if (!/^MH-[0-9A-Z]{1,4}-[0-9A-Z]{4}$/.test(id)) { console.error(`${i + 1}つ目: PLAYER ID の形ではありません`); process.exitCode = 1; return; }
    if (/[0O1I]/.test(id.slice(3))) console.error(`${i + 1}つ目: 0とO・1とI のどれかを含みます。元の写真で見直してください`);
    console.log(markOf(id, salt));
  });
}

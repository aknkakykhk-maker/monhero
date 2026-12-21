// モンスターの立ち絵から、小さい枠で使う「小さい版」を作る(2026-10-27 社長の決定・オート無限周回のメモリ対策)。
//
//   node tools/image/make-monster-thumbs.js          … 足りない・古い小さい版を作り、一覧を書く(build.js が毎回呼ぶ)
//   node tools/image/make-monster-thumbs.js --check  … 作らずに、一覧と小さい版が今の立ち絵に合っているかだけ見る
//
// 【なぜ要るか】
// 30体ほどはアイコンが立ち絵そのもの(const X_ICON = X_IMG。1024四方前後)で、モンスターの札の 48px の丸い枠にも
// その大きさのまま展開されていた。iPhone(画素3倍)でも 48px なら 144px あれば足りるので、1体あたり約4MB を
// 約0.15MB にできる。持っているモンスターが多い人ほど効く。
//
// 【決めごと】
// ・元の立ち絵は消さない・変えない。小さい版は images/monster-thumbs/<種族のidを小文字にした名前>.png に別に置く
// ・縦横の比はそのまま、短い辺が THUMB_SHORT_SIDE になるよう縮める(object-cover で丸く切っても足りる)。
//   元が小さければ作らない(縮める意味が無い)
// ・使ってよいのは、画面での大きさが 64px 以下と分かっている枠だけ(図鑑・大きい立ち絵・染色する絵は元のまま)
// ・一覧は data/images/images-ally.js の <monster-thumbs> の間に書く。?v= は stamp-version.js が中身から打つ
// ・作り直すのは、元の立ち絵の中身が変わったときだけ(tools/image/monster-thumbs.json に元の指紋を控える)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..', '..');
const GAME = path.join(REPO, 'monster-hero');
const ALLY = path.join(GAME, 'data', 'ally-monsters.js');
const IMAGES_ALLY = path.join(GAME, 'data', 'images', 'images-ally.js');
const STATE = path.join(__dirname, 'monster-thumbs.json');
const THUMB_SHORT_SIDE = 192;
// 作る大きさの組。thumbs は小さい枠(64px 以下)用、battle は戦いの盤面(画面で 58〜85px・倍率3まで)用
//   battle は 2026-12-10 r1210-002 で足した(いちかの端末でグランドスラム2戦で絵の置き場が 47→122MB に増えた。
//   盤面のモンスターが元の立ち絵 1000〜1200px のまま 60〜70px で出ていた・docs/progress/android-crash-2026-12-10/REPORT.md)
const SETS = [
  { dir: 'monster-thumbs', short: THUMB_SHORT_SIDE, constName: 'MONSTER_THUMBS', tag: 'monster-thumbs',
    note: '小さい枠(64px 以下)で使うモンスターの小さい版' },
  { dir: 'monster-battle', short: 256, constName: 'MONSTER_BATTLE_ART', tag: 'monster-battle-art', withBefore: true,
    note: '戦いの盤面(画面で 85px 以下)で使うモンスターの絵' },
];

const hashOf = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);

function pngSize(buf) {
  if (buf.length > 24 && buf[1] === 0x50 && buf[2] === 0x4e) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  return null;
}

// 種族のid → 立ち絵のパス(ally-monsters.js の imgUrl:X_IMG と images-ally.js の const X_IMG = "…")
function monsterSources() {
  const ally = fs.readFileSync(ALLY, 'utf8');
  const images = fs.readFileSync(IMAGES_ALLY, 'utf8');
  const constPath = new Map([...images.matchAll(/const ([A-Z0-9_]+_IMG) = "(images\/monsters\/[^"?]+)(?:\?v=[0-9a-f]*)?";/g)].map(m => [m[1], m[2]]));
  const out = [];
  for (const m of ally.matchAll(/^\s*([A-Za-z0-9_]+)\s*:\s*\{\s*id\s*:\s*'([^']+)'[^\n]*?\bimgUrl\s*:\s*([A-Z0-9_]+_IMG)\b/gm)) {
    const rel = constPath.get(m[3]);
    if (rel) out.push({ id: m[2], rel });
    // 変身後の姿の絵(formAfterImgUrl:X_IMG。フロリエル・2026-12-21 社長「全部ちゃんと変身前に直して」)。
    //   ふだんの絵(imgUrl)は変身前で、変身後は攻撃の瞬間にだけ出すので、戦いの盤面用だけ作る。一覧の名前は「<id>:after」、ファイルは <id>-after.png
    const line = ally.slice(m.index, (ally.indexOf('\n', m.index + 1) + 1 || ally.length + 1) - 1);
    const afterConst = (/\bformAfterImgUrl\s*:\s*([A-Z0-9_]+_IMG)\b/.exec(line) || [])[1];
    const after = afterConst ? constPath.get(afterConst) : null;
    if (rel && after && after !== rel) out.push({ id: `${m[2]}:after`, rel: after, before: true });
  }
  return out;
}

function readState() { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) { return {}; } }

function blockOf(set, entries) {
  const lines = entries.map(e => `  ${JSON.stringify(e.id)}: "${e.thumb}",`);
  return `// <${set.tag}>\n// ${set.note}。tools/image/make-monster-thumbs.js が作る(手で書かない)\nconst ${set.constName} = {\n${lines.join('\n')}\n};\n// </${set.tag}>`;
}

function writeBlock(text, block, BEGIN, END) {
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  if (a >= 0 && b > a) return text.slice(0, a) + block + text.slice(b + END.length);
  return text.replace(/\s*$/, '\n\n') + block + '\n';
}

async function run({ check = false } = {}) {
  const state = readState();
  const next = {};
  const problems = [];
  let made = 0, count = 0, changedList = false;
  let sharp = null;
  const sources = monsterSources();
  let images = fs.readFileSync(IMAGES_ALLY, 'utf8');
  for (const set of SETS) {
    const entries = [];
    for (const { id, rel, before } of sources) {
      if (before && !set.withBefore) continue;
      const src = path.join(GAME, rel);
      if (!fs.existsSync(src)) { problems.push(`${id} の立ち絵が見つかりません(${rel})`); continue; }
      const buf = fs.readFileSync(src);
      const size = pngSize(buf);
      if (!size || Math.min(size.w, size.h) < set.short * 1.5) continue;
      // 名前は種族の id から付ける(立ち絵には SNEGUROCHKA.PNG と snegurochka.png のように大文字小文字だけ違う別の絵があり、
      // ファイル名から付けると大文字小文字を区別しない端末でぶつかる)
      const name = `${id.toLowerCase().replace(/:after$/, '-after')}.png`;
      const thumbRel = `images/${set.dir}/${name}`;
      const thumbAbs = path.join(GAME, thumbRel);
      const v = hashOf(buf);
      next[thumbRel] = v;
      entries.push({ id, thumb: thumbRel });
      if (state[thumbRel] === v && fs.existsSync(thumbAbs)) continue;
      if (check) { problems.push(`${thumbRel} が今の立ち絵から作られていません`); continue; }
      if (!sharp) sharp = require(path.join(REPO, 'tools', 'node_modules', 'sharp'));
      const scale = set.short / Math.min(size.w, size.h);
      fs.mkdirSync(path.join(GAME, 'images', set.dir), { recursive: true });
      await sharp(buf).resize(Math.round(size.w * scale), Math.round(size.h * scale), { kernel: 'lanczos3' })
        .png({ compressionLevel: 9, palette: false }).toFile(thumbAbs);
      made++;
    }
    entries.sort((a, b) => a.id.localeCompare(b.id));
    count += entries.length;
    const BEGIN = `// <${set.tag}>`, END = `// </${set.tag}>`;
    // 一覧の比べ合わせは ?v= を外してから(?v= は stamp-version.js が打つ)
    const strip = (t) => t.replace(new RegExp(`(images\\/${set.dir}\\/[^"?]+)\\?v=[0-9a-f]*`, 'g'), '$1');
    const current = images.indexOf(BEGIN) >= 0 ? strip(images.slice(images.indexOf(BEGIN), images.indexOf(END) + END.length)) : '';
    const block = blockOf(set, entries);
    if (current === block) continue;
    if (check) { problems.push(`data/images/images-ally.js の ${set.constName} が今の立ち絵と合っていません`); continue; }
    images = writeBlock(images, block, BEGIN, END);
    changedList = true;
  }
  if (check) return { ok: problems.length === 0, problems, count, made };
  if (changedList) fs.writeFileSync(IMAGES_ALLY, images);
  if (JSON.stringify(state) !== JSON.stringify(next)) fs.writeFileSync(STATE, JSON.stringify(next, null, 2) + '\n');
  return { ok: problems.length === 0, problems, count, made, changed: made > 0 || changedList };
}

module.exports = { run, monsterSources, THUMB_SHORT_SIDE };

if (require.main === module) {
  run({ check: process.argv.includes('--check') }).then(r => {
    if (!r.ok) { r.problems.forEach(p => console.error(`NG: ${p}`)); console.error('node tools/build.js を実行してください'); process.exit(1); }
    console.log(`OK: モンスターの小さい版・戦い用の絵 ${r.count}枚分(作った ${r.made}枚)`);
  }).catch(e => { console.error('NG:', e && e.message || e); process.exit(1); });
}

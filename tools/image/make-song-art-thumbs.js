// 曲えらびのジャケットから、一覧の小さい札で使う「小さい版」を作る(2026-12-05 台帳 r1205-039・熱とメモリの対策)。
//
//   node tools/image/make-song-art-thumbs.js          … 足りない・古い小さい版を作り、一覧を書く(build.js が毎回呼ぶ)
//   node tools/image/make-song-art-thumbs.js --check  … 作らずに、一覧と小さい版が今のジャケットに合っているかだけ見る
//
// 【なぜ要るか】
// ジャケットは 512〜1254 四方(r1115-143「画質を下げない」)。曲えらびの一覧は 48px の札に、その大きさのまま出していた。
// 1254 四方は展開すると1枚 約6MB で、一覧に並ぶぶんだけ端末のメモリと GPU を使う(2026-11-28 の測りで一覧の絵は約 398MB)。
// iPhone(画素3倍)でも 48px なら 144px あれば足りるので、192 四方の小さい版を別に置いて一覧だけそちらを読む。
//
// 【決めごと】(tools/image/make-monster-thumbs.js と同じ)
// ・元のジャケットは消さない・変えない。小さい版は images/song-art-thumbs/<同じ名前>.jpg に別に置く
// ・使ってよいのは一覧の小さい札(48px)だけ。選んだ曲の欄・拡大・演奏の始まり・お知らせは元のまま
// ・元が小さければ(短い辺が 288 未満)作らない(縮める意味が無い)
// ・旧曲の一覧は tools/mode/song-files/common.txt に書き、新曲の分は一覧生成時に加える。?v= は stamp-version.js が中身から打つ
// ・作り直すのは、元のジャケットの中身が変わったときだけ(元の指紋は旧曲では song-art-thumbs.json、新曲では曲の thumbHash に控える)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const REPO = path.resolve(__dirname, '..', '..');
const GAME = path.join(REPO, 'monster-hero');
const {sourceFile:DATA, readSongs} = require('../mode/song-files/build');
const OUT_DIR = path.join(GAME, 'images', 'song-art-thumbs');
const STATE = path.join(__dirname, 'song-art-thumbs.json');
const { extend } = require('../mode/song-files/additions');
const THUMB_SIDE = 192;
const BEGIN = '// <song-art-thumbs>';
const END = '// </song-art-thumbs>';
const ANCHOR = 'const rhythmSongArtSrc=song=>{';

const hashOf = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);

// 曲のデータに書いてあるジャケットのパス(重なりは1つに)
function artSources(text) {
  const set = new Set();
  for (const m of text.matchAll(/artwork:\s*['"](images\/song-art\/[^'"?]+\.jpe?g)(?:\?v=[0-9a-f]*)?['"]/g)) set.add(m[1]);
  return [...set].sort();
}

function readState() { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) { return {}; } }

// 鍵はファイル名だけ(「images/…」の形にすると stamp-version.js が鍵にも ?v= を打ってしまう)
function blockOf(entries) {
  const lines = entries.map(e => `  ${JSON.stringify(e.name)}: "${e.thumb}",`);
  return `${BEGIN}\n// 曲えらびの一覧の小さい札(48px)で使うジャケットの小さい版。tools/image/make-song-art-thumbs.js が作る(手で書かない)\nconst RHYTHM_SONG_ART_THUMBS = {\n${lines.join('\n')}\n};\n${END}`;
}

function writeBlock(text, block) {
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  if (a >= 0 && b > a) return text.slice(0, a) + block + text.slice(b + END.length);
  const at = text.indexOf(ANCHOR);
  if (at < 0) throw new Error('tools/mode/song-files/common.txt に rhythmSongArtSrc が見つかりません');
  return text.slice(0, at) + block + '\n' + text.slice(at);
}

async function run({ check = false } = {}) {
  const state = readState();
  const next = {};
  const entries = [];
  const problems = [];
  let made = 0;
  let sharp = null; // null=まだ読んでいない / false=読めない
  const data = fs.readFileSync(DATA, 'utf8');
  // 旧曲は従来の共通表を維持。追加曲の固有画像はその曲だけに指紋を持つ。
  const { additions, parts } = readSongs();
  const legacy = new Set(artSources(data));
  const fresh = new Map();
  for (const [id, meta] of [...additions].sort((a,b) => a[1].order - b[1].order)) {
    if (!meta.artwork || legacy.has(meta.artwork)) continue;
    const key = 'images/song-art-thumbs/' + path.basename(meta.artwork);
    fresh.set(id,key);
    // 短辺288未満のため縮小しなかった元画像は「-」付きで記録する。
    if (meta.thumbHash) state[key] = meta.thumbHash;
  }
  const expanded = extend(data,additions);
  for (const rel of artSources(expanded)) {
    const src = path.join(GAME, rel);
    if (!fs.existsSync(src)) { problems.push(`ジャケットが見つかりません(${rel})`); continue; }
    const buf = fs.readFileSync(src);
    const name = path.basename(rel);
    const thumbRel = `images/song-art-thumbs/${name}`;
    const thumbAbs = path.join(GAME, thumbRel);
    const v = hashOf(buf);
    if (sharp === null) {
      // CI は npm ci --omit=optional で sharp の本体が入らない。読めなければ控え(STATE)で判定する(2026-12-05 #8880 で main の公開が止まった)
      try { sharp = require(path.join(REPO, 'tools', 'node_modules', 'sharp')); } catch (e) { sharp = false; }
    }
    if (sharp === false) {
      if (!legacy.has(rel) && state[thumbRel] === '-'+v) { next[thumbRel] = state[thumbRel]; continue; }
      if (!legacy.has(rel) && !state[thumbRel]) { problems.push(thumbRel+' の作成には sharp が要ります'); continue; }
      // 控えに同じジャケットの小さい版があればそれを使う。無いもの(小さい元絵・新しい絵)は作れないので、新しい絵だけ問題にする
      if (state[thumbRel] === v && fs.existsSync(thumbAbs)) { next[thumbRel] = v; entries.push({ name, thumb: thumbRel }); continue; }
      if (state[thumbRel]) problems.push(`${thumbRel} を作り直すには sharp が要ります(手元で node tools/build.js)`);
      continue;
    }
    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < THUMB_SIDE * 1.5) {
      if (!legacy.has(rel)) next[thumbRel] = '-'+v;
      continue;
    }
    next[thumbRel] = v;
    entries.push({ name, thumb: thumbRel });
    if (state[thumbRel] === v && fs.existsSync(thumbAbs)) continue;
    if (check) { problems.push(`${thumbRel} が今のジャケットから作られていません`); continue; }
    fs.mkdirSync(OUT_DIR, { recursive: true });
    await sharp(buf).resize(THUMB_SIDE, THUMB_SIDE, { fit: 'cover', kernel: 'lanczos3' }).jpeg({ quality: 86, mozjpeg: true }).toFile(thumbAbs);
    made++;
  }
  // 一覧の比べ合わせは ?v= を外してから(?v= は stamp-version.js が打つ)
  const strip = (t) => t.replace(/(images\/song-art-thumbs\/[^"?]+)\?v=[0-9a-f]*/g, '$1');
  const current = data.indexOf(BEGIN) >= 0 ? strip(data.slice(data.indexOf(BEGIN), data.indexOf(END) + END.length)) : '';
  const newKeys = new Set(fresh.values());
  const oldRows = entries.filter(e=>!newKeys.has(e.thumb));
  const block = blockOf(oldRows);
  if (check) {
    const actual = strip(expanded.slice(expanded.indexOf(BEGIN), expanded.indexOf(END)+END.length));
    const byThumb = new Map(entries.map(e=>[e.thumb,e]));
    const newRows = Array.from(newKeys,key=>byThumb.get(key)).filter(Boolean);
    if (actual !== blockOf(oldRows.concat(newRows))) problems.push('追加曲のジャケット一覧が一致しません');
  }
  if (problems.length && !check) return { ok:false, problems, count:entries.length, made };
  let changed = false;
  for (const [id,meta] of additions) {
    const thumbHash = fresh.has(id) ? next[fresh.get(id)] : undefined;
    if (thumbHash === meta.thumbHash) continue;
    if (check) { problems.push(id+' のジャケットの指紋が一致しません'); continue; }
    const { format } = require('../mode/song-files/author');
    const file = path.join(GAME,'rhythm-charts',id+'.js');
    // 曲以外に触れず、譜面も元の文字列のまま。手書きの別形式なら上書きしない。
    if (fs.readFileSync(file,'utf8') !== format(id,meta,parts))
      throw Error('曲ファイルの自動更新ができません '+id);
    fs.writeFileSync(file,format(id,{...meta,thumbHash},parts));
    changed = true;
  }
  for (const key of newKeys) { delete state[key]; delete next[key]; }
  if (check) {
    if (current !== block) problems.push('tools/mode/song-files/common.txt の RHYTHM_SONG_ART_THUMBS が今のジャケットと合っていません');
    return { ok: problems.length === 0, problems, count: entries.length, made };
  }
  if (current !== block) fs.writeFileSync(DATA, writeBlock(data, block));
  if (JSON.stringify(state) !== JSON.stringify(next)) fs.writeFileSync(STATE, JSON.stringify(next, null, 2) + '\n');
  return { ok: problems.length === 0, problems, count: entries.length, made, changed: changed || made > 0 || current !== block };
}

module.exports = { run, artSources, THUMB_SIDE };

if (require.main === module) {
  run({ check: process.argv.includes('--check') }).then(r => {
    if (!r.ok) { r.problems.forEach(p => console.error(`NG: ${p}`)); console.error('node tools/build.js を実行してください'); process.exit(1); }
    console.log(`OK: ジャケットの小さい版 ${r.count}枚(作った ${r.made}枚)`);
  }).catch(e => { console.error('NG:', e && e.message || e); process.exit(1); });
}

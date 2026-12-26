// 事前ダウンロード(Service Worker)が使う「音源と画像の一覧」を作る。
//
//   node tools/build-asset-manifest.js          … monster-hero/asset-manifest.json を作り直す
//   node tools/build-asset-manifest.js --check  … 書き出さず、いまの中身と合っているかだけ見る(古ければ終了コード1)
//
// build.js が毎回呼ぶ。手で書かない(ファイルを足すと書き忘れて、その絵だけ落とせなくなる)。
//
// 【中身】
//   files: { "audio/bgm-xxx.mp3": { v: "<中身の sha256 先頭12桁>", size: <バイト>, pack: "beat" | "battle" | "card" } }
//   packs: { beat: { bytes, count }, battle: {...}, card: {...}, all: {...} }
//   id:    一覧全体の指紋(どれか1つでも変われば変わる)
//
// v は stamp-version.js(画像)・stamp-audio-keys.js(音源)が URL に付ける ?v= と同じ計算にしてある。
// だから Service Worker は「URL の ?v= = 一覧の v」のものだけを本物として扱える。
// 中身が変わったファイルは v が変わるので、落とし直しになる(古い絵や音を出さない)。
//
// 【まとまりの分け方】(手で一覧を書かず、データから決める)
//   beat   … モンヒロビートの曲(rhythm-mode.js の bgmTrackId → BGM 一覧の src)とジャケット(images/song-art/)、
//             演奏画面の見た目(images/rhythm-look/)
//   battle … それ以外の音源と画像(バトル・HOME の BGM、モンスター、敵、演出、助手、アイコン、背景)
//   card   … MFバトルカードのカードの絵(images/card-battle/ の小さい版 s と大きい版 l。2026-10-25 社長「両方入れる」)
//             公開の印(RELEASE_FLAGS.cardBattle)が false のあいだは、ページ側(25-asset-cache.jsx)が遊ぶ人に見せず、
//             「全部」にも入れず、自動ダウンロードもしない(デバッグ端末だけ)。公開した日から自動で入る
//   all    … 全部
// movies/ は入れない。<video> は範囲指定(Range)で取るので、Service Worker から丸ごと返すと
// iPhone で再生できないことがあるため。
// images/card-battle/ は、バトルのまとまりに混ぜず、別のまとまり card にする(以前は一覧に入れていなかった)。
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { isUnpublishedArt } = require('./image/unpublished-art');

const REPO_ROOT = path.resolve(__dirname, '..');
const GAME_DIR = path.join(REPO_ROOT, 'monster-hero');
const OUT_FILE = path.join(GAME_DIR, 'asset-manifest.json');
const IMAGE_RE = /\.(png|jpe?g|webp)$/i;
const AUDIO_RE = /\.mp3$/i;

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

const rel = (full) => path.relative(GAME_DIR, full).split(path.sep).join('/');
const hashOf = (full) => crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').slice(0, 12);

// モンヒロビートの曲が使う音源。bgmTrackId → BGM 一覧({ id:'...', ... src:'audio/...' })の src
function beatAudioSet() {
  const rhythm = fs.readFileSync(path.join(GAME_DIR, 'data', 'rhythm-mode.js'), 'utf8');
  const trackIds = new Set([...rhythm.matchAll(/bgmTrackId\s*:\s*['"]([^'"]+)['"]/g)].map(m => m[1]));
  const partsDir = path.join(GAME_DIR, 'src', 'parts');
  const srcById = new Map();
  for (const name of fs.readdirSync(partsDir).filter(n => n.endsWith('.jsx'))) {
    // 連結時だけ加える曲の音源も同じ方法でパックに含める。
    const text = require('./mode/song-files/tracks').part(name,fs.readFileSync(path.join(partsDir, name), 'utf8'));
    for (const m of text.matchAll(/\{\s*id\s*:\s*'([^']+)'[^{}\n]*?\bsrc\s*:\s*'(audio\/[^'?]+\.mp3)'/g)) {
      if (!srcById.has(m[1])) srcById.set(m[1], m[2]);
    }
  }
  const set = new Set();
  const missing = [];
  for (const id of trackIds) {
    const src = srcById.get(id);
    if (src) set.add(src); else missing.push(id);
  }
  return { set, missing, trackCount: trackIds.size };
}

// ゲーム本体とデータ(core)。index.html が ?v=<版> 付きで読む同じサイトの JS・CSS を、その版のまま載せる
// (2026-10-27 社長「本体とデータもダウンロードに入れる」)。版を決めるのは index.html(毎回ネットから取る)で、
// SW は URL の版が一覧とぴったり同じときだけ、置き場 mh-code-v1 から返す。本体の版は GAME_BUILD(中身のハッシュ)
function coreFiles() {
  const index = fs.readFileSync(path.join(GAME_DIR, 'index.html'), 'utf8');
  const out = {};
  const add = (rel, v) => {
    const full = path.join(GAME_DIR, rel);
    if (!fs.existsSync(full) || !v) return;
    out[rel] = { v, size: fs.statSync(full).size, pack: 'core' };
  };
  for (const m of index.matchAll(/(?:src|href)="([a-z0-9][a-z0-9_\/.-]*\.(?:js|css))\?v=([0-9A-Za-z._-]+)"/gi)) add(m[1], m[2]);
  const build = (index.match(/var GAME_BUILD = '([^']+)';/) || [])[1];
  add('game-system.compiled.js', build);
  // SINGULARITY の視点(選んだ時にだけ読む)。index.html には出てこないので、ここで足す。版は読む側(song-files/build.js の mhSingularityVersion)と同じ、中身のハッシュ
  const view = path.join(GAME_DIR, 'data', 'rhythm-singularity.js');
  if (fs.existsSync(view)) add('data/rhythm-singularity.js', crypto.createHash('sha256').update(fs.readFileSync(view)).digest('hex').slice(0, 12));
  // 更新履歴とヘルプの本文(開いた時にだけ読む・tools/split-late-text.js)。圏外でも開けるように載せる。版は一覧の側に書いてある物と同じ、中身の指紋
  for (const late of ['data/changelog-body.js', 'data/help-body.js']) if (fs.existsSync(path.join(GAME_DIR, late))) add(late, hashOf(path.join(GAME_DIR, late)));
  // 本体の切れ端(GAME_CHUNKS・tools/game-chunks.js)。[ファイル, 版, 大きさ](2026-12-11 r1211-031)
  const chunks = index.match(/^var GAME_CHUNKS = (.*);$/m);
  if (chunks) { try { for (const [rel, v] of JSON.parse(chunks[1])) add(rel, v); } catch (e) { /* 読めなければ載せない(SW は素通し) */ } }
  return out;
}

// 刷新したホームの絵は、公開の印(HOME_REFRESH_PUBLIC_RELEASE)を入れるまで一覧に載せない(見えない絵を遊ぶ人に落とさせない・2026-12-22)
const homeRefreshPublic = () => /const HOME_REFRESH_PUBLIC_RELEASE\s*=\s*true/.test(fs.readFileSync(path.join(GAME_DIR, 'src', 'parts', '17-release-changelog-login-missions.jsx'), 'utf8'));
// 新しい見た目だけで使う絵と音(置き場の名前で見分ける)。印を入れるまでは、絵も音も一覧に載せない(2026-12-23 ミハリ2の指摘)。
// 音の頭文字: lf=助手ライフ / pk=カードのパック / rt=神殿の儀式と強化 / rw=もらう演出 / cb=カードの対戦 / bt2=カードの技の属性。images/card-tactics/ は戦術カードのアイコン
const REFRESH_ONLY_RE = /^(?:images\/(?:home-refresh|life-room|card-tactics)\/|images\/home\/temple-disc\.webp$|audio\/se-(?:lf|pk|rt|rw|cb|bt2)-|audio\/se-ho-reset\.mp3$|audio\/se-su-levelup(?:-s(?:-[2-4])?)?\.mp3$)/;
// モンサクの新しい試合の技の音(56-monsuc-bout-se.jsx)は、公開のあとも一覧に載せない。数が多いので、試合を開いた時に、出る技の分だけ読む(2026-12-23 窓口の決め)
const BOUT_SE_RE = /^audio\/se-mb-/;
// ビートクエストの戦いの音(39-beat-quest-fx-se.jsx)は、公開の印(BEAT_QUEST_RELEASE)を入れるまで載せない(2026-12-24)
const BEAT_QUEST_SE_RE = /^audio\/se-bq-/;
const beatQuestPublic = () => fs.readdirSync(path.join(GAME_DIR, 'src', 'parts')).some((f) => f.endsWith('.jsx') && /^const BEAT_QUEST_RELEASE\s*=\s*true/m.test(fs.readFileSync(path.join(GAME_DIR, 'src', 'parts', f), 'utf8')));
// ただし、常設の事件簿(79-casebook.jsx)は印に関係なく今のホームにも出る。その看板の絵は、印が切の間も載せる(外すと電波の無い所で看板の絵が出ない・ミハリ2の指摘)
const homeRefreshAlways = () => new Set(fs.readFileSync(path.join(GAME_DIR, 'src', 'parts', '79-casebook.jsx'), 'utf8').match(/images\/home-refresh\/[\w/-]+\.webp/g) || []);

// 染色の大型アップデートの新しいマスク(images/monsters/dye2/)も、公開の印(DYE_V2_OPEN)を入れるまで載せない(2026-12-22 ミハリ2の指摘)
const dyeV2Public = () => /^var DYE_V2_OPEN\s*=\s*true/m.test(fs.readFileSync(path.join(GAME_DIR, 'data', 'ally-monsters.js'), 'utf8'));

// モンサクの新しい試合の会場の絵は、公開の印(monsucBoutNew)を入れるまで載せない(2026-12-23 ミハリ5の指摘)
const MONSUC_BOUT_ONLY_RE = /^images\/success\/bout\//;
const monsucBoutPublic = () => /^\s*monsucBoutNew:\s*true\b/m.test(fs.readFileSync(path.join(GAME_DIR, 'src', 'parts', '17-release-changelog-login-missions.jsx'), 'utf8'));
// 分かれたパンドラの2人を染めるマスクは、モンヒロバトルの技(BATTLE_FX_BOOST_PUBLIC_RELEASE)とモンサクの新しい試合(monsucBoutNew)の両方で使う。どちらかの印が入なら載せ、両方切なら載せない
const BOOST_ONLY_RE = /^images\/monsters\/pandora-(?:angel|devil)-dye-mask\.PNG$/;
const battleBoostPublic = () => /const BATTLE_FX_BOOST_PUBLIC_RELEASE\s*=\s*true/.test(fs.readFileSync(path.join(GAME_DIR, 'src', 'parts', '17-release-changelog-login-missions.jsx'), 'utf8'));

// homeRefresh・dyeV2・monsucBout・battleBoost … 公開の印を入れた時・切の時の一覧を、印を書き替えずに作る(検査が使う)
function buildManifest({ homeRefresh = homeRefreshPublic(), dyeV2 = dyeV2Public(), monsucBout = monsucBoutPublic(), battleBoost = battleBoostPublic(), beatQuest = beatQuestPublic() } = {}) {
  const always = homeRefreshAlways();
  const beat = beatAudioSet();
  const files = {};
  const shown = r => (homeRefresh || !REFRESH_ONLY_RE.test(r) || always.has(r)) && (monsucBout || !MONSUC_BOUT_ONLY_RE.test(r)) && (beatQuest || !BEAT_QUEST_SE_RE.test(r));
  const audio = walk(path.join(GAME_DIR, 'audio')).filter(f => AUDIO_RE.test(f) && shown(rel(f)) && !BOUT_SE_RE.test(rel(f)));
  const images = [
    ...walk(path.join(GAME_DIR, 'images')),
    ...walk(path.join(GAME_DIR, 'data', 'images')),
  ].filter(f => IMAGE_RE.test(f) && !isUnpublishedArt(rel(f))) // 公開しない絵(画面に出さない全身画の原本)は載せない
    .filter(f => shown(rel(f)))
    .filter(f => battleBoost || monsucBout || !BOOST_ONLY_RE.test(rel(f)))
    .filter(f => dyeV2 || !rel(f).startsWith('images/monsters/dye2/'));
  const charts = walk(path.join(GAME_DIR, 'rhythm-charts')).filter(f => f.endsWith('.js'));
  for (const full of [...audio, ...images, ...charts].sort()) {
    const r = rel(full);
    const isBeat = (r.startsWith('rhythm-charts/') || beat.set.has(r) || r.startsWith('images/song-art/') || r.startsWith('images/song-art-thumbs/') || r.startsWith('images/rhythm-look/')) || /^audio\/voice-(result2|fx)-/.test(r); // 結果の声(30-rhythm-result-voice.jsx)もモンヒロビートの組へ
    const isCard = r.startsWith('images/card-battle/') || r.startsWith('images/card-tactics/') || /^audio\/se-(?:cb|bt2|pk)-/.test(r); // カードの組だけを落とした人にも、対戦とパックの新しい絵と音がそろうように
    files[r] = { v: hashOf(full), size: fs.statSync(full).size, pack: isCard ? 'card' : isBeat ? 'beat' : 'battle' };
  }
  const packs = { beat: { bytes: 0, count: 0 }, battle: { bytes: 0, count: 0 }, card: { bytes: 0, count: 0 }, all: { bytes: 0, count: 0 }, core: { bytes: 0, count: 0 } };
  for (const f of Object.values(files)) {
    packs[f.pack].bytes += f.size; packs[f.pack].count++;
    packs.all.bytes += f.size; packs.all.count++;
  }
  // 本体とデータは「全部」に数えない(設定の「ダウンロード」のまとまりではなく、遊んだときに SW がためる)
  for (const [k, f] of Object.entries(coreFiles())) {
    files[k] = f;
    packs.core.bytes += f.size; packs.core.count++;
  }
  const id = crypto.createHash('sha256')
    .update(Object.entries(files).map(([k, f]) => `${k}=${f.v}`).join('\n'))
    .digest('hex').slice(0, 12);
  // 本体の切れ端の並び(index.html の GAME_CHUNKS)。SW がこれを見て、置き場の切れ端から本体を組み立てる(2026-12-12 r1211-031 続き)
  const game = gameChunkList();
  return { manifest: { version: 1, id, packs, files, ...(game ? { game } : {}), far: farOf() }, beat };
}

// 音源の置き場(13-asset-source.jsx)の読み先と、「止まっているか」を聞く口。sw.js が、置き場を読む前に見る(2026-12-26・docs/spec/ASSET_STORAGE.md)。
//   ゲームの側の値をそのまま載せる(sw.js に書き写すと、片方だけ切り替わる)。key は、ゲームの本体に載っている公開用の物と同じ
function farOf() {
  const part = (f) => fs.readFileSync(path.join(GAME_DIR, 'src', 'parts', f), 'utf8'), one = (src, re) => (src.match(re) || [])[1];
  const src = part('13-asset-source.jsx'), body = src.slice(src.indexOf('const MH_ASSET_SOURCE = Object.freeze({'));
  const far = { mode: one(body, /\n  mode: '([a-z]+)'/), report: one(body, /\n  report: '([^']+)'/), key: one(part('26-supabase.jsx'), /\nconst SUPABASE_KEY = '([^']+)'/) };
  if (!far.mode || !far.report || !far.key) throw new Error('音源の置き場の設定を読めません(13-asset-source.jsx・26-supabase.jsx)');
  return far;
}

// { v: 本体の版, size: 本体の大きさ, chunks: [[ファイル, 版, 大きさ], …] }。切れ端が無ければ null
function gameChunkList() {
  const index = fs.readFileSync(path.join(GAME_DIR, 'index.html'), 'utf8');
  const m = index.match(/^var GAME_CHUNKS = (.*);$/m);
  const v = (index.match(/var GAME_BUILD = '([^']+)';/) || [])[1];
  const whole = path.join(GAME_DIR, 'game-system.compiled.js');
  if (!m || !v || !fs.existsSync(whole)) return null;
  let chunks; try { chunks = JSON.parse(m[1]); } catch (e) { return null; }
  if (!Array.isArray(chunks) || !chunks.length) return null;
  return { v, size: fs.statSync(whole).size, chunks };
}

function serialize(manifest) {
  // 1ファイル1行にして、差分が読める形にする
  const lines = Object.entries(manifest.files).map(([k, f]) => `    ${JSON.stringify(k)}: ${JSON.stringify(f)}`);
  const game = (manifest.game ? `,\n  "game": ${JSON.stringify(manifest.game)}` : '') + `,\n  "far": ${JSON.stringify(manifest.far)}`;
  return `{\n  "version": ${manifest.version},\n  "id": ${JSON.stringify(manifest.id)},\n  "packs": ${JSON.stringify(manifest.packs)},\n  "files": {\n${lines.join(',\n')}\n  }${game}\n}\n`;
}

function run({ check = false } = {}) {
  const { manifest, beat } = buildManifest();
  if (beat.missing.length) {
    return { ok: false, reason: `モンヒロビートの曲の音源が BGM 一覧に見つかりません: ${beat.missing.join(', ')}` };
  }
  const text = serialize(manifest);
  const current = fs.existsSync(OUT_FILE) ? fs.readFileSync(OUT_FILE, 'utf8') : '';
  if (check) {
    return current === text
      ? { ok: true, manifest }
      : { ok: false, reason: 'monster-hero/asset-manifest.json が音源・画像の中身と合っていません' };
  }
  const changed = current !== text;
  if (changed) fs.writeFileSync(OUT_FILE, text);
  return { ok: true, changed, manifest };
}

module.exports = { run, buildManifest, coreFiles, OUT_FILE, REFRESH_ONLY_RE, MONSUC_BOUT_ONLY_RE, BOOST_ONLY_RE };

if (require.main === module) {
  const check = process.argv.includes('--check');
  const r = run({ check });
  if (!r.ok) { console.error(`NG: ${r.reason}。node tools/build.js を実行してください`); process.exit(1); }
  const mb = (n) => (n / 1024 / 1024).toFixed(1);
  const p = r.manifest.packs;
  console.log(`${check ? 'OK' : (r.changed ? '書き出しました' : '最新でした')}: asset-manifest.json (${r.manifest.id}) モンヒロビート ${p.beat.count}件 ${mb(p.beat.bytes)}MB / バトル ${p.battle.count}件 ${mb(p.battle.bytes)}MB / バトルカード ${p.card.count}件 ${mb(p.card.bytes)}MB / 全部 ${mb(p.all.bytes)}MB / 本体とデータ ${p.core.count}件 ${mb(p.core.bytes)}MB`);
}

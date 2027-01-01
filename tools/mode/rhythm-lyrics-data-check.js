#!/usr/bin/env node
// モンヒロビートの歌詞: 歌詞カード・歌詞の文があるのに、演奏・鑑賞で歌詞が出ない曲がないか(全曲)。
//
//   node tools/mode/rhythm-lyrics-data-check.js
//
// 【なぜ要るか】(2027-01-01 r1226-838 社長「とりあえずめろその新曲が歌詞出てない ほかにもあったらなおして」)
// 新曲「YOU SHALL RISE」は歌詞カードの絵は登録したのに、歌う時刻のデータ(data/rhythm-lyrics.js)を作り忘れて、歌詞が出なかった。
// 見るもの:
//   1. 歌詞カード(images/song-lyrics/<曲>-数字.jpg)・歌詞の文(tools/mode/lyrics/<曲>.txt)・
//      別の版(全編と short ver.)の歌詞のどれかがある曲は、その曲の音源(bgmTrackId)の歌詞データがある
//   2. 歌詞データの音源が、本当にどれかの曲の音源か(id の書き違いだと黙って出ない)
//   3. 行・字の時刻が前へ戻らず、字の数と時刻の数が同じで、曲の長さの中に収まる
//   4. data/rhythm-lyrics.js が tools/mode/lyrics/aligned/ と合っている
const fs = require('fs'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
// 歌詞を出さなくてよい版。{ 曲id: '理由' }(理由の無い物は書かない)
const NO_LYRICS = {};
// 歌があるのに歌詞の文が手元に無く、「歌詞なしのまま」と社長が決めた曲(2027-01-01 r1226-847)。聞かない・作らない。
//   見逃しの一覧ではない: あとで歌詞カードや歌詞の文が届いたら、ほかの曲と同じようにデータの抜けを止める
const KEEP_WITHOUT_LYRICS = ['monster_hero', 'monster_hero_another', 'six_eternel_beat', 'six_eternel_remix', 'kiki_issen', 'kiki_issen_short', 'desert_crown', 'brand_new_sky',
  'zenbu_hissatsuwaza', 'beyond_the_falling_sky_full', 'beyond_the_falling_sky', 'glass_crown', 'glass_crown_short', 'against_my_own_shadow'];
const problems = [];

// 曲の一覧(確かめ用の _debug は元の曲と同じ音源なので見ない)
const list = read('monster-hero/data/rhythm-list.js');
const heads = [...list.matchAll(/songId:'([a-z0-9_]+)'/g)];
const songs = new Map();
heads.forEach((m, i) => {
  if (/_debug$/.test(m[1]) || songs.has(m[1])) return;
  const body = list.slice(m.index, i + 1 < heads.length ? heads[i + 1].index : m.index + 3000);
  const bgm = (/bgmTrackId:'([a-z0-9_]+)'/.exec(body) || [])[1];
  const ms = Math.max(0, ...[...body.matchAll(/mhChart\(\d+,\w+,(\d+)/g)].map((x) => Number(x[1])));
  if (bgm) songs.set(m[1], { bgm, ms });
});
if (songs.size < 50) problems.push(`曲の一覧が読めていない(${songs.size}曲)`);
const baseOf = (id) => id.replace(/_(short|full)$/, '');

const lyrics = vm.runInNewContext(read('monster-hero/data/rhythm-lyrics.js').replace(/const RHYTHM_SONG_LYRICS\s*=/, 'RHYTHM_SONG_LYRICS =') + ';RHYTHM_SONG_LYRICS', {});

// 1
const why = new Map();   // 曲の元の名前 → 歌詞があると分かる理由
const mark = (id, r) => { const b = baseOf(id); if (!why.has(b)) why.set(b, r); };
const cards = path.join(ROOT, 'monster-hero/images/song-lyrics');
for (const f of fs.existsSync(cards) ? fs.readdirSync(cards) : []) { const m = /^([a-z0-9_]+)-\d+\.(jpe?g|png|webp)$/.exec(f); if (m) mark(m[1], `歌詞カード ${f}`); }
for (const f of fs.readdirSync(path.join(ROOT, 'tools/mode/lyrics'))) { const m = /^([a-z0-9_]+)\.txt$/.exec(f); if (m) mark(m[1], `歌詞の文 tools/mode/lyrics/${f}`); }
for (const [id, s] of songs) if (lyrics[s.bgm]) mark(id, `別の版 ${id} に歌詞がある`);
for (const b of why.keys()) if (![...songs.keys()].some((id) => baseOf(id) === b)) problems.push(`${why.get(b)}: 曲「${b}」が一覧に無い(名前の書き違い?)`);
for (const [id, s] of songs) {
  const r = why.get(baseOf(id));
  if (r && !lyrics[s.bgm] && !NO_LYRICS[id]) problems.push(`${id}: ${r} のに、歌詞のデータ(${s.bgm})が無い → 演奏・鑑賞で歌詞が出ない。作り方は rhythm-song-add スキル §3 の「歌詞の時刻」`);
}

for (const id of KEEP_WITHOUT_LYRICS) if (!songs.has(id)) problems.push(`「歌詞なしのまま」の曲 ${id} が一覧に無い(名前の書き違い?)`);

// 2・3
for (const [bgm, lines] of Object.entries(lyrics)) {
  const s = [...songs.values()].find((x) => x.bgm === bgm);
  if (!s) { problems.push(`歌詞データ ${bgm} を使う曲が無い(id の書き違い?)`); continue; }
  let last = -1;
  lines.forEach(([t, text, k], i) => {
    const at = `${bgm} ${i + 1}行目「${text}」`;
    if (!(Number.isFinite(t) && t >= last)) problems.push(`${at}: 行の頭が前の行より前`);
    last = t;
    if (k.length !== [...text].length) problems.push(`${at}: 字の数と時刻の数が違う`);
    if (k.some((x, j) => !(x >= (j ? k[j - 1] : 0)))) problems.push(`${at}: 字の時刻が前へ戻る`);
    if (s.ms && t + (k[k.length - 1] || 0) > s.ms + 1000) problems.push(`${at}: 曲の終わり(${s.ms}ms)より後`);
  });
}

// 4
try { execFileSync(process.execPath, [path.join(ROOT, 'tools/mode/lyrics/rhythm-lyrics-export.js'), '--check'], { stdio: 'pipe' }); }
catch (e) { problems.push(String(e.stdout || e.message).trim()); }

if (problems.length) {
  for (const p of problems.slice(0, 30)) console.log(`NG: ${p}`);
  console.log(`NG ${problems.length} 件`);
  process.exit(1);
}
const covered = [...songs].filter(([, s]) => lyrics[s.bgm]).length;
console.log(`OK: 歌詞のある曲 ${covered} 曲(音源 ${Object.keys(lyrics).length} 本)・${songs.size} 曲を見て漏れなし(歌詞なしのままと決めた版 ${KEEP_WITHOUT_LYRICS.length})`);

#!/usr/bin/env node
// 歌詞の時刻(tools/mode/lyrics/aligned/<音源id>.json)から、ゲームのデータ monster-hero/data/rhythm-lyrics.js を書き出す(r1211-033)。
//   node tools/mode/lyrics/rhythm-lyrics-export.js [--check]
// aligned の1行 = { s:歌詞の行, t:行の頭(ms), k:[字ごとの時刻(ms)], match:認識と合った字の割合 }。手直しは aligned の JSON を直してから書き出す。
// 短い版(id が _short で終わる)は、歌っていない行(match 0 が2行以上続く所・頭と終わりの match 0)を落とす(長い版の歌詞を使い回すため)。
// 書き出す形: RHYTHM_SONG_LYRICS[音源id] = [[行の頭ms, '行', [字ごとの、行の頭からのms]], …](音源の頭からの時刻。曲の時刻と同じ)
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..');
const DIR = path.join(__dirname, 'aligned');
const OUT = path.join(ROOT, 'monster-hero/data/rhythm-lyrics.js');
const check = process.argv.includes('--check');
const ids = fs.readdirSync(DIR).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')).sort();
const data = {};
for (const id of ids) {
  let lines = JSON.parse(fs.readFileSync(path.join(DIR, id + '.json'), 'utf8'));
  if (/_short$/.test(id)) {
    const zero = lines.map(l => !(l.match > 0));
    lines = lines.filter((l, i) => {
      if (!zero[i]) return true;
      const firstHit = zero.indexOf(false), lastHit = zero.lastIndexOf(false);
      if (i < firstHit || i > lastHit) return false;
      return !((i > 0 && zero[i - 1]) || (i + 1 < zero.length && zero[i + 1]));   // 1行だけの空き(「ねぇ」など)は残す
    });
  }
  let last = -1;
  data[id] = lines.map(l => {
    const t = Math.max(0, Math.round(l.t)), k = l.k.map(x => Math.max(0, Math.round(x) - t));
    for (let i = 1; i < k.length; i++) if (k[i] < k[i - 1]) k[i] = k[i - 1];   // 行末の「！」などは時刻が頭へ戻っていて、歌の途中で行が消えていた(2027-01-01)
    if (t < last) throw new Error(`${id}: 行の頭が前の行より前 — ${l.s}`);
    last = t;
    if (k.length !== [...l.s].length && k.length !== l.s.length) throw new Error(`${id}: 字の数と時刻の数が合わない — ${l.s}`);
    return [t, l.s, k];
  });
}
const body = `// 歌詞(2026-12-11 r1211-033 社長「歌詞も表示できるようにしたい」)。生成物: tools/mode/lyrics/rhythm-lyrics-export.js で書き出す(手で書き換えない)。
// 曲の音源(BGM_TRACKS の id)ごとに [行の頭ms, '行', [字ごとの、行の頭からのms]]。時刻は音源の頭から(曲の時刻と同じ)。
// 元: tools/mode/lyrics/<曲>.txt(歌詞カードの文字)を音声認識の単語の時刻に字の単位で合わせた物(aligned/)。
const RHYTHM_SONG_LYRICS = Object.freeze(${JSON.stringify(data)});
`;
if (check) {
  const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (now !== body) { console.log('NG: data/rhythm-lyrics.js が aligned と合っていない(書き出し直す)'); process.exit(1); }
  console.log('OK: data/rhythm-lyrics.js は aligned と合っている'); process.exit(0);
}
fs.writeFileSync(OUT, body);
console.log(`書き出した: ${ids.length}本・${Object.values(data).reduce((a, v) => a + v.length, 0)}行・${(body.length / 1024).toFixed(1)}KB`);

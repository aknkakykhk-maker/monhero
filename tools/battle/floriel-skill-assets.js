// フロリエルの技の専用の絵と音を、受け取った素材から配信用に作る(2026-12-19・固有 Lv.5 は #10251 で入れ済み・ほかの17技)。
//   node tools/battle/floriel-skill-assets.js [--only n0,n1] [--fetch]
//   ・受け取った素材(ぽっけの素材の枝のコミット)を tools/art-sources/floriel-skills/<素材の名前 N1〜U9>/ に受け取ったまま置く(--fetch のときだけ git から書き出す)
//   ・絵: 2×2 の4コマを、ほかの技の絵と同じ横1列の帯へ並べ替える(可逆・色を落とさない)→ monster-hero/images/fx/battle/floriel-skill-<枠>.webp
//   ・音: 倍率1つだけで -18 LUFS・真のピーク -1 dBTP 未満(圧縮なし)・44.1kHz ステレオ 192kbps・タグなし → monster-hero/audio/se-bt-floriel-skill-<枠>.mp3
//     trim … 頭を削る ms(通常 Lv.8 は承認の比較で技の始まりより 42ms 早く置いていたので、その分を削って放つ瞬間に鳴らすと着弾にそろう)
// 枠: n0〜n8 = 通常 Lv.0〜8 / u0〜u8 = 固有 Lv.0〜8(u5 は #10251)。素材の名前(N1〜N9・U1〜U9)は1つずれている
//   ★出力の名前は floriel-skill-<枠>。固有 Lv.5 の floriel-u6(素材の名前 U6)と取り違えない(枠 u6 は固有 Lv.6)
'use strict';
const path = require('path'), fs = require('fs'), { execFileSync, spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const SRC = path.join(ROOT, 'tools/art-sources/floriel-skills');
const RECEIVED = 'tools/art-sources/xmas-special-2026/received/floriel-skills';
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ONLY = argOf('--only', '') ? argOf('--only', '').split(',') : null;
// 枠・素材のコミット(ぽっけの素材の枝)・素材の中の名前・絵・音・頭を削る ms
const ASSETS = [
  { key: 'n0', commit: 'b9494286', id: 'n1', img: 'snow-sprout.webp', wav: 'N1-release-only.wav' },
  { key: 'n1', commit: 'e1600339', id: 'n2', img: 'night-gust.webp', wav: 'N2-release-only.wav' },
  { key: 'n2', commit: 'c36cf997', id: 'n3', img: 'frost-point.webp', wav: 'N3-release-only.wav' },
  { key: 'n3', commit: 'c36cf997', id: 'n4', img: 'sixfold-stars.webp', wav: 'N4-release-only.wav' },
  { key: 'n4', commit: 'b5622205', id: 'n5', img: 'snowbud-break.webp', wav: 'N5-release-only.wav' },
  { key: 'n5', commit: 'e1600339', id: 'n6', img: 'groundlight.webp', wav: 'N6-release-only.wav' },
  { key: 'n6', commit: 'b9494286', id: 'n7', img: 'white-column.webp', wav: 'N7-release-only.wav' },
  { key: 'n7', commit: 'b5622205', id: 'n8', img: 'winter-prism.webp', wav: 'N8-release-only.wav' },
  { key: 'n8', commit: '82c20349', id: 'n9', img: 'petal.webp', wav: 'N9.wav', trim: 42 },
  { key: 'u0', commit: '53bd7a30', id: 'u1', img: 'circlet.webp', wav: 'U1.wav' },
  { key: 'u1', commit: 'c36cf997', id: 'u2', img: 'silver-lily.webp', wav: 'U2-release-only.wav' },
  { key: 'u2', commit: 'b9494286', id: 'u3', img: 'ice-casket.webp', wav: 'U3-release-only.wav' },
  { key: 'u3', commit: '3b40099d', id: 'u4', img: 'winterbell.webp', wav: 'U4-release-only.wav' },
  { key: 'u4', commit: 'b5622205', id: 'u5', img: 'azure-blizzard.webp', wav: 'U5-release-only.wav' },
  { key: 'u6', commit: '1b3d114e', id: 'u7', img: 'winter-fracture.webp', wav: 'U7-release-only.wav' },
  { key: 'u7', commit: '22b95148', id: 'u8', img: 'oath-v2.webp', wav: 'U8-v2-release-only.wav' },
  { key: 'u8', commit: 'b96c47ed', id: 'u9', img: 'ice-bloom.webp', wav: 'U9.wav' },
];
const ffmpeg = (a) => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
const measure = (file) => {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' });
  const err = r.stderr || '', summary = err.slice(err.lastIndexOf('Summary:'));
  return { i: Number((/I:\s*(-?[\d.]+|-inf) LUFS/.exec(summary) || [])[1]), tp: Number((/Peak:\s*(-?[\d.]+|-inf) dBFS/.exec(summary) || [])[1]) };
};

(async () => {
  const sharp = require(path.join(ROOT, 'tools/node_modules/sharp'));
  for (const a of ASSETS) {
    if (ONLY && !ONLY.includes(a.key)) continue;
    const dir = path.join(SRC, a.id.toUpperCase());
    fs.mkdirSync(dir, { recursive: true });
    for (const f of [a.img, a.wav]) {
      const to = path.join(dir, f);
      if (args.includes('--fetch') || !fs.existsSync(to)) fs.writeFileSync(to, execFileSync('git', ['show', `${a.commit}:${RECEIVED}/${a.id}/${f}`], { cwd: ROOT, maxBuffer: 64 << 20 }));
    }
    // 絵: 2×2 → 横1列(左上・右上・左下・右下の順)
    const src = sharp(path.join(dir, a.img));
    const { width: w, height: h } = await src.metadata();
    const c = Math.floor(w / 2);
    if (w !== h || w % 2) throw new Error(`${a.key}: 2×2 の正方形ではない ${w}×${h}`);
    const raw = await sharp(path.join(dir, a.img)).ensureAlpha().raw().toBuffer();
    const tiles = await Promise.all([0, 1, 2, 3].map((k) => sharp(raw, { raw: { width: w, height: h, channels: 4 } })
      .extract({ left: (k % 2) * c, top: Math.floor(k / 2) * c, width: c, height: c }).png().toBuffer()));
    const imgOut = path.join(ROOT, `monster-hero/images/fx/battle/floriel-skill-${a.key}.webp`);
    await sharp({ create: { width: c * 4, height: c, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(tiles.map((t, k) => ({ input: t, left: k * c, top: 0 }))).webp({ lossless: true, effort: 6 }).toFile(imgOut);
    // 音: 頭を削る → 倍率1つ → mp3
    const tmp = path.join(require('os').tmpdir(), `floriel-${a.key}-${process.pid}.wav`);
    ffmpeg([...(a.trim ? ['-ss', String(a.trim / 1000)] : []), '-i', path.join(dir, a.wav), '-vn', '-map_metadata', '-1', '-ac', '2', '-ar', '44100', '-c:a', 'pcm_s16le', tmp]);
    const m = measure(tmp);
    const gain = Math.min(-18 - m.i, -1.5 - m.tp);
    const seOut = path.join(ROOT, `monster-hero/audio/se-bt-floriel-skill-${a.key}.mp3`);
    ffmpeg(['-i', tmp, '-map_metadata', '-1', '-af', `volume=${gain.toFixed(2)}dB`, '-ar', '44100', '-ac', '2', '-c:a', 'libmp3lame', '-b:a', '192k', '-id3v2_version', '0', '-write_xing', '1', seOut]);
    fs.unlinkSync(tmp);
    const after = measure(seOut);
    console.log(`${a.key}: 絵 ${c * 4}×${c} ${Math.round(fs.statSync(imgOut).size / 1024)}KB / 音 倍率 ${gain.toFixed(1)}dB → ${after.i.toFixed(1)} LUFS ピーク ${after.tp.toFixed(1)} ${Math.round(fs.statSync(seOut).size / 1024)}KB`);
  }
})().catch((e) => { console.error(e); process.exit(1); });

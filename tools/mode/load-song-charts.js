// 検査の側で、曲のファイル(rhythm-charts/<曲ID>.js)を読み終えるまで待つ。
// 譜面は使うときに読む作り(2026-12-21 #10434)なので、読み終える前にページの中で .notes へ触ると、
// 画面(React)が待つための約束(Promise)がそのまま投げられ、検査は「page.evaluate: Promise」で落ちる。
// ページの中で譜面の中身を読む前に、これを1回通す。
'use strict';

const loadSongCharts = (page, songIds) => page.evaluate(async (ids) => {
  const songs = [...RHYTHM_SONGS, ...RHYTHM_PROTO_SONGS];
  for (const id of ids) {
    const song = songs.find((s) => s.songId === id);
    if (!song) throw new Error('曲がありません: ' + id);
    // 公開曲の HELL は一覧に数え上げない作りなので、名前を足して読む
    for (const diff of new Set([...Object.keys(song.difficulties), 'HELL'])) {
      for (let tries = 0; ; tries++) {
        try { const chart = song.difficulties[diff]; if (chart) void chart.notes; break; }
        catch (e) { if (tries >= 20 || !e || typeof e.then !== 'function') throw e; await e; }
      }
    }
  }
}, [].concat(songIds));

module.exports = { loadSongCharts };

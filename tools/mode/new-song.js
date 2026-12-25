// 新曲の全難易度を、ゲームと同じデータと手の決まりで調べる。曲どうしの比較は PR の全曲検査。
'use strict';
const assert = require('node:assert/strict');
const { loadRuntimeSongs } = require('./rhythm-chart-level');
const { measureEclipse, eclipseSummary } = require('./rhythm-eclipse-report');
const { countsOf } = require('./rhythm-chart-hand-rules');
const { charts } = require('./rhythm-chart-hand-rules-baseline.json');
const { singularity } = require('./song-files/build');

function checkSong(runtime, id) {
  assert.ok(runtime.RHYTHM_DEMO_SONG_IDS.includes(id), '曲一覧にありません '+id);
  const found = runtime.RHYTHM_SONGS.filter(s => s.songId === id);
  assert.equal(found.length,1,'曲IDの登録数 '+id);
  const song = found[0];
  assert.ok(song.bgmTrackId && song.displayName, '曲名と音源 '+id);
  const levels = {...song.difficulties};
  if (runtime.RHYTHM_HELL_CHARTS[id]) levels.HELL = runtime.RHYTHM_HELL_CHARTS[id];
  // SINGULARITY は HELL の譜面をそのまま使い、曲ごとの視点の動きだけを持つ。専用の譜面ではなく、動きがそろっているかを見る
  for (const diff of runtime.RHYTHM_DIFFICULTIES) {
    if (diff.id==='SINGULARITY') assert.ok(levels.HELL && Number.isFinite(singularity().sway[id]),id+'/SINGULARITY の動きがありません(rhythm-singularity-script.js)');
    else assert.ok(levels[diff.id],id+'/'+diff.id);
  }
  for (const [d,chart] of Object.entries(levels)) {
    const key=id+'/'+d, notes=chart.notes;
    assert.ok(Array.isArray(notes) && notes.length && notes.length===chart.totalNotes,key+' 譜面件数');
    assert.ok(notes.every(n=>Number.isFinite(n.timeMs) && n.timeMs>=0 && Number.isFinite(n.lane)),key+' 時刻・レーン');
    const counts=countsOf(notes);
    if (d!=='HELL') {
      assert.ok(charts[key],key+' 手の決まりの控えがありません');
      for (const [rule,n] of Object.entries(counts)) assert.ok(n<=(charts[key][rule]||0),key+' '+rule+' '+n);
    }
    const eclipse=measureEclipse(runtime, chart, song.playDurationMs);
    console.log('OK '+key+' '+notes.length+' ノーツ　'+eclipseSummary(eclipse));
  }
}

module.exports={checkSong};
if (require.main===module) {
  const index=process.argv.indexOf('--song');
  if (index<0 || !process.argv[index+1]) throw Error('--song <曲ID> を指定してください');
  checkSong(loadRuntimeSongs(),process.argv[index+1]);
}

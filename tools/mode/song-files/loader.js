// 選んだ譜面を初めて使う描画でだけ取得。React が同じ Promise を待ち、取得後に描画をやり直す。
// 読めないときは空の譜面を渡さず、既存の画面エラーの入口へ返す。
const mhSongFiles = new Map();
const mhSongChartPath = id => mhSongVersions[id] ? 'rhythm-charts/' + id + '.js' : null;
const mhRegisterSong = (id, parts, meta) => {
  const item = mhSongFiles.get(id);
  if (!item || !item.script || item.script !== document.currentScript || item.parts) return;
  item.parts = Object.freeze(meta ? Object.fromEntries(Object.entries(parts).map(
    ([diff,fn]) => [mhSongNoteName(id,diff),fn])) : parts);
};
const mhSongPart = (id, name) => Object.assign((...args) => {
  let item = mhSongFiles.get(id);
  if (!item) {
    const script = document.createElement('script');
    const [version, integrity] = mhSongVersions[id];
    script.src = mhSongChartPath(id) + '?v=' + version;
    script.integrity = 'sha256-' + integrity;
    item = { script };
    mhSongFiles.set(id, item);
    item.ready = new Promise(resolve => {
      const finish = () => {
        script.remove();
        script.onload = script.onerror = null;
        item.script = null;
        if (!item.parts) {
          // React が同じ描画を再試行しても通信を繰り返さず、画面の「戻る」で再取得できるようにする。
          item.error = new Error('譜面を読み込めませんでした (' + id + ')');
          item.error.retryChart = () => mhSongFiles.delete(id);
        }
        resolve();
      };
      script.onload = script.onerror = finish;
      document.head.appendChild(script);
    });
  }
  if (item.error) throw item.error;
  if (!item.parts) throw item.ready;
  return item.parts[name](...args);
}, {partName:name});
// SINGULARITY の視点の動き(data/rhythm-singularity.js・全曲で1つ)。曲の譜面と同じく、初めて使う描画でだけ取得して待つ。
// 読めないまま始めると、動かない SINGULARITY の点がランキングに載るので、読めない時は画面エラーの入口(「戻る」で取り直し)へ返す。
const mhSingularityFile = () => mhSingularityVersion ? 'data/rhythm-singularity.js?v=' + mhSingularityVersion[0] : null;
// early … 選んだ時の先読み。読めなくても失敗を残さず、始める時にもう一度取りに行く(電波が戻っていれば、そのまま遊べる)
const mhSingularityLoad = early => {
  const box = mhSingularity;
  if (early) box.error = null;
  if (box.made || box.ready || !mhSingularityVersion) return box.ready || Promise.resolve();
  box.ready = new Promise(resolve => {
    const script = document.createElement('script');
    script.src = mhSingularityFile();
    script.integrity = 'sha256-' + mhSingularityVersion[1];
    script.onload = script.onerror = () => {
      script.remove();
      script.onload = script.onerror = null;
      if (!box.made) {
        box.ready = null;
        if (!early) {
          box.error = new Error('SINGULARITY の動きを読み込めませんでした');
          box.error.retryChart = () => { box.error = null; };
        }
      }
      resolve();
    };
    document.head.appendChild(script);
  });
  return box.ready;
};
const mhSingularityView = () => {
  if (mhSingularity.made) return mhSingularity.made;
  if (mhSingularity.error) throw mhSingularity.error;
  if (!mhSingularityVersion) throw new Error('SINGULARITY の動きがありません');
  throw mhSingularityLoad();
};
// 起動時にノーツからスクロール表を作っていた譜面。表と件数はビルド時の同じ関数から取得する。
const mhDeferredFx = (chart, make) => {
  const name = mhChartLazyOf(chart).build.partName;
  const { totalNotes, extra } = mhSongEffects[name];
  return mhChart(chart.level, mhLazyDerived(() => make().notes, () => totalNotes),
    chart.durationMs, chart.laneCount, extra);
};

// 一覧から来た同じ譜面だけに使う。練習用などで加工した譜面は元の式で数える。
let mhSongOrigins;
const mhListedTicks = (song,chart,diff) => {
  const id=song?.songId, row=mhSongCounts[id];
  if (!row || !chart) return;
  if (!mhSongOrigins) mhSongOrigins=new Map([...RHYTHM_SONGS,...RHYTHM_PROTO_SONGS].map(s=>[s.songId,s.difficulties]));
  if (mhSongOrigins.get(id)?.[diff]!==chart) return;
  // SINGULARITY は HELL と同じ譜面なので、HELL の数を返す(試作の枠のように自分の行を持つ曲は、そちら)
  const now=row.before && !rhythmChartSwitchDone() ? row.before : row;
  return (now[diff]||now[rhythmChartDifficultyId(diff)])?.[1];
};

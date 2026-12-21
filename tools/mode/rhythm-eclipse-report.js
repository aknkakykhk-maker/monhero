// 新曲の月蝕をゲームと同じ計算で点検する。譜面を直したり出荷を止めたりする条件にはしない。
'use strict';

// 横持ち844×390、判定ラインは下から20%。0.5度は目に付きやすい所を探す目安。
const RECT = {width:844, height:390};
const VISIBLE = Math.tan(.5 * Math.PI / 180);

function measureEclipse(runtime, chart, durationMs = chart.durationMs) {
  const slopeAt = runtime.eclipseSlopeFor(chart.notes);
  const result = {movingMs:0, visibleMs:0, firstMs:null, firstVisibleMs:null, peakDegrees:0, peakMs:null};
  if (!slopeAt) return result;
  // 下書きに再生時間が無い場合も、最後のスライドから水平に戻るまで数える。
  const last = chart.notes.reduce((t,n) => n.type==='SLIDE' ? Math.max(t,n.endTimeMs||0) : t, 0);
  const end = Math.min(durationMs ?? Infinity, last + 1000);
  let peak = 0;
  for (let ms=0; ms<end; ms++) {
    const slope = Math.abs(slopeAt(ms, RECT, .8, .39));
    if (!slope) continue;
    result.firstMs ??= ms;
    result.movingMs++;
    if (slope >= VISIBLE) {
      result.firstVisibleMs ??= ms;
      result.visibleMs++;
    }
    if (slope > peak) {
      peak = slope;
      result.peakMs = ms;
    }
  }
  result.peakDegrees = Number((Math.atan(peak)*180/Math.PI).toFixed(4));
  return result;
}

function eclipseSummary(m) {
  if (!m.movingMs) return '月蝕　傾きなし（0秒）';
  const sec = ms => (ms/1000).toFixed(3)+'秒';
  const visible = m.visibleMs ? sec(m.visibleMs)+'（最初 '+sec(m.firstVisibleMs)+'）' : 'なし';
  return '月蝕　合計 '+sec(m.movingMs)+'（開始 '+sec(m.firstMs)+'） / 0.5°以上 '+visible+
    ' / 最大 '+m.peakDegrees.toFixed(2)+'°（'+sec(m.peakMs)+'）';
}

module.exports = {measureEclipse, eclipseSummary};

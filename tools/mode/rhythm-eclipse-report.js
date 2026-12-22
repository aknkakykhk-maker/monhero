// 新曲の月蝕をゲームと同じ計算で点検する。譜面を直したり出荷を止めたりする条件にはしない。
'use strict';

// 横持ち844×390、判定ラインは下から20%。0.5度は目に付きやすい所を探す目安。
const RECT = {width:844, height:390};
const VISIBLE = Math.tan(.5 * Math.PI / 180);

// 視点は「入」の場合を計算する。傾きと別に数えるので左右対称の譜面でも高さが分かる。
// 50msずつ、見下ろす強さか見上げる強さが最大の5%以上、または奥の左右移動が
// 画面幅の1%以上の区間を数える。上下と左右が重なる区間は合計に一度だけ足す。
function measureView(viewAt, end) {
  const view = {movingMs:0, firstMs:null, highMs:0, lowMs:0, leftMs:0, rightMs:0};
  if (!viewAt) return view;
  const pose = {};
  for (let ms=0; ms<end; ms+=50) {
    const dt = Math.min(50, end-ms);
    const {pitch, pan} = viewAt(ms, RECT, .8, .39, pose);
    if (Math.abs(pitch)<.05 && Math.abs(pan)<.01) continue;
    view.firstMs ??= ms;
    view.movingMs += dt;
    if (pitch<=-.05) view.highMs += dt;
    if (pitch>=.05) view.lowMs += dt;
    if (pan<=-.01) view.leftMs += dt;
    if (pan>=.01) view.rightMs += dt;
  }
  return view;
}

function measureEclipse(runtime, chart, durationMs = chart.durationMs) {
  // 道が動くのは空中ノーツのある譜面だけ(演奏画面と同じ・2026-12-22)。CHAIN SLIDE を数えないのは、下で使うゲームの計算の側で決まる
  const sky = typeof runtime.eclipseHasSky !== 'function' || runtime.eclipseHasSky(chart.notes);
  const slopeAt = runtime.eclipseSlopeFor(chart.notes);
  const result = {movingMs:0, visibleMs:0, firstMs:null, firstVisibleMs:null, peakDegrees:0, peakMs:null};
  // 下書きに再生時間が無い場合も、最後のスライドから水平に戻るまで数える。
  const last = chart.notes.reduce((t,n) => n.type==='SLIDE' ? Math.max(t,n.endTimeMs||0) : t, 0);
  const end = Math.min(durationMs ?? Infinity, last + 1000);
  if (typeof runtime.eclipseViewFor === 'function') {
    const viewAt = sky ? runtime.eclipseViewFor(chart.notes, slopeAt) : null;
    result.view = measureView(viewAt, Math.min(durationMs ?? Infinity, last + 1600));
  }
  if (!slopeAt || !sky) return result;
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
  const sec = ms => (ms/1000).toFixed(3)+'秒';
  const visible = m.visibleMs ? sec(m.visibleMs)+'（最初 '+sec(m.firstVisibleMs)+'）' : 'なし';
  const tilt = m.movingMs ? '月蝕　合計 '+sec(m.movingMs)+'（開始 '+sec(m.firstMs)+'） / 0.5°以上 '+visible+
    ' / 最大 '+m.peakDegrees.toFixed(2)+'°（'+sec(m.peakMs)+'）' : '月蝕　傾きなし（0秒）';
  const v = m.view;
  if (!v) return tilt;
  const length = ms => (ms/1000).toFixed(2)+'秒';
  return tilt + (v.movingMs
    ? '　視点演出の目安 '+length(v.movingMs)+'（開始 '+length(v.firstMs)+'） / 上から '+length(v.highMs)+
      ' / 低い位置から '+length(v.lowMs)+' / 奥が左 '+length(v.leftMs)+'・右 '+length(v.rightMs)
    : '　視点演出は目立つ動きなし');
}

module.exports = {measureEclipse, eclipseSummary};

// ビートクエストの演奏と音を動画に撮る道具(beat-quest-song-video.js・beat-quest-ep1-video.js)が使う部品
//   FINGERS … ページの中で動く自動の指。window.__fingerLate(番号) を置くと、叩く音符だけそのミリ秒だけ遅らせる(ふつうの人の成績をまねる)
//   recorder … 画面のコマと、鳴った音を録り、1本の mp4 にする
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process'), { syncTaps } = require('../../battle/lib/audio-tap.js');
// 曲の時計を見て、ノーツの時刻に指を送る
const FINGERS = () => {
  let done = new Set(), area = null, id = 900; const live = new Map();
  const send = (kind, t) => { if (kind === 'touchend') live.delete(t.identifier); else live.set(t.identifier, t); area.dispatchEvent(new TouchEvent(kind, { bubbles: true, cancelable: true, touches: [...live.values()], targetTouches: [...live.values()], changedTouches: [t] })); };
  const step = () => {
    requestAnimationFrame(step); const h = window.__mhTestHooks, a = document.querySelector('[data-rhythm-play-area]'), now = h && h.rhythmSongMs ? h.rhythmSongMs() : null;
    if (!a || now === null || !h.rhythmNotes) return; if (a !== area) { area = a; done = new Set(); live.clear(); }
    const r = a.getBoundingClientRect(), line = a.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect(), yG = line.top + line.height / 2, yrG = (yG - r.top) / r.height, sr = typeof rhythmSkyLineRatio === 'function' ? rhythmSkyLineRatio() : yrG;
    const touch = (tid, x, y) => new Touch({ identifier: tid, target: a, clientX: x, clientY: y, radiusX: 10, radiusY: 10, force: 0.5 });
    const at = (c, w, k) => r.left + r.width * (rhythmProjectBoundary(c - w / 2, k) + rhythmProjectBoundary(c + w / 2, k)) / 2;
    // 空中の段は、受ける横の広さが地上と違う。ゲームの読み方(rhythmSubLaneCoordinateAtPoint)から、そのレーンの真ん中を逆に探す
    const skyX = (want, y) => { let lo = r.left, hi = r.right; for (let j = 0; j < 20; j++) { const m = (lo + hi) / 2; if (rhythmSubLaneCoordinateAtPoint(m, y, r) < want) lo = m; else hi = m; } return (lo + hi) / 2; };
    h.rhythmNotes().forEach((n, i) => {
      const late = window.__fingerLate && n.type === 'TAP' ? window.__fingerLate(i) : 0; if (done.has(i) || now < n.timeMs - 6 + late) return; done.add(i); if (now > n.timeMs + 120) return;
      (window.__hit = window.__hit || []).push({ now, out: Math.max(...__tapList.map((t) => (t.ctx.outputLatency || 0) * 1000)), at: performance.timeOrigin + performance.now(), note: n.timeMs, clip: typeof BEAT_QUEST_DRAW !== 'undefined' && Audio_.questClipStart ? Audio_.questClipStart(BEAT_QUEST_DRAW.lastAt) : null });
      const sky = Number(n.skyHeight) >= 0.5, k = sky ? sr : yrG, y = sky ? r.top + r.height * sr : yG, tid = id++, sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2, x = sky ? skyX(sub + w / 2, y) : at((sub + w / 2) / 2, w / 2, k);
      if (n.type === 'SLIDE') {
        const pos = (t) => at(rhythmSlideExpectedLane(n, t) + 0.5, rhythmSlideWidthAt(n, t), yrG); send('touchstart', touch(tid, pos(n.timeMs), y));
        const mv = () => { const t = h.rhythmSongMs(); if (t === null || t >= n.endTimeMs) { if (area === a) send('touchend', touch(tid, pos(n.endTimeMs), y)); return; } send('touchmove', touch(tid, pos(t), y)); requestAnimationFrame(mv); }; requestAnimationFrame(mv); return;
      }
      send('touchstart', touch(tid, x, y));
      if (n.type === 'FLICK') { const d = x < r.left + r.width / 2 ? -1 : 1; [25, 70].forEach((q, j) => setTimeout(() => send('touchmove', touch(tid, x + d * q, y)), 12 * (j + 1))); setTimeout(() => send('touchend', touch(tid, x + d * 70, y)), 40); }
      else setTimeout(() => { if (area === a) send('touchend', touch(tid, x, y)); }, n.type === 'HOLD' ? Math.max(40, n.endTimeMs - h.rhythmSongMs()) : 45);
    });
  };
  requestAnimationFrame(step);
};
const recorder = async (page, W, H) => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-video-')), cdp = await page.context().newCDPSession(page), frames = []; let rec = false;
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (rec) { const p = path.join(TMP, `f${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(p, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp * 1000, p]); } });
  return {
    start: async () => { rec = true; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: W, maxHeight: H }); await page.evaluate(() => window.__tapArm()); },
    // 返す値: 録った秒・1秒のコマ数・音の口の数
    stop: async (out) => {
      const T1 = Date.now(); rec = false; await cdp.send('Page.stopScreencast'); const taps = syncTaps(await page.evaluate(() => window.__tapCollect()), TMP, 'a'), t0 = frames[0][0];
      fs.writeFileSync(path.join(TMP, 'l.txt'), `${frames.map(([t, p], i) => `file '${p}'\nduration ${(((frames[i + 1] ? frames[i + 1][0] : T1) - t) / 1000).toFixed(4)}`).join('\n')}\nfile '${frames[frames.length - 1][1]}'\n`);
      const fl = taps.map((t, i) => { const lag = Math.round(t.at0 - t0); return `[${i + 1}:a]aresample=44100,${lag >= 0 ? `adelay=${lag}|${lag}` : `atrim=start=${(-lag / 1000).toFixed(3)},asetpts=PTS-STARTPTS`}[r${i}]`; });
      execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'l.txt'), ...taps.flatMap((t) => ['-i', t.wav]), '-filter_complex', `[0:v]fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p[v]${taps.length ? `;${fl.join(';')};${taps.map((_, i) => `[r${i}]`).join('')}amix=inputs=${taps.length}:normalize=0,alimiter=limit=0.97[a]` : ''}`, '-map', '[v]', ...(taps.length ? ['-map', '[a]', '-c:a', 'aac', '-b:a', '160k'] : []), '-t', String((T1 - t0) / 1000), '-c:v', 'libx264', '-crf', '24', '-preset', 'veryfast', '-movflags', '+faststart', out]);
      fs.rmSync(TMP, { recursive: true, force: true }); return { sec: (T1 - t0) / 1000, fps: frames.length / ((T1 - t0) / 1000), taps: taps.length };
    },
  };
};
module.exports = { FINGERS, recorder };

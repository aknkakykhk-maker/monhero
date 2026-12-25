// ページの中で鳴った音(Web Audio)をそのまま録るための差し込み(動画を撮る道具が使う)。
//   Playwright の動画には音が入らない。ゲームの音はすべて Web Audio(Tone の合成音・録音の効果音・曲)なので、
//   AudioNode.prototype.connect を包み、出口(AudioDestinationNode)へつながる物を MediaStreamDestination にも分けて MediaRecorder で録る。
//   音の世界(AudioContext)ごとに1本録る。録り始めの瞬間に短い「ピッ」をその録音にだけ入れ、その時刻(ページの時計)を書き留める
//   → あとで録音の中の「ピッ」の位置と合わせれば、動画の時刻へ置ける(syncTaps)。ゲームのコードは変えない
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

// addInitScript に渡す関数(ページの中で動く)
function audioTapInit() {
  const orig = AudioNode.prototype.connect;
  const taps = new Map();
  window.__tapList = [];
  window.__tapArmed = false;
  const startTap = (t) => {
    if (t.rec.state !== 'inactive') return;
    t.rec.start(250);
    // 録り始めの印の「ピッ」(録音にだけ入る。スピーカーへは出さない)
    const osc = t.ctx.createOscillator(); const g = t.ctx.createGain();
    osc.frequency.value = 2000; g.gain.value = 0.9; osc.connect(g); orig.call(g, t.md);
    const now = t.ctx.currentTime; osc.start(now); osc.stop(now + 0.06);
    t.beepAt = performance.timeOrigin + performance.now();
  };
  AudioNode.prototype.connect = function (dest, ...rest) {
    const r = orig.call(this, dest, ...rest);
    try {
      if (typeof AudioDestinationNode !== 'undefined' && dest instanceof AudioDestinationNode) {
        const ctx = dest.context;
        let t = taps.get(ctx);
        if (!t) {
          const md = ctx.createMediaStreamDestination();
          const rec = new MediaRecorder(md.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 });
          t = { ctx, md, rec, chunks: [], beepAt: null };
          rec.ondataavailable = (e) => { if (e.data && e.data.size) t.chunks.push(e.data); };
          taps.set(ctx, t); window.__tapList.push(t);
          if (window.__tapArmed) startTap(t);
        }
        orig.call(this, t.md);
      }
    } catch (e) { /* 録れないだけ。ゲームは止めない */ }
    return r;
  };
  window.__tapArm = () => { window.__tapArmed = true; window.__tapList.forEach(startTap); };
  // 録り終える → [{ beepAt, b64 }]
  window.__tapCollect = () => Promise.all(window.__tapList.filter((t) => t.rec.state !== 'inactive').map((t) => new Promise((res) => {
    t.rec.onstop = async () => {
      const buf = new Uint8Array(await new Blob(t.chunks, { type: 'audio/webm' }).arrayBuffer());
      let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
      res({ beepAt: t.beepAt, b64: btoa(s) });
    };
    t.rec.stop();
  })));
}

// 録った音を wav にして、「ピッ」の位置から「ページの時刻(ミリ秒) → 録音の秒」を出す。返す: [{ wav, at0 }](録音の0秒 = ページの時刻 at0)
function syncTaps(taps, dir, tag) {
  const out = [];
  taps.forEach((t, i) => {
    if (!t.beepAt) return;
    const webm = path.join(dir, `${tag}-tap${i}.webm`);
    const wav = path.join(dir, `${tag}-tap${i}.wav`);
    fs.writeFileSync(webm, Buffer.from(t.b64, 'base64'));
    // 何も鳴っていない間は、録音のファイルでは「すき間」になる(中身が無く、時刻だけ飛ぶ)。そのまま wav にすると詰められて、後の音が全部早まる
    //   (2026-12-26: 効果音の出口だけ約2.5秒早い動画になっていた)。時刻どおりに、すき間を無音で埋める
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', webm, '-af', 'aresample=async=1:first_pts=0', '-ar', '44100', '-ac', '2', wav]);
    // 先頭 3 秒から「ピッ」の立ち上がりを探す(左の音で十分)
    const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', wav, '-t', '3', '-ac', '1', '-f', 'f32le', '-'], { maxBuffer: 64 << 20 });
    const f = new Float32Array(raw.buffer, raw.byteOffset, Math.floor(raw.length / 4));
    let k = -1; for (let j = 0; j < f.length; j++) { if (Math.abs(f[j]) > 0.3) { k = j; break; } }
    if (k < 0) return;
    const beepSec = k / 44100;
    // 「ピッ」は塗りつぶす(0.08 秒ぶんを無音に)
    const clean = path.join(dir, `${tag}-tap${i}-clean.wav`);
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-af', `volume=enable='between(t,${Math.max(0, beepSec - 0.01).toFixed(3)},${(beepSec + 0.08).toFixed(3)})':volume=0`, clean]);
    out.push({ wav: clean, at0: t.beepAt - beepSec * 1000 });
  });
  return out;
}

module.exports = { audioTapInit, syncTaps };

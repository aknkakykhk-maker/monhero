#!/usr/bin/env node
// ビートクエストの演奏で流す曲の「流せる所」と「音の出だし」の表を作る(r1223-853・854)。
//   node tools/mode/beat-quest-song-beats-build.js            monster-hero/src/parts/39-beat-quest-song-beats.jsx を書き直す
//   node tools/mode/beat-quest-song-beats-build.js --check    今の表が、解析と mp3 から作った物と同じか(曲を差し替えたら NG)
// 読む物: tools/mode/authoring/*-v3-audio.json(モンヒロビートの曲の解析。読むだけ・作り直さない)、tools/mode/beat-quest-beats/*.json(モンヒロバトルの曲2つの解析)、mp3 のフレーム
//   解析に hot(盛り上がる所の範囲)がある曲(r1226-114 から後の新曲・tools/mode/beat-quest-attack-onsets.js が作る)は、その中の「拍の頭から始まり、最後のノーツが小節の頭に来る」所だけから選ぶ
// 1つの所 = 約6.4秒。曲のテンポは少しずつ揺れるので、拍の長さと頭は所ごとに測り直す。出だしが拍に合う割合・出だしの多さ・拍の頭の強さで選ぶ
// 書く物は曲ごとに { v: mp3 の版, sr, spf, dur, head?, s: [[頭ms, 16分ms, バイト始め, バイト終わり, 切り出しの最初のフレーム, 出だし, ずれ, のび], …] }
//   出だし … 16分1つが1字(64種)。強さ0〜7 × 8 + 高さ0〜7。強さ0 = 出だしなし / ずれ … [番号, ms, …] 拍から15ms より離れた出だしだけ / のび … [番号, 長さ(16分の数), …]
//   head … [バイト始め, バイト終わり, 突き合わせるフレーム, そのバイト]。頭に印(Info)がある mp3 だけ。端末ごとの頭のずれを測るのに要る(14-audio.jsx の openQuestClip)
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), at = (p) => path.join(ROOT, p), read = (p) => fs.readFileSync(at(p), 'utf8');
const OUT = 'monster-hero/src/parts/39-beat-quest-song-beats.jsx';
const WIN = 6400, LEAD = 8, SEC_MAX = 12, SEC_MIN = 6, GAP = 7000, PRE = 16, POST = 10, HEAD_LEAD = 1250, TAIL = 1700, CHART = 4900, FIT_MIN = 0.75; // CHART … 作り手の BEAT_QUEST_CHART_MS と同じ
const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const med = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };

// ── mp3 のフレーム ──
const BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160], SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000] };
const mp3Map = (b) => {
  let p = 0; if (b.toString('latin1', 0, 3) === 'ID3') p = 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | b[9] & 127);
  const id3 = p > 0, tag = /Xing|Info/.test(b.toString('latin1', p, p + 200)), off = []; let sr = 0, spf = 1152;
  while (p + 4 <= b.length && b[p] === 0xff && (b[p + 1] & 0xe0) === 0xe0) {
    const v = b[p + 1] >> 3 & 3, br = (v === 3 ? BR : BR2)[b[p + 2] >> 4]; if (!SR[v] || !br) break;
    sr = SR[v][b[p + 2] >> 2 & 3]; spf = v === 3 ? 1152 : 576; off.push(p); p += Math.floor((v === 3 ? 144 : 72) * br * 1000 / sr) + (b[p + 2] >> 1 & 1);
  }
  return { off, sr, spf, tagged: id3 || tag, end: p };
};

// ── 1つの所の拍を測る。曲の BPM の ±3.6% の中で、強い出だしがいちばん乗る拍 ──
const fitWin = (on, s, bpm0) => {
  const w = on.filter((o) => o.timeMs >= s - 60 && o.timeMs < s + WIN); if (w.length < 20) return null;
  let best = null; const tot = w.reduce((a, o) => a + o.strength, 0);
  for (let k = -12; k <= 12; k++) {
    const g = 15000 / (bpm0 * (1 + k * 0.003));
    for (let ph = 0; ph < g; ph += 3) {
      let v = 0; for (const o of w) { const d = (o.timeMs - s - ph) / g, off = Math.abs(d - Math.round(d)) * g; v += o.strength * Math.max(0, 1 - off / 22); }
      v = v / tot - Math.abs(k) * 0.002; if (!best || v > best.v) best = { v, g, ph };
    }
  }
  // 拍の頭: 16分4つのうち、出だしがいちばん強い所。同じくらいなら曲全体の拍に近い所
  return { ...best, w };
};
// hot のある曲の候補。拍は登録の値のまま(作り手は最初から 2×round(4900/g/2) 個目を最後のノーツにするので、そこが小節の頭に来る拍から始める)
const hotStarts = (x) => {
  const g = 15000 / x.timing.bpm, bar = 4 * x.timing.beatsPerBar, len = 2 * Math.round(CHART / g / 2), from = Math.floor((((-len % bar) + bar) % bar) / 4) * 4, out = [];
  for (const [a, b] of x.hot) for (let n = Math.ceil((a - x.timing.beatZeroMs) / (bar * g) - 1e-3); ; n++) { const first = x.timing.beatZeroMs + (n * bar + from) * g; if (first + len * g > b + 30) break; out.push({ s0: first - LEAD * g, g, len }); }
  return out;
};
const windowsOf = (x, endMs) => {
  const on = x.onsets.filter((o) => o.strength >= 0.08), bpm = x.timing.bpm, bar = 240000 / bpm, zero = x.timing.beatZeroMs, out = [];
  const curve = x.pitchCurve.filter((c) => c.clarity >= 0.5).map((c) => [zero + c.grid * x.timing.gridMs, c.height]);
  const add = (s0, g, len = 0) => {
    const n = LEAD + Math.ceil(5250 / g) + 1, st = Array(n).fill(0), offs = Array(n).fill(0), src = Array(n).fill(null); let hit = 0, all = 0;
    for (const o of on) {
      const d = (o.timeMs - s0) / g, k = Math.round(d), off = (d - k) * g; if (k < LEAD || k >= n) continue;
      all += o.strength; if (Math.abs(off) <= 34) { if (Math.abs(off) <= 24) hit += o.strength; if (o.strength > st[k]) { st[k] = o.strength; offs[k] = off; src[k] = o; } }
    }
    if (len && !(st[LEAD] && st[LEAD + len])) return; // 始まりと終わりで音が鳴っている所だけ
    const used = st.filter(Boolean).length, sps = used / ((n - LEAD) * g / 1000), fit = all ? hit / all : 0;
    const beats = st.reduce((a, v, k) => a + (k % 4 === 0 ? v : 0), 0) / Math.max(0.01, st.reduce((a, v) => a + v, 0));
    out.push({ s0, g, n, st, offs, src, fit, sps, beats, q: fit + Math.min(8.6, sps) / 8.6 * 0.7 + Math.min(0.45, beats) * 0.5 });
  };
  if (x.hot) { for (const w of hotStarts(x)) add(w.s0, w.g, w.len); return { out: out.filter((w) => w.fit >= FIT_MIN), curve }; }
  const lo = Math.max(4000, zero), hi = Math.min(endMs, x.durationMs - 2500) - WIN - 1500;
  for (let s = zero + Math.ceil((lo - zero) / bar) * bar; s < hi; s += bar) {
    const r = fitWin(on, s, bpm); if (!r) continue;
    const beatOf = (k) => r.w.reduce((a, o) => { const d = (o.timeMs - s - r.ph) / r.g - k, n = Math.round(d); return a + (n % 4 === 0 && Math.abs(d - n) * r.g <= 25 ? o.strength * (0.5 + (o.share.low || 0) + (o.share.lowMid || 0) * 0.5) : 0); }, 0);
    const near = (k) => { const d = ((s + r.ph + k * r.g - zero) / (r.g * 4)) % 1; return Math.min(Math.abs(d), 1 - Math.abs(d)); };
    const ks = [0, 1, 2, 3].map((k) => ({ k, v: beatOf(k) * (1.25 - 0.5 * near(k)) })).sort((a, z) => z.v - a.v), k0 = ks[0].k, s0 = s + r.ph + (k0 > 1 ? k0 - 4 : k0) * r.g;
    add(s0, r.g);
  }
  return { out, curve };
};
const encode = (w, curve) => {
  const rank = w.st.filter(Boolean).sort((a, b) => a - b), lv = (v) => (v ? 1 + Math.min(6, Math.floor(rank.indexOf(v) / rank.length * 7)) : 0);
  const raw = w.st.map((v, k) => { if (!v) return null; const t = w.s0 + k * w.g; let b = null; for (const c of curve) if (Math.abs(c[0] - t) <= 70 && (!b || Math.abs(c[0] - t) < Math.abs(b[0] - t))) b = c; const sh = w.src[k].share; return b ? b[1] : (sh.lowMid || 0) * 0.2 + (sh.mid || 0) * 0.5 + (sh.hi || 0) * 0.8 + (sh.air || 0); });
  const hs = raw.filter((v) => v !== null).sort((a, b) => a - b), h = (v) => (v === null ? 0 : Math.min(7, Math.floor(hs.indexOf(v) / hs.length * 8)));
  const str = w.st.map((v, k) => CH[lv(v) * 8 + h(raw[k])]).join(''), off = [], sus = [];
  w.st.forEach((v, k) => { if (!v) return; const o = w.offs[k]; if (Math.abs(o) > 15) off.push(k, Math.round(o - Math.sign(o) * 8)); const len = Math.round((w.src[k].sustainMs || 0) / w.g); if (len * w.g >= 330) sus.push(k, Math.min(len, Math.round(1100 / w.g))); });
  return [str, off, sus];
};

const src = read('monster-hero/src/parts/39-beat-quest-turn.jsx');
const GRID = eval('(' + src.match(/const BEAT_QUEST_SONG_GRID = Object\.freeze\((\{[\s\S]*?\n\})\);/)[1].replace(/Object\.freeze/g, '') + ')');
const { part } = require('./song-files/tracks'), P13 = '13-bgm-and-rhythm-settings.jsx', P14 = '14-audio.jsx'; // 新しい曲の音は、曲のファイル(rhythm-charts/)から組み立ての時に入る
const bgm = part(P13, read(`monster-hero/src/parts/${P13}`)), list = read('monster-hero/data/rhythm-list.js'), keys = part(P14, read(`monster-hero/src/parts/${P14}`));
const fileOf = (id) => { const g = GRID[id], t = g.bgm || (list.match(new RegExp(`songId:'${id}',[\\s\\S]{0,500}?bgmTrackId:'([^']+)'`)) || [])[1], m = bgm.match(new RegExp(`\\{ id:'${t}',[^}]*?src:'([^']+)'`)); if (!m) throw new Error(`${id} の音が分からない`); return m[1]; };
const ana = {}; for (const d of ['tools/mode/authoring', 'tools/mode/beat-quest-beats']) for (const f of fs.readdirSync(at(d)).filter((x) => x.endsWith('-v3-audio.json'))) { const x = JSON.parse(read(`${d}/${f}`)); ana[x.audio.replace('monster-hero/', '')] = x; }

const loudFrame = (file, m) => { // 頭のうち、音が大きい0.4秒の始まりのフレーム
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-t', '7', '-i', at(`monster-hero/${file}`), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1e8 });
  const rms = (sec) => { let e = 0; for (let i = Math.floor(sec * 8000); i < (sec + 0.4) * 8000; i++) { const v = pcm.readInt16LE(Math.min(pcm.length - 2, i * 2)); e += v * v; } return Math.sqrt(e / 3200); };
  let peak = 0; for (let s = 0.6; s < 6; s += 0.1) peak = Math.max(peak, rms(s));
  let s = 0.6; while (s < 6 && rms(s) < Math.max(300, peak * 0.35)) s += 0.1; // なるべく頭の近く(読む量が少ない)
  return Math.round(s * m.sr / m.spf);
};
const rows = [], out = {};
for (const id of Object.keys(GRID)) {
  const file = fileOf(id), x = ana[file]; if (!x) throw new Error(`${id} の解析が無い(${file})`);
  const buf = fs.readFileSync(at(`monster-hero/${file}`)), m = mp3Map(buf), fs1 = m.spf / m.sr * 1000;
  const { out: all, curve } = windowsOf(x, GRID[id].endMs), pick = [];
  for (const w of [...all].sort((a, z) => z.q - a.q)) { if (pick.length >= SEC_MAX) break; if (pick.length >= SEC_MIN && w.fit < 0.8) break; if (pick.some((p) => Math.abs(p.s0 - w.s0) < GAP)) continue; pick.push(w); }
  pick.sort((a, z) => a.s0 - z.s0);
  const s = pick.map((w) => {
    const a = Math.max(0, Math.floor((w.s0 + LEAD * w.g - HEAD_LEAD) / fs1) - PRE), e = Math.min(m.off.length - 1, Math.ceil((w.s0 + LEAD * w.g + 5250 + TAIL) / fs1) + POST);
    return [Math.round(w.s0 * 10) / 10, Math.round(w.g * 1000) / 1000, m.off[a], m.off[e], a, ...encode(w, curve)];
  });
  const row = { v: (keys.match(new RegExp(`"${file.replace(/[.*+?^$()]/g, '\\$&')}": "([0-9a-f]{12})"`)) || [])[1] || '', sr: m.sr, spf: m.spf, dur: Math.round(x.durationMs), s };
  if (m.tagged) { const p = loudFrame(file, m), e = p + Math.ceil(0.95 * m.sr / m.spf); row.head = [m.off[0], m.off[e], p, m.off[p]]; }
  out[id] = row;
  rows.push([id, GRID[id].bpm.toFixed(1), `所${s.length}`, `合う${med(pick.map((w) => w.fit)).toFixed(2)}(${Math.min(...pick.map((w) => w.fit)).toFixed(2)}〜)`, `出だし/秒${med(pick.map((w) => w.sps)).toFixed(1)}`, `1回${Math.round(med(s.map((q) => q[3] - q[2])) / 1000)}KB`, m.tagged ? `頭${Math.round((row.head[1] - row.head[0]) / 1000)}KB` : ''].join('\t'));
}
const text = `// ==================== ビートクエストの曲の「流せる所」と「音の出だし」(r1223-853・854) ====================
// 手で直さない。node tools/mode/beat-quest-song-beats-build.js が作る(書き方の説明もそこ)。曲を足す・差し替えたら作り直す。見張り: tools/mode/beat-quest-song-beats-check.js
const BEAT_QUEST_SONG_BEATS = Object.freeze({
${Object.entries(out).map(([id, r]) => `  '${id}': { v: '${r.v}', sr: ${r.sr}, spf: ${r.spf}, dur: ${r.dur}, ${r.head ? `head: ${JSON.stringify(r.head)}, ` : ''}s: [\n${r.s.map((q) => `    ${JSON.stringify(q).replace(/"/g, "'")},`).join('\n')}\n  ] },`).join('\n')}
});
`;
if (process.argv.includes('--check')) { const same = fs.existsSync(at(OUT)) && read(OUT) === text; console.log(same ? 'OK 曲の表は、解析と mp3 から作った物と同じ' : 'NG 曲の表が古い: node tools/mode/beat-quest-song-beats-build.js で作り直す'); process.exit(same ? 0 : 1); }
fs.writeFileSync(at(OUT), text); console.log(rows.join('\n')); console.log(`${Object.keys(out).length}曲・${Object.values(out).reduce((a, r) => a + r.s.length, 0)}か所・${Math.round(text.length / 1000)}KB → ${OUT}`);

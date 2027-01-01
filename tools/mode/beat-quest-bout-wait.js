// 技の舞台(39-beat-quest-bout.jsx の BEAT_QUEST_BOUT.open)の組み立てや、画面に絵が出るのを、時計でなく「進んでいるか」で待つ(beat-quest-wear-room-check.js・beat-quest-bout-room-check.js・beat-quest-outfit-shots.js の --center が使う)
//   前は40秒の時計で打ち切り、赤の文も「組み立てられない(wait)」だけだったので、遅いだけなのか、何かが返って来ないのかが分からなかった(2027-01-02)
//   進んだ印 … 絵や振り付けのファイルを受け取った・画面に出ていない面へ絵を写した(焼いた)・面を新しく作った・面を絵に書き出した。印が STILL ms 増えず、その間に TURNS 回は様子を見られた時だけ「止まった」とする
//   (混んで順番が回って来ない間は、様子を見る回数も増えないので、止まったとは数えない)。絵が返って来ない・約束が終わらない時は、印が増えないので、ちゃんと赤になり、何が残っているかを文に出す
//   遊ぶ人の画面は、組み立てを BEAT_QUEST_BOUT_WAIT(2.6秒)だけ待ち、過ぎたら今までの場面で出す(39-beat-quest-fx.jsx)。だから止まっても技の場面は出るが、次の技からも毎回待つ事になるので、赤は隠さない
'use strict';
const STILL = 30000, TURNS = 600;
const install = (page) => page.evaluate(([STILL, TURNS]) => {
  let n = 0, last = ''; const up = (k) => { n++; last = k; }, name = (u) => String(u || '').replace(location.origin, '').replace(/^data:.*/, 'data:…').slice(-60), C = CanvasRenderingContext2D.prototype, loading = new Map(); let blobs = 0;
  for (const k of ['drawImage', 'putImageData', 'getImageData']) { const was = C[k]; C[k] = function (...a) { if (!this.canvas || !this.canvas.isConnected) up(k); return was.apply(this, a); }; }
  { const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src'), end = (e) => { loading.delete(e.target); if (!e.target.isConnected) up(`絵 ${name(e.target.src)}${e.type === 'error' ? '(読めない)' : ''}`); } /* 画面に出ている絵(後ろで回っている起動の画面など)は数えない */; Object.defineProperty(HTMLImageElement.prototype, 'src', { ...src, set(v) { if (!this.__seen) { this.__seen = true; this.addEventListener('load', end); this.addEventListener('error', end); } loading.set(this, String(v)); src.set.call(this, v); } }); }
  { const blob = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (f, ...a) { blobs++; return blob.call(this, (b) => { blobs--; up('書き出し'); f(b); }, ...a); }; }
  { const make = document.createElement; document.createElement = function (t, ...a) { if (String(t).toLowerCase() === 'canvas') up('面を作る'); return make.call(this, t, ...a); }; }
  new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name.startsWith(location.origin) && e.initiatorType === 'script') up(`ファイル ${name(e.name)}`); })).observe({ type: 'resource' }); // 振り付けのファイル。後ろで続いている顔の絵の先読み(fetch)と、外への通信のやり直しは、進んだ印にしない
  // 何が終わっていないか: 読みこみ中の絵・書き出し・焼きの順番(体の絵・走る体・振り付け・共通の絵)
  const left = async () => {
    const open = [], look = async (k, p) => { if (p && typeof p.then === 'function' && (await Promise.race([p.then(() => 0, () => 0), new Promise((o) => setTimeout(o, 0, 1))]))) open.push(k); };
    if (typeof beatQuestArtCache === 'undefined' || typeof BEAT_QUEST_RUN_JOBS === 'undefined') return `読みこみ中の絵: ${loading.size}枚 / 最後に進んだ印: ${last || 'なし'}`; // ビートクエストの部品を読む前
    for (const [k, p] of beatQuestArtCache) await look(`体の絵 ${k.slice(0, 50)}`, p); await look('体の絵の順番', beatQuestArtQueue);
    for (const J of BEAT_QUEST_RUN_JOBS.values()) { await look('走る体の用意', J.kit); for (const [k, p] of J.got) await look(`走る体 ${k}`, p); }
    for (const [k, p] of BEAT_QUEST_POWER_JOBS) await look(`共通の絵 ${k}`, p); for (const [k, p] of Object.entries(MSX_FX_MOVE_LOADS)) await look(`振り付け ${k}`, p); for (const w of BEAT_QUEST_WEAR_SETS.values()) { await look(`装備の絵 ${w.id.slice(0, 50)}`, w.job); }
    const ims = [...loading].filter(([im]) => !im.complete && !im.isConnected).map(([, u]) => name(u)); return `読みこみ中の絵: ${ims.slice(0, 6).join('・') || 'なし'}${ims.length > 6 ? ` ほか${ims.length - 6}枚` : ''} / 書き出し中 ${blobs} / 終わっていない用意: ${open.slice(0, 8).join('・') || 'なし'} / 最後に進んだ印: ${last}`;
  };
  window.__boutLong = [0, '']; // いちばん長くかかった組み立て [ms, 名前]
  // done() が真になるまで待つ。止まった時だけ、何が残っているかの文を返す(済んだら '')
  window.__waitFor = async (done) => { let was = -1, at = 0, turns = 0; while (!done()) { const now = performance.now(); if (n !== was) { was = n; at = now; turns = 0; } else if (++turns >= TURNS && now - at >= STILL) return `${Math.round((now - at) / 1000)}秒、何も進んでいない。${await left()}`; await new Promise((o) => setTimeout(o, 10)); } return ''; };
  window.__boutWait = async (b) => { let s = ''; const t0 = performance.now(), bad = await window.__waitFor(() => (s = BEAT_QUEST_BOUT.state(b)) !== 'wait'); if (bad) return bad; const ms = performance.now() - t0, l = b.log[b.log.length - 1]; if (ms > window.__boutLong[0]) window.__boutLong = [ms, `${(b.members[0] || {}).sp}「${l && l.tech}」`]; return s; };
}, [STILL, TURNS]);
const long = (pages) => Promise.all(pages.map((p) => p.evaluate(() => window.__boutLong))).then((L) => L.sort((a, b) => b[0] - a[0])[0]).then(([ms, who]) => `いちばん長くかかった組み立て ${(ms / 1000).toFixed(1)}秒(${who})`);
// わざと組み立てられなくする(--stuck): 舞台の背景の絵を、いつまでも返さない。赤になるのが正しい
const stuck = (page) => page.route(/images\/(story-bg\/|ui\/beat-quest-battle\/battle-bg)/, () => {});
module.exports = { install, stuck, long };

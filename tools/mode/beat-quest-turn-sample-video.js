#!/usr/bin/env node
// ビートクエストの「ターン制」(台帳 r1211-023)の見本の音つき動画を撮る(2026-12-11・案を見せるためだけの試作)。
//   node tools/mode/beat-quest-turn-sample-video.js --out <フォルダ> [--name turn-sample] [--song sheriruth] [--diff HARD] [--fps 20] [--w 390 --h 844]
// 【やること】
//   ・味方の番: 技を選ぶ(止め絵)→ その技の短い譜面(曲の決まった区間・6秒)を叩く → 成績でダメージ(止め絵)
//   ・敵の番: 敵の技の予告(止め絵)→ 敵の技の短い譜面(曲の別の区間)を叩く → 成績で防いだ割合(止め絵)
//   ・短い譜面は「今の曲の譜面から区間を切り出す」案(A)で作る。譜面データは書き換えない(撮るブラウザで、その区間だけを遊ぶ)
//   ・区間ごとにゲームの演奏画面で曲の時計を仮想の時間で進め、ノーツの時刻ちょうどに自動で叩く(MISS の出ない撮り方)。音は曲の同じ区間
//   ・絵(敵・パーティ・技の札・結果)は撮るブラウザの中だけでページに重ねる。ゲーム本体・保存データは変えない
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), NAME = argOf('--name', 'turn-sample');
const SONG = argOf('--song', 'sheriruth'), DIFF = argOf('--diff', 'HARD');
const FPS = Number(argOf('--fps', 20)), W = Number(argOf('--w', 390)), H = Number(argOf('--h', 844)), PORT = Number(argOf('--port', 9415));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-quest-turn-'));
fs.mkdirSync(OUT, { recursive: true });
const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const VOUT = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-crf', '24', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2'];

// 見本の戦い(数字は例)。party は 左・中・右。who … 'ally' / 'foe'
const PARTY = [
  { id: 'Mocchi', name: 'モッチー', lv: 7, hp: 120, color: '#f87171' },
  { id: 'Tiger', name: 'ライガー', lv: 6, hp: 100, color: '#60a5fa' },
  { id: 'Pixie', name: 'ピクシー', lv: 6, hp: 90, color: '#4ade80' },
];
const FOE = { name: 'キュービ', img: 'images/monsters/kyubi.png', hp: 2400 };
const TURNS = [
  { who: 'ally', slot: 0, tech: 'モッチ砲', power: 20, stars: 2, habit: '精密', act: 'beam', from: 5, len: 6, menu: [['モッチ砲', 20, 2, '精密'], ['もちき', 19, 1, '会心'], ['もっちゃん', 22, 3, '重撃'], ['さくら吹雪', 10, 1, '精密']] },
  { who: 'foe', tech: '狐火', act: 'fire', from: 13, len: 6, hit: 36 },
  { who: 'ally', slot: 1, tech: 'コンビネーション', power: 35, stars: 3, habit: '重撃', act: 'dash', from: 33, len: 6, menu: [['コンビネーション', 35, 3, '重撃'], ['雷撃', 10, 1, '削り'], ['ワンツー', 23, 2, '省エネ'], ['体当たり', 18, 1, '精密']] },
  { who: 'foe', tech: '火炎車', act: 'wheel', from: 95, len: 6, hit: 52 },
  { who: 'ally', slot: 2, tech: 'バン', power: 23, stars: 3, habit: '会心', act: 'slash', from: 117, len: 6, menu: [['バン', 23, 3, '会心'], ['メガレイ', 15, 2, '重撃'], ['ハイキック', 17, 2, '省エネ'], ['レイ', 9, 1, '会心']], finish: true },
];

const INIT = (song) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_owned_songs_v1', [song]);
  { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 30) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; this.loop = true; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
};

// 重ねる絵(ページの中)。state … { foeHp, partyHp[], turn, phase:'menu'|'play'|'result'|'warn', rate, text }
const HUD = (P) => {
  const area = document.querySelector('[data-rhythm-play-area]');
  const r = area.getBoundingClientRect(); const line = area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect();
  const y = line.top + line.height / 2, yr = (y - r.top) / r.height;
  const bx = (k) => r.left + r.width * rhythmProjectBoundary(k, yr);
  const slotX = (i) => (bx(i * 2) + bx(i * 2 + 2)) / 2;
  let root = document.getElementById('__tq'); if (root) root.remove();
  root = document.createElement('div'); root.id = '__tq'; root.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;font-family:sans-serif';
  document.body.appendChild(root);
  const hide = document.createElement('style'); hide.textContent = '[data-rhythm-life],[data-rhythm-life-down-slam],[data-rhythm-down-vignette]{visibility:hidden!important}'; document.head.appendChild(hide);
  if (!document.getElementById('__tqArt')) { const art = document.createElement('img'); art.id = '__tqArt'; art.src = P.foe.img; art.style.cssText = `position:absolute;left:50%;top:1%;height:${Math.round(r.height * 0.34)}px;transform:translateX(-50%);opacity:.62;z-index:0;pointer-events:none;object-fit:contain`; area.insertBefore(art, area.firstChild); }
  const s = P.state;
  const bar = (v, max, col) => `<div style="height:8px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden"><i style="display:block;height:100%;width:${Math.max(0, (v / max) * 100)}%;background:${col}"></i></div>`;
  root.innerHTML = `
    <div style="position:absolute;left:8px;top:84px;width:150px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(10,8,24,.82)">
      <div style="color:#fff;font:900 13px/1.3 sans-serif">${P.foe.name}<span style="color:#fca5a5;font:700 10px/1 sans-serif;margin-left:4px">ボス</span></div>
      <div style="margin-top:4px">${bar(s.foeHp, P.foe.hp, '#ef4444')}</div>
      <div style="color:#fde2e2;font:700 10px/1.4 sans-serif">${Math.round(s.foeHp).toLocaleString()} / ${P.foe.hp.toLocaleString()}</div>
      <div style="color:#cbd5e1;font:700 10px/1.4 sans-serif">ターン ${s.turn}</div>
    </div>
    <div style="position:absolute;left:0;right:0;top:${Math.round(y + 14)}px">
      ${P.party.map((m, i) => `<div style="position:absolute;left:${Math.round(slotX(i))}px;width:96px;margin-left:-48px;text-align:center">
        <div style="width:44px;height:44px;margin:0 auto;border-radius:12px;border:2px solid ${m.color};background:#1e1a36;overflow:hidden;${s.actor === i ? 'box-shadow:0 0 0 3px #fde047' : ''}"><img src="${ALL_PLAYER_MONSTERS[m.id].faceIconUrl}" style="width:100%;height:100%;object-fit:cover"></div>
        <div style="margin:4px 20px 0">${bar(s.partyHp[i], m.hp, '#34d399')}</div>
        <div style="color:#e2e8f0;font:700 10px/1.4 sans-serif;white-space:nowrap">${m.name} Lv.${m.lv}</div></div>`).join('')}
    </div>
    ${s.text ? `<div style="position:absolute;left:12px;right:12px;top:${Math.round(y + 92)}px;padding:4px 8px;border-radius:12px;background:${s.red ? '#7f1d1d' : 'rgba(0,0,0,.8)'};border:1px solid ${s.red ? '#fca5a5' : 'rgba(255,255,255,.3)'};color:#fff;font:900 13px/24px sans-serif;text-align:center;white-space:nowrap">${s.text}</div>` : ''}
    ${s.phase === 'play' || s.phase === 'foe' ? `<div style="position:absolute;right:10px;top:180px;padding:4px 10px;border-radius:12px;background:rgba(10,8,24,.82);border:1px solid rgba(255,255,255,.22);text-align:center"><div style="color:#cbd5e1;font:700 10px/1.4 sans-serif">${s.phase === 'foe' ? '防ぐ' : '成績'}</div><div style="color:${s.phase === 'foe' ? '#93c5fd' : '#fde047'};font:900 20px/1.1 sans-serif;font-variant-numeric:tabular-nums">${s.rate}%</div></div>` : ''}
    ${s.phase === 'menu' ? `<div style="position:absolute;left:0;right:0;bottom:0;top:${Math.round(H0() * 0.42)}px;background:rgba(5,3,15,.9);border-top:2px solid #3b3566;border-radius:16px 16px 0 0;padding:12px 16px">
      <div style="color:#fff;font:900 16px/1.3 sans-serif;margin-bottom:8px">${P.party[s.actor].name}の技</div>
      <div style="display:flex;gap:8px;margin-bottom:8px">${P.party.map((m, i) => `<div style="flex:1;min-height:44px;border-radius:12px;border:${i === s.actor ? '2px solid #fde047' : '1px solid #3b3566'};background:#1e1a36;display:flex;align-items:center;gap:6px;padding:4px 6px"><img src="${ALL_PLAYER_MONSTERS[m.id].faceIconUrl}" style="width:32px;height:32px;border-radius:8px"><span style="color:#fff;font:900 11px/1.2 sans-serif">${m.name}</span></div>`).join('')}</div>
      <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${s.menu.map((t, k) => `<div style="min-height:72px;border-radius:12px;border:${k === 0 ? '2px solid #fde047' : '1px solid #3b3566'};background:#1e1a36;padding:8px;box-shadow:0 3px 0 #0e0a20">
        <div style="color:#fff;font:900 13px/1.3 sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t[0]}</div>
        <div style="color:#fde68a;font:700 11px/1.5 sans-serif">威力 ${t[1]}・${t[3]}</div>
        <div style="color:#cbd5e1;font:700 11px/1.5 sans-serif">譜面 ${'★'.repeat(t[2])}${'☆'.repeat(3 - t[2])}</div></div>`).join('')}</div>
      <div style="margin-top:12px;height:48px;border-radius:12px;background:#f59e0b;box-shadow:0 4px 0 #7a3412;color:#2a0e02;font:900 16px/48px sans-serif;text-align:center">この技で攻撃 ▶</div></div>` : ''}
    ${s.phase === 'result' ? `<div style="position:absolute;left:12px;right:12px;top:${Math.round(y + 10)}px;bottom:12px;border-radius:16px;border:2px solid ${s.red ? '#93c5fd' : '#fde047'};background:${s.red ? '#0c1a3a' : '#3b0d0d'};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px">
      <div style="color:#cbd5e1;font:700 11px/1.4 sans-serif">${s.sub}</div>
      <div style="color:#fff;font:900 24px/1.2 sans-serif;-webkit-text-stroke:4px ${s.red ? '#1e3a8a' : '#7c2d12'};paint-order:stroke">${s.big}</div>
      <div style="color:${s.red ? '#93c5fd' : '#fde047'};font:900 13px/1.4 sans-serif">${s.note}</div></div>` : ''}
  `;
  function H0() { return window.innerHeight; }
};

// 技の攻撃の動き(譜面を叩き終えた直後の約1秒)。u … 0〜1。絵は images/fx/battle の効果の絵とマスモンの全身の絵
//   beam 光線(精密)/ slash 斬撃(会心)/ dash 体当たり(重撃)/ fire 火の玉が降る(敵)/ wheel 火炎車が転がって来る(敵)
const ACT = (P) => {
  const area = document.querySelector('[data-rhythm-play-area]');
  const r = area.getBoundingClientRect(); const line = area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect();
  const y = line.top + line.height / 2, yr = (y - r.top) / r.height;
  const bx = (k) => r.left + r.width * rhythmProjectBoundary(k, yr);
  const slotX = (i) => (bx(i * 2) + bx(i * 2 + 2)) / 2;
  const art = document.getElementById('__tqArt'); const a = art.getBoundingClientRect();
  const ex = a.left + a.width / 2, ey = a.top + a.height * 0.5;
  let el = document.getElementById('__tqAct'); if (!el) { el = document.createElement('div'); el.id = '__tqAct'; el.style.cssText = 'position:fixed;inset:0;z-index:2147483645;pointer-events:none;overflow:hidden'; document.body.appendChild(el); }
  const u = Math.max(0, Math.min(1, P.u)), out = (k) => Math.max(0, Math.min(1, k));
  const img = (src, x, yy, w, extra = '') => `<img src="${src}" style="position:absolute;left:${x - w / 2}px;top:${yy - w / 2}px;width:${w}px;height:${w}px;object-fit:contain;${extra}">`;
  const FX = 'images/fx/battle/';
  let h = '', shake = 0, flash = 0;
  const px = P.slot != null ? slotX(P.slot) : r.left + r.width / 2, py = y + 36;
  if (P.kind === 'beam') {
    const g = out(u / 0.35), f = out((u - 0.35) / 0.65);
    const x1 = px + (ex - px) * g, y1 = py + (ey - py) * g;
    h += `<svg style="position:absolute;inset:0;width:100%;height:100%"><line x1="${px}" y1="${py}" x2="${x1}" y2="${y1}" stroke="#fde68a" stroke-width="${10 * (1 - f) + 2}" stroke-linecap="round" opacity="${1 - f * 0.8}"/><line x1="${px}" y1="${py}" x2="${x1}" y2="${y1}" stroke="#fff" stroke-width="${4 * (1 - f) + 1}" stroke-linecap="round" opacity="${1 - f}"/></svg>`;
    h += img(FX + 'thunder-ball.webp', x1, y1, 70 + 40 * f, `opacity:${1 - f * 0.6}`);
    if (g >= 1) { h += img(FX + 'holy-glow.webp', ex, ey, 140 + 160 * f, `opacity:${1 - f}`); flash = 1 - f; shake = (1 - f) * 0.6; }
  } else if (P.kind === 'slash') {
    const g1 = out(u / 0.25), g2 = out((u - 0.2) / 0.25), f = out((u - 0.5) / 0.5);
    h += img(FX + 'slash-cyan.webp', ex - 20, ey, 220 * g1, `transform:rotate(-35deg);opacity:${1 - f}`);
    h += img(FX + 'slash-cyan.webp', ex + 20, ey, 220 * g2, `transform:rotate(35deg) scaleX(-1);opacity:${1 - f}`);
    const L = 120;
    h += `<svg style="position:absolute;inset:0;width:100%;height:100%"><line x1="${ex - L}" y1="${ey - L}" x2="${ex - L + 2 * L * g1}" y2="${ey - L + 2 * L * g1}" stroke="#a5f3fc" stroke-width="14" stroke-linecap="round" opacity="${(1 - f) * 0.7}"/><line x1="${ex - L}" y1="${ey - L}" x2="${ex - L + 2 * L * g1}" y2="${ey - L + 2 * L * g1}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${1 - f}"/>`
      + `<line x1="${ex + L}" y1="${ey - L}" x2="${ex + L - 2 * L * g2}" y2="${ey - L + 2 * L * g2}" stroke="#a5f3fc" stroke-width="14" stroke-linecap="round" opacity="${(1 - f) * 0.7}"/><line x1="${ex + L}" y1="${ey - L}" x2="${ex + L - 2 * L * g2}" y2="${ey - L + 2 * L * g2}" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity="${1 - f}"/></svg>`;
    if (u > 0.45) { h += img(FX + 'sparkle-cyan.webp', ex, ey, 120 + 140 * f, `opacity:${1 - f}`); h += img(FX + 'spark-rise.webp', ex, ey - 30 * f, 180, `opacity:${1 - f}`); shake = (1 - f) * 0.8; flash = (1 - f) * 0.7; }
  } else if (P.kind === 'dash') {
    const g = out(u / 0.45), back = out((u - 0.55) / 0.45);
    const t = g * (1 - back), mx = px + (ex - px) * t, my = py + (ey + 40 - py) * t, sc = 0.6 + 0.9 * t;
    h += `<img src="${P.monImg}" style="position:absolute;left:${mx - 60}px;top:${my - 60}px;width:120px;height:120px;object-fit:contain;transform:scale(${sc}) rotate(${-8 * t}deg);opacity:${u < 0.95 ? 1 : 0}">`;
    if (g >= 1 && back < 0.6) { const f = out((u - 0.45) / 0.4); h += img(FX + 'toon-star.webp', ex, ey, 120 + 120 * f, `opacity:${1 - f}`); shake = 1 - f; flash = (1 - f) * 0.5; }
  } else if (P.kind === 'fire') {
    for (let k = 0; k < 3; k++) {
      const g = out((u - k * 0.12) / 0.45), tx = slotX(k), fx0 = ex + (k - 1) * 40;
      const x = fx0 + (tx - fx0) * g, yy = ey + (py - ey) * g;
      if (g > 0 && g < 1) { h += `<div style="position:absolute;left:${x - 26}px;top:${yy - 26}px;width:52px;height:52px;border-radius:999px;background:radial-gradient(circle,#fff7cc 0,#fdba74 35%,#f97316 60%,rgba(249,115,22,0) 72%)"></div>`; h += img(FX + 'flame-swirl.webp', x, yy, 90, ''); }
      if (g >= 1) { const f = out((u - k * 0.12 - 0.45) / 0.3); h += `<div style="position:absolute;left:${tx - 32}px;top:${py - 32}px;width:64px;height:64px;border-radius:999px;border:4px solid #93c5fd;opacity:${1 - f};transform:scale(${0.8 + f * 0.6})"></div>`; }
    }
  } else if (P.kind === 'wheel') {
    const g = out(u / 0.6), f = out((u - 0.6) / 0.4);
    const x = ex, yy = ey + (py - ey) * g;
    const R = 60 + 70 * g;
    h += `<div style="position:absolute;left:${x - R}px;top:${yy - R}px;width:${2 * R}px;height:${2 * R}px;border-radius:999px;border:10px solid #fb923c;box-shadow:0 0 24px 8px rgba(249,115,22,.7),inset 0 0 24px 8px rgba(253,186,116,.6);opacity:${1 - f};transform:rotate(${u * 900}deg)"></div>`;
    h += img(FX + 'flame-swirl.webp', x, yy, 2 * R + 40, `transform:rotate(${u * 900}deg);opacity:${1 - f}`);
    if (g >= 1) { for (let k = 0; k < 3; k++) h += `<div style="position:absolute;left:${slotX(k) - 32}px;top:${py - 32}px;width:64px;height:64px;border-radius:999px;border:4px solid #93c5fd;opacity:${1 - f};transform:scale(${0.8 + f * 0.6})"></div>`; shake = (1 - f) * 0.7; }
  }
  el.innerHTML = h + (flash > 0 ? `<div style="position:absolute;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;background:radial-gradient(circle,rgba(255,255,255,${0.55 * flash}),transparent 65%)"></div>` : '');
  art.style.transform = `translateX(-50%) translate(${Math.sin(u * 60) * 10 * shake}px,${Math.cos(u * 50) * 6 * shake}px)`;
  if (P.u >= 1) { el.innerHTML = ''; art.style.transform = 'translateX(-50%)'; }
};

// 自動の叩き手(区間の頭から len 秒・rhythm-chart-sample-video.js と同じ叩き方)
const HANDS = ([from, songId, diff]) => {
  const f = window.__mhFrozen; f.base = f.t; f.p0 = performance.now(); f.song = from;
  const songNow = () => f.song * 1000 + (performance.now() - f.p0);
  window.__tqNow = songNow;
  const chart = RHYTHM_SONGS.find((x) => x.songId === songId).difficulties[diff];
  const notes = [...chart.notes].sort((a, b) => a.timeMs - b.timeMs);
  const area = document.querySelector('[data-rhythm-play-area]');
  const r = area.getBoundingClientRect(); const line = area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect();
  const y = line.top + line.height / 2, yr = (y - r.top) / r.height;
  let i = notes.findIndex((n) => n.timeMs >= songNow() - 5); if (i < 0) i = notes.length; let id = 900; const active = new Map();
  const touch = (tid, x, yy) => new Touch({ identifier: tid, target: area, clientX: x, clientY: yy, radiusX: 10, radiusY: 10, force: 0.5 });
  const send = (kind, t) => { if (kind === 'touchend') active.delete(t.identifier); else active.set(t.identifier, t); area.dispatchEvent(new TouchEvent(kind, { bubbles: true, cancelable: true, touches: [...active.values()], targetTouches: [...active.values()], changedTouches: [t] })); };
  const swipe = (tid, x, dx, dy, after, y0 = y) => { setTimeout(() => send('touchmove', touch(tid, x + dx * 25, y0 + dy * 25)), after + 12); setTimeout(() => send('touchmove', touch(tid, x + dx * 70, y0 + dy * 70)), after + 24); setTimeout(() => send('touchend', touch(tid, x + dx * 70, y0 + dy * 70)), after + 40); };
  const slides = new Map();
  const skyRatio = typeof rhythmSkyLineRatio === 'function' ? rhythmSkyLineRatio() : yr, ySky = r.top + r.height * skyRatio;
  const skyAt = (n, t) => { const pts = Array.isArray(n.slidePoints) ? n.slidePoints : null; if (!pts || !pts.length) return Number(n.skyHeight) || 0;
    if (t <= pts[0].timeMs) return Number(pts[0].sky) || 0; for (let k = 1; k < pts.length; k++) if (t <= pts[k].timeMs) { const a = pts[k - 1], b = pts[k], u = (t - a.timeMs) / Math.max(1, b.timeMs - a.timeMs); return (Number(a.sky) || 0) + ((Number(b.sky) || 0) - (Number(a.sky) || 0)) * u; }
    return Number(pts[pts.length - 1].sky) || 0; };
  const rowOf = (n, t) => (skyAt(n, t) >= 0.5 ? { ry: skyRatio, py: ySky } : { ry: yr, py: y });
  const slideX = (n, t) => { const lane = rhythmSlideExpectedLane(n, t), w = rhythmSlideWidthAt(n, t) / 2, c = lane + 0.5, ry = rowOf(n, t).ry; return r.left + r.width * (rhythmProjectBoundary(c - w / 2, ry) + rhythmProjectBoundary(c + w / 2, ry)) / 2; };
  const step = () => {
    const now = songNow();
    for (const [tid, n] of slides) { if (now >= n.endTimeMs) { send('touchend', touch(tid, slideX(n, n.endTimeMs), rowOf(n, n.endTimeMs).py)); slides.delete(tid); } else send('touchmove', touch(tid, slideX(n, now), rowOf(n, now).py)); }
    while (i < notes.length && notes[i].timeMs <= now) {
      const n = notes[i++];
      if (n.type === 'SLIDE') { const tid = id++; send('touchstart', touch(tid, slideX(n, n.timeMs), rowOf(n, n.timeMs).py)); slides.set(tid, n); continue; }
      if (!['TAP', 'HOLD', 'FLICK'].includes(n.type)) continue;
      const sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2, row = rowOf(n, n.timeMs);
      const x = r.left + r.width * (rhythmProjectBoundary(sub / 2, row.ry) + rhythmProjectBoundary((sub + w) / 2, row.ry)) / 2; const tid = id++, yy = row.py;
      send('touchstart', touch(tid, x, yy));
      if (n.type === 'FLICK') { const dir = typeof rhythmFlickDir === 'function' ? rhythmFlickDir(n) : ''; swipe(tid, x, dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dir ? 0 : -1, 0, yy); continue; }
      if (n.type === 'HOLD') { const dur = Math.max(40, n.endTimeMs - n.timeMs); if (n.endFlick) swipe(tid, x, 0, -1, dur - 30, yy); else setTimeout(() => send('touchend', touch(tid, x, yy)), dur); continue; }
      setTimeout(() => send('touchend', touch(tid, x, yy)), 45);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

(async () => {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const f = path.join(ROOT, url);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const clips = []; let clipNo = 0, audioFile = '';
  const state = { foeHp: FOE.hp, partyHp: PARTY.map((m) => m.hp), turn: 1, phase: '', rate: 0, text: '', actor: -1 };
  const still = async (page, sec, name = '') => {
    const png = path.join(TMP, `s${clipNo}.png`), mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`);
    await page.evaluate(HUD, { foe: FOE, party: PARTY, state }); await page.waitForTimeout(250); await page.screenshot({ path: png });
    if (name) ff(['-i', png, '-quality', '82', path.join(OUT, `${NAME}-${name}-${W}x${H}.webp`)]);
    ff(['-loop', '1', '-framerate', String(FPS), '-t', String(sec), '-i', png, '-f', 'lavfi', '-t', String(sec), '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]);
    clips.push(mp4);
  };
  let missTotal = 0;
  for (const [k, T] of TURNS.entries()) {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(INIT, SONG);
    // 重なる窓(助手のお話・お祝い・受け取り)を閉じる。演奏の場所の中のボタンは押さない
    const closeOverlays = async () => {
      for (let i = 0; i < 30; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-play-area],[data-rhythm-pause-menu]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
          if (b) { b.click(); return true; }
          const dialog = document.querySelector('[role="dialog"]');
          if (dialog && !mine(dialog)) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
          return false;
        });
        if (!closed) break;
        await page.waitForTimeout(400);
      }
    };
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 6; i++) { if (!(await clickText('受け取る|閉じる|OK|スキップ'))) break; await page.waitForTimeout(250); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start]', { timeout: 30000 }).catch(() => {});
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]')?.click());
    for (let i = 0; i < 5; i++) { if (!(await clickText('^確認$|受け取る|閉じる|OK'))) break; await page.waitForTimeout(300); }
    const display = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, SONG);
    await page.evaluate((t) => { const el = [...document.querySelectorAll('[data-rhythm-song-list] button, [data-rhythm-song-list] [role=button]')].find((x) => (x.innerText || '').split('\n').some((l) => l.trim() === t)); if (el) { el.scrollIntoView(); el.click(); } }, display);
    await page.waitForTimeout(800);
    await clickText('^\\d+ ' + DIFF); await page.waitForTimeout(300);
    if (!audioFile) {
      const trackSrc = await page.evaluate((id) => { const song = RHYTHM_SONGS.find((x) => x.songId === id); const t = song && typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[song.bgmTrackId] : null; return t && t.src ? String(t.src) : ''; }, SONG);
      audioFile = trackSrc && fs.existsSync(path.join(ROOT, 'monster-hero', trackSrc)) ? path.join(ROOT, 'monster-hero', trackSrc) : path.join(ROOT, 'monster-hero/audio', `bgm-${SONG.replace(/_/g, '-')}.mp3`);
    }
    await page.evaluate(() => { window.__mhSong = null; document.querySelector('[data-rhythm-demo-start]').click(); });
    await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    await page.waitForFunction(() => !!window.__mhSong, null, { timeout: 30000 });
    await page.waitForFunction((sec) => { const s = window.__mhSong; return s && (s.ctx.currentTime - s.t) >= Math.min(sec, 2) - 0.6; }, T.from, { timeout: 60000, polling: 50 });
    // 区間の 1.2 秒前で止め、ノーツが流れて来る所から始める
    const lead = 1.2, from = T.from - lead;
    await page.evaluate((sec) => window.__mhFreezeSong(sec), from);
    await page.waitForTimeout(800);
    await closeOverlays();
    await page.waitForTimeout(300);
    // 番の始まり(止め絵)
    if (k === 0) { state.phase = ''; state.actor = -1; state.text = '技を選ぶと、その技の短い譜面が出る'; await still(page, 1.5, 'intro'); }
    if (T.who === 'ally') { state.phase = 'menu'; state.actor = T.slot; state.text = ''; state.menu = T.menu; await still(page, k === 0 ? 2.4 : 1.6, k === 0 ? 'menu' : ''); }
    else { state.phase = ''; state.actor = -1; state.red = true; state.text = `${FOE.name}の「${T.tech}」! 叩いて防ぐ`; await still(page, 1.2, k === 1 ? 'foe-warn' : ''); }
    // 演奏(区間)
    state.phase = T.who === 'ally' ? 'play' : 'foe'; state.rate = 0; state.red = T.who !== 'ally';
    state.text = T.who === 'ally' ? `${PARTY[T.slot].name}「${T.tech}」 叩いた成績でダメージ` : `${FOE.name}「${T.tech}」 叩いた成績で防ぐ`;
    await page.evaluate(HANDS, [from, SONG, DIFF]);
    const cdp = await page.context().newCDPSession(page);
    const advance = (ms) => new Promise((res) => { cdp.once('Emulation.virtualTimeBudgetExpired', res); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); });
    const ACT_SEC = 1.0, len = T.len + lead + ACT_SEC, frames = Math.round(len * FPS), actFrom = Math.round((T.len + lead) * FPS), dir = path.join(TMP, `p${k}`); fs.mkdirSync(dir, { recursive: true });
    const rateNow = () => page.evaluate(([a, b]) => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; const ns = h && h.rhythmNotes ? h.rhythmNotes() : []; const W8 = { MARVELOUS: 1, EXCELLENT: 0.95, GREAT: 0.7, GOOD: 0.4, BAD: 0, MISS: 0 };
      const got = rs.map((x) => ({ j: x.judgment, n: ns.find((m) => m.index === x.index) || {} })).filter((o) => o.j && Number(o.n.timeMs) >= a && Number(o.n.timeMs) < b);
      return { n: got.length, rate: got.length ? Math.round((got.reduce((s, o) => s + (W8[o.j] || 0), 0) / got.length) * 100) : 0, miss: got.filter((o) => o.j === 'MISS').length }; }, [T.from * 1000, (T.from + T.len) * 1000]);
    for (let q = 0; q < frames; q++) {
      await advance(1000 / FPS);
      if (q < actFrom && q % 4 === 0) { const rr = await rateNow(); state.rate = rr.rate; await page.evaluate(HUD, { foe: FOE, party: PARTY, state }); }
      // 叩き終えたら技の攻撃の動き(約1秒)。字幕は技の名前だけ
      if (q === actFrom) { state.text = T.who === 'ally' ? `${PARTY[T.slot].name}の「${T.tech}」!` : `${FOE.name}の「${T.tech}」!`; await page.evaluate(HUD, { foe: FOE, party: PARTY, state }); }
      if (q >= actFrom) await page.evaluate(ACT, { kind: T.act, u: (q - actFrom + 1) / (frames - actFrom), slot: T.who === 'ally' ? T.slot : null, monImg: T.who === 'ally' ? `images/monsters/${PARTY[T.slot].id.toLowerCase()}.png` : '' });
      if (q >= actFrom && q === actFrom + Math.round(0.45 * FPS)) ff(['-i', path.join(dir, `${String(q - 1).padStart(5, '0')}.png`), '-quality', '82', path.join(OUT, `${NAME}-act-${T.act}-${W}x${H}.webp`)]);
      await page.screenshot({ path: path.join(dir, `${String(q).padStart(5, '0')}.png`) });
      if (k === 0 && q === Math.round(4 * FPS)) ff(['-i', path.join(dir, `${String(q).padStart(5, '0')}.png`), '-quality', '82', path.join(OUT, `${NAME}-ally-play-${W}x${H}.webp`)]);
      if (k === 1 && q === Math.round(4 * FPS)) ff(['-i', path.join(dir, `${String(q).padStart(5, '0')}.png`), '-quality', '82', path.join(OUT, `${NAME}-foe-play-${W}x${H}.webp`)]);
    }
    const rr = await rateNow(); missTotal += rr.miss;
    console.log(`  ${T.who === 'ally' ? '味方' : '敵'}「${T.tech}」 ${T.from}〜${T.from + T.len}秒 ノーツ ${rr.n} 成績 ${rr.rate}% MISS ${rr.miss}`);
    const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`);
    ff(['-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-ss', String(from), '-t', String(len), '-i', audioFile, '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]);
    clips.push(mp4);
    // 結果(止め絵)
    state.phase = 'result'; state.text = '';
    if (T.who === 'ally') {
      const mul = Math.round((0.5 + rr.rate / 100) * 10) / 10, dmg = Math.round(T.power * 30 * mul);
      state.foeHp = Math.max(0, state.foeHp - dmg); state.red = false;
      state.sub = `「${T.tech}」 威力 ${T.power} × 成績 ${rr.rate}% → ×${mul}`; state.big = `${dmg.toLocaleString()} ダメージ`; state.note = T.finish && state.foeHp <= 0 ? `${FOE.name} 撃破!` : '';
      if (T.finish) { state.foeHp = 0; state.note = `${FOE.name} 撃破!`; }
    } else {
      const block = rr.rate, hurt = Math.round(T.hit * (1 - block / 100));
      state.partyHp = state.partyHp.map((v) => Math.max(0, v - hurt)); state.red = true;
      state.sub = `「${T.tech}」 威力 ${T.hit} を ${block}% 防いだ`; state.big = `受けた傷 ${hurt}`; state.note = '次は味方の番';
    }
    await still(page, T.finish ? 2.6 : 1.4, k === 0 ? 'ally-result' : k === 1 ? 'foe-result' : T.finish ? 'finish' : '');
    state.turn += T.who === 'foe' ? 1 : 0;
    await page.close();
  }
  const list = path.join(TMP, 'list.txt'); fs.writeFileSync(list, clips.map((f) => `file '${f}'`).join('\n'));
  const video = path.join(OUT, `${NAME}.mp4`);
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', video]);
  const dur = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', video]).toString().trim();
  console.log(`動画 ${video}(${Math.round(Number(dur))}秒・MISS ${missTotal})`);
  await browser.close(); server.close();
})().catch((e) => { console.error(String((e && e.stack) || e)); process.exit(1); });

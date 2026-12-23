#!/usr/bin/env node
// モンヒロビートの新しいモード(完全ハクスラ型・r1211-019・020)の「見本の音つき動画」を撮る(2026-12-11・案を見せるためだけの試作)。
//   node tools/mode/beat-hackslash-sample-video.js --out <フォルダ> [--name hackslash-sample] [--song mu_itsuwari_no_gaika] [--diff HARD]
//        [--from 30] [--len 45] [--fps 20] [--w 390 --h 844] [--stills 3,14,24,33,43] [--probe]
// 【やること】
//   ・ゲームの演奏画面(ふつうの曲選びから)で曲を始め、曲の時計を仮想の時間で進めてコマを撮り、ノーツの時刻ちょうどに自動で叩く
//     (rhythm-chart-sample-video.js と同じ叩き方・MISS の出ない撮り方)。音は曲の音源の同じ区間
//   ・その上に「試作の見た目」(ボス・4体のパーティ・叩いた子の攻撃・コンボ倍率・必殺・守るノーツ・撃破)をページに重ねて撮る。
//     ゲーム本体(src/parts)も譜面も保存データの形も変えない。重ねる絵は撮るブラウザの中だけ
//   ・字幕は上の帯に重ねる。--stills の秒(区間の頭からの秒)のコマを止め絵(webp)にも出す
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), NAME = argOf('--name', 'hackslash-sample');
const SONG = argOf('--song', 'mu_itsuwari_no_gaika'), DIFF = argOf('--diff', 'HARD');
const FROM = Number(argOf('--from', 30)), LEN = Number(argOf('--len', 45));
const FPS = Number(argOf('--fps', 20)), W = Number(argOf('--w', 390)), H = Number(argOf('--h', 844)), PORT = Number(argOf('--port', 9413));
const STILLS = String(argOf('--stills', '')).split(',').filter(Boolean).map(Number);
const PROBE = args.includes('--probe');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-hackslash-video-'));
fs.mkdirSync(OUT, { recursive: true });

// 区間の頭からの秒で決めた見せ場(字幕・必殺・守るノーツ・本気・撃破)。長さに合わせて割合で置く
const plan = (len) => {
  const at = (r) => Math.round(len * r * 10) / 10;
  return {
    captions: [
      { a: 0, b: at(0.16), t: '左・中・右に1体ずつ。叩いた所の子が攻撃' },
      { a: at(0.16), b: at(0.3), t: 'つなぐほど倍率アップ(MISS で戻る)' },
      { a: at(0.3), b: at(0.42), t: '必殺ノーツでゲージを放つ' },
      { a: at(0.47), b: at(0.66), t: 'ボスの攻撃は「守るノーツ」で防ぐ' },
      { a: at(0.68), b: at(0.88), t: '曲の盛り上がりでボスが本気に' },
      { a: at(0.9), b: len, t: '倒すと装備が落ちる' },
    ],
    skillAt: at(0.33), // モッチーの必殺(ゲージを満タンにして放つ)
    warnAt: at(0.45), guardA: at(0.48), guardB: at(0.62), // ボスの攻撃の予告と、守るノーツの時間
    rageAt: at(0.7),
    killAt: at(0.9),
  };
};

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

// 撮るブラウザの中に置く「試作の見た目」と自動の叩き手。ゲームの関数(rhythmProjectBoundary など)は読むだけ
const PAGE_MAIN = ([from, len, songId, diff, P]) => {
  const f = window.__mhFrozen; f.base = f.t; f.p0 = performance.now(); f.song = from;
  const songNow = () => f.song * 1000 + (performance.now() - f.p0);
  const rel = () => songNow() / 1000 - from; // 区間の頭からの秒
  const chart = RHYTHM_SONGS.find((x) => x.songId === songId).difficulties[diff];
  const notes = [...chart.notes].sort((a, b) => a.timeMs - b.timeMs);
  const area = document.querySelector('[data-rhythm-play-area]');
  const r = area.getBoundingClientRect(); const line = area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect();
  const y = line.top + line.height / 2, yr = (y - r.top) / r.height;
  // 6レーンを左・中・右の3つに分け、1体が2レーンを受け持つ
  const LANES = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
  const laneOf = (n) => { const c = (Number.isFinite(n.subLane) ? n.subLane + (Number(n.subLaneWidth) || 2) / 2 : n.lane * 2 + 1) / 2; return Math.max(0, Math.min(2, Math.floor(c / (LANES / 3)))); };
  const laneX = (i) => r.left + r.width * (rhythmProjectBoundary(i * LANES / 3, yr) + rhythmProjectBoundary((i + 1) * LANES / 3, yr)) / 2;

  // ---- 試作の見た目 ----
  const PARTY = [
    { id: 'Mocchi', color: '#f87171', el: '火', atk: 14, skill: 'モッチ砲' },
    { id: 'Tiger', color: '#60a5fa', el: '水', atk: 16 },
    { id: 'Pixie', color: '#4ade80', el: '風', atk: 12 },
  ].map((m) => ({ ...m, mon: ALL_PLAYER_MONSTERS[m.id] }));
  const bossTop = 84, H0 = window.innerHeight;
  const root = document.createElement('div'); root.id = '__hsHud';
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;font-family:sans-serif';
  document.body.appendChild(root);
  const css = document.createElement('style');
  css.textContent = `
  #__hsHud .bossbar{position:absolute;left:10px;top:${bossTop}px;width:150px;padding:6px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.22);background:rgba(10,8,24,.8)}
  #__hsHud .bname{color:#fff;font:900 13px/1.3 sans-serif;white-space:nowrap}
  #__hsHud .blv{color:#fca5a5;font:700 10px/1 sans-serif;margin-left:4px}
  #__hsHud .bhp{margin-top:4px;height:8px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
  #__hsHud .bhp i{display:block;height:100%;background:#ef4444}
  #__hsHud .bnum{color:#fde2e2;font:700 10px/1.4 sans-serif;font-variant-numeric:tabular-nums}
  #__hsHud .bnext{color:#cbd5e1;font:700 10px/1.4 sans-serif;display:flex;gap:3px;align-items:center}
  #__hsHud .bnext b{display:inline-block;width:8px;height:8px;border-radius:999px;background:#3b3566;border:1px solid #6b6399}
  #__hsHud .bnext b.on{background:#f87171;border-color:#fecaca}
  #__hsHud .capband{position:absolute;left:12px;right:12px;top:${Math.round(y + 116)}px;height:30px;border-radius:12px;background:rgba(0,0,0,.78);border:1px solid rgba(255,255,255,.3);color:#fff;font:900 13px/28px sans-serif;text-align:center;white-space:nowrap;overflow:hidden}
  #__hsHud .capband.red{background:#7f1d1d;border-color:#fca5a5}
  #__hsHud .party{position:absolute;left:0;right:0;top:${Math.round(y + 14)}px;height:80px}
  #__hsHud .pm{position:absolute;width:96px;margin-left:-48px;text-align:center}
  #__hsHud .pm .face{width:44px;height:44px;margin:0 auto;border-radius:12px;border:2px solid;background:#1e1a36;overflow:hidden}
  #__hsHud .pm .face img{width:100%;height:100%;object-fit:cover}
  #__hsHud .pm .g{height:6px;margin:4px 24px 0;border-radius:999px;background:#2a2340;overflow:hidden}
  #__hsHud .pm .g i{display:block;height:100%}
  #__hsHud .pm .lv{color:#e2e8f0;font:700 10px/1.4 sans-serif}
  #__hsHud .php{position:absolute;left:16px;right:104px;top:${Math.round(y + 96)}px;height:10px;border-radius:999px;background:#2a2340;border:1px solid #4b4370;overflow:hidden}
  #__hsHud .php i{display:block;height:100%;background:#34d399}
  #__hsHud .mult{position:absolute;right:16px;top:${Math.round(y + 90)}px;color:#fde047;font:900 20px/1 sans-serif;font-variant-numeric:tabular-nums}
  #__hsHud .mult small{font:700 11px/1 sans-serif;color:#e2e8f0;margin-right:4px}
  #__hsHud .shot{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:999px}
  #__hsHud .dmg{position:absolute;color:#fff;font:900 16px/1 sans-serif;-webkit-text-stroke:3px #1a1030;paint-order:stroke;font-variant-numeric:tabular-nums}
  #__hsHud .guardRing{position:absolute;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:999px;border:3px solid #93c5fd}
  #__hsHud .warn{display:none;position:absolute;left:12px;right:12px;height:34px;border-radius:12px;background:#7f1d1d;border:2px solid #fca5a5;color:#fff;font:900 16px/30px sans-serif;text-align:center}
  #__hsHud .cut{position:absolute;left:12px;right:12px;height:${Math.round(H0 - y - 12)}px;border-radius:16px;border:2px solid #fde047;background:#3b0d0d;overflow:hidden}
  #__hsHud .cut img{position:absolute;left:8px;bottom:-6px;height:118px}
  #__hsHud .cut .nm{position:absolute;right:16px;top:24px;color:#fff;font:900 24px/1.2 sans-serif;-webkit-text-stroke:4px #7c2d12;paint-order:stroke}
  #__hsHud .cut .sub{position:absolute;right:16px;top:62px;color:#fde047;font:900 16px/1.2 sans-serif}
  #__hsHud .kill{position:absolute;left:12px;right:12px;height:${Math.round(H0 - y - 12)}px;border-radius:16px;border:2px solid #fde047;background:#0a0818;display:flex;align-items:center;gap:12px;padding:0 16px}
  #__hsHud .kill .st{color:#fde047;font:900 24px/1 sans-serif;-webkit-text-stroke:4px #7c2d12;paint-order:stroke;transform:rotate(-6deg)}
  #__hsHud .kill .drop{flex:1;border-radius:12px;border:2px solid #c084fc;background:#1e1a36;padding:8px 12px;color:#fff}
  #__hsHud .kill .drop b{display:block;font:900 13px/1.4 sans-serif;color:#e9d5ff}
  #__hsHud .kill .drop span{display:block;font:700 11px/1.4 sans-serif;color:#cbd5e1}
  #__hsHud .laneTint{position:absolute;bottom:0;width:4px;margin-left:-2px;border-radius:2px}
  `;
  document.head.appendChild(css);
  // 演奏のライフは、このモードではパーティの体力に置きかわる(撮るときは隠す)
  const hide = document.createElement('style'); hide.textContent = '[data-rhythm-life],[data-rhythm-life-down-slam],[data-rhythm-down-vignette]{visibility:hidden!important}'; document.head.appendChild(hide);

  root.insertAdjacentHTML('beforeend', `
    <div class="bossbar"><div class="bname">偽りの王 ムー<span class="blv" id="hsBlv">B10 ボス</span></div>
      <div class="bhp"><i id="hsBhp" style="width:100%"></i></div>
      <div class="bnum" id="hsBnum"></div>
      <div class="bnext" id="hsBnext"></div>
    </div>
    <div class="party" id="hsParty"></div>
    <div class="php"><i id="hsPhp" style="width:100%"></i></div>
    <div class="mult" id="hsMult"><small>倍率</small>×1.0</div>
    <div class="capband" id="hsCap"></div>`);
  // ボスの絵はレーンの奥(ノーツの下)に置く。演奏の場の一番下の層に差し込む
  const bossImg = document.createElement('img'); bossImg.src = 'images/enemies/moo.png'; bossImg.alt = '';
  bossImg.style.cssText = `position:absolute;left:50%;top:${Math.round(r.height * 0.02)}px;width:${Math.round(r.width * 0.86)}px;margin-left:-${Math.round(r.width * 0.43)}px;opacity:.62;z-index:0;pointer-events:none;transform-origin:50% 60%`;
  area.insertBefore(bossImg, area.firstChild);
  const $ = (id) => document.getElementById(id);
  const party = $('hsParty');
  PARTY.forEach((m, i) => {
    const d = document.createElement('div'); d.className = 'pm'; d.style.left = `${laneX(i)}px`;
    d.innerHTML = `<div class="face" style="border-color:${m.color}"><img src="${m.mon.faceIconUrl || m.mon.iconUrl}" alt=""></div><div class="g"><i style="width:0;background:${m.color}"></i></div><div class="lv">${m.mon.name} Lv.${[7, 5, 6][i]}</div>`;
    party.appendChild(d); m.node = d; m.gauge = d.querySelector('.g i'); m.g = 0;
  });

  // ボスの体力: 撃破の時刻までの攻撃の合計にそろえる(守るノーツは攻撃にならない)
  const inGuard = (t) => t >= P.guardA && t < P.guardB;
  const multOf = (c) => 1 + Math.min(c, 60) / 40; // 0コンボ ×1.0 → 60コンボで ×2.5
  let est = 0, c0 = 0;
  for (const n of notes) { const t = n.timeMs / 1000 - from; if (t < 0) continue; if (t >= P.killAt) break; c0++; if (!inGuard(t)) est += PARTY[laneOf(n)].atk * multOf(c0) * (t >= P.rageAt ? 0.8 : 1); }
  const SKILL_DMG = Math.round(est * 0.18);
  const BOSS_MAX = Math.round(est + SKILL_DMG);
  let bossHp = BOSS_MAX, combo = 0, partyHp = 1, guarded = 0;
  const fx = []; // 動く物(撃った玉・数字・輪)
  const bossCenter = () => { const b = bossImg.getBoundingClientRect(); return { x: b.left + b.width * 0.5, y: b.top + b.height * 0.42 }; };
  const addFx = (o) => { fx.push(o); root.appendChild(o.el); };
  let shake = 0;
  const damage = (v, x, yy, big) => {
    bossHp = Math.max(0, bossHp - v); shake = big ? 1 : Math.max(shake, 0.35);
    const el = document.createElement('div'); el.className = 'dmg'; el.textContent = Math.round(v).toLocaleString();
    if (big) { el.style.fontSize = '24px'; el.style.color = '#fde047'; }
    addFx({ el, t0: rel(), dur: 0.6, upd: (u) => { el.style.left = `${x - 12 + (big ? -20 : 0)}px`; el.style.top = `${yy - 30 * u}px`; el.style.opacity = String(1 - u * u); } });
  };
  const hit = (n) => {
    const t = n.timeMs / 1000 - from, i = laneOf(n), m = PARTY[i];
    combo++;
    if (inGuard(t)) {
      guarded++;
      const el = document.createElement('div'); el.className = 'guardRing';
      const x = laneX(i);
      addFx({ el, t0: rel(), dur: 0.35, upd: (u) => { el.style.left = `${x}px`; el.style.top = `${y}px`; el.style.transform = `scale(${0.7 + u * 0.6})`; el.style.opacity = String(1 - u); } });
      return;
    }
    const v = m.atk * multOf(combo) * (t >= P.rageAt ? 0.8 : 1);
    m.g = Math.min(1, m.g + (i === 0 ? 0.03 : 0.02));
    const el = document.createElement('div'); el.className = 'shot'; el.style.background = m.color;
    const x0 = laneX(i), y0 = y + 14 + 22;
    addFx({ el, t0: rel(), dur: 0.28, upd: (u) => { const b = bossCenter(); el.style.left = `${x0 + (b.x - x0) * u}px`; el.style.top = `${y0 + (b.y - y0) * u - Math.sin(u * Math.PI) * 30}px`; el.style.opacity = u > 0.95 ? '0' : '1'; },
      done: () => { const b = bossCenter(); const side = i === 0 ? -1 : i === 2 ? 1 : (Math.random() < 0.5 ? -1 : 1); damage(v, b.x + side * (70 + Math.random() * 20), b.y + 90 + (Math.random() - 0.5) * 40); } });
  };
  let skillDone = false, warned = false, killed = false, cut = null, warn = null, rage = false;
  const tick = () => {
    const t = rel();
    // 字幕
    const cap = P.captions.find((c) => t >= c.a && t < c.b); const capEl = $('hsCap');
    const guardNow = t >= P.warnAt && t < P.guardB + 1.2;
    capEl.className = 'capband' + (guardNow ? ' red' : '');
    capEl.textContent = guardNow ? (t < P.guardB ? 'ボスの攻撃! 守るノーツで防ぐ' : `防いだ ×${guarded}`) : cap ? cap.t : '';
    capEl.style.display = capEl.textContent && !killed ? 'block' : 'none';
    // 必殺: 撃つ少し前にゲージを満タンへ寄せ、時刻で放つ
    if (!skillDone && t >= P.skillAt - 1.5) PARTY[0].g = Math.max(PARTY[0].g, Math.min(1, (t - (P.skillAt - 1.5)) / 1.5));
    if (!skillDone && t >= P.skillAt) {
      skillDone = true; PARTY[0].g = 0;
      cut = document.createElement('div'); cut.className = 'cut'; cut.style.top = `${Math.round(y + 10)}px`;
      cut.innerHTML = `<img src="${PARTY[0].mon.imgUrl}" alt=""><div class="nm">${PARTY[0].skill}</div><div class="sub">必殺ノーツ!</div>`;
      root.appendChild(cut);
      setTimeout(() => {}, 0);
      addFx({ el: document.createElement('i'), t0: t, dur: 1.3, upd: (u) => { cut.style.opacity = u > 0.85 ? String((1 - u) / 0.15) : '1'; cut.querySelector('img').style.transform = `translateX(${Math.min(0, -60 + u * 300)}px)`; }, done: () => { cut.remove(); const b = bossCenter(); damage(SKILL_DMG, b.x, b.y, true); } });
    }
    // ボスの攻撃の予告(○が灯っていく)と守るノーツ
    const pips = 4, lit = t < P.warnAt ? Math.min(pips - 1, Math.floor(((t % 12) / 12) * pips)) : pips;
    $('hsBnext').innerHTML = `次の攻撃 ${Array.from({ length: pips }, (_, k) => `<b class="${k < lit ? 'on' : ''}"></b>`).join('')}`;
    if (!warned && t >= P.warnAt) {
      warned = true;
      // 守る時間は、レーンの端を青い線で縁取る(ノーツの上には何も重ねない)
      for (let k = 0; k <= LANES; k += LANES / 3) { const ln = document.createElement('div'); ln.className = 'laneTint hsGuardLine'; ln.style.left = `${r.left + r.width * rhythmProjectBoundary(k, yr)}px`; ln.style.top = `${y - 220}px`; ln.style.height = '220px'; ln.style.background = 'linear-gradient(#93c5fd00,#93c5fd)'; ln.style.bottom = 'auto'; root.appendChild(ln); }
    }
    document.querySelectorAll('.hsGuardLine').forEach((el) => { el.style.opacity = t >= P.warnAt && t < P.guardB ? '1' : '0'; });
    // 本気
    if (!rage && t >= P.rageAt) { rage = true; bossImg.style.filter = 'saturate(1.6) hue-rotate(-20deg)'; bossImg.style.opacity = '.75'; $('hsBlv').textContent = '本気'; }
    // 撃破と落とし物
    if (!killed && t >= P.killAt) {
      killed = true; bossHp = 0;
      const k = document.createElement('div'); k.className = 'kill'; k.style.top = `${Math.round(y + 10)}px`;
      k.innerHTML = '<div class="st">撃破!</div><div class="drop"><b>ムーの角笛(レア)</b><span>必殺ノーツが2つ早く来る</span><span>代わりに守るノーツが1つ増える</span></div>';
      root.appendChild(k);
    }
    // ボスのゆれ
    shake = Math.max(0, shake - 0.08);
    bossImg.style.transform = `translate(${(Math.random() - 0.5) * 10 * shake}px,${(Math.random() - 0.5) * 6 * shake}px)${rage ? ` scale(${1.06 + Math.sin(t * 6) * 0.02})` : ''}`;
    $('hsBhp').style.width = `${(bossHp / BOSS_MAX) * 100}%`;
    $('hsBnum').textContent = `${Math.round(bossHp).toLocaleString()} / ${BOSS_MAX.toLocaleString()}`;
    $('hsPhp').style.width = `${partyHp * 100}%`;
    $('hsMult').innerHTML = `<small>倍率</small>×${multOf(combo).toFixed(1)}`;
    PARTY.forEach((m) => { m.gauge.style.width = `${m.g * 100}%`; });
    for (let k = fx.length - 1; k >= 0; k--) { const o = fx[k], u = Math.min(1, (t - o.t0) / o.dur); o.upd(u); if (u >= 1) { o.el.remove(); fx.splice(k, 1); if (o.done) o.done(); } }
  };

  // ---- 自動の叩き手(rhythm-chart-sample-video.js と同じ) ----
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
      hit(n);
      if (n.type === 'SLIDE') { const tid = id++; send('touchstart', touch(tid, slideX(n, n.timeMs), rowOf(n, n.timeMs).py)); slides.set(tid, n); continue; }
      if (!['TAP', 'HOLD', 'FLICK'].includes(n.type)) continue;
      const sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2, row = rowOf(n, n.timeMs);
      const x = r.left + r.width * (rhythmProjectBoundary(sub / 2, row.ry) + rhythmProjectBoundary((sub + w) / 2, row.ry)) / 2; const tid = id++, yy = row.py;
      send('touchstart', touch(tid, x, yy));
      if (n.type === 'FLICK') { const dir = typeof rhythmFlickDir === 'function' ? rhythmFlickDir(n) : ''; swipe(tid, x, dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dir ? 0 : -1, 0, yy); continue; }
      if (n.type === 'HOLD') { const dur = Math.max(40, n.endTimeMs - n.timeMs); if (n.endFlick) swipe(tid, x, 0, -1, dur - 30, yy); else setTimeout(() => send('touchend', touch(tid, x, yy)), dur); continue; }
      setTimeout(() => send('touchend', touch(tid, x, yy)), 45);
    }
    tick();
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
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await page.route(/supabase\.co/, (r) => r.abort());
  await page.addInitScript(INIT, SONG);
  const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
  await passTitle(page, { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
  for (let i = 0; i < 6; i++) { if (!(await clickText('受け取る|閉じる|OK'))) break; await page.waitForTimeout(250); }
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
  await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start]', { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]')?.click());
  for (let i = 0; i < 5; i++) { if (!(await clickText('^確認$|受け取る|閉じる|OK'))) break; await page.waitForTimeout(300); }
  const display = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, SONG);
  await page.evaluate((t) => { const el = [...document.querySelectorAll('[data-rhythm-song-list] button, [data-rhythm-song-list] [role=button]')].find((x) => (x.innerText || '').split('\n').some((l) => l.trim() === t)); if (el) { el.scrollIntoView(); el.click(); } }, display);
  await page.waitForTimeout(800);
  await clickText('^\\d+ ' + DIFF); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__mhSong = null; document.querySelector('[data-rhythm-demo-start]').click(); });
  await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
  await page.waitForFunction(() => !!window.__mhSong, null, { timeout: 30000 });
  await page.waitForFunction((sec) => { const s = window.__mhSong; return s && (s.ctx.currentTime - s.t) >= Math.min(sec, 2) - 0.6; }, FROM, { timeout: 60000, polling: 50 });
  await page.evaluate((sec) => window.__mhFreezeSong(sec), FROM);
  await page.waitForTimeout(800);
  await page.evaluate(PAGE_MAIN, [FROM, LEN, SONG, DIFF, plan(LEN)]);
  const cdp = await page.context().newCDPSession(page);
  const advance = (ms) => new Promise((res) => { cdp.once('Emulation.virtualTimeBudgetExpired', res); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); });
  const frames = PROBE ? 1 : Math.round(LEN * FPS), dir = path.join(TMP, 'frames'); fs.mkdirSync(dir, { recursive: true });
  if (PROBE) { await advance(300); await page.screenshot({ path: path.join(OUT, `${NAME}-probe.png`) }); console.log('probe', path.join(OUT, `${NAME}-probe.png`)); await browser.close(); server.close(); return; }
  for (let k = 0; k < frames; k++) { await advance(1000 / FPS); await page.screenshot({ path: path.join(dir, `${String(k).padStart(5, '0')}.png`) }); if (k % 100 === 0) console.log(`  ${k}/${frames}`); }
  await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }).catch(() => {});
  const missList = await page.evaluate(([untilMs, LENMS]) => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; const ns = h && h.rhythmNotes ? h.rhythmNotes() : []; return rs.filter((x) => x.judgment === 'MISS').map((x) => ns.find((m) => m.index === x.index) || {}).filter((n) => Number(n.timeMs) <= untilMs && Number(n.timeMs) >= untilMs - LENMS).map((n) => `${n.type}@${n.timeMs}`); }, [(FROM + LEN) * 1000, LEN * 1000]).catch(() => null);
  console.log(`MISS: ${missList ? missList.length : '不明'} ${missList && missList.length ? missList.slice(0, 10).join(' / ') : ''}`);
  const trackSrc = await page.evaluate((id) => { const song = RHYTHM_SONGS.find((x) => x.songId === id); const t = song && typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[song.bgmTrackId] : null; return t && t.src ? String(t.src) : ''; }, SONG);
  const audioFile = trackSrc && fs.existsSync(path.join(ROOT, 'monster-hero', trackSrc)) ? path.join(ROOT, 'monster-hero', trackSrc) : path.join(ROOT, 'monster-hero/audio', `bgm-${SONG.replace(/_/g, '-')}.mp3`);
  const video = path.join(OUT, `${NAME}.mp4`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-ss', String(FROM), '-t', String(LEN), '-i', audioFile,
    '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-c:a', 'aac', '-b:a', '128k', '-shortest', video]);
  for (const s of STILLS) {
    const k = Math.min(frames - 1, Math.round(s * FPS));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, `${String(k).padStart(5, '0')}.png`), '-quality', '82', path.join(OUT, `${NAME}-${String(s).replace('.', '_')}s-${W}x${H}.webp`)]);
  }
  console.log('動画', video);
  await browser.close(); server.close();
})().catch((e) => { console.error(String((e && e.stack) || e)); process.exit(1); });

// WebKit の実物(iPhone の Safari と同じ仕組み)で、ゲームを開いて HOME まで進める部品(2026-12-24)
//
//   const { openGame } = require('./wk-game');
//   const g = await openGame({ base:'http://localhost:8131', w:390, h:844, top:47, bottom:34 });   // 縦・切り欠きと同じ余白
//   await g.ev((sel) => document.querySelector(sel).click(), '[data-home-fac="rhythm"]');           // ゲームの中で動かす・測る
//   await g.wait(() => !!document.querySelector('[data-rhythm-mode-select]'));                        // 出るまで待つ
//   await g.closeAll();                                                                               // お知らせ・お話の窓を閉じる
//   await g.shot('/tmp/a.png');                                                                       // 画面の大きさで写す
//   await g.close();
//
// 本番をそのまま見る: node prodrelay.js 8131            → base:'http://localhost:8131'
// 手元の組み立てを見る: node prodrelay.js 8132 <作業場所> → base:'http://localhost:8132'
// 時計をずらす(助手が寝ている夜中など): node prodrelay.js 8131 - -3 (3時間前にする)
//
// 決まり: 窓は447pxより細くできないので、iframe の中で開く。env(safe-area-inset-*) は付けられないので、body の上下の余白で同じ高さにする(左右の切り欠きは再現できない)。
//   サーバー(Supabase など)へは届かない。TAP TO START は element.click() では進まず、本物の押し方(/actions)で押す。
const wk = require('./wk.js'), { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const FLAGS = ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_quick_rhythm_intro_seen_v1'];
exports.openGame = async ({ base = 'http://localhost:8131', w = 390, h = 844, top = 0, bottom = 0, assistant = 'mua', seed = {} } = {}) => {
  const b = await wk.open(), out = { b, w, h, sleep: b.sleep };
  try {
    await b.goto(base + '/monster-hero/version.json');
    await b.ev((flags, assistant, seed) => { localStorage.clear(); const put = (k, v) => localStorage.setItem(k, typeof v === 'string' && k === 'raw' ? v : JSON.stringify(v)); put('mh_breeder_name', 'かくにん'); put('mh_breeder_icon', 'Mocchi'); flags.forEach((k) => put(k, true)); put('mh_assistant_selected_v1', assistant); Object.entries(seed).forEach(([k, v]) => put(k, v)); }, FLAGS, assistant, seed);
    await b.size(Math.max(w, 460) + 20, h + 20);
    await b.ev((w, h, u) => { document.documentElement.innerHTML = '<body style="margin:0;background:#888"><iframe id=f allow="autoplay; fullscreen" style="border:0;width:' + w + 'px;height:' + h + 'px" src="' + u + '"></iframe></body>'; }, w, h, base + '/monster-hero/index.html');
    await b.sleep(1500); const frame = await b.P('POST', '/element', { using: 'css selector', value: '#f' }), into = () => b.P('POST', '/frame', { id: frame }), outside = () => b.P('POST', '/frame', { id: null }); await into();
    out.ev = b.ev;
    out.wait = async (fn, ms = 30000, ...a) => { const t = Date.now(); for (;;) { let v = null; try { v = await b.ev(fn, ...a); } catch (_) { v = null; } if (v) return v; if (Date.now() - t > ms) throw new Error('待ちきれない: ' + String(fn).slice(0, 100)); await b.sleep(350); } };
    // 本物の押し方で、画面の中の点を押す。sel を渡すと、その物の真ん中
    out.tap = async (sel) => { const at = typeof sel === 'string' ? await b.ev((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel) : sel; if (!at) return false; await b.P('POST', '/actions', { actions: [{ type: 'pointer', id: 'm', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', duration: 0, x: Math.round(at[0]), y: Math.round(at[1]) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 70 }, { type: 'pointerUp', button: 0 }] }] }); return true; };
    // 字で押す(正規表現の文字)。押せたら true
    out.press = (re) => b.ev((q) => { const x = [...document.querySelectorAll('button,[role=button]')].filter((e) => e.getClientRects().length && !e.disabled).find((e) => new RegExp(q).test((e.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, re);
    out.closeAll = async (n = 40) => { for (let i = 0; i < n; i++) { if (!(await out.press('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる|わかった)$'))) break; await b.sleep(240); } };
    out.shot = async (file) => { fs.mkdirSync(path.dirname(file), { recursive: true }); await outside(); await b.shot(file); execFileSync('convert', [file, '-crop', `${w}x${h}+0+0`, '+repage', file]); await into(); };
    out.close = async () => { await outside().catch(() => {}); await b.close(); };
    await out.wait(() => document.body && document.body.innerText.includes('TAP TO START'), 90000); await b.sleep(900);
    const at = await b.ev(() => { const e = [...document.querySelectorAll('button')].find((x) => /TAP TO START/.test(x.innerText || x.getAttribute('aria-label') || '')), r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await out.tap(at);
    const t0 = Date.now(); while (!(await b.ev(() => !!document.querySelector('[data-home-fac="rhythm"]'))) && Date.now() - t0 < 60000) { await out.closeAll(3); await b.sleep(500); }
    await b.sleep(1300); await out.closeAll();
    if (top || bottom) await b.ev((t, bt) => { document.body.style.boxSizing = 'border-box'; document.body.style.paddingTop = t + 'px'; document.body.style.paddingBottom = bt + 'px'; }, top, bottom);
    return out;
  } catch (e) { await b.close(); throw e; }
};

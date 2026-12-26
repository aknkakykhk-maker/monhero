#!/usr/bin/env node
// バトルの合間の結果4つ(成長・供モンの合流・アシストカード・固有技アップ)の見張り。2026-12-23 オイワイくん
//   ・時計(60-app.jsx の runResultFx): 押しても待っても次へ進むのは1回だけ / 出てすぐの2度押しでは飛ばない / 4つとも同じ時計
//   ・本物の対戦を AUTO で WAVE4 まで進め、出た結果を全部押して飛ばしても、WAVE が1つずつ進む
//   ・倍速・「短く」でも、上がり切った瞬間の光が画面が終わる前に見える / 音の本数と時刻 / 飛ばすと止まる / 裏の周回では鳴らない
//   ・1体・3体・4体が、3つの大きさで重ならず全部入っている / 動きを減らす設定では最後の形だけ
//   PART=parts … 部品だけ / PART=battle … 本物の対戦だけ(分けて同時に回せる)。何も付けなければ両方
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const APP = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
const PART = process.env.PART || '';
const errors = [];
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : ` (${detail})`}`); if (!ok) errors.push(name); };

// ---- 時計だけを取り出して、時刻を手で進めて確かめる ----
{
  const from = APP.indexOf('  const runResultFx = '), to = APP.indexOf('  const resultFxFull', from);
  const make = new Function('performance', 'setTimeout', 'clearTimeout', 'resultFxClockRef', `${APP.slice(from, to)}; return { runResultFx, skipResultFx };`);
  const world = () => { let now = 0, id = 0; const q = new Map();
    const api = make({ now: () => now }, (f, ms) => { q.set(++id, [now + ms, f]); return id; }, (n) => q.delete(n), { current: null });
    return { ...api, to: (t) => { now = t; for (const [n, [at, f]] of [...q]) if (at <= t) { q.delete(n); f(); } } }; };
  const run = (steps) => { const w = world(); let n = 0; w.runResultFx(1000, () => { n += 1; }); steps(w); return n; };
  check('時計: 待てば1回だけ進む', run((w) => { w.to(999); w.to(1000); w.to(3000); w.skipResultFx(); }) === 1);
  check('時計: 押せば1回だけ進む(続けて押しても、時間が来ても増えない)', run((w) => { w.to(400); w.skipResultFx(); w.skipResultFx(); w.to(3000); }) === 1);
  check('時計: 出てすぐ(0.3秒より前)に押しても飛ばない', run((w) => { w.to(250); w.skipResultFx(); }) === 0);
  check('4つの結果がどれも同じ時計で進む', (APP.match(/\brunResultFx\(/g) || []).length === 4, `${(APP.match(/\brunResultFx\(/g) || []).length}か所`);
  check('押せるのは、新しい見た目の端末の4つの結果だけ', /onClick=\{homeRefreshOn\(\)&&RESULT_FX_TYPES\.includes\(effect\.type\)\?skipResultFx:undefined\}/.test(APP) && /pointerEvents:homeRefreshOn\(\)&&RESULT_FX_TYPES\.includes\(effect\.type\)\?'auto':undefined/.test(APP));
}

let playwright; try { playwright = require('playwright'); } catch { try { playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(errors.length ? 1 : 0); } }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES } = require('../browser/visual-scenes');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };

const open = async (port, name) => {
  const out = path.join(ROOT, 'tools/out/battle-result-fx-check', name); fs.mkdirSync(out, { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => 0.37, persona: `result-fx-${name}`, report });
  s.errs = []; s.page.on('pageerror', (e) => s.errs.push(String(e).slice(0, 200)));
  await s.page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (e) { /* 入らなければ下の確かめで落ちる */ } });
  await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
  return s;
};

// ---- 部品を、例の値でその場に出す ----
const parts = async (port) => {
  const s = await open(port, 'parts');
  try {
    await s.page.evaluate(() => {
      const IDS = ['Mocchi', 'Suezo', 'Pandora', 'Golem', ...Object.keys(ALL_PLAYER_MONSTERS).filter((x) => !['Mocchi', 'Suezo', 'Pandora', 'Golem'].includes(x)).slice(0, 2)], mon = (id) => ALL_PLAYER_MONSTERS[id];
      const row = (up) => [['hp', 'ライフ'], ['atk', 'ちから'], ['def', '丈夫さ'], ['guts', 'ガッツ']].map(([key, label]) => ({ key, label, before: 720, after: up ? 1864 : 720 }));
      // rose … 上がった子の番号だけ(無ければ全員)
      window.__fx = (kind, n, { speed = 1, rose = null } = {}) => {
        const train = kind === 'train', full = train ? rewardFxPhaseMs(2800 + (n - 1) * 300) : rewardFxPhaseMs(1800 + n * 400, 0.85);
        const effect = train ? { wave: 3, entries: IDS.slice(0, n).map((id, i) => ({ key: id, name: mon(id).name, imgUrl: mon(id).imgUrl, baseId: id, rows: row(!rose || rose.includes(i)) })) }
          : { changes: IDS.slice(0, n).map((id) => ({ key: id, hero: { imgUrl: mon(id).imgUrl, baseId: id }, monName: mon(id).name, skillName: mon(id).unique.names[4], iconUrl: mon(id).iconUrl, from: 2, to: 4, powerBefore: 120, powerAfter: 156, gutsBefore: 44, gutsAfter: 44 })) };
        Object.assign(effect, { full, ms: Math.round(full / speed) });
        const el = document.createElement('div'); el.style.cssText = 'position:fixed;inset:0;z-index:95000'; document.body.appendChild(el);
        const root = ReactDOM.createRoot(el); window.__se = []; ReactDOM.flushSync(() => root.render(React.createElement(train ? TrainingResultFx : SkillResultFx, { effect }))); const t0 = performance.now();
        return { el, ms: effect.ms, t0, close: () => { ReactDOM.flushSync(() => root.unmount()); el.remove(); } };
      };
      window.__se = []; window.__quiet = false; Audio_.isBackgroundSeQuiet = () => window.__quiet;
      Audio_.fgPlaySeFile = (src, o) => { const e = { name: src.replace(/^.*se-|\.mp3$/g, ''), t: performance.now(), db: o.db, now: o.now === true, stop: null }; window.__se.push(e); return Promise.resolve({ stop: (x) => { if (e.stop === null) e.stop = x; } }); };
      // 台が止まった長さ(いちばん長い間)。時刻を見る確かめは、止まった回だけ取り直す(合否の幅は広げない)
      window.__lag = () => { let last = performance.now(), max = 0, on = true; const beat = () => { if (!on) return; const t = performance.now(); max = Math.max(max, t - last - 10); last = t; setTimeout(beat, 10); }; beat(); return () => { on = false; return Math.round(Math.max(max, performance.now() - last - 10)); }; };
      window.__nap = (ms) => new Promise((r) => setTimeout(r, ms));
    });
    await s.page.evaluate(require('../browser/anim-caught-up').inPage);
    // 光が、画面が終わる前に見えたか(濃さのいちばん大きい所)。3体は最後の子まで
    const seen = (kind, n, speed) => s.page.evaluate(async ([k, m, sp]) => { const f = __fx(k, m, { speed: sp }), top = []; const fl = [...f.el.querySelectorAll('.flash')];
      while (performance.now() - f.t0 < f.ms) { fl.forEach((x, i) => { top[i] = Math.max(top[i] || 0, Number(getComputedStyle(x).opacity)); }); await new Promise((r) => requestAnimationFrame(r)); }
      const nums = [...f.el.querySelectorAll('.mh-train-num')].map((x) => x.textContent); f.close(); return { n: fl.length, low: Math.min(...top), nums }; }, [kind, n, speed]);
    for (const [kind, n, speed, label] of [['train', 1, 1, '等速'], ['train', 1, 2, '2倍速'], ['train', 1, 3, '3倍速'], ['train', 3, 3, '3倍速'], ['skill', 1, 2, '2倍速'], ['skill', 1, 3, '3倍速'], ['train', 1, 4, '「短く」の2倍速']]) {
      let v = await seen(kind, n, speed); for (let i = 0; i < 2 && v.low <= 0.6; i += 1) v = await seen(kind, n, speed); // 台が止まって、コマを見られなかった回だけやり直す
      check(`${kind === 'train' ? '成長' : '固有技'} ${n}体・${label}: 画面が終わる前に光が見え、数字も上がり切る`, v.n === n && v.low > 0.6 && v.nums.every((x) => kind === 'skill' ? /^(Lv\.4|156)$/.test(x) : x === '1864'), JSON.stringify(v));
    }
    const hearOnce = (opt, stopAt, kind, n) => s.page.evaluate(async ([k, m, o, at]) => { window.__quiet = !!o.quiet; const lag = __lag(), f = __fx(k, m, o); await __nap(at); f.close(); const late = lag(); window.__quiet = false; await __nap(700); return { late, list: __se.map((e) => ({ ...e, t: Math.round(e.t - f.t0) })) }; }, [kind, n, opt, stopAt]);
    const hear = async (opt, stopAt, kind = 'train', n = 3) => { let v; for (let i = 0; i < 6; i += 1) { v = await hearOnce(opt, stopAt, kind, n); if (v.late < 60) break; console.log(`(台が ${v.late}ミリ秒 止まったので取り直す)`); } return v.list; };
    const near = (list, want) => list.length === want.length && list.every((e, i) => e.now && e.t >= want[i] - 20 && e.t < want[i] + 160);
    const a = await hear({}, 2000);
    check('成長3体の音: 1190・1330・1470ミリ秒ごろに1本ずつ、少しずつ高く・小さく', near(a, [1190, 1330, 1470]) && a.map((e) => e.name).join() === 'su-levelup-s,su-levelup-s-2,su-levelup-s-3' && a.map((e) => e.db).join() === '0,-3,-6', JSON.stringify(a));
    check('画面が終わると、鳴っていた音を小さくして止める', a.every((e) => e.stop === 0.12), JSON.stringify(a));
    const b = await hear({}, 1700, 'skill', 2); check('固有技2つの音: 1040・1180ミリ秒ごろ', near(b, [1040, 1180]) && b.map((e) => e.name).join() === 'rt-enh-line,rt-enh-line-2', JSON.stringify(b));
    const c = await hear({ rose: [1] }, 2000); check('上がった子の分だけ鳴る', near(c, [1330]) && c[0].name === 'su-levelup-s', JSON.stringify(c));
    const d = await hear({ speed: 3 }, 747); check('3倍速では、縮めた山に合わせて1回だけ', near(d, [423]), JSON.stringify(d));
    const e = await hear({}, 500); check('山の前に飛ばしたら鳴らない', e.length === 0, JSON.stringify(e));
    const q = await hear({ quiet: true }, 2000); check('裏の周回の音を止めている間は鳴らない', q.length === 0, JSON.stringify(q));
    for (const [w, h] of [[390, 844], [320, 640], [844, 390]]) {
      await s.page.setViewportSize({ width: w, height: h }); await s.wait(300);
      const bad = [];
      for (const [kind, n] of [['train', 1], ['train', 3], ['train', 4], ['skill', 1], ['skill', 3], ['skill', 4], ['skill', 6]]) bad.push(...await s.page.evaluate(async ([k, m]) => {
        const f = __fx(k, m), out = [], tag = `${k === 'train' ? '成長' : '固有技'}${m}体`, moving = __animFinite(f.el); await __nap(2600); await __animCaughtUp([...moving, ...__animFinite(f.el)], f.t0); /* コマが止まっていた台では、札が弾んでいる途中を測ってしまう */
        const box = (x) => x.getBoundingClientRect(), hit = (p, r) => p.left < r.right - 1 && p.right > r.left + 1 && p.top < r.bottom - 1 && p.bottom > r.top + 1;
        const words = [...f.el.querySelectorAll('.mh-ph-plate,.mh-ph-title,.mh-train-sub,.mh-ph-cell')], panels = [...f.el.querySelectorAll('.mh-ph-panel')], face = f.el.querySelector('.rwf-peak .face');
        for (const x of [...words, ...panels, ...(face ? [face] : [])]) { const r = box(x); if (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight) out.push(`${tag}: 「${x.textContent.slice(0, 10) || '円盤石'}」が画面から出る`); }
        for (const x of [...panels, ...f.el.querySelectorAll('.mh-ph-cell')]) if (x.scrollWidth > x.clientWidth + 1) out.push(`${tag}: 「${x.textContent.slice(0, 10)}」の字がはみ出す`);
        panels.forEach((p, i) => { panels.slice(i + 1).forEach((o) => { if (hit(box(p), box(o))) out.push(`${tag}: 札どうしが重なる`); }); if (face && hit(box(face), box(p))) out.push(`${tag}: 円盤石が札にかぶる`); });
        if (face) words.slice(0, 3).filter((x) => !x.closest('.mh-ph-panel')).forEach((x) => { if (hit(box(face), box(x))) out.push(`${tag}: 円盤石が「${x.textContent.slice(0, 10)}」にかぶる`); });
        f.close(); return out; }, [kind, n]));
      check(`1体・3体・4体(固有技は6つも)が、重ならず全部入っている(${w}×${h})`, bad.length === 0, bad.join(' / '));
    }
    await s.page.emulateMedia({ reducedMotion: 'reduce' });
    const still = await s.page.evaluate(async () => { const f = __fx('train', 1); await __nap(60); const r = { fx: f.el.querySelectorAll('.flash,.r,.bit').length, move: f.el.getAnimations({ subtree: true }).filter((x) => x.playState === 'running').length, num: f.el.querySelector('.mh-train-num').textContent }; f.close(); return r; });
    check('動きを減らす設定では、はじめから最後の形', still.fx === 0 && still.move === 0 && still.num === '1864', JSON.stringify(still));
    check('部品: JavaScript のエラーが出ない', s.errs.length === 0, s.errs.join(' / '));
  } finally { await s.close(); }
};

// ---- 本物の対戦を AUTO で WAVE4 まで進めながら、出てくる結果を全部、続けて押して飛ばす(4種類とも出る) ----
const battle = async (port) => {
  const s = await open(port, 'battle');
  try {
    const ok = await SCENES.find((x) => x.id === 'battle-play').go(s);
    check('対戦を始められた(確かめの前提)', ok === true);
    const log = await s.page.evaluate(() => new Promise((done) => {
      const KIND = { 'training-result-fx': '成長', 'ally-join-fx': '合流', 'teaching-result-fx': 'アシスト', 'skill-result-fx': '固有技' }, waves = [], hits = []; let last = null, on = null, beat = performance.now();
      const waveNow = () => { const m = /WAVE\s*(\d+)\s*\/\s*10/.exec(document.body.textContent); return m ? Number(m[1]) : 0; };
      const auto = () => { const b = document.querySelector('button[aria-label^="AUTO"]'); if (b && !b.disabled && b.getAttribute('aria-pressed') !== 'true') b.click(); };
      // 固有技の結果は、AUTO では出ない(上げる前の値で比べるため・前から)。供モンが合流する WAVE(2・4・6)の敵を倒したら AUTO を切り、その後の画面は手で進めて、固有技を1つ上げる
      let manual = 0, stepAt = 0, raised = false, stuck = '';
      const byHand = () => {
        if (performance.now() - stepAt < 260) return; stepAt = performance.now();
        const all = [...document.querySelectorAll('button')].filter((x) => !x.disabled && x.getClientRects().length), word = (x) => x.innerText.replace(/\s+/g, ' ').trim();
        const by = (re) => all.find((x) => re.test(word(x)) || re.test(x.getAttribute('aria-label') || ''));
        const next = by(/^アシストカードへ/), up = by(/レベルを1つ上げる$/);
        const pick = (next && !raised && up) ? (raised = true, up) : next || by(/^(決定する|習得する|強化する|この供モンを選ぶ|供モンに(選ぶ|する))/) || all.find((x) => x.querySelector('.mh-phase-gain')) || [...document.querySelectorAll('[data-wave-result] button')].pop() || by(/^(零|近|中|遠)距離/) || by(/総合力|新規習得|Lv\.\d.*強化/);
        if (pick) pick.click(); else stuck = all.map(word).join('|').slice(0, 300);
      };
      const end = performance.now() + 200000;
      const tick = () => {
        const now = performance.now(), stall = now - beat - 15; beat = now; if (on) on.stall = Math.round(Math.max(on.stall || 0, stall)); // 台が止まった長さ
        const w = waveNow(); if (w && w !== last) { last = w; waves.push(w); }
        const ov = document.querySelector('[data-battle-effect-overlay]'), key = ov && Object.keys(KIND).find((k) => ov.querySelector(`[data-${k}]`));
        if (key && !on) { on = { kind: KIND[key], wave: last, t0: performance.now(), early: false, kept: null, gone: null }; ov.click(); on.early = true; hits.push(on); }
        else if (key && on && KIND[key] === on.kind) { const t = performance.now() - on.t0; if (on.kept === null) on.kept = true; if (t > 320) { ov.click(); ov.click(); on.at = Math.round(t); on.pressed = (on.pressed || 0) + 1; } }
        else if (on) { on.gone = Math.round(performance.now() - on.t0); on = null; }
        if ([2, 4, 6].includes(last) && !raised && !manual && /(^|[^\d,])0\s*\/\s*[\d,]+/.test((document.querySelector('[data-enemy-bar]') || {}).textContent || '')) { const b = document.querySelector('button[aria-label^="AUTO"]'); if (b && b.getAttribute('aria-pressed') === 'true') b.click(); manual = last; }
        if (last > manual) manual = 0;
        if (!on) { if (manual) { if (!document.querySelector('[data-enemy-bar]') || document.querySelector('[data-wave-result]')) byHand(); } else auto(); }
        if ((last >= 4 && raised) || last >= 8 || performance.now() > end) { done({ waves, hits, stuck }); return; }
        setTimeout(tick, 15);
      };
      tick();
    }));
    const text = JSON.stringify(log.hits.map((h) => `${h.wave}${h.kind} 押${h.at || '-'} 消${h.gone} 止${h.stall || 0}`));
    check('対戦: 結果を全部飛ばしても、WAVE は1つずつ進む', log.waves.length >= 4 && log.waves.every((w, i) => w === i + 1), `${log.waves.join()} ${text} ${log.stuck}`);
    check('対戦: 4種類の結果がどれも出て、飛ばせた', ['成長', '合流', 'アシスト', '固有技'].every((k) => log.hits.some((h) => h.kind === k && h.at)), text);
    // 押した瞬間から閉じるまでずっと台が止まっていた回は、消えずに残ったかを見られていないので数えない(2026-12-26 の CI「押- 消353 止338」)。
    // 代わりに、4種類とも、残っている所を1回は見られたことを求める(どれかを1回も見られなければ赤)
    const blind = (h) => !h.kept && !h.at && h.stall >= 100 && h.gone - h.stall < 40;
    check('対戦: 出てすぐ押しても、すぐには消えない', log.hits.length > 0 && log.hits.every((h) => h.kept || blind(h)) && ['成長', '合流', 'アシスト', '固有技'].every((k) => log.hits.some((h) => h.kind === k && h.kept)), text);
    check('対戦: 押したらすぐ閉じる・同じ結果は1つの WAVE で1回だけ', log.hits.filter((h) => h.at).every((h) => h.gone - h.at < 150 + (h.stall || 0)) && new Set(log.hits.map((h) => h.wave + h.kind)).size === log.hits.length, text);
    check('対戦: JavaScript のエラーが出ない', s.errs.length === 0, s.errs.join(' / '));
  } finally { await s.close(); }
};

(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  try { if (PART !== 'battle') await parts(port); if (PART !== 'parts') await battle(port); } finally { server.close(); }
  console.log(errors.length ? `NG ${errors.length} 件` : 'すべてOK');
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

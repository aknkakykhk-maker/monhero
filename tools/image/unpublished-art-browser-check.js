#!/usr/bin/env node
// 公開しない絵を外しても、ゲームで絵が欠けないかを実ブラウザで見る(tools/image/unpublished-art.js・2026-12-22)。
// 配るのは「公開物の一覧」(tools/site-proof.js の listSite)にある物だけ。無い物は本番と同じ 404 を返す。
//   ① 全身画のある全部の服 × 全部の表情を、本物の部品(助手の紹介の立ち姿・顔・服のプレビュー)で描く
//      → 外した原本への通信 0件・404 の絵 0件・欠けた絵 0件
//   ② 事件簿と物語の話し手の絵(顔・立ち姿・倒れた姿・代わりの絵)を、ゲームの関数で全部出して読む → 欠けた絵 0件
//   ③ 前の版のゲームを開いたままの人: 外した原本や、webp に替えた png を前の道筋で取りに来ても、
//      サービスワーカーが今の絵へ回し、絵が出る
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const { listSite } = require('../site-proof');
const { isUnpublishedArt } = require('./unpublished-art');
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero');
const SHOT_DIR = process.env.SHOT_DIR || '';
let ng = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const site = new Set(listSite(ROOT));
const asked = [];
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), ok = site.has(rel);
  asked.push([rel, ok]);
  if (!ok) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(rel).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  fs.createReadStream(path.join(ROOT, rel)).pipe(res);
});
const SEED = () => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', '検査ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem']);
  window.__mhSupabaseStubbed = true;
};

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/monster-hero/`;
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const open = async (serviceWorkers) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers });
    const page = await ctx.newPage();
    await page.addInitScript(SEED);
    for (const s of [quietBootSeed(), updateNoticeSeed(), eventStorySeed()]) await page.addInitScript(s);
    await ctx.route(/^https?:\/\/(?!localhost)/, r => r.abort());
    return page;
  };

  const page = await open('block');
  await page.goto(base + 'index.html', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof AssistantLifeProfileStand === 'function' && typeof assistantFullBodyImageOf === 'function' && typeof ReactDOM !== 'undefined', null, { timeout: 90000 });
  const outfits = await page.evaluate(() => Object.keys(ASSISTANT_FULLBODY_ART));
  const from = asked.length, broken = [], wrong = [];
  let drawn = 0, sets = 0;
  for (const key of outfits) {
    const r = await page.evaluate(async (key) => {
      const [id, outfit] = key.split(':'), who = findAssistant(id);
      const costume = outfit ? ASSISTANT_COSTUMES.find(c => c.assistantId === id && String(c.imageDir).split('/').pop() === outfit) : null;
      if (outfit && !costume) return { missing: true };
      // 本物の「いま着ている服」を通す。画面の外の検査用の状態だけを替え、保存はしない
      if (costume) ASSISTANT_COSTUME_WORN_NOW[id] = costume.id; else delete ASSISTANT_COSTUME_WORN_NOW[id];
      const box = document.createElement('div');
      box.id = '__artCheck'; box.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#445;display:grid;grid-template-columns:repeat(3,1fr);grid-auto-rows:270px;overflow:auto';
      document.body.appendChild(box);
      const root = ReactDOM.createRoot(box), h = React.createElement, exprs = [...ASSISTANT_EXPRESSIONS, 'sleep'];
      root.render(exprs.map(e => h('div', { key: e, style: { position: 'relative', height: 270 } },
        h(AssistantLifeProfileStand, { who, expr: e }),
        h('div', { style: { position: 'absolute', right: 0, bottom: 0 } }, h(AssistantFace, { who, size: 48, expression: e })),
        h('img', { src: assistantFullBodyImageOf(ASSISTANT_FULLBODY_ART[key], e), style: { width: 20 }, alt: '' }))));
      const t = Date.now();
      let imgs = [];
      do { await new Promise(r => setTimeout(r, 150)); imgs = [...box.querySelectorAll('img')]; }
      while (Date.now() - t < 15000 && !(imgs.length >= exprs.length * 3 && imgs.every(i => i.complete)));
      const out = { imgs: imgs.map(i => [i.getAttribute('src'), i.naturalWidth]), n: exprs.length, worn: costume ? costume.id : '' };
      window.__artDone = () => { root.unmount(); box.remove(); };
      return out;
    }, key);
    if (r.missing) { wrong.push(key + '(着替えの表に無い)'); continue; }
    if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, key.replace(':', '_') + '.png') }); }
    await page.evaluate(() => window.__artDone());
    sets++; drawn += r.imgs.length;
    if (r.imgs.length < r.n * 3) wrong.push(`${key}(絵が${r.imgs.length}枚だけ)`);
    const name = key.replace(':', '_');
    for (const [src, w] of r.imgs) { if (!w) broken.push(`${key} ${src}`); }
    if (!r.imgs.some(([s]) => new RegExp(`fullbody(?:-view)?/`).test(s))) wrong.push(name + '(全身画が出ていない)');
  }
  const during = asked.slice(from);
  const raw = during.filter(([rel]) => isUnpublishedArt(rel.replace(/^monster-hero\//, '')));
  const lost = during.filter(([rel, ok]) => !ok && /\.(png|webp|jpe?g)$/i.test(rel));
  check('全部の服と表情を描けた', sets === outfits.length && !wrong.length, `${sets}/${outfits.length}服・絵 ${drawn}枚${wrong.length ? ' ' + wrong.slice(0, 5).join(' / ') : ''}`);
  check('外した原本への通信が 0件', !raw.length, raw.slice(0, 5).map(x => x[0]).join(' / '));
  check('404 になった絵が 0件', !lost.length, lost.slice(0, 5).map(x => x[0]).join(' / '));
  check('欠けた絵が 0件', !broken.length, broken.slice(0, 5).join(' / '));
  // ② 関数が返す道筋を全部読む。見た目を決める所が1つずつ違うので、画面を通さず関数を直に呼ぶ
  const cast = await page.evaluate(async () => {
    const out = new Map(), add = (from, src) => { if (typeof src === 'string' && /^images\//.test(src)) out.set(src, from); };
    const need = ['xmasNovelFaceOf', 'xmasNovelBodySrc', 'xmasNovelFigureSrc', 'XMAS_NOVEL_CAST', 'XMAS_NOVEL_FACES'];
    const miss = need.filter(n => { try { return typeof eval(n) === 'undefined'; } catch (_) { return true; } });
    if (miss.length) return { miss };
    const people = Array.isArray(XMAS_NOVEL_CAST) ? XMAS_NOVEL_CAST : Object.values(XMAS_NOVEL_CAST);
    for (const c of people) {
      add('顔', xmasNovelFaceOf(c.id)); add('倒れた姿', xmasNovelBodySrc(c.id));
      for (const e of [...XMAS_NOVEL_FACES, 'sleep']) { const f = xmasNovelFigureSrc(c.id, e) || {}; add('立ち姿', f.src); add('代わり', f.fallback); }
    }
    for (const w of STORY_GUEST_LIST) { add('物語の話し手', w.image); add('物語の全身', w.storyFigure); }
    const bad = [];
    const list = [...out];
    for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(([src, from]) => new Promise(r => { const im = new Image(); im.onload = () => { if (!im.naturalWidth) bad.push(`${from} ${src}`); r(); }; im.onerror = () => { bad.push(`${from} ${src}`); r(); }; im.src = src; })));
    return { people: people.length, n: list.length, bad };
  });
  check('事件簿と物語の話し手の絵が、すべて読める', !cast.miss && cast.n > 60 && !cast.bad.length, cast.miss ? `見つからない ${cast.miss.join('・')}` : `${cast.people}人・${cast.n}枚${cast.bad.length ? ' 出ない: ' + cast.bad.slice(0, 5).join(' / ') : ''}`);
  await page.context().close();

  // ③ 前の道筋で取りに来た時
  const old = [...fs.readdirSync(path.join(GAME, 'images', 'assistant', 'fullbody')).map(f => 'images/assistant/fullbody/' + f).filter(isUnpublishedArt)];
  old.push(...Object.keys(require('./png-to-webp').readLedger()));
  const p2 = await open('allow');
  await p2.goto(base + 'privacy.html');
  await p2.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); if (!navigator.serviceWorker.controller) await new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); });
  const load = list => p2.evaluate(async (list) => {
    const bad = [];
    for (let i = 0; i < list.length; i += 8) await Promise.all(list.slice(i, i + 8).map(src => new Promise(r => { const im = new Image(); im.onload = () => { if (!im.naturalWidth) bad.push(src); r(); }; im.onerror = () => { bad.push(src); r(); }; im.src = src; })));
    return bad;
  }, list);
  const bad = await load(old);
  check('前の道筋で取りに来ても、今の絵へ回って出る', old.length > 0 && !bad.length, `${old.length}枚${bad.length ? ' 出ない: ' + bad.slice(0, 5).join(' / ') : ''}`);
  const none = await load(['images/assistant/fullbody/no-such-art.webp', 'images/no-such-art.png']);
  check('もとから無い絵は、今までどおり読めない扱いになる', none.length === 2);
  await browser.close(); server.close();
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
  process.exitCode = ng ? 1 : 0;
})().catch(e => { console.error('NG', e); process.exit(1); });

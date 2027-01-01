#!/usr/bin/env node
// 窓を名指しで開いて写真に撮り、古い見た目(平らなべた塗りの箱とボタン)と、横に並んだボタンの高さ・位置のずれを測る。
//   node tools/ui/window-look-shoot.js --out <フォルダ> [--only id,id] [--sizes tate,yoko,s320] [--list] [--rev <コミット>]
//   2026-12-26 社長「ここもしょぼいまま」(窓の見た目)・「ボタンふたつの位置とかサイズ違うのはわざと？」。
// 仕組み: 手元で配る時だけ、本体の useState に名札を付ける(本番のコードは変えない)。名札から、どの窓も開く手順なしで出せる。
//   場面の表は window-look-scenes.js。ボット用のまっさらなブラウザだけで動き、手元以外の通信は にせの Supabase が受ける
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const ROOT = path.resolve(process.env.CHECK_ROOT || path.join(__dirname, '..', '..'));
const argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : ''; };
// --rev <コミット>: その版の画面を配る(前の写真。初めの1回は版を組み立てるので1分半ほど)
const REV = require.main === module && opt('--rev') ? require('../browser/serve-rev').make(ROOT, opt('--rev')) : null;
const SIZES = { tate: [390, 844], yoko: [844, 390], s320: [320, 568], syoko: [568, 320], notch: [844, 390] }; // notch … 横持ちで左右に切り欠きの余白がある iPhone
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };

// ---- ページの中で動く物 ----
const pageKit = () => {
  window.__S = {}; window.__roots = [];
  window.__ust = (name, init) => { const r = React.useState(init); window.__S[name] = r; return r; };
  // 窓を出してから、その窓の状態を変える時に使う。状態は名前だけで覚えるので、窓がまだ描かれていないと、同じ名前を持つほかの部品の物を変えてしまう
  //   (混んだ CI で、ホームの RhythmMultiAwayBar の view に文字が入り、画面ごと落ちて、そこから先の15場面も続けて落ちた・2027-01-01)。
  //   前の物を忘れてから窓を出し(open)、最初の値が first の物が現れたら go を呼ぶ。返す約束は go の後に済むので、測るのはその後になる。
  //   15秒で現れなければ、その場面だけを「開けなかった」と落とす
  window.__openThen = (name, first, open, go) => new Promise((done, fail) => {
    delete window.__S[name]; open(); const end = Date.now() + 15000;
    const look = () => { const r = window.__S[name]; if (r && r[0] === first) { go(); done(); } else if (Date.now() < end) setTimeout(look, 50); else fail(new Error(`窓が描かれない: ${name}`)); };
    setTimeout(look, 400);
  });
  // 手で組み立てて出す(props を渡すだけで開く窓)
  window.__mount = (make) => {
    const host = document.createElement('div'); host.setAttribute('data-look-host', '');
    (document.querySelector('.mh-app') || document.body).appendChild(host);
    const root = ReactDOM.createRoot(host); root.render(make()); window.__roots.push([root, host]);
  };
  window.__clear = () => { window.__roots.splice(0).forEach(([r, h]) => { r.unmount(); h.remove(); }); };
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 3 && r.height > 3 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth && s.visibility !== 'hidden' && Number(s.opacity) > 0.05; };
  const alpha = (c) => { const m = String(c).match(/rgba?\(([^)]+)\)/); if (!m) return 0; const p = m[1].split(','); return p.length > 3 ? parseFloat(p[3]) : 1; };
  const skinOf = (e) => { const s = getComputedStyle(e), b = getComputedStyle(e, '::before'), img = `${s.backgroundImage} ${s.borderImageSource} ${b.content !== 'none' ? `${b.backgroundImage} ${b.borderImageSource}` : ''}`;
    if (/url\(/.test(img)) return 'skin';
    const solid = alpha(s.backgroundColor) > 0.04 || /gradient/.test(s.backgroundImage), line = parseFloat(s.borderTopWidth) > 0 && alpha(s.borderTopColor) > 0.05;
    const thick = /0px [3-9]px 0px/.test(s.boxShadow) || /inset/.test(s.boxShadow);
    return !solid && !line && s.boxShadow === 'none' ? 'plain' : thick ? 'plate' : 'flat'; };
  const label = (e) => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 18);
  // 横に並んだボタンの、上の端・下の端・高さ・字の中心のずれ
  //   比べるのは、同じ箱の中に並んだ「字のボタン」どうしだけ(絵の札・吹き出し・丸い小ボタンは、わざと大きさが違うので見ない)
  const texty = (e) => { const r = e.getBoundingClientRect(), t = (e.innerText || '').replace(/\s+/g, ''); return t.length > 0 && t.length <= 14 && r.height >= 30 && r.height <= 80 && r.width >= 44 && !e.querySelector('img,canvas') && !e.closest('[data-assistant-bubble]') && skinOf(e) !== 'plain'; };
  const rowsOf = (all) => {
    const btns = all.filter(texty);
    const items = btns.map((e) => { const r = e.getBoundingClientRect(); let cy = null;
      // 字の中心は、ボタンのいちばん大きい字だけで見る(数の印・下の小さい説明の有り無しは、ずれではない)
      try { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), got = []; while (w.nextNode()) { const t = w.currentNode; if (!t.nodeValue.trim()) continue; const g = document.createRange(); g.selectNodeContents(t); const q = g.getBoundingClientRect(); if (q.height > 0) got.push([parseFloat(getComputedStyle(t.parentElement).fontSize) || 0, q.top, q.bottom]); }
        const big = Math.max(...got.map((x) => x[0])), top = got.filter((x) => x[0] >= big - 0.5); if (top.length) cy = (Math.min(...top.map((x) => x[1])) + Math.max(...top.map((x) => x[2]))) / 2; } catch (_) {}
      return { e, r, cy, t: label(e), p: e.parentElement }; });
    const out = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j]; if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      if (a.p !== b.p) continue;
      const over = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top), gap = Math.max(a.r.left, b.r.left) - Math.min(a.r.right, b.r.right);
      if (over < Math.min(a.r.height, b.r.height) * 0.5 || gap < -2 || gap > 40) continue;
      const d = { top: Math.round((b.r.top - a.r.top) * 10) / 10, bottom: Math.round((b.r.bottom - a.r.bottom) * 10) / 10, h: Math.round((b.r.height - a.r.height) * 10) / 10, text: a.cy != null && b.cy != null ? Math.round((b.cy - a.cy) * 10) / 10 : 0 };
      if (Math.abs(d.top) > 1 || Math.abs(d.bottom) > 1 || Math.abs(d.h) > 1 || Math.abs(d.text) > 2) out.push({ a: a.t, b: b.t, ha: Math.round(a.r.height), hb: Math.round(b.r.height), ...d });
    }
    return out;
  };
  window.__fixed = () => new Set([...document.querySelectorAll('*')].filter((e) => getComputedStyle(e).position === 'fixed' && vis(e)));
  window.__look = (before, sel) => {
    let root = sel ? document.querySelector(sel) : null;
    if (!root) { const now = [...window.__fixed()].filter((e) => !before.has(e)); const top = now.filter((e) => !now.some((o) => o !== e && o.contains(e))); root = top.sort((a, b) => (Number(getComputedStyle(b).zIndex) || 0) - (Number(getComputedStyle(a).zIndex) || 0))[0] || null; }
    if (!root) return { open: false, rows: rowsOf([...document.querySelectorAll('button')].filter(vis)) };
    // 窓の箱 = 幕の中で、地の色か絵を持ついちばん外の物
    let box = null; const q = [...root.children]; if (root.matches('.mh-title-dialog,.mh-gd-panel')) box = root;
    while (q.length && !box) { const e = q.shift(); if (!vis(e)) continue; const k = skinOf(e), r = e.getBoundingClientRect(); if (k !== 'plain' && r.width > 120 && r.height > 60) box = e; else q.push(...e.children); }
    const bs = [...root.querySelectorAll('button')].filter(vis);
    return { open: true, tag: [...root.attributes].filter((a) => /^data-/.test(a.name)).map((a) => a.name).slice(0, 3).join(' '), says: root.querySelectorAll('.mh-gd-say').length, box: box ? skinOf(box) : 'なし', boxBg: box ? `${getComputedStyle(box).backgroundColor}` : '',
      btns: bs.map((e) => ({ t: label(e), k: skinOf(e), bg: getComputedStyle(e).backgroundColor, h: Math.round(e.getBoundingClientRect().height) })), rows: rowsOf(bs) };
  };
  // 遠征の札(ホームに浮く帯)が、窓の上に見えているか。札の真ん中を指して札に当たれば、上に乗っている
  window.__chipOver = () => { const c = document.querySelector('[data-expedition-chip]'); if (!c || !vis(c)) return false; const r = c.getBoundingClientRect(), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !!t && c.contains(t); };
  // 窓の幕が、うしろの画面をすっかり塗りつぶしていないか(半分くらい透けるはずの物が不透明になっていないか)
  window.__veilSolid = () => [...document.querySelectorAll('[data-quick-guide-veil]')].some((e) => alpha(getComputedStyle(e).backgroundColor) > 0.95 || /gradient|url/.test(getComputedStyle(e).backgroundImage));
  // いちばん手前に見えているボタンだけ(窓や次の画面の後ろに残っている物は、押せないので測らない)
  const front = (e) => { const r = e.getBoundingClientRect(), t = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2); return !t || e.contains(t) || t.contains(e); };
  window.__rowsAll = () => rowsOf([...document.querySelectorAll('button')].filter((e) => vis(e) && front(e)));
};
// 配る時だけ、useState に名札を付ける
const instrument = (code) => code.replace(/const \[(\w+), (\w+)\] = (?:React\.)?useState\(/g, 'const [$1, $2] = __ust("$1", ');

async function openPage(playwright, sizeTag) {
  const [w, h] = SIZES[sizeTag];
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    const old = f.startsWith(ROOT) && REV ? REV(path.relative(ROOT, f)) : null; // null = 今のファイルと同じ
    if (!f.startsWith(ROOT) || old === false || !old && !fs.existsSync(f) || !old && fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const js = /\/monster-hero\/(?:game\/|game-system\.compiled)/.test(f) && f.endsWith('.js');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' });
    if (js) res.end(instrument(String(old || fs.readFileSync(f, 'utf8')))); else if (old) res.end(old); else fs.createReadStream(f).pipe(res); });
  await new Promise((r) => srv.listen(0, r)); const port = srv.address().port;
  let seed = 7; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: '/tmp', rand, persona: 'look', report, contextOptions: { viewport: { width: w, height: h }, hasTouch: true, serviceWorkers: 'block', deviceScaleFactor: Number(process.env.SHOT_DSF) || 2 } });
  s.errs = []; s.page.on('pageerror', (e) => s.errs.push(String(e.message || e)));
  if (sizeTag === 'notch') await (await s.page.context().newCDPSession(s.page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 59, right: 59, bottom: 21, top: 0 } });
  await s.page.addInitScript(pageKit);
  await prepareVeteran(s);
  await s.page.addInitScript(() => { try { if (localStorage.getItem('mh_masu_mons')) return; const now = Date.now();
    localStorage.setItem('mh_masu_mons', JSON.stringify([['Mocchi', 'モッチー'], ['Suezo', 'スエゾー'], ['Golem', 'ゴーレム'], ['Tiger', 'ライガー'], ['Ham', 'ハム'], ['Pixie', 'ピクシー']].map(([baseId, name], i) => ({ id: `shot-${i}`, baseId, name, bondXp: [900000, 400000, 120000, 60000, 30000, 9000][i], createdAt: now - i * 1000 }))));
    localStorage.setItem('mh_owned_items', JSON.stringify({ training_ticket: 9, training_ticket_l: 5, rainbow_psyche: 6000, skip_ticket: 5, soul_crystal: 12, soul_rank_respec_scroll: 2, transcend_reset_scroll: 3, transcend_fruit_rainbow: 15, transcend_fruit_species_Mocchi: 4 })); localStorage.setItem('mh_gold', '50000'); } catch (_) {} });
  await s.boot(); await s.dismissOverlays(10);
  s.close = async () => { await s.browser.close(); srv.close(); };
  return s;
}
// 場面を1つ開いて測る(写真は shot を渡した時だけ)
async function openScene(s, sc, shot = '') {
  const { page } = s; s.errs.length = 0; let r = { open: false }, err = '';
      try {
        await page.evaluate(() => { window.__clear(); if (window.__S.gameState && window.__S.gameState[0] !== 'HOME') window.__S.gameState[1]('HOME'); });
        await page.waitForTimeout(250);
        if (sc.before) { await sc.before(s); await page.waitForTimeout(500); }
        await page.evaluate(() => { window.__before = window.__fixed(); });
        if (sc.set) await page.evaluate((o) => { for (const [k, v] of Object.entries(o)) { if (!window.__S[k]) throw new Error(`状態が無い: ${k}`); window.__S[k][1](() => v); } }, sc.set);
        if (sc.run) await page.evaluate(sc.run);
        await page.waitForTimeout(sc.wait || 900);
        r = await page.evaluate((q) => ({ ...window.__look(window.__before, q), chip: window.__chipOver(), veil: window.__veilSolid() }), sc.sel || '');
        if (shot) await page.screenshot({ path: shot, type: 'jpeg', quality: 84 });
        await page.evaluate((o) => { for (const k of Object.keys(o || {})) window.__S[k][1](() => (typeof o[k] === 'boolean' ? !o[k] : null)); window.__clear(); }, sc.set || null);
        if (sc.after) await sc.after(s);
      } catch (e) { err = String(e.message || e).split('\n')[0]; }
  return { r, err };
}
module.exports = { openPage, openScene, SIZES, pageKit, instrument };

if (require.main === module) (async () => {
  const { SCENES } = require('./window-look-scenes');
  if (argv.includes('--list')) { SCENES.forEach((x) => console.log(`${x.id}  ${x.name}`)); return; }
  const playwright = require('playwright');
  const OUT = opt('--out') || path.join(ROOT, 'tools/out/window-look'), only = opt('--only').split(',').filter(Boolean), sizes = (opt('--sizes') || 'tate').split(',');
  fs.mkdirSync(OUT, { recursive: true });
  const list = SCENES.filter((x) => !only.length || only.some((o) => o === x.id || (o.endsWith('*') && x.id.startsWith(o.slice(0, -1)))));
  const all = [];
  // 同じ大きさの場面を、何枚かのブラウザで分け合う(--workers。既定3)
  const workers = Math.max(1, Math.min(4, Number(opt('--workers')) || 3));
  for (const z of sizes) await Promise.all(Array.from({ length: Math.min(workers, list.length) }, async (_, w) => {
    const s = await openPage(playwright, z), { page } = s;
    for (const sc of list.filter((_x, i) => i % workers === w)) {
      const { r, err } = await openScene(s, sc, path.join(OUT, `${sc.id}-${z}.jpg`));
      const flat = (r.btns || []).filter((b) => b.k === 'flat');
      all.push({ id: sc.id, name: sc.name, size: z, ...r, err, errs: s.errs.slice(0, 2) });
      console.log(`${z} ${sc.id}: ${err ? `失敗 ${err}` : !r.open ? '開かない' : `箱=${r.box} 平ら=${flat.length}/${r.btns.length}${flat.length ? `(${flat.map((b) => b.t).slice(0, 4).join('・')})` : ''}`}${(r.rows || []).length ? ` ずれ=${r.rows.slice(0, 2).map((d) => `${d.a}${d.ha}|${d.b}${d.hb} 上${d.top}下${d.bottom}字${d.text}`).join(' / ')}` : ''}${r.open && r.chip ? ' 遠征の札が窓の上に乗っている' : ''}${s.errs.length ? ` エラー:${s.errs[0].slice(0, 90)}` : ''}`);
      const blank = await page.evaluate(() => !document.querySelector('.mh-app') || !document.body.innerText.trim()).catch(() => true);
      if (blank) { await page.reload(); await s.boot(); await s.dismissOverlays(10); }
    }
    await s.close();
  }));
  const order = new Map(list.map((x, i) => [x.id, i])); all.sort((p, q) => sizes.indexOf(p.size) - sizes.indexOf(q.size) || order.get(p.id) - order.get(q.id));
  fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(all, null, 1));
})().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env node
// モンサクのモンスター表示の共通の型(MonsucMonCard・r1119-017)を本物のブラウザで並べ、
// 「名前に何も重ならない・札の縦横比が 3:4 でそろう・字が小さすぎない・ページのエラーが出ない」を見る。
//
//   node tools/success/monsuc-moncard-shoot.js                  … 縦320・390、横844で確かめる(撮らない)
//   SHOT_DIR=<フォルダ> node tools/success/monsuc-moncard-shoot.js … 縦・横・小さい横で撮る
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const PORT = 8974;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };

// ページの中で並べる見本(どの大きさでも同じ子を出す。名前の長い子・得意な能力2つ・選んだ子・選べない子を混ぜる)
const demo = () => {
  /* global React, ReactDOM, MonsucMonCard, MonsucCardGrid */
  const mk = (id, species, nick, grade, lv, fav) => ({ id, species, nick, grade, lv, fav, colors: [] });
  const mons = [mk('a', 'Mocchi', 'もちまる', 'A2', 8, ['pow', 'tough']), mk('b', 'Tiger', 'キリモチ', 'B2', 5, ['eva']), mk('c', 'Pixie', 'きき', 'S1', 5, ['wise', 'hit']),
    mk('d', 'Golem', 'いわおだいまおう', 'C3', 6, []), mk('e', 'Ghost', '', 'E1', 3, ['life']), mk('f', 'Plant', 'ぷらんと', 'D2', 4, ['hit']), mk('g', 'Snegurochka', '', 'M1', 12, ['wise'])];
  const h = React.createElement;
  const sec = (t, body) => h('section', { style: { margin: '0 0 12px' } }, h('div', { style: { fontWeight: 900, fontSize: 12, color: '#fde68a', margin: '0 0 4px' } }, t), body);
  return h('div', { id: 'mcd-demo', style: { position: 'fixed', inset: 0, overflow: 'auto', background: '#14112a', padding: 10, zIndex: 99999, color: '#fff', fontFamily: 'sans-serif' } },
    sec('小 s … 一覧(名前に必要な幅を確保)。札の下は総合力', h(MonsucCardGrid, { size: 's', adjustable: true }, mons.map((m, i) => h(MonsucMonCard, { key: m.id, m, size: 's', num: (9000 + i * 731).toLocaleString(), on: i === 1, lock: i === 3 ? '育成中' : null, slot: i === 0 ? 1 : i === 5 ? 5 : null, note: i === 4 ? '同じ種類' : null, onClick: () => {}, attrs: { 'data-mcd': 's' } })))),
    sec('中 m … 編成の6枠(3列・横は6列)。札の下は役の帯', h(MonsucCardGrid, { size: 'm' }, [
      h(MonsucMonCard, { key: 1, m: mons[0], size: 'm', tag: { text: 'マスモン', kind: 'box' }, onClick: () => {}, attrs: { 'data-mcd': 'm' } }),
      h(MonsucMonCard, { key: 2, m: mons[1], size: 'm', tag: { text: 'メモモン', kind: 'memo' }, onClick: () => {}, attrs: { 'data-mcd': 'm' } }),
      h(MonsucMonCard, { key: 3, m: { ...mons[3], grade: '', fav: [] }, size: 'm', tag: { text: 'ベースモン', kind: 'base' }, onClick: () => {}, attrs: { 'data-mcd': 'm' } }),
      h(MonsucMonCard, { key: 4, m: mons[2], size: 'm', tag: { text: 'フレンド', kind: 'friend' }, onClick: () => {}, attrs: { 'data-mcd': 'm' } }),
      h(MonsucMonCard, { key: 5, m: null, size: 'm', tag: { text: 'あき', kind: 'base' }, onClick: () => {}, attrs: { 'data-mcd': 'm' } }),
      h(MonsucMonCard, { key: 6, m: null, size: 'm', tag: { text: 'フレンド', kind: 'friend' }, onClick: () => {}, attrs: { 'data-mcd': 'm' } }),
    ])),
    sec('ボックスとメモリアルの丸札', h(MsxMmGrid, { mons, label: 'namepw', fav: [] })),
    sec('大 l … 詳細の1体', h('div', { style: { width: 'min(42vw,180px)' } }, h(MonsucMonCard, { m: mons[0], size: 'l', attrs: { 'data-mcd': 'l' } }))));
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const sizes = [[320, 568, 's320'], [390, 844, ''], [844, 390, 'land'], ...(SHOT_DIR ? [[568, 320, 'sland']] : [])];
  try {
    for (const [w, h, tag] of sizes) {
      const label = tag || 'tate';
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonsucMonCard === 'function' && typeof MsxMmArt === 'function', undefined, { timeout: 90000 });
      await page.evaluate((src) => { const el = Object.assign(document.createElement('div'), { id: 'mcd-root' }); document.body.appendChild(el); ReactDOM.createRoot(el).render(new Function(`return (${src})`)()()); }, demo.toString());
      await page.waitForSelector('#mcd-demo [data-mcd]'); await page.waitForTimeout(1500);
      const readWidths = () => page.evaluate(() => [...document.querySelectorAll('#mcd-demo [data-msx-grid-mode]')].map(g => ({
        cols:getComputedStyle(g).gridTemplateColumns.split(' ').length,
        width:g.querySelector('.mcd-f,.mmg-fc')?.getBoundingClientRect().width || 0,
        mode:g.getAttribute('data-msx-grid-mode')
      })));
      const base=await readWidths(), picker=page.locator('#mcd-demo [data-msx-grid-count]').first();
      check(label+': 標準の四角札は元の5列(横7)、丸札は5列',base.length===2 && base[0].cols===(w>h&&h<520?7:5) && base[1].cols===5);
      for (const n of [6,4,3]) {
        await picker.selectOption(String(n)); await page.waitForFunction(n=>[...document.querySelectorAll('#mcd-demo [data-msx-grid-mode]')].every(el=>el.dataset.msxGridMode===String(n)),n);
        const current=await readWidths();
        check(label+': 1行に'+n+'体の指定が2種類の札に反映',current.every(x=>x.cols===n));
      }
      const readCardGeometry = () => page.evaluate(() => {
        const out = { n: 0, hit: [], ratio: [], small: [], cut: [], s11: [] };
        document.querySelectorAll('#mcd-demo [data-mcd]').forEach((c) => {
          out.n += 1;
          const f = c.querySelector('.mcd-f').getBoundingClientRect(); out.ratio.push(+(f.height / f.width).toFixed(2));
          const nm = c.querySelector('.mcd-nm, .mcd-nms'); if (!nm) return;
          const r = nm.getBoundingClientRect();
          // 小の名前は横に詰めて収める(MonsucFitName)。詰めたあとの見えている幅で測る(scrollWidth は詰める前の幅のまま)
          const nt = nm.querySelector('.mcd-nmt');
          const wide = nt ? nt.getBoundingClientRect().width > nm.getBoundingClientRect().width + 1 : nm.scrollWidth > nm.clientWidth + 1;
          if (nm.scrollHeight > nm.clientHeight + 1 || wide) out.cut.push(nm.innerText);
          c.querySelectorAll('.mcd-note, .mcd-lk').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) out.cut.push(e.innerText); });
          const marks = [...c.querySelectorAll('.mcd-gd, .mcd-fav i, .mcd-ck, .mcd-slot, .mcd-note')].map((e) => e.getBoundingClientRect()).filter((o) => o.width);
          marks.forEach((a, i) => marks.slice(i + 1).forEach((b) => { if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top) out.hit.push(`${c.dataset.mcd}:印どうし`); }));
          c.querySelectorAll('.mcd-gd, .mcd-fav i, .mcd-ck, .mcd-lk, .mcd-slot, .mcd-note').forEach((e) => { const o = e.getBoundingClientRect(); if (o.width && o.left < r.right && o.right > r.left && o.top < r.bottom && o.bottom > r.top) out.hit.push(`${c.dataset.mcd}:${nm.innerText}`); });
          if (parseFloat(getComputedStyle(nm).fontSize) < 9) out.small.push(nm.innerText);
          if (c.dataset.mcd === 's' && parseFloat(getComputedStyle(nm).fontSize) < 11) out.s11.push(nm.innerText);
        });
        // scrollWidthだけでは、折返しや左側の欠けを見逃す。実際に描かれる文字の矩形を取る。
        const full = [...document.querySelectorAll('#mcd-demo .mcd-nmt, #mcd-demo .mmg-nm2')].filter(e => e.textContent === 'いわおだいまおう');
        out.samples = full.length; out.name8 = [];
        for (const e of full) {
          const t = e.firstChild, bounds = e.closest('.mcd,.mmg-c').getBoundingClientRect(), rects = [];
          for (let i = 0; i < t.length; i++) { const range = document.createRange(); range.setStart(t,i); range.setEnd(t,i+1); rects.push(range.getBoundingClientRect()); }
          if (rects.length !== 8 || rects.some(r => r.width < 9 || Math.abs(r.top - rects[0].top) > 1 || r.left < bounds.left - 1 || r.right > bounds.right + 1)) out.name8.push(e.textContent);
        }
        return out;
      });
      const big=await readCardGeometry();
      await picker.selectOption('auto'); await page.waitForFunction(()=>[...document.querySelectorAll('#mcd-demo [data-msx-grid-mode]')].every(el=>el.dataset.msxGridMode==='auto'));
      const q=await readCardGeometry();
      check(`${label}: 札が並ぶ(小7・中6・大1)`, q.n === 14, String(q.n));
      check(`${label}: 名前に評価・得意な能力・印・理由が重ならず、印どうしも重ならない`, q.hit.length === 0, q.hit.join(' '));
      check(`${label}: 札の縦横比が 3:4 でそろう`, q.ratio.every((x) => Math.abs(x - 1.333) < 0.04), q.ratio.join(','));
      check(`${label}: 名前の字が 9px より小さくならない`, q.small.length === 0, q.small.join(' '));
      check(`${label}: 名前・帯の字が切れない(8文字の名前も全部読める)`, q.cut.length === 0, q.cut.join(' '));
      check(`${label}: 大きめの3列で丸札・小札とも8文字が1行に収まり、各文字が9px以上`, big.samples >= 2 && big.name8.length === 0, big.name8.join(' '));
      check(`${label}: 小の名前は 11px 以上`, q.s11.length === 0, q.s11.join(' '));
      await picker.selectOption('auto'); await page.waitForFunction(()=>[...document.querySelectorAll('#mcd-demo [data-msx-grid-mode]')].every(el=>el.dataset.msxGridMode==='auto'));
      const restored=await readWidths();check(label+': 標準へ戻すと元の札幅と表示数',restored.every((x,i)=>x.cols===base[i].cols && Math.abs(x.width-base[i].width)<1));
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `moncard${tag ? `-${tag}` : ''}.png`), fullPage: false }); }
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  console.log(failed ? `NG ${failed}件` : 'OK: すべて');
  process.exit(failed ? 1 : 0);
})();

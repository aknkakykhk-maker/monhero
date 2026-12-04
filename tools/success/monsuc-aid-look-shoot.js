#!/usr/bin/env node
// モンサクの「助手ごとに育成画面の見た目を変える」案の止め絵を撮る(台帳 r1204-008 追記7・案だけ。本体は変えない)。2026-12-04 クラフト
//   いまの育成ホーム・トレーニングの札を、みゅあ・あつ・ききの育成で撮り、そのうえに案A・B・C の見本の CSS と小物を
//   撮るときだけページに差し込んで撮る(ゲームの部品・保存データは触らない。見本はこの道具の中だけにある)。
//   node tools/success/monsuc-aid-look-shoot.js                       … 縦390×844 と 幅320×568 で撮る
//   SHOT_DIR=<フォルダ> で置き場を替える(既定は一時フォルダ。資料の比べる絵は docs/progress/monsuc-aid-look-2026-12-04/)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'monsuc-aid-look'); // 止め絵は重いのでリポジトリに置かない(資料には比べる絵だけ)
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので撮れません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };

// 途中の育成を決まった手で作る(success-shoot.js の makeRun を、助手を選べる形にした写し)
const makeRun = async (aid) => {
  /* global msxLoad, msxSuc */
  await msxLoad();
  const SUC = msxSuc.SUC;
  const team = ['Tiger', 'Undine', 'Golem', 'Pixie', 'Suezo', 'Kyubi'].filter((x) => SUC.speciesList.includes(x)).map((species) => ({ kind: 'base', species }));
  let s = SUC.newRun({ id: `look-${aid}`, species: 'Mocchi', aid, team, aidBondLv: 4, carry: ['dango'], bag: { juice: 1 } });
  let guard = 0;
  while (s.turn < 13 && !s.over && guard++ < 200) {
    const v = SUC.peek(s);
    let a;
    if (v.can.includes('cond')) a = { kind: 'cond' };
    else if (v.can.includes('retry')) a = { kind: 'retry' };
    else if (s.hp < s.hpMax * 0.45) a = { kind: 'rest' };
    else {
      const keys = Object.keys(v.cards).filter((k) => k.startsWith('light:') || k.startsWith('train:'));
      keys.sort((x, y) => (v.cards[y].mult - v.cards[x].mult));
      a = { kind: v.cards[keys[0]].kind, stat: v.cards[keys[0]].stat };
    }
    s = SUC.act(s, a).state;
    if (SUC.peek(s).issa) s = SUC.issa(s, 'none').state;
    s = SUC.endTurn(s).state;
    let g2 = 0; while (s.battle && g2++ < 5) { const opp = SUC.opponents(s); s = SUC.settle(s, opp.map(() => true)).state; }
  }
  s = { ...s, hp: Math.round(s.hpMax * 0.92) }; // ききの「一撃入魂」が押せる体力(9割)にそろえて撮る
  return { v: 1, id: s.id, s, nick: 'もちまる', colors: [], from: { base: 'Mocchi' }, items: ['juice'], used: 0, phase: 'main', out: null, log: [], startAt: 1 };
};

// ── 見本(撮るときだけ差し込む CSS と小物) ──────────────────────────────
// 色は助手ごとに1組: 主の色・二の色(ボタンの終わり)・濃い地・光。白い字が読める濃さにそろえる
const THEME = {
  mua: { name: 'みゅあ', img: 'myua', main: '#ff4fa3', sub: '#ff9a3c', deep: '#3d1036', glow: 'rgba(255,79,163,.6)', icon: '✨', btn: '✨ 声援', word: 'キラキラ声援',
    bg: 'radial-gradient(circle at 12% 18%,rgba(255,226,90,.55) 0 2px,transparent 3px),radial-gradient(circle at 70% 8%,rgba(255,255,255,.5) 0 1.5px,transparent 2.5px),radial-gradient(circle at 40% 60%,rgba(255,120,190,.45) 0 2px,transparent 3px),radial-gradient(circle at 88% 70%,rgba(255,226,90,.5) 0 2px,transparent 3px)', bgSize: '90px 90px',
    tint: 'radial-gradient(ellipse at 50% 0%,rgba(255,120,190,.30),transparent 60%)' },
  atsu: { name: 'あつ', img: 'atsu', main: '#f07b12', sub: '#1f86d1', deep: '#2a1a0a', glow: 'rgba(240,123,18,.55)', icon: '🔀', btn: '🔀 組替え', word: 'あつ流アレンジ',
    bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 24px),repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,transparent 1px 24px)', bgSize: 'auto',
    tint: 'linear-gradient(180deg,rgba(240,123,18,.18),transparent 45%)' },
  kiki: { name: 'きき', img: 'kiki', main: '#e0332b', sub: '#7a0f12', deep: '#141018', glow: 'rgba(224,51,43,.6)', icon: '🔥', btn: '🔥 入魂', word: '一撃入魂',
    bg: 'repeating-linear-gradient(135deg,rgba(255,255,255,.045) 0 2px,transparent 2px 12px)', bgSize: 'auto',
    tint: 'radial-gradient(ellipse at 50% 55%,transparent 45%,rgba(0,0,0,.45) 100%)' },
};
// 独自の仕組みのゲージ(助手ごとに形を変える: みゅあ=星5つ・あつ=券3枚・きき=斜めの棒に7割の線)。数は見本の値
const gaugeHtml = (aid) => {
  if (aid === 'mua') return `<span class="lk-ic">✨</span><span class="lk-lb">エール</span><span class="lk-pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= 4 ? 'on' : ''}">★</i>`).join('')}</span><span class="lk-n">あと1で声援</span>`;
  if (aid === 'atsu') return `<span class="lk-ic">🔀</span><span class="lk-lb">アレンジ</span><span class="lk-pips">${[1, 2, 3].map((i) => `<i class="tk ${i <= 2 ? 'on' : ''}">🎫</i>`).join('')}</span><span class="lk-n">のこり2回</span>`;
  return `<span class="lk-ic">🔥</span><span class="lk-lb">入魂</span><span class="lk-bar"><b style="width:92%"></b><em style="left:70%"></em></span><span class="lk-n">押せる</span>`;
};
// 帯の中に入れる小さいゲージ(高さを増やさない形。案A と低い画面)
const miniHtml = (aid) => {
  if (aid === 'mua') return `✨<span class="lk-pips">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= 4 ? 'on' : ''}">★</i>`).join('')}</span>`;
  if (aid === 'atsu') return `🔀<span class="lk-pips">${[1, 2, 3].map((i) => `<i class="tk ${i <= 2 ? 'on' : ''}">🎫</i>`).join('')}</span>`;
  return `🔥<span class="lk-bar s"><b style="width:92%"></b><em style="left:70%"></em></span>`;
};
const css = (plan, t) => {
  const base = `
  .lk-strip{display:flex;align-items:center;gap:6px;margin:6px 10px 0;padding:0 8px 0 10px;min-height:32px;border-radius:10px;font-size:12px;font-weight:800;color:#fff;box-sizing:border-box;flex:0 0 auto}
  .lk-strip .lk-ic{font-size:16px}.lk-strip .lk-lb{white-space:nowrap}.lk-strip .lk-n{margin-left:auto;font-size:11px;white-space:nowrap}
  .lk-pips{display:flex;gap:2px}.lk-pips i{font-style:normal;font-size:14px;opacity:.28}.lk-pips i.on{opacity:1;color:#ffe25a;text-shadow:0 0 6px ${t.glow}}
  .lk-pips i.tk{filter:grayscale(1)}.lk-pips i.tk.on{filter:none}
  .lk-bar{position:relative;flex:1 1 auto;min-width:50px;height:11px;border-radius:2px;background:#000b;overflow:hidden;transform:skewX(-20deg);box-shadow:0 0 0 1px #fff4}
  .lk-bar b{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#ff9a3c,${t.main})}
  .lk-bar em{position:absolute;top:-2px;bottom:-2px;width:2px;background:#fff}
  .lk-mini{margin-left:auto;display:inline-flex;align-items:center;gap:3px;padding:1px 8px;border-radius:999px;border:1.5px solid ${t.main};background:${t.main}33;font-size:12px;white-space:nowrap}
  .lk-mini .lk-pips i{font-size:11px}.lk-bar.s{width:46px;min-width:46px;flex:0 0 auto;height:8px}
  .msx .v-ft .lk-sp{flex:0 0 auto;display:flex;align-items:center;justify-content:center;min-height:48px;min-width:84px;padding:0 10px;border-radius:14px;font-weight:900;font-size:12px;color:#fff;border:2px solid #fff8;background:linear-gradient(135deg,${t.main},${t.sub});box-shadow:0 0 10px ${t.glow};white-space:nowrap}
  `;
  const color = `
  .msx .v-band{border-color:${t.main}!important;box-shadow:0 0 0 1px ${t.main}66,0 0 14px ${t.glow}!important}
  .msx .v-p.main,.msx .v-ft button.go{background:linear-gradient(135deg,${t.main},${t.sub})!important;box-shadow:0 0 12px ${t.glow}!important}
  .msx .v-tr.sel .o{box-shadow:0 0 0 3px ${t.main},0 0 14px ${t.glow}!important}
  `;
  // A: 色の着せ替え(上の帯のふち・主なボタン・選んだ札の輪だけ。並びは変えない)+ゲージの細い帯
  if (plan === 'A') return base + color + `
  .lk-strip{background:linear-gradient(90deg,${t.deep},${t.main}bb);border:1px solid ${t.main}}
  `;
  // B: 額縁ごと替える(画面の地の模様・場面の色かぶせ・見出しに助手の名札)+ゲージとボタンの帯
  if (plan === 'B') return base + color + `
  .msx.v3{background:${t.bg},linear-gradient(180deg,${t.deep},#0f0c1d)!important;background-size:${t.bgSize},auto!important;box-shadow:inset 0 0 0 3px ${t.main}}
  .msx .v-scene::after{content:'';position:absolute;inset:0;background:${t.tint};pointer-events:none;z-index:2;border-radius:inherit}
  .lk-strip{background:linear-gradient(90deg,${t.main}40,${t.main}b0);border:1.5px solid ${t.main};box-shadow:0 0 12px ${t.glow}}
  .lk-name{position:absolute;left:8px;top:6px;z-index:5;display:flex;align-items:center;gap:4px;padding:2px 10px 2px 2px;border-radius:999px;background:${t.main};color:#fff;font-size:11px;font-weight:900;pointer-events:none}
  .lk-name img{width:22px;height:22px;border-radius:50%;background:#fff;object-fit:cover;object-position:50% 15%}
  `;
  // C: 助手が場面に立つ(立ち絵を子の横に・ゲージは助手の足もと・切り札は場面の右下の丸いボタン)+Bの地
  return base + color + `
  .msx.v3{background:${t.bg},linear-gradient(180deg,${t.deep},#0f0c1d)!important;background-size:${t.bgSize},auto!important;box-shadow:inset 0 0 0 3px ${t.main}}
  .msx .v-scene::after{content:'';position:absolute;inset:0;background:${t.tint};pointer-events:none;z-index:2;border-radius:inherit}
  .lk-stand{position:absolute;right:2%;bottom:6px;height:72%;max-height:300px;z-index:3;pointer-events:none;filter:drop-shadow(0 4px 6px #0009)}
  .lk-strip.c{position:absolute;left:8px;bottom:8px;margin:0;z-index:6;background:#000b;border:1.5px solid ${t.main};max-width:62%}
  .lk-fab{position:absolute;right:10px;bottom:10px;z-index:7;width:60px;height:60px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;font-size:20px;line-height:1;color:#fff;font-weight:900;border:2px solid #fff;background:linear-gradient(135deg,${t.main},${t.sub});box-shadow:0 0 14px ${t.glow}}
  .lk-fab small{font-size:10px;margin-top:2px}
  `;
};
// 見本を差し込む(ページの中)
const inject = async (page, plan, aid, screen, wear) => {
  const t = THEME[aid];
  await page.evaluate(({ cssText, gauge, mini, plan, t, screen, wear }) => {
    document.querySelectorAll('.lk-x').forEach((x) => x.remove());
    const st = document.createElement('style'); st.className = 'lk-x'; st.textContent = cssText; document.head.appendChild(st);
    const root = document.querySelector('.msx');
    if (!root) return;
    const band = root.querySelector('.v-band');
    const scene = root.querySelector('.v-scene');
    if (scene && getComputedStyle(scene).position === 'static') scene.style.position = 'relative';
    const small = window.innerHeight < 640; // 低い画面(320×568など)は場面が小さいので立ち絵を出さない(案Bと同じ形に落とす)
    if (plan === 'C' && scene && !small) {
      // 立ち絵(着替えに合わせる: stand-<服>/<助手>_<表情>.webp)
      const im = document.createElement('img'); im.className = 'lk-stand lk-x'; im.src = `images/assistant/stand-${wear}/${t.img}_happy.webp`; scene.appendChild(im);
      const strip = document.createElement('div'); strip.className = 'lk-strip c lk-x'; strip.innerHTML = gauge; scene.appendChild(strip);
      if (screen === 'train') {
        // トレーニングの札の画面: 下は「タッグ・上がる量」の箱、右上は仲間の札。ゲージは左上・立ち絵は箱の上で小さめ・切り札は箱のすぐ上の右
        const fx = scene.querySelector('.v-fx'); const fxH = fx ? fx.getBoundingClientRect().height + 14 : 70;
        strip.style.bottom = 'auto'; strip.style.top = '8px'; strip.style.maxWidth = '52%';
        im.style.bottom = `${fxH}px`; im.style.height = '44%'; im.style.right = '18%';
        const f = document.createElement('div'); f.className = 'lk-fab lk-x'; f.innerHTML = `${t.icon}<small>${t.btn.split(' ')[1]}</small>`; f.style.bottom = `${fxH}px`; scene.appendChild(f);
      }
      return;
    }
    const b3 = root.querySelector('.v-b3');
    if ((plan === 'A' || small) && b3) { const m = document.createElement('span'); m.className = 'lk-mini lk-x'; m.innerHTML = mini; b3.appendChild(m); }
    else { const strip = document.createElement('div'); strip.className = 'lk-strip lk-x'; strip.innerHTML = gauge; if (band) band.after(strip); }
    // 切り札のボタンは下のボタンの列へ(主なボタンの左・高さ48px)。帯は見るだけ(押さない)なので32pxに抑える
    const ft = root.querySelector('.v-ft');
    if (screen === 'train' && ft) { const b = document.createElement('button'); b.type = 'button'; b.className = 'lk-sp lk-x'; b.textContent = t.btn; ft.style.display = 'flex'; ft.style.gap = '6px'; ft.prepend(b); }
    if (plan === 'B' && scene) {
      const tag = document.createElement('div'); tag.className = 'lk-name lk-x';
      tag.innerHTML = `<img src="images/assistant/face/${t.img}_normal.PNG" alt="">${t.icon} ${t.name}の特訓`; scene.appendChild(tag);
    }
  }, { cssText: css(plan, t), gauge: gaugeHtml(aid), mini: miniHtml(aid), plan, t, screen, wear });
  await page.waitForTimeout(400);
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const port = server.address().port;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const sizes = [[390, 844, ''], [320, 568, '-s320']];
  fs.mkdirSync(OUT, { recursive: true });
  const report = [];
  try {
    for (const [w, h, tag] of sizes) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (r) => r.abort());
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      await page.addInitScript(() => { try { localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: { open: 1, firstend: 1, prep: 1, team: 1, bring: 1, turn: 1, train: 1, result: 1, rest: 1, shugyo: 1, cup: 1, match: 1, rematch: 1, event: 1, awake: 1, retire: 1, scn: 1 } })); } catch (e) {} });
      await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => typeof MonheroSuccessScreen === 'function' && typeof msxLoad === 'function', undefined, { timeout: 90000 });
      for (const aid of ['mua', 'atsu', 'kiki']) {
        for (const screen of ['home', 'train']) {
          for (const [plan, wear] of [['now', 'normal'], ['A', 'normal'], ['B', 'normal'], ['C', 'normal'], ['C', 'santa']]) {
            if (wear !== 'normal' && (screen !== 'home' || tag)) continue; // 着替えの見本は縦390のホームだけ
            await page.evaluate(async ({ aid, mk }) => {
              // eslint-disable-next-line no-new-func
              const make = new Function(`return (${mk})`)();
              if (window.__msxRoot) { window.__msxRoot.unmount(); window.__msxRoot = null; }
              document.querySelectorAll('.lk-x').forEach((x) => x.remove());
              const run = await make(aid); localStorage.setItem(MSX_KEYS.run, JSON.stringify(run)); // eslint-disable-line no-undef
              const el = document.getElementById('msx-shot') || Object.assign(document.createElement('div'), { id: 'msx-shot' });
              document.body.appendChild(el);
              window.__msxRoot = ReactDOM.createRoot(el);
              window.__msxRoot.render(React.createElement(MonheroSuccessScreen, { onClose() {}, callNameOf: () => 'けんささん', bondLvOf: () => 4, debug: false }));
            }, { aid, mk: makeRun.toString() });
            await page.waitForSelector('[data-msx-view="home"]', { timeout: 30000 });
            const clickRe = (src) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText || '') && !x.disabled); if (b) b.click(); return !!b; }, src);
            await clickRe('続きから'); await page.waitForTimeout(700);
            if (screen === 'train') { await clickRe('^💪 トレーニング'); await page.waitForTimeout(700); }
            if (plan !== 'now') await inject(page, plan, aid, screen, wear);
            // 見張り: 横にはみ出さない・小物の帯の高さ 44px 以上・帯の字 10px 以上
            const m = await page.evaluate(() => {
              const sw = document.documentElement.scrollWidth; const iw = window.innerWidth;
              const st = document.querySelector('.lk-strip'); const r = st && st.getBoundingClientRect();
              const mi = document.querySelector('.lk-mini'); const mir = mi && mi.getBoundingClientRect(); const b3r = mi && mi.parentElement.getBoundingClientRect();
              const sp = document.querySelector('.lk-sp'); const spr = sp && sp.getBoundingClientRect();
              const sc = document.querySelector('.msx .v-scene'); const scH = sc ? Math.round(sc.getBoundingClientRect().height) : null;
              const fab = document.querySelector('.lk-fab'); const fr = fab && fab.getBoundingClientRect();
              const fs2 = st ? Math.min(...[...st.querySelectorAll('span')].map((x) => parseFloat(getComputedStyle(x).fontSize))) : null;
              return { hscroll: sw > iw + 1, stripH: r ? Math.round(r.height) : null, stripW: r ? Math.round(r.right) : null, minFont: fs2, iw, fab: fr ? Math.round(Math.min(fr.width, fr.height)) : null, miniOver: mir ? mir.right > window.innerWidth - 4 : false, sp: spr ? Math.round(Math.min(spr.width, spr.height)) : null, scH };
            });
            report.push({ aid, screen, plan, size: `${w}x${h}`, ...m });
            await page.screenshot({ path: path.join(OUT, `${aid}-${screen}-${plan}${wear !== 'normal' ? `-${wear}` : ''}${tag}.png`) });
          }
        }
      }
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  let ng = 0;
  for (const r of report) {
    const bad = r.hscroll || (r.stripH != null && r.stripH < 30) || (r.sp != null && r.sp < 44) || r.miniOver || (r.minFont != null && r.minFont < 10) || (r.stripW != null && r.stripW > r.iw) || (r.fab != null && r.fab < 44);
    if (bad) { ng++; console.log('NG:', JSON.stringify(r)); }
  }
  for (const r of report.filter((x) => x.screen === 'home' && x.aid === 'kiki')) console.log(`  場面の高さ ${r.size} ${r.plan}: ${r.scH}px`);
  fs.writeFileSync(path.join(OUT, '_measure.json'), JSON.stringify(report, null, 1));
  console.log(`撮った止め絵: ${report.length} 枚 → ${path.relative(ROOT, OUT)}`);
  if (errors.length) console.log('ページのエラー:', errors.slice(0, 3).join(' / '));
  console.log(ng || errors.length ? `NG monsuc-aid-look-shoot: ${ng + errors.length} 件` : 'OK monsuc-aid-look-shoot: 横のはみ出しなし・押せる物は44px以上・字は10px以上');
  process.exit(ng || errors.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

#!/usr/bin/env node
// 「綴じた結末」(事件簿のエンドの一覧)の見た目の案 v3 を作って撮る(台帳 r1126-112 追記4・追記5・追記6)。案だけで、ゲームには入れない。
//   v2 からの変更(社長「縦長表示で見づらいし下まで遠い。戻るも1番下だし。名称も」):
//     ・57個でもスクロールせずに1画面で見渡せる詰め方(案1 種類ごとの札を小さな頁に・案2 背表紙の棚)
//     ・「戻る」は上に固定(どこを見ていてもすぐ押せる)
//     ・題・入口は「綴じた結末」
//   結末の種類・数・分かれ道は本物の台本から取る。名前はネタバレになるので仮の文。
// 使い方: node tools/novel/xmas-novel-end-proposal-v3.js [出力ディレクトリ(既定 docs/progress/xmas-novel/end-history-proposal-v2)]
//   今の画面の長さ(比べる数)は、今の一覧を 390×844 で開いて測った値(57個・12個を見た所で 5039px)を下の NOW_PX に置いている
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/progress/xmas-novel/end-history-proposal-v2'));
const NOW_PX = 5039;
const VW = 390;
const VH = 844;
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const KINDS = { good: ['真グッド', '#f5d27a'], normal: ['ノーマルグッド', '#b9c7e6'], bad: ['バッドエンド', '#e07a7a'], another: ['偽りエンド', '#e8a95b'], forced: ['強制バッド', '#d0404a'], accuse: ['名指しエンド', '#a78bd8'], unsolved: ['迷宮入り', '#8fa3c8'], truebad: ['真相のその先', '#8fd0e6'], omake: ['おまけ', '#7fd6a8'], pov: ['視点の編', '#b6c98f'], ifroute: ['もしも', '#d9a7c7'] };
const ORDER = ['真グッド', 'ノーマルグッド', 'バッドエンド', '偽りエンド', '強制バッド', '名指しエンド', '迷宮入り', '真相のその先', 'おまけ', '視点の編', 'もしも'];
// 棚(大きな分け方): 本編 / 視点の編(真エンドのあと・人ごとの編) / もしもの道(しおりで開く話)
const shelfOf = (s) => (s.ending.kind === 'pov' ? 'pov' : s.ending.kind === 'ifroute' ? 'if' : 'main');
const SHELVES = [['main', '本　編'], ['pov', '視点の編'], ['if', 'もしもの道']];
const ends = ctx.S.scenes.filter((s) => s.ending).map((s) => {
  const k = KINDS[s.ending.kind] || KINDS.normal;
  const label = s.ending.label || k[0];
  return { id: s.ending.id || s.id, label, tone: (KINDS[s.ending.kind] || k)[1], shelf: shelfOf(s) };
}).sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label));
// 見本の進み具合: 真エンドまで読んで、寄り道を少し(12個)。今の画面を測ったときと同じ物
const SEEN = new Set(['END-G', 'END-N', 'END-A2', 'END-X1', 'END-X2', 'END-X6', 'END-M1', 'END-M4', 'END-O', 'END-PD1', 'END-PM1', 'END-I3']);
ends.forEach((e) => { e.seen = SEEN.has(e.id); });
const total = ends.length;
const seen = ends.filter((e) => e.seen).length;
const NAME = '（エンドの名前）';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const groupsOf = (shelf) => ORDER.map((label) => ({ label, list: ends.filter((e) => e.shelf === shelf && e.label === label) })).filter((g) => g.list.length);

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{--ink:#030304;--bone:#e2d9c4;--bone2:#a59c87;--dim:#6b6150;--red:#6d0b12;--red2:#a3161f}
html,body{height:100%}
body{background:radial-gradient(90% 60% at 50% 20%,#1a1310,#030304 70%);color:var(--bone);font-family:"Noto Sans JP","Hiragino Sans",sans-serif;overflow:hidden}
body.read{background:#000 url(read-bg.jpg) top center/390px auto no-repeat}
.serif{font-family:"Noto Serif JP","Hiragino Mincho ProN",serif}
.scr{position:absolute;inset:0;display:flex;flex-direction:column;background:radial-gradient(90% 60% at 50% 20%,#1a1310,#030304 70%)}
body.read .scr{top:34px;border-radius:16px 16px 0 0;box-shadow:0 -1px 0 1px rgba(109,11,18,.8),0 -12px 30px rgba(0,0,0,.8)}
body.read::before{content:"";position:absolute;inset:0;background:rgba(0,0,0,.55)}
.bar{flex:none;padding:10px 12px 8px;background:linear-gradient(#0b0807 80%,rgba(11,8,7,0));position:relative;z-index:2}
.row1{display:flex;align-items:center;gap:8px}
.back{flex:none;display:flex;align-items:center;gap:4px;min-width:44px;height:44px;padding:0 12px 0 8px;border-radius:8px;background:rgba(6,4,4,.85);box-shadow:0 0 0 1px rgba(163,22,31,.8);color:var(--bone);font-size:14px;font-weight:700;border:0}
.back b{font-size:20px;line-height:1;margin-top:-2px}
.title{flex:1;text-align:center;font-size:22px;font-weight:900;letter-spacing:.2em;text-shadow:0 0 1px rgba(163,22,31,.85),0 2px 6px rgba(109,11,18,.8)}
.spine{position:relative;width:20px;height:44px;overflow:hidden;background:linear-gradient(90deg,#2a221c,#3a2f26 45%,#221b16);box-shadow:0 0 0 1px rgba(165,156,135,.35),2px 2px 4px rgba(0,0,0,.6);flex:none}
.spine .ink{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(180deg,rgba(163,22,31,.75),var(--red) 40%,#3a0508)}
.spine .band{position:absolute;left:0;right:0;height:1px;background:rgba(226,217,196,.35)}
.sub{margin-top:6px;display:flex;align-items:center;gap:8px;font-size:12px;letter-spacing:.12em;color:var(--bone2)}
.sub .line{flex:1;height:1px;background:linear-gradient(90deg,var(--red2),transparent)}
.sub .note{font-size:10px;letter-spacing:.05em;color:var(--dim)}
.body{flex:1;min-height:0;overflow-y:auto;padding:2px 16px 16px}
`;
const spine = (r, w, h) => `<span class="spine"${w ? ` style="width:${w}px;height:${h}px"` : ''}><span class="ink" style="height:${Math.round(r * 100)}%"></span><span class="band" style="top:6px"></span><span class="band" style="bottom:6px"></span></span>`;
// 上の段(固定): 戻る・題・背表紙・数。read=true … 読んでいる途中に開いた時(戻ると読んでいた行へ)
const bar = (read) => `<div class="bar"><div class="row1"><button class="back"><b>‹</b>${read ? '読んでいた所へ' : '戻る'}</button><div class="serif title">綴じた結末</div>${spine(seen / total)}</div>
<div class="sub serif"><span>${total}のうち ${seen}を綴じた</span><span class="line"></span><span class="note">${read ? '閉じると続きから' : '綴じた頁を押すと開く'}</span></div></div>`;

// 結末を押したときの窓(飛ぶ前の確かめ): 分かれ道へ飛ぶ(地図の ↺ と同じ読み直し)/ 結末だけ見返す / やめる
const FILE_CSS = `
.sheet{position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.74);display:flex;align-items:center;justify-content:center;padding:16px}
.file{position:relative;width:100%;max-width:358px;padding:22px 18px 16px 30px;background:linear-gradient(180deg,#1d1612,#0e0b09);box-shadow:0 0 0 1px rgba(109,11,18,.7),0 24px 50px rgba(0,0,0,.7)}
.file::before{content:"";position:absolute;left:0;top:0;bottom:0;width:12px;background:linear-gradient(90deg,#4a0a10,#7a1018)}
.file .k{font-size:12px;letter-spacing:.3em}
.file .nm{margin:6px 0 4px;font-size:22px;font-weight:900}
.file .at{font-size:11px;color:var(--bone2)}
.file .stamp{position:absolute;right:16px;top:14px;padding:2px 8px;border:2px solid var(--red);color:var(--red2);font-weight:900;transform:rotate(-8deg)}
.file .fork{margin-top:12px;padding:8px 10px;font-size:12px;line-height:1.65;color:var(--bone);background:rgba(0,0,0,.4);box-shadow:inset 2px 0 0 var(--red2)}
.file .fork small{display:block;margin-top:4px;font-size:10.5px;color:var(--bone2)}
.file .where{display:flex;align-items:center;gap:8px;font-weight:700}
.file .mk{width:18px;height:18px;transform:rotate(45deg) scale(.8);background:#7a1f28;border:2px solid #f0a0a0;border-radius:3px;flex:none}
.file .btn{display:block;margin-top:10px;width:100%;min-height:46px;border:0;border-radius:6px;background:var(--red);color:var(--bone);font-size:15px;font-weight:700}
.file .btn.sub{margin-top:8px;background:rgba(6,4,4,.82);box-shadow:0 0 0 1px rgba(109,11,18,.75)}
.file .btn.lite{margin-top:6px;min-height:40px;background:none;color:var(--bone2);font-size:13px}
.tap{position:absolute;z-index:4;width:46px;height:46px;border-radius:50%;box-shadow:0 0 0 3px rgba(255,255,255,.85),0 0 18px 6px rgba(255,90,90,.7)}
`;
const fileSheet = (e) => `<div class="sheet"><div class="file"><span class="serif stamp">綴</span><div class="serif k" style="color:${e.tone}">${esc(e.label)}</div><div class="serif nm">「${NAME.replace(/[（）]/g, '')}」</div><div class="at">2026/12/03 21:15 に綴じた</div>
<div class="fork"><div class="where"><span class="mk"></span>第二章の分かれ道(行動の選択)</div><small>この結末へ分かれる直前から読み直します。手がかり帳・登場人物パネルはその時のまま。いまの続きは残り、見取り図の「読み直す前の続きへ戻る」で戻れます</small></div>
<button class="btn serif">分かれ道へ飛ぶ</button><button class="btn sub">結末だけ見返す</button><button class="btn lite">やめる</button></div></div>`;
const page = (title, css, read, inner, open) => `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${BASE_CSS}${css}${FILE_CSS}</style></head><body${read ? ' class="read"' : ''}><div class="scr">${bar(read)}<div class="body">${inner}</div>${open ? fileSheet(open) : ''}</div></body></html>`;
const pick = ends.find((e) => e.seen && e.label === '強制バッド');

// 案1 種類ごとの札(小さな頁を種類ごとに束ねる)。veil=true … まだ1つも綴じていない種類は名前も数も伏せる
const PLAN1_CSS = `
.shelfh{display:flex;align-items:center;gap:8px;margin:10px 0 4px;font-size:13px;font-weight:900;letter-spacing:.3em}
.shelfh .n{margin-left:auto;font-size:11px;letter-spacing:.08em;color:var(--bone2);font-weight:700}
.shelfh::after{content:"";order:2;flex:1;height:1px;background:rgba(109,11,18,.55)}
.shelfh .n{order:3}
.bundles{display:flex;flex-wrap:wrap;gap:6px 12px}
.bd{display:flex;flex-direction:column;gap:3px}
.bd .cap{display:flex;align-items:center;gap:4px;font-size:10.5px;font-weight:900;letter-spacing:.04em;white-space:nowrap}
.bd .cap i{width:6px;height:6px;border-radius:50%;flex:none}
.bd .cap span{color:var(--bone2);font-weight:700;margin-left:2px}
.pg{display:flex;flex-wrap:wrap;gap:4px;max-width:358px}
.p{position:relative;width:32px;height:42px;border-radius:1px}
.p.s{background:linear-gradient(160deg,#5a0c13,#7a1018 50%,#3a0508);box-shadow:0 0 0 1px rgba(0,0,0,.7),inset 0 3px 0 var(--k),2px 3px 5px rgba(0,0,0,.6)}
.p.s::after{content:"綴";position:absolute;right:3px;bottom:3px;font-size:10px;font-weight:900;color:#f0c8c0;border:1px solid rgba(240,200,192,.7);padding:0 1px;line-height:1.1;transform:rotate(-8deg)}
.p.s::before{content:"";position:absolute;left:4px;top:8px;bottom:6px;width:1px;background:rgba(226,217,196,.35)}
.p.u{background:linear-gradient(180deg,#1a1511,#0d0a08);box-shadow:0 0 0 1px rgba(165,156,135,.16)}
.p.u::after{content:"";position:absolute;left:7px;right:7px;top:14px;height:1px;background:rgba(165,156,135,.13);box-shadow:0 6px 0 rgba(165,156,135,.1),0 12px 0 rgba(165,156,135,.08)}
.legend{margin-top:10px;display:flex;gap:14px;font-size:10.5px;color:var(--bone2);align-items:center}
.legend .p{width:16px;height:21px}.legend .p.s::after{display:none}
`;
const plan1Inner = (veil) => SHELVES.map(([sh, name]) => {
  const all = ends.filter((e) => e.shelf === sh);
  return `<div class="serif shelfh"><span>${name}</span><span class="n">${all.filter((e) => e.seen).length} / ${all.length}</span></div><div class="bundles">${groupsOf(sh).map((g) => {
    const n = g.list.filter((e) => e.seen).length;
    const hide = veil && n === 0;
    return `<div class="bd"><div class="cap serif"><i style="background:${hide ? '#3a322a' : g.list[0].tone}"></i>${hide ? '<b style="color:#6b6150;letter-spacing:.2em">？？？</b>' : `${esc(g.label)}<span>${n}/${g.list.length}</span>`}</div><div class="pg">${g.list.map((e) => `<div class="p ${e.seen ? 's' : 'u'}" style="--k:${e.tone}"></div>`).join('')}</div></div>`;
  }).join('')}</div>`;
}).join('') + `<div class="legend"><span style="display:flex;align-items:center;gap:5px"><span class="p s" style="--k:#a3161f"></span>綴じた(押すと開く)</span><span style="display:flex;align-items:center;gap:5px"><span class="p u"></span>まだ白紙</span></div>`;
const plan1 = (veil, read, open) => page('綴じた結末 案1', PLAN1_CSS, read, plan1Inner(veil), open);

// 案2 事件ファイルの棚: 綴じた結末は背表紙が赤く染まり、背に名前(縦書き)。まだの背は暗い茶で名前なし(種類も出ない)
const PLAN2_CSS = `
.plate{display:inline-flex;gap:10px;align-items:center;margin:8px 0 3px;padding:2px 10px;font-size:11px;letter-spacing:.3em;color:var(--bone2);background:#18120f;box-shadow:0 0 0 1px rgba(109,11,18,.5)}
.plate b{letter-spacing:.06em;font-weight:700;color:var(--dim)}
.shelf{display:flex;gap:3px;align-items:flex-end;padding:6px 2px 0;height:146px;border-bottom:10px solid #2a1d14;box-shadow:0 9px 10px -6px rgba(0,0,0,.85);background:linear-gradient(180deg,rgba(0,0,0,0),rgba(0,0,0,.5))}
.shelf .gap{width:6px;flex:none}
.bk{position:relative;flex:1;min-width:0;height:134px;border-radius:2px 2px 0 0;display:flex;flex-direction:column;align-items:center;box-shadow:inset -3px 0 4px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.65)}
.bk:nth-child(3n){height:126px}.bk:nth-child(4n+1){height:138px}.bk:nth-child(5n+2){height:130px}
.bk .v{writing-mode:vertical-rl;margin-top:11px;font-size:11px;font-weight:900;letter-spacing:0;line-height:1;white-space:nowrap;overflow:hidden;flex:none;height:104px}
.bk .foot{position:absolute;left:2px;right:2px;bottom:7px;height:1px;background:rgba(226,217,196,.3)}
.bk.s{background:linear-gradient(90deg,#4a0a10,#86121c 45%,#3a0508);color:var(--bone)}
.bk.s .cap{position:absolute;left:0;right:0;top:0;height:5px;background:var(--tone)}
.bk.u{background:linear-gradient(90deg,#221a15,#30261f 45%,#1c1511)}
.bk.u .rule{position:absolute;left:30%;right:30%;top:14px;height:1px;background:rgba(165,156,135,.18)}
`;
const plan2Inner = (veil) => SHELVES.map(([sh, name]) => {
  const all = ends.filter((e) => e.shelf === sh);
  const n = all.filter((e) => e.seen).length;
  const hide = veil && n === 0;
  const per = sh === 'main' ? 15 : 15;
  const rows = []; for (let i = 0; i < all.length; i += per) rows.push(all.slice(i, i + per));
  return `<div class="plate serif">${hide ? '？？？の棚' : `${name.replace('　', '')}の棚`}<b>${hide ? '' : `${n} / ${all.length}`}</b></div>${rows.map((r) => `<div class="shelf">${r.map((e, i) => {
    const gap = sh === 'pov' && i && i % 2 === 0 ? '<span class="gap"></span>' : '';
    return gap + (e.seen ? `<div class="bk s" style="--tone:${e.tone}"><span class="cap"></span><span class="serif v">エンドの名前</span><span class="foot"></span></div>` : '<div class="bk u"><span class="rule"></span><span class="foot"></span></div>');
  }).join('')}</div>`).join('')}`;
}).join('');
const plan2 = (veil, read, open) => page('綴じた結末 案2', PLAN2_CSS, read, plan2Inner(veil), open);

fs.mkdirSync(OUT, { recursive: true });
const P = 'v3-';
const pages = {
  [`${P}plan1-title.html`]: plan1(false, false), [`${P}plan1-read.html`]: plan1(false, true), [`${P}plan1-jump.html`]: plan1(false, true, pick),
  [`${P}plan1v-title.html`]: plan1(true, false), [`${P}plan1v-read.html`]: plan1(true, true), [`${P}plan1v-jump.html`]: plan1(true, true, pick),
  [`${P}plan2-title.html`]: plan2(false, false), [`${P}plan2-read.html`]: plan2(false, true), [`${P}plan2-jump.html`]: plan2(false, true, pick),
};
Object.entries(pages).forEach(([f, h]) => fs.writeFileSync(path.join(OUT, f), h));

(async () => {
  let pw; try { pw = require('playwright'); } catch (e) { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
  const browser = await pw.chromium.launch();
  const len = {};
  for (const f of Object.keys(pages)) {
    const pg = await (await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2 })).newPage();
    await pg.goto(`file://${path.join(OUT, f)}`);
    await pg.waitForTimeout(250);
    // 中身の長さ(上の段を含む)。1画面に収まっているかを測る
    const h = await pg.evaluate(() => { const b = document.querySelector('.body'); const last = b.lastElementChild; return Math.round(last.getBoundingClientRect().bottom - b.getBoundingClientRect().top + b.scrollTop + document.querySelector('.bar').getBoundingClientRect().bottom + 16); });
    len[f] = h;
    await pg.screenshot({ path: path.join(OUT, f.replace('.html', '.jpg')), type: 'jpeg', quality: 84 });
    await pg.context().close();
  }
  // 比べ絵: 今(6画面ぶん)と案1・案2 を同じ縮尺で縦に並べる
  const s = 0.32;
  const col = (label, img, h, note, skip = 0) => `<div style="width:${Math.round(VW * s)}px"><div style="font:700 13px sans-serif;color:#eee;margin-bottom:6px;white-space:nowrap">${label}</div><div style="position:relative;width:${Math.round(VW * s)}px;height:${Math.round(h * s)}px;background:url(${img}) 0 -${Math.round(skip * s)}px/100% auto no-repeat #111;box-shadow:0 0 0 1px #555">${Array.from({ length: Math.floor(h / VH) }, (_, i) => `<div style="position:absolute;left:-6px;right:-6px;top:${Math.round((i + 1) * VH * s)}px;border-top:1px dashed #f66"></div>`).join('')}</div><div style="font:700 12px sans-serif;color:#f6c;margin-top:6px">${note}</div></div>`;
  const cmp = `<!doctype html><html><body style="margin:0;background:#2a2a2e;padding:18px;display:flex;gap:26px;align-items:flex-start">
${col('今', 'now-full.jpg', NOW_PX, `縦 ${NOW_PX}px・約${(NOW_PX / VH).toFixed(1)}画面`)}
${col('案1 種類ごとの札', `${P}plan1-title.jpg`, VH, `縦 ${len[`${P}plan1-title.html`]}px・1画面に収まる`)}
${col('案2 事件ファイルの棚', `${P}plan2-title.jpg`, VH, `縦 ${len[`${P}plan2-title.html`]}px・1画面に収まる`)}
<div style="font:13px/1.8 sans-serif;color:#ddd;max-width:260px">赤い点線 = 1画面(390×844)の区切り。<br>結末57個・12個を綴じた所で比べた。<br>「戻る」は 今=一番下(約${(NOW_PX / VH).toFixed(1)}画面先)、案1・案2=上に固定。</div></body></html>`;
  fs.writeFileSync(path.join(OUT, `${P}compare.html`), cmp);
  if (!fs.existsSync(path.join(OUT, 'now-full.jpg'))) console.log('注意: now-full.jpg(今の画面の全体)が無い。比べ絵の左が空になる');
  const pg = await (await browser.newContext({ viewport: { width: 900, height: 600 }, deviceScaleFactor: 2 })).newPage();
  await pg.goto(`file://${path.join(OUT, `${P}compare.html`)}`);
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: path.join(OUT, `${P}compare-length.jpg`), type: 'jpeg', quality: 80, fullPage: true });
  await browser.close();
  Object.entries(len).forEach(([f, h]) => console.log(`${f}: 縦 ${h}px(${h <= VH ? '1画面に収まる' : `約${(h / VH).toFixed(2)}画面`})`));
  console.log(`結末 ${total} 個(見本は ${seen} 個を綴じた所)・今の画面 ${NOW_PX}px(約${(NOW_PX / VH).toFixed(1)}画面)`);
})();

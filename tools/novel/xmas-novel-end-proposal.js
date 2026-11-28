#!/usr/bin/env node
// 「綴じた結末」(事件簿のエンドの一覧)の見た目の案 v2 を作って撮る(台帳 r1126-112 追記4・追記5)。案だけで、ゲームには入れない。
//   結末の種類と数は本物の台本から取る。名前はネタバレになるので仮の文。
// 使い方: node tools/novel/xmas-novel-end-proposal.js [出力ディレクトリ(既定 docs/progress/xmas-novel/end-history-proposal-v2)]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/progress/xmas-novel/end-history-proposal-v2'));
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const KINDS = { good: ['真グッド', '#f5d27a'], normal: ['ノーマルグッド', '#b9c7e6'], bad: ['バッドエンド', '#e07a7a'], another: ['偽りエンド', '#e8a95b'], forced: ['強制バッド', '#b0303a'], accuse: ['名指しエンド', '#a78bd8'], unsolved: ['迷宮入り', '#8fa3c8'], truebad: ['真相のその先', '#8fd0e6'], omake: ['おまけ', '#7fd6a8'], pov: ['視点の編', '#b6c98f'], detective: ['助手の解決', '#f0c4a0'], ifroute: ['もしも', '#d9a7c7'] };
const ORDER = ['真グッド', 'ノーマルグッド', 'バッドエンド', '偽りエンド', '強制バッド', '名指しエンド', '迷宮入り', '真相のその先', 'おまけ', '視点の編', 'もしも'];
const AFTER = new Set(['視点の編', 'もしも']); // 真エンドのあとに開く物
const ends = ctx.S.scenes.filter((s) => s.ending).map((s) => { const k = KINDS[s.ending.kind] || KINDS.normal; return { id: s.ending.id || s.id, label: s.ending.label || k[0], tone: KINDS[s.ending.kind] ? k[1] : '#b9c7e6' }; });
const groups = ORDER.map((label) => ({ label, after: AFTER.has(label), list: ends.filter((e) => e.label === label) })).filter((g) => g.list.length);
// 見本の進み具合: 真エンドまで読んで、寄り道を少し(12個)
const SEEN_PER = { 真グッド: 1, ノーマルグッド: 1, 偽りエンド: 1, 強制バッド: 3, 名指しエンド: 2, おまけ: 1, 視点の編: 2, もしも: 1 };
groups.forEach((g) => g.list.forEach((e, i) => { e.seen = i < (SEEN_PER[g.label] || 0); }));
const total = ends.length;
const seen = ends.filter((e) => e.seen).length;
const NAME = '（エンドの名前）';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
:root{--ink:#030304;--paper:#120e0b;--bone:#e2d9c4;--bone2:#a59c87;--red:#6d0b12;--red2:#a3161f}
body{background:radial-gradient(90% 60% at 50% 20%,#1a1310,#030304 70%);color:var(--bone);font-family:"Noto Sans JP","Hiragino Sans",sans-serif;min-height:100vh}
.serif{font-family:"Noto Serif JP","Hiragino Mincho ProN",serif}
.wrap{max-width:440px;margin:0 auto;padding:64px 16px 32px;position:relative}
.top{position:absolute;right:12px;top:12px;width:40px;height:40px;border-radius:8px;box-shadow:0 0 0 1px rgba(109,11,18,.75);display:grid;place-items:center;color:var(--bone)}
.head{display:flex;align-items:flex-end;gap:14px;justify-content:center}
.title{font-size:22px;font-weight:900;letter-spacing:.2em;text-shadow:0 0 1px rgba(163,22,31,.85),0 2px 6px rgba(109,11,18,.8)}
.sub{margin-top:4px;font-size:12px;letter-spacing:.15em;color:var(--bone2);text-align:center}
.rule{height:1px;margin:12px 0 10px;background:linear-gradient(90deg,transparent,var(--red2),transparent)}
.spine{position:relative;width:22px;height:54px;overflow:hidden;background:linear-gradient(90deg,#2a221c,#3a2f26 45%,#221b16);box-shadow:0 0 0 1px rgba(165,156,135,.35),2px 2px 4px rgba(0,0,0,.6);flex:none}
.spine .ink{position:absolute;left:0;right:0;bottom:0;background:linear-gradient(180deg,rgba(163,22,31,.75),var(--red) 40%,#3a0508)}
.spine .band{position:absolute;left:0;right:0;height:1px;background:rgba(226,217,196,.35)}
.back{margin-top:18px;width:100%;min-height:44px;border-radius:6px;background:rgba(6,4,4,.82);box-shadow:0 0 0 1px rgba(109,11,18,.75);color:var(--bone);font-size:15px;font-weight:700;border:0}
`;
const spine = (r) => `<span class="spine"><span class="ink" style="height:${Math.round(r * 100)}%"></span><span class="band" style="top:7px"></span><span class="band" style="bottom:7px"></span></span>`;
// 綴じた結末を押したときの窓: 見返す・分かれ道へ飛ぶ(地図の ↺ と同じ読み直し・r1126-112 追記6)
const FILE_CSS = `
.sheet{position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px}
.file{position:relative;width:100%;max-width:360px;padding:26px 22px 20px 34px;background:linear-gradient(180deg,#1d1612,#0e0b09);box-shadow:0 0 0 1px rgba(109,11,18,.6),0 24px 50px rgba(0,0,0,.7)}
.file::before{content:"";position:absolute;left:0;top:0;bottom:0;width:14px;background:linear-gradient(90deg,#4a0a10,#7a1018)}
.file .k{font-size:12px;letter-spacing:.3em}
.file .nm{margin:8px 0 6px;font-size:22px;font-weight:900}
.file .at{font-size:11px;color:var(--bone2)}
.file .stamp{position:absolute;right:16px;top:16px;padding:2px 8px;border:2px solid var(--red);color:var(--red2);font-weight:900;transform:rotate(-8deg)}
.file .fork{margin-top:14px;padding:8px 10px;font-size:11px;line-height:1.6;color:var(--bone2);background:rgba(0,0,0,.35);box-shadow:inset 2px 0 0 var(--red2)}
.file .btn{margin-top:12px;width:100%;min-height:44px;border:0;border-radius:6px;background:var(--red);color:var(--bone);font-size:15px;font-weight:700}
.file .btn.sub{margin-top:8px;background:rgba(6,4,4,.82);box-shadow:0 0 0 1px rgba(109,11,18,.75)}
`;
const fileSheet = (e, back) => `<div class="sheet"><div class="file"><span class="serif stamp">綴</span><div class="serif k" style="color:${e.tone}">${esc(e.label)}</div><div class="serif nm">「${NAME.replace(/[（）]/g, '')}」</div><div class="at">2026/12/03 21:15 に綴じた</div><div class="fork">分かれ道 … 第5章。手がかり帳・登場人物パネルはその時のままで読み直せます。いま読んでいた続きにも戻れます</div><button class="btn serif">分かれ道へ飛ぶ</button><button class="btn sub serif">結末だけ見返す</button><button class="btn sub serif">${back}</button></div></div>`;
const header = `<div class="top">✕</div><div class="head"><div class="serif title">綴じた結末</div>${spine(seen / total)}</div><div class="serif sub">${total}のうち ${seen}を綴じた</div><div class="rule"></div>`;

// 案1 種類ごとの綴じ札。veil=true … まだ1つも見ていない種類は見出しも数も伏せる
const plan1 = (veil, open) => `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>綴じた結末 案1</title><style>${BASE_CSS}
.part{margin:18px 0 6px;font-size:11px;letter-spacing:.35em;color:var(--bone2)}
.kind{display:flex;align-items:center;gap:8px;margin:14px 0 8px;font-size:14px;font-weight:900}
.kind .dot{width:7px;height:7px;border-radius:50%}
.kind .n{margin-left:auto;font-size:11px;font-weight:700;color:var(--bone2);letter-spacing:.1em}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.card{position:relative;min-height:76px;padding:9px 10px 9px 22px;border-radius:2px;background:linear-gradient(180deg,#1d1612,#100c0a);box-shadow:0 0 0 1px rgba(109,11,18,.45),0 4px 10px rgba(0,0,0,.5)}
.card .holes{position:absolute;left:7px;top:12px;bottom:12px;width:5px;display:flex;flex-direction:column;justify-content:space-between}
.card .holes i{display:block;width:5px;height:5px;border-radius:50%;background:#050404;box-shadow:inset 0 0 0 1px rgba(165,156,135,.25)}
.card.seen .thread{position:absolute;left:9px;top:14px;bottom:14px;width:1.5px;background:var(--red2)}
.card .k{font-size:10px;font-weight:900;letter-spacing:.1em}
.card .nm{margin-top:3px;font-size:15px;font-weight:900;line-height:1.35}
.card .at{margin-top:3px;font-size:9px;color:var(--bone2)}
.card .stamp{position:absolute;right:6px;bottom:6px;padding:1px 4px;border:1.5px solid var(--red);color:var(--red2);font-size:10px;font-weight:900;transform:rotate(-8deg);opacity:.85}
.blank{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:8px}
.blank i{display:block;width:16px;height:22px;background:linear-gradient(180deg,#1a1511,#0d0a08);box-shadow:0 0 0 1px rgba(165,156,135,.18)}
.blank span{margin-left:6px;font-size:10px;letter-spacing:.2em;color:#6b6150}
.card.un{background:rgba(10,8,7,.6);box-shadow:0 0 0 1px rgba(109,11,18,.22)}
.card.un .nm{color:#4f4639;letter-spacing:.3em}
.card.un::after{content:"";position:absolute;left:30%;right:8%;top:58%;height:1px;background:linear-gradient(90deg,transparent,rgba(165,156,135,.18),transparent);transform:rotate(-9deg)}
${FILE_CSS}</style></head><body><div class="wrap">${header}
${['本編', '真エンドのあと'].map((part, pi) => `<div class="serif part">${part === '本編' ? '本　編' : '真エンドのあと'}</div>${groups.filter((g) => g.after === (pi === 1)).map((g) => {
  const n = g.list.filter((e) => e.seen).length;
  const hide = veil && n === 0;
  return `<div class="serif kind"><span class="dot" style="background:${hide ? '#4f4639' : g.list[0].tone}"></span><span style="color:${hide ? '#6b6150' : 'inherit'}">${hide ? '？？？' : esc(g.label)}</span><span class="n">${hide ? '' : `${n} / ${g.list.length}`}</span></div>${n ? `<div class="grid">${g.list.filter((e) => e.seen).map((e) => `<div class="card seen"><span class="holes"><i></i><i></i></span><span class="thread"></span><div class="serif k" style="color:${e.tone}">${esc(e.label)}</div><div class="serif nm">${NAME}</div><div class="at">2026/12/03 21:15</div><span class="serif stamp">綴</span></div>`).join('')}</div>` : ''}${g.list.length > n ? `<div class="blank">${g.list.filter((e) => !e.seen).map(() => '<i></i>').join('')}<span class="serif">まだ白紙</span></div>` : ''}`;
}).join('')}`).join('')}
<button class="back">${open ? '読んでいた所へ戻る' : '戻る'}</button></div>${open ? fileSheet(ends.find((e) => e.seen && e.label === '強制バッド'), '綴じた結末へ戻る') : ''}</body></html>`;

// 案2 事件ファイルの棚。綴じた物は背表紙が赤く染まる(起動画面の背表紙と同じ)。押すと調書が開く(open=true の見本)
const plan2 = (open) => {
  const shelf = (list, label) => {
    const rows = []; for (let i = 0; i < list.length; i += 8) rows.push(list.slice(i, i + 8));
    return `<div class="plate serif">${label}</div>${rows.map((r) => `<div class="shelf">${r.map((e) => e.seen
      ? `<div class="bk seen" style="--tone:${e.tone}"><span class="cap"></span><span class="serif v">${NAME.replace(/[（）]/g, '')}</span><span class="foot"></span></div>`
      : `<div class="bk un"><span class="serif v">？？？</span><span class="foot"></span></div>`).join('')}</div>`).join('')}`;
  };
  const main = ends.filter((e) => !AFTER.has(e.label)).sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label));
  const after = ends.filter((e) => AFTER.has(e.label)).sort((a, b) => ORDER.indexOf(a.label) - ORDER.indexOf(b.label));
  const pick = ends.find((e) => e.seen && e.label === '偽りエンド');
  return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>綴じた結末 案2</title><style>${BASE_CSS}
.plate{display:inline-block;margin:14px 0 6px;padding:2px 10px;font-size:11px;letter-spacing:.3em;color:var(--bone2);background:#18120f;box-shadow:0 0 0 1px rgba(109,11,18,.5)}
.shelf{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;align-items:end;padding:8px 4px 0;height:136px;border-bottom:9px solid #241a13;box-shadow:0 8px 10px -6px rgba(0,0,0,.8);background:linear-gradient(180deg,rgba(0,0,0,.0),rgba(0,0,0,.45))}
.bk{position:relative;height:118px;border-radius:2px 2px 0 0;display:flex;flex-direction:column;align-items:center;box-shadow:inset -3px 0 4px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.6)}
.bk:nth-child(3n){height:110px}.bk:nth-child(4n+1){height:124px}
.bk .v{writing-mode:vertical-rl;margin-top:16px;font-size:13px;font-weight:900;letter-spacing:.08em;line-height:1}
.bk .foot{position:absolute;left:3px;right:3px;bottom:8px;height:1px;background:rgba(226,217,196,.3)}
.bk.seen{background:linear-gradient(90deg,#4a0a10,#7a1018 45%,#3a0508);color:var(--bone)}
.bk.seen .cap{position:absolute;left:0;right:0;top:0;height:6px;background:var(--tone);opacity:.85}
.bk.un{background:linear-gradient(90deg,#221a15,#30261f 45%,#1c1511)}
.bk.un .v{color:#5a5042;letter-spacing:.2em}
.sheet{position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px}
.file{position:relative;width:100%;max-width:360px;padding:26px 22px 20px 34px;background:linear-gradient(180deg,#1d1612,#0e0b09);box-shadow:0 0 0 1px rgba(109,11,18,.6),0 24px 50px rgba(0,0,0,.7)}
.file::before{content:"";position:absolute;left:0;top:0;bottom:0;width:14px;background:linear-gradient(90deg,#4a0a10,#7a1018)}
.file .k{font-size:12px;letter-spacing:.3em}
.file .nm{margin:8px 0 6px;font-size:22px;font-weight:900}
.file .at{font-size:11px;color:var(--bone2)}
.file .stamp{position:absolute;right:16px;top:16px;padding:2px 8px;border:2px solid var(--red);color:var(--red2);font-weight:900;transform:rotate(-8deg)}
.file .btn{margin-top:16px;width:100%;min-height:44px;border:0;border-radius:6px;background:var(--red);color:var(--bone);font-size:15px;font-weight:700}
${FILE_CSS}</style></head><body><div class="wrap">${header}${shelf(main, '本編の棚')}${shelf(after, '真エンドのあとの棚')}<button class="back">${open ? '読んでいた所へ戻る' : '戻る'}</button></div>
${open && pick ? fileSheet(pick, '棚へ戻す') : ''}</body></html>`;
};

const menu = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>読んでいる途中のメニュー</title><style>${BASE_CSS}
body{background:#000 url(read-bg.jpg) top center/390px auto no-repeat}
.msheet{position:fixed;left:0;right:0;bottom:0;padding:22px 14px 24px;border-radius:18px 18px 0 0;background:linear-gradient(180deg,#19120f,#0b0807);box-shadow:0 0 0 1px rgba(109,11,18,.8)}
.msheet h2{text-align:center;font-size:18px;margin-bottom:12px}
.mb{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:50px;margin-top:8px;border:0;border-radius:12px;background:rgba(6,4,4,.82);box-shadow:0 0 0 1px rgba(109,11,18,.75);color:var(--bone);font-size:15px;font-weight:700}
.mb.new{box-shadow:0 0 0 2px var(--red2)}
.mb .spine{width:13px;height:30px}
.tag{position:absolute;right:22px;margin-top:-6px;font-size:10px;color:var(--red2);letter-spacing:.2em}
</style></head><body><div class="msheet"><h2 class="serif">メニュー</h2><button class="mb">続きを読む</button><button class="mb new serif">綴じた結末${spine(seen / total)}</button><button class="mb">タイトルへ(続きは残ります)</button><button class="mb">閉じる(続きは残ります)</button></div></body></html>`;
fs.mkdirSync(OUT, { recursive: true });
const pages = { 'menu.html': menu, 'plan1-open.html': plan1(false, true), 'plan1.html': plan1(false), 'plan1-veil.html': plan1(true), 'plan2.html': plan2(false), 'plan2-open.html': plan2(true) };
Object.entries(pages).forEach(([f, h]) => fs.writeFileSync(path.join(OUT, f), h));

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const shots = [
    ['menu.html', 'read-menu.jpg', { width: 390, height: 844 }, false],
    ['plan1-open.html', 'plan1-open.jpg', { width: 390, height: 844 }, false],
    ['plan1.html', 'plan1-tate.jpg', { width: 390, height: 844 }, false],
    ['plan1.html', 'plan1-full.jpg', { width: 390, height: 844 }, true],
    ['plan1-veil.html', 'plan1-veil-full.jpg', { width: 390, height: 844 }, true],
    ['plan2.html', 'plan2-tate.jpg', { width: 390, height: 844 }, false],
    ['plan2.html', 'plan2-full.jpg', { width: 390, height: 844 }, true],
    ['plan2-open.html', 'plan2-open.jpg', { width: 390, height: 844 }, false],
    ['plan1.html', 'plan1-yoko.jpg', { width: 844, height: 390 }, false],
    ['plan2.html', 'plan2-yoko.jpg', { width: 844, height: 390 }, false],
  ];
  for (const [src, out, vp, full] of shots) {
    const page = await (await browser.newContext({ viewport: vp, deviceScaleFactor: 1 })).newPage();
    await page.goto(`file://${path.join(OUT, src)}`);
    await page.waitForTimeout(300);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.screenshot({ path: path.join(OUT, out), type: 'jpeg', quality: 82, fullPage: full });
    console.log(`${out}: 長さ ${(h / vp.height).toFixed(1)} 画面ぶん`);
    await page.context().close();
  }
  await browser.close();
  console.log(`結末 ${total} 個(見本は ${seen} 個を綴じた所)・種類 ${groups.map((g) => `${g.label}${g.list.length}`).join(' ')}`);
})();

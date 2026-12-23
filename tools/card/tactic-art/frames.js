#!/usr/bin/env node
'use strict';
// 戦術カードの枠のふち(条件・ブリーダー・モンスターの N と R)を、97-card-tactics-look.jsx の CSS の見た目のまま絵に焼く。
//   一覧に100枚以上並ぶと、形の切り抜き(clip-path)が送る時の重さの主な原因だったので、ふちを絵にして切り抜きを無くす(2026-12-22)。
//   ふちの色や形(--rim・--rw・CARD_TACTIC_SHAPE)を変えたら焼き直す: node tools/card/tactic-art/frames.js → node tools/build.js
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../../..'), GAME = path.join(ROOT, 'monster-hero');
const src = fs.readFileSync(path.join(GAME, 'src/parts/97-card-tactics-look.jsx'), 'utf8');
const SHAPE = new Function(`return ${src.match(/const CARD_TACTIC_SHAPE = Object\.freeze\((\{[\s\S]*?\})\)/)[1]}`)();
const rim = { N: src.match(/\.tcc\{--rim:(linear-gradient\([^;]*?%[^;]*?\));/)[1], R: src.match(/\.tcc\[data-r="R"\]\{--rim:(linear-gradient\([^}]*\))\}/)[1] };
const CAT = new Function(`return ${src.match(/const CARD_TACTIC_LOOK_CAT = Object\.freeze\((\{[\s\S]*?\n\})\)/)[1]}`)();
const RW = Number(src.match(/--rw:([\d.]+)%/)[1]) / 100;
const W = 120, H = 168, X = 2.5; // 一覧のふつうの幅で、2.5倍の細かさ
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(GAME, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200); return fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const b = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const p = await (await b.newContext({ viewport: { width: 200, height: 200 }, deviceScaleFactor: X * 4 })).newPage(); // 4倍で撮って縮め、縁をなめらかに
  const out = path.join(GAME, 'images/card-tactics/frame'), tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'tcf-'));
  fs.mkdirSync(out, { recursive: true });
  await p.goto(`http://localhost:${server.address().port}/manifest.json`).catch(() => {});
  for (const [cat, sh] of Object.entries(SHAPE).filter(([c]) => c !== 'base')) for (const r of ['N', 'R']) {
    // 外の形のふち。内側の形は、同じ形を白く抜いた物を重ねて後で引く
    await p.setContent(`<body style="margin:0;background:transparent"><div style="width:${W}px;height:${H}px;clip-path:${sh};background:url(/images/home-refresh/ui/stone.webp) 0 0/180px,${rim[r]}"></div>`);
    await p.waitForLoadState('networkidle');
    await p.screenshot({ path: path.join(tmp, 'a.png'), omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
const inner = (bg) => `<body style="margin:0;background:transparent"><div style="position:relative;width:${W}px;height:${H}px"><div style="position:absolute;inset:${H * RW * 0.74}px ${W * RW}px;clip-path:${sh};background:${bg}"></div></div>`;
    await p.setContent(inner(`url(/images/home-refresh/ui/stone.webp) 30px 20px/200px,linear-gradient(${CAT[cat].mid},${CAT[cat].deep} 74%)`)); // 中身の地(出っ張りの中だけ絵に残す)
    await p.waitForLoadState('networkidle');
    await p.screenshot({ path: path.join(tmp, 'c.png'), omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
    await p.setContent(inner('#fff'));
    await p.screenshot({ path: path.join(tmp, 'b.png'), omitBackground: true, clip: { x: 0, y: 0, width: W, height: H } });
    execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image, ImageChops
a=Image.open(sys.argv[1]).convert('RGBA');b=Image.open(sys.argv[2]).convert('RGBA').getchannel('A')
a.putalpha(ImageChops.multiply(a.getchannel('A'),ImageChops.invert(b)))
c=Image.open(sys.argv[4]).convert('RGBA')
x=round(a.width*(${RW}+(1-2*${RW})*0.95)) # 本体の右端。ここから先(条件カードの出っ張りの中)は中身の地も焼く
if sys.argv[5]=='cond':
    t=Image.new('RGBA',a.size);t.paste(c.crop((x,0,c.width,c.height)),(x,0));t.alpha_composite(a);a=t
a.resize((${W * X},${H * X}),Image.LANCZOS).save(sys.argv[3],quality=90,method=6)`, path.join(tmp, 'a.png'), path.join(tmp, 'b.png'), path.join(out, `${cat}-${r}.webp`), path.join(tmp, 'c.png'), cat]);
  }
  await b.close(); server.close(); fs.rmSync(tmp, { recursive: true });
  console.log('焼いた:', fs.readdirSync(out).map((f) => `${f} ${Math.round(fs.statSync(path.join(out, f)).size / 1024)}KB`).join(' / '));
})();

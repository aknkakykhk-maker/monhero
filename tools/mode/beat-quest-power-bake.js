#!/usr/bin/env node
// 合体技・技の場面で使う、強い炎・当たり・雷の部品(39-beat-quest-combo-power.jsx の beatQuestPowerArt)を、手元の Chromium で焼いて、1枚ずつの画像と場所の表にする。
//   node tools/mode/beat-quest-power-bake.js [--parts <部品のファイル>] [--what fire,hit,bolt,star,beam,glass] [--inks Y,V] [--q 90]
//   遊ぶ時に端末で焼かない理由: 部品のぼかしは canvas の filter を使う。iPhone の Safari では初めから切られていて、足もとの縦じまや、切り紙のようなふちになる。始まる時の焼く時間(炎12枚で約0.4秒)も無くなる
//   出す物: monster-hero/images/fx/battle/bq-power-<組>.webp と、表 src/parts/39-beat-quest-power-sheets.jsx(手で直さない)。--what で名指ししなかった組は、前の表のまま残す
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, P = path.join(ROOT, 'monster-hero/src/parts'), read = (f) => fs.readFileSync(f, 'utf8');
const SRC = path.resolve(opt('--parts', path.join(P, '39-beat-quest-combo-power.jsx'))), OUT = path.join(P, '39-beat-quest-power-sheets.jsx'), INKS = opt('--inks', 'Y').split(','), WHAT = opt('--what', 'fire,hit').split(','), Q = Number(opt('--q', 90)), IMG = path.join(ROOT, 'monster-hero/images/fx/battle');
const HIT = /^pw(Dust\d|Star$|Shock$|Rock\d)/, inkOf = (k) => /([A-Z])\d*$/.exec(k)[1], groupOf = (k) => (/^pwSpark[A-Z]/.test(k) ? '' /* その場で作る */ : /^pw(Fire|Heat|Smoke|Spark)/.test(k) ? 'fire' : HIT.test(k) ? 'hit' : /^pw(Beam|Splash)/.test(k) ? `beam${inkOf(k)}` : /^pw(Crack|Shard)/.test(k) ? `glass${inkOf(k)}` : /^pw(Star|Shock)/.test(k) ? `star${inkOf(k)}` : `bolt${inkOf(k)}`);
(async () => {
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), page = await br.newPage(); page.on('pageerror', (e) => { console.error('画面のエラー', e.message); process.exitCode = 1; }); await page.setContent('<body></body>');
  // 絵の道具(make・hs・puff)は、合体技の舞台(39-beat-quest-combo-stage.jsx)の物をそのまま使う
  const stage = read(path.join(P, '39-beat-quest-combo-stage.jsx')); await page.addScriptTag({ content: `${read(path.join(P, '24-battle-fx-boost-sheets.jsx'))}\n${stage}\n${read(SRC)}\n${read(path.join(P, '39-beat-quest-combo-power-beam.jsx'))}` });
  const fire = `data:image/webp;base64,${fs.readFileSync(path.join(IMG, 'boost-fire.webp')).toString('base64')}`;
  const art = await page.evaluate(async ([fire, inks]) => { const im = new Image(); im.src = fire; await im.decode(); const g = document.createElement('canvas').getContext('2d'); g.filter = 'blur(2px)'; if (g.filter !== 'blur(2px)') throw new Error('このブラウザは canvas の filter が効かない');
    let names = []; const X = beatQuestStageArt({ scene: { stage: { make: (Q) => { const M = { ...beatQuestPowerArt(Q, inks), ...beatQuestPowerBeamArt(Q, inks) }; names = Object.keys(M); return M; } } }, sheets: { fire: im } }); return names.map((k) => { const c = X.tex(k); return [k, c.width, c.height, c.toDataURL('image/png').split(',')[1]]; }); }, [fire, INKS]); await br.close();
  const old = fs.existsSync(OUT) ? JSON.parse(/= (\{[\s\S]*\});/.exec(read(OUT))[1]) : {}, tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bqpow-')), groups = {};
  for (const a of art) { const g = groupOf(a[0]); if (WHAT.includes(g) || WHAT.some((w) => /^(bolt|star|beam|glass)$/.test(w) && g.startsWith(w))) (groups[g] = groups[g] || []).push(a); }
  for (const [g, L] of Object.entries(groups)) {
    // 高い順に、横1440までの段へ並べる。間は4px(となりの絵がにじんで入らないように)
    const list = [...L].sort((a, b) => b[2] - a[2] || (a[0] < b[0] ? -1 : 1)), WMAX = 1440, GAP = 4, sprites = {}; let x = 0, y = 0, row = 0, W = 0; for (const [k, w, h] of list) { if (x + w > WMAX) { x = 0; y += row + GAP; row = 0; } sprites[k] = [x, y, w, h]; x += w + GAP; W = Math.max(W, x - GAP); row = Math.max(row, h); } const size = [W, y + row];
    list.forEach(([k, , , b]) => fs.writeFileSync(path.join(tmp, `${k}.png`), Buffer.from(b, 'base64'))); const file = path.join(IMG, `bq-power-${g}.webp`);
    execFileSync('python3', ['-I', '-c', 'import sys,json\nfrom PIL import Image\nd,out,q,S=sys.argv[1],sys.argv[2],int(sys.argv[3]),json.loads(sys.argv[4])\nm=Image.new("RGBA",tuple(S["size"]))\nfor k,r in S["sprites"].items(): m.paste(Image.open(d+"/"+k+".png").convert("RGBA"),(r[0],r[1]))\nm.save(out,"WEBP",quality=q,method=6,alpha_quality=95)', tmp, file, String(Q), JSON.stringify({ size, sprites })]);
    const buf = fs.readFileSync(file); old[g] = { src: `images/fx/battle/bq-power-${g}.webp?v=${crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12)}`, size, sprites }; console.log(g, `${L.length}枚`, size.join('x'), `${(buf.length / 1024).toFixed(0)}KB`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.writeFileSync(OUT, `// ビートクエストの強い炎・当たり・雷の絵の場所の表。★手で直さない(作り直し: node tools/mode/beat-quest-power-bake.js)\n//   組の名前: { src 画像, size [幅, 高さ], sprites { 絵の名前: [x, y, 幅, 高さ] } }。端末で焼かずに画像を読むので、どの端末でも同じ見た目になる\nconst BEAT_QUEST_POWER_SHEETS = ${JSON.stringify(old).replace(/"(fire|hit|(?:bolt|star|beam|glass)[A-Z])":\{/g, '\n  "$1":{')};\n`);
})().catch((e) => { console.error(e); process.exit(1); });

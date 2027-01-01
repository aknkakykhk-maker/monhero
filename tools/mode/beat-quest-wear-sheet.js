#!/usr/bin/env node
// 装備の見た目(39-beat-quest-wear*.jsx)を、ゲームを通さずに立ち絵へ重ねて、1体1枚の表にする。体の表を作る時の下見用(仕上がりは beat-quest-wear-shots.js で本物の画面を見る)。
//   node tools/mode/beat-quest-wear-sheet.js <出す先> <モンスター,…> [--sets 装備:位+装備:位,…] [--box 左,上,右,下] [--px 1マスの高さ] [--cols 列の数] [--guide] [--name 名前]
//   --sets を書かなければ、防具5種 × U・t08・t14 の15マス(アクセも一通り付ける) / --box … 元の絵の画素で、その所だけを大きく / --guide … 体の表の線を重ねる
//   1マスずつの絵の指紋を <出す先>/hash.json に書く(直す前と後で、ほかの子が変わっていないかを比べる)
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { chromium } = require('playwright'), { transformSync } = require('@babel/core');
const wear = require('./beat-quest-wear-inject.js');
const ROOT = path.resolve(__dirname, '../..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(A[0]), KIDS = A[1].split(','), RANKS = ['U', 't08', 't14'];
const FULL = [['chest-mask', 'arm-gauntlet', 'charm-flower', 'inst-bell'], ['chest-mantle', 'arm-bangle', 'inst-feather', 'charm-pouch'], ['chest-vest', 'arm-band', 'inst-drum', 'charm-jewel'], ['chest-shield', 'arm-bangle', 'inst-gear', 'charm-nut'], ['chest-pendant', 'arm-gauntlet', 'inst-staff', 'charm-horn']];
const SETS = opt('--sets', '') ? opt('--sets').split(',').map(wear.parse) : RANKS.flatMap((r) => FULL.map((l) => l.map((n) => [n, r])));
const BOX = opt('--box', '') ? opt('--box').split(',').map(Number) : null, PX = Number(opt('--px', 330)), COLS = Number(opt('--cols', Math.min(5, SETS.length)));
const art = (() => { const a = fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8'), b = fs.readFileSync(path.join(ROOT, 'monster-hero/data/images/images-ally.js'), 'utf8');
  return (sp) => { const own = { FlorielAfter: 'floriel.png', PandoraAngel: 'pandora-angel.PNG', PandoraDevil: 'pandora-devil.PNG' }[sp]; if (own) return `images/monsters/${own}`; // 攻撃の間だけの姿
    const at = a.search(new RegExp(`^  ${sp}:\\s*\\{`, 'm')), c = /imgUrl:\s*(\w+)/.exec(a.slice(at))[1]; return new RegExp(`const ${c} = "([^"?]+)`).exec(b)[1]; }; })();
const code = transformSync(wear.FILES.filter((f) => !/-kit/.test(f)).map((f) => fs.readFileSync(path.join(wear.DIR, f), 'utf8')).join('\n').replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true'), { configFile: false, babelrc: false }).code;
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), page = await br.newPage(); let bad = 0; page.on('pageerror', (e) => { bad++; console.error(e.message.slice(0, 300)); });
  await page.route('**/*', (r) => { const p = decodeURIComponent(new URL(r.request().url()).pathname); return p === '/' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }) : r.fulfill({ path: path.join(ROOT, 'monster-hero', p) }); });
  await page.goto('http://localhost/'); await page.addScriptTag({ content: `var BEAT_QUEST_GRIP_KIDS = {};\n${code}` });
  const hash = {};
  for (const sp of KIDS) {
    const t0 = Date.now();
    const out = await page.evaluate(async ({ sp, src, SETS, BOX, PX, COLS, guide }) => {
      const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(Error(s)); i.src = s; });
      const base = await load(src), W = base.naturalWidth, H = base.naturalHeight, K = BEAT_QUEST_WEAR_KIDS[sp], q = beatQuestWearCv(W, H, true); q.drawImage(base, 0, 0);
      let box = BOX; if (!box) { const D = q.getImageData(0, 0, W, H).data; let a = W, b = H, r = 0, d = 0; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (D[(y * W + x) * 4 + 3] > 8) { a = Math.min(a, x); r = Math.max(r, x); b = Math.min(b, y); d = Math.max(d, y); } const p = (d - b) * 0.09; box = [a - p, b - p, r + p, d + p * 0.6]; }
      const z = PX / (box[3] - box[1]), cw = Math.round((box[2] - box[0]) * z), g = beatQuestWearCv(cw * COLS, PX * Math.ceil(SETS.length / COLS)), hash = [];
      g.fillStyle = '#7d6a58'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.imageSmoothingQuality = 'high';
      for (const [i, set] of SETS.entries()) {
        const gear = {}, ranks = {}; for (const [n, r] of set) { gear[n] = await load(`images/${/^kiki/.test(n) ? 'accessory' : 'beat-quest-armor'}/${n.replace('~2', '')}-${r}.webp`); ranks[n] = r; }
        const L = beatQuestWearLayers(sp, base, gear, ranks), c = beatQuestWearCv(W + 400, H + 400, true);
        if (L) c.drawImage(L.back, 200 - L.m, 200 - L.m, L.back.width / L.k, L.back.height / L.k); c.drawImage(base, 200, 200); if (L) c.drawImage(L.front, 200 - L.m, 200 - L.m, L.front.width / L.k, L.front.height / L.k);
        const D = c.getImageData(0, 0, c.canvas.width, c.canvas.height).data; let h = 0; for (let j = 0; j < D.length; j++) h = (Math.imul(h, 31) + D[j]) | 0; hash.push(`${set.map((v) => v.join(':')).join('+')} ${h}`);
        g.save(); g.beginPath(); g.rect(i % COLS * cw, Math.floor(i / COLS) * PX, cw - 2, PX - 2); g.clip(); g.translate(i % COLS * cw, Math.floor(i / COLS) * PX); g.scale(z, z); g.translate(-box[0], -box[1]); g.drawImage(c.canvas, -200, -200);
        if (guide && K) {
          const line = (P, col) => { g.strokeStyle = col; g.lineWidth = 2 / z; g.beginPath(); P.forEach((p) => g.lineTo(...p)); g.stroke(); }, dot = (x, y, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, 4 / z, 0, 7); g.fill(); };
          const T = K.vest || K.torso; line(T.map((t) => [t[1], t[0]]), '#0ff'); line(T.map((t) => [t[2], t[0]]), '#0ff'); for (const s of ['l', 'r']) line([K.cape[s].shoulder, K.cape[s].edge, K.cape[s].hem], '#ff0'); line(K.neck.top, '#f0f'); line(K.neck.bot, '#f0f');
          for (const s of [0, 1]) { const a = beatQuestWearArm(K, s); line([a.S, a.H], '#0f0'); } if (K.cord) line(K.cord, '#fff'); for (const p of Object.values(K.pin)) dot(p[0], p[1], '#f00'); const F = K.face; line([[F.x - F.w, F.ey], [F.x + F.w, F.ey]], '#08f'); line([[F.x, F.top], [F.x, F.chin]], '#08f'); dot(F.x - F.ex, F.ey, '#08f'); dot(F.x + F.ex, F.ey, '#08f');
          g.strokeStyle = '#fff'; g.lineWidth = 1.5 / z; g.stroke(new Path2D(K.chin)); for (const o of K.over) g.stroke(new Path2D(o));
        }
        g.restore();
      }
      return { url: g.canvas.toDataURL('image/webp', 0.86), hash };
    }, { sp, src: art(sp), SETS, BOX, PX, COLS, guide: A.includes('--guide') });
    const file = path.join(OUT, `${opt('--name', '') || sp}${KIDS.length > 1 && opt('--name', '') ? `-${sp}` : ''}.webp`); fs.writeFileSync(file, Buffer.from(out.url.split(',')[1], 'base64')); hash[sp] = out.hash; console.log(file, `${Date.now() - t0}ms`);
  }
  fs.writeFileSync(path.join(OUT, 'hash.json'), JSON.stringify(hash, null, 1)); await br.close(); process.exitCode = bad ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });

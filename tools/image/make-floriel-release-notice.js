// フロリエルの実装予告に付ける「新モンスター紹介」カードを作る(2026-12-19)。
// キュービ・オリヒメの公開のお知らせ(make-kyubi-orihime-release-notice.js)を写して、紹介カードだけを雪と花の色にした。
//
//   node image/make-floriel-release-notice.js <太字フォントのパス> [ふつうの太さのフォントのパス]
//   (OUT_DIR=<フォルダ> で書き出し先を替えられる。下書きを見せるとき用)
//
// 書き出すのは monster-hero/images/events/floriel-profile.jpg(880x1240・JPEG quality 80・mozjpeg)。更新履歴の gallery 用。
// ★フロリエルは公開の印(FLORIEL_OPEN)が false の間 ALL_PLAYER_MONSTERS に居ないので、読むときだけ印を真にして読む(ゲームの印は変えない)
// 紹介カードの数字(能力値・間合い適性・固有技の倍率と消費ガッツ)と、特性・固有技の名前と説明は data/ally-monsters.js から読む。
// 技の名前を直したら、この道具を流し直す(手で書き写さない)。
// フォントは「M PLUS Rounded 1c」。Google Fonts から一時的に取ってきて使い、リポジトリには入れない。
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const { createCanvas, loadImage, registerFont } = require('canvas');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..', '..');
const BOLD = process.argv[2];
const MEDIUM = process.argv[3] || BOLD;
if (!BOLD || !fs.existsSync(BOLD)) { console.log('使い方: node image/make-floriel-release-notice.js <太字フォントのパス> [ふつうの太さのフォントのパス]'); process.exit(1); }
registerFont(BOLD, { family: 'MPB' });
registerFont(MEDIUM, { family: 'MPM' });
const OUT_DIR = process.env.OUT_DIR || path.join(ROOT, 'monster-hero', 'images', 'events');

// 数字はゲームのデータから読む
const ctx = {};
vm.createContext(ctx);
vm.runInContext(`var FLORIEL_OPEN = true;\n${fs.readFileSync(path.join(ROOT, 'monster-hero/data/images/images-ally.js'), 'utf8')}\n${fs.readFileSync(path.join(ROOT, 'monster-hero/data/ally-monsters.js'), 'utf8').replace('var FLORIEL_OPEN = false;', '')}\n${fs.readFileSync(path.join(ROOT, 'monster-hero/data/lineages.js'), 'utf8')}\nglobalThis.M={...ALL_PLAYER_MONSTERS,...Object.fromEntries(Object.entries(typeof UPCOMING_MONSTER_DRAFTS==='object'?UPCOMING_MONSTER_DRAFTS:{}).filter(([k])=>!ALL_PLAYER_MONSTERS[k]))};globalThis.MR=ALL_PLAYER_MONSTERS;globalThis.D=MONSTER_DEX_DESCRIPTIONS;`, ctx);
const ALL = Object.values(ctx.MR).filter((m) => m.id !== 'Floriel'); // 能力値の帯は今いる子だけで測る
const bandOf = (key) => { const v = ALL.map(m => Number(m[key]) || 0); return { min: Math.min(...v), max: Math.max(...v) }; };

let seed = 20261027;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const artPath = (mon) => path.join(ROOT, 'monster-hero', String(mon.imgUrl).split('?')[0]);

// 日本語を1文字ずつ測って折り返す
const wrap = (x, text, maxW) => {
  const lines = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const ch of para) {
      if (x.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; } else line += ch;
    }
    lines.push(line);
  }
  return lines;
};
const leaf = (x, cx, cy, len, ang, col) => { x.save(); x.translate(cx, cy); x.rotate(ang); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .5, -len * .28, len, 0); x.quadraticCurveTo(len * .5, len * .28, 0, 0); x.fillStyle = col; x.fill(); x.restore(); };
// 音符(八分音符)。玉と棒と旗
const note = (x, cx, cy, s, col) => {
  x.save(); x.translate(cx, cy); x.scale(s, s); x.fillStyle = col; x.strokeStyle = col; x.lineWidth = 6;
  x.beginPath(); x.ellipse(0, 0, 16, 12, -.4, 0, 7); x.fill();
  x.beginPath(); x.moveTo(13, -4); x.lineTo(13, -58); x.stroke();
  x.beginPath(); x.moveTo(13, -58); x.quadraticCurveTo(34, -46, 30, -24); x.quadraticCurveTo(26, -38, 13, -40); x.fill(); x.restore();
};
// ハート
const heart = (x, cx, cy, r, col, a = 1) => {
  x.save(); x.globalAlpha = a; x.translate(cx, cy); x.fillStyle = col; x.beginPath();
  x.moveTo(0, r * .35); x.bezierCurveTo(-r * 1.1, -r * .45, -r * .45, -r * 1.2, 0, -r * .5); x.bezierCurveTo(r * .45, -r * 1.2, r * 1.1, -r * .45, 0, r * .35); x.fill(); x.restore();
};
// 三日月
const crescent = (x, cx, cy, r, col, a = 1) => {
  // 外の丸で切り抜いてから、2つの丸を偶奇で塗る(重なったところが欠ける。背景は消さない)
  x.save(); x.globalAlpha = a; x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.clip();
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.moveTo(cx + r * .42 + r * .9, cy - r * .2); x.arc(cx + r * .42, cy - r * .2, r * .9, 0, Math.PI * 2);
  x.fillStyle = col; x.fill('evenodd'); x.restore();
};
// 雲(ドリーミィのふわふわ)
const cloud = (x, cx, cy, s, col) => {
  x.save(); x.fillStyle = col; [[0, 0, 1], [-.9, .2, .7], [.9, .2, .72], [-.4, -.45, .75], [.45, -.4, .7]].forEach(([dx, dy, rr]) => { x.beginPath(); x.arc(cx + dx * s, cy + dy * s, rr * s, 0, 7); x.fill(); }); x.restore();
};
const sparkles = (x, W, H, n, col) => {
  x.save(); x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const px = rnd() * W, py = rnd() * H, pr = 2 + rnd() * 6; const g = x.createRadialGradient(px, py, 0, px, py, pr * 3); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, pr * 3, 0, 7); x.fill(); }
  x.restore();
};
// 板は文字の長さに合わせて伸ばし(左右の余白は字の大きさの0.6倍ずつ)、文字は字の形の上下の中心を板の中心にそろえる
// (2026-10-22 社長「文字の位置というか後ろのやつずれてない？」。前に出した絵は作り直していない)
const ribbon = (x, cx, cy, w, h, text, size, from = '#fff3b0', to = '#b87918', ink = '#3d2305') => {
  x.save(); x.translate(cx, cy);
  x.font = `${size}px MPB`; const tm = x.measureText(text); w = Math.max(w, Math.ceil(tm.width + size * 1.2));
  x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.roundRect(-w / 2 + 6, -h / 2 + 12, w, h, 24); x.fill();
  const g = x.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, from); g.addColorStop(1, to);
  x.fillStyle = g; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 24); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff8d6'; x.stroke();
  x.font = `${size}px MPB`; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = ink; x.fillText(text, 0, (tm.actualBoundingBoxAscent - tm.actualBoundingBoxDescent) / 2); x.restore();
};
const outlined = (x, text, cx, cy, size, from, to, stroke, align = 'center') => {
  x.save(); x.font = `${size}px MPB`; x.textAlign = align; x.textBaseline = 'middle'; x.lineJoin = 'round';
  x.lineWidth = size * .22; x.strokeStyle = stroke; x.strokeText(text, cx, cy);
  x.lineWidth = size * .08; x.strokeStyle = '#fffbe6'; x.strokeText(text, cx, cy);
  const g = x.createLinearGradient(0, cy - size / 2, 0, cy + size / 2); g.addColorStop(0, from); g.addColorStop(1, to); x.fillStyle = g; x.fillText(text, cx, cy); x.restore();
};
const drawMon = async (x, file, cx, bottom, boxW, boxH, glow) => {
  const im = await loadImage(file); const s = Math.min(boxW / im.width, boxH / im.height); const w = im.width * s, h = im.height * s;
  const g = x.createRadialGradient(cx, bottom - h * .45, 20, cx, bottom - h * .45, Math.max(w, h) * .62); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.beginPath(); x.arc(cx, bottom - h * .45, Math.max(w, h) * .62, 0, 7); x.fill();
  x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.ellipse(cx, bottom - 6, w * .4, 30, 0, 0, 7); x.fill();
  x.drawImage(im, cx - w / 2, bottom - h, w, h);
};
const save = async (canvas, name, w, h) => {
  const out = path.join(OUT_DIR, name);
  const info = await sharp(canvas.toBuffer('image/png')).resize(w, h).jpeg({ quality: 80, mozjpeg: true }).toFile(out);
  console.log(`書き出しました: ${path.relative(ROOT, out)} (${Math.round(info.size / 1024)}KB)`);
};

// 狐火(青い炎のしずく)
const foxfire = (x, cx, cy, s, a = 1) => {
  x.save(); x.globalAlpha = a; x.globalCompositeOperation = 'lighter';
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, s * 1.6); g.addColorStop(0, 'rgba(219,234,254,.95)'); g.addColorStop(.4, 'rgba(96,165,250,.7)'); g.addColorStop(1, 'rgba(29,78,216,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(cx, cy - s * 1.8); x.quadraticCurveTo(cx + s * 1.1, cy - s * .2, cx, cy + s); x.quadraticCurveTo(cx - s * 1.1, cy - s * .2, cx, cy - s * 1.8); x.fill(); x.restore();
};
// 天の川(斜めの光の帯)
const milkyWay = (x, W, H, a = 1) => {
  x.save(); x.globalAlpha = a; x.translate(W * .5, H * .4); x.rotate(-.5);
  const g = x.createLinearGradient(0, -260, 0, 260); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(224,231,255,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(-W, -260, W * 2, 520); x.restore();
  sparkles(x, W, H, 120, 'rgba(255,240,250,.9)');
};
// ---- 1枚目: キー画像(880x880) ----

// ---- 2・3枚目: 紹介カード(880x1240) ----
const TRAIT_TEXT = {
  Floriel: { name: ctx.M.Floriel.trait, desc: ctx.M.Floriel.traitDesc },
};
const UNIQUE_DESC = { Floriel: ctx.M.Floriel.unique.effectDesc };
const UNIQUE_TEXT = (mon) => ({
  name: `${mon.unique.name}`,
  meta: `×${mon.unique.baseMult}　消費ガッツ ${mon.unique.baseGuts}`,
  desc: UNIQUE_DESC[mon.id],
});
// タクティクスEX の文は 32-tactics-units.jsx の TACTICS_EX_SKILLS.Floriel(花結びの輪舞)を、カードに入る長さへ縮めたもの
const EX_TEXT = {
  Floriel: { name: '花結びの輪舞', desc: '花を全て使い、仲間1体の固有技を手札に呼ぶ(そのターンもう1枚使える)。\n花1輪につき3ターン、自分のちからが10%上がる。満開なら仲間全員の固有技を呼ぶ。' },
};
// モンヒロビートの能力は主血統で決まる(アーク血統 → 無敵。data/rhythm-mode.js の RHYTHM_MONSTER_ABILITY_BY_LINEAGE)
const BEAT_TEXTS = {
  Floriel: { name: '無敵', desc: 'モンスターノーツを取ると、6秒のあいだ\nミスをしてもライフが減らない。' },
};
const APT_LABELS = ['零', '近', '中', '遠'];
const APT_COLORS = { S: '#f472b6', A: '#f59e0b', B: '#22c55e', C: '#38bdf8', D: '#94a3b8', E: '#64748b', F: '#475569', G: '#334155' };

const profileCard = async (id, file, theme) => {
  const mon = ctx.M[id];
  const W = 1760, H = 2480, c = createCanvas(W, H), x = c.getContext('2d');
  let g = x.createLinearGradient(0, 0, 0, H); theme.bg.forEach(([at, col]) => g.addColorStop(at, col));
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  const r = x.createRadialGradient(560, 820, 40, 560, 820, 900); r.addColorStop(0, theme.glow); r.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = r; x.fillRect(0, 0, W, H);
  theme.deco(x, W, H);
  sparkles(x, W, 1300, 70, 'rgba(255,255,230,.8)');

  // 見出し
  ribbon(x, W / 2, 110, 640, 104, '新モンスター紹介', 64, theme.ribbon[0], theme.ribbon[1], theme.ribbon[2]);
  x.save(); x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 24; x.shadowOffsetY = 8; outlined(x, mon.name, W / 2, 285, 170, theme.title[0], theme.title[1], theme.title[2]); x.restore();
  x.save(); x.font = '46px MPB'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const chipW = 150, lineText = theme.lineage, lw = x.measureText(lineText).width, total = chipW + 24 + lw, sx = W / 2 - total / 2;
  x.fillStyle = theme.chipCol; x.beginPath(); x.roundRect(sx, 390, chipW, 70, 35); x.fill(); x.fillStyle = '#fff'; x.fillText(theme.chip, sx + chipW / 2, 426);
  x.textAlign = 'left'; x.fillStyle = theme.sub; x.fillText(lineText, sx + chipW + 24, 426); x.restore();

  // 立ち絵(左)
  await drawMon(x, file, 470, 1200, 820, 700, theme.glow);

  // 能力値(右)
  const px = 930, pw = 770;
  x.save(); x.fillStyle = 'rgba(0,0,0,.42)'; x.beginPath(); x.roundRect(px, 500, pw, 700, 40); x.fill(); x.lineWidth = 4; x.strokeStyle = theme.frame; x.stroke(); x.restore();
  x.save(); x.font = '44px MPB'; x.fillStyle = theme.head; x.textBaseline = 'middle'; x.fillText('能力値', px + 40, 566); x.font = '34px MPM'; x.fillStyle = '#e2e8f0'; x.textAlign = 'right'; x.fillText(theme.type, px + pw - 40, 568); x.restore();
  const stats = [['ライフ', 'baseHp', '#f87171'], ['ガッツ', 'baseGuts', '#fbbf24'], ['ちから', 'baseAtk', '#fb923c'], ['丈夫さ', 'baseDef', '#60a5fa']];
  stats.forEach(([label, key, col], i) => {
    const y = 650 + i * 104, band = bandOf(key), v = Number(mon[key]) || 0, t = Math.max(.06, (v - band.min) / Math.max(1, band.max - band.min));
    x.save(); x.font = '38px MPB'; x.fillStyle = '#f8fafc'; x.textBaseline = 'middle'; x.fillText(label, px + 40, y);
    x.textAlign = 'right'; x.fillText(String(v), px + pw - 40, y); x.restore();
    const bx = px + 200, bw = pw - 380;
    x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.roundRect(bx, y - 16, bw, 32, 16); x.fill();
    const bg2 = x.createLinearGradient(bx, 0, bx + bw, 0); bg2.addColorStop(0, col); bg2.addColorStop(1, '#fff'); x.fillStyle = bg2; x.beginPath(); x.roundRect(bx, y - 16, bw * t, 32, 16); x.fill();
  });
  x.save(); x.font = '38px MPB'; x.fillStyle = theme.head; x.textBaseline = 'middle'; x.fillText('間合い適性', px + 40, 1072); x.restore();
  mon.distAptitude.forEach((rank, i) => {
    const cx = px + 90 + i * 172, cy = 1140;
    x.save(); x.fillStyle = APT_COLORS[rank] || '#475569'; x.beginPath(); x.roundRect(cx - 70, cy - 36, 140, 72, 20); x.fill();
    x.font = '34px MPB'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(`${APT_LABELS[i]} ${rank}`, cx, cy + 2); x.restore();
  });

  // 図鑑のひとこと
  x.save(); x.font = '38px MPM'; x.fillStyle = theme.flavor; x.textAlign = 'center';
  // 図鑑の文は行の切れ目をそのまま使う(つなげると「モンスター普段は」のように読みにくくなる)
  wrap(x, String(ctx.D[id] || ''), W - 240).slice(0, 3).forEach((ln, i) => x.fillText(ln, W / 2, 1296 + i * 50)); x.restore();

  // 技・特性の4枠
  const u = UNIQUE_TEXT(mon);
  const boxes = [
    { tag: '勇者特性', name: TRAIT_TEXT[id].name, meta: '', desc: TRAIT_TEXT[id].desc, col: '#6d28d9' },
    { tag: '固有技', name: u.name, meta: u.meta, desc: u.desc, col: '#dc2626' },
    { tag: 'タクティクスEX', name: EX_TEXT[id].name, meta: '', desc: EX_TEXT[id].desc, col: '#7c3aed' },
    { tag: 'モンヒロビート', name: BEAT_TEXTS[id].name, meta: '', desc: BEAT_TEXTS[id].desc, col: '#0891b2' },
  ];
  boxes.forEach((b, i) => {
    const y = 1450 + i * 250, bx = 70, bw = W - 140, bh = 226;
    x.save(); x.fillStyle = 'rgba(8,12,24,.72)'; x.beginPath(); x.roundRect(bx, y, bw, bh, 32); x.fill(); x.lineWidth = 4; x.strokeStyle = theme.frame; x.stroke();
    x.fillStyle = b.col; x.beginPath(); x.roundRect(bx + 28, y + 26, 300, 62, 31); x.fill();
    x.font = '34px MPB'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(b.tag, bx + 178, y + 58);
    x.textAlign = 'left'; x.font = '54px MPB'; x.fillStyle = '#fffbe6'; x.fillText(b.name, bx + 360, y + 58);
    if (b.meta) { x.font = '36px MPB'; x.fillStyle = '#fca5a5'; x.textAlign = 'right'; x.fillText(b.meta, bx + bw - 36, y + 60); x.textAlign = 'left'; }
    x.font = '36px MPM'; x.fillStyle = '#e2e8f0'; x.textBaseline = 'alphabetic';
    wrap(x, b.desc, bw - 80).slice(0, 2).forEach((ln, j) => x.fillText(ln, bx + 40, y + 146 + j * 52));
    x.restore();
  });
  x.lineWidth = 14; x.strokeStyle = theme.frame; x.strokeRect(7, 7, W - 14, H - 14);
  await save(c, theme.out, 880, 1240);
};

(async () => {
  await profileCard('Floriel', artPath(ctx.M.Floriel), {
    out: 'floriel-profile.jpg',
    bg: [[0, '#14203f'], [.45, '#4b5fa8'], [1, '#1b1236']],
    glow: 'rgba(224,231,255,.75)', frame: '#c7d2fe', head: '#e0e7ff', sub: '#f5f3ff', flavor: '#f8fafc',
    ribbon: ['#fff1f8', '#f0a6d8', '#4a0a35'], title: ['#ffffff', '#a5b4fc', '#1e1b4b'],
    chip: 'レア', chipCol: '#7c3aed', lineage: 'アーク × ？？？', type: '近・中が得意・支え役',
    deco: (x, W, H) => { for (let i = 0; i < 10; i++) heart(x, rnd() * 860, 300 + rnd() * 1000, 16 + rnd() * 14, '#f9a8d4', .35); },
  });
})();

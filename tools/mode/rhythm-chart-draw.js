#!/usr/bin/env node
// ノーツで形(☆・♡・文字)を描く所と、止まる演出の前後の空きを、作った譜面へ書き足す(2026-12-06 テンポくん・ココ☆ナツ)。
//
//   node tools/mode/rhythm-chart-draw.js --song coconatsu            # 何を消して何を置くかを出すだけ(書かない)
//   node tools/mode/rhythm-chart-draw.js --song coconatsu --write    # data/rhythm-mode.js のその曲のマーカーの内側へ書く
//
// 【なぜ要るか】社長「遊び心ある譜面で作って欲しい。音楽にあわせてテンポよく止まって動いてとか、ノーツで文字を書くとか」。
//   生成器(MHB CHART ENGINE)は音からノーツを置くので、形を描くことはできない。パイプライン(--release)のあとに、この道具で
//   決めた区間だけを描いた形に置き換える。パイプラインを通し直したら、もう一度これを打つ(形は毎回同じに置き直る)。
// 【書き方】tools/mode/authoring/<曲>-v3-draw.json
//   unitMs    … 1目盛りの長さ(難易度ごと。{"EASY":171.49,"default":85.74} のように。形はこの目盛りで縦に伸び縮みする)
//   clear     … ノーツを置かない区間 [[開始ms,終了ms],…](止まる演出の前後など。全難易度)
//   shapes[]  … {name, at(形のいちばん下=最初に来る時刻ms), only/omit(難易度で外すノーツの id), notes:[…]}
//     notes の1つ: {k:'t',r:目盛り,sub:サブレーン,w:幅} / {k:'h',r,sub,w,end:目盛り} / {k:'f',r,sub,w,dir}
//                  {k:'s',r,end,pts:[[目盛り,レーン(左端),幅,曲線],…]}(曲線 1=in 2=out 3=inout 4=through)
//     形の区間(at − 0.75目盛り 〜 最後 + 1目盛り)にあった生成のノーツは消す。
//     スライド(k:'s')に decor:[[[目盛り,レーン,幅,曲線],…],…] を書くと、判定なしの飾りの線をそのスライドの体の一部として描く(時刻はスライドの間に収める)
//   patches   … [{diff, find, replace, why}] 生成のノーツ1つを書き換える(道具で直らない押さえ中の交差など)
// 【守ること】消したノーツがモンスターノーツなら、その枠を区間の外のいちばん近いふつうのタップへ付け直す(各難易度4個のまま)。
//   時刻は、形の頭に近い生成のノーツ(30ms以内)があれば、その時刻へ形ごとそろえる(テンポの揺れ Rev.21 で書いた時刻に合わせる)。
//   作り直す順: パイプライン(--release)→ rhythm-hell-mix.js --write → これ(--write)→ rhythm-hell-sameplace-fix.js --write → rhythm-chart-level.js --write。
//   書いたあとは rhythm-chart-review.js・rhythm-chart-hand-rules-check.js・rhythm-monster-four-check.js で確かめる。
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'monster-hero', 'data', 'rhythm-mode.js');
const DIFFS = ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL']; // HELL は rhythm-hell-mix.js --write のあとに打つ
const RUNTIME_NOTES = require('./rhythm-runtime-notes.js');

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const song = opt('--song');
const write = args.includes('--write');
if (!song) { console.error('使い方: node tools/mode/rhythm-chart-draw.js --song <曲id> [--write]'); process.exit(2); }
const markers = RUNTIME_NOTES.RELEASED_MARKERS || {};
const marker = markers[song];
if (!marker) { console.error(`RELEASED_MARKERS に ${song} がありません(rhythm-runtime-notes.js)`); process.exit(2); }
const specPath = opt('--spec') ? path.resolve(opt('--spec')) : path.join(ROOT, 'tools', 'mode', 'authoring', `${song}-v3-draw.json`);
const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));

// マーカーの内側を、トップレベルの「t(…)」「s(…)」などの塊に切る
const splitTokens = body => {
  const out = []; let depth = 0, cur = '';
  for (const ch of body) {
    if (depth === 0 && /[\s,]/.test(ch)) { if (cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += ch;
    if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') { depth--; if (depth === 0 && ch === ')') { out.push(cur.trim()); cur = ''; } }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};
const parseToken = tok => {
  const kind = tok[0];
  const nums = tok.slice(2, -1);
  const head = nums.split(',').map(Number);
  if (kind === 's' || kind === 'S') return { tok, kind, t: head[0], e: head[1] };
  if (kind === 'h') return { tok, kind, t: head[0], e: head[3], sub: head[1], w: head[2] };
  return { tok, kind, t: head[0], e: head[0], sub: head[1], w: head[2], slot: kind === 't' ? (head[3] || 0) : 0 };
};
const unitOf = diff => {
  const u = spec.unitMs || {};
  return Number(u[diff]) || Number(u.default) || 85.74;
};
const round = v => Math.round(v);
const fmtNum = v => (Math.round(v * 100) / 100).toString();
const decorByDiff = {};
const shapeTokens = (shape, diff, offset) => {
  const u = unitOf(diff), at = shape.at + offset;
  const T = r => round(at + r * u);
  const omit = new Set(((shape.omit || {})[diff]) || []);
  const out = [];
  const pt = p => [T(p[0]), Number(fmtNum(p[1])), p[2]].concat(p[3] ? [p[3]] : []);
  // スライドの始まりのレーンは0.5刻みにそろえる(押し始めの受け付け幅は0.5刻みにしか出ない。rhythm-slide-start-lane-check.js)
  const half = v => Math.round(v * 2) / 2;
  const startPt = p => { const q = pt(p); q[1] = half(q[1]); return q; };
  for (const n of shape.notes) {
    if (n.id && omit.has(n.id)) continue;
    if (n.k === 't') out.push(`t(${T(n.r)},${n.sub},${n.w},0)`);
    else if (n.k === 'f') out.push(`f(${T(n.r)},${n.sub},${n.w},${n.dir || 0})`);
    else if (n.k === 'h') out.push(`h(${T(n.r)},${n.sub},${n.w},${T(n.end)})`);
    else if (n.k === 's') {
      out.push(`s(${T(n.r)},${T(n.end)},[${n.pts.map((p, i) => `[${(i ? pt(p) : startPt(p)).join(',')}]`).join(',')}])`);
      // 飾りの線(判定なし・このスライドの体の一部として描く。data/rhythm-mode.js の rhythmDecorChart)
      if (Array.isArray(n.decor) && n.decor.length) {
        const strokes = n.decor.map(st => st.map(pt));
        const lo = T(n.r), hi = T(n.end);
        for (const st of strokes) for (const q of st) if (q[0] < lo || q[0] > hi) { console.error(`${shape.name}: 飾りの時刻 ${q[0]} がスライド(${lo}〜${hi})の外です`); process.exit(1); }
        (decorByDiff[diff] = decorByDiff[diff] || []).push({ at: lo, lane: startPt(n.pts[0])[1], strokes });
      }
    }
  }
  return out;
};
const shapeSpan = (shape, diff, offset) => {
  const u = unitOf(diff); let hi = 0;
  for (const n of shape.notes) hi = Math.max(hi, n.r, Number(n.end) || 0);
  return [shape.at + offset - 0.75 * u, shape.at + offset + hi * u + u];
};

let src = fs.readFileSync(DATA, 'utf8');
const report = [];
for (const diff of DIFFS) {
  const tag = `${marker}-${diff.toLowerCase()}-notes`;
  const open = `// <${tag}>\n`, close = `// </${tag}>`;
  const a = src.indexOf(open), b = src.indexOf(close);
  if (diff === 'HELL' && (a < 0 || b < 0)) continue; // HELL の無い曲
  if (a < 0 || b < 0) { console.error(`マーカー ${tag} がありません`); process.exit(1); }
  const body = src.slice(a + open.length, b);
  let notes = splitTokens(body).map(parseToken);
  const before = notes.length;
  const windows = (spec.clear || []).map(w => ({ from: w[0], to: w[1], name: 'clear' }));
  const add = [];
  for (const shape of spec.shapes || []) {
    if (shape.only && !shape.only.includes(diff)) continue;
    // 形の頭に近い生成のノーツへ時刻をそろえる
    const near = notes.filter(n => Math.abs(n.t - shape.at) <= 30).sort((x, y) => Math.abs(x.t - shape.at) - Math.abs(y.t - shape.at))[0];
    const offset = near ? near.t - shape.at : 0;
    const [from, to] = shapeSpan(shape, diff, offset);
    windows.push({ from, to, name: shape.name });
    add.push(...shapeTokens(shape, diff, offset).map(parseToken).map(n => ({ ...n, shape: shape.name })));
  }
  const inside = n => windows.some(w => n.t <= w.to && n.e >= w.from);
  const removed = notes.filter(inside);
  notes = notes.filter(n => !inside(n));
  // 消したモンスターノーツの枠を、区間の外のいちばん近いふつうのタップへ付け直す
  const lostSlots = removed.filter(n => n.slot > 0);
  for (const lost of lostSlots) {
    const cand = notes.filter(n => n.kind === 't' && !n.slot).sort((x, y) => Math.abs(x.t - lost.t) - Math.abs(y.t - lost.t))[0];
    if (!cand) { console.error(`${diff}: モンスター枠${lost.slot}を付け直す先がありません`); process.exit(1); }
    cand.slot = lost.slot;
    cand.tok = cand.tok.replace(/,0\)$/, `,${lost.slot})`);
  }
  notes = notes.concat(add).sort((x, y) => x.t - y.t);
  // patches … 生成のノーツを1つだけ書き換える(押さえ中の交差など、道具で直らない所。見つからなければ止める)
  for (const pt of (spec.patches || []).filter(x => x.diff === diff)) {
    const hit = notes.filter(n => n.tok === pt.find);
    if (hit.length === 1) { Object.assign(hit[0], parseToken(pt.replace)); continue; }
    if (notes.some(n => n.tok === pt.replace)) continue; // もう書き換えてある
    console.error(`${diff}: patches の ${pt.find} が見つかりません(生成が変わった。直し方を見直す)`); process.exit(1);
  }
  const lines = [];
  for (let i = 0; i < notes.length; i += 4) lines.push('  ' + notes.slice(i, i + 4).map(n => n.tok).join(',') + ',');
  src = src.slice(0, a + open.length) + lines.join('\n') + '\n' + src.slice(b);
  report.push(`${diff.padEnd(6)} ${before} → ${notes.length}ノーツ(消した ${removed.length}・置いた ${add.length}・付け直したモンスター ${lostSlots.length})`);
}
// 飾りの表(<marker-decor> の内側)。難易度ごとに1行
{
  const open = `// <${marker}-decor>\n`, close = `// </${marker}-decor>`;
  const a = src.indexOf(open), b = src.indexOf(close);
  const has = Object.keys(decorByDiff).length > 0;
  if (a < 0 || b < 0) { if (has) { console.error(`飾りの表のマーカー ${marker}-decor がありません(data/rhythm-mode.js へ足す)`); process.exit(1); } }
  else {
    const lines = DIFFS.filter(d => decorByDiff[d]).map(d => `  ${d}:${JSON.stringify(decorByDiff[d])},`);
    src = src.slice(0, a + open.length) + (lines.length ? lines.join('\n') + '\n' : '') + src.slice(b);
    report.push(`飾りの線: ${DIFFS.filter(d => decorByDiff[d]).map(d => `${d} ${decorByDiff[d].reduce((x, e) => x + e.strokes.length, 0)}本`).join('・') || 'なし'}`);
  }
}
console.log(`形と空き: ${song}(${path.relative(ROOT, specPath)})`);
for (const line of report) console.log('  ' + line);
if (write) { fs.writeFileSync(DATA, src); console.log(`書き込みました: ${path.relative(ROOT, DATA)}(${marker} のマーカーの内側だけ)。このあと rhythm-chart-level.js --write`); }
else console.log('(--write を付けると書き込みます)');

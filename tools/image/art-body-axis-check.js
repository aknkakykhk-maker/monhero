#!/usr/bin/env node
// 立ち絵(全身の絵)を真ん中に置く所が、どこも「体の真ん中」でそろっているか(2026-12-22 社長「ライガーが尻尾をみてセンターライン決めてるから
// ひだりにずれてみえる。場面場面では直したんだけど治ってないのがたまにある」)。
//
//   node tools/image/art-body-axis-check.js                 全部(1分ほど)
//   node tools/image/art-body-axis-check.js --static        ブラウザを使わない所だけ
//   node tools/image/art-body-axis-check.js --sheet <png>   全員の立ち絵に目盛りを重ねた一覧を作る(体の真ん中を目で決める用)
//
// 見ること
//  1. 表(data/images/images-ally.js の ART_BODY_AXIS): 絵が実際にある・値がまとも・
//     測った重心(ART_BODY_CENTERS)が真ん中から離れている絵は、表に入れたか「見て真ん中でよい」と下に書いてある
//  2. 書き方: 素の <img> でモンスターの立ち絵を出す所は monsterArtStyle を通す(共通の部品を使わない新しい場所を止める)
//     左右を反転・下合わせにする CSS には --mh-art-flip / --mh-art-py が付いている
//  3. 実際の画面: 寄った絵の子を、いろいろな形の枠・反転・下合わせ・待機の動き・カードの場に置き、体の真ん中と枠の真ん中のずれを測る。
//     続けて本物の画面(再生・合体の確認)も開いて測る
// 落ちたら: 枠の側を継ぎ足しで動かさず、style={monsterArtStyle(src, 今のstyle, className)} か DyedMonsterImage / MonsterArtFrame を使う
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PARTS = path.join(ROOT, 'monster-hero', 'src', 'parts');
const { run, readAxis } = require('./art-body-axis-shoot');
const LIMIT = 1.5; // px。これを超えるずれは見て分かる
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 重心は離れて出るが、目で見て絵の真ん中でよい(または味方の全身絵ではない)物。新しい絵はここか ART_BODY_AXIS のどちらかに書く
const SEEN_CENTERED = new Set(['ark.png']); // アーク: 右の丸い尻尾に引っぱられて出る。顔と胴は真ん中

const allyArts = () => {
  const vm = require('vm');
  const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
  const src = ['data/images/images-ally.js', 'data/lineages.js', 'data/ally-monsters.js'].map((f) => fs.readFileSync(path.join(ROOT, 'monster-hero', f), 'utf8')).join('\n');
  vm.runInContext(`${src}\n;this.OUT = { A: ALL_PLAYER_MONSTERS, D: typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' ? UPCOMING_MONSTER_DRAFTS : {}, C: ART_BODY_CENTERS };`, ctx);
  const arts = new Map();
  for (const m of [...Object.values(ctx.OUT.A), ...Object.values(ctx.OUT.D)]) for (const u of [m.imgUrl, m.formAfterImgUrl]) if (u) arts.set(String(u).split('?')[0].replace(/^images\//, ''), m.name);
  return { arts, centers: ctx.OUT.C };
};

const tagsOf = (text) => {
  const out = [];
  for (const m of text.matchAll(/<img\b/g)) {
    let d = 0, j = m.index + 4;
    for (; j < text.length; j++) { const c = text[j]; if (c === '{') d++; else if (c === '}') d--; else if (c === '>' && d === 0) break; }
    const tag = text.slice(m.index, j);
    const s = /\bsrc=\{/.exec(tag);
    if (!s) continue;
    let e = s.index + 5, k = 1;
    while (k && e < tag.length) { k += (tag[e] === '{') - (tag[e] === '}'); e++; }
    out.push({ line: text.slice(0, m.index).split('\n').length, tag, src: tag.slice(s.index + 5, e - 1) });
  }
  return out;
};
// モンスターの立ち絵を指す書き方
const ART_EXPR = /\bmsxMonImg\(|\bmsaStandSrc\(|\bmscMonImg\(|\bmsxMonThumb\(|\bambbMonImg\(|\bmasuDisplayImageUrl\(|\bcardMonArt\(|\b(mon|m|base|selectedBase|entry|unit|status|assignedMon|effect|rm|ownerMon|pet|monster)\??\.(imgUrl|iconUrl|imageUrl)\b|\bALL_PLAYER_MONSTERS\[[^\]]+\]\)?(\s*\|\|\s*\{\}\))?\??\.(imgUrl|iconUrl)\b/;
// 絵の道を変数(か小さな関数)に入れてから出す所: いちばん近い手前の定義の中身を返す(80行より上は別の物とみなす)
const definedAs = (text, t) => {
  const name = (/^\(?\s*([A-Za-z_$][\w$]*)/.exec(t.src) || [])[1];
  if (!name || /^(typeof|props)$/.test(name)) return '';
  const before = text.split('\n').slice(Math.max(0, t.line - 80), t.line).join('\n');
  const at = [...before.matchAll(new RegExp(`\\b(?:const|let)\\s+${name.replace(/\$/g, '\\$')}\\s*=\\s*([^\\n]*)`, 'g'))].pop();
  return at ? at[1].split(/;\s/)[0] : '';
};
// 通さなくてよい所(理由つき)
const EXEMPT = [
  { re: /faceIconUrl/, why: '顔のアイコンを先に出す所' },
  { file: '60-app.jsx', re: /^unit\.imgUrl\|\|unit\.iconUrl$|^mon\.iconUrl$/, why: 'RPG の試作(デバッグだけ)' },
  { file: '15-dye-and-art.jsx', re: /^(src|baked\.url|bakedUrl|url|recoloredSrc|battleArt|face)/, why: '共通の部品そのもの(style は計算済み)' },
  { file: '84-screen-card-battle.jsx', re: /cardMonArt\(fav\) \|\|/, why: '好きなカードの小さな印(カードの絵と同じ枠)' },
];

const staticChecks = () => {
  const { axis } = readAxis();
  const keys = Object.keys(axis);
  check('体の真ん中の表がある', keys.length >= 10, `${keys.length}枚`);
  const bad = keys.filter((k) => !fs.existsSync(path.join(ROOT, 'monster-hero', 'images', k)) || !(axis[k] > 0.2 && axis[k] < 0.8));
  check('表の絵が実際にあり、値がまとも', !bad.length, bad.join(' '));
  const { arts, centers } = allyArts();
  const loose = [...arts].filter(([k]) => axis[k] === undefined && !SEEN_CENTERED.has(path.basename(k)) && centers[k] && Math.abs(centers[k][0] - 0.5) > 0.03);
  check('重心が真ん中から離れた立ち絵は、体の真ん中を決めてある', !loose.length, loose.map(([k, n]) => `${n}(${k} 重心 ${centers[k][0]})`).join(' / '));

  const miss = [], flips = [], cutting = [];
  for (const f of fs.readdirSync(PARTS).filter((x) => x.endsWith('.jsx'))) {
    const text = fs.readFileSync(path.join(PARTS, f), 'utf8');
    if (!/^(39-beat-quest|80-screen-rhythm-quest)/.test(f)) { // ビートクエストは BeatQuestBodyImage(同じ表)
      for (const t of tagsOf(text)) {
        if (!(ART_EXPR.test(t.src) || ART_EXPR.test(definedAs(text, t))) || /monsterArtStyle\(|monsterArtPlacementStyle\(/.test(t.tag)) continue;
        if (EXEMPT.some((x) => (!x.file || x.file === f) && x.re.test(t.src.trim()))) continue;
        miss.push(`${f}:${t.line} ${t.src.trim().slice(0, 60)}`);
      }
    }
    // 切り取る枠(overflow-hidden)のすぐ中に全身を出す所は、尻尾が切れないよう artRoom / monsterArtStyle の4つめを渡す
    for (const m of text.matchAll(/<(?:div|span|button|li)\b[^<]*overflow-hidden[^<]*(?:<(?!\w)[^<]*)*<(DyedMonsterImage|img)\b/g)) {
      let d = 0, j = m.index + m[0].length;
      for (; j < text.length; j++) { const c = text[j]; if (c === '{') d++; else if (c === '}') d--; else if (c === '>' && d === 0) break; }
      const tag = text.slice(m.index + m[0].length, j);
      if (!/object-contain|objectFit:\s*'contain'/.test(tag)) continue;
      if (m[1] === 'DyedMonsterImage' ? !/artRoom=/.test(tag) : /monsterArtStyle\(/.test(tag) && !/, 1\)\}/.test(tag)) cutting.push(`${f}:${text.slice(0, m.index).split('\n').length}`);
    }
    if (!/^79-xmas|^39-beat|^80-screen-rhythm-quest/.test(f)) for (const m of text.matchAll(/([^{}\n]*(?:\bimg\b[^{}\n]*|-flip|\.mr))\{([^{}]*transform:\s*scaleX\(-1\)[^{}]*)\}/g)) if (!/--mh-art-flip/.test(m[2])) flips.push(`${f} ${m[1].trim().slice(-60)}`);
  }
  check('素の <img> で立ち絵を出す所は、体の真ん中でそろえる共通の関数を通している', !miss.length, miss.join('\n    '));
  check('切り取る枠の中の立ち絵は、尻尾が切れない大きさにしてある(artRoom)', !cutting.length, cutting.join(' '));
  check('絵そのものを左右反転する CSS に --mh-art-flip がある', !flips.length, flips.join('\n    '));
};

// ページの中に、共通の部品をいろいろな枠で並べる
const mountGallery = async () => {
  /* global DyedMonsterImage, MonsterArtFrame, MonsterIdleArt, DexMonsterIcon, CardVsArt, cardFieldArtTransform, monsterArtStyle, ALL_PLAYER_MONSTERS, UPCOMING_MONSTER_DRAFTS, ART_BODY_AXIS, React, ReactDOM */
  const h = React.createElement;
  const drafts = typeof UPCOMING_MONSTER_DRAFTS === 'object' ? UPCOMING_MONSTER_DRAFTS : {};
  const mons = Object.entries({ ...drafts, ...ALL_PLAYER_MONSTERS }).filter(([, m]) => m && m.imgUrl && ART_BODY_AXIS[m.imgUrl.split('?')[0].replace(/^images\//, '')] !== undefined);
  const el = document.createElement('div'); el.id = 'axis-gallery';
  el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#223;overflow:hidden';
  document.body.appendChild(el);
  const st = document.createElement('style');
  st.textContent = '#axis-gallery .gal{display:flex;flex-wrap:wrap;gap:2px;zoom:.5}#axis-gallery .f{position:relative;overflow:hidden;flex:none}#axis-gallery .flip img{transform:scaleX(-1);--mh-art-flip:-1}#axis-gallery .low img{object-position:50% 100%;--mh-art-py:100%}';
  el.appendChild(st);
  const host = document.createElement('div'); el.appendChild(host);
  const full = 'h-full w-full object-contain';
  const cell = (k, w, hh, cls, kid) => h('div', { key: k, className: `f ${cls}`, style: { width: w, height: hh } }, kid);
  const forms = ([id, m]) => {
    const dyed = (p = {}) => h(DyedMonsterImage, { baseId: id, src: m.imgUrl, alt: '', masuColors: [], className: full, ...p });
    const raw = (style, className) => h('img', { src: m.imgUrl, alt: '', className, style: monsterArtStyle(m.imgUrl, style, className) });
    const art = cardFieldArtTransform(m.imgUrl, false), foe = cardFieldArtTransform(m.imgUrl, true);
    return [
      cell('sq', 80, 80, 'chk', dyed({ artRoom: 1 })), cell('same', 110, 80, 'chk', h('div', { style: { width: 64, height: 64, margin: '0 auto' } }, dyed())), cell('wide', 120, 60, 'chk', dyed({ artRoom: 1 })), cell('cover', 60, 60, '', dyed({ className: 'h-full w-full object-cover' })),
      cell('raw', 80, 80, 'chk', h('img', { src: m.imgUrl, alt: '', className: full, style: monsterArtStyle(m.imgUrl, undefined, full, 1) })), cell('low', 100, 80, 'low', raw({ width: '100%', height: '100%', objectFit: 'contain' })),
      cell('flip', 80, 80, 'flip', raw(undefined, full)), cell('pflip', 80, 80, '', h('div', { style: { width: '100%', height: '100%', transform: 'scaleX(-1)' } }, dyed())),
      cell('frame', 80, 80, 'chk', h(MonsterArtFrame, { baseId: id, src: m.imgUrl, className: 'h-full w-full' })),
      cell('dex', 60, 60, '', h(DexMonsterIcon, { src: m.imgUrl })),
      cell('idle', 110, 90, 'chk', h('div', { style: { width: 64, height: 64, margin: '0 auto' } }, h(MonsterIdleArt, { baseId: id, image: dyed({ className: 'object-contain', style: { width: 64, height: 64 } }) }))),
      cell('vs', 90, 90, '', h(CardVsArt, { src: m.imgUrl, alt: '', aspect: 1, spread: 1.1 })),
      cell('field', 130, 106, 'chk', h('div', { style: { display: 'flex', justifyContent: 'center' } }, h('img', { src: m.imgUrl, alt: '', className: 'max-h-[106px] max-w-[126px] object-contain', style: { transform: art } }))),
      cell('foe', 130, 106, 'chk', h('div', { style: { display: 'flex', justifyContent: 'center' } }, h('img', { src: m.imgUrl, alt: '', className: 'max-h-[106px] max-w-[126px] object-contain', style: { transform: foe } }))),
    ];
  };
  ReactDOM.createRoot(host).render(h('div', { className: 'gal' }, mons.flatMap((x) => forms(x).map((c) => React.cloneElement(c, { key: `${x[0]}-${c.key}`, 'data-form': `${x[0]}-${c.key}` })))));
  for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 100)); const im = [...el.querySelectorAll('img')]; if (im.length > mons.length * 13 && im.every((x) => x.complete && x.naturalWidth)) break; }
  return mons.length;
};

const main = async () => {
  const argv = process.argv.slice(2);
  if (argv.includes('--sheet')) return sheet(argv[argv.indexOf('--sheet') + 1]);
  staticChecks();
  if (!argv.includes('--static')) {
    const { rows, missed, gallery } = await run({ scenes: ['temple-regen', 'temple-fusion-confirm'], sizes: ['tate'], port: 8857, gallery: mountGallery });
    const n = (gallery || {}).mons || 0;
    check('ためし置きの場面に、寄った絵の子が全員出ている', n === Object.keys(readAxis().axis).length, `${n}体`);
    const shown = (gallery || { rows: [] }).rows;
    check('ためし置きの絵を測れている', shown.length >= n * 13, `${shown.length}枚`);
    const far = shown.filter((r) => Math.abs(r.off) > LIMIT);
    check(`どの形の枠でも、体の真ん中が枠の真ん中にある(${LIMIT}px まで)`, !far.length, far.slice(0, 12).map((r) => `${r.form} ${r.off}px`).join(' / '));
    const cut = shown.filter((r) => r.chk && r.cut > 1);
    check('寄せても尻尾や羽が枠から切れない', !cut.length, cut.slice(0, 12).map((r) => `${r.form} ${r.cut}px`).join(' / '));
    check('本物の画面(再生・合体の確認)を開いて、絵を測れている', !missed.length && rows.length >= 6, missed.join(' ') || `${rows.length}枚`);
    const off = rows.filter((r) => Math.abs(r.off) > LIMIT);
    check('本物の画面でも、体の真ん中が枠の真ん中にある', !off.length, off.slice(0, 8).map((r) => `${r.scene} ${r.key} ${r.off}px`).join(' / '));
  }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
};

async function sheet(out) {
  const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp'));
  const { axis } = readAxis(); const { arts } = allyArts();
  const C = 220, N = 8, T = 16; const list = [...arts];
  const layers = [];
  for (let i = 0; i < list.length; i++) {
    const [k, name] = list[i]; const x = (i % N) * C, y = Math.floor(i / N) * (C + T);
    const { data, info } = await sharp(path.join(ROOT, 'monster-hero', 'images', k)).resize(C, C, { fit: 'inside' }).png().toBuffer({ resolveWithObject: true });
    const left = x + Math.floor((C - info.width) / 2);
    layers.push({ input: data, left, top: y + T + Math.floor((C - info.height) / 2) });
    const marks = [30, 35, 40, 45, 50, 55, 60, 65, 70].map((p) => `<line x1="${left - x + info.width * p / 100}" x2="${left - x + info.width * p / 100}" y1="${T}" y2="${C + T}" stroke="${p === 50 ? '#ff0' : '#7c9'}" stroke-width=".7"/>`).join('');
    const a = axis[k]; const red = a === undefined ? '' : `<line x1="${left - x + info.width * a}" x2="${left - x + info.width * a}" y1="${T}" y2="${C + T}" stroke="#f0f" stroke-width="2"/>`;
    layers.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${C}" height="${C + T}">${marks}${red}<text x="3" y="12" font-size="11" fill="#fff">${name} ${a === undefined ? '' : a}</text></svg>`), left: x, top: y });
  }
  await sharp({ create: { width: N * C, height: Math.ceil(list.length / N) * (C + T), channels: 3, background: '#28283c' } }).composite(layers).png().toFile(out);
  console.log(`写真: ${out}(黄 … 絵の真ん中 / 桃 … 表の値)`);
}
main().catch((e) => { console.log(`NG: 検査が途中で止まった — ${(e && e.stack) || e}`); process.exit(1); });

#!/usr/bin/env node
// HOME の看板で使う人物・モンスターの絵を、画面に出る大きさの約2.5〜3倍まで縮めた写しを作る(HOME の絵の展開メモリを増やさないため・2026-12-22 ホーム刷新)。
//   node tools/image/home-refresh-small-art.js          写しを作り直す(元の絵は変えない)
//   node tools/image/home-refresh-small-art.js --check  元の絵から作った写しがそろっているか(縦横比が同じ・大きすぎない)
'use strict';
const fs = require('fs'), path = require('path');
const sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));
const IMG = path.join(__dirname, '..', '..', 'monster-hero', 'images');
const OUT = 'home-refresh/home';
// [写しの名前, 元の絵(@ は配信しない置き場 tools/art-sources/), 写しの高さ]
const LIST = [
  ['kyuko', '@home-refresh/kyuko-beat.webp', 260], ['illumine', 'monsters/illumine.png', 250],
  ['kiki', '@home-refresh/kiki-battle.webp', 250], ['foe', '@home-refresh/battle-foe.webp', 210],
  ['mua', 'assistant/fullbody-view/mua.webp', 340], ['iblis', 'monsters/iblis.png', 220],
  ['sorashido-case', '@home-refresh/sorashido-case.webp', 150], ['card-back', 'card-battle/l/back.jpg', 150],
  ['beat-scene', '@home-refresh/beat-scene.webp', 290], ['battle-scene', '@home-refresh/battle-scene.webp', 290], ['success-scene', '@home-refresh/success-scene.webp', 290],
  ['case-scene', '@home-refresh/case-scene.webp', 104], ['card-scene', '@home-refresh/card-scene.webp', 104],
  ['sorashido', 'assistant/fullbody-view/sorashido.webp', 170],
  ['nav-mb', '@home-refresh/nav/mb.webp', 96], ['nav-market', '@home-refresh/nav/market.webp', 96], ['nav-home', '@home-refresh/nav/home.webp', 96], ['nav-temple', '@home-refresh/nav/temple.webp', 96], ['nav-assistant', '@home-refresh/nav/assistant.webp', 96],
  ['arena', '@home-refresh/battle-arena.webp', 427], ['arena-card', '@home-refresh/battle-arena.webp', 280], // 闘技場: 入口の舞台 / 難易度・モードの札
  ['settings-desk', '@home-refresh/settings-desk.webp', 200], // 設定の頭の絵
  // B組の舞台(ミッション・ギフトの頭): 画面では高さ約130px
  ['missions-stage', 'home-refresh/scenes/missions.webp', 150], ['kiki-stage', 'home-refresh/characters/kiki-missions.webp', 210], ['gift-stage', 'home-refresh/scenes/management.webp', 200], ['golem-stage', 'home-refresh/characters/golem-gift.webp', 210], ['profile-stage', 'home-refresh/scenes/profile.webp', 200],
  ['mission', '@home-refresh/mission.webp', 96], ['gift', '@home-refresh/gift.webp', 96],
];
(async () => {
  let ng = 0;
  fs.mkdirSync(path.join(IMG, OUT), { recursive: true });
  for (const [name, src, height] of LIST) {
    const from = src[0] === '@' ? path.join(__dirname, '..', 'art-sources', src.slice(1)) : path.join(IMG, src), to = path.join(IMG, OUT, `${name}.webp`);
    if (!process.argv.includes('--check')) await sharp(from).resize({ height, kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(to);
    if (!fs.existsSync(to)) { console.log(`NG: 写しが無い — ${name}`); ng++; continue; }
    const a = await sharp(from).metadata(), b = await sharp(to).metadata();
    const ok = b.height === height && Math.abs(a.width / a.height - b.width / b.height) < 0.01;
    if (!ok) ng++;
    console.log(`${ok ? 'OK' : 'NG'}: ${name} ${a.width}×${a.height} → ${b.width}×${b.height}(${Math.round(fs.statSync(to).size / 1024)}KB)`);
  }
  process.exit(ng ? 1 : 0);
})();

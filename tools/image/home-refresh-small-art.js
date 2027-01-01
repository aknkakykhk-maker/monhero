#!/usr/bin/env node
// HOME の看板で使う人物・モンスターの絵を、画面に出る大きさの約2.5〜3倍まで縮めた写しを作る(HOME の絵の展開メモリを増やさないため・2026-12-22 ホーム刷新)。
//   node tools/image/home-refresh-small-art.js          写しを作り直す(元の絵は変えない)
//   node tools/image/home-refresh-small-art.js --check  元の絵から作った写しがそろっているか(縦横比が同じ・大きすぎない)
'use strict';
const fs = require('fs'), path = require('path');
const sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));
const IMG = path.join(__dirname, '..', '..', 'monster-hero', 'images');
const OUT = 'home-refresh/home';
// [写しの名前, 元の絵(@ は配信しない置き場 tools/art-sources/), 写しの高さ, 切り取る所([左, 上, 幅, 高さ]・無ければ全体)]
const LIST = [
  ['kyuko', '@home-refresh/kyuko-beat.webp', 260], ['illumine', 'monsters/illumine.png', 250],
  ['kiki', '@home-refresh/kiki-battle.webp', 250], ['foe', '@home-refresh/battle-foe.webp', 210],
  ['mua', 'assistant/fullbody-view/mua.webp', 340], ['mua-wave', 'assistant/fullbody-view/mua__happy.webp', 340], // mua-wave = 入口を押した時に手を振る
  ['iblis', 'monsters/iblis.png', 220],
  ['sorashido-case', '@home-refresh/sorashido-case.webp', 150], ['card-back', 'card-battle/l/back.jpg', 150],
  ['beat-scene', '@home-refresh/beat-scene.webp', 290], ['battle-scene', '@home-refresh/battle-scene.webp', 290], ['success-scene', '@home-refresh/success-scene.webp', 290],
  ['case-scene', '@home-refresh/case-scene.webp', 104], ['card-scene', '@home-refresh/card-scene.webp', 104], ['case-dive', 'story-bg/xmas_study.jpg', 640], // case-dive = 事件簿の入口へ入り込む時の奥の絵(ほかの4つは次の画面の絵をそのまま使う)
  ['sorashido', 'assistant/fullbody-view/sorashido.webp', 170],
  ['nav-mb', '@home-refresh/nav/mb.webp', 96], ['nav-market', '@home-refresh/nav/market.webp', 96], ['nav-home', '@home-refresh/nav/home.webp', 96], ['nav-temple', '@home-refresh/nav/temple.webp', 96], ['nav-assistant', '@home-refresh/nav/assistant.webp', 96],
  ['arena', '@home-refresh/battle-arena.webp', 427], ['arena-card', '@home-refresh/battle-arena.webp', 280], // 闘技場: 入口の舞台 / 難易度・モードの札
  ['settings-desk', '@home-refresh/settings-desk.webp', 180, [435, 2, 585, 240]], // 設定の頭の絵(窓・灯り・台・人物の所だけ。左の暗い壁は切る)
  // B組の舞台(ミッション・ギフトの頭): 画面では高さ約130px
  ['missions-stage', '@home-refresh/missions-scene.webp', 150], ['kiki-stage', '@home-refresh/kiki-missions.webp', 210], ['gift-stage', 'home-refresh/scenes/management.webp', 200], ['golem-stage', '@home-refresh/golem-gift.webp', 210], ['profile-stage', '@home-refresh/profile-scene.webp', 200],
  // プロフィールの石碑と2つの看板: 枠に見える所だけを切る
  ['profile-card', '@home-refresh/profile-scene.webp', 200, [254, 0, 597, 340]], ['door-records', '@home-refresh/battle-scene.webp', 180, [0, 86, 312, 217]], ['door-assistant', '@home-refresh/success-scene.webp', 180, [0, 9, 482, 335]],
  ['mission', '@home-refresh/mission.webp', 96], ['gift', '@home-refresh/gift.webp', 96],
];
(async () => {
  let ng = 0;
  fs.mkdirSync(path.join(IMG, OUT), { recursive: true });
  for (const [name, src, height, cut] of LIST) {
    const from = src[0] === '@' ? path.join(__dirname, '..', 'art-sources', src.slice(1)) : path.join(IMG, src), to = path.join(IMG, OUT, `${name}.webp`);
    if (!process.argv.includes('--check')) await (cut ? sharp(from).extract({ left: cut[0], top: cut[1], width: cut[2], height: cut[3] }) : sharp(from)).resize({ height, kernel: 'lanczos3' }).webp({ quality: 92, alphaQuality: 100, effort: 6 }).toFile(to);
    if (!fs.existsSync(to)) { console.log(`NG: 写しが無い — ${name}`); ng++; continue; }
    const a = cut ? { width: cut[2], height: cut[3] } : await sharp(from).metadata(), b = await sharp(to).metadata();
    const ok = b.height === height && Math.abs(a.width / a.height - b.width / b.height) < 0.01;
    if (!ok) ng++;
    console.log(`${ok ? 'OK' : 'NG'}: ${name} ${a.width}×${a.height} → ${b.width}×${b.height}(${Math.round(fs.statSync(to).size / 1024)}KB)`);
  }
  process.exit(ng ? 1 : 0);
})();

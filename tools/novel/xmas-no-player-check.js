#!/usr/bin/env node
// 事件簿の台本に、プレイヤーを作中の人物として出していないかの見張り(r1126-115 追記24)。
//   社長「プレイヤーはあくまでゲームをやってそれを見ながら操作して考える側で、ゲームの中身のプレイヤーが認識できるものではない」
//   → 作中の人物(外側の層の助手たちも)はプレイヤーの存在を知らない・話しかけない。プレイヤーの名前 {name} を台本の行に書かない
// 見る物: docs/progress/event-xmas-2026/SCRIPT.md の事件簿の部分(「## みんなで進む話(レイド)」より前)と arcs/*.md の表の行
//   レイドのお話は対象外。arcs/X-a1-joshu.md(助手の道)は、書いている会話が直し終わるまで除外(終わったら EXCLUDE から外す)
// 使い方: node tools/novel/xmas-no-player-check.js [--self]   … --self はわざと {name} を入れた行で NG になるかを確かめる
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DIR = path.join(ROOT, 'docs/progress/event-xmas-2026');
const SCRIPT = path.join(DIR, 'SCRIPT.md');
const ARCS = path.join(DIR, 'arcs');
const EXCLUDE = new Set(['X-a1-joshu.md']); // 助手の道(書いている会話が直したら外す)
const RAID_HEAD = '## みんなで進む話(レイド)';

const findIn = (md, file) => {
  const out = [];
  md.split('\n').forEach((line, i) => {
    if (!/^\|/.test(line)) return; // 表の行(台詞・帯・選択)だけ。前書きの説明は見ない
    if (/\{name\}/.test(line)) out.push(`${file}:${i + 1}  ${line.slice(0, 90)}`);
  });
  return out;
};

const novelPart = (md) => { const at = md.indexOf(RAID_HEAD); return at >= 0 ? md.slice(0, at) : md; };

if (process.argv.includes('--self')) {
  const bad = '| 1-1-1 | あつ | normal | 「{name}、手伝って」 |\n| 1-1-2 | 帯 | | (帯)雪の朝 |';
  const good = '| 1-1-1 | あつ | normal | 「みゅあ、手伝って」 |';
  const raid = `| 1-1-1 | 帯 | | (帯)雪 |\n${RAID_HEAD}\n| R-1 | あつ | normal | 「{name}、行こう」 |`;
  const ok = findIn(bad, 'bad').length === 1 && findIn(good, 'good').length === 0 && findIn(novelPart(raid), 'raid').length === 0;
  console.log(ok ? 'OK: 検査の検査(わざと入れた {name} を見つけ、レイドは外す)' : 'NG: 検査の検査が合わない');
  process.exit(ok ? 0 : 1);
}

const hits = [...findIn(novelPart(fs.readFileSync(SCRIPT, 'utf8')), 'SCRIPT.md')];
fs.readdirSync(ARCS).filter((f) => f.endsWith('.md') && !EXCLUDE.has(f)).sort()
  .forEach((f) => hits.push(...findIn(fs.readFileSync(path.join(ARCS, f), 'utf8'), `arcs/${f}`)));

if (hits.length) {
  console.log(`NG: 事件簿の台本に {name}(プレイヤー)が ${hits.length} 行。人物どうしの会話・主役が主語の地の文にする(r1126-115 追記24)`);
  hits.slice(0, 10).forEach((h) => console.log(`  ${h}`));
  if (hits.length > 10) console.log(`  … ほか ${hits.length - 10} 行`);
  process.exit(1);
}
console.log(`OK: 事件簿の台本に {name}(プレイヤー)が出ていない(除外: ${[...EXCLUDE].join('・')})`);

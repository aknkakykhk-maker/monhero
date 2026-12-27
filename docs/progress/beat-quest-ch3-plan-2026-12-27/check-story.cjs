// 読み物の話者を従来の台本形式に写し、一時フォルダで既存の口調検査をそのまま実行する。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const script = read('script.md');
const bosses = read('bosses.md');
const episodes = script.split(/^## 第/m).slice(1);
assert.equal(episodes.length, 10);
episodes.forEach((episode, i) => {
  const n = 21 + i;
  assert(episode.startsWith(n + '話　'));
  const battles = [...episode.matchAll(/^\*\*★ (\d)戦目(.*?)\*\*/gm)];
  assert.deepEqual(battles.map(m => +m[1]), [1, 2, 3]);
  const name = battles[2][2].trim();
  const row = bosses.split('\n').find(l => l.startsWith('| ' + n + ' | ['));
  assert(row.includes('[' + name + ']'), name);
  assert(episode.includes(row.split('|')[3].split('（')[0].trim()), name);
  assert.equal(episode.includes('**〈箱・'), [23, 29, 30].includes(n));
});
const actors = { 'みゅあ':'mua', 'あつ':'atsu', 'きき':'kiki', 'ももすけ':'momosuke', 'ミーア':'npc_mia',
  'ソラシド':'sorashido', 'タクト':'takt', 'ワトソンくん':'watson', 'ハム':'ham', 'スエゾー':'suezo',
  '下っぱ隊長':'npc_minion_boss', 'もちまる':'bq0_mochimaru', '幼いみゅあ':'bq0_young_mua' };
const seen = new Set();
const rows = script.split('\n').map(line => {
  if (!line.startsWith('**') || /^\*\*[★〈]/.test(line)) return '';
  const [, role, content] = line.match(/^\*\*([^*]+)\*\*　(.+)$/);
  assert(actors[role], role);
  seen.add(role);
  const t = content.replace(/〔[^〕]+〕/g, '').trim();
  assert(t && !t.includes("'"));
  if (role === 'ハム') assert(t.includes('吾輩'));
  if (role === 'スエゾー') assert(/んと|あかん|へん|んや/.test(t));
  return "{ who:'" + actors[role] + "', t:'" + t + "' },";
});
assert.equal(seen.size, Object.keys(actors).length);
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'island-'));
try {
  const check = 'voice-check-ch2.js';
  fs.copyFileSync(path.join(__dirname, '../beat-quest-story-2026-12-11', check), path.join(dir, check));
  fs.writeFileSync(path.join(dir, 'ch3-script.md'), rows.join('\n'));
  execFileSync(process.execPath, [check, '--ch3'], {cwd:dir, stdio:'inherit'});
} finally {
  fs.rmSync(dir, {recursive:true});
}

#!/usr/bin/env node
// 第3章では周回に箱を持ち込まない。各戦いの前後と初回4か所の合図を台本から照合する。
// --source-only は他章の制作中、共通データに登録する前にこの台本だけを点検する場合。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const book = read('docs/progress/beat-quest-story-2026-12-11/ch3-script.md');
const ui = read('monster-hero/src/parts/39-beat-quest-island-story.jsx');
const parse = (s) => JSON.parse(JSON.stringify(vm.runInNewContext('(' + s + ')', {}, { timeout:1000 })));
const lines = book.split('\n').filter(l => l.startsWith('{'));
const rows = parse('[' + lines.join('\n') + ']');
const loc = { '始まり':'start', '1戦目の後':'mid', 'ボスの前':'boss', '終わり':'end' };
const sections = new Map(), where = [], boxes = [], art = new Set(), fx = new Set();
let ep = 0, scene = '', i = 0, stand = [];
for (const line of book.split('\n')) {
  if (/^## 第/.test(line)) ep = 20 + Number(line.match(/第(\d+)話/)[1]);
  if (/^## OUT-/.test(line)) { ep = 0; scene = ''; }
  const key = /^### ([^\s　]+)/.exec(line);
  if (key) scene = loc[key[1]] || '';
  if (!line.startsWith('{')) continue;
  const r = rows[i++];
  where.push([ep,scene]);
  if (r.stand) stand = r.stand; else if (r.bg) stand = []; // 立つ人は、次に書き直すか背景が変わるまで続く
  if (ep && scene) {
    const name = ep + '/' + scene;
    if (!sections.has(name)) {
      assert(r.bg && r.bgm, name + 'の冒頭の背景と曲');
      sections.set(name, []);
    }
    sections.get(name).push(r);
  }
  if (r.bg?.startsWith('bq3_')) {
    const file = 'monster-hero/images/story-bg/bq3_bg_' + r.bg.slice(4) + '.jpg';
    assert(fs.existsSync(path.join(root, file)),file);
  }
  if (r.bg === 'bq3_chest_cape_color') assert(ep === 30 && scene === 'end' && boxes.at(-1)?.[2] === 'cape');
  if (r.islandBox) {
    boxes.push([ep,scene,r.islandBox]);
    assert(r.t || r.fxText, '読み返しの文');
    assert(!r.bandBig && !r.memory && !r.islandArt && !r.islandFx, '箱だけを出す');
  }
  if (r.islandArt) { assert.equal(stand.length,1,`第${ep}話 ${scene} ボスの絵の隣に立つのは1人`); art.add(r.islandArt); }
  if (r.islandFx) fx.add(r.islandFx);
  assert(!r.portArt && !r.portFx && !r.weaponArt);
}
assert.equal(i,rows.length);
assert.equal(sections.size,40);
assert.deepEqual(boxes,[[23,'end','lesson'],[29,'start','pack'],[30,'end','return'],[30,'end','cape']]);
for (let k=0;k<rows.length;k++) if (rows[k].islandBox) {
  assert.deepEqual(where[k],where[k+1], '箱のあとも同じ場面へ');
  assert(rows[k+1].t || rows[k+1].fxText);
}
assert.deepEqual([...art].sort(),Array.from({length:10},(_,n)=>String(n+21)));
assert.deepEqual([...fx].sort(),['address','bell','chest','closed','herb','notes','open','ribbon','shine','unseal','wave']);
const cape = sections.get('30/end');
assert.equal(rows[rows.findIndex(r=>r.islandBox==='pack')+1].islandFx,'address');
const back=cape.findIndex(r=>r.islandBox==='return');
assert.deepEqual(cape.slice(back+1,back+5).map(r=>r.islandFx),['address','unseal','closed','open']);
assert(cape.findIndex(r=>r.islandBox==='cape') < cape.findIndex(r=>r.bg==='bq3_chest_cape_color'));
assert.equal(rows.filter((r,k)=>r.islandFx==='notes'&&rows[k-1]?.islandFx!=='notes').length,2);
assert(ui.includes('BEAT_QUEST_STORY_FOES[no]'));
console.log('OK 台本 '+rows.length+'行・台詞'+rows.filter(r=>r.t).length+'行・40場面・合図'+rows.filter(r=>r.islandFx).length+'か所・10体・箱4回');
if (!process.argv.includes('--source-only')) {
  const data = read('monster-hero/data/assistants.js');
  const block = data.split('const BEAT_QUEST_STORY_CH3 = Object.freeze(')[1].split('// </beat-quest-story-ch3>')[0];
  const ch = parse(block.slice(0,block.lastIndexOf(');')));
  assert.equal(ch.episodes.length,10);
  const fromData = [...ch.out0];
  ch.episodes.forEach((item,k) => {
    assert.equal(item.no,k+1);
    fromData.push(...(item.card||[]));
    for (const s of Object.values(loc)) {
      assert.deepEqual(item[s],sections.get((21+k)+'/'+s), (21+k)+'/'+s);
      fromData.push(...item[s]);
    }
  });
  fromData.push(...ch.outEnd);
  assert.equal(fromData.length,rows.length);
  rows.forEach((r,n) => {
    for (const [field,v] of Object.entries(r)) assert.deepEqual(fromData[n][field],v, (n+1)+'行目 '+field);
  });
  console.log('OK 章の前後、題札、各話の始まり・1戦目の後・ボスの前・終わりが台本と一致');
}

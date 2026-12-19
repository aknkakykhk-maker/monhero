// 全章を合わせたリポジトリ直下で node 資料/names.cjs > 照合.csv
// 仮記録さえ使わず、台本・回想・先に測った山場名を読み比べる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = f => fs.readFileSync(f, 'utf8');
const s = read('monster-hero/data/assistants.js');
const a = s.indexOf('const BEAT_QUEST_STORY_PROLOGUE = ');
const b = s.indexOf('const EVENT_REPLAYS = ');
assert(a>=0 && b>a);
const rows = s.slice(b).split('\n').filter(l=>/^\s*\{ id: 'bq_ch(?:[3-9]|1[0-2])_ep\d+',/.test(l));
assert.equal(rows.length,100);
const {loc,lines,mem} = vm.runInNewContext(s.slice(a,b)+';({loc:beatQuestStoryLocate,lines:beatQuestStoryLines,mem:['+rows.join('\n')+']})');
const played = JSON.parse(read(path.join(__dirname,'verified.json'))).episodes;
const foes = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx');
const bossRows = [...foes.matchAll(/^  (\d+): Object\.freeze\(\{ sp: '[^']+', name: '([^']+)'/gm)];
const data = [['章','章の名前','通し話数','章の中の話数','題','回想','戦った山場','山場の前の文','章末の予告']];
const field = x => '"'+String(x).replaceAll('"','""')+'"';
for (let n=21;n<=120;n++) {
  const {ch,ep,base} = loc(n), c=Math.ceil(n/10), i=n-10*(c-1);
  const first = lines(n,'start'), last = lines(n,'end');
  const id='bq_ch'+c+'_ep'+i, title='第'+c+'章 '+ch.title;
  assert.equal(base,10*(c-1));assert.equal(i,ep.no);
  assert.equal(ch.episodes.length,10);
  const m=mem.filter(r=>r.id===id);assert.equal(m.length,1);
  assert.equal(m[0].title,'ビートクエスト 第'+c+'章 第'+i+'話 ～'+ep.title+'～');
  assert.equal(m[0].unlockedKey,'beatQuestCh'+c+'Ep'+i+'Seen');
  assert.equal(JSON.stringify(m[0].script),JSON.stringify(lines(n,'all')));
  assert(first.some(l=>l.bandBig && l.fxText.includes('第'+i+'話 '+ep.title)), n+' 話の題');
  if(i===1) assert(first.some(l=>l.bandBig && l.fxText.includes(title)),title);
  let preview='';
  if(i===10) {
    preview=n===120?'奈落の楽譜庫':'第'+(c+1)+'章 '+loc(n+1).ch.title;
    assert(last.some(l=>l.fxText?.includes(preview)),preview);
  }
  const p=played[n-21];assert.equal(p.n,n);assert.equal(p.title,ep.title);
  const defs=bossRows.filter(row=>Number(row[1])===n);
  assert.equal(defs.length,1,'山場の登録数 '+n);
  const name=defs[0][2], original=p.foes.at(-1);
  if(n===118 && process.argv.includes('--watch')){
    assert.equal(original,'黒い楽団の下っぱ隊長');assert.equal(name,'最後の見張り');
  } else assert.equal(name,original);
  const text=(ep.boss||[]).map(l=>l.fxText || l.t || '').filter(Boolean).join(' ').replace(/\s+/g,' ');
  data.push([c,ch.title,n,i,ep.title,id,name,text.slice(0,110),preview]);
}
assert.equal(loc(121),null);
process.stdout.write('\uFEFF'+data.map(row=>row.map(field).join(',')).join('\n')+'\n');

// 参照表の段階で譜面を開かず、曲別 JS だけで全曲版と同じ譜面・キー順を復元できるか。
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const {createHash} = require('node:crypto');
const {isGenerated,songPairGenerated,mergeStampedHtml} = require('../merge-main');
const vm = require('node:vm');
const root = path.resolve(__dirname,'../../monster-hero');
const read = file => fs.readFileSync(path.join(root,file),'utf8');
const context = vm.createContext({});
const readData = (ctx,file) => vm.runInContext(read(file)+'\n;({RHYTHM_SONGS,RHYTHM_PROTO_SONGS,RHYTHM_DEMO_SONG_IDS,mhLazyNotesStats,rhythmChartTickCount})',ctx);
const baseline = vm.createContext({});
const all = readData(baseline, 'data/rhythm-mode.js');
const list = readData(context,'data/rhythm-list.js');
const scripts = [];
const received = new Set();
const html = read('index.html');
const full = read('data/rhythm-mode.js');
const catalog = read('data/rhythm-list.js');
assert.ok(isGenerated('monster-hero/data/rhythm-mode.js') && isGenerated('monster-hero/data/rhythm-list.js'));
assert.ok(!isGenerated('monster-hero/rhythm-charts/evans.js'));
assert.ok(songPairGenerated(full,catalog));
assert.ok(!songPairGenerated(full+' ',catalog));
const row = html.split('\n').find(line=>line.includes('],"data/rhythm-list.js?v='));
const merge = other => mergeStampedHtml('<<<<<<< HEAD\n'+row+'\n=======\n'+other+'\n>>>>>>> main\n');
assert.equal(merge(row.replace(/,\d+,/,',0,')),row+'\n');
assert.equal(merge(row+'/*手書き*/'),null);
const countScript = html.match(/<script id="mh-rhythm-counts">([\s\S]*?)<\/script>/)[1];
const url = html.match(/src="(data\/rhythm-list.js\?v=\w+)"/)[1];
context.document = {createElement(){return {remove(){}};},head:{appendChild(s){scripts.push(s);}}};
context.document.currentScript={previousElementSibling:{getAttribute:()=>url}};
vm.runInContext(countScript,context);
assert.equal(list.mhLazyNotesStats().builds,0);
assert.equal(JSON.stringify(list.RHYTHM_DEMO_SONG_IDS),JSON.stringify(all.RHYTHM_DEMO_SONG_IDS));
const manifest = JSON.parse(read('asset-manifest.json'));
const sourceSongs = [...all.RHYTHM_SONGS,...all.RHYTHM_PROTO_SONGS];
const songs = [...list.RHYTHM_SONGS,...list.RHYTHM_PROTO_SONGS];
assert.deepEqual(Array.from(songs,x=>x.songId), Array.from(sourceSongs,x=>x.songId));
// 一覧の表示に要る件数は取得を始めずに出せる。試験用の VM で HELL を含む場合も調べる。
context.RELEASE_FLAGS=baseline.RELEASE_FLAGS={rhythmHell:true};
// SINGULARITY(HELL と同じ譜面)の件数も、譜面を取りに行かずに出せる
if(!context.localStorage)context.localStorage={getItem:k=>k==='mh_rhythm_singularity_preview_v1'?'1':null};if(!baseline.localStorage)baseline.localStorage={getItem:k=>k==='mh_rhythm_singularity_preview_v1'?'1':null};
let tickCounts=0;
for (const phase of ['before','after']) {
  context.__MH_RHYTHM_CHART_SWITCH=baseline.__MH_RHYTHM_CHART_SWITCH=phase;
  for (const [i,song] of songs.entries()) {
    const original=sourceSongs[i];
    for (const d of Object.getOwnPropertyNames(song.difficulties)) {
      const c=song.difficulties[d], old=original.difficulties[d];
      if (!c) continue;
      assert.equal(c.totalNotes,old.totalNotes,song.songId+'/'+d);
      assert.equal(list.rhythmChartTickCount(song,c,d),all.rhythmChartTickCount(original,old,d),song.songId+'/'+d);
      tickCounts++;
    }
  }
}
const sample=songs[0];
assert.equal(list.rhythmChartTickCount(sample,{notes:[]},'EASY'),0);
assert.equal(scripts.length,0);
assert.equal(list.mhLazyNotesStats().builds,0);
console.log('OK: 曲一覧の刻みとノーツ数、切り替え前後と HELL を含め '+tickCounts+' 件、取得0');
let compared=0;
for (const phase of ['after','before']) {
  context.__MH_RHYTHM_CHART_SWITCH=baseline.__MH_RHYTHM_CHART_SWITCH=phase;
  for (const [i,song] of songs.entries()) {
    const original=sourceSongs[i];
    if (phase==='before' && !vm.runInContext('RHYTHM_SWITCHING_CHARTS',context)[song.songId]) continue;
    for (const [d,chart] of Object.entries(song.difficulties)) {
      const label=song.songId+'/'+d;
      let serialized;
      try { serialized=JSON.stringify(chart); }
      catch (promise) {
        assert.ok(typeof promise.then==='function',label+': '+promise);
        assert.equal(scripts.length,1,label);
        const script=scripts.pop(), [file,version]=script.src.split('?v=');
        const id = file.match(/^rhythm-charts\/([a-z0-9_]+)\.js$/)[1];
        assert.ok(!received.has(id),file+' を2回取得');
        received.add(id);
        assert.equal(script.integrity,'sha256-'+createHash('sha256').update(read(file)).digest('base64'));
        assert.equal(manifest.files[file].pack,'beat');
        assert.equal(manifest.files[file].v,version);
        context.document.currentScript=script;
        vm.runInContext(read(file),context);
        script.onload();
        serialized=JSON.stringify(chart);
      }
      if (serialized!==JSON.stringify(original.difficulties[d])) throw Error('譜面が違います '+phase+'/'+label);
      compared++;
    }
  }
}
assert.deepEqual([...received].sort(),Array.from(all.RHYTHM_DEMO_SONG_IDS).sort());
console.log('OK: 起動・曲一覧の譜面取得0。ID・曲順・全譜面・切り替え前後の比較 '+compared+' 件');

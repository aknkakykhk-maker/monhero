#!/usr/bin/env node
// 譜面を「使うときに組み立てる」形(mhLazyNotes)が崩れていないかを見張る(2026-12-10 r1210-027)。
//   Android の Chrome だけで落ちる件で、起動で全曲・全難易度(約900本)のノーツを組み立てて JS のメモリが約 23MB ふさがっていた。
//   社長の選択「A: 使う曲だけ組み立てる」で、譜面の中身はそのまま、包み方だけを mhLazyNotes((t,h,f,s)=>[ … ],mhTap,…) にした。
// 見るもの:
//   1. その場で組み立てる古い包み ((t,h,f,s)=>[ … ])(mhTap,…) が、決まった例外(組み立てた譜面をさらに加工している物)のほかに増えていない
//      (新曲の入れ物を古い形で写すと、その曲は起動で組み立てられる)
//   2. 読み込んだだけで組み立てる譜面が少ない(演出を付ける一部の曲だけ)
//   3. 全曲の表を作っても、選曲で全曲の「ノーツがあるか」を見ても、組み立てない
//   4. 組み立てた中身と数が、その場で組み立てたときと同じ(1曲を両方の形で組み立てて比べる)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const FILE = path.join(ROOT, 'monster-hero/data/rhythm-mode.js');
const src = fs.readFileSync(FILE, 'utf8');
let ng = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) ng += 1; };

// 1. 古い包みの例外(組み立てた一覧を grievousLadyQuiet や .filter で加工してから使う物)
const EAGER_OK = new Set(['sheriruthMasterNotes', 'grievousLadyEasyNotes', 'grievousLadyNormalNotes', 'grievousLadyHardNotes',
  'grievousLadyExpertNotes', 'grievousLadyMasterNotes', 'grievousLadyHellBaseNotes']);
const eager = [...src.matchAll(/^const ([A-Za-z0-9_]+)=\(\([a-zA-Z,]+\)=>\[$/gm)].map((m) => m[1]);
const lazyCount = (src.match(/^const [A-Za-z0-9_]+=mhLazyNotes\(\([a-zA-Z,]+\)=>\[$/gm) || []).length;
const extra = eager.filter((n) => !EAGER_OK.has(n));
check('譜面の入れ物は使うときに組み立てる形 mhLazyNotes((t,h,f,s)=>[ … ],mhTap,…)(古い形は決まった例外だけ)', extra.length === 0,
  extra.length ? `古い形: ${extra.slice(0, 5).join(', ')}` : `使うときに組み立てる ${lazyCount} 本・例外 ${eager.length} 本`);
check('使うときに組み立てる譜面が 600 本以上ある(包みを戻していない)', lazyCount >= 600, String(lazyCount));

// 2・3. 読み込んで、全曲の表を作り、選曲と同じように全曲の「ノーツがあるか」を見る
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(`${src}\n;globalThis.__x={stats:mhLazyNotesStats,has:rhythmChartHasNotes,songs:RHYTHM_SONGS,diffs:RHYTHM_DIFFICULTIES,demo:rhythmDemoDifficulties,list:mhLazyNotesList,lazyOf:mhChartLazyOf};`, ctx, { filename: 'rhythm-mode.js' });
const x = ctx.__x;
const atLoad = x.stats().builds;
check('読み込んだだけで組み立てる譜面は 60 本まで(演出を付ける一部の曲だけ)', atLoad <= 60, `${atLoad} 本`);
let charts = 0, lazy = 0, withNotes = 0;
for (const song of x.songs) {
  x.demo(song, x.diffs);
  for (const id of Object.keys(song.difficulties || {})) {
    const c = song.difficulties[id]; if (!c) continue;
    charts += 1; if (x.lazyOf(c)) lazy += 1;
    if (x.has(c)) withNotes += 1;
    void c.totalNotes; void c.level;
  }
}
const afterScan = x.stats().builds;
check('全曲の「ノーツがあるか」・ノーツの数・Lv. を見ても組み立てない', afterScan === atLoad, `読み込み ${atLoad} → 見たあと ${afterScan}(譜面 ${charts} 本・待つ形 ${lazy} 本・ノーツあり ${withNotes} 本)`);
check('曲の一覧の譜面の大半が、使うときに組み立てる形のまま', lazy >= charts * 0.8, `${lazy}/${charts}`);

// 4. 1曲を両方の形で組み立てて比べる(数・中身)
const name = (src.match(/^const ([A-Za-z0-9_]+)=mhLazyNotes\(\(t,h,f,s\)=>\[$/m) || [])[1];
const body = (() => {
  const at = src.indexOf(`const ${name}=mhLazyNotes((t,h,f,s)=>[`);
  const end = src.indexOf('\n],', at);
  return src.slice(at + `const ${name}=mhLazyNotes(`.length, end + 2);
})();
const same = vm.runInContext(`(()=>{const lazy=mhChart(1,${name},1000);const eager=mhChart(1,(${body})(mhTap,mhHoldV2,mhFlick,mhSlideV2),1000);
  return {n1:lazy.totalNotes,n2:eager.totalNotes,j1:JSON.stringify(lazy),j2:JSON.stringify(eager)};})()`, ctx);
check(`使うときに組み立てた譜面は、その場で組み立てたものと同じ(${name})`, same.n1 === same.n2 && same.n1 > 0 && same.j1 === same.j2, `ノーツ ${same.n1} / ${same.n2}`);

// 組み立てた物を新しい順に決まった数だけ持つ(古い物は手放す)
const keep = x.stats().keep;
let n = 0; for (const song of x.songs) { for (const id of Object.keys(song.difficulties || {})) { const c = song.difficulties[id]; if (c && x.lazyOf(c)) { void c.notes; n += 1; } } if (n > keep * 3) break; }
check(`組み立てた譜面は新しい順に ${keep} 本までしか持たない`, x.stats().live <= keep, `持っている ${x.stats().live} 本`);

console.log(ng ? `\nNG ${ng} 件` : '\nすべてOK');
process.exit(ng ? 1 : 0);

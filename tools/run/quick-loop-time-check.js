#!/usr/bin/env node
// クイック∞周回の1周の時間の記録(45-quick-loop-time.jsx・mh_quick_loop_time_v1)を見る。
//   node tools/run/quick-loop-time-check.js            計算と結線(ブラウザなし)
//   node tools/run/quick-loop-time-check.js --browser  実際に周回して、保存に残ることも見る(約1分)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const part = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/45-quick-loop-time.jsx'), 'utf8').split('// DEBUG MENU だけの一覧')[0];
const box = {}; vm.runInNewContext(`${part}\nout.n=normalizeQuickLoopTime;out.add=addQuickLoopTime;out.start=quickLoopClockStart;out.mark=quickLoopClockMark;out.med=quickLoopTimeMedian;out.KEEP=QUICK_LOOP_TIME_KEEP;`, { out: box });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

for (const bad of [null, undefined, 1, 'x', [], {}, { by: [] }, { by: { Legend: 5, '../x': { clear: [] } } }]) check(`壊れた値 ${JSON.stringify(bad)} は空になる`, same(box.n(bad), { v: 1, by: {} }));
let s = box.add(null, 'Legend', 'clear', { ms: 41000, seen: 50000, at: 5 });
s = box.add(s, 'Legend', 'clear', { ms: 10000, seen: 10000, at: 6, fast: true });
s = box.add(s, 'Legend', 'lose', { ms: 30000, seen: 30000, at: 7, wave: 8 });
check('勝ち・負けを別に数え、新しい順に並ぶ', s.by.Legend.clears === 2 && s.by.Legend.loses === 1 && s.by.Legend.clear[0].ms === 10000 && s.by.Legend.lose[0].wave === 8);
check('速回しの周は最速に使わない', s.by.Legend.best === 41000, String(s.by.Legend.best));
check('読み直しても同じ', same(box.n(JSON.parse(JSON.stringify(s))), s));
const before = JSON.stringify(s);
check('短すぎ・長すぎ・数でない時間は足さない', [0, -1, 999, 3600001, NaN, 'a'].every((ms) => JSON.stringify(box.add(s, 'Legend', 'clear', { ms })) === before));
for (let i = 0; i < 30; i++) s = box.add(s, 'Legend', 'clear', { ms: 20000 + i });
check('残すのは決めた数まで・回数は数え続ける', s.by.Legend.clear.length === box.KEEP && s.by.Legend.clears === 32);
check('真ん中の値', box.med([{ ms: 3 }, { ms: 1 }, { ms: 2 }]) === 2 && box.med([{ ms: 1 }, { ms: 4 }]) === 3 && box.med([]) === 0);
const c = box.start(1, 1000, true, true);
box.mark(c, 6000, false, true); box.mark(c, 16000, true, true); box.mark(c, 19000, true, false); box.mark(c, 99000, true, true); box.mark(c, 100000);
check('止まっている間は ms に入らず、見えていない間はどちらにも入らない', c.ms === 9000 && c.seen === 19000, JSON.stringify(c));
box.mark(c, 50000); check('時刻が戻っても減らない', c.ms === 9000);

const app = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
check('次の周を始める直前に勝ちを記録する', /recordQuickLoopTime\('clear'\);\s*const repeatResult=startRunFromRepeatTemplate\(/.test(app));
check('∞周回で負けた時だけ、止める前に負けを記録する', /if\(stopKey==='defeat'&&autoRepeatRef\.current\)recordQuickLoopTime\('lose'\);[^\n]*\n[^\n]*\n\s*if\(hp<=0\)stopAllAuto\('defeat'\);/.test(app));
check('違うランの時計・読み込み前は記録しない', /clock\.runId !== runIdRef\.current \|\| !quickLoopTimeRef\.current/.test(app));

(async () => {
  if (process.argv.includes('--browser')) {
    process.env.PORT = process.env.PORT || '8941';
    const Module = require('module'), file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
    let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright'));
    const mons = ['Suezo', 'Golem', 'Tiger', 'Ham'].map((baseId, i) => ({ id: `q${i}`, baseId, name: baseId, bondXp: 1000, createdAt: 1, statPoints: { hp: 1e6, atk: 1e5, def: 1e5, guts: 200 } }));
    const strong = `put('mh_masu_mons',${JSON.stringify(mons)});put('mh_masu_migrated',true);put('mh_monster_roster',['masu:q0','masu:q1','masu:q2','masu:q3','Pixie','Monol','Oboro','Mocchi']);put('mh_gold', 1000);`;
    const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src}\nmodule.exports={serve,boot,use:(a,b)=>0};`.replace("put('mh_gold', 1000);", strong).replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'"), file);
    const weak = new Module(file); weak.filename = file; weak.paths = m.paths; weak._compile(`${src}\nmodule.exports={boot};`, file);
    const server = await m.exports.serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    try {
      const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mh_quick_loop_time_v1') || 'null'));
      const until = async (page, ok, ms) => { const end = Date.now() + ms; let v = null; while (Date.now() < end) { v = await read(page); if (v && ok(v)) return v; await page.waitForTimeout(500); } return v; };
      await Promise.all([
        (async () => { const { page, fatal } = await m.exports.boot(browser, true, undefined, 'Hell'); const v = await until(page, (x) => x.by.Hell && x.by.Hell.clears >= 2, 90000), r = v && v.by.Hell;
          check('強い編成: 2周ぶん残る', !!r && r.clears >= 2 && r.loses === 0 && r.best > 5000 && r.best < 60000 && r.clear.every((x) => !x.fast && x.seen >= x.ms), JSON.stringify(v));
          check('強い編成: エラーが出ない', fatal.length === 0, fatal.join(' / ')); })(),
        (async () => { const { page, fatal } = await weak.exports.boot(browser, true, undefined, 'Hell'); const v = await until(page, (x) => x.by.Hell && x.by.Hell.loses >= 1, 90000), r = v && v.by.Hell;
          check('弱い編成: 負けた時間と WAVE が残り、勝ちには入らない', !!r && r.loses >= 1 && r.clears === 0 && r.lose[0].wave >= 1, JSON.stringify(v));
          check('弱い編成: エラーが出ない', fatal.length === 0, fatal.join(' / ')); })(),
      ]);
    } finally { await browser.close(); server.close(); }
  }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

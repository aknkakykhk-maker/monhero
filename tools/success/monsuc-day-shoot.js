#!/usr/bin/env node
// ふだんの出来事・助手の日々の場面(56-monsuc-daily.jsx の表 MSX_DAY)を、選ぶ前と選んだ後で撮る。先に node tools/build.js
//   node tools/success/monsuc-day-shoot.js --out <フォルダ> [--ids ev.daily.night,ev.daily.dream] [--w 390 --h 844] [--sp Mocchi] [--aid mua] [--dsf 1] [--at 1500] [--q 選ぶ前だけ] [--same 編成に同じ名前を2体] [--res ok|ng 運しだいの答えの成功・失敗を選んで撮る] [--root <前の版のフォルダ> --ids …]
'use strict';
const fs = require('fs'); const { open } = require('./monsuc-perf-run'); const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i < 0 ? d : A[i + 1]; };
const OUT = opt('--out', '/tmp/monsuc-day'), W = Number(opt('--w', 390)), H = Number(opt('--h', 844)); fs.mkdirSync(OUT, { recursive: true });
const press = (p, re) => p.evaluate((re) => { const e = [...document.querySelectorAll('.msx button, button')].filter((x) => x.getBoundingClientRect().width && !x.disabled).find((x) => new RegExp(re).test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (e) e.click(); return !!e; }, re);
const until = async (f, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return true; await new Promise((ok) => setTimeout(ok, 60)); } return false; };
(async () => {
  const t = await open({ root: opt('--root', undefined), dsf: Number(opt('--dsf', 1)), throttle: 1, w: W, h: H, species: opt('--sp', 'Mocchi'), aid: opt('--aid', 'mua') }), { p } = t;
  const all = await p.evaluate(() => (typeof MSX_DAY === 'undefined' ? [] : Object.keys(MSX_DAY))), ids = opt('--ids') ? opt('--ids').split(',') : all, base = await p.evaluate(() => localStorage.getItem(MSX_KEYS.run)); let ng = 0;
  for (const id of ids) for (const c of A.includes('--q') ? ['q'] : ['q', 'a', 'b', 'c']) {
    const has = await p.evaluate(({ id, c }) => c === 'q' || typeof MSX_DAY === 'undefined' || !!(MSX_DAY[id][c] || MSX_DAY[id][`${c}.ok`] || (c === 'a' && (MSX_DAY[id].z || MSX_DAY[id].ok))), { id, c }); if (!has) continue;
    const ok = await p.evaluate(({ id, base, aid0, same, c, res }) => { const { SUC } = msxSuc, R = JSON.parse(base), m = /^scn\.(\w+)\.uq/.exec(id); let s = { ...R.s, acted: false, aid: m ? m[1] : aid0 }; if (!s.team.length || same) s.team = ['Golem', 'Golem', 'Pixie'].map((sp) => ({ kind: 'base', species: sp, name: same && sp === 'Golem' ? 'ゴーレム' : ALL_PLAYER_MONSTERS[sp].name, top: ['pow', 'life'], bond: 50 })); if (res) for (let n = 0; n < 60; n++) { const t = SUC.events.open({ ...s, id: `day-${n}` }, 'start').state; t.ev.pend = { id, slot: 'start', turn: t.turn, ...(/^ev\.team/.test(id) ? { cheer: 0, cheer2: 1 } : {}) }; if (id === 'ev.small.nut') t.fame = 9000; const r = SUC.events.pick(SUC.events.open(t, 'start').state, c === 'q' ? 'a' : c); if (r.out.res === res) { s = { ...s, id: `day-${n}`, fame: 9000 }; break; } } s = SUC.events.open(s, 'start').state; s.ev.pend = { id, slot: 'start', turn: s.turn, ...(/^ev\.team/.test(id) ? { cheer: 0, cheer2: 1 } : {}) }; const o = SUC.events.open(s, 'start'); if (!o.out || !o.out.ev || o.out.ev.id !== id) return false; localStorage.setItem(MSX_KEYS.run, JSON.stringify({ ...R, s: o.state, phase: 'event', out: { ev: o.out.ev, slot: 'start' } })); return true; }, { id, base, aid0: opt('--aid', 'mua'), same: A.includes('--same'), c, res: opt('--res', '') });
    if (!ok) { console.log('出せない話', id); ng++; break; }
    // モンサクの最初の画面を開き直して、続きから入る
    await press(p, '中断'); await until(() => press(p, 'ホームへ戻る')); await until(() => p.evaluate(() => { const e = document.querySelector('[data-home-monhero-success]'); if (e) e.click(); return !!e; })); await until(() => press(p, '^続きから')); await until(() => p.$('[data-msx-day],.msx-evsc'));
    if (c !== 'q') { await p.waitForTimeout(250); await p.evaluate((c) => { const o = [...document.querySelectorAll('.v-opt')]; const e = o.length ? o['abc'.indexOf(c)] : document.querySelector('.v-ft .go'); if (e) e.click(); }, c); }
    await p.waitForTimeout(Number(opt('--at', 1500))); await p.screenshot({ path: `${OUT}/${id}-${c}.jpg`, type: 'jpeg', quality: 86, scale: Number(opt('--dsf', 1)) > 1 ? 'device' : 'css' });
    console.log(id, c, await p.evaluate(() => { const e = document.querySelector('[data-msx-day]'); return e ? e.dataset.msxDayAt : '庭のまま'; }));
  }
  console.log('エラー', t.errors, '出せなかった', ng); await t.close(); process.exit(t.errors.length || ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

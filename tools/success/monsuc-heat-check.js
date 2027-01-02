#!/usr/bin/env node
// モンサク: 育成ホームとトレーニングを置いておく間、動く体の外側で影を毎コマぼかし直していないか(社長「モンサクもそうだったけど」・2027-01-02)。先に node tools/build.js
//   羽やしっぽが別々に動く種族(MONSTER_IDLE_RIGS の parts がある子)は、ふちと影を部位ごとに分けて下に敷く(24-battle-fx.jsx の shade)。代表のライガーとピクシーも見る
//   測った数字: docs/progress/beat-quest-heat-0102/README.md・docs/progress/monsuc-heat-0103/README.md
'use strict';
const { open } = require('./monsuc-perf-run.js'), { blurred } = require('../mode/lib/heat-look.js');
(async () => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
  { // 部位の上の絵(.msxfx-tone)の色の調整は、下の絵(.msxfx-tint)の影を除いた分と同じか(ずれると、部位の分かれる種族だけ色が変わる)
    const css = require('fs').readFileSync(require('path').resolve(__dirname, '../../monster-hero/src/parts/56-monsuc-polish.jsx'), 'utf8'), rows = (k) => [...css.matchAll(new RegExp(`^([^\\n{]*)\\.msxfx-${k}\\{filter:([^}]*)!important\\}`, 'gm'))].map((m) => [m[1].trim(), m[2].replace(/drop-shadow\([^)]*\)/g, '').trim() || 'none']), a = rows('tint'), b = rows('tone');
    must(a.length >= 3 && JSON.stringify(a) === JSON.stringify(b), `部位の上の絵の色は、下の絵と同じ決まり(${a.length}つ)`);
  }
  // しぐさ(6〜9秒ごと・1.2秒)の時計だけを縮める
  const fast = () => { const I = window.setInterval, T = window.setTimeout; window.setInterval = (f, d, ...a) => I(f, d >= 6200 && d <= 8700 ? 900 : d, ...a); window.setTimeout = (f, d, ...a) => T(f, d === 1200 ? 400 : d, ...a); };
  for (const species of ['Mocchi', 'Tiger', 'Pixie']) {
  const t = await open({ throttle: 1, dsf: 1, species, init: fast }), { p } = t;
  const press = async (re) => { await p.waitForFunction((r) => [...document.querySelectorAll('.msx button')].some((x) => new RegExp(r).test((x.innerText || '').trim()) && !x.disabled), re, { timeout: 15000 }); await p.evaluate((r) => { [...document.querySelectorAll('.msx button')].filter((x) => new RegExp(r).test((x.innerText || '').trim()) && !x.disabled).pop().click(); }, re); };
  try {
    for (const [what, re] of [['育成ホーム', '続きから'], ['トレーニングを選ぶ画面', '^トレーニング']]) {
      await press(re); await p.waitForFunction(() => document.querySelector('.msx .msxfx-tint img') && [...document.querySelectorAll('.msx .mon-idle')].some((e) => e.getAnimations().length), null, { timeout: 15000 }); await p.waitForTimeout(700);
      const l = await p.evaluate(blurred, '.msx'); must(!l.length, `${species} ${what}: 動く体に、影を毎コマかけ直す形が無い${l.length ? `\n   ${l.join('\n   ')}` : ''}`);
      must(await p.evaluate(() => /drop-shadow/.test(getComputedStyle(document.querySelector('.msx .msxfx-tint')).filter)), `${species} ${what}: 体の影は付いている`);
    }
    // しぐさの始まりと終わりで、体の絵を作り直さない(作り直すと、体が丸ごと消えるコマが出る。2027-01-03)
    const g = await p.evaluate(async () => { const live = [...document.querySelectorAll('.msx .msxfx-live')].find((e) => e.getClientRects().length), q = () => [...live.querySelectorAll('.msxfx-act img')], first = q(), seen = { on: 0, off: 0, moved: 0, lost: 0 }, t0 = performance.now(); let was = '';
      while (performance.now() - t0 < 9000 && seen.on + seen.off < 6) { await new Promise((ok) => requestAnimationFrame(ok)); const e = live.querySelector('.msxfx-act'), c = (/msxfx-a-\S+/.exec(e.className) || [''])[0]; if (c !== was) { was = c; seen[c ? 'on' : 'off']++; if (c && e.getAnimations().length) seen.moved++; } if (first.some((x) => !x.isConnected)) seen.lost++; } return { n: first.length, ...seen }; });
    must(g.n > 0 && g.on > 1 && g.off > 1 && g.moved === g.on && !g.lost, `${species} しぐさの始まりと終わりで、体の絵を作り直さない ${JSON.stringify(g)}`);
    // トレーニングの結果では、はねる(しぐさ)と とぶ(反応)が同じ名前の動き。途中で替わっても、動きが始めから始まる
    if (species === 'Mocchi') {
      const r = await p.evaluate(async () => {
        const box = document.createElement('div'); box.className = 'v-scene msx-trres'; box.style.cssText = 'position:fixed;left:0;top:0;width:200px;height:200px'; document.querySelector('.msx').append(box); const css = document.createElement('style'); css.textContent = MSX_TFX_CSS; box.append(css); const host = document.createElement('div'); box.append(host); const root = ReactDOM.createRoot(host), draw = (react) => root.render(React.createElement(MsxLiveMon, { species: 'Mocchi', mood: 'hype', season: '春', time: '昼', voice: false, react }));
        const until = async (f) => { for (const end = performance.now() + 15000; performance.now() < end;) { const v = f(); if (v) return v; await new Promise((ok) => requestAnimationFrame(ok)); } return null; }, on = (c) => until(() => { const e = box.querySelector(`.msxfx-a-${c}`), a = e && e.getAnimations()[0]; return a ? { a, n: a.animationName, t: a.startTime } : null; });
        draw(null); const hop = await on('hop2'); await until(() => hop && (hop.a.currentTime > 100 || hop.a.playState === 'finished')); draw({ kind: 'peak', id: 1 }); const jump = await on('jump'); const out = { 前: hop && hop.n, 後: jump && jump.n, 始め直した: !!hop && !!jump && jump.a !== hop.a }; root.unmount(); box.remove(); return out;
      });
      must(!!r.前 && r.前 === r.後 && r.始め直した, `しぐさの途中で、同じ名前の動きを使う別のしぐさへ替わると、始めから動く ${JSON.stringify(r)}`);
    }
    must(!t.errors.length, `画面のエラーが無い ${t.errors.join(' / ').slice(0, 200)}`);
  } catch (e) { must(false, `${species} ${String(e).slice(0, 300)}`); } await t.close(); }
  console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log(`NG: ${String(e).slice(0, 300)}`); process.exit(1); });

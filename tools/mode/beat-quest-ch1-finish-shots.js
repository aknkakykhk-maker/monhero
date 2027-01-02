#!/usr/bin/env node
// 第1章の通しで見つけた所の確かめ(同じ名前の技・結果の案内・「育てる」の知らせ・地図の右の札・「作る」の2回押し)を、本物の画面で押して撮る。
//   node tools/mode/beat-quest-ch1-finish-shots.js --out <フォルダ> [--size 568x320] [--only craft,map,result,battle]
// 保存データは撮るブラウザの中だけ。通信は全部止める。公開の印は、撮る時に配る JS の中だけ入にする(ファイルは書き換えない)
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'tools', 'out', 'beat-quest-ch1-finish'))), [W, H] = argOf('--size', '390x844').split('x').map(Number), ONLY = argOf('--only', 'craft,map,result,battle').split(','); fs.mkdirSync(OUT, { recursive: true });
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const MORE = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), all = [1, 2, 3, 4, 5, 6, 7, 8]; if (localStorage.getItem('fin-seeded')) return; put('fin-seeded', 1);
  put('mh_beat_quest_open_story_v2', { v: 1, started: all, cleared: all }); put('mh_beat_quest_open_farm_v1', { v: 1, shard: 900, owed: [], mats: { stone: 60, skin: 30, grass: 60, note: 30, straw: 60, vane: 30, rock: 30 } });
  const t = JSON.parse(localStorage.getItem('mh_beat_quest_open_tutorial_v2')); t.seen = t.seen.filter((x) => x !== 'drops'); put('mh_beat_quest_open_tutorial_v2', t);
  const A = 'mh_beat_quest_open_weapons_v3', d = JSON.parse(localStorage.getItem(A)), it = (uid, form, rarity, o = {}) => ({ uid, form, rarity, tier: 1, plus: 0, dup: 0, ...o });
  d.items.push(it('u1', 'hammer', 'L', { uniq: 'u_hammer' }), it('f1', 'bell', 'R', { plus: 3 }), it('f2', 'bell', 'U')); put(A, d);
  put('mh_beat_quest_open_wield_v3', { Mocchi: ['u1', 'a1', 'a2', 'a6'], Tiger: ['f1', 'f2', null, null] });
  put('mh_beat_quest_open_train_intro_v1', true);
};
(async () => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'} [${W}x${H}] ${text}`); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); if (path.extname(f) !== '.js') { fs.createReadStream(f).pipe(res); return; }
    let s = fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'); for (const k of ['GC', 'AI', 'UQ']) s = s.replace(`const BEAT_QUEST_${k}_ON = false;`, `const BEAT_QUEST_${k}_ON = true;`); res.end(s);
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(MORE); await page.addInitScript(eventStorySeed());
    const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 8000) => page.waitForSelector(s, { timeout: ms }), val = (k) => ev((x) => JSON.parse(localStorage.getItem(x)), k);
    const click = (sel) => ev((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); if (x.disabled) throw new Error('押せない: ' + s); x.click(); }, sel);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(250); } };
    const shot = async (name) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${name}-${W}x${H}.jpg`), type: 'jpeg', quality: 86 }); };
    // 2つの物が重なっているか(a の中身が b にかぶる)
    const hits = (a, b) => ev(([x, y]) => { const A = document.querySelector(x); if (!A) return ['無い ' + x]; const p = A.getBoundingClientRect(); return [...document.querySelectorAll(y)].filter((e) => { const q = e.getBoundingClientRect(); return q.width && p.left < q.right - 1 && p.right > q.left + 1 && p.top < q.bottom - 1 && p.bottom > q.top + 1; }).map((e) => (e.innerText || e.className || '').replace(/\s+/g, ' ').slice(0, 14)); }, [a, b]);
    const oneLine = (sel) => ev((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length && (e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().height > parseFloat(getComputedStyle(e).fontSize) * 2)).map((e) => e.textContent.slice(0, 14)), sel);
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-quest]'); await wait('[data-beat-quest]'); await closeAll();
    if (ONLY.includes('craft')) {
      await click('[data-beat-quest-gear-open]'); await wait('[data-beat-quest-farm-open]'); await click('[data-beat-quest-farm-open]'); await wait('[data-beat-quest-grow-tab=craft]'); await click('[data-beat-quest-grow-tab=craft]'); await wait('[data-beat-quest-craft-make]:not([disabled])');
      const A = 'mh_beat_quest_open_weapons_v3', F = 'mh_beat_quest_open_farm_v1', n0 = (await val(A)).items.length, s0 = (await val(F)).shard, tap = () => ev(() => { const b = document.querySelector('[data-beat-quest-craft-make]'); if (b.disabled) return false; b.click(); return true; });
      await tap(); await tap(); await wait('[data-beat-quest-craft-made]'); const again = await tap(); await page.waitForTimeout(250); const late = await tap(); await shot('craft'); const n1 = (await val(A)).items.length, s1 = (await val(F)).shard;
      must(!again && !late && n1 === n0 + 1, `続けて4回押しても、できるのは1本(${n0} → ${n1}・かけら ${s0} → ${s1})`); await page.waitForTimeout(900); const ok = await tap(); await page.waitForTimeout(500); const n2 = (await val(A)).items.length, s2 = (await val(F)).shard;
      must(ok && n2 === n0 + 2 && s1 - s2 === s0 - s1, `少し待てば2本目を作れる・払いは同じ(${s1} → ${s2})`); await page.waitForTimeout(1300);
      const other = await ev(() => { document.querySelector('[data-beat-quest-craft-make]').click(); return true; }); await page.waitForTimeout(400); await ev(() => [...document.querySelectorAll('[data-beat-quest-craft-form]')].find((x) => x.getAttribute('aria-pressed') !== 'true').click()); await page.waitForTimeout(100); must(other && !(await ev(() => document.querySelector('[data-beat-quest-craft-make]').disabled)), 'ほかの武器を選べば、すぐ作れる');
      await ev(() => document.querySelector('.mhqg-hd button').click()); await wait('[data-beat-quest-farm-open]'); await ev(() => document.querySelector('.mhqg-hd button').click()); await page.waitForTimeout(500);
    }
    if (ONLY.includes('map')) {
      await wait('[data-beat-quest-story-open]'); await click('[data-beat-quest-story-open]'); await wait('[data-beat-quest-map-card] .txt'); await page.waitForTimeout(700); await ev(() => { const b = document.querySelector('[data-beat-quest-train-intro-next]'); if (b) b.click(); }); await shot('map');
      must(!/・\s*$/m.test(await ev(() => document.querySelector('[data-beat-quest-map-card] .txt').innerText)), '地図の札: 行の終わりに「・」が残らない');
    }
    // 勝った結果を、保存の窓口から直に作る(戦いは飛ばす)
    const win = (no, drop) => ev(async ([n, d]) => { await BEAT_QUEST_STORE.update((s) => { const b = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss: beatQuestStoryBossOf(n), tier: 2, seed: 90 + n, equip: beatQuestEquipOf(s, true), progression: true }); b.run = { ...b.run, step: b.run.foes.length - 1, story: n, ch: 1, exp: 40, firstClear: true, ended: true, drop: d, dropTaken: null, got: ['plain_sword'] }; b.foe = { ...b.foe, kind: 'boss', hp: 0 }; b.over = 'win'; b.killed = true; b.log = []; return { battle: b, last: { dealt: 1160, exp: 88, won: true } }; }); }, [no, drop]);
    if (ONLY.includes('result')) {
      await ev(() => { const x = document.querySelector('[data-beat-quest-map] header button, [data-beat-quest-map] button[aria-label*="クエスト"]') || [...document.querySelectorAll('[data-beat-quest-map] button')][0]; if (x) x.click(); }); await page.waitForTimeout(500);
      await win(2, ['plain_charm', 'metronome', 'plain_sword']); await wait('[data-beat-quest-run-result]'); await page.waitForTimeout(1800); await shot('result');
      const c = await ev(() => { const x = document.querySelector('[data-beat-quest-coach]'); return x ? x.dataset.beatQuestCoach : ''; }); must(c === 'drops', `案内が出ている(${c})`);
      const h = await hits('.mhbq-coach-bubble', '[data-beat-quest-loot], .bqlo-ft > *'); must(!h.length, `みゅあの吹き出しが、札にもボタンにもかぶらない ${h.join(' | ')}`);
      const cut = await ev(() => { return [...document.querySelectorAll('[data-beat-quest-loot]')].flatMap((f) => { const box = f.getBoundingClientRect(); return [...f.querySelectorAll('.nm,.say>span')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().bottom > Math.min(box.bottom, innerHeight) + 0.5).map((x) => x.textContent.slice(0, 12)); }); }); must(!cut.length, `選ぶ札の名前と効果が、送らなくても見える ${cut.join(' | ')}`);
      for (let i = 0; i < 20 && !(await ev(() => !!document.querySelector('.mhbq-result .show'))); i++) { await ev((s) => { document.querySelector('[data-beat-quest-coach-next]')?.click(); document.querySelector(s)?.click(); }, '[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled'); await page.waitForTimeout(250); }
      const l = await oneLine('.mhbq-result .show small'); must(!l.length, `数字の3つの見出しが1行 ${l.join(' | ')}`); must((await ev(() => new Set([...document.querySelectorAll('.mhbq-result .show b')].map((e) => Math.round(e.getBoundingClientRect().top))).size)) === 1, '数字の3つの高さがそろう');
      for (const [n, name] of [[3, '強化'], [5, '作る'], [7, '限界突破'], [9, '刻印'], [10, '伝説を作る'], [4, ''], [6, ''], [8, '']]) { await win(n, []); await page.waitForTimeout(250); const t = await ev(() => (document.querySelector('[data-bq-ch1-unlock]') || {}).innerText || ''); must(name ? t.includes(`「${name}」が解放`) && t.includes('育てる') : !t, `第${n}話の知らせ: ${name || 'なし'} ← ${t.replace(/\s+/g, ' ').slice(0, 60)}`); must(!/鍛冶場|限界突破|進化/.test(t), `第${n}話: 前の言葉が出ない`); if (n === 5 || n === 9) await shot(`unlock${n}`); }
      await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(500);
    }
    if (ONLY.includes('battle')) {
      await page.addStyleTag({ content: '[data-beat-quest-coach]{display:none!important}' }); await ev(() => { beatQuestStoryBegin(8, 2, true); }); await wait('[data-beat-quest-battle]', 20000);
      const until = async (want) => { for (let i = 0; i < 110; i++) { if (await page.$('[data-bq-scene-wait]')) { await page.waitForTimeout(300); continue; } const on = await ev((w) => { const b = BEAT_QUEST_STORE.get().battle, n = beatQuestTurnNow(b); return !!n && (w === 'foe' ? n.who === 'foe' : n.who === 'ally' && b.members[n.i].sp === w); }, want); if (on && await ev((w) => !!document.querySelector(w === 'foe' ? '[data-beat-quest-guard-acts]' : '[data-beat-quest-techs]'), want)) return true; await ev(() => { const x = document.querySelector('[data-beat-quest-rest]') || document.querySelector('[data-beat-quest-rest-pick]') || document.querySelector('[data-beat-quest-idle]') || document.querySelector('[data-beat-quest-idle-pick]'); if (x && !x.disabled) x.click(); }); await page.waitForTimeout(400); } return false; };
      must(await until('Mocchi'), 'モッチーの番'); await page.waitForTimeout(900); await shot('twin');
      const names = await ev(() => [...document.querySelectorAll('[data-beat-quest-techs] .bqv-tech:not(.rest)')].map((x) => [x.querySelector('b em').textContent, (x.querySelector('[data-beat-quest-tech-arm]') || {}).textContent || ''])); const dup = names.filter(([n]) => names.filter((x) => x[0] === n).length > 1);
      must(dup.length >= 2 && names.every((x) => !!x[1] === dup.includes(x)), `同じ名前の技だけに武器の名前: ${JSON.stringify(names)}`); const over = await hits('[data-beat-quest-uniq-count]', '.bqv-tech:has([data-beat-quest-uniq-count]) b em'); must(!over.length, `「ドン」の札が技の名前にかぶらない ${over.join()}`);
      const cut = await ev(() => { const p = document.querySelector('[data-beat-quest-techs]'), c = p.closest('.bqv-panel').getBoundingClientRect(); return [...p.querySelectorAll('.bqv-tech')].filter((x) => x.getBoundingClientRect().bottom > c.bottom + 1).length + [...p.querySelectorAll('b em,small.arm')].filter((x) => x.getClientRects().length && x.scrollWidth > x.clientWidth + 1).length; }); must(!cut, `札が欄に収まり、名前が切れない(${cut})`);
      must(await until('foe'), '敵の番'); await page.waitForTimeout(900); await shot('guard'); const g = await ev(() => [...document.querySelectorAll('[data-beat-quest-guard-tech]')].map((x) => [x.querySelector('b em').textContent, (x.querySelector('[data-beat-quest-tech-arm]') || {}).textContent || ''])); console.log('  防ぐ番の札', JSON.stringify(g)); const gc = await ev(() => [...document.querySelectorAll('[data-beat-quest-guard-tech] :is(b em,small)')].filter((x) => x.getClientRects().length && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent)); must(!gc.length, `防ぐ番の札の字が切れない ${gc.join(' | ')}`);
    }
  } catch (e) { bad++; await (async () => { for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: path.join(OUT, `ng-${W}x${H}.jpg`), type: 'jpeg', quality: 60 }); })().catch(() => {}); console.log('  NG ' + String((e && e.message) || e).slice(0, 400)); } finally { await browser.close(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();

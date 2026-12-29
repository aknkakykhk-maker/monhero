#!/usr/bin/env node
// ビートクエストの装備まわりの画面(付け替え・枠を選ぶ・持ち物・詳細)を、見る印の端末で開いて止め絵に撮る(r1211-038)。
//   node tools/mode/beat-quest-gear-shots.js --out <フォルダ> [--sizes 390x844,320x568] [--empty]
// --empty … 装備を1つも持っていない時の画面も撮る
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)。画面の中の崩れ(はみ出す字・小さい字)も数える
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'docs', 'progress', 'beat-quest-gear-ui-2026-12-12', 'real')));
const SIZES = String(argOf('--sizes', '390x844,320x568')).split(',').map((s) => s.split('x').map(Number));
const EMPTY = args.includes('--empty');
const PORT = 8200 + Math.floor(Math.random() * 500);
fs.mkdirSync(OUT, { recursive: true });
const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 遊び方の案内(mh_beat_quest_open_tutorial_v2)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly'] }));
};
// 見本の持ち物: 11品ぜんぶ + かぶり。付け方には、楽器の枠を足す前の形(武器の枠に二刀の鈴)も混ぜて、読み直しで楽器へ寄るのを確かめる
const SEED = () => {
  const ids = ['plain_sword', 'plain_charm', 'twin_bell', 'combo_gauntlet', 'hold_staff', 'flick_wing', 'heavy_shield', 'gamble_ring', 'heal_flower', 'mu_horn', 'cursed_mask', 'plain_sword', 'plain_charm', 'plain_sword', 'flick_wing', 'gamble_ring', 'plain_charm', 'heavy_shield', 'drum_stick', 'stone_pendant', 'metronome'];
  // 刻印つきの見本(項目の無い物は、刻印を足す前に拾った装備として読まれる)
  const INSC = { 2: [{ id: 'hold', v: 18 }], 3: [{ id: 'atk', v: 12 }, { id: 'flick', v: 20 }], 6: [{ id: 'guard', v: 9 }, { id: 'hp', v: 21 }], 7: [{ id: 'atk', v: 16 }, { id: 'outer', v: 22 }], 9: [{ id: 'atk', v: 22 }, { id: 'hold', v: 30 }, { id: 'hp', v: 25 }], 10: [{ id: 'flick', v: 31 }, { id: 'guard', v: 13 }, { id: 'outer', v: 24 }], 12: [{ id: 'hp', v: 14 }], 17: [{ id: 'guard', v: 12 }, { id: 'atk', v: 15 }] };
  localStorage.setItem('mh_beat_quest_gear_v1', JSON.stringify({ items: ids.map((base, i) => ({ uid: `gs${i + 1}`, base, ...(i === 9 || i === 10 ? { lock: true } : {}), ...(i === 17 ? { plus: 5 } : i === 0 ? { plus: 3 } : i === 6 ? { plus: 10 } : {}), ...(INSC[i] ? { insc: INSC[i] } : {}) })) }));
  localStorage.setItem('mh_beat_quest_loadout_v1', JSON.stringify({ Mocchi: { weapon: 'gs3', charm: 'gs2', deco: 'gs8' }, Tiger: { weapon: 'gs4', charm: 'gs7' }, Pixie: { weapon: 'gs19', charm: 'gs9', deco: 'gs10', inst: 'gs21' } }));
  localStorage.setItem('mh_beat_quest_gear_book_v1', JSON.stringify({ got: { plain_sword: 5, plain_charm: 3, drum_stick: 1, future_base_ch2: 2, 'bad id': 9, twin_bell: 'x' } }));
  localStorage.setItem('mh_beat_quest_mats_v1', JSON.stringify({ shard: 128, stone: 5 }));
  localStorage.setItem('mh_beat_quest_open_ui_v2', JSON.stringify({ sort: 'new', seen: ids.slice(0, 14).map((_, i) => `gs${i + 1}`) }));
};
const MEASURE = () => {
  const out = [];
  const root = document.querySelector('[role="dialog"]') || document.querySelector('[data-beat-quest-gear]');
  if (!root) return ['装備の画面が無い'];
  root.querySelectorAll('*').forEach((el) => {
    if (el.closest('svg')) return;
    const own = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()); if (!own) return;
    const cs = getComputedStyle(el), fs2 = parseFloat(cs.fontSize), t = el.textContent.trim().slice(0, 14);
    if (fs2 < 10) out.push(`小さい字 ${fs2}px: ${t}`);
    if (el.scrollWidth > el.clientWidth + 1 && cs.display !== 'inline' && !el.closest('.mhg-chip,.mhg-seg')) out.push(`はみ出し: ${t}`);
    const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1 || (r.bottom > innerHeight + 1 && !el.closest('.mhqg-list,.mhqg-grid')))) out.push(`画面の外: ${t}`);
  });
  root.querySelectorAll('button').forEach((b) => { const r = b.getBoundingClientRect(); const pad = b.classList.contains('mhg-chip') ? 12 : 0; if (r.width && (r.height + pad < 44 || r.width < 44)) out.push(`押す所が小さい ${Math.round(r.width)}×${Math.round(r.height)}: ${(b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 10)}`); });
  return [...new Set(out)];
};
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    // 体験版の印(BEAT_QUEST_TRIAL_NO_GEAR)が真の main でも装備の画面を撮れるよう、配る JS の中だけ偽にする(ファイルは書き換えない)
    if (path.extname(f) === '.js') { const src = fs.readFileSync(f, 'utf8'); res.writeHead(200, { 'Content-Type': t }); res.end(src.includes('const BEAT_QUEST_TRIAL_NO_GEAR = true;') ? src.replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;') : src); return; }
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = []; let bad = 0;
  for (const [W, H] of SIZES) for (const empty of EMPTY ? [false, true] : [false]) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT); if (!empty) await page.addInitScript(SEED);
    const closeOverlays = async () => {
      for (let i = 0; i < 24; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
          if (b) { b.click(); return true; }
          return false;
        });
        if (!closed) break; await page.waitForTimeout(400);
      }
    };
    const shot = async (name) => {
      await page.waitForTimeout(500);
      const file = `${name}${empty ? '-empty' : ''}-${tag}.png`; await page.screenshot({ path: path.join(OUT, file) });
      const ng = await page.evaluate(MEASURE); bad += ng.length;
      console.log(`  ${file}${ng.length ? '  NG ' + ng.slice(0, 6).join(' / ') : '  OK'}`);
    };
    const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); x.click(); }, sel);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeOverlays();
    await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await closeOverlays();
    await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]', { timeout: 15000 }); await closeOverlays();
    await click('[data-beat-quest-gear-open]'); await page.waitForSelector(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])', { timeout: 15000 });
    await shot('01-loadout');
    if (empty) { await click('[data-beat-quest-gear-slot="weapon"]'); await shot('02-pick'); await click('[data-beat-quest-gear-slot="weapon"]'); await click('[data-beat-quest-gear-inv-open]'); await shot('04-inventory'); await page.close(); continue; }
    const lo = await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().loadout.Mocchi));
    console.log(`  読み直した付け方(モッチー): ${lo}`);
    await click('[data-beat-quest-gear-slot="charm"]'); await page.waitForSelector('[data-beat-quest-gear-pick="charm"]'); await shot('02-pick');
    await click('[data-beat-quest-gear-pick] [data-beat-quest-gear-item="heavy_shield"]'); await shot('03-pick-after');
    await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]'); await shot('04-inventory');
    await click('[data-beat-quest-gear-item="mu_horn"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot('05-detail');
    await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())).click());
    await page.waitForTimeout(300);
    await click('[data-beat-quest-gear-item="plain_sword"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot('06-detail-plain');
    await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())).click());
    await page.waitForTimeout(300);
    // セットの物の詳細(組の行: モッチーは 0/3 → 1/3)
    await click('[data-beat-quest-gear-item="stone_pendant"]'); await page.waitForSelector('[data-beat-quest-gear-set-row]'); await shot('06b-detail-set');
    await page.evaluate(() => [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())).click());
    await page.waitForTimeout(300);
    // 絞り込み(エピック・伝説 + 付けていない物)→ 絞った後 → 図鑑
    await click('[data-beat-quest-gear-filter-open]'); await page.waitForSelector('[data-beat-quest-gear-filter]');
    await click('[data-beat-quest-gear-filter-rar="R"]'); await click('[data-beat-quest-gear-filter-rar="L"]'); await click('[data-beat-quest-gear-filter-insc="atk"]'); await shot('07-filter');
    const want = await page.evaluate(() => document.querySelector('[data-beat-quest-gear-filter-go]').innerText.trim());
    await click('[data-beat-quest-gear-filter-go]'); await page.waitForSelector('[data-beat-quest-gear-filter-active]'); await shot('08-filtered');
    const shown = await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear="inv"] [data-beat-quest-gear-item]').length);
    console.log(`  絞り込み: ボタン「${want}」・出た札 ${shown}`); if (want !== `${shown}個を見る`) { bad += 1; console.log('  NG ボタンの数と出た札の数が合わない'); }
    await click('[data-beat-quest-gear-codex-open]'); await page.waitForSelector('[data-beat-quest-gear="codex"]'); await shot('09-codex');
    await click('[data-beat-quest-gear-codex-item="iron_sword"]'); await shot('10-codex-unknown');
    await click('[data-beat-quest-gear-codex-item="mu_horn"]'); await shot('11-codex-known');
    // 鍛冶場(強化): 必ず成功の段 → 鍛えた後 → 賭けの段 → 伸びる数字の無い物 → 上限
    const back = () => click('[data-beat-quest-gear] header.mh-screen-head > button');
    const closeDlg = () => page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
    const forgeOf = async (uidIndex) => { // その uid の札を押して鍛冶場へ
      await click(`[data-beat-quest-gear="inv"] [data-beat-quest-gear-uid="gs${uidIndex}"]`);
      await page.waitForSelector('[data-beat-quest-gear-detail]'); await click('[data-beat-quest-gear-forge-open]'); await page.waitForSelector('[data-beat-quest-gear="forge"]');
    };
    const tap = (sel) => page.evaluate((q) => { const x = document.querySelector(q); for (const t of ['pointerdown', 'pointerup']) x.dispatchEvent(new PointerEvent(t, { bubbles: true })); }, sel);
    const stOf = () => page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { shard: s.mats.shard, n: s.gear.items.length, plus: Object.fromEntries(s.gear.items.filter((it) => it.plus).map((it) => [it.uid, it.plus])) }; });
    await back(); await page.waitForSelector('[data-beat-quest-gear="inv"]');
    await click('[data-beat-quest-gear-filter-open]'); await page.waitForSelector('[data-beat-quest-gear-filter]'); await click('[data-beat-quest-gear-filter-clear]'); await click('[data-beat-quest-gear-filter-go]'); await page.waitForTimeout(300);
    await forgeOf(13); await shot('12-forge');
    const b0 = await stOf(); await tap('[data-beat-quest-gear-enhance]'); await page.waitForSelector('[data-beat-quest-gear-result="ok"]'); await shot('13-forge-after');
    const b1 = await stOf(); console.log(`  強化: かけら ${b0.shard} → ${b1.shard}・+${b1.plus.gs13 || 0}`); if (b1.shard !== b0.shard - 2 || b1.plus.gs13 !== 1) { bad += 1; console.log('  NG 強化の後の数が合わない'); }
    await back(); await forgeOf(18); await shot('14-forge-gamble');
    await back(); await forgeOf(10); await shot('15-forge-none');
    await back(); await forgeOf(7); await shot('16-forge-max');
    // 進化(+10 → ★2): 進化のタブ → 進化する
    await click('[data-beat-quest-gear-forge-tab="star"]'); await shot('19-evolve');
    await click('[data-beat-quest-gear-evolve]'); await page.waitForSelector('[data-beat-quest-gear-result="evolve"]'); await shot('20-evolve-after');
    const ev = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), it = s.gear.items.find((x) => x.uid === 'gs7'); return { star: it.star, plus: it.plus || 0, stone: s.mats.stone, shard: s.mats.shard }; });
    console.log(`  進化: ★${ev.star}・+${ev.plus}・石 ${ev.stone}・かけら ${ev.shard}`); if (ev.star !== 2 || ev.plus !== 0 || ev.stone !== 3 || ev.shard !== 86) { bad += 1; console.log('  NG 進化の後の数が合わない'); }
    await back(); await forgeOf(13); await click('[data-beat-quest-gear-forge-tab="star"]'); await shot('21-evolve-notyet');
    // 限界突破: 同じ土台を1つ重ねる
    await back(); await forgeOf(1); await click('[data-beat-quest-gear-forge-tab="limit"]'); await shot('22-limit');
    const l0 = await stOf(); await click('[data-beat-quest-gear-limit]'); await page.waitForSelector('[data-beat-quest-gear-result="limit"]'); await shot('23-limit-after');
    const l1 = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { n: s.gear.items.length, lb: !!s.gear.items.find((x) => x.uid === 'gs1').lb }; });
    console.log(`  限界突破: 持ち物 ${l0.n} → ${l1.n}・済み ${l1.lb}`); if (l1.n !== l0.n - 1 || !l1.lb) { bad += 1; console.log('  NG 限界突破の後の数が合わない'); }
    // 継承: 受ける装備(gs8 賭けの指輪)へ、渡す装備(gs4 連打の手甲)の刻印を1つ移す
    await back(); await forgeOf(8); await click('[data-beat-quest-gear-forge-tab="inherit"]'); await shot('27-inherit');
    await click('[data-beat-quest-gear="forge"] [data-beat-quest-gear-uid="gs13"]'); await click('[data-beat-quest-gear-inherit-insc="hp"]'); await shot('28-inherit-picked');
    const i0 = await stOf(); await click('[data-beat-quest-gear-inherit]'); await page.waitForFunction((n) => BEAT_QUEST_STORE.get().gear.items.length === n - 1, i0.n); await shot('29-inherit-after');
    const i1 = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { n: s.gear.items.length, shard: s.mats.shard, insc: JSON.stringify(s.gear.items.find((x) => x.uid === 'gs8').insc), gone: !s.gear.items.some((x) => x.uid === 'gs13') }; });
    console.log(`  継承: 持ち物 ${i0.n} → ${i1.n}・かけら ${i0.shard} → ${i1.shard}・受けた刻印 ${i1.insc}`); if (!i1.gone || i1.shard !== i0.shard - 6 || !/"hp","v":14/.test(i1.insc)) { bad += 1; console.log('  NG 継承の後の数が合わない'); }
    // 作り直し: 刻印を1つ選ぶ → 2回押し
    await click('[data-beat-quest-gear-forge-tab="reroll"]'); await click('[data-beat-quest-gear-reroll-insc="outer"]'); await shot('30-reroll');
    const r0 = await stOf(); await click('[data-beat-quest-gear-reroll]'); await click('[data-beat-quest-gear-reroll]'); await page.waitForSelector('[data-beat-quest-gear-result="reroll"]'); await shot('31-reroll-after');
    const r1 = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { shard: s.mats.shard, ids: s.gear.items.find((x) => x.uid === 'gs8').insc.map((x) => x.id).join() }; });
    console.log(`  作り直し: かけら ${r0.shard} → ${r1.shard}・刻印 ${r1.ids}`); if (r1.shard !== r0.shard - 24 || /outer/.test(r1.ids) || r1.ids.split(',').length !== 3) { bad += 1; console.log('  NG 作り直しの後の数が合わない'); }
    await back(); await page.waitForSelector('[data-beat-quest-gear="inv"]');
    // 合成: おまかせで3つ入れる → 合成する
    await click('[data-beat-quest-gear-fuse-open]'); await page.waitForSelector('[data-beat-quest-gear="fuse"]'); await shot('24-fuse-empty');
    await click('[data-beat-quest-gear-fuse-auto]'); await shot('25-fuse');
    const f0 = await stOf(); await click('[data-beat-quest-gear-fuse-go]'); await page.waitForFunction((n) => BEAT_QUEST_STORE.get().gear.items.length === n - 2, f0.n); await shot('26-fuse-after');
    const made = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), it = s.gear.items[s.gear.items.length - 1]; return `${it.base}(${it.rarity})`; });
    console.log(`  合成: 持ち物 ${f0.n} → ${f0.n - 2}・できた物 ${made}`); if (!/\(U\)$/.test(made)) { bad += 1; console.log('  NG 合成でできた物のレア度が違う'); }
    await back(); await page.waitForSelector('[data-beat-quest-gear="inv"]');
    // まとめて分解: レア以下 → 分解する(付けている物・鍵のある物は残る)
    await click('[data-beat-quest-gear-salv-open]'); await page.waitForSelector('[data-beat-quest-gear-salv-ft]'); await click('[data-beat-quest-gear-salv-u]'); await shot('17-salvage');
    const c0 = await stOf(); const label = await page.evaluate(() => document.querySelector('[data-beat-quest-gear-salv-ft] .gain').innerText.replace(/\s+/g, ' ').trim());
    await click('[data-beat-quest-gear-salv-go]'); await page.waitForSelector('[data-beat-quest-gear-salv-open]'); await shot('18-salvage-after');
    const c1 = await stOf(); console.log(`  分解: ${label} / 持ち物 ${c0.n} → ${c1.n}・かけら ${c0.shard} → ${c1.shard}`);
    if (label !== `${c0.n - c1.n}個 ▶ +${c1.shard - c0.shard}` || c1.n >= c0.n) { bad += 1; console.log('  NG 分解の数が合わない'); }
    // 覚醒: モッチーを Lv 上限・素材あり、タイガーをいちばん上の段にして撮る(撮るブラウザの中だけ)
    await back(); await page.waitForSelector(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])');
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => {
      let need = 0; for (let lv = 1; lv < BEAT_QUEST_AWAKE.need[0]; lv++) need += beatQuestExpToNext(lv);
      const exp = { Mocchi: need + 5000, Tiger: 9e6 };
      const members = s.party.members.map((m) => ({ ...m, exp: exp[m.sp] != null ? exp[m.sp] : m.exp }));
      return { party: beatQuestNormalizeParty({ ...s.party, members, bank: { ...s.party.bank, ...exp }, awake: { Tiger: BEAT_QUEST_AWAKE_MAX } }), mats: beatQuestNormalizeMats({ ...s.mats, soul: 4, keeper: 1 }) };
    }));
    await shot('32-loadout-awake-entry');
    await click('[data-beat-quest-awake-open]'); await page.waitForSelector('[data-beat-quest-gear="awake"]'); await shot('33-awake');
    const a0 = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { soul: s.mats.soul, keeper: s.mats.keeper, shard: s.mats.shard, lv: beatQuestMemberStats(s.party.members[0]).lv }; });
    await click('[data-beat-quest-awake-go]'); await shot('34-awake-sure');
    await click('[data-beat-quest-awake-go]'); await page.waitForSelector('[data-beat-quest-awake-result]'); await page.waitForTimeout(900); await shot('35-awake-after');
    const a1 = await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { soul: s.mats.soul, keeper: s.mats.keeper, shard: s.mats.shard, aw: s.party.awake.Mocchi, lv: beatQuestMemberStats(s.party.members[0]).lv, saved: JSON.parse(localStorage.getItem('mh_beat_quest_open_party_v2')).awake.Mocchi }; });
    console.log(`  覚醒: 魂 ${a0.soul} → ${a1.soul}・番人の石 ${a0.keeper} → ${a1.keeper}・段 ${a1.aw}・Lv ${a0.lv} → ${a1.lv}`);
    if (a1.soul !== a0.soul - 3 || a1.keeper !== a0.keeper - 1 || a1.shard !== a0.shard || a1.aw !== 1 || a1.saved !== 1 || a0.lv !== 50 || a1.lv <= 50) { bad += 1; console.log('  NG 覚醒の後の数が合わない'); }
    await click('[data-beat-quest-gear-who] button:nth-child(2)'); await page.waitForSelector('[data-beat-quest-awake-why="max"]'); await shot('36-awake-max');
    await click('[data-beat-quest-gear-who] button:nth-child(3)'); await page.waitForSelector('[data-beat-quest-awake-why="lv"]'); await shot('37-awake-notyet');
    await back(); await page.waitForSelector(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])');
    // セット: ピクシーに打楽器の組を2つ(ばち・メトロノーム)付けた見本 → 線が灯り「打楽器の組 2/3」
    await page.waitForSelector('[data-beat-quest-gear-set]'); await shot('38-loadout-set');
    if (W === SIZES[0][0] && H === SIZES[0][1]) { // 装備の絵 40個の一覧(小さい札の大きさと、鍛冶場で出す大きさ)
      await page.setViewportSize({ width: 900, height: 730 });
      await page.evaluate(() => {
        const host = document.createElement('div'); host.id = 'bqg-sheet'; host.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0b1024;padding:16px;overflow:hidden;font:700 11px sans-serif;color:#eef2ff';
        document.body.appendChild(host);
        const h = React.createElement, ids = Object.keys(BEAT_QUEST_GEAR_LOOKS);
        const cell = (id, i) => h('div', { key: id, style: { width: 78, textAlign: 'center' } }, h('div', { style: { width: 70, height: 70, margin: '0 auto', border: `2px solid ${['#e2e8f0', '#60a5fa', '#c084fc', '#fb923c'][i % 4]}`, borderRadius: 12, background: ['#0d1228', '#0c1730', '#1a1133', '#2a1708'][i % 4], padding: 6, boxSizing: 'border-box' } }, h(BeatQuestGearIcon, { baseId: id, style: { width: '100%', height: '100%', display: 'block' } })), h('div', { style: { height: 16, lineHeight: '16px', fontSize: 10, color: '#9aa6c8' } }, id));
        const big = (id) => h('div', { key: id, style: { width: 200, height: 200, borderRadius: 16, background: '#10162c', border: '1px solid #343e66' } }, h(BeatQuestGearIcon, { baseId: id, style: { width: '100%', height: '100%', display: 'block' } }));
        ReactDOM.createRoot(host).render(h('div', null,
          ['武器', 'お守り', '飾り', '楽器'].map((name, k) => h('div', { key: name, style: { marginBottom: 10 } }, h('div', { style: { fontSize: 13, marginBottom: 4 } }, name), h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, ids.slice(k * 10, k * 10 + 10).map(cell)))),
          h('div', { style: { fontSize: 13, margin: '12px 0 4px' } }, '大きく出した時(鍛冶場)'),
          h('div', { style: { display: 'flex', gap: 12 } }, ['iron_sword', 'cursed_mask', 'twin_bell', 'reverse_glass'].map(big))));
      });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT, 'icons-40.png') }); console.log('  icons-40.png');
    }
    await page.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log('NG 画面のエラー:\n  ' + [...new Set(errors)].slice(0, 5).join('\n  ')); process.exit(1); }
  console.log(bad ? `NG 崩れ ${bad} 件` : 'OK 崩れ 0 件');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

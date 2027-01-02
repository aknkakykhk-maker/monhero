#!/usr/bin/env node
// ビートクエストの装備の窓(装備の詳細・防具の見比べ・武器の窓)を、見る印の端末で開いて止め絵に撮る(12/18 割合の見せ方の案・武器の窓の作り直し)。
//   node tools/mode/beat-quest-gear-detail-shots.js --out <フォルダ> [--sizes 390x844,320x568] [--flow pct|weapon] [--tag <名前の頭>]
//   --flow pct … 刻印つきの品の「装備の詳細」と、防具の見比べ(重い盾 +10)を撮る / weapon … 武器の枠を押した窓と、別の武器を選んだ見比べを撮る
// 見本の持ち物は beat-quest-gear5-shots.js と同じ。保存データ(mh_*)は撮るブラウザの中だけ。Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'docs', 'progress', 'beat-quest-pct-2026-12-18', 'shots')));
const SIZES = String(argOf('--sizes', '390x844,320x568')).split(',').map((s) => s.split('x').map(Number));
const FLOW = argOf('--flow', 'pct'), TAG = argOf('--tag', 'now');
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
  // 隊の Lv(サブの枠はレベルで開く・r1215-013): モッチー Lv25(3枠)・タイガー Lv1(0枠)・ピクシー Lv6(1枠)
  if (!localStorage.getItem('mh_beat_quest_open_party_v2')) localStorage.setItem('mh_beat_quest_open_party_v2', JSON.stringify({ members: [{ sp: 'Mocchi', exp: 15040 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 618 }] }));
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 第1話はクリア済み(初めての人の流れ #10051 は入口を出さずに第1話へ入るので、装備の画面へ行けない)
  // 第4話までクリア済み(強化が開いた所・第1章の解放 #10175)
  if (!localStorage.getItem('mh_beat_quest_open_story_v2')) localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }));
  // 遊び方の案内(mh_beat_quest_open_tutorial_v2)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly','wpn-drop','gear-slots','gear-sub','tech-wpn','wpn-up','forge'] }));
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
  // #10104 からビートクエストは専用の袋(mh_beat_quest_bag_*_v2)だけを読む。上の古いキーは読まれないので、同じ見本を袋にも入れる
  //   (共通の袋と同じ形: 5枠の付け方は quest の下)。#10090 の防具・飾り14品も1つずつ足す(持ち物と枠の候補に出す)
  const more = ['ribbon', 'wood_bangle', 'wood_shield', 'leather_vest', 'traveler_scarf', 'sailor_vest', 'reef_shield', 'bell_charm', 'acorn_charm', 'feather_charm', 'moon_charm', 'earring', 'star_brooch', 'flower_crown'];
  const bagItems = [...ids, ...more].map((base, i) => ({ uid: `gs${i + 1}`, base, from: 'quest', ...(i === 9 || i === 10 ? { lock: true } : {}), ...(i === 17 ? { plus: 5 } : i === 0 ? { plus: 3 } : i === 6 ? { plus: 10 } : {}), ...(INSC[i] ? { insc: INSC[i] } : {}) }));
  localStorage.setItem('mh_beat_quest_open_bag_v2', JSON.stringify({ v: 1, items: bagItems, mats: { shard: 128, stone: 5 } }));
  localStorage.setItem('mh_beat_quest_open_bag_loadout_v2', JSON.stringify({ dungeon: {}, quest: { Mocchi: { inst: 'gs3', charm: 'gs2', arm: 'gs8' }, Tiger: { arm: 'gs4', chest: 'gs7' }, Pixie: { arm: 'gs19', charm: 'gs9', inst: 'gs21' } } }));
  localStorage.setItem('mh_beat_quest_open_bag_book_v2', JSON.stringify({ seen: {} }));
  // 専用武器(段1の形)。モッチー: メイン w1(剣・エピック)・サブ w2(①)・w3(②)。w4 はまだ持たせていない
  localStorage.setItem('mh_beat_quest_open_weapons_v2', JSON.stringify({ v: 1, items: [
    { uid: 'w1', sp: 'Mocchi', form: 'sword', rarity: 'R', plus: 2, tier: 3 }, { uid: 'w2', sp: 'Mocchi', form: 'bell', rarity: 'U', tier: 2 },
    { uid: 'w3', sp: 'Mocchi', form: 'staff', rarity: 'L', star: 2, tier: 7 }, { uid: 'w4', sp: 'Mocchi', form: 'axe', rarity: 'N' }] }));
  localStorage.setItem('mh_beat_quest_open_wield_v2', JSON.stringify({ Mocchi: 'w1' }));
  localStorage.setItem('mh_beat_quest_open_wield_sub_v2', JSON.stringify({ Mocchi: [{ u: 'w2', s: 'n' }, { u: 'w3', s: 'u' }] }));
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
    if (path.extname(f) === '.js') { let src = fs.readFileSync(f, 'utf8'); src = src.replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'); res.writeHead(200, { 'Content-Type': t }); res.end(src); return; }
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = []; let bad = 0;
  for (const [W, H] of SIZES) { const empty = false;
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT); await page.addInitScript(SEED); 
    const closeOverlays = async () => {
      for (let i = 0; i < 24; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|あとで引く|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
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
    await page.waitForTimeout(1500); await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForTimeout(1500); await closeOverlays();
    await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await closeOverlays();
    await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]', { timeout: 15000 }); await closeOverlays();
    await click('[data-beat-quest-gear-open]'); await page.waitForSelector(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])', { timeout: 15000 });
    // 窓の上まで巻いて撮る(縦に長い窓は2枚目に下を撮る)
    const into = async (sel) => { await page.evaluate((s) => document.querySelector(s)?.scrollIntoView({ block: 'start' }), sel); await page.waitForTimeout(300); };
    const intoEnd = async (sel) => { await page.evaluate((s) => { const x = document.querySelector(s); if (!x) return; x.scrollIntoView({ block: 'end' }); x.querySelectorAll('*').forEach((y) => { if (y.scrollHeight > y.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(y).overflowY)) y.scrollTop = y.scrollHeight; }); }, sel); await page.waitForTimeout(300); };
    if (FLOW === 'pct') {
      await click('[data-beat-quest-gear-slot="armor"]'); await page.waitForTimeout(600);
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-candidate]')].find((b) => /\+10/.test(b.innerText))?.click()); await page.waitForTimeout(600);
      await intoEnd('[data-beat-quest-story-equip-compare]'); await shot(`${TAG}-02-compare`);
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-equip-compare] button')].find((b) => b.innerText.trim() === '閉じる')?.click()); await page.waitForTimeout(400);
      await page.evaluate(() => window.scrollTo(0, 0));
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]'); await page.waitForTimeout(400);
      await click('[data-beat-quest-gear-uid="gs10"]'); await page.waitForSelector('[data-beat-quest-gear-detail]'); await shot(`${TAG}-01-detail`);
    } else {
      await click('[data-beat-quest-gear-slot="weapon"]'); await page.waitForTimeout(600);
      await into('[data-beat-quest-gear-pick="weapon"]'); await shot(`${TAG}-01-weapon`);
      await intoEnd('[data-beat-quest-gear-pick="weapon"]'); await shot(`${TAG}-02-weapon-end`);
      if (await page.$('[data-beat-quest-weapon-candidate="w3"]')) {
        await click('[data-beat-quest-weapon-candidate="w3"]'); await page.waitForTimeout(600);
        await into('[data-beat-quest-gear-pick="weapon"]'); await shot(`${TAG}-03-weapon-cand`);
        await intoEnd('[data-beat-quest-gear-pick="weapon"]'); await shot(`${TAG}-04-weapon-cand-end`);
      }
      // 武器の鍛冶場(「強化」で開く・ボタンの言葉を強化にそろえた 12/18)
      await page.evaluate(() => document.querySelector('[data-beat-quest-weapon-reselect]')?.click()); await page.waitForTimeout(300);
      await click('[data-beat-quest-gear-wforge]'); await page.waitForSelector('[data-beat-quest-gear="wforge"]', { timeout: 5000 }); await shot(`${TAG}-05-weapon-forge`);
    }
    await page.close();
  }
  await browser.close(); server.close();
  if (errors.length) console.log(errors.join('\n'));
  console.log(bad || errors.length ? `崩れ・エラー ${bad + errors.length} 件` : 'OK');
  process.exit(errors.length ? 1 : 0);
})();

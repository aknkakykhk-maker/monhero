#!/usr/bin/env node
// ビートクエストの装備の画面の5枠(武器・腕・胸・お守り・楽器)とサブ武器の札を、見る印の端末で開いて止め絵に撮る(段2後半の画面)。
//   node tools/mode/beat-quest-gear5-shots.js --out <フォルダ> [--sizes 390x844,844x390] [--all-weapons]
//   --all-weapons … 武器を 20形 × 段(--tiers 1-4 が既定)持たせ、持ち物の「武器」タブだけを撮る(武器の絵の一覧・BQG_WEAPON_ART)
//     --tiers 1-5 / 6-10 … 撮る段(持ち物は120本までなので、200本 = 10段は2回に分けて撮る・12/16 5〜10段の絵)
//   --detail … 武器の詳しい窓(社長 12/16)を、大剣・笛・魔導書・大槌の4本で撮る(持ち物から・装備の枠から・鍛冶場から開く)
//   --long-names … 段の名前の長い武器(6字)を持たせ、装備の枠・持ち物の「武器」タブ・武器の鍛冶場を撮って、名前が切れないか数える(12/16 名前の作り直し・NAMES.md)
// 見本: 今の装備(古いキー → 共通のキーへ写る)+ 専用武器3本(モッチーにメイン1本・サブ2本)。付け替え(5枠)が共通のキーへ入るかも確かめる
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)。画面の中の崩れ(はみ出す字・小さい字)も数える
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'docs', 'progress', 'beat-quest-weapon-2026-12-14', 'gear5')));
const SIZES = String(argOf('--sizes', '390x844,844x390')).split(',').map((s) => s.split('x').map(Number));
const ALL_WEAPONS = args.includes('--all-weapons');
const TIERS = String(argOf('--tiers', '1-4')).split('-').map(Number); // [から, まで]
const ALL_N = 20 * (TIERS[1] - TIERS[0] + 1);
const LONG_NAMES = args.includes('--long-names');
const DETAIL = args.includes('--detail');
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
  if (!localStorage.getItem('mh_beat_quest_party_v1')) localStorage.setItem('mh_beat_quest_party_v1', JSON.stringify({ members: [{ sp: 'Mocchi', exp: 15040 }, { sp: 'Tiger', exp: 0 }, { sp: 'Pixie', exp: 618 }] }));
  localStorage.setItem('mh_beat_quest_starter_v1', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 第1話はクリア済み(初めての人の流れ #10051 は入口を出さずに第1話へ入るので、装備の画面へ行けない)
  if (!localStorage.getItem('mh_beat_quest_story_v1')) localStorage.setItem('mh_beat_quest_story_v1', JSON.stringify({ v: 1, started: [1, 2, 3], cleared: [1, 2, 3] }));
  // 遊び方の案内(mh_beat_quest_tutorial_v1)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_tutorial_v1')) localStorage.setItem('mh_beat_quest_tutorial_v1', JSON.stringify({ v: 1, seen: ['ep1-pick','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly','wpn-drop','gear-slots','gear-sub','tech-wpn','wpn-up','forge'] }));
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
  // 専用武器(段1の形)。モッチー: メイン w1(剣・エピック)・サブ w2(①)・w3(②)。w4 はまだ持たせていない
  localStorage.setItem('mh_beat_quest_weapons_v1', JSON.stringify({ v: 1, items: [
    { uid: 'w1', sp: 'Mocchi', form: 'sword', rarity: 'R', plus: 2, tier: 3 }, { uid: 'w2', sp: 'Mocchi', form: 'bell', rarity: 'U', tier: 2 },
    { uid: 'w3', sp: 'Mocchi', form: 'staff', rarity: 'L', star: 2, tier: 7 }, { uid: 'w4', sp: 'Mocchi', form: 'axe', rarity: 'N' }] }));
  localStorage.setItem('mh_beat_quest_wield_v1', JSON.stringify({ Mocchi: 'w1' }));
  localStorage.setItem('mh_beat_quest_wield_sub_v1', JSON.stringify({ Mocchi: [{ u: 'w2', s: 'n' }, { u: 'w3', s: 'u' }] }));
  localStorage.setItem('mh_beat_quest_ui_v1', JSON.stringify({ sort: 'new', seen: ids.slice(0, 14).map((_, i) => `gs${i + 1}`) }));
};
// 20形 × 段(--tiers)。持ち主は隊の3体に回す(持ち物の「武器」タブはレア度の高い順に並ぶ)。レア度は段で N・U・R・L を回す
const SEED_ALL_WEAPONS = ([t0, t1]) => {
  const forms = ['sword', 'dagger', 'stick', 'bell', 'staff', 'bow', 'gauntlet', 'spear', 'flute', 'axe', 'fan', 'whip', 'baton', 'claw', 'hammer', 'katana', 'chakram', 'greatsword', 'tome', 'scythe'];
  const sps = ['Mocchi', 'Tiger', 'Pixie'], items = [];
  for (let t = t0; t <= t1; t++) { const rarity = ['N', 'U', 'R', 'L'][(t - 1) % 4]; forms.forEach((form, i) => items.push({ uid: `a${t}-${i}`, sp: sps[i % 3], form, rarity, tier: t })); } // 段1〜4 = 前のレア度4段の絵・5〜10段 = <形>-t05〜t10
  localStorage.setItem('mh_beat_quest_weapons_v1', JSON.stringify({ v: 1, items }));
  localStorage.setItem('mh_beat_quest_wield_v1', JSON.stringify({})); localStorage.setItem('mh_beat_quest_wield_sub_v1', JSON.stringify({}));
};
// 段の名前の長い物(6字が上限・NAMES.md: 猛獣使いの鞭・終曲のタクト・宝珠の十字槍・楽長のタクト・連拍の剛手甲・鎮魂歌の大鎌・刻み拍の短剣・蒼銀の魔法剣・聖騎士の大剣・鋲打ちのばち)
const SEED_LONG_NAMES = () => {
  const list = [['whip', 4, 'L'], ['baton', 10, 'R'], ['spear', 5, 'U'], ['baton', 5, 'N'], ['gauntlet', 10, 'R'], ['scythe', 10, 'L'], ['dagger', 10, 'L'], ['sword', 6, 'R'], ['greatsword', 6, 'L'], ['stick', 2, 'U'], ['greatsword', 1, 'N'], ['sword', 1, 'N']];
  const items = list.map(([form, tier, rarity], i) => ({ uid: `l${i}`, sp: 'Mocchi', form, rarity, tier, plus: i === 0 ? 9 : 0 }));
  localStorage.setItem('mh_beat_quest_weapons_v1', JSON.stringify({ v: 1, items }));
  localStorage.setItem('mh_beat_quest_wield_v1', JSON.stringify({ Mocchi: 'l0' })); localStorage.setItem('mh_beat_quest_wield_sub_v1', JSON.stringify({ Mocchi: [{ u: 'l1', s: 'n' }, { u: 'l2', s: 'u' }] }));
};
// 詳しい窓の見本: 大剣(アーク・伝説・メイン)・笛(ミーア・エピック・サブ①)・魔導書(ピクシー・レア)・大槌(ゴーレム・ふつう・隊にいない)。熟練は少したまった形
//   隊はアーク Lv25(サブ3枠)・ミーア Lv6(1枠)・ピクシー Lv1(0枠)。保存は撮るブラウザの中だけ
const SEED_DETAIL = () => {
  const t = (n, u, f, x) => [{ slot: 'n', stage: n, pick: n, mastery: 12 }, { slot: 'u', stage: u, pick: u, mastery: 5 }, ...(f ? [{ slot: 'f', lv: 2, mastery: 9 }] : []), ...(x ? [{ slot: 'x', id: x, lv: 0, mastery: 0 }] : [])];
  const items = [
    { uid: 'd1', sp: 'Ark', form: 'greatsword', rarity: 'L', tier: 6, plus: 4, star: 2, techs: [...t(7, 4, true, 'guts'), { slot: 'L', stage: 5, pick: 5, mastery: 30 }] },
    { uid: 'd2', sp: 'Mia', form: 'flute', rarity: 'R', tier: 4, plus: 1, techs: t(4, 2, true, 'el') },
    { uid: 'd3', sp: 'Pixie', form: 'tome', rarity: 'U', tier: 3, techs: t(2, 1, true) },
    { uid: 'd4', sp: 'Golem', form: 'hammer', rarity: 'N', tier: 2, techs: t(1, 1) },
    { uid: 'd5', sp: 'Mia', form: 'flute', rarity: 'N', tier: 1, techs: t(1, 1) },
  ];
  localStorage.setItem('mh_beat_quest_party_v1', JSON.stringify({ members: [{ sp: 'Ark', exp: 15040 }, { sp: 'Mia', exp: 618 }, { sp: 'Pixie', exp: 0 }] }));
  localStorage.setItem('mh_beat_quest_weapons_v1', JSON.stringify({ v: 1, items }));
  localStorage.setItem('mh_beat_quest_wield_v1', JSON.stringify({ Ark: 'd1', Mia: 'd5' })); localStorage.setItem('mh_beat_quest_wield_sub_v1', JSON.stringify({ Mia: [{ u: 'd2', s: 'n' }] }));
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
    const r = el.getBoundingClientRect(); if (r.width && (r.right > innerWidth + 1 || r.left < -1 || (r.bottom > innerHeight + 1 && !el.closest('.mhqg-list,.mhqg-grid,.mh-msheet-bd')))) out.push(`画面の外: ${t}`);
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
  for (const [W, H] of SIZES) { const empty = false;
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(INIT); await page.addInitScript(SEED); if (ALL_WEAPONS) await page.addInitScript(SEED_ALL_WEAPONS, TIERS); if (LONG_NAMES) await page.addInitScript(SEED_LONG_NAMES); if (DETAIL) await page.addInitScript(SEED_DETAIL);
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
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeOverlays();
    await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 }); await closeOverlays();
    await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]', { timeout: 15000 }); await closeOverlays();
    await click('[data-beat-quest-gear-open]'); await page.waitForSelector('[data-beat-quest-gear="loadout"]', { timeout: 15000 });
    if (DETAIL) {
      // 窓の中身を数える: 技の枠は5つ・無い枠はレア度どおり・数字の行(メイン・サブ)・段は名前の横の小さい字だけ
      const look = (uid, shut) => page.evaluate(([u, n]) => {
        const d = document.querySelector(`[data-beat-quest-wdetail="${u}"]`); if (!d) return ['窓が開かない'];
        const out = [], slots = d.querySelectorAll('[data-beat-quest-wdetail-slot]'), sh = d.querySelectorAll('[data-beat-quest-wdetail-shut]');
        if (slots.length !== 5) out.push(`技の枠 ${slots.length}`); if (sh.length !== n) out.push(`無い枠 ${sh.length}(${n} のはず)`);
        if (!d.querySelector('[data-beat-quest-wdetail-lean]')?.innerText.includes('型')) out.push('役割と傾きが無い');
        if (d.querySelectorAll('[data-beat-quest-wdetail-stat]').length !== 2) out.push('数字の行が2つでない');
        const nm = d.querySelector('[data-beat-quest-wdetail-name]'); if (!nm || !/・\d+段$/.test(nm.querySelector('small')?.innerText || '')) out.push('名前の横の小さい段が無い');
        if ([...d.querySelectorAll('[data-beat-quest-wdetail-slot]:not([data-beat-quest-wdetail-shut]) .d')].some((p) => !p.innerText.trim())) out.push('効き目の説明が空');
        return out;
      }, [uid, shut]);
      const scroll = (y) => page.evaluate((v) => { const b = document.querySelector('.mh-msheet-bd'); if (b) b.scrollTop = v; }, y);
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
      for (const [uid, name, shut] of [['d1', 'greatsword', 0], ['d2', 'flute', 1], ['d3', 'tome', 2], ['d4', 'hammer', 3]]) {
        await click(`[data-beat-quest-gear-inv-weapon="${uid}"]`); await page.waitForSelector(`[data-beat-quest-wdetail="${uid}"]`, { timeout: 5000 });
        const ng = await look(uid, shut); if (ng.length) { bad += ng.length; console.log(`  NG ${name}: ${ng.join(' / ')}`); }
        await shot(`detail-${name}`); await scroll(9999); await shot(`detail-${name}-end`);
        await page.evaluate(() => document.querySelector('[data-beat-quest-wdetail] .mh-msheet-btn[data-mh-back]').click()); await page.waitForTimeout(300);
      }
      // 装備の枠(メイン・サブ)から
      await click('[data-beat-quest-gear-inv-weapon="d1"]'); await page.waitForSelector('[data-beat-quest-wdetail="d1"]');
      await click('[data-beat-quest-wdetail-wield]'); await page.waitForSelector('[data-beat-quest-gear-wield-list]', { timeout: 5000 });
      await click('[data-beat-quest-gear-wdetail]'); await page.waitForSelector('[data-beat-quest-wdetail="d1"]', { timeout: 5000 }); await shot('detail-from-slot');
      await click('[data-beat-quest-wdetail-forge]'); await page.waitForSelector('[data-beat-quest-gear="wforge"]', { timeout: 5000 });
      await click('[data-beat-quest-wforge-info]'); await page.waitForSelector('[data-beat-quest-wdetail="d1"]', { timeout: 5000 }); await shot('detail-from-forge');
      if (await page.locator('[data-beat-quest-wdetail-forge]').count()) { bad += 1; console.log('  NG 鍛冶場から開いた窓に「鍛冶場へ」が出ている'); }
      await page.close(); continue;
    }
    if (LONG_NAMES) {
      await shot('long-01-loadout');
      await click('[data-beat-quest-gear-slot="weapon"]'); await page.waitForSelector('[data-beat-quest-gear-wield-list]'); await shot('long-02-pick-wield');
      await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
      await shot('long-03-inventory-weapons');
      // 鍛冶場は長い名前(猛獣使いの鞭・6字)で撮る
      await click('[data-beat-quest-gear-inv-weapon="l0"]'); await page.waitForSelector('[data-beat-quest-wdetail]', { timeout: 5000 }); await shot('long-04-detail');
      await click('[data-beat-quest-wdetail-forge]'); await page.waitForSelector('[data-beat-quest-gear="wforge"]', { timeout: 5000 }); await shot('long-05-forge');
      await page.close(); continue;
    }
    if (ALL_WEAPONS) {
      await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]');
      await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
    }
    if (!ALL_WEAPONS) {
    await shot('01-loadout5');
    const five = await page.evaluate(() => ({ slots: [...document.querySelectorAll('[data-beat-quest-gear-slots] figure figcaption')].map((x) => x.textContent).join(','), subs: document.querySelectorAll('[data-beat-quest-gear-sub]').length, wield: !!document.querySelector('[data-beat-quest-gear-wield="w1"]'), pv: [...document.querySelectorAll('[data-beat-quest-gear-passive]')].map((x) => x.textContent).filter(Boolean).join(',') }));
    console.log(`  枠: ${five.slots} / サブの札 ${five.subs} / 専用武器 ${five.wield} / 力 ${five.pv}`);
    if (!/^武器,(サブ1,サブ2,サブ3,)?腕,胸,お守り,楽器/.test(five.slots.replace(/,サブ1,サブ2,サブ3/, '')) || five.subs !== 3 || !five.wield) { bad += 1; console.log('  NG 5枠・サブ・専用武器の出方が違う'); }
    // 段3: サブ3に斧(w4)を持たせる → サブ1を②へ → 武器の枠で持たせる窓。保存のキーへ書けたかを見る
    await click('[data-beat-quest-gear-sub="2"]'); await page.waitForSelector('[data-beat-quest-gear-pick="sub2"]'); await shot('06-pick-sub');
    await click('[data-beat-quest-gear-pick] [data-beat-quest-gear-weapon="w4"]'); await page.waitForTimeout(500); await shot('07-pick-sub-after');
    await click('[data-beat-quest-gear-sub="0"]'); await page.waitForSelector('[data-beat-quest-gear-sub-flow]');
    await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-sub-flow] button')].find((b) => /^②/.test(b.innerText.trim())).click()); await page.waitForTimeout(500); await shot('08-sub-flow');
    await click('[data-beat-quest-gear-slot="weapon"]'); await page.waitForSelector('[data-beat-quest-gear-wield-list]'); await shot('09-pick-wield');
    const saved = await page.evaluate(() => ({ sub: localStorage.getItem('mh_beat_quest_wield_sub_v1'), wield: localStorage.getItem('mh_beat_quest_wield_v1') }));
    console.log(`  保存: サブ ${saved.sub} / メイン ${saved.wield}`);
    if (saved.sub !== JSON.stringify({ Mocchi: [{ u: 'w2', s: 'u' }, { u: 'w3', s: 'u' }, { u: 'w4', s: 'n' }] }) || saved.wield !== JSON.stringify({ Mocchi: 'w1' })) { bad += 1; console.log('  NG サブ・メインの保存が違う'); }
    await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
    // タイガー: 前の保存で武器の枠に付けていた連打の手甲は、腕の枠として読む(台帳 r1213-001・誰でも持てる武器3品は腕へ)
    await click('[data-beat-quest-gear-who] button:nth-child(2)'); await page.waitForTimeout(300); await shot('10-tiger-arm');
    { const n = await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-sub-shut]').length);
      console.log(`  サブの枠(タイガー Lv1): 閉じた枠 ${n}`); if (!ALL_WEAPONS && n !== 3) { bad += 1; console.log('  NG Lv1 のサブの枠が3つとも閉じていない'); } }
    { const t = await page.evaluate(() => ({ arm: (document.querySelector('[data-beat-quest-gear-slot="arm"]') || {}).getAttribute ? document.querySelector('[data-beat-quest-gear-slot="arm"]').getAttribute('aria-label') || '' : '', lo: JSON.stringify(BEAT_GEAR_COMMON.get().loadout.quest.Tiger || {}) }));
      console.log(`  共通の付け方(タイガー): ${t.lo}`);
      if (!/"arm":"gs4"/.test(t.lo) || /"weapon"/.test(t.lo)) { bad += 1; console.log('  NG 連打の手甲が腕の枠に読まれていない'); } }
    await click('[data-beat-quest-gear-slot="arm"]'); await page.waitForSelector('[data-beat-quest-gear-pick="arm"]'); await shot('11-pick-arm');
    { const n = await page.evaluate(() => ['plain_sword', 'combo_gauntlet', 'drum_stick'].filter((b) => document.querySelector(`[data-beat-quest-gear-pick] [data-beat-quest-gear-item="${b}"]`)).length);
      if (n !== 3) { bad += 1; console.log(`  NG 腕の候補に3品がそろっていない(${n})`); } }
    await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
    // ピクシー(ばち・癒しの花・ムーの角笛・メトロノーム)を見る → 胸の枠に重い盾を付ける(4枠ではお守りで癒しの花とぶつかっていた)
    await click('[data-beat-quest-gear-who] button:nth-child(3)'); await page.waitForTimeout(300); await shot('02-pixie');
    { const n = await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-sub-shut]').length);
      console.log(`  サブの枠(ピクシー Lv6): 閉じた枠 ${n}`); if (!ALL_WEAPONS && n !== 2) { bad += 1; console.log('  NG Lv6 のサブの枠が1つだけ開いていない'); } }
    await click('[data-beat-quest-gear-slot="chest"]'); await page.waitForSelector('[data-beat-quest-gear-pick="chest"]'); await shot('03-pick-chest');
    await click('[data-beat-quest-gear-pick] [data-beat-quest-gear-item="heavy_shield"]'); await page.waitForTimeout(600); await shot('04-pick-chest-after');
    const lo = await page.evaluate(() => JSON.stringify(BEAT_GEAR_COMMON.get().loadout.quest.Pixie));
    console.log(`  共通の付け方(ピクシー): ${lo}`);
    if (!/"chest":"gs7"/.test(lo) || !/"charm":"gs9"/.test(lo)) { bad += 1; console.log('  NG 胸とお守りが両方残っていない'); }
    await click('[data-beat-quest-gear-pick] .tools button:last-child'); await page.waitForTimeout(300);
    await click('[data-beat-quest-gear-inv-open]'); await page.waitForSelector('[data-beat-quest-gear="inv"]'); await shot('05-inventory5');
    // 持ち物の「武器」タブに武器(血統の専用)が並ぶ(GAPS 7)。押すとその子の武器の枠へ
    await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim()))?.click()); await page.waitForTimeout(400);
    }
    const wt = await page.evaluate(() => ({ n: document.querySelectorAll('[data-beat-quest-gear-inv-weapon]').length, tab: ([...document.querySelectorAll('[data-beat-quest-gear-tabs] button')].find((b) => /^武器/.test(b.innerText.trim())) || {}).innerText || '' }));
    console.log(`  持ち物の武器タブ: ${wt.n} 本(タブ ${wt.tab.replace(/\s+/g, '')})`);
    if (ALL_WEAPONS) {
      // 武器の絵が全部読めて、仮の SVG に戻った札が無いこと
      const art = await page.evaluate(async () => {
        const imgs = [...document.querySelectorAll('[data-beat-quest-gear-inv-weapon] img.wart')];
        await Promise.all(imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = r; i.onerror = r; }))));
        return { img: imgs.length, ok: imgs.filter((i) => i.naturalWidth === 256).length, svg: document.querySelectorAll('[data-beat-quest-gear-inv-weapon] > svg:not(.lk)').length };
      });
      console.log(`  武器の絵: ${art.ok}/${art.img} 枚読めた・仮の絵 ${art.svg}`);
      if (wt.n !== ALL_N || art.ok !== ALL_N || art.svg) { bad += 1; console.log(`  NG ${ALL_N}本の絵が出ない`); }
      await shot(`weapons-all-t${TIERS[0]}-${TIERS[1]}`); await page.close(); continue;
    }
    if (wt.n !== 4 || !/4/.test(wt.tab)) { bad += 1; console.log('  NG 持ち物の武器タブに武器4本が出ない'); }
    await shot('05b-inventory-weapons');
    // 武器を押すと武器の詳しい窓(社長 12/16)→「鍛冶場」で武器の鍛冶場(r1215-010 ④)。鍛える → 保存の plus が増える。「持たせる」でその子の武器の枠へ
    await click('[data-beat-quest-gear-inv-weapon="w1"]'); await page.waitForSelector('[data-beat-quest-wdetail]', { timeout: 5000 }); await shot('11-weapon-detail');
    await click('[data-beat-quest-wdetail-forge]'); await page.waitForSelector('[data-beat-quest-gear="wforge"]', { timeout: 5000 }); await shot('12-weapon-forge');
    await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-wforge-enhance]'); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); }); await page.waitForTimeout(700);
    { const w1 = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_weapons_v1')).items.find((x) => x.uid === 'w1'));
      console.log(`  鍛えた後の保存(w1): +${w1.plus} 段${w1.tier}`);
      if (w1.plus !== 3 || w1.tier !== 3) { bad += 1; console.log('  NG 武器の鍛冶場で鍛えた強化が保存されない'); } }
    await shot('13-weapon-forge-after');
    await click('[data-beat-quest-wforge-tab="star"]'); await page.waitForTimeout(300); await shot('14-weapon-forge-star');
    if (await page.locator('[data-beat-quest-gear="wforge"] [data-beat-quest-gear-result]').count()) { bad += 1; console.log('  NG 進化のタブに強化の結果の札が残っている'); }
    await click('[data-beat-quest-wforge-wield]'); await page.waitForTimeout(500);
    if (!(await page.locator('[data-beat-quest-gear-wield-list]').count())) { bad += 1; console.log('  NG 鍛冶場の「持たせる」でその子の武器の枠が開かない'); }
    await shot('05c-inventory-weapon-to-slot');
    await page.close();
  }
  await browser.close(); server.close();
  if (errors.length) { console.log('NG 画面のエラー:\n  ' + [...new Set(errors)].slice(0, 5).join('\n  ')); process.exit(1); }
  console.log(bad ? `NG 崩れ ${bad} 件` : 'OK 崩れ 0 件');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

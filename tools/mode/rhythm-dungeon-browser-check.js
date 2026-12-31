require('../shared-serve'); // :8899 が無ければ立てる
// ビートダンジョン(2026-12-10)を実際のブラウザで通す: モード選びの札 → 入口 → 地図 → 曲をめくる → 演奏が始まる →
// (1曲終えた所を rhythmDungeonFinishFloor で呼ぶ)→ 強化を選ぶ → 地図 → 帰還 → 結果。
// 公開の印が偽のままなので、デバッグの見る印(mh_rhythm_dungeon_preview_proto)を入れた端末で開く。印が無い端末では札が出ないことも見る。
//   node tools/mode/rhythm-dungeon-browser-check.js            縦 390×844
//   SHOT_DIR=<フォルダ> SHOT_W=320 SHOT_H=568 node …            止め絵も撮る(大きさは SHOT_W・SHOT_H)
const { passTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR || '';
const TAG = process.env.SHOT_TAG || `${W}x${H}`;
let ng = 0;
const check = (name, ok, detail = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };

// HELL の段を開いた人(無料で HELL の譜面がある曲の MASTER を12曲クリアした記録)。検査のブラウザの中だけ
const vm = require('vm');
const hellSeedIds = (() => { try {
  const root = path.resolve(__dirname, '..', '..'); const c = {};
  vm.runInNewContext(`${fs.readFileSync(path.join(root, 'monster-hero/data/rhythm-mode.js'), 'utf8')}\nthis.H=Object.keys(RHYTHM_HELL_CHARTS);this.P=RHYTHM_DEMO_SONG_IDS;`, c);
  const owned = fs.readFileSync(path.join(root, 'monster-hero/src/parts/39-rhythm-song-owned.jsx'), 'utf8');
  const paid = new Set([...(owned.match(/RHYTHM_SONG_PRICES = Object\.freeze\(\{([^}]*)\}/) || ['', ''])[1].matchAll(/([a-z0-9_]+):/g)].map((m) => m[1]));
  return c.H.filter((id) => c.P.includes(id) && !paid.has(id) && !/_short$/.test(id)).slice(0, 12);
} catch (e) { return []; } })();
const HELL_OPEN = process.env.HELL_OPEN === '1';
const seed = (preview) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  ${HELL_OPEN ? `put('mh_rhythm_best_v1', ${JSON.stringify(Object.fromEntries(hellSeedIds.map((id) => [id, { MASTER: { bestScore: 900000, maxCombo: 500, played: true, clear: true } }])))});` : ''}
  ${preview ? "localStorage.setItem('mh_rhythm_dungeon_preview_proto','1');" : "localStorage.removeItem('mh_rhythm_dungeon_preview_proto');"}
})()`;

const closeOverlays = async (page) => {
  for (let i = 0; i < 14; i++) {
    const closed = await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK)$/.test((x.innerText || '').trim()));
      if (b) { b.click(); return true; }
      const dialog = document.querySelector('[role="dialog"]');
      if (dialog) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => /^(あとで読む|スキップ|閉じる|とじる|OK)$/.test(lb(x))) || bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
      return false;
    });
    if (!closed) break;
    await page.waitForTimeout(400);
  }
};
const openModeSelect = async (page) => {
  await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('TAP TO START')); b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.waitForTimeout(2200);
  await passTitle(page, { by: 'pointerdown' });
  await page.waitForTimeout(2200);
  await closeOverlays(page);
  await page.evaluate(() => document.querySelector('button[aria-label="モンヒロビート"]')?.click());
  await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 30000 }).catch(() => {});
  await closeOverlays(page);
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${TAG}.png`) }); };
const screenIs = (page, id) => page.waitForSelector(`[data-rhythm-dungeon="${id}"]`, { timeout: 8000 }).then(() => true).catch(() => false);
const click = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
// 新しい階の数(12/17・更新から): 潜ると先に曲の3択が出る。1曲目を選んで曲の始まりへ(前の形の回ならそのまま)
const chooseIfAsked = async (page) => { await page.waitForTimeout(400); if (!(await page.$('[data-rhythm-dungeon="choose"]'))) return false; await click(page, '[data-rhythm-dungeon-song]'); await page.waitForTimeout(150); await click(page, '[data-rhythm-dungeon-choose]'); await page.waitForTimeout(300); return true; };
const dive = async (page) => { await click(page, '[data-rhythm-dungeon-dive]'); await chooseIfAsked(page); };

(async () => {
  // 手元の Playwright の版と Chromium がずれていても動くよう、ある方を使う(ほかの検査と同じ)
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  // 1) 見る印なし: 札は出ない
  {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } });
    await ctx.addInitScript(seed(false));
    const page = await ctx.newPage();
    await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
    await openModeSelect(page);
    // 公開した(印が真)ので、デバッグの見る印が無い端末でも出る
    // 追記53(社長 12/15「今の本番もまとめる」): モード選びは「ダンジョン」1枚・無限回廊はダンジョンの段の5つ目「無限」から
    check('公開の印が真なら、見る印が無い端末でもモード選びに「ダンジョン」1枚が出る(無限回廊の札は無い)', !!(await page.$('[data-rhythm-mode-solo]')) && !!(await page.$('[data-rhythm-mode-dungeon]')) && !(await page.$('[data-rhythm-mode-endless]')));
    await ctx.close();
  }
  // 2) 見る印あり: 通して遊ぶ
  const ctx = await browser.newContext({ viewport: { width: W, height: H } });
  // 2026-12-14 04:00(JST)にダンジョンの違う遊び(v2)が始まり、新しい潜りは分かれ道の形になった。この検査は前からの潜り
  //   (「B2 へ潜る」の地図・強化を選ぶ)の流れを見るので、ページの時計を v2 の始まりより前に置く(時計は止めず、そこから進む)。
  //   v2 の流れは rhythm-dungeon-v2-browser-check.js が見る。見る項目は減らさない
  await ctx.clock.setSystemTime(new Date('2026-12-13T12:00:00Z'));
  await ctx.addInitScript(seed(true));
  // 週間ランキング(Supabase)は見本の答えに差し替える(本物の表には行かない)。送った中身を控える
  const puts = [];
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly_put/, (r) => { try { puts.push(JSON.parse(r.request().postData() || '{}')); } catch (_) {} r.fulfill({ status: 200, contentType: 'application/json', body: '"ok"' }); });
  await ctx.route(/\/rest\/v1\/rpc\/rhythm_dungeon_weekly_place/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '58' }));
  await ctx.route(/\/rest\/v1\/rhythm_dungeon_weekly\?/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(
    ['あおぞら', 'ミルクティ', 'こだま', 'ねこまる', 'ひかり', 'ソラシド', 'もちもち', 'ゆうやけ'].map((n, i) => ({ breeder_id: `bot${i}xxxxx`, week: '2026-12-07', user_name: n, icon: null, profile_frame: null, depth: 41 - i * 3, score: 38000000 - i * 2500000, updated_at: '2026-12-08T00:00:00Z' }))) }));
  const page = await ctx.newPage();
  await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await openModeSelect(page);
  check('見る印の端末でも、モード選びは「ダンジョン」1枚(追記53)', !!(await page.$('[data-rhythm-mode-dungeon]')) && !(await page.$('[data-rhythm-mode-endless]')));
  await shot(page, '1-mode');
  await click(page, '[data-rhythm-mode-dungeon]');
  check('札を押すと入口', await screenIs(page, 'entry'));
  check('段は5つ(初級・中級・上級・HELL・無限)', await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-dungeon-course]')].map((b) => b.dataset.rhythmDungeonCourse).join() === 'beginner,middle,upper,hell,endless'));
  check('中級は始めた人でも選べる', await page.evaluate(() => !document.querySelector('[data-rhythm-dungeon-course="middle"]')?.disabled));
  check(HELL_OPEN ? 'HELL が開いた人は HELL の段を選べる' : 'HELL を開いていない人は HELL の段を選べない', await page.evaluate((open) => !!document.querySelector('[data-rhythm-dungeon-course="hell"]')?.disabled === !open, HELL_OPEN));
  await shot(page, '2-entry');
  if (HELL_OPEN) {
    await click(page, '[data-rhythm-dungeon-course="hell"]');
    await shot(page, '2-entry-hell');
    await click(page, '[data-rhythm-dungeon-course="middle"]');
  }
  await click(page, '[data-rhythm-dungeon-start]');
  check('潜るで階の地図(B1)', await screenIs(page, 'map'));
  const dly = await page.evaluate(async () => JSON.parse(localStorage.getItem('mh_rhythm_dungeon_daily_v1') || 'null'));
  check('潜り始めたら今日の回数を1つ使う(mh_rhythm_dungeon_daily_v1)', !!dly && dly.counts && dly.counts.middle === 1, JSON.stringify(dly));
  await shot(page, '3-map');
  await dive(page);
  check('B1 へ潜る(3曲から選ぶ)で曲がめくれる', await screenIs(page, 'reveal'));
  await shot(page, '4-reveal');
  await click(page, '[data-rhythm-dungeon-play]');
  await page.waitForTimeout(2500);
  check('演奏するで演奏が始まる', await page.evaluate(() => !document.querySelector('[data-rhythm-dungeon]')));
  await shot(page, '5-play');
  // 1曲終えた所: 演奏をやめて地図へ戻るのではなく、終えた後と同じ呼び方をする(演奏を最後まで待たない)
  const before = await page.evaluate(async () => (await storeGet('mh_rhythm_event_points_v1', 0, false)) || 0);
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 912345, maxCombo: 230, cleared: true, dungeonEndLife: 640 }); });
  const after = await page.evaluate(async () => (await storeGet('mh_rhythm_event_points_v1', 0, false)) || 0);
  check('B1 を越えたらビートP +40', after - before === 40, `${before} → ${after}`);
  const bestBefore = await page.evaluate(() => localStorage.getItem('mh_rhythm_best_v1'));
  await page.evaluate(() => { document.querySelectorAll('button').forEach((b) => { if (/やめる|中断/.test(b.innerText || '')) b.click(); }); });
  // 演奏の画面を離れる(本体の onExit と同じく、結果の後は何もしない)
  await page.evaluate(() => { const st = RHYTHM_DUNGEON_STORE.get(); return st && st.run && st.run.picksLeft; });
  await page.evaluate(() => window.dispatchEvent(new Event('mh-test-noop')));
  // 画面を直に替える手が無いので、モード選びから入り直す
  await openModeSelect(page);
  await click(page, '[data-rhythm-mode-dungeon]');
  check('越えたあと入り直すと強化を選ぶ画面', await screenIs(page, 'pick'));
  check('強化は3枚', await page.evaluate(() => document.querySelectorAll('[data-rhythm-dungeon-boon]').length === 3));
  await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-boon]')?.click());
  await shot(page, '6-pick');
  // 潜りの音(2026-12-22): 鳴らした名前を控える。鳴ったか(控えの player が返る)も見る
  await page.evaluate(() => { window.__dgSe = []; const play = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = async (src, o) => { const h = await play(src, o); __dgSe.push([String(src).replace(/^.*se-|\.mp3$/g, ''), !!h]); return h; }; });
  const heard = async (want) => { await page.waitForTimeout(900); const got = await page.evaluate(() => __dgSe.splice(0)); return [got.length === want.length && got.every((g, i) => g[0] === want[i] && g[1]), JSON.stringify(got)]; };
  await click(page, '[data-rhythm-dungeon-take]');
  check('選ぶと B2 の地図', await screenIs(page, 'map') && await page.evaluate(() => /B2/.test(document.querySelector('[data-rhythm-dungeon-dive]')?.innerText || '')));
  await shot(page, '7-map2');
  check('強化を選んだら su-use が1回鳴る', ...await heard(['su-use']));
  await click(page, '[data-rhythm-dungeon-retreat]'); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); // 1回確かめる窓(2026-12-22)
  check('帰還で結果', await screenIs(page, 'result'));
  await shot(page, '8-result');
  check('帰還の結果で su-success が1回鳴る', ...await heard(['su-success']));
  // 新しい階の数の回(更新のあと)は新しいキー mh_rhythm_dungeon_best_short_v1 へ(前の mh_rhythm_dungeon_best_v1 の段の記録は書かない)
  const best = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_dungeon_best_short_v1') || 'null'));
  check('記録は mh_rhythm_dungeon_best_short_v1 に B1', !!best && best.middle && best.middle.depth === 1, JSON.stringify(best && best.middle));
  check('前の形の記録(mh_rhythm_dungeon_best_v1)の中級は書かない', await page.evaluate(() => { const b = JSON.parse(localStorage.getItem('mh_rhythm_dungeon_best_v1') || 'null'); return !b || !b.middle || !(b.middle.runs > 0); }));
  // 踏破: 初級の最後の階(B5)を越えた所を呼ぶ
  await click(page, '[data-rhythm-dungeon="result"] .mhg-plate:not(.thin)');
  await screenIs(page, 'entry');
  await click(page, '[data-rhythm-dungeon-course="beginner"]');
  await click(page, '[data-rhythm-dungeon-start]');
  await screenIs(page, 'map');
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...s.run, floor: 5, cleared: 4, next: { songId: s.run.used[0] || 'x', diffId: 'HARD', level: 9, owner: 'x', boss: true } } })); await rhythmDungeonFinishFloor({ score: 987654, maxCombo: 300, cleared: true, dungeonEndLife: 500 }); });
  check('初級の B5 を越えたら踏破の結果', await screenIs(page, 'result') && await page.evaluate(() => /初級 踏破/.test(document.querySelector('[data-rhythm-dungeon="result"]')?.innerText || '')));
  await shot(page, '9-clear');
  check('踏破の結果で su-win が1回鳴る', ...await heard(['su-win']));
  check('力尽きたら su-lose・1階も越えずに帰った時と、開き直した結果では鳴らさない', await page.evaluate(() => { const go = (last) => { rhythmDungeonResultSe({}, null); return rhythmDungeonResultSe(null, last); };
    return go({ down: true, cleared: 2 }) === 'su-lose' && go({ cleared: 0 }) === '' && go({ cleared: 3 }) === 'su-success' && rhythmDungeonResultSe(null, { conquered: true }) === ''; }));
  // 無限回廊
  await click(page, '[data-rhythm-dungeon="result"] .mhg-plate.thin');
  // 無限回廊はダンジョンの段の「無限」から(追記53)
  await page.waitForSelector('[data-rhythm-mode-dungeon]', { timeout: 8000 }).catch(() => {});
  await click(page, '[data-rhythm-mode-dungeon]');
  await page.waitForSelector('[data-rhythm-dungeon-course="endless"]', { timeout: 8000 }).catch(() => {});
  await click(page, '[data-rhythm-dungeon-course="endless"]');
  check('段の「無限」から無限回廊の入口', await screenIs(page, 'entry-endless'));
  check('無限回廊の入口に今週の順位', await page.waitForFunction(() => /58位/.test(document.querySelector('[data-rhythm-dungeon="entry-endless"]')?.innerText || ''), null, { timeout: 8000 }).then(() => true).catch(() => false));
  await shot(page, '10-endless');
  await click(page, '[data-rhythm-dungeon-ranking]');
  check('ランキングを押すと今週の一覧', await screenIs(page, 'ranking') && await page.waitForFunction(() => document.querySelectorAll('.mhdg-rank li').length === 8, null, { timeout: 8000 }).then(() => true).catch(() => false));
  await shot(page, '12-ranking');
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /無限回廊へ戻る/.test(b.innerText))?.click());
  await screenIs(page, 'entry-endless');
  await click(page, '[data-rhythm-dungeon-start]');
  check('無限回廊も潜れる(1日1回)', await screenIs(page, 'map'));
  // 1階越えてから帰還 → 週間ランキングへ送る
  await dive(page); await screenIs(page, 'reveal');
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 900000, maxCombo: 100, cleared: true, dungeonEndLife: 700 }); });
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => (s.run ? { run: { ...s.run, picksLeft: 0, offer: [] } } : null)); });
  await screenIs(page, 'map');
  await click(page, '[data-rhythm-dungeon-retreat]'); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); // 1回確かめる窓(2026-12-22)
  await screenIs(page, 'result');
  await shot(page, '11-endless-result');
  await page.waitForTimeout(1500);
  check('無限回廊を終えたら週間ランキングへ今週の記録を送る(持ち主の鍵つき)', puts.length >= 1 && puts[puts.length - 1].p_depth === 1 && typeof puts[puts.length - 1].p_key === 'string' && puts[puts.length - 1].p_key.length >= 24, JSON.stringify(puts.map((p) => ({ d: p.p_depth, w: p.p_week }))));
  await click(page, '[data-rhythm-dungeon="result"] .mhg-plate:not(.thin)');
  check('無限回廊は今日もう潜れない', await screenIs(page, 'entry-endless') && await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon-start]')?.disabled));
  // アシストモードで遊んだ回は、週間ランキングへ送らず記録も変えない(社長 2026-12-10)
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ daily: { ...s.daily, counts: { ...s.daily.counts, endless: 0 } } })); });
  const putsBefore = puts.length;
  const bestBeforeAssist = await page.evaluate(() => localStorage.getItem('mh_rhythm_dungeon_best_v1'));
  await click(page, '[data-rhythm-dungeon-start]');
  await screenIs(page, 'map');
  await dive(page); await screenIs(page, 'reveal');
  await page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 500000, maxCombo: 50, cleared: true, assist: true, dungeonEndLife: 800 }); });
  await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => (s.run ? { run: { ...s.run, picksLeft: 0, offer: [] } } : null)); });
  await screenIs(page, 'map');
  await click(page, '[data-rhythm-dungeon-retreat]'); await page.getByRole('button', { name: '帰還する', exact: true }).click({ timeout: 8000 }); // 1回確かめる窓(2026-12-22)
  await screenIs(page, 'result');
  await page.waitForTimeout(1500);
  check('アシストを使った無限回廊は週間ランキングへ送らない', puts.length === putsBefore, `${putsBefore} → ${puts.length}`);
  { const bestAfterAssist = await page.evaluate(() => localStorage.getItem('mh_rhythm_dungeon_best_v1')); check('アシストを使った回は記録(mh_rhythm_dungeon_best_v1)を変えない', bestAfterAssist === bestBeforeAssist, `${bestBeforeAssist} → ${bestAfterAssist}`); }
  check('アシストの回は結果にその旨を出す', await page.evaluate(() => /アシストを使った回は記録とランキングに入りません/.test(document.querySelector('[data-rhythm-dungeon="result"]')?.innerText || '')));
  await shot(page, '13-assist-result');
  check('今の自己ベスト(mh_rhythm_best_v1)は書き換えない', (await page.evaluate(() => localStorage.getItem('mh_rhythm_best_v1'))) === bestBefore);
  check('ページのエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  await browser.close();
  console.log(ng ? `NG ${ng} 件` : '全部 OK');
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

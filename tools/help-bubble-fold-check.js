require('./shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// ヘルプ(攻略情報局)の上の助手の吹き出しを「たためる」ことを、実際の画面で確かめる(2026-10-26 開発部 e01・e02)。
//   ① はじめはひらいている ② 上の「たたむ ▲」でたたむと何も出なくなり、mh_bubble_collapsed_v1 に 'help' が入る
//   ③ 読み込み直しても、ヘルプはたたんだまま ④ 上の「💬 ひとこと」を押すとひらき、記録から消える
//   (2026-11-20 r1119-033 窓-06・20: 右上の顔と吹き出しの中の小さな「▴」をやめ、上の言葉のボタン1つで開く・たたむ)
//   ⑤ 横向きの低い画面(844×390・667×375)では、はじめからたたんである(2026-10-27 社長の答え)。押せばひらき、ひらいた吹き出しは2行までに収まる。
//      この向きでは保存(mh_bubble_collapsed_v1)を読み書きしない(縦向きの選びを変えない)
//   ①〜④は縦向き(390×760)で確かめる
//
// 実行: node tools/help-bubble-fold-check.js(配信は tools/serve.py を :8899 で)
const { passTitle } = require('./boot/pass-boot');
const { eventStorySeed } = require('./boot/quiet-boot-seed');
const path = require('path');
const { chromium } = require('playwright');
const { createFakeSupabase } = require(path.join(__dirname, 'playbot', 'lib', 'fake-supabase.js'));

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const KEY = 'mh_bubble_collapsed_v1';
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ' — ' + detail : ''}`); };

const seed = () => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true });
  const sb = createFakeSupabase();
  await ctx.route('**/*', (route) => { const u = route.request().url(); if (/supabase\.co/.test(u)) return sb.handle(route); return route.continue(); });
  await ctx.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  await ctx.addInitScript(seed);
  const page = await ctx.newPage();
  await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
  const fatal = [];
  page.on('pageerror', (e) => fatal.push(e.message));
  const click = (re) => page.evaluate((src) => {
    const r = new RegExp(src);
    // ヘルプの中のボタンを先に探す(2026-11-23 r1119-135: 後ろの画面の吹き出しにも同じ名前の「💬▲▼」が付いたため)
    const hit = (list) => list.find((x) => x.offsetParent !== null && r.test((x.getAttribute('aria-label') || x.innerText || '').replace(/\s+/g, ' ').trim()));
    const b = hit([...document.querySelectorAll('[data-mh-help] button')]) || hit([...document.querySelectorAll('button')]);
    if (b) { b.scrollIntoView({ block: 'center' }); b.click(); return true; }
    return false;
  }, re.source);
  const boot = async () => {
    await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 }).catch(() => {});
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('TAP TO START')); b?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b?.click(); });
    await page.waitForTimeout(2200);
    await passTitle(page, { by: 'pointerdown' });
    await page.waitForTimeout(2200);
    for (let i = 0; i < 12; i++) { if (!(await click(/^(確認|受け取る|閉じる|OK|スキップ|あとで)$/))) break; await page.waitForTimeout(500); }
  };
  const openHelp = async () => { await click(/^設定$/); await page.waitForTimeout(1200); await click(/ヘルプ/); await page.waitForTimeout(1500); };
  // ヘルプの画面の中だけを見る(裏のホームにも助手の吹き出しがある)
  const inHelp = "const root = document.querySelector('[data-mh-help]'); const t = root ? root.querySelector('[data-bubble-text]') : null;";
  const bubbleShown = () => page.evaluate(`(() => { ${inHelp} return !!t; })()`);
  const lines = () => page.evaluate(`(() => { ${inHelp} if (!t) return null; const r = t.getBoundingClientRect(); return Math.round(r.height / (parseFloat(getComputedStyle(t).lineHeight) || 16)); })()`);
  const raw = () => page.evaluate((k) => localStorage.getItem(k), KEY);

  await boot();
  await openHelp();
  check('① ヘルプの吹き出しは、はじめはひらいている', (await bubbleShown()) && (await raw()) === null);
  check('上の「たたむ ▲」を押せる', await click(/ひとことをたたむ/));
  check('吹き出しの中に小さな「▴」は無い', await page.evaluate(() => !document.querySelector('[data-mh-help] [data-bubble-collapse]')));
  await page.waitForTimeout(600);
  check('② たたむと吹き出しが何も出なくなる', !(await bubbleShown()));
  check('② 記録に help が入る', (await raw()) === '{"help":true}', String(await raw()));
  await boot();
  await openHelp();
  check('③ 読み込み直しても、ヘルプはたたんだまま', !(await bubbleShown()));
  check('④ 上の「💬 ひとこと」を押す', await click(/^ひとことを開く$/));
  await page.waitForTimeout(600);
  check('④ ひらくと吹き出しが戻り、記録から消える', (await bubbleShown()) && (await raw()) === '{}', String(await raw()));
  await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, '[1,2]']);
  await boot();
  await openHelp();
  check('壊れた値でも落ちず、ひらいたまま', await bubbleShown());

  // ⑤ 横向きの低い画面: はじめからたたんである。保存は読み書きしない
  for (const [w, h] of [[844, 390], [667, 375]]) {
    await page.evaluate((k) => localStorage.removeItem(k), KEY);
    await page.setViewportSize({ width: w, height: h });
    await boot();
    await openHelp();
    check(`⑤ ${w}×${h}: ヘルプの吹き出しは、はじめからたたんである`, !(await bubbleShown()));
    check(`⑤ ${w}×${h}: 上の「💬 ひとこと」を押せる`, await click(/^ひとことを開く$/));
    await page.waitForTimeout(600);
    const n = await lines();
    check(`⑤ ${w}×${h}: 押すとひらき、本文が2行までに収まる`, (await bubbleShown()) && n !== null && n <= 2, `${n}行`);
    check(`⑤ ${w}×${h}: 保存には何も書かない`, (await raw()) === null, String(await raw()));
    check(`⑤ ${w}×${h}: 吹き出しの中に「▴」は無い`, await page.evaluate(() => !document.querySelector('[data-mh-help] [data-bubble-collapse]')));
    check(`⑤ ${w}×${h}: 上の「たたむ ▲」でたため、保存には何も書かない`, (await click(/^ひとことをたたむ$/)) && (await page.waitForTimeout(600), !(await bubbleShown())) && (await raw()) === null);
  }
  check('画面でエラーが出ていない', fatal.length === 0, fatal.slice(0, 2).join(' | '));

  await browser.close();
  const bad = results.filter((x) => !x).length;
  console.log(bad ? `\n${bad}件のNGがあります` : '\nすべてOK');
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

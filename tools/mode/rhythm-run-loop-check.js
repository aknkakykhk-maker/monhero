require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// モンヒロビートを開いたまま、クイック∞周回が**次の周へ入る**ことを確かめる
// (docs/spec/QUICK_RHYTHM_LINK.md PR6の続き)。
//
//   python3 tools/serve.py を起動した状態で
//   node tools/mode/rhythm-run-loop-check.js
//
// 2026-09-07・ユーザー報告「周回が1周目が終わったあと2周目に入らない」。
// 原因は、次の周へ入る条件が championPresentationComplete(CHAMPION画面の報酬演出が
// 終わったときに立つ)を待っていたこと。モンヒロビートを開いていると画面を描かないので、
// 演出が動かず永久に立たなかった。
//
// ここは1周ぶん(数分)待つので、ほかの検査より時間がかかる。
// それでも「周回が続くか」は連携の土台なので、実際に通しで見る。
const { chromium } = require('playwright');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
// 1周(10WAVE)を待つ時間。×4速のBeginnerなら30秒ほどで1周する。
// 直っていれば2周目に入った時点で終わるので、この上限まで待つのは壊れているときだけ
const LOOP_TIMEOUT_MS = 3 * 60 * 1000;
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };

const seed = () => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト');
  put('mh_breeder_icon', 'Mocchi');
  put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true);
  put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_clears_Beginner', 3);
  put('mh_quick_clears_Beginner', 3);
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const fatal = [];
  page.on('pageerror', (e) => fatal.push(e.message));
  await page.addInitScript(seed);

  const pointerDown = (find) => page.evaluate((f) => {
    const b = f.aria ? document.querySelector(`button[aria-label="${f.aria}"]`)
      : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(f.text));
    if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return !!b;
  }, find);
  const dismissOverlays = async () => {
    for (let i = 0; i < 12; i++) {
      const closed = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK)$/.test((x.innerText || '').trim()));
        if (b) { b.click(); return true; }
        const dialog = document.querySelector('[role="dialog"]');
        if (dialog) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => /^(あとで読む|スキップ|閉じる|とじる|OK)$/.test(lb(x))) || bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; } // 「くわしく」→「バトルへ行く」で別の画面へ移らないよう、閉じる側を先に押す(2026-10-31)
        return false;
      });
      if (!closed) break;
      await page.waitForTimeout(400);
    }
  };
  const bandText = () => page.evaluate(() => {
    const el = document.querySelector('[data-quick-run-progress]');
    return el ? (el.innerText || '').replace(/\s+/g, ' ').trim() : '';
  });
  // 決まった秒数を待って押すと、遅い台では押す物がまだ無くて空振りする。出るまで待って押す(rhythm-run-progress-check と同じ形)
  const pressWhenReady = async (what, find, arg = null) => {
    const ok = await page.waitForFunction(({ src, arg: a }) => {
      const el = new Function('arg', `return (${src})(arg)`)(a);
      if (!el || el.disabled) return false;
      el.click();
      return true;
    }, { src: find.toString(), arg }, { timeout: 30000, polling: 200 }).then(() => true, () => false);
    if (!ok) console.log(`（30秒待っても出なかった: ${what}）`);
    return ok;
  };
  const appears = (selector, timeout = 30000) => page.waitForFunction((q) => !!document.querySelector(q), selector, { timeout }).then(() => true, () => false);
  const button = (pattern) => [(p) => [...document.querySelectorAll('button')].find((x) => new RegExp(p).test((x.innerText || '').replace(/\s+/g, ' ').trim())), pattern];
  // バトルへ移る途中と WAVE の切り替わりの間は AUTO のボタンが無い。その間に読むと「切れた」と見えるので、出ている時に読む。
  // 本当に切れていれば「AUTO ∞」でない表示が読めるか、30秒たっても出てこないので、どちらも落ちる
  const autoLabel = () => page.waitForFunction(() => document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label') || false, null, { timeout: 30000 }).then((h) => h.jsonValue(), () => undefined);
  // AUTO を1回押して、表示が切り替わるまで待つ(切り替わる前にもう1回押すと、∞ を通り過ぎる)
  const pressAuto = async () => {
    const was = await autoLabel();
    await pressWhenReady('AUTO のボタン', () => document.querySelector('button[aria-label^="AUTO"]'));
    await page.waitForFunction((w) => { const now = document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label'); return !!now && now !== w; }, was, { timeout: 15000 }).catch(() => {});
  };

  try {
    await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
    await pointerDown({ text: 'TAP TO START' });
    await appears('button[aria-label="トップ画面へ進む"]');
    await pointerDown({ aria: 'トップ画面へ進む' });
    await appears('button[aria-label="モンヒロバトル"]');
    await page.waitForTimeout(2200);
    await dismissOverlays();

    await pressWhenReady('HOME のモンヒロバトル', () => document.querySelector('button[aria-label="モンヒロバトル"]'));
    // ★クイックは1つ上の入口で選んだ時点で難易度選択へ進んでいる(2026-09-20)。
    //   モード選択のカルーセルには並ばないので、ここでカードを探す必要はない
    await pressWhenReady('入口のクイック', () => document.querySelector('[data-battle-system="systemQuick"]'));
    await pressWhenReady('この難易度で挑戦', ...button('この難易度で挑戦'));
    await pressWhenReady('スエゾーの札', () => [...document.querySelectorAll('article,button')].find((x) => /スエゾー/.test(x.textContent)));
    await pressWhenReady('勇者モンに選ぶ', ...button('勇者モンに選ぶ'));
    await pressWhenReady('間合いのボタン', () => [...document.querySelectorAll('button')].find((x) => /近距離|中距離|零距離|遠距離/.test(x.textContent)));
    await page.waitForTimeout(1300);
    await dismissOverlays();
    await pressWhenReady('新規習得', () => [...document.querySelectorAll('button')].find((x) => /新規習得/.test(x.textContent)));
    await pressWhenReady('習得する', ...button('^習得する$'));
    for (let i = 0; i < 3 && (await autoLabel()) !== 'AUTO ∞'; i++) await pressAuto();
    check('クイックで∞周回を始められる', (await autoLabel()) === 'AUTO ∞', await autoLabel());

    // モンヒロビートへ移り、そのまま1周ぶん待つ
    await pressWhenReady('モンビーへ移るボタン', () => document.querySelector('[data-quick-to-rhythm]'));
    // モンヒロビートは入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-demo-home]'), { timeout: 15000 }).catch(() => {});
    await dismissOverlays();
    check('モンヒロビートへ移れる', await page.evaluate(() => !!document.querySelector('[data-rhythm-demo-home]')));

    // 帯の移り変わりを1秒ごとに記録する。「2周目に入らない」の実際の姿を見るため
    const startedAt = Date.now();
    const trail = [];
    let reached2 = false;
    while (Date.now() - startedAt < LOOP_TIMEOUT_MS) {
      const text = await bandText();
      const last = trail[trail.length - 1];
      if (!last || last.text !== text) trail.push({ at: Math.round((Date.now() - startedAt) / 1000), text });
      if (/2周目/.test(text)) { reached2 = true; break; }
      await page.waitForTimeout(1000);
    }
    const elapsed = Math.round((Date.now() - startedAt) / 1000);
    console.log('--- 帯の移り変わり ---');
    for (const t of trail) console.log(`  ${t.at}秒: ${t.text}`);
    check('モンヒロビートを開いたまま2周目へ入る', reached2, `${elapsed}秒で「${await bandText()}」`);
    check('モンヒロビートにいるあいだ画面が飛ばされない',
      await page.evaluate(() => !!document.querySelector('[data-rhythm-demo-home]')));

    // 2周目に入った状態でバトルへ戻り、∞周回が切れていないことを見る。
    // ★2026-09-13から、曲えらびの「戻る」はHOMEへ抜ける(周回も終える)ようになったので、
    //   バトルへ戻る導線は周回の帯の詳細にある [data-quick-run-progress-back] を使う
    //   (ユーザー指摘「止めないでもホームに戻れて自動的に周回も終わるようにしたい」)。
    await pressWhenReady('周回の帯', () => document.querySelector('[data-quick-run-progress-header] button, [data-quick-run-progress] button'));
    await pressWhenReady('詳細の「バトルへ」', () => document.querySelector('[data-quick-run-progress-back]'));
    // 曲えらびを出てから AUTO を読む
    await page.waitForFunction(() => !document.querySelector('[data-rhythm-demo-home]'), null, { timeout: 30000 }).catch(() => {});
    check('バトルへ戻っても∞周回が切れていない', (await autoLabel()) === 'AUTO ∞', await autoLabel());
    // 戻った少しあとに切れる壊れ方も見る(出た瞬間だけ読むと、切れる前の表示を読んで通ってしまう)
    await page.waitForTimeout(2500);
    const later = await autoLabel();
    check('戻って少したっても∞周回が切れていない', later === 'AUTO ∞', later);

    check('操作中に致命的なJSエラーが出ない', fatal.length === 0, fatal.slice(0, 2).join(' / '));
  } finally {
    await browser.close();
  }

  const ng = results.filter((r) => !r).length;
  console.log(`\n${results.length - ng}/${results.length} 項目OK`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

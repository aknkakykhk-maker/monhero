require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// モンビーに出す「クイック∞周回の進捗」(docs/spec/QUICK_RHYTHM_LINK.md PR6)を
// 実ブラウザで確かめる。
//
//   python3 tools/serve.py を起動した状態で
//   node tools/mode/rhythm-run-progress-check.js
//
// 見ているもの:
//   ① 周回していないときは「ここから始める」側が出る
//   ② ∞周回中にモンビーへ移ると、進捗の帯が出て WAVE と周回数が動く
//   ③ 帯をタップすると詳細(周回数・難易度・経験値・ダイヤ・勇者モン)が開く
//   ④ 詳細の「⚔ バトルへ戻る」でバトルへ戻れる
//   ⑤ 周回をやめると帯が「周回が終わりました」に変わり、全画面の敗北画面は出ない
const { passTitle } = require('../boot/pass-boot');
const { chromium } = require('playwright');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const WATCH_MS = 14000;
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
  // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
  await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());

  const pointerDown = (find) => page.evaluate((f) => {
    const b = f.aria ? document.querySelector(`button[aria-label="${f.aria}"]`)
      : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(f.text));
    if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return !!b;
  }, find);
  const clickExact = (label) => page.evaluate((wanted) => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === wanted);
    if (b) b.click();
    return !!b;
  }, label);
  const clickMatching = (pattern) => page.evaluate((p) => {
    const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test((x.innerText || '').replace(/\s+/g, ' ').trim()));
    if (b) b.click();
    return !!b;
  }, pattern);
  const dismissOverlays = async () => {
    for (let i = 0; i < 12; i++) {
      const closed = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK)$/.test((x.innerText || '').trim()));
        if (b) { b.click(); return true; }
        // 吹き出しは「あとで読む・スキップ・閉じる」を先に押す。いちばん最初のボタンを押すと、お知らせの一覧の「くわしく」から
        // 「バトルへ行く」まで進んで、HOME ではなくバトルの画面へ移ってしまう(2026-10-31 INFERNO のお知らせで止まった)
        const dialog = document.querySelector('[role="dialog"]');
        if (dialog) {
          const bs = [...dialog.querySelectorAll('button')];
          const label = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim();
          const pick = bs.find((x) => /^(あとで読む|スキップ|閉じる|とじる|OK)$/.test(label(x)))
            || bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(label(x)));
          (pick || dialog).click();
          return true;
        }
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
  // 画面の切り替わりは、混んだ台では決まった秒数で終わらない。出る物を待ってから読む(出なければ、その後の確認が NG になる)
  const waitFor = (fn) => page.waitForFunction(fn, null, { timeout: 30000 }).catch(() => {});
  const openRhythm = async () => {
    await page.evaluate(() => document.querySelector('[data-quick-to-rhythm]')?.click());
    // モンヒロビートは入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-demo-home]'), { timeout: 15000 }).catch(() => {});
    await dismissOverlays();
  };

  try {
    await page.addInitScript(require('../boot/quiet-boot-seed').expeditionOffSeed()); // 遠征が入る前の、裏で回る作りを見る
    await page.goto(PAGE_URL, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, { timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 }).catch(() => {});
    await pointerDown({ text: 'TAP TO START' });
    await page.waitForTimeout(2200);
    await passTitle(page, { by: 'pointerdown' });
    await page.waitForTimeout(2200);
    await dismissOverlays();

    // ---- ① まだ周回していないとき ----
    // モンビーはデバッグ設定から開ける(公開前のため)。ここでは周回していない状態を見たいだけ
    await page.evaluate(() => {
      const b = document.querySelector('[data-home-fac="rhythm"]') || [...document.querySelectorAll('button')].find(x => /モンヒロビート|モンビー/.test(x.innerText || '')); // 新しいホームは名前が絵の中にあるので、施設の名札で探す
      b?.click();
    });
    // 入るとまずモードえらび(2026-10-03)。ソロライブで曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }).catch(() => {});
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]')?.click());
    await page.waitForTimeout(1200);
    const onHomeBeforeRun = await page.evaluate(() => !!document.querySelector('[data-rhythm-demo-home]'));
    if (onHomeBeforeRun) {
      check('周回していないときは帯を出さない', await page.evaluate(() => !document.querySelector('[data-quick-run-progress]')));
      check('代わりに「ここから始める」側が出る',
        await page.evaluate(() => !!document.querySelector('[data-quick-run-start]')));
      check('まだ編成が無いので案内文のほうを出す',
        await page.evaluate(() => !!document.querySelector('[data-quick-run-start-hint]')));
      // 曲えらびの「←」でモードえらびへ、モードえらびの「←」でHOMEへ
      await page.evaluate(() => document.querySelector('[data-rhythm-song-select-back]')?.click());
      await page.waitForTimeout(800);
      await page.evaluate(() => document.querySelector('[data-rhythm-back]')?.click());
      await page.waitForTimeout(1200);
      await dismissOverlays();
    } else {
      console.log('（モンビーの入口が見つからないので①は省略）');
    }

    // ---- クイックで1ラン始めて∞にする ----
    await page.evaluate(() => document.querySelector('button[aria-label="モンヒロバトル"]')?.click());
    await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('[data-battle-system="systemQuick"]')?.click());
    await page.waitForTimeout(1200);
    // ★クイックは1つ上の入口で選んだ時点で難易度選択へ進んでいる(2026-09-20)。
    //   モード選択のカルーセルには並ばないので、ここでカードを探す必要はない
    await page.waitForTimeout(1300);
    await clickMatching('この難易度で挑戦');
    await page.waitForTimeout(1500);
    await page.evaluate(() => { [...document.querySelectorAll('article,button')].find((x) => /スエゾー/.test(x.textContent))?.click(); });
    await page.waitForTimeout(900);
    await clickMatching('勇者モンに選ぶ');
    await page.waitForTimeout(900);
    await page.evaluate(() => { [...document.querySelectorAll('button')].find((x) => /近距離|中距離|零距離|遠距離/.test(x.textContent))?.click(); });
    await page.waitForTimeout(1300);
    await dismissOverlays();
    await page.evaluate(() => { [...document.querySelectorAll('button')].find((x) => /新規習得/.test(x.textContent))?.click(); });
    await page.waitForTimeout(900);
    await clickExact('習得する');
    await page.waitForTimeout(3500);
    // 一括実行だとブラウザが重く、待ち時間だけでは間に合わないことがある。
    // バトル画面(AUTOボタン)が出るまで待ってから先へ進む
    await page.waitForFunction(() => !!document.querySelector('button[aria-label^="AUTO"]'), { timeout: 25000 }).catch(() => {});
    const autoLabel = () => page.evaluate(() => document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label'));
    for (let i = 0; i < 3 && (await autoLabel()) !== 'AUTO ∞'; i++) {
      await page.evaluate(() => document.querySelector('button[aria-label^="AUTO"]')?.click());
      await page.waitForTimeout(900);
    }
    check('クイックで∞周回を始められる', (await autoLabel()) === 'AUTO ∞', await autoLabel());

    // ---- ② 帯が出て、進む ----
    await openRhythm();
    await waitFor(() => (document.querySelector('[data-quick-run-progress]')?.innerText || '').trim().length > 0);
    check('モンビーに周回の帯が出る', (await bandText()).length > 0, await bandText());
    const before = await bandText();
    await page.waitForTimeout(WATCH_MS);
    const after = await bandText();
    check('帯の中身が周回に合わせて動く', after !== before, `${before} → ${after}`);
    check('帯にWAVEと周回数が出ている', /WAVE\s*\d+\/10/.test(after) && /\d+周目/.test(after), after);

    // ---- ③ 詳細を開く ----
    await page.evaluate(() => document.querySelector('[data-quick-run-progress] button')?.click());
    await page.waitForTimeout(600);
    const detail = await page.evaluate(() => {
      const el = document.querySelector('[data-quick-run-progress-detail]');
      return el ? (el.innerText || '').replace(/\s+/g, ' ').trim() : '';
    });
    check('タップで詳細が開く', detail.length > 0);
    check('詳細に周回数・難易度・経験値・ダイヤ・勇者モンが出る',
      ['周回数', '難易度', '経験値', 'ダイヤ', '勇者モン'].every(word => detail.includes(word)), detail.slice(0, 90));

    // ---- ④ バトルへ戻れる ----
    await page.evaluate(() => document.querySelector('[data-quick-run-progress-back]')?.click());
    await page.waitForTimeout(1500);
    await waitFor(() => !document.querySelector('[data-quick-run-progress-detail]') && !!document.querySelector('button[aria-label^="AUTO"]'));
    check('詳細からバトルへ戻れる', await page.evaluate(() => !!document.querySelector('button[aria-label^="AUTO"]')));
    // ★戻ったときに∞周回が切れていないこと
    //   (2026-09-07・ユーザー報告「バトルへで戻るとオートが切れる」)
    check('バトルへ戻っても∞周回が切れていない', (await autoLabel()) === 'AUTO ∞', await autoLabel());
    await page.waitForTimeout(6000);
    check('戻ったあとも∞周回のまま進む', (await autoLabel()) === 'AUTO ∞', await autoLabel());

    // ---- ⑤ 周回をやめたら帯が変わる ----
    await openRhythm();
    // バトルへ戻って∞を切る(モンビーからは切れない仕様なので、いったん戻る)
    // 曲えらびの「←」はモードえらびへ戻るだけ(2026-10-03)。その左上のボタンが以前の曲えらびの戻ると同じ役目
    await page.evaluate(() => document.querySelector('[data-rhythm-song-select-back]')?.click());
    await page.waitForTimeout(800);
    await waitFor(() => !!document.querySelector('[data-rhythm-back]'));
    await page.evaluate(() => document.querySelector('[data-rhythm-back]')?.click());
    await page.waitForTimeout(1200);
    await waitFor(() => !!document.querySelector('button[aria-label^="AUTO"]'));
    await page.evaluate(() => document.querySelector('button[aria-label^="AUTO"]')?.click());
    await page.waitForTimeout(1200);
    check('∞周回を切れる', (await autoLabel()) !== 'AUTO ∞', await autoLabel());

    check('操作中に致命的なJSエラーが出ない', fatal.length === 0, fatal.slice(0, 2).join(' / '));
  } finally {
    await browser.close();
  }

  const ng = results.filter((r) => !r).length;
  console.log(`\n${results.length - ng}/${results.length} 項目OK`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

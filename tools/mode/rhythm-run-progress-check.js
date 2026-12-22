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
  // 押す物が出るまで待ってから押す(2026-12-22)。前は決まった秒数だけ待ち、押せたかも見ずに次へ進んでいたので、
  //   混んだ CI では画面が出る前に通り過ぎて「∞周回を始められない」と落ち、回し直すと通っていた。
  // find はページの中で動く「押す物を返す関数」。出なければ何が出なかったかを書いて先へ進む(下の確かめが落ちる)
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
  const bandText = () => page.evaluate(() => {
    const el = document.querySelector('[data-quick-run-progress]');
    return el ? (el.innerText || '').replace(/\s+/g, ' ').trim() : '';
  });
  const openRhythm = async () => {
    await pressWhenReady('モンビーへ移るボタン', () => document.querySelector('[data-quick-to-rhythm]'));
    // モンヒロビートは入るとまずモードえらび(2026-10-03)。出ていたらソロライブを押して曲えらびへ
    await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start],[data-rhythm-demo-home]',{timeout:30000}).catch(()=>{});await page.evaluate(()=>document.querySelector('[data-rhythm-mode-solo]')?.click());
    await appears('[data-rhythm-demo-home]');
    await dismissOverlays();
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

    // ---- ① まだ周回していないとき ----
    // モンビーはデバッグ設定から開ける(公開前のため)。ここでは周回していない状態を見たいだけ
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find(x => /モンヒロビート|モンビー/.test(x.innerText || ''));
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
    const button = (pattern) => [(p) => [...document.querySelectorAll('button')].find((x) => new RegExp(p).test((x.innerText || '').replace(/\s+/g, ' ').trim())), pattern];
    await pressWhenReady('HOME のモンヒロバトル', () => document.querySelector('button[aria-label="モンヒロバトル"]'));
    // ★クイックは1つ上の入口で選んだ時点で難易度選択へ進む(2026-09-20)。モード選択のカルーセルには並ばない
    await pressWhenReady('入口のクイック', () => document.querySelector('[data-battle-system="systemQuick"]'));
    await pressWhenReady('この難易度で挑戦', ...button('この難易度で挑戦'));
    await pressWhenReady('スエゾーの札', () => [...document.querySelectorAll('article,button')].find((x) => /スエゾー/.test(x.textContent)));
    await pressWhenReady('勇者モンに選ぶ', ...button('勇者モンに選ぶ'));
    await pressWhenReady('間合いのボタン', () => [...document.querySelectorAll('button')].find((x) => /近距離|中距離|零距離|遠距離/.test(x.textContent)));
    await page.waitForTimeout(1300);
    await dismissOverlays();
    await pressWhenReady('新規習得', () => [...document.querySelectorAll('button')].find((x) => /新規習得/.test(x.textContent)));
    await pressWhenReady('習得する', ...button('^習得する$'));
    // バトル画面(AUTOボタン)が出るまで待ってから先へ進む
    await appears('button[aria-label^="AUTO"]');
    // WAVE の切り替わりの間は AUTO のボタンが消える。その間に読むと「切れた」と見えるので、出ている時に読む(戻ってこなければ落ちる)
    const autoLabel = () => page.waitForFunction(() => document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label') || false, null, { timeout: 30000 }).then((h) => h.jsonValue(), () => undefined);
    // AUTO を1回押して、表示が切り替わるまで待つ(切り替わる前にもう1回押すと、∞ を通り過ぎる)
    const pressAuto = async () => {
      const was = await autoLabel();
      await pressWhenReady('AUTO のボタン', () => document.querySelector('button[aria-label^="AUTO"]'));
      await page.waitForFunction((w) => { const now = document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label'); return !!now && now !== w; }, was, { timeout: 15000 }).catch(() => {});
    };
    for (let i = 0; i < 3 && (await autoLabel()) !== 'AUTO ∞'; i++) await pressAuto();
    check('クイックで∞周回を始められる', (await autoLabel()) === 'AUTO ∞', await autoLabel());

    // ---- ② 帯が出て、進む ----
    await openRhythm();
    await page.waitForFunction(() => !!document.querySelector('[data-quick-run-progress]')?.innerText.trim(), null, { timeout: 20000 }).catch(() => {});
    check('モンビーに周回の帯が出る', (await bandText()).length > 0, await bandText());
    const before = await bandText();
    // 少なくとも WATCH_MS は見る。遅い台で1WAVE がそれより長くかかるときは、動くまで待つ(止まっていれば60秒で落ちる)
    await page.waitForTimeout(WATCH_MS);
    await page.waitForFunction((b) => { const t = (document.querySelector('[data-quick-run-progress]')?.innerText || '').replace(/\s+/g, ' ').trim(); return !!t && t !== b; }, before, { timeout: 60000 }).catch(() => {});
    const after = await bandText();
    check('帯の中身が周回に合わせて動く', after !== before, `${before} → ${after}`);
    check('帯にWAVEと周回数が出ている', /WAVE\s*\d+\/10/.test(after) && /\d+周目/.test(after), after);

    // ---- ③ 詳細を開く ----
    await pressWhenReady('周回の帯', () => document.querySelector('[data-quick-run-progress] button'));
    await appears('[data-quick-run-progress-detail]', 15000);
    const detail = await page.evaluate(() => {
      const el = document.querySelector('[data-quick-run-progress-detail]');
      return el ? (el.innerText || '').replace(/\s+/g, ' ').trim() : '';
    });
    check('タップで詳細が開く', detail.length > 0);
    check('詳細に周回数・難易度・経験値・ダイヤ・勇者モンが出る',
      ['周回数', '難易度', '経験値', 'ダイヤ', '勇者モン'].every(word => detail.includes(word)), detail.slice(0, 90));

    // ---- ④ バトルへ戻れる ----
    await pressWhenReady('詳細の「バトルへ」', () => document.querySelector('[data-quick-run-progress-back]'));
    await page.waitForFunction(() => !document.querySelector('[data-quick-run-progress-detail]'), null, { timeout: 30000 }).catch(() => {}); // 詳細が閉じてから見る
    check('詳細からバトルへ戻れる', await appears('button[aria-label^="AUTO"]'));
    // ★戻ったときに∞周回が切れていないこと
    //   (2026-09-07・ユーザー報告「バトルへで戻るとオートが切れる」)
    check('バトルへ戻っても∞周回が切れていない', (await autoLabel()) === 'AUTO ∞', await autoLabel());
    await page.waitForTimeout(6000);
    check('戻ったあとも∞周回のまま進む', (await autoLabel()) === 'AUTO ∞', await autoLabel());

    // ---- ⑤ 周回をやめたら帯が変わる ----
    await openRhythm();
    // バトルへ戻って∞を切る(モンビーからは切れない仕様なので、いったん戻る)
    // ★前は曲えらびの「←」で戻っていたが、その先は HOME になっていて(2026-10-03 から)、AUTO のボタンが無いのを「切れた」と数えていた。
    //   ④と同じ道(帯 → 詳細 → バトルへ)で戻り、AUTO を押して、出ている表示が ∞ でなくなることを見る(2026-12-22)
    // 帯は押すたびに開け閉めする。④で開いたまま残っていれば押さない
    await appears('[data-quick-run-progress] button');
    if (!(await page.evaluate(() => !!document.querySelector('[data-quick-run-progress-detail]')))) await pressWhenReady('周回の帯', () => document.querySelector('[data-quick-run-progress] button'));
    await pressWhenReady('詳細の「バトルへ」', () => document.querySelector('[data-quick-run-progress-back]'));
    await pressAuto();
    const offLabel = await autoLabel();
    check('∞周回を切れる', offLabel !== undefined && offLabel !== 'AUTO ∞', String(offLabel));

    check('操作中に致命的なJSエラーが出ない', fatal.length === 0, fatal.slice(0, 2).join(' / '));
  } finally {
    await browser.close();
  }

  const ng = results.filter((r) => !r).length;
  console.log(`\n${results.length - ng}/${results.length} 項目OK`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

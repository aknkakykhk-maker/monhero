require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
const { passTitle, waitTitle } = require('../boot/pass-boot');
const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 通常合体と「限界突破して合体」が、実ブラウザで同じ演出を最後まで表示することを確認する。
const fs = require('fs');
const path = require('path');
const { eventStorySeed } = require('../boot/quiet-boot-seed'); // お話の既読は本体から読んだ共通の種で入れる(手で書き写さない)
const { chromium } = require('playwright');

const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const outDir = path.join(TOOLS_DIR, 'out');
fs.mkdirSync(outDir, { recursive: true });

const scenarios = [
  { name: 'normal', breakthrough: false, mainXp: 0, subXp: 150 },
  { name: 'breakthrough', breakthrough: true, mainXp: 999999, subXp: 150 },
];

const run = async (browser, scenario) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ mainXp, subXp }) => {
    const put = (key, value) => localStorage.setItem(key, JSON.stringify(value));
    const makeMasu = (id, baseId, name, bondXp, colors) => ({
      id, baseId, name, bondXp, colors, levelCap: 30, rebirthCount: 0,
      distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'],
      statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 },
      inheritedUniques: [], fusionHistory: [], createdAt: Date.now(),
    });
    put('mh_breeder_name', '合体演出テスト');
    put('mh_breeder_icon', 'Mocchi');
    // 名前とアイコンが両方そろっていないと「はじめての設定」からやり直しになる(60-app.jsx の wasOnboarded 判定)。
    // mh_intro_done は実装がもう読まない古いキーなので、いまのキーで既存プレイヤーの印を付ける
    put('mh_onboarded', true);
    put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true);
    put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_kiki_intro_seen_v1', true);
    put('mh_momosuke_intro_seen_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true);
    put('mh_inherited_unique_level_compensation_pending_v1', false);
    // 仕込んだ子は Lv30 上限で絆経験値が上限を超えているので、起動時の一度きりの「Lv30上限補償」のお知らせが出る。
    // 出る時機しだいで合体の結果に重なり、「閉じる」がそちらに当たって止まっていた。お知らせは見た扱いにしておく
    put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    put('mh_gold', 999999);
    put('mh_owned_items', { rainbow_psyche: 9999 });
    put('mh_masu_mons', [
      makeMasu('fusion-main', 'Mocchi', '主・染色モッチー', mainXp, ['blue', 'red', 'green']),
      makeMasu('fusion-sub', 'Suezo', '副・染色スエゾー', subXp, ['red', 'blue', 'yellow']),
      makeMasu('fusion-next-sub', 'Golem', '次の副・ゴーレム', 50, ['green', 'yellow', 'blue']),
    ]);
  }, scenario);
  // お話・紹介の既読は共通の種で、手で書いた seed のあとに入れる(新しいお話が増えても先に流れない)
  await page.addInitScript(eventStorySeed());
  await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
  const pointerDown = selector => page.evaluate(sel => {
    const node = document.querySelector(sel);
    if (node) node.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    return !!node;
  }, selector);
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), { timeout: 40000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click();
  // 事前ロードの次はタイトル画面。HOMEへ進むボタンは文字を持たず、onPointerDown でしか動かない
  await waitTitle(page, { timeout: 40000 });
  await passTitle(page, { by: 'pointerdown' });
  await page.waitForTimeout(2500);
  // ログインボーナス・お知らせがHOMEに重なることがあるので閉じておく
  for (let i = 0; i < 8; i++) {
    const closed = await page.evaluate(() => {
      const node = [...document.querySelectorAll('button')].find(x => /受け取|閉じる|あとで|スキップ/.test(x.textContent || ''));
      if (node) node.click();
      return !!node;
    });
    if (!closed) break;
    await page.waitForTimeout(500);
  }
  await page.waitForFunction(() => !!document.querySelector('button[aria-label="神殿"]'), { timeout: 40000 });

  const clickButton = async pattern => {
    const clicked = await page.evaluate(source => {
      const rx = new RegExp(source);
      // 神殿のボタンは「合体」の下に説明を添える形(templeLink)になった。全文か、1行目(名前)のどちらかが合えば押す
      const button = [...document.querySelectorAll('button')].find(node => {
        const text = node.innerText || '';
        return rx.test(text.replace(/\s+/g, ' ')) || rx.test((text.split('\n')[0] || '').trim());
      });
      if (!button) return false;
      button.click();
      return true;
    }, pattern.source);
    if (!clicked) throw new Error(`ボタンが見つかりません: ${pattern}`);
    await page.waitForTimeout(100);
  };

  await clickButton(/神殿/);
  await clickButton(/^合体$/);
  await clickButton(/主・染色モッチー/);
  await clickButton(/副・染色スエゾー/);
  await clickButton(/副1体で確認へ/);
  await page.waitForFunction(() => document.body.innerText.includes('合体の確認'));

  // 儀式の見張りは、合体を押す前から始める(押した後に始めると、混んだ台では「離れて出た所」のコマを見逃す・2026-12-26)。
  // 儀式はコマの時刻だけで進むので、コマが何百ミリ秒も空いた時は1コマで40ミリ秒までしか進めない(途中の形が、必ず1度は画面に出る)
  await page.evaluate(() => {
    const raf = window.requestAnimationFrame.bind(window); let last = 0, clock = 0, seenAt = -1;
    window.requestAnimationFrame = (fn) => raf((now) => { if (now !== seenAt) { clock = last ? clock + Math.min(40, now - last) : now; last = now; seenAt = now; } fn(clock); });
    window.__riteSeen = new Promise((resolve) => {
      let host = null; const at = (n) => host.querySelector(`[data-rite="${n}"]`), t0 = performance.now();
      const o = { left: false, right: false, dyed: [0, 0], apart: 0, near: 1e9, subGone: false, flash: 0, ready: '' };
      const dyed = (el) => [...el.querySelectorAll('img')].filter((img) => /^(data|blob):/.test(img.getAttribute('src') || '')).length;
      const step = () => {
        host = host || document.querySelector('[data-mh-rite="fusion"]');
        if (!host) { if (performance.now() - t0 > 40000) resolve(null); else requestAnimationFrame(step); return; }
        const mon = at('mon'), sub = at('sub'), f = at('flash');
        if (mon && sub && f) {
          const a = mon.getBoundingClientRect(), b = sub.getBoundingClientRect(), oa = Number(getComputedStyle(mon).opacity), ob = Number(getComputedStyle(sub).opacity);
          const gap = Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2);
          if (oa > .5 && a.width > 20) o.left = true;
          if (ob > .5 && b.width > 20) o.right = true;
          if (oa > .5 && ob > .5) { o.apart = Math.max(o.apart, gap); o.near = Math.min(o.near, gap); }
          if (o.right && ob < .05) o.subGone = true;
          o.dyed = [Math.max(o.dyed[0], dyed(mon)), Math.max(o.dyed[1], dyed(sub))];
          o.flash = Math.max(o.flash, Number(getComputedStyle(f).opacity) || 0);
        }
        o.ready = host.getAttribute('data-ready') || '';
        // 「閉じる」が押せるようになったら終わり(「合体完了！」の字は、光る前から見えない形で置いてある)
        const end = [...host.querySelectorAll('button')].some((b) => (b.innerText || '').trim() === '閉じる' && !b.disabled);
        if (end || performance.now() - t0 > 60000) resolve({ ...o, end }); else requestAnimationFrame(step);
      };
      step();
    });
  });
  const action = scenario.breakthrough ? /限界突破 .*して合体/ : scenario.name === 'normal' ? /合体する|通常合体/ : /通常合体/;
  await clickButton(action);

  // 新しい見た目(公開の印が入)では、儀式の部品(43-rite-fx.jsx の RefreshRite・data-mh-rite="fusion")が、コマごとに位置と濃さを書いて動かす。
  // CSS の動きの名前が無いので、同じ事(2体が出る・染めた絵が両方に出る・2体が重なって1つになる・光る)を、毎コマの値で見る
  await page.waitForFunction(() => document.querySelector('[data-mh-rite="fusion"]') || [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionSlideInLeft'));
  let phase1, merge, flash;
  if (await page.evaluate(() => !!document.querySelector('[data-mh-rite="fusion"]'))) {
    const seen = await page.evaluate(() => window.__riteSeen);
    console.log(`INFO 新しい儀式 ${JSON.stringify(seen)}`);
    phase1 = { left: seen.left, right: seen.right, dyedImages: seen.dyed[0] + seen.dyed[1], dyedPerSide: seen.dyed };
    merge = seen.ready === '1' && seen.end && seen.apart > 30 && seen.near < seen.apart * .95 && seen.subGone; // 離れて出た2体が寄り、副が主に吸い込まれて消える
    flash = seen.flash > .1; // 弾ける瞬間の白い光(0.42 から 0.24秒で消える)
    await page.screenshot({ path: path.join(outDir, `fusion-${scenario.name}-flash.png`) });
  } else {
  await page.waitForFunction(() => [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionSlideInLeft'));
  // 左右からのスライドは、染めた絵を待つ前に測る(待っているあいだに次の「揺れ」の段へ進むため)
  const slideSeen = await page.evaluate(() => ({
    left: [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionSlideInLeft'),
    right: [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionSlideInRight'),
  }));
  // 染めた絵は裏の作業で作って1枚に焼く(2026-10-13)ので、スライドが始まった瞬間にはまだ届いていない(測ると0〜0.5秒かかる)。
  // 届く前に数えると、色が出ているのに0枚になる。両方の子に届くまで最大4秒待つ(届かなければ下の数で落ちる)
  const dyeWaitStart = Date.now();
  const dyeArrived = await page.waitForFunction(() => {
    // スライド(0.7秒)のあとの「合体の揺れ」の段も同じ2体の絵なので、どちらの段でも数える
    const sides = [...document.querySelectorAll('*')].filter(node => /^(fusionSlideIn(Left|Right)|fusionMergeShake)$/.test(getComputedStyle(node).animationName));
    return sides.length >= 2 && sides.every(node => [...node.querySelectorAll('img')].some(img => /^(data|blob):/.test(img.getAttribute('src') || '')));
  }, null, { timeout: 4000 }).then(() => true).catch(() => false);
  console.log(`INFO 染めた層が両方に届くまで ${Date.now() - dyeWaitStart}ms (${dyeArrived ? '届いた' : '4秒で届かない'})`);
  phase1 = await page.evaluate((slide) => ({
    ...slide,
    // ★染めた絵の数え方。以前は DOM の <canvas> を数えていたが、DyedMonsterImage は
    //   canvas を画面に出さず、染め直した層を data URL の <img> にして元絵へ重ねる作り
    //   (15-dye-and-art.jsx)。canvas は作る過程で使うだけなので、数えると常に0になる。
    //   スライドインしている2体の中で「重ねられた層」を数える形にした(直接的で、より厳しい)
    // ★2026-10-13 から、染め直した層は裏の作業で作って blob: のURLで渡す(dataURL の読み解きで画面が止まったため。
    //   15-dye-and-art.jsx の _isDyeBlobUrl)。作れない端末では今までどおり data: になる。どちらも数える
    dyedImages: [...document.querySelectorAll('*')]
      .filter(node => /^(fusionSlideIn(Left|Right)|fusionMergeShake)$/.test(getComputedStyle(node).animationName))
      .reduce((sum, node) => sum + [...node.querySelectorAll('img')]
        .filter(img => /^(data|blob):/.test(img.getAttribute('src') || '')).length, 0),
    dyedPerSide: [...document.querySelectorAll('*')]
      .filter(node => /^(fusionSlideIn(Left|Right)|fusionMergeShake)$/.test(getComputedStyle(node).animationName))
      .map(node => [...node.querySelectorAll('img')].filter(img => /^(data|blob):/.test(img.getAttribute('src') || '')).length),
  }), slideSeen);
  await page.screenshot({ path: path.join(outDir, `fusion-${scenario.name}-slide.png`) });
  await page.waitForFunction(() => [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionMergeShake'));
  merge = await page.evaluate(() => [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionMergeShake'));
  await page.waitForFunction(() => [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionFlashBurst'));
  flash = await page.evaluate(() => [...document.querySelectorAll('*')].some(node => getComputedStyle(node).animationName === 'fusionFlashBurst'));
  await page.screenshot({ path: path.join(outDir, `fusion-${scenario.name}-flash.png`) });
  }
  await page.waitForFunction(() => document.body.innerText.includes('合体完了！'), { timeout: 5000 });
  const result = await page.evaluate(() => document.body.innerText.includes('合体完了！'));
  // 結果の「閉じる」は、結果の画面が出た直後は効かないことがある(押しても画面が変わらず止まった)。変わるまで押し直す
  for (let i = 0; i < 5; i++) {
    await clickButton(/^閉じる$/);
    const back = await page.waitForFunction(() => document.body.innerText.includes('合体・副を選ぶ'), null, { timeout: 2000 }).then(() => true).catch(() => false);
    if (back) break;
  }
  await page.waitForFunction(() => document.body.innerText.includes('合体・副を選ぶ'), null, { timeout: 15000 }).catch(async (e) => {
    console.log('止まった画面', (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, ' ').slice(0, 400));
    await page.screenshot({ path: path.join(outDir, `fusion-${scenario.name}-stuck.png`) });
    throw e;
  });
  const continued = await page.evaluate(() => ({
    onSubSelection: document.body.innerText.includes('合体・副を選ぶ'),
    mainSelected: document.body.innerText.includes('「主・染色モッチー」に絆経験値を渡す'),
    consumedSubAbsent: !document.body.innerText.includes('副・染色スエゾー')
      && !JSON.parse(localStorage.getItem('mh_masu_mons') || '[]').some(masu => masu.id === 'fusion-sub'),
    nextSubVisible: document.body.innerText.includes('次の副・ゴーレム'),
  }));
  await page.screenshot({ path: path.join(outDir, `fusion-${scenario.name}-continued.png`) });
  await clickButton(/次の副・ゴーレム/);
  await clickButton(/副1体で確認へ/);
  const nextFusionReady = await page.waitForFunction(() => document.body.innerText.includes('合体の確認')).then(() => true);
  await page.close();
  if (errors.length || !phase1.left || !phase1.right || phase1.dyedImages < 2 || phase1.dyedPerSide.some(n => n < 1) || !merge || !flash || !result || Object.values(continued).some(value => !value) || !nextFusionReady) {
    throw new Error(JSON.stringify({ errors, phase1, merge, flash, result, continued, nextFusionReady }));
  }
  console.log(`OK: ${scenario.breakthrough ? '限界突破して合体' : '通常合体'} — animation / result / return with main selected / next sub ready`);
};

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    for (const scenario of scenarios) await run(browser, scenario);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });

const { passTitle } = require('../boot/pass-boot');
const { pickProParty } = require('./lib/pro-party-pick');
const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// バトル画面で「文字が文字の上に乗っていないか」を、実際のブラウザで測る。
//
//   node tools/battle/battle-text-cover-check.js
//
// 【なぜ道具にするか】
// 重なっても例外は出ない。実機で遊んで目で見つけるまで分からないのに、同じ形で何度も起きている。
//   2026-09-22 ユーザー指摘「1番の枠だけ名前が予想ダメージのバッジに隠れる」
//   2026-09-22 ユーザー指摘「表示が被ってて見えない」「こういうとこが多い」
// どちらも原因は同じで、**別々の札を「上からの距離」で避けていた**こと。
//   ・合計DMG は舞台の下から78%の位置へ浮かせていた → 枠の高さが変わると枠の名前へ乗る
//     (タクティクスはパーティのライフ帯が無いぶん枠が上がるので、必ず乗る)
//   ・枠の中の札は top-0 / top-[18px] / top-[21px] で避けていた → 札が2枚になる、
//     連撃で内訳が2行になる、といった「増える」場面で必ず重なる
// 決まった位置で避けるのをやめ、**縦積み・横並びで場所を分ける**形へ直した。
// この道具は、その形が崩れていないかを座標で見張る。
//
// 【測り方】
// ① タクティクスプロのバトルを実際に立ち上げる(既存モードと同じ経路を通る)
// ② 「自分で文字を持っている要素」だけを集め、総当たりで矩形の重なりを見る
//    入れ物どうしの重なりは数えない(親子・祖先は除く)。重なりが小さいほうの面積の
//    20%を超えたら「読めない」とみなす
// ③ カードを置く前・置いたあと・2枚目を置いたあと、と場面を変えて測る
//    (重なりは「増えたとき」に出るので、1場面だけ見ても意味がない)
//
// 【わざと重ねているもの】
// ・使えないカードの赤い札(枚数上限など)は、カードの絵の上に出す。絵は絵なので読めなくてよい。
//   文字の上には出ないことだけを見たいので、絵(data-decoration)との組は数えない。
//   カードの絵の段階の札(I・II・III。data-card-art-roman)も絵の一部として数えない(2026-10-22。引いたカードに段階の札があると
//   「I」と「枚数上限」が重なるとして落ち、引いたカードしだいで落ちたり通ったりしていた)
// ・固有技セットのオーラの⚡も飾り。重ね順は文字より下にしてあり、同じく数えない。
const http = require('http');
const path = require('path');
const fs = require('fs');

const root = path.resolve(TOOLS_DIR, '..');
const PORT = 8993;
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json',
  '.css':'text/css', '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp',
  '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.ico':'image/x-icon' };

const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); res.end('not found'); return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// ページの中で走らせる「重なり探し」。ここだけは本体の都合を知らない汎用の測り方にしてある
const OVERLAP_FN = () => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const st = getComputedStyle(el);
    return r.width > 2 && r.height > 2 && st.visibility !== 'hidden' && st.display !== 'none'
      && Number(st.opacity) > 0.05 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const leaves = [...document.querySelectorAll('*')].filter((el) => {
    if (!visible(el)) return false;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join('');
    return own.length > 0;
  }).map((el) => ({ el, r: el.getBoundingClientRect(), t: el.textContent.trim().slice(0, 16),
    // 行動カードの絵の段階の札(I・II・III・2026-10-15 のカードの絵)もカードの絵の一部。印は data-card-art-roman
    // (data-decoration を付けると、タクティクスの見た目の CSS が絵の部品へ金の枠を付けてしまうので、別の印のまま見る)
    icon: !!el.closest('[data-decoration],[data-card-art-roman]') }));
  const out = [];
  for (let i = 0; i < leaves.length; i += 1) {
    for (let j = i + 1; j < leaves.length; j += 1) {
      const A = leaves[i]; const B = leaves[j];
      if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
      // わざと絵の上へ出している札は数えない(絵は読むものではない)
      if (A.icon || B.icon) continue;
      const w = Math.min(A.r.right, B.r.right) - Math.max(A.r.left, B.r.left);
      const h = Math.min(A.r.bottom, B.r.bottom) - Math.max(A.r.top, B.r.top);
      if (w <= 1 || h <= 1) continue;
      const area = w * h;
      const small = Math.min(A.r.width * A.r.height, B.r.width * B.r.height);
      if (area / small < 0.2) continue;
      out.push(`「${A.t}」と「${B.t}」が ${Math.round((area / small) * 100)}% 重なる`);
    }
  }
  return out;
};

(async () => {
  let playwright;
  try { playwright = require('playwright'); }
  catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }

  const server = await serve();
  const errors = [];
  let browser;
  try {
    browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      localStorage.setItem('mh_breeder_name', JSON.stringify('検査ブリーダー'));
      localStorage.setItem('mh_breeder_icon', JSON.stringify('🐣'));
      localStorage.setItem('mh_onboarded', JSON.stringify(true));
      localStorage.setItem('mh_tutorial_seen_v1', JSON.stringify(true));
      localStorage.setItem('mh_battle_tutorial_seen_v1', JSON.stringify(true));
      localStorage.setItem('mh_battle_tutorial_guide_shown_v1', JSON.stringify(true));
      localStorage.setItem('mh_masu_migrated', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_v1', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_pending_v1', JSON.stringify(false));
    });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i += 1) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-battle-mode]').first().waitFor({ timeout: 15000 });
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll('[data-battle-mode="tacticsPro"]')];
      const card = cards[Math.floor(cards.length / 2)] || cards[0];
      const b = [...card.querySelectorAll('button')].find((x) => x.textContent.includes('難易度を選ぶ'));
      if (b && !b.disabled) b.click();
    });
    await page.waitForTimeout(1500);
    await page.evaluate(() => {
      const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('この難易度で挑戦') && !x.disabled);
      if (b) b.click();
    });
    await page.waitForTimeout(1500);
    // 勇者モン → 配置 → 供モン候補5体 → アシストカード、とたどってバトルまで進める。
    // ★押すものは「その画面にしか無いもの」で選ぶ。とりあえず押せるものを押すと、
    //   戻るボタンを踏んで難易度選択まで戻ってしまう
    // 2026-10-19 から、プロモードの編成は「枠へ入れる → 勇者モンを選ぶ」(ProPartyPicker)。一覧の先頭の子を勇者モンにして抜ける
    if (await page.locator('[data-pro-party]').count()) {
      const first = await page.evaluate(() => { const b = document.querySelector('[data-pro-pick-scroll] button[aria-label$="を見る"]'); return b ? b.getAttribute('aria-label').replace(/を見る$/, '') : null; });
      const proPickError = first ? await pickProParty(page, first) : 'プロモードの一覧が空';
      if (proPickError) console.log(`INFO ${proPickError}`);
    }
    await page.evaluate(() => { window.__pick = 0; window.__change = 1; });
    for (let i = 0; i < 40; i += 1) {
      const state = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
      if (/WAVE 1\/10/.test(state)) break;
      const step = await page.evaluate(() => {
        const live = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled);
        const pick = (re) => live.find((x) => re.test(x.textContent.trim()));
        const go = pick(/出撃|バトル開始|この編成で|この子で挑む|供モン\d*にする|(?:始|はじ)める|^決定$|^確定$/); if (go) { go.click(); return 'go'; }
        const confirm = pick(/^(習得する|強化する)$/); if (confirm) { confirm.click(); return 'confirm'; }
        const teaching = pick(/新規習得|強化後/); if (teaching) { teaching.click(); return 'teach'; }
        const slot = pick(/^(零|近|中|遠)距離/); if (slot) { slot.click(); return 'slot'; }
        const mons = live.filter((x) => /ライフ\s*\d+ちから|総合力/.test(x.textContent) && x.textContent.trim() !== '詳細を見る');
        if (mons.length) { const m = mons[Math.min(window.__pick, mons.length - 1)]; window.__pick += 1; m.click(); return 'mon'; }
        const changes = live.filter((x) => x.textContent.trim() === '変更');
        if (changes.length) { const c = changes[Math.min(window.__change, changes.length - 1)]; window.__change += 1; c.click(); return 'change'; }
        return null;
      });
      if (!step) break;
      await page.waitForTimeout(1000);
    }
    const inBattle = await page.evaluate(() => /WAVE 1\/10/.test(document.body.innerText));
    check('タクティクスのバトルが立ち上がる', inBattle);
    if (!inBattle) { console.log(`\n${failed}件のNGがあります`); await browser.close(); server.close(); process.exit(1); }

    // カードの詳細パネルは開いたままだと舞台を覆うので、測る前に必ず閉じる
    const closeDetail = async () => {
      // タクティクスの EXスキルの説明のシート(2026-09-23 公開)は、枠を押すと開く。画面全体にかぶさる別の層なので、
      // 開いたままだと後ろのバトル画面の文字と「重なる」と数えてしまう。測る前に「閉じる」で閉じる
      await page.evaluate(() => {
        const sheet = document.querySelector('[data-tactics-ex-panel]'); // 窓の作り(class)が変わっても見つかるよう、名札で探す(2026-12-27)
        const close = sheet && [...sheet.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === '閉じる');
        if (close) close.click();
      });
      await page.waitForTimeout(300);
      // 閉じられていないと、窓の下の字を「重なる」と数えてしまう。見つからなくなったら、ここで分かるようにする
      const left = await page.evaluate(() => !!document.querySelector('[data-tactics-ex-panel]'));
      if (left) check('EXスキルの窓を閉じてから測る', false, '窓が開いたまま');
      for (let k = 0; k < 3; k += 1) {
        const open = await page.evaluate(() => /技威力:/.test(document.body.innerText));
        if (!open) return;
        await page.evaluate(() => {
          const panel = [...document.querySelectorAll('div')].find((d) => /技威力:/.test(d.textContent || '')
            && d.getBoundingClientRect().height > 60 && d.getBoundingClientRect().height < 200);
          if (panel) panel.click();
        });
        await page.waitForTimeout(400);
      }
    };
    // カードを1枚選んで、いちばん手前の枠へ置く
    const playCard = async (want) => {
      const idx = await page.evaluate((re) => [...document.querySelectorAll('[data-hand-card]')]
        .findIndex((c) => new RegExp(re).test(c.textContent)), want);
      if (idx < 0) return false;
      await page.locator('[data-hand-card]').nth(idx).click({ timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(700);
      // 通常技のえらび直しが開いたら、いま使っている技をそのまま選んで閉じる
      await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => !x.disabled && x.offsetParent && /\(使用中\)/.test(x.textContent));
        if (b) b.click();
      });
      await page.waitForTimeout(600);
      await page.locator('[data-tactics-party-slot]').first().click({ timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(800);
      await closeDetail();
      return true;
    };

    const measure = async (label) => {
      const hits = await page.evaluate(OVERLAP_FN);
      check(`${label}：文字の上に文字が乗っていない`, hits.length === 0, hits.slice(0, 4).join(' / '));
    };

    await closeDetail();
    // バトル開始の演出(BATTLE START / WAVE 1 / VS 敵名)が出ているあいだは文字が重なって当然なので、終わるまで待つ
    await page.waitForFunction(() => !document.body.innerText.includes('BATTLE START'), { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(500);
    await measure('カードを置く前');
    check('カードを1枚置けた', await playCard('攻撃'));
    await measure('攻撃カードを1枚置いたあと');
    // 2枚目(守り)。上限1枚のときは置けないので、置けたときだけ測る
    if (await playCard('守り')) await measure('守りのカードも置いたあと');

    // 敵の移動の予告(🏃このあと◯距離へ)と助手の案内(EXの説明)が同時に出る場面。予告は抽選なので、この検査用のブラウザの中だけ値を差し替えて毎回作る
    // (2026-12-23: 案内の裏に予告が隠れていた。抽選で3回に1回だけ落ちていた)
    await page.evaluate(() => {
      const base = BattleScreen;
      // eslint-disable-next-line no-global-assign
      BattleScreen = (p) => React.createElement(base, { ...p, isBusy: false, selectedCards: [], pendingCard: null, enemyNextIntent: { type: 'MOVE', targetDist: 3 }, tacticsExIntroVisible: true });
      window.__mhStackMarksDebug.set({ ally: {}, enemy: {} }); // 描き直させる
    });
    for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(900);
      const shown = await page.evaluate(() => ({
        note: [...document.querySelectorAll('[data-enemy-intent-move],[data-enemy-intent-move-tip]')].filter((e) => e.getClientRects().length).length,
        tip: !!document.querySelector('[data-tactics-ex-intro],[data-tactics-clear-tip]'),
        // 新しいタクティクスの画面(全画面の一新の印が入)では札を出さず、列の見出しの「→遠」で知らせる
        clear: !!document.querySelector('[data-tactics-clear]'), rail: (document.querySelector('.tc-rail')?.textContent || '').includes('→遠') || !!document.querySelector('.tc-rail > :nth-child(4).is-here'),
      }));
      if (shown.clear) {
        check(`${w}×${h}: 新しい画面では札を出さず、移動先が列の見出しに出て、助手の知らせも出ている`, shown.note === 0 && shown.rail && shown.tip, JSON.stringify(shown));
        const over = await page.evaluate(() => { const a = document.querySelector('.tc-rail').getBoundingClientRect(), b = document.querySelector('[data-tactics-clear-tip]').getBoundingClientRect(); return a.left < b.right && b.left < a.right && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; });
        check(`${w}×${h}: 助手の知らせが、列の見出しに重ならない`, !over); continue;
      }
      check(`${w}×${h}: 移動の予告が1つだけと、助手の案内が出ている`, shown.note === 1 && shown.tip, JSON.stringify(shown));
      const hits = (await page.evaluate(OVERLAP_FN)).filter((x) => /このあと/.test(x));
      check(`${w}×${h}: 移動の予告が、助手の案内などの文字と重ならない`, hits.length === 0, hits.slice(0, 4).join(' / '));
    }

    check('実行時エラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで測れた', false, String(e).slice(0, 160));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

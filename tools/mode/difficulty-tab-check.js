const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 難易度選択の「通常 / 極限」タブを確かめる(2026-09-19 ユーザー指示)。
//
// クイックや種族チャレンジは段階が多く、一続きに並べると目当ての難易度まで遠い。
// そこでタブで分ける。極限を持たないモード(チャレンジ・プロ)ではタブ自体を出さないので、
// これまでどおり1つの並びに見える。
//
//   ① 分け方そのもの(本体の純関数をそのまま動かす)
//   ② 実ブラウザ: クイックにタブが出て、押すと極限の並びへ切り替わる
//   ③ 実ブラウザ: 極限を持たないモードにはタブが出ない
//   ④ 開くたびに「通常」から始まる(極限タブのままノーマルを選んでいる状態を作らない)
//   ⑤ スコアランキングのタブは、チャレンジで難易度の表の全部(通常＋極限＋冥界)がひと続きに並ぶ
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const http = require('http');
const { difficultyTable, compareNames } = require('../roster-lib');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const PORT = 8994;

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);
const slice = (from, to) => {
  const i = source.indexOf(from);
  const j = source.indexOf(to, i);
  if (i < 0 || j <= i) { console.log(`NG: 本体から切り出せませんでした（${from}）`); process.exit(1); }
  return source.slice(i, j);
};

// --- ① 分け方(純関数) ---
const sandbox = { Math, console };
vm.createContext(sandbox);
vm.runInContext(
  slice('const DIFFICULTY_SETTINGS = {', 'const isExtremeDifficultyId')
    + slice('const isExtremeDifficultyId', 'const extremeDistanceBreakRule')
    + ';globalThis.api={DIFFICULTY_SETTINGS,isExtremeDifficultyId,splitDifficultyEntries,'
    + 'difficultyTabOf,DIFFICULTY_TAB_NORMAL,DIFFICULTY_TAB_EXTREME};', sandbox);
const api = sandbox.api;

// 難易度の数を書かず、難易度の表(通常 = DIFFICULTY_SETTINGS・極限と冥界 = ALL_EXTREME_DIFFICULTIES)と名前で突き合わせる(2026-12-23)
const table = difficultyTable(source);
const normalIds = table.normal.map(s => s.id), extremeIds = table.extreme.map(s => s.id);
check('通常の難易度は極限扱いにしない',
  Object.keys(api.DIFFICULTY_SETTINGS).every(id => api.isExtremeDifficultyId(id) === false),
  Object.keys(api.DIFFICULTY_SETTINGS).join(','));
check('極限の段階は極限扱いになる',
  ['EXTREME', 'NIGHTMARE', 'CHAOS', 'ULTIMATE', 'INFINITY', 'GOD', 'RAGNAROK'].every(id => api.isExtremeDifficultyId(id) === true)
    && extremeIds.every(id => api.isExtremeDifficultyId(id) === true),
  extremeIds.filter(id => api.isExtremeDifficultyId(id) !== true).join(' / '));
check('空の値は極限扱いにしない', api.isExtremeDifficultyId(null) === false && api.isExtremeDifficultyId('') === false);
// クイックの並び(通常の全部 + 極限の6つ)を実際に分ける
const quickExtreme = ['EXTREME', 'NIGHTMARE', 'CHAOS', 'ULTIMATE', 'INFINITY', 'GOD'];
const quickEntries = [...Object.keys(api.DIFFICULTY_SETTINGS), ...quickExtreme].map(id => [id, {}]);
const split = api.splitDifficultyEntries(quickEntries);
{
  const n = compareNames(['通常の難易度の表', normalIds], ['通常のタブ', split.normal.map(([id]) => id)]), e = compareNames(['クイックの極限', quickExtreme], ['極限のタブ', split.extreme.map(([id]) => id)]);
  check('通常と極限へ分けられる', n.ok && e.ok, `通常 ${n.text} / 極限 ${e.text}`);
}
check('分けても並び順は変わらない',
  split.normal[0][0] === 'Beginner' && split.extreme[0][0] === 'EXTREME'
    && split.extreme[split.extreme.length - 1][0] === 'GOD');
check('1枚も欠けない', split.normal.length + split.extreme.length === quickEntries.length);
check('極限を持たない並びでは extreme が空',
  api.splitDifficultyEntries(Object.keys(api.DIFFICULTY_SETTINGS).map(id => [id, {}])).extreme.length === 0);
check('壊れた値でも落ちない',
  api.splitDifficultyEntries(null).normal.length === 0 && api.splitDifficultyEntries(undefined).extreme.length === 0);
check('難易度からタブを決められる',
  api.difficultyTabOf('Normal') === api.DIFFICULTY_TAB_NORMAL && api.difficultyTabOf('GOD') === api.DIFFICULTY_TAB_EXTREME);

// --- 実装側の結線 ---
check('開くたびにタブも通常から始まる', has('setDifficultySelectTab(difficultyTabOf(start));'),
  '極限タブのままノーマルを選んでいる状態を作らない');
check('極限を持たないモードではタブを出さない', has('const hasExtremeTab=difficultyGroups.extreme.length>0||challengeExtremeTab;'));
// ★pro を定義より前で参照すると難易度選択がまるごとエラー画面に落ちる(実際に落ちた)。
//   行の全文で見ると、条件が1つ増えるたびに検査だけが古くなる(タクティクスを足したときに落ちた)。
//   見るのは「pro という変数ではなく isProMode(battleMode) を直接呼んでいるか」だけにする
const challengeExtremeTabLine = (source.match(/const challengeExtremeTab=[^\n]*/) || [''])[0];
check('チャレンジ判定は pro を先に参照しない',
  /isProMode\(battleMode\)/.test(challengeExtremeTabLine) && !/[^A-Za-z]pro[^A-Za-z(]/.test(challengeExtremeTabLine),
  challengeExtremeTabLine);
check('タブを切り替えたらその並びの先頭を選ぶ', has('if(group[0])chooseDifficulty(group[0][0]);'),
  '見えていない難易度のまま開始できてしまうのを防ぐ');

// --- ⑤ ランキングのタブ(全部の段階をまとめる / 2026-09-19 ユーザー指示) ---
// 並べ方だけを変える。記録の保存先(mh_hs_* / mh_extreme_hs_*)も Supabase へ送る difficulty も
// これまでどおりなので、過去の記録はそのまま並ぶ
check('チャレンジのランキングは通常の段階に極限を続けて並べる',
  has("const rankingTabs = isExtreme")
    && has("...(mode === BATTLE_MODE_CHALLENGE ? PUBLIC_EXTREME_DIFFICULTIES.map(setting => [setting.id, setting]) : [])]"));
check('極限チャレンジの入口から開いたときは極限だけ並べる',
  has("? PUBLIC_EXTREME_DIFFICULTIES.map(setting => [setting.id, setting])"));
// ★ここを mode だけで決めると、チャレンジのまま極限タブを押したとき
//   normalizeBattleDifficulty が GOD を Normal へ落とし、通常の記録を見せてしまう
check('極限のタブは極限のランキングキーを引く',
  has("const scoreRankingKeyFor = (mode, diff) => rankingDifficultyKey(isExtremeDifficultyId(diff)")
    && has("? rankingDifficultyForMode(EXTREME_MODE.id, diff)"));
check('タブの描画は1か所にまとめる', has('data-score-ranking-tabs'));
check('極限のタブはその段階の色で出す', has('style={extremeTab?{background'));

// --- ②③④ 実ブラウザ ---
const MIME = { '.html':'text/html', '.js':'text/javascript', '.json':'application/json', '.css':'text/css',
  '.png':'image/png', '.jpg':'image/jpeg', '.webp':'image/webp', '.svg':'image/svg+xml', '.mp3':'audio/mpeg', '.ico':'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nf'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

(async () => {
  let playwright;
  try { playwright = require('playwright'); }
  catch {
    console.log('SKIP: playwright が入っていないのでブラウザぶんは確認できません');
    console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
    process.exit(failed ? 1 : 0);
  }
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
      localStorage.setItem('mh_inherited_unique_level_compensation_v1', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_pending_v1', JSON.stringify(false));
      // 極限タブを実際に押せる状態にする(解放条件は Grand Master 以上のクリア)
      localStorage.setItem('mh_clears_GrandMaster', JSON.stringify(1));
    });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.addStyleTag({ content: `
      .snap-mandatory { display:flex; overflow-x:auto; width:100%; scroll-snap-type:x mandatory; }
      .snap-mandatory > article { flex:0 0 82%; scroll-snap-align:center; }
    ` });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.waitForTimeout(600);
    // クイックは中のモードが1つなので、入口で選ぶとモード選択を飛ばして難易度選択へ進む
    await page.locator('[data-battle-system="systemQuick"]').dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-difficulty-tabs]').first().waitFor({ timeout: 15000 });

    // モードのカードから難易度選択を開く
    const openDifficulty = async (label) => {
      await page.evaluate((name) => {
        const cards = [...document.querySelectorAll('article')].filter(a => a.textContent.includes(name));
        const card = cards[Math.floor(cards.length / 2)] || cards[0];
        [...card.querySelectorAll('button')].find(b => b.textContent.includes('難易度を選ぶ'))?.click();
      }, label);
      await page.waitForTimeout(1500);
    };
    // ★2026-09-20 ユーザー指示で、モード選択の1つ上に「どのバトルで遊ぶか」の画面が増えた。
    //   クイックは中のモードが1つなので、入口で選ぶとそのまま難易度選択へ進む。
    //   ほかのモードは「これまでのバトル」を選んでから、モード選択のカードで開く
    const openSystem = async (systemId) => {
      await page.evaluate(() => { document.querySelector('button[aria-label="モンヒロバトル"]')?.click(); });
      await page.waitForTimeout(700);
      await page.evaluate((id) => { document.querySelector(`[data-battle-system="${id}"]`)?.click(); }, systemId);
      await page.waitForTimeout(1300);
    };
    const back = async () => {
      await page.evaluate(() => { document.querySelector('button[aria-label="戻る"]')?.click(); });
      await page.waitForTimeout(1200);
    };
    const tabLabels = () => page.evaluate(() =>
      [...document.querySelectorAll('[data-difficulty-tabs] button')].map(b => b.textContent.trim()));
    // ★「タブが出ない」は、画面がまるごとエラーで落ちていても真になってしまう。
    //   実際にそれで見逃しかけたので、難易度選択が開けていること自体を先に確かめる
    const difficultyScreenOk = async () => {
      const text = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
      return !text.includes('画面の表示でエラーが起きました') && /BATTLE DIFFICULTY|難易度を選択|この難易度で挑戦/.test(text);
    };
    const cardTitles = () => page.evaluate(() =>
      [...document.querySelectorAll('article h3')].map(h => h.textContent.trim()));

    // --- ② クイック: タブが出て、押すと極限へ切り替わる ---
    // 冒頭で入口の「クイックモード」を選んでいるので、もう難易度選択に立っている
    check('クイックの難易度選択が開ける（エラー画面に落ちていない）', await difficultyScreenOk());
    const quickTabs = await tabLabels();
    check('クイックに「通常 / 極限」タブが出る', quickTabs.length === 2 && /通常/.test(quickTabs[0]) && /極限/.test(quickTabs[1]),
      quickTabs.join(' | '));
    const normalTitles = await cardTitles();
    check('はじめは通常の並び', normalTitles.includes('Beginner') && !normalTitles.includes('EXTREME'),
      normalTitles.slice(0, 4).join(','));
    await page.evaluate(() => {
      [...document.querySelectorAll('[data-difficulty-tabs] button')].find(b => b.textContent.includes('極限'))?.click();
    });
    await page.waitForTimeout(1200);
    const extremeTitles = await cardTitles();
    check('極限タブへ切り替えられる', extremeTitles.includes('EXTREME') && !extremeTitles.includes('Beginner'),
      extremeTitles.slice(0, 4).join(','));
    check('極限タブにクイックの極限が並ぶ', extremeTitles.includes('GOD'), extremeTitles.join(','));
    // 開き直すと通常から
    await back();
    await openSystem('systemQuick');
    const reopened = await cardTitles();
    check('開き直すと通常から始まる', reopened.includes('Beginner'), reopened.slice(0, 3).join(','));
    await back();

    // --- ③ 極限を持たないモードにはタブが出ない ---
    await openSystem('systemClassic');
    await openDifficulty('プロモード');
    check('プロの難易度選択が開ける（エラー画面に落ちていない）', await difficultyScreenOk());
    check('プロにはタブが出ない', (await tabLabels()).length === 0);
    await back();

    // --- ④ チャレンジ: 極限タブから極限の難易度へ行き来できる ---
    await openSystem('systemClassic');
    await openDifficulty('チャレンジモード');
    check('チャレンジの難易度選択が開ける（エラー画面に落ちていない）', await difficultyScreenOk());
    const challengeTabs = await tabLabels();
    // 2026-11-01 冥界チャレンジ: チャレンジだけ「通常 / 極限 / 冥界」の3つ(冥界は ETERNAL クリアまで鍵つき)
    check('チャレンジにも「通常 / 極限 / 冥界」タブが出る', challengeTabs.length === 3 && /冥界/.test(challengeTabs[2]), challengeTabs.join(' | '));
    await page.evaluate(() => {
      [...document.querySelectorAll('[data-difficulty-tabs] button')].find(b => b.textContent.includes('極限'))?.click();
    });
    await page.waitForTimeout(1500);
    const jumped = await page.evaluate(() => !!document.querySelector('[data-extreme-difficulties]'));
    // 解放していない端末では押せない。そのときはタブが無効になっていることを見る
    const lockedTab = await page.evaluate(() =>
      [...document.querySelectorAll('[data-difficulty-tabs] button')].some(b => b.textContent.includes('極限') && b.disabled));
    check('極限タブから極限の難易度へ移れる（未解放なら押せない）', jumped || lockedTab,
      jumped ? '移れた' : lockedTab ? '未解放なので押せない' : 'どちらでもない');
    if (jumped) {
      const backTabs = await tabLabels();
      check('極限の画面にも同じタブが出る', backTabs.length === 3 && /冥界/.test(backTabs[2]), backTabs.join(' | '));
      await page.evaluate(() => {
        [...document.querySelectorAll('[data-difficulty-tabs] button')].find(b => b.textContent.includes('通常'))?.click();
      });
      await page.waitForTimeout(1500);
      const returned = await page.evaluate(() => [...document.querySelectorAll('article h3')].map(h => h.textContent.trim()));
      check('通常タブで通常の段階へ戻れる', returned.includes('Beginner'), returned.slice(0, 3).join(','));
    }
    await back();

    // --- ⑤ チャレンジのランキングに全部の段階のタブが並ぶ ---
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll('article')].filter(a => a.textContent.includes('チャレンジモード'));
      const card = cards[Math.floor(cards.length / 2)] || cards[0];
      [...card.querySelectorAll('button')].find(b => b.textContent.includes('ランキング'))?.click();
    });
    await page.waitForTimeout(1800);
    const rankTabs = await page.evaluate(() =>
      [...document.querySelectorAll('[data-score-ranking-tabs] button')].map(b => b.textContent.trim()));
    check('チャレンジのランキングに通常の段階が並ぶ',
      ['Beginner', 'Normal', 'Grand Master'].every(label => rankTabs.includes(label)),
      rankTabs.slice(0, 4).join(','));
    check('同じ並びに極限の段階も続く',
      ['EXTREME', 'GOD', 'RAGNAROK', 'HELHEIM'].every(label => rankTabs.includes(label)),
      rankTabs.slice(-4).join(','));
    // 通常 → 極限 → 冥界の順に、難易度の表の全部が1枚ずつ並ぶ。冥界(tab:'underworld')は🛡つき(2026-11-01)
    {
      const wanted = table.all.map(s => `${s.tab === 'underworld' ? '🛡' : ''}${s.label}`);
      const r = compareNames(['難易度の表', wanted], ['画面のタブ', rankTabs]);
      check('タブは難易度の表の全部の段階と同じ', r.ok, r.text);
      check('タブの並び順も難易度の表と同じ', rankTabs.join('|') === wanted.join('|'), rankTabs.join(','));
    }
    // 極限のタブを押しても画面が落ちない(押した先で引くキーが ExtremeGOD などになる)
    await page.evaluate(() => {
      [...document.querySelectorAll('[data-score-ranking-tabs] button')].find(b => b.textContent.trim() === 'GOD')?.click();
    });
    await page.waitForTimeout(1200);
    const afterExtremeTab = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    check('極限のタブを押しても表示が壊れない',
      !afterExtremeTab.includes('画面の表示でエラーが起きました') && afterExtremeTab.includes('GOD'),
      afterExtremeTab.slice(0, 60));
    await back();

    check('実行時エラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで確認できた', false, String(e && e.message ? e.message : e).slice(0, 160));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

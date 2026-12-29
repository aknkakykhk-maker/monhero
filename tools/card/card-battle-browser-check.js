// MFバトルカード(CARD_TOP / CARD_BATTLE。いまはデバッグ設定からだけ入れる)を、実際のブラウザで通して確かめる。
//
//   node tools/card/card-battle-browser-check.js            確かめる
//   CARD_SLOW=6 node tools/card/card-battle-browser-check.js   画面の処理を6倍遅くして回す(たまにしか出ない「押せない」を出やすくする)
//   CARD_SHOT_DIR=<フォルダ> node tools/card/card-battle-browser-check.js   画面の写真も撮る(社長に見せる用)
//
// 見るもの
//   ① デバッグ設定の入口(data-debug-card-battle)から開ける。はじめてはスターター選びが出る
//   ② スターターを選ぶと、カード53枚・デッキ1つ・カードポイント300が保存される(mh_card_* の新しいキーだけ)
//   ③ もう一度開いても、スターター選びは出ない(二度と配らない)
//   ④ 相手えらび → 対戦が始まり、手札5枚・場の6体・相手の帯が出る。カードの絵が読める
//   ⑤ 自分の番を何ターンか進められる(技を出す・守る/守らない・ガッツにする)。どこでも実行時エラーが出ない
//   ⑥ 長押しで詳しい画面・捨て札の一覧が開いて閉じる
//   ⑦ 投了すると結果が出て、カードポイントは増えない・戦績に投了が1つ付く
//   ⑧ 既存の保存キー(mh_card_ 以外)を1つも書き換えていない
//   ⑲ まんなかの吹き出しと記録が、行の高い字(iPhone のつもり)でも切れない(2026-10-25 社長の実機)
//   ㉑ 過去の対戦を見る: 投了で終わった助手と対戦も、結果の画面の「この対戦を見る」から最後まで見られて、戻っても何も増えない
const { passTitle } = require('../boot/pass-boot');
const http = require('http');
const path = require('path');
const fs = require('fs');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const root = path.resolve(__dirname, '..', '..');
let PORT = Number(process.env.CARD_PORT) || 0; // 決めなければ空いている番号(別の検査と並べて回してもぶつからない)
const SHOT = process.env.CARD_SHOT_DIR || '';
// 画面の大きさ(既定は iPhone 13 の 390×844。SE は CARD_VIEWPORT=375x667)
const [VW, VH] = (process.env.CARD_VIEWPORT || '390x844').split('x').map(Number);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => { PORT = server.address().port; resolve(server); });
});

// 公開の印(17-release-changelog-login-missions.jsx の RELEASE_FLAGS.cardBattle)。立つとマルチ対戦が開く(91 の cardPvpOpen)。
// 2026-10-26 社長「公開する」で立てた。マルチの「準備中」を見る所は、印に合わせて見るものを替える
const RELEASED = /^\s*cardBattle:\s*true\b/m.test(fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'));
let failed = 0;
let lastPage = null;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve();
  const errors = [];
  let browser;
  // 対戦の画面で、相手の場・まんなか・自分の場・手札・下のボタンが上から順に並び、重なっていないか
const layoutIssues = async (page) => page.evaluate(() => {
  const box = (sel) => { const els = [...document.querySelectorAll(sel)]; if (!els.length) return null; const r = els.map((e) => e.getBoundingClientRect()); return { top: Math.min(...r.map((x) => x.top)), bottom: Math.max(...r.map((x) => x.bottom)), left: Math.min(...r.map((x) => x.left)), right: Math.max(...r.map((x) => x.right)) }; };
  // 横の画面は、盤(左)と手札(右)が横に並ぶ。上下の重なりは、左右も重なるときだけ数える(横並びを「かぶる」と数えていた。QA 2)
  const sideBySide = (a, b) => a.right <= b.left + 1 || b.right <= a.left + 1;
  const opp = box('[data-card-mon^="1-"]'), stage = box('[data-card-stage]'), me = box('[data-card-mon^="0-"]'), hand = box('[data-card-hand]'), foot = box('[data-card-footer]');
  const out = [];
  if (!opp || !stage || !me || !hand || !foot) return ['部品が見つからない'];
  if (opp.bottom > stage.top + 1) out.push('相手の場がまんなかにかかる');
  if (stage.bottom > me.top + 1) out.push('まんなかが自分の場にかかる');
  if (me.bottom > hand.top + 1 && !sideBySide(me, hand)) out.push(`自分の場が手札にかかる(${Math.round(me.bottom - hand.top)}px)`);
  if (hand.bottom > foot.top + 1) out.push('手札がボタンにかかる');
  if (foot.bottom > window.innerHeight + 1) out.push('ボタンが画面の外');
  // 自分の番の始めのまとめは、手札にかからない(横の画面は左の盤のまんなかへ出す)
  const sum = box('[data-card-turn-summary]');
  if (sum && sum.bottom > hand.top + 1 && !sideBySide(sum, hand)) out.push('始まりのまとめが手札にかかる');
  if (stage.bottom - stage.top < 60) out.push(`まんなかが狭い(${Math.round(stage.bottom - stage.top)}px)`);
  return out;
});
const layoutSeen = [];
// 写真には、押した跡の波紋(TapRippleLayer の白い丸)を写さない(社長に見せる写真のため)
// カードランクが上がったときの「RANK UP!」の演出(押すと閉じる)が結果の画面に重なると、結果の画面のボタンが押せない(2026-10-30 カードランクの演出が入ってから)。
//   結果の画面のボタンを押す前に、出ていれば押して閉じる(何段か続けて上がることがあるので、消えるまで)
const closeRankUp = async (page) => {
  for (let i = 0; i < 6; i++) {
    const fx = page.locator('[data-player-rank-up-fx]').first();
    if (!(await fx.count())) return;
    await fx.click({ force: true }).catch(() => {});
    await page.waitForTimeout(500);
  }
};
// 結果の画面の最初のボタン(戻る)。ランクが上がった時のお祝いは少し遅れて上に出るので、閉じてから押し直す
const leaveResult = async (page) => {
  let err = null;
  for (let i = 0; i < 5; i++) { await closeRankUp(page); try { await page.locator('[data-card-top="result"] button').first().click({ timeout: 4000 }); return; } catch (e) { err = e; } }
  throw err;
};
// 対戦中のボタン・手札を押す。読んだ場面(mode)から対戦が自分で進んで、押す物が無くなった時だけ false(次の場面を読み直す)。
//   場面がそのままなのに押せない時は、上にかぶさっている物の名前を付けて落とす(前は、消えたボタンを30秒待って「最後まで動く」で落ち、何が起きたか分からなかった。2026-12-23)
const tapIn = async (page, loc, mode) => {
  let err = null;
  for (let i = 0; i < 2; i++) {
    try { await loc.click({ timeout: 6000 }); return true; } catch (e) { err = e; }
    const now = await page.locator('[data-card-battle]').getAttribute('data-card-mode', { timeout: 1000 }).catch(() => null);
    if (now !== mode || (await loc.count()) === 0) return false;
  }
  const top = await loc.first().evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !t ? '画面の外' : el.contains(t) ? '(かぶさる物なし)' : t.outerHTML.slice(0, 160); }).catch(() => '不明');
  throw new Error(`場面「${mode}」で押せない。上にある物: ${top} / ${String(err).slice(0, 80)}`);
};
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${name}.png`), style: 'div[style*="2147483647"] > span { display: none !important; }' }).catch(() => {}); } };
  try {
    browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const page = await browser.newPage({ viewport: { width: VW, height: VH } });
    if (process.env.CARD_SLOW) { const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CARD_SLOW) }); }
    lastPage = page;
    page.on('pageerror', (e) => errors.push(`${String(e)} @ ${String(e.stack || '').split('\n').slice(1, 7).map((x) => x.trim().replace(/https?:\/\/[^/]+/, '')).join(' < ')}`));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('__cardSeeded')) return;
      sessionStorage.setItem('__cardSeeded', '1');
      localStorage.setItem('mh_breeder_name', JSON.stringify('検査ブリーダー'));
      localStorage.setItem('mh_breeder_icon', JSON.stringify('🐣'));
      localStorage.setItem('mh_onboarded', JSON.stringify(true));
      localStorage.setItem('mh_tutorial_seen_v1', JSON.stringify(true));
      localStorage.setItem('mh_battle_tutorial_seen_v1', JSON.stringify(true));
      localStorage.setItem('mh_battle_tutorial_guide_shown_v1', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_v1', JSON.stringify(true));
      localStorage.setItem('mh_inherited_unique_level_compensation_pending_v1', JSON.stringify(false));
    });
    await page.addInitScript(eventStorySeed()); await page.addInitScript(require('../boot/quiet-boot-seed').updateNoticeSeed()); await page.addInitScript(require('../boot/quiet-boot-seed').loginBonusDoneSeed()); await page.addInitScript(require('../boot/quiet-boot-seed').oneTimeNoticeSeed()); // みゅあの今日の助言などの一度きりの案内も済んだことにする // ログインボーナスの窓も同じく割りこむので受け取ったことにする // 更新履歴の告知の窓が後から割りこんで押せなくなるので、見たことにする(2026-11-11)
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    // ⑰ 公開前: ふつうのプレイヤー(デバッグの合言葉の印が無い)には、HOME に MFバトルカードの入口が出ない(社長 #3495・必ず守る)
    await page.waitForTimeout(800);
    // 公開後(#3672 で cardBattle を立てた)は、ふつうのプレイヤーの HOME にも入口が出る
    if (RELEASED) check('⑰ 公開後: ふつうのプレイヤーの HOME にも MFバトルカードの入口が出る', (await page.locator('[data-home-card-battle]').count()) === 1, String(await page.locator('[data-home-card-battle]').count()));
    else check('⑰ ふつうのプレイヤーの HOME には MFバトルカードの入口が出ない', (await page.locator('[data-home-card-battle]').count()) === 0);
    // ここまでの保存(既存のキー)を控える。カードバトルが書くのは mh_card_* だけのはず
    //   起動の時の先読み(ランキングの控え mh_ranking_cache など)は、遅い時に後から書かれる。ホームの分が書き終わって落ち着くまで待ってから控える(2026-12-23)
    {
      const print = () => page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mh_')).sort().map((k) => `${k}:${localStorage.getItem(k).length}:${k === 'mh_ranking_cache' ? localStorage.getItem(k).slice(-40) : ''}`).join('|'));
      await page.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => {});
      let prev = await print(), still = 0;
      for (let i = 0; i < 60 && still < 3; i++) { await page.waitForTimeout(1000); const now = await print(); still = now === prev ? still + 1 : 0; prev = now; }
    }
    const before = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('mh_')).map((k) => [k, localStorage.getItem(k)])));
    const openCard = async () => {
      await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
      await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
      await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
      await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
      await page.locator('footer button[aria-label=""]').dispatchEvent('click');
      await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
      await page.locator('[data-category="battle"]').dispatchEvent('click');
      await page.locator('[data-debug-card-battle]').dispatchEvent('click');
    };
    await openCard();
    await page.locator('[data-card-top="starter"]').waitFor({ timeout: 20000 });
    check('① デバッグ設定から開ける・はじめてはスターター選びが出る', true);
    await page.waitForTimeout(600);
    await shot(page, '01-starter');
    await page.locator('[data-card-kit="powerful"]').click();
    await page.getByRole('button', { name: /にする$/ }).click();
    // はじめのスターターは、パックと同じ画面で開けてから練習試合へ(2026-10-27 社長「最初に手に入れたときも」)
    check('⑪-0 スターターを受け取ると、パックと同じ画面で開けてから練習試合へ進む', await require(require('path').join(__dirname, 'lib/starter-open-pass.js'))(page));
    // ⑪ スターターを選ぶと、そのまま練習試合(チュートリアル)。5つの段を操作で通す
    await page.locator('[data-card-tutor]').waitFor({ timeout: 20000 });
    await shot(page, '11-tutorial-start');
    const tutorSeen = new Set();
    const tutorIssues = new Set();
    const tutorNoFocus = new Set();
    const tutorShot = new Set();
    const focusShot = new Set();
    let noFocusPrev = null; // 切り替わりの一瞬は数えない(2回続けて光っていないときだけ)
    let wrongShown = false;
    const tDeadline = Date.now() + 120000;
    while (Date.now() < tDeadline) {
      if (await page.locator('[data-card-top="result"]').count()) break;
      const stageId = await page.locator('[data-card-tutor]').getAttribute('data-card-tutor').catch(() => null);
      if (stageId) tutorSeen.add(stageId);
      // ドラの窓が画面の中に全部入っていて、ほかの物の下に隠れていないか(社長の実機で、窓が切れて「次へ」が押せなかった)
      const panelIssue = await page.evaluate(() => {
        const el = document.querySelector('[data-card-tutor]');
        if (!el) return null;
        const r = el.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight + 1) return `窓が画面の外(${Math.round(r.top)}〜${Math.round(r.bottom)})`;
        // 縦の画面の窓は、文字の上の指を下へ通す(pointer-events:none・2026-10-26)。隠れていないかは、ここでだけ指を受ける形にして見る
        const pe = el.style.pointerEvents; el.style.pointerEvents = 'auto';
        let cover = '';
        for (const [x, y] of [[r.left + 8, r.top + 4], [r.left + 8, r.bottom - 4], [r.left + r.width / 2, r.top + r.height / 2]]) {
          const hit = document.elementFromPoint(x, y);
          if (!cover && (!hit || !el.contains(hit))) cover = `窓の上に別の物(${hit ? hit.tagName : 'なし'})`;
        }
        el.style.pointerEvents = pe;
        if (cover) return cover;
        // 縦の画面: 窓が自分のモンスター(名前・ライフ)と自分の帯にかぶらない(2026-10-26 カゲあつくんの通しの点検で、ライフの数字が隠れていた)
        if (document.querySelector('[data-card-battle]').getAttribute('data-card-wide') !== 'true') {
          const hits = [...document.querySelectorAll(`[data-card-mon^="${CARD_ME}-"], [data-card-me-head]`)].filter((x) => { const q = x.getBoundingClientRect(); return q.height > 0 && r.bottom > q.top + 1 && r.top < q.bottom - 1; });
          if (hits.length) return `窓が自分の場にかぶる(${hits.map((x) => x.getAttribute('data-card-mon') || '自分の帯').join('・')})`;
        }
        // 下のボタン(攻撃おわり・ターン終了など)が画面の中にあって押せる(ドラの窓が増えて、画面の下で切れていた・2026-10-26 社長の実機)
        const fb = [...document.querySelectorAll('[data-card-footer] button')].find((x) => x.getClientRects().length);
        if (fb) { const q = fb.getBoundingClientRect(); if (q.bottom > window.innerHeight + 1 || q.top < 0) return `下のボタンが画面の外(${Math.round(q.top)}〜${Math.round(q.bottom)})`; const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || !fb.contains(hit)) return '下のボタンが押せない'; }
        const b = el.querySelector('[data-card-tutor-next]');
        if (b) { const q = b.getBoundingClientRect(); const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!hit || !b.contains(hit)) return '「次へ」が押せない'; }
        return '';
      });
      if (panelIssue) tutorIssues.add(`${stageId}: ${panelIssue}`);
      const next = page.locator('[data-card-tutor-next]');
      if (await next.count()) { await next.click(); await page.waitForTimeout(250); continue; }
      // 操作の段では、教えている所(カードか下のボタン)が光っている
      const focused = await page.locator('[data-card-tutor-focus], [data-card-battle] button.animate-pulse').count();
      if (!focused && !(await page.locator('[data-card-bubble]').count()) && ['guts', 'guard', 'attack', 'deckEnd', 'deckTurn'].includes(stageId) && (await page.locator('[data-card-battle]').getAttribute('data-card-mode')) !== 'wait') { if (noFocusPrev === stageId && SHOT && !tutorNoFocus.size) await shot(page, `zz-nofocus-${stageId}`); if (noFocusPrev === stageId) tutorNoFocus.add(`${stageId}(${await page.locator('[data-card-battle]').getAttribute('data-card-mode')})`); noFocusPrev = stageId; } else noFocusPrev = null;
      // 光った瞬間ごとの写真(段・手番・光っている物の組が変わるたび。社長に「何が光っているか」を見せる)
      if (SHOT && focused) {
        const sig = `${stageId}-${await page.locator('[data-card-battle]').getAttribute('data-card-mode')}-${await page.locator('[data-card-tutor-focus]').count()}`;
        if (!focusShot.has(sig)) { focusShot.add(sig); await shot(page, `f-${String(focusShot.size).padStart(2, '0')}-${sig}`); }
      }
      if (SHOT && stageId && !tutorShot.has(stageId)) { tutorShot.add(stageId); await shot(page, `t-${String(tutorShot.size).padStart(2, '0')}-${stageId}`); }
      const mode = await page.locator('[data-card-battle]').getAttribute('data-card-mode').catch(() => null);
      const handCard = (name) => page.locator('[data-card-hand-card]').filter({ hasText: name }).first();
      if (stageId === 'guts' && mode === 'attack') {
        if (!wrongShown) { // ちがうカード(パンチ)を押すと、ドラが案内する
          await handCard('パンチ').click(); await page.waitForTimeout(150);
          wrongShown = /光ってる所/.test(await page.locator('[data-card-battle]').innerText());
          if (wrongShown) await shot(page, '12-tutorial-wrong');
        }
        const b = page.getByRole('button', { name: '攻撃終わり → ガッツへ' }); if (await b.isEnabled()) await b.click(); await page.waitForTimeout(250); continue;
      }
      if (stageId === 'guts' && mode === 'guts') { if (!(await page.locator('[data-card-tutor-focus]').count()) && !(await page.getByRole('button', { name: /ターン終了$/ }).isEnabled())) { await page.waitForTimeout(250); continue; } await handCard('キック').click(); await handCard('チョップ').click(); await page.getByRole('button', { name: /ターン終了$/ }).click(); await page.waitForTimeout(300); continue; }
      if (stageId === 'guard' && mode === 'guard') {
        if (await page.locator('[data-card-bubble]').count()) { await page.waitForTimeout(250); continue; }
        if (await page.getByRole('button', { name: 'これで守る' }).count()) { const b = page.getByRole('button', { name: 'これで守る' }); if (await b.isEnabled()) await b.click(); }
        // 守りの番の手札は、1回目のタップを CARD_DOUBLE_TAP_MS 待ってから決める(2回目が来たら詳しい画面。#3873)。
        //   すぐ次の回でもう一度押すと2回続けたタップになって詳しい画面が開くので、「これで守る」が出るまで待つ
        else { await shot(page, '13-tutorial-guard'); await handCard('ステップ').click(); await page.getByRole('button', { name: 'これで守る' }).waitFor({ timeout: 3000 }).catch(() => {}); }
        await page.waitForTimeout(300); continue;
      }
      if (stageId === 'attack' && mode === 'attack') {
        if (!(await handCard('パンチ').count())) { await page.waitForTimeout(250); continue; }
        await handCard('パンチ').click(); await page.waitForTimeout(150);
        const tgt = page.locator('[data-card-mon].ring-rose-400').first();
        if (await tgt.count()) await tgt.click();
        await page.waitForTimeout(400); continue;
      }
      if (stageId === 'deckEnd' && mode === 'attack') { const b = page.getByRole('button', { name: '攻撃終わり → ガッツへ' }); if (await b.isEnabled()) await b.click(); await page.waitForTimeout(250); continue; }
      if (stageId === 'deckTurn' && mode === 'guts') { const b = page.getByRole('button', { name: /ターン終了$/ }); if (await b.isEnabled()) await b.click(); await page.waitForTimeout(400); continue; }
      await page.waitForTimeout(250);
    }
    const tutOutcome = await page.locator('[data-card-top="result"]').getAttribute('data-card-outcome').catch(() => null);
    await shot(page, '14-tutorial-result');
    check('⑪ 練習試合を最後まで操作で通せる(5つの段)', tutOutcome === 'tutorialDone' && ['draw', 'guts', 'guard', 'attack', 'deckEnd', 'deckTurn', 'finish'].every((k) => tutorSeen.has(k)), `${tutOutcome}・${[...tutorSeen].join('→')}`);
    check('⑪ ちがう所を押すと、ドラが「光ってる所」と案内する', wrongShown);
    check(`⑪ ${VW}×${VH} で、ドラの窓が全部見えて「次へ」が押せる(どの台詞でも)`, tutorIssues.size === 0, [...tutorIssues].slice(0, 4).join(' / '));
    check('⑪ 操作の段では、教えている所が光っている', tutorNoFocus.size === 0, [...tutorNoFocus].join('・'));
    const tut = await page.evaluate(() => ({ t: JSON.parse(localStorage.getItem('mh_card_tutorial_v1') || 'null'), point: JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0') }));
    check('⑪ はじめて最後までやると 100(印 done・rewarded)', tut.t && tut.t.done && tut.t.rewarded && tut.point === 400, JSON.stringify(tut));
    await page.getByRole('button', { name: 'トップへ' }).click();
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 });
    // もう一度 → 飛ばす: 100 は二度ともらえない(練習試合のやり直しはルールの画面から)
    await page.locator('[data-card-rules-open]').click();
    await page.locator('[data-card-rules]').waitFor({ timeout: 5000 });
    const ruleCount = await page.locator('[data-card-rule]').count();
    if (SHOT) await shot(page, '22-rules');
    if (SHOT) {
      await page.evaluate(() => document.querySelectorAll('[data-card-rules] .mh-scroll').forEach((el) => { el.scrollTop = Math.round(el.scrollHeight / 2) - 200; }));
      await shot(page, '22b-rules-middle');
      await page.evaluate(() => document.querySelectorAll('[data-card-rules] .mh-scroll').forEach((el) => { el.scrollTop = el.scrollHeight; }));
      await shot(page, '22c-rules-bottom');
    }
    // 「」で囲んだ言葉が途中で折れていない(「全/モンスター」と折れていた)
    const brokenQuote = await page.evaluate(() => [...document.querySelectorAll('[data-card-rules] span.whitespace-nowrap')].filter((el) => el.getClientRects().length > 1).map((el) => el.textContent));
    check('⑮ ルールの「」で囲んだ言葉が途中で折れていない', brokenQuote.length === 0, brokenQuote.join('・'));
    check('⑮ ルールの画面に節が並び、練習試合のやり直しがある', ruleCount >= 8 && (await page.locator('[data-card-rules] [data-card-tutorial-again]').count()) === 1, String(ruleCount));
    await page.locator('[data-card-tutorial-again]').click();
    await page.locator('[data-card-tutor]').waitFor({ timeout: 20000 });
    await page.locator('[data-card-quit]').click();
    await page.locator('[data-confirm-sheet]').locator('xpath=..').getByRole('button', { name: '飛ばす' }).click();
    await page.locator('[data-card-top="result"]').waitFor({ timeout: 20000 });
    const tut2 = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'));
    check('⑪ もう一度やっても(飛ばしても)100 は二度ともらえない', tut2 === 400, String(tut2));
    await page.getByRole('button', { name: 'トップへ' }).click();
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 });
    // トップの助手の吹き出しは文字で出る(2026-10-27 「[object Object]」と出ていた。部品を文字にしていた)
    { await page.waitForTimeout(400); const line = await page.locator('[data-rhythm-mode-assistant-line]').innerText().catch(() => ''); check('㉓ トップの助手の吹き出しに、文字でない物(「[object Object]」)が出ない', !/\[object Object\]/.test(line), line.replace(/\s+/g, ' ').slice(0, 80)); }
    const saved = await page.evaluate(() => ({
      col: JSON.parse(localStorage.getItem('mh_card_collection_v1') || '{}'),
      decks: JSON.parse(localStorage.getItem('mh_card_decks_v1') || 'null'),
      point: JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'),
      starter: JSON.parse(localStorage.getItem('mh_card_starter_v1') || 'null'),
    }));
    const total = Object.values(saved.col).reduce((s, v) => s + v, 0);
    check('② スターターを選ぶとカード53枚・デッキ1つ・カードポイント300(＋練習試合の100)', total === 53 && saved.decks && saved.decks.decks.length === 1 && saved.point === 400 && saved.starter && saved.starter.kit === 'powerful', JSON.stringify({ total, point: saved.point, starter: saved.starter }));
    check('② トップにカードポイント400(300＋練習試合の100)と出る', (await page.locator('[data-card-point]').innerText()).trim() === '400');
    // ㉟ はじめて開いたトップでは「対戦」だけが光り、一言が出る。「対戦」を押すと印(mh_card_first_glow_v1)が立って、次から出ない(2026-11-11 社長「A 対戦」)
    { await page.waitForTimeout(400);
      const n = await page.locator('[data-card-first-glow]').count(); const only = await page.locator('[data-card-cpu][data-card-first-glow]').count();
      check('㉟ はじめて開いたトップで「対戦」だけが光り、一言が出る', n === 1 && only === 1 && await page.locator('[data-card-first-glow-note]').count() === 1, `光る所${n}`); }
    await shot(page, '02-top');
    // ③ 戻ってもう一度開く
    await page.getByRole('button', { name: 'デバッグ設定へ戻る' }).click();
    await page.locator('.mh-debug-hub h2').filter({ hasText: /^バトル$/ }).waitFor({ timeout: 20000 });
    await page.locator('[data-debug-card-battle]').dispatchEvent('click');
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 });
    check('③ 2回目はスターター選びが出ない', await page.locator('[data-card-top="starter"]').count() === 0);
    // ④ 相手えらび → 対戦
    await page.locator('[data-card-cpu]').click();
    await page.waitForTimeout(300);
    check('㉟ 「対戦」を押すと一度きりの印が立つ(mh_card_first_glow_v1)', await page.evaluate(() => localStorage.getItem('mh_card_first_glow_v1')) === 'true');
    await page.locator('[data-card-mode-assistant]').click();
    await page.locator('[data-card-top="foe"]').waitFor({ timeout: 10000 });
    const foes = await page.locator('[data-card-foe]').count();
    check('④ 相手の助手が並ぶ', foes >= 4, `${foes}人`);
    await page.locator('[data-card-foe="momosuke"]').click();
    await page.waitForTimeout(500);
    await shot(page, '03-foe');
    // ㉒の見張りは押す前に始める。画面が開いたのを見てから探すと、混んだ台では、もう出ている吹き出しを途中から数えて短く出る(2026-12-27)
    await page.evaluate(() => {
      const w = window.__startTalk = { first: null, gone: null };
      const look = () => {
        const el = document.querySelector('[data-card-bubble]'), now = performance.now();
        if (!w.first && el) { const f = w.first = { text: el.textContent, ms: Number(el.getAttribute('data-card-bubble-ms')), at: now, paint: null }; requestAnimationFrame(() => { const m = new MessageChannel(); m.port1.onmessage = () => { f.paint = performance.now(); }; m.port2.postMessage(0); }); } // at … 吹き出しを出した時刻 / paint … 画面に描かれた時刻
        else if (w.first && w.gone === null && (!el || el.textContent !== w.first.text)) { w.gone = now; watch.disconnect(); }
      };
      const watch = new MutationObserver(look); watch.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    await page.locator('[data-card-start]').click(); await page.locator('[data-card-deck-pick-go]').click(); // 対戦の前のデッキ選び(前に使ったデッキが選ばれている)
    await page.locator('[data-card-battle]').waitFor({ timeout: 20000 });
    // ㉒ 始まりの台詞は、相手が先に動いても、字の数で決めた時間(最低 3 秒)は出ている(2026-10-27 社長「すぐ流れる。とくに開始のとき」)
    const startTalk = await page.evaluate(async () => {
      // 始まりの台詞は対戦の画面が開いた瞬間に出る。見えない間(番の札)も字は残るので textContent で見る
      const t0 = performance.now(), w = window.__startTalk;
      while (performance.now() - t0 < 9000 && w.gone === null) await new Promise((r) => setTimeout(r, 100));
      if (!w.first) return null;
      // 合否は、ゲームが出してから消すまでの時間で見る。painted(描かれてからの時間)は参考。台が止まると、その1回分だけ描くのが遅れる
      const end = w.gone ?? performance.now(), { text, ms, at, paint } = w.first;
      return { text, ms, shown: Math.round(end - at), painted: paint === null ? 0 : Math.round(end - paint), ...(w.gone === null ? { still: true } : {}) };
    });
    check('㉒ 始まりの台詞が、読む前に消えない(字の数で決めた時間は出ている)', !!startTalk && (startTalk.ms >= 3000 && (startTalk.still || startTalk.shown >= startTalk.ms - 300)), JSON.stringify(startTalk));
    const hand = await page.locator('[data-card-hand-card]').count();
    const mons = await page.locator('[data-card-mon]').count();
    check('④ 対戦が始まり、手札5枚・場の6体が出る', hand === 5 && mons === 6, `手札${hand}・場${mons}`);
    await shot(page, '04-battle-start');
    layoutSeen.push(...(await layoutIssues(page)).map((x) => `始まり: ${x}`));
    // ⑥ 長押しで詳しい画面
    const card0 = page.locator('[data-card-hand-card="0"]');
    const box = await card0.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + 30);
    await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up();
    const detailOpen = await page.locator('[data-card-detail]').count();
    check('⑥ 手札の長押しで詳しい画面が開く', detailOpen === 1);
    await page.waitForTimeout(400);
    await shot(page, '05-detail');
    await page.locator('[data-card-detail]').click({ position: { x: 20, y: 20 } });
    check('⑥ 詳しい画面はタップで閉じる', await page.locator('[data-card-detail]').count() === 0);

    // ⑤ 自分の番を進める(使えるカードを出す → 狙える相手 → 攻撃おわり → ガッツ)
    let guardAtk = null;   // 守りの番の相手の攻撃カード
    let myActions = 0, guards = 0, gutsTurns = 0, shotGuard = false, shotTarget = false, motionSeen = false, poseSeen = new Set();
    // ⑫ 運ぶ操作: 指(マウス)で手札を持って、置ける所まで運んで離す
    let dragAttack = null, dragGuts = null, dragNoGlow = null, dragTries = 0, dragShotNo = false;
    const center = async (loc) => { const b = await loc.boundingBox(); return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : null; };
    const carry = async (from, to, mid = null, onMid = null) => {
      await page.mouse.move(from.x, from.y); await page.mouse.down();
      await page.mouse.move(from.x + 4, from.y - 20, { steps: 4 });
      if (mid) { await page.mouse.move(mid.x, mid.y, { steps: 6 }); if (onMid) await onMid(); }
      await page.mouse.move(to.x, to.y, { steps: 8 });
      const glow = await page.locator('[data-card-mon].ring-emerald-300, [data-card-guts-drop].ring-emerald-300').count();
      if (SHOT && !dragAttack) await shot(page, '15-drag');
      await page.mouse.up();
      return glow;
    };
    // ⑲ まんなかの吹き出しと記録が切れない(2026-10-25 社長の実機「コメントが切れてる」)。
    //   iPhone の字(ヒラギノ)は行が高いので、まんなかの字の行の高さを 1.6 にして、実機より厳しめの条件で測る
    await page.addStyleTag({ content: '[data-card-stage], [data-card-stage] * { line-height: 1.6 !important; }' });
    const stageClip = new Set(); const fitSeen = new Set(); let stageSamples = 0, stageBubbleSamples = 0, logSheetOpened = false;
    const measureStage = async () => {
      const r = await page.evaluate(() => {
        const st = document.querySelector('[data-card-stage]'); if (!st) return null;
        const sb = st.getBoundingClientRect(); const out = [];
        const inside = (el, name) => { if (!el) return; const b = el.getBoundingClientRect(); if (b.top < sb.top - 1) out.push(`${name}の上が切れる(${Math.round(sb.top - b.top)}px)`); if (b.bottom > sb.bottom + 1) out.push(`${name}の下が切れる(${Math.round(b.bottom - sb.bottom)}px)`); };
        const bubble = st.querySelector('[data-card-bubble]'), log = st.querySelector('[data-card-log]');
        inside(bubble, '吹き出し'); inside(log, '記録');
        if (log && log.lastElementChild) inside(log.lastElementChild, '記録の最後の行');
        // 相手のターンの見せ方(2026-10-25 案A・B・C): 帯・札・大きいカードの文・まとめ・記録の字が、画面の外へ出ず・箱からはみ出さない
        const W = window.innerWidth, H = window.innerHeight; const seen = [];
        document.querySelectorAll('[data-card-fit]').forEach((el) => {
          const b = el.getBoundingClientRect(); if (!b.width || !b.height) return;
          const name = el.closest('[data-card-turn-banner]') ? '番の帯' : el.closest('[data-card-big]') ? '大きいカードの文' : el.closest('[data-card-turn-summary]') ? 'まとめ' : el.closest('[data-card-log-sheet]') ? '記録の一覧' : el.closest('[data-card-action]') ? '技の帯の札' : 'ほか';
          seen.push(name);
          const scroller = el.closest('.overflow-y-auto');
          // 番の帯(2026-10-26 案A)は横いっぱいの帯が左から流れて右へ抜ける動きなので、写りの箱はずっと横へずれている。
          //   動かない外の枠(inset-0)が画面の中か、名前の字が帯の幅に入るかを、動きを除いた並びの箱で測る
          const sweep = el.closest('[data-card-turn-banner]');
          if (sweep) {
            const o = sweep.getBoundingClientRect(); const nm = el.querySelector('[data-card-turn-name]');
            if (o.left < -1 || o.right > W + 1 || o.top < -1 || o.bottom > H + 1) out.push(`${name}が画面の外`);
            if (nm && (nm.scrollWidth > nm.clientWidth + 1 || nm.offsetWidth > el.clientWidth + 1)) out.push(`${name}の字が横に切れる(「${nm.textContent.slice(0, 12)}」)`);
            return;
          }
          if (!scroller && (b.left < -1 || b.right > W + 1 || b.top < -1 || b.bottom > H + 1)) out.push(`${name}が画面の外`);
          if (el.scrollWidth > el.clientWidth + 1) out.push(`${name}の字が横に切れる(「${el.textContent.slice(0, 12)}」)`);
        });
        return { out, bubble: !!bubble, seen };
      }).catch(() => null);
      if (!r) return; stageSamples += 1; if (r.bubble) stageBubbleSamples += 1; r.out.forEach((x) => stageClip.add(x)); (r.seen || []).forEach((x) => fitSeen.add(x));
    };
    const fitShots = new Set();
    let sumChip = null;   // 相手の番のまとめの1行(出たときだけ見る)
    let sumWaited = 0;    // まとめの札を待った番(1つの番で1回だけ待つ)
    const deadline = Date.now() + 150000;
    while (Date.now() < deadline && (gutsTurns < 6 || ((dragAttack === null || stageBubbleSamples === 0 || !fitSeen.has('まとめ')) && gutsTurns < 12)) /* 台詞や相手の番のまとめが1回も出ないと⑲が測れないので、出るまで(長くて12ターン)続ける */) {
      const mode = await page.locator('[data-card-battle]').getAttribute('data-card-mode').catch(() => null);
      if (mode === null) break;
      // どちらかが残り1体になったら切り上げる(続けると勝負がついて結果の画面になり、このあとの捨て札・投了を見られない)
      if (gutsTurns >= 3 && await page.evaluate(() => ['0-', '1-'].some((p) => document.querySelectorAll(`[data-card-art^="${p}"] [data-card-pose="ko"]`).length >= 2))) break;
      await measureStage();
      // 案C: ターンごとの記録を1回開いて測る
      if (!logSheetOpened && mode === 'attack' && gutsTurns >= 2 && (await page.locator('[data-card-log-open]').count())) {
        logSheetOpened = true; await page.locator('header [data-card-log-open], [data-card-battle] > div [data-card-log-open]').first().click().catch(() => {});
        await page.locator('[data-card-log-sheet]').waitFor({ timeout: 3000 }).catch(() => {}); await measureStage();
        if (SHOT) await shot(page, '41-log-sheet');
        await page.locator('[data-card-log-sheet] button').last().click().catch(() => {});
      }
      if (SHOT && !fitShots.has('banner') && await page.locator('[data-card-turn-banner]').count()) { fitShots.add('banner'); await page.waitForTimeout(300); await shot(page, '42-turn-banner'); }
      if (SHOT && !fitShots.has('big') && await page.locator('[data-card-big]').count()) { fitShots.add('big'); await page.waitForTimeout(300); await shot(page, '43-big-card'); }
      // まとめの札は、自分の番が始まって約1秒後に出て、手札に触るか3.5秒たつと消える。先に手を打つと出ないので、まだ見ていない間は、番の始めに出るのを待つ
      if (!fitShots.has('sum') && mode === 'attack' && gutsTurns > sumWaited) { sumWaited = gutsTurns; await page.locator('[data-card-turn-summary-chip]').waitFor({ timeout: 3000 }).catch(() => {}); }
      if (!fitShots.has('sum') && await page.locator('[data-card-turn-summary-chip]').count()) {
        // 相手の番のまとめは、まず小さな1行(相手と自分のモンスターにかぶらない)。押すと窓が開く(2026-10-26 カゲあつくんの通しの点検)
        //   混んでいて、測る・押す前に時間切れで消えた時は、見なかったことにして次の番の札で見る(前は「見た」ことにして、二度と見なかった)
        const chip = await page.evaluate(() => {
          const c0 = document.querySelector('[data-card-turn-summary-chip]'); if (!c0) return null; const c = c0.getBoundingClientRect();
          const over = [...document.querySelectorAll('[data-card-mon]')].filter((x) => { const q = x.getBoundingClientRect(); return q.height > 0 && c.bottom > q.top + 1 && c.top < q.bottom - 1 && c.right > q.left + 1 && c.left < q.right - 1; }).map((x) => x.getAttribute('data-card-mon'));
          return { h: Math.round(c.height), over };
        });
        if (!chip) continue;
        if (SHOT) await shot(page, '44a-turn-summary-chip');
        // 札は3.5秒で自分から消える。押す直前に消えると、クリックは別の所に当たるのに「押せた」と返る。札に届いたかを控えて見分ける(2026-12-27 の CI)
        await page.evaluate(() => { window.__sumHit = false; if (!window.__sumWatch) { window.__sumWatch = true; document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-card-turn-summary-chip]')) window.__sumHit = true; }, true); } });
        await page.locator('[data-card-turn-summary-chip]').click({ timeout: 3000 }).catch(() => {});
        const tapped = await page.evaluate(() => window.__sumHit);
        if (!tapped && !(await page.locator('[data-card-turn-summary-chip]').count())) continue;
        fitShots.add('sum'); sumChip = chip; // 押せたのに開かない・札が残っているのに押せない時は、ここで opened が 0 になって落ちる
        if (tapped) await page.locator('[data-card-turn-summary]').waitFor({ timeout: 5000 }).catch(() => {}); // 届いたのに開かなければ、待っても 0 のままで落ちる
        await page.waitForTimeout(300);
        sumChip.opened = await page.locator('[data-card-turn-summary]:visible').count(); await measureStage();
        if (SHOT) await shot(page, '44-turn-summary');
      }
      (await page.locator('[data-card-pose]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card-pose')))).forEach((x) => poseSeen.add(x));
      if ((await page.locator('[data-card-mon] [data-skill-fx]').count()) > 0) poseSeen.add('attack');
      if (mode === 'wait') { await page.waitForTimeout(150); continue; }
      // カードの大写し(2026-10-26)が出ているあいだは、画面のタップが「先へ進む」になる。消えるのを待ってから次の手
      if (await page.locator('[data-card-big]').count()) { await page.waitForFunction(() => !document.querySelector('[data-card-big]'), null, { timeout: 5000 }).catch(() => {}); continue; }
      if (mode === 'setup') { await tapIn(page, page.getByRole('button', { name: /始める$/ }), mode); continue; }
      if (mode === 'discard') { const n = await page.locator('[data-card-hand-card]').count(); for (let i = 0; i < n; i++) if (!(await tapIn(page, page.locator(`[data-card-hand-card="${i}"]`), mode))) break; await page.getByRole('button', { name: /捨てる$/ }).click().catch(() => {}); continue; }
      if (mode === 'guard') {
        if (!shotGuard) {
          await shot(page, '07-guard'); layoutSeen.push(...(await layoutIssues(page)).map((x) => `守りの番: ${x}`)); shotGuard = true;
          // 守りを選ぶあいだ、受けている相手の攻撃カード(絵・名前・ダメージ・効果)が出て、手札・ボタンに重ならず、押すと詳しい画面が開く(2026-10-26 ソラシドさん)
          guardAtk = await page.evaluate(() => {
            const el = document.querySelector('[data-card-guard-attack]');
            if (!el) return { shown: false };
            const r = el.getBoundingClientRect();
            const over = ['[data-card-hand]', '[data-card-footer]'].filter((s) => { const q = document.querySelector(s); if (!q) return false; const b = q.getBoundingClientRect(); return r.bottom > b.top + 1 && r.top < b.bottom - 1 && r.right > b.left + 1 && r.left < b.right - 1; });
            const img = el.querySelector('img'); const fit = Number(document.querySelector('[data-card-stage]').getAttribute('data-card-stage-fit'));
            return { shown: true, fit, no: el.getAttribute('data-card-guard-attack'), img: fit >= 3 || (!!img && img.complete && img.naturalWidth > 0), text: el.innerText.replace(/\s+/g, ' ').slice(0, 60), dmg: /ダメージ\d+/.test(el.innerText), inView: r.top >= 0 && r.bottom <= innerHeight + 1, bubbleShown: !!document.querySelector('[data-card-bubble]:not(.invisible)'), actionBand: !!document.querySelector('[data-card-action]'), logZ: Number(getComputedStyle(document.querySelector('[data-card-log]')).zIndex) || 0, logBgA: (() => { const m = getComputedStyle(document.querySelector('[data-card-log]')).backgroundColor.match(/rgba?\(([^)]+)\)/); const v = m ? m[1].split(',').map(Number) : []; return v.length === 4 ? v[3] : 1; })(), inStage: (() => { const g = document.querySelector('[data-card-stage]').getBoundingClientRect(); return r.top >= g.top - 1 && r.bottom <= g.bottom + 1; })(), over };
          });
          if (guardAtk.shown) {
            if (!(await tapIn(page, page.locator('[data-card-guard-attack]'), mode))) { guardAtk = null; shotGuard = false; continue; } // 押す前に守りの番が終わった。次の守りの番で見る
            guardAtk.detail = await page.locator('[data-card-detail]').waitFor({ timeout: 2000 }).then(() => true).catch(() => false);
            if (SHOT) await shot(page, '07b-guard-attack-detail');
            if (guardAtk.detail) { await page.locator('[data-card-detail]').click({ position: { x: 4, y: 4 } }).catch(() => {}); await page.waitForTimeout(200); guardAtk.closed = !(await page.locator('[data-card-detail]').count()); }
          }
        }
        if (await tapIn(page, page.getByRole('button', { name: '守らない' }), mode)) guards += 1;
        continue;
      }
      if (mode === 'guts' && dragGuts === null) {
        const card = page.locator('[data-card-hand-card="0"]');
        const from = await center(card); const to = await center(page.locator('[data-card-guts-drop]'));
        const glow = await carry(from, to);
        await page.waitForTimeout(150);
        dragGuts = glow > 0 && /-translate-y-[23]/.test(await card.getAttribute('class'));
        if (await tapIn(page, page.getByRole('button', { name: /ターン終了$/ }), mode)) gutsTurns += 1;
        continue;
      }
      if (mode === 'guts') {
        const n = await page.locator('[data-card-hand-card]').count();
        if (n > 2) await tapIn(page, page.locator('[data-card-hand-card="0"]'), mode);
        if (await tapIn(page, page.getByRole('button', { name: /ターン終了$/ }), mode)) gutsTurns += 1;
        continue;
      }
      if (mode === 'attack') {
        // 明るい(使える)手札を1枚出す
        const usable = await page.locator('[data-card-hand-card]').evaluateAll((els) => els.map((e, i) => (e.className.includes('opacity-45') ? -1 : i)).filter((i) => i >= 0));
        let acted = false;
        if (dragAttack === null && usable.length) {
          // 技を相手のモンスターまで運ぶ。途中で自分の場(置けない所)の上を通るときは光らない
          // ★相手の上で光るかを見てから離す。光らない札(自分の子に使う札など)は元の場所へ戻して離し(使わない)、次の札で試す
          const logBefore = await page.locator('[data-card-log]').textContent();
          const mine = await center(page.locator('[data-card-mon="0-0"]'));
          let tried = false;
          for (const hi of usable.slice(0, 5)) {
            const from = await center(page.locator(`[data-card-hand-card="${hi}"]`));
            for (const t of ['1-0', '1-1', '1-2']) {
              const to = await center(page.locator(`[data-card-mon="${t}"]`));
              if (!from || !to) continue;
              let midGlow = 0;
              await page.mouse.move(from.x, from.y); await page.mouse.down();
              await page.mouse.move(from.x + 4, from.y - 20, { steps: 4 });
              await page.mouse.move(mine.x, mine.y, { steps: 6 }); midGlow += await page.locator('[data-card-mon].ring-emerald-300').count();
              await page.mouse.move(to.x, to.y, { steps: 8 });
              const glow = await page.locator('[data-card-mon].ring-emerald-300, [data-card-guts-drop].ring-emerald-300').count();
              if (!glow && SHOT && !dragShotNo) { dragShotNo = true; await shot(page, 'zz-drag-noglow'); }
              if (!glow) { await page.mouse.move(from.x, from.y, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(150); continue; }
              if (SHOT) await shot(page, '15-drag');
              await page.mouse.up();
              tried = true;
              await page.waitForTimeout(300);
              // 自分の手は、先にカードを大きく出してから効く(2026-10-26)。大写しが出たら「使えた」、消えるまで待つ
              const bigMine = (await page.locator('[data-card-big="me"]').count()) > 0;
              const changed = bigMine || (await page.locator('[data-card-log]').textContent()) !== logBefore || (await page.locator('[data-card-battle]').getAttribute('data-card-mode')) !== 'attack';
              if (bigMine) await page.waitForTimeout(1000);
              if (changed) { myActions += 1; dragAttack = true; dragNoGlow = midGlow === 0; }
              break;
            }
            if (tried) break;
          }
          if (dragAttack === null) { dragTries += 1; if (dragTries >= 6) dragAttack = false; else { await page.getByRole('button', { name: '攻撃終わり → ガッツへ' }).click().catch(() => {}); } }
          continue;
        }
        for (const i of usable) {
          if (!(await tapIn(page, page.locator(`[data-card-hand-card="${i}"]`), mode))) break;
          await page.waitForTimeout(150);
          // 使う子を選ぶ必要があれば最初の子
          const user = page.locator('[data-card-mon].ring-amber-300').first();
          if (await user.count()) { await user.click(); await page.waitForTimeout(150); }
          const target = page.locator('[data-card-mon].ring-rose-400').first();
          if (await target.count()) {
            if (!shotTarget) { await shot(page, '06-target'); layoutSeen.push(...(await layoutIssues(page)).map((x) => `狙う相手を選ぶ: ${x}`)); shotTarget = true; }
            await target.click(); acted = true;
            // ⑩ 技の動き: 攻撃した子の絵が、モンヒロの技の動き(SkillFxMotion)に差しかわる
            if (!motionSeen) {
              motionSeen = await page.locator('[data-card-mon] [data-skill-fx]').count() > 0;
              if (motionSeen && SHOT) for (const [t, nm] of [[120, 'a'], [260, 'b'], [420, 'c']]) { await page.waitForTimeout(t === 120 ? 0 : 150); await shot(page, `10-motion-${nm}`); }
            }
            break;
          }
          const use = page.getByRole('button', { name: '使う' });
          if (await use.count()) { await use.click(); acted = true; break; }
          await page.locator(`[data-card-hand-card="${i}"]`).click().catch(() => {});
          // 選んだ札を戻すための2回目のタップが「2回タップで詳しい画面」に当たることがある(本体の決まりどおり)。閉じないと次の札を押せずに止まる
          //   (たまに「手札を押せない」で落ちていた原因。2026-12-23)。閉じるのはこの直後だけ。ほかの時に開いていたら、tapIn が名前を出して落とす
          await page.waitForTimeout(150); if (await page.locator('[data-card-detail]').count()) { await page.locator('[data-card-detail]').click({ position: { x: 4, y: 4 } }).catch(() => {}); await page.waitForTimeout(250); }
        }
        if (acted) { myActions += 1; await page.waitForTimeout(400); continue; }
        // 使えない札を2回続けて押すと、2回タップで詳しい画面が開く(本体の決まりどおり)。開いていたら閉じてから「攻撃おわり」を押す(2026-11-11)
        if (await page.locator('[data-card-detail]').count()) { await page.locator('[data-card-detail]').click({ position: { x: 4, y: 4 } }).catch(() => {}); await page.waitForTimeout(250); }
        await tapIn(page, page.getByRole('button', { name: '攻撃終わり → ガッツへ' }), mode);
        continue;
      }
      await page.waitForTimeout(300);
    }
    check('⑫ 技を相手のモンスターまで運んで離すと使える(置ける所の上で光る)', dragAttack === true, `${dragAttack}(試した回数 ${dragTries + (dragAttack === true ? 1 : 0)})`);
    check('⑫ 置けない所(自分の場)の上では光らない', dragNoGlow !== false, String(dragNoGlow));
    check('⑫ ガッツの置き場まで運ぶと、そのカードをガッツにする組に入れる', dragGuts === true, String(dragGuts));
    check(`⑨-2 ${VW}×${VH} の守りの番に、相手の攻撃カードが出る(絵・ダメージ・手札とボタンに重ならない・押すと詳しい画面。吹き出しと上の技の札は出さず、攻撃の動きより前)`, !!guardAtk && guardAtk.shown && guardAtk.img && guardAtk.dmg && guardAtk.inView && guardAtk.inStage && !guardAtk.bubbleShown && !guardAtk.actionBand && guardAtk.logZ > 40 && guardAtk.logBgA > 0.9 && !guardAtk.over.length && guardAtk.detail && guardAtk.closed, JSON.stringify(guardAtk));
    check(`⑨ ${VW}×${VH} で相手の場・まんなか・自分の場・手札・ボタンが重ならない`, layoutSeen.length === 0, layoutSeen.join(' / '));
    check(`⑲ ${VW}×${VH}・行の高い字で、まんなかの吹き出しと記録が切れない`, stageSamples > 5 && stageBubbleSamples > 0 && stageClip.size === 0,
      `${stageSamples}回測った(吹き出しあり ${stageBubbleSamples}回)${stageClip.size ? ' — ' + [...stageClip].join(' / ') : ''}`);
    check(`⑲ 相手のターンの見せ方(番の帯・技の帯の札・大きいカード・まとめ・記録の一覧)が出て、字が切れない`,
      ['番の帯', '技の帯の札', '大きいカードの文', 'まとめ', '記録の一覧'].every((x) => fitSeen.has(x)) && ![...stageClip].some((x) => /番の帯|大きいカード|まとめ|記録の一覧|技の帯の札/.test(x)),
      `見えたもの: ${[...fitSeen].join('・')}`);
    check('⑩-2 相手の番のまとめは小さな1行で、モンスターにかぶらず、押すと開く', !sumChip || (sumChip.h <= 28 && !sumChip.over.length && sumChip.opened === 1), sumChip ? JSON.stringify(sumChip) : '札を押せた番が無かった');
    check('⑩ 技を出すと、攻撃した子がモンヒロの技の動きをする', motionSeen || poseSeen.has('attack'), `見えた動き: ${[...poseSeen].join('・')}`);
    check('⑤ 自分の番を何ターンも進められる(技・守り・ガッツ)', gutsTurns >= 3 && errors.length === 0, `技 ${myActions} 回・守りの番 ${guards} 回・ターン終了 ${gutsTurns} 回`);
    // 捨て札の一覧
    await page.getByRole('button', { name: /^捨て札/ }).last().click();
    await page.locator('[data-card-discard]').waitFor({ timeout: 5000 });
    await shot(page, '08-discard');
    check('⑥ 捨て札の一覧が開く(自分/相手のタブ)', await page.getByRole('button', { name: /相手の捨て札/ }).count() === 1);
    // 「閉じる」はちょうどその名前のボタンだけ(相手の番のまとめの「タップで閉じる」にも当たっていた)
    await page.getByRole('button', { name: '閉じる', exact: true }).click();
    // ⑦ 投了
    const result = await page.locator('[data-card-top="result"]').count();
    if (!result) {
      await page.getByRole('button', { name: '投了' }).click();
      await page.getByRole('button', { name: '投了する' }).click();
    }
    await page.locator('[data-card-top="result"]').waitFor({ timeout: 20000 });
    await page.waitForTimeout(500);
    await shot(page, '09-result');
    const after = await page.evaluate(() => ({
      point: JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'),
      record: JSON.parse(localStorage.getItem('mh_card_record_v1') || 'null'),
      all: Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('mh_')).map((k) => [k, localStorage.getItem(k)])),
    }));
    const outcome = await page.locator('[data-card-top="result"]').getAttribute('data-card-outcome');
    const gain = Number(await page.locator('[data-card-top="result"]').getAttribute('data-card-gain'));
    // 投了は倒した相手のモンスター × 10(25まで。案A・台帳 #3484)。結果に出た数だけ増えている
    if (outcome === 'surrender') check('⑦ 投了のビートPは25まで・結果に出た数だけ増える・戦績に投了が1つ', gain >= 0 && gain <= 25 && after.point === 400 + gain && after.record && after.record.cpu.surrender === 1, JSON.stringify({ gain, point: after.point, cpu: after.record && after.record.cpu }));
    else check(`⑦ 決着(${outcome})で結果が出て戦績が付く`, after.record && after.record.cpu[outcome] === 1);
    // ㉑ 過去の対戦を見る(93-card-replay.jsx・2026-10-27): 助手と対戦も、結果の画面の「この対戦を見る」から、はじめから見られる(投了で終わっても)
    {
      const kept = await page.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('mh_card_replays_v1') || 'null'); return v && v.list ? v.list.map((r) => `${r.kind}:${r.acts.length}`) : []; } catch (_) { return ['壊れている']; } });
      check('㉑ 助手と対戦の手の一覧が、端末に1試合ぶん残る', kept.length === 1 && /^cpu:\d+$/.test(kept[0]) && Number(kept[0].split(':')[1]) >= 1, kept.join(','));
      const has = await page.locator('[data-card-result-replay]').count();
      check('㉑ 結果の画面に「この対戦を見る」が出る', has === 1);
      if (has) {
        await page.locator('[data-card-result-replay]').click();
        await page.locator('[data-card-replay-bar]').waitFor({ timeout: 10000 });
        const st0 = await page.locator('[data-card-replay-step]').innerText();
        const faces = await page.locator('[data-card-replay-foe-card] img').count();
        check('㉑ はじめから始まり、相手の手札が表で並ぶ', /^0\//.test(st0) && faces >= 5, `${st0} 表${faces}`);
        // 1手ずつ進めて、下の帯の「その手を打った人」と説明の文の主語が、記録と同じか(2026-10-27 カゲあつくんの見直し: 動いたあとの番で書いていた)
        const recd = await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_card_replays_v1')); return { by: v.list[0].acts.map((a) => a[0]), level: v.list[0].level, foe: v.list[0].foe.name }; });
        const wrong = [];
        for (let k = 1; k <= Math.min(16, recd.by.length); k++) {
          await page.locator('[data-card-replay-next]').click();
          const by = Number(await page.locator('[data-card-replay-turn]').getAttribute('data-card-replay-by'));
          const cap = await page.locator('[data-card-replay-caption]').innerText();
          const other = recd.by[k - 1] === 0 ? recd.foe : 'あなた';
          if (by !== recd.by[k - 1] || cap.startsWith(`${other}は`)) wrong.push(`${k}手目 帯${by}/記録${recd.by[k - 1]} 「${cap}」`);
        }
        check('㉑ 見返しの1手ごとに、その手を打った人と説明の文が記録と同じ', wrong.length === 0, wrong.slice(0, 3).join(' / '));
        const levelText = await page.locator('[data-card-battle] small').filter({ hasText: /EASY|NORMAL|HARD|EXPERT|MASTER|助手と対戦|フリー対戦/ }).first().innerText().catch(() => '');
        check('㉑ 見返しの相手の名前の下が、遊んだ難易度', !!recd.level && levelText.trim() === ({ easy: 'EASY', normal: 'NORMAL', hard: 'HARD', expert: 'EXPERT', master: 'MASTER' })[recd.level], `${recd.level} / ${levelText}`);
        await page.locator('[data-card-replay-first]').click();
        const startHead = await page.locator('[data-card-head-turn]').innerText();
        await page.locator('[data-card-replay-next]').click();
        const firstHead = await page.locator('[data-card-head-turn]').innerText();
        const firstBar = await page.locator('[data-card-replay-turn]').innerText();
        check('㉑ 見返しのはじまりと1手目(始める前のガッツ)は、上の帯も「はじまり」', /はじまり/.test(startHead) && /はじまり/.test(firstHead) && /はじまり/.test(firstBar), `${startHead} / ${firstHead} / ${firstBar}`);
        await page.waitForTimeout(1500);
        check('㉑ 見返しでは助手の吹き出しを出さない(記録の箱に重ならない)', (await page.locator('[data-card-bubble]').count()) === 0);
        for (let i = 0; i < 300; i++) { if (await page.locator('[data-card-replay-next-turn]').isDisabled()) break; await page.locator('[data-card-replay-next-turn]').click(); }
        const end = (await page.locator('[data-card-replay-step]').innerText()).replace('手', '').split('/').map(Number);
        check('㉑ 最後の手まで見られる・助手は勝手に動かない', end[0] === end[1] && end[1] >= 1, end.join('/'));
        const pointMid = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'));
        await page.locator('[data-card-replay-exit]').click();
        await page.locator('[data-card-top="result"]').waitFor({ timeout: 10000 });
        const pointBack = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'));
        check('㉑ 「とじる」で同じ結果の画面へ戻り、ビートPも戦績も増えない', pointBack === pointMid && pointBack === after.point);
      }
    }
    // ⑧ 既存のキーを書き換えていない(時刻・起動のたびに変わる記録は除く)
    const volatile = /^mh_(debug_entry|debug_menu|last_|play_|session|boot|reload|device|playtime|visit|bgm_|se_|audio|login|daily_|mission|update|seen_build|build|crash_watch_v1)/; // mh_crash_watch_v1 … 落ちたときの記録の「いまの様子」(15秒ごとに上書き)
    // ★ポイントはビートP(2026-10-26 社長「カードポイントを廃止してビートポイントにして」)。ビートPの残高 mh_rhythm_event_points_v1 だけは書いてよい
    const BEAT_KEY = 'mh_rhythm_event_points_v1';
    // ほかの部の仕組みが、カードを遊んだときにわざと書く新しいキー(2026-11-07 ミハリの知らせで足した。どれも新しいキーで、既存のセーブは書き換えない)
    //   mh_screen_trail_v1 … 画面の出来事を最近30件だけ残す記録(10-core) / mh_assistant_life_play_v1 … 助手ライフのにぎわい(カードを遊び終えると assistantPeerOnPlay('card') が数える) /
    //   mh_assistant_peer_play_v1 … 連れていくペアの印(同じ assistantPeerOnPlay が書く)
    //   2026-11-11 助手ライフ側の書き込みを足した(ナカヨシ13が「意図どおり」と確認。助手ライフの仕様でカードの保存は変えない):
    //   mh_assistant_life_diary_v1 … カード部屋の対戦のあと「今日あったこと」へ1行足す(その日の末尾に追記・同じ日の行は消さない) /
    //   mh_assistant_life_rhythm_v1 … 生活のリズム(誘って遊んだ) / mh_assistant_peer_talk_log_v1・mh_assistant_peer_seen14_v1・mh_assistant_peer_talk_day_v1 … カード中の助手の掛け合いの記録
    // 助手ライフ・助手どうしの掛け合いは、時間帯が変わる時刻などに自分で mh_assistant_* を書く(日記・生活のリズム・掛け合いの記録)。カードの保存とは関係ないので数えない(2026-11-11 部長ソランド)
    const OWN_WRITERS = /^mh_assistant_/;
    //   mh_alf_masmon_share_sent_v1 … 助手ライフ(56-assistant-life-friend-masmon-share.jsx の ALF_MS_SENT_KEY)が、フレンドへ見せる中身を前に送った時刻の印を自分で書く。カードの対戦が書いた物ではない(2026-12-23 窓口の決め)
    //   mh_expedition_v1 … 遠征(45-expedition-core.jsx)。画面が見えている間、どの画面にいても1分ごとに時間をためて自分で書く。カードの対戦が書いた物ではない(2026-12-24 遠征の公開)
    const OTHER_OK = new Set(['mh_screen_trail_v1', 'mh_alf_masmon_share_sent_v1', 'mh_expedition_v1']);
    const changed = Object.keys(before).filter((k) => !k.startsWith('mh_card_') && k !== BEAT_KEY && !OTHER_OK.has(k) && !OWN_WRITERS.test(k) && !volatile.test(k) && before[k] !== after.all[k]);
    check('⑧ カードバトル以外の保存キーを書き換えていない(ビートPの残高を除く)', changed.length === 0, changed.join(', '));
    const added = Object.keys(after.all).filter((k) => !(k in before) && !k.startsWith('mh_card_') && k !== BEAT_KEY && !OTHER_OK.has(k) && !OWN_WRITERS.test(k) && !volatile.test(k));
    check('⑧ 新しく増えた保存キーは mh_card_* とビートPの残高だけ', added.length === 0, added.join(', '));
    // ⑬ 結果の画面の「クイック周回 ◯周ぶん」(デバッグの見本。NORMAL の勝ち = 16周ぶん・保存しない)
    await leaveResult(page);
    await page.waitForTimeout(300);
    const demoTxt = {};
    for (const k of ['in', 'out']) {
      await page.locator(`[data-card-result-demo="${k}"]`).click();
      await page.waitForTimeout(300);
      demoTxt[k] = (await page.locator('[data-card-quick-loops]').count()) ? await page.locator('[data-card-quick-loops]').innerText() : '';
      await shot(page, `16-result-loops-${k}`);
      await leaveResult(page);
      await page.waitForTimeout(300);
    }
    // ⑬ 助手の絵は、どの子も同じ大きさ・足元を枠の下にそろえる(描かれている所の高さが枠の高さ、または幅いっぱい)
    const artBad = [];
    const whoIds = await page.locator('[data-card-result-demo-who] option').evaluateAll((els) => els.map((e) => e.value));
    for (const id of whoIds) {
      await page.locator('[data-card-result-demo-who]').selectOption(id);
      await page.locator('[data-card-result-demo="in"]').click();
      await page.waitForFunction(() => document.querySelector('[data-card-top="result"] [data-card-art-h]'), null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(200);
      const m = await page.evaluate(() => {
        const el = document.querySelector('[data-card-top="result"] [data-card-assistant-art]');
        if (!el) return null;
        const im = el.querySelector('img').getBoundingClientRect(); const r = el.getBoundingClientRect();
        return { h: Number(el.getAttribute('data-card-art-h')), w: Number(el.getAttribute('data-card-art-w')), boxH: el.clientHeight, boxW: el.clientWidth, imgBottom: Math.round(im.bottom - r.bottom), byFace: el.getAttribute('data-card-art-by-face') === '1' };
      });
      if (SHOT) await shot(page, `17-art-${id}`);
      // 顔の大きさをそろえて置いた絵(2026-11-11 社長「助手の立ち絵も見直して…」・data-card-art-by-face)は、上が少し空く。
      //   ゲームの決まりどおり、高さが枠の 92% 以上で、絵が枠の下の端まで届いている(足元がそろう)ことを確かめる
      const filled = m && (m.h >= m.boxH - 2 || m.w >= m.boxW - 2);
      const faceOk = m && m.byFace && m.h >= m.boxH * 0.92 && m.imgBottom >= -2;
      if (!filled && !faceOk) artBad.push(`${id}:${JSON.stringify(m)}`);
      await leaveResult(page);
      await page.waitForTimeout(250);
    }
    check(`⑬ 結果の画面の助手の絵が、${whoIds.length}人とも同じ大きさで足元が枠の下にそろう`, whoIds.length >= 6 && artBad.length === 0, artBad.join(' / ') || whoIds.join('・'));
    check('⑬ 結果の画面に「クイック周回 ◯周ぶん」が出る(周回中だけ。していないときは何も出さない。2026-10-26 カゲあつくんの点検)', /クイック周回 16周ぶん/.test(demoTxt.in) && /16周ぶん進みました/.test(demoTxt.in) && demoTxt.out === '', JSON.stringify(demoTxt).slice(0, 200));
    // 買う確かめの窓も2つの形がある。新しい見た目 … 袋の絵・いまのビートP・使う・残りが並ぶ石の窓(ボタンはどれも「買って開ける」)
    const buyOk = async (label) => {
      await page.locator('[data-confirm-sheet],[data-card-pack-confirm]').first().waitFor({ timeout: 10000 });
      if (await page.locator('[data-card-pack-confirm]').count()) { await page.locator('[data-card-pack-confirm-ok]').filter({ hasText: '買って開ける' }).click(); return; }
      await page.locator('[data-confirm-sheet]').locator('xpath=..').getByRole('button', { name: label }).click();
    };
    // パックを開ける画面は2つの形がある。今の見た目 … tearing → open(最後は同じ画面に「閉じる」)/ 新しい見た目(data-card-pack-look=stone・公開の印の内側) … cut → table → result(全部めくると、自分で結果へ進む)
    const packStone = async () => (await page.locator('[data-card-pack-look="stone"]').count()) > 0;
    const packTable = () => page.locator('[data-card-pack-open]:is([data-card-pack-phase="open"],[data-card-pack-phase="table"])').waitFor({ timeout: 10000 });
    // 新しい見た目は音の控え(data-card-pack-se)を持たないので、鳴らした音のファイル名を画面の側で控える
    await page.evaluate(() => { if (window.__packSe) return; window.__packSe = []; const f = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = function (src, ...a) { window.__packSe.push(String(src)); return f.call(this, src, ...a); }; });
    // ⑬ パックを開ける見本(デバッグ・保存しない。1パック目の最後は別絵キラ・2パック目の最後はキラ)
    //   2パック目からは、ふつうのカードが自動で一気にめくれる(早送り・2026-11-11)ので、めくる音は1枚ずつ16回ではなく10回以上
    //   キラ以上は真ん中に大きく出る(data-card-pack-spot)。鳴らした効果音(data-card-pack-se)に、破る音・めくる音・キラの音(crit＋levelUp)・別絵キラの音(crit＋fusion)がそろう
    //   大写しは数秒で消えるので、外から見に行くと、混んでいる時に出て消えた後になる。画面の側で、出た時に控える(大きさのある物だけ)
    await page.evaluate(() => { const seen = window.__packSpots = new Set(); const look = () => document.querySelectorAll('[data-card-pack-spot]').forEach((e) => { const b = e.getBoundingClientRect(); if (b.width > innerWidth * 0.9 && b.height > innerHeight * 0.9) seen.add(e.getAttribute('data-card-pack-spot')); }); new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-card-pack-spot'] }); });
    const spotSeen = (kind) => page.waitForFunction((k) => window.__packSpots.has(k), kind, { timeout: 15000 }).then(() => true).catch(() => false);
    await page.locator('[data-card-pack-open-demo]').dispatchEvent('click');
    await page.locator('[data-card-pack-tear]').waitFor({ timeout: 10000 });
    await page.locator('[data-card-pack-tear]').dispatchEvent('click');
    await packTable();
    for (let i = 0; i < 8; i++) { await page.locator(`[data-card-pack-card="${i}"]`).dispatchEvent('click'); await page.waitForTimeout(120); }
    const spotAlt = await spotSeen('alt');
    await page.locator('[data-card-pack-spot]').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
    await page.evaluate(() => window.__packSpots.clear()); // 2パック目のキラは、1パック目の控えと分けて見る
    await page.locator('[data-card-pack-next]').dispatchEvent('click');
    await page.locator('[data-card-pack-tear]').dispatchEvent('click');
    await packTable();
    await page.locator('[data-card-pack-flip-all]').dispatchEvent('click');
    const spotKira = await spotSeen('kira');
    const stoneDemo = await packStone();
    if (stoneDemo) { await page.locator('[data-card-pack-open][data-card-pack-phase="result"]').waitFor({ timeout: 20000 }); const seen = await page.evaluate(() => window.__packSe.map((x) => (x.match(/se-pk-([\w-]+)\.mp3/) || [])[1]).filter(Boolean)); const n = (x) => seen.filter((y) => y === x).length;
      check('⑬ パックを開ける見本(新しい見た目): 別絵キラ・キラが真ん中に大きく出て、切る音・めくる音・キラと別絵キラの音を鳴らし、結果へ進む', spotAlt && spotKira && n('open') === 2 && n('deal') === 2 && n('flip') >= 10 && n('kira-open') >= 1 && n('alt-open') === 1 && n('result') === 1, JSON.stringify({ spotAlt, spotKira, seen: [...new Set(seen)].map((x) => `${x}:${n(x)}`).join(' ') })); }
    const packSe = ((await page.locator('[data-card-pack-open]').getAttribute('data-card-pack-se')) || '').split(',');
    const seCount = (n) => packSe.filter((x) => x === n).length;
    if (!stoneDemo) check('⑬ パックを開ける見本: 別絵キラ・キラが真ん中に大きく出て、破る音・めくる音・キラの音・別絵キラの音を鳴らす',
      spotAlt && spotKira && seCount('special') === 2 && seCount('card') >= 10 && seCount('crit') >= 4 && seCount('fusion') === 1 && seCount('levelUp') === 1,
      JSON.stringify({ spotAlt, spotKira, se: ['special', 'card', 'crit', 'fusion', 'levelUp'].map((n) => `${n}:${seCount(n)}`).join(' ') }));
    await page.locator('[data-card-pack-spot]').waitFor({ state: 'detached', timeout: 5000 }).catch(() => {});
    await page.locator('[data-card-pack-done]').dispatchEvent('click');
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 10000 });
    // ⑭ デッキ編成: 新しいデッキを作り、モンスター3体と50枚を入れて保存 → 一覧で「対戦に使えます」・使うデッキにできる
    await page.locator('[data-card-decks]').click();
    await page.waitForSelector('[data-card-deck-list]', { timeout: 5000 });
    if (SHOT) await shot(page, '18-deck-list');
    await page.locator('[data-card-deck-new]').click();
    await page.waitForSelector('[data-card-deck-edit]', { timeout: 5000 });
    const monTiles = page.locator('[data-card-deck-tile]');
    for (let i = 0; i < 3; i++) await monTiles.nth(i).click();
    const monCount = await page.locator('[data-card-deck-mon] img').count();
    // 同じ種類の2体目は入らない(キラがあれば)・技は「使える子だけ」で絞って入れる(タブはやめて、絞り込み1列。2026-10-25 案A)
    await page.locator('[data-card-deck-filter="all"]').click();
    let sameNameStop = '', shortShot = false, shortProblems = '';
    for (let guard = 0; guard < 400; guard++) {
      const n = Number((await page.locator('[data-card-deck-count]').innerText()).replace(/\/.*$/, '').trim());
      if (n >= 50) break;
      if (n >= 47 && !shortShot) {
        shortShot = true;
        await page.evaluate(() => document.querySelectorAll('[data-card-deck-edit] .mh-scroll').forEach((el) => { el.scrollTop = 0; }));
        shortProblems = await page.locator('[data-card-deck-problems]').innerText().catch(() => '');
        if (SHOT) await shot(page, '19b-deck-short');
      }
      const tiles = page.locator('[data-card-deck-tile]');
      const k = await tiles.count();
      let added = false;
      for (let t = 0; t < k && !added; t++) {
        const before = (await page.locator('[data-card-deck-count]').innerText());
        await tiles.nth(t).click();
        if ((await page.locator('[data-card-deck-count]').innerText()) !== before) added = true;
        else if (!sameNameStop) sameNameStop = await page.locator('[data-card-deck-notice]').innerText().catch(() => '');
      }
      if (!added) { await page.locator('[data-card-deck-usable]').click(); }
    }
    await page.evaluate(() => document.querySelectorAll('[data-card-deck-edit] .mh-scroll').forEach((el) => { el.scrollTop = 0; }));
    if (SHOT) await shot(page, '19-deck-edit');
    // 先頭の3つ(モンスター・デッキ・技など全部)を選んだときは、絞り込みの列が左はしから始まる(2026-10-26 2回目の見回り「ター 3/3」と切れて見えた)
    const chipsLeft = await page.evaluate(() => { const el = document.querySelector('[data-card-deck-chips]'); return el ? el.scrollLeft : -1; });
    check('⑭ 「技など全部」を選んでも、絞り込みの列は左はしから(先頭の「モンスター」が切れない)', chipsLeft === 0, String(chipsLeft));
    const deckReady = await page.locator('[data-card-deck-ready]').getAttribute('data-card-deck-ready');
    // デッキに入れたものだけを出し、「−」で1枚外して「＋」で戻せる(外し方が見える。2026-10-25 社長「外し方がわからない」)
    await page.locator('[data-card-deck-filter="deck"]').click();
    if (SHOT) await shot(page, '20-deck-inside');
    const firstIn = await page.locator('[data-card-deck-grid] [data-card-deck-pick]').nth(3).getAttribute('data-card-deck-pick');
    const inBefore = await page.locator(`[data-card-deck-in="${firstIn}"]`).innerText();
    await page.locator(`[data-card-deck-minus="${firstIn}"]`).click();
    const afterMinus = { n: await page.locator('[data-card-deck-count]').innerText(), inn: await page.locator(`[data-card-deck-in="${firstIn}"]`).innerText().catch(() => '') };
    await page.locator(`[data-card-deck-plus="${firstIn}"]`).click();
    const afterPlus = await page.locator('[data-card-deck-count]').innerText();
    const monMinus = await page.locator('[data-card-deck-mon="0"] span').innerText().catch(() => '');
    const chipsRows = await page.evaluate(() => { const el = document.querySelector('[data-card-deck-chips]'); const ys = new Set([...el.children].map((b) => Math.round(b.getBoundingClientRect().top))); return ys.size; });
    // 絞り込みは、縦の画面では1列(横に流す)、横の画面では折り返して並べる作り(87 の data-card-deck-chips)。1列は縦のときだけ見る
    const portrait = VH > VW;
    check('⑭ デッキに入れたカードは「−」で1枚外れ、「＋」で戻る・上のモンスターにも「−」・絞り込みは縦で1列', /^49/.test(afterMinus.n) && Number(afterMinus.inn.split('/')[0]) === Number(inBefore.split('/')[0]) - 1 && /^50/.test(afterPlus) && monMinus === '−' && (!portrait || chipsRows === 1), JSON.stringify({ firstIn, inBefore, afterMinus, afterPlus, monMinus, chipsRows, portrait }));
    // ⑭ カードの名前の右の「i」で詳しい画面が開く(長押しに気づかない人のため・2026-10-26)。押してもデッキの枚数は変わらない
    const infoBefore = await page.locator('[data-card-deck-count]').innerText();
    await page.locator(`[data-card-deck-info="${firstIn}"]`).click();
    const infoOpen = await page.locator('[data-card-detail]').count();
    const infoAfter = await page.locator('[data-card-deck-count]').innerText();
    await page.locator('[data-card-detail]').getByRole('button', { name: /閉じる/ }).first().click().catch(() => {});
    await page.waitForTimeout(200);
    check('⑭ カードの名前の右の「i」を押すと詳しい画面が開き、デッキには入らない', infoOpen === 1 && infoAfter === infoBefore && (await page.locator('[data-card-detail]').count()) === 0, `${infoOpen} ${infoBefore}→${infoAfter}`);
    await page.locator('[data-card-deck-save]').click();
    await page.waitForSelector('[data-card-deck-list]', { timeout: 5000 });
    const savedDecks = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_card_decks_v1') || 'null'));
    const newDeck = savedDecks && savedDecks.decks[savedDecks.decks.length - 1];
    const names = {};
    (newDeck ? newDeck.cards : []).forEach((no) => { names[no] = 1; });
    check('⑭ デッキ編成: 新しいデッキにモンスター3体・50枚を入れて保存できる', monCount === 3 && deckReady === 'ok' && savedDecks && savedDecks.decks.length === 2 && newDeck.monsters.length === 3 && newDeck.cards.length === 50, JSON.stringify({ monCount, deckReady, n: savedDecks && savedDecks.decks.length, cards: newDeck && newDeck.cards.length }));
    check('⑭ 50枚に足りないデッキは「まだ対戦に使えません」と、あと何枚かが出る', /あと\d+枚/.test(shortProblems), shortProblems);
    check('⑭ 同じ名前4枚目・持っている枚数を超える分は入らない(理由が出る)', /3枚まで|持っているのは/.test(sameNameStop), sameNameStop);
    // 新しい見た目は棚の形: デッキを選ぶと、上に「使う」が出る
    if (!(await page.locator(`[data-card-deck-use="${newDeck.id}"]`).count())) await page.locator(`[data-card-deck-row="${newDeck.id}"]`).click();
    await page.locator(`[data-card-deck-use="${newDeck.id}"]`).click();
    await page.waitForTimeout(300);
    const act = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_card_decks_v1') || 'null').active);
    if (SHOT) await shot(page, '21-deck-list-after');
    check('⑭ 一覧で「使う」を押すと、そのデッキで対戦する', act === newDeck.id, act);
    await page.locator('[data-card-deck-list] button').first().click();
    await page.waitForTimeout(300);
    // ⑮ カード図鑑: 弾ごとのタブ・集めた種類・持っていないカードは暗い・持っているカードに枚数
    await page.locator('[data-card-dex-open]').click();
    await page.locator('[data-card-dex]').waitFor({ timeout: 5000 });
    const dexTotal = await page.locator('[data-card-dex-total]').innerText();
    const dex1 = await page.locator('[data-card-dex-tile]').count();
    const dexPart1 = await page.locator('[data-card-dex-part]').innerText();   // 「(第1弾 1 / 59)」。以前は「このパック」で、どの弾か分からなかった
    const haveTiles = await page.locator('[data-card-dex-tile]:not([data-card-dex-have="0"])').count();
    if (SHOT) await shot(page, '23-dex-1');
    await page.locator('[data-card-dex-tab="hybrid"]').click();
    await page.waitForTimeout(200);
    const dexH = await page.locator('[data-card-dex-tile]').count();
    if (SHOT) await shot(page, '24-dex-hybrid');
    await page.locator('[data-card-dex-show="have"]').click();
    await page.waitForTimeout(150);
    const dexHHave = await page.locator('[data-card-dex-tile]').count();
    // 図鑑のタブはパックと同じ第1〜8弾+混血(2026-10-25)。集めた種類は、持っているカードの種類と同じ数(混血を2回数えない)
    const ownedKinds = await page.evaluate(() => Object.entries(JSON.parse(localStorage.getItem('mh_card_collection_v1') || '{}')).filter(([no, n]) => n > 0 && (CARD_BATTLE_DATA.cards[no] || CARD_BATTLE_DATA.monsters[no])).length);
    // 見かた(パック別・血統別・種類別)は上の3つのタブ、その中の第1〜8弾+混血は下の札(2026-10-26)
    const dexTabs = await page.locator('[data-card-dex-tabs="pack"] [data-card-dex-tab]').count();
    const dexModes = await page.locator('[data-card-dex] [role="tab"]').count();
    // 混血・派生の数はデータから数える(2026-10-25 に派生25枚が増えた。図鑑だけの子も並ぶ)
    const hybridCount = await page.evaluate(() => Object.values(CARD_BATTLE_DATA.monsters).filter((m) => String(m.wave) === 'hybrid').length);
    check('⑮ カード図鑑: 見かたのタブが4つ(パック別・血統別・サブ血統別・種類別。サブ血統別は 2026-10-30)', dexModes === 4, JSON.stringify({ dexModes }));
    check('⑮ カード図鑑: 第1〜8弾+混血のタブで、第1弾が並び(見出しは「第1弾 ◯ / ◯」)、集めた種類が持っている種類と同じ数・混血のタブ・持っているだけの絞り込みが効く', dexTabs === 9 && /^\(第1弾 \d+ \/ \d+\)$/.test(dexPart1) && Number(dexTotal) >= 20 && Number(dexTotal) === ownedKinds && dex1 >= 45 && dex1 <= 60 && haveTiles >= 1 && dexH === hybridCount && hybridCount >= 15 && dexHHave === 0, JSON.stringify({ dexTabs, dexPart1, dexTotal, ownedKinds, dex1, haveTiles, dexH, hybridCount, dexHHave }));
    // ⑮-2 血統別・種類別(2026-10-26 社長): 札の数・札ごとの集めた数・種類の言葉と並びがデッキ編成の絞り込みと同じ
    await page.locator('[data-card-dex-show="all"]').click();
    await page.getByRole('tab', { name: '血統別', exact: true }).click();
    await page.waitForTimeout(200);
    const spTabs = await page.locator('[data-card-dex-tabs="species"] [data-card-dex-tab]').count();
    const spFirst = await page.locator('[data-card-dex-tile]').count();
    const spPart = await page.locator('[data-card-dex-part]').innerText();
    const spLabel = await page.locator('[data-card-dex-tabs="species"] [data-card-dex-tab]').first().evaluate((e) => e.firstChild.textContent);
    const spWant = await page.evaluate(() => CARD_PACKS.reduce((a, p) => a + p.species.length, 0));
    if (SHOT) await shot(page, '24b-dex-species');
    // ⑮-3 サブ血統別(2026-10-30 社長「サブ血統別も作って」): モンスターのカードだけ・純血は自分の血統の「純血」、混血は副血統の側。副血統が分からない子は「不明」
    await page.getByRole('tab', { name: 'サブ血統別', exact: true }).click();
    await page.waitForTimeout(200);
    const subFirstHeads = await page.locator('[data-card-dex-head]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card-dex-head')));
    const subTiles = await page.locator('[data-card-dex-tile]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card-dex-tile')));
    const subWant = await page.evaluate(() => { const sp = CARD_PACKS[0].species[0]; return Object.values(CARD_BATTLE_DATA.monsters).filter((m) => cardDexAll(CARD_BATTLE_DATA).includes(m.no) && (String(m.wave) === 'hybrid' ? m.sub === sp : m.species === sp)).map((m) => m.no).sort(); });
    await page.locator('[data-card-dex-tabs="sub"] [data-card-dex-tab="unknown"]').click();
    await page.waitForTimeout(150);
    const unknownTiles = await page.locator('[data-card-dex-tile]').evaluateAll((els) => els.map((e) => e.getAttribute('data-card-dex-tile')));
    const unknownHead = await page.locator('[data-card-dex-head]').allInnerTexts();
    const unknownLabel = await page.locator('[data-card-dex-tabs="sub"] [data-card-dex-tab="unknown"]').evaluate((e) => e.firstChild.textContent);
    const subOver = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (SHOT) await shot(page, '24b2-dex-sub');
    check('⑮-3 カード図鑑: サブ血統別(最初の血統は純血・混血の見出しで、副血統がこの血統のモンスターだけ・「？？？(レア)」にジェントル・横にはみ出さない)',
      subFirstHeads[0] === 'pure' && JSON.stringify([...subTiles].sort()) === JSON.stringify(subWant) && unknownTiles.includes('C-020') && /めずらしい種\(レア\)/.test(unknownHead.join(' ')) && unknownLabel === '？？？(レア)' && !subOver,
      JSON.stringify({ subFirstHeads, n: subTiles.length, want: subWant.length, unknownTiles, unknownHead, subOver }));
    await page.getByRole('tab', { name: '種類別' }).click();
    await page.waitForTimeout(200);
    const kindLabels = await page.locator('[data-card-dex-tabs="kind"] [data-card-dex-tab]').evaluateAll((els) => els.map((e) => e.firstChild.textContent));
    const deckLabels = await page.evaluate(() => ['モンスター', ...CARD_DECK_FILTERS.filter((f) => f.id !== 'all').map((f) => f.label)]);
    const dexMonTiles = await page.locator('[data-card-dex-tile]').count();
    const monWant = await page.evaluate(() => cardDexAll(CARD_BATTLE_DATA).filter((no) => CARD_BATTLE_DATA.monsters[no]).length);
    await page.locator('[data-card-dex-tab="fld"]').click();
    await page.waitForTimeout(150);
    const fldTiles = await page.locator('[data-card-dex-tile]').count();
    if (SHOT) await shot(page, '24c-dex-kind');
    check('⑮-2 カード図鑑: 血統別(弾の種族の数だけ札・最初の血統に並ぶ・選んだ血統の名前で集めた数)と種類別(デッキ編成と同じ言葉と並び・モンスターは全部・全体は15枚)', spTabs === spWant && spFirst >= 10 && spPart.includes(`(${spLabel} `) && /\d+ \/ \d+\)/.test(spPart) && JSON.stringify(kindLabels) === JSON.stringify(deckLabels) && dexMonTiles === monWant && fldTiles === 15, JSON.stringify({ spTabs, spWant, spFirst, spPart, spLabel, kindLabels, dexMonTiles, monWant, fldTiles }));
    await page.locator('[data-card-dex] button').first().click();
    await page.waitForTimeout(250);
    // ⑯ マーケットの「カードポイント」の売り場: パックを買って開ける・スターターキットを買う・円盤石と交換する
    await page.evaluate(() => localStorage.setItem('mh_rhythm_event_points_v1', JSON.stringify(5000)));
    // 以前の4弾の天井の数(w1 に 4)を入れておく。買ったときに新しい8弾へ1回だけ写り、w1 は消えない
    await page.evaluate(() => localStorage.setItem('mh_card_pack_pity_v1', JSON.stringify({ w1: 4, w3: 2 })));
    const unlockedBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_unlocked_monsters') || 'null'));
    const colBefore = await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('mh_card_collection_v1') || '{}')).reduce((a, n) => a + n, 0));
    await page.locator('[data-card-market-open]').click();
    await page.locator('[data-card-shop]').waitFor({ timeout: 10000 });
    if (SHOT) { await page.waitForTimeout(400); await shot(page, '24z-shop-packs'); }
    // 中身を見る(2026-10-25 社長「中身が分かるように」): 出るカードの絵が並び、持っていないものに「未取得」、押すと詳しい画面
    await page.locator('[data-card-shop-contents="p1"]').click();
    await page.locator('[data-card-shop-sheet="contents"]').waitFor({ timeout: 5000 });
    if (SHOT) await shot(page, '25-shop-contents');
    const contents = await page.evaluate(() => ({ items: document.querySelectorAll('[data-card-shop-sheet="contents"] [data-card-shop-item]').length, missing: document.querySelectorAll('[data-card-shop-sheet="contents"] [data-card-shop-missing-badge]').length }));
    await page.locator('[data-card-shop-sheet="contents"] [data-card-shop-item]').first().click();
    const contentsDetail = await page.locator('[data-card-detail]').waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
    await page.locator('[data-card-detail]').click().catch(() => {});
    await page.locator('[data-card-shop-sheet-close]').click();
    check('⑯ パックの「中身を見る」: 出るカードが全部並び、持っていないものに「未取得」、押すと詳しい画面', contents.items >= 20 && contents.missing > 0 && contents.missing < contents.items && contentsDetail, JSON.stringify({ contents, contentsDetail }));
    // 提供割合: レア度ごとの表と、カード1枚ずつの表(足すと100%)・天井の決まり
    await page.locator('[data-card-shop-rates="p1"]').click();
    await page.locator('[data-card-shop-sheet="rates"]').waitFor({ timeout: 5000 });
    if (SHOT) await shot(page, '25b-shop-rates');
    const rates = await page.evaluate(() => {
      const el = document.querySelector('[data-card-shop-sheet="rates"]');
      const sum = (sel) => [...el.querySelectorAll(`${sel} tbody tr`)].reduce((a, tr) => a + parseFloat(tr.lastElementChild.textContent), 0);
      return { text: el.innerText, rar: sum('[data-card-rate-rarity]'), mon: sum('[data-card-rate-mon]'), tech: sum('[data-card-rate-tech]'), rarRows: el.querySelectorAll('[data-card-rate-rarity] tbody tr').length };
    });
    const rateText = rates.text;
    await page.locator('[data-card-shop-sheet="rates"] [data-card-rate-row]').first().click();
    const ratesDetail = await page.locator('[data-card-detail]').waitFor({ timeout: 5000 }).then(() => true).catch(() => false);
    await page.locator('[data-card-detail]').click().catch(() => {});
    const brokenShop = await page.evaluate(() => [...document.querySelectorAll('[data-card-shop-sheet] span.whitespace-nowrap')].filter((el) => el.getClientRects().length > 1).map((el) => el.textContent));
    await page.locator('[data-card-shop-sheet-close]').click();
    const near = (x) => Math.abs(x - 100) < 0.05;
    check('⑯ パックの「提供割合」: レア度ごと(通常・キラ・別絵キラ)とカード1枚ずつの表がそれぞれ100%になり、天井の決まりが書いてあり、押すと詳しい画面', rates.rarRows === 3 && near(rates.rar) && near(rates.mon) && near(rates.tech) && /天井/.test(rateText) && /だぶった/.test(rateText) && ratesDetail && brokenShop.length === 0, JSON.stringify({ rar: rates.rar, mon: rates.mon, tech: rates.tech, rarRows: rates.rarRows, ratesDetail, brokenShop }));
    await page.locator('[data-card-shop-buy="p1-5"]').click();
    await buyOk('買って開ける');
    await page.locator('[data-card-pack-open]').waitFor({ timeout: 10000 });
    if (SHOT) await shot(page, '26-pack-closed');
    let packsOpened = 0;
    let tearPhase = '', stoneFlipped = 0; const stoneShop = await packStone();
    for (let k = 0; k < 5; k++) {
      // パックは揺れ続けている・カードは配られる動きがあるので、押すのは dispatchEvent(演出の途中でも押せる)
      await page.locator('[data-card-pack-tear]').dispatchEvent('click');
      if (k === 0 && stoneShop) await page.locator('[data-card-pack-open][data-card-pack-phase="cut"]').waitFor({ timeout: 5000 }).catch(() => {}); // 切り終わってから cut になる
      if (k === 0) tearPhase = await page.locator('[data-card-pack-open]').getAttribute('data-card-pack-phase');
      await packTable();
      await page.locator('[data-card-pack-card="0"]').dispatchEvent('click');
      await page.waitForTimeout(600);
      if (k === 0 && SHOT) await shot(page, '27-pack-one');
      // 2パック目からは、ふつうのカードが自動でめくれて全部開いていることがある(早送り・2026-11-11)ので、「全部めくる」が無くてもよい
      await page.locator('[data-card-pack-flip-all]').dispatchEvent('click', { timeout: 2000 }).catch(() => {});
      // 全部めくるは1枚ずつ順にめくる(キラ以上は光る分だけ長い)
      await page.waitForFunction(() => document.querySelectorAll('[data-card-pack-card][data-card-pack-flipped="0"]').length === 0, null, { timeout: stoneShop ? 25000 : 10000 });
      if (stoneShop) stoneFlipped = Math.max(stoneFlipped, await page.locator('[data-card-pack-card][data-card-pack-flipped="1"]').count());
      await page.waitForTimeout(900);
      if (k === 0 && SHOT) await shot(page, '28-pack-all');
      packsOpened += 1;
      if (await page.locator('[data-card-pack-next]').count()) await page.locator('[data-card-pack-next]').dispatchEvent('click');
    }
    // 新しい見た目は、最後のパックを全部めくると、開けた物の一覧(結果)へ自分で進む
    const packResult = stoneShop ? await page.locator('[data-card-pack-result-view]').waitFor({ timeout: 10000 }).then(() => true).catch(() => false) : true;
    const flippedAll = stoneShop ? stoneFlipped : await page.locator('[data-card-pack-card][data-card-pack-flipped="1"]').count();
    await page.locator('[data-card-pack-done]').dispatchEvent('click');
    await page.locator('[data-card-shop]').waitFor({ timeout: 10000 });
    const afterPack = await page.evaluate(() => ({ point: JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'), pity: JSON.parse(localStorage.getItem('mh_card_pack_pity_v1') || 'null'), col: Object.values(JSON.parse(localStorage.getItem('mh_card_collection_v1') || '{}')).reduce((a, n) => a + n, 0) }));
    const split = await page.evaluate(() => ({ flag: JSON.parse(localStorage.getItem('mh_card_pack_pity_split_v1') || 'null'), pity: JSON.parse(localStorage.getItem('mh_card_pack_pity_v1') || 'null') }));
    check('⑯ 以前の天井の数(w1・w3)は消えずに残り、新しい弾へ1回だけ写る(w1→第2・3弾は 4、w3→第6弾は 2)・写した印が付く', split.flag === true && split.pity && split.pity.w1 === 4 && split.pity.w3 === 2 && split.pity.p2 === 4 && split.pity.p3 === 4 && split.pity.p6 === 2, JSON.stringify(split));
    check('⑯ 第1弾パックを5つ(1,350)買って開けると、カードが増え、カードポイントが減り、天井の数が残る(新しい弾 p1 で数える)', packsOpened === 5 && flippedAll === 8 && packResult && tearPhase === (stoneShop ? 'cut' : 'tearing') && afterPack.point <= 5000 - 1350 + 40 * 5 * 5 && afterPack.point >= 3650 && afterPack.col > colBefore && afterPack.pity && typeof afterPack.pity.p1 === 'number' && /技などの枠/.test(rateText), JSON.stringify({ packsOpened, flippedAll, tearPhase, afterPack, colBefore }));
    await page.getByRole('tab', { name: 'スターター' }).click();
    await page.waitForTimeout(300);
    if (SHOT) await shot(page, '29-shop-starters');
    const kits = await page.locator('[data-card-shop-starter]').count();
    const ownedKits = await page.locator('[data-card-shop-starter][data-card-shop-starter-owned]').count();
    const ownedBuyDisabled = await page.locator('[data-card-shop-starter][data-card-shop-starter-owned] [data-card-shop-starter-buy]').first().isDisabled();
    // どのキットも中身(モンスター3枚・カード50枚)を見られる(持っているキットも)
    await page.locator('[data-card-shop-starter][data-card-shop-starter-owned] [data-card-shop-starter-contents]').first().click();
    await page.locator('[data-card-shop-sheet="starter"]').waitFor({ timeout: 5000 });
    if (SHOT) await shot(page, '29a-shop-starter-contents');
    const kitView = await page.evaluate(() => { const el = document.querySelector('[data-card-shop-sheet="starter"]'); return { items: el.querySelectorAll('[data-card-shop-item]').length, missing: el.querySelectorAll('[data-card-shop-missing-badge]').length, total: [...el.querySelectorAll('[data-card-shop-item]')].reduce((a, b) => a + (Number((b.innerText.match(/×(\d+)/) || [])[1]) || 1), 0) }; });
    await page.locator('[data-card-shop-sheet-close]').click();
    check('⑯ スターターキットは持っているものも並び(「持っています」・買えない)、中身(モンスター3枚とカード50枚)を見られる・持っているキットの中身に「未取得」が出ない', kits === 3 && ownedKits === 1 && ownedBuyDisabled && kitView.total === 53 && kitView.missing === 0, JSON.stringify({ kits, ownedKits, ownedBuyDisabled, kitView }));
    const buyKit = page.locator('[data-card-shop-starter]:not([data-card-shop-starter-owned])').first();
    const buyKitId = await buyKit.getAttribute('data-card-shop-starter');
    await buyKit.locator('[data-card-shop-starter-buy]').click();
    await buyOk('買う');
    // 買うと、パックと同じ画面で開ける(2026-10-27 社長)。最後に入っていたカードの一覧が出て、閉じると売り場へ戻る
    const kitOpened = await page.locator('[data-card-pack-open]').waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    let kitList = null;
    if (kitOpened) {
      for (let k = 0; k < 8; k++) {
        if (await page.locator('[data-card-pack-tear]').count()) await page.locator('[data-card-pack-tear]').dispatchEvent('click');
        await packTable();
        await page.locator('[data-card-pack-flip-all]').dispatchEvent('click').catch(() => {});
        await page.waitForFunction(() => !document.querySelectorAll('[data-card-pack-card][data-card-pack-flipped="0"]').length, null, { timeout: 20000 });
        if (await page.locator('[data-card-pack-next]').count()) { await page.locator('[data-card-pack-next]').dispatchEvent('click'); continue; }
        break;
      }
      const kitStone = await packStone();
      if (kitStone) await page.locator('[data-card-pack-result-view]').waitFor({ timeout: 20000 }); else await page.locator('[data-card-pack-list-open]').dispatchEvent('click');
      kitList = await page.evaluate(() => [...document.querySelectorAll('[data-card-pack-starter-list] [data-card-shop-item],[data-card-pack-result-view] [data-card-pack-result]')].reduce((a, b) => a + (Number((b.innerText.match(/×(\d+)/) || [])[1]) || 1), 0));
      await page.locator('[data-card-pack-done]').dispatchEvent('click');
      await page.locator('[data-card-shop]').waitFor({ timeout: 10000 });
      await page.getByRole('tab', { name: 'スターター' }).click();
    }
    check('⑯ スターターキットを買うと、パックと同じ画面で開けられ、最後に入っていたカードの一覧(53枚)が出て、売り場へ戻る', kitOpened && kitList === 53, JSON.stringify({ kitOpened, kitList }));
    await page.waitForTimeout(500);
    const afterKit = await page.evaluate(() => ({ shop: JSON.parse(localStorage.getItem('mh_card_shop_v1') || 'null'), decks: JSON.parse(localStorage.getItem('mh_card_decks_v1') || 'null') }));
    const boughtLabel = await page.locator(`[data-card-shop-starter="${buyKitId}"] [data-card-shop-starter-buy]`).innerText();
    if (SHOT) await shot(page, '29b-shop-starter-bought');
    check('⑯ 選ばなかったスターターキットを買うと印が付き、デッキが1つ増え、もう買えない', afterKit.shop && Object.keys(afterKit.shop.starters).length === 1 && afterKit.decks.decks.length === 3 && /持っています/.test(boughtLabel), JSON.stringify({ kits, shop: afterKit.shop, decks: afterKit.decks && afterKit.decks.decks.length, boughtLabel }));
    await page.getByRole('tab', { name: '円盤石' }).click();
    await page.waitForTimeout(200);
    if (SHOT) await shot(page, '30-shop-disc');
    const discBuy = page.locator('[data-card-shop-disc] button:not([disabled])').filter({ hasText: /交換|1,500/ }).first();
    let discOk = 'なし';
    if (await discBuy.count()) {
      const pBefore = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'));
      await discBuy.click();
      await page.waitForTimeout(300);
      const sheetBtn = page.locator('[role="dialog"] button').filter({ hasText: /交換/ }).last();
      if (await sheetBtn.count()) { await sheetBtn.click(); await page.waitForTimeout(800); }
      const unlockedAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_unlocked_monsters') || 'null'));
      const pAfter = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0'));
      // 交換前は保存に無いこともある(既定の顔ぶれ)。カードポイントが 1,500 減り、解放済みが前より1体多い(前が無ければ保存ができた)ことを見る
      discOk = pBefore - pAfter === 1500 && Array.isArray(unlockedAfter) && (!Array.isArray(unlockedBefore) || unlockedAfter.length === unlockedBefore.length + 1) ? 1 : `${pBefore}→${pAfter}・${JSON.stringify(unlockedAfter)}`;
      await page.locator('[role="dialog"] button').filter({ hasText: /閉じる|あとで|OK|スキップ/ }).first().click().catch(() => {});
    }
    check('⑯ 円盤石をカードポイント 1,500 で交換できる(mh_unlocked_monsters に1体足される)', discOk === 1 || discOk === 'なし', String(discOk));
    // マーケットから戻ると MFバトルカードのトップへ
    await page.keyboard.press('Escape').catch(() => {});
    await page.locator('[data-mh-screen] button').first().click();
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 10000 }).catch(() => {});
    check('⑯ 売り場から戻ると MFバトルカードのトップへ戻る', (await page.locator('[data-card-top="top"]').count()) === 1);
    // ⑰ デバッグの人(合言葉の印 mh_debug_unlocked_v1 がある端末)には、公開したときと同じ HOME の入口(案A)を出す。そこからトップ → 対戦 → 助手と対戦/マルチ対戦(準備中)
    await page.evaluate(() => { localStorage.setItem('mh_debug_unlocked_v1', '1'); });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    // 読み込み直すと、助手のお話などが出ることがある。スキップ・閉じるで HOME に戻す
    for (let i = 0; i < 8; i++) {
      await page.waitForTimeout(500);
      const b = page.getByRole('button', { name: /^スキップ$|受け取る|閉じる|OK|あとで読む/ }).first();
      if (await b.count() === 0 || !(await b.isVisible().catch(() => false))) break;
      await b.click().catch(() => {});
      const ok = page.getByRole('button', { name: /はい|スキップする|OK/ }).first();
      if (await ok.count() && await ok.isVisible().catch(() => false)) await ok.click().catch(() => {});
    }
    await page.waitForTimeout(1200);
    const homeEntry = await page.locator('[data-home-card-battle]').count();
    if (SHOT) await shot(page, '31-home');
    check('⑰ デバッグの人の HOME には MFバトルカードの入口が出る', homeEntry === 1, String(homeEntry));
    if (homeEntry) {
      await page.locator('[data-home-card-battle]').click();
      await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 });
      // 札は少しずつ出てくる(mhms-in)ので、出そろってから写す
      if (SHOT) { await page.waitForTimeout(1500); await shot(page, '32-top-from-home'); }
      // ⑱ トップはモンヒロビート・モンヒロバトルの入口と同じ作り(社長 台帳 #3513): 助手の立ち絵と吹き出し・大きい札 2×2・小さいボタン 4つ
      const topShape = await page.evaluate(() => ({
        big: document.querySelectorAll('[data-card-top-cards] > button').length,
        small: document.querySelectorAll('[data-card-top-shortcuts] > button').length,
        art: !!document.querySelector('[data-card-top="top"] [data-rhythm-mode-assistant-art-box]'),
        line: (document.querySelector('[data-card-top="top"] [data-rhythm-mode-assistant-line]') || {}).textContent || '',
        toggles: document.querySelectorAll('[data-card-top="top"] [data-rhythm-mode-assistant-toggles] button').length,
        point: !!document.querySelector('[data-card-top="top"] [data-card-point]'),
        // 新しい見た目(公開の印の内側)のトップ: 部屋の卓に、助手の立ち絵と、いまのデッキの3体(社長 12/22「この形で進める」)
        table: !!document.querySelector('[data-card-top="top"] [data-card-refresh-table]'),
        stand: !!document.querySelector('[data-card-top="top"] [data-card-refresh-assistant]'),
        deck: [...document.querySelectorAll('[data-card-top="top"] [data-card-active-deck] .rg-cards img')].filter((i) => i.complete && i.naturalWidth > 0).length,
        battle: document.querySelectorAll('[data-card-top-cards] .rg-battle').length,
      }));
      if (topShape.table) check('⑱ トップ(新しい見た目): 助手の立ち絵とひとこと・立ち絵/コメントの札・いまのデッキの3体・対戦の大きいボタンと札2つ・小さいボタン5つ・ビートP', topShape.stand && topShape.line.length > 3 && topShape.toggles === 2 && topShape.deck === 3 && topShape.battle === 1 && topShape.big === 2 && topShape.small === 5 && topShape.point, JSON.stringify(topShape));
      else check('⑱ トップ: 助手の立ち絵とひとこと・立ち絵/コメントの札・大きい札4つ・小さいボタン4つ・カードポイント', topShape.big === 4 && topShape.small === 4 && topShape.art && topShape.line.length > 3 && topShape.toggles === 2 && topShape.point, JSON.stringify(topShape));
      // 戦績は「記録」の画面へ移した
      await page.locator('[data-card-record-open]').click();
      await page.locator('[data-card-record-view]').waitFor({ timeout: 10000 });
      if (SHOT) await shot(page, '35-record');
      const recText = await page.locator('[data-card-record]').innerText().catch(() => '');
      await page.locator('[data-card-record-view] header button').first().click();
      // ⑱ ランキング: 5つのタブ(勝ち数・連勝・図鑑・マルチ＋カードランク。カードランクのタブは 2026-10-30 の ae4cb5314 から)。マルチは準備中の札。表が無い/空でも壊れない。公開前は「見本です」と出る
      // 記録がまだ無いときの見本を返す(前は本番のランキングが答えていて、本番の調子で変わった・2026-12-23)
      await page.route(/\/rest\/v1\//, (r) => (r.request().method() === 'GET' || /\/rpc\//.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
      await page.locator('[data-card-ranking-open]').click();
      await page.locator('[data-card-ranking="wins"]').waitFor({ timeout: 10000 });
      await page.waitForFunction(() => !/読み込み中/.test((document.querySelector('[data-card-ranking]') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
      if (SHOT) await shot(page, '36-ranking');
      const rankWins = await page.evaluate(() => ({ tabs: document.querySelectorAll('[data-card-ranking-tab]').length, levels: document.querySelectorAll('[data-card-ranking-level]').length, periods: document.querySelectorAll('[data-card-ranking-period]').length, mine: !!document.querySelector('[data-card-ranking-mine]'), preview: !!document.querySelector('[data-card-ranking-preview]'), state: document.querySelector('[data-card-ranking-missing]') ? 'missing' : document.querySelector('[data-card-ranking-empty]') ? 'empty' : document.querySelectorAll('[data-card-ranking-row]').length ? 'rows' : 'other' }));
      await page.locator('[data-card-ranking-tab="multi"]').click();
      const multiSoon = /準備中/.test(await page.locator('[data-card-ranking-multi]').innerText().catch(() => ''));
      if (SHOT) await shot(page, '37-ranking-multi');
      check('⑱ ランキング: 勝ち数(今週・通算×5難易度)・連勝・図鑑・マルチ(公開前は準備中・公開後は札なし)。公開前は見本の案内が出て、公開後は合言葉の端末でも HOME から入れば送るので出ない。表が無くても壊れない', rankWins.tabs === 5 && rankWins.levels === 5 && rankWins.periods === 2 && rankWins.mine && (RELEASED ? !rankWins.preview : rankWins.preview) && rankWins.state !== 'other' && (RELEASED ? !multiSoon : multiSoon), JSON.stringify({ ...rankWins, multiSoon }));
      await page.locator('[data-card-ranking] header button').first().click();
      await page.unroute(/\/rest\/v1\//);
      await page.locator('[data-card-options-open]').click();
      await page.locator('[data-card-options]').waitFor({ timeout: 10000 });
      // ⑱ オプション: BGM(トップ画面の曲えらび)・対戦の進む速さ・自動パスが、新しいキーだけに保存される
      //   助手と対戦の曲は、助手ごとの曲の並び(mh_card_cpu_playlist_v1)にした(2026-10-26)。そちらは card-cpu-playlist-browser-check.js で見る
      const cpuSel = page.locator('[data-card-bgm-select="top"]');
      const bgmDefault = await cpuSel.inputValue();
      await cpuSel.selectOption('melo_toriko');
      await page.locator('[data-card-setting="think"] [data-card-setting-option="FAST"]').click();
      await page.locator('[data-card-setting="autoPass"] [data-card-setting-option="OFF"]').click();
      await page.waitForTimeout(300);
      const optSaved = await page.evaluate(() => ({ bgm: JSON.parse(localStorage.getItem('mh_card_bgm_v1') || 'null'), settings: JSON.parse(localStorage.getItem('mh_card_settings_v1') || 'null') }));
      check('⑱ オプション: トップ画面のBGMは最初 MF × ICHIKA MIX で、曲・速さ・自動パスを変えると mh_card_bgm_v1・mh_card_settings_v1 に残る',
        bgmDefault === 'atsu_cup_theme' && optSaved.bgm && optSaved.bgm.top === 'melo_toriko' && optSaved.bgm.cpu === 'auto' && optSaved.settings && optSaved.settings.think === 'FAST' && optSaved.settings.speed === 'fast' && optSaved.settings.autoPass === false, JSON.stringify({ bgmDefault, ...optSaved }));
      if (SHOT) await shot(page, '38-options');
      // 元に戻す(このあとの対戦の検査を、いつもの設定のまま進めるため)
      await cpuSel.selectOption('atsu_cup_theme');
      await page.locator('[data-card-setting="think"] [data-card-setting-option="NORMAL"]').click();
      await page.locator('[data-card-setting="autoPass"] [data-card-setting-option="ON"]').click();
      await page.locator('[data-card-options] header button').first().click();
      await page.locator('[data-card-top="top"]').waitFor({ timeout: 10000 });
      check('⑰ 戦績は投了を負けに数える(「0勝 1敗(うち投了1)」の形)', /\d+勝 \d+敗\(うち投了\d+\)/.test(recText) && !/・投了/.test(recText), recText);
      await page.locator('[data-card-cpu]').click();
      await page.locator('[data-card-top="mode"]').waitFor({ timeout: 10000 });
      if (SHOT) { await page.waitForTimeout(900); await shot(page, '33-mode'); }
      const multiOff = await page.locator('[data-card-mode-multi]').isDisabled();
      const multiText = await page.locator('[data-card-mode-multi]').innerText();
      if (RELEASED) check('⑰ 公開後: 対戦は「助手と対戦」と「マルチ対戦(押せる・準備中の札なし)」から選ぶ', !multiOff && !/準備中/.test(multiText) && (await page.locator('[data-card-mode-assistant]').count()) === 1, multiText);
      else check('⑰ 対戦は「助手と対戦」と「マルチ対戦(準備中・押せない)」から選ぶ', multiOff && /準備中/.test(multiText) && (await page.locator('[data-card-mode-assistant]').count()) === 1, multiText);
      const shown = await page.evaluate(() => document.body.innerText);
      check('⑰ 画面に「コンピューター戦」が出ていない', !/コンピューター戦/.test(shown));
      const modeText = await page.locator('[data-card-mode-assistant]').innerText();
      check('⑰ 「助手と対戦」の説明に助手の名前を並べない(会っていない子のネタバレ)', !/みゅあ|もも|きき|きゅうこ|ドラ|あつ/.test(modeText), modeText);
      await page.locator('[data-card-mode-assistant]').click();
      await page.locator('[data-card-top="foe"]').waitFor({ timeout: 10000 });
      if (SHOT) await shot(page, '34-foe');
      const brokenFoe = await page.evaluate(() => [...document.querySelectorAll('[data-card-top="foe"] span.whitespace-nowrap')].filter((el) => el.getClientRects().length > 1).map((el) => el.textContent));
      check('⑰ 助手と対戦の画面で、印を付けた言葉(今日初めての勝ちで +50 など)が途中で折れていない', brokenFoe.length === 0, brokenFoe.join('・'));
    }
    check('どこでも実行時エラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) {
    if (lastPage) await shot(lastPage, 'zz-fail').catch(() => {});
    check('最後まで動く', false, String(e).slice(0, 300));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

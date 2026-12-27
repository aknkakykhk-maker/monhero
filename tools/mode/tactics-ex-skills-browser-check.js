const { passTitle } = require('../boot/pass-boot');
const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
const { eventStorySeed } = require('../boot/quiet-boot-seed'); // お話の既読は本体から読んだ共通の種で入れる(手で書き写さない)
// タクティクス専用 EXスキル(STEP1: 共通基盤)を、実際のブラウザで操作して確かめる。
// 設計の正本: docs/spec/TACTICS_EX_SKILLS.md
//
//   node tools/mode/tactics-ex-skills-browser-check.js
//
// 公開前(TACTICS_EX_SKILLS_RELEASE=false)は、デバッグのバトルモード入口からだけ出る。
// ① ゴーレムを勇者モンにしてタクティクスプロを始める
//    距離枠をタップ → 詳細が開く(発動はしない) → 使用 → 残り 3→2 → カードを選べない
//    → 「ターンを進める」で敵の番へ → 次のターンはカードを選べる
// ② あきらめて、モノリスで新しいランを始める
//    残りが 3/3 から始まる(前のランの回数を持ち越さない) → 使っても同じターンにカードを選べる
// ③ 本番の入口(デバッグでない)のタクティクスプロでは、距離枠をタップしても何も開かない
const { pickProParty } = require('../battle/lib/pro-party-pick');
const { isClear, actionCardsOf, openStatus } = require('../battle/lib/battle-page-read');
const http = require('http');
const path = require('path');
const fs = require('fs');

const root = path.resolve(TOOLS_DIR, '..');
const PORT = 8994;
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
const released = /const TACTICS_EX_SKILLS_RELEASE = true/.test(
  fs.readFileSync(path.join(root, 'monster-hero/src/parts/10-core.jsx'), 'utf8'));

(async () => {
  let playwright;
  try { playwright = require('playwright'); }
  catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }

  const server = await serve();
  const errors = [];
  let browser;
  try {
    browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const page = await browser.newPage({ viewport: { width: 375, height: 667 } });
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
      localStorage.setItem('mh_tactics_intro_seen_v1', JSON.stringify(true));
      // 個人杯のお話(2026-10-31 公開)は HOME に来た最初の1回だけ流れ、すぐバトルへ進むと編成の画面の上に残って「枠に入れる」が押せない(2026-11-01 点検)。見たことにしてから始める
      localStorage.setItem('mh_rhythm_event_story_v1', JSON.stringify(['card_cup_2026_10_31']));
      // HELL の公開(#2931)で、HOME に来た人へ1回だけお話と遊び方の説明が出る。画面全体を覆う窓なので、ほかの紹介と同じく見たことにしてから始める
      //   (2026-10-13: 下準備に無く、説明が開いたままバトルへ進んで、説明の動画が枠を押す邪魔をしていた。プレイヤーは閉じないと進めないので起きない)
      localStorage.setItem('mh_rhythm_hell_story_seen_v1', JSON.stringify(true));
      // 剣士モッチー(円盤石で解放するレア)も勇者モンに選べるようにする。検査のまっさらなデータだけの話
      localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi','Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','KenshiMocchi','Mia','Snegurochka','Undine','Yaobikuni','Pandora','Plant']));
    });
    // ★ランキングへは何も送らない(本番の入口でも途中で読み込み直すだけで、降参しない)
    // 通信を差し替えたので、ゲーム側の「自動操作では書き込まない」止めを外す(26-supabase.jsx)
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    // お話・紹介の既読は共通の種で、手で書いた seed のあとに入れる(新しいお話が増えても先に流れない)
    await page.addInitScript(eventStorySeed());
    await page.evaluate(() => { window.__mhSupabaseStubbed = true; }).catch(() => {});
    await page.route(/supabase\.co/, (route) => route.abort());
    const boot = async () => {
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    };
    await boot();
    const closePopups = async () => {
      for (let i = 0; i < 8; i += 1) {
        const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK|スキップ/ }).first();
        if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
        await btn.dispatchEvent('click').catch(() => {});
        await page.waitForTimeout(300);
      }
    };
    await closePopups();
    const text = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));

    // 難易度選択 → 勇者モン(名前で名指し) → 配置 → アシストカード → バトル
    // ★見つからなければその場で止める(押せるものを押して進めない。設計 11.2)
    // heroStyle … 配置の画面で選ぶ初期スタイル(剣士モッチーのとき)
    const startTacticsPro = async (heroName, heroStyle = null) => {
      await page.locator('[data-battle-mode]').first().waitFor({ timeout: 15000 });
      const opened = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('[data-battle-mode="tacticsPro"]')];
        const card = cards[Math.floor(cards.length / 2)] || cards[0];
        const b = card && [...card.querySelectorAll('button')].find(x => x.textContent.includes('難易度を選ぶ'));
        if (!b || b.disabled) return false;
        b.click(); return true;
      });
      if (!opened) return 'タクティクスプロの「難易度を選ぶ」が押せない';
      await page.waitForTimeout(1500);
      const go = await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('この難易度で挑戦') && !x.disabled);
        if (b) b.click(); return !!b;
      });
      if (!go) return '「この難易度で挑戦」が押せない';
      await page.waitForTimeout(1500);
      // プロモードの編成: 枠へ入れてから勇者モンを選ぶ(tools/battle/lib/pro-party-pick.js)
      const proPickError = await pickProParty(page, heroName);
      if (proPickError) return proPickError;
      await page.waitForTimeout(1200);
      if (heroStyle) {
        const b = page.locator(`[data-hero-style="${heroStyle}"]`);
        if (await b.count() === 0) return `配置の画面に初期スタイル(${heroStyle})が出ない`;
        await b.click();
        await page.waitForTimeout(300);
        if (await b.getAttribute('aria-pressed') !== 'true') return `初期スタイル(${heroStyle})を選べない`;
      }
      // 供モン候補5体は「変更」→ 一覧から1体ずつ選ぶ(勇者モンと同じ子は選ばない)
      await page.evaluate(() => { window.__change = 1; });
      for (let i = 0; i < 40; i += 1) {
        if (/WAVE 1\/10/.test(await text())) break;
        const step = await page.evaluate((heroName) => {
          const live = [...document.querySelectorAll('button')].filter(x => !x.disabled && x.offsetParent);
          const pick = (re) => live.find(x => re.test(x.textContent.trim()));
          const go = pick(/出撃|バトル開始|この編成で|この子で挑む|供モン\d*にする|^決定$|^確定$/); if (go) { go.click(); return 'go'; }
          const confirm = pick(/^(習得する|強化する)$/); if (confirm) { confirm.click(); return 'confirm'; }
          const teaching = pick(/新規習得|強化後/); if (teaching) { teaching.click(); return 'teach'; }
          const slot = pick(/^(零|近|中|遠)距離/); if (slot) { slot.click(); return 'slot'; }
          const mons = live.filter(x => /ライフ\s*\d+/.test(x.textContent) && !x.textContent.trim().startsWith(heroName)
            && x.textContent.trim() !== '詳細を見る' && !/DEBUG/.test(x.textContent));
          if (mons.length) { mons[0].click(); return 'mon'; }
          const changes = live.filter(x => x.textContent.trim() === '変更');
          if (changes.length && window.__change < changes.length) { changes[window.__change].click(); window.__change += 1; return 'change'; }
          const start = pick(/(?:始|はじ)める|この子で/); if (start) { start.click(); return 'start'; }
          return null;
        }, heroName);
        if (!step) break;
        await page.waitForTimeout(900);
      }
      return /WAVE 1\/10/.test(await text()) ? 'ok' : `バトルまで進めない: ${(await text()).slice(0, 600)} || ` + await page.evaluate(() => [...document.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>(x.disabled?'[x]':'')+x.textContent.trim().slice(0,24)).join(' | ').slice(0,1200));
    };
    // 勇者モンが立っている枠(WAVE1は1体だけ)
    const heroSlot = () => page.evaluate(() => {
      const b = [...document.querySelectorAll('button[data-slot-index]')].find(x => /[^-\s]/.test((x.textContent || '').replace(/---/g, '')) && x.querySelector('img'));
      return b ? Number(b.getAttribute('data-slot-index')) : null;
    });
    // ★行動中(敵の番の演出中)は枠が押せない。押せるようになるまで待ってから押す
    const tapSlot = async (i) => {
      const slot = page.locator(`button[data-slot-index="${i}"]`);
      for (let k = 0; k < 40 && await slot.isDisabled().catch(() => false); k += 1) await page.waitForTimeout(500);
      await slot.click({ timeout: 10000 }).catch(async (e) => {
        const why = await page.evaluate((n) => { const el = document.querySelector(`button[data-slot-index="${n}"]`); const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return `disabled=${el.disabled} 上にあるもの=${top && (top.outerHTML || '').slice(0, 200)}`; }, i);
        throw new Error(`枠${i}を押せない: ${why} / ${(await text()).slice(0, 200)}`);
      });
      await page.waitForTimeout(500);
    };
    const panel = () => page.evaluate(() => {
      const p = document.querySelector('[data-tactics-ex-panel]');
      if (!p) return null;
      const t = (sel) => (p.querySelector(sel)?.textContent || '').trim();
      const useBtn = p.querySelector('[data-tactics-ex-use]');
      return {
        slot: Number(p.getAttribute('data-tactics-ex-panel')), mon: t('[data-tactics-ex-mon]'), name: t('[data-tactics-ex-name]'),
        uses: t('[data-tactics-ex-uses]'), withCards: p.querySelector('[data-tactics-ex-with-cards]')?.getAttribute('data-tactics-ex-with-cards'),
        dev: !!p.querySelector('[data-tactics-ex-dev]'), why: t('[data-tactics-ex-why]'),
        canUse: !!useBtn && !useBtn.disabled, text: p.innerText.replace(/\s+/g, ' '),
        // スマホ縦で、使用ボタンが画面の中(ホームインジケーターより上)にあるか
        useBottom: useBtn ? useBtn.getBoundingClientRect().bottom : null, vh: window.innerHeight,
      };
    });
    const closePanel = async () => {
      await page.evaluate(() => document.querySelector('[data-tactics-ex-close]')?.click());
      await page.waitForTimeout(400);
    };
    // 手札のカードを1枚タップして、選べたか(選択中の枚数が増えたか)
    const selectedCount = async () => (await actionCardsOf(page))?.used ?? null;
    // ★手札は抽選なので、先頭のカードがガッツ不足のこともある。「いま使えるカード」を選ぶ
    //   (併用できないEXのターンは全部使えなくなるので、そのときは先頭を押して選べないことを見る)
    let tappedCard = 0;
    const tapFirstCard = async () => {
      const idx = await page.evaluate(() => {
        const cards = [...document.querySelectorAll('[data-hand-card]')];
        // 攻撃カードは「通常技のえらび直し」が開いて枠を覆うことがあるので、守り・支援を先に選ぶ
        const usable = (c) => c.getAttribute('data-card-usable') === 'true';
        let i = cards.findIndex(c => usable(c) && !/atk|unique/.test(c.getAttribute('data-card-type') || ''));
        if (i < 0) i = cards.findIndex(usable);
        return i < 0 ? 0 : i;
      });
      tappedCard = idx;
      await page.locator('[data-hand-card]').nth(idx).click({ timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(700);
      // 通常技のえらび直しが開いたら、いま使っている技をそのまま選んで閉じる
      await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find(x => !x.disabled && x.offsetParent && /\(使用中\)/.test(x.textContent));
        if (b) b.click();
      });
      await page.waitForTimeout(500);
    };
    const unselectAll = async () => {
      for (let k = 0; k < 4; k += 1) {
        const n = await selectedCount();
        if (!n) return;
        // tapFirstCard で選んだ1枚をもう一度押すと外れる
        await page.locator('[data-hand-card]').nth(tappedCard).click({ timeout: 10000, force: true }).catch(() => {});
        await page.waitForTimeout(500);
      }
    };

    // --- ③ 本番の入口では出ない(公開前だけ見る) ---
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    const pub = await startTacticsPro('ゴーレム');
    check('本番の入口からタクティクスプロ(ゴーレム)を始められる', pub === 'ok', pub);
    if (pub === 'ok') {
      const s = await heroSlot();
      const marks = await page.locator('[data-tactics-ex-mark]').count();
      // 新しいタクティクスの画面では、並びの知らせ(order)を閉じたあとに、EXの知らせ(ex)が同じ場所に出る
      if (await isClear(page)) for (let k = 0; k < 2 && await page.locator('[data-tactics-clear-tip]:not([data-tactics-clear-tip="ex"])').count(); k += 1) { await page.locator('[data-tactics-clear-tip] button').click(); await page.waitForTimeout(400); }
      const INTRO = '[data-tactics-ex-intro],[data-tactics-clear-tip="ex"]';
      const intro = await page.locator(INTRO).count();
      if (released) check('公開後は、EXを持つ子がいる最初のバトルで使い方案内が出る', intro === 1);
      else check('公開前は使い方案内も出さない', intro === 0);
      await tapSlot(s);
      const p = await panel();
      if (released) {
        check('公開後は本番でも距離枠からEXを開ける', !!p && marks > 0);
        check('距離枠から自分で開けたら、使い方案内は閉じる', await page.locator(INTRO).count() === 0);
      }
      else check('公開前は、本番のタクティクスで距離枠をタップしてもEXが開かず、EXの印も出ない', !p && marks === 0, `枠${s}`);
      await closePanel();
    }
    // デバッグ戦を降参してHOMEへ戻る(デバッグ戦は記録もランキングも残らない)
    const giveUp = async () => {
      await page.locator('[data-battle-menu-button]').dispatchEvent('click');
      await page.waitForTimeout(400);
      await page.locator('[data-battle-quit]').dispatchEvent('click');
      await page.waitForTimeout(600);
      await page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find(x => !x.disabled && x.textContent.trim() === 'あきらめる');
        if (b) b.click();
      });
      await page.waitForTimeout(1500);
      for (let k = 0; k < 8; k += 1) {
        if (await page.getByRole('button', { name: 'モンヒロバトル' }).count() > 0
          && await page.getByRole('button', { name: 'モンヒロバトル' }).first().isVisible().catch(() => false)) return true;
        await page.evaluate(() => {
          const b = [...document.querySelectorAll('button')].find(x => !x.disabled && x.offsetParent && /^トップへ$|HOME|ホーム|閉じる|OK|次へ/.test(x.textContent.trim()));
          if (b) b.click();
        });
        await page.waitForTimeout(1000);
      }
      console.log('  (HOMEへ戻れなかった画面) ' + (await page.evaluate(() => [...document.querySelectorAll('button')].filter(x=>x.offsetParent).map(x=>(x.disabled?'[x]':'')+x.textContent.trim().slice(0,24)).join(' | '))).slice(0, 800));
      return false;
    };
    // 本番のランは降参せず(記録が残るため)、読み込み直して捨てる
    await boot();
    await closePopups();

    // --- ① デバッグのバトルモード入口から、ゴーレムで始める ---
    await page.getByRole('button', { name: '設定' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.getByRole('button', { name: 'ヘルプ' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('button', { hasText: /^💊$/ }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-debug-battle-mode]').dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    const dbg = await startTacticsPro('ゴーレム');
    check('デバッグのバトルモードからタクティクスプロ(ゴーレム)を始められる', dbg === 'ok', dbg);
    if (dbg !== 'ok') throw new Error(dbg);
    const gSlot = await heroSlot();
    check('ゴーレムの枠にEXの印が出る', await page.locator(`[data-tactics-ex-mark="${gSlot}"]`).count() === 1, `枠${gSlot}`);
    // ★名前の行へ札を入れると名前が切れる(2026-09-23 ユーザー指摘「名前が切れてる」)。
    //   EXの札は枠の中の縦積みへ入れ、名前の行は今までどおり名前だけにする
    // ★2026-09-25 以降の枠は、札を名前の行の右端に置き、右側を空けて名前を押し出さない作り。
    //   札の置き場所ではなく「名前が切れていない・札が名前に重なっていない」を見る
    const nameCut = await page.evaluate((slot) => {
      const b = document.querySelector(`button[data-slot-index="${slot}"]`);
      // 枠の名前は「…」で切らず字を縮めて1行に収める入れ物(container-type:inline-size)。#4107 から .truncate ではなくなった(.truncate だと EX の札そのものを拾ってしまう)
      const row = b && (b.querySelector('[data-slot-head] span[class*="container-type:inline-size"]') || b.querySelector('.truncate') || b.querySelector('.tc-name > b, .tc-name > .tc-hit'));
      const mark = b && b.querySelector('[data-tactics-ex-mark]');
      if (!row || !mark) return null;
      const r = row.getBoundingClientRect(), m = mark.getBoundingClientRect();
      const overlap = Math.max(0, Math.min(r.right, m.right) - Math.max(r.left, m.left)) * Math.max(0, Math.min(r.bottom, m.bottom) - Math.max(r.top, m.top));
      return { text: row.textContent, cut: row.scrollWidth > row.clientWidth + 1, overlap: Math.round(overlap) };
    }, gSlot);
    check('EXの札で名前が切れず、札が名前に重ならない', !!nameCut && !nameCut.cut && nameCut.overlap === 0, JSON.stringify(nameCut));
    check('使う前の札は「EX」', await page.locator(`[data-tactics-ex-mark="${gSlot}"]`).getAttribute('data-tactics-ex-state') === 'EX');
    // 空いている枠(EXを持つ子がいない)をタップしても何も開かない
    const empty = [0, 1, 2, 3].find(i => i !== gSlot);
    await tapSlot(empty);
    check('子のいない枠をタップしてもEXは開かない', (await panel()) === null);
    await tapSlot(gSlot);
    let p = await panel();
    check('距離枠をタップすると、その子のEX詳細が開く', !!p && p.slot === gSlot && p.mon.includes('ゴーレム') && p.name === '捨て身',
      JSON.stringify(p));
    check('詳細に 残り回数/最大・併用可否・効果時間・力と丈夫さ が出る', !!p && /3 \/ 3/.test(p.uses) && p.withCards === 'no'
      && /WAVE/.test(p.text) && p.dev === !released && /220／150/.test(p.text), p && p.text.slice(0, 200));
    check('使用ボタンが狭いiPhoneの画面の中に収まる', !!p && p.useBottom != null && p.useBottom <= p.vh, p && `${p.useBottom}/${p.vh}`);
    // ★詳細は画面の真ん中に出すカード(2026-09-23 ユーザー指摘「枠のサイズ感おかしくない？」)。
    //   横幅いっぱいだと枠線が画面の端で切れ、下の余白が二重になってボタンの下が大きく空いていた
    const card = await page.evaluate(() => {
      const c = document.querySelector('[data-tactics-ex-card]');
      const u = document.querySelector('[data-tactics-ex-use]');
      if (!c || !u) return null;
      const r = c.getBoundingClientRect(), b = u.getBoundingClientRect();
      return { left: Math.round(r.left), right: Math.round(window.innerWidth - r.right), gapBelowButton: Math.round(r.bottom - b.bottom) };
    });
    check('詳細のカードは左右に余白があり、ボタンの下が空きすぎない', !!card && card.left >= 12 && card.right >= 12 && card.gapBelowButton <= 24,
      JSON.stringify(card));
    if (process.env.EX_SHOT) await page.screenshot({ path: process.env.EX_SHOT });
    await closePanel();
    check('タップしただけでは発動しない(閉じても回数は減らず、カードも選べる)', await (async () => {
      await tapSlot(gSlot);
      const q = await panel(); await closePanel();
      return !!q && /3 \/ 3/.test(q.uses);
    })());
    // カードを選んでいると、併用できないEXは使えない
    await tapFirstCard();
    const picked = await selectedCount();
    await tapSlot(gSlot);
    p = await panel();
    // カードの置き先を選んでいる途中なら枠のタップはカードの操作になるので、そのときは詳細が開かない
    check('カードを選んでいると、併用できないEXの使用ボタンは押せない(または置き先の操作が優先)',
      picked > 0 && (p === null || (!p.canUse && /カード/.test(p.why))), p ? p.why : `選択${picked}枚・パネルなし`);
    await closePanel();
    await unselectAll();
    check('カードの選択を外せた', (await selectedCount()) === 0);
    const cardLimitBefore = (await actionCardsOf(page))?.limit;
    await tapSlot(gSlot);
    p = await panel();
    check('カードを選んでいなければ使用ボタンが押せる', !!p && p.canUse, p && p.why);
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(600);
    check('使用するとパネルが閉じる', (await panel()) === null);
    await tapSlot(gSlot);
    p = await panel();
    check('使うと残りが 3→2 に減る', !!p && /2 \/ 3/.test(p.uses), p && p.uses);
    if (released) check('捨て身: 力220/丈夫さ150 → 力295/丈夫さ0 になる', !!p && /295／0/.test(p.text), p && p.text.slice(0, 220));
    await closePanel();
    check('効いているあいだは枠の札が「WAVE中」になる', await page.locator(`[data-tactics-ex-mark="${gSlot}"]`).getAttribute('data-tactics-ex-state') === 'WAVE中');
    // ステータス画面(HERO SCAN)にも、戦闘で使う値で出る(2026-09-23 ユーザー指示)
    await openStatus(page);
    await page.waitForTimeout(600);
    const scan = await page.evaluate((slot) => {
      const row = document.querySelector(`[data-tactics-status-slot="${slot}"]`);
      if (!row) return null;
      const t = (k) => (row.querySelector(`[data-tactics-status-stat="${k}"]`)?.textContent || '').trim();
      return { atk: t('atk'), def: t('def'), ex: (row.querySelector('[data-tactics-status-ex]')?.textContent || '').trim() };
    }, gSlot);
    check('ステータス画面にも 力295(元220)・丈夫さ0(元150)・EXの状態が出る', !!scan && /^295/.test(scan.atk) && /元220/.test(scan.atk)
      && /^0/.test(scan.def) && /元150/.test(scan.def) && /捨て身/.test(scan.ex) && /効果中/.test(scan.ex), JSON.stringify(scan));
    await page.evaluate(() => document.querySelector('[role="dialog"][aria-label="勇者モンのステータス"] [data-mh-back]')?.click());
    await page.waitForTimeout(500);
    check('ステータスの窓が「閉じる」で閉じる', await page.locator('[role="dialog"][aria-label="勇者モンのステータス"]').count() === 0);
    await tapSlot(gSlot);
    p = await panel();
    check('同じターンにもう一度は使えない', !!p && !p.canUse, p && p.why);
    await closePanel();
    const cardLimitAfter = (await actionCardsOf(page))?.limit;
    check('EXは通常カードの使用枚数を消費しない(上限の数が変わらない)', cardLimitBefore === cardLimitAfter, `${cardLimitBefore}→${cardLimitAfter}`);
    const usableAfterLock = await page.evaluate(() => document.querySelectorAll('[data-hand-card][data-card-usable="true"]').length);
    await tapFirstCard();
    // WAVE1 は盤面がゴーレム1体だけなので、使った子が止まる＝カードを出せる子がいない
    check('併用できないEXを使った子(ゴーレム1体だけの盤面)はカードを選べない', (await selectedCount()) === 0 && usableAfterLock === 0, `使えるカード${usableAfterLock}枚`);
    const blockBand = await page.evaluate(() => [...document.querySelectorAll('[data-tactics-card-block]')].some(x => /EX/.test(x.textContent)));
    check('使えない理由(EX使用)がカードに出る', blockBand);
    // ★止まるのはEXを使った子のカードだけ(2026-09-23 ユーザー指示)。緊急回復は止めない
    check('緊急回復は押せる(止まるのは使った子のカードだけ)', !(await page.locator('button[aria-label="緊急回復"]').isDisabled()));
    const pass = page.locator('[data-tactics-ex-pass]');
    check('「ターンを進める」が出る', await pass.count() === 1);
    await pass.click();
    for (let k = 0; k < 30; k += 1) {
      if (/(?:TURN|ターン) 2\/20/.test(await text())) break;
      await page.waitForTimeout(500);
    }
    check('「ターンを進める」で敵の番が進み、2ターン目になる', /(?:TURN|ターン) 2\/20/.test(await text()), (await text()).slice(0, 80));
    await tapFirstCard();
    check('次のターンはカードを選べる', (await selectedCount()) > 0);
    await unselectAll();
    await tapSlot(gSlot);
    p = await panel();
    // ★捨て身は「効果が続いているあいだは使えない」(同じWAVEのあいだは丈夫さがもう0なので、回数だけ減るのを防ぐ)
    check('次のターンも同じWAVEなら、捨て身は効果中なので使えない(2/3のまま減らない)', !!p && !p.canUse && /2 \/ 3/.test(p.uses) && /効果/.test(p.why), p && `${p.uses} ${p.why}`);
    await closePanel();

    // --- ② あきらめて、モノリスで新しいランを始める ---
    check('デバッグのバトルからHOMEへ戻れる', await giveUp());
    await closePopups();
    await page.getByRole('button', { name: '設定' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.getByRole('button', { name: 'ヘルプ' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('button', { hasText: /^💊$/ }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-debug-battle-mode]').dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    const dbg2 = await startTacticsPro('モノリス');
    check('新しいラン(モノリス)を始められる', dbg2 === 'ok', dbg2);
    if (dbg2 !== 'ok') throw new Error(dbg2);
    const mSlot = await heroSlot();
    await tapSlot(mSlot);
    p = await panel();
    check('モノリスのEX「みんなをかばう」: 10/10・通常カードと併用できる', !!p && p.name === 'みんなをかばう' && /10 \/ 10/.test(p.uses) && p.withCards === 'yes',
      p && p.text.slice(0, 120));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(600);
    await tapSlot(mSlot);
    p = await panel();
    check('モノリスも使うと 10→9', !!p && /9 \/ 10/.test(p.uses), p && p.uses);
    await closePanel();
    await tapFirstCard();
    check('併用できるEXを使ったターンでも、通常カードを選べる', (await selectedCount()) > 0);

    // --- ④ 剣士モッチー「ソード・コンバージョン」(2026-09-25 ユーザー指示: 片手剣・片手盾・二刀流の3択) ---
    // 本番の入口(公開済み)で、勇者モンにして初期スタイルを二刀流にする。ランキングへは送らない(読み込み直して捨てる)
    await boot();
    await closePopups();
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    const km = await startTacticsPro('剣士モッチー', 'dual');
    check('剣士モッチーを勇者モンにして、配置の画面で初期スタイル(二刀流)を選べる', km === 'ok', km);
    if (km !== 'ok') throw new Error(km);
    const kSlot = await heroSlot();
    check('初期スタイルが枠の札に出る(二刀流)', await page.locator(`[data-tactics-ex-mark="${kSlot}"]`).getAttribute('data-tactics-ex-state') === '二刀流');
    await tapSlot(kSlot);
    p = await panel();
    if (process.env.EX_SHOT_KENSHI) await page.screenshot({ path: process.env.EX_SHOT_KENSHI });
    // 説明だけで3つのスタイルの効き目が読める(2026-09-25 ユーザー指摘「説明があれじゃ効果が分からない」)
    check('剣士モッチーの詳細に、3つのスタイルの効き目が1行ずつ出る', !!p && ['片手剣：', '片手盾：', '二刀流：'].every(w => p.text.includes(w)), p && p.text.slice(0, 260));
    check('二刀流: 力135/丈夫さ75 → 135／37 で、回数は使っていない(5 / 5)', !!p && /135／37/.test(p.text) && /5 \/ 5/.test(p.uses), p && p.text.slice(0, 220));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(300);
    const choices = await page.evaluate(() => [...document.querySelectorAll('[data-tactics-ex-choice]')]
      .map(b => ({ id: b.getAttribute('data-tactics-ex-choice'), disabled: b.disabled })));
    check('「EXスキルを使用」で3つの選択肢が出て、いまのスタイル(二刀流)は選べない',
      JSON.stringify(choices.map(c => c.id)) === '["sword","shield","dual"]' && choices.find(c => c.id === 'dual').disabled
      && !choices.find(c => c.id === 'sword').disabled && !choices.find(c => c.id === 'shield').disabled, JSON.stringify(choices));
    await page.locator('[data-tactics-ex-choice="shield"]').click();
    await page.waitForTimeout(600);
    check('片手盾を選ぶとパネルが閉じ、枠の札が「片手盾」になる', (await panel()) === null
      && await page.locator(`[data-tactics-ex-mark="${kSlot}"]`).getAttribute('data-tactics-ex-state') === '片手盾');
    await tapSlot(kSlot);
    p = await panel();
    check('片手盾: 元のステータスから数え直して 135／210(二刀流の37からではない)', !!p && /135／210/.test(p.text), p && p.text.slice(0, 220));
    await closePanel();

    // --- ⑤ モッチー「ガッツ全開っちー」(2026-09-25 ユーザー指示) ---
    await boot();
    await closePopups();
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    const mo = await startTacticsPro('モッチー');
    check('モッチーを勇者モンにしてタクティクスプロを始められる', mo === 'ok', mo);
    if (mo !== 'ok') throw new Error(mo);
    const moSlot = await heroSlot();
    const party = () => page.evaluate((slot) => {
      const el = document.querySelector(`[data-tactics-party-slot="${slot}"]`);
      return el ? { hp: el.getAttribute('data-tactics-hp'), guts: el.getAttribute('data-tactics-guts') } : null;
    }, moSlot);
    const before = await party();
    await tapSlot(moSlot);
    p = await panel();
    check('「ガッツ全開っちー」: 3/3・カードと併用できる・5ターン・力／丈夫さ 140／140', !!p && p.name === 'ガッツ全開っちー'
      && /3 \/ 3/.test(p.uses) && p.withCards === 'yes' && /5ターン/.test(p.text) && /140／140/.test(p.text), p && p.text.slice(0, 220));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    const after = await party();
    const full = (v) => { const m = /^(\d+)\/(\d+)$/.exec(v || ''); return !!m && m[1] === m[2]; };
    // ★上限も30%上がってから満タン(モッチー ライフ720→936・ガッツ140→182。2026-09-27 に基礎値を600/100から変更)
    check('使うとライフとガッツの上限が30%上がり、そこまで満タンになる(720→936/936・140→182/182)', !!before && !!after && !full(before.guts)
      && after.hp === '936/936' && after.guts === '182/182',
      `${JSON.stringify(before)} → ${JSON.stringify(after)}`);
    check('枠の札が「あと5ターン」になる', await page.locator(`[data-tactics-ex-mark="${moSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと5ターン');
    await tapSlot(moSlot);
    p = await panel();
    check('力／丈夫さが 182／182 に上がり、残りが 2/3', !!p && /182／182/.test(p.text) && /2 \/ 3/.test(p.uses), p && p.text.slice(0, 220));
    await closePanel();
    await tapFirstCard();
    check('使ったターンもモッチーはカードを使える', (await selectedCount()) > 0);

    // --- ⑥〜⑧ ピクシー・ミーア・スネグーラチカ(2026-10-03 ユーザーの案・数字は仮) ---
    const startWith = async (name) => {
      await boot();
      await closePopups();
      await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
      await page.waitForTimeout(600);
      await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
      const r = await startTacticsPro(name);
      check(`${name}を勇者モンにしてタクティクスプロを始められる`, r === 'ok', r);
      if (r !== 'ok') throw new Error(r);
      return heroSlot();
    };
    const limitOf = async () => (await actionCardsOf(page))?.limit ?? null;
    const partyOf = (slot) => page.evaluate((sl) => {
      const el = document.querySelector(`[data-tactics-party-slot="${sl}"]`);
      return el ? { hp: el.getAttribute('data-tactics-hp'), guts: el.getAttribute('data-tactics-guts') } : null;
    }, slot);
    const gutsNow = (v) => { const m = /^(\d+)\/(\d+)$/.exec(v || ''); return m ? Number(m[1]) : -1; };

    // ピクシー「お気に入りの魔法」: 使うと固有技のカードが手札に出る
    const pxSlot = await startWith('ピクシー');
    // バトルの始まりでは、手札の配り直し(initBattle)が少し遅れてもう一度走ることがある。落ち着いてから使う
    await page.waitForTimeout(2500);
    await tapSlot(pxSlot);
    p = await panel();
    check('「お気に入りの魔法」: 3/3・カードと併用できる・3ターン', !!p && p.name === 'お気に入りの魔法' && /3 \/ 3/.test(p.uses) && p.withCards === 'yes' && /3ターン/.test(p.text), p && p.text.slice(0, 220));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    const handTypes = await page.evaluate(() => [...document.querySelectorAll('[data-hand-card]')].map(c => c.getAttribute('data-card-type')));
    const uniqueInHand = handTypes.filter(t => /unique/.test(t || '')).length;
    check('使うと固有技のカードが手札に出ている', uniqueInHand >= 1, `固有技 ${uniqueInHand}枚 / 手札 ${handTypes.join(',')}`);
    check('枠の札が「あと3ターン」になる', await page.locator(`[data-tactics-ex-mark="${pxSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと3ターン');

    // ミーア「オン・ステージ！」: 使うと選べるカード枚数が1枚増え、ボルテージが出る
    const miSlot = await startWith('ミーア');
    const limit0 = await limitOf();
    await tapSlot(miSlot);
    p = await panel();
    check('「オン・ステージ！」: 3/3・カードと併用できる・4ターン', !!p && p.name === 'オン・ステージ！' && /3 \/ 3/.test(p.uses) && p.withCards === 'yes' && /4ターン/.test(p.text), p && p.text.slice(0, 220));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    const limit1 = await limitOf();
    check('使うと1ターンに選べるカードが1枚増える', Number.isInteger(limit0) && limit1 === limit0 + 1, `${limit0} → ${limit1}`);
    await tapSlot(miSlot);
    p = await panel();
    check('詳細に「ボルテージ 0 / 10」が出る', !!p && /ボルテージ 0 \/ 10/.test(p.text), p && p.text.slice(0, 260));
    await closePanel();

    // スネグーラチカ「クリスマスプレゼント」: 各WAVE1回・必ず全員のガッツが戻り、中身が決まる
    const snSlot = await startWith('スネグーラチカ');
    const snBefore = await partyOf(snSlot);
    await tapSlot(snSlot);
    p = await panel();
    check('「クリスマスプレゼント」: 1/1(このWAVE)・カードと併用できる', !!p && p.name === 'クリスマスプレゼント' && /1 \/ 1/.test(p.uses) && /このWAVE/.test(p.uses) && p.withCards === 'yes', p && p.text.slice(0, 260));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(350);
    // 使った直後のカットインの下の行に、何が起きたか(全員のガッツ回復＋中身)が数字つきで出る
    const snNote = await page.evaluate(() => { const el = document.querySelector('[data-ex-cutin-note]'); return el ? el.textContent : ''; });
    check('使った直後に、中身が数字つきで出る(ガッツ20%回復＋ランダムの1つ)', /ガッツが上限の20%回復＋/.test(snNote) && /[0-9]+%|×/.test(snNote.split('＋')[1] || ''), snNote);
    await page.waitForTimeout(550);
    const snAfter = await partyOf(snSlot);
    check('使うとガッツが増える(必ず上限の20%・満タンなら変わらない)', !!snBefore && !!snAfter && gutsNow(snAfter.guts) >= gutsNow(snBefore.guts), `${JSON.stringify(snBefore)} → ${JSON.stringify(snAfter)}`);
    await tapSlot(snSlot);
    p = await panel();
    check('使ったあとは 0 / 1(このWAVE)・詳細に「プレゼントの中身」が出る', !!p && /0 \/ 1/.test(p.uses) && /プレゼントの中身/.test(p.text), p && p.text.slice(0, 300));
    await closePanel();

    // --- ⑨⑩ ウンディーネ「生命の泉」・ヤオビクニ「悠久の刻」(2026-10-03 ユーザーの案) ---
    const unSlot = await startWith('ウンディーネ');
    const unBefore = await partyOf(unSlot);
    await tapSlot(unSlot);
    p = await panel();
    check('「生命の泉」: 5/5・カードと併用できる・3ターン', !!p && p.name === '生命の泉' && /5 \/ 5/.test(p.uses) && p.withCards === 'yes' && /3ターン/.test(p.text), p && p.text.slice(0, 220));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(500);
    const targets = await page.evaluate(() => [...document.querySelectorAll('[data-tactics-ex-target]')].map(b => ({ slot: b.getAttribute('data-tactics-ex-target'), downed: b.getAttribute('data-tactics-ex-target-downed'), text: b.textContent.trim().slice(0, 40) })));
    check('「EXスキルを使用」で「だれに使う？」の一覧が出る(WAVE1は自分だけ)', targets.length === 1 && String(targets[0].slot) === String(unSlot) && targets[0].downed === 'no', JSON.stringify(targets));
    await page.locator(`[data-tactics-ex-target="${unSlot}"]`).click();
    await page.waitForTimeout(900);
    const unAfter = await partyOf(unSlot);
    const maxOf = (v) => { const m = /^(\d+)\/(\d+)$/.exec(v || ''); return m ? Number(m[2]) : -1; };
    check('選んだ味方のライフが上限アップ(+30%)のうえ満タンになり、ガッツも戻る', !!unBefore && !!unAfter && maxOf(unAfter.hp) === Math.floor(maxOf(unBefore.hp) * 1.3)
      && unAfter.hp === `${maxOf(unAfter.hp)}/${maxOf(unAfter.hp)}` && gutsNow(unAfter.guts) > gutsNow(unBefore.guts), `${JSON.stringify(unBefore)} → ${JSON.stringify(unAfter)}`);
    await tapSlot(unSlot);
    p = await panel();
    check('使ったあとは 4 / 5・詳細に「生命の泉の対象」が出る', !!p && /4 \/ 5/.test(p.uses) && /生命の泉の対象/.test(p.text), p && p.text.slice(0, 300));
    await closePanel();

    // --- ⑫-5 ハム「ハムボクシング」(2026-10-05 ユーザー指定) ---
    const hmSlot = await startWith('ハム');
    await page.waitForTimeout(1500);
    await tapSlot(hmSlot);
    p = await panel();
    check('「ハムボクシング」: 5/5・カードと併用できる・3ターン', !!p && p.name === 'ハムボクシング' && /5 \/ 5/.test(p.uses) && p.withCards === 'yes' && /3ターン/.test(p.text), p && p.text.slice(0, 260));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    check('使うと距離枠の札が「反撃1・あと3」になる', await page.locator(`[data-tactics-ex-mark="${hmSlot}"]`).getAttribute('data-tactics-ex-state') === '反撃1・あと3');
    await tapSlot(hmSlot);
    p = await panel();
    check('詳細に「カウンター 1（クロスカウンターの威力：与ダメ×2…）」が出る', !!p && /カウンター 1（クロスカウンターの威力：与ダメ×2/.test(p.text), p && p.text.slice(0, 300));
    await closePanel();

    // --- ⑫-4 スエゾー「サイコロックオン」(2026-10-05 ユーザー指定) ---
    const szSlot = await startWith('スエゾー');
    await page.waitForTimeout(1500);
    await tapSlot(szSlot);
    p = await panel();
    check('「サイコロックオン」: 3/3・カードと併用できる・5ターン', !!p && p.name === 'サイコロックオン' && /3 \/ 3/.test(p.uses) && p.withCards === 'yes' && /5ターン/.test(p.text), p && p.text.slice(0, 260));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    check('使うと距離枠の札が「あと5ターン」になる', await page.locator(`[data-tactics-ex-mark="${szSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと5ターン');

    // --- ⑫-3 オボロゲソウ「おぼろ返し」(2026-10-05 ユーザー選択) ---
    const obSlot = await startWith('オボロゲソウ');
    await page.waitForTimeout(1500);
    await tapSlot(obSlot);
    p = await panel();
    check('「おぼろ返し」: 5/5・カードと併用できる・3ターン', !!p && p.name === 'おぼろ返し' && /5 \/ 5/.test(p.uses) && p.withCards === 'yes' && /3ターン/.test(p.text), p && p.text.slice(0, 260));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    check('使うと距離枠の札が「あと3ターン」になる', await page.locator(`[data-tactics-ex-mark="${obSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと3ターン');

    // --- ⑫-2 プラント「緑のめぐみ」(2026-10-05 ユーザー指示) ---
    const plSlot = await startWith('プラント');
    await page.waitForTimeout(1500);
    await tapSlot(plSlot);
    p = await panel();
    check('「緑のめぐみ」: 5/5・カードと併用できる・5ターン', !!p && p.name === '緑のめぐみ' && /5 \/ 5/.test(p.uses) && p.withCards === 'yes' && /5ターン/.test(p.text), p && p.text.slice(0, 260));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    check('使うと距離枠の札が「あと5ターン」になる', await page.locator(`[data-tactics-ex-mark="${plSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと5ターン');
    await tapSlot(plSlot);
    p = await panel();
    check('詳細が「効果中・あと5ターン」で、ちから／丈夫さが「EXで変化中」になる', !!p && /効果中・あと5ターン/.test(p.text) && /EXで変化中/.test(p.text), p && p.text.slice(0, 300));
    await closePanel();

    // --- ⑫ ライガー「雷狼影」(2026-10-05 ユーザー指示) ---
    const tgSlot = await startWith('ライガー');
    await page.waitForTimeout(1500);
    await tapSlot(tgSlot);
    p = await panel();
    check('「雷狼影」: 5/5・カードと併用できる・6ターン(ため3＋雷纏3)', !!p && p.name === '雷狼影' && /5 \/ 5/.test(p.uses) && p.withCards === 'yes' && /6ターン/.test(p.text), p && p.text.slice(0, 260));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    check('使うと距離枠の札に「雷0・あと3」(雷の数と残りターン)が出る', await page.locator(`[data-tactics-ex-mark="${tgSlot}"]`).getAttribute('data-tactics-ex-state') === '雷0・あと3');
    await tapSlot(tgSlot);
    p = await panel();
    check('詳細に「雷 0（ためている。あと3ターンで雷纏が始まる）」が出る', !!p && /雷 0（ためている。あと3ターンで雷纏が始まる）/.test(p.text), p && p.text.slice(0, 300));
    const tgState = await page.evaluate(() => ({ pill: document.querySelector('[data-tactics-ex-state-pill]')?.textContent || '', remain: document.querySelector('[data-tactics-ex-remain]')?.textContent || '' }));
    check('詳細の上に状態のひとこと(効果中)と、「残り」の行(雷をためる あと3ターン)が出る', /効果中/.test(tgState.pill) && /雷をためる あと3ターン/.test(tgState.remain), JSON.stringify(tgState));
    await closePanel();

    // --- ⑪ パンドラ「パンドラの箱」(2026-10-03 ユーザーの案・数字は仮。ひとりだけの盤面) ---
    const pdSlot = await startWith('パンドラ');
    const pdLimit0 = await limitOf();
    const pdBefore = await partyOf(pdSlot);
    await tapSlot(pdSlot);
    p = await panel();
    check('「パンドラの箱」: 3/3・カードと併用できる・3ターン', !!p && p.name === 'パンドラの箱' && /3 \/ 3/.test(p.uses) && p.withCards === 'yes' && /3ターン/.test(p.text), p && p.text.slice(0, 220));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    const pdLimit1 = await limitOf();
    // 悪魔・天使の姿の絵は、箱を使ったときに先読みされ、実際に読める(読めないと切り替えで絵が消える)
    const pdArt = await page.evaluate(async () => {
      const urls = [typeof PANDORA_DEVIL_IMG === 'string' ? PANDORA_DEVIL_IMG : '', typeof PANDORA_ANGEL_IMG === 'string' ? PANDORA_ANGEL_IMG : ''];
      const out = [];
      for (const u of urls) { try { const r = u ? await fetch(u) : null; out.push(!!r && r.ok); } catch (e) { out.push(false); } }
      return out;
    });
    check('悪魔・天使の姿の絵が読める', pdArt.length === 2 && pdArt.every(Boolean), JSON.stringify(pdArt));
    const pdPair = await page.evaluate((sl) => { const el = document.querySelector(`[data-slot-index="${sl}"] [data-pandora-pair], [data-tactics-attack-image="${sl}"] [data-pandora-pair]`) || document.querySelector('[data-pandora-pair]'); return el ? el.querySelectorAll('img').length : 0; }, pdSlot);
    check('箱のあいだ、パンドラの枠に悪魔と天使の2体が並ぶ', pdPair === 2, `img ${pdPair}`);
    check('使うと1ターンに選べるカードが1枚増える(パンドラ自身が2枚使える)', Number.isInteger(pdLimit0) && pdLimit1 === pdLimit0 + 1, `${pdLimit0} → ${pdLimit1}`);
    check('枠の札が「あと3ターン」になる', await page.locator(`[data-tactics-ex-mark="${pdSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと3ターン');
    const pdPass = page.locator('[data-tactics-ex-pass]');
    check('「ターンを進める」が出る', await pdPass.count() === 1);
    await pdPass.click();
    for (let k = 0; k < 30; k += 1) {
      if (/(?:TURN|ターン) 2\/20/.test(await text())) break;
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1500);
    const pdAfter = await partyOf(pdSlot);
    const pdMax = maxOf(pdBefore.hp), pdCost = Math.floor(pdMax * 0.3);
    check('1ターン目の終わりに、最大ライフの30%ぶん(以上)ライフが減っている', !!pdAfter && Number(pdAfter.hp.split('/')[0]) <= pdMax - pdCost, `${JSON.stringify(pdBefore)} → ${JSON.stringify(pdAfter)}(払う ${pdCost})`);
    check('2ターン目になり、枠の札が「あと2ターン」になる', /(?:TURN|ターン) 2\/20/.test(await text())
      && await page.locator(`[data-tactics-ex-mark="${pdSlot}"]`).getAttribute('data-tactics-ex-state') === 'あと2ターン', (await text()).slice(0, 80));

    const ybSlot = await startWith('ヤオビクニ');
    await tapSlot(ybSlot);
    p = await panel();
    check('「悠久の刻」: 2/2・カードと併用できる', !!p && p.name === '悠久の刻' && /2 \/ 2/.test(p.uses) && p.withCards === 'yes', p && p.text.slice(0, 220));
    check('使う前は TURN 1/20', /(?:TURN|ターン) 1\/20/.test(await text()), (await text()).slice(0, 80));
    await page.locator('[data-tactics-ex-use]').click();
    await page.waitForTimeout(900);
    const ybPass = page.locator('[data-tactics-ex-pass]');
    check('「ターンを進める」が出る', await ybPass.count() === 1);
    await ybPass.click();
    let sawStop = false;
    for (let k = 0; k < 24; k += 1) {
      if (/時間停止/.test(await text())) sawStop = true;
      if (!(await page.locator('[data-tactics-ex-pass]').count()) === false && k > 4) break;
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(2500);
    const ybText = await text();
    check('時間が止まったターンは数えない(使ったあとも TURN 1/20 のまま)', /(?:TURN|ターン) 1\/20/.test(ybText) && !/(?:TURN|ターン) 2\/20/.test(ybText), ybText.slice(0, 80));
    await tapSlot(ybSlot);
    p = await panel();
    check('使ったあとは 1 / 2・同じターンの数字ではもう一度使えない', !!p && /1 \/ 2/.test(p.uses) && /このターンはもう使った/.test(p.text), p && p.text.slice(0, 300));
    await closePanel();
    check('実行時エラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで確かめられた', false, String(e).slice(0, 200));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

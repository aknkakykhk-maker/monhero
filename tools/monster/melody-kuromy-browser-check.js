#!/usr/bin/env node
// メロディー・クロミーを実際のブラウザで遊んで、効き目が画面に出るか・止まらないかを確かめる(2026-10-08 正式実装)。
//
//   node tools/monster/melody-kuromy-browser-check.js
//
// 式の形は melody-kuromy-effects-check.js が見る。ここは「本当に遊べるか」を見る。
// 土台(起動・難易度・勇者えらび・配置・カードの進め方)は ghost-browser-check.js をそのまま写した。
//   ① タクティクスプロでメロディーを勇者モンにする。クッキー0個ではEXを使えない(理由が出る)
//   ② メロディーのカードでターンを進めると、クッキーが貯まり、バトル画面の札に出る
//   ③ EX「おねがい♪メロディボックス」を使うと、クッキーの数が文に出て、札が消える(0個へ戻る)
//   ④ クロミーで同じく、攻撃を当てると黒音符が貯まり、EX「悪夢全開！メロディ・キー」で敵の状態の列に「悪夢全開」が出る
//   ⑤ 貯まった数は、その子の枠にも「マーク×数」(data-stack-mark)で常に出て、札の数と合う(0個のときは出さない。2026-10-13 社長の決定)
//      EXの札には残り回数(EX×数)、EXを使うと枠に残りターン(⏳nT)が出る
const { passTitle } = require('../boot/pass-boot');
const { useClearIfAsked, turnOf, isClear, clearSlotMark, clearTeamText } = require('../battle/lib/battle-page-read');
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
const http = require('http');
const path = require('path');
const fs = require('fs');

const root = path.resolve(TOOLS_DIR, '..');
const PORT = 8997;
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
    // ★Service Worker を止める。下の page.route(data/enemy-monsters.js の敵ライフの書き換え)は、Service Worker が返した読み込みには掛からない。
    //   2026-10-27 の #3868 からデータの JS も Service Worker が返すようになり、書き換えが効かず WAVE1 の敵が1手で倒れて落ちていた
    const page = await browser.newPage({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' });
    await useClearIfAsked(page); // CLEAR=1 で新しいタクティクスの画面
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
      // 剣士モッチー(円盤石で解放するレア)も勇者モンに選べるようにする。検査のまっさらなデータだけの話
      localStorage.setItem('mh_unlocked_monsters', JSON.stringify(['Mocchi','Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','KenshiMocchi','Mia','Snegurochka','Undine','Yaobikuni','Pandora','Ghost','Spooky','Melody','Kuromy']));
      // すぐ消える表示(ポップアップ)は、出た瞬間に文を拾ってためる
      document.addEventListener('DOMContentLoaded', () => {
        window.__pops = [];
        // 運しだいの結果は画面上の帯(data-battle-luck-banner)に出る。「帯:見出し 結果」の形でためる(2026-10-06)
        new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) { if (n.nodeType === 1) n.querySelectorAll?.('[data-battle-luck-banner]').forEach(b => { if (!b.__seen) { b.__seen = true; window.__pops.push(`帯:${b.querySelector('[data-battle-luck-title]')?.textContent} ${b.querySelector('[data-battle-luck-result]')?.textContent}`); window.__bannerGeo = window.__bannerGeo || []; const r = b.getBoundingClientRect(), res = b.querySelector('[data-battle-luck-result]'); window.__bannerGeo.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: innerWidth, vh: innerHeight, cut: !!res && res.scrollWidth > res.clientWidth + 1 }); } }); if (n.nodeType === 1 && n.matches?.('[data-battle-luck-banner]') && !n.__seen) { n.__seen = true; window.__pops.push(`帯:${n.querySelector('[data-battle-luck-title]')?.textContent} ${n.querySelector('[data-battle-luck-result]')?.textContent}`); window.__bannerGeo = window.__bannerGeo || []; const r = n.getBoundingClientRect(), res = n.querySelector('[data-battle-luck-result]'); window.__bannerGeo.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: innerWidth, vh: innerHeight, cut: !!res && res.scrollWidth > res.clientWidth + 1 }); } const t = (n.textContent || '').trim(); if (t && t.length < 120 && /🎩|トリックスタート|コイン|運命の輪|乱心|オフリィアボイド|トリックコンフューズ|完全回避|意味不明/.test(t)) window.__pops.push(t); } })
          .observe(document.documentElement, { childList: true, subtree: true });
      });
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
    const selectedCount = () => page.evaluate(() => {
      const m = document.body.innerText.match(/Action Cards\s*(\d+)\/(\d+)/i);
      return m ? Number(m[1]) : null;
    });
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

    // 攻撃カードを1枚選んで勇者モンの枠へ置き、行動を押してターンを進める
    const closeExPanel = async () => {
      if (await page.evaluate(() => !!document.querySelector('[data-tactics-ex-panel]'))) {
        await page.evaluate(() => document.querySelector('[data-tactics-ex-close]')?.click());
        await page.waitForTimeout(400);
      }
    };
    const turnNo = async () => turnOf(await text());
    const playAttackTurn = async (attack = true) => {
      const before = await turnNo();
      const s = await heroSlot();
      // attack:false のときはガード・回復・強化・ドローのカード(敵を倒さずにターンだけ進める)
      // attack:'unique' のときは固有技(手札に無ければ、敵を倒さないよう攻撃以外のカードでつなぐ)
      const idx = await page.evaluate((res) => {
        const cards = [...document.querySelectorAll('[data-hand-card]')];
        for (const re of res) {
          const i = cards.findIndex(c => c.getAttribute('data-card-usable') === 'true' && new RegExp(re).test(c.getAttribute('data-card-type') || ''));
          if (i >= 0) return i;
        }
        return -1;
      }, attack === 'unique' ? ['^unique$', '^(guard|weak_guard|heal|buff|draw)$', 'atk'] : attack ? ['atk'] : ['^(guard|weak_guard|heal|buff|draw)$']);
      if (idx >= 0) {
        await page.locator('[data-hand-card]').nth(idx).click({ timeout: 10000 }).catch(() => {});
        await page.waitForTimeout(600);
        await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => !x.disabled && x.offsetParent && /\(使用中\)/.test(x.textContent)); if (b) b.click(); });
        await page.waitForTimeout(400);
        await closeExPanel();
        if (s != null) await tapSlot(s);
      }
      // ★置き先の決まっているカードで枠を押すと、その子のEXの詳細が開くことがある。開いていたら閉じてから進める
      await closeExPanel();
      await page.evaluate(() => document.querySelector('[data-battle-action]')?.click());
      for (let k = 0; k < 60; k += 1) {
        await page.waitForTimeout(500);
        const now = await turnNo();
        if (now != null && before != null && now !== before) break;
        if (/WAVE 2\/10|GAME OVER|クリア/.test(await text())) break;
      }
      await page.waitForTimeout(800);
      return idx >= 0 && (await turnNo()) !== before;
    };
    const pops = () => page.evaluate(() => (window.__pops || []).slice());
    // その枠の子のEXを使う(枠をタップ → 詳細の「使う」)。使えたら true
    const useEx = async (slot) => {
      await tapSlot(slot);
      const can = await page.evaluate(() => { const b = document.querySelector('[data-tactics-ex-use]'); return !!b && !b.disabled; });
      if (!can) { await page.evaluate(() => document.querySelector('[data-tactics-ex-close]')?.click()); return false; }
      await page.locator('[data-tactics-ex-use]').click();
      await page.waitForTimeout(900);
      return true;
    };

    // バトル画面の札(勇者特性のスタック)と、敵の状態の列の文
    const bodyText = () => page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    // 「🍪6/10」などの札の文。新しいタクティクスの画面では「全員の強化」の窓の中
    const stackText = async () => (await isClear(page) ? clearTeamText(page) : bodyText());
    // 敵を倒さないうちにスタックを貯めたいので、敵のライフを40倍にする(検査の中で読み込むファイルを書き換えるだけ)
    await page.route(/data\/enemy-monsters\.js/, async (route) => {
      const res = await route.fetch();
      const body = (await res.text()).replace(/baseHp:(\d+)/g, (m, n) => `baseHp:${Number(n) * 40}`);
      await route.fulfill({ response: res, body });
    });
    const startWith = async (name) => {
      await boot();
      await closePopups();
      // すぐ消える表示(ポップアップ・帯)の文を、起動のたびにその場で見張ってためる
      await page.evaluate(() => {
        window.__pops = [];
        new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) {
          if (n.nodeType !== 1) continue; const t = (n.textContent || '').trim(); if (t && t.length < 120) window.__pops.push(t);
        } }).observe(document.body, { childList: true, subtree: true });
      });
      await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
      await page.waitForTimeout(600);
      await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
      return startTacticsPro(name);
    };

    // ---- メロディー ----
    const started = await startWith('メロディー');
    check('タクティクスプロをメロディーで始められる', started === 'ok', started);
    if (started === 'ok') {
      const mSlot = await heroSlot();
      // 枠の「マーク×数」。{ count, inSlot } … 数と、枠の中に収まっているか
      const slotMark = async (slot, kind) => (await isClear(page)) ? clearSlotMark(page, slot, kind) : page.evaluate(([i, k]) => {
        const box = document.querySelector(`button[data-slot-index="${i}"]`);
        // ★2026-10-30: タクティクスでは「マーク×数」が効果の札(ExEffectChips)にまとまった。
        //   溜まる物は data-ex-effect="stack:種類"・data-stack-count、EXの残りターンはその子のEXの札の data-ex-turns(data-ex-from-slot がその枠)
        const m = box && (k === 'exTurns'
          ? (box.querySelector('[data-stack-mark="exTurns"]') || box.querySelector(`[data-ex-effect-kind="buff"][data-ex-from-slot="${i}"][data-ex-turns]`))
          : (box.querySelector(`[data-stack-mark="${k}"]`) || box.querySelector(`[data-ex-effect="stack:${k}"]`)));
        if (!m) return null;
        const a = box.getBoundingClientRect(), b = m.getBoundingClientRect();
        const count = Number(m.getAttribute('data-stack-count') ?? m.getAttribute('data-ex-turns'));
        const hidden = m.hasAttribute('data-ex-effect-hidden');
        return { count, inSlot: hidden || (b.left >= a.left && b.right <= a.right && b.top >= a.top && b.bottom <= a.bottom) };
      }, [slot, kind]);
      const chipCount = async (mark) => { const m = (await stackText()).match(new RegExp(mark + '(\\d+)\\/10')); return m ? Number(m[1]) : 0; };
      const m0 = await slotMark(mSlot, 'cookie');
      check('クッキー0個のうちは、メロディーの枠にクッキーのマークを出さない(×0は出さない)', m0 === null, JSON.stringify(m0));
      await tapSlot(mSlot);
      const p0 = await panel();
      check('クッキー0個のうちは、EXを使えず理由が出る', p0 && !p0.canUse && /クッキーが1つも無い/.test(p0.why), p0 ? `${p0.name} / ${p0.why}` : '詳細が開かない');
      await closePanel();
      let played = 0;
      for (let k = 0; k < 3; k += 1) if (await playAttackTurn(true)) played += 1;
      const pm = await pops();
      check('メロディーのカードでターンを進められた', played > 0, `${played}回`);
      check('カードを使うとクッキーが増える(🍪 クッキー n/10)', pm.some(t => /🍪 クッキー \d+\/10/.test(t)), pm.slice(0, 10).join(' / '));
      check('バトル画面の札にクッキーの数が出る', /🍪\d+\/10/.test(await stackText()));
      const m1 = await slotMark(mSlot, 'cookie'), c1 = await chipCount('🍪');
      check('枠のクッキーのマークの数が、札の数と合う', m1 && c1 > 0 && m1.count === c1 && m1.inSlot, `${JSON.stringify(m1)} / 札 ${c1}`);
      const exBefore = await page.evaluate((i) => document.querySelector(`[data-tactics-ex-mark="${i}"]`)?.textContent.trim() || '', mSlot);
      check('EXの札に、あと何回使えるかが「EX×数」(新しい画面は「EX 数回」)で出る', (await isClear(page) ? /^EX \d+回$/ : /^EX×\d+$/).test(exBefore), exBefore);
      check('使える状態になったEXを使える', await useEx(mSlot));
      const exTurns = await slotMark(mSlot, 'exTurns');
      check('EXを使うと、枠に残りターン(⏳nT)が出る', exTurns && exTurns.count >= 1 && exTurns.inSlot, JSON.stringify(exTurns));
      // MK_SHOT=<フォルダ> を付けると、残りターンが減っていく所を静止画に残す(報告用)
      const shotDir = process.env.MK_SHOT || '';
      if (shotDir) await page.screenshot({ path: `${shotDir}/real-melody-ex-${exTurns ? exTurns.count : 0}T.png` });
      const pm2 = await pops();
      check('使うとカットインとポップアップが出る', pm2.some(t => /EX おねがい♪メロディボックス！/.test(t)), pm2.slice(-6).join(' / '));
      await page.evaluate(() => document.querySelector('[data-battle-log-open], button[aria-label="ログ"]')?.click());
      for (let i = 0; i < 40 && !/クッキー\d+個を配った/.test(await bodyText()); i++) await page.waitForTimeout(200); // 決まった0.4秒ではなく、ログの窓が描かれるまで待つ(混んだ台でだけ赤になっていた)
      const logText = await bodyText();
      check('使った個数と効き目がログに残る', /クッキー\d+個を配った/.test(logText), logText.slice(-200));
      await page.evaluate(() => [...document.querySelectorAll('button')].find(x => x.offsetParent && /^(閉じる|×)$/.test(x.textContent.trim()))?.click());
      await page.waitForTimeout(400);
      check('使うとクッキーは0個に戻り、札が消える', !/🍪\d+\/10/.test(await stackText()));
      const m2 = await slotMark(mSlot, 'cookie');
      check('使って0個に戻ると、枠のクッキーのマークも消える', m2 === null, JSON.stringify(m2));
      check('EXを使ったあともターンを進められる', await playAttackTurn(true));
      const exTurns2 = await slotMark(mSlot, 'exTurns');
      check('ターンを進めると、残りターンが1つ減る', exTurns && exTurns2 && exTurns2.count === exTurns.count - 1, `${exTurns && exTurns.count} → ${exTurns2 && exTurns2.count}`);
      if (shotDir && exTurns2) await page.screenshot({ path: `${shotDir}/real-melody-ex-${exTurns2.count}T.png` });
      if (exTurns2 && exTurns2.count > 1 && await playAttackTurn(true)) {
        const exTurns3 = await slotMark(mSlot, 'exTurns');
        check('残りターンが1になると、赤く光る札になる', !!exTurns3 && exTurns3.count === 1 && (await isClear(page)) ? exTurns3.last : !!exTurns3 && exTurns3.count === 1 && await page.evaluate((i) => { const box = document.querySelector(`button[data-slot-index="${i}"]`); return box?.querySelector('[data-stack-mark="exTurns"]')?.getAttribute('data-stack-last') === 'true' || box?.querySelector(`[data-ex-effect-kind="buff"][data-ex-from-slot="${i}"][data-ex-turns]`)?.getAttribute('data-ex-last') === 'true'; }, mSlot), JSON.stringify(exTurns3));
        if (shotDir && exTurns3) await page.screenshot({ path: `${shotDir}/real-melody-ex-${exTurns3.count}T.png` });
      }
    }

    // ---- クロミー ----
    const started2 = await startWith('クロミー');
    check('タクティクスプロをクロミーで始められる', started2 === 'ok', started2);
    if (started2 === 'ok') {
      const kSlot = await heroSlot();
      let played = 0;
      for (let k = 0; k < 3; k += 1) if (await playAttackTurn(true)) played += 1;
      const pk = await pops();
      check('クロミーの攻撃でターンを進められた', played > 0, `${played}回`);
      check('攻撃を当てると黒音符が増える(🎵 黒音符 n/10)', pk.some(t => /🎵 黒音符 \d+\/10/.test(t)), pk.slice(0, 10).join(' / '));
      check('バトル画面の札に黒音符の数が出る', /🎵\d+\/10/.test(await stackText()));
      const k1 = (await isClear(page)) ? ((m) => (m && m.inSlot ? m.count : null))(await clearSlotMark(page, kSlot, 'note')) : await page.evaluate((i) => { const m = document.querySelector(`button[data-slot-index="${i}"] [data-stack-mark="note"]`) || document.querySelector(`button[data-slot-index="${i}"] [data-ex-effect="stack:note"]`); return m ? Number(m.getAttribute('data-stack-count')) : null; }, kSlot);
      const kc = ((await stackText()).match(/🎵(\d+)\/10/) || [])[1];
      check('枠の黒音符のマークの数が、札の数と合う', k1 != null && k1 > 0 && String(k1) === kc, `マーク ${k1} / 札 ${kc}`);
      check('EX「悪夢全開！メロディ・キー」を使える', await useEx(kSlot));
      const pk2 = await pops();
      check('使うとカットインとポップアップが出る', pk2.some(t => /EX 悪夢全開！メロディ・キー！/.test(t)), pk2.slice(-6).join(' / '));
      check('敵の状態の列に「悪夢全開」が出る', /悪夢全開/.test(await bodyText()));
      check('EXを使ったあともターンを進められる', await playAttackTurn(true));
    }
    check('実行時エラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで確かめられた', false, String(e).slice(0, 300));
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();

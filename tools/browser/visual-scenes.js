// 見た目の点検(r1119-014 PR3): モンヒロ全体の「撮る場面」の一覧。
//
// どの場面も、ボット用のまっさらなブラウザに「しばらく遊んでいる人」の種(tools/playbot/lib/seeds.js の veteranSeed)を入れ、
// HOME から人と同じボタンを押して開く。デバッグの合言葉・DEBUG MENU は使わない。通信はにせの Supabase が受け止める
// (本番の保存・ランキングへは送らない。tools/playbot/lib/session.js)。
//
// 1件 = { id(英数字・止め絵のファイル名), area(画面のまとまり), name(日本語の名前), go(s) … HOME から開く手順 }
//   go は true/false を返す(開けなかったら false。報告に「開けなかった」と出る)。
//   steps(正規表現の並び)だけで足りる場面は via([...]) で書く。
// group: 'monsuc' の場面は既定では撮らない(モンサクは直しの公開のあとに回す。--with-monsuc で撮る)。
// モンサクの奥の画面(育成の途中・大会・合体など約200場面)は、既存の撮影の道具を使う(下の MONSUC_DEEP。visual-shoot.js --monsuc-deep)。
'use strict';

// 正規表現の並びを、HOME から順に押す
// ★小さい横(568×320)ではボタンが画面の下に隠れていることが多いので、見えていなければスクロールして出してから押す
// HOME の作り直し(2026-11-27 r1126-073)で、ミッション・ギフト・更新履歴・設定はメニュー☰の中、助手の吹き出しは顔だけが既定になった。
//   見つからないときは、HOME の閉じた物(メニュー☰・吹き出し)を開いてから、もう一度だけ探す
//   (閉じたメニューの中のボタンは読み上げには残るので「見つかった」ことになるが、目に見えないので押せない。先に開く)
const openHomeFolds = (s, re) => s.page.evaluate((src) => {
  const r = new RegExp(src); let did = false;
  const label = (el) => (el.getAttribute('aria-label') || el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const menu = document.querySelector('[data-home-menu-btn]');
  if (menu && menu.getAttribute('aria-expanded') !== 'true' && [...document.querySelectorAll('.mh-home-menu button')].some((b) => r.test(label(b)))) { menu.click(); did = true; }
  if (/のメニューを開く|詳しく/.test(src) && document.querySelector('[data-home-assistant-toggle="show"]') && typeof HOME_ASSISTANT_COMMENT_STORE !== 'undefined') { HOME_ASSISTANT_COMMENT_STORE.setOn(true); did = true; }
  return did;
}, re.source).catch(() => false);
// 助手どうしの会話が待っている時間は、同じボタンの名前が「助手どうしの会話を見る」に変わり、押すと先に会話が開く(12/24 の15時がそうで、この日の撮り比べが全部止まった)。名前でなくボタンの印で押し、会話を閉じて、一言が出るまでくり返す
//   2026-12-24 から会話は顔でなく右どなりの印で開く。前の版と同じだけ会話を見終えてから撮る(見た・見ないの差で、友情の画面の数が違って見えた)
// HOME の吹き出しは、レイドの絵などに重なると1段詰めた形になり、その後は戻らない(69-home-talk.jsx の HOME_TALK_FIT)。開いた直後の、絵が寄っていく途中に測ると
//   一瞬の重なりで詰めた形に固まり、同じ版でも2通りの絵になる(2026-12-24 触っていない PR 3本が「助手のメニュー」10.71% で赤)。
//   動きを止めてから、画面の大きさが変わった時と同じ道で、いちばんゆったりした形から決め直させる
const settleHomeTalk = async (s) => {
  if (!(await s.page.locator('.mh-home-assistant .mh-talk').count())) return;
  await s.wait(1000); // 絵が寄り終わるまで
  await s.page.addStyleTag({ content: require('./stable-shot').FREEZE }).catch(() => {});
  await s.page.evaluate(() => {
    const own = Object.getOwnPropertyDescriptor(window, 'innerHeight'), tell = () => window.dispatchEvent(new Event('resize'));
    Object.defineProperty(window, 'innerHeight', { value: window.innerHeight + 1, configurable: true, writable: true }); tell();
    Object.defineProperty(window, 'innerHeight', own); tell();
  });
  await s.wait(1600); // 詰め方を決める測り(0.7秒ごと)が2回まわるまで
};
const showHomeComment = async (s) => { for (let i = 0; i < 3 && (await s.page.locator('[data-home-talk-sign]').count()); i++) { await s.page.locator('[data-home-talk-sign]').first().click({ force: true }).catch(() => {}); await s.wait(700); await s.page.locator('[data-assistant-peer-close]').first().click({ timeout: 1500 }).catch(() => {}); await s.wait(300); } for (let i = 0; i < 4 && !(await s.page.locator('.mh-home-assistant').count()); i++) { const b = s.page.locator('button.mh-home-assistant-show'); if (!(await b.count())) return; await b.first().click({ force: true }).catch(() => {}); await s.wait(700); await s.dismissOverlays(10); await s.wait(300); } await settleHomeTalk(s); };
const tapAny = async (s, re) => {
  if (await openHomeFolds(s, re)) await s.wait(600);
  if (await s.tapLabel(re, 1500)) return true;
  const hit = await s.page.evaluate((src) => {
    const re = new RegExp(src);
    const els = [...document.querySelectorAll('button, [role="button"], a[href]')].filter((el) => !el.disabled && el.getClientRects().length);
    const el = els.find((x) => re.test((x.getAttribute('aria-label') || x.innerText || '').replace(/\s+/g, ' ').trim()));
    if (!el) return false;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    return true;
  }, re.source).catch(() => false);
  if (!hit) return false;
  await s.wait(500);
  return s.tapLabel(re, 1500);
};
// keepLast … 最後に開くのが窓(「閉じる」の付いた更新履歴・音量設定など)のとき。押したあとに重なりを閉じると、
//   開いた窓そのものを閉じて親の画面を撮ってしまう(2026-11-21 r1119-066④。点検で「開いていない」と出た4場面の原因)
const via = (steps, { keepLast = false } = {}) => async (s) => {
  for (let i = 0; i < steps.length; i++) {
    if (!(await tapAny(s, steps[i]))) return false;
    if (keepLast && i === steps.length - 1) { await s.wait(900); break; }
    await s.dismissOverlays(6);
  }
  return true;
};

// 期間イベント(聖夜の名探偵)を HOME の帯から開く(帯の読み上げはイベントの見出しで変わるので、帯の印 data-home-event-banner を押す)
const openXmas = (steps, o) => async (s) => {
  const ok = await s.page.evaluate(() => { const b = [...document.querySelectorAll('[data-home-xmas-entry-strip] button, [data-home-xmas-entry] , [data-home-event-banner]')].find((x) => x.getClientRects().length); if (!b) return false; b.click(); return true; }).catch(() => false);
  if (!ok) return false;
  await s.wait(1500); await s.dismissOverlays(6);
  return steps.length ? via(steps, o)(s) : true;
};

// 助手ライフを開いて、画面の下端のタブ(家・町・友情・フレンド・マスモン)を字で探して押す
const lifeTab = (label) => async (s) => {
  if (!(await homeBtn('助手ライフ')(s))) return false;
  await s.wait(1200); await s.dismissOverlays(6);
  const ok = await s.page.evaluate((t) => { const h = innerHeight; const b = [...document.querySelectorAll('button')].filter((x) => { const r = x.getBoundingClientRect(); return r.height && r.bottom > h - 90 && (x.innerText || '').replace(/\s+/g, '').endsWith(t); }).pop(); if (!b) return false; b.click(); return true; }, label).catch(() => false);
  await s.wait(1200);
  return ok;
};

// イベント回想を開く(プロフィール → イベント回想 → 先頭のまとまり)。end=true なら1話目を再生して締めの「終わり」まで送る
const openReplay = async (s, end) => {
  if (!(await via([/^プロフィールを開く$/])(s))) return false;
  const click = (sel, re) => s.page.evaluate(([q, r]) => { const b = [...document.querySelectorAll(q)].find((x) => !r || new RegExp(r).test(x.innerText || '')); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; }, [sel, re]).catch(() => false);
  // 2026-11-23 プロフィール案B: 扉「思い出」→ ジャンル「期間イベント」→ シリーズ。案B より前の版(撮り比べの main 側)は一番下の「イベント回想」から
  if (!(await click('[data-profile-door="memories"]')) && !(await click('button', 'イベント回想'))) return false;
  await s.wait(900);
  if (await click('[data-event-replay-genre="event"]')) await s.wait(700);
  // お話の締め(「終わり」の札)が無いお正月の回は、締めを撮る時だけ飛ばす(2027-01-01。元日から一覧の先頭に来て、撮れなくなっていた)
  if (!(await click(`[data-event-replay-group]${end ? ':not([data-event-replay-group*="newyear"])' : ''}`))) return false;
  await s.wait(900);
  if (!end) return true;
  if (!(await click('[data-event-replay-episodes] button'))) return false;
  await s.wait(1200);
  for (let i = 0; i < 200; i++) {
    if (await s.page.evaluate(() => /終\s*わ\s*り/.test(document.body.innerText)).catch(() => false)) { await s.wait(1500); return true; }
    const title = await s.page.evaluate(() => /タップで始まります/.test(document.body.innerText)).catch(() => false);
    const hit = !title && (await click('button', '^\\s*(次へ|つぎへ|続ける)'));
    if (!hit) await s.page.mouse.click(s.page.viewportSize().width / 2, s.page.viewportSize().height * 0.75).catch(() => {});
    await s.wait(300);
  }
  return false;
};

// HOME の札をラベル(aria-label か文字)で押す
const homeBtn = (label) => async (s) => {
  const ok = await s.page.evaluate((l) => {
    const b = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.innerText || '').trim() === l);
    if (b) b.click();
    return !!b;
  }, label);
  await s.wait(1800);
  await s.dismissOverlays(10);
  return ok;
};
const then = (first, steps, opts) => async (s) => (await first(s)) && via(steps, opts)(s);

// モンヒロバトルの仕組み(クラシック・タクティクス・クイック)の画面
const battleSystem = (id) => async (s) => {
  if (!(await homeBtn('モンヒロバトル')(s))) return false;
  const ok = await s.page.evaluate((x) => { const b = document.querySelector(`[data-battle-system="${x}"]`); if (b && !b.disabled) b.click(); return !!b && !b.disabled; }, id);
  await s.wait(1500);
  await s.dismissOverlays(40);
  return ok;
};

// 対戦の画面まで進む(仕組み → モードの「難易度を選ぶ」 → 挑戦できる難易度 → 先頭の子 → 勇者モンに選ぶ → 距離 → アシストカードを1枚覚える)。
// ★playbot の enterQuickBattle は勇者モンの札の探し方が今の画面と合わず(「くわしく見る」が札の中に無い)一覧で止まり、
//   小さい横では画面の外のボタンを押せないので、ここでは全部 tapAny(見えなければスクロールして押す)で進む
const pickMode = (mode) => async (s) => {
  const r = await s.page.evaluate((id) => {
    const cards = [...document.querySelectorAll(`[data-battle-mode="${id}"]`)];
    const card = cards[0];
    if (!card) return 'no-card';
    card.scrollIntoView({ block: 'center', inline: 'center' });
    const b = [...card.querySelectorAll('button')].find((x) => /難易度を選ぶ|遊ぶ|挑戦/.test(x.textContent));
    if (!b) return 'no-button';
    if (b.disabled) return 'locked';
    b.click();
    return 'ok';
  }, mode);
  await s.wait(1500);
  await s.dismissOverlays(10);
  return r === 'ok';
};
// ★横・PC では難易度の札が何枚も並んで見え、選ばれていない札のボタンを押すと「その札を選ぶ」だけで始まらない。
//   選ばれた札(article.on)のボタンを押し、勇者モンの画面へ進んだかを見る。進まなければ前の難易度へ送ってやり直す
const pickDifficulty = async (s) => {
  for (let i = 0; i < 10; i++) {
    const r = await s.page.evaluate(() => {
      const card = document.querySelector('article[data-difficulty-card].on') || document.querySelector('article[data-difficulty-card]');
      const b = card && [...card.querySelectorAll('button')].find((x) => /この難易度で挑戦/.test(x.innerText || ''));
      if (!b) return 'none';
      if (b.disabled) return 'locked';
      b.scrollIntoView({ block: 'center', inline: 'center' });
      b.click();
      return 'ok';
    }).catch(() => 'none');
    if (r === 'none' && !(await tapAny(s, /この難易度で挑戦/))) return false;
    await s.wait(1500);
    await s.dismissOverlays(6);
    if (/勇者モン|編成|枠/.test(await s.screenName()) || (await s.page.evaluate(() => !!document.querySelector('[data-pro-party]')))) return true;
    if (r === 'locked' && !(await tapAny(s, /^前の難易度$/))) return false;
  }
  return false;
};
const startBattle = async (s, system, mode = 'challenge') => {
  if (!(await battleSystem(system)(s))) return false;
  if (system !== 'systemQuick' && !(await pickMode(mode)(s))) return false;
  if (!(await pickDifficulty(s))) return false;
  await s.dismissOverlays(6);
  if (!(await tapAny(s, /総合力/))) return false;
  await tapAny(s, /勇者モンに選ぶ/);
  await tapAny(s, /^(零|近|中|遠)距離/);
  await s.dismissOverlays();
  if (await tapAny(s, /新規習得/)) await tapAny(s, /^習得する$/);
  await s.wait(2500);
  await s.dismissOverlays(6);
  return s.page.evaluate(() => !!document.querySelector('button[aria-label^="AUTO"]'));
};
// 対戦の終わりの画面を撮る(2026-12-06 束4)。AUTO・速さ×4で進める。
//   until: 'wave' … 敵のライフが0になった瞬間に AUTO を切り、WAVE 1 のリザルトで止める(AUTO のままだとリザルトをすぐ進める)
//          'reward' … そのあと「次へ」でトレーニング(強化を選ぶ画面)まで / 'champion' … AUTO のまま最後まで(最終リザルト)
const DEBUG_SHOT = async (s) => { if (process.env.WIN_WAVE_DEBUG_SHOT) { try { await s.page.screenshot({ path: `${process.env.WIN_WAVE_DEBUG_SHOT}-${Date.now()}.png` }); } catch (e) {} } };
const autoRun = (until) => async (s) => {
  if (!(await startBattle(s, 'systemClassic'))) { await DEBUG_SHOT(s); return false; }
  await s.page.evaluate((stopAtWave) => {
    const sp = document.querySelector('[data-battle-controls] button');
    for (let i = 0; i < 3 && sp && !sp.disabled; i++) sp.click();
    const a = document.querySelector('button[aria-label^="AUTO"]');
    if (a && !a.disabled) a.click();
    if (stopAtWave) {
      const t = setInterval(() => {
        const bar = document.querySelector('[data-enemy-bar]');
        if (!bar || !/(^|\s)0\s*\/\s*[\d,]+/.test(bar.textContent || '')) return;
        const b = document.querySelector('button[aria-label^="AUTO"]');
        if (b && b.getAttribute('aria-pressed') === 'true') b.click();
        clearInterval(t);
      }, 30);
    }
  }, until !== 'champion');
  const mark = until === 'champion' ? '[data-champion-screen]' : '[data-wave-result]';
  let ok = false;
  for (let i = 0; i < 300 && !ok; i++) { ok = await s.page.evaluate((m) => !!document.querySelector(m), mark); if (!ok) await s.wait(1000); }
  if (!ok) { await DEBUG_SHOT(s); return false; }
  await s.wait(until === 'champion' ? 4000 : 1500);
  if (until !== 'reward') return true;
  await s.page.evaluate(() => { const b = [...document.querySelectorAll('[data-wave-result] button')].pop(); if (b && !b.disabled) b.click(); });
  await s.wait(2000);
  await s.dismissOverlays(4);
  return true;
};
// あきらめる(設定の窓 → あきらめる → はい)。ゲームオーバーと同じ部品の画面
const giveUp = async (s) => {
  if (!(await startBattle(s, 'systemClassic'))) return false;
  await s.page.evaluate(() => document.querySelector('[data-battle-menu-button]')?.click());
  await s.wait(800);
  const clickWord = (re) => s.page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].reverse().find((x) => !x.disabled && x.getClientRects().length && r.test(x.innerText.replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, re.source);
  if (!(await clickWord(/あきらめる/))) { await DEBUG_SHOT(s); return false; }
  await s.wait(800);
  await DEBUG_SHOT(s);
  await clickWord(/^(あきらめる|降参する|はい)$/);
  await s.wait(2500);
  const ok = await s.page.evaluate(() => !!document.querySelector('.mh-game-over-screen'));
  if (!ok) await DEBUG_SHOT(s);
  return ok;
};
// タクティクスプロの編成(上の枠へ入れる → 勇者モンを選ぶ → 置き場所・アシストカード)を、playbot の tactics.js と同じ順で押して対戦まで進む
// prefer … 先に枠へ入れたい子の名前(「フロリエル」など。写真の道具が使う。無ければ今までどおり上から)
const startTactics = async (s, { prefer = [] } = {}) => {
  if (!(await battleSystem('systemTactics')(s)) || !(await pickMode('tacticsPro')(s)) || !(await pickDifficulty(s))) return false;
  for (let i = 0; i < 40; i++) {
    if (await s.page.evaluate(() => /WAVE 1\/\d+/.test(document.body.innerText) && !!document.querySelector('[data-battle-action]'))) return true;
    await s.dismissOverlays(4);
    const step = await s.page.evaluate((prefer) => {
      const live = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled);
      const pick = (re) => live.find((x) => re.test(x.textContent.trim()));
      if (document.querySelector('[data-pro-party]')) {
        if (prefer.length && !window.__mhShotPickLog) window.__mhShotPickLog = [...document.querySelectorAll('[data-pro-pick-scroll] button[aria-label]')].map((x) => x.getAttribute('aria-label') + (x.disabled ? '(押せない)' : ''));
        const done = document.querySelector('[data-pro-party-done]');
        if (done) {
          if (!done.disabled) { done.click(); return 'done'; }
          const h = document.querySelector('[data-pro-party-slot][aria-label$="を勇者モンにする"]');
          if (h) { h.click(); return 'hero'; }
        }
        // 先に入れたい子(prefer)がまだ枠に無ければ、その子を見てから枠へ入れる(初めに選ばれている子を先に入れない)
        if (prefer.length) {
          const inSlot = new Set([...document.querySelectorAll('[data-pro-party-slot][aria-label$="を枠から外す"]')].map((x) => x.getAttribute('aria-label').replace(/を枠から外す$/, '')));
          const want = [...document.querySelectorAll('[data-pro-pick-scroll] button[aria-label$="を見る"]')].find((x) => !x.disabled && prefer.includes(x.getAttribute('aria-label').replace(/を見る$/, '')) && !inSlot.has(x.getAttribute('aria-label').replace(/を見る$/, '')));
          if (want) {
            const name = want.getAttribute('aria-label').replace(/を見る$/, '');
            if (window.__mhShotFocus !== name) { window.__mhShotFocus = name; want.click(); return 'focus'; }
            const put = live.find((x) => x.getAttribute('aria-label') === `${name}を枠に入れる`) || live.find((x) => /を枠に入れる$/.test(x.getAttribute('aria-label') || ''));
            if (put) { put.click(); window.__mhShotFocus = null; return 'put'; }
          }
        }
        const next = document.querySelector('[data-pro-party-next]');
        if (next && !next.disabled) { next.click(); return 'next'; }
        const put = live.find((x) => /を枠に入れる$/.test(x.getAttribute('aria-label') || ''));
        if (put) { put.click(); return 'put'; }
        const chosen = new Set([...document.querySelectorAll('[data-pro-party-slot][aria-label$="を枠から外す"]')].map((x) => x.getAttribute('aria-label').replace(/を枠から外す$/, '')));
        const cands = [...document.querySelectorAll('[data-pro-pick-scroll] button[aria-label$="を見る"]')].filter((x) => !x.disabled && !chosen.has(x.getAttribute('aria-label').replace(/を見る$/, '')));
        const t = cands.find((x) => prefer.includes(x.getAttribute('aria-label').replace(/を見る$/, ''))) || cands[0];
        if (t) { t.click(); return 'focus'; }
      }
      const go = pick(/出撃|バトル開始|この編成で|この子で挑む|供モン\d*にする|(?:始|はじ)める|^決定$|^確定$/); if (go) { go.click(); return 'go'; }
      const c = pick(/^(習得する|強化する)$/) || pick(/新規習得|強化後/) || pick(/^(零|近|中|遠)距離/); if (c) { c.click(); return 'c'; }
      const m = live.find((x) => /総合力/.test(x.textContent) && !/DEBUG/.test(x.textContent)); if (m) { m.click(); return 'mon'; }
      return null;
    }, prefer).catch(() => null);
    if (!step) break;
    await s.wait(900);
  }
  return s.page.evaluate(() => /WAVE 1\/\d+/.test(document.body.innerText) && !!document.querySelector('[data-battle-action]'));
};
const heroSelect = async (s) => {
  if (!(await battleSystem('systemClassic')(s)) || !(await pickMode('challenge')(s)) || !(await pickDifficulty(s))) return false;
  await s.dismissOverlays(6);
  return /勇者モン/.test(await s.screenName());
};

// ---- モンサク(HOME の入口から開く場面。2026-11-19 社長「API 通し点検を早く」で足した) ----
// β版のお話(11ページと最後の選択肢)を閉じて、モンサクのホームを出す
const monsucHome = async (s, { keepStory = false } = {}) => {
  if (!(await homeBtn('モンヒロサクセス β')(s))) return false;
  if (keepStory) return s.page.evaluate(() => !!document.querySelector('[data-msx-view="home"]'));
  await s.page.evaluate(async () => {
    for (let i = 0; i < 30; i++) {
      const o = document.querySelector('.msx-beta-ov');
      if (!o) break;
      const b = o.querySelector('button');
      (b || o.querySelector('.msx-beta-card') || o).click();
      await new Promise((r) => setTimeout(r, 400));
    }
  }).catch(() => {});
  await s.wait(800);
  return s.page.evaluate(() => !!document.querySelector('[data-msx-view="home"]') && !document.querySelector('.msx-beta-ov'));
};
// モンサクのホームの札(文字で探す)を押す
const monsucTile = (re, after = []) => async (s) => {
  if (!(await monsucHome(s))) return false;
  const ok = await s.page.evaluate((src) => {
    const b = [...document.querySelectorAll('.msx button')].find((x) => x.getClientRects().length && new RegExp(src).test((x.innerText || '').replace(/\s+/g, ' ')));
    if (b) b.click();
    return !!b;
  }, re.source);
  await s.wait(1500);
  return ok && via(after)(s);
};
// ランキングの偽の行(本番のサーバーへは送らない。にせの Supabase の表に置くだけ)。名前は架空
const RANK_SPECIES = ['Mocchi', 'Golem', 'Tiger', 'Pixie', 'Suezo', 'Undine', 'Kyubi', 'Snegurochka'];
const fakeRankRows = (beta) => RANK_SPECIES.flatMap((sp, i) => [0, 1].map((k) => {
  const n = i * 2 + k;
  const base = 880 - n * 37 - (beta === 1 ? 40 : 0);
  const st = { life: base + 40, pow: base - 20, wise: base - 120, hit: base + 10, eva: base - 60, tough: base + 25 };
  return { run_id: `vis-${beta}-${n}`, user_name: `ブリーダー${String.fromCharCode(0x30a2 + n * 2)}`, child_name: ['もちまる', 'ごろた', 'とらきち', 'ぴくる', 'すえぞう', 'みなも', 'こんこ', 'ゆきな'][i] + (k ? '2' : ''),
    species: sp, lineage: sp, dye: null, stats: st, tech_count: 6 + (n % 4), lv: 40 - n, power: 5200 - n * 180, grade: n < 3 ? 'S' : n < 8 ? 'A' : 'B', place: n + 1, loyal: 80, pop: 60 - n, techs: [], coach: ['mua', 'atsu', 'kiki', null][n % 4] };
}));
const seedRanking = (s) => {
  for (const b of [1, 2]) {
    const rows = fakeRankRows(b);
    const sfx = b === 2 ? '_beta2' : '';
    s.supabase.tables.set(`monsuc_rank_all${sfx}`, rows);
    s.supabase.tables.set(`monsuc_rank_lineage${sfx}`, rows);
  }
};
const monsucRank = (beta, after = []) => async (s) => {
  seedRanking(s);
  if (!(await monsucTile(/ランキング/)(s))) return false;
  if (beta === 1 && !(await tapAny(s, /^β1$/))) return false;
  // 既定が β3 になった(偽の16行は β2 に入れる)ので、β2 は名指しで押す(束8 r1206-011 で直した)
  if (beta === 2 && !(await tapAny(s, /^β2$/))) return false;
  await s.wait(1500);
  return via(after)(s);
};
// ヘルプの「モンヒロサクセス」のページ(モンヒロバトル → ヘルプ → モンヒロサクセス)
const monsucHelp = (sub) => async (s) => {
  if (!(await homeBtn('モンヒロバトル')(s))) return false;
  await s.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /ヘルプ$/.test(x.textContent.trim())); if (b) b.click(); });
  await s.wait(2000);
  const ok = await s.page.evaluate(() => {
    const bs = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && /モンヒロサクセス/.test(x.textContent) && !/モンスターを育てる/.test(x.textContent));
    const b = bs[bs.length - 1];
    if (b) { b.scrollIntoView({ block: 'center' }); b.click(); }
    return !!b;
  });
  await s.wait(1200);
  if (!ok) return false;
  return sub ? tapAny(s, sub) : true;
};

// ヘルプ(攻略情報局)を開いて、字で項目を順に押す(束2・2026-12-06。項目一覧と本文の止め絵)
const helpVia = (...subs) => async (s) => {
  if (!(await homeBtn('モンヒロバトル')(s))) return false;
  if (!(await tapAny(s, /ヘルプ$/))) return false;
  await s.wait(1200);
  for (const sub of subs) { if (!(await tapAny(s, sub))) return false; await s.wait(900); }
  return true;
};

// ヘルプの一覧・本文を下まで送ってから撮る(下の段の札と、送った先の見え方)。撮る道具が頭へ戻したあとに走る(afterTop)
const helpScrollBottom = async (s) => {
  await s.page.evaluate(() => { const e = document.querySelector('[data-mh-help] .mh-scroll'); if (e) e.scrollTop = e.scrollHeight; });
  await s.wait(400);
};

// イベント・レイドの画面を下まで送る(束8 r1206-011 で足した。送る所は SCREEN_LIST_CLASS の .mh-scroll の中の、いちばん背の高い送れる箱)
const scrollListBottom = async (s) => {
  await s.page.evaluate(() => { const els = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)); els.forEach((e) => { e.scrollTop = e.scrollHeight; }); });
  await s.wait(400);
};

const SCENES = [
  // ---- HOME まわり ----
  { id: 'home', area: 'HOME', name: 'HOME', go: async () => true },
  { id: 'home-changelog', area: 'HOME', name: '更新履歴', go: via([/^(更新履歴|お知らせ)$/], { keepLast: true }) },
  // 2026-11-24 r1119-155 案A: メニューは無くなり、吹き出しを押すとすぐおしゃべり。この場面は吹き出しの角の「?」が見える HOME のまま撮る
  // 新しい HOME(#7958)は助手のコメントを隠した形で始まることがあるので、出してから撮る
  { id: 'home-assistant-menu', area: 'HOME', name: '助手の吹き出しと「?」(HOME)', go: async (s) => { await showHomeComment(s); return true; } },
  { id: 'home-assistant-help', area: 'HOME', name: '助手の説明(HOME)', go: async (s) => { await showHomeComment(s); const q = s.page.locator('[data-bubble-help-q]'); if (await q.count()) { await q.first().click(); await s.wait(600); return true; } return (await tapAny(s, /のメニューを開く$/)) && (await tapAny(s, /詳しく見る/)); } }, // 撮り比べの相手(前の版)はメニューから開く
  { id: 'profile', area: 'HOME', name: 'プロフィール', go: via([/^プロフィールを開く$/]) },
  // プロフィールの中の頁(2026-12-06 束1 r1206-004): 扉「記録」「助手」「見た目」の先
  ...[['records', '記録'], ['assistant', '助手'], ['looks', '見た目']].map(([k, t]) => ({ id: `profile-${k}`, area: 'HOME', name: `プロフィール → ${t}`, go: async (s) => { if (!(await via([/^プロフィールを開く$/])(s))) return false; const b = s.page.locator(`[data-profile-door="${k}"]`); if (!(await b.count())) return false; await b.first().click(); await s.wait(900); return true; } })),
  // イベント回想(社長の指摘の較正 president-eye: 回想の見出しの絵文字・お話の締めの「終わり」の中心)
  { id: 'replay-list', area: 'HOME', name: 'プロフィール → イベント回想(まとまりを開いた所)', go: (s) => openReplay(s, false) },
  { id: 'replay-end', area: 'HOME', name: 'イベント回想 → お話の締め(終わり)', go: (s) => openReplay(s, true) },
  { id: 'mission', area: 'HOME', name: 'ミッション', go: via([/^ミッション/]) },
  { id: 'gift', area: 'HOME', name: 'ギフト', go: via([/^ギフト/]) },
  // 共通の窓(2026-12-06 束1 r1206-004): 「手に入れたもの」の窓(ギフトを全て受け取った後)・確認窓(ConfirmSheet をその場に出す。押しても何も起きない)
  { id: 'reward-receipt', area: 'HOME', name: 'ギフト → 全て受け取る → 手に入れたもの', go: async (s) => { if (!(await via([/^ギフト/])(s))) return false; const b = s.page.locator('[data-gift-claim-all]'); if (!(await b.count())) return false; await b.first().click(); /* いまは石の札の演出(44-reward-fx)が出る。前の見た目では「手に入れたもの」の窓 */ const got = s.page.locator('[data-reward-receipt],[data-reward-fx]'); await got.first().waitFor({ timeout: 10000 }).catch(() => {}); await s.wait(600); return (await got.count()) > 0; } },
  { id: 'login-bonus-list', area: 'HOME', name: 'ギフト → ログインボーナス(7日の一覧の窓)', go: async (s) => { if (!(await via([/^ギフト/])(s))) return false; const ok = await s.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.innerText || '').trim() === 'ログインボーナス'); if (!b) return false; b.click(); return true; }).catch(() => false); await s.wait(800); return ok; } },
  { id: 'confirm-sheet', area: 'HOME', name: '確認窓(共通・はい/キャンセル)', go: async (s) => s.page.evaluate(() => { if (typeof ConfirmSheet !== 'function' || typeof ReactDOM === 'undefined') return false; const el = document.createElement('div'); el.id = 'shot-confirm-sheet'; document.body.appendChild(el); ReactDOM.createRoot(el).render(React.createElement(ConfirmSheet, { title: '振った分を確定せずに戻りますか？', message: 'まだ確定していないポイントは元に戻ります。', confirmLabel: '戻る', onConfirm: () => {}, onCancel: () => {} })); return true; }).then(async (ok) => { await s.wait(500); return ok; }).catch(() => false) },
  { id: 'temple', area: 'HOME', name: '神殿', go: via([/^神殿$/]) },
  // 神殿の中の画面(2026-12-06 r1206-003)。既定では撮らない(--only で名指し)。板の字は「題 + 1行」なので題の後ろの空白まで合わせる
  ...[['regen', '再生'], ['fusion', '合体'], ['rebirth', '限界突破'], ['transcend', '超越'], ['soul', '魂格進化'], ['offering', 'お布施'], ['reincarnate', '転生'], ['donation', '寄付']]
    .map(([id, label]) => ({ id: `temple-${id}`, area: 'HOME', name: `神殿 → ${label}`, group: 'inner', go: via([/^神殿$/, new RegExp(`^${label} `)]) })),
  // 選んだ後の画面(SHOT_MASU=1 で撮る。マスモンの名前は visual-shoot.js の SHOT_MASU と同じ)
  { id: 'temple-regen-detail', area: 'HOME', name: '神殿 → 再生 → 再生詳細', group: 'inner', go: via([/^神殿$/, /^再生 /, /^モッチーの再生詳細を見る$/]) },
  { id: 'temple-offering-detail', area: 'HOME', name: '神殿 → お布施 → 量を決める', group: 'inner', go: via([/^神殿$/, /^お布施 /, /ゴーレム/]) },
  { id: 'temple-fusion-sub', area: 'HOME', name: '神殿 → 合体 → 副を選ぶ', group: 'inner', go: via([/^神殿$/, /^合体 /, /ゴーレム/]) },
  // SHOT_MASU=2 で撮る(転生・超越・魂格進化に届いた子と、虹のプシュケー・勇者の証を足した種)
  { id: 'temple-rebirth-skill', area: 'HOME', name: '神殿 → 限界突破 → 固有技選択', group: 'inner', go: via([/^神殿$/, /^限界突破 /, /モッチー/]) },
  { id: 'temple-reincarnate-skill', area: 'HOME', name: '神殿 → 転生 → 固有技選択', group: 'inner', go: via([/^神殿$/, /^転生 /, /テンセイ/]) },
  { id: 'temple-transcend-ritual', area: 'HOME', name: '神殿 → 超越 → 超越の儀式', group: 'inner', go: via([/^神殿$/, /^超越 /, /チョウエツ/]) },
  { id: 'temple-soul-ritual', area: 'HOME', name: '神殿 → 魂格進化 → 魂格進化の儀', group: 'inner', go: via([/^神殿$/, /^魂格進化 /, /シンカ/]) },
  { id: 'temple-fusion-confirm', area: 'HOME', name: '神殿 → 合体 → 合体の確認', group: 'inner', go: via([/^神殿$/, /^合体 /, /ゴーレム/, /ハム/, /で確認へ$/]) },
  // ---- マーケット ----
  { id: 'market', area: 'マーケット', name: 'マーケット', go: via([/^マーケット$/]) },
  { id: 'market-diamond', area: 'マーケット', name: 'ダイヤショップ', go: via([/^マーケット$/, /^ダイヤショップ$/]) },
  // マーケットの中の画面(2026-12-06 r1206-003)。既定では撮らない
  ...[['assist', 'アシスト'], ['item', 'アイテム'], ['costume', '着替え']]
    .map(([id, tab]) => ({ id: `market-diamond-${id}`, area: 'マーケット', name: `ダイヤショップ → ${tab}`, group: 'inner', go: via([/^マーケット$/, /^ダイヤショップ$/, new RegExp(`^${tab}$`)]) })),
  ...[['breeder', 'ブリーダーP交換所'], ['exchange', 'アイテム交換所'], ['event', 'ビートP交換所']]
    .map(([id, label]) => ({ id: `market-${id}`, area: 'マーケット', name: label, group: 'inner', go: via([/^マーケット$/, new RegExp(`^${label}$`)]) })),
  // ビートP交換所のタブの中(2026-12-11 r1211-034 品物の一覧を広く)。既定では撮らない
  ...[['song', '曲'], ['item', 'アイテム']]
    .map(([id, tab]) => ({ id: `market-event-${id}`, area: 'マーケット', name: `ビートP交換所 → ${tab}`, group: 'inner', go: via([/^マーケット$/, /^ビートP交換所$/, new RegExp(`^${tab}$`)]) })),
  // 曲のタブを下まで送ってからアイテムへ替えた所(タブが貼り付いたまま、品物の先頭から出るか)
  // 助手のひとことをたたんだ所(所持ビートPの行の右の「開く」だけになる)。撮ったあとは開き直す
  { id: 'market-event-folded', area: 'マーケット', name: 'ビートP交換所 → ひとことをたたんだ所', group: 'inner',
    go: via([/^マーケット$/, /^ビートP交換所$/, /^曲$/]),
    afterTop: async (s) => {
      await s.page.evaluate(() => { const b = document.querySelector('[data-market-event-balance-line] .mh-bubble-fold'); if (b && b.getAttribute('aria-pressed') === 'true') b.click(); });
      await s.wait(600);
    } },
  { id: 'market-event-switch', area: 'マーケット', name: 'ビートP交換所 → 曲を送ってアイテムへ', group: 'inner',
    go: via([/^マーケット$/, /^ビートP交換所$/, /^曲$/]),
    afterTop: async (s) => {
      await s.page.evaluate(() => { const l = document.querySelector('[data-market-event-flow]'); if (l) l.scrollTop = l.scrollHeight; });
      await s.wait(300);
      await s.page.evaluate(() => { const b = [...document.querySelectorAll('[data-market-event-tabs-sticky] [role="tab"]')].find((x) => x.textContent.trim() === 'アイテム'); if (b) b.click(); });
      await s.wait(600);
    } },
  // ---- カードバトル(モンヒロバトル) ----
  { id: 'battle-menu', area: 'カードバトル', name: 'モンヒロバトル(仕組みを選ぶ)', go: homeBtn('モンヒロバトル') },
  { id: 'battle-rule', area: 'カードバトル', name: 'クラシックバトルの詳しいルール', go: async (s) => {
    // 入口の「? ルール」は小ボタン(aria-label が「…の詳しいルール」)。字で探すと3つとも「ルール」なので目印で押す(2026-12-06 束4)
    if (!(await homeBtn('モンヒロバトル')(s))) return false;
    const ok = await s.page.evaluate(() => { const b = document.querySelector('[data-battle-system-info="systemClassic"]'); if (b && !b.disabled) b.click(); return !!b && !b.disabled; });
    await s.wait(900);
    return ok;
  } },
  { id: 'battle-classic', area: 'カードバトル', name: 'クラシック(モード選択)', go: battleSystem('systemClassic') },
  { id: 'battle-quick', area: 'カードバトル', name: 'クイックモード(難易度)', go: battleSystem('systemQuick') },
  // チャレンジの難易度を選ぶ画面(2026-12-22 全画面の一新の見本)
  { id: 'battle-diff', area: 'カードバトル', name: 'チャレンジ(難易度)', go: async (s) => (await battleSystem('systemClassic')(s)) && pickMode('challenge')(s) },
  { id: 'battle-ranking', area: 'カードバトル', name: 'ランキング', go: then(homeBtn('モンヒロバトル'), [/ランキング$/]) },
  { id: 'battle-hero', area: 'カードバトル', name: '勇者モンを選ぶ', go: heroSelect },
  { id: 'battle-play', area: 'カードバトル', name: 'クラシックの対戦中', go: (s) => startBattle(s, 'systemClassic') },
  { id: 'battle-wave-result', area: 'カードバトル', name: 'WAVE のリザルト', group: 'battle-extra', go: autoRun('wave') },
  { id: 'battle-reward-pick', area: 'カードバトル', name: 'WAVE のあとのトレーニング(強化を選ぶ)', group: 'battle-extra', go: autoRun('reward') },
  { id: 'battle-champion', area: 'カードバトル', name: '最終リザルト(CHAMPION)', group: 'battle-extra', go: autoRun('champion') },
  { id: 'battle-gave-up', area: 'カードバトル', name: 'あきらめたとき(ゲームオーバーと同じ部品)', group: 'battle-extra', go: giveUp },
  { id: 'battle-play-quick', area: 'カードバトル', name: 'クイックの対戦中', go: (s) => startBattle(s, 'systemQuick') },
  // ---- タクティクス ----
  { id: 'tactics-mode', area: 'タクティクス', name: 'タクティクス(モード選択)', go: battleSystem('systemTactics') },
  // タクティクスは「プロ」だけ遊べる(ほかは準備中。2026-11-19)
  { id: 'tactics-diff', area: 'タクティクス', name: 'タクティクスプロ(難易度)', go: async (s) => (await battleSystem('systemTactics')(s)) && pickMode('tacticsPro')(s) },
  { id: 'tactics-play', area: 'タクティクス', name: 'タクティクスプロの対戦中', go: startTactics },
  // ---- モンヒロビート ----
  { id: 'beat-top', area: 'モンヒロビート', name: 'モンヒロビート', go: homeBtn('モンヒロビート') },
  { id: 'beat-songs', area: 'モンヒロビート', name: '曲えらび(ソロライブ)', go: async (s) => {
    if (!(await homeBtn('モンヒロビート')(s))) return false;
    if (!(await s.tapLabel(/ソロライブ/, 2000))) return false;
    await s.dismissOverlays(6);
    for (let k = 0; k < 3 && (await s.tapLabel(/^この案内を閉じる$/, 500)); k++);
    return true;
  } },
  // 🔄横(縦の端末で絵だけ回す)の曲えらび。社長の iPhone はこの形(2026-11-22 r1119-094)。縦の大きさ(tate)で撮る
  { id: 'beat-songs-rot', area: 'モンヒロビート', name: '曲えらび(ソロライブ・🔄横)', go: async (s) => {
    const song = SCENES.find((x) => x.id === 'beat-songs');
    if (!(await song.go(s))) return false;
    if (!(await s.tapLabel(/^(🔄\s*)?横$|横画面に|横向き/, 1500))) return false;
    await s.page.waitForTimeout(6500); // 「絵のほうを横向きにしました」の知らせが消えるまで待つ
    return true;
  } },
  // 原曲・short ver. など版がある曲を選んだ曲えらび(2026-11-22 社長「曲が選べるやつのサイズを考えてない」。版の段のぶん難易度のボタンが
  // 押しつぶされて字が切れたのに、撮影は版が1つの曲だけで気づけなかった)。一覧の「2つの版」の札がある曲を押す
  { id: 'beat-songs-versions', area: 'モンヒロビート', name: '曲えらび(版がある曲)', go: async (s) => {
    const song = SCENES.find((x) => x.id === 'beat-songs');
    if (!(await song.go(s))) return false;
    const hit = await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-song-row-version-count]'); const btn = b && b.closest('button'); if (btn) btn.click(); return !!btn; });
    if (!hit) return false;
    await s.page.waitForTimeout(800);
    return !!(await s.page.$('[data-rhythm-song-version]'));
  } },
  { id: 'beat-songs-versions-rot', area: 'モンヒロビート', name: '曲えらび(版がある曲・🔄横)', go: async (s) => {
    const song = SCENES.find((x) => x.id === 'beat-songs-versions');
    if (!(await song.go(s))) return false;
    if (!(await s.tapLabel(/^(🔄\s*)?横$|横画面に|横向き/, 1500))) return false;
    await s.page.waitForTimeout(6500);
    return !!(await s.page.$('[data-rhythm-song-version]'));
  } },
  // ---- API 総点検②(2026-11-23): 難易度・演奏中・結果・ランキング・イベント(HOME から人と同じボタンで開く。デバッグは使わない) ----
  { id: 'beat-diff', area: 'モンヒロビート', name: '曲を選んで難易度を選んだ所', group: 'beat-extra', go: async (s) => {
    const song = SCENES.find((x) => x.id === 'beat-songs');
    if (!(await song.go(s))) return false;
    const ok = await s.page.evaluate(() => { const r = document.querySelector('[data-rhythm-song-row]'); if (r) r.click(); return !!r; });
    await s.page.waitForTimeout(800);
    await s.page.evaluate(() => { const d = [...document.querySelectorAll('[data-rhythm-difficulty]')].filter((x) => !x.disabled); const m = d.find((x) => x.getAttribute('data-rhythm-difficulty') === 'MASTER') || d[d.length - 1]; if (m) m.click(); });
    await s.page.waitForTimeout(600);
    return ok;
  } },
  { id: 'beat-play', area: 'モンヒロビート', name: '演奏中(始まって少し)', group: 'beat-extra', go: async (s) => {
    const d = SCENES.find((x) => x.id === 'beat-diff');
    if (!(await d.go(s))) return false;
    const ok = await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-start]:not([disabled])'); if (b) b.click(); return !!b; });
    if (!ok) return false;
    await s.page.waitForSelector('[data-rhythm-play-area]', { timeout: 15000 }).catch(() => {});
    await s.page.waitForTimeout(9000);
    return !!(await s.page.$('[data-rhythm-play-area]'));
  } },
  { id: 'beat-result', area: 'モンヒロビート', name: '結果(最後まで演奏したあと)', group: 'beat-extra', go: async (s) => {
    const play = SCENES.find((x) => x.id === 'beat-play');
    if (!(await play.go(s))) return false;
    const { installPlayer } = require('../playbot/scenarios/rhythm.js');
    const { touchInputSource } = require('../playbot/lib/touch-input.js');
    const args = { sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource };
    await s.page.evaluate(`(${installPlayer.toString()})(${JSON.stringify(args)})`);
    await s.page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 400000, polling: 500 }).catch(() => {});
    await s.page.waitForTimeout(3500);
    if (process.env.BEAT_DEBUG) console.log('RESULT-TEXT', await s.page.evaluate(() => ({ area: !!document.querySelector('[data-rhythm-play-area]'), t: document.body.innerText.slice(0, 300) })));
    return !(await s.page.$('[data-rhythm-play-area]'));
  } },
  { id: 'beat-ranking', area: 'モンヒロビート', name: 'この曲の全国ランキング', group: 'beat-extra', go: async (s) => {
    const d = SCENES.find((x) => x.id === 'beat-diff');
    if (!(await d.go(s))) return false;
    const ok = await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-ranking]'); if (b) b.click(); return !!b; });
    await s.page.waitForTimeout(1500);
    return ok;
  } },
  // 🔄横(縦の端末で絵だけ回す)の全国ランキング(2026-12-07 社長の iPhone 横の写真「ジャケットでランキングの枠が少なすぎて見づらい」)。
  // 縦の大きさ(tate=回すと 844×390・tate-s=回すと 568×320)で撮る
  { id: 'beat-ranking-rot', area: 'モンヒロビート', name: 'この曲の全国ランキング(🔄横)', group: 'beat-extra', go: async (s) => {
    const r = SCENES.find((x) => x.id === 'beat-songs-rot');
    if (!(await r.go(s))) return false;
    await s.page.evaluate(() => { const row = document.querySelector('[data-rhythm-song-row]'); if (row) row.click(); });
    await s.page.waitForTimeout(800);
    const ok = await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-ranking]'); if (b) b.click(); return !!b; });
    await s.page.waitForTimeout(1500);
    return ok && !!(await s.page.$('[data-rhythm-ranking]'));
  } },
  { id: 'beat-ranking-rot-weekly', area: 'モンヒロビート', name: '全国ランキングの週間(🔄横)', group: 'beat-extra', go: async (s) => {
    const r = SCENES.find((x) => x.id === 'beat-ranking-rot');
    if (!(await r.go(s))) return false;
    await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-ranking-tab="weekly"]'); if (b) b.click(); });
    await s.page.waitForTimeout(1500);
    return true;
  } },
  // モードえらびの「ランキング」から開く画面(下に 全国ランキング / マスモンランキング / ビートランク のタブ)。2026-12-05 社長の指摘で足した
  ...['national', 'buddy', 'beatRank'].map((tab) => ({ id: `beat-rank-hub-${tab}`, area: 'モンヒロビート', name: `ランキング(下のタブ: ${tab})`, group: 'beat-extra', go: async (s) => {
    if (!(await homeBtn('モンヒロビート')(s))) return false;
    await s.dismissOverlays(6);
    const ok = await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-mode-ranking]'); if (b) b.click(); return !!b; });
    if (!ok) return false;
    await s.page.waitForTimeout(1200);
    await s.page.evaluate((t) => { const b = document.querySelector(`[data-rhythm-mode-ranking-tab="${t}"]`); if (b) b.click(); }, tab);
    await s.page.waitForTimeout(1500);
    return !!(await s.page.$('[data-rhythm-mode-ranking-tabs]'));
  } })),
  { id: 'beat-rank-hub-weekly', area: 'モンヒロビート', name: 'ランキング(上のタブ: 週間)', group: 'beat-extra', go: async (s) => {
    const h = SCENES.find((x) => x.id === 'beat-rank-hub-national');
    if (!(await h.go(s))) return false;
    await s.page.evaluate(() => { const b = document.querySelector('[data-rhythm-ranking-tab="weekly"]'); if (b) b.click(); });
    await s.page.waitForTimeout(2000);
    return true;
  } },
  { id: 'beat-result-close', area: 'モンヒロビート', name: '結果(ランクアップを閉じたあと)', group: 'beat-extra', go: async (s) => {
    const r = SCENES.find((x) => x.id === 'beat-result');
    if (!(await r.go(s))) return false;
    // 横(高さ390・320)では y=585 が画面の外で押せず、演出が閉じないまま撮っていた(2026-11-29 AT-2611E-005 は撮り方の誤り)。画面の中を押す
    const vp = s.page.viewportSize() || { width: 390, height: 844 };
    await s.page.mouse.click(Math.round(vp.width / 2), Math.round(Math.min(585, vp.height * 0.6))).catch(() => {});
    await s.page.evaluate(() => { const e = [...document.querySelectorAll('*')].find((x) => x.children.length === 0 && /押すと閉じる/.test(x.textContent)); if (e) e.click(); });
    await s.page.waitForTimeout(1500);
    return true;
  } },
  // 開催中のイベント(11/23 10:00〜)の見た目。時計を開催中に合わせて開く(保存・ランキングへは何も送らない)
  { id: 'beat-event', area: 'モンヒロビート', name: '曲えらび(イベント開催中の時計)', group: 'beat-extra', go: async (s) => {
    await s.page.clock.setFixedTime(new Date('2026-11-24T03:00:00Z')).catch(() => {});
    const song = SCENES.find((x) => x.id === 'beat-songs');
    return song.go(s);
  } },
  // ---- MFバトルカード ----
  { id: 'card-top', area: 'カードバトル', name: 'MFバトルカード', go: homeBtn('MFバトルカード') },
  // ---- 助手ライフ ----
  { id: 'life-top', area: '助手ライフ', name: '助手ライフ', go: homeBtn('助手ライフ') },
  { id: 'life-chat', area: '助手ライフ', name: 'おしゃべり', go: via([/おしゃべり$/]) },
  // ---- M/B管理・図鑑 ----
  { id: 'mb', area: '図鑑', name: 'M/B管理', go: via([/^M\/B管理$/]) },
  { id: 'mb-base', area: '図鑑', name: 'ベースモン一覧', go: via([/^M\/B管理$/, /^ベースモン一覧/]) },
  { id: 'mb-master', area: '図鑑', name: 'マスモン一覧(バトル)', go: via([/^M\/B管理$/, /^マスモン一覧\(バトル\)/]) },
  { id: 'mb-master-beat', area: '図鑑', name: 'マスモン一覧(モンヒロビート)', go: via([/^M\/B管理$/, /^マスモン一覧\(モンヒロビート\)/]) },
  { id: 'mb-dex', area: '図鑑', name: 'モンスター図鑑', go: via([/^M\/B管理$/, /^モンスター図鑑/]) },
  { id: 'mb-dex-tech', area: '図鑑', name: 'モンスター図鑑の技(モンヒロサクセス)', go: via([/^M\/B管理$/, /^モンスター図鑑/, /^モッチーの図鑑を見る/, /^技$/, /モンヒロサクセスの技/]) },
  { id: 'mb-party', area: '図鑑', name: 'モンスター編成', go: via([/^M\/B管理$/, /^モンスター編成/]) },
  { id: 'mb-ranch', area: '図鑑', name: '放牧設定', go: via([/^M\/B管理$/, /^放牧設定/]) },
  { id: 'mb-auto', area: '図鑑', name: 'AUTO設定', go: via([/^M\/B管理$/, /^AUTO設定/]) },
  { id: 'mb-assist', area: '図鑑', name: 'アシストカード編成', go: via([/^M\/B管理$/, /^アシストカード編成/]) },
  // ---- 設定 ----
  { id: 'settings', area: '設定', name: '設定', go: via([/^設定$/]) },
  { id: 'settings-battle', area: '設定', name: 'バトル設定', go: via([/^設定$/, /^バトル設定/]) },
  { id: 'settings-sound', area: '設定', name: '音量設定', go: via([/^設定$/, /^音量設定/], { keepLast: true }) },
  { id: 'settings-bgm', area: '設定', name: 'BGMアレンジ', go: via([/^設定$/, /BGMアレンジ/], { keepLast: true }) },
  { id: 'settings-title', area: '設定', name: 'タイトル画像アレンジ', go: via([/^設定$/, /^タイトル画像アレンジ/]) },
  { id: 'settings-home', area: '設定', name: 'ホーム画面アレンジ', go: via([/^設定$/, /^ホーム画面アレンジ/]) },
  { id: 'settings-theme', area: '設定', name: '画面テーマ', go: via([/^設定$/, /^画面テーマ/]) },
  // ---- ヘルプ ----
  { id: 'help', area: 'ヘルプ', name: 'ヘルプ(モンヒロバトルから)', go: then(homeBtn('モンヒロバトル'), [/ヘルプ$/], { keepLast: true }) },
  { id: 'help-bottom', area: 'ヘルプ', name: 'ヘルプ(下まで送った所)', go: helpVia(), afterTop: helpScrollBottom },
  { id: 'help-topic-launch-bottom', area: 'ヘルプ', name: 'ヘルプの本文「バトルのれんしゅう」(下まで送った所)', go: helpVia(/バトルのれんしゅう/), afterTop: helpScrollBottom },
  { id: 'help-cat', area: 'ヘルプ', name: 'ヘルプの項目一覧「基本ルール」', go: helpVia(/基本ルール・ゲーム/) },
  { id: 'help-cat-beat', area: 'ヘルプ', name: 'ヘルプの項目一覧「モンヒロビート」(小見出しあり)', go: helpVia(/^(?:\S+ )?モンヒロビート[ （]リズム/) },
  { id: 'help-topic', area: 'ヘルプ', name: 'ヘルプの本文「3分で分かる」(手順・注)', go: helpVia(/基本ルール・ゲーム/, /3分で分かる/) },
  { id: 'help-topic-table', area: 'ヘルプ', name: 'ヘルプの本文「pt とダイヤ」(表)', go: helpVia(/ホームの機能とお金/, /pt とダイヤ/) },
  { id: 'help-topic-launch', area: 'ヘルプ', name: 'ヘルプの本文「バトルのれんしゅう」(始めるボタン)', go: helpVia(/バトルのれんしゅう/) },
  // ---- モンサク(既定では撮らない) ----
  { id: 'monsuc-story', area: 'モンサク', group: 'monsuc', name: 'モンサクの入口(β版のお話の1ページ目)', go: (s) => monsucHome(s, { keepStory: true }) },
  { id: 'monsuc-home', area: 'モンサク', group: 'monsuc', name: 'モンサクのホーム(入口)', go: (s) => monsucHome(s) },
  { id: 'monsuc-new', area: 'モンサク', group: 'monsuc', name: '新しく育成を始める(最初の画面)', go: monsucTile(/新しく育成を始める/) },
  { id: 'monsuc-basemon', area: 'モンサク', group: 'monsuc', name: 'ベースモン(モンサクのホーム)', go: monsucTile(/ベースモン/) },
  { id: 'monsuc-box-empty', area: 'モンサク', group: 'monsuc', name: 'マスモンボックス(空のとき)', go: monsucTile(/マスモンボックス/) },
  { id: 'monsuc-dex', area: 'モンサク', group: 'monsuc', name: 'イベント図鑑(ホームから)', go: monsucTile(/イベント図鑑/) },
  { id: 'monsuc-rank-b2', area: 'モンサク', group: 'monsuc', name: 'ランキング β2(偽の16行)', go: monsucRank(2) },
  { id: 'monsuc-rank-b1', area: 'モンサク', group: 'monsuc', name: 'ランキング β1(偽の16行)', go: monsucRank(1) },
  { id: 'monsuc-rank-lin', area: 'モンサク', group: 'monsuc', name: 'ランキングの血統を選ぶ', go: async (s) => { if (!(await monsucRank(2)(s))) return false; await s.page.click('[data-monsuc-rank-lineage-open]', { timeout: 5000 }).catch(() => {}); await s.wait(800); return true; } },
  { id: 'monsuc-rank-detail', area: 'モンサク', group: 'monsuc', name: 'ランキングの1行を押した詳細', go: async (s) => { if (!(await monsucRank(2)(s))) return false; await s.page.locator('.mhg-tap').filter({ hasText: 'もちまる' }).first().click({ timeout: 5000 }).catch(() => {}); await s.wait(1000); return true; } },
  { id: 'monsuc-help', area: 'モンサク', group: 'monsuc', name: 'ヘルプ「モンヒロサクセス」', go: monsucHelp(null) },
  { id: 'monsuc-help-start', area: 'モンサク', group: 'monsuc', name: 'ヘルプ「はじめに(遊びの流れ)」', go: monsucHelp(/はじめに/) },
  { id: 'monsuc-help-beta', area: 'モンサク', group: 'monsuc', name: 'ヘルプ「β版について」', go: monsucHelp(/β版について/) },
  { id: 'monsuc-assistant-help', area: 'モンサク', group: 'monsuc', name: '助手の説明(HOME の助手を押した窓)', go: via([/の説明を開く$/]) },
  { id: 'monsuc-box', area: 'モンサク', group: 'monsuc', name: 'マスモンボックス(M/B管理から)', go: via([/^M\/B管理$/, /^マスモンボックス\(モンサク\)/]) },
  // 全点検 r1205-019 で足した(期間イベント・レイド。group: 'audit' は名指し --only のときだけ撮る。ランキングの送信までは進めない)
  { id: 'xmas-event', area: 'イベント', group: 'audit', name: '聖夜の名探偵(イベントの入口)', go: openXmas([]) },
  { id: 'xmas-event-bottom', area: 'イベント', group: 'audit', name: '聖夜の名探偵(物語タブを下まで送った所)', go: openXmas([]), afterTop: scrollListBottom },
  { id: 'xmas-case', area: 'イベント', group: 'audit', name: '事件簿(章の一覧)', go: openXmas([/^事件簿を開く$/], { keepLast: true }) },
  { id: 'xmas-cast', area: 'イベント', group: 'audit', name: '登場人物', go: openXmas([/^登場人物$/], { keepLast: true }) },
  { id: 'raid-top', area: 'レイド', group: 'audit', name: 'レイド画面(HOME の黒いサンタから)', go: via([/タップでレイド画面を開く$/]) },
  { id: 'raid-reward', area: 'レイド', group: 'audit', name: 'レイドの報酬一覧', go: via([/タップでレイド画面を開く$/, /^報酬一覧$/], { keepLast: true }) },
  { id: 'raid-top-bottom', area: 'レイド', group: 'audit', name: 'レイド画面(下まで送った所)', go: via([/タップでレイド画面を開く$/]), afterTop: scrollListBottom },
  { id: 'raid-gs', area: 'レイド', group: 'audit', name: 'グランドスラム(レイド画面のタブ)', go: via([/タップでレイド画面を開く$/, /^グランドスラム$/], { keepLast: true }) },
  { id: 'life-masmon', area: '助手ライフ', group: 'audit', name: '助手ライフ → 下のタブ「マスモン」', go: lifeTab('マスモン') },
  { id: 'life-masmon-row', area: '助手ライフ', group: 'audit', name: '助手ライフ → マスモン → 1行目を押した所', go: async (s) => { if (!(await lifeTab('マスモン')(s))) return false; return s.page.evaluate(() => { const b = [...document.querySelectorAll('[data-assistant-masmon-row]')].find((x) => x.getClientRects().length); if (!b) return false; b.click(); return true; }).then(async (ok) => { await s.wait(900); return ok; }).catch(() => false); } },
  { id: 'raid-rank', area: 'レイド', group: 'audit', name: 'レイドのランキング(見るだけ)', go: via([/タップでレイド画面を開く$/, /^ランキング$/], { keepLast: true }) },
];

// 4つの大きさ(依頼文: 縦 390×844・横 844×390・小さい横 568×320・PC 1280×800)
const SIZES = [
  { tag: 'tate', w: 390, h: 844, name: '縦' },
  { tag: 'yoko', w: 844, h: 390, name: '横' },
  { tag: 'yoko-s', w: 568, h: 320, name: '小さい横' },
  { tag: 'pc', w: 1280, h: 800, name: 'PC' },
  // 小さい縦(iPhone SE 初代 320×568)。全点検 r1205-019 で足した。名指し(--sizes tate-s)したときだけ撮る
  { tag: 'tate-s', w: 320, h: 568, name: '小さい縦', optIn: true },
  // 折りたたみの端末を開いた形(縦長に近い正方形。2026-12-27)。名指し(--sizes fold)したときだけ撮る
  { tag: 'fold', w: 700, h: 820, name: '折りたたみを開いた形', optIn: true },
];

// モンサクの奥の画面は既存の道具で撮る(どれも画面の部品を直接置いて開く。偽のデータでページの中だけ。合言葉は使わない)。
// 大きさは縦 390×844(base)・横 844×390(land)・小さい横 568×320(s568)。s568 は名指ししたときだけ撮る(2026-11-19 足した)
const MONSUC_DEEP = [
  { tool: 'tools/success/success-shoot.js', env: { SHOT_SIZES: 'base,land,s568' }, note: '回2(入口・育成の開始1/6〜6/6・毎ターン・図鑑) 約105場面' },
  { tool: 'tools/success/success-r3-shoot.js', env: { SHOT_SIZES: 'base,land,s568' }, note: '回3(大会・修行・引退・保存枠・合体) 約85場面' },
  { tool: 'tools/success/success-arc-shoot.js', env: { SHOT_SIZES: 'base,land,s568' }, note: 'みゅあ編 16場面' },
];

module.exports = { SCENES, SIZES, MONSUC_DEEP, tapAny, startTactics, startBattle };

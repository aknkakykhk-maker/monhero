// bq-run-leak.js: 本物の裏の周回(∞)を回したままビートクエストへ入り、裏のバトルの音が出口へ漏れないかを見る。写しの tools/mode/ に置き、SMOKE_URL を渡して回す(土台は rhythm-background-run-check.js)
require('../shared-serve'); // :8899 が無ければ立てる(単独で回したとき。2026-11-11)
// モンビーを開いたままクイック∞周回が続くこと(docs/spec/QUICK_RHYTHM_LINK.md PR4)を
// 実ブラウザで確かめる。
//
//   python3 tools/serve.py を起動した状態で
//   node tools/mode/rhythm-background-run-check.js
//
// 見ているもの:
//   ① ∞周回中のバトル画面に「モンビーへ」の入口が出る
//   ② モンビーへ移っても周回が止まらない(WAVEかターンが進む)
//   ③ 敵を倒しても画面がバトルへ飛び戻らない
//   ④ モンビーからバトルへ戻れる(段階の続きから)
//
// 「止まらないこと」は静的検査では拾えない。条件式が正しくても動かないことがあるので、
// ここは必ず実ブラウザで見る。
// 「演奏中は止まる」「曲が終わると再開する」は、演奏を最後まで通す必要があり
// この環境では時間がかかりすぎるので、battle/run-stage-check.js の静的検査で押さえている
// (RHYTHM_PLAY を裏回しの対象へ入れていないこと・進行が止まること)。
const { passTitle } = require('../boot/pass-boot');
const { chromium } = require('playwright');

const PAGE_URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
// 進んだかどうかを見る時間。×1速でもWAVEかターンのどちらかは必ず動く長さ
const WATCH_MS = 12000; const fs = require('fs'), path = require('path');
const results = [];
// 裏クイックをどこでも回す公開の印(17-release)
const QUICK_ANYWHERE = /const QUICK_RUN_ANYWHERE_RELEASE = true;/.test(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'));
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ' — ' + detail : ''}`); };

const seed = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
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
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const fatal = [];
  page.on('pageerror', (e) => fatal.push(e.message));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'tone', 'build', 'Tone.js')), headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), BQ = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`);
  await page.addInitScript(BQ, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(seed); await page.addInitScript(() => { localStorage.setItem('mh_se_volume', '60'); });
  // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
  await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
  // 更新履歴の助手の告知も見たことにする(起動直後の「マーケットを見る」を押して、マーケットへ行ってしまった)
  await page.addInitScript(require('../boot/quiet-boot-seed').updateNoticeSeed());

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
  const clickSelector = (selector) => page.evaluate((s) => {
    const b = document.querySelector(s);
    if (b) b.click();
    return !!b;
  }, selector);
  const dismissOverlays = async () => {
    for (let i = 0; i < 12; i++) {
      const closed = await page.evaluate(() => {
        // 「スキップ」… HOME やバトルの上に自動で始まる助手たちの会話(ハロウィン・ナイトなど)。回ごとに既読の印が違い増えていくので、
        //   既読を仕込まずに飛ばす(2026-10-21 会話が HOME をふさぎ、2回目の周回を始められずに落ちていた)
        const b = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK|スキップ)$/.test((x.innerText || '').trim()));
        if (b) { b.click(); return true; }
        const dialog = document.querySelector('[role="dialog"]');
        if (dialog) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => /^(あとで読む|スキップ|閉じる|とじる|OK)$/.test(lb(x))) || bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; } // 「くわしく」→「バトルへ行く」で別の画面へ移らないよう、閉じる側を先に押す(2026-10-31)
        return false;
      });
      if (!closed) break;
      await page.waitForTimeout(450);
    }
  };
  // AUTO・省エネのように押すたびに切り替わるボタンを、表示が target になるまで押す。
  // 押したら決め打ちで待たず、表示が変わるまで待つ(2026-10-21: 重いときに書き換えが待ち時間に間に合わず、もう一度押して行き過ぎていた)。
  // AUTO ボタンは WAVE を倒した直後の「ステータスアップ！」の画面のあいだ消えるので、出るのを待ってから読む・押す
  const cycleLabelTo = async (prefix, target, tries) => {
    const sel = `button[aria-label^="${prefix}"]`;
    const label = () => page.evaluate((q) => document.querySelector(q)?.getAttribute('aria-label') || null, sel);
    const present = () => page.waitForFunction((q) => !!document.querySelector(q), sel, { timeout: 10000 }).catch(() => {});
    for (let i = 0; i < tries; i++) {
      await present();
      const before = await label();
      if (before === target) return true;
      await page.evaluate((q) => document.querySelector(q)?.click(), sel);
      await page.waitForFunction(([q, b]) => { const x = document.querySelector(q); return !x || x.getAttribute('aria-label') !== b; }, [sel, before], { timeout: 5000 }).catch(() => {});
    }
    await present();
    return (await label()) === target;
  };
  // WAVE と TURN は「ランがどこまで進んだか」の唯一の手がかり。
  // バトル画面を描いていないあいだは読めないので、いったんバトルへ戻してから読む
  const readProgress = () => page.evaluate(() => {
    const text = (document.body ? document.body.innerText : '').replace(/\s+/g, ' ');
    return {
      turn: Number((text.match(/TURN\s*(\d+)/) || [])[1] || 0),
      wave: Number((text.match(/WAVE\s*(\d+)/) || [])[1] || 0),
      // 全部の WAVE 数(WAVE 3/10 の 10)と、何周目か(周回の帯の「2周目」)
      waves: Number((text.match(/WAVE\s*\d+\s*\/\s*(\d+)/) || [])[1] || 0),
      lap: Number((text.match(/(\d+)\s*周目/) || [])[1] || 0),
    };
  });
  // 進んだか: WAVE かターンが増えた・WAVE が1へ戻った(次の周)・周が増えた
  const advanced = (b, a) => a.wave > b.wave || a.turn > b.turn || a.wave < b.wave || a.lap > b.lap;
  const fmt = (p) => `W${p.wave}/T${p.turn}${p.lap ? '・' + p.lap + '周目' : ''}`;
  // 見張る: WATCH_MS 見て進んだかを返す。
  // ★最後の WAVE(ボス)は、次の周へ入るまで 12 秒前後かかり、モンビーの帯には TURN が出ないので、
  //   そのあいだ文字の上では何も変わらない(2026-10-26 W10/T0 → W10/T0 で落ちていた・止まってはいない)。
  //   最後の WAVE から見始めて動かなかったときだけ、もう WATCH_MS 見る(進むことを求めるのは同じ)
  const watchProgress = async () => {
    const b = await readProgress();
    await page.waitForTimeout(WATCH_MS);
    let a = await readProgress();
    if (!advanced(b, a) && b.waves > 0 && b.wave >= b.waves) { await page.waitForTimeout(WATCH_MS); a = await readProgress(); }
    return { ok: advanced(b, a), detail: `${fmt(b)} → ${fmt(a)}` };
  };
  const onRhythmHome = () => page.evaluate(() => !!document.querySelector('[data-rhythm-demo-home]'));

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

    // クイックモードで1ラン始めて、AUTOを∞まで回す。
    // ★HOMEへ戻ったあとの「2回目」でも同じ手順を使うので関数にしてある
    //   (2026-09-14・ユーザー報告「モンビー入る→ホーム戻る→モンビー入る→止まる」)。
    //   1回だけ回す検査では、実行中の印の持ち越しを絶対に拾えない。
    const autoLabel = async () => page.evaluate(() => document.querySelector('button[aria-label^="AUTO"]')?.getAttribute('aria-label'));
    const startQuickInfinityRun = async () => {
    await dismissOverlays();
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
      // AUTO を ∞ まで回す(OFF → ON → ∞)
      return cycleLabelTo('AUTO', 'AUTO ∞', 3);
    };
    check('クイックで∞周回を始められる', await startQuickInfinityRun(), await autoLabel());

    // ---- ① 入口が出る ----
    // 入口はバトル画面(gameState==='BATTLE')のときだけ出る。WAVE の切り替わりのあいだは消えるので、1回だけ見ると
    // その一瞬を引いて落ちていた(2026-10-12・回すたびに別の項目で落ちる)。出るまで待ってから確かめ、押す
    const hasEntry = await page.waitForSelector('[data-quick-to-rhythm]', { timeout: 20000 }).then(() => true).catch(() => false);
    check('∞周回中のバトル画面にモンビーへの入口が出る', hasEntry);


    await page.waitForSelector('[data-quick-to-rhythm]', { timeout: 20000 }).catch(() => {});
    await clickSelector('[data-quick-to-rhythm]');
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await dismissOverlays(); await page.waitForTimeout(500);
    // 出口の波の山・裏のバトルの音の頼み(種類ごと)・印 を、画面ごとに控える
    await page.evaluate(() => { const O = window.__o = { peak: 0, se: {}, file: {}, fg: {}, quietOff: 0 }; Audio_.nvMeter('se'); setInterval(() => { const v = Audio_.nvMeter('se'); if (Number.isFinite(v)) O.peak = Math.max(O.peak, v); if (!Audio_.isBackgroundSeQuiet()) O.quietOff++; }, 15);
      for (const k of Object.keys(Audio_.se)) { const f = Audio_.se[k]; Audio_.se[k] = (...x) => { O.se[k] = (O.se[k] || 0) + 1; return f(...x); }; }
      for (const [n, t] of [['playSeFile', 'file'], ['playSeFileAt', 'file'], ['fgPlaySeFile', 'fg']]) { const f = Audio_[n]; Audio_[n] = (src, ...x) => { O[t][src] = (O[t][src] || 0) + 1; return f(src, ...x); }; }
      for (const k of Object.keys(Audio_.fgSe)) { const f = Audio_.fgSe[k]; Audio_.fgSe[k] = (...x) => { O.fg['fgSe.' + k] = (O.fg['fgSe.' + k] || 0) + 1; return f(...x); }; } });
    let asked = 0, worst = 0;
    for (let i = 0; i < 1; i++) { // 裏で回っているモード選び → 入口 → 地図 を、待たずに通り抜ける。入る時刻を1回ごとにずらす
      await page.waitForTimeout(Number(process.env.AT || 1500)); const pre = await page.evaluate(() => { const O = window.__o, n = JSON.stringify([O.se, O.file]); O.peak = 0; O.se = {}; O.file = {}; O.fg = {}; O.quietOff = 0; return n; });
      await clickSelector('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub-story]', { timeout: 20000 }); await clickSelector('[data-rhythm-hub-story]'); await page.waitForSelector('[data-beat-quest-map]', { timeout: 20000 });
      await page.waitForTimeout(3500); const r = await page.evaluate(() => ({ ...window.__o, bus: Audio_.novelOutLevels().node.se })); worst = Math.max(worst, r.peak); asked += Object.values(r.se).reduce((x, y) => x + y, 0) + Object.values(r.file).reduce((x, y) => x + y, 0);
      console.log(`${i + 1}回目 入る前の頼み ${pre} 入ってから`, JSON.stringify(r));
      for (let k = 0; k < 4 && !(await page.$('[data-rhythm-mode-hub]')); k++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /戻る|入口へ/.test(`${x.innerText} ${x.getAttribute('aria-label') || ''}`)); if (b) b.click(); }); await page.waitForTimeout(500); }
    }
    console.log('入ってからの裏の音の頼み', asked, '波の山の最大', worst);
    check('急いで入っても、裏のバトルの音が出口へ出ない', worst < 1e-4, String(worst));
  } finally {
    await browser.close();
  }

  const ng = results.filter((r) => !r).length;
  console.log(`\n${results.length - ng}/${results.length} 項目OK（見た目の寸法はこの環境では測れないため未確認）`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

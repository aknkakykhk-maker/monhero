// フロリエル固有 Lv.5「雪原の花よ奇跡を灯せ」の専用の絵と音(2026-12-19 社長承認)を、本番の部品で動かして確かめ、止め絵を撮る。
//   node tools/battle/floriel-u6-fx-shots.js [--out <フォルダ>] [--sizes 390x844,320x568,844x390] [--base origin/main] [--no-dex]
// 見ること(どれかが外れたら終了コード 1):
//   ・バトル: 本番と同じ部品(ThemedAttackMotion・AttackTargetFx・SpecialMoveFx・BattleFxRenewLayer)を、本番と同じ順(溜め 650ms → 放つ)で動かし、
//     敵の上に4コマが順に出る・専用の音が溜めの頭で1回だけ鳴る・放つときに音を足さない・ほかの技(固有 Lv.4)は今までどおり
//   ・図鑑: 本物の図鑑の「攻撃アクション」を開き、技の一覧からこの技を選ぶ。立ち絵の上に4コマ・専用の音が1回。
//     再生の途中で別の技に切り替えると、前の音は止まり、新しく鳴らない
// 撮る物: docs/progress/... へ 着弾の止め絵(左=今 main・右=直し)。今の版は、作業ツリーと違う monster-hero/ のファイルを --base の版から配る
// フロリエルは公開の印(FLORIEL_OPEN)が切なので、撮るブラウザに配る data/ally-monsters.js だけ印を入にする(ゲームのファイルは変えない)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(argOf('--out', 'docs/progress/floriel-u6-bouquet-2026-12-19'));
const SIZES = String(argOf('--sizes', '390x844,320x568,844x390')).split(',').map((s) => s.split('x').map(Number));
const BASE = argOf('--base', 'origin/main');
const DEX = !args.includes('--no-dex');
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' };
const OPEN_FROM = 'var FLORIEL_OPEN = false;';
const changed = new Set(execFileSync('git', ['diff', '--name-only', BASE, '--', 'monster-hero'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean));
const baseFile = (rel) => { try { return execFileSync('git', ['show', `${BASE}:${rel}`], { cwd: ROOT, maxBuffer: 256 * 1024 * 1024 }); } catch (_) { return null; } };
let opened = 0;
const serve = (variant) => new Promise((r) => {
  const s = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
    let body = null;
    if (variant === 'before' && changed.has(rel)) { body = baseFile(rel); if (!body) { res.writeHead(404); res.end(); return; } }
    else if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    if (rel === 'monster-hero/data/ally-monsters.js') { const t = (body || fs.readFileSync(f)).toString('utf8'); if (t.includes(OPEN_FROM)) opened++; res.end(t.replace(OPEN_FROM, 'var FLORIEL_OPEN = true;')); return; }
    if (body) { res.end(body); return; }
    fs.createReadStream(f).pipe(res);
  }).listen(0, () => r(s));
});
// 撮るブラウザの最初の保存(案内は見たことにする・フロリエルを持っている)
const SEED = `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi', 'Ark', 'Floriel']);
  put('mh_unlocked_monsters', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi', 'Ark', 'Floriel']);
})()`;
// 効果音を鳴らした記録(鳴らさず、時刻とファイルだけ書き留める)。止めた回数も数える
const SE_LOG = `(() => {
  window.__seLog = []; window.__seStopped = 0;
  const hook = () => {
    if (typeof Audio_ !== 'object' || !Audio_ || Audio_.__hooked) return;
    Audio_.__hooked = true;
    const rec = (fg) => (src, opts) => {
      if (opts && typeof opts.wanted === 'function' && !opts.wanted()) { window.__seLog.push({ src, at: performance.now(), skipped: true, fg }); return Promise.resolve(null); }
      window.__seLog.push({ src, at: performance.now(), fg });
      return Promise.resolve({ stop: () => { window.__seStopped++; } });
    };
    Audio_.playSeFile = rec(false); Audio_.fgPlaySeFile = rec(true);
  };
  const t = setInterval(() => { hook(); if (typeof Audio_ === 'object' && Audio_ && Audio_.__hooked) clearInterval(t); }, 50);
})()`;

(async () => {
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  fs.mkdirSync(OUT, { recursive: true });
  let ng = 0, n = 0;
  const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
  const newPage = async (W, H) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await ctx.addInitScript(SEED); await ctx.addInitScript(SE_LOG);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    return { ctx, page, errors };
  };

  // ── バトル(本番の部品を台に並べる。並べ方は tools/battle/battle-fx-renew-video.js と同じ) ──
  const battle = async (url, W, H, tag) => {
    const { ctx, page, errors } = await newPage(W, H);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof BattleFxRenewLayer === 'function' && typeof ThemedAttackMotion === 'function' && typeof Audio_ === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS.Floriel && Audio_.__hooked, null, { timeout: 90000 });
    const info = await page.evaluate(() => {
      [...document.body.children].forEach((el) => { el.style.display = 'none'; });
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:1;background:radial-gradient(circle at 50% 28%,#1f2a4d,#0a0d1c 72%);overflow:hidden';
      document.body.appendChild(host);
      window.__btRoot = ReactDOM.createRoot(host);
      const W = window.innerWidth, H = window.innerHeight, land = W > H;
      const E = { x: W / 2, y: H * (land ? 0.32 : 0.3), d: Math.min(W * 0.5, land ? 150 : 200) };
      const slotW = Math.min(104, W * 0.27), slotY = H * (land ? 0.72 : 0.74);
      const slotX = [W / 2 - slotW - 12, W / 2, W / 2 + slotW + 12];
      const h = React.createElement;
      window.__btStage = (skill, phase) => {
        const mons = ['Golem', 'Floriel', 'Ark'], attacker = 1;
        let anim = null;
        if (phase) anim = phase === 'charge' ? { slotIndex: attacker, charge: true } : { slotIndex: attacker, charge: false, motion: 'default', twinBlade: false, sakura: false, skillName: skill };
        const slotSkill = phase ? { slotIndex: attacker, name: skill, type: 'unique', ownerId: 'Floriel' } : null;
        const aim = attackAimVars(Math.round(E.x - slotX[attacker]), Math.round(E.y - slotY));
        const slot = (id, i) => {
          const m = ALL_PLAYER_MONSTERS[id];
          const img = h('img', { src: m.imgUrl, alt: '', draggable: false, style: { width: 64, height: 64, objectFit: 'contain', display: 'block' } });
          const moving = anim && anim.slotIndex === i;
          const themed = moving ? themedAttackKindOf(anim, id) : null;
          const inner = !moving ? h('span', { style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, img)
            : h('span', { style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, animation: themed ? undefined : attackMotionAnimation(anim), ...aim } },
              themed ? h(ThemedAttackMotion, { kind: themed, lunge: anim.charge === false, image: img }) : img);
          return h('div', { key: i, 'data-slot-index': i, style: { position: 'absolute', left: slotX[i] - slotW / 2, top: slotY - slotW * 0.6, width: slotW, height: slotW * 1.2, borderRadius: 12,
            border: '2px solid rgba(251,191,36,.7)', background: 'rgba(15,23,42,.85)', zIndex: moving ? 50 : 1 } },
            h('div', { 'data-tactics-attack-image': true, style: { position: 'absolute', left: 0, right: 0, top: 6, height: 84 } }, inner),
            h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 6, textAlign: 'center', color: '#fde68a', font: '900 11px system-ui' } }, m.name));
        };
        return h(React.Fragment, null,
          h('div', { 'data-attack-target': true, style: { position: 'absolute', left: E.x - E.d / 2, top: E.y - E.d / 2, width: E.d, height: E.d, borderRadius: '50%', border: '4px solid #f87171',
            background: `rgba(0,0,0,.35) url('${ENEMY_DATA.Naga.imgUrl}') center/78% no-repeat` } }, anim ? h(AttackTargetFx, { anim, attackerId: 'Floriel' }) : null),
          mons.map(slot),
          typeof BattleFxRenewPreloader === 'function' ? h(BattleFxRenewPreloader, { ids: mons }) : null,
          anim ? h(BattleFxRenewLayer, { anim, attackerId: 'Floriel', skillName: skill, speed: 1, off: false }) : null,
          anim ? h(SpecialMoveFx, { slotSkill, attackAnim: anim, mon: ALL_PLAYER_MONSTERS.Floriel, ownerId: 'Floriel' }) : null);
      };
      // 本番(60-app の固有技)と同じ順で音を鳴らす。一新した技でなければ本番は合成音(Audio_.se.special)なので、ここでは「合成音」と書き留める
      window.__btPlay = (skill, phase) => {
        window.__btRoot.render(window.__btStage(skill, phase));
        const anim = phase === 'charge' ? { charge: true } : { charge: false, motion: 'default', skillName: skill };
        const played = battleFxRenewPlaySe(battleFxRenewKindOf(anim, 'Floriel', skill), (v) => v);
        if (!played) window.__seLog.push({ src: phase === 'charge' ? 'synth:special' : 'synth:impact', at: performance.now() });
      };
      const names = ALL_PLAYER_MONSTERS.Floriel.unique.names;
      return { u5: names[5], u4: names[4] };
    });
    await page.evaluate((s) => window.__btRoot.render(window.__btStage(s, null)), info.u5);
    await page.waitForTimeout(1800);
    const play = async (skill, shotAt) => {
      await page.evaluate(() => { window.__seLog = []; });
      await page.evaluate((s) => window.__btPlay(s, 'charge'), skill);
      await page.waitForTimeout(650);
      await page.evaluate((s) => window.__btPlay(s, 'release'), skill);
      // 放ってから 60・190・330・640ms に、見えている(不透明な)コマを読む
      const frames = [];
      let last = 0;
      for (const t of [60, 190, 330, 640]) {
        await page.waitForTimeout(t - last); last = t;
        frames.push(await page.evaluate(() => [...document.querySelectorAll('[data-btfx="floriel-u6"]')].filter((e) => Number(getComputedStyle(e).opacity) > 0.05).map((e) => e.getAttribute('data-btfx-frame')).join(',')));
      }
      return { frames, log: await page.evaluate(() => window.__seLog.slice()) };
    };
    // 着弾(雪花三輪)の止め絵: 放ってから 330ms
    await page.evaluate(() => { window.__seLog = []; });
    await page.evaluate((s) => window.__btPlay(s, 'charge'), info.u5);
    await page.waitForTimeout(650);
    await page.evaluate((s) => window.__btPlay(s, 'release'), info.u5);
    await page.waitForTimeout(330);
    await page.evaluate(() => { try { document.getAnimations().forEach((a) => a.pause()); } catch (e) {} });
    await page.screenshot({ path: path.join(OUT, `u6-battle-${W}x${H}-${tag}.png`) }); n++;
    await page.evaluate(() => { try { document.getAnimations().forEach((a) => a.play()); } catch (e) {} });
    await page.waitForTimeout(900);
    if (tag === 'after') {
      const a = await play(info.u5);
      ok(`バトル ${W}x${H}: 4コマが順に出る(蕾 → 光の種 → 雪花三輪 → 花びら)`, a.frames.join('|') === '0|1|2|3', a.frames.join('|'));
      const u6 = a.log.filter((e) => /se-bt-floriel-u6/.test(e.src));
      ok(`バトル ${W}x${H}: 専用の音が溜めの頭で1回だけ・ほかの音・合成音は鳴らさない`, u6.length === 1 && a.log.length === 1, a.log.map((e) => e.src).join(' '));
      const b = await play(info.u4);
      ok(`バトル ${W}x${H}: ほかの固有技(Lv.4)は専用の絵・音を出さない`, b.frames.every((f) => f === '') && !b.log.some((e) => /floriel-u6/.test(e.src)), b.log.map((e) => e.src).join(' '));
      ok(`バトル ${W}x${H}: 実行時エラーなし`, errors.length === 0, errors.join(' / '));
    }
    await ctx.close();
  };

  // ── 図鑑(本物の画面を開く) ──
  const dex = async (url, W, H, tag) => {
    const { ctx, page, errors } = await newPage(W, H);
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.getElementById('root')?.children.length > 0, null, { timeout: 60000 });
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 40000 }).catch(() => {});
    const tapText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => r.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) { b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); } return !!b; }, re.source);
    const closeOverlays = async () => { for (let i = 0; i < 12; i++) { const c = await tapText(/^(確認|受け取る|閉じる|OK|あとで読む|スキップ|とじる)$/); if (!c) break; await page.waitForTimeout(350); } };
    await tapText(/TAP TO START/); await page.waitForTimeout(2200);
    await page.evaluate(() => { document.querySelector('button[aria-label="トップ画面へ進む"]')?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
    await page.waitForTimeout(2200); await closeOverlays();
    for (const re of [/M\/B管理/, /図鑑/]) { await tapText(re); await page.waitForTimeout(1200); await closeOverlays(); }
    const opened = await page.evaluate(() => { const el = [...document.querySelectorAll('button')].find((b) => /フロリエル/.test(b.innerText || b.getAttribute('aria-label') || '')); if (el) el.click(); return !!el; });
    await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector('[data-dex-attack-preview]')?.click());
    const stage = await page.waitForSelector('[data-attack-preview-stage]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (!opened || !stage) { ok(`図鑑 ${W}x${H}: 攻撃アクションが開けた`, false, `フロリエル ${opened} 舞台 ${stage}`); await page.screenshot({ path: path.join(OUT, `debug-dex-${W}x${H}-${tag}.png`) }); await ctx.close(); return; }
    await page.waitForTimeout(1500);
    const names = await page.evaluate(() => ALL_PLAYER_MONSTERS.Floriel.unique.names);
    const pick = (name) => page.evaluate((nm) => { const b = [...document.querySelectorAll('[data-skill-motion]')].find((x) => x.getAttribute('data-skill-motion') === nm); if (b) b.click(); return !!b; }, name);
    await page.evaluate(() => { window.__seLog = []; window.__seStopped = 0; });
    const picked = await pick(names[5]);
    // 放つ(溜め 650ms のあと)を待って、雪花三輪(放ってから 270〜590ms)が見えている所で撮る
    await page.waitForFunction(() => !!document.querySelector('[data-battle-fx-renew="florielU6"]'), null, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(tag === 'after' ? 330 : 0);
    if (tag !== 'after') await page.waitForTimeout(980);
    await page.evaluate(() => { try { document.getAnimations().forEach((a) => a.pause()); } catch (e) {} });
    const shown = await page.evaluate(() => [...document.querySelectorAll('[data-btfx="floriel-u6"]')].length);
    await page.screenshot({ path: path.join(OUT, `u6-dex-${W}x${H}-${tag}.png`) }); n++;
    await page.evaluate(() => { try { document.getAnimations().forEach((a) => a.play()); } catch (e) {} });
    await page.waitForTimeout(1600);
    const log1 = await page.evaluate(() => window.__seLog.slice());
    if (tag === 'after') {
      ok(`図鑑 ${W}x${H}: 技の一覧からこの技を選べた`, picked);
      ok(`図鑑 ${W}x${H}: 舞台に専用の絵が出る`, shown > 0, `${shown}枚`);
      ok(`図鑑 ${W}x${H}: 専用の音が1回だけ鳴る`, log1.filter((e) => /floriel-u6/.test(e.src) && !e.skipped).length === 1 && log1.length === 1, log1.map((e) => e.src).join(' '));
      // 途中で切り替える: この技を始めてすぐ、図鑑の詳細へ戻る → 前の音は止まり、あとから鳴らない
      await page.evaluate(() => { window.__seLog = []; window.__seStopped = 0; });
      await pick(names[5]);
      await page.waitForTimeout(120);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /図鑑の詳細へ戻る/.test(x.getAttribute('aria-label') || x.innerText || '')); if (b) b.click(); });
      await page.waitForTimeout(1500);
      const log2 = await page.evaluate(() => ({ log: window.__seLog.slice(), stopped: window.__seStopped }));
      ok(`図鑑 ${W}x${H}: 閉じたら鳴っている音を止め、あとから鳴らない`, log2.stopped >= 1 && log2.log.filter((e) => !e.skipped).length <= 1, `鳴らした ${log2.log.filter((e) => !e.skipped).length} 止めた ${log2.stopped}`);
      ok(`図鑑 ${W}x${H}: 実行時エラーなし`, errors.length === 0, errors.join(' / '));
    } else {
      ok(`図鑑 ${W}x${H}(今): 専用の絵・音は無い`, shown === 0 && !log1.some((e) => /floriel-u6/.test(e.src)));
    }
    await ctx.close();
  };

  for (const tag of ['before', 'after']) {
    const server = await serve(tag);
    const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
    for (const [W, H] of SIZES) {
      try { await battle(url, W, H, tag); } catch (e) { ok(`バトル ${tag} ${W}x${H}`, false, String(e).slice(0, 200)); }
      if (DEX) { try { await dex(url, W, H, tag); } catch (e) { ok(`図鑑 ${tag} ${W}x${H}`, false, String(e).slice(0, 200)); } }
    }
    server.close();
  }
  await browser.close();
  ok('撮るブラウザでフロリエルの公開の印を入にできた', opened > 0);
  console.log(`\n${n}枚 撮りました → ${OUT}${ng ? `\nNG ${ng} 件` : '\nすべてOK'}`);
  process.exit(ng ? 1 : 0);
})();

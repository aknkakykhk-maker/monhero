// フロリエルの技の専用の絵と音(2026-12-19・固有 Lv.5 のほかの17技)を、本番の部品で動かして確かめ、止め絵を撮る。
//   node tools/battle/floriel-skill-fx-shots.js [--keys n0,n1,…] [--out <フォルダ>] [--sizes 390x844,320x568,844x390] [--base origin/main] [--no-dex]
// 見ること(どれかが外れたら終了コード 1):
//   ・バトル: 本番と同じ部品(ThemedAttackMotion・AttackTargetFx・SpecialMoveFx・BattleFxRenewLayer)を本番と同じ順で動かし、
//     敵の上に4コマが順に出る・通常技は専用の音1本だけ・固有技は溜めの頭に今までの溜めの音(Lv.7 は swing・ほかは magic-cast)と放つときの専用の音1本だけ・
//     今までの当たる音や合成音は鳴らさない・固有 Lv.5 とほかの子の技は今までどおり・実行時エラーなし
//   ・図鑑: 本物の図鑑の「攻撃アクション」で技を選ぶと、専用の絵が出て専用の音が1回だけ鳴る。閉じたら止まり、あとから鳴らない
// 撮る物: --out へ 着弾の止め絵(左=今 main・右=直し)を大きさごとに1枚(battle-<幅>x<高>-compare.webp・dex-<幅>x<高>-compare.webp)
// フロリエルは公開の印(FLORIEL_OPEN)が切なので、撮るブラウザに配る data/ally-monsters.js だけ印を入にする(ゲームのファイルは変えない)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), { execFileSync } = require('child_process');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(argOf('--out', 'docs/progress/floriel-skills-2026-12-19'));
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

const KEYS = String(argOf('--keys', 'n0,n1,n2,n3,n4,n5,n6,n7,n8,u0,u1,u2,u3,u4,u6,u7,u8')).split(',').filter(Boolean);
const sharp = require(path.join(__dirname, '..', 'node_modules', 'sharp'));

(async () => {
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  fs.mkdirSync(OUT, { recursive: true });
  const TMP = fs.mkdtempSync(path.join(require('os').tmpdir(), 'floriel-shots-'));
  let ng = 0;
  const ok = (name, cond, note = '') => { if (!cond) ng++; if (!cond || process.env.VERBOSE) console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); return cond; };
  let okCount = 0; const ok2 = (...a) => { if (ok(...a)) okCount++; };
  const newPage = async (W, H) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await ctx.addInitScript(SEED); await ctx.addInitScript(SE_LOG);
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    return { ctx, page, errors };
  };
  const shots = {}; // shots[`${kind}-${W}x${H}`][key][tag] = png path

  // ── バトル(本番の部品を台に並べる。並べ方は floriel-u6-fx-shots.js と同じ) ──
  const battle = async (url, W, H, tag) => {
    const { ctx, page, errors } = await newPage(W, H);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof BattleFxRenewLayer === 'function' && typeof ThemedAttackMotion === 'function' && typeof Audio_ === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS.Floriel && Audio_.__hooked, null, { timeout: 90000 });
    await page.evaluate(() => {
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
      // 技の枠('n0'・'u3' など)から 名前・固有か・動き を引く
      window.__btSkill = (key, monId = 'Floriel') => {
        const unique = key[0] === 'u', i = Number(key.slice(1)), m = ALL_PLAYER_MONSTERS[monId];
        const name = unique ? m.unique.names[i] : HERO_ATK_NAMES[monId][i];
        const th = skillAttackThemeOf(monId, name, unique);
        return { name, unique, motion: th ? 'default' : m.atkMotion, monId };
      };
      window.__btStage = (sk, phase) => {
        const mons = ['Golem', sk.monId, 'Ark'], attacker = 1;
        let anim = null;
        if (phase === 'charge') anim = { slotIndex: attacker, charge: true };
        else if (phase === 'release') anim = { slotIndex: attacker, charge: false, motion: sk.motion, twinBlade: false, sakura: false, skillName: sk.name };
        else if (phase === 'normal') anim = { slotIndex: attacker, motion: sk.motion, twinBlade: false, sakura: false, skillName: sk.name };
        const slotSkill = phase ? { slotIndex: attacker, name: sk.name, type: sk.unique ? 'unique' : 'normal', ownerId: sk.monId } : null;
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
            background: `rgba(0,0,0,.35) url('${ENEMY_DATA.Naga.imgUrl}') center/78% no-repeat` } }, anim ? h(AttackTargetFx, { anim, attackerId: sk.monId }) : null),
          mons.map(slot),
          typeof BattleFxRenewPreloader === 'function' ? h(BattleFxRenewPreloader, { ids: mons }) : null,
          anim ? h(BattleFxRenewLayer, { anim, attackerId: sk.monId, skillName: sk.name, speed: 1, off: false }) : null,
          anim && sk.unique ? h(SpecialMoveFx, { slotSkill, attackAnim: anim, mon: ALL_PLAYER_MONSTERS[sk.monId], ownerId: sk.monId }) : null);
      };
      // 本番(60-app)と同じ順で音を鳴らす。一新した技でなければ本番は合成音なので「合成音」と書き留める
      window.__btPlay = (sk, phase) => {
        window.__btRoot.render(window.__btStage(sk, phase));
        const anim = phase === 'charge' ? { charge: true } : phase === 'release' ? { charge: false, motion: sk.motion, skillName: sk.name } : { motion: sk.motion, skillName: sk.name };
        const info = battleFxRenewKindOf(anim, sk.monId, sk.name);
        const played = battleFxRenewPlaySe(info, (v) => v);
        if (!played) window.__seLog.push({ src: phase === 'charge' ? 'synth:special' : phase === 'release' ? 'synth:impact' : 'synth:attack', at: performance.now() });
        const spec = info ? battleFxRenewSpecOf(info) : null;
        const at = spec && spec.fx ? spec.fx.map((p) => battleFxRenewAt(p.at, info)) : [];
        // 見えているコマを、ページの時計で各コマの真ん中の時刻に読む
        window.__btFrames = [];
        if (info && at.length === 4) {
          const sheet = spec.fx[0].s;
          // 起点は絵の層が画面に出た時刻(絵の遅れは描くまでの数十 ms。本番も同じだけ全部のコマがずれる)
          const t0 = performance.now();
          const start = () => {
            if (!document.querySelector(`[data-btfx="${sheet}"]`) && performance.now() - t0 < 500) { requestAnimationFrame(start); return; }
            at.forEach((a, i) => setTimeout(() => { window.__btFrames[i] = [...document.querySelectorAll(`[data-btfx="${sheet}"]`)].filter((e) => Number(getComputedStyle(e).opacity) > 0.05).map((e) => e.getAttribute('data-btfx-frame')).join(','); },
              i < 3 ? Math.round((a + at[i + 1]) / 2) : a + 100));
          };
          requestAnimationFrame(start);
        }
        return { kind: info && info.kind, hit: info && info.hit, at };
      };
    });
    const run = async (key, monId, shotPath) => {
      const sk = await page.evaluate(([k, m]) => window.__btSkill(k, m), [key, monId]);
      await page.evaluate((s) => window.__btRoot.render(window.__btStage(s, null)), sk);
      await page.waitForTimeout(300);
      await page.evaluate(() => { window.__seLog = []; });
      if (sk.unique) { await page.evaluate((s) => window.__btPlay(s, 'charge'), sk); await page.waitForTimeout(650); }
      const r = await page.evaluate(([s, ph]) => window.__btPlay(s, ph), [sk, sk.unique ? 'release' : 'normal']);
      const t0 = Date.now();
      const frames = [];
      const hitAt = Number.isFinite(r.hit) ? r.hit : (r.at[2] != null ? r.at[2] + 30 : 400);
      if (shotPath) {
        const wait = hitAt + 15 - (Date.now() - t0);
        if (wait > 0) await page.waitForTimeout(wait);
        await page.evaluate(() => { try { window.__paused = document.getAnimations().filter((a) => a.playState === 'running'); window.__paused.forEach((a) => a.pause()); } catch (e) {} });
        await page.screenshot({ path: shotPath });
        await page.evaluate(() => { try { (window.__paused || []).forEach((a) => a.play()); } catch (e) {} });
      }
      await page.waitForTimeout(1500);
      frames.push(...await page.evaluate(() => window.__btFrames.slice()));
      return { sk, r, frames, log: await page.evaluate(() => window.__seLog.map((e) => e.src)) };
    };
    for (const key of KEYS) {
      const id = `battle-${W}x${H}`;
      shots[id] = shots[id] || {}; shots[id][key] = shots[id][key] || {};
      const shotPath = path.join(TMP, `${id}-${key}-${tag}.png`);
      await run(key, 'Floriel', shotPath);
      shots[id][key][tag] = shotPath;
      if (tag !== 'after') continue;
      // 確かめるのは撮らない回で(止め絵のために動きを止めると、コマの時刻がずれる)
      const a = await run(key, 'Floriel', null);
      const name = `バトル ${W}x${H} ${key}「${a.sk.name}」`;
      ok2(`${name}: 専用の組み立て`, a.r.kind === `floriel:${key}`, a.r.kind);
      // 着弾のコマ(3つ目)が技の当たる時刻にそろう
      // 機械が重いと読む時刻が少しぶれるので、「各コマの真ん中の時刻に、そのコマが見えている」で見る(前後のコマが重なっていてもよい)
      ok2(`${name}: 4コマが順に出る`, [0, 1, 2, 3].every((i) => String(a.frames[i] || '').split(',').includes(String(i))), a.frames.join('|'));
      const mine = a.log.filter((s) => s.includes(`se-bt-floriel-skill-${key}.mp3`)).length;
      const charge = a.sk.unique ? a.log.filter((s) => /se-bt-(magic-cast|swing)\.mp3/.test(s)) : [];
      const wantCharge = key === 'u7' ? 'se-bt-swing.mp3' : 'se-bt-magic-cast.mp3';
      ok2(`${name}: 音は${a.sk.unique ? '今までの溜めの音 + ' : ''}専用の音1本だけ`, mine === 1 && a.log.length === (a.sk.unique ? 2 : 1) && (!a.sk.unique || (charge.length === 1 && charge[0].includes(wantCharge))), a.log.join(' '));
    }
    if (tag === 'after') {
      const u5 = await run('u5', 'Floriel', null);
      ok2(`バトル ${W}x${H} 固有 Lv.5 は今までどおり`, u5.r.kind === 'florielU6' && u5.log.length === 1 && /floriel-u6/.test(u5.log[0]), `${u5.r.kind} ${u5.log.join(' ')}`);
      const ark = await run('n0', 'Ark', null);
      ok2(`バトル ${W}x${H} アークの同じ枠の技は今までどおり`, !String(ark.r.kind || '').startsWith('floriel') && !ark.log.some((s) => /floriel/.test(s)), `${ark.r.kind} ${ark.log.join(' ')}`);
      ok2(`バトル ${W}x${H}: 実行時エラーなし`, errors.length === 0, errors.join(' / '));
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
    if (!opened || !stage) { ok(`図鑑 ${W}x${H}: 攻撃アクションが開けた`, false, `フロリエル ${opened} 舞台 ${stage}`); await ctx.close(); return; }
    await page.waitForTimeout(1500);
    const pick = (name) => page.evaluate((nm) => { const b = [...document.querySelectorAll('[data-skill-motion]')].find((x) => x.getAttribute('data-skill-motion') === nm); if (b) b.click(); return !!b; }, name);
    const id = `dex-${W}x${H}`;
    shots[id] = shots[id] || {};
    for (const key of KEYS) {
      const sk = await page.evaluate((k) => { const u = k[0] === 'u', i = Number(k.slice(1)); return { name: u ? ALL_PLAYER_MONSTERS.Floriel.unique.names[i] : HERO_ATK_NAMES.Floriel[i], unique: u }; }, key);
      await page.evaluate(() => { window.__seLog = []; window.__seStopped = 0; });
      const picked = await pick(sk.name);
      // 着弾(3コマ目)が見えている所で撮る(今の版は専用の絵が無いので、同じ時刻で撮る)
      const t0 = Date.now();
      const layer = await page.waitForFunction((k) => !!document.querySelector(`[data-battle-fx-renew="floriel:${k}"]`), key, { timeout: 2500 }).then(() => true).catch(() => false);
      const hit = await page.evaluate((k) => { const i = Number(k.slice(1)), u = k[0] === 'u'; const th = skillAttackThemeOf('Floriel', u ? ALL_PLAYER_MONSTERS.Floriel.unique.names[i] : HERO_ATK_NAMES.Floriel[i], u); const sp = th ? skillFxSpecOf(th) : null; return sp && sp.hit ? sp.hit : 522; }, key);
      const startWait = layer ? 0 : (sk.unique ? 650 : 0) - (Date.now() - t0);
      if (startWait > 0) await page.waitForTimeout(startWait);
      await page.waitForTimeout(hit + 15);
      await page.evaluate(() => { try { window.__paused = document.getAnimations().filter((a) => a.playState === 'running'); window.__paused.forEach((a) => a.pause()); } catch (e) {} });
      const shown = await page.evaluate((k) => document.querySelectorAll(`[data-btfx="floriel-skill-${k}"]`).length, key);
      const shotPath = path.join(TMP, `${id}-${key}-${tag}.png`);
      await page.screenshot({ path: shotPath });
      shots[id][key] = shots[id][key] || {}; shots[id][key][tag] = shotPath;
      await page.evaluate(() => { try { (window.__paused || []).forEach((a) => a.play()); } catch (e) {} });
      await page.waitForTimeout(1500);
      const log = await page.evaluate(() => window.__seLog.filter((e) => !e.skipped).map((e) => e.src));
      if (tag === 'after') {
        const name = `図鑑 ${W}x${H} ${key}「${sk.name}」`;
        ok2(`${name}: 選べた・専用の絵が出る`, picked && layer && shown > 0, `選んだ ${picked} 絵 ${shown}`);
        ok2(`${name}: 専用の音が1回だけ`, log.length === 1 && log[0].includes(`se-bt-floriel-skill-${key}.mp3`), log.join(' '));
      } else ok(`図鑑 ${W}x${H}(今) ${key}: 専用の絵・音は無い`, shown === 0 && !log.some((s) => /floriel-skill-/.test(s)));
    }
    if (tag === 'after') {
      // 途中で閉じる: 技を選んですぐ図鑑の詳細へ戻る → 鳴っている音を止め、あとから鳴らない
      const nm = await page.evaluate(() => ALL_PLAYER_MONSTERS.Floriel.unique.names[8]);
      await page.evaluate(() => { window.__seLog = []; window.__seStopped = 0; });
      await pick(nm);
      await page.waitForTimeout(800);
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /図鑑の詳細へ戻る/.test(x.getAttribute('aria-label') || x.innerText || '')); if (b) b.click(); });
      await page.waitForTimeout(1500);
      const l2 = await page.evaluate(() => ({ played: window.__seLog.filter((e) => !e.skipped).length, stopped: window.__seStopped }));
      ok2(`図鑑 ${W}x${H}: 閉じたら鳴っている音を止め、あとから鳴らない`, l2.played <= 1 && l2.stopped >= l2.played, `鳴らした ${l2.played} 止めた ${l2.stopped}`);
      ok2(`図鑑 ${W}x${H}: 実行時エラーなし`, errors.length === 0, errors.join(' / '));
    }
    await ctx.close();
  };

  for (const tag of ['before', 'after']) {
    const server = await serve(tag);
    const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
    for (const [W, H] of SIZES) {
      try { await battle(url, W, H, tag); } catch (e) { ok(`バトル ${tag} ${W}x${H}`, false, String(e).slice(0, 300)); }
      if (DEX) { try { await dex(url, W, H, tag); } catch (e) { ok(`図鑑 ${tag} ${W}x${H}`, false, String(e).slice(0, 300)); } }
    }
    server.close();
  }
  await browser.close();
  ok('撮るブラウザでフロリエルの公開の印を入にできた', opened > 0);
  // 止め絵: 大きさごとに1枚(行 = 技・左 = 今・右 = 直し)。縦画面は上 6 割(敵と技の辺り)、横画面は上 7 割を切り出す
  let made = 0;
  for (const [id, byKey] of Object.entries(shots)) {
    const [W, H] = id.split('-')[1].split('x').map(Number);
    const cropH = Math.round(H * (W > H ? 0.7 : (id.startsWith('dex') ? 0.75 : 0.55)));
    const cellW = W > H ? 420 : 240, cellH = Math.round(cropH * cellW / W), gap = 6, label = 22;
    const keys = KEYS.filter((k) => byKey[k] && byKey[k].before && byKey[k].after);
    if (!keys.length) continue;
    const comp = [];
    for (const [r, k] of keys.entries()) {
      for (const [c, tag] of ['before', 'after'].entries()) {
        const buf = await sharp(byKey[k][tag]).extract({ left: 0, top: 0, width: W, height: cropH }).resize(cellW, cellH).toBuffer();
        comp.push({ input: buf, left: c * (cellW + gap), top: label + r * (cellH + gap) });
      }
    }
    const title = Buffer.from(`<svg width="${cellW * 2 + gap}" height="${label}"><text x="4" y="16" font-size="14" font-family="sans-serif" fill="#fde68a">左=今(main) 右=直し ${id} 行: ${keys.join(' ')}</text></svg>`);
    await sharp({ create: { width: cellW * 2 + gap, height: label + keys.length * (cellH + gap), channels: 3, background: '#111827' } })
      .composite([{ input: title, left: 0, top: 0 }, ...comp]).webp({ quality: 72 }).toFile(path.join(OUT, `${id}-compare.webp`));
    made++;
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\nOK ${okCount} 件・止め絵 ${made} 枚 → ${OUT}${ng ? `\nNG ${ng} 件` : '\nすべてOK'}`);
  process.exit(ng ? 1 : 0);
})();

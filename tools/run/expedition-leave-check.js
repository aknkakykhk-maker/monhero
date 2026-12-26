#!/usr/bin/env node
// 遠征が入の時、クイックの∞は戦いの画面を見ている間だけ回る(社長 2026-12-24 r1223-499・500)。離れた時に、ごほうびを失わず、戦いへ引き戻されないかを本物のゲームで見る。
//   node tools/run/expedition-leave-check.js     (約1分。SHOT_DIR=… で止め絵も撮る)
// 見る場面: ①周の始まり(カードを選んだ直後の約0.5秒) ②周の途中 ③最後のWAVEを倒した直後(その周はクリアとして入る) ④2周めの途中 ⑤戦いの画面にいれば次の周へ進む ⑥WAVE5 を倒した後の3つの場面
'use strict';
process.env.PORT = process.env.PORT || '8944';
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const mon = { id: 'q0', baseId: 'Mocchi', name: 'もちまる', bondXp: 90000, rebirthCount: 40, levelCap: 400, createdAt: 1, statPoints: { hp: 1e6, atk: 1e6, def: 1e6, guts: 200 } };
src = src.replace("put('mh_gold', 1000);", `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_masu_mons',${JSON.stringify([mon])}); put('mh_masu_migrated',true); put('mh_breeder_xp',50000000); put('mh_beat_shop_vip_letter_seen_v1',true); put('mh_battle_speed',4); put('mh_monster_roster',['masu:q0','Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro']);`)
  .replace("if (sessionStorage.getItem('__qaSeeded')) return;", "window.__mhExpeditionPreview = true; if (sessionStorage.getItem('__qaSeeded')) return;").replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'");
const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${src}\nmodule.exports={serve,boot};`, file);
const { serve, boot } = m.exports;
(async () => {
  const server = await serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const now = (page) => page.evaluate(() => { const s = window.__mhExpeditionProbe.now(), read = (k) => JSON.parse(localStorage.getItem(k) || '0'); return { ...s, saved: read('mh_gold'), clears: read('mh_quick_clears_Beginner'), xp: read('mh_breeder_xp'), auto: JSON.parse(localStorage.getItem('mh_auto_settings_v1')).quickRun.autoStart }; });
  // 場面が来た、その瞬間に離れる(画面の中で待つ)
  //   時計(15ミリ秒ごと)だけだと、出たその場で先へ進む画面(∞の間の結果・成長)を捕まえられない。画面が書き変わった瞬間にも見る(2026-12-26)
  const leaveWhen = (page, cond, screen) => page.evaluate(([c, to]) => new Promise((resolve) => {
    const ok = new Function('s', `return ${c}`), t0 = Date.now(); let done = false, id = 0, seen = null;
    const look = () => { if (done) return; const s = window.__mhExpeditionProbe.now(), hit = ok(s); if (!hit && Date.now() - t0 <= 120000) return; done = true; clearInterval(id); seen.disconnect(); window.__mhExpeditionProbe.go(to); resolve(hit ? s : null); };
    seen = new MutationObserver(look); seen.observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true }); id = setInterval(look, 15);
  }), [cond, screen]);
  const gone = async (page, screen, ms = 5000) => { await page.waitForFunction(() => !window.__mhExpeditionProbe.now().stage, null, { timeout: 25000 }).catch(() => {}); await page.waitForTimeout(ms); const s = await now(page); return { ok: !s.stage && !s.infinite && s.screen === screen && !(await page.$('[data-quick-anywhere],[data-quick-run-band],[data-card-quick-run]')), s }; };
  const start = async (page) => { const ok = await page.evaluate(() => window.__mhExpeditionProbe.run()); if (!ok) throw new Error('∞を始められない'); };
  const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${name}.jpg`), type: 'jpeg', quality: 85 }); } };
  try {
    await Promise.all([(async () => {
      const { page, fatal } = await boot(browser, true); await page.waitForTimeout(2500);
      const first = await now(page); check('自動で始めるが入でも、裏の周回は始まらない(選んだ値は残る)', !first.stage && first.auto === true, JSON.stringify(first));
      for (const [i, to] of ['BATTLE_SYSTEM_SELECT', 'HOME'].entries()) {
        await start(page); await page.waitForTimeout(i ? 300 : 120); const at = await now(page); await page.evaluate((t) => window.__mhExpeditionProbe.go(t), to); const g = await gone(page, to, 3000);
        check(`周の始まりに離れても、戦いへ引き戻されない(${to})`, at.stage !== null && g.ok, `離れた時 ${at.stage} → ${JSON.stringify(g.s)}`);
      }
      await page.evaluate(() => window.__mhExpeditionProbe.go('HOME')); await start(page); const mid = await leaveWhen(page, "s.wave===4&&s.stage==='BATTLE'", 'RHYTHM_MODE_SELECT'), told = await page.waitForSelector('[data-quick-leave-notice]', { timeout: 20000 }).then((e) => e.innerText()).catch(() => ''), g = await gone(page, 'RHYTHM_MODE_SELECT', 1500);
      check('離れた先の画面で、終わった事ともらった分が分かる', /クイックを終えました/.test(told) && /途中まで・ダイヤ\+\d/.test(told), told.replace(/\s+/g, ' '));
      check('周の途中で離れると止まり、倒したWAVEのごほうびが入る(クリアは増えない)', !!mid && g.ok && g.s.saved > first.saved && g.s.xp > first.xp && g.s.clears === first.clears && g.s.saved === g.s.gold, JSON.stringify([mid, g.s]));
      await shot(page, 'クイックを離れた後-モンヒロビート'); await page.evaluate(() => window.__mhExpeditionProbe.go('HOME')); await page.waitForTimeout(700); await shot(page, 'クイックを離れた後-ホーム');
      check('エラーが出ない(1)', fatal.length === 0, fatal.join(' / ')); await page.close();
    })(), (async () => {
      const { page, fatal } = await boot(browser, false); await page.waitForTimeout(2500); const base = await now(page); await start(page);
      const last = await leaveWhen(page, "s.wave===10&&((s.stage==='BATTLE'&&s.hp!==null&&s.hp<=0)||s.stage==='WAVE_RESULT')", 'HOME'), g = await gone(page, 'HOME', 2500);
      check('最後のWAVEを倒した直後に離れても、その周はクリアとして入る', !!last && g.ok && g.s.clears === base.clears + 1, JSON.stringify([last, g.s])); const lap = g.s.saved - base.saved; await shot(page, 'クイックを離れた時-札');
      check('エラーが出ない(2)', fatal.length === 0, fatal.join(' / ')); await page.close(); return lap;
    })(), (async () => {
      const { page, fatal } = await boot(browser, false); await page.waitForTimeout(2500); const base = await now(page); await start(page);
      const champ = await leaveWhen(page, "s.loops===2&&s.wave===3&&s.stage==='BATTLE'", 'HOME'), g = await gone(page, 'HOME', 2500);
      check('見ている間は次の周へ進み、2周めの途中で離れると、終わった1周ぶんはクリアとして残る', !!champ && g.ok && g.s.clears === base.clears + 1 && g.s.saved > base.saved, JSON.stringify([champ, g.s]));
      await start(page); const back = await now(page); check('離れた後も、もう一度∞を始められる', !!back.stage && back.infinite, JSON.stringify(back)); check('エラーが出ない(3)', fatal.length === 0, fatal.join(' / ')); await page.close();
    })(), (async () => {
      // 倒したWAVEのぶんまで入る(社長 r1223-536): WAVE5 を倒した後と、WAVE6 の始めは、同じごほうび
      const { page, fatal } = await boot(browser, false); await page.waitForTimeout(2500); const got = [];
      for (const cond of ["s.wave===5&&s.stage==='BATTLE'&&s.hp!==null&&s.hp<=0", "s.wave===5&&(s.stage==='WAVE_RESULT'||s.stage==='QUICK_GROWTH')", "s.wave===6&&s.stage==='BATTLE'&&s.hp>0"]) {
        // 結果〜成長の画面はとても短く、見張りが1周めで捕まえ損ねる事がある。2周めで捕まえると、終わった周のごほうびまで足されて違って見えた(2026-12-26)。
        // 2周めに入ったら離れてやり直し、1周めで捕まえた回だけを比べる(8回とも捕まえられなければ赤)
        let row = ['1周めで捕まえられない', 0, 0, false];
        for (let k = 0; k < 8; k++) { const b = await now(page); await start(page); const at = await leaveWhen(page, `(${cond})||s.loops>=2`, 'HOME'), g = await gone(page, 'HOME', 1200); if (!at || at.loops >= 2) continue; row = [`${at.stage} ${at.wave}`, g.s.saved - b.saved, g.s.xp - b.xp, g.ok && g.s.clears === b.clears]; break; }
        got.push(row);
      }
      check('WAVE5 を倒した演出の間・結果の画面・WAVE6 の始めの、どこで離れても同じごほうび', got.every((x) => x[0] && x[3] && x[1] > 0 && x[1] === got[2][1] && x[2] === got[2][2]), JSON.stringify(got)); check('エラーが出ない(4)', fatal.length === 0, fatal.join(' / ')); await page.close();
    })()]);
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });

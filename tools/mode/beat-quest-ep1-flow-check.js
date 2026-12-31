#!/usr/bin/env node
// ビートクエスト 第1話の3戦(--ep で第2話から先も)の教え方(r1226-344・346)を、本物の画面で通す。お話を飛ばし、演奏は「押したら、決めた成績で終わる」に替える(計算・場面・案内・保存は本物)。
//   node tools/mode/beat-quest-ep1-flow-check.js … 相棒3体を並べて通す(約90秒)
//   node tools/mode/beat-quest-ep1-flow-check.js [--pick Mocchi|Tiger|Suezo] [--size 390x844] [--rate 0.6] [--resume] [--turn] [--out <フォルダ>] [--port 8991]
//     --ep 2 --state <json> … 第2話から先を通す(前の話の後の保存から始める)/ --save <json> … 話を終えて地図へ戻った所の保存を残す(次の話の --state に渡す)
//     --low … 2戦目で1度ガッツを3にして、「ガッツが足りない → ためる → 戻った」を通す
//     --fast … ボスまでの敵のライフを1にして、ボスを早く見る(第7話から先)
//     --brace … ボスの戦いの味方の番を3ラウンド目(敵は動き終えた所)にして、次の大技の案内を通す
//     --seed 7 … 戦いの運(クリティカル・戦利品)の種を決めて、毎回同じ戦いにする
//     --sturdy … 味方の番のたびに、隊のライフを満タンに戻す(勝ち負けの運で案内の通しが止まらないように。強さは beat-quest-balance-check.js などが見る)
//     --both … 2戦目で1度、全員の EX を満タンにして、合体技の案内を通す
//     --fx none|short … 技の演出を「なし」「短く」にして通す(「なし」は成績の字が出ないので、judge は出ない)
//     --slow 6 … 端末の速さを6分の1にして通す(遅い端末でも、止めて教える説明が抜けないか)
//     --late 800 … 案内で場面を止める合図を、このミリ秒だけ遅らせて通す(混んだ台・遅い端末でも、決まった場面のコマで止まり、体や字が切れないか)
//     --turn … 戦いの画面の「横画面」ボタンで、画面だけを回してから進む
//     --slot2 … 物語の槍を受け取り済みで、武器が手元にないデータ2。--strong を足すと共有の強い槍を持って開始
//     --resume … 1戦目と2戦目の後に開き直して、「続きから」で進む / --out … 案内の段ごとに止め絵を残す
// 見張る事: 案内の段がどの相棒でも同じ順に出る / 指す物が見えている / 読み終えるまで場面が進まない / 第1話を最後まで通せる / 画面のエラーが無い
// 保存は試しの端末の中だけ。本番の Supabase には触らない。
'use strict';
require('../boot/first-tap'); // 単独で試す時も、起動の扉の最初のタップを行う
const http = require('http'), path = require('path'), fs = require('fs'), seeds = require('../boot/quiet-boot-seed');
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), ROOT = path.resolve(__dirname, '..', '..');
const PICK = opt('--pick', 'Mocchi'), [W, H] = opt('--size', '390x844').split('x').map(Number), RATE = Number(opt('--rate', 0.6)), RESUME = args.includes('--resume'), OUT = opt('--out', ''), EP = Number(opt('--ep', 1)), STATE = opt('--state', ''), SAVE = opt('--save', ''), PORT = Number(opt('--port', 0)), SLOW = Number(opt('--slow', 1)), LATE = Number(opt('--late', 0)), SEED = Number(opt('--seed', 0));
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
// 出る順(演奏の頭の説明は、演奏を通らないのでここには出ない)
// 受け取り済みの状態で2つ目を始める。元の3通りに加えて、武器なしと強い武器ありを通す。
const strong = args.includes('--strong'), second = args.includes('--slot2') || strong;
const WANT = { 1: ['b1-pick', 'b1-dmg', 'b1-go', 'judge', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'crit', 'crit-how', 'super', 'super-how', ...(second ? [] : ['b3-wear']), 'b3-arm', 'b3-go', 'b3-gauge', 'b3-ex', 'b3-fire', 'b3-last'],
  2: ['map-rec', 'next2-go', 'ep2-guts', ...(args.includes('--low') ? ['guts-low', 'guts-back'] : []), 'ep2-gift'],
  3: ['ep3-techs', 'next3-go', 'ep2-order', ...(args.includes('--both') ? ['combo', 'combo-fire'] : [])],
  4: W > H ? [] : ['hate'] /* 横は、敵が1体だけを狙う番に出る */, 6: ['cover', 'weaken'] /* 再戦は、読むだけの案内から「やってみる」に替わった(2026-12-30)。beat-quest-trip-guide-check.js が、最後まで通す所と開始を断る所を見る */, 7: args.includes('--brace') ? ['brace', 'brace-tech', 'brace-guard'] : [] }[EP] || [], FX = opt('--fx', ''); if (FX === 'none' && EP === 1) WANT.splice(WANT.indexOf('judge'), 1);
// --pick を付けない時は、相棒3体を並べて通す(成績は低め・途中で開き直す人も入れる)。検査で回すのはこの形
if (!args.includes('--pick') && !second) {
  const { spawn } = require('child_process');
  const picks = require('../ci/parts').pick(['Mocchi', 'Tiger', 'Suezo']);
  const cases = { Mocchi: ['390x844', '0.6'], Tiger: ['844x390', '0'], Suezo: ['320x568', '0.3', '--resume', '--late', '800'] };
  Promise.all(picks.map((p) => new Promise((done) => {
    const [z, r, ...more] = cases[p];
    const c = spawn(process.execPath, [__filename, '--pick', p, '--size', z, '--rate', r, ...more]);
    let t = '';
    c.stdout.on('data', (d) => { t += d; }); c.stderr.on('data', (d) => { t += d; });
    c.on('close', (n, sig) => {
      if (n !== 0 && !/^NG/m.test(t)) console.log(`NG: ${p} の通しが途中で終わった(${sig || n}) — ${t.slice(-600)}`);
      console.log(t.split('\n').filter((x) => /^(OK|NG|SKIP)/.test(x)).join('\n'));
      done(n !== 0);
    });
  }))).then((l) => { const n = l.filter(Boolean).length; console.log(n ? `\n${n}体 NG` : '\nすべてOK'); process.exit(n ? 1 : 0); });
} else (async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (_e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  // 公開の印は、この手元のブラウザに配る JS の中だけ真にする(ファイルは書き換えない)。出した時と同じ画面で見る。配る側で書き換える(ブラウザの側で取り寄せ直すと、25MB の本体を何枚も同時に開いた時に、取り寄せが失敗して止まった)
  let lateOn = false; const kept = new Map(), flagged = (f) => { if (!kept.has(f)) { const t = fs.readFileSync(f, 'utf8'), a = 'const BEAT_QUEST_RELEASE = false;', o = t.includes(a) ? t.replace(a, 'const BEAT_QUEST_RELEASE = true;') : t, z = LATE ? o.replace(/hold\.due\(\)\s*\?\s*setTimeout\(freeze,/, (m) => { lateOn = true; return `${m} ${LATE} +`; }) : o; kept.set(f, Buffer.from(z)); } return kept.get(f); };
  const server = http.createServer((q, res) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); if (/[\\/]monster-hero[\\/].*\.js$/.test(f)) { res.end(flagged(f)); return; } fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(PORT, r)); const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}); if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try {
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(opt('--scale', 1)), hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200))); if (SLOW > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: SLOW });
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestSkipOpening = true; if (sessionStorage.getItem('mh_check_seeded')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    // 静かに開くための種は、案内を全部「見た」にする。ここでは案内を見るので、初めの1回だけ空に戻す
    await page.addInitScript(() => { if (!sessionStorage.getItem('mh_check_seeded')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: [] })); sessionStorage.setItem('mh_check_seeded', '1'); });
    const questKeys = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest.jsx'), 'utf8');
    const prefix = questKeys.match(/const BEAT_QUEST_PARTY_KEY = '(mh_beat_quest_(?:open_)?)party_v2'/)[1];
    if (second) await page.addInitScript(({ hasStrong, partner, p }) => {
      if (localStorage.getItem(p + 'slot_v1')) return;
      localStorage.setItem(p + 'slot_v1', '2');
      localStorage.setItem(p + 'weapons_v3', JSON.stringify({ v: 3, gifts: ['1:spear'], items: hasStrong ? [{ uid: 'strong', form: 'spear', tier: 1, plus: 10, rarity: 'L', dup: 0 }] : [] }));
      if (hasStrong) localStorage.setItem(p + 'slot2_wield_v3', JSON.stringify({ [partner]: ['strong', null, null, null] }));
    }, { hasStrong: strong, partner: PICK, p: prefix });
    if (STATE) await page.addInitScript((o) => { if (sessionStorage.getItem('mh_check_state')) return; sessionStorage.setItem('mh_check_state', '1'); Object.entries(o).forEach(([k, v]) => localStorage.setItem(k, v)); }, JSON.parse(fs.readFileSync(STATE, 'utf8')));
    if (FX) await page.addInitScript((fx) => localStorage.setItem('mh_beat_quest_play_v1', JSON.stringify({ v: 1, fx })), FX);
    const open = async () => { const o0 = Date.now(), say = (t) => { if (args.includes('--trace')) console.log(`  開く ${Date.now() - o0}ms ${t}`); };
      await page.goto(url, { waitUntil: 'domcontentloaded' }); say('読み込み');
      for (let i = 0; i < 160 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 400 }).catch(() => {}); await page.waitForTimeout(150); } say('入口');
      for (let i = 0; i < 10; i++) { const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!hit) break; await page.waitForTimeout(200); }
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click()); say('ビートクエスト');
    };
    // いまの画面の様子。act … 次に押す物(人と同じ順: 案内 → 演奏 → お話や窓)
    const look = () => page.evaluate((EP) => {
      const c = document.querySelector('[data-beat-quest-coach]'), s = BEAT_QUEST_STORE.get(), b = s.battle, vis = (q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent && !x.disabled); return !!e; }, id = c ? c.getAttribute('data-beat-quest-coach') : '', st = BEAT_QUEST_TUTORIAL_STEPS.find((x) => x.id === id);
      const ring = c && c.querySelector('.mhbq-coach-ring'), box = c && c.querySelector('.mhbq-coach-bubble'), rr = ring && ring.getBoundingClientRect(), br = box && box.getBoundingClientRect(), out = br && (br.left < -1 || br.top < -1 || br.right > innerWidth + 1 || br.bottom > innerHeight + 1), hide = !!ring && getComputedStyle(ring).visibility === 'hidden';
      const at = st && document.querySelector(st.sel), ar = at && at.getBoundingClientRect();
      // 指す物が、本当に見えているか(消えかけた場面の字を指していないか)
      let dim = 1; for (let e = at; e && e !== document.body; e = e.parentElement) dim *= Number(getComputedStyle(e).opacity);
      const over = !!(ar && br && !(st.tap) && Math.min(ar.right, br.right) - Math.max(ar.left, br.left) > 6 && Math.min(ar.bottom, br.bottom) - Math.max(ar.top, br.top) > 6);
      // 置き場所の決め: 止めた場面では、数字と会心の字が味方・敵の体に重ならず、体が画面で切れない。押してもらう紙は技の名前に、矢印は EX の成績にかからない
      const R = (q) => [...document.querySelectorAll(q)].map((e) => [e, e.getBoundingClientRect()]).filter(([, x]) => x.width > 2), hit = (x, y, m = 3) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > m && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > m, clash = [];
      if (st && st.hold && !document.querySelector('[data-bq-plain]')) { const body = R('[data-bq-body]'), num = R('.mhqs .hit-readout :is(.num,.critlbl)'); if (!body.length) clash.push('体の目印が無い'); if (body.some(([, x]) => num.some(([, y]) => hit(x, y, 8)))) clash.push('字が体に重なる'); if (br && num.some(([, x]) => hit(x, br, 6))) clash.push('紙が数字に重なる'); if (num.some(([, x]) => x.left < 0 || x.right > innerWidth || x.bottom > innerHeight)) clash.push('字が切れる'); if (body.some(([, x]) => x.right > innerWidth + 12 || x.bottom > innerHeight + 4)) clash.push('体が切れる'); }
      else if (st && st.tap && br) { if (R('.bqv-panel .bqv-tech:not(.rest) b>em').some(([e, x]) => (!at || !at.contains(e)) && hit(x, br))) clash.push('紙が技の名前に重なる'); const ar9 = c.querySelector('.mhbq-coach-arrow'), z = ar9 && ar9.getBoundingClientRect(); if (z && R('.bqx-p .fxs small').some(([, x]) => hit(x, { left: z.left + 8, right: z.right - 8, top: z.top, bottom: z.bottom }))) clash.push('矢印が成績に重なる'); }
      // 「ガッツが戻りました」は、「ガッツをためる」をした子のガッツを指す
      if (id === 'guts-back' && b && at) { const L = b.log.filter((l) => l.k === 'rest'), m = at.closest('[data-beat-quest-mem]'), all = [...document.querySelectorAll('[data-beat-quest-mem]')]; if (!L.length || all.indexOf(m) !== L[L.length - 1].i) clash.push('ためた子ではない子のガッツを指す'); }
      // 「案内をやめる」の札は、紙にも、窓の題にも重ねない(どの場面でも)
      { const quit = R('[data-beat-quest-guide-quit]')[0], ask = document.querySelector('[data-beat-quest-guide="ask"]'); if (quit && !ask) { if (br && hit(quit[1], br, 1)) clash.push('紙が「案内をやめる」に重なる'); const h3 = at && at.closest('[role="dialog"]') && at.closest('[role="dialog"]').querySelector('.mh-msheet-hd h3'); if (h3) { const g = document.createRange(); g.selectNodeContents(h3); if (hit(quit[1], g.getBoundingClientRect(), 1)) clash.push('「案内をやめる」が窓の題に重なる'); } } }
      return { id, one: !!(st && st.one), read: !!(st && st.read), text: box ? box.innerText.replace(/\s+/g, ' ') : '', rr: rr && [rr.left + rr.width / 2, rr.top + rr.height / 2], bad: [out && '吹き出しがはみ出す', hide && '見えない', id && b && !(st && st.hold) && beatQuestCoachCue() && '「○○のターン」の札が残る', dim < 0.9 && `指す物が薄い ${dim.toFixed(2)}`, over && '吹き出しが指す物に重なる', ...clash].filter(Boolean).join('・'),
        scene: document.querySelector('[data-beat-quest-scene],[data-beat-quest-ex-show],[data-bq-plain]') || beatQuestCoachCue() ? 1 : 0, cue: !!beatQuestCoachCue(), round: b ? b.round : 0, brace: !!b && !b.over && beatQuestBraceNow(b), frozen: BEAT_QUEST_GUIDE_HOLD.id, step: b && b.run ? b.run.step : -1, over: b ? b.over || '' : 'none', ended: !!(b && b.run && b.run.ended), log: b ? b.log.length : 0, x: b ? b.members[0].x : 0, cleared: s.story.cleared.includes(EP), map: vis('[data-beat-quest-map-go]'),
        event: !!document.querySelector('[data-event-story]'), starter: vis('[data-beat-quest-starter-go]') || !!document.querySelector('[data-beat-quest-starter]'), resume: vis('[data-beat-quest-resume-yes]'), go: vis('[data-beat-quest-go]'), fire: vis('[data-beat-quest-ex-fire]'), guard: vis('[data-beat-quest-guard]'), next: vis('[data-beat-quest-next],[data-beat-quest-result-next]'), giftGo: vis('[data-beat-quest-gift-go]'), wear: vis('[data-beat-quest-gift-wear]'), drop: vis('[data-beat-quest-loot-ready] button') };
    }, EP);
    // 案内の見回り(0.2秒ごと)が、同じ画面の中で何度か回るまで待つ。「○○のターン」の札や技の場面が出ている間は、案内も待っているので数えない(札が待ちの途中で出て消えると、案内より先に次を押していた)。案内が出たらすぐ進む
    const settle = () => page.evaluate(() => new Promise((done) => { let n = 0, all = 0; const id = setInterval(() => { n = beatQuestCoachCue() || document.querySelector('[data-beat-quest-scene],[data-beat-quest-ex-show],[data-bq-plain]') ? 0 : n + 1; if (n >= 4 || ++all >= 50 || document.querySelector('[data-beat-quest-coach]')) { clearInterval(id); done(); } }, 200); }));
    const press = (sel) => page.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent && !x.disabled); if (e) e.click(); return !!e; }, sel);
    // 演奏の代わり: 押したら、決めた成績で1番を終える。成績と MARVELOUS の数は、本物の採点(beatQuestPerfOf)へ渡す
    const perform = (sel) => page.evaluate(async ([q, r]) => { const e = [...document.querySelectorAll(q)].find((x) => x.offsetParent && !x.disabled); if (!e) return ''; const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b), id = document.querySelector('[data-beat-quest-techs] .bqv-tech[aria-pressed="true"]')?.getAttribute('data-beat-quest-tech') || '', m = now.who === 'ally' ? b.members[now.i] : null;
      const on = m ? [...document.querySelectorAll('[data-beat-quest-techs] .bqv-tech:not(.rest)')].findIndex((x) => x.getAttribute('aria-pressed') === 'true') : -1, techId = m ? (m.techs.includes(id) ? id : m.techs[on]) : null, N = 40, marv = Math.round(N * Math.max(0, r - 0.1)), great = Math.round(N * 0.15), miss = Math.max(0, N - marv - great);
      [...document.querySelectorAll('[data-beat-quest-coach]')].forEach((c) => { const k = c.getAttribute('data-beat-quest-coach'), s = BEAT_QUEST_TUTORIAL_STEPS.find((x) => x.id === k); if (s && s.tap) { void beatQuestTutorialMark(s.id); if (s.also) void beatQuestTutorialMark(s.also); } }); window.dispatchEvent(new Event('mh-beat-quest-guide'));
      const scene = () => !!document.querySelector('[data-beat-quest-scene],[data-beat-quest-ex-show],[data-bq-plain]'); await beatQuestTurnDone({ judgments: { MARVELOUS: marv, GREAT: great, MISS: miss }, fullCombo: false, cleared: true, precise: 0 }, { turn: true, techId }); for (let i = 0; i < 100 && !scene(); i++) await new Promise((r) => setTimeout(r, 50)); /* 技の場面が出るまで待つ(台が混むと遅れる。待たずに次を押すと、人には起きない順になる) */ return techId || 'foe'; }, [sel, RATE]);
    const got = [], bad = [], ones = {}, two = [], times = {}, t0 = Date.now(); let lastId = '', opened = 0, shots = 0, stuck = 0, held = '', turned = false, lowed = false, idle = false;
    await open();
    for (let i = 0; i < 900 && Date.now() - t0 < 260000 * Math.max(1, SLOW / 2); i++) {
      const s = await look(); if (args.includes('--trace')) console.log(`${Math.round((Date.now() - t0) / 100) / 10}s ${JSON.stringify(s)}`);
      if (args.includes('--sturdy') && s.log && !s.scene && !s.over && (s.go || s.guard)) await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; if (b && !b.over && b.members.some((m) => m.hp < m.hpMax * 0.7)) return BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, members: x.battle.members.map((m) => ({ ...m, hp: m.hpMax })) } })); });
      if (SEED && s.step === 0 && !s.log && !s.over) await page.evaluate((n) => { const b = BEAT_QUEST_STORE.get().battle; if (b && b.run && b.run.step === 0 && !b.log.length && b.run.seed !== n) return BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, run: { ...x.battle.run, seed: n } } })); }, SEED); // 1手目の前に、運の種だけを入れ替える
      if (args.includes('--turn') && !turned && s.go) { turned = true; await press('[data-rhythm-orientation-toggle]'); await page.waitForTimeout(700); continue; }
      if (s.cleared && !s.scene && (SAVE ? s.map : EP === 1 || !s.id)) break;
      if (args.includes('--low') && !lowed && s.step === 1 && !s.scene && !s.over && (s.go || s.guard)) { await page.evaluate(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, members: x.battle.members.map((m) => ({ ...m, guts: 3, x: 0 })) } }))); await page.waitForTimeout(400); lowed = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.run.step === 1 && b.members.every((m) => m.guts <= 12); }); /* 戦いの切り替えと重なって消えた時は、もう一度 */ continue; }
      if (args.includes('--both') && !lowed && s.step === 1 && !s.scene && !s.over && (s.go || s.guard)) { await page.evaluate(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, members: x.battle.members.map((m) => ({ ...m, x: 100 })) } }))); await page.waitForTimeout(400); lowed = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.run.step === 1 && b.members.every((m) => m.x >= 100); }); /* 戦いの切り替えと重なって消えた時は、もう一度 */ continue; }
      if (s.id) {
        if (s.id !== lastId) { lastId = s.id; await page.waitForTimeout(450); continue; } // 出てすぐは押さない(人が読む間)
        if (!got.includes(s.id)) { got.push(s.id); console.log(`  ${s.step + 1}戦目 ${s.id}: ${s.text.replace(/ ?案内をやめる/, '')}`); if (s.one) { const k = `${s.step}|${s.log}`; if (ones[k]) two.push(`${ones[k]}と${s.id}`); ones[k] = s.id; } if (s.bad) bad.push(`${s.id}(${s.bad})`); if (OUT) await page.screenshot({ path: path.join(OUT, `${String(++shots).padStart(2, '0')}-${s.id}.png`) });
          if (s.frozen) { await page.waitForTimeout(1200); const n = await look(); if (n.id !== s.id || n.log !== s.log) held = `${s.id} の間に進んだ`; } }
        if (s.read) await press('[data-beat-quest-coach-next]'); else if (/^b\d-(go|last)$/.test(s.id)) await perform('[data-beat-quest-go],[data-beat-quest-guard]'); else if (s.rr) await page.mouse.click(s.rr[0], s.rr[1]);
        await page.waitForTimeout(250); continue;
      }
      lastId = '';
      if (s.resume) { await press('[data-beat-quest-resume-yes]'); await page.waitForTimeout(500); continue; }
      if (s.scene) { if (EP > 1) await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-beat-quest-coach]') && /^次へ/.test((x.innerText || '').trim()))?.click()); await page.waitForTimeout(200); continue; } // 初めての合体技の「編み出した!」は、次へで進む
      if (s.event) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !x.closest('[data-bq-story-turn]')); (b.find((x) => /^スキップ/.test(x.textContent.trim())) || b[b.length - 1])?.click(); }); await page.waitForTimeout(150); continue; }
      if (s.starter) { await press(`[data-beat-quest-starter-card="${PICK}"]`); await page.waitForTimeout(200); await press('[data-beat-quest-starter-go]'); await page.waitForTimeout(300); continue; }
      if ((s.giftGo || s.wear) && OUT && !got.includes('gift')) { got.push('gift'); await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${String(++shots).padStart(2, '0')}-gift.png`) }); }
      if (s.giftGo) { await press('[data-beat-quest-gift-go]'); await page.waitForTimeout(300); continue; }
      if (s.over === 'win' && !s.ended) { if (s.drop) { await press('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled'); await page.waitForTimeout(400); continue; } if (RESUME && opened < s.step + 1) { const saved = await page.evaluate(() => !!JSON.parse(localStorage.getItem('mh_beat_quest_open_resume_v1') || 'null')); if (saved) { opened = s.step + 1; await open(); continue; } } await press('[data-beat-quest-next],[data-beat-quest-result-next]'); await page.waitForTimeout(400); continue; }
      if (!s.over && (s.go || s.guard || s.fire /* EX の板を開いている間は「攻撃する」が隠れる。待たずに「2体で撃つ」を押すと、案内より先に押してしまう */)) { await settle(); { const n = await look(); if (n.id || n.scene) continue; } }
      if (!s.over && await press('[data-beat-quest-rest]')) { await page.waitForTimeout(400); continue; }
      if (EP > 1 && !s.over && await press('[data-beat-quest-ex-fire]')) { await page.waitForTimeout(400); continue; }
      if (!s.over && (s.go || s.guard)) { if (args.includes('--fast') && s.step < 2) await page.evaluate(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 1 } } }))); await perform('[data-beat-quest-go],[data-beat-quest-guard]'); times[s.step] = (times[s.step] || 0) + 1; await page.waitForTimeout(250); continue; }
      if ((EP > 1 || SAVE) && !idle) { idle = true; await settle(); continue; } idle = false; // 案内は少し遅れて出るので、1度待ってから
      if (EP > 1 || SAVE) { // 話の外の画面(結果・戦利品・装備・地図・入口)。人と同じに、出ている先へ進むボタンを1つ押す
        const hit = await page.evaluate(() => { const v = (q) => [...document.querySelectorAll(q)].find((x) => x.offsetParent && !x.disabled), by = (re, root = document) => [...root.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && re.test((x.innerText || '').trim()));
          const res = document.querySelector('[data-beat-quest-run-result]'), nx = [...document.querySelectorAll('[data-beat-quest-story-ep][data-open]:not([data-done])')].find((x) => x.offsetParent);
          const b = v('[data-beat-quest-story-equip-apply]') || v('[data-beat-quest-look-skip]') || v('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled') || (res && by(/^(地図へ|次へ|閉じる|クエストへ)/, res)) || v('[data-beat-quest-next],[data-beat-quest-result-next],[data-beat-quest-close]')
            || (document.querySelector('[role="dialog"]') && by(/^(閉じる|OK|これで決める)/, document.querySelector('[role="dialog"]'))) /* 地図の上に開いた窓(技セット)は、先に閉じる */ || (nx && nx.getAttribute('aria-pressed') !== 'true' ? nx : null) || v('[data-beat-quest-map-go]') || v('[data-beat-quest-story-open],[data-rhythm-hub-quest],[data-rhythm-hub-story]') || by(/^(付ける|装備する|閉じる|OK|次へ|(?:分|わ)かった)/, document.querySelector('[role="dialog"]') || document.createElement('i'));
          if (b) b.click(); return b ? (b.innerText || b.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 24) : ''; });
        if (hit) { if (args.includes('--say')) console.log(`    押した: ${hit}`); await page.waitForTimeout(500); if (++stuck > 60) break; continue; } }
      if (++stuck > 300) break; await page.waitForTimeout(150);
    }
    // ライガーは、よく叩くと EX その物でボスを倒す(表 SHIKUMI-HYOU.md)。その時は、トドメの案内は出ないのが正しい
    if (EP === 1 && PICK === 'Tiger' && await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.over === 'win' && b.log.length > 0 && b.log[b.log.length - 1].k === 'ex'; })) WANT.splice(WANT.indexOf('b3-last'), 1);
    const end = await look(), skipped = WANT.filter((x) => !got.includes(x)), order = got.filter((x) => WANT.includes(x));
    check(`${PICK} ${W}x${H} 成績${Math.round(RATE * 100)}%${RESUME ? '・続きから' : ''}: 第${EP}話を終えた`, end.cleared, `${Math.round((Date.now() - t0) / 1000)}秒・${JSON.stringify({ step: end.step, over: end.over, id: end.id })}`);
    if (second) check('データ2の武器は元の持ち物と今回の戦利品だけで、物語の槍を受け取り直していない', await page.evaluate(({ hasStrong, partner }) => {
      const s = BEAT_QUEST_STORE.get();
      const drops = (s.battle.run.farmGot || []).filter((w) => w.form && !w.later && !w.melt).map((w) => w.uid);
      const expected = [...(hasStrong ? ['strong'] : []), ...drops].sort();
      const actual = s.arms.items.map((w) => w.uid).sort();
      return BEAT_QUEST_SLOT === 2 && s.arms.gifts.filter((k) => k === '1:spear').length === 1 &&
        !actual.includes('gift-1-spear') && JSON.stringify(expected) === JSON.stringify(actual) &&
        (!hasStrong || s.armWield[partner]?.includes('strong'));
    }, { hasStrong: strong, partner: PICK }));
    if (SAVE && end.cleared) fs.writeFileSync(SAVE, JSON.stringify(await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => /^mh_/.test(k)).map((k) => [k, localStorage.getItem(k)])))));
    check('案内が、決めた順に全部出る', EP > 1 ? !skipped.length : JSON.stringify(order) === JSON.stringify(WANT), skipped.length ? `出ない: ${skipped.join()}` : order.join(' → '));
    if (EP === 1) check('余計な案内が、3戦の間に出ない', got.every((x) => WANT.includes(x) || ['guts-low', 'kill-able', 'drops', 'gift'].includes(x)), got.filter((x) => !WANT.includes(x)).join());
    check('指す物が見えていて、吹き出しがはみ出さない・重ならない', !bad.length, bad.join(' / ')); check('1つの番に、説明が2つ続けて出ない', !two.length, two.join(' / ')); check('読み終えるまで、場面が進まない', !held, held); if (LATE) check(`止める合図を ${LATE}ms 遅らせた`, lateOn, lateOn ? '' : 'setTimeout(freeze, …) が見つからない'); check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
    if (!end.cleared && OUT) await page.screenshot({ path: path.join(OUT, 'end.png') });
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 途中で止まりました', e); process.exit(1); });

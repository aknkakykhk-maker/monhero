#!/usr/bin/env node
// ビートクエストの第1章クリア後の機能を、通しの点検(beat-quest-playthrough.js)が書き出した保存から始めて1つずつ遊ぶ。体験版を出す前の最後の確かめに使う。
//   node tools/mode/beat-quest-after-clear.js --state <state-390x844.json> --size 390x844 --out <フォルダ> [--scene gear,armor,combo,train,replay,reopen] [--jobs 3]
//   gear … 武器を持たせる・見比べ・育てる・合体技の一覧 / armor … 防具とアクセを付ける / combo … EX と合体技を撃つ / train … 修行を1回 / replay … クリアした話の周回(ずっとオートで1周) /
//   reopen … 二重に押す・戦いの途中で閉じて開き直す・戻る
//   --trial … 体験版の形(閉じた物は閉じたまま)で開く。省くと全部入りの形
//   公開の印は、このブラウザに配る JS の中だけ真にする(ファイルは書き換えない)。外の網は全部切り、Service Worker も止める。保存は撮るブラウザの中だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number), tag = `${W}x${H}`;
const OUT = path.resolve(opt('--out', path.join(ROOT, 'tools', 'out', 'beat-quest-after-clear'))); fs.mkdirSync(OUT, { recursive: true });
if (!opt('--state', '')) { console.log('NG: --state <beat-quest-playthrough.js が書き出した state-*.json> が要る'); process.exit(1); }
const STATE = JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8'));
let playwright; try { playwright = require('playwright'); } catch (_) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const FLAGS = ['const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_TRIAL_NOTICE_RELEASE = false;'];
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' });
  if (path.extname(f) !== '.js') { fs.createReadStream(f).pipe(res); return; }
  let src = fs.readFileSync(f, 'utf8'); for (const k of FLAGS) src = src.split(k).join(k.replace('false', 'true')); res.end(src);
});
let bad = 0; const lines = [];
const open = async (browser, scene) => {
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' });
  const page = await ctx.newPage(); let n = 0;
  const say = (s) => { const l = `[${scene}] ${s}`; console.log(l); lines.push(l); };
  const must = (ok, what, d = '') => { if (!ok) bad += 1; say(`${ok ? 'OK' : '★NG'} ${what}${d ? ` — ${String(d).slice(0, 220)}` : ''}`); return ok; };
  page.on('pageerror', (e) => must(false, '画面のエラー', String(e)));
  await page.route((u) => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && /^https?:$/.test(u.protocol), (r) => (/supabase\.co$/.test(new URL(r.request().url()).hostname) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  if (!args.includes('--trial')) await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript((st) => { if (sessionStorage.getItem('mh_ac')) return; for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); localStorage.removeItem('mh_beat_quest_preview_proto'); window.__mhSupabaseStubbed = true; sessionStorage.setItem('mh_ac', '1'); }, STATE);
  await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
  const ev = (fn, a) => page.evaluate(fn, a);
  const h = { page, say, must, ev, wait: (ms) => page.waitForTimeout(ms), has: async (s) => (await page.locator(s).count()) > 0,
    shot: async (nm) => { n += 1; await page.screenshot({ path: path.join(OUT, `${scene}-${String(n).padStart(2, '0')}-${nm}-${tag}.png`) }).catch(() => {}); },
    text: async (s) => String(await ev((x) => (document.querySelector(x) || {}).innerText || '', s)).replace(/\s+/g, ' ').trim(),
    click: (s) => ev((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.getClientRects().length && !e.disabled); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); return true; }, s), // 本物の指と同じく、触れた知らせも送る(案内の吹き出しは触れると消える)
    press: (rx, root = '') => ev(([src, w]) => { const r = w ? document.querySelector(w) : document, re = new RegExp(src); const b = r && [...r.querySelectorAll('button')].find((x) => x.getClientRects().length && !x.disabled && re.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); b.click(); return true; }, [rx, root]),
    until: async (fn, a, ms = 15000) => page.waitForFunction(fn, a, { timeout: ms }).then(() => true).catch(() => false) };
  h.toQuest = async () => {
    for (let i = 0; i < 90; i++) {
      if (await h.has('main.mh-home-scene')) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await h.wait(400);
    }
    for (let i = 0; i < 16; i++) { if (!(await h.press('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない)$'))) break; await h.wait(350); }
    for (let i = 0; i < 30; i++) {
      if (await h.has('[data-beat-quest-story-open]') || (args.includes('--trial') && await h.has('[data-rhythm-hub-gear]'))) return true;
      if (await h.clear()) continue;
      if (await h.has('main.mh-home-scene') && !(await h.has('[data-rhythm-mode-hub]'))) await h.click('[data-home-fac="rhythm"]');
      else if (!(await h.click('[data-rhythm-hub-quest]'))) await h.click('[data-rhythm-mode-hub]');
      await h.wait(900);
    }
    return false;
  };
  // 案内・解放の知らせ・お話を片付ける
  h.clear = async () => {
    const what = await ev(() => { const see = (e) => e && e.getClientRects().length; const c = [...document.querySelectorAll('[data-beat-quest-coach-next],[data-beat-quest-train-intro-next],[data-bq-unlock-scene] button.go,[data-rhythm-hub-intro-ok],[data-beat-quest-play-gate-next]')].find((e) => see(e) && !e.disabled); if (c) { const t = (c.closest('[data-beat-quest-coach]') || c.parentElement).innerText; c.click(); return `案内: ${t}`; } const s = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.innerText || '').trim())); if (s) { s.click(); return 'お話'; } return ''; });
    if (what) { if (what !== 'お話') say(what.replace(/\s+/g, ' ')); await h.wait(450); } return !!what;
  };
  // 話か修行の戦いを終わりまで進める(番は成績85%)。--ex なら EX が撃てる時に撃つ
  h.fight = async ({ ex = false, max = 260 } = {}) => {
    let fired = 0;
    for (let k = 0; k < max; k++) {
      await h.wait(350);
      if (await h.has('[data-beat-quest-run-result]')) return { r: await ev(() => document.querySelector('[data-beat-quest-run-result]').getAttribute('data-beat-quest-run-result')), fired };
      if (await h.clear()) continue;
      if (await h.click('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip], [data-beat-quest-result-next], [data-beat-quest-next]')) continue;
      if (ex && await h.has('[data-beat-quest-ex-pick]')) { await h.click('[data-beat-quest-ex-pick]'); await h.wait(400); if (!fired) await h.shot('ex-panel'); await h.click('[data-beat-quest-ex-fire]'); fired += 1; await h.wait(1200); if (fired === 1) await h.shot('ex-scene'); await h.wait(3500); continue; }
      if (await h.has('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]')) await ev(async () => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return; const now = beatQuestTurnNow(b); let techId = null; if (now && now.who === 'ally') { const m = b.members[now.i], g = Number.isFinite(m.guts) ? m.guts : 100, t = (m.techs || []).map((id) => beatQuestTechById(m.sp, id, m)).filter((x) => x && beatQuestTechCost(x) <= g).sort((x, y) => y.power - x.power)[0]; techId = t ? t.id : null; } await beatQuestTurnDone({ judgments: { MARVELOUS: 28, GREAT: 6, MISS: 6 }, fullCombo: false, cleared: true, precise: 14 }, { turn: true, techId }); });
      else await h.click('[data-beat-quest-rest]');
    }
    return { r: '終わらない', fired };
  };
  h.toMap = async () => { (await h.click('[data-beat-quest-story-open]') || await h.click('[data-rhythm-hub-story]')); await h.until(() => !!document.querySelector('[data-beat-quest-map]')); await h.wait(700); for (let i = 0; i < 8 && await h.clear(); i++); return h.has('[data-beat-quest-map]'); };
  h.leaveResult = async () => { for (let i = 0; i < 6 && await h.has('[data-beat-quest-run-result]'); i++) { await h.clear(); if (!(await h.press('^(受け取らない|地図へ|修行の場へ|閉じる|戻る|クエストへ|分かった)'))) await h.click('[data-beat-quest-close]'); await h.wait(900); } return !(await h.has('[data-beat-quest-run-result]')); };
  h.close = () => ctx.close();
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  h.must(await h.toQuest(), 'クエストの画面を開ける'); await h.wait(500);
  return h;
};
const get = (h, k) => h.ev((x) => JSON.parse(localStorage.getItem(x) || 'null'), k);
// 話の戦いを始める。クリアした話は、周回の入口(クエストバトル)から。twice … 二重に押す
const startEp = async (h, no, twice = false) => {
  await h.toMap(); await h.click(`[data-beat-quest-story-ep="${no}"]`); await h.until(() => !!document.querySelector('[data-beat-quest-lap-go],[data-beat-quest-story-skip],[data-beat-quest-map-go]:not([disabled])')); await h.wait(400);
  await h.ev((two) => { const b = document.querySelector('[data-beat-quest-lap-go]') || document.querySelector('[data-beat-quest-story-skip]') || document.querySelector('[data-beat-quest-map-go]'); b.click(); if (two) b.click(); }, twice);
};
const SCENES = {
  gear: async (h) => {
    await h.shot('quest'); (await h.click('[data-beat-quest-gear-open]') || await h.click('[data-rhythm-hub-gear]')); await h.wait(1200); for (let i = 0; i < 6 && await h.clear(); i++); await h.shot('loadout');
    h.say(`枠: ${await h.ev(() => [...document.querySelectorAll('[data-beat-quest-gear-slots] [data-beat-quest-board-slot]')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' / '))}`);
    if (h.must(await h.click('[data-beat-quest-gear-slots] [data-beat-quest-board-slot="arm1"]') && (await h.wait(300), await h.click('[data-beat-quest-board-change]'), true), '武器の枠を押せる')) {
      await h.wait(600); await h.shot('arm-window'); h.say(`武器の候補: ${await h.ev(() => [...document.querySelectorAll('[data-beat-quest-arm-candidate]')].map((x) => x.innerText.replace(/\s+/g, ' ')).join(' / '))}`);
      const before = JSON.stringify(await get(h, 'mh_beat_quest_open_wield_v3'));
      await h.ev(() => { const c = [...document.querySelectorAll('[data-beat-quest-arm-candidate]')].find((x) => x.getAttribute('aria-pressed') !== 'true'); if (c) c.click(); }); await h.wait(500); await h.shot('arm-compare');
      await h.ev(() => { const b = document.querySelector('[data-beat-quest-arm-go]'); if (b) { b.click(); b.click(); } }); await h.wait(1200); await h.shot('arm-done');
      h.must(JSON.stringify(await get(h, 'mh_beat_quest_open_wield_v3')) !== before, '武器を持たせると保存が変わる(二重に押しても壊れない)');
    }
    if (await h.has('[data-beat-quest-board-back]')) await h.click('[data-beat-quest-board-back]'); await h.wait(500);
    await h.ev(() => { document.querySelector('[data-beat-quest-gear] .mhqg-hd button').click(); }); await h.wait(700); await h.click('[data-rhythm-hub-status]'); await h.wait(900); await h.shot('status'); // 合体技の入口はステータス
    if (h.must(await h.click('[data-beat-quest-combo-open]'), '合体技の一覧を開ける')) { await h.wait(900); await h.shot('combo-list'); h.say(`合体技の一覧: ${(await h.text('[data-beat-quest-combo-list]')).slice(0, 260)}`); await h.press('^(←|戻る|装備へ)', '.bqc'); await h.wait(700); if (!(await h.has(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])'))) { await h.click('.bqc .mh-screen-head button'); await h.wait(700); } h.must(await h.has(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])'), '合体技の一覧から戻れる'); }
    if (h.must(await h.click('[data-beat-quest-farm-open]'), '武器を育てる画面を開ける')) {
      await h.wait(900); await h.shot('grow'); const s0 = (await get(h, 'mh_beat_quest_open_farm_v1') || {}).shard;
      if (await h.click('[data-beat-quest-farm-plus]')) { await h.wait(1500); await h.shot('grow-plus'); h.say(`強化: かけら ${s0} → ${(await get(h, 'mh_beat_quest_open_farm_v1')).shard}・${(await h.text('[data-beat-quest-farm-result]')).slice(0, 80)}`); } else h.say(`強化は押せない: ${(await h.text('[data-beat-quest-farm-stage]')).slice(0, 160)}`);
      await h.click('[data-beat-quest-grow-tab=dup]'); await h.wait(200); if (await h.click('[data-beat-quest-farm-dup]')) { await h.wait(500); await h.shot('grow-dup'); }
    }
  },
  armor: async (h) => {
    (await h.click('[data-beat-quest-gear-open]') || await h.click('[data-rhythm-hub-gear]')); await h.wait(1200); for (let i = 0; i < 6 && await h.clear(); i++);
    const keys = await h.ev(() => [...document.querySelectorAll('[data-beat-quest-gear-slot], .mhqg-slots button[aria-label$="を選ぶ"]')].filter((b) => b.getClientRects().length && !b.closest('[data-beat-quest-arm-slot]')).map((b) => b.getAttribute('aria-label'))); h.say(`防具とアクセの枠: ${JSON.stringify(keys)}`);
    const saves = () => h.ev(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^mh_beat_quest_/.test(k) && !/tutorial/.test(k)).sort().map((k) => [k, localStorage.getItem(k)]))), store0 = await saves(); let put = 0;
    for (const k of keys) {
      if (!(await h.click(`button[aria-label="${k}"]`))) continue; await h.wait(700); if (!put) await h.shot('slot');
      const pick = await h.ev(() => { const b = [...document.querySelectorAll('[data-beat-quest-gear-item], .mhqg-pick button')].find((x) => x.getClientRects().length && !x.disabled && x.getAttribute('aria-pressed') !== 'true' && !/^(閉じる|選び直す|外す|育てる|鍛える)$/.test((x.innerText || '').trim())); if (!b) return ''; const t = (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' '); b.click(); return t; });
      await h.wait(600); if (pick && !put) await h.shot('compare'); if (pick && await h.press('^(付ける|装備する|これにする|決定|装備|付け替える)')) put += 1; await h.wait(800); await h.press('^閉じる$', '.mhqg-pick'); await h.wait(300); h.say(`${k}: ${pick || '付けられる物が無い'}`);
    }
    await h.shot('armor-after'); h.must(put > 0 && store0 !== await saves(), '防具かアクセを付けると保存が変わる', `${put}つ`);
  },
  combo: async (h) => {
    await startEp(h, 10);
    h.must(await h.until(() => !!BEAT_QUEST_STORE.get().battle), '第10話の戦いが始まる'); for (let i = 0; i < 12; i++) { await h.wait(400); await h.clear(); }
    await h.ev(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, foe: { ...b.foe, hp: 99999, maxHp: 99999 }, members: b.members.map((m) => ({ ...m, x: 100 })) } }; }));
    let ready = false; for (let i = 0; i < 12 && !ready; i++) { await h.wait(500); ready = await h.has('[data-beat-quest-ex-pick]'); if (!ready && await h.has('[data-beat-quest-guard]')) await h.ev(async () => { await beatQuestTurnDone({ judgments: { MARVELOUS: 40 }, fullCombo: true, cleared: true, precise: 40 }, { turn: true, techId: null }); }); else if (!ready) await h.click('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip], [data-beat-quest-result-next]'); }
    if (!h.must(ready, 'EX が満ちたら「撃つ」を押せる')) { await h.shot('ex-not-ready'); return; }
    await h.shot('ex-ready'); const n = await h.page.locator('[data-beat-quest-ex-pick]').count();
    for (let i = 0; i < n; i++) { await h.ev((k) => document.querySelectorAll('[data-beat-quest-ex-pick]')[k]?.click(), i); await h.wait(300); }
    await h.shot('ex-panel-all'); h.say(`撃つ板: ${(await h.text('[data-beat-quest-ex-panel]')).slice(0, 200)}`);
    await h.ev(() => { const b = document.querySelector('[data-beat-quest-ex-fire]'); if (b) { b.click(); b.click(); } });
    for (let i = 0; i < 9; i++) { await h.wait(700); await h.shot(`ex-t${i}`); }
    const l = await h.ev(() => (BEAT_QUEST_STORE.get().battle?.log || []).filter((x) => x.k === 'ex').map((x) => ({ combo: x.combo || '', n: x.list.length, v: x.v }))); h.must(l.length === 1, '二重に押しても1回だけ撃つ', JSON.stringify(l));
    h.must(await h.until(() => !!document.querySelector('[data-beat-quest-attack],[data-beat-quest-guard]'), null, 12000), '撃った後、そのまま戦いを続けられる'); await h.shot('ex-after');
  },
  train: async (h) => {
    h.must(await h.toMap(), '地図を開ける'); await h.shot('map');
    const spots = await h.ev(() => [...document.querySelectorAll('[data-beat-quest-train]')].map((b) => `${b.getAttribute('data-beat-quest-train')}:${b.getAttribute('data-open') || 0}`)); h.say(`修行の場: ${spots.join(' ')}`);
    await h.click('[data-beat-quest-train="c1_gate"]'); await h.wait(700); await h.shot('spot'); h.say(`札: ${await h.text('[data-beat-quest-map-card]')}`);
    if (h.must(await h.click('[data-beat-quest-farm-odds]'), '「落ちる物」を開ける')) { await h.wait(500); await h.shot('odds'); await h.click('[data-beat-quest-farm-odds-sheet] [data-mh-back], [data-beat-quest-farm-odds-sheet] button'); await h.wait(400); }
    await h.ev(() => { const b = document.querySelector('[data-beat-quest-map-go]'); b.click(); b.click(); }); await h.wait(1500);
    const f = await h.fight({ ex: true }); await h.wait(2500); await h.shot('result'); h.must(f.r === 'win' || f.r === 'lose' || f.r === 'time', '修行を1回終えられる', JSON.stringify(f)); h.say(`結果: ${(await h.text('[data-beat-quest-run-result]')).slice(0, 260)}`);
    h.must(await h.leaveResult(), '結果から戻れる'); await h.wait(800); await h.shot('back'); h.say(`戻った後の札: ${await h.text('[data-beat-quest-map-card]')}`);
    await h.click('[data-beat-quest-train="c1_gate"]'); await h.wait(500);
    h.must(/残り4\/5|今日 あと4回/.test(await h.text('[data-beat-quest-map-card]')), '二重に押しても、減る回数は1回だけ');
  },
  replay: async (h) => {
    // クリアした話 = 周回の入口。「ずっとオート」で手下3体とボスを倒し、結果から話へ戻る。
    await h.toMap(); await h.click('[data-beat-quest-story-ep="1"]'); h.must(await h.until(() => !!document.querySelector('[data-beat-quest-lap-go]')), 'クリアした話を押すと周回の入口が開く'); await h.shot('lap');
    const have = () => h.ev(() => { const s = BEAT_QUEST_STORE.get(); return { shard: beatQuestShardTotal(s), exp: s.party.members.reduce((n, m) => n + m.exp, 0) }; }), was = await have();
    await h.click('[data-beat-quest-lap-go]'); h.must(await h.until(() => !!document.querySelector('[data-beat-quest-loop]')), '周回の戦いが始まる'); await h.click('[data-beat-quest-loop]');
    for (let i = 0; i < 300 && !(await h.has('[data-beat-quest-lap-result]')); i++) { await h.click('[data-beat-quest-boss-auto]'); await h.wait(400); } await h.wait(2500); await h.shot('result');
    const now = await have(); h.must(await h.has('[data-beat-quest-lap-result="win"]') && now.shard > was.shard && now.exp > was.exp, 'ずっとオートで1周が終わり、かけらと経験値が増える', `${JSON.stringify(was)} → ${JSON.stringify(now)}`); h.say(`結果: ${(await h.text('[data-beat-quest-lap-result]')).slice(0, 260)}`);
    await h.click('[data-beat-quest-lap-back]'); h.must(await h.until(() => !!document.querySelector('[data-beat-quest-lap-go]')), '結果から話へ戻れる');
  },
  reopen: async (h) => {
    await startEp(h, 4, true); await h.wait(1500); for (let i = 0; i < 6 && await h.clear(); i++);
    h.must(await h.has('[data-beat-quest-battle]'), '始めるボタンを二重に押しても戦いが1つ始まる'); const keep = await h.ev(() => ({ party: localStorage.getItem('mh_beat_quest_open_party_v2'), arms: localStorage.getItem('mh_beat_quest_open_weapons_v3'), story: localStorage.getItem('mh_beat_quest_open_story_v2'), wield: localStorage.getItem('mh_beat_quest_open_wield_v3') }));
    await h.page.reload({ waitUntil: 'domcontentloaded' }); h.must(await h.toQuest(), '戦いの途中で閉じて開き直しても、クエストの画面を開ける'); await h.shot('reopened');
    const now = await h.ev(() => ({ party: localStorage.getItem('mh_beat_quest_open_party_v2'), arms: localStorage.getItem('mh_beat_quest_open_weapons_v3'), story: localStorage.getItem('mh_beat_quest_open_story_v2'), wield: localStorage.getItem('mh_beat_quest_open_wield_v3') }));
    for (const k of Object.keys(keep)) h.must(keep[k] === now[k], `開き直しても ${k} の保存が同じ`);
    await startEp(h, 4); await h.wait(1500); for (let i = 0; i < 6 && await h.clear(); i++);
    await h.ev(() => document.querySelector('[data-beat-quest-battle] button[aria-label="ビートクエストへ"]')?.click()); await h.wait(1200); await h.shot('left-battle'); h.say(`戦いから戻った画面: ${await h.ev(() => (document.querySelector('[data-beat-quest-map]') ? '地図' : document.querySelector('[data-beat-quest-battle]') ? '戦い' : document.querySelector('[data-beat-quest]') ? 'クエスト' : 'ほか'))}・ボタン ${(await h.ev(() => [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.innerText.replace(/\s+/g, ' ')).slice(0, 12).join('|')))}`);
    for (let i = 0; i < 9 && !(await h.has('main.mh-home-scene')); i++) { if (!(await h.press('^(←|クエストへ|ビートクエストへ|モードを選ぶ|HOME|ホーム|戻る)'))) await h.click('header button'); await h.wait(900); }
    h.must(await h.has('main.mh-home-scene'), 'HOME へ戻れる'); await h.shot('home');
  },
};
(async () => {
  await new Promise((r) => server.listen(0, r)); const t0 = Date.now();
  const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const todo = opt('--scene', Object.keys(SCENES).join(',')).split(',');
  await Promise.all(Array.from({ length: Number(opt('--jobs', '3')) }, async () => { while (todo.length) { const nm = todo.shift(); let h = null; try { h = await open(browser, nm); await SCENES[nm](h); } catch (e) { bad += 1; console.log(`[${nm}] ★NG 止まった ${String(e).slice(0, 300)}`); if (h) await h.shot('error'); } if (h) await h.close(); } }));
  await browser.close(); server.close(); fs.writeFileSync(path.join(OUT, `log-${tag}.txt`), lines.join('\n'));
  console.log(`${bad ? `★NG ${bad}件` : 'すべてOK'}(${Math.round((Date.now() - t0) / 1000)}秒)`); process.exit(bad ? 1 : 0);
})();

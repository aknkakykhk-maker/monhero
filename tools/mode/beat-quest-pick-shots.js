#!/usr/bin/env node
// ビートクエストの、技を選ぶ画面と、地図の修行の札を撮る。保存は撮るブラウザの中だけ・通信は止める。先に node tools/build.js
//   node tools/mode/beat-quest-pick-shots.js --out <dir> [--sizes 390x844,320x568,844x390] [--ep 3] [--hp 368] [--rate 63] [--round 4] [--arm gauntlet] [--guard] [--tech もちもちガード]
//     --avg 72 … いつもの成績 / --weak 25 … ボスに防御ダウン25% / --open … ダメージ予測の窓を開く / --name … 写真の名前の頭
//     --foe … 敵の番(防御)/ --all … 全員に当たる敵の技 / --mhp 90 … 味方の残りライフ / --davg 72 … いつもの防御の成績 / --trainfight … 修行の戦い(--round 5 で最後のターン) / --stag … 敵の次の技を弱らせてある(大技を受け止められる)
//     --hp … ボスの残りライフ / --rate … 前に1回、この成績で攻撃した後にする(いまの調子) / --round 4 … 大技の番 / --arm … モッチーの1本目の武器 / --guard … スエゾーがかばっている / --tech … この技を選んだ形
//   node tools/mode/beat-quest-pick-shots.js --out <dir> --train c1_gate --done 2 … 第2話まで終えた地図の、修行の札(Lv を上限まで上げた形)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), { chromium } = require('playwright'), { passTitle } = require('../boot/pass-boot'), Z = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('--out', '.')), SIZES = opt('--sizes', '390x844').split(',').map((s) => s.split('x').map(Number)), TRAIN = opt('--train', ''), TECH = opt('--tech', '');
const Q = { ep: +opt('--ep', 3), hp: +opt('--hp', 0), rate: +opt('--rate', 0), round: +opt('--round', 1), arm: opt('--arm', ''), avg: +opt('--avg', 0), weak: opt('--weak', ''), open: A.includes('--open'), guard: A.includes('--guard'), done: +opt('--done', 12), foe: A.includes('--foe'), all: A.includes('--all'), mhp: +opt('--mhp', 0), davg: +opt('--davg', 0), stag: A.includes('--stag'), trainfight: A.includes('--trainfight') };
fs.mkdirSync(OUT, { recursive: true });
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SEED = ([done, avg, davg]) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), sps = ['Mocchi', 'Tiger', 'Suezo'], seq = Array.from({ length: done }, (_, i) => i + 1), it = (uid, form, rarity = 'N', o = {}) => ({ uid, form, rarity, tier: 1, plus: 0, dup: 0, ...o });
  window.__mhBeatQuestFull = true; put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); localStorage.setItem('mh_beat_quest_preview_proto', '1');
  if (avg || davg) put('mh_beat_quest_open_tech_rate_v1', { v: 1, def: davg ? [davg] : [], all: avg ? [avg] : [], by: avg ? Object.fromEntries([1, 2, 3].map((n) => [`Mocchi/spear:${n}`, [avg]])) : {} });
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_beat_quest_open_train_intro_v1']) put(k, true);
  put('mh_beat_quest_open_party_v2', { members: sps.map((sp) => ({ sp, exp: 900 })) }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }); put('mh_beat_quest_open_story_v2', { v: 1, started: seq, cleared: seq });
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard', 'play-guts', 'play-support', 'hub-open', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge', 'ex-gauge', 'ex-full', 'kill-able'] });
  put('mh_beat_quest_open_weapons_v3', { v: 3, gifts: ['1:spear', '2:bell', '3:axe'], items: [it('a1', 'spear', 'R', { plus: 5, dup: 1 }), it('a2', 'axe'), it('a3', 'hammer')] }); put('mh_beat_quest_open_wield_v3', { Mocchi: ['a1', null, null, null], Tiger: ['a2', null, null, null], Suezo: ['a3', null, null, null] }); put('mh_beat_quest_open_farm_v1', { v: 1, shard: 214, owed: [] });
};
const BATTLE = async (q) => {
  const s = BEAT_QUEST_STORE.get(), party = beatQuestFieldParty(s.party, s.starter), E = beatQuestEquipOf(s, true), key = beatQuestMemberKey(party.members[0]); E.armSlots = 2;
  if (q.arm) { E.arms = { ...E.arms, items: [{ uid: 'zz', form: q.arm, rarity: 'N', tier: 1, plus: 0, dup: 0 }, ...E.arms.items] }; E.armWield = { ...E.armWield, [key]: ['zz', ...(E.armWield[key] || []).filter(Boolean), null, null, null].slice(0, 4) }; }
  const plan = beatQuestRunStart({ party, boss: beatQuestStoryBossOf(q.ep), tier: 2, seed: 11, equip: E, progression: true }).run, n = beatQuestTurnStart({ party, boss: q.trainfight ? beatQuestTrainLord(BEAT_QUEST_TRAIN_SPOTS[1][0], 4) : plan.foes[2], tier: 2, equip: E, progression: true, ch: 1 });
  n.run = q.trainfight ? { step: 0, foes: [plan.foes[2]], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, trainLv: 4, trainFocus: '', train: 'c1_gate', ch: 1 } : { ...plan, step: 2, story: q.ep, ch: 1 }; n.round = q.round; n.queue = [...n.queue].sort((x, y) => (y.who === 'ally') - (x.who === 'ally') || (x.i || 0) - (y.i || 0)); if (q.hp) n.foe.hp = q.hp; if (q.mhp) n.members.forEach((m, i) => { m.hp = Math.min(m.hpMax, q.mhp + i * 25); });
  if (q.stag) n.foe.stag = 0.6; if (q.foe) { for (let r = q.round; r < q.round + 12; r++) { n.round = r; const t = beatQuestFoeTechNow(n), l = t && beatQuestTry(n, 'foe', 0, { rate: 0 }, null); if (l && (l.target === 'all') === q.all) break; } n.queue = [{ who: 'foe', i: 0 }]; } if (q.weak) n.foe.ad = { defDown: { v: +q.weak / 100, t: 2 } }; if (q.guard) n.members[2].ac = { v: 0.6, t: 2 };
  if (q.rate) n.log = [{ k: 'ally', i: 1, tech: '突進', id: 'x', habit: '', rate: q.rate, v: 120 }]; BEAT_QUEST_BOSS_SEEN.key = '11|2|0'; await BEAT_QUEST_STORE.update(() => ({ battle: n }));
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); return fs.createReadStream(f).pipe(r); }).listen(0); await new Promise((o) => srv.once('listening', o));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  await Promise.all(SIZES.map(async ([W, H]) => { try {
    const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = [], wait = (ms) => page.waitForTimeout(ms); page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(Z[f]()); await page.addInitScript(SEED, [Q.done, Q.avg, Q.davg]);
    const click = (sel) => page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => !e.disabled); if (b) b.click(); return !!b; }, sel);
    const close = async () => { for (let i = 0; i < 10; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]') && x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); return !!b; }))) break; await wait(250); } };
    await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 }); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await close(); await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 20000 }); await close(); await click('[data-rhythm-hub-intro-ok]'); await wait(400);
    if (TRAIN) {
      await click('[data-rhythm-hub-story]'); await page.waitForSelector('[data-beat-quest-road]', { timeout: 20000 }); await wait(1500); await click(`[data-beat-quest-train="${TRAIN}"]`); await wait(1500);
      for (let i = 0; i < 20; i++) { if (!(await click('.mhbq-train-level button:last-of-type:not([disabled])'))) break; await wait(60); } await wait(300);
    } else {
      await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]', { state: 'attached', timeout: 30000 }); await wait(900); await page.evaluate(BATTLE, Q); await page.waitForSelector('[data-beat-quest-techs] .bqv-tech,[data-beat-quest-guard-acts] .bqv-tech', { timeout: 20000 });
      for (let i = 0; i < 40; i++) { await wait(300); const busy = await page.evaluate(() => { const c = document.querySelector('[data-beat-quest-coach]'); if (c) { (c.querySelector('button') || c).click(); return true; } return !!document.querySelector('[data-beat-quest-scene]'); }); if (!busy && i > (Q.rate ? 14 : 3)) break; }
      if (TECH) await page.evaluate((t) => { const b = [...document.querySelectorAll('[data-beat-quest-techs] button,button.bqv-tech')].find((x) => x.textContent.includes(t)); if (b) b.click(); }, TECH); if (Q.open) await click('.bqd-tag'); await page.waitForFunction(() => { const a = [...document.querySelectorAll('.bqp-allies .f')]; return a.length && a.every((f) => { const x = f.querySelector('img,canvas'); return x && (x.tagName === 'CANVAS' || (x.complete && x.naturalWidth > 1 && /^blob:/.test(x.src))); }); }, { timeout: 20000 }).catch(() => {}); await wait(Q.foe ? 2500 : 1200);
    }
    const f = path.join(OUT, `${opt('--name', '')}${TRAIN || `ep${Q.ep}${TECH ? `-${TECH}` : ''}`}-${W}x${H}.png`); await page.screenshot({ path: f }); if (errs.length) bad++;
    console.log(path.basename(f), await page.evaluate((t) => ((document.querySelector(t ? '.mhbq-train-level' : '.bqp-field') || {}).innerText || '無い').replace(/\s+/g, ' '), !!TRAIN), errs.length ? errs.join() : 'エラー0');
  } catch (e) { bad++; console.log(`${W}x${H} NG ${String(e).slice(0, 200)}`); } }));
  await br.close(); srv.close(); process.exit(bad ? 1 : 0);
})();

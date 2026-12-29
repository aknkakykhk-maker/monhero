#!/usr/bin/env node
// ビートクエストのお話では、顔と立ち絵の助手が同じ服か(社長 r1226-426「立ち絵と顔アイコンで合ってない」「ビークエの設定通りに」)。
//   node tools/mode/beat-quest-story-wear-check.js [--out <フォルダ>]
//   MH_CHECK_OVER=<フォルダ> で、そこにあるファイル(monster-hero/…)だけを差し替えて見る(直す前の版を撮る時)
// 見る事: みゅあ・きき・あつに着替えを着せたまま第1話・第3話を開くと、顔も立ち絵もふだんの服 / 台本の行に服があれば、顔も立ち絵もその服 / 閉じたら、ほかの画面は着替えのまま
// 保存は試しの端末の中だけ。本番の Supabase には触らない。
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : '', ROOT = path.resolve(__dirname, '..', '..'), OVER = process.env.MH_CHECK_OVER ? path.resolve(process.env.MH_CHECK_OVER) : '';
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const fileOf = (rel) => [OVER, ROOT].filter(Boolean).map((d) => path.join(d, rel)).find((f) => (f.startsWith(OVER || ROOT) || f.startsWith(ROOT)) && fs.existsSync(f) && !fs.statSync(f).isDirectory());
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (_e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = http.createServer((q, res) => { const f = fileOf(decodeURIComponent(q.url.split('?')[0])); if (!f) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r)); const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false); localStorage.setItem('mh_beat_quest_preview_proto', '1');
      // 着替えを着た人(プロフィールで着替えたのと同じ保存)
      const W = { mua: 'mua_halloween_2026', kiki: 'kiki_halloween_2026', atsu: 'atsu_santa_2026' }; put('mh_assistant_costume_owned_v1', Object.values(W)); put('mh_assistant_costume_worn_v1', W); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    const until = async (fn, a, n = 200) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn, a)) return true; await page.waitForTimeout(150); } return false; };
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 160 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 400 }).catch(() => {}); await page.waitForTimeout(150); }
    const faceNow = (id) => page.evaluate((k) => assistantFaceSrc(assistantById(k), 'happy'), id), plainFace = /images\/assistant\/face\//;
    const before = await faceNow('mua'); check('(前提)着替えを着た人で、ほかの画面の顔はその服になっている', !plainFace.test(before) && !plainFace.test(await faceNow('kiki')), before);
    const seen = [], bad = []; let shot = false;
    for (const id of ['bq_ch1_ep1_read', 'bq_ch1_ep3_read']) {
      await page.evaluate((k) => { beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(k); }, id); if (!await until((k) => !!document.querySelector(`[data-event-story="${k}"]`), id)) { check(`${id} が開く`, false); continue; }
      for (let i = 0; i < 400; i++) {
        const s = await page.evaluate(() => { const root = document.querySelector('[data-event-story]'); if (!root) return null; const who = (root.querySelector('[data-story-speaker]') || { getAttribute: () => '' }).getAttribute('data-story-speaker') || '', f = root.querySelector('[data-story-speaker] [data-assistant-face] img'), now = root.querySelector('[data-bq-stand] .now img'); return { who, face: f ? f.getAttribute('src') : '', stand: now ? now.getAttribute('src') : '', no: ((/(\d+)\s*\/\s*(\d+)/.exec(root.innerText) || [])[0] || '') }; });
        if (!s) break;
        if (['mua', 'kiki', 'atsu'].includes(s.who) && s.face && s.stand) { const plain = plainFace.test(s.face) && new RegExp(`/fullbody(-view)?/${s.who}(__\\w+)?\\.`).test(s.stand); seen.push(s.who); if (!plain) bad.push(`${id} ${s.no} ${s.who}: 顔 ${s.face.replace(/^.*assistant\//, '')}・立ち絵 ${s.stand.replace(/^.*assistant\//, '')}`);
          if (OUT && !shot && s.who === 'mua') { shot = true; await page.waitForTimeout(900); fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, 'story-wear.png') }); } }
        await page.evaluate(() => { const t = document.elementFromPoint(innerWidth / 2, 12); if (t) t.click(); }); await page.waitForTimeout(40);
      }
      if (await page.locator('[data-event-story]').count()) check(`${id} を最後まで読めた`, false);
    }
    const count = (k) => seen.filter((x) => x === k).length; check('お話の間は、着替えていても、顔も立ち絵もふだんの服', count('mua') > 3 && count('kiki') > 0 && !bad.length, `見た行 みゅあ${count('mua')}・きき${count('kiki')}・あつ${count('atsu')}${bad.length ? ` / ちがう ${bad.length}行: ${bad.slice(0, 3).join(' / ')}` : ''}`);
    // 台本の行に服がある時(いまの台本には無い。書けばそのとおりになる事)
    const script = await page.evaluate(() => (typeof beatQuestStandWear === 'function' ? ['mua', 'kiki', 'atsu'] : []).map((id) => { const [l] = beatQuestStandFill([{ who: `${id}@santa`, e: 'happy', t: '' }], 1); return { id, face: assistantFaceSrc(assistantById(l.who), 'happy'), stand: (l.stand || []).includes(id) ? BEAT_QUEST_STAND_ART[id].src('happy', beatQuestStandWear(l.who)) : '' }; }));
    check('台本の行に服があれば、顔も立ち絵もその服', script.length === 3 && script.every((x) => /\/santa\/face\//.test(x.face) && new RegExp(`/${x.id}_santa__happy\\.`).test(x.stand)), JSON.stringify(script));
    const after = await faceNow('mua'); check('閉じたら、ほかの画面は着替えのまま', after === before, after);
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 途中で止まりました', e); process.exit(1); });

#!/usr/bin/env node
// ビートダンジョンの帰還と装備、ビートランクの読み直しを、本物の画面で確かめる(2026-12-22 総点検 87・88・90・156・157・194番)。
//
//   node tools/mode/rhythm-dungeon-retreat-browser-check.js [--ref 版]
//
// ・「← 帰還する」と端末の戻るは、1回確かめてから潜りを終える。キャンセルと、もう1回の戻るでは潜りが続く
// ・演奏中の「やめて帰還する」も1回確かめる。縦横ボタンで回した横でも、窓が回った画面の中に出る
// ・曲を読めず一度も始まらないまま「ダンジョンへ戻る」時は帰還にせず、同じ曲の画面へ戻る(今日の回数が無駄にならない・2026-12-26)
// ・鍛えても変わらない装備は鍛えられない / 4時と週の区切りをまたいだ回は、記録に入らないことまで書く / ビートランクが読めない時は押して読み直せる
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const ri = process.argv.indexOf('--ref'), REF = ri > 0 ? process.argv[ri + 1] : ''; let base = null; // --ref 版 … 前の版で動かす(直す前に落ちることの確かめ用)
const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
let failed = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) failed += 1; };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_monster_roster', ['Suezo', 'Golem', 'Mocchi']); localStorage.setItem('mh_rhythm_dungeon_preview_proto','1'); window.__mhSupabaseStubbed = true; })()`;
(async () => {
  let noSong = false;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: +(process.env.W||320), height: +(process.env.H||568) }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]); if (noSong && /audio\/bgm-.*\.mp3$/.test(rel)) return route.fulfill({ status: 404, body: '' }); const b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seed); await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage();
    const click = (q) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, q), text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close();
    
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-dungeon]').click()); await page.waitForSelector('[data-rhythm-dungeon="entry"]', { timeout: 10000 }); await close();
    const it = (uid, base, rarity, plus) => ({ uid, base, rarity, affixes: [], plus, floor: 1, isNew: false });
    await page.evaluate(async (items) => { await RHYTHM_DUNGEON_STORE.update(() => ({ gear: { items, shards: 200 } })); }, [it('gggg1', 'tiger_claw', 'U', 2), it('gggg2', 'zan_guard', 'R', 0), it('gggg3', 'kiki_ribbon_l', 'L', 0)]);
    const gearBtn = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-dungeon="entry"] button')].find((x) => /装備/.test(x.textContent)); if (b) b.click(); return !!b; }); console.log('gear', gearBtn); await page.waitForTimeout(400);
    for (const [u, n] of [['gggg1', 'gear-claw'], ['gggg2', 'gear-zan'], ['gggg3', 'gear-ribbon']]) { await click(`[data-rhythm-dungeon-item="${u}"]`); await page.waitForTimeout(250); const g = await page.evaluate(() => ({ off: document.querySelector('[data-rhythm-dungeon-forge]').disabled, no: !!document.querySelector('[data-rhythm-dungeon-noforge]'), now: document.querySelector('[data-rhythm-dungeon-forge-next]')?.textContent || '' })); ok(`88番 ${n}`, n === 'gear-claw' ? !g.off && !g.no && /点数 \+4% → 変化なし/.test(g.now) : g.off && g.no, JSON.stringify(g)); }
    await text('入口へ戻る'); await page.waitForSelector('[data-rhythm-dungeon="entry"]'); await click('[data-rhythm-dungeon-start]'); await page.waitForSelector('[data-rhythm-dungeon="map"]'); await page.waitForTimeout(400);
    { await click('[data-rhythm-dungeon-retreat]'); await page.waitForTimeout(400); ok('156番 帰還するを押すと確かめる窓が出る(潜りは続く)', await page.evaluate(() => !!document.querySelector('[data-confirm-sheet]') && !!RHYTHM_DUNGEON_STORE.get().run)); await text('^キャンセル$'); await page.waitForTimeout(300); ok('やめると潜りは続く', await page.evaluate(() => !!RHYTHM_DUNGEON_STORE.get().run && !document.querySelector('[data-confirm-sheet]')));
      await page.goBack().catch(() => {}); await page.waitForTimeout(500); ok('端末の戻るでも確かめる窓が出る(潜りは続く)', await page.evaluate(() => !!document.querySelector('[data-confirm-sheet]') && !!RHYTHM_DUNGEON_STORE.get().run)); await page.goBack().catch(() => {}); await page.waitForTimeout(500); ok('もう1回戻ると窓だけ閉じる', await page.evaluate(() => !document.querySelector('[data-confirm-sheet]') && !!RHYTHM_DUNGEON_STORE.get().run)); }
    await click('[data-rhythm-dungeon-dive]'); await page.waitForTimeout(600); if (await page.$('[data-rhythm-dungeon="choose"]')) { await click('[data-rhythm-dungeon-song]'); await page.waitForTimeout(200); await click('[data-rhythm-dungeon-choose]'); await page.waitForTimeout(500); }
    const go = () => page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-dungeon="reveal"] button')].find((x) => /始める|演奏|スタート|挑む|叩く/.test(x.textContent)); (b || [...document.querySelectorAll('[data-rhythm-dungeon="reveal"] button')].pop()).click(); });
    { const now = () => page.evaluate(() => { const s = RHYTHM_DUNGEON_STORE.get(); const sort = (v) => (Array.isArray(v) ? v.map(sort) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])])) : v); return JSON.stringify(sort({ run: s.run, today: s.today, last: s.last })); }), before = await now();
      noSong = true; await go(); const win = await page.waitForSelector('[data-rhythm-audio-wait="error"]', { timeout: 20000 }).then(() => true, () => false); await click('[data-rhythm-audio-exit]'); await page.waitForTimeout(900); noSong = false;
      ok('曲を読めずに戻ると、帰還にならず同じ曲の画面へ戻る(記録は1つも変わらない)', win && await page.evaluate(() => !!document.querySelector('[data-rhythm-dungeon="reveal"]')) && JSON.parse(before).run.next.songId.length > 0 && await now() === before, `窓 ${win}・画面 ${await page.evaluate(() => document.querySelector('[data-rhythm-dungeon]')?.dataset.rhythmDungeon)}・記録 ${await now() === before ? '同じ' : `${before.slice(0, 300)} → ${(await now()).slice(0, 300)}`}`); }
    await go();
    await page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 500, null, { timeout: 40000 }); await click('[data-rhythm-pause]'); await page.waitForSelector('[data-rhythm-pause-exit]');
    { await page.evaluate(() => document.querySelector('[data-rhythm-pause-orientation] button').click()); await page.waitForTimeout(900); await click('[data-rhythm-pause-exit]'); await page.waitForTimeout(400);
      const r = await page.evaluate(() => { const h = document.querySelector('[data-confirm-sheet]'); if (!h) return null; const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === '帰還する'), q = b.getBoundingClientRect(), t = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return { hit: t === b || b.contains(t), inside: q.x >= 0 && q.y >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, turned: q.height > q.width, rot: RHYTHM_VIEW_ROTATION.active() }; }); ok('194番 回した横でも窓が回って出て、押せる', !!r && r.hit && r.inside && r.rot && r.turned, JSON.stringify(r)); await text('^キャンセル$'); await page.waitForTimeout(300); ok('演奏中: やめると一時停止のまま', await page.evaluate(() => !!document.querySelector('[data-rhythm-pause-exit]') && !document.querySelector('[data-confirm-sheet]'))); await click('[data-rhythm-pause-exit]'); await page.waitForTimeout(300); await text('^帰還する$'); }
    await page.waitForSelector('[data-rhythm-dungeon="result"]', { timeout: 15000 }).catch(() => {}); ok('帰還すると潜りが終わる', await page.evaluate(() => !RHYTHM_DUNGEON_STORE.get().run));
    await page.evaluate(async () => { await RHYTHM_DUNGEON_STORE.update((s) => ({ last: { ...s.last, stale: true, crossed: true, brought: 2, v2: true, newMarks: [] } })); }); await page.waitForTimeout(300); ok('157番 4時と週の区切りの両方を書く', await page.evaluate(() => { const t = document.querySelector('[data-rhythm-dungeon="result"]').innerText.replace(/\s|\u200b/g, ''); return t.includes('4時を過ぎたので') && t.includes('記録とランキングには入りません'); }));
    // 90番: 部品だけを置いて確かめる(読み込みは差し替え)
    const p2 = await page.evaluate(async () => { if (typeof PlayerRankBoard !== 'function') return null; const box = document.createElement('div'); document.body.appendChild(box); let n = 0; const top = async () => { n += 1; if (n === 1) throw new Error('通信'); return []; }; const root = ReactDOM.createRoot(box); root.render(React.createElement(PlayerRankBoard, { kind: 'beat', fetchTop: top })); const wait = (ms) => new Promise((r) => setTimeout(r, ms)); await wait(300); const b = box.querySelector('[data-player-rank-retry],[data-player-rank-board="error"] [data-rbt-empty-go]'), t = box.innerText; if (b) b.click(); await wait(300); const r = { button: !!b, text: t, after: !box.querySelector('[data-player-rank-board="error"]'), n }; root.unmount(); box.remove(); return r; });
    ok('90番 ビートランクが読めない時に「もう1度読み込む」が出て、押すと読み直す', !!p2 && p2.button && p2.after && p2.n === 2 && !p2.text.includes('「更新」'), JSON.stringify(p2));
  } catch (e) { ok('最後まで動かせた', false, String(e).split('\n')[0].slice(0, 200)); } finally { await browser.close(); }
  console.log(failed ? `\n${failed} 件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();

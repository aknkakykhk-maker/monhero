// 体験版の物語を UI で第1話〜第10話まで通す(戦いは本体の beatQuestTurnDone に成績を渡して進める)
const B = require('./boot');
const fs = require('fs'), path = require('path');
const W = Number(process.env.W) || 390, H = Number(process.env.H) || 844;
const SHOT = process.env.SHOT || '';
const PORT = 8974 + (W === 320 ? 1 : 0);
const log = []; const note = (s) => { log.push(s); console.log(s); };
(async () => {
  const server = await B.serve(PORT);
  const browser = await B.chromium().launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const sent = await B.prep(ctx);
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  const shot = async (name) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOT, `${name}-${W}x${H}.png`) }); };
  // はみ出しの見張り: 画面の幅より右へ出た要素・文字が箱からあふれた要素
  const overflow = (label) => page.evaluate((label) => {
    const vw = innerWidth; const bad = [];
    for (const el of document.querySelectorAll('[data-mh-screen] *, [role="dialog"] *, .mh-modal *')) {
      if (!el.offsetParent) continue; const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      const cs = getComputedStyle(el); if (cs.position === 'fixed' && r.right > vw + 2) { bad.push(`fixed右:${el.className}`); continue; }
      if (r.right > vw + 1 && !el.closest('[style*="overflow"]')) bad.push(`右へ出る ${el.tagName}.${String(el.className).slice(0, 40)} "${(el.innerText || '').slice(0, 20)}" ${Math.round(r.right)}>${vw}`);
      if ((el.tagName === 'B' || el.tagName === 'SMALL' || el.tagName === 'SPAN' || el.tagName === 'BUTTON') && el.scrollWidth > el.clientWidth + 2 && cs.overflow !== 'visible' && el.clientWidth > 0) bad.push(`字があふれる ${el.tagName}.${String(el.className).slice(0, 30)} "${(el.innerText || '').slice(0, 24)}"`);
    }
    return [...new Set(bad)].slice(0, 12).map((x) => `[${label}] ${x}`);
  }, label);
  await B.home(page, PORT);
  await shot('0-home');
  await B.toQuest(page);
  note(`クエストの画面: 物語の札 ${await page.locator('[data-beat-quest-story-open]').count()}・装備の札 ${await page.locator('[data-beat-quest-gear-open]').count()}`);
  await shot('1-quest');
  for (const o of await overflow('クエストの画面')) note(o);
  const gearBefore = await page.evaluate(() => [localStorage.getItem('mh_beat_quest_gear_v1'), localStorage.getItem('mh_beat_quest_loadout_v1')]);
  const skipStory = async () => { for (let i = 0; i < 40; i++) { if (!(await page.locator('[data-event-story]').count())) return true; await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(350); } return false; };
  const fakeResult = (rate) => { const n = 20; const m = Math.round(n * rate); return { judgments: { EXCELLENT: m, MISS: n - m } }; };
  // 1回の遠征を UI の外から進める(技の番 → 成績を渡す。勝てば次の戦いへ)
  const autoRun = async (rate, { closeAt = -1 } = {}) => {
    const drops = []; let turns = 0;
    for (let g = 0; g < 300; g++) {
      const s = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; if (!b) return null; const now = beatQuestTurnNow(b); return { over: b.over, step: b.run && b.run.step, ended: b.run && b.run.ended, drop: b.run && b.run.drop, now, foe: b.foe.name }; });
      if (!s) return { gone: true, drops, turns };
      if (s.over) { if (Array.isArray(s.drop) && s.drop.length) drops.push(s.drop); if (s.ended) return { over: s.over, drops, turns, foe: s.foe }; await page.evaluate(() => beatQuestRunAdvance()); await page.waitForTimeout(150); continue; }
      if (closeAt >= 0 && turns === closeAt) { await page.evaluate(() => beatQuestTurnClose()); return { closed: true, drops, turns }; }
      turns++;
      await page.evaluate(async ({ rate, res }) => {
        const b = BEAT_QUEST_STORE.get().battle; const now = beatQuestTurnNow(b);
        if (now.who === 'ally') {
          const m = b.members[now.i]; let best = null, bv = -1;
          for (const id of m.techs) { const t = beatQuestTechById(m.sp, id); if (!t || m.guts < beatQuestTechCost(t)) continue; if (t.power > bv) { bv = t.power; best = t; } }
          if (!best) { await beatQuestTurnRest(); return; }
          await beatQuestTurnDone(res, { turn: true, techId: best.id });
        } else await beatQuestTurnDone(res, { turn: true, techId: null });
      }, { rate, res: fakeResult(rate) });
      await page.waitForTimeout(60);
    }
    return { stuck: true, drops, turns };
  };
  const openList = async () => { await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click()); await page.waitForTimeout(700); return page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => ({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: !b.disabled, text: (b.innerText || '').replace(/\s+/g, ' ') }))); };
  const closeSheet = async () => { await page.keyboard.press('Escape').catch(() => {}); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(閉じる|×|✕)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); }); await page.waitForTimeout(400); };
  for (let ep = 1; ep <= 10; ep++) {
    const list = await openList();
    const me = list.find((x) => x.no === ep);
    note(`第${ep}話の前の一覧: ${list.map((x) => `${x.no}${x.open ? '開' : '閉'}`).join(' ')} / 札「${me ? me.text : '無い'}」`);
    if (ep === 1 || ep === 10) { await shot(`2-list-ep${ep}`); for (const o of await overflow(`一覧 第${ep}話`)) note(o); }
    if (!me || !me.open) { note(`NG 第${ep}話が開いていない`); break; }
    await page.evaluate((n) => document.querySelector(`[data-beat-quest-story-ep="${n}"]`)?.click(), ep);
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    const startId = await page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-event-story'));
    if (ep === 1 || ep === 6) await shot(`3-start-ep${ep}`);
    const skipped = await skipStory();
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    const run = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b && b.run ? { story: b.run.story, tier: b.tier, foes: b.run.foes.map((f) => `${f.name}(${f.kind})`) } : null; });
    note(`第${ep}話: 始まり ${startId} / スキップで閉じた ${skipped} / 遠征 ${run ? `段${run.tier} ${run.foes.join('→')}` : '始まらない'}`);
    if (ep === 1) { await page.waitForTimeout(1200); await shot('4-battle-ep1'); for (const o of await overflow('戦い')) note(o); }
    if (ep === 3) { // やり直し: 戦いの途中で閉じる → 同じ話をもう一度
      const c = await autoRun(0.8, { closeAt: 2 }); note(`第3話: 途中で閉じた ${JSON.stringify(c)}`);
      await page.waitForTimeout(500);
      const l2 = await openList(); const m3 = l2.find((x) => x.no === 3);
      await page.evaluate(() => document.querySelector('[data-beat-quest-story-ep="3"]')?.click()); await page.waitForTimeout(800);
      const again = await page.locator('[data-event-story]').count();
      note(`第3話のやり直し: 札「${m3 && m3.text}」/ 始まりのお話がまた流れる ${again ? 'はい' : 'いいえ(2回目は飛ばす)'}`);
      await skipStory();
      for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    }
    if (ep === 5) { // 負け: 成績0で全滅させる → 次の話は開かない → もう一度
      const r = await autoRun(0.0); note(`第5話: わざと負け ${JSON.stringify({ over: r.over, foe: r.foe })}`);
      await page.waitForTimeout(800);
      const eStory = await page.locator('[data-event-story]').count();
      await shot('5-lose-ep5'); for (const o of await overflow('負け')) note(o);
      const lose = await page.evaluate(() => { const st = BEAT_QUEST_STORE.get(); return { last: st.last, saved: localStorage.getItem('mh_beat_quest_story_v1'), btns: [...document.querySelectorAll('[data-beat-quest-battle] button, [data-mh-screen] button')].filter((b) => b.offsetParent).map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 12) }; });
      note(`第5話の負けのあと: 終わりのお話 ${eStory} / last ${JSON.stringify(lose.last)} / 保存 ${lose.saved} / ボタン ${lose.btns.join('|')}`);
      await page.evaluate(() => beatQuestTurnClose()); await page.waitForTimeout(500);
      const l3 = await openList(); note(`負けのあとの一覧: ${l3.slice(3, 7).map((x) => `${x.no}${x.open ? '開' : '閉'}:${x.text}`).join(' / ')}`);
      await page.evaluate(() => document.querySelector('[data-beat-quest-story-ep="5"]')?.click()); await page.waitForTimeout(800); await skipStory();
      for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    }
    const r = await autoRun(0.8);
    await page.waitForTimeout(600);
    for (let i = 0; i < 20 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    const endId = await page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-event-story'));
    if (ep === 10) await shot('6-end-ep10');
    await skipStory();
    await page.waitForTimeout(500);
    if (ep === 1 || ep === 10) { await shot(`7-after-win-ep${ep}`); for (const o of await overflow(`勝ったあと 第${ep}話`)) note(o); }
    const after = await page.evaluate(() => { const st = BEAT_QUEST_STORE.get(); return { saved: localStorage.getItem('mh_beat_quest_story_v1'), lv: st.party.members.map((m) => beatQuestLevelOf(m.exp).lv), exp: st.last && st.last.exp, best: st.best.best, rank: st.rank || null, visible: [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.innerText || '').trim()).filter(Boolean).slice(0, 10) }; });
    note(`第${ep}話: 結果 ${r.over} ${r.turns}手 / 落とし物 ${JSON.stringify(r.drops)} / 終わり ${endId} / 保存 ${after.saved} / Lv ${after.lv.join(',')} 経験値+${after.exp} / 今週の最大 ${after.best} / rank ${JSON.stringify(after.rank)}`);
    note(`   勝ったあとの見えるボタン: ${after.visible.join('|')}`);
    await page.evaluate(() => { if (BEAT_QUEST_STORE.get().battle) beatQuestTurnClose(); }); await page.waitForTimeout(500);
  }
  // 全部クリアのあとの一覧
  const fin = await openList(); note(`全話のあとの一覧: ${fin.map((x) => `${x.no}:${x.text}`).join(' / ')}`); await shot('8-list-all-clear'); for (const o of await overflow('全クリアの一覧')) note(o);
  await closeSheet();
  // やり直し: クリア済みの第1話をもう一度(進み具合が壊れない)
  await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click()); await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector('[data-beat-quest-story-ep="1"]')?.click()); await page.waitForTimeout(800);
  const replayStart = await page.locator('[data-event-story]').count(); await skipStory();
  for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
  const rr = await autoRun(0.8); await page.waitForTimeout(600); const replayEnd = await page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-event-story')); await skipStory();
  note(`クリア済みの第1話をもう一度: 始まりのお話 ${replayStart ? '流れる' : '流れない'} / 結果 ${rr.over} / 終わり ${replayEnd} / 保存 ${await page.evaluate(() => localStorage.getItem('mh_beat_quest_story_v1'))}`);
  await page.evaluate(() => { if (BEAT_QUEST_STORE.get().battle) beatQuestTurnClose(); });
  const gearAfter = await page.evaluate(() => [localStorage.getItem('mh_beat_quest_gear_v1'), localStorage.getItem('mh_beat_quest_loadout_v1')]);
  note(`装備の保存: 前 ${JSON.stringify(gearBefore)} / 後 ${JSON.stringify(gearAfter)}`);
  note(`Supabase への通信: ${sent.length}件 / ランキングの送信 ${sent.filter((u) => /beat_quest_rank_put/.test(u)).length}件 / ${[...new Set(sent.map((u) => u.replace(/\?.*$/, '')))].slice(0, 8).join(' , ')}`);
  // 保存して閉じて開き直す
  const state = await ctx.storageState({ indexedDB: true }).catch(() => ctx.storageState());
  const before = await page.evaluate(() => ({ story: localStorage.getItem('mh_beat_quest_story_v1'), party: localStorage.getItem('mh_beat_quest_party_v1') }));
  await ctx.close();
  const ctx2 = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, storageState: state });
  await B.prep(ctx2, { reset: false });
  const p2 = await ctx2.newPage(); p2.on('pageerror', (e) => errors.push(String(e)));
  await B.home(p2, PORT); await B.toQuest(p2);
  await p2.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click()); await p2.waitForTimeout(900);
  const l = await p2.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => (b.innerText || '').replace(/\s+/g, ' ')));
  const after2 = await p2.evaluate(() => ({ story: localStorage.getItem('mh_beat_quest_story_v1'), party: localStorage.getItem('mh_beat_quest_party_v1'), lv: BEAT_QUEST_STORE.get().party.members.map((m) => beatQuestLevelOf(m.exp).lv) }));
  note(`開き直し: 進み同じ ${before.story === after2.story} / 隊同じ ${before.party === after2.party} / Lv ${after2.lv} / 一覧 ${l.map((x) => x.slice(0, 12)).join(' | ')}`);
  note(`画面のエラー: ${errors.length} ${errors.slice(0, 3).join(' / ')}`);
  fs.writeFileSync(`play-${W}.log`, log.join('\n'));
  await browser.close(); server.close();
})();

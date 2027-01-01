// 実際の戦いの流れ(始まり → 1戦目に勝つ → お話 → 2戦目)で、お話に立つ2戦目の相手を撮る。読み返しでは出ない所。
//   node docs/progress/beat-quest-ch3-2027-01-01/tools/道中の相手を見る.js <準備した隊を作る.js の出力> <出力フォルダ> [21,22,…] [390x844]
// お話に出た相手と、次の戦いで本当に出た相手が同じかも確かめる
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert/strict'), T = path.resolve(__dirname, '../../../../tools/mode'), { openQuest, chrome } = require(T + '/beat-quest-port-browser');
const state = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), out = process.argv[3], eps = (process.argv[4] || '21,22,23,24,25,26,27,28,29,30').split(',').map(Number), [width, height] = (process.argv[5] || '390x844').split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await require('playwright').chromium.launch({ headless: true, executablePath: chrome }), bad = [];
  const run = async (list) => {
    for (let no; (no = list.shift());) { // 1話ごとに、別の空の端末
      const { page, errors } = await openQuest(b, { slot: 1, island: true });
      await page.setViewportSize({ width, height });
      await page.evaluate(async ({ state, no }) => {
        for (const [k, v] of Object.entries(state)) localStorage.setItem(k, v);
        const cleared = Array.from({ length: no - 1 }, (_, i) => i + 1);
        localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: cleared, cleared })); localStorage.removeItem('mh_beat_quest_open_resume_v1');
        BEAT_QUEST_FOE_GL.usable = () => false; BEAT_QUEST_FX_LEN.pick = () => 'none';
        await BEAT_QUEST_STORE.load(); await BEAT_QUEST_STORE.update(() => ({ battle: null }));
      }, { state, no });
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-story]')?.click()); await page.waitForSelector('[data-beat-quest-map]', { timeout: 20000 }); await page.waitForTimeout(500);
      await page.evaluate((no) => { void beatQuestStoryBegin(no, 2); }, no);
      let seen = null, was = '';
      for (let i = 0; i < 260; i++) {
        await page.waitForTimeout(150);
        const g = await page.evaluate(async () => {
          const see = (x) => x.getClientRects().length > 0, Q = (s) => [...document.querySelectorAll(s)].filter(see), s = document.querySelector('[data-event-story]'), b = BEAT_QUEST_STORE.get().battle;
          if (s) {
            const foe = s.querySelector('[data-bq-stand] [data-cast^="foe"] img'), first = !(b && b.over);
            if (!first && foe) { await Promise.all([...s.querySelectorAll('img')].map((x) => x.decode().catch(() => 0))); const r = foe.getBoundingClientRect(); return { k: 'foe', src: foe.src.replace(/^.*monsters\//, '').replace(/\?.*/, ''), rect: [r.left, r.top, r.right, r.bottom].map(Math.round), text: s.innerText.replace(/\s+/g, ' ').slice(0, 120), next: b.run.foes[1] && beatQuestMonImg(b.run.foes[1].look || b.run.foes[1].sp).replace(/^.*monsters\//, '').replace(/\?.*/, ''), name: b.run.foes[1].name || b.run.foes[1].sp }; }
            const skip = first && Q('[data-event-story] button').find((x) => /^スキップ/.test(x.innerText.trim())); (skip || Q('[data-event-story] button').find((x) => /^次へ/.test(x.innerText.trim())) || s.querySelector('[data-story-sheet]') || s).click(); return { k: first ? 'skip' : 'read' };
          }
          const x = Q('[data-beat-quest-gift-go],[data-beat-quest-look-skip],[data-beat-quest-coach] button,[data-beat-quest-cut] button')[0]; if (x) { x.click(); return { k: 'close' }; }
          if (b && !b.over && b.run.step === 0) { await BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } })); const now = beatQuestTurnNow(b), m = now.who === 'ally' && b.members[now.i]; await beatQuestTurnDone({ judgments: { MARVELOUS: 34, GREAT: 6, MISS: 0 }, fullCombo: false, cleared: true, precise: 17 }, { turn: true, techId: m ? (m.techs.find((id) => { const t = beatQuestTechById(m.sp, id, m); return t && !t.help && t.guts <= m.guts; }) || null) : null }); return { k: 'turn' }; }
          if (b && b.over) { const take = Q('[data-beat-quest-loot-take]:enabled')[0], card = Q('[data-beat-quest-loot-ready] [data-beat-quest-loot]')[0]; if (take || card) { (take || card).click(); return { k: 'loot' }; } const n = Q('[data-beat-quest-loot-skip-yes]')[0] || Q('[data-beat-quest-loot-skip],[data-beat-quest-result-skip]')[0] || Q('[data-beat-quest-battle] button,[data-beat-quest-run-result] button,button').find((x) => /次の戦い|^次へ|受け取らない/.test(x.innerText.trim())); if (n) n.click(); return { k: n ? 'next' : 'wait' }; }
          return { k: b ? 'battle' + b.run.step : 'none' };
        });
        if (process.env.TRACE && g.k !== was) console.log(no, was = g.k);
        if (g.k === 'foe') { seen = g; await page.waitForTimeout(700); await page.screenshot({ path: path.join(out, `foe2-${no}-${width}.png`) }); break; }
      }
      if (!seen) { bad.push('第' + no + '話: 相手が立つ場面が出ない'); await page.screenshot({ path: path.join(out, `foe2-${no}-${width}-ng.png`) }); await page.context().close(); continue; }
      const [l, t, r, bt] = seen.rect; console.log(`第${no}話 お話 ${seen.src} / 次の戦い ${seen.next}(${seen.name}) / 位置 ${seen.rect} / ${seen.text}`);
      if (seen.src !== seen.next) bad.push('第' + no + '話: お話の相手と次の戦いの相手が違う'); if (l < -width * .06 || t < 0 || r > width * 1.06 || bt > height || r - l < 60) bad.push('第' + no + '話: 相手が画面からはみ出す ' + seen.rect);
      bad.push(...errors); await page.context().close();
    }
  };
  try { await Promise.all([1, 2, 3].map(() => run(eps))); } finally { await b.close(); }
  console.log(bad.length ? bad.join('\n') : 'OK お話に立つ相手と、次の戦いの相手が同じ'); process.exitCode = bad.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 1; });

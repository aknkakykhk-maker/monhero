#!/usr/bin/env node
// ビートクエストの図鑑に、今の版で手に入る道の無い品(体験版の弓など)が「？？？」のまま並ばないかを確かめる(2027-01-01)。
//   node tools/mode/beat-quest-codex-way-check.js [--list]   先に node tools/build.js
//   図鑑の決まり(bqgCodexWays)をなぞらず、戦いの後の本物のくじを何千回も引き、お話で渡す武器も足して、実際に手に入った品と図鑑の並びを突き合わせる。
//   体験版の形と、全部の章・全部のモンスターの形の両方で見る。持っている品・前に見つけた品は、道が無くても出る
'use strict';
const LIST = process.argv.includes('--list');
require('./lib/beat-quest-battle-page')(async ({ ev, must }) => {
  for (const full of [false, true]) {
    const label = full ? '全部入りの形' : '体験版の形';
    const r = await ev((on) => {
      window.__mhBeatQuestFull = on; window.__mhBeatQuestAllChapters = on;
      const rnd = beatQuestRng(20270101), chapters = beatQuestStoryChapterList(), eps = chapters.reduce((n, c) => n + c.episodes.length, 0), out = new Set();
      const spots = Object.keys(BEAT_QUEST_FARM_SPOTS);
      for (let k = 0; k < 6000; k++) for (const at of [{ no: 1 + (k % eps) }, { spot: spots[k % spots.length] }]) for (const w of beatQuestFarmRoll({ kind: 'boss', chapter: 1, ...at }, rnd).arms) out.add(`w:${w.form}`);
      for (let no = 1; no <= eps; no++) for (const [form] of beatQuestArmGiftsOf(no)) out.add(`w:${form}`);
      for (const { chapter } of chapters) for (let k = 0; k < 6000; k++) {
        const drop = beatQuestDropChoices({ won: true, tier: 2 }, rnd), offer = beatQuestAdventureGearOffer(drop, chapter, rnd); if (offer) drop[offer.at] = offer.id;
        for (const id of drop) out.add(bqgCodexAll().find((c) => !c.form && bqgCodexBases(c.id).includes(id))?.id || `図鑑に無い品 ${id}`);
      }
      const slot = document.createElement('div'); document.body.append(slot);
      const show = (met, got) => {
        const root = ReactDOM.createRoot(slot), st = { ...BEAT_QUEST_STORE.get(), arms: beatQuestNormalizeArms({ items: [], met }), codex: { got }, gear: { items: [] } };
        ReactDOM.flushSync(() => root.render(React.createElement(BeatQuestGearCodex, { st, onBack: () => {} })));
        const ids = [...slot.querySelectorAll('[data-beat-quest-gear-codex-item]')].map((b) => b.dataset.beatQuestGearCodexItem), total = Number((slot.querySelector('.mh-screen-head, header')?.textContent.match(/\/(\d+)/) || [])[1]);
        root.unmount(); return { ids, total };
      };
      const none = show([], {}), old = show(['bow-1'], { earring: 1 }), name = (id) => bqgCodexAll().find((c) => c.id === id)?.name || id;
      slot.remove();
      return { n: bqgCodexAll().length, chapters: chapters.length, none, old, dead: none.ids.filter((id) => !out.has(id)).map(name), lost: [...out].filter((id) => !none.ids.includes(id)).map(name), off: bqgCodexAll().filter((c) => !none.ids.includes(c.id)).map((c) => c.name) };
    }, full);
    if (LIST) console.log(`   ${label}: 並べない品 ${r.off.join('・') || 'なし'}`);
    must(!r.dead.length, `${label}: 並ぶ${r.none.ids.length}品は、どれも本当に手に入る${r.dead.length ? `(手に入らない: ${r.dead.join('・')})` : ''}`);
    must(!r.lost.length, `${label}: 手に入る品で、図鑑に並ばない物が無い${r.lost.length ? `(無い: ${r.lost.join('・')})` : ''}`);
    must(r.none.total === r.none.ids.length, `${label}: 総数(${r.none.total})が、並ぶ数と同じ`);
    must(r.old.ids.includes('w:bow') && r.old.ids.includes('earring') && r.old.total === r.old.ids.length, `${label}: 前に見つけた弓と耳飾りは、いつでも出る(総数 ${r.old.total})`);
    if (full) must(r.none.ids.length === r.n && r.chapters > 1, `${label}: 使えるモンスターと章がそろえば、${r.n}品が全部並ぶ(章 ${r.chapters})`);
  }
});

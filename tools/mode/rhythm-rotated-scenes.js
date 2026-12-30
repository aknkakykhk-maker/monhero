// 「横画面にする」で回せる画面の一覧と、その開き方(rhythm-rotated-screens-check.js が使う)。
//
// 新しい画面・窓を足したら、ここに場面を1つ足し、covers にその目印を書く。
//   covers … 'state:RHYTHM_○○'(60-app.jsx の gameState)/ 'step:○○'(マルチの段)/ 'dungeon:○○'(ダンジョンの画面)/ 'win:data-○○'(窓の目印)
// 開けない理由がある物は NOT_OPENED に、理由つきで書く(検査は「一覧に無い」を NG にする)。
'use strict';
const DUNGEON = require('./rhythm-dungeon-wide-walk');

const MASU = () => {
  if (localStorage.getItem('__rot_masu')) return;
  localStorage.setItem('__rot_masu', '1');
  const sp = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Ham', 'Kyubi', 'Jack'];
  localStorage.setItem('mh_masu_mons', JSON.stringify(Array.from({ length: 16 }, (_, i) => ({ id: `rot-${i}`, baseId: sp[i % sp.length], name: `けんさ${i}`, colors: [null, null, null], createdAt: i + 1 }))));
  localStorage.setItem('mh_rhythm_tutorial_seen_v1', 'true');
};

// 場面を開く手の道具
const kit = (s) => {
  const p = s.page;
  const t = {
    s, p,
    has: (sel) => p.evaluate((q) => [...document.querySelectorAll(q)].some((e) => e.getClientRects().length > 0), sel),
    wait: (sel, ms = 12000) => p.waitForSelector(sel, { timeout: ms }).then(() => true, () => false),
    // 押す(見た目の位置ではなく、その物に click を送る。押せるかどうかは measure が別に見る)
    tap: async (sel, { nth = 0, ms = 700 } = {}) => {
      const ok = await p.evaluate(([q, n]) => { const l = [...document.querySelectorAll(q)].filter((e) => !e.disabled && e.getClientRects().length); const e = n < 0 ? l[l.length + n] : l[n]; if (e) e.click(); return !!e; }, [sel, nth]);
      await s.wait(ms); return ok;
    },
    text: async (re, ms = 700) => {
      const ok = await p.evaluate((src) => { const r = new RegExp(src); const l = [...document.querySelectorAll('button,[role="button"]')].filter((e) => !e.disabled && e.getClientRects().length && r.test((e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim())); const e = l[l.length - 1]; if (e) e.click(); return !!e; }, re.source);
      await s.wait(ms); return ok;
    },
    rotate: async () => {
      if (!(await p.evaluate(() => RHYTHM_VIEW_ROTATION.active()))) { await t.tap('[data-rhythm-orientation-toggle]', { ms: 100 }); await p.waitForFunction(() => RHYTHM_VIEW_ROTATION.active(), null, { timeout: 5000 }).catch(() => {}); await s.wait(350); }
      await p.evaluate(() => { const n = document.querySelector('[data-rhythm-orientation-note]'); if (n) n.click(); }); await s.wait(120);
    },
    // モード選びへ戻る。戻る・閉じるを押して戻れなければ、起動からやり直す
    mode: async () => {
      for (let i = 0; i < 5; i++) {
        const st = await p.evaluate(() => {
          const m = document.querySelector('[data-rhythm-mode-select]'); if (!m) return false;
          const h = m.querySelector('[data-rhythm-mode-options]'); if (!h) return false;
          h.scrollIntoView({ block: 'center' }); const r = h.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!e && h.contains(e);
        });
        if (st) { await t.rotate(); return true; }
        if (await t.has('[data-rhythm-play-area]')) break;
        if (!(await t.text(/^(← ?.*|戻る|もどる|閉じる|とじる|✕|×|.*を閉じる|キャンセル|保存しない.*|スキップ|OK|確認)$/, 450))) break;
      }
      await s.boot();
      await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.innerText || '').trim() === 'モンヒロビート'); if (b) b.click(); });
      if (!(await t.wait('[data-rhythm-mode-select]', 20000))) return false;
      await s.wait(500); await s.dismissOverlays(8); await t.rotate();
      return true;
    },
    songs: async () => { if (await t.has('[data-rhythm-song-select]') && !(await t.has('[role="dialog"]'))) return true; await t.mode(); await t.tap('[data-rhythm-mode-solo]', { ms: 900 }); await s.dismissOverlays(5); await t.text(/^この案内を閉じる$/, 200); return t.has('[data-rhythm-song-select]'); },
  };
  return t;
};

const SOLO = [
  { id: 'モード選び', covers: ['state:RHYTHM_MODE_SELECT'], go: async (t) => t.mode() },
  // 練習中の助手は時刻で居たり居なかったりするので、必ず3人居る形を作って見る(舞台の顔が「ソロライブ」の真ん中に乗っていた・2026-12-23)
  { id: 'モード選び(練習中の助手が居る)', covers: [], go: async (t) => {
    await t.mode();
    await t.p.evaluate(() => { const life = ASSISTANT_LIFE_STORE.state.life, ids = ['mua', 'kiki', 'momosuke']; if (!life || !Array.isArray(life.groups)) return;
      life.groups = life.groups.map((g) => ({ ...g, ids: g.ids.filter((id) => !ids.includes(id)) })).filter((g) => g.ids.length);
      if (life.solo && typeof life.solo === 'object') ids.forEach((id) => delete life.solo[id]);
      life.groups.push({ ids, doing: 'practice', place: 'beat' }); });
    // 居る人の読み直しは60秒ごとなので、窓を1つ開け閉めして描き直させる
    await t.tap('[data-beat-rank-open]'); await t.mode(); return t.has('[data-rhythm-beat-visitors]'); } },
  { id: 'ビートランクの窓', covers: ['win:data-player-rank-detail'], go: async (t) => { await t.mode(); return t.tap('[data-beat-rank-open]'); } },
  { id: '記録(みんなで対戦)', covers: ['state:RHYTHM_HISTORY'], go: async (t) => { await t.mode(); return t.tap('[data-rhythm-mode-record]'); } },
  { id: 'ビートLv', covers: ['state:RHYTHM_MASU_BEAT'], go: async (t) => { await t.mode(); return t.tap('[data-rhythm-mode-buddy]', { ms: 1200 }); } },
  { id: 'マスモン設定', covers: ['state:RHYTHM_DEMO_MONSTERS'], go: async (t) => { await t.mode(); return t.tap('[data-rhythm-demo-monsters]', { ms: 1200 }); } },
  { id: 'マスモン設定 → 選ぶ', covers: [], go: async (t) => t.text(/^1番目/) },
  { id: '遊びかた', covers: ['state:RHYTHM_DEMO_HELP'], go: async (t) => { await t.mode(); return t.tap('[data-rhythm-demo-help]', { ms: 900 }); } },
  { id: 'ノーツ図鑑', covers: ['state:RHYTHM_NOTE_DEX'], go: async (t) => t.text(/ノーツ図鑑/, 900) },
  { id: 'ランキング(全国)', covers: ['state:RHYTHM_RANKING'], go: async (t) => { await t.mode(); return t.tap('[data-rhythm-mode-ranking]', { ms: 1200 }); } },
  { id: 'ランキング(週間)', covers: [], go: async (t) => t.tap('[data-rhythm-ranking-tab="weekly"]', { ms: 900 }) },
  { id: 'ランキング(イベント)', covers: [], go: async (t) => t.tap('[data-rhythm-ranking-tab="event"]', { ms: 900 }) },
  { id: 'イベント詳細の窓', covers: ['win:data-rhythm-event-detail'], go: async (t) => { await t.tap('[data-rhythm-event-detail-open]', { ms: 900 }); return t.has('[data-rhythm-event-detail]'); } },
  { id: 'ランキング(マスモン)', covers: [], go: async (t) => { await t.tap('[data-rhythm-event-detail-close]', { ms: 400 }); return t.tap('[data-rhythm-mode-ranking-tab="buddy"]', { ms: 900 }); } },
  { id: 'ランキング(ビートランク)', covers: [], go: async (t) => t.tap('[data-rhythm-mode-ranking-tab="beatRank"]', { ms: 900 }) },
];
const SONG = [
  { id: '曲選び', covers: ['state:RHYTHM_DEMO_HOME'], go: async (t) => t.songs() },
  { id: 'ジャンルの窓', covers: ['win:ジャンル'], go: async (t) => { await t.songs(); return t.tap('[data-rhythm-genre-open]'); } },
  { id: '並べ替えの窓', covers: [], go: async (t) => { await t.tap('[data-rhythm-genre-close]'); await t.songs(); return t.text(/^(入手順|並べ替え|新しい順)/); } },
  { id: 'ジャケットの窓', covers: ['win:data-rhythm-song-art-modal'], go: async (t) => { await t.tap('[data-rhythm-sort-close]'); await t.songs(); return t.tap('[data-rhythm-song-art-open],[data-rhythm-song-detail] [aria-label*="ジャケット"]') && t.wait('[data-rhythm-song-art-modal]', 3000); } },
  { id: 'この曲のランキング', covers: [], go: async (t) => { await t.tap('[data-rhythm-song-art-close]'); await t.songs(); return t.tap('[data-rhythm-demo-ranking]', { ms: 1200 }); } },
  ...[['演奏', 'live'], ['表示', 'view'], ['音', 'sound'], ['軽さ・演出', 'fx']].map(([n], i) => ({ id: `オプション(${n})`, covers: i ? [] : ['state:RHYTHM_OPTIONS'],
    go: async (t) => { if (!i) { await t.mode(); await t.tap('[data-rhythm-mode-options]', { ms: 900 }); }
      if (!(await t.has('[data-rbto]'))) return t.tap('[data-rhythm-options-tab]', { nth: i, ms: 400 });
      // 新しいオプション(42-refresh-f-options.jsx): 最初の画面 → 棚の一覧 → 1つ目の棚の中 → 2つ目の棚の中。戻るは1つ前へ
      if (!i) return t.has('[data-rbto="top"]');
      if (i === 1) return (await t.tap('[data-rbto-more]', { ms: 400 })) && t.has('[data-rbto="shelves"]');
      if (i === 3) await t.tap('[data-rbto] button[aria-label="戻る"]', { ms: 300 });
      return (await t.tap('[data-rbto-shelf]', { nth: i - 2, ms: 400 })) && t.has('[data-rbto-row]'); } })),
  { id: 'オプション(保存しないで戻る)', covers: ['win:data-rhythm-options-leave'], go: async (t) => {
    if (await t.has('[data-rbto]')) { for (let n = 0; n < 2 && !(await t.has('[data-rbto="top"]')); n++) await t.tap('[data-rbto] button[aria-label="戻る"]', { ms: 300 }); await t.tap('[data-rbto-plus]', { ms: 300 }); await t.tap('[data-rbto] button[aria-label="戻る"]', { ms: 300 }); return t.has('[data-rhythm-options-leave]'); }
    await t.tap('[data-rhythm-options-tab]', { nth: 0 }); await t.tap('[data-rhythm-option-nudge]:not([disabled])', { nth: 1, ms: 200 }); await t.tap('[data-rhythm-options-bar] header button', { nth: 0 }); return t.has('[data-rhythm-options-leave]'); } },
];
const PLAY = [
  { id: '演奏中', covers: ['state:RHYTHM_PLAY'], exit: false, go: async (t) => { await t.songs(); await t.tap('[data-rhythm-demo-start]', { ms: 200 }); return t.wait('[data-rhythm-play-area]', 20000); } },
  { id: '一時停止', covers: [], go: async (t) => {
    await t.p.waitForFunction(() => !document.querySelector('[data-rhythm-countdown]') && !/LOADING/.test(document.body.innerText), null, { timeout: 25000 }).catch(() => {});
    for (let i = 0; i < 20 && !(await t.has('[data-rhythm-pause-menu]')); i++) await t.tap('[data-rhythm-pause]', { ms: 400 });
    return t.has('[data-rhythm-pause-menu]'); } },
];

// マルチ: 部屋を作り、助手を呼び、曲えらび・難易度・結果まで進む
const summon = (t) => t.p.evaluate(() => { for (const id of ['erubin', 'kiki', 'momosuke']) { const who = assistantById(id); RHYTHM_MULTI.summon({ masuId: `as:${id}`, assistantId: id, name: who ? who.name : id, level: 1, baseId: '', colors: null }); } });
const step = (t, id, ms = 60000) => t.p.waitForFunction((x) => { const m = document.querySelector('[data-rhythm-multi]'); return m && m.getAttribute('data-rhythm-multi-step') === x; }, id, { timeout: ms }).then(() => true, () => false);
const MULTI = [
  { id: 'フリーマッチの窓', covers: ['state:RHYTHM_MULTI', 'step:rooms'], go: async (t) => { await t.mode(); return t.tap('[data-rhythm-multi-free]', { ms: 900 }); } },
  { id: '観戦(始まるのを待つ所)', covers: ['win:data-rhythm-watch'], go: async (t) => { await t.p.evaluate(() => RHYTHM_WATCH.start('ABCD', { joinable: true, name: 'けんさ' })); await t.s.wait(1200); return t.has('[data-rhythm-watch]'); } },
  { id: 'マルチの待ち合い', covers: ['step:matching'], go: async (t) => { await t.tap('[data-rhythm-watch-close]', { ms: 600 }); if (!(await t.has('[data-rhythm-multi-free-create]'))) await t.tap('[data-rhythm-multi-free]', { ms: 900 }); await t.tap('[data-rhythm-multi-free-create]', { ms: 300 }); if (!(await step(t, 'matching', 20000))) return false; await t.s.wait(900); return true; } },
  { id: 'マルチのメンバーを呼ぶ窓', covers: [], go: async (t) => { const ok = await t.tap('[data-rhythm-buddy-open]', { nth: -1, ms: 900 }); return ok; } },
  { id: 'マルチの助手を呼ぶ窓', covers: [], go: async (t) => { const ok = await t.tap('[data-rhythm-buddy-tab="assistant"]', { ms: 700 }); await t.tap('[data-rhythm-assist-guide-close]', { ms: 300 }); return ok; } },
  { id: 'マルチのチャット', covers: [], go: async (t) => { await t.text(/^(閉じる|とじる|✕|×|← ?戻る|戻る)$/, 600); return t.tap('[data-rhythm-multi-chat-open]', { ms: 900 }); } },
  { id: 'マルチの曲選び', covers: ['step:select'], go: async (t) => { await t.tap('[data-rhythm-multi-chat-close]', { ms: 500 }); await summon(t); await t.s.wait(2200); await t.tap('[data-rhythm-multi-confirm]', { ms: 300 }); if (!(await step(t, 'select', 20000))) return false; await t.s.wait(900); return true; } },
  { id: 'マルチの難易度選び', covers: ['step:ready'], go: async (t) => { await t.tap('[data-rhythm-multi-omakase]', { ms: 300 }); if (!(await step(t, 'ready', 60000))) return false; await t.s.wait(700); return true; } },
  { id: 'マルチの結果', covers: ['step:result'], go: async (t) => {
    await t.tap('[data-rhythm-multi-ready]', { ms: 300 });
    if (!(await t.wait('[data-rhythm-play-area]', 60000))) return false;
    await t.p.evaluate(() => { const v = RHYTHM_MULTI.view(); RHYTHM_MULTI.reportResult(v.room.round, { score: 987654, cleared: true, fullCombo: true, maxCombo: 431, judgments: { MARVELOUS: 400, EXCELLENT: 25, GREAT: 6, GOOD: 0, BAD: 0, MISS: 0 }, fast: 12, slow: 7 }, false, { diffId: 'HARD' }); });
    for (let i = 0; i < 12 && (await t.has('[data-rhythm-play-area]')); i++) { await t.tap('[data-rhythm-pause]', { ms: 500 }); await t.tap('[data-rhythm-pause-exit]', { ms: 700 }); }
    if (!(await step(t, 'result', 40000))) return false; await t.s.wait(3000); return true; } },
];

// ビートクエスト(未公開。公開の印は触らず、体験版の鍵で開く)
const QUEST_INIT = () => {
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  if (!localStorage.getItem('mh_beat_quest_open_starter_v2')) localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }));
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly', 'tech-wpn'] }));
};
const QUEST = [
  { id: 'クエストのお話', covers: [], go: async (t) => { await t.mode(); await t.tap('[data-rhythm-mode-hub]', { ms: 1800 }); if (await t.wait('[data-beat-quest-opening-go]', 12000)) await t.tap('[data-beat-quest-opening-go]', { ms: 1800 }); return t.wait('[data-beat-quest]', 12000); } },
  { id: 'クエストの戦い', covers: ['state:RHYTHM_QUEST'], go: async (t) => { for (let i = 0; i < 5 && !(await t.has('[data-beat-quest-battle]')); i++) { if (!(await t.text(/^(スキップ|飛ばす)$/, 900))) await t.text(/^(次へ|はい|OK|はじめる.*|.*はじめる)$/, 900); } /* 敵の登場の場面が上に載っている間は戦いの画面ではないので、終わるまで待つ */ for (let i = 0; i < 40 && await t.has('[data-beat-quest-cut]'); i++) await t.s.wait(300); await t.s.wait(900); return await t.has('[data-beat-quest-battle]') && !(await t.has('[data-beat-quest-cut]')); } },
  { id: 'クエストの戦いの記録', covers: [], go: async (t) => t.text(/^記録$/) },
];

const GROUPS = [
  { id: 'solo', name: 'モード選びと窓・ランキング', init: [MASU], scenes: SOLO },
  { id: 'song', name: '曲選び・オプション', init: [MASU], scenes: SONG },
  { id: 'play', name: '演奏中・一時停止', init: [MASU], scenes: PLAY },
  { id: 'multi', name: 'マルチ', init: [MASU], socket: true, scenes: MULTI },
  { id: 'quest', name: 'ビートクエスト(未公開)', init: [MASU, QUEST_INIT], scenes: QUEST },
  { id: 'dungeon', name: 'ダンジョン', init: [DUNGEON.SEED], covers: ['state:RHYTHM_DUNGEON', ...['entry', 'map', 'choose', 'reveal', 'pick', 'found', 'doors', 'shop', 'ante', 'result', 'gear'].map((x) => `dungeon:${x}`)],
    walk: (s, visit, log) => DUNGEON.walk(s.page, { url: s.pageUrl, rotate: true, visit, log, part: 'dungeon' }) },
  { id: 'endless', name: '無限回廊', init: [DUNGEON.SEED], covers: ['state:RHYTHM_ENDLESS', 'dungeon:ranking'],
    walk: async (s, visit, log) => {
      await DUNGEON.walk(s.page, { url: s.pageUrl, rotate: true, visit, log, part: 'endless' });
      await DUNGEON.openDungeon(s.page, s.pageUrl, true);
      await DUNGEON.click(s.page, '[data-rhythm-dungeon-course="endless"]'); await s.wait(500);
      await kit(s).text(/^ランキング$/);
      if (await DUNGEON.screenIs(s.page, 'ranking')) await visit('16-endless-ranking'); else log('ランキングが開けなかった');
    } },
];
module.exports = { GROUPS, kit };

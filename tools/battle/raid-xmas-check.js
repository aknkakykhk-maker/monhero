// クリスマスのレイドの定義(35-raid-xmas.jsx)と、回数・与ダメージの口(36-raid-xmas-api.jsx)を、偽の fetch で確かめる(通信はしない)。
// つなぎ目の正本: docs/progress/event-xmas-2026/BUILD.md
//
// 見るもの
//   ① 定義: イベントid・期間・保存キー・入口3つ・段階5つずつ・開始時刻が 17-release の RAID_XMAS_START_AT と同じ
//   ② 回数: 期間外は使えない・1日3回・使ったら mh_raid_xmas_v1 に書く・ジャックのキーには書かない
//   ③ ダメージ: raid_xmas_2026 で source 付きで送る・共有ライフの残りで倒したかを決める・倒したら次が開く
//   ④ card: 端末の再送待ちで battle に化けない・SQL の前(制約で 400)は再送待ちに残す
//   ⑤ デバッグ: デバッグのidで送り、端末の記録に書かない
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const P = 'monster-hero/src/parts/';
const src = ['35-raid-jack.jsx', '35-raid-xmas.jsx', '36-raid-jack-api.jsx', '36-raid-xmas-api.jsx'].map((f) => read(P + f)).join('\n');

const make = (nowIso) => {
  const calls = [];
  const store = {};
  let responder = () => ({ ok: true, status: 201, body: '' });
  const RealDate = Date;
  const fixed = RealDate.parse(nowIso);
  class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(fixed); } static now() { return fixed; } }
  const ctx = {
    console, Object, Number, Math, Array, JSON, String, Boolean, Date: FakeDate, isNaN, Promise, Set, encodeURIComponent,
    setTimeout: (f, ms) => { if (!(ms >= 4000)) f(); return 0; }, clearTimeout, AbortController, RegExp, Error,   // 再試行の待ちは飛ばし、取得を打ち切る待ち(4秒以上)は起こさない
    ensureBreederId: async () => 'breeder-aaaa1111',
    SUPABASE_URL: 'https://example.supabase.co', SB_HEADERS: { apikey: 'k' }, BUILD_DATE: '2026-11-26 12:00',
    _isMissingTableError: (status) => status === 404,
    storeGet: async (k, d) => (k in store ? JSON.parse(JSON.stringify(store[k])) : d),
    storeSet: async (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); return true; },
    createBattleEnemy: () => null,
    fetch: async (url, init) => {
      calls.push({ url, init });
      const r = responder(url, init);
      return { ok: r.ok, status: r.status, text: async () => r.body, headers: { get: () => null } };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(`${src}\nthis.o={story:{XMAS_STORY_CHAPTERS,XMAS_STORY_CAST,xmasStoryStatusOf,xmasStoryNormalize,xmasStoryCastAt,xmasStoryMarkSeen,xmasStoryMarkCleared},RAID_XMAS_EVENT,RAID_XMAS_SOURCES,RAID_XMAS_A_TIERS,RAID_XMAS_B_TIERS,RAID_XMAS_STORY_IDS,raidXmasWindowAt,raidXmasUseTry,raidXmasFlushStoredPending,raidXmasAddDamage,raidXmasLoadState,raidXmasSetDebug,raidXmasStoryCandidates,raidJackNormalizePending,sbSendRaidJackHit,RAID_XMAS_SKILL_NAMES,RAID_JACK_SKILL_NAMES,xmasBattleBonusRateAt,raidJackCollectDueRewards,raidXmasRewardRules,raidXmasGiftId,RAID_JACK_A_TIERS,RAID_XMAS_BATTLE_TIER_MULTS,RAID_XMAS_CHAIN,raidXmasIsChainEnemy,raidXmasBattleTierMult,raidXmasBattleDamageMult,raidXmasChainStep,raidXmasChainInitial};`, ctx);
  return { o: ctx.o, calls, store, setResponder: (f) => { responder = f; } };
};
const OPEN = '2026-12-01T12:00:00+09:00';
const totalsBody = (a1) => JSON.stringify([{ kind: 'a', tier: 1, total_damage: a1, player_count: 3, any_defeated: false }]);

(async () => {
  // ① 定義
  {
    const t = make(OPEN);
    const E = t.o.RAID_XMAS_EVENT;
    check('イベントidは raid_xmas_2026・デバッグは raid_xmas_debug', E.id === 'raid_xmas_2026' && E.debugId === 'raid_xmas_debug');
    check('期間は 2026-11-28 10:00〜2026-12-31 4:00(JST)', E.startAt === '2026-11-28T10:00:00+09:00' && E.endAt === '2026-12-31T04:00:00+09:00');
    check('保存キーは新しい mh_raid_xmas_v1', E.storageKey === 'mh_raid_xmas_v1');
    check('入口は battle / rhythm / card', JSON.stringify(t.o.RAID_XMAS_SOURCES) === '["battle","rhythm","card"]');
    check('段階は A・B とも5つ', t.o.RAID_XMAS_A_TIERS.length === 5 && t.o.RAID_XMAS_B_TIERS.length === 5);
    check('期間の判定', t.o.raidXmasWindowAt(Date.parse('2026-11-28T09:59:59+09:00')) === 'before' && t.o.raidXmasWindowAt(Date.parse('2026-11-28T10:00:00+09:00')) === 'open' && t.o.raidXmasWindowAt(Date.parse('2026-12-31T04:00:00+09:00')) === 'after');
    const rel = read(P + '17-release-changelog-login-missions.jsx');
    const m = rel.match(/const RAID_XMAS_START_AT = '([^']+)'/);
    check('17-release の RAID_XMAS_START_AT と開始時刻が同じ', !!m && m[1] === E.startAt, m ? m[1] : 'なし');
    check('RELEASE_FLAGS.raidXmas は開始時刻で開く getter', /get raidXmas\(\) \{ try \{ return Date\.now\(\) >= Date\.parse\(RAID_XMAS_START_AT\)/.test(rel));
    check('お話のidは raid_xmas_ で始まる8本', t.o.RAID_XMAS_STORY_IDS.length === 8 && t.o.RAID_XMAS_STORY_IDS.every((id) => /^raid_xmas_/.test(id)));
    const cand = t.o.raidXmasStoryCandidates({ a: { 1: { total: t.o.RAID_XMAS_A_TIERS[0].hp } } }, Date.parse(OPEN));
    check('段階1を倒すと2本目のお話が候補に出る', JSON.stringify(cand) === '["raid_xmas_story_2"]', JSON.stringify(cand));
  }
  // ② 回数
  {
    const before = make('2026-11-28T09:00:00+09:00');
    check('開始前は回数を使えない', (await before.o.raidXmasUseTry()).ok === false);
    const t = make(OPEN);
    const r = [];
    for (let i = 0; i < 4; i++) r.push(await t.o.raidXmasUseTry());
    check('1日3回まで', r.slice(0, 3).every((x) => x.ok && /^[0-9A-Za-z_-]{8,64}$/.test(x.hitId) && x.eventId === 'raid_xmas_2026') && r[3].ok === false);
    check('使った数は mh_raid_xmas_v1 に入る', t.store.mh_raid_xmas_v1 && t.store.mh_raid_xmas_v1.a.used === 3);
    check('ジャックのキーには書かない', !('mh_raid_jack_v1' in t.store) && Object.keys(t.store).every((k) => k === 'mh_raid_xmas_v1'));
  }
  // ③ ダメージ
  {
    const t = make(OPEN);
    const hp = t.o.RAID_XMAS_A_TIERS[0].hp;
    t.setResponder((url) => (/raid_jack_tier_totals/.test(url) ? { ok: true, status: 200, body: totalsBody(hp - 1000) } : { ok: true, status: 201, body: '' }));
    const tr = await t.o.raidXmasUseTry();
    const res = await t.o.raidXmasAddDamage({ source: 'card', kind: 'a', tierIndex: 0, damage: 1500, hitId: tr.hitId, eventId: tr.eventId, detail: { won: true } });
    const post = t.calls.find((c) => c.init && c.init.method === 'POST');
    const row = post ? JSON.parse(post.init.body) : {};
    check('raid_xmas_2026・source card で送る', row.event_id === 'raid_xmas_2026' && row.source === 'card' && row.tier === 1 && row.damage === 1500 && row.hit_id === tr.hitId, JSON.stringify(row));
    check('残り1,000に1,500で倒した扱い・次が開く', res.outcome === 'sent' && res.defeated === true && res.opened === true && res.lifeBefore === 1000 && res.lifeLeft === 0, JSON.stringify(res));
    check('倒した段階は端末に入る', t.store.mh_raid_xmas_v1.a.defeated.includes('a1'));
    const t2 = make(OPEN);
    t2.setResponder((url) => (/raid_jack_tier_totals/.test(url) ? { ok: true, status: 200, body: totalsBody(0) } : { ok: true, status: 201, body: '' }));
    const small = await t2.o.raidXmasAddDamage({ source: 'rhythm', kind: 'a', tierIndex: 0, damage: 10, hitId: 'rjtest0001' });
    check('残りに届かなければ倒していない', small.defeated === false && small.opened === false && small.outcome === 'sent');
    const bad = await t2.o.raidXmasAddDamage({ source: 'card', kind: 'b', tierIndex: 0, damage: 10, hitId: 'rjtest0002' });
    check('グランドスラムにカードは入れない', bad.outcome === 'invalid');
    const zero = await t2.o.raidXmasAddDamage({ source: 'rhythm', kind: 'a', tierIndex: 0, damage: 0, hitId: 'rjtest0003' });
    check('0ダメージは送らない', zero.outcome === 'sent' && !t2.calls.some((c) => c.init && c.init.body && /rjtest0003/.test(c.init.body)));
  }
  // ③-2 送る前に端末へ残す(2026-12-22 総点検 81番)。送っている途中で閉じても消えない
  {
    const t = make(OPEN), hp = t.o.RAID_XMAS_A_TIERS[0].hp;
    let atSend = null;
    t.setResponder((url, init) => {
      if (/raid_jack_tier_totals/.test(url)) return { ok: true, status: 200, body: totalsBody(hp - 1000) };
      if (init && init.method === 'POST' && /raid_jack_hits/.test(url) && !atSend) {
        atSend = JSON.parse(JSON.stringify(t.store.mh_raid_xmas_v1 || null));
        t.store.mh_raid_xmas_v1.a.used = 2;   // 送っている間に、ほかの画面が回数を書いた
      }
      return { ok: true, status: 201, body: '' };
    });
    const r = await t.o.raidXmasAddDamage({ source: 'battle', kind: 'a', tierIndex: 0, damage: 5000, hitId: 'rjkeep0001', defeated: true });
    check('送る前に、再送待ちと倒した印が端末に残っている', !!atSend && atSend.pending.some((p) => p.hitId === 'rjkeep0001' && p.damage === 5000) && atSend.a.defeated.length === 1, JSON.stringify(atSend && atSend.pending));
    check('送れたら再送待ちから外す', r.outcome === 'sent' && t.store.mh_raid_xmas_v1.pending.length === 0);
    check('送っている間に変わった回数を巻き戻さない', t.store.mh_raid_xmas_v1.a.used === 2, String(t.store.mh_raid_xmas_v1.a.used));
  }
  // ③-3 再送が長引いている間に終わった戦いの1件は、再送が済んでも消えない(ミハリ2の指摘)
  {
    const t = make(OPEN);
    const p = (id) => ({ hitId: id, kind: 'a', tier: 1, damage: 10, defeated: false, source: 'battle' });
    t.store.mh_raid_xmas_v1 = { pending: [p('rjold00001'), p('rjold00002')] };
    t.setResponder((url, init) => {
      if (!(init && init.method === 'POST')) return { ok: true, status: 200, body: '[]' };
      const id = JSON.parse(init.body).hit_id;
      const s = t.store.mh_raid_xmas_v1; if (!s.pending.some((x) => x.hitId === 'rjnew00001')) s.pending = [...s.pending, p('rjnew00001')];
      return id === 'rjold00002' ? { ok: false, status: 503, body: '' } : { ok: true, status: 201, body: '' };
    });
    const sent = await t.o.raidXmasFlushStoredPending('breeder-aaaa1111');
    const left = t.store.mh_raid_xmas_v1.pending.map((x) => x.hitId).sort().join();
    check('再送の間に足された1件と、送れなかった1件だけが残る', sent === 1 && left === 'rjnew00001,rjold00002', `${sent}件送れた・残り ${left}`);
  }
  // ④ card の再送待ち
  {
    const t = make(OPEN);
    const p = t.o.raidJackNormalizePending([{ hitId: 'rjcard0001', kind: 'a', tier: 1, damage: 5, source: 'card' }, { hitId: 'rjold00001', kind: 'a', tier: 1, damage: 5 }]);
    check('再送待ちで card は card のまま・印の無い古い行は battle', p[0].source === 'card' && p[1].source === 'battle');
    t.setResponder((url, init) => (init && init.method === 'POST' ? { ok: false, status: 400, body: 'new row violates check constraint "raid_jack_hits_source_check"' } : { ok: true, status: 200, body: '[]' }));
    const res = await t.o.raidXmasAddDamage({ source: 'card', kind: 'a', tierIndex: 0, damage: 99, hitId: 'rjcard0002' });
    const posts = t.calls.filter((c) => c.init && c.init.method === 'POST').map((c) => JSON.parse(c.init.body));
    check('SQL の前は battle として送り直さない', posts.every((r) => r.source === 'card'), JSON.stringify(posts));
    check('SQL の前は再送待ちに card で残る', res.outcome === 'pending' && t.store.mh_raid_xmas_v1.pending.some((x) => x.hitId === 'rjcard0002' && x.source === 'card'));
  }
  // ⑤ デバッグ
  {
    const t = make('2026-11-27T12:00:00+09:00');
    t.o.raidXmasSetDebug({ force: true });
    const tr = await t.o.raidXmasUseTry();
    check('デバッグは開始前でも始められ・デバッグのidになる', tr.ok && tr.eventId === 'raid_xmas_debug');
    await t.o.raidXmasAddDamage({ source: 'battle', kind: 'a', tierIndex: 0, damage: 50, hitId: tr.hitId, eventId: tr.eventId, defeated: true });
    const row = JSON.parse((t.calls.find((c) => c.init && c.init.method === 'POST') || { init: { body: '{}' } }).init.body);
    check('デバッグはデバッグのidで送る', row.event_id === 'raid_xmas_debug');
    check('デバッグは端末の記録に書かない', !('mh_raid_xmas_v1' in t.store));
  }
  // ---- ボスの技の名前(社長決定・r1125-058)。サンタの名前は敵を作るときだけ写す。ジャックの名前は変えない ----
  {
    const t = make('2026-12-01T12:00:00+09:00');
    const x = t.o.RAID_XMAS_SKILL_NAMES, j = t.o.RAID_JACK_SKILL_NAMES;
    check('サンタの技名(正拳・闇 / 瞬黒撃 / 超宝屁 / 超飛び蹴り / 超暗けい / 怪しこの夜 / X’マスプレデター)',
      x.normal === '正拳・闇' && x.special === '瞬黒撃' && x.sweep === '超宝屁' && x.rush === '超飛び蹴り'
      && x.pierce === '超暗けい' && x.roar === '怪しこの夜' && x.allout === 'X\u2019マスプレデター');
    check('ジャックの技名は前のまま', j.normal === 'カボチャ張り手' && j.allout === 'おばけパレード');
    check('クリスマスのボスを作るときにサンタの技名を写す', /const sn = RAID_XMAS_SKILL_NAMES;[\s\S]{0,300}normal: sn\.normal, special: sn\.special,[\s\S]{0,200}sweep: sn\.sweep, rush: sn\.rush, pierce: sn\.pierce, roar: sn\.roar, allout: sn\.allout/.test(read(P + '35-raid-jack.jsx')));
  }
  // ---- 期間中のモンヒロバトルのごほうび1.5倍(r1119-172 期間中のボーナス③) ----
  {
    const t = make('2026-12-01T12:00:00+09:00');
    const r = t.o.xmasBattleBonusRateAt;
    check('ごほうび1.5倍: 開始前は1倍・期間中は1.5倍・終わったら1倍',
      r(Date.parse('2026-11-28T09:59:59+09:00')) === 1 && r(Date.parse('2026-11-28T10:00:00+09:00')) === 1.5
      && r(Date.parse('2026-12-31T03:59:59+09:00')) === 1.5 && r(Date.parse('2026-12-31T04:00:00+09:00')) === 1);
    const app = read(P + '60-app.jsx');
    const body = (name, len = 6000) => { const i = app.indexOf(`const ${name} = `); return i < 0 ? '' : app.slice(i, i + len); };
    const award = body('awardRunRewards', 3000);
    check('ごほうび1.5倍: ランの終わりで経験値とダイヤの倍率に掛ける(スコアには掛けない)',
      /const xmasBonus = xmasBattleBonusRateAt\(Date\.now\(\)\);\s*const goldMult = goldMultBase \* xmasBonus;\s*const xpMult = xpMultBase \* xmasBonus;/.test(award) && !/scoreMult \* xmasBonus|scoreMult\*xmasBonus/.test(award));
    check('ごほうび1.5倍: 倍率の元(runRewardMultipliers)には掛けない(モンヒロビートの周回の報酬に重ならない)', !/xmasBattleBonus/.test(body('runRewardMultipliers', 900)));
    check('ごほうび1.5倍: プロのランぶんの周回数に掛ける', /proQuickLoopsFor\([^;]*\* xmasBattleBonusRateAt\(Date\.now\(\)\)\)/.test(body('awardProRunQuickLoops', 1500)));
    check('ごほうび1.5倍: 結果のまとめの札に🎄の一言', /data-xmas-battle-bonus/.test(read(P + '27-result-widgets.jsx')) && /xmasBonus: xmasBonus > 1 \? xmasBonus : null/.test(award + body('awardRunRewards', 12000)));
  }
  // ---- ひとりで進める物語(イベントページの「物語」タブ・台帳 r1126-006) ----
  {
    const t = make('2026-12-01T12:00:00+09:00');
    const S = t.o.story;
    const C = S.XMAS_STORY_CHAPTERS;
    check('物語: 序章+25話・序章は 11/27 13:00・第1話は開始と同時・第2話は 12/1 4:00・第25話は 12/24 4:00',
      C.length === 26 && C[0].id === 'xs00' && C[0].openAt === '2026-11-27T13:00:00+09:00' && C[1].openAt === '2026-11-28T10:00:00+09:00' && C[2].openAt === '2026-12-01T04:00:00+09:00' && C[25].openAt === '2026-12-24T04:00:00+09:00');
    const now = Date.parse('2026-12-01T12:00:00+09:00');
    const st = (i, p, all) => S.xmasStoryStatusOf(C[i], p, now, all);
    check('物語: 日時の前は locked・前の話がまだなら waiting・開いたら new(序章を読むと第1話)',
      st(3, {}) === 'locked' && st(1, {}) === 'waiting' && st(0, {}) === 'new' && st(1, { cleared: ['xs00'] }) === 'new'
      && st(2, { cleared: ['xs00'] }) === 'waiting' && st(2, { cleared: ['xs00', 'xs01'] }) === 'new' && st(0, { seen: ['xs00'] }) === 'open');
    check('物語: デバッグの強制表示は日時も順番も見ない', st(10, {}, true) === 'new');
    check('物語: 壊れた保存値は既定へ戻す', JSON.stringify(S.xmasStoryNormalize({ cleared: 'x', seen: [1, 'xs01', 'xs01', 'zz'] })) === '{"v":1,"cleared":[],"seen":["xs01"],"rewardClaimed":false}');
    await S.xmasStoryMarkSeen('xs01');
    const r = await S.xmasStoryMarkCleared('xs01');
    check('物語: 読んだ印は新しいキー mh_xmas_story_v1 だけに書く',
      r.ok && Object.keys(t.store).join(',') === 'mh_xmas_story_v1' && t.store.mh_xmas_story_v1.cleared[0] === 'xs01');
    check('物語: 知らない話の印は書かない', (await S.xmasStoryMarkCleared('nope')).ok === false && t.store.mh_xmas_story_v1.cleared.length === 1);
    const a6 = S.xmasStoryCastAt(6), a7 = S.xmasStoryCastAt(7), a16 = S.xmasStoryCastAt(16), a25 = S.xmasStoryCastAt(25);
    check('並び: はじめてだれかがいなくなった第7話から出す(第6話までは出さない)', !a6.shown && a7.shown && a7.newly.join() === 'momosuke');
    check('並び: 帯は10人みんなを数える(第7話 9人/1つ・第16話 6人/3つ・第25話 10人/0つ)',
      a7.left === 9 && a7.emptyBoxes === 1 && a16.left === 6 && a16.emptyBoxes === 3 && a25.left === 10 && a25.emptyBoxes === 0);
    check('並び: 10人', S.XMAS_STORY_CAST.length === 10);
  }
  // ⑨ 報酬の受け取り(r1126-027): 表はジャックと同じ。段階のライフ・期間・題名・ギフトの id・印のキーはクリスマスのもの
  {
    const me = 'breeder-aaaa1111';
    const run = async (a1, rules) => {
      const t = make(OPEN);
      t.setResponder((url) => {
        if (/raid_jack_tier_totals/.test(url)) return { ok: true, status: 200, body: totalsBody(a1) };
        if (/raid_jack_contributions/.test(url) && /breeder_id=eq\./.test(url)) return { ok: true, status: 200, body: JSON.stringify([{ kind: 'a', tier: 1, total_damage: 5000 }]) };
        if (/raid_jack_contributions/.test(url)) return { ok: true, status: 200, body: JSON.stringify([{ breeder_id: me, total_damage: 5000, last_hit_at: '2026-12-01T00:00:00Z' }]) };
        return { ok: true, status: 200, body: '[]' };
      });
      return { t, r: await t.o.raidJackCollectDueRewards({}, me, 'raid_xmas_2026', Date.parse(OPEN), rules ? t.o.raidXmasRewardRules() : null) };
    };
    const jackHp = make(OPEN).o.RAID_JACK_A_TIERS[0].hp;
    const x1 = await run(jackHp, true);
    const ids1 = x1.r.due.map((d) => d.id);
    check('報酬: ジャックの段階1のライフでは、クリスマスの段階1は倒れていない(討伐報酬を出さない)', x1.r.ok && ids1.join() === 'part_a', ids1.join());
    check('報酬: 参加賞の題名はクリスマスのボスの名前', x1.r.due[0] && x1.r.due[0].title.startsWith(x1.t.o.RAID_XMAS_EVENT.name), x1.r.due[0] && x1.r.due[0].title);
    const j1 = await run(jackHp, false);
    check('報酬: 規則を渡さないとジャックのまま(ジャックの動きを変えない)', j1.r.due.map((d) => d.id).includes('clear_a1') && /ジャック/.test(j1.r.due[0].title));
    const x2 = await run(x1.t.o.RAID_XMAS_A_TIERS[0].hp, true);
    const ids2 = x2.r.due.map((d) => d.id);
    check('報酬: クリスマスの段階1のライフに届くと討伐・貢献の報酬', ids2.includes('clear_a1') && ids2.includes('rank_a1') && x2.r.due.find((d) => d.id === 'clear_a1').title.startsWith(x2.t.o.RAID_XMAS_A_TIERS[0].name), ids2.join());
    const x3 = await (async () => { const t = make('2026-11-28T09:00:00+09:00'); return t.o.raidJackCollectDueRewards({}, me, 'raid_xmas_2026', Date.parse('2026-11-28T09:00:00+09:00'), t.o.raidXmasRewardRules()); })();
    check('報酬: 開始前は何も出さない(クリスマスの期間で見る)', x3.ok && x3.due.length === 0);
    const x4 = await (async () => { const t = make(OPEN); t.setResponder((url) => (/raid_jack_tier_totals/.test(url) ? { ok: true, status: 200, body: totalsBody(x1.t.o.RAID_XMAS_A_TIERS[0].hp) } : /breeder_id=eq\./.test(url) ? { ok: true, status: 200, body: JSON.stringify([{ kind: 'a', tier: 1, total_damage: 5000 }]) } : { ok: true, status: 200, body: '[]' })); return t.o.raidJackCollectDueRewards({ claimed: ['part_a', 'clear_a1', 'rank_a1'] }, me, 'raid_xmas_2026', Date.parse(OPEN), t.o.raidXmasRewardRules()); })();
    check('報酬: 受け取り済みの印があれば二度は出さない', x4.ok && x4.due.length === 0, JSON.stringify(x4.due));
    check('報酬: ギフトの id はイベント id から作る(ジャックとぶつからない)', x1.t.o.raidXmasGiftId('part_a') === 'raid_xmas_2026_part_a');
    const app = read(P + '60-app.jsx');
    const m = app.match(/const claimRaidXmasRewards = async \(\) => \{[\s\S]*?\n  \};/);
    const body = m ? m[0] : '';
    check('報酬: App の受け取りは仮のままでない', !!body && !/async \(\) => 0;/.test(body));
    check('報酬: 印はクリスマスのキーに書き、ジャックのキーには触れない', /key:RAID_XMAS_STORAGE_KEY/.test(body) && !/RAID_JACK_STORAGE_KEY|raidJackLoadState|raidJackSaveState/.test(body));
    check('報酬: ギフトと印を同じ取引で保存・ギフトは一度だけ', /saveStoredValuesOrRollback/.test(body) && /grantGiftOnce/.test(body) && /raidXmasGiftId\(entry\.id\)/.test(body) && /raidXmasRewardRules\(\)/.test(body));
    check('報酬: デバッグの強制表示中・公開前は届けない', /RELEASE_FLAGS\.raidXmas !== true \|\| raidJackDebugForce/.test(body));
    check('報酬: HOME で受け取りを確かめる', /raidXmasLastClaimRef\.current = now;\n\s*void claimRaidXmasRewards\(\);/.test(app));
    const rel = read(P + '17-release-changelog-login-missions.jsx');
    check('報酬: ギフト箱の札(raidXmas)', /gift\?\.source === 'raidXmas'\) return \{ label:'レイド報酬'/.test(rel));
  }
  {
    // レイドのお話(raid_xmas_story_*・r1126-026)が、データにあり・開始の印で出し分けられ・HOME の見回りで流れるようにつながっているか
    const app = read('monster-hero/src/parts/60-app.jsx');
    const core = read('monster-hero/src/parts/10-core.jsx');
    const data = read('monster-hero/data/assistants.js');
    const ids = ['raid_xmas_story_1b', 'raid_xmas_story_2', 'raid_xmas_story_3', 'raid_xmas_story_4', 'raid_xmas_story_5', 'raid_xmas_story_6', 'raid_xmas_ending_cleared', 'raid_xmas_ending_notcleared'];
    check('お話: 8本とも EVENT_REPLAYS にあり、公開の印は raidXmas', ids.every((id) => new RegExp(`\\{ id: '${id}'[^\\n]*releaseFlag: 'raidXmas'`).test(data)));
    check('お話: 回想の出し分けの表に raidXmas がある(開始より前は回想にも出ない)', /get raidXmas\(\) \{ return typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS\.raidXmas === true; \}/.test(core));
    check('お話: 見た印を残すお話の一覧に入っている', app.includes('...RAID_JACK_STORY_IDS, ...RAID_XMAS_STORY_IDS,'));
    check('お話: 見回りは開始の印のあとだけ・段階の合計から候補を出す',
      app.includes('if (RELEASE_FLAGS.raidXmas === true) {') && app.includes('raidXmasStoryCandidates(xmasTotals, Date.now())'));
    check('お話: 待ち行列の2つの並び(開催中のビートのイベントがある/ない)の両方に入っている',
      (app.match(/else if \(raidXmasStoryId\) setRhythmEventStoryPending\(prev => prev \|\| raidXmasStoryId\);/g) || []).length === 2);
    check('お話: 回想の見た印の表に入っている', app.includes('RAID_XMAS_STORY_IDS.includes(ev.id)).map(ev => [ev.unlockedKey'));
  }
  {
    // 覚醒サンタの技の見せ方(r1126-075): xmas のときだけ santa の動きへ分かれ、ジャック・ぱんぷきんはそのまま
    const scr = read(P + '71-screen-battle.jsx'); const css = read(P + '70-bootstrap.jsx');
    const app2 = read(P + '60-app.jsx');
    check('技の見せ方: 動きの表を引く名前は raidXmas のとき Santa(ぱんぷきんが先・ほかは id のまま)',
      scr.includes("const tacticsEnemyMotionKey = (enemy) => (!enemy ? null : enemy.raidJackPumpkin ? 'Pumpkin' : enemy.raidXmas ? 'Santa' : enemy.id);")
      && scr.includes("Santa: 'santa',") && scr.includes("Jack: 'jack',") && scr.includes("Pumpkin: 'pumpkin',"));
    check('技の見せ方: 画面・全画面の演出・待ち時間の3か所が同じ名前の引き方を使う',
      scr.includes('(TACTICS_ENEMY_MOTIONS[tacticsEnemyMotionKey(enemy)] || null)') && scr.includes('enemyId={tacticsEnemyMotionKey(enemy)}')
      && app2.includes('isTacticsMode(runMode)&&!ecoBattleView ? tacticsEnemyMotionKey(enemy) : null;'));
    const setOf = (k) => { const m = scr.match(new RegExp(`\\n  ${k}: \\{ idle:[^\\n]*\\n[^\\n]*\\n[^\\n]*\\n[^\\n]*\\} \\},`)); return m ? m[0] : ''; };
    const santa = setOf('santa');
    check('技の見せ方: santa は7つの技(normal/special/sweep/rush/pierce/roar/allout)を全部持つ',
      !!santa && ['normal', 'special', 'sweep', 'rush', 'pierce', 'roar', 'allout'].every((k) => new RegExp(`\\b${k}:\\[`).test(santa)), santa.slice(0, 60));
    check('技の見せ方: ジャックの組み合わせは元のまま', setOf('jack').includes("normal:['swing','arc','🎃','shoot'], sweep:['lunge',null,'👻','shoot'], rush:['flurry','burst','🎃','shoot'], pierce:['spin','slash']")
      && setOf('jack').includes("special:['leap','ring','🍬','rain'], allout:['dash','widebeam','👻','shoot'], roar:['rise','aura','🌙','rise']"));
    check('技の見せ方: santa の当たりの形・締めの飾り・色・枠の大きさがある',
      scr.includes("santa: { impact:'stamp' },") && /\n  santa: +\{ special:\[/.test(scr)
      && css.includes('[data-enemy-motion="santa"] { --em-c:') && css.includes('[data-moo-stage="true"][data-enemy-motion="santa"]')
      && css.includes('.fin-shape--snow {') && css.includes('.fin-shape--gift {'));
    // 絵文字(💨❄️🛷🔔など)は出さない(2026-12-05 社長「超飛び蹴りの足の絵文字ださすぎる」→ エフェクトに替えた・SantaFxLayer)
    check('技の見せ方: 超宝屁はおならの見せ方(後ろを向いて膨らむ toot・ガスの雲。プレゼントは出さない・r1126-075 追記1)',
      santa.includes("sweep:['toot','sparkle',null,'shoot']") && css.includes('@keyframes emToot') && css.includes('[data-em-body="toot"]')
      && /santa && !lite &&[^\n]*skill === 'sweep' && geo\.all\.map\(/.test(scr) && css.includes('@keyframes santaGas'));
    check('技の見せ方: 黒いサンタの技は絵文字を飛ばさない・浮かべない(光の軌跡・衝撃波などは SantaFxLayer)',
      !/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/u.test(santa) && scr.includes('const SantaFxLayer = (') && scr.includes('<SantaFxLayer '));
    // 当たりは技ごとに作り分ける(2026-12-05 社長「最後のひび割れが全部同じだね」)。共通のひび割れ・当たりの印は出さず、全画面の光は弱く短く
    check('技の見せ方: 黒いサンタは共通のひび割れ・当たりの印を出さず、技ごとの当たりを描く(全画面の光は弱く・揺れは技の強さで)',
      scr.includes("isMoo && !santa && !lite && TACTICS_MOO_CRACK_SKILLS.includes(skill)") && scr.includes("{!(santa && !lite) && <i data-impact=")
      && scr.includes("data-moo-flash data-soft={santa ? 'true' : undefined}") && css.includes('@keyframes mooFlashSoft')
      && ['pop', 'swirl', 'haze', 'ring', 'pillar', 'rise', 'cut', 'gap', 'zap'].every((k) => scr.includes(`[data-sfx="${k}"]`))
      && scr.includes('const tacticsEnemyHitShake = ('));
    check('技の見せ方: 技の長さは全員共通の表のまま(サンタ専用の長さを作らない=待ち時間・進行はジャックと同じ)',
      scr.includes("const ms = !motion ? null : motion === 'awakenedMoo' ? TACTICS_MOO_SKILL_MS[skill] : TACTICS_ENEMY_SKILL_MS_DEFAULT[skill];"));
  }
  // ⑦ モンヒロバトルの伸び方(r1129 レイド 追記3・案3「段階の伸び＋連携」)
  {
    const o = make(OPEN).o;
    const A = (t, extra = {}) => ({ id: 'Jack', raidXmas: true, raidJackTier: t, ...extra });
    check('伸び方: 段階の倍率は 1.1 / 1.2 / 1.3 / 1.4 / 1.5・連携は1段 +5%・15段まで(2026-11-30 に抑えた)',
      JSON.stringify(o.RAID_XMAS_BATTLE_TIER_MULTS) === '[1.1,1.2,1.3,1.4,1.5]' && o.RAID_XMAS_CHAIN.perStage === 0.05 && o.RAID_XMAS_CHAIN.max === 15);
    check('伸び方: 黒いサンタのレイドバトル(A)だけに効く(B・ジャック・ふつうの敵は1倍)',
      o.raidXmasBattleTierMult(A('a1')) === 1.1 && o.raidXmasBattleTierMult(A('a5')) === 1.5 && o.raidXmasBattleDamageMult(A('b5'), { stage: 9 }) === 1
      && o.raidXmasBattleDamageMult({ id: 'Jack', raidJackTier: 'a5' }, { stage: 9 }) === 1 && o.raidXmasBattleDamageMult(null, { stage: 9 }) === 1
      && o.raidXmasBattleDamageMult({ id: 'Dino' }, { stage: 15 }) === 1);
    check('伸び方: 最後の段階を倒したあとのサンタ(a5 のまま)も 1.5 倍',
      o.raidXmasBattleTierMult(A('a5', { name: 'サンタ' })) === 1.5);
    check('伸び方: 倍率 = 段階 × (1 + 0.05 × 段)。段は 0〜15 に収める',
      Math.abs(o.raidXmasBattleDamageMult(A('a3'), { stage: 5 }) - 1.3 * 1.25) < 1e-9
      && Math.abs(o.raidXmasBattleDamageMult(A('a2'), { stage: 99 }) - 1.2 * 1.75) < 1e-9
      && o.raidXmasBattleDamageMult(A('a1'), { stage: -3 }) === 1.1 && o.raidXmasBattleDamageMult(A('a1'), null) === 1.1);
    const S = o.raidXmasChainStep;
    const a = (monId, kind) => ({ monId, kind });
    const s1 = S(o.raidXmasChainInitial(), [a('Zan', 'melee'), a('Mia', 'range'), a('Eiki', 'unique')]);
    check('連携: 違う味方・違う種類でつなぐと1段ずつ(最初の1枚は数えない)', s1.stage === 2 && s1.gained === 2 && !s1.broke && s1.last.monId === 'Eiki');
    const s2 = S(s1, [a('Zan', 'teaching')]);
    check('連携: ターンをまたいでも前の攻撃とつなぐ', s2.stage === 3);
    const s3 = S({ stage: 6, last: a('Zan', 'melee') }, [a('Mia', 'melee'), a('Mia', 'range')]);
    check('連携: 味方か種類のどちらかが同じなら、上がらないし下がらない', s3.stage === 6 && !s3.broke);
    const s4 = S({ stage: 7, last: a('Mia', 'range') }, [a('Mia', 'range')]);
    check('連携: 同じ味方が同じ種類の技を続けると半分(切り捨て)', s4.stage === 3 && s4.broke);
    const s5 = S({ stage: 9, last: a('Zan', 'melee') }, [], true);
    check('連携: 味方が倒れると半分・攻撃しないターンは段がそのまま', s5.stage === 4 && s5.halvedByDown && S({ stage: 9, last: a('Zan', 'melee') }, []).stage === 9);
    let c = o.raidXmasChainInitial();
    for (let i = 0; i < 10; i++) c = S(c, [a('Zan', 'melee'), a('Mia', 'range'), a('Eiki', 'unique'), a('Pixie', 'teaching')]);
    check('連携: 15段で止まる', c.stage === 15);
    check('連携: 形のおかしい攻撃(名前・種類なし)は数えない', S({ stage: 2, last: null }, [null, { monId: 'Zan' }, a('', 'melee'), a('Zan', 'melee')]).stage === 2);
    const app3 = read(P + '60-app.jsx'); const scr3 = read(P + '71-screen-battle.jsx');
    check('組み込み: getDmg の最後の掛け算に段階×連携の倍率が入る(予測も実際も同じ getDmg)',
      app3.includes('+dreamPainTakenBonus(dreamPainRef.current))*raidXmasBattleDamageMult(enemy,raidXmasChain));')
      && /extremeDifficulty, enemy, enemyIntent, raidXmasChain\]\);/.test(app3));
    check('組み込み: 段はターンの終わりにだけ動く(時間停止のターンは動かさない)・レイドの始めに 0 へ戻す',
      app3.includes("if(raidJackRunRef.current.ev==='xmas'&&raidJackRunRef.current.kind==='a'&&nextTurn!==turnCount) advanceRaidXmasChain();")
      && app3.includes('setRaidXmasChain({ ...raidXmasChainInitial(), pulse: 0, change: null });'));
    check('組み込み: 戦闘画面に連携の札(data-raid-xmas-chain)を出す', scr3.includes('data-raid-xmas-chain={raidXmasChain.stage}') && app3.includes('raidXmasChain={raidXmasIsChainEnemy(enemy)?'));
    // 2026-12-22: SINGULARITY の 1.7 を足した(社長の決定)。前からある6つの倍率は元のまま
    check('組み込み: ハロウィン(ジャック)の式は変えない(換算・段階の表は元のまま)',
      read(P + '35-raid-jack.jsx').includes("const RAID_JACK_RHYTHM_DIFFICULTY_FACTORS = Object.freeze({ EASY: 0.25, NORMAL: 0.40, HARD: 0.55, EXPERT: 0.75, MASTER: 1.0, HELL: 1.5, SINGULARITY: 1.7 });")
      && !read(P + '35-raid-jack.jsx').includes('raidXmasChain'));
  }
  // 2026-12-22 総点検82番: 報酬を確かめている間に使った回数・買い足し・再送待ちを巻き戻さない(保存する直前に読み直し、受け取りの印だけを足す)
  {
    const app82 = read(P + '60-app.jsx'), i82 = app82.indexOf('const claimRaidXmasRewards = async'), body82 = app82.slice(i82, app82.indexOf('finally { raidXmasClaimingRef.current = false; }', i82));
    const at = (t) => body82.indexOf(t);
    check('報酬の受け取りは、確かめたあとで保存を読み直し、印だけを足す', at('raidJackCollectDueRewards(state') > 0 && at('const latest = await raidXmasLoadState();') > at("storeGet('mh_gifts'") && at('raidJackNormalizeState({ ...latest, claimed:[...latest.claimed') > at('const latest =') && at('before:latest, next:nextState') > 0 && !body82.includes('{ ...state,'));
    check('戦いの結果は、通信を待たずに出してから中身を差しかえる(123番)', /const sending=raidXmasAddDamage\([\s\S]{0,400}?setRaidJackResult\(\{ev:'xmas',hitId:run\.hitId/.test(app82) && /const res=await sending;\s*patchResult\(/.test(app82));
  }
  console.log(failed ? `\nNG ${failed} 件` : '\nOK: クリスマスのレイドの定義と回数・与ダメージの口');
  process.exit(failed ? 1 : 0);
})();

// ── ビートクエスト: 周回の画面と動かす所(社長 12/24・r1223-410〜413「これでいい」) ──
// クエストバトル(話の画面・戦いの下の板)・オート・演出の3段・作る・共有経験値を分ける。計算は 39-beat-quest-auto.jsx、保存は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE
// ── 技の演出の3段(新しいキー)。演奏もオートも同じ1つの設定。壊れていれば「ふつう」 ──
const BEAT_QUEST_PLAY_KEY = 'mh_beat_quest_play_v1'; // { v:1, fx:'full'|'short'|'none' }
const BEAT_QUEST_FX_MODES = Object.freeze([['full', 'ふつう'], ['short', '短く'], ['none', 'なし']]);
const beatQuestPlayOf = (raw) => ({ fx: raw && BEAT_QUEST_FX_MODES.some(([id]) => id === raw.fx) ? raw.fx : 'full' });
const BEAT_QUEST_PLAY = { fx: '', raw: null };
const beatQuestFxMode = () => {
  if (!BEAT_QUEST_PLAY.fx) { let raw = null; try { raw = JSON.parse(window.localStorage.getItem(BEAT_QUEST_PLAY_KEY)); } catch (_) { raw = null; } BEAT_QUEST_PLAY.raw = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; BEAT_QUEST_PLAY.fx = beatQuestPlayOf(raw).fx; }
  return BEAT_QUEST_PLAY.fx;
};
const beatQuestFxNext = () => {
  const at = BEAT_QUEST_FX_MODES.findIndex(([id]) => id === beatQuestFxMode()), fx = BEAT_QUEST_FX_MODES[(at + 1) % BEAT_QUEST_FX_MODES.length][0];
  BEAT_QUEST_PLAY.fx = fx; BEAT_QUEST_PLAY.raw = { ...BEAT_QUEST_PLAY.raw, v: 1, fx }; void Promise.resolve(storeSet(BEAT_QUEST_PLAY_KEY, BEAT_QUEST_PLAY.raw, false)).catch(() => false); return fx;
};
// ── ずっとオート(保存しない)。クエストバトルの1回の中だけ効く。loop … 灯っているか / boss … オートで挑むと決めた回の seed ──
const BEAT_QUEST_AUTO = { loop: false, boss: 0 };
const beatQuestAutoStop = () => { BEAT_QUEST_AUTO.loop = false; BEAT_QUEST_AUTO.boss = 0; };
const beatQuestLapOn = (s = BEAT_QUEST_STORE.get()) => !beatQuestNoGear() && beatQuestArmsOn(s);

// 押した時と同じ成績で見積もる。回復・応援だけの武器は、ダメージ0の代わりに効果を出す。
const beatQuestAutoPreview = (b, m, t) => {
  if (t.help) {
    const role = beatQuestTechRole(t);
    if (role?.lastStand) return ['致死回避', '1回'];
    for (const [id, name] of [['heal', '回復'], ['regen', '継続回復'], ['cover', 'かばう'], ['defUp', '軽減'], ['wall', '次を軽減'], ['teamGuts', 'ガッツ'], ['atkUp', '攻撃']]) {
      if (!role || !role[id]) continue;
      const v = beatQuestArmFxNow(b, m, t, id, BEAT_QUEST_LAP.autoRate);
      return [name, id === 'teamGuts' ? `+${Math.round(v)}` : `${id === 'atkUp' ? '+' : ''}${Math.round(v * 100)}%`];
    }
    return [role && role.revive ? '復活' : '応援', ''];
  }
  const hit = beatQuestAutoTurn(b, t.id).log[b.log.length];
  if (!hit || !Number.isFinite(hit.v)) return [];
  if (hit.k === 'heal') {
    const name = { heal: '回復', mend: '回復', guts: 'ガッツ', cheer: '攻撃', guard: '防御', wind: '先手' }[hit.sup];
    return [name || '応援', `+${hit.v}${hit.sup === 'cheer' || hit.sup === 'guard' ? '%' : ''}`];
  }
  return ['ダメージ', hit.v.toLocaleString()];
};

// ── 動かす所 ──
const beatQuestLapSeed = () => (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
// クエストバトルを始める。終えた話だけ。前の戦いが残っていれば始めない(結果を閉じてから)
const beatQuestLapBegin = async (no, tier = 2, matTarget = '') => {
  const store = BEAT_QUEST_STORE, p = await beatQuestStoryLoad(), boss = beatQuestStoryBossOf(no), at = beatQuestStoryAt(no); if (store !== BEAT_QUEST_STORE || !p || !boss || !p.cleared.includes(no)) return false;
  if (matTarget && !beatQuestRockLapOpen(no, matTarget, p)) return false;
  beatQuestAutoStop();
  return beatQuestCut({ quick: true }, () => beatQuestSure((said) => BEAT_QUEST_STORE.update((s) => said(s.battle && (!s.battle.over || (s.battle.run && s.battle.run.drop && s.battle.run.drop.length && !s.battle.run.dropTaken)) || !beatQuestLapOn(s) ? null
    : { battle: start(s), last: null }))));
  function start(s) {
    const battle = beatQuestLapStart({ party: beatQuestFieldParty(s.party, s.starter), equip: beatQuestEquipOf(s, true), boss, no, ch: at ? at.ch.chapter : 1, seed: beatQuestLapSeed(), tier, matTarget });
    return typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON ? beatQuestItemDepart(s, battle) : battle;
  }
};
// 勝った後の次の1戦
const beatQuestLapGo = () => BEAT_QUEST_STORE.update((s) => {
  const b = s.battle; if (!b) return null; const next = beatQuestLapNext(b, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, true)); return next === b ? null : { battle: next, last: null };
});
// 物語・修行・無限回廊(r1226-715)は、味方が選んだ技だけ。第1話の初回の案内中は選べない。
const beatQuestAutoOneOn = (b) => {
  const run = b && b.run, now = beatQuestTurnNow(b);
  return !!(run && now && (run.lap || (now.who === 'ally' && (run.story || run.train) && !beatQuestLessonFight(run))));
};
// 自動で技を選ぶ・敵の番を進めるのは周回だけ。保存待ちに番が変わったら打たない。
const beatQuestAutoDo = async (techId = '', expected = null) => {
  let skip = false;
  const ok = await BEAT_QUEST_STORE.update((s) => {
    const b = s.battle;
    if ((expected && b !== expected) || !beatQuestAutoOneOn(b)) { skip = true; return null; }
    if (!b.run.lap) {
      const m = b.members[beatQuestTurnNow(b).i], t = m.techs.includes(techId) && beatQuestTechById(m.sp, techId, m);
      if (!t || beatQuestTechLocked(b, m, t) || beatQuestTechCost(t) > (m.guts ?? beatQuestGutsMaxOf(m))) { skip = true; return null; }
    }
    return beatQuestTurnResolve(s, beatQuestRunSettle(beatQuestTripAuto(beatQuestAutoTurn(s.battle, techId))));
  });
  beatQuestTurnNote(!skip && !ok); if (ok) beatQuestTurnAfter(); return ok; // 保存できた時だけ「打てた」と答える(ずっとオートはここで止まる)
};
const beatQuestUid = () => `a${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
const beatQuestCraftGo = async (form, rarity, port = 0) => {
  const store = BEAT_QUEST_STORE; if (!beatQuestCraftOpen(await beatQuestStoryLoad(), rarity) || store !== BEAT_QUEST_STORE) return '';
  const uid = beatQuestUid(), ok = await BEAT_QUEST_STORE.update((s) => (s.battle && !s.battle.over ? null : port ? beatQuestPortCraft(s, port, uid) : beatQuestCraft(s, form, rarity, uid))); return ok ? uid : '';
};
const beatQuestUqGo = async (id) => {
  const store=BEAT_QUEST_STORE; if (!beatQuestUqOpen(await beatQuestStoryLoad()) || store!==BEAT_QUEST_STORE) return '';
  const uid = beatQuestUid(), ok = await BEAT_QUEST_STORE.update((s) => (s.battle && !s.battle.over ? null : beatQuestUqCraft(s, id, uid))); return ok ? uid : '';
};
const beatQuestLootFuseGo = (uid) => beatQuestArmGrow('dup', (s) => { const r = beatQuestFuseByLoot(s, uid); return r ? { ...r, forge: { uid, result: 'dup', n: ((s.forge && s.forge.n) || 0) + 1 } } : null; });
const beatQuestSharedGo = (key, to) => BEAT_QUEST_STORE.update((s) => {
  if (!s.farmOk || (s.battle && !s.battle.over)) return null;
  const r = beatQuestSharedGive(s.party, s.farm, key, to, beatQuestFieldParty(s.party, s.starter).members); return r ? { party: r.party, farm: r.farm } : null;
});
// 初めて終えた話の修行チケット。話を終えた時と、地図を開いた時に確かめる(渡した印で1回だけ)
const beatQuestTicketCheck = (story) => BEAT_QUEST_STORE.update((s) => { if (!s.farmOk || !story) return null; const farm = beatQuestTicketGift(s.farm, story.cleared); return farm === s.farm ? null : { farm }; });
// ビートラッシュの曲を最後まで終えた時に呼ぶ(39-beat-quest-rush.jsx)。{ got, shard, mats, ticket, exp, common 共有経験値, fade 経験値の減り, best } か、保存できなければ null
//   渡し終えた曲(同じ seed)をもう一度呼ぶと、渡さずに、前と同じ中身を返す
const BEAT_QUEST_RUSH_DONE = { seed: 0, out: null };
const beatQuestRushSettle = async ({ no, kills, rate, seed, loot }) => {
  const store=BEAT_QUEST_STORE; if (BEAT_QUEST_RUSH_DONE.out && BEAT_QUEST_RUSH_DONE.seed === seed) return BEAT_QUEST_RUSH_DONE.out;
  let out = null; const at = beatQuestStoryAt(no);
  const ok = await BEAT_QUEST_STORE.update((s) => {
    const field = beatQuestFieldParty(s.party, s.starter).members, fade = beatQuestExpFade({ armed: true, run: { ch: at ? at.ch.chapter : 1 }, members: field.map((m) => ({ lv: beatQuestLevelOf(m.exp).lv })) }, no);
    const r = beatQuestRushLoot(s, { no, kills, rate, seed, chapter: Math.min(at ? at.ch.chapter : 1, Math.ceil(no / 10)), fade, loot }); if (!r) return null; out = r.out; return r.patch;
  });
  if (!ok || store!==BEAT_QUEST_STORE) return null; BEAT_QUEST_RUSH_DONE.seed = seed; BEAT_QUEST_RUSH_DONE.out = out; return out;
};

// ── 見た目 ──
const BQQ_SHARE_CSS = `.mhqg .mhqg-hero .mhg-plate.bqq-share{position:absolute;left:auto;right:8px;top:0;bottom:auto;width:auto;z-index:5;min-height:44px;height:44px;padding:0 10px;font-size:13px;line-height:1.2}.mhqg-hero:has(.bqq-share) .type{visibility:hidden}.mhqg-hero .bqq-share small{display:block;font-size:11px;color:#fde047}`; // 装備の画面の、Lv の札(分ける画面の入口)
const BQQ_CSS = `
.bqq .wp .port-arm{position:relative;background:#413120}
.bqq .wp .port-arm small{position:absolute;bottom:0;left:0;right:0;background:#15100deb;color:#fde047;font-size:11px;font-weight:900;line-height:1.3}
.bqq .shop.port h3{font-size:16px}
.bqq .shop.port>.bql-tx>p{font-size:11px}
.bqq .shop.port>.bql-tx img{width:24px;height:24px;object-fit:contain}
.bqq.lap-port .bd .bqq-h{color:#ffda88;word-break:auto-phrase}
.bqq.lap-port .bd .mhg-plate{font-size:13px}
.bqq-res .fell.free{transform:translateX(-50%);filter:none;bottom:35%;height:50%}
.bqq .bqq-got li.it.port-legend{grid-column:1/-1;background:#382818}
/* 港の伝説は、名前・技と使い手の3行。縦320でも先頭の行を切らない。 */
@container bql (max-height:215px){.mhqg.crf .shop.port.lab[data-beat-quest-lab]>*{--lt:66px}}
@container bql (max-width:340px){.mhqg.crf .shop.port.lab[data-beat-quest-lab]>.bql-tx h3{font-size:13px}}
/* 横の「作る」は22種類。右下の作製ボタンを残し、武器の列だけ左右に送る。 */
.mhqg.bqq.crf .bd .wp.port-wide:not(.uq,.six){display:flex;overflow-x:auto;margin-right:0}
.mhqg.bqq.crf .bd .wp.port-wide:not(.uq,.six) button{height:46px;flex:0 0 46px}
@media (max-width:340px){.bqq .wp .port-arm small{font-size:10px}.bqq.lap-port .d{font-size:11px}}

.bqq-note{position:absolute;z-index:30;left:0;top:17%;width:100%;padding:10px 12px;background:#1f1a12e6;border-block:2px solid #d9b25c;color:#fff4d9;text-align:center;font-size:13px;font-weight:700;line-height:1.3;pointer-events:auto}.bqq-note b{display:block;font-size:24px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums}.bqq-note.foe{border-color:#b65d45}.bqq-note.foe b{color:#ffb3a0}.bqq-note.heal b{color:#a7f3d0}.bqq-note small{font-size:11px}
.bqq-kn{display:flex;gap:4px;align-items:center}
.bqv-camp .bqq-kn .bqv-notes-btn{display:grid;place-content:center;justify-items:center;gap:1px;min-width:50px;line-height:1.15;font-size:11px}
.bqq-kn u{text-decoration:none;font-size:10px;line-height:11px;color:#ebd6b8}.bqq-pip{display:flex;gap:2px}.bqq-pip i{width:10px;height:4px;background:#17120c;border:1px solid #826441}.bqq-pip i.on{background:#fde047;border-color:#fde047}
.bqv-camp .bqq-kn .lamp{grid-auto-flow:column;gap:5px}.bqq-kn .lamp>i{width:12px;height:12px;border-radius:50%;background:#17120c;border:2px solid #826441}.bqq-kn .lamp[aria-pressed=true]>i{background:#fde047;border-color:#fff6c8}
.bqv-camp .bqq-kn .lamp[aria-pressed=true]{border-image-source:url('images/ui/beat-quest-battle/battle-btn-selected.png')}
.bqv-camp .bqv-options.bqq-3{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px}.bqv-camp .bqq-3 .bqq-auto{min-width:68px;font-size:13px}
.bqv-camp .bqq-3 .bqq-auto{line-height:1.12;letter-spacing:0}.bqv-camp .bqq-auto small{display:block;white-space:nowrap;font-size:11px;line-height:1.12;font-variant-numeric:tabular-nums;color:#fde68a}
/* 決定ボタンが狭いときは矢印を省き、長い支援の動作名も板の中に収める */
@container (max-width:150px){
 .bqv-camp .bqv-options.bqq-3 .bqgo b{font-size:min(17px,calc(100cqi / var(--verb-len)))}
 .bqv-camp .bqv-options.bqq-3 .bqgo b i{display:none}
}
/* 低い縦画面では「効果・ためる・攻撃・オート」を同じ段に収める。技の右列は最後の2枠を使う */
@container bqcamp (max-width:440px) and (max-height:745px){
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>.bqv-options.bqq-3){grid-template-columns:44px max(100px,calc(50% - 50px)) minmax(0,1fr) 52px}
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel:has(>.bqv-options.bqq-3) .bqv-techs>.bqv-tech:not(.rest):nth-child(even){grid-column:3/-1} /* 「ガッツをためる」は動かさない。技が3つの番(4番目に来る)だけ決めるボタンと別の段へ落ち、戦場が150pxを切って敵と味方の絵が消えていた */
 .bqv-camp .bqp-main:not(.bqp-wide) .bqv-panel>.bqv-options.bqq-3>.bqq-auto{order:4;grid-column:4;padding:2px;font-size:12px}
}
.bqq-pr{display:grid;grid-template-columns:auto minmax(32px,1fr) auto;gap:10px;align-items:center;padding:8px 12px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;color:#302215;font-size:13px;font-weight:700;white-space:nowrap}
.bqq-pr>b{font-size:16px;font-weight:900}.bqq-pr .seg{display:flex;gap:4px}.bqq-pr .seg i{flex:1;height:12px;border:1px solid #826441}.bqq-pr .seg i.on{background:#b5482f;border-color:#5b2413}.bqv-panel .bqq-pr{gap:8px;padding-inline:8px;grid-template-columns:auto minmax(20px,1fr) auto}.bqv-panel .bqq-pr>b{font-size:14px}.bqv-panel .bqq-pr .day{font-size:11px}.bqv-panel .bqq-pr em{font-size:15px}.bqq .hh .note{display:block;margin-top:2px;font-size:11px;line-height:1.2;font-weight:700}
@media(max-height:340px){.bqv-panel .bqq-pr>b{max-width:4.2em;white-space:normal;line-height:1.2}}
.bqq-pr .day{display:grid;justify-items:end;gap:1px;font-size:12px;line-height:1.2}.bqq-pr .day b{font-size:15px;font-weight:900}.bqq-pr em{font-style:normal;font-size:16px;font-weight:900;color:#a3281c;margin-left:4px}
.bqq-got{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:4px;overflow-y:auto;min-height:0}
.bqq-got li{display:grid;grid-template-columns:32px minmax(0,1fr);gap:0 4px;align-items:center;padding:4px;background:#201a13;border-bottom:2px solid var(--fr,#cfc7b6);font-size:11px;font-weight:700;line-height:15px;color:#ffefd7}.bqq-got li>:is(img,svg),.mhqg .bqq-got li>svg.shard{width:32px;height:32px;object-fit:contain;grid-row:1/3}.bqq-got .star{grid-row:1/3;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#1f6b45;border:2px solid #d8f3df;color:#fde047;font-size:16px;font-style:normal}.bqq-got.mix{grid-template-columns:repeat(6,minmax(0,1fr))}.bqq-got.mix li{grid-column:span 2}.bqq-got.mix li.it{grid-column:span 3}.bqq-got.mix li>:is(b,span){word-break:auto-phrase}.bqq-got b{font-size:11px;font-weight:900;color:var(--fr);overflow-wrap:anywhere}
.bqq-exp{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;font-size:11px;font-weight:700;color:#ebd6b8;text-align:center}.bqq-exp span{background:#201a13;padding:3px 2px;white-space:nowrap;overflow:hidden}.bqq-exp b{display:block;font-size:13px;font-weight:900;color:#a7f3d0}.bqq-exp .all b{color:#fde047}
.bqq-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto}.bqq-h{margin:0;font-size:11px;font-weight:700;line-height:1.4;color:#ebd6b8}
.bqq{display:flex;flex-direction:column}.bqq .sc{position:relative;flex:1 1 0;min-height:150px;overflow:hidden;background-size:cover;background-position:center;display:flex;align-items:flex-end;justify-content:center}
.bqq .sc .m{width:100%;height:96%}.bqq .sc .m>*{display:block;width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.bqq .nm{position:absolute;left:0;top:10px;z-index:1;background:#1f1a12e0;padding:5px 14px 6px 12px;border-right:3px solid #d9b25c;font-size:11px;color:#ebd6b8}.bqq .nm b{display:block;font-size:16px;font-weight:900;color:#ffefd7}
.bqq .lv{position:absolute;right:8px;top:10px;z-index:1;background:#1f1a12e0;border:1px solid #d9b25c;padding:4px 10px;font-size:13px}
.bqq .rt{flex:none;display:flex;flex-direction:column;min-height:0}.bqq .bd{padding:8px 12px calc(14px + var(--mh-sa-bottom,0px));display:grid;gap:8px}.bqq .hh{display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:900;color:#ebd6b8}
.bqq .dr{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.bqq .d{display:grid;justify-items:center;padding:4px 0 3px;background:#201a13;border-bottom:2px solid var(--fr,#cfc7b6);font-size:11px;white-space:nowrap}.bqq .d :is(img,svg){width:40px;height:40px;object-fit:contain}.bqq .d.xp{align-content:center;color:#a7f3d0}.bqq .d.xp b{font-size:16px}
.bqq .mhg-plate small{display:block;font-size:11px;font-weight:700;line-height:1.2}
.mhqg .bqq-tb{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px;padding:4px 10px;background:#28251d;flex:none}.mhqg .bqq-tb button{min-width:0;min-height:44px;border:1px solid transparent;border-image:url(images/ui/beat-quest-battle/battle-btn.png) 24 fill/11px stretch;color:#ffefd7;font-size:13px;font-weight:700;line-height:1.15;white-space:nowrap;padding:0 4px;background:none}.mhqg .bqq-tb button[aria-pressed=true]{border-image-source:url(images/ui/beat-quest-battle/battle-btn-selected.png);color:#fff3cb;font-weight:900}.mhqg .bqq-tb button:disabled{color:#a89d88}.mhqg .bqq-tb small{display:block;font-size:10px}
.bqq .shop{background:linear-gradient(#17120cb8,#17120cb8),url(images/story-bg/bq_town_shop.jpg) center/cover;align-items:center;gap:16px;min-height:104px;padding:0 12px}.bqq .shop>img{height:88%;max-width:44%;max-height:240px;object-fit:contain}.bqq .shop>img.pop{animation:bqfPop .35s ease-out}.bqq .shop h3{margin:0;font-size:20px;font-weight:900;color:var(--fr)}.bqq .shop p{margin:0;font-size:13px;line-height:1.5}.bqq .shop .y{color:#fde047}.bqq .shop .users{display:flex;align-items:center;gap:2px;font-size:11px}
.bqq .need{display:grid;grid-template-columns:40px minmax(0,1fr) auto 80px;gap:8px;align-items:center;min-height:52px;padding:3px 10px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;color:#302215;border-bottom:1px solid #b9935f;font-size:13px}.bqq .need>:is(img,svg){width:40px;height:40px;object-fit:contain}.bqq .need small{display:block;font-size:11px}.bqq .need>b{font-size:16px;font-weight:900}.bqq .need>b small{display:inline;font-weight:700}.bqq .need .ng{color:#a3281c}.bqq .need .mhg-chip{justify-self:end}
.bqq .wp{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}.bqq .wp button{aspect-ratio:1;min-width:0;padding:0;background:#201a13;border:1px solid #6a5337;display:grid;place-items:center}.bqq .wp button[aria-pressed=true]{border:2px solid #fde047;background:#3a3020}.bqq .wp img{width:88%;height:88%;object-fit:contain}.bqq .shop.uq>.bqf{position:absolute;inset:0;pointer-events:none}.bqq .shop.uq .y{word-break:auto-phrase}.bqq .wp.uq{display:flex;overflow-x:auto;margin-right:-12px;padding-right:12px;scrollbar-width:none}.bqq .wp.uq button{flex:0 0 116px;aspect-ratio:auto;height:84px;grid-template-rows:62px 16px;color:#ffefd7}.bqq .wp.uq img{width:60px;height:60px}.bqq .wp.uq small{font-size:12px;line-height:16px;white-space:nowrap}
.bqq .xs{background-image:linear-gradient(#0000 60%,#17120c99),url(images/story-bg/bq_village_day.webp)}.bqq .xs .m{height:88%;margin-bottom:6px}.bqq .xs .m>*{width:66%;margin-inline:auto}.bqq .big{position:absolute;right:0;top:12px;background:#1f1a12e0;border-left:3px solid #d9b25c;padding:6px 14px;text-align:right;font-size:13px;line-height:1.35}.bqq .big b{display:block;font-size:24px;font-weight:900;white-space:nowrap}.bqq .big em{font-style:normal;color:#a7f3d0}
.bqq .cl{padding:10px 12px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;color:#302215;display:grid;gap:8px;font-size:13px}.bqq .cl .r{display:flex;justify-content:space-between;align-items:center;gap:8px}.bqq .cl .r small{font-size:11px}.bqq .cl b{font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}
.bqq .st{display:grid;grid-template-columns:48px minmax(0,1fr) 48px 84px;gap:8px;align-items:center;text-align:center}.bqq .st .mhg-plate{min-height:44px;padding:0}
.bqq .fc{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none}.bqq .fc button{flex:0 0 60px;display:grid;justify-items:center;background:#201a13;border:1px solid #6a5337;color:#ffefd7;font-size:11px;line-height:16px;padding:3px 0}.bqq .fc button[aria-pressed=true]{border:2px solid #fde047;background:#3a3020;padding:2px 0}
.bqq-tk{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:13px;font-weight:900;color:#302215;padding:2px 0;white-space:nowrap}.bqq-tk>span{display:flex;gap:4px;align-items:center}.bqq-tk i{width:14px;height:14px;border:2px solid #826441;border-radius:50%}.bqq-tk i.on{background:#b5482f;border-color:#5b2413}.bqq-tk img{width:32px;height:32px;object-fit:contain}
@media(max-width:340px){.mhqg .bqq-tb:has([data-beat-quest-craft-rarity=Q]) button{font-size:12px;padding:0 1px;letter-spacing:-.4px}.mhqg .bqq-tb:has([data-beat-quest-craft-rarity=Q]) small span{display:none}.bqq .shop.uq{gap:8px;padding-right:6px}.bqq .shop.uq>img{max-width:34%}.bqq .shop.uq .users :is(img,canvas,span,div){max-width:30px;max-height:30px}.bqq .bqf .bqf-res{top:2px;right:4px;font-size:13px;padding:2px 8px}.bqq .shop h3{font-size:16px}.bqq .shop p{font-size:11px}.bqq-tk{padding:0}.bqq-tk img{width:24px;height:24px}.bqq .wp{display:flex;overflow-x:auto;margin-right:-12px;scrollbar-width:none}.bqq .wp button{flex:0 0 46px}.bqq .bd{gap:6px;padding-bottom:10px}.bqq .need{min-height:46px;padding-block:1px}.bqq .d{font-size:10px}.bqq .d :is(img,svg){width:32px;height:32px}.bqq .xs{justify-content:flex-start}.bqq .xs .m{max-width:66%}.bqq .xs .m>*{width:100%}.bqq .big{padding:6px 10px;font-size:11px}.bqq .big b{font-size:20px}.bqq-pr{gap:8px;padding:6px 10px}.bqq-got{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.bqq-two{gap:6px}}`;
// 横の戦いの画面: 見出し・技の名前を切らない。「この技のダメージ」を、苦手の札と味方の絵から離す
const BQQ_BATTLE_CSS = `
.bqv-camp .bqv-wide .bqv-panel .head h3{white-space:nowrap}.bqv-camp .bqv-wide .bqq-kn{gap:2px}.bqv-wide .bqq-note{width:64%}
@container bqcamp (max-width:700px) and (min-aspect-ratio:1/1){.bqv-camp .bqv-panel .head.bqv-noted-head:has(.bqq-kn){grid-template-columns:minmax(0,1fr);justify-items:end}.bqv-camp .head:has(.bqq-kn)>div:first-child:not(.bqq-kn){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.bqv-camp .bqv-options.bqq-3{gap:3px}.bqv-camp .bqq-3 .bqq-auto{min-width:48px;padding:2px 0;font-size:12px}.bqv-camp .bqq-3 .bqb{padding:0 6px;font-size:14px}.bqv-camp .bqq-3 .bqb .md{display:none}}
@container bqcamp (min-aspect-ratio:1/1){.bqv-camp .bqq-kn{gap:2px}.bqv-camp .bqq-kn .bqv-notes-btn{min-width:46px;padding-inline:4px}.bqv-camp .bqp-wide .bqv-tech b,.bqv-camp .bqp-wide .bqv-tech b:has(svg){display:flex;flex-wrap:wrap;font-size:13px}.bqv-camp .bqp-wide .bqv-tech b em{flex:1 1 0;overflow:visible;white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.1}.bqv-camp .bqp-wide .bqv-tech:not(.rest) b i{flex:0 0 100%;text-align:right;margin-top:-1px}}`;
// 横に送る列を、選んだ品がまん中に全部見える所まで送る(列の中での位置で数える。offsetLeft は画面の左から数えるので、右の列では送りすぎる)
const beatQuestListToPick = (el) => { const x = el && el.querySelector('[aria-pressed=true]'); if (!x) return; const a = x.getBoundingClientRect(), b = el.getBoundingClientRect(); el.scrollLeft += a.left + a.width / 2 - b.left - b.width / 2; };
const BQQ_WIDE_CSS = `
.bqq{display:grid;grid-template-columns:42% minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.bqq>.mhqg-hd{grid-area:1/1/2/-1}.bqq>.sc{grid-area:2/1;min-height:0}.bqq>.rt{grid-area:2/2;overflow:hidden}.bqq .rt .bd{margin-top:auto}
.bqq .wp{display:flex;overflow-x:auto;margin-right:-12px;scrollbar-width:none}.bqq .wp button{flex:0 0 42px}.bqq .shop.uq .users{white-space:nowrap}.bqq .shop.uq .users :is(img,canvas,span,div){max-width:36px;max-height:36px}.bqq .wp.uq button{height:56px;grid-template-rows:35px 16px}.bqq .wp.uq img{width:35px;height:35px}.bqq.crf .bd{padding:4px 12px 8px;gap:5px}.bqq .need{min-height:40px;padding-block:1px}.bqq .need>:is(img,svg){width:34px;height:34px}.mhqg.crf .bqq-tb{padding:2px 10px}.mhqg.crf .bqq-tb button{min-height:40px}.bqq.crf .mhg-plate{min-height:44px}.bqq .d :is(img,svg){width:36px;height:36px}
@media(max-height:340px){.bqq .rt .bd .hh{height:36px}}
@media(max-width:340px),(max-height:340px){.bqq>.mhqg-hd{padding-top:0}.bqq .rt .bd{padding:3px 10px 6px;gap:3px}.bqq .hh{height:28px}.bqq .d{padding:1px 0;font-size:10px;line-height:13px}.bqq .d :is(img,svg){width:26px;height:26px}.bqq .dr{gap:3px}.bqq-pr{padding:4px 10px}.bqq-pr>b{font-size:13px}.bqq .bd>.mhg-plate,.bqq .bd>div>.mhg-plate{min-height:44px;padding-block:2px}
 .bqq .cl{padding:4px 10px;gap:3px}.bqq .fc button{line-height:13px;padding:1px 0}.bqq .fc button[aria-pressed=true]{padding:0}.bqq .fc button :is(img,span,canvas){max-height:36px}.bqq.crf .bd{padding:2px 10px 4px;gap:2px}.bqq .need{min-height:36px}.bqq.crf .bd .wp button{flex-basis:36px}
 .mhqg.crf .bqq-tb{padding:0 10px}.bqq.crf .need{flex:none;padding-block:0;line-height:1.25}.mhqg.bqq.crf .bd>.mhg-plate{height:46px;min-height:44px}.bqq.crf .bd .wp.uq button{flex-basis:108px;height:46px;grid-template-rows:26px 15px}.bqq.crf .bd .wp.uq img{width:26px;height:26px}.bqq.crf .bd .wp.uq small{font-size:11px;line-height:15px}
 .mhqg .bqq-tb:has([data-beat-quest-craft-rarity=Q]) button{font-size:12px;padding:0 1px;letter-spacing:-.4px}.mhqg .bqq-tb:has([data-beat-quest-craft-rarity=Q]) small span{display:none}
 .bqq .shop.uq{gap:6px;padding:0 4px}.bqq .shop.uq>img{max-width:36%}.bqq .shop.uq h3{font-size:14px;white-space:nowrap}.bqq .shop.uq p{font-size:11px;line-height:1.4}.bqq .shop.uq .users{white-space:nowrap}.bqq .shop.uq .users :is(img,canvas,span,div){max-width:26px;max-height:26px}.bqq .shop.uq .bqf-res{top:2px;right:4px;font-size:13px;padding:2px 8px}}`;
const bqqMatImg = (id) => (id === 'shard' ? BQG_SHARD : <img src={BEAT_QUEST_MAT_ART[id]} alt="" draggable={false} />);
const bqqPct = (v) => `+${Math.round(v * 100)}%`;

// 「ボスまで あと◯勝」と今日の勝利の帯。b … 戦いの間だけ(無ければ、始める前の話の画面)/ auto … オート中(1回も演奏していなければ、この勝ちは数えない)
//   % … 勝った後はその勝ちに付いた分、勝つ前は次の勝ちに付く分
const BeatQuestLapBar = ({ farm, b = null, auto = false }) => {
  const n = beatQuestLapDay(farm), got = !!b && (b.over === 'win' || (auto && b.run.hand !== true)), all = BEAT_QUEST_LAP.minions, down = b ? Math.min(all, b.run.step + (b.over === 'win' ? 1 : 0)) : 0, left = all - down, boss = !!b && b.foe.kind === 'boss';
  return (<div className="bqq-pr" data-beat-quest-lap-bar={left}><b>{boss ? 'ボス戦' : !left ? '次はボス' : b ? `ボスまで あと${left}勝` : `手下${all}体とボス`}</b><span className="seg">{Array.from({ length: all }, (_, i) => <i key={i} className={i < down ? 'on' : ''} />)}</span><span className="day" data-beat-quest-day-wins={n}><span>今日の勝利 <b>{n}</b></span><span>もらえる物<em>{bqqPct(beatQuestLapMul(got ? n : n + 1) - 1)}</em></span></span></div>);
};
// 演出「短く」「なし」の時の、1手の結果の札。戦場の上に、技の名前と数字だけを出す
const BeatQuestQuickNote = ({ b, log, ms, onDone }) => {
  React.useEffect(() => { const t = setTimeout(onDone, ms); return () => clearTimeout(t); }, []);
  if (log.k === 'idle') return <div className="bqq-note idle" data-beat-quest-quick="idle" role="status" onClick={onDone}><span>何もしない</span></div>;
  const who = log.k === 'foe' ? b.foe : b.members[log.i], sup = log.k === 'heal' ? beatQuestSupportResult(log) : null, name = who ? who.name || beatQuestMonName(who.sp) : '';
  return (<div className={`bqq-note ${log.k}`} data-beat-quest-quick={log.k} role="status" onClick={onDone}><span>{name}の「{log.tech}」{log.crit ? ' クリティカル' : ''}</span><b>{sup ? sup.amount : log.k === 'foe' ? (log.v ? `−${log.v.toLocaleString()}` : 'かわした') : (log.v || 0).toLocaleString()}</b>{sup && sup.extra ? <small>{sup.extra}</small> : null}{log.k === 'foe' && log.v ? <small>{beatQuestLifeRows(b, log).filter((r) => r.on).map((r) => `${r.m.name || beatQuestMonName(r.m.sp)} ${r.from}→${r.to}`).join('・')}</small> : null}</div>);
};
// 手に入れた物(武器の品名・素材・かけら・チケット)
//   防具かアクセが混ざった時(mix)は、名前が長いので、落ちた品を1段に2つ・素材を3つ並べる
const BeatQuestLapGot = ({ run, shared = 0, trip = 0 }) => (<ul className={`bqq-got${(run.farmGot || []).some((x) => x.base) ? ' mix' : ''}`} data-beat-quest-lap-got>
  {trip ? <li data-beat-quest-trip={trip}><img src={BEAT_QUEST_TRIP_ART} alt="" draggable={false} /><b>{trip}周ぶん</b><span>遠征</span></li> : null}
  {(run.farmGot || []).map((w) => {
    const legend = beatQuestPortLegend(w);
    return <li key={w.uid} className={`it bqf-${w.rarity}${legend ? ' port-legend' : ''}`}><img src={beatQuestLootArt(w)} alt="" draggable={false} />
      <b>{beatQuestLootName(w)}</b><span>{beatQuestLootKind(w)}・{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}{legend ? `　技ランク${legend.rank}　${legend.move}` : ''}{beatQuestLootFate(w)}</span>{w.form && !legend ? <BeatQuestArmTechLine w={w} /> : null}</li>;
  })}
  {Object.entries(run.farmMats || {}).filter(([id]) => BEAT_QUEST_MATS[id]).map(([id, n]) => <li key={id}>{bqqMatImg(id)}<b>×{n}</b><span>{BEAT_QUEST_MATS[id]}</span></li>)}
  {run.farmShard ? <li>{BQG_SHARD}<b>×{run.farmShard}</b><span>かけら</span></li> : null}
  {run.farmTicket ? <li>{bqqMatImg('ticket')}<b>×{run.farmTicket}</b><span>修行チケット</span></li> : null}
  {shared ? <li style={{ '--fr': '#a7f3d0' }}><i className="star" aria-hidden="true">★</i><b>+{shared}</b><span>共有経験値</span></li> : null}
</ul>);
// 3体の経験値と、共有経験値
const BeatQuestLapExpRow = ({ names, exp, shared }) => (<div className="bqq-exp" data-beat-quest-lap-exp>{names.map((n, i) => <span key={i}>{n}<b>+{exp}</b></span>)}<span className="all">共通<b>+{shared}</b></span></div>);
// 戦いの下の板の右上: 演出・ずっとオート・記録
const BeatQuestLapKnobs = ({ log, loop = null, onLoop }) => {
  const [fx, setFx] = React.useState(beatQuestFxMode), at = BEAT_QUEST_FX_MODES.findIndex(([id]) => id === fx);
  return (<div className="bqq-kn"><button type="button" className="bqv-notes-btn" data-beat-quest-fx-mode={fx} aria-label={`技の演出 ${BEAT_QUEST_FX_MODES[at][1]}。押すと替わる`} onClick={() => setFx(beatQuestFxNext())}><u>演出</u><span>{BEAT_QUEST_FX_MODES[at][1]}</span><span className="bqq-pip" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i <= 2 - at ? 'on' : ''} />)}</span></button>
    {BEAT_QUEST_WIELD.on() ? <BeatQuestWieldSeeKnob /> : null}
    {loop === null ? null : <button type="button" className="bqv-notes-btn lamp" data-beat-quest-loop aria-pressed={loop} onClick={onLoop}><i /><span>常に<br />オート</span></button>}{log}</div>);
};
// 周回の戦いの板(オート中・ボスが出た時・勝った後・負けた後)。どれでもなければ null(いつもの、技を選ぶ板)
const BeatQuestLapPanel = ({ b, st, view, knobs, busy, bad, onStop, onPlayBoss, onAutoBoss, onNext, onMap }) => {
  const run = b.run, field = b.members.map((m) => m.name || beatQuestMonName(m.sp)), sum = run.sum, won = b.over === 'win', head = (t) => <div className="head bqv-noted-head"><div><h3>{t}</h3></div>{knobs}</div>, warn = bad ? <p className="warn" role="alert">保存できませんでした。もう一度お試しください。</p> : null;
  if (view === 'auto') return (<div className="bqv-panel" data-beat-quest-lap-panel="auto">{head('オート中')}<BeatQuestLapBar farm={st.farm} b={b} auto />{warn}{sum && sum.down ? <><p className="bqq-h">ここまでに入手した物</p><BeatQuestLapExpRow names={field} exp={sum.exp} shared={sum.shared} /><BeatQuestLapGot run={sum} /></> : null}<PlateButton style={{ marginTop: 'auto' }} data-beat-quest-loop-stop onClick={onStop}>止めて技を選ぶ</PlateButton></div>);
  if (view === 'boss') return (<div className="bqv-panel" data-beat-quest-lap-panel="boss">{head('ボスが出た')}<BeatQuestLapBar farm={st.farm} b={b} /><p className="bqq-h">ボスの武器はレア以上</p><div className="bqq-two"><PlateButton data-beat-quest-boss-play onClick={onPlayBoss}>演奏する</PlateButton><PlateButton thin data-beat-quest-boss-auto onClick={onAutoBoss}>オートで挑む</PlateButton></div></div>);
  return (<div className="bqv-panel" data-beat-quest-lap-panel="win">{head('手下に勝利')}<BeatQuestLapBar farm={st.farm} b={b} />
    <BeatQuestLapExpRow names={field} exp={run.gained} shared={run.farmExp || 0} />{run.farmBad ? <p className="warn" role="alert">周回の記録を読み込めず、経験値だけ入りました</p> : null}<BeatQuestLapGot run={run} />{warn}
    <BeatQuestItemRestButton b={b} /><div className="bqq-two"><PlateButton thin data-beat-quest-lap-map onClick={onMap}>キャンセル</PlateButton><PlateButton data-beat-quest-lap-next disabled={busy} onClick={onNext}>{run.step + 1 >= run.foes.length - 1 ? 'ボスへ ▶' : '次の戦いへ ▶'}</PlateButton></div></div>);
};
// 戦いの画面が使う。周回の戦いの間、ずっとオートを進める。ready … 場面が終わって、選べる時
const useBeatQuestLap = ({ b, st, ready, onMap }) => {
  const [, draw] = React.useState(0), [bad, setBad] = React.useState(false), busy = React.useRef(false), run = b.run, lap = !!(run && run.lap), again = () => draw((n) => n + 1);
  const bossWait = lap && !b.over && BEAT_QUEST_AUTO.loop && b.foe.kind === 'boss' && BEAT_QUEST_AUTO.boss !== run.seed, loop = lap && BEAT_QUEST_AUTO.loop && !bossWait;
  const act = async (fn) => { if (busy.current) return; busy.current = true; let ok = false; try { ok = await fn(); } catch (_) { ok = false; } busy.current = false; setBad(!ok); if (!ok) beatQuestAutoStop(); again(); };
  const won = lap && b.over === 'win' && !run.ended && run.lapDone === run.step, none = beatQuestFxMode() === 'none';
  React.useEffect(() => {
    if (!loop || !ready || b.over && !won) return undefined;
    const t = setTimeout(() => { if (BEAT_QUEST_AUTO.loop) void act(won ? beatQuestLapGo : () => beatQuestAutoDo('')); }, won ? (none ? 1600 : 2600) : none ? 300 : 600); return () => clearTimeout(t);
  }, [loop, ready, won, b.over, b.log.length, run && run.step, bad]);
  React.useEffect(() => { if (lap && run.ended) beatQuestAutoStop(); }, [lap, run && run.ended]);
  const view = !lap || run.ended ? '' : b.over ? 'end' : bossWait ? 'boss' : loop ? 'auto' : '';
  return { lap, view, bad, busy: busy.current, loop: lap ? BEAT_QUEST_AUTO.loop : null,
    toggle: () => { if (BEAT_QUEST_AUTO.loop) beatQuestAutoStop(); else { BEAT_QUEST_AUTO.loop = true; if (b.foe.kind === 'boss') BEAT_QUEST_AUTO.boss = run.seed; } setBad(false); again(); },
    stop: () => { beatQuestAutoStop(); again(); }, playBoss: () => { beatQuestAutoStop(); again(); }, autoBoss: () => { BEAT_QUEST_AUTO.boss = run.seed; again(); },
    one: (techId) => act(() => beatQuestAutoDo(techId, b)), next: () => act(beatQuestLapGo), map: () => { beatQuestAutoStop(); onMap(); } };
};

// 話の場所の絵
const beatQuestLapPlace = (no) => {
  if (beatQuestLateNo(no)) {
    const bg = beatQuestStoryBattleBgStyle({ run: { story: no }, foe: { kind: 'boss' } });
    if (bg) return { backgroundImage: bg['--bq-ch2-battle-bg'] };
  }
  const at = beatQuestStoryAt(no), ep = beatQuestStoryEpisode(no), road = at && BEAT_QUEST_ROADS[at.ch.chapter], x = road && ep ? road.find((r) => r.ep === ep.no) : null;
  return x ? { backgroundImage: `url(${x.pic})` } : undefined;
};
// ── 1回の結果の画面(ビートラッシュの結果と同じ調子)。手に入れた物は、もう全部入っている ──
// 経験値の行は、動き終わった形で出す(伸びる所は、この前の経験値の場面 39-beat-quest-lvup.jsx が見せている)
const BeatQuestLapExp = ({ m, exp }) => { const l = beatQuestLevelOf(m.exp), up = l.lv > beatQuestLevelOf(Math.max(0, m.exp - exp)).lv; return <div><BeatQuestFace m={m} size={36} /><span><b>Lv.{l.lv}{up ? <em>UP</em> : null}</b><u><i style={{ width: `${Math.round((l.into / l.need) * 100)}%` }} /></u><small>経験値 <b>+{exp}</b></small></span></div>; };
const BeatQuestLapResult = (p) => { const b = p.st.battle; return <BeatQuestGrowGate id={`lap|${b.run.seed}`} bg={beatQuestStoryBattleBgStyle(b)} growOf={() => beatQuestGrowGained(p.st, beatQuestFieldParty(p.st.party, p.st.starter).members, b.run.sum.exp, b.run.sum.shared)}>{() => <BeatQuestLapResultBody {...p} />}</BeatQuestGrowGate>; };
const BeatQuestLapResultBody = ({ st, story = null, wide = false, onStory }) => {
  const b = st.battle, run = b.run, no = run.story, sum = run.sum, won = b.over === 'win', foe = won ? BEAT_QUEST_STORY_FOES[no] : b.foe, mon = foe ? beatQuestMonOf(foe.look || foe.sp) : null, ep = beatQuestStoryEpisode(no), [bad, setBad] = React.useState(false), [perkOpen, setPerkOpen] = React.useState(false), busy = React.useRef(false);
  const field = beatQuestFieldParty(st.party, st.starter).members, wins = beatQuestLapDay(st.farm), list = sum.farmGot;
  const again = async () => { if (busy.current) return; busy.current = true; setBad(false); if (!await beatQuestLapBegin(no, b.tier).catch(() => false)) { setBad(true); busy.current = false; } };
  if (perkOpen) return <BeatQuestPerkScreen st={st} story={story} wide={wide} backLabel="結果へ" onBack={() => setPerkOpen(false)} />;
  return (<div data-mh-screen data-beat-quest data-beat-quest-lap-result={won ? 'win' : 'lose'} data-beat-quest-port-result={beatQuestLateNo(no) ? no : undefined} className="mhqg bqq bqq-res"><BeatQuestGearStyle /><ViewCss>{BQF_CSS + BQQ_CSS + BQQ_RESULT_CSS + (wide ? BQQ_WIDE_CSS : '')}</ViewCss>
    <div className="sc" style={beatQuestLapPlace(no)}><div className="nm"><span>第{beatQuestLateNo(no) || !ep ? no : ep.no}話</span><b><i className="num">{sum.down}</i>{beatQuestGentleNo(no) ? "勝" : "体 撃破"}</b></div><i className={`stamp${won ? '' : ' lost'}`}>{won ? (no === 20 ? '救出成功' : beatQuestIslandNo(no) && beatQuestIslandGoal(no) || 'ボス撃破') : b.foe.kind === 'boss' ? 'ボスに敗れた' : '手下に敗れた'}</i><div className="turn">{beatQuestHeadRight(null)}</div>
      {mon ? <img className={won ? (beatQuestGentleNo(no) ? 'fell free' : 'fell') : 'fell stay'} src={mon.imgUrl || mon.iconUrl || ''} alt="" draggable={false} /> : null}
      <div className="team" data-bq-room="row">{field.map((m, i) => <span key={beatQuestMemberKey(m)} className={`p${i}`}><BeatQuestBody m={m} size={BEAT_QUEST_POLISH_ART} /* 戦いの舞台と同じ絵を使い回す */ /></span>)}</div></div>
    <div className="rt"><div className="mem" data-beat-quest-lap-exp>{field.map((m) => <BeatQuestLapExp key={beatQuestMemberKey(m)} m={m} exp={sum.exp} />)}{sum.exp && sum.fade < 1 ? <p>隊の Lv が、この話より高いので 経験値 −{Math.round((1 - sum.fade) * 100)}%</p> : null}</div>
      <div className="bd">{list.length || sum.down ? <BeatQuestLapGot run={sum} shared={sum.shared} trip={Number(run.trip) || 0} /> : <p className="bqq-h">手下に勝つと、武器や素材が手に入ります</p>}
        {typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON && run.itemAll?.length ? <BeatQuestItemsGot ids={run.itemAll} /> : null}
        <p className="bqq-h">{!won && sum.down ? <span style={{ display: 'inline-block' }}>入手した物は残ります・</span> : null}<span style={{ display: 'inline-block' }}>今日の勝利 {wins}・次は もらえる物 {bqqPct(beatQuestLapMul(wins + 1) - 1)}</span></p>
        <BeatQuestPerkCall st={st} onOpen={() => setPerkOpen(true)} />
        {run.matTarget ? <p className="bqq-h">次の周回のボス素材　{BEAT_QUEST_MATS.skin}</p>
          : !won && no === 19 && story?.cleared?.includes(17) ? <ChipButton data-beat-quest-port-easy onClick={() => { void beatQuestTurnClose(); onStory(17); }}>同じ素材の第17話へ</ChipButton> : null}
        {run.farmBad ? <p className="bqq-h" role="alert">周回の記録を読み込めず、経験値だけ入りました</p> : null}{bad ? <p className="bqq-h" role="alert">始められませんでした。もう一度お試しください。</p> : null}
        <div className="bqq-two"><PlateButton thin data-beat-quest-lap-back onClick={() => { void beatQuestTurnClose(); onStory(no); }}>← 話へ戻る</PlateButton><PlateButton data-beat-quest-lap-again onClick={() => void again()}>もう一回 ▶</PlateButton></div></div></div></div>);
};
const BQQ_RESULT_CSS = `
.bqq-res .nm b{display:flex;align-items:baseline;gap:4px}.bqq-res .nm .num{font-size:32px;line-height:1.1;font-style:normal;font-weight:900}.bqq-res .stamp{position:absolute;right:12px;top:64px;z-index:3;padding:4px 14px;border:3px solid #b3261e;color:#b3261e;background:#fff4dcf2;font-size:20px;font-weight:900;font-style:normal;transform:rotate(-8deg)}.bqq-res .stamp.lost{border-color:#2f4a78;color:#2f4a78}.bqq-res .turn{position:absolute;right:8px;top:8px;z-index:4}
.bqq-res .fell{position:absolute;left:50%;bottom:20%;height:42%;max-width:60%;object-fit:contain;transform:translateX(-50%) rotate(78deg);filter:grayscale(.55) brightness(.8)}.bqq-res .fell.stay{bottom:36%;transform:translateX(-50%);filter:none;opacity:.45}
[data-beat-quest-port-result] .fell.stay{opacity:1}
/* 縦320で報酬が2段の時も、敵や助けた姿を中央の仲間の頭に重ねない。 */
@media(max-width:360px){
  [data-beat-quest-port-result] .fell:not(.stay,.free){bottom:43%}
  [data-beat-quest-port-result] .fell.free{bottom:49%}
}
.bqq-res .team{position:absolute;inset:auto 0 4px;height:56%;display:flex;align-items:flex-end;justify-content:center}.bqq-res .team span{flex:0 1 32%;height:78%;display:flex;align-items:flex-end;justify-content:center;min-width:0}.bqq-res .team .p0{order:1;height:100%;z-index:1}.bqq-res .team .p1{order:0}.bqq-res .team .p2{order:2}.bqq-res .team span>*{width:100%;height:100%;object-fit:contain;object-position:50% 100%}
.bqq-res .mem:not(:has(>:nth-child(3))){grid-template-columns:none!important;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)!important}.bqq-res .mem{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:8px 10px;background:#e9d7b0 url(images/ui/beat-quest-battle/battle-party-cloth.png) center/cover;color:#302215;font-size:11px;font-weight:700}.bqq-res .mem>div{display:grid;grid-template-columns:36px minmax(0,1fr);gap:4px;align-items:center}.bqq-res .mem span{display:grid;min-width:0}.bqq-res .mem b{font-weight:900}.bqq-res .mem em{margin-left:4px;font-style:normal;color:#a3281c}.bqq-res .mem u{height:6px;background:#3a2b1c;border:1px solid #826441}.bqq-res .mem u i{display:block;height:100%;background:#d9a92f}.bqq-res .mem small{font-size:11px;white-space:nowrap}.bqq-res .mem small b{font-size:13px}.bqq-res .mem p{grid-column:1/-1;margin:0;color:#a3281c}
.bqq-res .bqq-got{max-height:176px}.bqq-res .bqq-got.mix{max-height:196px}.bqq-res .bqq-got b{font-size:13px}
@media(max-width:340px){.bqq-res .sc{min-height:120px}.bqq-res .bqq-got{max-height:128px}.bqq-res .mem{padding:6px 8px;gap:4px}.bqq-res .mem>div{grid-template-columns:28px minmax(0,1fr)}.bqq-res .mem small{font-size:10px}.bqq-res .stamp{font-size:16px;top:58px}}
/* 低い横: 右の列が狭いので、顔と字を詰めて、経験値の数を端で切らない */
@media(max-height:360px) and (orientation:landscape){.bqq-res .mem{padding:6px 8px;gap:4px}.bqq-res .mem>div{grid-template-columns:24px minmax(0,1fr);gap:3px}.bqq-res .mem>div>:first-child{width:24px!important;height:24px!important}.bqq-res .mem small{font-size:10px;letter-spacing:-.3px}.bqq-res .mem small b{font-size:11px}}`;

// ── クリアした話の画面: ボスの絵・ボスまでの進み・落ちる物・2つの遊び方 ──
const BeatQuestLapScreen = ({ no, tier = 2, wide = false, onBack, matTarget = '' }) => {
  React.useLayoutEffect(() => { beatQuestSetMapSpot(no, true); }, [no]); // クリアした話の画面では、その土地の戻った曲(39-beat-quest-story-sound.jsx)
  const port = beatQuestLateNo(no), weapon = BEAT_QUEST_PORT_LEGENDS[no];
  const st = useBeatQuestStore(), [bad, setBad] = React.useState(false), foe = BEAT_QUEST_STORY_FOES[no], ep = beatQuestStoryEpisode(no), forms = beatQuestFarmForms('', no, beatQuestFarmAxeOk(st)), rare = no >= BEAT_QUEST_FARM_FROM.L ? 'L' : no >= BEAT_QUEST_FARM_FROM.R ? 'R' : 'U', mats = beatQuestMatsOf('', no, matTarget) || [];
  const mon = foe ? beatQuestMonOf(foe.look || foe.sp) : null;
  const bg = beatQuestLapPlace(no), go = async () => { setBad(false); const gate=await beatQuestPracticeTripMayStart('lap',no); if(!gate.ok){if(!gate.busy)setBad(true);return;} let ok=false;try {ok=await beatQuestLapBegin(no,tier,matTarget);if(!ok)setBad(true);} finally {beatQuestPracticeTripOutcome(gate,ok);} };
  const story = () => beatQuestPlayStory(beatQuestStoryIdOf(no, 'read'), null), read = () => (no === 1 && typeof beatQuestTripAgain === 'function' ? beatQuestTripAgain(story) : story()) /* 第1話は、始まりの旅の絵から */, rush = !matTarget && st.farmOk && !beatQuestTrialForm() ? BEAT_QUEST_RUSH_ENTRY.begin : null; // 周回の記録が読めない間は、ラッシュで受け取れないので出さない
  return (<div data-mh-screen data-beat-quest data-beat-quest-lap={no} className={port ? 'mhqg bqq lap-port' : 'mhqg bqq'}><BeatQuestGearStyle /><ViewCss>{BQF_CSS + BQQ_CSS + (wide ? BQQ_WIDE_CSS : '')}</ViewCss>
    <div className="mhqg-hd"><ScreenHead title={`第${port || !ep ? no : ep.no}話`} onBack={onBack} backLabel="地図へ" compact right={beatQuestGearHeadRight(<ChipButton data-beat-quest-lap-story onClick={read}>お話を読む</ChipButton>)} /></div>
    <div className="sc" style={bg}><div className="nm"><b>{foe ? foe.name : 'ボス'}</b>{ep ? ep.title : ''}</div><div className="lv">Lv.{no}</div>{foe ? <div className="m"><img src={(mon && (mon.imgUrl || mon.iconUrl)) || ''} alt="" draggable={false} /></div> : null}</div>
    <div className="rt"><BeatQuestLapBar farm={st.farm} /><div className="bd">
      <div className="hh"><span>落ちる物<small className="note" data-beat-quest-day-note>1勝ごとに+{Math.round(BEAT_QUEST_LAP.dayUp * 100)}%・最大+{Math.round(BEAT_QUEST_LAP.dayMax * 100)}%・毎朝4時に0へ戻る</small></span><BeatQuestFarmOdds no={no} lap matTarget={matTarget} /></div>
      <div className="dr">{(forms.length > 5 ? [] : forms).map((form) => <div key={form} className={`d bqf-${rare}`}><img src={bqgWeaponArt({ form, rarity: rare, tier: 1 })} alt="" draggable={false} />{beatQuestArmKindName({ form })}</div>)}
        {forms.length > 5 ? <div className={`d bqf-${rare}`}><img src={bqgWeaponArt({ form: 'hammer', rarity: rare, tier: 1 })} alt="" draggable={false} />{beatQuestTrialForm() ? '武器' : '武器全種'}</div> : null}{mats.map((id) => <div key={id} className="d">{bqqMatImg(id)}{BEAT_QUEST_MATS[id].replace(/^(割れた|食べかけの)/, '')}</div>)}<div className="d">{BQG_SHARD}かけら</div><div className="d">{bqqMatImg('ticket')}チケット</div>{forms.length > 5 ? null : <div className="d xp"><b>EXP</b>共有も獲得</div>}</div>
      {port ? <p className="bqq-h" data-beat-quest-port-guide>{matTarget ? 'この1周のボス素材　大岩の鼓石' : weapon ? `ボスの別枠抽選　${weapon.name}` : '目安は1〜2周・共有経験値で新しい仲間を育成'}</p> : null}
      {!st.farmOk ? <BeatQuestFarmBad st={st} next={st.farmWhy === 'broken' ? '経験値だけが入ります' : '開き直すまで経験値だけ入ります'} /> : !st.armOk ? <p className="bqq-h" role="alert">{BEAT_QUEST_ARM_BAD_NOTE}</p> : null}{bad ? <p className="bqq-h" role="alert">始められませんでした。もう一度お試しください。</p> : null}
      <div className={rush ? 'bqq-two' : ''}><PlateButton data-beat-quest-lap-go onClick={() => void go()} style={{ width: '100%' }}>クエストバトル<small>オートあり</small></PlateButton>{rush ? <PlateButton data-beat-quest-rush-go onClick={() => rush(no)}>ビートラッシュ<small>1曲で連戦</small></PlateButton> : null}</div>
    </div></div></div>);
};
// ビートラッシュの入口。39-beat-quest-rush.jsx の側が begin(話の番号) を入れると、話の画面にボタンが出る
const BEAT_QUEST_RUSH_ENTRY = { begin: null };
const BEAT_QUEST_ARM_BAD_NOTE = '武器の記録を読み込めません。入手した武器は、読み込めた後に入ります。';

// 隊のだれが持てるか。港の伝説は2本を比べるので、全員が持てる時にも示す。
const BeatQuestArmUsers = ({ st, form, port = false }) => {
  const field = beatQuestFieldParty(st.party, st.starter).members, can = field.filter((m) => beatQuestArmCan(m.sp, form));
  if (can.length === field.length) return port && can.length ? <p className="users" data-beat-quest-arm-users={can.length}>今の隊は全員装備可</p> : null;
  return <p className="users" data-beat-quest-arm-users={can.length}>{can.length ? <>{can.map((m) => <BeatQuestFace key={beatQuestMemberKey(m)} m={m} size={24} />)}が持てる</> : '今の隊では持てません'}</p>;
};
// ── 作る(育てる画面の2枚目) ──
const BEAT_QUEST_MAT_FROM = Object.freeze({ grass: '第1〜3話の手下', note: '第1〜3話のボス', straw: '第4〜6話の手下', vane: '第4〜6話のボス', stone: '第7〜10話の手下', skin: '第7〜9話のボス', rock: '第10話のボス', shard: '全ての戦い' });
// 研究所で不足している素材を選んだ時、同じ素材が手に入る港と島の話も提示する。
const beatQuestMatFrom = (mat, story, weapon) => {
  if (mat === 'shard') return BEAT_QUEST_MAT_FROM.shard;
  const no = weapon ? weapon.ep : beatQuestMatEpisode(mat, story);
  if (!beatQuestLateNo(no)) return BEAT_QUEST_MAT_FROM[mat];
  return `第${no}話の${beatQuestMatsOf('', no)[0] === mat ? '手下' : 'ボス'}`;
};
const BeatQuestPortRoute = ({ st, story, mat, weapon, onGo, onClose }) => {
  const estimate = weapon && beatQuestPortEstimate(st, weapon.ep);
  const routes = beatQuestPortRoutes(mat, story, weapon);
  return <ModalSheet title={BEAT_QUEST_MATS[mat] || '強化のかけら'} stone="violet" onClose={onClose} dataProps={{ 'data-beat-quest-port-route': mat }}>
    <style>{`
      [data-beat-quest-port-route] .mh-msheet-bd{container-type:inline-size}
      .bqpr{display:grid;gap:8px;font-size:13px;font-weight:700}
      .bqpr .routes{display:grid;gap:8px}
      .bqpr .routes .mhg-plate{width:100%;font-size:13px;line-height:1.3}
      @container (min-width:500px){
        .bqpr{grid-template-columns:1fr 1fr;align-items:center;gap:0 12px}
        .bqpr .routes{grid-column:2;grid-row:1/4}
        .bqpr small{font-size:11px}
      }
    `}</style>
    <div className="bqpr">
      <div className="flex items-center gap-3">
        <img width="64" height="64" style={{ objectFit: 'contain' }} alt="" draggable={false} src={BEAT_QUEST_MAT_ART[mat]} />
        <div><b className="text-[16px]">{weapon ? weapon.name : 'クエストバトル'}</b>
          {estimate ? <p data-beat-quest-port-estimate>作製まで約{estimate.laps}周・{estimate.days}日<br /><small>1日5周・全戦演奏・素材の消費なし</small></p> : null}</div>
      </div>
      <div className="routes">{mat === 'shard' ? '伝説の武器も狙える話' : '素材が手に入る話'}
        {routes.map((no) => <PlateButton thin key={no} data-beat-quest-port-route-no={no} onClick={() => onGo(mat, no)}>
          第{no}話　{beatQuestStoryEpisode(no)?.title}
        </PlateButton>)}
      </div>
      {mat === 'rock' && routes.length > 1 ? <p className="text-[11px]">第{routes.filter((no) => beatQuestRockLap(no, 'rock')).sort((a, b) => a - b).join('・')}話はこの1周だけ、ボスの素材が大岩の鼓石に変わります。</p> : null}
      {weapon ? <p className="text-[11px]">第{weapon.ep}話のボス勝利時は武器の抽選もあります。</p> : null}
    </div>
  </ModalSheet>;
};
// insc … 刻印の札も出す。武器の画面は、武器の刻印の公開の印(39-beat-quest-arm-insc.jsx)に合わせる
const BeatQuestGrowTabs = ({ tab, story, onTab, insc = beatQuestAiOn() }) => (<div className="bqq-tb" role="group" aria-label="育て方">{[['plus', '強化', true, 0], ['dup', '限界突破', beatQuestFarmOpen(story, 'dup'), BEAT_QUEST_FARM_OPEN.dup], ['craft', '作る', beatQuestCraftOpen(story), BEAT_QUEST_CRAFT_OPEN.craft], ...(insc ? [['insc', '刻印', beatQuestFarmOpen(story, 'insc'), BEAT_QUEST_FARM_OPEN.insc]] : [])].map(([id, name, ok, at]) => <button key={id} type="button" data-beat-quest-grow-tab={id} aria-pressed={tab === id} disabled={!ok} onClick={() => onTab(id)}>{name}{ok ? null : <small>第{at}話で開く</small>}</button>)}</div>);
const BeatQuestCraftScreen = ({ story, wide = false, onBack, onTab, onKind = null, onGo = null, backLabel = beatQuestLabBack(story) }) => {
  const lab = beatQuestLabMode(story), show = useBeatQuestLabWork(useBeatQuestStore(), !!lab), st = show.st; // 鍛えている間は、押す前の数字のまま。装備の画面が渡す値は、かけらを足した後の物なので、ここは保存の窓口から読む
  const all = Object.values(BEAT_QUEST_FARM_SETS).flat().filter(beatQuestTrialFormOk), [form, setForm] = React.useState(all[0]), [rarity, setRarity] = React.useState('N'), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false), [made, setMade] = React.useState('');
  const ports = Object.values(BEAT_QUEST_PORT_LEGENDS).filter((x) => beatQuestPortOpen(story, x.ep));
  const [portNo, setPort] = React.useState(0), [route, setRoute] = React.useState('');
  const port = rarity === 'L' && ports.find((x) => x.ep === portNo);
  const uqs = beatQuestUqList(story), [uq, setUq] = React.useState(uqs.at(beatQuestUqOn() ? 0 : -1)), only = rarity === 'Q', [hold, setHold] = React.useState(''); // hold … いま作った武器の uid。作った直後の少しの間だけ持つ(続けて2回押しても、2本目を作らない) / Q … ボス専用武器の札
  const needs = (port ? beatQuestPortNeeds(st, port.ep) : only ? beatQuestUqNeeds(st, uq) : beatQuestCraftNeeds(st, form, rarity)) || [], lack = needs.find((n) => n.have < n.need), full = st.arms.items.length >= BEAT_QUEST_WEAPON_BAG_MAX, w = port ? beatQuestPortArm(port.ep) : only ? beatQuestUqMake(uq) : { form, rarity, tier: 1, plus: 0, dup: 0 }, list = React.useRef(null);
  const got = made && !show.work ? st.arms.items.find((x) => x.uid === made) : null, lines = String(BEAT_QUEST_ARM_LINE_KIND[form] || '').split('|'); // got … いま作った品 / lines … 同じ種類に付く技の働き(どれが付くかは作るまで分からない)
  React.useEffect(() => { beatQuestListToPick(list.current); }, [form, wide, uq, only, portNo, rarity]);
  React.useEffect(() => { if (!hold) return undefined; const t = setTimeout(() => setHold(''), 1200); return () => clearTimeout(t); }, [hold]);
  const go = async () => { if (busy || (hold && hold === made)) return; setBusy(true); setBad(false); const uid = await show.run(() => (only ? beatQuestUqGo(uq) : beatQuestCraftGo(form, rarity, port ? port.ep : 0)), undefined, { k: 'craft', rarity: only ? 'L' : rarity }).catch(() => ''); setBusy(false); setBad(!uid); setMade(uid); setHold(uid || ''); };
  return (<div data-mh-screen data-beat-quest-gear="craft" className={`mhqg bqq crf bqf-${w.rarity}`}><BeatQuestGearStyle /><ViewCss>{BQF_CSS + BQQ_CSS + (wide ? BQQ_WIDE_CSS : '') + BQG_GROW_CSS + (wide ? BQG_GROW_WIDE_CSS : '')}</ViewCss>
    <div className="mhqg-hd"><ScreenHead title={beatQuestLabTitle(story, '作る', '育てる')} onBack={onBack} backLabel={backLabel} compact right={beatQuestGearHeadRight(<span className="mhqg-mat">{BQG_SHARD}<b className="num">{beatQuestShardTotal(st).toLocaleString()}</b></span>)} /></div>
    <BeatQuestGrowLeft kind="weapon" onKind={onKind}><div className={`sc shop${port ? ' port' : only ? ' uq' : ''}${lab ? ' lab' : ''}`} data-beat-quest-lab={lab || undefined}><img key={(!show.work && made) || 'x'} className={made && !show.work ? 'pop' : ''} src={bqgWeaponArt(w)} alt="" draggable={false} />{lab ? <BeatQuestLabCrew target={`${port ? port.uniq : only ? uq : form}${rarity}`} work={show.work} result={made ? 'ok' : ''} rare={rarity !== 'N' && rarity !== 'U'} n={st.arms.items.length} can={!lack && !full} lack={!!lack} /> : null}<div className="bql-tx"><h3 style={only ? JA_WRAP_STYLE : undefined}>{only ? beatQuestUqNameParts(uq).map((t, i) => <React.Fragment key={t}>{i ? <wbr /> : null}{t}</React.Fragment>) : beatQuestArmItemName(w)}</h3><p className="kd">{beatQuestArmKindName(w)}・{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}{port ? `・技ランク${port.rank}` : ''}</p>{port ? <><p>{port.move}</p><p className="y">{port.say}</p><BeatQuestArmUsers st={st} form={w.form} port /></> : only ? <><p className="y">{beatQuestUqRow(uq).say}</p><BeatQuestArmUsers st={st} form={w.form} /></> : got ? <BeatQuestArmTechLine w={got} style={BQA_TL_STAGE} /> : <><p className="ln" data-beat-quest-craft-lines style={JA_WRAP_STYLE}>{lines.map((x, i) => <span key={x} style={BQA_NB}>{i ? '・' : ''}{x}</span>)}{lines.length > 1 ? <span className="any" style={BQA_NB}> のどれかの技</span> : null}</p><BeatQuestArmUsers st={st} form={w.form} /></>}</div>{made && !show.work ? <div className="bqf"><i className="bqf-res" data-beat-quest-craft-made={made}>作成完了</i></div> : null}</div></BeatQuestGrowLeft>
    <div className="rt"><BeatQuestGrowTabs tab="craft" story={story} onTab={onTab} />
      <div className="bqq-tb" role="group" aria-label="レア度">{['N', 'U', 'R', 'L'].map((r) => { const ok = beatQuestCraftOpen(story, r); return <button key={r} type="button" data-beat-quest-craft-rarity={r} aria-pressed={rarity === r} disabled={!ok} onClick={() => { setRarity(r); setPort(r === 'L' && ports.length ? ports.at(-1).ep : 0); setMade(''); setBad(false); }}>{BEAT_QUEST_RARITY_BY_ID[r].name}{ok ? null : <small>第{BEAT_QUEST_CRAFT_OPEN.legend}話<span>で開く</span></small>}</button>; })}{beatQuestUqOn() || uqs.length ? <button type="button" data-beat-quest-craft-rarity="Q" aria-pressed={only} disabled={!beatQuestUqOpen(story)} onClick={() => { setRarity('Q'); setMade(''); setBad(false); }}>専用{beatQuestUqOpen(story) ? null : <small>第{BEAT_QUEST_CRAFT_OPEN.legend}話<span>で開く</span></small>}</button> : null}</div>
      {needs.map((n) => <div key={n.id} className="need" data-beat-quest-craft-need={n.id}>
        {bqqMatImg(n.id)}<div style={JA_WRAP_STYLE}>{beatQuestFoeNameWrap(BEAT_QUEST_MATS[n.id] || '強化のかけら')}<small>{beatQuestMatFrom(n.id, story, port)}</small></div>
        <b className={n.have < n.need ? 'ng' : ''}>{n.have}<small> / {n.need}</small></b>
        {onGo && n.have < n.need && (port || n.id !== 'shard')
          ? <ChipButton data-beat-quest-craft-go={n.id} onClick={() => port || beatQuestLateNo(beatQuestMatEpisode(n.id, story)) ? setRoute(n.id) : onGo(n.id)}>クエストへ</ChipButton>
          : <span />}
      </div>)}
      <div className="bd">{only ? <div className="wp uq" ref={list} aria-label="作る専用武器">{uqs.map((id) => { const x = beatQuestUqMake(id); return <button key={id} type="button" data-beat-quest-craft-uniq={id} aria-pressed={id === uq} onClick={() => { setUq(id); setMade(''); setBad(false); }}><img src={bqgWeaponArt(x)} alt="" draggable={false} /><small>{beatQuestArmItemName(x)}</small></button>; })}<BeatQuestGrowMore /></div> : <div className={wide && rarity === 'L' && ports.length ? 'wp port-wide' : 'wp'} ref={list} aria-label="作る武器の種類">
        {rarity === 'L' ? ports.map((x) => <button key={x.ep} type="button" className="port-arm" data-beat-quest-port-craft={x.ep} aria-pressed={x === port} aria-label={x.name} onClick={() => { setPort(x.ep); setMade(''); setBad(false); }}>
          <img src={bqgWeaponArt(beatQuestPortArm(x.ep))} alt="" draggable={false} /><small>第{x.ep}話</small>
        </button>) : null}
        {all.map((f) => <button key={f} type="button" data-beat-quest-craft-form={f} aria-pressed={!port && f === form} aria-label={beatQuestArmKindName({ form: f })} onClick={() => { setForm(f); setPort(0); setMade(''); setBad(false); }}><img src={bqgWeaponArt({ form: f, rarity: 'U', tier: 1 })} alt="" draggable={false} loading="lazy" /></button>)}<BeatQuestGrowMore /></div>}
        {route ? <BeatQuestPortRoute st={st} story={story} mat={route} weapon={port} onGo={onGo} onClose={() => setRoute('')} /> : null}
        {bad ? <p className="mhqg-warn" role="alert">作れませんでした。もう一度お試しください。</p> : null}
        <PlateButton data-beat-quest-craft-make disabled={busy || (!!hold && hold === made) || !!lack || full || !st.armOk || !st.farmOk} onClick={() => void go()}>{!st.armOk || !st.farmOk ? '記録を読み込めません' : full ? '持ち物が上限' : lack ? `あと ${(BEAT_QUEST_MATS[lack.id] || 'かけら').replace(/^(割れた|食べかけの)/, '')} ${lack.need - lack.have}${port ? '個' : 'つ'}` : '作る'}</PlateButton></div>
    </div></div>);
};

// ── 共有経験値を分ける ──
const BeatQuestShareScreen = ({ st, first = '', wide = false, onBack, backLabel = '装備へ', lab = '' }) => {
  const field = beatQuestFieldParty(st.party, st.starter).members, [key, setKey] = React.useState(first || beatQuestMemberKey(field[0])), [to, setTo] = React.useState(0), [sure, setSure] = React.useState(false), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false), [lvup, setLvup] = React.useState(null);
  React.useEffect(() => beatQuestOutfitWarm(600, BEAT_QUEST_POLISH_ART), []); // 振った後に出るレベルアップの姿を、先に着せておく
  const m = field.find((x) => beatQuestMemberKey(x) === key) || field[0], id = beatQuestMemberKey(m), p = beatQuestSharedPlan(st.party, st.farm, id, field), can = p.max > p.lv, lv = can ? Math.max(p.lv + 1, Math.min(p.max, to || p.lv + 1)) : p.lv, cost = p.costTo(lv), name = m.name || beatQuestMonName(m.sp);
  const go = async () => { if (busy) return; setBusy(true); BEAT_QUEST_FORCE_SHOW.hush = Infinity; const was = m, ok = await beatQuestSharedGo(id, lv).catch(() => false); BEAT_QUEST_FORCE_SHOW.hush = ok ? performance.now() + 500 : 0; setBusy(false); if (ok) { const now = BEAT_QUEST_STORE.get(), me = beatQuestFieldParty(now.party, now.starter).members.find((x) => beatQuestMemberKey(x) === id), grow = me ? beatQuestGrowOf(now, [[{ ...me, exp: was.exp }, me]], { exp: me.exp - was.exp, use: true }) : null; if (grow) setLvup({ n: Date.now(), grow }); } setBad(!ok); setSure(false); setTo(0); };
  return (<div data-mh-screen data-beat-quest-gear="share" data-bq-share-cost={cost.toLocaleString()} className="mhqg bqq"><BeatQuestGearStyle /><ViewCss>{BQQ_CSS + (wide ? BQQ_WIDE_CSS : '') + (lab ? BQL_ROOM_CSS : '')}</ViewCss>
    <div className="mhqg-hd"><ScreenHead title="共有経験値を振る" onBack={onBack} backLabel={backLabel} compact right={beatQuestGearHeadRight(null)} /></div>
    <div className="sc xs"><div className="m" data-bq-room="one"><BeatQuestBody m={m} /></div><div className="big">{name}<b>{can ? `Lv.${p.lv} → ${lv}` : `Lv.${p.lv}`}</b>{can ? <em>ライフと攻撃 +{Math.round((lv - p.lv) * BEAT_QUEST_ARM_LV_UP * 100)}%</em> : null}</div></div>
    <div className="rt"><div className="cl"><div className="r"><span>共有経験値</span><b data-beat-quest-share-have>{st.farm.exp.toLocaleString()}</b></div>
      <div className="st"><PlateButton thin aria-label="下げる" disabled={!can || lv <= p.lv + 1} onClick={() => setTo(lv - 1)}>−</PlateButton><b>Lv.{lv}</b><PlateButton thin aria-label="上げる" data-beat-quest-share-up disabled={!can || lv >= p.max} onClick={() => setTo(lv + 1)}>＋</PlateButton><PlateButton thin disabled={!can || lv >= p.max} onClick={() => setTo(p.max)}>最大</PlateButton></div>
      <div className="r"><small>隊で1番高い Lv.{p.top} まで</small><small>使った後 {(st.farm.exp - (can ? cost : 0)).toLocaleString()}</small></div></div>
      <div className="bd"><div className="fc" aria-label="振る相手">{field.map((x) => { const k = beatQuestMemberKey(x); return <button key={k} type="button" data-beat-quest-share-to={k} aria-pressed={k === id} aria-label={x.name || beatQuestMonName(x.sp)} onClick={() => { setKey(k); setTo(0); setBad(false); }}><BeatQuestFace m={x} size={40} />Lv.{beatQuestLevelOf(x.exp).lv}</button>; })}</div>
        {!st.farmOk ? <BeatQuestFarmBad st={st} /> : bad ? <p className="mhqg-warn" role="alert">振れませんでした。もう一度お試しください。</p> : null}
        <PlateButton data-beat-quest-share-go disabled={!can || busy || !st.farmOk} onClick={() => setSure(true)}>{can ? `${cost.toLocaleString()} を振る ▶` : p.lv >= p.top ? '1番高い Lv' : '素材不足'}</PlateButton></div></div>
    {sure ? <ModalSheet size="fit" title="共有経験値を振る？" onClose={() => setSure(false)} dataProps={{ 'data-beat-quest-share-sure': '' }} footer={<><ModalSheetButton back disabled={busy} onClick={() => setSure(false)}>キャンセル</ModalSheetButton><ModalSheetButton kind="go" data-beat-quest-share-yes disabled={busy} onClick={() => void go()}>振る</ModalSheetButton></>}><p style={{ margin: 0, fontSize: 13, lineHeight: 1.7 }}>共有経験値 {cost.toLocaleString()} で、{name}が Lv.{lv} になります。振った経験値は戻せません。</p></ModalSheet> : null}
    {lvup ? <BeatQuestGrow key={lvup.n} grow={lvup.grow} onDone={() => setLvup(null)} /> : null}
  </div>);
};
// 修行の場の札: 今日の残りと修行チケット
const BeatQuestTrainTicket = ({ left, ticket }) => (<div className="bqq-tk" data-beat-quest-train-ticket={ticket}><ViewCss>{BQQ_CSS}</ViewCss><span>{left ? `今日 あと${left}回` : '今日は 0回'} {[0, 1, 2, 3, 4].map((i) => <i key={i} className={i < left ? 'on' : ''} />)}</span><span>{bqqMatImg('ticket')}×{ticket}</span></div>);

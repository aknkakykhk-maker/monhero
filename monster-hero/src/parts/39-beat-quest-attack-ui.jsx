// ── ビートクエスト: ビートアタックの画面(入口・演奏中・結果)と、演奏とのつなぎ(社長 r1226-690・712・713・724・725)。計算と保存の形は 39-beat-quest-attack.jsx ──
// 演奏はビートラッシュの道を借りる(39-beat-quest-rush-ui.jsx の BeatQuestRushBack・BeatQuestRushFront・beatQuestRushOnJudge・beatQuestRushDone が、R.attack の時にここへ渡す)
// 大ボスの登場(39-beat-quest-cut.jsx)・宝箱・記録更新(39-beat-quest-celebrate.jsx)は、戦いと同じ共通の部品
const BEAT_QUEST_ATTACK_AT = { v: false };   // ビートアタックを開いている間の印(演奏から戻ると画面が作り直されるため)。保存しない
const BEAT_QUEST_ATTACK_LAST = { v: null };  // 終わった1回 { run, got, state, song, difficulty, team, power }。結果の画面が読む。端末には残さない
const BEAT_QUEST_ATTACK_DIFF = { v: '' };    // 選んだ難易度(開いている間だけ覚える)

// 絵(社長 r1226-713・724)。背景は縦横で別の絵。大ボスの4つの姿は、余白も含めて同じ位置・同じ大きさで重ねる。読むのは、その週の1体分だけ
const BEAT_QUEST_ATTACK_ARTS = Object.freeze({
  'attack-1': 'images/beat-quest-attack/attack-1.webp', 'attack-1-wide': 'images/beat-quest-attack/attack-1-wide.webp', 'attack-2': 'images/beat-quest-attack/attack-2.webp', 'attack-2-wide': 'images/beat-quest-attack/attack-2-wide.webp',
  'attack-3': 'images/beat-quest-attack/attack-3.webp', 'attack-3-wide': 'images/beat-quest-attack/attack-3-wide.webp', 'attack-4': 'images/beat-quest-attack/attack-4.webp', 'attack-4-wide': 'images/beat-quest-attack/attack-4-wide.webp',
  'boss-1': 'images/beat-quest-attack/boss-1.webp', 'boss-1-attack': 'images/beat-quest-attack/boss-1-attack.webp', 'boss-1-charge': 'images/beat-quest-attack/boss-1-charge.webp', 'boss-1-hit': 'images/beat-quest-attack/boss-1-hit.webp', 'boss-1-face': 'images/beat-quest-attack/boss-1-face.webp',
  'boss-2': 'images/beat-quest-attack/boss-2.webp', 'boss-2-attack': 'images/beat-quest-attack/boss-2-attack.webp', 'boss-2-charge': 'images/beat-quest-attack/boss-2-charge.webp', 'boss-2-hit': 'images/beat-quest-attack/boss-2-hit.webp', 'boss-2-face': 'images/beat-quest-attack/boss-2-face.webp',
  'boss-3': 'images/beat-quest-attack/boss-3.webp', 'boss-3-attack': 'images/beat-quest-attack/boss-3-attack.webp', 'boss-3-charge': 'images/beat-quest-attack/boss-3-charge.webp', 'boss-3-hit': 'images/beat-quest-attack/boss-3-hit.webp', 'boss-3-face': 'images/beat-quest-attack/boss-3-face.webp',
  'boss-4': 'images/beat-quest-attack/boss-4.webp', 'boss-4-attack': 'images/beat-quest-attack/boss-4-attack.webp', 'boss-4-charge': 'images/beat-quest-attack/boss-4-charge.webp', 'boss-4-hit': 'images/beat-quest-attack/boss-4-hit.webp', 'boss-4-face': 'images/beat-quest-attack/boss-4-face.webp',
  'best-frame': 'images/beat-quest-attack/best-frame.webp', 'damage-frame': 'images/beat-quest-attack/damage-frame.webp', 'chest-closed': 'images/beat-quest-attack/chest-closed.webp', 'chest-open': 'images/beat-quest-attack/chest-open.webp', 'chest-glow': 'images/beat-quest-attack/chest-glow.webp',
  'tier-wood': 'images/beat-quest-attack/tier-wood.webp', 'tier-bronze': 'images/beat-quest-attack/tier-bronze.webp', 'tier-silver': 'images/beat-quest-attack/tier-silver.webp', 'tier-gold': 'images/beat-quest-attack/tier-gold.webp', 'tier-rainbow': 'images/beat-quest-attack/tier-rainbow.webp',
});
const beatQuestAttackArt = (name) => BEAT_QUEST_ATTACK_ARTS[name] || '', beatQuestAttackBg = (boss, wide) => beatQuestAttackArt(`attack-${boss.pic}${wide ? '-wide' : ''}`), beatQuestAttackPose = (boss, pose = '') => beatQuestAttackArt(`boss-${boss.pic}${pose ? `-${pose}` : ''}`);
const BEAT_QUEST_ATTACK_POSES = Object.freeze(['', 'charge', 'attack', 'hit']); // 演奏中に使う姿の並び(絵は始めに全部置く)
const BEAT_QUEST_ATTACK_FOCUS = Object.freeze({ donga: 0.5, triton: 0.6, campane: 0.5, organu: 0.5 }); // 顔のある横の位置(絵の幅を1として)。演奏中は、ここがレーンの外に出るように置く
// 技の光が飛ぶ間の向き(左へ飛ぶ時の、始めと終わりの角度)。絵は属性の手描きの絵(39-beat-quest-battle.jsx の BEAT_QUEST_EL_ART)。大ボスが右へ飛ばす時は、左右を返して同じ動き
const BEAT_QUEST_ATTACK_FLY = Object.freeze({ fire: [90, 90], water: [-8, 6], earth: [30, -150], wind: [0, -420], light: [0, -160], dark: [0, -220] });
const beatQuestAttackElOf = (m) => { const el = (m && (m.el || beatQuestElOf(m.sp))) || ''; return BEAT_QUEST_EL_ART[el] ? el : 'light'; };
// 効果音(社長 r1226-729)。大きさは効果音の設定に従う
const beatQuestAttackSe = (name, db = 0) => { if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return; const t = Date.now(); void Promise.resolve(Audio_.fgPlaySeFile(`audio/se-x-beat-${name}.mp3`, { db, wanted: () => Date.now() - t < 600 })).catch(() => {}); };
const BEAT_QUEST_ATTACK_TIER_SE = Object.freeze({ wood: 'wood', bronze: 'copper', silver: 'silver', gold: 'gold', rainbow: 'rainbow' });

// ── 演奏へ渡す・演奏から戻る ──
const beatQuestAttackSongOf = (week) => { const id = beatQuestAttackOf(week).songId; return typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find((s) => s.songId === id) || null : null; };
// 選べる難易度。譜面がある物だけ。HELL は、今までどおり、その曲の MASTER をクリアすると開く(SINGULARITY は HELL と同じ譜面なので出さない)
const beatQuestAttackDiffs = (song, records) => (song ? RHYTHM_SELECTABLE_DIFFICULTY_IDS.filter((id) => beatQuestAttackDiffMul(id) && rhythmChartPlayable(song, id)).map((id) => ({ id, level: song.difficulties[id].level, mul: beatQuestAttackDiffMul(id), open: id !== 'HELL' || rhythmDifficultyUnlocked(song.songId, id, records) })) : []);
// 演奏へ渡す形。1手のダメージと受ける傷はここで出し切る(曲の前に1回・0.1秒ほど)。作れない時は null
const beatQuestAttackConfig = (diff) => {
  const s = BEAT_QUEST_STORE.get(), week = beatQuestWeekKey(), W = beatQuestAttackOf(week), song = beatQuestAttackSongOf(week), chart = song && song.difficulties[diff];
  if (!beatQuestAttackReady(s) || s.battle || !song || !beatQuestAttackDiffMul(diff) || !rhythmChartPlayable(song, diff)) return null;
  const party = beatQuestFieldParty(s.party, s.starter), equip = beatQuestEquipOf(s, true); if (!party.members.length) return null;
  const sec = (Number(song.playDurationMs) || Number(chart.durationMs) || 0) / 1000, power = beatQuestAttackPower({ party, equip, boss: W.boss }), difficulty = { ...(RHYTHM_DIFFICULTIES.concat(RHYTHM_EXTRA_DIFFICULTIES).find((d) => d.id === diff) || { id: diff }) };
  // 武器は、戦いと同じ「手に持った1枚」で出す(39-beat-quest-wield.jsx の begin)。持ち方の無い子だけ、体の横に武器の絵を置く
  const allies = party.members.map((m) => { const key = beatQuestMemberKey(m), arms = equip.arms ? beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots) : [], x = { ...m }; BEAT_QUEST_WIELD.begin(x, arms, equip, key); return { ...x, arm: x.wield || x.worn ? null : arms[0] || null }; });
  const rush = beatQuestAttackStart({ week, bossId: W.boss.id, songId: song.songId, diff, seed: (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, power, notes: chart.totalNotes, sec, allies: allies.length });
  return { song, difficulty, dungeon: { damageScale: 1, quest: { turn: true, rush, ep: 0, label: '', team: allies, attackBoss: W.boss, song, difficulty } } };
};
// 曲を最後まで終えた時か、倒れて終わった時だけ呼ばれる(途中でやめた時は来ない)。渡すのは1回だけ
const beatQuestAttackDone = async (result, quest) => {
  const run = beatQuestAttackEnd(quest.rush); if (!run) return;
  BEAT_QUEST_ATTACK_AT.v = true; const last = BEAT_QUEST_ATTACK_LAST.v = { run, got: null, state: 'saving', on: null, team: quest.team, boss: quest.attackBoss, song: quest.song, difficulty: quest.difficulty };
  void beatQuestTripSong(quest.song, quest.difficulty, !run.fell).then((n) => { last.trip = n; if (n && typeof last.on === 'function') last.on(); });
  await beatQuestAttackSave(last);
};
// 受け取りを保存する。失敗したら結果の画面の「受け取り直す」でもう一度呼ぶ(同じ1回は2度受け取らない)
const beatQuestAttackSettle = async (run) => { let out = null; const ok = await BEAT_QUEST_STORE.update((s) => { const r = beatQuestAttackLoot(s, run); if (!r) return null; out = r.out; return r.patch; }); return ok ? out : null; };
const beatQuestAttackSave = async (last) => {
  const set = (state, got = last.got) => { last.state = state; last.got = got; if (typeof last.on === 'function') last.on(); };
  set('saving'); const got = await beatQuestAttackSettle(last.run).catch(() => null); set(got ? 'done' : 'failed', got); if (got) void beatQuestAttackRankSend().then((v) => { if (v && typeof last.on === 'function') last.on(); });
};

// ── 今週の順位 ── 送るのは、ランキングの印(beatQuestRankOn)が入っている時だけ。無限回廊と同じ送り方。同じ点なら先に着いた人が上
const BEAT_QUEST_ATTACK_RANK = { week: '', at: 0, place: 0, busy: false };
const beatQuestAttackRankSend = async () => {
  const a = beatQuestAttackNow(BEAT_QUEST_STORE.get()), R = BEAT_QUEST_ATTACK_RANK; if (!beatQuestAttackOn() || !beatQuestRankOn() || !a.best || R.busy || (R.week === a.week && R.place && a.best <= a.sent && Date.now() - R.at < 60000)) return null;
  R.busy = true; const res = await beatQuestRankPut({ kind: 'attack', score: a.best, party: a.by, period: a.week }).catch(() => null); R.busy = false;
  if (!res || (res.ok !== true && !BEAT_QUEST_RANK_GIVE_UP.includes(res.reason))) return res; // 通信・回数の時は、次に開いた時にもう一度
  if (res.ok === true) Object.assign(R, { week: a.week, place: Number(res.place) || 0, at: Date.now() });
  if (a.sent < a.best) await BEAT_QUEST_STORE.update((s) => { const n = beatQuestAttackNow(s); return s.attackOk && n.week === a.week && n.sent < a.best ? { attack: { ...n, sent: a.best } } : null; });
  return res;
};

const BEAT_QUEST_ATTACK_CSS = `
.bqat{--旅紙:url("images/ui/beat-quest-battle/battle-foe-note.png");--旅木:url("images/ui/beat-quest-battle/battle-btn.png");--選:url("images/ui/beat-quest-battle/battle-btn-selected.png");--旅墨:#35291b;position:relative;height:100%;display:flex;flex-direction:column;overflow:hidden;background:#272b22;color:#fff3d5;font-weight:700}
.bqat *{box-sizing:border-box}.bqat p{margin:0}.bqat .mh-screen-head{flex:none;min-height:50px;margin:0;padding:3px 8px;border:0;background:#283a31 url("images/ui/beat-quest-battle/battle-header.png") center/cover}
.bqat .mh-screen-head button{min-width:44px;min-height:44px;color:#fff3d5}.bqat .mh-screen-head :is(.mh-button,[data-rhythm-orientation-toggle]){border:0;border-radius:0;background:none;box-shadow:none}.bqat .mh-screen-head [data-rhythm-orientation-toggle]{border:0 solid transparent;border-image:var(--旅木) 24 fill/10px}
.bqat .cols{flex:1 1 0;min-height:0;display:flex;flex-direction:column}.bqat .st{position:relative;flex:1 1 0;min-height:0;overflow:hidden;container-type:size}.bqat .st>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}
.bqat .boss{--b:min(104cqw,74cqh);position:absolute;left:50%;top:14cqh;width:var(--b);height:var(--b);transform:translateX(-50%);filter:drop-shadow(0 10px 6px #0007)}.bqat .boss img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.bqat .st::after{content:'';position:absolute;inset:auto 0 0;height:30cqh;background:linear-gradient(#0000,#0009);pointer-events:none}
.bqat .nm{position:absolute;z-index:2;left:10px;top:8px;display:flex;align-items:center;gap:6px;font-size:clamp(22px,7cqw,30px);line-height:1.15;font-weight:900;color:#fff6dc;text-shadow:0 2px 0 #3b2614,0 0 4px #000,0 0 2px #000;white-space:nowrap}
.bqat .dl{position:absolute;z-index:2;left:10px;top:calc(12px + clamp(22px,7cqw,30px) * 1.15);padding:2px 8px;background:#16120fdd;font-size:13px;line-height:18px}.bqat .jk{position:absolute;z-index:2;right:8px;top:8px;width:96px;display:grid;gap:2px;justify-items:center}.bqat .jk img{width:68px;height:68px;object-fit:cover;border:2px solid #d9b25c}.bqat .jk b{max-width:100%;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:11px;line-height:14px;padding:1px 4px;background:#16120fdd;text-align:center;word-break:auto-phrase}
.bqat .mates{position:absolute;z-index:1;left:0;right:0;bottom:1cqh;height:29cqh;display:grid;grid-template:minmax(0,1fr)/repeat(3,minmax(0,1fr));align-items:end;padding:0 5cqw}.bqat .mates>span{display:block;height:88%;min-width:0}.bqat .mates>span:nth-child(2){height:100%}.bqat .mates .art{width:100%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 5px 3px #0008)}
.bqat.off :is(.mh-screen-head,.side,.jk,.dl,.nm,.mates,.boss){display:none}.bqat.off .cols{display:flex}.bqat .side{flex:none;display:grid;gap:8px;padding:8px 12px calc(10px + var(--mh-sa-bottom,0px));background:#272b22}
.bqat .best{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;min-height:64px;padding:8px 14px;border:0 solid transparent;border-image:var(--旅紙) 24 fill/12px;color:var(--旅墨)}.bqat .best small{display:block;font-size:11px;line-height:15px}.bqat .best b{font-size:28px;line-height:32px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}.bqat .best button{min-width:84px;min-height:44px;padding:0 4px;border:0;border-left:1px solid #b9935f;background:none;color:inherit;font:inherit;text-align:center}.bqat .best button b{display:block;font-size:20px;line-height:26px}
.bqat .tiers{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}.bqat .tiers span{position:relative;display:grid;justify-items:center;font-size:11px;line-height:14px;font-weight:900;font-variant-numeric:tabular-nums;color:#cfc4a8}.bqat .tiers img{width:44px;height:44px;object-fit:contain;filter:grayscale(1) brightness(.5)}.bqat .tiers .on{color:#ffe08a}.bqat .tiers .on img{filter:none}
.bqat .tiers i{position:absolute;right:calc(50% - 36px);top:20px;display:grid;place-items:center;width:22px;height:22px}.bqat .tiers i :is(img,svg){width:22px;height:22px;object-fit:contain;filter:drop-shadow(0 1px 1px #000)}.bqat .tiers .on i{display:none}
.bqat .dfs{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}.bqat .dfs button{display:grid;align-content:center;justify-items:center;min-width:0;min-height:52px;padding:0 1px;border:0 solid transparent;border-image:var(--旅木) 24 fill/10px;background:none;color:#e8dcc0;font:inherit;font-size:10px;line-height:13px}.bqat .dfs b{font-size:16px;line-height:19px;font-weight:900}.bqat .dfs small{font-size:10px;line-height:12px}.bqat .dfs [aria-pressed=true]{border-image-source:var(--選);color:#fff}.bqat .dfs [aria-pressed=true] small{color:#fde047}.bqat .dfs button:active{transform:translateY(2px)}.bqat .dfs button:disabled{opacity:.45}
.bqat .side .mhg-plate{width:100%;min-width:0}.bqat .nt{font-size:11px;line-height:16px;text-align:center;word-break:auto-phrase}
.bqat.w:not(.off) .cols{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr)}.bqat.w .st{height:100%}.bqat.w .side{align-content:center;overflow-y:auto;padding-block:6px;gap:6px}.bqat.w .mh-screen-head{min-height:46px}.bqat.w .boss{--b:min(62cqw,100cqh);left:auto;right:1cqw;top:auto;bottom:1cqh;transform:none}.bqat.w .boss.flip img{transform:scaleX(-1)}.bqat.w .jk{right:auto;left:10px;top:74px;width:92px;justify-items:start}.bqat.w .jk img{width:56px;height:56px}.bqat.w .mates{right:auto;width:52cqw;height:46cqh;padding:0 0 0 1cqw}
.bqat.w .best{min-height:54px;padding-block:4px}.bqat.w .tiers img{width:36px;height:36px}.bqat.w .tiers i{top:12px;right:calc(50% - 32px)}.bqat.w .dfs button{min-height:46px}
/* 結果 */
.bqat .dmg{position:absolute;z-index:2;left:50%;top:7px;transform:translateX(-50%);width:min(96cqw,430px,88cqh);aspect-ratio:3;padding-top:2.4%;display:grid;align-content:center;justify-items:center;background:url("images/beat-quest-attack/damage-frame.webp") center/100% 100% no-repeat,linear-gradient(#120d08d0,#120d08d0) center/88% 60% no-repeat}.bqat .dmg small{font-size:13px;line-height:17px}.bqat .dmg b{font-size:clamp(34px,12cqw,50px);line-height:1;font-weight:900;color:#ffe08a;font-variant-numeric:tabular-nums;text-shadow:0 3px 0 #3b2614}
.bqat .sums{position:absolute;z-index:2;left:0;right:0;top:calc(min(96cqw,430px,88cqh) / 3 + 8px);display:flex;justify-content:center;gap:4px;font-size:11px;line-height:16px}.bqat .sums span{padding:1px 7px;background:#16120fd9;white-space:nowrap}
.bqat .got-t{position:absolute;z-index:2;left:8px;bottom:8px;display:flex;align-items:center;gap:6px}.bqat .got-t img{width:clamp(64px,22cqw,96px);height:auto;aspect-ratio:1;object-fit:contain;filter:drop-shadow(0 3px 3px #0009)}.bqat .got-t.pop img{animation:bqatPop .42s cubic-bezier(.2,1.6,.4,1) both}@keyframes bqatPop{from{transform:scale(2.2);opacity:0}}
.bqat .new{position:absolute;z-index:2;right:10px;bottom:12px;transform:rotate(5deg);padding:3px 9px;background:#c23b22;border:3px solid #fff0d0;color:#fff;font-size:16px;font-weight:900}
.bqat.res .boss{--b:min(92cqw,66cqh);top:auto;bottom:0}.bqat.res.w .boss{--b:min(50cqw,72cqh);right:12cqw}.bqat.res .st::after{height:16cqh}
.bqat .box{display:grid;grid-template-columns:92px minmax(0,1fr);gap:6px;align-items:center;padding:8px 10px;border:0 solid transparent;border-image:var(--旅紙) 24 fill/12px;color:var(--旅墨)}.bqat .box>img{width:92px;height:92px;object-fit:contain}.bqat .box .xp{font-size:13px;line-height:20px;font-weight:900}
.bqat .loot{display:flex;flex-wrap:wrap;gap:6px;max-height:106px;overflow-y:auto;scrollbar-width:none}.bqat .loot>span{position:relative;width:46px;height:46px;display:grid;place-items:center;background:#17120cc9;border-bottom:3px solid var(--r,#9ca3af)}.bqat .loot>span>:is(img,svg){width:84%;height:84%;object-fit:contain}.bqat .loot em{position:absolute;right:2px;bottom:0;color:#fff;font:900 13px/16px sans-serif;text-shadow:0 0 2px #000,0 1px 2px #000}.bqat .loot .r{--r:#c084fc}.bqat .loot .l{--r:#facc15}
.bqat .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.3fr);gap:8px}
@media(max-width:345px){.bqat .side{padding-inline:8px;gap:6px}.bqat .tiers img{width:36px;height:36px}.bqat .tiers i{top:14px;right:calc(50% - 30px)}.bqat .best{min-height:56px;padding-block:4px}.bqat .best b{font-size:24px;line-height:28px}.bqat .box{grid-template-columns:72px minmax(0,1fr)}.bqat .box>img{width:72px;height:72px}.bqat .jk{width:84px}.bqat .jk img{width:54px;height:54px}.bqat .loot>span{width:42px;height:42px}}
/* 演奏中(土台は .bqr-) */
.bqa-foe{position:absolute;left:calc(19% - 84% * var(--fx,.5));top:calc(64px + var(--mh-sa-top,0px));width:84%;height:42%}.bqa-foe img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;opacity:.004}.bqa-foe img.on{opacity:1}
.bqr-back.wide .bqa-foe{left:calc(17% - 46% * var(--fx,.5));top:auto;bottom:3%;width:46%;height:92%}
.bqa-sum{position:absolute;left:0;top:calc(6px + var(--mh-sa-top,0px));padding:4px 10px 5px calc(8px + var(--mh-sa-left,0px));background:#1f1a12ee;border-right:3px solid #d9b25c;white-space:nowrap}.bqa-sum small{display:block;font-size:11px;line-height:14px}.bqa-sum b{display:block;font-size:24px;line-height:26px;font-weight:900;color:#ffe08a;font-variant-numeric:tabular-nums}
.bqa-life{display:block;margin-bottom:6px;font-size:11px;line-height:14px;font-weight:900;text-shadow:0 0 2px #000,0 0 3px #000,0 1px 2px #000}.bqa-life i{position:relative;display:block;height:10px;margin-top:1px;background:#120d08;border:1px solid #826441;overflow:hidden}.bqa-life i i{position:absolute;inset:0;margin:0;border:0;background:#fff;transform-origin:0 50%;transition:transform .4s ease-out .2s}.bqa-life i i+i{background:#6fbf5a;transition:transform .12s ease-out}.bqa-life[data-low="1"] i i+i{background:#d2452f}
.bqa-foe,.bqr-back[data-bqa-back] .bqr-ally{transform-origin:50% 100%}.bqa-foe img{transform-origin:50% 100%}.bqr-back[data-bqa-back]:not(.wide) .bqr-ally{right:4px}
.bqa-fx{position:absolute;inset:0;container-type:size;--s:50cqw}.bqa-fx img{position:absolute;left:0;top:0;width:var(--s);height:var(--s);margin:calc(var(--s) / -2) 0 0 calc(var(--s) / -2);object-fit:contain;opacity:.004}.bqr-back.wide .bqa-fx{--s:62cqh}
.bqa-warn{position:absolute;left:calc(5px + var(--mh-sa-left,0px));top:calc(36% + var(--mh-sa-top,0px));opacity:0;transform:rotate(-7deg);transform-origin:30% 50%;color:#ffe9b8;font-size:27px;line-height:1.02;font-weight:900;white-space:pre;-webkit-text-stroke:7px #9c1c12;paint-order:stroke fill}.bqr-front.wide .bqa-warn{left:calc(8px + var(--mh-sa-left,0px));top:50%;font-size:36px}
.bqa-red{position:absolute;inset:0;opacity:0;background:radial-gradient(ellipse at 50% 60%,#0000 22%,#b3261ee6)}.bqa-down{position:absolute;inset:0;display:grid;place-items:center;opacity:0;background:#100a08b8}.bqa-down b{font-size:44px;font-weight:900;color:#fff0d0;-webkit-text-stroke:6px #7c2d12;paint-order:stroke fill}
main[data-bq-attack] .bqr-low{top:calc(36% + var(--mh-sa-top,0px))}main[data-bq-attack] .bqr-front.wide .bqr-low{top:calc(6px + var(--mh-sa-top,0px));right:calc(62px + var(--mh-sa-right,0px))}main[data-bq-attack] .bqr-front.wide .bqa-life{margin-bottom:4px}@media(max-width:340px){.bqa-sum b{font-size:19px;line-height:21px}.bqa-warn{font-size:21px;-webkit-text-stroke-width:6px}main[data-bq-attack] .bqr-low{top:44%}}`;

// ── 演奏中 ── 奥: 舞台・大ボス・攻撃する1体。絵は始めに全部置き、出す物だけ見せる(隠す時も見えない薄さで描いておく。0 にすると、初めて出す時に絵の展開が間に合わず、大ボスが一瞬消える)
const BeatQuestAttackBack = ({ quest }) => {
  const wide = useBeatQuestWideView(), ref = React.useRef(null), boss = quest.attackBoss;
  React.useLayoutEffect(() => { const main = ref.current && ref.current.closest('main'); if (!main) return undefined; for (const k of ['data-bq-rush', 'data-bq-attack']) main.setAttribute(k, '1'); return () => { for (const k of ['data-bq-rush', 'data-bq-attack']) main.removeAttribute(k); }; }, []);
  React.useEffect(() => { BEAT_QUEST_TURN_LIVE.playing = true; return () => { BEAT_QUEST_TURN_LIVE.playing = false; }; }, []);
  return (<div ref={ref} data-beat-quest-back data-bqr-back data-bqa-back aria-hidden="true" className={`mhbq bqv-back bqr-back${wide ? ' wide' : ''}`} style={{ backgroundImage: `url("${beatQuestAttackBg(boss, wide)}")` }}>
    <ViewCss>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_RUSH_CSS + BEAT_QUEST_ATTACK_CSS}</ViewCss>
    <i className="bqa-red" />
    <div className="bqa-foe" style={{ '--fx': BEAT_QUEST_ATTACK_FOCUS[boss.id] || 0.5 }}>{BEAT_QUEST_ATTACK_POSES.map((p, i) => <img key={p} className={i ? '' : 'on'} src={beatQuestAttackPose(boss, p)} alt="" draggable={false} decoding="async" />)}</div>
    <div className="bqr-ally">{quest.team.map((m, i) => <div key={i} className={i ? '' : 'on'}><BeatQuestSceneArt m={m} className="art" mirrored attacking />{m.arm ? <img className="wp" src={bqgWeaponArt(m.arm)} alt="" draggable={false} /> : null}</div>)}</div>
    {/* 技の光。レーンの奥に置くので、ノーツには重ならない。.t 味方が飛ばす / .h 大ボスに当たる / .z 当たった時の火花 / .g 大ボスがためる / .b 大ボスが飛ばす / .c 味方に当たる */}
    <div className="bqa-fx">{['t', 'h'].map((k) => quest.team.map((m, i) => <img key={k + i} className={k} src={BEAT_QUEST_EL_ART[beatQuestAttackElOf(m)][1]} alt="" draggable={false} decoding="async" />))}<img className="z" src={BEAT_QUEST_EL_ART.light[1]} alt="" draggable={false} decoding="async" />{['g', 'g', 'g', 'g', 'b', 'b', 'b', 'c'].map((k, i) => <img key={i} className={k} src={BEAT_QUEST_EL_ART[beatQuestAttackElOf(boss)][1]} alt="" draggable={false} decoding="async" />)}</div>
  </div>);
};
// 手前: 総ダメージ・隊のライフ・攻撃までの目盛り・玉と数字。演奏中は React を描き直さない(transform と opacity だけを動かす)
const BeatQuestAttackFront = ({ quest }) => {
  const wide = useBeatQuestWideView(), ref = React.useRef(null);
  React.useEffect(() => {
    const root = ref.current, back = root && root.closest('main')?.querySelector('[data-bqa-back]'); if (!root || !back) return undefined;
    const R = quest.rush, $ = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)], foe = back.querySelector('.bqa-foe'), poses = [...foe.children], ally = back.querySelector('.bqr-ally'), heroes = [...ally.children];
    const sum = $('.bqa-sum b'), life = $('.bqa-life'), bars = all('.bqa-life i i'), cells = all('.bqr-cells i'), waits = all('.bqr-wait span'), orbs = all('.o'), nums = all('.n'), warn = $('.bqa-warn'), red = back.querySelector('.bqa-red'), down = $('.bqa-down');
    const fxs = (k) => [...back.querySelectorAll(`.bqa-fx .${k}`)], flies = fxs('t'), lands = fxs('h'), [spark] = fxs('z'), gathers = fxs('g'), throws = fxs('b'), [blast] = fxs('c'), els = quest.team.map(beatQuestAttackElOf), foeEl = beatQuestAttackElOf(quest.attackBoss);
    let on1 = 0, nn = 0, box = null, who = 0, cell = 0, pose = 0, charging = false; const timers = new Set(), anims = [], loops = [];
    const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
    const run = (el, k, o) => { const a = el.animate(k, o); anims.push(a); if (anims.length > 60) { const x = anims.shift(); try { x.cancel(); } catch (_) { /* もう終わっている */ } } };
    const measure = () => { const r = RHYTHM_VIEW_ROTATION.rectOf(root), c = (el) => { const b = RHYTHM_VIEW_ROTATION.rectOf(el); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, b.width, b.height]; }; box = { ally: c(ally), foe: c(foe), w: r.width, h: r.height }; };
    const stand = (i) => { if (i === pose) return; poses[pose].className = ''; pose = i; poses[i].className = 'on'; };
    const bar = () => { const v = `scaleX(${R.life})`; bars.forEach((x) => { x.style.transform = v; }); life.dataset.low = R.life < 0.35 ? '1' : '0'; };
    const paint = (n, color) => { if (n < cell) { cells.forEach((x) => { x.style.background = ''; }); cell = 0; } for (; cell < n; cell++) cells[cell].style.background = color; };
    // ためている間: 大ボスがふるえながら大きくなり、まわりから力が集まる。両わきが赤く脈打ち、「攻撃が来る!」が打ちつけられる。動く物は字のほか全部レーンの奥
    const calm = () => { charging = false; loops.splice(0).forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } }); warn.style.opacity = '0'; };
    const charge = () => {
      if (charging || !box) return; charging = true; warn.style.opacity = '1'; const loop = (el, k, o) => loops.push(el.animate(k, { iterations: Infinity, ...o })), [fx, fy] = spot();
      run(warn, [{ transform: 'rotate(-7deg) scale(2.6)', opacity: 0 }, { transform: 'rotate(-7deg) scale(.86)', opacity: 1, offset: 0.55 }, { transform: 'rotate(-7deg) scale(1)', opacity: 1 }], { duration: 280, easing: 'ease-in' });
      loop(warn, [{ transform: 'rotate(-7deg) scale(1)' }, { transform: 'rotate(-7deg) scale(1.12)' }], { duration: 380, delay: 280, direction: 'alternate', easing: 'ease-in-out' });
      loop(red, [{ opacity: 0.25 }, { opacity: 0.8 }], { duration: 380, direction: 'alternate', easing: 'ease-in-out' });
      loop(poses[1], [{ transform: 'translateX(-1.1%)' }, { transform: 'translateX(1.1%)' }], { duration: 55, direction: 'alternate' });
      loops.push(poses[1].animate([{ scale: '1' }, { scale: '1.14' }], { duration: 1400, easing: 'ease-out', fill: 'forwards' }));
      gathers.forEach((g, i) => { const a = -2.5 + i * 1.25, d = box.foe[3] * 0.62, t = (x, z) => `translate(${fx + Math.cos(a) * d * x}px,${fy + Math.sin(a) * d * x}px) scale(${z}) rotate(${40 * i * x}deg)`; loop(g, [{ transform: t(1, 0.42), opacity: 0 }, { transform: t(0.7, 0.34), opacity: 1, offset: 0.35 }, { transform: t(0.1, 0.12), opacity: 0.9 }], { duration: 640, delay: i * 160, easing: 'ease-in' }); });
    };
    const spot = () => [box.w * (wide ? 0.17 : 0.19), box.foe[1]]; // 大ボスの、レーンの外に見えている所の真ん中
    const rest = () => { if (beatQuestAttackCharging(R)) { stand(1); charge(); } else { stand(0); calm(); } };
    const fly = (img, el, from, to, o, back1) => { const [a, b] = BEAT_QUEST_ATTACK_FLY[el], m = back1 ? 'scaleX(-1) ' : '', t = (x, z) => `translate(${from[0] + (to[0] - from[0]) * x}px,${from[1] + (to[1] - from[1]) * x}px) ${m}rotate(${a + (b - a) * x}deg) scale(${z})`; run(img, [{ transform: t(0, o.z * 0.5), opacity: 0 }, { transform: t(0.12, o.z * 0.8), opacity: 1, offset: 0.2 }, { transform: t(1, o.z), opacity: 1 }], { duration: o.ms, delay: o.at, easing: 'ease-in' }); };
    const burst = (img, [x, y], z, at, ms, turn = 8) => { const t = (k, r1) => `translate(${x}px,${y}px) rotate(${r1}deg) scale(${z * k})`; run(img, [{ transform: t(0.35, -turn), opacity: 1 }, { transform: t(1.08, 0), opacity: 1, offset: 0.3 }, { transform: t(1.14, turn * 0.4), opacity: 1, offset: 0.62 }, { transform: t(1.32, turn), opacity: 0 }], { duration: ms, delay: at, easing: 'ease-out' }); };
    measure(); bar(); rest(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null; if (ro) ro.observe(root);
    BEAT_QUEST_RUSH_VIEW.on = (judgment, w, hit, just) => {
      const color = w <= 0 ? '#5b5b66' : just ? BEAT_QUEST_JUST_COLOR : BEAT_QUEST_JUDGE_COLOR[judgment] || '#fff'; if (!box) return;
      if (w > 0 && !R.fell) { const o = orbs[on1++ % orbs.length], [ax, ay] = box.ally; o.style.setProperty('--c', color); const sx = box.w * (wide ? 0.86 : 0.88), sy = box.h * (wide ? 0.74 : 0.66); run(o, [{ transform: `translate(${sx}px,${sy}px) scale(1.1)`, opacity: 1 }, { transform: `translate(${ax}px,${ay}px) scale(.7)`, opacity: 1, offset: 0.85 }, { transform: `translate(${ax}px,${ay}px) scale(1.4)`, opacity: 0 }], { duration: 300, easing: 'ease-in' }); }
      if (!hit) { if (!R.fell) paint(beatQuestAttackCells(R), color); return; }
      paint(BEAT_QUEST_RUSH.cells, color); const next = R.turn % R.allies, amp = Math.max(0.35, hit.rate), [fx, fy] = spot(), me = hit.who, [ax, ay, aw, ah] = box.ally, HIT = 370, BLOW = 560;
      // 味方: かがむ → レーンのわきに沿って前へ跳び出す → 技の光を飛ばす → 着地。レーンは上ほど細いので、斜め上へ跳べばレーンに隠れない。横画面は、上にある隊のライフに頭が重ならない高さまで
      const lx = aw * (wide ? 0.34 : 0.2) * (0.55 + 0.45 * amp), ly = ah * (wide ? 0.1 : 0.36) * (0.55 + 0.45 * amp), up = 1 + (wide ? 0.18 : 0.3) * amp, air = `translate(${-lx}px,${-ly}px) rotate(-9deg) scale(${up})`;
      run(ally, [{ transform: 'none', easing: 'ease-out' }, { transform: 'translate(3%,2%) scale(1.07,.88)', offset: 0.16, easing: 'cubic-bezier(.2,.9,.3,1)' }, { transform: air, offset: 0.4 }, { transform: air, offset: 0.6, easing: 'ease-in' }, { transform: 'scale(1.07,.9)', offset: 0.84 }, { transform: 'none' }], { duration: 600 });
      if (hit.dmg > 0) {
        fly(flies[me], els[me], [ax - lx - aw * 0.2, ay - ly - ah * 0.1], [fx, fy], { z: 0.3 + 0.35 * amp, ms: HIT - 200, at: 200 }); burst(lands[me], [fx, fy], 0.55 + 0.5 * amp, HIT, 460); if (amp > 0.6) burst(spark, [fx, fy - box.foe[3] * 0.05], 0.4 + 0.6 * amp, HIT, 220, 20);
        const n = nums[nn++ % nums.length], x = Math.max(6, fx - 46), y = fy - box.foe[3] * 0.06, z = 0.75 + 0.35 * amp, sumNow = Math.round(R.dealt).toLocaleString(); n.textContent = hit.dmg.toLocaleString(); later(() => { sum.textContent = sumNow; }, HIT);
        run(n, [{ transform: `translate(${x}px,${y + 14}px) scale(${z * 0.6})`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(${z * 1.25})`, opacity: 1, offset: 0.16 }, { transform: `translate(${x}px,${y}px) scale(${z})`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px,${y - 14}px) scale(${z})`, opacity: 0 }], { duration: 900, delay: HIT, fill: 'backwards' });
        run(foe, [{ transform: 'none' }, { transform: `translate(${-7 * amp}%,1%) rotate(${-4 * amp}deg)`, offset: 0.22 }, { transform: `translate(${2 * amp}%,0)`, offset: 0.6 }, { transform: 'none' }], { duration: 320, delay: HIT, easing: 'ease-out' });
      }
      const after = hit.blow ? BLOW + 940 : 640;
      if (hit.blow) { // ためていた攻撃が来る。成績が良いほど、減るライフも、揺れも小さい。揺れるのは奥(背景・大ボス・味方)だけで、レーンは動かさない
        const hard = Math.min(1, hit.hurt / 0.2), hitAt = BLOW + 400;
        later(() => { warn.style.opacity = '0'; }, HIT - 10); /* ダメージの数字と重ねない */ later(() => { calm(); stand(2); }, BLOW + 110); run(foe, [{ transform: 'none' }, { transform: 'translate(-5%,2%) scale(.92)', offset: 0.145 }, { transform: 'translate(-5%,2%) scale(1.05)', offset: 0.145, easing: 'cubic-bezier(.2,.9,.3,1)' }, { transform: 'translate(8%,5%) scale(1.36)', offset: 0.4 }, { transform: 'translate(8%,5%) scale(1.36)', offset: 0.66 }, { transform: 'none' }], { duration: 760, delay: BLOW });
        throws.forEach((t, i) => fly(t, foeEl, [fx, fy + (i - 1) * ah * 0.24], [ax, ay + (i - 1) * ah * 0.16], { z: [0.7, 1, 0.8][i], ms: 230, at: BLOW + 170 + i * 45 }, true)); burst(blast, [ax, ay], 0.8 + 0.4 * hard, hitAt, 480);
        run(red, [{ opacity: 0.4 }, { opacity: 1, offset: 0.12 }, { opacity: 0.55 + 0.45 * hard, offset: 0.4 }, { opacity: 0 }], { duration: 720, delay: hitAt }); const q = 4 + 7 * hard, sh = (x, y) => ({ transform: `translate(${x * q}px,${y * q}px) scale(1.05)` });
        run(back, [{ transform: 'none' }, sh(1, 0.4), sh(-0.9, -0.5), sh(0.7, -0.4), sh(-0.5, 0.4), sh(0.3, 0), { transform: 'none' }], { duration: 420, delay: hitAt });
        run(ally, [{ transform: 'none' }, { transform: `translate(${10 + 12 * hard}%,3%) rotate(${8 + 9 * hard}deg)`, offset: 0.2 }, { transform: `translate(${8 + 10 * hard}%,3%) rotate(${6 + 7 * hard}deg)`, offset: 0.55 }, { transform: 'none' }], { duration: 560, delay: hitAt, easing: 'ease-out' }); later(bar, hitAt + 30);
        if (hit.fell) { run(down, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: hitAt + 420, fill: 'both' }); later(() => { if (typeof BEAT_QUEST_RUSH_VIEW.end === 'function') BEAT_QUEST_RUSH_VIEW.end(); }, hitAt + 1500); return; }
        later(rest, after);
      } else if (hit.dmg > 0 && amp > 0.75) { later(() => stand(3), HIT); later(rest, after + 60); } else later(rest, after); // うまく決まった時はひるむ
      later(() => { paint(0, ''); const c = beatQuestAttackCells(R); if (c) paint(c, color); }, 340);
      later(() => { if (next === who) return; heroes[who].className = ''; if (waits[who]) waits[who].className = ''; who = next; heroes[who].className = 'on'; if (waits[who]) waits[who].className = 'now'; run(ally, [{ transform: 'translateX(46%)' }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); }, after); // 次の子が右から入る
    };
    BEAT_QUEST_RUSH_VIEW.reset = () => { // リスタート
      calm(); timers.forEach(clearTimeout); timers.clear(); anims.splice(0).forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } });
      heroes.forEach((x, i) => { x.className = i ? '' : 'on'; }); waits.forEach((x, i) => { x.className = i ? '' : 'now'; }); who = 0; paint(0, ''); sum.textContent = '0'; bar(); rest();
    };
    return () => { BEAT_QUEST_RUSH_VIEW.on = BEAT_QUEST_RUSH_VIEW.reset = null; if (ro) ro.disconnect(); calm(); timers.forEach(clearTimeout); anims.forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } }); };
  }, [quest, wide]);
  return (<div ref={ref} data-beat-quest-front data-bqr-front data-bqa-front aria-hidden="true" className={`bqr-front${wide ? ' wide' : ''}`}>
    <div className="bqa-sum"><small>総ダメージ</small><b>0</b></div>
    <div className="bqr-low"><div className="bqa-life">隊のライフ<i><i /><i /></i></div><div className="bqr-cells">{Array.from({ length: BEAT_QUEST_RUSH.cells }, (_, i) => <i key={i} />)}</div>
      <div className="bqr-wait">{quest.team.map((m, i) => <span key={i} className={i ? '' : 'now'}><BeatQuestFace m={m} size={44} /></span>)}</div></div>
    <div className="bqa-warn">{'攻撃が\n来る!'}</div>{Array.from({ length: 6 }, (_, i) => <i key={`o${i}`} className="o" />)}{[0, 1].map((i) => <b key={`n${i}`} className="n" />)}<div className="bqa-down"><b>ダウン</b></div>
  </div>);
};

// ── 入口と結果 ──
const BeatQuestAttackMates = ({ members }) => <div className="mates" aria-hidden="true">{[members[0], members[1], members[2]].map((m, i) => <span key={i}>{m ? <BeatQuestBody m={m} size={300} className="art" /> : null}</span>)}</div>;
const beatQuestAttackMan = (n) => `${n / 10000}万`;
// 点の段。今週もう受け取った段は色が付き、まだの段は、もらえる物を右下に小さく出す
const BeatQuestAttackTiers = ({ n }) => <div className="tiers" data-beat-quest-attack-tiers={n}>{BEAT_QUEST_ATTACK_TIERS.map((t, i) => <span key={t.id} className={i < n ? 'on' : ''} role="img" aria-label={`${t.name}の段 ${beatQuestAttackMan(t.at)}点${i < n ? '(受け取った)' : ''}`}><img src={beatQuestAttackArt(`tier-${t.id}`)} alt="" draggable={false} />{beatQuestAttackMan(t.at)}<i>{t.hard ? <img src={BEAT_QUEST_ITEM_PAINT[t.hard[t.hard.length - 1]]} alt="" draggable={false} /> : BQG_SHARD}</i></span>)}</div>;
const BeatQuestAttackGate = ({ st, onBack, onPlay }) => {
  const wide = useBeatQuestWide(), week = beatQuestWeekKey(), W = beatQuestAttackOf(week), song = beatQuestAttackSongOf(week), a = beatQuestAttackNow(st), ready = beatQuestAttackReady(st), field = beatQuestFieldParty(st.party, st.starter);
  const [records, setRecords] = React.useState(null), [diff, setDiff] = React.useState(BEAT_QUEST_ATTACK_DIFF.v || a.diff || 'NORMAL'), [bad, setBad] = React.useState(false), [off, setOff] = React.useState(false), [rank, setRank] = React.useState(false), [, setPlaced] = React.useState(0);
  React.useEffect(() => { let on = true; void loadRhythmBestRecordsNow().then((r) => { if (on) setRecords(r); }).catch(() => {}); void beatQuestAttackRankSend().then((v) => { if (on && v) setPlaced((n) => n + 1); }); return () => { on = false; }; }, []);
  const diffs = beatQuestAttackDiffs(song, records), at = diffs.find((d) => d.id === diff && d.open) || diffs[0], place = BEAT_QUEST_ATTACK_RANK.week === week ? BEAT_QUEST_ATTACK_RANK.place : 0;
  const going = React.useRef(false), live = React.useRef(true); React.useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  const go = () => { const c = at && beatQuestAttackConfig(at.id); if (!c) { setBad(true); return; } if (going.current) return; going.current = true; BEAT_QUEST_ATTACK_LAST.v = null; BEAT_QUEST_ATTACK_AT.v = true; beatQuestAttackSe('boss');
    // 大ボスの登場。裏で札とボタンを引っこめて舞台だけにし、開き終わってから演奏へ進む(登場の間に、譜面が始まらないように)
    void beatQuestCut({ foe: { kind: 'boss', sp: W.boss.sp, look: `attack-${W.boss.id}`, el: W.boss.el, name: W.boss.name, cutArt: beatQuestAttackPose(W.boss), cutScene: beatQuestAttackBg(W.boss, wide) } }, () => { if (live.current) setOff(true); return true; }).finally(() => { if (live.current) onPlay(c.song, c.difficulty, c.dungeon); }); };
  return (<div data-mh-screen data-beat-quest-attack="gate" className={`bqat${wide ? ' w' : ''}${off ? ' off' : ''}`} inert={off ? '' : undefined}><ViewCss>{BEAT_QUEST_ATTACK_CSS}</ViewCss>
    <ScreenHead title="ビートアタック" onBack={onBack} backLabel="クエストへ" compact right={beatQuestTurnButton()} />
    <div className="cols"><div className="st"><img className="bg" src={beatQuestAttackBg(W.boss, wide)} alt="" draggable={false} /><p className="nm"><BeatQuestElementIcon el={W.boss.el} size={28} />{W.boss.name}</p><span className="dl">あと{beatQuestWeekDaysLeft()}日</span>
      <div className="jk">{song ? <><img src={song.artwork} alt="" draggable={false} /><b>{song.displayName}</b></> : null}</div><div className={`boss${W.boss.flip ? ' flip' : ''}`}><img src={beatQuestAttackPose(W.boss)} alt="" draggable={false} /></div><BeatQuestAttackMates members={field.members} /></div>
      <div className="side"><div className="best"><p><small>今週の自分の最高{a.diff ? ` ${a.diff}` : ''}</small><b data-beat-quest-attack-best={a.best}>{a.best ? a.best.toLocaleString() : '—'}</b></p><button type="button" data-beat-quest-attack-rank={place} aria-haspopup="dialog" onClick={() => setRank(true)}><small>今週の順位</small><b>{place ? `${place.toLocaleString()}位` : '—'}</b></button></div>
        <BeatQuestAttackTiers n={a.tier} />
        <div className="dfs" role="group" aria-label="難易度">{diffs.map((d) => <button key={d.id} type="button" data-beat-quest-attack-diff={d.id} aria-pressed={!!at && at.id === d.id} disabled={!d.open} onClick={() => { setDiff(d.id); BEAT_QUEST_ATTACK_DIFF.v = d.id; }}>{d.id}<b>{d.level}</b><small>×{d.mul}</small></button>)}</div>
        {!ready ? <p className="mhqg-warn" role="alert">記録を読み込めません。入口に戻って、開き直してください。</p> : bad ? <p className="mhqg-warn" role="alert">始められませんでした。入口に戻って、開き直してください。</p> : null}
        <PlateButton data-beat-quest-attack-go disabled={!ready || !at} onClick={go}>挑む ▶</PlateButton><p className="nt">{a.first ? '点の段のごほうびは、週に1回ずつもらえます' : '今週最初の1回で、エピック以上の武器をもらえます'}</p></div></div>
    {rank ? <BeatQuestRankSheet st={st} kind="attack" onClose={() => setRank(false)} /> : null}</div>);
};
// 結果: 総ダメージの枠で点の数字が回って止まる → 届いた段が順に出る → 箱が開いて、もらった物
const BeatQuestAttackResult = ({ last, onAgain, onBack }) => {
  const wide = useBeatQuestWide(), [, tick] = React.useState(0), run = last.run, g = last.got, busy = last.state === 'saving', boss = last.boss, reach = beatQuestAttackTierOf(run.score), none = !!g && run.dealt <= 0, still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, seen = last.seen === true || still;
  const [n, setN] = React.useState(seen ? run.score : 0), [tier, setTier] = React.useState(seen ? reach : 0), [open, setOpen] = React.useState(seen ? 2 : 0); // open … 箱 0 閉じている / 1 光る / 2 開いた
  React.useEffect(() => { last.on = () => tick((v) => v + 1); return () => { last.on = null; }; }, [last]);
  React.useEffect(() => { if (busy || seen) return undefined; let chest = null; const ts = [], at = (f, ms) => ts.push(setTimeout(f, ms)), t0 = performance.now(), len = run.score ? 720 : 0; let raf = 0;
    if (len) beatQuestAttackSe('count'); const step = () => { const k = len ? Math.min(1, (performance.now() - t0) / len) : 1; setN(Math.round(run.score * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step); else beatQuestAttackSe('stop'); }; raf = requestAnimationFrame(step);
    let t = len + 480; for (let i = 1; i <= reach; i++, t += 380) at(() => { setTier(i); beatQuestAttackSe(BEAT_QUEST_ATTACK_TIER_SE[BEAT_QUEST_ATTACK_TIERS[i - 1].id]); }, t);
    if (none) { last.seen = true; setOpen(2); } else if (g) { // 宝箱は、入っている物のいちばん良い段階。開いたら中身を並べ、前の最高を超えていたら記録更新を出す(今週の最初の1回は、比べる物が無いので札だけ)
      const has = (r) => g.got.some((w) => w.rarity === r), kind = has('L') ? 'L' : has('R') ? 'R' : Object.keys(g.items).length ? 'U' : 'N', done = () => { last.seen = true; setOpen(2); }, best = () => { if (g.best && g.was > 0) at(() => void beatQuestCelRecord({ title: '今週の最高', value: run.score }), 300); }; beatQuestCelWarm('chest', kind);
      if (beatQuestLvupMode() !== 'full') { at(() => { setOpen(1); beatQuestAttackSe('chest'); }, t + 260); at(() => { done(); best(); }, t + 1000); } else at(() => { chest = beatQuestCelChest({ tier: kind, onOpen: done, onDone: best }); }, t + 260);
    } return () => { if (chest) chest.stop(); ts.forEach(clearTimeout); cancelAnimationFrame(raf); }; }, [busy]);
  const cell = (k, art, v = 0, r = '') => <span key={k} className={r}>{art}{v > 1 ? <em>{v.toLocaleString()}</em> : null}</span>, T = tier ? BEAT_QUEST_ATTACK_TIERS[tier - 1] : null;
  return (<div data-mh-screen data-beat-quest-attack="result" data-beat-quest-attack-open={open} className={`bqat res${wide ? ' w' : ''}`}><ViewCss>{BEAT_QUEST_ATTACK_CSS}</ViewCss>
    <ScreenHead title="ビートアタック" onBack={onBack} backLabel="入口へ" compact disabled={busy} right={beatQuestTurnButton()} />
    <div className="cols"><div className="st"><img className="bg" src={beatQuestAttackBg(boss, wide)} alt="" draggable={false} /><div className="dmg"><small>{run.fell ? 'ダウンまでの点' : '今回の点'}</small><b data-beat-quest-attack-score={run.score}>{n.toLocaleString()}</b></div>
      <p className="sums"><span>総ダメージ {run.dealt.toLocaleString()}</span><span>{run.diff} ×{beatQuestAttackDiffMul(run.diff)}</span><span>成績 {Math.round(run.rate * 100)}%</span></p>
      <div className={`boss${boss.flip ? ' flip' : ''}`}><img src={beatQuestAttackPose(boss, run.fell ? 'attack' : 'hit')} alt="" draggable={false} /></div>{T ? <div key={T.id} className="got-t pop"><img src={beatQuestAttackArt(`tier-${T.id}`)} alt={`${T.name}の段`} draggable={false} /></div> : null}{g && g.best && open ? <b className="new">今週の最高</b> : null}</div>
      <div className="side"><BeatQuestAttackTiers n={Math.max(tier, beatQuestAttackNow(BEAT_QUEST_STORE.get()).tier)} />
        <div className="box"><img src={beatQuestAttackArt(`chest-${none ? 'closed' : ['closed', 'glow', 'open'][open]}`)} alt="" draggable={false} /><div>{busy ? <p>受け取っています…</p> : last.state === 'failed' ? <p>保存できませんでした。もう一度受け取ってください</p> : none ? <p>ダメージが0だったので、もらえる物はありません</p> : open < 2 ? null : <><p className="xp">経験値 +{(g.exp || 0).toLocaleString()}</p><div className="loot" data-beat-quest-attack-loot>
          {g.got.map((w) => cell(w.uid, <img src={beatQuestLootArt(w)} alt={beatQuestLootName(w)} draggable={false} />, 0, String(w.rarity).toLowerCase()))}{Object.entries(g.items).filter(([id]) => BEAT_QUEST_ITEM_PAINT[id]).map(([id, v]) => cell(id, <img src={BEAT_QUEST_ITEM_PAINT[id]} alt={(BEAT_QUEST_ITEM_BY_ID[id] || {}).name || ''} draggable={false} />, v))}
          {Object.entries(g.mats).filter(([id]) => BEAT_QUEST_MAT_ART[id]).map(([id, v]) => cell(id, bqqMatImg(id), v))}{g.shard ? cell('shard', BQG_SHARD, g.shard) : null}</div></>}</div></div>
        {g && g.late ? <p className="nt">週が替わったので、今週の点には数えません</p> : last.trip > 0 ? <p className="nt">遠征が{last.trip}周ぶん進みました</p> : null}
        <div className="two"><PlateButton thin data-beat-quest-attack-close disabled={busy} onClick={onBack}>入口へ</PlateButton>{last.state === 'failed' ? <PlateButton data-beat-quest-attack-retry onClick={() => void beatQuestAttackSave(last)}>受け取り直す</PlateButton> : <PlateButton data-beat-quest-attack-again disabled={busy} onClick={onAgain}>もう一回 ▶</PlateButton>}</div></div></div></div>);
};
const BeatQuestAttackScreen = ({ st, onBack, onPlay }) => {
  const [last, setLast] = React.useState(() => BEAT_QUEST_ATTACK_LAST.v), [, tick] = React.useState(0), wait = !!last && last.state === 'saving' && !last.shown, close = () => { BEAT_QUEST_ATTACK_LAST.v = null; setLast(null); };
  React.useEffect(() => { if (!wait) return undefined; last.on = () => tick((v) => v + 1); if (last.state !== 'saving') tick((v) => v + 1); return () => { last.on = null; }; }, [wait]);
  if (!last) return <BeatQuestAttackGate st={st} onBack={onBack} onPlay={onPlay} />;
  if (wait) return <div data-mh-screen data-beat-quest-attack="wait" className="bqat" role="status" aria-label="受け取っています"><ViewCss>{BEAT_QUEST_ATTACK_CSS}</ViewCss><ScreenHead title="ビートアタック" onBack={close} backLabel="入口へ" compact disabled right={beatQuestTurnButton()} /></div>;
  last.shown = true; const g = last.got;
  const again = () => { const c = last.run.week === beatQuestWeekKey() ? beatQuestAttackConfig(last.run.diff) : null; if (!c) { close(); return; } BEAT_QUEST_ATTACK_LAST.v = null; onPlay(c.song, c.difficulty, c.dungeon); };
  // 経験値と Lv の場面を1回出してから、結果へ(ビートラッシュと同じ部品)。last.team は、もらう前の経験値
  return <BeatQuestGrowGate id={`attack|${last.run.seed}`} bg={{ '--bq-ch2-battle-bg': `url("${beatQuestAttackBg(last.boss, beatQuestWideNow())}")` }} growOf={() => (g && g.exp > 0 ? beatQuestGrowOf(BEAT_QUEST_STORE.get(), last.team.slice(0, 3).map((m) => [m, { ...m, exp: m.exp + g.exp }]), { exp: g.exp, shared: g.common }) : null)}>{() => <BeatQuestAttackResult last={last} onBack={close} onAgain={again} />}</BeatQuestGrowGate>;
};

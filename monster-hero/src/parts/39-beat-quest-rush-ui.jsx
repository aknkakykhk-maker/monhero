// ── ビートクエスト: ビートラッシュの演奏中の画面と、始める・終わるのつなぎ(社長 12/24・r1223-390「案B 一騎打ち」) ──
// 計算は 39-beat-quest-rush.jsx。曲えらびは、レイドと同じく「ふつうの曲えらび」を借りる(60-app.jsx の BEAT_QUEST_RUSH_GO)。
// 演奏の部品へは dungeon.quest = { turn: true, rush: R } で渡す。turn の道を通るので、自己ベスト・ランキング・ビートランク・ミッションには入らない。
// 重さ: will-change は付けない(動いていない物まで層になり、描く側が1コマ約0.5ms重くなった)。演奏中は React を描き直さない。絵・玉・数字は始めに全部置いておき、transform と opacity だけを動かす。保存と通信はしない。
// open … 曲えらびを開く(60-app.jsx が入れる) / settle … 落ちる物を渡す beatQuestRushSettle(39-beat-quest-auto-ui.jsx。このファイルの終わりでつなぐ)
const BEAT_QUEST_RUSH_GO = { open: null, settle: null };
const BEAT_QUEST_RUSH_LAST = { v: null }; // 終わった1曲 { run, got, song, difficulty }。結果の画面が読む。端末には残さない
const BEAT_QUEST_RUSH_FACES = 6; // 出てくる手下の種族の数(絵を先に読んでおく分)
// 話の札の「ビートラッシュ」から呼ぶ。クリアした話だけ
const beatQuestRushBegin = async (no) => {
  if (beatQuestTrialForm()) return false; // 体験版では開かない
  if (!beatQuestOpen() || typeof BEAT_QUEST_RUSH_GO.open !== 'function' || !BEAT_QUEST_STORE.get().farmOk) return false; // 周回の記録が読めない間は始めない(遊んでも受け取れない)
  const store = BEAT_QUEST_STORE, p = await beatQuestStoryLoad().catch(() => null); if (store !== BEAT_QUEST_STORE || !p || !p.cleared.includes(no) || !beatQuestStoryBossOf(no)) return false;
  BEAT_QUEST_RUSH_LAST.v = null; BEAT_QUEST_RUSH_GO.open(no); return true;
};
// 景色: 戦いの場所の表(第2章から)→ 山場の台本 → 始まりの台本の、いちばん後ろに出てくる場所
const beatQuestRushBg = (no) => {
  const img = (k) => (typeof STORY_SCENE_IMAGES === 'object' && STORY_SCENE_IMAGES[(typeof BEAT_QUEST_STORY_BG === 'object' && BEAT_QUEST_STORY_BG[k]) || k]) || '';
  const ep = beatQuestStoryEpisode(no) || {}, places = [ep.start, ep.boss].flatMap((l) => (Array.isArray(l) ? l : [])).map((x) => img(x && x.bg)).filter(Boolean);
  return img(BEAT_QUEST_STORY_BOSS_BG[no] || BEAT_QUEST_STORY_BATTLE_BG[no]) || places[places.length - 1] || 'images/ui/beat-quest-battle/battle-bg.png';
};
// 演奏へ渡す形を作る。1手のダメージはここで出し切る(曲の前に1回・見込み0.2〜1秒)。作れない時は null
const beatQuestRushConfig = (no, song, difficulty) => {
  const s = BEAT_QUEST_STORE.get(), boss = beatQuestStoryBossOf(no), chart = song && difficulty && song.difficulties && song.difficulties[difficulty.id];
  if (!s || s.battle || !s.farmOk || !boss || !rhythmChartPlayable(song, difficulty.id)) return null;
  const party = beatQuestFieldParty(s.party, s.starter), equip = beatQuestEquipOf(s, true); if (!party.members.length) return null;
  const seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0, sec = (Number(song.playDurationMs) || Number(chart.durationMs) || 0) / 1000;
  const power = beatQuestRushPower({ no, party, equip, boss }); // 音符の数は totalNotes で見る(notes はまだ届いていない譜面を待つために投げる)
  const looks = []; for (let k = 0; looks.length < BEAT_QUEST_RUSH_FACES && k < 24; k++) { const sp = beatQuestRunPlan({ party, boss, seed: (seed + k * 7919) >>> 0, mix: true })[0].sp; if (!looks.includes(sp)) looks.push(sp); }
  const allies = party.members.map((m) => ({ ...m, arm: equip.arms ? beatQuestArmsOf(equip.armWield, equip.arms, beatQuestMemberKey(m), equip.armSlots)[0] || null : null }));
  const rush = beatQuestRushStart({ no, diff: difficulty.id, seed, power, notes: chart.totalNotes, sec, allies: allies.length, looks });
  return { damageScale: 1, quest: { turn: true, rush, ep: 0, label: '', team: allies, bossLook: boss.look || boss.sp, bossName: boss.name, bg: beatQuestRushBg(no), song, difficulty } };
};
// 演奏の1打(beatQuestTurnOnJudge から)。画面は BEAT_QUEST_RUSH_VIEW.on へ知らせるだけ
const BEAT_QUEST_RUSH_VIEW = { on: null, reset: null, end: null }; // end … 演奏をここで終える(ビートアタックで倒れた時。30-rhythm-play.jsx が入れる)
const beatQuestRushOnJudge = (q, judgment, precise) => {
  const w = Number(BEAT_QUEST_RATE_W[judgment]) || 0, hit = q.rush.attack ? beatQuestAttackTap(q.rush, w) : beatQuestRushTap(q.rush, w);
  if (typeof BEAT_QUEST_RUSH_VIEW.on === 'function') { try { BEAT_QUEST_RUSH_VIEW.on(judgment, w, hit, !!precise && judgment === 'MARVELOUS'); } catch (_) { /* 絵が出せなくても演奏は止めない */ } }
};
// 曲を最後まで終えた時だけ呼ばれる(途中でやめた時は来ない = 何も渡さない)。渡すのは settle が1回だけ
const beatQuestRushDone = async (result, quest) => {
  if (quest.rush.attack) { await beatQuestAttackDone(result, quest); return; } // ビートアタック(39-beat-quest-attack-ui.jsx)
  const run = beatQuestRushEnd(quest.rush); if (!run) return;
  BEAT_QUEST_RUSH_LAST.v = { run, got: null, state: 'saving', on: null, looks: quest.rush.looks, team: quest.team, bossLook: quest.bossLook, bg: quest.bg, song: quest.song, difficulty: quest.difficulty };
  const last = BEAT_QUEST_RUSH_LAST.v; void beatQuestTripSong(quest.song, quest.difficulty, !result || result.cleared !== false).then((n) => { last.trip = n; if (n && typeof last.on === 'function') last.on(); });
  await beatQuestRushSave(last);
};
// 受け取りを保存する。失敗したら結果の画面の「受け取り直す」でもう一度呼ぶ(同じ seed は2回目を受け取らないので、2回は入らない)
const beatQuestRushSave = async (last) => {
  const set = (state, got = last.got) => { last.state = state; last.got = got; if (typeof last.on === 'function') last.on(); };
  if (typeof BEAT_QUEST_RUSH_GO.settle !== 'function') { set('none'); return; }
  set('saving'); let got = null; try { got = await BEAT_QUEST_RUSH_GO.settle(last.run); } catch (_) { got = null; }
  set(got ? 'done' : 'failed', got);
};

const BEAT_QUEST_RUSH_CSS = `
main[data-bq-rush] [data-rhythm-lane-svg]>polygon:first-of-type,main[data-bq-rush] [data-rhythm-lane-svg]>polygon[fill="url(#rhythmLaneSvgFill)"]{fill-opacity:.88!important}
.bqr-back{position:absolute;inset:0;overflow:hidden;background:#0a0c1a center/cover no-repeat}.bqr-back::after{content:'';position:absolute;inset:0;background:#080a1c;opacity:.42;display:none;pointer-events:none}.bqr-back[data-boss="1"]::after{display:block}
.bqr-foe,.bqr-ally{position:absolute}.bqr-foe{left:-14px;top:calc(88px + var(--mh-sa-top,0px));width:45%;height:21%}.bqr-ally{right:-10px;top:calc(142px + var(--mh-sa-top,0px));width:37%;height:19.5%}
.bqr-foe>*,.bqr-ally>*{position:absolute;inset:0;visibility:hidden}.bqr-foe>.on,.bqr-ally>.on{visibility:visible}
.bqr-foe img,.bqr-ally .art{width:100%;height:100%;object-fit:contain;object-position:center bottom}.bqr-ally .art{transform:scaleX(-1)}
.bqr-back[data-boss="1"] .bqr-foe{left:-62px;width:77%;height:40%}
.bqr-ally .wp{position:absolute;left:9%;bottom:30%;width:44%;height:46%;object-fit:contain;transform:scaleX(-1)}
.bqr-front{position:absolute;inset:0;z-index:29;pointer-events:none;color:#ffefd7;font-weight:700}
.bqr-nm{position:absolute;left:0;top:calc(6px + var(--mh-sa-top,0px));width:38%;padding:4px 10px 6px calc(8px + var(--mh-sa-left,0px));background:#1f1a12ee;border-right:3px solid #d9b25c}
.bqr-nm b{display:block;font-size:13px;font-weight:900;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqr-hp{position:relative;height:8px;margin-top:3px;background:#120d08;border:1px solid #826441;overflow:hidden}.bqr-hp i{position:absolute;inset:0;background:#fff;transform-origin:0 50%;transition:transform .4s ease-out .2s}.bqr-hp i+i{background:#d2452f;transition:transform .12s ease-out}
.bqr-st{position:absolute;left:calc(6px + var(--mh-sa-left,0px));top:calc(54px + var(--mh-sa-top,0px));display:flex;gap:4px}.bqr-st i{width:20px;height:20px;border-radius:50%;border:2px dashed #cbb084;background:#1f1a12;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:900;color:transparent;overflow:hidden}.bqr-st i.d{border:2px solid #fff0d0;background:#c23b22;color:#fff}.bqr-st i.z{border:2px solid #ffcf5a;background:#5b1a10}.bqr-st img{width:100%;height:100%;object-fit:cover}
.bqr-k{position:absolute;right:calc(62px + var(--mh-sa-right,0px));top:calc(8px + var(--mh-sa-top,0px));padding:2px 8px 3px;background:#1f1a12ee;border-bottom:3px solid #d9b25c;white-space:nowrap;font-size:11px}.bqr-k b{font-size:24px;font-weight:900;line-height:1;color:#fff6dc;font-variant-numeric:tabular-nums}
.bqr-low{position:absolute;right:calc(6px + var(--mh-sa-right,0px));top:calc(39% + var(--mh-sa-top,0px));width:26%}.bqr-cells{display:flex;gap:2px}.bqr-cells i{flex:1;height:8px;background:#120d08;border:1px solid #826441}
.bqr-wait{display:flex;justify-content:flex-end;gap:4px;margin-top:5px}.bqr-wait span{width:44px;height:44px;overflow:hidden;background:#1f1a12;border:1px solid #826441}.bqr-wait span.now{display:none}.bqr-wait span>*{width:100%!important;height:100%!important;object-fit:cover}
.bqr-front .o,.bqr-front .n{position:absolute;left:0;top:0;opacity:0}.bqr-front .o{width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:radial-gradient(circle,#fff 0 28%,var(--c,#ffe45c) 52%,transparent 72%)}
.bqr-front .n{font-size:44px;font-weight:900;line-height:1;color:#ffe45c;-webkit-text-stroke:5px #7c2d12;paint-order:stroke fill;font-variant-numeric:tabular-nums;white-space:nowrap}
.bqr-ko,.bqr-bs{position:absolute;left:4px;opacity:0;padding:3px 10px;background:#c23b22;border:3px solid #fff0d0;color:#fff;font-size:16px;font-weight:900;white-space:nowrap}.bqr-ko{top:calc(24% + var(--mh-sa-top,0px))}.bqr-bs{left:0;top:calc(80px + var(--mh-sa-top,0px));border-width:0 0 3px;font-size:16px}.bqr-front[data-boss="1"] .bqr-bs{opacity:1}
@media(max-width:340px){.bqr-foe{top:calc(74px + var(--mh-sa-top,0px));width:42%}.bqr-ally{top:calc(116px + var(--mh-sa-top,0px));height:22%}.bqr-st i{width:16px;height:16px}.bqr-st{gap:2px}.bqr-low{top:46%;width:22%}.bqr-wait{gap:2px}.bqr-wait span{width:28px;height:28px}main[data-bq-rush] [data-rhythm-combo-box]{top:47%!important}.bqr-front .n{font-size:34px}.bqr-ko{font-size:13px;padding:2px 6px}.bqr-back[data-boss="1"] .bqr-foe{left:-48px}}
.wide .bqr-ally .wp{left:0;bottom:44%;width:40%;height:40%}.wide .bqr-foe{left:0;top:auto;bottom:22%;width:26%;height:56%}.wide .bqr-ally{right:4px;top:auto;bottom:22%;width:23%;height:50%}.bqr-back.wide[data-boss="1"] .bqr-foe{left:-40px;bottom:12%;width:38%;height:80%}
.bqr-front.wide .bqr-nm{width:29%}.bqr-front.wide .bqr-low{top:60px;width:21%}.bqr-front.wide .bqr-wait{position:fixed;display:none}.bqr-front.wide .bqr-ko{top:46%;font-size:20px}.bqr-front.wide .bqr-bs{top:82px}
main[data-bq-rush] [data-rhythm-combo-box][data-combo-pos="AUTO"],main[data-bq-rush] [data-rhythm-combo-box][data-combo-pos="HUD"]{left:2%!important;right:auto!important;top:51%!important}
main[data-bq-rush] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="AUTO"],main[data-bq-rush] [data-rhythm-combo-box][data-combo-wide="1"][data-combo-pos="HUD"]{left:1%!important;right:auto!important;top:78%!important}`;
// 奥: 景色・今の敵・攻撃する子。絵は始めに全部置き、出す物だけ見せる(演奏中に読み込み・組み替えをしない)
const BeatQuestRushBack = ({ quest }) => (quest.rush.attack ? <BeatQuestAttackBack quest={quest} /> : <BeatQuestRushBackView quest={quest} />);
const BeatQuestRushBackView = ({ quest }) => {
  const wide = useBeatQuestWideView(), ref = React.useRef(null);
  React.useLayoutEffect(() => { const main = ref.current && ref.current.closest('main'); if (!main) return undefined; main.setAttribute('data-bq-rush', '1'); return () => main.removeAttribute('data-bq-rush'); }, []);
  React.useEffect(() => { BEAT_QUEST_TURN_LIVE.playing = true; return () => { BEAT_QUEST_TURN_LIVE.playing = false; }; }, []);
  return (<div ref={ref} data-beat-quest-back data-bqr-back aria-hidden="true" className={`mhbq bqv-back bqr-back${wide ? ' wide' : ''}`} style={{ backgroundImage: `url("${quest.bg}")` }}>
    <ViewCss>{BEAT_QUEST_CSS + BEAT_QUEST_BATTLE_CSS + BEAT_QUEST_VIEW_CSS + BEAT_QUEST_RUSH_CSS}</ViewCss>
    <div className="bqr-foe">{[...quest.rush.looks, quest.bossLook].map((sp, i) => <div key={i} data-k={i} className={i ? '' : 'on'}><img src={beatQuestMonImg(sp)} alt="" draggable={false} decoding="async" /></div>)}</div>
    <div className="bqr-ally">{quest.team.map((m, i) => <div key={i} className={i ? '' : 'on'}><BeatQuestSceneArt m={m} className="art" mirrored attacking />{m.arm ? <img className="wp" src={bqgWeaponArt(m.arm)} alt="" draggable={false} /> : null}</div>)}</div>
  </div>);
};
// 手前: 名前とライフ・ボスまでの判子・倒した数・攻撃までの目盛り・玉と数字。レーンの台形には重ねない
const BeatQuestRushFront = ({ quest }) => (quest.rush.attack ? <BeatQuestAttackFront quest={quest} /> : <BeatQuestRushFrontView quest={quest} />);
const BeatQuestRushFrontView = ({ quest }) => {
  const wide = useBeatQuestWideView(), ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const root = ref.current; if (!root) return undefined;
    const fit = () => beatQuestLaneFit(root); fit(); const ts = [120, 500, 1200].map((ms) => setTimeout(fit, ms)); return () => ts.forEach(clearTimeout);
  }, [wide]);
  React.useEffect(() => {
    const root = ref.current, back = root && root.closest('main')?.querySelector('[data-bqr-back]'); if (!root || !back) return undefined;
    const R = quest.rush, every = BEAT_QUEST_RUSH.bossEvery, $ = (s) => root.querySelector(s), all = (s) => [...root.querySelectorAll(s)];
    const foe = back.querySelector('.bqr-foe'), ally = back.querySelector('.bqr-ally'), foes = [...foe.children], heroes = [...ally.children], hp = all('.bqr-hp i'), stamps = all('.bqr-st i'), cells = all('.bqr-cells i'), waits = all('.bqr-wait span'), orbs = all('.o'), nums = all('.n'), name = $('.bqr-nm b'), kills = $('.bqr-k b'), ko = $('.bqr-ko');
    let ko1 = 0, kn = 0, box = null, shown = -1, who = 0, cell = 0; const timers = new Set(), anims = [];
    const later = (f, ms) => { const t = setTimeout(() => { timers.delete(t); f(); }, ms); timers.add(t); };
    const run = (el, k, o) => { const a = el.animate(k, o); anims.push(a); if (anims.length > 24) { const x = anims.shift(); try { x.cancel(); } catch (_) { /* もう終わっている */ } } };
    // 場所は始めと向きが変わった時だけ測る(叩くたびに測らない)
    const measure = () => { const r = RHYTHM_VIEW_ROTATION.rectOf(root), c = (el) => { const b = RHYTHM_VIEW_ROTATION.rectOf(el); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2, b.width, b.height]; }; box = { foe: c(foe), ally: c(ally), w: r.width, h: r.height }; };
    const life = () => { const v = `scaleX(${Math.max(0, Math.min(1, R.hp / R.hpMax))})`; hp.forEach((x) => { x.style.transform = v; }); };
    const show = () => {
      const k = R.kills.length, boss = beatQuestRushIsBoss(k), at = boss ? foes.length - 1 : k % Math.max(1, R.looks.length), done = k % every;
      if (shown >= 0) foes[shown].className = ''; shown = at; foes[at].className = 'on';
      back.dataset.boss = root.dataset.boss = boss ? '1' : '0'; name.textContent = boss ? quest.bossName : beatQuestMonName(R.looks[at]);
      stamps.forEach((x, i) => { if (i < every - 1) x.className = i < done ? 'd' : ''; }); kills.textContent = String(k);
      hp.forEach((x) => { x.style.transition = 'none'; }); life(); requestAnimationFrame(() => hp.forEach((x) => { x.style.transition = ''; }));
      later(measure, 0);
    };
    const paint = (n, color) => { if (n < cell) { cells.forEach((x) => { x.style.background = ''; }); cell = 0; } for (; cell < n; cell++) cells[cell].style.background = color; };
    show(); measure(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null; if (ro) ro.observe(root);
    BEAT_QUEST_RUSH_VIEW.on = (judgment, w, hit, just) => {
      const color = w <= 0 ? '#5b5b66' : just ? BEAT_QUEST_JUST_COLOR : BEAT_QUEST_JUDGE_COLOR[judgment] || '#fff';
      if (!box) return;
      if (w > 0) { const o = orbs[ko1++ % orbs.length], [ax, ay] = box.ally; o.style.setProperty('--c', color); const sx = box.w * (wide ? 0.86 : 0.88), sy = box.h * (wide ? 0.74 : 0.66); run(o, [{ transform: `translate(${sx}px,${sy}px) scale(1.1)`, opacity: 1 }, { transform: `translate(${ax}px,${ay}px) scale(.7)`, opacity: 1, offset: 0.85 }, { transform: `translate(${ax}px,${ay}px) scale(1.4)`, opacity: 0 }], { duration: 300, easing: 'ease-in' }); }
      if (!hit) { paint(beatQuestRushCells(R), color); return; }
      paint(BEAT_QUEST_RUSH.cells, color);
      // 攻撃: 前へ出る → 敵がひるむ → 数字。倒したら崩れて、次の敵が左から入る
      const next = R.turn % R.allies, amp = Math.max(0.35, hit.rate), dead = hit.ko.length > 0;
      run(ally, [{ transform: 'none' }, { transform: `translateX(${-22 * amp}px)`, offset: 0.35 }, { transform: 'none' }], { duration: 320, easing: 'ease-out' });
      if (hit.dmg > 0) {
        const n = nums[kn++ % nums.length], [fx, fy, fw, fh] = box.foe, x = Math.max(8, fx - fw * 0.24), y = fy + fh * (dead ? -0.32 : 0.12), z = 0.75 + 0.35 * amp; n.textContent = String(hit.dmg);
        run(n, [{ transform: `translate(${x}px,${y + 14}px) scale(${z * 0.6})`, opacity: 0 }, { transform: `translate(${x}px,${y}px) scale(${z * 1.1})`, opacity: 1, offset: 0.2 }, { transform: `translate(${x}px,${y}px) scale(${z})`, opacity: 1, offset: 0.7 }, { transform: `translate(${x}px,${y - 14}px) scale(${z})`, opacity: 0 }], { duration: 900, delay: 110, fill: 'backwards' });
        if (!dead) run(foe, [{ transform: 'none' }, { transform: `translateX(${-12 * amp}px) rotate(${-4 * amp}deg)`, offset: 0.3 }, { transform: 'none' }], { duration: 280, delay: 110, easing: 'ease-out' });
      }
      if (dead) {
        hp.forEach((x) => { x.style.transform = 'scaleX(0)'; });
        ko.textContent = hit.ko.includes('boss') ? 'ボス 撃破！' : `${R.kills.length}体目 撃破！`;
        run(ko, [{ transform: 'rotate(-8deg) scale(1.7)', opacity: 0 }, { transform: 'rotate(-8deg) scale(1)', opacity: 1, offset: 0.15 }, { transform: 'rotate(-8deg) scale(1)', opacity: 1, offset: 0.8 }, { transform: 'rotate(-8deg) scale(1)', opacity: 0 }], { duration: 900, delay: 110, fill: 'backwards' });
        run(foe, [{ transform: 'none', opacity: 1 }, { transform: 'translate(-30%,24%) rotate(-70deg)', opacity: 0 }], { duration: 360, delay: 110, easing: 'ease-in' });
        later(() => { show(); run(foe, [{ transform: 'translateX(-70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' }); }, 470);
      } else later(life, 110);
      later(() => { paint(0, ''); const c = beatQuestRushCells(R); if (c) paint(c, color); if (next !== who) { heroes[who].className = ''; if (waits[who]) waits[who].className = ''; who = next; heroes[who].className = 'on'; if (waits[who]) waits[who].className = 'now'; } }, 340);
    };
    // リスタート: 動いている物を止め、1体目・先頭の子・空の目盛りから
    BEAT_QUEST_RUSH_VIEW.reset = () => {
      timers.forEach(clearTimeout); timers.clear(); anims.splice(0).forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } });
      heroes.forEach((x, i) => { x.className = i ? '' : 'on'; }); waits.forEach((x, i) => { x.className = i ? '' : 'now'; }); who = 0; paint(0, ''); show();
    };
    return () => { BEAT_QUEST_RUSH_VIEW.on = BEAT_QUEST_RUSH_VIEW.reset = null; if (ro) ro.disconnect(); timers.forEach(clearTimeout); anims.forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わっている */ } }); };
  }, [quest, wide]);
  return (<div ref={ref} data-beat-quest-front data-bqr-front aria-hidden="true" className={`bqr-front${wide ? ' wide' : ''}`}>
    <div className="bqr-nm" data-lane-fit="left"><b /><div className="bqr-hp"><i /><i /></div></div>
    <div className="bqr-st">{Array.from({ length: BEAT_QUEST_RUSH.bossEvery }, (_, i) => (i === BEAT_QUEST_RUSH.bossEvery - 1 ? <i key={i} className="z"><img src={beatQuestFaceSrc(quest.bossLook)} alt="" draggable={false} /></i> : <i key={i}><TickMark/></i>))}</div>
    <div className="bqr-k">撃破 <b>0</b>体</div>
    <div className="bqr-low"><div className="bqr-cells">{Array.from({ length: BEAT_QUEST_RUSH.cells }, (_, i) => <i key={i} />)}</div>
      <div className="bqr-wait">{quest.team.map((m, i) => <span key={i} className={i ? '' : 'now'}><BeatQuestFace m={m} size={44} /></span>)}</div></div>
    <div className="bqr-ko" /><div className="bqr-bs">ボス</div>
    {Array.from({ length: 6 }, (_, i) => <i key={`o${i}`} className="o" />)}{[0, 1].map((i) => <b key={`n${i}`} className="n" />)}
  </div>);
};
// 周回とのつなぎ(39-beat-quest-auto-ui.jsx より後ろに置く)。loot は難易度の倍率まで掛け終えた数がそのまま渡る
BEAT_QUEST_RUSH_GO.settle = beatQuestRushSettle;
BEAT_QUEST_RUSH_ENTRY.begin = beatQuestRushBegin;

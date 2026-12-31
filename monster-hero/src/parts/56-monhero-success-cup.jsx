// ===== モンヒロサクセスの大会の「見せる」部品(2026-11-12 バトル部) =====
// 社長の決め: 大会で戦うのは基本1戦。組み合わせ表(トーナメント)とほかの試合は演出(TOURNAMENT.md §9・§15)。
// 見本: docs/progress/player-raise/mock/png/v3-phone-B1(組み合わせ表)・C2(バトルカード)・Y2(特別な1話のカットイン)・B2(優勝)・C4(負け)
//
// ★ここは「見せる」だけ。大会の流れ(いつ大会が立つ・settle・保存)は回3の画面が持つ。ここは何も保存しない。
// ★公開の印は持たない(回3の画面の印の後ろでだけ開く)。プレイヤー向けの文に敵の数字は書かない。
// ★試合は助手マスモン対戦の芯(data/assistant-masmon-battle.js)で1戦だけ回す。観戦は 56-assistant-masmon-battle-view.jsx の部品
//   (ambwLoadEngine・ambwTechTable・ambwFramesOf・ambwIsHighlight・AMBW_CSS・AMBW_SPEEDS・AMBW_DIST)を使い回す。
//   乱数の種は育成の id + ターン + 大会 + 再戦の回数で決まるので、「結果だけ見る」でも観戦しても、中断して続けても同じ結果になる。
//
// 回3から呼ぶ口:
//   <MonsucCupShow suc={SUC} s={state} me={{ name }} settle={(won) => out} onRematch={(item) => …} onNext={(out) => …} onClose={() => …}/>
//     s.battle が立っている状態で開く。組み合わせ表 → バトルカード → (特別な1話のカットイン) → 試合 → 優勝 / 負け の順に見せる。
//     勝ったら settle(true) を呼んで出てきた out(賞金・チケットなど)で優勝の画面を出し、「次へ」で onNext(out)。
//     負けたら やり直し(onRematch('sand' | 'rainbow'))か あきらめる(settle(false) → onNext(out))。
//     onRematch のあと新しい s を渡し直すと、組み合わせ表から始め直す(key に s.battle.again・reroll を使う)。
//   追加の口(2026-11-12 窓口「試合の計算は回3の msxR3Fight を正に」): fight={(s) => ({ won, r?, teamA?, teamB? })} を渡すと、その結果を使う
//     (r.log と teamA・teamB があれば観戦で再生・無ければ勝ち負けだけ)。opp={{ loy, pop, … }} で相手の値を上書き(バトルカードに人気・忠誠を出す)。
//   自分で操作する試合(2026-11-12 社長「モンサクは自分操作にして」): fight の返り値に input(simulate に渡したのと同じ入力 { seed, catalog, teamA, teamB, buffs? })
//     があれば、試合は MonsucArena(56-monhero-success-arena.jsx)で自分で手を選ぶ(オートにもできる)。勝ち負けは自分で戦った結果で決まる。
//     fight を渡さないときも、こちらで input を作って自分で操作する。autoOnly を渡すと(ランキング・フレンド対戦)オートの記録を見せるだけ。
//   monsucCupMatch(engine, catalog, suc, s, me) → { r, teamA, teamB, buffs, seed }   … 試合だけ回す(画面なし・スキップ用)
//   monsucCupInfo(suc, s, me) → { title, venue, bracket, opp, me, mods, buffs, seed } … 画面に要るものをまとめる(純粋)
//   部品だけ使うとき: MonsucBracket / MonsucBattleCard / MonsucArena / MonsucCutin / MonsucCupWin / MonsucCupLose

const MSC_STAT_KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const MSC_STAT_JP = Object.freeze({ life: 'ライフ', pow: 'ちから', wise: 'かしこさ', hit: '命中', eva: '回避', tough: '丈夫さ' });
const MSC_STAT_ICON = Object.freeze({ life: '❤️', pow: '🏋️', wise: '📖', hit: '🎯', eva: '👣', tough: '🛡️' });
const MSC_STARS = (n) => (n >= 4 ? '👑' : '★'.repeat(Math.max(1, Math.min(3, n || 1))));
// ---- 試合の読み取り(Fable の点検①-7・2026-11-14 窓口の案) ----
//   予想は、実際の試合の式(芯 simulate)を種だけ変えて数十回まわした勝ち数から出す(能力の合計の比では、比べと試合がつながらなかった)
//   予想の数は「オート(助手のおすすめの手)で戦ったら」の勝ち数。本番の試合と同じ入力・同じ芯(r1115-202 H2 で突き合わせ: tools/battle/monsuc-odds-check.js)。
//   自分で操作したときは選んだ手しだいで勝ち負けが動くので、札には「オートで」と書く
//   負けたら「なぜ負けたか」を1行(意味不明な行動・技の届かない間合い・当たらなかった・相手の技)
const MSC_FORECAST = Object.freeze([[0.85, 'easy', '楽勝'], [0.65, 'good', '有利'], [0.4, 'even', '互角'], [0.15, 'hard', '苦戦'], [0, 'none', '勝ち目なし…']]);
const MSC_ODDS_N = 40; // 1試合 0.2ms ほど。40回で 10ms 前後
const mscOddsCache = new Map();
const monsucOdds = (engine, input, n) => {
  if (!engine || typeof engine.simulate !== 'function' || !input || !input.teamA || !input.teamB) return null;
  const N = Math.max(1, Math.round(n || MSC_ODDS_N));
  let key = null;
  try { key = JSON.stringify([input.seed, input.teamA, input.teamB, input.buffs || null, input.rules || null, N]); } catch (_) { key = null; }
  if (key && mscOddsCache.has(key)) return mscOddsCache.get(key);
  let win = 0;
  for (let i = 0; i < N; i++) {
    try { const r = engine.simulate({ ...MONSUC_MATCH_RULE, ...input, trace: false, seed: `${input.seed}:odds${i}` }); if (r && r.winner === 'A') win++; } catch (_) { return null; }
  }
  const rate = win / N; const f = MSC_FORECAST.find(([m]) => rate >= m) || MSC_FORECAST[MSC_FORECAST.length - 1];
  const out = Object.freeze({ win, n: N, rate, key: f[1], label: f[2] });
  if (key) { if (mscOddsCache.size > 64) mscOddsCache.clear(); mscOddsCache.set(key, out); }
  return out;
};
// 試合の記録(芯の log)から、こちら(A)が負けたわけを1行で。敵の数字は書かない
const monsucLossWhy = (log, meName) => {
  if (!Array.isArray(log) || !log.length) return null;
  const st = log[0] || {}; const aMoves = Array.isArray(st.aMoves) ? st.aMoves : [];
  const reach = (i, d) => (aMoves[i] || aMoves[0] || []).some((m) => m && Array.isArray(m.dist) && m.dist.includes(d));
  let acts = 0; let sulk = 0; let stuck = 0; let tries = 0; let hits = 0; const foe = {};
  for (const e of log) {
    if (!e || !e.ev) continue;
    if (e.side === 'A') {
      if (e.ev === 'tech' || e.ev === 'guard' || e.ev === 'charge' || e.ev === 'blow' || (e.ev === 'move' && e.why !== 'techMove' && e.why !== 'blown' && e.why !== 'moveAtk')) acts++;
      if (e.ev === 'charge' && e.why === 'sulk') sulk++;
      if (e.ev === 'move' && e.why !== 'techMove' && e.why !== 'blown' && e.why !== 'moveAtk' && Number.isInteger(e.to) && Number.isInteger(e.step) && !reach(e.i || 0, e.to - e.step)) stuck++;
      if (e.ev === 'tech') { tries++; if (e.hit) hits++; }
    } else if (e.side === 'B' && e.ev === 'tech' && e.hit && e.name) foe[e.name] = (foe[e.name] || 0) + 1;
  }
  const me = meName || 'こちら';
  if (sulk >= 2 && sulk / Math.max(1, acts) >= 0.15) return `${me}が 意味不明な行動で、${sulk}回 技を出さなかった(忠誠が低いと 言うことを聞かない)`;
  if (stuck >= 2 && stuck / Math.max(1, acts) >= 0.15) return `技の届く間合いへ動くのに ${stuck}回 番を使って、そのあいだ 技を撃てなかった`;
  const foeAll = Object.values(foe).reduce((x, y) => x + y, 0);
  if (foeAll > 0 && foeAll <= 5) return `相手の技が重く、${foeAll}回 受けただけで 倒れた`;
  if (tries <= 2) return `技を ${tries}回しか 撃てなかった`;
  if (hits / tries < 0.45) return `技が ${tries}回中 ${hits}回しか 当たらなかった`;
  const top = Object.entries(foe).sort((a, b) => b[1] - a[1])[0];
  return top ? `相手の「${top[0]}」を ${top[1]}回 受けたのが 大きかった` : 'あと少しの 差だった';
};
// 技が届く間合い(0〜3 のどれに届く技があるか)
const monsucReachOf = (techs) => [0, 1, 2, 3].map((d) => (Array.isArray(techs) ? techs : []).some((t) => t && Array.isArray(t.dist) && t.dist.includes(d)));
const MSC_VENUE_IMG = Object.freeze({
  // 試合の闘技場(images/success/bout)を1枚に重ねた絵。tools/success/art/venue-flat.py が作る(r1226-076)
  debut: 'images/success/venues/debut.webp', cup: 'images/success/venues/cup.webp',
  hero: 'images/success/venues/hero.webp', summit: 'images/success/venues/summit.webp',
});
// 大会の札・組み合わせ・結果の背景。b = s.battle と同じ形({ kind, star, sys })。会場の選び方は試合と同じ
const msxArenaBg = (b) => { const k = b && b.kind; return MSC_VENUE_IMG[k === 'summit' || k === 'debut' ? k : k === 'cup' && (String(b.sys || '').startsWith('hero') || b.star >= 4) ? 'hero' : 'cup']; };
// 特別な1話の効き目(芯 ASST_STORY[aid].special)→ 対戦の芯の上乗せ(buffs)と、カットインの見え方
const MSC_SPECIAL = Object.freeze({
  mua: { word: '声援!', sub: 'みんなの声が 届いた' },
  atsu: { word: '気合!', sub: 'あつの特別な1話の効き目が かがやいた' },
  kiki: { word: '集中!', sub: 'ききの特別な1話の効き目が かがやいた' },
  momosuke: { word: '見せ場!', sub: 'ももすけの特別な1話の効き目が かがやいた' },
  dra: { word: '直伝!', sub: 'ドラの特別な1話の効き目が かがやいた' },
  kyuko: { word: '見切り!', sub: 'きゅうこの特別な1話の効き目が かがやいた' },
  sorashido: { word: '計算どおり!', sub: 'ソラシドの特別な1話の効き目が かがやいた' },
  erubin: { word: '見守り!', sub: 'エルビンの特別な1話の効き目が かがやいた' },
});
const MSC_LINE = Object.freeze({
  mua: '「みんな見てるよ! いつもどおりで だいじょうぶ!」', atsu: '「最初から全開でいけ!」', kiki: '「そのまま、まっすぐ…!」',
  momosuke: '「ここが見せ場だよ! いちばん目立っちゃお!」', dra: '「教えたとおりに。おまえならできる」', kyuko: '「相手の動き、もう見えてるよ」',
  sorashido: '「計算どおりっす! 落ち着いていきましょう!」', erubin: '「ちゃんと見てるからね」',
});

// 特別な1話の効き目を、対戦の芯の上乗せと説明の行に直す(芯の BUFF_LIMITS の中に収める)
const monsucBuffsOf = (mods) => {
  const m = mods && typeof mods === 'object' ? mods : {};
  const buffs = {}; const rows = [];
  // 芯は対戦の芯の形(hit1・crit・eva は 0〜1・missCut・noSulk)で渡す。前の形(firstHit・crit・eva は %・techFail・noIdle)も読む
  const frac = (v) => (Number.isFinite(v) && v > 0 ? (v > 1 ? v / 100 : v) : 0);
  if (Number.isFinite(m.guts) && m.guts > 0) { buffs.guts = m.guts; rows.push(`試合の初めから ガッツ +${m.guts}`); }
  const hit1 = frac(m.hit1) || frac(m.firstHit); if (hit1) { buffs.hit1 = hit1; rows.push('最初の技が 当たりやすい'); }
  const crit = frac(m.crit); if (crit) { buffs.crit = crit; rows.push('会心が 出やすい'); }
  const eva = frac(m.eva); if (eva) { buffs.eva = eva; rows.push('相手の技を かわしやすい'); }
  const miss = frac(m.missCut) || (Number.isFinite(m.techFail) && m.techFail < 0 ? Math.min(1, -m.techFail / 100) : 0); if (miss) { buffs.missCut = miss; rows.push('技の はずれが 減る'); }
  if (m.noSulk || m.noIdle) { buffs.noSulk = true; rows.push('意味不明な行動をしない'); }
  if (m.noInjury) rows.push('この試合では けがをしない');
  if (m.showFirst) rows.push('相手の 最初の手が 見える');
  if (m.line) rows.push('声援で 気持ちが落ち着く');
  return { buffs: Object.keys(buffs).length ? buffs : null, rows };
};

const mscNum = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const mscMonName = (sp) => ((typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[sp]) ? ALL_PLAYER_MONSTERS[sp].name : sp) || '';
const mscMonImg = (sp) => ((typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[sp]) ? ALL_PLAYER_MONSTERS[sp].imgUrl : '') || '';
// 育てるモンスターの絵は、染めた色で出す(2026-11-14 Fable の点検・窓口経由)。colors は育成の run.colors(回3が me.colors で渡す)
const mscDyed = (colors) => Array.isArray(colors) && colors.some(Boolean) && typeof DyedMonsterImage === 'function';
const MscMyMon = ({ sp, colors, className }) => (mscDyed(colors)
  ? <DyedMonsterImage baseId={sp} src={mscMonImg(sp)} masuColors={colors} alt="" draggable={false} className={className}/>
  : <img className={className} src={mscMonImg(sp)} style={monsterArtStyle(mscMonImg(sp))} alt=""/>);
const mscAssistant = (id) => (typeof ASSISTANT_LIST !== 'undefined' ? (ASSISTANT_LIST.find(a => a.id === id) || ASSISTANT_LIST[0]) : null);
const mscFace = (id, ex) => { const a = mscAssistant(id); return a && typeof assistantFaceSrc === 'function' ? (typeof msxWearPick === 'function' ? msxWearPick(a.id, ex || 'normal', (e) => assistantFaceSrc(a, e)) : assistantFaceSrc(a, ex || 'normal')) : ''; };

// 大会の名前と会場(芯の battle から)
const monsucCupTitle = (suc, s) => {
  const b = s && s.battle; if (!b) return { name: '大会', star: 1, venue: 'cup' };
  if (b.kind === 'summit') return { name: (suc.SUMMIT[b.round] || {}).name || 'ヒーローズファイナル', star: 4, venue: 'summit' };
  if (b.kind === 'cup') {
    const list = typeof suc.cupsOf === 'function' ? (() => { try { return suc.cupsOf({ ...s, battle: null, over: null }); } catch (_) { return []; } })() : [];
    const hit = list.find(c => c.id === b.id);
    const name = hit ? hit.name : (typeof globalThis !== 'undefined' && globalThis.MONSUC_REGULAR_CUPS && globalThis.MONSUC_REGULAR_CUPS[b.sys]) || '大会';
    return { name, star: b.star, venue: String(b.sys || '').startsWith('hero') || b.star >= 4 ? 'hero' : 'cup' };
  }
  const f = suc.FORCED[b.kind] || {};
  return { name: f.name || '大会', star: f.star || 1, venue: b.kind === 'debut' ? 'debut' : 'cup' };
};

// 画面に要るもの(純粋)。me は { name } を渡せる(無ければ種の名前)
const monsucCupInfo = (suc, s, me) => {
  const b = s.battle || {};
  const t = monsucCupTitle(suc, s);
  const opp = (suc.opponents(s) || [])[0] || null;
  const bracket = suc.bracketOf(s);
  const mods = typeof suc.battleMods === 'function' ? suc.battleMods(s) : {};
  const { buffs, rows } = monsucBuffsOf(mods);
  const seed = ['monsuc', s.id, s.turn, b.kind, b.id || '', b.round || 0, b.retry || 0, b.again || 0, b.reroll || 0].join('|');
  const meName = (me && me.name) || mscMonName(s.species);
  return { title: t.name, star: t.star, venue: t.venue, bracket, opp, mods, buffs, buffRows: rows, seed, meName, rival: Boolean(opp && opp.rival), champ: Boolean(opp && opp.champ), kind: b.kind || null, sys: b.sys || null, round: Number.isInteger(b.round) ? b.round : null };
};

// 対戦の芯の入力に直す(育てる子 = 手前 A・相手 = 奥 B)
// 通常の助手マスモン表は変えない。大会の入力・技札・予想だけ、育成で実際に覚えるフロリエルの技を使う。
const monsucBattleCatalog = (engine, suc) => {
  const base = ambwTechTable();
  const own = suc && typeof suc.techsOf === 'function' ? suc.techsOf('Floriel') : null;
  const table = base && base.species && Array.isArray(own) && own.length && own !== base.species.Floriel
    ? { ...base, species: { ...base.species, Floriel: own } } : base;
  return engine.buildCatalog({ ALL_PLAYER_MONSTERS, ASSISTANT_MASMON_TECHS: table });
};

const monsucTeams = (catalog, suc, s, info) => {
  const loy = typeof suc.loyalOf === 'function' ? suc.loyalOf(s) : 100;
  const mine = { species: s.species, name: info.meName, lv: mscNum(s.lv, 1), stats: s.stats, ...(s.techFrom && typeof s.techFrom === 'object' ? { techFrom: s.techFrom } : {}), ...(typeof suc.aptSendOf === 'function' ? { aptUp: suc.aptSendOf(s) } : {}), techs: Array.isArray(s.techs) ? s.techs.slice() : undefined, mastery: s.mastery || {}, loy, pop: mscNum(s.pop), ...(s.awake ? { awake: s.awake } : {}) }; // awake … 覚醒の印(見せる側のキラだけ。試合の芯は読まない)
  const o = info.opp || { species: s.species, stats: s.stats, techs: 2, mastery: 20, tactics: 10 };
  const all = (catalog && catalog.species[o.species] && catalog.species[o.species].techs) || [];
  const n = Math.max(1, mscNum(o.techs, 2));
  const techs = all.slice(0, n).map(t => t.id);
  const mastery = {}; techs.forEach(id => { mastery[id] = mscNum(o.mastery, 0); }); ['guard', 'dist', 'swap'].forEach(k => { mastery[k] = mscNum(o.mastery, 0); });
  // 相手の忠誠度・人気は芯(回3の流れ・opp)の値を使う。無ければ今までの決まった値
  const foe = { species: o.species, name: o.name || mscMonName(o.species), lv: 30, stats: o.stats, techs, mastery,
    loy: Number.isFinite(Number(o.loy)) && o.loy != null ? Math.max(0, Math.min(100, Number(o.loy))) : 100,
    pop: Number.isFinite(Number(o.pop)) && o.pop != null ? Math.max(0, Math.min(100, Number(o.pop))) : o.champ ? 60 : o.rival ? 50 : 30 };
  const tac = mscNum(o.tactics, 20);
  return { teamA: { assistantId: s.aid, tactics: tac, members: [mine] }, teamB: { assistantId: 'atsu', tactics: tac, members: [foe] } };
};

// モンサクの試合の決まり: 版10から全部の試合と同じ(1体30ターン・3つの比べの判定・自動ガッツ回復0.75倍・ためた番16。r1115-111・133)。
//   モンサクの大会だけ、完全な同点は自分の負け(judgeTie:'B'・r1115-113)。能力の上限アップ(statMax・r1115-103)はモンサクだけ
const MONSUC_MATCH_RULE = Object.freeze({ statMax: 99999, judgeTie: 'B', antiStall: true, cpuFocus: true }); // antiStall: 間合いの取り合いで技が出ないまま打ち切りにしない(バ-08)・cpuFocus: 相手が届かない間合いへ逃げ続けない(r1207-003 D)
// 移動攻撃(r1207-003 A・公開の印 monsucMoveAttack): 印が真か、デバッグ設定の入口からモンヒロサクセスを開いたときだけ芯へ moveAttack を渡す。
//   MONSUC_MATCH_RULE は道具(tools/success/game-fight.js)が写して読むので、別の関数で足す
const monsucMoveAtkOn = () => (typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monsucMoveAttack === true) || (typeof msxDebugOpened !== 'undefined' && msxDebugOpened === true);
const monsucMoveAtkRule = () => (monsucMoveAtkOn() ? { moveAttack: true } : {});
// 試合を1戦だけ回す(画面なし)。結果だけ見る・スキップ・観戦のどれでも同じ記録になる
const monsucCupMatch = (engine, catalog, suc, s, me, info0) => {
  const info = info0 || monsucCupInfo(suc, s, me);   // info0: 入れ物が opp・title を上書きした値(相手の忠誠度・人気をそろえる)
  const { teamA, teamB } = monsucTeams(catalog, suc, s, info);
  const r = engine.simulate({ ...MONSUC_MATCH_RULE, ...monsucMoveAtkRule(), seed: info.seed, catalog, teamA, teamB, balance: 'A', trace: true, ...(info.buffs ? { buffs: { A: info.buffs } } : {}) });
  return { r, teamA, teamB, buffs: info.buffs, seed: info.seed, info };
};

// 組み合わせ表の人気の番号(王者 1・ライバル 2・ほかは決まった乱数)。見せるだけ
const monsucPopOrder = (suc, s, entrants) => {
  const rng = suc.rngOf(s.id, s.turn, 'pop');
  const score = entrants.map((e, i) => ({ i, v: e.champ ? 1000 : e.rival ? 900 : e.you ? 200 + mscNum(s.pop) * 5 : rng() * 600 }));
  const order = score.slice().sort((a, b) => b.v - a.v);
  const no = []; order.forEach((x, k) => { no[x.i] = k + 1; });
  return no;
};

const MSC_CSS = `
.msc-root{position:fixed;inset:0;z-index:9000;overflow-y:auto;color:#fff;background:linear-gradient(180deg,#221a44,#141026 45%);
  padding:max(calc(8px + env(safe-area-inset-top)),52px) calc(10px + env(safe-area-inset-right)) calc(10px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));font-family:inherit}
.msc-wrap{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:8px;min-height:100%}
.msc-top{display:flex;align-items:center;gap:8px}
.msc-btn:disabled{opacity:.45;cursor:default;box-shadow:none}
.msc-btn .msc-qsub{display:block;font-size:10px;font-weight:800;line-height:1.2;margin-top:1px}
.msc-btn.s:disabled{padding-top:5px;padding-bottom:5px}
.msc-top b{flex:1;min-width:0;font-size:14px;color:#fde68a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msc-btn{border:0;border-radius:999px;padding:12px 14px;font-weight:900;font-size:15px;color:#fff;background:linear-gradient(90deg,#f472b6,#fb923c);box-shadow:0 3px 0 #9d174d;cursor:pointer;min-height:44px}
.msc-btn.y{background:#fde047;color:#3b2a05;box-shadow:0 3px 0 #a16207}
.msc-btn.g{background:#334155;box-shadow:0 3px 0 #0f172a;color:#e2e8f0}
.msc-btn.s{padding:8px 12px;font-size:13px;min-height:36px}
.msc-foot{display:flex;gap:8px;margin-top:auto;padding-top:6px}
/* 2026-11-20 再点検 バ-02・58: PC(1280×800)で「結果だけ見る・試合へ」が画面の下で切れていた → ボタンの段は下に留め、低い画面では能力の行を詰める */
.msc-wrap .msc-foot{position:sticky;bottom:0;z-index:5;background:linear-gradient(180deg,#0000,#140f2a 30%);padding-bottom:max(4px,env(safe-area-inset-bottom))}
@media (max-height:860px) and (min-width:700px){.msc-st{height:25px}}
.msc-foot>*{flex:1}
/* 結果の中身が長いと「次へ」が送った先に隠れていた。下に貼り付けて、いつも同じ位置に見せる(r1119-033 窓-41) */
.msc-foot{position:sticky;bottom:0;z-index:3;padding-bottom:max(6px,var(--mh-sa-bottom,0px));background:#0b0920;box-shadow:0 -10px 12px -4px #0b0920;margin-top:auto}
.msc-panel{border-radius:16px;overflow:hidden;background:#f6ead0;color:#3b2a14;box-shadow:0 4px 0 rgba(0,0,0,.35)}
.msc-head{background:linear-gradient(180deg,#7c4a1e,#5a3313);color:#fde68a;text-align:center;font-weight:900;padding:7px 8px;font-size:14px;letter-spacing:.04em}
.msc-bk{position:relative;padding:8px 6px 10px 8px}
.msc-row{position:relative;display:flex;align-items:center;gap:5px;height:40px;transition:opacity .4s}
.msc-row.out{opacity:.45}
.msc-row.tap{cursor:pointer}.msc-row.tap:active .msc-name{filter:brightness(.92)}
.msc-peek{margin-left:auto;flex:none;font-style:normal;font-size:12px;line-height:1;color:#b45309;opacity:.8}
.msc-peekwin{position:fixed;inset:0;z-index:60;background:#0009;display:flex;align-items:center;justify-content:center;padding:16px}
.msc-peekwin .in{width:100%;max-width:340px;max-height:calc(100% - 8px);overflow:auto;background:#f6ead0;color:#3b2a14;border-radius:16px;border:3px solid #d6a45a;padding:10px 12px 12px;box-shadow:0 8px 0 #0006}
.msc-peekwin .h{text-align:center;font-weight:900;font-size:14px;background:linear-gradient(180deg,#7c4a1e,#5a3313);color:#fde68a;border-radius:10px;padding:3px 0;margin:-2px -2px 8px}
.msc-peekwin .top{display:flex;align-items:center;gap:10px}
.msc-peekwin .msc-face.big{width:64px;height:64px;margin:0}
.msc-peekwin .nm{display:flex;flex-direction:column;min-width:0}.msc-peekwin .nm b{font-size:16px}.msc-peekwin .nm small{font-size:12px;font-weight:800;color:#78350f}
.msc-peekwin .sts{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:8px}
.msc-peekwin .sts i{font-style:normal}
.msc-peekwin .sts div{background:#fffaf0;border:1.5px solid #e2c89a;border-radius:8px;padding:2px 6px;display:flex;justify-content:space-between;align-items:baseline;font-size:12px;font-weight:800}.msc-peekwin .sts b{font-size:15px}
.msc-peekwin .apt{display:flex;align-items:center;gap:6px;margin-top:8px;font-size:12px;font-weight:800}.msc-peekwin .apt i{font-style:normal;color:#78350f}.msc-peekwin .apt b{margin-left:2px;color:#b45309}
.msc-peekwin .sub{margin-top:8px;font-size:12px;font-weight:900;color:#78350f}
.msc-peekwin .tk{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}.msc-peekwin .tk span{background:#fff;border:1.5px solid #e2c89a;border-radius:8px;padding:2px 6px;font-size:13px;font-weight:800}.msc-peekwin .tk small{margin-left:4px;color:#b45309;font-size:11px}
.msc-peekwin .nt{margin:8px 0 0;font-size:12px;line-height:1.5;color:#57534e}
.msc-peekwin .cl{display:block;width:100%;margin-top:10px}
.msc-no{flex:0 0 auto;width:22px;height:22px;border-radius:6px;background:#fff;border:2px solid #d6a45a;color:#b45309;font-weight:900;font-size:13px;display:grid;place-items:center}
.msc-name{flex:1 1 auto;width:auto;min-width:0;margin-right:6px;height:26px;border-radius:7px;background:#fffaf0;border:1.5px solid #e2c89a;display:flex;align-items:center;gap:4px;padding:0 6px;font-weight:800;font-size:13px}
.msc-name span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-name.you{background:#fde68a;border-color:#f59e0b}
.msc-name.foe{background:#fecdd3;border-color:#fb7185}
.msc-tag{flex:0 0 auto;font-size:9.5px;font-weight:900;color:#fff;border-radius:5px;padding:1px 4px;background:#9a3412}
.msc-tag.you{background:#f59e0b}.msc-tag.rv{background:#e11d48}.msc-tag.ch{background:#7c2d12}
.msc-face{flex:0 0 auto;width:32px;height:32px;border-radius:50%;background:#fff;border:2px solid #e5e7eb;overflow:hidden;display:grid;place-items:center;margin-left:auto}
.msc-face.you,.msc-face.foe{border-color:#f43f5e;box-shadow:0 0 0 2px #fecdd3}
.msc-face img{width:120%;height:120%;object-fit:contain}
/* 2026-11-20 再点検 バ-56・66: 絵が右端に約28pxで押し込まれ、誰か分からない → 名前の左に大きく置く */
.msc-row .msc-face{order:-1;width:38px;height:38px;max-height:calc(100% - 2px);margin-left:0}
.msc-row .msc-no{order:-2}
.msc-lines{position:absolute;top:8px;bottom:10px;right:6px;pointer-events:none}
.msc-lines path{fill:none;stroke-linecap:round}
.msc-lines .base{stroke:#cbb48b;stroke-width:2}
.msc-lines .win{stroke:#f97316;stroke-width:3.2;stroke-dasharray:1;stroke-dashoffset:1;animation:msc-draw .55s ease-out forwards}
.msc-lines .win.me{stroke:#ef4444}
@keyframes msc-draw{to{stroke-dashoffset:0}}
.msc-cupbadge{position:absolute;right:4px;top:50%;transform:translateY(-50%);width:48px;padding:6px 0;border-radius:10px;background:linear-gradient(180deg,#7f1d1d,#4c0519);border:2px solid #f59e0b;color:#fde68a;font-weight:900;font-size:11px;text-align:center;line-height:1.2}
.msc-cupbadge.lit{animation:msc-glow 1.2s ease-in-out infinite alternate}
@keyframes msc-glow{from{box-shadow:0 0 0 rgba(251,191,36,0)}to{box-shadow:0 0 16px rgba(251,191,36,.9)}}
.msc-note{font-size:12px;color:#fde68a;line-height:1.5}
.msc-note .nw{white-space:nowrap}.msc-note small{display:block;color:#cbd5e1;font-size:11px}
.msc-talk{display:flex;gap:8px;align-items:flex-start;background:#fffaf0;color:#3b2a14;border-radius:14px;padding:8px 10px;border:2px solid #e2c89a}
.msc-talk img{width:52px;height:52px;border-radius:50%;object-fit:cover;flex:0 0 auto;background:#fde68a}
.msc-talk p{margin:0;font-size:13px;font-weight:700;line-height:1.55}
.msc-talk em{font-style:normal;color:#e11d48}
.msc-talk{position:relative}.msc-sk{position:absolute;right:8px;top:50%;transform:translateY(-50%);border:0;border-radius:99px;background:#a67c3c;color:#fff;font-size:13px;font-weight:900;padding:0 12px;min-height:44px;min-width:72px}
.msc-talk:has(.msc-sk)>p{padding-right:84px}
.msc-row{transition:opacity .5s}
/* 2026-11-21 組み合わせ表の作り直し 案A「参考に寄せる」(r1119-052 ③・社長の選択 r1119-061・参考 taikai-bracket.png・v2 84〜90秒)。
   上に会場の絵の帯と大会名・顔は名前の帯の右の端(顔から線が出る)・負けた行は帯を灰色に沈めて顔を白黒・人気の1〜3番に色・WINNER の札・解説の立ち絵 */
.msc-ttl{display:inline-block;max-width:calc(100% - 16px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:middle;background:linear-gradient(180deg,#7c4a1e,#5a3313);color:#fde68a;border:1.5px solid #d6a45a;border-radius:99px;padding:3px 14px;font-weight:900;font-size:14px;letter-spacing:.04em;line-height:1.35;box-shadow:0 2px 0 rgba(0,0,0,.35)} /* バ-42: 大会まわりの見出しは この1つの形(受付・組み合わせ表・試合) */
.msc-venue{position:relative;height:64px;background:#3b2a52 center 38%/cover no-repeat;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px}
.msc-venue::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,16,38,0),rgba(20,16,38,.45))}
.msc-venue .msc-ttl{position:relative;z-index:1}
.msc-venue.low{height:auto;padding:6px 0;background:linear-gradient(180deg,#7c4a1e,#5a3313)}
.msc-venue.low::after{display:none}
.msc-bk.a .msc-row .msc-face{order:0;margin-left:-16px;position:relative;z-index:1;border:2px solid #d6a45a;background:#fff}
.msc-bk.a .msc-row .msc-no{order:0}
.msc-bk.a .msc-name{margin-right:0;border-radius:99px;padding:0 20px 0 9px}
.msc-bk.a .msc-row.out{opacity:1}
.msc-bk.a .msc-row.out .msc-name{background:#a8a29e;border-color:#78716c;color:#f5f5f4}
.msc-bk.a .msc-row.out .msc-face{border-color:#a8a29e}
.msc-bk.a .msc-row.out .msc-face img{filter:grayscale(1) brightness(.92)}
.msc-bk.a .msc-row.out .msc-peek{color:#f5f5f4}
.msc-bk.a .msc-no.p1{background:#f59e0b;border-color:#b45309;color:#fff}
.msc-bk.a .msc-no.p2{background:#2563eb;border-color:#1e40af;color:#fff}
.msc-bk.a .msc-no.p3{background:#dc2626;border-color:#991b1b;color:#fff}
.msc-bk.a .msc-cupbadge{width:52px;padding:4px 0 5px;font-size:9.5px;letter-spacing:.04em}
.msc-bk.a .msc-cupbadge .tr{display:block;font-size:20px;line-height:1.1}
.msc-panel .msc-note.in{color:#78350f;padding:0 10px 8px;font-weight:700}
.msc-talk.st{margin-top:14px;padding-left:92px;min-height:76px;align-items:center}
.msc-talk.st .msc-stand{position:absolute;left:4px;bottom:0;width:84px;height:96px;overflow:hidden;pointer-events:none}
.msc-talk.st .msc-stand img{width:100%;height:auto;border-radius:0;background:none;object-fit:initial;display:block;margin-top:-2px}
.msc-talk.st .msc-stand img.face{width:72px;height:72px;border-radius:50%;object-fit:cover;background:#fde68a;margin:14px 0 0 6px}
.msc-vs{position:relative;height:200px;border-radius:16px;overflow:hidden;background:#3b2a52 center/cover no-repeat}
.msc-vs::after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,rgba(20,16,38,.25),rgba(20,16,38,.05) 50%,rgba(20,16,38,.75))}
.msc-vs .cap{position:absolute;z-index:2;top:6px;left:50%;transform:translateX(-50%);background:rgba(20,16,38,.8);border-radius:999px;padding:3px 12px;font-size:12px;font-weight:900;color:#fde68a;white-space:nowrap}
.msc-vs .mon{position:absolute;z-index:1;bottom:26px;width:44%;height:150px;display:flex;align-items:flex-end;justify-content:center}
.msc-vs .mon img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 6px 6px rgba(0,0,0,.45))}
.msc-vs .mon.a{left:2%;animation:msc-inL .5s ease-out both}.msc-vs .mon.b{right:2%;animation:msc-inR .5s ease-out both}
.msc-vs .mon.a img{transform:scaleX(-1);--mh-art-flip:-1}
@keyframes msc-inL{from{transform:translateX(-60%);opacity:0}}@keyframes msc-inR{from{transform:translateX(60%);opacity:0}}
.msc-vs .vs{position:absolute;z-index:2;left:50%;top:48%;transform:translate(-50%,-50%);font-size:44px;font-weight:900;font-style:italic;color:#e0e7ff;text-shadow:0 3px 0 #312e81,0 0 14px rgba(129,140,248,.8);animation:msc-pop .5s .35s ease-out both}
@keyframes msc-pop{from{transform:translate(-50%,-50%) scale(2.2);opacity:0}}
.msc-vs .nm{position:absolute;z-index:2;bottom:4px;display:flex;align-items:center;gap:4px;background:rgba(20,16,38,.85);border-radius:8px;padding:2px 8px;font-size:12.5px;font-weight:900;max-width:48%}
.msc-vs .nm span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-vs .nm.a{left:6px}.msc-vs .nm.b{right:6px}
.msc-tabs{display:flex;gap:6px}
.msc-tabs button{flex:1;border:2px solid #475569;border-radius:999px;background:transparent;color:#e2e8f0;font-weight:900;font-size:13px;padding:7px 0;cursor:pointer;min-height:36px}
.msc-tabs button.on{background:#fde047;border-color:#fde047;color:#3b2a05}
.msx .msc-tabs button{text-align:center}
.msc-sheet{background:rgba(15,12,34,.85);border:1.5px solid #3f3a6b;border-radius:14px;padding:10px 8px}
.msc-sheet.grow{flex:1 1 auto;display:flex;flex-direction:column;justify-content:space-evenly}
.msc-st{display:grid;grid-template-columns:47px 1fr 60px 1fr 47px;align-items:center;gap:4px;height:30px;font-size:12.5px}
.msc-st b{text-align:center;font-weight:900;color:#cbd5e1}.msc-st b.up{color:#fde047}
.msc-st .lab{text-align:center;font-size:11.5px;font-weight:800;color:#e2e8f0;white-space:nowrap}
.msc-bar{height:9px;border-radius:5px;background:#1e1b3a;overflow:hidden;position:relative}
.msc-bar i{position:absolute;top:0;bottom:0;border-radius:5px;transform:scaleX(0);animation:msc-grow .8s ease-out forwards}
.msc-bar.l i{right:0;background:var(--bc,linear-gradient(90deg,#f472b6,#fb923c));transform-origin:right}
.msc-bar.r i{left:0;background:var(--bc,linear-gradient(90deg,#60a5fa,#3b82f6));transform-origin:left}
.msc-st b .msx-srk{font-size:10px;margin:0 2px}
.msx .msc-st b.up{position:static;font-size:inherit;text-shadow:none;white-space:nowrap;color:#fde047}
.msx .msc-btn{border-radius:999px;padding:12px 14px;font-weight:900;font-size:15px;color:#fff;background:linear-gradient(90deg,#f472b6,#fb923c);box-shadow:0 3px 0 #9d174d;min-height:44px;text-align:center}
.msx .msc-btn.y{background:#fde047;color:#3b2a05;box-shadow:0 3px 0 #a16207}
.msx .msc-btn.g{background:#334155;box-shadow:0 3px 0 #0f172a;color:#e2e8f0}
.msx .msc-btn.s{padding:8px 12px;font-size:13px;min-height:36px}
@keyframes msc-grow{to{transform:scaleX(1)}}
.msc-apt{display:flex;gap:3px;justify-content:center}
.msc-apt span{width:21px;height:21px;border-radius:6px;display:grid;place-items:center;font-size:11px;font-weight:900;background:#1e293b;color:#64748b}
.msc-apt span.S,.msc-apt span.A{background:#fde047;color:#3b2a05}.msc-apt span.B{background:#be123c;color:#fff}.msc-apt span.C{background:#4c1d95;color:#ddd6fe}
.msc-aptrow{display:flex;align-items:center;justify-content:space-between;gap:4px;margin-top:6px}
.msc-aptrow .lab{font-size:11.5px;font-weight:800;color:#e2e8f0;white-space:nowrap}
.msc-tl{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.msc-tl div{display:flex;flex-direction:column;gap:4px}
.msc-tl span{display:block;border-radius:8px;padding:5px 7px;background:#1e1b3a;font-size:12px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-tl small{color:#94a3b8;font-size:10.5px;margin-left:4px}
/* 育てた人が長いときだけ折り返す(名札はひとかたまりで割らない) */
.msc-tl span.msc-brd-wrap{white-space:normal;overflow:visible}
.msc-tl span .msc-lbl{font-style:normal;white-space:nowrap}
/* 技・能力の一覧は枠の上から並べる(space-evenly で下に寄っていた r1115-202 L10) */
.msc-sheet.grow>.msc-tl{flex:none;margin-bottom:auto;align-items:start}
.msc-hint{display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:800;color:#fff}
.msc-fc{display:flex;gap:6px}
.msc-fcnote{margin:-2px 2px 0;font-size:11.5px;font-weight:800;color:#cbd5e1;text-align:center}
.msc-fc>span{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;padding:5px 4px;border-radius:12px;background:#1e1a36;border:1.5px solid #475569;color:#e2e8f0}
.msc-fc small{font-size:10.5px;font-weight:800;color:#cbd5e1;white-space:nowrap}
.msc-fc b{font-size:15px;font-weight:900;color:#fff;white-space:nowrap}
.msc-fc .p.easy{border-color:#fde047}.msc-fc .p.easy b,.msc-fc .p.good b{color:#fde047}.msc-fc .p.hard b{color:#fb923c}.msc-fc .p.none b{color:#f87171}
.msc-fc b.r{display:flex;gap:2px}.msc-fc b.r i{font-style:normal;font-size:11px;width:19px;height:19px;border-radius:5px;display:grid;place-items:center;background:#1e293b;color:#64748b}.msc-fc b.r i.y{background:#fde047;color:#3b2a05}
.msc-why{display:flex;gap:8px;align-items:center;padding:8px 10px;border-radius:12px;background:#2a1530;border:1.5px solid #be123c;color:#fff;font-size:12.5px;font-weight:800}
.msc-why b{flex:0 0 auto;font-size:11px;padding:2px 7px;border-radius:99px;background:#be123c;color:#fff;white-space:nowrap}
.msc-hint img{width:32px;height:32px;border-radius:50%;object-fit:cover;flex:0 0 auto}
.msc-hint em{font-style:normal;color:#fde047}
.msc-stage{position:relative;border-radius:16px;overflow:hidden;background:#2a2147 center/cover no-repeat}
.msc-stage .ambw-ring{background:linear-gradient(180deg,rgba(20,16,38,.15),rgba(20,16,38,.55))}
.msc-mp{border-radius:12px;padding:7px 9px;background:rgba(15,12,34,.88);border:1.5px solid #3f3a6b}
.msc-mp.a{border-color:#f472b6}.msc-mp.b{border-color:#60a5fa}
.msc-mp .h{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:900;min-width:0}
.msc-mp .h span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1}
.msc-mp .h small{color:#94a3b8;font-size:10.5px;font-weight:700}
.msc-mp .h img{width:24px;height:24px;border-radius:50%;object-fit:cover}
.msc-mp .bars{display:flex;align-items:center;gap:6px;margin-top:4px}
.msc-mp .bars>div{flex:1}
.msc-mp .num{font-size:12px;font-weight:900;text-align:right;min-width:62px}
.msc-mp .num small{color:#94a3b8;font-size:10px}
.msc-buff{display:inline-flex;align-items:center;gap:3px;margin-left:4px;padding:1px 6px;border-radius:999px;background:#fde047;color:#3b2a05;font-size:10px;font-weight:900}
.msc-speed{display:flex;gap:5px}
.msc-speed button{flex:1;border:1.5px solid #475569;border-radius:999px;background:transparent;color:#e2e8f0;font-size:12px;font-weight:900;padding:6px 0;min-height:34px;cursor:pointer}
.msc-speed button.on{background:#a5f3fc;color:#0c4a6e;border-color:#a5f3fc}
.msc-end{position:absolute;inset:0;z-index:5;display:grid;place-items:center;background:rgba(10,8,24,.45);font-size:46px;font-weight:900;letter-spacing:.06em;animation:msc-fade .35s ease-out both}
.msc-end.w{color:#fde047;text-shadow:0 4px 0 #9a3412,0 0 18px rgba(251,191,36,.9)}
.msc-end.l{color:#cbd5e1;text-shadow:0 4px 0 #1e293b}
@keyframes msc-fade{from{opacity:0;transform:scale(1.3)}}
.msc-hero{position:relative;flex:1 1 auto;min-height:330px;border-radius:16px;overflow:hidden;background:#3b2a52 center/cover no-repeat}
.msc-rays{position:absolute;inset:-40%;background:repeating-conic-gradient(from 0deg,rgba(253,224,71,.38) 0 9deg,rgba(253,186,116,.08) 9deg 18deg);animation:msc-spin 14s linear infinite}
.msc-hero.lose .msc-rays{display:none}
.msc-hero.lose::before{content:'';position:absolute;inset:0;z-index:1;background:linear-gradient(180deg,rgba(15,23,42,.78),rgba(15,23,42,.9));-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px)} /* バ-03: 観客席の点に字が埋もれる → 暗く・ぼかす */
@keyframes msc-spin{to{transform:rotate(360deg)}}
.msc-hero .big{position:absolute;z-index:3;left:0;right:0;top:14px;text-align:center;font-size:54px;font-weight:900;letter-spacing:.06em;animation:msc-fade .5s ease-out both}
.msc-hero.win .big{color:#fde047;-webkit-text-stroke:2px #9a3412;text-shadow:0 5px 0 #7c2d12,0 0 22px rgba(251,191,36,.85);paint-order:stroke fill}
.msc-hero.lose .big{left:50%;right:auto;width:max-content;max-width:92%;color:#fff;-webkit-text-stroke:2px #0f172a;paint-order:stroke fill;text-shadow:0 4px 0 #0f172a,0 0 14px rgba(0,0,0,.9);font-size:46px;background:rgba(2,6,23,.72);border-radius:14px;padding:0 16px 4px;animation:msc-lose-drop .7s cubic-bezier(.3,1.5,.6,1) both}
@keyframes msc-lose-drop{from{opacity:0;transform:translate(-50%,-60px) rotate(0)}to{opacity:1;transform:translate(-50%,0) rotate(-4deg)}}
.msc-hero.lose .sub{top:92px}
.msc-hero .sub{position:absolute;z-index:3;left:8px;right:8px;top:84px;text-align:center;font-size:13px;font-weight:900;color:#fff;text-shadow:0 2px 3px rgba(0,0,0,.8)}
.msc-hero .sub .nw{display:inline-block;white-space:nowrap}
.msc-hero .who{position:absolute;z-index:2;left:50%;bottom:58px;transform:translateX(-50%);width:62%;height:56%;display:flex;align-items:flex-end;justify-content:center}
.msc-hero .who img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.5))}
.msc-hero.win .who{height:46%}
.msc-hero.win .who img{animation:msc-hop 1.1s ease-in-out infinite}
.msc-hero.lose .who img{filter:grayscale(.75) brightness(.72) drop-shadow(0 8px 8px rgba(0,0,0,.5));transform-origin:50% 100%;animation:msc-droop 1.1s ease-out .2s both} /* バ-03: しょんぼり(うなだれて沈む) */
@keyframes msc-droop{from{transform:none}to{transform:translateY(7%) rotate(-7deg) scaleY(.93)}}
@media (prefers-reduced-motion:reduce){.msc-hero.lose .who img,.msc-hero.lose .big{animation:none}.msc-hero.lose .who img{transform:translateY(7%) rotate(-7deg) scaleY(.93)}.msc-hero.lose .big{transform:translate(-50%,0) rotate(-4deg)}}
@keyframes msc-hop{0%,100%{transform:translateY(0)}45%{transform:translateY(-14px)}}
/* 優勝の画面(2026-11-14 社長): 勝ったモンスターを大きく・明るく、字と帯に隠れない所へ。上から 優勝! → モンスター → 大会の帯 → ライバルの帯 と縦に並べて重ねない */
.msc-hero.hi{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 8px 10px}
.msc-hero.hi::after{content:'';position:absolute;inset:0;z-index:1;pointer-events:none;background:radial-gradient(ellipse 58% 42% at 50% 52%,rgba(255,251,225,.62),rgba(255,236,170,.18) 58%,rgba(24,14,48,.5) 100%)}
.msc-hero.hi .big{position:relative;top:auto;left:auto;right:auto;z-index:3;font-size:50px;line-height:1.05}
.msc-hero.hi .who{position:relative;z-index:2;left:auto;bottom:auto;transform:none;width:92%;height:clamp(200px,44vh,340px);flex:none}
.msc-hero.hi .who img{filter:brightness(1.1) saturate(1.08) drop-shadow(0 0 16px rgba(255,236,150,.95)) drop-shadow(0 10px 10px rgba(0,0,0,.45))}
.msc-hero.hi .who::after{content:'';position:absolute;left:33%;right:33%;bottom:-6px;height:18px;border-radius:50%;background:rgba(0,0,0,.35);z-index:-1}
.msc-hero.hi .sub{position:relative;top:auto;left:auto;right:auto;z-index:3;max-width:100%;border-radius:999px;background:rgba(15,23,42,.82);border:1.5px solid #fde04799;padding:4px 14px;text-shadow:none}
.msc-hero.hi .rival{position:relative;left:auto;right:auto;bottom:auto;width:100%;box-sizing:border-box}
@media (max-height:500px) and (orientation:landscape){.msc-hero.hi .who{height:clamp(190px,58vh,260px)}.msc-hero.hi .big{font-size:42px}}
.msc-hero .rival{position:absolute;z-index:3;left:8px;right:8px;bottom:10px;display:flex;align-items:center;gap:6px;border-radius:999px;background:rgba(76,5,25,.9);border:1.5px solid #fb7185;padding:5px 10px;font-size:12.5px;font-weight:900}
.msc-hero .rival span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.msc-hero .rival em{font-style:normal;background:#fde047;color:#3b2a05;border-radius:999px;padding:1px 8px;font-size:11px}
.msc-rw{display:flex;align-items:center;gap:8px;border-radius:12px;background:rgba(15,12,34,.88);border:1.5px solid #3f3a6b;padding:9px 10px;font-size:13px;font-weight:800;animation:msc-fade .35s ease-out both}
.msc-rw .i{font-size:20px;width:26px;text-align:center}
.msc-rw .k{flex:0 0 6.6em;white-space:nowrap} /* 見出しの列の幅をそろえて、値の書き出しをそろえる(r1115-051。1番長い「修行チケット」「能力ポイント」が入る幅) */
.msc-rw .v{flex:1;min-width:0;color:#e2e8f0;font-size:12.5px}
.msc-rw.big{background:linear-gradient(90deg,rgba(161,98,7,.55),rgba(15,12,34,.88));border-color:#fde047}
.msc-rw.band{padding:12px 12px;font-size:15px;box-shadow:0 0 16px rgba(253,224,71,.35)}.msc-rw.band .v{font-size:15px;color:#fef9c3;font-weight:900}.msc-rw.band .k em{font-style:normal;margin-left:4px;color:#fde047}
.msc-rws{display:flex;flex-direction:column;gap:4px}.msc-rw.sm{padding:5px 10px;font-size:12px;font-weight:700;border-radius:10px}.msc-rw.sm .i{font-size:15px}.msc-rw.sm .v{font-size:12px}
.msc-pops{position:absolute;z-index:4;right:6px;top:22%;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:none}
.msc-pops b{font-size:22px;font-weight:900;color:#fff;-webkit-text-stroke:1.5px #7c2d12;paint-order:stroke fill;text-shadow:0 3px 0 #7c2d12,0 0 12px rgba(251,191,36,.9);background:rgba(15,12,34,.55);border-radius:10px;padding:1px 8px;white-space:nowrap;animation:msc-pop-in .5s cubic-bezier(.3,1.6,.6,1) both}
@keyframes msc-pop-in{from{opacity:0;transform:translateX(-30px) scale(.4)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.msc-pops b{animation:none}}
.msc-again{border-radius:16px;background:rgba(15,12,34,.92);border:1.5px solid #3f3a6b;padding:10px;display:flex;flex-direction:column;gap:7px}
.msc-again h3{margin:0;text-align:center;font-size:15px;font-weight:900}
.msc-again p{margin:0;text-align:center;font-size:11.5px;color:#cbd5e1}
.msc-again p em{font-style:normal;color:#fde047;font-weight:900}
.msc-pick{display:flex;align-items:center;gap:8px;border:0;border-radius:12px;padding:9px 10px;color:#fff;font-weight:900;font-size:14px;text-align:left;cursor:pointer;min-height:48px}
.msc-pick img{width:30px;height:30px;object-fit:contain;flex:0 0 auto}
.msc-pick small{display:block;font-size:12px;font-weight:700;opacity:.95}
.msc-pick>span{flex:1;min-width:0}
.msc-pick .n{flex:0 0 auto;font-size:20px;font-weight:900;line-height:1;padding:4px 8px;border-radius:10px;background:rgba(0,0,0,.28)} /* バ-43: 持っている数は右端に大きく */
.msc-pick .n small{display:inline;font-size:11px;margin-right:1px}
.msc-pick.sand{background:linear-gradient(90deg,#ea580c,#f59e0b)}
.msc-pick.rain{background:linear-gradient(90deg,#be185d,#6d28d9,#2563eb)}
.msc-pick.quit{background:#334155;justify-content:center;font-size:13px}
.msc-pick:disabled{background:#475569;color:#fff;cursor:default;opacity:1}.msc-pick:disabled img{filter:grayscale(1);opacity:.7}.msc-pick:disabled small{color:#e2e8f0} /* バ-44: 押せない札も字は読めるまま・理由を1行 */
.msc-cut{position:relative;flex:1 1 auto;min-height:380px;border-radius:16px;overflow:hidden;background:#3b2a52 center/cover no-repeat}
.msc-cut .word{position:absolute;z-index:3;left:0;right:0;top:20px;text-align:center;font-size:56px;font-weight:900;color:#fde047;-webkit-text-stroke:2px #9a3412;text-shadow:0 5px 0 #7c2d12,0 0 22px rgba(251,191,36,.9);animation:msc-fade .45s ease-out both}
.msc-cut .sub{position:absolute;z-index:3;left:8px;right:8px;top:94px;text-align:center;font-size:13px;font-weight:900;text-shadow:0 2px 3px rgba(0,0,0,.85)}
.msc-cut .duo{position:absolute;z-index:2;left:0;right:0;bottom:80px;height:52%;display:flex;align-items:flex-end;justify-content:center;gap:2%}
.msc-cut .duo img{max-width:46%;max-height:100%;object-fit:contain;filter:drop-shadow(0 8px 8px rgba(0,0,0,.5))}
.msc-cut .duo img.a{transform:scaleX(-1);--mh-art-flip:-1;filter:drop-shadow(0 0 14px rgba(253,224,71,.95)) drop-shadow(0 8px 8px rgba(0,0,0,.5))}
.msc-cut .say{position:absolute;z-index:3;left:8px;right:8px;bottom:8px;display:flex;align-items:center;gap:8px;border-radius:14px;background:rgba(15,12,34,.9);border:1.5px solid #fde047;padding:6px 10px}
.msc-cut .say img{width:50px;height:50px;border-radius:50%;object-fit:cover;flex:0 0 auto;border:2px solid #fde047}
.msc-cut .say b{display:block;font-size:11px;color:#fde047}
.msc-cut .say p{margin:0;font-size:13.5px;font-weight:800}
.msc-eff{border-radius:12px;background:rgba(15,12,34,.88);border:1.5px solid #3f3a6b;padding:8px 10px;font-size:12px;display:grid;grid-template-columns:auto 1fr;gap:4px 10px}
.msc-eff b{color:#fbcfe8;white-space:nowrap}
@media (orientation:landscape) and (max-height:520px){
  .msc-wrap{max-width:760px}
  .msc-hero,.msc-cut{min-height:260px}
  .msc-hero .who{height:50%}
  .msc-cut .duo{bottom:70px;height:46%}
  .msc-vs{height:170px}.msc-vs .mon{height:120px}
}
@media (max-width:340px){
  .msc-name{font-size:12px}
  .msc-tag{font-size:8.5px;padding:1px 3px}
  .msc-st{grid-template-columns:30px 1fr 64px 1fr 30px;font-size:12px}
  .msc-hero .big,.msc-cut .word{font-size:46px}
}
/* 負けた時は、短い画面でも3つの選択を先に見せる。横は絵と選択を左右に分ける。 */
@media (max-height:780px){
  .msc-root[data-msc-phase="lose"]{padding-top:max(10px,env(safe-area-inset-top))}
  [data-msc-lose] .msc-hero.lose{min-height:clamp(150px,calc(var(--mh-vh) - 400px),320px)}
  [data-msc-lose] .msc-hero.lose .big{top:3px;font-size:28px}
  [data-msc-lose] .msc-hero.lose .sub{top:48px;font-size:12px}
  [data-msc-lose] .msc-hero.lose .who{bottom:10px;height:52%}
  [data-msc-lose] .msc-again{gap:4px;padding:6px}
  [data-msc-lose] .msc-pick{font-size:13px;padding:4px 6px;gap:5px}
  [data-msc-lose] .msc-pick small{font-size:11px}
  [data-msc-lose] .msc-pick .n{font-size:17px;padding:4px 6px}
}
@media (orientation:portrait) and (max-height:670px){
  [data-msc-lose] .msc-hero.lose{min-height:clamp(142px,calc(var(--mh-vh) - 424px),245px)}
  [data-msc-lose] .msc-talk{align-items:center;padding:4px 6px}
  [data-msc-lose] .msc-talk img{width:38px;height:38px}
  [data-msc-lose] .msc-talk p{font-size:11px;line-height:1.35}
}
@media (orientation:landscape) and (max-height:520px){
  .msc-wrap[data-msc-lose]{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,1.2fr);grid-template-rows:1fr auto auto;align-content:center}
  [data-msc-lose] .msc-hero.lose{min-height:140px;grid-column:1}
  [data-msc-lose] .msc-again{grid-column:2;grid-row:1/4;justify-content:center}
  [data-msc-lose] .msc-why,[data-msc-lose] .msc-talk{grid-column:1;padding:4px;font-size:11px}
  [data-msc-lose] .msc-talk p{font-size:11px}
  [data-msc-lose] .msc-talk img{width:36px;height:36px}
}
`;

// ---- 組み合わせ表(B1)。勝ち上がりの線が段ごとに伸びる。result が 'win' なら決勝の線が優勝まで伸びる ----
// 組み合わせ表で出場者の行を押したときの窓(2026-11-21 再点検 バ-45「相手を押しても強さや技が見られない」)。
//   決勝の相手は能力6つと技(試合の前の画面と同じ値)。ほかの出場者はこの大会では戦わないので、種の得意な間合いと覚える技だけ
// 相手が使う技(試合・組み合わせ表・試合の前の画面で同じ物を見る。2026-12-26: 表示だけ種の技表の先頭を出していて、試合と違った)。
//   ライバルは芯が選んだ技(techIds)をそのまま。無い相手は種の技表の先頭から個数ぶん(r1116-002)
const monsucFoeTechs = (list, opp) => {
  const all = Array.isArray(list) ? list : []; const o = opp || {};
  const own = Array.isArray(o.techIds) ? o.techIds.map((id) => all.find((t) => t.id === id)).filter(Boolean) : [];
  return own.length ? own : all.slice(0, Math.max(1, Number(o.techs) || 2));
};
function MscEntrantPeek({ suc, s, info, catalog, e, isFoe, known, name, no, colors, onClose }) {
  const o = (isFoe && info.opp) || {};
  const DIST = typeof AMBW_DIST !== 'undefined' ? AMBW_DIST : ['零', '近', '中', '遠'];
  const sp = catalog && catalog.species ? catalog.species[e.species] : null;
  const allTechs = (sp && Array.isArray(sp.techs) ? sp.techs : []);
  const techs = isFoe ? monsucFoeTechs(allTechs, o) : allTechs.slice(0, 3);
  const apt = sp && Array.isArray(sp.apt) ? sp.apt : null;
  const st = o.stats || null;
  const brd = e.breeder && typeof msxBreederLabel === 'function' ? msxBreederLabel(e.breeder, e.rivalKind || o.rivalKind) : '';
  return (
    <div className="msc-peekwin" onClick={onClose} data-msc-peek={isFoe ? 'foe' : 'other'}>
      <div className="in" onClick={(ev) => ev.stopPropagation()}>
        <div className="h">{isFoe ? '決勝の相手' : '出場者'}</div>
        <div className="top"><span className="msc-face big"><MscMyMon sp={e.species} colors={colors}/></span>
          <div className="nm"><b>{name}</b><small>{no}番人気{e.champ ? '・👑王者' : ''}{e.rival ? '・ライバル' : ''}</small>{brd ? <small>{brd}</small> : null}</div></div>
        {isFoe && st ? <div className="sts">{MSC_STAT_KEYS.map((k) => <div key={k}><i>{MSC_STAT_JP[k]}</i><b>{mscNum(st[k])}</b></div>)}</div> : null}
        {apt ? <div className="apt"><i>間合いの適性</i>{DIST.map((d, k) => <span key={d}>{d}<b>{apt[k] || '—'}</b></span>)}</div> : null}
        <div className="sub">{isFoe ? '使う技' : '覚える技(一部)'}</div>
        <div className="tk">{techs.length ? techs.map((t) => <span key={t.id}>{t.kind === 'pow' ? '🏋️' : '📖'}{t.name}<small>{(t.dist || []).map((d) => DIST[d]).join('')}</small></span>) : <span>—</span>}</div>
        {isFoe ? null : <p className="nt msx-kp">{known ? 'この大会では戦わない相手です。' : '決勝の相手は、表が決勝まで進むと分かります。'}能力は、決勝の相手だけ見られます</p>}
        <button type="button" className="msc-btn g s cl" onClick={onClose} data-msc-peek-close>閉じる</button>
      </div>
    </div>);
}
function MonsucBracket({ suc, s, info, catalog, result: resultProp, onFight, onResultOnly, onClose, canSkip }) {
  const [peek, setPeek] = useState(null); // 押した出場者の窓(2026-11-21 再点検 バ-45)
  const result = resultProp || (typeof window !== 'undefined' && window.__MSC_BK_RESULT) || null; // 後ろは撮影用(決勝のあとの表の止め絵)
  // 2026-11-14 社長「トーナメントの表示がおかしい。最初に1回戦が動く演出がない。バトルは決勝の一戦だけ」で作り直し(参考 taikai-bracket.png・v2 84〜90秒・v4 48〜52秒)
  //   8体・自分はいちばん上・番号は人気順(1〜8)・1番人気の王者は反対の山。開いたら 1回戦→準決勝 が自動で進む(勝った側へ線が赤く伸び、負けた側は暗くなる・自分も演出で勝ち上がる)。
  //   解説のひとこと・SKIP。戦うのは決勝の1戦だけ。線は行の高さ H から px で引く(行と線がずれない)
  const bk = info.bracket;
  const [stage, setStage] = useState(0); // 0=開いた直後 1=1回戦のあと 2=準決勝のあと 3=決勝の前
  useEffect(() => {
    const k = (typeof window !== 'undefined' && Number(window.__MSC_BK_T)) || 1; // 撮影用: 動きをゆっくりにする倍率(ふだんは 1)
    // スキップで決勝まで進めたあと、残りの時計で段が戻らないように(大きい方だけ取る)
    const up = (n) => setStage((v) => Math.max(v, n));
    const ts = [setTimeout(() => up(1), 1200 * k), setTimeout(() => up(2), 3000 * k), setTimeout(() => up(3), 4800 * k)];
    return () => ts.forEach(clearTimeout);
  }, []);
  const [vh, setVh] = useState(() => (typeof window !== 'undefined' ? window.innerHeight : 844));
  useEffect(() => { const f = () => setVh(window.innerHeight); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f); }, []);
  if (!bk) return null;
  const Z = '\u200b'; // 折ってよい所の印(字の札は msx-kp で、ここと句読点でだけ折れる)
  const E = bk.entrants;
  const st = result ? 3 : stage;
  const no = bk.pop && bk.pop.length === E.length ? bk.pop : monsucPopOrder(suc, s, E);
  const r1 = bk.rounds[0] || []; const r2 = bk.rounds[1] || [];
  const fi = (bk.final && bk.final[1]) || 4; // 決勝の相手の行(4〜7)
  const out = (i) => (st >= 1 && !r1.includes(i)) || (st >= 2 && r1.includes(i) && !r2.includes(i)) || (result === 'win' && i === fi) || (result === 'lose' && i === 0);
  const band = vh >= 700; // 会場の絵の帯は高い画面だけ(低い画面は大会名の帯だけにして、8人を1画面に入れる)
  const land = vh < 430 && typeof window !== 'undefined' && window.innerWidth > window.innerHeight; // 横の低い画面は、8体と下のボタンを1画面に入れる
  const H = land ? Math.max(24, Math.min(36, Math.floor((vh - 138) / 8))) : Math.max(36, Math.min(68, Math.floor((vh - (band ? 404 : 354)) / 8))); // 2026-11-21 バ-45: 縦の表と下のボタンの間の空き(約70px)を行の高さへ回す(395→340) // 行の高さ(下に大きな空きを残さない。上の余白 52px と、結果だけ見るのボタンの副題の分も引く r1115-172)。解説が3行になる・足元の安全域の分も引く(下のボタンが切れた r1115-202 M12)
  const yOf = (i) => i * H + H / 2;
  const X = [0, 22, 44, 66, 84]; const W = 90;
  const pair = (a, c, lv) => `M${X[lv]} ${a}H${X[lv + 1]}M${X[lv]} ${c}H${X[lv + 1]}M${X[lv + 1]} ${a}V${c}`;
  const m1 = [0, 1, 2, 3].map(k => (yOf(2 * k) + yOf(2 * k + 1)) / 2);
  const m2 = [0, 1].map(j => (m1[2 * j] + m1[2 * j + 1]) / 2); const m3 = (m2[0] + m2[1]) / 2;
  const base = [0, 1, 2, 3].map(k => pair(yOf(2 * k), yOf(2 * k + 1), 0)).concat(pair(m1[0], m1[1], 1), pair(m1[2], m1[3], 1), pair(m2[0], m2[1], 2), `M${X[3]} ${m3}H${X[4]}`);
  const win = [];
  if (st >= 1) r1.forEach((w, k) => win.push({ d: `M${X[0]} ${yOf(w)}H${X[1]}V${m1[k]}`, key: `a${k}` }));
  if (st >= 2) r2.forEach((w, j) => win.push({ d: `M${X[1]} ${m1[2 * j + (w === r1[2 * j] ? 0 : 1)]}H${X[2]}V${m2[j]}`, key: `b${j}` }));
  // 決勝の前は、赤い線は決勝の入口(準決勝を勝ったところ)で止める。優勝の札へ伸びるのは、決勝が終わって勝った側の1本だけ
  if (st >= 3) [0, 1].forEach(j => win.push({ d: `M${X[2]} ${m2[j]}H${X[3]}`, key: `c${j}` }));
  if (result === 'win' || result === 'lose') win.push({ d: `M${X[3]} ${m2[result === 'win' ? 0 : 1]}V${m3}H${X[4]}`, key: 'f' });
  const foe = E[fi]; const champ = E.find(e => e.champ) || foe;
  // 表の中で同じ名前が2つ出ないように(名前の無い出場者は種の名前なので、同じ種が2体いると重なっていた r1115-202 M16)。
  //   自分・決勝の相手・王者・ライバルの名前はそのまま、ほかの重なった子だけ「Ⅱ・Ⅲ」を付ける(見せる名前だけ。芯の値は変えない)
  const shownName = (() => {
    const base = E.map((e) => (e.you ? info.meName : e.name || mscMonName(e.species)));
    const keep = E.map((e, i) => Boolean(e.you || i === fi || e.champ || e.rival));
    const used = new Set(base.filter((n, i) => keep[i])); const out = base.slice();
    E.forEach((e, i) => { if (keep[i]) return; let n = base[i]; for (let k = 2; used.has(n) && k < 10; k++) n = `${base[i]}${['', '', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ'][k]}`; used.add(n); out[i] = n; });
    return out;
  })();
  const nm = (e) => { const i = E.indexOf(e); return i >= 0 ? shownName[i] : (e.you ? info.meName : e.name || mscMonName(e.species)); };
  // 同じ絵の出場者は色違いにする(2026-11-21 再点検 バ-45「ゴウリキとガンテツは同じ絵で見分けがつかない」)。
  //   自分・決勝の相手・王者・ライバルはそのままの色。ほかで同じ種の2体目からを1色に染める(見せる絵だけ。芯の値は変えない)
  const shownColors = (() => {
    const pal = ['blue', 'green', 'purple', 'orange', 'red', 'teal'];
    const keepFirst = E.map((e, i) => Boolean(e.you || i === fi || e.champ || e.rival));
    const seen = {}; const out = E.map((e) => (e.you ? info.colors : e.colors));
    E.map((e, i) => ({ e, i })).sort((a, b) => (keepFirst[b.i] ? 1 : 0) - (keepFirst[a.i] ? 1 : 0) || a.i - b.i).forEach(({ e, i }) => {
      const k = e.species; const n = seen[k] || 0; seen[k] = n + 1;
      if (n > 0 && !keepFirst[i] && !mscDyed(out[i])) { const c = pal[(n - 1) % pal.length]; out[i] = [c, c, c]; }
    });
    return out;
  })();
  const coach = mscAssistant(s.aid);
  const top = E[no.indexOf(1)] || E[0]; const upsets = r1.filter(w => w !== 0 && w !== fi && no[w] >= 5); const foeNo = no[fi];
  const lines = [
    top.you ? <>「<em>1番人気は{Z} {info.meName}!</em>{Z} まずは{Z} 1回戦から{Z} 見ていこう。{Z}{info.meName}が{Z} 戦うのは{Z} 決勝の1戦だよ」</> : <>「<em>1番人気は{Z} {top.champ ? '王者の ' : ''}{nm(top)}!</em>{Z} {info.meName}が{Z} 戦うのは{Z} 決勝の1戦だよ。{Z}まずは{Z} 1回戦を{Z} 見ていこう」</>,
    upsets.length ? <>「<em>大穴!{Z} {nm(E[upsets[0]])}</em> が{Z} 勝ち上がったぞ!{Z} {info.meName}も{Z} 1回戦を{Z} 勝ち上がり!」</> : <>「1回戦が{Z} おわったよ。{Z}<em>{info.meName}</em>は{Z} 順当に{Z} 勝ち上がり!」</>,
    foeNo >= 4 ? <>「<em>大穴!{Z} {nm(foe)}</em>{Z} 決勝まで{Z} きたぞ!{Z} {info.meName}は{Z} 準決勝も{Z} 勝って{Z} 決勝へ!」</> : <>「準決勝も{Z} おわったよ。{Z}<em>{info.meName}</em>は{Z} 決勝へ!{Z} 反対の山からは{Z} <em>{nm(foe)}</em>」</>,
  ];
  const champNo1 = no[E.indexOf(champ)] === 1;
  const finalLine = foe.rival
    ? <>「{champNo1 && champ !== foe ? <>1番人気は{Z} 王者の {nm(champ)}!{Z} でも、{Z}</> : null}決勝の相手は{Z} <em>ライバルの {nm(foe)}</em> だよ。{Z}勝てば{Z} 能力ポイントが1.5倍!」</>
    : foe.champ
      ? <>「決勝の相手は{Z} 1番人気の王者{Z} <em>{nm(foe)}</em>!{Z} {info.opp && info.opp.note ? `${info.opp.note}、だって。` : ''}{Z}ここで勝てば{Z} 大金星だよ!」</>
      : <>「決勝の相手は{Z} <em>{nm(foe)}</em>!{Z} あわてずに{Z} いこうね」</>;
  return (
    <div className="msc-wrap" data-msc-bracket data-msc-stage={st}>
      {/* 2026-11-20 再点検 バ-06・16・19・41: 大会名が戻るの横と表の見出しで二重だった → 表の見出しだけにする */}
      <div className="msc-top"><button className="msc-btn g s" data-msc-close onClick={onClose}>← 戻る</button></div>
      <div className="msc-panel">
        <div className={`msc-venue ${band ? '' : 'low'}`} style={band ? { backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})` } : undefined} data-msc-venue><span className="msc-ttl">{info.title} {MSC_STARS(info.star)}</span></div>
        <div className="msc-bk a">
          {E.map((e, i) => (
            <div key={i} className={`msc-row ${out(i) ? 'out' : ''} ${e.you ? '' : 'tap'}`} style={{ paddingRight: W, height: H }} data-msc-entrant={e.you ? 'you' : i === fi ? 'foe' : i}
              role={e.you ? undefined : 'button'} tabIndex={e.you ? undefined : 0} onClick={e.you ? undefined : () => setPeek(i)} onKeyDown={e.you ? undefined : (ev) => { if (ev.key === 'Enter' || ev.key === ' ') setPeek(i); }}>
              <span className={`msc-no ${no[i] <= 3 ? `p${no[i]}` : ''}`} title={`${no[i]}番人気`} aria-label={`${no[i]}番人気`}>{no[i]}</span>
              <span className={`msc-name ${e.you ? 'you' : i === fi ? 'foe' : ''}`}><span>{nm(e)}</span>
                {e.you && <i className="msc-tag you">あなた</i>}
                {e.rival && <i className="msc-tag rv">ライバル</i>}
                {e.champ && <i className="msc-tag ch">👑王者</i>}
                {e.you ? null : <i className="msc-peek" aria-hidden="true">ⓘ</i>}
              </span>
              <span className={`msc-face ${e.you ? 'you' : i === fi ? 'foe' : ''}`}><MscMyMon sp={e.species} colors={shownColors[i]}/></span>
            </div>
          ))}
          <svg className="msc-lines" width={W} height={H * 8} viewBox={`0 0 ${W} ${H * 8}`} style={{ width: W, height: H * 8 }}>
            {base.map((d, k) => <path key={k} className="base" d={d}/>)}
            {win.map(w => <path key={w.key} className="win me" d={w.d} pathLength="1"/>)}
          </svg>
          <div className={`msc-cupbadge ${result === 'win' ? 'lit' : ''}`} style={{ right: 4 }} aria-label="優勝"><span className="tr">🏆</span>WINNER</div>
        </div>
        <div className="msc-note in">{st >= 3 ? <><b>決勝は <span className="nw">{info.meName} VS {nm(foe)}</span></b>。</> : null}<span className="nw">左の数字は人気の順</span><span className="nw">(1が 1番人気)。</span></div>
      </div>
      {/* 2026-11-20 再点検 バ-07・20: 1回戦の途中で決勝の顔合わせを先に言っていた・「見せるだけの演出です」の裏話で冷めた → 決勝の顔合わせは表が決勝まで進んでから出し、裏話の文はやめる */}
      {peek != null && E[peek] ? <MscEntrantPeek suc={suc} s={s} info={info} catalog={catalog} e={E[peek]} isFoe={peek === fi && st >= 3} known={st >= 3} name={nm(E[peek])} no={no[peek]} colors={shownColors[peek]} onClose={() => setPeek(null)}/> : null}
      <div className="msc-talk st">{(() => { const full = coach && typeof assistantFullBodyImage === 'function' ? (typeof msxWearPick === 'function' ? msxWearPick(coach.id, 'happy', (e) => assistantFullBodyImage(coach, e)) : assistantFullBodyImage(coach, 'happy')) : null; return <span className="msc-stand" aria-hidden="true">{full ? <img src={full} alt=""/> : <img className="face" src={mscFace(s.aid)} alt=""/>}</span>; })()}<p className="msx-kp">{coach ? <b style={{ display: 'block', fontSize: 11, color: '#b45309' }}>解説 {coach.name}</b> : null}{st >= 3 ? finalLine : lines[st]}</p>{st < 3 ? <button type="button" className="msc-sk" data-msc-skip onClick={() => setStage(3)}>{msxSkipT('スキップ ⏭')}</button> : null}</div>
      <div className="msc-foot">
        {/* 「(優勝ずみ)」を後ろに付けると、半分の幅では単語の途中で折れて読めなかった(2026-11-17 社長)。押せないときの副題と同じ形で、優勝ずみも副題にする */}
        <button className="msc-btn y s" data-msc-quick disabled={!canSkip} onClick={() => canSkip && onResultOnly()}>結果だけ見る{canSkip ? <small className="msc-qsub">1度優勝したので使えます</small> : <small className="msc-qsub" data-msc-quick-why>1度優勝すると使えます</small>}</button>
        {/* 2026-11-20 再点検 バ-55: 進むボタンは「試合へ」にそろえる(表は「決勝へ」・試合の前は「準備完了」とばらばらだった) */}
        <button className="msc-btn" data-msc-go onClick={onFight}>試合へ ▶</button>
      </div>
    </div>
  );
}

// ---- バトルカード(C2)。2体と VS・タブ・6能力の棒が伸びる ----
function MonsucBattleCard({ suc, s, info, catalog, odds, noSulk, onReady, onResultOnly, onBack, canSkip }) {
  const [tab, setTab] = useState('st');
  const o = info.opp || {};
  const me = s.stats || {}; const op = o.stats || {};
  const mx = Math.max(1, ...MSC_STAT_KEYS.map(k => Math.max(mscNum(me[k]), mscNum(op[k])))) * 1.08;
  const venue = MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup;
  const aptOf = (sp, me) => (me && typeof suc.aptGradesOf === 'function' ? suc.aptGradesOf(s) : (catalog && catalog.species[sp] && catalog.species[sp].apt) || ['C', 'C', 'C', 'C']);
  const techsOf = (sp, ids) => { const all = (catalog && catalog.species[sp] && catalog.species[sp].techs) || []; return ids.map(id => all.find(t => t.id === id)).filter(Boolean); };
  const myTechs = typeof suc.techsOfRun === 'function' ? suc.techsOfRun(s) : techsOf(s.species, Array.isArray(s.techs) ? s.techs : []); // 受け継いだ技も(β3 の試しの育成だけ。ほかは今までと同じ)
  const foeTechs = monsucFoeTechs(catalog && catalog.species[o.species] && catalog.species[o.species].techs, o);
  const loy = typeof suc.loyalOf === 'function' ? suc.loyalOf(s) : 0;
  const sumMe = MSC_STAT_KEYS.reduce((a, k) => a + mscNum(me[k]), 0);
  // 育てた人: 名札込みで長いと能力タブの右列が画面外へはみ出す(13文字の名前で実測)。「育てた人 ［プレイヤー］きき」までは1行に収まるので、それを超えたら折り返す
  const brdLabel = o.breeder ? msxBreederLabel(o.breeder, o.rivalKind) : '';
  const brdLong = brdLabel.length > 9;
  // 勝っている能力の上位2つと、いちばん得意な間合い(コーチの一言)
  const ahead = MSC_STAT_KEYS.map(k => ({ k, d: mscNum(me[k]) - mscNum(op[k]) })).filter(x => x.d > 0).sort((a, b) => b.d - a.d).slice(0, 2);
  const apt = aptOf(s.species, true); const rankOf = (g) => ['M', 'SS+', 'SS', 'S+', 'S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(g) < 0 ? 99 : ['M', 'SS+', 'SS', 'S+', 'S', 'A', 'B', 'C', 'D', 'E', 'F', 'G'].indexOf(g);
  const bestD = apt.map((g, d) => ({ g, d })).sort((a, b) => rankOf(a.g) - rankOf(b.g))[0] || { d: 1 };
  const distWord = ['くっついた間合い', '近い間合い', '中くらいの間合い', '遠い間合い'][bestD.d];
  const allAhead = MSC_STAT_KEYS.every(k => mscNum(me[k]) > mscNum(op[k]));
  // 技が届く間合い(こちら)と、相手の得意な間合い(Fable の点検①-7: 比べに出す)
  const reach = monsucReachOf(myTechs.length ? myTechs : ((catalog && catalog.species[s.species] && catalog.species[s.species].techs) || []).filter(t => t.start));
  const foeApt = aptOf(o.species); const foeBest = foeApt.map((g, d) => ({ g, d })).sort((a, b) => rankOf(a.g) - rankOf(b.g))[0] || { d: 1 };
  const noReach = [0, 1, 2, 3].filter(d => !reach[d]);
  // 技の種類と能力の釣り合い(能力が互角に見えても、技の種類の能力が低いと痛手が小さい。窓口 2026-11-14「互角なのに楽勝」の理由)
  const kindOf = (ts) => { const p = ts.filter(x => x.kind === 'pow').length; const w = ts.filter(x => x.kind === 'wise').length; return p === w ? null : p > w ? 'pow' : 'wise'; };
  const other = (k) => (k === 'pow' ? 'wise' : 'pow');
  const foeKind = kindOf(foeTechs); const myKind = kindOf(myTechs);
  const kindWhy = foeKind && mscNum(op[foeKind]) < mscNum(op[other(foeKind)]) * 0.7
    ? <>相手の技は <em>{MSC_STAT_JP[foeKind]}技</em>が中心。相手の{MSC_STAT_JP[foeKind]}は低めで、こちらへの痛手は小さいよ!</>
    : myKind && mscNum(me[myKind]) < mscNum(me[other(myKind)]) * 0.7
      ? <>こちらの技は <em>{MSC_STAT_JP[myKind]}技</em>が中心。{MSC_STAT_JP[myKind]}が低めで、痛手を与えにくいよ…</>
      : null;
  // 意味不明な行動をしない上乗せ(見守りのアシスト・特別な1話)があるときは、忠誠の注意は出さない(r1115-202 ミハリの気づき)
  const hint = loy < 40 && !noSulk
    ? <>忠誠が {loy} だと、<em>意味不明な行動</em>で 技を出さない番が あるよ…</>
    : kindWhy ? kindWhy
    : noReach.includes(foeBest.d)
      ? <>相手の得意な{AMBW_DIST[foeBest.d]}の間合いに、<em>届く技が無い</em>よ。入られたら 動いて離れよう!</>
      : allAhead
        ? <>6つの能力は <em>どれも</em> 勝ってる! {distWord}で 押していこう!</>
        : ahead.length
          ? <>{ahead.map(x => MSC_STAT_JP[x.k]).join('と')}は 勝ってる! <em>{distWord}</em> で押していこう!</>
          : <>能力は 相手が上…。<em>{distWord}</em> で 技を当てていこう!</>;
  // 間合い適性のピルは、相手側を逆順(遠→零)にして左右で向き合う鏡像にする(回3の対戦前カード v-dist と同じ作法・周回点検 第2回 中-1)
  const aptRow = (sp, me) => { const gs = aptOf(sp, me); const order = me ? [0, 1, 2, 3] : [3, 2, 1, 0]; return <div className="msc-apt">{order.map((d) => <span key={d} className={['S+', 'SS', 'SS+', 'M'].includes(gs[d]) ? 'S' : gs[d]}>{AMBW_DIST[d]}</span>)}</div>; };
  return (
    <div className="msc-wrap" data-msc-card>
      <div className="msc-top"><button className="msc-btn g s" onClick={onBack}>← 戻る</button><b>{info.title} {MSC_STARS(info.star)}・1戦</b></div>
      <div className="msc-vs" style={{ backgroundImage: `url(${venue})` }}>
        {/* 大会名は上の見出しの1か所だけ(絵の上の札は二重だった。r1119-033 窓-07) */}
        <div className="mon a">{(() => { const im = <MscMyMon sp={s.species} colors={info.colors}/>; const k = s.awake && typeof msxKiraOf === 'function' ? msxKiraOf(s.awake) : null; return k && typeof cardKiraWrap === 'function' ? cardKiraWrap(k, im, { src: mscMonImg(s.species), calm: typeof msxAwCalm === 'function' && msxAwCalm() }) : im; })()}</div>
        <div className="mon b"><MscMyMon sp={o.species} colors={o.colors}/></div>
        <div className="vs">VS</div>
        <div className="nm a"><span>{info.meName}</span></div>
        <div className="nm b"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>{o.rival ? <MsxRivalOwnerIcon rival={msxRivalFaceOf(s.rivals, o)} size={20}/> : null}{o.name || mscMonName(o.species)}</span>{o.champ && <i className="msc-tag ch">👑王者</i>}{o.rival && <i className="msc-tag rv">ライバル</i>}</div>
      </div>
      {/* 勝敗予想・相手の得意・技が届く間合いは、能力の比較より先に出す(2026-11-16 UI改修) */}
      <div className="msc-fc" data-msc-forecast>
        <span className={`p ${odds ? odds.key : ''}`} data-msc-odds={odds ? odds.win : ''}><small>予想</small><b>{odds ? odds.label : '…'}</b>{odds ? <small>オートで {odds.n}回中 {odds.win}勝</small> : null}</span>
        <span><small>相手の得意</small><b>{AMBW_DIST[foeBest.d]}</b></span>
        <span data-msc-reach={reach.map(x => (x ? 1 : 0)).join('')}><small>技が届く</small><b className="r">{AMBW_DIST.map((dn, d) => <i key={dn} className={reach[d] ? 'y' : ''}>{dn}</i>)}</b></span>
      </div>
      {/* 2026-11-20 再点検 バ-57: 「零」が何か初めての人に分からない → 間合いの言葉を1行で添える */}
      <div className="msc-fcnote" data-msc-dist-note>間合いは 零(くっつく)・近・中・遠 の順に離れます</div>
      <div className="msc-tabs">{[['st', 'ステータス'], ['tech', '技'], ['abl', '能力']].map(([k, l]) => <button key={k} data-msc-tab={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</div>
      <div className="msc-sheet grow" key={tab}>
        {tab === 'st' && <>
          {MSC_STAT_KEYS.map((k, j) => {
            const a = mscNum(me[k]); const b = mscNum(op[k]);
            return (
              <div key={k} className="msc-st" data-msc-stat={k}>
                <b className={a >= b ? 'up' : ''}>{a}{typeof msxStatRankOf === 'function' ? <i className={msxStatRankCls(a)}>{msxStatRankOf(a)}</i> : null}</b>
                <div className="msc-bar l"><i style={{ width: `${Math.round(a / mx * 100)}%`, animationDelay: `${j * 0.07}s`, '--bc': typeof MSX_STAT_COLOR !== 'undefined' ? MSX_STAT_COLOR[k] : undefined }}/></div>
                <span className="lab">{MSC_STAT_ICON[k]} {MSC_STAT_JP[k]}</span>
                <div className="msc-bar r"><i style={{ width: `${Math.round(b / mx * 100)}%`, animationDelay: `${j * 0.07}s`, '--bc': typeof MSX_STAT_COLOR !== 'undefined' ? MSX_STAT_COLOR[k] : undefined }}/></div>
                <b className={b > a ? 'up' : ''}>{typeof msxStatRankOf === 'function' ? <i className={msxStatRankCls(b)}>{msxStatRankOf(b)}</i> : null}{b}</b>
              </div>);
          })}
          <div className="msc-st"><b>{mscNum(s.pop)}</b><div className="msc-bar l"><i style={{ width: `${mscNum(s.pop)}%`, animationDelay: '.45s' }}/></div><span className="lab">⭐ 人気</span>{Number.isFinite(o.pop) ? <><div className="msc-bar r"><i style={{ width: `${o.pop}%`, animationDelay: '.45s' }}/></div><b className={o.pop > mscNum(s.pop) ? 'up' : ''}>{o.pop}</b></> : <><div/><b/></>}</div>
          <div className="msc-st"><b>{loy}</b><div className="msc-bar l"><i style={{ width: `${loy}%`, animationDelay: '.5s' }}/></div><span className="lab">🤝 忠誠</span>{Number.isFinite(o.loy) ? <><div className="msc-bar r"><i style={{ width: `${o.loy}%`, animationDelay: '.5s' }}/></div><b className={o.loy > loy ? 'up' : ''}>{o.loy}</b></> : <><div/><b/></>}</div>
          <div className="msc-aptrow">{aptRow(s.species, true)}<span className="lab">間合いの適性</span>{aptRow(o.species)}</div>
        </>}
        {tab === 'tech' && <div className="msc-tl">
          <div>{myTechs.length ? myTechs.map(t => <span key={t.id}>{t.kind === 'pow' ? '🏋️' : '📖'}{t.name}<small>{(t.dist || []).map(d => AMBW_DIST[d]).join('')}</small></span>) : <span>—</span>}</div>
          <div>{foeTechs.length ? foeTechs.map(t => <span key={t.id}>{t.kind === 'pow' ? '🏋️' : '📖'}{t.name}<small>{(t.dist || []).map(d => AMBW_DIST[d]).join('')}</small></span>) : <span>—</span>}</div>
        </div>}
        {tab === 'abl' && <div className="msc-tl">
          <div><span>能力の合計 {sumMe}</span><span>技 {myTechs.length}つ</span><span>Lv {mscNum(s.lv, 1)}</span><span>間合い</span>{aptRow(s.species, true)}</div>
          <div><span>{o.champ ? '大会の王者' : o.rival ? `ライバル${typeof msxRv1RecOf === 'function' && msxRv1RecOf(s, o) ? `・${msxRv1RecOf(s, o)}` : ''}` : '大会の常連'}</span><span>技 {foeTechs.length}つ</span><span className={brdLong ? 'msc-brd-wrap' : ''}>{o.breeder ? (brdLong ? <>育てた人 <em className="msc-lbl">{msxBreederLabel('', o.rivalKind)}</em>{o.breeder}</> : `育てた人 ${brdLabel}`) : '育てた人 —'}</span><span>間合い</span>{aptRow(o.species)}</div>
        </div>}
      </div>
      <div className="msc-hint"><img src={mscFace(s.aid)} alt=""/><span style={typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined}>{hint}</span></div>
      <div className="msc-foot">
        <button className="msc-btn y s" data-msc-quick disabled={!canSkip} onClick={() => canSkip && onResultOnly()}>結果だけ見る{canSkip ? null : <small className="msc-qsub" data-msc-quick-why>1度優勝すると使えます</small>}</button>
        <button className="msc-btn" data-msc-ready onClick={onReady}>試合へ ▶</button>
      </div>
    </div>
  );
}

// ---- 特別な1話の効き目のカットイン(Y2) ----
function MonsucCutin({ s, info, onGo }) {
  const sp = MSC_SPECIAL[s.aid] || { word: '集中!', sub: '特別な1話の効き目が かがやいた' };
  const coach = mscAssistant(s.aid);
  const o = info.opp || {};
  return (
    <div className="msc-wrap" data-msc-cutin>
      <div className="msc-cut" style={{ backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})` }}>
        <div className="msc-rays"/>
        <div className="word">{sp.word}</div>
        <div className="sub">{sp.sub}</div>
        <div className="duo"><MscMyMon className="a" sp={s.species} colors={info.colors}/><MscMyMon sp={o.species} colors={o.colors}/></div>
        <div className="say"><img src={mscFace(s.aid, 'happy')} alt=""/><div><b>{coach ? coach.name : ''}</b><p>{MSC_LINE[s.aid] || '「いっしょに がんばろう!」'}</p></div></div>
      </div>
      <div className="msc-eff">
        <b>効いているあいだ</b><span>{info.title}の この1戦だけ</span>
        <b>効き目</b><span>{info.buffRows.join('・') || '—'}</span>
      </div>
      <div className="msc-foot"><button className="msc-btn" data-msc-go onClick={onGo}>試合へ ▶</button></div>
    </div>
  );
}

// 観戦の札(育てる子 = 手前。相手は育てた人の名前を出す)
function MscPanel({ side, team, frame, maxHp, info, s, buffed }) {
  const i = frame.act[side]; const m = team.members[i] || team.members[0];
  const hp = Math.max(0, frame.hp[side][i] || 0); const mx = maxHp[side][i] || 1; const g = frame.g[side];
  const o = info.opp || {};
  return (
    <div className={`msc-mp ${side === 'A' ? 'a' : 'b'}`} data-msc-panel={side}>
      <div className="h">{side === 'A' ? <img src={mscFace(s.aid)} alt=""/> : null}<span>{m.name}{side === 'B' && o.breeder ? <small> ・{msxBreederLabel(o.breeder, o.rivalKind)}</small> : null}{side === 'A' && buffed ? <i className="msc-buff">✨ 特別な1話</i> : null}</span></div>
      <div className="bars">
        <div>
          <div className={`ambw-bar ${hp / mx < 0.3 ? 'low' : ''}`}><i style={{ width: `${Math.round(hp / mx * 100)}%` }}/></div>
          <div className="ambw-gbar"><i style={{ width: `${Math.max(0, Math.min(100, g))}%` }}/>{[25, 50, 75].map(x => <u key={x} style={{ left: `${x}%` }}/>)}</div>
        </div>
        <div className="num">{hp}<small>/{mx}</small><br/><small>ガッツ {Math.round(g)}</small></div>
      </div>
    </div>
  );
}

// ---- 試合の画面は MonsucArena(56-monhero-success-arena.jsx)。自分で操作する・記録を再生する、どちらも同じ画面 ----

// 記録の無い試合(回3の結果だけ)のときの短い間。少し待って勝ち負けへ
function MonsucMatchSkip({ won, onEnd }) {
  useEffect(() => { const t = setTimeout(() => onEnd(won), 900); return () => clearTimeout(t); }, []);
  return <div className="msc-wrap" data-msc-match-skip><p className="msc-note" style={{ textAlign: 'center', marginTop: 40 }}>試合中…</p></div>;
}

// ---- 優勝(B2) ----
function MonsucCupWin({ suc, s, info, match, out, onNext }) {
  const o = info.opp || {};
  const rows = Array.isArray(out && out.rows) ? out.rows : [
    ...(out && out.prize ? [{ i: '💰', k: '賞金', v: `+${out.prize}G` }] : []),
    ...(out && out.tickets ? [{ i: '🎫', k: '修行チケット', v: `+${out.tickets}` }] : []),
    ...(out && out.title ? [{ i: '🏅', k: '称号', v: `「${out.title}」` }] : []),
  ];
  const coach = mscAssistant(s.aid);
  // ヒーローズファイナルの1回戦・準決勝は「勝ち抜け!」(優勝は決勝だけ・r1115-202 M9)
  const SUM = Array.isArray(suc && suc.SUMMIT) ? suc.SUMMIT : [];
  const mid = info.kind === 'summit' && Number.isInteger(info.round) && info.round < SUM.length - 1;
  const winWord = mid ? '勝ち抜け!' : '優勝!';
  const nextName = mid && SUM[info.round + 1] ? String(SUM[info.round + 1].name || '').replace(/^ヒーローズファイナル\s*/, '') : '';
  // バ-39: 能力・忠誠度・人気の上がり幅は、モンスターの横に大きな数字で順に飛び出させる。賞金ランクの昇格は帯で、ほかの細かい物は最後に小さく
  const POP_K = ['能力', '忠誠度', '人気'];
  const pops = rows.filter((r) => POP_K.includes(r.k)).flatMap((r) => (r.k === '能力' ? String(r.v).split('・') : [`${r.k} ${r.v}`])).filter(Boolean);
  const isBand = (r) => r.big && /ランク|称号/.test(r.k);
  const band = rows.filter((r) => !POP_K.includes(r.k) && isBand(r));
  const small = rows.filter((r) => !POP_K.includes(r.k) && !isBand(r));
  return (
    <div className="msc-wrap" data-msc-win>
      <div className="msc-hero win hi" data-msc-win-hero style={{ backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})` }}>
        <div className="msc-rays"/>
        <div className="big" data-msc-win-word>{winWord}</div>
        <div className="who">{(() => { const im = <MscMyMon sp={s.species} colors={info.colors}/>; const k = s.awake && typeof msxKiraOf === 'function' ? msxKiraOf(s.awake) : null; return k && typeof cardKiraWrap === 'function' ? cardKiraWrap(k, im, { src: mscMonImg(s.species), calm: typeof msxAwCalm === 'function' && msxAwCalm() }) : im; })()}</div>
        <div className="tro"><MsxCupArt b={{ kind: info.kind, sys: info.sys || (s.battle && s.battle.sys) }}/></div>
        {/* 言葉のまとまりごとに折れない塊にして、塊の間でだけ折り返す(2026-11-15 r1115-051「ラ/ウンド」と折れた・語の間の空白) */}
        <div className="sub" data-msc-win-sub><span className="nw">{info.title}{mid ? '' : MSC_STARS(info.star)}</span> {mid ? null : <span className="nw">1位</span>} <span className="nw">{o.name || mscMonName(o.species)}に勝ち{match && match.r ? `(${match.r.rounds}ラウンド)` : ''}</span></div>
        {pops.length ? <div className="msc-pops" data-msc-win-pops>{pops.map((t, k) => <b key={k} style={{ animationDelay: `${0.18 + k * 0.1}s` }}>{t}</b>)}</div> : null}
        {info.rival && <div className="rival"><span>ライバルの {o.name || mscMonName(o.species)} にも 勝った!</span><em>能力ポイント1.5倍</em></div>}
      </div>
      {band.map((r, k) => <div key={`b${k}`} className="msc-rw big band" data-msc-win-band style={{ animationDelay: `${0.25 + pops.length * 0.1 + k * 0.08}s` }}><span className="i">{r.i}</span><span className="k">{r.k}{/ランク/.test(r.k) ? <em>UP!</em> : null}</span><span className="v">{r.v}</span></div>)}
      {small.length ? <div className="msc-rws" data-msc-win-small>{small.map((r, k) => <div key={k} className="msc-rw sm" style={{ animationDelay: `${0.35 + pops.length * 0.1 + k * 0.04}s` }}><span className="i">{r.i}</span><span className="k">{r.k}</span><span className="v">{r.v}</span></div>)}</div> : null}
      <div className="msc-talk"><img src={mscFace(s.aid, 'happy')} alt=""/><p>{coach ? <b style={{ display: 'block', fontSize: 11, color: '#b45309' }}>{coach.name}</b> : null}{info.rival ? '「ライバルに勝った! 能力ポイントが 1.5倍だよ!」' : mid ? `「${info.meName}、勝ち抜けだよ! つぎは${nextName || '次の戦'}!」` : `「${info.meName}、やったね! 優勝だよ!」`}</p></div>
      <div className="msc-foot"><button className="msc-btn" data-msc-next onClick={onNext}>次へ ▶</button></div>
    </div>
  );
}

// 負けた画面に出す中身(最後に受けた技の名前・負けたわけ)。試合の記録が無ければ空
const monsucLoseNote = (log, meName) => {
  if (!Array.isArray(log)) return {};
  const t = log.filter((x) => x && x.ev === 'tech' && x.side === 'B' && x.hit);
  return { foe: t.length && t[t.length - 1].name ? String(t[t.length - 1].name) : '', why: monsucLossWhy(log, meName) || '' };
};
// ---- 負け(C4)。やり直し(砂時計)か あきらめる ----
function MonsucCupLose({ owned = {}, using, suc, s, info, match, note, onRematch, onGiveUp, onSkipAnim }) {
  const o = info.opp || {};
  const b = s.battle || {};
  const left = Math.max(0, mscNum(suc.REMATCH && suc.REMATCH.max, 3) - mscNum(s.rematchUsed));
  const has = (k) => mscNum(s.items && s.items[k]) + mscNum(owned[k]);
  const can = (k) => (typeof suc.canRematch === 'function' ? suc.canRematch(s, k, owned) : has(k) > 0 && left > 0);
  const summit = b.kind === 'summit';
  const coach = mscAssistant(s.aid);
  const nt = note || monsucLoseNote(match && match.r ? match.r.log : null, info.meName); // note: 負けたときに控えた中身(開き直しても同じ文を出す)
  const why = nt.foe ? `${nt.foe}が 効いてたね…` : nt.why != null ? 'あと少しだったね…' : '';
  const lossWhy = nt.why || null; // なぜ負けたか(1行・Fable の点検①-7)
  return (
    <div className="msc-wrap" data-msc-lose>
      <div className="msc-hero lose" style={{ backgroundImage: `url(${MSC_VENUE_IMG[info.venue] || MSC_VENUE_IMG.cup})` }}>
        <div className="big">負けた…</div>
        <div className="sub">{info.title} {MSC_STARS(info.star)}・{o.name || mscMonName(o.species)} に 負け{summit ? '' : '・2位'}</div>
        <div className="who">{(() => { const im = <MscMyMon sp={s.species} colors={info.colors}/>; const k = s.awake && typeof msxKiraOf === 'function' ? msxKiraOf(s.awake) : null; return k && typeof cardKiraWrap === 'function' ? cardKiraWrap(k, im, { src: mscMonImg(s.species), calm: typeof msxAwCalm === 'function' && msxAwCalm() }) : im; })()}</div>
      </div>
      {lossWhy ? <div className="msc-why" data-msc-loss-why><b>負けたわけ</b><span style={typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined}>{typeof jaWrap === 'function' ? jaWrap(lossWhy) : lossWhy}</span></div> : null}
      <div className="msc-again">
        <h3>時をもどして、やり直す?</h3>
        <p>やり直せるのは 1回の育成で{mscNum(suc.REMATCH && suc.REMATCH.max, 3)}回まで・<em>残り {left}/{mscNum(suc.REMATCH && suc.REMATCH.max, 3)}</em></p>
        {!has('sand') && !has('rainbow') ? <p>ビートP交換所かリーグ優勝で手に入ります</p> : null}
        <button className="msc-pick sand" data-msc-rematch="sand" disabled={using || !can('sand')} onClick={() => onRematch('sand')}><img src="images/success/items/hourglass.png" alt=""/><span>時渡りの砂時計を使う<small>{can('sand') ? '同じ相手と もう1度' : mscRematchNg(left, has('sand'))}</small></span><b className="n" aria-label={`持っている数 ${has('sand')}`}><small>×</small>{has('sand')}</b></button>
        <button className="msc-pick rain" data-msc-rematch="rainbow" disabled={using || !can('rainbow')} onClick={() => onRematch('rainbow')}><img src="images/success/items/hourglass-rainbow.png" alt=""/><span>虹の時渡りの砂時計を使う<small>{!can('rainbow') ? mscRematchNg(left, has('rainbow')) : info.rival ? '同じライバルと もう1度' : 'ちがう相手と 戦える'}</small></span><b className="n" aria-label={`持っている数 ${has('rainbow')}`}><small>×</small>{has('rainbow')}</b></button>
        <button className="msc-pick quit" data-msc-giveup disabled={using} onClick={onGiveUp}>{summit ? '使わない（ファイナルはここまで）' : info.star >= 2 ? '使わない（準優勝のごほうびをもらう）' : '使わない'}</button>
      </div>
      <div className="msc-talk"><img src={mscFace(s.aid, 'sad')} alt=""/><p>{coach ? <b style={{ display: 'block', fontSize: 11, color: '#b45309' }}>{coach.name}</b> : null}「おしかった! {why} {left && (has('sand') || has('rainbow')) ? 'もう1回 いく?' : '次もがんばろうね'}」</p></div>
    </div>
  );
}

// 砂時計が押せないわけ(バ-44): やり直しの回数を使い切った/持っていない
const mscRematchNg = (left, n) => (left <= 0 ? 'やり直しを3回使い切った' : n <= 0 ? '持っていないので 使えない' : '今は 使えない');
// ---- 入れ物: 組み合わせ表 → バトルカード → (カットイン) → 試合 → 優勝 / 負け ----
function MonsucCupShow(props) {
  const { s } = props;
  const b = (s && s.battle) || {};
  return <MonsucCupShowInner key={[s && s.id, s && s.turn, b.kind, b.id, b.round, b.retry, b.again, b.reroll].join('|')} {...props}/>;
}
function MonsucCupShowInner({ skipEntry, owned, using, suc, s, me, settle, onRematch, onNext, onClose, startAt, previewOut, fight, opp, title, autoOnly, onPhase, lost, onLost }) {
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [failed, setFailed] = useState(false);
  const [phase, setPhase] = useState(lost ? 'lose' : startAt || 'bracket'); // lost = 前に負けたときの控え(開き直しても「やり直す/あきらめる」から続ける)。bracket → card → cutin → match → win / lose
  const [out, setOut] = useState(startAt === 'win' ? (previewOut || {}) : null); // startAt・previewOut は止め絵を撮るときだけ
  const rootRef = useRef(null);
  // バトルの曲は試合のあいだ(cutin・match)だけ。組み合わせ表・札・決着はモンサクの曲(cupPre・cupWin・cupLose。2026-11-14 社長の曲)
  if (typeof useMhBattleBgmHold === 'function') useMhBattleBgmHold(phase === 'cutin' || phase === 'match');
  // 段を呼ぶ側へ知らせる(回3の MsxR3Battle が場面の音の id を切り替える)
  useEffect(() => { if (typeof onPhase === 'function') onPhase(phase); }, [phase]);
  useEffect(() => {
    let alive = true;
    if (!engine && typeof ambwLoadEngine === 'function') ambwLoadEngine().then((x) => { if (!alive) return; if (x) setEngine(x); else setFailed(true); });
    return () => { alive = false; };
  }, []);
  useEffect(() => { if (rootRef.current) rootRef.current.scrollTop = 0; }, [phase]);
  // opp: 回3の流れが決めた相手の値(loy・pop など)を上書きする。fight: 回3の試合の計算(msxR3Fight)。渡されたら、こちらの計算は使わない
  const info = useMemo(() => {
    if (!s || !s.battle) return null;
    const i1 = monsucCupInfo(suc, s, me); const i0 = me && Array.isArray(me.colors) ? { ...i1, colors: me.colors.slice(0, 6) } : i1;
    const i = title ? { ...i0, title } : i0; // title: 回3が大会の名前を渡せる
    return opp && typeof opp === 'object' ? { ...i, opp: { ...(i.opp || {}), ...opp } } : i;
  }, [suc, s]);
  const catalog = useMemo(() => {
    if (!engine || typeof engine.buildCatalog !== 'function') return null;
    try { return monsucBattleCatalog(engine, suc); } catch (_) { return null; }
  }, [engine, suc]);
  // 回3の結果は毎回聞き直す(回3の計算の読み込みが終わるまでは null。null を「負け」として覚えない)
  const fightRes = (() => { if (typeof fight !== 'function') return undefined; try { return fight(s) || null; } catch (_) { return null; } })();
  const match = useMemo(() => {
    if (!info) return null;
    if (typeof fight === 'function') {
      // 回3の結果: { won, r?, teamA?, teamB?, input? }。input があれば自分で操作・記録(r.log)と両チームがあれば観戦で再生・無ければ勝ち負けだけ
      if (!fightRes) return null;   // まだ読み込み中
      try {
        const f = fightRes; const won = Boolean(f.won != null ? f.won : f.r && f.r.winner === 'A');
        const input = !autoOnly && f.input && f.input.teamA && f.input.teamB ? f.input : null;
        return { ...f, won, input, r: f.r && Array.isArray(f.r.log) && f.teamA && f.teamB ? f.r : null };
      } catch (_) { return null; }
    }
    if (!engine || !catalog) return null;
    try {
      const m = monsucCupMatch(engine, catalog, suc, s, me, info);
      const input = autoOnly ? null : { ...MONSUC_MATCH_RULE, ...monsucMoveAtkRule(), seed: m.seed, catalog, teamA: m.teamA, teamB: m.teamB, balance: 'A', ...(m.buffs ? { buffs: { A: m.buffs } } : {}) };
      return { ...m, won: m.r.winner === 'A', input };
    } catch (_) { return null; }
  }, [engine, catalog, info, fightRes]);
  // 予想(バトルカード): 実際の試合の式で数十回まわした勝ち数(Fable の点検①-7)
  const oddsInput = (fightRes && fightRes.input) || (match && match.input) || null;
  const odds = useMemo(() => (engine && oddsInput ? monsucOdds(engine, oddsInput) : null), [engine, oddsInput]);
  // 自分で操作した試合の結果(負けの画面の「何が効いたか」に使う)
  const [played, setPlayed] = useState(null);
  const [lostNote, setLostNote] = useState(lost || null); // 負けた試合の控え { use, foe, why }
  const shown = played && played.result ? { ...match, r: played.result } : match;
  // 技の熟練は、画面で戦った試合で使った回数で数える(記録が無い「結果だけ見る」などは、これまでどおり計算ずみの試合)
  const useOf = (x) => (x && x.result && Array.isArray(x.result.log) && typeof suc.techUseOf === 'function' ? suc.techUseOf(x.result.log, 'A') : undefined);
  const finish = (won, extra) => {
    const now = extra && extra.result ? extra : null; setPlayed(now); // やり直したあとの「結果だけ見る」で、前の試合の記録を残さない
    if (won) { const o = typeof settle === 'function' ? settle(true, useOf(now)) : null; setOut(o || {}); setPhase('win'); return; }
    // 負けた: 選ぶ前に閉じても続けられるように、先に控えを渡して保存してもらう
    const r = now ? now.result : match && match.r; const note = { use: useOf(now), ...monsucLoseNote(r && r.log, info && info.meName) };
    setLostNote(note); if (typeof onLost === 'function') onLost(note);
    setPhase('lose');
  };
  const canSkip = typeof suc.canSkip === 'function' && suc.canSkip(s);
  // 受付でスキップを選んだ時も「結果だけ見る」と同じ決着・再戦・賞品の流れを通す。
  const skipped = useRef(false);
  useEffect(() => {
    if (!skipEntry || !canSkip || !match || phase !== 'bracket' || skipped.current) return;
    skipped.current = true;
    finish(match.won);
  }, [skipEntry, canSkip, match, phase]);
  let body = null;
  if (!info) body = <p className="msc-note">大会が見つかりませんでした</p>;
  else if (phase === 'bracket') body = <MonsucBracket suc={suc} s={s} info={info} catalog={catalog} canSkip={canSkip} onClose={onClose} onFight={() => setPhase('card')} onResultOnly={() => canSkip && match && finish(match.won)}/>;
  else if (phase === 'card') body = <MonsucBattleCard suc={suc} s={s} info={info} catalog={catalog} odds={odds} noSulk={Boolean((oddsInput && oddsInput.buffs && oddsInput.buffs.A && oddsInput.buffs.A.noSulk) || (info.buffs && info.buffs.noSulk))} canSkip={canSkip} onBack={() => setPhase('bracket')} onReady={() => setPhase(info.buffs || info.buffRows.length ? 'cutin' : 'match')} onResultOnly={() => canSkip && match && finish(match.won)}/>;
  else if (phase === 'cutin') body = <MonsucCutin s={s} info={info} onGo={() => setPhase('match')}/>;
  else if (phase === 'match') {
    const canPlay = match && match.input && engine && typeof engine.createMatch === 'function';
    body = canPlay ? <MonsucArena s={s} info={info} engine={engine} input={match.input} onEnd={finish}/>
      : match && match.r ? <MonsucArena s={s} info={info} watch={match} onEnd={finish}/>
      : match ? <MonsucMatchSkip won={match.won} onEnd={finish}/>
      : <p className="msc-note">{failed ? '試合を読み込めませんでした。もう1度開いてください' : '試合の準備をしています…'}</p>;
  }
  else if (phase === 'win') body = <MonsucCupWin suc={suc} s={s} info={info} match={shown} out={out} onNext={() => onNext && onNext(out)}/>;
  else if (phase === 'lose') body = <MonsucCupLose owned={owned} using={using} suc={suc} s={s} info={info} match={shown} note={lostNote} onRematch={(k) => onRematch && onRematch(k)} onGiveUp={() => { const o = typeof settle === 'function' ? settle(false, (lostNote && lostNote.use) || undefined) : null; if (onNext) onNext(o); }}/>;
  return (
    <div className="msc-root ambw-root" ref={rootRef} data-msc-root data-msc-phase={phase}>
      <style>{AMBW_CSS}{MSC_CSS}</style>
      {body}
    </div>
  );
}

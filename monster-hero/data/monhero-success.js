// モンヒロサクセス(プレイヤー側のターン制の育成)の「計算の芯」(段取りの回1・2026-11-12 クラフトくん)
// 案: docs/progress/player-raise/PLAN.md(§1・§2)/ ASSIST.md(§0b〜§4)/ TOURNAMENT.md(§1・§1b・§6・§9・§12)/ EVENTS.md(4-⑥・§14)
//
// ★画面なし・保存なし・印なし。いまは index.html から読まれず、誰にも見えない(画面と保存は回2)。
// ★React・window・localStorage・Date・Math.random を使わない。乱数は「育成の id + ターン + 用途」から作る決まった乱数だけ
//   (同じ育成を同じ手で進めれば、端末が変わっても中断して続けても同じ結果になる)。
// ★助手マスモンの計算(MASMON_CALC)と、種ごとの素質の表(AMG_APT・AMG_INIT)は写さずに使い回す。
//   それらはゲーム本体(src/parts/56-assistant-life-masmon-*.jsx)にあるので、外から渡してもらう:
//     const SUC = MONHERO_SUCCESS.create({ calc: MASMON_CALC, apt: AMG_APT, init: AMG_INIT });
//   試算と検査(tools/success/)は Node で parts から取り出して渡す(tools/success/load.js)。
// ★試合そのもの(助手マスモン対戦の芯)はここでは回さない。大会は「相手を作る」と「勝ち負けを受けて結果を付ける」だけ。
//
// 1ターンの進め方(画面からも試算からも同じ順で呼ぶ):
//   let s = SUC.newRun({ id, species, aid, team, aidBondLv });
//   const v = SUC.peek(s);                 // そのターンの札(編成の子が集まったトレーニング)・博士が来たか・できること
//   s = SUC.act(s, { kind:'train', stat:'pow' }).state;   // トレーニング(6つ)・shugyo・rest・play・clinic・retry(デビュー戦の再挑戦)
//   s = SUC.react(s, 'praise').state;      // トレーニングの結果のあとに 褒める/叱る/なし(null)
//   s = SUC.issa(s, 'hp').state;           // 博士が来ていれば(peek().issa)、選ぶ(none でもよい)
//   s = SUC.endTurn(s).state;              // ターンを閉じる。期末・ヒーローズファイナルなら s.battle に「戦う大会」が入る
//   while (s.battle) { const opp = SUC.opponents(s); /* 対戦の芯で戦う */ s = SUC.settle(s, wins).state; }
//   if (s.over) { const ev = SUC.evaluate(s); }  // 引退(総合力・ランク・アシストポイント)
(function (root) {
  'use strict';

  const VERSION = 11; // β4 から編成の上積みを調整。10 は 2026-12-21 に約95分だけ出た β4(取り下げ)。再開した β4 は 11(10 の育成・送信待ちは順位に混ぜない・社長 2026-12-22)。計算を変えたら上げる(ランキングの行に残る)。
  const LEGACY_VERSION = 9; // β1〜3 は従来の計算。9 = 覚醒・超覚醒(2026-11-13)/8 = 修行の作り直し(技のランク1〜5・仕上がりで率・技ごとの外した回数・超修行。2026-11-13)/7 = 間合い適性を育成中に上げる(修行のくじ・間合いの自慢の大会・出来事。2026-11-13)/6 = 助手1人分のストーリー(固有イベント・相手えらび・エンディングとお祝い・2026-11-13)/2 = アシスト能力を第2版の表(段1〜5・数字)で効かせる(2026-11-12)/3 = 第2版のトレーニングに効く11種を足す/4 = いるだけ型(体力・ようす・編成の7つ)を足す/5 = いるだけ型(大会・出来事の8つ)を足す(2026-11-12)
  const KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
  const STAT_NAMES = Object.freeze({ life: 'ライフ', pow: 'ちから', wise: 'かしこさ', hit: '命中', eva: '回避', tough: '丈夫さ' });
  const STAT_MAX = 999;
  // ---- 能力の上限アップ(2026-11-15 社長・r1115-103/105。案 docs/progress/r1115-103/README.md) ----
  //   上限 = 999 + 編成の子ごとに(500 を超える能力の上位3つ(上位3つの決め方は top3Of)なら、その能力 × 割合 の切り捨て)の合計。天井なし。
  //   割合 = rate + 🔓上限アップブースト(いるだけ型)。育成を始めたときに決めて(s.cap)途中で変えない。s.cap の無い古い育成は 999 のまま
  //   総合力: 999 までは今の式、999 を超えた分は1点 powerOver。STAT_ABS は壊れた値を断るための形の見張り(ゲームの天井ではない)
  const CAP_UP = Object.freeze({ over: 500, top: 3, rate: 0.2, powerOver: 3.5 });
  const STAT_ABS = 99999;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const num = (v, d = 0) => (v === null || v === undefined || v === '' ? d : Number.isFinite(Number(v)) ? Number(v) : d);
  const r2 = (v) => Math.round(v * 100) / 100;
  const clone = (o) => JSON.parse(JSON.stringify(o));

  // ---- 決まった乱数(FNV-1a で種を作り、mulberry32 で並べる) ----
  const hashStr = (s) => { let h = 0x811c9dc5; const t = String(s); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; };
  const rngOf = (...parts) => {
    let a = hashStr(parts.join('|'));
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };

  // ---- 期とターン(TOURNAMENT.md §1・46ターン固定) ----
  const PERIODS = Object.freeze([
    { key: 'debut', name: 'デビュー期', len: 5 },
    { key: 'junior', name: 'ジュニア期', len: 12 },
    { key: 'middle', name: 'ミドル期', len: 12 },
    { key: 'pro', name: 'プロ期', len: 12 },
    { key: 'final', name: '最後の期', len: 5 },
  ]);
  const TOTAL_TURNS = PERIODS.reduce((a, p) => a + p.len, 0); // 46
  const periodOf = (turn) => {
    let t = clamp(Math.round(num(turn, 1)), 1, TOTAL_TURNS); let start = 1;
    for (let i = 0; i < PERIODS.length; i++) { const p = PERIODS[i]; if (t < start + p.len) return { index: i, key: p.key, name: p.name, len: p.len, start, at: t - start + 1, left: start + p.len - t }; start += p.len; }
    const p = PERIODS[PERIODS.length - 1]; return { index: PERIODS.length - 1, key: p.key, name: p.name, len: p.len, start: TOTAL_TURNS - p.len + 1, at: p.len, left: 1 };
  };
  // 期末の強制大会(ターンを使わない)。星: 1=★ 2=★★ 3=★★★ 4=👑
  const FORCED = Object.freeze({
    // 大会で戦うのは基本1戦(社長 2026-11-12・TOURNAMENT §15)。組み合わせ表は演出(bracketOf)
    debut: { key: 'debut', name: 'デビュー戦', star: 1, cup: 'debut', all: 0, pts: 30, pop: 3, title: '初めの一歩' },
    junior: { key: 'junior', name: 'ヒーローズリーグ', star: 2, cup: 'normal', all: 2, pts: 60, pop: 2, title: 'ジュニアの星' },
    middle: { key: 'middle', name: 'ヒーローズリーグ', star: 3, cup: 'normal', all: 3, pts: 90, pop: 4, title: 'ミドルの星' },
    pro: { key: 'pro', name: 'ヒーローズリーグ', star: 4, cup: 'herowinter', all: 4, pts: 120, pop: 8, title: 'ヒーロー記念', crown: true },
  });
  // ヒーローズファイナル(最後の期の 3・4・5ターン目の終わりに1戦ずつ・負けたら終わり)
  const SUMMIT = Object.freeze([{ round: 1, name: 'ヒーローズファイナル 1回戦', mult: 1.2 }, { round: 2, name: 'ヒーローズファイナル 準決勝', mult: 1.3 }, { round: 3, name: 'ヒーローズファイナル 決勝', mult: 1.4 }]);
  // 決勝に勝ったときの全能力の上乗せ(前は +8 / 👑ありで +15)は、エンディングのお祝い(data/monhero-success-arc.js の PARTY)へ置きかえた(2026-11-13・二重にしない)
  // 能力ポイントは1回戦・準決勝・決勝のそれぞれで勝つたびに ★4 と同じ 120(SUMMIT_PTS・2026-11-15 r1115-201 社長)。決勝の上乗せ(前は 30 / 60)はやめた
  const SUMMIT_FINAL = Object.freeze({ plain: { all: 0, pts: 0, pop: 10, title: 'ヒーローズファイナル王者' }, big: { all: 0, pts: 0, pop: 20, title: '真のヒーロー' } });
  const SUMMIT_PTS = 120;
  // エンディング(STORY-ARC.md §4・社長 2026-11-13): bad = ヒーローズファイナルで負けて終わる / good = 決勝に勝つ /
  //   super = 決勝に勝つ・育成中の助手の親密度が最大・連続イベントを4話まで見た(特別演出つき)。どれも育成完了
  const PARTY0 = Object.freeze({ bad: [5], good: [10, 10, 10], super: [15, 17, 20] }); // 表が無いときの既定(arc.js と同じ)
  // 再戦(社長 2026-11-12・TOURNAMENT.md §14): 大会に負けたとき、アイテムでやり直せる。2種類あわせて1回の育成で3回まで
  //   時渡りの砂時計(sand)= 同じ相手ともう一度/虹の時渡りの砂時計(rainbow)= 相手を変えてもう一度(組み合わせのくじを引き直す)
  //   優勝分は育成の中だけ。交換分は負けたときにだけ所持数を参照。デビュー戦: やり直して勝てば、その負けは「3回負けたらゲームオーバー」に数えない
  const REMATCH = Object.freeze({ max: 3, carry: 3, crownWin: 'sand', items: Object.freeze({ sand: '時渡りの砂時計', rainbow: '虹の時渡りの砂時計' }) });
  const DEBUT_LOSS_MAX = 3;        // デビュー戦に3回負けたらゲームオーバー(§12 E)
  const DEBUT_RETRY_WEAKEN = 0.1;  // 負けるたびに相手が1割ずつ弱く(§12 D)
  const DEBUT_RETRY_FLOOR = 0.6;   // はじめの6割まで
  // 技表の第2版(2026-11-13)で、種によって初めの技の威力が2倍ちがい、能力に合わない種類の技しか届かない間合いもできた。
  //   デビュー戦が技の差だけで決まらないよう、相手は「初めの技の強さ」の差のぶん能力を下げる(下げるだけ・この割合まで)
  const DEBUT_TECH_FLOOR = 0.4;
  // 差の効かせ方は比の2乗(Math.pow は使わない決まりなので、かけ算で)。社長 2026-11-13「少しやさしくする」: ピクシー・イルミネもデビュー戦を越えられるように
  // 初めの技がその子の能力に合わない(その種類の能力が、もう一方の攻撃の能力のこの割合より低い)ときは、
  //   同じ間合いに届く別の種類の技(はじめから覚える条件を満たしているもの)を1つ足して始める
  const START_TECH_FIT = 0.6;

  // ---- 基礎数値(試算 tools/success/success-sim.js で合わせる。ASSIST.md §4 の「基礎数値」) ----
  const BASE = Object.freeze({
    light: 11,                                     // トレーニングの主の能力の基礎(出来事の「トレーニング1回ぶん」の物差しもこれ)
    sub: [0.35, 0.15],                           // ほか2つ(主に対する割合)。トレーニングは1種類ずつ(軽い/重いの区別はなし・社長 2026-11-12)
    hp: 16,                                      // 体力の減り
    stress: 4,                                   // ストレスの増え(方針の倍率をかける)
  });
  // トレーニングで能力は下がらない(社長 2026-11-12: 3能力が上がるだけ・マイナスはなし)
  // トレーニングLv(社長 2026-11-12): トレーニングごと(6能力の6つ)にトレ経験値があり、踏むたびに +1。最大 Lv5。Lv ごとに基礎値が上がる
  const TRAIN_LV = Object.freeze({ max: 5, need: [0, 4, 9, 15, 22], mult: [1, 1.08, 1.16, 1.25, 1.35] }); // 6つのトレーニングそれぞれ。need = その Lv に要る経験の合計
  const trainLvOf = (xp) => { let lv = 1; for (let i = 1; i < TRAIN_LV.max; i++) if (num(xp) >= TRAIN_LV.need[i]) lv = i + 1; return lv; };
  // 1回のトレーニングで上がる3能力の組み合わせ(主 → [ほか1, ほか2])は助手ごとに違う(台帳 2026-11-12)
  const TRAIN_COMBO = Object.freeze({
    mua: { life: ['pow', 'tough'], pow: ['life', 'hit'], wise: ['hit', 'eva'], hit: ['pow', 'eva'], eva: ['hit', 'life'], tough: ['life', 'pow'] },
    kiki: { life: ['wise', 'tough'], pow: ['wise', 'tough'], wise: ['pow', 'hit'], hit: ['wise', 'pow'], eva: ['wise', 'hit'], tough: ['pow', 'life'] },
    momosuke: { life: ['eva', 'wise'], pow: ['eva', 'life'], wise: ['eva', 'life'], hit: ['eva', 'wise'], eva: ['life', 'wise'], tough: ['eva', 'life'] },
    dra: { life: ['tough', 'pow'], pow: ['tough', 'hit'], wise: ['tough', 'life'], hit: ['pow', 'tough'], eva: ['tough', 'pow'], tough: ['pow', 'life'] },
    atsu: { life: ['wise', 'hit'], pow: ['life', 'eva'], wise: ['hit', 'life'], hit: ['eva', 'wise'], eva: ['hit', 'tough'], tough: ['life', 'wise'] },
    kyuko: { life: ['wise', 'eva'], pow: ['wise', 'life'], wise: ['life', 'hit'], hit: ['wise', 'eva'], eva: ['wise', 'hit'], tough: ['wise', 'life'] },
    sorashido: { life: ['hit', 'tough'], pow: ['hit', 'wise'], wise: ['hit', 'tough'], hit: ['wise', 'life'], eva: ['hit', 'wise'], tough: ['hit', 'eva'] },
    erubin: { life: ['tough', 'eva'], pow: ['tough', 'life'], wise: ['life', 'tough'], hit: ['tough', 'eva'], eva: ['tough', 'life'], tough: ['life', 'eva'] },
  });
  const AIDS = Object.freeze(Object.keys(TRAIN_COMBO));
  // β3 の印(ax3・あつは ar3)の育成だけの組み合わせ(r1205-004 → r1205-013 で3人とも直した)。
  //   社長「パターン違うだけで上がるステータスは満遍なくにして」: 6つの能力が、ほか1(35%)とほか2(15%)にちょうど1回ずつ出る
  //   (6札で一緒に上がる量は どの能力も 0.50・合計 3.0 は上と同じ)。助手ごとに違うのは、どのトレーニングで何が一緒に上がるかの並びだけ
  //   β3 が切・印の無い育成は上の TRAIN_COMBO のまま
  const TRAIN_COMBO_B3 = Object.freeze({
    kiki: Object.freeze({ life: ['pow', 'wise'], pow: ['life', 'eva'], wise: ['hit', 'tough'], hit: ['wise', 'life'], eva: ['tough', 'pow'], tough: ['eva', 'hit'] }),
    mua: Object.freeze({ life: ['eva', 'tough'], pow: ['hit', 'wise'], wise: ['life', 'eva'], hit: ['pow', 'life'], eva: ['tough', 'pow'], tough: ['wise', 'hit'] }),
    atsu: Object.freeze({ life: ['tough', 'hit'], pow: ['wise', 'eva'], wise: ['eva', 'pow'], hit: ['life', 'tough'], eva: ['hit', 'life'], tough: ['pow', 'wise'] }),
    // ソラシド・きゅうこ・えるびん(社長 2026-12-31 r1226-573): 前の3人と同じく満遍なく。効くのは a2.v が 2 の育成(これから始める育成)だけ。途中の育成は始めたときの並びのまま
    sorashido: Object.freeze({ life: ['pow', 'tough'], pow: ['eva', 'hit'], wise: ['tough', 'life'], hit: ['wise', 'pow'], eva: ['hit', 'wise'], tough: ['life', 'eva'] }),
    kyuko: Object.freeze({ life: ['pow', 'eva'], pow: ['tough', 'life'], wise: ['life', 'hit'], hit: ['eva', 'wise'], eva: ['wise', 'tough'], tough: ['hit', 'pow'] }),
    erubin: Object.freeze({ life: ['tough', 'wise'], pow: ['wise', 'life'], wise: ['eva', 'tough'], hit: ['pow', 'eva'], eva: ['hit', 'pow'], tough: ['life', 'hit'] }),
  });
  // 画面用: 助手と β3 の入切から組み合わせを返す(育成の中は comboOf(s))
  const trainComboOf = (aid, b3) => (b3 === true && TRAIN_COMBO_B3[aid]) || TRAIN_COMBO[aid] || null;
  // あつ流アレンジ(r1204-008・β3 の印の中・既定は切。決めた形: docs/progress/monsuc-aid-identity-2026-12-04/ の「決まったこと」)
  //   あつの育成だけ。はじめから max 回、トレーニングの1回だけ「上がる3つの能力」を好きな3つに変える(並べた順に shares の割合)。
  //   3話で約束(astory.path 'good')を選んだら、残りの最後の1回(約束の1枚)だけ、その札に来ていない編成の子を1人呼べる。
  //   伸びの大きさ(人数・上乗せ・トレーニングLv・大成功)はその札のまま。トレーニングLvの経験はもとの札のトレーニングに入る。
  //   保存は育成の記録の ar3(印)と arrN(使った回数)だけ。印の無い育成(切・古い育成)には項目そのものが無い
  //   割合は試算(tools/success/monsuc-atsu-arrange-sim.js・3編成×60回)で決めた: 1・0.45・0.25 = 上手 +3.3%・回すだけ +1.4%(1・0.35・0.15 だと上手 +2.4%)
  //   2026-12-05 弟子入り(r1205-018 追記1)を足したので、強さを3人にそろえるため 1・0.35・0.15 に戻した(試算 tools/success/monsuc-atsu-asimon-sim.js)
  const ARRANGE = Object.freeze({ max: 3, shares: Object.freeze([1, 0.35, 0.15]) });
  // あつの弟子入り(r1205-018 追記1・社長「少しアシモン育成要素を作って欲しい。ただめんどすぎないやつ」・資料 docs/progress/monsuc-atsu-asimon-2026-12-05 案C):
  //   育成の始めに編成から1人を弟子に選ぶ(選ばなければ、育てる子の得意にいちばん合う子)。弟子が来ている札でトレーニングすると弟子Lv +1(最大 max)。
  //   弟子Lv 1つにつき、弟子の札の上がる量 +per%。最大で「相棒」= 親密度に関係なく友情タッグ。
  //   あわせて、アシモンが1人もいない札のトレーニングは伸び −solo(「ひとりの練習は張りがない」)。強さは試算で今の3人にそろえた。
  //   保存は育成の記録の ds = { i: 弟子の番号, lv } だけ。ar3 の無い育成(切・古い育成)には項目そのものが無い
  //   2026-12-05 r1205-043: per 3 → 2(弟子の札を追い続けると強すぎた)。同じ日に社長が「A+D+E+F+演1」を選んだので、下の形にした(資料 docs/progress/monsuc-atsu-disciple-ideas-2026-12-05):
  //   一番弟子は Lv max(6)で一人前(いつでも友情タッグ)→ 二番弟子を迎える(Lv max2 まで・必ずタッグは無し)。1Lv の上乗せは per。
  //   弟子Lvが上がったあと ev の割合で弟子イベント(節目 miles は必ず)。厳しく鍛える(Lv +1・体力 −hardHp)/褒めて伸ばす(親密度 +praiseBond・ストレス −praiseStress)/
  //   任せてみる(節目だけ・技の段 +1。技は弟子の得意1位で決まる DSC_TECH・育成中ずっと効く)。選ばずにターンを終えたら おまかせ(節目で段が上がるなら任せてみる・ほかは褒めて伸ばす)
  //   保存は育成の記録の ds = { i, lv, tk, m, ev } と ds2 = { i, lv, tk }、選ぶ前のイベント dsEv だけ
  const DISCIPLE = Object.freeze({ per: 1, max: 6, max2: 10, solo: 0.15, ev: 0.25, hardHp: 5, praiseBond: 5, praiseStress: 5, miles: Object.freeze([3, 6, 10]), tkMax: 3 });
  // 弟子の技(弟子の得意1位の能力で決まる)。1段あたりの値。試算 tools/success/monsuc-atsu-disciple-ideas-sim.js(案A の2倍)
  const DSC_TECH = Object.freeze({
    life: Object.freeze({ hp: 0.16 }),                 // 打たれ強さ: トレーニングの体力の減り −16%/段
    pow: Object.freeze({ noFail: true, gain: 0.01 }),  // ど根性: 体力が少なくても失敗しない + 上がる量 +1%/段
    wise: Object.freeze({ spill: 0.04 }),              // 見て覚える: いちばん低い能力にも 主の 4%/段
    hit: Object.freeze({ great: 0.08 }),               // 狙いすまし: 大成功の率 +8%/段
    eva: Object.freeze({ xp: 0.6 }),                   // 身軽: トレーニングLvの経験 +0.6/段
    tough: Object.freeze({ mate: 1.2 }),               // 仲間思い: 一番弟子のほかの仲間の上がる量 +1.2%/段
  });

  // ---- 結果(社長 2026-11-12: 大成功 ×1.5 / 成功 ×1 / 失敗 ×0 / サボり ×0.3) ----
  const RESULTS = Object.freeze({
    great: { name: '大成功', mult: 1.5, hp: 1, stress: -2 },
    ok: { name: '成功', mult: 1, hp: 1, stress: 0 },
    fail: { name: '失敗', mult: 0, hp: 1, stress: 2 },
    sab: { name: 'サボり', mult: 0.3, hp: 0.3, stress: -3 },
  });
  const RATE = Object.freeze({
    great: 0.08, greatLoyal80: 0.03,             // 大成功の土台・忠誠80〜で +3%(ASSIST §4c)
    fail: 0,                                     // 失敗の土台はなし: 体力が上限の半分以上なら失敗率 0%(社長 2026-11-15 r1115-045)
    failHpFrom: 0.5,                             // 体力が上限のこの割合を下回ると失敗が増えはじめる
    failHpTop: 0.99,                             // 体力0のときに足される失敗の率(二乗で増える = どんどん上がる)。体力0で 99%(社長 2026-11-14「上がり幅を上げて、体力0で99%」)
    saboriGuse: 0.05,                            // ようす「サボりグセ」= 失敗率の下限 +5%(台帳 2026-11-12)
    sab: [0.02, 0.04, 0.06],                     // サボり: 甘い・溺愛・超溺愛(普通〜厳しい側では起きない)。r1206-025 で半分に(前は 4/8/12%)
    greatPol: [0.02, 0.04, 0.06],                // 大成功の上乗せ: 甘い・溺愛・超溺愛(甘い側の長所・r1206-025)
    sabAmaHi: 1.2,                               // 甘え度 40〜 で少し起きやすい
    failFearHi: 0.9,                             // 恐れ度 40〜 で失敗が少し減る
    failCap: 0.99,
  });

  // ---- 休む・遊ぶ・通院(社長 2026-11-12) ----
  const REST = Object.freeze([{ key: 'poor', name: 'あんまり休めなかった', p: 0.1, rec: 0.5 }, { key: 'normal', name: '普通の休養', p: 0.7, rec: 0.7 }, { key: 'great', name: 'がっつり休めた', p: 0.2, rec: 0.9 }]);
  const PLAY = Object.freeze({ rec: 0.5, ama: 5, stress: -20 });
  const REST_STRESS = -10;
  const CLINIC = Object.freeze({ first: 0.7, erubinAdd: 0.1, rec: 0.3 }); // 1回目70%・2回目は必ず(社長)・1ターンだけ
  const HP_MAX0 = 100, HP_MAX_CAP = 160;

  // ---- 体調(けが・病気・家出。長さはターン) ----
  const COND = Object.freeze({
    injLowHp: 0.3, injTrain: 0.08, injLen: [1, 2],
    illStress: 70, illRate: 0.10, illLen: 1,
    awayLoyal: 20, awayStress: 80, awayRate: 0.2, awayLen: 1, awayAma: 0, awayFear: 0, // 家出でも甘え度・恐れ度は下げない(社長 2026-11-14)
   
    rec: 0.3, sorashido: 0.7,
  });

  // ---- 忠誠度 = 甘え度 + 恐れ度(各50まで・ASSIST §4c) ----
  const LOYAL = Object.freeze({
    half: 50, start: [10, 10], capBoost: 60, // 補正 = 1 + min(忠誠,60)/100
    praiseGood: [4, 0], praiseBad: [2, 0], scoldBad: [0, 4], scoldGood: [0, 2], // 甘え度・恐れ度は下げない(社長 2026-11-14「マイナスになると忠誠度が下がる」)
    // 甘えと恐れの釣り合い(2026-12-09 社長「選択肢系で甘えと恐れのバランスを同じに」): 大成功のあと ほめる+4/叱る+2・失敗のあと ほめる+2/叱る+4 で合計がそろう。修行のあとは五分(+4/+4)
    praiseShugyo: [4, 0], scoldShugyo: [0, 4],
    win: [2, 0], loseScold: [0, 3], idleTurns: 4, idle: [0, 0],
    // ターンの終わりに、残りの体力で忠誠度が育つ(2026-11-14 社長・台帳 #6108): 上限の境(turnHpLine)以上なら甘え度+1・下なら恐れ度+1。方針の段の補正は addLoyal のまま
    turnHpLine: 0.7, turnAma: 1, turnFear: 1, // 境は上限の7割(2026-11-20 社長 r1119-042・前は5割。体力に余裕があるときだけ甘える)
  });
  // 方針の段(-3〜+3)で、甘え度・恐れ度の上がり方が変わる(甘い側ほど甘えが上がりやすい)
  //   2026-12-09 社長「甘えと恐れのバランスを同じに」: 段による加速はなくした(選択肢の「半分ずつ」が本当に半分ずつになる)。表の形は残す
  const POL_AMA = Object.freeze([1, 1, 1, 1, 1, 1, 1]);
  const POL_FEAR = Object.freeze([1, 1, 1, 1, 1, 1, 1]);

  // ---- 編成(ASSIST §0b・§4a・§4b) ----
  const TEAM_SIZE = 6;
  const RANK_KEYS = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'M'];
  const RANK_ADD = Object.freeze({ G: 0, F: 0, E: 1, D: 1, C: 2, B: 3, A: 4, S: 5, SS: 6, SSS: 6, M: 8 });       // 能力の補正の上乗せ(%)
  const TAG_POWER = Object.freeze({ base: 15, G: 20, F: 20, E: 22, D: 22, C: 24, B: 25, A: 27, S: 30, SS: 32, SSS: 32, M: 35, aid: 25 }); // タッグの強さ(%)
  const BOND_START = Object.freeze({ base: 0, G: 10, F: 10, E: 15, D: 15, C: 20, B: 25, A: 30, S: 35, SS: 40, SSS: 40, M: 50 });
  const POS_COEF = [1.0, 0.9, 0.8];
  // 得意率 = 来たときに1位の得意の能力のトレーニングへ行く確率(2026-11-20 社長 r1119-054・前は一律65%で上位3つへ分けていた)。
  //   強さの段(友情タッグの強さ・はじめの親密度と同じ段)で決める。残りはほかの5つへ均等。来ない率(GATHER.none)は別に数える
  const FAV_BY_RANK = Object.freeze({ base: 0.15, G: 0.15, F: 0.16, E: 0.17, D: 0.19, C: 0.21, B: 0.24, A: 0.27, S: 0.30, SS: 0.32, SSS: 0.34, M: 0.35 });
  const GATHER = Object.freeze({ fav: 0.15, favCap: 0.45, top: [30, 20, 15], else: 20, none: 15, aidRate: 0.6, groupAdd: 0.10, groupMin: 3 });
  const BOND = Object.freeze({ max: 100, tag: 80, train: 8, aidPerLv: 4, aidStartMax: 40, eventRate: 0.5 }); // 助手のはじめの親密度 = 仲良し度Lv × 4(+人なつっこさ)・最大 40(社長 2026-11-14「最初から80もある。最大40に」)
  const STORY = Object.freeze([{ need: 0, p: 1, bond: 10 }, { need: 40, p: 0.7, bond: 10 }, { need: 60, p: 0.5, bond: 15 }]);
  // 編成の子のお話(その1〜その3)の効果を、その子の主血統ごとに変える(r1209-001 ①・社長「効果をもっと大胆に」→「これで作る」・公開の印 monsucLineageEvents)。
  //   [その1, その2, その3]。その3は技を教わる(今のまま)のあとに足す。親密度・起きる率・条件は今のまま。表に無い血統の子は今の共通の効果
  //   st 能力(中アップの回数。中アップ = 軽いトレーニング1回ぶん)/ all 全能力 / rand どれか1つ / hp 体力(数)/ str ストレス / loy 忠誠(甘え・恐れ半分ずつ)
  //   pop 人気 / mas 技の熟練 / apt 距離適性(間合い 0 零〜3 遠・'low' いちばん苦手・'best' いちばん得意, 段)/ buff しばらく効く状態
  //   試算(編成6体が全部その血統のとき・育成の終わりの総合力): 今と比べて +1.5%〜+5.5%(docs/progress/monsuc-asimon-lineage-2026-12-09/README.md)
  const LIN_EV = Object.freeze({
    mocchi: [[['hp', 20]], [['apt', 'low', 2], ['hp', -10]], [['all', 0.5]]],
    suezo: [[['st', 'wise', 1]], [['apt', 3, 2], ['hp', -10]], [['st', 'wise', 2]]],
    golem: [[['st', 'pow', 1]], [['st', 'pow', 2], ['hp', -30]], [['st', 'tough', 2]]],
    tiger: [[['st', 'hit', 0.5]], [['loy', 6], ['st', 'hit', 1], ['hp', -10]], [['st', 'hit', 1], ['st', 'eva', 0.5]]],
    ham: [[['st', 'pow', 1]], [['apt', 1, 2], ['hp', -10]], [['st', 'pow', 1], ['st', 'eva', 1]]],
    pixie: [[['str', -20], ['st', 'wise', 0.5]], [['st', 'wise', 2], ['hp', -10]], [['apt', 3, 2], ['st', 'wise', 0.5]]],
    monol: [[['str', -20], ['hp', 10]], [['st', 'tough', 2], ['hp', -10]], [['st', 'tough', 1], ['buff', 'yaruki']]],
    plant: [[['hp', 30]], [['mas', 20], ['st', 'life', 1.5], ['hp', -10]], [['st', 'life', 2]]],
    zan: [[['st', 'eva', 1]], [['st', 'hit', 1], ['st', 'eva', 1], ['hp', -20]], [['apt', 1, 2], ['st', 'eva', 0.5]]],
    ark: [[['rand', 1]], [['apt', 'best', 2], ['hp', -10]], [['all', 0.5]]],
    undine: [[['str', -20], ['hp', 10]], [['st', 'wise', 1], ['st', 'hit', 1], ['hp', -10]], [['st', 'hit', 2]]],
    yggdrasil: [[['hp', 30]], [['buff', 'iki'], ['st', 'life', 1], ['st', 'tough', 1], ['hp', -10]], [['st', 'life', 1], ['st', 'tough', 1]]],
    ghost: [[['str', -20], ['st', 'eva', 0.5]], [['st', 'eva', 2], ['hp', -10]], [['apt', 2, 2], ['st', 'eva', 0.5]]],
    illumine: [[['st', 'hit', 1]], [['apt', 2, 2], ['hp', -10]], [['st', 'hit', 1], ['st', 'eva', 1]]],
    kyubi: [[['pop', 3], ['str', -10]], [['st', 'wise', 1], ['st', 'hit', 1], ['hp', -10]], [['st', 'wise', 2]]],
  });
  //   2026-12-09 社長: その3が距離適性だけだったピクシー・ザン・ゴーストにも得意な能力の小アップを足し、持ち物「受け継ぐもの」の倍率が掛かるようにした
  const LIN_APT_STAT = Object.freeze(['pow', 'hit', 'eva', 'wise']); // 距離適性を上げられないときに代わりに中アップする能力(零・近・中・遠)
  const LOTTERY = Object.freeze([{ key: 'self', p: 0.4 }, { key: 'rest', p: 0.25 }, { key: 'talk', p: 0.15 }, { key: 'tip', p: 0.1 }, { key: 'pal', p: 0.1 }]);
  const START_STAT_DIV = 25; // はじめの能力 = 1位の値 ÷ 25
  // アシモンの相性。β3 は 999 を超える分を育てる種の得意3能力だけ 75% で数える(r1204-030)。
  // β4 はその後、250 を超える分だけ半分にする(r1220-008)。元の子の能力・段・アシストは共通。
  const FIT4_AT = 250;
  const FIT_AT = 999;
  // 体力のアシスト β3 の試し(2026-12-04 社長「効果を弱めた全てある状態で8とか12にするのは？」→ ②実際の育成の平均で −8 の版):
  //   回復を6体そろえると休まずに回り続けた(1回 −0.4・休み 0.1回)ので、💧トレ後回復・🩹体力消費ダウンの効き目そのものを ×0.28 にする
  //   (回復 1体の最大 +2.8・消費ダウン 1体の最大 7%)。重ね方は1体ずつ素直に足す(2体目から弱めない)。上限は6体分なので途中で止まらない。
  //   体力の丸めは「減る分と回復を足してから1回」(0.何の効き目が丸めで消えないように)。見通しの体力にもトレ後回復を入れる。
  //   ★既定は切: newRun に hpAssist3: true を渡したときだけ入り、育成に hp3 を持たせる。切の育成は今と1点も違わない。ランキングへは送らない
  const HP3_MUL = 0.28;
  // 助手の独自の仕組み β3 の試し(r1204-008 追記1〜3・資料 docs/progress/monsuc-aid-identity-2026-12-04 §1・§8・§10・§18):
  //   みゅあ「✨ キラキラ声援」… 遊ぶ・休む・褒めるで「エール」がたまり(ストレス60以上のときはたまらない)、5使うとそのトレーニングの伸び ×1.5・ストレスが増えない・失敗率半分
  //   きき「🔥 一撃入魂」… 体力が 90 以上(残りの数そのもの・割合ではない)のとき選べる一発トレーニング。上がる能力すべて(主もほか2つも)の伸び ×G・減る体力はふつう(16)+50 = 66
  //     (r1205-014 社長「トレで上がるステータスを倍率分上げるとかじゃないの？」: 主だけ ×2.4 → 全部に ×1.95。G は試算 monsuc-aid3-top-sim.js で前の一撃入魂の強さにそろえた)
  //     (2026-12-04 社長: ×2.8 は強すぎ → 体力90以上・+50 に。体力消費ダウン・トレ後回復のアシスト効果はそのまま効く。伸び G は試算 tools/success/monsuc-ax3-sim.js で他の助手とそろえた)
  //   得意・苦手(資料 §1・§10 の共通の欄)もこの印の育成だけに効く。1〜3話の選び方で効き方が少し変わる(資料の「物語との結びつき」)
  //   ★既定は切: newRun に aidSkill3: true を渡したときだけ、みゅあ・ききの育成に ax3 を持たせる。切の育成は今と1点も違わない。ランキングへは送らない
  //   ax3 = { e: エール, n: 使った回数, c: 1〜3話の選び方('a'/'b'/'_' の3文字まで), h: このターンまでエールがたまらない(2話b), k: 一撃のあとのターン(2話b) }
  const AX3 = Object.freeze({
    mua: Object.freeze({ need: 5, need3a: 4, gain: 1.5, gain1a: 1.6, gain1aStats: ['life', 'eva'], failMul: 0.5, stressStop: 60, earn: Object.freeze({ play: 2, rest: 1, praise: 1 }),
      play1b: 1, rest2a: 1, now2b: 5, stop2b: 2, guts3b: 5, end4Need: 10, end4All: 0.25,
      train: Object.freeze({ life: 0.08, eva: 0.08, wise: -0.08, tough: -0.08 }), pop: 1.2, tech: -5 }),
    kiki: Object.freeze({ hpNeed: 90, hpNeed3a: 80, gain: 1.95, gain1a: 2.1, hpAdd: 50, hpAdd1b: 45, tough2a: 0.5, next2b: 0.15,
      train: Object.freeze({ pow: 0.10, wise: -0.10, eva: -0.08 }),
      // 特色(2026-12-04 社長: 疲れ −15% はやめて「トレーニングの失敗率 −5ポイント」。0% より下にはしない)。
      //   試した候補(けがの率・大成功の上乗せ)は差がほぼ出なかったので入れていない(docs/progress/monsuc-aid-ax3-2026-12-04)
      failCut: 0.05 }),
    // あつの特色「朝の積み重ね」(r1204-045・社長が案A を選んだ・資料 docs/progress/monsuc-atsu-trait-2026-12-04):
    //   同じ種類のトレーニングの2回目から、トレーニングレベルの経験 +1(合わせて2)。偏りは丈夫さ・かしこさ +8%、ちから・回避 −8%(札の能力で決まる)。
    //   あつは ax3(声援・一撃)を持たない(切り札はあつ流アレンジ)。効くのはあつ流アレンジの印 ar3 の育成だけ(atsuT)
    //   2026-12-05 弟子入りを足したので、経験 +1 は「その種類の3回目から」にした(from = それまでに済んだ回数がこれを超えたら)
    atsu: Object.freeze({ train: Object.freeze({ tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }), xp: 1, from: 1 }),
  });
  // ---- 助手の独自の仕組み(ソラシド・きゅうこ・えるびん。2026-12-22 サクセス部・社長が決めた形と数・資料 docs/progress/monsuc-new-aids-2026-12-22) ----
  //   ソラシド「みんなの予定表」: every ターンごとに max 体まで、来てほしい日(次のターンから every − 1 ターン先まで)とトレーニングを書くと、その日そこへ必ず来る。その日の伸び +gain(20%・社長 2026-12-22)
  //   きゅうこ「先読み」: 各期に1回、いまを入れて ahead ターンの集まりが見える。そのうち1日を「勝負」に決めると、その日のそのトレーニングの伸び ×gain・主の能力 +add
  //   えるびん「恩返し」: every ターンごとに仲間1体が困りごと。助けると体力 −hp・その子の親密度 +bond・その子の得意な能力 +gift・次のトレーニングに必ず来る。
  //     失敗しそこねたとき、助けた子が来て成功に変える(1体につき1回)。6体みんなを助けると1回だけ、次のトレーニングに仲のいい big 体がそろう
  //   1〜3話の選び方で少し変わる効き方(今の3人の AX3 と同じ考え。数は試算で合わせた・docs/progress/monsuc-new-aids-2026-12-22 §5):
  //     ソラシド 1a 呼んだ日の伸び +20% → +28% / 1b 会えなかった予定は1ターンだけ後ろへずれる / 2a 呼んだ日の体力の減り −5 / 2b 呼んだ日の大成功 +10% / 3a 呼んだ日にたまたま来た子の親密度 +5 / 3b 呼んだ日は失敗・サボりなし
  //     きゅうこ 1a 勝負 ×1.5 / 1b 勝負の日はストレスが増えない / 2a 先読みを使うとストレス −10 / 2b 勝負の足し算 +25 / 3a 勝負のあと、いっしょにいた子の親密度 +10 / 3b 勝負の日は失敗・サボりなし
  //     えるびん 1a お礼の能力 +12 / 1b 助ける体力 −7 / 2a 助けると甘えと恐れが +1 ずつ / 2b 助けるとストレス −5 / 3a そろった日に来た子の親密度 +5 / 3b 助けた子の親密度 +15
  //   ★既定は切: newRun に aidSkill2: true を渡したときだけ、この3人の育成に a2 を持たせる。切の育成・ほかの助手には項目そのものが無い
  //   a2 = { n: 使った回数, c: 1〜3話の選び方, ソラシド: w: [{ t, k, m }]・st: 予定を書いたターン / きゅうこ: p: 使った期・l: { t, b, k } / えるびん: h: 今の回で助けた子・f: 恩のある子・g: 次についてくる子・b: そろう回・d: そろった回数・u: 助けたターン }
  const AID2 = Object.freeze({
    sorashido: Object.freeze({ every: 5, max: 2, gain: 0.2, gain1a: 0.28, great2b: 0.10, hp2a: 5, bond3a: 5 }),
    kyuko: Object.freeze({ ahead: 3, gain: 1.4, add: 15, gain1a: 1.5, stress2a: -10, add2b: 25, bond3a: 10 }),
    erubin: Object.freeze({ every: 4, hp: 10, hpMin: 15, bond: 10, gift: 8, big: 3, gift1a: 12, hp1b: 7, loyal2a: 1, stress2b: -5, allBond3a: 5, bond3b: 15, kinds: Object.freeze(['hungry', 'sleepy', 'lost', 'lonely', 'scared', 'stuck']) }),
  });
  // 得意・苦手(社長 2026-12-31 r1226-574): そのトレーニングの伸び ±8%。前の3人の AX3[].train と同じ形・a2.v が 2 の育成だけ
  const AID2_TRAIN = Object.freeze({
    sorashido: Object.freeze({ hit: 0.08, wise: 0.08, life: -0.08, pow: -0.08 }),
    kyuko: Object.freeze({ wise: 0.08, eva: 0.08, pow: -0.08, tough: -0.08 }),
    erubin: Object.freeze({ tough: 0.08, life: 0.08, hit: -0.08, eva: -0.08 }),
  });
  const a2New = (s) => { const a = a2Of(s); return !!(a && a.v === 2); };
  const a2Of = (s) => (s && s.a2 && typeof s.a2 === 'object' && AID2[s.aid] ? s.a2 : null);
  const a2Pick = (s, ep) => { const a = a2Of(s); return a && typeof a.c === 'string' ? a.c.charAt(ep - 1) : ''; };
  // β4 で始めた育成だけの強さ(社長 2026-12-22「見た目も強さも」・測った数 docs/progress/monsuc-new-aids-2026-12-22/OLD-AIDS.md)。β1〜3 の育成は上の AX3・ARRANGE のまま1点も変えない
  const AX3_B4 = Object.freeze({
    mua: Object.freeze({ ...AX3.mua, need: 4, need3a: 3, gain: 1.6, gain1a: 1.7 }),
    kiki: Object.freeze({ ...AX3.kiki, hpAdd: 40, hpAdd1b: 35 }),
    atsu: AX3.atsu,
  });
  const ARRANGE_B4 = Object.freeze({ max: 4, shares: Object.freeze([1, 0.5, 0.3]) });
  const ax3For = (aid, b4) => (b4 === true ? AX3_B4 : AX3)[aid] || null; // 画面用も同じ口。育成があるときは b4 = 育成の rankBeta が 4
  const arrFor = (b4) => (b4 === true ? ARRANGE_B4 : ARRANGE);
  const isB4 = (s) => !!s && s.rankBeta === 4;
  const ax3Of = (s) => (s && s.ax3 && typeof s.ax3 === 'object' && AX3[s.aid] && s.aid !== 'atsu' ? s.ax3 : null);
  const atsuT = (s) => (s && s.aid === 'atsu' && s.ar3 === 1 ? AX3.atsu : null); // あつの特色(ar3 の育成だけ。切・ar3 の無い育成は null)
  // 1回のトレーニングの組み合わせ(主 → [ほか1, ほか2])。β3 の印はあつだけ ar3、ほかは ax3
  const comboOf = (s) => (((ax3Of(s) || atsuT(s) || a2New(s)) && TRAIN_COMBO_B3[s.aid]) || TRAIN_COMBO[s.aid] || TRAIN_COMBO.mua);
  const atsuG = (s, stat) => { const T = atsuT(s); return T ? 1 + num(T.train[stat]) : 1; }; // その札の伸びの倍率
  // 弟子(ar3 の あつの育成だけ。無ければ null)。i … 編成の番号・lv … 0〜max・add … 上がる量の上乗せ(%)・tag … 相棒(友情タッグ扱い)
  const dscI = (v, lo, hi) => clamp(Math.round(num(v)), lo, hi);
  const dscOf = (s) => {
    if (!(s && s.aid === 'atsu' && s.ar3 === 1 && s.ds && Number.isInteger(s.ds.i))) return null;
    const lv = dscI(s.ds.lv, 0, DISCIPLE.max);
    const r = s.ds2 && Number.isInteger(s.ds2.i) ? s.ds2 : null; const lv2 = r ? dscI(r.lv, 0, DISCIPLE.max2) : 0;
    return { i: s.ds.i, lv, max: DISCIPLE.max, per: DISCIPLE.per, add: lv * DISCIPLE.per, tag: lv >= DISCIPLE.max, tk: dscI(s.ds.tk, 0, DISCIPLE.tkMax),
      d2: r ? { i: r.i, lv: lv2, max: DISCIPLE.max2, add: lv2 * DISCIPLE.per, tk: dscI(r.tk, 0, DISCIPLE.tkMax) } : null };
  };
  const dscAdd = (s, i) => { const d = dscOf(s); if (!d) return 0; return (d.i === i ? d.add : 0) + (d.d2 && d.d2.i === i ? d.d2.add : 0); };
  const dscTag = (s, i) => { const d = dscOf(s); return Boolean(d && d.i === i && d.tag); }; // 一番弟子の一人前だけ(二番弟子に必ずタッグは無い)
  const dscTechKey = (s, i) => (s && s.team && s.team[i] && Array.isArray(s.team[i].top) ? s.team[i].top[0] : null);
  // 技の段(一番弟子と二番弟子の得意が同じなら重なる)
  const dscTech = (s, key) => { const d = dscOf(s); if (!d) return 0; return (dscTechKey(s, d.i) === key ? d.tk : 0) + (d.d2 && dscTechKey(s, d.d2.i) === key ? d.d2.tk : 0); };
  const dscMate = (s, i) => { const d = dscOf(s); if (!d || i === d.i) return 0; const t = dscTech(s, 'tough'); return t ? t * DSC_TECH.tough.mate : 0; };
  const ax3Pick = (s, ep) => { const a = ax3Of(s); return a && typeof a.c === 'string' ? a.c.charAt(ep - 1) : ''; }; // その話で選んだ 'a' / 'b'(見ていない・切 → '')
  const FIT_MUL = 0.75;
  // fit は相性なしなら null。編成の予測と実際の開始・練習・上限・修行で同じ値を渡す。
  const fitOf = (f) => (f && typeof f === 'object' && Array.isArray(f.apt) ? f : null);
  const fitEff = (v, k, fit) => {
    if (!fit) return v;
    const x = v > FIT_AT ? FIT_AT + (fit.apt.includes(k) ? (v - FIT_AT) * FIT_MUL : 0) : v;
    return fit.rankBeta === 4 && x > FIT4_AT ? FIT4_AT + (x - FIT4_AT) / 2 : x;
  };

  // ---- アシスト能力(ASSIST §1・§3) ----
  // 第1版(9種類・3段)+ 試合型5つ。create に第2版の表(deps.assist = MONHERO_SUCCESS_ASSIST)が渡されたら、
  // 芯が効き目を持つ種類は第2版の段(1〜5)と数字で効く(create の中の ASSISTS)。試合型5つはひらめきの保留中なのでこのまま(社長 2026-11-12)
  // 第2版で足した「トレーニングに効く11種」(ASSISTS_V2_TRAIN)は表があるときだけ出る
  const ASSISTS_V1 = Object.freeze({
    sokoji: { name: '特訓の底力', type: 'with', v: [4, 7, 10], cost: [40, 80, 128] },
    kaketsuke: { name: '駆け付け', type: 'self', v: [8, 14, 20], cost: [32, 64, 104] },
    hirameki: { name: 'ひらめき', type: 'with', v: [3, 5, 8], cost: [32, 64, 104] },
    atooshi: { name: '得意の後押し', type: 'with', v: [8, 14, 20], cost: [24, 48, 80] },
    kizuna: { name: '信頼の絆', type: 'with', v: [6, 10, 14], cost: [40, 80, 128] },
    ochitsuki: { name: '落ち着き', type: 'with', v: [15, 25, 35], cost: [24, 48, 80] },
    itawari: { name: 'いたわり', type: 'with', v: [8, 14, 20], cost: [24, 48, 80] },
    shugyo: { name: '修行の手ほどき', type: 'stay', v: [10, 18, 25], cost: [24, 48, 80] },
    hitonatsu: { name: '人懐っこさ', type: 'stay', v: [1.2, 1.4, 1.6], cost: [32, 64, 104], start: [5, 10, 15] },
    // 助手のお話のひらめきで取れる5つ(型 battle・社長 2026-11-12): 編成にいると、育てる子の大会の試合で効く(いちばん高い段の1つだけ)。トレーニングには効かない
    //   数字は data/monhero-success-assist.js と同じ(buff は対戦の芯の buffs の形)
    gatsu: { name: '試合の初めのガッツ', type: 'battle', v: [3, 5, 8], cost: [24, 48, 80], hint: 'atsu', buff: [{ guts: 3 }, { guts: 5 }, { guts: 8 }] },
    miseba: { name: '見せ場', type: 'battle', v: [3, 5, 8], cost: [24, 48, 80], hint: 'momosuke', buff: [{ crit: 0.03 }, { crit: 0.05 }, { crit: 0.08 }] },
    mitate: { name: '見立て', type: 'battle', v: [3, 5, 8], cost: [24, 48, 80], hint: 'kyuko', buff: [{ eva: 0.03 }, { eva: 0.05 }, { eva: 0.08 }] },
    kensho: { name: '検証', type: 'battle', v: [15, 25, 35], cost: [24, 48, 80], hint: 'sorashido', buff: [{ missCut: 0.15 }, { missCut: 0.25 }, { missCut: 0.35 }] },
    mimamori: { name: '見守り', type: 'battle', v: [5, 10, 10], cost: [24, 48, 80], hint: 'erubin', buff: [{ hit1: 0.05 }, { hit1: 0.10 }, { hit1: 0.10, noSulk: true }] },
  });
  // 第2版で足した「トレーニングに効く11種」(数字は第2版の表から読む。表が無いときは出さない)
  //   miharu: サボりの率 −v%/kibarashi: トレーニングでたまるストレス −v%/kun〇〇: その能力のトレーニングの伸び +v%(memberEffect)/
  //   nakayoshi: その子の親密度の上がり +v/tagpow: その子のタッグの強さ +v(%の点)/shitashi: その子のはじめの親密度 +v
  const ASSISTS_V2_TRAIN = Object.freeze({
    miharu: { type: 'with' }, kibarashi: { type: 'with' },
    kunpow: { type: 'with', stat: 'pow' }, kunwise: { type: 'with', stat: 'wise' }, kunhit: { type: 'with', stat: 'hit' },
    kuneva: { type: 'with', stat: 'eva' }, kuntough: { type: 'with', stat: 'tough' }, kunlife: { type: 'with', stat: 'life' },
    nakayoshi: { type: 'with' }, tagpow: { type: 'with' }, shitashi: { type: 'self' },
    // いるだけ型(体力・ようす・編成の7つ・依頼③の1つ目)。編成でいちばん高い段の1つだけ効く(stayLv)
    //   shitsuke: 褒める・叱るで上がる忠誠度 +v%/gussuri: 休んだときの体力の回復 +v%/asobi: 遊んだときの体力の回復と甘え度 +v%/
    //   kuishinbo: ごはんの効き目 +v%/tsukisoi: 通院で治る率 +v点/genki: けが・病気・家出になる率 −v%/tairyoku: 体力の上限 +v(はじめから)
    shitsuke: { type: 'stay' }, gussuri: { type: 'stay' }, asobi: { type: 'stay' }, kuishinbo: { type: 'stay' },
    tsukisoi: { type: 'stay' }, genki: { type: 'stay' }, tairyoku: { type: 'stay' },
    // いるだけ型(大会・出来事の8つ・依頼③の2つ目)
    //   shokin: 大会の賞金(保存は fame)+v%/kokoroe: 大会に勝ったときの能力ポイント +v%/ticket: 賞金ランクが1段上がるたびに v% で修行チケット +1/
    //   rivaldamashii: ライバルに勝ったときの全能力 +v%/ninki: 人気の上がり +v%/yobimizu: 編成の子との出来事 +v点/
    //   mejirushi: イッサ博士が来る率 1ターン +v点/joshu: イッサ博士の実験の成功 +v点(博士の上下の幅の外で足す)
    shokin: { type: 'stay' }, kokoroe: { type: 'stay' }, ticket: { type: 'stay' }, rivaldamashii: { type: 'stay' },
    ninki: { type: 'stay' }, yobimizu: { type: 'stay' }, mejirushi: { type: 'stay' }, joshu: { type: 'stay' },
  });
  const ASSIST_MAX = 4;
  const ASSIST_MAX_V3 = 8;   // 第3版の表のとき1体8種類まで(社長 2026-11-14)
  const ASSIST_LV_MAX = 5;   // 持ち物の段の上限(第2版)。表が第1版のときも段4・5の持ち物は削らない(効き目は表の段数で頭打ち)
  const assistPointsOf = (power) => Math.max(0, Math.floor(num(power) / 100)); // 切り捨て(総合力 ÷ 100)・最低・上限なし(社長 2026-11-19。それまでは ÷50・20〜400)

  // ---- イッサ博士(EVENTS.md 4-⑥・社長の確率どおり) ----
  const ISSA = Object.freeze({
    choices: Object.freeze({
      stat: { name: 'ステータスアップ', p: 0.35 },
      hpmax: { name: '体力上限アップ', p: 0.60 },
      hp: { name: '体力回復', p: 0.90 },
      loyal: { name: '忠誠度アップ', p: 0.75 },
      pop: { name: '人気アップ', p: 0.75 },
      none: { name: '何もしない', p: 0 },
    }),
    rate: 0.03, maxMeet: 3, stressNo: 70, // 出会う: ジュニア期の7ターン目〜プロ期の終わり・1ターン約3%・3回まで・ストレス70〜は来ない
    upLoyal: 80, upHp: 0.7, upAgain: 0.05, up: 0.05, downHp: 0.3, downHpV: -0.10, downStress: 50, downStressV: -0.05, band: 0.10, top: 0.95,
  });

  // ---- 間合い適性を育成中に上げる上限(2026-11-13 社長の答え 案 C: 1回の育成で合計 +12・1つの間合いの上限なし・どの間合いも M まで) ----
  //   src … 上げ方ごとの上限(quest 修行のくじ・cup 間合いの自慢の大会の優勝・event 出来事の選択肢)
  //   questRate … 修行1回で、その行き先の間合いが1段上がる率。course … 修行の行き先 → 間合い(0 零・1 近・2 中・3 遠)
  const DIST_UP = Object.freeze({
    grades: Object.freeze(['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M']),
    total: 12, per: 11, mMax: 4,   // per 11 = G から M まで(1つの間合いの上限なし)・mMax 4 = どの間合いも M にできる
    src: Object.freeze({ quest: 5, cup: 4, event: 3, lin: 4 }), // lin … 血統ごとの編成の子のお話(r1209-001 ①。ほかの出来事の3段とは別)
    questRate: 0.1,
    course: Object.freeze({ fire: 1, ice: 2, wind: 3, star: 0 }),
    // 合体で継ぐ段数(2026-11-13 社長の答え 案 B): 間合いごとに「親2体の段数(継いだ分 + 育成で上げた分)の平均の半分(切り捨て)」
    //   + 2体とも同じ間合いを same 段以上伸ばしていたら bonus。継げる合計は total まで(超えたら小さい間合いから削る)。1体の最大は 12 + 6 = 18
    inherit: Object.freeze({ same: 2, bonus: 2, total: 6 }),
  });
  // ---- 覚醒・超覚醒(2026-11-13 社長)。k = 1 覚醒・2 超覚醒 ----
  //   rate … 毎ターンのくじ(覚醒: ジュニア〜プロ期の毎ターン 0.5% ≒ 1回の育成で約16%・超覚醒: 覚醒したあとの毎ターン 1.6%)
  //   add … 全能力に足す値 / apt … いちばん高い間合い適性から何個を +1段するか / aptMax … 覚醒で上げる段の合計(育成の上限 +12 とは別)
  //   当たったターンは前触れ(s.omen)だけを見せ、次のターンのはじめに必ず起きる。最後の期に当たったら同じターンの終わりに起きる
  const AWAKE = Object.freeze({
    rate: Object.freeze([0.005, 0.016]), add: Object.freeze([30, 40]), apt: Object.freeze([1, 2]), aptMax: 3,
    periods: Object.freeze([Object.freeze(['junior', 'middle', 'pro']), Object.freeze(['junior', 'middle', 'pro', 'final'])]),
    order: Object.freeze([1, 2, 3, 0]), // 同じ段・同じ技の数なら 近・中・遠・零 の順
  });

  // ---- 修行(社長 2026-11-12: 参考と同じ形。チケット・2段で能力2つずつ・最後に技を覚えるくじ・外すと次の率が上がる) ----
  // 行き先は4つ(段ごとに上がる能力の組)。覚えられる技は助手マスモンの技表(ASSISTANT_MASMON_TECHS)のその種の技で、
  // 技の条件(learn.st の能力の下限・learn.need の熟練)を満たしたものだけ。learn.by(助手マスモンの修行の系統)は使わない
  const SHUGYO = Object.freeze({
    courses: Object.freeze({
      fire: { name: '炎の谷', stages: [['hit', 'life'], ['tough', 'eva']] },
      ice: { name: '氷の峰', stages: [['pow', 'tough'], ['life', 'wise']] },
      wind: { name: '風の丘', stages: [['eva', 'hit'], ['wise', 'pow']] },
      star: { name: '星の丘', stages: [['wise', 'life'], ['eva', 'pow']] },
    }),
    fixed: Object.freeze({ base: 8, pct: Object.freeze([0.02, 0.0075, 0.005]), overlap: 0.5 }), // 決まった数値(2026-11-14 社長): 行き先の基礎 +8・得意 1位2%/2位0.75%/3位0.5%・重なりは 1/2 ずつ
    gain: 0.9,                 // 1段で2つの能力に「軽いトレーニング1回ぶん」× 0.9 ずつ(2段で4能力ぶん)
    hp: 30, stress: 8,         // 体力を多めに使う
    ticket0: 1,                // はじめのチケット。期ごとの回数は決めず、チケットの数だけ行ける(社長 2026-11-12)
    pick: 2,                   // 覚えたい技は1つか2つ。2つ選ぶと「超修行」(2026-11-13 社長: 育成中2回まで・修行1回分の時間・2つとも覚えることがある・率 +15・能力の上がりと疲れは2回分)
    // 技を覚える率(2026-11-13 社長の決め。数字はこの表だけで変える)
    //   率 = ランクのもとの率 + 仕上がり q(0〜1)× ランクの幅 + ドラ・修行得意・超修行・その技を外した回数×15・出来事(上限 99)
    //   q = 能力(総合力)60% + 忠誠度 20% + 人気 10% + 時期(その行き先の旬)10%。幅は q=1 でちょうど 99 に届く大きさ(ランクが高い技ほど仕上がりが効く)
    rank: Object.freeze({ base: Object.freeze([70, 55, 40, 25, 15]), spread: Object.freeze([29, 44, 59, 74, 84]) }),
    roleRank: Object.freeze({ light: 1, mid: 2, skill: 3, gdown: 3, heavy: 4, far: 4, big: 5, ult: 5 }), // 技表にランク(rank 1〜5)が無い技は、技の種類から
    q: Object.freeze({ stat: 0.6, loyal: 0.2, pop: 0.1, season: 0.1, powerFull: 14000 }), // 能力は総合力 ÷ powerFull(評価 S の入り口 14,000 で 1)
    season: Object.freeze({ star: [3, 4, 5], fire: [6, 7, 8], wind: [9, 10, 11], ice: [12, 1, 2] }), // 行き先の旬の月(星の丘=春・炎の谷=夏・風の丘=秋・氷の峰=冬)
    miss: 15,                  // その技を外すたびに、その技だけ次から +15(技ごとに持つ)
    superAdd: 15, superMax: 2, superTickets: 2, // 超修行: 率 +15・育成中2回まで・チケット2枚(2026-11-13 社長)
    draAdd: 10,                // ドラ: 修行で技を覚えやすい
    mastery: 0,                // 修行での熟練はなし(2026-11-13 社長: 熟練は試合で使った回数と大会の出場で上げる。MASTERY)
    joinMax: 3,                // 1段に付いてくる編成の子の数の上限
    rateTop: 99,
    // 技の間合い適性(2026-11-15 社長 r1115-041): その技の間合い(零・近・中・遠)の距離適性で率が増減する。C を基準 ±0 に、1段ごとに +aptStep(B +5・A +10 … D -5・E -10 …)。技が複数の間合いを持つときは、その中でいちばん高い適性で
    aptBase: 'C', aptStep: 5,
    // 「覚える率が上がる条件」(2026-11-15 社長が案A): 門ではなく加点。満たした条件1つにつき率 +add。技のランク(1〜5)で条件の数と値が決まる(強い技ほど多く厳しい・最大4つ)。
    //   n = 覚えた技の数 / pop = 人気 / sum = 選んだ技(1〜2つ)のランクの合計。能力・熟練の条件は今までどおり「門」(canLearn)で、ここには入れない
    cond: Object.freeze({ add: 5, byRank: Object.freeze([
      Object.freeze([['n', 2]]),
      Object.freeze([['n', 4], ['pop', 30]]),
      Object.freeze([['n', 6], ['pop', 50], ['sum', 5]]),
      Object.freeze([['n', 8], ['pop', 60], ['sum', 7], ['pop', 80]]),
      Object.freeze([['n', 10], ['pop', 70], ['sum', 9], ['pop', 90]]),
    ]) }),
  });
  // ---- 総合力の技の分と熟練(2026-11-13 社長・モンサクだけ。助手マスモンの式 MASMON_CALC.power はそのまま) ----
  //   総合力の技1つ = ランクの値 ×(1 +(届く間合いのいちばん高い適性の段 − C)× 0.1)。覚えた技は全部数える。熟練は入れない
  const TECH_POWER = Object.freeze({ rank: Object.freeze([40, 80, 160, 320, 640]), aptStep: 0.1, aptMid: 'C' });
  //   熟練: 試合でその技を1回使うごと +2(1試合で1つの技は +6 まで)・大会に出るたび覚えている全部の技 +2。出来事の「熟練 +」はそのまま
  //   効き目: 熟練100で 威力 +10%・命中 +5%(比例)。試合の芯へは members[].techBoost で渡す。あとでポイントに変えるので
  //   「たまった熟練」s.mastery と「使った量」s.masterySpent を分けて持つ。効き目は「熟練から自動」+「強化した段」s.techUp(いまは使わない)
  const MASTERY = Object.freeze({ perUse: 2, perMatchCap: 6, perCup: 2, max: 100, boost: Object.freeze({ pow: 0.10, hit: 0.05, guts: 0 }) });
  const TECH_MAX = 99; // 覚えられる技の数(2026-11-13 社長「1種が覚えられる技は資料の技を全部(12〜24技)」: 上限 8 をなくし、技表の全部が候補。99 は壊れた保存を読むときの切りそろえだけ)

  // ---- 持ちこみアイテム(社長 2026-11-12・ITEMS-REF.md: 効果も名前も参考のまま。博士はイッサ博士) ----
  //   before = 始める前に使う(その育成にかける)/ during = 育成中にも使える(1ターンに1個まで)
  //   よいようす(good): イベントメーカー・トレーニング得意・修行得意・スターの素質○・うけつぐ魂(育成のあいだずっと続く)
  const ITEMS = Object.freeze({
    guide: { name: '博士の導き書', use: 'before', issaForce: true },        // 1度、イッサ博士が現れる
    loupe: { name: '博士のルーペ', use: 'during', issaSure: true },           // 博士の実験が成功する(博士が来たターンに使う)
    band: { name: '出会いのミサンガ', use: 'before', good: 'eventMaker' },
    mag: { name: '週刊!トレーニング', use: 'before', good: 'trainGood' },
    hachi: { name: '修行のハチマキ', use: 'before', good: 'shugyoGood' },
    omamori: { name: '縁結びのお守り', use: 'before', good: 'star' },
    dango: { name: 'モモのキビダンゴ', use: 'before', hpMax: 20 },                // 体力の最大値が初めから上がる
    grass: { name: '受け継ぎ草', use: 'before', good: 'uketsugu' },
    juice: { name: 'ガロエ印の野菜ジュース', use: 'during', hpFull: true },                 // 体力を完全に回復
    powder: { name: '悪様散', use: 'during', cure: true, hp: 0.3 },               // 悪いようすを治して体力を回復
    license: { name: 'ブリーダーライセンス', use: 'during', ama: 10, fear: 10 },       // 甘え度 +10・恐れ度 +10(忠誠度 +20。2026-11-13 社長)
    pack: { name: 'オイリーパック', use: 'during', gives: { oilyoil: 2, herb: 1 } }, // 中身はオイリーオイル（大）2個と夏美草(2026-11-13 社長: 案)。gives は中身の表で、袋に入る場所(newRun・restore)で中身へ開く(2026-11-18 社長「持ち込んだ時点で中身を持っていることに」)。育成中に開ける手間はない
    oil: { name: 'オイリーオイル（小）', use: 'during', hp: 0.2 },                     // 2026-11-14 社長「オイリーオイル(小)とかでいいよ」。 小さいオイル(体力 上限の20%。2026-11-13 社長)
    oilyoil: { name: 'オイリーオイル（大）', use: 'during', hp: 0.4 },                 // 大きいオイル(体力 上限の40%。2026-11-13 社長)
    herb: { name: '夏美草', use: 'during', stress: -20 },                          // 2026-11-14 社長「薬草は夏美草」。 詰め合わせの中身(ストレス −20)
    // 大会の賞品(2026-11-13 大会の第2版)。秘薬=そのターンの修行でその間合いの技を覚えやすい/実=そのターンの訓練でその能力が伸びやすい
    elixir0: { name: '赤汁', use: 'during', elixir: 0 }, elixir1: { name: '橙汁', use: 'during', elixir: 1 },
    elixir2: { name: '緑汁', use: 'during', elixir: 2 }, elixir3: { name: '藍汁', use: 'during', elixir: 3 },
    fruit_life: { name: 'ヒルマズの果実', use: 'during', fruit: 'life' }, fruit_pow: { name: 'セメールの果実', use: 'during', fruit: 'pow' },
    fruit_wise: { name: 'テキパキの果実', use: 'during', fruit: 'wise' }, fruit_hit: { name: 'アタールの果実', use: 'during', fruit: 'hit' },
    fruit_eva: { name: 'サケールの果実', use: 'during', fruit: 'eva' }, fruit_tough: { name: 'カチコチの果実', use: 'during', fruit: 'tough' },
    stamina: { name: 'モモまん（大盛）', use: 'during', hpMax: 15 },
    prune: { name: 'スタープルーン', use: 'during', popTurn: true }, // ごはんでもらう: 使ったターンだけ人気の上がり ×1.5(POP_TURN_MULT)回復)
    // 覚醒の実・超覚醒の実(2026-11-13 社長 r1113-038・053)。使うとその場で起きる(中身は AWAKE と同じ: 全能力 +30/+40・間合いの適性 1段/2段)
    //   覚醒の実: 覚醒していない子に、育成中いつでも(参考 mo-14「育成中に覚醒する」)/ 超覚醒の実: 期の条件なし・覚醒していなければ覚醒してから超覚醒まで(覚醒の実の完全な上位互換)
    awakeFruit: { name: '覚醒の実', use: 'during', awake: 1 },
    superAwakeFruit: { name: '超覚醒の実', use: 'during', awake: 2 },
  });
  const GOOD = Object.freeze({
    eventMaker: { name: 'イベントメーカー', eventRate: 0.25 },              // 編成の子との出来事 +25%(50% → 75%。2026-11-13 社長)
    trainGood: { name: 'トレーニング得意', train: 0.10 },                  // トレーニングの伸び +10%
    shugyoGood: { name: '修行得意', shugyo: 0.20, techRate: 10 },          // 修行の伸び +20%・技を覚える率 +10
    star: { name: 'スターの素質○', pop: 1.5, bond: 1.2 },                // 人気の上がり ×1.5・親密度の上がり ×1.2(良縁)
    uketsugu: { name: '受け継ぐ魂', story: 0.15, teach: 2, start: 2 },  // start: 編成から受け継ぐはじめの能力 ×2(2026-11-13 社長)               // 連続の話が進む率 +15%・3話(伝授)の能力が2倍
  });
  const CARRY_MAX = 2; // 持ちこみは1回の育成で2つまで(社長 2026-11-12。始める前の物と育成中の袋を合わせて)

  // ---- 賞金(保存は fame)と修行チケット(社長 2026-11-12: チケットは大会でもらい、賞金が大きい大会ほど多い) ----
  // 賞金は TOURNAMENT §2 の星の賞金 × 期の倍率(ジュニア ×1・ミドル ×1.25・プロ ×1.5)。ヒーローズファイナルは 800/1500/3000
  // 2026-11-13 社長: 賞金の桁を参考に寄せる(千〜万G。銅2,500〜3,000・銀4,000・金5,000〜7,500・四大12,500・期末 6,000/7,000/8,000・最後の大会 8,000→9,000→10,000)
  // 2026-11-18 社長「賞金額が渡した資料と違うものが多々ある」: 資料(docs/reference/line-mf/taikai/tournaments.json)の額に合わせた。
  //   ジュニアのふだんの大会は資料の銀 2,500・銅 1,250(銅は銀の半分・案C のまま)。季節の賞はジュニア 5,500(資料)・プロ 7,000(TOURNAMENT §2b)。
  //   能力の杯のジュニアは資料の IMa の額(銀 2,500・銅 1,250)。資料に無いミドル・プロの額は変更なし。
  //   資料で金の2杯(ミス・マーメイド 3,500・ノーブル 5,000)は、当初は銀の位置のまま据え置いたが、2026-11-18 社長「金の大会に格上げして資料どおりに」で格上げした(CUP_GOLD)
  const PRIZE = Object.freeze({ debut: 1000, junior: 6000, middle: 7000, pro: 8000, summit: [8000, 9000, 10000] });
  // 修行チケットの数は桁を上げる前の賞金で決める(釣り合いを変えない): 100→1・750→2・1500→3・2250→4
  const TICKET_BASE = Object.freeze({ debut: 100, junior: 250, middle: 750, pro: 2250, summit: [800, 1500, 3000], cup: { 1: 100, 2: 250, 3: 600, 4: 1500 }, period: { junior: 1, middle: 1.25, pro: 1.5, final: 1.5 } });
  const ticketsOfPrize = (prize) => Math.min(4, 1 + Math.floor(num(prize) / 700)); // prize は TICKET_BASE の桁
  // 桁を上げる前の途中の育成は、読み直すときに一度だけ賞金を ×FAME_SCALE する(印 fameV。newRun は FAME_V で始まる)
  const FAME_V = 2; const FAME_SCALE = 8;

  // ---- 大会のあとのごほうびのごはん(社長 2026-11-12: 体力・忠誠度・能力の3種類・値段は賞金) ----
  // 大会が終わるたびに1回だけ選べる(選ばなくてもよい)。次の行動かターンの区切りで消える
  // 2026-11-13 社長: 「いまのごはんは効果が高すぎる」→ 9種に作り直す(体力はどれも回復で、上限は上がらない)。値段なし(社長: 大会後限定なら値段なしでいい)
  //   前の3種(hp・loyal・stat)は途中の育成に保存されない(大会のあとに選ぶ画面の中だけ)ので、読み替えは要らない。知らない名前は食べられない(ok:false)
  const MEAL_WATCH_MULT = 1.5; // えるびんの見守りの大会に勝ったあと、次のごはんの効き目(1回)
  // 2026-11-14 社長「名前も効き目も参考に合わせる」(参考 docs/reference/line-mf/taikai/REWARDS.md)。id と保存は変えない。体力は回復しない
  const MEALS = Object.freeze({
    vitamin: { name: 'ホッカイイラブ（一尾）', fear: 5 },                     // 強いニオイの海ヘビの串焼き: 恐れ度 +5
    gochiso: { name: 'アルタケーキ（ホール）', ama: 5 },                      // ヘルシーなケーキ: 甘え度 +5
    f_life: { name: 'マインドジャム', stat: 'life', add: 15, ama: 2, fear: 2 }, // その能力 +15・忠誠度 +4(甘え +2・恐れ +2)(6種)
    f_pow: { name: 'パワフルーツ', stat: 'pow', add: 15, ama: 2, fear: 2 },
    f_wise: { name: 'インテリンゴ', stat: 'wise', add: 15, ama: 2, fear: 2 },
    f_hit: { name: 'アタールスナック', stat: 'hit', add: 15, ama: 2, fear: 2 },
    f_eva: { name: 'サケールジュース', stat: 'eva', add: 15, ama: 2, fear: 2 },
    f_tough: { name: 'カチコチソース', stat: 'tough', add: 15, ama: 2, fear: 2 },
    prune: { name: 'スタープルーン', gives: 'prune' },                       // 持ち物にスタープルーン(使ったターンだけ人気の上がり ×1.5)が1つ入る
  });
  // 2026-11-14 社長: ごはんでも甘え度・恐れ度が上がる(上の ama/fear。方針の段の補正は addLoyal のまま)。あげずに進んだら恐れ度 +1
  const MEAL_SKIP_FEAR = 1;

  // ---- 能力ポイント(TOURNAMENT §7b) ----
  const CUP_PTS = Object.freeze({ 1: 30, 2: 60, 3: 90, 4: 120 }); // 大会に勝ったときの能力ポイントは星の数で決める(2026-11-15 r1115-198 社長)
  const PTS = Object.freeze({ mastery: 10, line: { debut: 300, junior: 300, middle: 500, pro: 700, final: 700 } });

  // ---- 経験と Lv(総合力の Lv × 15 に入る。助手マスモンとは別の速さ・案) ----
  const XP = Object.freeze({ train: 2, shugyo: 3, match: 2, need: (lv) => 3 + Math.floor(lv / 5) });
  const LV_MAX = 99;

  // ---- 大会の相手(TOURNAMENT §9) ----
  // 基準の強さ B(6能力の合計)。試算(success-sim.js --calibrate)で「ふつうに育てた子」の勝率が
  // ★ 約80%・★★ 約60%・★★★ 約45%・👑 約30%・ヒーローズファイナルの決勝 約25% になるよう求めた値(TOURNAMENT §9 の 8)
  const BENCH = Object.freeze({ debut: 620, junior: 1080, middle: 1820, pro: 2020, summit: 2050 });
  const STAR_MULT = Object.freeze({ 1: 0.75, 2: 0.95, 3: 1.1, 4: 1.25 });
  // ---- 月ごとの大会(TOURNAMENT §4: ジュニア・ミドル・プロは同じ月の並び。最後の期の1・2月はプロと同じ) ----
  //   系統の id は台本の常連の表(MONSUC_REGULAR_CUPS)と同じ。シナリオの大会(§4b)はあとで足す
  const CUP_SYS = Object.freeze({
    str: { stat: 'pow' }, int: { stat: 'wise' }, aim: { stat: 'hit' }, dodge: { stat: 'eva' }, hard: { stat: 'tough' }, life: { stat: 'life' },
    dist0: { dist: 0 }, dist1: { dist: 1 }, dist2: { dist: 2 }, dist3: { dist: 3 },
    attacker: { type: 'attacker' }, tank: { type: 'tank' }, supporter: { type: 'supporter' }, healer: { type: 'healer' }, shadow: { type: 'shadow' },
    spring: {}, summer: {}, autumn: {}, winter: {}, normal: {}, herosummer: { crown: true },
  });
  const YEAR = Object.freeze([
    ['str', 'dist0', 'attacker'], ['int', 'dist1', 'normal'], ['aim', 'spring', 'tank'], ['dodge', 'dist2', 'normal'], ['hard', 'dist3', 'supporter'], ['life', 'summer', 'normal', 'herosummer'],
    ['str', 'dist0', 'healer'], ['int', 'dist1', 'normal'], ['aim', 'autumn', 'shadow'], ['dodge', 'dist2', 'normal'], ['hard', 'dist3', 'attacker'], ['life', 'winter', 'normal'],
  ]);
  // 大会の名前(2026-11-14 社長「名前は基本、参照資料のとおり・四大大会とモンスターダービーはそのまま・ほかは任せる」)
  //   ふだんの大会は「期・月・並びの順(filter 後の index)」で名前が決まる。sys(id)は変えない(保存・称号・相手の顔ぶれがそのまま)
  //   系統(タイプ)の大会は、並びに関わらず ◯◯杯(ミドル)・◯◯チャンピオンズ(プロ)
  const TYPE_CUP_NAME = Object.freeze({
    attacker: ['アタッカー杯', 'アタッカー・チャンピオンズ'], tank: ['タンク杯', 'タンク・チャンピオンズ'], supporter: ['サポーター杯', 'サポーター・チャンピオンズ'],
    healer: ['ヒーラー杯', 'ヒーラー・チャンピオンズ'], shadow: ['シャドウ杯', 'シャドウ・チャンピオンズ'],
  });
  const CUP_POS_NAMES = Object.freeze({
    junior: [['マーキュリー杯', 'あらなみ杯'], ['ホップ杯', 'ひまわり杯'], ['ミス・マーメイド杯', 'なないろ杯'], ['ヴィーナス杯', 'あさがお杯'], ['ノーブル杯', 'ひよこ杯'], ['アース杯', 'コオロギ杯'],
      ['ミレニアムカーニバル', 'すこやか杯'], ['マーズ杯', 'あきかぜ杯'], ['コスモス杯', 'もみじ杯'], ['ステップ杯', 'クローバー杯'], ['ミリオネア杯', 'ジュピター杯'], ['しもつき杯', 'ゆきぞら杯']],
    middle: [['さざんか杯', 'しもばしら杯'], ['サターン杯', 'つばき杯'], ['ふゆぞら杯', 'ゆきあかり杯'], ['ジャンプ杯', 'ゆきどけ杯'], ['はなびら杯', 'つくし杯'], ['リリー・オブ・ザ・バレー', 'てるてる杯'],
      ['ネプチューン杯', 'そよかぜ杯'], ['わかば杯', 'ほほえみ杯'], ['はるかぜ杯', 'やまざくら杯'], ['ウラヌス杯', '桜吹雪杯'], ['しらゆり杯', 'あかね杯'], ['きたかぜ杯', 'ふぶき杯']],
    pro: [['マーキュリー杯', 'あらなみ杯'], ['ホップ杯', 'ひまわり杯'], ['ミス・マーメイド杯', 'なないろ杯'], ['ヴィーナス杯', 'あさがお杯'], ['ノーブル杯', 'ひなた杯'], ['アース杯', 'コオロギ杯', '夏のヒーロー記念'],
      ['ミレニアムカーニバル', 'すこやか杯'], ['マーズ杯', 'あきかぜ杯'], ['コスモス杯', 'こもれび杯'], ['ミリオネア杯', 'クローバー杯'], ['ジュピター杯', 'しぐれ杯'], ['きらぼし杯', 'ゆきあかり杯']],
  });
  const cupNameAt = (pk, m, i, sys) => {
    const k = pk === 'final' ? 'pro' : pk; // 最後の期の1・2月はプロと同じ並び
    if (TYPE_CUP_NAME[sys]) return TYPE_CUP_NAME[sys][k === 'pro' ? 1 : 0];
    const row = (CUP_POS_NAMES[k] || [])[m - 1]; return (row && row[i]) || '';
  };
  const WON_MAX = 200; // これまでの育成で優勝した大会を持てる数(大会は105種類。成績の保存の上限と同じ)
  // その大会(系統と星)の名前。月で名前が変わる物は、全部を並べる(「1つ下の星で優勝」がどれのことか書くため・2026-12-22)
  const cupNamesOf = (sys, star) => {
    if (TYPE_CUP_NAME[sys]) return [TYPE_CUP_NAME[sys][star >= 3 ? 1 : 0]];
    const pk = star >= 3 ? 'pro' : star === 2 ? 'middle' : 'junior'; const out = [];
    YEAR.forEach((row, mi) => [0, 1].forEach((i) => { if (row[i] === sys) { const n = cupNameAt(pk, mi + 1, i, sys); if (n && !out.includes(n)) out.push(n); } }));
    return out;
  };
  const CUP_STAR = Object.freeze({ junior: 1, middle: 2, pro: 3, final: 3 });       // その期の大会の星(👑 は 4)
  const CUP_COUNT = Object.freeze({ junior: 2, middle: 3, pro: 4, final: 4 });      // その期に並ぶ数(プロの 👑 は6月だけ)
  // ビートP(2026-11-14 社長「参考のコインは、うちではビートP」・台帳 #6129)
  //   大会の賞品: 優勝したときだけ・賞金の 1/50(10P単位の四捨五入)→ s.beatEarned に足す
  //   育成が終わったとき(引退・完走・1回だけ): 総合力のランクで F・E 0/D 50/C 100/B 150/A 250/S 400/SS 600(S+ は S・SS より上は SS と同じ)
  //   本編のビートPへ渡すのは画面の側(56-monhero-success-store の msxSaveRun・二重に足さない・デバッグの育成では足さない)
  const BEAT_PRIZE = Object.freeze({ per: 50, step: 10 });
  const beatOfPrize = (g) => { const n = Number(g); return Number.isFinite(n) && n > 0 ? Math.round(n / BEAT_PRIZE.per / BEAT_PRIZE.step) * BEAT_PRIZE.step : 0; };
  const BEAT_END = Object.freeze({ D: 50, C: 100, B: 150, A: 250, S: 400, 'S+': 400, SS: 600, 'SS+': 600, SSS: 600, M: 600 });
  const beatOfEnd = (rank) => (Object.prototype.hasOwnProperty.call(BEAT_END, rank) ? BEAT_END[rank] : 0);
  const CUP_PRIZE = Object.freeze({ 1: 2500, 2: 2500, 3: 3500, 4: 5000 });       // 優勝の賞金(ジュニア基準・G)。★ は資料の銀 2,500 に合わせた(2026-11-18)
  // 資料で「金」のふだんの大会(2026-11-18 社長: 金の大会に格上げして資料どおりに)。額はジュニア基準で、期の倍率はほかの大会と同じ PERIOD_PRIZE。
  //   格上げで変わるのは賞金と札の格(金)だけ。星・相手の強さ・出る条件はその期の星のまま(星を変えると大会の id と優勝の記録の意味が変わるため)
  const CUP_GOLD = Object.freeze({ 'ミス・マーメイド杯': 3500, 'ノーブル杯': 5000 });
  const PERIOD_PRIZE = Object.freeze({ junior: 1, middle: 1.2, pro: 1.5, final: 1.5 }); // ★ジュニア 2,500・★★ミドル 3,000・★★★プロ 5,250・👑 7,500
  const CUP_REWARD = Object.freeze({ pts: CUP_PTS, pop: { 2: 2, 3: 4, 4: 8 }, statUp: { 1: 4, 2: 8, 3: 12 }, crownAll: 4 });
  const CUP_NEED = Object.freeze({ stat: { 1: 150, 2: 300, 3: 500 }, fameNormal3: 9500, fameCrown: 18000 }); // 賞金の合計。桁を上げる前と同じ「その期の大会をあと何勝」で届く値(★★ 約1勝・★★★ 約1.5勝)
  // ---- 大会の第2版(2026-11-13 社長: 参考画像4・参考動画4から一式。名前・ロゴ・絵はうちの物) ----
  //   ふつうの月の並び(YEAR)に、決まった期・月の大会を足す。ex:true の大会は賞金・強さ・出る条件・ごほうびを自分で持つ
  //   str … 相手の強さ(その月の基準 × str)/prize … 優勝の賞金(G)/tk … 修行チケットを決める前の桁(TICKET_BASE と同じ)
  //   need … { rank: 賞金の段 } { stat: 能力の値 } { won: 'sys:星' }(この育成で優勝)/rw … 勝ったときのごほうび
  //   grade … 札の格の色(bronze・silver・gold・green・four・rainbow)
  // 賞金ランク(2026-11-14 社長「このまま作る」→ 2026-11-15 r1115-085・126 社長「案A」で参考の9段・参考の金額へ)。下から ルーキー〜ヒーロー。
  //   条件: 1 デビュー戦に出る/2 大会で1勝/3〜9 これまでの賞金の合計(3,000〜120,000G)。いちばん上の 120,000G は社長の決め(2026-11-15 r1115-168・参考の 130,000G から変更)・5段目の 15,000G は正式
  //   段が上がるたびに修行チケット1枚(tk)。チケット運で もう1枚のことがある
  //   (2026-11-17 社長: もらえる仕組みは「賞金ランクが上がったら1枚」に統一。6段目から上の2枚と、優勝でもらえる1枚はやめた)
  //   step は 1〜9(0 はまだデビュー戦の前)。四大大会の出る条件(need.rank)もこの段(参考どおり4つとも「はながた」= 6段 エース 26,000G。r1115-134)。前の10段で保存した途中の育成は restore が いまの段に丸める
  const FAME_RANK = Object.freeze([
    { name: 'ルーキー', cond: 'debut', tk: 1 }, { name: '初めの一勝', cond: 'win', tk: 1 }, { name: '一人前', min: 3000, tk: 1 }, { name: '腕利き', min: 7000, tk: 1 }, { name: '期待の星', min: 15000, tk: 1 },
    { name: 'エース', min: 26000, tk: 1 }, { name: 'スター', min: 40000, tk: 1 }, { name: 'チャンピオン', min: 70000, tk: 1 }, { name: 'ヒーロー', min: 120000, tk: 1 },
  ].map(Object.freeze));
  const FAME_RANK_MAX = FAME_RANK.length; // 9
  const rankTicketsOf = (from, to) => { let n = 0; for (let st = Math.max(1, from + 1); st <= Math.min(FAME_RANK_MAX, to); st++) n += num(FAME_RANK[st - 1].tk, 1); return n; }; // from の次の段〜to の段で もらえる修行チケット
  const rankStepOf = (s) => { // いまの段(0〜9)
    const lg = (s && s.log) || {}; if (num(lg.wins) + num(lg.losses) <= 0) return 0;
    if (num(lg.wins) < 1) return 1; let r = 2;
    for (let i = 2; i < FAME_RANK_MAX; i++) { if (num(s.fameTotal) >= FAME_RANK[i].min) r = i + 1; else break; }
    return r;
  };
  const rankNameOf = (step) => (step >= 1 && step <= FAME_RANK_MAX ? FAME_RANK[step - 1].name : 'デビュー前');
  const rankNeedG = (step) => num((FAME_RANK[step - 1] || {}).min);
  // 優勝の獲得物に修行チケットは付かない(2026-11-17 社長: チケットは賞金ランクが上がったときだけ。以前の WIN_TICKET は廃止)
  const DIST_JA = ['零', '近', '中', '遠'];
  const DIST_T_NAME = ['インファイト・トーナメント', 'ニアライト・トーナメント', 'ミドルレンジ・トーナメント', 'ロングレール・トーナメント'];
  const DIST_C_NAME = ['インファイト・チャンピオンズ', 'ニアライト・チャンピオンズ', 'ミドルレンジ・チャンピオンズ', 'ロングレール・チャンピオンズ'];
  const STAT_JA = Object.freeze({ life: 'ライフ', pow: 'ちから', wise: 'かしこさ', hit: '命中', eva: '回避', tough: '丈夫さ' });
  const SEL_NAME = Object.freeze({ life: 'ライフスター選抜', pow: 'パワースター選抜', wise: 'スマートスター選抜', hit: 'ヒットスター選抜', eva: 'トリックスター選抜', tough: 'タンクスター選抜' });
  const MEM_NAME = Object.freeze({ pow: 'アルテミス記念', wise: 'ミカエル記念', hit: 'アトランタ記念', eva: 'キマイラ記念', tough: 'ガブリエル記念', life: 'アトロポス記念' });
  const GEM = Object.freeze({ attacker: ['ルビー記念', 2], tank: ['サファイア記念', 4], supporter: ['エメラルド記念', 6], healer: ['トパーズ記念', 8], shadow: ['アメジスト記念', 10] });
  // 季節の賞: 同じ月に3つ(同じ賞金・金の格)。名前と賞品(上がる能力)だけ違う(社長「名前だけ別で中身が同じ大会は賞品だけ同等の別物に」)
  const SEASON_PRIZE = Object.freeze([ // [期, 月, 季節, 賞品の能力3つ, 賞金]  月の季節に合わせる(春=3月・夏=6月・秋=9月。ジュニアは夏・ミドルは春・プロは秋)
    ['junior', 6, '夏', ['pow', 'tough', 'life'], 5500], ['middle', 3, '春', ['life', 'hit', 'eva'], 5500], ['pro', 9, '秋', ['wise', 'hit', 'eva'], 7000],
  ]);
  const SEASON_NAMES = ['雪月花賞', '花水木賞', '桔梗賞'];
  const EX_CUPS = Object.freeze((() => {
    const L = [];
    // ジュニア期の大一番(超高難度・1つ): 予想「勝ち目なし…」
    L.push({ sys: 'derby', name: 'モンスターダービー', p: 'junior', m: 9, star: 3, str: 1.5, prize: 8000, tk: 1500, grade: 'rainbow', hard: true, rw: { all: 3, pts: 15, pop: 6, title: '若き挑戦者', bag: { stamina: 1 } } });
    // 四大大会(ミドル3月・ミドル9月・プロ3月・プロ9月。参考の位置・名前のまま)。4つ全部勝つと「四大大会制覇」
    [['four1', 'グレイテスト4', 'middle', 3, 6], ['four2', 'M-1グランプリ', 'middle', 9, 6], ['four3', 'ウィナーズ杯', 'pro', 3, 6], ['four4', 'ワールドモンスターズ杯', 'pro', 9, 6]].forEach(([sys, name, p, m, rank], k) => {
      L.push({ sys, name, p, m, star: 4, str: 1.35, prize: 12500, tk: 1500, grade: 'four', four: true, hard: k === 3, need: { rank }, rw: { all: 5, pts: 20, pop: 8, fruitTop: 1, bag: { oilyoil: 1 } } });
    });
    // 間合いの2段: ミドル1月の◯◯・トーナメント → プロ1月の◯◯・チャンピオンズ。賞品はその間合いの秘薬
    [0, 1, 2, 3].forEach((d) => {
      L.push({ sys: `distT${d}`, name: DIST_T_NAME[d], p: 'middle', m: 1, star: 2, str: STAR_MULT[2], prize: 3500, tk: 250, grade: 'silver', dist: d, rw: { pts: 10, bag: { [`elixir${d}`]: 1 } } });
      L.push({ sys: `distC${d}`, name: DIST_C_NAME[d], p: 'pro', m: 1, star: 3, str: STAR_MULT[3], prize: 7000, tk: 600, grade: 'gold', dist: d, need: { won: `distT${d}:2` }, rw: { pts: 15, bag: { [`elixir${d}`]: 2 }, apt: d } });
    });
    // 能力の2段: ミドル11月の選抜(その能力が500以上)→ プロ11月の記念(同じ能力の選抜に優勝)
    KEYS.forEach((k) => {
      L.push({ sys: `sel_${k}`, name: SEL_NAME[k], p: 'middle', m: 11, star: 2, str: STAR_MULT[2], prize: 4000, tk: 250, grade: 'green', stat: k, need: { stat: 500 }, rw: { stat: { [k]: 8 }, bag: { [`fruit_${k}`]: 1 } } });
      L.push({ sys: `mem_${k}`, name: MEM_NAME[k], p: 'pro', m: 11, star: 3, str: STAR_MULT[3], prize: 7500, tk: 600, grade: 'gold', stat: k, need: { won: `sel_${k}:2` }, rw: { stat: { [k]: 15 }, loy: 5, bag: { [`fruit_${k}`]: 2 } } });
    });
    // 宝石の記念(タイプの大会の上の段・プロ期): ミドルの同じタイプの大会に優勝で出られる
    Object.entries(GEM).forEach(([t, [name, m]]) => L.push({ sys: `gem_${t}`, name, p: 'pro', m, star: 3, str: STAR_MULT[3], prize: 6750, tk: 600, grade: 'gold', type: t, need: { won: `${t}:2` }, rw: { all: 3, pts: 10, elixirTop: 1 } }));
    // 季節の賞(ジュニア6月=夏・ミドル3月=春・プロ9月=秋に3つずつ。同じ賞金・金の格。参考の名前)
    SEASON_PRIZE.forEach(([p, m, ja, stats, prize]) => stats.forEach((k, i) => {
      L.push({ sys: `ssn${m}_${i}`, name: `${SEASON_NAMES[i]}(${ja})`, p, m, star: CUP_STAR[p], str: STAR_MULT[CUP_STAR[p]], prize, tk: p === 'pro' ? 600 : 250, grade: 'gold', season: true, rw: { stat: { [k]: 8 }, loy: 3, bag: { [`fruit_${k}`]: 1 } } });
    }));
    // 能力の杯(参考: 能力の杯×4。IMa は外したオリジナルの名前)。条件なし・賞品はその能力が上がる。賞金は「参考の比」(ふだんの銀に対する倍率)でそろえた
    //   [期, 月, 名前, 能力, 賞金, 格]  銀=その能力 +大きめ・実1つ/銅=その半分
    [['junior', 5, 'バクレツ杯', 'pow', 2500, 'silver'], ['junior', 5, 'シャープネス杯', 'hit', 2500, 'silver'], ['junior', 5, 'パワフル杯', 'tough', 1250, 'bronze'], ['junior', 5, 'ブレーン杯', 'wise', 1250, 'bronze'],
      ['middle', 5, 'ノックアウトカップ', 'pow', 3250, 'silver'], ['middle', 5, 'インテリジェンスカップ', 'wise', 3250, 'silver'], ['middle', 5, 'エナジー杯', 'life', 2000, 'bronze'], ['middle', 5, 'クレバー杯', 'eva', 2000, 'bronze'],
      ['pro', 5, 'インパクトカップ', 'pow', 5600, 'silver'], ['pro', 5, 'アナライズカップ', 'wise', 5600, 'silver'], ['pro', 7, 'ヘラクレス杯', 'tough', 7500, 'silver'], ['pro', 7, 'アテナ杯', 'hit', 7500, 'silver'],
    ].forEach(([p, m, name, k, prize, grade], i) => {
      const n = { junior: 4, middle: 8, pro: 12 }[p] / (grade === 'bronze' ? 2 : 1);
      L.push({ sys: `abl_${p}${m}_${i}`, name, p, m, star: CUP_STAR[p], str: STAR_MULT[CUP_STAR[p]], prize, tk: p === 'pro' ? 600 : 250, grade, rw: { stat: { [k]: n }, ...(grade === 'silver' ? { bag: { [`fruit_${k}`]: 1 } } : {}) } });
    });
    // 協会会長賞・モンヒロ新聞杯(参考: ミドル期4月後半の春・プロ期11月前半の秋。固有の団体名を外した名前)
    [['middle', 8, '春'], ['pro', 10, '秋']].forEach(([p, m, ja]) => ['協会会長賞', 'モンヒロ新聞杯'].forEach((nm, i) => {
      L.push({ sys: `pres_${p}${m}_${i}`, name: `${nm}(${ja})`, p, m, star: CUP_STAR[p], str: STAR_MULT[CUP_STAR[p]], prize: p === 'pro' ? 10500 : 6500, tk: p === 'pro' ? 600 : 250, grade: 'gold', rw: { all: p === 'pro' ? 3 : 2, pts: p === 'pro' ? 15 : 10, ...(i === 0 ? { pop: p === 'pro' ? 6 : 4, loy: 5 } : { pop: p === 'pro' ? 11 : 9 }) } }); // 同じ月・同じ格・同じ賞金の2つは、ごほうびの中身を変える(価値は同じ: 人気+忠誠度の合計 春 9・秋 11)。協会会長賞=忠誠度寄り・モンヒロ新聞杯=人気寄り(r1113-040)
    }));
    return L.map((c) => Object.freeze({ ...c, rw: Object.freeze({ ...(c.rw || {}), pts: CUP_PTS[c.star] || 0 }) })); // 能力ポイントは星の数でそろえる(r1115-198)
  })());
  const EX_BY_SYS = Object.freeze(Object.fromEntries(EX_CUPS.map((c) => [c.sys, c])));
  const FOUR_DONE = Object.freeze({ all: 15, pts: 40, pop: 15, title: '四大の覇者' }); // 四大大会制覇(一度きり)
  const ELIXIR_ADD = 20; // 秘薬: 使ったターンの修行で、その間合いの技の覚える率 +20
  const FRUIT_MULT = 1.5; // 実: 使ったターンの訓練で、その能力の伸び ×1.5
  const POP_TURN_MULT = 1.5; // スタープルーン: 使ったターンだけ人気の上がり ×1.5
  // シナリオの大会(TOURNAMENT §4b・助手ごとに1〜2つ。並びの月に1つ足す)。sys は 'sc' + 助手
  const SC_CUPS = Object.freeze({
    mua: [{ p: 'junior', m: 8, star: 2 }, { p: 'middle', m: 8, star: 2 }],
    kiki: [{ p: 'middle', m: 10, star: 3 }, { p: 'pro', m: 10, star: 3 }],
    momosuke: [{ p: 'middle', m: 11, star: 2 }, { p: 'pro', m: 11, star: 2 }],
    dra: [{ p: 'middle', m: 7, star: 2 }, { p: 'pro', m: 7, star: 2 }],
    atsu: [{ p: 'pro', m: 4, star: 3 }],
    kyuko: [{ peak: true, star: 2 }],
    sorashido: [{ p: 'middle', m: 2, star: 2 }, { p: 'pro', m: 2, star: 2 }],
    erubin: [{ p: 'junior', m: 5, star: 1 }, { p: 'pro', m: 5, star: 2 }],
  });
  const SC_NAME = Object.freeze({ mua: '笑顔の大会', kiki: '静かな一撃の大会', momosuke: '人気投票の大会', dra: '技くらべの大会', atsu: '格上への挑戦', kyuko: 'ピークの大会', sorashido: '計算どおりの大会', erubin: '見守りの大会' });
  // 助手のお話(EVENTS ②・台本 scenario.js / asst-*.js・台本の担当の案 2026-11-12。数字は仕組み側の案)
  //   good = 4話のいい結末(全能力 特大 + ひらめき)/ bitter = ほろ苦い結末 / special = 特別な1話を見たとき、ヒーローズファイナルの1回戦だけ効く(重ねがけなし)
  const ASST_STORY = Object.freeze({
    // special は対戦の芯の buffs の形(guts・hit1・crit・missCut・eva・noSulk。docs/spec/ASSISTANT_MASMON_BATTLE.md「その試合だけの上乗せ」)
    //   と、画面・サクセス側の印(line = 最後の一言が変わる・showFirst = 相手の1手目を見せる・noInjury = 試合中のけがなし)
    mua: { good: { hint: 'tech', name: 'みんなの声' }, bitter: { pop: 10 }, special: { line: true } },
    atsu: { good: { hint: 'assist', name: '試合の初めのガッツ' }, bitter: { pts: 10 }, special: { guts: 10 } },
    kiki: { good: { hint: 'tech', name: '静かな一撃' }, bitter: { stat: 'tough' }, special: { hit1: 0.15 } },
    momosuke: { good: { hint: 'assist', name: '見せ場' }, bitter: { pop: 10 }, special: { crit: 0.10 } },
    dra: { good: { hint: 'tech', name: 'ドラ直伝' }, bitter: { mastery: 10 }, special: { missCut: 0.5 } },
    kyuko: { good: { hint: 'assist', name: '見立て' }, bitter: { stat: 'wise' }, special: { showFirst: true, eva: 0.10 } },
    sorashido: { good: { hint: 'assist', name: '検証' }, bitter: { pts: 10 }, special: { noInjury: true, guts: 5 } },
    erubin: { good: { hint: 'assist', name: '見守り' }, bitter: { loyal: 10 }, special: { noSulk: true } },
  });
  // 話の進み方(EVENTS ②: どの助手も同じ形)。lv = 助手ライフの仲良し度の段で見られる話の上限
  //   2026-11-19 社長 r1119-009: 第1〜4話は決まったターン(3・11・23・39)に必ず出す。親密度の門と出る率はやめる(親密度は3話の分かれ道と超グッドエンディングにだけ効く)。
  //   そのターンに出せない(大会の日・けが・家出)ときは、次に出せるターンへ回す(期をまたいでも消えない)。period は見出しの期の名前のためだけに残す
  const ASTORY = Object.freeze({
    eps: Object.freeze([{ ep: 1, period: 'debut', turn: 3 }, { ep: 2, period: 'junior', turn: 11 }, { ep: 3, period: 'middle', turn: 23 }, { ep: 4, period: 'pro', turn: 39 }]),
    // 1〜4話は助手ライフの仲良し度 Lv に関係なく見られる・特別な1話だけ Lv5〜(社長 2026-11-13。前は Lv1〜2 が1話だけ・Lv3〜4 が3話まで)
    lvMax: () => 4, specialLv: 5,
  });
  const STORY_GOOD_ALL = 1.75; // いい結末の全能力 = トレーニング1回ぶん × 1.75(EVENTS §3 の「特大」)
  const STORY_BIG = 2;         // ほろ苦い結末の「大+」= トレーニング2回ぶん
  const RUNNER_UP = 0.4; // 負けたときは準優勝の扱い(★★ 以上・賞金の40%)
  // ライバル(TOURNAMENT §8b・社長 2026-11-12): 月のはじめに決まる・札にアイコン・ごほうびが大きい
  const RIVAL = Object.freeze({ rate: 0.25, str: 1.1, pts: 1.5, all: 12, title: 'ライバルに勝った' }); // ごほうび: 全能力 +12・称号・その大会の結果でもらえる能力ポイント ×1.5(賞金・チケットはふつうの大会と同じ。2026-11-15 r1115-191 社長)
  const OPP_JITTER = 0.08;
  // 大会の相手の人気・忠誠度 [人気, 忠誠](期の基準)と上乗せ。忠誠は高め(言うことを聞かない番が多すぎると相手が弱くなりすぎる)・人気は期とともに上がる
  const OPP_POPLOY = Object.freeze({ debut: [10, 60], junior: [20, 65], middle: [35, 70], pro: [50, 75], final: [65, 80] });
  // 助手からのお願い(2026-12-22 社長: 能力ポイント10・3種類・いまのランキングのまま)。1回の育成で3種類を1回ずつ、ジュニア・ミドル・プロの期に出す
  const WISH = Object.freeze({ start: Object.freeze([8, 20, 32]), len: 6, pts: 10, need: Object.freeze({ train: 3, shugyo: 1, cup: 1 }), kinds: Object.freeze(['train', 'shugyo', 'cup']) });
  // この育成のライバルと会う場面(ジュニア期の始め・ミドル期の始め・プロ期の始め・最後の期の始め)
  const RV1_TURNS = Object.freeze([6, 18, 30, 42]);
  const OPP_POPLOY_ADD = Object.freeze({ champ: [20, 15], rival: [10, 5] });
  const OPP_GEAR = Object.freeze({ debut: { techs: 2, mastery: 10, tactics: 5 }, junior: { techs: 2, mastery: 20, tactics: 10 }, middle: { techs: 3, mastery: 40, tactics: 20 }, pro: { techs: 4, mastery: 60, tactics: 30 }, final: { techs: 5, mastery: 80, tactics: 40 } });

  const create = (deps) => {
    const C = deps && deps.calc;
    if (!C || typeof C.power !== 'function') throw new Error('monhero-success: calc(MASMON_CALC)が要る');
    // ランダムイベント(monhero-success-events.js・開発部 2026-11-12)。部品は create の終わりで作る(芯の内部の関数を渡すため)。無ければ今までどおり
    let EV = null;
    const seaMax = () => (EV && EV.SEA_V) || 1; // 作り込んだ季節の行事の、いまの版(monhero-success-events.js の SEA_V)
    const evMod = (s, k, a) => (EV ? EV.mod(s, k, a) : (k === 'stress' || k === 'inj' ? 1 : 0));
    // アシスト能力: 第2版の表があれば、芯が効き目を持つ種類を第2版の段と数字にする(無い・壊れていれば第1版)。新しい種類は効き目を作るまで出さない
    const AT = deps && deps.assist && deps.assist.BY_ID && typeof deps.assist.BY_ID === 'object' ? deps.assist : null;
    // 第3版の表(2026-11-14 社長「%は細かくポイントで」): 段の代わりに「目盛り」。持ち物の lv は目盛り(1〜その種類の max)
    const AV3 = !!(AT && AT.VERSION === 3 && typeof AT.fromSaved === 'function');
    // アシスト効果の合計の上限(2026-11-15 社長 r1115-104)。数字はアシストの表の CAP(効果ごと・1か所)だけを読む。表に無い効果は上限なし。
    //   group のある効果は、同じ組の合計に上限(例 トレ効果アップ・励・春夏秋冬 = train)。表が無いとき(第1版)は今までの上限(d)
    const CAPT = AT && AT.CAP && typeof AT.CAP === 'object' ? AT.CAP : {};
    const capOf = (id, d = Infinity) => (CAPT[id] && Number.isFinite(Number(CAPT[id].v)) ? Number(CAPT[id].v) : d);
    const capKey = (id) => (CAPT[id] && typeof CAPT[id].group === 'string' ? CAPT[id].group : id);
    const capSum = (id) => !!(CAPT[id] && CAPT[id].sum); // いるだけ型・試合型・追加トレボーナスを全員の分で足し合わせる(r1115-107)
    const ASSISTS = (() => {
      const T = AT ? AT.BY_ID : null;
      if (!T) return ASSISTS_V1;
      if (AV3) { // 表の種類すべて。試合型も表の5目盛り(r1119-042。前は第1版の数字のままだった)
        const out = {};
        Object.values(T).forEach((a) => {
          if (!a || typeof a.id !== 'string' || !Array.isArray(a.v) || !Array.isArray(a.cost) || a.v.length !== a.cost.length || !a.v.every(Number.isFinite)) return;
          // 試合型: 表の5目盛り(画面と同じ数字・buff)で効かせる(2026-11-20 社長 r1119-042「中身を画面に合わせる」。前は第1版の3段のままで、4・5目盛り目が3目盛り目と同じだった)。
          //   表の buff が目盛りの数とそろっていないときだけ、第1版の表に戻す。保存の形(assists:[{ id, lv, n }])は変えない
          if (a.type === 'battle') {
            const v1 = ASSISTS_V1[a.id];
            const okBuff = Array.isArray(a.buff) && a.buff.length === a.v.length && a.buff.every(x => x && typeof x === 'object');
            if (okBuff) out[a.id] = Object.freeze({ name: a.name, type: 'battle', v: a.v.slice(), cost: a.cost.slice(), max: a.v.length, hint: (v1 && v1.hint) || a.aid || null, buff: a.buff.map(x => Object.freeze({ ...x })) });
            else if (v1) out[a.id] = v1;
            return;
          }
          out[a.id] = Object.freeze({ name: a.name, type: a.type, v: a.v.slice(), cost: a.cost.slice(), max: a.v.length, ...(a.stat ? { stat: a.stat } : {}), ...(Array.isArray(a.start) ? { start: a.start.slice() } : {}), ...(Array.isArray(a.mv) ? { mv: a.mv.slice() } : {}) });
        });
        return Object.freeze(out);
      }
      const nums = (x) => Array.isArray(x) && x.length >= 1 && x.length <= ASSIST_LV_MAX && x.every(Number.isFinite);
      const out = {};
      Object.keys(ASSISTS_V1).forEach((id) => {
        const b = ASSISTS_V1[id]; const a = T[id];
        if (b.type === 'battle' || !a || a.type !== b.type || !nums(a.v) || !nums(a.cost) || a.cost.length !== a.v.length) { out[id] = b; return; }
        out[id] = Object.freeze({ ...b, name: typeof a.name === 'string' && a.name ? a.name : b.name, v: a.v.slice(), cost: a.cost.slice(), ...(b.start ? { start: nums(a.start) && a.start.length === a.v.length ? a.start.slice() : b.start } : {}) });
      });
      // 第2版で足した「トレーニングに効く11種」(2026-11-12 バトル部・窓口の依頼②)。表にあって形が正しいときだけ効く(表が無ければ出さない)
      Object.keys(ASSISTS_V2_TRAIN).forEach((id) => {
        const w = ASSISTS_V2_TRAIN[id]; const a = T[id];
        if (!a || a.type !== w.type || !nums(a.v) || !nums(a.cost) || a.cost.length !== a.v.length || (w.stat && a.stat !== w.stat)) return;
        out[id] = Object.freeze({ name: typeof a.name === 'string' && a.name ? a.name : id, type: w.type, v: a.v.slice(), cost: a.cost.slice(), ...(w.stat ? { stat: w.stat } : {}) });
      });
      return Object.freeze(out);
    })();
    // 段 lv の効き目(表の段数より上の段は、表のいちばん上の段の値)
    const aOf = (id, key, lv) => { const arr = ASSISTS[id] && ASSISTS[id][key]; return Array.isArray(arr) && lv > 0 ? arr[Math.min(lv, arr.length) - 1] : undefined; };
    // フロリエルの血統は ark/unknown。モンサク用6能力・育ちやすさが無ければ純血アークの既存値を使う。
    // カード戦の4能力は別の単位なので換算しない。共有の助手育成表、所持・交換の判定は変えない。
    const floriel = deps && deps.monsters && deps.monsters.Floriel;
    const florielOpen = !!(floriel && !floriel.draft);
    const apt0 = (deps && deps.apt) || {};
    const APT = florielOpen && !apt0.Floriel && apt0.Ark ? { ...apt0, Floriel: apt0.Ark } : apt0;
    const BENCH_USE = Object.freeze({ ...BENCH, ...((deps && deps.bench) || {}) }); // 試算で基準を探すときだけ外から渡す
    const init0 = (deps && deps.init) || {};
    const INIT = florielOpen && !Array.isArray(init0.Floriel) && Array.isArray(init0.Ark)
      ? { ...init0, Floriel: init0.Ark } : init0; // 末尾に足し、古い種族の並びは保つ
    const TECHS = (deps && deps.techs && deps.techs.species) || {}; // 助手マスモンの技表(無ければ技なしで動く)
    // 技表の第2版(2026-11-13 キズナ): 技 id が変わる。古い id は canon で新しい id へ読み替える(無い表では読み替えない)。保存は書き換えない
    const techCanon = (id) => { try { return deps && deps.techs && typeof deps.techs.canon === 'function' ? deps.techs.canon(id) : id; } catch (e) { return id; } };
    // 技の並び(と熟練)を読み替える。2つの古い技が1つの新しい技に当たるときは、重ねず・熟練は大きい方
    const canonTechList = (ids) => (Array.isArray(ids) ? ids : []).filter(t => typeof t === 'string').map(techCanon).filter((t, i, a) => a.indexOf(t) === i);
    const canonMastery = (m) => { const o = {}; if (m && typeof m === 'object' && !Array.isArray(m)) for (const [k, v] of Object.entries(m)) { const c = techCanon(k); const x = Number(v); if (Number.isFinite(x)) o[c] = Math.max(o[c] == null ? -Infinity : o[c], x); } return o; };
    // 既存17技は ID・熟練・習得条件・威力を維持。モンサク内だけ、正式な18段の名前と専用演出へつなぐ。
    // n3だけは追加枠。中距離のかしこさ技 sk-0112 とまったく同じ性能・習得条件で、旧IDは奪わない。
    const florielTechs = (() => {
      const old = TECHS.Floriel, normal = deps && deps.atkNames && deps.atkNames.Floriel, unique = floriel && floriel.unique && floriel.unique.names;
      if (!florielOpen || !Array.isArray(old) || !Array.isArray(normal) || !Array.isArray(unique)) return null;
      const slots = [
        ['sk-0111','sk-0113','sk-0125','floriel-ms-n3','sk-0110','sk-0117','sk-0114','sk-0112','sk-0118'],
        ['sk-0119','sk-0116','sk-0115','sk-0124','sk-0120','sk-0122','sk-0121','sk-0123','sk-0129'],
      ];
      const byId = new Map(old.map(t => [t.id, t]));
      const rows = slots.flatMap((ids, kind) => ids.map((id, i) => {
        const t = byId.get(id) || (id === 'floriel-ms-n3' && byId.get('sk-0112'));
        const name = (kind ? unique : normal)[i];
        return t && typeof name === 'string' && name ? { ...t, id, name, motionId: 'Floriel-' + (kind ? 'u' : 'n') + i } : null;
      }));
      if (rows.some(t => !t)) return null; // 読み込みが不完全なら、既存IDを保存から落とさない
      const view = new Map(rows.map(t => [t.id, t]));
      return [...old.map(t => view.get(t.id) || t), ...rows.filter(t => !byId.has(t.id))]; // 固定seedの抽選と既存並びを尊重
    })();
    const techsOf = (sp) => sp === 'Floriel' && florielTechs ? florielTechs : (Array.isArray(TECHS[sp]) ? TECHS[sp] : []);
    const startTechs = (sp) => techsOf(sp).filter(t => t && t.learn && t.learn.start).map(t => t.id);
    // 育成を始めるときの技(START_TECH_FIT)。表の「初めの技」+ 能力に合わない技の間合いを埋める技(1つの技につき1つまで)
    const startTechsRun = (sp) => {
      const base = startTechs(sp); const st = initStats(sp); const own = techsOf(sp); const out = base.slice();
      base.forEach((id) => {
        const t = own.find(x => x && x.id === id); if (!t || (t.kind !== 'pow' && t.kind !== 'wise')) return;
        const other = t.kind === 'pow' ? 'wise' : 'pow';
        if (num(st[t.kind]) >= num(st[other]) * START_TECH_FIT) return;
        const dist = Array.isArray(t.dist) ? t.dist : [];
        const ready = (x) => x && x.kind === other && !out.includes(x.id) && Array.isArray(x.dist) && x.dist.some(d => dist.includes(d))
          && !(x.need && Object.keys(x.need).length) && Object.entries((x.learn && x.learn.st) || {}).every(([k, v]) => num(st[k]) >= num(v));
        const alt = own.filter(ready).sort((x, y) => num(x.rank) - num(y.rank) || num(y.power) - num(x.power))[0];
        if (alt && out.length < TECH_MAX) out.push(alt.id);
      });
      return out;
    };
    // 成長の型は種族ごとに決まる(2026-11-14 社長「渡したデータにモンスターごと入ってなかった?」)。値は GROW_TYPES の番号(1 早熟・2 普通・3 晩成)
    //   社長の資料(docs/reference/line-mf/monster-skill-data/1_monsters.json の basics.growthType)から、主血統/副血統の同じ組 → 無ければ主血統の純血で決めた。
    //   超早熟・超晩成・持続は種族の型には使わない(仕組みは残す)。表に無い種族は普通。途中の育成(s.type)・保存枠の子(gt)は書き換えない
    const GROW_BY_SPECIES = Object.freeze({
      Suezo: 1, Tiger: 1, Pixie: 1, Mia: 1, Pandora: 1, Plant: 1, Mitarashi: 1, Ghost: 1, Spooky: 1, Illumine: 1,
      Mocchi: 2, Ham: 2, Monol: 2, Oboro: 2, Zan: 2, Eiki: 2, KenshiMocchi: 2, Yaobikuni: 2, Dreamy: 2, Kyubi: 2, Orihime: 2,
      Golem: 3, Ark: 3, Floriel: 3, Iblis: 3, Snegurochka: 3, Undine: 3, Yggdrasil: 3, MelWhip: 3, Melody: 3, Kuromy: 3,
    });
    const speciesType = (sp) => (Number.isInteger(GROW_BY_SPECIES[sp]) ? GROW_BY_SPECIES[sp] : 2);
    const APT_MULT = Object.freeze({ A: 1.3, B: 1.15, C: 1, D: 0.85, E: 0.7 }); // AMG_APT_MULT と同じ値
    const speciesList = Object.keys(INIT).filter(k => Array.isArray(INIT[k]) && (k !== 'Floriel' || florielOpen)).filter(k => !(deps && deps.monsters && deps.monsters[k] && deps.monsters[k].draft)); // 下書きの子は出さない
    // 無名CPUの抽選母集団・旧seedの対戦表はそのまま。所持個体のライバル・指名常連は種族一覧で判定する。
    const cpuSpecies = speciesList.filter(sp => sp !== 'Floriel');
    const RIVALS_OK0 = (x) => x && typeof x === 'object' && speciesList.includes(x.species);
    // ライバル候補の切りそろえ(r1116-002): 個体の印 id(所有者の種類:所有者:枠:種)を残し、同名の別の子と取り違えないようにする。
    //   rawSum は能力を 999 に丸める前の元の合計(元が強い子ほど手強くする補正の材料)。一度付いたら restore でも消さない
    const normRival = (r) => {
      // rawSum は候補を作る側(msxRivalsBuild)が元の能力から数えた値だけを信じる。無い古い育成は補正なし(今と同じ強さ)。
      //   null を Number に通すと 0 になってしまうので、数のときだけ読む
      const rawSum = typeof r.rawSum === 'number' && Number.isFinite(r.rawSum) ? Math.round(r.rawSum) : null;
      const techs = Array.isArray(r.techs) ? r.techs.filter(t => typeof t === 'string' && t).slice(0, 16) : null;
      const mastery = {};
      if (techs && r.mastery && typeof r.mastery === 'object') techs.forEach(t => { const v = Number(r.mastery[t]); if (Number.isFinite(v)) mastery[t] = clamp(Math.round(v), 0, 100); });
      // 染めた色(見せるためだけ。2026-11-18 染色の反映漏れの修正: 助手の共有・フレンドの貸し出しには色があるのに、候補へ取り込んでいなかった)
      const colors = Array.isArray(r.colors) ? r.colors.slice(0, 6).map(c => (typeof c === 'string' && c.length <= 40 ? c : null)) : null;
      return { name: String(r.name || '').slice(0, 24), breeder: typeof r.breeder === 'string' ? r.breeder.slice(0, 24) : null, kind: r.kind === 'friend' ? 'friend' : 'aid', species: r.species, stats: normStats(r.stats, r.species),
        id: typeof r.id === 'string' && r.id ? r.id.slice(0, 96) : null, rawSum, ...(techs && techs.length ? { techs, mastery } : {}),
        ...(colors && colors.some(Boolean) ? { colors } : {}),
        // 持ち主のアイコン(大会カード・対戦前で顔とセットで出すためだけ。フレンドの子だけが持つ。古い育成には無い)
        ...(typeof r.icon === 'string' && r.icon ? { icon: r.icon.slice(0, 128) } : {}), ...(typeof r.profileFrame === 'string' && r.profileFrame ? { profileFrame: r.profileFrame.slice(0, 64) } : {}) };
    };
    // 印で候補を引く(r1116-002)。印の無い古いセーブは 名前+種+種類 → 名前+種 → 名前 の順で引く
    const rivalByMark = (list, mark) => {
      if (!Array.isArray(list) || !mark || typeof mark !== 'object') return null;
      if (typeof mark.id === 'string' && mark.id) { const hit = list.find(r => r.id === mark.id); if (hit) return hit; }
      if (typeof mark.name !== 'string' || !mark.name) return null;
      return list.find(r => r.name === mark.name && r.species === mark.species && r.kind === mark.kind)
        || list.find(r => r.name === mark.name && r.species === mark.species)
        || list.find(r => r.name === mark.name) || null;
    };
    const aptStr = (sp) => (typeof APT[sp] === 'string' && APT[sp].length === 6 ? APT[sp] : 'CCCCCC');
    const aptMult = (sp, k) => APT_MULT[aptStr(sp)[KEYS.indexOf(k)]] || 1;
    // 合体で継いだ間合い適性の段数 [零,近,中,遠](各 0〜11 の整数・合計は DIST_UP.inherit.total まで。超えたら後ろの間合いから削る)
    const aptBaseNorm = (v) => {
      const o = [0, 1, 2, 3].map(i => clamp(Math.round(num(Array.isArray(v) ? v[i] : 0)), 0, DIST_UP.grades.length - 1)); let over = o.reduce((a, b) => a + b, 0) - DIST_UP.inherit.total;
      for (let i = 3; i >= 0 && over > 0; i--) { const cut = Math.min(o[i], over); o[i] -= cut; over -= cut; }
      return o;
    };
    // 覚醒で上げた間合い適性の段数 [零,近,中,遠](各 0〜3・合計 AWAKE.aptMax まで。超えたら後ろの間合いから削る)
    const aptAwakeNorm = (v) => {
      const o = [0, 1, 2, 3].map(i => clamp(Math.round(num(Array.isArray(v) ? v[i] : 0)), 0, AWAKE.aptMax)); let over = o.reduce((a, b) => a + b, 0) - AWAKE.aptMax;
      for (let i = 3; i >= 0 && over > 0; i--) { const cut = Math.min(o[i], over); o[i] -= cut; over -= cut; }
      return o;
    };
    const initStats = (sp) => { const a = Array.isArray(INIT[sp]) ? INIT[sp] : [100, 100, 100, 100, 100, 100]; const o = {}; KEYS.forEach((k, i) => { o[k] = clamp(Math.round(num(a[i], 100)), 0, STAT_MAX); }); return o; };
    const normStats = (st, sp, max = STAT_MAX) => { const base = initStats(sp); const o = {}; KEYS.forEach(k => { o[k] = clamp(Math.round(num(st && st[k], base[k])), 0, max); }); return o; };
    const sumOf = (st) => KEYS.reduce((a, k) => a + num(st[k]), 0);
    const loyalOf = (s) => clamp(num(s.ama) + num(s.fear), 0, 100);
    const loyalMult = (loy) => 1 + Math.min(num(loy), LOYAL.capBoost) / 100;

    // 上位3つ(同じ値なら種の伸びやすさが高い方 → 能力の並び順)
    const top3Of = (st, sp) => KEYS.slice().sort((a, b) => (st[b] - st[a]) || (aptMult(sp, b) - aptMult(sp, a)) || (KEYS.indexOf(a) - KEYS.indexOf(b))).slice(0, 3);
    const aptTop3 = (sp) => KEYS.slice().sort((a, b) => (aptMult(sp, b) - aptMult(sp, a)) || (initStats(sp)[b] - initStats(sp)[a]) || (KEYS.indexOf(a) - KEYS.indexOf(b))).slice(0, 3);

    // ---- 編成の1体(保存枠の子・フレンドの子・ベースモン)。6能力から毎回出し直す(送られた数字を信じない) ----
    const normAssists = (list) => {
      const out = []; const seen = {};
      for (const a of Array.isArray(list) ? list : []) {
        const id = a && typeof a === 'object' ? a.id : null; if (!ASSISTS[id] || seen[id]) continue;
        // 第3版: 古い子の段(n の無い lv)は表の fromSaved で目盛りへ読み替える(効き目は変わらない)。中では lv = 目盛り・n も持つ
        if (AV3) { const n = AT.fromSaved(a); if (n > 0) { out.push({ id, lv: n, n }); seen[id] = true; } if (out.length >= ASSIST_MAX_V3) break; continue; }
        out.push({ id, lv: clamp(Math.round(num(a.lv, 1)), 1, ASSIST_LV_MAX) }); seen[id] = true; if (out.length >= ASSIST_MAX) break;
      }
      return out;
    };
    const memberOf = (src, fit0) => {
      const o = src && typeof src === 'object' ? src : {};
      const fit = fitOf(fit0); // アシモンの効き方(既定は切 = null)
      const sp = speciesList.includes(o.species) ? o.species : (speciesList[0] || 'Mocchi');
      const base = o.kind !== 'raised';
      const stats = base ? initStats(sp) : normStats(o.stats, sp, STAT_ABS); // 999 を超えた子もそのまま読む(上限アップ)
      const loy = base ? 0 : clamp(Math.round(num(o.loy)), 0, 100); const pop = base ? 0 : clamp(Math.round(num(o.pop)), 0, 100);
      const lv = base ? 1 : clamp(Math.round(num(o.lv, 1)), 1, LV_MAX);
      const masteries = base ? [] : (Array.isArray(o.masteries) ? o.masteries.slice(0, 8).map(m => clamp(num(m), 0, 100)) : []);
      // 総合力: 技の並びがある保存枠の子はモンサクの式(TECH_POWER・印 pv 2)。古い形(熟練の数だけ)・ベースモン・
      //   この式より前に始めた育成の編成(保存から戻すとき power はあるが pv が無い)は今までの式(育成の途中でランクが変わらないように)
      const pv2 = !base && Array.isArray(o.techs) && (o.pv === 2 || o.power === undefined);
      const power = pv2 ? powerOfParts({ stats, lv, loyal: loy, pop }, techRowsOf({ species: sp, techs: canonTechList(o.techs), aptUp: o.aptUp, aptBase: o.aptBase, aptAwake: o.aptAwake }))
        : C.power({ stats, masteries, lv, loyal: loy, pop }) + Math.round(powerOverOf(stats));
      const rank = base ? 'base' : C.rankOf(power).key;
      // 強さの段(案A): 能力の補正・タッグ・仲良しの始まりは、能力を今までどおり ×2.5 で数えた段で引く(画面に出す rank は新しい総合力のまま)
      const srank = base ? 'base' : strengthRankOf(pv2 ? powerOfPartsClassic({ stats, lv, loyal: loy, pop }, techRowsOf({ species: sp, techs: canonTechList(o.techs), aptUp: o.aptUp, aptBase: o.aptBase, aptAwake: o.aptAwake }))
        : powerClassicOf({ stats, masteries, lv, loyal: loy, pop }));
      const top = base ? aptTop3(sp) : top3Of(stats, sp);
      // 染色(その子の colors をそのまま持つ。部位ごとの null = 未染色の部位も残す。ベースモンは持たない。古い保存は項目が無く空になる)
      const colors = base ? [] : (Array.isArray(o.colors) ? o.colors.slice(0, 6).map(c => (typeof c === 'string' && c.length <= 40 ? c : null)) : []);
      const assists = base ? [] : normAssists(o.assists);
      const own = techsOf(sp).map(t => t.id);
      // 受け継いだ技(r1119-005・r1119-016・β3 の試し): 元の種(o.techFrom)が分かる技は、種の表に無くても持つ。
      //   techFrom を持つ子は「受け継ぐもの」β3 の試しの育成からしか生まれない(既定は切)。無い子は今までと1点も違わない
      const tFrom = {}; if (!base && o.techFrom && typeof o.techFrom === 'object' && !Array.isArray(o.techFrom)) Object.entries(o.techFrom).slice(0, 64).forEach(([id, f]) => { const cid = canonTechList([id])[0]; if (cid && !own.includes(cid) && typeof f === 'string' && techById(f, cid)) tFrom[cid] = f; });
      const techs = base ? startTechs(sp) : (Array.isArray(o.techs) ? canonTechList(o.techs).filter(t => own.includes(t) || tFrom[t]).slice(0, TECH_MAX) : startTechs(sp));
      const tt0 = !base && typeof o.teachTech === 'string' ? canonTechList([o.teachTech])[0] : null;
      const teachTech = tt0 && techs.includes(tt0) ? tt0 : null; // 持ち主が選んだ「受け継がせる技」(マスモン・メモモンの画面で選ぶ・r1119-005 (3))
      const lvOf = (id) => { const a = assists.find(x => x.id === id); return a ? a.lv : 0; };
      const bonus = {}; KEYS.forEach(k => { const i = top.indexOf(k); bonus[k] = i < 0 ? 0 : r2(fitEff(stats[k], k, fit) / 40 * POS_COEF[i] + (base ? 0 : RANK_ADD[srank])); });
      const kake = lvOf('kaketsuke'); const fav = Math.min(GATHER.favCap, num(FAV_BY_RANK[srank], GATHER.fav) + (kake ? aOf('kaketsuke', 'v', kake) / 100 : 0)); // 📯得意率アップ(1目盛り +0.5点・45%まで)
      const hn = lvOf('hitonatsu'); const sh = lvOf('shitashi'); const so = lvOf('shutsugen');
      return {
        ...(so ? { none: num(aOf('shutsugen', 'v', so)) } : {}),
        ...(o.friend || o.from === 'friend' ? { friend: true } : {}), // フレンドから借りた印(出来事 ev.team.friend が見る。前はここで消えて1度も起きなかった・2026-12-22)
        ...(pv2 ? { pv: 2 } : {}), kind: base ? 'base' : 'raised', species: sp, name: typeof o.name === 'string' ? o.name.slice(0, 24) : sp, stats, loy, pop, lv, masteries, rank, power, top, assists, bonus, fav, techs, colors,
        tag: base ? TAG_POWER.base : TAG_POWER[srank], bond0: clamp((base ? BOND_START.base : BOND_START[srank]) + (hn ? aOf('hitonatsu', 'start', hn) : 0) + (sh ? num(aOf('shitashi', 'v', sh)) : 0), 0, BOND.max),
        startAdd: { stat: top[0], v: Math.floor(fitEff(stats[top[0]], top[0], fit) / START_STAT_DIV) },
        ...(Object.keys(tFrom).length ? { techFrom: tFrom } : {}), ...(teachTech ? { teachTech } : {}),
      };
    };
    const assistLv = (m, id) => { const a = m.assists.find(x => x.id === id); return a ? a.lv : 0; };
    // その子がその能力のトレーニングにいるときの効き(%)= 能力の補正 + いっしょ型アシスト
    const memberEffect = (m, k, loy) => {
      let v = m.bonus[k] || 0;
      const so = assistLv(m, 'sokoji'); if (so) v += aOf('sokoji', 'v', so);
      const at = assistLv(m, 'atooshi'); if (at && m.top[0] === k) v += aOf('atooshi', 'v', at);
      const ki = assistLv(m, 'kizuna'); if (ki) v += aOf('kizuna', 'v', ki) * clamp(num(loy), 0, 100) / 100;
      const ku = assistLv(m, `kun${k}`); if (ku) v += num(aOf(`kun${k}`, 'v', ku)); // 能力ごとの特訓: その能力のトレーニングに来たときだけ
      return r2(v);
    };
    const stayLv = (team, id) => team.reduce((a, m) => Math.max(a, assistLv(m, id)), 0); // いるだけ型は編成でいちばん高い段の1つだけ
    // その効き目の数(無ければ 0)。表で足し合わせ(sum)の効果は編成の全員の分を足して上限まで、ほかはいちばん高い1体の分(r1115-107)
    const stayNumT = (team, id, key = 'v') => { if (capSum(id)) { const v = team.reduce((t, m) => { const lv = assistLv(m, id); return t + (lv ? num(aOf(id, key, lv)) : 0); }, 0); return Math.min(capOf(id), v); } const lv = stayLv(team, id); return lv ? num(aOf(id, key, lv)) : 0; }; // key … 'v'(効き目)か 'mv'(⚔修行効果アップの熟練の分・r1115-176)
    const stayNum = (s, id, key) => stayNumT(s.team, id, key);
    // 能力の上限アップ: 編成の子が上限に足す能力(500 を超える上位3つ)と、編成で決まる上限
    const capTopOf = (m) => (m && m.kind === 'raised' && m.stats ? top3Of(m.stats, m.species).slice(0, CAP_UP.top).filter(k => num(m.stats[k]) > CAP_UP.over) : []);
    const capRateOf = (team) => CAP_UP.rate + (ASSISTS.genkai ? stayNumT(team, 'genkai') / 100 : 0); // 🔓上限アップブースト(いるだけ型・表の CAP は one)
    const capUpOf = (m, k, rate, fit = null) => (capTopOf(m).includes(k) ? Math.floor(fitEff(num(m.stats[k]), k, fit) * rate + 1e-9) : 0);
    const capOfTeam = (team, fit0) => { const fit = fitOf(fit0); const t = Array.isArray(team) ? team : []; const rate = capRateOf(t); const o = {}; KEYS.forEach(k => { o[k] = STAT_MAX + t.reduce((a, m) => a + capUpOf(m, k, rate, fit), 0); }); return o; };
    const statCapOf = (s, k) => (s && s.cap && Number.isFinite(s.cap[k]) ? Math.max(STAT_MAX, s.cap[k]) : STAT_MAX);
    const capNorm = (v) => { if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const o = {}; for (const k of KEYS) { const x = Number(v[k]); o[k] = Number.isFinite(x) ? clamp(Math.floor(x), STAT_MAX, STAT_ABS) : STAT_MAX; } return o; };
    // ---- 第3版で足したアシスト効果(2026-11-14 社長「参考で使えそうなのは全部」・ASSIST-V3.md) ----
    const withSum = (s, card, id) => { let v = 0; if (card) card.members.forEach(i => { const lv = assistLv(s.team[i], id); if (lv) v += num(aOf(id, 'v', lv)); }); return capKey(id) === id ? Math.min(capOf(id), v) : v; }; // いっしょ型を足す(組の無い上限はここで・組の上限は cardMult)
    const hp3Kf = (s, card) => { let v = 0; if (card) card.members.forEach(i => { const lv = assistLv(s.team[i], 'kaifuku'); if (lv) v += num(aOf('kaifuku', 'v', lv)) * HP3_MUL; }); return v; }; // 体力のアシスト β3 の試し: 1体ずつ足す・上限なし(6体分)
    const withMax = (s, card, id) => { let v = 0; if (card) card.members.forEach(i => { const lv = assistLv(s.team[i], id); if (lv) v = Math.max(v, num(aOf(id, 'v', lv))); }); return v; };
    const FAME_FULL = 18000; // 「励」「賞金の勢い」が満タンになる賞金の合計(ヒーローズ・クラウンに出られる額 CUP_NEED.fameCrown)
    const fameFrac = (s) => clamp(num(s.fameTotal) / FAME_FULL, 0, 1);
    const SEASON_OF = Object.freeze({ haru: [3, 4, 5], natsu: [6, 7, 8], aki: [9, 10, 11], fuyu: [12, 1, 2] });
    // その子のいっしょ型の効き(能力の補正を除く)。助手・継承で、来ていない子の分を足すときに使う
    const assistPart = (m, k, loy) => r2(memberEffect(m, k, loy) - (m.bonus[k] || 0));
    // トレーニングLvの上乗せ: トレレベルアップ(来た子のいちばん大きい1つ)+ 逆境トレレベルアップ(ピークの外)
    const trainLvAdd = (s, card) => (card && card.kind === 'train' ? withMax(s, card, 'trainlv') + (withMax(s, card, 'gyakkyo') && peakInfo(s).state !== 'in' ? 1 : 0) : 0);
    const superMaxOf = (s) => SHUGYO.superMax + (s && Array.isArray(s.team) ? stayNum(s, 'chokyo') : 0);

    // 袋へ足す。詰め合わせ(gives を持つ物)は、入る時点で中身に開く(2026-11-18 社長: オイリーパックは開ける手間をなくし、持ちこんだ時点で中身を持っている扱い)。
    //   袋に詰め合わせそのものは入らないので、育成中に「開ける」ことは起きない。途中の育成の読み直し(restore)でも同じ関数で開く
    const addToBag = (bag, k, n) => { const it = ITEMS[k]; if (!it || !(n > 0)) return; if (it.gives) { for (const [gk, gv] of Object.entries(it.gives)) if (ITEMS[gk]) bag[gk] = num(bag[gk]) + n * gv; } else bag[k] = num(bag[k]) + n; };

    // 弟子のおすすめ(選ばなかったとき): 1位の得意が育てる子の得意上位3つにある子 → 能力の補正の合計が大きい子 → 編成の並び順
    const dscRank = (team, species) => { const top = aptTop3(species); return team.map((m, i) => ({ i, hit: top.includes(m.top[0]) ? 1 : 0, b: KEYS.reduce((t, k) => t + num(m.bonus && m.bonus[k]), 0) })).sort((p, q) => (q.hit - p.hit) || (q.b - p.b) || (p.i - q.i)).map(x => x.i); };
    const dscPick = (team, species, want) => (Number.isInteger(want) && want >= 0 && want < team.length ? want : (dscRank(team, species)[0] || 0));
    // ---- あつの弟子: Lv・イベント・二番弟子(r1205-043) ----
    const dscNext = (s, want) => { const d = dscOf(s); const ok = (i) => Number.isInteger(i) && i >= 0 && i < s.team.length && i !== d.i; return ok(want) ? want : dscRank(s.team, s.species).filter(ok)[0]; };
    const dscMile = (lv0, lv1, max) => DISCIPLE.miles.find(m => m <= max && lv0 < m && lv1 >= m) || 0;
    const dscEvMaybe = (s, who, lv0, lv1, out) => {
      if (s.dsEv) return; const max = who === 2 ? DISCIPLE.max2 : DISCIPLE.max; const mile = dscMile(lv0, lv1, max);
      if (!mile && rngOf(s.id, s.turn, `dsev${who}`)() >= DISCIPLE.ev) return;
      s.dsEv = { who, lv: lv1, mile }; out.dsEv = { ...s.dsEv };
    };
    const dscTrain = (s, card, out) => {
      const d = dscOf(s); if (!d) return;
      if (card.members.includes(d.i) && d.lv < DISCIPLE.max) { s.ds.lv = d.lv + 1; out.dsc = { who: 1, i: d.i, lv: s.ds.lv, add: s.ds.lv * DISCIPLE.per, max: s.ds.lv >= DISCIPLE.max }; dscEvMaybe(s, 1, d.lv, s.ds.lv, out); }
      if (d.d2 && card.members.includes(d.d2.i) && d.d2.lv < DISCIPLE.max2) { s.ds2.lv = d.d2.lv + 1; out.dsc2 = { who: 2, i: d.d2.i, lv: s.ds2.lv, add: s.ds2.lv * DISCIPLE.per, max: s.ds2.lv >= DISCIPLE.max2 }; dscEvMaybe(s, 2, d.d2.lv, s.ds2.lv, out); }
    };
    const dscGain = (s, gains, mult) => {
      if (!dscOf(s)) return;
      const tp = dscTech(s, 'pow'); if (tp) Object.keys(gains).forEach(k => { gains[k] *= 1 + tp * DSC_TECH.pow.gain; });
      const tw = dscTech(s, 'wise'); if (tw) { const low = KEYS.slice().sort((p, q) => s.stats[p] - s.stats[q])[0]; gains[low] = (gains[low] || 0) + mult * DSC_TECH.wise.spill * tw; }
    };
    // 選べる答え(節目で技の段がまだ上がるときだけ「任せてみる」)
    const dscChoices = (s) => { const e = s && s.dsEv; const d = dscOf(s); if (!e || !d) return []; const tk = e.who === 2 ? (d.d2 ? d.d2.tk : 0) : d.tk;
      return ['hard', 'praise', ...(e.mile && tk < DISCIPLE.tkMax ? ['trust'] : [])]; };
    const dscAutoPick = (s) => (dscChoices(s).includes('trust') ? 'trust' : 'praise');
    // 一番弟子が一人前なら二番弟子を迎える(まだなら)
    const dscGrad = (s, next) => { const d = dscOf(s); if (!d || d.lv < DISCIPLE.max || d.d2) return null; const i = dscNext(s, next); if (!Number.isInteger(i)) return null; s.ds2 = { i, lv: 0, tk: 0 }; return i; };
    const dscApply = (s, pick, next) => {
      const e = s.dsEv; const d = dscOf(s); if (!e || !d || !dscChoices(s).includes(pick)) return null;
      const tgt = e.who === 2 && d.d2 ? s.ds2 : s.ds; const max = e.who === 2 ? DISCIPLE.max2 : DISCIPLE.max; const i = tgt.i; const res = { pick, who: e.who, i, mile: e.mile };
      if (pick === 'hard') { const lv0 = dscI(tgt.lv, 0, max); tgt.lv = Math.min(max, lv0 + 1); s.hp = clamp(Math.round(s.hp - DISCIPLE.hardHp), 0, s.hpMax); res.lv = tgt.lv;
        const mm = dscMile(lv0, tgt.lv, max); if (mm) res.again = { who: e.who, lv: tgt.lv, mile: mm }; } // 鍛えて節目(3・6・10)に届いた: 節目のイベントを続けて起こす(前は二度と起きなかった・2026-12-22)
      if (pick === 'praise') { addBond(s, i, DISCIPLE.praiseBond); addStress(s, -DISCIPLE.praiseStress); }
      if (pick === 'trust') { tgt.tk = Math.min(DISCIPLE.tkMax, dscI(tgt.tk, 0, DISCIPLE.tkMax) + 1); res.tk = tgt.tk; res.tech = dscTechKey(s, i); }
      s.ds.ev = dscI(s.ds.ev, 0, 999) + 1; if (e.mile && e.who === 1) s.ds.m = Math.max(dscI(s.ds.m, 0, 99), e.mile);
      s.dsEv = res.again || null; const g = dscGrad(s, next); if (g !== null) res.ds2 = g;
      return res;
    };
    // 画面から: イベントの答えを選ぶ(next … 一番弟子が一人前のときの二番弟子。無ければおすすめ)
    const dscChoose = (s0, pick, next) => { const s = clone(s0); const r = dscApply(s, pick, next); return r ? { state: s, out: { ok: true, ...r } } : { state: s0, out: { ok: false } }; };

    // ---- はじめる ----
    const newRun = (o) => {
      const src = o && typeof o === 'object' ? o : {};
      const id = typeof src.id === 'string' && src.id ? src.id.slice(0, 64) : 'run';
      const species = speciesList.includes(src.species) ? src.species : (speciesList[0] || 'Mocchi');
      const aid = AIDS.includes(src.aid) ? src.aid : 'mua';
      const raw = Array.isArray(src.team) ? src.team.slice(0, TEAM_SIZE) : [];
      // 空いた枠はベースモン。育てる子と同じ種は避ける(育てる子自身が編成にいるように見え、自分との出来事が起きていた・2026-11-14)。途中の育成は team が6体そろっているので変わらない
      const fill = speciesList.filter(x => x !== species); let fi = 0;
      while (raw.length < TEAM_SIZE) { raw.push({ kind: 'base', species: fill.length ? fill[fi % fill.length] : species }); fi += 1; }
      // 計算とランキングは育成を始めた版に固定する。既存の相性の試しは β4 にしない。
      const rankBeta = src.rankBeta4 === true ? 4 : src.rankBeta3 === true ? 3 : 2;
      const afit = rankBeta === 4 || src.assistFit === true;
      const fit = afit ? { apt: aptTop3(species), rankBeta } : null;
      const team = raw.map(m => memberOf(m, fit));
      const typeIdx = Number.isInteger(src.type) ? clamp(src.type, 0, 5) : speciesType(species); // 種族の決まった型(くじはやめた・2026-11-14)
      // 合体で生まれたモンスターから始めるときは、合体で受け継いだ上乗せ込みの能力(保存枠の st)から始める(2026-11-14 社長・台帳 #6108)。無い・壊れているときは種族のはじめの値
      const stats = src.startSt && typeof src.startSt === 'object' ? normStats(src.startSt, species) : initStats(species);
      // 持ちこみ: carry = 始める前に使う物(3つまで)・bag = 育成中に使う物の数
      const carry = (Array.isArray(src.carry) ? src.carry : []).filter(k => ITEMS[k] && ITEMS[k].use === 'before').filter((k, i, a) => a.indexOf(k) === i).slice(0, CARRY_MAX);
      // うけつぎ草(うけつぐ魂): 編成から受け継ぐはじめの能力が2倍(2026-11-13 社長)
      const startMul = carry.some(k => ITEMS[k].good === 'uketsugu') ? GOOD.uketsugu.start : 1;
      const cap = capOfTeam(team, fit); // 能力の上限アップ(始めたときに決める)
      team.forEach(m => { stats[m.startAdd.stat] = clamp(stats[m.startAdd.stat] + m.startAdd.v * startMul, 0, cap[m.startAdd.stat]); });
      const aidLv = clamp(Math.round(num(src.aidBondLv, 1)), 1, 10);
      const bag = {}; let room = CARRY_MAX - carry.length;
      if (src.bag && typeof src.bag === 'object') for (const [k, v] of Object.entries(src.bag)) if (ITEMS[k] && ITEMS[k].use === 'during' && room > 0) { const n = clamp(Math.round(num(v)), 0, room); if (n > 0) { addToBag(bag, k, n); room -= n; } } // 詰め合わせは中身で入る(枠は詰め合わせ1つぶんのまま)
      const good = {}; let hpMax = HP_MAX0; let issaForce = false;
      carry.forEach(k => { const it = ITEMS[k]; if (it.good) good[it.good] = true; if (it.hpMax) hpMax = Math.min(HP_MAX_CAP, hpMax + it.hpMax); if (it.issaForce) issaForce = true; });
      const ty = stayLv(team, 'tairyoku'); if (ty) hpMax = Math.min(HP_MAX_CAP, hpMax + num(aOf('tairyoku', 'v', ty))); // 💪体力自慢
      const hn = stayLv(team, 'hitonatsu');
      const stayT = (id) => stayNumT(team, id);
      const sk = stayT('shoki'); if (sk) KEYS.forEach(k => { stats[k] = clamp(stats[k] + sk, 0, cap[k]); }); // 🌅初期ステータスアップ
      return {
        v: rankBeta === 4 ? VERSION : LEGACY_VERSION, rankBeta, id, species, aid, type: typeIdx, turn: 1, stats, cap, hpMax, hp: hpMax, stress: 0, carry, bag, good, issaForce, issaSure: false, itemTurn: 0,
        ama: LOYAL.start[0], fear: LOYAL.start[1], pol: polOfBond(LOYAL.start[0], LOYAL.start[1]), pp: 0, pop: 0, pts: 0, ptsLost: 0, lv: 1, xp: 0,
        team, bond: team.map(m => m.bond0), story: team.map(() => 0), aidBond: clamp(aidLv * BOND.aidPerLv + (hn ? aOf('hitonatsu', 'start', hn) : 0), 0, BOND.aidStartMax), // 途中の育成は restore が保存の aidBond で上書きするので変わらない
        ...(src.techPick && typeof src.techPick === 'object' ? { techPick: techPickNorm(src.techPick, species) } : {}),
        ...(afit ? { afit: 1 } : {}), // アシモンの効き方「相性(厳しめ)」(入のときだけ。切の育成には項目そのものが無い)
        ...(src.muaHalf === true ? { mh05: 1, amaHalf: 0 } : {}), // みゅあの褒め「甘えと恐れが0.5ずつ」β3 の試し(r1204-003・既定は切。入のときだけ印と端数を持つ。切の育成には項目そのものが無い)
        ...(src.hpAssist3 === true ? { hp3: 1 } : {}), // 体力のアシスト β3 の試し(既定は切。入のときだけ印を持つ)
        ...(src.aidSkill3 === true && AX3[aid] && aid !== 'atsu' ? { ax3: { e: 0, n: 0, c: '' } } : {}), // 助手の独自の仕組み β3 の試し(既定は切。みゅあ・ききの育成で入のときだけ持つ)
        ...(src.aidSkill2 === true && AID2[aid] ? { a2: { n: 0, c: '', v: 2 } } : {}), // ソラシド・きゅうこ・えるびんの独自の仕組み(既定は切。入のときだけ持つ)
        ...(src.season2 === true ? { sea: seaMax() } : {}), // 作り込んだ季節の行事(2026-12-31・始めるときの印が入のときだけ。切・古い育成には項目そのものが無く、行事は始めた時のまま)
        ...(src.uketsugu3 === true ? { uk3: 1 } : {}), // 「受け継ぐもの」β3 の試し(r1119-005・既定は切。入のときだけ印を持つ。切の育成には項目そのものが無い)
        ...(src.wish === true ? { wish: { cur: null, log: [] } } : {}), // 助手からのお願い(始めるときの印が入のときだけ。切・古い育成には項目そのものが無い)
        ...(src.atsuArrange3 === true && aid === 'atsu' ? { ar3: 1, arrN: 0, ds: { i: dscPick(team, species, src.disciple), lv: 0 } } : {}), // あつ流アレンジ・弟子(β3 の印の中・既定は切。あつの育成だけ)
        techs: startTechsRun(species), mastery: Object.fromEntries(startTechsRun(species).map(t => [t, 0])), masterySpent: {}, tickets: SHUGYO.ticket0 + stayT('ticket0'), shugyoUsed: {}, pity: 0, techMiss: {}, superLeft: SHUGYO.superMax + stayT('chokyo'), fame: 0, fameTotal: 0, fameV: FAME_V, beatEarned: 0, fourDone: false, elixir: null, fruit: null, popTurn: 0, mealReady: false, trainXp: {}, aidLv, astory: { ep: 0, path: null, done: false }, rivalMet: null, rivalMetId: null, ending: null, aptUp: [0, 0, 0, 0], aptLog: { quest: 0, cup: 0, event: 0 }, aptBase: aptBaseNorm(src.aptBase), awake: 0, awakeTurn: 0, aptAwake: [0, 0, 0, 0], omen: null,
        items: { sand: clamp(Math.round(num(src.items && src.items.sand)), 0, REMATCH.carry), rainbow: clamp(Math.round(num(src.items && src.items.rainbow)), 0, REMATCH.carry) }, rematchUsed: 0, wonBefore: Array.isArray(src.wonBefore) ? src.wonBefore.filter(k => typeof k === 'string').slice(0, WON_MAX) : [], wonNow: [], rivals: (Array.isArray(src.rivals) ? src.rivals : []).filter(RIVALS_OK0).slice(0, 8).map(normRival),
        cond: null, yosu: {}, hirameki: false, shBoost: false, idle: 0, issaMet: 0, issaWon: 0, issaDone: false,
        debutLoss: 0, debutWon: false, fameRank: 0, crowns: 0, titles: [], battle: null, over: null, last: null, acted: false, reacted: false,
        log: { train: 0, great: 0, ok: 0, fail: 0, sab: 0, rest: 0, play: 0, clinic: 0, cond: 0, events: 0, story: 0, lottery: 0, shugyo: 0, learned: 0, taught: 0, tagTurns: [0, 0, 0, 0], wins: 0, losses: 0, issa: [] },
        ...(src.rivalOne === true ? rv1New(src) : {}), // この育成のライバル(1人に決める・始めるときの印が入のときだけ)
      };
    };
    // この育成のライバル(2026-12-22 社長「同じ1人にする・強さとごほうびはいまのまま」)。候補から1人をくじで決めて印と勝ち負けを持つ。候補がいなければ何も付けない(今までどおり)
    const rv1New = (src) => {
      const list = (Array.isArray(src.rivals) ? src.rivals : []).filter(RIVALS_OK0).slice(0, 8).map(normRival); if (!list.length) return {};
      const x = list[Math.floor(rngOf(String(src.id), 'rv1')() * list.length)];
      return { rv1: { id: x.id, name: x.name, species: x.species, kind: x.kind, w: 0, l: 0, seen: 0 } };
    };
    const rv1Of = (s) => (s && s.rv1 && typeof s.rv1 === 'object' ? rivalByMark(s.rivals, s.rv1) : null);

    // ---- そのターンの集まり(決まった乱数: 育成の id + ターン) ----
    const cardKey = (kind, stat) => `${kind}:${stat}`;
    // 編成の1体が、得意の1〜3位のトレーニングへ来る確率(0〜1・gatherOf と同じ数え方)。選ぶ画面の表に使う(2026-11-14)
    const noneOf = (m) => Math.max(0, GATHER.none - num(m && m.none)) / 100; // 来ない率(はじめ15%)
    const gatherChanceOf = (m) => {
      const out = {}; if (!m || !Array.isArray(m.top)) return out;
      // 1位の得意へ来る確率(来ない率を除いた分 × 得意率)。2・3位はほかの能力と同じなので出さない(r1119-054)
      const fav = num(m.fav, GATHER.fav); const come = 1 - noneOf(m);
      if (m.top[0]) out[m.top[0]] = r2(come * fav);
      return out;
    };
    // ソラシド・えるびんの独自の仕組みで動く集まり(a2 の無い育成は cards をそのまま返す)。乱数は引かない
    const a2Gather = (s, cards) => {
      const a = a2Of(s); if (!a) return cards;
      const put = (c, i) => { if (!c.members.includes(i)) { c.members.push(i); c.members.sort((p, q) => p - q); } };
      if (s.aid === 'sorashido') a2Today(s).forEach(w => w.m.forEach(i => { Object.values(cards).forEach(c => { c.members = c.members.filter(x => x !== i); }); put(cards[cardKey('train', w.k)], i); }));
      if (s.aid === 'erubin') a2Guests(s).forEach(i => Object.values(cards).forEach(c => put(c, i))); // どのトレーニングを選んでもついてくる
      return cards;
    };
    // その日に来る予定(ソラシド)。1話 b「1か所だけ空けておく」: 大会・休みなどで会えなかった予定は、1ターンだけ後ろへずれる(late)
    const a2Today = (s) => { const a = a2Of(s); return a && s.aid === 'sorashido' && Array.isArray(a.w) ? a.w.filter(w => w.t === s.turn) : []; };
    // 次のトレーニングについてくる仲間(えるびん)
    const a2Guests = (s) => {
      const a = a2Of(s); if (!a || s.aid !== 'erubin') return [];
      const out = Number.isInteger(a.g) ? [a.g] : [];
      if (a.b === 1) s.team.map((_, i) => i).sort((x, y) => s.bond[y] - s.bond[x] || x - y).slice(0, AID2.erubin.big).forEach(i => { if (!out.includes(i)) out.push(i); });
      return out;
    };
    const gatherOf = (s) => {
      const rng = rngOf(s.id, s.turn, 'gather');
      const cards = {}; for (const k of KEYS) cards[cardKey('train', k)] = { kind: 'train', stat: k, members: [], aid: false };
      s.team.forEach((m, i) => {
        const x = rng(); const kind = 'train'; rng(); const y = rng(); // 2つ目の乱数は前の形(軽い/重い)の名残。並びを変えないため引くだけ
        // 来ない(🚪トレーニング出現率アップで下がる)→ 来たら得意率で1位の得意、それ以外はほかの5つへ均等(r1119-054)。乱数を引く数と順は前と同じ
        let stat = null; const noneP = noneOf(m);
        if (x >= noneP) { const z = (x - noneP) / Math.max(1e-9, 1 - noneP); if (z < m.fav) stat = m.top[0]; else { const others = KEYS.filter(k => k !== m.top[0]); stat = others[Math.floor(y * others.length)]; } }
        if (!stat && evMod(s, 'iki', i) && rngOf(s.id, s.turn, 'iki', i)() < evMod(s, 'iki', i)) stat = m.top[0]; // 🤝息ぴったり(並びを変えない別の乱数)
        if (stat) cards[cardKey(kind, stat)].members.push(i);
      });
      // 🧲集合率アップ(社長 2026-11-14「みんなが同じとこに集まりやすく」): くじのあと、いちばん多く集まった札にいない子が、それぞれ v% でそこへ移る。
      //   来なかった子は対象外。同じ数なら、その札の能力を得意(上位3つ)にしている子が多い札 → 能力の並び順。別の乱数で並び(記録・ランキングの再現)を変えない
      const gv = stayNum(s, 'shuugou');
      if (gv > 0) {
        const list = Object.values(cards); const fanOf = (c) => s.team.filter(m => m.top.includes(c.stat)).length;
        const big = list.slice().sort((p, q) => (q.members.length - p.members.length) || (fanOf(q) - fanOf(p)) || (KEYS.indexOf(p.stat) - KEYS.indexOf(q.stat)))[0];
        if (big && big.members.length > 0) {
          const gr = rngOf(s.id, s.turn, 'shuugou');
          list.forEach(c => { if (c === big) return; c.members = c.members.filter(i => { if (gr() < gv / 100) { big.members.push(i); return false; } return true; }); });
          big.members.sort((p, q) => p - q);
        }
      }
      if (rng() < GATHER.aidRate + stayNum(s, 'aidcome') / 100) { const all = Object.keys(cards); cards[all[Math.floor(rng() * all.length)]].aid = true; } // 🙋助手の出現率アップ
      return a2Gather(s, cards);
    };
    // その札の「足し算」と「タッグ」(ASSIST §4)
    const cardMult = (s, card) => {
      const loy = loyalOf(s); let add = 0; let tag = 0; const tags = [];
      card.members.forEach(i => { const m = s.team[i]; add += (memberEffect(m, card.stat, loy) + evMod(s, 'boost', i) + dscAdd(s, i) + dscMate(s, i)) / 100; if (s.bond[i] >= BOND.tag || dscTag(s, i)) { tag += tagPowerOf(m) / 100; tags.push(i); } });
      if (card.members.length >= GATHER.groupMin) add += (GATHER.groupAdd * 100 + withSum(s, card, 'ninzu')) / 100; // 👥トレ人数効果アップ
      if (card.kind === 'train' && card.members.length === 0 && dscOf(s)) add -= DISCIPLE.solo; // あつ: アシモンのいない札(ひとりの練習)は伸び −15%
      if (card.kind === 'train') {
        const hg = withSum(s, card, 'hagemi'); if (hg) add += hg * fameFrac(s) / 100; // 🏅トレ効果アップ・励
        const mo = monthOf(s.turn); Object.keys(SEASON_OF).forEach(id => { if (SEASON_OF[id].includes(mo)) add += withSum(s, card, id) / 100; }); // 🌸☀🍁⛄季節
        if (card.aid) {
          add += stayNum(s, 'aidtrain') / 100; // 🏋助手・鍛錬
          // 🔗助手・継承: 来ていない子のうち、いっしょ型がいちばん大きい1体の分
          let best = 0; s.team.forEach((m, i) => { if (!card.members.includes(i) && assistLv(m, 'aidkeisho')) best = capSum('aidkeisho') ? best + assistPart(m, card.stat, loy) : Math.max(best, assistPart(m, card.stat, loy)); }); // 足し合わせ(r1115-107)
          add += best / 100;
        }
      }
      // 合計の上限(アシストの表の CAP・r1115-104): 上で足した分のうち、効果ごと(組があれば組ごと)の上限を超えた分を引く。
      //   その子の補正の中に入っている効果(memberEffect の底力・後押し・能力別・忠誠度)と、組で分け合う効果(励・季節)をここで数える
      { const vOf = (m, id) => { const lv = assistLv(m, id); return lv ? num(aOf(id, 'v', lv)) : 0; }; const ms = card.members.map(i => s.team[i]);
        const got = {}; const put = (id, v) => { if (v > 0 && capOf(id) < Infinity) { const k = capKey(id); got[k] = got[k] || { v: 0, cap: capOf(id), solo: k === id }; got[k].v += v; } };
        ms.forEach(m => { put('sokoji', vOf(m, 'sokoji')); if (m.top[0] === card.stat) put('atooshi', vOf(m, 'atooshi')); put(`kun${card.stat}`, vOf(m, `kun${card.stat}`)); put('kizuna', vOf(m, 'kizuna') * clamp(num(loy), 0, 100) / 100); });
        if (card.kind === 'train') { if (capKey('hagemi') !== 'hagemi') put('hagemi', withSum(s, card, 'hagemi') * fameFrac(s)); const mo = monthOf(s.turn); Object.keys(SEASON_OF).forEach(id => { if (SEASON_OF[id].includes(mo) && capKey(id) !== id) put(id, withSum(s, card, id)); }); }
        Object.values(got).forEach(g => { add -= Math.max(0, g.v - g.cap) / 100; }); }
      if (card.aid && s.aidBond >= BOND.tag) { tag += TAG_POWER.aid / 100; tags.push('aid'); }
      const loyM = card.aid && card.kind === 'train' ? 1 + (loyalMult(loy) - 1) * (1 + stayNum(s, 'aidtrust') / 100) : loyalMult(loy); // 🤲助手・信頼
      return { add: r2(add), tag: r2(tag), tags, mult: r2((1 + add) * (1 + tag)), loyM: r2(loyM) };
    };

    // ---- 確率 ----
    const failRateOf = (s, card) => {
      const ratio = s.hpMax > 0 ? s.hp / s.hpMax : 0;
      let f = RATE.fail + (s.yosu.sabori ? RATE.saboriGuse : 0);
      if (ratio < RATE.failHpFrom) { const d = (RATE.failHpFrom - ratio) / RATE.failHpFrom; f += d * d * RATE.failHpTop; }
      let cut = 0; if (card) card.members.forEach(i => { const lv = assistLv(s.team[i], 'ochitsuki'); if (lv) cut += aOf('ochitsuki', 'v', lv) / 100; });
      f *= 1 - Math.min(capOf('ochitsuki', 80) / 100, cut); // 失敗率ダウンの合計の上限(アシストの表の CAP・r1115-104)
      if (card && dscTech(s, 'pow') > 0) f = 0; // あつの弟子の技「ど根性」: 失敗しない
      if (s.aid === 'dra') f *= 0.7;
      if (num(s.fear) >= 40) f *= RATE.failFearHi;
      if (card) f += evMod(s, 'fail', card.stat); // 出来事「好きなトレーニング」: そのトレーニングの失敗 −10%
      if (s.aid === 'kiki' && ax3Of(s)) f -= AX3.kiki.failCut; // ききの特色(β3): 失敗率 −5ポイント(下の clamp で 0% より下にしない)
      return clamp(f, 0, RATE.failCap);
    };
    // card があれば、いっしょに来た子の「見張り役」でサボりの率が減る(合わせて −80% まで)
    const cutOf = (s, card, id) => { let c = 0; if (card) card.members.forEach(i => { const lv = assistLv(s.team[i], id); if (lv) c += num(aOf(id, 'v', lv)) / 100; }); return Math.min(capOf(id, 80) / 100, c); }; // 見張り役・気晴らしの合計の上限(アシストの表の CAP・r1115-104)
    const sabRateOf = (s, card) => { const ev = evMod(s, 'sab'); const base = s.pol >= 0 ? ev : RATE.sab[-s.pol - 1] * (num(s.ama) >= 40 ? RATE.sabAmaHi : 1) + ev; return base * (1 - cutOf(s, card, 'miharu')); }; // ev = 出来事の 💤ねぼけ
    const greatRateOf = (s, card) => {
      let g = RATE.great + (loyalOf(s) >= 80 ? RATE.greatLoyal80 : 0) + (s.hirameki ? 0.10 : 0) + evMod(s, 'great');
      if (num(s.pol) < 0) g += RATE.greatPol[clamp(-Math.round(num(s.pol)), 1, 3) - 1]; // 甘い側は大成功しやすい(r1206-025)
      if (card) g += withSum(s, card, 'hirameki') / 100;
      if (card) g += dscTech(s, 'hit') * DSC_TECH.hit.great; // あつの弟子の技「狙いすまし」 // 上限はアシストの表の CAP(いまは無し)
      if (card) {
        g += withSum(s, card, 'ninkigreat') * clamp(num(s.pop), 0, 100) / 100 / 100; // 📣人気度効果大成功アップ
        g += withSum(s, card, 'challenge') * (Array.isArray(s.titles) ? s.titles.length : 0) / 100; // 🎖チャレンジ・幸運
        g += stayNum(s, 'ikioi') * fameFrac(s) / 100; // 💹賞金の勢い
        if (card.aid) g += stayNum(s, 'aidluck') / 100; // 🌈助手・幸運
      }
      return clamp(g, 0, 0.6);
    };

    // ---- そのターンの見通し(画面の札・試算の作戦が読む) ----
    const issaComes = (s) => {
      const p = periodOf(s.turn);
      const inWindow = (p.key === 'junior' && p.at >= 7) || p.key === 'middle' || p.key === 'pro';
      if (!inWindow || s.issaMet >= ISSA.maxMeet || s.cond || s.over) return false;
      if (s.issaForce && s.issaMet === 0) return true; // イッサ博士の研究ノート: 1度は必ず来る(来られる最初のターン)
      if (s.stress >= ISSA.stressNo) return false;
      return rngOf(s.id, s.turn, 'issa-meet')() < ISSA.rate + stayNum(s, 'mejirushi') / 100; // 🧪博士の目じるし
    };
    const issaRate = (s, key) => {
      const c = ISSA.choices[key]; if (!c || key === 'none') return 0;
      let d = 0;
      if (loyalOf(s) >= ISSA.upLoyal) d += ISSA.up;
      if (s.hp >= s.hpMax * ISSA.upHp) d += ISSA.up;
      if (s.issaMet >= 2) d += ISSA.upAgain;
      if (s.hp <= s.hpMax * ISSA.downHp) d += ISSA.downHpV;
      if (s.stress >= ISSA.downStress) d += ISSA.downStressV;
      d += evMod(s, 'issa'); // 🔥やる気満々 +5%・🌀ふてくされ −5%(EVENTS 4-⑥)
      d = clamp(d, -ISSA.band, ISSA.band);
      return clamp(c.p + d + stayNum(s, 'joshu') / 100, 0, ISSA.top); // 🔬博士の助手(幅の外で足す・上限 95% はそのまま)
    };
    // ---- 技を覚える(修行のくじ・連続イベントの伝授) ----
    const techById = (sp, id) => techsOf(sp).find(t => t.id === id) || null;
    // ---- 受け継いだ技(r1119-005・r1119-016 社長 A・β3 の試し): 育てる子の種の表に無い技も持てる ----
    //   どの種の技かは s.techFrom = { 技id: 種 }(新しい項目・無ければ持たない)。同じ id でも種で数が違う技があるので、元の種で引く。
    //   育てる子の種の表にある技は、いままでどおり自分の表で引く(techFrom の無い育成は今までと同じ技だけ)
    const techFromOf = (s, id) => { const f = s && s.techFrom && typeof s.techFrom === 'object' ? s.techFrom[id] : null; return typeof f === 'string' && techById(f, id) ? f : null; };
    const techOfRun = (s, id) => techById(s.species, id) || (techFromOf(s, id) ? techById(techFromOf(s, id), id) : null);
    const techsOfRun = (s) => (Array.isArray(s && s.techs) ? s.techs : []).map(id => techOfRun(s, id)).filter(Boolean);
    // ---- 技の升(ランク×間合い)の選び(2026-11-14 社長 r1114-128・131 → 2026-11-17 社長 方式Cで見直し) ----
    // 升 = `${ランク}-${間合い}`。1つの升に技が2つ以上ある所は、プレイヤーが「いま覚える候補にする1つ」を選ぶ。
    // 選んでいない技は候補に出ないが、選び直しはいつでもでき(覚えたあとでも)、もう片方も覚え直せる。前に覚えた技と熟練は残るので、同じ升の技を両方持てる。
    //   s.techPick = { 升: 技id }。項目が無い育成(古い保存・選ぶ画面を通らない育成)は絞らない(いままでどおり全部の技が候補)
    const techCellOf = (t) => `${techRank(t)}-${Math.min(...(Array.isArray(t && t.dist) && t.dist.length ? t.dist : [1]))}`;
    const techCells = (sp) => { const m = {}; techsOf(sp).forEach(t => { (m[techCellOf(t)] = m[techCellOf(t)] || []).push(t); }); return m; };
    // 選びの正規化: 2つ以上ある升だけ残し、無い・知らない技は並びの1つ目(既定は、はじめから覚えている技がその升にあればそれ。選びが保存されていればそちらを尊重)
    const techPickNorm = (raw, sp) => {
      const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; const out = {};
      Object.entries(techCells(sp)).forEach(([c, list]) => {
        if (list.length < 2) return;
        const st = list.find(t => t.learn && t.learn.start);
        const want = typeof src[c] === 'string' ? techCanon(src[c]) : '';
        out[c] = list.some(t => t.id === want) ? want : (st ? st.id : list[0].id);
      });
      return out;
    };
    // 升の選びを変えてよいか(2026-11-17 社長 方式C: 覚えたあとでも選び直せるので、ロックは無い。呼び出し元の形を保つため常に戻り値だけ残す)
    const techPickLocked = (s, c) => false;
    const setTechPick = (s, c, id) => {
      const list = techCells(s.species)[c]; if (!list || list.length < 2 || !list.some(t => t.id === id)) return false;
      s.techPick = { ...techPickNorm(s.techPick, s.species), [c]: id }; return true;
    };
    const canLearn = (s, t) => {
      if (!t || s.techs.includes(t.id) || s.techs.length >= TECH_MAX) return false;
      const L = t.learn || {}; if (L.start) return true;
      if (s.techPick && typeof s.techPick === 'object') { const pk = s.techPick[techCellOf(t)]; if (pk && pk !== t.id && techById(s.species, pk)) return false; } // 選んでいない技は候補に出ない(選び直せば出る)
      if (L.st && Object.entries(L.st).some(([k, v]) => num(s.stats[k]) < num(v))) return false;
      if (L.need && Object.entries(L.need).some(([id, v]) => num(s.mastery[id]) < num(v))) return false;
      return true;
    };
    // 技のランク(1〜5)。技表の rank が無ければ技の種類から
    const techRank = (t) => (t && Number.isInteger(t.rank) && t.rank >= 1 && t.rank <= 5 ? t.rank : (SHUGYO.roleRank[t && t.role] || 3));
    // 仕上がりの度合い q(0〜1)。course は行き先(時期の旬を見る。省くと時期は 0)
    const shugyoQ = (s, course) => {
      const Q = SHUGYO.q; const power = powerOf(s);
      const inSeason = course && SHUGYO.season[course] && SHUGYO.season[course].includes(monthOf(s.turn)) ? 1 : 0;
      return r2(clamp(Q.stat * clamp(power / Q.powerFull, 0, 1) + Q.loyal * clamp(loyalOf(s) / 100, 0, 1) + Q.pop * clamp(num(s.pop) / 100, 0, 1) + Q.season * inSeason, 0, 1));
    };
    const fruitMul = (s, k) => (s.fruit && s.fruit.turn === s.turn && s.fruit.stat === k ? FRUIT_MULT : 1);
    const elixirOn = (s, t) => Boolean(s.elixir && s.elixir.turn === s.turn && Array.isArray(t && t.dist) && t.dist.includes(s.elixir.d));
    const techMissOf = (s, id) => clamp(Math.round(num(s.techMiss && s.techMiss[id])), 0, 20);
    // 技の間合い適性による率の増減(%)。技の dist のうちいちばん高い適性の段で数える
    const techAptAdd = (s, t) => {
      const G = DIST_UP.grades; const gr = aptGradesOf(s); const ds = Array.isArray(t && t.dist) && t.dist.length ? t.dist : [1];
      const best = Math.max(...ds.map(d => G.indexOf(gr[d] != null ? gr[d] : SHUGYO.aptBase)));
      return (best - G.indexOf(SHUGYO.aptBase)) * SHUGYO.aptStep;
    };
    // 率が上がる条件(加点)。picks … 今選んでいる技の id(省くとその技だけ)。{ type, need, now, ok } の並び
    const techBoostConds = (s, t, picks) => {
      const list = SHUGYO.cond.byRank[clamp(techRank(t), 1, 5) - 1] || [];
      const ids = Array.isArray(picks) && picks.length ? picks : [t.id];
      const sum = ids.reduce((a, id) => { const x = techById(s.species, id); return a + (x ? techRank(x) : 0); }, 0);
      return list.map(([type, need]) => { const now = type === 'n' ? s.techs.length : type === 'pop' ? Math.round(num(s.pop)) : sum; return { type, need, now, ok: now >= need }; });
    };
    // 覚える率(0〜0.99)。o.course … 行き先 / o.super … 超修行
    const techRate = (s, t, o) => {
      const opt = o || {}; const k = techRank(t) - 1;
      const v = SHUGYO.rank.base[k] + shugyoQ(s, opt.course) * SHUGYO.rank.spread[k] + techMissOf(s, t.id) * SHUGYO.miss + (opt.super ? SHUGYO.superAdd : 0) + (elixirOn(s, t) ? ELIXIR_ADD : 0)
        + techBoostConds(s, t, opt.picks).filter(c => c.ok).length * SHUGYO.cond.add
        + techAptAdd(s, t)
        + (s.aid === 'dra' ? SHUGYO.draAdd : 0) + (s.good && s.good.shugyoGood ? GOOD.shugyoGood.techRate : 0) + evMod(s, 'tech') * 100 + (Array.isArray(s.team) ? stayNum(s, 'waza') : 0) + (s.aid === 'mua' && ax3Of(s) ? AX3.mua.tech : 0); // 📖技習得率アップ/みゅあ β3 の苦手: −5
      return clamp(v, 0, SHUGYO.rateTop) / 100;
    };
    const superLeft = (s) => clamp(Math.round(num(s && s.superLeft, superMaxOf(s))), 0, superMaxOf(s)); // 🌋超修行アップで回数が増える
    const learnable = (s, course) => techsOf(s.species).filter(t => canLearn(s, t)).map(t => ({ id: t.id, name: t.name, role: t.role, power: t.power, rank: techRank(t), miss: techMissOf(s, t.id), rate: r2(techRate(s, t, { course })), superRate: r2(techRate(s, t, { course, super: true })) }));
    // だれから教わった技か(2026-12-31 社長「技伝授とかもされたあととかわかるようになってる？」)。s.techBy = { 技id: { sp 種, nm 名前, cl 染色, t 教える側が見せた技 } }。
    //   足すだけの項目で、画面の印にしか使わない(計算・総合力・ランキングへ送る中身には入れない)。教わった事が無い育成と、前の版の育成は持たない
    const techByOf = (v) => { if (!v || typeof v !== 'object' || typeof v.sp !== 'string' || !techsOf(v.sp).length || v.sp.length > 24) return null; const cl = Array.isArray(v.cl) ? v.cl.slice(0, 6).map(c => (typeof c === 'string' && c.length <= 40 ? c : null)) : []; const t = typeof v.t === 'string' ? canonTechList([v.t])[0] : null; return { sp: v.sp, nm: typeof v.nm === 'string' ? v.nm.slice(0, 24) : '', ...(cl.some(Boolean) ? { cl } : {}), ...(t && techById(v.sp, t) ? { t } : {}) }; };
    const normTechBy = (raw, techs) => { if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !Array.isArray(techs)) return null; const o = {}; Object.entries(raw).slice(0, 64).forEach(([id, v]) => { const cid = canonTechList([id])[0], b = techByOf(v); if (cid && b && techs.includes(cid)) o[cid] = b; }); return Object.keys(o).length ? o : null; };
    // 教える側が見せる技: 同じ技を持っていればそれ、無ければ teachFrom が手本にした同じ役割の技
    const teachShown = (s, m, id) => { const role = (techById(s.species, id) || {}).role; return m.techs.slice().reverse().find(x => x === id || (techById(m.species, x) && techById(m.species, x).role === role)) || null; };
    const noteTeacher = (s, m, id) => { const b = techByOf({ sp: m.species, nm: m.name, cl: m.colors, t: teachShown(s, m, id) }); if (b) s.techBy = { ...(s.techBy && typeof s.techBy === 'object' ? s.techBy : {}), [id]: b }; };
    const learnTech = (s, id, from) => { s.techs.push(id); s.mastery[id] = 0; if (from && !techById(s.species, id) && techById(from, id)) s.techFrom = { ...(s.techFrom && typeof s.techFrom === 'object' ? s.techFrom : {}), [id]: from }; };
    // 修行で上がる決まった数値(①行き先の基礎 + ②編成の得意。③の倍率はかける前)。画面の見通しにも使う
    const shugyoFitOf = (s) => (s && s.afit === 1 ? { apt: aptTop3(s.species), rankBeta: s.rankBeta } : null);
    const shugyoGainOf = (s, course) => {
      const F = SHUGYO.fixed; const o = Object.fromEntries(KEYS.map(k => [k, 0])); const fit = shugyoFitOf(s);
      ((SHUGYO.courses[course] || SHUGYO.courses.fire).stages || []).forEach(pair => pair.forEach(k => { o[k] += F.base; }));
      KEYS.forEach(k => {
        const c = (s.team || []).map(m => { const i = (m && Array.isArray(m.top) ? m.top : []).indexOf(k); return i < 0 || !m.stats ? 0 : fitEff(num(m.stats[k]), k, fit) * (F.pct[i] || 0); }).filter(v => v > 0).sort((x, y) => y - x);
        let w = 1; c.forEach(v => { o[k] += v * w; w *= F.overlap; });
      });
      KEYS.forEach(k => { o[k] = Math.round(o[k] * 10) / 10; });
      return o;
    };
    // 修行の上がりの内訳(画面の演出用・2026-11-15 社長 r1115-060)。shugyoGainOf と同じ数え方で、能力ごとに
    //   { base: 行き先の基礎, team: [{ i: 編成の何番目, v: その子の分(重なりの 1/2 をかけた後), top: 得意の何位(0〜2) }] }
    const shugyoPartsOf = (s, course) => {
      const F = SHUGYO.fixed; const o = Object.fromEntries(KEYS.map(k => [k, { base: 0, team: [] }])); const fit = shugyoFitOf(s);
      ((SHUGYO.courses[course] || SHUGYO.courses.fire).stages || []).forEach(pair => pair.forEach(k => { o[k].base += F.base; }));
      KEYS.forEach(k => {
        const c = (s.team || []).map((m, i) => { const t = (m && Array.isArray(m.top) ? m.top : []).indexOf(k); return { i, top: t, v: t < 0 || !m.stats ? 0 : fitEff(num(m.stats[k]), k, fit) * (F.pct[t] || 0) }; }).filter(x => x.v > 0).sort((x, y) => y.v - x.v);
        let w = 1; c.forEach(x => { o[k].team.push({ i: x.i, top: x.top, v: x.v * w }); w *= F.overlap; });
      });
      return o;
    };
    // 内訳を実際に上がった数(gain)に合わせて整数で割る(倍率・超修行の2回分も比で配る。合計は gain と同じ)
    const shugyoPartsFit = (parts, gain) => {
      const out = {};
      Object.keys(gain || {}).forEach(k => {
        const p = parts[k]; const g = Math.round(num(gain[k])); if (!p || g <= 0) return;
        const raw = [{ src: 'course', v: p.base }, ...p.team.map(x => ({ src: 'team', i: x.i, top: x.top, v: x.v }))].filter(x => x.v > 0);
        const sum = raw.reduce((a, x) => a + x.v, 0); if (sum <= 0) return;
        let left = g; const rows = raw.map((x, j) => { const v = j === raw.length - 1 ? left : Math.min(left, Math.round(x.v / sum * g)); left -= v; return { ...x, v }; });
        out[k] = rows.filter(x => x.v > 0);
      });
      return out;
    };
    // 修行の倍率の内訳(画面の予告と結果の表示用)。act の shugyo と同じ読み方で、計算には使わない
    //   mulA = ③の倍率(ハチマキ × ⚔修行効果アップ)・mulB = 補正(📚技習得効果アップ × 🔮気合い)・mul = mulA × mulB(①+②にかかる合計)
    //   toku = 🗡修行特別効果アップ(倍率の前に足す分)。最終的な伸びは (①+② × mulB + toku) × mulA × (超修行なら 2)
    const shugyoMulOf = (s) => {
      const hachi = !!(s.good && s.good.shugyoGood);
      const assist = stayNum(s, 'shugyo');
      const waza = stayNum(s, 'wazakazu') * (s.techs || []).length;
      const kiai = !!s.shBoost;
      const toku = stayNum(s, 'shugyotoku');
      const mulA = (1 + (hachi ? GOOD.shugyoGood.shugyo : 0)) * (1 + assist / 100);
      const mulB = (1 + waza / 100) * (kiai ? 1.2 : 1);
      return { hachi, assist, waza, kiai, toku, mulA, mulB, mul: mulA * mulB };
    };
    const shugyoLeft = (s) => Math.max(0, num(s.tickets));
    // 修行で使う体力(超修行は2回分・🍃修行の体力消費ダウンを引いた後)。体力がこれより少ないと行けない(2026-11-15 社長 r1115-062)
    const shugyoHpOf = (s, sup) => Math.max(0, Math.round(SHUGYO.hp * RESULTS.ok.hp * (sup ? 2 : 1) * (1 - stayNum(s, 'shugyohp') / 100)));
    const shugyoHpShort = (s, sup) => Math.max(0, shugyoHpOf(s, sup) - Math.round(num(s.hp)));
    // 連続イベントの3話「受け継ぐもの」: その編成の子が持つ技を伝授する。育てる子の種がその技を持てないときは、
    // 育てる子の種の「同じ役割(小技・大技…)」の技を覚える。それも無ければ熟練 +10 と能力 中+
    const teachFrom = (s, m) => {
      const mine = techsOf(s.species);
      for (const id of m.techs.slice().reverse()) {
        const same = mine.find(t => t.id === id && !s.techs.includes(t.id));
        if (same && s.techs.length < TECH_MAX) return same.id;
        const src = techById(m.species, id); if (!src) continue;
        const alt = mine.find(t => t.role === src.role && !s.techs.includes(t.id));
        if (alt && s.techs.length < TECH_MAX) return alt.id;
      }
      return null;
    };
    // 「受け継ぐもの」β3 の試し(r1119-005 社長): 教える子の技そのものを覚える(同じ役割の別の技へは読み替えない)。
    //   教える技は持ち主が選んだ技(m.teachTech)。選んでいない・消えたときは、いちばん大きい技(段)で、同じなら最後に覚えた技。
    //   返す形: null(教える技が無い・技がいっぱい) / { id: null, why: 'known', want } / { id, from }(from は種の表に無い技のときの元の種)
    const teachSelf = (s, m) => {
      if (!m || m.kind === 'base' || !Array.isArray(m.techs) || s.techs.length >= TECH_MAX) return null;
      const mf = (id) => (m.techFrom && typeof m.techFrom[id] === 'string' && techById(m.techFrom[id], id) ? m.techFrom[id] : null);
      const own = (id) => techById(m.species, id) || (mf(id) ? techById(mf(id), id) : null);
      const list = m.techs.filter(id => typeof id === 'string' && own(id));
      const order = list.map((id, i) => ({ id, i, r: techRank(own(id)) })).sort((a, b) => b.r - a.r || b.i - a.i).map(x => x.id);
      const chosen = typeof m.teachTech === 'string' && list.includes(m.teachTech) ? m.teachTech : order[0];
      if (!chosen) return null;
      if (s.techs.includes(chosen)) return { id: null, why: 'known', want: chosen };
      return { id: chosen, from: techById(s.species, chosen) ? null : (techById(m.species, chosen) ? m.species : mf(chosen)) };
    };
    // 「受け継ぐもの」β3 の試しの起きる条件(r1119-005 (1)): その子の親密度100・助手の親密度80以上・この札でその子の友情タッグが起きた、のとき 50%
    const UK3 = Object.freeze({ bond: BOND.max, aidBond: 80, p: 0.5 });
    const uk3Gate = (s, card, i) => s.bond[i] >= UK3.bond && s.aidBond >= UK3.aidBond && Array.isArray(card.tags) && card.tags.includes(i);

    // トレーニング1回で入る経験(いまの経験 xp のとき)と、次の Lv までの回数。実行(act)と「あと◯回」が同じ式を見る(2026-12-26: あつの育成で「あと2回」と出て1回で上がっていた)
    const trainXpGain = (s, xp) => 1 + dscTech(s, 'eva') * DSC_TECH.eva.xp + (atsuT(s) && num(xp) > AX3.atsu.from ? AX3.atsu.xp : 0);
    const trainLvTimes = (s, xp0) => { const lv = trainLvOf(xp0); if (lv >= TRAIN_LV.max) return 0; let x = num(xp0); let n = 0; while (trainLvOf(x) <= lv && n < 99) { x += trainXpGain(s, x); n += 1; } return n; };
    // その子の友情タッグの強さ(%)= 段の分 + ⚡応援効果アップ。計算と表示が同じ数を見る
    const tagPowerOf = (m) => { const tp = assistLv(m, 'tagpow'); return num(m && m.tag) + (tp ? num(aOf('tagpow', 'v', tp)) : 0); };
    const peek = (s) => {
      const p = periodOf(s.turn);
      const cards = gatherOf(s);
      const view = {};
      for (const [key, c] of Object.entries(cards)) { const xp = num(s.trainXp && s.trainXp[key]); const lv = trainLvOf(xp); view[key] = { ...c, ...cardMult(s, c), fail: r2(failRateOf(s, c)), great: r2(greatRateOf(s, c)), sab: r2(sabRateOf(s, c)), lv, xp, next: lv >= TRAIN_LV.max ? 0 : TRAIN_LV.need[lv] - xp, nextN: trainLvTimes(s, xp) }; }
      const retry = s.debutLoss > 0 && !s.debutWon;
      const can = s.over ? [] : s.cond ? ['cond'] : retry ? ['retry'] : ['train', 'rest', 'play'].concat(cupsOf(s).some(c => c.entry.ok) ? ['cup'] : [], shugyoLeft(s) > 0 && !shugyoHpShort(s, false) ? ['shugyo'] : [], s.yosu.sabori || s.yosu.utsu ? ['clinic'] : []);
      return { turn: s.turn, period: p, toEnd: TOTAL_TURNS - s.turn + 1, cards: view, sab: r2(sabRateOf(s)), can, shugyo: { left: shugyoLeft(s), tickets: s.tickets, techs: learnable(s), superLeft: superLeft(s), hp: shugyoHpOf(s, false), superHp: shugyoHpOf(s, true), short: shugyoHpShort(s, false), superShort: shugyoHpShort(s, true) }, cups: cupsOf(s), issa: !s.acted ? false : (!s.issaDone && issaComes(s)), story: s.acted ? null : storyDue(s), retry, cond: s.cond };
    };

    // ---- 伸び(ASSIST §4 の1本の式) ----
    // ---- 成長のピークの区間(r1115-053 社長): どの型も最長4ターン(持続だけ6ターン)。普通はミドル期の中(20〜23) ----
    //   型の順は C.GROW_TYPES と同じ: 超早熟・早熟・普通・晩成・超晩成・持続。数は「ターン」(両端を含む)
    //   助手ライフのマスモンの peakOf(56-assistant-life-masmon-calc.jsx)は変えない。モンサクだけ、この表を使う
    const PEAK_WIN = Object.freeze([[8, 11], [14, 17], [20, 23], [31, 34], [38, 41], [20, 25]]);
    const peakOfSuc = (type) => { const i = clamp(Math.round(num(type, 2)), 0, PEAK_WIN.length - 1); const w = PEAK_WIN[i]; return { from: (w[0] - 1) / TOTAL_TURNS, to: w[1] / TOTAL_TURNS, mult: C.peakOf(type).mult }; };
    // 伸びの山もピークに合わせて狭める(r1115-053): その型のいちばん高い段は、ピークのターンだけ。ピークの外は、その型の次に高い段まで下げる
    const PEAK_LO_STEADY = 1.12; // 持続はピークが6ターンだけ。山を減らしすぎないよう、外の段を 1.1 でなく 1.12 にする(社長 OK 2026-11-15 r1115-053)
    const PEAK_SHOULDER = (() => { const o = []; for (let ty = 0; ty < PEAK_WIN.length; ty++) { const c = C.typeOf(ty).c; const top = Math.max(...c); const lo = Math.max(...c.filter((v) => v < top)); o.push({ top, lo: ty === 5 ? PEAK_LO_STEADY : lo }); } return o; })();
    const ageOf = (s) => {
      let a = C.ageMult(s.type, (s.turn - 1) / TOTAL_TURNS);
      { const ty = clamp(Math.round(num(s.type, 2)), 0, PEAK_WIN.length - 1); const sh = PEAK_SHOULDER[ty]; const w = PEAK_WIN[ty]; if (a === sh.top && !(s.turn >= w[0] && s.turn <= w[1])) a = sh.lo; }
      const pk = s && Array.isArray(s.team) ? stayNum(s, 'peak') : 0; if (!pk) return a; // 📈ピークターンアップ: ピークのあとも pk ターン、ピークの終わりの伸び
      const T = peakTurnsOf(s); if (!T.length) return a; const to = T[T.length - 1];
      return s.turn > to && s.turn <= to + pk ? Math.max(a, C.ageMult(s.type, (to - 1) / TOTAL_TURNS)) : a;
    };
    const unitOf = (s, k) => BASE.light * aptMult(s.species, k) * ageOf(s); // 「軽いトレーニング1回ぶん」
    const addStat = (s, k, v) => { s.stats[k] = clamp(Math.round(s.stats[k] + v), 0, statCapOf(s, k)); };
    // ---- 育成方針は甘え度と恐れ度の差で決まる(r1115-059 社長): 差 = 甘え度 − 恐れ度。差の大きさ 0〜4 = 普通 / 5〜10 = 甘い・厳しい / 11〜15 = 溺愛・スパルタ / 16〜 = 超溺愛・超スパルタ ----
    //   甘え度が多いほど甘い側(pol がマイナス)・恐れ度が多いほどスパルタ側(pol がプラス)。ほめる・しかるの点(s.pp)では動かさない(保存の pp は読めるまま残す)
    const POL_BANDS = Object.freeze([5, 11, 16]); // 差の大きさがこれ以上で 1段・2段・3段
    const polOfBond = (ama, fear) => { const d = num(ama) - num(fear); const m = Math.abs(d); const k = m >= POL_BANDS[2] ? 3 : m >= POL_BANDS[1] ? 2 : m >= POL_BANDS[0] ? 1 : 0; return d > 0 ? -k : k; };
    const syncPol = (s) => { s.pol = polOfBond(s.ama, s.fear); return s; };
    // 甘え度・恐れ度が「何で動いたか」の短い記録(r1119-019・2026-11-20 社長「何で上がったか分からない」)。数値の決まりは変えない。
    //   s.lw = [{ t: ターン, w: 理由の名前, a: 甘え度の増え, f: 恐れ度の増え }](新しい項目・最後の LW_MAX 件だけ。無い古い育成は空のまま読む)
    const LW_MAX = 8;
    const noteLoyal = (s, why, a0, f0) => {
      const a = num(s.ama) - num(a0); const f = num(s.fear) - num(f0); if (!a && !f) return;
      const l = Array.isArray(s.lw) ? s.lw.filter(x => x && typeof x === 'object').slice(-(LW_MAX - 1)) : [];
      l.push({ t: num(s.turn), w: String(why || 'other').slice(0, 16), a, f }); s.lw = l;
    };
    const addLoyal = (s, ama, fear, why) => {
      if (s.yosu.utsu) return; // うつ病のあいだ忠誠度(甘え度・恐れ度)は動かない(台帳 2026-11-12)
      const i = clamp(s.pol, -3, 3) + 3; const a0 = s.ama; const f0 = s.fear;
      // 甘え度・恐れ度は下げない(社長 2026-11-14): 負の値は0として数える
      s.ama = clamp(Math.round(num(s.ama) + (ama > 0 ? ama * POL_AMA[i] : 0)), 0, LOYAL.half);
      s.fear = clamp(Math.round(num(s.fear) + (fear > 0 ? fear * POL_FEAR[i] : 0)), 0, LOYAL.half);
      syncPol(s); noteLoyal(s, why, a0, f0);
    };
    const addXp = (s, x) => { s.xp += x; while (s.lv < LV_MAX && s.xp >= XP.need(s.lv)) { s.xp -= XP.need(s.lv); s.lv += 1; } };
    const recover = (s, frac) => { s.hp = clamp(Math.round(s.hp + s.hpMax * frac), 0, s.hpMax); };
    const addStress = (s, v) => { s.stress = clamp(Math.round(s.stress + v), 0, 100); };
    const addBond = (s, i, v) => {
      const mult = v > 0 ? (aOf('hitonatsu', 'v', stayLv(s.team, 'hitonatsu')) || 1) * (s.good && s.good.star ? GOOD.star.bond : 1) : 1;
      if (i === 'aid') s.aidBond = clamp(Math.round(s.aidBond + v * mult), 0, BOND.max); else s.bond[i] = clamp(Math.round(s.bond[i] + v * mult), 0, BOND.max);
    };

    // ---- 血統ごとの編成の子のお話(r1209-001 ①)。公開の印は外(deps.linEv)が持つ。無い・偽なら今の共通の効果 ----
    const linEvOn = () => { try { return !!(deps && typeof deps.linEv === 'function' && deps.linEv()); } catch (e) { return false; } };
    const linOf = (m) => { const L = (deps && deps.lineage) || {}; const l = m && L[m.species]; return l && LIN_EV[l.main] ? l.main : null; };
    const linSnap = (s) => ({ st: { ...s.stats }, apt: aptGradesOf(s), pop: num(s.pop), loy: loyalOf(s) });
    const linDiff = (s, x) => {
      const ups = {}; KEYS.forEach(k => { const d = Math.round(s.stats[k] - x.st[k]); if (d) ups[k] = d; });
      const g = aptGradesOf(s); const apt = [0, 1, 2, 3].filter(d => g[d] !== x.apt[d]).map(d => ({ dist: d, from: x.apt[d], grade: g[d] }));
      const o = { ups }; if (apt.length) o.apt = apt; if (num(s.pop) !== x.pop) o.pop = Math.round(num(s.pop) - x.pop); if (loyalOf(s) !== x.loy) o.loy = Math.round(loyalOf(s) - x.loy);
      if (s.linOut) { Object.assign(o, s.linOut); delete s.linOut; }
      return o;
    };
    const linApply = (s, ln, ep, who, mul = 1) => { // mul … その3の能力アップに掛ける伝授の倍率(持ち物「受け継ぐもの」の値打ちを今までどおりに・ミハリ #9365)
      const fx = LIN_EV[ln] && LIN_EV[ln][ep]; if (!fx) return;
      const lo = {};
      for (const [op, a, b] of fx) {
        if (op === 'st' && KEYS.includes(a)) addStat(s, a, unitOf(s, a) * num(b) * mul);
        else if (op === 'all') KEYS.forEach(k => addStat(s, k, unitOf(s, k) * num(a) * mul));
        else if (op === 'rand') { const k = KEYS[Math.floor(rngOf(s.id, s.turn, 'linrand')() * KEYS.length)]; addStat(s, k, unitOf(s, k) * num(a) * mul); }
        else if (op === 'hp') s.hp = clamp(Math.round(s.hp + num(a)), 0, s.hpMax);
        else if (op === 'str') addStress(s, num(a));
        else if (op === 'loy') addLoyalRaw(s, Math.ceil(num(a) / 2), Math.floor(num(a) / 2), 'lineage');
        else if (op === 'pop') s.pop = clamp(num(s.pop) + num(a), 0, 100);
        else if (op === 'mas') { (s.techs || []).forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + num(a), 0, 100); }); lo.mas = num(a); }
        else if (op === 'buff') { if (EV && typeof EV.buff === 'function') { EV.buff(s, a, { cheer: who }); (lo.buffs = lo.buffs || []).push(a); } }
        else if (op === 'apt') {
          for (let n = 0; n < num(b); n++) {
            const G = DIST_UP.grades; const g = aptGradesOf(s);
            const d = Number.isInteger(a) ? a : [0, 1, 2, 3].slice().sort((x, y) => (a === 'low' ? G.indexOf(g[x]) - G.indexOf(g[y]) : G.indexOf(g[y]) - G.indexOf(g[x])) || x - y)[0];
            if (!addAptUp(s, d, 'lin')) { const k = LIN_APT_STAT[d]; addStat(s, k, unitOf(s, k)); lo.aptFull = (lo.aptFull || 0) + 1; }
          }
        }
      }
      if (Object.keys(lo).length) s.linOut = lo; // 画面へ渡すだけ(linDiff が取り出して消す・保存には残さない)
    };

    // 編成の子とのトレーニングイベント(1ターン1回まで・50%)。試算は1つ目の選択肢を選ぶ
    const trainEvent = (s, card, rng, out) => {
      if (!card.members.length || rng() >= BOND.eventRate + (s.good && s.good.eventMaker ? GOOD.eventMaker.eventRate : 0) + stayNum(s, 'yobimizu') / 100) return; // 💬出来事の呼び水
      // 話を進められる子を先に
      const cand = card.members.slice().sort((a, b) => s.story[a] - s.story[b]);
      const i = cand.find(j => s.story[j] < 3) !== undefined ? cand.find(j => s.story[j] < 3) : cand[0];
      const m = s.team[i]; const fk = m.top[0];
      const ep = s.story[i]; const st = STORY[ep];
      s.log.events += 1; s.tevAt = s.turn; // 編成の子のイベントが出たターン(このターンはトレーニングのあとのランダムの出来事を出さない。r1119-009)
      // 画面で「実際に動いた数」を出すため、前の値を覚えておく(出来事の外へ d として渡すだけ・保存の形は変えない)
      const b0 = { st: s.stats[fk], bond: s.bond[i], hp: s.hp, stress: s.stress };
      const ln = linEvOn() ? linOf(m) : null; const lx = ln ? linSnap(s) : null; // 血統ごとのお話(r1209-001 ①)
      const dOf = () => ({ stat: fk, up: Math.round(s.stats[fk] - b0.st), bondFrom: b0.bond, bondTo: s.bond[i], bond: Math.round(s.bond[i] - b0.bond), hp: Math.round(s.hp - b0.hp), stress: Math.round(s.stress - b0.stress), ...(lx ? linDiff(s, lx) : {}) });
      const uk = s.uk3 === 1 && ep === 2; // 「受け継ぐもの」β3 の試し(切の育成は下の今までの条件だけを通る)
      if (st && (uk ? uk3Gate(s, card, i) && rng() < Math.min(1, UK3.p + (s.good && s.good.uketsugu ? GOOD.uketsugu.story : 0)) : s.bond[i] >= st.need && rng() < Math.min(1, st.p + (s.good && s.good.uketsugu && ep > 0 ? GOOD.uketsugu.story : 0)))) {
        s.story[i] = ep + 1; s.log.story += 1; addBond(s, i, st.bond);
        if (ln && ep < 2) linApply(s, ln, ep, i);
        else if (ep === 0) addStat(s, fk, unitOf(s, fk) * 0.5);
        else if (ep === 1) { addStat(s, fk, unitOf(s, fk)); s.hp = clamp(s.hp - 10, 0, s.hpMax); }
        else { // 技の伝授(社長 2026-11-12: 技を覚える道は修行と、編成の子の連続イベントの2つ)
          if (uk) { // β3 の試し: 教える子の技そのもの。覚えられないときは熟練+10(ベースモンも r1119-003 のとおり熟練+10)。覚えられなかったわけを画面へ
            const tk = teachSelf(s, m);
            out.teach = { from: m.species, id: tk && tk.id ? tk.id : null, want: tk ? (tk.id || tk.want) : null, why: m.kind === 'base' ? 'base' : s.techs.length >= TECH_MAX ? 'full' : tk && tk.why ? tk.why : tk ? null : 'none' };
            if (tk && tk.id) { learnTech(s, tk.id, tk.from); noteTeacher(s, m, tk.id); s.log.taught += 1; out.taught = tk.id; } else s.techs.forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + 10, 0, 100); });
          } else {
          const tid = m.kind === 'base' ? null : teachFrom(s, m);
          if (tid) { learnTech(s, tid); noteTeacher(s, m, tid); s.log.taught += 1; out.taught = tid; } else s.techs.forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + 10, 0, 100); });
          }
          if (ln) linApply(s, ln, 2, i, s.good && s.good.uketsugu ? GOOD.uketsugu.teach : 1); else addStat(s, fk, unitOf(s, fk) * (s.good && s.good.uketsugu ? GOOD.uketsugu.teach : 1));
        }
        out.event = { who: i, story: ep + 1, d: dOf(), ...(ln ? { lin: ln } : {}) };
        return;
      }
      s.log.lottery += 1;
      let x = rng(); let pick = LOTTERY[LOTTERY.length - 1].key; for (const l of LOTTERY) { if (x < l.p) { pick = l.key; break; } x -= l.p; }
      if (pick === 'self') { addStat(s, fk, unitOf(s, fk) * 0.5); addBond(s, i, 5); }
      else if (pick === 'rest') s.hp = clamp(s.hp + 10, 0, s.hpMax);
      else if (pick === 'talk') { addStress(s, -10); addBond(s, i, 5); }
      else if (pick === 'tip') s.hirameki = true;
      else addBond(s, i, 10);
      out.event = { who: i, lottery: pick, d: dOf() };
    };

    const condRoll = (s, rng, kind) => {
      // けが(体力が少ないときのトレーニング)・病気(ストレス)・家出(忠誠が低くストレスが高い)
      const ratio = s.hp / s.hpMax; const soft = (s.aid === 'sorashido' ? COND.sorashido : 1) * (1 - Math.min(0.8, stayNum(s, 'genki') / 100)); // 🍀元気のお守り
      if (kind === 'train' && ratio < COND.injLowHp && rng() < COND.injTrain * soft * (EV ? EV.mod(s, 'inj') : 1)) {
        let len = rng() < 0.5 ? COND.injLen[0] : COND.injLen[1]; if (s.aid === 'erubin') len = Math.max(1, len - 1);
        return { kind: 'injury', left: len };
      }
      if (s.stress >= COND.illStress && rng() < COND.illRate * soft) return { kind: 'ill', left: COND.illLen };
      if (loyalOf(s) < COND.awayLoyal && s.stress >= COND.awayStress && rng() < COND.awayRate * (1 - Math.min(0.8, stayNum(s, 'genki') / 100))) { addLoyal(s, COND.awayAma, COND.awayFear, 'away'); return { kind: 'away', left: COND.awayLen }; }
      return null;
    };

    // ---- ソラシド・きゅうこ・えるびんの独自の仕組み(AID2・既定は切。a2 を持つ育成だけ) ----
    // そのトレーニングにかかる分(a2 の無い育成は全部 1・0)
    const A2_NONE = Object.freeze({ mul: 1, add: 0, great: 0, hp: 0, sure: false, calm: false, kind: null });
    const a2Mul = (s, stat) => {
      const a = a2Of(s); if (!a) return A2_NONE;
      const T = AID2[s.aid];
      if (s.aid === 'sorashido' && a2Today(s).some(w => w.k === stat)) return { ...A2_NONE, kind: 'day', mul: 1 + (a2Pick(s, 1) === 'a' ? T.gain1a : T.gain), great: a2Pick(s, 2) === 'b' ? T.great2b : 0, hp: a2Pick(s, 2) === 'a' ? T.hp2a : 0, sure: a2Pick(s, 3) === 'b' };
      if (s.aid === 'kyuko' && a2BetOn(s, stat)) return { ...A2_NONE, kind: 'bet', mul: a2Pick(s, 1) === 'a' ? T.gain1a : T.gain, add: a2Pick(s, 2) === 'b' ? T.add2b : T.add, sure: a2Pick(s, 3) === 'b', calm: a2Pick(s, 1) === 'b' };
      return A2_NONE;
    };
    const a2BetOn = (s, stat) => { const a = a2Of(s); return !!(a && s.aid === 'kyuko' && a.l && a.l.b === s.turn && a.l.k === stat); };
    const a2Free = (s) => !s.over && !s.battle && !s.acted;
    // えるびん: 駆けつける子(恩のある子の、いちばん前)。いなければ null
    const a2Rescue = (s) => { const a = a2Of(s); if (!a || s.aid !== 'erubin' || !Array.isArray(a.f) || !a.f.length) return null; return a.f.shift(); };
    const a2AfterTrain = (s, stat, res, card, out) => {
      const a = a2Of(s); if (!a) return;
      if (s.aid === 'sorashido' && a2Today(s).some(w => w.k === stat)) { a.n = Math.min(99, num(a.n) + 1); out.a2 = { kind: 'day' }; if (a2Pick(s, 3) === 'a') { const asked = [].concat(...a2Today(s).map(w => w.m)); card.members.filter(i => !asked.includes(i)).forEach(i => { s.bond[i] = clamp(s.bond[i] + AID2.sorashido.bond3a, 0, BOND.max); }); } a.w = a.w.filter(w => w.t !== s.turn); }
      if (s.aid === 'kyuko' && a2BetOn(s, stat)) { a.n = Math.min(99, num(a.n) + 1); a.l.b = null; a.l.done = 1; out.a2 = { kind: 'bet', ok: res === 'ok' || res === 'great' }; if (a2Pick(s, 3) === 'a') card.members.forEach(i => { s.bond[i] = clamp(s.bond[i] + AID2.kyuko.bond3a, 0, BOND.max); }); }
      if (s.aid === 'erubin' && (Number.isInteger(a.g) || a.b === 1)) { const who = a2Guests(s); out.a2 = { kind: a.b === 1 ? 'all' : 'follow', who }; if (a.b === 1 && a2Pick(s, 3) === 'a') who.forEach(i => { s.bond[i] = clamp(s.bond[i] + AID2.erubin.allBond3a, 0, BOND.max); }); a.b = 0; a.g = null; }
    };
    // ソラシド: いま予定を書けるか。{ ok, days: [書けるターン], max, next: 次に書けるターン, list: 残っている予定 }
    const a2Plan = (s) => {
      const a = a2Of(s); if (!a || s.aid !== 'sorashido') return null; const T = AID2.sorashido;
      const next = Number.isInteger(a.st) ? a.st + T.every : 1; const days = [];
      for (let t = s.turn + 1; t < s.turn + T.every && t <= TOTAL_TURNS; t++) days.push(t);
      return { ok: a2Free(s) && s.turn >= next && days.length > 0, days, max: T.max, next, list: (Array.isArray(a.w) ? a.w : []).filter(w => w.t >= s.turn).map(w => ({ t: w.t, k: w.k, m: w.m.slice() })) };
    };
    // 予定を書く。list = [{ t, k, m: [編成の番号] }]。合わせて max 体まで・同じ子は1回だけ・1日に1つのトレーニング
    const a2Write = (s0, list) => {
      const p = a2Plan(s0); if (!p || !p.ok) return { state: s0, out: { ok: false, why: 'no-plan' } };
      const rows = (Array.isArray(list) ? list : []).map(w => ({ t: w && w.t, k: w && w.k, m: w && Array.isArray(w.m) ? w.m.slice() : [] })).filter(w => w.m.length);
      const all = [].concat(...rows.map(w => w.m));
      const bad = !rows.length || all.length > p.max || new Set(all).size !== all.length || new Set(rows.map(w => w.t)).size !== rows.length
        || rows.some(w => !p.days.includes(w.t) || !KEYS.includes(w.k)) || all.some(i => !Number.isInteger(i) || i < 0 || i >= s0.team.length);
      if (bad) return { state: s0, out: { ok: false, why: 'bad-plan' } };
      const s = clone(s0); s.a2.w = rows.sort((x, y) => x.t - y.t); s.a2.st = s.turn;
      return { state: s, out: { ok: true, list: clone(s.a2.w) } };
    };
    // きゅうこ: 先読みが使えるか・見えている集まり。見えるのは使ったターンから ahead ターン
    const a2See = (s) => {
      const a = a2Of(s); if (!a || s.aid !== 'kyuko') return null; const T = AID2.kyuko; const p = periodOf(s.turn);
      const on = !!(a.l && s.turn < a.l.t + T.ahead); const boards = [];
      if (on) for (let t = s.turn; t < a.l.t + T.ahead && t <= TOTAL_TURNS; t++) { const c = gatherOf({ ...s, turn: t }); boards.push({ t, cards: Object.fromEntries(KEYS.map(k => [k, c[cardKey('train', k)].members.slice()])) }); }
      return { ok: a2Free(s) && a.p !== p.key && p.left >= T.ahead, used: a.p === p.key, on, boards, bet: on && Number.isInteger(a.l.b) && a.l.b >= s.turn ? { t: a.l.b, k: a.l.k } : null }; // 過ぎた勝負の日は出さない(先読みの間は決め直せる)
    };
    const a2Look = (s0) => {
      const v = a2See(s0); if (!v || !v.ok) return { state: s0, out: { ok: false, why: 'no-look' } };
      const s = clone(s0); s.a2.p = periodOf(s.turn).key; s.a2.l = { t: s.turn, b: null, k: null }; if (a2Pick(s, 2) === 'a') addStress(s, AID2.kyuko.stress2a);
      return { state: s, out: { ...a2See(s), ok: true } };
    };
    // 勝負の日とトレーニングを決める(その日が来るまでは決め直せる)
    const a2Bet = (s0, t, k) => {
      const v = a2See(s0); const a = a2Of(s0);
      if (!v || !v.on || !a2Free(s0) || !v.boards.some(b => b.t === t) || !KEYS.includes(k) || (a.l.done === 1)) return { state: s0, out: { ok: false, why: 'no-bet' } };
      const s = clone(s0); s.a2.l.b = t; s.a2.l.k = k; return { state: s, out: { ok: true, t, k } };
    };
    // えるびん: 困っている仲間(その日だけ)。{ i, kind, ok, hp }。いなければ null。順番は育成ごとに決まった乱数
    const a2Trouble = (s) => {
      const a = a2Of(s); if (!a || s.aid !== 'erubin' || !a2Free(s) || s.cond || s.turn % AID2.erubin.every !== 0 || a.u === s.turn) return null; const T = AID2.erubin;
      const h = Array.isArray(a.h) ? a.h : []; const left = s.team.map((_, i) => i).filter(i => !h.includes(i)); if (!left.length) return null;
      const rng = rngOf(s.id, s.turn, 'trouble'); const i = left[Math.floor(rng() * left.length)]; const hp = a2Pick(s, 1) === 'b' ? T.hp1b : T.hp;
      return { i, kind: T.kinds[Math.floor(rng() * T.kinds.length)], hp, ok: s.hp >= Math.max(T.hpMin, hp + 1), helped: h.length };
    };
    const a2Help = (s0) => {
      const q = a2Trouble(s0); if (!q || !q.ok) return { state: s0, out: { ok: false, why: q ? 'hp' : 'no-trouble' } };
      const s = clone(s0); const a = s.a2; const T = AID2.erubin; const k = s.team[q.i].top[0]; const b0 = s.bond[q.i]; const v0 = s.stats[k];
      s.hp = clamp(s.hp - q.hp, 0, s.hpMax); s.bond[q.i] = clamp(s.bond[q.i] + (a2Pick(s, 3) === 'b' ? T.bond3b : T.bond), 0, BOND.max);
      addStat(s, k, a2Pick(s, 1) === 'a' ? T.gift1a : T.gift);
      if (a2Pick(s, 2) === 'a') addLoyalRaw(s, T.loyal2a, T.loyal2a, 'story'); if (a2Pick(s, 2) === 'b') addStress(s, T.stress2b);
      a.h = (Array.isArray(a.h) ? a.h : []).concat(q.i); a.f = (Array.isArray(a.f) ? a.f : []).filter(i => i !== q.i).concat(q.i); a.g = q.i; a.u = s.turn; a.n = Math.min(99, num(a.n) + 1);
      let all = false; if (a.h.length >= s.team.length) { all = num(a.d) === 0; if (all) { a.b = 1; a.d = 1; } a.h = []; }
      return { state: s, out: { ok: true, i: q.i, kind: q.kind, hp: q.hp, bond: s.bond[q.i] - b0, stat: k, up: s.stats[k] - v0, all } };
    };
    // ターンの終わり: 会えなかった予定・過ぎた先読みを片づける
    const a2End = (s) => {
      const a = a2Of(s); if (!a) return;
      if (s.aid === 'sorashido' && Array.isArray(a.w)) { const miss = a.w.filter(w => w.t === s.turn && !w.late); a.w = a.w.filter(w => w.t > s.turn); if (miss.length && a2Pick(s, 1) === 'b') miss.forEach(w => { if (!a.w.some(x => x.t === s.turn + 1) && s.turn < TOTAL_TURNS) a.w.unshift({ ...w, t: s.turn + 1, late: 1 }); }); }
      if (s.aid === 'kyuko' && a.l && s.turn >= a.l.t + AID2.kyuko.ahead - 1) a.l = null;
    };
    // ---- 助手の独自の仕組み β3 の試し(AX3・既定は切。ax3 を持つ育成だけ) ----
    const ax3Need = (s) => { const T = ax3For('mua', isB4(s)); return ax3Pick(s, 3) === 'a' ? T.need3a : T.need; }; // 3話 a(深呼吸): 声援が1つ少ないエールで使える
    const ax3HpLine = (s) => (ax3Pick(s, 3) === 'a' && periodOf(s.turn).key === 'pro' ? AX3.kiki.hpNeed3a : AX3.kiki.hpNeed); // 体力の残りの数。3話 a: プロ期は80から
    // きき: トレーニングの疲れ −15%(β3 の前からの特色)。β3 の育成(ax3)では使わない(失敗率 −5ポイントに替えた・社長 2026-12-04)。
    //   β3 より前に始めた ax3 の無いききの育成だけ今までどおり(途中の育成の数を変えない)
    const kikiHpMul = (s) => (s && s.aid === 'kiki' && !ax3Of(s) ? 0.85 : 1);
    // その札で声援(みゅあ)・一撃(きき)が使えるか。{ ok, kind:'yell'|'one', why?, need?, line? }。切の育成は null
    const ax3Can = (s) => {
      const a = ax3Of(s); if (!a) return null;
      if (s.aid === 'mua') { const need = ax3Need(s); return num(a.e) >= need ? { ok: true, kind: 'yell', need } : { ok: false, kind: 'yell', why: 'yell', need }; }
      const line = ax3HpLine(s);
      return s.hp >= line ? { ok: true, kind: 'one', line } : { ok: false, kind: 'one', why: 'hp', line };
    };
    // 得意・苦手と、声援・一撃の倍率(主の能力 main・ほかの能力 sub・体力の減り hp・ストレス stress(0 なら増えない)・失敗率 fail)
    const ax3Mul = (s, stat, on) => {
      const a = ax3Of(s); const r = { main: 1, sub: 1, hp: 1, hpAdd: 0, stress: 1, fail: 1, skill: 1 }; if (!a && a2New(s)) { const g2 = 1 + num(AID2_TRAIN[s.aid][stat]); r.main = g2; r.sub = g2; } if (!a) return r; // skill … 声援・一撃そのものの倍率(画面の「×1.5」)
      const T = ax3For(s.aid, isB4(s)); const g = 1 + num(T.train[stat]); r.main = g; r.sub = g;
      if (s.aid === 'kiki' && num(a.k) === s.turn && stat === 'pow') { r.main *= 1 + T.next2b; r.sub *= 1 + T.next2b; } // 2話 b: 一撃の次のターンのちから
      if (!on) return r;
      if (s.aid === 'mua') { const m = ax3Pick(s, 1) === 'a' && T.gain1aStats.includes(stat) ? T.gain1a : T.gain; r.main *= m; r.sub *= m; r.stress = 0; r.fail = T.failMul; r.skill = m; }
      else { r.skill = ax3Pick(s, 1) === 'a' ? T.gain1a : T.gain; r.main *= r.skill; r.sub *= r.skill; r.hpAdd = ax3Pick(s, 1) === 'b' ? T.hpAdd1b : T.hpAdd; r.hp = ax3Pick(s, 2) === 'a' && stat === 'tough' ? T.tough2a : 1; if (ax3Pick(s, 3) === 'b') r.stress = 0; } // きき: ふつうの減りに +50(アシスト効果はそのまま効く・疲れ −15% は乗せない)
      return r;
    };
    // エールがたまる(みゅあ)。st0 = その行動の前のストレス。60以上・2話 b の直後はたまらない。out.ax3 = { earn, e, stop? }
    const ax3Earn = (s, kind, st0, out) => {
      const a = ax3Of(s); if (!a || s.aid !== 'mua') return;
      const T = AX3.mua;
      if (num(st0) >= T.stressStop || (Number.isInteger(a.h) && s.turn <= a.h)) { out.ax3 = { earn: 0, e: num(a.e), stop: num(st0) >= T.stressStop ? 'stress' : 'story' }; return; }
      const v = num(T.earn[kind]) + (kind === 'play' && ax3Pick(s, 1) === 'b' ? T.play1b : 0) + (kind === 'rest' && ax3Pick(s, 2) === 'a' ? T.rest2a : 0);
      a.e = Math.min(999, num(a.e) + v); out.ax3 = { earn: v, e: a.e };
    };

    // ---- 行動 ----
    // ---- あつ流アレンジ(上の ARRANGE) ----
    const arrLeft = (s) => (s && s.ar3 === 1 ? Math.max(0, arrFor(isB4(s)).max - Math.round(num(s.arrN))) : 0);
    const arrPromise = (s) => !!(s && s.ar3 === 1 && s.astory && s.astory.path === 'good' && num(s.astory.ep) >= 3);
    const arrCallOk = (s) => arrPromise(s) && arrLeft(s) === 1; // 約束の1枚 = 残りの最後の1回
    // 渡された入れ替えを確かめる。形が違えば null(ふだんのトレーニング)。a.arr = 能力3つ(並べた順)・a.call = 呼ぶ子の番号(約束の1枚だけ)
    const arrPick = (s, a, card) => {
      if (!a || !Array.isArray(a.arr) || arrLeft(s) <= 0 || !card || card.kind !== 'train') return null;
      const st = a.arr.slice(0, 3);
      if (a.arr.length !== 3 || !st.every(k => KEYS.includes(k)) || new Set(st).size !== 3) return null;
      const call = Number.isInteger(a.call) && arrCallOk(s) && a.call >= 0 && a.call < s.team.length && !card.members.includes(a.call) ? a.call : null;
      return { stats: st, call };
    };
    // 呼んだ子を足した札(上乗せ・タッグを数え直す)。呼ばなければ札のまま
    const arrCard = (s, card, pick) => {
      if (!pick || pick.call === null) return card;
      const c = { ...card, members: [...card.members, pick.call].sort((p, q) => p - q) };
      return { ...c, ...cardMult(s, c) };
    };
    const act = (s0, a) => {
      const s = clone(s0); const out = { ok: true };
      if (s.over) return { state: s, out: { ok: false, why: 'over' } };
      if (s.acted) return { state: s, out: { ok: false, why: 'acted' } };
      const v = peek(s); const kind = a && a.kind; s.mealReady = false;
      const retry = s.debutLoss > 0 && !s.debutWon;
      if (s.cond) { // 体調が悪いターンは休み扱い
        recover(s, COND.rec); addStress(s, REST_STRESS); s.cond.left -= 1; out.cond = s.cond.kind; if (s.cond.left <= 0) s.cond = null;
        s.log.cond += 1; s.acted = true; s.last = { kind: 'cond' }; return { state: s, out };
      }
      if (retry) { // デビュー戦の再挑戦: トレーニングはできない。ターンの終わりに戦う
        if (kind !== 'retry') return { state: s0, out: { ok: false, why: 'retry-only' } };
        s.acted = true; s.last = { kind: 'retry' }; return { state: s, out };
      }
      const rng = rngOf(s.id, s.turn, 'act');
      if (kind === 'train') {
        const stat = KEYS.includes(a.stat) ? a.stat : 'pow'; const a2x = a2Mul(s, stat);
        const arr = arrPick(s, a, v.cards[cardKey(kind, stat)]); // あつ流アレンジ(無ければ null)
        const card = arrCard(s, v.cards[cardKey(kind, stat)], arr);
        const axOn = a.ax === true; const axc = axOn ? ax3Can(s) : null; // 助手の独自の仕組み β3(声援・一撃)。切の育成は a.ax を受け付けない
        if (axOn && !(axc && axc.ok)) return { state: s0, out: { ok: false, why: 'no-ax', ax: axc } };
        const axm = ax3Mul(s, stat, axOn);
        const pS = sabRateOf(s, card); const pF = failRateOf(s, card) * axm.fail; const pG = greatRateOf(s, card) + a2x.great;
        const x = rng(); let res = x < pS ? 'sab' : x < pS + pF ? 'fail' : x < pS + pF + pG ? 'great' : 'ok';
        if ((res === 'fail' || res === 'sab') && a2x.sure) res = 'ok'; // 3話 b(ソラシド・きゅうこ): その日は失敗・サボりをしない
        if (res === 'fail') { const i = a2Rescue(s); if (i !== null) { res = 'ok'; out.rescue = { i }; } } // えるびん: 助けた子が駆けつけて、失敗を成功に変える
        s.hirameki = false;
        const R = RESULTS[res];
        const pol = C.policyOf(s.pol);
        const ck = cardKey(kind, stat); const tlv = trainLvOf(s.trainXp[ck]); const tlvE = Math.min(TRAIN_LV.max, tlv + trainLvAdd(s, card)); // 📶トレレベルアップ
        const mult = BASE.light * (1 + (s.good && s.good.trainGood ? GOOD.trainGood.train : 0)) * TRAIN_LV.mult[tlvE - 1] * a2x.mul * pol.gain * ageOf(s) * R.mult * (1 + card.add) * (1 + card.tag) * (card.loyM || loyalMult(loyalOf(s)));
        s.trainXp[ck] = num(s.trainXp[ck]) + trainXpGain(s, s.trainXp[ck]); out.trainLv = trainLvOf(s.trainXp[ck]); out.lvUp = out.trainLv > tlv;
        dscTrain(s, card, out); // あつの弟子: 一緒にトレーニングしたら Lv +1(伸びはこの回の前の Lv のまま)・ときどき弟子イベント
        const combo = comboOf(s)[stat];
        const shares = arr ? arrFor(isB4(s)).shares : [1, BASE.sub[0], BASE.sub[1]];
        const gains = {};
        (arr ? arr.stats : [stat, combo[0], combo[1]]).forEach((k, j) => { const g = mult * shares[j] * (j === 0 ? axm.main : axm.sub) * atsuG(s, stat) * aptMult(s.species, k) * fruitMul(s, k); gains[k] = (gains[k] || 0) + g; });
        dscGain(s, gains, mult); if (arr) { s.arrN = Math.round(num(s.arrN)) + 1; out.arrange = { stats: arr.stats.slice(), call: arr.call }; }
        const before = { ...s.stats };
        Object.entries(gains).forEach(([k, g]) => addStat(s, k, g));
        if (a2x.add && (res === 'ok' || res === 'great')) addStat(s, stat, a2x.add); // きゅうこの勝負: 主の能力に決まった数を足す
        let it = 0; card.members.forEach(i => { const lv = assistLv(s.team[i], 'itawari'); if (lv) it += aOf('itawari', 'v', lv) / 100 * (s.hp3 === 1 ? HP3_MUL : 1); });
        const hpCost = (axm.hpAdd ? (BASE.hp + axm.hpAdd) : BASE.hp * kikiHpMul(s)) * R.hp * (1 - (s.hp3 === 1 ? it : Math.min(capOf('itawari', 60) / 100, it))) * axm.hp * Math.max(0.4, 1 - dscTech(s, 'life') * DSC_TECH.life.hp); // あつの弟子の技「打たれ強さ」/ きき: トレーニングの疲れ −15%(一撃入魂は 16+50 で、−15% は乗せない)
        if (s.hp3 === 1) s.hp = clamp(Math.round(s.hp - hpCost + (res !== 'sab' ? hp3Kf(s, card) : 0)), 0, s.hpMax); // β3 の試し: 足してから1回だけ丸める
        else {
        s.hp = clamp(Math.round(s.hp - hpCost), 0, s.hpMax);
        const kf = withSum(s, card, 'kaifuku'); if (kf && res !== 'sab') s.hp = clamp(Math.round(s.hp + kf), 0, s.hpMax); // 💧トレ後回復効果アップ
        }
        const ts = capSum('tsuika') ? withSum(s, card, 'tsuika') : withMax(s, card, 'tsuika'); // 足し合わせ・上限は表(r1115-107) // ➕追加トレボーナス(別の乱数で並びを変えない)
        if (ts && res !== 'sab' && res !== 'fail') { const tr = rngOf(s.id, s.turn, 'tsuika'); if (tr() < ts / 100) { const k = KEYS[Math.floor(tr() * KEYS.length)]; const g = 5 + Math.floor(tr() * 95); /* 1回で +5〜99(2026-11-15 社長 r1115-122・起きる率は合計50%まで) */ const b0 = s.stats[k]; addStat(s, k, g); out.tsuika = { stat: k, v: s.stats[k] - b0 }; } }
        if (a2x.hp) s.hp = clamp(s.hp + a2x.hp, 0, s.hpMax);
        const stUp = BASE.stress * pol.stress + R.stress;
        addStress(s, (a2x.calm && stUp > 0 ? 0 : 1) * stUp * (EV && stUp > 0 ? EV.mod(s, 'stress') : 1) * (stUp > 0 ? (1 - cutOf(s, card, 'kibarashi')) * axm.stress : 1)); // 🎵ごきげん: 増えが半分/🎈気晴らし: 増えを減らす/✨声援: 増えない
        if (axOn) { // 声援・一撃を使った(エールを払う・回数・2話 b の印)
          if (s.aid === 'mua') s.ax3.e = Math.max(0, num(s.ax3.e) - axc.need);
          s.ax3.n = Math.min(99, num(s.ax3.n) + 1);
          if (s.aid === 'kiki' && ax3Pick(s, 2) === 'b') s.ax3.k = s.turn + 1; else delete s.ax3.k;
          out.ax = { kind: axc.kind, mul: r2(axm.skill), first: s.ax3.n === 1 };
        }
        card.members.forEach(i => { const nk = assistLv(s.team[i], 'nakayoshi'); addBond(s, i, BOND.train + (nk ? num(aOf('nakayoshi', 'v', nk)) : 0)); }); if (card.aid) addBond(s, 'aid', BOND.train);
        a2AfterTrain(s, stat, res, card, out);
        addXp(s, XP.train);
        s.log.train += 1; s.log[res] += 1; s.log.tagTurns[Math.min(3, card.tags.length)] += 1;
        out.result = res; out.card = { kind, stat, add: card.add, tag: card.tag, tags: card.tags, members: card.members.slice(), aid: Boolean(card.aid) };
        out.gain = {}; KEYS.forEach(k => { if (s.stats[k] !== before[k]) out.gain[k] = s.stats[k] - before[k]; });
        trainEvent(s, card, rng, out);
        const cd = condRoll(s, rng, kind); if (cd) { s.cond = cd; out.cond = cd.kind; }
        s.last = { kind, res, members: card.members.slice() }; s.acted = true; s.reacted = false; // members: 来た編成の子(同じ血統の出来事 ev.team.kin)
        return { state: s, out };
      }
      if (kind === 'cup') { // 月の大会に出る(ターンを使う・ターンの終わりに1戦)
        const c = cupsOf(s).find(x => x.id === (a && a.id));
        if (!c || !c.entry.ok) return { state: s0, out: { ok: false, why: c ? c.entry.why : 'no-cup' } };
        s.acted = true; s.last = { kind: 'cup', cup: { id: c.id, sys: c.sys, name: c.name || null, star: c.star, rival: c.rival || null } };
        return { state: s, out: { ok: true, cup: c.id } };
      }
      if (kind === 'shugyo') {
        const pk = periodOf(s.turn).key;
        if (shugyoLeft(s) <= 0) return { state: s0, out: { ok: false, why: 'no-shugyo' } };
        const course = SHUGYO.courses[a.course] ? a.course : 'fire';
        // 選んだ技(1つか2つ)。2つなら超修行(育成中 SHUGYO.superMax 回まで)。率は修行の前の仕上がりで決める(画面に出した率と同じ)
        const want = (Array.isArray(a.techs) ? a.techs : []).filter((id, i, arr) => arr.indexOf(id) === i).slice(0, SHUGYO.pick).map(id => techById(s.species, id)).filter(t => canLearn(s, t));
        const sup = want.length >= 2;
        if (sup && superLeft(s) <= 0) return { state: s0, out: { ok: false, why: 'no-super' } };
        if (sup && num(s.tickets) < SHUGYO.superTickets) return { state: s0, out: { ok: false, why: 'no-ticket2' } };
        if (shugyoHpShort(s, sup) > 0) return { state: s0, out: { ok: false, why: sup ? 'no-hp2' : 'no-hp', short: shugyoHpShort(s, sup) } }; // 体力が足りないと行けない(r1115-062)
        const picks = want.map(t => t.id); const rates = want.map(t => techRate(s, t, { course, super: sup, picks }));
        if (sup) s.superLeft = superLeft(s) - 1;
        s.tickets -= sup ? SHUGYO.superTickets : 1; s.shugyoUsed[pk] = num(s.shugyoUsed[pk]) + 1;
        // 2026-11-14 社長: 修行には成功・大成功・失敗・サボりはない(確率は技を覚えるのと間合いの適性だけ)
        const res = 'ok'; const R = RESULTS.ok; const pol = C.policyOf(s.pol);
        // ⚔修行効果アップ: 修行の上がりの合計の最後にかける倍率 ×(1 + v%)(窓口 2026-11-14)
        const boost = 1 + stayNum(s, 'shugyo') / 100; // ⚔修行効果アップ(足し合わせ・r1115-107)
        const mulCap = shugyoMulOf(s); // 表示用の倍率の内訳(🔮気合いは消える前・技の数は覚える前に読む)。計算には使わない
        // 📚技習得効果アップ(覚えた技1つにつき)・🔮修行チャンスの「修行の気合い」(1回で消える)
        const boost2 = (1 + stayNum(s, 'wazakazu') * s.techs.length / 100) * (s.shBoost ? 1.2 : 1); s.shBoost = false;
        const toku = stayNum(s, 'shugyotoku'); // 🗡修行特別効果アップ
        const before = { ...s.stats };
        // 編成の補正もトレーニングと同じ考え方でかける(社長 2026-11-12): 段ごとに、その段の能力が上位3つにある子が付いてくる(多いときは補正の大きい3体まで)
        const stages = [];
        for (let round = 0; round < (sup ? 2 : 1); round++) SHUGYO.courses[course].stages.forEach((pair, si) => { // 超修行は能力の上がりが2回分
          const who = s.team.map((m, i) => ({ i, v: Math.max(memberEffect(m, pair[0], loyalOf(s)) * (m.top.includes(pair[0]) ? 1 : 0), memberEffect(m, pair[1], loyalOf(s)) * (m.top.includes(pair[1]) ? 1 : 0)) }))
            .filter(x => x.v > 0).sort((p, q) => q.v - p.v || p.i - q.i).slice(0, SHUGYO.joinMax).map(x => x.i);
          if (!round) stages.push(who);
          who.forEach(i => addBond(s, i, BOND.train / 2));
        });
        // 上がる量は決まった数値(2026-11-14 社長。種族・年齢・方針・忠誠では変えない)。修行1回ぶん × (超修行は2回)
        //   ① 行き先の基礎: 行き先の4能力に各 SHUGYO.fixed.base
        //   ② 編成の得意: 子それぞれの得意 1位×3%・2位×1%・3位×0.5%(その子の能力の値から)。同じ能力が重なったら大きい順に 1・1/2・1/4…
        //   ③ ①+②の合計に、修行のハチマキ・アシスト「修行効果アップ」を最後にかける
        const parts0 = shugyoPartsOf(s, course);
        const fixed = shugyoGainOf(s, course); const mul = (1 + (s.good && s.good.shugyoGood ? GOOD.shugyoGood.shugyo : 0)) * boost;
        KEYS.forEach(k => { if (fixed[k] > 0) addStat(s, k, (fixed[k] * boost2 + toku) * mul * (sup ? 2 : 1)); }); // 📚🔮は①②にかけ、🗡は足してから ⚔(mul)をかける
        out.stages = stages;
        const tired = sup ? 2 : 1; // 超修行は疲れも2回分
        s.hp = clamp(Math.round(s.hp - shugyoHpOf(s, sup)), 0, s.hpMax); addStress(s, (SHUGYO.stress * pol.stress + R.stress) * tired); // 🍃修行の体力消費ダウン
        const boostM = 1 + (ASSISTS.shugyo && ASSISTS.shugyo.mv ? stayNum(s, 'shugyo', 'mv') : stayNum(s, 'shugyo')) / 100; // 熟練の上がりは今までの効き(r1115-176)
        s.techs.forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + Math.round(SHUGYO.mastery * boostM), 0, 100); });
        // 技のくじ: 選んだ技それぞれ(超修行なら2つとも覚えることがある)。外した技は、その技だけ次から +SHUGYO.miss(技ごと)
        const tries = []; const got = [];
        want.forEach((t, i) => { const hit = rng() < rates[i]; tries.push({ id: t.id, rate: r2(rates[i]), hit }); if (hit) got.push(t.id); });
        got.forEach(id => { learnTech(s, id); s.log.learned += 1; if (s.techMiss) delete s.techMiss[id]; });
        tries.filter(x => !x.hit).forEach(x => { s.techMiss = { ...(s.techMiss || {}), [x.id]: techMissOf(s, x.id) + 1 }; });
        addXp(s, XP.shugyo); s.log.shugyo += 1; s.log.train += 1; s.log[res] += 1;
        // 間合いのくじ: 行き先の間合いが1割で1段上がる(サボりは無し・別の乱数で並びを変えない)
        const qd = DIST_UP.course[course];
        for (let round = 0; round < (sup ? 2 : 1); round++) if (rngOf(s.id, s.turn, 'aptq', round || '')() < DIST_UP.questRate + stayNum(s, 'aptq') / 100 && addAptUp(s, qd, 'quest')) out.aptUp = { dist: qd, grade: aptGradesOf(s)[qd] }; // 超修行は2回くじ
        out.result = res; out.course = course; out.learned = got[0] || null; out.learnedAll = got; out.tries = tries; out.super = sup;
        out.gain = {}; KEYS.forEach(k => { if (s.stats[k] !== before[k]) out.gain[k] = s.stats[k] - before[k]; });
        out.parts = shugyoPartsFit(parts0, out.gain); // 演出の内訳(行き先の分・編成の子の分)。保存しない
        out.partsRaw = parts0; // 倍率をかける前の生の内訳(結果の内訳パネル用)。保存しない
        out.mulInfo = { ...mulCap, super: sup }; // 倍率の内訳(結果の表示用)。保存しない
        s.last = { kind: 'shugyo', res }; s.acted = true; s.reacted = false;
        return { state: s, out };
      }
      if (kind === 'rest') {
        let x = rng(); let pick = REST[1]; for (const r of REST) { if (x < r.p) { pick = r; break; } x -= r.p; }
        recover(s, pick.rec * (1 + stayNum(s, 'gussuri') / 100)); addStress(s, REST_STRESS * (s.aid === 'mua' ? 1.3 : 1)); // 💤ぐっすり
        s.log.rest += 1; out.rest = pick.key; s.last = { kind }; s.acted = true; ax3Earn(s, 'rest', s0.stress, out);
        const cd = condRoll(s, rng, kind); if (cd) { s.cond = cd; out.cond = cd.kind; }
        return { state: s, out };
      }
      if (kind === 'play') {
        const asb = 1 + stayNum(s, 'asobi') / 100; // 🪁遊び上手
        recover(s, PLAY.rec * asb); addStress(s, PLAY.stress * (s.aid === 'mua' ? 1.3 : 1));
        if (s.yosu.utsu) { delete s.yosu.utsu; out.cured = ['utsu']; } // 遊ぶでうつ病が治る(先に治してから甘え度を足す)
        addLoyal(s, PLAY.ama * asb, 0, 'play');
        // 🎲トレーニングチャンス(ひらめき)・🔮修行チャンス(修行の気合い)。別の乱数で並びを変えない
        const tc = stayNum(s, 'trchance'); if (tc && rngOf(s.id, s.turn, 'trchance')() < tc / 100) { s.hirameki = true; out.hirameki = true; }
        const sc = stayNum(s, 'shchance'); if (sc && rngOf(s.id, s.turn, 'shchance')() < sc / 100) { s.shBoost = true; out.shBoost = true; }
        s.log.play += 1; s.last = { kind }; s.acted = true; ax3Earn(s, 'play', s0.stress, out);
        return { state: s, out };
      }
      if (kind === 'clinic') {
        if (!s.yosu.sabori && !s.yosu.utsu) return { state: s0, out: { ok: false, why: 'no-yosu' } };
        const cured = [];
        for (const key of ['sabori', 'utsu']) {
          const y = s.yosu[key]; if (!y) continue;
          const p = y.visits >= 1 ? 1 : CLINIC.first + (s.aid === 'erubin' ? CLINIC.erubinAdd : 0) + stayNum(s, 'tsukisoi') / 100; // 🏥通院の付きそい
          if (rng() < p) { delete s.yosu[key]; cured.push(key); } else y.visits += 1;
        }
        recover(s, CLINIC.rec); s.log.clinic += 1; out.cured = cured; s.last = { kind }; s.acted = true;
        return { state: s, out };
      }
      return { state: s0, out: { ok: false, why: 'unknown' } };
    };

    // 叱る・褒める(トレーニングの結果のあと1回。しなくてもよい)
    // 2026-11-14 社長: ふつうの「成功」では出さない。出すのは 大成功・失敗・サボり・修行のあとだけ(reactOf が場面を返すとき)。
    //   選択肢の札は場面ごと(画面)。数字は今まで通り how = 'praise'(甘え寄り)/ 'scold'(恐れ寄り)。
    //   場面が無いとき(成功など)は how = null(なにもしない)だけ受け付ける(何もしないターンの数え方は今まで通り)
    const reactOf = (s) => {
      if (!s || !s.last) return null;
      if (s.last.kind === 'shugyo') return 'shugyo';
      if (s.last.kind !== 'train') return null;
      return ['great', 'fail', 'sab'].includes(s.last.res) ? s.last.res : null;
    };
    const react = (s0, how) => {
      const s = clone(s0);
      if (!s.last || !['train', 'shugyo'].includes(s.last.kind) || s.reacted) return { state: s, out: { ok: false } };
      const scene = reactOf(s);
      if (how && !scene) return { state: s0, out: { ok: false, why: 'no-scene' } };
      const good = s.last.res === 'great' || s.last.res === 'ok';
      const b0 = { ama: s.ama, fear: s.fear, loy: loyalOf(s), pol: s.pol };
      s.reacted = true;
      const shk = 1 + stayNum(s, 'shitsuke') / 100; const up = (x) => (x > 0 ? x * shk : x); // 📏しつけ上手: 上がる分だけ増える
      if (how === 'praise' && s.mh05 === 1) { // β3 の試し: みゅあは褒めるたびに甘え度・恐れ度が 0.5 ずつ(端数は amaHalf に 0/1 で持ち、2回目で 1 ずつ足す・r1204-003)
        const d = s.last.kind === 'shugyo' ? LOYAL.praiseShugyo : good ? LOYAL.praiseGood : LOYAL.praiseBad; let add = 0;
        if (s.aid === 'mua') { const h = (s.amaHalf === 1 ? 1 : 0) + 1; add = h >= 2 ? 1 : 0; s.amaHalf = h >= 2 ? 0 : 1; }
        addLoyal(s, up(d[0] + add), up(d[1] + add), 'praise'); s.idle = 0;
      }
      else if (how === 'praise') { const d = s.last.kind === 'shugyo' ? LOYAL.praiseShugyo : good ? LOYAL.praiseGood : LOYAL.praiseBad; addLoyal(s, up(d[0] + (s.aid === 'mua' ? 1 : 0)), up(d[1]), 'praise'); s.idle = 0; }
      else if (how === 'scold') { const d = s.last.kind === 'shugyo' ? LOYAL.scoldShugyo : good ? LOYAL.scoldGood : LOYAL.scoldBad; addLoyal(s, up(d[0]), Math.max(0, up(d[1]) + evMod(s, 'scold')), 'scold'); s.idle = 0; }
      else { s.idle += 1; if (s.idle >= LOYAL.idleTurns) { addLoyal(s, LOYAL.idle[0], LOYAL.idle[1], 'idle'); s.idle = 0; } }
      // 変わった物(画面の結果の札): 甘え度・恐れ度・忠誠度・方針
      const d = { ama: num(s.ama) - num(b0.ama), fear: num(s.fear) - num(b0.fear), loy: loyalOf(s) - b0.loy, pol: num(s.pol) - num(b0.pol) };
      const axo = {}; if (how === 'praise') ax3Earn(s, 'praise', s.stress, axo); // みゅあのエール(β3)
      return { state: s, out: { ok: true, loyal: loyalOf(s), pol: s.pol, scene, how: how || null, d, polFrom: b0.pol, ...axo } };
    };

    // イッサ博士(peek().issa が真のターンだけ。ターンを使わない)
    const issa = (s0, key) => {
      const s = clone(s0);
      if (s.issaDone || !issaComes(s)) return { state: s, out: { ok: false } };
      s.issaDone = true; s.issaMet += 1;
      if (!ISSA.choices[key] || key === 'none') { s.log.issa.push('none'); return { state: s, out: { ok: true, choice: 'none' } }; }
      const p = s.issaSure ? 1 : issaRate(s, key); const win = rngOf(s.id, s.turn, 'issa')() < p; s.issaSure = false;
      if (key === 'stat') { KEYS.forEach(k => addStat(s, k, win ? 50 : -10)); if (!win) s.yosu.sabori = { visits: 0 }; else if (!s.titles.includes('秘めた力')) s.titles.push('秘めた力'); }
      else if (key === 'hpmax') { if (win) { s.hpMax = Math.min(HP_MAX_CAP, s.hpMax + 20); s.hp = Math.min(s.hpMax, s.hp + 20); } else s.hp = clamp(s.hp - 20, 0, s.hpMax); }
      else if (key === 'hp') { if (win) recover(s, 0.8); else { s.hp = clamp(s.hp - 30, 0, s.hpMax); s.yosu.utsu = { visits: 0 }; } }
      else if (key === 'loyal') { if (win) { const half = 15 / 2; addLoyalRaw(s, Math.ceil(half), Math.floor(half)); } } // 負けても甘え度・恐れ度は下げない(社長 2026-11-14)
      else if (key === 'pop') s.pop = clamp(s.pop + (win ? 15 : -5), 0, 100);
      if (win) s.issaWon += 1;
      s.log.issa.push(`${key}:${win ? 'win' : 'lose'}`);
      return { state: s, out: { ok: true, choice: key, win, p: r2(p) } };
    };
    // 博士の忠誠度は甘え度・恐れ度に半分ずつ(方針の倍率はかけない・うつ病なら動かない)
    const addLoyalRaw = (s, ama, fear, why = 'event') => { if (s.yosu.utsu) return; const a0 = s.ama; const f0 = s.fear; s.ama = clamp(s.ama + Math.max(0, num(ama)), 0, LOYAL.half); s.fear = clamp(s.fear + Math.max(0, num(fear)), 0, LOYAL.half); syncPol(s); noteLoyal(s, why, a0, f0); }; // 下げない(社長 2026-11-14)

    // 大会のあとに並ぶごはん(2026-11-14 社長「ご褒美はランダムで3個選ばれる」)。9種から3つ(同じ物は出さない)。
    //   くじは育成ごとの決まった乱数(育成の id + 勝った回数)で引くので、開き直し・中断のあとでも引き直しにならない。
    //   勝ったときに s.mealOpts に入れて保存する。古い途中の育成で項目が無ければ、ここで同じくじを引いて返す(同じ3つになる)
    const MEAL_PICK = 3;
    // 最終戦の勝利では決着と同時に over が付く。引退評価に進む前の、まだ見ていない勝利エンドだけが対象。
    const finalMealReady = (s) => Boolean(s && s.mealReady && s.turn === TOTAL_TURNS + 1 && s.over === 'done' && s.ending && !s.ending.seen &&
      ['good', 'super'].includes(s.ending.kind) && s.wonNow && s.wonNow.includes('summit' + SUMMIT.length));
    const mealDraw = (s) => {
      const all = Object.keys(MEALS); const rng = rngOf(s.id, 'meal3', num(s.log && s.log.wins)); const out = []; // 勝った回数で引く(大会のあとにターンが進んでも同じ3つ)
      while (out.length < Math.min(MEAL_PICK, all.length)) { const k = all[Math.floor(rng() * all.length)]; if (!out.includes(k)) out.push(k); }
      return out;
    };
    const mealOptsOk = (x) => Array.isArray(x) && x.length === Math.min(MEAL_PICK, Object.keys(MEALS).length) && new Set(x).size === x.length && x.every(k => Object.prototype.hasOwnProperty.call(MEALS, k));
    const mealOpts = (s) => {
      if (!s || !s.mealReady) return [];
      const got = mealOptsOk(s.mealOpts) ? s.mealOpts.slice() : mealDraw(s);
      if (!finalMealReady(s)) return got;
      // 決勝のあとは持ち物を使えるターンがない。持ち物をもらう品だけ、並びの次の品へ替えて見せる(保存した3品は変えない・何度開いても同じ)
      const all = Object.keys(MEALS); return got.reduce((out, k) => { let i = all.indexOf(k); while (MEALS[all[i]].gives || out.includes(all[i]) || (all[i] !== k && got.includes(all[i]))) i = (i + 1) % all.length; out.push(all[i]); return out; }, []);
    };
    // 大会のあとのごほうびのごはん(1回だけ・ただ)。並んだ3つ(mealOpts)の中からだけ選べる
    const meal = (s0, key) => {
      const s = clone(s0); const m = Object.prototype.hasOwnProperty.call(MEALS, key) && mealOpts(s0).includes(key) ? MEALS[key] : null;
      // 2026-11-14 社長: 勝ったあとのごはんはただ(賞金を使わない)。
      // えるびんの見守りの大会に勝った印 freeMeal は「次のごはんの効き目 ×1.5(1回)」に読み替える(社長の決め 2026-11-14・食いしん坊と掛け合わせ)
      if (!s.mealReady || !m || (s.over && !finalMealReady(s))) return { state: s0, out: { ok: false } };
      s.mealReady = false; s.mealOpts = null;
      const boost = s.freeMeal === true ? MEAL_WATCH_MULT : 1; s.freeMeal = false;
      const kui = (1 + stayNum(s, 'kuishinbo') / 100) * boost; // 🍙食いしん坊: ごはんの効き目が増える(見守りの ×1.5 と掛け合わせ)
      if (m.hp) recover(s, m.hp * kui);
      if (m.ama || m.fear) addLoyal(s, Math.round((m.ama || 0) * kui), Math.round((m.fear || 0) * kui), 'meal');
      if (m.stat && KEYS.includes(m.stat)) addStat(s, m.stat, Math.round(m.add * kui));
      if (m.pop) s.pop = clamp(s.pop + popGain(s, Math.round(m.pop * kui)), 0, 100);
      if (m.pts) gainPts(s, Math.round(m.pts * kui));
      if (m.gives && ITEMS[m.gives]) { s.bag = s.bag && typeof s.bag === 'object' ? s.bag : {}; s.bag[m.gives] = num(s.bag[m.gives]) + 1; } // 持ち物を1つもらう(スタープルーン)
      s.log.meal = (s.log.meal || 0) + 1;
      return { state: s, out: { ok: true, meal: key, boost } };
    };
    // ごはんをあげずに進む(恐れ度 +1)。並んだごはんが無いときは何もしない
    const mealSkip = (s0) => {
      if (!s0.mealReady || s0.over) return { state: s0, out: { ok: false } };
      const s = clone(s0); s.mealReady = false; s.mealOpts = null; addLoyal(s, 0, MEAL_SKIP_FEAR, 'mealSkip');
      return { state: s, out: { ok: true, skip: true } };
    };

    // 決める前の見通し(画面の「ちから +38・体力 −26・ストレス +8」): 成功のときの伸び
    const preview = (s, a) => {
      const kind = a && a.kind; const stat = KEYS.includes(a && a.stat) ? a.stat : 'pow';
      if (kind !== 'train') return null;
      const v = peek(s); const arr = arrPick(s, a, v.cards[cardKey('train', stat)]); const card = arrCard(s, v.cards[cardKey('train', stat)], arr); const pol = C.policyOf(s.pol);
      const axc = ax3Can(s); const axOn = a.ax === true && !!(axc && axc.ok); const axm = ax3Mul(s, stat, axOn); const a2x = a2Mul(s, stat); // 助手の独自の仕組み(切の育成は全部 1)
      const mult = BASE.light * (1 + (s.good && s.good.trainGood ? GOOD.trainGood.train : 0)) * TRAIN_LV.mult[Math.min(TRAIN_LV.max, card.lv + trainLvAdd(s, card)) - 1] * a2x.mul * pol.gain * ageOf(s) * (1 + card.add) * (1 + card.tag) * (card.loyM || loyalMult(loyalOf(s)));
      const combo = comboOf(s)[stat]; const shares = arr ? arrFor(isB4(s)).shares : [1, BASE.sub[0], BASE.sub[1]]; const gain = {};
      (arr ? arr.stats : [stat, combo[0], combo[1]]).forEach((k, j) => { gain[k] = (gain[k] || 0) + mult * shares[j] * (j === 0 ? axm.main : axm.sub) * atsuG(s, stat) * aptMult(s.species, k) * fruitMul(s, k); });
      dscGain(s, gain, mult); Object.keys(gain).forEach(k => { gain[k] = Math.round(gain[k]); }); // あつの弟子の技の分も、実行と同じ式で見込みに入れる(2026-12-22)
      if (a2x.add) gain[stat] += a2x.add; // きゅうこの勝負の足し算も見込みに入れる
      let it = 0; card.members.forEach(i => { const lv = assistLv(s.team[i], 'itawari'); if (lv) it += aOf('itawari', 'v', lv) / 100 * (s.hp3 === 1 ? HP3_MUL : 1); });
      const hb = (axm.hpAdd ? BASE.hp + axm.hpAdd : BASE.hp * kikiHpMul(s)) * Math.max(0.4, 1 - dscTech(s, 'life') * DSC_TECH.life.hp); // 一撃入魂は 16+50・弟子の技「打たれ強さ」も実行と同じに
      // 体力: 💧トレ後回復と、ソラシドの約束の日の +hp2a も実行と同じに差し引く(負なら体力が増える)。ストレス: きゅうこの勝負の日(1話 b)は増えない。
      //   失敗・サボり: 3話 b の約束の日・勝負の日は起きないので 0 にし、sure を付ける(2026-12-26: 見込みだけ、ふだんの数のままだった)
      const lim = (x) => clamp(Math.round(x), 0, s.hpMax); // 実行と同じ順で、0 と上限で止めながら数える
      let hpTo = s.hp3 === 1 ? lim(s.hp - hb * (1 - it) * axm.hp + hp3Kf(s, card)) : lim(s.hp - hb * (1 - Math.min(capOf('itawari', 60) / 100, it)) * axm.hp);
      const kfPv = s.hp3 === 1 ? 0 : withSum(s, card, 'kaifuku'); if (kfPv) hpTo = lim(hpTo + kfPv);
      if (a2x.hp) hpTo = lim(hpTo + a2x.hp);
      return { gain, hp: s.hp - hpTo,
       stress: a2x.calm && BASE.stress * pol.stress > 0 ? 0 : Math.round(BASE.stress * pol.stress * (BASE.stress * pol.stress > 0 ? (EV ? EV.mod(s, 'stress') : 1) * (1 - cutOf(s, card, 'kibarashi')) * axm.stress : 1)), fail: a2x.sure ? 0 : axOn ? r2(card.fail * axm.fail) : card.fail, great: r2(card.great + a2x.great), sab: a2x.sure ? 0 : card.sab, ...(a2x.sure ? { sure: true } : {}), lv: card.lv, ...(arr ? { arrange: { stats: arr.stats.slice(), call: arr.call }, mult: card.mult } : {}),
       ...(axc ? { ax: { ...axc, on: axOn, mul: r2(ax3Mul(s, stat, !!(axc && axc.ok)).skill) } } : {}) }; // ax … 声援・一撃が使えるか(β3 の育成だけ)
    };
    // 休む・遊ぶ・通院の「選ぶ前の見込み」(Issue #6807 UI-2: 押す前に結果の範囲・確率・固定の変化を出す)。
    //   数字は act() の実行と同式で出す(回復は上限で止まる分まで・確率は付きそい等の補正込み)。乱数は引かない
    const carePreview = (s, kind) => {
      if (!s || typeof s !== 'object') return null;
      const gain = (frac) => Math.max(0, Math.min(s.hpMax, Math.round(s.hp + s.hpMax * frac)) - s.hp);
      const stressOf = (base) => Math.round(base * (s.aid === 'mua' ? 1.3 : 1));
      if (kind === 'rest') return { kind, list: REST.map((r) => ({ key: r.key, name: r.name, p: r.p, hp: gain(r.rec * (1 + stayNum(s, 'gussuri') / 100)) })), stress: stressOf(REST_STRESS) };
      if (kind === 'play') { const asb = 1 + stayNum(s, 'asobi') / 100; return { kind, hp: gain(PLAY.rec * asb), stress: stressOf(PLAY.stress), ama: Math.round(PLAY.ama * asb), curesUtsu: !!(s.yosu && s.yosu.utsu) }; }
      if (kind === 'clinic') {
        const list = ['sabori', 'utsu'].filter((k) => s.yosu && s.yosu[k]).map((k) => { const y = s.yosu[k]; return { key: k, p: y.visits >= 1 ? 1 : Math.min(1, CLINIC.first + (s.aid === 'erubin' ? CLINIC.erubinAdd : 0) + stayNum(s, 'tsukisoi') / 100), again: y.visits >= 1 }; });
        return list.length ? { kind, list, hp: gain(CLINIC.rec) } : null;
      }
      return null;
    };
    // 保存から戻す: 形を確かめて直した s(だめなら null)。数は Number.isFinite・配列は Array.isArray・知らない値は既定
    const restore = (raw) => {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.id !== 'string') return null;
      if (!speciesList.includes(raw.species)) return null;
      // 編成の補正を作り直す段階で保存の版を渡す。後から版だけ戻すと旧計算の練習補正が混ざる。
      const rankBeta = [2, 3, 4].includes(raw.rankBeta) ? raw.rankBeta : 1;
      const base = newRun({
        id: raw.id, species: raw.species, aid: raw.aid, team: Array.isArray(raw.team) ? raw.team : [],
        type: Number.isInteger(raw.type) ? raw.type : undefined,
        rankBeta4: rankBeta === 4, rankBeta3: rankBeta === 3,
        assistFit: raw.afit === 1, uketsugu3: raw.uk3 === 1, hpAssist3: raw.hp3 === 1, muaHalf: raw.mh05 === 1,
        aidSkill3: !!raw.ax3 && typeof raw.ax3 === 'object' && !Array.isArray(raw.ax3), atsuArrange3: raw.ar3 === 1,
        aidSkill2: !!raw.a2 && typeof raw.a2 === 'object' && !Array.isArray(raw.a2),
        season2: Number.isInteger(raw.sea) && raw.sea >= 1,
      });
      const out = clone(base);
      out.rankBeta = rankBeta;
      if (out.sea) out.sea = clamp(raw.sea, 1, seaMax()); // 始めた時の版のまま(あとから行事が足されても、途中の育成では増えない)
      // β4 は相性の印が欠けても β4 の計算を続ける。版の矛盾を直した記録は再保存後も送信対象にしない。
      const invalid = rankBeta === 4 ? raw.v !== VERSION || raw.afit !== 1 : raw.v > LEGACY_VERSION;
      if (invalid || raw.rankInvalid === 1) out.rankInvalid = 1;
      const n = (v, d, lo, hi) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? clamp(Number(v), lo, hi) : d);
      out.turn = Math.round(n(raw.turn, 1, 1, TOTAL_TURNS + 1));
      // 能力の上限アップ: 保存の cap がある育成だけ 999 を超えて読む(無い古い育成は 999 のまま)
      const cap = capNorm(raw.cap); if (cap) out.cap = cap; else delete out.cap;
      out.stats = normStats(raw.stats, raw.species, STAT_ABS); KEYS.forEach(k => { out.stats[k] = Math.min(out.stats[k], statCapOf(out, k)); });
      out.hpMax = Math.round(n(raw.hpMax, HP_MAX0, 1, HP_MAX_CAP)); out.hp = Math.round(n(raw.hp, out.hpMax, 0, out.hpMax));
      for (const [k, lo, hi] of [['stress', 0, 100], ['ama', 0, LOYAL.half], ['fear', 0, LOYAL.half], ['pol', -3, 3], ['pp', -9, 9], ['pop', 0, 100], ['pts', 0, 1e9], ['ptsLost', 0, 1e6], ['lv', 1, LV_MAX], ['xp', 0, 1e4],
        ['aidBond', 0, BOND.max], ['tickets', 0, 99], ['pity', 0, 100], ['fame', 0, 1e7], ['fameTotal', 0, 1e7], ['beatEarned', 0, 1e7], ['issaMet', 0, ISSA.maxMeet], ['issaWon', 0, ISSA.maxMeet], ['debutLoss', 0, DEBUT_LOSS_MAX], ['crowns', 0, 9], ['rematchUsed', 0, REMATCH.max], ['idle', 0, 99], ['itemTurn', 0, TOTAL_TURNS + 1]]) out[k] = Math.round(n(raw[k], out[k], lo, hi));
      if (out.ar3 === 1) out.arrN = Math.round(n(raw.arrN, 0, 0, arrFor(rankBeta === 4).max)); // あつ流アレンジの使った回数(無い・壊れていれば0)
      if (out.ar3 === 1) { const d = raw.ds && typeof raw.ds === 'object' && !Array.isArray(raw.ds) ? raw.ds : null; // 弟子(無い・壊れていれば、おすすめの子・Lv 0。弟子入りより前に始めた育成もここで付く)
        out.ds = { i: d && Number.isInteger(d.i) && d.i >= 0 && d.i < out.team.length ? d.i : out.ds.i, lv: Math.round(n(d && d.lv, 0, 0, DISCIPLE.max)),
          tk: Math.round(n(d && d.tk, 0, 0, DISCIPLE.tkMax)), m: Math.round(n(d && d.m, 0, 0, 10)), ev: Math.round(n(d && d.ev, 0, 0, 999)) };
        const d2 = raw.ds2 && typeof raw.ds2 === 'object' && !Array.isArray(raw.ds2) ? raw.ds2 : null; // 二番弟子(無い・壊れていれば無し)
        if (d2 && Number.isInteger(d2.i) && d2.i >= 0 && d2.i < out.team.length && d2.i !== out.ds.i) out.ds2 = { i: d2.i, lv: Math.round(n(d2.lv, 0, 0, DISCIPLE.max2)), tk: Math.round(n(d2.tk, 0, 0, DISCIPLE.tkMax)) }; else delete out.ds2;
        const e = raw.dsEv && typeof raw.dsEv === 'object' && !Array.isArray(raw.dsEv) ? raw.dsEv : null; // 選ぶ前のイベント
        if (e && (e.who === 1 || (e.who === 2 && out.ds2))) out.dsEv = { who: e.who, lv: Math.round(n(e.lv, 0, 0, DISCIPLE.max2)), mile: DISCIPLE.miles.includes(e.mile) ? e.mile : 0 }; else delete out.dsEv;
        if (out.ds.lv >= DISCIPLE.max && !out.ds2 && !out.dsEv) { const i = dscRank(out.team, out.species).filter(x => x !== out.ds.i)[0]; if (Number.isInteger(i)) out.ds2 = { i, lv: 0, tk: 0 }; } } // 前の形(Lv10 まで)で一人前になっていた育成
      syncPol(out); // 育成方針は甘え度と恐れ度の差で決まる(r1115-059)。古い保存の pol・pp は読めるが、方針はここで決め直す
      // 賞金の桁を上げる前(印 fameV が無い)の途中の育成は、一度だけ ×FAME_SCALE。out.fameV は newRun の FAME_V なので二度は掛からない
      if (raw.fameV !== FAME_V) { out.fame = Math.round(clamp(out.fame * FAME_SCALE, 0, 1e7)); out.fameTotal = Math.round(clamp(out.fameTotal * FAME_SCALE, 0, 1e7)); }
      if (Array.isArray(raw.bond)) out.bond = out.bond.map((d, i) => Math.round(n(raw.bond[i], d, 0, BOND.max)));
      if (Array.isArray(raw.story)) out.story = out.story.map((d, i) => Math.round(n(raw.story[i], d, 0, 3)));
      const okTech = techsOf(raw.species).map(t => t.id);
      // 受け継いだ技の元の種(r1119-005・β3 の試しの育成だけが持つ)。種の名前と、その種の表にその技があるものだけ残す
      if (raw.techFrom && typeof raw.techFrom === 'object' && !Array.isArray(raw.techFrom)) { const tf = {}; Object.entries(raw.techFrom).slice(0, 64).forEach(([id, sp]) => { const cid = canonTechList([id])[0]; if (typeof cid === 'string' && typeof sp === 'string' && techById(sp, cid) && !okTech.includes(cid)) tf[cid] = sp; }); if (Object.keys(tf).length) out.techFrom = tf; }
      if (out.techFrom) okTech.push(...Object.keys(out.techFrom));
      if (Array.isArray(raw.techs)) { const rm = canonMastery(raw.mastery); out.techs = canonTechList(raw.techs).filter(t => okTech.includes(t)).slice(0, TECH_MAX); out.mastery = Object.fromEntries(out.techs.map(t => [t, Math.round(n(rm[t], 0, 0, 100))])); }
      { const by = normTechBy(raw.techBy, out.techs); if (by) out.techBy = by; } // だれから教わったか(足すだけ・無ければ持たない)
      { const sp0 = canonMastery(raw.masterySpent); out.masterySpent = {}; (out.techs || []).forEach(t => { const v = Math.round(n(sp0[t], 0, 0, MASTERY.max)); if (v > 0) out.masterySpent[t] = v; }); } // 熟練の使った量(あとでポイントに変える分・いまは 0)
      out.trainXp = {}; if (raw.trainXp && typeof raw.trainXp === 'object') Object.keys(raw.trainXp).forEach(key => { if (KEYS.some(k => key === `train:${k}`)) out.trainXp[key] = Math.round(n(raw.trainXp[key], 0, 0, 999)); });
      out.items = { sand: Math.round(n(raw.items && raw.items.sand, 0, 0, 99)), rainbow: Math.round(n(raw.items && raw.items.rainbow, 0, 0, 99)) };
      out.bag = {}; if (raw.bag && typeof raw.bag === 'object') { const es = Object.entries(raw.bag).filter(([k]) => ITEMS[k] && ITEMS[k].use === 'during'); for (const [k, v] of es) if (!ITEMS[k].gives) out.bag[k] = Math.round(n(v, 0, 0, 99)); for (const [k, v] of es) if (ITEMS[k].gives) addToBag(out.bag, k, Math.round(n(v, 0, 0, 99))); } // 詰め合わせは中身に開く(開ける手間をなくす前の保存に未開封が残っていても、中身を持っている扱いになる)。数が0の物は今までどおりキーごと残す
      for (const k of Object.keys(out.bag)) out.bag[k] = Math.min(99, out.bag[k]);
      out.carry = Array.isArray(raw.carry) ? raw.carry.filter(k => ITEMS[k] && ITEMS[k].use === 'before').slice(0, CARRY_MAX) : [];
      out.good = {}; if (raw.good && typeof raw.good === 'object') Object.keys(GOOD).forEach(k => { if (raw.good[k]) out.good[k] = true; });
      out.yosu = {}; if (raw.yosu && typeof raw.yosu === 'object') for (const k of ['sabori', 'utsu']) if (raw.yosu[k]) out.yosu[k] = { visits: Math.round(n(raw.yosu[k].visits, 0, 0, 9)) };
      const strs = (v, max) => (Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, max) : []);
      out.titles = strs(raw.titles, 64); out.wonNow = strs(raw.wonNow, 128); out.wonBefore = strs(raw.wonBefore, WON_MAX);
      for (const k of ['debutWon', 'issaDone', 'issaForce', 'issaSure', 'hirameki', 'acted', 'reacted', 'mealReady', 'special', 'freeMeal', 'fourDone', 'shBoost']) out[k] = raw[k] === true;
      out.mealOpts = out.mealReady && mealOptsOk(raw.mealOpts) ? raw.mealOpts.slice() : null; // 壊れた・無いときは null(画面は mealOpts() で同じくじを引く)
      out.elixir = raw.elixir && Number.isInteger(raw.elixir.d) && raw.elixir.d >= 0 && raw.elixir.d <= 3 ? { d: raw.elixir.d, turn: Math.round(n(raw.elixir.turn, 0, 0, TOTAL_TURNS + 1)) } : null;
      out.popTurn = Math.round(n(raw.popTurn, 0, 0, TOTAL_TURNS + 1)); // スタープルーンを使ったターン(無い・壊れている → 0)
      out.fruit = raw.fruit && KEYS.includes(raw.fruit.stat) ? { stat: raw.fruit.stat, turn: Math.round(n(raw.fruit.turn, 0, 0, TOTAL_TURNS + 1)) } : null;
      out.cond = raw.cond && typeof raw.cond === 'object' && ['injury', 'ill', 'away'].includes(raw.cond.kind) ? { kind: raw.cond.kind, left: Math.round(n(raw.cond.left, 1, 1, 9)) } : null;
      out.over = ['done', 'lost', 'gameover'].includes(raw.over) ? raw.over : null;
      out.storyEnd = ['good', 'bitter'].includes(raw.storyEnd) ? raw.storyEnd : null;
      if (Number.isInteger(raw.tevAt) && raw.tevAt >= 0 && raw.tevAt <= 60) out.tevAt = raw.tevAt; // 編成の子のイベントが出たターン(無ければ持たない)
      out.rivalMet = typeof raw.rivalMet === 'string' ? raw.rivalMet.slice(0, 24) : null;
      // 甘え度・恐れ度が何で動いたかの記録(r1119-019)。無い・壊れている → 持たない。形 { t, w, a, f } の物だけ・最後の8件
      if (Array.isArray(raw.lw)) { const lw = raw.lw.filter(x => x && typeof x === 'object' && Number.isFinite(Number(x.t)) && typeof x.w === 'string').slice(-8).map(x => ({ t: Math.round(n(x.t, 0, 0, 99)), w: x.w.slice(0, 16), a: Math.round(n(x.a, 0, 0, 50)), f: Math.round(n(x.f, 0, 0, 50)) })); if (lw.length) out.lw = lw; }
      out.rivalMetId = typeof raw.rivalMetId === 'string' && raw.rivalMetId ? raw.rivalMetId.slice(0, 96) : null; // 会ったライバルの個体の印(r1116-002・無い古いセーブは名前で引く)
      out.ending = raw.ending && typeof raw.ending === 'object' && ['bad', 'good', 'super'].includes(raw.ending.kind) ? { kind: raw.ending.kind, parties: partiesOf(raw.ending.kind), seen: raw.ending.seen === true } : null;
      out.aidLv = Math.round(n(raw.aidLv, out.aidLv, 1, 10));
      if (raw.techPick && typeof raw.techPick === 'object' && !Array.isArray(raw.techPick)) out.techPick = techPickNorm(raw.techPick, raw.species); // 技の升の選び(無い → 絞らない)
      out.aptBase = aptBaseNorm(raw.aptBase); // 合体円盤石から継いだ段数(無い → 0)
      out.aptUp = aptUpOf({ aptUp: raw.aptUp }); // 上げた段数(無い・壊れている → 0)。上げ方ごとの数も上限で切りそろえる
      // 覚醒・超覚醒(2026-11-13): 印 awake 0〜2・起きたターン・覚醒で上げた段・前触れ { k, turn }(無い・壊れている → 起きていない)
      out.awake = Math.round(n(raw.awake, 0, 0, 2)); out.awakeTurn = Math.round(n(raw.awakeTurn, 0, 0, TOTAL_TURNS + 1)); out.aptAwake = aptAwakeNorm(raw.aptAwake);
      out.omen = raw.omen && typeof raw.omen === 'object' && (raw.omen.k === 1 || raw.omen.k === 2) && raw.omen.k === out.awake + 1 ? { k: raw.omen.k, turn: Math.round(n(raw.omen.turn, out.turn, 1, TOTAL_TURNS)) } : null;
      out.aptLog = Object.fromEntries(Object.keys(DIST_UP.src).filter(k => k !== 'lin' || (raw.aptLog && raw.aptLog.lin != null)).map( /* lin は血統のお話で初めて上がったときに足す(無い記録は持たない・ミハリ #9365) */k => [k, Math.round(n(raw.aptLog && raw.aptLog[k], 0, 0, DIST_UP.src[k]))]));
      if (out.ax3) { const x = raw.ax3; const c = typeof x.c === 'string' ? x.c.slice(0, 3).replace(/[^ab_]/g, '_') : ''; out.ax3 = { e: Math.round(n(x.e, 0, 0, 999)), n: Math.round(n(x.n, 0, 0, 99)), c, ...(Number.isInteger(x.h) && x.h >= 0 && x.h <= 61 ? { h: x.h } : {}), ...(Number.isInteger(x.k) && x.k >= 0 && x.k <= 61 ? { k: x.k } : {}) }; } // 助手の独自の仕組み β3(無い・壊れた数 → 0)
      if (out.a2) { // ソラシド・きゅうこ・えるびんの独自の仕組み(無い・壊れた所は、まだ使っていない形に直す)
        const x = raw.a2; const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi; const T9 = TOTAL_TURNS + 1; const mem = (v) => (Array.isArray(v) ? v.filter((i, j, z) => int(i, 0, out.team.length - 1) && z.indexOf(i) === j) : []);
        const o = { n: Math.round(n(x.n, 0, 0, 99)), c: typeof x.c === 'string' ? x.c.slice(0, 3).replace(/[^ab_]/g, '_') : '', ...(x.v === 2 ? { v: 2 } : {}) }; // v … 2026-12-31 からの育成の印(無い → 前の並び・得意苦手なし)
        if (out.aid === 'sorashido') { if (int(x.st, 1, T9)) o.st = x.st; const seen = []; o.w = (Array.isArray(x.w) ? x.w : []).filter(w => w && typeof w === 'object' && int(w.t, 1, T9) && KEYS.includes(w.k)).slice(0, 4).map(w => ({ t: w.t, k: w.k, m: mem(w.m).filter(i => !seen.includes(i) && seen.length < AID2.sorashido.max && seen.push(i)), ...(w.late === 1 ? { late: 1 } : {}) })).filter(w => w.m.length); }
        if (out.aid === 'kyuko') { if (PERIODS.some(p => p.key === x.p)) o.p = x.p; const l = x.l && typeof x.l === 'object' ? x.l : null; o.l = l && int(l.t, 1, T9) ? { t: l.t, b: int(l.b, l.t, l.t + AID2.kyuko.ahead - 1) && KEYS.includes(l.k) ? l.b : null, k: KEYS.includes(l.k) ? l.k : null, ...(l.done === 1 ? { done: 1 } : {}) } : null; }
        if (out.aid === 'erubin') { o.h = mem(x.h); o.f = mem(x.f); o.g = int(x.g, 0, out.team.length - 1) ? x.g : null; o.b = x.b === 1 ? 1 : 0; o.d = Math.round(n(x.d, 0, 0, 9)); if (int(x.u, 1, T9)) o.u = x.u; }
        out.a2 = o;
      }
      out.astory = raw.astory && typeof raw.astory === 'object' ? { ep: Math.round(n(raw.astory.ep, 0, 0, 4)), path: ['good', 'bitter'].includes(raw.astory.path) ? raw.astory.path : null, done: raw.astory.done === true, ...(Number.isInteger(raw.astory.at) && raw.astory.at >= 0 && raw.astory.at <= 60 ? { at: raw.astory.at } : {}) } : out.astory;
      out.hints = Array.isArray(raw.hints) ? raw.hints.filter(h => h && typeof h === 'object' && typeof h.name === 'string').slice(0, 8).map(h => ({ aid: String(h.aid || ''), type: h.type === 'tech' ? 'tech' : 'assist', name: h.name.slice(0, 24) })) : [];
      out.battle = raw.battle && typeof raw.battle === 'object' && ['debut', 'junior', 'middle', 'pro', 'summit', 'cup'].includes(raw.battle.kind) ? clone(raw.battle) : null;
      out.last = raw.last && typeof raw.last === 'object' ? clone(raw.last) : null;
      out.shugyoUsed = raw.shugyoUsed && typeof raw.shugyoUsed === 'object' ? clone(raw.shugyoUsed) : {};
      // 修行の作り直し(2026-11-13): 技ごとの外した回数(無い → 0 回)・超修行の残り(無い → SHUGYO.superMax 回)
      out.techMiss = {}; if (raw.techMiss && typeof raw.techMiss === 'object' && !Array.isArray(raw.techMiss)) for (const [id0, v] of Object.entries(raw.techMiss)) { const id = techCanon(id0); if (okTech.includes(id) && Number.isFinite(Number(v)) && Number(v) > 0) out.techMiss[id] = Math.max(out.techMiss[id] || 0, Math.min(20, Math.round(Number(v)))); }
      out.superLeft = Math.round(n(raw.superLeft, superMaxOf(out), 0, superMaxOf(out)));
      if (EV) out.ev = EV.norm(raw.ev); // ランダムイベント(monhero-success-events.js)。読めなければ「出来事なし・状態なし」
      out.rivals = base.rivals; if (Array.isArray(raw.rivals)) out.rivals = newRun({ id: raw.id, species: raw.species, rivals: raw.rivals }).rivals;
      { const v = raw.rv1; if (v && typeof v === 'object' && !Array.isArray(v) && typeof v.name === 'string') { const hit = rivalByMark(out.rivals, v); if (hit) out.rv1 = { id: hit.id, name: hit.name, species: hit.species, kind: hit.kind, w: Math.round(n(v.w, 0, 0, 99)), l: Math.round(n(v.l, 0, 0, 99)), seen: Math.round(n(v.seen, 0, 0, TOTAL_TURNS)) }; } } // 無い・壊れた・候補から引けないときは項目なし(今までのくじ)
      { const v = raw.wish; if (v && typeof v === 'object' && !Array.isArray(v)) { const c = v.cur && typeof v.cur === 'object' && WISH.kinds.includes(v.cur.k) && Number.isInteger(v.cur.t) && (v.cur.k !== 'train' || KEYS.includes(v.cur.stat)) ? { k: v.cur.k, ...(v.cur.k === 'train' ? { stat: v.cur.stat } : {}), t: v.cur.t, n: Math.round(n(v.cur.n, 0, 0, 99)) } : null;
        out.wish = { cur: c, log: (Array.isArray(v.log) ? v.log : []).filter(x => x && WISH.kinds.includes(x.k) && Number.isInteger(x.t) && ['done', 'miss', 'no'].includes(x.r)).slice(0, WISH.start.length).map(x => ({ k: x.k, t: x.t, r: x.r })) }; } }
      if (raw.log && typeof raw.log === 'object') for (const k of [...new Set([...Object.keys(out.log), 'meal', 'items', 'rematch', 'astory'])]) {
        if (k !== 'tagTurns' && k !== 'issa' && raw.log[k] === undefined && out.log[k] === undefined) continue; if (k === 'tagTurns') { if (Array.isArray(raw.log.tagTurns)) out.log.tagTurns = out.log.tagTurns.map((d, i) => Math.round(n(raw.log.tagTurns[i], d, 0, 99))); } else if (k === 'issa') out.log.issa = strs(raw.log.issa, 9); else out.log[k] = Math.round(n(raw.log[k], 0, 0, 999)); }
      // 賞金ランク(2026-11-14 から)。無い・壊れた途中の育成は、いまの段で埋める(さかのぼってチケットを配らない)
      { const now = rankStepOf(out); const v = Number(raw.fameRank); out.fameRank = Number.isInteger(v) && v >= 0 && v <= now ? v : now; }
      if (out.mh05 === 1) out.amaHalf = raw.amaHalf === 1 ? 1 : 0; // みゅあの褒めの端数(β3 の試し)。無い・壊れたときは 0
      return out;
    };
    // 助手の連続イベント(EVENTS ②)。そのターンに出る話(1〜4・'special')か null。画面はターンのはじめに見せる
    const storyDue = (s) => {
      const a = s.astory || { ep: 0 }; if (s.over || s.battle) return null;
      // けが・病気・家出のあいだは出さない。ただし第4話は、ヒーローズファイナル(44ターン目〜)の前の最後のターンなら出す(結末が付かなくならないように・ミハリ #6869)
      if (s.cond && !(a.ep === 3 && s.turn >= 43)) return null;
      const p = periodOf(s.turn); const max = ASTORY.lvMax(num(s.aidLv, 1));
      if (a.ep >= 4 && !a.done && num(s.aidLv, 1) >= ASTORY.specialLv && s.storyEnd === 'good' && p.key === 'final' && p.at <= 2) return 'special';
      const next = ASTORY.eps[a.ep]; if (!next || next.ep > max) return null;
      return s.turn >= next.turn ? next.ep : null; // 決まったターンから(過ぎていれば次に出せるターンで)必ず出す(r1119-009)
    };
    // 話を見て2択を選ぶ(choice = 'a' | 'b')。3話の選び方で4話がいい結末(a)/ほろ苦い結末(b)に分かれる
    //   1話: a = 素質のいちばん高い能力 中+ / b = 忠誠 小+   2話: a = 体力 大+・助手の親密度 +10 / b = 主の能力 中+・ストレス 中+
    //   (中身の色は台本 scenario.js・asst-*.js が助手ごとに付ける。数の大きさは EVENTS §3 の物差し)
    const storyStep = (s0, choice) => {
      const ep = storyDue(s0); if (ep === null) return { state: s0, out: { ok: false } };
      let s = clone(s0); const c = choice === 'b' ? 'b' : 'a'; const out = { ok: true, ep, choice: c };
      const best = KEYS.slice().sort((x, y) => aptMult(s.species, y) - aptMult(s.species, x))[0];
      if (ep === 1) { if (c === 'a') addStat(s, best, unitOf(s, best)); else addLoyal(s, 3, 0, 'story'); }
      else if (ep === 2) { if (c === 'a') { recover(s, 0.3); addBond(s, 'aid', 10); } else { const top = top3Of(s.stats, s.species)[0]; addStat(s, top, unitOf(s, top)); addStress(s, 20); } }
      else if (ep === 3) { // 2026-11-15 社長 r1115-056: 3話にも1話と同じくらいの能力アップ(a = 素質のいちばん高い能力・b = いまいちばん高い能力)
        s.astory.path = c === 'a' ? 'good' : 'bitter'; addBond(s, 'aid', 10);
        const k3 = c === 'a' ? best : top3Of(s.stats, s.species)[0]; addStat(s, k3, unitOf(s, k3)); out.branch = true;
      }
      else if (ep === 4) { const r = storyEnd(s, s.astory.path || 'bitter'); s = r.state; out.end = s.storyEnd; }
      else if (ep === 'special') { s = markSpecial(s).state; s.astory.done = true; }
      if (a2Of(s) && (ep === 1 || ep === 2 || ep === 3)) { const c0 = String(s.a2.c || '').padEnd(3, '_'); s.a2.c = (c0.slice(0, ep - 1) + c + c0.slice(ep)).replace(/_+$/, ''); out.a2 = { c: s.a2.c }; } // ソラシド・きゅうこ・えるびん: 選び方を覚える
      if (ax3Of(s) && (ep === 1 || ep === 2 || ep === 3)) { // 助手の独自の仕組み β3: 選び方を覚える(効き方が変わる)
        const c0 = String(s.ax3.c || '').padEnd(3, '_'); s.ax3.c = (c0.slice(0, ep - 1) + c + c0.slice(ep)).replace(/_+$/, '');
        if (s.aid === 'mua' && ep === 2 && c === 'b') { s.ax3.e = Math.min(999, num(s.ax3.e) + AX3.mua.now2b); s.ax3.h = s.turn + AX3.mua.stop2b - 1; } // その場でエール+5・このターンと次のターンはたまらない
        out.ax3 = { e: num(s.ax3.e), c: s.ax3.c };
      }
      if (ax3Of(s) && ep === 4 && s.storyEnd === 'good') { // 4話のいい結末の追加(みゅあ=エール10以上で「声が届いた」・全能力 +0.25回ぶん/きき=一撃を使っていたら「あの岩の続き」)
        if (s.aid === 'mua' && num(s.ax3.e) >= AX3.mua.end4Need) { KEYS.forEach(k => addStat(s, k, unitOf(s, k) * AX3.mua.end4All)); out.ax3End = 'mua'; }
        if (s.aid === 'kiki' && num(s.ax3.n) >= 1) out.ax3End = 'kiki';
      }
      if (ep !== 'special') s.astory.ep = ep;
      s.astory.at = s.turn; // お話を見たターン(このターンは、はじめの出来事を出さない・1ターンに見せるイベントは最大2つ。r1119-009)
      if ((ep === 4 && num(s.aidLv, 1) < ASTORY.specialLv) || ep === 'special' || (ep === 4 && s.storyEnd !== 'good')) s.astory.done = true;
      s.log.astory = (s.log.astory || 0) + 1;
      // 画面に出す動いた数(能力は画面が前後の差で出す)。出来事の out.delta と同じ形
      const dl = {}; const df = (k, a, b) => { const x = Math.round(num(b) - num(a)); if (x) dl[k] = x; };
      df('hp', s0.hp, s.hp); df('stress', s0.stress, s.stress); df('loyal', loyalOf(s0), loyalOf(s)); df('bond', s0.aidBond, s.aidBond); df('pop', s0.pop, s.pop);
      out.delta = dl;
      return { state: s, out };
    };

    // シナリオの大会に勝ったときの上乗せ(TOURNAMENT §4b)
    const scenarioReward = (s, b, out) => {
      const aid = b.sys.slice(2); out.scenario = aid;
      if (aid === 'mua') { addStress(s, -30); addLoyal(s, 3, 0, 'story'); }
      else if (aid === 'kiki') { const top = top3Of(s.stats, s.species)[0]; addStat(s, top, 12); }
      else if (aid === 'momosuke') s.pop = clamp(s.pop + popGain(s, 10 * 1.5), 0, 100);
      else if (aid === 'dra') s.techs.forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + 10, 0, 100); });
      else if (aid === 'atsu') gainWinPts(s, 15);
      else if (aid === 'kyuko') KEYS.forEach(k => addStat(s, k, 3));
      else if (aid === 'sorashido') gainWinPts(s, 10);
      else if (aid === 'erubin') { addLoyal(s, 5, 0, 'story'); s.freeMeal = true; }
      if (b.star >= 3) { const t = `${SC_NAME[aid]}の優勝`; if (!s.titles.includes(t)) s.titles.push(t); }
    };
    // 助手のお話の4話の結末(1回の育成に1度)。kind = 'good'(いい結末)| 'bitter'(ほろ苦い結末)
    const storyEnd = (s0, kind) => {
      const s = clone(s0); const st = ASST_STORY[s.aid];
      if (!st || s.storyEnd || (kind !== 'good' && kind !== 'bitter')) return { state: s0, out: { ok: false } };
      s.storyEnd = kind;
      if (kind === 'good') { KEYS.forEach(k => addStat(s, k, unitOf(s, k) * STORY_GOOD_ALL)); s.hints = [...(Array.isArray(s.hints) ? s.hints : []), { aid: s.aid, type: st.good.hint, name: st.good.name }]; }
      else {
        const b = st.bitter;
        if (b.pop) s.pop = clamp(s.pop + popGain(s, b.pop), 0, 100);
        if (b.pts) gainPts(s, b.pts);
        if (b.stat) addStat(s, b.stat, unitOf(s, b.stat) * STORY_BIG);
        if (b.mastery) s.techs.forEach(t => { s.mastery[t] = clamp(num(s.mastery[t]) + b.mastery, 0, 100); });
        if (b.loyal) addLoyalRaw(s, Math.ceil(b.loyal / 2), Math.floor(b.loyal / 2));
      }
      const t = kind === 'good' ? 'お話の結末(いい結末)' : 'お話の結末(ほろ苦い結末)'; s.titles.push(`${s.aid}:${t}`);
      return { state: s, out: { ok: true, kind } };
    };
    // 特別な1話を見たら印を付ける。効き目はヒーローズファイナルの1回戦の試合だけ(battleMods が返す・対戦の芯に渡す)
    const markSpecial = (s0) => { const s = clone(s0); s.special = true; return { state: s, out: { ok: true } }; };
    const battleMods = (s) => {
      const m = s.special && s.battle && s.battle.kind === 'summit' && s.battle.round === 0 && ASST_STORY[s.aid] ? { ...ASST_STORY[s.aid].special } : {};
      if (s.battle && s.aid === 'mua' && ax3Pick(s, 3) === 'b') m.guts = num(m.guts) + AX3.mua.guts3b; // みゅあ β3・3話 b(お守り): 大会の試合ごとに自動で声援(ガッツ +5)
      const eve = s.battle && EV ? num(EV.mod(s, 'guts')) : 0; if (eve) m.guts = num(m.guts) + eve; // 出来事「大会の前の晩」で作戦を練った(そのターンの大会だけ)
      return m;
    };
    // 対戦の芯にそのまま渡す上乗せ(育てる子の側 A)。画面・サクセス側の印は外す。何も無ければ undefined(今までと同じ試合)
    const BUFF_KEYS = ['guts', 'hit1', 'crit', 'missCut', 'eva', 'noSulk'];
    // 編成のひらめきのアシスト(型 battle・いちばん高い段の1つだけ)+特別な1話を足し合わせ、対戦の芯の範囲で切る
    const BUFF_RANGE = { guts: [0, 50], hit1: [0, 0.5], crit: [0, 0.5], missCut: [0, 0.9], eva: [0, 0.5] };
    const battleBuffs = (s) => {
      if (!s.battle) return undefined;
      const m = {}; const put = (b) => Object.keys(b || {}).forEach(k => { if (k === 'noSulk') { if (b[k] === true) m.noSulk = true; return; } const r = BUFF_RANGE[k]; if (!r || !Number.isFinite(Number(b[k]))) return; const v = clamp(num(m[k]) + Number(b[k]), r[0], r[1]); m[k] = k === 'guts' ? Math.round(v) : Math.round(v * 1000) / 1000; });
      Object.keys(ASSISTS).filter(id => ASSISTS[id].type === 'battle').forEach(id => { if (capSum(id)) s.team.forEach(m => { const lv = assistLv(m, id); if (lv) put(aOf(id, 'buff', lv)); }); else { const lv = stayLv(s.team, id); if (lv) put(aOf(id, 'buff', lv)); } }); // 試合型は足し合わせ(r1115-107・試合の上下の幅 BUFF_RANGE まで)
      put(battleMods(s));
      const a = {}; BUFF_KEYS.forEach(k => { if (m[k] !== undefined) a[k] = m[k]; }); return Object.keys(a).length ? { A: a } : undefined; };
    const stayV = (s, id) => (capSum(id) ? stayNum(s, id) : (() => { const lv = stayLv(s.team, id); return lv ? aOf(id, 'v', lv) : 0; })());
    const popGain = (s, v) => Math.round(v * (s.good && s.good.star ? GOOD.star.pop : 1) * (v > 0 ? 1 + stayNum(s, 'ninki') / 100 : 1) * (v > 0 && s.popTurn === s.turn ? POP_TURN_MULT : 1) * (v > 0 && s.aid === 'mua' && ax3Of(s) ? AX3.mua.pop : 1)); // 🌟人気者のお手本: 上がる分だけ/みゅあ β3 の得意: 人気 ×1.2
    // 育成中に使うアイテム(1ターンに1個まで・ターンを使わない)。詰め合わせ(gives)は袋に入らない(入る時点で中身に開く)ので、ここで開けることはしない
    const useItem = (s0, key) => {
      const s = clone(s0); const it = ITEMS[key];
      if (!it || it.use !== 'during' || it.gives || num(s.bag[key]) <= 0 || s.itemTurn === s.turn || s.over) return { state: s0, out: { ok: false } };
      if (it.awake && !awakeItemOk(s, it.awake)) return { state: s0, out: { ok: false, why: 'awake' } };
      if (it.fruit && !fruitDayOk(s)) return { state: s0, out: { ok: false, why: 'fruit-day' } };
      if (Number.isInteger(it.elixir) && !fruitDayOk(s)) return { state: s0, out: { ok: false, why: 'elixir-day' } };
      if (loyalItemStop(s, it)) return { state: s0, out: { ok: false, why: 'utsu' } };
      s.bag[key] -= 1; s.itemTurn = s.turn;
      const fires = [];
      if (it.awake) { if (num(s.awake) < 1) fires.push(awakeApply(s, 1)); if (it.awake >= 2) fires.push(awakeApply(s, 2)); }
      if (it.hpFull) s.hp = s.hpMax;
      if (it.hp) recover(s, it.hp);
      if (it.cure) { s.yosu = {}; }
      if (it.loyal) addLoyalRaw(s, Math.ceil(it.loyal / 2), Math.floor(it.loyal / 2), 'item');
      if (it.ama || it.fear) addLoyalRaw(s, num(it.ama), num(it.fear), 'item');
      if (it.stress) addStress(s, it.stress);
      if (it.issaSure) s.issaSure = true;
      if (Number.isInteger(it.elixir)) s.elixir = { d: it.elixir, turn: s.turn };
      if (it.fruit) s.fruit = { stat: it.fruit, turn: s.turn };
      if (it.popTurn) s.popTurn = s.turn;
      if (it.hpMax) { s.hpMax = Math.min(HP_MAX_CAP, s.hpMax + it.hpMax); s.hp = Math.min(s.hpMax, s.hp + it.hpMax); }
      s.log.items = (s.log.items || 0) + 1;
      return { state: s, out: fires.length ? { ok: true, item: key, fires } : { ok: true, item: key } };
    };
    // 覚醒の実を使えるか(k = 1 覚醒の実・2 超覚醒の実)。超覚醒ずみには、どちらも使えない
    const awakeItemOk = (s, k) => (k >= 2 ? num(s.awake) < 2 : num(s.awake) < 1);
    // トレーニング用の実(このターンのトレーニングの伸び ×1.5)は、このターンにトレーニングできるときだけ(大会の日・もう動いた・体調不良・デビュー戦の再挑戦では無駄になるため。r1115-202 M7)
    const fruitDayOk = (s) => Boolean(s) && !s.battle && !s.acted && !s.cond && !(s.debutLoss > 0 && !s.debutWon);
    // 甘え度・恐れ度だけを上げる物(ブリーダーライセンス)は、「どんより」の間は何も上がらない。減るだけになるので使わせない(社長 2026-12-26 r1223-997)
    const loyalItemStop = (s, it) => Boolean(s && s.yosu && s.yosu.utsu && (it.ama || it.fear || it.loyal) && !it.cure);
    const itemUsable = (s, key) => { const it = ITEMS[key]; if (!it || it.use !== 'during' || it.gives || !s || s.over) return false; if (loyalItemStop(s, it)) return false; if ((it.fruit || Number.isInteger(it.elixir)) && !fruitDayOk(s)) return false; return it.awake ? awakeItemOk(s, it.awake) : true; };

    // ---- 助手からのお願い(WISH) ----
    // どの期にどのお願いを出すか(3種類を1回ずつ・育成の id で決まる)。能力はその時いちばん低い2つのどちらか
    const wishOrder = (s) => { const g = rngOf(s.id, 'wish'); const a = WISH.kinds.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(g() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const wishDue = (s) => {
      if (!s || !s.wish || s.wish.cur || s.over || s.battle) return null; const i = WISH.start.indexOf(s.turn); if (i < 0 || s.wish.log.some(x => x.t === s.turn)) return null;
      const k = wishOrder(s)[i]; if (k !== 'train') return { k, need: WISH.need[k], len: WISH.len, pts: WISH.pts };
      const low = KEYS.slice().sort((a, b) => s.stats[a] - s.stats[b]); return { k, stat: low[Math.floor(rngOf(s.id, 'wishStat', s.turn)() * 2)], need: WISH.need[k], len: WISH.len, pts: WISH.pts };
    };
    const wishAnswer = (s0, yes) => { const d = wishDue(s0); if (!d) return { state: s0, out: { ok: false } }; const s = clone(s0);
      if (yes) s.wish.cur = { k: d.k, ...(d.stat ? { stat: d.stat } : {}), t: s.turn, n: 0 }; else s.wish.log.push({ k: d.k, t: s.turn, r: 'no' }); return { state: s, out: { ok: true, yes: !!yes } }; };
    const wishView = (s) => { const c = s && s.wish && s.wish.cur; return c ? { ...c, need: WISH.need[c.k], left: Math.max(0, c.t + WISH.len - s.turn), pts: WISH.pts } : null; };
    const wishAdd = (s, k, stat) => { const c = s.wish && s.wish.cur; if (c && c.k === k && (k !== 'train' || c.stat === stat)) c.n += 1; };
    // ターンのはじめに見る: かなっていれば能力ポイントを渡す・6ターンたっていれば終わる(何も減らない)
    const wishCheck = (s0) => { const w = wishView(s0); if (!w || (w.n < w.need && w.left > 0)) return { state: s0, out: { r: null } }; const s = clone(s0); const r = w.n >= w.need ? 'done' : 'miss'; if (r === 'done') gainPts(s, WISH.pts); s.wish.log.push({ k: w.k, t: w.t, r }); s.wish.cur = null; return { state: s, out: { r, pts: r === 'done' ? WISH.pts : 0, wish: w } }; };
    // この育成のライバルと会う場面。{ key, turn } か null。見たら rv1Seen で印を付ける
    const rv1Scene = (s) => { if (!s || !s.rv1 || s.over || s.battle || !RV1_TURNS.includes(s.turn) || s.rv1.seen >= s.turn) return null; const { w, l } = s.rv1; return { key: s.turn === RV1_TURNS[0] && !w && !l ? 'first' : !w && !l ? 'none' : w > l ? 'up' : w < l ? 'down' : 'even', w, l, rival: rv1Of(s) }; };
    const rv1Seen = (s0) => { if (!s0.rv1) return s0; const s = clone(s0); s.rv1.seen = s.turn; return s; };
    const actW = (s0, a) => { const x = act(s0, a); if (x.out && x.out.ok && x.state.wish && x.state.wish.cur && a) { if (a.kind === 'train') wishAdd(x.state, 'train', a.stat); if (a.kind === 'shugyo') wishAdd(x.state, 'shugyo'); } return x; };
    const settleW = (s0, wins, use) => { const x = settle(s0, wins, use); if (x.out && x.out.ok && x.out.won && x.out.kind !== 'debut') wishAdd(x.state, 'cup'); return x; };

    // ---- ターンを閉じる(期末の強制大会・ヒーローズファイナル・デビュー戦の再挑戦をここで立てる) ----
    const endTurn = (s0) => {
      const s = clone(s0);
      if (s.over || s.battle) return { state: s, out: { ok: false } };
      if (!s.acted) return { state: s, out: { ok: false, why: 'not-acted' } };
      if (s.dsEv) { for (let i = 0; i < 3 && s.dsEv && dscOf(s); i++) if (!dscApply(s, dscAutoPick(s))) break; s.dsEv = null; } // あつの弟子のイベントを選ばずに進めた: おまかせ
      a2End(s); // ソラシド・きゅうこの独自の仕組み: 過ぎた予定・先読みを片づける(a2 の無い育成は何もしない)
      if (EV) EV.tick(s); // 出来事のひとときの状態を1ターン減らす(s.last を消す前)
      if (num(s.hp) >= Math.max(1, num(s.hpMax)) * LOYAL.turnHpLine) addLoyal(s, LOYAL.turnAma, 0, 'turnHp'); else addLoyal(s, 0, LOYAL.turnFear, 'turnLow');
      if (s.last && s.last.kind === 'retry') s.battle = { kind: 'debut', retry: s.debutLoss, round: 0 };
      else if (s.last && s.last.kind === 'cup') s.battle = { kind: 'cup', id: s.last.cup.id, sys: s.last.cup.sys, name: s.last.cup.name || null, star: s.last.cup.star, rival: s.last.cup.rival || null, round: 0 };
      else s.battle = forcedBattle(s);
      s.acted = false; s.reacted = false; s.issaDone = false; s.last = null; s.mealReady = false; s.mealOpts = null;
      // 大会の日は直前の育成の日とは別に1個使える。同じ大会中の再戦・同じ月の次の試合・復元ではリセットしない。
      if (s.battle) s.itemTurn = 0;
      else s.turn += 1;
      if (s.turn > TOTAL_TURNS) s.over = 'done';
      return { state: s, out: { ok: true, battle: s.battle } };
    };

    // ---- 大会の相手(TOURNAMENT §9・§15: 戦うのは1戦) ----
    const benchOf = (key) => num(BENCH_USE[key], 1500);
    // 第2版の大会の基準: その期のはじめは前の期の終わり、12月でその期の終わり(月でならす)
    const benchAt = (s) => { const pk = periodOf(s.turn).key; const prev = { junior: 'debut', middle: 'junior', pro: 'middle', final: 'pro' }[pk]; const cur = pk === 'final' ? 'pro' : pk; if (!prev || pk === 'final') return benchOf(cur); const m = monthOf(s.turn); return benchOf(prev) + (benchOf(cur) - benchOf(prev)) * m / 12; };
    const REG = Array.isArray(deps && deps.regulars) ? deps.regulars.filter(r => r && typeof r.cup === 'string' && speciesList.includes(r.species)) : [];
    const RIVALS_OK = (x) => x && typeof x === 'object' && speciesList.includes(x.species);
    const regularsOf = (cup) => REG.filter(r => r.cup === cup);
    const champOf = (cup) => REG.find(r => r.cup === cup && r.champ) || null;
    // 技の強さの目安: 威力 ×(1 + 命中/100)の上位2つの平均(DEBUT_TECH_FLOOR)
    const techPunch = (sp, ids) => {
      const own = techsOf(sp);
      const v = (Array.isArray(ids) ? ids : []).map(id => own.find(t => t && t.id === id)).filter(Boolean)
        .map(t => Math.max(0, num(t.power)) * Math.max(0.5, 1 + num(t.hit) / 100)).sort((x, y) => y - x).slice(0, 2);
      return v.length ? v.reduce((x, y) => x + y, 0) / v.length : 0;
    };
    // デビュー戦の相手の手かげん(相手は表の先頭から n 個の技で戦う。試合の画面と同じ)
    const debutEase = (s, sp, n) => {
      const mine = techPunch(s.species, s.techs); const foe = techPunch(sp, techsOf(sp).slice(0, n).map(t => t.id));
      return mine > 0 && foe > 0 ? clamp((mine / foe) * (mine / foe), DEBUT_TECH_FLOOR, 1) : 1;
    };
    // ---- 助手1人分のストーリー(data/monhero-success-arc.js・STORY-ARC.md) ----
    const ARCX = (deps && deps.arc) || (root && root.MONHERO_SUCCESS_ARC) || null;
    const ARC_ALL = ARCX && ARCX.ARC && typeof ARCX.ARC === 'object' ? ARCX.ARC : {};
    // since: 4 の助手(あつ・きき)は、β4 で始めた育成だけ(前の版の途中の育成は、最後まで今までどおり)。画面は arcOf(育成) で引く
    const arcOf = (s) => { const a = s ? ARC_ALL[s.aid] : null; return a && (!a.since || (s.rankBeta === 4 && a.since <= 4)) ? a : null; };
    const ARC = Object.freeze(Object.fromEntries(Object.entries(ARC_ALL).filter(([, a]) => a && !a.since)));
    const PARTY = ARCX && ARCX.PARTY && typeof ARCX.PARTY === 'object' ? ARCX.PARTY : PARTY0;
    // ヒーローズファイナルで助手が選ぶ相手(round 0〜2)。{ pick, who(常連か王者)| rival(この育成のライバル) }
    const summitPick = (s, round) => {
      const a = arcOf(s); const pick = a && Array.isArray(a.summit) && a.summit[round] ? a.summit[round] : (round === SUMMIT.length - 1 ? 'champ' : 'reg');
      const regs = regularsOf('peak').filter(r => !r.champ);
      if (pick === 'champ') return { pick, who: champOf('peak') };
      if (pick === 'rival') {
        const list = Array.isArray(s.rivals) ? s.rivals : [];
        const rv = rv1Of(s) || rivalByMark(list, { id: s.rivalMetId, name: s.rivalMet }) || list[0] || null;
        if (rv) return { pick, rival: rv };
        return { pick: 'strong', who: regs[regs.length - 1] || null };
      }
      return { pick, who: regs[round] || regs[0] || null };
    };
    // エンディングの判定(ヒーローズファイナルの最後の結果で決まる)
    const endingOf = (s, wonFinal) => (!wonFinal ? 'bad' : (num(s.aidBond) >= BOND.max && num(s.astory && s.astory.ep) >= 4 ? 'super' : 'good'));
    const partiesOf = (kind) => (Array.isArray(PARTY[kind]) ? PARTY[kind].map(n => Math.max(0, Math.round(num(n)))) : []);
    // エンディングを付ける: お祝いの能力をまとめて足す(画面は s.ending を見て順に見せる)
    const applyEnding = (s, kind, out) => {
      const parties = partiesOf(kind); const gain = {};
      parties.forEach(n => KEYS.forEach(k => { const b0 = s.stats[k]; addStat(s, k, n); gain[k] = (gain[k] || 0) + (s.stats[k] - b0); }));
      s.ending = { kind, parties, seen: false };
      { const a = arcOf(s); if (kind === 'super' && a && a.title && !s.titles.includes(a.title)) s.titles.push(a.title); }
      out.ending = kind; out.party = gain;
    };
    // 画面がエンディングを見せ終えたら(中断して戻っても、もう一度は見せない)
    const endingSeen = (s0) => { if (!s0 || !s0.ending) return { state: s0, out: { ok: false } }; const s = clone(s0); s.ending.seen = true; return { state: s, out: { ok: true } }; };
    const TYPE_OF = (deps && deps.types) || {};
    const DIST_OF = (sp) => { const m = deps && deps.monsters && deps.monsters[sp]; return m && Array.isArray(m.distAptitude) ? m.distAptitude : null; };
    const APT_RANK = Object.fromEntries(DIST_UP.grades.map((g, i) => [g, i]));

    // ---- 間合い適性を育成中に上げる(2026-11-13 社長: 修行のくじ・大会のごほうび・出来事の選択肢の全部) ----
    //   種類の表は書き換えず、サクセスモンに「上げた段数」s.aptUp = [零, 近, 中, 遠] を持たせる。試合と大会の出る条件は種類の段 + 上げた段数で見る
    //   上限は DIST_UP(1回の育成の合計・1つの間合い・M にできる数・上げ方ごと)。端末の値はそのまま信じず、ここと芯で切りそろえる
    const aptUpNorm = (v) => [0, 1, 2, 3].map(i => clamp(Math.round(num(Array.isArray(v) ? v[i] : 0)), 0, DIST_UP.per));
    const aptUpOf = (s) => {
      const up = aptUpNorm(s && s.aptUp); let over = up.reduce((a, b) => a + b, 0) - DIST_UP.total;
      for (let i = 3; i >= 0 && over > 0; i--) { const cut = Math.min(up[i], over); up[i] -= cut; over -= cut; } // 合計が上限を超えたら後ろの間合いから削る
      return up;
    };
    // サクセスモンのいまの間合い適性(G〜M の4つ)。M にできる数を超えた分は M の1つ下
    const aptGradesOf = (s) => {
      const G = DIST_UP.grades; const base = DIST_OF(s.species) || ['C', 'C', 'C', 'C']; const up = aptUpOf(s); let m = 0;
      return [0, 1, 2, 3].map(i => {
        const b = G.indexOf(base[i]); const aw = aptAwakeNorm(s.aptAwake)[i]; let k = Math.min(G.length - 1, (b < 0 ? G.indexOf('C') : b) + up[i] + aptBaseNorm(s.aptBase)[i] + aw);
        if (k === G.length - 1 && up[i] + aw > 0) { if (m >= DIST_UP.mMax) k -= 1; else m += 1; }
        return G[k];
      });
    };
    // 試合の芯へ渡す段数(継いだ分 + 育成で上げた分 + 覚醒の分)。芯がもう一度、上限で切りそろえる。合体で継ぐ段数もこれで数える(親の覚醒の分も入る)
    const aptSendOf = (s) => { const b = aptBaseNorm(s && s.aptBase); const w = aptAwakeNorm(s && s.aptAwake); return aptUpOf(s).map((n, i) => n + b[i] + w[i]); };
    // ---- 総合力(モンサク・TECH_POWER)。技ごとに { r: ランク 1〜5, a: 届く間合いのいちばん高い適性の段 }(ランキングの行もこの形で送る) ----
    const techRowsOf = (s) => {
      const G = DIST_UP.grades; const grades = aptGradesOf(s);
      return (Array.isArray(s.techs) ? s.techs : []).slice(0, TECH_MAX).map(id => techOfRun(s, id)).filter(Boolean).map((t) => { // 受け継いだ技も(techFrom の無い育成は自分の種の表だけ = 今までと同じ)
        const ds = (Array.isArray(t.dist) ? t.dist : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 3);
        const a = ds.length ? ds.map(d => grades[d]).sort((x, y) => G.indexOf(y) - G.indexOf(x))[0] : TECH_POWER.aptMid;
        return { r: techRank(t), a };
      });
    };
    const techPowerOfRows = (rows) => {
      const G = DIST_UP.grades; const mid = G.indexOf(TECH_POWER.aptMid);
      return (Array.isArray(rows) ? rows : []).reduce((acc, e) => { const i = G.indexOf(e && e.a); return acc + TECH_POWER.rank[clamp(Math.round(num(e && e.r, 1)), 1, 5) - 1] * (10 + ((i < 0 ? mid : i) - mid) * TECH_POWER.aptStep * 10) / 10; }, 0); // 10倍してから割る(小数の誤差を出さない)
    };
    // 6能力・Lv・忠誠・人気は助手マスモンと同じ重み(MASMON_CALC.power に技なしで聞く)+ 技の分
    const powerOverOf = (st) => KEYS.reduce((a, k) => a + Math.max(0, num(st && st[k]) - STAT_MAX), 0) * CAP_UP.powerOver; // 999 を超えた分(上限アップ)
    const powerOfParts = (o, rows) => Math.round(C.power({ stats: o.stats, masteries: [], lv: o.lv, loyal: o.loyal, pop: o.pop }) + powerOverOf(o.stats) + techPowerOfRows(rows));
    // 強さの段(案A・2026-11-14): 能力を今までどおり ×2.5 で数えた総合力と、今までの区切り(M 19,500)の段。芯が古くて無いときは新しい式で代える
    const powerClassicOf = (o) => (typeof C.powerClassic === 'function' ? C.powerClassic(o) : C.power(o));
    const powerOfPartsClassic = (o, rows) => Math.round(powerClassicOf({ stats: o.stats, masteries: [], lv: o.lv, loyal: o.loyal, pop: o.pop }) + techPowerOfRows(rows));
    const strengthRankOf = (p) => (typeof C.rankClassicOf === 'function' ? C.rankClassicOf(p) : C.rankOf(p).key);
    const powerOf = (s) => powerOfParts({ stats: s.stats, lv: s.lv, loyal: loyalOf(s), pop: s.pop }, techRowsOf(s));
    // 熟練の効き目(試合の芯の members[].techBoost)。熟練から自動 + 強化した段(s.techUp・いまは無い)
    const techBoostOf = (s) => {
      const o = {}; const r3 = (v) => Math.round(v * 1000) / 1000;
      (Array.isArray(s && s.techs) ? s.techs : []).forEach((id) => {
        const m = clamp(num(s.mastery && s.mastery[id]), 0, MASTERY.max) / MASTERY.max; if (m <= 0) return;
        o[id] = { pow: r3(m * MASTERY.boost.pow), hit: r3(m * MASTERY.boost.hit), guts: r3(m * MASTERY.boost.guts) };
      });
      return o;
    };
    // 試合の結果で熟練を足す。use = { 技id: その試合で使った回数 }(無ければ出場の分だけ)
    const gainMastery = (s, use) => {
      const u = use && typeof use === 'object' ? use : {};
      s.techs.forEach((t) => { const n = Math.max(0, Math.floor(num(u[t]))); s.mastery[t] = clamp(num(s.mastery[t]) + MASTERY.perCup + Math.min(MASTERY.perMatchCap, n * MASTERY.perUse), 0, MASTERY.max); });
    };
    // 試合の記録(芯の log)から A の技ごとの使った回数を数える
    const techUseOf = (log, side) => {
      const o = {}; (Array.isArray(log) ? log : []).forEach((e) => { if (e && e.ev === 'tech' && e.side === (side || 'A') && typeof e.move === 'string') o[e.move] = (o[e.move] || 0) + 1; }); return o;
    };
    // 合体で継ぐ段数(親2体は保存枠のマスモンの行。aptBase・aptUp が無ければ 0)
    const aptInherit = (a, b) => {
      const H = DIST_UP.inherit; const pa = aptSendOf(a || {}); const pb = aptSendOf(b || {});
      const o = [0, 1, 2, 3].map(i => Math.floor((pa[i] + pb[i]) / 4) + (pa[i] >= H.same && pb[i] >= H.same ? H.bonus : 0));
      let over = o.reduce((x, y) => x + y, 0) - H.total;
      while (over > 0) { const i = [0, 1, 2, 3].filter(d => o[d] > 0).sort((x, y) => o[x] - o[y] || y - x)[0]; o[i] -= 1; over -= 1; } // 小さい間合いから削る
      return o;
    };
    // 1段上げられるか(上げ方 src = 'quest' | 'cup' | 'event' ごとの上限も見る)
    const aptUpRoom = (s, d, src) => {
      if (!Number.isInteger(d) || d < 0 || d > 3) return false;
      const up = aptUpOf(s); const log = s.aptLog || {}; const G = DIST_UP.grades;
      if (up.reduce((a, b) => a + b, 0) >= DIST_UP.total || up[d] >= DIST_UP.per) return false;
      if (DIST_UP.src[src] != null && num(log[src]) >= DIST_UP.src[src]) return false;
      const now = aptGradesOf(s)[d]; if (now === 'M') return false;
      if (G.indexOf(now) === G.length - 2 && aptGradesOf(s).filter(g => g === 'M').length >= DIST_UP.mMax) return false;
      return true;
    };
    // 1段上げる(上げたら true)。s を直接変える(act・settle・出来事の中で使う)
    const addAptUp = (s, d, src) => {
      if (!aptUpRoom(s, d, src)) return false;
      const up = aptUpOf(s); up[d] += 1; s.aptUp = up;
      s.aptLog = { ...(s.aptLog || {}), [src]: num((s.aptLog || {})[src]) + 1 };
      return true;
    };

    // ---- 覚醒・超覚醒(2026-11-13 社長)。画面はターンのはじめに awakeOpen(s, 'start')、ターンを閉じる前に awakeOpen(s, 'end') を呼ぶ ----
    //   くじ・起きる中身は決まった乱数(育成の id + ターン + 段)。何度呼んでも同じ結果(前触れ・起きたターンは保存に残る)
    const awakeNext = (s) => (num(s.awake) >= 2 ? 0 : Math.round(num(s.awake)) + 1);
    const awakeCanRoll = (s) => {
      const k = awakeNext(s); if (!k || s.over || s.omen) return false;
      if (!AWAKE.periods[k - 1].includes(periodOf(s.turn).key)) return false;
      return !(k === 2 && num(s.awakeTurn) >= s.turn); // 覚醒したターンには超覚醒のくじを引かない
    };
    // 上げる間合い: いまの適性が高い順 → 覚えている技が多く届く順 → 近・中・遠・零。M の間合いは飛ばす
    const awakePick = (s, n) => {
      const G = DIST_UP.grades; const g = aptGradesOf(s); const own = techsOfRun(s);
      const reach = [0, 1, 2, 3].map(d => own.filter(t => Array.isArray(t.dist) && t.dist.includes(d)).length);
      const room = AWAKE.aptMax - aptAwakeNorm(s.aptAwake).reduce((a, b) => a + b, 0);
      return AWAKE.order.filter(d => g[d] !== 'M').sort((a, b) => (G.indexOf(g[b]) - G.indexOf(g[a])) || (reach[b] - reach[a]) || (AWAKE.order.indexOf(a) - AWAKE.order.indexOf(b))).slice(0, Math.max(0, Math.min(n, room)));
    };
    const awakeApply = (s, k) => {
      const add = AWAKE.add[k - 1]; const ups = {};
      KEYS.forEach(key => { const was = s.stats[key]; s.stats[key] = clamp(was + add, 0, statCapOf(s, key)); ups[key] = s.stats[key] - was; });
      const before = aptGradesOf(s); const picks = awakePick(s, AWAKE.apt[k - 1]); const w = aptAwakeNorm(s.aptAwake);
      picks.forEach(d => { w[d] += 1; }); s.aptAwake = w;
      const after = aptGradesOf(s);
      s.awake = k; s.awakeTurn = s.turn; s.omen = null;
      return { kind: k, add, ups, apt: picks.map(d => ({ dist: d, from: before[d], to: after[d] })) };
    };
    // when = 'start'(ターンのはじめ: 前のターンの前触れなら起きる・くじを引く)/ 'end'(最後の期で当たった前触れを、そのターンの終わりに起こす)
    //   out.fire … 起きた中身(画面は演出を出す)/ out.omen … 前触れが出た段(1・2)/ 何もなければ {}
    const awakeOpen = (s0, when = 'start') => {
      const s = clone(s0); if (!s.stats) return { state: s, out: {} };
      if (s.omen && s.omen.k === awakeNext(s)) {
        if (when === 'start' && s.omen.turn < s.turn) return { state: s, out: { fire: awakeApply(s, s.omen.k) } };
        if (when === 'end' && s.omen.turn === s.turn && periodOf(s.turn).key === 'final') return { state: s, out: { fire: awakeApply(s, s.omen.k) } };
        return { state: s, out: { omen: s.omen.k } };
      }
      if (s.omen) s.omen = null; // 段が合わない前触れ(壊れた保存)は捨てる
      if (when !== 'start' || !awakeCanRoll(s)) return { state: s, out: {} };
      const k = awakeNext(s);
      if (rngOf(s.id, s.turn, 'awake', k)() < AWAKE.rate[k - 1]) { s.omen = { k, turn: s.turn }; return { state: s, out: { omen: k } }; }
      return { state: s, out: {} };
    };

    // ---- 成長のピーク(C.peakOf の区間。2026-11-13 社長: 予告・始まり・終わりを助手が教える・ピーク中は燃え上がる演出) ----
    //   ピークのターン = 区間に入るターン(デビュー期・最後の期は除く。出来事 ev.self.peakin / peakout と同じ数え方)
    //   peakInfo(s) → { state: 'soon'(あと1〜3ターンで始まる)|'in'(ピーク中)|null, left(ピーク中の残りターン・このターンを含む), in(始まるまでのターン), from, to }
    const peakTurnsOf = (s) => {
      const pk = peakOfSuc(s.type); const out = [];
      for (let t = 2; t <= TOTAL_TURNS; t++) { const k = periodOf(t).key; if (k === 'debut' || k === 'final') continue; const f = (t - 1) / TOTAL_TURNS; if (f >= pk.from && f < pk.to) out.push(t); }
      return out;
    };
    const peakInfo = (s) => {
      const T = s && Number.isInteger(s.type) ? peakTurnsOf(s) : []; if (!T.length) return { state: null };
      const from = T[0]; const to = T[T.length - 1];
      if (s.turn >= from && s.turn <= to) return { state: 'in', left: to - s.turn + 1, from, to };
      if (s.turn < from && from - s.turn <= 3) return { state: 'soon', in: from - s.turn, from, to };
      return { state: null, from, to };
    };

    // その月の大会の並び(札)。ライバルは月のはじめ(並びを見せる時)に決まる
    const monthOf = (turn) => { const p = periodOf(turn); return p.key === 'debut' ? 7 + p.at : p.at; }; // 1ターン = 1か月(デビューは8〜12月)
    // きゅうこのピークの大会: 成長のピーク(いちばん伸びる区間)に入った最初のターン(1回の育成に1度)
    const peakTurn = (s) => { const pk = peakOfSuc(s.type); const f = (s.turn - 1) / TOTAL_TURNS; const f0 = (s.turn - 2) / TOTAL_TURNS; return s.turn > 1 && f >= pk.from && f < pk.to && !(f0 >= pk.from) && periodOf(s.turn).key !== 'debut' && periodOf(s.turn).key !== 'final'; };
    // 大会の賞金を決める式は1つだけ(一覧・受付・参加確認と決着が同じ値を通る。r1115-207 N1)。
    //   ふだんの大会: 月の1つ目=銀(その期の星どおり)・2つ目=銅(銀の半分・50G で丸める。2026-11-14 社長 案C)。決まった大会は表の額。
    //   例外: 月の1つ目で名前が CUP_GOLD の大会は金(ジュニア基準の額 × 期の倍率)。銅は今までどおり銀の半分(資料でも なないろ杯は銅 1,250)
    //   2つ目の sys は期・月ごとに1つに決まるので、保存の id(期:月:sys:星)と sys から決め直せる(途中の育成の保存は変えない)
    const CUP_SEASON_SYS = ['spring', 'summer', 'autumn', 'winter'];
    const secondCupSysOf = (pk, m) => { const yrow = CUP_STAR[pk] ? YEAR[m - 1] : null; if (!yrow || !yrow.length) return null; return CUP_SEASON_SYS.includes(yrow[1]) && pk !== 'junior' ? 'normal' : yrow[1]; };
    const goldCupBaseOf = (pk, m, sys) => { const yrow = CUP_STAR[pk] ? YEAR[m - 1] : null; if (!yrow || yrow[0] !== sys) return 0; return CUP_GOLD[cupNameAt(pk, m, 0, sys)] || 0; }; // 金の大会なら ジュニア基準の額・なければ 0
    const cupPrizeOf = (pk, m, sys, star) => {
      const ex = EX_BY_SYS[sys]; if (ex) return num(ex.prize);
      const gold = goldCupBaseOf(pk, m, sys); if (gold) return Math.round(gold * PERIOD_PRIZE[pk]);
      const base = Math.round(CUP_PRIZE[star] * PERIOD_PRIZE[pk]);
      return sys === secondCupSysOf(pk, m) ? Math.round(base / 2 / 50) * 50 : base;
    };
    const SMILE_MAX = 1.3; // 笑顔の大会(scmua): 勝つと 機嫌がよいほど ×1.0〜1.3
    const cupsOf = (s) => {
      const p = periodOf(s.turn);
      if (!CUP_STAR[p.key] && !(s.aid === 'kyuko' && peakTurn(s))) return [];
      if (s.over) return [];
      if (p.key === 'final') return []; // 最後の期(5ターン)はふだんの大会を出さない。1・2ターン目は仕上げ、3〜5ターン目はヒーローズファイナルだけ(r1115-087)
      const m = monthOf(s.turn);
      // ふだんの大会は銀と銅の2つ(2026-11-14 社長「基本は参考どおり」・参考の並び)。1つ目=銀(その期の星どおりの賞金)・2つ目=銅(銀の半分)
      //   季節の月(3・6・9・12)の2つ目は、ジュニアは四季の大会・ミドルとプロは「ふつうの大会」。プロ6月だけ夏のヒーロー記念(👑)が加わる。
      //   系統(タイプ)の大会は、ミドル7月に「うちの主タイプと副タイプ」だけ(宝石の記念の「下の優勝で」はこれを見る)
      const SEASON_SYS = ['spring', 'summer', 'autumn', 'winter'];
      const yrow = CUP_STAR[p.key] ? YEAR[m - 1] : [];
      const sysList = yrow.length ? [yrow[0], SEASON_SYS.includes(yrow[1]) && p.key !== 'junior' ? 'normal' : yrow[1]] : [];
      if (yrow.length && p.key === 'pro' && yrow.includes('herosummer')) sysList.push('herosummer');
      if (yrow.length && p.key === 'middle' && m === 7) { const t = TYPE_OF[s.species]; if (t && t.main && CUP_SYS[t.main]) sysList.push(t.main); }
      const list = sysList.map((sys, i) => {
        const star = sys === 'herosummer' ? 4 : CUP_STAR[p.key];
        const name = cupNameAt(p.key, m, i, sys) || (deps && deps.cupNames && deps.cupNames[sys]) || sys;
        return { id: `${p.key}:${m}:${sys}:${star}`, sys, star, name, prize: cupPrizeOf(p.key, m, sys, star), index: i, ...(CUP_GOLD[name] ? { grade: 'gold' } : {}) }; // 金の大会は札の格も金にする
      });
      // 大会の第2版: 決まった期・月の大会(四大大会・季節の賞・間合いの2段・選抜→記念・宝石の記念・ジュニアの大一番)
      EX_CUPS.forEach((d) => { if (d.p === p.key && d.m === m) list.push({ id: `${p.key}:${m}:${d.sys}:${d.star}`, sys: d.sys, star: d.star, ex: true, name: d.name, grade: d.grade, hard: !!d.hard, prize: d.prize, index: list.length }); });
      // シナリオの大会(その助手の育成だけ)
      (SC_CUPS[s.aid] || []).forEach((d, k) => {
        const hit = d.peak ? peakTurn(s) : (d.p === p.key && d.m === m);
        if (!hit) return;
        let star = d.star; if (s.aid === 'momosuke' && p.key === 'pro' && s.pop >= 50) star = 3; // 人気 50 以上で ★★★
        const sys = `sc${s.aid}`;
        list.push({ id: `${p.key}:${m}:${sys}:${star}:${k}`, sys, star, scenario: true, name: SC_NAME[s.aid], prize: cupPrizeOf(p.key, m, sys, star), ...(sys === 'scmua' ? { prizeMax: Math.round(cupPrizeOf(p.key, m, sys, star) * SMILE_MAX) } : {}), index: list.length });
      });
      const rv = rivalOf(s, list.length); if (rv) list[rv.cup].rival = rv.rival;
      // ミドル7月は副タイプの杯も出す(社長 2026-12-26 r1223-990: 副タイプの記念大会の条件になる杯が日程に無く、出る道が無かった)。
      //   ふつうのライバルのくじのあとに足すので、主タイプの杯・並び・ライバルは前のまま(途中の育成で開いても変わらない)
      if (p.key === 'middle' && m === 7) { const t = TYPE_OF[s.species]; const sys = t && t.sub !== t.main ? t.sub : null; if (sys && CUP_SYS[sys] && !list.some(c => c.sys === sys)) { const star = CUP_STAR[p.key]; list.push({ id: `${p.key}:${m}:${sys}:${star}`, sys, star, name: cupNameAt(p.key, m, list.length, sys) || sys, prize: cupPrizeOf(p.key, m, sys, star), index: list.length, subType: true }); } }
      // ダービーと四大大会の決勝にはライバルを確定で出す(候補がいるときだけ。抽選のライバルと重なったら確定の方を残す)
      list.forEach(c => { if (c.sys === 'derby' || (EX_BY_SYS[c.sys] && EX_BY_SYS[c.sys].four)) { const fr = rivalForcedOf(s, c.sys); if (fr) c.rival = fr; } });
      return list.map(c => ({ ...c, entry: canEnter(s, c), done: s.wonNow.includes(`${c.sys}:${c.star}`) || s.wonBefore.includes(`${c.sys}:${c.star}`) }));
    };
    // ライバルの印(大会の札・対戦に付ける表示と照合のための情報。強さや技は候補そのものから引く)
    const rivalMarkOf = (r) => ({ name: r.name, breeder: typeof r.breeder === 'string' ? r.breeder : null, kind: r.kind, species: r.species, id: typeof r.id === 'string' && r.id ? r.id : null, ...(typeof r.icon === 'string' && r.icon ? { icon: r.icon } : {}), ...(typeof r.profileFrame === 'string' && r.profileFrame ? { profileFrame: r.profileFrame } : {}), ...(Array.isArray(r.colors) && r.colors.some(Boolean) ? { colors: r.colors.slice(0, 6) } : {}) });
    const rivalOf = (s, n) => {
      const list = Array.isArray(s.rivals) ? s.rivals : []; if (!list.length || !n) return null;
      const rng = rngOf(s.id, s.turn, 'rival'); if (rng() >= RIVAL.rate) return null;
      const pick = list[Math.floor(rng() * list.length)]; const r = rv1Of(s) || pick; // 1人に決めた育成は、いつも同じライバル(くじの引き方・出る割合は同じ)
      return { cup: Math.floor(rng() * n), rival: rivalMarkOf(r) };
    };
    // 大一番の決勝ライバル(2026-11-16 社長): モンスターダービーと四大大会は、候補がいればライバルが必ず出る。
    //   専用の乱数列で引くので、ふだんの大会の抽選(上の rivalOf)には影響しない。候補がいなければ null(相手は今までどおり大会の常連)
    const rivalForcedOf = (s, sys) => {
      const list = Array.isArray(s.rivals) ? s.rivals : []; if (!list.length) return null;
      const rng = rngOf(s.id, s.turn, 'rivalEx', sys);
      const pick = list[Math.floor(rng() * list.length)]; return rivalMarkOf(rv1Of(s) || pick);
    };
    // 出る条件(TOURNAMENT §5)。{ ok, why }
    const canEnter = (s, c) => {
      const ex = EX_BY_SYS[c.sys];
      if (ex) {
        const nd = ex.need || {};
        if (nd.rank && rankStepOf(s) < nd.rank) return { ok: false, why: 'rank', need: nd.rank, needName: rankNameOf(nd.rank), needG: rankNeedG(nd.rank) };
        if (nd.stat && ex.stat && s.stats[ex.stat] < nd.stat) return { ok: false, why: 'stat', need: nd.stat, stat: ex.stat };
        if (ex.type) { const t = TYPE_OF[s.species]; if (t && t.main !== ex.type && t.sub !== ex.type) return { ok: false, why: 'type' }; } // タイプ違いは優勝の条件より先に知らせる(優勝しても出られない)
        if (nd.won && !s.wonNow.includes(nd.won)) { const [ws, wst] = nd.won.split(':'); return { ok: false, why: 'won', wonSys: ws, wonName: (EX_BY_SYS[ws] && EX_BY_SYS[ws].name) || cupNamesOf(ws, num(wst))[0] || (deps && deps.cupNames && deps.cupNames[ws]) || ws }; }
        return { ok: true };
      }
      const sy = CUP_SYS[c.sys] || {};
      if (sy.stat && s.stats[sy.stat] < (CUP_NEED.stat[c.star] || 0)) return { ok: false, why: 'stat', need: CUP_NEED.stat[c.star], stat: sy.stat };
      if ((sy.stat || sy.dist !== undefined) && c.star >= 2 && !s.wonNow.includes(`${c.sys}:${c.star - 1}`)) return { ok: false, why: 'chain', wonNames: cupNamesOf(c.sys, c.star - 1) };
      if (sy.dist !== undefined && c.star >= 2) { const d = aptGradesOf(s); if ((APT_RANK[d[sy.dist]] || 0) < APT_RANK.C) return { ok: false, why: 'dist' }; }
      if (sy.type) { const t = TYPE_OF[s.species]; if (t && t.main !== sy.type && t.sub !== sy.type) return { ok: false, why: 'type' }; if (c.star >= 3 && !s.wonNow.includes(`${c.sys}:2`)) return { ok: false, why: 'chain', wonNames: cupNamesOf(c.sys, 2) }; }
      if (c.scenario) {
        if (s.aid === 'kiki' && s.stats.pow < 400 && s.stats.wise < 400) return { ok: false, why: 'stat', need: 400, stat: 'pow', stat2: 'wise' };
        if (s.aid === 'dra' && s.techs.length < 3) return { ok: false, why: 'techs', need: 3 };
        if (s.aid === 'sorashido' && num(s.log.cond) > 0) return { ok: false, why: 'cond' };
        if (s.aid === 'erubin' && loyalOf(s) < 70) return { ok: false, why: 'loyal', need: 70 };
        return { ok: true };
      }
      if (c.sys === 'normal' && c.star >= 3 && s.fameTotal < CUP_NEED.fameNormal3) return { ok: false, why: 'fame', need: CUP_NEED.fameNormal3 };
      if (c.sys === 'herosummer' && s.fameTotal < CUP_NEED.fameCrown) return { ok: false, why: 'fame', need: CUP_NEED.fameCrown };
      return { ok: true };
    };

    // 第2版の大会に勝ったときのごほうび。四大大会を4つ全部勝つと、最後の大会のあとに「四大大会制覇」(一度きり)
    // 大会に勝ったときにもらうアイテム(2026-11-14 社長「このまま作る」: 直接のごほうびは残し、アイテムを上乗せ)。
    //   ふつうの大会: ★ オイル/★★ その能力の実/★★★ その能力の実+オイリーオイル/👑 得意の間合いの秘薬+得意の能力の実
    //   第2版の大会: rw.bag に加えて rw.fruitTop(得意の能力の実)・rw.elixirTop(得意の間合いの秘薬)。得意はいまの能力・適性で決める
    const topStatOf = (s) => top3Of(s.stats, s.species)[0];
    const topDistOf = (s) => { const G = DIST_UP.grades; const g = aptGradesOf(s); let best = 0; g.forEach((x, i) => { if (G.indexOf(x) > G.indexOf(g[best])) best = i; }); return best; };
    const cupItemsOf = (s, sys, star) => {
      const o = {}; const add = (k, n) => { if (ITEMS[k] && n > 0) o[k] = num(o[k]) + n; };
      const ex = EX_BY_SYS[sys];
      if (ex) { const rw = ex.rw || {}; if (rw.bag) Object.entries(rw.bag).forEach(([k, n]) => add(k, n)); if (rw.fruitTop) add(`fruit_${topStatOf(s)}`, rw.fruitTop); if (rw.elixirTop) add(`elixir${topDistOf(s)}`, rw.elixirTop); return o; }
      const st = (CUP_SYS[sys] || {}).stat; const fk = `fruit_${KEYS.includes(st) ? st : topStatOf(s)}`;
      if (star === 1) add('oil', 1);
      else if (star === 2) add(fk, 1);
      else if (star === 3) { add(fk, 1); add('oilyoil', 1); }
      else if (star >= 4) { add(`elixir${topDistOf(s)}`, 1); add(`fruit_${topStatOf(s)}`, 1); }
      return o;
    };
    const giveItems = (s, items, out) => { const e = Object.entries(items || {}); if (!e.length) return; e.forEach(([k, n]) => { addToBag(s.bag, k, n); }); out.gotItems = { ...(out.gotItems || {}), ...items }; }; // 詰め合わせが渡されても中身で入る(addToBag)
    const exReward = (s, ex, out, ptsMul = 1) => {
      const rw = ex.rw || {}; const got = {};
      if (rw.all) KEYS.forEach(k => addStat(s, k, rw.all));
      if (rw.stat) for (const [k, v] of Object.entries(rw.stat)) addStat(s, k, v);
      if (rw.loy) addLoyalRaw(s, Math.ceil(rw.loy / 2), Math.floor(rw.loy / 2));
      if (rw.pts) gainWinPts(s, rw.pts * ptsMul);
      if (rw.pop) s.pop = clamp(s.pop + popGain(s, rw.pop), 0, 100);
      if (rw.hpMax) { s.hpMax = Math.min(HP_MAX_CAP, s.hpMax + rw.hpMax); s.hp = Math.min(s.hpMax, s.hp + rw.hpMax); }
      Object.assign(got, cupItemsOf(s, ex.sys, ex.star)); for (const [k, n] of Object.entries(got)) s.bag[k] = num(s.bag[k]) + n;
      if (Number.isInteger(rw.apt) && addAptUp(s, rw.apt, 'cup')) out.aptUp = { dist: rw.apt, grade: aptGradesOf(s)[rw.apt] };
      if (rw.title && !s.titles.includes(rw.title)) s.titles.push(rw.title);
      if (Object.keys(got).length) out.gotItems = got;
      out.exReward = { ...rw };
      if (ex.four && !s.fourDone && EX_CUPS.filter(c => c.four).every(c => s.wonNow.includes(`${c.sys}:${c.star}`))) {
        s.fourDone = true; KEYS.forEach(k => addStat(s, k, FOUR_DONE.all)); gainWinPts(s, FOUR_DONE.pts); s.pop = clamp(s.pop + popGain(s, FOUR_DONE.pop), 0, 100);
        if (!s.titles.includes(FOUR_DONE.title)) s.titles.push(FOUR_DONE.title); out.fourDone = { ...FOUR_DONE };
      }
    };
    // 大会の予想(受付の札): 自分の6能力の合計 ÷ 相手の強さ(ゆらぎは入れない。ライバルの倍率は実戦と同じに入れる)。敵の数字は見せず、ことばだけ返す
    const FORECAST = Object.freeze([[1.25, 'easy', '楽勝'], [1.06, 'good', '有利'], [0.94, 'even', '互角'], [0.8, 'hard', '苦戦'], [0, 'none', '勝ち目なし…']]);
    const forecastOf = (s, c) => {
      if (!c) return null; const pk = periodOf(s.turn).key; const ex = EX_BY_SYS[c.sys];
      const opp = ex ? benchAt(s) * ex.str * (c.rival ? RIVAL.str : 1) : benchOf(pk === 'final' ? 'pro' : pk) * (c.sys === 'scatsu' ? STAR_MULT[4] : (STAR_MULT[c.star] || 1)) * (c.rival ? RIVAL.str : 1);
      const ratio = sumOf(s.stats) / Math.max(1, opp);
      let f = FORECAST.find(([min]) => ratio >= min) || FORECAST[FORECAST.length - 1];
      if (ex && ex.hard && ratio < 1.1) f = FORECAST[4]; // 大一番・最後の四大大会は、よほど勝っていないと「勝ち目なし…」
      return { key: f[1], label: f[2] };
    };
    const fourWinsOf = (s) => EX_CUPS.filter(c => c.four && s.wonNow.includes(`${c.sys}:${c.star}`)).length;
    // 戦う1体(王者かライバル。ヒーローズファイナルは1・2戦目が常連・決勝が王者)
    const cupOfBattle = (b) => (b.kind === 'cup' ? b.sys : b.kind === 'summit' ? 'peak' : (FORCED[b.kind] && FORCED[b.kind].cup) || 'normal');
    const opponentsOf = (s) => {
      const b = s.battle; if (!b) return [];
      const rng = rngOf(s.id, s.turn, 'opp', b.kind, b.retry || 0, b.round || 0, ...(b.reroll ? ['re', b.reroll] : []));
      let sum; let gear; let who = null;
      const cup = cupOfBattle(b); const regs = regularsOf(cup);
      let sp0 = null; // ヒーローズファイナル: 助手が選んだ相手(STORY-ARC §3)。強さはいままでどおり
      if (b.kind === 'summit') { sum = benchOf('summit') * SUMMIT[b.round].mult; gear = OPP_GEAR.final; sp0 = summitPick(s, b.round); who = sp0.who || null; }
      else if (b.kind === 'debut') { sum = benchOf('debut') * STAR_MULT[1] * Math.max(DEBUT_RETRY_FLOOR, 1 - DEBUT_RETRY_WEAKEN * (b.retry || 0)); gear = OPP_GEAR.debut; who = champOf(cup); }
      else if (b.kind === 'cup' && EX_BY_SYS[b.sys]) { const pk = periodOf(s.turn).key; sum = benchAt(s) * EX_BY_SYS[b.sys].str * (b.rival ? RIVAL.str : 1); gear = OPP_GEAR[pk]; who = b.rival ? null : champOf(cup); }
      else if (b.kind === 'cup') { const pk = periodOf(s.turn).key; sum = benchOf(pk === 'final' ? 'pro' : pk) * (b.sys === 'scatsu' ? STAR_MULT[4] : STAR_MULT[b.star]) * (b.rival ? RIVAL.str : 1); /* 格上への挑戦は1つ上の星の強さ */ gear = OPP_GEAR[pk]; who = b.rival ? null : champOf(cup); }
      else { const f = FORCED[b.kind]; sum = benchOf(b.kind) * STAR_MULT[f.star]; gear = OPP_GEAR[b.kind]; who = champOf(cup); }
      // 虹の砂時計は「相手を変える」: 王者のかわりに常連のだれか(いなければ種のくじ)
      if (b.reroll && !b.rival) { const pool = regs.filter(r => !r.champ); who = pool.length ? pool[(b.reroll - 1 + Math.floor(rng() * pool.length)) % pool.length] : null; }
      const rv = sp0 && sp0.rival ? sp0.rival : b.rival ? rivalByMark(s.rivals, b.rival) : null;
      // 元の子が強いほど手強く(上げるだけ・r1116-002 社長の方針): f = 1 + 幅 × ★の係数 × clamp((元の合計 − 2000) ÷ 2000, 0, 1)。
      //   幅はジュニア 0.10・ミドル 0.15・プロ/最後/ファイナル 0.20。★1 は ×0.5・★2 は ×0.75。元の合計が 2000 以下なら今と同じ
      let boost = 1;
      if (rv && Number.isFinite(rv.rawSum)) {
        const pkB = b.kind === 'summit' ? 'final' : b.kind === 'cup' ? periodOf(s.turn).key : b.kind;
        const width = pkB === 'junior' ? 0.1 : pkB === 'middle' ? 0.15 : 0.2;
        const starF = b.kind === 'cup' ? (b.star === 1 ? 0.5 : b.star === 2 ? 0.75 : 1) : 1;
        boost = 1 + width * starF * clamp((rv.rawSum - 2000) / 2000, 0, 1);
      }
      const total = sum * boost * (1 + (rng() * 2 - 1) * OPP_JITTER);
      const sp = rv ? rv.species : who ? who.species : (cpuSpecies[Math.floor(rng() * cpuSpecies.length)] || 'Mocchi');
      // 配り方: ライバルはもとの子の6能力の形のまま期の基準に寄せる・ほかは種の伸びやすさ(自慢の大会はその能力を +15%)
      const sy = CUP_SYS[cup] || {};
      const w = KEYS.map(k => (rv && rv.stats ? Math.max(1, num(rv.stats[k], 100)) : aptMult(sp, k) * (0.85 + rng() * 0.3)) * (sy.stat === k ? 1.15 : 1));
      const ws = w.reduce((a, x) => a + x, 0);
      const ease = b.kind === 'debut' ? debutEase(s, sp, gear.techs) : 1; // 初めの技の強さの差(DEBUT_TECH_FLOOR)
      const stats = {}; KEYS.forEach((k, i) => { stats[k] = clamp(Math.round(total * ease * w[i] / ws), 1, STAT_MAX); });
      // 人気と忠誠度(社長 2026-11-12「敵も人気と忠誠度を設定して」): 期の基準 + 王者/ライバル/ヒーローズファイナルの上乗せ + ±5 のくじ。
      //   忠誠度は試合の「言うことを聞かない番」、人気は会心に効く(育てる子と同じ)。乱数は能力を決めたあとに引く(能力は今までと同じ)
      const pk0 = b.kind === 'summit' ? 'final' : b.kind === 'cup' ? periodOf(s.turn).key : b.kind;
      const OP = OPP_POPLOY[pk0] || OPP_POPLOY.junior;
      const plus = (who && who.champ ? OPP_POPLOY_ADD.champ : rv ? OPP_POPLOY_ADD.rival : sp0 && sp0.pick === 'pop' ? [20, 0] : [0, 0]); // 人気者を選んだら人気 +20
      const jit = () => Math.round((rng() * 2 - 1) * 5);
      const pop = clamp(rv && Number.isFinite(rv.pop) ? Math.round(rv.pop) : OP[0] + plus[0] + jit(), 0, 100);
      const loy = clamp(rv && Number.isFinite(rv.loy) ? Math.round(rv.loy) : OP[1] + plus[1] + jit(), 0, 100);
      // ライバルの技(期の個数まで・r1116-002): 助手の子は覚えた技を第2版へ読み替えて熟練の高い順に使い、
      //   足りない分とフレンドの子は、その種の技表から大会と補正後の強さに見合う技で埋める(強い大会ほど上位の技)。
      //   熟練の値そのものは今の期の値のまま(難度は変えない)
      let techIds = null;
      if (rv) {
        const rows = techsOf(sp); const rowById = new Map(rows.map((t, i) => [t.id, i]));
        const n = Math.max(1, gear.techs || 2); const picked = [];
        if (Array.isArray(rv.techs)) {
          const mast = {}; if (rv.mastery && typeof rv.mastery === 'object') for (const [k, v] of Object.entries(rv.mastery)) { const c = techCanon(k); const x = num(v, 0); if (mast[c] == null || x > mast[c]) mast[c] = x; }
          const learned = canonTechList(rv.techs).filter(id => rowById.has(id));
          learned.sort((a, b2) => (num(mast[b2], 0) - num(mast[a], 0)) || (rowById.get(a) - rowById.get(b2)));
          for (const id of learned) { if (picked.length >= n) break; if (!picked.includes(id)) picked.push(id); }
        }
        if (picked.length < n && rows.length) {
          const cap = Math.min(5, n + (b.kind === 'cup' && b.star >= 4 ? 1 : 0));
          const elig = rows.map((t, i) => ({ t, i })).filter(x => num(x.t.rank, 1) <= cap && !picked.includes(x.t.id))
            .sort((a, b2) => (num(a.t.rank, 1) - num(b2.t.rank, 1)) || (num(a.t.power, 0) - num(b2.t.power, 0)) || (a.i - b2.i));
          const start = Math.round(clamp((boost - 1) / 0.2, 0, 1) * Math.max(0, elig.length - (n - picked.length)));
          for (const x of elig.slice(start)) { if (picked.length >= n) break; picked.push(x.t.id); }
          for (const x of elig) { if (picked.length >= n) break; if (!picked.includes(x.t.id)) picked.push(x.t.id); }
        }
        if (picked.length) techIds = picked;
      }
      return [{ species: sp, stats, sum: sumOf(stats), techs: gear.techs, mastery: gear.mastery, tactics: gear.tactics, round: 0, pop, loy,
        name: rv ? rv.name : who ? who.mon : null, breeder: rv ? (rv.breeder || null) : who ? who.breeder : null, champ: Boolean(who && who.champ), rival: Boolean(rv), note: who ? who.note : null, ...(techIds ? { techIds } : {}), ...(sp0 ? { pick: sp0.pick } : {}), ...(rv ? { rivalId: rv.id || null, rivalKind: rv.kind || null } : {}), ...(rv && rv.colors ? { colors: rv.colors } : {}) }];
    };

    // 組み合わせ表の演出(8人のトーナメント・2026-11-14 社長「トーナメントの表示がおかしい」で作り直し)。決まった乱数で、ほかの試合の勝ち上がりも決める。戦うのは決勝の1戦だけ
    //   並び: 0=自分(いちばん上)。1〜3=自分の山。4〜7=反対の山(決勝の相手 foe が 4〜7 のどこか)。1回戦=(0,1)(2,3)(4,5)(6,7)・準決勝=上の山と下の山の勝ち同士
    //   pop = 人気の番号(1〜8が1つずつ・王者が1番・ライバルが次)。王者(決勝の相手でないとき)は自分の山。自分と決勝の相手は、かならず勝ち上がる
    //   rounds = [1回戦の勝ち(4人の番号), 準決勝の勝ち(2人の番号)]・final = [自分, 決勝の相手]
    const bracketOf = (s) => {
      const b = s.battle; if (!b) return null;
      const rng = rngOf(s.id, s.turn, 'bracket', b.kind, b.round || 0, b.retry || 0);
      const cup = cupOfBattle(b); const opp = opponentsOf(s)[0];
      const regs = regularsOf(cup).filter(r => !opp || r.mon !== opp.name);
      const champs = regs.filter(r => r.champ).map(r => ({ name: r.mon, breeder: r.breeder, species: r.species, champ: true }));
      const rest = regs.filter(r => !r.champ).map(r => ({ name: r.mon, breeder: r.breeder, species: r.species }));
      const others = [...champs, ...rest];
      while (others.length < 6) others.push({ name: null, breeder: null, species: cpuSpecies[Math.floor(rng() * cpuSpecies.length)] || 'Mocchi' });
      const you = { you: true, species: s.species };
      const foe = { name: opp ? opp.name : null, breeder: opp ? opp.breeder : null, species: opp ? opp.species : 'Mocchi', champ: opp ? opp.champ : false, rival: opp ? opp.rival : false, ...(opp && opp.colors ? { colors: opp.colors } : {}) };
      // ほかの6体: 王者(決勝の相手でないとき)は自分の山の1〜3番、残りはばらばらに
      const shuf = (arr) => arr.map(x => ({ x, r: rng() })).sort((p, q) => p.r - q.r).map(o => o.x);
      const ch = others.filter(x => x.champ); const rs = shuf(others.filter(x => !x.champ));
      const upper = shuf([...ch.slice(0, 1), ...rs.splice(0, 3 - Math.min(1, ch.length))]);
      const lower = shuf([...ch.slice(1), ...rs]).slice(0, 3);
      const f = 4 + Math.floor(rng() * 4);
      const entrants = [you, ...upper.slice(0, 3)]; const low = lower.slice(); const lowRow = []; for (let i = 4; i < 8; i++) lowRow.push(i === f ? foe : low.shift());
      entrants.push(...lowRow);
      // 人気の番号(1〜8)
      const score = entrants.map((e, i) => (e.champ ? 1000 : e.rival ? 900 : e.you ? 300 + Math.min(100, num(s.pop)) * 3 : 100 + rng() * 400));
      const order = score.map((v, i) => ({ v, i })).sort((p, q) => q.v - p.v); const pop = []; order.forEach((o, k) => { pop[o.i] = k + 1; });
      // 勝ち上がり: 自分と決勝の相手はかならず。ほかは人気が上の方が7割で勝つ
      const win = (i, j) => { if (i === 0 || i === f) return i; if (j === 0 || j === f) return j; const hi = pop[i] < pop[j] ? i : j; const lo = hi === i ? j : i; return rng() < 0.7 ? hi : lo; };
      const r1 = [win(0, 1), win(2, 3), win(4, 5), win(6, 7)];
      const r2 = [win(r1[0], r1[1]), win(r1[2], r1[3])];
      return { cup, entrants, rounds: [r1, r2], final: [0, f], pop, foe: f };
    };

    // 再戦: 負けた試合の直後(settle の前)に呼ぶ。同じ相手ともう一度(試合の乱数は again で変える)
    const canRematch = (s, item = 'sand', owned = {}) => Boolean(s.battle) && (item === 'sand' || item === 'rainbow') &&
      (num(s.items && s.items[item]) > 0 || num(owned[item]) >= 1) && s.rematchUsed < REMATCH.max;
    const rematch = (s0, item = 'sand', owned = {}) => {
      const s = clone(s0); if (!canRematch(s, item, owned)) return { state: s0, out: { ok: false } };
      const useOwned = !(s.items[item] > 0);
      if (!useOwned) s.items[item] -= 1;
      s.rematchUsed += 1; s.battle.again = num(s.battle.again) + 1; s.log.rematch = (s.log.rematch || 0) + 1;
      if (item === 'rainbow') s.battle.reroll = num(s.battle.reroll) + 1; // 相手を変える
      return { state: s, out: { ok: true, item, useOwned, left: s.items[item] } };
    };
    // 一度でも(前の育成も含めて)優勝した大会は、結果だけ見て進める(中で試合は計算する・社長 2026-11-12)
    const battleKey = (b) => (b ? (b.kind === 'summit' ? `summit${b.round + 1}` : b.kind === 'cup' ? `${b.sys}:${b.star}` : b.kind) : '');
    const canSkip = (s) => Boolean(s.battle) && (s.wonBefore.includes(battleKey(s.battle)) || s.wonNow.includes(battleKey(s.battle)));

    // 期末・ヒーローズファイナルの大会(ターンの区切りで立つもの)
    const forcedBattle = (s) => {
      const p = periodOf(s.turn);
      if (p.left === 1 && FORCED[p.key] && p.key !== 'final') return { kind: p.key, round: 0 };
      if (p.key === 'final' && p.at >= 3) return { kind: 'summit', round: p.at - 3 };
      return null;
    };

    // 大会の勝ち負けを受けて結果を付ける。wins は1戦の勝ち(true/false。前の形の配列でもよい・先頭を見る)
    const settle = (s0, wins, use) => {
      const s = clone(s0); const b = s.battle; if (!b) return { state: s, out: { ok: false } };
      const won = Array.isArray(wins) ? Boolean(wins[0]) : Boolean(wins);
      const out = { ok: true, kind: b.kind, won };
      addXp(s, XP.match);
      if (s.rv1 && ((b.rival && b.rival.name) || (b.kind === 'summit' && summitPick(s, b.round).pick === 'rival'))) s.rv1 = { ...s.rv1, [won ? 'w' : 'l']: s.rv1[won ? 'w' : 'l'] + 1 }; // この育成のライバルとの勝ち負け(見せるためだけ)
      if (b.rival && b.rival.name) { s.rivalMet = String(b.rival.name).slice(0, 24); s.rivalMetId = typeof b.rival.id === 'string' && b.rival.id ? b.rival.id.slice(0, 96) : null; } // ヒーローズファイナルで助手が選ぶ「この育成のライバル」(個体の印も残す・r1116-002)
      if (won) { s.log.wins += 1; addLoyal(s, LOYAL.win[0], LOYAL.win[1], 'win'); const bk = battleKey(b); if (!s.wonNow.includes(bk)) s.wonNow.push(bk); } else s.log.losses += 1;
      // 賞金(保存は fame)とチケット。負けたら準優勝の扱い(★★ 以上)
      const pk = periodOf(s.turn).key;
      const star = b.kind === 'cup' ? b.star : b.kind === 'summit' ? 4 : FORCED[b.kind].star;
      const exB = b.kind === 'cup' ? EX_BY_SYS[b.sys] : null;
      const idM = Number(String(b.id || '').split(':')[1]); const cupM = String(b.id || '').split(':')[0] === pk && Number.isFinite(idM) ? idM : monthOf(s.turn);
      let full = b.kind === 'summit' ? PRIZE.summit[b.round] : b.kind === 'cup' ? cupPrizeOf(pk, cupM, b.sys, b.star) : num(PRIZE[b.kind]); // 一覧と同じ式(r1115-207 N1)
      let tkFull = b.kind === 'summit' ? TICKET_BASE.summit[b.round] : exB ? exB.tk : b.kind === 'cup' ? Math.round(TICKET_BASE.cup[b.star] * TICKET_BASE.period[pk]) : num(TICKET_BASE[b.kind]);
      let prize = won ? full : (star >= 2 && b.kind !== 'summit' ? Math.round(full * RUNNER_UP) : 0);
      if (b.sys === 'scatsu' && !won) prize = Math.round(full * 0.5); // 格上への挑戦: 負けても賞金の半分
      if (b.sys === 'scmua' && won) prize = Math.round(full * (1 + (SMILE_MAX - 1) * (1 - clamp(num(s.stress), 0, 100) / 100))); // 笑顔の大会: 機嫌がよいほど賞金 ×1.0〜1.3
      prize = Math.round(prize * (1 + stayNum(s, 'shokin') / 100)); // 💰賞金かせぎ
      s.fame += prize; s.fameTotal += prize; out.prize = prize;
      if (won) { const bp = beatOfPrize(full); if (bp) { s.beatEarned = num(s.beatEarned) + bp; out.beat = bp; } } // ビートP(優勝の賞品・この大会で1回)
      void tkFull; // 2026-11-14 社長: 修行チケットは賞金ランクの段が上がるたびに(勝つたびの1〜4枚はやめた)
      { // 賞金ランク: 上がった段の数だけチケット(1段ごとに1枚)。🎫チケット運は段が上がるたびに ◯% でもう1枚
        const from = num(s.fameRank); const to = rankStepOf(s);
        if (to > from) {
          const tk = stayNum(s, 'ticket') / 100; let luck = 0;
          for (let st = from + 1; st <= to; st++) if (tk > 0 && rngOf(s.id, s.turn, 'ticket', st)() < tk) luck += 1;
          const got = rankTicketsOf(from, to); // 1段ごとに1枚(2026-11-17 社長: 6段目から上の2枚はやめた)
          s.tickets += got + luck; s.fameRank = to;
          out.rankUp = { from, to, name: rankNameOf(to), tickets: got + luck, luck }; if (luck) out.ticketLuck = true;
          out.tickets = num(out.tickets) + got + luck;
        } else out.rankKeep = { step: from, name: rankNameOf(from) };
      }
      s.mealReady = won; // 2026-11-13 社長: 大会に勝ったときだけごはんを選べる(負けたらなし)。ヒーローズファイナルの1・2戦目の勝ちも同じ
      s.mealOpts = won ? mealDraw(s) : null; // 2026-11-14 社長: 並ぶのは9種から3つ(くじ・保存して引き直しにならない)
      gainMastery(s, use); // 熟練: 出場で全部の技 +2・使った技は1回 +2(1試合で +6 まで)
      s.battle = null;
      if (b.kind === 'debut') {
        if (won) { s.debutWon = true; s.pop = clamp(s.pop + popGain(s, FORCED.debut.pop), 0, 100); gainWinPts(s, FORCED.debut.pts); s.titles.push(s.debutLoss ? '遅咲きの一歩' : FORCED.debut.title); }
        else { s.debutLoss += 1; if (s.debutLoss >= DEBUT_LOSS_MAX) { s.over = 'gameover'; return { state: s, out: { ...out, gameover: true } }; } } // 持ちこみ・使ったアイテム・チケットは戻さない(社長)
        s.turn += 1; return { state: s, out };
      }
      if (b.kind === 'summit') {
        if (!won) { s.over = 'lost'; out.end = true; applyEnding(s, 'bad', out); return { state: s, out }; }
        gainWinPts(s, SUMMIT_PTS); // 各戦の勝ち(r1115-201)。ファイナルにライバルは出ないので ×1.5 は無い
        if (b.round === SUMMIT.length - 1) {
          const g = s.crowns >= 1 || fourWinsOf(s) >= 2 ? SUMMIT_FINAL.big : SUMMIT_FINAL.plain; // 👑 1つ以上か四大大会 2つ以上
          KEYS.forEach(k => addStat(s, k, g.all)); gainWinPts(s, g.pts); s.pop = clamp(s.pop + popGain(s, g.pop), 0, 100); s.titles.push(g.title);
          applyEnding(s, endingOf(s, true), out);
        }
        s.turn += 1; if (s.turn > TOTAL_TURNS) s.over = 'done';
        return { state: s, out };
      }
      if (b.kind === 'cup') {
        if (won && EX_BY_SYS[b.sys]) { exReward(s, EX_BY_SYS[b.sys], out, b.rival ? RIVAL.pts : 1); if (b.rival) { KEYS.forEach(k => addStat(s, k, RIVAL.all * (1 + stayNum(s, 'rivaldamashii') / 100))); if (!s.titles.includes(RIVAL.title)) s.titles.push(RIVAL.title); out.rivalWin = true; } }
        if (won && !EX_BY_SYS[b.sys]) {
          giveItems(s, cupItemsOf(s, b.sys, b.star), out); // 勝ったときのアイテム(直接のごほうびの上乗せ)
          const sy = CUP_SYS[b.sys] || {};
          if (CUP_REWARD.pts[b.star]) gainWinPts(s, CUP_REWARD.pts[b.star] * (b.rival ? RIVAL.pts : 1)); // ライバル: この結果の能力ポイント ×1.5(心得の上乗せと同じ式で1回だけ丸める)
          if (CUP_REWARD.pop[b.star]) s.pop = clamp(s.pop + popGain(s, CUP_REWARD.pop[b.star]), 0, 100);
          if (sy.stat && CUP_REWARD.statUp[b.star]) addStat(s, sy.stat, CUP_REWARD.statUp[b.star]);
          if (sy.dist !== undefined && addAptUp(s, sy.dist, 'cup')) out.aptUp = { dist: sy.dist, grade: aptGradesOf(s)[sy.dist] }; // 間合いの自慢の大会: その間合いが1段上がる
          if (b.star === 4) { KEYS.forEach(k => addStat(s, k, CUP_REWARD.crownAll)); s.crowns += 1; }
          if (b.sys && b.sys.startsWith('sc')) scenarioReward(s, b, out);
          if (b.rival) { KEYS.forEach(k => addStat(s, k, RIVAL.all * (1 + stayNum(s, 'rivaldamashii') / 100))); /* 🏁ライバル魂 */ if (!s.titles.includes(RIVAL.title)) s.titles.push(RIVAL.title); out.rivalWin = true; }
        }
        // 大会に出たターンが期の終わりなら、続けて強制大会
        const fb = forcedBattle(s); if (fb) { s.battle = fb; return { state: s, out }; }
        s.turn += 1; if (s.turn > TOTAL_TURNS) s.over = 'done';
        return { state: s, out };
      }
      const f = FORCED[b.kind];
      if (won) { KEYS.forEach(k => addStat(s, k, f.all)); gainWinPts(s, f.pts); s.pop = clamp(s.pop + popGain(s, f.pop), 0, 100); s.titles.push(f.title); if (f.crown) s.crowns += 1;
        if (['junior', 'middle', 'pro'].includes(b.kind)) s.items[REMATCH.crownWin] += 1;
        if (b.kind === 'pro') s.items.rainbow += 1;
      }
      s.turn += 1; return { state: s, out };
    };
    const gainPts = (s, v) => { s.pts += Math.max(0, num(v)); }; // 持てる上限はなし(2026-11-15 r1115-198。ptsLost は古い保存の読み込み用に残すだけで、もう数えない)
    const gainWinPts = (s, v) => gainPts(s, Math.round(num(v) * (1 + stayNum(s, 'kokoroe') / 100))); // 📜勝負の心得: 大会に勝ったときの能力ポイント

    // ---- 能力ポイント(TOURNAMENT §7b): 1点で +1・期の目安を超えると 2点で +1 ----
    const ptsCost = (s, k) => (typeof k === 'string' && k.startsWith('m:') ? PTS.mastery : s.stats[k] >= PTS.line[periodOf(s.turn).key] ? 2 : 1);
    const spendPts = (s0, k, times = 1) => {
      const s = clone(s0); let n = 0;
      if (typeof k === 'string' && k.startsWith('m:')) { // 技の熟練(能力ポイント10点で +1・0〜100・r1115-198)。k は 'm:' + 技の名前
        const tn = k.slice(2);
        for (let i = 0; i < times; i++) { if (!(s.techs || []).includes(tn) || num(s.mastery[tn]) >= MASTERY.max || s.pts < PTS.mastery) break; s.pts -= PTS.mastery; s.mastery[tn] = num(s.mastery[tn]) + 1; n += 1; }
        return { state: s, out: { ok: n > 0, n } };
      }
      for (let i = 0; i < times; i++) { if (!KEYS.includes(k) || s.stats[k] >= statCapOf(s, k)) break; const c = ptsCost(s, k); if (s.pts < c) break; s.pts -= c; s.stats[k] += 1; n += 1; }
      return { state: s, out: { ok: n > 0, n } };
    };
    // おまかせ: 低い能力から順に
    const autoPts = (s0) => {
      let s = clone(s0);
      while (s.pts > 0) { const k = KEYS.slice().sort((a, b) => s.stats[a] - s.stats[b])[0]; const r = spendPts(s, k, 1); if (!r.out.ok) break; s = r.state; }
      return { state: s, out: { ok: true } };
    };

    // ---- 合体(PLAN.md §3「合体」・段取りの回3・2026-11-12 開発部) ----
    // 保存枠の「育て終えた子」2体から、未育成の子を1体つくる。ここは計算だけ(保存・画面はゲーム本体の部品)。
    //   種類: 子の主血統 = 主の親の主血統・子の副血統 = もう一方の親の主血統か副血統(くじ)。その組み合わせのモンスターがいればその種類、
    //         いなければ主の親の種類。血統の正本は data/lineages.js の MONSTER_LINEAGE_MAP(deps.lineage で受け取る・読むだけ)
    //   6能力: 生まれた種類の初期値 + 上乗せ(助手マスモンの合体と同じ MASMON_CALC.fuseBonus。2体の平均を元に・そろいで効く・上限なし)
    //   技: 親の技のうち生まれた種類でも覚えられる技を2つまで(熟練は0から・mast は techs と同じ順の配列。保存枠の形は回3 56-monhero-success-r3-store.jsx) / 型: 生まれた種類の決まった型(2026-11-14) / 世代: 親の大きい方 + 1
    //   くじは2体の id から作る決まった乱数なので、見通しと本番が同じになる(押し直しても変わらない)
    const LINEAGE = (deps && deps.lineage) || {};
    const FUSE = Object.freeze({ techs: 2, typeChange: 0, genMax: 999 }); // typeChange は使わない(型は種類で決まる・2026-11-14)
    const lineOf = (sp) => { const x = LINEAGE[sp]; return x && typeof x.main === 'string' ? { main: x.main, sub: typeof x.sub === 'string' ? x.sub : x.main } : null; };
    const fuseId = (a, b) => 'f' + hashStr(`${a}|${b}`).toString(36) + hashStr(`${b}#${a}`).toString(36).slice(0, 3);
    const boxSt = (m) => normStats(m && m.st, m && m.species);
    const fuseOk = (a, b) => {
      if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return '2体を選んでください';
      if (!a.id || a.id === b.id) return '同じモンスターどうしでは合体できません';
      if (!speciesList.includes(a.species) || !speciesList.includes(b.species)) return 'このモンスターは合体に使えません';
      if (a.raised !== true || b.raised !== true) return '育て終えたモンスターどうしだけ合体できます';
      return true;
    };
    // 子の種類の候補(くじの前): [{ species, sub, chance }]。同じ血統の組に複数の種類がいれば、主の親と同じ種類を先にし、なければ名前順の先頭
    const fuseKinds = (mainSp, matSp) => {
      const lm = lineOf(mainSp); const lt = lineOf(matSp);
      if (!lm || !lt) return [{ species: mainSp, sub: null, chance: 1 }];
      const subs = [lt.main, lt.sub].filter((v, i, a) => a.indexOf(v) === i);
      const pick = (sub) => {
        // 未所持の限定種を、別種の親どうしから新たに出さない（円盤石の入手経路は不変）。
        const pool = mainSp === 'Floriel' || matSp === 'Floriel' ? speciesList : cpuSpecies;
        const hit = pool.filter(sp => { const l = lineOf(sp); return l && l.main === lm.main && l.sub === sub; }).sort();
        return hit.includes(mainSp) ? mainSp : (hit[0] || mainSp);
      };
      return subs.map(sub => ({ species: pick(sub), sub, chance: 1 / subs.length }));
    };
    const fusePlan = (a, b) => {
      const okv = fuseOk(a, b); if (okv !== true) return { ok: false, why: okv };
      const r = rngOf('fuse', a.id, b.id);
      const kinds = fuseKinds(a.species, b.species);
      const kind = kinds[Math.min(kinds.length - 1, Math.floor(r() * kinds.length))];
      const species = kind.species;
      const base = initStats(species);
      const sa = boxSt(a); const sb = boxSt(b); const st = {}; const add = {};
      KEYS.forEach(k => { add[k] = C.fuseBonus(sa[k], sb[k]); st[k] = clamp(base[k] + add[k], 1, STAT_MAX); });
      const own = (m) => canonTechList(m.techs);
      const techs = [...own(a), ...own(b)].filter((t, i, arr) => arr.indexOf(t) === i).filter(t => techById(species, t) && !(techById(species, t).learn || {}).start).slice(0, FUSE.techs);
      // 型はいつも子の種族の決まった型(2026-11-14 社長。親から継がない・くじも無し)。保存枠の子の gt は書き換えない
      const t0 = Number.isInteger(a.gt) ? clamp(a.gt, 0, 5) : speciesType(species);
      const gt = speciesType(species); const changed = gt !== t0;
      const gen = clamp(Math.max(Math.round(num(a.gen, 1)), Math.round(num(b.gen, 1)), 1) + 1, 2, FUSE.genMax);
      const parentOf = (m) => ({ id: String(m.id), species: m.species, nick: typeof m.nick === 'string' ? m.nick.slice(0, 16) : '', rank: typeof m.rank === 'string' ? m.rank : null, gen: Math.max(1, Math.round(num(m.gen, 1))) });
      return {
        ok: true, kinds, sub: kind.sub, base, add,
        typeChanged: changed, // 主の親と型が違う(表示用)
        parentInfo: [parentOf(a), parentOf(b)],
        child: { id: fuseId(a.id, b.id), species, nick: species === a.species && typeof a.nick === 'string' ? a.nick.slice(0, 16) : '', gen, st, techs, mast: techs.map(() => 0), gt, lv: 1, raised: false, parents: [String(a.id), String(b.id)], ...(aptInherit(a, b).some(n => n > 0) ? { aptBase: aptInherit(a, b) } : {}) },
      };
    };

    // ---- 評価(引退): 総合力・ランク・アシストポイント・上位3つ ----
    // 評価の表示(社長 2026-11-12: ランク表は助手マスモンと同じ・500ごとに番号。C は 6,000/6,500/7,000/7,500 で C1〜C4・M は上限なしで M1・M2…)
    const GRADE_STEP = 500;
    //   2026-11-14 社長「M は 20,000」: M より上はランクの名前そのものが 500 ごと(M・M1〜M9・MG・MG1…)なので番号を付けない(芯の rankOf の label)
    const gradeOf = (power) => { const p = Math.max(0, num(power)); const r = C.rankOf(p); const step = Math.floor((p - r.min) / GRADE_STEP) + 1;
      const label = r.key === 'M' && r.label ? r.label : `${r.key}${step}`;
      return { rank: r.key, step, label, min: r.min, next: r.key === 'M' && r.label ? r.labelNext : r.next, toNext: GRADE_STEP - ((p - r.min) % GRADE_STEP) }; };
    const evaluate = (s) => {
      const loy = loyalOf(s);
      const techRows = techRowsOf(s);
      const power = powerOfParts({ stats: s.stats, lv: s.lv, loyal: loy, pop: s.pop }, techRows);
      const rank = C.rankOf(power);
      // アシストポイントは強さの段と同じく今までの数え方の総合力から(案A: 育成の釣り合いを変えない)
      const powerS = powerOfPartsClassic({ stats: s.stats, lv: s.lv, loyal: loy, pop: s.pop }, techRows);
      return { power, powerS, rank: rank.key, grade: gradeOf(power), points: assistPointsOf(powerS), top: top3Of(s.stats, s.species), sum: sumOf(s.stats), loyal: loy, ama: s.ama, fear: s.fear, pop: s.pop, lv: s.lv, techs: techRows.length, techRows, over: s.over };
    };

    const EVX = (deps && deps.events) || (root && root.MONHERO_SUCCESS_EVENTS) || null;
    EV = EVX && typeof EVX.create === 'function' ? EVX.create({
      KEYS, TOTAL_TURNS, FORCED, BOND, rngOf, periodOf, monthOf, clamp, num, r2, unitOf, addStat: (s, k, v) => addStat(s, k, num(v) > 0 ? num(v) * (1 + stayNum(s, 'event') / 100) : v), addLoyalRaw, recover, addStress, addBond, loyalOf, aptMult, gainPts, popGain, addAptUp, aptUpRoom, aptGradesOf, DIST_UP_GRADES: DIST_UP.grades,
      typeOf: TYPE_OF, peakOf: (type) => peakOfSuc(type), arc: ARC_ALL, lineOf,
    }) : null;

    return Object.freeze({
      events: EV,
      VERSION, FIT_AT, FIT_MUL, FIT4_AT, fitEff, aptTop3, STORY, KEYS, STAT_NAMES, STAT_MAX, PERIODS, TOTAL_TURNS, FORCED, SUMMIT, SUMMIT_PTS, BASE, RESULTS, RATE, REST, PLAY, CLINIC, COND, LOYAL, GATHER, FAV_BY_RANK, BOND, STORY, LOTTERY,
      polOfBond, POL_BANDS, CUP_PTS, techRate, techBoostConds, CAP_UP, STAT_ABS, statCapOf, capOfTeam, capTopOf, capRateOf, powerOverOf, techAptAdd, techCellOf, techCells, techPickNorm, techPickLocked, setTechPick, GROW_BY_SPECIES, speciesType, aptStr, gatherChanceOf, normStats, ASSISTS, ISSA, PTS, XP, SHUGYO, TECH_POWER, MASTERY, POP_TURN_MULT, techRowsOf, techPowerOfRows, powerOf, techBoostOf, techUseOf, ITEMS, ITEM_FX: Object.freeze({ fruit: FRUIT_MULT, pop: POP_TURN_MULT, elixir: ELIXIR_ADD }), GOOD, CARRY_MAX, useItem, FAME_V, FAME_SCALE, TICKET_BASE, TRAIN_LV, trainLvOf, REMATCH, canRematch, rematch, canSkip, battleKey, cupPrizeOf, SMILE_MAX, PRIZE, BEAT_PRIZE, beatOfPrize, BEAT_END, beatOfEnd, MEALS, meal, finalMealReady, mealSkip, MEAL_SKIP_FEAR, mealOpts, MEAL_PICK, MEAL_WATCH_MULT, ticketsOfPrize, TECH_MAX, techsOf, canLearn, techRate, learnable, techRank, shugyoQ, superLeft, techMissOf, techCanon, canonTechList, shugyoLeft, shugyoHpOf, shugyoHpShort, shugyoPartsOf, shugyoPartsFit, shugyoMulOf, teachFrom, teachSelf, UK3, uk3Gate, techOfRun, techsOfRun, BENCH: BENCH_USE, STAR_MULT, TAG_POWER, BOND_START, RANK_ADD, TRAIN_COMBO, AIDS, speciesList, shugyoGainOf, EX_CUPS, EX_BY_SYS, cupItemsOf, CUP_REWARD, FAME_RANK, FAME_RANK_MAX, rankStepOf, rankNameOf, rankNeedG, rankTicketsOf, FOUR_DONE, fourWinsOf, forecastOf, ELIXIR_ADD, FRUIT_MULT,
      rngOf, periodOf, aptMult, initStats, memberOf, memberEffect, tagPowerOf, newRun, gatherOf, cardMult, peek, failRateOf, sabRateOf, greatRateOf,
      arcOf, AID2, AID2_TRAIN, a2Of, a2Pick, a2Plan, a2Write, a2See, a2Look, a2Bet, a2Trouble, a2Help, a2Guests, a2Today,
      AX3, ax3For, arrFor, ax3Can, ax3Of, ax3Pick, atsuT, TRAIN_COMBO_B3, trainComboOf, comboOf,
      act: actW, WISH, wishDue, wishAnswer, wishView, wishCheck, RV1_TURNS, rv1Of, rv1Scene, rv1Seen, ARRANGE, DISCIPLE, DSC_TECH, dscOf, dscRank, dscTech, dscChoices, dscChoose, arrLeft, arrPromise, arrCallOk, react, reactOf, issa, issaComes, issaRate, endTurn, opponents: opponentsOf, settle: settleW, cupsOf, canEnter, bracketOf, gradeOf, GRADE_STEP, stayV, SC_CUPS, SC_NAME, ASST_STORY, storyEnd, markSpecial, battleMods, battleBuffs, peakTurn, ASTORY, storyDue, storyStep, preview, carePreview, restore, ARC, PARTY, summitPick, endingOf, endingSeen, CUP_SYS, YEAR, RIVAL, CUP_PRIZE, spendPts, autoPts, ptsCost, evaluate, assistPointsOf, loyalOf, loyalMult, top3Of, sumOf,
      FUSE, fuseOk, fuseKinds, fusePlan, fuseId,
      DIST_UP, aptUpOf, aptGradesOf, aptUpRoom, addAptUp, aptSendOf, aptInherit, aptBaseNorm,
      AWAKE, aptAwakeNorm, awakeOpen, awakePick, peakInfo, itemUsable,
    });
  };

  const api = Object.freeze({ VERSION, KEYS, TOTAL_TURNS, PERIODS, create, rngOf, hashStr, periodOf, assistPointsOf });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MONHERO_SUCCESS = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

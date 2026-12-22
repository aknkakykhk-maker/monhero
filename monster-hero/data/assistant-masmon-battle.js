// 助手のマスモンの完全オートバトルの「計算」(第③段階の芯・2026-11-11 タタカイ)。
// 設計: docs/spec/ASSISTANT_MASMON_BATTLE.md / 仕様書: docs/progress/assistant-peer/ASSISTANT-MASMON-AUTOBATTLE-SPEC-v1.md §9
//
// ★画面に頼らない純粋な計算。React・window・localStorage・Date・Math.random を使わない。
//   同じ(編成・種)なら、端末でもサーバ(Supabase Edge Function / Deno)でも同じ結果になる。
//   使ってよい計算は + − × ÷・Math.floor/round/min/max/abs/sqrt だけ(Math.exp/log/pow/sin は
//   エンジンで値がずれうるので使わない)。
// ★技はモンスターファームのような助手のマスモン専用の技表(ASSISTANT_MASMON_TECHS・シュギョウ担当)を使う
//   (2026-11-11 社長「距離撃はなしにして、技の性能自体も一新して作ってほしい。モンファーみたいな感じで」)。
//   既存のモンヒロバトルの技(通常攻撃・距離撃・固有技・ガード)は使わない。種から使うのは 距離の得意(distAptitude)と
//   基礎ガッツ(baseGuts → ガッツのたまる速さ)だけ
// ★好き嫌い・疲労・ストレスは入力に取らない(強さに効かせない)。プレイヤーのセーブ・ランキングに触れない。
//
// 使い方:
//   const catalog = ASSISTANT_MASMON_BATTLE.buildCatalog({ ALL_PLAYER_MONSTERS, ASSISTANT_MASMON_TECHS });  // 写し(JSON にできる)
//   const r = ASSISTANT_MASMON_BATTLE.simulate({ seed:'abc', catalog,
//     teamA:{ assistantId:'mua', tactics:20, members:[{ species:'Mocchi', name:'もち', lv:12,
//       stats:{ life:400, pow:420, wise:150, hit:260, eva:180, tough:390 } }] },
//     teamB:{ ... } });
//   r.winner('A'|'B'|'draw')・r.reason('wipe'|'judge')・r.log(1手ずつ)・r.digest(結果の指紋)
//   その試合だけの上乗せ(モンヒロサクセスの特別な1話など・端末だけ): simulate({ ..., buffs:{ A:{ guts:10, hit1:0.15 } } })
//     guts 始まりのガッツ+ / hit1 最初の攻撃の命中+ / crit 会心+ / missCut 外れる率を何割減らすか / eva 相手の命中− / noSulk 「動かない番」なし
//     渡さない(または空)なら今までと1つも変わらない。サーバ(masmon-pvp)は buffs を渡さない=受け付けない
//   試合の決まり(助手マスモン対戦 β の練習だけ・端末だけ): simulate({ ..., rules:{ distStart:0〜3, gutsStart:0〜100, noSwap:true } })
//     distStart 最初の間合い(零・近・中・遠)/ gutsStart 始まりのガッツ / noSwap 勝ち抜き(交代なし・倒れたら次が出る)
//     渡さない(または空)なら今までと1つも変わらない(乱数の引き方も同じ)。サーバ(masmon-pvp)は rules を渡さない=受け付けない
//   1手目: ASSISTANT_MASMON_BATTLE.firstAction(r.log, 'B') → 相手の最初の行動の行(tech・move・guard・charge・swap)
//   自分で操作する試合(モンヒロサクセス): createMatch({ ..., control:{ A:'human' } }) → pending()/choose(手)/auto()/replay(入力, 手の列)
//     オート(simulate)の結果は変えない(検査 tools/masmon-battle/masmon-manual-check.js)
(function (root) {
  'use strict';

  const VERSION = 10;          // 10 = 移動にガッツ(5×段)・吹き飛ばし・ためた番の合計16・自動ガッツ回復0.75倍・移動/ガードの上乗せなし・全試合で同じ決まり(r1115-110〜133)/ 9まで: 計算を変えたら上げる(9 = 命中を「当たる:外れるの比」で作り直し(能力差・ガッツ・体 → 間合い → 技の係数 → 1〜99%)・ガッツ最大99・ガッツのダメージ補正 ×0.7〜1.3・全体のダメージ ×1.3/8 = 技表 第2版(資料の血統別の技・ガッツダウンを強く)・技ごとの強化 techBoost/7 = 距離適性が G〜M の12段で与ダメ・被ダメ・命中・回避に効く・オリジナル5種の等級と与ダメの補正 ×0.80〜×1.20 を社長の値に・移動速度が速いほど受けるダメージが増える・6 = ガッツの回復を種ごとに広げ(5〜15・等級 G〜A)・移動速度で先手・サイズ(小さい=当たりにくい/大きい=受けるダメージ減)・移動とガードの回復を増やし・回復の速さで与ダメを補正・サーバの試合の行に残る。2 = 技を MF のように一新・3 = 作戦と交代の早さ・4 = 忠誠度の「そっぽを向く番」と人気の会心・5 = ちから/かしこさが同じ種類の技の受けるダメージも減らす)
  const VERSION_PLAIN = 10;    // 忠誠度・人気が効かない編成(忠誠100・人気0)の版。版4までは 3 のままにしていたが、版5でダメージの式がすべての試合で変わったのでそろえた
  // 命中(版9・2026-11-14 社長の決め。案と試算: docs/spec/ASSISTANT_MASMON_BATTLE.md「命中とダメージ(版9)」)
  const HIT_STAT_A = 0.11;    // 能力差の効き: 当たりやすさの比 = exp(a·x + c·x|x|)、x = (命中−回避)/100
  const HIT_STAT_C = 0.028;
  const HIT_GUTS = 1.85;      // ガッツ 0 → 比 ÷1.85・99 → ×1.85
  const HIT_TECH_STEP = 1.35; // 技の命中の段1つ(hit 5)ごとに比 ×1.35
  const HIT_MIN = 0.01, HIT_MAX = 0.99;
  //   Math.exp・Math.pow はブラウザ・サーバで最後の桁がずれうる(検査⑦)ので、四則演算だけの exp を使う。対数は数の字で持つ
  const LN2 = 0.6931471805599453, LN_HIT_GUTS = 0.6151856390902335 /* ln 1.85 */, LN_HIT_TECH_STEP = 0.30010459245033816 /* ln 1.35 */;
  const expDet = (x) => {
    const v = Math.max(-40, Math.min(40, Number(x) || 0));
    const k = Math.round(v / LN2);
    const r = v - k * LN2;                 // |r| ≤ 0.35
    let s = 1, t = 1;
    for (let i = 1; i <= 18; i++) { t = t * r / i; s += t; }
    for (let i = 0; i < k; i++) s *= 2;    // 2 倍・半分は丸めが入らない
    for (let i = 0; i > k; i--) s /= 2;
    return s;
  };
  const DMG_ALL = 1.3;        // 外れが増えた分の手数を戻す全体のダメージ(試算で決着までのラウンド 13.1 → 13.6)
  const DEF_SAME_KIND = 0.45;  // 受ける技と同じ種類の能力の、防ぎの効き目(丈夫さ 0.9 の半分。版5)
  const STAT_KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
  const STAT_MAX = 999;
  // モンサクの能力の上限アップ(2026-11-15 r1115-103): モンサクの試合だけ statMax(入力のいちばん上)で 999 を超えて読む。渡さなければ今までと同じ 999。
  //   サーバ(masmon-pvp)は statMax を渡さない=今までと同じ。ガードの効き(丈夫さ ÷999)は能力が 999 を超えても今の式のまま
  const STAT_MAX_RULE = 99999;
  const GUARD_TOUGH_REF = 999;
  const DIST_NAMES = ['零', '近', '中', '遠'];
  const DIST_START = 2; // 種が無いときの始まりの距離(中)。ふつうは種で 近・中 のどちらか(得意な距離の有利を片寄らせない)
  const GRADES = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M'];
  const TEAM_MAX = 3;
  const GUTS_MAX = 99;        // 2026-11-14 社長「ガッツの最大は 99」(始まりは 50 のまま)
  const GUTS_START = 50;
  const GUTS_REGEN = 10;      // 毎ラウンドの自然回復の真ん中(MF の「ガッツ回復」の考え方)
  // 2026-11-13 社長「移動を増やし、種の差も広げる」「回復が速い種ほど与ダメが少し下がり、遅い種ほど上がる」
  const GUTS_REGEN_MIN = 5;   // 種ごとの毎ラウンドの自然回復の幅(いちばん遅い種)
  const GUTS_REGEN_MAX = 15;  //                                  (いちばん速い種)
  // ガッツ回復力の等級。G〜A の7段を幅(MIN〜MAX)へ等間隔に写す(社長「いまは S が存在しないので、決めた補正は G〜A の中に合わせて。
  //   今後それより下か上が出たら、幅を広げる」)。S・SS は A から1段の刻みのまま外へ伸ばす(回復も与ダメの補正も同じ刻みで続く)
  const GUTS_REGEN_GRADES = ['G', 'F', 'E', 'D', 'C', 'B', 'A'];
  const GUTS_REGEN_GRADES_UP = ['S', 'SS'];
  // 移動速度(先手)とサイズ(2026-11-13 社長「移動速度・サイズ・移動間合い・技能力の4つを、すべて入れます」「大きいほど受けるダメージを少し減らす」)
  const MOVE_SPEED_FIRST = 6;    // 移動速度の1段ごとに、先手の決め方へ足す分(D が 0。A は +18・G は −18。能力と運の合計は数百。試算で速い側の得が +1〜2 ポイントに収まる量)
  const MOVE_SPEED_TAKEN = 0.03; // 移動速度の1段ごとに受けるダメージを増減(D が ×1。速いほど多く受け、遅いほど少なく受ける。2026-11-13 社長「被ダメに影響。速いほど被ダメが上がる」)
  const SIZE_SMALL_EVADE = 0.9;  // 小さい: 受ける技の当たりやすさの比 ×0.9(50%の所で −3%。よける型。版9で足し算から比への掛け算に)
  const SIZE_LARGE_CUT = 0.05;   // 大きい: 受けるダメージ −5%(耐える型。試算で小さい・大きいのどちらにも偏らない組)
  // 種ごとの等級(参考の資料の評価。gutsRecovery・moveSpeed・size)。資料に無いうちのオリジナルの5種は近い子からの案(社長に確認する)。
  //   g … ガッツ回復力 / m … 移動速度 / z … サイズ(S 小さい・M ふつう・L 大きい)。表に無い種は回復が基礎ガッツから・移動 D・サイズ M
  const SPECIES_TRAITS = Object.freeze({
    Mocchi: { g: 'C', m: 'D', z: 'S' }, Suezo: { g: 'C', m: 'F', z: 'S' }, Golem: { g: 'F', m: 'F', z: 'L' }, Tiger: { g: 'B', m: 'B', z: 'S' },
    Ham: { g: 'E', m: 'D', z: 'S' }, Pixie: { g: 'A', m: 'A', z: 'S' }, Mia: { g: 'A', m: 'A', z: 'S' }, Monol: { g: 'F', m: 'F', z: 'L' },
    Oboro: { g: 'B', m: 'E', z: 'M' }, Plant: { g: 'A', m: 'F', z: 'M' }, Zan: { g: 'B', m: 'B', z: 'M' }, Mitarashi: { g: 'D', m: 'D', z: 'S' },
    Ark: { g: 'A', m: 'A', z: 'M' }, Iblis: { g: 'A', m: 'C', z: 'M' }, Snegurochka: { g: 'B', m: 'A', z: 'S' }, Undine: { g: 'B', m: 'B', z: 'S' },
    Yaobikuni: { g: 'B', m: 'B', z: 'S' }, Yggdrasil: { g: 'C', m: 'F', z: 'L' }, MelWhip: { g: 'B', m: 'C', z: 'L' }, Ghost: { g: 'A', m: 'A', z: 'S' },
    Spooky: { g: 'A', m: 'A', z: 'S' }, Illumine: { g: 'B', m: 'A', z: 'M' }, Dreamy: { g: 'A', m: 'A', z: 'M' }, Kyubi: { g: 'A', m: 'B', z: 'S' },
    Orihime: { g: 'A', m: 'A', z: 'S' },
    // 血統が同じアークの値(2026-12-22 社長)。結果が変わるのはフロリエルのいる試合だけなので、計算の版(VERSION)は上げない
    //   (版は結果の指紋に入る。上げると、前の版を開いたままの人の見返しが、フロリエルのいない試合まで「版がちがう」になる)
    Floriel: { g: 'A', m: 'A', z: 'M' },
    // 資料に無いうちのオリジナルの5種(2026-11-13 社長が決めた値)
    Eiki: { g: 'A', m: 'A', z: 'M' }, KenshiMocchi: { g: 'A', m: 'A', z: 'S' }, Pandora: { g: 'A', m: 'A', z: 'S' }, Melody: { g: 'B', m: 'D', z: 'L' }, Kuromy: { g: 'B', m: 'C', z: 'L' },
  });
  const gradeIdx = (g) => { const t = typeof g === 'string' ? g.trim().toUpperCase() : ''; const i = GUTS_REGEN_GRADES.indexOf(t); if (i >= 0) return i; const u = GUTS_REGEN_GRADES_UP.indexOf(t); return u >= 0 ? GUTS_REGEN_GRADES.length + u : -1; };
  // ガッツの増え方(2026-11-15 r1115-110・r1115-112 社長): 技・移動・ガードは自然回復(種ごとの regen)の分だけ。
  //   「ためる」はその子の自然回復の分だけさらに増える(ためたターンは自然回復の2倍)。移動・ガードの上乗せはなし
  const GUTS_CHARGE = 0;      // (版9まで「ためる」で足した固定の分 22。版10からは使わない。古い道具のために名前だけ残す)
  const GUTS_MOVE = 0;        // (版9まで移動・ガードで足した分 10。版10からはなし)
  // 移動にガッツを使う(r1115-110): 払う量 = MOVE_COST_STEP ×(段+1)。移動・ふきとばしのたびに段+1、それ以外の手のたびに段−1(0未満なし)。
  //   段は子ごと。交代で出てきた子は0から。ふきとばし(零距離だけ)も同じ払い方・同じ段
  const MOVE_COST_STEP = 5;
  const moveCostOf = (u) => MOVE_COST_STEP * ((u && u.moveLv > 0 ? u.moveLv : 0) + 1);
  // 全部の試合で同じ決まり(版10・2026-11-15 r1115-111・113・118・121 社長「全部同じにあわせてよ」):
  //   自動ガッツ回復は種の値の0.75倍(r1115-133。最初は半分) / 打ち切りは1体あたり30ターン(出場する体数の多い方 × 30)/ 判定は3つの比べ(r1115-058)。完全な同点は引き分け
  //   (モンサクの大会だけ judgeTie:'B' = 自分の負け)。roundLimit・gutsPlan.regen・judge:'life' を渡したときだけ、それに替わる(練習の設定)
  //   2026-11-15 r1115-133 社長: 自動ガッツ回復は元の 0.75倍(5〜11)。ためた番の合計はどの種も CHARGE_TOTAL(遅い種ほど上乗せが多い)
  const REGEN_MUL = 0.75;
  // 間合いの取り合い(モンサクの試合だけ・入力 antiStall:true のときだけ。2026-11-20 バ-08「30ラウンドずっとダメージ0」):
  //   届く間合いが重ならない2体は「届く方へ1歩」を選び合い、技が一度も出ないまま打ち切りまで行く。
  //   技が出ないまま両方が STALL_MOVES 回ずつ動いたら、片方が動くのをやめる(ためる・ガード)。やめる側は取り合いのたびに交互
  //   (1回目は先に気づいた側・2回目はもう片方)。渡さない試合(助手マスモン・フレンド対戦のサーバ)は今までと同じ
  const STALL_MOVES = 2;
  const STALL_PAIN = 60;
  // 相手(CPU)の動き方の直し(モンサク・助手対戦の端末の試合だけ・入力 cpuFocus:true のときだけ。2026-12-07 r1207-003 D):
  //   「こちらの技が届かない間合いへ逃げる → こちらが詰める → また逃げる」の繰り返しを止める。
  //   ① 自分の技がいまの間合いで撃てるなら、移動(ふきとばし)を選ばない ② 自分の技が届くようにならない移動(逃げるだけの移動)を選ばない
  //   ③ 移動は、どちらかの技が出るまでに CPU_MOVE_MAX 回まで(ためる・ガードを挟んでも数え続ける。届く間合いが重ならない2体の「自分の届く方へ」の動き合いも止まる)。渡さない試合(フレンド対戦のサーバ・見返し)は今までと同じ(指紋も変わらない)
  const CPU_MOVE_MAX = 2;
  // 移動攻撃(モンサク・助手対戦の端末の試合だけ・入力 moveAttack:true のときだけ。2026-12-07 r1207-003 A):
  //   1手で「1歩動いてから技」。払うガッツは移動の分(続けて動くほど上がる分)＋技の分。動くのはその手番、技が出るのは相手が次の手を打ったあと
  //   (相手が動いて間合いがずれたら、ずれた先の間合いに届く技へ自動で切り替える。届く技が無ければ空振り。払ったガッツは戻らない)。
  //   威力 ×MOVE_ATK_POW・命中 −MOVE_ATK_HIT(当たる率から引く)。渡さない試合(フレンド対戦のサーバ・見返し)は今までと同じ(指紋も変わらない)
  const MOVE_ATK_POW = 0.9;
  const MOVE_ATK_HIT = 0.05;
  // 切り替える先の技: ずれた先の間合いに届く技のうち、払った技のガッツ以下で一番威力の大きい技(同じなら先に覚えた方)
  const moveAtkSwitch = (u, key, paid, dist) => {
    const own = u.moves.find(m => m.key === key);
    if (own && inRange(own, dist)) return own;
    let best = null;
    for (const m of u.moves) if (inRange(m, dist) && m.guts <= paid && (!best || m.power > best.power)) best = m;
    return best;
  };
  const CHARGE_TOTAL = 16;
  const chargeAddOf = (u) => Math.max(0, CHARGE_TOTAL - (u && u.regen > 0 ? u.regen : 0));
  const ROUND_PER_UNIT = 30;
  const regenEff = (r, mul) => Math.max(1, Math.round((Number(r) || 0) * (mul == null ? REGEN_MUL : mul)));
  const REGEN_DMG_SWING = 0.2;  // 回復がいちばん速い種(A)は与ダメ ×(1−これ)、いちばん遅い種(G)は ×(1+これ)。真ん中は ×1(2026-11-13 社長「×0.80〜×1.20」)
  const GUTS_SWAP_IN = 40;    // 交代で出てきたときの最低ガッツ
  const ROUND_LIMIT = 150;    // 版9までの打ち切り(版10からは ROUND_PER_UNIT × 体数。道具のために名前だけ残す)
  const SWAP_COOLDOWN = 2;    // 出てきてから自分の手番2回は交代しない(行ったり来たりを防ぐ)
  const CRIT_MULT = 1.5;
  // 忠誠度・人気(2026-11-12 キズナ・案 masmon-plan/POWER.md 8章。助手側の計算 MASMON_CALC.noActChance・critOf と同じ数): 無い編成は 忠誠100・人気0 として、今の結果と1つも変わらない
  const LOYAL_NOACT = 0.0025;  // 自分の番ごとに (100 − 忠誠) × 0.25% でそっぽを向く(何もせずガッツだけたまる)
  const POP_CRIT = 1 / 500;    // 会心の率 + 人気 ÷ 5 %(人気100で +20%)
  const CRIT_CAP = 0.30;       // 技の会心の上限(TECH_LIMITS.crit と同じ)+ 人気の分
  const critWithPop = (base, pop) => (pop > 0 ? Math.min(CRIT_CAP + pop * POP_CRIT, base + pop * POP_CRIT) : base);
  // 技の熟練(0〜100。シュギョウの mh_assistant_masmon_train_v1)の効き。社長が「中」を選んだ(2026-11-11)
  const MASTERY_HIT_MAX = 0.06;    // 熟練100で命中 +6%
  const MASTERY_GUTS_CUT = 0.15;   // 熟練100でガッツ消費 −15%(四捨五入)
  const MASTERY_GUARD_ADD = 0.08;  // ガードの熟練100で受けるダメージがさらに −8%
  // 技ごとの強化 techBoost(2026-11-13 社長の決め・モンサクの熟練から作る。フレンド対戦・ランキングにも効く)。
  //   members[].techBoost = { 技id: { pow, hit, guts } }。pow=威力 ×(1+pow)・hit=命中に足す・guts=消費ガッツ ×(1−guts)
  //   端末から来た値をそのまま信じず、ここで切りそろえる(サーバも同じ芯なので同じ結果): 数でない・負は 0/上限を超えたら上限/覚えていない技は無視
  const TECH_BOOST_LIMITS = Object.freeze({ pow: 0.20, hit: 0.10, guts: 0.15 });
  // 能力の差の効き方のつまみ(2026-11-11 社長「実際バトルをしてほしい。それを観戦できるようにしたい」。決めるのは観戦してから)。
  //   1体ごとの6能力の合計と、出る全員の平均の合計との差を k 倍にする(6能力の配分=個性はそのまま)。
  //   A=いまのまま(本番の技表で合計+10%の側が約75%勝つ)/B=差を半分に(約62%)/C=差を1.5倍に(約85%)
  const BALANCE = Object.freeze({ A: 1, B: 0.5, C: 1.5 });
  // 技の数字の幅(MF2 の技の幅。docs/spec/ASSISTANT_MASMON_BATTLE.md「MF との対応」)。外れた値は切る
  const TECH_HABITS = Object.freeze(['heavy', 'sure', 'crit', 'drain', 'eco']); // 技の型(r1206-017・tools/assistant/techs2/tech-habit.js)
  const TECH_LIMITS = Object.freeze({ power: [1, 70], hit: [-25, 22], guts: [5, 60], crit: [0, 30], gd: [0, 45] });

  // ── 種(シード)から決まる乱数。文字列でも数でもよい ──
  const hashSeed = (seed) => {
    const s = String(seed == null ? '' : seed);
    let h = 1779033703 ^ s.length;
    for (let i = 0; i < s.length; i++) {
      h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  };
  const makeRng = (seed) => {
    let a = hashSeed(seed);
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
  const toInt = (v, lo, hi, def) => {
    const n = (v == null || v === '' || typeof v === 'boolean') ? NaN : Number(v);
    return Number.isFinite(n) ? clamp(Math.round(n), lo, hi) : def;
  };

  // ── 助手の性格(仕様書 §7 の仮の傾向)。重みは 1 が普通 ──
  //   aggr 攻め / caution 守り(ガードと反撃の怖さ) / thrift ガッツの節約 / mobility 間合いを取りに行く
  //   swap 交代の好み / gamble 大技(威力30以上)の好み / read 読みの良さ(戦術経験に足す)
  const STYLE_BASE = Object.freeze({ aggr: 1, caution: 1, thrift: 1, mobility: 1, swap: 1, gamble: 1, read: 0 });
  const STYLES = Object.freeze({
    mua:       Object.freeze({ label: '積極型', aggr: 1.3, caution: 0.75, thrift: 0.8, mobility: 1.0, swap: 0.7, gamble: 1.25, read: 0 }),
    kiki:      Object.freeze({ label: '分析型', aggr: 1.0, caution: 1.0, thrift: 1.1, mobility: 1.15, swap: 1.1, gamble: 0.85, read: 15 }),
    momosuke:  Object.freeze({ label: '安定型', aggr: 0.9, caution: 1.25, thrift: 1.25, mobility: 0.9, swap: 0.9, gamble: 0.75, read: 5 }),
    dra:       Object.freeze({ label: '大胆型', aggr: 1.4, caution: 0.6, thrift: 0.7, mobility: 1.2, swap: 0.5, gamble: 1.5, read: 0 }),
    atsu:      Object.freeze({ label: 'バランス型', aggr: 1.0, caution: 1.0, thrift: 1.0, mobility: 1.0, swap: 1.0, gamble: 1.0, read: 5 }),
    kyuko:     Object.freeze({ label: '研究型', aggr: 1.0, caution: 1.0, thrift: 1.05, mobility: 1.25, swap: 1.2, gamble: 1.0, read: 10 }),
    sorashido: Object.freeze({ label: '柔軟型', aggr: 1.05, caution: 1.0, thrift: 1.0, mobility: 1.3, swap: 1.4, gamble: 1.0, read: 5 }),
    erubin:    Object.freeze({ label: '防御型', aggr: 0.8, caution: 1.5, thrift: 1.15, mobility: 0.95, swap: 1.0, gamble: 0.8, read: 5 }),
  });
  // 作戦と交代の早さ(2026-11-11 社長「自分で決める」に 作戦・交代の早さ。数字はミセカタ2の案・鏡の対戦で勝率 47〜52%)。
  // 端末からは名前だけ受け、倍率は計算側の表で掛ける(フレンド対戦でサーバが同じ計算をし、数値の改ざんを通さない)
  const PLANS = Object.freeze({
    attack: Object.freeze({ label: '攻める', mul: Object.freeze({ aggr: 1.25, caution: 0.8, thrift: 0.85, gamble: 1.2 }) }),
    guard:  Object.freeze({ label: '守る',   mul: Object.freeze({ aggr: 0.85, caution: 1.3, thrift: 1.2, gamble: 0.8 }) }),
    range:  Object.freeze({ label: '間合い', mul: Object.freeze({ mobility: 1.35, thrift: 1.05 }) }),
    big:    Object.freeze({ label: '大技',   mul: Object.freeze({ gamble: 1.45, aggr: 1.1, thrift: 0.8 }) }),
  });
  const SWAP_PACES = Object.freeze({
    early: Object.freeze({ label: '早め',   mul: Object.freeze({ swap: 1.5 }) }),
    late:  Object.freeze({ label: 'ねばる', mul: Object.freeze({ swap: 0.55 }) }),
  });
  // 重みの範囲(作戦・上書きのあとに切る)。read(読み)は 0〜30
  const STYLE_RANGE = Object.freeze({ swap: [0.3, 2.0], read: [0, 30], other: [0.4, 1.8] });
  const styleOf = (assistantId, override, plan, swapPace) => {
    const base = STYLES[assistantId] || STYLES.atsu;
    const pm = (PLANS[plan] && PLANS[plan].mul) || {};
    const sm = (SWAP_PACES[swapPace] && SWAP_PACES[swapPace].mul) || {};
    const out = {};
    for (const k of Object.keys(STYLE_BASE)) {
      const o = override && Number.isFinite(Number(override[k])) ? Number(override[k]) : null;
      let v = o != null ? o : (Number.isFinite(base[k]) ? base[k] : STYLE_BASE[k]);
      v = v * (pm[k] || 1) * (sm[k] || 1);
      const [lo, hi] = STYLE_RANGE[k] || STYLE_RANGE.other;
      out[k] = clamp(v, lo, hi);
    }
    return out;
  };


  // ── 技表の写し(画面の変数から一度だけ作る。JSON にしてサーバへ持っていける) ──
  //   ASSISTANT_MASMON_TECHS = { version, species: { [種]: [ { id, name, kind:'pow'|'wise', dist:[0..3], power, hit, guts, crit, gd } ] } }
  const normTech = (t, idx) => {
    const x = t && typeof t === 'object' ? t : {};
    const num = (v, k, def) => { const n = Number(v); const [lo, hi] = TECH_LIMITS[k]; return Number.isFinite(n) ? clamp(Math.round(n), lo, hi) : def; };
    const dist = (Array.isArray(x.dist) ? x.dist : []).map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 3);
    return {
      id: typeof x.id === 'string' && x.id ? x.id : `t${idx}`,
      name: typeof x.name === 'string' && x.name ? x.name : `技${idx + 1}`,
      kind: x.kind === 'wise' ? 'wise' : 'pow',
      dist: dist.length ? [...new Set(dist)].sort() : [1],
      power: num(x.power, 'power', 10), hit: num(x.hit, 'hit', 0), guts: num(x.guts, 'guts', 20),
      crit: num(x.crit, 'crit', 5), gd: num(x.gd, 'gd', 0),
      start: !!(x.learn && x.learn.start),        // はじめから覚えている技(覚えた技の記録が無いときはこれだけ)
      // 技を使ったあとに移る間合い(資料の moveTo。0零〜3遠)。無い技は持たない(写しの形を今のままにする)
      ...(Number.isInteger(x.moveTo) && x.moveTo >= 0 && x.moveTo <= 3 ? { moveTo: x.moveTo } : {}),
      // 技の型(r1206-017 技表の habit。画面の札の印だけに使う。計算は読まない)。無い技は持たない
      ...(TECH_HABITS.includes(x.habit) ? { habit: x.habit } : {}),
    };
  };
  const buildCatalog = (src) => {
    const s = src || {};
    const mons = s.ALL_PLAYER_MONSTERS || {};
    const table = (s.ASSISTANT_MASMON_TECHS && s.ASSISTANT_MASMON_TECHS.species) || {};
    const species = {};
    for (const id of Object.keys(mons).sort()) {
      const m = mons[id];
      const techs = Array.isArray(table[id]) ? table[id].map(normTech) : [];
      if (!m || !techs.length) continue;            // 技表に無い種は対戦に出られない
      const apt = Array.isArray(m.distAptitude) && m.distAptitude.length === 4
        ? m.distAptitude.map(g => (GRADES.includes(g) ? g : 'C')) : ['C', 'C', 'C', 'C'];
      species[id] = { name: String(m.name || id), apt, techs, baseGuts: Number(m.baseGuts) || 0 };
    }
    // 種ごとのガッツのたまる速さ(毎ラウンドの自然回復): 表 ASSISTANT_MASMON_GUTS_REGEN(種 → 等級 'G'〜'S' か 回復の数)があればそれ、
    //   無ければモンヒロバトルの基礎ガッツ(baseGuts)の大きさで幅(GUTS_REGEN_MIN〜MAX)に並べる。
    //   与ダメの補正 dmgMul: 回復が速い種ほど少し下がり、遅い種ほど少し上がる(速さで得する分を威力で釣り合わせる)
    const gs = Object.values(species).map(v => v.baseGuts);
    const gMin = Math.min(...gs), gMax = Math.max(...gs);
    // 回復の表: 渡されたもの(試算・差し替え用)があればそれ、無ければ種ごとの等級(SPECIES_TRAITS の g)
    const regenTable = s.ASSISTANT_MASMON_GUTS_REGEN && typeof s.ASSISTANT_MASMON_GUTS_REGEN === 'object' ? s.ASSISTANT_MASMON_GUTS_REGEN
      : Object.fromEntries(Object.entries(SPECIES_TRAITS).map(([k, v]) => [k, v.g]));
    const half = (GUTS_REGEN_MAX - GUTS_REGEN_MIN) / 2;
    for (const [id, v] of Object.entries(species)) {
      // x … 回復の速さ(丸める前)。与ダメの補正は x から引く(等級の刻みどおりに等間隔)。回復そのものは整数に丸める
      const gTxt = typeof regenTable[id] === 'string' ? regenTable[id].trim().toUpperCase() : '';
      const gi = gradeIdx(gTxt);
      const step = (GUTS_REGEN_MAX - GUTS_REGEN_MIN) / (GUTS_REGEN_GRADES.length - 1);
      const num = Number(regenTable[id]);
      const fixed = gi >= 0 ? GUTS_REGEN_MIN + gi * step : (typeof regenTable[id] === 'number' && Number.isFinite(num) ? clamp(num, 1, 30) : NaN);
      v.regen = Number.isFinite(fixed) ? Math.round(fixed)
        : gMax > gMin ? GUTS_REGEN_MIN + Math.round((v.baseGuts - gMin) / (gMax - gMin) * (GUTS_REGEN_MAX - GUTS_REGEN_MIN)) : GUTS_REGEN;
      const x = Number.isFinite(fixed) ? fixed : v.regen; // 表の等級・数は丸める前の値で補正を決める(等級ごとに等間隔)
      v.dmgMul = half > 0 ? Math.round(Math.max(0.3, 1 - (x - (GUTS_REGEN_MIN + half)) / half * REGEN_DMG_SWING) * 1000) / 1000 : 1;
      // 移動速度(先手の足し分)とサイズ
      const tr = SPECIES_TRAITS[id] || {};
      const mi = gradeIdx(tr.m);
      v.first = mi >= 0 ? (mi - GUTS_REGEN_GRADES.indexOf('D')) * MOVE_SPEED_FIRST : 0;
      v.taken = mi >= 0 ? Math.round(Math.max(0.5, 1 + (mi - GUTS_REGEN_GRADES.indexOf('D')) * MOVE_SPEED_TAKEN) * 1000) / 1000 : 1;
      v.size = tr.z === 'S' || tr.z === 'L' ? tr.z : 'M';
      delete v.baseGuts;
    }
    const tv = s.ASSISTANT_MASMON_TECHS && Number(s.ASSISTANT_MASMON_TECHS.version);
    return { version: VERSION, techVersion: Number.isFinite(tv) ? tv : 0, species };
  };

  const LV_MAX = 99;   // 育成の Lv 1〜99(キズナ4の AMG_LV_MAX)。いまは強さに効かない(強さは6能力と熟練が持つ)
  // 距離適性(2026-11-13 社長「距離適性はモンサク用に効果調整して。与ダメや被ダメ・命中・回避等に影響。C を 0% として増減」)
  //   G〜M の12段。C が 0 段・上は B +1 … M +7・下は D −1 … G −4。いまいる間合いの段で、次の4つが増減する(止めない。M まで効く)
  const APT_DMG = 0.04;  // 与えるダメージ: 1段ごとに ±4%
  const APT_DEF = 0.02;  // 受けるダメージ: 1段ごとに ∓2%(得手の間合いでは受けるダメージが減る)
  const APT_HIT = 0.015; // 命中: 1段ごとに ±1.5%
  const APT_EVA = 0.015; // 回避: 1段ごとに ±1.5%(得手の間合いでは相手の命中が下がる)
  const APT_ABOVE_A = 0.5; // A より上(S〜M)の1段の効き目の割合(1 なら同じ刻み。0.5 なら半分の刻みでゆるやかに伸びる)
  const aptSteps = (grade) => { const i = GRADES.indexOf(grade); if (i < 0) return 0; const st = i - GRADES.indexOf('C'); const a = GRADES.indexOf('A') - GRADES.indexOf('C'); return st > a ? a + (st - a) * APT_ABOVE_A : st; };
  const aptMult = (grade) => Math.max(0.5, 1 + aptSteps(grade) * APT_DMG);

  // 1体ぶんの技の表。覚えている技(techs)だけ・熟練で命中とガッツ消費を直す。
  // 覚えた技の記録が無い(古い入れ物)ときは、はじめから覚えている技(learn.start)だけ。それも無い種は全部。
  // 記録があって1つも当てはまらなければ、はじめの技(無ければ最初の技)
  const startTechs = (sp) => { const st = sp.techs.filter(t => t.start); return st.length ? st : sp.techs.slice(); };
  const normTechBoost = (raw, techIds) => {
    const out = {};
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    for (const id of Array.isArray(techIds) ? techIds : []) {
      const b = Object.prototype.hasOwnProperty.call(raw, id) ? raw[id] : null;
      if (!b || typeof b !== 'object' || Array.isArray(b)) continue;
      const v = {};
      for (const k of Object.keys(TECH_BOOST_LIMITS)) {
        const x = b[k];
        const c = typeof x === 'number' && Number.isFinite(x) && x > 0 ? Math.min(TECH_BOOST_LIMITS[k], x) : 0;
        if (c > 0) v[k] = Math.round(c * 10000) / 10000;
      }
      if (Object.keys(v).length) out[id] = v;
    }
    return out;
  };
  // 受け継いだ技(モンサク「受け継ぐもの」β3 の試し・r1119-005): 種の表に無い技は、元の種の表から引く(techFrom = { 技id: 種 }。無ければ今までと同じ)
  const foreignTechs = (catalog, speciesId, techIds, techFrom) => {
    if (!Array.isArray(techIds) || !techFrom || typeof techFrom !== 'object') return [];
    const own = catalog.species[speciesId].techs;
    return techIds.filter(id => !own.some(t => t.id === id)).map((id) => { const f = techFrom[id]; const fs = typeof f === 'string' && catalog.species[f] ? catalog.species[f] : null; return fs ? fs.techs.find(t => t.id === id) || null : null; }).filter(Boolean);
  };
  const buildMoves = (catalog, speciesId, techIds, mastery, techBoost, techFrom) => {
    const sp = catalog.species[speciesId];
    const known = Array.isArray(techIds) ? sp.techs.filter(t => techIds.includes(t.id)).concat(foreignTechs(catalog, speciesId, techIds, techFrom)) : startTechs(sp);
    const list = known.length ? known : (sp.techs.some(t => t.start) ? startTechs(sp) : [sp.techs[0]]);
    return list.map(t => {
      const m = clamp(Number(mastery && mastery[t.id]) || 0, 0, 100);
      const b = (techBoost && techBoost[t.id]) || null;   // normalizeUnit で切りそろえ済み。無ければ今までと同じ数(同じ指紋)
      return { key: t.id, name: t.name, kind: t.kind, dist: t.dist, power: b && b.pow ? t.power / 20 * (1 + b.pow) : t.power / 20,
        hit: t.hit / 100 + m / 100 * MASTERY_HIT_MAX + (b && b.hit ? b.hit : 0),
        guts: b && b.guts ? Math.round(t.guts * (1 - m / 100 * MASTERY_GUTS_CUT) * (1 - b.guts)) : Math.round(t.guts * (1 - m / 100 * MASTERY_GUTS_CUT)),
        crit: t.crit / 100, gd: t.gd, big: t.power >= 30, base: { power: t.power, hit: t.hit, gd: t.gd, crit: t.crit, ...(t.habit ? { habit: t.habit } : {}) }, ...(t.moveTo != null ? { moveTo: t.moveTo } : {}) };
    });
  };

  // 助手のマスモンの並び(mh_assistant_life_masmon_v1 の行: monster・nick・lv)と育成の入れ物
  // (mh_assistant_masmon_grow_v1 の amgEntryOf の戻り: st・lv)と修行の入れ物(mh_assistant_masmon_train_v1 の
  // amgtEntryOf の戻り: m=熟練・learn=覚えた技。amgtBattleOf の { techs, mastery } でもよい)から、対戦の1体を作る。入れ物が無ければ既定値
  //   bond(助手の絆 mh_assistant_masmon_bond_v1 の1体: loy・pop)があれば忠誠度・人気も渡す。無ければ渡さない(= 忠誠100・人気0)
  const unitFromGrow = (row, entry, train, bond) => {
    const r = row && typeof row === 'object' ? row : {};
    const e = entry && typeof entry === 'object' ? entry : null;
    const t = train && typeof train === 'object' ? train : null;
    // 修行の入れ物 { m, learn } でも、受け渡し amgtBattleOf の { techs, mastery } でもよい
    const learn = t && (Array.isArray(t.techs) ? t.techs : t.learn);
    const techs = Array.isArray(learn) ? learn : (learn && typeof learn === 'object' ? Object.keys(learn).filter(k => learn[k]) : undefined);
    const mastery = t && (t.mastery && typeof t.mastery === 'object' ? t.mastery : (t.m && typeof t.m === 'object' ? t.m : undefined));
    const bd = bond && typeof bond === 'object' ? bond : null;
    return { species: r.monster, name: r.nick, lv: e && e.lv != null ? e.lv : r.lv, stats: e ? e.st : null,
      techs, mastery: mastery || undefined, ...(bd ? { loy: Math.round(Number(bd.loy)), pop: Math.floor(Number(bd.pop)) } : {}) };
  };

  // ── 入力の正規化(壊れた値は既定値で補う) ──
  // 子ごとに上げた間合い適性の段数(モンサクの育成・合体円盤石で継いだ分の合計。2026-11-13 社長の決め・開発部と同じ形)
  //   aptUp … [零, 近, 中, 遠] の整数。端末から来た値をそのまま信じず、ここで切りそろえる(サーバも同じ芯なので同じ結果):
  //   数の型の整数でないもの(文字列・小数)・負は 0/1つの間合いは per まで/合計が total を超えたら後ろの間合いから削る/M の数が mMax を超えたら、超えた分を(後ろから)SS+ に
  const APT_UP_LIMITS = Object.freeze({ total: 21, per: 11, mMax: 4 }); // total: 育成 +12・合体で継ぐ +6・覚醒と超覚醒 +3(2026-11-13 社長・開発部)
  const normAptUp = (a) => {
    const out = [0, 0, 0, 0];
    if (!Array.isArray(a)) return out;
    for (let i = 0; i < 4; i++) { const v = a[i]; out[i] = typeof v === 'number' && Number.isInteger(v) && v > 0 ? Math.min(APT_UP_LIMITS.per, v) : 0; }
    let over = out.reduce((x, y) => x + y, 0) - APT_UP_LIMITS.total;
    for (let i = 3; i >= 0 && over > 0; i--) { const cut = Math.min(out[i], over); out[i] -= cut; over -= cut; }
    return out;
  };
  const applyAptUp = (apt, up) => {
    const res = apt.map((g, i) => { const b = GRADES.indexOf(g); return GRADES[Math.min(GRADES.length - 1, (b < 0 ? GRADES.indexOf('C') : b) + (up[i] || 0))]; });
    let ms = res.filter((g) => g === 'M').length;
    for (let i = 3; i >= 0 && ms > APT_UP_LIMITS.mMax; i--) if (res[i] === 'M' && (up[i] || 0) > 0) { res[i] = 'SS+'; ms--; }
    return res;
  };
  const normalizeUnit = (u, catalog, statMax = STAT_MAX) => {
    const src = u && typeof u === 'object' ? u : {};
    const ids = Object.keys(catalog.species);
    const species = catalog.species[src.species] ? src.species : ids[0];
    const stats = {};
    // 能力は stats でも st(育成の入れ物 mh_assistant_masmon_grow_v1 の形)でもよい
    const raw = src.stats && typeof src.stats === 'object' ? src.stats : src.st;
    const ss = raw && typeof raw === 'object' ? raw : {};
    for (const k of STAT_KEYS) stats[k] = toInt(ss[k], 0, statMax, 100);
    const lv = toInt(src.lv, 1, LV_MAX, 1);
    // 覚えている技(無ければその種の全部)・熟練(技 id ごと+guard・dist・swap。無ければ 0)
    const techs = Array.isArray(src.techs) ? src.techs.filter(x => typeof x === 'string') : null;
    const mastery = {};
    const ms = src.mastery && typeof src.mastery === 'object' ? src.mastery : {};
    // 受け継いだ技の元の種(任意・モンサク r1119-005)。その種の表にその技があるものだけ残す
    let techFrom = null;
    if (techs && src.techFrom && typeof src.techFrom === 'object' && !Array.isArray(src.techFrom)) {
      for (const id of techs) { const f = src.techFrom[id]; if (typeof f === 'string' && catalog.species[f] && !catalog.species[species].techs.some(t => t.id === id) && catalog.species[f].techs.some(t => t.id === id)) (techFrom = techFrom || {})[id] = f; }
    }
    for (const k of [...catalog.species[species].techs.map(t => t.id), ...(techFrom ? Object.keys(techFrom) : []), 'guard', 'dist', 'swap']) mastery[k] = toInt(ms[k], 0, 100, 0);
    const loy = toInt(src.loy, 0, 100, 100); // 忠誠度(無ければ100)
    const pop = toInt(src.pop, 0, 100, 0);   // 人気(無ければ0)
    const aptUp = normAptUp(src.aptUp);        // 上げた間合い適性(無ければ 0 段)
    // 技ごとの強化(覚えている技だけ。techs が無ければはじめの技)
    const known = techs || startTechs(catalog.species[species]).map(t => t.id);
    const techBoost = normTechBoost(src.techBoost, catalog.species[species].techs.map(t => t.id).concat(techFrom ? Object.keys(techFrom) : []).filter(id => known.includes(id)));
    return { species, name: typeof src.name === 'string' && src.name ? src.name.slice(0, 24) : catalog.species[species].name, lv, stats, techs, mastery, loy, pop, aptUp, techBoost, ...(techFrom ? { techFrom } : {}) };
  };
  const normalizeTeam = (t, catalog, statMax = STAT_MAX) => {
    const src = t && typeof t === 'object' ? t : {};
    const list = (Array.isArray(src.members) ? src.members : []).slice(0, TEAM_MAX).map(u => normalizeUnit(u, catalog, statMax));
    if (!list.length) throw new Error('assistant-masmon-battle: members が空');
    return {
      assistantId: typeof src.assistantId === 'string' ? src.assistantId : 'atsu',
      tactics: toInt(src.tactics, 0, 100, 0),
      plan: PLANS[src.plan] ? src.plan : null,
      swapPace: SWAP_PACES[src.swapPace] ? src.swapPace : null,
      style: styleOf(src.assistantId, src.style, src.plan, src.swapPace),
      members: list,
    };
  };

  const maxHpOf = (stats) => 100 + Math.round(stats.life * 1.5);

  // ── 計算の部品(AI もこれで見積もる。実際の判定と同じ式) ──
  // モンスターファームの考え方を参考に(docs/spec/ASSISTANT_MASMON_BATTLE.md「MF との対応」):
  //   撃つときのガッツが多いほど当たりやすく(±5%)・重い(×0.9〜1.1)。g は撃つ前のガッツ(省くといまのガッツ)
  // 版9(2026-11-14 社長「味方・相手のステータスで基礎ダメージや基礎命中を決めて、技性能は係数として最後にかかる」「命中率はステや技性能で 1% も 99% もある」)
  //   ガッツ: 当たりやすさの比に ×1/1.85〜×1.85(50%の所で 35〜65%)・ダメージ ×0.7〜1.3。g は撃つ前のガッツ(省くといまのガッツ)
  const gutsHit = (g) => expDet(LN_HIT_GUTS * (clamp(g, 0, GUTS_MAX) - GUTS_MAX / 2) / (GUTS_MAX / 2));
  const gutsPow = (g) => 0.7 + clamp(g, 0, GUTS_MAX) / GUTS_MAX * 0.6;
  // 技の命中の係数(技表の hit は % の数。5 ごとに1段 = ×1.35。熟練・techBoost の上乗せも同じ物差し)
  const techHitMul = (mvHit) => expDet(LN_HIT_TECH_STEP * (Number(mvHit) || 0) * 100 / 5);
  // 比 → 確率。最後の切りは 1〜99% の1回だけ
  const oddsToP = (o) => o / (1 + o);
  //   ① 基礎命中: 能力差の効き exp(a·x + c·x|x|)(x = (命中−回避)/100。差が大きいほど効きが急)× ガッツ × 小さい体 を比で掛けて確率へ
  //   ② 間合いの適性: いまの強さ(±1.5%/段)のまま基礎命中に足す(技の係数の前=上下の端をつぶさない)
  //   ③ 技の係数を比に掛ける ④ 1〜99% で1回だけ切る
  //   dist … いまの間合い(渡したときだけ距離適性が命中・回避に効く)
  const baseHit = (atkU, defU, g, dist) => {
    const x = (atkU.stats.hit - defU.stats.eva) / 100;
    const o = expDet(HIT_STAT_A * x + HIT_STAT_C * x * Math.abs(x)) * gutsHit(g == null ? atkU.guts : g) * (defU.size === 'S' ? SIZE_SMALL_EVADE : 1);
    return clamp(oddsToP(o) + (Number.isInteger(dist) && atkU.apt && defU.apt ? aptSteps(atkU.apt[dist]) * APT_HIT - aptSteps(defU.apt[dist]) * APT_EVA : 0), 0.005, 0.995);
  };
  const hitChance = (atkU, defU, mv, g, dist) => {
    const b = baseHit(atkU, defU, g, dist);
    return clamp(oddsToP(b / (1 - b) * techHitMul(mv.hit)), HIT_MIN, HIT_MAX);
  };
  // 技表だけから見た命中の目安(%): 命中=回避・ガッツ半分・適性同じのとき。準備の画面・技の一覧の目安と代表の決め方に使う
  const techHitPreview = (hitPct, extra) => Math.round(clamp(oddsToP(techHitMul((Number(hitPct) || 0) / 100 + (Number(extra) || 0))), HIT_MIN, HIT_MAX) * 1000) / 10;
  // 基礎ダメージ(能力・間合い・ガッツ・受ける側)を出して、技の威力(power/20)を最後に掛ける
  const rawDamage = (atkU, defU, mv, dist, g) => {
    const a = atkU.stats[mv.kind];
    const atk = (20 + a * 0.6) * aptMult(atkU.apt[dist]) * gutsPow(g == null ? atkU.guts : g) * (atkU.dmgMul || 1) * DMG_ALL;
    // 受ける側: 丈夫さ(×0.9)に、受ける技と同じ種類の能力(ちから技ならちから・かしこさ技ならかしこさ)を丈夫さの半分の効き目(×0.45)で足す
    //   (2026-11-12 社長「ちから技のダメージが増加する/相手のちから技によるダメージを軽減する。かしこさも同じ。被ダメにも影響ある」)
    const def = 300 / (300 + defU.stats.tough * 0.9 + (defU.stats[mv.kind] || 0) * DEF_SAME_KIND) * (defU.size === 'L' ? 1 - SIZE_LARGE_CUT : 1)
      * Math.max(0.5, 1 - aptSteps(defU.apt ? defU.apt[dist] : 'C') * APT_DEF) // 受ける側の距離適性
      * (defU.taken || 1); // 受ける側の移動速度(速いほど多く受ける)
    return atk * def * mv.power;
  };
  const guardCut = (u) => clamp(0.35 + u.stats.tough / GUARD_TOUGH_REF * 0.25, 0.35, 0.6) + (u.mastery ? u.mastery.guard : 0) / 100 * MASTERY_GUARD_ADD;
  const canUse = (u, mv, dist) => mv.dist.includes(dist) && u.guts >= mv.guts;
  const inRange = (mv, dist) => mv.dist.includes(dist);
  const expected = (atkU, defU, mv, dist, guarded, g) => {
    const p = hitChance(atkU, defU, mv, g, dist);
    const crit = critWithPop(mv.crit, atkU.pop || 0);
    return p * rawDamage(atkU, defU, mv, dist, g) * (1 + crit * (CRIT_MULT - 1)) * (guarded ? 1 - guardCut(defU) : 1);
  };
  // 届く距離で一番よい技の期待ダメージ(ガッツが足りるかは gutsAvail で見る)
  const bestThreat = (atkU, defU, dist, gutsAvail) => {
    let best = 0;
    for (const mv of atkU.moves) {
      if (!inRange(mv, dist) || gutsAvail < mv.guts) continue;
      const e = expected(atkU, defU, mv, dist, false, gutsAvail);
      if (e > best) best = e;
    }
    return best;
  };
  // 相性: この組み合わせで、どちらが何手で倒せそうか(大きいほど自分が有利)
  const matchup = (me, foe, dist) => {
    let myBest = 0, foeBest = 0;
    for (let d = 0; d < 4; d++) {
      const w = d === dist ? 1.2 : 1;
      myBest = Math.max(myBest, bestThreat(me, foe, d, GUTS_MAX) * w);
      foeBest = Math.max(foeBest, bestThreat(foe, me, d, GUTS_MAX) * w);
    }
    const myTurns = foe.hp / Math.max(1, myBest * 0.55);   // 0.55 = ガッツの都合で毎手は撃てない分
    const foeTurns = me.hp / Math.max(1, foeBest * 0.55);
    return foeTurns - myTurns;
  };

  // ── 助手の AI: 手の候補に点を付けて一番高いものを選ぶ ──
  //   期待ダメージ・命中率・ガッツ消費・残りライフ・反撃の怖さ・距離・交代の得 を比べ、性格の重みを掛ける。
  //   戦術経験(0〜100)が低いほど見積もりがぶれる(ゆらぎ)。ただし「明らかに損な手」は最初から候補に入れない。
  const chooseAction = (ctx, side) => {
    const st = ctx.state;
    const me = st.teams[side];
    const foeSide = side === 'A' ? 'B' : 'A';
    const foeT = st.teams[foeSide];
    const u = me.units[me.active];
    const f = foeT.units[foeT.active];
    const dist = st.dist;
    const sty = me.style;
    const skill = clamp((me.tactics + sty.read) / 100, 0, 1);
    const cands = [];
    const foeNextGuts = Math.min(GUTS_MAX, f.guts + f.regen);
    const threatNow = bestThreat(f, u, dist, foeNextGuts);
    const hpFrac = u.hp / u.maxHp;
    const danger = threatNow / Math.max(1, u.hp);          // 次の一撃で失う割合
    // 間合いの取り合いで、この側が動くのをやめる番か(antiStall のときだけ)
    const stl = st.stall;
    const yieldNow = !!(ctx.antiStall && stl && stl.by && side === (stl.breaks % 2 === 0 ? stl.by : (stl.by === 'A' ? 'B' : 'A')));
    // cpuFocus(r1207-003 D): 撃てる技があるか・続けて何回動いたか
    const focus = !!ctx.cpuFocus;
    const canFireNow = focus && u.moves.some(mv => inRange(mv, dist));   // 届く技があれば(ガッツが足りなければためる)動かない
    const moveCapped = focus && (u.mvNoTech || 0) >= CPU_MOVE_MAX;

    // 技
    let bestTech = 0;
    for (const mv of u.moves) {
      if (!canUse(u, mv, dist)) continue;
      const e = expected(u, f, mv, dist, f.guarding);
      const p = hitChance(u, f, mv, undefined, dist);
      let score = Math.min(e, f.hp) / f.maxHp * 100 * sty.aggr;
      if (e >= f.hp) score += 35 * p * sty.aggr;                    // 倒しきれそう
      // ガッツの節約: 使ったあと次の手で撃てなくなる分(危ないときは気にしない)
      score -= Math.max(0, mv.guts - u.regen) * 0.12 * sty.thrift * (1 - Math.min(1, danger));
      if (mv.big) score *= 1 + (sty.gamble - 1) * 0.8;               // 大技(威力30以上)の好み
      // ガッツダウン: 当たれば相手が次に撃てる技が減る(相手のガッツが少ないほど効く)
      if (mv.gd > 0) score += p * Math.min(mv.gd, f.guts) * 0.12 * (0.6 + 0.4 * skill);
      if (score > bestTech) bestTech = score;
      cands.push({ type: 'tech', key: mv.key, score, why: e >= f.hp ? 'finish' : (mv.gd > 0 && mv.gd >= 20 ? 'gutsDown' : (mv.big ? 'big' : 'attack')) });
    }
    // 移動(1歩)。手番を1つ使う=いま撃てる技を捨てる。相手も動けるので、得は半分しか当てにしない
    //   移動はガッツを払う(払う量は続けて動くほど上がる)。払えなければ候補に入れない。払った分は撃てる技が減る損として見る
    const reachHere = u.moves.some(mv => inRange(mv, dist));
    const mCost = moveCostOf(u);
    const canMove = u.guts >= mCost && !canFireNow && !moveCapped;
    const gutsAfterMove = Math.max(0, Math.min(GUTS_MAX, u.guts - mCost + u.regen));
    const costPain = mCost * 0.12 * sty.thrift * (1 - Math.min(1, danger) * 0.5) + (mCost > MOVE_COST_STEP ? (mCost - MOVE_COST_STEP) * 0.25 : 0);
    for (const step of [-1, 1]) {
      const nd = dist + step;
      if (nd < 0 || nd > 3 || !canMove) continue;
      const gain = bestThreat(u, f, nd, gutsAfterMove) - bestThreat(u, f, dist, gutsAfterMove);
      const risk = bestThreat(f, u, nd, foeNextGuts) - threatNow;
      // 読みが浅いうちは、相手の反撃(risk)を半分しか見ない
      let score = (gain / f.maxHp * 100 * sty.aggr - risk / u.maxHp * 100 * sty.caution * (0.5 + 0.5 * skill)) * 0.9 * sty.mobility;
      score -= bestTech * 0.7 + 2 + costPain;   // 続けて動くほど払う量が上がって損(行ったり来たりを防ぐ)
      // どの技も届かない距離にいるなら、届く方へ
      const toReach = !reachHere && u.moves.some(mv => inRange(mv, nd));
      if (focus && !toReach && !(gain > 0)) continue;   // 自分の技が届くようにならない移動(逃げるだけ)は選ばない
      if (toReach) score += 20;
      if (yieldNow) score -= STALL_PAIN;
      cands.push({ type: 'move', step, score, why: toReach ? 'reach' : (gain > 0 ? 'better' : 'safer') });
    }
    // 移動攻撃(moveAttack のときだけ): 1歩動いて、相手の次の手のあとに撃つ。相手が動くかもしれないので見込みは 7 割
    if (ctx.moveAttack && !canFireNow && !(st.mAtk && st.mAtk.by === side) && u.guts >= mCost) {
      for (const step of [-1, 1]) {
        const nd = dist + step;
        if (nd < 0 || nd > 3) continue;
        for (const mv of u.moves) {
          if (!inRange(mv, nd) || u.guts < mCost + mv.guts) continue;
          const g = u.guts - mCost;
          const p0 = hitChance(u, f, mv, g, nd);
          const e = expected(u, f, mv, nd, false, g) * MOVE_ATK_POW * Math.max(0, p0 - MOVE_ATK_HIT) / Math.max(0.01, p0);
          // 相手が1歩動いても撃てるか(ずれた先で切り替わる技があるか)。撃てない間合いが多いほど空振りしやすいので割り引く
          const near = [nd - 1, nd, nd + 1].filter(x => x >= 0 && x <= 3);
          const cover = near.filter(x => moveAtkSwitch(u, mv.key, mv.guts, x)).length / near.length;
          let score = Math.min(e, f.hp) / f.maxHp * 100 * sty.aggr * 0.7 * (0.3 + 0.7 * cover);
          score -= Math.max(0, mv.guts - u.regen) * 0.12 * sty.thrift * (1 - Math.min(1, danger));
          score -= costPain;
          const risk = bestThreat(f, u, nd, foeNextGuts) - threatNow;
          score -= risk / u.maxHp * 100 * sty.caution * (0.5 + 0.5 * skill) * 0.5;
          if (!reachHere) score += 6;
          cands.push({ type: 'moveAtk', step, key: mv.key, score, why: 'moveAtk' });
        }
      }
    }
    // ふきとばし(零距離だけ): 相手が1手打ったあとに遠へ。遠の方が自分に得(自分の遠の技が強い・相手の零の技が怖い)なら選ぶ
    if (dist === 0 && canMove && !(st.blow && st.blow.by === side)) {
      const gain = bestThreat(u, f, 3, gutsAfterMove) - bestThreat(u, f, 0, gutsAfterMove);
      const risk = bestThreat(f, u, 3, foeNextGuts) - threatNow;
      let score = (gain / f.maxHp * 100 * sty.aggr - risk / u.maxHp * 100 * sty.caution * (0.5 + 0.5 * skill)) * 0.9 * sty.mobility;
      score -= bestTech * 0.7 + 2 + costPain;
      const toReach = !reachHere && u.moves.some(mv => inRange(mv, 3));
      if (focus && !toReach && !(gain > 0)) { /* 逃げるだけのふきとばしは選ばない */ } else {
      if (toReach) score += 20;
      if (st.blow) score -= 30;                                  // 相手のふきとばしが待っている(どのみち遠になる)
      if (yieldNow) score -= STALL_PAIN;
      cands.push({ type: 'blow', score, why: toReach ? 'reach' : (gain > 0 ? 'better' : 'safer') });
      }
    }
    // ガード(相手が撃ってこなければ無駄になるので、見込みは 6 割)
    if (threatNow > 0) {
      const saved = threatNow * guardCut(u) * 0.6;
      let score = saved / u.maxHp * 100 * (0.4 + 0.6 * sty.caution) * (0.8 + (1 - hpFrac) * 0.6) * (0.5 + 0.5 * skill);
      score -= bestTech * (0.45 - 0.15 * (sty.caution - 1));
      cands.push({ type: 'guard', score, why: hpFrac < 0.5 ? 'lowHp' : 'block' });
    } else if (yieldNow) cands.push({ type: 'guard', score: -STALL_PAIN / 2, why: 'block' }); // 動くのをやめる番は、ためられなくても待てるように
    // ためる(ガッツが満タンなら候補に入れない)
    if (u.guts < GUTS_MAX) {
      const afterGuts = Math.min(GUTS_MAX, u.guts + chargeAddOf(u) + u.regen);   // ためた番の上乗せ + 次の自動ガッツ回復(r1115-133)
      const nowBest = bestThreat(u, f, dist, u.guts);
      const laterBest = bestThreat(u, f, dist, afterGuts);
      // 版10: ガッツが命中・重さに効く分を見落としていたので、ためるの重みを 0.6 → 12 に(自動ガッツ回復が半分の決まりで測り直し・忠誠度が低いほど勝ちにくい関係が戻る。r1115-110 の AI の見直し)
      let score = (laterBest - nowBest) / f.maxHp * 100 * 12 * (0.8 + 0.2 * sty.thrift);
      score -= danger * 20 * (0.8 + 0.2 * sty.caution);              // 危ないときにためるのは損
      if (nowBest === 0 && laterBest > 0) score += 8;
      cands.push({ type: 'charge', score, why: nowBest === 0 ? 'noGuts' : 'saveUp' });
    }
    // 交代(勝ち抜きの決まりでは出さない)
    if (u.swapCooldown <= 0 && !ctx.noSwap) {
      const cur = matchup(u, f, dist);
      for (let i = 0; i < me.units.length; i++) {
        const b = me.units[i];
        if (i === me.active || b.hp <= 0) continue;
        const gain = matchup(b, f, dist) - cur;
        let score = gain * 6 * sty.swap * (0.4 + 0.6 * skill);
        if (danger >= 1 && hpFrac < 0.5) score += 10 * sty.swap * skill;  // このままだと倒される → 逃がす
        score -= 6;                                                       // 手番を使う分
        cands.push({ type: 'swap', to: i, score, why: danger >= 1 && hpFrac < 0.5 ? 'rescue' : 'matchup' });
      }
    }
    if (!cands.length) cands.push({ type: 'charge', score: 0, why: 'noGuts' });       // ガッツ満タンで何もできない時の保険(実際は起きない)

    // 最低限の判断(戦術経験に関係なく): 当たれば確実に倒せる技があれば、一番当たりやすいものを撃つ
    let sure = null;
    for (const mv of u.moves) {
      if (!canUse(u, mv, dist)) continue;
      const minDmg = rawDamage(u, f, mv, dist) * 0.9 * (f.guarding ? 1 - guardCut(f) : 1);
      if (minDmg < f.hp) continue;
      const p = hitChance(u, f, mv, undefined, dist);
      if (!sure || p > sure.p || (p === sure.p && mv.guts < sure.guts)) sure = { key: mv.key, p, guts: mv.guts };
    }
    if (sure) {
      const pick = cands.find(c => c.type === 'tech' && c.key === sure.key);
      pick.eval = pick.score;
      pick.why = 'finish';
      if (ctx.trace) ctx.lastCands = cands.map(c => Object.assign({}, c, { score: Math.round(c.score * 10) / 10 }));
      return pick;
    }
    // 戦術経験が低いほど、見積もりがぶれる(最大 ±noise)
    const noise = 2 + (1 - skill) * 14;
    let best = null;
    for (const c of cands) {
      c.eval = c.score + (ctx.rng() * 2 - 1) * noise;
      if (!best || c.eval > best.eval) best = c;
    }
    if (ctx.trace) ctx.lastCands = cands.map(c => Object.assign({}, c, { score: Math.round(c.score * 10) / 10, eval: Math.round(c.eval * 10) / 10 }));
    return best;
  };

  // 倒れたときに次に出す1体(相性の一番よいもの)
  const chooseReplacement = (ctx, side) => {
    const st = ctx.state;
    const me = st.teams[side];
    const foeT = st.teams[side === 'A' ? 'B' : 'A'];
    const f = foeT.units[foeT.active];
    let best = -1, bestScore = -Infinity;
    for (let i = 0; i < me.units.length; i++) {
      const b = me.units[i];
      if (b.hp <= 0) continue;
      const skill = clamp((me.tactics + me.style.read) / 100, 0, 1);
      const s = (f && f.hp > 0 ? matchup(b, f, st.dist) : 0) + (ctx.rng() * 2 - 1) * (1 + (1 - skill) * 4) - i * 0.01;
      if (s > bestScore) { bestScore = s; best = i; }
    }
    return best;
  };

  // 対戦の初めの状態(検査からも使う)
  const setupState = (inp, catalog) => {
    const statMax = inp && inp.statMax != null ? toInt(inp.statMax, STAT_MAX, STAT_MAX_RULE, STAT_MAX) : STAT_MAX;
    const mkTeam = (t) => {
      const nt = normalizeTeam(t, catalog, statMax);
      return {
        assistantId: nt.assistantId, tactics: nt.tactics, plan: nt.plan, swapPace: nt.swapPace, style: nt.style, active: 0,
        units: nt.members.map(m => {
          const maxHp = maxHpOf(m.stats);
          return { species: m.species, name: m.name, lv: m.lv, stats: m.stats, apt: applyAptUp(catalog.species[m.species].apt, m.aptUp || [0, 0, 0, 0]),
            moves: buildMoves(catalog, m.species, m.techs, m.mastery, m.techBoost, m.techFrom), mastery: m.mastery, maxHp, hp: maxHp, guts: GUTS_START, regen: catalog.species[m.species].regen, dmgMul: catalog.species[m.species].dmgMul || 1, first: catalog.species[m.species].first || 0, taken: catalog.species[m.species].taken || 1, size: catalog.species[m.species].size || 'M',
            guarding: false, swapCooldown: SWAP_COOLDOWN, moveStreak: 0, moveLv: 0, loy: m.loy, pop: m.pop };
        }),
      };
    };
    return { teams: { A: mkTeam(inp.teamA), B: mkTeam(inp.teamB) }, dist: DIST_START, round: 0 };
  };

  // 能力の差の効き方: 1体ごとの合計の差を k 倍(A は何もしない=結果は変わらない)
  const applyBalance = (state, k) => {
    if (k === 1) return;
    const all = [...state.teams.A.units, ...state.teams.B.units];
    const sum = (u) => STAT_KEYS.reduce((t, key) => t + u.stats[key], 0);
    const avg = all.reduce((t, u) => t + sum(u), 0) / all.length;
    for (const u of all) {
      const tot = sum(u);
      if (tot <= 0) continue;
      const f = (avg + (tot - avg) * k) / tot;
      const st = {};
      for (const key of STAT_KEYS) st[key] = clamp(Math.round(u.stats[key] * f), 0, STAT_MAX);
      u.stats = st;
      u.maxHp = maxHpOf(st); u.hp = u.maxHp;
    }
  };

  const ACTION_EVS = ['tech', 'move', 'guard', 'charge', 'swap', 'blow'];

  // ── その試合だけの上乗せ(buffs) ──
  //   壊れた値・範囲外は切る。効くものが1つも無ければ null(= 今までと同じ計算の道)
  const BUFF_LIMITS = Object.freeze({ guts: [0, 50], hit1: [0, 0.5], crit: [0, 0.5], missCut: [0, 1], eva: [0, 0.5] });
  const normalizeBuffs = (b) => {
    if (!b || typeof b !== 'object') return null;
    const out = {};
    for (const k of Object.keys(BUFF_LIMITS)) {
      const n = Number(b[k]);
      if (!Number.isFinite(n)) continue;
      const v = k === 'guts' ? Math.round(clamp(n, BUFF_LIMITS[k][0], BUFF_LIMITS[k][1])) : clamp(n, BUFF_LIMITS[k][0], BUFF_LIMITS[k][1]);
      if (v > 0) out[k] = v;
    }
    if (b.noSulk === true) out.noSulk = true;
    return Object.keys(out).length ? out : null;
  };
  // 実際に当たるかの率に上乗せを足す(AI の見積もりには入れない)。上乗せが無いときは p をそのまま返す
  const buffedHit = (p, bAtk, bDef, first) => {
    if (!bAtk && !bDef) return p;
    let q = p;
    if (bAtk && first && bAtk.hit1) q += bAtk.hit1;
    if (bDef && bDef.eva) q -= bDef.eva;
    q = clamp(q, HIT_MIN, HIT_MAX);
    if (bAtk && bAtk.missCut) q = 1 - (1 - q) * (1 - bAtk.missCut);
    return clamp(q, HIT_MIN, HIT_MAX);
  };
  // ── 試合の決まり(rules・β の練習だけ) ──
  //   壊れた値・範囲外は切る。効くものが1つも無ければ null(= 今までと同じ計算の道)
  const RULE_LIMITS = Object.freeze({ distStart: [0, 3], gutsStart: [0, GUTS_MAX] });
  const normalizeRules = (r) => {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    const out = {};
    for (const k of Object.keys(RULE_LIMITS)) {
      if (r[k] === undefined || r[k] === null || r[k] === '') continue;
      const n = Number(r[k]);
      if (Number.isFinite(n)) out[k] = Math.round(clamp(n, RULE_LIMITS[k][0], RULE_LIMITS[k][1]));
    }
    if (r.noSwap === true) out.noSwap = true;
    return Object.keys(out).length ? out : null;
  };
  // 試合の記録から、最初の行動(tech・move・guard・charge・swap)の行を取り出す。side を渡すとその側の1手目
  const firstAction = (log, side) => (Array.isArray(log) ? log : []).find(e => e && ACTION_EVS.includes(e.ev) && (!side || e.side === side)) || null;

  // ── 本体 ──
  // 試合の流れ(ジェネレータ)。ctl[side] が真の側は、手番ごとに手を聞く(yield)。
  //   聞かれる形: { kind:'act', side } → 返す手 { type:'tech', key } / { type:'move', step:-1|1 } / { type:'guard' } / { type:'charge' } / { type:'swap', to }
  //              { kind:'enter', side }(3体で倒れたあとの次の子)→ 返す手 { type:'enter', to }
  //   ctl が両方偽なら一度も止まらない = simulate(オート)。乱数の引き方も記録も、止まれる形にする前と1つも変わらない
  //   (検査 tools/masmon-battle/masmon-manual-check.js が、直す前の計算の指紋の控え auto-golden.json と突き合わせる)。
  //   自分で選んだ手番では AI の見積もりの乱数(ゆらぎ)を引かない。忠誠度の「動かない番」は手を聞く前に決まる(選べない)
  function* battleFlow(inp, catalog, ctl) {
    const rng = makeRng(inp.seed);
    const sizeOf = (t) => (t && Array.isArray(t.members) ? Math.max(1, Math.min(TEAM_MAX, t.members.length)) : 1);
    const roundLimit = toInt(inp.roundLimit, 1, 1000, ROUND_PER_UNIT * Math.max(sizeOf(inp.teamA), sizeOf(inp.teamB)));
    const state = setupState(inp, catalog);
    const balance = BALANCE[inp.balance] != null ? inp.balance : 'A';
    applyBalance(state, BALANCE[balance]);
    // 上乗せ(渡されたときだけ。乱数は引かない)
    const buffs = { A: null, B: null };
    if (inp.buffs && typeof inp.buffs === 'object') { buffs.A = normalizeBuffs(inp.buffs.A); buffs.B = normalizeBuffs(inp.buffs.B); }
    const usedFirst = { A: false, B: false };
    const rules = normalizeRules(inp.rules);
    if (rules && rules.gutsStart !== undefined) for (const side of ['A', 'B']) for (const x of state.teams[side].units) x.guts = rules.gutsStart;
    for (const side of ['A', 'B']) {
      if (buffs[side] && buffs[side].guts) for (const x of state.teams[side].units) x.guts = Math.min(GUTS_MAX, x.guts + buffs[side].guts);
    }
    state.dist = 1 + Math.floor(rng() * 2);
    if (rules && rules.distStart !== undefined) state.dist = rules.distStart;   // 乱数は上で引いたまま(ほかの流れをずらさない)
    // ガッツの回復の規則(モンサク・2026-11-15 r1115-090 社長「全部半分」): gutsPlan:{ regen, move, charge }(倍率 0.1〜1)。版10から既定は全部の試合で半分(REGEN_MUL)。渡したときだけ替わる(指紋も変わらない)
    const gp = inp.gutsPlan && typeof inp.gutsPlan === 'object' ? inp.gutsPlan : null;
    const mulOf = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? clamp(Number(v), 0.1, 1) : 1);
    //   版10から gutsPlan で効くのは regen だけ(move・charge は無視。移動・ガードの上乗せは無く、ためた番の合計は CHARGE_TOTAL=r1115-110・133)
    const regenMul = gp && gp.regen !== undefined ? mulOf(gp.regen) : REGEN_MUL;
    for (const side of ['A', 'B']) for (const x of state.teams[side].units) x.regen = regenEff(x.regen, regenMul);
    const ctx = { state, rng, trace: !!inp.trace, lastCands: null, buffs, noSwap: !!(rules && rules.noSwap), antiStall: inp.antiStall === true, cpuFocus: inp.cpuFocus === true, moveAttack: inp.moveAttack === true };
    if (ctx.antiStall) state.stall = { A: 0, B: 0, by: null, breaks: 0 };   // 間合いの取り合いを数える(技が出ないまま動いた回数)
    const log = [];
    const alive = (side) => state.teams[side].units.some(x => x.hp > 0);
    const unitOf = (side) => state.teams[side].units[state.teams[side].active];
    const push = (e) => {
      const row = Object.assign({ r: state.round, d: state.dist }, e);
      if (ACTION_EVS.includes(e.ev)) { row.ga = unitOf('A').guts; row.gb = unitOf('B').guts; }   // 手のあとの両方の場のガッツ
      if (ctx.trace && ctx.lastCands && ACTION_EVS.includes(e.ev)) { row.cands = ctx.lastCands; ctx.lastCands = null; }
      log.push(row);
    };
    const flow = { state, log, ctx, buffs, rules, usedFirst, done: false, result: null };
    yield { kind: 'init', flow };   // 外から状態を見られるように最初に1回だけ渡す(simulate は読み捨てる)

    const movesOf = (side) => state.teams[side].units.map(x => x.moves.map(m => ({ id: m.key, name: m.name, kind: m.kind, guts: m.guts, dist: m.dist })));
    const ver = [...state.teams.A.units, ...state.teams.B.units].some(x => x.loy < 100 || x.pop > 0) ? VERSION : VERSION_PLAIN;
    const ctlRow = ctl.A || ctl.B ? { ctl: Object.assign({}, ctl.A ? { A: 'human' } : {}, ctl.B ? { B: 'human' } : {}) } : {};
    push({ ev: 'start', v: ver, balance,
      plan: { A: state.teams.A.plan, B: state.teams.B.plan }, swapPace: { A: state.teams.A.swapPace, B: state.teams.B.swapPace }, a: state.teams.A.units.map(x => x.name), b: state.teams.B.units.map(x => x.name),
      aMoves: movesOf('A'), bMoves: movesOf('B'),
      aHp: state.teams.A.units.map(x => x.maxHp), bHp: state.teams.B.units.map(x => x.maxHp),
      ...(buffs.A || buffs.B ? { buffs: { A: buffs.A, B: buffs.B } } : {}), ...(rules ? { rules } : {}), ...ctlRow });
    push({ ev: 'enter', side: 'A', i: 0, name: unitOf('A').name });
    push({ ev: 'enter', side: 'B', i: 0, name: unitOf('B').name });

    let winner = null, reason = null;
    // 与えたダメージ・消費ガッツの合計(判定 judge:'three' が使う。ログにも乱数にも触れない)
    const tally = { A: { dmg: 0, guts: 0 }, B: { dmg: 0, guts: 0 } };
    function* act(side) {
      const foeSide = side === 'A' ? 'B' : 'A';
      const me = state.teams[side];
      const u = unitOf(side);
      const f = unitOf(foeSide);
      u.guarding = false;
      // 忠誠度が100未満のときだけ乱数を引く(忠誠100・無い編成は乱数の列も今と同じ)
      if (u.loy < 100 && !(buffs[side] && buffs[side].noSulk) && rng() < (100 - u.loy) * LOYAL_NOACT) {
        u.guts = Math.min(GUTS_MAX, u.guts + chargeAddOf(u));
        push({ ev: 'charge', side, i: me.active, why: 'sulk', guts: u.guts });
        u.swapCooldown = Math.max(0, u.swapCooldown - 1); u.moveStreak = 0; u.moveLv = Math.max(0, u.moveLv - 1); // 「ためる」と同じあと始末
        return;
      }
      let c;
      const stl = state.stall;
      if (stl && !stl.by && stl.A >= STALL_MOVES && stl.B >= STALL_MOVES) stl.by = side;   // 取り合いに先に気づいた側
      if (ctl[side]) { const got = yield { kind: 'act', side }; c = Object.assign({}, got, { why: got.aiWhy || 'player' }); }
      else c = chooseAction(ctx, side);
      if (c.type === 'tech') {
        const mv = u.moves.find(m => m.key === c.key);
        const g0 = u.guts;                       // 撃つ前のガッツで当たり・重さを決める
        u.guts -= mv.guts;
        tally[side].guts += mv.guts;
        const p = buffedHit(hitChance(u, f, mv, g0, state.dist), buffs[side], buffs[foeSide], !usedFirst[side]);
        usedFirst[side] = true;
        const hit = rng() < p;
        let dmg = 0, crit = false;
        if (hit) {
          const cr = critWithPop(mv.crit, u.pop || 0);
          crit = rng() < (buffs[side] && buffs[side].crit ? Math.min(1, cr + buffs[side].crit) : cr);
          const swing = 0.9 + rng() * 0.2;
          dmg = rawDamage(u, f, mv, state.dist, g0) * swing * (crit ? CRIT_MULT : 1) * (f.guarding ? 1 - guardCut(f) : 1);
          dmg = Math.max(1, Math.round(dmg));
          tally[side].dmg += Math.min(dmg, f.hp);
          f.hp = Math.max(0, f.hp - dmg);
        }
        const gd = hit && mv.gd > 0 ? Math.min(mv.gd, f.guts) : 0;   // ガッツダウン
        f.guts -= gd;
        push({ ev: 'tech', side, i: me.active, ti: state.teams[foeSide].active, p: Math.round(p * 1000) / 10, why: c.why, move: mv.key, name: mv.name, kind: mv.kind, hit, crit, dmg,
          guarded: !!(hit && f.guarding), guts: u.guts, foeHp: f.hp, gd, foeGuts: f.guts });
        // 移動先のある技(資料の moveTo): 使ったあと、当たり外れに関係なくその間合いへ移る(移動の行を1つ残す。ガッツは増えない)。
        //   相手が倒れたときは移らない(次のモンスターは今の間合いで出る)
        if (mv.moveTo != null && mv.moveTo !== state.dist && f.hp > 0) {
          const from = state.dist; state.dist = mv.moveTo;
          push({ ev: 'move', side, i: me.active, why: 'techMove', step: mv.moveTo > from ? 1 : -1, to: state.dist, guts: u.guts, byTech: mv.key });
        }
      } else if (c.type === 'moveAtk') {
        // 移動攻撃: いま1歩動き、技は相手の次の手のあとに出る(下の fireMoveAtk)
        const mv = u.moves.find(m => m.key === c.key);
        const cost = moveCostOf(u);
        u.guts = Math.max(0, u.guts - cost - mv.guts);
        tally[side].guts += mv.guts;
        state.dist = clamp(state.dist + c.step, 0, 3);
        state.mAtk = { by: side, i: me.active, key: mv.key, paid: mv.guts };
        push({ ev: 'move', side, i: me.active, why: 'moveAtk', step: c.step, to: state.dist, guts: u.guts, cost, byTech: mv.key, name: mv.name });
      } else if (c.type === 'move') {
        const cost = moveCostOf(u);
        u.guts = Math.max(0, u.guts - cost);
        state.dist = clamp(state.dist + c.step, 0, 3);
        push({ ev: 'move', side, i: me.active, why: c.why, step: c.step, to: state.dist, guts: u.guts, cost });
      } else if (c.type === 'blow') {
        // ふきとばし(r1115-110): 撃った手番では動かない。相手が1手打ったあとに遠へ(下の act の外で起こす)
        const cost = moveCostOf(u);
        u.guts = Math.max(0, u.guts - cost);
        state.blow = { by: side, i: me.active };
        push({ ev: 'blow', side, i: me.active, ti: state.teams[foeSide].active, why: c.why, name: '吹き飛ばし', guts: u.guts, cost });
      } else if (c.type === 'guard') {
        u.guarding = true;
        push({ ev: 'guard', side, i: me.active, why: c.why, name: 'ガード', guts: u.guts });
      } else if (c.type === 'charge') {
        u.guts = Math.min(GUTS_MAX, u.guts + chargeAddOf(u));   // ためた番の合計が CHARGE_TOTAL になる分だけさらに(r1115-133)
        push({ ev: 'charge', side, i: me.active, why: c.why, guts: u.guts });
      } else if (c.type === 'swap') {
        const from = me.active;
        u.guarding = false;
        me.active = c.to;
        const n = unitOf(side);
        n.guts = Math.max(n.guts, GUTS_SWAP_IN);
        n.swapCooldown = SWAP_COOLDOWN;
        n.moveLv = 0;
        push({ ev: 'swap', side, from, why: c.why, i: c.to, name: n.name, guts: n.guts });
      }
      u.swapCooldown = Math.max(0, u.swapCooldown - 1);
      u.moveStreak = c.type === 'move' || c.type === 'blow' ? u.moveStreak + 1 : 0;
      if (c.type === 'move' || c.type === 'blow') u.mvNoTech = (u.mvNoTech || 0) + 1;   // 技が出るまでの移動の数(cpuFocus の上限に使う)
      else if (c.type === 'tech') techFired();
      if (stl) {
        if (c.type === 'tech' || c.type === 'moveAtk') { if (stl.by) stl.breaks++; stl.A = 0; stl.B = 0; stl.by = null; }
        else if (c.type === 'move' || c.type === 'blow') stl[side]++;
      }
      if (c.type === 'move' || c.type === 'blow' || c.type === 'moveAtk') u.moveLv++;
      else if (c.type !== 'swap') u.moveLv = Math.max(0, u.moveLv - 1);
      else u.moveLv = 0;                               // 引っ込んだ子は戻ると0から
      yield* koCheck(side);
    }
    // 倒れた → 次を出す / 全滅なら決着(side … 撃った側)
    function* koCheck(side) {
      const foeSide = side === 'A' ? 'B' : 'A';
      const f = unitOf(foeSide);
      if (f.hp <= 0) {
        if (state.mAtk && state.mAtk.by === foeSide) state.mAtk = null;   // 倒れた子の移動攻撃は消える
        push({ ev: 'ko', side: foeSide, i: state.teams[foeSide].active, name: f.name });
        if (!alive(foeSide)) { winner = side; reason = 'wipe'; return; }
        const next = ctl[foeSide] ? (yield { kind: 'enter', side: foeSide }).to : chooseReplacement(ctx, foeSide);
        state.teams[foeSide].active = next;
        const n = unitOf(foeSide);
        n.guts = Math.max(n.guts, GUTS_SWAP_IN);
        n.guarding = false;
        n.swapCooldown = SWAP_COOLDOWN;
        n.moveLv = 0;
        push({ ev: 'enter', side: foeSide, i: next, name: n.name, guts: n.guts });
      }
    }

    // どちらかの技が出たら、両方の「技が出るまでの移動の数」を0に戻す
    const techFired = () => { for (const sd of ['A', 'B']) unitOf(sd).mvNoTech = 0; };
    // 移動攻撃の技を出す(相手が次の手を打ったあと・撃つ側にまた手番が来たときはその前に)
    function* fireMoveAtk() {
      const ma = state.mAtk;
      state.mAtk = null;
      if (!ma || winner) return;
      const side = ma.by, foeSide = side === 'A' ? 'B' : 'A';
      const me = state.teams[side];
      if (me.active !== ma.i) return;
      const u = unitOf(side), f = unitOf(foeSide);
      if (u.hp <= 0 || f.hp <= 0) return;
      const decl = u.moves.find(m => m.key === ma.key);
      const mv = moveAtkSwitch(u, ma.key, ma.paid, state.dist);
      if (!mv) {
        push({ ev: 'tech', side, i: me.active, ti: state.teams[foeSide].active, p: 0, why: 'moveAtk', move: ma.key, name: decl ? decl.name : '', kind: decl ? decl.kind : 'pow',
          hit: false, crit: false, dmg: 0, guarded: false, guts: u.guts, foeHp: f.hp, gd: 0, foeGuts: f.guts, whiff: true });
        return;
      }
      techFired();
      const g0 = Math.min(GUTS_MAX, u.guts + ma.paid);   // ふつうの技と同じく、技の分を払う前のガッツで当たり・重さを決める
      const p = Math.max(HIT_MIN, buffedHit(hitChance(u, f, mv, g0, state.dist), buffs[side], buffs[foeSide], !usedFirst[side]) - MOVE_ATK_HIT);
      usedFirst[side] = true;
      const hit = rng() < p;
      let dmg = 0, crit = false;
      if (hit) {
        const cr = critWithPop(mv.crit, u.pop || 0);
        crit = rng() < (buffs[side] && buffs[side].crit ? Math.min(1, cr + buffs[side].crit) : cr);
        const swing = 0.9 + rng() * 0.2;
        dmg = rawDamage(u, f, mv, state.dist, g0) * MOVE_ATK_POW * swing * (crit ? CRIT_MULT : 1) * (f.guarding ? 1 - guardCut(f) : 1);
        dmg = Math.max(1, Math.round(dmg));
        tally[side].dmg += Math.min(dmg, f.hp);
        f.hp = Math.max(0, f.hp - dmg);
      }
      const gd = hit && mv.gd > 0 ? Math.min(mv.gd, f.guts) : 0;
      f.guts -= gd;
      push({ ev: 'tech', side, i: me.active, ti: state.teams[foeSide].active, p: Math.round(p * 1000) / 10, why: 'moveAtk', move: mv.key, name: mv.name, kind: mv.kind, hit, crit, dmg,
        guarded: !!(hit && f.guarding), guts: u.guts, foeHp: f.hp, gd, foeGuts: f.guts, ...(mv.key !== ma.key ? { switched: ma.key } : {}) });
      if (mv.moveTo != null && mv.moveTo !== state.dist && f.hp > 0) {
        const from = state.dist; state.dist = mv.moveTo;
        push({ ev: 'move', side, i: me.active, why: 'techMove', step: mv.moveTo > from ? 1 : -1, to: state.dist, guts: u.guts, byTech: mv.key });
      }
      yield* koCheck(side);
    }

    while (!winner && state.round < roundLimit) {
      state.round++;
      for (const side of ['A', 'B']) {
        const u = unitOf(side);
        u.guts = Math.min(GUTS_MAX, u.guts + u.regen);
      }
      // 先に動く方: 回避+命中の半分が高い方(同じなら種で)
      const ua = unitOf('A'), ub = unitOf('B');
      const sa = ua.stats.eva + ua.stats.hit * 0.5 + rng() * 60 + (ua.first || 0);   // 移動速度の足し分
      const sb = ub.stats.eva + ub.stats.hit * 0.5 + rng() * 60 + (ub.first || 0);
      const order = sa >= sb ? ['A', 'B'] : ['B', 'A'];
      for (const side of order) {
        if (winner) break;
        if (state.mAtk && state.mAtk.by === side) { yield* fireMoveAtk(); if (winner) break; }
        yield* act(side);
        if (state.mAtk && state.mAtk.by !== side && !winner) yield* fireMoveAtk();
        // ふきとばし: 撃たれた側(いま動いた側)の1手のあとに遠へ。撃った子がその1手で倒れていたら消える
        const bl = state.blow;
        if (bl && bl.by !== side && !winner) {
          state.blow = null;
          const bt = state.teams[bl.by];
          if (bt.active === bl.i && bt.units[bl.i].hp > 0 && state.dist !== 3) {
            const from = state.dist; state.dist = 3;
            push({ ev: 'move', side, i: state.teams[side].active, why: 'blown', step: 3 > from ? 1 : -1, to: 3, guts: unitOf(side).guts, by: bl.by });
          }
        }
      }
    }
    if (!winner && inp.judge !== 'life') {
      // 判定(モンサク・2026-11-15 社長 r1115-058): 残ライフ%・与えたダメージ・消費ガッツを別々に比べ、勝ちの数が多い方の勝ち。
      //   同数のときは残ライフの量(実数)→残ライフ%→与えたダメージの順。それでも同じなら A(自分)の負け。消費ガッツは多い方が勝ち
      const sum = (side, k) => state.teams[side].units.reduce((q, x) => q + x[k], 0);
      const hpA = sum('A', 'hp'), hpB = sum('B', 'hp'), mxA = sum('A', 'maxHp') || 1, mxB = sum('B', 'maxHp') || 1;
      const rows = [
        { key: 'pct', a: Math.round(hpA / mxA * 1000) / 10, b: Math.round(hpB / mxB * 1000) / 10 },
        { key: 'dmg', a: tally.A.dmg, b: tally.B.dmg },
        { key: 'guts', a: tally.A.guts, b: tally.B.guts },
      ].map(r => Object.assign(r, { win: r.a > r.b ? 'A' : r.b > r.a ? 'B' : null }));
      const wa = rows.filter(r => r.win === 'A').length, wb = rows.filter(r => r.win === 'B').length;
      let by = 'wins';
      if (wa > wb) winner = 'A'; else if (wb > wa) winner = 'B';
      else if (hpA !== hpB) { winner = hpA > hpB ? 'A' : 'B'; by = 'hp'; }
      else if (rows[0].a !== rows[0].b) { winner = rows[0].a > rows[0].b ? 'A' : 'B'; by = 'pct'; }
      else if (rows[1].a !== rows[1].b) { winner = rows[1].a > rows[1].b ? 'A' : 'B'; by = 'dmg'; }
      else { winner = inp.judgeTie === 'B' ? 'B' : 'draw'; by = 'tie'; }
      reason = 'judge';
      push({ ev: 'judge', mode: 'three', mxA, mxB, aScore: Math.round(hpA / mxA * 10000), bScore: Math.round(hpB / mxB * 10000), rows, winner, winsA: wa, winsB: wb, hpA, hpB, by, limit: roundLimit });
    }
    if (!winner) {
      // 判定(既定): 残りライフの割合の合計(倒れた体は0)。同じなら引き分け
      const score = (side) => {
        const t = state.teams[side];
        return Math.round(t.units.reduce((s, x) => s + x.hp / x.maxHp, 0) / t.units.length * 10000);
      };
      const a = score('A'), b = score('B');
      winner = a > b ? 'A' : b > a ? 'B' : 'draw';
      reason = 'judge';
      push({ ev: 'judge', aScore: a, bScore: b });
    }
    push({ ev: 'end', winner, reason });
    const final = {};
    for (const side of ['A', 'B']) final[side] = state.teams[side].units.map(x => ({ name: x.name, hp: x.hp, maxHp: x.maxHp, guts: x.guts }));
    flow.done = true;
    flow.result = { version: ver, balance, winner, reason, rounds: state.round, log, final, digest: digestOf(log) };
    return flow.result;
  }

  const catalogOf = (inp) => {
    const catalog = inp.catalog;
    if (!catalog || !catalog.species || !Object.keys(catalog.species).length) throw new Error('assistant-masmon-battle: catalog が無い');
    return catalog;
  };

  // オート(両側 AI)で最後まで。サーバ(masmon-pvp)もこれを呼ぶ。control は受け付けない
  // 画面の技の札に出す命中率の見込み(2026-11-13 社長「命中表記は技のコマンドのところにも出してほしい」)。計算は変えない・読むだけ
  //   hitPreviewer(catalog, teamA, teamB) → (side, actA, actB, guts, dist) => { 技のid: 命中%(整数) }
  const hitPreviewer = (catalog, teamA, teamB) => {
    let st = null;
    try { st = setupState({ teamA, teamB }, catalog); } catch (_) { return () => ({}); }
    return (side, actA, actB, guts, dist) => {
      const foe = side === 'A' ? 'B' : 'A';
      const au = st.teams[side].units[side === 'A' ? actA : actB]; const du = st.teams[foe].units[foe === 'A' ? actA : actB];
      const out = {};
      if (!au || !du) return out;
      for (const mv of au.moves) out[mv.key] = Math.round(hitChance(au, du, mv, Number.isFinite(guts) ? guts : au.guts, dist) * 100);
      return out;
    };
  };

  // 試合前の比べっこ(画面が読むだけ・計算は変えない): 1体の種類の等級と、子ごとに上げた分を足した間合い適性
  //   unitTraits(catalog, { species, aptUp }) → { regen, regenGrade, move, size, apt:['C',…] } / 種が無ければ null
  const unitTraits = (catalog, unit) => {
    const u = unit && typeof unit === 'object' ? unit : {};
    const sp = catalog && catalog.species && catalog.species[u.species];
    if (!sp) return null;
    const tr = SPECIES_TRAITS[u.species] || {};
    return { regen: regenEff(sp.regen), regenGrade: typeof tr.g === 'string' ? tr.g : '', move: typeof tr.m === 'string' ? tr.m : 'D', size: sp.size || 'M',
      apt: applyAptUp(sp.apt, normAptUp(u.aptUp)) };
  };

  const simulate = (input) => {
    const inp = input && typeof input === 'object' ? input : {};
    const g = battleFlow(inp, catalogOf(inp), { A: false, B: false });
    g.next();                                  // init
    const last = g.next();
    if (!last.done) throw new Error('assistant-masmon-battle: オートの試合が手を聞いた');
    return last.value;
  };

  // ── 自分で操作する試合(モンヒロサクセス・2026-11-12 社長「モンサクは自分操作にして」) ──
  //   const m = createMatch({ simulate と同じ入力, control:{ A:'human' } });
  //   m.pending() → いまの手番の選べる手(無ければ null=決着)。m.choose(手) → { ok, reason? } で次の手番まで進む
  //   m.log(伸びていく記録)・m.view()(場の様子)・m.choices()(選んだ手の列)・m.result()(決着したら simulate と同じ形)
  //   m.auto(side) … その側をここからオートにする(列に { type:'auto' } が残る)
  //   見返し・中断の続き: replay(同じ入力, 手の列) で全く同じ所まで進む
  const PLAYER_ACTS = ['tech', 'move', 'guard', 'charge', 'swap', 'blow', 'moveAtk'];
  const createMatch = (input) => {
    const inp = input && typeof input === 'object' ? input : {};
    const catalog = catalogOf(inp);
    const c0 = inp.control && typeof inp.control === 'object' ? inp.control : {};
    const ctl = { A: c0.A === 'human', B: c0.B === 'human' };
    const g = battleFlow(inp, catalog, ctl);
    const flow = g.next().value.flow;
    const st = flow.state;
    const picks = [];
    let req = null;
    const advance = (val) => {
      const r = g.next(val);
      req = r.done ? null : r.value;
    };
    advance(undefined);
    const foeOf = (side) => (side === 'A' ? 'B' : 'A');
    const unitOf = (side) => st.teams[side].units[st.teams[side].active];
    // AI ならこの手番に何を選ぶか(おすすめの印。試合の乱数は引かない)
    const hintOf = (side) => {
      try {
        const c = chooseAction({ state: st, rng: makeRng(`hint:${st.round}:${flow.log.length}`), trace: false, lastCands: null, noSwap: flow.ctx.noSwap, antiStall: flow.ctx.antiStall, cpuFocus: flow.ctx.cpuFocus, moveAttack: flow.ctx.moveAttack }, side);
        return c ? { type: c.type, key: c.key, step: c.step, to: c.to } : null;
      } catch (_) { return null; }
    };
    const optionsOf = (rq) => {
      const side = rq.side;
      const me = st.teams[side];
      if (rq.kind === 'enter') {
        return { kind: 'enter', side, enter: me.units.map((x, i) => ({ type: 'enter', to: i, name: x.name, hp: x.hp, maxHp: x.maxHp, ok: x.hp > 0 })) };
      }
      const u = unitOf(side), f = unitOf(foeOf(side));
      const d = st.dist;
      const first = !flow.usedFirst[side];
      const tech = u.moves.map(mv => {
        const reach = inRange(mv, d);
        const p = buffedHit(hitChance(u, f, mv, undefined, d), flow.buffs[side], flow.buffs[foeOf(side)], first);
        // base … 技表の元の数(威力・命中の補正・ガッツダウン・クリティカル。技の性能の段に使う)/power … 見せる威力(技表の値)/pd … 間合いごとの撃つ前の命中%(届かない間合いは null)。画面の「技の札」用で、記録・指紋には入らない
        const pd = [0, 1, 2, 3].map(dd => (inRange(mv, dd) ? Math.round(buffedHit(hitChance(u, f, mv, undefined, dd), flow.buffs[side], flow.buffs[foeOf(side)], first) * 1000) / 10 : null));
        // moveTo … 使ったあとに移る間合い(画面の札の「使ったあと 零へ移る」用。r1115-156②)。記録・指紋には入らない
        return { type: 'tech', key: mv.key, name: mv.name, kind: mv.kind, guts: mv.guts, dist: mv.dist.slice(), reach, ...(mv.moveTo != null ? { moveTo: mv.moveTo } : {}),
          ok: reach && u.guts >= mv.guts, need: Math.max(0, mv.guts - u.guts), p: Math.round(p * 1000) / 10, gd: mv.gd, crit: mv.crit,
          power: Math.round(mv.power * 20 * 10) / 10, pd, base: mv.base };
      });
      // 移動・ふきとばしに払うガッツ(続けて動くほど上がる。r1115-110)。足りなければ選べない
      const mCost = moveCostOf(u);
      const move = [-1, 1].map(step => ({ type: 'move', step, to: d + step, guts: mCost, ok: d + step >= 0 && d + step <= 3 && u.guts >= mCost }));
      const blowWait = !!(st.blow && st.blow.by === side);
      const blow = { type: 'blow', guts: mCost, near: d === 0, wait: blowWait, ok: d === 0 && u.guts >= mCost && !blowWait };
      // 移動攻撃(moveAttack の試合だけ): 隣の間合いに届く技を、1歩動いてから撃つ。guts … 移動の分＋技の分/p・power … 移動攻撃の命中%・威力(記録・指紋には入らない)
      const maWait = !!(st.mAtk && st.mAtk.by === side);
      const moveAtk = flow.ctx.moveAttack ? [-1, 1].flatMap(step => {
        const nd = d + step;
        if (nd < 0 || nd > 3) return [];
        return u.moves.filter(mv => inRange(mv, nd)).map(mv => {
          const p = Math.max(HIT_MIN, buffedHit(hitChance(u, f, mv, Math.max(0, u.guts - mCost), nd), flow.buffs[side], flow.buffs[foeOf(side)], first) - MOVE_ATK_HIT);
          return { type: 'moveAtk', step, to: nd, key: mv.key, name: mv.name, guts: mCost + mv.guts, moveGuts: mCost, techGuts: mv.guts,
            ok: !maWait && u.guts >= mCost + mv.guts, need: Math.max(0, mCost + mv.guts - u.guts), p: Math.round(p * 1000) / 10, power: Math.round(mv.power * 20 * MOVE_ATK_POW * 10) / 10 };
        });
      }) : null;
      const swap = me.units.map((x, i) => ({ type: 'swap', to: i, name: x.name, hp: x.hp, maxHp: x.maxHp,
        ok: i !== me.active && x.hp > 0 && u.swapCooldown <= 0 && !flow.ctx.noSwap })).filter(x => x.to !== me.active);
      return { kind: 'act', side, round: st.round, dist: d, guts: u.guts, hp: u.hp, maxHp: u.maxHp,
        tech, guard: { type: 'guard', ok: true }, move, blow, moveCost: mCost, moveLv: u.moveLv, ...(moveAtk ? { moveAtk, moveAtkPow: MOVE_ATK_POW, moveAtkHit: MOVE_ATK_HIT } : {}),
        blowed: st.blow ? { by: st.blow.by } : null,
        // charge の add/after/regen は表示用(ためるボタンの「+○(今→実行後)」。記録・指紋には入らない。Issue #6807 B-1: 合計16の内訳を分けて出す)
        charge: { type: 'charge', ok: u.guts < GUTS_MAX, add: Math.max(0, Math.min(GUTS_MAX, u.guts + chargeAddOf(u)) - u.guts), after: Math.min(GUTS_MAX, u.guts + chargeAddOf(u)), regen: u.regen, total: CHARGE_TOTAL }, swap,
        swapWait: Math.max(0, u.swapCooldown), hint: hintOf(side) };
    };
    // 渡された手が、いまの手番で選べるか(選べない手は進めない)
    const valid = (rq, c) => {
      const o = optionsOf(rq);
      if (rq.kind === 'enter') return c.type === 'enter' && o.enter.some(x => x.ok && x.to === c.to);
      if (!PLAYER_ACTS.includes(c.type)) return false;
      if (c.type === 'tech') return o.tech.some(x => x.ok && x.key === c.key);
      if (c.type === 'move') return o.move.some(x => x.ok && x.step === c.step);
      if (c.type === 'blow') return o.blow.ok;
      if (c.type === 'moveAtk') return !!o.moveAtk && o.moveAtk.some(x => x.ok && x.step === c.step && x.key === c.key);
      if (c.type === 'guard') return true;
      if (c.type === 'charge') return o.charge.ok;
      return o.swap.some(x => x.ok && x.to === c.to);
    };
    const clean = (c) => {
      const o = { type: c.type };
      if (c.type === 'tech') o.key = String(c.key);
      if (c.type === 'move') o.step = c.step;
      if (c.type === 'moveAtk') { o.step = c.step; o.key = String(c.key); }
      if (c.type === 'swap' || c.type === 'enter') o.to = c.to;
      return o;
    };
    // ある側をオートに切り替えたら、その側の手番は AI が選ぶ(いま止まっている手番も)
    const aiPick = (rq) => {
      if (rq.kind === 'enter') return { type: 'enter', to: chooseReplacement(flow.ctx, rq.side) };
      const c = chooseAction(flow.ctx, rq.side);
      return { type: c.type, key: c.key, step: c.step, to: c.to, aiWhy: c.why };
    };
    const runAuto = () => {
      while (req && !ctl[req.side]) {
        const c = aiPick(req);
        advance(c);
      }
    };
    const m = {
      get log() { return flow.log; },
      pending: () => (req && ctl[req.side] ? optionsOf(req) : null),
      choose: (choice) => {
        if (!req) return { ok: false, reason: 'end' };
        const c = choice && typeof choice === 'object' ? choice : {};
        if (c.type === 'auto') return m.auto(req.side);
        if (!valid(req, c)) return { ok: false, reason: 'invalid' };
        const cc = clean(c);
        picks.push(cc);
        advance(cc);
        runAuto();
        return { ok: true };
      },
      auto: (side) => {
        const s = side === 'B' ? 'B' : 'A';
        if (!ctl[s]) return { ok: true };
        ctl[s] = false;
        picks.push({ type: 'auto', side: s });
        runAuto();
        return { ok: true };
      },
      choices: () => picks.map(x => Object.assign({}, x)),
      done: () => flow.done,
      result: () => flow.result,
      view: () => ({ round: st.round, dist: st.dist, blow: st.blow ? { by: st.blow.by } : null,
        teams: { A: viewTeam(st.teams.A), B: viewTeam(st.teams.B) } }),
    };
    return m;
  };
  const viewTeam = (t) => ({ active: t.active, units: t.units.map(x => ({ name: x.name, species: x.species, hp: x.hp, maxHp: x.maxHp, guts: x.guts, guarding: x.guarding, swapCooldown: x.swapCooldown, moveLv: x.moveLv, moveCost: moveCostOf(x) })) });
  // 同じ入力と手の列から、同じ所まで進めた試合を返す(列のどこかで選べない手があれば ok:false とその位置)
  const replay = (input, choices) => {
    const m = createMatch(input);
    const list = Array.isArray(choices) ? choices : [];
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const r = c && c.type === 'auto' ? m.auto(c.side) : m.choose(c);
      if (!r.ok) return { ok: false, at: i, match: m };
    }
    return { ok: true, match: m };
  };

  // 結果の指紋(同じ種・同じ編成なら同じ値。端末とサーバの突き合わせ用)
  // AI の点の一覧(cands。trace:true のときだけ付く)は除く=trace のあり・なしで同じ指紋(trace なしの値はこれまでと同じ)
  const digestOf = (log) => hashSeed(JSON.stringify(log.map(e => {
    if (!e.cands) return e;
    const c = Object.assign({}, e);
    delete c.cands;
    return c;
  }))).toString(16).padStart(8, '0');

  const api = Object.freeze({
    // 芯が持っている口の印(呼ぶ側が古い芯を見分ける。モンサクは techBoost があるときだけ渡す)
    FEATURES: Object.freeze({ techBoost: true, moveGuts: true, blow: true, techFrom: true }), // techFrom: 種の表に無い技を元の種で引く(モンサク「受け継ぐもの」β3 の試し)
    VERSION, VERSION_PLAIN, MOVE_ATTACK: Object.freeze({ pow: MOVE_ATK_POW, hit: MOVE_ATK_HIT }), STAT_KEYS, STAT_MAX, STAT_MAX_RULE, DIST_NAMES, TEAM_MAX, GUTS_MAX, GUTS_REGEN_MIN, GUTS_REGEN_MAX, GUTS_REGEN_GRADES, GUTS_REGEN_GRADES_UP, SPECIES_TRAITS, MOVE_SPEED_FIRST, MOVE_SPEED_TAKEN, APT_UP_LIMITS, SIZE_SMALL_EVADE, APT_DMG, APT_DEF, APT_HIT, APT_EVA, APT_ABOVE_A, SIZE_LARGE_CUT, GUTS_CHARGE, GUTS_MOVE, MOVE_COST_STEP, moveCostOf, REGEN_MUL, ROUND_PER_UNIT, regenEff, CHARGE_TOTAL, chargeAddOf, REGEN_DMG_SWING, ROUND_LIMIT, STYLES, TECH_LIMITS,
    HIT_STAT_A, HIT_STAT_C, HIT_GUTS, HIT_TECH_STEP, HIT_MIN, HIT_MAX, DMG_ALL, techHitPreview,
    MASTERY_HIT_MAX, MASTERY_GUTS_CUT, MASTERY_GUARD_ADD, TECH_BOOST_LIMITS, BALANCE, PLANS, SWAP_PACES, STYLE_RANGE,
    LV_MAX, BUFF_LIMITS, RULE_LIMITS, unitTraits, normTechBoost, buildCatalog, simulate, hitPreviewer, createMatch, replay, firstAction, unitFromGrow, makeRng, hashSeed,
    WHY: Object.freeze({ sulk: 'そっぽを向いて、言うことを聞かない…', finish: '倒しきれる', gutsDown: 'ガッツを削る', big: '大技', attack: '攻める', reach: '技が届く所へ', better: '有利な間合いへ',
      safer: '危ない間合いから離れる', lowHp: 'ライフが少ないので守る', block: '相手の大きい一撃にそなえる', noGuts: 'ガッツが足りない', saveUp: '大技のためにためる',
      rescue: '倒されそうなので下げる', matchup: '相性のよい仲間へ', player: 'あなたの指示', techMove: '技の勢いで間合いが変わった', blown: '吹き飛ばされて遠へ' }),
    // 検査用(計算の部品)
    _internal: Object.freeze({ setupState, aptMult, aptSteps, normAptUp, applyAptUp, normTech, normTechBoost, buildMoves, normalizeUnit, normalizeTeam, normalizeBuffs, buffedHit, styleOf, expDet, baseHit, hitChance, rawDamage, chooseAction, maxHpOf }),
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ASSISTANT_MASMON_BATTLE = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

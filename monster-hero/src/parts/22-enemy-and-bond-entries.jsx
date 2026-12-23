// 難易度の色をそのまま反映するためのinline style。選択中は背景色、未選択は文字色だけを難易度の色にする
const difficultyStyle = (setting, selected) => (selected
  ? { backgroundColor: setting.bg, color: setting.darkText ? '#0f172a' : '#ffffff' }
  : { backgroundColor: 'rgba(15,23,42,0.9)', color: setting.text });

// 透明余白を含む画像キャンバスではなく、画面ごとの見た目を基準に調整する。
// contextを必須にすることで、SCANの調整が全WAVE詳細へ波及しないようにする。
// ラスボスのムーと、タクティクスの覚醒ムー。どちらも「最後に出てくる特別な敵」なので、
// 丸枠の外に巨大な立ち絵を置き、浮遊・突進・ためこみ・全画面オーラまで専用の演出を出す。
// ★id を画面のあちこちへ直に書くと、敵を足したとき片方だけ抜ける。実際、覚醒ムーは
//   ENEMY_ART_LAYOUT だけムーとそろえてあったのに、演出の分岐(8か所)から漏れていて、
//   丸枠の中に小さく出るだけだった(2026-09-21 ユーザー指摘「覚醒ムーがしょぼすぎる
//   クラシックのムーの描写を参照してって言ったじゃん」)
// ジャック(イベント・レイドボス)もラスボスの置き方(丸枠の外へ大きく出す)にする(2026-10-04・ユーザー指示「ムーと同じラスボスの置き方」)
const MOO_BOSS_IDS = ['Moo', 'AwakenedMoo', 'Jack'];
const isMooBoss = (id) => MOO_BOSS_IDS.includes(String(id || ''));
// 期間イベントのボス(2026-11-07 社長「ジャック特攻 → イベボス特攻」)。固有技のオリジナル強化「イベボス特攻」はこの一覧で見る
// (レイドバトル・グランドスラムでの戦いも、相手に関係なくイベントのボス戦として数える)。
// ★新しい期間イベントのボスを足すときは、ここに1行足す。足し忘れは tools/battle/event-boss-list-check.js が止める
//   (ボスの置き方 MOO_BOSS_IDS に入っているのに、ムーでもこの一覧にも無い敵があると落ちる)
const EVENT_BOSS_IDS = Object.freeze(['Jack']);
const isEventBossId = (id) => EVENT_BOSS_IDS.includes(String(id || ''));

const ENEMY_ART_LAYOUT = {
  default: { scanScale:1, waveDetailScale:1, objectPosition:'center' },
  Moo: { scanScale:2.75, waveDetailScale:2, objectPosition:'center 48%' },
  // ★タクティクスバトルの敵。絵は長辺480pxにそろえてあるが、鎌・斧・翼のように
  //   細長いものが付いていると長辺をそこに取られ、本体が小さく見える。
  //   どれくらい小さく見えるかは node tools/image/enemy-art-size-report.js で測れる
  //   (56pxの枠に色が乗る面積。配信中の敵は13%〜68%・まんなか31%)。
  //   2026-09-21にユーザーが10体とも絵を出し直した。面積は コイノボリ63% / ドクドク48% /
  //   ニャルラトホテプ46% / カワズモー42% / スプラッター33% / メタルナー32% / 覚醒ムー30% /
  //   イナリ30% / ラミア29% / デルピエロ28% で、**10体ともその幅のまんなか寄り**に入ったので、
  //   覚醒ムー以外は倍率を入れない。古い絵に合わせた倍率(メタルナー1.1 / デルピエロ1.4 /
  //   スプラッター1.2)をそのまま残すと、今度は大きすぎる
  // ★覚醒ムーはクラシックのムーと同じ扱い。ボスだけは絵を高い解像度のまま置き(1024x598)、
  //   表示のときに大きく拡大する。拡大率もムーとそろえてある
  AwakenedMoo: { scanScale:2.75, waveDetailScale:2,    objectPosition:'center 48%' },
  // ジャック(絵は 1024x880 の横長で、ほぼ全面が本体。覚醒ムーより拡大を控えめにする)
  Jack: { scanScale:2.2, waveDetailScale:1.7,    objectPosition:'center 52%' },
};
const enemyArtStyle = (enemyId, context='scan') => {
  const layout=ENEMY_ART_LAYOUT[enemyId]||ENEMY_ART_LAYOUT.default;
  const scale=context==='waveDetail'?layout.waveDetailScale:layout.scanScale;
  return {transform:`scale(${scale})`,transformOrigin:layout.objectPosition,objectPosition:layout.objectPosition};
};

// 実戦の抽選とSCANは同じ定義・使用可否評価を参照する。SCAN側は候補を評価するだけで乱数を使わない。
//
// 必殺技は「ためる(CHARGE)」→「発動(SPECIAL)」の2ターンに分かれている。
// CHARGE のターンはオーラを溜めるだけでダメージが無く、その次のターンは必ず SPECIAL になる
// (再抽選せず、移動などほかの行動でも上書きしない)。SPECIAL は抽選には出てこないので重みは0。
//
// 移動は「移動した次のターンには選ばない」。同じ間合いを行ったり来たりして
// 手が出せないまま終わる、という状態を避けるため。
const ENEMY_ACTION_DEFINITIONS = [
  {id:'normal',type:'ATTACK',category:'通常攻撃',weight:50,multiplier:1,hits:1,range:'全間合い',condition:'常時',cooldown:0,useLimit:null},
  {id:'charge',type:'CHARGE',category:'ためる',weight:15,multiplier:0,hits:0,range:'全間合い',condition:'常時',cooldown:0,useLimit:null},
  {id:'special',type:'SPECIAL',category:'必殺技',weight:0,multiplier:2.5,hits:1,range:'全間合い',condition:'ためた次のターンに必ず発動',cooldown:0,useLimit:null},
  {id:'wait',type:'WAIT',category:'特殊行動',weight:20,multiplier:0,hits:0,range:'全間合い',condition:'常時',cooldown:0,useLimit:null},
  {id:'move',type:'MOVE',category:'移動',weight:15,multiplier:0,hits:0,range:'現在以外の3間合い',condition:'移動先がある・移動した次のターンは選ばない',cooldown:0,useLimit:null},
];
// ===== 新モード(id: tactics)の敵行動 =====
// 設計の正本: docs/spec/BATTLE_NEW_MODE_PLAN.md
//
// ★上の ENEMY_ACTION_DEFINITIONS は書き換えない。別の表として持ち、
//   state.definitions で渡す。既存モードの呼び出しは何も変わらない。
// ★「様子を見ている(WAIT)」は入れない。5回に1回、敵が何もしないターンを作らないため。
// ★どの行動にも「こちらの対抗手段」を1つ用意する。読めば受けられる、が成り立たないと
//   ただ強いだけの難易度と変わらなくなる。
//     間合い攻撃 → 距離撃で敵をずらす / 連撃 → ガード(1ヒットぶんだけ効く)＋回復 /
//     貫通撃 → 回避・反射・スタン / 咆哮・再生 → スタンで潰す・削り切る /
//     単体狙い → 狙われた子を守る・回復する / 全体攻撃 → 全員のライフを見て回復を回す
// ★type は既存の ATTACK / SPECIAL をそのまま使い、違いは variant で持つ。
//   getIncomingDamageBeforeTurnReduction は type でダメージの有無を判断しているので、
//   ここを新しい type にするとダメージ計算・演出・予告の経路を全部書き足すことになる。
// ★倍率は2026-09-20にユーザーが1つずつ決め直した。それまでは受けるダメージが重く、
//   とくに「人数が増えるほど全体攻撃だけが強い」「同じ×1.8なのに連撃が貫通撃を
//   絶対に上回れない」という歪みがあった。攻める側(敵)を全体に下げて、
//   そのぶん敵を落としにくく(再生を厚く)し、休めるターン(行動なし)を戻してある。
const TACTICS_SWEEP_MULT = 1.2;       // 予告した間合いに敵がいるとき
const TACTICS_SWEEP_MISS_MULT = 0.4;  // 距離撃などでずらしたとき
// 手札を1枚捨てるごとに、立っている味方それぞれの最大ガッツのこの割合を回復する(2026-10-05 ユーザー指示)
const TACTICS_DISCARD_GUTS_RATE = 0.05;
const TACTICS_RUSH_MULT = 1.2;        // 0.4×3ヒット。ガードは1ヒットぶんしか効かない
const TACTICS_RUSH_HITS = 3;          // 威力をこの数で割ってヒットに分ける。ガードは1枚につき1ヒットを受け止める
const TACTICS_PIERCE_MULT = 0.8;      // ガードを無視する。効かないぶん倍率で加減する
const TACTICS_ROAR_ATK_RATE = 1.5;    // 次のターンから敵の攻撃が上がる
const TACTICS_ROAR_MAX_STACKS = 2;    // 重ねがけの上限
// ★0.5 → 0.3(2026-09-22 ユーザー指示「50%はでかすぎた 30%に変更で」)。
//   最大ライフの半分が一度に戻ると、削り切る前に必ず1回は振り出しへ近づいていた
const TACTICS_REGEN_RATE = 0.3;       // 最大ライフに対する回復量。★与ダメを下げたぶん敵を落としにくくする
const TACTICS_REGEN_HP_THRESHOLD = 0.9; // ライフがこの割合を下回ったときだけ使う
// ★回復量を数えるのはこの関数だけ(2026-09-22 ユーザー指示「敵の回復時でいくつ回復するかも
//   数値を予測で出してほしい」)。予告の札と実際の回復が別々に数えると、出した予測が嘘になる。
//   満タンで止めるのは回復する側(上限は敵の最大ライフ)。ここは「振り込む量」だけを返す
const tacticsRegenHealAmount = (maxHp) => Math.max(1, Math.floor(Math.max(0, Number(maxHp) || 0) * TACTICS_REGEN_RATE));
// 全体攻撃(2026-09-19・設計 5.3)。
// ★1体あたりの威力は通常攻撃より必ず低くする。同じか上にすると人数が増えるほど
//   「全員を殴るほうが得」になり、狙いを読む意味も、供モンを連れる意味も消える。
//   もとは0.9で、4体そろうと合計×3.6と最も重い技になっていた(2026-09-20 に0.4へ)
// ★単体狙い(focus)は廃止した。必殺技(ためる→×2.5)と役割がかぶるため
//   (2026-09-20 ユーザー指示)。通常攻撃も連撃も貫通撃も「狙った1体」へ当たるので、
//   誰が狙われるかを読む遊びはそのまま残る
const TACTICS_ALLOUT_MULT = 0.4;  // 全員へ。1体あたりは通常攻撃より低い
// スエゾーの「眼力」。タクティクスバトルでは**その子が攻撃したターン**に引く(2026-09-20 ユーザー指示)。
// 既存5モードは今までどおり編成から決まる確率で、敵のターンの頭に引く
const TACTICS_INTIMIDATE_RATE = 0.4;
// ★noticeLabel … 敵の絵の右上へ出す「何をする技か」の吹き出し(2026-09-22 ユーザー指示
//   「右上に必殺技！みたいに吹き出し出せばいい。3連撃！とか」)。技名だけでは何が起きるか
//   覚えられないので、予告のあいだ出しっぱなしにする。書かなければ category を使う
// ★category … 予告の札(攻撃予測)へ出す短い呼び名。予告そのものへ持たせて画面から引けるようにする。
//   「ためる」は敵ごとの技名を持たないので label が「必殺技の準備をしている」という説明文になり、
//   右上の吹き出しの「必殺技準備」を長く言い直しただけになっていた(2026-09-22 ユーザー指摘
//   「攻撃予測のとこをためるにして吹き出しを必殺技準備が正解なはず」)
const TACTICS_ACTION_DEFINITIONS = [
  {id:'normal',type:'ATTACK',category:'通常攻撃',noticeLabel:'通常攻撃',weight:30,multiplier:1,hits:1,range:'全間合い',condition:'常時',cooldown:0,useLimit:null},
  {id:'charge',type:'CHARGE',category:'ためる',noticeLabel:'必殺技準備',weight:12,multiplier:0,hits:0,range:'全間合い',condition:'常時',cooldown:0,useLimit:null},
  {id:'special',type:'SPECIAL',category:'必殺技',noticeLabel:'必殺技',weight:0,multiplier:2.5,hits:1,range:'全間合い',condition:'ためた次のターンに必ず発動',cooldown:0,useLimit:null},
  {id:'wait',type:'WAIT',category:'特殊行動',noticeLabel:'様子見',weight:10,multiplier:0,hits:0,range:'全間合い',condition:'常時',cooldown:0,useLimit:null},
  {id:'move',type:'MOVE',category:'移動',noticeLabel:'間合い移動',weight:10,multiplier:0,hits:0,range:'現在以外の3間合い',condition:'移動先がある・移動した次のターンは選ばない',cooldown:0,useLimit:null},
  {id:'sweep',type:'ATTACK',variant:'sweep',category:'間合い攻撃',noticeLabel:'間合い攻撃',weight:14,multiplier:TACTICS_SWEEP_MULT,missMultiplier:TACTICS_SWEEP_MISS_MULT,hits:1,range:'予告した1間合い',condition:'予告した間合いに敵がいると大ダメージ。距離撃でずらせる',cooldown:0,useLimit:null},
  {id:'rush',type:'ATTACK',variant:'rush',category:'連撃',noticeLabel:`${TACTICS_RUSH_HITS}連撃`,weight:14,multiplier:TACTICS_RUSH_MULT,hits:TACTICS_RUSH_HITS,range:'全間合い',condition:`${TACTICS_RUSH_HITS}ヒットに分かれる。ガードは1枚につき1ヒットを受け止める`,cooldown:0,useLimit:null},
  // ★貫通撃は「ためる → 必殺技」と同じ形にしてある(2026-09-21 ユーザー指示
  //   「貫通は必殺級の技だからこれもためると同じように1ターン経由したほうがいい」)。
  //   ガードが効かない＝受け方が無い技なので、来ると分かってから距離や回避で備えられるようにする。
  //   抽選に出るのは構えのほうで、貫通撃そのものは構えた次のターンに必ず出る(weight 0)
  {id:'pierceCharge',type:'PIERCE_CHARGE',category:'貫通技準備',noticeLabel:'貫通技準備',weight:12,multiplier:0,hits:0,range:'全間合い',condition:'常時',effectText:'次のターンに貫通撃が確定で出る',cooldown:0,useLimit:null},
  {id:'pierce',type:'ATTACK',variant:'pierce',category:'貫通撃',noticeLabel:'貫通撃',weight:0,multiplier:TACTICS_PIERCE_MULT,hits:1,range:'全間合い',condition:'構えた次のターンに必ず発動。ガードが効かない',cooldown:0,useLimit:null},
  {id:'roar',type:'ROAR',category:'攻撃力アップ',noticeLabel:'攻撃力アップ',weight:10,multiplier:0,hits:0,range:'全間合い',condition:`重ねがけは${TACTICS_ROAR_MAX_STACKS}回まで`,effectText:`次のターンから敵の攻撃 ×${TACTICS_ROAR_ATK_RATE}（このWAVEのあいだ続く。${TACTICS_ROAR_MAX_STACKS}回重ねると最大 ×${(TACTICS_ROAR_ATK_RATE**TACTICS_ROAR_MAX_STACKS).toFixed(2)}）`,cooldown:0,useLimit:TACTICS_ROAR_MAX_STACKS},
  {id:'regen',type:'REGEN',category:'再生',noticeLabel:'回復',weight:10,multiplier:0,hits:0,range:'全間合い',condition:'ライフが減っているときだけ',effectText:`敵が自分の最大ライフの${Math.round(TACTICS_REGEN_RATE*100)}%を回復する`,cooldown:0,useLimit:null},
  {id:'allout',type:'ATTACK',variant:'allout',targetsAll:true,category:'全体攻撃',noticeLabel:'全体攻撃',weight:10,multiplier:TACTICS_ALLOUT_MULT,hits:1,range:'全員',condition:'立っている全員へ同時に当たる。狙いをかわせない',cooldown:0,useLimit:null},
];
// どの敵も通常攻撃・ためる・必殺技・移動は持つ。ここへ足すのは「その敵だけの技」。
// WAVEが進むほど読むことが増える並びにしてある(敵の順は TACTICS_ENEMY_SEQUENCE)。
// ★ここのキーは「タクティクス専用の敵」のid。クラシックの敵idを書くと、
//   タクティクスの敵が追加6技を1つも持たない状態になる(2026-09-21にそれで丸ごと出ていなかった)。
const TACTICS_BASE_ACTION_IDS = Object.freeze(['normal','charge','special','wait','move']);
const TACTICS_ENEMY_ACTION_IDS = Object.freeze({
  Kawazumo:Object.freeze(['rush']),
  Metalner:Object.freeze(['sweep']),
  Inari:Object.freeze(['rush','roar']),
  Koinobori:Object.freeze(['sweep','regen']),
  Delpiero:Object.freeze(['pierce','sweep']),
  Dokudoku:Object.freeze(['roar','rush','allout']),
  Lamia:Object.freeze(['sweep','pierce']),
  Nyarlathotep:Object.freeze(['regen','pierce','allout']),
  Splatter:Object.freeze(['rush','roar','pierce','allout']),
  AwakenedMoo:Object.freeze(['sweep','rush','pierce','roar','regen','allout']),
  // イベント・レイドボス。再生なし。本数は段階で変わる(actionCount。落とす順は roar → うしろから)
  Jack:Object.freeze(['rush','sweep','roar','pierce','allout']),
});
// 難易度が上がると、基本構成に無い技も順に使えるようになる(2026-09-21 ユーザー指示
// 「難易度が上がるにつれて使える技も増やそうか」)。足す順はこれ。
// ★allout(全体攻撃)は最後。低いWAVEの敵が早くから全員攻撃を撒くと、受け方を1つずつ覚えられない。
//   pierce(貫通撃)はその手前。構えを挟むぶん読めるとはいえ、ガードが効かない技なので後ろに置く
const TACTICS_EXTRA_ACTION_ORDER = Object.freeze(['rush','sweep','roar','regen','pierce','allout']);
// 基本構成(Normal)を0として、難易度ごとに何本増減するか。
// ★最低1本は残す。0にすると通常攻撃とためるだけになり、このモードの読み合いが消える
const TACTICS_DIFFICULTY_ACTION_DELTA = Object.freeze({
  Beginner:-2, Easy:-1, Normal:0, Hard:0, Expert:1, Master:1,
  GrandMaster:2, Hell:2, Legend:3,
  EXTREME:4, NIGHTMARE:4, CHAOS:5, ULTIMATE:6, INFINITY:6, GOD:6,
});
// 減らすときに先に落とす技。殴ってこないものから外す。
// ★前から順に切ると、ニャルラトホテプが再生だけ・ドクドクが咆哮だけになり、
//   易しい難易度ほど「敵が何もしてこない」ように見えてしまう
const TACTICS_SUPPORT_ACTION_IDS = Object.freeze(['roar','regen']);
// その敵がその難易度で使う技のid。難易度を渡さなければ基本構成のまま(既存の呼び出しはそのまま動く)
// actionCount を渡すと、難易度の増減を使わず「この本数」にする(ジャックは段階ごとに本数を決めている。
// 難易度は createBattleEnemy が既存の難易度へ丸めるので、段階を難易度のキーにはできない)
const tacticsEnemyActionIds = (enemyId, difficulty, actionCount) => {
  const base = TACTICS_ENEMY_ACTION_IDS[enemyId] || [];
  const delta = Number.isFinite(TACTICS_DIFFICULTY_ACTION_DELTA[difficulty]) ? TACTICS_DIFFICULTY_ACTION_DELTA[difficulty] : 0;
  const fixed = Number.isFinite(actionCount) ? Math.floor(actionCount) : null;
  const want = fixed !== null ? Math.min(Math.max(1, fixed), base.length) : Math.max(1, base.length + delta);
  if (want === base.length) return base;
  if (want < base.length) {
    // 落とすのは「補助をうしろから → それでも足りなければうしろから」。残ったものは base の並びを保つ
    const drop = base.length - want, dropped = new Set();
    for (let i = base.length - 1; i >= 0 && dropped.size < drop; i -= 1) {
      if (TACTICS_SUPPORT_ACTION_IDS.includes(base[i])) dropped.add(i);
    }
    for (let i = base.length - 1; i >= 0 && dropped.size < drop; i -= 1) dropped.add(i);
    return base.filter((_, i) => !dropped.has(i));
  }
  const extra = TACTICS_EXTRA_ACTION_ORDER.filter(id => !base.includes(id));
  return [...base, ...extra.slice(0, want - base.length)];
};
// 必殺技が全体技になる敵(2026-09-25 ユーザー指示「ムーの必殺技は全体技に変更しよう」)。
// 威力は1体あたりいままでの必殺技と同じ(×2.5)のまま、立っている全員へ同時に当たる。
// 当たる相手は全体攻撃と同じく targetsAll を見て tacticsIntentTargets が数える
const TACTICS_ALL_TARGET_SPECIAL_ENEMY_IDS = Object.freeze(['AwakenedMoo']);
const tacticsActionDefinitions = (enemyId, difficulty, actionCount) => {
  const own = tacticsEnemyActionIds(enemyId, difficulty, actionCount);
  // 貫通撃は構えとセットで持たせる。構えが無いと、貫通撃は一生出てこない(weight 0 のため)
  const ids = [...TACTICS_BASE_ACTION_IDS, ...own, ...(own.includes('pierce') ? ['pierceCharge'] : [])];
  const allTargetSpecial = TACTICS_ALL_TARGET_SPECIAL_ENEMY_IDS.includes(enemyId);
  return TACTICS_ACTION_DEFINITIONS.filter(def => ids.includes(def.id)).map(def => (allTargetSpecial && def.id === 'special')
    ? { ...def, targetsAll:true, noticeLabel:'全体必殺技', range:'全員', condition:'ためた次のターンに必ず発動。立っている全員へ同時に当たる' }
    : def);
};
// そのモード・その敵が使う行動表。新モード以外は今までどおりの1つの表を返す
const enemyActionDefinitionsFor = (mode, enemyId, difficulty, actionCount) => (typeof isTacticsMode === 'function' && isTacticsMode(mode))
  ? tacticsActionDefinitions(enemyId, difficulty, actionCount) : ENEMY_ACTION_DEFINITIONS;
// 直前の行動から、次に選べる行動を決めるための状態を作る
const enemyActionStateFrom = (lastIntent) => ({
  charging: lastIntent?.type === 'CHARGE',
  piercing: lastIntent?.type === 'PIERCE_CHARGE',
  movedLast: lastIntent?.type === 'MOVE',
});
const evaluateEnemyActions = (ent,currentDist,state={}) => {
  const charging=!!state.charging, piercing=!!state.piercing, movedLast=!!state.movedLast;
  // 行動表はモードごとに違う(新モードだけ別の表)。渡されなければ今までどおりの1つの表を使う
  const definitions=Array.isArray(state.definitions)&&state.definitions.length?state.definitions:ENEMY_ACTION_DEFINITIONS;
  return definitions.map(def => {
    let available=!!ent, reason=ent?'':'敵情報がありません';
    if (available) {
      if (charging) {
        // ためた次のターンは必殺技で確定。ほかの行動では上書きしない
        available = def.type==='SPECIAL';
        if (!available) reason='ためているため、次は必殺技で確定しています';
      } else if (piercing) {
        // 構えた次のターンは貫通撃で確定。ためる→必殺技とまったく同じ形
        available = def.id==='pierce';
        if (!available) reason='構えているため、次は貫通撃で確定しています';
      } else if (def.type==='SPECIAL') {
        available=false; reason='ためた次のターンにだけ発動します';
      } else if (def.id==='pierce') {
        available=false; reason='構えた次のターンにだけ発動します';
      } else if (def.type==='REGEN') {
        // 満タンに近いあいだは使わない。回復するものが無いターンを作らないため
        const maxHp=Math.max(0,Number(ent.maxHp)||0), hp=Math.max(0,Number(ent.hp)||0);
        if (!(maxHp>0 && hp<maxHp*TACTICS_REGEN_HP_THRESHOLD)) { available=false; reason='ライフが十分あるあいだは使いません'; }
      } else if (def.type==='ROAR') {
        // 重ねがけの上限。すでに上限まで吼えていたら選ばない
        if (Math.max(0,Number(state.roarStacks)||0)>=TACTICS_ROAR_MAX_STACKS) { available=false; reason=`重ねがけは${TACTICS_ROAR_MAX_STACKS}回までです`; }
      } else if (def.type==='MOVE') {
        // 移動は必ず前のターンに吹き出しで予告してから行う。
        // 予告を出す機会が無かったターンの直後は、そもそも移動を選ばない。
        //   ・戦闘が始まった1ターン目
        //   ・必殺技の準備をスタンで止めるなどして、予約していた行動を引き直したとき
        if (state.unannounced) { available=false; reason='移動は前のターンの吹き出しで予告してから行うため、予告を出していないこの場面では選ばれません'; }
        else if (movedLast) { available=false; reason='移動した次のターンは移動しません'; }
        else if (!RANGE_LABELS.some((_,i)=>i!==currentDist)) { available=false; reason='移動先がありません'; }
      }
    }
    const weight = charging ? (def.type==='SPECIAL'?1:0)
      : piercing ? (def.id==='pierce'?1:0)
      : def.weight;
    return {...def,weight,available,unavailableReason:available?'':reason};
  });
};
const enemyActionProbabilities = (ent,currentDist,state={}) => {
  const actions=evaluateEnemyActions(ent,currentDist,state),total=actions.reduce((sum,a)=>sum+(a.available?a.weight:0),0);
  return actions.map(a=>({...a,probability:a.available&&total>0?a.weight/total:0}));
};
// ===== タクティクスの敵の作戦AI(試作・2026-11-11 社長の材料「行動選択、距離、スキルの組み合わせ、難易度ごとの戦術を改善」)=====
// ★本番では使わない。デバッグ設定の「敵の作戦AI(試作)」を選んだデバッグ戦のときだけ通す。
//   社長が決めるまで、本番の強さ・ランキング対象のモードは chooseEnemyAction(決まった重みのくじ)のまま。
// ★守ること: ①予告してから動く(選ぶのは今までどおり1ターン前。移動先も予告に出した値だけを使う)
//   ②狙い(ヘイト)は変えない。画面の「狙われる確率◯%」と食い違わないように、ここは「何をするか」と「どこへ動くか」だけ
//   ③どの手にも対抗手段がある、を崩さない(技の倍率・本数は変えない。重みだけを動かす)
// 段: 0 いまのまま / 1 間合いを読む / 2 状況を読む / 3 技をつなぐ(上の段は下の段を全部含む)
const TACTICS_ENEMY_AI_LEVELS = Object.freeze([
  Object.freeze({id:0,label:'いまのまま',note:'決まった重みのくじ(本番と同じ)'}),
  Object.freeze({id:1,label:'間合いを読む',note:'移動先を「味方の攻めが1番弱まる間合い」に。いまが1番ましなら動かない'}),
  Object.freeze({id:2,label:'状況を読む',note:'様子見をしない・減ってから再生・削られてからの咆哮はしない・空振りの間合い攻撃はしない'}),
  Object.freeze({id:3,label:'技をつなぐ',note:'咆哮→ためる→必殺技・弱った味方がいれば必殺技・ガードの厚い相手に貫通の構え'}),
]);
// ai … { level, pressure:[4](敵がその間合いにいるときの味方の攻めの強さ), aliveSlots:[], lowCount, maxDef, lastType }
const tacticsEnemyAiBestDist = (currentDist, pressure) => {
  const others=[0,1,2,3].filter(d=>d!==currentDist);
  return others.reduce((a,b)=>((pressure[b]||0)<(pressure[a]||0)?b:a),others[0]);
};
const tacticsEnemyAiDefinitions = (ent, currentDist, state={}, ai={}) => {
  const level=Math.max(0,Math.min(3,Math.floor(Number(ai.level)||0)));
  const defs=Array.isArray(state.definitions)?state.definitions:[];
  if(level<1||state.charging||state.piercing||!ent)return defs;
  const pressure=Array.isArray(ai.pressure)&&ai.pressure.length===4?ai.pressure.map(v=>Math.max(0,Number(v)||0)):[0,0,0,0];
  const best=tacticsEnemyAiBestDist(currentDist,pressure);
  const ratio=pressure[best]>0?pressure[currentDist]/pressure[best]:1;
  const maxHp=Math.max(0,Number(ent.maxHp)||0), hpR=maxHp>0?Math.max(0,Number(ent.hp)||0)/maxHp:1;
  const alive=Array.isArray(ai.aliveSlots)?ai.aliveSlots:[];
  const top=Math.max(0,...pressure);
  return defs.map(def=>{
    let w=def.weight;
    if(def.type==='MOVE')w=ratio<=1?0:(ratio>=1.15?w*3:w);
    if(level>=2){
      if(def.type==='WAIT')w=0;
      if(def.type==='REGEN'&&hpR<0.5)w*=3;
      if(def.type==='ROAR')w=hpR<0.35?0:((hpR>0.7&&!(Number(state.roarStacks)>0))?w*2:w);
      if(def.variant==='allout')w=alive.length<=1?w*0.3:w*(alive.length/2);
      if(def.variant==='sweep')w=alive.includes(currentDist)?(pressure[currentDist]>=top*0.95?w*2:w):0;
    }
    if(level>=3){
      if(def.type==='CHARGE'&&ai.lastType==='ROAR')w*=4;
      if(def.type==='CHARGE'&&(Number(ai.lowCount)||0)>=1)w*=2;
      if(def.type==='PIERCE_CHARGE'&&(Number(ai.maxDef)||0)>=300)w*=2;
    }
    return w===def.weight?def:{...def,weight:w};
  });
};
const chooseTacticsEnemyActionAi = (ent,currentDist,random=Math.random,state={},ai={}) => {
  const level=Math.max(0,Math.min(3,Math.floor(Number(ai.level)||0)));
  if(level<1)return chooseEnemyAction(ent,currentDist,random,state);
  const intent=chooseEnemyAction(ent,currentDist,random,{...state,definitions:tacticsEnemyAiDefinitions(ent,currentDist,state,ai)});
  if(intent&&intent.type==='MOVE'&&Array.isArray(ai.pressure)){
    const targetDist=tacticsEnemyAiBestDist(currentDist,ai.pressure);
    return {...intent,targetDist,label:`移動: ${RANGE_LABELS[targetDist]}`};
  }
  return intent;
};
// 行動の見出しとアイコン。抽選と台本(練習モード)の両方から使う
const enemyActionLabel = (ent,type) => type==='ATTACK' ? (ent?.normal||'通常攻撃')
  : type==='CHARGE' ? '必殺技の準備をしている'
  : type==='PIERCE_CHARGE' ? '貫通撃の構えをとっている'
  : type==='SPECIAL' ? (ent?.special||'必殺技！')
  : type==='ROAR' ? '攻撃力を上げている'
  : type==='REGEN' ? '傷を癒している'
  : '様子を見ている';
// その敵のその行動を、画面へ出すときの名前。タクティクスの敵は追加6技の名前を actions に持つ
// (TACTICS_ENEMY_DATA)。名前を持たない敵は1文字も変わらず、今までどおりの見出しへ落ちる。
const enemyActionDisplayName = (ent,def) => {
  if(!def) return '';
  const named = ent && ent.actions && typeof ent.actions[def.id]==='string' ? ent.actions[def.id].trim() : '';
  if(named) return named;
  // 貫通の構えは、その敵の貫通撃の名前から作る(「◯◯の構え」)。何が来るかを名前で分かるようにする
  if(def.id==='pierceCharge'){
    const pierceName = ent && ent.actions && typeof ent.actions.pierce==='string' ? ent.actions.pierce.trim() : '';
    if(pierceName) return `${pierceName}の構え`;
  }
  return def.type==='MOVE' ? '間合い移動' : def.variant ? def.category : enemyActionLabel(ent,def.type);
};
// 敵の絵の右上へ出す「何をする技か」。技名(◯◯の構え・かえるのうた)だけでは
// 何が起きるか覚えられないので、予告のあいだ添える(2026-09-22 ユーザー指示)。
// 書いていない技(既存5モードの定義)は category がそのまま出る
const enemyActionNoticeLabel = (def) => (def && (def.noticeLabel || def.category)) || '';
const ENEMY_ACTION_ICONS = {ATTACK:'👊',CHARGE:'✨',SPECIAL:'🔥',WAIT:'⏳',MOVE:'🏃',ROAR:'📢',REGEN:'💚',PIERCE_CHARGE:'⚔️'};
// 新モードの攻撃は type が ATTACK のままなので、見分けは variant で付ける
const TACTICS_VARIANT_ICONS = {sweep:'🌪️',rush:'💥',pierce:'🗡️',allout:'🌊'};
const chooseEnemyAction = (ent,currentDist,random=Math.random,state={}) => {
  const actions=enemyActionProbabilities(ent,currentDist,state),roll=random(),available=actions.filter(a=>a.available);
  let cursor=roll;
  const selected=available.find(a=>{cursor-=a.probability;return cursor<0;})||available[available.length-1];
  if(!selected)return null;
  if(selected.type==='MOVE'){
    const targets=RANGE_LABELS.map((_,i)=>i).filter(i=>i!==currentDist);
    const targetDist=targets[Math.min(targets.length-1,Math.floor(random()*targets.length))];
    // 予告に出した移動先をそのまま持ち歩く。実行時はこの値だけを見るので、
    // 予告と実際の移動先が食い違うことはない
    return {type:selected.type,value:0,label:`移動: ${RANGE_LABELS[targetDist]}`,targetDist,icon:ENEMY_ACTION_ICONS.MOVE,notice:enemyActionNoticeLabel(selected),category:selected.category,actionId:selected.id};
  }
  // 間合い攻撃は「いまいる間合い」を狙うと予告する。実行までに距離撃でずらせば威力が落ちるので、
  // 予告を見てからガッツを距離撃へ回すかどうかの判断になる。
  // 予告と実際に薙ぐ間合いが食い違わないよう、ここで決めた値だけを実行時に見る
  if(selected.variant==='sweep'){
    return {type:selected.type,variant:selected.variant,sweepDist:currentDist,
      value:Math.floor(ent.atk*selected.multiplier),missValue:Math.floor(ent.atk*(selected.missMultiplier??1)),
      label:`${enemyActionDisplayName(ent,selected)}: ${RANGE_LABELS[currentDist]}`,icon:TACTICS_VARIANT_ICONS.sweep,notice:enemyActionNoticeLabel(selected),category:selected.category,actionId:selected.id};
  }
  if(selected.variant){
    // 全体攻撃だけは狙いを決めない。予告の時点で「立っている全員」と決まっているので、
    // targetsAll を intent へ持ち歩き、当たる相手は tacticsIntentTargets が数え直す
    return {type:selected.type,variant:selected.variant,hits:Math.max(1,Math.floor(Number(selected.hits)||1)),
      ...(selected.targetsAll?{targetsAll:true}:{}),
      value:Math.floor(ent.atk*selected.multiplier),label:enemyActionDisplayName(ent,selected),
      icon:TACTICS_VARIANT_ICONS[selected.variant]||ENEMY_ACTION_ICONS[selected.type]||'⏳',notice:enemyActionNoticeLabel(selected),category:selected.category,actionId:selected.id};
  }
  // ★必殺技も全体技のことがある(覚醒ムー)。狙いは全体攻撃と同じく「立っている全員」
  return {type:selected.type,...(selected.targetsAll?{targetsAll:true}:{}),value:Math.floor(ent.atk*selected.multiplier),label:enemyActionDisplayName(ent,selected),icon:ENEMY_ACTION_ICONS[selected.type]||'⏳',notice:enemyActionNoticeLabel(selected),category:selected.category,actionId:selected.id};
};

// 難易度選択プレビューと本番の敵生成が必ず同じ値になるための唯一の生成ヘルパー。
// 絶氷の楔(固有効果)と氷海の支配者(勇者特性)を持つ人魚たち。
// 固有効果と勇者特性は別の処理だが、対象種の一覧だけを共有する。
const ICE_LOCK_MONSTER_IDS = Object.freeze(['Snegurochka', 'Undine', 'Yaobikuni']);
const isIceLockMonster = (id) => ICE_LOCK_MONSTER_IDS.includes(id);
const applyIceRulerAutoGutsRecovery = (currentRate, heroId, iceLockActive, heroDist, enemyDist) => isIceLockMonster(heroId)
  && iceLockActive
  && heroDist===enemyDist
  ? Math.min(1, currentRate + 0.5)
  : currentRate;
// ==== 勇者特性「生命の源」(ユグドラシル・メルホイップ。2026-09-29 ユーザーと決めた値) ====
// 1〜5ターンの間は被ダメージ30%軽減。6ターン目以降、3ターンごと(6・9・12…ターン目)にガッツを最大の30%回復。
// ターンは WAVE ごとに1から数え直す(turnCount。spawnEnemy で1へ戻る)。
// 被ダメージの軽減はほかの軽減と掛け算で重なる(もち肌・中二病と同じ場所で掛ける)
const LIFE_SOURCE_MONSTER_IDS = Object.freeze(['Yggdrasil', 'MelWhip']);
const LIFE_SOURCE_GUARD_TURNS = 5;
const LIFE_SOURCE_GUARD_MULT = 0.7;
const LIFE_SOURCE_GUTS_FROM_TURN = 6;
const LIFE_SOURCE_GUTS_EVERY = 3;
const LIFE_SOURCE_GUTS_RATE = 0.3;
const hasLifeSourceTrait = (id) => LIFE_SOURCE_MONSTER_IDS.includes(id);
const lifeSourceDamageMult = (heroId, turn) => hasLifeSourceTrait(heroId) && Number(turn) >= 1 && Number(turn) <= LIFE_SOURCE_GUARD_TURNS
  ? LIFE_SOURCE_GUARD_MULT : 1;
const lifeSourceGutsTurn = (heroId, turn) => hasLifeSourceTrait(heroId) && Number(turn) >= LIFE_SOURCE_GUTS_FROM_TURN
  && (Number(turn) - LIFE_SOURCE_GUTS_FROM_TURN) % LIFE_SOURCE_GUTS_EVERY === 0;
// 固有技「大樹の加護」: 使ったターンから2ターン、被ダメージ30%軽減。
//   使ったターンのぶんは予告(71-screen-battle)と実際(handleEnemyTurn)の両方がこの値を掛ける
// ★メロディー・クロミー(2026-10-08)も「使ったターンから2ターン被ダメ軽減＋ガッツ回復」の形を持ち、数字と足すものだけ違う
//   (同じ日のユーザー指示「固有技効果も専用にして少し変えたい」)。勇者特性は生命の源ではないので、生命の源とは別の表で持つ。
//   taken … 被ダメの軽減率 / guts・hp … 最大ガッツ・ライフの何割を回復するか / cookie … 使った子がメロディーならクッキーをさらに足す数 /
//   atkStack … 使った子の与ダメを、使うたびにこの割合ずつ上げる(バトル中ずっと・重なる)
const LIFE_TREE_GUARD_REDUCTION = 0.3;
const LIFE_TREE_GUARD_EFFECTS = Object.freeze({
  Yggdrasil: Object.freeze({ name:'大樹の加護', taken:0.3, guts:0.2, hp:0, cookie:0, atkStack:0 }),
  MelWhip:   Object.freeze({ name:'大樹の加護', taken:0.3, guts:0.2, hp:0, cookie:0, atkStack:0 }),
  Melody:    Object.freeze({ name:'ピンク音符の加護', taken:0.25, guts:0.2, hp:0.15, cookie:1, atkStack:0 }),
  Kuromy:    Object.freeze({ name:'メロディ・ボゥの旋律', taken:0.15, guts:0.2, hp:0, cookie:0, atkStack:0.05 }),
});
const LIFE_TREE_GUARD_NAMES = Object.freeze(Object.fromEntries(Object.entries(LIFE_TREE_GUARD_EFFECTS).map(([id, e]) => [id, e.name])));
const isLifeTreeGuardCard = (card) => !!card && card.type === 'unique' && Object.prototype.hasOwnProperty.call(LIFE_TREE_GUARD_EFFECTS, card.monId);
const lifeTreeGuardNameOf = (monId) => LIFE_TREE_GUARD_NAMES[monId] || '大樹の加護';
const lifeTreeGuardEffectOf = (monId) => LIFE_TREE_GUARD_EFFECTS[monId] || LIFE_TREE_GUARD_EFFECTS.Yggdrasil;
const lifeTreeGuardMult = (effMul = 1, monId = 'Yggdrasil') => 1 - lifeTreeGuardEffectOf(monId).taken * (Number.isFinite(Number(effMul)) ? Number(effMul) : 1);
// メロディ・ボゥの旋律(クロミー)で積んだ「与ダメ+5%」の数から、その子の与ダメ倍率を出す
const bowAtkMultOf = (n) => 1 + LIFE_TREE_GUARD_EFFECTS.Kuromy.atkStack * Math.max(0, Math.floor(Number(n) || 0));
// ==== 勇者特性「トリックスタート」(ゴースト・スプーキー。2026-10-05 ユーザーと決めた値) ====
// WAVEの1ターン目と、そこから3ターンごと(1・4・7・10…ターン目)に抽選する。
// 「ちから+20%」「丈夫さ+20%」「毎ターン、最大ライフの5%回復」を**それぞれ50%**で当て、当たったぶんを積む。
// 重複あり・上限なし。積んだ数は**そのWAVEのあいだ**残る(WAVEが変わると0から)。
// 抽選とは別に常に: 攻撃が当たったら、その技の消費ガッツの半分のガッツを回復する。
// 既存5モードは勇者モンが持っているとき(パーティ全体に1つ)、タクティクスは持っている子それぞれ(枠ごとに積む)。
// 積んだ数の持ち方: { atk, def, regen }(どれも当たった回数)。読み書きは 60-app の trickStartRef
const TRICK_START_MONSTER_IDS = Object.freeze(['Ghost', 'Spooky']);
const TRICK_START_EVERY = 3;
const TRICK_START_CHANCE = 0.5;
const TRICK_START_ATK_RATE = 0.2;
const TRICK_START_DEF_RATE = 0.2;
const TRICK_START_REGEN_RATE = 0.05;
const TRICK_START_KEYS = Object.freeze(['atk', 'def', 'regen']);
const hasTrickStartTrait = (id) => TRICK_START_MONSTER_IDS.includes(id);
// その番のターンに抽選するか(1・4・7…)
const trickStartRollTurn = (turn) => Number.isInteger(Number(turn)) && Number(turn) >= 1 && (Number(turn) - 1) % TRICK_START_EVERY === 0;
const trickStartStacksOf = (stacks) => ({
  atk: Math.max(0, Math.floor(Number(stacks?.atk) || 0)),
  def: Math.max(0, Math.floor(Number(stacks?.def) || 0)),
  regen: Math.max(0, Math.floor(Number(stacks?.regen) || 0)),
});
// 1回の抽選。rnd は 0〜1 の乱数を返す関数(検査から決め打ちできるように渡す)。返すのは積んだあとと、今回当たったもの
const rollTrickStart = (stacks, rnd = Math.random) => {
  const before = trickStartStacksOf(stacks);
  const gained = { atk: 0, def: 0, regen: 0 };
  TRICK_START_KEYS.forEach(key => { if (rnd() < TRICK_START_CHANCE) gained[key] = 1; });
  return { stacks: { atk: before.atk + gained.atk, def: before.def + gained.def, regen: before.regen + gained.regen }, gained };
};
const trickStartAtkMult = (stacks) => 1 + TRICK_START_ATK_RATE * trickStartStacksOf(stacks).atk;
const trickStartDefMult = (stacks) => 1 + TRICK_START_DEF_RATE * trickStartStacksOf(stacks).def;
const trickStartRegenRate = (stacks) => TRICK_START_REGEN_RATE * trickStartStacksOf(stacks).regen;
// 攻撃が当たったときに戻るガッツ(払った消費ガッツの半分・切り捨て)
const trickStartGutsRefund = (paidCost) => Math.floor(Math.max(0, Number(paidCost) || 0) / 2);
// 当たったものを画面に出す文
const trickStartGainText = (gained) => {
  const parts = [];
  if (gained?.atk) parts.push(`ちから+${Math.round(TRICK_START_ATK_RATE * 100)}%`);
  if (gained?.def) parts.push(`丈夫さ+${Math.round(TRICK_START_DEF_RATE * 100)}%`);
  if (gained?.regen) parts.push(`毎ターン回復+${Math.round(TRICK_START_REGEN_RATE * 100)}%`);
  return parts.join('・');
};
// ==== 勇者特性「メロディの手作りクッキー」(メロディー)・「クロミノート」(クロミー)。2026-10-08 ユーザーと決めた値 ====
// 正本: docs/spec/MELODY_KUROMY_SKILLS.md。どちらも「本人の行動でスタックが貯まり、多いほど段階的に効く」形。
//   クッキー … メロディーがカードを1枚使うたびに+1。多いほど**味方全体**を支える(毎ターン回復・被ダメ軽減・与ダメ)
//   黒音符   … クロミーの攻撃が当たるたびに+1(固有技は+2)。多いほど**クロミー自身**の攻撃が強くなる
// 上限は10。**ランのあいだ持ち越す**(WAVEが変わっても消えない)。タクティクスのEXで全部使うと0へ戻る。
// 既存5モードは勇者モンが持っているとき(パーティに1つ・キー 'party')、タクティクスは持っている子それぞれ(枠ごと)。
// 持ち方は 60-app の sweetStackRef(bySlot: { '<枠>' | 'party': 数 })。保存はしない(ランの途中を保存していないため)
const SWEET_STACK_MAX = 10;
const SWEET_STACK_TRAITS = Object.freeze({
  Melody: Object.freeze({ kind:'cookie', icon:'🍪', label:'クッキー', trait:'メロディの手作りクッキー' }),
  Kuromy: Object.freeze({ kind:'note', icon:'🎵', label:'黒音符', trait:'クロミノート' }),
});
// クッキーの段階(この数以上で効く)。回復は毎ターンの自動回復の率へ足す(ライフ10%・ガッツ5%が基本)
const COOKIE_HP_REGEN_FROM = 2, COOKIE_HP_REGEN = 0.05;
const COOKIE_GUTS_REGEN_FROM = 4, COOKIE_GUTS_REGEN = 0.05;
const COOKIE_TAKEN_FROM = 7, COOKIE_TAKEN_CUT = 0.15;
const COOKIE_DMG_FROM = 10, COOKIE_DMG_UP = 0.15;
// 黒音符: 1個ごとに与ダメージ+3%。5個から会心率+10%(足し算)。10個で15%の連撃が1本
const BLACK_NOTE_DMG_PER = 0.03;
const BLACK_NOTE_CRIT_FROM = 5, BLACK_NOTE_CRIT_ADD = 0.1;
const BLACK_NOTE_COMBO_FROM = 10, BLACK_NOTE_COMBO_RATE = 0.15;
// ★バトル画面の「マーク×数」(2026-10-12 社長の依頼「スタックがいくら貯まってるのか一目でわかるように」)。
//   貯まる数(味方)と、敵に重なってかかる状態を、その子の枠・敵の絵の隅に「マーク×数」で常に出す。
//   ★絵柄はここ1か所で差し替える。mark は絵文字。img に画像のパス(images/ の下に置いた絵)を入れると、絵文字の代わりにその絵を出す。
//   label は読み上げと詳細の言い方。並び順もこの順(味方の枠に複数付くとき)
const BATTLE_STACK_MARKS = Object.freeze({
  cookie:     Object.freeze({ mark:'🍪', img:'', label:'クッキー', showZero:true }),          // メロディー(メロディの手作りクッキー)
  note:       Object.freeze({ mark:'🎵', img:'', label:'黒音符', showZero:true }),            // クロミー(クロミノート)
  bow:        Object.freeze({ mark:'🎀', img:'', label:'旋律' }),              // メロディ・ボゥの旋律(使った子の枠)
  kenshi:     Object.freeze({ mark:'💥', img:'', label:'連撃パワー' }),        // 剣士モッチー(ソードスキル)。⚔️ は二刀流の演出に使うので分ける(2026-10-12 社長の決定)
  trickAtk:   Object.freeze({ mark:'💪', img:'', label:'トリック(ちから)' }),  // ゴースト・スプーキー(トリックスタート)
  trickDef:   Object.freeze({ mark:'🛡️', img:'', label:'トリック(丈夫さ)' }),
  trickRegen: Object.freeze({ mark:'💚', img:'', label:'トリック(回復)' }),
  fateCombo:  Object.freeze({ mark:'🎲', img:'', label:'運命(連撃)' }),        // 運命のコイン・運命の輪
  fateAtk:    Object.freeze({ mark:'🪙', img:'', label:'運命(ちから)' }),
  flower:     Object.freeze({ mark:'', img:"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cg fill='%23fbcfe8' stroke='%23db2777' stroke-width='.8'%3E%3Cellipse cx='12' cy='6.2' rx='3.9' ry='5' transform='rotate(0 12 12)'/%3E%3Cellipse cx='12' cy='6.2' rx='3.9' ry='5' transform='rotate(72 12 12)'/%3E%3Cellipse cx='12' cy='6.2' rx='3.9' ry='5' transform='rotate(144 12 12)'/%3E%3Cellipse cx='12' cy='6.2' rx='3.9' ry='5' transform='rotate(216 12 12)'/%3E%3Cellipse cx='12' cy='6.2' rx='3.9' ry='5' transform='rotate(288 12 12)'/%3E%3C/g%3E%3Ccircle cx='12' cy='12' r='2.8' fill='%23facc15'/%3E%3C/svg%3E", label:'花' }), // 絵文字を足さない決まりなので小さい線画。 フロリエル(花開く意志)。0輪のときは出さない
  // 残りターン・残り回数(2026-10-12 社長の追加依頼)。unit:'T' は「⏳2T」のように残りターンで出し、1になったら目立たせる
  exTurns:    Object.freeze({ mark:'⏳', img:'', label:'EXの残りターン', unit:'T' }),   // タクティクスのEX(ターンで切れるもの)
  avoid:      Object.freeze({ mark:'👻', img:'', label:'完全回避の残り' }),            // ゴースト(オフリィアボイド)
  konjo:      Object.freeze({ mark:'🔥', img:'', label:'根性の残り' }),                // ウンディーネ(生命の泉)で付いた根性
  aquaPrison: Object.freeze({ mark:'💧', img:'', label:'水牢' }),              // 敵: ウンディーネ種のアクアフィールド
  aquaFreeze: Object.freeze({ mark:'❄️', img:'', label:'氷結' }),
  roar:       Object.freeze({ mark:'📢', img:'', label:'咆哮' }),              // 敵: 自分にかけた攻撃アップ
  kusabi:     Object.freeze({ mark:'🔻', img:'', label:'楔' }),                // 敵: イルミネ・ドリーミィ(影潜)が付けた楔
  dreamPain:  Object.freeze({ mark:'💤', img:'', label:'ドリームペイン', unit:'T' }), // 敵: ドリーミィの固有技(被ダメージ上昇の残りターン)
  // キュービ・オリヒメ(2026-10-27・公開前)。数は 60-app の kyubiOrihimeStackMarks が枠ごとに作る
  rengoku:    Object.freeze({ mark:'♨️', img:'', label:'煉獄' }),              // キュービ(九尾四相・煉獄ノ相)
  kagero:     Object.freeze({ mark:'🌫️', img:'', label:'陽炎の完全回避' }),    // キュービ(九尾四相・陽炎ノ相)。持っていれば1
  kitsunebi:  Object.freeze({ mark:'🦊', img:'', label:'狐火' }),              // キュービ(九尾幻灯・タクティクス)
  ouse:       Object.freeze({ mark:'🎐', img:'', label:'逢瀬' }),              // オリヒメ(天河の契り)
  hoshiai:    Object.freeze({ mark:'🌌', img:'', label:'星合の刻', unit:'T' }), // オリヒメ(星合の刻・タクティクス)の残りターン
  reikon:     Object.freeze({ mark:'🕯️', img:'', label:'霊魂', unit:'T' }),     // キュービ・オリヒメの固有技の効果の残りターン
});
// ★モンスターごとの演出(2026-10-12 社長の決定「3体を入れて、残りも順に」。案の一覧は docs/proto/monster-visuals/README.md)。
//   「マーク×数」の上乗せで、数字の代わりにはしない。置くのは枠の絵のまわりだけ。軽量表示・超省エネでは出さない。
//   絵柄はここ1か所で差し替える(mark は絵文字。img に画像のパスを入れると、絵文字の代わりにその絵を出す)
const BATTLE_MONSTER_FX = Object.freeze({
  // ゴースト(オフリィアボイド): 完全回避の数だけ、その子の絵の半透明の分身を浮かべる。回避を使うと1匹ずつ消える
  avoidClone: Object.freeze({ max: 2, opacity: 0.5 }),
  // スネグーラチカ(クリスマスプレゼント): 効いているあいだ箱を出し、角に中身の絵。大当たりは金色に光る箱
  present: Object.freeze({ mark:'🎁', img:'', jackpotMark:'✨',
    inner: Object.freeze({ dmg:'⚔️', taken:'🛡️', combo:'💫', heal:'💖', guts:'⚡', crit:'🎯' }) }),
  // 剣士モッチー(ソード・コンバージョン): いまの型を 剣だけ / 剣と盾 / 剣2本 で出す
  swordStyle: Object.freeze({ sword:'🗡️', shield:'🗡️🛡️', dual:'⚔️' }),
  // ---- 区切り2(2026-10-12): EXが効いているあいだの見た目 ----
  // モッチー(ガッツ全開っちー)・ミタラシ(ドラゴンだっちー): 絵の後ろのオーラ。残り1ターンは小さくなる
  aura: Object.freeze({
    Mocchi:    Object.freeze({ mark:'🔥', color:'#facc15' }),
    Mitarashi: Object.freeze({ mark:'🐉', color:'#22d3ee' }),
  }),
  // ハム(ハムボクシング): カウンターの数だけグローブ
  glove: Object.freeze({ mark:'🥊', max:3 }),
  // ミーア(オン・ステージ!): 絵の上からのスポットライト。ボルテージが上がるほど明るい
  spotlight: Object.freeze({ color:'#fde68a', minOpacity:0.2, maxOpacity:0.85 }),
  // ザン(血踊): 回避した数だけ、赤い残像が増える
  afterimage: Object.freeze({ max:3, color:'#ef4444' }),
  // ライガー(雷狼影): ためる間は雷の数だけ ⚡、雷纏のあいだは体に稲妻をまとう
  thunder: Object.freeze({ mark:'⚡', max:5, color:'#facc15' }),
  // ---- 区切り3(2026-10-12): EXが効いているあいだ、絵のまわりに舞う・回るもの ----
  //   kind … petals(上から舞い落ちる) / orbit(まわりを回る) / feathers(ゆっくり落ちる) / ring(後ろで回る輪) / sweets(跳ねる)
  scatter: Object.freeze({
    Eiki:    Object.freeze({ kind:'petals',   marks:Object.freeze(['🌸', '🌸', '🌸']) }),       // 緋桜瞬歩
    Pixie:   Object.freeze({ kind:'orbit',    marks:Object.freeze(['✨', '⭐', '✨']) }),        // お気に入りの魔法
    Iblis:   Object.freeze({ kind:'feathers', marks:Object.freeze(['🪶', '🪶', '🪶']) }),        // 堕天の烙印(黒い羽根)
    Ark:     Object.freeze({ kind:'ring',     marks:Object.freeze([]), color:'#fbbf24' }),       // 抗えぬ宿命を追え(輪廻の環)
    MelWhip: Object.freeze({ kind:'sweets',   marks:Object.freeze(['🍬', '🍰', '🍭']) }),       // スイーツパラダイス
  }),
  // ユグドラシル(世界樹の守り): 味方全員の枠に葉っぱの盾。残りターンの数だけ葉が付く
  leafShield: Object.freeze({ mark:'🍃', max:3 }),
  // ---- 区切り4(2026-10-12) ----
  //   kind … beam(目から敵へ光の線) / crack(ひびと赤く光る拳) / mist(薄い霧) / clock(止まった時計と青白い色)
  overlay: Object.freeze({
    Suezo:     Object.freeze({ kind:'beam',  mark:'👁️', color:'#38bdf8' }),   // サイコロックオン
    Golem:     Object.freeze({ kind:'crack', mark:'👊', color:'#ef4444' }),   // 捨て身
    Oboro:     Object.freeze({ kind:'mist',  mark:'',   color:'#e2e8f0' }),   // おぼろ返し
    Yaobikuni: Object.freeze({ kind:'clock', mark:'⏱️', color:'#93c5fd' }),   // 悠久の刻
  }),
  // モノリス(みんなをかばう): ほかの味方の枠に、モノリスがかばう薄い盾の膜
  coverFilm: Object.freeze({ mark:'🛡️', color:'#a5b4fc' }),
  // プラント(緑のめぐみ): 味方全員の枠の下の端に若葉
  sprout: Object.freeze({ mark:'🌱', n:3 }),
  // ---- 区切り5(2026-10-12) ----
  // パンドラ(パンドラの箱): 残りターンが減るほど箱のふたが開いていく(3以上=閉じている / 2=少し / 1=大きく)
  pandoraBox: Object.freeze({ mark:'📦', lid:'🟪', angles:Object.freeze({ 3:0, 2:-25, 1:-60 }) }),
  // ウンディーネ(生命の泉): 対象の子の足もとに水の輪
  springRing: Object.freeze({ color:'#38bdf8' }),
  // メロディー: クッキーの数に応じて小皿のクッキーが増える(perMark 個で1枚・最大 max 枚)。満タンで光る
  cookiePile: Object.freeze({ mark:'🍪', perMark:4, max:3 }),
  // クロミー: 黒音符の数に応じて五線の音符が増える。満タンで紫に光る
  noteStaff: Object.freeze({ mark:'🎵', perMark:2, max:5 }),
  // スプーキー: 運命で積んだ数だけコインが回る
  coinSpin: Object.freeze({ mark:'🪙', max:3 }),
});
const BATTLE_STACK_MARK_ORDER = Object.freeze(Object.keys(BATTLE_STACK_MARKS));
// { kind: 数 } から、出す順に並べた [{ kind, count, mark, img, label }] を作る。知らない種類・0は出さない。
// ★クッキー・黒音符(showZero)も、0のときは出さない(2026-10-13 社長の決定。もとは「×0」で出していた)。
//   showZero は「満タンで光る」札の目印としてだけ使う
const battleStackMarkItems = (counts) => BATTLE_STACK_MARK_ORDER
  .filter((kind) => counts && Object.prototype.hasOwnProperty.call(counts, kind))
  .map((kind) => ({ kind, count: Math.max(0, Math.floor(Number(counts[kind]) || 0)), ...BATTLE_STACK_MARKS[kind] }))
  .filter((it) => it.count > 0);
const sweetStackTraitOf = (id) => (id && Object.prototype.hasOwnProperty.call(SWEET_STACK_TRAITS, id) ? SWEET_STACK_TRAITS[id] : null);
const sweetStackCountOf = (n) => Math.min(SWEET_STACK_MAX, Math.max(0, Math.floor(Number(n) || 0)));
// その行動で増える数。ownerId=特性を持つ子(既存5モードは勇者モン・タクティクスはその枠の子)、actorId=カードを使った子。
// ★いまは**本人の行動だけ**で貯まる(ownerId と actorId が同じとき)。
//   技継承が入ったら「メロディー・クロミー由来の技を使ったら、ほかの子でも貯まる」をここへ足す
//   (card.monId などで技の出自を見る。入口はこの1か所なので、呼び出し側は変えなくてよい)
//   hit … 攻撃が当たったか(黒音符は当たったときだけ)
const sweetStackGainOf = (ownerId, actorId, card, hit = false) => {
  const trait = sweetStackTraitOf(ownerId);
  if (!trait || !card || ownerId !== actorId) return 0;
  if (trait.kind === 'cookie') return 1;
  if (trait.kind === 'note') return hit ? (card.type === 'unique' ? 2 : 1) : 0;
  return 0;
};
// ★内部の印(画面には出さない): メロディー・クロミーと2体由来の技は、本体のデータの collab:'sanrio' で見分ける(2026-10-08 ユーザー指示)。
//   判定はこの2つの関数だけを通す。技は出自のモンスターで見る(固有技は card.monId。通常技を受け継げるようになったら card.originMonId を足す)
const collabOfMonster = (monId) => (monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[monId] ? (ALL_PLAYER_MONSTERS[monId].collab || null) : null);
const isSanrioCollabSkill = (card) => !!card && collabOfMonster(card.originMonId || card.monId) === 'sanrio';
// 増やしたあとの数(上限で止める)
const addSweetStack = (n, gain) => sweetStackCountOf(sweetStackCountOf(n) + Math.max(0, Math.floor(Number(gain) || 0)));
// クッキーの効き目(味方全体)。数に応じて { hpRegen, gutsRegen, takenMult, dmgMult }
const cookieEffectOf = (n) => {
  const c = sweetStackCountOf(n);
  return { hpRegen: c >= COOKIE_HP_REGEN_FROM ? COOKIE_HP_REGEN : 0, gutsRegen: c >= COOKIE_GUTS_REGEN_FROM ? COOKIE_GUTS_REGEN : 0,
    takenMult: c >= COOKIE_TAKEN_FROM ? 1 - COOKIE_TAKEN_CUT : 1, dmgMult: c >= COOKIE_DMG_FROM ? 1 + COOKIE_DMG_UP : 1 };
};
// ==== 勇者特性「花開く意志」(フロリエル)。仕様: docs/spec/FLORIEL_TRAIT_REVISION.md ====
//   花の数は waveBuffs.florielFlowers に1つだけ持つ(どちらの戦いも同じ)。WAVEの始めは空＝1輪。無い・壊れた値も1輪として読む
const FLORIEL_FLOWER_MAX = 3;
const FLORIEL_GUTS_REGEN = Object.freeze([0, 0.05, 0.1, 0.15]); // 花の数 → ターンの終わりのガッツ回復(各自の最大ガッツに対する率)
const FLORIEL_CRIT_MULT = Object.freeze([1, 1.1, 1.2, 1.3]);    // 花の数 → 会心率の倍率(足し算ではない)
const florielFlowersOf = (buffs) => {
  const n = buffs ? buffs.florielFlowers : null;
  return typeof n === 'number' && Number.isFinite(n) ? Math.min(FLORIEL_FLOWER_MAX, Math.max(0, Math.floor(n))) : 1;
};
// ガードしたターンに1輪咲く(同じターンに2度は咲かない・上限3輪)
const florielBloom = (buffs, turn) => (buffs && buffs.florielTurn === turn ? buffs
  : { ...(buffs || {}), florielFlowers: Math.min(FLORIEL_FLOWER_MAX, florielFlowersOf(buffs) + 1), florielTurn: turn });
// 味方全員への支援。いまの花の数だけから毎回出す(積み重ねない)
const florielSupportOf = (flowers) => ({ flowers, gutsRegen: FLORIEL_GUTS_REGEN[flowers] || 0, critMult: FLORIEL_CRIT_MULT[flowers] || 1 });
const florielSupportText = (flowers) => {
  const s = florielSupportOf(flowers);
  return `全員 毎Tガッツ+${Math.round(s.gutsRegen * 100)}% 会心率×${s.critMult.toFixed(1)}`;
};
// 黒音符の効き目(クロミー自身の攻撃)。{ dmgMult, critAdd, combo }
const blackNoteEffectOf = (n) => {
  const c = sweetStackCountOf(n);
  return { dmgMult: 1 + BLACK_NOTE_DMG_PER * c, critAdd: c >= BLACK_NOTE_CRIT_FROM ? BLACK_NOTE_CRIT_ADD : 0,
    combo: c >= BLACK_NOTE_COMBO_FROM ? { count: 1, rate: BLACK_NOTE_COMBO_RATE, label: '黒音符の連撃' } : null };
};
// buildAttackHits へ渡す exCombos へ、黒音符の連撃を足す(withFateCombo と同じ形)。
// extra … ほかに足す連撃(2026-10-22 イルミネ・ドリーミィの楔の連撃・セレーネチェイサー。null は足さない)
const withBlackNoteCombo = (exCombos, combo, extra = null) => {
  const add = [combo, ...(Array.isArray(extra) ? extra : [extra])].filter(Boolean);
  if (!add.length) return exCombos;
  return [...(Array.isArray(exCombos) ? exCombos : [exCombos]).filter(Boolean), ...add];
};
// ==== 勇者特性「影潜」(イルミネ・ドリーミィ)と、楔の数で強くなる2体の固有技。2026-10-22 社長の決定 ====
// 楔(くさび) … 持ち主本人の攻撃が当たるたびに、相手へ1つ付ける(上限6)。楔は敵に付くので、WAVEが変わる(敵が替わる)と0。
//   楔1つごとに: 持ち主本人の攻撃に与ダメージ15%の連撃が1回(楔3つなら15%×3回) / 持ち主の回避率+15%(6つで+90%)。
//   持ち主が回避すると楔は0へ戻り、連撃と回避率アップも消える。
//   既存5モードは勇者モンが持っているとき(キー 'party')、タクティクスは持っている子それぞれ(枠ごと)。持ち方は 60-app の kusabiRef
// セレーネチェイサー(イルミネの固有技) … 与ダメ5%の連撃と、連撃ダメージ+1%(バトル中ずっと・重なる)。どちらも(楔の数+1)倍
// ドリームペイン(ドリーミィの固有技) … 次のターンから3ターン、敵の被ダメージ+40%。楔1つごとにさらに+40%
//   (楔3つで+80%・6つで+140%)。数は使ったときの楔で決まる。敵1体ぶんなのでWAVEが変わると消える
const KUSABI_TRAIT_MONSTER_IDS = Object.freeze(['Illumine', 'Dreamy']);
const KUSABI_MAX = 6;
// タクティクスのEX「ジエンド」(イルミネ)が効いているあいだの上限
const KUSABI_MAX_EX = 12;
const KUSABI_COMBO_RATE = 0.15;
const KUSABI_EVASION_PER = 15;   // 回避率(%)。回避の表(buildUnifiedSpecialDefense)は%で持つ
const SELENE_CHASER_MONSTER_ID = 'Illumine';
const SELENE_CHASER_COMBO_RATE = 0.05;
const SELENE_CHASER_COMBO_DMG = 0.01;
const DREAM_PAIN_MONSTER_ID = 'Dreamy';
const DREAM_PAIN_TURNS = 3;
const DREAM_PAIN_BASE = 0.4, DREAM_PAIN_PER = 0.4; // 2026-10-27 社長「楔1つごとも40%」(それまでは20%・20%)
const hasKusabiTrait = (id) => !!id && KUSABI_TRAIT_MONSTER_IDS.includes(id);
// max … その子のいまの上限(ふだん6・ジエンドのあいだ12)。効き目の計算は上限で切ったあとの数を受け取る(12まで数える)
const kusabiCountOf = (n, max = KUSABI_MAX) => Math.min(max, Math.max(0, Math.floor(Number(n) || 0)));
// 楔の連撃(持ち主本人の攻撃だけ)。buildAttackHits の exCombos の形
const kusabiComboOf = (n) => { const c = kusabiCountOf(n, KUSABI_MAX_EX); return c > 0 ? { count: c, rate: KUSABI_COMBO_RATE, label: '楔の連撃' } : null; };
const kusabiEvasionOf = (n) => KUSABI_EVASION_PER * kusabiCountOf(n, KUSABI_MAX_EX);
// セレーネチェイサー: { combo(exCombos の形), comboDmgAdd(連撃ダメージに足す率) }
const seleneChaserOf = (n) => { const k = kusabiCountOf(n, KUSABI_MAX_EX) + 1;
  return { combo: { count: k, rate: SELENE_CHASER_COMBO_RATE, label: 'セレーネチェイサー' }, comboDmgAdd: SELENE_CHASER_COMBO_DMG * k }; };
// ドリームペイン: 敵の被ダメージに足す率
const dreamPainTakenOf = (n) => DREAM_PAIN_BASE + DREAM_PAIN_PER * kusabiCountOf(n, KUSABI_MAX_EX);
// ドリームペインの残り。{ wait: 効きはじめるまでのターン, turns: 効く残りターン, bonus: 被ダメージに足す率 }。
//   使ったターンは効かず(wait 1)、次のターンから3ターン。ターンが進むたびに tick する
const dreamPainOf = (v) => ({ wait: Math.max(0, Math.floor(Number(v?.wait) || 0)), turns: Math.max(0, Math.floor(Number(v?.turns) || 0)),
  bonus: Math.max(0, Number(v?.bonus) || 0) });
const startDreamPain = (n) => ({ wait: 1, turns: DREAM_PAIN_TURNS, bonus: dreamPainTakenOf(n) });
const tickDreamPain = (v) => { const d = dreamPainOf(v); if (d.wait > 0) return { ...d, wait: d.wait - 1 };
  return d.turns > 1 ? { ...d, turns: d.turns - 1 } : { wait: 0, turns: 0, bonus: 0 }; };
const dreamPainTakenBonus = (v) => { const d = dreamPainOf(v); return d.wait === 0 && d.turns > 0 ? d.bonus : 0; };
// 楔の効き目の短い文(バフの札)
const kusabiEffectText = (n, max = KUSABI_MAX) => { const c = kusabiCountOf(n, max);
  return c > 0 ? `楔${c}/${max} 連撃15%×${c}・回避+${kusabiEvasionOf(c)}%` : ''; };
// ==== キュービ「九尾四相」「九尾幻灯」/ オリヒメ「天河の契り」「星合の刻」「焦がれ待つ天ノ河」。2026-10-27 社長の決定 ====
// 仕組みは社長の資料、数字はモンスター部の案の「推奨」(社長が4つとも選んだ)。本文: docs/progress/kyubi-orihime/hero-trait-ex-spec.md
// 2体はまだ下書き(ALL_PLAYER_MONSTERS の外)。ここは純関数だけで、新モンスター確認(デバッグ)の画面から動かして見る。
// バトルへのつなぎ込みは正式公開のときに、ここの関数を呼ぶ形で入れる。煉獄・狐火・逢瀬は保存しない(ランの途中だけ)
const KYUBI_MONSTER_ID = 'Kyubi', ORIHIME_MONSTER_ID = 'Orihime';
// 九尾四相: バトルが始まったときに立っている距離の枠(0 零・1 近・2 中・3 遠)で決まり、バトルのあいだ続く
const KYUBI_PHASES = Object.freeze([
  Object.freeze({ id:'rengoku',   slot:0, name:'煉獄ノ相' }),
  Object.freeze({ id:'tensho',    slot:1, name:'天翔ノ相' }),
  Object.freeze({ id:'kagero',    slot:2, name:'陽炎ノ相' }),
  Object.freeze({ id:'sakuretsu', slot:3, name:'炸裂ノ相' }),
]);
const KYUBI_SAKURETSU_COMBO = 0.4;                 // 遠: 与ダメ40%の連撃×1
const KYUBI_KAGERO_WAIT = 3;                       // 中: 完全回避を使ったら3ターン待ち
// 近: 連撃20%×1・与ダメ+15%・会心率+20%(バトルに命中の判定が無いので、命中+10%は会心率へ回した。2026-10-27 社長)
const KYUBI_TENSHO = Object.freeze({ combo:0.2, dmg:0.15, crit:0.2 });
const KYUBI_RENGOKU_MAX = 10, KYUBI_RENGOKU_PER = 0.05;           // 零: 煉獄(上限10)1つにつき連撃5%
const KYUBI_RENGOKU_GUTS_PER = 0.003, KYUBI_RENGOKU_GUTS_CAP = 0.2; // 零: 消費ガッツ1につき与ダメ+0.3%(上限+20%)
const kyubiPhaseOfSlot = (slot) => KYUBI_PHASES.find((p) => p.slot === Math.floor(Number(slot))) || null;
const kyubiRengokuOf = (n) => Math.min(KYUBI_RENGOKU_MAX, Math.max(0, Math.floor(Number(n) || 0)));
// 相の効き目。{ dmgMult, critAdd(会心率・小数), combo(exCombos の形 / null), evadeAfterAttack }
//   opts.rengoku … いまの煉獄の数 / opts.skillGuts … その技の消費ガッツ
const kyubiPhaseEffectOf = (phaseId, opts = {}) => {
  const none = { dmgMult: 1, critAdd: 0, combo: null, evadeAfterAttack: false };
  if (phaseId === 'sakuretsu') return { ...none, combo: { count: 1, rate: KYUBI_SAKURETSU_COMBO, label: '炸裂ノ相' } };
  if (phaseId === 'kagero') return { ...none, evadeAfterAttack: true };
  if (phaseId === 'tensho') return { ...none, dmgMult: 1 + KYUBI_TENSHO.dmg, critAdd: KYUBI_TENSHO.crit,
    combo: { count: 1, rate: KYUBI_TENSHO.combo, label: '天翔ノ相' } };
  if (phaseId === 'rengoku') {
    const r = kyubiRengokuOf(opts.rengoku), guts = Math.max(0, Number(opts.skillGuts) || 0);
    return { ...none, dmgMult: 1 + Math.min(KYUBI_RENGOKU_GUTS_CAP, KYUBI_RENGOKU_GUTS_PER * guts),
      combo: r > 0 ? { count: 1, rate: KYUBI_RENGOKU_PER * r, label: '煉獄ノ相' } : null };
  }
  return none;
};
// 陽炎ノ相の完全回避。{ ready: 持っているか, wait: 次に持てるまでのターン }
const kageroOf = (v) => ({ ready: !!v?.ready, wait: Math.max(0, Math.floor(Number(v?.wait) || 0)) });
const kageroAfterAttack = (v) => { const k = kageroOf(v); return k.wait === 0 ? { ...k, ready: true } : k; };
const kageroUseEvade = (v) => { const k = kageroOf(v); return k.ready ? { ready: false, wait: KYUBI_KAGERO_WAIT } : k; };
const tickKagero = (v) => { const k = kageroOf(v); return { ...k, wait: Math.max(0, k.wait - 1) }; };
// 九尾幻灯(EX): 狐火。{ active: 一度でも使ったか, fires, regen: 戻るまでの数え, buffTurns: 幻灯強化の残り }
const KITSUNEBI_MAX = 5, KITSUNEBI_REGEN_TURNS = 3, KITSUNEBI_BUFF_TURNS = 3;
const KITSUNEBI_ATTACK_EXTRA = 0.1, KITSUNEBI_GUARD_CUT = 0.2, KITSUNEBI_ASSIST_GUTS = 0.05, KITSUNEBI_SHIELD_CUT = 0.5;
const KITSUNEBI_BUFF_DMG_PER = 0.04, KITSUNEBI_BUFF_TAKEN_PER = 0.03;
const kitsunebiOf = (v) => ({ active: !!v?.active, fires: Math.min(KITSUNEBI_MAX, Math.max(0, Math.floor(Number(v?.fires) || 0))),
  regen: Math.max(0, Math.floor(Number(v?.regen) || 0)), buffTurns: Math.max(0, Math.floor(Number(v?.buffTurns) || 0)) });
// 使う(2回目も同じ): 狐火を満タンへ、強化はかけ直し(重ならない)
const useKitsunebi = (v) => ({ ...kitsunebiOf(v), active: true, fires: KITSUNEBI_MAX, regen: 0, buffTurns: KITSUNEBI_BUFF_TURNS });
// ターンが進むとき: 強化の残りを1つ減らし、3ターンごとに狐火が1つ戻る
const tickKitsunebi = (v) => { const k = kitsunebiOf(v); if (!k.active) return k;
  const regen = k.fires < KITSUNEBI_MAX ? k.regen + 1 : 0, back = regen >= KITSUNEBI_REGEN_TURNS;
  return { ...k, fires: back ? k.fires + 1 : k.fires, regen: back ? 0 : regen, buffTurns: Math.max(0, k.buffTurns - 1) }; };
// 攻撃を受けたとき(完全回避したときは呼ばない): 狐火が1つあれば盾になって消える。{ next, takenMult }
const kitsunebiOnHit = (v) => { const k = kitsunebiOf(v);
  return k.active && k.fires > 0 ? { next: { ...k, fires: k.fires - 1 }, takenMult: 1 - KITSUNEBI_SHIELD_CUT } : { next: k, takenMult: 1 }; };
// ふだんの助けと幻灯強化。kind … 'attack' | 'guard' | 'assist'
const kitsunebiEffectOf = (v, kind = 'attack') => { const k = kitsunebiOf(v), on = k.active && k.fires > 0, buff = k.active && k.buffTurns > 0;
  return { extraHit: on && kind === 'attack' ? KITSUNEBI_ATTACK_EXTRA : 0, guardCut: on && kind === 'guard' ? KITSUNEBI_GUARD_CUT : 0,
    assistGuts: on && kind === 'assist' ? KITSUNEBI_ASSIST_GUTS : 0,
    buffDmg: buff ? KITSUNEBI_BUFF_DMG_PER * k.fires : 0, buffTaken: buff ? KITSUNEBI_BUFF_TAKEN_PER * k.fires : 0 }; };
// 天河の契り: 相方との間合いの差(1〜3)で決まる。逢瀬は同じターンに2体が同じ種類の動きをすると+1
const ORIHIME_BOND_TIERS = Object.freeze({ 1: Object.freeze({ max: 5 }), 2: Object.freeze({ max: 8 }), 3: Object.freeze({ max: 12 }) });
const orihimeDiffOf = (a, b) => { const d = Math.abs(Math.floor(Number(a)) - Math.floor(Number(b))); return d >= 1 && d <= 3 ? d : 0; };
// 相方を選ばずに始めたときの相方(2026-10-28 社長「案イ」・レイドの編成画面で選ばなかったとき)。
// 子のいる枠のうち、オリヒメにいちばん近い枠(同じ近さなら近い距離の側)。だれもいなければ null
const orihimeAutoPartnerSlot = (slots, selfSlot) => {
  const self = Math.floor(Number(selfSlot));
  if (!Array.isArray(slots) || !Number.isInteger(self)) return null;
  const cands = [0, 1, 2, 3].filter((r) => r !== self && slots[r]);
  cands.sort((x, y) => (Math.abs(x - self) - Math.abs(y - self)) || (x - y));
  return cands.length ? cands[0] : null;
};
const ouseOf = (n, diff) => { const t = ORIHIME_BOND_TIERS[diff]; return t ? Math.min(t.max, Math.max(0, Math.floor(Number(n) || 0))) : Math.max(0, Math.floor(Number(n) || 0)); };
// 逢瀬を足す。partnerUp … 相方が立っているか(倒れたらつながりは止まり、溜まった数は残る)
const addOuse = (n, diff, sameKind, partnerUp = true) => (sameKind && partnerUp && ORIHIME_BOND_TIERS[diff] ? ouseOf(Number(n) + 1, diff) : ouseOf(n, diff));
// つながりの効き目。{ dmgAdd(与ダメに足す率), takenCut(被ダメを減らす率), share(ダメージを2体で分け合うか) }
const orihimeBondEffectOf = (diff, n, partnerUp = true) => {
  const none = { dmgAdd: 0, takenCut: 0, share: false };
  if (!partnerUp || !ORIHIME_BOND_TIERS[diff]) return none;
  const c = ouseOf(n, diff);
  if (diff === 1) return { ...none, dmgAdd: 0.10 + 0.02 * c };
  if (diff === 2) return { ...none, takenCut: 0.10, dmgAdd: c >= 4 ? 0.02 * c : 0 };
  return { dmgAdd: c >= 12 ? 0.40 : 0, takenCut: c >= 6 ? 0.15 : 0, share: true };
};
// 間合いの差3: 受けたダメージを2体で半分ずつ。合計は増えない([受けた子, 相方])
const shareOrihimeDamage = (dmg) => { const d = Math.max(0, Math.floor(Number(dmg) || 0)); return [Math.ceil(d / 2), Math.floor(d / 2)]; };
// 星合の刻(勇者EX): 逢瀬を全部使う。{ turns, rate(続く攻撃の与ダメ), perTurn(1ターンに続く回数の上限) }。使ったら逢瀬は0
const HOSHIAI_PER_TURN = 2;
const startHoshiai = (n, diff) => { const c = ouseOf(n, diff);
  return { turns: Math.min(5, 2 + Math.floor(c / 4)), rate: Math.min(0.5, 0.30 + 0.015 * c + (diff === 2 ? 0.05 : diff === 3 ? 0.10 : 0)),
    perTurn: HOSHIAI_PER_TURN }; };
// 焦がれ待つ天ノ河(共モンEX): 3ターン、攻撃が当たったら25%で敵を「意味不明」に。振るのは1ターンに2回まで
const KOGARE_TURNS = 3, KOGARE_CHANCE = 0.25, KOGARE_ROLLS_PER_TURN = 2;
// rand … 0〜1(省けば Math.random)。{ confused, rollsLeft }
const rollKogare = (rollsLeft, rand) => { const left = Math.max(0, Math.floor(Number(rollsLeft) || 0));
  if (left <= 0) return { confused: false, rollsLeft: 0 };
  const r = Number.isFinite(rand) ? rand : Math.random();
  return { confused: r < KOGARE_CHANCE, rollsLeft: left - 1 }; };
// 固有技の効果「霊魂」(キュービ・オリヒメ共通。2026-10-27 社長が「推奨」の段を選んだ)
//   使った次のターンから3ターン、カードの消費ガッツ−30%(5つの遊びは味方のカード全部・タクティクスは使った子のカードだけ)。
//   さらに幻惑: 同じ3ターン、味方全員の回避率+10%(バトルに命中の判定が無いので「敵の命中−10%」を読み替えた。2026-10-27 社長。
//   5つの遊びもタクティクスも、どの敵の攻撃にも効く。俊足・影潜と同じ回避の表に足す)。使い直したらかけ直し(重ならない)。
//   煉獄ノ相のダメージは、軽くなる前の消費で数える(kyubiPhaseEffectOf へは元の消費ガッツを渡す)
const REIKON_MONSTER_IDS = Object.freeze([KYUBI_MONSTER_ID, ORIHIME_MONSTER_ID]);
const REIKON_TURNS = 3, REIKON_GUTS_MULT = 0.7, REIKON_EVASION_UP = 10;
const hasReikon = (id) => !!id && REIKON_MONSTER_IDS.includes(id);
// { wait: 効きはじめるまでのターン, turns: 効く残りターン }。ドリームペインと同じ数え方
const reikonOf = (v) => ({ wait: Math.max(0, Math.floor(Number(v?.wait) || 0)), turns: Math.max(0, Math.floor(Number(v?.turns) || 0)) });
const startReikon = () => ({ wait: 1, turns: REIKON_TURNS });
const tickReikon = (v) => { const r = reikonOf(v); if (r.wait > 0) return { ...r, wait: r.wait - 1 };
  return r.turns > 1 ? { ...r, turns: r.turns - 1 } : { wait: 0, turns: 0 }; };
const reikonActive = (v) => { const r = reikonOf(v); return r.wait === 0 && r.turns > 0; };
// 消費ガッツに掛ける倍率(既存の gutsCostMult と同じく、掛けたあと切り捨てる)
const reikonGutsMult = (v) => (reikonActive(v) ? REIKON_GUTS_MULT : 1);
// 味方全員の回避率に足す量(%。回避の表は%で持つ)
const reikonEvasionUp = (v) => (reikonActive(v) ? REIKON_EVASION_UP : 0);
// いま効いている段階を短い文にする(バフの札・ヘルプの説明に出す)
const sweetStackEffectText = (id, n) => {
  const trait = sweetStackTraitOf(id);
  if (!trait) return '';
  const pct = (v) => Math.round(v * 100);
  if (trait.kind === 'cookie') {
    const e = cookieEffectOf(n), parts = [];
    if (e.hpRegen > 0) parts.push(`毎ターン ライフ回復+${pct(e.hpRegen)}%`);
    if (e.gutsRegen > 0) parts.push(`ガッツ回復+${pct(e.gutsRegen)}%`);
    if (e.takenMult < 1) parts.push(`被ダメージ-${pct(1 - e.takenMult)}%`);
    if (e.dmgMult > 1) parts.push(`与ダメージ+${pct(e.dmgMult - 1)}%`);
    return parts.length ? `味方全体: ${parts.join('・')}` : `${COOKIE_HP_REGEN_FROM}個から効きはじめる`;
  }
  const e = blackNoteEffectOf(n), parts = [];
  if (e.dmgMult > 1) parts.push(`与ダメージ+${pct(e.dmgMult - 1)}%`);
  if (e.critAdd > 0) parts.push(`会心率+${pct(e.critAdd)}%`);
  if (e.combo) parts.push(`${pct(e.combo.rate)}%の連撃`);
  return parts.length ? `クロミーの攻撃: ${parts.join('・')}` : '攻撃を当てると貯まる';
};
// ==== 固有技「運命のコイン」(ゴースト)・「運命の輪」(スプーキー)。2026-10-05 ユーザーと決めた値 ====
// 正本: docs/spec/GHOST_SKILLS.md。効き目は技の出自(card.monId)で決める(合体で引き継いだ固有技でも同じ)。
// 運命のコイン: 使うたびに表・裏50%。表=その固有技のダメージ4倍＋「この子の連撃+10%」を1つ積む。
//              裏=ダメージ0.5倍＋「ゴーストの固有技の消費ガッツ+20%」を1つ積む。
// 運命の輪: 当てるたびに6つから1つ(外れなし)。敵の与ダメ−30%(2ターン) / 敵の被ダメ+30%(2ターン) /
//           この技のダメージ3倍 / 2倍 / この子の連撃+10%(積む) / この子のちから+15%(積む)。
// 「積む」ものはバトル(ラン)が終わるまで残り、重なり、上限なし。持ち方は permaBuffs.fateStacks:
//   { bySlot: { '<枠>': { combo, atk } }, coinGuts }。連撃とちからは**その枠の子の攻撃だけ**に効く。
//   消費ガッツは手札に並んでいるとき(まだ枠が決まっていない)にも同じ値を出したいので、技(ゴーストの固有技)の側に持つ
const FATE_COIN_MONSTER_ID = 'Ghost';
const FATE_WHEEL_MONSTER_ID = 'Spooky';
const FATE_COIN_HEADS_MULT = 4;
const FATE_COIN_TAILS_MULT = 0.5;
const FATE_COMBO_RATE = 0.1;
const FATE_COIN_GUTS_RATE = 0.2;
const FATE_WHEEL_ATK_RATE = 0.15;
const FATE_WHEEL_DEBUFF_RATE = 0.3;
const FATE_WHEEL_DEBUFF_TURNS = 2;
const FATE_WHEEL_OUTCOMES = Object.freeze([
  Object.freeze({ id: 'enemyAtkDown', label: '敵の与ダメ−30%(2ターン)' }),
  Object.freeze({ id: 'enemyTakenUp', label: '敵の被ダメ+30%(2ターン)' }),
  Object.freeze({ id: 'dmg3', label: 'ダメージ3倍', dmgMult: 3 }),
  Object.freeze({ id: 'dmg2', label: 'ダメージ2倍', dmgMult: 2 }),
  Object.freeze({ id: 'combo', label: '連撃+10%' }),
  Object.freeze({ id: 'atk', label: 'ちから+15%' }),
]);
// rnd は 0〜1 の乱数を返す関数(検査から決め打ちできるように渡す)
// bonusPoints … 固有技のオリジナル強化「効果の確率」(pt)。表の出る確率に足す(最大+25pt)
const rollFateCoin = (rnd = Math.random, bonusPoints = 0) => (rnd() < 0.5 + Math.max(0, Math.min(25, Number(bonusPoints) || 0)) / 100 ? 'heads' : 'tails');
const fateCoinDmgMult = (side) => (side === 'heads' ? FATE_COIN_HEADS_MULT : FATE_COIN_TAILS_MULT);
// bonusPoints … 固有技のオリジナル強化「効果の確率」(pt)。その確率で大当たり(ダメージ3倍)が出て、外れたら今までどおり6つから1つ
const rollFateWheel = (rnd = Math.random, bonusPoints = 0) => {
  const bonus = Math.max(0, Math.min(25, Number(bonusPoints) || 0)) / 100;
  if (bonus > 0 && rnd() < bonus) return FATE_WHEEL_OUTCOMES.find(o => o.id === 'dmg3');
  return FATE_WHEEL_OUTCOMES[Math.min(FATE_WHEEL_OUTCOMES.length - 1, Math.max(0, Math.floor(rnd() * FATE_WHEEL_OUTCOMES.length)))];
};
const fateCount = (v) => Math.max(0, Math.floor(Number(v) || 0));
const fateSlotStacksOf = (fateStacks, slotIdx) => {
  const raw = fateStacks && typeof fateStacks === 'object' && fateStacks.bySlot && typeof fateStacks.bySlot === 'object'
    ? fateStacks.bySlot[String(slotIdx)] : null;
  return { combo: fateCount(raw?.combo), atk: fateCount(raw?.atk) };
};
// その枠へ1つ積んだあとの fateStacks を返す(元は書き換えない)。key は 'combo' / 'atk'
const withFateSlotStack = (fateStacks, slotIdx, key) => {
  const base = fateStacks && typeof fateStacks === 'object' ? fateStacks : {};
  const bySlot = base.bySlot && typeof base.bySlot === 'object' ? base.bySlot : {};
  const cur = fateSlotStacksOf(base, slotIdx);
  return { ...base, bySlot: { ...bySlot, [String(slotIdx)]: { ...cur, [key]: cur[key] + 1 } } };
};
const withFateCoinGuts = (fateStacks) => {
  const base = fateStacks && typeof fateStacks === 'object' ? fateStacks : {};
  return { ...base, coinGuts: fateCount(base.coinGuts) + 1 };
};
// この子の攻撃に付く連撃({count:1, rate})。積んでいなければ null
const fateComboOf = (fateStacks, slotIdx) => {
  const n = Number.isInteger(slotIdx) ? fateSlotStacksOf(fateStacks, slotIdx).combo : 0;
  return n > 0 ? { count: 1, rate: FATE_COMBO_RATE * n, label: '運命の連撃' } : null;
};
// buildAttackHits へ渡す exCombos(タクティクスEXの連撃と並べる。null・1件・配列のどれでも受ける)
const withFateCombo = (exCombos, fateStacks, slotIdx) => {
  const fate = fateComboOf(fateStacks, slotIdx);
  if (!fate) return exCombos;
  const list = (Array.isArray(exCombos) ? exCombos : [exCombos]).filter(Boolean);
  return [...list, fate];
};
const fateAtkMult = (fateStacks, slotIdx) => 1 + FATE_WHEEL_ATK_RATE * (Number.isInteger(slotIdx) ? fateSlotStacksOf(fateStacks, slotIdx).atk : 0);
const fateCoinGutsMult = (fateStacks) => 1 + FATE_COIN_GUTS_RATE * fateCount(fateStacks?.coinGuts);
// 運命の輪の弱体(敵の与ダメ−30%・敵の被ダメ+30%)。残りターン数を持つ。持ち方: { atkDown, takenUp }
const fateWheelDebuffOf = (debuff) => ({ atkDown: fateCount(debuff?.atkDown), takenUp: fateCount(debuff?.takenUp) });
const fateWheelEnemyAtkMult = (debuff) => (fateWheelDebuffOf(debuff).atkDown > 0 ? 1 - FATE_WHEEL_DEBUFF_RATE : 1);
const fateWheelEnemyTakenBonus = (debuff) => (fateWheelDebuffOf(debuff).takenUp > 0 ? FATE_WHEEL_DEBUFF_RATE : 0);
// 次のターンへ進むとき1つ減らす(使ったターンを1ターン目と数えるので、2ターン = 使ったターンと次のターン)
const tickFateWheelDebuff = (debuff) => {
  const d = fateWheelDebuffOf(debuff);
  return { atkDown: Math.max(0, d.atkDown - 1), takenUp: Math.max(0, d.takenUp - 1) };
};
// ★タクティクスバトルは敵の並びが別(TACTICS_ENEMY_SEQUENCE)。
//   options.mode にそのランのモードを渡すと、そちらの10体が出る。
//   クラシック・クイックの並び(ENEMY_SEQUENCE)は1つも変えない——あちらを差し替えると、
//   いま遊んでいる人のチャレンジ・プロの手ごたえが同時に変わってしまう。
//   forcedEnemyKey(デバッグの敵指定)は、どちらの表からでも引けるようにしておく。
const createBattleEnemy = (wave, difficulty, forcedEnemyKey=null, powerOverride=null, enemyTurnMultiplier=1, options={}) => {
  const tacticsEnemies = typeof isTacticsMode === 'function' && isTacticsMode(options && options.mode)
    && typeof TACTICS_ENEMY_SEQUENCE !== 'undefined';
  const sequence = tacticsEnemies ? TACTICS_ENEMY_SEQUENCE : ENEMY_SEQUENCE;
  const enemyKey = forcedEnemyKey || sequence[wave - 1];
  const base = (tacticsEnemies ? TACTICS_ENEMY_DATA[enemyKey] : null) || ENEMY_DATA[enemyKey]
    || (typeof TACTICS_ENEMY_DATA !== 'undefined' ? TACTICS_ENEMY_DATA[enemyKey] : null);
  const safeDifficulty = normalizeBattleDifficulty(difficulty);
  const hasPowerOverride = powerOverride !== null && powerOverride !== undefined && Number.isFinite(Number(powerOverride));
  const mod = hasPowerOverride ? Number(powerOverride) : QUICK_DIFFICULTY_SETTINGS[safeDifficulty].power;
  const baseHp = Number.isFinite(Number(base?.baseHp)) ? Math.max(1, Number(base.baseHp)) : 1;
  const baseAtk = Number.isFinite(Number(base?.baseAtk)) ? Math.max(0, Number(base.baseAtk)) : 0;
  return {
    ...(base || {}),
    id:enemyKey || `missing-wave-${wave}`,
    // ★難易度を敵そのものに持たせる。タクティクスは難易度で使える技の本数が変わるので、
    //   行動表を引くたびに「いまの難易度」を別経路で探すと、実戦とSCANでずれる
    // タクティクスの極限は、選んだ段(極限の表にある難易度)を options.actionDifficulty で渡す。
    //   ランの難易度は 'Normal' のまま動くので、渡さないと使う技が Normal の本数になる。強さ(power)には効かない
    difficulty:tacticsEnemies && options && typeof TACTICS_DIFFICULTY_ACTION_DELTA !== 'undefined'
      && Object.prototype.hasOwnProperty.call(TACTICS_DIFFICULTY_ACTION_DELTA, options.actionDifficulty) ? options.actionDifficulty : safeDifficulty,
    name:base?.name || '敵データ未設定',
    imgUrl:base?.imgUrl || '',
    emoji:base?.emoji || '❓',
    hp:Math.floor(baseHp*mod*enemyTurnMultiplier),
    maxHp:Math.floor(baseHp*mod*enemyTurnMultiplier),
    atk:Math.floor(baseAtk*mod*enemyTurnMultiplier),
    // ジャックのように「使う技の本数」を段階ごとに決める敵だけが持つ(tacticsEnemyActionIds が見る)
    ...(options && Number.isFinite(options.actionCount) ? { actionCount:Math.floor(options.actionCount) } : {}),
  };
};

const collectBondRankingEntries = (rankingPool) => {
  const byIndividual=new Map();
  Object.values(rankingPool||{}).forEach(rows=>(rows||[]).forEach(record=>{
    const userName=record?.userName||'名無しのブリーダー';
    (Array.isArray(record?.party)?record.party:[]).forEach(member=>{
      const bondLevel=Number(member?.bondLevel);
      if(!member||!Number.isFinite(bondLevel)||bondLevel<=0)return;
      const recordedMonsterId=member.baseId||member.monsterId||member.id||null;
      const monsterId=recordedMonsterId||Object.keys(ALL_PLAYER_MONSTERS).find(id=>ALL_PLAYER_MONSTERS[id]?.name===member.name)||null;
      const monName=ALL_PLAYER_MONSTERS[monsterId]?.name||member.name||null;
      if(!monName)return;
      const individualId=member.masuId!=null&&String(member.masuId)!==''
        ? `masu:${String(member.masuId)}`
        : `legacy:${monsterId||monName}`;
      const key=`${userName}\u0000${individualId}`;
      // detail / colors は「詳細 ›」で1体ぶんの中身を開くために持ち回る。
      // 育て方を記録するようになる前の古い記録には入っていないので、その場合はnullのまま。
      const entry={userName,breederId:record.breederId??null,icon:record.icon,profileFrame:record.profileFrame??null,monName,bondLevel,imgUrl:ALL_PLAYER_MONSTERS[monsterId]?.iconUrl||member.imgUrl||null,emoji:member.emoji||ALL_PLAYER_MONSTERS[monsterId]?.emoji||null,masuId:member.masuId??null,monsterId,detail:member.detail??null,colors:Array.isArray(member.colors)?member.colors:[]};
      const current=byIndividual.get(key);
      if(!current)byIndividual.set(key,entry);
      else byIndividual.set(key,{...(bondLevel>current.bondLevel?entry:current),bondLevel:Math.max(current.bondLevel,bondLevel)});
    });
  }));
  // 同じ人・同じ種類で「個体ID(masuId)付きの記録」と「個体IDの無い古い記録」が両方あると、
  // 同じマスモンが2件に分かれて並んでしまう。古い記録はどの個体かを特定できないので、
  // 個体ID付きの記録がある種類では古い記録を出さない。
  // ただし古い記録の方が高い絆Lvを持っている場合は、その値だけ個体側へ引き継ぐ。
  const entries=[...byIndividual.values()];
  const speciesKey=e=>`${e.userName}\u0000${e.monsterId||e.monName}`;
  const bestMasuOfSpecies=new Map();
  entries.forEach(e=>{
    if(e.masuId==null||String(e.masuId)==='')return;
    const key=speciesKey(e);
    const current=bestMasuOfSpecies.get(key);
    if(!current||e.bondLevel>current.bondLevel)bestMasuOfSpecies.set(key,e);
  });
  const deduped=entries.filter(e=>{
    if(e.masuId!=null&&String(e.masuId)!=='')return true;
    const owner=bestMasuOfSpecies.get(speciesKey(e));
    if(!owner)return true; // 個体IDの記録が無ければ、古い記録をそのまま出す
    if(e.bondLevel>owner.bondLevel)owner.bondLevel=e.bondLevel;
    return false;
  });
  return deduped.sort((a,b)=>b.bondLevel-a.bondLevel||a.userName.localeCompare(b.userName,'ja'));
};

// 絆Lvランキングの一覧(1人 × 1個体)を、総合力の高い順へ並べ直す。
// 取り出す一覧・重複のまとめ方は絆Lvとまったく同じで、並べる数字だけが替わる。
//
// 総合力は育成スナップショット(detail.power)にだけ入っている「その記録を出したときの値」。
//   ・いまのデータで計算し直さない … 種のバランスを変えると過去の順位まで動いてしまう
//   ・残っていない古い記録は載せない … 参考値を本物の順位へ混ぜない(「情報なし」の行も作らない)
const collectPowerRankingEntries = (bondEntries) => (Array.isArray(bondEntries) ? bondEntries : [])
  .map(entry => {
    const power = Number(entry?.detail?.power);
    return (entry && Number.isFinite(power) && power > 0) ? { ...entry, power: Math.round(power) } : null;
  })
  .filter(Boolean)
  .sort((a, b) => b.power - a.power || String(a.userName||'').localeCompare(String(b.userName||''), 'ja'));

// ランキングに出すモンスターの絵。記録にはIDだけが入っているので、同梱の絵を引いて使う。
// 画像を埋め込んでいた頃の古い記録は、そのimgUrlをそのまま使って表示できるようにしておく。
const rankingMonsterIdOf = (member) => {
  if (!member) return null;
  const recorded = member.baseId||member.monsterId||member.id;
  if (recorded && ALL_PLAYER_MONSTERS[recorded]) return recorded;
  // 古い記録は種類のIDを持たず名前しか無いことがあるので、名前からも引く
  return Object.keys(ALL_PLAYER_MONSTERS).find(id=>ALL_PLAYER_MONSTERS[id]?.name===member.name) || null;
};
// 編成の各モンスターに、そのプレイ時点の絆Lvを添える。
// bondLevel は記録にもとから入っているので、表示するだけで通信は増えない。
// マスモンでない(絆Lvを持たない)モンスターは何も出さない。
const rankingMemberLevel = (member) => {
  const level = Number(member?.bondLevel);
  return Number.isFinite(level) && level > 0 ? level : null;
};
const rankingMemberImage = (member) => {
  if (!member) return null;
  const base = ALL_PLAYER_MONSTERS[rankingMonsterIdOf(member)];
  return base?.iconUrl || member.imgUrl || null;
};

const splitRankingParty = (entry) => {
  if (!Array.isArray(entry?.party)) return {hero:null,allies:null};
  const members = entry.party.filter(Boolean);
  const roleHeroIndex = members.findIndex(member=>member?.role==='hero');
  if (roleHeroIndex >= 0) return {hero:members[roleHeroIndex],allies:members.filter((_,i)=>i!==roleHeroIndex && members[i]?.role!=='hero')};
  // 旧記録は個体IDを優先し、無ければ表示名一致の最初の1体だけを勇者として分離する。
  let heroIndex = entry?.heroMasuId != null ? members.findIndex(m=>m?.masuId!=null&&String(m.masuId)===String(entry.heroMasuId)) : -1;
  if (heroIndex < 0) heroIndex = members.findIndex(member=>member?.name===entry?.hero);
  if (heroIndex < 0) return {hero:null,allies:null};
  return {hero:members[heroIndex],allies:members.filter((_,i)=>i!==heroIndex)};
};

// ブリーダー教えカード使用時の専用演出(色・アイコン・掛け声)
// ==================== 攻撃1枚が生むヒット列(予測表示と実処理の共通の正本) ====================
// 与ダメージは getDmg(基礎ダメージ)のあと、勇者特性や固有技の連撃・全体連撃で複数のヒットになる。
// 以前は予測表示(getAttackPredictedDmg)と実処理(processTurn)が別々に同じ分岐を書いていて、
// 片方だけ直すと「予測と実際が違う」になっていた(docs/refactor/BATTLE_DAMAGE_MAP.md)。
// ここで 1 か所にまとめ、会心の決め方(乱数か確定か)だけを呼び出し側が渡す。
// 【順序を変えないこと】メイン → ザン特性 → 連斬 → 桜花連舞 → 緋桜連華 → 禁忌解錠(通常の後半) → 禁忌解錠(固有技)
//   → 二刀流(通常の後半) → 二刀流(固有技の10%×3) → ソードスキル(20%×2) → 永久追加連撃 → 全体連撃。
// 演出(専用モーションの再生・noAnim)がこの順序と skillName に依存している。
// 勇者モンに選んだときだけ効く「同時使用可能枚数+1」を持つ種。
// ハムの「連続攻撃」と剣士モッチーの「黒の剣士」は名前が違うだけで効果は同じなので、
// 種ごとに処理を書かず、この一覧と cardLimit の共通ルールへ乗せる。
// 1つのスロットへ何枚重ねられるか(60-app.jsx の slotMaxUses)も、この一覧を通す。
// 勇者モンにした本人のカードだけ複数枚まとめて使える(ただし固有技は山札に1枚しか無い)
const HERO_CARD_BONUS_MONSTER_IDS = Object.freeze(['Ham', 'KenshiMocchi']);
const heroCardBonusOf = (heroId) => (HERO_CARD_BONUS_MONSTER_IDS.includes(heroId) ? 1 : 0);
const ATTACK_COMBO_RULES = Object.freeze({
  zanHero: 0.3,                              // 勇者特性「連撃」: ザン勇者がザンで攻撃(通常・固有とも)
  zanUnique: 0.2,                            // 固有技「連斬」: 技の出自がザンなら誰が使っても(合体で引き継いだ場合も)
  eikiHero: Object.freeze([0.1, 0.1]),       // 勇者特性「桜花連舞」: エイキ勇者がエイキで攻撃(通常・固有とも)
  eikiHeroUnique: 0.3,                       // 桜花連舞: さらにエイキ自身の固有技なら追加
  eikiUnique: Object.freeze([0.15, 0.15]),   // 固有効果「緋桜連華」: 技の出自がエイキなら誰が使っても
  pandoraSplitNormal: 0.5,                   // 禁忌解錠: パンドラ勇者がパンドラで通常攻撃(atk/range_atk)すると 50%+50% に分ける
  pandoraUnique: 1.0,                        // 禁忌解錠: パンドラ自身の固有技は 100% の連撃(引き継いだ技には無い)
  kenshiSplitNormal: 0.5,                    // 二刀流: 剣士モッチー勇者が剣士モッチーで通常攻撃(atk/range_atk)すると 50%+50% に分ける
  kenshiHeroUnique: Object.freeze([0.1, 0.1, 0.1]), // 二刀流: さらに剣士モッチー自身の固有技なら 10% を3回追加
  kenshiUnique: Object.freeze([0.2, 0.2]),   // 固有効果「ソードスキル」: 技の出自が剣士モッチーなら誰が使っても
  kenshiExtraCombo: 0.1,                     // ソードスキルの連撃パワーが3充填されるたび、この率の連撃が1本ずつ永久に増える
  atonement: 0.2,                            // 贖罪(アーク・イブリースの固有技): メインの確定値の 20%。実処理では固有技の効果ブロック側で積む
});
// ソードスキルの「連撃パワー」が満タンになる数。ここに達するたびに永久10%連撃が1本増え、0へ戻る
const KENSHI_COMBO_POWER_MAX = 3;
// 固有技のオリジナル強化「連撃数」で増える連撃1本の率(元のダメージの10%)
const UNIQUE_BOOST_EXTRA_COMBO_RATE = 0.1;
// mainCanCrit:false は「メインヒットには会心が乗らない」種類(あつの挑発)。連撃・全体連撃の会心判定は変わらない
// ★heroId … 勇者モンのid。traitOwnerId … 特性の「持ち主」(タクティクスでは札を出した子、
//   既存5モードは勇者モンと同じ)。渡さなければ heroId と同じに倒れるので、今までの呼び出しは変わらない。
//   連撃系はここで分かれる(2026-09-22 ユーザー判断)。
//     ザンの連斬だけ traitOwnerId … 供モンでも本人が殴れば出る
//     エイキ・パンドラ・剣士モッチー … heroId。**勇者モンにしたからこそ強い**設定なので出さない
const buildAttackHits = ({ d, card, attackerId, heroId, traitOwnerId = heroId, comboDmgBonus = 0, critDmgBonus = 0, guaranteedCrit = false, rollCrit = () => false, globalComboRate = 0, mainCanCrit = true, kenshiExtraCombos = 0, comboFinalMultiplier = 1, swordSkill = true, hitRepeat = 1, exCombos = null, critDmgMult = 1, boostExtraCombos = 0 }) => {
  const hits = [];
  // ★critDmgMult … タクティクスのEX「堕天の烙印」の会心ダメージ(2026-10-02 ユーザー指示「乗算」)。足し算の補正のあとにかける
  const critMult = 1.5 + critDmgBonus;
  const critMultFinal = critMult * (critDmgMult > 0 ? critDmgMult : 1);
  const isUniqueOf = (id) => card.type === 'unique' && card.monId === id;
  const pandoraSplitNormal = heroId === 'Pandora' && attackerId === 'Pandora' && ['atk', 'range_atk'].includes(card.type);
  // 二刀流も禁忌解錠と同じ「通常攻撃を50%+50%へ分ける」形。固有技は分割しない(メイン100%のまま)
  const kenshiHero = heroId === 'KenshiMocchi' && attackerId === 'KenshiMocchi';
  const kenshiSplitNormal = kenshiHero && ['atk', 'range_atk'].includes(card.type);
  // 分割は、分割前の d を基準に 50% ずつへ分ける(先に半減した値を追撃の基準にすると 50%+25% になる)。
  // 二刀流は「合計は元のまま」が仕様なので、d が奇数のときの余り1をメインへ寄せる
  // (両方 floor にすると d=1001 が 500+500=1000 になり、1だけ減る)。
  // 禁忌解錠は公開済みの挙動をそのまま保つため、こちらは従来どおり両方 floor のまま。
  const mainBase = pandoraSplitNormal ? Math.floor(d * 0.5)
    : kenshiSplitNormal ? d - Math.floor(d * 0.5)
    : d;
  const mainCrit = mainCanCrit && (guaranteedCrit || rollCrit());
  hits.push({ kind: 'main', crit: mainCrit, dmg: mainCrit ? Math.floor(mainBase * critMultFinal) : mainBase, skillName: null, noAnim: false });
  // 連撃は元ダメージ d を基準にし、会心はメインとは独立に判定する(メインの会心を二重に乗せない)
  const combo = (rate, skillName = '連撃', noAnim = false) => {
    const base = Math.floor(d * rate);
    if (base <= 0) return;
    const crit = guaranteedCrit || rollCrit();
    const beforeSoulFinal = crit ? Math.floor(base * critMultFinal) : base;
    const safeComboFinalMultiplier = Math.max(0, Number(comboFinalMultiplier) || 0);
    hits.push({ kind: 'combo', crit, dmg: Math.floor(beforeSoulFinal * safeComboFinalMultiplier), skillName, noAnim });
  };
  if (traitOwnerId === 'Zan' && attackerId === 'Zan') combo(ATTACK_COMBO_RULES.zanHero + comboDmgBonus);
  if (isUniqueOf('Zan')) combo(ATTACK_COMBO_RULES.zanUnique + comboDmgBonus);
  if (heroId === 'Eiki' && attackerId === 'Eiki') {
    for (const rate of ATTACK_COMBO_RULES.eikiHero) combo(rate + comboDmgBonus);
    if (isUniqueOf('Eiki')) combo(ATTACK_COMBO_RULES.eikiHeroUnique + comboDmgBonus);
  }
  if (isUniqueOf('Eiki')) for (const rate of ATTACK_COMBO_RULES.eikiUnique) combo(rate + comboDmgBonus);
  if (pandoraSplitNormal) combo(ATTACK_COMBO_RULES.pandoraSplitNormal + comboDmgBonus, '連撃', true);
  if (heroId === 'Pandora' && attackerId === 'Pandora' && isUniqueOf('Pandora')) combo(ATTACK_COMBO_RULES.pandoraUnique + comboDmgBonus, '連撃', true);
  // 勇者特性「黒の剣士」(旧名「二刀流」): 通常攻撃のもう半分と、自身の固有技のときの10%×3
  if (kenshiSplitNormal) combo(ATTACK_COMBO_RULES.kenshiSplitNormal + comboDmgBonus);
  if (kenshiHero && isUniqueOf('KenshiMocchi')) for (const rate of ATTACK_COMBO_RULES.kenshiHeroUnique) combo(rate + comboDmgBonus);
  // 固有効果「ソードスキル」: 技の出自が剣士モッチーなら誰が使っても(合体で引き継いだ場合も)
  // ★swordSkill:false … タクティクスのEX「ソード・コンバージョン」で片手盾の剣士モッチーが使ったとき。
  //   固有技そのものは使えるが、ソードスキルの連撃は出ない(ほかのモードは渡さないので常に true)
  if (swordSkill && isUniqueOf('KenshiMocchi')) for (const rate of ATTACK_COMBO_RULES.kenshiUnique) combo(rate + comboDmgBonus);
  // ソードスキルの連撃パワーが3充填されるたびに1本ずつ増える永久連撃。
  // 本数に上限は設けない。率にも連撃ダメージ補正(comboDmgBonus)が乗る
  if (attackerId === 'KenshiMocchi') {
    for (let i = 0; i < kenshiExtraCombos; i++) combo(ATTACK_COMBO_RULES.kenshiExtraCombo + comboDmgBonus);
  }
  // ★boostExtraCombos … 固有技のオリジナル強化「連撃数」(2026-11-07 社長)。連撃を持つ技に、元のダメージの10%の連撃を本数ぶん足す。
  //   10%はどの技も同じ(連撃ダメージ補正 comboDmgBonus は足さない)。最終の倍率(連撃強化・連撃ダメージ)は combo が掛ける
  if (card.type === 'unique') {
    const n = Math.max(0, Math.min(10, Math.floor(Number(boostExtraCombos) || 0)));
    for (let i = 0; i < n; i++) combo(UNIQUE_BOOST_EXTRA_COMBO_RATE);
  }
  // ★exCombos … タクティクスのEX「スイーツパラダイス」(2026-09-29 ユーザー指示「連撃30%×4」)。
  //   使ったターンのその子の攻撃へ { rate } の連撃を count 回足す。連撃ダメージ補正も乗る。
  //   4本ぶん専用モーションを繰り返すと長くなるので、数字だけを続けて出す(noAnim)。ほかのモードは渡さないので常に null
  //   2026-10-03: 配列でも渡せる(自分のEXの連撃と、スネグーラチカのプレゼントの連撃を別々に重ねる)
  for (const ec of (Array.isArray(exCombos) ? exCombos : [exCombos])) {
    if (ec && ec.count > 0 && ec.rate > 0) {
      for (let i = 0; i < ec.count; i++) combo(ec.rate + comboDmgBonus, ec.label || 'スイーツパラダイス', true);
    }
  }
  if (globalComboRate > 0) combo(globalComboRate, '全体連撃', true); // きき由来の全体連撃は全モンスター共通の別ヒット
  // ★hitRepeat … タクティクスのEX「ソード・コンバージョン」の二刀流(2026-09-25 ユーザー指示)。
  //   **連撃ぶんだけ**がもう1回ぶん入る。メインヒットは1回のまま(2026-09-25 ユーザー指示
  //   「二刀流はメインダメじゃなくて、連撃分のみね」)。
  //   2回目は同じ値のまま連撃として足す(演出は1セットだけにするので noAnim)。ほかのモードは渡さないので常に1
  const repeat = Math.max(1, Math.floor(Number(hitRepeat) || 1));
  if (repeat > 1) {
    const combos = hits.filter(h => h.kind === 'combo');
    for (let r = 1; r < repeat; r += 1) {
      combos.forEach(h => hits.push({ kind: 'combo', crit: h.crit, dmg: h.dmg, skillName: '二刀流', noAnim: true }));
    }
  }
  return hits;
};
// そのカードを使ったあと、同じターンの次のカードが攻撃を始める敵の距離。距離撃(range_atk)は敵を指定の距離へ動かすので、
// あとのカードは動かしたあとの距離で計算する。実処理(processTurn)と予測(previewLocalBoosts・aiCopyPredictedDmg)が同じここを通る
const attackDistanceAfterCard = (card, dist) => (card && card.type === 'range_atk' && card.rangeIdx != null ? card.rangeIdx : dist);
// かたよりのない混ぜ方(フィッシャー・イェーツ)。元の配列は変えず、混ぜた写しを返す。山札を作るとき・捨て札を山札へ戻すときに使う。
// sort(()=>Math.random()-0.5) は並びにかたよりが出る(元の並びに近い順が出やすい)ので使わない(2026-11-11 バトルの監査)
const shuffledCopy = (list, random = Math.random) => {
  const out = Array.isArray(list) ? [...list] : [];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};
// 敵を倒した瞬間の「このWAVEに与えたダメージ」。live は、ターンの途中で足したぶんまで入った「いまの値」(今回の一撃も足し済み)。
// stale はターンの始めの値(state)、lastBlow は今回の一撃。ふつうは live をそのまま使う。
// live が「ターンの始め＋今回の一撃」より小さいことは無いはずだが、もしそうなら前の数え方(stale+lastBlow)を下回らないようにする
const waveDamageAtDefeat = (live, stale, lastBlow) => {
  const legacy = (Number(stale) || 0) + (Number(lastBlow) || 0);
  const now = Number(live);
  return Number.isFinite(now) ? Math.max(now, legacy) : legacy;
};
const waveDistDamageAtDefeat = (live, stale, lastBlow) => [0, 1, 2, 3].map(i => {
  const legacy = (Number(stale?.[i]) || 0) + (Number(lastBlow?.[i]) || 0);
  const now = Number(live?.[i]);
  return Number.isFinite(now) ? Math.max(now, legacy) : legacy;
});
// 贖罪の追撃(アーク・イブリースの固有技)。メインヒットの確定値を基準にし、会心は乗せない
const attackAtonementDmg = (card, mainDmg, comboFinalMultiplier = 1) => {
  if (!(card.type === 'unique' && (card.monId === 'Ark' || card.monId === 'Iblis' || card.monId === 'Floriel'))) return 0;
  const base = Math.floor(mainDmg * ATTACK_COMBO_RULES.atonement);
  return Math.floor(base * Math.max(0, Number(comboFinalMultiplier) || 0));
};


// アシストカードを使ったときのカットイン(2026-09-29 ユーザー選択「助手のカットイン」)の色。c1 明 / c2 濃 / motif 模様
// (motif は 24-battle-fx.jsx の TACTICS_EX_CUTIN_THEME と同じ shield / flame / rise / blade)
const TEACHING_FX_STYLE = {
  oryo:    { icon:"🌸", label:"闘気上昇!",   text:"text-red-300",     ring:"border-red-300",     rgb:"239,68,68",  c1:'#fecaca', c2:'#ef4444', motif:'flame' },
  dra:     { icon:"🐉", label:"鉄壁化!",     text:"text-emerald-300", ring:"border-emerald-300", rgb:"16,185,129", c1:'#a7f3d0', c2:'#10b981', motif:'shield' },
  cadmium: { icon:"🧪", label:"計算完了!",   text:"text-cyan-300",    ring:"border-cyan-300",    rgb:"6,182,212",  c1:'#a5f3fc', c2:'#06b6d4', motif:'rise' },
  mua:     { icon:"💖", label:"祝福!",       text:"text-pink-300",    ring:"border-pink-300",    rgb:"236,72,153", c1:'#fbcfe8', c2:'#ec4899', motif:'rise' },
  atsu:    { icon:"🔥", label:"挑発!",       text:"text-orange-300",  ring:"border-orange-300",  rgb:"234,88,12",  c1:'#fed7aa', c2:'#ea580c', motif:'flame' },
  myaru:   { icon:"🐈", label:"怪薬投与!",   text:"text-purple-300",  ring:"border-purple-300",  rgb:"168,85,247", c1:'#e9d5ff', c2:'#a855f7', motif:'rise' },
  kiki:    { icon:"📣", label:"全力応援!",   text:"text-sky-300",     ring:"border-sky-300",     rgb:"56,189,248", c1:'#bae6fd', c2:'#38bdf8', motif:'blade' },
  momosuke:{ icon:"🍑", label:"ひとりじめ!", text:"text-pink-300",    ring:"border-pink-300",    rgb:"244,114,182", c1:'#fbcfe8', c2:'#f472b6', motif:'rise' },
  kyuko:   { icon:"🎼", label:"譜面どおり!", text:"text-pink-300",    ring:"border-pink-300",    rgb:"244,114,182", c1:'#fbcfe8', c2:'#f472b6', motif:'shield' },
  poltz:   { icon:"🍱", label:"弁当を構える!", text:"text-lime-300",    ring:"border-lime-300",    rgb:"163,230,53", c1:'#d9f99d', c2:'#84cc16', motif:'rise' },
  // メロソ(回復＋ガード)。2026-09-29 まで演出が無かった
  meloso:  { icon:"🔍", label:"解析完了!",   text:"text-teal-300",    ring:"border-teal-300",    rgb:"20,184,166", c1:'#99f6e4', c2:'#14b8a6', motif:'shield' },
  // ソラシド(AIコピー)。2026-10-28 社長「アシカを使ったときの演出がソラシドはない」で足した(きゅうこは上の kyuko で出ている)
  sorashido:{ icon:"🤖", label:"自動化!",     text:"text-emerald-300", ring:"border-emerald-300", rgb:"52,211,153", c1:'#a7f3d0', c2:'#34d399', motif:'rise' },
};

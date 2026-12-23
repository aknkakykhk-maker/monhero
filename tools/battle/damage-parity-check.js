const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 与ダメージの「予測表示」と「実処理」が同じヒット列(同じ合計)になることを、乱数を固定して確かめる。
//
//   node tools/battle/damage-parity-check.js
//
// 【なぜ要るか】
// 予測(getAttackPredictedDmg)と実処理(processTurn の攻撃ブロック)は、勇者特性・固有技の連撃・全体連撃を
// 別々に書いている(docs/refactor/BATTLE_DAMAGE_MAP.md)。片方だけ直すと「予測と実際が違う」になる。
// 一本化(STEP 5)の前後で等価であることを固定するため、本体から両方を切り出し、同じ入力で回して比べる。
//
// 【見かた】
// ・会心の乱数は Math.random を差し替えて固定する(会心なし / 確定会心)。予測は乱数会心を乗せない仕様なので、
//   「会心なし」と「guaranteedCrit」の2通りで一致すればよい
// ・贖罪の追撃(アーク・イブリースの固有技)は実処理側では固有技の効果ブロックの中にあり、ここでは切り出さない。
//   予測側の floor(mainDmg×0.2) を差し引いて比べる
const fs = require('fs');
const path = require('path');
const { GAME_SYSTEM, loadDyeModule } = require(path.join(TOOLS_DIR, 'harness'));
// 魂格(masu)の攻撃プロフィールは、予測・実処理の両方が使うようになった。
// 本体から切り出した関数へ本物を渡す(ここで作るモンスターは masuId を持たないので
// getMasuMon は呼ばれず、魂格なし=素の値で比べることになる)
const { soulTraitAttackProfile, attackBoostProfile } = loadDyeModule();
// 2026-11-07: 固有技のオリジナル強化(会心率・会心ダメージ・連撃ダメージ・連撃数)も予測と実処理の両方へ乗る。
//   強化ありの組み合わせだけ、攻撃した子を masuId 付きにして、ここで決めた個体を返す
let currentMasu = null;
const getMasuMon = () => currentMasu;

const source = fs.readFileSync(GAME_SYSTEM, 'utf8');
let failed = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const slice = (from, to, fromIndex = 0) => {
  const i = source.indexOf(from, fromIndex); if (i < 0) throw new Error(`見つからない: ${from}`);
  const j = source.indexOf(to, i); if (j < 0) throw new Error(`見つからない: ${to}`);
  return { text: source.slice(i, j), start: i, end: j };
};

// --- 予測: useCallback の中の関数だけを取り出す ---
// 終わりの目印は依存の並びの頭だけ(後ろに runMode などが足されても切り出せるように。2026-11-07 runMode が足されて切り出せなくなった)
const pred = slice('const getAttackPredictedDmg = useCallback(', ', [mainHero, turnBuffs, permaBuffs, enemyIntent');
const predictedArrow = pred.text.slice('const getAttackPredictedDmg = useCallback('.length);
// 予測が掛けるアシストカードの効果の倍率。下の比べは effMul=1 の実処理と突き合わせるので1倍(極限の倍率は battle-effects-as-written-check.js が見る)
globalThis.cardEffectMultiplier = () => 1;
// 運命のコイン・運命の輪(ゴースト・スプーキー)で積んだ「この子の連撃+10%」も、予測と実処理へ同じ本数が渡る。
// 決めごと(withFateCombo ほか)は本体から取り出して、両方へ同じものを入れる
const fateSrc = slice('// ==== 固有技「運命のコイン」', '// ★タクティクスバトルは敵の並びが別').text;
const fate = Function(`${fateSrc}\nreturn { withFateCombo };`)();
// 2026-10-08 からの黒音符(クロミー)の連撃など、あとから攻撃の式へ足された決めごと。足す関数は本体の本物を取り出し、
// 効果の段階は「誰も貯めていない」中立の値で、予測・実処理・あつの挑発の3つへ同じものを入れる(比べる中身は変わらない)
const laterSrc = (source.match(/const withBlackNoteCombo = \(exCombos, combo(, extra = null)?\) => \{[\s\S]*?\n\};/) || [''])[0]
  + '\nconst blackNoteEffectAt = () => ({ combo: null });'
  // 2026-10-22 イルミネ・ドリーミィの楔の連撃(楔0・イルミネの固有技でなければ何も足さない)
  + '\nconst kusabiCombosAt = () => [];'
  + '\nconst gainKusabi = () => {};'
  // 2026-10-27 キュービ・オリヒメ(九尾四相・天河の契り・狐火・星合)。持っていなければ倍率1・連撃なし
  + '\nconst kyubiAttackAt = () => ({ dmgMult: 1, critAdd: 0, combo: null, foxCombo: null });'
  + '\nconst orihimeDmgMultAt = () => 1;'
  + '\nconst hoshiaiComboAt = () => null;'
  + '\nconst gainKyubiCard = () => {};'
  + '\nconst noteOrihimeCard = () => {};'
  // 2026-11-07 えるびんの見守り③「一閃の構え」(そのターンの固有技は必ず会心)。見守りが無ければ効かない
  + '\nconst erubinIsshenOn = () => false;'
  + '\nconst erubinIsshenCritDmg = () => 0;'
  // タクティクス専用(ほかのモードでは何もしない)
  + '\nconst aquaStackFromCard = () => null;'
  + '\nconst fireTacticsExCross = () => null;'
  // 2026-12-18 #10179 フロリエルの花の剣(タクティクスだけ。ほかのモードでは本体も null)
  + '\nconst rondo = null;';
// 共通の正本(buildAttackHits / attackAtonementDmg)も本体から取り出す
const rules = slice('const ATTACK_COMBO_RULES = Object.freeze({', '\n// 贖罪の追撃(アーク・イブリースの固有技)');
// attackAtonementDmg は1行から複数行の関数になったので、閉じの「};」まで取り出す
const atoneStart = source.indexOf('const attackAtonementDmg =');
const atone = source.slice(atoneStart, source.indexOf('\n};', atoneStart) + 3);
const shared = Function(`${rules.text}\n${atone}\nreturn { buildAttackHits, attackAtonementDmg, ATTACK_COMBO_RULES };`)();
// 2026-09-22: タクティクスの「その子だけに効く」会心確定を見るようになったので、
// 本体から切り出して渡す(既存5モードは bySlot が空なので false に倒れる)
const slotFlagSrc = slice('const tacticsSlotFlag = (bySlot, slotIndex, key) =>', '\n');
const tacticsSlotFlag = Function(`${slotFlagSrc.text}\nreturn tacticsSlotFlag;`)();
// 2026-09-22: 勇者特性の持ち主を traitOwnerOf が決めるようになった(ザンの連斬だけが見る)。
// この検査が見るのは**既存5モードのぶん**なので、持ち主は勇者モンで固定する。
// タクティクスで「札を出した子」になることは tools/mode/tactics-enemy-actions-check.js が見る
const traitOwnerOfFor = (mainHero) => () => (mainHero && mainHero.id) || null;
const makePredicted = (mainHero, getPermaBuff, getTurnBuff) => Function('mainHero', 'getPermaBuff', 'getTurnBuff', 'Math', 'buildAttackHits', 'attackAtonementDmg', 'soulTraitAttackProfile', 'getMasuMon', 'tacticsSlotFlag', 'traitOwnerOf', 'attackBoostProfile', `${fateSrc}\n${laterSrc}\nconst tacticsExEffectAt = () => null; const tacticsExStyleAt = () => null; const tacticsExCombosAt = () => null; const tacticsCritFixedNow = () => false; /* 完全回避・乱心の会心確定はタクティクスだけ */ const tacticsExMultiBuffNow = () => ({ dmg:1, taken:1, critRate:1, critDmg:1, distMult:0 }); const TACTICS_EX_DUAL_HIT_REPEAT = 2; // タクティクスのEX(片手盾・二刀流・スイーツパラダイス)は既存5モードでは効かない\nreturn (${predictedArrow});`)(mainHero, getPermaBuff, getTurnBuff, Math, shared.buildAttackHits, shared.attackAtonementDmg, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor(mainHero), attackBoostProfile);

// --- 実処理: processTurn の攻撃ブロック(会心判定 〜 全体連撃)を取り出す ---
// ★AIコピーの札はダメージの倍率に copyDmgScale を掛けて渡す(2026-10-27 #4140)。閉じかっこまでは見ない
const anchor = source.indexOf("const d=getDmg(card,slotIdx,activeMon,localOryoAdd,localDmgModAdd,halved,attackStartDist,fateDmgMult");
if (anchor < 0) throw new Error('processTurn の攻撃ブロックが見つからない');
const act = slice("const soulAttack=attackBoostProfile(activeMon?.masuId?getMasuMon(activeMon.masuId):null,card,slotIdx);", 'if (rangeMoveTarget!=null)', anchor);
// 2026-10-21(#3309)からハムのカウンターの演出(await で演出を待つ1行)がこの区間に入った。ダメージには関わらず、
// 同期の Function では await を書けないので、取り出した写しからだけ外す(本体は変えない)
const HAM_COUNTER_FX_LINE = /\{ const crossFx=fireTacticsExCross\(slotIdx\); if\(crossFx\) await playHamCounterFx\(crossFx,slotIdx,activeMon\); \}/;
check('ハムのカウンターの演出の1行を写しから外せる(書き方が変わったらここを直す)', !act.text.includes('await ') || HAM_COUNTER_FX_LINE.test(act.text));
act.text = act.text.replace(HAM_COUNTER_FX_LINE, '');
const makeActual = (rng) => Function('d', 'card', 'activeMon', 'mainHero', 'getPermaBuff', 'getTurnBuff', 'localGlobalComboAdd', 'slotIdx', 'Math', 'buildAttackHits', 'soulTraitAttackProfile', 'getMasuMon', 'tacticsSlotFlag', 'traitOwnerOf', 'attackBoostProfile', `
  let totalDmg = 0, hasCrit = false; const attackHits = [];
  const halved = false; // 「同じ子の2枚目」ではない(パンドラの箱の悪魔側が見る値)
  ${fateSrc}
  ${laterSrc}
  const livePermaBuff = getPermaBuff; // ターン途中の永続バフ(ref)。ここでは同じ値
  const tacticsExEffectAt = () => null; const tacticsExStyleAt = () => null; const tacticsExCombosAt = () => null; const tacticsCritFixedNow = () => false; /* 完全回避・乱心の会心確定はタクティクスだけ */ const tacticsExMultiBuffNow = () => ({ dmg:1, taken:1, critRate:1, critDmg:1, distMult:0 }); const TACTICS_EX_DUAL_HIT_REPEAT = 2; // タクティクスのEX(片手盾・二刀流・スイーツパラダイス)は既存5モードでは効かない
  ${act.text}
  return { totalDmg, attackHits, hasCrit };
`)
  .bind(null);
const mathWith = (random) => Object.assign(Object.create(Math), { random, floor: Math.floor, max: Math.max, min: Math.min });

check('予測と実処理の両方が共通の buildAttackHits を使っている', predictedArrow.includes('buildAttackHits(') && act.text.includes('buildAttackHits('));

const heroes = ['Zan', 'Eiki', 'Pandora', 'KenshiMocchi', 'Ark', 'Golem'];
const uniqueOwners = ['Zan', 'Eiki', 'Pandora', 'KenshiMocchi', 'Ark', 'Iblis', 'Suezo'];
const cards = [{ type: 'atk' }, { type: 'range_atk', rangeIdx: 1 }, ...uniqueOwners.map(id => ({ type: 'unique', monId: id }))];
let cases = 0; const mismatches = [];
for (const heroId of heroes) for (const attackerId of [heroId, 'Suezo']) for (const card of cards)
  for (const d of [100, 333]) for (const combo of [0, 0.05]) for (const global of [0, 0.1]) for (const localGlobal of [0, 0.03])
    for (const critMode of ['none', 'guaranteed']) for (const extra of [0, 2]) {
      // 剣士モッチーの永久追加連撃(ソードスキルで増える本数)も、予測と実処理の両方へ同じ数が
      // 渡っていなければならない。0本と2本の両方を回す(組み合わせは extra で分ける)
      const perma = { comboDmgPct: combo, globalComboDmgPct: global, critDmgPct: 0.1, critRatePct: 0, kenshiExtraCombo: extra,
        // 運命のコイン・運命の輪の「この子の連撃+10%」(枠1の子に extra 個積んだ)。予測も実処理も枠1で呼ぶ
        fateStacks: extra > 0 ? { bySlot: { 1: { combo: extra } } } : null };
      const turn = { guaranteedCrit: critMode === 'guaranteed' };
      const getPermaBuff = (k, def = 0) => (k in perma ? perma[k] : def);
      const getTurnBuff = (k, def) => (k in turn ? turn[k] : def);
      const mainHero = { id: heroId }; const mon = { id: attackerId };
      const predicted = makePredicted(mainHero, getPermaBuff, getTurnBuff)(card, mon, d, localGlobal, 1);
      const M = mathWith(() => 1); // 乱数会心は起きない(guaranteedCrit だけが会心)
      const actual = makeActual()(d, card, mon, mainHero, getPermaBuff, getTurnBuff, localGlobal, 1, M, shared.buildAttackHits, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor(mainHero), attackBoostProfile);
      // 贖罪の追撃は予測にだけ入っている(実処理では固有技の効果ブロック側)
      const atonement = card.type === 'unique' && (card.monId === 'Ark' || card.monId === 'Iblis')
        ? Math.floor((() => { const split = heroId === 'Pandora' && attackerId === 'Pandora' && ['atk', 'range_atk'].includes(card.type); const mb = split ? Math.floor(d * 0.5) : d; return turn.guaranteedCrit ? Math.floor(mb * 1.6) : mb; })() * 0.2)
        : 0;
      cases++;
      if (predicted - atonement !== actual.totalDmg) mismatches.push(`${heroId}/${attackerId}/${card.type}${card.monId ? ':' + card.monId : ''} d=${d} combo=${combo} global=${global}+${localGlobal} ${critMode}: 予測${predicted - atonement} ≠ 実${actual.totalDmg}`);
    }
check(`乱数を固定すると予測と実処理の合計が一致する(${cases} 通り)`, mismatches.length === 0, mismatches.slice(0, 5).join(' / '));

// --- 固有技のオリジナル強化(2026-11-07): 会心率・会心ダメージ・連撃ダメージ・連撃数を積んだ個体でも、予測と実処理が一致する ---
//   威力・〇〇特攻は getDmg(予測と実処理が同じ関数を呼ぶ)の中で掛かるので、ここでは d に入った後の部分を比べる。
//   贖罪の追撃(アーク・イブリース)は実処理では別ブロックなので、この組み合わせからは外す(同じ倍率を渡していることは下で文字で見る)
{
  const boosted = { critDamage: 300, critRate: 200, comboDamage: 500, comboCount: 2 };
  let bcases = 0; const bmis = []; let grew = false;
  for (const heroId of heroes) for (const ownerId of ['Zan', 'Eiki', 'KenshiMocchi', 'Ghost', 'Golem']) for (const d of [100, 333])
    for (const critMode of ['none', 'guaranteed']) for (const withBoost of [false, true]) {
      const card = { type: 'unique', monId: ownerId };
      const perma = { comboDmgPct: 0.03, globalComboDmgPct: 0.05, critDmgPct: 0.1, critRatePct: 0, kenshiExtraCombo: 1, fateStacks: null };
      const turn = { guaranteedCrit: critMode === 'guaranteed' };
      const getPermaBuff = (k, def = 0) => (k in perma ? perma[k] : def);
      const getTurnBuff = (k, def) => (k in turn ? turn[k] : def);
      const mainHero = { id: heroId }; const mon = { id: 'Suezo', masuId: 'm1' };
      currentMasu = withBoost ? { id: 'm1', baseId: 'Suezo', uniqueSkillLevels: { own: 8 }, uniqueSkillBoosts: { own: boosted } } : null;
      const predicted = makePredicted(mainHero, getPermaBuff, getTurnBuff)(card, mon, d, 0, 1);
      const actual = makeActual()(d, card, mon, mainHero, getPermaBuff, getTurnBuff, 0, 1, mathWith(() => 1), shared.buildAttackHits, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor(mainHero), attackBoostProfile);
      bcases++;
      if (predicted !== actual.totalDmg) bmis.push(`${heroId}/${ownerId} d=${d} ${critMode} 強化${withBoost ? 'あり' : 'なし'}: 予測${predicted} ≠ 実${actual.totalDmg}`);
      if (withBoost && ownerId === 'Zan' && d === 333 && critMode === 'none') {
        currentMasu = null;
        const plain = makePredicted(mainHero, getPermaBuff, getTurnBuff)(card, mon, d, 0, 1);
        grew = grew || predicted > plain;
      }
    }
  currentMasu = null;
  check(`オリジナル強化ありでも、乱数を固定すると予測と実処理の合計が一致する(${bcases} 通り)`, bmis.length === 0, bmis.slice(0, 5).join(' / '));
  check('オリジナル強化(連撃数・連撃ダメージ)を積むと予測の合計が増える', grew);
  check('贖罪の追撃も、予測と実処理が同じ連撃の最終倍率(オリジナル強化の連撃ダメージ込み)を渡す',
    predictedArrow.includes('attackAtonementDmg(card, hits[0].dmg, soulAttack.comboFinalMultiplier)')
    && source.includes('const comboAmt=attackAtonementDmg(card, finalD, soulAttack.comboFinalMultiplier);'));
  check('威力・〇〇特攻は getDmg の中で掛かる(予測も実処理も getDmg を通る)',
    source.includes('const soulAttack=attackBoostProfile(mon?.masuId?getMasuMon(mon.masuId):null,card,slotIdx,uniqueBoostCtxFor(mon,slotIdx,attackStartDist));')
    && /\*distBonusMult\*soulAttack\.damageMultiplier;/.test(source));
}

// ヒット列の順序(メイン → 連撃 → 全体連撃)と本数の代表例
{
  const perma = { comboDmgPct: 0, globalComboDmgPct: 0.1, critDmgPct: 0, critRatePct: 0 };
  const getPermaBuff = (k, def = 0) => (k in perma ? perma[k] : def); const getTurnBuff = (k, def) => def;
  const hits = makeActual()(100, { type: 'unique', monId: 'Eiki' }, { id: 'Eiki' }, { id: 'Eiki' }, getPermaBuff, getTurnBuff, 0, 1, mathWith(() => 1), shared.buildAttackHits, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor({ id: 'Eiki' }), attackBoostProfile).attackHits;
  const names = hits.map(h => h.skillName || 'main').join(',');
  check('エイキ勇者の固有技: メイン → 桜花連舞×2 → +30% → 緋桜連華×2 → 全体連撃 の順と本数', hits.length === 7 && hits[0].dmg === 100, names);
}


// --- あつの挑発(stun_atsu): メインに会心が乗らない以外は同じヒット列 ---
// processTurn のバフ・デバフ側ブロックを取り出し、通常攻撃と同じ buildAttackHits(mainCanCrit:false)を通していることと、
// 乱数を固定したときの合計が「予測の合計」と一致すること(確定会心のときだけ、メイン分の会心差が出る)を確かめる。
{
  const stun = slice("const stunMon=slots[slotIdx];", "else if (card.subType==='buff_myaru')");
  check('あつの挑発も buildAttackHits を通し、メインの会心だけ無し(mainCanCrit:false)にしている',
    stun.text.includes('buildAttackHits({') && stun.text.includes('mainCanCrit:false') && !stun.text.includes('stunComboRates'));
  check('予測表示も同じ条件でメインの会心を外している', predictedArrow.includes("mainCanCrit:card.subType!=='stun_atsu'"));
  // 切り出した範囲は else-if ブロックの閉じ } で終わるので、その 1 文字だけ落として関数本体にする
  const makeStun = () => Function('d0', 'card', 'stunMon0', 'mainHero', 'getPermaBuff', 'getTurnBuff', 'localGlobalComboAdd', 'slotIdx', 'Math', 'buildAttackHits', 'soulTraitAttackProfile', 'getMasuMon', 'tacticsSlotFlag', 'traitOwnerOf', `
    let totalDmg = 0, hasCrit = false, attackCount = 0; const attackHits = [];
    const slots = { [slotIdx]: stunMon0 }; const effMul = 1; const localOryoAdd = 0, localDmgModAdd = 0;
    const copyDmgScale = 1; // AIコピーの札だけ縮める倍率(ふつうの札は1倍)
    const getDmg = () => d0; const setImmediateTurnBuff = () => {};
    const onOwnAttackLanded = () => {}, actorName = () => ''; // 当たったときの処理(黒音符・楔など)は、ここではダメージに関わらない
    const attackDistance = 0; // あつの挑発も、その時点の距離を getDmg へ渡すようになった(2026-11-11)。ここの getDmg は固定値なので何でもよい
    const tacticsExStyleAt = () => null; const TACTICS_EX_DUAL_HIT_REPEAT = 1; // 二刀流のくり返しはタクティクスのEXだけ
    ${fateSrc}
    ${laterSrc}
    const livePermaBuff = getPermaBuff;
    const tacticsExCombosAt = () => null; const tacticsCritFixedNow = () => false; /* 完全回避・乱心の会心確定はタクティクスだけ */ const tacticsExMultiBuffNow = () => ({ dmg:1, taken:1, critRate:1, critDmg:1, distMult:0 }); // スイーツパラダイス(タクティクスのEX)は既存5モードでは効かない
    ${stun.text.replace(/\}\s*$/, '')}
    return { totalDmg, attackHits, hasCrit, attackCount };
  `);
  let stunCases = 0; const stunMismatches = [];
  const stunCard = { type: 'debuff', subType: 'stun_atsu', baseValue: 1.5 };
  for (const heroId of heroes) for (const attackerId of [heroId, 'Suezo'])
    for (const d of [100, 333]) for (const combo of [0, 0.05]) for (const global of [0, 0.1]) for (const localGlobal of [0, 0.03])
      for (const critMode of ['none', 'guaranteed']) for (const extra of [0, 2]) {
        // あつの挑発でも、剣士モッチーの永久追加連撃の本数は予測と実処理へ同じ数が渡る
        const perma = { comboDmgPct: combo, globalComboDmgPct: global, critDmgPct: 0.1, critRatePct: 0, kenshiExtraCombo: extra,
        // 運命のコイン・運命の輪の「この子の連撃+10%」(枠1の子に extra 個積んだ)。予測も実処理も枠1で呼ぶ
        fateStacks: extra > 0 ? { bySlot: { 1: { combo: extra } } } : null };
        const turn = { guaranteedCrit: critMode === 'guaranteed' };
        const getPermaBuff = (k, def = 0) => (k in perma ? perma[k] : def);
        const getTurnBuff = (k, def) => (k in turn ? turn[k] : def);
        const mainHero = { id: heroId }; const mon = { id: attackerId };
        const actual = makeStun()(d, stunCard, mon, mainHero, getPermaBuff, getTurnBuff, localGlobal, 1, mathWith(() => 1), shared.buildAttackHits, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor(mainHero));
        const predicted = makePredicted(mainHero, getPermaBuff, getTurnBuff)(stunCard, mon, d, localGlobal, 1);
        // 予測側も mainCanCrit:false を渡すので、確定会心のときもメインには会心が乗らず、実処理と完全に一致する
        const knownGap = 0;
        // 実処理・予測と同じ引数で呼ぶ。永久追加連撃の本数(kenshiExtraCombos)を渡し忘れると、
        // ここだけ剣士モッチーの追撃が抜けて「実と予測は合っているのに直接だけ足りない」になる
        const direct = shared.buildAttackHits({ d, card: stunCard, attackerId, heroId, comboDmgBonus: combo, critDmgBonus: 0.1, guaranteedCrit: turn.guaranteedCrit, rollCrit: () => false, globalComboRate: global + localGlobal, mainCanCrit: false, kenshiExtraCombos: extra, exCombos: fate.withFateCombo(null, perma.fateStacks, 1) });
        stunCases++;
        if (actual.totalDmg !== predicted - knownGap || actual.totalDmg !== direct.reduce((s, h) => s + h.dmg, 0)
          || actual.attackHits[0].isCrit !== false || actual.attackCount !== 1)
          stunMismatches.push(`${heroId}/${attackerId} d=${d} combo=${combo} global=${global}+${localGlobal} ${critMode}: 実${actual.totalDmg} 予測${predicted} 直接${direct.reduce((s, h) => s + h.dmg, 0)}`);
      }
  check(`あつの挑発: 乱数を固定すると実処理の合計が予測と一致し、メインは会心なし(${stunCases} 通り)`, stunMismatches.length === 0, stunMismatches.slice(0, 5).join(' / '));
  const perma = { comboDmgPct: 0, globalComboDmgPct: 0.1, critDmgPct: 0, critRatePct: 0 };
  const getPermaBuff = (k, def = 0) => (k in perma ? perma[k] : def);
  const zan = makeStun()(100, stunCard, { id: 'Zan' }, { id: 'Zan' }, getPermaBuff, (k, def) => def, 0, 1, mathWith(() => 1), shared.buildAttackHits, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor({ id: 'Zan' })).attackHits;
  check('あつの挑発(ザン勇者): メイン → 連撃 30% → 全体連撃(noAnim)の順で 3 ヒット',
    zan.length === 3 && zan[0].dmg === 100 && zan[1].skillName === '連撃' && zan[1].dmg === 30 && zan[2].skillName === '全体連撃' && zan[2].dmg === 10 && zan[2].noAnim === true);
  const eiki = makeStun()(100, stunCard, { id: 'Eiki' }, { id: 'Eiki' }, getPermaBuff, (k, def) => def, 0, 1, mathWith(() => 1), shared.buildAttackHits, soulTraitAttackProfile, getMasuMon, tacticsSlotFlag, traitOwnerOfFor({ id: 'Eiki' })).attackHits;
  check('あつの挑発(エイキ勇者): メイン → 連撃 10%×2 → 全体連撃の 4 ヒット(固有技ぶんの 30% は付かない)',
    eiki.length === 4 && eiki[1].dmg === 10 && eiki[2].dmg === 10 && eiki[3].skillName === '全体連撃');
}
console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
process.exit(failed ? 1 : 0);

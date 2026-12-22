const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// 固有技ポイント(限界突破・転生で「あとで決める」を選んだときに残るぶん)を検証する。
//
//   ① 固有技が全部最大まで育っていても限界突破できる(以前はここで止まっていた)
//   ② 上げなかったぶんはポイントとして1つ残り、既存データは0から始まる
//   ③ その場で上げたときはポイントが増えない
//   ④ 転生も同じ扱い
//   ⑤ マスモンの詳細からいつでも使えて、最大の技には使えない
//   ⑥ 既存の保存キーを増やさず、マスモンの中の新しい項目として持つ
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const root = path.resolve(TOOLS_DIR, '..');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');
const breederSource = fs.readFileSync(path.join(root, 'monster-hero/data/breeder.js'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const has = (needle) => source.includes(needle);
const grab = (a, b) => source.slice(source.indexOf(a), source.indexOf(b));

// --- 本番の計算をそのまま動かす ---
const ctx = { BREEDER_MARKET_ITEMS: [] /* 切り出した範囲が読み込み時に push するため空で用意 */, ALL_PLAYER_MONSTERS: { Mocchi: { id:'Mocchi', unique:{ name:'もちもちアタック', baseMult:1 }, distAptitude:['C','C','C','C'], baseHp:100, baseAtk:100, baseDef:100, baseGuts:100 } } };
vm.createContext(ctx);
vm.runInContext([
  // 絆Lvの計算から寄付ダイヤの換算までを、本番の定義のまま持ってくる
  grab('const XP_CURVE_EXPONENT', 'const BOND_XP_DISCOUNT'),
  grab('const BOND_XP_DISCOUNT', 'const rosterBaseId = (entryId, masuMons)'),
  // 転生の計算が転生ロックの判定(isMasuLocked)を呼ぶので、ロックの定義も一緒に持ってくる(2026-10-01)
  grab('const MASU_LOCK_KEY', 'const buildMasuDonation'),
  'globalThis.__m={normalizeMasuProgression,buildMasuBreakthrough,buildMasuReincarnation,resetMasuForRebirth,'
  + 'applyUniqueSkillPointPlan,buildUniqueSkillPointReset,uniqueSkillAtLevel,MAX_UNIQUE_SKILL_LEVEL,INITIAL_MASU_LEVEL_CAP,MAX_MASU_LEVEL_CAP,BREAKTHROUGH_LEVEL_CAP_GAIN,'
  + 'totalBondXpForLevel,masuBondLevelInfo,breakthroughItemCost,masuRebirthCost,REINCARNATE_MIN_LEVEL};',
].join('\n'), ctx);
const m = ctx.__m;

const resetTicketDefinition = breederSource.match(/\{ id:'unique_skill_reset_ticket',[^\n]+/u)?.[0] || '';
check('リセット券はマーケットで1000ダイヤの消耗アイテム', /type:'item'/.test(resetTicketDefinition)&&/cost:1000/.test(resetTicketDefinition)&&!/shop:false/.test(resetTicketDefinition));
// ★購入処理は「計算(buildMarketItemPurchase)」と「保存(saveMarketBalances)」へ分かれた。
//   金額の判定もアイテムの増やし方も1か所にまとまり、保存はダイヤと所持数を
//   まとめて書いて失敗したら巻き戻す形になっている(片方だけ書かれることがない)。
check('リセット券は所持済み扱いにならず連続購入できる',
  has("if (item.type === 'item') return false;")
  && has("const nextItems = item.type === 'item' ? { ...ownedItems, [item.id]:ownedItemCount(ownedItems, item.id) + purchaseQuantity } : ownedItems;"));
check('足りないときは購入しない',
  has('if (!item || item.available === false || balances[currency] < cost) return { ok:false')
  // 2026-09-28(PR #1908)から、確認の窓が閉じてよいかを知るため、買えなかったときは false を返す
  && has('if (!purchase.ok) return false;'));
check('ダイヤと所持数は既存キーへまとめて保存し、失敗したら巻き戻す',
  has("{ key:'mh_gold', before:beforeGold, next:nextGold },")
  && has("{ key:'mh_owned_items', before:beforeItems, next:nextItems },")
  && has('saveStoredValuesOrRollback(')
  && has('const saved = await saveMarketBalances(goldRef.current, ownedItemsRef.current, purchase.gold, purchase.ownedItems, storeGet, storeSet);'));

// Lv30(上限)まで育ち、固有技が最大まで行っているマスモン
const maxedMasu = {
  id: 'x', baseId: 'Mocchi', name: 'テスト',
  bondXp: m.totalBondXpForLevel(m.INITIAL_MASU_LEVEL_CAP),
  levelCap: m.INITIAL_MASU_LEVEL_CAP, rebirthCount: 0, distAptPoints: 0,
  uniqueSkillLevels: { own: m.MAX_UNIQUE_SKILL_LEVEL },
};
const plentyGold = 999999, plentyPsyche = 999;

// --- ② 既存データは0から ---
check('固有技ポイントを持たない既存データは0として読む',
  m.normalizeMasuProgression({ id:'y', baseId:'Mocchi' }).uniqueSkillPoints === 0);
check('壊れた値でも0以上の整数に落ちる',
  m.normalizeMasuProgression({ uniqueSkillPoints:-5 }).uniqueSkillPoints === 0
    && m.normalizeMasuProgression({ uniqueSkillPoints:'3' }).uniqueSkillPoints === 3
    && m.normalizeMasuProgression({ uniqueSkillPoints:NaN }).uniqueSkillPoints === 0);

// --- ① 全部最大でも限界突破できる ---
const maxedResult = m.buildMasuBreakthrough({ masu: maxedMasu, skillKey: '', gold: plentyGold, psycheOwned: plentyPsyche });
check('固有技が全部最大でも限界突破できる', maxedResult.ok === true, maxedResult.reason || '');
check('その場合はレベル上限がちゃんと上がる',
  maxedResult.ok && maxedResult.nextMasu.levelCap === m.INITIAL_MASU_LEVEL_CAP + m.BREAKTHROUGH_LEVEL_CAP_GAIN,
  maxedResult.ok ? `上限 ${maxedResult.nextMasu.levelCap}` : '');
check('上げなかったぶんは固有技ポイントとして1つ残る',
  maxedResult.ok && maxedResult.raisesSkill === false && maxedResult.nextMasu.uniqueSkillPoints === 1);
check('最大の技を選んでもポイントとして残る（止まらない）', (() => {
  const r = m.buildMasuBreakthrough({ masu: maxedMasu, skillKey: 'own', gold: plentyGold, psycheOwned: plentyPsyche });
  return r.ok && r.raisesSkill === false && r.nextMasu.uniqueSkillPoints === 1
    && r.nextMasu.uniqueSkillLevels.own === m.MAX_UNIQUE_SKILL_LEVEL;
})());

// --- ③ その場で上げたときはポイントが増えない ---
const freshMasu = { ...maxedMasu, uniqueSkillLevels: { own: 2 }, uniqueSkillPoints: 4 };
const raised = m.buildMasuBreakthrough({ masu: freshMasu, skillKey: 'own', gold: plentyGold, psycheOwned: plentyPsyche });
check('その場で上げたときは固有技のLvが1上がる',
  raised.ok && raised.raisesSkill === true && raised.nextMasu.uniqueSkillLevels.own === 3);
check('その場で上げたときはポイントが増えない',
  raised.ok && raised.nextMasu.uniqueSkillPoints === 4);
check('あとで決めるを選ぶと持っていたぶんに1つ足される', (() => {
  const r = m.buildMasuBreakthrough({ masu: freshMasu, skillKey: '', gold: plentyGold, psycheOwned: plentyPsyche });
  return r.ok && r.nextMasu.uniqueSkillPoints === 5 && r.nextMasu.uniqueSkillLevels.own === 2;
})());
// 突破そのものの条件(レベル上限に届いていること・ダイヤ・プシュケー)は今までどおり
check('上限に届いていないと今までどおり突破できない', (() => {
  const r = m.buildMasuBreakthrough({ masu: { ...maxedMasu, bondXp: 0 }, skillKey: '', gold: plentyGold, psycheOwned: plentyPsyche });
  return r.ok === false && r.reason.includes('到達後');
})());
check('ダイヤ・プシュケーが足りないときも今までどおり止まる', (() => {
  const a = m.buildMasuBreakthrough({ masu: maxedMasu, skillKey: '', gold: 0, psycheOwned: plentyPsyche });
  const b = m.buildMasuBreakthrough({ masu: maxedMasu, skillKey: '', gold: plentyGold, psycheOwned: 0 });
  return a.ok === false && a.reason.includes('ダイヤ') && b.ok === false && b.reason.includes('プシュケー');
})());

// --- ④ 転生も同じ ---
const reincMasu = {
  id: 'z', baseId: 'Mocchi', name: 'テスト2',
  bondXp: m.totalBondXpForLevel(m.REINCARNATE_MIN_LEVEL),
  levelCap: 200, rebirthCount: 5, reincarnateCount: 0, distAptPoints: 0,
  uniqueSkillLevels: { own: m.MAX_UNIQUE_SKILL_LEVEL }, uniqueSkillPoints: 2,
};
const reinc = m.buildMasuReincarnation({ masu: reincMasu, skillKey: '', gold: plentyGold });
check('固有技が全部最大でも転生できる', reinc.ok === true, reinc.reason || '');
check('転生でもポイントとして残り、転生後も持ち越す',
  reinc.ok && reinc.raisesSkill === false && reinc.nextMasu.uniqueSkillPoints === 3);
check('転生でその場で上げたときはポイントが増えない', (() => {
  const r = m.buildMasuReincarnation({ masu: { ...reincMasu, uniqueSkillLevels:{ own:1 } }, skillKey: 'own', gold: plentyGold });
  return r.ok && r.raisesSkill === true && r.nextMasu.uniqueSkillLevels.own === 2 && r.nextMasu.uniqueSkillPoints === 2;
})());
check('転生でリセットしても固有技ポイントは消えない',
  m.resetMasuForRebirth({ ...reincMasu }).uniqueSkillPoints === 2);

// --- ⑤ 仮配分→確定 ---
const multiSkillMasu = { ...freshMasu, uniqueSkillLevels:{ own:2, inherited:1 }, uniqueSkillPoints:4 };
const draft = { own:2, inherited:1 };
check('仮配分を作っても保存元のポイントと技Lvは変わらない',
  multiSkillMasu.uniqueSkillPoints===4 && multiSkillMasu.uniqueSkillLevels.own===2 && multiSkillMasu.uniqueSkillLevels.inherited===1);
const confirmed = m.applyUniqueSkillPointPlan(multiSkillMasu,draft,['own','inherited']);
check('確定時だけ複数技へ振ったポイントが減る', confirmed&&confirmed.uniqueSkillPoints===1);
check('固有技Lvが確定分だけ上がる', confirmed&&confirmed.uniqueSkillLevels.own===4&&confirmed.uniqueSkillLevels.inherited===2);
check('仮配分をキャンセルすれば元データのまま',
  multiSkillMasu.uniqueSkillPoints===4&&multiSkillMasu.uniqueSkillLevels.own===2&&multiSkillMasu.uniqueSkillLevels.inherited===1);
check('MAXを超える配分は確定できない',
  m.applyUniqueSkillPointPlan({ ...multiSkillMasu,uniqueSkillLevels:{own:m.MAX_UNIQUE_SKILL_LEVEL-1} },{own:2},['own'])===null);
check('所持ポイントを超える配分は確定できない',
  m.applyUniqueSkillPointPlan({ ...multiSkillMasu,uniqueSkillPoints:1 },{own:2},['own'])===null);

// --- 配分済み固有技ポイントのリセット ---
const resetSource = {
  ...multiSkillMasu, uniqueSkillLevels:{own:3,'inh:0':2}, uniqueSkillPoints:1,
  bondXp:4321, levelCap:55, rebirthCount:4, reincarnateCount:2, distAptPoints:7,
  statPoints:{hp:30,atk:6}, distApt:['S','A','B','C'], inheritedUniques:[{monId:'Suezo'}],
  fusionHistory:[{subName:'副'}], colors:['#123456'], name:'維持確認',
};
const reset = m.buildUniqueSkillPointReset(resetSource);
check('複数の固有技に配分した全ポイントを返還する', reset&&reset.refundedPoints===5&&reset.nextMasu.uniqueSkillPoints===6);
check('すべての固有技Lvを未強化へ戻す', reset&&reset.nextMasu.uniqueSkillLevels.own===0&&reset.nextMasu.uniqueSkillLevels['inh:0']===0);
check('固有技以外の個体情報を変更しない', reset&&['bondXp','levelCap','rebirthCount','reincarnateCount','distAptPoints','statPoints','distApt','inheritedUniques','fusionHistory','colors','name'].every(key=>JSON.stringify(reset.nextMasu[key])===JSON.stringify(m.normalizeMasuProgression(resetSource)[key])));
check('配分済み固有技Pが0ならリセットできない', m.buildUniqueSkillPointReset({...resetSource,uniqueSkillLevels:{own:0}})===null);

// --- ⑥ 画面から使える ---
check('ポイントを使う処理がある',
  has('const spendUniqueSkillPoint = (masuId, plan) => {'));
check('マスモンの詳細から使える枠がある',
  has('const renderUniqueSkillPointBox = (masu, onUpdated) => {')
    && has('extraAfterApt: renderUniqueSkillPointBox(masu, updated=>setMasuMonDetail(updated)),')
    && has('extraAfterApt: renderUniqueSkillPointBox(getMasuMon(rosterDetailMon.masuId)'));
check('ポイントが0でも未使用数を表示する', has('未使用 固有技P：{normalized.uniqueSkillPoints}'));
check('仮配分の増減・キャンセル・確定がある', has('changeDraft(choice.key,-1)')&&has('changeDraft(choice.key,1)')&&has('キャンセル')&&has('強化を確定'));
check('リセット券の所持数・使用不可条件・確認文言がある', has('所持 {resetTicketCount}枚')&&(has('disabled={resetTicketCount<=0||resetPointCount<=0}')||has('disabled={resetTicketCount<=0||resetPointCount+boostPointCount<=0}'))&&has('スキルポイントリセット券を1枚消費します。'));
check('リセット後は個体と券を既存キーへ保存する', grab('const useUniqueSkillResetTicket', '// 強化ポイントリセットの書').includes("saveMasuItemUse(masuId, result.nextMasu, 'unique_skill_reset_ticket', 1)")&&/saveStoredValuesOrRollback\(\[\s*\{ key:'mh_masu_mons', before:beforeMasuMons, next:nextMasuMons \},\s*\{ key:'mh_owned_items', before:beforeItems, next:nextItems \},\s*\], storeGet, storeSet\)/.test(grab('const saveMasuItemUse', '// 強化ポイントリセットの書')));
check('最大まで育った技は押せない', has('maxed=choice.level>=MAX_UNIQUE_SKILL_LEVEL'));
const namedUnique = { name:'モッチ砲', names:['モッチ砲','大モッチ砲','超モッチ砲'], baseMult:1, baseGuts:1 };
check('固有技Lv.0の初期表示は初期技名になる',
  m.uniqueSkillAtLevel(namedUnique,0).name==='モッチ砲'
    && has('current=uniqueSkillAtLevel(choice.unique,after)'));
check('仮配分の増減に合わせて共通処理で表示名を解決する',
  m.uniqueSkillAtLevel(namedUnique,1).name==='大モッチ砲'
    && m.uniqueSkillAtLevel(namedUnique,0).name==='モッチ砲'
    && has('{current?.name||choice.name}'));
// 限界突破・転生の画面に「あとで決める」がある
check('限界突破の画面であとで決められる',
  has("<button onClick={()=>setRebirthSkillKey('')}") && has('あとで決める（ポイントとして残す）'));
check('転生の画面でもあとで決められる', has("<button onClick={()=>setReincarnateSkillKey('')}"));
check('保留ポイントの使用場所を両画面で案内する', (source.match(/保留したポイントはマスモン詳細の「固有技強化」から使用できます/g)||[]).length===2);
// 転生のボタンは、まとめ転生(2026-10-08)で「見積もりが通ること(batch.ok)」も条件に加わった。選ぶまで押せないのは同じ
check('何も選ばないうちは押せない',
  has('disabled={rebirthSkillKey==null||gold<cost') && has('disabled={reincarnateSkillKey==null||!batch.ok||gold<cost'));

// --- ⑦ 保存 ---
check('新しい保存キーを作らず、マスモンの中の項目として持つ',
  !/mh_unique_skill|mh_skill_point/.test(source)
    && has('uniqueSkillPoints: Math.max(0, Math.floor(Number(masu?.uniqueSkillPoints) || 0)),'));
check('保存はこれまでどおり mh_masu_mons へ書く',
  grab('const spendUniqueSkillPoint = (masuId, plan) => {', '// 強化ポイントリセットの書').includes("storeSet('mh_masu_mons', next, false)"));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);

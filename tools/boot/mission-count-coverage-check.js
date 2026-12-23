// 強化・アイテムを使う・マーケットで買う操作が、どれもミッションの数に入るかを確かめる。ブラウザは使わない。
//
//   node tools/boot/mission-count-coverage-check.js
//
// ミッションの「モンスターを強化する」「アイテムを使う」「マーケットで買う」は、操作ごとの関数が
// saveMissionProgress を呼んだぶんだけ進む。新しい操作を足したときに呼び忘れると、その操作だけ数えられない。
//   ① 下の一覧の関数が、決まった種類を1回だけ数えている
//   ② マーケットの処理中の印(marketPurchaseProcessingRef)を立てる関数は、全部一覧か「数えない物」に載っている
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '60-app.jsx'), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 関数1つぶんの本文(字下げ2つの const 〜 };)
const bodyOf = (name) => {
  const from = src.indexOf(`\n  const ${name} = `);
  if (from < 0) return '';
  const to = src.indexOf('\n  };', from);
  return to < 0 ? '' : src.slice(from, to);
};

const COUNTED = {
  enhance: ['spendAptPoint', 'spendStatPoint', 'spendUniqueSkillPoint', 'commitUniqueBoostPlan', 'commitSoulTraitUpgrade', 'applyAutoEnhanceNow'],
  itemUse: ['useBuddyTraitSeed', 'useAssistantPeerItem', 'giveAssistantLifeSolo', 'giveAssistantLifeFurn', 'cureAssistantLifeBody', 'commitSoulTraitRespec', 'commitSoulCrystalUse',
    'useUniqueSkillResetTicket', 'useBondResetScroll', 'useDyeItem', 'commitTranscendFruit'],
  market: ['buyMarketItem', 'exchangeSoulRankRespecByProof', 'exchangeHeroProofByShard', 'exchangeRhythmEventPoints',
    'buyCardPacks', 'buyTacticsPacks', 'exchangeTacticsShard', 'exchangeCardCatalog', 'buyCardStarter', 'exchangeCardPoints'],
};
for (const [event, names] of Object.entries(COUNTED)) {
  for (const name of names) {
    const body = bodyOf(name);
    check(`${name} は ${event} を数える`, body.includes(`saveMissionProgress('${event}'`), body ? '' : '関数が見つかりません');
  }
}
check('マスモンのチケットを助手の子に使ったときも itemUse を数える',
  /ASSISTANT_LIFE_LINKS\.ticketSpend=\(itemId\)=>\{[\s\S]{0,500}?saveMissionProgress\('itemUse'\)/.test(src));

// 数えない物: カタログを使ってカードを受け取る / レイドの挑戦の回数を足す(マーケットではない) / 保存のやり直しをまとめた部品(買う関数の中で使う)
const NOT_COUNTED = ['spendCardCatalog', 'purchaseRaidJackExtra', 'cardShopTry'];
const marketFns = [...src.matchAll(/\n  const (\w+) = async \([^\n]*\) => \{/g)].map((m) => m[1])
  .filter((name) => bodyOf(name).includes('marketPurchaseProcessingRef.current = true'));
const unknown = marketFns.filter((name) => !COUNTED.market.includes(name) && !NOT_COUNTED.includes(name));
check('マーケットの買い物をする関数が、全部この一覧に載っている', marketFns.length >= 8 && unknown.length === 0, unknown.join('・') || `${marketFns.length}個`);

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);

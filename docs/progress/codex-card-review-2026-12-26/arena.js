// リポジトリの根で実行。計算だけの部品を一つのスコープに読み込む。
const fs = require('node:fs')
const src = ['data/card-battle-cards.js','src/parts/82-card-battle-core.jsx','src/parts/82-card-tactics-core.jsx']
  .map(f=>fs.readFileSync('monster-hero/'+f,'utf8')).join('\n;\n')
const E = Function(src + '\nreturn {db:CARD_BATTLE_DATA, CARD_AI_HABITS, cardCreateGame, cardRngNext, cardOther, cardDecider, cardAiChooseAction, cardApplyAction, cardAiBuildDeck, cardAiSeededRand, cardAiPolicy, cardSimulate, cardGuardOptions, cardAttackOptions, cardDeckProblems, cardLegalActions, cardAiSettle, cardGuardPreview, cardTurnMultOf, cardMonType, cardPrayOptions}')()
const {cardFoeOpenInRepo} = require('../../../tools/card/card-released-foes')
const ids = Object.keys(E.CARD_AI_HABITS).filter(w=>cardFoeOpenInRepo(w))
const kits = Object.keys(E.db.starters)
function build(w,lv,key,playerDeck) {
  return E.cardAiBuildDeck(E.db,w,lv,E.cardAiSeededRand(key),{playerDeck})
}
// cardSimulate と同じ決定順・乱数。違法手や未決着は集計せず停止する。
function play(db, decks, policies, seed, first, observe) {
  let st = E.cardCreateGame(db,{decks,seed,first}), s = (seed*7919)>>>0
  const rand=()=>{const r=E.cardRngNext(s); s=r.s; return r.v}
  for(let i=0;i<4000 && st.winner===null;i++) {
    const p = st.pendingDiscard ? st.pendingDiscard.p : st.phase==='setup' ? 1-first : E.cardDecider(st)
    const a=E.cardAiChooseAction(db,st,policies[p],rand)
    const next=E.cardApplyAction(db,st,a)
    if(!next) throw Error(JSON.stringify({seed,first,i,p,a}))
    if(observe) observe(st,p,a,next)
    st=next
  }
  if(st.winner===null) throw Error('未決着 '+seed)
  return st
}
module.exports={...E,ids,kits,build,play}

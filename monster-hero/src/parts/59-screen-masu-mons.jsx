// ==== 画面: マスモン一覧(gameState === 'MASU_MONS') ====
//
// MonsterHeroGame から切り出した10画面目(docs/refactor/REFACTOR_MASTER_PLAN.md STEP 6-9)。
// MASU_* 13画面のうち、いちばん依存が少ないものから始めた。
//
// 【この画面ならではの注意】
// ・一覧を出すだけで、保存には一切触らない。詳細を開くのも本体の setMasuMonDetail(モーダル)なので
//   props で受け取る
// ・並べ替えや絞り込みの状態は持たない(それらは詳細モーダル側の話)
// ・この画面にタイマーは無い
// 新しい見た目で、円盤石の縁の光を育ち具合に合わせる(0 = 育て始め / 1 = 上限31〜 / 2 = 101〜 / 3 = 201〜 / 4 = 超越 / 5 = 魂格進化)
const refreshGrowStage = (masu) => { const p = normalizeMasuProgression(masu); return p.soulRankStage > 0 ? 5 : p.transcended ? 4 : p.levelCap > 200 ? 3 : p.levelCap > 100 ? 2 : p.levelCap > 30 ? 1 : 0; };
function MasuMonsScreen({
  masuMons, monsterDisplayFlags, unifiedMonsterEntriesSingleType,
  MONSTER_CARD_CLASS, MONSTER_CARD_STYLE, renderMonsterCardBody, renderMonsterSortFilterBar,
  onBack, backLabel = 'M/B管理', onOpenDetail,
}) {
  return (
      <div data-mh-screen className={SCREEN_SHELL_CLASS}>
        {/* 320 幅で「マスモン一覧(バトル)」が2行に折れていたので、名前は1行・どちらの一覧かは補足の1語に(r1205-045) */}
        <ScreenHead title="マスモン一覧" accent="text-pink-400" note="バトル" onBack={onBack} backLabel={backLabel}/>
        <div className="shrink-0 w-full max-w-md mx-auto mb-2"><AssistantBubble scene="masuList" compact/></div>
        {/* 見た目(2026-12-06 r1206-006 束3): 2行の説明を、牧場の絵の帯と木の札1行(数と編成の決まり)に。札は木のふち・絵を 64px・押せる印は右下の角 */}
        <MbBand plate={<><span>マスモン <b>{masuMons.length}</b>体</span><span>編成は同じ種1体まで</span></>}/>
        {renderMonsterSortFilterBar({ singleType: true })}
        <div className={SCREEN_LIST_CLASS}>
          {(()=>{
            const entries = unifiedMonsterEntriesSingleType.filter(e=>e.type==='masu');
            if (entries.length===0) return (
              // 0件のとき: 絵文字の 🐾 だけで下が空いていた(r1205-045)。モンスターの丸い顔を残りの高さに合わせて大きく置き、一覧の真ん中へ
              <div className="flex min-h-full flex-col justify-center">
                <ScreenEmpty emoji={<img src="images/monster-icons/face/mocchi.png" alt="" draggable={false} className="mx-auto block rounded-full border-2 border-white/15 bg-slate-800/60 opacity-70" style={{width:'clamp(72px,calc(var(--mh-vh, 100svh) - 540px),300px)',height:'clamp(72px,calc(var(--mh-vh, 100svh) - 540px),300px)',objectFit:'cover'}}/>} lines={masuMons.length===0?['まだマスモンがいません。','勇者モンでランを終えると登録できます。']:['表示設定で対象が全てオフになっています。']}/>
              </div>
            );
            // 「編成中」の行は、編成中の子が1体でもいるときだけ全部の札に取る(札の高さをそろえる)
            const anyActive = monsterDisplayFlags.active && entries.some(e=>e.active);
            return (
              <div className="grid grid-cols-3 gap-2 pb-4">
                {entries.map(e=>{
                  const masu = e.masu, base = e.base;
                  return (
                    <button key={e.key} type="button" data-grow={homeRefreshOn()?refreshGrowStage(masu):undefined} onClick={()=>onOpenDetail(masu)} style={MONSTER_CARD_STYLE} className={`${MB_CARD_CLASS} is-tap is-masu`}>
                      {renderMonsterCardBody({
                        masu, base, nameBand:true, listEntry:e, big:true,
                        status: anyActive?<span className={`text-[11px] font-black leading-none ${e.active?'text-indigo-200':'invisible'}`}>編成中</span>:null,
                      })}
                    </button>
                  );
                })}
              </div>
            );
          })()}
        </div>
      </div>
  );
}

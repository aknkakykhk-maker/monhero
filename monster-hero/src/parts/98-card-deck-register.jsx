// ==================== 画面: デッキ登録(1 デッキ → 2 戦い方 → 3 登録) ====================
// 2026-10-29 社長「デッキ登録めちゃくちゃやりづらい」→ 作り直し(案A+案Bの札)。
//   1本道: 1 デッキをえらぶ → 2 戦い方をえらぶ(おすすめをえらぶと、持っている戦術カードから3体それぞれに自動でセット)→ 3 確かめて登録
//   自分で細かく決めるときは、3体を縦に並べ、「倒せる相手を倒しに行く」のような組み合わせの札を1枚でえらぶ(こまかく作りたい人は「自分で組み合わせる」)
//   組み直したら、そのまま登録の手順に乗る(組んだだけで登録に反映されない落とし穴をなくす)
// 保存: 戦術カードの持ち物・セットは mh_card_tactics_v1(96)、登録は表 card_deck_entries(95)。新しいキーは無い
// 戦術カードを引くのはマーケット(55 の「戦術カード」)。持っているカードの一覧は 97 の CardTacticsScreen(右上のボタン)

// おすすめの戦い方。基本カードは持っている物の先頭、セットは持っている物だけを、開いている枚数まで入れる
const CARD_REG_STYLES = Object.freeze([
  { id: 'attack', icon: '⚔️', name: 'どんどん攻める', desc: '倒せる相手から倒す・ガッツがたまったら大技・ピンチのときだけ守る', base: ['tAttack', 'tRush', 'tBalance'],
    mons: [['ko', 'atk'], ['myGuts.5', 'cost.大技(4以上)'], ['foeLife.50', 'atk'], ['myGuts.3', 'cost.大技(4以上)'], ['selfLife.30', 'guardDie'], ['foeLife.30', 'atk'], ['any', 'atk'], ['incoming.7', 'guard'], ['turnLe.3', 'atk']], breeder: [['any', 'save'], ['foeAlive.3', 'fieldCard']] },
  { id: 'guard', icon: '🛡️', name: '守りを固める', desc: '守りのカードを残して堅く守り、相手が弱ったら倒しに行く', base: ['tGuard', 'tSteady', 'tBalance'],
    mons: [['selfLife.50', 'guard'], ['ko', 'atk'], ['any', 'guard'], ['incoming.5', 'guard'], ['foeLife.50', 'atk'], ['foeLife.30', 'atk'], ['myGuts.3', 'cost.大技(4以上)'], ['selfLife.30', 'guardDie']], breeder: [['any', 'keepGuard'], ['any', 'save']] },
  { id: 'save', icon: '🔋', name: 'ためて大技', desc: 'はじめはガッツをため、たまったら大技で一気に削る', base: ['tSave', 'tBig', 'tBalance'],
    mons: [['myGuts.5', 'cost.大技(4以上)'], ['myGuts.3', 'cost.大技(4以上)'], ['ko', 'atk'], ['selfLife.30', 'guardDie'], ['foeLife.50', 'atk'], ['any', 'guard']], breeder: [['turnLe.3', 'save'], ['any', 'save']] },
  { id: 'disrupt', icon: '🌀', name: '相手を崩す', desc: '相手の手札とガッツを減らしてから攻める', base: ['tDisrupt', 'tJam', 'tBalance'],
    mons: [['foeHandGe.4', 'disrupt.手札を捨てさせる'], ['foeGutsGe.4', 'disrupt.ガッツを減らす'], ['ko', 'atk'], ['foeLife.50', 'atk'], ['myGuts.3', 'cost.大技(4以上)'], ['any', 'atk']], breeder: [['any', 'save']] },
]);
// 組み合わせの札(条件と行動を1枚にした物)。where … 'mon'(3体の枠)/ 'breeder'(ブリーダーの枠)
const CARD_REG_COMBOS = Object.freeze([
  { sec: 'おすすめ', icon: '🗡️', name: '倒せる相手を倒しに行く', c: 'ko', a: 'atk', where: 'mon' },
  { sec: 'おすすめ', icon: '💥', name: 'ためたら大技', c: 'myGuts.5', a: 'cost.大技(4以上)', where: 'mon' },
  { sec: 'おすすめ', icon: '🛡️', name: 'ピンチなら守る', c: 'selfLife.30', a: 'guard', where: 'mon' },
  { sec: 'おすすめ', icon: '🌊', name: '3体いたら全体攻撃', c: 'foeAlive.3', a: 'reach.全体攻撃', where: 'mon' },
  { sec: '攻める', icon: '⚔️', name: '弱った相手を狙う', c: 'foeLife.50', a: 'atk', where: 'mon' },
  { sec: '攻める', icon: '🎯', name: '最後の1体を倒す', c: 'foeAlive.1', a: 'atk', where: 'mon' },
  { sec: '攻める', icon: '💨', name: '初めから攻める', c: 'turnLe.3', a: 'atk', where: 'mon' },
  { sec: '攻める', icon: '🔥', name: '弱った相手に大技', c: 'foeLife.30', a: 'cost.大技(4以上)', where: 'mon' },
  { sec: '攻める', icon: '✨', name: '回避されない技で攻める', c: 'any', a: 'eff.回避されない', where: 'mon' },
  { sec: '守る', icon: '🧱', name: '大きい攻撃だけ守る', c: 'any', a: 'guardOver.5', where: 'mon' },
  { sec: '守る', icon: '🙏', name: '倒されそうなときだけ守る', c: 'any', a: 'guardDie', where: 'mon' },
  { sec: '守る', icon: '💨', name: '守るときは回避を先に', c: 'any', a: 'guardFirst.回避', where: 'mon' },
  { sec: '守る', icon: '🧊', name: '守るときは防御を先に', c: 'any', a: 'guardFirst.防御', where: 'mon' },
  { sec: '崩す', icon: '🃏', name: '手札の多い相手を崩す', c: 'foeHandGe.4', a: 'disrupt.手札を捨てさせる', where: 'mon' },
  { sec: '崩す', icon: '🔻', name: 'ガッツの多い相手を崩す', c: 'foeGutsGe.4', a: 'disrupt.ガッツを減らす', where: 'mon' },
  { sec: 'ブリーダー', icon: '🔋', name: 'ガッツをためる', c: 'any', a: 'save', where: 'breeder' },
  { sec: 'ブリーダー', icon: '⏳', name: '初めのうちはためる', c: 'turnLe.3', a: 'save', where: 'breeder' },
  { sec: 'ブリーダー', icon: '🛡️', name: '守りのカードはガッツにしない', c: 'any', a: 'keepGuard', where: 'breeder' },
  { sec: 'ブリーダー', icon: '🌐', name: '相手が3体なら全体カード', c: 'foeAlive.3', a: 'fieldCard', where: 'breeder' },
  { sec: 'ブリーダー', icon: '💚', name: 'ピンチなら回復', c: 'myLife.50', a: 'bEff.回復する', where: 'breeder' },
]);
// 1枚を1文で(「倒せる相手 なら → 攻める」)。組み合わせの札にある物はその名前
const cardRegRowText = (row) => {
  const combo = CARD_REG_COMBOS.find((x) => x.c === row.c && x.a === row.a);
  if (combo) return homeRefreshOn() ? combo.name : `${combo.icon} ${combo.name}`;
  const c = cardTacticOf(row.c), a = cardTacticOf(row.a);
  if (row.c === 'any') return `いつでも → ${a ? a.line || a.name : '?'}`;
  return `${c ? c.line || c.name : '?'} → ${a ? a.line || a.name : '?'}`; // 一文(2026-10-31 案A)。条件は「〜とき」で終わる
};
// 次の賢さの段まで、何が足りないか(2026-11-04 社長「みんな賢さがマスターになってるけどそれ以上上がるようになってないの?」)。
//   段の決まりは 82 の cardTacticSmartLevel(基本2枚で MASTER・GRAND MASTER は基本2枚+効く戦術カード6枚・HELL は9枚・LEGEND は基本3枚+10枚)。
//   基本カードの2枚目はカードランク10・3枚目は30でセットできるようになる(96 の CARD_LEVEL_FRAMES)ので、届いていないときはそれも書く
const cardRegSmartNextText = (frames, lv) => {
  const f = cardTacticNormalizeFrames(frames);
  const base = f.base.filter(Boolean).length;
  const rows = cardTacticCountedRows(f);
  const now = cardTacticSmartLevel(f);
  if (now === 'legend') return '1番上の LEGEND です。';
  const next = CARD_TACTIC_SMART[CARD_TACTIC_SMART.indexOf(now) + 1];
  const label = CARD_SHARE_SMART_LABEL[next];
  if (next === 'master') return `次の ${label} まで: 基本カードをあと${2 - base}枚、または、ちゃんと効く戦術カードをあと${Math.max(1, 4 - rows)}枚。`;
  const needRows = { grandmaster: 6, hell: 9, legend: 10 }[next];
  const needBase = next === 'legend' ? 3 : 2;
  const needs = [];
  if (base < needBase) needs.push(`基本カードをあと${needBase - base}枚`);
  if (rows < needRows) needs.push(`ちゃんと効く戦術カードをあと${needRows - rows}枚`);
  const opened = cardLevelFrames(lv).base || 1;
  const locked = CARD_LEVEL_FRAMES.filter((x) => x.base && x.base > opened && x.base <= needBase).map((x) => `${x.base}枚目はカードランク${x.at}`);
  const rank = base < needBase && locked.length ? `(基本カードの${locked.join('、')}でセットできるようになります)` : '';
  return `次の ${label} まで: ${needs.join('と')}。${rank}`;
};
// おすすめの戦い方を、持っているカード・開いている枚数で入れる。
//   3体に同じカードを入れると賢さに1枚としか数えない(82 の cardTacticUncounted)ので、候補を上から順に3体へ配る(左・真ん中・右・左…)。
//   候補が足りなければ、同じ物を重ねずに空けておく
const cardRegApplyStyle = (style, tactics, open) => {
  const owns = (id) => cardTacticsOwns(tactics, id);
  const cands = (list) => list.filter(([c, a]) => owns(c) && owns(a)).map(([c, a]) => ({ c, a, on: true }));
  const monC = cands(style.mons);
  const mons = [[], [], []];
  for (let j = 0; j < open.mon; j++) for (let i = 0; i < 3; i++) { const x = monC[j * 3 + i]; if (x) mons[i].push(x); }
  const base = style.base.find(owns) || 'tBalance';
  return cardTacticNormalizeFrames({ base: [base, null, null], breeder: cands(style.breeder).slice(0, open.breeder), mons });
};
// 切り札「おまかせ」: デッキの攻撃の技からダメージの大きい3種類
const cardRegAutoAces = (db, deck) => {
  const seen = new Set();
  return (deck ? deck.cards : []).map((no) => cardOf(db, no)).filter((c) => c && cardIsAttackKind(c.kind) && !seen.has(c.no) && seen.add(c.no))
    .sort((x, y) => (y.damage || 0) - (x.damage || 0)).slice(0, CARD_SHARE_ACES_MAX).map((c) => c.no);
};

const CardRegSteps = ({ step }) => (
  <div data-card-reg-steps className="mb-2 flex gap-1">
    {[['deck', '1 デッキ'], ['style', '2 戦い方'], ['confirm', '3 登録']].map(([k, l], i) => {
      const idx = ['deck', 'style', 'confirm'].indexOf(step === 'custom' ? 'style' : step);
      return <span key={k} className={`flex-1 rounded-full py-1 text-center text-[12px] font-black ${i === idx ? 'bg-amber-400 text-slate-950' : i < idx ? 'bg-emerald-800 text-emerald-100' : 'bg-slate-800 text-slate-400'}`}>{l}</span>;
    })}
  </div>
);
const CardRegThumbs = ({ db, deck, h = 48 }) => (
  <span className="flex shrink-0">{[0, 1, 2].map((i) => { const m = deck && cardMonsterOf(db, deck.monsters[i]); return m ? <img key={i} src={CARD_IMG(m.img)} alt={m.name} style={{ height: h, width: Math.round(h * 0.71) }} className={`rounded-[5px] border border-white/70 object-cover ${i ? '-ml-2' : ''}`}/> : <span key={i} style={{ height: h, width: Math.round(h * 0.71) }} className={`block rounded-[5px] bg-slate-700 ${i ? '-ml-2' : ''}`}/>; })}</span>
);

// 組み合わせの札をえらぶ窓。where … 'mon' / 'breeder'
const CardRegComboSheet = ({ tactics, where, title, onPick, onCustom, onClose }) => {
  const list = CARD_REG_COMBOS.filter((x) => x.where === where);
  const secs = [...new Set(list.map((x) => x.sec))];
  return (
    <div data-card-reg-combos={where} className="fixed inset-0 z-[80] flex flex-col bg-slate-950 p-3" style={cardSafePad('.75rem')}>
      <ScreenHead title={title} accent="text-amber-200" onBack={onClose}/>
      <div className="min-h-0 flex-1 overflow-y-auto pb-2">
        {secs.map((s) => (
          <div key={s} className="mb-2">
            <p className="mb-1 text-[12px] font-black text-amber-200">{s}</p>
            <div className="grid grid-cols-2 gap-1.5">
              {list.filter((x) => x.sec === s).map((x) => {
                const ok = cardTacticsOwns(tactics, x.c) && cardTacticsOwns(tactics, x.a);
                return (
                  <button key={x.name} type="button" data-card-reg-combo={x.name} disabled={!ok} onClick={() => { Audio_.fgSe.tap(); onPick({ c: x.c, a: x.a, on: true }); }}
                    className={`rounded-xl border-2 p-2 text-left ${ok ? 'border-slate-600 bg-slate-800 active:scale-[.97]' : 'border-slate-800 bg-slate-900 opacity-50'}`}>
                    {!homeRefreshOn() && <span className="block text-[20px] leading-none">{cardIconNode(x.icon, 20)}</span>}
                    <b className="mt-1 block text-[13px] font-black leading-tight text-white" style={JA_WRAP_STYLE}>{x.name}</b>
                    <small className="block text-[10px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{ok ? `${(cardTacticOf(x.c) || {}).name} ▶ ${(cardTacticOf(x.a) || {}).name}` : 'まだ持っていない戦術カードがいります(マーケットで引けます)'}</small>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <button type="button" data-card-reg-custom onClick={() => { Audio_.fgSe.tap(); onCustom(); }} className="mh-button min-h-[48px] w-full rounded-2xl font-black">自分で組み合わせる(条件と行動を別々に選ぶ)</button>
    </div>
  );
};

// 案B の段の見出し: 番号(色)・題・今いくつ/入れられる数・何を決める所か
const CardRegSecHead = ({ n, color, title, count, what }) => (
  <div>
    <div className="flex items-center gap-2">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[15px] font-black text-slate-950" style={{ background: color }}>{n}</span>
      <b className="text-[15px] font-black text-white">{title}</b>
      <span className="ml-auto shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black text-white">{count}</span>
    </div>
    <p className="mt-1 text-[11px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(what)}</p>
  </div>
);
// 行動カードを、いつ見るか(2026-10-31 社長「組み合わせ方がわからない」→「もし〜なら」の並び)。82 の行動カードの phase
// 戦い方のアイコン。戦術カードのアイコンの絵がそろうまでは、今までの印(children)を出す
const CardRegStyleIcon = ({ id, children }) => (homeRefreshOn() && CARD_TACTIC_ICON_READY ? <CardTacticStyleIcon id={id} size={40}/> : <span className="flex w-10 justify-center text-center text-[28px]">{children}</span>);
const CARD_REG_WHEN = Object.freeze({ attack: '攻撃のときに見る', guard: '攻撃を受けたときだけ見る', guts: 'ガッツを置くときに見る', all: '' });
// セットした戦術カードの並び(上から順に見る)。1行を「もし[条件] なら → [行動]」の2段で見せ、行のあいだに「当てはまらなければ、次へ」、
//   いちばん下に「どれにも当てはまらなければ → 基本の型」(2026-10-31 社長 案A)。▲▼で並べかえ・✕で外す。賢さに数えないときは理由
//   baseName … いま入っている基本の型(メイン)の名前 / rest … 基本の型の前に見る物(モンスターの枠は、ほかのモンスター・ブリーダーの手)
const CardRegRows = ({ db, rows, why = [], onRows, baseName = '', rest = '' }) => { const [see, setSee] = useState(null); return (
  <div className="mt-1.5">
    {see && <CardTacticDetail card={see} onClose={() => setSee(null)}/>}
    {rows.map((r, i) => {
      const c = cardTacticOf(r.c), a = cardTacticOf(r.a);
      const combo = CARD_REG_COMBOS.find((x) => x.c === r.c && x.a === r.a);
      const when = a ? CARD_REG_WHEN[a.phase] || '' : '';
      return (
        <div key={i}>
          {i > 0 && <p data-card-reg-next-row className="py-0.5 text-center text-[10px] font-black text-slate-400">↓ 当てはまらなければ、次へ</p>}
          <div data-card-reg-row={i} className="rounded-xl border border-white/10 bg-slate-800 px-2 py-1.5">
            <div className="flex items-start gap-1.5">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-950 text-[11px] font-black text-amber-200">{i + 1}</span>
              <div className="min-w-0 flex-1 space-y-1">
                {combo && <small data-card-reg-row-combo className="block text-[10px] font-black text-amber-200">{!homeRefreshOn() && <>{cardIconNode(combo.icon, 12)} </>}{combo.name}</small>}
                {homeRefreshOn() ? <div data-card-reg-row-pair><CardTacticPair db={db} row={r} onPress={setSee}/></div> : <>
                <div data-card-reg-row-if className="flex items-center gap-1.5">
                  <span className="w-[34px] shrink-0 text-[11px] font-black text-sky-300">もし</span>
                  <span className="min-w-0 flex-1 rounded-lg bg-blue-700 px-2 py-1 text-[12px] font-black leading-snug text-white" style={JA_WRAP_STYLE}>{r.c === 'any' ? 'いつでも' : c ? c.line || c.name : '?'}</span>
                </div>
                <div data-card-reg-row-then className="flex items-center gap-1.5">
                  <span className="w-[34px] shrink-0 text-[11px] font-black text-rose-300">なら→</span>
                  <span className="min-w-0 flex-1 rounded-lg bg-red-700 px-2 py-1 text-[12px] font-black leading-snug text-white" style={JA_WRAP_STYLE}>{a ? a.line || a.name : '?'}</span>
                </div>
                </>}
                {when && <small data-card-reg-row-when className="block pl-[40px] text-[10px] font-bold text-slate-400">{`(${when})`}</small>}
              </div>
              <div className="flex shrink-0 flex-col items-center">
                <button type="button" aria-label="外す" data-card-reg-row-remove onClick={() => { Audio_.fgSe.tap(); onRows(rows.filter((_, j) => j !== i)); }} className="px-1 text-[14px] text-slate-400">✕</button>
                <button type="button" aria-label="上へ" disabled={i === 0} onClick={() => { const x = rows.slice(); [x[i - 1], x[i]] = [x[i], x[i - 1]]; onRows(x); }} className="px-1 text-[12px] text-slate-300 disabled:opacity-20">▲</button>
                <button type="button" aria-label="下へ" disabled={i >= rows.length - 1} onClick={() => { const x = rows.slice(); [x[i + 1], x[i]] = [x[i], x[i + 1]]; onRows(x); }} className="px-1 text-[12px] text-slate-300 disabled:opacity-20">▼</button>
              </div>
            </div>
            {why[i] && <small className="block pl-6 text-[10px] font-bold text-slate-400">{`賢さに数えない(${why[i]})`}</small>}
          </div>
        </div>
      );
    })}
    {rows.length > 0 && (<>
      <p className="py-0.5 text-center text-[10px] font-black text-slate-400" style={JA_WRAP_STYLE}>{`↓ どれにも当てはまらなければ${rest}`}</p>
      <div data-card-reg-row-base className="rounded-xl border border-amber-500/70 bg-amber-950/60 px-2 py-1.5 text-[12px] font-black text-amber-100">{`${homeRefreshOn() ? '' : '📘 '}基本の型${baseName ? `「${baseName}」` : ''}で打つ`}</div>
    </>)}
  </div>
); };
// ③ モンスターを押した先(下から出る「◯◯の手」)。並べかえ・外す・入れる・ほかの2体にも同じ手・おすすめで入れる。下で3体を切りかえ
const CardRegMonSheet = ({ db, deck, k, rows, max, why, name, counts, baseName = '', onRows, onSwitch, onClose, onAdd, onCopy, onAuto }) => {
  const m = deck && cardMonsterOf(db, deck.monsters[k]);
  return (
    <div data-card-reg-mon-sheet={k} className="fixed inset-0 z-[78] flex flex-col justify-end bg-black/55" style={cardSafePad('0px')} onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="max-h-[82%] overflow-y-auto rounded-t-3xl border-t-[3px] border-sky-400 bg-slate-950 p-3" style={{ paddingBottom: 'max(.75rem, env(safe-area-inset-bottom))' }}>
        <div className="flex items-center gap-2.5">
          {m && <img src={CARD_IMG(m.img)} alt="" className="aspect-[5/7] w-[52px] rounded-[8px] border-2 border-sky-400 object-cover"/>}
          <div className="min-w-0 flex-1">
            <b className="block text-[18px] font-black text-white">{`${name(k)}の戦い方`}</b>
            <small className="block text-[11px] font-bold text-sky-200">上から順に見て、<u>最初に当てはまった1つ</u>だけを使います</small>
            <span className="mt-1 inline-block rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-black text-white">{`${rows.length}枚 / 入れられる ${max}枚`}</span>
          </div>
          <button type="button" aria-label="閉じる" data-card-reg-mon-close onClick={onClose} className="self-start px-2 text-[22px] text-slate-400">✕</button>
        </div>
        <CardRegRows db={db} rows={rows} why={why} onRows={onRows} baseName={baseName} rest="(攻撃のときは、ほかのモンスター・ブリーダーの手も見てから)"/>
        {rows.length < max
          ? <button type="button" data-card-reg-add={k} onClick={() => { Audio_.fgSe.tap(); onAdd(); }} className="mt-1.5 w-full rounded-xl border-2 border-dashed border-sky-300/70 py-2 text-[12px] font-black text-sky-100">{`＋ ${name(k)}の戦い方を入れる`}</button>
          : CARD_FRAME_MAX_TEXT('mon', max) && <small className="mt-1 block text-center text-[10px] font-bold text-slate-400">{CARD_FRAME_MAX_TEXT('mon', max)}</small>}
        <p className="mt-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold leading-snug text-amber-100" style={JA_WRAP_STYLE}>{jaWrap('入れると: このモンスターが場面に合った技を出すようになり、賢さが上がります。守るカードは、このモンスターが狙われたときに見ます。')}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" data-card-reg-mon-copy onClick={() => { Audio_.fgSe.tap(); onCopy(); }} className="mh-button min-h-[44px] rounded-xl text-[12px] font-black">ほかの2体にも同じ戦い方</button>
          <button type="button" data-card-reg-mon-auto onClick={() => { Audio_.fgSe.tap(); onAuto(); }} className="mh-button mh-button-primary min-h-[44px] rounded-xl text-[12px] font-black">おすすめで入れる</button>
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5">
          {[0, 1, 2].map((i) => (
            <button key={i} type="button" data-card-reg-mon-tab={i} onClick={() => { Audio_.fgSe.tap(); onSwitch(i); }} className={`rounded-xl border-2 py-1.5 text-center ${i === k ? 'border-sky-400 bg-sky-900/50' : 'border-white/15 bg-slate-800'}`}>
              <b className="block truncate px-1 text-[12px] font-black text-white">{name(i)}</b><small className="text-[11px] font-black text-emerald-300">{`${counts[i]} / ${max}`}</small>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

// ---- ためしに戦わせる(2026-10-31 社長「効いているかわからない」・案B) ----
// 自分で打つ対戦では戦術カードは使われないので、いまの戦い方で、自分のデッキを助手(MASTER)と画面なしで5戦させ、
//   どの行で何回動いたか(82 の cardTacticTakeWhy)を数える。ビートP・記録・ランク・クエストには何も数えない(保存も書かない)
//   打ち方は登録したときと同じ(cardSharePolicy)。先読み(GRAND MASTER より上)は時間がかかるので省く
const CARD_REG_TRIAL_GAMES = 5;
const CARD_REG_TRIAL_FOES = Object.freeze(['kyuko', 'mua', 'kiki', 'dra', 'atsu']);
const cardRegTrialOne = (db, deck, battle, aces, g) => {
  let s = ((g + 1) * 2654435761 + (Date.now() & 0xffff)) >>> 0;
  const rand = () => { const n = cardRngNext(s); s = n.s; return n.v; };
  const foe = CARD_REG_TRIAL_FOES[g % CARD_REG_TRIAL_FOES.length];
  const foeDeck = cardAiBuildDeck(db, foe, 'master', rand, { playerDeck: deck });
  const me = { ...cardSharePolicy({ name: deck.name, habit: cardShareMainHabit(battle, 'kyuko'), aces, f: cardTacticPackFrames(battle) }, 'master'), search: null };
  const pols = [me, cardAiPolicy(foe, 'master')];
  let st = cardCreateGame(db, { decks: [{ monsters: deck.monsters.slice(), cards: deck.cards.slice() }, foeDeck], seed: s, first: g % 2 });
  const used = {};
  for (let i = 0; i < 4000 && st.winner === null; i++) {
    const who = st.pendingDiscard ? st.pendingDiscard.p : st.phase === 'setup' ? cardOther(st.first) : cardDecider(st);
    if (typeof cardTacticTakeWhy === 'function') cardTacticTakeWhy();
    const act = cardAiChooseAction(db, st, pols[who], rand);
    if (who === 0 && typeof cardTacticTakeWhy === 'function') { const w = cardTacticTakeWhy(); if (w) { const k = `${w.mi === null || w.mi === undefined ? 'b' : w.mi}|${w.c}|${w.a}`; used[k] = (used[k] || 0) + 1; } }
    const next = cardApplyAction(db, st, act);
    if (next) { st = next; continue; }
    const fb = st.pending ? { type: 'pass' } : st.phase === 'main' ? { type: 'endAttacks' } : st.phase === 'guts' ? { type: 'guts', hand: [] } : null;
    if (!fb) break;
    st = cardApplyAction(db, st, fb) || st;
  }
  return { win: st.winner === 0, turn: st.turn, used, foe };
};
// 結果の窓: 何戦何勝・よく働いた行(多い順)・一度も当てはまらなかった行
const CardRegTrialSheet = ({ db, deck, battle, aces, monName, onClose }) => {
  const [res, setRes] = useState([]);
  useEffect(() => {
    let alive = true;
    // 1戦ずつ間をあけて回す(画面が固まらないように)
    const run = (g) => { if (!alive || g >= CARD_REG_TRIAL_GAMES) return; const r = cardRegTrialOne(db, deck, battle, aces, g); if (!alive) return; setRes((cur) => [...cur, r]); setTimeout(() => run(g + 1), 30); };
    const t = setTimeout(() => run(0), 60);
    return () => { alive = false; clearTimeout(t); };
  }, []);
  const done = res.length >= CARD_REG_TRIAL_GAMES;
  const used = {};
  res.forEach((r) => Object.entries(r.used).forEach(([k, n]) => { used[k] = (used[k] || 0) + n; }));
  const rows = [...[0, 1, 2].flatMap((mi) => battle.mons[mi].map((r) => ({ k: `${mi}|${r.c}|${r.a}`, by: monName(mi), r }))), ...battle.breeder.map((r) => ({ k: `b|${r.c}|${r.a}`, by: 'ブリーダー', r }))];
  const seen = new Set();
  const uniq = rows.filter((x) => (seen.has(x.k) ? false : seen.add(x.k)));
  const top = uniq.filter((x) => used[x.k] > 0).sort((a, b) => used[b.k] - used[a.k]);
  const zero = uniq.filter((x) => !used[x.k]);
  const max = Math.max(1, ...top.map((x) => used[x.k]));
  const wins = res.filter((r) => r.win).length;
  return (
    <div data-card-reg-trial={done ? 'done' : 'run'} className="fixed inset-0 z-[82] flex flex-col bg-slate-950 p-3" style={cardSafePad('.75rem')}>
      <ScreenHead title="試しに戦わせる" accent="text-violet-200" onBack={onClose} note={`いまの戦い方で、助手(MASTER)と${CARD_REG_TRIAL_GAMES}戦`}/>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-3">
        <div className={`${SCREEN_PANEL_CLASS} py-2 text-center`}>
          {done ? <b data-card-reg-trial-wins={wins} className="text-[18px] font-black text-amber-200">{`${CARD_REG_TRIAL_GAMES}戦 ${wins}勝`}</b>
            : <b className="text-[15px] font-black text-white">{`戦わせています… ${res.length} / ${CARD_REG_TRIAL_GAMES}`}</b>}
          {done && <small className="block text-[11px] font-bold text-slate-400">{`平均 ${Math.round(res.reduce((a, r) => a + r.turn, 0) / res.length)}ターン`}</small>}
        </div>
        {done && (<>
          <p className="text-[13px] font-black text-amber-200">よく働いたカード</p>
          {!top.length && <p className="text-[12px] font-bold text-slate-400">戦術カードの行で動いたことはありませんでした(どの行にも当てはまらず、基本の型で打っていました)</p>}
          {top.map((x, i) => (
            <div key={x.k} data-card-reg-trial-row={used[x.k]} className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900 px-2 py-1.5">
              <b className="w-5 shrink-0 text-center text-[15px] font-black text-amber-200">{i + 1}</b>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-black leading-snug text-white" style={JA_WRAP_STYLE}>{cardRegRowText(x.r)}</div>
                <small className="block text-[10px] font-bold text-slate-400">{x.by}</small>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-700"><i className="block h-full bg-amber-300" style={{ width: `${Math.round(used[x.k] / max * 100)}%` }}/></div>
              </div>
              <b className="shrink-0 text-[15px] font-black text-amber-200">{`${used[x.k]}回`}</b>
            </div>
          ))}
          {zero.length > 0 && <p className="pt-1 text-[13px] font-black text-rose-200">1度も当てはまらなかったカード</p>}
          {zero.map((x) => (
            <div key={x.k} data-card-reg-trial-zero className="rounded-xl border border-white/10 bg-slate-900/60 px-2 py-1.5 opacity-80">
              <div className="text-[12px] font-black leading-snug text-white" style={JA_WRAP_STYLE}>{cardRegRowText(x.r)}</div>
              <small className="block text-[10px] font-bold text-slate-400">{`${x.by} ・ 上の行が先に当てはまっていたか、その場面が来なかった`}</small>
            </div>
          ))}
          <p className="text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('試しの対戦は、ビートP・記録・ランクに数えません。自分で打つ対戦では戦術カードは使われません(ほかのブリーダーがこのデッキと戦うときに使われます)')}</p>
        </>)}
      </div>
      {done && <button type="button" data-card-reg-trial-close onClick={onClose} className="mh-button mh-button-primary min-h-[48px] w-full rounded-2xl font-black">戦い方に戻る</button>}
    </div>
  );
};

// ---- おすすめの組み方・おまかせ(2026-10-31 社長「組み合わせ方がわからない」・案B) ----
// 戦い方を決める画面から、型(CARD_REG_STYLES)の中の並びを見て選べる。「おまかせ」は4つの型をためしに3戦ずつ戦わせて、いちばん勝った型で組む
const CARD_REG_AUTO_GAMES = 3;
const cardRegAutoPick = (db, deck, tactics, open, lv, aces) => {
  const scores = CARD_REG_STYLES.map((s, si) => {
    const frames = cardRegApplyStyle(s, tactics, open);
    const battle = cardTacticsFramesForBattle({ ...tactics, frames }, lv);
    let wins = 0;
    for (let g = 0; g < CARD_REG_AUTO_GAMES; g++) if (cardRegTrialOne(db, deck, battle, aces, si * CARD_REG_AUTO_GAMES + g).win) wins++;
    return { s, frames, wins };
  });
  return scores.reduce((best, x) => (x.wins > best.wins ? x : best), scores[0]);
};
const CardRegTemplateSheet = ({ db, deck, tactics, open, lv, aces, monName, onPick, onClose }) => {
  const [auto, setAuto] = useState(''); // '' / 'run'
  const runAuto = () => {
    setAuto('run');
    setTimeout(() => { const best = cardRegAutoPick(db, deck, tactics, open, lv, aces); onPick(best.frames, `おまかせ: 「${best.s.name}」が1番勝ちました(${CARD_REG_AUTO_GAMES}戦 ${best.wins}勝)`); }, 60);
  };
  return (
    <div data-card-reg-templates className="fixed inset-0 z-[82] flex flex-col bg-slate-950 p-3" style={cardSafePad('.75rem')}>
      <ScreenHead title="おすすめの組み方" accent="text-amber-200" onBack={onClose} note="選ぶと、3体とブリーダーの戦い方がまとめて入ります(いまの戦い方は置きかわります)"/>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pb-3">
        <button type="button" data-card-reg-auto disabled={auto === 'run'} onClick={() => { Audio_.fgSe.tap(); runAuto(); }}
          className="mh-button w-full rounded-2xl border-2 border-dashed border-sky-300 bg-sky-950/60 py-3 text-[14px] font-black text-sky-50 disabled:opacity-60" style={JA_WRAP_STYLE}>
          {auto === 'run' ? '4つの型を、試しに戦わせています…' : homeRefreshOn() ? `おまかせ(4つの型を試しに${CARD_REG_AUTO_GAMES}戦ずつ戦わせて、1番勝った型で組む)` : `🎲 おまかせ(4つの型を試しに${CARD_REG_AUTO_GAMES}戦ずつ戦わせて、1番勝った型で組む)`}
        </button>
        {CARD_REG_STYLES.map((s) => {
          const f = cardRegApplyStyle(s, tactics, open);
          const rows = [...[0, 1, 2].flatMap((mi) => f.mons[mi].slice(0, 1).map((r) => `${monName(mi)}: ${cardRegRowText(r)}`)), ...f.breeder.slice(0, 1).map((r) => `ブリーダー: ${cardRegRowText(r)}`)];
          return (
            <div key={s.id} data-card-reg-template={s.id} className="rounded-2xl border-2 border-white/15 bg-slate-900 p-2.5">
              <b className="block text-[15px] font-black text-white">{!homeRefreshOn() && <>{cardIconNode(s.icon, 16)} </>}{s.name}</b>
              <small className="block text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{cardJaWrap(s.desc)}</small>
              <div className="mt-1.5 space-y-0.5">
                {rows.map((x, i) => <div key={i} className="rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] font-bold text-slate-100" style={JA_WRAP_STYLE}>{x}</div>)}
                <div className="rounded-md bg-amber-500/10 px-1.5 py-0.5 text-[11px] font-bold text-amber-100">{`${homeRefreshOn() ? '' : '📘 '}基本の型: ${(cardTacticOf(f.base[0]) || {}).name || ''}`}</div>
              </div>
              <button type="button" data-card-reg-template-pick={s.id} disabled={auto === 'run'} onClick={() => { Audio_.fgSe.tap(); onPick(f, `「${s.name}」で組みました`); }}
                className="mh-button mh-button-primary mt-2 min-h-[40px] w-full rounded-xl text-[13px] font-black">これで組む</button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// onOpenList … 持っている戦術カードの一覧(97)/ onOpenMarket … マーケットの戦術カード
// onOpenReplays … 登録中のデッキが戦われた試合の一覧へ(95 の CardDeckReplays。2026-10-31)
const CardDeckRegister = ({ db, decks, collection, frame = null, onBack, onOpenList = null, onOpenMarket = null, onOpenReplays = null }) => {
  const [step, setStep] = useState('deck');
  const [data, setData] = useState(null);       // cardTacticsLoad
  const [mine, setMine] = useState(undefined);  // 登録中(cardShareFetchMine)
  const [selfId, setSelfId] = useState(null);
  const [profile, setProfile] = useState({ name: 'ブリーダー', icon: '🙂' });
  const [deckId, setDeckId] = useState(null);
  const [draft, setDraft] = useState(null);     // 戦い方(枠の形)
  const [styleId, setStyleId] = useState(null);
  const [aces, setAces] = useState('auto');     // 'auto' か カード番号の配列
  const [deckBox, setDeckBox] = useState(null); // デッキごとの戦術カード(96 の cardTacticsDeckLoad().box。2026-11-02)
  const [rowAces, setRowAces] = useState(null); // 登録中のデッキの切り札({ id, aces }。デッキごとの覚えが無いときに使う)
  const deckDrafts = useRef({}); // この画面で組みかけた戦い方(デッキを切り替えて戻っても、組みかけを残す)
  const [sheet, setSheet] = useState(null);     // { where, k }
  const [custom, setCustom] = useState(null);   // { k, c? } 自分で組み合わせる
  const [trial, setTrial] = useState(false); // ためしに戦わせる(CardRegTrialSheet)
  const [tpl, setTpl] = useState(false);     // おすすめの組み方・おまかせ(CardRegTemplateSheet)
  const [monSheet, setMonSheet] = useState(null); // ③ モンスターを押した先(下から出る「◯◯の手」。0〜2)
  const [basePick, setBasePick] = useState(null); // ① 基本の型をえらぶ(0 メイン・1 サブ1・2 サブ2)
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const list = (decks && decks.decks) || [];
  const issuesOf = (d) => (d ? [...cardDeckProblems(db, d), ...cardDeckOwnProblems(db, d, collection || {})] : ['デッキがありません']);
  useEffect(() => {
    let alive = true;
    void (async () => {
      const [d, byDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
      const [name, icon] = await Promise.all([storeGet('mh_breeder_name', 'ブリーダー', false), storeGet('mh_breeder_icon', '🙂', false)]).catch(() => ['ブリーダー', '🙂']);
      const id = typeof ensureBreederId === 'function' ? await ensureBreederId().catch(() => null) : null;
      const row = typeof id === 'string' ? await cardShareFetchMine(id).catch(() => null) : null;
      if (!alive) return;
      setData(d); setSelfId(typeof id === 'string' ? id : null); setMine(row || null);
      setProfile({ name: typeof name === 'string' && name ? name : 'ブリーダー', icon: typeof icon === 'string' && icon ? icon : '🙂' });
      const same = row ? list.find((x) => JSON.stringify(x.monsters) === JSON.stringify(row.deck.monsters) && JSON.stringify(x.cards) === JSON.stringify(row.deck.cards)) : null;
      const firstId = (same || list.find((x) => issuesOf(x).length === 0) || list[0] || {}).id || null;
      setDeckId(firstId);
      setDeckBox(byDeck.box);
      // そのデッキで最後に使った戦術カード(覚えていなければ共通の戦術カード)
      setDraft(cardTacticsFramesOfDeck(byDeck.box, d.tactics, firstId));
      const t = row ? cardShareNormalizeTactics(row.tactics) : null;
      const ra = t && t.aces.length && same ? { id: same.id, aces: t.aces } : null;
      setRowAces(ra);
      const keptAces = cardTacticsAcesOfDeck(byDeck.box, firstId);
      if (keptAces && keptAces.length) setAces(keptAces);
      else if (ra && ra.id === firstId) setAces(ra.aces);
      else if (t && t.aces.length && !same) setAces(t.aces);
    })();
    return () => { alive = false; };
  }, []);
  if (!data || mine === undefined || !draft) return <div data-mh-screen data-card-reg className={SCREEN_SHELL_CLASS}><ScreenHead title="デッキ登録" accent="text-amber-200" onBack={onBack}/><p className="text-[13px] font-bold text-slate-300">読み込み中…</p></div>;
  const lv = data.info.level;
  const open = cardLevelFrames(lv);
  const tactics = data.tactics;
  const deck = list.find((x) => x.id === deckId) || null;
  const monName = (i) => ((deck && cardMonsterOf(db, deck.monsters[i])) || {}).name || ['左のモンスター', '真ん中のモンスター', '右のモンスター'][i];
  const battle = cardTacticsFramesForBattle({ ...tactics, frames: draft }, lv);
  const smartLv = cardTacticSmartLevel(battle);
  const smartText = cardShareSmartText({ f: cardTacticPackFrames(battle) });
  const smartNext = cardRegSmartNextText(battle, lv);
  const uncounted = cardTacticUncounted(battle);
  // デッキから外したカードは、切り札にも数えない(前は枠を使ったまま、外せなかった・2026-12-22)
  const inDeck = (list0) => (Array.isArray(list0) ? list0 : []).filter((no) => !!deck && deck.cards.includes(no));
  const acesNow = aces === 'auto' ? cardRegAutoAces(db, deck) : inDeck(aces);
  const setRows = (k, rows) => setDraft((f) => (k === 'breeder' ? { ...f, breeder: rows } : { ...f, mons: f.mons.map((r, i) => (i === k ? rows : r)) }));
  const rowsOf = (k) => (k === 'breeder' ? draft.breeder : draft.mons[k]);
  const maxOf = (k) => (k === 'breeder' ? open.breeder : open.mon);
  // デッキを切り替えると、そのデッキの戦術カード(この画面で組みかけ → 覚えている物 → 共通)に入れ替える
  const pickDeck = (id) => {
    if (id === deckId) return;
    if (deckId) deckDrafts.current[deckId] = { draft, aces, styleId };
    const kept = deckDrafts.current[id];
    if (kept) { setDraft(kept.draft); setAces(kept.aces); setStyleId(kept.styleId); }
    else {
      setDraft(cardTacticsFramesOfDeck(deckBox, tactics, id));
      const ka = cardTacticsAcesOfDeck(deckBox, id);
      setAces(ka && ka.length ? ka : rowAces && rowAces.id === id ? rowAces.aces : 'auto');
      setStyleId(null);
    }
    setDeckId(id);
  };
  const register = async () => {
    if (!deck || issuesOf(deck).length || !selfId || busy) return;
    setBusy(true); setMsg('');
    try {
      // 戦い方は持ち物(mh_card_tactics_v1)にも残す(次に開いたとき・プロフィール)。読み直した値に、セットだけを書く
      //   デッキごとの戦術カード(mh_card_tactics_by_deck_v1)にも、このデッキの分を書く(2026-11-02)
      const [fresh, freshDeck] = await Promise.all([cardTacticsLoad(), cardTacticsDeckLoad()]);
      const nextT = { ...fresh.tactics, frames: cardTacticNormalizeFrames(draft) };
      const deckEntry = cardTacticsDeckEntry(freshDeck, deck.id, draft, { aces: aces === 'auto' ? null : acesNow, seed: { ids: list.map((x) => x.id), frames: fresh.tactics.frames } });
      const savedT = await saveStoredValuesOrRollback([{ key: CARD_TACTICS_KEY, before: fresh.rawT, next: nextT }, ...(deckEntry ? [deckEntry] : [])], storeGet, storeSet);
      if (savedT && deckEntry) { setDeckBox(cardTacticsDeckNormalize(deckEntry.next)); delete deckDrafts.current[deck.id]; }
      const f = cardTacticPackFrames(cardTacticsFramesForBattle(nextT, lv));
      const r = await cardShareRegister({ ownerId: selfId, name: profile.name, icon: profile.icon, frame, deck,
        tactics: { name: deck.name, habit: cardShareMainHabit(cardTacticUnpackFrames(f), 'kyuko'), aces: acesNow, f } });
      if (r === 'ok') {
        // 読み直しの返事だけ来なくても、登録はできている。送った中身を出しておく(前は「登録しました」が出ず、押せないままになった・2026-12-22)
        const back = await cardShareFetchMineState(selfId);
        setMine((m) => (back.ok && back.row ? back.row : { ...(m || { battles: 0, deckWins: 0, rents: 0 }), ownerId: selfId, name: profile.name, icon: profile.icon, frame: typeof frame === 'string' ? frame : null, deck: { monsters: deck.monsters.slice(0, 3), cards: deck.cards.slice(0, 50) }, tactics: cardShareNormalizeTactics({ name: deck.name, habit: cardShareMainHabit(cardTacticUnpackFrames(f), 'kyuko'), aces: acesNow, f }, deck), version: ((m && m.version) || 0) + 1, at: Date.now() }));
        setMsg('登録しました。ほかのブリーダーが、フリー対戦でこのデッキと戦えます'); setStep('done');
      } else setMsg(r === 'locked' ? 'この端末では登録を書きかえられません(登録した端末で操作してください)' : r === 'bad' ? `このデッキは登録できませんでした(${cardShareBadReason(db, deck, { aces: acesNow, f })})` : r === 'nokey' ? 'この端末に保存できなかったため、登録できませんでした' : '通信できませんでした。もう1度お試しください');
    } finally { setBusy(false); }
  };
  const unregister = async () => {
    if (!selfId || busy) return;
    setBusy(true);
    const r = await cardShareUnregister(selfId);
    if (r === 'ok' || r === 'none') { setMine(null); setMsg('登録をやめました'); }
    else setMsg(r === 'locked' || r === 'nokey' ? 'この端末では登録をやめられません(登録した端末で操作してください)' : '通信できませんでした。もう1度お試しください');
    setBusy(false);
  };
  const footer = (left, right) => <div className={`${SCREEN_FOOTER_CLASS} flex gap-2`}>{left}{right}</div>;
  const back = (to) => <button type="button" data-card-reg-back onClick={() => { Audio_.fgSe.tap(); setStep(to); }} className="mh-button min-h-[52px] flex-1 rounded-2xl font-black">← 戻る</button>;
  const headRight = onOpenList ? <button type="button" data-card-reg-list onClick={() => { Audio_.fgSe.tap(); onOpenList(); }} className="rounded-lg border border-white/20 px-2 py-1 text-[11px] font-black text-slate-200">持っている<br/>戦術カード</button> : null;
  const mineBox = mine ? (
    <div data-card-reg-mine className={`${SCREEN_PANEL_CLASS} mb-2 py-2`}>
      <div className="flex items-center gap-2">
        <CardRegThumbs db={db} deck={mine.deck} h={36}/>
        <span className="min-w-0 flex-1 text-[12px] font-bold text-slate-200"><b className="block truncate text-white">{`登録中: ${cardShareNormalizeTactics(mine.tactics).name || 'デッキ'}`}</b>{`賢さ ${cardShareSmartText(mine.tactics)}・戦われた ${mine.battles}回`}</span>
        <button type="button" data-card-reg-unregister disabled={busy} onClick={() => { Audio_.fgSe.tap(); void unregister(); }} className="shrink-0 rounded-lg border border-white/15 px-2 py-1 text-[11px] font-black text-slate-300">登録をやめる</button>
      </div>
      {onOpenReplays && <button type="button" data-card-reg-replays onClick={() => { Audio_.fgSe.tap(); onOpenReplays(); }}
        className="mt-1.5 w-full rounded-xl border-2 border-sky-400 bg-sky-950 py-2 text-[13px] font-black text-sky-50">戦われた試合を見る</button>}
    </div>
  ) : null;
  return (
    <div data-mh-screen data-card-reg data-card-reg-step={step} className={SCREEN_SHELL_CLASS}>
      <ScreenHead title={step === 'custom' ? '戦い方を決める' : 'デッキ登録'} accent="text-amber-200" onBack={step === 'custom' ? () => setStep('style') : onBack} right={headRight}
        note={step === 'custom' ? '上から順に見て、当てはまった物を使います' : <span data-card-reg-rank className="mt-0.5 inline-flex"><PlayerRankBadge kind="card" rank={lv} size="sm"/></span>}/>
      <div className={`${SCREEN_LIST_CLASS} space-y-2 pb-2`}>
        {step !== 'custom' && step !== 'done' && <CardRegSteps step={step}/>}
        {msg && step !== 'done' && <p data-card-reg-msg className="rounded-xl bg-slate-900 p-2 text-[13px] font-bold text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(msg)}</p>}
        {step === 'deck' && (<>
          {mineBox}
          <p className="text-[16px] font-black text-white">登録するデッキを選んでください</p>
          {homeRefreshOn() && <RefreshCardPickShelf db={db} rows={list.map((d) => ({ ...d, count: d.cards.length, why: issuesOf(d) }))} sel={deckId} usable={(c) => !c.why.length} onPick={(id) => { Audio_.fgSe.tap(); pickDeck(id); }} attrs={(c) => ({ 'data-card-reg-deck': c.id })}/>}
          {!homeRefreshOn() && list.map((d) => {
            const why = issuesOf(d);
            return (
              <button key={d.id} type="button" data-card-reg-deck={d.id} disabled={why.length > 0} onClick={() => { Audio_.fgSe.tap(); pickDeck(d.id); }}
                className={`flex w-full items-center gap-3 rounded-2xl border-2 p-2 text-left ${deckId === d.id ? 'border-amber-300 bg-amber-950/30' : 'border-slate-700 bg-slate-900'} ${why.length ? 'opacity-50' : ''}`}>
                <CardRegThumbs db={db} deck={d}/>
                <span className="min-w-0 flex-1"><b className="block truncate text-[14px] font-black text-white">{d.name}</b>
                  <small className={`block text-[11px] font-bold ${why.length ? 'text-rose-200' : 'text-slate-400'}`} style={JA_WRAP_STYLE}>{why.length ? why[0] : d.monsters.map((no) => (cardMonsterOf(db, no) || {}).name).join('・')}</small></span>
              </button>
            );
          })}
          {!list.length && <p className="text-[13px] font-bold text-slate-300">デッキがありません。デッキ編成で組んでください</p>}
        </>)}
        {step === 'style' && (<>
          <p className="text-[16px] font-black text-white">どんな戦い方にしますか?</p>
          {CARD_REG_STYLES.map((s, i) => (
            <button key={s.id} type="button" data-card-reg-style={s.id} onClick={() => { Audio_.fgSe.tap(); setStyleId(s.id); setDraft(cardRegApplyStyle(s, tactics, open)); }}
              className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left ${styleId === s.id ? 'border-amber-300 bg-amber-950/40' : 'border-slate-700 bg-slate-900'}`}>
              <CardRegStyleIcon id={s.id}>{cardIconNode(s.icon, 28)}</CardRegStyleIcon>
              <span className="min-w-0 flex-1"><b className="block text-[15px] font-black text-white">{s.name}{i === 0 && <span className="ml-1.5 rounded bg-emerald-600 px-1.5 text-[10px]">おすすめ</span>}</b>
                <small className="block text-[11px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{cardJaWrap(s.desc)}</small></span>
            </button>
          ))}
          <button type="button" data-card-reg-style="custom" onClick={() => { Audio_.fgSe.tap(); setStyleId('custom'); setStep('custom'); }}
            className="flex w-full items-center gap-3 rounded-2xl border-2 border-dashed border-slate-500 bg-slate-900 p-3 text-left">
            <CardRegStyleIcon id="custom">{homeRefreshOn() ? <GameMark id="brush" size={28}/> : '✏️'}</CardRegStyleIcon>
            <span className="min-w-0 flex-1"><b className="block text-[15px] font-black text-white">自分で細かく決める</b><small className="block text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>3体それぞれに、戦術カードを1枚ずつセットします(今のセットから直せます)</small></span>
          </button>
          <p className="text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>選ぶと、持っている戦術カードから、その戦い方に合う物を3体それぞれに自動でセットします。次の画面で中身を見られます。</p>
        </>)}
        {/* 2026-10-30 社長「基本カード/ブリーダーカード/各モンスターカードを、見やすくわかりやすく設定できるように」→ 案B:
            ①基本の型 ②ブリーダーの手 ③モンスターごとの手 を1画面に、色と番号で分けて並べる。モンスターを押すと下からその子の手 */}
        {step === 'custom' && (<>
          <section data-card-reg-sec="base" className="rounded-2xl border-2 border-amber-500 bg-slate-900/90 p-2.5">
            <CardRegSecHead n="①" color="#f59e0b" title="基本の型" count={`${draft.base.filter(Boolean).length}枚 / 入れられる ${open.base}枚`}
              what="デッキ全体の大まかな打ち方。下の②③のどれにも当てはまらない場面は、この型で打ちます。"/>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((i) => {
                const c = cardTacticOf(draft.base[i]);
                const locked = i >= open.base;
                const lockAt = (CARD_LEVEL_FRAMES.find((f) => (f.base || 0) > i) || {}).at;
                // 新しい見た目では、入っているカードをそのままカードの形で見せる(空き・鍵の枠は今のまま)
                if (!locked && c && homeRefreshOn()) return <CardTacticCard key={i} card={c} data-card-reg-base-slot={i} mark={i === 0 ? 'メイン' : `サブ${i}`} onClick={() => { Audio_.fgSe.tap(); setBasePick(i); }}/>;
                return (
                  <button key={i} type="button" data-card-reg-base-slot={i} disabled={locked} onClick={() => { Audio_.fgSe.tap(); setBasePick(i); }}
                    className={`flex min-h-[106px] flex-col rounded-xl border-2 p-1.5 text-left ${locked ? 'items-center justify-center border-dashed border-white/25 bg-slate-800/70 text-center' : c ? 'border-white/60 active:scale-[.97]' : 'items-center justify-center border-dashed border-amber-300/60 bg-slate-800/60 active:scale-[.97]'}`}
                    style={!locked && c ? { background: 'linear-gradient(160deg,#b45309,#7c2d12)' } : undefined}>
                    <small className="text-[10px] font-black text-amber-200">{i === 0 ? 'メイン' : `サブ${i}`}</small>
                    {locked ? <>{homeRefreshOn() ? <GameMark id="lock" size={24}/> : <span className="text-[20px]">🔒</span>}<small className="text-[10px] font-black text-slate-300">{lockAt ? `ランク${lockAt}で` : ''}</small></>
                      : c ? <><b className="mt-0.5 block text-[14px] font-black leading-tight text-white" style={JA_WRAP_STYLE}>{c.name}</b><small className="mt-auto line-clamp-3 text-[10px] font-bold leading-snug text-orange-50" style={JA_WRAP_STYLE}>{cardJaWrap(c.desc)}</small></>
                        : <b className="mt-1 text-[13px] font-black text-amber-100">＋ 選ぶ</b>}
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold leading-snug text-amber-100" style={JA_WRAP_STYLE}>{jaWrap('入れると: 賢さが上がります(基本2枚で MASTER。基本2枚と、ちゃんと効く戦術カード6枚で GRAND MASTER・9枚で HELL。LEGEND は基本3枚と10枚)。サブは、型を3分の1だけ足します。')}</p>
          </section>
          <section data-card-reg-sec="breeder" className="rounded-2xl border-2 border-violet-400 bg-slate-900/90 p-2.5">
            <CardRegSecHead n="②" color="#a78bfa" title="ブリーダーの手" count={`${draft.breeder.length}枚 / 入れられる ${open.breeder}枚`}
              what="ブリーダーのカード・全体カードをいつ出すか、ガッツをどこに置くか。攻撃の番は③のあとに見ます。"/>
            <CardRegRows db={db} rows={draft.breeder} why={uncounted.breeder} onRows={(a) => setRows('breeder', a)} baseName={(cardTacticOf(draft.base[0]) || {}).name || ''}/>
            {draft.breeder.length < open.breeder
              ? <button type="button" data-card-reg-add="breeder" onClick={() => { Audio_.fgSe.tap(); setSheet({ where: 'breeder', k: 'breeder' }); }} className="mt-1.5 w-full rounded-xl border-2 border-dashed border-violet-300/70 py-2 text-[12px] font-black text-violet-100">＋ ブリーダーの戦い方を入れる</button>
              : CARD_FRAME_MAX_TEXT('breeder', open.breeder) && <small className="mt-1 block text-center text-[10px] font-bold text-slate-400">{CARD_FRAME_MAX_TEXT('breeder', open.breeder)}</small>}
          </section>
          <section data-card-reg-sec="mons" className="rounded-2xl border-2 border-sky-400 bg-slate-900/90 p-2.5">
            <CardRegSecHead n="③" color="#38bdf8" title="モンスターごとの手" count={`${draft.mons.reduce((a, r) => a + r.length, 0)}枚 / 入れられる ${open.mon * 3}枚`}
              what="そのモンスターが、どの場面で、どの技を出すか。押すと、そのモンスターの手を決められます。"/>
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((k) => {
                const m = deck && cardMonsterOf(db, deck.monsters[k]);
                const rows = draft.mons[k];
                return (
                  <button key={k} type="button" data-card-reg-mon={k} onClick={() => { Audio_.fgSe.tap(); setMonSheet(k); }} className="flex flex-col items-center rounded-xl border-2 border-white/15 bg-slate-800/90 p-1.5 text-center active:scale-[.97]">
                    {m ? <img src={CARD_IMG(m.img)} alt="" className="aspect-[5/7] w-[64px] rounded-[6px] border-2 border-white/50 object-cover"/> : <span className="aspect-[5/7] w-[64px] rounded-[6px] bg-slate-700"/>}
                    <b className="mt-1 block w-full truncate text-[13px] font-black text-white">{monName(k)}</b>
                    <small className={`block text-[11px] font-black ${rows.length ? 'text-emerald-300' : 'text-slate-400'}`}>{`${rows.length} / ${open.mon}`}</small>
                    <small className="mt-0.5 line-clamp-2 text-[10px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{rows.length ? `${cardRegRowText(rows[0])}${rows.length > 1 ? ` ほか${rows.length - 1}` : ''}` : 'まだ入っていません'}</small>
                  </button>
                );
              })}
            </div>
          </section>
          <button type="button" data-card-reg-template-open disabled={!deck} onClick={() => { Audio_.fgSe.tap(); setTpl(true); }}
            className="mh-button min-h-[48px] w-full rounded-2xl border-2 border-amber-400 bg-amber-900/40 text-[14px] font-black text-amber-50 disabled:opacity-40">{homeRefreshOn() ? 'おすすめの組み方・おまかせ' : '📋 おすすめの組み方・おまかせ'}</button>
          <button type="button" data-card-reg-trial-open disabled={!deck || !!issuesOf(deck).length} onClick={() => { Audio_.fgSe.tap(); setTrial(true); }}
            className="mh-button min-h-[48px] w-full rounded-2xl border-2 border-violet-400 bg-violet-900/60 text-[14px] font-black text-violet-50 disabled:opacity-40">{`▶ 試しに戦わせる(助手と${CARD_REG_TRIAL_GAMES}戦・よく働いたカード)`}</button>
        </>)}
        {step === 'confirm' && (<>
          <p className="text-[16px] font-black text-white">この内容で登録します</p>
          <div data-card-reg-summary className={`${SCREEN_PANEL_CLASS} space-y-1 py-2 text-[12px] font-bold leading-relaxed text-slate-200`} style={JA_WRAP_STYLE}>
            <div className="flex items-center gap-2"><CardRegThumbs db={db} deck={deck} h={36}/><b className="text-[14px] text-white">{deck ? deck.name : '—'}</b></div>
            <div><b className="text-amber-200">戦い方</b> {styleId && styleId !== 'custom' ? (CARD_REG_STYLES.find((s) => s.id === styleId) || {}).name : '自分で決めた戦い方'}{` (基本の型: ${(cardTacticOf(battle.base[0]) || {}).name || 'なし'})`}</div>
            {[0, 1, 2].map((i) => <div key={i}>{`・${monName(i)}: ${battle.mons[i].length ? battle.mons[i].map(cardRegRowText).join(' / ') : 'なし'}`}</div>)}
            <div>{`・ブリーダー: ${battle.breeder.length ? battle.breeder.map(cardRegRowText).join(' / ') : 'なし'}`}</div>
            <button type="button" data-card-reg-edit onClick={() => { Audio_.fgSe.tap(); setStep('custom'); }} className="text-[12px] font-black text-sky-300">▶ 3体それぞれを直す</button>
          </div>
          <div data-card-reg-smart={smartLv} className={`${SCREEN_PANEL_CLASS} py-2`}>
            <div className="flex items-center gap-2 text-[13px] font-black text-white">賢さ <span className="text-amber-200">{smartText}</span></div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-700"><i className="block h-full bg-gradient-to-r from-emerald-400 to-amber-300" style={{ width: `${((CARD_TACTIC_SMART.indexOf(smartLv) + 1) / CARD_TACTIC_SMART.length) * 100}%` }}/></div>
            <small className="mt-1 block text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>賢さは、ほかのブリーダーがこのデッキと戦うときの相手の強さです。ちゃんと効く戦術カードが多いほど上がります。</small>
            {smartNext && <p data-card-reg-smart-next className="mt-1 rounded-lg bg-amber-500/10 px-2 py-1 text-[11px] font-bold leading-snug text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(smartNext)}</p>}
          </div>
          <div data-card-reg-aces className={`${SCREEN_PANEL_CLASS} py-2`}>
            <div className="flex items-center gap-2 text-[13px] font-black text-white">切り札 <span className="text-[12px] text-amber-200">{aces === 'auto' ? 'おまかせ' : '自分で選ぶ'}</span>
              <button type="button" data-card-reg-aces-toggle onClick={() => setAces((a) => (a === 'auto' ? cardRegAutoAces(db, deck) : 'auto'))} className="ml-auto text-[12px] font-black text-sky-300">{aces === 'auto' ? '変える ›' : 'おまかせに戻す'}</button></div>
            <small className="block text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{`出せるときに優先して使うカード: ${acesNow.map((no) => (cardOf(db, no) || {}).name).filter(Boolean).join('・') || 'なし'}`}</small>
            {aces !== 'auto' && (
              <div className="mt-1 flex max-h-[24vh] flex-wrap gap-1 overflow-y-auto">
                {[...new Set(deck ? deck.cards : [])].map((no) => { const on = aces.includes(no); return (
                  <button key={no} type="button" data-card-reg-ace={no} onClick={() => setAces((a) => { const k = inDeck(a); return on ? k.filter((x) => x !== no) : k.length >= CARD_SHARE_ACES_MAX ? k : [...k, no]; })}
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${on ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-200'}`}>{(cardOf(db, no) || {}).name || no}</button>); })}
              </div>
            )}
          </div>
          <p className="px-1 text-[11px] font-bold text-slate-400" style={JA_WRAP_STYLE}>登録できるのは1組だけです。登録し直すと前の登録と入れかわります。登録した端末でだけ、書きかえ・やめる・報酬の受け取りができます。</p>
        </>)}
        {step === 'done' && (<>
          {mineBox}
          <p className="rounded-2xl border border-emerald-300/50 bg-emerald-950/40 p-3 text-[14px] font-black text-emerald-100" style={JA_WRAP_STYLE}>登録しました!ほかのブリーダーが、フリー対戦の「ほかのブリーダー」でこのデッキと戦えます。戦われると、次の日に報酬のビートPが届きます。</p>
          {onOpenMarket && <button type="button" data-card-reg-market onClick={() => { Audio_.fgSe.tap(); onOpenMarket(); }} className="mh-button min-h-[48px] w-full rounded-2xl font-black">戦術カードを引く(マーケット)</button>}
        </>)}
      </div>
      {step === 'deck' && footer(null, <button type="button" data-card-reg-next disabled={!deck || issuesOf(deck).length > 0} onClick={() => { Audio_.fgSe.tap(); setStep('style'); }} className="mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black disabled:opacity-40">次へ(戦い方を選ぶ)</button>)}
      {step === 'style' && footer(back('deck'), <button type="button" data-card-reg-next disabled={!styleId} onClick={() => { Audio_.fgSe.tap(); setStep('confirm'); }} className="mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black disabled:opacity-40">次へ</button>)}
      {step === 'custom' && footer(null, <button type="button" data-card-reg-next onClick={() => { Audio_.fgSe.tap(); setStep('confirm'); }} className="mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black">決める(登録の確かめへ)</button>)}
      {step === 'confirm' && footer(back(styleId === 'custom' ? 'custom' : 'style'), <button type="button" data-card-reg-register disabled={busy || !deck || !selfId} onClick={() => { Audio_.fgSe.tap(); void register(); }} className="mh-button mh-button-primary min-h-[52px] flex-[2] rounded-2xl font-black disabled:opacity-40">{mine ? 'この内容で登録し直す' : 'このデッキを登録する'}</button>)}
      {step === 'done' && footer(null, <button type="button" onClick={() => { Audio_.fgSe.tap(); onBack(); }} className="mh-button mh-button-primary min-h-[52px] flex-1 rounded-2xl font-black">閉じる</button>)}
      {tpl && deck && <CardRegTemplateSheet db={db} deck={deck} tactics={tactics} open={open} lv={lv} aces={acesNow} monName={monName}
        onPick={(frames, note) => { setDraft(frames); setStyleId('custom'); setTpl(false); setMsg(note); }} onClose={() => setTpl(false)}/>}
      {trial && deck && <CardRegTrialSheet db={db} deck={deck} battle={battle} aces={acesNow} monName={monName} onClose={() => setTrial(false)}/>}
      {monSheet !== null && !sheet && !custom && (
        <CardRegMonSheet db={db} deck={deck} k={monSheet} rows={draft.mons[monSheet]} max={open.mon} why={uncounted.mons[monSheet]} name={monName} counts={draft.mons.map((r) => r.length)} baseName={(cardTacticOf(draft.base[0]) || {}).name || ''}
          onRows={(a) => setRows(monSheet, a)} onSwitch={setMonSheet} onClose={() => setMonSheet(null)}
          onAdd={() => setSheet({ where: 'mon', k: monSheet })}
          onCopy={() => setDraft((f) => ({ ...f, mons: f.mons.map((r, i) => (i === monSheet ? r : f.mons[monSheet].slice(0, open.mon))) }))}
          onAuto={() => setRows(monSheet, cardTacticAutoFill(tactics, draft.mons[monSheet], 'monster', open.mon))}/>
      )}
      {basePick !== null && <CardTacticPicker db={db} tactics={tactics} deck={deck} cat="base" title={basePick === 0 ? '基本の型(メイン)を選ぶ' : `基本の型(サブ${basePick})を選ぶ`} allowNone={basePick > 0}
        onClose={() => setBasePick(null)} onPick={(id) => { setDraft((f) => ({ ...f, base: f.base.map((x, i) => (i === basePick ? id : x)) })); setBasePick(null); }}/>}
      {sheet && <CardRegComboSheet tactics={tactics} where={sheet.where} title={sheet.where === 'breeder' ? 'ブリーダーの戦い方' : `${monName(sheet.k)}の戦い方`}
        onClose={() => setSheet(null)} onPick={(row) => { setRows(sheet.k, [...rowsOf(sheet.k), row].slice(0, maxOf(sheet.k))); setSheet(null); }}
        onCustom={() => { setCustom({ k: sheet.k, where: sheet.where }); setSheet(null); }}/>}
      {custom && !custom.c && <CardTacticPicker db={db} tactics={tactics} deck={deck} cat="cond" title="条件(〜なら)をえらぶ" hideSecs={custom.where === 'breeder' ? ['このモンスター', '守るとき'] : []}
        onClose={() => setCustom(null)} onPick={(id, sp) => { if (!id) return; setCustom((x) => ({ ...x, c: id, sp })); }}/>}
      {custom && custom.c && <CardTacticPicker db={db} tactics={tactics} deck={deck} cat={custom.where === 'breeder' ? 'breeder' : 'monster'} title="行動(→ 〜する)をえらぶ"
        onClose={() => setCustom(null)} onPick={(id) => { if (!id) return; setRows(custom.k, [...rowsOf(custom.k), { c: custom.c, a: id, on: true, ...(custom.sp ? { sp: custom.sp } : {}) }].slice(0, maxOf(custom.k))); setCustom(null); }}/>}
    </div>
  );
};
